// Human-paced booking on slow phones: each GM edits their card for a while, then locks in.
module.exports = async ({ P, TVp, st, log, sleep, pages, stats }) => {
  const names = Object.keys(P);
  const settle = async pg => { for (let i = 0; i < 30; i++) { const open = await pg.evaluate(() => { const m = document.getElementById('modal'); if (m.classList.contains('hidden')) return false;
      const c = [...m.querySelectorAll('.choice:not([disabled])')]; if (c.length) { c[0].click(); return true }
      const bt = [...m.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent && !/ghost/.test(b.className)); if (bt.length) { bt[0].click(); return true }
      closeModal(); return true }); if (!open) return; await sleep(300) } };
  for (const k of names) await P[k].evaluate(() => { window.__T = []; const t0 = window.toast; window.toast = toast = function (m) { window.__T.push(String(m).slice(0, 90)); return t0.apply(this, arguments) } });
  await TVp.evaluate(() => { window.__LK = {}; hookStep('tvRefresh', 'harness', { after() { if (!S || !S.online) return; for (const k in (S.online.booked || {})) if (S.online.booked[k]) { const n = nameOf(k); if (!window.__LK[n]) window.__LK[n] = Date.now() } } }) });
  const lockAt = {};
  for (const k of names) { await settle(P[k]); await P[k].evaluate(() => go('book')); await settle(P[k]) }
  await Promise.all(names.map(async (k, ix) => { const pg = P[k]; const n = 8 + ix * 3;
    for (let e = 0; e < n; e++) { await sleep(800 + Math.random() * 2000); await settle(pg);
      await pg.evaluate(e => { const c = S.card.p; const i = (e * 7) % c.length; if (c[i].d && c[i].k !== 'chal') { c[i].d = null; save(); render() } else { suggestFill() } }, e) }
    for (let t = 0; t < 10; t++) { await settle(pg); const done = await pg.evaluate(() => { if (S.online.booked && S.online.booked.p) return true; suggestFill(); goLive(); return !!(S.online.booked && S.online.booked.p) }); if (done) { lockAt[await pg.evaluate(() => S.gm)] = Date.now(); break } await sleep(500) }
  }));
  for (let i = 0; i < 30; i++) { await sleep(500); const lk = await TVp.evaluate(() => window.__LK); if (Object.keys(lockAt).every(n => lk[n])) break }
  const lk = await TVp.evaluate(() => window.__LK);
  log('TV lock-in lag ms', JSON.stringify(Object.fromEntries(Object.keys(lockAt).map(n => [n, lk[n] ? lk[n] - lockAt[n] : 'never']))));
  for (const k of names) log(k, 'toasts', JSON.stringify(await P[k].evaluate(() => window.__T.filter(t => /sync|connection|got there|refreshed|signed/i.test(t)))), JSON.stringify(await st(P[k])));
  log('TV state', JSON.stringify(await TVp.evaluate(() => S && { lk: window.__LK, bk: S.online.booked, hooks: (HOOKS.tvIncoming||[]).length, wk: S.week, kind: document.getElementById('app').dataset.tvk, rev: TV.rev, live: S.online.live })));
};
