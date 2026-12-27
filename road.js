/* Tony Khan Simulator — the Road to the PPV (v1089): the tab where you plan your PPVs.
   Three views share the tab: The plan (this file, tab 'road'), Feuds ('feuds', the feud board from index.html) and
   Titles ('titles'). Each keeps its own value of `tab`, so go('titles') works from anywhere; roadOn(tab) says whether the
   Road button is lit. Arcs has a tab of its own (the user's call).
   You book out a PPV match by match (who, stipulation, title, winner, main event), pick one of the ways to build each one
   show by show, and write down where the story goes afterwards. It's a planning tool and nothing more (the user's call):
   a plan gives no hype, fans or stars, changing or dropping one costs nothing, and no rating is predicted. A stop booked
   from here is an ordinary segment, worth what it would be worth booked on Book.
     • S.rdp         — the plans, each GM's own (PRIV): {id, w: the PPV's week counted like AW(), type, sides (null: nobody
                       yet), stip, title, win (a side, or null), main, way: {k, n, s}, did: tonight's
                       stop as booked from here, nx: what happens next}. A match that's
                       already signed, promised or owed is on the card by itself; its plan holds only the rest
     • roadCard(w)   — a PPV's matches, dated ones first, each with its plan
     • WAYS          — the ways to build a match; waySteps() lays one out over the shows left. way.k 'own' is a build of
                       the player's (v1090): way.s has one stop a show (null: nothing), {k, w: who, v, v2: the opponent or
                       partners they picked, t: a note}; whoever isn't picked, or can't make it, the game fills in
     • KINDS         — every kind of stop, and who it asks for
     • stopsFor(r)   — every stop for a match tonight; roadNext(r) the one to book, null when there's nothing to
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
function roadCard(at){const P=at?ppvs().find(p=>p.at===at):cur();if(!P)return null;const rows=[],mine=plans().filter(x=>x.w===P.at).map(clean),took=new Set();
 const add=r=>{const L=lead(r.sides);r.ids=r.sides.flat().filter(Boolean);if(!r.ids.length)return;r.full=r.sides.flat().every(Boolean);r.a=L&&L.a;r.b=L&&L.b;r.h=L?L.h:0;r.P=P;r.pl=r.pl||null;r.inj=r.ids.filter(id=>W(id).inj>0);
  r.st=r.set?(r.h>=FEUD_PAY?4:3):r.h>=FEUD_BREW?2:1;rows.push(r)};
 const dated=x=>{const k=key(x.a,x.b);if(!mineW(x.a)||!mineW(x.b)||rows.some(r=>r.set&&key(r.a,r.b)===k))return;const pl=mine.find(p=>p.type==='singles'&&p.sides[0][0]&&p.sides[1][0]&&key(p.sides[0][0],p.sides[1][0])===k);if(pl)took.add(pl.id);
  add({id:'d'+x.a+'~'+x.b,set:1,type:'singles',sides:pl?pl.sides:[[x.a],[x.b]],t:x.t,tag:x.tag,why:x.why,pl})};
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
/* by how many shows are left (four at most). 'end' is the last stop: a Contract Signing, or when the match is already
   official or can't be signed (only a singles match can), the way's own last word (`l`) */
const WAYS={
 blood:{n:'Bad blood',i:'👊',d:'It gets physical, and it keeps getting worse',l:'attack',s:{1:['attack'],2:['attack','end'],3:['attack','tag','end'],4:['attack','tag','attack','end']}},
 words:{n:'War of words',i:'🎤',d:'They settle nothing on the mic, so it has to be the ring',l:'battle',s:{1:['end'],2:['battle','end'],3:['battle','battle','end'],4:['battle','attack','battle','end']}},
 apart:{n:'Keep them apart',i:'🤝',d:'Opposite corners of a tag match, never one-on-one',l:'tag',s:{1:['tag'],2:['tag','end'],3:['tag','battle','end'],4:['tag','battle','tag','end']}},
 wins:{n:'Earn it',i:'🏆',d:'The challenger wins their way to the match',l:'battle',s:{1:['win'],2:['win','end'],3:['win','battle','end'],4:['win','attack','win','end']}}};
/* every kind of stop: its name, what it needs (who: one of the two; opp, mates: someone else) and its slot */
const KINDS={
 attack:{n:()=>PT.attack.n,who:'Who attacks',seg:'promo',d:'The most heat of any segment'},
 battle:{n:()=>PT.battle.n,seg:'promo',d:'Face to face on the mic: both of them count'},
 callout:{n:()=>PT.callout.n,who:'Who does the talking',seg:'promo',d:'Call the other one out while they\'re away'},
 interview:{n:()=>PT.interview.n,who:'Who sits down',seg:'promo',d:'Lifts their morale and sharpens their mic skills'},
 contract:{n:()=>PT.contract.n,seg:'promo',d:'Makes the match official'},
 tag:{n:()=>'Tag match',mates:1,seg:'match',d:'Saves the one-on-one'},
 win:{n:()=>'A win',who:'Who wins',opp:'Over',seg:'match',d:'A clean win on the way there'},
 runin:{n:()=>'Run-in',who:'Who runs in',opp:'During a match against',seg:'match',d:'Costs the other one a match'},
 defense:{n:()=>'Title defense',who:'Who defends',opp:'Against',seg:'match',d:'The champion keeps the belt on the way there'}};
const OWN={n:'Your own build',i:'✍️'};
const beltOf=id=>Object.values(S.titles).find(t=>t.kind==='singles'&&t.holders.length===1&&t.holders[0]===id);
/* who can be the one a stop is about, and who's across from them */
const whos=(r,k)=>k==='defense'?r.ids.filter(beltOf):r.ids;
const other=(r,w)=>w===r.a?r.b:w===r.b?r.a:r.sides.filter(x=>!x.includes(w)).flat().find(Boolean);
function whoOf(r,s){const l=whos(r,s.k);if(s.w&&l.includes(s.w))return s.w;const {a,b}=r;
 if(s.k==='attack'||s.k==='runin'){const x=micFirst(a,b)[0],y=x===a?b:a;return W(x).al!==W(y).al&&W(x).al==='f'?y:x}
 if(s.k==='win')return [a,b].find(id=>!titlesOf(id).length)||a;if(s.k==='defense')return l[0];return micFirst(a,b)[0]}
/* a stop in a few words */
function says(r,s){if(!s||!KINDS[s.k])return 'Nothing planned';if(!r.a)return KINDS[s.k].n();const w=whoOf(r,s),o=w&&other(r,w),N=id=>lastOf(W(id).name),v=s.v&&mineW(s.v)?N(s.v):'',v2=s.v2&&mineW(s.v2)?N(s.v2):'';
 switch(s.k){case 'attack':return `${N(w)} ambushes ${N(o)}`;case 'callout':return `${N(w)} calls out ${N(o)}`;case 'interview':return `${PT.interview.n}: ${N(w)}`;case 'tag':return `Tag match${v||v2?` with ${[v,v2].filter(Boolean).join(' and ')}`:''}`;
  case 'win':return `${N(w)} beats ${v||'someone'}`;case 'runin':return `${N(w)} costs ${N(o)} a match${v?` with ${v}`:''}`;case 'defense':return w?`${N(w)} defends the ${beltOf(w).n} title${v?` against ${v}`:''}`:KINDS.defense.n();default:return KINDS[s.k].n()}}
