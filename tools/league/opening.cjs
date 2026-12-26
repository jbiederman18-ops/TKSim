// TUTON=1 DRAFT=manual SCEN=./opening.cjs — first-time GMs on every device (add ALERTS=1 for the turn-alerts prompt a real
// browser shows after joining, DESK=1 for desktops). Each GM must get the draft-day opening
// (X Redditino, or Fax Hotlineo in All Stars) played to the end by tapping, then THE COACH, then the draft tour; once the
// draft is done, week 1's tour. The turn-alerts prompt must wait until the opening and the tour are over.
module.exports = async ({ P, log, sleep, st }) => {
  const names = Object.keys(P);
  const look = pg => pg.evaluate(() => { const m = document.getElementById('modal'), open = !m.classList.contains('hidden');
    return { champs: champsUp(), ph: S.phase, wk: S.week, tab, xr: !!XR_INTRO && (XR_INTRO.kind || 'xr'), tut: TUT ? TUT.track + ':' + TUT.i : null, offer: !!TUT_OFFER,
      modal: open ? m.innerText.replace(/\s+/g, ' ').slice(0, 60) : null, alerts: open && /Get a ping on your turn/i.test(m.innerText), over: !!(XR_INTRO || TUT) } });
  const seen = {}; names.forEach(k => seen[k] = { xr: 0, coach: 0, tour: 0, week: 0, alerts: 0, early: 0 });
  const step = async (k, L) => {
    const S_ = seen[k];
    if (L.alerts) { S_.alerts++; if (L.over) S_.early++; await P[k].evaluate(() => closeModal()); return }
    if (L.champs) { if (L.modal || L.tut) S_.early++; await P[k].evaluate(() => { champFill(); champDone() }); return }   // name the first champions; nothing may cover that screen
    if (L.xr === 'xr') { S_.xr = 1; await P[k].evaluate(() => document.querySelectorAll('#xriLow button.choice').length > 1 ? xrChoose(1) : xrIntroTap()); return }   // tap through it like a player, and answer Tutorials on
    if (L.xr === 'coach') { S_.coach = 1; await P[k].evaluate(() => xrIntroTap()); return }
    if (L.tut && L.tut.startsWith('draft')) { S_.tour = 1; await P[k].evaluate(() => tutNext()); return }
    if (L.tut && L.tut.startsWith('season')) { S_.week = 1; await P[k].evaluate(() => tutNext()); return }
    if (L.tut && L.tut.startsWith('tip')) { await P[k].evaluate(() => tutNext()); return }
  };
  for (let t = 0; t < 120; t++) {
    await sleep(400);
    for (const k of names) { const L = await look(P[k]); if (process.env.V) log(k, JSON.stringify(L)); await step(k, L) }
    if (names.every(k => seen[k].xr && seen[k].coach && seen[k].tour) && names.every(k => !seen[k].tour || true)) {
      const idle = await Promise.all(names.map(k => P[k].evaluate(() => !XR_INTRO && !TUT)));
      if (idle.every(Boolean)) break }
  }
  for (const k of names) seen[k].who = await P[k].evaluate(() => (window.__M.find(t => /Wake up, boss/i.test(t)) || '').match(/X Redditino|Fax Hotlineo/i) + '');
  for (const k of names) log(k, 'opening', seen[k].who, seen[k].xr ? '✓' : '✗', 'coach', seen[k].coach ? '✓' : '✗', 'draft tour', seen[k].tour ? '✓' : '✗');
  // the draft: everyone on auto-draft, then week 1
  await Promise.all(names.map(k => P[k].evaluate(() => { if (S.phase === 'draft' && !(S.online.auto && S.online.auto.p)) simDraft() })));
  for (let t = 0; t < 120; t++) {
    await sleep(500);
    for (const k of names) { const L = await look(P[k]); if (process.env.V && L.ph !== 'draft') log(k, JSON.stringify(L)); if (L.ph === 'season') await step(k, L) }
    if (names.every(k => seen[k].week)) { await sleep(1500); for (const k of names) await step(k, await look(P[k])); break }
  }
  // nothing may cut into the opening: it opens once per GM (a sheet over it would make it start again)
  for (const k of names) { const M = await P[k].evaluate(() => window.__M); seen[k].xrOpens = M.filter(t => /Wake up, boss/i.test(t)).length; seen[k].coachOpens = M.filter(t => /Rookie orientation Day one/i.test(t)).length }
  for (const k of names) log(k, 'week 1 tour', seen[k].week ? '✓' : '✗', 'alerts prompt', seen[k].alerts, seen[k].early ? `(${seen[k].early} over the opening or tour ✗)` : '', 'opening shown', seen[k].xrOpens, 'coach shown', seen[k].coachOpens);
  const ok = names.every(k => seen[k].xr && seen[k].coach && seen[k].tour && seen[k].week && !seen[k].early && seen[k].xrOpens === 1 && seen[k].coachOpens === 1);
  if (ok) log('Every GM got the opening and the tours ✓'); else log('!!', 'some GM missed the opening or a tour');
};
