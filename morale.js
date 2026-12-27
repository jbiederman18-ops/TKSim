/* Tony Khan Simulator — morale that reacts (v153).
   Every week, each wrestler on a GM's roster feels how they were used: TV time keeps them happy, sitting at home wears
   on them (stars feel it first), clean losses sting (more for stars, and most when they lose to someone below them),
   and being worn down or underpaid grinds on them. Very high morale settles back toward normal over time.
   Every change is logged with a reason (w.mw) and shown as "Mood" on the wrestler's card.
   When morale sinks, unhappy wrestlers escalate through the front-office situation system:
     under 55 — a pay grievance (they want a raise)
     under 45 — a walkout threat
     under 35 — a shoot promo on live TV, or airing grievances at the media scrum
     under 25 — (or after you call their bluff) they actually walk out
   Grievances are private to each GM in an online league, like every front-office situation. The offline rival's
   locker room keeps the old, simpler morale. Loaded after the main script; hooks in by wrapping globals. */
'use strict';
/* v366: star egos. A star (EGO_POP+ popularity) who isn't champion and hasn't been featured (main event, a 3½★+ match or
   promo, a PPV win) for EGO_AFTER weeks or more loses EGO_K morale a week, scaled by how crowded the top of your card is:
   your number of stars / EGO_ROOM. A roster stacked with stars has more egos than spotlights, so keeping them all happy
   takes rotation; a lighter roster is easier to keep happy. Human GMs only. */
let EGO_POP=80,EGO_ROOM=10,EGO_K=1,EGO_AFTER=2,EGO_BASE=0,EGO_X=0;
(function(){
const HUM=b=>b==='p'||(ON()&&!!b);
window.MOR_HUM=HUM;

/* ---------------- reasons ---------------- */
function mlog(w,d,t,apply){if(!w||!d)return;if(apply!==false)w.mor=clamp(w.mor+d,0,100);const wk=AW();const l=w.mw||(w.mw=[]);const e=l.find(x=>x.w===wk&&x.t===t);if(e)e.d=Math.round((e.d+d)*10)/10;else l.push({w:wk,d:Math.round(d*10)/10,t});w.mw=l.filter(x=>wk-x.w<MW_KEEP).slice(-MW_MAX)}
window.mlog=mlog;
/* why someone is slumping or fired up: the biggest thing in their log pushing that way, a choice you made (an office
   answer, a pitch, a promise, a contract) ahead of the week-to-week drift (TV time, wins, losses, friends) unless the drift
   is bigger. "Raise turned down (3 weeks ago)". With tip set, only a choice that tipped them over: without it they'd be
   back between MOR_SLUMP and MOR_FIRE, where morale does nothing. */
const MW_KEEP=8,MW_MAX=24,MW_MIN=3;
const MW_DRIFT=['On TV','Left off TV','No main events lately','Worn down','Underpaid','Wins','Losses','Lost to someone below them','Main event','Wants the spotlight','Lost in a crowded locker room','Walked out','Word gets around'];
const mwDrift=t=>MW_DRIFT.includes(t)||/^(Happy for |Upset about how )/.test(t);
function moodCause(w,sg,tip){const wk=AW(),agg={};(w&&w.mw||[]).forEach(x=>{if(Math.sign(x.d)!==sg)return;const a=agg[x.t]||(agg[x.t]={t:x.t,d:0,lo:x.w,hi:x.w});a.d+=x.d;a.lo=Math.min(a.lo,x.w);a.hi=Math.max(a.hi,x.w)});
 const l=Object.values(agg).filter(a=>Math.abs(a.d)>=1).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)||b.hi-a.hi);if(!l.length)return null;
 const ch=l.filter(a=>!mwDrift(a.t)&&Math.abs(a.d)>=MW_MIN);let top;
 if(tip){const m=w.mor-0;top=ch.find(a=>sg<0?m-a.d>=MOR_SLUMP:m-a.d<=MOR_FIRE);if(!top)return null}
 else top=ch[0]&&Math.abs(ch[0].d)*2>=Math.abs(l[0].d)?ch[0]:l[0];
 const ago=n=>n<=0?'this week':n===1?'last week':`${n} weeks ago`;
 const when=top.lo<top.hi?`over the last ${wk-top.lo+1} weeks`:ago(wk-top.hi);return `${top.t} (${when})`}
