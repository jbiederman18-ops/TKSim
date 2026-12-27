'use strict';
/* ===================== THE ACE (v978, an arc of its own since v1059) =====================
   What a show's one top star earns, on top of the style they already have (fgOf, unchanged): a main event with them in it is better
   (ACE_MAIN, rateMatch), they're worth at least GRP_ACE with anyone (grpVal in traits.js: never a clash, and their own dream pairings
   still count), and every match of theirs gives all five style crowds a small share (ACE_FEED, fbExpo in fanbase.js) besides what
   it already serves.
   - S.ace[brand] is the id of the show's one Ace. It only counts while they're on that show (aceOf, isAce in fanbase.js), so a
     trade or an expired deal ends it by itself and nobody can sign a ready-made one.
   - Earned through a special arc, Crowned the Ace, in a third slot on the Arcs tab. It isn't one of ARCS: the run is w.ax, so it
     needs no stops bought, no deadline, and sits beside an ambition (w.tg) or an ordinary arc. The slot opens once the first year's
     second PPV has aired (aceOpen): the Arcs tab glows, Go live waits (aceWait), and the tap plays aceReveal (S.aceSeen, each
     GM's own). The GM names anyone. w.ax={t:'ace',at,seen:[styles done],big:1 once they've reached ACE_POP popularity and ACE_RING
     In-ring,win}: that bar and an ACE_ST match against each of the five styles, one a match, in any order, then the finale: a win in any match at a PPV.
   - Lost below ACE_HOLD popularity, or by passing the torch, which the GM chooses: a named challenger who qualifies gets
     w.ax={t:'torch',o:the Ace}, builds a feud with the Ace to FEUD_PAY heat, then beats them one on one in a PPV main
     event. Any other loss changes nothing.
   The rival earns, keeps and loses its Ace the same way (aceAuto, aceBook). */
const ACE_POP=90,ACE_RING=88,ACE_HOLD=85,ACE_ST=4,ACE_G=['tech','blood','flip','chaos','beef'],ACE_NEAR=10;
/* what an Ace adds to a main event, shared by everyone in it like a trait (rateMatch): as much as Showstopper, and on top of it */
let ACE_MAIN=7;
/* the steps before the finale: the bar, then a style each */
const ACE_STEPS=1+ACE_G.length;
const aceLeft=g=>ACE_G.filter(x=>!(g&&g.seen||[]).includes(x));
/* the style a match adds, one at most (the user's call, v1104: two busy matches used to finish the tour): good enough (stars
   unknown before it airs), against a style not done yet, with at most ACE_FOES opponents (a triple threat, a 4-way, a tag,
   trios). Facing several they still need, it's the one fewest others on their show have, so there's nothing to pick */
const ACE_FOES=3;
function aceNew(w,m,c,g){if(isSp(m)||isSq(m)||trFoes(m,w.id).length>ACE_FOES||m.nc||c.stars!=null&&c.stars<ACE_ST)return [];
 const met=new Set(trFoes(m,w.id).flatMap(id=>S.w[id]?fgOf(S.w[id]):[])),l=aceLeft(g).filter(x=>met.has(x));if(l.length<2)return l;
 const pool=ownList(w.own).filter(x=>x!==w&&!x.retd),n=x=>pool.filter(y=>fgOf(y).includes(x)).length;return l.sort((a,b)=>n(a)-n(b)).slice(0,1)}
/* a finish that settles something: not a DQ, a count-out or a squash */
const aceClean=m=>!isSq(m)&&!m.nc&&!['dq','co'].includes(finOf(m));
/* step one reads as done while they're still big enough to hold the spot */
const aceBig=w=>!!(w.ax&&w.ax.big)&&Math.round(w.pop)>=ACE_HOLD;
const aceReady=w=>aceBig(w)&&!aceLeft(w.ax).length;
const aceHave=w=>(aceBig(w)?1:0)+(ACE_G.length-aceLeft(w.ax).length);
/* the finale: any win at a PPV, wherever it is on the card */
const aceFinale=c=>!!(c.ppv&&c.won);
/* passing the torch: a challenger the GM picks (g.o: the Ace they're after). Step one is a full-blown feud, step two the win */
const torchHot=(w,g)=>heatOf(w.id,g.o)>=trHeatAt();
const torchHit=(w,m,c,g)=>!!(c.ppv&&c.main&&c.won&&aceClean(m))&&m.type==='singles'&&trFoes(m,w.id)[0]===g.o&&(c.stars!=null?g.h0:heatOf(w.id,g.o))>=trHeatAt();
/* ---- who can go for it ---- */
const aceFit=(r,p)=>Math.round(p)>=ACE_POP&&Math.round(r)>=ACE_RING;
const aceMat=w=>!!w&&!w.retd&&!isAce(w)&&aceFit(w.ring,w.pop);
/* how far off the bar: [popularity, In-ring] still to gain */
const aceShort=w=>[Math.max(0,ACE_POP-Math.round(w.pop)),Math.max(0,ACE_RING-Math.round(w.ring))];
const aceGap=w=>{const [p,r]=aceShort(w);return p+r};
const aceShortTxt=w=>{const [p,r]=aceShort(w);return [p?`${p} popularity`:'',r?`${r} In-ring`:''].filter(Boolean).join(' and ')};
const aceRun=(b,t)=>ownList(b).find(w=>w.ax&&w.ax.t===t);
const aceChaser=b=>aceRun(b,'ace'),torchChaser=b=>aceRun(b,'torch');
/* open once a new game has had two PPVs */
const aceFrom=()=>Object.keys(PPVS).map(Number).sort((a,b)=>a-b)[1]||0;
const aceOpen=()=>S.season>1||S.week>aceFrom();
/* why they can't start today ('' when they can) */
function aceWhy(w){const b=w.own,A=aceOf(b),c=aceChaser(b);
 if(!aceOpen())return `You can start building an Ace after ${PPVS[aceFrom()]||'your second PPV'}.`;
 if(A)return `${A.name} is the Ace.`;
 if(c)return c===w?`${w.name} is already on the way.`:`${c.name} is already going for it.`;
 return ''}
