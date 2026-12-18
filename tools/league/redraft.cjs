// GMS=4 SCEN=./redraft.cjs — the offseason redraft (redraft.js) in an online league.
// Fast-forwards the league to the end of season 1 with standings that give every swap tier (Ann leads: 3 swaps; Bob and
// Dee close behind: 6; Cat far behind: 8), then every GM taps Start Season within a few hundred ms of each other.
// Checks: every phone shows the same redraft (order, swaps, who's on the clock); the GMs then swap at a human pace through
// the real sheets (Ann on auto-draft, Bob swaps twice and taps Done swapping, the rest swap until they run out); every phone
// ends in week 1 of season 2 agreeing on every roster, each GM's card holds only their own wrestlers and they have a
// mandate. Then the league audit (audit.cjs, which plays week 1) runs on the new rosters.
module.exports = async (h) => {
  const { P, log, sleep } = h; const names = Object.keys(P); let bad = 0; const fail = (...a) => { bad++; log('!!', ...a) };
  const gm = {}; for (const k of names) gm[k] = await P[k].evaluate(() => S.gm);
  const GAIN = { Ann: 900000, Bob: 700000, Cat: 300000, Dee: 690000 };
  const WANT = { Ann: 3, Bob: 6, Cat: 8, Dee: 6 };
  const waitAll = async (f, ms, what) => { const t = Date.now(); while (Date.now() - t < ms) { const r = await Promise.all(names.map(k => P[k].evaluate(f).catch(() => false))); if (r.every(Boolean)) return true; await sleep(400) }
    fail('timed out waiting for', what); for (const k of names) log('   ', k, JSON.stringify(await h.st(P[k]))); return false };

  // ---- 1. fast-forward: the season is over, with these standings ----
  await P.A.evaluate(G => { closeModal(); brands().forEach(b => { S.fans[b] = (S.fans0[b] || 0) + (G[nameOf(b)] || 500000) });
    S.week = SEASON + 1; S.phase = 'over'; S.awards = seasonAwards(); S.offs = offseasonPlan(); mpPush('🏁 Season 1 is over!') }, GAIN);
  if (!await waitAll(() => S.phase === 'over', 30000, 'every phone at the season\'s end')) return;
  log('season over on every phone; fans gained', JSON.stringify(await P.B.evaluate(() => Object.fromEntries(brands().map(b => [nameOf(b), fanGain(b)])))));

  // ---- 2. everyone taps Start Season at once ----
  await Promise.all(names.map(async k => { await sleep(Math.random() * 300); await P[k].evaluate(() => { closeModal(); nextSeason() }) }));
  if (!await waitAll(() => S.phase === 'draft' && S.draft && S.draft.rd, 30000, 'the redraft on every phone')) return;
  await sleep(1500);
  const plan = {}; for (const k of names) plan[k] = await P[k].evaluate(() => JSON.stringify({ season: S.season, order: S.draft.order.map(nameOf), n: Object.fromEntries(Object.entries(S.draft.rd.n).map(([b, v]) => [nameOf(b), v])), clock: nameOf(onClock()) }));
  log('redraft plan', plan.A);
  for (const k of names) if (plan[k] !== plan.A) fail(gm[k], 'sees a different redraft:', plan[k]);
  const p0 = JSON.parse(plan.A);
  if (p0.season !== 2) fail('season is', p0.season, 'not 2');
  for (const n in WANT) if (p0.n[n] != null && p0.n[n] !== WANT[n]) fail(n, 'got', p0.n[n], 'swaps, expected', WANT[n]);
  const byGain = p0.order.slice().sort((x, y) => GAIN[x] - GAIN[y]); if (p0.order.join() !== byGain.join()) fail('order should run fewest fans first:', p0.order.join(', '));
  const roster0 = {}; for (const k of names) roster0[k] = await P[k].evaluate(() => ownList('p').map(w => w.id).sort());

  // ---- 3. the swaps, at a human pace ----
  await P.A.evaluate(() => { if (!(S.online.auto && S.online.auto.p)) simDraft() });  // Ann: Auto-draft me
  const sheet = pg => pg.evaluate(() => { const m = document.getElementById('modal'); return m.classList.contains('hidden') ? '' : ((m.querySelector('.h') || {}).textContent || '?') });
  const swaps = { B: 0 }, sheets = {};
  const human = async k => { const pg = P[k]; let guard = 0;
    while (guard++ < 200) { const s = await pg.evaluate(() => ({ ph: S.phase, oc: S.phase === 'draft' && onClock() === 'p', left: S.phase === 'draft' ? rdLeft('p') : 0 }));
      if (s.ph !== 'draft') return;
      if (!s.oc) { await sleep(500); continue }
      await sleep(800 + Math.random() * 1200);
      if (k === 'B' && swaps.B >= 2) { await pg.evaluate(() => rdDone()); await sleep(1200); continue }
      const id = await pg.evaluate(() => { closeModal(); const c = draftChoice('p'); return c && c.id });
      if (!id) { fail(gm[k], 'draftChoice gave nothing'); return }
      await pg.evaluate(id => pDraft(id), id); await sleep(700);
      let done = false;
      for (let i = 0; i < 3 && !done; i++) { const t = await sheet(pg); sheets[t.replace(/ .*$/, '')] = (sheets[t.replace(/ .*$/, '')] || 0) + (t ? 1 : 0);
        if (/^Sure about/.test(t)) { await pg.click('#modal .btn >> nth=0'); await sleep(700) }
        else if (/^Who goes back/.test(t)) { const sug = await pg.$('#modal button.otool:has(.tg.good)'); await (sug || await pg.$('#modal button.otool:not([disabled])')).click(); await sleep(700); done = true }
        else done = true }
      if (k === 'B') swaps.B++ } };
  const t0 = Date.now();
  await Promise.race([Promise.all(names.filter(k => k !== 'A').map(human)), sleep(300000)]);
  if (!await waitAll(() => S.phase === 'season', 60000, 'everyone back in the season')) return;
  log('redraft done in', Math.round((Date.now() - t0) / 1000) + 's · sheets seen', JSON.stringify(sheets));
  await sleep(3000);

  // ---- 4. every phone agrees ----
  const view = {}; for (const k of names) view[k] = await P[k].evaluate(() => ({ season: S.season, week: S.week, phase: S.phase,
    own: Object.fromEntries(Object.values(S.w).filter(w => w.own).map(w => [w.id, nameOf(w.own)]).sort()),
    swapped: S.news.filter(n => /swapped|kept its roster/.test(n.t)).map(n => n.t).sort(),
    mine: ownList('p').map(w => w.id).sort(), card: (S.card.p || []).flatMap(sl => sl.d ? (sl.d.sides ? sl.d.sides.flat() : [sl.d.a, sl.d.b]) : []).filter(Boolean),
    mand: !!(S.mand && S.mand.p && S.mand.p.due), last: S.draft && S.draft.rd ? 'redraft still set' : '' }));
  const A = view.A;
  log('season', A.season, 'week', A.week, '·', A.swapped.join(' | '));
  for (const k of names) { const v = view[k];
    if (v.season !== 2 || v.week !== 1 || v.phase !== 'season') fail(gm[k], 'is at', v.season, v.week, v.phase);
    if (JSON.stringify(v.own) !== JSON.stringify(A.own)) { const d = Object.keys({ ...v.own, ...A.own }).filter(id => v.own[id] !== A.own[id]); fail(gm[k], 'disagrees with Ann on', d.length, 'owners, e.g.', d.slice(0, 3).map(id => `${id}: ${v.own[id]} vs ${A.own[id]}`).join('; ')) }
    if (JSON.stringify(v.swapped) !== JSON.stringify(A.swapped)) fail(gm[k], 'has different redraft news');
    const foreign = v.card.filter(id => !v.mine.includes(id)); if (foreign.length) fail(gm[k], 'card holds wrestlers who are not theirs:', foreign.join(', '));
    if (!v.mand) fail(gm[k], 'has no network mandate');
    if (v.last) fail(gm[k], v.last);
    const kept = roster0[k].filter(id => v.mine.includes(id)).length, out = roster0[k].length - kept;
    const want = gm[k] === 'Bob' ? 2 : null;
    log(' ', gm[k], 'roster', roster0[k].length, '→', v.mine.length, '· swapped', out, 'of', p0.n[gm[k]]);
    if (v.mine.length !== roster0[k].length) fail(gm[k], 'roster size changed');
    if (out > p0.n[gm[k]]) fail(gm[k], 'swapped more than allowed');
    if (want != null && out !== want) fail(gm[k], 'swapped', out, 'expected', want) }
  for (const k of names) { const e = h.pages[k].errs.filter(x => !/bad HTTP response code \(404\)/.test(x)); if (e.length) fail(gm[k], 'page errors:', e.slice(0, 3).join(' | ')) }
  log(bad ? `REDRAFT FOUND ${bad} PROBLEM(S)` : 'Redraft check passed ✓');

  // ---- 5. the audit, and week 1 on the new rosters ----
  process.env.WEEKS = process.env.WEEKS_AFTER || '1';
  /* a phone holds its own edits (private plans, farm, card) for MP_OWN_WAIT (5s) before they go out: SETTLE=9000 gives
     the audit's first look time to see them (it waits 4s) */
  const set = +(process.env.SETTLE || 9000);
  await require('./audit.cjs')(set ? { ...h, sleep: ms => h.sleep(ms === 4000 ? set : ms) } : h);
};
