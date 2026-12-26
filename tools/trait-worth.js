/* Used by tools/trait-worth.py (after tools/balance-sim.js): before each show airs, one wrestler from every match is rated with only
   their starting trait, then with each trait they could earn on top. T[trait + group] = [matches, stars in the match as booked,
   singles free to change, stars when the match is built for the trait, the same against four opponents drawn at random].
   group: 1 their own style's trait or anyone's, 2 another style's, 3 another style's that softens a clash (trSoft).
   "Built for it" is the best of six opponents, every stipulation on offer and a triple threat, less what it costs (money and
   stamina), compared with the best they could do without the trait. */
window.TW={T:{},err:[]};
TW.before=()=>{try{const show=curShow();if(S.phase!=='season')return;const ppv=!!show.ppv,ms=S.card.p.filter(s=>s&&s.k==='match'&&s.d&&s.d.sides&&validMatch(s.d)),on=new Set(ms.flatMap(s=>s.d.sides.flat()));
 const free=ownList('p').filter(o=>!o.inj&&!on.has(o.id)&&o.fat<=FAT_OK),mix=l=>l.map(o=>[Math.random(),o]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 const u=(m,main)=>uRaw(rateMatch(m,{preview:true,ppv:show.ppv,main}).bd.det),mk=(type,stip,...ids)=>({type,stip,sides:ids.map(x=>[x]),winner:0,title:'',fin:'clean'});
 ms.forEach((sl,i)=>{const m=sl.d,main=i===ms.length-1,w=pick(m.sides.flat().map(id=>S.w[id]).filter(x=>x&&x.own==='p'));if(!w)return;const keep=w.tr;
  const open=m.type==='singles'&&!m.title&&!m.tour&&!m.arc&&!m.ri&&!promiseOf(m),opt=[];
  if(open){const foes=[S.w[m.sides.flat().find(y=>y!==w.id)]].concat(mix(free.filter(o=>o.g===w.g&&o.id!==w.id&&!inTeam(o.id,w.id)&&!recentMeets(w.id,o.id).length)).slice(0,5));
   foes.forEach((o,j)=>{Object.keys(STIPS).forEach(k=>{const d=mk('singles',k,w.id,o.id);if(STIPS[k].fd||k==='bng'||!stipOk(k,'singles',ppv,d)||k!=='std'&&stipPrice(k,'p')>S.money.p/6)return;opt.push([d,k==='std'?0:stipPrice(k,'p')/150+(STIPS[k].f||0)*.012])});
    if(j)opt.push([mk('triple','std',w.id,foes[0].id,o.id),0])})}
  const any=mix(ownList('p').filter(o=>o.g===w.g&&o.id!==w.id)).slice(0,4);
  const rate=tr=>{w.tr=tr;return [u(m,main),opt.length?Math.max(...opt.map(([d,c])=>u(d,main)-c)):0,any.reduce((a,o)=>a+u(mk('singles','std',w.id,o.id),false),0)/(any.length||1)]};
  try{Object.keys(TRAITS).forEach(t=>{const b=[trStart(w)].filter(y=>y!==t);if(!trOkFor(w,t)||trClash(t,b))return;const g=trGroupOf(t),A=rate(b),B=rate(b.concat([t]));
    const r=TW.T[t+(!g||fgWas(w).includes(g)?1:trSoft(w,t)?3:2)]=TW.T[t+(!g||fgWas(w).includes(g)?1:trSoft(w,t)?3:2)]||[0,0,0,0,0];r[0]++;r[1]+=B[0]-A[0];if(opt.length){r[2]++;r[3]+=B[1]-A[1]}r[4]+=B[2]-A[2]})}finally{w.tr=keep}})}catch(e){TW.err.push(String(e.stack||e).slice(0,300))}};
