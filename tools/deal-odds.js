/* tools/deal-odds.py: every offer a player can make, on a real mid-season game. Returns {txt, bad} */
([N]) => {
  const out = [], bad = [], P = s => out.push(s), pc = x => (100 * x).toFixed(0).padStart(4), fail = (k, s) => { if (bad.filter(b => b.startsWith(k)).length < 4) bad.push(k + ': ' + s) };
  const T = w => w.pop >= 80 ? '80+' : w.pop >= 70 ? '70-79' : '55-69', TIERS_ = ['55-69', '70-79', '80+'], base = JSON.stringify(S);
  const keep = {}; for (const k of ['save', 'render', 'openModal', 'closeModal', 'toast', 'news', 'renderDeal']) { keep[k] = window[k]; window[k] = () => {} }
  const WK = l => conLen(l).mid;
  S.money.p = S.money.ai = 1e6; S.crisis = null;
  const pool = () => Object.values(S.w).filter(w => !w.cw && !w.retd && w.pop >= OFFER_POP).sort((a, b) => b.pop - a.pop);
  const ids = pool().map(w => w.id), snap = w => JSON.stringify(w), back = (w, s) => { for (const k in w) delete w[k]; Object.assign(w, JSON.parse(s)) };
  const aiBid0 = window.dealAiBid, list0 = window.ownList;
  /* the 30-wrestler limit would stop most of the test signings */
  window.ownList = b => list0(b).slice(0, 20);

  /* ---- free agents */
  const offer = (w, b, s, l, pk) => ({ bonus: Math.max(1, Math.round(signCost(w) * lenX({ len: l }) * b)), sal: Math.max(1, Math.round(mkt(w) * s)), len: l, perks: pk });
  const want = w => PERK_K.slice().sort((a, b) => dealWants(w)[b] - dealWants(w)[a]);
  P(`FREE AGENTS (your show ${dealShow('p') >= 0 ? '+' : ''}${dealShow('p').toFixed(2)}): how often each offer signs them, nobody else bidding | when the rival bids too`);
  P(`rows: bonus x${DL_BONUS.join(' ')} of the ask; columns: salary x${DL_SAL.join(' ')}`);
  for (const t of TIERS_) {
    const l = ids.map(i => S.w[i]).filter(w => T(w) === t); const sv = l.map(snap); l.forEach(w => { w.own = null; delete w.bye });
    for (const [n, f] of [['no promises', w => []], ['the one they want most', w => want(w).slice(0, 1)], ['the one they want least', w => want(w).slice(3)], ['their top two', w => want(w).slice(0, 2)], ['all four', w => PERK_K]]) {
      P(` pop ${t}, ${n}`);
      for (const b of DL_BONUS) {
        const A = [], B = [];
        for (const s of DL_SAL) { let a = 0, v = 0, nv = 0; for (const w of l) { const o = offer(w, b, s, 'std', f(w)); a += clamp((dealU(w, o, 'p') - DEAL_OK + DEAL_LUCK) / (2 * DEAL_LUCK), 0, 1); const x = dealVs(w, o); if (x != null) { v += x; nv++ } } A.push(pc(a / l.length)); B.push(pc(v / Math.max(1, nv))) }
        P(`   ${A.join('')}  |${B.join('')}`)
      }
    }
    l.forEach((w, i) => back(w, sv[i]))
  }
  /* what the sheet says against what the real send button does */
  const words = {}, vs = {};
  for (let i = 0; i < N; i++) {
    const w = S.w[ids[RI(0, ids.length - 1)]], sv = snap(w); w.own = null; delete w.bye; delete w.snub;
    const o = offer(w, DL_BONUS[RI(0, 3)], DL_SAL[RI(0, 3)], ['short', 'std', 'long'][RI(0, 2)], PERK_K.filter(() => Math.random() < .35)), wd = dealWord(dealU(w, o, 'p'))[1], pv = dealVs(w, o);
    window.dealAiBid = () => null; const s1 = snap(w); dealSolo(w, o); const a = w.own === 'p'; back(w, s1); (words[wd] = words[wd] || [0, 0])[0]++; words[wd][1] += a;
    if (pv != null) { const vw = vsWord(pv)[1]; window.dealAiBid = x => dealAiOffer(x, Math.random); S.money.ai = 1e6; dealSolo(w, o); const y = vs[vw] = vs[vw] || [0, 0]; y[0]++; y[1] += w.own === 'p' }
    window.dealAiBid = aiBid0; back(w, sv); S.money.p = 1e6
  }
  P('\nWHAT THE OFFER SHEET SAYS, and how often they really sign');
  const BAND = { "They'll sign": [1, 1], "They'll turn it down": [0, 0], 'Could go either way': [.25, .75] }, VB = { "You'd likely win": [.65, 1], 'Could go either way': [.35, .65], "You'd likely lose": [.1, .35], 'A long shot': [0, .1] };
  for (const [nm, W, B] of [['nobody else bids', words, BAND], ['the rival bids too', vs, VB]]) for (const k in W) { const [n, y] = W[k]; P(`  ${nm}: "${k}" ${pc(y / n)}% of ${n}`); const e = 1.5 / Math.sqrt(n); if (!B[k] || y / n < B[k][0] - e * (B[k][0] < 1) || y / n > B[k][1] + e * (B[k][1] > 0)) fail('WORDS', `"${k}" (${nm}) signs ${pc(y / n)}%`) }

  /* ---- re-signing */
  const set = (w, mor, con, trust) => { w.own = 'p'; w.mor = mor; w.con = con; w.trust = trust; w.sal = Math.round(mkt(w) * .95); delete w.neg; delete w.deal };
  /* the money a deal costs over its weeks, at the standard length */
  const cost = o => o.bonus + WK('std') * o.sal;
  const mk = (a, b, s, pk) => ({ bonus: Math.round(a.bonus * b), sal: Math.round(a.sal * s), perks: pk });
  const read = (w, o, a, r) => { const all = o.bonus >= a.bonus && o.sal >= a.sal && a.perks.every(k => o.perks.includes(k)), g = negU(w, o, a) - (1 - negLeft(w)), i = negRisk(w, o, a); return { s: all || g >= 0, c: !all && g < 0 && g >= -.3 && r < 3, i } };
  /* the cheapest a deal gets on average, playing r rounds as well as anyone could with every demand agreed; a walkout is paid at their price */
  const best = (w, a, r, plain) => { let m = cost(a); for (const b of NG_BONUS.slice(0, 3)) for (const s of NG_SAL.slice(0, 3)) { const o = mk(a, b, s, a.perks), e = read(w, o, a, r); if (!e.s && !e.c) continue; let v;
    if (e.s) v = cost(o); else { const q = w.neg, c = negCounter(w, o, a); w.neg = { r: r + 1, rm: c.rm }; v = best(w, c.nx, r + 1, plain); w.neg = q } v = (1 - e.i) * v + e.i * plain; if (v < m) m = v } return m };
  P(`\nRE-SIGNING, 3 weeks left: chance each offer signs them on the spot. Left: every demand agreed (rows bonus x${NG_BONUS.slice(0, 3).join(' ')}, columns salary x${NG_SAL.slice(0, 3).join(' ')}), then insults.`);
  P(`Right: every demand refused (all five of each: bonus x${NG_BONUS.join(' ')}, salary x${NG_SAL.join(' ')})`);
  for (const t of TIERS_) for (const mor of [35, 50, 65, 80, 95]) {
    const l = ids.map(i => S.w[i]).filter(w => T(w) === t), n = l.length, g = NG_BONUS.map(() => NG_SAL.map(() => [0, 0, 0])); let nd = 0, dem = 0, h1 = 0, h3 = 0, pl = 0, tb = 0, up = 0;
    for (const w of l) {
      const sv = snap(w); set(w, mor, 3, 0); const a = dealAsk(w), c0 = cost(a); if (a.perks.length) nd++; dem += a.perks.length;
      NG_BONUS.forEach((b, i) => NG_SAL.forEach((s, j) => { const e = read(w, mk(a, b, s, a.perks), a, 1); g[i][j][0] += e.s ? 1 - e.i : 0; g[i][j][1] += e.i; if (a.perks.length) { const f = read(w, mk(a, b, s, []), a, 1); g[i][j][2] += f.s ? 1 - f.i : 0 } }));
      /* after a walkout: their price, 6 morale down, promises not included */
      w.mor -= 6; w.neg = { no: AW() + 2 }; const plain = 4 * askSal(w) + WK('std') * askSal(w); w.mor += 6; delete w.neg;
      h1 += best(w, a, 3, plain) / c0; h3 += best(w, a, 1, plain) / c0;
      /* refusing it all at the table against walking out for it */
      if (a.perks.length) { let m = 1e9; for (const b of NG_BONUS) for (const s of NG_SAL) { const o = mk(a, b, s, []), e = read(w, o, a, 1); if (e.s && !e.i) m = Math.min(m, cost(o)) } if (m < 1e9) { tb += m / c0; pl += plain / c0; up++; if (plain < m * .97) fail('WALK', `${w.name} (morale ${mor}) is cheaper after a walkout: ${pc(plain / c0)}% of their ask against ${pc(m / c0)}% at the table`) } }
      back(w, sv)
    }
    P(` pop ${t}, morale ${mor}: ${(dem / n).toFixed(1)} demands · cheapest deal ${pc(h1 / n)}% of their ask, haggling over three rounds ${pc(h3 / n)}%${up ? ` · without promises: table ${pc(tb / up)}%, after a walkout ${pc(pl / up)}%` : ''}`);
    NG_BONUS.forEach((b, i) => P(`   ${i < 3 ? [0, 1].map(q => g[i].slice(0, 3).map(x => pc(x[q] / n)).join('')).join(' |') : ' '.repeat(26)}  ||${g[i].map(x => pc(x[2] / Math.max(1, nd))).join('')}`));
    if (h1 / n - h3 / n > .08) fail('HAGGLE', `pop ${t}, morale ${mor}: lowballing for three rounds takes ${pc(h1 / n - h3 / n)}% more off`)
  }
  /* the read of the room against the real send button */
  let sent = 0; const say = {};
  for (let i = 0; i < N; i++) {
    const w = S.w[ids[RI(0, ids.length - 1)]], sv = snap(w); set(w, RI(20, 98), RI(1, 9), Math.random() < .2 ? 1 : 0);
    for (let r = 1; r <= 3; r++) {
      DL = null; dealNegotiate(w.id); if (!DL) break; DL.len = ['short', 'std', 'long'][RI(0, 2)]; DL.perks = new Set(DL.ask.perks.filter(() => Math.random() < .6)); const mx = negRefused() ? 4 : NG_TOP; DL.bi = RI(0, mx); DL.si = RI(0, mx);
      const o = dlOffer(), a = negAsk(), wd = negWord(w, o, a)[1], rk = negRisk(w, o, a), con = w.con, m0 = S.money.p; negSend(); sent++;
      const got = w.con > con ? 'sign' : w.neg && w.neg.no ? 'walk' : 'counter', exp = /^They'll sign/.test(wd) ? 'sign' : /counter/.test(wd) ? 'counter' : 'walk';
      const y = say[wd] = say[wd] || { n: 0 }; y.n++; y[got] = (y[got] || 0) + 1; if (got !== exp && !(got === 'walk' && rk)) fail('ROOM', `"${wd}" ended in: ${got}`);
      if (got !== 'counter') break; const k = w.neg.ask; const dl = x => x.bonus + WK(o.len) * x.sal; if (dl(Object.assign({}, k, { bonus: k.bonus * lenX(o) })) > 1.35 * Math.max(dl(a), dl(o))) fail('COUNTER', `${w.name} countered far over their ask`)
    }
    DL = null; back(w, sv); S.money.p = 1e6
  }
  P(`\nTHE READ OF THE ROOM, ${sent} real offers`); for (const k in say) { const y = say[k]; P(`  "${k}" ${y.n}: ${['sign', 'counter', 'walk'].map(g => `${g} ${pc((y[g] || 0) / y.n)}%`).join(' ')}`) }

  /* ---- offering more never hurts, and a dollar buys about the same whichever way it's paid */
  for (const id of ids) {
    const w = S.w[id], sv = snap(w); w.own = null; const u = (b, s, m) => dealU(w, offer(w, b, s, 'std', PERK_K.filter((k, i) => m >> i & 1)), 'p');
    for (let m = 0; m < 16; m++) DL_BONUS.forEach((b, i) => DL_SAL.forEach((s, j) => { const x = u(b, s, m); if (i && x <= u(DL_BONUS[i - 1], s, m) || j && x <= u(b, DL_SAL[j - 1], m)) fail('MORE', `${w.name}: more money, worse offer`); PERK_K.forEach((k, q) => { if (!(m >> q & 1) && u(b, s, m | 1 << q) <= x) fail('MORE', `${w.name}: ${k} makes the offer worse`) }) }));
    back(w, sv)
  }
  P('\nWHAT A DOLLAR BUYS: the bonus against the salary, by length (1 = the same; cash up front should be worth a bit more)');
  for (const k of Object.keys(CON_LENS)) { const x = CON_LENS[k].x, f = (wb, wks) => (wb / (wks * x)) / ((1 - wb) / WK(k)), a = f(DL_WB, FA_BONUS), b = f(NG_WB, 4); P(`  ${k}: free agent x${a.toFixed(1)}, re-signing x${b.toFixed(1)}`); if (Math.min(a, b) < .8 || Math.max(a, b) > 2) fail('DOLLAR', `${k}: a dollar of bonus is worth x${a.toFixed(1)} / x${b.toFixed(1)} a dollar of salary`) }
  Object.assign(window, keep); window.ownList = list0; S = JSON.parse(base);
  return { txt: out.join('\n'), bad }
}
