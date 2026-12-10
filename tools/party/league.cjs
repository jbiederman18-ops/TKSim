// GMS=4 PARTY=0 DESK=1 SCEN=./league.cjs — an ordinary online league (no TV): every GM books at the same time at a human pace
// (editing the card, opening profiles), then locks in. Checks the waiting-on banner after each lock-in, that the week airs
// exactly once when the last GM locks in, that every GM's screen opens the results on its own, and that every GM sees
// the same night (same placings, ratings and fan swings, and the same standings afterwards).
module.exports = async ({ P, st, log, sleep, stats }) => {
  const names = Object.keys(P), WEEKS = +(process.env.WEEKS || 3);
  let bad = 0; const fail = (...a) => { bad++; log('!!', ...a) };
  const isRes = pg => pg.evaluate(() => !!document.querySelector('#modal:not(.hidden) .res-hd'));
  const settle = async pg => { for (let i = 0; i < 30; i++) { const open = await pg.evaluate(() => { const m = document.getElementById('modal'); if (m.classList.contains('hidden')) return false;
      if (m.querySelector('.res-hd')) return false; /* leave the results for the test */
      const any = m.querySelector('[onclick*="attnGoAnyway"]'); if (any) { any.click(); return true } /* the go-live checklist: go anyway */
      const c = [...m.querySelectorAll('.choice:not([disabled])')]; if (c.length) { c[0].click(); return true }
      const bt = [...m.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent && !/ghost/.test(b.className) && !/showResults/.test(b.getAttribute('onclick') || '')); if (bt.length) { bt[0].click(); return true }
      closeModal(); return true }); if (!open) return; await sleep(300) } };
  const gmName = {}; for (const k of names) gmName[k] = await P[k].evaluate(() => S.gm);
  for (const k of names) await P[k].evaluate(() => { window.__T = []; const t0 = window.toast; window.toast = toast = function (m) { window.__T.push(String(m).slice(0, 120)); return t0.apply(this, arguments) };
    window.__AIR = 0; hookStep('airShow', 'harness', { before() { window.__AIR++ } }) });
  for (let w = 0; w < WEEKS; w++) {
    const wk0 = await P.A.evaluate(() => S.week), t0 = Date.now();
    log('=== week', wk0, (await P.A.evaluate(() => curShow().ppv ? curShow().name : 'TV')), '— everyone books');
    const lockAt = {}, order = [];
    await Promise.all(names.map(async (k, ix) => { const pg = P[k]; await settle(pg); await pg.evaluate(() => { if (tab !== 'book') go('book') });
      const edits = 2 + ((ix + w) % names.length) * 2; // GMs finish at different times
      for (let e = 0; e < edits; e++) { await sleep(700 + Math.random() * 1600); await settle(pg);
        await pg.evaluate(e => { const c = S.card.p; const i = (e * 5) % c.length; if (e % 3 === 2) { const l = ownList('p'); if (l.length) showW(l[e % l.length].id) } else if (c[i].d && c[i].k !== 'chal') { c[i].d = null; save(); render() } else suggestFill() }, e);
        if (e % 3 === 2) { await sleep(800 + Math.random() * 1200); await pg.evaluate(() => closeModal()) } }
      for (let t = 0; t < 20; t++) { await settle(pg);
        const done = await pg.evaluate(wk0 => { if (S.week > wk0 || (S.online.booked && S.online.booked.p)) return true; if (tab !== 'book') go('book'); suggestFill(); goLive(); return S.week > wk0 || !!(S.online.booked && S.online.booked.p) }, wk0);
        if (done) { lockAt[k] = Date.now(); order.push(k); break } await sleep(500) }
      // a person reads "Card locked in ✓" and taps Got it (LEAVE=1: they leave it up and just wait)
      if (!process.env.LEAVE) { await sleep(1000 + Math.random() * 2000); await pg.evaluate(() => { const m = document.getElementById('modal'); if (!m.classList.contains('hidden') && /Card locked in/.test(m.textContent)) closeModal() }) }
      if (!lockAt[k]) fail(k, "couldn't lock in"); }));
    log('lock-in order', order.map(k => gmName[k]).join(' → '), 'over', ((Date.now() - t0) / 1000).toFixed(1) + 's');
    // every desktop: the week airs and the results open on their own
    const resAt = {};
    for (let i = 0; i < 80 && Object.keys(resAt).length < names.length; i++) { for (const k of names) if (!resAt[k]) { const s = await P[k].evaluate(wk0 => ({ wk: S.week, last: S.last && S.last.week }), wk0); if (s.wk > wk0 && await isRes(P[k])) resAt[k] = Date.now() } await sleep(250) }
    const last = order[order.length - 1];
    for (const k of names) { const s = await P[k].evaluate(() => ({ wk: S.week, ph: S.phase, booked: S.online.booked, air: window.__AIR, pend: MP_PENDING }));
      log(' ', gmName[k], 'week now', s.wk, '· results sheet', resAt[k] ? 'opened ' + (resAt[k] - lockAt[last]) + 'ms after the last lock-in' : 'NEVER opened', '· airShow ran here', s.air, 'times so far');
      if (s.wk <= wk0) fail(gmName[k], 'still on week', s.wk); if (!resAt[k]) { fail(gmName[k], 'never saw the results'); log('    on screen:', JSON.stringify(await P[k].evaluate(() => ({ tab, modal: document.getElementById('modal').classList.contains('hidden') ? null : document.getElementById('modal').textContent.replace(/\s+/g, ' ').slice(0, 120), unseen: mpUnseen(), defer: MP_DEFER, held: !!MP_HELD, pend: MP_PENDING, bar: (document.querySelector('.mpbar') || {}).textContent })))) } }
    // the same night on every screen
    const nights = {}; for (const k of names) nights[k] = await P[k].evaluate(() => { const L = S.last; if (!L || !L.pairs) return null;
      return JSON.stringify({ wk: L.week, title: L.title, pairs: L.pairs.map(p => ({ rat: Object.fromEntries(Object.entries(p.ratings).map(([k, v]) => [nameOf(k), v]).sort()), fans: Object.fromEntries(Object.entries(p.fans).map(([k, v]) => [nameOf(k), v]).sort()), places: p.places && Object.fromEntries(Object.entries(p.places).map(([k, v]) => [nameOf(k), v]).sort()), win: p.hourWin && nameOf(p.hourWin) })) }) });
    const ref = nights[names[0]]; const same = names.every(k => nights[k] === ref);
    if (!same) { fail('the GMs see different nights'); for (const k of names) log('   ', gmName[k], nights[k]) }
    else { const n = JSON.parse(ref); const p = n.pairs[0]; log('  same night on all', names.length, 'screens ✓ ·', n.title, '·', Object.keys(p.places || p.rat).sort((a, b) => ((p.places || {})[a] || 9) - ((p.places || {})[b] || 9)).map(g => `${(p.places || {})[g] || '-'}. ${g} ${p.rat[g]}★ ${p.fans[g] >= 0 ? '+' : ''}${p.fans[g]}`).join(' | '));
      if (n.pairs.length !== 1 || Object.keys(p.rat).length !== names.length) fail('expected one league night with', names.length, 'shows, got', n.pairs.length, 'pairs /', Object.keys(p.rat).length, 'shows') }
    const rows = await Promise.all(names.map(k => P[k].evaluate(() => document.querySelectorAll('#modal .res-hd ~ .plc .plr, #modal .plc .plr').length)));
    log('  placings rows on each results sheet', rows.join(',')); if (rows.some(r => r !== names.length)) fail('a results sheet does not list all', names.length, 'shows');
    const stand = await Promise.all(names.map(k => P[k].evaluate(() => JSON.stringify(localSeats().map(k => [nameOf(k), fanWar(k)]).sort()))));
    if (!stand.every(x => x === stand[0])) { fail('standings differ'); stand.forEach((x, i) => log('   ', names[i], x)) }
    for (const k of names) await P[k].evaluate(() => closeModal());
    await sleep(600);
  }
  const airs = await Promise.all(names.map(k => P[k].evaluate(() => window.__AIR)));
  log('airShow calls per desktop', airs.join(','), '(the week airs once, inside the last GM\'s save)');
  if (airs.reduce((a, b) => a + b, 0) !== WEEKS) fail('the week aired', airs.reduce((a, b) => a + b, 0), 'times for', WEEKS, 'weeks');
  for (const k of names) log(gmName[k], 'sync toasts', JSON.stringify(await P[k].evaluate(() => window.__T.filter(t => /sync|connection|got there|refreshed|signed|turn|open/i.test(t)).slice(-6))));
  log(bad ? `LEAGUE CHECK FAILED (${bad})` : 'League check passed ✓');
};
