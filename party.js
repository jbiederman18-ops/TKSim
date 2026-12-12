/* Tony Khan Simulator — Party night.
   Party night is a way to play an online league, not a separate game: same league, same save, same code.
   - Any GM turns it on from their phone (Start party night on Home, or the ⚙️ Game menu). While it's on, everyone
     books at the same time, then goes live one at a time: any live calls show on the TV as they
     happen, and the reveal covers the card.
   - Any screen can be the TV: open the game there, tap "Show a league on this screen" and enter the league code.
     The TV only watches the league. It shows who's still booking and plays each week's results segment by segment.
   - Locking in plays your show on your phone (the rare live call comes up there), and the week airs once every card is in.
   - The TV then reveals the shows one at a time: before each show's match card turns over it waits for that GM to tap
     Reveal my show on their phone (online.rv, v664).
   - Turn party night off (or just walk away) and the league carries on as normal league weeks from exactly where it is.
   Because several phones save at the same time, each save is merged into the league as it is right now
   (a 3-way merge against the version that phone started from) inside a Firestore transaction. If two phones
   change the same shared thing at once (say, both sign the same free agent), the first one wins and the other
   phone is refreshed. */
'use strict';
let TV=null;
const TV_KEY='tksim_tv';
const PJ=x=>JSON.stringify(x);
/* the old party mode (phones talking to the TV directly) was replaced by party night; clear its leftovers */
try{['tksim_party_game','tksim_party_host','tksim_party_join'].forEach(k=>localStorage.removeItem(k))}catch(e){}

function partyOn(){return !!(typeof S!=='undefined'&&S&&S.online&&S.online.party&&!TV)}
function partyNid(){return (S.nid++)+(ON()&&LMP&&!TV?LMP.me:'')}

/* ===================== merging one phone's changes into the league ===================== */
function isObj(x){return x&&typeof x==='object'&&!Array.isArray(x)}
function merge3(base,host,mine,path,conf){
 const jb=PJ(base),jh=PJ(host),jm=PJ(mine);
 if(jm===jb||jm===jh)return host;
 if(jh===jb)return mine;
 const k=path[path.length-1],top=path.length===1;
 if(top&&k==='nid')return Math.max(host||0,mine||0);
 if(Array.isArray(host)&&Array.isArray(mine)){
  if(k==='news'){const seen=new Set((base||[]).map(PJ)),hs=new Set(host.map(PJ));return host.concat(mine.filter(x=>!seen.has(PJ(x))&&!hs.has(PJ(x)))).slice(top?-80:-Math.max(host.length,mine.length))}
  /* v610: news lists further down (the ROH league's headlines) merge the same way: a call-up from ROH while another phone airs the week used to be a conflict */
  if(top&&(k==='touched'||k==='pseen'))return Array.from(new Set(host.concat(mine))).slice(k==='pseen'?-220:-9999);
  /* tag teams and factions: two GMs can form (or disband) different teams at the same time */
  if(top&&k==='teams')return mergeById(base,host,mine,path,conf);
  conf.push(path.join('.'));return host}
function mergeById(base,host,mine,path,conf){const id=x=>x&&x.id;base=Array.isArray(base)?base:[];
 const B=new Map(base.map(x=>[id(x),x])),M=new Map(mine.map(x=>[id(x),x])),H=new Set(host.map(id));const out=[];
 host.forEach(h=>{const i=id(h);if(!M.has(i)){/* I disbanded it; keep it only if someone else changed it meanwhile */if(B.has(i)&&PJ(B.get(i))===PJ(h))return;out.push(h);return}
  out.push(B.has(i)?merge3(B.get(i),h,M.get(i),path.concat(i),conf):h)});
 mine.forEach(m=>{const i=id(m);if(!H.has(i)&&!B.has(i))out.push(m)});
 return out}
 if(isObj(host)&&isObj(mine)){const b=isObj(base)?base:{};const out={};
  for(const key of new Set([...Object.keys(host),...Object.keys(mine),...Object.keys(b)])){
   const v=merge3(b[key],host[key],mine[key],path.concat(key),conf);if(v!==undefined)out[key]=v}
  return out}
 conf.push(path.join('.'));return host}
/* the turn message is per-save, not shared state: never let it cause a conflict */
function noMsg(st){if(st&&st.online)delete st.online.msg;return st}

/* the league version this device's game is built on (kept in memory; set whenever we load or save the league) */
let MP_BASE=null,MPX=null,MP_HELD=null,MP_TX=false,MP_OFFLINE_TOLD=0,MP_CONF_TOLD=0,MP_RETRY=0,MP_LAST_TRY=0;
function mpSetBase(rev,str){MP_BASE=LMP?{code:LMP.code,rev,str}:null;
 /* v610: a change still waiting to go out keeps the version it's built on on the device, for after a restart. When this phone
    takes a newer league (a lost race, then the fresh copy), that note has to move with it: after a reload mid-sync the old one
    made the next save look like it undid everything since, and it tripped over its own league number ("online.rev"). */
 if(LMP&&rev>=0){const k=mpUnsentKey(LMP.code);if(LS.get(k))LS.set(k,JSON.stringify({rev,str}))}}
function mpBase(){if(MP_BASE&&LMP&&MP_BASE.code===LMP.code)return MP_BASE;
 /* after a restart: the version an unsent change was based on was kept on the device */
 if(LMP){try{const u=JSON.parse(LS.get(mpUnsentKey(LMP.code))||'null');if(u&&u.str)return MP_BASE={code:LMP.code,rev:u.rev,str:u.str}}catch(e){}}return null}

/* move the league along on a scratch copy (inside the save transaction): the draft starts once everyone has
   created wrestlers, and the week airs once everyone is locked in. Only on party night — taking turns does
   this on the phone of whoever goes last. */
function partyAdvance(st,me){const keep=S,keepTab=typeof tab!=='undefined'?tab:null;let msg='';MP_TX=true;
 try{S=viewFor(st,me);ensureTraits(S);const o=S.online;
  o.rk=o.rk||{};o.booked=o.booked||{};o.auto=o.auto||{};
  if(S.phase==='rookies'&&localSeats().every(k=>o.rk[k])){startDraft();o.turn=onClock();msg=`${o.party?'Party night: t':'T'}he draft is on and ${nameOf(o.turn)} picks first!`}
  /* league drafts (party night or not): whoever saves next makes the picks for any GM on auto-draft who's on the
     clock, so auto-draft keeps going even when that GM's phone is closed */
  if(S.phase==='draft'&&(o.auto[onClock()]||dqNext(onClock()))){const was=onClock();let guard=0;while(S.phase==='draft'&&guard++<400){const oc=onClock();if(!o.auto[oc]){const q=dqNext(oc);if(!q)break;o.dq[oc].shift();draftPick(q,oc);continue}const c=draftChoice(oc);if(!c){finishDraft();break}draftPick(c.id,oc)}
   if(S.phase==='draft'){o.turn=onClock();if(o.turn!==was)msg=`Picks are in from the queue — you're on the clock in round ${S.draft.round}.`}
   else if(S.suppEnd){delete S.suppEnd;o.turn='p';msg='The WWE Supplemental Draft is complete — back to booking.'}else{o.booked={};o.order=bookingOrder();o.turn='p';msg='The draft is complete — time to book week 1!'}}
  if(!o.party){/* v126: booking at the same time — the last GM to lock in airs the week right here */
   if(simOn()&&S.phase==='season'&&localSeats().every(k=>o.booked[k])){const wk=S.week;airShow();o.booked={};o.order=bookingOrder();o.turn='p';partyRvSet();msg=`Week ${wk} results are in!`}
   return {st:canonState(),msg}}
  /* everyone's locked in: the week airs, and the TV reveals each show when its GM taps (partyRvSet) */
  if(S.phase==='season'&&localSeats().every(k=>o.booked[k])){const wk=S.week;airShow();o.booked={};o.order=bookingOrder();delete o.live;delete o.lv;partyRvSet();msg=`Week ${wk} is on the TV!`}
  return {st:canonState(),msg}}
 finally{S=keep;MP_TX=false;if(keepTab!==null)tab=keepTab}}

/* runs inside the transaction (possibly more than once) */
function mpMergeTx(d,sent,base,me,msg){
 const curRev=d.rev||0;let cur;try{cur=JSON.parse(d.state)}catch(e){return {conflict:['bad'],d}}
 const mine=JSON.parse(sent);let merged;
 if(base?base.rev===curRev:(mine.online.rev||0)===curRev)merged=mine;
 else if(base){const conf=[];merged=merge3(noMsg(JSON.parse(base.str)),noMsg(cur),noMsg(mine),[],conf);if(conf.length)return {conflict:conf,d}}
 else return {conflict:['nobase'],d};
 const a=partyAdvance(merged,me),out=a.st;out.online.rev=curRev+1;out.online.msg=a.msg||msg||'';
 const str=PJ(out);
 return {fields:{state:str,rev:curRev+1,turn:out.online.turn,msg:out.online.msg,week:out.week,season:out.season,phase:out.phase},str,rev:curRev+1,d}}

/* send this device's game to the league. Called by mpPush. */
/* v262: every way out of a save — success, a lost race, no connection — now catches up on a league update that arrived
   while the save was in flight. Only the success path used to, so after a failed or raced save the phone could sit on an
   old copy (not showing that it was someone else's turn, or that the TV was waiting on them) until it was refreshed. */
async function leaguePush(retried){MP_LAST_TRY=Date.now();try{return await leaguePush0(retried)}finally{setTimeout(()=>{try{partyCatchUp()}catch(e){console.warn(e)}},0)}}
async function leaguePush0(retried){
 if(!ON()||!LMP||TV)return;
 if(MPX){MPX.again=true;return}
 const L=LMP,code=L.code,me=L.me,base=mpBase(),msg=S.online.msg||'';
 const sent=PJ(canonState()),seq=mpUnsentSeq(code);
 const X=MPX={again:false};let r=null,err=null;
 try{r=await TKO.pushMerge(code,d=>mpMergeTx(d,sent,base,me,msg))}catch(e){err=e}
 MPX=null;
 if(!LMP||LMP.code!==code||!S||!ON())return;
 if(err){const m=String(err&&(err.code||err.message)||err);
  if(!retried&&m.includes('permission')){/* this seat was last used on another device: take it back, then retry */
   try{await TKO.claim(code,L.key);return leaguePush(true)}catch(e){}}
  if(partyOn()||simOn()){/* party night (and booking at the same time) never writes blind: keep the changes here and merge them in once we're back */
   const was=MP_PENDING;MP_PENDING=true;if(!was&&!busy())mpBarRefresh();
   /* v662: a save that lost out to the other phones a few times while online is a busy moment, not a lost connection — retry
      quietly (with a little jitter, so the phones stop colliding) and only mention it if it keeps failing */
   const n=MP_RETRY=Math.min(MP_RETRY+1,5);
   if((!navigator.onLine||n>=3)&&Date.now()-MP_OFFLINE_TOLD>30000){MP_OFFLINE_TOLD=Date.now();toast(navigator.onLine?'📡 Still syncing — your changes are saved on this phone.':'📡 Saved on this phone — it will sync when the connection is back.')}
   if(navigator.onLine)setTimeout(()=>{if(MP_PENDING&&!MPX&&!mpT&&(partyOn()||simOn()))mpPush(S.online.msg)},Math.min(20000,600*2**n+Math.random()*1200))
   return}
  return mpPushBlind()}
 if(r&&r.conflict){console.warn('league conflict',r.conflict.slice(0,5));
  if(r.d&&r.d.state){mpUnsent(false,code,seq);MP_KEEP=partyMine(PJ(canonState()),me);
   if(Date.now()-MP_CONF_TOLD>8000){MP_CONF_TOLD=Date.now();toast('Someone else got there first — your screen has been refreshed (your card is kept).')}
   /* v610: while a sheet is open the fresh league waits (MP_HELD), and this phone stays on the version it was built on.
      It used to switch its base to the save that was just turned down, so the next save treated those changes as already
      in the league: a signing, a re-signing or money spent in that save could quietly be undone, or conflict again. */
   if(mpBusy()){MP_HELD=r.d}else partyAdopt(r.d.state,r.d.rev,r.d)}
  return}
 if(!r||!r.str)return;
 MP_RETRY=0;mpUnsent(false,code,seq);
 const now=PJ(canonState());
 if(now===sent&&!mpBusy()&&!X.again){partyAdopt(r.str,r.rev,r.d)}
 else if(now===sent&&!X.again){/* a sheet is open: don't swap the game out from under it; catch up when it closes */
  mpSetBase(-1,sent);MP_HELD=Object.assign({},r.d,{state:r.str,rev:r.rev})}
 else{/* more changes were made while this was sending: fold them in and send again */
  const conf=[];const m=merge3(noMsg(JSON.parse(sent)),noMsg(JSON.parse(r.str)),noMsg(JSON.parse(now)),[],conf);
  if(conf.length||busy()){mpSetBase(-1,sent)}
  else{const sg=mpViewSig();partyAdopt(PJ(m),r.rev,r.d,true);mpSetBase(r.rev,r.str);mpRedraw(sg)}
  S.online.msg='';if(mpOwnOnly())mpSoon();else mpPush()}
 partyCatchUp()}
