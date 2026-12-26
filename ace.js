'use strict';
/* ===================== THE ACE (v978) =====================
   A style only the very top stars earn: +4 with every style (never a clash, never a dream pairing), and no crowd of its own.
   Instead each Ace match gives all five style crowds a small share (ACE_FEED, fbExpo in fanbase.js).
   - S.ace[brand] is the id of the show's one Ace. It only counts while they're on that show (aceOf, isAce in fanbase.js), so a
     trade or an expired deal ends it by itself and nobody can sign a ready-made one. fgOf says 'ace' for them; fgWas(w) is
     the style underneath, which comes back when it ends.
   - Earned with an ambition that has a slot of its own (it takes no pick, trSpot in traits.js), once the first year's second
     PPV has aired (aceOpen): ACE_POP popularity and ACE_RING In-ring to start,
     then an ACE_ST match against each of the five styles, multi-person matches included. It isn't a trait and takes no slot: TRAITS.ace, TRAITS.torch and
     their TRG goals are non-enumerable, so every list of traits skips them while w.tg={t:'ace'} works like any other ambition.
   - Lost below ACE_HOLD popularity, or by passing the torch, which the GM chooses: a named challenger who qualifies gets the
     ambition w.tg={t:'torch',o:the Ace}, builds a feud with the Ace to FEUD_PAY heat, then beats them one on one in a PPV main
     event. Any other loss changes nothing.
   The rival earns, keeps and loses its Ace the same way (aceAuto, aceBook). */
const ACE_POP=90,ACE_RING=88,ACE_HOLD=85,ACE_ST=4,ACE_G=['tech','blood','flip','chaos','beef'];
Object.defineProperty(TRAITS,'ace',{value:{n:'Ace',i:'♠️',d:'Has solid chemistry with every style, and gives every style crowd a taste.'}});
const aceLeft=g=>ACE_G.filter(x=>!(g&&g.seen||[]).includes(x));
/* the styles a match adds: good enough (stars unknown before it airs), against a style not done yet, with at most ACE_FOES
   opponents (a triple threat, a 4-way, a tag, trios), so one Royal Rumble can't do it all */
const ACE_FOES=3;
function aceNew(w,m,c,g){if(isSp(m)||isSq(m)||trFoes(m,w.id).length>ACE_FOES||m.nc||c.stars!=null&&c.stars<ACE_ST)return [];
 return [...new Set(trFoes(m,w.id).flatMap(id=>S.w[id]?fgOf(S.w[id]):[]))].filter(x=>aceLeft(g).includes(x))}
Object.defineProperty(TRG,'ace',{value:{need:[0,5,5,5],
 txt:g=>`Have a ${fracTxt(ACE_ST)}★+ match against each style, facing up to three opponents at a time${(g.seen||[]).length&&aceLeft(g).length?`. Still to go: ${orList(aceLeft(g).map(x=>FG_S[x])).replace(' or ',' and ')}`:''}`,
 m:(w,m,c,g)=>aceNew(w,m,c,g).length,got:(w,m,c,g)=>{g.seen=(g.seen||[]).concat(aceNew(w,m,c,g))}}});
/* passing the torch: a challenger the GM picks (g.o: the Ace they're after). Step one is a full-blown feud, step two the win */
Object.defineProperty(TRAITS,'torch',{value:{n:'The torch',i:'♠️',d:'Takes over from the Ace.'}});
const torchHit=(w,m,c,g)=>c.ppv&&c.main&&c.won&&m.type==='singles'&&!isSq(m)&&!['dq','co'].includes(finOf(m))&&trFoes(m,w.id)[0]===g.o&&(c.stars!=null?g.h0:heatOf(w.id,g.o))>=trHeatAt();
Object.defineProperty(TRG,'torch',{value:{need:[0,2,2,2],txt:g=>`Build a full-blown feud with ${(S.w[g.o]||{}).name||'the Ace'} (${trHeatAt()} heat), then beat them one on one in a PPV main event`,
 m:(w,m,c,g)=>torchHit(w,m,c,g)?1:0,got:(w,m,c,g)=>{g.win=1}}});
TR_SHORT.torch='Feud with the Ace, then win the PPV main event';TR_CARD.torch='Beat the Ace';
TR_SHORT.ace='Great matches against every style';TR_CARD.ace='Face a new style';
/* the style on show; ASK lets fgWas look underneath */
let ACE_ASK=0;
hookStep('fgOf','ace.js',{around(prev,w){return !ACE_ASK&&isAce(w)?['ace']:prev(w)}});
window.fgWas=w=>{ACE_ASK++;try{return fgOf(w)}finally{ACE_ASK--}};
const aceWasW=w=>fgWas(w).map(x=>FG_S[x]).join(' and ');