function aceStart(w){if(!w||!w.own||w.retd||w.inj||aceWhy(w))return false;w.ax={t:'ace',at:AW(),seen:[]};if(aceMat(w))w.ax.big=1;return true}
/* naming a challenger for the Ace: the same division, one at a time */
function torchWhy(w){const b=w.own,A=aceOf(b),c=torchChaser(b);if(!A)return 'There is no Ace to beat.';
 if(A.g!==w.g)return `${A.name} is the Ace, and works in the other division. The spot opens when they give it up.`;
 if(inTeam(A.id,w.id))return `${A.name} is the Ace, and they're on the same side.`;
 if(c)return c===w?`${w.name} is already going after ${A.name}'s spot.`:`${c.name} is already going after ${A.name}'s spot.`;
 return ''}
function torchStart(w){if(!w||!w.own||!aceMat(w)||w.inj||torchWhy(w))return false;w.ax={t:'torch',at:AW(),o:aceOf(w.own).id};return true}
Object.assign(window,{aceMat,aceWhy,aceStart,aceChaser,torchWhy,torchStart,torchChaser});
/* saves where the Ace was an ambition (w.tg) carry the run over */
hookStep('trMigrate','the Ace: from ambition to arc',{after(c,r,st){if(!st||!st.w)return;
 Object.values(st.w).forEach(w=>{const g=w.tg;if(g&&(g.t==='ace'||g.t==='torch')){w.ax=g.t==='ace'?{t:'ace',at:g.at||0,seen:(g.seen||[]).slice(),big:1}:{t:'torch',at:g.at||0,o:g.o};delete w.tg}if(w.tp)delete w.tp.ace})}});

/* ---- a show airs: what a match adds ---- */
let ACE_N=[],ACE_CEL=[],ACE_WAS={};
const aceWas=id=>ACE_WAS[id]||[];
function aceSay(b,t){news(t);if(b==='p'||ON())ACE_N.push(t)}
/* the feud as it stood at the bell: the match itself can settle it */
hookStep('applyMatch','the Ace',{before(c,m){try{(m&&m.sides||[]).flat().forEach(id=>{const w=S.w[id],g=w&&w.ax;if(g&&g.t==='torch')g.h0=heatOf(id,g.o)})}catch(e){console.warn('ace',e)}},
 after(c,r,m,res,ctx,notes){try{ctx=ctx||{};if(ctx.pos==='me'&&notes&&m&&m.sides&&!isSq(m)){const l=m.sides.flat(),A=l.map(id=>S.w[id]).find(isAce);if(A)notes.push(`♠️ ${A.name}, the Ace, lifted the main event: +${fracTxt(Math.max(.25,Math.round(ACE_MAIN/l.length/STAR_PER*4)/4))}★`)}
  (m&&m.sides||[]).flat().forEach(id=>{const w=S.w[id],g=w&&w.own&&w.ax;if(!g)return;
  const mc={ppv:!!ctx.ppv,main:ctx.pos==='me',won:trWon(m,id),stars:res&&res.stars||0};
  if(g.t==='torch'){if(torchHit(w,m,mc,g))g.win=1;return}
  g.seen=(g.seen||[]).concat(aceNew(w,m,mc,g));if(aceMat(w))g.big=1;if(aceReady(w)&&aceFinale(mc))g.win=1})}catch(e){console.warn('ace',e)}}});
/* what being the Ace is worth, on top of the style they keep */
const ACE_GIVES=['Better main events whenever they take part','Clicks with everyone, never clashes','Draws every crowd','Increased headliner status'];
/* the crowning: the spot, the news, and what the reveal plays on the match that did it (arccel.js) */
function aceCrown(b,w,t,from){const u=aceUnder(w),uo=from?aceUnder(from):'';delete w.ax;S.ace[b]=w.id;if(b==='p')S.aceSeen=2;mor(w,4);if(typeof starAdd==='function')starAdd(w,'a');aceSay(b,t);
 const p=Math.round(w.pop),r=Math.round(w.ring),k=Math.round(w.mic);ACE_CEL.push({id:w.id,t,cel:{a:w.id,k:'ace',ace:1,torch:from?from.name:'',o:from?from.id:'',u,uo,was:aceWas(w.id),n:'Crowned the Ace',i:'♠️',r0:r,r1:r,m0:k,m1:k,p0:p,p1:p,bp:0,fb:0,fp:0,chips:ACE_GIVES}})}
/* the spot changes hands by choice: the challenger's goal is met */
function torchTick(b){const w=torchChaser(b);if(!w)return;const g=w.ax,A=aceOf(b);
 if(!A||A.id!==g.o){delete w.ax;aceSay(b,`♠️ ${(S.w[g.o]||{}).name||'The Ace'} isn't the Ace now, so ${w.name} has no torch to take.`);return}
 if(g.win)aceCrown(b,w,`♠️ The torch is passed: ${w.name} beat ${A.name} and is the new Ace${b==='p'?'':` of ${nameOf(b)}`}.`,A)}
