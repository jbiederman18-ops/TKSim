/* ===================== THE RIVAL'S ROAD TO THE PPV (v919) =====================
   On Normal and Hard the offline rival plans each PPV the way a good player does: it picks its matches as soon as the last PPV is
   behind it, keeps those pairs apart in the ring and builds them on the mic, signs them in the last two weeks (a Contract Signing,
   worth the same hype yours is and binding in the same way), rests them on the go-home show and puts them on the PPV with any
   belt they hold on the line. Easy books week to week. Never used in online leagues. The rules each difficulty changes are
   DIFF_RULES in index.html. */
'use strict';
(function(){
const solo=()=>!!S&&!(typeof ON==='function'&&ON());
/* n: PPV matches it plans · fix: weeks before the PPV it still replaces a match that fell through · react: answers your build
   (one more signing when your PPV is selling better) and goes after free agents your roster is short of · push: how many big
   stipulations it runs on a TV show */
const PLAN={easy:null,normal:{n:3,fix:3,react:0},hard:{n:3,fix:1,react:1,push:2}};
window.RV_PLAN=PLAN;
const cfg=()=>solo()&&S.phase==='season'?PLAN[S.diff]||null:null;
const nm=id=>S.w[id]?S.w[id].name:'?';
const PK=x=>key(x.a,x.b);
const say=t=>{if(window.__rvAir&&S.rvNotes)S.rvNotes.push(t);news(t)};
const hale=id=>{const w=S.w[id];return !!(w&&w.own==='ai'&&!w.inj&&!w.retd)};
/* the plan for the next PPV (or tonight's): {at: its week counted from the start of the career, p: [{a,b,s: signed}]} */
const cur=()=>solo()&&S.rvPlan&&S.rvPlan.at>=AW()?S.rvPlan:null;
const pairs=()=>{const P=cur();return P?P.p:[]};
window.rvPlanIds=()=>pairs().flatMap(x=>[x.a,x.b]);
window.rvPlanned=(a,b)=>pairs().some(x=>PK(x)===key(a,b));
window.rvSigned=(a,b)=>pairs().some(x=>x.s&&PK(x)===key(a,b));
/* a match it signed for tonight: the same lift a contracted match of yours gets (rateMatch) */
window.rvSignedMatch=m=>{const P=cur();return !!(P&&P.at===AW()&&P.p.some(x=>x.s&&inMatch(m,x.a,x.b)))};
/* the signed pairs, for the hype meter (hype.js): w is the PPV's week this year */
window.rvSignKeys=w=>{const P=cur();return P&&P.at===AW()+w-S.week?P.p.filter(x=>x.s).map(PK):[]};

/* wrestlers the PPV already has work for: a tournament final or an earned title shot */
function spoken(wk){const s=new Set();
 for(const k in TOURS){const D=TOURS[k];if(D.final!==wk)continue;const t=S.tour&&S.tour.ai&&S.tour.ai[k];if(t&&t.s===S.season&&t.ent)t.ent.forEach(id=>s.add(id))}
 const shot=(a,title)=>{s.add(a);const T=S.titles[title];if(T)T.holders.forEach(h=>s.add(h))};
 if(S.aiShot&&S.aiShot.week===wk)shot(S.aiShot.a,S.aiShot.title);
 if(wk===ALLIN_WEEK&&S.tour&&S.tour.ai)for(const k in S.tour.ai){const t=S.tour.ai[k];if(t&&t.s===S.season&&t.shot)shot(t.shot,t.stitle)}
 if(typeof rrShotWeek==='function'&&wk===rrShotWeek()&&S.spw&&S.spw.ai&&S.spw.ai.s===S.season)S.spw.ai.shot.forEach(x=>shot(x.a,x.title));
 return s}
/* the best match it can still add: big names whose styles click, a face against a heel, heat already there, a belt on the line.
   Hard looks harder (less luck in the pick) */
function best(busy){const l=ownList('ai').filter(w=>hale(w.id)&&!busy.has(w.id)).sort((a,b)=>b.pop-a.pop).slice(0,18);let bp=null,bv=-1e9;const R0=S.diff==='hard'?4:8;
 const T=id=>titlesOf(id).find(t=>t.kind==='singles');
 for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j];if(a.g!==b.g||inTeam(a.id,b.id)||aiResting(a.id,b.id)||T(a.id)&&T(b.id))continue;
  const t=T(a.id)||T(b.id);const v=(a.pop+b.pop)/2+chemOpp(a,b)*3+heatOf(a.id,b.id)+(a.al!==b.al?8:0)+(t?6+(t.prestige||0)/12:0)+R(0,R0);if(v>bv){bv=v;bp={a:a.id,b:b.id}}}
 return bp}

