// SCEN=./traitgoals.cjs — trait goals (traits.js) in an online league: every GM sets goals on their own phone at the same
// time, a week airs on whichever phone locks in last, and every phone must agree on every goal and on what the week added.
module.exports = async (h) => {
  const { P, log, sleep } = h; const names = Object.keys(P); let bad = 0; const fail = (...a) => { bad++; log('!!', ...a) };
  const look = k => P[k].evaluate(() => Object.fromEntries([...Object.entries((toCanon(JSON.parse(JSON.stringify(S))).trP) || {}).map(([b, p]) => ['picks ' + b, p.f]), ...Object.values(S.w).filter(w => w.tg).map(w => [w.id, w.tg.t + ':' + w.tg.n])].sort()));
  const picked = {};
  await Promise.all(names.map(async k => { picked[k] = await P[k].evaluate(() => { closeModal(); S.trP = { ...S.trP, p: { f: 3 } }; S.sn = 2; const l = ownList('p').filter(w => trOpen(w) && !w.inj).slice(0, TR_CHASE + 1);
    const done = l.filter((w, i) => trGoalSet(w, i % 2 ? 'work' : 'story', i > 1 ? 1 : 0)).map(w => w.id); save(); return { done, tried: l.length } }) }));
  for (const k of names) if (picked[k].done.length !== Math.min(picked[k].tried, 5)) fail(k, 'started', picked[k].done.length, 'goals of', picked[k].tried);
  await h.quiet();
  const agree = async what => { const v = {}; for (const k of names) v[k] = JSON.stringify(await look(k)); for (const k of names) if (v[k] !== v.A) fail(k, 'disagrees with A', what, v[k], v.A); return JSON.parse(v.A) };
  const a = await agree('after picking');
  for (const k of names) for (const id of picked[k].done) if (!a[id]) fail(k, 'lost the goal of', id);
  process.env.WEEKS = '1'; await require('./league.cjs')({ ...h, WEEKS: 1 }); await h.quiet();
  const b = await agree('after the week'); const up = Object.keys(b).filter(id => !id.startsWith('picks') && b[id] !== a[id]).length;
  if (!up) fail('no goal moved in a week'); log('goals', Object.keys(a).length, '· moved', up);
  log(bad ? `TRAIT GOALS FOUND ${bad} PROBLEM(S)` : 'Trait goals check passed ✓');
};