const signable=r=>r.type==='singles'&&!r.set&&(()=>{const n=nextPPVAfter(S.week);return !n||r.P.w>=n.w})();
function waySteps(r,k,n){const w=WAYS[k];return w?w.s[Math.max(1,Math.min(4,n))].map(x=>({k:x==='end'?(signable(r)?'contract':w.l):x})):[]}
/* a picked way: its stops, and which one tonight is (below 0: it starts later) */
function wayAt(r){const p=r.pl&&r.pl.way;if(!p||r.P.in<=0)return null;const own=p.k==='own';if(!own&&!WAYS[p.k])return null;
 const steps=own?(p.s||[]).map(x=>x&&KINDS[x.k]?(x.k==='contract'&&!signable(r)?Object.assign({},x,{k:'battle'}):x):null):waySteps(r,p.k,p.n);return {k:p.k,own,steps,i:steps.length-r.P.in}}
const tonight=w=>w&&w.i>=0?w.steps[w.i]:null;
function bestWay(r){if(!r.a)return 'blood';if(talkRun(r.a,r.b)>=TALK_FREE-1)return 'blood';if(W(r.a).mic>=82&&W(r.b).mic>=82)return 'words';if(r.t&&r.h<FEUD_BREW)return 'wins';return inTeam(r.a,r.b)?'apart':'blood'}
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
/* a tag match that keeps the two apart until the night: the partners you picked, or each one's best fresh partner, a teammate first */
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
 if(k==='runin'){let v=other(r,w);if(!s.w&&!fresh1(v)&&fresh1(w))[w,v]=[v,w];const o=foe(r,v,s.v);if(!o||W(w).inj)return null;out.d=`${N(w)} costs ${N(v)} a match with ${N(o)}`;out.m={type:'singles',stip:'std',sides:[[v],[o]],winner:1,title:'',ri:{k:'cost',x:w,t:v,turn:false}};return out}
 if(k==='win'&&!s.w&&!fresh1(w))w=[a,b].find(fresh1);const o=foe(r,w,s.v);if(!o)return null;out.m={type:'singles',stip:'std',sides:[[w],[o]],winner:0,title:''};
 if(k==='win'){out.n=`A win for ${N(w)}`;out.d=`Over ${W(o).name}, one-on-one`}
 else{const t=beltOf(w);if(!t||!eligibleTitles(out.m).includes(t.id))return null;out.m.title=t.id;out.d=`${N(w)} defends the ${t.n} title against ${N(o)}`}
 return out}
/* the planned match as it goes on the card, or why it can't */
function realMatch(r){if(!r.full||!r.ids.every(free))return null;const p=r.pl||{};const m={type:r.type,stip:'std',sides:r.sides.map(s=>s.slice()),winner:p.win==null?0:p.win,title:''};
 let et=[];try{et=eligibleTitles(m).filter(t=>S.titles[t].holders.length)}catch(e){}if(r.t&&et.includes(r.t))m.title=r.t;else if(!r.pl&&et[0])m.title=et[0];
 const st=p.stip&&STIPS[p.stip];if(st&&p.stip!=='std'&&stipAvail(st,m,true)&&(typeof bgCanStip!=='function'||bgCanStip('p',m,p.stip,S.card.p)))m.stip=p.stip;return m}
const same=(m,r)=>m.type===r.type&&m.sides.flat().length===r.ids.length&&m.sides.every(s=>r.sides.some(t=>t.length===s.length&&t.every(x=>s.includes(x))));
const slotOf=r=>S.card.p.findIndex(sl=>sl&&sl.k==='match'&&sl.d&&same(sl.d,r));
/* on the night, a match that's on the card but not yet the way it was planned */
function offPlan(r){if(r.P.in||!r.pl)return null;const i=slotOf(r);if(i<0)return null;const d=S.card.p[i].d,m=realMatch(r);if(!m)return null;const win=r.pl.win==null?null:d.sides.findIndex(s=>s.includes(r.sides[r.pl.win][0]));
 return d.stip!==m.stip||win!=null&&win!==d.winner?{i,stip:m.stip,win}:null}
/* tonight's stop is on the card: the two together, the one booked from here, or the planned one booked by hand */
function booked(r){if(r.P.in<=0)return slotOf(r)>=0;if(r.a&&onCard(r.a,r.b))return true;const ids=d=>d.sides?d.sides.flat():[d.a,d.b],c=S.card.p.filter(sl=>sl&&sl.d&&sl.k!=='chal').map(sl=>sl.d);
 const did=r.pl&&r.pl.did;if(did&&did.w===AW()&&c.some(d=>did.ids.every(x=>ids(d).includes(x))&&(d.type===did.t)))return true;
 const s=tonight(wayAt(r));if(!s||!r.a)return false;const w=whoOf(r,s);if(s.k==='win'||s.k==='defense')return c.some(d=>d.sides&&d.sides.some(x=>x.includes(w))&&(s.k==='win'||!!d.title));if(s.k==='runin')return c.some(d=>d.ri&&d.ri.x===w&&d.ri.t===other(r,w));if(s.k==='interview')return c.some(d=>d.type==='interview'&&d.a===w);return false}
/* every stop that would move this match along tonight; the one from the way you picked first */
function stopsFor(r){const out=[];if(!r.full||!r.a)return out;const {a,b}=r;
 if(r.P.in<=0){return r.ids.every(fresh1)?[{k:'match',n:'The match',d:'Goes on the way you planned it',seg:'match'}]:[]}
 const s=tonight(wayAt(r));if(s){const x=make(r,s);if(x){x.plan=1;out.push(x)}}if([a,b].some(id=>W(id).inj))return out;
 const talk=talkRun(a,b)>=TALK_FREE,early=r.P.in===1||r.h>=FEUD_BREW;
 (early?['contract']:[]).concat(r.h<FEUD_BREW||talk?['attack','battle']:['battle','attack'],early?[]:['contract'],['tag','win','runin','callout','defense','interview']).forEach(k=>{if(s&&out.length&&out[0].plan&&k===s.k)return;const x=make(r,{k});if(x){x.more=['runin','callout','defense','interview'].includes(k);out.push(x)}});
 return out}
function arcStop(r){const ar=r.a&&arcFor(r.a,r.b);if(!ar||r.P.in<=0||r.inj.length)return null;try{if(!arcPlan(ar)||arcOnCard(ar))return null;const g=(arcGoalRows().rows||[]).find(x=>x.on===`arcOpen('${ar.a}')`);return g&&g.btn?{arc:ar.a,n:g.sub,seg:'arc'}:null}catch(e){return null}}
function roadNext(r){if(S.phase!=='season'||busy()||booked(r))return null;const w=wayAt(r);if(w&&w.own&&w.i>=0){const s=tonight(w);if(s){const x=stopsFor(r)[0];return x&&x.plan&&open_(x.seg).length?x:null}return arcStop(r)}
 return arcStop(r)||stopsFor(r).find(x=>open_(x.seg).length)||null}
