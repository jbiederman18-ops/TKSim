// DRAFT=manual SCEN=./draft.cjs — a hand-made draft at human pace: between picks every GM browses wrestler profiles
// (a sheet open most of the time, like a real draft room). Measures how long each pick takes to reach the other phones
// and the TV, and whether the GM on the clock finds out.
module.exports = async ({ P, TVp, st, log, sleep, pages, stats }) => {
  const names = Object.keys(P), t0 = Date.now();
  const see = pg => pg.evaluate(() => S && S.phase === 'draft' ? { n: S.draft.log.length, oc: onClock() === 'p', modal: !document.getElementById('modal').classList.contains('hidden') } : { n: 999, done: true });
  for (const k of names) await P[k].evaluate(() => { window.__T = []; const t0 = window.toast; window.toast = toast = function (m) { window.__T.push(String(m).slice(0, 90)); return t0.apply(this, arguments) } });
  const picks = []; // {at, n}
  const seenAt = { TV: {} }; for (const k of names) seenAt[k] = {};
  let stop = false;
  // watcher: when each device first shows pick n
  const watch = (async () => { while (!stop) { for (const k of names) { const s = await see(P[k]).catch(() => null); if (s && !seenAt[k][s.n]) seenAt[k][s.n] = Date.now() }
      const tn = !TVp ? null : await TVp.evaluate(() => S && S.draft ? S.draft.log.length : 999).catch(() => null); if (tn != null && !seenAt.TV[tn]) seenAt.TV[tn] = Date.now(); await sleep(100) } })();
  const humans = names.map(k => (async () => { const pg = P[k]; let waitStart = null;
    while (!stop) { const s = await see(pg); if (s.done) return;
      if (s.oc && !s.modal) { // on the clock and can see it: think, then pick
        await sleep(1500 + Math.random() * 2500);
        const r = await pg.evaluate(() => { if (S.phase !== 'draft' || onClock() !== 'p') return 'notclock'; const n = S.draft.log.length; const c = draftChoice('p'); if (!c) return 'none'; pDraft(c.id); return S.draft.log.length > n ? 'ok' : 'refused' });
        if (r === 'ok') picks.push({ at: Date.now(), by: k }); else log(k, 'pick', r);
      } else if (!s.modal && Math.random() < 0.6) { // browse a profile for a while
        await pg.evaluate(() => { const l = Object.values(S.w).filter(w => !w.own && inPool(w)); const w = l[Math.floor(Math.random() * l.length)]; if (w) showW(w.id) });
        await sleep(2000 + Math.random() * 4000); await pg.evaluate(() => closeModal());
      } else if (s.modal && s.oc) { const ok = await pg.evaluate(() => /pDraft\(/.test(document.getElementById('modal').innerHTML)); stats.ocSheet = stats.ocSheet || { ok: 0, stale: 0 }; stats.ocSheet[ok ? 'ok' : 'stale']++; await pg.evaluate(() => closeModal())
      } else if (s.modal) { await pg.evaluate(() => { const b = document.querySelector('#modal .mp-ok') ? null : document.querySelector('#modal button.btn'); closeModal() }) }
      await sleep(300 + Math.random() * 700) } })());
  const timeout = sleep(+(process.env.DRAFT_MS || 240000)).then(() => 'timeout');
  const r = await Promise.race([Promise.all(humans), timeout]); stop = true; await watch;
  if (r === 'timeout') log('DRAFT TIMED OUT');
  const lag = k => picks.map((p, i) => seenAt[k][i + 1] ? seenAt[k][i + 1] - p.at : null).filter(x => x != null);
  const stat = l => { const s = l.slice().sort((a, b) => a - b); return l.length ? `n${l.length} med ${s[s.length >> 1]} p90 ${s[Math.floor(s.length * .9)]} max ${s[s.length - 1]}` : '-' };
  log('picks made', picks.length, 'in', Math.round((Date.now() - t0) / 1000) + 's');
  for (const k of [...names, ...(TVp ? ['TV'] : [])]) log('pick shows on', k, stat(lag(k)));
  log('on the clock with a profile open: Draft button showing', JSON.stringify(stats.ocSheet));
  for (const k of names) log(k, JSON.stringify(await st(P[k])), 'renders', await P[k].evaluate(() => window.__R), 'clock toasts', await P[k].evaluate(() => window.__T.filter(t => /clock|taken/.test(t)).length));
  if (TVp) log('TV', JSON.stringify(await TVp.evaluate(() => S && [S.phase, S.week, TV.rev])));
};
