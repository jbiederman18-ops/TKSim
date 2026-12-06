module.exports = async ({ P, TVp, st, log, sleep, pages, stats, WEEKS }) => {
  await TVp.evaluate(() => { window.__LAG = []; let last = 0; hookStep('tvRender', 'harness lag', { after() { const ls = document.querySelector('.tv-live-sheet'); if (ls && TV.feed && TV.feed.at !== last) { last = TV.feed.at; window.__LAG.push(Date.now() - TV.feed.at) } } });
    const mo = new MutationObserver(() => { const ls = document.querySelector('.tv-live-sheet'); if (ls && TV.feed && TV.feed.at !== last) { last = TV.feed.at; window.__LAG.push(Date.now() - TV.feed.at) } }); mo.observe(document.getElementById('app'), { childList: true, subtree: true, characterData: true }) });
  const names = Object.keys(P);
  for (let w = 0; w < WEEKS; w++) {
    log('=== booking week', w + 1);
    // everyone books at roughly the same time
    const settle = async pg => { for (let i = 0; i < 30; i++) { const open = await pg.evaluate(() => { const m = document.getElementById('modal'); if (m.classList.contains('hidden')) return false;
        const c = [...m.querySelectorAll('.choice:not([disabled])')]; if (c.length) { c[0].click(); return true }
        const bt = [...m.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent && !/ghost/.test(b.className)); if (bt.length) { bt[0].click(); return true }
        closeModal(); return true }); if (!open) return; await sleep(250) } };
    module.exports.settle = settle;
    await Promise.all(names.map(async (k, i) => { await sleep(i * 300); const pg = P[k];
      for (let t = 0; t < 12; t++) { await settle(pg); const done = await pg.evaluate(() => { if (S.online.booked && S.online.booked.p) return true; if (tab !== 'book') go('book'); suggestFill(); return false }); if (done) break; await sleep(300); await settle(pg); await pg.evaluate(() => goLive()); await sleep(400) }
    }));
    await sleep(2500);
    for (const k of names) log(k, JSON.stringify(await st(P[k])), await P[k].evaluate(() => window.__M.slice(-2).join(' | ')));
    // live segments
    let guard = 0, lastLive = null;
    while (guard++ < 600) {
      const s = await Promise.all(names.map(k => st(P[k])));
      const tv = await TVp.evaluate(() => S && { wk: S.week, kind: document.getElementById('app').dataset.tvk, rev: TV.rev, rv: !!TV.reveal });
      const live = s.find(x => x && x.live === 'p');
      const liveK = live ? names[s.indexOf(live)] : null;
      if (liveK && tv && tv.kind !== 'live') { stats.tvMiss = (stats.tvMiss || 0) + 1 } else if (liveK) stats.tvHit = (stats.tvHit || 0) + 1;
      if (liveK !== lastLive) { log('live now:', liveK, 'TV:', JSON.stringify(tv), 'revs', s.map(x => x.rev).join(',')); lastLive = liveK }
      if (s.every(x => x.wk > w + 1 || x.ph !== 'season')) break;
      if (liveK && process.env.TRACE && !global.__traced) { global.__traced = 1; const pg = P[liveK]; await pg.evaluate(() => document.querySelector('#modal .btn.live').click()); for (let i = 0; i < 15; i++) { await sleep(200); log('trace', await pg.evaluate(() => (LIVE ? 'LIVE ' : '') + (LQ ? 'LQ' + LQ.k + '/' + LQ.items.length + ' ' : '') + JSON.stringify(S.online.lv) + ' ' + (document.getElementById('modal').classList.contains('hidden') ? '[hidden]' : document.getElementById('modal').textContent.replace(/\s+/g, ' ').slice(0, 100)) + ' | ' + window.__EV.slice(-3).map(x => x[1].slice(0, 40)).join(' / '))) } }
      if (liveK) {
        if (process.env.DBG) log(liveK, 'modal:', await P[liveK].evaluate(() => { const m = document.getElementById('modal'); return 'card ' + S.card.p.filter(sl => sl.d).length + '/' + S.card.p.length + ' ' + (LIVE ? 'LIVE ' : '') + (LQ ? 'LQ' + LQ.k + '/' + LQ.items.length + ' ' : '') + (m.classList.contains('hidden') ? '[hidden]' : m.textContent.replace(/\s+/g, ' ').slice(0, 140)) }));
        await P[liveK].evaluate(() => {
          if (!LIVE) { const m0 = document.getElementById('modal'); if (!m0.classList.contains('hidden')) { const b = m0.querySelector('.btn.live,button.btn:not(.ghost)'); if (b) b.click(); else closeModal(); return } goLive(); return }
          const m = document.getElementById('modal'); if (m.classList.contains('hidden')) { if (PS) renderPS(); else if (ME) renderME(); return }
          const c = [...m.querySelectorAll('.choice:not([disabled])')]; if (c.length) { c[0].click(); return }
          const bt = [...m.querySelectorAll('button.btn:not([disabled]),button:not([disabled])')].filter(b => b.offsetParent); if (bt.length) bt[0].click()
        }).catch(e => log('click err', String(e).slice(0, 100)));
      }
      await sleep(liveK ? 1500 : 300);
    }
    await sleep(2000);
    for (const k of names) log(k, JSON.stringify(await st(P[k])), 'modals:', await P[k].evaluate(() => window.__M.slice(-3).join(' | ')));
    log('TV feed lag ms', JSON.stringify(await TVp.evaluate(() => { const l = window.__LAG || []; window.__LAG = []; const s = l.slice().sort((a, b) => a - b); return { n: l.length, med: s[s.length >> 1], max: s[s.length - 1], shown: window.__FS || 0, sent: 0 } })));
    log('TV live-sample hits/misses', stats.tvHit, stats.tvMiss);
    log('TV', JSON.stringify(await TVp.evaluate(() => S && { wk: S.week, kind: document.getElementById('app').dataset.tvk, rev: TV.rev, rv: !!TV.reveal })));
  }
};