window.moodCause=moodCause;
/* the one line the reveal prints under a segment: a wrestler a choice of yours tipped into phoning it in or going the
   extra mile, and the choice. "😒 Swerve Strickland phoned it in — Raise turned down (3 weeks ago)" */
function moodLine(ws){const l=ws.filter(w=>w&&w.mor!=null&&HUM(w.own)&&(w.mor<MOR_SLUMP||w.mor>MOR_FIRE)).map(w=>({w,v:w.mor<MOR_SLUMP?(MOR_SLUMP-w.mor)*MOR_SLUMP_K:(w.mor-MOR_FIRE)*MOR_FIRE_K}))
  .sort((a,b)=>b.v-a.v);for(const {w} of l){const lo=w.mor<MOR_SLUMP,c=moodCause(w,lo?-1:1,true);if(c)return `${lo?'😒':'🔥'} ${w.name} ${lo?'phoned it in':'went the extra mile'} — ${c}`}return ''}
window.moodLine=moodLine;
function moodTop(w,n){const wk=AW();const agg={};(w.mw||[]).forEach(x=>{if(wk-x.w<=4)agg[x.t]=(agg[x.t]||0)+x.d});return Object.entries(agg).filter(([t,d])=>Math.abs(d)>=1).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,n||4)}
window.moodTop=moodTop;
const moodWord=m=>m>=80?['😁','Thrilled']:m>=65?['🙂','Happy']:m>=50?['😐','Restless']:m>=35?['😒','Unhappy']:m>=20?['😠','Angry']:['🤬','Ready to walk'];
window.moodWord=moodWord;

/* ---------------- who was on TV this week ---------------- */
function onCard(b){const s=new Set();const card=S.card&&S.card[b];if(!card)return s;
 const add=v=>{if(typeof v==='string'&&S.w[v])s.add(v);else if(Array.isArray(v))v.forEach(add)};
 card.forEach(sl=>{const d=sl&&sl.d;if(!d)return;add(d.sides);add(d.a);add(d.b);add(d.c);add(d.ri&&d.ri.id)});return s}

/* ---------------- the weekly tick (runs at the top of endWeek, before contracts and walkouts are checked) ---------------- */
const IDLE_STAR=2,IDLE_MID=3;
function weekMorale(){const wk=AW();
 brands().forEach(b=>{if(!HUM(b))return;const seen=onCard(b);
  ownList(b).forEach(w=>{if(w.inj)return;
   if(seen.has(w.id)){w.idle=0;mlog(w,1,'On TV')}
   else{w.idle=(w.idle||0)+1;const star=w.pop>=70;if(w.idle>=(star?IDLE_STAR:IDLE_MID)){const d=w.pop>=70?-2:w.pop>=50?-1.5:w.pop>=35?-1:0;if(d)mlog(w,d,'Left off TV')}}
   /* a big star who hasn't closed a show in a while */
   if(w.pop>=78&&w.lme!=null&&wk-w.lme>=6&&seen.has(w.id))mlog(w,-1,'No main events lately');
   if(w.fat>=75)mlog(w,-2,'Worn down');
   if(w.sal!=null&&sal(w)<mkt(w)*.8&&w.pop>=45)mlog(w,-1,'Underpaid');
   /* nobody stays on cloud nine forever (v366 star egos run after this loop) */
   if(w.mor>85)w.mor=Math.max(85,w.mor-1.5)});
  /* v366: star egos — more stars than spotlights and the ones left out start to grumble */
  try{if(EGO_K){const stars=ownList(b).filter(w=>!w.inj&&w.pop>=EGO_POP);const over=Math.max(0,stars.length-EGO_ROOM),crowd=EGO_X?EGO_BASE+over*EGO_X:stars.length/EGO_ROOM;
   stars.forEach(w=>{const champ=typeof isChamp==='function'&&isChamp(w.id);if(champ||w.feat===wk){w.ego=0;return}w.ego=(w.ego||0)+1;
    if(w.ego>=EGO_AFTER){const d=-Math.round(EGO_K*crowd*10)/10;if(d)mlog(w,d,(EGO_X?over>0:crowd>1)?'Lost in a crowded locker room':'Wants the spotlight')}})}}catch(e){console.warn('egos',e)}})}