/* out of the spot: gone from the show, retired, or no longer a big enough star */
function aceTick(out){S.ace=S.ace||{};
 Object.values(S.w).forEach(w=>{if(w.ax&&(!w.own||w.retd))delete w.ax});
 for(const b of brands()){const id=S.ace[b],w=id&&S.w[id];
  if(id&&(!w||w.own!==b||w.retd))delete S.ace[b];
  else if(w&&Math.round(w.pop)<ACE_HOLD){delete S.ace[b];aceSay(b,`♠️ ${w.name} fell below ${ACE_HOLD} popularity and is no longer the Ace.`)}
  torchTick(b);
  /* one run a show: someone who arrives in the middle of theirs gives way to the Ace, or to whoever is further along */
  const l=ownList(b).filter(x=>x.ax&&x.ax.t==='ace').sort((x,y)=>(y.ax.win||0)-(x.ax.win||0)||aceHave(y)-aceHave(x));l.forEach((x,i)=>{if(i||aceOf(b))delete x.ax});
  const c=aceChaser(b);if(!c)continue;if(aceMat(c))c.ax.big=1;
  if(c.ax.win)aceCrown(b,c,`♠️ ${c.name} is crowned the Ace of ${b==='p'?'your show':nameOf(b)}.`)}
 if(!out)return;if(out.notes)out.notes.push(...ACE_N);
 const segOf=id=>{const l=(out.blocks||[]).flatMap(b=>b.segs||[]).filter(s=>s.ids&&s.ids.includes(id));return l.filter(s=>s.k==='match').pop()||l.pop()};
 /* the pieces won tonight play under their segment (acefx.js) */
 Object.values(S.w).forEach(w=>{const g=w.ax;if(!g||!(w.own==='p'||ON()))return;const now=acePcs(w),was=aceWas(w.id);if(!now.some(p=>!was.includes(p)))return;const s=segOf(w.id)||g.o&&segOf(g.o),A=g.o&&S.w[g.o];if(s)(s.ax=s.ax||[]).push({a:w.id,u:aceUnder(w),was,now,...(A?{o:A.id,uo:aceUnder(A)}:{})})});
 ACE_CEL.forEach(x=>{const s=segOf(x.id);if(s){s.cel=x.cel;(s.notes=s.notes||[]).push(x.t)}})}
hookStep('airPair','the Ace',{before(){ACE_N=[];ACE_CEL=[];ACE_WAS={};Object.values(S.w).forEach(w=>{if(w.ax)ACE_WAS[w.id]=acePcs(w)})},after(c,out){try{aceTick(out)}catch(e){console.warn('ace',e)}ACE_N=[];ACE_CEL=[]}});

/* ---- the rival: it names an Ace as soon as someone is close to the bar, booked the way a GM would ---- */
/* it passes the torch when it's already telling that story: a qualified challenger in a feud with its Ace */
const ACE_AI_NEAR=4,ACE_STALL=16;
function aceAuto(b){if(!aceOpen())return;const run=aceChaser(b)||torchChaser(b);
 /* a run that has gone nowhere gives up its place */
 if(run){const g=run.ax,n=g.t==='ace'?aceHave(run):torchHot(run,g)?2:0;if(AW()-g.at>=ACE_STALL&&!(g.t==='ace'&&aceReady(run))&&n<(AW()-g.at)/6){run.axX=AW();delete run.ax}return}
 const A=aceOf(b),rest=x=>x.axX!=null&&AW()-x.axX<ACE_STALL;
 if(A){const o=ownList(b).filter(x=>aceMat(x)&&!x.inj&&!rest(x)&&!torchWhy(x)&&heatOf(A.id,x.id)>=FEUD_BREW).sort((x,y)=>heatOf(A.id,y.id)-heatOf(A.id,x.id))[0];if(o&&(o.pop>=A.pop||A.pop<ACE_POP))torchStart(o);return}
 const w=ownList(b).filter(x=>!x.inj&&!x.retd&&!rest(x)&&aceGap(x)<=ACE_AI_NEAR).sort((x,y)=>aceGap(x)-aceGap(y)||y.ring+y.pop-x.ring-x.pop)[0];if(w)aceStart(w)}
hookStep('trAuto','the Ace',{before(){if(S&&S.w&&!ON())aceAuto('ai')}});
function torchBook(b,card,show){const w=torchChaser(b),l=card.filter(sl=>sl&&sl.k==='match'&&sl.d&&sl.d.sides),z=l[l.length-1];if(!w||!show||!show.ppv||!z)return;const m=z.d;
 if(m.type==='singles'&&m.sides.flat().includes(w.id)&&m.sides.flat().includes(w.ax.o)&&torchHot(w,w.ax)){m.winner=m.sides.findIndex(s=>s.includes(w.id));m.fin='clean'}}
/* the finale: they win their singles match at a PPV */
function aceFinBook(b,card,show){const w=aceChaser(b);if(!w||w.inj||!show||!show.ppv||!aceReady(w))return;const sl=card.find(x=>x&&x.k==='match'&&x.d&&x.d.sides&&x.d.type==='singles'&&x.d.sides.flat().includes(w.id)),m=sl&&sl.d;
 if(!m||isSp(m)||isSq(m)||m.tour||m.arc)return;m.winner=m.sides.findIndex(s=>s.includes(w.id));if(!aceClean(m)||finWhy(m,m.fin||'clean'))m.fin='clean'}