/* offline and not on party night: the old way — queue the write and let Firestore send it when we reconnect */
function mpPushBlind(){const o=S.online,seq=mpUnsentSeq(LMP.code);o.rev=(o.rev||0)+1;const str=PJ(canonState());saveLocal();
 const f={state:str,rev:o.rev,turn:canonKey(o.turn),msg:o.msg||'',week:S.week,season:S.season,phase:S.phase},code=LMP.code,key=LMP.key;MP_BASE={code,rev:o.rev,str}/* not mpSetBase: the note on the device keeps the older base until this lands */;
 TKO.push(code,f).then(()=>mpUnsent(false,code,seq)).catch(e=>{console.warn('push failed',e);TKO.claim(code,key).then(()=>TKO.push(code,f)).then(()=>mpUnsent(false,code,seq)).catch(()=>{MP_PENDING=true;toast('Saved on this device — it will sync when you reconnect.')})})}
/* When a save loses a race (two GMs sign the same free agent at once), the league is reloaded — but the GM's own
   card, lock-in and private plans shouldn't vanish with it. Those are only ever changed by their own phone, so they're
   kept and put back on top of the fresh league (minus anything that no longer belongs to them), then sent again. */
let MP_KEEP=null;
function partyMine(str,me){try{const c=JSON.parse(str),o=c.online||{},g=(x,k)=>x&&x[k]!==undefined?JSON.parse(PJ(x[k])):undefined;
 return {code:LMP&&LMP.code,me,season:c.season,week:c.week,phase:c.phase,live:!!o.live,lv:g(o.lv,me),card:g(c.card,me),prod:g(c.prod,me),sell:g(c.sell,me),priv:g(c.priv,me),booked:g(o.booked,me),rk:g(o.rk,me),auto:g(o.auto,me),
  offers:Object.fromEntries(Object.entries(c.offers||{}).filter(([,x])=>x&&x.by&&x.by[me]).map(([id,x])=>[id,{due:x.due,bid:JSON.parse(PJ(x.by[me]))}]))}}catch(e){return null}}
function partyReapply(){const k=MP_KEEP;MP_KEEP=null;
 if(!k||!LMP||!S||!ON()||k.code!==LMP.code||k.me!==LMP.me||k.season!==S.season||k.week!==S.week||k.phase!==S.phase)return false;
 const o=S.online;o.booked=o.booked||{};o.rk=o.rk||{};o.auto=o.auto||{};
 /* private plans: training, promises, pitches, open-challenge offer… (they live on S for this GM) */
 if(k.priv){S.priv=S.priv||{};S.priv.p=k.priv;liftPriv(S);S.training=S.training.filter(t=>S.w[t.id]&&S.w[t.id].own==='p')}
 if(k.prod!==undefined){S.prod=S.prod||{};S.prod.p=k.prod}
 if(k.sell!==undefined){S.sell=S.sell||{};S.sell.p=k.sell}
 if(k.rk!==undefined)o.rk.p=k.rk;
 /* sealed offers this GM sent */
 for(const id in k.offers||{}){const w=S.w[id];if(!w||w.own)continue;S.offers=S.offers||{};const x=S.offers[id]||(S.offers[id]={due:k.offers[id].due,by:{}});x.by=x.by||{};x.by.p=k.offers[id].bid}if(k.auto!==undefined)o.auto.p=k.auto;
 let dropped=false;
 if(Array.isArray(k.card)&&S.phase==='season'&&!o.live&&!k.live){
  const mine=id=>!id||S.w[id]&&S.w[id].own==='p';
  k.card.forEach(sl=>{if(!sl||!sl.d)return;const d=sl.d;let ok=true;
   if(sl.k==='match'&&d.sides)ok=d.sides.flat().every(mine)||(d.type==='open'&&mine(d.sides[0]&&d.sides[0][0]));
   else if(sl.k==='promo')ok=mine(d.a)&&mine(d.b);
   else if(sl.k==='chal')ok=mine(d.c);
   if(!ok){sl.d=null;dropped=true}});
  S.card.p=k.card;if(k.booked!==undefined)o.booked.p=!!k.booked&&!dropped}
 /* v257: a GM who just finished going live keeps their show (the calls they made are on their card) and stays done —
    a refresh at that moment used to put them back on the TV to play their whole show again */
 else if(k.live&&k.lv&&o.live&&Array.isArray(k.card)&&S.phase==='season'){o.lv=o.lv||{};o.lv.p=true;S.card.p=k.card}
 save();
 if(dropped)setTimeout(()=>toast('Someone else signed a wrestler you had booked — that spot on your card is open again.'),1200);
 return true}
/* take the league's latest version as this device's game */
function partyAdopt(str,rev,d,quiet){const sig0=quiet?null:mpViewSig();
 mpLoad(str,d&&d.names,d&&d.shows,rev,d&&d.brands);saveLocal();mpRemember();if(quiet)return;
 mpRedraw(sig0);partyAfterLoad()}
/* ===================== quiet league updates (v662) =====================
   On party night every phone saves as its GM books, and each of those saves used to redraw every other phone from scratch:
   the whole screen and the open pick sheet were rebuilt every few seconds, a tap landing mid-redraw was lost, and anything
   that opens itself after a redraw (the office line) popped back up. Most of those saves only change another GM's own
   card and private plans, which this phone never shows. So:
   - a league update redraws the screen only if something this phone shows changed (mpViewSig); otherwise only the
     banner (who's locked in) is refreshed in place;
   - a redraw caused by a league update is marked RENDER_BG, so nothing opens itself on the back of it;
   - an edit that only touches this GM's own card and plans waits MP_OWN_WAIT before it's sent (the card is secret until it
     airs anyway) — every tap used to be a full save of the league, and three phones knocked each other's saves over until
     the TV was 10–20 seconds behind. A lock-in, or anything shared, still goes out at once;
   - a league update that arrives while such an edit is waiting is taken as it is, with this GM's own card and plans laid
     back on top (mpOverlay), instead of forcing a save right then. */
const MP_OWN=['card','prod','sell','priv','mand','mandBag','farm','hype'],MP_OWN_WAIT=5000;
let RENDER_BG=false;
/* what this phone shows: the league minus the other GMs' own cards and plans, their lock-ins (the banner shows those) and bookkeeping */
function mpViewSig(){if(typeof S==='undefined'||!S)return '';const x={};
 for(const k in S){if(k==='nid')continue;const v=S[k];
  if(MP_OWN.includes(k)&&isObj(v)){x[k]=v.p;continue}
  if(k==='online'&&isObj(v)){const o=Object.assign({},v);delete o.rev;delete o.msg;if(isObj(o.booked))o.booked={p:o.booked.p};x[k]=o;continue}
  x[k]=v}
 try{return PJ(x)}catch(e){return ''}}
function mpRedraw(sig0){if(sig0&&sig0===mpViewSig()){mpBarRefresh();return false}
 RENDER_BG=true;try{render()}finally{RENDER_BG=false}
 try{mpSheetRefresh();draftClockTell()}catch(e){console.warn(e)}return true}
/* v663: the draft is spent in wrestlers' profiles. A plain sheet like that used to hold every league update until it closed, so
   other GMs' picks didn't show, the board behind it went stale, and the GM on the clock didn't find out. During the draft a
   sheet with nothing being edited in it lets the update through: the board behind it is redrawn and an open profile is
   redrawn in place (its Draft / queue buttons follow whose turn it is). Editors (creating a wrestler) still hold updates. */
function mpSheetSafe(){return !!(typeof S!=='undefined'&&S&&S.phase==='draft'&&!PS&&!ME&&!LQ&&!ED&&!PE&&!CE&&!PK&&!CF&&!QP&&!(typeof LIVE!=='undefined'&&LIVE))}
/* v681: a plain notice ("Card locked in ✓") doesn't hold league updates either: the week's reveal replaces it */
function mpNoticeOnly(){return !!(!PS&&!ME&&!LQ&&!ED&&!PE&&!CE&&!PK&&!CF&&!QP&&!(typeof LIVE!=='undefined'&&LIVE)&&$('#modal .mp-ok'))}
function mpBusy(){return busy()&&!mpSheetSafe()&&!mpNoticeOnly()}
function mpSheetRefresh(){const m=$('#modal');if(!m||m.classList.contains('hidden')||!mpSheetSafe())return;
 const id=window.PF_ID;if(!id||!m.querySelector('.pf-foot')||!S.w[id]||typeof showW!=='function')return;
 const k=DDKEEP;DDKEEP=true;WD_BACK=WBACK;try{showW(id)}finally{DDKEEP=k}}
/* you just went on the clock in the party-night draft: say so, even over a sheet (a league outside party night says "Your turn") */
let DCT=null;
function draftClockTell(){if(!partyOn()||!S||S.phase!=='draft'||!S.draft||onClock()!=='p'||!myTurn())return;const k=S.seed+'|'+(S.draft.supp?'s':'d')+'|'+(S.draft.ids||[]).length;if(DCT===k)return;DCT=k;
 toast(`🟡 You're on the clock, ${S.gm}!`);try{navigator.vibrate&&navigator.vibrate([60,40,60])}catch(e){}}
function mpBarRefresh(){try{const b=document.querySelector('#app main .mpbar');if(!b||typeof mpBanner!=='function')return;const t=document.createElement('template');t.innerHTML=mpBanner().trim();const n=t.content.firstElementChild;if(n&&n.outerHTML!==b.outerHTML)b.replaceWith(n)}catch(e){console.warn(e)}}
/* the league in canonical form, minus this GM's own cards and plans and the bookkeeping */
function mpSharedSig(c,me){const x=Object.assign({},c);delete x.nid;MP_OWN.forEach(k=>{if(isObj(x[k])){x[k]=Object.assign({},x[k]);delete x[k][me]}});
 if(isObj(x.online)){x.online=Object.assign({},x.online);delete x.online.rev;delete x.online.msg}return PJ(x)}
let MP_SH=null;
/* has this phone changed only its own card and plans since the league version it's built on? */
function mpOwnOnly(){if(!(partyOn()||simOn())||!LMP)return false;const b=mpBase();if(!b||!b.str)return false;const me=LMP.me;
 try{if(!MP_SH||MP_SH.str!==b.str||MP_SH.me!==me)MP_SH={str:b.str,me,sig:mpSharedSig(JSON.parse(b.str),me)};return mpSharedSig(canonState(),me)===MP_SH.sig}catch(e){return false}}
/* a newer league arrived while an own-only edit waits to go out: take it, and put this GM's own card and plans back on top.
   Only when nobody else touched those (the week didn't air in between) — otherwise the save goes out now and merges as usual. */
function mpOverlay(d){if(MPX||!mpT||!d||!d.state||mpBusy()||!mpOwnOnly())return false;
 try{const me=LMP.me,b=mpBase(),base=JSON.parse(b.str),rem=JSON.parse(d.state),mine=canonState();
  if(rem.week!==mine.week||rem.season!==mine.season||rem.phase!==mine.phase)return false;
  for(const k of MP_OWN)if(PJ((base[k]||{})[me])!==PJ((rem[k]||{})[me]))return false;
  for(const k of MP_OWN){const v=(mine[k]||{})[me];if(v===undefined)continue;if(!isObj(rem[k]))rem[k]={};rem[k][me]=v}
  const sig0=mpViewSig();
  mpLoad(PJ(rem),d.names,d.shows,d.rev,d.brands);mpSetBase(d.rev,d.state);saveLocal();mpRemember();
  mpRedraw(sig0);partyAfterLoad();return true}
 catch(e){console.warn('overlay',e);return false}}
/* a held update (a sheet is open) that makes it this GM's turn to reveal their show: say so, so the room isn't left waiting */
let PHL=null;
function partyHeldLive(d){try{if(!partyOn()||!d||!d.state||!LMP)return;const st=JSON.parse(d.state),o=st.online||{},rv=o.rv,L=st.last;
 if(!o.party||!rv||!L||rv.k!==(L.season||st.season)*100+L.week||(rv.seats||[]).find(s=>!(rv.go||{})[s])!==LMP.me)return;
 if(PHL===rv.k)return;PHL=rv.k;toast('📺 Your show is up on the TV! Close this to reveal it.')}catch(e){}}
