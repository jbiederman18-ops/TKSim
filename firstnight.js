/* Tony Khan Simulator — Home for a brand-new GM (v857; the Road to the Rumble, v862).
   A new career's Home grows with the GM instead of opening with everything at once.
   • Week 1, before the first show airs: "Your first night" — the show, the line at the door, a checklist (answer the door,
     crown a champion, fill the card, go live). Nothing else.
   • Weeks 2 to the Rumble: the same card becomes "Road to the Rumble", a checklist for each week (RTR), headed by the
     Home card that's new that week. Every line is a booking choice, so it can always be ticked. The week after the
     Rumble it signs off.
   • The other Home cards turn up one step at a time (HOME_AT), with a "New" tag that week: the brand war (or league
     standings) and Backstage this week once a show has aired, Road to the Rumble and the calendar for the go-home show,
     free agents and the Dirtsheet after the Rumble, then trades, scouting, ROH and teams, then the History book.
   Only a game's first season, solo or online (not training camp, which has its own Home, and not a challenge); everywhere else
   homeHas() is always true. homeView (index.html), companyCard (homeco.js) and homeHype (hype.js) ask homeHas().
   Loaded after homeco.js. */
'use strict';
/* the week each Home card first shows in a new career */
const HOME_AT={war:2,cal:3,fa:5,wire:5,scout:6,teams:6,trades:6,hist:7};
function homeEarly(){if(typeof S==='undefined'||!S||S.phase!=='season'||(S.season||1)>1)return false;
 if(S.camp&&S.camp.st==='on')return false;if(S.chal)return false;return true}
function homeHas(k){return !homeEarly()||S.week>=(HOME_AT[k]||1)}
function homeNew(k){return homeEarly()&&S.week>1&&S.week===HOME_AT[k]?' <span class="hnew">New</span>':''}
function firstNight(){return homeEarly()&&S.week===1}
const RTR_END=()=>typeof RR_WEEK==='number'?RR_WEEK:4;
window.homeEarly=homeEarly;window.homeHas=homeHas;window.homeNew=homeNew;window.firstNight=firstNight;

/* reading tonight's card */
const W_=id=>id&&S.w[id];
const nm_=id=>W_(id)?esc(W_(id).name):'someone';
const card_=()=>(S.card&&S.card.p)||[];
const full_=m=>!!m&&Array.isArray(m.sides)&&m.sides.length>=2&&m.sides.every(s=>Array.isArray(s)&&s.length&&s.every(id=>W_(id)));
const sp_=m=>typeof isSp==='function'&&isSp(m);
const matches_=()=>card_().filter(sl=>sl&&sl.k==='match'&&full_(sl.d)).map(sl=>sl.d);
const promos_=()=>card_().filter(sl=>sl&&sl.k==='promo'&&sl.d&&W_(sl.d.a)).map(sl=>sl.d);
const pairs_=m=>{const o=[];for(let i=0;i<m.sides.length;i++)for(let j=i+1;j<m.sides.length;j++)for(const a of m.sides[i])for(const b of m.sides[j])o.push([a,b]);return o};
const opp_=(a,b)=>W_(a)&&W_(b)&&W_(a).al!==W_(b).al;
/* your rivalries, hottest first */
function myHeat_(){const o=[];for(const k in (S.heat||{})){const [a,b]=k.split('|');if(W_(a)&&W_(b)&&W_(a).own==='p'&&W_(b).own==='p'&&!W_(a).inj&&!W_(b).inj&&S.heat[k]>0)o.push({a,b,h:S.heat[k]})}return o.sort((x,y)=>y.h-x.h)}
const meet_=(a,b)=>matches_().some(m=>typeof inMatch==='function'&&inMatch(m,a,b))||promos_().some(p=>p.b&&(p.a===a&&p.b===b||p.a===b&&p.b===a));
const BLOW_=()=>typeof FEUD_PAY==='number'?FEUD_PAY:45;   /* a Full-blown feud: the heat a clean finish settles */

/* the lines everyone's week shares: the door first, booking and going live last */
function doorLine(){let n=0;try{n=typeof inboxList==='function'?inboxList().length:0}catch(e){}
 return {ok:!n,t:'Answer your office door',s:n?`${n===1?'One person is':n+' people are'} waiting. Every answer moves somebody's morale.`:'Everyone has an answer.',on:n?'openInbox()':''}}
