/* Tony Khan Simulator — online league sync and the league reveal.
   Every GM books the same week at the same time on their own device, so several devices save at once: each save is merged
   into the league as it is right now (a 3-way merge against the version that device started from) inside a Firestore
   transaction. If two devices change the same shared thing at once (say, both sign the same free agent), the first one
   wins and the other is refreshed. The week airs inside the save of the last GM to lock in, and every GM's screen then
   plays the week's reveal together (online.rv). */
'use strict';
const PJ=x=>JSON.stringify(x);
/* leftovers of retired features on this device (the old party mode, the party-night TV) */
try{['tksim_party_game','tksim_party_host','tksim_party_join','tksim_tv','tksim_tv_seen'].forEach(k=>localStorage.removeItem(k))}catch(e){}

function nextId(){return (S.nid++)+(ON()&&LMP?LMP.me:'')}
/* a league saved during a party night (a retired way to play) carries on as an ordinary league week */
function partyRetire(st){const o=st&&st.online;if(!o||!o.party)return;delete o.party;delete o.live;delete o.lv;delete o.sim;
 if(st.phase==='draft'&&typeof onClock==='function'&&st===S)o.turn=onClock()}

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
   created wrestlers, and the week airs once everyone is locked in. */
function mpAdvance(st,me){const keep=S,keepTab=typeof tab!=='undefined'?tab:null;let msg='';MP_TX=true;
 try{S=viewFor(st,me);ensureTraits(S);const o=S.online;
  o.rk=o.rk||{};o.booked=o.booked||{};o.auto=o.auto||{};
  if(S.phase==='rookies'&&localSeats().every(k=>o.rk[k])){startDraft();o.turn=onClock();msg=`The draft is on and ${nameOf(o.turn)} picks first!`}
  /* league drafts: whoever saves next makes the picks for any GM on auto-draft who's on the
     clock, so auto-draft keeps going even when that GM's phone is closed */
  if(S.phase==='draft'&&(o.auto[onClock()]||dqNext(onClock()))){const was=onClock();let guard=0;while(S.phase==='draft'&&guard++<400){const oc=onClock();if(!o.auto[oc]){const q=dqNext(oc);if(!q)break;o.dq[oc].shift();draftPick(q,oc);continue}const c=draftChoice(oc);if(!c){finishDraft();break}draftPick(c.id,oc)}
   if(S.phase==='draft'){o.turn=onClock();if(o.turn!==was)msg=`Picks are in from the queue — you're on the clock in round ${S.draft.round}.`}
   else if(S.suppEnd){delete S.suppEnd;o.turn='p';msg='The WWE Supplemental Draft is complete — back to booking.'}else{o.booked={};o.order=bookingOrder();o.turn='p';msg='The draft is complete — time to book week 1!'}}
  /* the last GM to lock in airs the week right here */
  if(simOn()&&S.phase==='season'&&localSeats().every(k=>o.booked[k])){const wk=S.week;airShow();o.booked={};o.order=bookingOrder();o.turn='p';lgRvSet();msg=`Week ${wk} results are in!`}
  return {st:canonState(),msg}}
 finally{S=keep;MP_TX=false;if(keepTab!==null)tab=keepTab}}

/* runs inside the transaction (possibly more than once) */
function mpMergeTx(d,sent,base,me,msg){
 const curRev=d.rev||0;let cur;try{cur=JSON.parse(d.state)}catch(e){return {conflict:['bad'],d}}
 const mine=JSON.parse(sent);let merged;
 if(base?base.rev===curRev:(mine.online.rev||0)===curRev)merged=mine;
 else if(base){const conf=[];merged=merge3(noMsg(JSON.parse(base.str)),noMsg(cur),noMsg(mine),[],conf);if(conf.length)return {conflict:conf,d}}
 else return {conflict:['nobase'],d};
 const a=mpAdvance(merged,me),out=a.st;out.online.rev=curRev+1;out.online.msg=a.msg||msg||'';
 const str=PJ(out);
 return {fields:{state:str,rev:curRev+1,turn:out.online.turn,msg:out.online.msg,week:out.week,season:out.season,phase:out.phase},str,rev:curRev+1,d}}