/* once a week, before it books: start, mend and size the plan */
function plan(){const c=cfg();if(!c||S.rvPlanW===AW())return;S.rvPlanW=AW();if(PPVS[S.week])return;
 const np=nextPPVAfter(S.week);if(!np||typeof rvEase==='function'&&rvEase()===0){return}
 const at=AW()+np.w-S.week,d=np.w-S.week;
 if(!S.rvPlan||S.rvPlan.at!==at)S.rvPlan={at,p:[]};const P=S.rvPlan;const sp=spoken(np.w);
 /* an unsigned match can change; a signed one is only called off when one of the two can't make it */
 P.p=P.p.filter(x=>{const W=[S.w[x.a],S.w[x.b]];const lost=W.some(w=>!w||w.own!=='ai'||w.retd),hurt=!lost&&W.some(w=>w.inj>d);
  if(!x.s)return !lost&&W.every(w=>!w.inj)&&!sp.has(x.a)&&!sp.has(x.b)&&!aiResting(x.a,x.b);
  if(lost||hurt){news(`📋 ${S.rival}'s ${nm(x.a)} vs ${nm(x.b)} is off for ${np.n}: ${lost?'roster change':'injury'}.`);return false}return true});
 let n=Math.min(c.n,Math.max(1,cardMatches(true)-2));
 /* you're out-selling its PPV: it signs one more */
 if(c.react&&d<=2&&typeof hypeOf==='function'&&hypeOf('p')>hypeOf('ai'))n++;
 if(d<c.fix&&P.p.length&&!(c.react&&n>P.p.length))return;
 const busy=new Set([...sp,...rvPlanIds()]);
 /* a story it's already telling comes first */
 for(const p of (S.aiProg||[])){if(P.p.length>=n)break;if(p.paid||!hale(p.a)||!hale(p.b)||busy.has(p.a)||busy.has(p.b))continue;P.p.push({a:p.a,b:p.b});busy.add(p.a);busy.add(p.b)}
 while(P.p.length<n){const x=best(busy);if(!x)break;P.p.push(x);busy.add(x.a);busy.add(x.b)}}
window.rvPlanTick=()=>{try{plan();belt()}catch(e){console.warn('rival plan',e)}};
/* a belt with no champion yet is saved for the plan's best match when there are shows left to build it, as a player can */
function belt(){const P=cur();if(!P||P.at<=AW()||!P.p.length)return;const v=t=>t&&!t.holders.length&&t.inaug;P.p.forEach(x=>{if(x.t&&!v(S.titles[x.t]))delete x.t});
 if(P.p.some(x=>x.t)||P.at-AW()<2)return;const T=titleOrd(Object.values(S.titles).filter(t=>v(t)&&t.br==='ai'&&t.kind==='singles'))[0];if(!T)return;
 const x=P.p.filter(x=>S.w[x.a].g===T.g&&S.w[x.a].al!==S.w[x.b].al&&![x.a,x.b].some(i=>titlesOf(i).length)).sort((p,q)=>heatOf(q.a,q.b)-heatOf(p.a,p.b)||S.w[q.a].pop+S.w[q.b].pop-S.w[p.a].pop-S.w[p.b].pop)[0];if(x)x.t=T.id}
