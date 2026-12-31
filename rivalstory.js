/* ===================== THE RIVAL'S ARCS AND PROMISES (v492) =====================
   The offline rival earns fans the way you do. It runs arcs on your arc rules (pays the arc price, needs build segments before a
   deadline, gets the same build-step and payoff star bonus, casual hook and fan reward by build quality, and its wrestlers lose
   morale when one fails), and it makes promises it has to keep on the next PPV (the same fans for keeping or breaking one).
   No storylines or screens of its own: its arcs are the programs it books (index.html aiProgs). Never used in online leagues. */
(function(){
/* arcs: slots · rest: weeks a slot waits after an arc ends · prom: standing PPV-spot promises · goal/chant: how often its
   booking goes after the week's goal and the crowd's chant */
/* pay (Hard): books each arc's payoff as soon as it's built and never leaves a promised wrestler off the PPV ·
   mand (Normal and Hard): works toward its own network mandate the way you do, from the week it gets one (the results say
   when it delivers) ·
   bank: starts an arc on your rule (its price in the bank) without keeping its usual cushion on top (off on every level: a
   rival that spends its cushion ends up in the red) ·
   pitch (Hard): its wrestlers pitch ideas too (rvPitch below) */
const RV={easy:{arcs:1,rest:8,prom:1,goal:.15,chant:.15,pay:0,mand:0,bank:0,pitch:0},normal:{arcs:2,rest:8,prom:1,goal:.5,chant:.5,pay:0,mand:1,bank:0,pitch:0},hard:{arcs:2,rest:0,prom:2,goal:.9,chant:.9,pay:1,mand:1,bank:0,pitch:1}};
const RV_NEED=3;
/* on Easy and Normal the rival eases in during your first year: nothing extra until your first PPV is behind you (week 5 in a
   new year), one story until the second is (week 9), then the full rival. A save still on the 40-week classic year
   keeps weeks 7 and 15. window.RV_RAMP overrides it (balance sweeps) */
const RAMP=()=>window.RV_RAMP||(typeof SEASON_MID==='number'?[calFirst()+1,Object.keys(PPVS).map(Number).sort((a,b)=>a-b)[1]+1]:[7,15]);
const rvDiff=()=>RV[S.diff]?S.diff:'normal';
const cfg=()=>{if(!S||(typeof ON==='function'&&ON()))return null;const c=RV[rvDiff()],R=RAMP();if(rvDiff()==='hard'||AW()>=R[1])return c;return AW()<R[0]?{...c,arcs:0,prom:0,goal:0,chant:0}:{...c,arcs:1}};
window.rvRamp=T=>{const R=RAMP();return rvDiff()==='hard'||AW()>=R[1]?T:{...T,n:AW()<R[0]?0:Math.min(T.n,1)}};
/* 0: still easing in (nothing extra yet) · 1: half way · 2: the full rival */
window.rvEase=()=>{const R=RAMP();return rvDiff()==='hard'||AW()>=R[1]?2:AW()<R[0]?0:1};
window.RV=RV;
const {aPopF,aRiseF,aEase,aRQ,ARC_WEEKS,ARC_SLACK,ARC_PAY0,ARC_PAYQ,ARC_PAYMAX,ARC_PAY_PPV,ARC_BUILD,ARC_STORYP,ARC_STORYH,ARC_GREAT,ARC_FBQ0,ARC_FBQLO,ARC_FANS,ARC_RISEF,ARC_RISEPOP,ARC_FAIL}=window.ARC_RULES;
const ended=()=>{S.rvEnds=(S.rvEnds||[]).concat([AW()]).slice(-6)};
const note=t=>{S.rvNotes=(S.rvNotes||[]).concat([t]);news(t)};
const aired=()=>!!window.__rvAir;
/* an arc's state lives on the program: st = build segment ratings */
const live=()=>cfg()&&cfg().arcs?(S.aiProg||[]).filter(p=>p.arc&&!p.paid):[];
const built=p=>p.st.length>=RV_NEED;
const has=(ids,p)=>ids.includes(p.a)||ids.includes(p.b);
const both=(ids,p)=>ids.includes(p.a)&&ids.includes(p.b);
const lead=p=>S.w[p.a].pop<=S.w[p.b].pop?S.w[p.a]:S.w[p.b];
/* start: pay the same price you would for building that wrestler */
window.rvArcStart=function(p){const c=cfg();if(!c||!c.arcs||p.arc||S.phase!=='season')return;const cooling=(S.rvEnds||[]).filter(w=>AW()-w<c.rest).length;if(live().length+cooling+heldReady().length>=c.arcs||(S.rvHeld||[]).some(h=>h.a===p.a||h.b===p.a||h.a===p.b||h.b===p.b))return;const w=lead(p);
 const cost=Math.max(5,Math.round(pCost()*3*aPopF(w.pop)/5)*5);if((S.money.ai||0)-cost<(c.bank?0:typeof bgReserve==='function'?bgReserve('ai'):0))return;S.money.ai-=cost;p.cost=cost;p.arc=1;p.st=[];p.s0=AW();p.end=AW()+Math.max(RV_NEED+ARC_SLACK,ARC_WEEKS+1)};
const payOk=p=>AW()>(p.ready||0);
/* v792: an arc whose payoff the rival books as soon as it can (Hard) */
window.rvPayReady=p=>{const c=cfg();return !!(c&&c.pay&&p&&p.arc&&!p.paid&&p.st&&built(p)&&payOk(p))};
/* v507: like you, the rival holds a story when one of its two is unavailable (it always chooses to). It frees the slot,
   keeps the build, and comes back to the next open slot with the weeks it had left (at least one a stop plus the payoff).
   Lose one of them for good and the unfinished share of the price comes back. */
const out=id=>{const w=S.w[id];return !!(w&&w.inj>0&&!(w.angle!=null&&AW()<w.angle+2))};
const gone=p=>[p.a,p.b].some(i=>!S.w[i]||S.w[i].own!=='ai'||S.w[i].retd);
function heldReady(){return (S.rvHeld||[]).filter(p=>!gone(p)&&!out(p.a)&&!out(p.b))}
const share=p=>Math.max(0,Math.round((p.cost||0)*(RV_NEED-Math.min(p.st.length,RV_NEED)+1)/(RV_NEED+1)));
window.rvHoldWeek=function(){const c=cfg();if(!c||!c.arcs||S.phase!=='season')return;S.rvHeld=S.rvHeld||[];
 const all=(S.aiProg||[]).filter(p=>p.arc&&!p.paid);
 for(const p of all.filter(p=>gone(p)||out(p.a)||out(p.b))){S.aiProg=S.aiProg.filter(x=>x!==p);if(gone(p))S.money.ai+=share(p);else{p.left=Math.max(p.end-AW()+1,RV_NEED-Math.min(p.st.length,RV_NEED)+1);S.rvHeld.push(p)}}
 S.rvHeld=S.rvHeld.filter(p=>{if(!gone(p))return true;S.money.ai+=share(p);return false});
 for(const p of heldReady()){if(live().length>=c.arcs)break;S.rvHeld=S.rvHeld.filter(x=>x!==p);p.end=AW()+p.left-1;p.w=AW();delete p.left;
  S.aiProg=[p].concat((S.aiProg||[]).filter(x=>![x.a,x.b].some(i=>i===p.a||i===p.b)))}};
/* the same star bonus yours get: a little for each build step, a bigger one on the payoff */
function bonus(kind,ids,ppv){let b=0;for(const p of live()){if(built(p)){if(kind==='match'&&both(ids,p)&&payOk(p)){const q=avg(p.st);let x=ARC_PAY0+clamp((q-3)*ARC_PAYQ,0,ARC_PAYMAX);if(ppv)x*=ARC_PAY_PPV;return {st:Math.round(x*100)/100,pay:p}}}else if(p.st.length&&has(ids,p))b=Math.max(b,ARC_BUILD*p.st.length)}return {st:b,pay:null}}
const HEAT=new WeakMap();
function pre(obj,kind,ids){if(!aired()||!ids.length||!ids.every(i=>S.w[i]&&S.w[i].own==='ai'))return null;const r=bonus(kind,ids,!!curShow().ppv);const n=r.pay?ARC_STORYP:Math.max(0,...live().filter(p=>p.st.length&&has(ids,p)).map(p=>ARC_STORYH[Math.min(p.st.length,ARC_STORYH.length)-1]));if(n)HEAT.set(obj,n);return r.st?{st:r.st,pay:[]}:null}
hookStep('arcMatchPre','rivalstory.js',{around(mp,...args){let [m,mctx]=args;const ids=m.sides.flat();return pre(m,'match',ids)||(mp?mp.apply(this,args):null)}});
hookStep('arcPromoPre','rivalstory.js',{around(pp,...args){let [q]=args;const ids=[q.a,q.b].filter(Boolean);return pre(q,'promo',ids)||(pp?pp.apply(this,args):null)}});
/* a running arc is a story the casuals follow */
hookStep('fbSeg','rivalstory.js',{after(ctx,r,m){const h=HEAT.get(m);if(h&&r)r.h=Math.max(r.h||0,h);return r}});
const fanF=()=>typeof fanGrowF==='function'?fanGrowF(S.fans.ai):1;
/* after the rival's show: move its arcs on, pay them off, and settle its promises */
function settle(segs,ppv){const c=cfg();if(!c)return;
 for(const p of live()){const A=lead(p);let paid=false;
  if(built(p)&&payOk(p)){const s=segs.find(s=>s.k==='match'&&both(s.ids,p));if(s){const q=avg(p.st.concat([s.st]));const great=q>=ARC_GREAT-aEase(A);const RQ=aRQ(q,A);const rf=aRiseF(A);
     /* v648: the same quality scale as yours (build and payoff) */const f=Math.round(ARC_FANS*RQ*(1+ARC_RISEF*rf)*fanF()/100)*100;fbHit('ai',[S.w[p.a],S.w[p.b]],f);if(rf>0)popFull(()=>popx(A,ARC_RISEPOP*rf*RQ));mor(A,Math.round(8*RQ));p.paid=1;paid=true;ended();
     note(`📖 ${S.rival}: ${S.w[p.a].name} and ${S.w[p.b].name}'s story paid off${great?' in a big way':''} (+${fmtFans(f)} fans).`)}}
  if(paid)continue;
  if(!built(p)){const s=segs.filter(s=>both(s.ids,p));if(s.length){p.st.push(Math.max(...s.map(x=>x.st)));if(built(p)){p.ready=AW();p.end=Math.max(p.end,AW()+ARC_SLACK+4)}}}
  if(AW()>=p.end){mor(S.w[p.a],-ARC_FAIL);mor(S.w[p.b],-4);p.arc=0;p.paid=1;ended();note(`📖 ${S.rival} let ${S.w[p.a].name} and ${S.w[p.b].name}'s story fall apart.`)}}
 if(ppv){for(const pr of (S.rvProm||[]).filter(x=>x.due<=AW())){const w=S.w[pr.id];if(!w||w.own!=='ai'||w.inj)continue;
   if(segs.some(s=>s.k==='match'&&s.ids.includes(pr.id))){const f=Math.round(DELIVER_FANS*fanF()/100)*100;fbHit('ai',[w],f);mor(w,4);note(`📖 ${S.rival} kept its promise: ${w.name} got the PPV spot (+${fmtFans(f)} fans).`)}
   else{mor(w,-6);note(`💔 ${S.rival} broke its promise of a PPV spot to ${w.name}.`)}}
  S.rvProm=(S.rvProm||[]).filter(x=>x.due>AW())}}
/* between PPVs it promises PPV spots to wrestlers who've been short of the spotlight */
window.rvPromise=function(){const c=cfg();if(!c||!c.prom||S.phase!=='season')return;S.rvProm=(S.rvProm||[]).filter(x=>x.due>=AW()&&S.w[x.id]&&S.w[x.id].own==='ai');if(S.rvProm.length>=c.prom)return;const np=nextPPV();if(!np||np.in<1)return;
 const taken=new Set(S.rvProm.map(x=>x.id).concat((S.aiProg||[]).flatMap(p=>[p.a,p.b])));
 const l=Object.values(S.w).filter(w=>w.own==='ai'&&!w.inj&&!taken.has(w.id)&&w.pop>=60&&w.pop<85).sort((a,b)=>a.mor-b.mor||b.pop-a.pop);if(l.length)S.rvProm.push({id:l[0].id,due:AW()+np.in})};
/* ---- weekly goals and crowd chants: the same ones you get, same rewards. The rival's booking goes after them by changing
   one ordinary match on its card (never a title, program, tournament, promised or stipulation match). ---- */
window.rvGoals=b=>{const c=cfg();return !!(c&&b==='ai'&&(c.goal||c.chant))};
const tried=(o,p)=>{if(o.try==null)o.try=Math.random()<p;return o.try};
/* a PPV match it planned (rivalplan.js) is never changed */
const kept=m=>!!PPVS[S.week]&&typeof rvPlanned==='function'&&m.sides.length===2&&rvPlanned(m.sides[0][0],m.sides[1][0]);
function plain(card){const prog=new Set((S.aiProg||[]).flatMap(p=>[p.a,p.b]).concat((S.rvProm||[]).map(x=>x.id)));
 return card.filter(sl=>sl&&sl.k==='match'&&sl.d&&sl.d.type==='singles'&&!sl.d.title&&!sl.d.tour&&!sl.d.ri&&(!sl.d.stip||sl.d.stip==='std')&&!sl.d.sides.flat().some(i=>prog.has(i))&&!kept(sl.d))
  .sort((a,b)=>sum(a)-sum(b))}
const sum=sl=>sl.d.sides.flat().reduce((x,i)=>x+S.w[i].pop,0);
const onCard=card=>new Set(card.flatMap(sl=>!sl||!sl.d?[]:sl.k==='match'?sl.d.sides.flat():[sl.d.a,sl.d.b]).filter(Boolean));
const fit=card=>{const u=onCard(card);return Object.values(S.w).filter(w=>w.own==='ai'&&!w.inj&&w.fat<FAT_RISK&&!u.has(w.id)).sort((a,b)=>b.pop-a.pop)};
const redo=(m,sides,type)=>{m._rv=1;m.sides=sides;m.type=type||'singles';m.winner=S.w[sides[0][0]].pop+R(0,22)>=S.w[sides[1][0]].pop+R(0,22)?0:1;m.fin='clean';delete m.pin};
function chase(card,show){const c=cfg();if(!c)return;weekTick();
 const ch=S.chant&&S.chant.ai;if(ch&&ch.w===AW()&&c.chant&&tried(ch,c.chant)&&!onCard(card).has(ch.id)){const w=S.w[ch.id];if(w&&w.own==='ai'&&!w.inj&&w.fat<FAT_RISK)
   for(const sl of plain(card)){const ids=sl.d.sides.flat();const out=ids.filter(i=>S.w[i].g===w.g).sort((a,b)=>S.w[a].pop-S.w[b].pop)[0];if(out){redo(sl.d,[[w.id],[ids.find(i=>i!==out)]]);ch.mine=1;break}}}
 const g=S.goal&&S.goal.ai;if(!g||g.w!==AW()||!c.goal||!tried(g,c.goal))return;
 const ms=card.filter(sl=>sl&&sl.k==='match'&&sl.d);const free=plain(card).filter(sl=>!ch||!sl.d.sides.flat().includes(ch.id));const sl=free[0];if(!sl)return;const m=sl.d,l=fit(card);
 if(g.k==='women'&&!ms.some(s=>s.d.sides.flat().every(i=>S.w[i].g==='F'))){const f=l.filter(w=>w.g==='F').slice(0,2);if(f.length===2)redo(m,[[f[0].id],[f[1].id]])}
 else if(g.k==='tag'&&!ms.some(s=>s.d.sides[0].length>1)){const [a,b]=m.sides.flat();const mate=i=>{const x=l.find(w=>w.g===S.w[i].g&&w.id!==a&&w.id!==b&&!used.has(w.id));if(x)used.add(x.id);return x};const used=new Set();const x=mate(a),y=mate(b);if(x&&y)redo(m,[[a,x.id],[b,y.id]],'tag')}
 else if(g.k==='rookie'&&!ms.some(s=>s.d.sides.flat().some(i=>S.w[i].rookie))){const r=l.find(w=>w.rookie);if(r){const keep=m.sides.flat().find(i=>S.w[i].g===r.g)||m.sides[0][0];redo(m,[[r.id],[keep]])}}
 else if(g.k==='title'&&!ms.some(s=>s.d.title)){const u=onCard(card);for(const t of Object.values(S.titles)){const h=t.holders[0];if(t.kind!=='singles'||!h||!S.w[h]||S.w[h].own!=='ai'||S.w[h].inj||u.has(h))continue;const o=l.find(w=>w.g===t.g&&w.id!==h&&!titlesOf(w.id).some(x=>x.kind==='singles'));if(o){redo(m,[[h],[o.id]]);m.title=t.id;break}}}
 else if(g.k==='stip'&&!ms.some(s=>s.d.stip&&s.d.stip!=='std')){const k=['nodq','street','ladder','sub','tables'].find(k=>stipOk(k,m.type,!!show.ppv)&&stipPrice(k,'ai')*2<=(S.money.ai||0)&&(typeof bgLeft!=='function'||stipPrice(k,'ai')<=bgLeft('ai',card,{noProd:true})));if(k)m.stip=k}}
hookStep('autoBook','rivalstory.js',{after(ctx,card,brand,show){if(brand==='ai'&&show&&S.phase==='season'){try{chase(card,show)}catch(e){console.warn('rival goals',e)}}return card}});
/* v792: on Hard the rival keeps every PPV promise (the promised wrestler takes a spot in an ordinary match) and works toward
   its network mandate from the week it's handed out until it's delivered, by changing ordinary matches and promos on its card */
const free=card=>plain(card).filter(sl=>!sl.d._rv);
/* the mandate can also take a slot the week's goal or the chant changed (never a kept promise, _pr) */
/* and, last, a singles match of a program that isn't an arc (the program loses a week; never an arc, a title or a promise) */
const loose=card=>{const arc=new Set(live().flatMap(p=>[p.a,p.b])),pr=new Set((S.rvProm||[]).map(x=>x.id)),pl=new Set(plain(card));
 return card.filter(sl=>sl&&sl.k==='match'&&!sl.opt&&sl.d&&!pl.has(sl)&&sl.d.type==='singles'&&!sl.d.title&&!sl.d.tour&&!sl.d.ri&&(!sl.d.stip||sl.d.stip==='std')&&!sl.d._pr&&!kept(sl.d)&&!sl.d.sides.flat().some(i=>arc.has(i)||pr.has(i)))};
const spare=card=>free(card).concat(plain(card).filter(sl=>sl.d._rv&&!sl.d._pr),loose(card));
function keep(card,show){const c=cfg();if(!c||!c.pay||!show.ppv)return;const u=onCard(card);
 for(const pr of (S.rvProm||[]).filter(x=>x.due<=AW()&&!u.has(x.id))){const w=S.w[pr.id];if(!w||w.own!=='ai'||w.inj)continue;
  for(const sl of free(card)){const ids=sl.d.sides.flat();const out=ids.filter(i=>S.w[i].g===w.g&&!(S.rvProm||[]).some(x=>x.id===i)).sort((a,b)=>S.w[a].pop-S.w[b].pop)[0];if(out){redo(sl.d,[[w.id],[ids.find(i=>i!==out)]]);sl.d._pr=1;u.add(w.id);break}}}}
function mandChase(card,show){const c=cfg();const md=S.mand&&S.mand.ai;if(!c||!c.mand||!md||md.done||md.due<S.week)return;
 /* worked on from the week it's handed out until it's delivered (a turn waits for its last week) */
 const ms=card.filter(sl=>sl&&sl.k==='match'&&sl.d);const l=fit(card);const hale=id=>S.w[id]&&S.w[id].own==='ai'&&!S.w[id].inj&&!S.w[id].retd;
 /* takes a wrestler out of an ordinary match for someone fit of the same gender (they're needed elsewhere tonight) */
 const pull=(ids,keep)=>{for(const sl of plain(card)){if(keep.includes(sl))continue;for(const id of ids){const sd=sl.d.sides.find(x=>x.includes(id));if(!sd)continue;
   const u=onCard(card);const sub=fit(card).find(w=>w.g===S.w[id].g&&!ids.includes(w.id)&&!u.has(w.id));if(sub)sd[sd.indexOf(id)]=sub.id}}};
 /* the pair the network named, as the main event of a TV show (with the stipulation it was handed out on, when the bank has
    it): an ordinary match moves to the top of the card, and whatever was there takes its place */
 if(md.k==='me4'){if(show.ppv||!(md.pair||[]).every(hale))return;const P=md.pair;const main=ms[ms.length-1];if(!main)return;
  /* never at the cost of a title match or a story: if one of the pair is in one tonight, not this week */
  const pl=new Set(plain(card));if(ms.some(sl=>sl!==main&&!pl.has(sl)&&sl.d.sides.flat().some(id=>P.includes(id))))return;
  const st=md.stip&&md.stip!=='std'&&stipPrice(md.stip,'ai')<=(S.money.ai||0)&&(typeof bgLeft!=='function'||stipPrice(md.stip,'ai')<=bgLeft('ai',card,{noProd:true}))?md.stip:'std';
  if(P.every(id=>main.d.sides.flat().includes(id))&&main.d.sides.flat().length===2){if(main.d.stip==='std'||!main.d.stip)main.d.stip=st;return}
  let sl=plain(card).find(x=>x===main);if(!sl){const o=plain(card).filter(x=>x!==main&&!x.d._rv)[0];if(!o)return;const d=o.d;o.d=main.d;main.d=d;sl=main}
  pull(P,[main]);redo(main.d,[[P[0]],[P[1]]]);main.d.stip=st;return}
 /* the feud the network named, every TV week: a match between them in an ordinary slot, and a callout in a promo slot */
 if(md.k==='feud45'){if(show.ppv||!md.fk)return;const P=md.fk.split('|');if(!P.every(hale)||mandH45('ai').includes(md.fk))return;const u=onCard(card);
  const pl=new Set(plain(card));if(!ms.some(sl=>P.every(id=>sl.d.sides.flat().includes(id)))&&P.every(id=>S.w[id].fat<FAT_RISK)&&!ms.some(sl=>!pl.has(sl)&&sl.d.sides.flat().some(id=>P.includes(id)))){const sl=spare(card).filter(x=>!x.d.sides.flat().some(id=>P.includes(id)))[0]||spare(card)[0];if(sl){pull(P,[sl]);redo(sl.d,[[P[0]],[P[1]]])}}
  if(!card.some(sl=>sl&&sl.k==='promo'&&sl.d&&P.includes(sl.d.a)&&P.includes(sl.d.b))){const sl=card.find(sl=>sl&&sl.k==='promo'&&!sl.opt&&!(sl.d&&sl.d.b&&(S.aiProg||[]).some(p=>key(p.a,p.b)===key(sl.d.a,sl.d.b)))&&!(sl.d&&sl.d.type==='turn'));
   if(sl){const [a,b]=S.w[P[0]].mic>=S.w[P[1]].mic?P:[P[1],P[0]];const q={type:'callout',a,b};plainPromo(q,'ai');sl.d=q}}return}
 /* a signing on the card: one that hasn't debuted, or the best free agent the bank can pay for (keeping its usual cushion) */
 if(md.k==='debut'){let r=ownList('ai').find(w=>w.deb&&!w.inj&&!onCard(card).has(w.id));
  if(!r&&!ms.some(sl=>sl.d.sides.flat().some(id=>S.w[id].deb))&&ownList('ai').length<30){const fa=Object.values(S.w).filter(w=>!w.own&&!w.inj&&!w.cw&&!w.retd&&onMarket(w)&&(S.money.ai||0)-signCost(w,'ai')>=(typeof bgReserve==='function'?bgReserve('ai'):0)).sort((a,b)=>b.pop-a.pop)[0];
   if(fa){S.money.ai-=signCost(fa,'ai');fa.sal=mkt(fa,'ai');fa.own='ai';fa.con=RI(20,40);fa.mor=75;fa.deb=AW();news(`✍️ ${S.rival} signed free agent ${fa.name}.`);r=fa}}
  if(r&&r.fat<FAT_RISK){const sl=spare(card)[0];if(sl){const ids=sl.d.sides.flat();const out=ids.filter(i=>S.w[i].g===r.g).sort((a,b)=>S.w[a].pop-S.w[b].pop)[0];if(out)redo(sl.d,[[r.id],[ids.find(i=>i!==out)]]);else{const o=l.find(w=>w.g===r.g&&w.id!==r.id);if(o)redo(sl.d,[[r.id],[o.id]])}}}return}
 if(md.k==='women2'){let n=ms.filter(s=>s.d.sides.flat().every(i=>S.w[i].g==='F')).length;const f=l.filter(w=>w.g==='F');for(const sl of spare(card)){if(n>=2||f.length<2)break;if(sl.d.sides.flat().every(i=>S.w[i].g==='F'))continue;redo(sl.d,[[f.shift().id],[f.shift().id]]);n++}}
 else if(md.k==='newchamp'){const T=sl=>sl.d.title&&S.titles[sl.d.title]&&S.titles[sl.d.title].kind==='singles'?S.titles[sl.d.title]:null;
  const won=sl=>{const t=T(sl);const w=(sl.d.sides[sl.d.winner]||[])[0];return t&&w&&S.w[w]&&S.w[w].own==='ai'&&!t.holders.includes(w)&&!['dq','co'].includes(sl.d.fin)};if(ms.some(won))return;
  /* a title match already on the card: its challenger takes the belt */
  for(const sl of ms){const t=T(sl);if(!t||t.br&&t.br!=='ai')continue;const i=sl.d.sides.findIndex(sd=>!sd.some(id=>t.holders.includes(id))&&sd.every(id=>S.w[id]&&S.w[id].own==='ai'));if(i>=0){sl.d.winner=i;sl.d.fin='clean';return}}
  const sl=spare(card)[0];if(!sl)return;for(const t of Object.values(S.titles)){if(t.kind!=='singles'||t.br&&t.br!=='ai')continue;const h=t.holders[0];
   if(h&&(!S.w[h]||S.w[h].own!=='ai'||S.w[h].inj||onCard(card).has(h)))continue;const o=l.filter(w=>w.g===t.g&&w.id!==h&&!titlesOf(w.id).some(x=>x.kind==='singles'));if(h?!o.length:o.length<2)continue;
   redo(sl.d,h?[[h],[o[0].id]]:[[o[0].id],[o[1].id]]);sl.d.title=t.id;sl.d.winner=h?1:0;if(!h&&!finCrowns(sl.d))sl.d.fin='clean';break}}
 else if(md.k==='tagdef'&&!ms.some(s=>s.d.title&&S.titles[s.d.title]&&S.titles[s.d.title].kind!=='singles')){const sl=spare(card)[0];if(!sl)return;const u=onCard(card);
  const t=Object.values(S.titles).find(t=>t.kind==='tag'&&t.holders.length===2&&t.holders.every(i=>S.w[i]&&S.w[i].own==='ai'&&!S.w[i].inj&&!u.has(i)));if(!t)return;
  const o=l.filter(w=>w.g===t.g&&!t.holders.includes(w.id)).slice(0,2);if(o.length<2)return;redo(sl.d,[t.holders.slice(),o.map(w=>w.id)],'tag');sl.d.title=t.id;sl.d.winner=0}
 /* a prospect wins: one already in an ordinary match gets the win, or one goes on to win */
 else if(md.k==='rookie'){const won=ms.some(sl=>(sl.d.sides[sl.d.winner]||[]).some(i=>S.w[i].rookie&&S.w[i].own==='ai'));if(won)return;
  const has=plain(card).find(sl=>sl.d.sides.some(sd=>sd.some(i=>S.w[i].rookie&&S.w[i].own==='ai')));if(has){has.d.winner=has.d.sides.findIndex(sd=>sd.some(i=>S.w[i].rookie&&S.w[i].own==='ai'));has.d.fin='clean';return}
  const r=l.find(w=>w.rookie);const sl=spare(card)[0];if(r&&sl){const keep=sl.d.sides.flat().find(i=>S.w[i].g===r.g&&!S.w[i].rookie)||l.find(w=>w.g===r.g&&w.id!==r.id)&&l.find(w=>w.g===r.g&&w.id!==r.id).id;if(keep){redo(sl.d,[[r.id],[keep]]);sl.d.winner=0}}}
 else if(md.k==='turn'&&md.due===S.week&&!ownList('ai').some(w=>w.turnW===AW())){const u=onCard(card);const w=ownList('ai').filter(w=>!w.inj&&w.pop<80&&!u.has(w.id)&&!isChamp(w.id)).sort((a,b)=>b.mic-a.mic)[0];
  const sl=card.find(sl=>sl&&sl.k==='promo'&&!sl.opt&&!(sl.d&&sl.d.b&&(S.aiProg||[]).some(p=>key(p.a,p.b)===key(sl.d.a,sl.d.b))));if(w&&sl){const q={type:'turn',a:w.id,b:null};plainPromo(q,'ai');sl.d=q}}}
/* ---- v795: the rival's wrestlers pitch ideas too (Hard). The same three asks as yours, with your "Go for it" terms: a main
   event within 2 weeks, a featured promo within 2 weeks, or a feud started hot. It says yes when the wrestler is healthy,
   no otherwise (morale, as yours). While a pitch is open, each show its wrestler works a match brings DELIVER_FANS, up to 3 a
   show, as yours do, for the pitch's whole term; kept, the wrestler gets your morale and popularity; broken, your morale hit and the locker room hears
   about it. One pitch at a time, about every other week. The results report every yes, delivery, keep and break. ---- */
const RP={spot:{need:'me',len:2,ok:[20,3],fail:15,txt:'a main event'},mic:{need:'promo',len:2,ok:[15,2],fail:10,txt:'a featured promo'},feud:{txt:'a feud'}};
const rvOpen=()=>(S.rvPitch||[]).filter(t=>S.w[t.a]&&S.w[t.a].own==='ai');
function rvPitchGen(){const c=cfg();if(!c||!c.pitch||S.phase!=='season'||S.week<2||S.week>=SEASON||S.rvPitchW===AW())return;S.rvPitchW=AW();
 S.rvPitch=rvOpen();if(S.rvPitch.length||Math.random()>.5)return;const busy=new Set((S.aiProg||[]).flatMap(p=>[p.a,p.b]).concat((S.rvProm||[]).map(x=>x.id)));
 const r=ownList('ai').filter(w=>!busy.has(w.id)&&!(S.rvPitchBy&&AW()-(S.rvPitchBy[w.id]||-99)<6));if(r.length<4)return;
 const spot=r.filter(w=>w.pop>=68&&AW()-(w.lme!=null?w.lme:AW())>=3),mic=r.filter(w=>w.mic>=62&&w.pop>=45),
  feud=[];r.forEach(a=>{if(a.pop<45)return;r.forEach(b=>{if(a!==b&&a.g===b.g&&!inTeam(a.id,b.id)&&heatOf(a.id,b.id)<15)feud.push([a,b])})});
 const l=[['spot',spot],['mic',mic],['feud',feud]].filter(x=>x[1].length);if(!l.length)return;const [k,pool]=pick(l);const x=pick(pool);const A=k==='feud'?x[0]:x,B=k==='feud'?x[1]:null;
 (S.rvPitchBy=S.rvPitchBy||{})[A.id]=AW();
 if(A.inj||A.fat>=FAT_RISK){mor(A,-6);news(`📨 ${S.rival}: ${A.name} pitched ${RP[k].txt}, and was told not right now.`);return}
 if(k==='feud'){bumpHeat(A.id,B.id,28,[],`${A.name} asked for it`);mor(A,10);mor(B,A.al===B.al?-8:-4);news(`📨 ${S.rival} said yes to ${A.name}: a feud with ${B.name}, starting hot.`);return}
 S.rvPitch=[{k,a:A.id,end:AW()+RP[k].len-1}];news(`📨 ${S.rival} said yes to ${A.name}'s pitch: ${RP[k].txt} within ${RP[k].len} weeks.`)}
/* book it: the main event goes to them (their match moves to the last match slot), or a promo slot goes to them */
function rvPitchBook(card){const c=cfg();if(!c||!c.pitch)return;for(const t of rvOpen()){const A=S.w[t.a];if(A.inj||t.done)continue;const u=onCard(card);
 if(t.k==='spot'){const ms=card.filter(sl=>sl&&sl.k==='match'&&!sl.opt&&sl.d);const main=ms[ms.length-1];if(!main)continue;let sl=ms.find(s=>s.d.sides.flat().includes(t.a));
  if(!sl&&!u.has(t.a)&&A.fat<FAT_RISK){sl=free(card).find(s=>s!==main);if(sl){const ids=sl.d.sides.flat();const out=ids.filter(i=>S.w[i].g===A.g).sort((a,b)=>S.w[a].pop-S.w[b].pop)[0];if(out)redo(sl.d,[[t.a],[ids.find(i=>i!==out)]]);else sl=null}}
  if(sl&&sl!==main){const d=sl.d;sl.d=main.d;main.d=d}}
 else if(t.k==='mic'&&!u.has(t.a)){const sl=card.find(sl=>sl&&sl.k==='promo'&&!sl.opt&&!(sl.d&&sl.d.b&&(S.aiProg||[]).some(p=>key(p.a,p.b)===key(sl.d.a,sl.d.b)))&&!(sl.d&&sl.d.type==='turn'));if(sl){const q={type:A.mic>=70?'callout':'interview',a:t.a,b:null};if(q.type==='callout'){const o=ownList('ai').filter(w=>w.g===A.g&&w.id!==t.a&&!u.has(w.id)&&!w.inj)[0];if(o)q.b=o.id;else q.type='interview'}plainPromo(q,'ai');sl.d=q}}}}
/* after the show (settle): deliveries, kept and broken */
function rvPitchSettle(segs){const c=cfg();if(!c||!c.pitch)return;let n=0;const F=()=>Math.round(DELIVER_FANS*fanF()/100)*100;
 S.rvPitch=rvOpen().filter(t=>{const A=S.w[t.a];const ms=segs.filter(s=>s.ids.includes(t.a));
  if(ms.some(s=>s.k==='match')&&n<3){n++;const f=F();fbHit('ai',[A],f);note(`📖 ${S.rival}: ${A.name}'s pitch got its chance (+${fmtFans(f)} fans).`)}
  const P=RP[t.k];const done=t.k==='spot'?ms.some(s=>s.k==='match'&&s.me):ms.some(s=>s.k==='promo');
  if(done&&!t.done){t.done=1;mor(A,P.ok[0]);popx(A,P.ok[1]);note(`🌟 ${S.rival} kept its word: ${A.name} got ${P.txt}.`)}
  if(AW()>=t.end&&t.done)return false;
  if(AW()>=t.end){mor(A,-P.fail);ownList('ai').forEach(w=>{if(w!==A)mor(w,-1)});note(`💔 ${S.rival} promised ${A.name} ${P.txt} and didn't deliver.`);return false}
  return true})}
hookStep('autoBook','rivalstory.js hard',{after(ctx,card,brand,show){if(brand==='ai'&&show&&S.phase==='season'){try{keep(card,show);rvPitchGen();rvPitchBook(card);mandChase(card,show)}catch(e){console.warn('rival mandate',e)}}return card}});
/* the rival's network mandate, when it delivers one (every difficulty): you see it in the results */
hookStep('mandPay','rivalstory.js',{around(mp,...args){let [b,notes,ok]=args;const md=S.mand&&S.mand[b];const fresh=b==='ai'&&md&&!md.done&&ok&&!ON()&&MANDS[md.k];const r=mp.apply(this,args);
 if(fresh){const t=`📺 ${S.rival} delivered its network mandate: ${MANDS[md.k].n} (+${fmtFans(md.fans)} fans).`;if(window.__rvAir)note(t);else news(t)}return r}});
hookStep('goalCheck','rivalstory.js',{around(gc,...args){let [b]=args;const g=S.goal&&S.goal[b],was=g&&g.done;if(b==='ai'&&g&&cfg()&&!tried(g,cfg().goal))return;const r=gc.apply(this,args);if(b==='ai'&&cfg()&&g&&!was&&g.done){fbSync('ai');note(`🎯 ${S.rival} hit its weekly goal: ${GOALS[g.k].n} (+${fmtFans(g.fans)} fans).`)}return r}});
hookStep('airPair','rival story notes',{around(prev,...args){let out;S.rvNotes=[];window.__rvAir=1;try{out=prev.apply(this,args)}finally{window.__rvAir=0}if(out&&out.notes&&S.rvNotes.length)out.notes.push(...S.rvNotes);S.rvNotes=[];return out}});
hookStep('fbApply','rivalstory.js',{after(ctx,r,b,segs,show,o){if(b==='ai'&&cfg()){try{settle(segs,!!(show&&show.ppv));rvPitchSettle(segs)}catch(e){console.warn('rival story',e)}}return r}});
})();
