// SCEN=./reveal.cjs — party night after v664: everyone locks in (any live call plays on their own phone), the week airs,
// then the TV waits before each show's match card for that GM to tap Reveal my show. Checks the TV names the right GM,
// that nothing turns over before its GM taps, how long a tap takes to start the show on the TV, and that it plays to the end.
module.exports = async ({ P, TVp, st, log, sleep, pages, stats }) => {
  const names = Object.keys(P), WEEKS = +(process.env.WEEKS || 2);
  const settle = async pg => { for (let i = 0; i < 40; i++) { const open = await pg.evaluate(() => { const m = document.getElementById('modal'); if (m.classList.contains('hidden')) return false;
      if (m.querySelector('[onclick*="partyRvGo"]')) return false; /* leave the reveal prompt for the test */
      const c = [...m.querySelectorAll('.choice:not([disabled])')]; if (c.length) { c[0].click(); return true }
      const bt = [...m.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent && !/ghost/.test(b.className) && !/showResults/.test(b.getAttribute('onclick') || '')); if (bt.length) { bt[0].click(); return true }
      closeModal(); return true }); if (!open) return; await sleep(300) } };
  const nameOfPg = {}; for (const k of names) nameOfPg[k] = await P[k].evaluate(() => S.gm);
  let bad = 0;
  for (let w = 0; w < WEEKS; w++) {
    const wk0 = await P.A.evaluate(() => S.week);
    log('=== week', wk0, 'booking');
    await Promise.all(names.map(async (k, i) => { await sleep(i * 400); const pg = P[k];
      for (let t = 0; t < 20; t++) { await settle(pg); const done = await pg.evaluate(wk0 => S.week > wk0 || !!(S.online.booked && S.online.booked.p), wk0); if (done) break;
        await pg.evaluate(() => { if (tab !== 'book') go('book'); suggestFill(); goLive() }); await sleep(500) } }));
    for (let i = 0; i < 60; i++) { const s = await Promise.all(names.map(k => P[k].evaluate(() => S.week))); if (s.every(x => x > wk0)) break; await sleep(500) }
    log('aired; phones on week', (await Promise.all(names.map(k => P[k].evaluate(() => S.week)))).join(','), 'reveal order', JSON.stringify(await P.A.evaluate(() => S.online.rv && S.online.rv.seats.map(s => nameOf(localKey(s))))));
    // the reveal
    const seen = [], t0 = Date.now(); let tapAt = null, tapWho = null;
    while (Date.now() - t0 < 300000) {
      const tv = await TVp.evaluate(() => { const b = document.getElementById('tvrvw'); const R = TV.reveal; return { banner: b ? b.textContent : null, on: !!R, done: !!(typeof SRV !== 'undefined' && SRV && SRV.done), i: typeof SRV !== 'undefined' && SRV ? SRV.i : -1, k: typeof SRV !== 'undefined' && SRV && SRV.rounds[SRV.i] ? SRV.rounds[SRV.i].k : null } });
      if (!tv.on || tv.done) { log('TV reveal finished', tv.done ? '(played to the end)' : '(moved on)'); break }
      if (tv.banner && !seen.includes(tv.banner)) { seen.push(tv.banner); const who = names.find(k => tv.banner.includes(nameOfPg[k]));
        const mine = who && await P[who].evaluate(() => partyRvMine()); const others = await Promise.all(names.filter(k => k !== who).map(k => P[k].evaluate(() => partyRvMine())));
        log('TV waits for', who, '— their phone says it is their turn:', mine, '· anyone else told it is theirs:', others.some(Boolean)); if (!mine || others.some(Boolean)) bad++;
        const prompt = await P[who].evaluate(() => !!document.querySelector('#modal [onclick*="partyRvGo"]') || /Reveal my show/.test((document.querySelector('.mpbar') || {}).textContent || ''));
        log('  ', who, 'sees a Reveal my show button:', prompt); if (!prompt) bad++;
        await sleep(2500); tapAt = Date.now(); tapWho = who;
        if (process.env.TVENTER && who === names[names.length - 1]) { log('  ', who, "'s phone is dead — pressing Enter on the TV"); await TVp.keyboard.press('Enter') } else
        await P[who].evaluate(() => { const b = document.querySelector('#modal [onclick*="partyRvGo"]'); if (b) b.click(); else partyRvGo() }) }
      if (tapAt && !tv.banner) { log('  TV started', tapWho + "'s show", Date.now() - tapAt, 'ms after the tap'); tapAt = null }
      await sleep(200) }
    if (seen.length !== names.length) { log('!! TV waited for', seen.length, 'of', names.length, 'GMs'); bad++ }
    // let the reveal hand back to the week screen
    for (let i = 0; i < 40; i++) { if (await TVp.evaluate(() => !TV.reveal)) break; await sleep(500) }
  }
  log(bad ? `REVEAL CHECK FAILED (${bad})` : 'Reveal check passed ✓');
};