/* send this device's game to the league. Called by mpPush. */
/* v262: every way out of a save — success, a lost race, no connection — now catches up on a league update that arrived
   while the save was in flight. Only the success path used to, so after a failed or raced save the phone could sit on an
   old copy (not showing that it was someone else's turn, or that the league was waiting on them) until it was refreshed. */
async function leaguePush(retried){MP_LAST_TRY=Date.now();try{return await leaguePush0(retried)}finally{setTimeout(()=>{try{mpCatchUp()}catch(e){console.warn(e)}},0)}}
async function leaguePush0(retried){
 if(!ON()||!LMP)return;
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
  if(simOn()){/* booking at the same time never writes blind: keep the changes here and merge them in once we're back */
   const was=MP_PENDING;MP_PENDING=true;if(!was&&!busy())mpBarRefresh();
   /* v662: a save that lost out to the other phones a few times while online is a busy moment, not a lost connection — retry
      quietly (with a little jitter, so the phones stop colliding) and only mention it if it keeps failing */
   const n=MP_RETRY=Math.min(MP_RETRY+1,5);
   if((!navigator.onLine||n>=3)&&Date.now()-MP_OFFLINE_TOLD>30000){MP_OFFLINE_TOLD=Date.now();toast(navigator.onLine?'📡 Still syncing — your changes are saved on this phone.':'📡 Saved on this phone — it will sync when the connection is back.')}
   if(navigator.onLine)setTimeout(()=>{if(MP_PENDING&&!MPX&&!mpT&&simOn())mpPush(S.online.msg)},Math.min(20000,600*2**n+Math.random()*1200))
   return}
  return mpPushBlind()}
 if(r&&r.conflict){console.warn('league conflict',r.conflict.slice(0,5));
  if(r.d&&r.d.state){mpUnsent(false,code,seq);MP_KEEP=mpMine(PJ(canonState()),me);
   if(Date.now()-MP_CONF_TOLD>8000){MP_CONF_TOLD=Date.now();toast('Someone else got there first — your screen has been refreshed (your card is kept).')}
   /* v610: while a sheet is open the fresh league waits (MP_HELD), and this phone stays on the version it was built on.
      It used to switch its base to the save that was just turned down, so the next save treated those changes as already
      in the league: a signing, a re-signing or money spent in that save could quietly be undone, or conflict again. */
   if(mpBusy()){MP_HELD=r.d}else mpAdopt(r.d.state,r.d.rev,r.d)}
  return}
 if(!r||!r.str)return;
 MP_RETRY=0;mpUnsent(false,code,seq);
 const now=PJ(canonState());
 if(now===sent&&!mpBusy()&&!X.again){mpAdopt(r.str,r.rev,r.d)}
 else if(now===sent&&!X.again){/* a sheet is open: don't swap the game out from under it; catch up when it closes */
  mpSetBase(-1,sent);MP_HELD=Object.assign({},r.d,{state:r.str,rev:r.rev})}
 else{/* more changes were made while this was sending: fold them in and send again */
  const conf=[];const m=merge3(noMsg(JSON.parse(sent)),noMsg(JSON.parse(r.str)),noMsg(JSON.parse(now)),[],conf);
  if(conf.length||busy()){mpSetBase(-1,sent)}
  else{const sg=mpViewSig();mpAdopt(PJ(m),r.rev,r.d,true);mpSetBase(r.rev,r.str);mpRedraw(sg)}
  S.online.msg='';if(mpOwnOnly())mpSoon();else mpPush()}
 mpCatchUp()}
/* offline outside the season (rookies, the draft): the old way — queue the write and let Firestore send it when we reconnect */
function mpPushBlind(){const o=S.online,seq=mpUnsentSeq(LMP.code);o.rev=(o.rev||0)+1;const str=PJ(canonState());saveLocal();
 const f={state:str,rev:o.rev,turn:canonKey(o.turn),msg:o.msg||'',week:S.week,season:S.season,phase:S.phase},code=LMP.code,key=LMP.key;MP_BASE={code,rev:o.rev,str}/* not mpSetBase: the note on the device keeps the older base until this lands */;
 TKO.push(code,f).then(()=>mpUnsent(false,code,seq)).catch(e=>{console.warn('push failed',e);TKO.claim(code,key).then(()=>TKO.push(code,f)).then(()=>mpUnsent(false,code,seq)).catch(()=>{MP_PENDING=true;toast('Saved on this device — it will sync when you reconnect.')})})}