/* their ordinary singles match goes to someone whose style is still to do: the best worker free tonight */
function aceBook(b,card){const w=aceChaser(b);if(!w||w.inj||!aceLeft(w.ax).length)return card;const all=card.filter(sl=>sl&&sl.d),busy=new Set(all.flatMap(sl=>sl.d.sides?sl.d.sides.flat():[sl.d.a,sl.d.b]));
 const sl=all.find(x=>x.k==='match'&&x.d.type==='singles'&&x.d.sides.flat().includes(w.id));if(!sl)return card;const m=sl.d,i=m.sides.findIndex(s=>s.includes(w.id)),o=S.w[m.sides[1-i][0]];
 const nw=x=>fgOf(x).some(g=>aceLeft(w.ax).includes(g));
 if(!o||nw(o)||m.title||m.tour||m.ri||m.arc||promiseOf(m)||heatOf(w.id,o.id)>=20)return card;
 const c=ownList(b).filter(x=>x.g===w.g&&x!==w&&!x.inj&&!x.retd&&!busy.has(x.id)&&x.fat<=FAT_OK&&nw(x)&&!inTeam(w.id,x.id)&&!recentMeets(w.id,x.id).length&&!(b==='ai'&&typeof rvPlanned==='function'&&rvPlanned(w.id,x.id)));
 const v=x=>x.ring+chemOpp(w,x)*1.5,t=c.sort((x,y)=>v(y)-v(x))[0];if(t){m.sides[1-i]=[t.id];if(m.fin&&finWhy(m,m.fin))m.fin='clean'}return card}
hookStep('trBookFor','the Ace',{after(c,card,b,card0,show){try{torchBook(b,card,show);aceFinBook(b,card,show);return aceBook(b,card)}catch(e){console.warn('ace',e);return card}}});
Object.assign(window,{aceAuto,aceBook});

/* ---- the Ace's slot opens: the Arcs tab glows, and Go live waits for the tap ---- */
/* S.aceSeen: 2 once it has played. A save from before v1069 says 1, also for a show that had its Ace before there was a reveal: that one
   still gets it, told for the Ace (or the run) it has. A game past the second PPV gets it at the next tap */
const aceShown=()=>S.aceSeen===2||!!S.aceSeen&&!aceOf('p');
window.aceWait=function(){return !!(S&&S.phase==='season'&&!aceShown()&&!(S.camp&&S.camp.st==='on')&&aceOpen()&&ownList('p').length&&!(typeof mpLockedQuiet==='function'&&mpLockedQuiet()))};
const aceBusy=()=>typeof LIVE!=='undefined'&&LIVE||typeof TUT!=='undefined'&&TUT||document.getElementById('acr');
hookStep('go','the Ace: the slot opens',{after(c,r,t){if(t==='arcs'&&aceWait()&&!aceBusy())aceReveal()}});
hookStep('goLive','the Ace: open it first',{around(prev,...a){if(aceWait()&&!aceBusy()){closeModal();return go('arcs')}return prev.apply(this,a)}});
function aceReveal(){const A=aceOf('p'),C=A?null:aceChaser('p'),W=A||C;S.aceSeen=2;save();
 const el=document.createElement('div');el.id='acr';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','A new arc: Crowned the Ace');
 el.innerHTML=`<i class="bm a"></i><i class="bm b"></i><i class="fl"></i><div class="acw"><div class="ack">${A?'The star of your show':'A special arc is here'}</div><div class="acsl"><div class="acs acx">${fgIc('ace')}<span>${W?esc(W.name):'The Ace'}</span></div></div>
 <div class="ach">Crowned<br>the Ace</div><div class="acbar"></div><p class="acp">Every great show is anchored by a true great. ${A?`Yours is ${esc(A.name)}.`:C?`${esc(C.name)} is on the way to being yours, with ${aceHave(C)} of ${ACE_STEPS+1} pieces of the spade.`:'Name yours.'}</p>
 <div class="acst">${A?ACE_GIVES.map(t=>`<div><b>★</b><span>${t}</span></div>`).join('')+'</div>':`<div><b>1</b><span>Reach ${ACE_POP} popularity and ${ACE_RING} In-ring</span></div><div><b>2</b><span>Have a ${fracTxt(ACE_ST)}★+ match against each of the five styles, one style a match</span></div><div><b>★</b><span>Win any match at a PPV</span></div></div>`}
 <div class="acgo">${W?'<button type="button" class="btn">Continue</button>':'<button type="button" class="btn">Choose your star</button><button type="button" class="btn ghost">Later</button>'}</div></div>`;
 document.body.appendChild(el);const sfx=(k,a)=>{try{if(window.SFX)SFX.play(k,a)}catch(e){}};
 let done=false;const T=[];const finish=()=>{done=true;T.forEach(clearTimeout);el.classList.add('done')};
 const rm=(()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}})();
 if(rm)finish();else{sfx('arcfan');T.push(setTimeout(()=>{sfx('arcbreak');try{if(window.fxFireworks)fxFireworks(4)}catch(e){}},1150),setTimeout(finish,3400))}
 const close=f=>{T.forEach(clearTimeout);document.removeEventListener('keydown',key,true);el.remove();render();if(f)f()};
 const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}else if(!done&&(e.key==='Enter'||e.key===' ')){e.preventDefault();finish()}};document.addEventListener('keydown',key,true);
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!done){finish();return}if(b)close(b.classList.contains('ghost')?null:W?()=>arcTabV('act'):acePick)});
 const b0=el.querySelector('.btn');if(b0)b0.focus({preventScroll:true})}