/* ---- who can go for it ---- */
const aceFit=(r,p)=>Math.round(p)>=ACE_POP&&Math.round(r)>=ACE_RING;
const aceMat=w=>!!w&&!w.retd&&!isAce(w)&&aceFit(w.ring,w.pop);
const aceChaser=b=>ownList(b).find(w=>w.tg&&w.tg.t==='ace'),torchChaser=b=>ownList(b).find(w=>w.tg&&w.tg.t==='torch');
/* open once a new game has had two PPVs */
const aceFrom=()=>Object.keys(PPVS).map(Number).sort((a,b)=>a-b)[1]||0;
const aceOpen=()=>S.season>1||S.week>aceFrom();
/* why they can't start today ('' when they can) */
function aceWhy(w){const b=w.own,A=aceOf(b),c=aceChaser(b);
 if(!aceOpen())return `You can start building an Ace after ${PPVS[aceFrom()]||'your second PPV'}.`;
 if(A)return `${A.name} is the Ace.`;
 if(c)return c===w?'':`${c.name} is already going for it.`;
 if(w.tg)return `They already have an ambition: ${TRAITS[w.tg.t].n}.`;
 return ''}
function aceStart(w){if(!w||!w.own||!aceMat(w)||w.inj||aceWhy(w)||w.tg)return false;w.tg=trPeek(w,'ace');if(w.tp)delete w.tp.ace;return true}
/* naming a challenger for the Ace: the same division, one at a time */
function torchWhy(w){const b=w.own,A=aceOf(b),c=torchChaser(b);if(!A)return 'There is no Ace to beat.';
 if(A.g!==w.g)return `${A.name} is the Ace, and works in the other division. The spot opens when they give it up.`;
 if(inTeam(A.id,w.id))return `${A.name} is the Ace, and they're on the same side.`;
 if(c&&c!==w)return `${c.name} is already going after ${A.name}'s spot.`;
 if(w.tg)return `They already have an ambition: ${TRAITS[w.tg.t].n}.`;
 return ''}
function torchStart(w){if(!w||!w.own||!aceMat(w)||w.inj||torchWhy(w))return false;const A=aceOf(w.own);w.tg={t:'torch',n:heatOf(w.id,A.id)>=trHeatAt()?1:0,need:2,at:AW(),o:A.id};w.tg.n0=w.tg.n;return true}
Object.assign(window,{aceMat,aceWhy,aceStart,aceChaser,torchWhy,torchStart,torchChaser});

/* ---- a show airs: the torch, the ambition, and falling out of it ---- */
let ACE_N=[];
function aceSay(b,t){news(t);if(b==='p'||ON())ACE_N.push(t)}
/* the feud as it stood at the bell: the match itself can settle it */
hookStep('applyMatch','the Ace: torch',{before(c,m){try{(m&&m.sides||[]).flat().forEach(id=>{const w=S.w[id],g=w&&w.tg;if(g&&g.t==='torch')g.h0=heatOf(id,g.o)})}catch(e){console.warn('ace',e)}}});
/* the spot changes hands by choice: the challenger's goal is met */
function torchTick(b){const w=torchChaser(b);if(!w)return;const g=w.tg,A=aceOf(b);
 if(!A||A.id!==g.o){delete w.tg;aceSay(b,`♠️ ${(S.w[g.o]||{}).name||'The Ace'} isn't the Ace now, so ${w.name} has no torch to take.`);return}
 if(g.win){delete w.tg;S.ace[b]=w.id;mor(w,4);trFulfil(b);starAdd(w,'a');aceSay(b,`♠️ The torch is passed: ${w.name} beat ${A.name} in the main event and is the new Ace${b==='p'?'':` of ${nameOf(b)}`}. ${A.name} goes back to working ${aceWasW(A)}.`);return}
 g.n=heatOf(w.id,A.id)>=trHeatAt()?1:0}
/* out of the spot: gone from the show, retired, or no longer a big enough star */
function aceTick(out){S.ace=S.ace||{};
 for(const b of brands()){const id=S.ace[b],w=id&&S.w[id];
  if(id&&(!w||w.own!==b||w.retd))delete S.ace[b];
  else if(w&&Math.round(w.pop)<ACE_HOLD){delete S.ace[b];aceSay(b,`♠️ ${w.name} fell below ${ACE_HOLD} popularity and is no longer the Ace. They go back to working ${aceWasW(w)}.`)}
  torchTick(b);
  const c=aceChaser(b);if(c&&trDone(c.tg)&&!aceOf(b)&&Math.round(c.pop)>=ACE_HOLD){delete c.tg;S.ace[b]=c.id;mor(c,4);trFulfil(b);starAdd(c,'a');S.trN=(S.trN||0)+1;
   aceSay(b,`♠️ ${c.name} has had a great match against every style there is, and is the Ace${b==='p'?' of your show':` of ${nameOf(b)}`}.`)}}
 if(out&&out.notes)out.notes.push(...ACE_N);ACE_N=[]}