/* on party night, a phone that just got a new week's results asks whether to watch the TV or open its own */
function partyAfterLoad(){if(!S.online.party){if(simOn()&&mpUnseen()){mpMarkSeen();lgReveal();return true}return false}if(S.phase==='draft')return false;
 if(mpUnseen()){mpMarkSeen();if(!partyRvPrompt())partyResultsPrompt();return true}return partyRvPrompt()}
/* a newer league arrived while we were busy: apply it now if nothing is in the way */
/* v238: a plain party-night notice (Locked in, the week is on) is not "busy": a league update behind it must still land,
   or the first GM to go live sits on "Got it" while the TV waits for them */
function partyBusy(){if(!mpBusy())return false;if(PS||ME||LQ||ED||PE||CE||PK||CF||QP)return true;const m=$('#modal');return !(m&&m.querySelector('.mp-ok'))}
/* an online league's reveal (lgRvOn) isn't in the way: the update lands under it (nothing is redrawn until it closes), so a
   GM's Start your reveal tap reaches this screen even when it came in while this device was saving */
function partyCatchUp(){if(!MP_HELD||MPX||partyBusy()&&!lgRvBare())return;const d=MP_HELD;MP_HELD=null;if(typeof mpIncoming==='function')mpIncoming(d)}
/* mpIncoming asks this first: should this new copy of the league wait? */
function mpHoldIncoming(d){
 if(mpOverlay(d))return true;
 if(MPX||mpT){if(!MP_HELD||(d.rev||0)>=(MP_HELD.rev||0))MP_HELD=d;if(mpT&&!MPX)mpPush();return true}
 /* v262: a save that didn't go through yet (busy moment, patchy wifi) must not be wiped by the next league update —
    that dropped a GM's lock-in or card and left the room waiting on them. Hold the update and send now: the save
    merges our changes into the newer league, and the result comes back to this phone. */
 if(MP_PENDING&&(partyOn()||simOn())){if(!MP_HELD||(d.rev||0)>=(MP_HELD.rev||0))MP_HELD=d;if(Date.now()-MP_LAST_TRY>3000)mpPush(S.online.msg);return true}
 if(partyOn()&&partyBusy()){if(!MP_HELD||(d.rev||0)>=(MP_HELD.rev||0))MP_HELD=d;partyHeldLive(d);return true}
 return false}
function partyResultsPrompt(){if(!S||!S.last)return;const n=partyRvNext(),rv=partyRv();
 const who=n&&rv?`Each GM reveals their show on the TV in turn — <b>${esc(nameOf(localKey(n)))}</b> is up${rv.seats.indexOf(LMP.me)>rv.seats.indexOf(n)?`, and you're ${['','','second','third','fourth'][rv.seats.indexOf(LMP.me)+1]||'later'}`:''}.`:'Watch the results play out on the TV, or open your own.';
 openModal(`<i class="mp-ok" hidden></i><div class="h mhd">📺 Week ${S.last.week} is on!</div><p>Everyone's locked in. ${who}</p><button class="btn" onclick="showResults()">See my results</button><button class="btn ghost" onclick="closeModal()">I'm watching the TV</button>`)}
/* ===================== the reveal, one show at a time (v664) =====================
   Once the week airs, the TV plays each show's match card in turn, and waits before each one until its GM taps Reveal my show.
   online.rv = {k: the week (season*100+week), seats: the shows in the TV's order (league seats), go: {seat: when they tapped}}.
   The order is the stage's own (the aired week's blocks), so phones and the TV agree without the TV writing anything. */
function partyRvSet(){const o=S.online,L=S.last;delete o.rv;if(!L||!Array.isArray(L.pairs)||L.pairs.length!==1||!tvTwOk(L.pairs[0]))return;
 o.rv={k:(L.season||S.season)*100+L.week,seats:L.pairs[0].blocks.filter(b=>b.brand!=='x').map(b=>canonKey(b.brand)),go:{}}}
function partyRv(){const o=S&&S.online,rv=o&&o.party&&o.rv,L=S&&S.last;return rv&&L&&Array.isArray(rv.seats)&&rv.k===(L.season||S.season)*100+L.week?rv:null}
/* the seat whose show the TV reveals next (a league seat), or null */
function partyRvNext(){const rv=partyRv();return rv?rv.seats.find(s=>!(rv.go||{})[s])||null:null}
function partyRvMine(){return !!(LMP&&partyOn()&&partyRvNext()===LMP.me)}
function partyRvGo(){closeModal();if(!partyRvMine())return render();const rv=S.online.rv;rv.go=rv.go||{};rv.go[LMP.me]=Date.now();saveLocal();mpPush();render();toast('📺 Your show is on the TV!')}
let RVP=null;
function partyRvPrompt(){if(!partyRvMine()||(typeof LIVE!=='undefined'&&LIVE))return false;const k=LMP.code+'|'+partyRv().k;if(RVP===k)return false;RVP=k;
 const sh=(S.online.show||{}).p||showNames().p||'your show';
 openModal(`<i class="mp-ok" hidden></i><div class="h mhd">📺 Your show is up!</div><p>Tap when the TV calls your name and the room is ready: <b>${brName('p',sh)}</b>'s card turns over on the TV, segment by segment.</p><button class="btn live" onclick="partyRvGo()">Reveal my show ▸</button><button class="btn ghost" onclick="closeModal()">Give me a second</button>`);try{navigator.vibrate&&navigator.vibrate([60,40,60])}catch(e){}return true}

/* ===================== the online-league reveal, one show at a time (v681) =====================
   An online league away from party night plays the whole night on every GM's own screen: the match card with every show,
   segment by segment, like the party TV. Before each show turns over, every screen waits for that show's GM to tap Start your
   reveal (online.rv.go, set when the week airs — the same order party night uses), so the league watches each reveal together.
   A GM who's away can be started by anyone after LGRV_NUDGE. */
const LGRV_NUDGE=20000;
function lgRv(){const o=S&&S.online,rv=o&&!o.party&&o.rv,L=S&&S.last;return rv&&L&&Array.isArray(rv.seats)&&rv.k===(L.season||S.season)*100+L.week?rv:null}
function lgRvNext(){const rv=lgRv();return rv?rv.seats.find(s=>!(rv.go||{})[s])||null:null}
function lgRvMine(){return !!(LMP&&simOn()&&lgRvNext()===LMP.me)}
function lgRvGo(seat){const rv=lgRv();if(!rv||!LMP)return;seat=seat||LMP.me;rv.go=rv.go||{};if(rv.go[seat])return;rv.go[seat]=Date.now();saveLocal();mpPush();mpBarRefresh()}
let LGR=null;
function lgRvOn(){return !!(LGR&&srOn()&&SRV&&SRV.lg===LGR)}
/* the week's results on this screen: the reveal when the week has one, otherwise the results sheet */
function lgReveal(){const L=S&&S.last,pr=L&&Array.isArray(L.pairs)&&L.pairs.length===1?L.pairs[0]:null;const rv=lgRv();
 if(!pr||!rv||!tvTwOk(pr))return showResults();
 const {o,nm}=tvTwPair(L,pr);const R=LGR={k:rv.k,pr};
 openModal(srStageHtml(o,nm,'lg'));SRV.lg=R;
 try{if(typeof pxApply==='function')pxApply(o)}catch(e){console.warn('ppv theme',e)}
 lgRvRun(R);return true}
/* every screen keeps to the league's clock: a show starts when its GM taps (online.rv.go), and a screen that's behind
   (opened late, a phone that slept, a tab in the background) settles segments straight away until it's back in step */
const LGRV_SLACK=4000,LGRV_LATE=300000;
function lgRvLive(){return typeof lgRvOn==='function'&&lgRvOn()}
function lgRvBare(){return !!(lgRvLive()&&!(PS||ME||LQ||ED||PE||CE||PK||CF||QP))}
async function lgRvRun(R){const live=()=>LGR===R&&lgRvOn(),wait=ms=>new Promise(r=>setTimeout(r,ms));
 const ctl=()=>{const c=document.getElementById('sr-ctl');if(c)c.hidden=!!lgRvNext()};/* Skip only once every show has started */
 R.t0={};ctl();await wait(900);let cur=null,at=0;
 while(live()&&!SRV.done){const rd=SRV.rounds[SRV.i];ctl();
  if(rd&&!rd.x&&rd.k!==cur&&!SRV.rounds.slice(0,SRV.i).some(r=>!r.x&&r.k===rd.k)){await lgRvWait(R,rd.k,live);if(!live())return;ctl();cur=rd.k;at=0}
  if(!rd)break;
  /* behind the league: this segment is already over on the other screens */
  if(lgRvBehind(R,cur,at)){at+=lgRvEst(rd);lgRvSettle();continue}
  if(rd.main)await wait(900);if(!live())return;
  try{await srPlay()}catch(e){}
  if(!live()||SRV.done)break;const est=lgRvEst(rd);if(lgRvBehind(R,cur,at+est)){at+=est;continue}
  await wait(SRV.rounds[SRV.i]&&SRV.rounds[SRV.i].main?2800:2100);at+=est}
 if(LGR===R&&srOn())lgRvEnd()}
/* how far into its show the league is (ms since its GM tapped, on this screen's clock) is past where this screen is */
function lgRvBehind(R,k,at){const t0=k&&R.t0&&R.t0[k];if(!t0)return false;const now=Date.now();
 /* a later show is already on: everything left of this one is over */
 const rv=lgRv(),seat=tvRvSeat(R.pr,k),go=rv&&rv.go||{},nx=rv&&rv.seats?rv.seats.slice(rv.seats.indexOf(seat)+1).find(x=>go[x]):null;
 if(nx&&now-lgRvAt(R,go[nx])>LGRV_SLACK/2)return true;
 return now-t0-at>LGRV_SLACK}
/* a tap's time on this screen's clock (the devices' clocks can be a little apart: R.off is how late taps arrive here) */
function lgRvAt(R,ts){return Math.min(Date.now(),ts+(R.off||0))}
/* about how long a segment takes to play here, with the wait after it (a little over, so a screen in step never skips) */
function lgRvEst(rd){const R=SRV,it=srIt(rd);if(!it)return 0;const main=!!rd.main,sp=R.sp||1,s=it.s||{};
 const anyWin=(srPick(s)||[]).some(x=>x.r==='w'),h=srHalfEl(it);
 let ms=(main?SR_T.mainHold:SR_T.intro)+SR_T.flip+(anyWin?(main?SR_T.mainSettle:SR_T.settle):SR_T.noWin)+srFillMs(s.stars||0,main)+(main?250:150);
 if(s.ov>=.25)ms+=Math.round(s.ov*4)*220+300+SR_T.ovf;
 ms+=(window.fxTitleMs?fxTitleMs(s.notes):0)+(main?SR_T.lineMain:SR_T.line)+(h&&h.querySelector('.twarc')?SR_T.arc:0)+SR_T.after;
 return Math.round(ms*sp)+(main?900:0)+(main?2800:2100)+200}
/* a segment shown settled at once (srAdvance's finish-it-now, without the taps) */
function lgRvSettle(){const R=SRV,rd=R.rounds[R.i];if(!rd)return;R.tok++;const v=document.getElementById('srv');if(v)v.classList.remove('dim');
 srShow(rd);srLand(rd);R.busy=false;if(R.i>=R.rounds.length-1){srBell(true);return srEnd()}R.i++}
/* the TV's ending has no buttons: put the results and a way back under it */
function lgRvEnd(){const f=document.getElementById('tw-foot');if(!f||f.querySelector('.sr-btns'))return;
 f.insertAdjacentHTML('beforeend',`<div class="sr-btns"><button class="btn" onclick="event.stopPropagation();showResults()">Full results ▸</button><button class="btn sec" onclick="event.stopPropagation();closeModal();go('home');if(S.crisis)setTimeout(openCrisis,250)">Continue</button></div>`)}