/* When a save loses a race (two GMs sign the same free agent at once), the league is reloaded — but the GM's own
   card, lock-in and private plans shouldn't vanish with it. Those are only ever changed by their own phone, so they're
   kept and put back on top of the fresh league (minus anything that no longer belongs to them), then sent again. */
let MP_KEEP=null;
function mpMine(str,me){try{const c=JSON.parse(str),o=c.online||{},g=(x,k)=>x&&x[k]!==undefined?JSON.parse(PJ(x[k])):undefined;
 return {code:LMP&&LMP.code,me,season:c.season,week:c.week,phase:c.phase,card:g(c.card,me),prod:g(c.prod,me),sell:g(c.sell,me),priv:g(c.priv,me),booked:g(o.booked,me),rk:g(o.rk,me),auto:g(o.auto,me),
  offers:Object.fromEntries(Object.entries(c.offers||{}).filter(([,x])=>x&&x.by&&x.by[me]).map(([id,x])=>[id,{due:x.due,bid:JSON.parse(PJ(x.by[me]))}]))}}catch(e){return null}}
function mpReapply(){const k=MP_KEEP;MP_KEEP=null;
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
 if(Array.isArray(k.card)&&S.phase==='season'){
  const mine=id=>!id||S.w[id]&&S.w[id].own==='p';
  k.card.forEach(sl=>{if(!sl||!sl.d)return;const d=sl.d;let ok=true;
   if(sl.k==='match'&&d.sides)ok=d.sides.flat().every(mine)||(d.type==='open'&&mine(d.sides[0]&&d.sides[0][0]));
   else if(sl.k==='promo')ok=mine(d.a)&&mine(d.b);
   else if(sl.k==='chal')ok=mine(d.c);
   if(!ok){sl.d=null;dropped=true}});
  S.card.p=k.card;if(k.booked!==undefined)o.booked.p=!!k.booked&&!dropped}
 save();
 if(dropped)setTimeout(()=>toast('Someone else signed a wrestler you had booked — that spot on your card is open again.'),1200);
 return true}
/* take the league's latest version as this device's game */
function mpAdopt(str,rev,d,quiet){const sig0=quiet?null:mpViewSig();
 mpLoad(str,d&&d.names,d&&d.shows,rev,d&&d.brands);saveLocal();mpRemember();if(quiet)return;
 mpRedraw(sig0);mpAfterLoad()}
/* ===================== quiet league updates (v662) =====================
   In a league week every device saves as its GM books, and each of those saves used to redraw every other phone from scratch:
   the whole screen and the open pick sheet were rebuilt every few seconds, a tap landing mid-redraw was lost, and anything
   that opens itself after a redraw (the office line) popped back up. Most of those saves only change another GM's own
   card and private plans, which this phone never shows. So:
   - a league update redraws the screen only if something this phone shows changed (mpViewSig); otherwise only the
     banner (who's locked in) is refreshed in place;
   - a redraw caused by a league update is marked RENDER_BG, so nothing opens itself on the back of it;
   - an edit that only touches this GM's own card and plans waits MP_OWN_WAIT before it's sent (the card is secret until it
     airs anyway) — every tap used to be a full save of the league, and three phones knocked each other's saves over until
     the league was 10–20 seconds behind. A lock-in, or anything shared, still goes out at once;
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
 try{mpSheetRefresh()}catch(e){console.warn(e)}return true}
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
function mpBarRefresh(){try{const b=document.querySelector('#app main .mpbar');if(!b||typeof mpBanner!=='function')return;const t=document.createElement('template');t.innerHTML=mpBanner().trim();const n=t.content.firstElementChild;if(n&&n.outerHTML!==b.outerHTML)b.replaceWith(n)}catch(e){console.warn(e)}}
/* the league in canonical form, minus this GM's own cards and plans and the bookkeeping */
function mpSharedSig(c,me){const x=Object.assign({},c);delete x.nid;MP_OWN.forEach(k=>{if(isObj(x[k])){x[k]=Object.assign({},x[k]);delete x[k][me]}});
 if(isObj(x.online)){x.online=Object.assign({},x.online);delete x.online.rev;delete x.online.msg}return PJ(x)}
