/* Tony Khan Simulator — suggested tag teams (v227).
   When you keep pairing the same wrestlers in tag or trios matches without making them a team, an unnamed pairing wins
   tag or trios gold, or two who aren't together share a Faction Rally (v1028), they come to your office door together and ask for a team name (v711): bestow one (you type it, with
   ideas to tap), bring one into the other's faction when there's room (v1029), or tell them you don't see it. Either answer moves their morale. Turned down, they don't ask again unless
   they win gold together.
   State: S.tsug = {c:{key:times teamed}, l:[{k,ids,why,at}], no:[keys dismissed]}.
   Loaded after the main script and attention.js; hooks in by wrapping globals. */
'use strict';
(function(){
const TS_N=3; /* the third match together brings up a suggestion */
const TS=()=>{S.tsug=S.tsug||{c:{},l:[],no:[]};S.tsug.c=S.tsug.c||{};S.tsug.l=S.tsug.l||[];S.tsug.no=S.tsug.no||[];return S.tsug};
/* v257: in a league each GM keeps their own suggestions (private, like their Performance Center). The phone that airs the week
   counts every brand's pairings, each into that GM's own list; it used to count only its own, and every GM shared one list */
const TSb=b=>{if(b==='p'||typeof ON!=='function'||!ON()||!S.priv)return TS();const P=S.priv[b]=S.priv[b]||{};const t=P.tsug=P.tsug||{};t.c=t.c||{};t.l=t.l||[];t.no=t.no||[];return t};
const ownerOf=sd=>{const o=S.w[sd[0]]&&S.w[sd[0]].own;return o&&sd.every(id=>S.w[id]&&S.w[id].own===o)?o:null};
const kOf=ids=>ids.slice().sort().join('|');
const mine=id=>S.w[id]&&S.w[id].own==='p';
const LN=w=>lastOf(w.name);
const names=ids=>{const n=ids.map(id=>S.w[id]?S.w[id].name:'?');return n.length>2?n.slice(0,-1).join(', ')+' and '+n[n.length-1]:n.join(' and ')};
/* already a set team (or a team that contains all of them) — nothing to suggest */
const named=ids=>(S.teams||[]).some(t=>t.type==='team'&&ids.every(id=>t.m.includes(id))&&t.m.length<=ids.length+1);

/* a rally's pair is together already in any team or faction, not only a tag team */
const settled=s=>named(s.ids)||(s.why==='rally'&&!!inTeam(s.ids[0],s.ids[1]));

/* ---------- a name to start from ---------- */
const ADJ={f:['Electric','Golden','Unbreakable','Hometown','Rising','Lucky','Midnight','Fearless','Brightside','Good Time'],
 h:['Hostile','Ruthless','Velvet','Crooked','Cold-Blooded','Privileged','Vicious','Dirty Money','Smug','Iron Fist'],
 x:['Odd Couple','Uneasy','Mismatched','Wildcard','Unlikely','Volatile']};
const NOUN={fl:['Flight Crew','Air Raid','Daredevils','Skyline'],te:['Technicians','Craft','Grappling Guild','Fundamentals'],
 br:['Bruisers','Wrecking Crew','Brawl Club','Scrappers'],pw:['Heavy Hitters','Giants','Demolition Squad','Big Rigs'],
 sh:['Showstoppers','Headliners','Spectacle','Main Attraction'],any:['Connection','Express','Alliance','Collective','Syndicate','Outfit']};
function nameIdeas(ids){const ws=ids.map(id=>S.w[id]).filter(Boolean);const r=seeded('tsug|'+kOf(ids));const pk=l=>l[Math.floor(r()*l.length)];
 const al=ws.every(w=>w.al==='f')?'f':ws.every(w=>w.al==='h')?'h':'x';const st=ws.every(w=>w.st===ws[0].st)?ws[0].st:null;
 const taken=new Set((S.teams||[]).map(t=>t.n.toLowerCase()));const out=[];const add=n=>{if(n&&!taken.has(n.toLowerCase())&&!out.includes(n))out.push(n)};
 for(let i=0;i<8&&out.length<3;i++)add(`The ${pk(ADJ[al])} ${pk(st?NOUN[st].concat(NOUN.any):NOUN.any)}`);
 add(ws.slice().sort((a,b)=>b.pop-a.pop).map(LN).join(' & '));return out}

/* ---------- what's waiting ---------- */
function live(){if(!S||!S.tsug)return [];const T=TS();
 T.l=T.l.filter(s=>s.ids.every(mine)&&!settled(s));return T.l}
window.tsList=live;
function suggest(ids,why,notes,t,b){const T=TSb(b||'p');const k=kOf(ids);
 if(named(ids))return;const ex=T.l.find(s=>s.k===k);
 if(ex){if(why==='gold'&&ex.why!=='gold'){ex.why='gold';ex.t=t;ex.at=AW();notes.push(`🤝 ${names(ids)} won the ${t} titles without a team name. They want a word in your office.`)}return}
 if(why!=='gold'&&T.no.includes(k))return;
 T.no=T.no.filter(x=>x!==k);T.l.push({k,ids:ids.slice(),why,t:t||null,at:AW()});
 notes.push(why==='gold'?`🤝 ${names(ids)} won the ${t} titles without a team name. They want a word in your office.`
  :why==='rally'?`🤝 ${names(ids)} rallied together and want to be a team. They want a word in your office.`
  :`🤝 ${names(ids)} have teamed up ${T.c[k]} times. Make it official? They want a word in your office.`)}

/* ---------- counting pairings after each match ---------- */
hookStep('applyMatch','teamsug.js',{around(_apply,...args){let [m,res,ctx,notes]=args;const out=_apply.apply(this,args);
 try{const per=MT[m.type]&&MT[m.type].per;if(m.nc!==true&&(per===2||per===3)&&!m.tour){
  m.sides.forEach((sd,si)=>{const b=sd.length>1&&ownerOf(sd);if(!b||(b!=='p'&&!(typeof ON==='function'&&ON()))||named(sd))return;const T=TSb(b);const k=kOf(sd);T.c[k]=(T.c[k]||0)+1;
   const t=m.title&&S.titles[m.title];
   if(t&&si===m.winner&&t.won===AW()&&t.holders.length===sd.length&&sd.every(id=>t.holders.includes(id)))suggest(sd,'gold',notes,t.n,b);
   else if(T.c[k]>=TS_N)suggest(sd,'pair',notes,null,b)})}}catch(e){console.warn(e)}
 return out}});

/* ---------- a Faction Rally with someone new ---------- */
/* Asked at the end of the card, still in that GM's seat: an arc's payoff or an office-door moment on the same promo may have
   made them a team by then. A pair an arc has in its story is left to the arc (some rallies there are anything but friendly). */
let RALLY=[];
/* would a rally with these two bring them to the office for a team name? (the Promo type tile says so) */
window.rallyTeam=(x,y)=>!!(x&&y&&x!==y&&S.w[x]&&S.w[y]&&!inTeam(x,y)&&!inArc(x,y)&&S.w[x].own&&S.w[x].own===S.w[y].own&&!TS().no.includes(kOf([x,y])));
function inArc(x,y){return (Array.isArray(S.arcs)?S.arcs:[]).some(a=>{if(a.done)return false;const l=[a.a,a.b,a.c].concat(a.opp||[]);(S.teams||[]).forEach(t=>{if(t.id===a.f||t.id===a.f2)l.push(...t.m)});return l.includes(x)&&l.includes(y)})}
hookStep('airPair','teamsug.js: rallies',{before(){RALLY=[]}});
hookStep('applyPromo','teamsug.js: rallies',{after(c,r,p,notes){try{if(!p||p.type!=='rally'||!p.res||!p.b||p.a===p.b||!S.w[p.a]||!S.w[p.b]||inTeam(p.a,p.b)||inArc(p.a,p.b))return;
 RALLY.push({ids:[p.a,p.b],notes})}catch(e){console.warn('rally team',e)}}});
hookStep('tourSweep','teamsug.js: rallies',{before(){const l=RALLY;RALLY=[];l.forEach(({ids,notes})=>{try{const b=ownerOf(ids);if(!b||(b!=='p'&&!(typeof ON==='function'&&ON()))||inTeam(ids[0],ids[1])||inArc(ids[0],ids[1]))return;
 suggest(ids,'rally',notes,null,b)}catch(e){console.warn('rally team',e)}})}});

/* ---------- at your office door ---------- */
/* the pair (or trio) comes in together and asks for a name. Bestow one (typed by you, with ideas to tap) and they walk
   out a team, happier; tell them you don't see it and they're let down, and they don't ask again unless they win gold. */
const TS_MOR=3;
/* the factions one of a pair could bring the other into: at least two of its members on your show, and a spot left */
function joinable(s){if(s.ids.length!==2)return [];const out=[];s.ids.forEach((id,i)=>{const o=s.ids[1-i];(S.teams||[]).forEach(t=>{if(t.type==='team'||!t.m.includes(id)||t.m.includes(o))return;
 const n=t.m.filter(mine).length;if(n>=2&&n<TE_MAX.faction)out.push({t,w:o})})});return out}
window.tsVisitHead=s=>joinable(s).length?'want to make it official':'want a team name';
const lead=s=>s.ids.slice().sort((a,b)=>(S.w[b]?S.w[b].pop:0)-(S.w[a]?S.w[a].pop:0))[0];
function why(s){const T=TS();return s.why==='gold'?`Won the ${s.t||'tag'} titles together`:s.why==='rally'?'Stood together in a Faction Rally':`Teamed up ${T.c[s.k]||TS_N} times`}
function tsLine(s){const tri=s.ids.length>2;
 if(s.why==='gold')return `We've got the gold to prove it. Clearly, we have developed unstoppable chemistry. Grant us our new team identity, oh great booker?`;
 if(s.why==='rally'&&joinable(s).length){const l=[...new Set(joinable(s).map(x=>x.t.n))];return `You put us out there side by side, and it felt right. Do we get our own name, oh great booker, or is there room in ${l.join(' or ')}?`}
 if(s.why==='rally')return `You put us out there side by side, and it felt right. Grant us our new team identity, oh great booker?`;
 return `Clearly, we have developed unstoppable chemistry. Grant us our new team identity, oh great booker?${tri?' All three of us agree. For once.':''}`}
function tsVisit(){const l=live();return l.find(s=>s.ids.every(id=>S.w[id]))||null}
window.tsVisit=tsVisit;
window.tsVisitLine=tsLine;
window.tsVisitLead=lead;
const btnNext=()=>{const left=typeof inboxList==='function'?inboxList().length:0;const on=typeof inboxCur==='function'&&inboxCur();
 return `<button class="btn" onclick="closeModal()">${on?(left?`Call in the next one (${left} waiting) ▸`:'Line\'s clear — back to work ▸'):'Back to work'}</button>`};
function openTsVisit(){const s=tsVisit();if(!s)return closeModal();const ideas=nameIdeas(s.ids),J=joinable(s);const pics=typeof picRow==='function'?picRow(...s.ids):'';
 const vo=typeof voiceH==='function'?voiceH(lead(s),tsLine(s)):`<p>${esc(tsLine(s))}</p>`;
 openModal(`<div class="h mhd mt">🤝 ${esc(names(s.ids))} ${tsVisitHead(s)}</div>${pics}<div class="scene brief ibx">${vo}<div class="brow"><span class="muted tiny">${esc(why(s))}. A named team gets a chemistry boost in tag and trios matches${J.length?'; so do faction mates, a smaller one':''}.</span></div></div>
 <div id="tsAsk"><button class="choice" onclick="tsBestowOpen()"><span class="key"><span>A</span></span><div>🏷️ Bestow them a team name</div><div class="muted tiny">They walk out a team (+${TS_MOR} morale each).</div></button>
 ${J.map((x,i)=>`<button class="choice" onclick="tsJoin('${x.t.id}','${x.w}')"><span class="key"><span>${'BCDEFGH'[i]||''}</span></span><div>🚪 Bring ${esc(S.w[x.w].name)} into ${esc(x.t.n)}</div><div class="muted tiny">With ${esc(names(x.t.m.filter(mine)))} (+${TS_MOR} morale each for these two).</div></button>`).join('')}
 <button class="choice" onclick="tsPass()"><span class="key"><span>${'BCDEFGH'[J.length]||''}</span></span><div>🤷 "idk, I don't really see it"</div><div class="muted tiny">They walk out let down (−${TS_MOR} morale each).</div></button></div>
 <div id="tsNm" hidden><label>Their team name</label><input id="tsName" maxlength="30" placeholder="${esc(ideas[0]||'e.g. The Elite Guard')}" autocomplete="off" onkeydown="if(event.key==='Enter')tsBestow()">
 ${ideas.length?`<div class="chips" style="margin-top:6px;flex-wrap:wrap"><span class="muted tiny" style="align-self:center;margin-right:4px">Ideas:</span>${ideas.map(n=>`<button type="button" class="chip" onclick="tsIdea(this)">${esc(n)}</button>`).join('')}</div>`:''}
 <button class="btn mt" onclick="tsBestow()">Make it official</button><button class="btn ghost" onclick="tsBestowBack()">Back</button></div>`)}
window.openTsVisit=openTsVisit;
window.tsBestowOpen=function(){const a=document.getElementById('tsAsk'),n=document.getElementById('tsNm');if(!a||!n)return;a.hidden=true;n.hidden=false;const i=document.getElementById('tsName');if(i)i.focus()};
window.tsBestowBack=function(){const a=document.getElementById('tsAsk'),n=document.getElementById('tsNm');if(!a||!n)return;a.hidden=false;n.hidden=true};
window.tsIdea=function(el){const i=document.getElementById('tsName');if(!i||!el)return;i.value=el.textContent;i.focus()};
function done(s,txt,ok,hd){try{save()}catch(e){}try{render()}catch(e){}const pics=typeof picRow==='function'?picRow(...s.ids):'';
 openModal(`<div class="h mhd">${esc(ok?hd||'A new team':names(s.ids))}</div>${pics}<div class="outcome ${ok?'ok':''}">${esc(txt)}</div>${btnNext()}`)}
window.tsBestow=function(){if(typeof mpLocked==='function'&&mpLocked())return;const s=tsVisit();if(!s)return closeModal();const i=document.getElementById('tsName');
 const n=String(i&&i.value||'').replace(/\s+/g,' ').trim().slice(0,30);if(!n){if(i)i.focus();return toast('Type the name you\'re bestowing on them.')}
 if((S.teams||[]).some(t=>t.n.toLowerCase()===n.toLowerCase()))return toast(`There's already a team called ${n}.`);
 S.teams=S.teams||[];S.teams.push({id:'t'+nextId(),n,type:'team',m:s.ids.slice()});s.ids.forEach(id=>{const w=S.w[id];if(w)mor(w,TS_MOR)});
 TS().l=TS().l.filter(x=>x.k!==s.k);news(`🤝 ${n} has formed: ${names(s.ids)}.`);
 done(s,`"${n}." ${names(s.ids)} look at each other, then at you. "We won't let you down, oh great booker." (+${TS_MOR} morale each)`,true)};
/* one joins the other's faction. The pair is settled: more matches together don't bring them back for a name of their own (gold does) */
window.tsJoin=function(tid,wid){if(typeof mpLocked==='function'&&mpLocked())return;const s=tsVisit();if(!s)return closeModal();const x=joinable(s).find(x=>x.t.id===tid&&x.w===wid);if(!x)return openTsVisit();const T=TS(),w=S.w[wid];
 x.t.m.push(wid);s.ids.forEach(id=>mor(S.w[id],TS_MOR));T.l=T.l.filter(y=>y.k!==s.k);if(!T.no.includes(s.k))T.no.push(s.k);news(`🚪 ${w.name} has joined ${x.t.n}.`);
 done(s,`${w.name} is officially part of ${x.t.n}. (+${TS_MOR} morale each for ${names(s.ids)})`,true,'A new member')};
window.tsPass=function(){if(typeof mpLocked==='function'&&mpLocked())return;const s=tsVisit();if(!s)return closeModal();const T=TS();
 T.l=T.l.filter(x=>x.k!==s.k);if(!T.no.includes(s.k))T.no.push(s.k);s.ids.forEach(id=>{const w=S.w[id];if(w)mor(w,-TS_MOR)});
 done(s,`"Oh." ${names(s.ids)} shuffle out without another word. (−${TS_MOR} morale each)${s.why==='gold'?'':' If they ever win gold together, they\'ll be back.'}`,false)};
})();