window.aceReveal=aceReveal;

/* ---- choosing: anyone on the show, whoever is closest first ---- */
const aceLocked=()=>typeof mpLocked==='function'&&mpLocked();
window.acePick=function(){if(aceLocked())return;const c=aceChaser('p');if(c)return aceRoad(c.id);if(aceOf('p')||!aceOpen())return;
 const l=ownList('p').filter(w=>!w.retd&&!w.inj).sort((a,b)=>aceGap(a)-aceGap(b)||b.pop-a.pop);
 const grid=x=>`<div class="cgrid">${x.map(w=>{const [p,r]=aceShort(w);return wcard(w,{info:p||r?[p?`+${p} pop`:'',r?`+${r} ring`:''].filter(Boolean).join(' · '):'Ace material',on:`aceGo('${w.id}')`})}).join('')}</div>`;
 const A=l.filter(w=>!aceGap(w)),B=l.filter(w=>aceGap(w)>0&&aceGap(w)<=ACE_NEAR),C=l.filter(w=>aceGap(w)>ACE_NEAR);
 openModal(`<div class="h mhd mt">${aceSpade()} Who are you building your show around?</div><p class="muted" style="margin-top:0">They need ${ACE_POP} popularity and ${ACE_RING} In-ring to be crowned. Each card shows what they still have to gain.</p>
 ${A.length?`<div class="h small mt">Ace material</div>${grid(A)}`:''}${B.length?`<div class="h small mt">Within reach</div>${grid(B)}`:''}${C.length?`<details class="mt"${A.length||B.length?'':' open'}><summary class="h small">A long road (${C.length})</summary>${grid(C)}</details>`:''}
 <button class="btn ghost" onclick="closeModal()">Not now</button>`)};
window.aceGo=function(id,yes){if(aceLocked())return;const w=S.w[id];if(!w||w.own!=='p')return;const why=aceWhy(w);if(why)return toast(why);if(w.inj)return toast(`${w.name} is out injured.`);
 if(yes){if(!aceStart(w))return closeModal();S.aceSeen=2;save();closeModal();go('arcs');arcTabV('act');return aceNameFx(w)}
 const sh=aceShortTxt(w);
 openModal(`<div class="h mhd mt">${aceSpade()} Build your show around ${esc(w.name)}?</div><p style="margin-top:0">Once they're crowned, main events are better whenever they take part, they click with everyone, and they draw every crowd. They keep everything they do now.</p>
 ${aceSteps(w,{t:'ace',seen:[],big:sh?0:1})}${sh?`<p class="muted">${esc(w.name)} still has ${esc(sh)} to gain. Big wins, titles, arcs and great matches get them there.</p>`:''}<p class="muted">There's no deadline, and they can have an ambition or another arc at the same time.</p>
 <button class="btn" onclick="aceGo('${id}',1)">Build around them</button><button class="btn ghost" onclick="acePick()">Someone else</button>`)};
window.torchGo=function(id,yes){if(aceLocked())return;const w=S.w[id],A=aceOf('p');if(!w||w.own!=='p'||!aceMat(w))return;const why=torchWhy(w);if(why)return toast(why);if(w.inj)return toast(`${w.name} is out injured.`);
 if(yes){if(!torchStart(w))return closeModal();save();closeModal();go('arcs');arcTabV('act');return aceNameFx(w)}
 openModal(`<div class="h mhd mt">${aceSpade()} Pass the torch to ${esc(w.name)}?</div><p style="margin-top:0">${esc(w.name)} goes after ${esc(A.name)}'s spot as your Ace. When it's done, the main event is theirs.</p>
 ${aceSteps(w,{t:'torch',o:A.id})}<p class="muted">Until it's done, ${esc(A.name)} stays your Ace, win or lose.</p>
 <button class="btn" onclick="torchGo('${id}',1)">Start the story</button><button class="btn ghost" onclick="closeModal()">Not now</button>`)};
/* everyone who could take the torch from the Ace today */
const torchList=()=>aceOf('p')?ownList('p').filter(w=>aceMat(w)&&!w.inj&&!torchWhy(w)).sort((a,b)=>b.pop-a.pop):[];
window.torchPick=function(){if(aceLocked())return;const A=aceOf('p'),l=torchList();if(!A)return;
 openModal(`<div class="h mhd mt">${aceSpade()} Who takes the torch from ${esc(A.name)}?</div>${l.length?`<div class="cgrid">${l.map(w=>wcard(w,{info:heatOf(w.id,A.id)>=1?`🔥 ${Math.round(heatOf(w.id,A.id))} with the Ace`:'',on:`torchGo('${w.id}')`})).join('')}</div>`:''}<button class="btn ghost" onclick="closeModal()">Not now</button>`)};

