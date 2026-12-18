// SCEN=./season.cjs (GMS=4 works too) — a league's season end and the offseason redraft (redraft.js).
// Jumps the league copy to the season's last week, plays it with the default league week (league.cjs), then the GM whose
// turn it is starts season 2. That opens the redraft for every GM (mpPass hands the clock round); every GM auto-drafts, as
// league-sim does on draft day. Checks: every phone reaches season 2, week 1, with the redraft finished; every phone and
// the league copy agree on who owns whom; the swaps show in the news; and season 2's first week airs on every screen.
module.exports = async (h) => {
  const { P, log, sleep, db, st } = h; const names = Object.keys(P); let bad = 0; const fail = (...a) => { bad++; log('!!', ...a) };
  const code = await P.A.evaluate(() => LMP.code), SEASON_ = await P.A.evaluate(() => SEASON);
  const settle = async pg => { for (let i = 0; i < 30; i++) { const open = await pg.evaluate(() => { const m = document.getElementById('modal'); if (m.classList.contains('hidden')) return false;
      if (m.querySelector('.res-hd,#srv')) { closeModal(); return true }
      const c = [...m.querySelectorAll('.choice:not([disabled])')]; if (c.length) { c[0].click(); return true }
      const bt = [...m.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent && !/ghost/.test(b.className)); if (bt.length) { bt[0].click(); return true }
      closeModal(); return true }); if (!open) return; await sleep(300) } };
  // 1. the league copy jumps to the last week of the season; every phone reloads it
  db.write('games/' + code, o => { const s = JSON.parse(o.state); s.week = SEASON_; o.state = JSON.stringify(s); o.week = SEASON_; o.rev = (o.rev || 0) + 1; return o });
  await sleep(2000);
  for (const k of names) { await P[k].evaluate(() => location.reload()); await P[k].waitForFunction(() => typeof render === 'function' && window.TKO && TKO.ready && S && S.online) }
  await sleep(6000);
  for (const k of names) { const w = await P[k].evaluate(() => S.week); if (w !== SEASON_) fail(k, 'is on week', w, 'after the jump, not', SEASON_) }
  await Promise.all(names.map(k => P[k].evaluate(() => { try { freshCards() } catch (e) { } save() })));
  await sleep(3000);
  // 2. the last week airs
  process.env.WEEKS = '1'; await require('./league.cjs')(h);
  for (let i = 0; i < 40; i++) { const s = await Promise.all(names.map(k => P[k].evaluate(() => S.phase))); if (s.every(x => x === 'over')) break; await sleep(500) }
  const ph = await Promise.all(names.map(k => P[k].evaluate(() => S.phase)));
  log('after the last week:', names.map((k, i) => k + ' ' + ph[i]).join(' · '));
  if (!ph.every(x => x === 'over')) fail('the season did not end on every phone');
  // 3. whoever's turn it is starts season 2: the redraft opens on every phone
  for (const k of names) await settle(P[k]);
  let starter = null; for (const k of names) if (await P[k].evaluate(() => typeof myTurn !== 'function' || myTurn())) { starter = k; break }
  if (!starter) fail('no GM can start season 2'); else { log(starter, 'starts season 2'); await P[starter].evaluate(() => nextSeason()) }
  /* auto-draft stays on from draft day, so with every GM on auto the redraft can finish before anyone looks: the news
     on each phone says it opened and finished; a GM who isn't on auto gets the clock and auto-drafts now */
  await sleep(3000);
  await Promise.all(names.map(k => P[k].evaluate(() => { try { __hc() } catch (e) { } if (S.phase === 'draft' && !(S.online.auto && S.online.auto.p)) simDraft() })));
  let done = false; for (let i = 0; i < 120; i++) { await sleep(500); const s = await Promise.all(names.map(k => st(P[k]))); if (s.every(x => x && x.ph === 'season' && x.wk === 1)) { done = true; break } }
  if (!done) fail('the redraft did not finish on every phone:', JSON.stringify(await Promise.all(names.map(k => st(P[k])))));
  await sleep(5000);
  // 4. everyone agrees on who's where, and on the season
  const R = {}; for (const k of names) R[k] = await P[k].evaluate(() => { const c = canonState(); return { gm: S.gm, season: S.season, week: S.week, rd: !!(S.draft && S.draft.rd),
    own: JSON.stringify(Object.fromEntries(Object.entries(c.w).map(([id, w]) => [id, w.own || null]))), mine: ownList('p').length,
    swaps: (S.news || []).filter(n => /🔄/.test(typeof n === 'string' ? n : (n && n.t) || '')).length,
    opened: (S.news || []).some(n => /offseason redraft is on/.test(typeof n === 'string' ? n : (n && n.t) || '')),
    closed: (S.news || []).some(n => /redraft is complete/.test(typeof n === 'string' ? n : (n && n.t) || '')) } });
  const srv = JSON.parse(db.get('games/' + code).state); const srvOwn = JSON.stringify(Object.fromEntries(Object.entries(srv.w).map(([id, w]) => [id, w.own || null])));
  for (const k of names) { const x = R[k]; log(' ', x.gm, 'season', x.season, 'week', x.week, '· roster', x.mine, '· redraft news', x.swaps, '· owners match the league', x.own === srvOwn ? '✓' : '✗');
    if (x.season !== 2 || x.week !== 1) fail(x.gm, 'is on season', x.season, 'week', x.week); if (x.rd) fail(x.gm, 'still has the redraft open');
    if (x.own !== srvOwn) fail(x.gm, "disagrees with the league copy about who's on which roster"); if (!x.opened || !x.closed) fail(x.gm, 'has no news of the redraft opening and finishing') }
  // 5. season 2's first week airs
  for (const k of names) await settle(P[k]);
  process.env.WEEKS = '1'; await require('./league.cjs')(h);
  const wk = await Promise.all(names.map(k => P[k].evaluate(() => S.week)));
  if (!wk.every(w => w === 2)) fail('season 2 week 1 did not air everywhere:', wk.join(','));
  log(bad ? `SEASON CHECK FAILED (${bad})` : 'Season check passed ✓');
};