/* puts one stop on tonight's card in an open segment; never touches a booked one */
function put(r,s,i){if(s.arc)return !!(window.arcBookQuiet&&window.arcBookQuiet(s.arc));const o=open_(s.seg);if(!o.length)return false;const c=S.card.p,ms=c.map((sl,j)=>sl&&sl.k==='match'?j:-1).filter(j=>j>=0),top=ms[ms.length-1];
 if(i==null||!o.includes(i))i=s.k!=='match'?o[0]:r.pl&&r.pl.main?o[o.length-1]:o.filter(j=>j!==top).pop()??o[0];
 const did=ids=>{if(r.P.in>0)edit(r,{did:{w:AW(),t:c[i].d.type,ids}})};
 /* the planned main event goes on last: another planned match sitting there moves up */
 if(s.k==='match'&&r.pl&&r.pl.main&&i!==top&&c[top].d&&roadCard(r.P.at).rows.some(x=>x.id!==r.id&&same(c[top].d,x))){c[i].d=c[top].d;c[top].d=null;i=top}
 if(s.m){c[i].d=Object.assign({},s.m,s.m.sides?{sides:s.m.sides.map(x=>x.slice())}:{b:s.m.b||null});did(s.m.sides?s.m.sides.flat():[s.m.a,s.m.b].filter(Boolean))}
 else{const m=realMatch(r);if(!m)return false;c[i].d=m}
 return true}
const segName=i=>`Segment ${i+1}`;
const showN=()=>{const sh=curShow();return sh.ppv?sh.name:sh.mine};
const vs=r=>r.sides.map(s=>s.map(id=>id?ln(id):'?').join(' &amp; ')).join(' vs ');

let RS=null,RM=false;/* the open sheet: {id, k, i}; whether every stop is listed */
window.roadMore=()=>{RM=true;if(RS)roadStop(RS.id,RS.k,RS.i)};
window.roadStop=function(id,k,i){if(!k)RM=false;if(stop_())return;const r=rowOf(id);if(!r)return closeModal();const l=stopsFor(r);
 if(!l.length)return toast('They can\'t do more tonight.');
 const first=l.find(x=>open_(x.seg).length)||l[0];const s=l.find(x=>x.k===k)||first;const o=open_(s.seg);if(i==null||!o.includes(i))i=s.k==='match'&&r.pl&&r.pl.main?o[o.length-1]:o[0];RS={id,k:s.k,i};const P=r.P;
 openModal(`<div class="h mhd mt">Book a stop</div><div class="rdsh"><div class="rdpr">${r.sides.map(x=>pic(x[0],62)).slice(0,3).join('')}</div><div><div class="rdnm">${vs(r)}</div><div class="muted">${P.in?`For ${esc(P.n)} · ${P.in} show${P.in>1?'s':''} to go`:`Tonight at ${esc(P.n)}`}</div></div></div>
 ${l.filter(x=>RM||!x.more||x.k===s.k).map(x=>{const n=open_(x.seg).length;return `<button class="choice rdo${x.k===s.k?' on':''}" aria-pressed="${x.k===s.k}" ${n?'':'disabled'} onclick="roadStop('${id}','${x.k}')"><span><b>${esc(x.n)}</b><small class="muted">${n?esc(x.d):`Every ${x.seg} segment is booked`}</small></span>${n&&(x.plan||x===first&&P.in)?`<i>${x.plan?'Your plan':'Suggested'}</i>`:''}</button>`}).join('')}${!RM&&l.some(x=>x.more&&x.k!==s.k)?'<button class="rdni" onclick="roadMore()">More stops</button>':''}
 ${o.length?`<div class="rdin"><span class="muted">Goes in</span><div class="chips">${o.map(j=>`<button class="chip ${j===i?'on':''}" onclick="roadStop('${id}','${s.k}',${j})">${segName(j)}</button>`).join('')}</div></div><button class="btn mt" onclick="roadPut()">Put it on ${esc(showN())}</button>`:`<button class="btn mt" onclick="closeModal();go('book')">Go to the card</button>`}<button class="btn sec mt" onclick="closeModal()">Not now</button>`,1)};
window.roadPut=function(){if(!RS||stop_())return;const r=rowOf(RS.id);const s=r&&stopsFor(r).find(x=>x.k===RS.k);const i=RS.i;closeModal();if(!r||!s||!put(r,s,i))return toast('That segment is taken. Pick another.');RS=null;save();render();toast(`${s.n}: on tonight's card in ${segName(i).toLowerCase()}.`)};
/* on the night: the plan's stipulation and winner, for a match that was already on the card */
function usePlan(r){const o=offPlan(r);if(!o)return false;const d=S.card.p[o.i].d;d.stip=o.stip;if(o.win!=null)d.winner=o.win;delete d.fin;return true}
window.roadUse=function(id){if(stop_())return;const r=rowOf(id);if(r&&usePlan(r)){save();render();toast('Booked the way you planned it.')}};
/* every match's next stop, into whatever is still open */
/* with no way picked, a match waits for you to choose one */
function rest(c){return c?c.rows.filter(r=>{if(offPlan(r))return true;const n=roadNext(r);if(!n)return false;return r.P.in<=0||!!n.arc||!!tonight(wayAt(r))}):[]}
window.roadRest=function(){if(stop_())return;let n=0;const l=rest(roadCard()).map(r=>r.id);
 l.sort((x,y)=>{const m=id=>{const r=rowOf(id);return r.pl&&r.pl.main?0:1};return m(x)-m(y)}).forEach(id=>{const r=rowOf(id);if(offPlan(r)){if(usePlan(r))n++;return}const s=roadNext(r);if(s&&put(r,s))n++});
 const left=l.length-n;save();render();toast(n?`Booked ${n}.${left?` ${left} didn't fit in an open segment.`:''}`:'No open segment fits what\'s left.')};

/* ---------- picking a way to build it ---------- */
window.roadWay=function(id){if(stop_())return;const r=rowOf(id);if(!r||!r.full||r.P.in<=0)return;const n=Math.min(4,r.P.in),best=bestWay(r),now=r.pl&&r.pl.way&&r.pl.way.k;
 openModal(`<div class="h mhd mt">How do you build it?</div><div class="rdsh"><div class="rdpr">${r.sides.map(x=>pic(x[0],62)).slice(0,3).join('')}</div><div><div class="rdnm">${vs(r)}</div><div class="muted">${esc(r.P.n)} · ${r.P.in} show${r.P.in>1?'s':''} to go</div></div></div>
 ${Object.keys(WAYS).sort((a,b)=>(b===best)-(a===best)).map(k=>{const w=WAYS[k],st=waySteps(r,k,n);return `<button class="choice rdw2${now===k?' on':''}" aria-pressed="${now===k}" onclick="roadWaySet('${id}','${k}')"><span class="rdwh2"><b>${w.i} ${w.n}</b>${now===k?'<i>Your plan</i>':k===best?'<i>Suggested</i>':''}</span><small class="muted">${w.d}</small><span class="rdtl">${st.map((s,j)=>`<span><small>${when(r.P,st.length-j)}</small>${esc(KINDS[s.k].n())}</span>`).join('')}</span></button>`}).join('')}
 <button class="choice rdw2${now==='own'?' on':''}" aria-pressed="${now==='own'}" onclick="roadBuild('${id}')"><span class="rdwh2"><b>${OWN.i} Build your own</b>${now==='own'?'<i>Your plan</i>':''}</span><small class="muted">Choose the stop for every show yourself</small></button>
 <button class="btn sec mt" onclick="closeModal()">Not now</button>`,1)};
