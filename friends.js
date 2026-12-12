/* Tony Khan Simulator — backstage friend groups (v361).
   After the draft, every human GM's roster is quietly split into friend groups (FG_SIZE people at most). Each group is
   built around one of the roster's top stars, the rest join where they fit (teammates and stablemates likelier), and a
   few people keep to themselves. Nobody is told who is in which group.
   Friends feel what happens to each other. When something big happens to a wrestler — a promise or contract term kept
   or broken, a pitch trial that worked or failed, a big win or loss (a title match, the main event or a PPV) — each friend
   on the same roster gets FG_SHARE of that morale swing, logged in their Mood as "Happy for X" / "Upset about how X was
   treated". Everyday changes (TV time, sitting at home) stay personal.
   You find out who's friends with whom over time: a share big enough to show in someone's Mood reveals that pair, and
   now and then a top star (pop FG_STAR+) comes to the office about a friend — angry about a broken promise, or thankful
   for a kept one or a title win. At most one of those a week. Known friends show on the profile as Backstage friends.
   v363: reveals come slower and stay fair. Until a pair is known, the Mood line still says why ("Happy for a friend" /
   "Upset about how a friend was treated"), so morale never moves for no reason; each shared moment has an FG_REVEAL_P
   chance of naming them (certain by the FG_REVEAL_N-th, or when a star comes to the office), with a This week news line.
   Friends also drift apart: now and then someone falls out with their group (likelier when two of them have real backstage
   heat; at most one a week per roster, then none for FG_GAP weeks), spends FG_ALONE weeks on their own, then finds a different group. Known pairs that split are announced.
   Groups are dealt fresh each game (S.seed). New arrivals (free agents, call-ups, trades) find a group a while later, or
   stay loners. The offline rival's locker room keeps its simpler morale. Loaded after morale.js, before inbox.js. */
'use strict';
let FG_SHARE=.35;const FG_MIN=3,FG_SIZE=5,FG_LONER=.12,FG_STAR=75,FG_VIS=2,FG_PER=4.5;
const fgHum=b=>!!b&&(typeof MOR_HUM!=='function'||MOR_HUM(b));
const fgPair=(a,b)=>a<b?a+'|'+b:b+'|'+a;
let FG_REVEAL_P=.3,FG_REVEAL_N=3,FG_REVEAL_M=0,FG_SPLIT=.009,FG_SPLIT_HEAT=.15;const FG_ALONE=[5,9];
/* a roster loses at most one friendship a week, and none for FG_GAP weeks after one ends (S.fgl[brand] = that week) */
const FG_GAP=8;
/* v369: a visit waits outside the office up to FG_WAIT weeks. A split that never gets its
   visit (it waited too long, or another split came first) still makes the news, so a known friendship never ends silently. */
const FG_WAIT=4;
function fgDriftNews(b){const v=S.fgd&&S.fgd[b];if(!v)return;const A=S.w[v.a],Y=S.w[v.y];if(A&&Y&&b==='p'&&A.own==='p')fgNews(`💔 ${A.name} and ${Y.name} aren't friends anymore.`);fgdNext(b)}
/* v371: splits queue up (one visit a week each) instead of replacing each other */
function fgdNext(b){const q=S.fgdq&&S.fgdq[b];const n=q&&q.shift();if(n){n.w=AW();S.fgd[b]=n}else if(S.fgd)delete S.fgd[b]}
/* league news is shared by every GM, so friendships go to the private feed there */
function fgNews(t){if(typeof ON==='function'&&ON()){S.pitchNews=(S.pitchNews||[]).concat([{w:AW(),t}]).slice(-12)}else news(t)}
const fgIsKnown=(a,b)=>!!(S.fgk&&S.fgk[fgPair(a,b)]);
function fgReveal(A,F,why){if(fgIsKnown(A.id,F.id))return;S.fgk=S.fgk||{};S.fgk[fgPair(A.id,F.id)]=1;
 if(A.own==='p'&&why!=='quiet')fgNews(`🤝 Word backstage: ${A.name} and ${F.name} are close${why?' — '+why:''}.`)}