/* ---- the road: the same markup as an arc's own screen (.aroad, arcs.js) ---- */
function aceSteps(w,g){const st=(on,now,n,h,d)=>`<div class="ars ${on?'on':now?'now':''}"><b class="arn"><span>${on?'✓':n}</span></b><div class="art"><div class="arh">${h}</div><div class="ard">${d}</div></div></div>`,
  fin=(now,d)=>`<div class="ars pay ${now?'now':''}"><b class="arn"><span>★</span></b><div class="art"><div class="arh">The finale${now?' <em>Next</em>':''}</div><div class="ard">${d}</div></div></div>`;
 if(g.t==='torch'){const A=S.w[g.o],h=Math.round(heatOf(w.id,g.o)),hot=h>=trHeatAt();
  return `<div class="aroad">${st(hot,1,1,'The feud',`Build ${esc(w.name)} vs ${esc(A?A.name:'the Ace')} to ${trHeatAt()} heat (now ${h})`)}${fin(hot,`${esc(w.name)} beats ${esc(A?A.name:'the Ace')} one on one in a PPV main event, with no disqualification or count-out`)}</div>`}
 const big=!!g.big&&Math.round(w.pop)>=ACE_HOLD,left=aceLeft(g),bar=g.big&&!big?`Get back to ${ACE_HOLD} popularity (now ${Math.round(w.pop)})`:`${ACE_POP} popularity and ${ACE_RING} In-ring (now ${Math.round(w.pop)} and ${Math.round(w.ring)})`;
 return `<div class="aroad">${st(big,1,1,'A big enough star',bar)}${st(!left.length,1,2,'Great against every style',`A ${fracTxt(ACE_ST)}★+ match against each style, one style a match, facing up to three opponents<div class="acg">${ACE_G.map(x=>`<span class="${left.includes(x)?'':'on'}">${left.includes(x)?'':'✓ '}${fgLbl(x,FG_S[x])}</span>`).join('')}</div>`)}${fin(big&&!left.length,'Win any match at a PPV')}</div>`}
window.aceRoad=function(id,end){const w=S.w[id];if(!w||w.own!=='p'||!w.ax)return;const T=w.ax.t==='torch';
 if(end){if(aceLocked())return;if(end===2){delete w.ax;save();closeModal();render();return toast(T?`${w.name} is standing down.`:'Your Ace slot is open again.')}
  return openModal(`<div class="h mhd mt">End ${esc(w.name)}'s road?</div><p style="margin-top:0">Everything they've done on it is lost, and the slot opens up.</p><button class="btn" onclick="aceRoad('${id}')">Keep going</button><button class="btn ghost" onclick="aceRoad('${id}',2)">End it</button>`)}
 openModal(`<div class="h mhd mt">${aceSpade()} ${T?'The next Ace':'Crowned the Ace'}</div><p style="margin-top:0"><a href="#" style="color:var(--gold2)" onclick="showW('${id}');return false"><b>${esc(w.name)}</b></a></p>${aceSteps(w,w.ax)}<button class="btn" onclick="closeModal()">Done</button><button class="btn ghost" onclick="aceRoad('${id}',1)">End it</button>`)};
/* what's next, in a line */
const aceNext=w=>{const g=w.ax;if(g.t==='torch')return torchHot(w,g)?'Beat the Ace in a PPV main event':`Feud with ${(S.w[g.o]||{}).name||'the Ace'}: ${Math.round(heatOf(w.id,g.o))} of ${trHeatAt()} heat`;
 if(aceReady(w))return 'Win any match at a PPV';const l=aceLeft(g),s=aceBig(w)?'':g.big?`Get back to ${ACE_HOLD} popularity`:`Gain ${aceShortTxt(w)}`;return [l.length?`${fracTxt(ACE_ST)}★+ against ${orList(l.map(x=>FG_S[x]))}`:'',s].filter(Boolean).join(' · ')};
/* the third slot on the Arcs tab. Empty, it shows on both of the tab's views */
window.aceSlotHtml=function(act){if(!S||S.phase!=='season'||!aceOpen()||aceWait())return '';const c=aceChaser('p'),A=aceOf('p'),t=torchChaser('p'),k=(n,x)=>`<div class="akick"><span>♠️ ${n}</span>${x?`<small>${x}</small>`:''}</div>`,mini=w=>`<div class="acol"><span class="acard">${tcCard(w,{})}</span></div>`;
 if(!act&&(c||A))return '';
 if(c)return `<div class="card aceslot"><button class="aact" onclick="aceRoad('${c.id}')">${mini(c)}<div class="abody">${k('Crowned the Ace')}<div class="ahd sm">Building your show around ${esc(c.name)}</div><div class="anx"><span>${esc(aceNext(c))}</span></div><div class="aleft2">${acePcs(c).length} of 7 pieces</div></div><span class="amside">${aceNowHtml(c,84)}</span></button></div>`;
 if(A){const n=t?0:torchList().length;return `<div class="card aceslot"><button class="aact" onclick="showW('${A.id}')">${mini(A)}<div class="abody">${k('Your Ace')}<div class="ahd sm">${esc(A.name)}</div><div class="anx"><span>Stays your Ace at ${ACE_HOLD}+ popularity (now ${Math.round(A.pop)})</span></div></div>${t?'':`<span class="amside">${aceMark(aceUnder(A),ACE_P,{s:84,done:1})}</span>`}</button>
  ${t?`<button class="aact" onclick="aceRoad('${t.id}')">${mini(t)}<div class="abody">${k('The next Ace')}<div class="ahd sm">${esc(t.name)} is coming for the spot</div><div class="anx"><span>${esc(aceNext(t))}</span></div></div></button><div class="amrow">${aceNowHtml(t,84)}</div>`:n?`<button class="aslot" onclick="torchPick()">${n>1?`${n} wrestlers`:esc(torchList()[0].name)} could take over · <b>pass the torch</b></button>`:''}</div>`}
 return `<div class="card aceslot"><button class="aslot" onclick="acePick()"><span class="akick"><span>♠️ Crowned the Ace</span><small>Special arc</small></span><span class="acq">Who are you building your show around?</span><b>Choose your star</b></button></div>`};

