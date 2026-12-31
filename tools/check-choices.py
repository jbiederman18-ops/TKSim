#!/usr/bin/env python3
"""Choice audit: are the office door's answers real choices?

    --pitches  wrestler pitches: "Sorry, not right now" against "Go for it" on the day, and, for a promise, kept and broken
               (BREAK IT: saying yes and breaking it beats saying no; NOT WORTH IT: keeping it is worth less than no;
               NO NEVER / GO NEVER: one answer is never worse than the other)
    --agents   agents' contract calls: the asking price, re-sign fee and how far they'll bend in talks with two shows left
               and on the last show, and what they'd cost off the market
    --visitors every other visitor in the office line (inboxList): the network's rescue offer when you're in the red, arc
               holds, friend groups, trait slots, team names, and the desk's call-ups, reinventions, tampering, medical calls,
               trades, countdown debuts, open challengers and tapes. It plays --visit-weeks on and, whenever one is waiting,
               takes each of its buttons on a copy of the game (up to --cases visits a kind; answers grouped by their first line
               with names and amounts taken out). Every answer's later cost is out of its sight, so these are known and fine:
               med Rush back over Let it heal (re-injury risk), Surgery (healing for good); tamp Let them go and Negotiate
               (the contract running out; talks open a sheet); tape Pass / Keep following / Sign (a later tape; signing opens
               talks); bone I'll handle it myself (the weeks in the red); trade Decline; rein's crowds read SAME (they differ
               later); tr's trait goals read SAME (each pays off weeks later). These are left out (KNOWN, below; --all shows
               them), so read every flag it prints — and any ERR — as real. It names the visitors that never came.

Situations that another system raises (grievances: a wrestler under 55 morale; confrontations: two of yours with CF_MIN+
beef) or that need a rare roster (Retirement whispers), and the raise and beef pitches, are staged on the copy when the
test game doesn't have them: the output marks them [staged].

Plays a few weeks into a season, then for every front-office situation (CRISES: index.html, crises2.js and the packs that
add to it) takes each answer on its own copy of the same game, with the same dice, many times over. It measures what the
answer does right away and prints every situation with each answer's average effect.

    python3 tools/check-choices.py                  # every situation; prints the ones it flags (~20 s)
    python3 tools/check-choices.py --all            # prints every situation with its numbers (~16 KB)
    python3 tools/check-choices.py --only fight,award --trials 60
    python3 tools/check-choices.py --visitors       # every other office visitor (~1 min)

Flags:
  DOMINATED  an answer is no better than another on every measure, on average and at worst, and worse on at least one,
             so nobody should pick it
             (for an answer that spends money, money counts as a measure, so paying for something better is a real trade)
  FLAT       an answer changes almost nothing anyone can see
  SAME       two answers do nearly the same thing
  TV         the answer books a promo on this week's show (opps.js) — measured as if that promo lands; its real effect
             waits on the promo, so treat flags on it as a hint

Measures (the answering wrestler is A, the second one B): fans, money in the bank, weekly payroll, A and B morale and
popularity, everyone else's morale, the roster's In-ring + Mic, A's contract length and tiredness, title prestige, all feud heat and real backstage heat on the roster, weeks A is out, and whether it set up something for later
(a promise, a trial, a TV moment, a tag team, chemistry, a turn, a trait or a crowd). These are immediate effects only: chemistry, traits and other slow effects count as
"later". It changes nothing in the game.
"""
import argparse, asyncio, json, os, re, socket, subprocess, sys, time
import browser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIMS = ['fans', 'money', 'wage', 'Amor', 'Apop', 'Bmor', 'Bpop', 'room', 'heat', 'beef', 'out', 'tired', 'skill', 'con', 'prestige', 'red']
GOOD = {'fans': 1, 'money': 1, 'Amor': 1, 'Apop': 1, 'Bmor': 1, 'Bpop': 1, 'room': 1, 'heat': 1, 'beef': -1, 'out': -1, 'wage': -1, 'tired': -1, 'skill': 1, 'con': 1, 'prestige': 1, 'red': -1}
# flags that are fine, because the price comes later than this tool looks: {situation or visitor: (flag, answers it may name)}
KNOWN = {'raise': [('DOMINATED', 'Refuse')],  # the title-shot promise it loses to has to be kept later
         # a story put on hold, dropped or left waiting pays (or costs) weeks later; dropping it now only shows the refund
         'ahold': [('DOMINATED', ''), ('SAME', ''), ('FLAT', '')], 'aback': [('DOMINATED', 'Not yet'), ('FLAT', 'Not yet')],
         # friends: the free answer, two names for the same dinner, and two visits with one button each; a team's name pays on later shows
         'fg': [('FLAT', ''), ('SAME', '')], 'fgd': [('DOMINATED', ''), ('FLAT', ''), ('SAME', '')], 'tsug': [('DOMINATED', ''), ('FLAT', ''), ('SAME', '')],
         'med': [('DOMINATED', 'Let it heal'), ('DOMINATED', 'Surgery'), ('FLAT', 'Let it heal')], 'bone': [('FLAT', 'handle it myself')],
         'tamp': [('DOMINATED', 'Negotiate'), ('DOMINATED', 'Let them go'), ('FLAT', 'Negotiate'), ('FLAT', 'Let them go'), ('SAME', 'Negotiate')],
         'callup': [('FLAT', 'Call them up')], 'oc': [('FLAT', 'Pass')],  # calling up opens the reinvention sheet first; turning a signing down is free
         'trade': [('FLAT', 'Decline')], 'tape': [('FLAT', ''), ('SAME', '')], 'rein': [('SAME', '')], 'tr': [('SAME', ''), ('DOMINATED', ''), ('FLAT', '')],
         'look': [('SAME', ''), ('FLAT', '')]}  # a new look after a turn is cosmetic