/* S.fg[id] = group id · S.fgm[brand] = ids placed on that roster (keyed by brand, so league seats remap) · S.fgk = known pairs
   · S.fgv[brand] = the friend waiting at that GM's office */
function fgOn(id,b){return !!(S.fgm&&S.fgm[b]&&S.fgm[b].includes(id))}
function fgFriends(w){if(!w||!w.own||!S.fg||!S.fg[w.id]||!fgOn(w.id,w.own))return [];const g=S.fg[w.id];
 return ownList(w.own).filter(o=>o!==w&&S.fg[o.id]===g&&fgOn(o.id,w.own))}
function fgKnown(w){return fgFriends(w).filter(o=>S.fgk&&S.fgk[fgPair(w.id,o.id)])}
function fgRnd(b){const s=(S.seed||1)+'|fg|'+b+'|'+AW()+'|'+(S.fgN||0);return typeof seeded==='function'?seeded(s):Math.random}
function fgFit(w,members){let v=1;members.forEach(o=>{if(S.teams&&S.teams.some(t=>t.m.includes(w.id)&&t.m.includes(o.id)))v+=3;if(o.al===w.al)v+=.3});return v}
function fgPlace(b,list,first){const R=fgRnd(b);S.fg=S.fg||{};S.fgm=S.fgm||{};S.fgN=S.fgN||0;
 const mine=S.fgm[b]=(S.fgm[b]||[]).filter(id=>S.w[id]&&S.w[id].own===b);
 const groups={};mine.forEach(id=>{const g=S.fg[id];if(g)(groups[g]=groups[g]||[]).push(S.w[id])});
 let todo=list.slice();
 if(first){/* the top stars anchor the groups, so every group reaches the top of the card */
  const n=Math.max(2,Math.round((mine.length+todo.length)/FG_PER));todo.sort((a,b)=>b.pop-a.pop);
  todo.splice(0,n).forEach(w=>{const g='g'+(++S.fgN);S.fg[w.id]=g;groups[g]=[w];mine.push(w.id)});
  todo=todo.map(w=>[R(),w]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])}
 todo.forEach(w=>{/* friend groups are 'g' ids; loners get an 'l' id of their own that nobody else joins */
  const open=Object.entries(groups).filter(([k,m])=>k[0]==='g'&&m.length<FG_SIZE);
  let g=null;if(R()>=(first?FG_LONER:.35)&&open.length){const ws=open.map(([k,m])=>fgFit(w,m));let t=R()*ws.reduce((a,x)=>a+x,0);for(let i=0;i<open.length;i++){t-=ws[i];if(t<=0){g=open[i][0];break}}if(!g)g=open[open.length-1][0]}
  if(!g)g='l'+(++S.fgN);S.fg[w.id]=g;(groups[g]=groups[g]||[]).push(w);mine.push(w.id)});
 Object.keys(S.fgm).forEach(k=>{if(k!==b)S.fgm[k]=S.fgm[k].filter(id=>!list.includes(S.w[id]))})}
/* deal the first groups for a roster, and place anyone who has arrived since (checked weekly and before any spread) */
function fgSync(b){if(!S||!S.w||!fgHum(b)||S.phase==='draft')return;S.fgm=S.fgm||{};
 const r=ownList(b);const placed=new Set(S.fgm[b]||[]);const fresh=r.filter(w=>!placed.has(w.id));if(!fresh.length)return;
 const first=!(S.fgm[b]||[]).some(id=>S.w[id]&&S.w[id].own===b);
 if(first){fgPlace(b,fresh,true);return}
 /* newcomers settle in after a few weeks on the roster */
 const wk=AW();S.fgw=S.fgw||{};const due=fresh.filter(w=>{if(S.fgw[w.id]==null)S.fgw[w.id]=wk;return wk-S.fgw[w.id]>=3});
 if(due.length){fgPlace(b,due,false);due.forEach(w=>delete S.fgw[w.id])}}
