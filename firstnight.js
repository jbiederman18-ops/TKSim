/* Tony Khan Simulator — Home for a brand-new GM (v857; the Road to the first PPV, v862).
   A new career's Home grows with the GM instead of opening with everything at once.
   • Week 1, before the first show airs: "Your first night" — the show, the line at the door, a checklist (crown a champion,
     fill the card, go live). The office door prompts for itself, so it has no line. Nothing else.
   • Weeks 2 to the year's first PPV (calFirst, yearcal.js: a plain PPV on week 4): the same card becomes "Road to <PPV>",
     a checklist for each week (RTR). Every line is a booking choice, so it can always be ticked. The week after the PPV it signs off.
   • The other Home cards turn up one step at a time (HOME_AT), with a "New" tag that week: Needs you, the
     Fan war and Since last week once a show has aired, then the next PPV's card (this checklist stands in for it until
     then), a free agent worth a look and the Dirtsheet after the first PPV.
   Only a game's first season, solo or online (not training camp, which has its own Home, and not a challenge); everywhere else
   homeHas() is always true. homeView (index.html), worthCard (homeco.js) and homeRoad (hype.js) ask homeHas().
   Loaded after homeco.js. */
'use strict';
/* the week each Home card first shows in a new career */
const HOME_AT={war:2,wk:2,fa:5,wire:5,get cal(){return RTR_END()+1}};
/* "a Payback match", "an All Out match" */
const an=n=>(/^[aeiou]/i.test(n)?'an ':'a ')+n;window.anPpv=an;
function homeEarly(){if(typeof S==='undefined'||!S||S.phase!=='season'||(S.season||1)>1)return false;
 if(S.camp&&S.camp.st==='on')return false;return true}
function homeHas(k){return !homeEarly()||S.week>=(HOME_AT[k]||1)}
function homeNew(k){return homeEarly()&&S.week>1&&S.week===HOME_AT[k]?' <span class="hnew">New</span>':''}
function firstNight(){return homeEarly()&&S.week===1}
const RTR_END=()=>typeof calFirst==='function'?calFirst():4;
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

/* the line every week ends on: booking and going live */
function cardFull(){const c=card_();return !!c.length&&c.every(sl=>sl&&(sl.k==='chal'||sl.opt||(typeof slotFull==='function'&&slotFull(sl))))}
function liveLine(lead,tip){const on=typeof ON==='function'&&ON(),locked=on&&!!((S.online||{}).booked||{}).p;
 const c=card_().filter(sl=>sl&&sl.k!=='chal'&&!sl.opt),left=c.filter(sl=>!(typeof slotFull==='function'&&slotFull(sl))).length;
 const where=lead&&left?`${left} slot${left>1?'s':''} still open. `:'';
 return on?{ok:locked,t:lead?'Fill the card and lock it in':'Lock in your card',s:`${where}The week airs once every GM has locked in.${tip?' '+tip:''}`,on:locked?'':"go('book')"}
  :{ok:false,t:lead?'Fill the card and go live':'Go live',s:`${where}${tip||''}`.trim(),on:"go('book')"}}

/* week 1: your first night */
function fnSteps(){/* the belts start vacant; a week 1 save from v1078–v1093 may have champions already */
 const mt=inaugList().find(t=>crownMain(t)&&crownCan(t));
 const full=cardFull();
 const belt=matches_().find(m=>m.title&&S.titles[m.title]);
 const md=S.mand&&S.mand.p,pv=crownPpv(),choice=crownChoice();
 const due=crownAsked()?md.due:pv&&pv.w,deadline=due&&PPVS[due];
 return [
  !mt?{ok:!!belt,t:'Put a title on the line',s:belt?`The ${esc(S.titles[belt.title].n)} title is on the line.`:'Book a champion in a match and pick their belt in the Title tab. Title matches draw casual fans.',on:belt?'':"go('book')"}:
  (()=>{const cb=matches_().some(m=>finCrowns(m)&&inaugList().some(t=>crownMain(t)&&t.id===m.title)),build=lnBuild();
   if(build&&!cb)return {...build,any:1};
   return {ok:!!cb,any:1,t:`Crown a champion${deadline?` by ${esc(deadline)}`:''}`,
    s:cb?'A vacant title is on the line tonight.':deadline?`${esc(deadline)} is in Week ${due}.${choice?.pv?' Either route can meet the deadline.':''}`:'',
    /* just the buttons when the network's executive has explained both ways (crownWays) */
    acts:!cb&&choice?crownActs(choice.t,choice.pv).map(a=>crownAsked()?a.slice(0,2):a):null,on:cb||choice?'':"go('titles')"}})()].concat([
  {ok:full,t:'Fill the card',s:`${typeof cardMatches==='function'?cardMatches(false):3} matches and the promos. Face against heel, and a match for every crowd.`,on:full?'':"go('book')"},
  liveLine(false,'Beat 3½★ in a segment and its crowd grows.')]).sort((a,b)=>(a.any||0)-(b.any||0))}

