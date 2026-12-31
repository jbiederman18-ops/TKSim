// GMS=4 SCEN=./audit.cjs WEEKS=3 — does any GM's data leak into another's, or drift from the league?
// Plays the default league week (league.cjs, one week at a time) and, before the first week and after each one, checks:
//  1. round trip: each phone's game → the league's seat-labelled copy → back to the phone's view must give the same game
//     (a field that is lost or lands under the wrong GM shows up here)
//  2. the league copy online holds nothing under a phone's own labels ('p' = you, 'ai' = your rival): those belong to no seat
//  3. every GM's own numbers (money, fans, card, production…) match the league copy under their seat
//  4. every phone agrees on everything that isn't private
//  5. each GM's private plans (training, arcs, promises, pitches…) only name wrestlers on their own roster
module.exports = async (h) => {
  const { P, log, sleep } = h; const names = Object.keys(P); let bad = 0; const fail = (...a) => { bad++; log('!!', ...a) };
  const league = require('./league.cjs'); const W = +(process.env.WEEKS || 3);
  // give every GM private things to carry (an office-door opportunity, an arc event) so the round trip has something to lose
  const seed = async () => { for (const k of names) await P[k].evaluate(() => { try { /* Home makes the week's empty fields (tour, farm, askWk) the first time it's drawn: draw it now, so this save carries them */ closeModal(); go('home'); S.opps = Array.isArray(S.opps) ? S.opps : []; if (!S.opps.some(o => o.audit)) S.opps.push({ audit: 1, k: 'x', due: 999, ci: 0 });
    S.arcEv = Array.isArray(S.arcEv) ? S.arcEv : []; if (!S.arcEv.some(e => e.audit)) S.arcEv.push({ audit: 1, w: AW(), t: 'audit' }); save() } catch (e) { } }) };
  const audit = async (when) => {
    await h.quiet(); /* let the saves settle */
    const R = {};
    for (const k of names) R[k] = await P[k].evaluate(async () => {
      const out = { me: LMP.me, gm: S.gm, rt: [], srvKeys: [], own: [], priv: [] };
      const clone = x => JSON.parse(JSON.stringify(x));
      const diff = (a, b, p, acc) => { if (acc.length > 40) return; if (JSON.stringify(a) === JSON.stringify(b)) return;
        if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) { for (const x of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[x], b[x], p + '.' + x, acc); return }
        acc.push(p + ': ' + String(JSON.stringify(a === undefined ? "∅" : a)).slice(0, 90) + ' → ' + String(JSON.stringify(b === undefined ? "∅" : b)).slice(0, 90)) };
      // 1. round trip
      const a = clone(S), b = clone(S); toCanon(b); toView(b, S._view.me, S._view.opp); diff(a, b, 'S', out.rt);
      // 2. the league copy online
      const r = JSON.parse(await window.__fb(JSON.stringify(['get', 'games/' + LMP.code]))); const srv = JSON.parse(r.data.state);
      const walk = (o, p) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) { o.forEach((x, i) => walk(x, p + '[' + i + ']')); return }
        for (const x in o) { if ((x === 'p' || x === 'ai') && !/\.bd\.g\[\d+\]$/.test(p)) /* a score breakdown group's parts are called p */ out.srvKeys.push(p + '.' + x + ' = ' + String(JSON.stringify(o[x])).slice(0, 80));
          if ((o[x] === 'p' || o[x] === 'ai') && /^(own|br|brand|by|b|win|hourWin|turn|seat|who|gm|for|side)$/.test(x)) out.srvKeys.push(p + '.' + x + ' = "' + o[x] + '" (a value)');
          walk(o[x], p + '.' + x) } };
      walk(srv, 'league');
      out.srvTop = Object.keys(srv);
      // 3. my numbers vs the league copy under my seat
      const me = LMP.me, mine = canonState();
      /* the recently used X Redditino posts wait on the phone for this GM's next save: compare the rest, and check the phone never loses them */
      const noSeen = x => { x = Object.assign({}, x); delete x.xrSeen; delete x.faxSeen; return x }; mine.priv = Object.assign({}, mine.priv, { [me]: noSeen((mine.priv || {})[me]) }); srv.priv = Object.assign({}, srv.priv, { [me]: noSeen((srv.priv || {})[me]) });
      try { const kept = JSON.parse(localStorage.getItem('tksim_xrseen_' + LMP.code + '_' + me) || 'null'); if (kept) ['xrSeen', 'faxSeen'].forEach(f => { const miss = (kept[f] || []).filter(x => !(S[f] || []).includes(x)); if (miss.length) out.own.push(f + ': ' + miss.length + ' posts this phone used are gone') }); out.seenN = (S.xrSeen || []).length } catch (e) { }
      for (const f of ['money', 'fans', 'card', 'prod', 'names', 'debt', 'sell', 'hype', 'goal', 'chant', 'tvdeal', 'fb', 'bgG', 'adv', 'bgcc', 'priv'])
        if (JSON.stringify((mine[f] || {})[me]) !== JSON.stringify((srv[f] || {})[me])) out.own.push(f + (f === 'priv' ? ' [' + Object.keys(Object.assign({}, (mine.priv || {})[me], (srv.priv || {})[me])).filter(x => JSON.stringify(((mine.priv || {})[me] || {})[x]) !== JSON.stringify(((srv.priv || {})[me] || {})[x])).map(x => x + ' phone ' + String(JSON.stringify(((mine.priv || {})[me] || {})[x])).slice(0, 60) + ' · league ' + String(JSON.stringify(((srv.priv || {})[me] || {})[x])).slice(0, 60)).join(' | ') + ']' : '') + ': phone ' + String(JSON.stringify((mine[f] || {})[me])).slice(0, 80) + ' · league ' + String(JSON.stringify((srv[f] || {})[me])).slice(0, 80));
      const myW = Object.values(S.w).filter(w => w.own === 'p').map(w => w.id).sort(), srvW = Object.values(srv.w).filter(w => w.own === me).map(w => w.id).sort();
      if (JSON.stringify(myW) !== JSON.stringify(srvW)) out.own.push('roster: phone ' + myW.length + ' · league ' + srvW.length);
      // 5. private plans name only my wrestlers
      const ownOf = id => (S.w[id] || {}).own; const chk = (lbl, ids) => ids.filter(Boolean).forEach(id => { if (S.w[id] && ownOf(id) !== 'p') out.priv.push(lbl + ' ' + S.w[id].name + ' (owned by ' + nameOf(ownOf(id) || '?') + ')') });
      chk('training', (S.training || []).map(t => t.id)); chk('arc', (S.arcs || []).map(x => x.id || x.w)); chk('promise', (S.promises || []).map(x => x.id || x.w));
      chk('pitch', [S.pitch && (S.pitch.id || S.pitch.w)]); chk('card', (S.card.p || []).flatMap(m => (m.ids || m.w || [m.a, m.b]).concat(m.d ? [] : [])).filter(x => typeof x === 'string'));
      out.canon = JSON.stringify(mine);
      return out });
    log('--- audit', when);
    for (const k of names) { const x = R[k];
      log(' ', x.gm, '(' + x.me + ')', 'round trip', x.rt.length ? x.rt.length + ' differences' : '✓', '· own numbers vs league', x.own.length ? x.own.length + ' differences' : '✓', '· seen posts', x.seenN, '· private plans', x.priv.length ? x.priv.length + ' strays' : '✓');
      x.rt.slice(0, 12).forEach(d => fail(x.gm, 'round trip:', d)); x.own.forEach(d => fail(x.gm, 'vs league:', d)); x.priv.forEach(d => fail(x.gm, 'private plan names another GM\'s wrestler:', d)) }
    const sk = R[names[0]].srvKeys; log('  league copy:', sk.length ? sk.length + ' entries under a phone-only label' : 'no phone-only labels ✓'); sk.slice(0, 25).forEach(d => fail('league copy holds', d));
    // 4. every phone agrees on the shared world (private parts aside)
    const C = Object.fromEntries(names.map(k => [k, JSON.parse(R[k].canon)])); const skip = new Set(['priv', 'online', 'nid', 'card', 'prod', 'sell']);
    const keys = new Set(names.flatMap(k => Object.keys(C[k]))); const dif = [];
    for (const f of keys) { if (skip.has(f)) continue; const v = names.map(k => JSON.stringify(C[k][f])); if (!v.every(x => x === v[0])) dif.push(f) }
    log('  shared fields that differ between phones:', dif.length ? dif.join(', ') : 'none ✓');
    for (const f of dif) { const per = names.map(k => R[k].gm + ' ' + String(JSON.stringify(C[k][f])).slice(0, 160)); fail('phones disagree on', f); per.forEach(p => log('     ', p)) }
  };
  await seed(); await audit('after the draft');
  process.env.WEEKS = '1';
  for (let w = 0; w < W; w++) { await league(h); await seed(); await audit('after week ' + (w + 1)) }
  log(bad ? `AUDIT FOUND ${bad} PROBLEM(S)` : 'Audit passed ✓');
};