window.roadWaySet=function(id,k){if(stop_())return;const r=rowOf(id);if(!r||!WAYS[k])return;edit(r,{way:{k,n:Math.min(4,r.P.in)}});closeModal();save();render()};

/* ---------- a build of your own ---------- */
let RB=null;/* the build being made: {id, s: one stop a show, j: the show that's open, w: AW() when it was opened} */
const RB_MAX=8;
const past_=r=>RB.s.length-r.P.in;/* shows of the build that have aired */
/* any way as a build of your own: its stops, with room for every show left */
function asOwn(r,k){const l=(k==='own'?r.pl.way.s:waySteps(r,k,r.pl&&r.pl.way&&r.pl.way.k===k?r.pl.way.n:r.P.in)).map(x=>x?Object.assign({},x):null);while(l.length<Math.min(RB_MAX,r.P.in))l.unshift(null);return l}
window.roadBuild=function(id){if(stop_())return;const r=rowOf(id);if(!r||!r.full||r.P.in<=0)return;const k=r.pl&&r.pl.way&&(r.pl.way.k==='own'||WAYS[r.pl.way.k])?r.pl.way.k:'';RB={id,w:AW(),s:k?asOwn(r,k):Array(Math.min(RB_MAX,r.P.in)).fill(null)};RB.j=Math.max(0,past_(r));build()};
const rbRow=()=>{const r=RB&&RB.w===AW()?rowOf(RB.id):null;if(!r||r.P.in<=0){RB=null;closeModal();return null}return r};
function build(){const r=rbRow();if(!r)return;const p0=past_(r),n=RB.s.length,chip=(on,act,t)=>`<button class="chip ${on?'on':''}" aria-pressed="${!!on}" onclick="${act}">${t}</button>`;
 const who=(lab,f,v)=>`<div class="rdl">${lab}</div><div class="rdpk">${v&&mineW(v)?`<b>${esc(W(v).name)}</b><button class="mini" onclick="rbWho('${f}')">Change</button><button class="mini" onclick="rbSet('${f}',null)">Clear</button>`:`<span class="muted">The game picks someone fresh</span><button class="mini" onclick="rbWho('${f}')">Pick</button>`}</div>`;
 const kinds=j=>Object.keys(KINDS).filter(k=>k==='contract'?r.type==='singles'&&!r.set&&(nextPPVAfter(r.P.w-(n-j))||{}).w===r.P.w:k!=='defense'||r.ids.some(beltOf));
 openModal(`<div class="h mhd mt">Build your own</div><div class="muted">${vs(r)} · ${esc(r.P.n)}</div>
 <div class="rdl">Start from</div><div class="chips rdty">${Object.keys(WAYS).map(k=>chip(false,`rbFrom('${k}')`,WAYS[k].n)).join('')}${chip(false,"rbFrom('')",'Blank')}</div>
 <div class="rdbl">${RB.s.map((s,j)=>{const K=s&&KINDS[s.k],off=j<p0,on=j===RB.j&&!off;return `<div class="rdbw${on?' on':''}${off?' was':''}"><button class="rdbh" ${off?'disabled':''} aria-expanded="${on}" onclick="rbOpen(${j})"><small>${off?'Earlier':esc(when(r.P,n-j))}</small><b>${esc(says(r,s))}</b>${s&&s.t&&!on?`<span class="muted">${esc(s.t)}</span>`:''}</button>${on?`<div class="rdbe"><div class="chips rdty">${chip(!s,"rbKind('')",'Nothing')}${kinds(j).map(k=>chip(s&&s.k===k,`rbKind('${k}')`,esc(KINDS[k].n()))).join('')}</div>
  ${K?`<small class="muted rdsd">${esc(K.d)}</small>${K.who?`<div class="rdl">${K.who}</div><div class="chips rdty">${whos(r,s.k).map(id=>chip(whoOf(r,s)===id,`rbSet('w','${id}')`,ln(id))).join('')}</div>`:''}${K.opp?who(K.opp,'v',s.v):''}${K.mates?who(`${ln(r.a)}'s partner`,'v',s.v)+who(`${ln(r.b)}'s partner`,'v2',s.v2):''}<div class="rdl">Your note</div><input class="rdta" maxlength="120" aria-label="Your note for this show" placeholder="What has to come across?" value="${esc(s.t||'').replace(/"/g,'&quot;')}" oninput="rbNote(this.value)">`:''}</div>`:''}</div>`}).join('')}</div>
 <button class="btn mt" onclick="rbSave()" ${RB.s.some(Boolean)?'':'disabled'}>Save the build</button><button class="btn sec mt" onclick="roadWay('${RB.id}')">Back to the ways</button>`,1)}
window.rbOpen=j=>{if(!RB)return;RB.j=RB.j===j?-1:j;build()};
window.rbKind=k=>{if(!RB||RB.j<0)return;const o=RB.s[RB.j];RB.s[RB.j]=KINDS[k]?Object.assign({k},o&&o.t?{t:o.t}:{}):null;build()};
window.rbSet=(f,v)=>{const s=RB&&RB.s[RB.j];if(!s||!['w','v','v2'].includes(f))return;if(v)s[f]=v;else delete s[f];build()};
window.rbNote=v=>{const s=RB&&RB.s[RB.j];if(s)s.t=String(v).slice(0,120)};
window.rbFrom=k=>{const r=rbRow();if(!r)return;const p0=Math.max(0,past_(r)),l=k?waySteps(r,k,r.P.in):[];const n=RB.s.length-p0;while(l.length<n)l.unshift(null);RB.s=RB.s.slice(0,p0).concat(l.slice(-n));RB.j=p0;build()};
window.rbWho=f=>{const r=rbRow(),s=r&&RB.s[RB.j];if(!s)return;const left=RB.s.length-RB.j,inW=r.P.in-left,K=KINDS[s.k],side=K.mates?(f==='v'?r.a:r.b):s.k==='runin'?other(r,whoOf(r,s)):whoOf(r,s);
 openPicker({title:K.mates?`${lastOf(W(side).name)}'s partner`:`Against ${lastOf(W(side).name)}`,sort:'fit',pool:()=>ownList('p').filter(w=>!w.retd&&!r.ids.includes(w.id)&&w.id!==s[f==='v'?'v2':'v']&&w.inj<=inW&&(oneDiv()||w.g===W(side).g)),back:()=>build(),onPick:id=>{s[f]=id;build()}})};
window.rbSave=function(){if(stop_())return;const r=rbRow();if(!r)return;const s=RB.s.map(x=>{if(!x)return null;const o=Object.assign({},x);if(o.t)o.t=o.t.trim();if(!o.t)delete o.t;return o});edit(r,{way:{k:'own',n:s.length,s}});RB=null;closeModal();save();render();toast('Build saved.')};

/* ---------- planning a match ---------- */
let RE=null;/* the match being planned: a copy of its plan, `row` when it's on the card, `lock` when who's in it is settled */
const blank=(t,s)=>clean({type:t,sides:s}).sides;
window.roadPlan=function(a,b){if(stop_())return;const c=roadCard();if(!c)return;const t=a&&b?(()=>{try{return eligibleTitles({type:'singles',sides:[[a],[b]]}).filter(t=>S.titles[t].kind==='singles'&&S.titles[t].holders.length)[0]||''}catch(e){return ''}})():'';
 RE={type:'singles',sides:blank('singles',[[a],[b]]),stip:'std',title:t,win:null,nx:'',at:c.P.at};editor()};
window.roadEdit=function(id){if(stop_())return;const r=rowOf(id);if(!r)return;const p=r.pl||{};RE={row:id,lock:!!r.set,type:r.type,sides:r.sides.map(s=>s.slice()),stip:p.stip||'std',title:r.t||'',win:p.win==null?null:p.win,main:!!p.main,nx:p.nx||'',at:r.P.at};editor()};
const RET=()=>({type:RE.type,sides:RE.sides,stip:RE.stip,winner:RE.win||0,title:RE.title});
const full=()=>RE.sides.flat().every(Boolean);
/* lines to start a note from, by who's in it and who's winning */
function nextIdeas(){const f=RE.sides.flat().filter(Boolean);if(f.length<2)return [];const l=ppvs(),nx=l[l.findIndex(p=>p.at===RE.at)+1],N=id=>lastOf(W(id).name),out=[];const wi=RE.win==null?null:RE.sides[RE.win].filter(Boolean),lo=RE.sides.filter((s,i)=>i!==RE.win).flat().filter(Boolean);
 out.push(`Rematch${nx?` at ${nx.n}`:''}, with a bigger stipulation`);
 if(wi&&wi[0]&&lo[0]){const t=RE.title&&S.titles[RE.title];
  const ch=feudList('p').map(x=>x.a.id===wi[0]?x.b:x.b.id===wi[0]?x.a:null).find(w=>w&&!f.includes(w.id));if(ch)out.push(`${N(wi[0])} moves on to ${N(ch.id)}`);
  if(t)out.push(`${N(wi[0])} needs a new challenger for the ${t.n} title`);out.push(W(lo[0]).al==='f'?`${N(lo[0])} snaps and turns heel`:`${N(lo[0])} hits bottom and turns face`)}
 const pr=RE.sides.find(s=>s.length>1&&s.every(Boolean));if(pr)out.push(`${N(pr[0])} and ${N(pr[1])} split up`);return out.slice(0,4)}
function editor(){if(!RE)return;const m=RET(),ok=full(),P=ppvs().find(p=>p.at===RE.at);if(!P)return closeModal();
 let et=[];if(ok&&!RE.lock)try{et=eligibleTitles(m).filter(t=>S.titles[t].holders.length)}catch(e){}if(!RE.lock&&ok&&!et.includes(RE.title))RE.title='';
 const sp=Object.entries(STIPS).filter(([k,s])=>k==='std'||!s.once&&stipAvail(s,m,true));if(!sp.some(x=>x[0]===RE.stip))RE.stip='std';const st=STIPS[RE.stip];
 const spec=ok&&RE.stip!=='std'?stipFits(st,m,true).spec:[];
 const chip=(on,act,t)=>`<button class="chip ${on?'on':''}" aria-pressed="${!!on}" onclick="${act}">${t}</button>`;
 openModal(`<div class="h mhd mt">${RE.row?'Your plan':'Plan a match'}</div><div class="muted">${esc(P.n)} · ${wks(P.in).toLowerCase()}</div>
 ${RE.lock?'':`<div class="chips rdty" style="margin-top:12px">${TYPES.map(t=>chip(RE.type===t,`roadSet('type','${t}')`,t==='singles'?'One-on-one':esc(shape(t).n))).join('')}</div>`}
 <div class="rded">${RE.sides.map((s,i)=>`${i?'<span class="rdvs">vs</span>':''}<div class="rdpr">${s.map((id,j)=>id?(RE.lock?pic(id,84):pic(id,84,`roadWho(${i},${j})`)):`<button class="rdno" onclick="roadWho(${i},${j})">+<small>Pick</small></button>`).join('')}</div>`).join('')}</div>
 ${et.length?`<div class="rdl">Title</div><div class="chips">${chip(!RE.title,"roadSet('title','')",'None')}${et.map(t=>chip(RE.title===t,`roadSet('title','${t}')`,esc(S.titles[t].n))).join('')}</div>`:RE.lock&&RE.title&&S.titles[RE.title]?`<div class="rdl">Title</div><div>${esc(S.titles[RE.title].n)}</div>`:''}
 <div class="rdl">Stipulation</div><select class="rdsel" aria-label="Stipulation" onchange="roadSet('stip',this.value)">${sp.map(([k,s])=>`<option value="${k}" ${k===RE.stip?'selected':''}>${esc(s.n)}${stipPrice(k,'p')?` · $${stipPrice(k,'p')}K`:''}</option>`).join('')}</select><small class="muted rdsd">${esc(st.d)}${spec.length?` A specialty for ${shortNames(spec)}.`:''}</small>
 ${RE.sides.every(s=>s[0])?`<div class="rdl">Who wins</div><div class="chips">${chip(RE.win==null,"roadSet('win',null)",'Not sure yet')}${RE.sides.map((s,i)=>chip(RE.win===i,`roadSet('win',${i})`,s.filter(Boolean).map(ln).join(' &amp; '))).join('')}</div>`:''}
 <div class="rdl">Place on the card</div><div class="chips">${chip(!RE.main,"roadSet('main',false)",'Undercard')}${chip(RE.main,"roadSet('main',true)",'Main event')}</div>
 <div class="rdl">What happens next</div><textarea id="rdnx" class="rdta" maxlength="280" rows="3" aria-label="What happens next" placeholder="Where does this go after ${esc(P.n)}?" oninput="roadNote(this.value)">${esc(RE.nx)}</textarea>
 ${nextIdeas().map((t,i)=>`<button class="rdni" onclick="roadIdea(${i})">+ ${esc(t)}</button>`).join('')}
 <button class="btn mt" onclick="roadSave()" ${RE.sides.flat().some(Boolean)?'':'disabled'}>Save the plan</button>${RE.row&&!RE.lock?`<button class="btn sec mt" onclick="roadDrop('${RE.row}')">Drop this match</button>`:''}<button class="btn ghost mt" onclick="closeModal()">Cancel</button>`,1)}
/* the sheet stays where it was scrolled while you pick */
function redraw(){const y=$('#modal .sheet');const t=y?y.scrollTop:0;editor();const z=$('#modal .sheet');if(z)z.scrollTop=t}
window.roadSet=function(k,v){if(!RE)return;if(k==='type'){const f=RE.sides.map(s=>s.slice());RE.sides=blank(v,f);if(RE.win!=null&&RE.win>=RE.sides.length)RE.win=null}RE[k]=v;redraw()};
window.roadNote=v=>{if(RE)RE.nx=String(v).slice(0,280)};
window.roadIdea=i=>{const t=RE&&nextIdeas()[i];if(!t||RE.nx.includes(t))return;RE.nx=(RE.nx.trim()?RE.nx.trim()+'\n':'')+t;RE.nx=RE.nx.slice(0,280);redraw()};
window.roadWho=function(i,j){if(!RE||RE.lock)return;const P=ppvs().find(p=>p.at===RE.at);const others=new Set(roadCard(RE.at).rows.filter(r=>r.id!==RE.row).flatMap(r=>r.ids));const here=RE.sides.flat().filter((x,n)=>x&&n!==i*RE.sides[0].length+j);const opp=RE.sides.filter((s,n)=>n!==i).flat().find(Boolean);
 openPicker({title:`${P.n}: pick a wrestler`,sort:'fit',pool:()=>ownList('p').filter(w=>!w.retd&&!others.has(w.id)&&!here.includes(w.id)&&w.inj<=P.in&&(oneDiv()||!here.length||w.g===W(here[0]).g)),
  feud:opp?w=>{const h=heatOf(opp,w.id);return h>=1?{h}:null}:undefined,back:()=>editor(),onPick:id=>{RE.sides[i][j]=id;editor()}})};
window.roadSave=function(){if(!RE||stop_())return;const c=roadCard(RE.at);if(!c)return closeModal();const o={type:RE.type,sides:RE.sides.map(s=>s.slice()),stip:RE.stip,title:RE.title,win:RE.win,nx:RE.nx.trim(),main:!!RE.main};
 let r=RE.row&&c.rows.find(x=>x.id===RE.row);if(!RE.row){if(room(c)<=0)return toast(`${c.P.n} is full. Drop a match first.`);r={P:c.P,type:o.type,sides:o.sides,t:o.title,pl:null}}
 if(!r)return closeModal();const who=x=>JSON.stringify(x);if(r.pl&&who(r.pl.sides)!==who(o.sides))o.way=undefined;edit(r,o);const nw=!RE.row;RE=null;closeModal();save();render();toast(nw?`Planned for ${c.P.n}.`:'Plan saved.')};
window.roadDrop=function(id){if(stop_())return;const r=rowOf(id);if(r&&r.pl&&!r.set)keepPlans(plans().filter(x=>x.id!==r.pl.id));RE=null;closeModal();save();render()};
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
 try{tpCases().forEach(w=>{const left=SEASON-(AW()-S.mitb[w.id].aw);out.push({i:'💼',ids:[w.id],what:'Money in the Bank briefcase',why:'Can cash in on any world champion of yours',left,when:left<=1?'Last chance':`${left} weeks to cash in`})})}catch(e){}
 return out.sort((x,y)=>(x.left==null)-(y.left==null)||x.left-y.left)}
