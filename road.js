/* Tony Khan Simulator — the Road to the PPV (v1089): the tab where you plan your PPVs.
   Three views share the tab: The plan (this file, tab 'road'), Feuds ('feuds', the feud board from index.html) and
   Titles ('titles'). Each keeps its own value of `tab`, so go('titles') works from anywhere; roadOn(tab) says whether the
   Road button is lit. Arcs has a tab of its own (the user's call).
   You book out a PPV match by match, all of it on the match's own card (v1092): who, winner (Book's Win button),
   stipulation, title, main event, a box for each show on the way there, set by hand or from a preset, and where the
   story goes afterwards. Only the wrestler picker is a sheet: keep it that way (the user found sheets hard to use).
   It's a planning tool and nothing more (the user's call): a plan gives no hype, fans or stars, changing or dropping
   one costs nothing, and no rating is predicted. A stop booked
   from here is an ordinary segment, worth what it would be worth booked on Book.
     • S.rdp         — the plans, each GM's own (PRIV): {id, w: the PPV's week counted like AW(), type, sides (null: nobody
                       yet), stip, title, win (a side, or null), main, way: {k: 'own', s, from},
                       did: tonight's stop as booked from here, nx: what happens next}. way.s has one stop a show, the last
                       one the show before the PPV (null: nothing): {k, w: who, v, v2: the opponent or partners picked,
                       t: a note}; whoever isn't picked, or can't make it, the game fills in. way.from is the preset it
                       came from while it's unchanged. ({k: a preset, n} is how v1089 saved one.) A match that's
                       already signed, promised or owed is on the card by itself; its plan holds only the rest
     • roadCard(w)   — a PPV's matches, dated ones first, each with its plan
     • WAYS          — the preset ways to build a match; waySteps() lays one out over the shows left
     • KINDS         — every kind of stop, and who it asks for
     • roadNext(r)   — what to book for a match tonight, null when there's nothing to
     • roadOwed()    — everything you owe: matches, title shots, office promises, contract clauses, briefcases
   Loaded after cards.js, desk.js and phone.js. */
