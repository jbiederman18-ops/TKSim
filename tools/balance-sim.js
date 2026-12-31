/* Injected into the game page. Plays whole seasons with an automated GM and returns per-season stats.

   The bot plays like an attentive player who still lets the assistant do the creative booking:
   • the office line: front-office situations get a random answer; wrestler pitches get a yes about half the time (a trial where the build offers one, else Go for it)
     (otherwise a gentle no); expiring contracts are re-signed by the offline rival's rule
   • the checklist (v352, opt.checklist): before tapping Suggest the rest it books what the Needs your attention list
     asks for — promised and contracted matches, contract clauses, pitch trials, the most overdue title defense, the
     weekly goal, the network mandate (every live one in season.js MANDS, booked until delivered) and the crowd's chant. Since v265 Suggest the rest ignores all of that on purpose, so a bot that only
     taps Suggest breaks every promise and its morale and fans fall well below any real player's. opt.checklist=false
     keeps that "lazy" GM for comparison.
   • stamina: anyone close to injury risk sits the week out (Suggest stopped protecting tired wrestlers in v353)
   • the card: Suggest the rest (or the old hands-on assistant with opt.engaged), then calls made by the rival's rules
   • money: production bought the way the rival buys it (opt.spend, on by default in the sweep)
   Skill levels (balance-sweep.py --rookie / --moderate): opt.stepP gives each checklist step a chance to be done in a week
   (a step left out of it is always done), opt.restP the chance a tired wrestler gets rested, opt.arcSlots how many arcs it keeps
   running (default 2); with opt.crude it picks opponents by popularity, heat and chemistry instead of the match preview.
   opt.plan (balance-sweep.py --planner): plans each PPV the way a good player does. As soon as the last PPV is over it picks three
   matches (stars whose styles click, a face against a heel, heat already there, a belt), keeps each pair apart in the ring, builds
   them with up to two promos a show, signs them in the last two weeks, rests them on the go-home show, and on the night puts the
   best one on last with its belt, its feud's ending or the best stipulation the bank covers, after a promo between them when there's a spot.
   For digging into a result: opt.skip leaves out checklist steps by name (promises, clauses, trials, defenses, goal, chant,
   promos) and opt.pitch forces one answer to every pitch ('try', 'go' or 'no'); each season reports cl, the must-dos booked. */