function lgRvWait(R,k,live){return new Promise(res=>{const seat=tvRvSeat(R.pr,k);
 const need=()=>{const rv=lgRv();return !!(seat&&rv&&rv.k===R.k&&(rv.seats||[]).includes(seat)&&!(rv.go||{})[seat])};
 const start=live=>{const rv=lgRv(),ts=rv&&rv.go&&rv.go[seat],now=Date.now();if(!ts){R.t0[k]=now;return}
  /* seen as it happened: how late taps reach this screen; already on when we got here: from the tap, unless it's long over */
  if(live){const d=Math.max(-30000,Math.min(30000,now-ts));R.off=R.off==null?d:Math.min(R.off,d);R.t0[k]=now}
  else{const t=lgRvAt(R,ts);R.t0[k]=now-t>LGRV_LATE?now:t}};
 if(!need()){start(false);return res()}
 try{if(typeof mcOn==='function')mcOn(k)}catch(e){}
 const t0=Date.now(),el=document.createElement('div');el.className='lgrvw';el.id='lgrvw';el.setAttribute('role','status');el.onclick=e=>e.stopPropagation();
 let told=false;
 const draw=()=>{const mine=seat===LMP.me,nmS=esc(nameOf(localKey(seat))),late=Date.now()-t0>LGRV_NUDGE;
  const h=mine?`<span class="lgcol"><b>Your show is up!</b><small>Everyone's watching — start it when you're ready.</small></span><button class="btn live" onclick="lgRvGo()">Start your reveal ▸</button>`
   :`<span>Waiting for <b>${nmS}</b> to start their reveal…</span>${late?`<button class="mini" onclick="lgRvGo('${seat}')">Start it for ${nmS}</button>`:''}`;
  if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}
  if(mine&&!told){told=true;if(window.SFX&&SFX.play)try{SFX.play('confirm')}catch(e){}try{navigator.vibrate&&navigator.vibrate([60,40,60])}catch(e){}}};
 draw();const v=document.getElementById('srv');document.getElementById('lgrvw')?.remove();if(v)v.appendChild(el);
 const done=()=>{clearInterval(iv);el.remove();start(true);res()};
 /* a league update held back while this device was saving lands now (partyCatchUp) */
 const iv=setInterval(()=>{if(!live()||!need())return done();if(MP_HELD&&!MPX)try{partyCatchUp()}catch(e){}draw()},300)})}
/* the banner: someone's reveal is waiting (yours, or the league's) and the reveal isn't open on this screen */
function lgRvBar(){if(!lgRv()||lgRvOn())return '';const n=lgRvNext();if(!n)return '';
 return n===LMP.me?`<div class="mpbar on">🎬 <span><b>Your show is up!</b> Everyone's waiting on your reveal · <a href="#" onclick="lgReveal();return false" style="color:var(--gold2)">Start your reveal</a></span></div>`
  :`<div class="mpbar">🎬 <span>The week ${S.last.week} reveal is on — up now: <b>${esc(nameOf(localKey(n)))}</b> · <a href="#" onclick="lgReveal();return false" style="color:var(--gold2)">Watch</a></span></div>`}
(function(){const c=document.createElement('style');c.textContent=`
.srv.lgrv{cursor:default}
.lgrvw{position:sticky;bottom:0;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:12px;max-width:600px;margin:12px auto 0;padding:12px 14px;background:var(--panel,#16161c);border:2px solid var(--gold,#e8b923)}
.lgrvw .lgcol{display:flex;flex-direction:column;gap:2px}.lgrvw small{opacity:.75;font-size:12px}
.lgrvw .btn{width:auto;margin:0;flex:0 0 auto}.lgrvw .mini{flex:0 0 auto}
#srv.lgrv .sr-ctl[hidden]{display:none!important}
@media (max-width:520px){.lgrvw{flex-wrap:wrap;margin-left:8px;margin-right:8px}.lgrvw>span{flex:1 1 100%}.lgrvw .btn{flex:1 1 100%}}`;document.head.appendChild(c)})();

/* ===================== party night on a phone ===================== */
function partyMyTurn(){const o=S.online||{};if(S.phase==='rookies')return !(o.rk&&o.rk.p);if(S.phase==='draft')return onClock()==='p';if(S.phase==='season')return !(o.booked&&o.booked.p)||partyRvMine();return true}
function partyWaiting(){const o=S.online;return localSeats().filter(k=>S.phase==='rookies'?!(o.rk||{})[k]:!(o.booked||{})[k]).map(nameOf)}
/* ---- a live show on the TV: solo TV (solotv.js) mirrors your show there as you play it ---- */
/* whose turn it is to go live (local key), or null */
function partyLiveNow(st){st=st||S;const o=st.online||{};if(!o.live||!o.party)return null;const lv=o.lv||{};return (o.live.order||[]).find(k=>!lv[k])||null}
function partyLiveTurn(){return partyOn()&&S.phase==='season'&&partyLiveNow()==='p'}
/* the Book tab's button: on party night locking in plays your show on your phone; the TV reveals it once everyone's in */
function partyBookBtn(ready){if(!partyOn())return null;const o=S.online;
 if(o.booked&&o.booked.p)return `<div class="card"><b>Card locked in ✓</b><div class="muted">Once everyone's in, the week airs and each GM reveals their show on the TV.</div><button class="mini" onclick="partyUnlock()">Unlock</button></div>`;
 return `<button class="btn live" ${ready?'':'disabled'} onclick="goLive()">Lock in my card ▸</button>`}
/* mirror what the live GM sees onto the TV (the modal's own HTML, minus private photos) */
let FEED_T=null,FEED_LAST='';
/* v129: when the live GM taps a choice, the TV holds that screen for a moment with the pick lit up, then shows how it played out
   (with a "Picked" tag on top, for anyone who looked away) */
const PICK_HOLD=1900;let FEED_HOLD=0,FEED_PICK=null;
/* v262: where TV feed goes — the party league, or a solo game that's on a TV (solotv.js) */
function tvTarget(){if(typeof S==='undefined'||!S||TV)return null;if(partyOn()&&LMP)return {code:LMP.code,seat:LMP.me};if(typeof stvOn==='function'&&stvOn())return {code:STV.code,seat:'s0'};return null}
function tvFeedTurn(){return typeof stvOn==='function'&&stvOn()}
function partyFeed(html,now){const tg=tvTarget();if(!tg||!window.TKO||!TKO.ready)return;clearTimeout(FEED_T);
 /* v259: photos are stored on each device, too big to send — keep a placeholder with the wrestler's id and let the TV
    fill it in from its own photos (or the repo's), so party night isn't photo-less */
 html=String(html||'').replace(/<img\b[^>]*src="(?:data|blob):[^"]*"[^>]*>/gi,m=>{const id=(m.match(/data-ph="([^"]+)"/)||[])[1];return id?`<img data-ph="${id}" alt="">`:''}).slice(0,90000);
 /* v238: the "picked" tag belongs on how that call played out — if the next screen is already a fresh decision (say, a gorilla pitch
    that went straight back to the show), drop it instead of labelling the new choices with the old pick */
 if(html&&!now&&FEED_PICK&&/class="[^"]*\bchoice\b/.test(html)&&!/class="[^"]*\bchoice\b[^"]*"[^>]*\bdisabled\b/.test(html)&&!/class="ppick"/.test(html))FEED_PICK=null;
 if(html&&!now&&FEED_PICK){html=`<div class="tv-picked"><span class="tvp-k">${esc(FEED_PICK.k)}</span><span><small>${esc(nameOf('p'))} picked</small>${esc(FEED_PICK.t)}</span></div>`+html;FEED_PICK=null}
 const send=()=>{if(html===FEED_LAST)return;FEED_LAST=html;if(typeof stvBeforeFeed==='function')stvBeforeFeed();const v={seat:tg.seat,week:S.week,season:S.season,html,at:Date.now(),seg:typeof LQ!=='undefined'&&LQ?LQ.k:null};(TKO.pushSide?TKO.pushSide(tg.code,'live',v):TKO.push(tg.code,{live:v})).catch(()=>{})};
 if(!html||now)return send();FEED_T=setTimeout(send,Math.max(150,FEED_HOLD-Date.now()))}
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('#modal .choice');if(!b||b.disabled)return;
 try{if(typeof LIVE==='undefined'||!LIVE||!tvFeedTurn())return;const body=b.closest('.sbody');if(!body)return;
  const all=[...body.querySelectorAll('.choice')],i=all.indexOf(b);if(i<0)return;const c=body.cloneNode(true);
  c.querySelectorAll('.choice').forEach((x,j)=>x.classList.add(j===i?'picked':'unpicked'));
  const key=(b.querySelector('.key')||{}).textContent||'';const txt=((b.querySelector('.key+div')||b).textContent||'').trim();
  partyFeed(c.innerHTML,true);FEED_HOLD=Date.now()+PICK_HOLD;FEED_PICK={k:key.trim(),t:txt.slice(0,160)}}catch(err){console.warn(err)}},true);
function partyLocked(){if(partyMyTurn())return false;
 toast(S.phase==='draft'?`${nameOf(onClock())} is on the clock.`:S.phase==='rookies'?"You're ready — waiting on the others.":partyRvMine()?'Your show is up on the TV — tap Reveal my show in the banner.':'Your card is locked in — eyes on the TV! (Unlock it from the banner to make changes.)');return true}
function partyLockCard(){const o=S.online;o.booked=o.booked||{};o.booked.p=true;const sh=curShow();const left=partyWaiting();
 save();render();
 if(!left.length)return toast("You're the last one in — the week is on the TV!");
 openModal(`<i class="mp-ok" hidden></i><div class="h mhd">Locked in ✓</div><p>Your ${esc(sh.ppv?sh.name:sh.mine)} card is in. Waiting on <b>${left.map(esc).join(', ')}</b>.</p><p class="muted">Once everyone's in, the week airs and each GM taps to reveal their show on the TV.</p><button class="btn" onclick="closeModal()">Got it</button>`)}
function partyUnlock(){if(!S||S.phase!=='season'||!partyOn()||!S.online.booked||!S.online.booked.p)return;S.online.booked.p=false;save();render();toast('Unlocked — make your changes, then lock in again.')}
function partyBanner(){const o=S.online;let t;
 if(S.phase==='rookies')t=o.rk&&o.rk.p?`✅ You're ready — waiting on ${esc(partyWaiting().join(', '))}`:'🟡 Create wrestlers, then continue to the draft';
 else if(S.phase==='draft')t=onClock()==='p'?"🟡 You're on the clock!":`⏳ ${esc(nameOf(onClock()))} is picking`;
 else if(S.phase==='season'&&partyRvMine())t=`📺 Your show is up on the TV! <a href="#" onclick="partyRvGo();return false" style="color:var(--gold2)">Reveal my show</a>`;
 else if(S.phase==='season'){const w=partyWaiting();t=o.booked&&o.booked.p?`✅ Locked in${w.length?' — waiting on '+esc(w.join(', ')):''} · <a href="#" onclick="partyUnlock();return false" style="color:var(--gold2)">Unlock</a>`:`🟡 Book your show${w.length>1?' — still booking: '+esc(w.filter(x=>x!==S.gm).join(', ')):' — everyone else is locked in!'}`}
 else t='🏁 Season over — anyone can start the next one';
 return `<div class="mpbar ${partyMyTurn()?'on':''}">📺 <span><b>${t}</b><br><span class="muted tiny">Party night · league ${esc(LMP.code)}${MP_PENDING?(navigator.onLine?' · 📡 syncing…':' · 📡 waiting for a connection'):''} · <a href="#" onclick="partyToggleForm();return false" style="color:var(--gold2)">end party night</a></span></span></div>`}
function partyOfficeCard(){if(!ON()||!LMP)return '';const on=partyOn();
 return `<div class="card"><div class="h small">📺 Party night</div>${on?`<p class="muted" style="margin-top:0">Party night is <b class="gold">on</b>.</p>`:`<p class="muted" style="margin-top:0">Everyone in the same room? Book at once and reveal your shows on the TV — same league, same save.</p>`}
 <p class="muted tiny">On the TV: open the game, tap <b>Show a league on this screen</b> and enter <b class="gold">${esc(LMP.code)}</b>.</p>
 <button class="btn ${on?'sec':''}" onclick="partyToggleForm()">${on?'End party night':'📺 Start party night'}</button></div>`}
/* v259: one tap from the home screen into party night — no trip to the Office, no confirm screen. The code for the TV is right on the button. */
function partyQuick(){if(!ON()||!LMP||partyOn()||!S||S.phase==='over')return '';
 return `<button class="card otool pqk" onclick="partySet(true);toast('Party night is on — open the game on the TV and enter ${esc(LMP.code)}.')"><span class="oti">📺</span><span class="ott"><b>Start party night</b><span>Everyone books at once · TV code <b class="gold">${esc(LMP.code)}</b></span></span><span class="otc">›</span></button>`}
function partyToggleForm(){if(!ON()||!LMP)return;const on=partyOn();const sim=S.phase==='season';
 openModal(on?`<div class="h mhd">End party night?</div><p>${sim?'Everyone goes back to booking on their own phone, and the week airs when the last GM locks in.':`The league goes back to taking turns from right here. Anyone who hasn't ${S.phase==='rookies'?'finished creating wrestlers':'locked in'} yet takes their turn whenever they like, with turn alerts as usual.`}</p><button class="btn" onclick="partySet(false)">End party night</button><button class="btn ghost" onclick="closeModal()">Keep partying</button>`
  :`<div class="h mhd">📺 Start party night?</div><p>Everyone in the room books at once, then each GM reveals their show on the TV in turn. Same league and save — end it whenever you like.</p><p class="muted">Put the league on a TV: open the game there, tap <b>Show a league on this screen</b> and enter <b class="gold">${esc(LMP.code)}</b>.</p><button class="btn" onclick="partySet(true)">Start party night</button><button class="btn ghost" onclick="closeModal()">Cancel</button>`)}
