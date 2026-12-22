// A sits on the Book screen with the pick sheet open and scrolled; B and C keep booking (each tap is a save).
module.exports = async ({ P, st, log, sleep, pages, stats }) => {
  const { A, B, C } = P;
  const settle = async pg => { for (let i = 0; i < 30; i++) { const open = await pg.evaluate(() => { const m = document.getElementById('modal'); if (m.classList.contains('hidden')) return false;
      const c = [...m.querySelectorAll('.choice:not([disabled])')]; if (c.length) { c[0].click(); return true }
      const bt = [...m.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent && !/ghost/.test(b.className) && !/inboxStepOut/.test(b.getAttribute('onclick') || '')); /* answer the visitor: "Step out" leaves them at the door */ if (bt.length) { bt[0].click(); return true }
      closeModal(); return true }); if (!open) return; await sleep(300) } };
  for (const pg of [A, B, C]) { await settle(pg); await pg.evaluate(() => go('book')); await sleep(500); await settle(pg) }
  await A.evaluate(() => { window.__DIFF = {}; const walk = (a, b, p, out, d) => { if (JSON.stringify(a) === JSON.stringify(b)) return; if (d > 3 || !a || !b || typeof a !== 'object' || typeof b !== 'object') { out.push(p); return } for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], p + '.' + k, out, d + 1) };
    hookStep('mpLoad', 'harness diff', { before(ctx) { ctx.old = S && JSON.parse(JSON.stringify(S)) }, after(ctx) { const out = []; walk(ctx.old, S, '', out, 0); out.forEach(p => window.__DIFF[p] = (window.__DIFF[p] || 0) + 1) } }) });
  await sleep(1500);
  // A: open the pick sheet on the 2nd space, scroll the page and the sheet
  await A.evaluate(() => { window.scrollTo(0, 300); const el = document.querySelector('.tcs[data-tcs="1"]'); (el.querySelector('[onclick]') || el).click() });
  await sleep(800);
  const probe = () => A.evaluate(() => { const d = document.getElementById('tcdock'), sb = document.getElementById('tcsb');
    if (!window.__dk) { window.__dk = d; window.__main = document.querySelector('main'); if (sb) sb.scrollTop = 400; window.__y = scrollY; window.__R0 = window.__R; window.__M0 = window.__M.length; return 'set' }
    return { dock: !!d, sameDock: d === window.__dk, sameMain: document.querySelector('main') === window.__main, sbTop: sb && sb.scrollTop, y: scrollY, y0: window.__y, renders: window.__R - window.__R0, modals: window.__M.slice(window.__M0), modalOpen: !document.getElementById('modal').classList.contains('hidden') } });
  log('A probe', JSON.stringify(await probe()));
  // B and C: play cards one at a time (each is a save)
  for (let k = 0; k < 8; k++) {
    for (const pg of [B, C]) await pg.evaluate(k => { try { const c = S.card.p; const i = k % c.length; c[i].d = null; save(); render(); suggestFill() } catch (e) { console.warn(e) } }, k);
    await sleep(1200);
    log('A probe', JSON.stringify(await probe()));
  }
  /* while the others booked, A's open sheet must not have been redrawn, moved or covered */
  const q = await probe(); if (!q.dock) log('!!', "A's pick sheet closed by itself"); if (q.renders) log('!!', 'A was redrawn', q.renders, 'times while the others booked'); if (q.y !== q.y0) log('!!', "A's page scrolled by itself", q.y0, '→', q.y); if (q.modals && q.modals.length) log('!!', 'something opened over A:', q.modals.join(' | '));
  // B locks in, C locks in
  for (const pg of [B, C]) { await settle(pg); await pg.evaluate(() => goLive()); await sleep(1000); await settle(pg) }
  await sleep(2000);
  log('A probe after locks', JSON.stringify(await probe()));
  log('A diffs', JSON.stringify(await A.evaluate(() => window.__DIFF)));
  log('A state', JSON.stringify(await st(A)), await A.evaluate(() => document.querySelector('.mpbar') && document.querySelector('.mpbar').textContent.slice(0, 120)));
};
