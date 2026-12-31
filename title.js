/* ===================== THE TITLE SCREEN =====================
   What the game opens on: the TKSIM wordmark, a hand of wrestler cards, a Continue plate painted in your show's own look
   (brand.js) and the main menu. It lies over the page (#ttl, under the sheets). The page underneath is inert until it goes, and isn't
   drawn at all (render, index.html): start-up belongs to the photos and the menu. While it's up (titleUp) nothing starts by itself:
   the tour, camp lessons, a rival's draft pick and league catch-ups all wait (tutAuto, campAuto, draftHold,
   afterIdle), and titleHide() draws the game, which sets them off.
   It goes away when a game starts or opens (newGame, afterSoloLoad, mpOpen…, go). It's skipped when the game was opened from
   an alert or an invite link. Loaded last. */
'use strict';
(function(){
let UP=false,BUILT='',PAGE='';/* PAGE: '' is the menu itself, 'solo' and 'league' its pages of saved games */
let localPhotosReady=false,waitForPack=false;
/* late: the photos have had long enough, so the menu deals what it has. KEPT: the hand dealt before every photo was in, held until
   the menu is opened again so its cards don't change as more arrive */
let late=false,KEPT=null;
const keyOf=g=>live(g)?g.k+g.id:'';
const $id=id=>document.getElementById(id);
const modalUp=()=>{const m=$id('modal');return !!m&&!m.classList.contains('hidden')};
titleUp=()=>UP;

/* ---------------- what Continue opens: the game that's loaded, else the last one played ---------------- */
function games(){try{return gamesList()}catch(e){console.warn('title',e);return []}}
function target(l){return l.find(g=>g.active)||l.slice().sort((a,b)=>(b.at||0)-(a.at||0))[0]||null}
const live=g=>g&&g.active&&typeof S!=='undefined'&&S&&S.w;
/* the game's two shows and its look: read from the loaded game, or kept with a shelved one (sh, br) */
function showsOf(g){if(live(g))return {p:showNames().p,ai:nSeats()>2?null:showNames().ai,br:brandOf('p')};return {p:g.sh||null,ai:null,br:g.br||null}}

/* ---------------- the cards: your champions and biggest names; before there's a game, today's stars, or the SBS cast in pixels ---------------- */
const HAND=5;
function stub(l,sbs){const c=l.split('|');if(!sbs)return {id:slug(c[0]),name:c[0],g:c[1],st:c[2],al:c[3],v:c[4]*.5+c[5]*.2+c[6]*.3};
 return {id:'sbs-'+slug(c[0]),name:c[0],g:c[1],fgc:c[2],al:c[3],v:c[4]*.5+c[5]*.2+c[6]*.3,look:{[c[3]]:Object.fromEntries(c[9].split(' ').map(x=>x.split(':')))}}}
/* a different hand each day, the same one all day */
const turn=(l,n)=>{if(l.length<=n)return l;const d=Math.floor(Date.now()/864e5)*n%l.length;return Array.from({length:n},(_,i)=>l[(d+i)%l.length])};
function hand(g){
 const loaded=live(g),meatopia=loaded&&S.sbs,key=keyOf(g);
 if(KEPT&&KEPT.key===key)return KEPT.l;
 const keep=l=>{if(waitForPack&&!meatopia)KEPT={key,l};return l};
 if(loaded)sbsLooks();/* sbsmode.js: this can draw before the game's first render */
 if(loaded&&S.phase!=='rookies'){const l=ownList('p').filter(hasPhoto).sort((a,b)=>(isChamp(b.id)?1:0)-(isChamp(a.id)?1:0)||ovr(b)-ovr(a));if(l.length>=HAND)return keep(l.slice(0,HAND).map(w=>[w,(titlesOf(w.id)[0]||{}).n]));
  if(!meatopia&&waitForPack&&!PACKREADY&&!late)return []}
 const stars=meatopia?[]:RAW.trim().split('\n').map(l=>stub(l.trim())).filter(w=>IMG[w.id]).sort((a,b)=>b.v-a.v).slice(0,30);
 if(!meatopia&&stars.length<HAND&&!PACKREADY){waitForPack=true;packSync();if(!late)return []}
 if(stars.length>=HAND)return keep(turn(stars,HAND).map(w=>[w,null]));
 const l=sbsCast().map(x=>stub(x,1)).sort((a,b)=>b.v-a.v);
 return turn(l,HAND).map(w=>[w,null])}
/* called by idbAll (index.html) with the names of the saved photos, while it reads them all: picks the hand by name, reads its photos
   and deals it. Nothing waits for it: photos in the game come before the menu (v1215). */
window.titleFirst=async function(keys){if(!UP||PAGE)return;if(KEPT&&KEPT.pics)return;const g=target(games()),have=new Set(keys),real=IMG;let l=[],need=[];
 try{IMG=Object.fromEntries(keys.map(k=>[k,real[k]||'x']));l=hand(g);need=l.map(([w])=>phKey(w)).filter(Boolean)}finally{IMG=real;KEPT=null}
 if(l.length<HAND||need.length<HAND&&!(live(g)&&S.sbs))return;
 need.push(...need.map(k=>'cut:'+k).filter(k=>have.has(k)));
 if(need.length){const v=await idbRead(st=>need.map(k=>st.get(k)));need.forEach((k,i)=>{if(v[i]!=null&&IMG[k]==null)IMG[k]=v[i]})}
 if(!UP||localPhotosReady)return;KEPT={key:keyOf(g),l};titleRefresh();await dealt();
 /* v1210: the small copies are made now, not after the long read: a player who opens the menu and leaves would otherwise never have them */
 handSave(l).catch(e=>console.warn('title hand',e))};
async function dealt(){const t0=performance.now();while(UP&&!PAGE&&performance.now()-t0<1500&&!document.querySelector('#ttl .tthand.go'))await new Promise(r=>setTimeout(r,30))}

/* ---------------- v1207: small copies of the menu's cards, for the next launch ----------------
   A phone can take seconds to open its photo storage, so the hand is also kept as small pictures in the cache the
   game's own files open from (tksim-hand; index.html asks for it first thing, HANDQ). localStorage, used until v1211, had no room for
   them beside a few saved games. They're only ever drawn on the menu: never put them in IMG, or they'd be saved over the real photos. */
try{localStorage.removeItem('tksim_hand')}catch(e){}
HANDP.then(q=>{if(q&&UP&&!KEPT&&!localPhotosReady)titleRefresh()});
const mark=s=>s?s.length+'.'+s.slice(-16):'';
const starList=()=>RAW.trim().split('\n').map(l=>stub(l.trim())),castList=()=>sbsCast().map(x=>stub(x,1));
const belt=w=>(titlesOf(w.id)[0]||{}).n;
let TRIED=null;
/* when the menu and its cards first showed, for Saves & backups */
let MENUT=0,SHOWN=null;
function quick(g){const key=keyOf(g);if(HANDQ===undefined||TRIED===key)return null;TRIED=key;
 try{const q=HANDQ;if(!q||q.key!==key||q.l.length!==HAND)return null;if(live(g))sbsLooks();
  const own=q.from==='own';if(own&&(!live(g)||S.phase==='rookies'))return null;const from=own?ownList('p'):q.from==='raw'?starList():castList(),pics={};
  const l=q.l.map(c=>{const w=from.find(x=>x.id===c.id);if(!w||!c.u&&!lookHas(w))throw 0;if(c.u)pics[w.id]={u:blobUrl(c.u),k:c.k,m:c.m};return [w,own?belt(w):null]});
  if(own)l.sort((a,b)=>(b[1]?1:0)-(a[1]?1:0)||ovr(b[0])-ovr(a[0]));return {key,l,pics}}catch(e){if(e)console.warn('title hand',e);return null}}
function blobUrl(d){const b=atob(d.slice(d.indexOf(',')+1)),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return URL.createObjectURL(new Blob([a],{type:'image/jpeg'}))}
/* once the real photos are in: a card whose photo was changed or removed since means a new hand */
function stale(){return Object.values(KEPT.pics).some(p=>IMG[p.k]?mark(IMG[p.k])!==p.m:Object.keys(IMG).length>0)}
let HT=0,HSIG='';
function handSoon(){if(!localPhotosReady)return;clearTimeout(HT);HT=setTimeout(()=>handSave().catch(e=>console.warn('title hand',e)),HSIG?3000:500)}
/* l0: the hand just dealt, when the rest of the photos aren't in yet */
async function handSave(l0){if(typeof LIVE!=='undefined'&&LIVE||!window.caches)return;
 const g=target(games()),key=keyOf(g),was=KEPT;let l=l0;if(!l){KEPT=null;try{l=hand(g)}finally{KEPT=was}}
 if(l.length<HAND)return;const lv=live(g),from=lv&&l.every(([w])=>S.w[w.id]===w)?'own':l.every(([w])=>IMG[w.id])?'raw':'sbs';if(from==='sbs'&&!(lv&&S.sbs))return;
 const cs=l.map(([w])=>{const k=phKey(w);return {w,k,m:mark(k&&IMG[k])}}),sig=JSON.stringify([key,from,cs.map(c=>[c.w.id,c.k,c.m,c.w.px]),!!(window.AS90&&AS90())]);
 if(sig===HSIG)return;
 /* drawn off the screen the way the menu draws them, so a cut-out's backdrop and pixel pieces are in the picture */
 const box=document.createElement('div');box.hidden=true;box.innerHTML=cs.map(c=>`<i>${c.k?portrait(c.w):''}</i>`).join('');document.body.append(box);
 try{await new Promise(r=>setTimeout(r,cs.some(c=>c.k&&c.w.px)?2500:0));const out=[];
  for(const [i,c] of cs.entries()){const im=box.children[i].querySelector('img');out.push(c.k?{id:c.w.id,k:c.k,m:c.m,u:await shrink(im.dataset.c90&&await gridPic(im.dataset.c90)||im.src)}:{id:c.w.id})}
  if(keyOf(target(games()))!==key)return;
  await (await caches.open('tksim-hand')).put('tksim-hand.json',new Response(JSON.stringify({key,from,l:out}),{headers:{'Content-Type':'application/json'}}));HSIG=sig}finally{box.remove()}}
async function shrink(src){const i=new Image();i.src=src;await i.decode();const w=Math.min(360,i.naturalWidth),c=document.createElement('canvas');c.width=w;c.height=Math.round(w*i.naturalHeight/i.naturalWidth);
 const x=c.getContext('2d');x.fillStyle='#15151a';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);const u=c.toDataURL('image/jpeg',.8);c.width=c.height=0;return u}
const pic=w=>{const p=KEPT&&KEPT.pics&&KEPT.pics[w.id];return p?`<img src="${p.u}" data-ph="${w.id}" alt="" decoding="async">`:portrait(w)};
function cards(g){if(!localPhotosReady&&!KEPT)KEPT=quick(g);
 if(!localPhotosReady&&!late&&!(KEPT&&KEPT.key===keyOf(g)))return '';let h=[];try{h=hand(g)}catch(e){console.warn('title cards',e)}
 return h.map(([w,t],i)=>`<div class="tkc ${w.al==='f'?'fc':'hl'} c${i}${t?' ch':''}"><div class="tcf ph"><div class="tcp">${pic(w)}</div><div class="tcb"><b class="tcn${w.name.length>13?' ln':''}">${esc(w.name)}</b></div>${t?`<i class="tcbelt">${esc(t)}</i>`:''}</div></div>`).join('')}

/* ---------------- behind the hand: three stage lights (style.css, .ttbg). Nothing busier: the cards are the only detail up here ---------------- */
const LIGHTS='<div class="ttbg"><i class="l"></i><i class="r"></i><i class="m"></i></div>';

/* ---------------- the menu ---------------- */
const lookSt=t=>t?`--b0:${t.pal[0]};--b1:${t.pal[1]};--ba:${t.pal[2]};--bb:${t.pal[3]};--bart:${t.art.bk||'none'}`:'';
function plate(g){if(!g)return `<button class="ttgo first" onclick="titleNew()"><span class="ttk">Your first season</span><b class="ttn">New game</b><span class="tts">Draft a roster and take on a rival show</span></button>`;
 const s=showsOf(g),lk=s.br||null,t=brThemeId(lk),turn=g.turn==='mine';
 const sub=[g.sub&&g.k==='league'?g.sub.replace(/^League \w+ · /,''):g.sub,g.fans?fmtFans(g.fans)+' fans':''].filter(Boolean).join(' · ');
 return `<button class="ttgo" style="${lookSt(t)}" onclick="titlePlay()"><span class="ttk">${turn?"It's your turn":'Continue'}</span><b class="ttn">${s.p?brNameId(lk,s.p):esc(g.t)}</b><span class="tts">${esc([s.p?(s.ai?'vs '+s.ai:g.t):'',sub].filter(Boolean).join(' · '))}</span></button>`}
/* two tiles to a row, each name on two lines; a note goes above the name, and only when it says something the player needs */
const tile=(t,f,note,cls)=>`<button class="ttm${cls?' '+cls:''}" ${f?`onclick="${f}"`:'disabled'}>${note?`<span>${note}</span>`:''}<b>${t.replace('|',' <br>')}</b></button>`;
function menu(l,g){const wait=l.filter(x=>x.turn==='mine'&&x!==g).length;
 return [g&&tile('Single|player',"titlePage('solo')"),
  tile('Online|leagues',"titlePage('league')",wait?`Your turn in ${wait}`:''),
  tile('Create a|wrestler','openCaws()'),
  tile('Training|camp','titleCamp()'),
  tile('Battle for|Meatopia','','Coming soon',g?'wide':'')].filter(Boolean).join('')}

/* ---------------- the pages: every saved game of one kind, and the ways to start another ---------------- */
function row(g){const s=showsOf(g),t=brThemeId(s.br),nm=s.p||g.t,mine=g.turn==='mine';
 const k=mine?"It's your turn":g.active?'Playing now':g.turn==='wait'?'Waiting on the others':g.k==='league'?'Online league':g.sbs?'Meatopia':g.as?'All Stars':'2026 roster';
 const sub=[s.p?g.t:'',String(g.sub||'').replace(/^League \w+ · /,'')].filter(Boolean).map(esc).join('<br>');
 return `<div class="ttrw${mine?' mine':g.turn==='wait'?' wait':''}"><button class="ttgo" style="${lookSt(t)}" onclick="titleOpen('${g.k}','${g.id}')"><span class="ttk">${k}</span><b class="ttn">${s.p?brNameId(s.br,nm):esc(nm)}</b><span class="tts">${sub}</span><span class="ttfc" aria-hidden="true">${(g.fc||[]).map(w=>`<i>${facePic(w,g.as)}</i>`).join('')}</span></button><button class="ttmo" onclick="gameMenu('${g.k}','${g.id}',${g.cur?1:0})" aria-label="More options for ${esc(nm)}">⋯</button></div>`}
function page(){const lg=PAGE==='league',l=games().filter(g=>(g.k==='league')===lg);
 /* your turn first, then the one that's open, then the last played */
 const rank=g=>g.turn==='mine'?0:g.active?1:2;l.sort((a,b)=>rank(a)-rank(b)||(b.at||0)-(a.at||0));
 const none=lg?'Two to four GMs, each running a show from their own device. Book when it suits you: the week airs once everyone’s card is in.':'Your saved games will be listed here.';
 return `<div class="ttpg"><button class="ttbk" onclick="titleBack()">‹ Main menu</button><h1>${lg?'Online leagues':'Single player'}</h1>
 <div class="ttsc">${l.length?`<div class="ttls">${l.map(row).join('')}</div>`:`<p class="ttno">${none}</p>`}
 ${inApp()||!IOS?'':'<p class="ttbn">You’re in a browser tab, which keeps its own saves. To play one of these in the home-screen app, tap ⋯ → Move.</p>'}</div>
 <div class="ttac"><div class="ttms">${lg?tile('Host a league','mpHostForm()','','go')+tile('Join a league','mpJoinForm()'):tile('New game','titleNew()','','wide go')}</div>
 <div class="ttft"><button onclick="rcvForm()">Receive a game</button><button onclick="titleSaves()">Saves &amp; backups</button></div></div></div>`}
function html(){if(PAGE)return page();const l=games(),g=target(l),as=live(g)?S.as:g&&g.as;
 return `<div class="tthand" aria-hidden="true" style="--cardbg:url(${as?'card-bg-80s.jpg':'card-bg.jpg'})">${LIGHTS}${cards(g)}</div>
 <div class="ttmain"><h1 class="ttlogo">TKSIM</h1><nav class="ttnav" aria-label="Main menu">${plate(g)}<div class="ttms">${menu(l,g)}</div></nav>
 <div class="ttft"><button onclick="titleSaves()">Saves &amp; backups</button><span>${APP_VERSION}</span></div></div>`}
/* The cards are dealt in once, when the menu opens. A redraw while it's up (artwork or photos arriving, a sync) changes only the
   parts that differ and keeps each card's own .tcf, which carries the deal, so nothing is dealt twice. A pixel look fills in its
   own picture (looks.js, data-lk), so its src doesn't count as a difference. */
const plain=h=>h.replace(/src="[^"]*"(?= data-lk=)/g,'');
const parts=h=>{const t=document.createElement('template');t.innerHTML=h;const c=t.content;return {hand:c.querySelector('.tthand'),cards:[...c.querySelectorAll('.tthand>.tkc')],main:c.querySelector('.ttmain')}};
function patch(e,h){const a=parts(BUILT),b=parts(h),hand=e.querySelector('.tthand'),live=[...e.querySelectorAll('.tthand>.tkc')],main=e.querySelector('.ttmain');
 if(!hand||!main||!b.hand||live.length!==a.cards.length||(live.length&&live.length!==b.cards.length))return false;
 if(a.hand.getAttribute('style')!==b.hand.getAttribute('style'))hand.setAttribute('style',b.hand.getAttribute('style'));
 if(!live.length&&b.cards.length){hand.append(...b.cards);deal(e)}
 else b.cards.forEach((c,i)=>{if(plain(a.cards[i].outerHTML)===plain(c.outerHTML))return;live[i].className=c.className;live[i].querySelector('.tcf').innerHTML=c.querySelector('.tcf').innerHTML});
 if(a.main.outerHTML!==b.main.outerHTML)main.replaceWith(b.main);return true}
/* the deal waits for the pictures and for the phone to finish opening the game (a few smooth frames in a row), or it would be over
   before anyone saw it: 1.2 s at most. A phone saving power draws 30 frames a second, which counts as smooth.
   v1210: the small copies don't wait for any of that. They're there to be seen at once, and a busy phone held them back the whole 1.2 s */
function deal(e){const hand=e.querySelector('.tthand');if(!hand||!hand.querySelector('.tkc'))return;const t0=performance.now(),now=!!(KEPT&&KEPT.pics),late=()=>performance.now()-t0>1200,frame=()=>new Promise(ok=>{const t=setTimeout(ok,120);requestAnimationFrame(()=>{clearTimeout(t);ok()})});
 const imgs=()=>[...hand.querySelectorAll('.tcp img')],drawn=i=>i.complete&&(!i.dataset.lk||/^blob:/.test(i.src));
 (async()=>{try{while(!late()&&(!now&&document.readyState!=='complete'||!imgs().every(drawn)))await frame();
  const bg=new Set();[...imgs(),...hand.querySelectorAll('.tcf')].forEach(x=>{for(const m of getComputedStyle(x).backgroundImage.matchAll(/url\("([^"]+)"\)/g))bg.add(m[1])});
  const dec=i=>i.decode?i.decode().catch(()=>{}):0;await Promise.race([Promise.all([...imgs().map(dec),...[...bg].map(u=>{const i=new Image();i.src=u;return dec(i)})]),new Promise(ok=>setTimeout(ok,now?200:600))]);
  for(let n=0,p=performance.now();!now&&n<4&&!late();){await frame();const q=performance.now();n=q-p<50?n+1:0;p=q}}catch(x){console.warn('title cards',x)}
  hand.classList.add('go');if(!SHOWN)SHOWN={t:performance.now(),q:now?'from their quick copies':imgs().length?'from the full photos':'without photos'}})()}
function draw(){const e=$id('ttl');if(!e)return;if(!MENUT)MENUT=performance.now();e.classList.toggle('pg',!!PAGE);const h=html();if(h===BUILT)return;const f=e.contains(document.activeElement)?[...e.querySelectorAll('button')].indexOf(document.activeElement):-1;
 if(!BUILT||!patch(e,h)){e.innerHTML=h;deal(e)}BUILT=h;if(f>=0&&!e.contains(document.activeElement)){const b=e.querySelectorAll('button')[f];if(b)b.focus()}}
window.titleRefresh=()=>{if(UP)draw();handSoon()};
window.titleShow=function(pg){if(typeof LIVE!=='undefined'&&LIVE)return;if(typeof TUT!=='undefined'&&TUT){TUT=null;tutHide()}if(S)try{save()}catch(e){}
 /* up first, so closing a sheet doesn't bring on the next one */
 if(!UP){UP=true;BUILT='';KEPT=null;TRIED=null;const e=document.createElement('div');e.id='ttl';document.body.insertBefore(e,$id('modal'));document.documentElement.classList.add('ttlon');$id('app').inert=true}
 if(modalUp())closeModal();titlePage(pg||'')};
window.titlePage=function(pg){const e=$id('ttl');if(!e)return;if(pg!==PAGE){const kb=e.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
  PAGE=pg;BUILT='';e.innerHTML='';e.scrollTop=0;draw();if(kb){const b=e.querySelector('.ttgo,button');if(b)b.focus()}}else draw()};
/* true: there was a page to leave */
window.titleBack=function(){if(!PAGE)return false;titlePage('');return true};
/* quiet: the game about to be drawn draws itself */
window.titleHide=function(quiet){if(!UP)return;UP=false;PAGE='';const e=$id('ttl');if(e)e.remove();document.documentElement.classList.remove('ttlon');$id('app').inert=false;
 if(quiet)return;ANIM=true;render();setTimeout(()=>{try{afterIdle()}catch(e){}},60)};

/* ---------------- what the buttons do ---------------- */
function play(g){if(g.active)return titleHide();if(g.k==='league')return mpOpen(g.id);if(g.cur)return openActiveSolo();openSolo(g.id)}
window.titlePlay=function(){const g=target(games());g?play(g):titleNew()};
window.titleOpen=function(k,id){const g=games().find(x=>x.k===k&&x.id===id);if(g)play(g)};
/* a fresh start: the solo game you were playing goes on the shelf first, so nothing is written over */
async function clear(){if(ON()||S||soloState()){try{await shelveSolo()}catch(e){console.warn(e);toast("Couldn't put your current game away — your device may be out of storage.");return false}leaveLeagueView();S=null;tab='home';render()}return true}
window.titleNew=async function(){if(await clear()){titleHide()}};
window.titleCamp=async function(){if(!await clear())return;draw();campStart()};
window.titleSaves=function(){openModal(`<div class="h mhd">Saves &amp; backups</div>${cloudCard()}
 <div class="card"><div class="h small">This device</div><div class="muted tiny" style="margin:2px 0 8px">Every game saves here on its own. A backup is one file with all your games, league seats and photos.${localPhotosReady?PSAVED===null?' This device isn’t letting the game keep photos, so they’re put back each time you open it.':` ${Object.keys(PSAVED).filter(k=>!k.startsWith('cut:')).length} photos are saved here.${PACKLOST?` None were here when the game opened${PACKFROM.copy+PACKFROM.net?`, so they ${PACKFROM.copy>PACKFROM.net?'came back from a second copy on this device':'were downloaded again'}`:''}.`:''}${PHT.all>3000?` They took ${(PHT.all/1000).toFixed(1)} seconds to load this time${PHT.open>1000?`, ${(PHT.open/1000).toFixed(1)} of them waiting for this device’s storage to open`:''}.`:''}${SHOWN?` The menu opened after ${(MENUT/1000).toFixed(1)} seconds, and its cards ${((SHOWN.t-MENUT)/1000).toFixed(1)} after that, ${SHOWN.q}. ${HSIG||HANDQ?'Quick copies are saved for next time.':'No quick copies are saved.'}`:''}`:''}</div>
 <div class="row"><button class="btn sec" onclick="backupAll()">Back up all</button><button class="btn sec" onclick="restoreAll()">Restore backup</button></div>
 <button class="btn sec" onclick="rcvForm()">Receive a game</button></div><button class="btn ghost" onclick="closeModal()">Back</button>`)};

/* ---------------- a mouse and keyboard: arrows walk the menu; the game's own shortcuts wait ---------------- */
window.addEventListener('keydown',e=>{if(!UP||modalUp()||e.ctrlKey||e.metaKey||e.altKey)return;
 const d={ArrowDown:[0,1],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowLeft:[-1,0]}[e.key];
 if(d){const l=[...document.querySelectorAll('#ttl button:enabled')],at=document.activeElement;
  if(!l.includes(at))(l.find(b=>b.matches('.ttgo'))||l[0]).focus();
  else{/* the nearest button that way, keeping to the same column or row where there is one */
   const a=at.getBoundingClientRect(),gap=(p,q,r,s)=>Math.max(0,r-q,p-s);let best=null,min=1/0;
   for(const b of l){if(b===at)continue;const r=b.getBoundingClientRect(),dx=r.left-a.left,dy=r.top-a.top;
    if(d[0]?(dx*d[0]<=1||gap(a.top,a.bottom,r.top,r.bottom)>0):dy*d[1]<=1)continue;
    const c=d[0]?Math.abs(dx):Math.abs(dy)+gap(a.left,a.right,r.left,r.right)*.1+Math.abs(dx)*.01;if(c<min){min=c;best=b}}
   if(best)best.focus()}
  e.preventDefault();e.stopPropagation()}
 else if(e.key==='Escape'&&PAGE){e.preventDefault();e.stopPropagation();titleBack()}
 else if(e.key==='Enter'&&!PAGE&&document.activeElement===document.body){e.preventDefault();e.stopPropagation();titlePlay()}
 else if(/^[0-9]$/.test(e.key))e.stopPropagation()},true);

/* ---------------- hooks ---------------- */
hookStep('newGame','title: a new game starts',{before(){titleHide(true)}});
hookStep('afterSoloLoad','title: a saved game opens',{before(){titleHide(true)}});
hookStep('mpSolo','title: back to the solo game',{before(){titleHide(true)}});
hookStep('go','title: a tab opens',{before(){titleHide(true)}});
/* a league may have to be fetched first: the title waits for it, and stays if it can't be had */
hookStep('mpOpen','title: a league opens',{before(ctx,code){const g=mpGames().find(x=>x.code===code);if(g&&LS.get('tksim_game_'+code))titleHide(true)}});
hookStep('mpFetch','title: a league arrives',{after(c,r,g){Promise.resolve(r).then(()=>{if(UP&&LMP&&g&&LMP.code===g.code)titleHide()})}});
hookStep('mpJoin','title: a league is joined',{before(c){c.was=LMP&&LMP.code},after(c,r){Promise.resolve(r).then(()=>{if(UP&&LMP&&LMP.code!==c.was)titleHide()})}});
hookStep('render','title: keep it current',{after(){if(UP)draw();handSoon()}});

/* ---------------- opening the game ---------------- */
if(!BOOT_Q&&!BOOT_J){const open=()=>{try{if(!modalUp())titleShow()}finally{document.documentElement.classList.remove('ttboot');if(!UP)render()}};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',open,{once:true});else open()}
const photosLoaded=()=>{localPhotosReady=true;if(KEPT&&KEPT.pics&&stale())KEPT=null;titleRefresh()};
Promise.resolve(IMGREADY).then(photosLoaded,photosLoaded);
setTimeout(()=>{late=true;titleRefresh()},12000);
})();