function cardFull(){const c=card_();return !!c.length&&c.every(sl=>sl&&(sl.k==='chal'||sl.opt||(typeof slotFull==='function'&&slotFull(sl))))}
function liveLine(lead,tip){const on=typeof ON==='function'&&ON(),locked=on&&!!((S.online||{}).booked||{}).p;
 const c=card_().filter(sl=>sl&&sl.k!=='chal'&&!sl.opt),left=c.filter(sl=>!(typeof slotFull==='function'&&slotFull(sl))).length;
 const where=lead&&left?`${left} slot${left>1?'s':''} still open. `:'';
 return on?{ok:locked,t:lead?'Fill the card and lock it in':'Lock in your card',s:`${where}The week airs once every GM has locked in.${tip?' '+tip:''}`,on:locked?'':"go('book')"}
  :{ok:false,t:lead?'Fill the card and go live':'Go live',s:`${where}${tip||''}`.trim(),on:"go('book')"}}

/* week 1: your first night */
function fnSteps(){const vac=tid=>!!tid&&S.titles[tid]&&!S.titles[tid].holders.length;
 const crowned=card_().some(sl=>sl&&sl.k==='match'&&sl.d&&vac(sl.d.title));
 const full=cardFull();
 const nx=typeof crownNext==='function'?crownNext():null;const md=S.mand&&S.mand.p;const net=md&&!md.done&&md.k==='newchamp';
 return [doorLine(),
  {ok:crowned,t:'Crown your first champion',s:`Put a vacant title on a match. The winner is your champion${net?', and the network wants one by '+esc(md.ppv):''}.`,on:crowned?'':nx?`crownBook('${nx.id}')`:"go('book')"},
  {ok:full,t:'Fill the card',s:`${typeof cardMatches==='function'?cardMatches(false):3} matches and the promos. Face against heel, and a match for every crowd.`,on:full?'':"go('book')"},
  liveLine(false,'Beat 3½★ in a segment and its crowd grows.')]}

/* weeks 2 to the Rumble: each week's lines (a line returning null doesn't apply this week) */
function lnFeud(){const m=matches_().find(m=>!sp_(m)&&pairs_(m).some(([a,b])=>opp_(a,b)));const p=m&&pairs_(m).find(([a,b])=>opp_(a,b));
 return {ok:!!m,t:'Start a feud',s:m?`${nm_(p[0])} vs ${nm_(p[1])}: a face against a heel. Keep putting them together and their heat builds.`:'Book a face against a heel. Rivals build heat every time they meet, and heat is what lifts a match past 3½★.',on:m?'':"go('book')"}}
function lnHot(){const hot=myHeat_();if(!hot.length)return lnFeud();const on=hot.find(x=>meet_(x.a,x.b));const h=on||hot[0];
 return {ok:!!on,t:'Keep your feud hot',s:`${nm_(h.a)} and ${nm_(h.b)} (🔥${Math.round(h.h)}) ${on?'meet again tonight.':'need to meet again, in a match or face to face on the mic. A different match from last week builds more heat.'}`,on:on?'':"go('book')"}}
function lnSign(){const rr=RTR_END(),ppv=esc((typeof PPVS!=='undefined'&&PPVS[rr])||'the Rumble');
 const p=promos_().find(p=>p.type==='contract'&&p.b);const pend=(S.promises||[]).some(pr=>pr.kind==='contract'&&pr.week===rr);
 return {ok:!!(p||pend),t:`Announce a ${ppv} match`,s:p?`${nm_(p.a)} vs ${nm_(p.b)} goes on the ${ppv} card.`:pend?'Your match is signed.':`Book a Contract Signing promo with two rivals. Every match you announce adds hype, and hype sells the PPV.`,on:p||pend?'':"go('book')"}}