window.roadOwed=roadOwed;window.roadCard=roadCard;window.roadNext=roadNext;
function owedRow(x){const lk=busy();return `<div class="rdow${x.bad?' bad':''}"><span class="rdf">${x.ids.map(id=>`<span onclick="showW('${id}')">${face(W(id))}</span>`).join('')}</span><div class="rdt"><b>${x.i} ${x.ids.map(ln).join(x.what==='One-on-one'?' vs ':' &amp; ')}</b><span>${esc(x.what)}</span><small class="muted">${esc(x.why)}</small></div>
 <div class="rdw"><b class="${x.bad?'bad':x.ok?'good':''}">${x.ok?'✓ On tonight':esc(x.when)}</b>${!lk&&!x.ok&&x.a?`<button class="mini" onclick="${x.a[1]}">${esc(x.a[0])}</button>`:!lk&&x.pen&&!plannedPair(...x.pen)?`<button class="mini" onclick="roadPlan('${x.pen[0]}','${x.pen[1]}')">Plan it</button>`:''}</div></div>`}

/* ---------- drawing ---------- */
const pic=(id,w,on)=>id&&typeof tcCard==='function'?tcCard(W(id),{noWear:true}).replace('<div class="',`<div style="--w:${w}px" onclick="${on||`showW('${id}')`}" class="`):id?face(W(id)):`<span class="rdno" style="width:${w}px;height:${Math.round(w*1.38)}px">?</span>`;
function bar(){let n=0;try{n=feudList('p').filter(f=>f.h>=8).length}catch(e){}
 return `<div class="rdseg" role="group" aria-label="Road views">${VIEWS.map(([k,t])=>`<button class="${tab===k?'on':''}" aria-pressed="${tab===k}" onclick="go('${k}')">${t}${k==='feuds'&&n?` <b>${n}</b>`:''}</button>`).join('')}</div>`}