hookStep('airPair','the Ace',{before(){ACE_N=[]},after(c,out){try{aceTick(out)}catch(e){console.warn('ace',e)}}});

/* ---- the rival: it goes for an Ace as soon as someone qualifies, booked the way a GM would ---- */
/* it passes the torch when it's already telling that story: a qualified challenger in a feud with its Ace */
function aceAuto(b){if(!aceOpen()||aceChaser(b)||torchChaser(b))return;const A=aceOf(b);
 if(A){const o=ownList(b).filter(x=>aceMat(x)&&!x.inj&&!torchWhy(x)&&heatOf(A.id,x.id)>=FEUD_BREW).sort((x,y)=>heatOf(A.id,y.id)-heatOf(A.id,x.id))[0];if(o&&(o.pop>=A.pop||A.pop<ACE_POP))torchStart(o);return}
 const w=ownList(b).filter(x=>aceMat(x)&&!x.inj&&!x.tg&&x.tgX!=='ace').sort((x,y)=>y.ring+y.pop-x.ring-x.pop)[0];if(w)aceStart(w)}
hookStep('trAuto','the Ace',{before(){if(S&&S.w&&!ON())aceAuto('ai')}});
/* their ordinary singles match goes to someone whose style is still to do: the best worker free tonight */
function torchBook(b,card,show){const w=torchChaser(b),l=card.filter(sl=>sl&&sl.k==='match'&&sl.d&&sl.d.sides),z=l[l.length-1];if(!w||!show||!show.ppv||!z)return;const m=z.d;
 if(m.type==='singles'&&m.sides.flat().includes(w.id)&&m.sides.flat().includes(w.tg.o)&&heatOf(w.id,w.tg.o)>=trHeatAt()){m.winner=m.sides.findIndex(s=>s.includes(w.id));m.fin='clean'}}
function aceBook(b,card){const w=aceChaser(b);if(!w||w.inj)return card;const all=card.filter(sl=>sl&&sl.d),busy=new Set(all.flatMap(sl=>sl.d.sides?sl.d.sides.flat():[sl.d.a,sl.d.b]));
 const sl=all.find(x=>x.k==='match'&&x.d.type==='singles'&&x.d.sides.flat().includes(w.id));if(!sl)return card;const m=sl.d,i=m.sides.findIndex(s=>s.includes(w.id)),o=S.w[m.sides[1-i][0]];
 const nw=x=>fgOf(x).some(g=>aceLeft(w.tg).includes(g));
 if(!o||nw(o)||m.title||m.tour||m.ri||m.arc||promiseOf(m)||heatOf(w.id,o.id)>=20)return card;
 const c=ownList(b).filter(x=>x.g===w.g&&x!==w&&!x.inj&&!x.retd&&!busy.has(x.id)&&x.fat<=FAT_OK&&nw(x)&&!inTeam(w.id,x.id)&&!recentMeets(w.id,x.id).length&&!(b==='ai'&&typeof rvPlanned==='function'&&rvPlanned(w.id,x.id)));
 const v=x=>x.ring+chemOpp(w,x)*1.5,t=c.sort((x,y)=>v(y)-v(x))[0];if(t){m.sides[1-i]=[t.id];if(m.fin&&finWhy(m,m.fin))m.fin='clean'}return card}
hookStep('trBookFor','the Ace',{after(c,card,b,card0,show){try{torchBook(b,card,show);return aceBook(b,card)}catch(e){console.warn('ace',e);return card}}});
Object.assign(window,{aceAuto,aceBook});

