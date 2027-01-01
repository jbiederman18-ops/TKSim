/* Tony Khan Simulator — Tonight's to-do on Book (the checklist and the goals in one card) + Home's week rows.
   One list, built fresh from the game state, of everything that matters for booking this week. The Book screen shows
   it as a checklist (each item checked live against tonight's card, with a button that jumps to the fix); decisions in
   it go to the line outside your office (inbox.js), and Home's cards read it too.
   Groups: must    — skip it and it costs fans, morale or a promise ("Before you go live"; the go-live check reads these)
           chance  — optional, but it pays ("Chances tonight")
           mind    — risks on tonight's card ("Keep in mind")
           office  — deadlines that aren't on the card ("Front office")
   Each item: {id,g,i,h,d,s:[kind,text],a:[label,onclick,primary],gate,who:[ids],say:[[speaker,line]],where,chip(i)}
   Status kinds: ok (handled), b (not handled — blocks a clean go-live), w (worth a look), n (just so you know).
   Loaded after the main script. */
'use strict';
(function(){
const A_MUST='must',A_CH='chance',A_MIND='mind',A_OFF='office';
const L=w=>lastOf(w.name);
const card=()=>(S.card&&S.card.p)||[];
/* every segment a wrestler is in tonight */
function segs(id){const c=card();const out=[];c.forEach((sl,i)=>{if(!sl||!sl.d)return;let ids=[];
 if(sl.k==='match')ids=(sl.d.sides||[]).flat();else if(sl.k==='promo')ids=[sl.d.a,sl.d.b];else if(sl.k==='chal')ids=[sl.d.c];else if(sl.k==='xo')ids=[sl.d.a];
 if(ids.includes(id))out.push({i,k:sl.k,main:sl.k==='match'&&mLab(c,i).main,d:sl.d})});return out}
const onCardW=id=>segs(id).length>0;
const inMatchW=id=>segs(id).some(x=>x.k==='match');
/* the slot both wrestlers share, if any (sides don't matter) */
function together(a,b){return segs(a).find(x=>segs(b).some(y=>y.i===x.i))||null}
function against(a,b){return segs(a).find(x=>x.k==='match'&&x.d.sides&&(()=>{const si=x.d.sides.findIndex(s=>s.includes(a)),sj=x.d.sides.findIndex(s=>s.includes(b));return si>=0&&sj>=0&&si!==sj})())||null}
function segName(i){const c=card();const sl=c[i];if(!sl)return 'a segment';if(sl.k==='match'){const m=mLab(c,i);return m.main?'the main event':m.lab}return sl.k==='promo'?'a promo':'a segment'}
const emptyMatch=()=>card().findIndex(sl=>sl&&sl.k==='match'&&!sl.d);
const emptyPromo=()=>card().findIndex(sl=>sl&&sl.k==='promo'&&!sl.d);
const airingMatchSlots=c=>c.map((sl,i)=>sl?.k==='match'&&matchCanAir(sl.d)?i:-1).filter(i=>i>=0);
/* the same, plus the required matches still to be filled: the card can't air without them, so a booked main event already counts as one */
const plannedMatchSlots=c=>c.map((sl,i)=>sl?.k==='match'&&(sl.d?matchCanAir(sl.d):!sl.opt)?i:-1).filter(i=>i>=0);
const mainIdx=()=>{const c=card();for(let i=c.length-1;i>=0;i--)if(c[i]&&c[i].k==='match')return i;return -1};
/* the button that puts a wrestler on the card: their segment if booked, else an open match, else an open promo */
function bookBtn(id,label){const s=segs(id);if(s.length)return ['Open it',s[0].k==='promo'?`tcSeg(${s[0].i})`:`tcSeg(${s[0].i})`];
 const m=emptyMatch();if(m>=0)return [label||'Book them',`attnBookMatch(${m},'${id}')`];const p=emptyPromo();if(p>=0)return [label||'Book them',`attnBookPromo(${p},'${id}')`];return null}
/* steady wording per week, so scenes don't reshuffle on every render */
function pickS(arr,seed){if(!arr||!arr.length)return '';let h=0;const s=seed+'|'+AW();for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return arr[Math.abs(h)%arr.length]}
const fill=(t,v)=>t.replace(/\{(\w+)\}/g,(_,k)=>v[k]!=null?v[k]:'');
const lvK=l=>!l?'n':l.s==='y'?'ok':l.s==='m'?'w':l.s==='n'?'b':'n';
function moodW(m){return m>=80?'Thrilled':m>=65?'Happy':m>=50?'Restless':m>=35?'Unhappy':m>=20?'Angry':'Ready to walk'}
window.attnMood=moodW;

/* ---- what people say (templates; {A} {B} = names, {L}/{BL} = last names, {n} = a number) ---- */
const SAY={
 tp:{f:['{B} knows I\'m coming for that {T} title. Put us face to face before it\'s on the line.','I earned this shot. Let me tell {B} to their face what happens when I get it.'],h:['{B} has been hiding behind that {T} title. Give me a microphone and I\'ll drag them out.','Everyone\'s going to know {B}\'s days with the {T} title are numbered. Put me out there.']},
 deal_me:{f:['I signed here because you promised me main events. I\'m still owed {n}.','The contract says main events. I\'m not asking for a favor.'],h:['My contract says main events. I can read. Can you?','{n} more main events. It\'s in writing, so don\'t make me get the lawyers.']},
 deal_shot:{f:['There\'s a title match in my contract, and the clock is ticking.','You promised me a shot at the gold. I\'m holding you to it.'],h:['Read the fine print. I get my title shot, or I get my lawyer.','I want that title match on the card.']},
 deal_ppv:{f:['Every pay-per-view. That was the deal.','I\'m on every big show this year. That\'s what we agreed.'],h:['Every PPV. It\'s in writing, so don\'t get cute.','No PPV goes on without me. Read the contract.']},
 cc:{f:['Just a reminder: I don\'t lose clean. It\'s in my contract.'],h:['I decide how my matches end. Don\'t forget it.','You book me to lose, and we\'re going to have a problem.']},
 promise:{f:['You gave the fans your word. {B} and me, tonight.','Everyone was promised {B} and me. Let\'s not let them down.'],h:['Everyone knows what was promised. Don\'t make me remind you in public.','{B} and me. You said it, the fans heard it, so book it.']},
 title_idle:{f:['{n} weeks and this belt hasn\'t been on the line. People are calling it a prop.','I want to defend this title. Give me someone, anyone.'],h:['Nobody back there has earned a shot at my title. But if you insist...','{n} weeks without a defense? Maybe I\'m just that good. The fans don\'t see it that way.']},
 t_me:['Put me on last. Give me a match worth staying for.','I want the main event. Put your best on the other side of the ring.'],
 t_seg:['Get me out in front of that crowd. I can get them on their feet.','I brought my gear. Find me a spot on the card.'],
 t_wins:['I need wins, boss. The locker room is talking.','Let me win a few. I\'ll carry it from there.'],
 t_rest:['My body needs this week. You promised.','You told me I\'d get this week off. I\'m holding you to it.'],
 t_title:['That belt has my name on it. You said I\'d get my shot.','Title shot. You promised.'],
 t_vs:['Me and {B}. You said you\'d make it happen.','I want {B}. Nobody else.'],
 t_pair:['Me and {B}, together. Trust me on this one.','{B} and I click. Put us out there.'],
 t_team:['{B} and I are a team. Book us like one.','Me and {B}, side by side.'],
 t_avoid:['Keep {B} away from me. I mean it.','If {B} is in my segment, I\'m walking.'],
 t_ppv:['Just get me on the big show.','Put me on the pay-per-view. That\'s all I ask.'],
 tired:['I can go tonight. I\'m running on fumes, but I can go.','My legs are shot. Go easy on me this week.','I\'m beat up. One more war and something gives.'],
 exhausted:['I can barely get out of bed. I need a week off.','Doc says I could get hurt out there.'],
 unhappy:{f:['I\'m wasting away out here. Give me something to do.','I didn\'t come here to sit in catering.'],h:['I\'m the best thing on this roster and you\'re wasting me.','Use me right, or watch what happens.']},
 angry:{f:['I\'m done being patient. Use me or let me go.','Something has to change, and soon.'],h:['Fix this, or I fix it myself.','You keep disrespecting me. I\'ve got a microphone and I\'m not afraid to use it.']},
 walk:{f:['I\'m done. Get me out of here.'],h:['I\'m one bad week from walking out that door. Try me.']},
 hot:{f:['I\'m done talking about {BL}. Let\'s end this.','Every time I turn around, {BL} is there. Enough.'],h:['{BL} wants me? Then {BL} gets me.','I\'ll end {BL} whenever I feel like it. Maybe tonight.']},
 stale:['Me and {B}? The crowd has stopped caring. Finish it.','We\'ve been at this too long. Let\'s close it out.'],
 mitb:['This briefcase doesn\'t cash itself in.','Any night now. Any night.'],
 beef_hot:['{A} and {B} had to be pulled apart in catering. Nobody wants to be in that ring if they\'re in it together.','Security had to separate {A} and {B} after the last show. It\'s getting personal.'],
 beef_warm:['There\'s tension between {A} and {B}. Keep an eye on it.','{A} and {B} aren\'t speaking. It hasn\'t boiled over yet.'],
 agent_last:['Our client\'s deal is up after this show. We\'ve had calls. Make us an offer.','After this show, {A} is a free agent. Your move.'],
 agent_urgent:['{A}\'s deal is almost up. We need an answer soon.','Clock\'s running on {A}\'s contract. Let\'s get this done.'],
 agent_soon:['No rush, but we\'d like to talk about {A}\'s future in the next few weeks.','{A}\'s deal is up soon. Better to talk now than at the deadline.'],
 agent_fa:['{A} has other offers. If we don\'t hear from you this week, we sign elsewhere.'],
 net_goal:['This week, the network wants this: {n}.','Ratings meeting was blunt. They want this: {n}.'],
 net_mand:['We need this before {B}: {n}. It\'s not a request.','Reminder from upstairs: {n}, before {B}.'],
 chant:['{n} broke out during last week\'s show.','The forums are full of it: {n}']
};
const side=(set,w)=>Array.isArray(set)?set:(set[w&&w.al==='h'?'h':'f']||set.f);
const sayW=(key,w,v,seed)=>fill(pickS(side(SAY[key],w),key+(seed||w.id)),v||{});

/* ===================== THE LIST ===================== */
function attnItems(){if(!S||S.phase!=='season')return [];
 /* the weekly goal and chant are rolled lazily, the first time anyone looks */
 if(typeof weekTick==='function'&&(!S.goal||!S.goal.p||S.goal.p.w!==AW()||!S.chant||!S.chant.p||S.chant.p.w!==AW()))weekTick();
 const out=[];const sh=curShow();const mine=ownList('p');const c=card();const add=x=>{out.push(x);return x};

 /* ---------- before you go live ---------- */
 if(S.crisis&&typeof CRISES!=='undefined'&&CRISES[S.crisis.k]&&S.w[S.crisis.a]&&S.w[S.crisis.a].own==='p'){const C=CRISES[S.crisis.k];
  add({id:'crisis',g:A_MUST,i:C.i,h:`${C.good?'An opportunity':'A situation'}: ${C.t}`,d:`${S.w[S.crisis.a].name} is involved. It needs a decision before the show.`,s:['b','Waiting on you'],a:['Decide','openCrisis()',1],gate:false,who:[S.crisis.a],where:'🚨 Backstage'})}

 if(typeof PITCHES!=='undefined'&&S.pitch&&PITCHES[S.pitch.k]&&S.w[S.pitch.a]&&S.w[S.pitch.a].own==='p'){const p=S.pitch,P=PITCHES[p.k];const x=pCtx(p);let q='';try{q=pickS(P.text(x),'pitch'+p.a)}catch(e){}
  add({id:'pitch',g:A_MUST,i:'📨',h:P.head(x),d:'A request. Answer it this week, or they take silence as a no.',s:['b','Unanswered'],a:['Answer','openPitch()',1],who:[p.a],where:'🚪 Your office door',say:[[p.a,(q||'').replace(/^"|"$/g,'')]],request:p.a,askT:'Asking: '+P.head(x).replace(S.w[p.a].name+' ','')})}

 /* v531: a tournament starting tonight needs its field */
 tourPendingList().forEach(k=>{const D=TOURS[k];add({id:'tourpick'+k,g:A_MUST,i:D.i,h:`${D.n} starts tonight: pick your field`,d:`Choose the four ${oneDiv()?'wrestlers':D.g==='M'?'men':'women'} who enter. Their first matches go on tonight's card.`,s:['b','Not picked'],a:['Pick the four',`openTourPick('${k}')`,1],gate:false,where:null})});
 /* the weeks before: a heads-up, until the field is picked */
 Object.keys(TOURS).forEach(k=>{const D=TOURS[k];const first=tourFirst(D);const away=first-S.week;if(away<1||away>3||!tourCanPick(k))return;const t=tourState('p',k);
  add({id:'toursoon'+k,g:A_MIND,i:D.i,h:`The ${D.n} starts ${away===1?'next week':'in '+away+' weeks'}`,d:`Four ${oneDiv()?'wrestlers':D.g==='M'?'men':'women'} · ${D.rr?'round robin':'knockout'} · ${tourPrizeTxt('p',k)}. The bracket on Home shows the field as it stands: tap anyone to swap them.`,s:t.pick?['ok','Field picked']:['n','Week '+first],a:['See the bracket',`go('home')`,t.pick?0:1],gate:false,where:null})});

 /* promised and contracted matches due tonight */
 (typeof duePromises==='function'?duePromises():[]).forEach(pr=>{const A=S.w[pr.a],B=S.w[pr.b];if(!A||!B||A.own!=='p'||B.own!=='p')return;
  const on=c.filter(sl=>sl?.k==='match'&&matchCanAir(sl.d)&&inMatch(sl.d,pr.a,pr.b));
  const ok=on.some(sl=>promiseMatchFits(sl.d,pr));const noBelt=!ok&&on.length>0;const inj=A.inj||B.inj;
  add({id:'pr'+key(pr.a,pr.b),g:A_MUST,i:'📜',h:`${A.name} vs ${B.name} was ${pr.kind==='contract'?'signed':'promised'} for tonight`,d:promiseMissText(pr),
   s:inj?['w','One wrestler is out']:ok?['ok','Booked']:noBelt?['b',`Put the ${S.titles[pr.title]?.n||'promised'} title on the line`]:['b','No eligible match booked'],a:ok||inj||noBelt?null:['Book it',`feudBook('match','${pr.a}','${pr.b}')`,1],who:[pr.a,pr.b],where:"📜 The commissioner's desk",
   say:[[pr.a,sayW('promise',A,{B:B.name})]],chip:i=>{const sl=c[i],m=sl?.d;return sl?.k==='match'&&matchCanAir(m)&&inMatch(m,pr.a,pr.b)?(promiseMatchFits(m,pr)?['ok',`The ${pr.kind==='contract'?'contracted':'promised'} match`]:['w',"The promised title isn't on the line"]):null}});
 });

 /* contract perks with a deadline (main events, title shot, every PPV) */
 const matchSlots=airingMatchSlots(c),planned=plannedMatchSlots(c),main=planned[planned.length-1];
 if(typeof dealOwed==='function')dealOwed().forEach(({w,k})=>{if(w.inj)return;const d=w.deal;let ok=false,urgent=false,txt='';
  const booked=segs(w.id);
  const matches=booked.filter(x=>x.k==='match'&&matchCanAir(x.d));
  let askBooked;
  if(k==='me'){ok=matches.some(x=>x.i===main);urgent=d.me.need-d.me.got>=d.me.by-AW()+1;txt=ok?"Booked in tonight's main event":urgent?'Needs the main event tonight':'Outside the main event tonight'}
  else if(k==='shot'){
   const pp=(S.promises||[]).filter(pr=>pr.kind==='shot'&&pr.a===w.id&&pr.week>S.week).sort((a,b)=>a.week-b.week)[0];
   const challenge=booked.some(x=>x.k==='chal');
   /* The office settles personal assurances against its existing booking check. */
   askBooked=!!pp||challenge||booked.some(x=>x.k==='match'&&x.d.title);
   ok=challenge||matches.some(x=>x.d.title);urgent=AW()>=d.shot.by;
   if(ok)txt=challenge?'Title challenge booked tonight':'Title match booked tonight';
   else if(pp){const date=pp.ppv||'week '+pp.week;txt=AW()+pp.week-S.week<=d.shot.by?`Scheduled for ${date} · must air by the deadline`:`Scheduled for ${date} · after the contract deadline`}
   else txt=urgent?'Title match due tonight':'No title match booked tonight';
  }
  else if(k==='ppv'){if(!sh.ppv)return;ok=matches.length>0||booked.some(x=>x.k==='chal'||x.k==='xo'||x.k==='promo'&&promoHasSpeaker(x.d,w.id)&&(!x.d.b||!S.w[x.d.b]?.inj));urgent=true;txt=ok?'On the PPV card':'Off the PPV card'}
  const fix=ok?null:k==='me'&&mainIdx()>=0?['Open main event',`tcSeg(${mainIdx()})`]:bookBtn(w.id);
  add({id:'deal'+k+w.id,g:A_MUST,i:k==='me'?'⭐':k==='shot'?'🏆':'📺',h:`${w.name}'s contract: ${dealTermTxt(w,k).replace(/^\S+\s/,'')}`,d:contractBreachText(w),askBooked,
   s:ok?['ok',txt]:[urgent?'b':'w',txt],a:fix,who:[w.id],where:'📜 The fine print',say:[[w.id,sayW('deal_'+k,w,{n:k==='me'?d.me.need-d.me.got:''})]],request:w.id,askT:'Contract: '+dealTermTxt(w,k).replace(/^\S+\s/,''),
   chip:i=>{const s=segs(w.id).find(x=>x.i===i);if(!s)return null;if(k==='me')return s.i===main?['ok',`${L(w)}'s main-event clause`]:['w',`${L(w)} is owed the main event`];if(k==='shot')return (s.k==='chal'||s.k==='match'&&matchCanAir(s.d)&&s.d.title)?['ok',`${L(w)}'s title shot is booked`]:null;return s.k==='promo'&&!promoHasSpeaker(s.d,w.id)?null:['ok',`${L(w)}'s PPV clause`]}})});

 /* trials and promises from pitches */
 (S.trials||[]).forEach(t=>{const P=typeof PITCHES!=='undefined'&&PITCHES[t.k];const A=S.w[t.a];if(!P||!A||A.own!=='p'||(t.b&&!S.w[t.b]))return;const B=t.b&&S.w[t.b];
  const left=t.end-AW()+1,need=(t.need||1)-(t.have||0),must=need>=left;
  const sg=segs(t.a).filter(x=>x.k==='match'?matchSlots.includes(x.i):x.k==='promo'&&!A.inj&&(!x.d.b||!S.w[x.d.b]?.inj));
  const shares=(x,id)=>x.k==='match'?x.d.sides.some(sd=>sd.includes(id)):[x.d.a,x.d.b].includes(id);
  const counts=x=>{
   switch(t.goal){
    case 'seg': return !t.kind||x.k===t.kind&&(t.kind!=='promo'||promoHasSpeaker(x.d,t.a));
    case 'ppv': return sh.ppv;
    case 'pair': return B&&shares(x,B.id);
   }
   if(x.k!=='match')return false;
   const side=x.d.sides.find(sd=>sd.includes(t.a));
   switch(t.goal){
    case 'me': return planned.length>=3&&x.i===main;
    case 'wins': return !x.d.nc&&(x.d.sides[x.d.winner]||[]).includes(t.a);
    case 'title': return x.d.title===t.title;
    case 'vs': return B&&inMatch(x.d,t.a,B.id);
    case 'team': return B&&side.includes(B.id);
    default: return false;
   }
  };
  const conflict=t.goal==='rest'?sg.find(x=>x.k==='match'):t.goal==='avoid'?sg.find(x=>B&&shares(x,B.id)):null;
  const protective=t.goal==='rest'||t.goal==='avoid';
  const hit=sg.find(counts);
  const rating=t.min&&(t.goal==='seg'||t.goal==='team')?PSTAR(t.min):'';
  const ok=protective?!conflict:!!hit;
  const waiting=t.goal==='ppv'&&!sh.ppv;
  const txt=conflict?t.goal==='rest'?'Booked in a match during promised time off':`Booked in the same segment as ${B.name}`
   :protective?t.goal==='rest'?'Resting from matches tonight':`Kept away from ${B?.name||'their rival'} tonight`
   :hit?rating?`Eligible booking · needs ${rating} when it airs`:'Qualifying segment booked'
   :waiting?'Needs a PPV appearance':'No qualifying segment booked';
  let fix=conflict?['Open segment',`tcSeg(${conflict.i})`]:null;
  if(!ok&&!fix&&!waiting){
   if(t.goal==='me'&&mainIdx()>=0)fix=['Open main event',`tcSeg(${mainIdx()})`];
   else if(t.goal==='vs'&&B)fix=['Book it',`feudBook('match','${t.a}','${t.b}')`];
   else if(t.kind==='promo'&&emptyPromo()>=0)fix=['Book a promo',`attnBookPromo(${emptyPromo()},'${t.a}')`];
   else fix=bookBtn(t.a);
  }
  const k=waiting?'n':ok?(rating?'n':'ok'):conflict||must?'b':'w';
  const prog=t.goal==='rest'||t.goal==='avoid'?'':`${t.have||0}/${t.need} done · `;
  add({id:'trial'+t.a+t.k,g:A_MUST,i:'🧪',h:`${A.name}: ${t.txt}`,d:`${prog}${left<=1?'last week to hit it':`${left} weeks left`}${t.big?' · you promised':''}`,s:[k,txt],a:ok?null:fix,who:[t.a,t.b].filter(Boolean),where:'🎤 Promises you\'re keeping',
   say:[[t.a,fill(pickS(SAY['t_'+t.goal]||SAY.t_seg,'tr'+t.a),{B:B?B.name:''})]],request:t.a,askT:'Promised: '+t.txt,
   chip:i=>{if(conflict?.i===i)return ['b',t.goal==='rest'?`${L(A)} was promised time off`:`${L(A)} asked to avoid ${L(B)}`];
    const x=sg.find(x=>x.i===i);return x&&counts(x)?rating?['n',`Needs ${rating} for ${L(A)}'s promise`]:['ok',`Booked for ${L(A)}'s promise`]:null}})});

 /* your world title with no champion yet: crown it tonight or build to the next PPV (x.ask: a choice, not a warning). On PPV night, any
    belt you built to says how the feud stands */
 if(typeof inaugList==='function'&&typeof crownCan==='function'){const v=inaugList().filter(crownCan),bp=crownPpv(),on=t=>c.some(sl=>sl&&sl.k==='match'&&sl.d&&sl.d.title===t.id);
  const nt=v.map(t=>[t,crownNight(t)]).filter(x=>x[1]);
  nt.forEach(([t,x])=>{const sh1=x.k==='short',keep=sh1&&bp&&!x.sig;if(x.k==='ready')return;const net=S.mand&&S.mand.p&&S.mand.p.k==='newchamp'&&!S.mand.p.done&&S.mand.p.due<=S.week;
   add({id:'crn'+t.id,g:A_MUST,ask:1,i:'👑',h:sh1?`Feud at 🔥${x.h} of ${FIRST_HEAT}: not quite there`:`Feud at 🔥${x.h}, but it needs a clean finish`,
    d:sh1?`${t.n} title: ${x.sig?'the match is signed for tonight, so crown':'crown'} a champion tonight without the bonus (Prestigious belt, +${fmtFans(FIRST_FANS)} fans, a star made)${keep?`, or keep building to ${bp.n}`:''}.`:`${t.n} title: win it clean and the belt starts Prestigious.`,
    s:['n',''],gate:false,acts:[x.m?sh1?null:['Open the match',`crownBook('${t.id}')`,1]:['Crown tonight',`roadCrownNow('${t.id}')`,!keep,keep?'A champion now, without the bonus.':''],keep?['Keep building',`roadKeep('${t.id}')`,0,`The match moves to ${bp.n}, ${bp.w-S.week} week${bp.w-S.week>1?'s':''} away, for another shot at the bonus.${net?` Misses the network's deadline (−${fmtFans(MAND_MISS)} fans) unless another belt is crowned tonight.`:''}`]:null].filter(Boolean),where:'🏆 The champions'})});
  const nx=nt.some(([t])=>crownMain(t))||crownAsked()?null:crownNext();
  if(nx)add({id:'inaug',g:A_MUST,ask:1,i:'👑',h:`Your ${nx.n} title needs its first champion`,d:'',
   s:['n',''],gate:false,acts:crownActs(nx,bp),where:'🏆 The champions'});
  const cr=v.filter(on);if(cr.length)add({id:'crowned',g:A_MUST,i:'👑',h:`Crowning a champion: ${cr.map(t=>t.n).join(', ')}`,d:'The winner tonight is the first.',s:['ok','On the card'],gate:false,where:'🏆 The champions',
   chip:i=>{const d=c[i]&&c[i].d;return d&&c[i].k==='match'&&d.title&&cr.some(t=>t.id===d.title)?['ok','Crowns a champion']:null}})}

 /* v193: the title picture — earned shots coming up soon that still need their feud built */
 if(typeof tpList==='function')tpList().forEach(e=>{if(!tpNeedsBuild(e))return;const C=e.champ[0];const tg=together(e.a,C.id);const behind=e.heat+TP_PACE*e.in<TP_READY;const ep=emptyPromo();
  add({id:'tp'+e.a+e.title,g:A_CH,i:'🏹',h:`Build ${e.w.name} vs ${C.name}`,d:`${e.lab}: ${e.t.n} title ${e.ppv?'at '+e.ppv:'by week '+e.week}, ${e.in} week${e.in>1?'s':''} away. Heat 🔥${Math.round(e.heat)} — aim for ${TP_READY} before the night. A face-to-face promo builds it without giving the match away.`,
   s:tg?['ok','Together tonight']:[behind?'w':'n',behind?'Running out of time — not together tonight':'Not together tonight'],a:tg?null:[ep>=0?'Book a promo':'Book a match',ep>=0?`feudBook('promo','${e.a}','${C.id}')`:`feudBook('match','${e.a}','${C.id}')`],
   who:[e.a,C.id],where:'🏹 The title picture',say:[[e.a,sayW('tp',e.w,{B:C.name,T:e.t.n})]],
   chip:i=>segs(e.a).some(x=>x.i===i)&&segs(C.id).some(x=>x.i===i)?['ok',`Building to the ${e.t.n} title`]:null})});

 /* titles going stale — v186: one row for all of them, under Keep in mind, led by the most overdue */
 {const st=Object.entries(S.titles||{}).map(([tid,t])=>{if(!t.holders.length)return null;const H=S.w[t.holders[0]];if(!H||H.own!=='p'||H.inj||t.last==null||titleIdle(t)<4)return null;
   const s=c.findIndex(sl=>sl&&sl.k==='match'&&sl.d&&sl.d.title===tid);return {tid,t,H,wk:titleIdle(t),s,hs:segs(H.id).find(x=>x.k==='match')}}).filter(Boolean).sort((a,b)=>b.wk-a.wk);
  if(st.length){const open=st.filter(x=>x.s<0);const top=open[0]||st[0];const one=st.length===1;
   const who=x=>x.t.holders.map(id=>S.w[id]?L(S.w[id]):'').join(' & ');
   const fix=!open.length?null:top.hs?['Put it on the line',`tcSeg(${top.hs.i})`]:bookBtn(top.H.id,'Book a defense');
   add({id:'idle',g:A_MIND,i:'🏆',h:one?`${top.t.n} title: ${top.wk} weeks without a defense`:`${st.length} titles need defending`,
    d:one?idleSay(top.t):`Most overdue: ${open.map(x=>`${x.t.n} (${x.wk} wks)`).slice(0,3).join(', ')||'none tonight'}. ${esc(top.t.n)}: ${idleSay(top.t)}`,
    s:!open.length?['ok',one?`Defended tonight in ${segName(top.s)}`:'All defended tonight']:open.length<st.length?['w',`${st.length-open.length} of ${st.length} defended tonight`]:top.hs?['w',`${who(top)} ${top.t.holders.length>1?'are':'is'} booked, but the ${top.t.n} title isn't on the line`]:['w',`${who(top)} ${top.t.holders.length>1?'aren\'t':'isn\'t'} on the card`],
    a:fix,gate:false,who:st.flatMap(x=>x.t.holders),where:'🏆 The champions',
    rows:st.map(x=>({t:x.t.n,wk:x.wk,ok:x.s>=0,a:x.s>=0?null:x.hs?['Defend',`tcSeg(${x.hs.i})`]:bookBtn(x.H.id,'Defend')})),
    say:open.slice(0,2).map(x=>[x.H.id,sayW('title_idle',x.H,{n:x.wk})]),chip:i=>st.some(x=>x.s===i)?['ok','Title defense']:null})}}

 /* contracts ending after this show — the go-live contract check already stops you, so this doesn't double up */
 mine.filter(w=>w.con<=1).forEach(w=>{const blk=w.neg&&w.neg.no>AW();
  add({id:'conlast'+w.id,g:A_MUST,i:'✍️',h:`${w.name}'s contract ends after this show`,d:`${conStakes(w)?conStakes(w)+' ':''}Re-sign them now or they become a free agent. ${blk?'They walked away from talks — re-signing means paying their price.':`They want about ${moSal(askSal(w))}.`}`,s:S.conAck&&S.conAck.wk===AW()&&S.conAck.ids.includes(w.id)?['ok','Letting them go']:['b','Not re-signed'],
   a:blk?[`Re-sign ${money(resignCost(w))}`,`attnResign('${w.id}')`,1]:['Negotiate',`attnNeg('${w.id}')`,1],gate:false,who:[w.id],where:'📞 On the phone',say:[[`${w.name}'s agent`,sayW('agent_last',w,{A:w.name})]]})});

 /* network mandate, due tonight */
 const md=S.mand&&S.mand.p;
 if(md&&!md.done&&typeof MANDS!=='undefined'&&MANDS[md.k]){
  const due=md.due<=S.week,relief=mandRelief(md);
  const l=relief?null:mandLive(md);
  const timing=due?'Due tonight':`${md.due-S.week} week${md.due-S.week>1?'s':''} left, by ${md.ppv}`;
  const terms=relief?MAND_RELIEF:`Miss an active mandate and you lose ${fmtFans(MAND_MISS)} fans.`;
  const how=!relief&&l?.s!=='y'?mandHow(md):'';
  add({id:'mand',g:due&&!relief?A_MUST:A_CH,i:'📺',h:`Network mandate: ${MANDS[md.k].n}`,d:`${timing} · +${money(md.cash)} and +${fmtFans(md.fans)} fans. ${terms}${how?' '+how:''}`,
   s:relief?['n','May be called off']: [lvK(l),l?.t||''],a:null,gate:due&&!relief,where:'📺 The network',say:[['Network executive',fill(pickS(SAY.net_mand,'mand'),{n:MANDS[md.k].n.toLowerCase(),B:md.ppv||'the deadline'})]]});
 }

 /* ---------- chances tonight ---------- */
 /* v232: Blood & Guts is once a year — heads-up three weeks out, and a nudge on the night */
 if(typeof BNG_WEEK!=='undefined'&&S.week<=BNG_WEEK&&BNG_WEEK-S.week<=3){const away=BNG_WEEK-S.week;
  const on=(S.card.p||[]).some(sl=>sl&&sl.k==='match'&&sl.d&&sl.d.stip==='bng');
  add({id:'bng',g:away?A_MIND:A_CH,i:'🩸',h:away?`Blood & Guts is ${away===1?'next week':'in '+away+' weeks'}`:'Tonight is Blood & Guts',
   d:away?`Week ${BNG_WEEK}: two rings, one double cage, and it only happens once a year. It costs about ${money(stipPrice('bng','p'))}, so keep money in the bank. Book a trios or 8-man war between two factions with real heat — start building it now.`:`The only Blood & Guts of the year. Book one trios or 8-man match with the Blood & Guts stipulation (${money(stipPrice('bng','p'))}) — the hotter the war, the bigger the payoff. Whatever the bank can't cover, the network fronts and takes back out of your TV deal.`,
   s:away?['n','Week '+BNG_WEEK]:on?(typeof bgAdvEst==='function'&&bgAdvEst('p')>0?['ok',`Booked · 🏦 network fronts up to ${money(bgAdvEst('p'))}`]:['ok','Booked']):['w','Not on the card'],a:null,where:'📺 The network'})}
 const g=S.goal&&S.goal.p;
 if(g&&g.w===AW()&&!g.done&&typeof GOALS!=='undefined'&&GOALS[g.k]){const l=goalLive(g.k);
  add({id:'goal',g:A_CH,i:GOALS[g.k].i,h:`This week's goal: ${GOALS[g.k].n}`,d:`+${money(goalCash(g))} and +${fmtFans(g.fans)} fans`,s:[lvK(l),l&&l.t||''],a:null,where:'📺 The network',
   say:[['Network executive',fill(pickS(SAY.net_goal,'goal'),{n:GOALS[g.k].n.toLowerCase()})]]})}
 const ch=S.chant&&S.chant.p;
 if(ch&&ch.w===AW()&&!ch.hit&&S.w[ch.id]&&S.w[ch.id].own==='p'&&!S.w[ch.id].inj){const w=S.w[ch.id];const on=onCardW(w.id);
  add({id:'chant',g:A_CH,i:'📣',h:`The crowd is chanting for ${w.name}`,d:`Put them anywhere on the card for a pop: +${CHANT_ST>=.5?'½':'¼'}★, popularity and fans.`,s:on?['ok','On the card']:['w','Not on the card'],a:on?null:bookBtn(w.id,'Book them'),who:[w.id],where:'📣 The fans',
   say:[['Fan forums',fill(pickS(SAY.chant,'chant'),{n:ch.t})]],chip:i=>segs(w.id).some(x=>x.i===i)?['ok','The crowd gets its wish']:null})}
 /* Money in the Bank */
 if(S.mitb)Object.keys(S.mitb).forEach(id=>{const w=S.w[id];if(!w||w.own!=='p')return;
  const x=mitbRead(w),last=mitbShowsLeft(w)===1;
  add({id:'mitb'+id,g:A_CH,i:'💼',h:`${w.name} holds Money in the Bank`,d:[mitbTime(w),x.d].filter(Boolean).join('. '),
   s:last&&x.s[0]==='n'?['w',x.s[1]]:x.s,a:null,who:[id],where:'💼 The briefcase',say:[[id,sayW('mitb',w)]]});
 });

 /* ---------- keep in mind ---------- */
 /* v718: crowds that keep slipping — one row, led by the longest slide, with what each of them wants */
 if(typeof fbSliding==='function'){const sl=fbSliding('p');if(sl.length){const top=sl[0];const nm=g=>FG_N[g];
  const gs=sl.map(x=>x.g);const feeds=i=>{const sv=c[i];if(!sv||!sv.d)return [];try{return sv.k==='match'?fbMatchGroups(sv.d):sv.k==='promo'?fbPromoGroups(sv.d):[]}catch(e){return []}};
  add({id:'slide',g:A_MIND,i:'📉',h:sl.length===1?`${nm(top.g)}: down ${-top.n} shows in a row`:`${sl.length} crowds slipping: ${sl.map(x=>`${nm(x.g)} (${-x.n})`).join(', ')}`,
   d:sl.length===1?`${fbSgn(top.sum)} over those shows. They want ${fbWant(top.g)}.`:sl.map(x=>`${nm(x.g)} want ${fbWant(x.g)}.`).join(' '),
   a:['See your crowds','fbCoverHelp()'],gate:false,where:'📉 Your crowds',
   chip:i=>{const f=feeds(i).filter(g=>gs.includes(g));return f.length?['ok',`Feeds the ${f.map(nm).join(' & ')}`]:null}})}}
 {const seen=new Set();for(let i=0;i<mine.length;i++)for(let j=i+1;j<mine.length;j++){const v=beefOf(mine[i].id,mine[j].id);if(v<25)continue;const A=mine[i],B=mine[j];const tg=together(A.id,B.id);
  add({id:'beef'+key(A.id,B.id),g:A_MIND,i:'☢️',h:`Real heat backstage: ${A.name} and ${B.name}`,d:v>=BEEF_MIN?'Putting them in a ring together could turn ugly.':'Simmering. Keep them apart and it cools off.',
   s:tg?[v>=BEEF_MIN?'b':'w',`Together in ${segName(tg.i)}`]:['ok','Kept apart'],a:tg?['Open it',tg.k==='promo'?`tcSeg(${tg.i})`:`tcSeg(${tg.i})`]:null,gate:false,who:[A.id,B.id],where:'☢️ Catering',
   say:[['Locker room whispers',fill(pickS(v>=BEEF_MIN?SAY.beef_hot:SAY.beef_warm,'beef'+key(A.id,B.id)),{A:A.name,B:B.name})]],chip:i=>tg&&tg.i===i?[v>=BEEF_MIN?'b':'w',`Real heat: ${L(A)} & ${L(B)}`]:null})}}
 /* worn down */
 {const tired=mine.filter(w=>!w.inj&&sta(w)<100-FAT_OK);const ex=tired.filter(w=>staWord(sta(w))==='Exhausted');const onT=tired.filter(w=>inMatchW(w.id));
  if(tired.length)add({id:'tired',g:A_MIND,i:'🔋',h:onT.length?`Worn down and booked to wrestle: ${onT.map(L).join(', ')}`:`Worn down: ${tired.slice(0,4).map(L).join(', ')}`,d:ex.length?`${ex.map(w=>w.name).join(', ')} ${ex.length>1?'are':'is'} exhausted: rest them or risk an injury.`:tiredSafe()?'Tired wrestlers work a little slower. Exhaustion raises injury risk.':'Tired wrestlers work a little slower and have a small injury risk.',
   s:ex.some(w=>inMatchW(w.id))?['w',`${ex.filter(w=>inMatchW(w.id)).map(L).join(', ')} wrestling exhausted`]:onT.length?['w','A little slower tonight']:['ok','No worn-down wrestler booked to wrestle'],a:null,gate:false,who:tired.map(w=>w.id),where:'🩹 The trainer\'s room',
   say:tired.slice(0,3).map(w=>[w.id,fill(pickS(staWord(sta(w))==='Exhausted'?SAY.exhausted:SAY.tired,'tired'+w.id),{})])})}
 /* unhappy, and not already asking for something */
 {const asking=new Set(out.filter(x=>x.request).map(x=>x.request));
  mine.filter(w=>!w.inj&&w.mor<45&&!asking.has(w.id)).sort((a,b)=>a.mor-b.mor).slice(0,4).forEach(w=>{const on=onCardW(w.id);const tier=w.mor<20?'walk':w.mor<35?'angry':'unhappy';
   add({id:'mor'+w.id,g:A_MIND,i:'😒',h:`${w.name} is ${moodW(w.mor).toLowerCase()}`,d:`${w.mor<SIT_MOR?'Could go off-script in a match. ':''}A win, a main event spot or a sit-down interview helps.`,s:on?['n','On the card tonight']:['w','Not on the card'],a:on?null:bookBtn(w.id,'Book them'),who:[w.id],where:'🚶 The hallway',
    say:[[w.id,sayW(tier,w)]],chip:i=>w.mor<SIT_MOR&&segs(w.id).some(x=>x.i===i&&x.k==='match'&&matchCanAir(x.d)&&matchSituationEligible(x.d))?['w',`${L(w)} may go off-script`]:null})})}
 /* creative control on tonight's card — v195: talk them round before the show */
 mine.filter(w=>typeof ccOn==='function'&&ccOn(w)&&!w.inj).forEach(w=>{const s=segs(w.id).find(x=>x.k==='match');if(!s)return;const m=s.d;
  const pinned=(m.sides.flat().length>=3&&typeof pinOf==='function')?pinOf(m)===w.id:!(m.sides[m.winner]||[]).includes(w.id);const win=!pinned;
  const deal=!win&&typeof ccHeld==='function'&&ccHeld(m,w);
  add({id:'cc'+w.id,g:win||deal?A_MIND:A_MUST,i:'🪑',h:`${w.name} has creative control`,d:win?'They won\'t agree to lose — booked to win, so no problem.':deal?`They've agreed to do the job: ${m.ccOk[w.id].t}.`:'Booked to lose. Offer them something — a protected finish, a big win later, or their win back — or expect a fight over the finish.',
   s:win?['ok','Booked to win']:deal?['ok','Agreed to the finish']:['b','Booked to lose — no deal yet'],a:win||deal?null:['Talk to them',`ccTalk(${s.i},'${w.id}')`,1],gate:false,who:[w.id],where:'📜 The fine print',say:[[w.id,sayW('cc',w)]],
   chip:i=>i===s.i&&!win?(deal?['ok',`${L(w)} agreed to the finish`]:['w',`${L(w)} has creative control`]):null})});
 /* wins promised for doing a job */
 (S.ccOwe||[]).forEach(x=>{const w=S.w[x.a];if(!w||w.own!=='p')return;const B=x.b&&S.w[x.b];const left=x.by-AW();const due=left<=0;
  const sg=segs(w.id).filter(z=>z.k==='match'&&matchCanAir(z.d)&&!z.d.nc);
  const qualifies=z=>AW()>x.made&&(z.d.sides[z.d.winner]||[]).includes(w.id)&&(x.k==='big'
   ?sh.ppv||planned.length>=3&&z.i===main
   :B&&z.d.sides.some((sd,i)=>i!==z.d.winner&&sd.includes(B.id)));
  const ok=sg.some(qualifies);
  const status=w.inj?(due?'Injured · deadline is tonight':'Injured · deadline still applies'):due?'No qualifying win booked':'No qualifying win booked tonight';
  const fix=ok||w.inj?null:x.k==='back'&&B?.own==='p'?['Book it',`feudBook('match','${w.id}','${B.id}')`]:bookBtn(w.id);
  add({id:'ccowe'+w.id,g:due?A_MUST:A_MIND,i:'🤝',h:`${w.name} is owed ${ccOweLabel(x)}`,d:`${due?'Tonight is the deadline':`${left+1} shows left, through week ${wkOf(x.by)}`}. ${contractBreachText(w)}`,
   s:ok?['ok','Qualifying win booked']:[due?'b':w.inj?'w':'n',status],a:fix,gate:due,who:[w.id].concat(B?[B.id]:[]),where:'📜 The fine print',request:w.id,askT:'Owed: '+ccOweLabel(x),
   say:[[w.id,x.k==='big'?'I did the job for you. Now I want my moment.':`I laid down for ${B?B.name:'them'}. You said I'd get it back.`]],chip:i=>sg.some(z=>z.i===i&&qualifies(z))?['ok',`Booked to pay ${L(w)} back`]:null})});

 /* feuds going stale */
 let nStale=0;const isHot=()=>false;
 for(const k of Object.keys(S.heat).sort((x,y)=>{const fx=S.fs&&S.fs[x],fy=S.fs&&S.fs[y];return (fx?fx.start:1e9)-(fy?fy.start:1e9)})){const f=S.fs&&S.fs[k];if(isHot(k)||nStale>=2)continue;const [a,b]=k.split('|');const A=S.w[a],B=S.w[b];if(!f||f.paid||!A||!B||A.own!=='p'||B.own!=='p'||S.heat[k]<FEUD_BREW)continue;const age=AW()-f.start;if(!f.stale&&age<5)continue;const left=8-age;nStale++;
  add({id:'stale'+k,g:A_MIND,i:'🥱',h:`${A.name} vs ${B.name} ${f.stale?'has gone stale':`goes stale in ${Math.max(1,left)} week${left===1?'':'s'}`}`,d:f.stale?'Blow it off on TV (any stale feud can be), pay it off at a PPV, or freshen it with a gimmick match.':'Pay it off at a PPV, or keep it fresh with a big TV moment — a gimmick match, or taking it to the next level.',s:against(a,b)?['ok','On tonight\'s card']:['n','Not tonight'],a:null,gate:false,who:[a,b],where:'🥱 The crowd is restless',
   say:[[a,fill(pickS(SAY.stale,'stale'+k),{B:B.name})]]})}

 /* ---------- front office ---------- */
 /* v185: a roster that's running thin — expired deals and walkouts add up quietly */
 {const full=(S.draft&&S.draft.rounds)||24;const n=mine.length;
  if(n<Math.round(full*.75)){
   const nW=mine.filter(w=>w.g==='F').length,nM=n-nW;
   const thin=oneDiv()?'':[nM<6?`${nM} men`:'',nW<4?`${nW} women`:''].filter(Boolean).join(' and ');
   add({id:'thin',g:A_OFF,i:'📋',h:`Your roster is down to ${n} wrestler${n===1?'':'s'}`,
    d:`${thin?`You have ${thin} on the roster. `:''}A smaller roster gives you fewer options when wrestlers need a rest.`,
    s:['w','Limited roster depth'],a:['Browse free agents',"closeModal();rf='fa';go('roster')"],gate:false,where:'📋 The locker room',
    say:[['Your assistant',`We're down to ${n} wrestlers. A few signings would give us more room to rotate.`]]})}}
 (typeof conWatch==='function'?conWatch():[]).filter(w=>w.con>1).forEach(w=>{const blk=w.neg&&w.neg.no>AW();
  add({id:'con'+w.id,g:A_OFF,i:'✍️',h:`${w.name}'s contract ends ${conWhen(w)}`,d:(conStakes(w)?conStakes(w)+' ':'')+(blk?`They walked away from talks — back at the table week ${wkOf(w.neg.no)}.`:`They want about ${moSal(askSal(w))}.${(typeof negMoodTip==='function'?negMoodTip(w):'')} Talks get pricier near the deadline.`),
   s:[w.con<=CON_URGENT?'w':'n',conTxt(w)],a:blk?[`Re-sign ${money(resignCost(w))}`,`attnResign('${w.id}')`]:['Negotiate',`attnNeg('${w.id}')`],gate:false,who:[w.id],where:'📞 On the phone',say:[[`${w.name}'s agent`,sayW(w.con<=CON_URGENT?'agent_urgent':'agent_soon',w,{A:w.name})]]})});
 Object.values(S.w).filter(w=>typeof onMarket==='function'&&onMarket(w)&&!w.cw&&faLeft(w)===1&&w.pop>=55).sort((a,b)=>b.pop-a.pop).slice(0,3).forEach(w=>{
  add({id:'fa'+w.id,g:A_OFF,i:'🆕',h:`Last week to sign ${w.name}`,d:`Free agent · POP ${Math.round(w.pop)} · signs for ${money(signCost(w))}`,s:['w','Gone after this week'],a:['See them',`showW('${w.id}')`],gate:false,who:[w.id],where:'🆕 The free-agent market',say:[[`${w.name}'s agent`,sayW('agent_fa',w,{A:w.name})]]})});
 /* v186: a big name just hit the market — said the week they arrive, not only on their last week */
 {const arr=Object.keys(S.faNew||{}).filter(id=>S.faNew[id]===AW()).map(id=>S.w[id]).filter(w=>w&&onMarket(w)&&!w.cw&&w.pop>=70).sort((a,b)=>b.pop-a.pop);
  if(arr.length){const w=arr[0];
   add({id:'arrive',g:A_OFF,i:'🆕',h:arr.length>1?`Big names on the market: ${arr.map(x=>x.name).join(', ')}`:`${w.name} just hit the market`,d:`${arr.map(x=>`${x.name} · POP ${Math.round(x.pop)} · ${faLeft(x)} week${faLeft(x)===1?'':'s'} to decide`).join(' · ')}. Stars want an offer — money plus promises — and ${S.rival||'the rival'} can bid too.`,
    s:['n','New this week'],a:['See them',`showW('${w.id}')`],gate:false,who:arr.map(x=>x.id),where:'🆕 The free-agent market',say:[[`${w.name}'s agent`,`${w.name} is a free agent as of this week. We're taking offers.`]]})}}
 {const n=(S.injq||[]).filter(q=>S.w[q.id]&&S.w[q.id].own==='p'&&S.w[q.id].inj>0).length;if(n)add({id:'med',g:A_OFF,i:'🚑',h:`${n} medical decision${n>1?'s':''} waiting`,d:'Let it heal, rush them back, or send them for surgery.',s:['w','Undecided'],a:['Decide','openBrief()'],gate:false,where:null})}
 {const T=S.tamp||{};const n=typeof tampOpen==='function'?tampOpen().length:Object.keys(T).filter(id=>S.w[id]&&S.w[id].own==='p'&&!T[id].let&&!T[id].calm).length;if(n)add({id:'tamp',g:A_OFF,i:'🕵️',h:`${n} tampering rumor${n>1?'s':''}`,d:'The rival is courting someone on your roster.',s:['w','Undecided'],a:['Decide','openBrief()'],gate:false,where:null})}
 if(typeof ocOfferLive==='function'&&ocOfferLive())add({id:'ocoffer',g:A_OFF,i:'📝',h:'Someone impressed in your open challenge',d:'They\'re waiting outside your office.',s:['w','Undecided'],a:['Decide','openBrief()'],gate:false,where:null});
 /* v759: feuds that need a direction, and a directed feud's ending when the two meet tonight (feuddir.js) */
 if(typeof fdAttn==='function')try{fdAttn(add,{against})}catch(e){console.warn(e)}
 /* a chance is never a blocker: "not yet" there is just worth a look */
 out.forEach(x=>{if(x.g===A_CH&&x.s&&x.s[0]==='b')x.s=['w',x.s[1]]});
 /* v322: a request you said yes to at your office door (inbox.js) sits on top until it's on tonight's card */
 const ak=S.asks||{};out.forEach(x=>{const r=ak[x.id];if(!r||r.w!==AW()||r.a!=='y'||!x.s||(x.askBooked??(x.s[0]==='ok')))return;x.g=A_MUST;x.gate=false;x.s=['b','You told them yes — not on the card yet'];if(!x.a&&/^stale/.test(x.id)&&x.who&&x.who[1])x.a=['Book it',`feudBook('match','${x.who[0]}','${x.who[1]}')`,1]});
 return out}
window.attnItems=attnItems;window.sayW=sayW;

/* ===================== BOOKING SCREEN ===================== */
const GRP=[[A_MUST,'Before you go live'],[A_CH,'Chances tonight'],[A_MIND,'Keep in mind'],[A_OFF,'Front office']];
let OPEN=null;
function stHtml(s){if(!s||!s[1])return '';const k=s[0];return ` · <span class="${k==='ok'?'good':k==='b'?'bad':k==='w'?'warnt':'muted'}">${k==='ok'?'✓ ':k==='b'?'✗ ':''}${esc(s[1])}</span>`}
/* a choice's button ([label, onclick, gold, what it gets you]). Two good choices look alike: neither is gold, and each says its own upside */
function actHtml(a){const b=`<button class="mini ${a[2]?'on':''}" onclick="${a[1]}">${esc(a[0])}</button>`;return a[3]?`<span class="atact">${b}<small>${esc(a[3])}</small>${(a[4]||[]).map(([k,v])=>`<small><em>${esc(k)}</em>${esc(v)}</small>`).join('')}</span>`:b}
window.actHtml=actHtml;
function rowHtml(x){return `<div class="atr ${x.s&&x.s[0]==='b'?'bad':''}${x.acts?' ask':''}"><div class="atb"><b>${x.i} ${esc(x.h)}</b>${x.d||x.s&&x.s[1]?`<div class="tiny muted">${esc(x.d)}${x.d?stHtml(x.s):stHtml(x.s).replace(/^ · /,'')}</div>`:''}</div>${x.a?`<button class="mini ${x.a[2]?'on':''}" onclick="${x.a[1]}">${esc(x.a[0])}</button>`:''}${x.acts&&x.acts.length?`<div class="atacts">${x.acts.map(actHtml).join('')}</div>`:''}</div>`}
function attnPanel(){if(!S||S.phase!=='season'||typeof mpLockedQuiet==='function'&&mpLockedQuiet())return '';let l;try{l=attnItems()}catch(e){console.warn(e);return ''}
 if(!OPEN)OPEN={more:false,later:false,[A_MUST]:true,[A_CH]:true,[A_MIND]:true,[A_OFF]:true};
 /* on top: only what still blocks a clean go-live. Everything else waits behind one dropdown. */
 const top=l.filter(x=>x.g===A_MUST&&x.s[0]==='b');
 /* the card's empty slots show on the Book screen itself; with any left, the panel doesn't call the show ready */
 const open=((S.card&&S.card.p)||[]).some(sl=>sl&&!slotFull(sl)&&!sl.opt&&(sl.k==='match'||sl.k==='promo'));const G=goalRows();
 /* the goals have their own lines, so the checklist never repeats them. A mandate that's red on top isn't a goal as well */
 let gr=G.rows;const ask=l.filter(x=>x.ask);
 if(top.some(x=>x.id==='mand'))gr=gr.filter(x=>x.k!=='mand');
 const rest=l.filter(x=>x.ask||x.g===A_MUST&&x.s[0]==='b'?false:!['mand','goal','chant'].includes(x.id));
 const subOf=(g,xs)=>g===A_MUST?'Other commitments':g===A_CH?`${xs.filter(x=>x.s[0]==='ok').length} of ${xs.length} taken`:g===A_MIND?'Risks on tonight\'s card':'Deadlines that aren\'t on the card';
 const secs=GRP.map(([g,t])=>{const xs=rest.filter(x=>x.g===g);if(!xs.length)return '';
  return `<details class="atg" ${OPEN[g]?'open':''} ontoggle="attnOpen('${g}',this.open)"><summary><span>${t}</span><span class="tiny muted">${subOf(g,xs)}</span></summary><div class="atl">${xs.map(rowHtml).join('')}</div></details>`}).join('');
 return `<div class="card attn todo"><div class="row sb"><div class="h small" style="margin:0">Tonight's to-do</div>${top.length?`<span class="tg bad">${top.length} checklist alert${top.length===1?'':'s'}</span>`:open?'':'<span class="tg good">Card filled</span>'}</div>
 <div class="tdb">${top.length?`<div class="atl attop">${top.map(rowHtml).join('')}</div>`:''}${ask.length?`<div class="atl atask">${ask.map(rowHtml).join('')}</div>`:!top.length&&open&&!gr.length?'<div class="muted tiny" style="margin-top:6px">Fill the remaining required slots.</div>':''}
 ${goalsHtml(gr,G)}
 ${rest.length?`<details class="atmore" ${OPEN.more?'open':''} ontoggle="attnOpen('more',this.open)"><summary><span>Everything else</span><span class="tiny muted">${rest.length} more</span></summary>${secs}</details>`:''}</div>
 <div class="tiny muted" style="margin-top:8px"><a href="#" class="icl" onclick="openBrief();return false" style="color:var(--gold2)">📰 See your week's news ›</a></div></div>`}
window.attnPanel=attnPanel;
window.attnOpen=(g,o)=>{if(OPEN)OPEN[g]=o};
/* chips on each segment of the running order: promises it keeps or breaks, heat, creative control */
window.attnChips=function(i){let l;try{l=attnItems()}catch(e){return ''}const out=[];l.forEach(x=>{if(!x.chip)return;let c=null;try{c=x.chip(i)}catch(e){}if(c)out.push(c)});
 return out.map(([k,t])=>`<span class="tg ${k==='ok'?'good':k==='b'?'bad':k==='w'?'warnt':'muted'}">${k==='ok'?'✓ ':k==='b'?'✗ ':''}${esc(t)}</span>`).join('')};
/* what a wrestler is asking for or was promised (wrestler cards, the picker) */
window.attnAsk=function(id){const m=attnAskMap();return m.get(id)||null};
window.attnAskMap=function(){const m=new Map();let l=[];try{l=attnItems()}catch(e){}l.forEach(x=>{if(x.request&&!m.has(x.request))m.set(x.request,{open:x.id==='pitch',t:x.askT||x.h})});return m};
/* go-live check: anything in "Before you go live" still open (contracts and crises have their own checks) */
let OK_WK=-1,okCard='',pendingCard='';
window.attnGate=function(){pendingCard=JSON.stringify(S.card.p.map(sl=>[sl.k,sl.d?.type,sl.d?.a,sl.d?.b,sl.d?.sides,sl.d?.winner,sl.d?.stip,sl.d?.fin,sl.d?.title,sl.d?.ri,sl.d?.chaos]));
 if(OK_WK===AW()&&okCard===pendingCard)return false;let l;try{l=attnItems()}catch(e){return false}const bad=l.filter(x=>x.g===A_MUST&&x.s[0]==='b'&&x.gate!==false);if(!bad.length)return false;
 openModal(`<div class="h mhd">Before you go live</div><p class="muted" style="margin-top:0">${bad.length===1?'One thing on your checklist is still open:':`${bad.length} things on your checklist are still open:`}</p>${bad.map(rowHtml).join('')}
 <button class="btn" onclick="closeModal()">Fix it first</button><button class="btn sec" onclick="attnGoAnyway()">Go live anyway</button>`);return true};
window.attnGoAnyway=function(){OK_WK=AW();okCard=pendingCard;closeModal();goLive()};
window.attnBookMatch=function(i,id){closeModal();if(typeof openMatchWith==='function')openMatchWith(i,id)};
window.attnBookPromo=function(i,id){closeModal();if(typeof tcGo==='function'&&tcGo(i,[id]))return;if(typeof openPromo==='function')openPromo(i)};
window.attnNeg=function(id){closeModal();dealNegotiate(id)};
window.attnResign=function(id){resign(id);render()};

/* ===================== THE WEEK'S ROWS (Home's Needs you and Since last week) ===================== */
function sigOf(x){const id=x.id;
 if(id==='mand'){const md=S.mand&&S.mand.p;return md?md.k+(md.due-S.week<=0?'|due':''):''}
 if(id==='idle'){return (x.who||[]).join(',')}
 if(id==='tired')return (x.who||[]).slice().sort().join(',');
 if(/^mor/.test(id))return x.h;
 if(/^mitb/.test(id))return x.s?.[1]+'|'+mitbTime(S.w[x.who[0]]);
 if(/^stale/.test(id))return x.h.includes('has gone stale')?'stale':'soon';
 if(/^con/.test(id)){const w=S.w[(x.who||[])[0]];return w?(w.con<=1?'last':w.con<=CON_URGENT?'urgent':'soon'):x.h}
 return x.h}
const nmC=w=>w?(w.al==='h'?'heel':'face'):'';
const newH=on=>on?'\u00a0<span class="rdn rdnl">New</span>':'';
/* The rows that aren't decisions: anyone who needs an answer comes to the office door (inbox.js), anything about tonight's
   card lives on the Book screen's checklist, and what's left is here: what happened since last week, the locker room, offers
   out. Names open the wrestler. Rows that changed since last week carry NEW. */
const nmA=w=>`<a href="#" onclick="showW('${w.id}');return false" class="${nmC(w)}">${esc(w.name)}</a>`;
const strip=h=>String(h).replace(/<button[\s\S]*?<\/button>/g,'').replace(/<div class="brow[^"]*"[^>]*>/g,'').replace(/<\/div>\s*$/,'').replace(/closeModal\(\);/g,'');
function wkRows(secs){const l=attnItems();
 const sec=i=>secs.filter(x=>x.i===i);const out=[];const add=(grp,k,ic,html,sig)=>out.push({grp,k,ic,html,sig:sig==null?String(html).replace(/<[^>]+>/g,''):sig});
 const mine=ownList('p');
 /* a slot for your own trait pick just opened (traits.js) */
 {const x=typeof aceNews==='function'?aceNews():null;if(x)add('To do','ace','♠️',x[0],'ace'+x[1])}
 /* since last week */
 sec('📬').forEach(x=>x.rows.forEach((r,j)=>add('Since last week','calls'+j,'📬',strip(r))));
 sec('🏟️').forEach(x=>x.rows.forEach((r,j)=>add('Since last week','roh'+j,'🏟️',strip(r))));
 /* backstage */
 const sad=l.filter(x=>/^mor/.test(x.id)).map(x=>S.w[x.who[0]]).filter(Boolean).sort((a,b)=>a.mor-b.mor);
 if(sad.length){const off=sad.filter(w=>w.mor<SIT_MOR);add('Backstage','mor','😒',`Unhappy: ${sad.map(w=>`${nmA(w)}${moodW(w.mor)==='Unhappy'?'':` <span class="muted">(${esc(moodW(w.mor).toLowerCase())})</span>`}`).join(', ')}.${off.length?` <span class="bad">${esc(off.map(L).join(' and '))} could go off-script in a match.</span>`:''} A win, a main-event spot or a sit-down interview helps.`,sad.map(w=>w.id+moodW(w.mor)).join(','))}
 /* v362: the whole locker room's mood — below LR_MID every segment on the show pays a little */
 try{if(typeof lockerMood==='function'&&LR_K&&mine.length){const lm=lockerMood('p');if(lm<LR_MID)add('Backstage','lr','🌧️',`The locker room is down (average morale ${Math.round(lm)}). Everyone's work suffers a little until it picks up: keep promises, answer pitches, get people on TV.`,'lr'+Math.round(lm/3))}}catch(e){}
 const inj=mine.filter(w=>w.inj).sort((a,b)=>a.inj-b.inj);
 if(inj.length)add('Backstage','inj','🚑',`Out: ${inj.map(w=>`${nmA(w)} <span class="muted">(${w.rein?'retraining':w.susp?'suspended':'injured'}, ${w.inj} wk${w.inj===1?'':'s'})</span>`).join(', ')}.`,inj.map(w=>w.id).join(','));
 const ti=l.find(x=>x.id==='tired');if(ti){const ws=(ti.who||[]).map(id=>S.w[id]).filter(Boolean);const ex=ws.filter(w=>staWord(sta(w))==='Exhausted');
  add('Backstage','tired','🔋',`${ex.length?'Exhausted':'Worn down'}: ${ws.map(nmA).join(', ')}. ${ex.length?'Rest the exhausted ones or risk an injury.':'Tired wrestlers work a little slower.'}`,ws.map(w=>w.id).sort().join(','))}
 sec('☢️').forEach(x=>x.rows.forEach((r,j)=>add('Backstage','beef'+j,'☢️',strip(r))));
 l.filter(x=>/^stale/.test(x.id)).forEach(x=>{const [A,B]=(x.who||[]).map(id=>S.w[id]);if(!A||!B)return;add('Backstage',x.id,'🥱',`${nmA(A)} vs ${nmA(B)} ${esc(x.h.replace(A.name+' vs '+B.name+' ',''))}. <span class="muted">Pay it off at a PPV or blow it off on TV.</span>`,sigOf(x))});
 /* front office (the free-agent market is on the Office's Talent card, homeco.js) */
 const th=l.find(x=>x.id==='thin');if(th)add('Front office','thin','📋',`${esc(th.h)}. <span class="muted">${esc(th.d)}</span>`,th.h);
 secs.filter(x=>x.i==='📨'&&/^Sealed offers/.test(x.t)).forEach(x=>x.rows.forEach((r,j)=>add('Front office','offer'+j,'📨',strip(r))));
 secs.filter(x=>x.i==='🔁'&&/Your trade offers/.test(x.t)).forEach(x=>x.rows.forEach((r,j)=>{const m=r.match(/tradeWithdraw\('([^']+)'\)/);add('Front office','trade'+j,'🔁',strip(r)+(m?` <a href="#" class="muted" onclick="wkTradeX('${m[1]}');return false">Withdraw?</a>`:''))}));
 /* whatever's left of the office's own sections once the line has taken the decisions (followed prospects and the like) */
 secs.filter(x=>['🕵️','⏳','📝','📼','🤝','👀','📣'].includes(x.i)||x.i==='🚑'&&/^Medical/.test(x.t||'')).forEach(x=>(x.rows||[]).forEach((r,j)=>{const t=strip(r);if(t.replace(/<[^>]+>/g,'').trim())add('Front office',x.i+j,x.i,t)}));
 return out}
/* the button that gets a goal onto tonight's card, for the ones a booking settles (k: a key of GOALS or MANDS); null when it's about
   how good the show is, or nothing on the card is open for it */
function goalBtn(k,md){try{const B='Book it',c=card(),E=emptyMatch(),free=w=>w&&w.own==='p'&&!w.inj&&!w.retd&&!inMatchW(w.id),put=w=>E>=0&&w?[B,`attnBookMatch(${E},'${w.id}')`]:null,any=E>=0?[B,`tcSeg(${E})`]:null;
 const belts=Object.values(S.titles).filter(t=>t.holders.length&&t.holders.every(h=>S.w[h]&&S.w[h].own==='p'&&!S.w[h].inj)).sort((a,b)=>titleIdle(b)-titleIdle(a));
 if(k==='title'||k==='newchamp'){/* a match tonight that could be for a belt already: its Title tab */
  const j=k==='title'?c.findIndex(sl=>sl&&sl.k==='match'&&sl.d&&sl.d.sides&&tableTitle(sl.d)):-1;if(j>=0)return [B,`tcAt(${j},'t')`];
  if(k==='newchamp'&&crownAsked()){if(inaugList().some(crownHeld))return null;const n=crownNext();if(n)return [B,`crownBook('${n.id}')`]}
  const t=belts.find(t=>t.kind==='singles'&&free(S.w[t.holders[0]]));return t?put(S.w[t.holders[0]]):k==='newchamp'&&inaugList().length?any:null}
 if(k==='tagdef'){const t=belts.find(t=>t.kind!=='singles'&&t.holders.every(h=>free(S.w[h])));return t&&E>=0?[B,`attnBookMatch(${E},'${t.holders[0]}')`]:null}
 if(k==='rookie')return put(ownList('p').filter(w=>w.rookie&&free(w)).sort((a,b)=>b.pop-a.pop)[0]);
 if(k==='debut')return put(ownList('p').filter(w=>w.deb&&free(w)).sort((a,b)=>b.pop-a.pop)[0]);
 if(k==='women'||k==='women2'||k==='tag')return any;
 if(k==='stip'){const j=c.map((sl,i)=>sl&&sl.k==='match'&&sl.d&&!sl.d.sp&&!sl.d.tour?i:-1).filter(i=>i>=0).pop();return j!=null?[B,`tcAt(${j},'x')`]:any}
 if(k==='promo'||k==='turn'){const p=emptyPromo();return p>=0?[B,`tcSeg(${p})`]:null}
 if(k==='feud45'&&md&&md.fk){const [a,b]=md.fk.split('|');return E>=0&&free(S.w[a])&&free(S.w[b])?[B,`feudBook('match','${a}','${b}')`]:null}
 }catch(e){console.warn('goal button',e)}return null}
const tableTitle=d=>!d.sp&&!d.tour&&!d.title&&eligibleTitles(d).some(t=>S.titles[t].holders.length);
/* v641: the goals on Tonight's to-do (v1109: only what tonight's card can move). The mandate, this week's goal and the crowd's chant get a
   full row; arcs and ambitions (tr) one short line, by last name. A row marked later can't move tonight and waits behind "in progress";
   a delivered goal is only counted. Each line opens the full thing */
function goalRows(){const rows=[];
 const md=S.mand&&S.mand.p;if(md&&typeof MANDS!=='undefined'&&MANDS[md.k]&&!(typeof mandDue==='function'&&mandDue())){const M=MANDS[md.k],left=md.due-S.week;
/* called off or missed, there's nothing left to book for: the show's news said so */
  if(md.done){if(md.done==='ok')rows.push({k:'mand',i:M.i,t:M.n,done:true})}
  else if(mandRelief(md))rows.push({k:'mand',i:M.i,t:M.n,sub:MAND_RELIEF,right:'May be called off'});
  else{let lv=null;try{lv=typeof mandLive==='function'?mandLive(md):null}catch(e){}const st=lv&&lv.s==='n'&&/^Nothing booked/.test(lv.t||'')?'':{y:'On track',m:'Could happen',n:'Not yet',x:'Not this week'}[lv&&lv.s]||'';
   const how=typeof mandHow==='function'&&(!lv||lv.s==='n')?mandHow(md):'';
   const choice=md.k==='newchamp'&&lv&&lv.s==='n'?crownChoice():null;
   const acts=choice&&choice.pv?crownActs(choice.t,choice.pv).map(a=>a.slice(0,2)):null;
   const btn=!acts&&lv&&lv.s==='n'?goalBtn(md.k,md):null;
   rows.push({k:'mand',i:M.i,t:M.n,btn,acts,later:!!lv&&lv.s==='x'&&left>0,sub:`${lv&&lv.t&&!btn&&!(how&&lv.s==='n')?lv.t+'\u00a0· ':''}${how?how+' · ':''}+${money(md.cash)},\u00a0+${fmtFans(md.fans)}\u00a0fans`,right:st,small:left<=0?'Due tonight':`${left} wk${left>1?'s':''} left`,good:lv&&lv.s==='y',bad:left<=0&&!(lv&&lv.s==='y')})}}
 /* the belts you're building to a PPV */
 if(typeof crownPlan==='function')inaugList().forEach(t=>{const p=crownPlan(t),n=crownNight(t),r=n&&n.k==='ready';if(!r&&!(p&&p.in>0))return;const L=S.w,vs=p&&p.full?p.x.sides.map(q=>q.map(id=>lastOf(L[id].name)).join(' & ')).join(' vs '):'';
  const hot=r||p.full&&p.h>=FIRST_HEAT,nm=r?curShow().name:p.n;
  rows.push({k:'crown',i:'👑',t:r||hot?`Ready for ${nm}: 🔥${r?n.h:p.h}`:`Building to ${nm}${p.full?`: 🔥${p.h} of ${FIRST_HEAT}`:''}`,sub:!r&&!p.full?`Pick who fights for the ${t.n} title`:`${t.n} title${vs?` · ${vs}`:''} · ${hot?'Win it clean and the belt starts Prestigious':`Get this feud to ${FIRST_HEAT} and the belt starts Prestigious`}`,
   btn:r&&n.m?null:r?['Book it',`roadCrownNow('${t.id}')`]:[p.full?'Open':'Pick',`roadCrown('${t.id}')`],right:r&&n.m?'✓ On the card':'',small:r?'':`${p.in} wk${p.in>1?'s':''} left`,good:hot})});
 {if(typeof weekTick==='function'&&(!S.goal||!S.goal.p||S.goal.p.w!==AW()))weekTick();const g=S.goal&&S.goal.p;
  if(g&&g.w===AW()&&!g.done&&typeof GOALS!=='undefined'&&GOALS[g.k]){const G=GOALS[g.k];let lv=null;try{lv=typeof goalLive==='function'?goalLive(g.k):null}catch(e){}
   const st=lv&&lv.s==='n'&&/^Nothing booked/.test(lv.t||'')?'':{y:'On track',m:'Could happen',n:'Not yet',x:'Not this week'}[lv&&lv.s]||'';
   const btn=lv&&lv.s==='n'?goalBtn(g.k):null;
   rows.push({i:G.i,t:G.n,btn,sub:`${lv&&lv.t&&!btn?lv.t+'\u00a0· ':''}+${money(goalCash(g))},\u00a0+${fmtFans(g.fans)}\u00a0fans`,right:st,small:btn?'':'This week',good:lv&&lv.s==='y'})}}
 {if(typeof weekTick==='function'&&(!S.chant||!S.chant.p||S.chant.p.w!==AW()))weekTick();const ch=S.chant&&S.chant.p;const w=ch&&ch.id&&S.w[ch.id];
  if(w&&ch.w===AW()&&!ch.hit&&w.own==='p'&&!w.inj){const on=onCardW(w.id);const b=on?null:bookBtn(w.id,'Book them');
   rows.push({i:'📣',t:esc(ch.t),sub:`+${CHANT_ST>=.5?'½':'¼'}★, popularity and fans`,face:w.id,btn:on?null:b,right:on?'✓ On the card':'',good:on})}}
 let A={rows:[],open:0};if(typeof arcGoalRows==='function')A=arcGoalRows();rows.push(...A.rows);if(typeof trGoalRows==='function')try{rows.push(...trGoalRows())}catch(e){console.warn('trait goals',e)}
 return {rows,open:A.open,tl:typeof trGoalLink==='function'?trGoalLink():''}}
/* wrestlers after the same thing share a line: "Clase 1/4, Dorito 3/4 · Plain matches with Flippy or Technical" */
function goalMerge(rows){const out=[],by={};rows.forEach(r=>{const k=r.tr&&r.tr!=='arc'&&r.tr!=='ace'&&!r.later?r.tr+'|'+r.sub:'';if(k&&by[k])return by[k].all.push(r);const x=Object.assign({},r);if(k){x.all=[r];by[k]=x}out.push(x)});
 return out.map(x=>x.all&&x.all.length>1?Object.assign(x,{names:x.all.map(r=>`${lastOf(r.who)}\u00a0${r.right}${r.good?'\u00a0✓':''}`).join(', '),right:'',small:'',good:false,on:'trFree()'}):x)}
function goalsHtml(rows,A){const tl=A.tl,done=rows.filter(r=>r.done).length,left=goalMerge(rows.filter(r=>!r.done)),now=left.filter(r=>!r.later),later=left.filter(r=>r.later);
 const row=r=>`<div class="gl ${r.on?'tap':''} ${r.tr?'ln':''} ${r.cls||''}"${r.on?` onclick="${r.on}" tabindex="0" role="button"`:''}><span class="gli"${r.tr?` title="${esc(r.t)}"`:''}>${r.face&&S.w[r.face]?`<span class="glf">${face(S.w[r.face])}</span>`:r.i}</span><span class="glt">${r.tr?`<b>${esc(r.names||lastOf(r.who))}</b> <em>${r.subh||esc(r.sub||'')}</em>`:`<b>${esc(r.t)}</b>${r.who?` <em>${esc(r.who)}</em>`:''}<small>${r.subh||esc(r.sub||'')}</small>`}</span><span class="glr ${r.bad?'bad':r.good?'good':''}">${r.btn?`<button class="chbtn" onclick="event.stopPropagation();${r.btn[1]}">${esc(r.btn[0])}</button>`:esc(r.right||'')}${r.small?`<small>${esc(r.small)}</small>`:''}</span>${r.acts?`<span class="atacts glacts">${r.acts.map(actHtml).join('')}</span>`:''}</div>`;
 return `<div class="bkgoals"><div class="row sb"><span><b class="tdh">Goals</b>${done?` <span class="tiny good">✓ ${done} done</span>`:''}</span><span style="display:flex;gap:14px">${tl?`<a href="#" class="tiny" style="color:var(--gold2)" onclick="trFree();return false">${tl} ›</a>`:''}<a href="#" class="tiny" style="color:var(--gold2)" onclick="go('arcs');return false">${A.open>0?`${A.open} open arc slot${A.open>1?'s':''} ›`:'Arcs ›'}</a></span></div>${now.map(row).join('')}
 ${later.length?`<details class="atmore glmore" ${OPEN&&OPEN.later?'open':''} ontoggle="attnOpen('later',this.open)"><summary><span>${later.length} ${now.length?'more ':''}in progress</span></summary>${later.map(row).join('')}</details>`:''}</div>`}
window.wkTradeX=function(id){openModal(`<div class="h mhd">Withdraw this trade offer?</div><p class="muted">No answer yet — pulling it back costs nothing.</p><button class="btn" onclick="tradeWithdraw('${id}');closeModal();render()">Withdraw it</button><button class="btn sec" onclick="closeModal()">Keep it on the table</button>`)};
window.wkFold=function(){S.wkOpen=!S.wkOpen;save();render()};
/* the week's rows, for Home's two cards: need (Needs you, homeco.js) and since (Since last week), each row {ic,html,tag};
   coming: what's ahead on the calendar; must/ch: what's open on tonight's checklist */
window.weekData=function(lead){const out={need:[],since:[],coming:[],must:0,ch:0};if(!S||S.phase!=='season')return out;
 let rows=[],l=[],secs=[];(lead||[]).forEach((x,j)=>rows.push({grp:'To do',k:'lead'+j,ic:x.i,html:x.h,btns:x.btns,sig:String(x.h).replace(/<[^>]+>/g,'')}));
 if(!(typeof mpLockedQuiet==='function'&&mpLockedQuiet())){try{secs=briefItems()}catch(e){console.warn(e)}
  try{rows=rows.concat(wkRows(secs));l=attnItems()}catch(e){console.warn('week rows',e)}}
 /* NEW since last week: each row's signature against what it said when this week started */
 if(!S.wkBase||S.wkBase.w!==AW())S.wkBase={w:AW(),sig:Object.assign({},S.wkSig||{}),first:!S.wkSig};
 const base=S.wkBase.sig;S.wkSig=S.wkSig||{};rows.forEach(r=>{S.wkSig[r.k]=r.sig;r.nw=!S.wkBase.first&&base[r.k]!==r.sig;r.tag=newH(r.nw)});
 /* new rows first within each group, groups in a fixed order */
 const G=['To do','Backstage','Front office','Since last week'];rows.sort((a,b)=>G.indexOf(a.grp)-G.indexOf(b.grp)||(b.nw-a.nw));
 rows.forEach(r=>(r.grp==='Since last week'?out.since:out.need).push(r));
 out.must=l.filter(x=>x.g===A_MUST&&x.s&&x.s[0]==='b').length;out.ch=l.filter(x=>x.g===A_CH&&x.s&&x.s[0]!=='ok').length;
 /* the next PPV has its own card, a vacant title its own line, and who's out is Backstage's Out: line */
 {const c=secs.find(x=>x.i==='🗓️');if(c)out.coming=c.rows.map(strip).filter(r=>!/injured|suspended|retraining/.test(r)&&!/^\s*(📅|👑)/.test(r))}
 {const b=l.find(x=>x.id==='bng');if(b&&/weeks?$/.test(b.h)||b&&/next week/.test(b.h))out.coming.unshift(`🩸 <b>${esc(b.h)}</b> — build a faction war with real heat`)}
 return out};
(function(){const c=document.createElement('style');c.textContent=`.bkgoals .gl{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}.bkgoals .row+.gl{margin-top:6px}.bkgoals{margin-top:12px}.attop+.bkgoals{border-top:1px solid var(--line);padding-top:12px}.todo .attop{margin-top:10px}.todo .attop .atr{box-shadow:inset 3px 0 0 var(--red);padding-left:12px}.tdh{font:800 italic 15px/1.2 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase}
.bkgoals .glacts{grid-column:2/-1}.bkgoals .glacts .mini{margin:0;min-width:0;white-space:normal}
.bkgoals .gl.tap{cursor:pointer}.bkgoals .gli{font-size:16px;text-align:center}.bkgoals .glf .fav{width:24px;height:24px;display:block}
.bkgoals .glt{font-size:14px;line-height:1.25;min-width:0}.bkgoals .glt b{color:var(--text,#fff)}.bkgoals .glt em{font-style:normal;color:var(--mut);font-size:12.5px}
.bkgoals .glt small{display:block;color:var(--mut);font-size:12.5px;line-height:1.35;margin-top:1px;text-wrap:pretty}.bkgoals .gl:last-child{padding-bottom:0}
.bkgoals .glr{font:800 italic 12px/1.15 'BC',sans-serif;letter-spacing:.05em;text-transform:uppercase;color:var(--gold2);text-align:right;white-space:nowrap}
.bkgoals .glr small{display:block;color:var(--mut);font-size:11px;margin-top:2px}.bkgoals .glr.bad{color:#ff6b61}.bkgoals .glr.good{color:var(--good)}
.bkgoals .gl.ln .glt{font-size:13.5px}.bkgoals .glmore{margin-top:0}.bkgoals .glmore>summary{font-size:13.5px}
.bkgoals .chbtn{margin:0!important;min-height:30px!important;padding:4px 10px!important;font-size:13px!important}
.wkp .wkr{display:flex;gap:8px;align-items:flex-start;padding:7px 0;border-top:1px solid var(--line);font-size:14px;line-height:1.35}
.wkp .wki{flex:none;width:20px;text-align:center}.wkp .wkr a{color:inherit;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:2px}
.wkp .wkr a.heel{color:#ff9a90}.wkp .wkr a.face{color:#8cc8ff}
.bkgoals .chbtn{margin-top:4px;min-height:36px;padding:6px 14px;border:0;background:var(--gold);color:#16120a;font:900 italic 15px 'BC',sans-serif;text-transform:uppercase;cursor:pointer}
.wkonly{display:none}.wkp .wkonly,.ndt .wkonly{display:inline}
`;document.head.appendChild(c)})();
})();

/* ===================== MATCH & PROMO DETAILS (v183) =====================
   Booking shows what goes into a segment, not star math: four ingredients with five pips each, plus anything holding it
   back. Pips are bands drawn from the same preview rating the crowd-buzz tell uses; the exact numbers still come out
   after the show (bdReveal). */
(function(){
const pipH=(n,q)=>{if(q)return '<span class="pips q">? ? ? ? ?</span>';n=clamp(Math.round(n),0,5);return `<span class="pips"><b>${'●'.repeat(n)}</b><i>${'●'.repeat(5-n)}</i></span>`};
window.pipH=pipH;
/* v190: match ingredients are a segmented meter in gold, wrestler stats stay as silver dots — two shapes, two colors,
   so it's clear which numbers describe the match and which describe a wrestler */
const segH=(n,q)=>{if(q)return '<span class="pipm q">'+'<i></i>'.repeat(5)+'</span>';n=clamp(Math.round(n),0,5);return `<span class="pipm">${Array.from({length:5},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</span>`};
window.segH=segH;
const statP=v=>clamp(Math.round((v-55)/8),1,5);
window.statP=statP;
const chemP=c=>c>=10?5:c>=6?4:c>=3?3:c>=0?2:1;
const L=w=>lastOf(w.name);
/* Match Basics pips describe the strength of the matchup, not the crowd's 3½★ rating benchmark. */
const matchBasicsP=v=>v<2?1:v<2.5?2:v<3?3:v<3.75?4:5;
const MATCH_BASIC_WORDS=['Poor matchup','Unconvincing matchup','Decent matchup','Strong matchup','Exceptional matchup'];
/* the four ingredients of a match */
function mdOf(m,sh){const r=rateMatch(m,{ppv:sh.ppv,allin:sh.ppv&&SUPER(S.week),special:!!sh.special,preview:true});if(!r.bd||isSq(m))return {r,sq:true};
 /* v392: parts are found by name. v626: each part carries its bucket (b Basics, s Story, n Spectacle, c Condition) */
 const P=r.bd.parts;const NM={chem:'Crowd matchup & alignment',spark:'How they actually clicked',heat:'Feud heat',stip:'Stipulation',title:'Title on the line',chaos:'Multi-person chaos',traits:'Traits',occ:'The occasion',ri:'Run-in',boil:'Boiling over',promise:'Promise payoff',hype:'Hyped on the mic tonight'};
 const ix=k=>k==='role'?2:k==='fin'?P.findIndex(p=>p[0]===FINS[finOf(m)].n):P.findIndex(p=>p[0]===NM[k]);
 const v=k=>{const i=ix(k);return (i>=0&&P[i]&&P[i][1])||0};
 const ws=m.sides.flat().map(id=>S.w[id]).filter(Boolean);
 const sum=k=>P.filter(x=>x[2]===k).reduce((a,x)=>a+x[1],0);
 const bS=uRaw(r.bd.base+sum('b')),sS=sum('s')/STAR_PER,nS=P.filter(x=>x[2]==='n').reduce((a,x)=>a+Math.max(0,x[1]),0)/STAR_PER;
 const pos=['stip','chaos','traits','fin','occ','ri'].map(k=>{const i=ix(k);return [k,v(k),i>=0&&P[i]?P[i][0]:'']});
 /* Story fills by 0.3★ (5 = the most a story adds); Spectacle by 0.15★. */
 const p={basics:matchBasicsP(bS),story:sS<=.05?0:clamp(Math.ceil(sS/.3),1,5),big:nS<=.05?0:clamp(Math.ceil(nS/.15),1,5),star:starP(ws)};
 const back=[];
 const tired=ws.filter(w=>sta(w)<100-FAT_OK);if(tired.length)back.push(['b',`${tired.map(L).join(', ')} ${tired.length>1?'are':'is'} tired — a little slower tonight`]);
 const spent=ws.filter(w=>sta(w)>=100-FAT_OK&&sta(w)-fatGain(w,m,sh.ppv)<100-FAT_RISK);if(spent.length)back.push(['w',`${spent.map(L).join(', ')} will be spent after this`]);
 pos.forEach(([k,val,lab])=>{if(val<-.2)back.push(['b',k==='stip'?`${STIPS[stipKey(m)].n} doesn't suit their styles`:k==='fin'?`${lab} feels cheap here`:`${lab} works against it`])});
 if(r.chem<0)back.push(['b','They don\'t click in the ring']);
 if(ws.length===2&&ws[0].al===ws[1].al&&!m.tour&&!(ws[0].ring>=85&&ws[1].ring>=85))back.push(['w',`${ws[0].al==='f'?'Face vs face':'Heel vs heel'} — heat builds slowly`]);
 if(r.rep)back.push(['w',`Met last week — builds ${r.repLight?'75%':'half'} heat`]);
 if(r.stale)back.push(['w','The feud is stale and cooling']);
 ws.filter(w=>w.mor<SIT_MOR&&matchSituationEligible(m)).forEach(w=>back.push(['w',`${L(w)} is unhappy and may go off-script`]));
 /* the why behind each row */
 const big=ws.length>2;
 const talentW=MATCH_BASIC_WORDS[p.basics-1];
 /* Recover the very Ring value used by rateMatch, before the global lift. In multi-person matches the top workers can carry it. */
 const ring=Math.round((r.bd.base-MB_K)/MB_RING-RING_LIFT);
 const avg=Math.round(ws.reduce((a,w)=>a+w.ring,0)/Math.max(1,ws.length));
 const ringW=`${ring>=85?'Excellent':ring>=75?'Good':ring>=65?'Developing':'Limited'} Ring skill · ${ring}${ring===avg?' average':' (top workers carry it)'}`;
 const ringClass=ring>=85?'up':ring<65?'dn':'';
 const h=Math.round(r.heat);const fi=(()=>{let b=null;for(let i=0;i<m.sides.length;i++)for(let j=i+1;j<m.sides.length;j++)for(const a of m.sides[i])for(const c of m.sides[j]){const f=feudInfo(a,c);if(f&&(!b||f.h>b.h))b=f}return b})();
 const fh=fi?Math.round(fi.h):0;
 /* v645: in a tag or multi-person match the heat is shared across the ring — say so, with the hottest pair's own heat beside it */
 const he=Math.round(r.heat||0);let teamW='';if(big&&fi&&fh-he>=3){let hp=null,n=0;for(let i=0;i<m.sides.length;i++)for(let j=i+1;j<m.sides.length;j++)for(const a of m.sides[i])for(const c of m.sides[j]){const f=feudInfo(a,c);if(f&&f.h>=8)n++;if(f&&(!hp||f.h>hp.h))hp={h:f.h,a,c}}
  const tier=heatName(he);const tm=m.sides.some(s=>s.length>1);
  teamW=`${tier} — ${tm?'team':'ring'} heat ${he}, shared across everyone in the ring. ${n>1?'Hottest':'Only'} ${L(S.w[hp.a])} vs ${L(S.w[hp.c])} (heat ${fh})${n>1?'':': feud the others too to raise it'}`}
 const storyW=[teamW?teamW:fi?(fi.h>=FEUD_PAY?`${heatName(fi.h)} (heat ${fh}) — ready to pay off`:`${heatName(fi.h)} (heat ${fh}). A promo builds it`):'No feud between them yet',
  m.title&&S.titles[m.title]?`${S.titles[m.title].n} title on the line`:'',v('promise')?'Delivers a promised match':'',v('boil')?'Boiling over after weeks of talk':'',v('hype')?'Built up on the mic earlier tonight':''].filter(Boolean).join(' · ');
 const sk=stipKey(m);/* v644: only Spectacle parts, and only ones big enough to light a pip */
 const ex=pos.filter(x=>x[1]>STAR_PER*.05&&['stip','fin','occ','ri'].includes(x[0])).map(x=>x[0]==='stip'?`${STIPS[sk].n} suits them`:x[0]==='occ'?(sh.ppv?'The big-show crowd':'A special occasion'):x[0]==='fin'?`${x[2]} adds drama`:x[2]);
 let extrasW=ex.length?ex.join(' · '):'A regular TV match';let sug='';
 if(sk==='std'&&!m.tour&&!isSp(m)&&m.type!=='gauntlet'){const best=Object.entries(STIPS).filter(([k,s])=>k!=='std'&&stipOk(k,m.type,sh.ppv)).map(([k,s])=>[k,ws.reduce((a,w)=>a+stipBon(w,k,false),0)/ws.length]).sort((a,b)=>b[1]-a[1])[0];if(best&&best[1]>=3){sug=STIPS[best[0]].n;extrasW+=` · a stipulation that suits them: ${sug}`}}
 return {r,p,back,talentW,ringW,ringClass,storyW,extrasW,fi,ex,sug}}
window.mdOf=mdOf;
/* v642: Star power — how much a match draws the Casuals. It reads the two biggest names in it (popularity); it never changes
   the stars, only who tunes in. */
function starTop(ws){return (ws||[]).slice().sort((a,b)=>b.pop-a.pop)}
function starV(ws){const t=starTop(ws).map(w=>w.pop);return t.length?(t[0]+(t[1]!=null?t[1]:t[0]))/2:0}
function starP(ws){const v=starV(ws);return !v?0:v<62?1:v<70?2:v<78?3:v<86?4:5}
function starW(ws){const t=starTop(ws),p=starP(ws);if(!t.length)return ['',''];const nm=t.slice(0,p>=4?2:1).map(w=>lastOf(w.name)).join(' & ');
 return [p>=5?'Huge draw':p>=4?'Big draw':p>=3?'Some draw':'Little draw',nm]}
Object.assign(window,{starP,starW,starV});
/* v455: how far the result can land from what's on paper, with what's causing it */
window.firstMeet=function(m){try{if(!m||!Array.isArray(m.sides)||m.sides.length<2)return false;for(let i=0;i<m.sides.length;i++)for(let j=i+1;j<m.sides.length;j++)for(const a of m.sides[i])for(const b of m.sides[j])if(a&&b&&S.w[a]&&S.w[b]&&!metPair(a,b))return true}catch(e){}return false};
function swingWhy(m){const l=[];try{const sk=stipKey(m);if(sk!=='std'&&STIPS[sk])l.push(STIPS[sk].n);const fn=finOf(m);if(fn!=='clean'&&FINS[fn])l.push(FINS[fn].n.toLowerCase()+' finish');if(riOn(m))l.push('a run-in');
 const rk=m.sides.flat().filter(id=>S.w[id]&&S.w[id].rookie).length;if(rk)l.push(rk>1?`${rk} rookies`:'a rookie');if(firstMeet(m))l.push('first meeting');
 else if(m.sides.some(sd=>sd.length>1&&sd.some((a,x)=>sd.some((b,y)=>y>x&&a&&b&&!metPair(a,b)))))l.push('a new team')}catch(e){}return l}
function swingRow(m,r){const sw=r.sw||3;const k=sw<=4.5?['Safe','good']:sw<=7.5?['Risky','warnt']:['Playing with fire','bad'];const why=swingWhy(m);
 return `<div class="row sb" style="padding-top:10px;margin-top:4px;border-top:1px solid var(--line)"><span class="muted">Swing</span><span><span class="tg ${k[1]}">${k[0]}</span>${why.length?` <span class="muted tiny">${esc(why.join(', '))}</span>`:` <span class="muted tiny">lands close to what's on paper</span>`}</span></div>`}
const row=(k,pp,why,help,q)=>`<div class="drow"><span class="k">${k}${help?` <button class="qm" onclick="${help}" aria-label="How ${k.toLowerCase()} works">?</button>`:''}</span>${segH(pp,q)}<span class="w">${why}</span></div>`;
const chipRow=(lab,l,g)=>l.length?`<div class="drow2"><span class="k ${g?'g':''}">${lab}</span><span>${l.map(([k,t])=>`<span class="tg ${k==='ok'?'good':k==='b'?'bad':k==='w'?'warnt':'muted'}" style="margin:2px 4px 2px 0">${k==='ok'?'✓ ':k==='b'?'✗ ':''}${esc(t)}</span>`).join('')}</span></div>`:'';
/* chips for a segment that isn't saved yet: try it on the card for a moment */
function chipsWith(i,seg){const c=S.card&&S.card.p;if(!c||i==null||!c[i])return [];const sv=c[i];let out=[];c[i]=Object.assign({},sv,{d:seg});
 try{(attnItems()||[]).forEach(x=>{if(!x.chip)return;try{const r=x.chip(i);if(r)out.push(r)}catch(e){}})}catch(e){}finally{c[i]=sv}return out}
/* v645: every chemistry chip says what earned it, not just a label */
function chipWhy(x,k){const t=x.t;
 if(k===0)return x.v<0?t:`${t}: ${x.v>=6?'made for each other':x.v>=4?'they click':x.v>=2?'an okay match':'not much spark'}`;
 if(t==='Dream match')return 'Dream match: two Ring 85+ workers, so the same side still works';
 if(t==='Face vs Face'||t==='Heel vs Heel')return `${t}: no good-vs-evil hook`;
 if(t==='Daredevil spot-fest')return 'Daredevil spot-fest: two Daredevils raising the stakes';
 if(t==='Monster vs Underdog')return 'Monster vs Underdog: the classic chase';
 if(t==='History together')return x.v>=0?'History together: they\'ve clicked before':'History together: they haven\'t clicked before';
 let m;if((m=t.match(/^(.+) the underdog$/)))return `${m[1]} the underdog: an Underdog against a much bigger star`;
 if((m=t.match(/^(.+) carries it$/)))return `${m[1]} carries it: a Ring General with 8+ more Ring`;
 if((m=t.match(/^(.+)'s storytelling$/)))return `${m[1]}'s Storyteller trait`;
 return t}
/* v388: the read-only breakdown behind a booked slot's Details button (the old editors are gone) */
window.matchDetails=function(m,sh,i){const d=mdOf(m,sh);const r=d.r;
 if(d.sq)return `<div class="det"><div class="dh">Match details</div><div class="muted tiny" style="padding:8px 0">A squash is short: the winner's star power decides it.</div></div>`;
 const ws=m.sides.map(s=>s.map(id=>S.w[id]).filter(Boolean));let chem='';
 if(ws.length>=2&&ws[0][0]&&ws[1][0]){const a=ws[0][0],b=ws[1][0];chem=partsHtml(chemParts(a,b).map((x,k)=>Object.assign({},x,{t:chipWhy(x,k)})))+(metPair(a.id,b.id)?'':NEWPAIR)}
 const req=chipsWith(i,m);
 return `<div class="det"><div class="dh">Match details</div>
 ${row('Basics',d.p.basics,`${esc(d.talentW)}<br><span class="why ${d.ringClass}">${esc(d.ringW)}</span>${chem}`,ws[0][0]?`styChart('${ws[0][0].id}','segDetails(${i})')`:null,0,4)}
 ${row('Story',d.p.story,esc(d.storyW))}
 ${row('Spectacle',d.p.big,esc(d.extrasW))}
 ${row('Star power',d.p.star,esc((()=>{const s=starW(m.sides.flat().map(id=>S.w[id]).filter(Boolean));return s[0]?`${s[0]} for the Casuals: ${s[1]}`:''})()))}
 ${chipRow('Requests',req,1)}${chipRow('Holding back',d.back)}
 ${swingRow(m,r)}
  ${ws.length>2||ws.some(s=>s.length>1)?`<details class="whyd" style="margin-top:8px"><summary>⚗️ Full chemistry breakdown</summary>${whyMatch(m,sh)}</details>`:''}</div>`};/* one on one, Basics already lists every chip */
/* the small pip strip on a booked slot */
window.slotPips=function(m,sh,i){let d;try{d=mdOf(m,sh)}catch(e){return ''}const ch=attnChips(i);
 return `${d.sq?'':`<div class="mpip m4"><div>Basics${segH(d.p.basics)}</div><div>Story${segH(d.p.story)}</div><div>Spectacle${segH(d.p.big)}</div><div>Star power${segH(d.p.star)}</div></div>`}${ch||(!d.sq&&d.back.length)?`<div class="tags">${ch}${d.sq?'':d.back.slice(0,2).map(([k,t])=>`<span class="tg ${k==='b'?'bad':'warnt'}">${esc(t)}</span>`).join('')}</div>`:''}`};

/* promos: talent on the mic, how well the segment fits them, the story behind it */
/* the Talent line reads off the same blend as its pips: both talkers (60/40), the gift of gab, and star power */
function talkW(A,B,mm,mic,pop,pip){const sp='';/* v626: star power draws fans, not stars */
 if(!B){const w=['will struggle out there',"isn't a natural talker yet",'gets by on the mic','is solid on the mic: what the crowd expects','can hold any crowd'][pip-1];return `${A.name} ${w}${sp&&pip>=3?` — ${sp}`:''}`}
 const lead=mm(B)>mm(A)?B:A,gap=Math.abs(mm(A)-mm(B));const base=['Neither will connect much',"Neither is a natural talker yet",'They get by on the mic','A good pair on the mic','A pairing that can hold any crowd'][pip-1];
 const bits=[gap>=10?`${lead.name} carries the talking`:'',pip>=3?sp:''].filter(Boolean);return base+(bits.length?' — '+bits.join(', '):'')}
function pdOf(p){const A=S.w[p.a],B=p.b&&S.w[p.b];if(!A)return null;const mm=promoMicOf;
 const solo=!B||!!(PT[p.type]&&PT[p.type].absent);/* a Callout is all on the one talking */
 const mic=promoMic(p,A,B),pop=solo?A.pop:(A.pop+B.pop)/2;const h=B?heatOf(A.id,B.id):0;
 /* Basics read like a match's — the Mic against the crowd's bar */
 const bS=promoBase(mic),bp=bS<MB_BAR-1?1:bS<MB_BAR-.5?2:bS<MB_BAR-.05?3:bS<MB_BAR+.4?4:5;const sS=B?heatVal(h,false)/STAR_PER:0;
 const f=typeof promoFatigue==='function'&&B?promoFatigue({a:p.a,b:p.b,type:p.type}):{};
  const back=[];if(f.rep)back.push(['b',`${f.msg||'Same segment as last week'} — half heat`]);
 if(PT[p.type]&&PT[p.type].turn&&typeof turnWhip==='function'&&turnWhip(A))back.push(['b','Turned too recently — fans will have whiplash']);
 return {A,B,h,f,p:{talent:bp,story:sS<=.05?0:clamp(Math.ceil(sS/.3),1,5)},
  talentW:talkW(A,solo?null:B,mm,mic,pop,bp),
  storyW:!B?'Solo segment — no rivalry to build':h>=FEUD_BREW?`${heatName(h)} (heat ${Math.round(h)})`:h>=1?`Feud heat ${Math.round(h)}`:'No feud between them yet',back}}
window.pdOf=pdOf;
const tellSpan=st=>{const t=tellOf(st,1);return `<span class="tell ${t[3]} big">${t[1]} ${t[2]}</span>`};
window.promoDetails=function(p,i){const d=pdOf(p);if(!d)return '';const req=chipsWith(i,{type:p.type,a:p.a,b:p.b||''});
 return `<div class="det"><div class="dh">Promo details</div>
 ${row('Basics',d.p.talent,esc(d.talentW),null)}${row('Story',d.p.story,esc(d.storyW))}${chipRow('Requests',req,1)}${chipRow('Holding back',d.back)}</div>`};
window.segDetails=function(i){const sl=S.card&&S.card.p[i];if(!sl||!sl.d)return;const sh=curShow();
 const body=sl.k==='promo'?promoDetails(sl.d,i):matchDetails(sl.d,sh,i);
 openModal(`<div class="h mhd">${sl.k==='promo'?'Promo':(()=>{try{const l=mLab(S.card.p,i);return l.main?'Main event':l.lab}catch(e){return 'Match'}})()}</div>${body}
 <button class="btn sec mt" onclick="closeModal();tcGo(${i})">Change it</button><button class="btn ghost" onclick="closeModal()">Close</button>`)};
window.promoPips=function(p,i){const d=pdOf(p);if(!d)return '';const ch=attnChips(i);
 return `<div class="mpip m3"><div>Basics${segH(d.p.talent)}</div><div>Story${segH(d.p.story)}</div><div>Your calls${pipH(0,1).replace('? ? ? ? ?','? ? ?')}</div></div>${ch||d.back.length?`<div class="tags">${ch}${d.back.slice(0,2).map(([k,t])=>`<span class="tg ${k==='b'?'bad':'warnt'}">${esc(t)}</span>`).join('')}</div>`:''}<div class="tellrow">${tellSpan(promoEst(p))}</div>`};

/* the matchup chart lives in traits.js (v425) */
})();