window.SIM = async function (opt) {
  const noop = () => {};
  render = noop; toast = noop; localBackup = noop; saveLocal = () => true; save = noop;
  if (typeof cloudSoon === 'function') cloudSoon = noop;
  const errs = [];
  const nanScan = () => {
    const bad = [];
    for (const w of Object.values(S.w)) for (const k of ['pop', 'ring', 'mic', 'mor', 'fat', 'sal', 'con'])
      if (typeof w[k] === 'number' && !isFinite(w[k])) bad.push(w.name + '.' + k);
    for (const b of ['p', 'ai']) { if (!isFinite(S.money[b])) bad.push('money.' + b); if (!isFinite(S.fans[b])) bad.push('fans.' + b) }
    return bad;
  };
  const owned = b => Object.values(S.w).filter(w => w.own === b);
  const W0 = id => S.w[id] && S.w[id].own === 'p';

  /* the stipulation two wrestlers' styles like best among those `can` allows (the one the match sheet suggests, attention.js mdOf) */
  const stipFor = (x, y, can) => { let bk = 'std', bv = 0; for (const k in STIPS) { if (k === 'std' || STIPS[k].fd || STIPS[k].once || !can(k)) continue; const v = stipBon(x, k, false) + stipBon(y, k, false); if (v > bv) { bv = v; bk = k } } return bk };

  /* opt.plan: the PPV matches it's building, {at: the PPV's week counted from the start of the career, p: [{a, b}]} */
  let plan = null; const planOld = {};
  const planPairs = () => plan && plan.at >= AW() ? plan.p : [];
  const planPick = () => {
    if (S.phase !== 'season' || PPVS[S.week]) return; const np = nextPPVAfter(S.week); if (!np) { plan = null; return }
    const at = AW() + np.w - S.week, d = np.w - S.week; if (!plan || plan.at !== at) plan = { at, p: [] };
    const signed = x => pendingPromises().some(pr => pr.kind === 'contract' && key(pr.a, pr.b) === key(x.a, x.b));
    const inArc = id => typeof arcIn === 'function' && arcIn(id);
    plan.p = plan.p.filter(x => [x.a, x.b].every(id => W0(id) && !S.w[id].retd && (signed(x) ? S.w[id].inj <= d : !S.w[id].inj && !inArc(id))));
    if (d < 3 && plan.p.length) return;
    /* anyone promised to someone else that night, or in an arc (it has its own payoff), is spoken for */
    const busy = new Set(plan.p.flatMap(x => [x.a, x.b])); pendingPromises().filter(pr => pr.week === np.w).forEach(pr => { busy.add(pr.a); busy.add(pr.b) });
    const T = id => titlesOf(id).find(t => t.kind === 'singles');
    while (plan.p.length < 3) { const l = ownList('p').filter(w => !w.inj && !w.retd && !busy.has(w.id) && !inArc(w.id)).sort((a, b) => b.pop - a.pop).slice(0, 18); let bp = null, bv = -1e9;
      l.forEach((a, i) => l.slice(i + 1).forEach(b => { if (a.g !== b.g || inTeam(a.id, b.id) || T(a.id) && T(b.id) || AW() - (planOld[key(a.id, b.id)] ?? -99) < 26) return; const t = T(a.id) || T(b.id);
        const v = (a.pop + b.pop) / 2 + chemOpp(a, b) * 3 + heatOf(a.id, b.id) + (a.al !== b.al ? 8 : 0) + (t ? 6 + (t.prestige || 0) / 12 : 0); if (v > bv) { bv = v; bp = { a: a.id, b: b.id } } }));
      if (!bp) break; plan.p.push(bp); busy.add(bp.a); busy.add(bp.b) }
  };
  /* a TV week's promos for the plan (signings first in the last two weeks), and who sits out: everyone on the go-home show, otherwise
     one of each pair, so the two never meet before the night */
  const planTV = () => { const c = S.card.p, d = plan ? plan.at - AW() : 0, sit = []; if (!plan || d <= 0) return sit; const on = id => c.some(sl => sl.d && (sl.k === 'match' ? sl.d.sides.flat().includes(id) : sl.d.a === id || sl.d.b === id));
    const signed = x => pendingPromises().some(pr => pr.kind === 'contract' && key(pr.a, pr.b) === key(x.a, x.b)); const last = x => promoHist(x.a, x.b).slice(-1)[0] || { w: -9, t: '' };
    const l = planPairs().filter(x => ![x.a, x.b].some(id => S.w[id].inj || on(id) || micRun(id) >= MIC_FREE)).sort((x, y) => (d <= 2 ? signed(x) - signed(y) : 0) || last(x).w - last(y).w).slice(0, 2);
    l.forEach(x => { const sl = c.find(sl => sl.k === 'promo' && !sl.d); if (!sl) return; const [A, B] = [S.w[x.a], S.w[x.b]].sort((p, q) => q.mic - p.mic), was = last(x).t;
      const type = d <= 2 && !signed(x) ? 'contract' : talkRun(A.id, B.id) >= TALK_FREE - 1 && was !== 'attack' ? 'attack' : ['callout', 'battle', 'attack', 'interview'].filter(t => t !== was)[Math.floor(Math.random() * 3)];
      sl.d = { type, a: A.id, b: B.id, played: false } });
    planPairs().forEach(x => { const f = [x.a, x.b].filter(id => !on(id)); if (d === 1) sit.push(...f); else if (f.length === 2) sit.push(S.w[x.a].fat >= S.w[x.b].fat ? x.a : x.b) }); return sit };
  /* the night itself: the planned matches go on, the best last */
  const planPPV = () => { const c = S.card.p, sh = curShow(); if (!sh.ppv || !plan || plan.at !== AW()) return; const ms = c.filter(sl => sl.k === 'match' && !sl.opt), fixed = sl => sl.d && (isSp(sl.d) || sl.d.tour || sl.d.title && promiseOf(sl.d) && !planPairs().some(x => inMatch(sl.d, x.a, x.b)));
    const L = planPairs().filter(x => [x.a, x.b].every(id => W0(id) && !S.w[id].inj && !ms.some(sl => fixed(sl) && sl.d.sides.flat().includes(id)))).map(x => { const m = { type: 'singles', stip: 'std', sides: [[x.a], [x.b]], winner: S.w[x.a].pop >= S.w[x.b].pop ? 0 : 1, title: (eligibleTitles({ type: 'singles', sides: [[x.a], [x.b]] }).filter(t => S.titles[t].kind === 'singles' && S.titles[t].holders.length))[0] || '' };
      const raw = k => rateMatch(Object.assign({}, m, { stip: k }), { ppv: sh.ppv, preview: true }).raw, f = S.fs && S.fs[key(x.a, x.b)], end = f && f.dir && FD_STIPS[f.dir.r] ? f.dir.r : '';
      const can = k => stipOk(k, 'singles', true, m) && stipPrice(k, 'p') <= bgLeft('p', c, { noProd: true }); let st = end; if (!st) { st = stipFor(S.w[x.a], S.w[x.b], can); if (raw(st) <= raw('std')) st = 'std' } m.stip = st; return { x, m, v: raw(st) } }).sort((a, b) => b.v - a.v);
    ms.forEach(sl => { if (sl.d && sl.d.sides && !fixed(sl) && L.some(q => sl.d.sides.flat().some(id => id === q.x.a || id === q.x.b))) sl.d = null });
    L.forEach((q, i) => { const main = ms[ms.length - 1]; let sl = !i && !fixed(main) ? main : ms.slice().reverse().find(sl => !sl.d && sl !== main) || (!main.d ? main : null); if (!sl) return;
      if (sl.d) { const e = ms.find(z => !z.d); if (e) e.d = sl.d } sl.d = q.m; planOld[key(q.x.a, q.x.b)] = AW(); cur.planN = (cur.planN || 0) + 1; cur.planHeat = (cur.planHeat || 0) + heatOf(q.x.a, q.x.b); if (promiseOf(q.m)) cur.planSigned = (cur.planSigned || 0) + 1;
      if (!i) { const pr = c.slice(0, c.indexOf(sl)).find(z => z.k === 'promo' && !z.d); if (pr) { const [A, B] = [S.w[q.x.a], S.w[q.x.b]].sort((a, b) => b.mic - a.mic); pr.d = { type: 'callout', a: A.id, b: B.id, played: false } } } }) };

  /* the checklist: the must-dos a player books by hand before tapping Suggest the rest (Suggest's own pre-v265 logic) */
  const bookChecklist = () => {
    const sh = curShow(); const c = S.card.p; const used = new Set(); let n = 0;
    c.forEach(sl => { if (!sl.d) return; if (sl.k === 'match') sl.d.sides.flat().forEach(id => id && used.add(id)); if (sl.k === 'promo') { used.add(sl.d.a); if (sl.d.b) used.add(sl.d.b) } if (sl.k === 'chal' && sl.d.c) used.add(sl.d.c); if (sl.k === 'xo') used.add(sl.d.a) });
    (S.trials || []).forEach(t => { if (t.goal === 'rest') used.add(t.a) });
    const W = id => S.w[id]; const ok = id => { const w = W(id); return !!(w && w.own === 'p' && !w.inj && !used.has(id)) };
    const mIdx = () => c.map((sl, i) => sl.k === 'match' && !sl.opt ? i : -1).filter(i => i >= 0); const mainI = () => { const l = mIdx(); return l[l.length - 1] };
    const empty = () => mIdx().filter(i => !c[i].d);
    const onCard = id => c.some(sl => sl.d && (sl.k === 'match' ? sl.d.sides.flat().includes(id) : sl.k === 'promo' && (sl.d.a === id || sl.d.b === id)));
    const fit = w => sta(w) >= 100 - FAT_RISK;
    const pool = (g, ex) => ownList('p').filter(w => ok(w.id) && (!g || w.g === g) && fit(w) && !(ex || []).includes(w.id)).sort((a, b) => b.pop - a.pop);
    /* v354: picks the opponent the way a player reads the match tell — the game's own preview (opt.crude: the old pop formula) */
    const oppFor = (a, ex, g) => { let bo = null, bv = -1e9; pool(g || W(a).g, [a].concat(ex || [])).slice(0, opt.crude ? 12 : 30).forEach(w => { if (inTeam(a, w.id)) return;
      let v; if (opt.crude) v = w.pop + heatOf(a, w.id) * 1.2 + chemOpp(W(a), w) * 1.2 - recentMeets(a, w.id).length * 25;
      else { try { v = rateMatch({ type: 'singles', stip: 'std', sides: [[a], [w.id]], winner: 0, title: '' }, { ppv: sh.ppv, preview: true }).raw } catch (e) { v = -1e9 } }
      if (v > bv) { bv = v; bo = w } }); return bo };
    const winner = (sides, force) => { if (force != null) return force; let bi = 0, bv = -1e9; sides.forEach((sd, i) => { const v = avg(sd.map(id => W(id).pop + (W(id).mom || 0) * 3)) + (sd.some(id => typeof ccOn === 'function' && ccOn(W(id))) ? 50 : 0); if (v > bv) { bv = v; bi = i } }); return bi };
    const put = (i, type, sides, o) => { o = o || {}; c[i].d = { type, stip: o.stip || 'std', sides, winner: winner(sides, o.win), title: o.title || '' }; sides.flat().forEach(id => used.add(id)); n++ };
    const slotFor = main => { const e = empty(); if (!e.length) return -1; const mi = mainI(); if (main) return e.includes(mi) ? mi : -1; const nm = e.filter(i => i !== mi); return nm.length ? nm[0] : e[0] };
    const singlesTitle = (a, b) => (eligibleTitles({ type: 'singles', sides: [[a], [b]] }).filter(t => S.titles[t].kind === 'singles' && S.titles[t].holders.length))[0] || '';
    const step = (name, f) => { if ((opt.skip || []).includes(name)) return; if (opt.stepP && Math.random() >= (opt.stepP[name] ?? 1)) return; const n0 = n; try { f() } catch (e) { errs.push('checklist ' + name + ': ' + e.message) } if (n > n0) cur.cl[name] = (cur.cl[name] || 0) + n - n0 };
    /* 0 · opt.mandHard: tonight's part of the network's mandate gets its spot before anything else */
    step('mandate first', () => { const md = opt.mandHard && S.mand && S.mand.p; if (!md || md.done || md.due < S.week) return;
      if (md.k === 'debut') { const r = ownList('p').find(w => w.deb && ok(w.id)); if (!r || onCard(r.id)) return; const o = oppFor(r.id), i = slotFor(false); if (o && i >= 0) put(i, 'singles', [[r.id], [o.id]]) }
      if (md.k === 'arcpay') for (const a of mandArcs(md)) { if (a.stage === 'pay' && AW() < (a.payFrom || 0) || onCard(a.a)) continue;
        /* a player can book someone who's tired (arcFill, the game's own helper, won't) */ const f0 = ownList('p').map(w => [w, w.fat]); let i; try { f0.forEach(([w]) => { w.fat = 0 }); i = arcFill(a, c);
          /* drag a tournament match out of the main event when the payoff needs that spot */ const mi = mainI(), e = empty()[0]; if (i < 0 && e != null && c[mi].d && c[mi].d.tour) { const d = c[mi].d; c[e].d = d; c[mi].d = null; i = arcFill(a, c); if (i < 0) { c[mi].d = d; c[e].d = null } } } finally { f0.forEach(([w, x]) => { if (x === undefined) delete w.fat; else w.fat = x }) } if (i < 0) continue; const d = c[i].d; (c[i].k === 'match' ? d.sides.flat() : [d.a, d.b]).forEach(id => id && used.add(id)); n++; break } });
    /* 1 · promised and contracted matches due tonight */
    step('promises', () => duePromises().forEach(pr => { if (!ok(pr.a) || !ok(pr.b)) return; const big = pr.kind === 'contract' || pr.kind === 'shot' || pr.ppv; let i = slotFor(big); if (i < 0) i = slotFor(false); if (i < 0) return;
      const t = pr.title && S.titles[pr.title] && S.titles[pr.title].holders.length ? pr.title : singlesTitle(pr.a, pr.b); put(i, 'singles', [[pr.a], [pr.b]], { stip: pr.stip || 'std', title: t }) }));
    /* 2 · contract clauses: a main event owed, a title shot owed, every PPV */
    step('clauses', () => { if (typeof dealOwed === 'function') dealOwed().forEach(({ w, k }) => { if (!ok(w.id) && !(k === 'me' && onCard(w.id))) return; const d = w.deal;
      if (k === 'me' && !onCard(w.id) && d.me.need - d.me.got >= d.me.by - AW() + 1) { const i = slotFor(true); const o = oppFor(w.id); if (i >= 0 && o) put(i, 'singles', [[w.id], [o.id]]) }
      else if (k === 'shot' && AW() >= d.shot.by - 1 && !onCard(w.id)) { const t = Object.values(S.titles).find(t => t.kind === 'singles' && t.g === w.g && t.holders.length === 1 && ok(t.holders[0])); const i = slotFor(false); if (t && i >= 0) put(i, 'singles', [[t.holders[0]], [w.id]], { title: t.id }) }
      else if (k === 'ppv' && sh.ppv && !onCard(w.id)) { const i = slotFor(false); const o = oppFor(w.id); if (i >= 0 && o) put(i, 'singles', [[w.id], [o.id]]) } }) });
    /* 3 · pitch trials a match can keep */
    step('trials', () => (S.trials || []).forEach(t => { const A = W(t.a); if (!A || A.own !== 'p' || A.inj || onCard(t.a) || !ok(t.a)) return; const B = t.b && W(t.b);
      if (t.goal === 'vs' && B && ok(t.b)) { const i = slotFor(false); if (i >= 0) put(i, 'singles', [[t.a], [t.b]]) }
      else if (t.goal === 'me') { const i = slotFor(true); const o = oppFor(t.a); if (i >= 0 && o) put(i, 'singles', [[t.a], [o.id]]) }
      else if (t.goal === 'wins') { const i = slotFor(false); const l = pool(A.g, [t.a]).filter(w => w.pop <= A.pop + 5); const o = l[l.length > 3 ? 2 : 0] || oppFor(t.a); if (i >= 0 && o) put(i, 'singles', [[t.a], [o.id]], { win: 0 }) }
      else if (t.goal === 'title' && t.title && S.titles[t.title]) { const T = S.titles[t.title]; if (T.kind === 'singles' && T.holders.length === 1 && ok(T.holders[0])) { const i = slotFor(false); if (i >= 0) put(i, 'singles', [[T.holders[0]], [t.a]], { title: T.id }) } }
      else if (t.goal === 'team' && B && ok(t.b)) { const opp = pool(A.g, [t.a, t.b]).slice(0, 2); const i = slotFor(false); if (i >= 0 && opp.length === 2) put(i, 'tag', [[t.a, t.b], opp.map(w => w.id)]) } }));
    /* 3½ · v426: each running arc's next step (or its payoff), the way the checklist's Book it does it */
    step('arcs', () => { if (typeof arcAutoHold === 'function' && opt.hold !== false) arcAutoHold(); if (typeof arcFill !== 'function') return; (S.arcs || []).forEach(a => { if (a.done || !W(a.a) || W(a.a).own !== 'p') return; if (a.stage === 'pay' && AW() < (a.payFrom || 0)) return;
      if (onCard(a.a)) return; const i = arcFill(a, c); if (i >= 0) { const sl = c[i]; if (sl.k === 'match') sl.d.sides.flat().forEach(id => used.add(id)); else { used.add(sl.d.a); if (sl.d.b) used.add(sl.d.b) } n++ } }) });
    /* 3¾ · v759: a feud that needs a direction gets one (the first offered that ends in a match), and on a PPV a directed feud gets its ending */
    step('directions', () => { if (typeof fdOpen !== 'function') return; for (const k in (S.fs || {})) { const f = S.fs[k]; const [a, b] = k.split('|'); if (!f || !W(a) || !W(b) || W(a).own !== 'p' || W(b).own !== 'p') continue; const h = S.heat[k] || 0;
      if (!f.dir && h >= FD_ASK && h < FD_AT) { const l = fdOpts(k); fdOpen(a, b); fdPick(l.find(i => FD_STIPS[FD_DIRS[i].r]) ?? l[0]); try { closeModal() } catch (e) { } }
      else if (f.dir && sh.ppv && ok(a) && ok(b)) { const i = slotFor(false); if (i >= 0) put(i, 'singles', [[a], [b]], { stip: FD_STIPS[f.dir.r] ? f.dir.r : 'std' }) } } });
    /* 4 · titles: crown your vacant belts (every new game starts with them vacant), then the most overdue defense (up to 3 on a PPV) */
    step('defenses', () => { const mine = t => !t.br || t.br === 'p';
      const vac = Object.values(S.titles).filter(t => !t.holders.length && mine(t) && (t.kind === 'singles' || t.kind === 'tag'));
      const idle = Object.values(S.titles).filter(t => t.holders.length && t.holders.every(h => W(h) && W(h).own === 'p') && t.last != null && S.week - t.last >= (sh.ppv ? 2 : 4)).sort((a, b) => a.last - b.last);
      let k = c.filter(sl => sl.k === 'match' && sl.d && sl.d.title).length; const max = sh.ppv ? 3 : 1;
      for (const t of vac) { if (k >= max) break; if (c.some(sl => sl.k === 'match' && sl.d && sl.d.title === t.id)) continue; const i = slotFor(false); if (i < 0) break;
        let sides = null;
        if (t.kind === 'singles') { const l = pool(t.g); const o = l[0] && oppFor(l[0].id, [], t.g); if (o) sides = [[l[0].id], [o.id]] }
        else { const tm = S.teams.map(tt => tt.m.filter(id => ok(id) && W(id).g === t.g && fit(W(id)))).filter(a => a.length >= 2).map(a => a.slice(0, 2)); const b = tm[0] && tm.find(a => !a.some(id => tm[0].includes(id))); if (b) sides = [tm[0], b];
          /* no two named teams in the division: two pairs of its best healthy wrestlers (unnamed pairs can win tag gold) */
          else { const l = pool(t.g).slice(0, 4).map(w => w.id); if (l.length === 4) sides = [[l[0], l[3]], [l[1], l[2]]] } }
        if (sides && eligibleTitles({ type: sides[0].length > 1 ? 'tag' : 'singles', sides }).includes(t.id)) { put(i, sides[0].length > 1 ? 'tag' : 'singles', sides, { title: t.id }); k++ } }
      for (const t of idle) { if (k >= max) break; if (c.some(sl => sl.k === 'match' && sl.d && sl.d.title === t.id)) continue; if (!t.holders.every(ok)) continue;
        const per = t.holders.length; const i = slotFor(false); if (i < 0) break;
        if (per === 1) { const o = oppFor(t.holders[0], [], t.g); if (o) { put(i, 'singles', [t.holders.slice(), [o.id]], { title: t.id }); k++ } }
        else { const opp = pool(t.g, t.holders).slice(0, per).map(w => w.id); if (opp.length === per) { put(i, per === 2 ? 'tag' : 'trios', [t.holders.slice(), opp], { title: t.id }); k++ } } } });
    /* 5 · the weekly goal, when it's about who's on the card */
    step('goal', () => { const g = S.goal && S.goal.p; if (!g || g.w !== AW() || g.done) return; const has = f => c.some(sl => sl.k === 'match' && sl.d && f(sl.d));
      if (g.k === 'women' && !has(m => m.sides.flat().every(id => W(id) && W(id).g === 'F'))) { const l = pool('F'); const i = slotFor(false); if (i >= 0 && l.length >= 2) { const o = oppFor(l[0].id, [], 'F'); if (o) put(i, 'singles', [[l[0].id], [o.id]]) } }
      if (g.k === 'title' && !has(m => m.title)) { const t = Object.values(S.titles).find(t => t.kind === 'singles' && t.holders.length === 1 && ok(t.holders[0])); const i = slotFor(false); if (t && i >= 0) { const o = oppFor(t.holders[0], [], t.g); if (o) put(i, 'singles', [[t.holders[0]], [o.id]], { title: t.id }) } }
      if (g.k === 'rookie' && !has(m => m.sides.flat().some(id => W(id) && W(id).rookie))) { const r = ownList('p').find(w => w.rookie && ok(w.id) && fit(w)); const i = slotFor(false); if (r && i >= 0) { const o = oppFor(r.id); if (o) put(i, 'singles', [[r.id], [o.id]]) } } });
    /* 5½ · v426: a network mandate to turn someone, due tonight and no turn arc paying it off: a Heel / Face Turn promo */
    /* the network mandate, the way an attentive player chases it (opt.mandates false: never), every week until it's delivered.
       me4 books the pair the network named (md.pair, with its stipulation md.stip) as the main event, moving whatever was there;
       feud45 books the feud it named (md.fk) on every TV show (a match when both are fit, a callout either way); show4 and win2
       (no longer handed out offline) get the best singles main event it can draw; arcpay is the arcs step's payoff; grow has
       nothing to book. The roster mandates (women2, newchamp, tagdef, debut, rookie: a prospect's win) are booked until
       delivered too; turn waits for its last week or two (a turn arc may pay it off first). */
    step('mandate', () => { const md = S.mand && S.mand.p; if (!md || md.done || opt.mandates === false || md.due < S.week) return;
      if (md.k === 'me4' && sh.ppv) return;
      /* me4: the pair the network named (md.pair, the surest one when it was handed out) if both are fit, else the surest now */
      /* a player chasing it makes room: the pair comes out of any other match and the main event moves down (or off) the card */
      const free = id => { const w = W(id); return !!(w && w.own === 'p' && !w.inj) };
      if (md.k === 'me4' && (md.pair || []).length === 2 && md.pair.every(free)) { const P = md.pair; const mi = mainI();
        if (!(c[mi] && c[mi].d && c[mi].d.type === 'singles' && P.every(id => c[mi].d.sides.flat().includes(id)))) {
          c.forEach((sl, j) => { if (j !== mi && sl.k === 'match' && sl.d && sl.d.sides.flat().some(id => P.includes(id))) { sl.d.sides.flat().forEach(id => used.delete(id)); sl.d = null } });
          c.forEach(sl => { if (sl.k === 'promo' && sl.d && (P.includes(sl.d.a) || P.includes(sl.d.b))) { [sl.d.a, sl.d.b].forEach(id => id && used.delete(id)); sl.d = null } });
          if (c[mi] && c[mi].d) { const d = c[mi].d; c[mi].d = null; const e = empty().filter(j => j !== mi)[0]; if (e != null) c[e].d = d; else d.sides.flat().forEach(id => used.delete(id)) }
          P.forEach(id => used.delete(id)); const st = md.stip && md.stip !== 'std' && stipPrice(md.stip, 'p') <= S.money.p ? md.stip : 'std'; put(mi, 'singles', [[P[0]], [P[1]]], { stip: st }) } return }
      if (['me4', 'show4', 'win2'].includes(md.k) && !(md.k === 'win2' && sh.ppv)) { const i = slotFor(true); if (i < 0) return; const top = pool().slice(0, 10); let best = null, bv = -1e9;
        top.forEach(x => top.forEach(y => { if (y === x || y.g !== x.g || inTeam(x.id, y.id)) return; const can = k => stipOk(k, 'singles', !!sh.ppv) && stipPrice(k, 'p') <= (typeof bgLeft === 'function' ? bgLeft('p', c, { noProd: true }) : S.money.p);
          [...new Set([stipFor(x, y, can), 'std'])].forEach(k => {
            let v = -1e9; try { const r = rateMatch({ type: 'singles', stip: k, sides: [[x.id], [y.id]], winner: 0, title: '' }, { ppv: sh.ppv, preview: true }); v = md.k === 'me4' ? r.lo : (r.lo + r.hi) / 2 } catch (e) { }
            if (v > bv) { bv = v; best = [x.id, y.id, k] } }) }));
        if (best) put(i, 'singles', [[best[0]], [best[1]]], { stip: best[2] }); return }
      /* feud45: the feud the network named (md.fk) every TV week: out of their other segments, a match between them when both are
         fit, and a callout either way (a promo costs no stamina) */
      if (md.k === 'feud45' && md.fk && md.fk.split('|').every(free) && !sh.ppv) { const P = md.fk.split('|');
        c.forEach(sl => { if (!sl.d) return; const ids = sl.k === 'match' ? sl.d.sides.flat() : [sl.d.a, sl.d.b]; if (ids.some(id => P.includes(id))) { ids.forEach(id => id && used.delete(id)); sl.d = null } });
        const i = P.every(id => fit(W(id))) ? slotFor(false) : -1; if (i >= 0) put(i, 'singles', [[P[0]], [P[1]]]);
        const sl = c.find(x => x.k === 'promo' && !x.opt && !x.d); const [a, b] = W(P[0]).mic >= W(P[1]).mic ? P : [P[1], P[0]]; if (sl) { sl.d = { type: 'callout', a, b, played: false }; used.add(a); used.add(b); n++ } return }
      if (md.k === 'feud45') { const fk = null; const k = fk || Object.keys(S.heat || {}).filter(k => (S.heat[k] || 0) < FEUD_PAY && k.split('|').every(id => ok(id) && fit(W(id)) && W(id).g === W(k.split('|')[0]).g) && !inTeam(...k.split('|'))).sort((a, b) => S.heat[b] - S.heat[a])[0];
        if (k) { const [a, b] = k.split('|'); const i = slotFor(false); if (i >= 0) put(i, 'singles', [[a], [b]]);
          /* and a callout between them in an open promo spot */
          const sl = c.find(x => x.k === 'promo' && !x.opt && !x.d); if (sl && i >= 0) { sl.d = { type: 'callout', a: W(a).mic >= W(b).mic ? a : b, b: W(a).mic >= W(b).mic ? b : a, played: false }; n++ } } return }
      if (md.k === 'turn' && md.due - S.week > 1) return; const has = f => c.some(sl => sl.k === 'match' && sl.d && f(sl.d));
      if (md.k === 'turn' && md.due === S.week && !(S.arcs || []).some(a => ['heelturn', 'faceturn'].includes(a.k) && a.stage === 'pay')) { const w = ownList('p').filter(x => ok(x.id) && x.pop < 80 && !onCard(x.id)).sort((a, b) => b.mic - a.mic)[0]; const sl = c.find(x => x.k === 'promo' && !x.d); if (w && sl) { sl.d = { type: 'turn', a: w.id, b: null, played: false }; used.add(w.id); n++ } }
      if (md.k === 'women2') { for (let k = 0; k < 2; k++) { const cnt = c.filter(sl => sl.k === 'match' && sl.d && sl.d.sides.flat().every(id => W(id) && W(id).g === 'F')).length; if (cnt >= 2) break; const l = pool('F'); const i = slotFor(false); if (i < 0 || l.length < 2) break; const o = oppFor(l[0].id, [], 'F'); if (o) put(i, 'singles', [[l[0].id], [o.id]]); else break } }
      /* the game's own live line says whether tonight's card already delivers it */
      const done = () => { try { return mandLive(md).s === 'y' } catch (e) { return false } };
      const tm = () => c.filter(sl => sl.k === 'match' && sl.d && sl.d.title && S.titles[sl.d.title]);
      if (md.k === 'newchamp' && !done()) {
        /* a title match already on the card: the challenger of yours wins it */
        for (const sl of tm()) { const T = S.titles[sl.d.title]; if (T.kind !== 'singles') continue; const i = sl.d.sides.findIndex(sd => !sd.includes(T.holders[0]) && sd.every(id => W(id) && W(id).own === 'p')); if (i >= 0) { const w0 = sl.d.winner; sl.d.winner = i; if (done()) break; sl.d.winner = w0 } }
        if (!done()) { const t = Object.values(S.titles).filter(t => t.kind === 'singles' && (!t.br || t.br === 'p') && !tm().some(sl => sl.d.title === t.id) && (t.holders.length ? t.holders.length === 1 && ok(t.holders[0]) : true)).sort((a, b) => (a.last || 0) - (b.last || 0))[0]; const i = slotFor(false);
          if (t && i >= 0) { if (t.holders.length) { const o = oppFor(t.holders[0], [], t.g); if (o) put(i, 'singles', [[t.holders[0]], [o.id]], { title: t.id, win: 1 }) } else { const l = pool(t.g); const o = l[0] && oppFor(l[0].id, [], t.g); if (o) put(i, 'singles', [[l[0].id], [o.id]], { title: t.id, win: 0 }) } } } }
      if (md.k === 'tagdef' && !done()) {
        for (const sl of tm()) { const T = S.titles[sl.d.title]; if (T.kind === 'singles') continue; const i = sl.d.sides.findIndex(sd => T.holders.every(id => sd.includes(id))); if (i >= 0) { sl.d.winner = i; if (done()) break } }
        /* the champions are in another (non-title) match, or the card is full: clear that match, the way a player would move them */
        const clear = sl => { sl.d.sides.flat().forEach(id => used.delete(id)); sl.d = null };
        if (!done()) { const t0 = Object.values(S.titles).find(t => t.kind !== 'singles' && t.holders.length && t.holders.every(id => W(id) && W(id).own === 'p' && !W(id).inj) && !tm().some(sl => sl.d.title === t.id));
          if (t0) { c.forEach(sl => { if (sl.k === 'match' && sl.d && !sl.d.title && sl.d.sides.flat().some(id => t0.holders.includes(id))) clear(sl) });
            if (slotFor(false) < 0) { const sl = c.find((sl, i) => sl.k === 'match' && !sl.opt && sl.d && !sl.d.title && i !== mainI()); if (sl) clear(sl) } } }
        if (!done()) { const t = Object.values(S.titles).find(t => t.kind !== 'singles' && t.holders.length && t.holders.every(ok) && !tm().some(sl => sl.d.title === t.id)); const i = slotFor(false); if (t && i >= 0) { const opp = pool(t.g, t.holders).slice(0, t.holders.length).map(w => w.id); if (opp.length === t.holders.length) put(i, t.holders.length === 2 ? 'tag' : 'trios', [t.holders.slice(), opp], { title: t.id, win: 0 }) } } }
      /* a signing who hasn't debuted yet (w.deb) on the card; sign the best free agent the bank can pay for if there's none */
      if (md.k === 'debut' && !done()) { let r = ownList('p').find(w => w.deb && ok(w.id));
        if (!r && ownList('p').length < 30) { const fa = Object.values(S.w).filter(w => onMarket(w) && !w.retd && !w.inj && !dealNeedsOffer(w) && signCost(w) <= S.money.p).sort((a, b) => b.pop - a.pop)[0]; if (fa) { sign(fa.id); if (fa.own === 'p') { r = fa; if (!fa.deb) fa.deb = AW() } } }
        const i = slotFor(false); if (r && i >= 0) { const o = oppFor(r.id); if (o) put(i, 'singles', [[r.id], [o.id]]) } }
      /* rookie: a prospect of yours wins — one already on the card gets the win, or one goes on to win */
      if (md.k === 'rookie' && !done()) { const sl = c.find(sl => sl.k === 'match' && sl.d && !sl.d.title && sl.d.sides.some(sd => sd.some(id => W(id) && W(id).rookie && W(id).own === 'p')));
        if (sl) sl.d.winner = sl.d.sides.findIndex(sd => sd.some(id => W(id) && W(id).rookie && W(id).own === 'p'));
        if (!done()) { const r = ownList('p').find(w => w.rookie && ok(w.id) && fit(w)); const i = slotFor(false); if (r && i >= 0) { const o = oppFor(r.id); if (o) put(i, 'singles', [[r.id], [o.id]], { win: 0 }) } } } });
    /* 6 · the crowd's chant: a spot in a match */
    step('chant', () => { const ch = S.chant && S.chant.p; if (ch && ch.w === AW() && !ch.hit && ok(ch.id) && !onCard(ch.id) && fit(W(ch.id))) { const i = slotFor(false); const o = oppFor(ch.id); if (i >= 0 && o) put(i, 'singles', [[ch.id], [o.id]]) } });
    /* 7 · promos a trial asks for */
    step('promos', () => { const want = (S.trials || []).filter(t => t.goal === 'seg' && (!t.kind || t.kind === 'promo')).map(t => t.a).filter(id => W(id) && W(id).own === 'p' && !W(id).inj && !onCard(id));
      c.forEach(sl => { if (sl.d || sl.k !== 'promo' || sl.opt) return; const w = want.shift(); if (w) { sl.d = { type: W(w).mic >= 70 ? 'callout' : 'vignette', a: w, b: null, played: false }; n++ } }) });
    return n;
  };

  /* the office line: a wrestler's pitch gets a trial when one's on offer, otherwise a gentle no */
  const answerPitch = () => {
    if (!S.pitch || typeof PITCHES === 'undefined' || !PITCHES[S.pitch.k]) { S.pitch = null; return }
    const P = PITCHES[S.pitch.k]; try { /* v382: players only see the answers pitchChoices offers (Go for it / Sorry, not right now since v382; older builds also had a trial) */
      const offer = (typeof pitchChoices === 'function' ? pitchChoices(S.pitch) : [{k:'try'},{k:'go'},{k:'no'}]).filter(c => c.k === 'no' || !c.cost || S.money.p >= c.cost).map(c => c.k);
      const yes = offer.includes('try') ? 'try' : 'go';
      const want = opt.pitch || (opt.checklist && Math.random() < .5 ? yes : 'no'); pitchChoose(want !== 'no' && P[want] && (opt.pitch || offer.includes(want)) ? want : 'no'); cur.pitch = cur.pitch || {}; cur.pitch[S.pitchK && S.pitchK.slice(-1)[0] || '?'] = 1 } catch (e) { errs.push('pitch ' + e.message) }
    S.pitch = null; try { closeModal() } catch (e) { }
  };

  /* opt.from (check-mandates.py): carry on from a saved game (JSON of S) instead of starting a new one */
  if (opt.from) S = JSON.parse(opt.from); else newGame('Bot', 'Rival', opt.diff, null, { as: !!opt.as, sbs: !!opt.sbs });
  // draft: both sides use the game's own draft picker
  /* opt.draft (draft-sweep.py): how the bot spends its cap. 'auto' = the game's picker; 'random' = any wrestler that fits; 'stars' = the most popular
     wrestler that fits every pick, cheap fill at the end; a number (e.g. .7) = the game's picker held to that share of the cap */
  const dr = opt.draft == null ? 'auto' : opt.draft;
  if (typeof dr === 'number' && S.draft) S.draft.capB = { p: Math.round(S.draft.cap * dr), ai: S.draft.cap };
  const starPick = () => { const mine = ownList('p'), needF = mine.length >= 3 && mine.filter(w => w.g === 'F').length / mine.length < .3; let l = Object.values(S.w).filter(w => inPool(w) && draftOk(w, 'p')); if (needF && l.some(w => w.g === 'F')) l = l.filter(w => w.g === 'F'); return l.sort((a, b) => b.pop - a.pop || mkt(a) - mkt(b))[0] };
  /* 'random': a newcomer's draft — any wrestler that fits the pick, ignoring popularity, price and fit (keeps a third women like starPick) */
  const randPick = () => { const mine = ownList('p'), needF = mine.length >= 3 && mine.filter(w => w.g === 'F').length / mine.length < .3; let l = Object.values(S.w).filter(w => inPool(w) && draftOk(w, 'p')); if (needF && l.some(w => w.g === 'F')) l = l.filter(w => w.g === 'F'); return l[Math.floor(Math.random() * l.length)] };
  let g = 0; while (S.phase === 'draft' && g++ < 2000) { const b = onClock(); const c = b === 'p' && dr === 'stars' ? starPick() || draftChoice(b) : b === 'p' && dr === 'random' ? randPick() || draftChoice(b) : draftChoice(b); if (!c) { finishDraft(); break } draftPick(c.id, b) }
  const draftOut = { payroll: payroll('p'), cap: econCap(), draftCap: S.draft && S.draft.cap, bank: S.money.p, top6: ownList('p').map(w => w.pop).sort((a, b) => b - a).slice(0, 6).reduce((a, x) => a + x, 0) / 6, n80: ownList('p').filter(w => w.pop >= 80).length, aiPay: payroll('ai'), aiBank: S.money.ai };
  if (S.draft) delete S.draft.capB;
  const wlog = []; let signed = 0, resigned = 0, faSpend = 0;

  const C0 = o => { try { const c = (S.last || o).cash.ai; return [c.tix + c.merch + c.ad + (c.gate || 0), c.stip, c.prod, c.bill || 0].map(Math.round) } catch (e) { return null } };
  const seasons = [];
  let cur = null;
  /* network mandates offered and settled, per season (both sides): mandNew hands one out, mandPay settles it ('ok' / 'fail').
     The game's two functions are wrapped once per page; each SIM call points the wrapper at its own counter. */
  const mdSeen = new WeakSet(); /* each mandate counts once as offered, in the season it's first seen (the one a game starts with too) */
  const mdCount = () => { if (!cur) return; for (const b of ['p', 'ai']) { const md = S.mand && S.mand[b]; if (md && !md.done && !mdSeen.has(md)) { mdSeen.add(md); const k = 'md' + b; cur[k] = cur[k] || {}; (cur[k][md.k] = cur[k][md.k] || [0, 0, 0])[0]++ } } };
  window.__mdOn = { count: mdCount, pay: (b, ok) => { mdCount(); const md = S.mand && S.mand[b]; if (cur && md && !md.done) { const k = 'md' + b; cur[k] = cur[k] || {}; (cur[k][md.k] = cur[k][md.k] || [0, 0, 0])[ok ? 1 : 2]++ } } };
  if (!window.__mdWrap && typeof mandPay === 'function' && typeof mandNew === 'function') { window.__mdWrap = 1; const mp0 = mandPay, mn0 = mandNew;
    mandNew = function (b) { const r = mn0.apply(this, arguments); window.__mdOn.count(); return r };
    mandPay = function (b, notes, ok) { window.__mdOn.pay(b, ok); return mp0.apply(this, arguments) } }
  const startSeason = () => { cur = { hr0: window.hrN || 0, hrb0: window.hrNb || 0, arc0: [S.arcDone || 0, S.arcGreatN || 0, S.arcFailN || 0, S.arcBrkN || 0], season: typeof seasonNo === 'function' ? seasonNo() : S.season, weeks: 0, rp: [], rai: [], wins: 0, injP: 0, injAI: 0, promoStars: [], matchStars: [], fans0: { p: S.fans.p, ai: S.fans.ai }, pop0: Object.fromEntries(owned('p').map(w => [w.id, w.pop])), arcPop: [], arcCost: 0, crises: 0, errs: 0, titleChanges: 0, checklist: 0, cl: {}, rested: 0 } };
  startSeason(); mdCount();

  /* opt.mandHard (check-mandates.py): a player who puts the network first. Before spending on anything else they sign the debut (with an
     offer when the free agent wants one, trying the next if they say no) or start an arc short enough for the deadline; the booking half
     is the 'mandate first' step above */
  const mandArcs = md => (S.arcs || []).filter(a => !a.done && W0(a.a) && arcPayWk(a) <= AW() + md.due - S.week).sort((a, b) => (b.stage === 'pay') - (a.stage === 'pay') || arcPayWk(a) - arcPayWk(b));
  const mandFirst = () => { const md = S.phase === 'season' && S.mand && S.mand.p; if (!md || md.done || md.due < S.week) return; const due = AW() + md.due - S.week;
    if (md.k === 'debut' && !ownList('p').some(w => w.deb && !w.inj) && ownList('p').length < 30) {
      const l = Object.values(S.w).filter(w => onMarket(w) && !w.retd && !w.inj && !(w.snub && w.snub.p >= AW())).sort((a, b) => signCost(a) - signCost(b));
      for (const w of l) { const c = signCost(w); if (c > S.money.p) continue;
        if (dealNeedsOffer(w)) { dealSolo(w, { bonus: Math.min(S.money.p, Math.round(c * 1.25)), sal: Math.round(mkt(w) * 1.15), perks: [], len: 'std' }); try { closeModal() } catch (e) { } } else sign(w.id);
        if (w.own === 'p') break } }
    if (md.k === 'arcpay' && !mandArcs(md).some(a => a.stage === 'pay' || AW() + a.need - a.have < due)) { const l = [];
      ownList('p').forEach(w => { if (w.inj || arcCanStart(w.id)) return; arcOffer(w.id).forEach((o, i) => { const n = (ARCS[o.k].need || (ARCS[o.k].stops || []).length) + (ARCS[o.k].offTV || 0); const p = arcPayWk(Object.assign({}, o, { need: n, have: 0, stage: 'build' })); if (p <= due && AW() + n <= due) l.push([n, w.id, i]) }) });
      l.sort((a, b) => a[0] - b[0]); for (const [, id, i] of l) { const n = S.arcs.length; arcStart(id, i); try { closeModal() } catch (e) { } if (S.arcs.length > n) break } } };

  for (let wk = 0; wk < opt.weeks; wk++) {
    try {
      if (S.phase === 'over') {
        cur.end = snapshot(); seasons.push(cur); nextSeason(); closeModal();
        /* the offseason redraft (redraft.js): both sides swap with the game's own picker */
        { let g = 0; while (S.phase === 'draft' && g++ < 400) { const b = onClock(); const c = draftChoice(b); if (!c) { finishDraft(); break } draftPick(c.id, b) } closeModal() }
        startSeason(); mdCount(); continue;
      }
      if (opt.mandHard) try { mandFirst() } catch (e) { errs.push('mandate first: ' + e.message) }
      // the office line
      if (S.crisis) { cur.crises++; try { const C = CRISES[S.crisis.k]; if (C) { const x = crisisCtx(); /* v499: only what the bank can pay for */ const l = typeof bgOptCost === 'function' ? C.ch.filter(o => { const c = bgOptCost(o, x); return !c || c <= S.money.p }) : C.ch; const L = l.length ? l : C.ch; L[Math.floor(Math.random() * L.length)].fx(x) } } catch (e) { errs.push('crisis ' + e.message) } S.crisis = null }
      answerPitch();
      // v356: the network exec's visit — the viewership bonus is collected at the office after each PPV
      if (S.view && S.view.p && S.view.p.due && S.view.p.amt > 0) { S.money.p += S.view.p.amt; S.view.p = { amt: 0, wks: 0 } }
      // v361: a top star at the door about a friend — the attentive bot pays to make a broken promise right, the others brush it off
      /* a wrestler wants a trait goal (traits.js): the one a sensible booker would take (opt.trPick: always that option) */
      if (typeof trVisit === 'function') { let g = 0; while (trVisit() && g++ < 12) { try { const v = trVisit(); trAnswer(opt.trPick != null || typeof trAiGoal !== 'function' ? opt.trPick || 0 : Math.max(0, (o => o.indexOf(trAiGoal(v, o)))(typeof trOffer === 'function' ? trOffer(v) : trOptions(v, v.tr.length + 1)))) } catch (e) { errs.push('traits ' + e.message); break } } }
      /* before v1119, spare spots for the GM's own trait goals went the way the rival filled them; opt.trDoor: only the office door */
      if (opt.checklist && !opt.trDoor && opt.trPick == null && typeof trAiGoal === 'function' && typeof trGoalSet === 'function') { try { trStall('p'); if (typeof aceAuto === 'function') aceAuto('p'); if (typeof trOwnCap === 'function') ownList('p').filter(w => trOpen(w) && !w.inj && !w.retd).sort((a, b) => b.pop - a.pop).forEach(w => { if (trRoom('p') > 0) { const t = trAiGoal(w); if (t) trGoalSet(w, t) } }) } catch (e) { errs.push('trait goals ' + e.message) } }
      if (typeof fgVisit === 'function' && fgVisit()) { const f = fgVisit(); try { fgAnswer(f.v.d < 0 && opt.checklist && !(opt.skip || []).length ? 0 : 1) } catch (e) { errs.push('friends ' + e.message) } }
      /* v542: the network's mandate visit (an acknowledgement) · v711: a pairing asking for a team name gets one from the attentive bot */
      if (typeof mandAccept === 'function' && S.mand && S.mand.p && !S.mand.p.seen && !S.mand.p.done) { try { mandAccept() } catch (e) { errs.push('mandate ' + e.message) } }
      if (opt.checklist && typeof tsVisit === 'function') { let g = 0; while (tsVisit() && g++ < 6) { try { openTsVisit(); const i = document.getElementById('tsName'); if (!i) break; i.value = 'Team ' + nextId(); tsBestow() } catch (e) { errs.push('teams ' + e.message); break } } try { closeModal() } catch (e) { } }
      if (typeof fgDrift === 'function' && fgDrift()) { try { fgDriftAnswer() } catch (e) { errs.push('drift ' + e.message) } }
      // v424: buildings unlock once and are booked show by show — unlock the next one when the bank can carry it and buzz would fill it,
      // then book the biggest one tonight's buzz should fill and the bank can pay for; a top star asking for a bigger room gets a yes when affordable
      if (typeof venuePick === 'function' && opt.venue !== false) { try { const st = venSt('p'), nx = BLDG.find(v => !st.own.includes(v.k)), bz = crowdPull('p', buzzOf('p'));
        if (nx && S.phase === 'season' && S.money.p >= nx.unlock * 1.5 + nx.rent * 8 && bz >= nx.pull + .05 && venueBuy('p', nx.k) === 'ok') cur.venue = nx.k;
        if (typeof venAsker === 'function' && venAsker('p')) { const a = venAsker('p'); venAnswer(opt.checklist && S.money.p >= a.W.rent * 4 + (venOwns('p', a.W.k) ? 0 : a.W.unlock)); if (S.venue.p.prom && !venOwns('p', S.venue.p.prom.k)) venueBuy('p', S.venue.p.prom.k) }
        const pr = S.venue.p.prom; const pick = (pr && venOwns('p', pr.k) && S.money.p >= BLDG.find(v => v.k === pr.k).rent) ? BLDG.find(v => v.k === pr.k) : BLDG.slice().reverse().find(v => st.own.includes(v.k) && (!v.pull || bz >= v.pull + .05) && S.money.p >= v.rent * 3) || BLDG[0];
        venuePick('p', pick.k); cur.vk = cur.vk || {}; if (!curShow().ppv) cur.vk[pick.k] = (cur.vk[pick.k] || 0) + 1 } catch (e) { errs.push('venue ' + e.message) } }
      else if (typeof venueMove === 'function' && opt.venue !== false) { try { const st = S.venue && S.venue.p, i = BLDG.indexOf(venOf('p')), up = BLDG[i + 1];
        if (S.money.p < 0 && i > 0 && !(st && st.next)) venueMove('p', -1);
        else if (up && S.phase === 'season' && S.money.p >= up.move * 1.5 + up.rent * 8 && crowdPull('p', buzzOf('p')) >= up.pull + .05) { if (venueMove('p', 1) === 'ok') cur.venue = up.k } } catch (e) { errs.push('venue ' + e.message) } }
      /* v426: arcs — keep both slots busy (opt.arcs false: never). Picks someone who isn't in one yet, mid-card first
         (opt.arcStars: superstars too), and takes a random one of the three on offer (opt.arcPick: always that option) */
      if (typeof arcOffer === 'function' && opt.checklist && opt.arcs !== false && S.phase === 'season') { try { let g = 0;
        while ((S.arcs || []).filter(a => W0(a.a)).length < (opt.arcSlots ?? 2) && g++ < 6) { const l = owned('p').filter(w => !w.inj && !arcCanStart(w.id) && (opt.arcStars || w.pop < 85)).sort((a, b) => opt.arcLow ? a.pop - b.pop + Math.random() * 10 - 5 : (b.pop < 85 ? b.pop : 0) - (a.pop < 85 ? a.pop : 0) + Math.random() * 20 - 10);
          const w = l[0]; if (!w) break; const o = arcOffer(w.id); if (!o.length) { w.arcN = (w.arcN || 0) + 1; continue } const i = opt.arcPick != null ? Math.min(opt.arcPick, o.length - 1) : Math.floor(Math.random() * o.length);
          const m0 = S.money.p; arcStart(w.id, i); try { closeModal() } catch (e) { } if (S.money.p < m0) { cur.arcPop.push(w.pop); cur.arcCost += m0 - S.money.p; cur.arcS = (cur.arcS || 0) + 1; cur.arcK = cur.arcK || {}; cur.arcK[o[i].k] = (cur.arcK[o[i].k] || 0) + 1 } else break } } catch (e) { errs.push('arcs ' + e.message) } }
      // contracts: same rule the offline rival uses
      owned('p').forEach(w => { if (w.con <= 1) { /* opt.len: every re-sign at that length, at the asking price */ const L = opt.len && typeof CON_LENS !== 'undefined' ? CON_LENS[opt.len].x : 1; const c = Math.round(resignCost(w) * L); if (S.money.p >= c && w.mor > 25) { const m0 = S.money.p; if (opt.len) { S.money.p -= c; w.sal = askSal(w); w.con = Math.max(0, w.con) + conTerm(w, 'p', w.con, opt.len); mor(w, 10) } else resign(w.id); resigned += m0 - S.money.p } } });
      /* opt.reckless (v824): chases the biggest name it can pay the bonus for, whatever it does to payroll (40% over on salary), and once the roster is full cuts its least popular wrestler who isn't a champion if it can cover the payout */
      if (opt.reckless && S.phase === 'season') { try { const rc = w => typeof relCost === 'function' ? relCost(w) : 0;
        const fa = Object.values(S.w).filter(w => !w.own && !w.inj && !w.cw && onMarket(w) && w.pop >= 65 && signCost(w) * 1.25 <= S.money.p).sort((a, b) => b.pop - a.pop)[0];
        if (fa) { if (owned('p').length >= 30) { const c = owned('p').filter(w => !isChamp(w.id)).sort((a, b) => a.pop - b.pop)[0]; if (c && S.money.p - rc(c) >= signCost(fa) * 1.25) { cur.payout = (cur.payout || 0) + rc(c); cur.cuts = (cur.cuts || 0) + 1; release(c.id) } }
          if (owned('p').length < 30) { const o = { bonus: Math.round(signCost(fa) * 1.25), sal: Math.round(mkt(fa) * 1.4), perks: [], len: 'std' }; faSpend += o.bonus; dealSign(fa, 'p', o); signed++ } } } catch (e) { errs.push('reckless ' + e.message) } }
      // free agency: top up a thin roster from the market
      /* opt.invest: spend the bank on the best free agent the weekly budget can carry (sealed-bid stars at their asking price) */
      if (opt.invest && S.phase === 'season' && owned('p').length < 30) { const room = weekEst('p') * opt.invest - payroll('p');
        const fa = Object.values(S.w).filter(w => !w.own && !w.inj && onMarket(w) && mkt(w) <= room).sort((a, b) => b.pop - a.pop)[0];
        if (fa && fa.pop >= 60 && S.money.p - signCost(fa) >= econCap() * (opt.reserve == null ? 1.5 : opt.reserve)) { faSpend += signCost(fa); S.money.p -= signCost(fa); fa.sal = mkt(fa); fa.own = 'p'; fa.con = 26; fa.mor = 80; fa.fee = 0; fa.deb = AW(); signed++ } }
      if (owned('p').length < 22) { const fa = Object.values(S.w).filter(w => !w.own && onMarket(w) && !dealNeedsOffer(w)).sort((a, b) => ovr(b) - ovr(a))[0]; if (fa && S.money.p > signCost(fa) * 3) sign(fa.id) }
      // book: the checklist first, then the assistant
      /* a mandate-first player names a tournament field that leaves the people in their arcs free */
      if (opt.mandHard && typeof tourPendingList === 'function' && S.mand && S.mand.p && S.mand.p.k === 'arcpay' && !S.mand.p.done) { const busy = new Set((S.arcs || []).flatMap(a => a.done ? [] : [a.a, a.b, a.c]).filter(Boolean));
        tourPendingList().forEach(k => { const l = ownList('p').filter(w => w.g === TOURS[k].g && !w.inj && !busy.has(w.id)).sort((a, b) => b.pop + b.ring - a.pop - a.ring).slice(0, 4); if (l.length === 4) { const t = tourState('p', k); t.ent = l.map(w => w.id); t.pick = 1; tourReslot(k) } }) }
      if (typeof tourAutoPending === 'function') tourAutoPending();
      let planSit = []; if (opt.plan) try { planPick(); if (curShow().ppv) planPPV(); else planSit = planTV() } catch (e) { errs.push('plan ' + (e.stack || e).split('\n').slice(0, 2).join(' ')) }
      if (opt.checklist) cur.checklist += bookChecklist();
      // stamina (v353: Suggest no longer protects tired wrestlers): the attentive bot sits anyone near injury risk out
      const rested = opt.checklist && !(opt.skip || []).includes('rest') && typeof FAT_RISK !== 'undefined' ? owned('p').filter(w => !w.inj && sta(w) < 100 - FAT_RISK && Math.random() < (opt.restP ?? 1)) : [];
      planSit.forEach(id => { const w = S.w[id]; if (w && w.own === 'p' && !rested.includes(w) && !S.card.p.some(sl => sl.d && (sl.d.sides ? sl.d.sides.flat().includes(id) : sl.d.a === id || sl.d.b === id))) rested.push(w) });
      rested.forEach(w => w.own = 'rest');
      try { if (opt.engaged && typeof suggestCardEngaged === 'function') S.card.p = suggestCardEngaged(); else suggestFill() } finally { rested.forEach(w => w.own = 'p') }
      /* book for the trait goals that are running, the way the rival does (opt.stepP.goal: how often; no checklist, never) */
      if (typeof trBookFor === 'function' && opt.checklist && Math.random() < ((opt.stepP || {}).goal ?? 1)) try { trStall('p'); trBookFor('p', S.card.p, curShow()) } catch (e) { errs.push('trait goals ' + e.message) }
      cur.rested += rested.length;
      // Money in the Bank: cash in by the same rules the rival uses
      if (typeof aiCash === 'function') aiCash('p', S.card.p, curShow());
      if (opt.spend) { S.prod = S.prod || {}; const m = S.money.p / econCap(); S.prod.p = curShow().ppv ? (m > 5 ? 'max' : m > 2 ? 'plus' : 'std') : (m > 6 ? 'max' : m > 3.2 ? 'plus' : 'std') }
      const sh = curShow();
      /* v499: Blood & Guts night: the attentive bot puts its trios/8-man war in the cage (opt.bng false: never) */
      if (opt.checklist && opt.bng !== false && typeof BNG_WEEK !== 'undefined' && S.week === BNG_WEEK && !S.card.p.some(sl => sl.d && sl.d.stip === 'bng')) { const sl = S.card.p.find(sl => sl.k === 'match' && sl.d && (sl.d.type === 'trios' || sl.d.type === 'eight') && !sl.d.title); if (sl) sl.d.stip = 'bng'; else { const on = new Set(); S.card.p.forEach(x => { if (x.d && x.k === 'match') x.d.sides.flat().forEach(id => on.add(id)) }); const ms = S.card.p.filter(x => x.k === 'match' && x.d && !x.d.title && !x.d.sp && !x.d.tour && x.d.type !== 'squash'); const tgt = ms[0];
          if (tgt) { tgt.d.sides.flat().forEach(id => on.delete(id)); const pool = owned('p').filter(w => !w.inj && !on.has(w.id) && (typeof sta !== 'function' || sta(w) >= 60)).sort((a, b) => b.pop - a.pop).slice(0, 6); if (pool.length === 6) tgt.d = { type: 'trios', stip: 'bng', sides: [pool.filter((_, i) => i % 2 === 0).map(w => w.id), pool.filter((_, i) => i % 2 === 1).map(w => w.id)], winner: 0, title: '' } } } }
      { const cnt = b => ((S.card[b]) || []).filter(sl => sl && sl.k === 'match' && sl.d && sl.d.stip && sl.d.stip !== 'std').length; cur.stipP = (cur.stipP || 0) + cnt('p'); if (S.week === (typeof BNG_WEEK !== 'undefined' ? BNG_WEEK : -1)) cur.bngP = ((S.card.p || []).some(sl => sl.d && sl.d.stip === 'bng') ? 1 : 0); cur.minBank = Math.min(cur.minBank == null ? 1e9 : cur.minBank, S.money.p); cur.adv0 = cur.adv0 == null ? ((S.adv && S.adv.p) || 0) : cur.adv0 }
      // play the show: promos by the rival's rules; highlight reels decide which matches get calls (v260+)
      const c = S.card.p;
      c.forEach(sl => { if (sl.d && sl.k === 'promo') { const p = sl.d; delete p.res; p.played = false; if (S.w[p.a] && !S.w[p.a].inj && (!p.b || S.w[p.b] && !S.w[p.b].inj)) (typeof runAutoPromo === 'function' ? runAutoPromo : plainPromo)(p, 'p'); else sl.d = null } else if (sl.d && sl.k === 'match') delete sl.d.ev });
      if (typeof matchMoments === 'function'); /* v904+: the show settles them itself as it airs */ else if (typeof hrAuto === 'function') hrAuto(c, 'p', sh); /* builds before v904 */
      else { /* builds before v260 (for --compare): per-match calls by the rival's rules */
        const ms = c.filter(sl => sl.d && sl.k === 'match'); ms.forEach((sl, j) => { const m = sl.d, main = j === ms.length - 1; if (!validMatch(m)) return;
          if (main && typeof msOn === 'function' && msOn(m)) return msAuto(m, 'p', true); const ev = matchEvent(m, 'p', sh.ppv || main, main ? .65 : 0); if (ev) runEvAI(ev, m) }) }
      const before = Object.fromEntries(Object.values(S.titles).map(t => [t.id, t.holders.join('|')]));
      const w0 = S.week, bankPre = S.money.p, aiPre = S.money.ai, aiEst = weekEst('ai'), aiPay = payroll('ai'); if (typeof opt.beforeAir === 'function') opt.beforeAir(); const out = airShow(); cur.aiW = cur.aiW || []; cur.aiW.push([w0, Math.round(aiEst), aiPay, Math.round(S.money.ai - aiPre), owned('ai').length, Math.round(tvSigned('ai')), C0(out), S.fin && S.fin.ai, (typeof F==='function'&&F('ai')&&F('ai').r)?Object.keys(F('ai').r).length:null]);
      const o = S.last || out;
      Object.values(S.titles).forEach(t => { if (before[t.id] && t.holders.join('|') !== before[t.id]) cur.titleChanges++ });
      if (o && o.fb) { cur.fbd = cur.fbd || {}; for (const b of ['p', 'ai']) { const r = o.fb[b]; if (!r || !r.before) continue; for (const g in r.after) { const k = b + '.' + g; cur.fbd[k] = (cur.fbd[k] || 0) + r.after[g] - r.before[g] } } }
      if (o && o.ratings) { if (o.ratings.p != null) cur.rp.push(o.ratings.p); if (o.ratings.ai != null) cur.rai.push(o.ratings.ai); if (o.hourWin === 'p') cur.wins++ }
      if (o && o.blocks) { const PN = new Set(Object.values(PT).map(x => x.n)); o.blocks.filter(b => b.brand === 'p').forEach(b => b.segs.forEach(s => (PN.has(s.sub) ? cur.promoStars : cur.matchStars).push(s.stars)));
        /* PPV matches, both sides: [stars, 1 for the main event] */
        if (sh.ppv) o.blocks.filter(b => b.brand === 'p' || b.brand === 'ai').forEach(b => { const l = b.segs.filter(s => !PN.has(s.sub)); (cur['ppv' + b.brand] = cur['ppv' + b.brand] || []).push(...l.map((s, i) => [s.stars, i === l.length - 1 ? 1 : 0])) }) }
      { const C = o && o.cash || {}; cur.stipPc = (cur.stipPc || 0) + ((C.p && C.p.stip) || 0); cur.stipAIc = (cur.stipAIc || 0) + ((C.ai && C.ai.stip) || 0);
        if (w0 === (typeof BNG_WEEK !== 'undefined' ? BNG_WEEK : -1)) { cur.bngPrice = stipPrice('bng', 'p'); cur.bankBng = bankPre; cur.bngAI = C.ai && C.ai.stip >= stipPrice('bng', 'ai') * .8 ? 1 : 0; cur.bngPc = C.p && C.p.stip >= stipPrice('bng', 'p') * .8 ? 1 : 0 }
        if (S.debt && S.debt.p > 0) { cur.redWk = (cur.redWk || 0) + 1; cur.redLog = cur.redLog || []; if (cur.redLog.length < 30) cur.redLog.push({ w: w0, m: Math.round(S.money.p), pre: Math.round(bankPre), net: C.p ? C.p.net : null, stip: C.p ? C.p.stip : null, prod: C.p ? C.p.prod : null, fin: S.fin && S.fin.p, adv: S.adv && S.adv.p || 0 }) } if (S.debt && S.debt.ai > 0) { cur.redWkAI = (cur.redWkAI || 0) + 1; cur.redLogAI = cur.redLogAI || []; if (cur.redLogAI.length < 30) cur.redLogAI.push({ w: w0, m: Math.round(S.money.ai), net: C.ai ? C.ai.net : null, stip: C.ai ? C.ai.stip : null, prod: C.ai ? C.ai.prod : null, fin: S.fin && S.fin.ai, n: owned('ai').length }) }
        cur.adv = Math.max(cur.adv || 0, (S.adv && S.adv.p) || 0); cur.advAI = Math.max(cur.advAI || 0, (S.adv && S.adv.ai) || 0); cur.minBankAI = Math.min(cur.minBankAI == null ? 1e9 : cur.minBankAI, S.money.ai) }
      cur.injP += owned('p').filter(w => w.inj > 0).length; cur.injAI += owned('ai').filter(w => w.inj > 0).length;
      cur.weeks++;
      if (S.season === 1 && wlog.length < (opt.logWeeks || 0)) { const fa = Object.values(S.w).filter(w => !w.own && onMarket(w)).sort((a, b) => b.pop - a.pop)[0];
        wlog.push({ w: wlog.length + 1, room: typeof payRoom === "function" ? payRoom("p") : null, ppv: !!sh.ppv, m: S.money.p, mai: S.money.ai, r: o && o.ratings ? o.ratings.p : null, rai: o && o.ratings ? o.ratings.ai : null, won: o && o.hourWin === 'p' ? 1 : 0, f: S.fans.p, fai: S.fans.ai,
          mor: owned('p').reduce((a, w) => a + w.mor, 0) / Math.max(1, owned('p').length), pay: payroll('p'), debt: (S.debt && S.debt.p) || 0, n: owned('p').length, faTop: fa ? fa.pop : 0, signed, fin: S.fin && S.fin.p, cash: o && o.cash && o.cash.p && { tix: o.cash.p.tix, merch: o.cash.p.merch, ad: o.cash.p.ad, gate: o.cash.p.gate || 0, spons: o.cash.p.spons, bill: o.cash.p.bill || 0, prod: o.cash.p.prod || 0, stip: o.cash.p.stip || 0, ceil: o.cash.p.ceil || 0, net: o.cash.p.net }, rs: resigned, fa$: faSpend }) }
      const bad = nanScan(); if (bad.length) errs.push('NaN: ' + bad.slice(0, 5).join(','));
    } catch (e) { errs.push((e && e.stack || String(e)).split('\n').slice(0, 2).join(' ')); cur.errs++; if (cur.errs > 5) break }
  }
  function snapshot() {
    const pops = b => owned(b).map(w => w.pop);
    const cnt = (b, t) => pops(b).filter(p => p >= t).length;
    const allOwned = Object.values(S.w).filter(w => w.own);
    return {
      fansGained: { p: S.fans.p - cur.fans0.p, ai: S.fans.ai - cur.fans0.ai }, fans: { p: S.fans.p, ai: S.fans.ai }, fbd: cur.fbd || null, war: typeof fanWar === 'function' ? 'total' : 'gain', buzz: typeof buzzOf === 'function' ? { p: buzzOf('p'), ai: buzzOf('ai') } : null, venue: S.venue && S.venue.p ? (S.venue.p.k || '') : '', fb: S.fb && S.fb.p ? { p: Object.assign({}, S.fb.p), ai: Object.assign({}, S.fb.ai || {}) } : null,
      reels: (window.hrN || 0) - cur.hr0, reelsBlood: (window.hrNb || 0) - cur.hrb0,
      arcs: { started: cur.arcS || 0, paid: (S.arcDone || 0) - cur.arc0[0], great: (S.arcGreatN || 0) - cur.arc0[1], failed: (S.arcFailN || 0) - cur.arc0[2], brk: (S.arcBrkN || 0) - (cur.arc0[3] || 0), k: cur.arcK || {}, pop: cur.arcPop.length ? cur.arcPop.reduce((a, b) => a + b, 0) / cur.arcPop.length : 0, cost: cur.arcCost },
      rise: (() => { const l = owned('p').filter(w => cur.pop0[w.id] != null); return { up70: l.filter(w => cur.pop0[w.id] < 70 && w.pop >= 75).length, star: l.filter(w => cur.pop0[w.id] < 85 && w.pop >= 85).length, gain: l.filter(w => cur.pop0[w.id] < 75).reduce((a, w) => a + w.pop - cur.pop0[w.id], 0) } })(),
      money: { p: S.money.p, ai: S.money.ai }, payroll: { p: payroll('p'), ai: payroll('ai') },
      roster: { p: owned('p').length, ai: owned('ai').length },
      pop90: cnt('p', 90) + cnt('ai', 90), pop85: cnt('p', 85) + cnt('ai', 85), pop80: cnt('p', 80) + cnt('ai', 80),
      topPop: Math.max(...allOwned.map(w => w.pop)), medPop: allOwned.map(w => w.pop).sort((a, b) => a - b)[Math.floor(allOwned.length / 2)],
      mor: { p: owned('p').reduce((a, w) => a + w.mor, 0) / Math.max(1, owned('p').length), ai: owned('ai').reduce((a, w) => a + w.mor, 0) / Math.max(1, owned('ai').length) },
    };
  }
  if (cur.weeks) { cur.end = snapshot(); seasons.push(cur) }
  return { seasons, errs, draft: draftOut, wlog };
};