/* ---- booking: the goals list and the card's own tab ---- */
function acePend(w){const g=w.ax,sh=curShow(),out=new Set(),ms=(S.card&&S.card.p||[]).filter(sl=>sl&&sl.k==='match'&&sl.d&&sl.d.sides&&sl.d.sides.every(s=>s.length&&s.every(id=>S.w[id]))),last=ms.length>=3?ms[ms.length-1]:null;
 ms.forEach(sl=>{const d=sl.d;if(!d.sides.flat().includes(w.id))return;const c={ppv:!!sh.ppv,main:sl===last,won:trWon(d,w.id)};
  if(g.t==='torch'){if(torchHit(w,d,c,g))out.add('fin');return}aceNew(w,d,c,{seen:(g.seen||[]).concat([...out])}).forEach(x=>out.add(x));if(aceReady(w)&&aceFinale(c))out.add('fin')});return [...out]}
const aceTonight=w=>acePend(w).length>0;
hookStep('trGoalRows','the Ace',{after(c,r){const w=aceChaser('p')||torchChaser('p');if(!w||!S||S.phase!=='season')return r;let on=false;try{on=aceTonight(w)}catch(e){}
 const T=w.ax.t==='torch';return [{i:'♠️',t:T?'The next Ace':'Crowned the Ace',who:w.name,tr:'ace',later:!on&&(!!w.inj||!curShow().ppv&&(T?torchHot(w,w.ax):aceReady(w))||!T&&!aceReady(w)&&!aceLeft(w.ax).length),sub:aceNext(w),right:T?'':`${aceHave(w)}/${ACE_STEPS+1}`,small:on?'✓ Tonight':'',good:on,on:`aceRoad('${w.id}')`}].concat(r||[])}});
hookStep('trCardGoal','the Ace',{after(c,r,w,promo,main){const g=w&&w.own==='p'&&w.ax;if(!g||promo||S.phase!=='season'||r&&r.on)return r;const fin=g.t==='torch'?torchHot(w,g):aceReady(w);
 if(fin?!(main&&curShow().ppv):g.t==='torch')return r;if(!fin&&!aceLeft(g).length)return r;let on=false;try{on=aceTonight(w)}catch(e){}
 const T=g.t==='torch';return {ace:1,on,n:T?'★':`${aceHave(w)}/${ACE_STEPS+1}`,tab:T?'Beat the Ace':fin?'Win tonight':'Face a new style',say:`${T?'The next Ace':'Crowned the Ace'}: ${aceNext(w)}`}}});

/* ---- the profile and Home ---- */
const aceSpade=()=>`<span class="fg-ace">${fgIc('ace')}</span>`;
window.aceProfile=function(w){const row=(n,h)=>`<div class="pf-row pf-cr"><span class="fgw">${fgLbl('ace',n)}</span><div class="pf-s">${h}</div></div>`;
 if(isAce(w))return row(FG_S.ace,`${ACE_GIVES.slice(0,3).join('. ')}. They stay the Ace while they're at ${ACE_HOLD}+ popularity and on this show, or until you pass the torch to a challenger.`);
 const mine=w.own==='p'&&S.phase==='season';
 if(w.ax)return mine?row(w.ax.t==='torch'?'The next Ace':'Crowned the Ace',`${esc(aceNext(w))} <button class="chip" onclick="aceRoad('${w.id}')">See the road</button>`):'';
 /* Ace material: only while the GM is choosing who starts the arc (the reveal has played, and the spot is free). It only says so:
    naming someone happens on the Arcs tab, nowhere else (both the user's calls) */
 if(!mine||!aceMat(w)||!aceOpen()||!aceShown()||aceOf('p')||aceChaser('p'))return '';
 return row('Ace material','Popular and skilled enough to be your Ace. Name them on the Arcs tab.')};
/* the This week panel on Home (attention.js): the slot is new, the slot is empty, or someone has outgrown the Ace. [line, what it's about] */
window.aceNews=function(){if(!S||S.phase!=='season'||S.camp&&S.camp.st==='on'||!aceOpen())return null;const a=(f,t)=>`<a href="#" onclick="${f};return false">${t} ›</a>`;
 if(aceWait())return [`<b>A special arc is here.</b> ${a(`go('arcs')`,'See what it is')}`,'new'];
 const A=aceOf('p');if(!A)return aceChaser('p')?null:[`<b>Your show has no Ace.</b> ${a("go('arcs')",'Choose who to build around')}`,'open'];
 const t=torchList()[0];return t&&t.pop>=A.pop?[`<b>${esc(t.name)}</b> is big enough to take the torch from ${esc(A.name)}. ${a("go('arcs')",'See what it takes')}`,'torch'+t.id]:null};