# how big a change has to be to count (anything under it is noise)
EPS = {'fans': 300, 'money': 2, 'Amor': 1, 'Apop': .3, 'Bmor': 1, 'Bpop': .3, 'room': .05, 'heat': 1, 'beef': 2, 'out': .1, 'wage': .5, 'tired': 3, 'skill': .3, 'con': .5, 'prestige': 1, 'red': .5}

JS = r'''
async ([only, N, TV]) => {
  const base = JSON.stringify(S);
  const ks = Object.keys(CRISES).filter(k => !only.length || only.includes(k));
  const res = {};
  const room = (ids) => { const l = ownList('p').filter(w => !ids.includes(w.id)); return l.reduce((a, w) => a + w.mor, 0) / Math.max(1, l.length) };
  const tot = (o) => Object.values(o || {}).reduce((a, v) => a + (+v || 0), 0);
  const seeded = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; /* mulberry32: trials with nearby seeds must roll differently from the first roll on */
  const R0 = Math.random, toast0 = window.toast, modal0 = window.openModal;
  window.toast = () => {}; window.openModal = () => {};
  /* the stage each situation needs, the way the game raises it: a grievance comes from a wrestler under 55 morale
     (grvPick; a walkout from one whose walkRisk is due), a confrontation from two of yours with CF_MIN+ beef (cfPair),
     retirement whispers from a 65+ popularity, 84+ in-ring veteran with 12 or fewer weeks left */
  const pick1 = r => r.slice().sort(() => Math.random() - .5)[0];
  const grv = r => { const a = pick1(r); if (!a) return null; a.mor = Math.min(a.mor, 35); return [a] };
  const STAGE = { g_pay: grv, g_threat: grv, g_shoot: grv, g_press: grv,
    g_walk: r => { const p = grv(r); if (p) p[0].walkRisk = AW(); return p },
    confront: r => { const l = r.slice().sort(() => Math.random() - .5); const a = l[0], b = l.find(w => w !== a && w.g === a.g); if (!a || !b) return null; S.beef = S.beef || {}; S.beef[key(a.id, b.id)] = Math.max(beefOf(a.id, b.id), (typeof CF_MIN !== 'undefined' ? CF_MIN : 40) + 10); return [a, b] },
    retire: r => { const a = pick1(r); if (!a) return null; a.pop = Math.max(a.pop, 70); a.ring = Math.max(a.ring, 86); a.con = Math.min(a.con, 8); return [a] } };
  for (const k of ks) {
    const C = CRISES[k]; if (!C || !Array.isArray(C.ch)) continue;
    const row = { t: C.t, good: !!C.good, ch: C.ch.map((o, i) => ({ t: o.t, d: o.d || '', tv: !!(TV[k] && TV[k].includes(i)), n: 0, sum: {}, lo: {}, hi: {}, later: 0, err: 0 })), skip: 0 };
    for (let tr = 0; tr < N; tr++) {
      for (let i = 0; i < C.ch.length; i++) {
        S = JSON.parse(base); Math.random = seeded(9001 + tr * 7919);
        let A, B;
        try {
          const r = ownList('p').filter(w => !w.inj);
          if (typeof C.who === 'function') { let p = C.who(r);
            /* situations another system raises (grievances, confrontations) or that need a rare roster: set the stage on this copy */
            if (!p && STAGE[k]) { p = STAGE[k](r); if (p) row.staged = 1 }
            if (!p) { row.skip++; continue } [A, B] = p }
          else { const sh = r.slice().sort(() => Math.random() - .5); A = sh[0]; B = C.need ? sh[1] : null }
          if (!A || (C.need && !B)) { row.skip++; continue }
          S.crisis = { k, a: A.id, b: B ? B.id : null, w: S.week, tal: Math.floor(Math.random() * 100) };
          const x = crisisCtx();
          const hk = B ? key(A.id, B.id) : null; const A0al = A.al;
          const m0 = { fans: (fbSyncAll(), S.fans.p), money: S.money.p, Amor: A.mor, Apop: A.pop, Bmor: B ? B.mor : 0, Bpop: B ? B.pop : 0, room: room([A.id, B && B.id]),
            heat: tot(S.heat), beef: tot(S.beef), out: A.inj || 0, wage: payroll('p'), tired: A.fat || 0, skill: ownList('p').reduce((t, w) => t + w.ring + w.mic, 0), con: A.con, prestige: tot(Object.fromEntries(Object.entries(S.titles).map(([k, t]) => [k, t.prestige]))),
            later: JSON.stringify([S.promises, S.trials, S.opps, S.owe, S.pend, S.pitchK, S.teams, hk ? S.chem[hk] : 0, S.w[A.id].al, S.w[A.id].tr, B ? S.w[B.id].al : 0, S.w[A.id].fgc, S.fgx && S.fgx[A.id]])};
          C.ch[i].fx(x);
          const a = S.w[A.id], b = B ? S.w[B.id] : null;
          const m1 = { fans: (fbSyncAll(), S.fans.p), money: S.money.p, Amor: a.mor, Apop: a.pop, Bmor: b ? b.mor : 0, Bpop: b ? b.pop : 0, room: room([A.id, B && B.id]),
            heat: tot(S.heat), beef: tot(S.beef), out: a.inj || 0, wage: payroll('p'), tired: a.fat || 0, skill: ownList('p').reduce((t, w) => t + w.ring + w.mic, 0), con: a.con, prestige: tot(Object.fromEntries(Object.entries(S.titles).map(([k, t]) => [k, t.prestige]))),
            later: JSON.stringify([S.promises, S.trials, S.opps, S.owe, S.pend, S.pitchK, S.teams, hk ? S.chem[hk] : 0, S.w[A.id].al, S.w[A.id].tr, B ? S.w[B.id].al : 0, S.w[A.id].fgc, S.fgx && S.fgx[A.id]])};
          const o = row.ch[i]; o.n++;
          for (const d in m0) if (d !== 'later') { const x = m1[d] - m0[d]; o.sum[d] = (o.sum[d] || 0) + x; o.lo[d] = Math.min(o.lo[d] ?? x, x); o.hi[d] = Math.max(o.hi[d] ?? x, x) }
          if (m1.later !== m0.later) o.later++;
          if (S.w[A.id].al !== A0al) o.turn = (o.turn || 0) + 1;
        } catch (e) { row.ch[i].err++; row.ch[i].lastErr = String(e && e.message || e) }
      }
    }
    row.ch.forEach(o => { o.avg = {}; for (const d in o.sum) o.avg[d] = o.sum[d] / Math.max(1, o.n); o.later = o.later / Math.max(1, o.n); o.turn = (o.turn || 0) / Math.max(1, o.n); delete o.sum });
    res[k] = row;
  }
  Math.random = R0; window.toast = toast0; window.openModal = modal0; S = JSON.parse(base);
  return res;
}
'''

