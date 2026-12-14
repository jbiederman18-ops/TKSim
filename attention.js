/* Tony Khan Simulator — Needs your attention (v183) + the This week panel on Home (v324).
   One list, built fresh from the game state, of everything that matters for booking this week. The Book screen shows
   it as a checklist (each item checked live against tonight's card, with a button that jumps to the fix); decisions in
   it go to the line outside your office (inbox.js), and the news-only This week panel on Home reads it too.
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
const L=w=>w.name.split(' ').slice(-1)[0];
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
function sameSide(a,b){return segs(a).find(x=>x.k==='match'&&x.d.sides&&x.d.sides.some(s=>s.includes(a)&&s.includes(b)))||null}
function segName(i){const c=card();const sl=c[i];if(!sl)return 'a segment';if(sl.k==='match'){const m=mLab(c,i);return m.main?'the main event':m.lab}return sl.k==='promo'?'a promo':'a segment'}
const emptyMatch=()=>card().findIndex(sl=>sl&&sl.k==='match'&&!sl.d);
const emptyPromo=()=>card().findIndex(sl=>sl&&sl.k==='promo'&&!sl.d);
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
 deal_shot:{f:['There\'s a title match in my contract, and the clock is ticking.','You promised me a shot at the gold. I\'m holding you to it.'],h:['Read the fine print. I get my title shot, or I get my lawyer.','My title shot is overdue. Fix it.']},
 deal_ppv:{f:['Every pay-per-view. That was the deal.','I\'m on every big show this year. That\'s what we agreed.'],h:['Every PPV. It\'s in writing, so don\'t get cute.','No PPV goes on without me. Read the contract.']},
 cc:{f:['Just a reminder: I don\'t lose clean. It\'s in my contract.'],h:['I decide how my matches end. Don\'t forget it.','You book me to lose, and we\'re going to have a problem.']},
 promise:{f:['You gave the fans your word. {B} and me, tonight.','Everyone was promised {B} and me. Let\'s not let them down.'],h:['Everyone knows what was promised. Don\'t make me remind you in public.','{B} and me. You said it, the fans heard it, so book it.']},
 title_idle:{f:['{n} weeks and this belt hasn\'t been on the line. People are calling it a prop.','I want to defend this title. Give me someone, anyone.'],h:['Nobody back there has earned a shot at my title. But if you insist...','{n} weeks without a defense? Maybe I\'m just that good. The fans don\'t see it that way.']},
 t_me:['Put me on last. I\'ll prove I belong there.','One more main event and you\'ll see what I\'m worth.'],
 t_seg:['Give me the time and I\'ll make it count.','I need my chances to show you what I\'ve got.'],
 t_wins:['I need wins, boss. The locker room is talking.','Let me win a few. I\'ll carry it from there.'],
 t_rest:['My body needs this week. You promised.','You told me I\'d get this week off. I\'m holding you to it.'],
 t_title:['That belt has my name on it. You said I\'d get my shot.','Title shot. You promised.'],
 t_vs:['Me and {B}. You said you\'d make it happen.','I want {B}. Nobody else.'],
 t_pair:['Me and {B}, together. Trust me on this one.','{B} and I click. Put us out there.'],
 t_team:['{B} and I are a team. Book us like one.','Me and {B}, side by side.'],
 t_avoid:['Keep {B} away from me. I mean it.','If {B} is in my segment, I\'m walking.'],
 t_ppv:['Just get me on the big show.','Put me on the pay-per-view. That\'s all I ask.'],
 tired:['I can go tonight. I\'m running on fumes, but I can go.','My legs are shot. Go easy on me this week.','I\'m beat up. One more war and something gives.'],
 exhausted:['I can barely get out of bed. I need a week off.','Doc says one more bump and I\'m done for a month.'],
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
 tourPendingList().forEach(k=>{const D=TOURS[k];add({id:'tourpick'+k,g:A_MUST,i:D.i,h:`${D.n} starts tonight: pick your field`,d:`Choose the four ${D.g==='M'?'men':'women'} who enter. Their first matches go on tonight's card.`,s:['b','Not picked'],a:['Pick the four',`openTourPick('${k}')`,1],gate:false,where:null})});

 /* promised and contracted matches due tonight */
 (typeof duePromises==='function'?duePromises():[]).forEach(pr=>{const A=S.w[pr.a],B=S.w[pr.b];if(!A||!B||A.own!=='p'||B.own!=='p')return;
  const on=c.filter(sl=>sl&&sl.k==='match'&&sl.d&&inMatch(sl.d,pr.a,pr.b));const ok=on.some(sl=>!pr.title||sl.d.title===pr.title);const noBelt=!ok&&on.length>0;const inj=A.inj||B.inj;
  add({id:'pr'+key(pr.a,pr.b),g:A_MUST,i:'📜',h:`${A.name} vs ${B.name} was ${pr.kind==='contract'?'signed':'promised'} for tonight`,d:'Skip it and you lose fans, and both of them lose morale.',
   s:ok?['ok','Booked']:noBelt?['b',`Put the ${S.titles[pr.title]?S.titles[pr.title].n:''} title on the line`]:inj?['w','One of them is hurt — it can\'t happen']:['b','Not on the card'],a:ok||inj||noBelt?null:['Book it',`feudBook('match','${pr.a}','${pr.b}')`,1],who:[pr.a,pr.b],where:'📜 The commissioner\'s desk',
   say:[[pr.a,sayW('promise',A,{B:B.name})]],chip:i=>{const d=c[i]&&c[i].d;return d&&c[i].k==='match'&&inMatch(d,pr.a,pr.b)?(!pr.title||d.title===pr.title?['ok',`The ${pr.kind==='contract'?'contracted':'promised'} match`]:['w','The promised title isn\'t on the line']):null}})});

 /* contract perks with a deadline (main events, title shot, every PPV) */
 if(typeof dealOwed==='function')dealOwed().forEach(({w,k})=>{if(w.inj)return;const d=w.deal;let ok=false,urgent=false,txt='';
  if(k==='me'){ok=segs(w.id).some(x=>x.main);urgent=d.me.need-d.me.got>=d.me.by-AW()+1;txt=ok?'In tonight\'s main event':urgent?'Has to be tonight':'Not in the main event tonight'}
  else if(k==='shot'){const pp=(S.promises||[]).find(pr=>pr.kind==='shot'&&pr.a===w.id&&pr.week>S.week);ok=!!pp||segs(w.id).some(x=>x.k==='match'&&x.d.title)||c.some(sl=>sl&&sl.k==='chal'&&sl.d&&sl.d.c===w.id);urgent=AW()>=d.shot.by;txt=pp?`Promised for ${pp.ppv||'week '+pp.week}`:ok?'In a title match tonight':urgent?'Due tonight':'Not tonight'}
  else if(k==='ppv'){if(!sh.ppv)return;ok=onCardW(w.id);urgent=true;txt=ok?'On the card':'Not on the card'}
  const fix=ok?null:k==='me'&&mainIdx()>=0?['Open main event',`tcSeg(${mainIdx()})`]:bookBtn(w.id);
  add({id:'deal'+k+w.id,g:A_MUST,i:k==='me'?'⭐':k==='shot'?'🏆':'📺',h:`${w.name}'s contract: ${dealTermTxt(w,k).replace(/^\S+\s/,'')}`,d:'Break a contract promise and they lose morale and trust.',
   s:ok?['ok',txt]:[urgent?'b':'w',txt],a:fix,who:[w.id],where:'📜 The fine print',say:[[w.id,sayW('deal_'+k,w,{n:k==='me'?d.me.need-d.me.got:''})]],request:w.id,askT:'Contract: '+dealTermTxt(w,k).replace(/^\S+\s/,''),
   chip:i=>{const s=segs(w.id).find(x=>x.i===i);if(!s)return null;if(k==='me')return s.main?['ok',`${L(w)}'s main-event clause`]:['w',`${L(w)} is owed the main event`];if(k==='shot')return s.d.title?['ok',`${L(w)}'s title-shot clause`]:null;return ['ok',`${L(w)}'s PPV clause`]}})});

 /* trials and promises from pitches */
 (S.trials||[]).forEach(t=>{const P=typeof PITCHES!=='undefined'&&PITCHES[t.k];const A=S.w[t.a];if(!P||!A||A.own!=='p'||(t.b&&!S.w[t.b]))return;const B=t.b&&S.w[t.b];
  const left=t.end-AW()+1;const need=(t.need||1)-(t.have||0);const must=need>=left;let ok=false,bad=false,txt='',fix=null;
  const sg=segs(t.a);
  switch(t.goal){
   case 'seg':{const s=sg.find(x=>!t.kind||x.k===t.kind);ok=!!s;txt=ok?`On the card in ${segName(s.i)}${t.min?` — needs ${t.min}★+`:''}`:`No ${t.kind||'segment'} for them tonight`;if(!ok)fix=t.kind==='promo'&&emptyPromo()>=0?['Book a promo',`attnBookPromo(${emptyPromo()},'${t.a}')`]:bookBtn(t.a);break}
   case 'me':{ok=sg.some(x=>x.main);txt=ok?'In tonight\'s main event':'Not in the main event';if(!ok&&mainIdx()>=0)fix=['Open main event',`tcSeg(${mainIdx()})`];break}
   case 'wins':{const s=sg.find(x=>x.k==='match');ok=!!(s&&s.d.sides[s.d.winner]&&s.d.sides[s.d.winner].includes(t.a));txt=ok?'Booked to win tonight':s?'Booked to lose tonight':'No match for them tonight';fix=s?['Open it',`tcSeg(${s.i})`]:bookBtn(t.a);break}
   case 'title':{ok=sg.some(x=>x.k==='match'&&x.d.title===t.title);txt=ok?'In the title match tonight':'Not in a title match tonight';fix=ok?null:bookBtn(t.a);break}
   case 'vs':{ok=!!(B&&against(t.a,t.b));txt=ok?`Facing ${B.name} tonight`:`Not facing ${B?B.name:'them'} tonight`;fix=ok?null:B?['Book it',`feudBook('match','${t.a}','${t.b}')`]:null;break}
   case 'pair':{ok=!!(B&&together(t.a,t.b));txt=ok?`With ${B.name} tonight`:`Not with ${B?B.name:'them'} tonight`;fix=ok?null:bookBtn(t.a);break}
   case 'team':{ok=!!(B&&sameSide(t.a,t.b));txt=ok?`Teaming with ${B.name} tonight`:`Not teaming with ${B?B.name:'them'} tonight`;fix=ok?null:bookBtn(t.a);break}
   case 'rest':{bad=inMatchW(t.a);ok=!bad;txt=bad?'Booked in a match — you promised a week off':'Resting, as promised';const s=sg.find(x=>x.k==='match');fix=bad&&s?['Swap them out',`tcSeg(${s.i})`]:null;break}
   case 'avoid':{const s=B&&together(t.a,t.b);bad=!!s;ok=!bad;txt=bad?`In the same segment as ${B.name}`:`Kept away from ${B?B.name:'them'}`;fix=s?['Open it',s.k==='promo'?`tcSeg(${s.i})`:`tcSeg(${s.i})`]:null;break}
   case 'ppv':{ok=!!sh.ppv&&onCardW(t.a);txt=sh.ppv?(ok?'On the PPV card':'Not on the PPV card'):'Waits for the next PPV';break}
   default:txt=''}
  const k=ok?'ok':bad||(must&&t.goal!=='ppv')?'b':t.goal==='ppv'&&!sh.ppv?'n':'w';
  const prog=t.goal==='rest'||t.goal==='avoid'?'':`${t.have||0}/${t.need} done · `;
  add({id:'trial'+t.a+t.k,g:A_MUST,i:'🧪',h:`${A.name}: ${t.txt}`,d:`${prog}${left<=1?'last week to hit it':`${left} weeks left`}${t.big?' · you promised':''}`,s:[k,txt],a:ok?null:fix,who:[t.a,t.b].filter(Boolean),where:'🎤 Promises you\'re keeping',
   say:[[t.a,fill(pickS(SAY['t_'+t.goal]||SAY.t_seg,'tr'+t.a),{B:B?B.name:''})]],request:t.a,askT:'Promised: '+t.txt,
   chip:i=>{const s=sg.find(x=>x.i===i);if(!s)return null;return t.goal==='rest'?(s.k==='match'?['b',`${L(A)} was promised the week off`]:null):t.goal==='avoid'?(B&&together(t.a,t.b)&&together(t.a,t.b).i===i?['b',`${L(A)} wanted to avoid ${L(B)}`]:null):ok?['ok',`Counts toward ${L(A)}'s promise`]:null}})});

 /* belts of yours with no champion yet: book one a week until they're all crowned (go-live doesn't wait on it) */
 if(typeof inaugList==='function'&&typeof crownCan==='function'){const v=inaugList().filter(crownCan);if(v.length){
  const tn=c.filter(sl=>sl&&sl.k==='match'&&sl.d&&sl.d.title&&v.some(t=>t.id===sl.d.title));const nx=crownNext();
  add({id:'inaug',g:A_MUST,i:'👑',h:v.length>1?`${v.length} titles have no champion`:`The ${v[0].n} title has no champion`,
   d:`Put a belt on the line in any match and the winner is your first champion.${nx?` Next up: ${nx.n}.`:''}`,
   s:tn.length?['ok',`${tn.length>1?tn.length+' crowned':'One crowned'} tonight`]:['b','No title match tonight'],
   a:nx?[tn.length?'Book another':'Book a title match',`crownBook('${nx.id}')`,tn.length?0:1]:null,gate:false,where:'🏆 The champions',
   chip:i=>{const d=c[i]&&c[i].d;return d&&c[i].k==='match'&&d.title&&v.some(t=>t.id===d.title)?['ok','Crowns a champion']:null}})}}

 /* v193: the title picture — earned shots coming up soon that still need their feud built */
 if(typeof tpList==='function')tpList().forEach(e=>{if(!tpNeedsBuild(e))return;const C=e.champ[0];const tg=together(e.a,C.id);const behind=e.heat+TP_PACE*e.in<TP_READY;const ep=emptyPromo();
  add({id:'tp'+e.a+e.title,g:A_CH,i:'🎟️',h:`Build ${e.w.name} vs ${C.name}`,d:`${e.lab}: ${e.t.n} title ${e.ppv?'at '+e.ppv:'by week '+e.week}, ${e.in} week${e.in>1?'s':''} away. Heat 🔥${Math.round(e.heat)} — aim for ${TP_READY} before the night. A face-to-face promo builds it without giving the match away.`,
   s:tg?['ok','Together tonight']:[behind?'w':'n',behind?'Running out of time — not together tonight':'Not together tonight'],a:tg?null:[ep>=0?'Book a promo':'Book a match',ep>=0?`feudBook('promo','${e.a}','${C.id}')`:`feudBook('match','${e.a}','${C.id}')`],
   who:[e.a,C.id],where:'🎟️ The title picture',say:[[e.a,sayW('tp',e.w,{B:C.name,T:e.t.n})]],
   chip:i=>segs(e.a).some(x=>x.i===i)&&segs(C.id).some(x=>x.i===i)?['ok',`Building to the ${e.t.n} title`]:null})});

 /* titles going stale — v186: one row for all of them, under Keep in mind, led by the most overdue */
 {const st=Object.entries(S.titles||{}).map(([tid,t])=>{if(!t.holders.length)return null;const H=S.w[t.holders[0]];if(!H||H.own!=='p'||H.inj||t.last==null||S.week-t.last<4)return null;
   const s=c.findIndex(sl=>sl&&sl.k==='match'&&sl.d&&sl.d.title===tid);return {tid,t,H,wk:S.week-t.last,s,hs:segs(H.id).find(x=>x.k==='match')}}).filter(Boolean).sort((a,b)=>b.wk-a.wk);
  if(st.length){const open=st.filter(x=>x.s<0);const top=open[0]||st[0];const one=st.length===1;
   const who=x=>x.t.holders.map(id=>S.w[id]?L(S.w[id]):'').join(' & ');
   const fix=!open.length?null:top.hs?['Put it on the line',`tcSeg(${top.hs.i})`]:bookBtn(top.H.id,'Book a defense');
   add({id:'idle',g:A_MIND,i:'🏆',h:one?`${top.t.n} title: ${top.wk} weeks without a defense`:`${st.length} titles need defending`,
    d:one?'An idle title loses prestige every week it isn\'t defended.':`Most overdue: ${open.map(x=>`${x.t.n} (${x.wk} wks)`).slice(0,3).join(', ')||'none tonight'}. Idle titles lose prestige every week — rotate defenses.`,
    s:!open.length?['ok',one?`Defended tonight in ${segName(top.s)}`:'All defended tonight']:open.length<st.length?['w',`${st.length-open.length} of ${st.length} defended tonight`]:top.hs?['w',`${who(top)} ${top.t.holders.length>1?'are':'is'} booked, but the ${top.t.n} title isn't on the line`]:['w',`${who(top)} ${top.t.holders.length>1?'aren\'t':'isn\'t'} on the card`],
    a:fix,gate:false,who:st.flatMap(x=>x.t.holders),where:'🏆 The champions',
    rows:st.map(x=>({t:x.t.n,wk:x.wk,ok:x.s>=0,a:x.s>=0?null:x.hs?['Defend',`tcSeg(${x.hs.i})`]:bookBtn(x.H.id,'Defend')})),
    say:open.slice(0,2).map(x=>[x.H.id,sayW('title_idle',x.H,{n:x.wk})]),chip:i=>st.some(x=>x.s===i)?['ok','Title defense']:null})}}

 /* contracts ending after this show — the go-live contract check already stops you, so this doesn't double up */
 mine.filter(w=>w.con<=1).forEach(w=>{const blk=w.neg&&w.neg.no>AW();
  add({id:'conlast'+w.id,g:A_MUST,i:'✍️',h:`${w.name}'s contract ends after this show`,d:`${conStakes(w)?conStakes(w)+' ':''}Re-sign them now or they become a free agent. ${blk?'They walked away from talks — re-signing means paying their price.':`They want about ${money(askSal(w))}/wk.`}`,s:S.conAck&&S.conAck.wk===AW()&&S.conAck.ids.includes(w.id)?['ok','Letting them go']:['b','Not re-signed'],
   a:blk?[`Re-sign ${money(resignCost(w))}`,`attnResign('${w.id}')`,1]:['Negotiate',`attnNeg('${w.id}')`,1],gate:false,who:[w.id],where:'📞 On the phone',say:[[`${w.name}'s agent`,sayW('agent_last',w,{A:w.name})]]})});

 /* network mandate, due tonight */
 const md=S.mand&&S.mand.p;
 if(md&&!md.done&&typeof MANDS!=='undefined'&&MANDS[md.k]){const l=mandLive(md);const due=md.due-S.week<=0;
  add({id:'mand',g:due?A_MUST:A_CH,i:'📺',h:`Network mandate: ${MANDS[md.k].n}`,d:`${due?'Due tonight':`${md.due-S.week} week${md.due-S.week>1?'s':''} left, by ${md.ppv}`} · +${money(md.cash)} and +${fmtFans(md.fans)} fans; miss it and you lose 5K fans.`,
   s:[lvK(l),l&&l.t||''],a:null,gate:due,where:'📺 The network',say:[['Network executive',fill(pickS(SAY.net_mand,'mand'),{n:MANDS[md.k].n.toLowerCase(),B:md.ppv||'the deadline'})]]})}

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
 {const a=typeof rivalAd==='function'?rivalAd():null;if(a){const P=cardProj();const mine2=P.me?P.me.mid:null;const theirs=(a.lo+a.hi)/2;
  add({id:'rival',g:A_CH,i:'📻',h:`Beat ${sh.theirs||'the rival'}'s main event for +3K fans`,d:`${vsLine(a.m)} · ${tellWord(theirs)}`,s:mine2==null?['n','Book your main event to compare']:tellStar(mine2)>=tellStar(theirs)?['ok',`Yours: ${tellWord(mine2)}`]:['w',`Yours: ${tellWord(mine2)}`],a:null,where:'📻 Across the dial',
   say:[['The dirt sheets',`${sh.theirs||'The other show'} goes big this week: ${vsLine(a.m)}.`]]})}}
 /* Money in the Bank */
 if(S.mitb)Object.keys(S.mitb).forEach(id=>{const w=S.w[id];if(!w||w.own!=='p'||w.inj)return;const x=S.mitb[id];const left=SEASON-(AW()-x.aw);
  add({id:'mitb'+id,g:A_CH,i:'💼',h:`${w.name} can cash in Money in the Bank`,d:`${left} week${left===1?'':'s'} left. Open any match with one of your world champions and pick the cash-in.`,s:left<=1?['w','Last chance']:['n',`${left} weeks left`],a:null,who:[id],where:'💼 The briefcase',say:[[id,sayW('mitb',w)]]})});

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
 {const tired=mine.filter(w=>!w.inj&&sta(w)<100-FAT_OK);const ex=tired.filter(w=>w.fat>=FAT_RISK);const onT=tired.filter(w=>inMatchW(w.id));
  if(tired.length)add({id:'tired',g:A_MIND,i:'🔋',h:onT.length?`Tired in a match tonight: ${onT.map(L).join(', ')}`:`Worn down: ${tired.slice(0,4).map(L).join(', ')}`,d:ex.length?`${ex.map(w=>w.name).join(', ')} ${ex.length>1?'are':'is'} exhausted: rest them or risk an injury.`:'Tired wrestlers work a little slower, and run-down ones risk injury.',
   s:ex.some(w=>inMatchW(w.id))?['w',`${ex.filter(w=>inMatchW(w.id)).map(L).join(', ')} wrestling exhausted`]:onT.length?['w','A little slower tonight']:['ok','Nobody tired is in a match'],a:null,gate:false,who:tired.map(w=>w.id),where:'🩹 The trainer\'s room',
   say:tired.slice(0,3).map(w=>[w.id,fill(pickS(w.fat>=FAT_RISK?SAY.exhausted:SAY.tired,'tired'+w.id),{})])})}
 /* unhappy, and not already asking for something */
 {const asking=new Set(out.filter(x=>x.request).map(x=>x.request));
  mine.filter(w=>!w.inj&&w.mor<45&&!asking.has(w.id)).sort((a,b)=>a.mor-b.mor).slice(0,4).forEach(w=>{const on=onCardW(w.id);const tier=w.mor<20?'walk':w.mor<35?'angry':'unhappy';
   add({id:'mor'+w.id,g:A_MIND,i:'😒',h:`${w.name} is ${moodW(w.mor).toLowerCase()}`,d:`${w.mor<SIT_MOR?'Could go off-script in a match. ':''}A win, a main event spot or a sit-down interview helps.`,s:on?['n','On the card tonight']:['w','Not on the card'],a:on?null:bookBtn(w.id,'Book them'),who:[w.id],where:'🚶 The hallway',
    say:[[w.id,sayW(tier,w)]],chip:i=>segs(w.id).some(x=>x.i===i)&&w.mor<SIT_MOR?['w',`${L(w)} may go off-script`]:null})})}
 /* creative control on tonight's card — v195: talk them round before the show */
 mine.filter(w=>typeof ccOn==='function'&&ccOn(w)&&!w.inj).forEach(w=>{const s=segs(w.id).find(x=>x.k==='match');if(!s)return;const m=s.d;
  const pinned=(m.sides.flat().length>=3&&typeof pinOf==='function')?pinOf(m)===w.id:!(m.sides[m.winner]||[]).includes(w.id);const win=!pinned;
  const deal=!win&&typeof ccHeld==='function'&&ccHeld(m,w);
  add({id:'cc'+w.id,g:win||deal?A_MIND:A_MUST,i:'🎬',h:`${w.name} has creative control`,d:win?'They won\'t agree to lose — booked to win, so no problem.':deal?`They've agreed to do the job: ${m.ccOk[w.id].t}.`:'Booked to lose. Offer them something — a protected finish, a big win later, or their win back — or expect a fight over the finish.',
   s:win?['ok','Booked to win']:deal?['ok','Agreed to the finish']:['b','Booked to lose — no deal yet'],a:win||deal?null:['Talk to them',`ccTalk(${s.i},'${w.id}')`,1],gate:false,who:[w.id],where:'📜 The fine print',say:[[w.id,sayW('cc',w)]],
   chip:i=>i===s.i&&!win?(deal?['ok',`${L(w)} agreed to the finish`]:['w',`${L(w)} has creative control`]):null})});
 /* wins promised for doing a job */
 (S.ccOwe||[]).forEach(x=>{const w=S.w[x.a];if(!w||w.own!=='p'||w.inj)return;const B=x.b&&S.w[x.b];const left=x.by-AW();const due=left<=0;
  const sg=segs(w.id).filter(z=>z.k==='match');const won=z=>(z.d.sides[z.d.winner]||[]).includes(w.id);
  const ok=x.k==='big'?sg.some(z=>won(z)&&(z.main||sh.ppv)):!!(B&&sg.some(z=>won(z)&&z.d.sides.some((sd,i)=>i!==z.d.winner&&sd.includes(B.id))));
  add({id:'ccowe'+w.id,g:due?A_MUST:A_MIND,i:'🤝',h:`${w.name} is owed ${ccOweLabel(x)}`,d:`${due?'Tonight is the deadline':`${left+1} show${left?'s':''} left, through week ${wkOf(x.by)}`} — the deal for doing the job. Miss it and it counts as a broken promise.`,
   s:ok?['ok','Booked tonight']:[due?'b':'n',due?'Not booked tonight':'Not tonight'],a:ok?null:x.k==='back'&&B&&B.own==='p'?['Book it',`feudBook('match','${w.id}','${B.id}')`]:bookBtn(w.id),gate:due,who:[w.id].concat(B?[B.id]:[]),where:'📜 The fine print',request:w.id,askT:'Owed: '+ccOweLabel(x),
   say:[[w.id,x.k==='big'?'I did the job for you. Now I want my moment.':`I laid down for ${B?B.name:'them'}. You said I'd get it back.`]],chip:i=>ok&&sg.some(z=>z.i===i)?['ok',`Pays ${L(w)} back`]:null})});
 /* feuds going stale */
 let nStale=0;const isHot=()=>false;
 for(const k of Object.keys(S.heat).sort((x,y)=>{const fx=S.fs&&S.fs[x],fy=S.fs&&S.fs[y];return (fx?fx.start:1e9)-(fy?fy.start:1e9)})){const f=S.fs&&S.fs[k];if(isHot(k)||nStale>=2)continue;const [a,b]=k.split('|');const A=S.w[a],B=S.w[b];if(!f||f.paid||!A||!B||A.own!=='p'||B.own!=='p'||S.heat[k]<FEUD_BREW)continue;const age=AW()-f.start;if(!f.stale&&age<5)continue;const left=8-age;nStale++;
  add({id:'stale'+k,g:A_MIND,i:'🥱',h:`${A.name} vs ${B.name} ${f.stale?'has gone stale':`goes stale in ${Math.max(1,left)} week${left===1?'':'s'}`}`,d:f.stale?'Blow it off on TV (any stale feud can be), pay it off at a PPV, or freshen it with a gimmick match.':'Pay it off at a PPV, or keep it fresh with a big TV moment — a gimmick match, or taking it to the next level.',s:against(a,b)?['ok','On tonight\'s card']:['n','Not tonight'],a:null,gate:false,who:[a,b],where:'🥱 The crowd is restless',
   say:[[a,fill(pickS(SAY.stale,'stale'+k),{B:B.name})]]})}

 /* ---------- front office ---------- */
 /* v185: a roster that's running thin — expired deals and walkouts add up quietly */
 {const full=(S.draft&&S.draft.rounds)||24;const n=mine.length;const nW=mine.filter(w=>w.g==='F').length;const nM=n-nW;
  if(n<Math.round(full*.75)){const crit=n<Math.round(full*.5);
   const thin=[nM<6?`${nM} men`:'',nW<4?`${nW} women`:''].filter(Boolean).join(' and ');
   add({id:'thin',g:crit?A_MUST:A_OFF,i:'📋',h:`Your roster is down to ${n} wrestler${n===1?'':'s'}`,d:`You drafted ${full}. ${thin?`Only ${thin} left — some divisions can't fill a card. `:''}Sign free agents or prospects to fill it back up, and re-sign the deals that are ending.`,
    s:[crit?'b':'w',crit?'Too thin to book a full show':'Running thin'],a:['Browse free agents',"closeModal();rf='fa';go('roster')",crit?1:0],gate:false,where:'📋 The locker room',
    say:[['Your assistant',crit?`We're down to ${n} wrestlers. We can barely fill a card — we need bodies, now.`:`Heads up: we're down to ${n} wrestlers. A few signings would give us room to breathe.`]]})}}
 (typeof conWatch==='function'?conWatch():[]).filter(w=>w.con>1).forEach(w=>{const blk=w.neg&&w.neg.no>AW();
  add({id:'con'+w.id,g:A_OFF,i:'✍️',h:`${w.name}'s contract ends ${conWhen(w)}`,d:(conStakes(w)?conStakes(w)+' ':'')+(blk?`They walked away from talks — back at the table week ${wkOf(w.neg.no)}.`:`They want about ${money(askSal(w))}/wk. Talks get pricier near the deadline.`),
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
 if(typeof cdOfferLive==='function'&&cdOfferLive())add({id:'cdoffer',g:A_OFF,i:'⏳',h:'A signing offer from the countdown debut',d:'They\'re waiting outside your office.',s:['w','Undecided'],a:['Decide','openBrief()'],gate:false,where:null});
 if(typeof ocOfferLive==='function'&&ocOfferLive())add({id:'ocoffer',g:A_OFF,i:'📝',h:'Someone impressed in your open challenge',d:'They\'re waiting outside your office.',s:['w','Undecided'],a:['Decide','openBrief()'],gate:false,where:null});
 /* v759: feuds that need a direction, and a directed feud's ending when the two meet tonight (feuddir.js) */
 if(typeof fdAttn==='function')try{fdAttn(add,{against})}catch(e){console.warn(e)}
 /* a chance is never a blocker: "not yet" there is just worth a look */
 out.forEach(x=>{if(x.g===A_CH&&x.s&&x.s[0]==='b')x.s=['w',x.s[1]]});
 /* v322: a request you said yes to at your office door (inbox.js) sits on top until it's on tonight's card */
 const ak=S.asks||{};out.forEach(x=>{const r=ak[x.id];if(!r||r.w!==AW()||r.a!=='y'||!x.s||x.s[0]==='ok')return;x.g=A_MUST;x.gate=false;x.s=['b','You told them yes — not on the card yet'];if(!x.a&&/^stale/.test(x.id)&&x.who&&x.who[1])x.a=['Book it',`feudBook('match','${x.who[0]}','${x.who[1]}')`,1]});
 return out}
window.attnItems=attnItems;window.sayW=sayW;

/* ===================== BOOKING SCREEN ===================== */
const GRP=[[A_MUST,'Before you go live'],[A_CH,'Chances tonight'],[A_MIND,'Keep in mind'],[A_OFF,'Front office']];
let OPEN=null;
function stHtml(s){if(!s||!s[1])return '';const k=s[0];return ` · <span class="${k==='ok'?'good':k==='b'?'bad':k==='w'?'warnt':'muted'}">${k==='ok'?'✓ ':k==='b'?'✗ ':''}${esc(s[1])}</span>`}
function rowHtml(x){return `<div class="atr ${x.s&&x.s[0]==='b'?'bad':''}"><div class="atb"><b>${x.i} ${esc(x.h)}</b><div class="tiny muted">${esc(x.d)}${x.d?stHtml(x.s):stHtml(x.s).replace(/^ · /,'')}</div></div>${x.a?`<button class="mini ${x.a[2]?'on':''}" onclick="${x.a[1]}">${esc(x.a[0])}</button>`:''}</div>`}
function attnPanel(){if(!S||S.phase!=='season'||typeof mpLockedQuiet==='function'&&mpLockedQuiet())return '';let l;try{l=attnItems()}catch(e){console.warn(e);return ''}
 if(!OPEN)OPEN={more:false,[A_MUST]:true,[A_CH]:true,[A_MIND]:true,[A_OFF]:true};
 /* on top: only what still blocks a clean go-live. Everything else waits behind one dropdown. */
 const top=l.filter(x=>x.g===A_MUST&&x.s[0]==='b');
 /* the card's empty slots show on the Book screen itself; with any left, the panel doesn't call the show ready */
 const open=((S.card&&S.card.p)||[]).some(sl=>sl&&!slotFull(sl)&&!sl.opt&&(sl.k==='match'||sl.k==='promo'));const rest=l.filter(x=>!top.includes(x));
 const subOf=(g,xs)=>g===A_MUST?'Handled':g===A_CH?`${xs.filter(x=>x.s[0]==='ok').length} of ${xs.length} taken`:g===A_MIND?'Risks on tonight\'s card':'Deadlines that aren\'t on the card';
 const secs=GRP.map(([g,t])=>{const xs=rest.filter(x=>x.g===g);if(!xs.length)return '';
  return `<details class="atg" ${OPEN[g]?'open':''} ontoggle="attnOpen('${g}',this.open)"><summary><span>${t}</span><span class="tiny muted">${subOf(g,xs)}</span></summary><div class="atl">${xs.map(rowHtml).join('')}</div></details>`}).join('');
 const cnt=GRP.map(([g,t])=>{const n=rest.filter(x=>x.g===g).length;return n?`${n} ${g===A_MUST?'handled':g===A_CH?(n>1?'chances':'chance'):g===A_MIND?'to keep in mind':'front office'}`:''}).filter(Boolean).join(' · ');
 return `<div class="card attn"><div class="row sb"><div class="h small" style="margin:0">Needs your attention</div>${top.length?`<span class="tg bad">${top.length} to fix</span>`:open?'':'<span class="tg good">Ready</span>'}</div>
 ${top.length?`<div class="atl attop">${top.map(rowHtml).join('')}</div>`:`<div class="muted tiny" style="margin-top:6px">✓ ${open?'Nothing else needs you before the show.':'Nothing is blocking tonight\'s show.'}</div>`}
 ${rest.length?`<details class="atmore" ${OPEN.more?'open':''} ontoggle="attnOpen('more',this.open)"><summary><span>Everything else</span><span class="tiny muted">${cnt}</span></summary>${secs}</details>`:''}
 <div class="tiny muted" style="margin-top:8px"><a href="#" onclick="openBrief();return false" style="color:var(--gold2)">📰 Read this week's news ›</a></div></div>`}
window.attnPanel=attnPanel;
window.attnOpen=(g,o)=>{if(OPEN)OPEN[g]=o};
/* chips on each segment of the running order: promises it keeps or breaks, heat, creative control */
window.attnChips=function(i){let l;try{l=attnItems()}catch(e){return ''}const out=[];l.forEach(x=>{if(!x.chip)return;let c=null;try{c=x.chip(i)}catch(e){}if(c)out.push(c)});
 return out.map(([k,t])=>`<span class="tg ${k==='ok'?'good':k==='b'?'bad':'warnt'}">${k==='ok'?'✓ ':k==='b'?'✗ ':''}${esc(t)}</span>`).join('')};
/* what a wrestler is asking for or was promised (wrestler cards, the picker) */
window.attnAsk=function(id){const m=attnAskMap();return m.get(id)||null};
window.attnAskMap=function(){const m=new Map();let l=[];try{l=attnItems()}catch(e){}l.forEach(x=>{if(x.request&&!m.has(x.request))m.set(x.request,{open:x.id==='pitch',t:x.askT||x.h})});return m};
/* go-live check: anything in "Before you go live" still open (contracts and crises have their own checks) */
let OK_WK=-1;
window.attnGate=function(){if(OK_WK===AW())return false;let l;try{l=attnItems()}catch(e){return false}const bad=l.filter(x=>x.g===A_MUST&&x.s[0]==='b'&&x.gate!==false);if(!bad.length)return false;
 openModal(`<div class="h mhd">Before you go live</div><p class="muted" style="margin-top:0">${bad.length===1?'One thing on your checklist is still open:':`${bad.length} things on your checklist are still open:`}</p>${bad.map(rowHtml).join('')}
 <button class="btn" onclick="closeModal()">Fix it first</button><button class="btn sec" onclick="attnGoAnyway()">Go live anyway</button>`);return true};
window.attnGoAnyway=function(){OK_WK=AW();closeModal();goLive()};
window.attnBookMatch=function(i,id){closeModal();if(typeof openMatchWith==='function')openMatchWith(i,id)};
window.attnBookPromo=function(i,id){closeModal();if(typeof tcGo==='function'&&tcGo(i,[id]))return;if(typeof openPromo==='function')openPromo(i)};
window.attnNeg=function(id){closeModal();dealNegotiate(id)};
window.attnResign=function(id){resign(id);render()};

/* ===================== THIS WEEK PANEL (news on Home, v324) ===================== */
function sigOf(x){const id=x.id;
 if(id==='mand'){const md=S.mand&&S.mand.p;return md?md.k+(md.due-S.week<=0?'|due':''):''}
 if(id==='idle'){return (x.who||[]).join(',')}
 if(id==='tired')return (x.who||[]).slice().sort().join(',');
 if(/^mor/.test(id))return x.h;
 if(/^mitb/.test(id))return x.s&&x.s[0];
 if(/^stale/.test(id))return x.h.includes('has gone stale')?'stale':'soon';
 if(/^con/.test(id)){const w=S.w[(x.who||[])[0]];return w?(w.con<=1?'last':w.con<=CON_URGENT?'urgent':'soon'):x.h}
 return x.h}
const nmC=w=>w?(w.al==='h'?'heel':'face'):'';
const newH=on=>on?'<span class="rdn">New</span>':'';
/* v324: the briefing is news, not decisions. Anyone who needs an answer comes to the office door (inbox.js), anything
   about tonight's card lives on the Book screen's checklist, and what's left — what happened since last week, the
   locker room, the market, what's coming — is the "This week" panel on Home. Nothing in it is a decision: names open
   the wrestler, and the only way out of it is a link to the Book screen. Rows that changed since last week carry NEW;
   the panel shows the first few and folds the rest (the choice sticks). */
const WK_SHOW=8;
const nmA=w=>`<a href="#" onclick="showW('${w.id}');return false" class="${nmC(w)}">${esc(w.name)}</a>`;
const strip=h=>String(h).replace(/<button[\s\S]*?<\/button>/g,'').replace(/<div class="brow[^"]*"[^>]*>/g,'').replace(/<\/div>\s*$/,'').replace(/closeModal\(\);/g,'');
function wkRows(secs){const l=attnItems();
 const sec=i=>secs.filter(x=>x.i===i);const out=[];const add=(grp,k,ic,html,sig)=>out.push({grp,k,ic,html,sig:sig==null?String(html).replace(/<[^>]+>/g,''):sig});
 const mine=ownList('p');
 /* since last week */
 sec('📬').forEach(x=>x.rows.forEach((r,j)=>add('Since last week','calls'+j,'📬',strip(r))));
 sec('🏟️').forEach(x=>x.rows.forEach((r,j)=>add('Since last week','roh'+j,'🏟️',strip(r))));
 /* v718: which crowds have been moving the same way for a while */
 if(typeof fbSliding==='function'){const dn=fbSliding('p'),up=fbGrowing('p');const it=(x,w)=>`${fgLbl(x.g)} ${w} ${Math.abs(x.n)} shows in a row <span class="${x.n<0?'bad':'good'}">(${fbSgn(x.sum)})</span>`;
  if(dn.length)add('Since last week','slide','📉',`Slipping: ${dn.map(x=>it(x,'down')).join(', ')}. <span class="muted">They want ${esc(fbWant(dn[0].g))}.</span>`,'dn'+dn.map(x=>x.g+x.n).join(','));
  if(up.length)add('Since last week','grow','📈',`Growing: ${up.map(x=>it(x,'up')).join(', ')}.`,'up'+up.map(x=>x.g+x.n).join(','))}
 /* backstage */
 const sad=l.filter(x=>/^mor/.test(x.id)).map(x=>S.w[x.who[0]]).filter(Boolean).sort((a,b)=>a.mor-b.mor);
 if(sad.length){const off=sad.filter(w=>w.mor<SIT_MOR);add('Backstage','mor','😒',`Unhappy: ${sad.map(w=>`${nmA(w)} <span class="muted">(${esc(moodW(w.mor).toLowerCase())})</span>`).join(', ')}.${off.length?` <span class="bad">${esc(off.map(L).join(' and '))} could go off-script in a match.</span>`:''} A win, a main-event spot or a sit-down interview helps.`,sad.map(w=>w.id+moodW(w.mor)).join(','))}
 /* v362: the whole locker room's mood — below LR_MID every segment on the show pays a little */
 try{if(typeof lockerMood==='function'&&LR_K&&mine.length){const lm=lockerMood('p');if(lm<LR_MID)add('Backstage','lr','🌧️',`The locker room is down (average morale ${Math.round(lm)}). Everyone's work suffers a little until it picks up: keep promises, answer pitches, get people on TV.`,'lr'+Math.round(lm/3))}}catch(e){}
 const inj=mine.filter(w=>w.inj).sort((a,b)=>a.inj-b.inj);
 if(inj.length)add('Backstage','inj','🚑',`Out: ${inj.map(w=>`${nmA(w)} <span class="muted">(${w.rein?'retraining':w.susp?'suspended':'injured'}, ${w.inj} wk${w.inj===1?'':'s'})</span>`).join(', ')}.`,inj.map(w=>w.id).join(','));
 const ti=l.find(x=>x.id==='tired');if(ti){const ws=(ti.who||[]).map(id=>S.w[id]).filter(Boolean);const ex=ws.filter(w=>w.fat>=FAT_RISK);
  add('Backstage','tired','🔋',`${ex.length?'Exhausted':'Worn down'}: ${ws.map(nmA).join(', ')}. ${ex.length?'Rest the exhausted ones or risk an injury.':'Tired wrestlers work a little slower.'}`,ws.map(w=>w.id).sort().join(','))}
 sec('☢️').forEach(x=>x.rows.forEach((r,j)=>add('Backstage','beef'+j,'☢️',strip(r))));
 l.filter(x=>/^stale/.test(x.id)).forEach(x=>{const [A,B]=(x.who||[]).map(id=>S.w[id]);if(!A||!B)return;add('Backstage',x.id,'🥱',`${nmA(A)} vs ${nmA(B)} ${esc(x.h.replace(A.name+' vs '+B.name+' ',''))}. <span class="muted">Pay it off at a PPV or blow it off on TV.</span>`,sigOf(x))});
 /* front office */
 l.filter(x=>x.id==='arrive'||/^fa/.test(x.id)).forEach(x=>{(x.who||[]).map(id=>S.w[id]).filter(Boolean).forEach(w=>{const last=x.id!=='arrive';
  add('Front office',(last?'fa':'arr')+w.id,'🆕',`${nmA(w)} <span class="muted">· POP ${Math.round(w.pop)}</span> ${last?`— last week to sign (${money(signCost(w))})`:`just hit the market — wants an offer, and ${esc(S.rival||'the rival')} can bid`}`,last?'last':'new')})});
 const th=l.find(x=>x.id==='thin');if(th)add('Front office','thin','📋',`${esc(th.h)}. <span class="muted">${esc(th.d)}</span>`,th.h);
 secs.filter(x=>x.i==='📨'&&/^Sealed offers/.test(x.t)).forEach(x=>x.rows.forEach((r,j)=>add('Front office','offer'+j,'📨',strip(r))));
 secs.filter(x=>x.i==='🔁'&&/Your trade offers/.test(x.t)).forEach(x=>x.rows.forEach((r,j)=>{const m=r.match(/tradeWithdraw\('([^']+)'\)/);add('Front office','trade'+j,'🔁',strip(r)+(m?` <a href="#" class="muted" onclick="wkTradeX('${m[1]}');return false">Withdraw?</a>`:''))}));
 /* whatever's left of the office's own sections once the line has taken the decisions (followed prospects and the like) */
 secs.filter(x=>['🕵️','⏳','📝','📼','🤝','👀','📣'].includes(x.i)||x.i==='🚑'&&/^Medical/.test(x.t||'')).forEach(x=>(x.rows||[]).forEach((r,j)=>{const t=strip(r);if(t.replace(/<[^>]+>/g,'').trim())add('Front office',x.i+j,x.i,t)}));
 return out}
/* v630: the week's banner on Home is the network mandate (the Book screen has them as one-line Goals, v641); when the crowd is chanting for someone (every so
   often), the chant sits underneath it in the same banner */
function chantRow(where){if(typeof weekTick==='function'&&(!S.chant||!S.chant.p||S.chant.p.w!==AW()))weekTick();
 const ch=S.chant&&S.chant.p;const w=ch&&ch.id&&S.w[ch.id];if(!w||ch.w!==AW()||ch.hit||w.own!=='p'||w.inj)return '';
 const on=onCardW(w.id);
 const act=on?'<span class="chon">✓ On tonight\'s card</span>':`<button class="chbtn" onclick="go('book')">Book ${esc(L(w))} ›</button>`;
 return `<div class="chsub ${on?'got':''}"><div class="chk">📣 The crowd is chanting</div><div class="chq">${esc(ch.t)}</div><div class="chr"><span class="chf" onclick="showW('${w.id}')">${face(w)}</span><span class="cht"><b>${esc(w.name)}</b><small>On the card: +${CHANT_ST>=.5?'½':'¼'}★, popularity and fans</small>${act}</span></div></div>`}
function mandRow(){const md=S.mand&&S.mand.p;if(!md||typeof MANDS==='undefined'||!MANDS[md.k])return '';
 /* a mandate the executive hasn't presented at the office door yet stays his to announce */
 if(typeof mandDue==='function'&&mandDue())return '';const M=MANDS[md.k],left=md.due-S.week;
 if(md.done)return `<div class="mdh mds"><div class="chk">📺 Network mandate</div><div class="mdq">${M.i} ${esc(M.n)}</div><div class="mdd ${md.done==='ok'?'good':'bad'}">${md.done==='ok'?`✅ Delivered · +${money(md.cash)}, +${fmtFans(md.fans)} fans`:`❌ Missed · −${fmtFans(MAND_MISS)} fans`}</div></div>`;
 /* on track: one line; the full banner only while it still needs something from tonight's card */
 const lv=typeof mandLive==='function'?mandLive(md):null;const wl=left<=0?'Due tonight':`${left} week${left>1?'s':''} left`;
 if(lv&&lv.s==='y')return `<div class="mdh mds"><div class="chk">📺 Network mandate · ${wl}</div><div class="mdq">${M.i} ${esc(M.n)}</div><div class="mdd good">✅ On track${lv.t?` · ${esc(lv.t)}`:''} · +${money(md.cash)}, +${fmtFans(md.fans)} fans</div></div>`;
 return `<div class="mdh"><div class="chk">📺 Network mandate · ${left<=0?'Due tonight':`${left} week${left>1?'s':''} left`}</div><div class="mdq">${M.i} ${esc(M.n)}</div><div class="mdd">+${money(md.cash)} and +${fmtFans(md.fans)} fans · miss it: −${fmtFans(MAND_MISS)} fans</div>${typeof liveLine==='function'?liveLine(mandLive(md),'This card'):''}</div>`}
/* v736: this week's goal sits under the mandate in the week's banner, the same shape */
function goalRow(){if(typeof weekTick==='function'&&(!S.goal||!S.goal.p||S.goal.p.w!==AW()))weekTick();
 const g=S.goal&&S.goal.p;if(!g||g.w!==AW()||g.done||typeof GOALS==='undefined'||!GOALS[g.k])return '';const G=GOALS[g.k];
 let lv=null;try{lv=typeof goalLive==='function'?goalLive(g.k):null}catch(e){}
 return `<div class="mdh mdg"><div class="chk">🎯 This week's goal</div><div class="mdq">${G.i} ${esc(G.n)}</div><div class="mdd">+${money(goalCash(g))} and +${fmtFans(g.fans)} fans · no penalty for missing it</div>${lv&&typeof liveLine==='function'?liveLine(lv,'This card'):''}</div>`}
window.mandHero=function(where){if(!S||S.phase!=='season'||typeof mpLockedQuiet==='function'&&mpLockedQuiet())return '';
 const m=mandRow(),gl=goalRow(),c=chantRow(where);if(!m&&!gl&&!c)return '';
 return `<div class="card chanth ${m||gl?'hasm':''} ${c?'hasc':''}">${m}${gl}${c}</div>`};
/* v641: the Book screen's Goals panel — the mandate, this week's goal (v736), the crowd's chant and every running arc, one line each, above
   tonight's card (each line opens the full thing) */
window.bookGoals=function(){if(!S||S.phase!=='season'||typeof mpLockedQuiet==='function'&&mpLockedQuiet())return '';const rows=[];
 const md=S.mand&&S.mand.p;if(md&&typeof MANDS!=='undefined'&&MANDS[md.k]&&!(typeof mandDue==='function'&&mandDue())){const M=MANDS[md.k],left=md.due-S.week;
  if(md.done)rows.push({i:M.i,t:M.n,sub:md.done==='ok'?`Delivered · +${money(md.cash)}, +${fmtFans(md.fans)} fans`:`Missed · −${fmtFans(MAND_MISS)} fans`,right:md.done==='ok'?'✅ Done':'❌ Missed',bad:md.done!=='ok'});
  else{let lv=null;try{lv=typeof mandLive==='function'?mandLive(md):null}catch(e){}const st=lv&&lv.s==='n'&&/^Nothing booked/.test(lv.t||'')?'':{y:'On track',m:'Could happen',n:'Not yet',x:'Not this week'}[lv&&lv.s]||'';
   rows.push({i:M.i,t:M.n,sub:`${lv&&lv.t?lv.t+' · ':''}+${money(md.cash)}, +${fmtFans(md.fans)} fans`,right:st,small:left<=0?'Due tonight':`${left} wk${left>1?'s':''} left`,good:lv&&lv.s==='y',bad:left<=0&&!(lv&&lv.s==='y')})}}
 {if(typeof weekTick==='function'&&(!S.goal||!S.goal.p||S.goal.p.w!==AW()))weekTick();const g=S.goal&&S.goal.p;
  if(g&&g.w===AW()&&!g.done&&typeof GOALS!=='undefined'&&GOALS[g.k]){const G=GOALS[g.k];let lv=null;try{lv=typeof goalLive==='function'?goalLive(g.k):null}catch(e){}
   const st=lv&&lv.s==='n'&&/^Nothing booked/.test(lv.t||'')?'':{y:'On track',m:'Could happen',n:'Not yet',x:'Not this week'}[lv&&lv.s]||'';
   rows.push({i:G.i,t:G.n,sub:`${lv&&lv.t?lv.t+' · ':''}+${money(goalCash(g))}, +${fmtFans(g.fans)} fans`,right:st,small:'This week',good:lv&&lv.s==='y'})}}
 {if(typeof weekTick==='function'&&(!S.chant||!S.chant.p||S.chant.p.w!==AW()))weekTick();const ch=S.chant&&S.chant.p;const w=ch&&ch.id&&S.w[ch.id];
  if(w&&ch.w===AW()&&!ch.hit&&w.own==='p'&&!w.inj){const on=onCardW(w.id);const b=on?null:bookBtn(w.id,'Book them');
   rows.push({i:'📣',t:esc(ch.t),sub:`The crowd wants ${w.name} · on the card: +${CHANT_ST>=.5?'½':'¼'}★, popularity and fans`,face:w.id,btn:on?null:b,right:on?'✓ On the card':'',good:on})}}
 let A={rows:[],open:0};if(typeof arcGoalRows==='function')A=arcGoalRows();rows.push(...A.rows);
 if(!rows.length)return '';
 const row=r=>`<div class="gl ${r.on?'tap':''}"${r.on?` onclick="${r.on}" tabindex="0" role="button"`:''}><span class="gli">${r.face&&S.w[r.face]?`<span class="glf">${face(S.w[r.face])}</span>`:r.i}</span><span class="glt"><b>${esc(r.t)}</b>${r.who?` <em>${esc(r.who)}</em>`:''}<small>${esc(r.sub||'')}</small></span><span class="glr ${r.bad?'bad':r.good?'good':''}">${r.btn?`<button class="chbtn" onclick="event.stopPropagation();${r.btn[1]}">${esc(r.btn[0])}</button>`:esc(r.right||'')}${r.small?`<small>${esc(r.small)}</small>`:''}</span></div>`;
 return `<div class="card bkgoals"><div class="row sb"><div class="h small" style="margin:0">Goals</div><a href="#" class="tiny" style="color:var(--gold2)" onclick="go('arcs');return false">${A.open>0?`${A.open} open arc slot${A.open>1?'s':''} ›`:'Arcs ›'}</a></div>${rows.map(row).join('')}</div>`};
window.wkTradeX=function(id){openModal(`<div class="h mhd">🔁 Withdraw this trade offer?</div><p class="muted">No answer yet — pulling it back costs nothing.</p><button class="btn" onclick="tradeWithdraw('${id}');closeModal();render()">Withdraw it</button><button class="btn sec" onclick="closeModal()">Keep it on the table</button>`)};
window.wkFold=function(){S.wkOpen=!S.wkOpen;save();render()};
window.weekPanel=function(){if(!S||S.phase!=='season'||typeof mpLockedQuiet==='function'&&mpLockedQuiet())return '';let rows=[],l=[];
 let secs=[];try{secs=briefItems()}catch(e){console.warn(e)}
 try{rows=wkRows(secs);l=attnItems()}catch(e){console.warn('week panel',e);return ''}
 /* NEW since last week: each row's signature against what it said when this week started */
 if(!S.wkBase||S.wkBase.w!==AW())S.wkBase={w:AW(),sig:Object.assign({},S.wkSig||{}),first:!S.wkSig};
 const base=S.wkBase.sig;S.wkSig=S.wkSig||{};rows.forEach(r=>{S.wkSig[r.k]=r.sig});
 rows.forEach(r=>{r.nw=!S.wkBase.first&&base[r.k]!==r.sig});
 /* new rows first within each group, groups in a fixed order */
 const G=['Backstage','Since last week','Front office'];rows.sort((a,b)=>G.indexOf(a.grp)-G.indexOf(b.grp)||(b.nw-a.nw));
 const must=l.filter(x=>x.g===A_MUST&&x.s&&x.s[0]==='b').length,ch=l.filter(x=>x.g===A_CH&&x.s&&x.s[0]!=='ok').length;
 let cal=[];{const c=secs.find(x=>x.i==='🗓️');if(c)cal=c.rows.map(strip).filter(r=>!/injured|suspended|retraining/.test(r)&&!/^\s*(📅|👑)/.test(r))}/* the next PPV is on Home's PPV strip, a vacant title has its own line, and who's out (hurt, suspended, retraining) is Backstage's Out: line */
 {const b=l.find(x=>x.id==='bng');if(b&&/weeks?$/.test(b.h)||b&&/next week/.test(b.h))cal.unshift(`🩸 <b>${esc(b.h)}</b> — build a faction war with real heat`)}
 const open=!!S.wkOpen,shown=open?rows:rows.slice(0,WK_SHOW),more=rows.length-shown.length,nNew=rows.filter(r=>r.nw).length;
 let g0='';const body=shown.map(r=>{const h=r.grp!==g0?`<div class="wkg">${esc(r.grp)}</div>`:'';g0=r.grp;return `${h}<div class="wkr"><span class="wki">${r.ic}</span><span>${r.html}${r.nw?newH(1):''}</span></div>`}).join('');
 const tonight=must||ch?`<a href="#" class="wkt ${must?'bad':''}" onclick="go('book');return false"><span>${must?`<b>${must}</b> to handle before you go live`:''}${must&&ch?' · ':''}${ch?`<b>${ch}</b> chance${ch===1?'':'s'} tonight`:''}</span><span>On the Book screen ›</span></a>`:'';
 return `<div class="card wkp" id="wkp"><div class="row sb"><div class="h wkh" style="margin:0">📰 Backstage this week${nNew?` <span class="rdn">${nNew} new</span>`:''}</div></div>
 ${tonight}${body||'<div class="muted" style="margin-top:6px">All quiet backstage.</div>'}${more>0||open&&rows.length>WK_SHOW?`<button class="wkm" onclick="wkFold()">${open?'Show less ▴':`${more} more ▾`}</button>`:''}${cal.length?`<div class="wkc">${cal.map(r=>`<span>${r}</span>`).join('')}</div>`:''}</div>`};
(function(){const c=document.createElement('style');c.textContent=`.bkgoals .gl{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}.bkgoals .row+.gl{margin-top:6px}
.bkgoals .gl.tap{cursor:pointer}.bkgoals .gli{font-size:16px;text-align:center}.bkgoals .glf .fav{width:24px;height:24px;display:block}
.bkgoals .glt{font-size:14px;line-height:1.25;min-width:0}.bkgoals .glt b{color:var(--text,#fff)}.bkgoals .glt em{font-style:normal;color:var(--mut);font-size:12.5px}
.bkgoals .glt small{display:block;color:var(--mut);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bkgoals .glr{font:800 italic 12px/1.15 'BC',sans-serif;letter-spacing:.05em;text-transform:uppercase;color:var(--gold2);text-align:right;white-space:nowrap}
.bkgoals .glr small{display:block;color:var(--mut);font-size:11px;margin-top:2px}.bkgoals .glr.bad{color:#ff6b61}.bkgoals .glr.good{color:var(--good)}
.bkgoals .chbtn{margin:0!important;min-height:30px!important;padding:4px 10px!important;font-size:13px!important}
.wkp .wkg{margin:12px 0 2px;font:800 11px 'BC',sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--gold2)}
.wkp .wkr{display:flex;gap:8px;align-items:flex-start;padding:7px 0;border-top:1px solid var(--line);font-size:14px;line-height:1.35}.wkp .wkg+.wkr{border-top:0}
.wkp .wki{flex:none;width:20px;text-align:center}.wkp .wkr a{color:inherit;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:2px}
.wkp .wkr a.heel{color:#ff9a90}.wkp .wkr a.face{color:#8cc8ff}
.wkp .wkt{display:flex;justify-content:space-between;gap:8px;margin:10px 0 2px;padding:9px 11px;border:1px solid var(--line);border-left:3px solid var(--gold);color:var(--text);text-decoration:none;font-size:13.5px}
.wkp .wkt.bad{border-left-color:#ff6b61}.wkp .wkt span:last-child{color:var(--gold2);font-weight:700;white-space:nowrap}
.wkp .wkm{display:block;width:100%;margin-top:6px;padding:8px;background:none;border:1px solid var(--line);color:var(--mut);font:700 12px 'BC',sans-serif;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}
.wkp .wkh{font-size:19px;color:var(--gold2)}
.chanth{border-left:4px solid var(--gold);background:linear-gradient(100deg,rgba(242,193,78,.16),rgba(242,193,78,.03) 70%),var(--card,#17181d)}
.chanth .chk{font:800 12px 'BC',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--gold2)}
.chanth .chq{font:900 italic 30px/1.05 'BC',sans-serif;text-transform:uppercase;margin:4px 0 10px;overflow-wrap:anywhere}
.chanth .mdq{font:900 italic 26px/1.05 'BC',sans-serif;text-transform:uppercase;margin:4px 0 6px;overflow-wrap:anywhere}
.chanth .mdh.mds .mdq{font-family:inherit;font-style:normal;font-weight:700;font-size:15px;line-height:1.3;text-transform:none;margin:3px 0 2px}.chanth .mdh.mds .mdd{font-weight:600;font-size:12.5px}.chanth.hasm:not(.hasc):has(.mds){border-left-width:3px;background:var(--card,#17181d)}
.chanth .mdh+.mdh{margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}.chanth .mdh.mdg .mdq{font-family:inherit;font-style:normal;font-weight:700;font-size:15px;line-height:1.3;text-transform:none;margin:3px 0 2px}
.chanth .mdd{color:var(--mut);font-size:13px}.chanth .mdd.good{color:var(--good);font-weight:700}.chanth .mdd.bad{color:var(--bad,#e5484d);font-weight:700}.chanth .mdh .glive{margin-top:6px}
.chanth.hasm .chsub{margin-top:12px;padding-top:10px;border-top:1px solid rgba(242,193,78,.28)}.chanth.hasm .chsub .chq{font-size:22px;margin:2px 0 8px}
.chanth .chr{display:flex;gap:12px;align-items:center}
.chanth .chf{flex:none;cursor:pointer}html .chanth .chf .fav,html.lk-hy .chanth .chf .fav,html.tcards.lk-hy .chanth .chf .fav{display:block;width:60px;height:80px;overflow:hidden}.chanth .chf .fav img,.chanth .chf .fav svg{width:100%;height:100%;object-fit:cover;object-position:50% 18%}
.chanth .cht{display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-width:0}.chanth .cht b{font-size:16px}.chanth .cht small{color:var(--mut);font-size:12.5px}
.chanth .chbtn,.bkgoals .chbtn{margin-top:4px;min-height:36px;padding:6px 14px;border:0;background:var(--gold);color:#16120a;font:900 italic 15px 'BC',sans-serif;text-transform:uppercase;cursor:pointer}
.chanth .chon{margin-top:4px;color:var(--good);font-weight:700;font-size:13.5px}
.wkonly{display:none}.wkp .wkonly{display:inline}
.wkp .wkc{display:flex;flex-direction:column;gap:3px;margin-top:10px;padding-top:8px;border-top:1px solid var(--line);font-size:12.5px;color:var(--mut)}`;document.head.appendChild(c)})();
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
const L=w=>w.name.split(' ').slice(-1)[0];
/* the four ingredients of a match */
function mdOf(m,sh){const r=rateMatch(m,{ppv:sh.ppv,allin:sh.ppv&&SUPER(S.week),preview:true});if(!r.bd||isSq(m))return {r,sq:true};
 /* v392: parts are found by name. v626: each part carries its bucket (b Basics, s Story, n Spectacle, c Condition) */
 const P=r.bd.parts;const NM={chem:'Crowd matchup & alignment',spark:'How they actually clicked',heat:'Feud heat',stip:'Stipulation',title:'Title on the line',chaos:'Multi-person chaos',traits:'Traits',mom:'Momentum',occ:'The occasion',ri:'Run-in',boil:'Boiling over',promise:'Promise payoff',hype:'Hyped on the mic tonight'};
 const ix=k=>k==='role'?2:k==='fin'?P.findIndex(p=>p[0]===FINS[finOf(m)].n):P.findIndex(p=>p[0]===NM[k]);
 const v=k=>{const i=ix(k);return (i>=0&&P[i]&&P[i][1])||0};
 const ws=m.sides.flat().map(id=>S.w[id]).filter(Boolean);
 const sum=k=>P.filter(x=>x[2]===k).reduce((a,x)=>a+x[1],0);
 const bS=uRaw(r.bd.base+sum('b')),sS=sum('s')/STAR_PER,nS=P.filter(x=>x[2]==='n').reduce((a,x)=>a+Math.max(0,x[1]),0)/STAR_PER;
 const pos=['stip','chaos','traits','fin','occ','ri'].map(k=>{const i=ix(k);return [k,v(k),i>=0&&P[i]?P[i][0]:'']});
 /* Basics: 4 pips is what the crowd expects (MB_BAR); Story fills by 0.3★ (5 = the most a story adds); Spectacle by 0.15★ */
 const p={basics:bS<MB_BAR-1?1:bS<MB_BAR-.5?2:bS<MB_BAR-.05?3:bS<MB_BAR+.4?4:5,story:sS<=.05?0:clamp(Math.ceil(sS/.3),1,5),big:nS<=.05?0:clamp(Math.ceil(nS/.15),1,5),star:starP(ws)};
 const back=[];
 const tired=ws.filter(w=>sta(w)<100-FAT_OK);if(tired.length)back.push(['b',`${tired.map(L).join(', ')} ${tired.length>1?'are':'is'} tired — a little slower tonight`]);
 const spent=ws.filter(w=>sta(w)>=100-FAT_OK&&sta(w)-fatGain(w,m,sh.ppv)<100-FAT_RISK);if(spent.length)back.push(['w',`${spent.map(L).join(', ')} will be spent after this`]);
 pos.forEach(([k,val,lab])=>{if(val<-.2)back.push(['b',k==='stip'?`${STIPS[stipKey(m)].n} doesn't suit their styles`:k==='fin'?`${lab} feels cheap here`:`${lab} works against it`])});
 if(r.chem<0)back.push(['b','They don\'t click in the ring']);
 if(ws.length===2&&ws[0].al===ws[1].al&&!m.tour&&!(ws[0].ring>=85&&ws[1].ring>=85))back.push(['w',`${ws[0].al==='f'?'Face vs face':'Heel vs heel'} — heat builds slowly`]);
 if(r.rep)back.push(['w',`Met last week — builds ${r.repLight?'75%':'half'} heat`]);
 if(r.stale)back.push(['w','The feud is stale and cooling']);
 ws.filter(w=>w.mor<SIT_MOR).forEach(w=>back.push(['w',`${L(w)} is unhappy and may go off-script`]));
 /* the why behind each row */
 const big=ws.length>2;const top=ws.slice().sort((a,b)=>b.ring-a.ring);
 const rg=ws.reduce((a,w)=>a+w.ring,0)/Math.max(1,ws.length),weakR=rg<80,weakM=r.chem<6;
 const talentW=p.basics>=5?(big?`${top.slice(0,2).map(w=>w.name).join(' and ')} carry it, and the matchup clicks`:'Great workers in a matchup that clicks'):p.basics>=4?'Solid basics: what the crowd expects':`Under what the crowd expects — ${weakR&&weakM?'still building in the ring, and the matchup doesn\'t click':weakR?'still building in the ring':weakM?'the matchup doesn\'t click':'close, but not quite there'}`;
 const h=Math.round(r.heat);const fi=(()=>{let b=null;for(let i=0;i<m.sides.length;i++)for(let j=i+1;j<m.sides.length;j++)for(const a of m.sides[i])for(const c of m.sides[j]){const f=feudInfo(a,c);if(f&&(!b||f.h>b.h))b=f}return b})();
 const fh=fi?Math.round(fi.h):0;
 /* v645: in a tag or multi-person match the heat is shared across the ring — say so, with the hottest pair's own heat beside it */
 const he=Math.round(r.heat||0);let teamW='';if(big&&fi&&fh-he>=3){let hp=null,n=0;for(let i=0;i<m.sides.length;i++)for(let j=i+1;j<m.sides.length;j++)for(const a of m.sides[i])for(const c of m.sides[j]){const f=feudInfo(a,c);if(f&&f.h>=8)n++;if(f&&(!hp||f.h>hp.h))hp={h:f.h,a,c}}
  const tier=heatName(he);const tm=m.sides.some(s=>s.length>1);
  teamW=`${tier} — ${tm?'team':'ring'} heat ${he}, shared across everyone in the ring. ${n>1?'Hottest':'Only'} ${L(S.w[hp.a])} vs ${L(S.w[hp.c])} (heat ${fh})${n>1?'':': feud the others too to raise it'}`}
 const storyW=[teamW?teamW:fi?(fi.h>=FEUD_PAY?`${heatName(fi.h)} (heat ${fh}) — ready to pay off`:`${heatName(fi.h)} (heat ${fh}). A promo builds it`):'No feud between them yet',
  m.title&&S.titles[m.title]?`${S.titles[m.title].n} title on the line`:'',v('promise')?'Delivers a promised match':'',v('boil')?'Boiling over after weeks of talk':'',v('hype')?'Built up on the mic earlier tonight':'',v('mom')>.3?'On a hot streak':''].filter(Boolean).join(' · ');
 const sk=stipKey(m);/* v644: only Spectacle parts, and only ones big enough to light a pip */
 const ex=pos.filter(x=>x[1]>STAR_PER*.05&&['stip','fin','occ','ri'].includes(x[0])).map(x=>x[0]==='stip'?`${STIPS[sk].n} suits them`:x[0]==='occ'?(sh.ppv?'The big-show crowd':'A special occasion'):x[0]==='fin'?`${x[2]} adds drama`:x[2]);
 let extrasW=ex.length?ex.join(' · '):'A regular TV match';let sug='';
 if(sk==='std'&&!m.tour&&!isSp(m)&&m.type!=='gauntlet'){const best=Object.entries(STIPS).filter(([k,s])=>k!=='std'&&stipOk(k,m.type,sh.ppv)).map(([k,s])=>[k,ws.reduce((a,w)=>a+stipBon(w,k,false),0)/ws.length]).sort((a,b)=>b[1]-a[1])[0];if(best&&best[1]>=3){sug=STIPS[best[0]].n;extrasW+=` · a stipulation that suits them: ${sug}`}}
 return {r,p,back,talentW,storyW,extrasW,fi,ex,sug}}
window.mdOf=mdOf;
/* v642: Star power — how much a match draws the Casuals. It reads the two biggest names in it (popularity); it never changes
   the stars, only who tunes in. */
function starTop(ws){return (ws||[]).slice().sort((a,b)=>b.pop-a.pop)}
function starV(ws){const t=starTop(ws).map(w=>w.pop);return t.length?(t[0]+(t[1]!=null?t[1]:t[0]))/2:0}
function starP(ws){const v=starV(ws);return !v?0:v<62?1:v<70?2:v<78?3:v<86?4:5}
function starW(ws){const t=starTop(ws),p=starP(ws);if(!t.length)return ['',''];const nm=t.slice(0,p>=4?2:1).map(w=>w.name.split(' ').slice(-1)[0]).join(' & ');
 return [p>=5?'Huge draw':p>=4?'Big draw':p>=3?'Some draw':'Little draw',nm]}
Object.assign(window,{starP,starW,starV});
/* v455: how far the result can land from what's on paper, in the same words as live calls, with what's causing it */
window.firstMeet=function(m){try{if(!m||!Array.isArray(m.sides)||m.sides.length<2)return false;for(let i=0;i<m.sides.length;i++)for(let j=i+1;j<m.sides.length;j++)for(const a of m.sides[i])for(const b of m.sides[j])if(a&&b&&S.w[a]&&S.w[b]&&!metPair(a,b))return true}catch(e){}return false};
function swingWhy(m){const l=[];try{const sk=stipKey(m);if(sk!=='std'&&STIPS[sk])l.push(STIPS[sk].n);const fn=finOf(m);if(fn!=='clean'&&FINS[fn])l.push(FINS[fn].n.toLowerCase()+' finish');if(riOn(m))l.push('a run-in');
 const rk=m.sides.flat().filter(id=>S.w[id]&&S.w[id].rookie).length;if(rk)l.push(rk>1?`${rk} rookies`:'a rookie');if(firstMeet(m))l.push('first meeting');
 else if(m.sides.some(sd=>sd.length>1&&sd.some((a,x)=>sd.some((b,y)=>y>x&&a&&b&&!metPair(a,b)))))l.push('a new team')}catch(e){}return l}
function swingRow(m,r){const sw=r.sw||3;const k=sw<=4.5?['Safe','good']:sw<=7.5?['Risky','warnt']:['Playing with fire','bad'];const why=swingWhy(m);
 return `<div class="row sb" style="padding-top:10px;margin-top:4px;border-top:1px solid var(--line)"><span class="muted">Swing</span><span><span class="tg ${k[1]}">${k[0]}</span>${why.length?` <span class="muted tiny">${esc(why.join(', '))}</span>`:` <span class="muted tiny">lands close to what's on paper</span>`}</span></div>`}
const row=(k,pp,why,help,q)=>`<div class="drow"><span class="k">${k}${help?` <button class="qm" onclick="${help}" aria-label="How ${k.toLowerCase()} works">?</button>`:''}</span>${segH(pp,q)}<span class="w">${why}</span></div>`;
const chipRow=(lab,l,g)=>l.length?`<div class="drow2"><span class="k ${g?'g':''}">${lab}</span><span>${l.map(([k,t])=>`<span class="tg ${k==='ok'?'good':k==='b'?'bad':'warnt'}" style="margin:2px 4px 2px 0">${k==='ok'?'✓ ':k==='b'?'✗ ':''}${esc(t)}</span>`).join('')}</span></div>`:'';
/* chips for a segment that isn't saved yet: try it on the card for a moment */
function chipsWith(i,seg){const c=S.card&&S.card.p;if(!c||i==null||!c[i])return [];const sv=c[i];let out=[];c[i]=Object.assign({},sv,{d:seg});
 try{(attnItems()||[]).forEach(x=>{if(!x.chip)return;try{const r=x.chip(i);if(r)out.push(r)}catch(e){}})}catch(e){}finally{c[i]=sv}return out}
/* v645: every chemistry chip says what earned it, not just a label */
function chipWhy(x,k){const t=x.t;
 if(k===0)return x.v<0?t:`${t}: ${x.v>=6?'made for each other':x.v>=4?'they click':x.v>=2?'an okay match':'not much spark'}`;
 if(t==='Dream match')return 'Dream match: two Ring 85+ workers, so the same side still works';
 if(t==='Face vs Face'||t==='Heel vs Heel')return `${t}: no good-vs-evil hook`;
 if(t==='Two Monsters')return 'Two Monsters: neither one wants to sell';
 if(t==='Daredevil spot-fest')return 'Daredevil spot-fest: two Daredevils raising the stakes';
 if(t==='Monster vs Underdog')return 'Monster vs Underdog: the classic chase';
 if(t==='History together')return x.v>=0?'History together: they\'ve clicked before':'History together: they haven\'t clicked before';
 let m;if((m=t.match(/^(.+) the underdog$/)))return `${m[1]} the underdog: an Underdog against a much bigger star`;
 if((m=t.match(/^(.+) carries it$/)))return `${m[1]} carries it: a Ring General with 10+ more Ring`;
 if((m=t.match(/^(.+)'s storytelling$/)))return `${m[1]}'s Storyteller trait`;
 return t}
/* v388: the read-only breakdown behind a booked slot's Details button (the old editors are gone) */
window.matchDetails=function(m,sh,i){const d=mdOf(m,sh);const r=d.r;
 if(d.sq)return `<div class="det"><div class="dh">Match details</div><div class="muted tiny" style="padding:8px 0">A squash is short: the winner's star power decides it.</div></div>`;
 const ws=m.sides.map(s=>s.map(id=>S.w[id]).filter(Boolean));let chem='';
 if(ws.length>=2&&ws[0][0]&&ws[1][0]){const a=ws[0][0],b=ws[1][0];chem=partsHtml(chemParts(a,b).map((x,k)=>Object.assign({},x,{t:chipWhy(x,k)})))+(metPair(a.id,b.id)?'':NEWPAIR)}
 const req=chipsWith(i,m);
 return `<div class="det"><div class="dh">Match details</div>
 ${row('Basics',d.p.basics,`${esc(d.talentW)}${chem?`<br>${chem}`:''}`,ws[0][0]?`styChart('${ws[0][0].id}','segDetails(${i})')`:null,0,4)}
 ${row('Story',d.p.story,esc(d.storyW))}
 ${row('Spectacle',d.p.big,esc(d.extrasW))}
 ${row('Star power',d.p.star,esc((()=>{const s=starW(m.sides.flat().map(id=>S.w[id]).filter(Boolean));return s[0]?`${s[0]} for the Casuals: ${s[1]}`:''})()))}
 ${chipRow('Requests',req,1)}${chipRow('Holding back',d.back)}
 ${swingRow(m,r)}
  ${ws.length>2||ws.some(s=>s.length>1)?`<details class="whyd" style="margin-top:8px"><summary>Full chemistry breakdown</summary>${whyMatch(m,sh)}</details>`:''}</div>`};/* one on one, Basics already lists every chip */
/* the small pip strip on a booked slot */
window.slotPips=function(m,sh,i){let d;try{d=mdOf(m,sh)}catch(e){return ''}const ch=attnChips(i);
 return `${d.sq?'':`<div class="mpip m4"><div>Basics${segH(d.p.basics)}</div><div>Story${segH(d.p.story)}</div><div>Spectacle${segH(d.p.big)}</div><div>Star power${segH(d.p.star)}</div></div>`}${ch||(!d.sq&&d.back.length)?`<div class="tags">${ch}${d.sq?'':d.back.slice(0,2).map(([k,t])=>`<span class="tg ${k==='b'?'bad':'warnt'}">${esc(t)}</span>`).join('')}</div>`:''}`};

/* promos: talent on the mic, how well the segment fits them, the story behind it, and your live calls */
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
  const back=[];if(f.rep)back.push(['b',`${f.msg||'Same segment as last week'} — half heat`]);[A,B].filter(Boolean).filter(w=>w.mor<SIT_MOR).forEach(w=>back.push(['w',`${L(w)} is unhappy and may go off-script`]));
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
 openModal(`<div class="row sb"><div class="h mhd" style="margin:0">${sl.k==='promo'?'Promo':(()=>{try{const l=mLab(S.card.p,i);return l.main?'Main event':l.lab}catch(e){return 'Match'}})()}</div><button class="mini" onclick="closeModal()">Close</button></div>${body}
 <button class="btn sec mt" onclick="closeModal();tcGo(${i})">Change it</button>`)};
window.promoPips=function(p,i){const d=pdOf(p);if(!d)return '';const ch=attnChips(i);
 return `<div class="mpip m3"><div>Basics${segH(d.p.talent)}</div><div>Story${segH(d.p.story)}</div><div>Your calls${pipH(0,1).replace('? ? ? ? ?','? ? ?')}</div></div>${ch||d.back.length?`<div class="tags">${ch}${d.back.slice(0,2).map(([k,t])=>`<span class="tg ${k==='b'?'bad':'warnt'}">${esc(t)}</span>`).join('')}</div>`:''}<div class="tellrow">${tellSpan(promoEst(p))}</div>`};

/* the matchup chart lives in traits.js (v425) */
})();