hookStep('endWeek','morale: weekly',{before(){try{weekMorale()}catch(e){console.warn('morale',e)}}});

/* ---------------- wins, losses and main events ---------------- */
if(typeof applyMatch==='function'){hookStep('applyMatch','morale.js',{around(a0,...args){let [m,res,ctx]=args;const before={};const ids=(m&&m.sides?m.sides.flat():[]).filter(id=>S.w[id]);ids.forEach(id=>before[id]=S.w[id].mor);
 const out=a0.apply(this,args);
 try{if(!m.nc&&m.sides[m.winner]){const win=m.sides[m.winner];const fin=finOf(m);const losers=ids.filter(id=>!win.includes(id));const big=ids.length>=3;const pin=big&&losers.length?pinOf(m):null;const wTop=Math.max(...win.map(id=>S.w[id]?S.w[id].pop:0));
  win.forEach(id=>{const w=S.w[id];if(w&&HUM(w.own))mlog(w,w.mor-before[id],'Wins',false)});
  const screwed=typeof riProt==='function'?riProt(m):null;losers.forEach(id=>{const w=S.w[id];if(!w||!HUM(w.own)||id===screwed)return;if(big&&id!==pin)return;
   if(fin==='clean'||fin==='upset'){let d=w.pop>=70?-3:w.pop>=45?-2:-1;mlog(w,d,'Losses');if(w.pop>=wTop+15)mlog(w,-2,'Lost to someone below them')}
   else if(w.pop>=60)mlog(w,-1,'Losses')});
  if(ctx&&ctx.pos==='me')ids.forEach(id=>{const w=S.w[id];if(w&&HUM(w.own))mlog(w,3,'Main event',false)})}}catch(e){console.warn('morale match',e)}
 return out}})}