(function(){const s=document.createElement('style');s.textContent=`.key .fg-ace{color:inherit}.key .fg-ace .fgi{width:20px;height:20px;margin:0}
.aceslot{border:2px solid var(--gold)!important}.aceslot .aact:first-child{padding-bottom:2px}.aceslot .aslot{border:0;margin:0;padding:6px 4px}.aceslot .aact+.aslot{border-top:1px solid rgba(255,255,255,.08);padding-top:12px;margin-top:10px}
.aceslot .amside{flex:none;align-self:center;position:relative;z-index:0;overflow:visible}.aceslot .aact{overflow:hidden}.aceslot .acq{display:block;margin:10px 0 8px;font:800 italic 22px/1.1 'BC','Barlow Condensed',sans-serif;color:#fff}
.acg{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:6px}.acg span{opacity:.55}.acg span.on,.acg span *{opacity:1}
html.lk-hy nav.tabs button.acegl:not(.on){color:var(--gold2);animation:aceGl 1.3s ease-in-out infinite}nav.tabs button.acegl svg{filter:drop-shadow(0 0 6px var(--gold))}
@keyframes aceGl{0%,100%{background:rgba(242,193,78,.06);box-shadow:inset 0 0 0 1px rgba(242,193,78,.35)}50%{background:rgba(242,193,78,.3);box-shadow:inset 0 0 0 2px var(--gold),0 0 18px rgba(242,193,78,.55)}}
#acr{position:fixed;inset:0;z-index:9990;background:var(--bg,#09090a);color:var(--text,#f4f1ea);display:flex;justify-content:center;overflow:hidden;animation:acrIn .3s ease-out both}
#acr .acw{position:relative;width:100%;max-width:440px;max-height:100%;margin:auto;padding:max(18px,env(safe-area-inset-top)) 20px max(18px,env(safe-area-inset-bottom));box-sizing:border-box;overflow-y:auto;text-align:center}
#acr .bm{position:absolute;bottom:-20%;width:42%;height:140%;background:linear-gradient(0deg,rgba(255,230,160,0),rgba(255,230,160,.14) 60%,transparent);transform-origin:50% 100%;pointer-events:none;-webkit-mask-image:linear-gradient(90deg,transparent,#000 40%,#000 60%,transparent);mask-image:linear-gradient(90deg,transparent,#000 40%,#000 60%,transparent)}
#acr .bm.a{left:0;animation:acrA 3.6s ease-in-out infinite}#acr .bm.b{right:0;animation:acrB 3.6s ease-in-out infinite}
#acr .fl{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 26%,rgba(255,236,170,.8),transparent 55%);opacity:0;animation:acrFl .9s 1.15s ease-out both}
#acr .ack{font:800 13px/1 'BC',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--gold2)}
#acr .acsl{display:flex;justify-content:center;gap:10px;margin:18px 0 20px}
#acr .acs{width:96px;height:112px;box-sizing:border-box;border:1px solid rgba(255,255,255,.22);background:#151518;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:6px;animation:acrUp .35s ease-out both}
#acr .acs span{font:700 11px/1.15 'Barlow',sans-serif;color:rgba(255,255,255,.65);overflow:hidden;max-height:26px}
#acr .acx{border:2px solid var(--gold);background:var(--gold);animation:acrSlam .5s 1s cubic-bezier(.2,.9,.3,1.2) both}#acr .acx .fgi,#acr .acx .fgpx{width:48px!important;height:48px!important;color:#1b1406;margin:0}#acr .acx span{color:#1b1406;font-weight:800;text-transform:uppercase}
#acr .ach{font:900 italic clamp(52px,16vw,74px)/.88 'BC',Impact,sans-serif;text-transform:uppercase;color:#fff;animation:acrSlam .45s 1.5s cubic-bezier(.2,.9,.3,1.2) both}
#acr .acbar{width:200px;height:5px;background:var(--gold);margin:14px auto 0;animation:acrBar .4s 1.75s ease-out both}
#acr .acp{font-size:16px;line-height:1.4;margin:14px 0 16px;animation:acrUp .4s 2s ease-out both}
#acr .acst{text-align:left;animation:acrUp .4s 2.3s ease-out both}#acr .acst div{display:flex;gap:12px;align-items:center;background:#151518;border-left:3px solid var(--gold);padding:10px 12px;margin-top:6px;font-size:15px}#acr .acst b{flex:none;width:16px;text-align:center;font:900 italic 20px/1 'BC',sans-serif;color:var(--gold2)}
#acr .acgo{margin-top:18px;animation:acrUp .4s 2.8s ease-out both}
#acr.done .acs,#acr.done .ach,#acr.done .acbar,#acr.done .acp,#acr.done .acst,#acr.done .acgo,#acr.done .fl{animation:none}
@keyframes acrIn{from{opacity:0}to{opacity:1}}@keyframes acrFl{0%{opacity:0}18%{opacity:1}100%{opacity:0}}@keyframes acrUp{from{transform:translateY(18px);opacity:0}to{transform:none;opacity:1}}@keyframes acrBar{from{transform:scaleX(0)}to{transform:none}}
@keyframes acrSlam{0%{transform:scale(2);opacity:0}70%{transform:scale(.96);opacity:1}100%{transform:none;opacity:1}}@keyframes acrA{0%,100%{transform:rotate(-24deg)}50%{transform:rotate(12deg)}}@keyframes acrB{0%,100%{transform:rotate(24deg)}50%{transform:rotate(-12deg)}}
@media (prefers-reduced-motion:reduce){#acr *,html.lk-hy nav.tabs button.acegl:not(.on){animation:none!important}#acr .bm,#acr .fl{display:none}html.lk-hy nav.tabs button.acegl:not(.on){box-shadow:inset 0 0 0 2px var(--gold)}}
@media (max-height:700px){#acr .acs{height:84px}#acr .ach{font-size:46px}#acr .acsl{margin:12px 0}#acr .acp{margin:10px 0}#acr .acst div{padding:7px 10px;font-size:14px}}`;document.head.appendChild(s)})();