function lnBlow(){const B=BLOW_(),hot=myHeat_(),ready=hot.filter(x=>x.h>=B);
 if(!ready.length){const h=hot[0];if(!h)return lnFeud();const on=meet_(h.a,h.b);
  return {ok:on,t:'Put your hottest rivalry on the PPV',s:`${nm_(h.a)} vs ${nm_(h.b)} (🔥${Math.round(h.h)}). PPV crowds count feud heat for far more.`,on:on?'':"go('book')"}}
 const m=matches_().find(m=>!sp_(m)&&pairs_(m).some(([a,b])=>ready.some(x=>(x.a===a&&x.b===b)||(x.a===b&&x.b===a))));const cl=m&&(m.fin||'clean')==='clean';
 return {ok:!!cl,t:'Blow off your feud',s:m?(cl?'Booked with a clean finish: the biggest payoff in the game.':'Booked, but a screwy finish won\'t settle it. Make it clean.'):`${nm_(ready[0].a)} vs ${nm_(ready[0].b)} (🔥${Math.round(ready[0].h)}) in a match with a clean finish: the biggest payoff in the game.`,on:cl?'':"go('book')"}}
function lnCrown(){const v=typeof inaugList==='function'?inaugList().filter(t=>typeof crownCan!=='function'||crownCan(t)):[];if(!v.length)return null;
 const m=matches_().find(m=>m.title&&v.some(t=>t.id===m.title));const nx=typeof crownNext==='function'?crownNext():null;
 return {ok:!!m,t:'Crown a vacant belt',s:m?`The ${esc(S.titles[m.title].n)} title is on the line.`:`${v.length} of your belts still ${v.length>1?'have':'has'} no champion. A PPV is the place to crown one.`,on:m?'':nx?`crownBook('${nx.id}')`:"go('book')"}}
/* what's new on Home each week, at the head of that week's list */
const RTR_NEW={2:()=>typeof ON==='function'&&ON()&&typeof nSeats==='function'&&nSeats()>2?['League standings','see where night one left everyone']:['Brand war','see how night one went'],
 3:()=>['Road to the Rumble','good TV and announced matches build hype, and hype sells the PPV']};
function rtrLines(){const w=S.week,rr=RTR_END();
 if(w===rr)return [doorLine(),lnBlow(),lnCrown(),liveLine(true,'PPVs swing far more fans than TV.')];
 if(w===rr-1)return [doorLine(),lnHot(),lnSign(),liveLine(true,'The last show before a PPV adds the most hype.')];
 return [doorLine(),lnFeud(),liveLine(true)]}

const row=(x,i,nxt)=>`<${x.on?'button':'div'} class="fnrow${x.ok?' done':''}${i===nxt?' next':''}"${x.on?` onclick="${x.on}"`:''}><span class="fnn">${x.ok?'✓':i+1}</span><span class="fnt"><b>${x.t}</b><span>${x.s}</span></span>${x.on?'<span class="fnc">›</span>':''}</${x.on?'button':'div'}>`;
const list=st=>{st=st.filter(Boolean);const nxt=st.findIndex(x=>!x.ok);return `<div class="fnl">${st.map((x,i)=>row(x,i,nxt)).join('')}</div>`};
const vs=()=>typeof ON==='function'&&ON()?'the other GMs':esc(S.rival||'the rival');
window.firstNightCard=function(){if(!homeEarly())return '';const w=S.week,rr=RTR_END();
 if(w===1)return `<div class="card fnight fn1"><div class="h small" style="margin:0">Your first night</div><div class="muted tiny" style="margin:2px 0 0">Win more fans than ${vs()} this week</div>${list(fnSteps())}</div>`;
 if(w<=rr){const n=RTR_NEW[w]&&RTR_NEW[w]();const ppv=esc((typeof PPVS!=='undefined'&&PPVS[rr])||'the Rumble');
  return `<div class="card fnight"><div class="h small" style="margin:0">${w===rr?`${ppv} night`:`Road to ${ppv}`}</div><div class="muted tiny" style="margin:2px 0 0">${w===rr?'Your first PPV':`${rr-w} week${rr-w>1?'s':''} to ${ppv}`}</div>
  ${n?`<div class="fnnew"><span class="hnew">New</span> <b>${n[0]}</b> on Home: ${n[1]}.</div>`:''}${list(rtrLines())}</div>`}
 if(w===rr+1){const ppv=esc((typeof PPVS!=='undefined'&&PPVS[rr])||'the Rumble');
  return `<div class="card fnight"><div class="h small" style="margin:0">You made it through ${ppv}</div><div class="fnnew">From here, <b>Backstage this week</b> lists what needs you before each show. New on Home: <b>free agents</b> and <b>the Dirtsheet</b>.</div></div>`}
 return ''};