/* ---------------- grievances ---------------- */
const others=A=>ownList('p').filter(w=>w!==A);
function away(w,n){w.inj=Math.max(w.inj||0,n);w.susp=true;w.away=1}
const GRV={
g_pay:{t:'Pay grievance',i:'💵',who:()=>null,
 text:"{A}'s agent is on the phone. {A} is unhappy and feels underpaid — they want a 20% raise, starting this week.",ch:[
 {t:'Give them the raise',d:'+20% salary for the rest of the deal. A big morale boost.',fx:c=>{const inc=Math.max(1,Math.round(sal(c.A)*.2));c.A.sal=sal(c.A)+inc;mlog(c.A,15,'Got a raise');return `${c.A.name} gets a ${moSal(inc)} raise and is all smiles.`}},
 {t:'Offer a one-time bonus ({COST})',d:'Cheaper in the long run. Takes the edge off.',fx:c=>{S.money.p-=c.cost;mlog(c.A,8,'One-time bonus');return `${c.A.name} takes the bonus. It'll do — for now.`}},
 {t:'Not right now',d:"They'll take it badly, and it may escalate.",fx:c=>{mlog(c.A,-6,'Raise turned down');c.A.grv=(c.A.grv||0)+1;return `${c.A.name} hangs up without saying goodbye.`}}]},
g_threat:{t:'Walkout threat',i:'🚪',who:()=>null,
 text:'{A} storms into your office: "I\'m not happy here. Fix it, or I\'m not showing up next week."',ch:[
 {t:'Sit down and hear them out',d:'Usually clears the air. Usually.',fx:c=>{if(Math.random()<.75){mlog(c.A,12,'Cleared the air');return `You talk it through. ${c.A.name} leaves your office feeling heard.`}mlog(c.A,3,'Cleared the air');return `${c.A.name} listens, nods — and leaves unconvinced.`}},
 {t:'Give them a paid week off',d:"They miss next week's show and come back refreshed.",fx:c=>{away(c.A,1);c.A.fat=0;mlog(c.A,15,'Paid week off');return `${c.A.name} takes a week at home. They'll be back recharged.`}},
 {t:'Call their bluff',d:'The locker room sees who runs this place. {A} might really walk.',fx:c=>{mlog(c.A,-4,'Bluff called');others(c.A).forEach(w=>mor(w,2));if(Math.random()<.5){c.A.walkRisk=AW()+2;return `${c.A.name} walks out of your office without a word. That didn't look like a bluff — but the rest of the locker room got the message.`}return `${c.A.name} backs down, and the rest of the locker room got the message.`}}]},
g_walk:{t:'Walkout',i:'🧳',who:()=>null,
 text:"{A} didn't show up today. Their bags are gone from the locker room and they aren't answering calls.",ch:[
 {t:'Give them space',d:"They'll be gone about 3 weeks, then come back calmer.",fx:c=>{away(c.A,3);c.A.mor=Math.max(c.A.mor,50);mlog(c.A,1,'Walked out',false);delete c.A.walkRisk;return `${c.A.name} is gone for now. Word is they'll be back in about three weeks.`}},
 {t:'Fly out and talk in person ({COST})',d:"Costs you, but they're back in a week.",fx:c=>{S.money.p-=c.cost;away(c.A,1);c.A.mor=Math.max(c.A.mor,58);mlog(c.A,1,'You flew out to talk',false);delete c.A.walkRisk;return `A long dinner and a longer talk. ${c.A.name} will be back next week.`}},
 {t:'Fine them and dock their pay',d:'The locker room sees who is in charge. They come back angry.',fx:c=>{away(c.A,2);S.money.p+=Math.round(sal(c.A)*2);c.A.mor=Math.max(c.A.mor,28);others(c.A).forEach(w=>mor(w,1));delete c.A.walkRisk;return `${c.A.name} is fined ${money(Math.round(sal(c.A)*2))} and will be back in two weeks — not happy about it.`}}]},
g_shoot:{t:'Shoot promo',i:'🎤',who:()=>null,
 text:'{A} went off-script on live TV and tore into the company — and management by name. The crowd didn\'t know whether to cheer or gasp, and the clip is everywhere.',ch:[
 {t:'Suspend them for two weeks',d:'Order restored. The locker room approves; {A} is livid.',fx:c=>{susp(c.A,2);mlog(c.A,-10,'Suspended');others(c.A).forEach(w=>mor(w,2));return `${c.A.name} is suspended for two weeks. Everyone else falls in line.`}},
 {t:'Fine them quietly',d:"Sends a message without making it a bigger story.",fx:c=>{S.money.p+=Math.round(sal(c.A)*2);mlog(c.A,-4,'Fined');return `${c.A.name} is fined ${money(Math.round(sal(c.A)*2))}. The story dies down in a few days.`}},
 {t:'Embrace it — make it a "worked shoot"',d:'Turn real frustration into a hot storyline. Fans buy in; the locker room is less sure.',fx:c=>{popx(c.A,3);mlog(c.A,12,'Their words became a storyline');others(c.A).forEach(w=>mor(w,-1));return `You lean in. ${c.A.name}'s rant becomes must-see TV (+3 popularity), and they finally feel heard.`}}]},
g_press:{t:'Grievances at the media scrum',i:'🎙️',who:()=>null,
 text:'At the post-show media scrum, {A} used their time at the podium to air grievances: no creative input, no direction, and a management team that "doesn\'t know what it has."',ch:[
 {t:'Respond publicly',d:'Fans love the drama. {A} won\'t.',fx:c=>{fansx(4000);mlog(c.A,-8,'You fired back publicly');return `Your response goes viral (+4K fans). ${c.A.name} is seething.`}},
 {t:'Call them in for a private meeting',d:'Takes the heat out of it.',fx:c=>{mlog(c.A,10,'Private meeting');return `Behind closed doors, you and ${c.A.name} clear the air.`}},
 {t:'Laugh it off',d:'Fans like a boss who can take a joke. {A} feels brushed off.',fx:c=>{fansx(2000);mlog(c.A,-2,'You laughed it off');return `You shrug it off on social media, and fans love it (+2K fans). ${c.A.name} feels brushed off.`}}]}};