function fgSyncAll(){try{brands().forEach(fgSync)}catch(e){console.warn('friends',e)}}
/* the heart of it: a big swing for A reaches A's friends */
/* v466: what happened, in a line — the news this event wrote about A, minus its emoji and the numbers in brackets */
function fgWhyOf(A,lines){const l=(lines||[]).map(x=>x&&x.t||x).filter(t=>typeof t==='string'&&!/Word backstage/.test(t)&&t.includes(A.name));const t=l[l.length-1];if(!t)return null;
 return t.replace(/^[^\p{L}\p{N}"']+/u,'').replace(/\s*\([^)]*\)/g,'').replace(/\s+([.!])$/,'$1').trim()}
function fgSpread(A,d,kind,why){if(!A||!A.own||!fgHum(A.own)||Math.abs(d)<FG_MIN)return;fgSync(A.own);
 const b=A.own;fgFriends(A).forEach(F=>{const s=Math.round(d*FG_SHARE*10)/10;if(!s)return;
  /* known friends are named; unknown ones still show a reason, so nobody's mood moves without one */
  const kn=fgIsKnown(A.id,F.id),who=kn?A.name:'a friend';
  if(typeof mlog==='function')mlog(F,s,s>0?`Happy for ${who}`:`Upset about how ${who} was treated`);else F.mor=clamp(F.mor+s,0,100);
  if(Math.abs(s)>=1&&!kn&&(kind!=='match'||FG_REVEAL_M)){S.fgc=S.fgc||{};const k=fgPair(A.id,F.id);S.fgc[k]=(S.fgc[k]||0)+1;
   if(S.fgc[k]>=FG_REVEAL_N||Math.random()<FG_REVEAL_P)fgReveal(A,F,s>0?`${F.name.split(' ')[0]} is thrilled for them`:`${F.name.split(' ')[0]} took it personally`)}
    if(F.pop>=FG_STAR&&Math.abs(s)>=FG_VIS&&(kind==='promise'||kind==='title'&&s>0)&&!F.inj){S.fgv=S.fgv||{};const v=S.fgv[b];
   if(!v||v.w<AW()-1||Math.abs(s)>Math.abs(v.d)&&v.w===AW()){if(v&&S.w[v.a]&&S.w[v.f]&&(v.a!==A.id||v.f!==F.id))fgReveal(S.w[v.a],S.w[v.f],'');S.fgv[b]={f:F.id,a:A.id,d:s,k:kind,w:AW(),y:why||null}}}})}
window.fgSpread=fgSpread;window.fgFriends=fgFriends;window.fgKnown=fgKnown;window.fgSyncAll=fgSyncAll;
/* catch every big swing a function makes: snapshot morale, run it, spread whatever moved FG_MIN or more */
let FG_IN=0;
function fgSnap(){const s=new Map();brands().forEach(b=>{if(fgHum(b))ownList(b).forEach(w=>s.set(w.id,w.mor))});return s}
function fgWrap(name,kind,when){const f0=window[name];if(typeof f0!=='function')return;window[name]=function(){if(FG_IN)return f0.apply(this,arguments);
 let snap=null,k0=kind;try{if(!when||when.apply(this,arguments)){snap=fgSnap();if(typeof kind==='function')k0=kind.apply(this,arguments)}}catch(e){}if(!snap)return f0.apply(this,arguments);
 /* v466: whatever this call writes to the news (and to a notes array passed in) says what happened, for the friend at the door */
 const n0=new Set(S.news||[]),nt=Array.from(arguments).find(a=>Array.isArray(a)),nt0=nt?nt.length:0;FG_IN=1;let out;try{out=f0.apply(this,arguments)}finally{FG_IN=0}
 if(snap)try{const k=k0;const said=(S.news||[]).filter(x=>!n0.has(x)).concat(nt?nt.slice(nt0):[]);if(typeof out==='string')said.push(out);snap.forEach((m0,id)=>{const w=S.w[id];if(!w||w.mor==null)return;const why=fgWhyOf(w,said);
  /* v467: friends only feel what was done to their friend — a promise event reaches the friends of the wrestlers it names, not
     everyone whose mood it nudged on the way (the locker room's ripple stays with the locker room) */
  if(k==='promise'&&!why)return;fgSpread(w,w.mor-m0,k,why)})}catch(e){console.warn('friends',e)}
 return out}}
fgWrap('settlePromises',s=>'promise');
fgWrap('breach','promise');
fgWrap('kept','promise');
fgWrap('pitchTick','promise');
/* matches: only the big ones (a title match, the main event, a PPV) — a Tuesday win is theirs alone */
/* 'title' only for a new champion (a defense is just a big match) */
fgWrap('applyMatch',(m,res,ctx)=>{if(!m||!m.title||m.nc)return 'match';const T=S.titles[m.title];const win=m.sides&&m.sides[m.winner];return T&&win&&T.holders.length&&!win.every(id=>T.holders.includes(id))?'title':'match'}/* crowning a vacant belt (every new game opens with a flurry) counts as a big match */,(m,res,ctx)=>!!(m&&ctx&&!ctx.preview&&(m.title||ctx.ppv||ctx.pos==='me')));
if(typeof finishDraft==='function'){hookStep('finishDraft','friends.js',{after(ctx,out){if(S&&S.phase==='season')fgSyncAll();return out}})}
/* friends drift apart, and loners find a new crowd */
function fgChurn(b){if(!fgHum(b)||!S.fg||!S.fgm||!S.fgm[b])return;const wk=AW();const r=ownList(b).filter(w=>fgOn(w.id,b));S.fgf=S.fgf||{};if(S.fgx)Object.keys(S.fgx).forEach(k=>{const x=S.fgx[k];if(x&&x.old!==undefined&&x.back!==undefined){S.fgf[k]=x;delete S.fgx[k]}});
 const groups={};r.forEach(w=>{const g=S.fg[w.id];if(g&&g[0]==='g')(groups[g]=groups[g]||[]).push(w)});
 S.fgl=S.fgl||{};let quiet=S.fgl[b]!=null&&wk-S.fgl[b]<FG_GAP;
 Object.entries(groups).forEach(([g,m])=>{if(quiet||m.length<2)return;let hot=null;
  for(let i=0;i<m.length&&!hot;i++)for(let j=i+1;j<m.length;j++)if(typeof beefOf==='function'&&beefOf(m[i].id,m[j].id)>=(typeof BEEF_MIN!=='undefined'?BEEF_MIN:40)){hot=[m[i],m[j]];break}
  if(Math.random()>=(hot?FG_SPLIT_HEAT:FG_SPLIT))return;
  const top=m.slice().sort((a,c)=>c.pop-a.pop)[0];const pool=hot?hot.filter(w=>w!==top):m.filter(w=>w!==top);const L=pool.length?pick(pool):null;if(!L)return;quiet=true;S.fgl[b]=wk;
  const known=m.filter(o=>o!==L&&fgIsKnown(L.id,o.id));m.forEach(o=>{if(S.fgc)delete S.fgc[fgPair(L.id,o.id)]});
  S.fg[L.id]='l'+(++S.fgN);S.fgf[L.id]={old:g,back:wk+RI(FG_ALONE[0],FG_ALONE[1])};
  /* v364: they come and tell you themselves (inbox.js) — about the friend they were closest to, or the one they fell out with */
  const Y=hot?hot.find(w=>w!==L):(known.length?known:m.filter(o=>o!==L)).slice().sort((a,c)=>c.pop-a.pop)[0];
  if(Y){S.fgd=S.fgd||{};const nv={a:L.id,y:Y.id,known:fgIsKnown(L.id,Y.id)||known.includes(Y),hot:!!hot,w:wk};if(S.fgd[b]){S.fgdq=S.fgdq||{};S.fgdq[b]=(S.fgdq[b]||[]).concat([nv])}else S.fgd[b]=nv}
  known.forEach(o=>{delete S.fgk[fgPair(L.id,o.id)]})});
 /* after some time alone, they find a different group */
 r.forEach(w=>{const x=S.fgf[w.id];if(!x||wk<x.back)return;const open=Object.entries(groups).filter(([g,m])=>g!==x.old&&m.length<FG_SIZE&&!m.includes(w));
  delete S.fgf[w.id];if(!open.length)return;const ws=open.map(([g,m])=>fgFit(w,m));let t=Math.random()*ws.reduce((a,v)=>a+v,0);let g=open[open.length-1][0];
  for(let i=0;i<open.length;i++){t-=ws[i];if(t<=0){g=open[i][0];break}}S.fg[w.id]=g;groups[g].push(w)})}
hookStep('endWeek','friends: churn and visits',{before(){fgSyncAll();try{brands().forEach(fgChurn)}catch(e){console.warn('friends churn',e)}if(S.fgv)Object.keys(S.fgv).forEach(b=>{const v=S.fgv[b];if(v&&(v.w<AW()-FG_WAIT||!S.w[v.f]||S.w[v.f].own!==b)){if(S.w[v.a]&&S.w[v.f])fgReveal(S.w[v.a],S.w[v.f],'');delete S.fgv[b]}});if(S.fgd)Object.keys(S.fgd).forEach(b=>{const v=S.fgd[b];if(v&&(v.w<AW()-FG_WAIT||!S.w[v.a]||S.w[v.a].own!==b))fgDriftNews(b)})}});
/* the office visit (inbox.js shows it): a top star, about a friend */
function fgVisit(){const v=S.fgv&&S.fgv.p;if(!v)return null;const F=S.w[v.f],A=S.w[v.a];if(!F||!A||F.own!=='p')return null;return {v,F,A}}
function fgCost(F,A){return Math.max(15,Math.round((sal(F)+sal(A))*1.5))}
function fgAnswer(i){const x=fgVisit();if(!x)return '';const {v,F,A}=x;delete S.fgv.p;fgReveal(A,F,'quiet');let t;
 if(v.d<0){if(i===0){const c=fgCost(F,A);S.money.p-=c;mlog(F,Math.round(-v.d*.6*10)/10,`You made it right with ${A.name}`);mlog(A,3,'A bonus to smooth things over');t=`${F.name} nods. "Alright. That's how you fix it." ${A.name} gets ${money(c)} and a handshake.`}
  else{mlog(F,-1,'Brushed off about a friend');t=`${F.name} stares at you for a second too long, then leaves. That one's going to linger.`}}
 else{if(i===0){S.money.p-=15;mlog(F,2,'Dinner with the boss');mlog(A,2,'Dinner with the boss');t=`A long dinner, a few stories you can't repeat. ${F.name} and ${A.name} are buzzing.`}
  else t=`"Just wanted you to know." ${F.name} heads back to the locker room in a good mood.`}
 fgNews(`🤝 ${F.name} came to the office about ${A.name}.`);save();return t}
/* v364: someone who fell out with their group tells you about it */
function fgDrift(){const v=S.fgd&&S.fgd.p;if(!v)return null;const A=S.w[v.a],Y=S.w[v.y];if(!A||!Y||A.own!=='p')return null;return {v,A,Y}}
function fgDriftAnswer(){const x=fgDrift();if(!x)return '';const {v,A,Y}=x;fgdNext('p');let t;
 if(v.known){mlog(A,2,'You listened');t=`${A.name} shrugs. "Thanks. It is what it is." They seem a little lighter on the way out.`}
 else t=`${A.name} blinks. "Since forever. Doesn't matter now." And they're gone.`;
 fgNews(`💔 ${A.name} and ${Y.name} aren't friends anymore.`);save();return t}
window.fgDrift=fgDrift;window.fgDriftAnswer=fgDriftAnswer;
window.fgVisit=fgVisit;window.fgCost=fgCost;window.fgAnswer=fgAnswer;