function whyTxt(r){const l=[],p=r.pl;const t=r.t&&S.titles[r.t];if(t)l.push(`${esc(t.n)} title`);if(p&&p.stip&&p.stip!=='std'&&STIPS[p.stip])l.push(esc(STIPS[p.stip].n));if(r.why)l.push(esc(r.why));
 if(p&&p.win!=null&&r.sides[p.win])l.push(`${r.sides[p.win].filter(Boolean).map(ln).join(' &amp; ')} win${r.sides[p.win].length>1?'':'s'}`);
 const ar=r.a&&arcFor(r.a,r.b);if(ar)l.push(`${ln(ar.a)}'s arc`);if(r.a)l.push(r.h>=1?esc(heatName(r.h)):'No feud yet');return l.slice(0,4).join('<br>')}
function lineHtml(r){const w=wayAt(r);if(!w)return '';const at=j=>j<w.i?'Earlier':esc(when(r.P,w.steps.length-j)),cl=j=>j<w.i?'was':j===w.i?'now':'';
 if(w.own)return `<div class="rdvl">${w.steps.map((s,j)=>`<div class="${cl(j)}"><small>${at(j)}</small><span>${esc(says(r,s))}${s&&s.t?`<em>${esc(s.t)}</em>`:''}</span></div>`).join('')}</div>`;
 return `<div class="rdtl">${w.steps.map((s,j)=>`<span class="${cl(j)}"><small>${at(j)}</small>${esc(KINDS[s.k].n())}</span>`).join('')}</div>`}
function rowHtml(r){const P=r.P,lk=busy(),on=booked(r),n=lk?null:roadNext(r),w=wayAt(r),off=lk?null:offPlan(r),L=(s,b)=>`<div><small class="muted">${s}</small><b>${b}</b></div>`;let foot;
 if(!r.full)foot=L('Next',"Fill in who's in it")+(lk?'':`<button class="mini rdb" onclick="roadEdit('${r.id}')">Pick</button>`);
 else if(off)foot=L('Tonight','On the card, not as planned')+`<button class="mini rdb" onclick="roadUse('${r.id}')">Use your plan</button>`;
 else if(on)foot=L(P.in?'Tonight\'s stop':'Tonight','Booked')+'<span class="good rdok">✓ On tonight</span>';
 else if(r.inj.length)foot=L('On hold',`${r.inj.map(ln).join(' and ')} ${r.inj.length>1?'are':'is'} hurt`);
 else if(lk)foot=L('Next stop','Your card is locked in');
 else if(n&&n.arc)foot=L('Their arc\'s next stop',esc(n.n))+`<button class="mini rdb" onclick="arcBook('${n.arc}')">Book it</button>`;
 else if(P.in>0&&!w)foot=L('Next','Choose how to build it')+`<button class="mini rdb" onclick="roadWay('${r.id}')">See the ways</button>`;
 else if(w&&w.i<0)foot=L('First stop',wks(-w.i))+`<button class="mini" onclick="roadStop('${r.id}')">Start tonight</button>`;
 else if(w&&w.own&&!n)foot=L('Tonight',tonight(w)?'Your planned stop can\'t go on':'Nothing planned')+(stopsFor(r).some(x=>open_(x.seg).length)?`<button class="mini" onclick="roadStop('${r.id}')">Book another</button>`:'');
 else if(n)foot=L(P.in?'Next stop':'Tonight',esc(n.n))+`<button class="mini rdb" onclick="roadStop('${r.id}')">Book it</button>`;
 else foot=L('Next stop','No open segment for them tonight');
 const pl=r.pl,two=r.sides.length===2&&r.sides[0].length===1;
 return `<div class="card rdm"><div class="rdtop"><div class="rdpr">${two?r.sides.map(s=>pic(s[0],80)).join(''):r.sides.length===2?`<div class="rdstk">${r.sides.map(s=>`<div class="rdpr">${s.map(id=>pic(id,s.length>2?50:62)).join('')}</div>`).join('')}</div>`:`<div class="rdpr rdwrap">${r.sides.map(s=>pic(s[0],62)).join('')}</div>`}</div><div class="rdtx">${r.tag||pl&&pl.main?`<div class="rdtags">${pl&&pl.main?'<span class="tg rdtag">Main event</span>':''}${r.tag?`<span class="tg rdtag">${r.tag}</span>`:''}</div>`:''}<div class="rdnm">${vs(r)}</div><div class="muted rdwh">${whyTxt(r)}</div><div class="rdst" role="img" aria-label="Build: ${LV[r.st]}">${[1,2,3,4].map(i=>`<i class="${i<=r.st?'f':''}"></i>`).join('')}</div><div class="rdlv">${LV[r.st]}</div></div></div>
 ${w?`<div class="rdway"><div class="row sb"><b>${(WAYS[w.k]||OWN).i} ${(WAYS[w.k]||OWN).n}</b>${lk?'':`<span><button class="rdlk" onclick="roadBuild('${r.id}')">Edit shows</button><button class="rdlk" onclick="roadWay('${r.id}')">Change</button></span>`}</div>${lineHtml(r)}</div>`:''}
 <div class="rdft">${foot}</div>${lk?(pl&&pl.nx?`<div class="rdnx"><span class="rdq">${esc(pl.nx)}</span></div>`:''):`<button class="rdnx" onclick="roadEdit('${r.id}')">${pl&&pl.nx?`<small class="muted">After ${esc(P.n)}</small><span class="rdq">${esc(pl.nx)}</span>`:'<span class="muted">Winner, stipulation, what happens next</span>'}<i>Edit</i></button>`}</div>`}