Object.assign(CRISES,GRV);
window.GRV=GRV;

/* pick a grievance before the usual random front-office situation */
function grvPick(){if(S.week<2||S.phase!=='season')return null;const wk=AW();if(S.grvLast&&wk-S.grvLast<2)return null;
 const r=ownList('p').filter(w=>!w.inj);
 const risk=r.find(w=>w.walkRisk&&wk>=w.walkRisk-1);if(risk&&Math.random()<.6)return {k:'g_walk',a:risk.id};
 const l=r.filter(w=>w.mor<55);if(!l.length)return null;
 const p=Math.min(.65,l.reduce((x,w)=>x+(55-w.mor)/90,0));if(Math.random()>p)return null;
 const A=wpick(l,w=>1+(55-w.mor)/5+(w.grv||0));const m=A.mor;let k;
 if(m<25)k=Math.random()<.55?'g_walk':(A.idle===0?'g_shoot':'g_press');
 else if(m<35)k=A.idle===0&&A.mic>=55?'g_shoot':A.pop>=50?'g_press':'g_threat';
 else if(m<45)k='g_threat';
 else k=A.pop>=45&&A.con>4?'g_pay':'g_threat';
 return {k,a:A.id}}
if(typeof crisisGen==='function'){hookStep('crisisGen','morale.js',{around(c0,...args){if(!S.crisis){try{const g=grvPick();if(g){S.crisis={k:g.k,a:g.a,b:null,w:S.week,tal:RI(0,99)};S.grvLast=AW();return}}catch(e){console.warn('grievance',e)}}return c0.apply(this,args)}})}

/* ---------------- Mood on the wrestler card ---------------- */
function moodHtml(w){const [ic,wd]=moodWord(w.mor);const l=moodTop(w,4);
 return `<div class="card" style="margin:10px 0 0;padding:10px 12px"><div class="row sb"><b>${ic} ${wd}</b><span class="muted tiny">Morale ${Math.round(w.mor)}</span></div>${l.length?`<div class="tiny" style="margin-top:6px">${l.map(([t,d])=>`<div class="row sb"><span>${esc(t)}</span><b class="${d>0?'good':'bad'}">${d>0?'+':''}${Math.round(d)}</b></div>`).join('')}</div><div class="muted tiny" style="margin-top:4px">Last 4 weeks</div>`:'<div class="muted tiny" style="margin-top:4px">Nothing much on their mind lately.</div>'}${w.walkRisk?'<div class="bad tiny" style="margin-top:4px">⚠️ Might walk out</div>':''}</div>`}
window.moodHtml=moodHtml;
/* what will cost them morale next if nothing changes (the profile's Condition panel) */
function moodWatch(w){const l=[];if(!w||w.own!=='p'||w.inj)return l;const star=w.pop>=70;const lim=star?IDLE_STAR:IDLE_MID;
 if(w.pop>=35&&(w.idle||0)>=lim-1)l.push(w.idle>=lim?`Off TV ${w.idle} weeks — losing morale`:'Needs TV this week');
 if(w.pop>=EGO_POP&&!isChamp(w.id)&&(w.ego||0)>=EGO_AFTER-1)l.push((w.ego||0)>=EGO_AFTER?'Wants the spotlight — losing morale':'Wants the spotlight soon');
 return l}
