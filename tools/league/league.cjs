// GMS=4 DESK=1 SCEN=./league.cjs (the default) — an online league: every GM books at the same time at a human pace
// (editing the card, opening profiles), then locks in. Checks the waiting-on banner after each lock-in, that the week airs
// exactly once when the last GM locks in, that every GM's screen opens the results on its own, and that every GM sees
// the same night (same placings, ratings and fan swings, and the same standings afterwards).
// v681: the week's reveal plays on every screen, one show at a time — every screen waits before a show until its GM taps
// Start your reveal (only that GM gets the button); the test checks who is asked, how fast a tap reaches the other screens,
// and that every screen plays to the end. GOTIT=1: GMs dismiss "Card locked in" (by default they leave it up — the reveal
// must open over it). AFK=C: that GM never taps in week 2; after the nudge another GM starts it for them.
// Every screen must stay in step: while a show plays, the test samples which segment each screen is on and fails if two
// screens are more than one segment apart once it has started everywhere. SAVEJAM=1: just before each tap the other GMs
// save (their upload is in flight when the tap arrives — the tap must still reach them). LATE=B: that GM closes the
// reveal during the second show and opens it again (Watch) a few seconds later: it must catch up with the others.
module.exports = async ({ P, st, log, sleep, stats }) => {
  const names = Object.keys(P), WEEKS = +(process.env.WEEKS || 3);
  let bad = 0; const fail = (...a) => { bad++; log('!!', ...a) };
  const isRes = pg => pg.evaluate(() => !!document.querySelector('#modal:not(.hidden) .res-hd'));
  const settle = async pg => { for (let i = 0; i < 30; i++) { const open = await pg.evaluate(() => { const m = document.getElementById('modal'); if (m.classList.contains('hidden')) return false;
      if (m.querySelector('.res-hd,#srv')) return false; /* leave the reveal and the results for the test */
      const any = m.querySelector('[onclick*="attnGoAnyway"]'); if (any) { any.click(); return true } /* the go-live checklist: go anyway */
      const c = [...m.querySelectorAll('.choice:not([disabled])')]; if (c.length) { c[0].click(); return true }
      const bt = [...m.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent && !/ghost/.test(b.className) && !/showResults/.test(b.getAttribute('onclick') || '')); if (bt.length) { bt[0].click(); return true }
      closeModal(); return true }); if (!open) return; await sleep(300) } };
  const gmName = {}; for (const k of names) gmName[k] = await P[k].evaluate(() => S.gm);
  // each GM wears a different show look, so the reveal's posters show whether every screen paints each show in its own GM's look
  for (const [i, k] of names.entries()) await P[k].evaluate(i => { const id = Object.keys(BRANDS)[i % 6]; S.online.brand.p = id; return TKO.push(LMP.code, { ['brands.' + LMP.me]: id }) }, i);
  const lookOf = {}; for (const [i, k] of names.entries()) lookOf[await P[k].evaluate(() => S.online.show.p)] = await P[k].evaluate(i => BRANDS[Object.keys(BRANDS)[i % 6]].pal[2], i);
  for (const k of names) await P[k].evaluate(() => { window.__T = []; const t0 = window.toast; window.toast = toast = function (m) { window.__T.push(String(m).slice(0, 120)); return t0.apply(this, arguments) };
    window.__AIR = 0; if (!window.__AIRH) { window.__AIRH = 1; hookStep('airShow', 'harness', { before() { window.__AIR++ } }) } });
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
      // GOTIT=1: a person reads "Card locked in ✓" and taps Got it (by default they leave it up and just wait)
      if (process.env.GOTIT) { await sleep(1000 + Math.random() * 2000); await pg.evaluate(() => { const m = document.getElementById('modal'); if (!m.classList.contains('hidden') && /Card locked in/.test(m.textContent)) closeModal() }) }
      if (!lockAt[k]) fail(k, "couldn't lock in"); }));
    log('lock-in order', order.map(k => gmName[k]).join(' → '), 'over', ((Date.now() - t0) / 1000).toFixed(1) + 's');
    // every desktop: the week airs and the reveal opens on its own
    const resAt = {};
    for (let i = 0; i < 80 && Object.keys(resAt).length < names.length; i++) { for (const k of names) if (!resAt[k]) { const s = await P[k].evaluate(wk0 => S.week > wk0 && !!document.querySelector('#modal:not(.hidden) #srv.lgrv'), wk0); if (s) resAt[k] = Date.now() } await sleep(250) }
    const last = order[order.length - 1];
    for (const k of names) { const s = await P[k].evaluate(() => ({ wk: S.week, ph: S.phase, booked: S.online.booked, air: window.__AIR, pend: MP_PENDING }));
      log(' ', gmName[k], 'week now', s.wk, '· the reveal', resAt[k] ? 'opened ' + (resAt[k] - lockAt[last]) + 'ms after the last lock-in' : 'NEVER opened', '· airShow ran here', s.air, 'times so far');
      if (s.wk <= wk0) fail(gmName[k], 'still on week', s.wk); if (!resAt[k]) { fail(gmName[k], 'never saw the reveal'); log('    on screen:', JSON.stringify(await P[k].evaluate(() => ({ tab, modal: document.getElementById('modal').classList.contains('hidden') ? null : document.getElementById('modal').textContent.replace(/\s+/g, ' ').slice(0, 120), unseen: mpUnseen(), defer: MP_DEFER, held: !!MP_HELD, pend: MP_PENDING, bar: (document.querySelector('.mpbar') || {}).textContent })))) } }
    // every screen paints each show's poster in the look its own GM picked
    for (const k of names) { const ps = await P[k].evaluate(() => [...document.querySelectorAll('#srv.lgrv #mc .mcp')].map(p => [p.querySelector('.mch').dataset.nm, p.style.getPropertyValue('--mc-a').trim()]));
      for (const [nm, a] of ps) if (lookOf[nm] && lookOf[nm] !== a) fail(gmName[k], 'paints', nm, 'in', a, '— its GM picked', lookOf[nm]);
      if (w === 0) log(' ', gmName[k], 'posters:', ps.map(x => x.join(' ')).join(' · ')) }
    // the reveal, one show at a time
    const seatOf = {}; for (const k of names) seatOf[await P[k].evaluate(() => LMP.me)] = k;
    const seats = await P.A.evaluate(() => (lgRv() || {}).seats || []);
    const SRVMAX = await P.A.evaluate(() => SRV ? SRV.rounds.length : 99);
    log('  reveal order', seats.map(s => gmName[seatOf[s]]).join(' → '));
    if (seats.length !== names.length) fail('reveal order has', seats.length, 'shows');
    const view = pg => pg.evaluate(() => { const w = document.getElementById('lgrvw'); return { on: !!document.querySelector('#srv.lgrv'), done: !!(SRV && SRV.done), btns: !!document.querySelector('#tw-foot .sr-btns'), wait: w ? w.textContent.replace(/\s+/g, ' ').trim() : null, mine: !!(w && w.querySelector('[onclick="lgRvGo()"]')), forThem: !!(w && w.querySelector('[onclick^="lgRvGo(\'"]')), skip: !(document.getElementById('sr-ctl') || {}).hidden } });
    for (const seat of seats) { const who = seatOf[seat], afk = process.env.AFK === who && w === 1;
      let vs; for (let i = 0; i < 400; i++) { vs = await Promise.all(names.map(k => view(P[k]))); if (vs.every(v => v.wait)) break; await sleep(250) }
      if (!vs.every(v => v.wait)) { fail('not every screen is waiting before', gmName[who] + "'s show", JSON.stringify(vs)); continue }
      const asked = names.filter((k, i) => vs[i].mine), named = names.filter((k, i) => vs[i].wait.includes(gmName[who]));
      log('  waiting for', gmName[who], '· Start your reveal shown to', asked.map(k => gmName[k]).join(',') || 'nobody', '· the others name', gmName[who] + ':', named.length === names.length - 1 ? 'yes' : named.map(k => gmName[k]).join(','));
      if (asked.length !== 1 || asked[0] !== who) fail('Start your reveal went to', asked, 'not', who);
      if (vs.some(v => v.skip)) fail('Skip is offered while a show is still waiting');
      if (process.env.SHOT && w === 0) { for (const k of names) await P[k].evaluate(() => { if (typeof TUT !== 'undefined' && TUT) tutEnd(false) }); const other = names.find(k => k !== who); await P[who].screenshot({ path: `${process.env.SHOT}/rv-${seats.indexOf(seat)}-mine.png` }); await P[other].screenshot({ path: `${process.env.SHOT}/rv-${seats.indexOf(seat)}-wait.png` }) }
      let tapper = who;
      if (afk) { log('   ', gmName[who], 'is away — waiting for the nudge');
        const other = names.find(k => k !== who); for (let i = 0; i < 120; i++) { if ((await view(P[other])).forThem) break; await sleep(250) }
        if (!(await view(P[other])).forThem) { fail('no Start it for them button'); await P[who].evaluate(() => lgRvGo()) } else { tapper = other; await P[other].evaluate(() => document.querySelector('#lgrvw [onclick^="lgRvGo(\'"]').click()) } }
      else { await sleep(1500 + Math.random() * 1500);
        if (process.env.SAVEJAM) { await Promise.all(names.filter(k => k !== who).map(k => P[k].evaluate(() => save()))); await sleep(900) }
        await P[who].evaluate(() => document.querySelector('#lgrvw [onclick="lgRvGo()"]').click()) }
      const tap = Date.now(), started = {};
      for (let i = 0; i < 80 && Object.keys(started).length < names.length; i++) { for (const k of names) if (!started[k] && !(await view(P[k])).wait) started[k] = Date.now() - tap; await sleep(100) }
      log('   ', gmName[tapper], 'tapped · the show started on', names.map(k => `${gmName[k]} ${started[k] != null ? started[k] + 'ms' : 'NEVER'}`).join(', '));
      if (Object.keys(started).length < names.length) fail("a screen didn't start", gmName[who] + "'s show");
      // in step: which segment each screen is on, until the next show is waiting (or the night is over)
      const late = process.env.LATE && seats.indexOf(seat) === 1 ? process.env.LATE : null; let spread = 0, back = 0;
      for (let i = 0; i < 200; i++) { await sleep(400);
        if (late && i === 5) { log('   ', gmName[late], 'closes the reveal'); await P[late].evaluate(() => closeModal()) }
        if (late && i === 20) { log('   ', gmName[late], 'opens it again'); back = Date.now(); await P[late].evaluate(() => lgReveal()) }
        const ix = await Promise.all(names.map(k => P[k].evaluate(() => SRV && document.getElementById('srv') ? { i: SRV.i, done: SRV.done, wait: !!document.getElementById('lgrvw') } : null)));
        if (late && i > 5 && i < 20) continue; if (back && Date.now() - back < 9000) continue; /* the late screen gets a few seconds to catch up */
        if (ix.some(x => !x)) continue; if (ix.every(x => x.wait || x.done)) break;
        const d = Math.max(...ix.map(x => x.done ? SRVMAX : x.i)) - Math.min(...ix.map(x => x.done ? SRVMAX : x.i)); spread = Math.max(spread, d) }
      log('    screens at most', spread, 'segment(s) apart during the show'); if (spread > 1) fail('screens drifted', spread, 'segments apart in', gmName[who] + "'s show") }
    const endAt = {}; for (let i = 0; i < 600 && Object.keys(endAt).length < names.length; i++) { for (const k of names) if (!endAt[k] && (await view(P[k])).btns) endAt[k] = Date.now(); await sleep(250) }
    if (process.env.SHOT && w === 0) await P.A.screenshot({ path: `${process.env.SHOT}/rv-end.png` });
    const ends = Object.values(endAt); log('  reveal finished on', ends.length, 'of', names.length, 'screens', ends.length ? `(within ${Math.max(...ends) - Math.min(...ends)}ms of each other)` : '');
    if (ends.length < names.length) fail('the reveal never finished on', names.filter(k => !endAt[k]).map(k => gmName[k]));
    for (const k of names) await P[k].evaluate(() => { const b = document.querySelector('#tw-foot .sr-btns .btn'); if (b) b.click() });
    await sleep(500);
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