JS_PITCH = r'''
async ([only, N]) => {
  const base = JSON.stringify(S);
  const tot = (o) => Object.values(o || {}).reduce((a, v) => a + (+v || 0), 0);
  const seeded = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; /* mulberry32: trials with nearby seeds must roll differently from the first roll on */
  const room = (ids) => { const l = ownList('p').filter(w => !ids.includes(w.id)); return l.reduce((a, w) => a + w.mor, 0) / Math.max(1, l.length) };
  const snap = (A, B, hk) => ({ fans: (fbSyncAll(), S.fans.p), money: S.money.p, wage: payroll('p'), Amor: S.w[A.id].mor, Apop: S.w[A.id].pop, Bmor: B ? S.w[B.id].mor : 0, Bpop: B ? S.w[B.id].pop : 0,
    room: room([A.id, B && B.id]), heat: tot(S.heat), beef: tot(S.beef), out: S.w[A.id].inj || 0, tired: S.w[A.id].fat || 0,
    skill: ownList('p').reduce((t, w) => t + w.ring + w.mic, 0), con: S.w[A.id].con, prestige: 0 });
  const R0 = Math.random, sv = [window.toast, window.openModal, window.render, window.save, window.closeModal];
  window.toast = window.openModal = window.render = window.save = window.closeModal = () => {};
  const PSTAGE = {
    /* a raise: worth 15%+ more on the market than they're paid, 60+ popularity, room under the cap (pRaiseOK) */
    raise: pool => { const w = pool.filter(w => w.pop >= 60).sort(() => Math.random() - .5)[0]; if (!w) return false; w.sal = Math.round(mkt(w) / 1.3);
      /* a mid-season roster usually sits at the cap: lift this copy's cap just enough for the raise to fit */
      S.cap = Math.max(econCap(), payroll('p') + pRaiseAmt(w) + 1); return true },
    /* a beef: two of yours with 20+ beef, the unhappier one asks */
    beef: pool => { const l = pool.slice().sort(() => Math.random() - .5); const a = l[0], b = l[1]; if (!a || !b) return false; S.beef = S.beef || {}; S.beef[key(a.id, b.id)] = 35; a.mor = Math.min(a.mor, b.mor); return true } };
  const res = {};
  for (const k of Object.keys(PITCHES).filter(k => !only.length || only.includes(k))) {
    const P = PITCHES[k];
    const row = { t: k, cat: P.cat, ch: ['no', 'go', 'kept', 'broken'].map(c => ({ t: c, n: 0, sum: {}, lo: {}, hi: {}, later: 0, err: 0, tv: false })), skip: 0, txt: '' };
    for (let tr = 0; tr < N; tr++) {
      S = JSON.parse(base); Math.random = seeded(4242 + tr * 7919);
      let pool = pPool(); let c = null; try { c = pw(k, pool) > 0 ? P.pick(pool) : null } catch (e) {}
      /* pitches the mid-season test game rarely sets up: give one wrestler the reason to ask (row.staged) */
      if (!c && PSTAGE[k]) { try { if (PSTAGE[k](pool)) { pool = pPool(); c = pw(k, pool) > 0 ? P.pick(pool) : null; if (c) row.staged = 1 } } catch (e) {} }
      if (!c) { row.skip++; continue }
      const p0 = Object.assign({ k, w: AW() }, c); const st = JSON.stringify(S);
      for (const [i, how] of ['no', 'go', 'kept', 'broken'].entries()) {
        S = JSON.parse(st); Math.random = seeded(777 + tr * 31);
        const o = row.ch[i];
        try {
          S.pitch = JSON.parse(JSON.stringify(p0)); const x = pCtx(S.pitch); const A = x.A, B = x.B; const hk = B ? key(A.id, B.id) : null;
          if (P.go.cost && S.money.p < P.go.cost()) S.money.p = P.go.cost() + 1;
          const m0 = snap(A, B, hk);
          if (how === 'no') pitchChoose('no');
          else {
            const n0 = (S.trials || []).length; pitchChoose('go');
            const t = (S.trials || []).length > n0 ? S.trials[S.trials.length - 1] : null;
            if (how !== 'go') { if (!t) { o.n = -1; continue } row.txt = t.txt || '';
              S.trials = S.trials.filter(z => z !== t);
              if (how === 'kept') P.ok(t); else { (typeof pBroken === 'function' ? pBroken(t) : P.fail(t)); if (t.goal !== 'rest' && t.goal !== 'avoid' && typeof ripple === 'function') ripple(S.w[t.a]) } }
            else if (t) row.promise = 1;
          }
          const m1 = snap(A, B, hk); o.n++;
          for (const d in m0) { const v = m1[d] - m0[d]; o.sum[d] = (o.sum[d] || 0) + v; o.lo[d] = Math.min(o.lo[d] ?? v, v); o.hi[d] = Math.max(o.hi[d] ?? v, v) }
        } catch (e) { o.err++; o.lastErr = String(e && e.message || e) }
      }
    }
    row.ch = row.ch.filter(o => o.n > 0); row.ch.forEach(o => { o.avg = {}; for (const d in o.sum) o.avg[d] = o.sum[d] / o.n; delete o.sum });
    res[k] = row;
  }
  Math.random = R0; [window.toast, window.openModal, window.render, window.save, window.closeModal] = sv; S = JSON.parse(base);
  return res;
}
'''