function partySet(on){/* never close the draft-day opening: it's still playing */if(!(typeof XR_INTRO!=='undefined'&&XR_INTRO))closeModal();if(!ON()||!LMP)return;if(!mpAvail()||!navigator.onLine)return toast('You need a connection to change party night.');
 const o=S.online;o.party=!!on;o.booked=o.booked||{};o.rk=o.rk||{};
  if(on){news(`📺 Party night! ${localSeats().map(nameOf).join(', ')} are booking together.`);o.msg='';delete o.lv;delete o.live}
 else{/* back to taking turns: whoever is next in line (and hasn't gone yet) is up */
  if(S.phase==='rookies'){const n=localSeats().find(k=>!o.rk[k]);if(n)o.turn=n}
  else if(S.phase==='draft')o.turn=onClock();
  else if(S.phase==='season'){/* locked-in cards stay locked; everyone else books on their own phone */
   delete o.live;delete o.lv;delete o.rv;
   const n=(o.order&&o.order.length?o.order:bookingOrder()).find(k=>!o.booked[k]);if(n)o.turn=n}
  delete o.sim;news('📺 Party night is over — back to booking on your own phones.');o.msg='Party night is over — book your show whenever you like.'}
 save();mpPush();render();toast(on?'📺 Party night is on!':'Party night is over — book on your own phones.')}

/* ===================== the TV ===================== */
function partySetupCard(){return `<div class="card"><div class="h small">📺 Party night</div><div class="muted tiny" style="margin:2px 0 8px">Same room, big screen: everyone books on their phone, results play on the TV. Start party night from any GM's phone.</div><button class="btn sec" onclick="tvForm()">Show a league on this screen</button></div>`}
function tvForm(code){if(!mpAvail())return mpNeedSetup();openModal(`<div class="h mhd">📺 Show a league on this screen</div><p class="muted">This screen becomes the league's TV. It doesn't take a seat, and your own games here are kept.</p>
 <label>League code</label><input id="tvCode" maxlength="6" autocapitalize="characters" value="${esc(code||(LMP&&ON()?LMP.code:''))}" placeholder="ABC123" style="text-transform:uppercase;letter-spacing:6px;font-size:24px;text-align:center">
 ${fsCan()?'<p class="muted tiny">This screen goes full screen. Press <b>F</b> or tap ⛶ to switch.</p>':'<p class="muted tiny">This browser can\'t go full screen. For the best TV, open the game in a laptop or smart-TV browser hooked up to the TV, or screen-mirror this device.</p>'}<button class="btn mt" onclick="tvGo()">Put it on the TV</button><button class="btn ghost" onclick="closeModal()">Cancel</button>`)}
function tvGo(){const code=($('#tvCode').value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(!/^[A-Z0-9]{6}$/.test(code))return toast('League codes look like ABC123.');tvFull(true);closeModal();tvStart(code)}
/* v127: real full screen on the TV — goes full screen when you put a league on it (and with the ⛶ button or the F key);
   the controls and cursor hide until the mouse moves */
function fsEl(){return document.fullscreenElement||document.webkitFullscreenElement||null}
function fsCan(){const e=document.documentElement;return !!(e.requestFullscreen||e.webkitRequestFullscreen)&&!!(document.fullscreenEnabled||document.webkitFullscreenEnabled)}
function tvFull(on){if(!fsCan())return;if(on===undefined)on=!fsEl();if(on===!!fsEl())return;
 try{if(on){const e=document.documentElement;const p=(e.requestFullscreen||e.webkitRequestFullscreen).call(e,{navigationUI:'hide'});if(p&&p.catch)p.catch(()=>{})}
  else{const p=(document.exitFullscreen||document.webkitExitFullscreen).call(document);if(p&&p.catch)p.catch(()=>{})}}catch(e){}}
function fsSync(){document.body.classList.toggle('fs',!!fsEl());const b=document.getElementById('fsBtn');if(b)b.textContent=fsEl()?'Exit full screen':'⛶ Full screen';tvMove()}
let TVMOVE_T=null;
function tvMove(){if(!document.body.classList.contains('tv'))return;document.body.classList.add('tvmove');clearTimeout(TVMOVE_T);TVMOVE_T=setTimeout(()=>document.body.classList.remove('tvmove'),2500)}
document.addEventListener('fullscreenchange',fsSync);document.addEventListener('webkitfullscreenchange',fsSync);
['mousemove','pointerdown','touchstart'].forEach(ev=>document.addEventListener(ev,tvMove,{passive:true}));
document.addEventListener('keydown',e=>{if(!TV||e.ctrlKey||e.metaKey||e.altKey||/input|textarea|select/i.test((e.target&&e.target.tagName)||''))return;if(e.key==='f'||e.key==='F'){e.preventDefault();tvFull()}})
function tvStart(code){if(S&&!ON())saveLocal();if(typeof leaveLeagueView==='function')leaveLeagueView();
 TV={code,unsub:null,rev:0,seen:null,reveal:null,status:'connecting'};S=null;LS.set(TV_KEY,code);tab='home';render();tvConnect()}
function tvConnect(){if(!TV)return;if(TV.unsub){TV.unsub();TV.unsub=null}if(TV.sideUnsub){TV.sideUnsub();TV.sideUnsub=null}
 if(!window.TKO||!TKO.ready)return;
 TV.unsub=TKO.listen(TV.code,tvIncoming,()=>{if(!TV)return;TV.status='missing';render()});
 if(TKO.listenSide)TV.sideUnsub=TKO.listenSide(TV.code,tvSide);partyWake();
 /* v265: pick up a new version as soon as a league goes on the TV */
 try{if('serviceWorker' in navigator)navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{})}catch(e){}}
/* v262: the TV feed now has its own little document (see online.js pushSide); the league document still carries it for
   phones on older versions or before the rules are published, so the TV uses whichever is newer */
function tvPickFeed(){const a=TV.mainFeed,b=TV.side&&TV.side.live;TV.feed=!a?(b||null):!b?a:((b.at||0)>=(a.at||0)?b:a)}
function tvFeedBeatsReveal(){if(TV.reveal&&TV.feed&&TV.feed.html&&S&&TV.feed.week===S.week&&S.online&&S.online.live){if(TV.reveal.t)clearTimeout(TV.reveal.t);TV.reveal=null;tvSeenNow()}}
function tvSide(sd){if(!TV)return;TV.side=sd||null;if(!S)return;tvPickFeed();tvFeedBeatsReveal();try{if(sd&&window.lrfTake)lrfTake(sd)}catch(e){console.warn(e)}tvRefresh()}
function tvIncoming(d){if(!TV||!d||!d.state)return;if((d.rev||0)<TV.rev&&S)return;
 let st;try{st=JSON.parse(d.state)}catch(e){return}delete st._view;viewFor(st,'s0');dataUpdate(st);ensureTraits(st);
 S=st;TV.rev=d.rev||0;TV.status='on';TV.n=d.n||nSeats();TV.mainFeed=d.live||null;tvPickFeed();
 const nm=d.names||{},sh=d.shows||{};S.names=S.names||{};for(const k in nm)if(nm[k])S.names[localKey(k)]=nm[k];S.gm=S.names.p||S.gm;
 if(S.online){S.online.show=S.online.show||{};for(const k in sh)if(sh[k])S.online.show[localKey(k)]=cleanShow(sh[k]);if(typeof brApply==='function')brApply(d.brands)}
 const k=S.last?(S.last.season||S.season)*100+S.last.week:0;
 /* v610: a TV that reloads (a tap of F5, the PC waking from sleep) picks up where it left off: a week whose reveal it hadn't
    finished still plays, instead of being skipped as already seen */
 if(TV.seen===null){const sv=tvSeenGet();TV.seen=sv!=null&&sv<k?sv:k;if(TV.seen===k)tvSeenSave(k)}
 if(k>TV.seen){TV.seen=k;if(TV.reveal&&TV.reveal.t)clearTimeout(TV.reveal.t);TV.reveal={key:S.last.season+'-'+S.last.week,pi:0}}
 /* a GM started their live segment: that beats replaying last week */
 tvFeedBeatsReveal();
 tvRefresh()}
const TV_SEEN='tksim_tv_seen';
/* the last week whose reveal this TV finished, kept for a few hours (one party night) */
function tvSeenGet(){try{const v=JSON.parse(LS.get(TV_SEEN)||'null');return v&&TV&&v.code===TV.code&&Date.now()-v.at<6*3600e3?v.k:null}catch(e){return null}}
function tvSeenSave(k){if(TV)LS.set(TV_SEEN,JSON.stringify({code:TV.code,k,at:Date.now()}))}
function tvSeenNow(){if(TV&&TV.seen!=null)tvSeenSave(TV.seen)}
function tvEnd(){if(!confirm('Take the league off this screen?'))return;tvStop()}
function tvStop(){tvFull(false);document.body.style.zoom='';document.body.style.removeProperty('--tvz');if(TV){if(TV.unsub)TV.unsub();if(TV.sideUnsub)TV.sideUnsub();if(TV.reveal&&TV.reveal.t)clearTimeout(TV.reveal.t)}TV=null;LS.del(TV_KEY);document.body.classList.remove('tv');{const ap=document.getElementById('app');if(ap)delete ap.dataset.tvk}
 S=null;try{const a=JSON.parse(LS.get('tksim_active')||'null');const g=a&&LS.get('tksim_game_'+a.code);if(g){LMP={code:a.code,me:a.me,key:a.key};S=JSON.parse(g)}}catch(e){LMP=null}
 if(!S)S=load();if(S){dataUpdate(S);ensureTraits(S);econMigrate(S);feudInit(S);if(!ON())showMigrate()}closeModal();tab='home';ANIM=true;render();if(ON())mpConnect()}
function tvReplay(){if(!TV||!S||!S.last)return;TV.reveal={key:S.last.season+'-'+S.last.week,pi:0};render()}
let WAKE=null;
async function partyWake(){try{if(TV&&'wakeLock' in navigator&&document.visibilityState==='visible'&&!WAKE){WAKE=await navigator.wakeLock.request('screen');WAKE.addEventListener('release',()=>{WAKE=null})}}catch(e){}}
/* resume the TV after a reload, and open the join form from a ?join=CODE link */
function tvBoot(){const q=new URLSearchParams(location.search).get('join');
 const c=LS.get(TV_KEY);if(c&&/^[A-Z0-9]{6}$/.test(c)){if(typeof LMP!=='undefined')LMP=null;S=null;TV={code:c,unsub:null,rev:0,seen:null,reveal:null,status:'connecting'};return true}
 if(q){history.replaceState(null,'',location.pathname);const c=q.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
  /* a league this device already plays opens straight away; anyone else gets the join form with the code filled in */
  setTimeout(()=>{if(typeof mpGames==='function'&&mpGames().some(g=>g.code===c)){if(!(LMP&&LMP.code===c))mpOpen(c)}else if(typeof mpJoinForm==='function')mpJoinForm(c)},300)}
 return false}

function tvRefresh(){if(!TV)return;const R=TV.reveal;if(R&&document.getElementById('rv')&&R.built===R.key+':'+R.pi)return;render()}
function tvHeader(){const st=TV.status==='on'?'':TV.status==='missing'?'<span class="tv-warn">No league with that code</span>':'<span class="tv-warn">📡 Connecting…</span>';
 return `<header class="top tv-top">${brandHtml()}<div class="hud">${st}<span class="hudc">LEAGUE <b>${esc(TV.code)}</b></span>${S&&S.last?'<button class="mini" onclick="tvReplay()">Replay last week</button>':''}${window.SFX?`<button class="mini" onclick="SFX.tvToggle()">${SFX.tvMuted()?'🔇 Sound off':SFX.ready()?'🔊 Sound on':'🔊 Tap for sound'}</button>`:''}${fsCan()?`<button class="mini" id="fsBtn" onclick="tvFull()">${fsEl()?'Exit full screen':'⛶ Full screen'}</button>`:''}<button class="mini" onclick="tvEnd()">Exit TV</button></div></header>`}
