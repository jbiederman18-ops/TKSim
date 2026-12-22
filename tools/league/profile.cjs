// DRAFT=manual SCEN=./profile.cjs — the GM up next has a wrestler's profile open when the pick before theirs comes in:
// the profile must switch to its Draft button and they must be told they're on the clock, without closing the sheet.
module.exports = async ({ P, log, sleep }) => {
  const names = Object.keys(P), oc = async () => { for (const k of names) if (await P[k].evaluate(() => onClock() === 'p')) return k };
  let tried = 0;
  for (let r = 0; r < 4; r++) {
    const now = await oc(); const next = await P[now].evaluate(() => { const o = S.draft.order, i = S.draft.pick; return o[(i + 1) % o.length] === 'p' ? null : 'x' }) === null ? now : null;
    // find the phone that will be on the clock after this pick
    let nk = null; for (const k of names) if (k !== now && await P[k].evaluate(() => { const d = S.draft; return d.order[d.pick + 1] === 'p' })) nk = k;
    if (!nk) { await P[now].evaluate(() => autoPick()); await sleep(3000); continue }
    const id = await P[nk].evaluate(() => { const l = Object.values(S.w).filter(w => !w.own && inPool(w) && !w.cw && !w.rookie).sort((a, b) => ovr(a) - ovr(b)); showW(l[0].id); return l[0].id });
    await sleep(500); const before = await P[nk].evaluate(() => /pDraft\(/.test(document.getElementById('modal').innerHTML));
    await P[now].evaluate(() => autoPick()); await sleep(4000);
    const after = await P[nk].evaluate(id => ({ open: !document.getElementById('modal').classList.contains('hidden'), same: window.PF_ID === id, draftBtn: /pDraft\(/.test(document.getElementById('modal').innerHTML), oc: onClock() === 'p', board: S.draft.log.length }), id);
    log(nk, 'profile open while', now, 'picked — Draft button before', before, 'after', JSON.stringify(after));
    tried++; if (!after.open || !after.same) log('!!', nk, 'lost the open profile when the pick came in'); if (after.oc && !after.draftBtn) log('!!', nk, 'is on the clock but the profile has no Draft button'); if (!after.oc) log('!!', nk, 'was not put on the clock');
    await P[nk].evaluate(() => closeModal()); await P[nk].evaluate(() => autoPick()); await sleep(3000);
  }
  if (!tried) log('!!', 'no GM was ever up next with a profile open: nothing was tested');
};