window.rvBeltHeld=id=>pairs().some(x=>x.t===id);
/* a planned pair makes the best new story, with time left to tell it */
window.rvPlanAdopt=busy=>{const P=cur();if(!P||P.at-AW()<3)return null;return P.p.find(x=>hale(x.a)&&hale(x.b)&&!busy.has(x.a)&&!busy.has(x.b))||null};
/* keep a built story for the PPV when it's close enough to wait for */
window.rvWaits=p=>{const P=cur();return !!(P&&P.at>AW()&&rvPlanned(p.a,p.b)&&(rvSigned(p.a,p.b)||P.at-AW()<=2&&(p.end==null||p.end>=P.at)))};
/* what tonight's PPV card owes the plan, biggest names last */
window.rvPlanDue=()=>{const P=cur();return P&&P.at===AW()?P.p.filter(x=>hale(x.a)&&hale(x.b)):[]};
window.rvGoHome=()=>{const P=cur();return P&&P.at===AW()+1?rvPlanIds():[]};

/* its promos: up to two a show build the plan, and in the last two weeks they're signings */
window.rvPlanPromo=function(brand,ex){const P=brand==='ai'?cur():null;if(!P||P.at<=AW()||(ex.plan||0)>=2)return null;const d=P.at-AW();
 const last=x=>promoHist(x.a,x.b).slice(-1)[0]||{w:-9,t:''};
 const l=P.p.filter(x=>hale(x.a)&&hale(x.b)&&!ex.has(x.a)&&!ex.has(x.b)&&micRun(x.a)<MIC_FREE&&micRun(x.b)<MIC_FREE);if(!l.length)return null;
 const need=d<=2?l.filter(x=>!x.s&&!(x.t&&d===2)):[];/* the match for a belt is signed last, so it's talked up first */
 const x=need.length?need.sort((p,q)=>heatOf(q.a,q.b)-heatOf(p.a,p.b))[0]:l.sort((p,q)=>!!q.t-!!p.t||last(p).w-last(q).w||heatOf(p.a,p.b)-heatOf(q.a,q.b))[0];
 const [A,B]=[S.w[x.a],S.w[x.b]].sort((p,q)=>q.mic-p.mic);const was=last(x);
 const type=need.length?'contract':talkRun(A.id,B.id)>=TALK_FREE-1&&was.t!=='attack'?'attack':pick(['callout','battle','attack','interview'].filter(t=>t!==was.t));
 ex.plan=(ex.plan||0)+1;const q={type,a:A.id,b:B.id};plainPromo(q,brand);return q};
/* any Contract Signing it airs books the match, as yours do */
hookStep('applyPromo','rivalplan.js: signings',{after(ctx,r,p){try{if(!solo()||S.phase!=='season'||!p||p.type!=='contract'||!p.b||!p.res)return;const A=S.w[p.a],B=S.w[p.b];if(!A||!B||A.own!=='ai'||B.own!=='ai')return;
 const np=nextPPVAfter(S.week);if(!np)return;const at=AW()+np.w-S.week;if(!S.rvPlan||S.rvPlan.at!==at){if(S.rvPlan&&S.rvPlan.at===AW())return;S.rvPlan={at,p:[]}}
 let x=S.rvPlan.p.find(x=>PK(x)===key(p.a,p.b));if(x&&x.s)return;
 if(!x){S.rvPlan.p=S.rvPlan.p.filter(y=>y.s||![y.a,y.b].some(i=>i===p.a||i===p.b));if(S.rvPlan.p.some(y=>[y.a,y.b].some(i=>i===p.a||i===p.b)))return;x={a:p.a,b:p.b};S.rvPlan.p.push(x)}
 x.s=1;say(`📜 ${S.rival} signed ${A.name} vs ${B.name} for ${np.n}.`)}catch(e){console.warn('rival signing',e)}}});