/* weeks 2 to the first PPV: each week's lines (a line returning null doesn't apply this week) */
function lnBuild(){
 const p=inaugList().filter(crownMain).map(crownPlan).find(p=>p?.in>0&&p.in+S.week===RTR_END());
 if(!p)return null;
 const x=roadCrownStep(p);
 const matchup=p.full?p.x.sides.map(s=>s.map(nm_).join(' &amp; ')).join(' vs '):'Pick the wrestlers for your title match.';
 const heat=p.full?` · 🔥${p.h} of ${FIRST_HEAT} heat`:'';
 const detail=x?` · ${x.on?'On the card':'Tonight'}: ${esc(x.n)}`:p.full?' · Choose a segment for this week in Road to.':'';
 return {ok:!!x?.on,t:`Building to ${esc(p.n)}`,s:matchup+heat+detail,
  acts:[[x?.book?'Book planned segment':'Open title plan',x?.book||`roadOpenCrown('${p.x.title}')`]]}
}
function lnFeud(){const m=matches_().find(m=>!sp_(m)&&pairs_(m).some(([a,b])=>opp_(a,b)));const p=m&&pairs_(m).find(([a,b])=>opp_(a,b));
 return {ok:!!m,t:'Start a feud',s:m?`${nm_(p[0])} vs ${nm_(p[1])}: a face against a heel. Keep putting them together and their heat builds.`:'Book a face against a heel. Rivals build heat every time they meet, and heat is what lifts a match past 3½★.',on:m?'':"go('book')"}}
function lnHot(){const hot=myHeat_();if(!hot.length)return lnFeud();const on=hot.find(x=>meet_(x.a,x.b));const h=on||hot[0];
 return {ok:!!on,t:'Keep your feud hot',s:`${nm_(h.a)} and ${nm_(h.b)} (🔥${Math.round(h.h)}) ${on?'meet again tonight.':'need to meet again, in a match or face to face on the mic. A different match from last week builds more heat.'}`,on:on?'':"go('book')"}}
function lnSign(){const rr=RTR_END(),ppv=esc((typeof PPVS!=='undefined'&&PPVS[rr])||'the PPV');
 const p=promos_().find(p=>p.type==='contract'&&p.b);const pend=(S.promises||[]).some(pr=>pr.kind==='contract'&&pr.week===rr);
 return {ok:!!(p||pend),t:`Announce ${an(ppv)} match`,s:p?`${nm_(p.a)} vs ${nm_(p.b)} goes on the ${ppv} card.`:pend?'Your match is signed.':`Book a Contract Signing promo with two rivals. Every match you announce adds hype, and hype sells the PPV.`,on:p||pend?'':"go('book')"}}
function lnBlow(){const B=BLOW_(),hot=myHeat_(),ready=hot.filter(x=>x.h>=B);
 if(!ready.length){const h=hot[0];if(!h)return lnFeud();const on=promos_().some(p=>p.b&&(p.a===h.a&&p.b===h.b||p.a===h.b&&p.b===h.a));
  const pr=(S.promises||[]).some(x=>(x.a===h.a&&x.b===h.b)||(x.a===h.b&&x.b===h.a));
  if(pr)return {ok:matches_().some(m=>typeof inMatch==='function'&&inMatch(m,h.a,h.b)),t:'Deliver the match you promised',s:`${nm_(h.a)} vs ${nm_(h.b)} is signed. Keeping your word brings in fans.`,on:"go('book')"};
  return {ok:on,t:'Build your hottest feud',s:`${nm_(h.a)} and ${nm_(h.b)} are at 🔥${Math.round(h.h)} and need ${B}. Put them in a promo tonight and save the match: a PPV match before ${B} halves the heat.`,on:on?'':"go('book')"}}
 const m=matches_().find(m=>!sp_(m)&&pairs_(m).some(([a,b])=>ready.some(x=>(x.a===a&&x.b===b)||(x.a===b&&x.b===a))));const cl=m&&(m.fin||'clean')==='clean';
 return {ok:!!cl,t:'Blow off your feud',s:m?(cl?'Booked with a clean finish: the biggest payoff in the game.':'Booked, but a screwy finish won\'t settle it. Make it clean.'):`${nm_(ready[0].a)} vs ${nm_(ready[0].b)} (🔥${Math.round(ready[0].h)}) in a match with a clean finish: the biggest payoff in the game.`,on:cl?'':"go('book')"}}