'use strict';
(function(){
const VIEWS=[['road','The plan'],['feuds','Feuds'],['titles','Titles']];
window.roadOn=t=>VIEWS.some(v=>v[0]===t);
const W=id=>S.w[id];const mineW=id=>{const w=W(id);return !!(w&&w.own==='p'&&!w.retd)};
const busy=()=>{try{return !!(mpLockedQuiet()||ON()&&S.online&&S.online.booked&&S.online.booked.p||typeof LIVE!=='undefined'&&LIVE)}catch(e){return false}};
const stop_=()=>mpLocked()||busy();
const ln=id=>esc(lastOf(W(id).name));
const wks=n=>n<=0?'Tonight':n===1?'Next week':`In ${n} weeks`;

/* ---------- the PPVs you can plan, and your plans ---------- */
let RW=0;/* the PPV on screen, counted like AW() */
function ppvs(){const p=nextPPV(),out=[];if(!p)return out;let x={w:S.week+p.in,n:p.n};while(x&&out.length<3){out.push({n:x.n,w:x.w,in:x.w-S.week,at:AW()+x.w-S.week});x=nextPPVAfter(x.w)}return out}
const cur=()=>{const l=ppvs();return l.find(p=>p.at===RW)||l[0]||null};
/* plans for a PPV that has aired stay for as long as their note is still worth reading */
function plans(){return (Array.isArray(S.rdp)?S.rdp:[]).filter(x=>x&&Array.isArray(x.sides)&&(x.w>=AW()||x.nx&&AW()-x.w<=8))}
function keepPlans(l){S.rdp=l}
const shape=t=>MT[t]||MT.singles;
const TYPES=['singles','tag','triple','four','trios'];
function clean(x){const T=TYPES.includes(x.type)?x.type:'singles',D=shape(T);return Object.assign({},x,{type:T,sides:Array.from({length:D.sides},(_,i)=>Array.from({length:D.per},(_,j)=>{const id=(x.sides[i]||[])[j];return id&&mineW(id)?id:null}))})}
function roadSpots(P){return (P.w===RR_WEEK?CARD_RR:P.w===MITB_WEEK?CARD_MITB:CARD_PPV).filter(k=>k==='match').length}
/* matches the calendar puts on that card by itself */
function roadSet(P){const out=[];try{spKeysFor(P.w).forEach(k=>out.push([SPK[k].i,SPK[k].n]))}catch(e){}
 try{Object.keys(TOURS).forEach(k=>{const D=TOURS[k];if(D.final===P.w&&(tourFirst(D)>=S.week||tourState('p',k)))out.push([D.i,`${D.n} final`])})}catch(e){}return out}

/* ---------- the card ---------- */
const LV=['','Idea','Heating up','Official','Ready'];
/* the two whose feud carries the match: the hottest pair on opposite sides */
function lead(sides){let b=null;sides.forEach((s,i)=>sides.slice(i+1).forEach(t=>s.forEach(x=>t.forEach(y=>{if(x&&y){const h=heatOf(x,y);if(!b||h>b.h)b={a:x,b:y,h}}}))));return b}
/* a belt still waiting for its first champion stays on the match it's planned for, also once the match is signed or while someone in it is still to be picked */
const newBelt=k=>{const t=k&&S.titles[k];return !!(t&&t.inaug&&!t.holders.length&&t.br==='p')};
const pairPlan=(l,a,b)=>l.find(p=>p.type==='singles'&&p.sides[0][0]&&p.sides[1][0]&&key(p.sides[0][0],p.sides[1][0])===key(a,b));
function roadCard(at){const P=at?ppvs().find(p=>p.at===at):cur();if(!P)return null;const rows=[],mine=plans().filter(x=>x.w===P.at).map(clean),took=new Set();
 const add=r=>{const L=lead(r.sides);r.ids=r.sides.flat().filter(Boolean);r.full=r.sides.flat().every(Boolean);r.a=L&&L.a;r.b=L&&L.b;r.h=L?L.h:0;r.P=P;r.pl=r.pl||null;r.inj=r.ids.filter(id=>W(id).inj>0);
  r.st=r.set?(r.h>=FEUD_PAY?4:3):r.h>=FEUD_BREW?2:1;rows.push(r)};
 const dated=x=>{const k=key(x.a,x.b);if(!mineW(x.a)||!mineW(x.b)||rows.some(r=>r.set&&key(r.a,r.b)===k))return;const pl=pairPlan(mine,x.a,x.b);if(pl)took.add(pl.id);
  add({id:'d'+x.a+'~'+x.b,set:1,type:'singles',sides:pl?pl.sides:[[x.a],[x.b]],t:x.t||pl&&(x.tag==='Signed'||newBelt(pl.title))&&pl.title||'',tag:x.tag,why:x.why,pl})};
 (S.promises||[]).filter(x=>x.week===P.w).forEach(x=>dated({a:x.a,b:x.b,t:x.title||'',tag:x.kind==='shot'?'Owed':x.kind==='contract'?'Signed':'Promised',why:x.why||''}));
 try{tpList().filter(e=>e.week===P.w&&e.champ&&e.champ.length===1&&!e.B).forEach(e=>dated({a:e.a,b:e.champ[0].id,t:e.title,tag:'Owed',why:e.lab}))}catch(e){console.warn('road',e)}
 mine.filter(x=>!took.has(x.id)).forEach(x=>add({id:'n'+x.id,type:x.type,sides:x.sides,t:x.title||'',pl:x}));
 rows.sort((x,y)=>!!(y.pl&&y.pl.main)-!!(x.pl&&x.pl.main));
 return {P,rows,set:roadSet(P),spots:roadSpots(P)}}
const rowOf=id=>{for(const p of ppvs()){const c=roadCard(p.at);const r=c&&c.rows.find(r=>r.id===id);if(r)return r}return null};
const plannedPair=(a,b)=>ppvs().some(p=>roadCard(p.at).rows.some(r=>r.ids.includes(a)&&r.ids.includes(b)));
/* change a row's plan, making one for a dated match that has none yet */
function edit(r,o){const l=plans();let p=r.pl&&l.find(x=>x.id===r.pl.id);if(!p){p={id:l.reduce((n,x)=>Math.max(n,x.id||0),0)+1,w:r.P.at,type:r.type,sides:r.sides.map(s=>s.slice()),stip:'std',title:r.t||'',win:null,nx:''};l.push(p)}Object.assign(p,o);if(o.main)l.forEach(x=>{if(x!==p&&x.w===p.w)delete x.main});keepPlans(l);return p}
/* the arc two wrestlers share, if they're in one */
function arcFor(a,b){try{return (S.arcs||[]).find(x=>!x.done&&[x.a,x.b,x.c].includes(a)&&[x.a,x.b,x.c].includes(b))||null}catch(e){return null}}

/* ---------- the ways to build a match ---------- */
/* Preset builds alternate direct heat beats to avoid the repeat penalty. 'end' is a signing when possible, otherwise the preset's last word. Each uses one normal segment per show. */
const WAYS={
 blood:{n:'Bad blood',i:'👊',d:'It gets physical, and it keeps getting worse',l:'battle',s:{1:['attack'],2:['attack','end'],3:['attack','tag','end'],4:['attack','tag','attack','end']}},
 words:{n:'War of words',i:'🎤',d:'They settle nothing on the mic, so it has to be the ring',l:'callout',s:{1:['battle'],2:['battle','end'],3:['battle','attack','end'],4:['battle','attack','battle','end']}},
 apart:{n:'Save the singles match',i:'🤝',d:'Opposite corners of tag matches, with the one-on-one saved for the PPV',l:'battle',s:{1:['tag'],2:['tag','end'],3:['tag','attack','end'],4:['tag','attack','tag','end']}},
 wins:{n:'Earn it',i:'🏆',d:'The challenger wins, but their rival jumps them after the bell',l:'attack',s:{1:['winheat'],2:['winheat','end'],3:['winheat','battle','end'],4:['winheat','battle','winheat','end']}},
 sabotage:{n:'Sabotage',i:'👊',d:'Cost a rival a match, then escalate the grudge',l:'battle',s:{1:['runin'],2:['runin','end'],3:['runin','attack','end'],4:['runin','battle','attack','end']}},
 escalate:{n:'Cross the line',i:'🎤',d:'Start with a callout, trade words, then get physical',l:'battle',s:{1:['attack'],2:['callout','attack'],3:['callout','attack','end'],4:['callout','battle','attack','end']}}};
/* every kind of stop: its name, what it needs (who: one of the two; opp, mates: someone else) and its slot */
const KINDS={
 attack:{n:()=>PT.attack.n,who:'Who attacks',seg:'promo',d:'The most heat of any segment'},
 battle:{n:()=>PT.battle.n,seg:'promo',d:'Face to face on the mic: both of them count'},
 callout:{n:()=>PT.callout.n,who:'Who does the talking',seg:'promo',d:'Call the other one out while they\'re away'},
 interview:{n:()=>PT.interview.n,who:'Who sits down',seg:'promo',d:'Lifts their morale and sharpens their mic skills'},
 contract:{n:()=>PT.contract.n,seg:'promo',d:'Makes the match official'},
 tag:{n:()=>'Tag match',mates:1,seg:'match',d:'Saves the one-on-one'},
 win:{n:()=>'A win',who:'Who wins',opp:'Over',seg:'match',d:'A clean win on the way there'},
 winheat:{n:()=>'Win + ambush',who:'Who wins',opp:'Over',seg:'match',d:'A clean win, then a post-match attack by their rival'},
 runin:{n:()=>'Run-in',who:'Who runs in',opp:'During a match against',seg:'match',d:'Costs the other one a match'},
 defense:{n:()=>'Title defense',who:'Who defends',opp:'Against',seg:'match',d:'The champion keeps the belt on the way there'}};
const beltOf=id=>Object.values(S.titles).find(t=>t.kind==='singles'&&t.holders.length===1&&t.holders[0]===id);
/* who can be the one a stop is about, and who's across from them */
const whos=(r,k)=>k==='defense'?r.ids.filter(beltOf):r.ids;
const other=(r,w)=>w===r.a?r.b:w===r.b?r.a:r.sides.filter(x=>!x.includes(w)).flat().find(Boolean);
/* who has to earn it: the one without the belt, else the less popular one */
const chaser=({a,b,t})=>{const T=t&&S.titles[t],l=T?[a,b].filter(id=>!T.holders.includes(id)):[a,b];return l.length===1?l[0]:W(b).pop<W(a).pop?b:a};
function whoOf(r,s){const l=whos(r,s.k);if(s.w&&l.includes(s.w))return s.w;const {a,b}=r;
 if(s.k==='attack'||s.k==='runin'){const x=micFirst(a,b)[0],y=x===a?b:a;return W(x).al!==W(y).al&&W(x).al==='f'?y:x}
 if(s.k==='win'||s.k==='winheat')return chaser(r);if(s.k==='defense')return l[0];return micFirst(a,b)[0]}
/* a stop in a few words */
function says(r,s){if(!s||!KINDS[s.k])return 'Nothing planned';if(!r.a)return KINDS[s.k].n();const w=whoOf(r,s),o=w&&other(r,w),N=id=>lastOf(W(id).name),v=s.v&&mineW(s.v)?N(s.v):'',v2=s.v2&&mineW(s.v2)?N(s.v2):'';
 switch(s.k){case 'attack':return `${N(w)} ambushes ${N(o)}`;case 'callout':return `${N(w)} calls out ${N(o)}`;case 'interview':return `${PT.interview.n}: ${N(w)}`;case 'tag':return `Tag match${v||v2?` with ${[v,v2].filter(Boolean).join(' and ')}`:''}`;
  case 'win':return `${N(w)} beats ${v||'someone'}`;case 'winheat':return `${N(w)} beats ${v||'someone'}, then ${N(o)} attacks`;case 'runin':return `${N(w)} costs ${N(o)} a match${v?` with ${v}`:''}`;case 'defense':return w?`${N(w)} defends the ${beltOf(w).n} title${v?` against ${v}`:''}`:KINDS.defense.n();default:return KINDS[s.k].n()}}
const signable=r=>r.type==='singles'&&!r.set&&(()=>{const n=nextPPVAfter(S.week);return !n||r.P.w>=n.w})();
function waySteps(r,k,n){const w=WAYS[k];return w?w.s[Math.max(1,Math.min(4,n))].map(x=>({k:x==='end'?(signable(r)?'contract':w.l):x})):[]}
/* a picked way: its stops, and which one tonight is (below 0: it starts later) */
function wayAt(r){const p=r.pl&&r.pl.way;if(!p||r.P.in<=0)return null;const own=p.k==='own';if(!own&&!WAYS[p.k])return null;
 const steps=own?(p.s||[]).map((x,i,l)=>x&&KINDS[x.k]?(x.k==='contract'&&!signable(r)?Object.assign({},x,{k:l[i-1]&&l[i-1].k==='battle'?'attack':'battle'}):x):null):waySteps(r,p.k,p.n);return {k:own?p.from||'own':p.k,steps,i:steps.length-r.P.in}}
const tonight=w=>w&&w.i>=0?w.steps[w.i]:null;
/* the preset to suggest, and why: every way collects points, each with its reason, and the reason shown is the winner's
   biggest. It reads only what the player can see (mic, style, face or heel, heat, what they've done lately) and never
   rates the match. {k, why} */
function bestWay(r){const {a,b,h}=r;if(!a||!b)return {k:'blood',why:'Sneak attacks build the most heat'};const A=W(a),B=W(b),N=w=>lastOf(w.name),n=r.P.in,now=AW(),big=r.t||r.pl&&r.pl.main||Math.min(A.pop,B.pop)>=85;
 const P=Object.fromEntries(Object.keys(WAYS).map(k=>[k,[]])),add=(k,v,why)=>P[k].push({v,why});let phys=0;for(let w=now-4;w<now;w++)if(physAt(a,b,w))phys++;
 const mic=Math.min(A.mic,B.mic),talk=talkRun(a,b),wild=[A,B].filter(w=>fgOf(w).some(g=>g==='blood'||g==='chaos')).length;
 /* Bad blood */
 add('blood',1,'Sneak attacks build the most heat');if(talk>=TALK_FREE-1)add('blood',5,'They\'ve only talked lately, so it\'s time to get physical');if(wild)add('blood',wild*1.2,wild>1?'Both of them live for a brawl':`${N([A,B].find(w=>fgOf(w).some(g=>g==='blood'||g==='chaos')))} lives for a brawl`);
 if(A.al!==B.al)add('blood',.8,`${N(A.al==='f'?B:A)} is the heel, so let them act like it`);if(h>=FEUD_PAY)add('blood',1.5,'This feud is too hot for talking');if(n===1&&h<FEUD_BREW)add('blood',1.5,'One show left, and an attack builds heat fastest');if(phys>1)add('blood',-1.2*phys);
 /* War of words */
 if(mic>=82)add('words',3.6,'They can both talk');else if(mic>=76)add('words',1.8,'They\'re both good on the mic');else if(mic<68)add('words',-3);if(phys>1)add('words',1.5,'They\'ve been fighting for weeks, so let them talk');if(talk)add('words',-2*talk);if([a,b].some(id=>micRun(id)>=MIC_FREE))add('words',-3);
 /* Save the singles match */
 if(r.type!=='singles'||n<2)add('apart',-4);const m=((S.h2h||{})[key(a,b)]||[]).slice(-1)[0],ago=m?now-m.w:0;if(inTeam(a,b))add('apart',4,'They\'re teammates, so make fans wonder');
 if(!m&&big)add('apart',h>=FEUD_BREW?3.4:2.4,'They\'ve never met one-on-one, so save it');else if(m&&ago<=6)add('apart',2.8,`They wrestled ${ago>1?ago+' weeks ago':'last week'}, so rest the match`);
 /* Earn it */
 const T=r.t&&S.titles[r.t],ch=chaser(r),cp=ch===a?b:a,gap=W(cp).pop-W(ch).pop;if(r.tag==='Owed')add('wins',-4);
 if(T&&T.holders.includes(cp)){if(h<FEUD_BREW)add('wins',2.6,`${N(W(ch))} should earn the title shot`);if(gap>=6)add('wins',1.4,`${N(W(ch))} needs wins to look like a threat`)}else if(gap>=10)add('wins',2.8,`${N(W(ch))} needs wins to look like a threat`);
 /* Sabotage and escalation give the feud different openings without repeating the same beat. */
 if(A.al!==B.al&&n>=2&&h>=FEUD_BREW)add('sabotage',2.1,'Cost a rival a match to raise the stakes');
 if(n>=3&&h<FEUD_BREW&&Math.max(A.mic,B.mic)>=76)add('escalate',2.5,'Start with a callout and escalate to a fight');
 /* a card where every match is built the same way gets old */
 plans().forEach(x=>{const k=x.w===r.P.at&&(!r.pl||x.id!==r.pl.id)&&x.way&&(x.way.from||x.way.k);if(P[k])add(k,-1.2)});
 const sum=k=>P[k].reduce((n,x)=>n+x.v,0),k=Object.keys(P).reduce((x,y)=>sum(y)>sum(x)?y:x);return {k,why:(P[k].filter(x=>x.why).sort((x,y)=>y.v-x.v)[0]||{}).why||''}}
const when=(P,left)=>left===P.in?'Tonight':PPVS[P.w-left]?PPVS[P.w-left]:left===P.in-1?'Next week':left===1?'Go-home show':`${left} shows out`;

/* ---------- booking a stop ---------- */
const open_=k=>S.card&&S.card.p?S.card.p.map((sl,i)=>sl&&sl.k===k&&!sl.d?i:-1).filter(i=>i>=0):[];
const micFirst=(a,b)=>W(a).mic>=W(b).mic?[a,b]:[b,a];
const free=id=>{const w=W(id);return w&&!w.inj&&!fullIn('p').has(id)};
const talked=id=>S.card.p.some(sl=>sl&&sl.k==='promo'&&sl.d&&(sl.d.a===id||sl.d.b===id));
const spare=(not)=>{const used=usedIn('p');const kept=new Set((S.promises||[]).flatMap(x=>[x.a,x.b]).concat(plans().filter(x=>x.w>=AW()).flatMap(x=>x.sides.flat())));return ownList('p').filter(w=>!not.includes(w.id)&&!w.retd&&free(w.id)&&!used.has(w.id)&&sta(w)>=100-FAT_OK).map(w=>({w,kept:kept.has(w.id)?1:0}))};
const fresh1=id=>free(id)&&!usedIn('p').has(id);
/* someone you picked for a stop, if they can make it tonight */
const picked=(id,not)=>id&&mineW(id)&&!not.includes(id)&&fresh1(id)?W(id):null;
/* a tag match that saves the singles match until the night: the partners you picked, or each one's best fresh partner, a teammate first */
function tagFor(a,b,s){if(!fresh1(a)||!fresh1(b))return null;s=s||{};const pick=(id,want,not)=>{const p=picked(want,[a,b].concat(not||[]));if(p)return p;const x=spare([a,b].concat(not||[])).filter(x=>x.w.g===W(id).g).sort((x,y)=>(inTeam(id,y.w.id)-inTeam(id,x.w.id))||((y.w.al===W(id).al)-(x.w.al===W(id).al))||x.kept-y.kept||y.w.pop-x.w.pop)[0];return x&&x.w};
 const p=pick(a,s.v,s.v2?[s.v2]:[]),q=p&&pick(b,s.v2,[p.id]);return p&&q?[[a,p.id],[b,q.id]]:null}
/* an opponent for one of the two on the way there: the one you picked, or a fresh one from the other side */
function foe(r,a,want){if(!a||!fresh1(a))return null;const p=picked(want,r.ids);if(p)return p.id;const o=spare(r.ids).filter(x=>x.w.g===W(a).g&&!inTeam(a,x.w.id)).sort((x,y)=>x.kept-y.kept||((y.w.al!==W(a).al)-(x.w.al!==W(a).al))||Math.abs(W(a).pop-8-x.w.pop)-Math.abs(W(a).pop-8-y.w.pop))[0];return o?o.w.id:null}
/* one stop as it would go on the card tonight, or null when it can't happen */
function make(r,s){const k=s.k,K=KINDS[k],{a,b}=r,N=id=>lastOf(W(id).name);if(!K)return null;const out={k,n:K.n(),d:K.d,seg:K.seg};
 if(K.seg==='promo'){let w=whoOf(r,s),o=k==='interview'?null:other(r,w);if(k==='battle'||k==='contract')[w,o]=micFirst(a,b);
  if([w,o].some(id=>id&&(!free(id)||talked(id))))return null;if(k==='contract'){const n=nextPPVAfter(S.week);if(r.type!=='singles'||r.set||!n||n.w!==r.P.w)return null;out.d=`Makes the match official for ${r.P.n}`}
  if(K.who)out.d=k==='interview'?`${N(w)}: lifts their morale and mic skills`:`${says(r,{k,w})}${k==='attack'?': the most heat of any segment':''}`;out.m={type:k,a:w,b:o};return out}
 if(k==='tag'){const t=tagFor(a,b,s);if(!t)return null;out.d=`With ${N(t[0][1])} and ${N(t[1][1])}: saves the one-on-one`;out.m={type:'tag',stip:'std',sides:t,winner:0,title:''};return out}
 let w=whoOf(r,s);if(!w)return null;
 if(k==='runin'){let v=other(r,w);if(!s.w&&!fresh1(v)&&fresh1(w))[w,v]=[v,w];const o=foe(r,v,s.v);if(!o||!free(w))return null;out.d=`${N(w)} costs ${N(v)} a match with ${N(o)}`;out.m={type:'singles',stip:'std',sides:[[v],[o]],winner:1,title:'',ri:{k:'cost',x:w,t:v,turn:false}};return out}
 if(k==='win'&&!s.w&&!fresh1(w))w=[a,b].find(fresh1);const o=foe(r,w,s.v);if(!o)return null;out.m={type:'singles',stip:'std',sides:[[w],[o]],winner:0,title:''};
 if(k==='win'){out.n=`A win for ${N(w)}`;out.d=`Over ${W(o).name}, one-on-one`}
 else if(k==='winheat'){const x=other(r,w);if(!x||!free(x))return null;out.m.ri={k:'attack',x,t:w,turn:false};out.d=`${N(w)} beats ${N(o)}, then ${N(x)} attacks after the bell`}
 else{const t=beltOf(w);if(!t||!eligibleTitles(out.m).includes(t.id))return null;out.m.title=t.id;out.d=`${N(w)} defends the ${t.n} title against ${N(o)}`}
 return out}
/* the planned match as it goes on the card, or why it can't */
function planStip(m,k,c){if(k==='std'||STIPS[k]&&stipAvail(STIPS[k],m,true)&&(typeof bgCanStip!=='function'||bgCanStip('p',m,k,c)))m.stip=k}
window.roadApplySigning=function(m,c,promisedTitle){
 const p=pairPlan(plans().filter(p=>p.w===AW()).map(clean),m.sides[0][0],m.sides[1][0]);
 if(!p)return false;
 if(!promisedTitle&&p.title&&eligibleTitles(m).includes(p.title))m.title=p.title;
 const winner=p.win==null?null:p.sides[p.win]?.[0];
 if(winner)m.winner=m.sides.findIndex(s=>s.includes(winner));
 planStip(m,p.stip,c);
 return !!p.main;
};
function realMatch(r){if(!r.full||!r.ids.every(free))return null;const p=r.pl||{};const m={type:r.type,stip:'std',sides:r.sides.map(s=>s.slice()),winner:p.win==null?0:p.win,title:''};
 let et=[];try{et=eligibleTitles(m)}catch(e){}if(r.t&&et.includes(r.t))m.title=r.t;else if(!r.pl){const t=et.find(t=>S.titles[t].holders.length);if(t)m.title=t}
 planStip(m,p.stip,S.card.p);return m}
const same=(m,r)=>m.type===r.type&&m.sides.flat().length===r.ids.length&&m.sides.every(s=>r.sides.some(t=>t.length===s.length&&t.every(x=>s.includes(x))));
const slotOf=r=>S.card.p.findIndex(sl=>sl&&sl.k==='match'&&sl.d&&same(sl.d,r));
/* on the night, a match that's on the card but not yet the way it was planned */
function offPlan(r){if(r.P.in||!r.pl)return null;const i=slotOf(r);if(i<0)return null;const d=S.card.p[i].d,m=realMatch(r);if(!m)return null;const win=r.pl.win==null?null:d.sides.findIndex(s=>s.includes(r.sides[r.pl.win][0]));
 const t=m.title&&m.title!==d.title&&newBelt(m.title)?m.title:'';return d.stip!==m.stip||t||win!=null&&win!==d.winner?{i,stip:m.stip,win,t}:null}
/* tonight's stop is on the card: the two together, the one booked from here, or the planned one booked by hand */
function booked(r){if(r.P.in<=0)return slotOf(r)>=0;const s=tonight(wayAt(r));
 if(s?.k==='contract')return S.card.p.some(sl=>sl?.k==='promo'&&sl.d?.type==='contract'&&key(sl.d.a,sl.d.b)===key(r.a,r.b));
 if(r.a&&onCard(r.a,r.b))return true;const ids=d=>d.sides?d.sides.flat():[d.a,d.b],c=S.card.p.filter(sl=>sl&&sl.d&&sl.k!=='chal').map(sl=>sl.d);
 const did=r.pl&&r.pl.did;if(did&&did.w===AW()&&c.some(d=>did.ids.every(x=>ids(d).includes(x))&&(d.type===did.t)))return true;
 if(!s||!r.a)return false;const w=whoOf(r,s);if(s.k==='win'||s.k==='defense')return c.some(d=>d.sides&&d.sides.some(x=>x.includes(w))&&(s.k==='win'||!!d.title));const jumps=(d,x,t,ks)=>[d.ri,...(d.chaos?.beats||[])].some(q=>q&&q.x===x&&q.t===t&&ks.includes(q.k));if(s.k==='runin')return c.some(d=>jumps(d,w,other(r,w),['cost','attack','save']));if(s.k==='winheat')return c.some(d=>jumps(d,other(r,w),w,['attack'])&&d.sides&&d.sides[d.winner].includes(w));if(s.k==='interview')return c.some(d=>d.type==='interview'&&d.a===w);return false}
/* tonight's planned stop, or on the night the match itself: null when it can't go on */
function planned(r){if(!r.full||!r.a)return null;if(r.P.in<=0)return r.ids.every(fresh1)?{k:'match',n:'The match',seg:'match'}:null;const s=tonight(wayAt(r));return s?make(r,s):null}
function arcStop(r){const ar=r.a&&arcFor(r.a,r.b);if(!ar||r.P.in<=0||r.inj.length)return null;try{if(!arcPlan(ar)||arcOnCard(ar))return null;const g=(arcGoalRows().rows||[]).find(x=>x.on===`arcOpen('${ar.a}')`);return g&&g.btn?{arc:ar.a,n:g.sub,seg:'arc'}:null}catch(e){return null}}
function roadNext(r){if(S.phase!=='season'||busy()||booked(r))return null;const x=planned(r);return x&&open_(x.seg).length?x:arcStop(r)}
/* puts one stop on tonight's card in an open segment; never touches a booked one */
function put(r,s){if(s.arc)return !!(window.arcBookQuiet&&window.arcBookQuiet(s.arc));const o=open_(s.seg);if(!o.length)return false;const c=S.card.p,ms=c.map((sl,j)=>sl&&sl.k==='match'?j:-1).filter(j=>j>=0),top=ms[ms.length-1];
 let i=s.k!=='match'?o[0]:r.pl&&r.pl.main?o[o.length-1]:o.filter(j=>j!==top).pop()??o[0];
 const did=ids=>{if(r.P.in>0)edit(r,{did:{w:AW(),t:c[i].d.type,ids}})};
 /* the planned main event goes on last: another planned match sitting there moves up */
 if(s.k==='match'&&r.pl&&r.pl.main&&i!==top&&c[top].d&&roadCard(r.P.at).rows.some(x=>x.id!==r.id&&same(c[top].d,x))){c[i].d=c[top].d;c[top].d=null;i=top}
 if(s.m){c[i].d=Object.assign({},s.m,s.m.sides?{sides:s.m.sides.map(x=>x.slice())}:{b:s.m.b||null});did(s.m.sides?s.m.sides.flat():[s.m.a,s.m.b].filter(Boolean))}
 else{const m=realMatch(r);if(!m)return false;c[i].d=m}
 return i+1}
const vs=r=>r.ids.length?r.sides.map(s=>s.map(id=>id?ln(id):'?').join(' &amp; ')).join(' vs '):'New match';
window.roadBook=function(id){if(stop_())return;const r=rowOf(id),s=r&&planned(r);if(!s)return;const i=put(r,s);if(!i)return toast(`Every ${s.seg} segment is booked.`);save();render();toast(`${s.n}: on tonight's card in segment ${i}.`)};
/* takes tonight's stop back off the card */
const didAt=r=>{const d=r.P.in>0&&r.pl&&r.pl.did;return d&&d.w===AW()?S.card.p.findIndex(sl=>sl&&sl.d&&sl.d.type===d.t&&d.ids.every(x=>(sl.d.sides?sl.d.sides.flat():[sl.d.a,sl.d.b]).includes(x))):-1};
window.roadUndo=function(id){if(stop_())return;const r=rowOf(id);if(!r)return;const i=didAt(r);if(i<0)return;S.card.p[i].d=null;edit(r,{did:undefined});save();render()};
/* on the night: the plan's stipulation and winner, for a match that was already on the card */
function usePlan(r){const o=offPlan(r);if(!o)return false;const d=S.card.p[o.i].d;d.stip=o.stip;if(o.t)d.title=o.t;if(o.win!=null)d.winner=o.win;delete d.fin;return true}
window.roadUse=function(id){if(stop_())return;const r=rowOf(id);if(r&&usePlan(r)){save();render();toast('Booked the way you planned it.')}};
/* every match's next stop, into whatever is still open */
/* with no way picked, a match waits for you to choose one */
function rest(c){return c?c.rows.filter(r=>{if(offPlan(r))return true;const n=roadNext(r);if(!n)return false;return r.P.in<=0||!!n.arc||!!tonight(wayAt(r))}):[]}
window.roadRest=function(){if(stop_())return;let n=0;const l=rest(roadCard()).map(r=>r.id);
 l.sort((x,y)=>{const m=id=>{const r=rowOf(id);return r.pl&&r.pl.main?0:1};return m(x)-m(y)}).forEach(id=>{const r=rowOf(id);if(offPlan(r)){if(usePlan(r))n++;return}const s=roadNext(r);if(s&&put(r,s))n++});
 const left=l.length-n;save();render();toast(n?`Booked ${n}.${left?` ${left} didn't fit in an open segment.`:''}`:'No open segment fits what\'s left.')};

/* ---------- planning a match, on its own card ---------- */
const BX=8;/* the most shows a build can cover */
let OPEN=new Set(),SHUT=new Set(),AT='';/* the matches opened and closed by hand; the box whose details are open ('id:j') */
const isOpen=(r,c)=>OPEN.has(r.id)||!SHUT.has(r.id)&&c.rows.length<=2;
const blank=(t,s)=>clean({type:t,sides:s}).sides;
const titlesFor=(t,sides,v)=>{if(!sides.flat().every(Boolean))return [];try{return eligibleTitles({type:t,sides}).filter(x=>S.titles[x].holders.length||v)}catch(e){return []}};
/* v: vacant belts too, offered in the list but never put on a match by themselves */
/* every change goes through here: the plan is saved and the card redrawn where it stands */
function change(id,f){if(stop_())return;const r=rowOf(id);if(!r)return;const o=f(r);if(!o)return;const p=edit(r,o);if(r.id[0]==='n'||!r.set)OPEN.add('n'+p.id);else OPEN.add(r.id);save();render()}
/* scrolls a match into view and marks it for a moment */
function show(id){setTimeout(()=>{const e=document.getElementById('rd-'+id);if(!e)return;e.scrollIntoView({block:'start',behavior:'smooth'});e.classList.add('rdnew');setTimeout(()=>e.classList.remove('rdnew'),1200)},60)}
window.roadPlan=function(a,b){if(stop_())return;const c=roadCard();if(!c)return;if(room(c)<=0)return toast(`${c.P.n} is full. Drop a match first.`);const sides=blank('singles',[[a],[b]]);
 const p=edit({pl:null,P:c.P,type:'singles',sides,t:titlesFor('singles',sides)[0]||''},{});c.rows.forEach(r=>SHUT.add(r.id));OPEN=new Set(['n'+p.id]);AT='';save();render();show('n'+p.id)};
window.roadOpen=function(id){const c=roadCard(),r=c&&c.rows.find(x=>x.id===id);if(!r)return;if(isOpen(r,c)){OPEN.delete(id);SHUT.add(id)}else{OPEN.add(id);SHUT.delete(id)}render()};
window.roadDrop=function(id){if(stop_())return;const r=rowOf(id);if(r&&r.pl&&!r.set)keepPlans(plans().filter(x=>x.id!==r.pl.id));save();render()};
window.roadWin=(id,i)=>change(id,r=>({win:r.pl&&r.pl.win===i?null:i}));
window.roadStip=(id,k)=>change(id,()=>STIPS[k]?{stip:k}:null);
window.roadTitle=(id,k)=>change(id,r=>r.set?null:{title:k});
window.roadMain=id=>change(id,r=>({main:!(r.pl&&r.pl.main)}));
/* Build to: a match for a belt with no champion yet, on the next PPV. Opens the one that's there, else starts one with the belt on it */
window.roadCrown=function(tid){const t=S.titles[tid];if(!t||t.holders.length||stop_())return;let x=crownPlan(t);
 if(!x||x.in<=0){const n=crownPpv();if(!n)return;const at=AW()+n.w-S.week,c=roadCard(at);if(!c)return;if(room(c)<=0)return toast(`${n.n} is full. Drop a match first.`);
  const ty=t.kind==='singles'?'singles':t.kind==='tag'?'tag':'trios';edit({pl:null,P:c.P,type:ty,sides:blank(ty,[]),t:tid},{});x=crownPlan(t);if(!x)return}
 save();roadOpenCrown(tid)};
window.roadOpenCrown=function(tid){
 const x=crownPlan(S.titles[tid]),c=x&&roadCard(x.x.w);if(!c)return;
 const r=c.rows.find(r=>r.pl&&r.pl.id===x.x.id);
 RW=x.x.w;OPEN=new Set(r?[r.id]:[]);SHUT=new Set(c.rows.filter(q=>q!==r).map(q=>q.id));AT='';
 if(typeof tab!=='undefined'&&tab==='road')render();else go('road');if(r)show(r.id)
};
window.roadCrownStep=function(p){
 const c=roadCard(p.x.w),r=c&&c.rows.find(r=>r.pl&&r.pl.id===p.x.id);if(!r)return null;
 const s=tonight(wayAt(r));if(!s)return null;
 const on=booked(r),n=roadNext(r);
 return {n:says(r,s),on,book:!on&&n&&!n.arc?`roadBook('${r.id}')`:''}
};
/* PPV night: the planned match goes on with its belt */
window.roadCrownNow=function(tid){if(stop_())return;const p=crownPlan(S.titles[tid]);if(!p)return;const r=roadCard(p.x.w).rows.find(r=>r.pl&&r.pl.id===p.x.id);if(!r)return;if(offPlan(r))return roadUse(r.id);
 if(!planned(r))return toast(r.inj.length?`${r.inj.map(id=>lastOf(W(id).name)).join(' and ')} can't go tonight.`:'Someone in this match is already booked tonight.');roadBook(r.id)};
/* the feud isn't there yet: the whole match comes off tonight's card and its plan moves to the next PPV, with the build still to set */
window.roadKeep=function(tid){if(stop_())return;const t=S.titles[tid],n=crownPpv(),x=crownNight(t);if(!n||!x||x.sig)return;const l=plans(),at=AW()+n.w-S.week;let p=x.p&&l.find(q=>q.id===x.p.x.id);
 if(!p){const m=x.m;p={id:l.reduce((k,q)=>Math.max(k,q.id||0),0)+1,type:m.type,sides:m.sides.map(s=>s.slice()),stip:m.stip||'std',title:tid,win:m.winner,nx:''};l.push(p)}
 p.w=at;delete p.way;delete p.did;delete p.main;keepPlans(l);if(x.i>=0)S.card.p[x.i].d=null;
 save();render();toast(`Building to ${n.n}.${x.i>=0?" The match is off tonight's card.":''}`)};
/* how a belt with no champion yet is coming along, on its match's card */
function beltHtml(r){if(!newBelt(r.t))return '';const p=crownPlan(S.titles[r.t]);if(!p||!p.full||!r.pl||p.x.id!==r.pl.id)return '';const hot=p.h>=FIRST_HEAT;
 return `<div class="rdbt" role="group"><b>${hot?`Ready for ${esc(r.P.n)}: 🔥${p.h}`:r.P.in>0?`Building to ${esc(r.P.n)}: 🔥${p.h} of ${FIRST_HEAT}`:`🔥${p.h} of ${FIRST_HEAT}: not quite there`}</b><i class="rdbm"><u style="width:${Math.min(100,p.h/FIRST_HEAT*100)}%"></u></i><small>${hot?'Win it clean and the belt starts Prestigious.':r.P.in>0?`Get this feud to ${FIRST_HEAT} and the belt starts Prestigious.`:'It crowns a champion tonight without the bonus.'}</small></div>`}
/* who's in it changed: the title and the stops keep whatever still fits */
function recast(r,type,sides){const ids=sides.flat().filter(Boolean),et=titlesFor(type,sides),w=r.pl&&r.pl.way;const o={type,sides,title:titlesFor(type,sides,1).includes(r.t)||newBelt(r.t)&&!sides.flat().every(Boolean)&&kindOk(S.titles[r.t].kind,type)?r.t:sides.flat().every(Boolean)&&!r.full?et[0]||'':''};if(r.pl&&r.pl.win>=sides.length)o.win=null;
 if(w&&w.k==='own')o.way=Object.assign({},w,{s:w.s.map(x=>{if(!x)return null;const y=Object.assign({},x);if(!ids.includes(y.w))delete y.w;['v','v2'].forEach(f=>{if(ids.includes(y[f]))delete y[f]});return y})});return o}
window.roadType=(id,t)=>change(id,r=>r.set||!TYPES.includes(t)?null:recast(r,t,blank(t,r.sides)));
window.roadWho=function(id,i,j){if(stop_())return;const r=rowOf(id);if(!r)return;if(r.set)return showW(r.sides[i][j]);const P=r.P,others=new Set(roadCard(P.at).rows.filter(x=>x.id!==id).flatMap(x=>x.ids)),here=r.sides.flatMap((s,a)=>s.filter((x,b)=>x&&(a!==i||b!==j))),opp=r.sides.filter((s,n)=>n!==i).flat().find(Boolean);
 openPicker({title:`${P.n}: pick a wrestler`,sort:'fit',pool:()=>ownList('p').filter(w=>!w.retd&&!others.has(w.id)&&!here.includes(w.id)&&w.inj<=P.in&&(oneDiv()||!here.length||w.g===W(here[0]).g)),
  feud:opp?w=>{const h=heatOf(opp,w.id);return h>=1?{h}:null}:undefined,back:()=>closeModal(),onPick:x=>{closeModal();const s=r.sides.map(q=>q.slice());s[i][j]=x;change(id,()=>recast(r,r.type,s));
   /* on to the next empty place */
   const a=s.findIndex(q=>q.some(y=>!y));if(a>=0)roadWho(id,a,s[a].findIndex(y=>!y))}})};

/* the boxes: one a show, tonight's (or the first one planned) to the last before the PPV */
function boxes(r){const w=wayAt(r);let s=w?w.steps.map(x=>x?Object.assign({},x):null):[];while(s.length<Math.min(4,r.P.in))s.unshift(null);return s}
const p0=(r,s)=>Math.max(0,s.length-r.P.in);/* how many of them have aired */
const setBoxes=(r,s,from)=>({way:Object.assign({k:'own',s},from?{from}:{})});
window.roadPreset=(id,k)=>change(id,r=>{if(k==='own')return null;const s=boxes(r),n=p0(r,s);AT='';if(!WAYS[k])return setBoxes(r,s.map((x,j)=>j<n?x:null));const l=waySteps(r,k,r.P.in),left=s.length-n;while(l.length<left)l.unshift(null);return setBoxes(r,s.slice(0,n).concat(l),k)});
window.roadKind=(id,j,k)=>change(id,r=>{const s=boxes(r),o=s[j];if(j<p0(r,s)||j>=s.length)return null;s[j]=KINDS[k]?Object.assign({k},o&&o.t?{t:o.t}:{}):null;const K=KINDS[k];AT=K&&(K.who||K.opp||K.mates)?id+':'+j:'';return setBoxes(r,s)});
window.roadBox=(id,j,f,v)=>change(id,r=>{const s=boxes(r);if(!s[j]||!['w','v','v2'].includes(f))return null;if(v)s[j][f]=v;else delete s[j][f];return setBoxes(r,s,r.pl&&r.pl.way&&(r.pl.way.from||WAYS[r.pl.way.k]&&r.pl.way.k))});
window.roadEarlier=id=>change(id,r=>{const s=boxes(r);if(s.length>=Math.min(BX,r.P.in))return null;s.unshift(null);return setBoxes(r,s,r.pl&&r.pl.way&&r.pl.way.from)});
window.roadMoreOn=(id,j)=>{const k=id+':'+j;AT=AT===k?'':k;render()};
/* notes are kept as they're typed, without redrawing under the keyboard */
window.roadNote=function(id,j,v){if(stop_())return;const r=rowOf(id);if(!r)return;if(j<0)edit(r,{nx:String(v).slice(0,280)});else{const s=boxes(r);if(!s[j])return;const t=String(v).slice(0,120);if(t.trim())s[j].t=t;else delete s[j].t;edit(r,setBoxes(r,s,r.pl&&r.pl.way&&r.pl.way.from))}save()};
window.roadBoxWho=function(id,j,f){if(stop_())return;const r=rowOf(id),s=r&&boxes(r),x=s&&s[j];if(!x)return;const K=KINDS[x.k],w=whoOf(r,x),side=K.mates?(f==='v'?r.a:r.b):x.k==='runin'?other(r,w):w,inW=r.P.in-(s.length-j);
 openPicker({title:K.mates?`${lastOf(W(side).name)}'s partner`:`Against ${lastOf(W(side).name)}`,sort:'fit',pool:()=>ownList('p').filter(y=>!y.retd&&!r.ids.includes(y.id)&&y.id!==x[f==='v'?'v2':'v']&&y.inj<=inW&&(oneDiv()||y.g===W(side).g)),back:()=>closeModal(),onPick:y=>{closeModal();roadBox(id,j,f,y)}})};
/* lines to start a note from, by who's in it and who's winning */
function nextIdeas(r){const f=r.ids;if(f.length<2)return [];const l=ppvs(),nx=l[l.findIndex(p=>p.at===r.P.at)+1],N=id=>lastOf(W(id).name),out=[],win=r.pl&&r.pl.win;const wi=win==null||!r.sides[win]?null:r.sides[win].filter(Boolean),lo=r.sides.filter((s,i)=>i!==win).flat().filter(Boolean);
 out.push(`Rematch${nx?` at ${nx.n}`:''}, with a bigger stipulation`);
 if(wi&&wi[0]&&lo[0]){const t=r.t&&S.titles[r.t];
  const ch=feudList('p').map(x=>x.a.id===wi[0]?x.b:x.b.id===wi[0]?x.a:null).find(w=>w&&!f.includes(w.id));if(ch)out.push(`${N(wi[0])} moves on to ${N(ch.id)}`);
  if(t)out.push(`${N(wi[0])} needs a new challenger for the ${t.n} title`);out.push(W(lo[0]).al==='f'?`${N(lo[0])} snaps and turns heel`:`${N(lo[0])} hits bottom and turns face`)}
 const pr=r.sides.find(s=>s.length>1&&s.every(Boolean));if(pr)out.push(`${N(pr[0])} and ${N(pr[1])} split up`);return out.slice(0,4)}
window.roadIdea=(id,i)=>change(id,r=>{const t=nextIdeas(r)[i],nx=r.pl&&r.pl.nx||'';return !t||nx.includes(t)?null:{nx:((nx.trim()?nx.trim()+'\n':'')+t).slice(0,280)}});
window.roadSee=function(at){RW=at;render()};
function room(c){return c.spots-c.set.length-c.rows.length}
/* who else could go on: owed shots with no date, hot feuds, champions with no challenger */
function ideas(c){const out=[],taken=new Set(c.rows.flatMap(r=>r.ids));const add=(a,b,t)=>{if(out.length>=3||!mineW(a)||!mineW(b)||a===b||taken.has(a)||taken.has(b)||W(a).inj>c.P.in||W(b).inj>c.P.in)return;taken.add(a);taken.add(b);out.push({a,b,t})};
 try{tpList().filter(e=>e.in==null&&e.champ&&e.champ.length===1&&!e.B).forEach(e=>add(e.a,e.champ[0].id,`${lastOf(e.w.name)} is owed a ${e.t.n} title shot`))}catch(e){}
 feudList('p').filter(f=>f.h>=FEUD_BREW).forEach(f=>add(f.a.id,f.b.id,isStale(f.a.id,f.b.id)?'Their feud has gone stale: end it here':f.h>=FEUD_PAY?'Hot enough to settle on a PPV':heatName(f.h)));
 Object.values(S.titles).filter(t=>t.kind==='singles'&&t.holders.length===1&&mineW(t.holders[0])).forEach(t=>{const h=W(t.holders[0]);const f=ownList('p').filter(w=>w.id!==h.id&&w.g===h.g&&!w.retd&&!taken.has(w.id)&&w.inj<=c.P.in).sort((x,y)=>heatOf(h.id,y.id)-heatOf(h.id,x.id)||(y.al!==h.al)-(x.al!==h.al)||y.pop-x.pop)[0];if(f)add(h.id,f.id,`${t.n} title defense`)});
 return out}

/* ---------- what you said would happen next ---------- */
const past=()=>plans().filter(x=>x.w<AW()&&x.nx);
window.roadNoteDone=function(id){if(stop_())return;keepPlans(plans().filter(x=>x.id!==id));save();render()};
function pastHtml(){const l=past();if(!l.length)return '';const lk=busy();return `<div class="card rdpast"><div class="h small">What you said would happen next</div>${l.map(x=>{const ids=x.sides.flat().filter(id=>id&&W(id)),two=x.sides.map(s=>s[0]).filter(id=>id&&mineW(id)).slice(0,2);return `<div class="rdow"><div class="rdt"><b>${x.sides.map(s=>s.filter(id=>id&&W(id)).map(ln).join(' &amp; ')).filter(Boolean).join(' vs ')}</b><span class="rdq">${esc(x.nx)}</span></div>${lk?'':`<div class="rdw">${two.length===2&&!plannedPair(...two)?`<button class="mini" onclick="roadPlan('${two[0]}','${two[1]}')">Plan a rematch</button>`:''}<button class="mini" onclick="roadNoteDone(${x.id})">Done</button></div>`}</div>`}).join('')}</div>`}

/* ---------- everything you owe ---------- */
/* left: weeks until it's due (null: no date). bad: tonight is the last chance and it isn't booked */
function roadOwed(){if(!S||S.phase!=='season')return [];const out=[];let A={};try{attnItems().forEach(x=>{A[x.id]=x})}catch(e){console.warn('road owed',e)}
 const act=x=>x&&x.a?x.a:null,okd=x=>!!(x&&x.s&&x.s[0]==='ok');
 const dt=wk=>PPVS[wk]?`${PPVS[wk]} · ${wks(wk-S.week)}`:wks(wk-S.week);
 (S.promises||[]).filter(x=>x.week>=S.week&&W(x.a)&&W(x.b)&&mineW(x.a)).forEach(x=>{const t=x.title&&S.titles[x.title],q=A['pr'+key(x.a,x.b)];
  out.push({i:t?'🏹':x.kind==='contract'?'📜':'🎯',ids:t?[x.a]:[x.a,x.b],what:t?`${t.n} title shot`:'One-on-one',why:x.why||(x.kind==='contract'?'Signed':x.kind==='shot'?'Earned':'Promised'),left:x.week-S.week,when:dt(x.week),ok:okd(q),bad:!!(q&&q.s[0]==='b'),a:act(q)})});
 (S.trials||[]).forEach(t=>{const P=typeof PITCHES!=='undefined'&&PITCHES[t.k];if(!P||!mineW(t.a)||t.b&&!W(t.b))return;const q=A['trial'+t.a+t.k],left=t.end-AW();
  const count=t.goal==='rest'||t.goal==='avoid'?'':`${t.have||0} of ${t.need||1} done`;out.push({i:'🤝',ids:[t.a],what:String(t.txt||'').replace(/^./,c=>c.toUpperCase()),why:'Your word at the office door'+(count?' · '+count:''),left,when:left<=0?'Tonight':left===1?'By next week':`${left} weeks left`,ok:okd(q),bad:!!(q&&q.s[0]==='b'&&left<=0),a:act(q)})});
 try{dealOwed().forEach(({w,k})=>{const d=w.deal,q=A['deal'+k+w.id];const p=nextPPV();
  if(k==='shot'&&(S.promises||[]).some(x=>x.kind==='shot'&&x.a===w.id&&x.week>=S.week))return;
  const left=k==='me'?d.me.by-AW():k==='shot'?d.shot.by-AW():p?p.in:0;
  out.push({i:k==='me'?'⭐':k==='shot'?'🏆':'📺',ids:[w.id],what:k==='me'?`${d.me.need-d.me.got} more main event${d.me.need-d.me.got>1?'s':''}`:k==='shot'?'A title match':'A spot on every PPV this year',why:'In their contract',left,when:k==='ppv'&&p?`${p.n} · ${wks(p.in)}`:left<=0?'Tonight':`By ${PPVS[S.week+left]||'week '+(S.week+left)}`,ok:okd(q),bad:!!(q&&q.s[0]==='b'),a:act(q)})})}catch(e){console.warn('road deals',e)}
 Object.entries(S.ctd||{}).forEach(([tid,c])=>{const t=S.titles[tid];if(!t||!mineW(c.a)||(S.promises||[]).some(x=>x.a===c.a&&x.title===tid))return;const h=t.holders[0];
  out.push({i:'☝️',ids:[c.a].concat(c.b&&mineW(c.b)?[c.b]:[]),what:`${t.n} title shot`,why:'#1 contender',left:null,when:'No date yet',pen:!c.b&&h&&mineW(h)&&t.holders.length===1?[c.a,h]:null})});
 try{tpCases().forEach(w=>{const x=mitbRead(w);out.push({i:'💼',ids:[w.id],what:'Money in the Bank briefcase',why:[x.s[1],x.d].filter(Boolean).join('. '),left:Math.max(0,mitbShowsLeft(w)-1),when:mitbTime(w),ok:x.s[0]==='ok'})})}catch(e){}
 return out.sort((x,y)=>(x.left==null)-(y.left==null)||x.left-y.left)}
window.roadOwed=roadOwed;window.roadCard=roadCard;window.roadNext=roadNext;
function owedRow(x){const lk=busy();return `<div class="rdow${x.bad?' bad':''}"><span class="rdf">${x.ids.map(id=>`<span onclick="showW('${id}')">${face(W(id))}</span>`).join('')}</span><div class="rdt"><b>${x.i} ${x.ids.map(ln).join(x.what==='One-on-one'?' vs ':' &amp; ')}</b><span>${esc(x.what)}</span><small class="muted">${esc(x.why)}</small></div>
 <div class="rdw"><b class="${x.bad?'bad':x.ok?'good':''}">${x.ok?'✓ On tonight':esc(x.when)}</b>${!lk&&!x.ok&&x.a?`<button class="mini" onclick="${x.a[1]}">${esc(x.a[0])}</button>`:!lk&&x.pen&&!plannedPair(...x.pen)?`<button class="mini" onclick="roadPlan('${x.pen[0]}','${x.pen[1]}')">Plan it</button>`:''}</div></div>`}

/* ---------- drawing ---------- */
const pic=(id,w,on)=>id&&typeof tcCard==='function'?tcCard(W(id)).replace('<div class="',`<div style="--w:${w}px" onclick="${on||`showW('${id}')`}" class="`):id?face(W(id)):`<span class="rdno" style="width:${w}px;height:${Math.round(w*1.38)}px">?</span>`;
function bar(){let n=0;try{n=feudList('p').filter(f=>f.h>=8).length}catch(e){}
 return `<button class="rdback" onclick="go('book')">‹ ${S.phase==='season'?'Back to the card':'Back'}</button><div class="rdseg" role="group" aria-label="Road views">${VIEWS.map(([k,t])=>`<button class="${tab===k?'on':''}" aria-pressed="${tab===k}" onclick="go('${k}')">${t}${k==='feuds'&&n?` <b>${n}</b>`:''}</button>`).join('')}</div>`}
function whyTxt(r){const l=[];const t=r.t&&S.titles[r.t];if(t)l.push(`${esc(t.n)} title`+(t.inaug&&!t.holders.length?', its first champion':''));const p=r.pl;if(p&&p.stip&&p.stip!=='std'&&STIPS[p.stip])l.push(esc(STIPS[p.stip].n));if(r.why)l.push(esc(r.why));
 const ar=r.a&&arcFor(r.a,r.b);if(ar)l.push(`${ln(ar.a)}'s arc`);if(r.a)l.push(r.h>=1?esc(heatName(r.h)):'No feud yet');return l.join(' · ')}
const sel=(lab,on,opts,cur,x)=>`<select class="rdsel" aria-label="${lab}" onchange="${on}"${x||''}>${opts.map(([k,t])=>`<option value="${k}"${k===cur?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
/* the two sides: tap a card to change who it is, Win under each one like on Book */
function sidesHtml(r,open,lk){const n=r.sides.length,per=r.sides[0].length,cw=open?(n>2?(n>3?70:86):per>2?46:per>1?64:104):n>2||per>1?44:62,win=r.pl&&r.pl.win;
 return `<div class="rdsd${n>2?' rdmany':''}">${r.sides.map((s,i)=>`${i&&n<3?'<span class="rdvs">vs</span>':''}<div class="rdside"><div class="rdpr">${s.map((id,j)=>id?pic(id,cw,open&&!lk?`roadWho('${r.id}',${i},${j})`:''):open&&!lk?`<button class="rdno" style="width:${cw}px;height:${Math.round(cw*1.38)}px" onclick="roadWho('${r.id}',${i},${j})">+${cw>60?'<small>Pick</small>':''}</button>`:pic(null,cw)).join('')}</div>${open&&s[0]?`<button class="tcwin${win===i?' on':''}" ${lk?'disabled':''} aria-pressed="${win===i}" onclick="roadWin('${r.id}',${i})"><b>👑</b>${win===i?'Wins':'Win'}</button>`:win===i?'<span class="tcwin on"><b>👑</b>Wins</span>':''}</div>`).join('')}</div>`}
/* tonight's box: what there is to do about it */
function doHtml(r){const n=roadNext(r);if(busy())return '';if(booked(r))return `<span class="good rdok">✓ On tonight</span>${didAt(r)>=0?`<button class="rdlk" onclick="roadUndo('${r.id}')">Undo</button>`:''}`;
 if(n&&!n.arc)return `<button class="mini rdb" onclick="roadBook('${r.id}')">Book it</button>`;const x=planned(r);return `<small class="muted">${r.inj.length?`${r.inj.map(ln).join(' and ')} ${r.inj.length>1?'are':'is'} hurt`:x?`No open ${x.seg} segment`:'Can\'t go on tonight'}</small>`}
function boxHtml(r,s,j,lk){const x=s[j],off=j<p0(r,s),now=j===s.length-r.P.in,K=x&&KINDS[x.k],at=off?'Earlier':esc(when(r.P,s.length-j)),on=AT===r.id+':'+j&&!off&&K;
 if(off)return x?`<div class="rdbw was"><div class="rdbh"><small>${at}</small><b>${esc(says(r,x))}</b></div></div>`:'';
 const kinds=Object.keys(KINDS).filter(k=>k===(x&&x.k)||(k==='contract'?r.type==='singles'&&!r.set&&(nextPPVAfter(r.P.w-(s.length-j))||{}).w===r.P.w:k!=='defense'||r.ids.some(beltOf)));
 const who=(lab,f,v)=>`<div class="rdpk"><span><small class="muted">${lab}</small><b>${v&&mineW(v)?esc(W(v).name):'Someone fresh'}</b></span><button class="mini" onclick="roadBoxWho('${r.id}',${j},'${f}')">${v&&mineW(v)?'Change':'Pick'}</button>${v&&mineW(v)?`<button class="mini" aria-label="Clear" onclick="roadBox('${r.id}',${j},'${f}','')">✕</button>`:''}</div>`;
 return `<div class="rdbw${now?' now':''}"><div class="rdbh"><small>${at}</small>${sel(`Stop: ${at}`,`roadKind('${r.id}',${j},this.value)`,[['','Nothing planned']].concat(kinds.map(k=>[k,KINDS[k].n()])),x?x.k:'',lk?' disabled':'')}</div>
 ${K?`<button class="rdsay" ${lk?'disabled':''} aria-expanded="${!!on}" onclick="roadMoreOn('${r.id}',${j})"><span>${K.mates&&!x.v&&!x.v2?'The game picks the partners':K.who||K.opp||K.mates?esc(says(r,x)):esc(K.d)}${x.t&&!on?`<em>${esc(x.t)}</em>`:''}</span>${lk?'':`<i>${on?'Done':K.who||K.opp||K.mates?'Edit':x.t?'Edit note':'Add a note'}</i>`}</button>`:''}
 ${on&&!lk?`<div class="rdbe">${K.who?`<div class="rdpk"><span><small class="muted">${K.who}</small></span><div class="chips">${whos(r,x.k).map(id=>`<button class="chip ${whoOf(r,x)===id?'on':''}" aria-pressed="${whoOf(r,x)===id}" onclick="roadBox('${r.id}',${j},'w','${id}')">${ln(id)}</button>`).join('')}</div></div>`:''}${K.opp?who(K.opp,'v',x.v):''}${K.mates?who(`${ln(r.a)}'s partner`,'v',x.v)+who(`${ln(r.b)}'s partner`,'v2',x.v2):''}<input class="rdta" maxlength="120" aria-label="Your note for this show" placeholder="Your note for this show" value="${esc(x.t||'').replace(/"/g,'&quot;')}" oninput="roadNote('${r.id}',${j},this.value)"></div>`:''}
 ${now&&K?`<div class="rddo">${doHtml(r)}</div>`:''}</div>`}
function buildHtml(r,lk){if(r.P.in<=0||!r.full)return '';const s=boxes(r),w=wayAt(r),best=bestWay(r),cur=w?(WAYS[w.k]?w.k:s.slice(p0(r,s)).some(Boolean)?'own':''):'';
 return `<div class="rdl">The build</div>${sel('Preset build',`roadPreset('${r.id}',this.value)`,(cur===''?[['','Choose a preset, or set each show']]:cur==='own'?[['own','Your own build'],['','Clear the build']]:[['','Clear the build']]).concat(Object.keys(WAYS).map(k=>[k,`${WAYS[k].n}${k===best.k?' (suggested)':''}`])),cur,lk?' disabled':'')}${cur===''&&!lk?`<div class="rdsg"><span><small class="muted">Suggested: ${WAYS[best.k].n}</small>${esc(best.why)}</span><button class="mini" onclick="roadPreset('${r.id}','${best.k}')">Use it</button></div>`:''}
 <div class="rdbl">${!lk&&s.length<Math.min(BX,r.P.in)?`<button class="rdlk" onclick="roadEarlier('${r.id}')">+ Start a show earlier</button>`:''}${s.map((x,j)=>boxHtml(r,s,j,lk)).join('')}</div>${WAYS[cur]?`<small class="muted rdsd">${WAYS[cur].d}. Check the heat each week; add a different feud segment on Book if it needs more.</small>`:''}`}
/* the line under a match when its boxes don't already say it */
function footHtml(r,open,lk){const P=r.P,L=(a,b,c)=>`<div class="rdft"><div><small class="muted">${a}</small><b>${b}</b></div>${c||''}</div>`,go=(f,t)=>lk?'':`<button class="mini rdb" onclick="${f}('${r.id}')">${t}</button>`,n=lk?null:roadNext(r),w=wayAt(r),s=tonight(w);
 if(!r.full)return open?'':L('Next',"Fill in who's in it",go('roadOpen','Pick'));if(!lk&&offPlan(r))return L('Tonight','On the card, not as planned',go('roadUse','Use your plan'));
 if(P.in<=0)return `<div class="rdft"><div><small class="muted">Tonight</small><b>The match</b></div><div class="rddo">${doHtml(r)}</div></div>`;
 if(n&&n.arc)return L('Their arc\'s next stop',esc(n.n),`<button class="mini rdb" onclick="arcBook('${n.arc}')">Book it</button>`);
 if(open)return '';if(s)return `<div class="rdft"><div><small class="muted">Tonight</small><b>${esc(says(r,s))}</b></div><div class="rddo">${doHtml(r)}</div></div>`;
 if(!w||!w.steps.slice(Math.max(0,w.i)).some(Boolean))return L('Next','Plan the build',go('roadOpen','Plan it'));const f=w.steps.findIndex((x,j)=>x&&j>=w.i);return L(wks(f-w.i),esc(says(r,w.steps[f])))}
function rowHtml(r,c){const lk=busy(),open=isOpen(r,c),pl=r.pl||{},P=r.P,et=r.set?[]:titlesFor(r.type,r.sides,1),m={type:r.type,sides:r.sides,stip:pl.stip||'std',winner:pl.win||0,title:r.t};
 const tags=`${pl.main?'<span class="tg rdtag">Main event</span>':''}${r.tag?`<span class="tg rdtag">${r.tag}</span>`:''}`,meter=r.a?`<div class="rdst" role="img" aria-label="Build: ${LV[r.st]}">${[1,2,3,4].map(i=>`<i class="${i<=r.st?'f':''}"></i>`).join('')}</div><div class="rdlv">${LV[r.st]}</div>`:'',tog=`<button class="rdlk rdtog" aria-expanded="${open}" onclick="roadOpen('${r.id}')">${open?'Close ▴':'Plan ▾'}</button>`;
 if(!open)return `<div class="card rdm" id="rd-${r.id}"><div class="rdtop">${sidesHtml(r,false,lk)}<div class="rdtx">${tags?`<div class="rdtags">${tags}</div>`:''}<div class="rdnm">${vs(r)}</div><div class="muted rdwh">${whyTxt(r)}</div>${beltHtml(r)||meter}</div></div>${footHtml(r,false,lk)}<div class="rdcl">${pl.nx?`<span class="muted">Then: ${esc(pl.nx.split('\n')[0])}</span>`:'<span></span>'}${tog}</div></div>`;
 const sp=r.full?Object.entries(STIPS).filter(([k,x])=>k==='std'||!x.once&&stipAvail(x,m,true)):[['std',STIPS.std]],st=STIPS[pl.stip]||STIPS.std;
 return `<div class="card rdm rdopen" id="rd-${r.id}"><div class="rdhead"><div><div class="rdnm">${vs(r)}</div><div class="muted rdwh">${whyTxt(r)}</div></div>${tog}</div><div class="rdcols"><div>${tags?`<div class="rdtags">${tags}</div>`:''}${sidesHtml(r,true,lk)}
 <div class="rdopts">${r.set?'':sel('Match type',`roadType('${r.id}',this.value)`,TYPES.map(t=>[t,t==='singles'?'One-on-one':shape(t).n]),r.type,lk?' disabled':'')}${sel('Stipulation',`roadStip('${r.id}',this.value)`,sp.map(([k,x])=>[k,k==='std'?'No stipulation':`${x.n}${stipPrice(k,'p')?` · $${stipPrice(k,'p')}K`:''}`]),sp.some(x=>x[0]===pl.stip)?pl.stip:'std',lk?' disabled':'')}${et.length?sel('Title',`roadTitle('${r.id}',this.value)`,[['','No title']].concat(et.map(t=>[t,`${S.titles[t].n} title${S.titles[t].holders.length?'':' (vacant)'}`])),r.t||'',lk?' disabled':''):''}<button class="chip rdme ${pl.main?'on':''}" ${lk?'disabled':''} aria-pressed="${!!pl.main}" onclick="roadMain('${r.id}')">Main event</button></div>${st!==STIPS.std?`<small class="muted rdsd">${esc(st.d)}</small>`:''}
 ${beltHtml(r)||meter}</div><div>${buildHtml(r,lk)}${footHtml(r,true,lk)}</div><div>
 <div class="rdl">What happens next</div><textarea class="rdta" maxlength="280" rows="2" ${lk?'disabled':''} aria-label="What happens next" placeholder="Where does this go after ${esc(P.n)}?" oninput="roadNote('${r.id}',-1,this.value)">${esc(pl.nx||'')}</textarea>${lk?'':nextIdeas(r).map((t,i)=>(pl.nx||'').includes(t)?'':`<button class="rdni" onclick="roadIdea('${r.id}',${i})">+ ${esc(t)}</button>`).join('')}
 ${r.set||lk?'':`<button class="rdlk rddrop" onclick="roadDrop('${r.id}')">Drop this match</button>`}</div></div></div>`}
window.roadView=function(){const c=S.phase==='season'?roadCard():null;if(!c)return bar()+`<div class="card"><div class="muted">The road to the next PPV starts with the new season.</div></div>`;
 const {P,rows,set}=c,l=ppvs(),first=l[0].at===P.at,v=typeof hypeOf==='function'?hypeOf('p'):0,lk=busy(),rm=room(c),id=lk||rm<=0?[]:ideas(c);
 const left=lk?[]:rest(c),nOpen=open_('match').length+open_('promo').length;
 const ow=roadOwed(),n0=l[0].in,near=ow.filter(x=>x.left!=null&&x.left<=n0),far=ow.filter(x=>!(x.left!=null&&x.left<=n0));
 return bar()+(l.length>1?`<div class="chips rdpp">${l.map(p=>`<button class="chip ${p.at===P.at?'on':''}" aria-pressed="${p.at===P.at}" onclick="roadSee(${p.at})">${esc(p.n)}</button>`).join('')}</div>`:'')
 +`<div class="card rdhd"><div class="row sb"><span class="rdk">${P.in?'Road to':'Tonight'}</span><span class="rdk rdgo">${P.in?`${P.in} show${P.in>1?'s':''} to go`:'Show night'}</span></div><div class="rdbig">${esc(P.n)}</div>${first?`<div class="rdbar" role="img" aria-label="PPV hype ${v} of 100"><i style="width:${v}%"></i></div>`:''}<div class="row sb muted"><span>${first?`Hype ${v} · ${Math.round(45+v*.55)}% sold`:''}</span><span>${rows.length+set.length} of ${c.spots} matches planned</span></div>${first&&typeof hypeWhy==='function'?hypeWhy():''}</div>
 ${first?pastHtml():''}
 ${left.length?`<div class="card rdall"><div><b>${P.in?`${left.length} stop${left.length>1?'s':''} to book tonight`:`${left.length} planned match${left.length>1?'es':''} to book`}</b><small class="muted">${nOpen?`${nOpen} open segment${nOpen>1?'s':''} left`:'Your card is full'}</small></div>${left.length>1?`<button class="mini rdb" onclick="roadRest()">Book them all</button>`:''}</div>`:''}
 <div class="rdgrid">${rows.map(r=>rowHtml(r,c)).join('')}${set.map(x=>`<div class="card rdset"><b>${x[0]} ${esc(x[1])}</b><small class="muted">Already on this card</small></div>`).join('')}</div>
 ${rm>0&&!lk?`<button class="rdop" onclick="roadPlan()">+ Plan a match · ${rm} open spot${rm>1?'s':''}</button>`:''}
 ${id.length?`<div class="card rdid"><div class="h small">Could fill a spot</div>${id.map(x=>`<div class="rdow"><div class="rdpr">${pic(x.a,54)}${pic(x.b,54)}</div><div class="rdt"><b>${ln(x.a)} vs ${ln(x.b)}</b><small class="muted">${esc(x.t)}</small></div><button class="mini" onclick="roadPlan('${x.a}','${x.b}')">Plan it</button></div>`).join('')}</div>`:''}
 ${first?`<div class="card rdowe"><div class="h small">You owe</div>${near.map(owedRow).join('')||'<div class="muted">Nothing due by this PPV.</div>'}${far.length?`<div class="rdfar">Further down the road</div>${far.map(owedRow).join('')}`:''}</div>`:''}
 ${typeof calStrip==='function'?calStrip():''}`};
/* Feuds: the feud board from Book, always open here */
window.feudsView=function(){return bar()+pageHead('Storylines','Feuds','')+(S.phase==='season'?feudBoard(true):'<div class="card"><div class="muted">Feuds pick up again with the new season.</div></div>')};
hookStep('titlesView','the Road bar',{after(c,r){return bar()+r}});
/* between seasons Book is the season's wrap-up, which has no Road button of its own */
hookStep('overView','the way to Feuds and Titles',{after(c,r){return r+`<button class="btn sec" onclick="go('titles')">Feuds and titles</button>`}});
/* how many promises run out tonight, on the Book tab and the Road button (hype.js) */
window.roadDue=()=>{try{return S&&S.phase==='season'&&!busy()?roadOwed().filter(x=>x.bad).length:0}catch(e){return 0}};
function badge(){const b=document.querySelector('nav.tabs .bk');if(!b)return;const n=roadDue();
 let i=b.querySelector('.rdn');if(!n){if(i)i.remove();return}if(!i){i=document.createElement('i');i.className='rdn';b.appendChild(i)}if(i.textContent!==String(n)){i.textContent=n;i.setAttribute('aria-label',n+' due tonight')}}
hookStep('render','road.js: due tonight',{after(){try{badge()}catch(e){console.warn('road',e)}}});

const st=document.createElement('style');st.textContent=`
.rdback{display:block;width:100%;margin:0 0 10px;padding:13px 14px;text-align:left;background:var(--s2);border:0;color:var(--gold2);font:800 italic 15px/1 'BC','Barlow Condensed',sans-serif;letter-spacing:.05em;text-transform:uppercase;cursor:pointer}
.rdhy{margin-top:10px;border-top:1px solid var(--line);padding-top:8px}.rdhy summary{cursor:pointer;color:var(--gold2);font-size:13.5px;font-weight:700}
.rdseg{display:flex;border:1px solid var(--gold3);margin:0 0 12px}.rdseg button{flex:1;background:none;border:0;padding:13px 2px;font:800 italic 15px/1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--mut);cursor:pointer;white-space:nowrap}
.rdseg button b{font-weight:800;opacity:.75}.rdseg button.on{background:var(--gold);color:var(--ink)}
.rdk{font:800 italic 14px/1.1 'BC','Barlow Condensed',sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--gold)}.rdk.rdgo{color:var(--text)}
.rdbig{font:900 italic 50px/.95 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;margin:7px 0 12px;overflow-wrap:anywhere}.rdbar{height:8px;background:var(--s3);margin:0 0 8px}.rdbar i{display:block;height:100%;background:var(--gold)}
.card.rdall{display:flex;align-items:center;justify-content:space-between;gap:12px}.rdall b,.rdall small{display:block}
.card.rdm{padding:0}.rdtop{display:flex;gap:12px;align-items:center;padding:14px}.rdpr{display:flex;gap:6px;flex:none;align-items:flex-start}.rdtx{flex:1;min-width:0;position:relative}
.rdnm{font:800 italic 19px/1.05 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;margin-bottom:4px;overflow-wrap:anywhere}.rdwh{font-size:13.5px;line-height:1.35}
.rdtag{display:inline-block;margin:0 0 6px;color:var(--gold2)}.rdx{position:absolute;top:-12px;right:-12px;width:44px;height:44px;background:none;border:0;color:var(--mut);font-size:15px;cursor:pointer}
.rdbt{margin:9px 0 5px}.rdbt b{display:block;font-size:14px}.rdbt small{display:block;color:var(--mut);font-size:12.5px;line-height:1.35}.rdbm{display:block;height:6px;margin:5px 0;background:var(--s3)}.rdbm u{display:block;height:6px;background:var(--gold)}
.rdst{display:flex;gap:3px;margin:9px 0 5px}.rdst i{flex:1;height:6px;background:var(--s3)}.rdst i.f{background:var(--gold)}.rdlv{font:700 13px/1 'BC','Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--gold2)}
.rdft{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px;background:var(--s2);border-top:1px solid var(--line)}.rdft small,.rdft b{display:block}.rdft>div{min-width:0}.rdok{flex:none;font:800 italic 15px/1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase}
html.lk-hy .mini.rdb{flex:none;background:var(--gold);color:var(--ink);padding:12px 14px;font-size:15px}
.t-feuds .fbd>summary{pointer-events:none}.t-feuds .fbd>summary .chev,.t-feuds .fbd>summary:after{display:none!important}.card.rdset b,.card.rdset small{display:block}.rdop{display:block;width:100%;background:none;border:1.5px dashed #55555e;color:var(--mut);padding:17px 8px;margin:0 0 12px;font:800 italic 16px/1.1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.05em;cursor:pointer}
.rdow{display:flex;align-items:center;gap:10px;padding:11px 0;border-top:1px solid var(--line)}.rdow.bad{box-shadow:inset 3px 0 0 var(--bad);padding-left:10px}.rdt{flex:1;min-width:0}.rdt b,.rdt span,.rdt small{display:block}.rdf{display:flex;flex:none;cursor:pointer}.rdw{flex:none;max-width:42%;text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:6px;font-size:13px}.rdow .mini{flex:none}
.rdfar{margin-top:14px;padding-bottom:8px;font:800 italic 14px/1 'BC','Barlow Condensed',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
nav.tabs .rdn{position:absolute;top:-3px;right:-2px;margin:0;min-width:17px;height:17px;padding:0 4px;background:var(--red);color:#fff;font:800 12px/17px 'BC','Barlow Condensed',sans-serif;text-align:center;z-index:3}
.rdno{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;width:84px;height:116px;border:1.5px dashed #55555e;border-radius:6px;background:none;color:var(--mut);font:800 26px/1 'BC','Barlow Condensed',sans-serif;cursor:pointer}.rdno small{font-size:14px;margin-top:4px}
.rdl{margin:16px 0 7px;font:800 italic 14px/1 'BC','Barlow Condensed',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--gold)}.rdsel,.rdta{width:100%;box-sizing:border-box;background:var(--s2);color:var(--text);border:1px solid var(--line);border-radius:0;padding:12px;font:inherit;font-size:16px}.rdta{resize:vertical}.rdsd{display:block;margin-top:6px}
.rdtags{display:flex;gap:5px;flex-wrap:wrap}
.rdlk{background:none;border:0;color:var(--gold2);font:inherit;font-size:14px;padding:10px 0;cursor:pointer;flex:none}.rdni{display:block;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--line);color:var(--mut);font:inherit;font-size:14px;padding:11px 2px;cursor:pointer}
.rdsd{display:flex;align-items:flex-start;gap:8px;flex:none}.rdside{display:flex;flex-direction:column;align-items:center;gap:3px}.rdvs{font:900 italic 16px/1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;color:var(--mut);align-self:center}
.rdtop .rdsd{gap:6px}.rdtop .rdvs{display:none}.rdtop .rdsd.rdmany{flex-wrap:wrap;width:98px}.rdcl{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:0 14px;border-top:1px solid var(--line);font-size:14px}.rdcl>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.card.rdm.rdopen{padding:14px}.rdm{scroll-margin-top:70px}.card.rdm.rdnew{outline:2px solid var(--gold)}.rdhead{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.rdhead .rdlk{padding-top:2px}
.rdopen .rdcols .rdsd{justify-content:center;gap:14px;margin:14px 0 8px}.rdopen .rdcols .rdsd.rdmany{gap:8px}.rdopen .rdside .tcwin{min-height:44px;min-width:76px;font-size:15px}.rdopen .rdside .tcwin b{font-size:15px}.rdopen .rdtags{margin-top:8px}
.rdopts{display:grid;grid-template-columns:1fr 1fr;gap:6px}.rdopts .rdme:last-child:nth-child(odd){grid-column:1/-1}.rdopts .rdme{min-height:46px;margin:0;width:100%;justify-content:center;text-align:center}.rdopts .rdsel,.rdbh .rdsel{font-size:16px;padding:11px 10px;text-overflow:ellipsis}
.rdopen .rdft{margin:10px 0 0;border:0}.rdbl{margin-top:6px}.rdbw{border-left:3px solid var(--s3);background:var(--s2);margin-bottom:5px;padding:8px 10px}.rdbw.now{border-left-color:var(--gold)}.rdbw.was{opacity:.45}.rdbh{display:flex;align-items:center;gap:10px}.rdbh>small{flex:none;width:86px;color:var(--mut);font-size:13px;line-height:1.2}.rdbw.now .rdbh>small{color:var(--gold2)}.rdbh .rdsel{background:var(--s3);flex:1;min-width:0}
.rdsay{display:flex;justify-content:space-between;gap:10px;width:100%;text-align:left;background:none;border:0;color:var(--text);font:inherit;font-size:14px;line-height:1.35;padding:9px 0 5px 96px;cursor:pointer}.rdsay i{font-style:normal;color:var(--gold2);flex:none}.rdsay em{display:block;font-style:normal;color:var(--mut)}
.rdbe{padding:4px 0 4px}.rdbe .rdta{background:var(--s3);margin-top:8px}.rdpk{display:flex;align-items:center;gap:6px;padding:7px 0;border-top:1px solid var(--line)}.rdpk>span{flex:1;min-width:0}.rdpk small,.rdpk b{display:block}.rdpk .mini,.rdpk .chip:not(.on){background:var(--s3)}.rdpk .chips{margin:0;padding:0;flex-wrap:wrap;justify-content:flex-end}
.rddo{display:flex;align-items:center;justify-content:flex-end;gap:14px;flex:none}.rdbw>.rddo{padding:7px 0 2px}.rdsg{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 2px 5px;font-size:14px;line-height:1.35}.rdsg small{display:block}.rdsg .mini{flex:none}.rddrop{display:block;margin:8px auto 0;color:var(--mut)}
.rdopen .rdsel{appearance:none;-webkit-appearance:none;padding-right:30px;background-image:linear-gradient(45deg,transparent 50%,var(--gold2) 50%),linear-gradient(-45deg,transparent 50%,var(--gold2) 50%);background-size:6px 6px;background-position:right 17px center,right 11px center;background-repeat:no-repeat}
@media(min-width:1100px){.rdm.rdopen{grid-column:1/-1}.rdcols{display:grid;grid-template-columns:1fr 1.15fr;grid-template-rows:auto 1fr;column-gap:26px}.rdcols>div:nth-child(2){grid-row:1/3;grid-column:2}.rdcols>div:nth-child(3){grid-column:1}}
@media(max-width:359px){.rdtop{flex-direction:column;align-items:stretch}}
@media(min-width:1100px){.rdgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 14px;align-items:start}body:not(.tv) nav.tabs .rdn{right:-4px;top:3px}}
`;document.head.appendChild(st);
})();