/* the night: a signed match that happens brings the fans yours would; one that doesn't costs what yours would */
hookStep('settlePromises','rivalplan.js',{after(){if(!solo())return;const P=cur();if(!P||P.at!==AW())return;let n=0;
 P.p.filter(x=>x.s).forEach(x=>{const A=S.w[x.a],B=S.w[x.b];if(!A||!B)return;
  if((S.card.ai||[]).some(sl=>sl&&sl.k==='match'&&sl.d&&validMatch(sl.d)&&inMatch(sl.d,x.a,x.b)&&sl.d.sides.flat().every(id=>S.w[id].own==='ai'))){if(n++<3){const f=Math.round(DELIVER_FANS*(typeof fanGrowF==='function'?fanGrowF(S.fans.ai):1)/100)*100;fbHit('ai',[A,B],f);say(`✅ ${S.rival} delivered ${A.name} vs ${B.name}, as signed (+${fmtFans(f)} fans).`)}}
  else if(A.inj||B.inj||A.own!=='ai'||B.own!=='ai')say(`📋 ${S.rival}'s ${A.name} vs ${B.name} was called off.`);
  else{[A,B].forEach(w=>{w.mor=clamp(w.mor-12,0,100);w.pop=clamp(w.pop-3,1,100)});say(`💔 ${S.rival} signed ${A.name} vs ${B.name} and didn't deliver it.`)}})}});
/* the PPV matches it has announced, on your own road-to-the-PPV card (hype.js) */
window.rvAnnounced=()=>{const P=cur();return P?P.p.filter(x=>x.s&&S.w[x.a]&&S.w[x.b]).map(x=>`${nm(x.a)} vs ${nm(x.b)}`):[]};
/* Hard: what a free agent is worth to it beyond their value: the crowds your roster is short of */
window.rvDeny=w=>{const c=cfg();if(!c||!c.react||typeof fgOf!=='function')return 0;const l=ownList('p');return Math.max(0,...fgOf(w).filter(g=>g!=='cas').map(g=>5-l.filter(x=>fgOf(x).includes(g)).length))*2};
window.rvReacts=()=>{const c=cfg();return !!(c&&c.react)};
/* Hard pushes its wrestlers: on TV its biggest matches go to a rough or big stipulation, up to push a show, when it makes the match
   better, the bank covers it and nobody in it would finish the night Exhausted. Never last show's stipulation again */
function push(card){const c=cfg();if(!c||!c.push||PPVS[S.week])return;const ms=card.filter(sl=>sl&&sl.k==='match'&&sl.d&&validMatch(sl.d));let n=ms.filter(sl=>sl.d.stip&&sl.d.stip!=='std').length;
 const last=(S.fbls&&S.fbls.ai)||[],pop=sl=>avg(sl.d.sides.flat().map(id=>S.w[id].pop)),raw=m=>rateMatch(m,{ppv:false,preview:true}).raw;
 for(const sl of ms.filter(sl=>!sl.d.tour&&!isSq(sl.d)&&!ocPending(sl.d)&&(!sl.d.stip||sl.d.stip==='std')).sort((p,q)=>pop(q)-pop(p))){if(n>=c.push)break;const m=sl.d,ws=m.sides.flat().map(id=>S.w[id]);let bk='',bv=raw(m);const left=bgLeft('ai',card,{noProd:true});
  const on=new Set(ms.map(x=>x.d.stip));
  for(const k in STIPS){const st=STIPS[k];if(st.g!=='hard'&&st.g!=='big'||st.once||k==='bng'||last.includes(k)||on.has(k)||!stipOk(k,m.type,false)||stipPrice(k,'ai')>left)continue;const t=Object.assign({},m,{stip:k});
   if(ws.some(w=>w.fat+fatGain(w,t,false)>FAT_RISK))continue;const v=raw(t);if(v>bv){bv=v;bk=k}}
  if(bk){m.stip=bk;n++}}}
hookStep('autoBook','rivalplan.js: push',{after(ctx,card,brand,show){if(brand==='ai'&&Array.isArray(card)&&show&&!show.ppv){try{push(card)}catch(e){console.warn('rival push',e)}}return card}});
})();