window.moodWatch=moodWatch;
})();

/* v195: creative-control deals — a promised win is kept when it happens and broken when the deadline passes (deals.js) */
if(typeof applyMatch==='function'){hookStep('applyMatch','morale.js',{around(a0,...args){let [m,res,ctx,notes]=args;const out=a0.apply(this,args);
 try{if(S.ccOwe&&S.ccOwe.length&&m&&!m.nc&&m.sides&&m.sides[m.winner]){const win=m.sides[m.winner];const sh=curShow();
  S.ccOwe=S.ccOwe.filter(x=>{const w=S.w[x.a];if(!w||!win.includes(x.a)||AW()<=x.made)return true;
   const ok=x.k==='big'?(ctx&&ctx.pos==='me')||!!sh.ppv:m.sides.some((s,i)=>i!==m.winner&&s.includes(x.b));
   if(!ok)return true;kept(w,`got ${ccOweLabel(x)}, as you promised`,notes||[]);return false})}}catch(e){console.warn('cc owe',e)}
 return out}})}
hookStep('endWeek','morale: owed creative-control wins',{before(ctx,notes){try{if(S.ccOwe&&S.ccOwe.length){const n=notes||[];
  S.ccOwe=S.ccOwe.filter(x=>{const w=S.w[x.a];if(!w||!w.own)return false;if(AW()<x.by)return true;breach(w,w.own,`the ${x.k==='big'?'big win':ccOweLabel(x).replace(/^a /,'')} you promised for doing the job never came`,n);return false})}}catch(e){console.warn('cc owe',e)}}});

/* a defense's own fans (restFans, index.html): read before the match is recorded, paid once a belt, and it counts toward the show's three payoffs */
const paidRest=({T,b,f,g,ws},notes)=>{if(!payoffRoom(b))return;if(typeof fbHit==='function')fbHit(b,ws,f);else S.fans[b]+=f;notes.push(`🏆 ${g>1?`First ${T.n} title defense in ${g} weeks`:`${T.n} title defended on pay-per-view`}: +${fmtFans(f)} fans.`)};
const restDue=(m,ctx)=>{const T=m.title&&S.titles[m.title],h=T&&T.holders;if(!h||!h.length||!m.sides.some(s=>h.every(x=>s.includes(x))))return null;const b=S.w[h[0]]&&S.w[h[0]].own;if(!b||!MOR_HUM(b))return null;const f=restFans(T,!!(ctx&&ctx.ppv),b);return f?{T,b,f,g:titleIdle(T),ws:h.map(x=>S.w[x])}:null};
/* v354: storylines that pay off — anything a wrestler was owed and got on tonight's show brings fans in (deliverFans, index.html) */
if(typeof applyMatch==='function'){hookStep('applyMatch','morale.js',{around(a0,...args){let [m,res,ctx,notes]=args;let due=[],rest=null;try{if(m&&m.sides&&!(ctx&&ctx.preview))rest=restDue(m,ctx)}catch(e){console.warn('belt rest',e)}
 try{if(typeof DELIVER_FANS!=='undefined'&&DELIVER_FANS&&m&&m.sides&&!(ctx&&ctx.preview)){const seen=new Set();m.sides.flat().forEach(id=>{const w=S.w[id];if(!w||!w.own||seen.has(id))return;const why=owedWhy(w,m,ctx||{});if(why&&why!=='defense'){seen.add(id);due.push([w,why])}})}}catch(e){console.warn('deliver',e)}
 const out=a0.apply(this,args);
 try{due.forEach(([w,why])=>{if(!w.inj)deliverFans(w.own,why,w,notes||[])})}catch(e){console.warn('deliver',e)}
 try{if(rest&&!m.nc)paidRest(rest,notes||[])}catch(e){console.warn('belt rest',e)}
 return out}})}
