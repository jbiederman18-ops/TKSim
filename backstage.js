/* Tony Khan Simulator — backstage confrontations and locker room whispers (v228).
   • Backstage confrontation: real backstage heat (S.beef, not the storyline kind) used to tick quietly until it blew up
     mid-match. Now, when two people on your roster really can't stand each other, it can boil over between shows as a
     front-office decision (it uses the CRISES system, so it shows in Needs your attention and must be settled before the
     show): separate them (real heat cools; a 4-week truce you break by booking them together), let it simmer (real heat
     grows, but so does the storyline), or book them against each other this week (a promised match where the bad blood
     is guaranteed to come out, and they get to settle it in the ring).
   • Locker room whisper: now and then someone booked on your card pitches a specific spot for their match — a dive off
     the cage, a new submission, a buddy distracting the referee — chosen from their style, the stipulation and their
     alignment. It shows on their match on the Book screen. Approve it and they go for it
     that night (big payoff, real risk); the reveal shows whether it landed. Pass and they're a little let down. At most one a week.
   Loaded after morale.js (which also wraps crisisGen). */
'use strict';
(function(){
const CF_MIN=25,CF_P=.4,CF_GAP=8,TRUCE_WKS=4;
const WS_P=.14;
const last=n=>String(n||'').split(' ').slice(-1)[0];
const morx=(w,d,why)=>{if(!w||!d)return;if(typeof mlog==='function')mlog(w,d,why);else w.mor=clamp(w.mor+d,0,100)};

/* ===================== BACKSTAGE CONFRONTATIONS ===================== */
function cfPair(r){const l=[];for(let i=0;i<r.length;i++)for(let j=i+1;j<r.length;j++){const a=r[i],b=r[j];if(a.own!==b.own)continue;const bf=beefOf(a.id,b.id);if(bf<CF_MIN)continue;const k=key(a.id,b.id);if(S.cfLast&&S.cfLast[k]!=null&&AW()-S.cfLast[k]<CF_GAP)continue;l.push([a,b,bf])}
 l.sort((x,y)=>y[2]-x[2]);return l.length?[l[0][0],l[0][1]]:null}
const CF={t:'Backstage confrontation',i:'😤',need:2,
 who:r=>cfPair(r),
 vars:['{A} and {B} had to be pulled apart in catering after a shouting match. Plates went flying.',
  'Agents separated {A} and {B} in the hallway after {A} accused {B} of working stiff on purpose.',
  'A production assistant walked in on {A} and {B} nose to nose in the locker room. Nobody will say what started it.',
  '{A} and {B} got into it in the parking lot. Security stepped in before anybody got hurt.',
  'The whole locker room heard {A} and {B} screaming at each other behind the curtain after the last show.',
  '{B} posted a video mocking {A}, and {A} confronted them about it in front of everyone at the arena.',
  '{A} threw {B}\'s bag out of the locker room. {B} threw it back — through the door.',
  'Two veterans had to step between {A} and {B} at the hotel bar last night. It almost got physical.'],
 text:'{VAR} This isn\'t a storyline — they really can\'t stand each other.',
 ch:[{t:'Separate them — keep them apart for a month',d:'The real heat cools down. Book them together in the next 4 weeks and the truce breaks.',fx:c=>{const k=key(c.A.id,c.B.id);addBeef(c.A.id,c.B.id,-25);S.truce=S.truce||{};S.truce[k]=AW()+TRUCE_WKS;S.cfLast=S.cfLast||{};S.cfLast[k]=AW();morx(c.A,-2,'Kept apart from a rival backstage');morx(c.B,-2,'Kept apart from a rival backstage');
   return `Agents keep ${c.A.name} and ${c.B.name} on opposite sides of the building. Things cool off — as long as you keep them apart for ${TRUCE_WKS} weeks.`}},
  {t:'Let it simmer',d:'The real heat grows, but so does the storyline. Put them in a ring later and it could be electric — or ugly.',fx:c=>{const k=key(c.A.id,c.B.id);addBeef(c.A.id,c.B.id,10);bumpHeat(c.A.id,c.B.id,15,[],'a backstage confrontation');S.cfLast=S.cfLast||{};S.cfLast[k]=AW();
   return `Word gets around. The fans can feel it too — the storyline heat between ${c.A.name} and ${c.B.name} jumps (+15), and so does the real thing.`}},
  {t:'Book them against each other this week',d:'Settle it in the ring tonight. A promised match — and expect the bad blood to come out when they meet.',fx:c=>{const k=key(c.A.id,c.B.id);const pr={kind:'callout',a:c.A.id,b:c.B.id,week:S.week};if(PPVS[S.week])pr.ppv=PPVS[S.week];addPromise(pr);S.settle=S.settle||{};S.settle[k]=AW();bumpHeat(c.A.id,c.B.id,10,[],'a backstage confrontation');S.cfLast=S.cfLast||{};S.cfLast[k]=AW();
   return `${c.A.name} vs ${c.B.name} is promised for this week's show. When they meet, it's going to get real.`}}]};
if(typeof CRISES!=='undefined')CRISES.confront=CF;
/* real heat on your roster gets a good chance to surface as a confrontation before any other event */
hookStep('crisisGen','backstage.js',{around(_cg,...args){try{if(!S.crisis&&S.week>=2&&S.phase==='season'){const pr=cfPair(ownList('p').filter(w=>!w.inj));if(pr&&Math.random()<CF_P){S.crisis={k:'confront',a:pr[0].id,b:pr[1].id,w:S.week,tal:RI(0,99)};S.crisisLog=['confront',...(S.crisisLog||[]).filter(x=>x!=='confront')].slice(0,12);return}}}catch(e){console.warn(e)}return _cg.apply(this,args)}});
/* "settle it in the ring": in their match this week the real heat comes out, and they settle it */
function cfSettleEvent(m,brand){if(!S.settle||brand!=='p')return false;const ids=m.sides.flat();
 for(const k of Object.keys(S.settle)){if(S.settle[k]!==AW())continue;const [a,b]=k.split('|');if(!inMatch(m,a,b))continue;delete S.settle[k];const A=S.w[a],B=S.w[b];if(!A||!B||A.inj||B.inj||!ids.includes(a))return false;
  const ok=Math.random()<clamp(.85-beefOf(a,b)/200,.3,.8),ev=evNew(m),st=ok?.75:-1,[V,O]=A.mor<=B.mor?[A,B]:[B,A];ev.why=`${A.name} and ${B.name} settling it`;ev.stars+=st;ev.beef.push([a,b,ok?-25:15]);
  const up=ok&&m.sides.findIndex(s=>s.includes(a))!==m.sides.findIndex(s=>s.includes(b));if(up)ev.heat.push([a,b,15]);
  if(!ok)ev.inj.push([O.id,Math.random()<injGate(O)?injSev(O):0,1]);
  ev.notes.push('⚡ '+(ok?evLine(`${A.name} and ${B.name} settled it in the ring`,st,up&&'feud heat up','tension eased'):evLine(`${A.name} and ${B.name}'s fight got out of hand`,st,'tension up')));return true}
 return false}
/* the truce: booking them together before it ends breaks it */
function truceCheck(notes){if(!S.truce)return;const now=AW();
 (S.card.p||[]).forEach(sl=>{if(!sl.d)return;const ids=sl.k==='match'&&sl.d.sides?sl.d.sides.flat():sl.k==='promo'?[sl.d.a,sl.d.b].filter(Boolean):[];
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const k=key(ids[i],ids[j]);if(S.truce[k]!=null&&now<=S.truce[k]){delete S.truce[k];const A=S.w[ids[i]],B=S.w[ids[j]];if(!A||!B)continue;addBeef(A.id,B.id,20);morx(A,-4,'You broke the truce');morx(B,-4,'You broke the truce');
   const n=`💢 Truce broken: you put ${A.name} and ${B.name} together before they'd cooled off. The real heat is back, worse than before.`;notes.push(n);news(n)}}});
 Object.keys(S.truce).forEach(k=>{if(S.truce[k]<now)delete S.truce[k]})}
function truceOf(a,b){return S.truce&&S.truce[key(a,b)]!=null&&AW()<=S.truce[key(a,b)]?S.truce[key(a,b)]:null}

/* ===================== LOCKER ROOM WHISPERS ===================== */
/* sty: styles that would pitch it · stip: stipulations or groups it needs · mt: match types · al: alignment
   title: only in a title match · star: they're a big star · under: they're well below their opponent · grp: stip group
   n: what the reveal calls it · s/d: the stat and difficulty of the spot · st/stNo: stars if it works / lost if it doesn't · inj: injury chance if it goes wrong
   p: popularity if it works · h: feud heat with the opponent if it works */
const WS_STAT={mic:'🎤 Mic',ring:'💪 In-ring',pop:'⭐ Popularity',luck:'🎲 Luck'};
const WS=[
 {k:'cagessp',n:'cage dive',sty:'fl',stip:'cage',q:`Let me go off the top of the cage. Trust me — they'll be talking about it for years.`,s:'ring',d:.15,st:1,stNo:.5,inj:.3,p:3},
 {k:'ladderdive',n:'ladder dive',sty:'fl',stip:'ladder',q:`Put the tallest ladder in the building next to the ring. I'm diving off it.`,s:'ring',d:.15,st:1,stNo:.5,inj:.3,p:3},
 {k:'tope',n:'big dive',sty:'fl',q:`Give me the big dive over the top rope. I've been saving it for the right moment.`,s:'ring',d:.1,st:.5,stNo:.25,inj:.15,p:2},
 {k:'divetrain',n:'dive train',sty:'fl',mt:'tag trios eight',q:`Let me start a dive train. Everybody, one after another. The crowd will lose it.`,s:'ring',d:.1,st:.5,stNo:.25,inj:.1,p:2},
 {k:'shooting',n:'new move',sty:'fl',star:1,q:`I want to pull out a move I've never done on TV. Off the top rope. I'm ready.`,s:'ring',d:.15,st:.75,stNo:.5,inj:.2,p:3},
 {k:'taunt',n:'full routine',sty:'sh',q:`Let me do my full routine before the finish. The whole thing. They'll go nuts.`,s:'pop',d:.1,st:.5,stNo:.25,inj:0,p:3},
 {k:'crowdbrawl',n:'crowd brawl',sty:'sh br',stip:'falls stampede street nodq lights',q:`Let me take the fight into the crowd. Up the stairs, past the concessions. I've got it all planned.`,s:'pop',d:.1,st:.5,stNo:.25,inj:.1,p:2,h:6},
 {k:'steal',n:'stolen taunt',sty:'sh',q:`I want to steal my opponent's taunt in the middle of the match — and do it better than they do.`,s:'pop',d:.05,st:.25,stNo:.25,inj:0,p:2,h:8},
 {k:'weapon',n:'weapon',sty:'br',grp:'hard',q:`Let me bring my own weapon. Something special. You'll see.`,s:'ring',d:.1,st:.5,stNo:.25,inj:.1,h:8,p:1},
 {k:'table',n:'announce table spot',sty:'br pw',q:`Let me take them through the announce table. One spot. Worth it.`,s:'ring',d:.15,st:.75,stNo:.5,inj:.2,h:8,p:2},
 {k:'slugfest',n:'slugfest',sty:'br',q:`Let me and them just stand in the middle and trade punches. No moves. The crowd will go wild.`,s:'ring',d:.1,st:.5,stNo:.25,inj:.1,h:6,p:2},
 {k:'deadlift',n:'deadlift powerbomb',sty:'pw',q:`I can deadlift them off the mat into a powerbomb. Let me show everybody what I can do.`,s:'ring',d:.15,st:.75,stNo:.5,inj:.15,p:3},
 {k:'stacked',n:'stacked tables spot',sty:'pw',stip:'tables',q:`Let me powerbomb them through two tables. Stacked.`,s:'ring',d:.15,st:1,stNo:.5,inj:.25,p:2,h:6},
 {k:'doubleslam',n:'double slam',sty:'pw',mt:'triple four tag trios eight',q:`Let me carry two of them at once. A double slam. Nobody's ever seen me do it.`,s:'ring',d:.15,st:.75,stNo:.5,inj:.15,p:3},
 {k:'chain',n:'mat wrestling',sty:'te',q:`Give me five minutes of mat wrestling to open. No flash. Trust me, they'll respect it.`,s:'ring',d:.1,st:.5,stNo:.25,inj:0,p:1},
 {k:'newsub',n:'new submission',sty:'te',stip:'sub iquit',q:`I've got a new submission. Never done it on TV. Let me debut it.`,s:'ring',d:.15,st:.75,stNo:.25,inj:0,p:3},
 {k:'counter',n:'finisher counter',sty:'te',q:`Let me counter their finisher straight into my submission. I've timed it a hundred times.`,s:'ring',d:.15,st:.75,stNo:.5,inj:0,p:2,h:6},
 {k:'distract',n:'distraction',al:'h',q:`Have one of my buddies distract the referee. I'll handle the rest.`,s:'luck',d:.05,st:.25,stNo:.25,inj:0,h:10,p:1},
 {k:'fakeinj',n:'fake injury',al:'h',q:`I want to fake an injury, get them to drop their guard, then strike.`,s:'luck',d:.1,st:.5,stNo:.5,inj:0,h:12,p:1},
 {k:'beltshot',n:'belt shot',al:'h',title:1,q:`When the ref goes down, let me use the title belt. You know the move.`,s:'luck',d:.1,st:.5,stNo:.25,inj:0,h:12,p:1},
 {k:'kickone',n:'kickout at one',star:1,q:`Let me kick out at ONE on their finisher. The crowd will explode.`,s:'pop',d:.1,st:.5,stNo:.5,inj:0,h:6,p:2},
 {k:'flurry',n:'flurry',under:1,q:`Give me one real flurry on them. Just once. Let me show everybody what I can do.`,s:'ring',d:.1,st:.5,stNo:.25,inj:0,p:4}];
function wsFits(sp,W,m,opp){const sk=stipKey(m),sg=(STIPS[sk]||STIPS.std).g;
 if(sp.sty&&!sp.sty.split(' ').includes(W.st))return false;if(sp.stip&&!sp.stip.split(' ').includes(sk))return false;if(sp.grp&&sg!==sp.grp)return false;
 if(sp.mt&&!sp.mt.split(' ').includes(m.type))return false;if(sp.al&&sp.al!==W.al)return false;if(sp.title&&!m.title)return false;
 if(typeof finFits==='function'&&!finFits(sp,m))return false;if(sp.star&&W.pop<70)return false;if(sp.under&&!(opp&&W.pop<55&&opp.pop>=W.pop+15))return false;return true}
function wsOpp(m,W){const si=m.sides.findIndex(s=>s.includes(W.id));const o=m.sides.filter((s,i)=>i!==si).flat().map(id=>S.w[id]).filter(Boolean);return o.sort((a,b)=>b.pop-a.pop)[0]||null}
function wsMatchOk(m){return m&&m.sides&&m.type!=='squash'&&!(typeof isSp==='function'&&isSp(m))&&validMatch(m)&&!(typeof ocPending==='function'&&ocPending(m))}
function wsCur(){const x=S&&S.wsr;return x&&x.w===AW()?x:null}
function wsMatch(){const x=wsCur();if(!x||!x.ws)return null;const sl=(S.card.p||[]).find(sl=>sl.k==='match'&&sl.d&&wsMatchOk(sl.d)&&sl.d.sides.flat().includes(x.ws.id));if(!sl)return null;const W=S.w[x.ws.id],sp=WS.find(s=>s.k===x.ws.k);if(!W||!sp||W.inj||!wsFits(sp,W,sl.d,wsOpp(sl.d,W)))return null;return {m:sl.d,W,sp,ws:x.ws}}
function wsRoll(m){if(!S||S.phase!=='season'||!m||!wsMatchOk(m)||(typeof mpLockedQuiet==='function'&&mpLockedQuiet()))return;
 if(!(S.card.p||[]).some(sl=>sl.d===m))return;
 if(!S.wsr||S.wsr.w!==AW())S.wsr={w:AW(),seen:[]};const x=S.wsr;if(x.ws)return;
 const sig=m.sides.flat().slice().sort().join(',');if(x.seen.includes(sig))return;x.seen.push(sig);if(x.seen.length>12)x.seen=x.seen.slice(-12);
 if(Math.random()>=WS_P)return;
 const ws=m.sides.flat().map(id=>S.w[id]).filter(w=>w&&w.own==='p'&&!w.inj&&w.mor>=35);const opts=[];
 ws.forEach(W=>{const o=wsOpp(m,W);WS.forEach(sp=>{if(wsFits(sp,W,m,o))opts.push([W,sp])})});
 if(!opts.length)return;const [W,sp]=wpick(opts,o=>(o[1].sty||o[1].stip||o[1].grp?2:1)*(o[1].stip||o[1].title||o[1].under?2:1));
 x.ws={id:W.id,k:sp.k,ok:null};try{save()}catch(e){}}
function wsRisk(sp){return sp.inj>=.25?'a real injury risk if it goes wrong':sp.inj>0?'some injury risk if it goes wrong':sp.stNo>=.5?'it hurts the match if it goes wrong':'a small cost if it goes wrong'}
function wsOpen(){const c=wsMatch();if(!c)return;const {m,W,sp,ws}=c;const al=W.al==='h'?'heel':'face';
 openModal(`<div class="h mhd">Locker room whisper</div><div class="gorp">${face(W)}<div><b class="${al}">${esc(W.name)}</b> <span class="muted tiny">· ${W.al==='h'?'😈 Heel':'😇 Face'} · ${fgWord(W)} · POP ${Math.round(W.pop)}</span><p class="scene" style="margin:6px 0 0">"${esc(sp.q)}"</p></div></div>
 <div class="muted tiny center" style="margin:4px 0 10px">For ${esc(vsLine(m))}</div>
 <button class="choice" onclick="wsAnswer(1)"><span class="key"><span>✓</span></span><div>Go for it</div><div class="muted tiny">They go for it tonight, and you find out how it went in the reveal · ${WS_STAT[sp.s]} · big payoff, ${esc(wsRisk(sp))}</div></button>
 <button class="choice" onclick="wsAnswer(0)"><span class="key"><span>✕</span></span><div>Stick to the layout</div><div class="muted tiny">${esc(W.name)} is a little let down (morale −3)</div></button>
 ${ws.ok!=null?`<div class="note tiny center">You ${ws.ok?'approved':'passed on'} this one.</div>`:''}<button class="btn ghost" onclick="closeModal()">Decide later</button>`)}
function wsAnswer(y){if(typeof mpLocked==='function'&&mpLocked())return;const c=wsMatch();if(!c)return closeModal();const was=c.ws.ok;c.ws.ok=y?1:0;
 if(was==null)morx(c.W,y?2:-3,y?'You went with their idea for a spot':'You passed on their idea for a spot');
 save();closeModal();render();toast(y?`💬 ${c.W.name}'s idea is on for tonight.`:`💬 ${c.W.name} will stick to the layout.`)}
function wsTag(m){const x=wsCur();if(!x||!x.ws)return '';const c=wsMatch();if(!c||c.m!==m||c.ws.ok===0)return '';
 return c.ws.ok?`<span class="tg good" onclick="event.stopPropagation();wsOpen()">💬 ${esc(last(c.W.name))}'s idea is on</span>`:`<span class="tg wsp" onclick="event.stopPropagation();wsOpen()">💬 ${esc(last(c.W.name))} has an idea</span>`}
/* at the bell: an approved spot, and how it went */
function wsSpot(m,brand){if(brand!=='p')return false;const c=wsMatch();if(!c||c.m!==m||c.ws.ok!==1)return false;
 const W=c.W,sp=c.sp,O=wsOpp(m,W),ev=evNew(m),ok=Math.random()<chance(sp,{A:W}),st=ok?sp.st:-sp.stNo,up=ok&&sp.h&&O;ev.why=`${W.name}'s big spot`;ev.stars+=st;
 if(ok){if(sp.p)ev.pop.push([W.id,sp.p]);ev.mor.push([W.id,4]);if(up)ev.heat.push([W.id,O.id,sp.h])}else if(sp.inj&&Math.random()<sp.inj)ev.inj.push([W.id,injSev(W),1]);
 ev.notes.push('⚡ '+evLine(`${W.name}'s ${sp.n} ${ok?'worked':'went wrong'}`,st,ok&&(sp.p?'popularity and morale up':'morale up'),up&&'feud heat up'));return true}

/* ===================== hooks ===================== */
hookStep('matchEvent','backstage.js',{around(prev,m,brand){if(cfSettleEvent(m,brand)||wsSpot(m,brand))return;return prev.call(this,m,brand)}});


hookStep('slotTags','backstage.js',{around(_st,...args){let [m,ppv]=args;try{wsRoll(m)}catch(e){console.warn(e)}let h=_st(m,ppv);let add='';try{add=wsTag(m);
  const ids=m.sides.flat().filter(Boolean);const tr=[];for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const u=truceOf(ids[i],ids[j]);if(u!=null)tr.push(`${last(S.w[ids[i]].name)} & ${last(S.w[ids[j]].name)}`)}
  if(tr.length)add+=`<span class="tg bad">🤝 Truce: ${esc(tr.join(', '))} — booking them breaks it</span>`}catch(e){console.warn(e)}
 if(!add)return h;return h?h.replace(/<\/div>$/,add+'</div>'):`<div class="tags">${add}</div>`}});
hookStep('endWeek','backstage: truces',{before(ctx,notes){try{truceCheck(notes||[])}catch(e){console.warn(e)}}});

(function(){const c=document.createElement('style');c.textContent=`html .tg.wsp,html.lk-hy .tg.wsp{background:#e8c35a!important;color:#1b1406!important;cursor:pointer}.tg.good[onclick]{cursor:pointer}`;document.head.appendChild(c)})();
Object.assign(window,{wsOpen,wsAnswer,wsMatch,cfPair,truceOf,WS_SPOTS:WS});
})();
