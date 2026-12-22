// A edits its card (own-only, so it waits), then reloads before it's sent: the edit must still reach the league.
module.exports = async ({ P, st, log, sleep, pages, stats }) => {
  const { A, B } = P;
  const settle = async pg => { for (let i = 0; i < 30; i++) { const open = await pg.evaluate(() => { const m = document.getElementById('modal'); if (m.classList.contains('hidden')) return false;
      const c = [...m.querySelectorAll('.choice:not([disabled])')]; if (c.length) { c[0].click(); return true }
      const bt = [...m.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent && !/ghost/.test(b.className) && !/inboxStepOut/.test(b.getAttribute('onclick') || '')); /* answer the visitor: "Step out" leaves them at the door */ if (bt.length) { bt[0].click(); return true }
      closeModal(); return true }); if (!open) return; await sleep(300) } };
  await settle(A); await A.evaluate(() => go('book')); await settle(A); await sleep(3000);
  const card = await A.evaluate(() => { suggestFill(); return { own: mpOwnOnly(), pending: !!mpT, card: JSON.stringify(S.card.p.map(s => s.d && s.d.sides)) } });
  log('A edit', card.own, card.pending);
  // B saves something shared meanwhile (sign nothing; just an own edit + an overlay test)
  await B.evaluate(() => { suggestFill() }); await sleep(800);
  await A.evaluate(() => location.reload());
  await A.waitForFunction(() => typeof render === 'function' && window.TKO && TKO.ready && S); await sleep(6000);
  const srv = await B.evaluate(() => TKO.fetch(LMP.code)).then(d => JSON.parse(d.state));
  const seatA = 's0';
  const gotA = JSON.stringify((srv.card[seatA] || []).map(s => s.d && s.d.sides)) === card.card, keptB = !!(srv.card.s1 || []).some(s => s.d);
  log('server has A card', gotA, 'B card kept', keptB);
  if (!card.pending) log('!!', "A's edit was not waiting when it reloaded: nothing was tested"); if (!gotA) log('!!', "A's edit was lost in the reload"); if (!keptB) log('!!', "B's card was lost");
};