JS_AGENT = r'''
() => {
  const out = [];
  const base = JSON.stringify(S);
  ownList('p').filter(w => w.pop >= 55 || isChamp(w.id)).forEach(w0 => {
    const r = { n: w0.name, pop: Math.round(w0.pop), mor: Math.round(w0.mor), sal: sal(w0) };
    for (const c of [2, 1]) { S = JSON.parse(base); const w = S.w[w0.id]; w.con = c; r['ask' + c] = askSal(w); r['cost' + c] = resignCost(w); r['len' + c] = typeof negLenient === 'function' ? negLenient(w) : 0 }
    S = JSON.parse(base); { const w = S.w[w0.id]; w.own = null; w.con = 0; r.mkt = mkt(w); r.sign = signCost(w); r.offer = typeof dealNeedsOffer === 'function' ? !!dealNeedsOffer(w) : null }
    out.push(r) });
  S = JSON.parse(base); return out;
}
'''


JS_VISIT = r'''
async ([weeks, N, only]) => {
  /* every other visitor in the office line (inbox.js inboxList): the rescue offer, arc holds, friend groups, trait slots,
     team names, and the desk's call-ups, reinventions, tampering, medical calls, trades, countdown debuts, open challengers
     and tapes. Plays the game on week by week; whenever one is waiting, it takes each of its buttons on a copy of the game */
  const SKIP = new Set(['crisis', 'pitch', 'agent', 'ask', 'mand', 'net']);   /* audited elsewhere, or a one-button acknowledgement */
  const tot = (o) => Object.values(o || {}).reduce((a, v) => a + (+v || 0), 0);
  const seeded = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; /* mulberry32: trials with nearby seeds must roll differently from the first roll on */
  const room = (ids) => { const l = ownList('p').filter(w => !ids.includes(w.id)); return l.reduce((a, w) => a + w.mor, 0) / Math.max(1, l.length) };
  /* money is the bank less what's owed to the network (an advance is money you pay back with a fee) */
  const snap = (A) => ({ fans: (fbSyncAll(), S.fans.p), money: S.money.p - ((S.adv && S.adv.p) || 0), wage: payroll('p'), Amor: A ? S.w[A].mor : 0, Apop: A ? S.w[A].pop : 0, Bmor: 0, Bpop: 0,
    room: room([A]), heat: tot(S.heat), beef: tot(S.beef), out: A ? (S.w[A].inj || 0) + (S.w[A].own === 'p' ? 0 : 9) : 0, tired: A ? S.w[A].fat || 0 : 0,
    skill: ownList('p').reduce((t, w) => t + w.ring + w.mic, 0), con: A ? S.w[A].con || 0 : 0, prestige: 0, red: typeof inRed === 'function' && inRed('p') ? 1 : 0,
    later: JSON.stringify([S.promises, S.trials, S.opps, S.teams, S.arcs, S.farm, S.roh, A && S.w[A] && [S.w[A].al, S.w[A].tr, S.w[A].own, S.w[A].name]]) });
  const R0 = Math.random, sv = [window.toast, window.openModal, window.render, window.save, window.closeModal];
  let html = '', told = 0; window.toast = () => { told++ }; window.render = window.save = window.closeModal = () => {}; window.openModal = h => { html += h };
  /* a button's answer is its first line (choice buttons: key letter, title, then a muted description) */
  const label = b => { const c = b.cloneNode(true); c.querySelectorAll('.key,.muted').forEach(e => e.remove()); return c.textContent.replace(/\s+/g, ' ').trim().slice(0, 70) };
  const btns = h => { const d = document.createElement('div'); d.innerHTML = h; return [...d.querySelectorAll('[onclick]')].map(b => ({ t: label(b), js: b.getAttribute('onclick').replace(/^trSee\((\d+),this\)$/, 'trPick($1)') })/* a folded trait's tile answers through its Go for button */)
    .filter(b => b.t && !/^(closeModal\(\)|go\(|tab=|showW\(|openProfile|inboxNext\(|event\.stopPropagation\(\);?closeModal)/.test(b.js) && !/^(Later|Back|Close|Not now|✕)$/i.test(b.t)) };
  const res = {}, seen = {};
  /* the week is played by the attentive bot (balance-sim.js), across the season break and the offseason too */
  const real6 = sv.slice(), mute = [window.toast, window.openModal, window.render, window.save, window.closeModal], put6 = l => { [window.toast, window.openModal, window.render, window.save, window.closeModal] = l };
  const errs = [];
  let nth = 100; const play = async () => { put6(real6); __reseed(nth++); const r = await SIM({ diff: 'normal', spend: true, checklist: true, from: JSON.stringify(S), weeks: 1 }); errs.push(...r.errs); put6(mute) };
  for (let wk = 0; wk < weeks; wk++) {
    /* the rescue offer only comes when the bank is in the red: put it there on a copy every few weeks */
    const real = JSON.stringify(S);
    /* two visitors the bot never earns, staged once on the same copy: a hot ROH prospect, and the stranger who answered an open challenge */
    const stage = () => { const on = []; try {
        if (!res.callup) { const w = genProspect(); w.id = w.id || 'cu-audit'; w.fsal = 1; w.con = 40; w.mor = 80; w.fat = 0; w.buzz = 10; w.rw = 6; w.rl = 1; S.farm.p.r[w.id] = w; on.push('callup') }
        if (!res.oc) { const w = Object.values(S.w).filter(w => onMarket(w) && !w.inj && !w.retd && signCost(w) <= S.money.p).sort((a, b) => b.pop - a.pop)[0]; if (w) { S.ocOffer = { id: w.id, by: ownList('p')[0].id, cost: Math.max(5, signCost(w)), w: AW() }; on.push('oc') } }
      } catch (e) { errs.push('staging: ' + e.message) } return on };
    for (const red of [false, 'stage', wk % 4 === 1]) { S = JSON.parse(real); const staged = red === 'stage' ? wk > 3 ? stage() : [] : null; if (staged && !staged.length) continue; if (red === true) S.money.p = -(typeof redLine === 'function' ? redLine('p') : 100) - 50; else if (red !== false && !staged) continue;
      let list = []; try { list = inboxList() } catch (e) { }
      for (const x of list) { if (staged && !staged.includes(x.k)) continue; if (SKIP.has(x.k) || (only.length && !only.includes(x.k))) continue;
        let who = null; try { who = whoOf(x) } catch (e) { }
        /* a desk row names its wrestler in its links (showW('id')) or its buttons' arguments, not in whoOf */
        if (!S.w[who] && x.row) { const m = [...String(x.row).matchAll(/'([^'\s]+)'/g)].map(m => m[1]).find(id => S.w[id]); if (m) who = m }
        const A = S.w[who] ? who : null;
        const id = x.k + '|' + (A || x.id || ''); if (seen[id] != null && wk - seen[id] < 4) continue; seen[id] = wk;
        const row = res[x.k] = res[x.k] || { t: (typeof KIND !== 'undefined' && KIND[x.k] ? KIND[x.k].join(' ') : x.k), good: false, ch: [], skip: 0, cases: 0, staged: !!staged };
        if (row.cases >= N) continue;
        const st = JSON.stringify(S); html = ''; try { if (x.row) html = x.row; else x.open() } catch (e) { row.skip++; continue }
        const B = btns(html); if (!B.length) { row.skip++; continue } row.cases++;
        /* group answers by what they are, not by tonight's names and amounts */
        /* a short ring name (Rush, MJF) only when it reads as a name: "MJF's", not "Rush back" */
        const names = Object.values(S.w).filter(w => w.own === 'p' && html.includes(w.name)).map(w => w.name).sort((a, b) => b.length - a.length);
        B.forEach(b => { names.forEach(n => { if (n.length > 4 || b.t.includes(n + "'s")) b.t = b.t.split(n).join('{W}') }); b.t = b.t.replace(/bring [^"]+/, 'bring {W}').replace(/\$[\d.,]+[KM]?/g, '$X').replace(/\d+(\.\d+)?/g, 'N').slice(0, 60) });
        for (const b of B) { let o = row.ch.find(c => c.t === b.t); if (!o) { o = { t: b.t, n: 0, sum: {}, lo: {}, hi: {}, later: 0, err: 0, tv: false, more: 0 }; row.ch.push(o) }
          S = JSON.parse(st); Math.random = seeded(1234 + wk * 7919);
          try { html = ''; if (!x.row) x.open(); html = ''; told = 0; const m0 = snap(A); (new Function(b.js)).call(document.body); const m1 = snap(A);
            if (told && !html && JSON.stringify(m0) === JSON.stringify(m1)) continue; /* refused with a message (the bank is short): not an answer that does nothing */
            o.n++; if (html) o.more++;
            for (const d in m0) if (d !== 'later') { const v = m1[d] - m0[d]; o.sum[d] = (o.sum[d] || 0) + v; o.lo[d] = Math.min(o.lo[d] ?? v, v); o.hi[d] = Math.max(o.hi[d] ?? v, v) }
            if (m1.later !== m0.later) o.later++ } catch (e) { o.err++; o.lastErr = String(e && e.message || e) } }
        Math.random = R0; S = JSON.parse(st) } }
    S = JSON.parse(real); await play() }
  if (errs.length) res.__errs = errs;
  for (const k in res) if (k !== '__errs') res[k].ch.forEach(o => { o.avg = {}; for (const d in o.sum) o.avg[d] = o.sum[d] / Math.max(1, o.n); o.later = o.later / Math.max(1, o.n); o.more = o.more / Math.max(1, o.n); delete o.sum });
  Math.random = R0; [window.toast, window.openModal, window.render, window.save, window.closeModal] = sv;
  return res;
}
'''


