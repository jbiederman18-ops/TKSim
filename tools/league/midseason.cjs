// GMS=4 SCEN=./midseason.cjs — the end of a year's first season (week SEASON_MID) in an online league.
// Fast-forwards the league to the end of season 1, then every GM taps Start Season 2 within a few hundred ms of each other.
// Checks: every phone shows the season's end with awards and no offseason; every phone then lands in week SEASON_MID+1
// of the same year, season 2, with the same calendar, no redraft, a fresh scoreboard and a mandate for the next PPV.
// Then the league audit (audit.cjs, which plays a week) runs.
module.exports = async (h) => {
  const { P, log, sleep } = h; const names = Object.keys(P); let bad = 0; const fail = (...a) => { bad++; log('!!', ...a) };
  const gm = {}; for (const k of names) gm[k] = await P[k].evaluate(() => S.gm);
  const waitAll = async (f, ms, what) => { const t = Date.now(); while (Date.now() - t < ms) { const r = await Promise.all(names.map(k => P[k].evaluate(f).catch(() => false))); if (r.every(Boolean)) return true; await sleep(400) }
    fail('timed out waiting for', what); for (const k of names) log('   ', k, JSON.stringify(await h.st(P[k]))); return false };
  const mid = await P.A.evaluate(() => SEASON_MID);
  if (!mid) { fail('this calendar has no midpoint'); return }

  // ---- 1. fast-forward: season 1 is over at the year's midpoint ----
  await P.A.evaluate(() => { closeModal(); S.week = SEASON_MID + 1; S.phase = 'over'; S.brk = 'mid'; S.awards = seasonAwards(); S.offs = null; S.hourWins.p = 3; mpPush('🏁 Season 1 is over!') });
  if (!await waitAll(() => S.phase === 'over' && S.brk === 'mid', 30000, 'every phone at the season\'s end')) return;
  const over = {}; for (const k of names) over[k] = await P[k].evaluate(() => ({ awards: !!(S.awards && S.awards.list.length), offs: !!S.offs, btn: /Start Season 2/.test(ON() && nSeats() > 2 ? mpOverView() : overView()) }));
  for (const k of names) { const v = over[k]; if (!v.awards) fail(gm[k], 'sees no awards'); if (v.offs) fail(gm[k], 'sees an offseason at the midpoint'); if (!v.btn) fail(gm[k], 'has no Start Season 2 button') }

  // ---- 2. everyone taps Start Season 2 at once ----
  await Promise.all(names.map(async k => { await sleep(Math.random() * 300); await P[k].evaluate(() => { closeModal(); nextSeason() }) }));
  if (!await waitAll(() => S.phase === 'season' && S.sn === 2, 30000, 'season 2 on every phone')) return;
  await sleep(3000);

  // ---- 3. every phone agrees ----
  const view = {}; for (const k of names) view[k] = await P[k].evaluate(() => ({ season: S.season, sn: S.sn, week: S.week, phase: S.phase, brk: S.brk || '',
    cal: JSON.stringify(S.cal), draft: !!(S.draft && S.draft.rd), awards: !!S.awards, wins: Object.values(S.hourWins).reduce((a, b) => a + b, 0),
    mand: !!(S.mand && S.mand.p && S.mand.p.due), own: Object.fromEntries(Object.values(S.w).filter(w => w.own).map(w => [w.id, nameOf(w.own)]).sort()) }));
  const A = view.A;
  log('year', A.season, 'season', A.sn, 'week', A.week);
  for (const k of names) { const v = view[k];
    if (v.season !== 1 || v.sn !== 2 || v.week !== mid + 1 || v.phase !== 'season' || v.brk) fail(gm[k], 'is at', JSON.stringify({ season: v.season, sn: v.sn, week: v.week, phase: v.phase, brk: v.brk }));
    if (v.cal !== A.cal) fail(gm[k], 'has a different calendar');
    if (v.draft) fail(gm[k], 'started a redraft at the midpoint');
    if (v.awards) fail(gm[k], 'still holds the awards');
    if (v.wins) fail(gm[k], 'kept last season\'s nights won');
    if (!v.mand) fail(gm[k], 'has no network mandate');
    if (JSON.stringify(v.own) !== JSON.stringify(A.own)) fail(gm[k], 'disagrees with Ann on the rosters') }
  for (const k of names) { const e = h.pages[k].errs.filter(x => !/bad HTTP response code \(404\)/.test(x)); if (e.length) fail(gm[k], 'page errors:', e.slice(0, 3).join(' | ')) }
  log(bad ? `MIDSEASON FOUND ${bad} PROBLEM(S)` : 'Midseason check passed ✓');

  // ---- 4. the audit, and a week of season 2 ----
  process.env.WEEKS = process.env.WEEKS_AFTER || '1';
  /* a phone holds its own edits for MP_OWN_WAIT (5s) before they go out: SETTLE gives the audit's first look time to see them */
  const set = +(process.env.SETTLE || 9000);
  await require('./audit.cjs')(set ? { ...h, sleep: ms => h.sleep(ms === 4000 ? set : ms) } : h);
};