function tvJoinUrl(){return location.href.split(/[?#]/)[0]+'?join='+TV.code}
function tvShortUrl(){return location.href.split(/[?#]/)[0].replace(/^https?:\/\//,'').replace(/index\.html$/,'').replace(/\/$/,'')}
function tvQR(){try{const q=qrcode(0,'M');q.addData(tvJoinUrl());q.make();return q.createSvgTag({cellSize:6,margin:2,scalable:true})}catch(e){return ''}}
/* v146: big screens. The TV layout is designed for a 1920×1080 picture; a PC driving a 4K TV at 100% Windows scaling reports
   3840×2160, which left everything half-size in a strip down the middle. Scale the whole TV view up to fill the screen
   (same proportions as 1080p at every size). 150%/200% scaling and 1080p TVs come out at 1× and are unchanged. */
function tvScale(){const z=TV?Math.max(1,Math.min(innerWidth/1920,innerHeight/1080)):1;const v=z>1.02?String(Math.round(z*100)/100):'';
 if(v&&window.vuStart)vuStart();if(document.body.style.zoom!==v){document.body.style.zoom=v;document.body.style.setProperty('--tvz',v||'1')}}
addEventListener('resize',()=>{try{tvScale()}catch(e){}});
/* v242: shrink an element (CSS zoom) step by step until the TV picture needs no scrolling */
/* how far the element's bottom runs past the bottom of the TV picture (CSS px in the page's zoomed space; the 24px keeps clear of Skip) */
function tvPast(el){const bz=+(document.body.style.zoom||1),r=el.getBoundingClientRect();return r.height&&r.bottom>innerHeight-24*bz}
/* v304: same steps as before (0.04 down from max, never below min), found by halving instead of one at a time — each check is
   a full layout, and the old walk could take 20 of them in a single frame right as a reveal animated in */
function tvFit(el,max,min,prop){if(!el)return;max=max||1;min=min||.7;const set=z=>prop?el.style.setProperty(prop,z.toFixed(2)):(el.style.zoom=z===1?'':z.toFixed(2));
 const K=Math.max(0,Math.ceil((max-min-.001)/.04)),at=k=>Math.max(min,max-k*.04);set(max);if(!K||!tvPast(el))return;
 let lo=1,hi=K;while(lo<hi){const m=(lo+hi)>>1;set(at(m));if(tvPast(el))lo=m+1;else hi=m}set(at(lo))}
/* v264: while a GM is live, each new screen from their phone used to rebuild the whole TV page — every photo reloaded and
   the sheet jumped back to full size before shrinking to fit, so it flashed between every choice. Now only what changed on
   the sheet is swapped (tvMorph), the photos and everything else stay put, and the size only steps down when it must. */
function tvMorph(el,html){const t=document.createElement('template');t.innerHTML=html;tvMorphKids(el,t.content)}
/* nodes other scripts add after a render (cards.js homeDeco's .tchome card fans) are left where they are */
function tvMorphKids(a,b){const A=[...a.childNodes].filter(n=>!(n.nodeType===1&&n.classList.contains('tchome'))),B=[...b.childNodes];
 B.forEach((n,i)=>{const o=A[i];if(!o){a.appendChild(n);return}
  if(o.nodeType!==n.nodeType||o.nodeName!==n.nodeName||(n.nodeType===1&&n.nodeName==='IMG'&&o.getAttribute('src')!==n.getAttribute('src'))){a.replaceChild(n,o);return}
  if(n.nodeType===3||n.nodeType===8){if(o.nodeValue!==n.nodeValue)o.nodeValue=n.nodeValue;return}
  if(o.isEqualNode(n))return;
  if(o.id==='lrf'&&n.id==='lrf')return;
  [...o.attributes].forEach(x=>{if(!n.hasAttribute(x.name))o.removeAttribute(x.name)});[...n.attributes].forEach(x=>{if(o.getAttribute(x.name)!==x.value)o.setAttribute(x.name,x.value)});
  tvMorphKids(o,n)});
 for(let i=A.length-1;i>=B.length;i--)A[i].remove()}
function tvLiveUpdate(){const ls=document.querySelector('.tv-live-sheet'),f=TV.feed,now=partyLiveNow();if(!ls||!f||!f.html||!now||f.seat!==canonKey(now)||f.week!==S.week||ls.dataset.seat!==f.seat)return false;
 /* v351: a new segment starts at full size again (the sheet used to only ever shrink, so the main event came up smallest) */
 if(f.seg!=null&&ls.dataset.seg!==String(f.seg))return false;
 tvMorph(ls,tvSafe(f.html));
 /* keep the size steady: shrink only if it no longer fits */
 const sd=!!ls.querySelector('.sdw'),z=+(ls.style.getPropertyValue('--lz')||1.5);if(tvPast(ls))tvFit(ls,z,sd?.7:1,'--lz');if(sd)TV.sdz=+(ls.style.getPropertyValue('--lz')||z);return true}
function tvRender(){document.body.classList.add('tv');tvScale();const app=$('#app');
 if(!TV.reveal&&S&&S.online&&S.online.live&&partyLiveNow()&&document.querySelector('.tv-live-sheet')&&tvLiveUpdate())return;
 if(TV.reveal&&S&&S.last){if(document.getElementById('rv')&&TV.reveal.built===TV.reveal.key+':'+TV.reveal.pi)return;app.innerHTML=tvHeader()+`<main class="tv-main">${tvRevealHtml()}</main>`;app.dataset.tvk='rv';tvRevealRun();return}
 let body,kind;
 if(!S){body=tvWaiting();kind='wait'}else if(Object.values(S.names||{}).filter(Boolean).length<nSeats()){body=tvLobby();kind='lobby'}else if(S.phase==='rookies'){body=tvRookies();kind='rookies'}else if(S.phase==='draft'){body=tvDraft();kind='draft'}else if(S.phase==='over'){body=tvOver();kind='over'}else if(S.online&&S.online.live&&partyLiveNow()){body=tvLive();kind='live'}else{body=tvWeek();kind='week'}
 /* v304: every save from any phone used to rebuild the whole TV page — the "Locked in" card piles slammed in again, the
    booking piles' bob restarted, photos reloaded. When the screen is the same kind as the one already up, only what changed
    is swapped (tvMorph), so running animations carry on and new ones play just for what's new. The locker-room feed keeps
    its own live box (feed.js draws it). The live sheet keeps its own path below. */
 const html=tvHeader()+`<main class="tv-main">${body}</main>`;
 if(kind!=='live'&&app.dataset.tvk===kind&&app.querySelector('main.tv-main'))tvMorph(app,html);else app.innerHTML=html;
 app.dataset.tvk=kind;
 if(kind==='over'){const mn=app.querySelector('main.tv-main');if(mn)requestAnimationFrame(()=>tvFit(mn,1,.7))}
 const ls=document.querySelector('.tv-live-sheet');if(ls){if(ls.dataset.seg!==TV.lseg){TV.lseg=ls.dataset.seg;TV.sdz=0}
  /* v251: a promo showdown may shrink further on a small TV, and keeps one size for the whole promo instead of
     growing and shrinking page by page (it only ever steps down) */
  const sd=!!ls.querySelector('.sdw'),mn=sd?.7:1,keep=()=>{if(!sd){TV.sdz=0;return}const z=+(ls.style.getPropertyValue('--lz')||1.5);if(TV.sdz&&TV.sdz<z)ls.style.setProperty('--lz',TV.sdz.toFixed(2));else TV.sdz=z};
  tvFit(ls,1.5,mn,'--lz');keep();setTimeout(()=>{if(ls.isConnected&&tvPast(ls)){tvFit(ls,+(ls.style.getPropertyValue('--lz')||1.5),mn,'--lz');keep()}},600)}}
function tvWaiting(){return `<div class="tv-title center"><div class="kicker"><i></i>League ${esc(TV.code)}</div><div class="hero-t tv-hero">${TV.status==='missing'?'No league<br>found':'Tuning in…'}</div><p class="muted">${TV.status==='missing'?'Double-check the code (it\'s in the ⚙️ Game menu on any GM\'s phone).':(window.TKO&&TKO.ready?'Connecting to the league.':'Waiting for online play to load. This screen needs an internet connection.')}</p>${TV.status==='missing'?'<button class="btn tv-go" onclick="tvStop();tvForm()">Try another code</button>':''}</div>`}
/* v351: leagues book at the same time (v388: always) */
function tvPartyTag(){return S.online&&S.online.party?'📺 Party night':tvTurns()?'Taking turns':'League week'}
function tvTurns(){return !!(S.online&&!S.online.party&&S.phase==='season'&&!simOn())}
function tvLobby(){const n=nSeats(),names=localSeats();
 return `<div class="tv-lobby"><div class="tv-join"><div class="kicker"><i></i>League ${esc(TV.code)} · ${n} GMs</div><div class="hero-t tv-hero">Grab your<br>phones</div>
 <ol class="tv-steps"><li>Open <b>${esc(tvShortUrl())}</b></li><li>Tap <b>Join a league</b></li><li>Enter the code</li></ol><div class="tv-code" style="letter-spacing:.06em">${esc(TV.code)}</div></div>
 <div class="tv-qr">${tvQR()}<div class="muted center">Or scan to join</div></div></div>
 <div class="tv-players">${names.map(k=>S.names&&S.names[k]?`<div class="tv-pl on"><b>${esc(nameOf(k))}</b><span>${brName(k,showNames()[k]||'')}</span></div>`:`<div class="tv-pl"><b>Open seat</b><span>Waiting for a GM…</span></div>`).join('')}</div>`}
function tvRookies(){const o=S.online;const made=Object.values(S.w).filter(w=>w.cw).length;const party=o.party;
 return `<div class="tv-title"><div class="kicker"><i></i>Before the draft · ${tvPartyTag()}</div><div class="hero-t tv-hero">Create your<br>wrestlers</div><p class="muted">Everyone's building original wrestlers on their phones. The draft starts when every GM is ready.${made?` <b class="gold">${made} created so far.</b>`:''}</p></div>
 <div class="tv-players">${localSeats().map(k=>`<div class="tv-pl on ${(o.rk||{})[k]?'ok':''}"><b>${esc(nameOf(k))}</b><span>${(o.rk||{})[k]?'✅ Ready for the draft':'✏️ Creating…'}</span></div>`).join('')}</div>`}
function tvDraft(){const d=S.draft,oc=onClock(),L=d.last&&S.w[d.last],ks=localSeats();
 const col=k=>{const l=draftRoster(k),m=l.filter(w=>w.g==='M').length;
  return `<div class="tv-col ${k===oc?'oc':''}"><h3>${esc(nameOf(k))}</h3><div class="cs">${l.length} picked · ${m}M / ${l.length-m}W${d.cap?` · ${money(capRoom(k))} cap room`:''}${S.online&&S.online.auto&&S.online.auto[k]?' · 🤖 auto':''}${k===oc?' · <b class="gold">on the clock</b>':''}</div>
  <div class="tv-rows">${l.length?l.map(w=>`<div class="tv-r ${w.al==='f'?'fc':'hl'} ${w.id===d.last?'new':''}"><i></i><span class="k">${w.drr?'R'+w.drr:'★'}</span><span class="n">${esc(w.name)}</span>${tvRmp(w)}</div>`).join(''):'<div class="muted">No picks yet</div>'}</div></div>`};
 return `<div class="tv-dtop"><div class="tv-title"><div class="kicker"><i></i>The Draft · Round ${d.round} of ${d.rounds}</div><div class="tv-sub">On the clock</div><div class="hero-t tv-hero tv-clock">${esc(nameOf(oc))}</div></div>
 ${L?`<div class="tv-last">${wcard(L,{on:''})}<div><div class="tv-sub">Just picked</div><b>${esc(L.name)}</b><div class="muted">${esc(nameOf(L.own))} · ${L.al==='f'?'Face':'Heel'}</div><div class="muted tiny" style="opacity:.75">${fgWord(L)}</div></div></div>`:''}</div>
 <div class="tv-board${ks.length>2?' many':''}" style="--n:${ks.length}">${ks.map(col).join('')}</div>`}
/* v351: the draft board shows Ring / Mic / Pop like the cards (v344), best stat in white, instead of one overall */
function tvRmp(w){const v=[['R',w.ring],['M',w.mic],['P',w.pop]].map(([l,x])=>[l,Math.round(x||0)]);const hi=Math.max(...v.map(x=>x[1]));const one=v.filter(x=>x[1]===hi).length===1;
 return `<span class="o rmp">${v.map(([l,x])=>`<span${one&&x===hi?' class="hi"':''}><i>${l}</i>${x}</span>`).join('')}</span>`}
function tvStandings(){const l=localSeats().slice().sort((a,b)=>S.fans[b]-S.fans[a]);
 return `<div class="card"><div class="h small">Standings</div>${l.map((k,i)=>`<div class="tv-row"><span>${['🥇','🥈','🥉','4.'][i]} <b>${esc(nameOf(k))}</b> <span class="muted tiny">${brName(k,showNames()[k]||'')}</span></span><span><b class="gold">${fmtFans(S.fans[k])}</b> <span class="muted">fans</span></span></div>${typeof fbBar==='function'?fbBar(k):''}`).join('')}${typeof fbLegend==='function'?fbLegend():''}</div>`}
function tvWeek(){const sh=curShow(),o=S.online;const v=venueOf();const party=o.party;
 const pairs=pairings(S.week,nSeats());
 const gm=s=>{const k=localKey(s),lk=(o.booked||{})[k],up=tvTurns()&&o.turn===k;return `<div class="tv-gm ${lk?'lk':''}${typeof lrfSeat==='function'&&lrfSeat()===s?' office':''}" data-seat="${s}"><div class="tv-show">${sh.ppv?esc(sh.name):brName(k,showNames()[k]||'')}</div><b>${esc(nameOf(k))}</b><div class="tv-lock">${lk?'✅ Locked in':up?'🟡 Booking now':tvTurns()?'⏳ Waiting for their turn':'✏️ Booking…'}</div></div>`};
 return `<div class="tv-grid"><div><div class="card showcard ${sh.ppv?'ppv':''} tv-poster"><div class="wm">${esc(sh.ppv?sh.name:v[1].split(',')[0])}</div><div class="kicker"><i></i>Week ${S.week} of ${SEASON}${sh.ppv?' · Pay-per-view':' · Ratings war'} · ${tvPartyTag()}</div><div class="showname">${esc(sh.ppv?sh.name:'Week '+S.week)}</div><div class="venue">${sh.ppv?'<b>Live on pay-per-view</b>':`<b>${esc(v[0])}</b> · ${esc(v[1])}`}</div></div>
 <div class="tv-match">${allIn()?`<div class="tv-pair tv-all" style="grid-template-columns:repeat(${nSeats()-1},minmax(0,1fr) auto) minmax(0,1fr)">${seatIds().map((k,i)=>(i?'<div class="vs">VS</div>':'')+gm(k)).join('')}</div>`:pairs.map(([a,b])=>b?`<div class="tv-pair">${gm(a)}<div class="vs">VS</div>${gm(b)}</div>`:`<div class="tv-pair bye">${gm(a)}<div class="tv-byetag">Bye week — airs solo</div></div>`).join('')}</div>
 <p class="muted center">${party?'Book on your phones — the results play here.':'Party night is off. Start it from any GM\'s Home screen.'}</p>${typeof lrfHtml==='function'?lrfHtml():''}</div>
 <div>${tvStandings()}${typeof fbTvCard==='function'?fbTvCard():''}<div class="card"><div class="h small">The Wire</div>${(typeof wireNews==='function'?wireNews():S.news).slice(-6).reverse().map(n=>`<div class="news"><span class="muted">W${n.w}</span> ${esc(n.t)}</div>`).join('')}</div></div></div>`}
/* a GM is live: show exactly what's on their phone — the scene, the choices, then how the call played out */
function tvSafe(html){const t=document.createElement('template');t.innerHTML=String(html||'');
 t.content.querySelectorAll('script,iframe,object,embed,link,meta,style,form,input,textarea,select').forEach(e=>e.remove());
 t.content.querySelectorAll('*').forEach(e=>{[...e.attributes].forEach(a=>{const n=a.name.toLowerCase(),v=String(a.value).trim().toLowerCase();if(n.startsWith('on')||((n==='href'||n==='src'||n==='xlink:href')&&(v.startsWith('javascript:')||v.startsWith('data:text'))))e.removeAttribute(a.name)})});
 t.content.querySelectorAll('img[data-ph]:not([src])').forEach(e=>{const w=S&&S.w&&S.w[e.dataset.ph];if(!w){e.remove();return}
  const x=document.createElement('template');x.innerHTML=typeof portrait==='function'?portrait(w):'';e.replaceWith(x.content)});
 return t.innerHTML}
function tvLive(){const o=S.online,now=partyLiveNow(),lv=o.lv||{},f=TV.feed;const sh=curShow();
 const mine=f&&f.html&&f.seat===canonKey(now)&&f.week===S.week&&f.season===S.season;
 return `<div class="tv-grid"><div><div class="tv-title"><div class="kicker"><span class="live-tag">LIVE</span> Week ${S.week} · ${esc(sh.ppv?sh.name:showNames()[now]||'')}</div><div class="hero-t tv-hero tv-clock" style="font-size:clamp(40px,4.6vw,96px)!important">${esc(nameOf(now))}</div></div>
 ${mine?`<div class="tv-live-sheet" data-seat="${esc(f.seat)}" data-seg="${f.seg==null?'':esc(String(f.seg))}">${tvSafe(f.html)}</div>`:`<div class="card center"><div class="big">📱 Waiting for ${esc(nameOf(now))} to start their show…</div></div>`}</div>
 <div><div class="card"><div class="h small">Going live tonight</div>${(o.live.order||[]).map(k=>`<div class="tv-row"><b class="${k===now?'gold':''}">${esc(nameOf(k))}</b><span class="muted">${lv[k]?'✅ Done':k===now?'🔴 Live now':'Up next'}</span></div>`).join('')}</div>${tvStandings()}</div></div>`}
function tvOver(){const l=localSeats().slice().sort((a,b)=>S.fans[b]-S.fans[a]);
 return `<div class="tv-title center"><div class="kicker"><i></i>Season ${S.season} complete</div><div class="hero-t tv-hero">${esc(nameOf(l[0]))}<br>wins!</div></div>${tvStandings()}
 ${S.awards?tvAwards(S.awards):S.best?`<div class="card center"><div class="muted">Match of the year</div><div class="big">${esc(S.best.t)} <span class="stars">${stars(S.best.s)}</span></div><div class="muted">${esc(S.best.show)} · Week ${S.best.w}</div></div>`:''}
 <p class="muted center">Start Season ${S.season+1} from any GM's phone.</p>`}

/* v351: the year-end awards on the TV, the same ones every phone gets (season.js seasonAwards) */
function tvAwards(A){const nm=id=>S.w[id]?esc(S.w[id].name):'?';const gm=b=>b?`<span class="tva-gm">${esc(nameOf(b))}</span>`:'';
 const tile=(i,t,body,sub)=>`<div class="tva"><div class="tva-k">${i} ${esc(t)}</div><div class="tva-n">${body}</div>${sub?`<div class="tva-s">${sub}</div>`:''}</div>`;
 const own=id=>S.w[id]&&S.w[id].own;
 const tiles=A.list.map(x=>tile(x.i,x.t,`${nm(x.id)} ${gm(x.own)}`,esc(x.why||'')));
 if(A.tag)tiles.push(tile('🤝','Tag Team of the Year',`${A.tag.ids.map(nm).join(' & ')} ${gm(own(A.tag.ids[0]))}`,`${A.tag.n} wins together`));
 if(A.feud)tiles.push(tile('🔥','Feud of the Year',`${nm(A.feud.a)} vs ${nm(A.feud.b)}`,`Peaked at ${Math.round(A.feud.pk)} heat · ${esc(A.feud.how)}`));
 if(A.motY)tiles.push(tile('⭐','Match of the Year',`${esc(A.motY.t)}`,`<span class="stars">${stars(A.motY.s)}</span>${A.motY.show?` · ${esc(A.motY.show)}`:''}`));
 if(A.poty)tiles.push(tile('🎤','Promo of the Year',`${esc(A.poty.t)}`,`<span class="stars">${stars(A.poty.s)}</span>`));
 return `<div class="card"><div class="h small">🏆 Season ${A.s} awards</div><div class="tva-grid">${tiles.join('')}</div></div>`}

/* ---------- the reveal: each show's segments, side by side, one at a time ---------- */
function tvRevealPairs(){const L=S.last;return (L.pairs||[{blocks:L.blocks,ratings:L.ratings,fans:L.fans,hourWin:L.hourWin}])}
function tvRevealHtml(){const L=S.last,R=TV.reveal,pairs=tvRevealPairs(),pr=pairs[R.pi];R.built=R.key+':'+R.pi;
 if(tvTwOk(pr))return tvTwHtml(L,R,pr,pairs);
 const cols=pr.blocks.filter(b=>b.brand!=='x'),x=pr.blocks.find(b=>b.brand==='x');
 const col=(b,ci)=>`<div class="rv-col"><div class="rv-hd"><div class="rv-show">${esc(b.label)}</div><div class="rv-run" id="rvr${ci}">—</div></div>${b.segs.map((s,si)=>`<div class="rv-seg" id="rv-${ci}-${si}" data-st="${s.stars}"><div class="muted tiny">${si===b.segs.length-1?'<b class="gold">MAIN EVENT</b> · ':''}${esc(s.sub)}</div><div class="rv-txt">${esc(s.txt)}</div><div class="rv-stars">${starMeter(s.stars)}</div>${s.notes.slice(0,3).map(n=>`<div class="note">${esc(n)}</div>`).join('')}</div>`).join('')||'<div class="muted">Nothing aired.</div>'}</div>`;
 const ks=Object.keys(pr.ratings);const best=ks.slice().sort((a,b)=>pr.ratings[b]-pr.ratings[a])[0];const many=ks.length>2,ORD=['1st','2nd','3rd','4th'];
 return `<div id="rv" class="rv"><div class="rv-top"><div class="kicker"><i></i>Week ${L.week} · ${pairs.length>1?`Matchup ${R.pi+1} of ${pairs.length}`:'Results'}</div><div class="showname">${L.ppv?esc(L.title):many?'League night':ks.map(k=>brName(k,showNames()[k]||nameOf(k))).join(' vs ')}</div></div>
 ${R.pi===0&&L.deals&&L.deals.length?dealRevealHtml(L.deals):''}<div class="rv-cols${many?' rv-many':''}"${cols.length>2?` style="grid-template-columns:repeat(${cols.length-1},minmax(0,1fr) auto) minmax(0,1fr)"`:''}>${cols.map((b,ci)=>(ci?'<div class="vs rv-vs">VS</div>':'')+col(b,ci)).join('')}</div>
 ${x?`<div class="card rv-x"><div class="h small">${esc(x.label)}</div>${x.segs.map((s,si)=>`<div class="rv-seg" id="rv-x-${si}"><div class="rv-txt">${esc(s.txt)}</div><div class="muted tiny">${esc(s.sub)}</div><div class="rv-stars">${starMeter(s.stars)}</div>${s.notes.slice(0,2).map(n=>`<div class="note">${esc(n)}</div>`).join('')}</div>`).join('')}</div>`:''}
 <div class="rv-final" id="rv-final"><div class="rv-scores">${(many?ks.slice().sort((a,b)=>pr.ratings[b]-pr.ratings[a]):ks).map(k=>`<div class="rv-score ${k===best&&ks.length>1?'win':''}">${many&&pr.places&&pr.places[k]?`<small class="rv-pl">${ORD[pr.places[k]-1]}</small>`:''}<span>${esc(nameOf(k))}</span><div class="rv-fs">${starMeter(pr.ratings[k])}</div><b class="${pr.fans[k]>=0?'good':'bad'}">${pr.fans[k]>=0?'+':''}${fmtFans(Math.abs(pr.fans[k])).replace(/^/,pr.fans[k]<0?'−':'')} fans</b></div>`).join('')}</div>
 <div class="rv-win">${ks.length>1?(pr.hourWin?`🏆 ${esc(nameOf(pr.hourWin))} wins the night!`:`🏆 ${esc(nameOf(best))} steals the show!`):'Bye-week show in the books.'}</div></div>
 <div class="rv-ctl"><button class="mini" onclick="tvRevealSkip()">Skip ▸▸</button></div></div>`}
function tvRevealRun(){const R=TV.reveal,pr=tvRevealPairs()[R.pi];if(R.tw)return tvTwRun(R,pr);const cols=pr.blocks.filter(b=>b.brand!=='x'),x=pr.blocks.find(b=>b.brand==='x');
 const steps=[];const max=Math.max(0,...cols.map(b=>b.segs.length));
 if(R.pi===0&&S.last.deals)S.last.deals.forEach((d,i)=>steps.push({id:'rv-d-'+i,n:d.bids.length+1}));
 for(let i=0;i<max;i++)cols.forEach((b,ci)=>{if(b.segs[i])steps.push({id:`rv-${ci}-${i}`,ci,n:b.segs[i].notes.length})});
 if(x)x.segs.forEach((s,i)=>steps.push({id:'rv-x-'+i,n:s.notes.length}));
 steps.push({id:'rv-final',n:0,final:true});R.steps=steps;R.si=R.si||0;
 for(let i=0;i<R.si&&i<steps.length;i++)tvRevealShow(steps[i],true);
 tvFit(document.querySelector('#rv .rv-cols'),1,.72);tvRevealNext()}
/* v145: once both shows' segments in the same slot are up, the better one wins the round */
function tvRoundWin(i,instant){const els=[...document.querySelectorAll('#rv .rv-col')].map((c,ci)=>document.getElementById(`rv-${ci}-${i}`));
 if(els.length<2||els.some(e=>!e||!e.classList.contains('on')))return;const v=els.map(e=>+e.dataset.st),m=Math.max(...v);if(v.filter(x=>Math.abs(x-m)<.01).length>1)return;
 const w=els[v.indexOf(m)];setTimeout(()=>{if(w.isConnected){w.classList.add('rvw');if(!instant&&window.SFX)SFX.play('roundwin')}},instant?0:2300)}
function tvRevealShow(st,instant){const el=document.getElementById(st.id);if(!el)return;el.classList.add('on');
 if(st.ci!=null&&el.closest('.rv-col')){el.closest('.rv-col').querySelectorAll('.rv-seg.cur').forEach(x=>x.classList.remove('cur'));el.classList.add('cur');requestAnimationFrame(()=>tvFit(document.querySelector('#rv .rv-cols'),1,.72))}
 if(st.final){const rv=document.getElementById('rv');if(rv)rv.classList.add('fin');try{window.scrollTo(0,0)}catch(e){}}if(instant)el.classList.add('now');if(st.ci!=null){const i=+st.id.split('-').pop();tvRoundWin(i,instant)}
 if(st.ci!=null){const segs=[...document.querySelectorAll(`[id^="rv-${st.ci}-"].on`)].map(e=>+e.dataset.st);const r=document.getElementById('rvr'+st.ci);if(r&&segs.length)r.innerHTML=`<span class="muted tiny">SO FAR</span> <span class="stars">${stars(avg(segs))}</span>`}
 if(!instant)try{el.scrollIntoView({behavior:'smooth',block:'center'})}catch(e){}}
function tvRevealNext(){const R=TV&&TV.reveal;if(!R||!R.steps||!document.getElementById('rv'))return;clearTimeout(R.t);
 if(R.si>=R.steps.length){R.t=setTimeout(tvRevealAdvance,9000);return}
 const st=R.steps[R.si++];if(st.fn)st.fn(false);else tvRevealShow(st,false);if(st.ms!=null){R.t=setTimeout(tvRevealNext,st.ms);return}
 /* v239: three or four shows means more segments to get through, so each one moves a little quicker */
 const sp=document.querySelector('#rv .rv-many')?.7:1;R.t=setTimeout(tvRevealNext,st.final?0:Math.round(Math.min(4400,2000+st.n*700)*sp))}
function tvRevealAdvance(){const R=TV&&TV.reveal;if(!R)return;clearTimeout(R.t);const n=tvRevealPairs().length;
 if(R.pi<n-1){R.pi++;R.si=0;R.built=null;render();return}
 TV.reveal=null;tvSeenNow();try{SRV=null}catch(e){}window.scrollTo(0,0);render()}
function tvRevealSkip(){const R=TV&&TV.reveal;if(!R)return;clearTimeout(R.t);if(R.tw){{const st=document.getElementById('tvtw-stage'),dl=document.getElementById('tvtw-deals');if(st)st.hidden=false;if(dl)dl.hidden=true}if(typeof srOn==='function'&&srOn()&&!SRV.done){R.twTok=(R.twTok||0)+1;srSkip();tvTwFitEnd();R.t=setTimeout(tvRevealAdvance,9000)}else tvRevealAdvance();return}if(!R.steps)return render();
 if(R.si<R.steps.length){while(R.si<R.steps.length){const st=R.steps[R.si++];if(st.fn)st.fn(true);else tvRevealShow(st,true)}const f=document.getElementById('rv-final');if(f)try{f.scrollIntoView({behavior:'smooth',block:'center'})}catch(e){}R.t=setTimeout(tvRevealAdvance,9000)}else tvRevealAdvance()}

/* ===================== v265: the tug of war on the TV (two shows head to head) =====================
   The same tug of war as the solo reveal (index.html srStage), played for the room: it runs itself round by round — no
   tapping — with a short beat between rounds and a longer hold before the main event. A signing war (sealed offers) plays
   first when there is one. v580: three and four shows play the same stage, one half per show. */
function tvTwOk(pr){const cols=(pr.blocks||[]).filter(b=>b.brand!=='x');return typeof srStageHtml==='function'&&cols.length>=2&&cols.length<=4&&Object.keys(pr.ratings||{}).length===cols.length}
/* the matchup as the solo stage expects it: the shows in order are 'p', 'ai', then 'c' and 'd' for a third and fourth */
const TW_KS=['p','ai','c','d'];
function tvTwPair(L,pr){const cols=pr.blocks.filter(b=>b.brand!=='x'),ks=cols.map(b=>b.brand),n=ks.length,m=Object.fromEntries(ks.map((k,i)=>[k,TW_KS[i]])),f=k=>m[k]||k,by=g=>Object.fromEntries(ks.map(k=>[m[k],g(k)]));
 const o={week:L.week,season:L.season,ppv:L.ppv,title:L.ppv?L.title:n>2?'League night':`${showNames()[ks[0]]||nameOf(ks[0])} vs ${showNames()[ks[1]]||nameOf(ks[1])}`,notes:L.notes||[],
  blocks:pr.blocks.map(x=>Object.assign({},x,{brand:f(x.brand)})),ratings:by(k=>pr.ratings[k]),fans:by(k=>(pr.fans||{})[k]),hourWin:pr.hourWin?f(pr.hourWin):null};
 if(n>2){o.ks=TW_KS.slice(0,n);o.col=by(qhColor)}
 /* each show's own look, read before the rename: brandOf('p') on this screen is this GM's show, not the first column */
 o.look=by(k=>typeof brandOf==='function'?brandOf(k):null);
 return {o,nm:by(nameOf)}}
function tvTwHtml(L,R,pr,pairs){const {o,nm}=tvTwPair(L,pr);R.tw=true;
 const deals=R.pi===0&&L.deals&&L.deals.length&&typeof dealRevealHtml==='function';
 /* v551: a PPV gets its own stage on the TV too (ppvtheme.js) */
 const px=typeof pxTv==='function'?pxTv(o):null;let stg=srStageHtml(o,nm,true);
 if(px&&px.floor)stg=stg.replace(/<\/div>\s*$/,px.floor+'</div>');
 return `<div id="rv" class="rv tvtw${px?' '+px.cls:''}">${pairs.length>1?`<div class="rv-top"><div class="kicker"><i></i>Matchup ${R.pi+1} of ${pairs.length}</div></div>`:''}
 ${deals?`<div class="tvtw-deals" id="tvtw-deals">${dealRevealHtml(L.deals)}</div>`:''}<div class="tvtw-stage" id="tvtw-stage"${deals?' hidden':''}>${stg}</div>${px?`<div class="tvbg">${px.deco}</div>`:''}
 <div class="rv-ctl"><button class="mini" onclick="tvRevealSkip()">Skip ▸▸</button></div></div>`}
async function tvTwRun(R,pr){const tok=R.twTok=(R.twTok||0)+1,live=()=>TV&&TV.reveal===R&&R.twTok===tok&&document.getElementById('srv');
 const wait=ms=>new Promise(r=>setTimeout(r,ms));const fit=()=>{const st=document.getElementById('tvtw-stage');if(st)tvFit(st,st.querySelector('.srv.mcard')?2.3:1.9,1.1,'--twz')};
 /* v551: the stage grows as it plays (each segment's plates, then the "after the bell" receipt), and it used to be sized
    only at the start and the end, so the plates and the receipt ran off the bottom of the TV, which can't scroll. While it
    plays it now steps down (never back up mid-show) whenever something new would land below the screen. */
 const down=()=>{const st=document.getElementById('tvtw-stage');if(st&&tvPast(st)){const z=+(st.style.getPropertyValue('--twz')||1.9);tvFit(st,z,.8,'--twz')}};
 const iv=setInterval(()=>{if(!live()){clearInterval(iv);return}down()},400);
 const L=S.last,dl=document.getElementById('tvtw-deals');
 if(dl){const n=L.deals.length;for(let i=0;i<n;i++){if(!live())return;const el=document.getElementById('rv-d-'+i);if(el)el.classList.add('on','now');if(window.SFX)SFX.play('confirm');await wait(2600)}
  await wait(1200);if(!live())return;dl.hidden=true;document.getElementById('tvtw-stage').hidden=false}
 fit();await wait(1600);
 while(live()&&!SRV.done){const rd=SRV.rounds[SRV.i];
  /* v664: a show's first banner waits for its GM to tap Reveal my show */
  if(rd&&!rd.x&&!SRV.rounds.slice(0,SRV.i).some(r=>!r.x&&r.k===rd.k)){await tvRvWait(R,pr,rd.k,live);if(!live())return}
  if(rd&&rd.main)await wait(900);if(!live())return;
  try{await srPlay()}catch(e){}
  if(!live()||SRV.done)break;await wait(SRV.rounds[SRV.i]&&SRV.rounds[SRV.i].main?2800:2100)}
 clearInterval(iv);if(!live())return;tvTwFitEnd();clearTimeout(R.t);R.t=setTimeout(tvRevealAdvance,10000)}
/* v664: party night reveals one show at a time. Before a show's match card turns over, the TV waits until its GM has tapped
   Reveal my show (online.rv.go), with that GM's name on screen. A click or Enter on the TV reveals it anyway (a phone that
   died); a week aired without the reveal order, or a replay, plays straight through. */
function tvRvSeat(pr,k){const cols=pr.blocks.filter(b=>b.brand!=='x'),i=TW_KS.indexOf(k);return cols[i]?canonKey(cols[i].brand):null}
function tvRvNeed(R,pr,k){const o=S&&S.online,rv=o&&o.party&&o.rv,L=S&&S.last,seat=tvRvSeat(pr,k);if(!rv||!L||!seat||R.rvGo&&R.rvGo[seat])return null;
 if(rv.k!==(L.season||S.season)*100+L.week||R.key!==L.season+'-'+L.week||!(rv.seats||[]).includes(seat)||(rv.go||{})[seat])return null;return seat}
function tvRvWait(R,pr,k,live){return new Promise(res=>{let seat=tvRvNeed(R,pr,k);if(!seat)return res();
 if(typeof mcOn==='function')try{mcOn(k)}catch(e){}
 const el=document.createElement('div');el.className='tvrvw';el.id='tvrvw';el.setAttribute('role','status');
 el.innerHTML=`📱 <span><b>${esc(nameOf(localKey(seat)))}</b>, tap Reveal my show<small>Or click here (or press Enter) to reveal it now</small></span>`;
 const go=()=>{R.rvGo=R.rvGo||{};R.rvGo[seat]=1};el.onclick=go;const key=e=>{if(e.key==='Enter')go()};document.addEventListener('keydown',key);
 document.getElementById('tvrvw')?.remove();document.body.appendChild(el);
 const done=()=>{clearInterval(iv);document.removeEventListener('keydown',key);el.remove();res()};
 const iv=setInterval(()=>{if(!live()||!tvRvNeed(R,pr,k))done()},300)})}
/* v581: the final frame (the winner and the best of the night under the main events) is the tallest: shrink it to fit once
   it's drawn, further than mid-show if it has to, whether the show played out or was skipped */
function tvTwFitEnd(){const go=()=>{const st=document.getElementById('tvtw-stage');if(st&&tvPast(st)){const z=+(st.style.getPropertyValue('--twz')||1.9);tvFit(st,z,.6,'--twz')}};requestAnimationFrame(go);setTimeout(go,700)}
(function(){const c=document.createElement('style');c.textContent=`
body.tv .tvtw .rv-top{margin-bottom:6px}
body.tv .tvtw-stage{max-width:1000px;margin:0 auto;zoom:var(--twz,1.6)}
body.tv .tvtw .srv{cursor:default}
body.tv .tvtw .twpair{flex-direction:row;align-items:stretch;min-height:200px}
body.tv .tvtw .twpair.one{justify-content:center}
body.tv .tvtw .twpair>.twh{flex:1 1 0;min-width:0}
body.tv .tvtw .twnote{white-space:normal}
body.tv .tvtw .sr-ctl{display:none}
body.tv .tvtw-deals{max-width:1100px;margin:0 auto;zoom:1.4}
/* v657: a TV is wide, so every show's match card sits side by side across the picture, played left to right (matchcard.js);
   the After the bell receipts and the winner come up under them once the posters fold. The stage is as wide as the picture
   at whatever size tvFit settles on (its zoom, --twz, scales the width too). */
body.tv .tvtw-stage:has(.srv.mcard){max-width:none;width:auto}
body.tv .tvtw .srv.mcard>.twpair{flex-direction:row;min-height:0}
body.tv .tvtw .srv.mcard>.twpair>.twh{flex:1 1 0}
body.tv .tvtw .srv.mcard>.twpair.many{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-content:start}
/* v581: three or four shows put two plates side by side, too narrow for the name, crowd icons and stars on one line:
   the name gets its own line (so every plate says whose show it is) and a long note stops at two lines */
body.tv .tvtw .twpair.many .twhd{flex-wrap:wrap;row-gap:2px}
body.tv .tvtw .twpair.many .twl{flex:1 0 100%;overflow:visible;white-space:normal}
body.tv .tvtw .twpair.many .twsv{margin-left:auto}
body.tv .tvtw .twpair.many .twnote{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}`;document.head.appendChild(c)})();