def opp_tv():
    """the answers opps.js books as a promo on this week's show (OPP_TV), read from the file"""
    src = open(os.path.join(ROOT, 'opps.js')).read()
    blk = src[src.index('const OPP_TV={'):]; blk = blk[:blk.index('};')]
    return {m.group(1): [int(i) for i in re.findall(r'(\d+):\{', m.group(2))] for m in re.finditer(r'^ (\w+):\{(.*)\},?$', blk, re.M)}


def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p


def flags(row):
    out = []
    ch = [o for o in row['ch'] if o['n']]
    if len(ch) < 2: return out
    def v(o, d): x = o['avg'].get(d, 0) * GOOD[d]; return 0 if abs(x) < EPS[d] else x
    def worst(o, d): return (o['lo'] if GOOD[d] > 0 else o['hi']).get(d, 0) * GOOD[d]
    # turning someone face or heel is a real price (or prize) this tool has no number for: don't rank it against an answer that doesn't
    def turns(a, b): return abs(a.get('turn', 0) - b.get('turn', 0)) >= .2
    def better(a, b):  # a is at least as good as b everywhere and better somewhere
        ge = all(v(a, d) >= v(b, d) - EPS[d] * .5 for d in DIMS)
        gt = any(v(a, d) > v(b, d) + EPS[d] for d in DIMS)
        # a gamble with a better average doesn't beat a safe answer: a's worst case has to be as good as b's too
        safe = all(worst(a, d) >= worst(b, d) - EPS[d] for d in DIMS)
        return ge and gt and safe and (a['later'] >= b['later'] - .2) and not a['tv'] and not b['tv'] and not turns(a, b)
    for b in ch:
        for a in ch:
            if a is not b and better(a, b):
                out.append(('DOMINATED', f'"{b["t"]}" is never better than "{a["t"]}"')); break
    for o in ch:
        if all(v(o, d) == 0 for d in DIMS) and o['later'] < .2 and not o['tv'] and o.get('turn', 0) < .2:
            out.append(('FLAT', f'"{o["t"]}" changes almost nothing'))
    for i, a in enumerate(ch):
        for b in ch[i + 1:]:
            if all(abs(v(a, d) - v(b, d)) < EPS[d] for d in DIMS) and abs(a['later'] - b['later']) < .2 and not turns(a, b) and not (all(v(a, d) == 0 for d in DIMS)):
                out.append(('SAME', f'"{a["t"]}" and "{b["t"]}" do the same thing'))
    return out


