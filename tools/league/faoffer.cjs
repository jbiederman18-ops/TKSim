// SCEN=./faoffer.cjs — league free agents: counter or let them have it (faanswer.js).
//  1. Ann offers for a big free agent; Bob (locked in) gets the visitor on his waiting screen; Bob and Cat let her have them
//     → signed to Ann before the week airs, on every phone.
//  2. Ann offers for another; Bob counters → still open until the week airs, and decided then (everyone has bid or passed).
//  3. Ann offers for a third; nobody answers and the offer is FA_WAIT_H hours old → Ann's phone signs them.
// Then the week airs (league.cjs) and every phone must agree on who owns all three.
module.exports = async (h) => {
  const { P, log, sleep } = h; const names = Object.keys(P); let bad = 0; const fail = (...a) => { bad++; log('!!', ...a) };
  const own = async (k, id) => P[k].evaluate(i => S.w[i] && (S.w[i].own ? nameOf(S.w[i].own) : 'FA'), id);
  const waitAll = async (f, arg, ms, what) => { const t = Date.now(); while (Date.now() - t < ms) { const r = await Promise.all(names.map(k => P[k].evaluate(f, arg).catch(() => false))); if (r.every(Boolean)) return true; await sleep(400) } fail('timed out waiting for', what); return false };
  // Bob locks in first, so the visitor reaches his waiting screen
  await P.B.evaluate(() => { closeModal(); S.online.booked = S.online.booked || {}; S.online.booked.p = true; save(); mpPush() });
  await sleep(3000);
  const ids = await P.A.evaluate(() => { closeModal(); S.money.p += 20000;
    const fa = Object.values(S.w).filter(w => onMarket(w) && !w.cw && w.pop >= OFFER_POP).sort((a, b) => b.pop - a.pop).slice(0, 3);
    fa.forEach(w => { dealOffer(w.id); dealSend() });
    return fa.map(w => w.id) });
  if (ids.length < 3) { fail('fewer than 3 big free agents on the market'); return }
  log('Ann offered for', ids.join(', '), '· ping', await P.A.evaluate(() => JSON.stringify(MP_PING)));
  if (!await waitAll(i => !!(S.offers && S.offers[i]), ids[2], 20000, 'the offers on every phone')) return;
  await sleep(1500);
  const bobSheet = await P.B.evaluate(() => { const m = document.getElementById('modal'); return !m.classList.contains('hidden') && /An offer for/.test(m.textContent) });
  log('Bob (locked in) sees the visitor:', bobSheet); if (!bobSheet) fail('Bob, locked in, got no visitor');
  const catList = await P.C.evaluate(() => (inboxList() || []).filter(x => x.k === 'faoff').map(x => x.id));
  log('Cat\'s office line holds', JSON.stringify(catList)); if (catList.length !== 3) fail('Cat should have 3 offer visitors');
  // 1. both pass on the first
  await P.B.evaluate(i => faAnswer(i, 'pass'), ids[0]);
  await sleep(2500);
  await P.C.evaluate(i => faAnswer(i, 'pass'), ids[0]);
  if (await waitAll(i => S.w[i].own && nameOf(S.w[i].own) === S.names[Object.keys(S.names).find(k => S.names[k] && /Ann/.test(S.names[k]))], ids[0], 20000, ids[0] + ' signed to Ann on every phone')) log('1 ✓', ids[0], 'signed to Ann before the week aired');
  // 2. Bob counters on the second
  await P.B.evaluate(i => { S.money.p += 20000; faAnswer(i, 'counter'); dealSend() }, ids[1]);
  await sleep(2500);
  const catSees = await P.C.evaluate(i => (inboxList() || []).some(x => x.k === 'faoff' && x.id === i), ids[1]); if (!catSees) fail('Cat lost the visitor once Bob countered');
  await P.C.evaluate(i => faAnswer(i, 'pass'), ids[1]);
  // 3. the third goes stale
  await P.A.evaluate(i => { S.offers[i].t0 -= (FA_WAIT_H * 3600e3 + 1000); save(); render() }, ids[2]);
  await sleep(4000);
  if (!await waitAll(i => !!S.w[i].own, ids[2], 20000, ids[2] + ' signed after the wait')) {} else log('3 ✓', ids[2], 'signed after nobody answered');
  const two = await Promise.all(names.map(k => own(k, ids[1]))); log('2:', ids[1], 'before airing', two.join(' / ')); if (two.some(x => x !== 'FA')) fail(ids[1], 'signed before airing despite a counter');
  await P.B.evaluate(() => { S.online.booked.p = false; save(); mpPush() });
  process.env.WEEKS = '1';
  await require('./league.cjs')(h);
  await sleep(4000);
  log('news:', JSON.stringify(await P.A.evaluate(n => S.news.filter(x => String(x.t || x).includes(n)).map(x => String(x.t || x)).slice(-3), (await P.A.evaluate(i => S.w[i].name, ids[1])))));
  const won = await own('A', ids[1]); if (won === 'FA' && !(await P.A.evaluate(n => S.news.some(x => /turned down/.test(String(x.t || x)) && String(x.t || x).includes(n)), await P.A.evaluate(i => S.w[i].name, ids[1])))) fail(ids[1], 'was not decided when the week aired');
  for (const id of ids) { const o = await Promise.all(names.map(k => own(k, id))); log('after airing', id, o.join(' / ')); if (new Set(o).size > 1) fail('phones disagree on', id) }
  for (const k of names) { const e = h.pages[k].errs.filter(x => !/404/.test(x)); if (e.length) fail(k, 'page errors:', e.slice(0, 3).join(' | ')) }
  log(bad ? `FAOFFER FOUND ${bad} PROBLEM(S)` : 'Free-agent offers check passed ✓');
};