function lnCrown(){const v=typeof inaugList==='function'?inaugList().filter(t=>crownCan(t)&&(crownMain(t)||crownNight(t))):[];if(!v.length)return null;
 const m=matches_().find(m=>m.title&&finCrowns(m)&&v.some(t=>t.id===m.title));const nx=typeof crownNext==='function'?crownNext():null;
 const nights=v.map(t=>[t,crownNight(t)]),q=nights.find(([,x])=>x?.p)||nights.find(([,x])=>x),x=q&&q[1];
 if(x){
  const [t]=q,d=x.m,st=d&&!finCrowns(d)?'A DQ or count-out won\'t crown a champion.':x.k==='short'?`🔥${x.h} of ${FIRST_HEAT} heat. You can crown a champion tonight.`:
   x.k==='dirty'?`🔥${x.h} heat. Choose a clean finish for the bonus.`:`🔥${x.h} heat. A clean win starts the belt Prestigious and brings +${fmtFans(FIRST_FANS)} fans.`;
  const sides=d?.sides||x.p?.x.sides,matchup=sides.map(s=>s.map(nm_).join(' &amp; ')).join(' vs ');
  const placed=d?`${promiseOf(d)?.kind==='contract'?'Signed and on the card':'On the card'} · ${mLab(card_(),x.i).lab}. `:'';
  return {ok:!!d&&finCrowns(d),t:`${esc(t.n)} title match`,s:`${matchup} · ${placed}${st}`,
   acts:[[d?'Review card':'Book title match',d?"go('book')":`roadCrownNow('${t.id}')`]]}
 }
 return {ok:!!m,t:'Crown a vacant belt',s:m?`The ${esc(S.titles[m.title].n)} title is on the line.`:`Your ${esc(v[0].n)} title still has no champion.`,on:m?'':nx?`crownBook('${nx.id}')`:"go('book')"}}
/* an arc: start one (a wrestler comes to the office with one, arcs.js arcFirst), then keep it moving; nothing while it can't move tonight, or once it's over */
function lnArc(){if(typeof arcGoalRows!=='function')return null;
 if(!arcEver()){const v=typeof inboxList==='function'&&inboxList().find(x=>x.k==='afirst');
  return {ok:false,t:'Start an arc',s:v?`${nm_(v.id)} is at your office with a story to pitch.`:'A storyline for one wrestler. Book all of the stops before the deadline for major boosts to them.',on:v?'openInbox()':"go('arcs')"}}
 const r=arcGoalRows().rows.find(r=>r.tr==='arc'&&!r.later);if(!r)return null;
 return {ok:!!r.good,t:`Book ${esc(r.who)}'s arc`,s:r.good?`${esc(r.t)} moves forward tonight.`:esc(r.sub),on:r.good?'':r.btn?r.btn[1]:r.on}}
function rtrLines(){const w=S.week,rr=RTR_END();
 if(w===rr)return [lnCrown(),lnBlow(),lnArc(),liveLine(true,'PPVs swing far more fans than TV.')];
 const build=lnBuild();
 if(w===rr-1)return [build,lnHot(),build?null:lnSign(),lnArc(),liveLine(true,'The last show before a PPV adds the most hype.')];
 return [build,lnArc(),lnFeud(),liveLine(true)]}

const row=(x,i,nxt)=>`<${x.on?'button':'div'} class="fnrow${x.acts?' fn2':''}${x.ok?' done':''}${i===nxt?' next':''}"${x.on?` onclick="${x.on}"`:''}><span class="fnn">${x.ok?'✓':i+1}</span><span class="fnt"><b>${x.t}</b>${x.s?`<span>${x.s}</span>`:''}</span>${x.acts?`<span class="fnac">${x.acts.map(actHtml).join('')}</span>`:''}${x.on?'<span class="fnc">›</span>':''}</${x.on?'button':'div'}>`;
const list=st=>{st=st.filter(Boolean);/* once the card is locked in for the league, nothing here can be done until it airs */const lk=typeof ON==='function'&&ON()&&!!((S.online||{}).booked||{}).p;if(lk)st=st.map(x=>Object.assign({},x,{on:'',acts:null}));const nxt=lk?-1:st.findIndex(x=>!x.ok);return `<div class="fnl">${st.map((x,i)=>row(x,i,nxt)).join('')}</div>`};
const vs=()=>typeof ON==='function'&&ON()?'the other GMs':esc(S.rival||'the rival');
window.firstNightCard=function(){if(!homeEarly())return '';const w=S.week,rr=RTR_END();
 if(w===1)return `<div class="card fnight fn1"><div class="h small" style="margin:0">Your first night</div><div class="muted tiny" style="margin:2px 0 0">Win more fans than ${vs()} this week</div>${list(fnSteps())}</div>`;
 if(w<=rr){const ppv=esc((typeof PPVS!=='undefined'&&PPVS[rr])||'the PPV');
  return `<div class="card fnight"><div class="h small" style="margin:0">${w===rr?`${ppv} night`:`Road to ${ppv}`}</div><div class="muted tiny" style="margin:2px 0 0">${w===rr?'Your first PPV':`${rr-w} week${rr-w>1?'s':''} to go`}${typeof hypeSold==='function'?` · ${hypeSold()}`:''}</div>
  ${list(rtrLines())}</div>`}
 if(w===rr+1){const ppv=esc((typeof PPVS!=='undefined'&&PPVS[rr])||'the PPV');
  return `<div class="card fnight"><div class="h small" style="margin:0">You made it through ${ppv}</div><div class="fnnew">From here, <b>Backstage this week</b> lists what needs you before each show.</div></div>`}
 return ''};