def fmt(o):
    a = o['avg']; bits = []
    for d in DIMS:
        x = a.get(d, 0)
        if abs(x) >= EPS[d]:
            bits.append(f"{d} {x:+.0f}" if d not in ('Apop', 'Bpop', 'room', 'out', 'skill', 'wage') else f"{d} {x:+.1f}")
    if o['later'] >= .2: bits.append(f"sets up later {o['later']:.0%}")
    if o.get('turn', 0) >= .2: bits.append(f"turns A {o['turn']:.0%}")
    if o['tv']: bits.append('TV')
    if o['err']: bits.append(f"ERR {o['err']}: {o.get('lastErr', '')[:60]}")
    return ', '.join(bits) or '—'


def dominates(a, b):
    """a is at least as good as b on every measure, on average and at worst, and better on one"""
    def v(o, d): x = o['avg'].get(d, 0) * GOOD[d]; return 0 if abs(x) < EPS[d] else x
    def worst(o, d): return (o['lo'] if GOOD[d] > 0 else o['hi']).get(d, 0) * GOOD[d]
    return (all(v(a, d) >= v(b, d) - EPS[d] * .5 for d in DIMS) and any(v(a, d) > v(b, d) + EPS[d] for d in DIMS)
            and all(worst(a, d) >= worst(b, d) - EPS[d] for d in DIMS))


