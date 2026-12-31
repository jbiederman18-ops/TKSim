// GMS=4 DESK=1 SCEN=./league.cjs (the default) — an online league: every GM books at the same time at a human pace
// (editing the card, opening profiles), then locks in. Checks the waiting-on banner after each lock-in, that the week airs
// exactly once when the last GM locks in, that every GM's screen opens the results on its own, and that every GM sees
// the same night (same placings, ratings and fan swings, and the same standings afterwards).
// The week's reveal waits for each GM's taps, on their own time (nobody waits for another GM): the test checks that it holds
// until a tap, that a tap moves only that screen, that Autoplay plays it to the end, and that every screen shows the same arc stops. GOTIT=1: GMs dismiss "Card locked in"
// (by default they leave it up — the reveal must open over it). LATE=B: that GM closes the reveal part-way; Home must offer
// Watch the reveal, which opens it again. FAST=1: every GM taps Faster in week 1 (it stays on, so week 2 plays fast).
module.exports = async ({ P, st, log, sleep, stats }) => {
  const names = Object.keys(P), WEEKS = +(process.env.WEEKS || 3);
  let bad = 0; const fail = (...a) => { bad++; log('!!', ...a) };
  const isRes = pg => pg.evaluate(() => !!document.querySelector('#modal:not(.hidden) .res-hd'));
  const settle = async pg => { for (let i = 0; i < 30; i++) { const open = await pg.evaluate(() => { const m = document.getElementById('modal'); if (m.classList.contains('hidden')) return false;
      if (m.querySelector('.res-hd,#srv')) return false; /* leave the reveal and the results for the test */
      const any = m.querySelector('[onclick*="attnGoAnyway"]'); if (any) { any.click(); return true } /* the go-live checklist: go anyway */
      const four = m.querySelector('[onclick^="tourLockAuto"]:not([disabled])'); if (four) { four.click(); return true } /* the Continental Classic's field: the four on offer */
      const c = [...m.querySelectorAll('.choice:not([disabled])')]; if (c.length) { c[0].click(); return true }
      const bt = [...m.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent && !/ghost/.test(b.className) && !/showResults|inboxStepOut/.test(b.getAttribute('onclick') || '')); /* answer the visitor: "Step out" leaves them waiting at the door, and go-live sends you back */ if (bt.length) { bt[0].click(); return true }
      closeModal(); return true }); if (!open) return; await sleep(300) } };
  const gmName = {}; for (const k of names) gmName[k] = await P[k].evaluate(() => S.gm);
  // each GM wears a different show look, so the reveal's posters show whether every screen paints each show in its own GM's look
  for (const [i, k] of names.entries()) await P[k].evaluate(i => { const id = Object.keys(BRANDS)[i % 6]; S.online.brand.p = id; return TKO.push(LMP.code, { ['brands.' + LMP.me]: id }) }, i);
  const lookOf = {}; for (const [i, k] of names.entries()) lookOf[await P[k].evaluate(() => S.online.show.p)] = await P[k].evaluate(i => BRANDS[Object.keys(BRANDS)[i % 6]].pal[2], i);
  for (const k of names) await P[k].evaluate(() => { window.__T = []; const t0 = window.toast; window.toast = toast = function (m) { window.__T.push(String(m).slice(0, 120)); return t0.apply(this, arguments) };
    window.__AIR = 0; if (!window.__AIRH) { window.__AIRH = 1; hookStep('airShow', 'harness', { before() { window.__AIR++ } }) } });
  // every GM runs arcs, so the weeks have stops for the reveal to show
  for (const k of names) { const n = await P[k].evaluate(() => { go('book'); closeModal(); S.money.p = Math.max(S.money.p, 3e6); for (const w of ownList('p')) { if (S.arcs.length >= 2) break; if (!w.inj && !arcCanStart(w.id) && arcOffer(w.id).length) { arcStart(w.id, 0); closeModal() } } save(); return S.arcs.length }); log(' ', gmName[k], 'runs', n, 'arcs') }
  // the reveal checks turn Autoplay on, and a device remembers it: a scenario that plays this one again (audit.cjs) starts with it off
  for (const k of names) await P[k].evaluate(() => localStorage.setItem(SR_AUTO_KEY, '0'));
  for (let w = 0; w < WEEKS; w++) {
    const wk0 = await P.A.evaluate(() => S.week), t0 = Date.now();
    log('=== week', wk0, (await P.A.evaluate(() => curShow().ppv ? curShow().name : 'TV')), '— everyone books');
    const lockAt = {}, order = [];
    await Promise.all(names.map(async (k, ix) => { const pg = P[k]; await settle(pg); await pg.evaluate(() => { if (tab !== 'book') go('book') });
      const edits = 2 + ((ix + w) % names.length) * 2; // GMs finish at different times
      for (let e = 0; e < edits; e++) { await sleep(700 + Math.random() * 1600); await settle(pg);
        await pg.evaluate(e => { const c = S.card.p; const i = (e * 5) % c.length; if (e === 0) for (const a of S.arcs) { try { arcBook(a.a) } catch (e) { } closeModal() } if (e % 3 === 2) { const l = ownList('p'); if (l.length) showW(l[e % l.length].id) } else if (c[i].d && c[i].k !== 'chal') { c[i].d = null; save(); render() } else suggestFill() }, e);
        if (e % 3 === 2) { await sleep(800 + Math.random() * 1200); await pg.evaluate(() => closeModal()) } }
      for (let t = 0; t < 20; t++) { await settle(pg);
        const done = await pg.evaluate(wk0 => { if (S.week > wk0 || (S.online.booked && S.online.booked.p)) return true; if (tab !== 'book') go('book'); suggestFill(); goLive(); for (let g = 0; g < 8; g++) { const b = document.querySelector('#modal:not(.hidden) [onclick*="arcPick("]'); if (!b) break; b.click() } /* a story's ending, asked before the card locks */ return S.week > wk0 || !!(S.online.booked && S.online.booked.p) }, wk0);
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
    // every GM's arc stops and payoffs are in the same boxes on every screen
    { const arc = await Promise.all(names.map(k => P[k].evaluate(() => [...document.querySelectorAll('#srv #mc .twarc')].map(x => x.textContent.trim()).sort())));
      log('  arc boxes on every screen:', arc[0].length, arc[0].map(t => t.slice(0, 60)).join(' | '));
      if (arc.some(a => JSON.stringify(a) !== JSON.stringify(arc[0]))) fail('the arc boxes differ between screens', arc.map(a => a.length).join('/')) }
    // the reveal plays on each screen, on its own time: nobody waits for another GM
    const seats = await P.A.evaluate(() => (lgRv() || {}).seats || []);
    if (seats.length !== names.length) fail('reveal order has', seats.length, 'shows');
    const view = pg => pg.evaluate(() => ({ on: !!document.querySelector('#srv.lgrv'), done: !!(SRV && SRV.done), btns: !!document.querySelector('#tw-foot .sr-btns'), i: SRV ? SRV.i : -1, busy: !!(SRV && SRV.busy), skip: !(document.getElementById('sr-ctl') || {}).hidden, bar: (document.querySelector('.mpbar') || {}).textContent || '' }));
    { const vs = await Promise.all(names.map(k => view(P[k]))); if (vs.some(v => !v.skip)) fail('Skip is not offered on every screen');
      if (!(await Promise.all(names.map(k => P[k].evaluate(() => !!document.getElementById('lg-fast'))))).every(Boolean)) fail('Faster is not offered on every screen');
      // FAST=1: every GM taps Faster; the reveal's pace must quicken
      if (process.env.FAST && w === 0) for (const k of names) { const r = await P[k].evaluate(() => { const a = SRV.sp; document.getElementById('lg-fast').click(); return [a, SRV.sp, !!document.querySelector('#lg-fast.on')] });
        log('   ', gmName[k], 'Faster: pace', r[0], '→', r[1]); if (!(r[1] < r[0]) || !r[2]) fail('Faster did not speed up', gmName[k]) }
      // the reveal waits for a tap, a tap turns the next segment over on that screen only, and Autoplay taps for you
      await sleep(4000); const vs1 = await Promise.all(names.map(k => view(P[k])));
      if (w === 0) { if (vs1.some(v => v.i || v.busy)) fail('a reveal moved before anyone tapped');
        await P.A.evaluate(() => document.getElementById('srv').click()); for (let i = 0; i < 60 && !(await view(P.A)).i; i++) await sleep(250);
        await sleep(4000); const t = await Promise.all(names.map(k => view(P[k]))); log('  after one tap:', t.map((v, i) => gmName[names[i]] + ' ' + v.i).join(', '));
        if (t[0].i !== 1 || t.slice(1).some(v => v.i)) fail('one tap did not turn over exactly one segment, on that screen only');
        if (process.env.SHOT) await P.A.screenshot({ path: `${process.env.SHOT}/rv-tap.png` });
        for (const k of names) await P[k].evaluate(() => document.getElementById('sr-auto').click()) }
      await sleep(9000); const vs2 = await Promise.all(names.map(k => view(P[k])));
      log('  segments after 9s of Autoplay:', names.map((k, i) => `${gmName[k]} ${vs[i].i}→${vs2[i].i}`).join(', '));
      if (vs2.some((v, i) => !v.done && v.i <= vs[i].i)) fail('a reveal is not moving on its own') }
    // LATE=B: that GM closes the reveal part-way; Home offers Watch the reveal, and it plays again from the top
    if (process.env.LATE && P[process.env.LATE]) { const L = P[process.env.LATE]; log('   ', gmName[process.env.LATE], 'closes the reveal');
      await L.evaluate(() => { closeModal(); go('home') }); await sleep(800);
      const bar = (await view(L)).bar; log('    their banner:', bar.trim()); if (!/Watch the reveal/.test(bar)) fail('no Watch the reveal banner after closing it early');
      await L.evaluate(() => lgReveal()); await sleep(1500); if (!(await view(L)).on) fail('Watch the reveal did not reopen it') }
    if (+process.env.SKIP) for (const k of names) await P[k].evaluate(() => srSkip());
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
    log('  placings rows on each results sheet', rows.join(',')); /* two GMs see a head-to-head instead of placings */ if (names.length > 2 && rows.some(r => r !== names.length)) fail('a results sheet does not list all', names.length, 'shows');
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