window.roadView=function(){const c=S.phase==='season'?roadCard():null;if(!c)return bar()+`<div class="card"><div class="muted">The road to the next PPV starts with the new season.</div></div>`;
 const {P,rows,set}=c,l=ppvs(),first=l[0].at===P.at,v=typeof hypeOf==='function'?hypeOf('p'):0,lk=busy(),rm=room(c),id=lk||rm<=0?[]:ideas(c);
 const left=lk?[]:rest(c),nOpen=open_('match').length+open_('promo').length;
 const ow=roadOwed(),n0=l[0].in,near=ow.filter(x=>x.left!=null&&x.left<=n0),far=ow.filter(x=>!(x.left!=null&&x.left<=n0));
 return bar()+(l.length>1?`<div class="chips rdpp">${l.map(p=>`<button class="chip ${p.at===P.at?'on':''}" aria-pressed="${p.at===P.at}" onclick="roadSee(${p.at})">${esc(p.n)}</button>`).join('')}</div>`:'')
 +`<div class="card rdhd"><div class="row sb"><span class="rdk">${P.in?'Road to':'Tonight'}</span><span class="rdk rdgo">${P.in?`${P.in} show${P.in>1?'s':''} to go`:'Show night'}</span></div><div class="rdbig">${esc(P.n)}</div>${first?`<div class="rdbar" role="img" aria-label="PPV hype ${v} of 100"><i style="width:${v}%"></i></div>`:''}<div class="row sb muted"><span>${first?`Hype ${v} · ${Math.round(45+v*.55)}% sold`:''}</span><span>${rows.length+set.length} of ${c.spots} matches planned</span></div></div>
 ${first?pastHtml():''}
 ${left.length?`<div class="card rdall"><div><b>${P.in?`${left.length} stop${left.length>1?'s':''} to book tonight`:`${left.length} planned match${left.length>1?'es':''} to book`}</b><small class="muted">${nOpen?`${nOpen} open segment${nOpen>1?'s':''} left`:'Your card is full'}</small></div>${left.length>1?`<button class="mini rdb" onclick="roadRest()">Book them all</button>`:''}</div>`:''}
 <div class="rdgrid">${rows.map(rowHtml).join('')}${set.map(x=>`<div class="card rdset"><b>${x[0]} ${esc(x[1])}</b><small class="muted">Already on this card</small></div>`).join('')}</div>
 ${rm>0&&!lk?`<button class="rdop" onclick="roadPlan()">+ Plan a match · ${rm} open spot${rm>1?'s':''}</button>`:''}
 ${id.length?`<div class="card rdid"><div class="h small">Could fill a spot</div>${id.map(x=>`<div class="rdow"><div class="rdpr">${pic(x.a,54)}${pic(x.b,54)}</div><div class="rdt"><b>${ln(x.a)} vs ${ln(x.b)}</b><small class="muted">${esc(x.t)}</small></div><button class="mini" onclick="roadPlan('${x.a}','${x.b}')">Plan it</button></div>`).join('')}</div>`:''}
 ${first?`<div class="card rdowe"><div class="h small">You owe</div>${near.map(owedRow).join('')||'<div class="muted">Nothing due by this PPV.</div>'}${far.length?`<div class="rdfar">Further down the road</div>${far.map(owedRow).join('')}`:''}</div>`:''}
 ${typeof calStrip==='function'?calStrip():''}`};
/* Feuds: the feud board from Book, always open here */
window.feudsView=function(){return bar()+pageHead('Storylines','Feuds','')+(S.phase==='season'?feudBoard(true):'<div class="card"><div class="muted">Feuds pick up again with the new season.</div></div>')};
hookStep('titlesView','the Road bar',{after(c,r){return bar()+r}});
/* how many promises run out tonight, on the tab */
function badge(){const b=document.querySelector(`nav.tabs button[onclick="go('road')"]`);if(!b)return;let n=0;try{if(S.phase==='season'&&!busy())n=roadOwed().filter(x=>x.bad).length}catch(e){}
 let i=b.querySelector('.rdn');if(!n){if(i)i.remove();return}if(!i){i=document.createElement('i');i.className='rdn';b.appendChild(i)}if(i.textContent!==String(n)){i.textContent=n;i.setAttribute('aria-label',n+' due tonight')}}
hookStep('render','road.js: due tonight',{after(){try{badge()}catch(e){console.warn('road',e)}}});