def pitch_report(res, everything=False):
    NM = {'no': 'Sorry, not right now', 'go': 'Go for it (on the day)', 'kept': 'Go for it, promise kept', 'broken': 'Go for it, promise broken'}
    nf = 0
    for k, row in res.items():
        ch = {o['t']: o for o in row['ch']}
        if not ch: print(f"{k} · {row['cat']}  [never fit, so not tested]"); continue
        fl = []
        if 'kept' in ch:   # a promise: keeping it costs a slot on the card, so only compare no with the broken promise
            if dominates(ch['broken'], ch['no']): fl.append(('BREAK IT', 'saying yes and breaking the promise beats saying no'))
            if dominates(ch['no'], ch['kept']): fl.append(('NOT WORTH IT', 'keeping the promise is worth less than saying no'))
        elif 'go' in ch and 'no' in ch:
            if dominates(ch['go'], ch['no']): fl.append(('NO NEVER', '"Go for it" is never worse than "Sorry, not right now"'))
            if dominates(ch['no'], ch['go']): fl.append(('GO NEVER', '"Sorry, not right now" is never worse than "Go for it"'))
        nf += bool(fl)
        if not fl and not everything: continue
        print(f"\n{k} · {row['cat']}{('  — promise: ' + row['txt']) if row.get('txt') else ''}{'  [staged]' if row.get('staged') else ''}")
        for t in ('no', 'go', 'kept', 'broken'):
            if t in ch and not (t == 'go' and 'kept' in ch): print(f"  - {NM[t]:<34} {fmt(ch[t])}")
        for f, t in fl: print(f"  ⚑ {f}: {t}")
    err = sum(o['err'] for r in res.values() for o in r['ch'])
    print(f"\n{len(res)} pitches, {nf} flagged, {err} errors. {'✗' if nf or err else '✓'}")
    sys.exit(1 if nf or err else 0)


def agents_report(rows):
    print(f"{'wrestler':<24}{'pop':>4}{'mor':>5}{'salary':>8}{'ask, 2 left':>13}{'ask, last':>11}{'re-sign 2':>11}{'re-sign 1':>11}{'market ask':>12}{'sign fee':>10}")
    for r in sorted(rows, key=lambda r: -r['pop']):
        print(f"{r['n'][:23]:<24}{r['pop']:>4}{r['mor']:>5}{r['sal']:>8}{r['ask2']:>13}{r['ask1']:>11}{r['cost2']:>11}{r['cost1']:>11}{r['mkt']:>12}{r['sign']:>10}")
    n = len(rows)
    up = sum(r['ask1'] > r['ask2'] or r['cost1'] > r['cost2'] or r['len1'] < r['len2'] - 1e-9 for r in rows)
    cheap = sum(r['mkt'] < r['ask1'] and not r['offer'] for r in rows)
    free = " — waiting is free, so the screen's warning that talks get pricier near the deadline is not true" if up == 0 else ''
    print(f"\n{n} wrestlers with an agent call. Waiting a week costs more (asking price, re-sign fee or how far they'll bend in talks) for {up} of them"
          f"{free}.")
    print(f"Letting them go and signing them back off the market is cheaper than re-signing for {cheap} (no offer needed).")