let MP_SH=null;
/* has this phone changed only its own card and plans since the league version it's built on? */
function mpOwnOnly(){if(!simOn()||!LMP)return false;const b=mpBase();if(!b||!b.str)return false;const me=LMP.me;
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
  mpRedraw(sig0);mpAfterLoad();return true}
 catch(e){console.warn('overlay',e);return false}}
/* a device that just got a new week's results plays the week's reveal */
function mpAfterLoad(){if(simOn()&&mpUnseen()){mpMarkSeen();lgReveal();return true}return false}
/* a newer league arrived while we were busy: apply it now if nothing is in the way */
/* a plain notice (Locked in) is not "busy": a league update behind it must still land */
function mpBusyHard(){if(!mpBusy())return false;if(PS||ME||LQ||ED||PE||CE||PK||CF||QP)return true;const m=$('#modal');return !(m&&m.querySelector('.mp-ok'))}
/* an online league's reveal (lgRvOn) isn't in the way: the update lands under it (nothing is redrawn until it closes), so a
   GM's Start your reveal tap reaches this screen even when it came in while this device was saving */
function mpCatchUp(){if(!MP_HELD||MPX||mpBusyHard()&&!lgRvBare())return;const d=MP_HELD;MP_HELD=null;if(typeof mpIncoming==='function')mpIncoming(d)}
/* mpIncoming asks this first: should this new copy of the league wait? */
function mpHoldIncoming(d){
 if(mpOverlay(d))return true;
 if(MPX||mpT){if(!MP_HELD||(d.rev||0)>=(MP_HELD.rev||0))MP_HELD=d;if(mpT&&!MPX)mpPush();return true}
 /* v262: a save that didn't go through yet (busy moment, patchy wifi) must not be wiped by the next league update —
    that dropped a GM's lock-in or card and left the league waiting on them. Hold the update and send now: the save
    merges our changes into the newer league, and the result comes back to this phone. */
 if(MP_PENDING&&simOn()){if(!MP_HELD||(d.rev||0)>=(MP_HELD.rev||0))MP_HELD=d;if(Date.now()-MP_LAST_TRY>3000)mpPush(S.online.msg);return true}
 return false}
/* the week's reveal order: online.rv = {k: the week (season*100+week), seats: the shows in the stage's order (league seats),
   go: {seat: when its GM tapped Start your reveal}}. The order is the stage's own (the aired week's blocks), so every screen agrees. */
function lgRvSet(){const o=S.online,L=S.last;delete o.rv;if(!L||!Array.isArray(L.pairs)||L.pairs.length!==1||!lgTwOk(L.pairs[0]))return;
 o.rv={k:(L.season||S.season)*100+L.week,seats:L.pairs[0].blocks.filter(b=>b.brand!=='x').map(b=>canonKey(b.brand)),go:{}}}

/* ===================== the online-league reveal, one show at a time (v681) =====================
   An online league plays the whole night on every GM's own screen: the match card with every show, segment by segment.
   Before each show turns over, every screen waits for that show's GM to tap Start your reveal (online.rv.go, set when the
   week airs), so the league watches each reveal together.
   A GM who's away can be started by anyone after LGRV_NUDGE. */
function lgTwOk(pr){const cols=(pr.blocks||[]).filter(b=>b.brand!=='x');return typeof srStageHtml==='function'&&cols.length>=2&&cols.length<=4&&Object.keys(pr.ratings||{}).length===cols.length}
/* the matchup as the solo stage expects it: the shows in order are 'p', 'ai', then 'c' and 'd' for a third and fourth */
const LG_KS=['p','ai','c','d'];
function lgTwPair(L,pr){const cols=pr.blocks.filter(b=>b.brand!=='x'),ks=cols.map(b=>b.brand),n=ks.length,m=Object.fromEntries(ks.map((k,i)=>[k,LG_KS[i]])),f=k=>m[k]||k,by=g=>Object.fromEntries(ks.map(k=>[m[k],g(k)]));
 const o={week:L.week,season:L.season,ppv:L.ppv,title:L.ppv?L.title:n>2?'League night':`${showNames()[ks[0]]||nameOf(ks[0])} vs ${showNames()[ks[1]]||nameOf(ks[1])}`,notes:L.notes||[],
  blocks:pr.blocks.map(x=>Object.assign({},x,{brand:f(x.brand)})),ratings:by(k=>pr.ratings[k]),fans:by(k=>(pr.fans||{})[k]),hourWin:pr.hourWin?f(pr.hourWin):null};
 if(n>2){o.ks=LG_KS.slice(0,n);o.col=by(qhColor)}
 /* each show's own look, read before the rename: brandOf('p') on this screen is this GM's show, not the first column */
 o.look=by(k=>typeof brandOf==='function'?brandOf(k):null);
 return {o,nm:by(nameOf)}}