/* ---- the profile, the Ambitions sheet and the draft ---- */
const aceSpade=()=>`<span class="fg-ace">${fgIc('ace')}</span>`;
window.aceProfile=function(w){if(isAce(w))return `<div class="pf-row pf-cr"><span class="fgw">${fgLbl('ace',FG_S.ace)}</span><div class="pf-s">Solid chemistry with every style, and each of their matches gives every style crowd a taste. They stay the Ace while they're at ${ACE_HOLD}+ popularity and on this show, or until you pass the torch to a challenger. Underneath, they work ${esc(aceWasW(w))}.</div></div>`;
 if(!aceMat(w)||w.tg&&(w.tg.t==='ace'||w.tg.t==='torch'))return '';const mine=w.own==='p'&&S.phase==='season',to=mine&&aceOf('p'),why=mine?to?torchWhy(w):aceWhy(w):'';
 return `<div class="pf-row pf-cr"><span class="fgw">${fgLbl('ace','Ace material')}</span><div class="pf-s">${mine?why?esc(why):`${to?`${esc(to.name)} is your Ace. `:''}<button class="chip" onclick="${to?'torchGo':'aceGo'}('${w.id}')">${to?'Pass them the torch':'Go for the Ace'}</button>`:`Popular and skilled enough to become a show's Ace.`}</div></div>`};
window.aceGo=function(id,yes){if(typeof mpLocked==='function'&&mpLocked())return;const w=S.w[id];if(!w||w.own!=='p')return;const why=aceWhy(w);if(why)return toast(why);if(w.inj)return toast(`${w.name} is out injured.`);
 if(yes){if(!aceStart(w))return closeModal();save();render();showW(id);return toast(`${w.name} is going for the Ace.`)}
 const g=trPeek(w,'ace');
 openModal(`<div class="h mhd mt">${aceSpade()} Make ${esc(w.name)} your Ace?</div><p style="margin-top:0">An Ace has solid chemistry with every style, and each of their matches gives every style crowd a taste. They give up working ${esc(aceWasW(w))}, along with the dream matchups and the full serving their own crowd gets from it.</p>
 <p><b>Goal:</b> ${esc(trGoalTxt(g))}. <b>${esc(trLeftTxt(g))}</b></p><p class="muted">This has its own slot, so your picks stay free. A show has one Ace at a time.</p>
 <button class="btn" onclick="aceGo('${id}',1)">Go for it</button><button class="btn ghost" onclick="showW('${id}')">Not now</button>`)};
window.torchGo=function(id,yes){if(typeof mpLocked==='function'&&mpLocked())return;const w=S.w[id],A=aceOf('p');if(!w||w.own!=='p'||!aceMat(w))return;const why=torchWhy(w);if(why)return toast(why);if(w.inj)return toast(`${w.name} is out injured.`);
 if(yes){if(!torchStart(w))return closeModal();save();render();showW(id);return toast(`${w.name} is coming for ${A.name}.`)}
 const h=Math.round(heatOf(id,A.id));
 openModal(`<div class="h mhd mt">${aceSpade()} Pass the torch to ${esc(w.name)}?</div><p style="margin-top:0">${esc(w.name)} goes after ${esc(A.name)}'s spot as your Ace. When it's done, ${esc(A.name)} goes back to working ${esc(aceWasW(A))}.</p>
 <p><b>First:</b> build their feud to ${trHeatAt()} heat${h>=1?` (it's at ${h})`:''}.<br><b>Then:</b> have ${esc(w.name)} beat ${esc(A.name)} one on one in a PPV main event. A disqualification or count-out won't do it.</p><p class="muted">This has its own slot, so your picks stay free. Until it's done, ${esc(A.name)} stays your Ace, win or lose.</p>
 <button class="btn" onclick="torchGo('${id}',1)">Start the story</button><button class="btn ghost" onclick="showW('${id}')">Not now</button>`)};
/* the Ambitions sheet: who could start today */
window.aceRows=function(goal){if(!S||S.phase!=='season')return '';const c=aceChaser('p')||torchChaser('p');if(c)return `<div class="h small mt">Your Ace</div>${goal(c)}`;const A=aceOf('p'),l=ownList('p').filter(w=>aceMat(w)&&!w.inj&&!w.tg&&!(A?torchWhy(w):aceWhy(w)));
 return l.length?`<div class="h small mt">Ace material</div>${l.map(w=>`<button class="choice" onclick="${A?'torchGo':'aceGo'}('${w.id}')"><span class="key">${aceSpade()}</span><div><b>${esc(w.name)}</b><div class="muted tiny">${A?`Could take the torch from ${esc(A.name)}`:`Good enough to become your show's Ace`}</div></div></button>`).join('')}`:''};
/* Home says so for three weeks once the Ace opens, while someone's good enough and nobody has started */
window.aceNews=function(){if(!S||S.phase!=='season'||S.camp&&S.camp.st==='on'||S.season>1||!aceOpen()||S.week-aceFrom()>3||aceOf('p')||aceChaser('p'))return null;return ownList('p').filter(w=>aceMat(w)&&!w.inj&&!w.tg).sort((a,b)=>b.pop-a.pop)[0]||null};
window.aceTag=w=>S&&S.phase==='draft'&&aceMat(w)?`<span class="tcnew tcace">Ace material</span>`:'';
(function(){const s=document.createElement('style');s.textContent=`.tkc .tcnew.tcace{background:${FG_C.ace};color:#1b1406}.key .fg-ace{color:inherit}.key .fg-ace .fgi{width:20px;height:20px;margin:0}`;document.head.appendChild(s)})();