async def main(a):
    from playwright.async_api import async_playwright
    port = free_port()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '-d', ROOT, '--bind', '127.0.0.1'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(**browser.options())
            pg = await b.new_page(viewport={'width': 390, 'height': 844})
            pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
            # the same test game every run, so a flag that comes or goes is the change's doing (--seed for another one). Loading (photos,
            # storage) uses up random numbers at its own pace, so each step below starts from its own dice and clock: __reseed
            await pg.add_init_script('(()=>{let s=%d;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};'
                                     'let t=Date.UTC(2026,10,26,12);Date.now=()=>(t+=7);let q=0;performance.now=()=>(q+=7);'
                                     'window.__reseed=n=>{s=(%d+n*7919)>>>0;t=Date.UTC(2026,10,26,12)+n*864e5;q=0}})()' % (a.seed, a.seed))
            await pg.goto(f'http://127.0.0.1:{port}/index.html'); await pg.wait_for_timeout(1200)
            await pg.add_script_tag(content=open(os.path.join(ROOT, 'tools', 'balance-sim.js'), encoding='utf8').read())
            await pg.evaluate("__reseed(1);newGame('Bot','Rival','normal',null,{});tutSkip();(()=>{let g=0;while(S.phase==='draft'&&g++<2000){const c=draftChoice(onClock());if(!c){finishDraft();break}draftPick(c.id,onClock())}})()")
            # a few weeks in, so feuds, morale and money have moved
            r = await pg.evaluate("async n=>{__reseed(2);const r=await SIM({diff:'normal',spend:true,checklist:true,from:JSON.stringify(S),weeks:n});S.crisis=null;S.pitch=null;return {errs:r.errs,week:S.week}}", a.weeks)
            if r['errs'] or r['week'] != a.weeks + 1: sys.exit(f"the test game did not play {a.weeks} weeks (it is in week {r['week']}): {r['errs'][:3]}")
            await pg.evaluate('__reseed(3)')
            if a.agents:
                res = await pg.evaluate(JS_AGENT); await b.close(); return agents_report(res)
            if a.pitches:
                res = await pg.evaluate(JS_PITCH, [a.only.split(',') if a.only else [], a.trials]); await b.close(); return pitch_report(res, a.all)
            if a.visitors:
                res = await pg.evaluate(JS_VISIT, [a.visit_weeks, a.cases, a.only.split(',') if a.only else []])
            else:
                res = await pg.evaluate(JS, [a.only.split(',') if a.only else [], a.trials, opp_tv()])
            await b.close()
    finally:
        srv.terminate()
    if a.json: json.dump(res, open(a.json, 'w'), indent=1)
    nf = nk = 0; bad = res.pop('__errs', [])
    for k, row in res.items():
        fl = flags(row); known = lambda f: any(f[0] == n and x in f[1].split(' is never')[0] for n, x in KNOWN.get(k, []))
        new = [f for f in fl if not known(f)]; nk += len(fl) - len(new)
        if not a.all: fl = new
        bad += [f"{k}: {o['t'][:40]}: {o.get('lastErr', '')[:80]}" for o in row['ch'] if o['err']]
        nf += bool(new)
        if not a.all and not fl: continue
        never = f"  [never fit {row['skip']}x]" if row['skip'] else ''
        print(f"\n{k} · {row['t']}{' (opportunity)' if row['good'] else ''}{'  [staged]' if row.get('staged') else ''}{never}")
        if a.visitors: print(f"  ({row['cases']} visits)")
        for o in row['ch']:
            print(f"  - {o['t'][:60]:<60} {fmt(o)}" + ('  (opens a sheet)' if o.get('more', 0) >= .5 else ''))
        for f, t in fl: print(f"  ⚑ {f}: {t}")
    if a.visitors:
        src = open(os.path.join(ROOT, 'inbox.js'), encoding='utf8').read()
        kinds = set(re.findall(r"out\.push\(\{k:'(\w+)'", src)) | set(re.findall(r"(\w+):\[", src[src.index('const KIND={'):].split('};')[0])) | {'ahold', 'aback'}
        gone = sorted(kinds - set(res) - {'crisis', 'pitch', 'agent', 'ask', 'mand', 'net', 'faoff', 'look'})  # audited elsewhere, a one-button acknowledgement, online only, or cosmetic
        print('visits:', ' · '.join(f"{k} {r['cases']}" for k, r in res.items()))
        if gone and not a.only: print('never came, so not tested:', ', '.join(gone), '(try --visit-weeks 96 or another --seed)')
    else:
        no = [k for k, r in res.items() if not any(o['n'] for o in r['ch'])]
        if no: print('never fit the test game, so not tested:', ', '.join(no))
    for e in bad[:8]: print('  ERR', e)
    known = f", {nk} known flags{'' if a.all else ' left out (--all shows them)'}" if nk else ''
    print(f"\n{len(res)} situations, {nf} flagged{known}, {len(bad)} errors. {'✗' if nf or bad else '✓'}")
    sys.exit(1 if nf or bad else 0)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', default=''); ap.add_argument('--trials', type=int, default=30)
    ap.add_argument('--weeks', type=int, default=6); ap.add_argument('--all', action='store_true', help='print every situation and its numbers, known flags included')
    ap.add_argument('--flags', action='store_true', help='(the default now)'); ap.add_argument('--seed', type=int, default=7)
    ap.add_argument('--json', help='also write the raw numbers here')
    ap.add_argument('--pitches', action='store_true', help='wrestler pitches instead: no / go / promise kept / promise broken')
    ap.add_argument('--agents', action='store_true', help="agents' contract calls instead: the price now, next week, and on the market")
    ap.add_argument('--visitors', action='store_true', help='every other office visitor instead: rescue offer, arc holds, friends, traits, team names, call-ups, reinventions, tampering, medical, trades, debuts, open challengers, tapes')
    ap.add_argument('--visit-weeks', type=int, default=64, help='with --visitors: weeks to play on, collecting visitors'); ap.add_argument('--cases', type=int, default=8, help='with --visitors: visits per kind')
    asyncio.run(main(ap.parse_args()))