function lgRvSeat(pr,k){const cols=pr.blocks.filter(b=>b.brand!=='x'),i=LG_KS.indexOf(k);return cols[i]?canonKey(cols[i].brand):null}
const LGRV_NUDGE=20000;
function lgRv(){const o=S&&S.online,rv=o&&o.rv,L=S&&S.last;return rv&&L&&Array.isArray(rv.seats)&&rv.k===(L.season||S.season)*100+L.week?rv:null}
function lgRvNext(){const rv=lgRv();return rv?rv.seats.find(s=>!(rv.go||{})[s])||null:null}
function lgRvMine(){return !!(LMP&&simOn()&&lgRvNext()===LMP.me)}
function lgRvGo(seat){const rv=lgRv();if(!rv||!LMP)return;seat=seat||LMP.me;rv.go=rv.go||{};if(rv.go[seat])return;rv.go[seat]=Date.now();saveLocal();mpPush();mpBarRefresh()}
let LGR=null;
function lgRvOn(){return !!(LGR&&srOn()&&SRV&&SRV.lg===LGR)}
/* the week's results on this screen: the reveal when the week has one, otherwise the results sheet */
function lgReveal(){const L=S&&S.last,pr=L&&Array.isArray(L.pairs)&&L.pairs.length===1?L.pairs[0]:null;const rv=lgRv();
 if(!pr||!rv||!lgTwOk(pr))return showResults();
 const {o,nm}=lgTwPair(L,pr);const R=LGR={k:rv.k,pr};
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
 const rv=lgRv(),seat=lgRvSeat(R.pr,k),go=rv&&rv.go||{},nx=rv&&rv.seats?rv.seats.slice(rv.seats.indexOf(seat)+1).find(x=>go[x]):null;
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
 return Math.round(ms*sp)+(main?900:0)+(main?2800:2100)+200+(typeof arcPayIn==='function'&&arcPayIn(s.notes)?arcCelLgMs:0)}
/* a segment shown settled at once (srAdvance's finish-it-now, without the taps) */
function lgRvSettle(){const R=SRV,rd=R.rounds[R.i];if(!rd)return;R.tok++;const v=document.getElementById('srv');if(v)v.classList.remove('dim');
 srShow(rd);srLand(rd);R.busy=false;if(R.i>=R.rounds.length-1){srBell(true);return srEnd()}R.i++}
/* the stage's ending has no buttons here: put the results and a way back under it */
function lgRvEnd(){const f=document.getElementById('tw-foot');if(!f||f.querySelector('.sr-btns'))return;
 f.insertAdjacentHTML('beforeend',`<div class="sr-btns"><button class="btn" onclick="event.stopPropagation();showResults()">Full results ▸</button><button class="btn sec" onclick="event.stopPropagation();closeModal();go('home');if(S.crisis)setTimeout(openCrisis,250)">Continue</button></div>`)}
function lgRvWait(R,k,live){return new Promise(res=>{const seat=lgRvSeat(R.pr,k);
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
 /* a league update held back while this device was saving lands now (mpCatchUp) */
 const iv=setInterval(()=>{if(!live()||!need())return done();if(MP_HELD&&!MPX)try{mpCatchUp()}catch(e){}draw()},300)})}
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

/* open the join form (or the league itself) from a ?join=CODE link */
function joinBoot(){const q=new URLSearchParams(location.search).get('join');
 if(q){history.replaceState(null,'',location.pathname);const c=q.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
  /* a league this device already plays opens straight away; anyone else gets the join form with the code filled in */
  setTimeout(()=>{if(typeof mpGames==='function'&&mpGames().some(g=>g.code===c)){if(!(LMP&&LMP.code===c))mpOpen(c)}else if(typeof mpJoinForm==='function')mpJoinForm(c)},300)}
 return false}