const st=document.createElement('style');st.textContent=`
.rdseg{display:flex;border:1px solid var(--gold3);margin:0 0 12px}.rdseg button{flex:1;background:none;border:0;padding:13px 2px;font:800 italic 15px/1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--mut);cursor:pointer;white-space:nowrap}
.rdseg button b{font-weight:800;opacity:.75}.rdseg button.on{background:var(--gold);color:var(--ink)}
.rdk{font:800 italic 14px/1.1 'BC','Barlow Condensed',sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--gold)}.rdk.rdgo{color:var(--text)}
.rdbig{font:900 italic 50px/.95 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;margin:7px 0 12px;overflow-wrap:anywhere}.rdbar{height:8px;background:var(--s3);margin:0 0 8px}.rdbar i{display:block;height:100%;background:var(--gold)}
.card.rdall{display:flex;align-items:center;justify-content:space-between;gap:12px}.rdall b,.rdall small{display:block}
.card.rdm{padding:0}.rdtop{display:flex;gap:12px;align-items:center;padding:14px}.rdpr{display:flex;gap:6px;flex:none;align-items:flex-start}.rdtx{flex:1;min-width:0;position:relative}
.rdnm{font:800 italic 19px/1.05 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;margin-bottom:4px;overflow-wrap:anywhere}.rdwh{font-size:13.5px;line-height:1.35}
.rdtag{display:inline-block;margin:0 0 6px;color:var(--gold2)}.rdx{position:absolute;top:-12px;right:-12px;width:44px;height:44px;background:none;border:0;color:var(--mut);font-size:15px;cursor:pointer}
.rdst{display:flex;gap:3px;margin:9px 0 5px}.rdst i{flex:1;height:6px;background:var(--s3)}.rdst i.f{background:var(--gold)}.rdlv{font:700 13px/1 'BC','Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--gold2)}
.rdft{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px;background:var(--s2);border-top:1px solid var(--line)}.rdft small,.rdft b{display:block}.rdft>div{min-width:0}.rdok{flex:none;font:800 italic 15px/1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase}
html.lk-hy .mini.rdb{flex:none;background:var(--gold);color:var(--ink);padding:12px 14px;font-size:15px}
.t-feuds .fbd>summary{pointer-events:none}.t-feuds .fbd>summary .chev,.t-feuds .fbd>summary:after{display:none!important}.card.rdset b,.card.rdset small{display:block}.rdop{display:block;width:100%;background:none;border:1.5px dashed #55555e;color:var(--mut);padding:17px 8px;margin:0 0 12px;font:800 italic 16px/1.1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.05em;cursor:pointer}
.rdow{display:flex;align-items:center;gap:10px;padding:11px 0;border-top:1px solid var(--line)}.rdow.bad{box-shadow:inset 3px 0 0 var(--bad);padding-left:10px}.rdt{flex:1;min-width:0}.rdt b,.rdt span,.rdt small{display:block}.rdf{display:flex;flex:none;cursor:pointer}.rdw{flex:none;max-width:42%;text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:6px;font-size:13px}.rdow .mini{flex:none}
.rdfar{margin-top:14px;padding-bottom:8px;font:800 italic 14px/1 'BC','Barlow Condensed',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
.rdsh{display:flex;gap:12px;align-items:center;margin:10px 0 14px}.rdsh .rdnm{font-size:23px}
.choice.rdo{display:flex;justify-content:space-between;align-items:center;gap:10px}.choice.rdo b,.choice.rdo small{display:block}.choice.rdo.on{border-color:var(--gold);box-shadow:inset 4px 0 0 var(--gold)}.choice.rdo:disabled{opacity:.5}.choice.rdo i{flex:none;font:700 13px/1 'BC','Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--gold2)}
.rdin{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px}.rdin .chips{margin:0}.rdin>.muted{flex:none}
nav.tabs .rdn{position:absolute;top:2px;left:calc(50% + 8px);min-width:17px;height:17px;padding:0 4px;background:var(--red);color:#fff;font:800 12px/17px 'BC','Barlow Condensed',sans-serif;text-align:center;z-index:3}
.rdtags{display:flex;gap:5px;flex-wrap:wrap}.chips.rdpp{padding:0;margin:0 0 12px}#modal .rdl+.chips,#modal .chips.rdty{flex-wrap:wrap;padding:0;margin:0}.rdstk{display:flex;flex-direction:column;gap:6px}.rdwrap{flex-wrap:wrap;width:130px}
.rdno{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;width:84px;height:116px;border:1.5px dashed #55555e;border-radius:6px;background:none;color:var(--mut);font:800 26px/1 'BC','Barlow Condensed',sans-serif;cursor:pointer}.rdno small{font-size:14px;margin-top:4px}
.rdway{padding:0 14px 13px}.rdway>.row b{font:800 italic 16px/1.1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.03em}.rdlk{background:none;border:0;color:var(--gold2);font:inherit;font-size:14px;padding:10px 0 10px 16px;cursor:pointer}
.rdtl{display:flex;gap:4px;margin-top:4px}.rdtl>span{flex:1;min-width:0;padding:8px;background:var(--s2);border-top:3px solid var(--s3);font-size:13px;line-height:1.2;font-weight:700}.rdtl small{display:block;color:var(--mut);font-weight:500;font-size:12px;margin-bottom:3px}.rdtl .was{opacity:.45}.rdtl .now{border-top-color:var(--gold)}
.choice.rdw2{display:block}.choice.rdw2.on{border-color:var(--gold);box-shadow:inset 4px 0 0 var(--gold)}.rdwh2{display:flex;justify-content:space-between;gap:8px}.rdwh2 i{font:700 13px/1.4 'BC','Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--gold2)}.rdw2>small{display:block;margin:2px 0 8px}.rdw2 .rdtl>span{background:var(--s3);border-top-color:#55555e}
.rdnx{display:block;position:relative;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line);color:var(--text);font:inherit;font-size:14px;line-height:1.35;padding:13px 60px 13px 14px;cursor:pointer}.rdnx small{display:block}.rdnx>i{position:absolute;right:14px;top:13px;font-style:normal;color:var(--gold2)}.rdq{white-space:pre-line;overflow-wrap:anywhere}
.rded{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:14px 0 4px}.rdvs{font:900 italic 18px/1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;color:var(--mut)}
.rdl{margin:16px 0 7px;font:800 italic 14px/1 'BC','Barlow Condensed',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--gold)}.rdsel,.rdta{width:100%;box-sizing:border-box;background:var(--s2);color:var(--text);border:1px solid var(--line);border-radius:0;padding:12px;font:inherit;font-size:16px}.rdta{resize:vertical}.rdsd{display:block;margin-top:6px}
.rdni{display:block;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--line);color:var(--mut);font:inherit;font-size:14px;padding:11px 2px;cursor:pointer}
.rdvl>div{display:flex;gap:10px;padding:8px 10px;border-left:3px solid var(--s3);background:var(--s2);margin-top:3px;font-size:14px;line-height:1.3;font-weight:700}.rdvl small{flex:none;width:92px;color:var(--mut);font-weight:500;font-size:13px}.rdvl span{min-width:0;overflow-wrap:anywhere}.rdvl em{display:block;font-style:normal;font-weight:400;color:var(--mut)}.rdvl .was{opacity:.45}.rdvl .now{border-left-color:var(--gold)}
.rdbl{margin-top:16px}.rdbw{border-left:3px solid var(--s3);background:var(--s2);margin-bottom:5px}.rdbw.on{border-left-color:var(--gold)}.rdbw.was{opacity:.45}.rdbh{display:block;width:100%;text-align:left;background:none;border:0;color:var(--text);font:inherit;padding:11px 12px;cursor:pointer}.rdbh small,.rdbh b,.rdbh span{display:block}.rdbh small{color:var(--mut)}.rdbe{padding:0 12px 14px}.rdbe .rdta{background:var(--s3)}.rdbe .chip:not(.on){background:var(--s3)}
.rdpk{display:flex;align-items:center;gap:6px}.rdpk>:first-child{flex:1;min-width:0}.rdpk .mini{background:var(--s3)}
@media(max-width:359px){.rdtop{flex-direction:column;align-items:stretch}}
@media(min-width:1100px){.rdgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 14px;align-items:start}body:not(.tv) nav.tabs .rdn{left:auto;right:2px;top:8px}}
`;document.head.appendChild(st);
})();
