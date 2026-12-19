/* TKSim — the ones that got away (v825).
   When a wrestler leaves a human GM (released, deal ran out, poached, walked out, bought out, traded), w.bye[seat] remembers how, when and
   at what popularity. While they work for someone else the night's callbacks come out of it: their debut there, a title win, a
   PPV main event, outgrowing who they were, or cooling off. One a show per GM, each kind once per wrestler, for BYE_WK weeks, and
   only for names (BYE_POP popularity, or someone who has held a title). Story only: it never moves fans or money.
   The one stake is coming back. Bad terms (BAD) put BYE_GRUDGE on their asking price for that GM (grudgeF in index.html);
   fair terms and HOME_WK weeks away make their first night back a homecoming, HOME_X times the usual debut fans.
   Seats are kept by their league label (canonKey), never 'p'/'ai', so a league copy needs no remapping; solo it's just 'p'.
   The night's callback is S.byeHit[seat], read by the results card, X Redditino (xrBuild) and the Dirtsheet.
   Loaded after the main script and after everything that steps into leave(). */
'use strict';
const BYE_POP=60,BYE_UP=10,BYE_DOWN=8,BYE_GRUDGE=.1,HOME_WK=8,HOME_X=1.5;
(function(){
const BAD=['cut','unpaid','promise','quit'];
const HOW={cut:'released',let:'deal ran out',poach:'poached',unpaid:'walked out unpaid',promise:'walked out over broken promises',quit:'asked to leave',buy:'contract bought out',trade:'traded away'};
const human=b=>b==='p'||!!(b&&ON());
const seats=()=>ON()?seatIds():['p'];
const byeOf=(w,seat)=>w&&w.bye&&w.bye[seat]||null;
const mineBye=w=>byeOf(w,canonKey('p'));
const fresh=y=>!!y&&AW()-y.a<=SEASON;/* a year (BYE_WK in the notes above) */
const gold=w=>isChamp(w.id)||Object.values(S.lin||{}).some(l=>(l||[]).some(r=>(r.h||[]).includes(w.id)));

/* ---------- they leave ---------- */
function howOf(msg){const m=msg||'';return /^👋/.test(m)?'cut':/^🤝 The network bought out/.test(m)?'buy':/^😤/.test(m)?'promise':/^💸/.test(m)?'unpaid':/^😠/.test(m)?'quit':'let'}
function byeNote(w,from,how,cash){if(!w||!human(from))return;const k=canonKey(from);if(!k)return;w.bye=w.bye||{};
 w.bye[k]={how,a:AW(),s:S.season,wk:S.week,pop:Math.round(w.pop),c:cash||'',ch:gold(w)?1:0,f:{}}}
window.byeNote=byeNote;
hookStep('leave','gotaway.js',{before(ctx,w){ctx.b=w&&w.own},after(ctx,r,w,msg){try{if(!w||!ctx.b||w.own===ctx.b)return;
 const how=howOf(msg),c=(/(?:paid out|for) (\$[\d.,]*\d[KMB]?)/.exec(msg||'')||[])[1];byeNote(w,ctx.b,how==='let'&&w.own?'poach':how,how==='cut'||how==='buy'?c:'')}catch(e){console.warn('gotaway leave',e)}}});

/* ---------- what coming back costs, and what it's worth ---------- */
window.byeGrudge=function(w,b){const y=byeOf(w,canonKey(b));return fresh(y)&&BAD.includes(y.how)?1+BYE_GRUDGE:1};
const isHome=w=>{const y=w&&w.own&&byeOf(w,canonKey(w.own));return !!(fresh(y)&&!BAD.includes(y.how)&&AW()-y.a>=HOME_WK)};
hookStep('debutPop','gotaway.js',{after(ctx,out,ws,ppv){try{ws.forEach((w,i)=>{if(!isHome(w))return;const x=Math.round(debutFans(w,ppv)*(HOME_X-1)/100)*100;out.fans+=x;
 out.notes[i]=`🏠 HOMECOMING! ${w.name} is back with ${nameOf(w.own)}, and the crowd never stopped caring (+${fmtFans(debutFans(w,ppv)+x)} fans).`})}catch(e){console.warn('homecoming',e)}}});
/* on the offer screen and a free agent's profile: how they feel about you */
function byeMood(w){const y=mineBye(w);if(!y||w.own||!fresh(y))return '';
 return BAD.includes(y.how)?`😒 Holding a grudge: ${HOW[y.how]} in week ${y.wk}, so they ask ${Math.round(BYE_GRUDGE*100)}% more from you.`
  :`🏠 You parted on good terms. ${AW()-y.a>=HOME_WK?'Their first night back would be a homecoming, with a bigger crowd reaction.':'No hard feelings on the price.'}`}
window.byeMood=byeMood;
window.byeRow=function(w){const y=mineBye(w);if(!y||w.own==='p')return '';const m=byeMood(w);
 return `<div class="pf-row"><span class="pf-l">Left you</span><span class="pf-v">Week ${y.wk}${y.s!==S.season?`, year ${y.s}`:''} · ${HOW[y.how]}</span><div class="pf-s">${y.pop} popularity then, ${Math.round(w.pop)} now${m?`<br>${esc(m)}`:''}</div></div>`};

/* ---------- the night: who did what ---------- */
let EV=null;const ev=()=>{const k=S.season+'.'+S.week;if(!EV||EV.k!==k)EV={k,deb:new Set(),ttl:{},ppv:{}};return EV};
hookStep('applyMatch','gotaway.js',{before(ctx,m){const t=m&&m.title&&S.titles[m.title];ctx.h=t?t.holders.slice():null},after(ctx,out,m,res,c){try{
 const t=m.title&&S.titles[m.title];if(t&&ctx.h)t.holders.forEach(id=>{if(!ctx.h.includes(id))ev().ttl[id]=t.n});
 if(c&&c.ppv&&c.pos==='me')m.sides.flat().forEach(id=>{ev().ppv[id]=c.name||PPVS[S.week]||'the PPV'})}catch(e){console.warn('gotaway match',e)}}});
hookStep('airPair','gotaway.js',{before(ctx){ctx.d=Object.values(S.w).filter(w=>w.deb&&w.bye).map(w=>w.id)},after(ctx){ctx.d.forEach(id=>{const w=S.w[id];if(w&&w.own&&!w.deb)ev().deb.add(id)})}});

/* what gets said: how they left, then what they just did. {A} them, {T} their new boss, {B} the belt, {E} the show, {C} what the
   network paid you, {W} the week they left, {P} / {Q} popularity then and now. A line with a token that has nothing to say is skipped. */
const LEFT={
 cut:['You told {A} to clear out their locker.','In week {W} you decided {A} wasn\'t worth the money.'],
 let:['{A}\'s contract ran out, and you let it.','{A} tested the market in week {W}. You were fine with that.','You had {A}\'s signature in reach and let the clock run down.'],
 poach:['The rumors about {A} were true.','{T} was in {A}\'s ear for weeks, and you knew.','{A} left you for {T} the day the deal was up.'],
 unpaid:['{A} walked out when your paychecks bounced.','You couldn\'t pay {A}. Somebody else could.'],
 promise:['You broke your word to {A} one time too many.','{A} stopped believing your promises back in week {W}.'],
 quit:['{A} was miserable enough to beg for a way out of your company.','{A} couldn\'t stand another week in your locker room.'],
 buy:['You handed {A}\'s contract to the network for {C}.','You needed the cash, so {A} had to go.'],
 trade:['You traded {A} away in week {W}.','You looked at {A} and saw a trade chip.']};
const DID={
 ttl:['{T} just put the {B} title on them.','Tonight they won the {B} title for {T}.','Tonight they held up the {B} title, and {T} got the photo.'],
 ppv:['Tonight they main-evented {E} for {T}.','The last match at {E} tonight had their name on it, and {T}\'s logo.'],
 deb:['Tonight they walked out on {T}\'s show for the first time.','Tonight {T} gave them an entrance, and the place came unglued.'],
 up:['They had {P} popularity then. They have {Q} now, and {T} is cashing in.','{P} popularity on your show, {Q} on {T}\'s.'],
 down:['They had {P} popularity then. They have {Q} now, and that\'s {T}\'s problem.','{P} popularity when they left you, {Q} today. {T} is paying for it.']};
const HEAD={ttl:'👑 The one that got away',ppv:'🎆 The one that got away',deb:'👀 A familiar face',up:'📈 The one that got away',down:'😌 You dodged one'};
/* fans on X Redditino (or the hotline), by crowd */
const FANS={
 ttl:[['tech','{A} is a champion now. Some of us said this would happen. Some of us had a spreadsheet.'],['blood','YOU LET {A} GO AND NOW THEY HAVE GOLD. WHO DO I YELL AT'],['cas','wait didnt {A} used to be on this show. why do they have a belt over there'],['beef','{A} WITH A BELT ON ANOTHER SHOW. MAKES ME WANT TO BENCH A CAR']],
 ppv:[['cas','saw {A} in the main event of {E}. wrong channel though??'],['flip','{A} closing {E} is cinema. just not OUR cinema'],['tech','{A} main-evented {E}. For someone else. I have notes for management.'],['chaos','PLOT TWIST: {A} main events {E} and it\'s not even our show. Russo could never']],
 deb:[['cas','hang on thats {A}. i know {A}. when did they move'],['chaos','{A} JUST SHOWED UP ON THE OTHER SHOW. I LOVE THIS STUPID SPORT'],['flip','{A} debuting over there and I\'m watching it on a loop. I feel dirty']],
 up:[['tech','{A} was always this good. The booking was the variable. Respectfully.'],['cas','everybody at work is talking about {A}. we had {A}!!'],['blood','{A} IS HUGE NOW AND WE GOT NOTHING. NOTHING']],
 down:[['tech','I defended letting {A} go at the time. I accept apologies in the replies.'],['cas','whatever happened to {A}'],['beef','{A} LOOKS SMALLER OVER THERE. GOOD CALL BOSS']]};
const fill=(l,c)=>{const ok=l.filter(t=>!/\{(\w)\}/.test(t)||[...t.matchAll(/\{(\w)\}/g)].every(m=>c[m[1]]!=null&&c[m[1]]!==''));return pick(ok.length?ok:['']).replace(/\{(\w)\}/g,(m,k)=>c[k])};
const ORD=['ttl','ppv','up','deb','down'];
function kindsOf(w,y){const e=ev(),o=[];if(e.ttl[w.id])o.push('ttl');if(e.ppv[w.id])o.push('ppv');if(w.pop-y.pop>=BYE_UP)o.push('up');if(e.deb.has(w.id))o.push('deb');if(y.pop-w.pop>=BYE_DOWN)o.push('down');return o.filter(k=>!y.f[k])}
/* runs as the week closes, before anyone's contract moves: the best one for each GM */
function byeNight(){S.byeHit={};seats().forEach(seat=>{let best=null;
 Object.values(S.w).forEach(w=>{const y=byeOf(w,seat);if(!fresh(y)||!w.own||canonKey(w.own)===seat||!(w.pop>=BYE_POP||y.pop>=BYE_POP||y.ch||gold(w)))return;
  kindsOf(w,y).forEach(k=>{const r=[-ORD.indexOf(k),w.pop];if(!best||r[0]>best.r[0]||r[0]===best.r[0]&&r[1]>best.r[1])best={w,y,k,r}})});
 if(!best)return;const {w,y,k}=best,e=ev();y.f[k]=S.season;const c={A:w.name,T:nameOf(w.own),B:e.ttl[w.id],E:e.ppv[w.id],C:y.c,W:y.s===S.season?String(y.wk):'',P:String(y.pop),Q:String(Math.round(w.pop))};
 const t=fill(LEFT[y.how]||LEFT.let,c)+' '+fill(DID[k],c),fans=shuffle(FANS[k].slice()).slice(0,2).map(([g,x])=>{const loud=!/[a-z]/.test(x),p=fill([x],c);return [g,loud?p.toUpperCase():p]});
 S.byeHit[seat]={id:w.id,k,t,fans,s:S.season,wk:S.week,sub:`Left in ${y.s===S.season?'':`year ${y.s}, `}week ${y.wk} · ${HOW[y.how]} · ${y.pop} popularity then, ${Math.round(w.pop)} now`};
 newsP(`${HEAD[k].split(' ')[0]} ${t}`,localKey(seat))});EV=null;
 /* back on the show they left, and seen there: the slate is clean */
 Object.values(S.w).forEach(w=>{if(!w.bye)return;if(w.own&&!w.deb)delete w.bye[canonKey(w.own)];if(!Object.keys(w.bye).length)delete w.bye})}
hookStep('endWeek','gotaway.js',{before(){try{if(S.phase==='season')byeNight()}catch(e){console.warn('gotaway',e)}}});

/* ---------- where you see it ---------- */
function hitFor(o){const h=S.byeHit&&S.byeHit[canonKey('p')];return h&&S.w[h.id]&&(o.week==null||o.week===h.wk)&&(o.season==null||o.season===h.s)?h:null}
window.byeCard=function(o){const h=hitFor(o);if(!h)return '';const w=S.w[h.id];
 return `<div class="card byec" onclick="showW('${w.id}')" role="button"><div class="h small">${HEAD[h.k]}</div><div class="row" style="gap:10px;align-items:center">${face(w)}<div><b>${esc(h.t)}</b><div class="muted tiny" style="margin-top:4px">${esc(h.sub)}</div></div></div></div>`};
hookStep('xrBuild','gotaway.js',{after(ctx,r,o,br,own){try{const h=own&&r&&hitFor(o);if(!h)return;const call=!!r.as;
 const l=h.fans.map(([g,x],i)=>{const H=(call?XR90.H:XR_HANDLES)[g],p={g,h:pick(H),x:g==='cas'&&!call?x.toLowerCase():x,t:call?'Line '+RI(1,6):RI(2,9)+'m'};
  if(call){p.c=1;p.m=['0:'+RI(20,59)]}else{const n=RI(900,6000);p.m=[xrNum(n),xrNum(n*.12)]}return p});
 r.posts.splice(1,0,l[0]);if(l[1])r.posts.push(l[1])}catch(e){console.warn('gotaway feed',e)}}});
/* season's end: the goodbyes that went worst and best for you (those this season, and earlier ones back in the story this year) */
function byeSeason(){const seat=canonKey('p');return Object.values(S.w).map(w=>({w,y:byeOf(w,seat)})).filter(({w,y})=>y&&w.own&&canonKey(w.own)!==seat&&((y.s===S.season&&y.wk>=seasonSpan().from)||Object.values(y.f).includes(S.season))&&(w.pop>=BYE_POP||y.pop>=BYE_POP||y.ch))
  .map(x=>Object.assign(x,{d:Math.round(x.w.pop)-x.y.pop,v:x.w.pop-x.y.pop+(x.y.f.ttl===S.season?15:0)+(x.y.f.ppv===S.season?8:0)})).sort((a,b)=>b.v-a.v)}
window.byeRecap=function(){const l=byeSeason();if(!l.length)return '';
 const row=(x,lab,c)=>`<div class="row sb" style="margin:8px 0;gap:10px" onclick="showW('${x.w.id}')"><span class="row" style="gap:10px;align-items:center">${face(x.w)}<span>${lab?`<span class="muted tiny">${lab}</span><br>`:''}<b>${esc(x.w.name)}</b><br><span class="muted tiny">${HOW[x.y.how]} in week ${x.y.wk}${x.y.f.ttl===S.season?` · won a title for ${esc(nameOf(x.w.own))}`:x.y.f.ppv===S.season?` · main-evented a PPV for ${esc(nameOf(x.w.own))}`:` · now with ${esc(nameOf(x.w.own))}`}</span></span></span><span class="${c}">${x.y.pop} → ${Math.round(x.w.pop)}</span></div>`;
 const worst=l[0].v>=3?l[0]:null,bl=l[l.length-1],best=bl!==worst&&bl.v<=-2?bl:null,rest=l.filter(x=>x!==worst&&x!==best).slice(0,3);
 return `<div class="card"><div class="h small">👋 The ones that got away</div>${worst?row(worst,'Worst goodbye','bad'):''}${best?row(best,'Best goodbye','good'):''}${rest.map(x=>row(x,'','muted')).join('')}<div class="muted tiny">Popularity when they left you, and now.</div></div>`};
hookStep('awardsHtml','gotaway.js',{after(ctx,h){try{return h?h+byeRecap():h}catch(e){console.warn('gotaway recap',e)}}});
})();
