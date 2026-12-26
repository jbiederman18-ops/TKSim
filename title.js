/* ===================== THE TITLE SCREEN =====================
   What the game opens on: the TKSIM wordmark, a hand of wrestler cards, a Continue plate painted in your show's own look
   (brand.js) and the main menu. It lies over the page (#ttl, under the sheets), so whatever is loaded is already drawn behind
   it and Continue is instant; the page underneath is inert until it goes. While it's up (titleUp) nothing starts by itself:
   the tour, camp lessons, a rival's draft pick and league catch-ups all wait (tutAuto, campAuto, draftHold,
   afterIdle), and titleHide() redraws the game, which sets them off.
   It goes away when a game starts or opens (newGame, afterSoloLoad, mpOpen…, go). It's skipped when the game was opened from
   an alert or an invite link. Loaded last. */
'use strict';
(function(){
let UP=false,BUILT='';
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
 if(live(g))sbsLooks();/* sbsmode.js: this can draw before the game's first render */
 if(live(g)&&S.phase!=='rookies'){const l=ownList('p').filter(hasPhoto).sort((a,b)=>(isChamp(b.id)?1:0)-(isChamp(a.id)?1:0)||ovr(b)-ovr(a));if(l.length>=HAND)return l.slice(0,HAND).map(w=>[w,(titlesOf(w.id)[0]||{}).n])}
 const stars=RAW.trim().split('\n').map(l=>stub(l.trim())).filter(w=>IMG[w.id]).sort((a,b)=>b.v-a.v).slice(0,30);
 const l=stars.length>=HAND&&!(live(g)&&S.sbs)?stars:sbsCast().map(x=>stub(x,1)).sort((a,b)=>b.v-a.v);
 return turn(l,HAND).map(w=>[w,null])}
function cards(g){let h=[];try{h=hand(g)}catch(e){console.warn('title cards',e)}
 return h.map(([w,t],i)=>`<div class="tkc ${w.al==='f'?'fc':'hl'} c${i}${t?' ch':''}"><div class="tcf ph"><div class="tcp">${portrait(w)}</div><div class="tcb"><b class="tcn${w.name.length>13?' ln':''}">${esc(w.name)}</b></div>${t?`<i class="tcbelt">${esc(t)}</i>`:''}</div></div>`).join('')}

/* ---------------- behind the hand: three stage lights (style.css, .ttbg). Nothing busier: the cards are the only detail up here ---------------- */
const LIGHTS='<div class="ttbg"><i class="l"></i><i class="r"></i><i class="m"></i></div>';

/* ---------------- the menu ---------------- */
function plate(g){if(!g)return `<button class="ttgo first" onclick="titleNew()"><span class="ttk">Your first season</span><b class="ttn">New game</b><span class="tts">Draft a roster and take on a rival show</span></button>`;
 const s=showsOf(g),lk=s.br||null,t=brThemeId(lk),turn=g.turn==='mine';
 const st=t?`--b0:${t.pal[0]};--b1:${t.pal[1]};--ba:${t.pal[2]};--bb:${t.pal[3]};--bart:${t.art.bk||'none'}`:'';
 const sub=[g.sub&&g.k==='league'?g.sub.replace(/^League \w+ · /,''):g.sub,g.fans?fmtFans(g.fans)+' fans':''].filter(Boolean).join(' · ');
 return `<button class="ttgo" style="${st}" onclick="titlePlay()"><span class="ttk">${turn?"It's your turn":'Continue'}</span><b class="ttn">${s.p?brNameId(lk,s.p):esc(g.t)}</b><span class="tts">${esc([s.p?(s.ai?'vs '+s.ai:g.t):'',sub].filter(Boolean).join(' · '))}</span></button>`}
/* two tiles to a row, each name on two lines; a note goes above the name, and only when it says something the player needs */
function menu(l,g){const wait=l.filter(x=>x.turn==='mine'&&x!==g).length;
 const tile=(t,f,note)=>`<button class="ttm" ${f?`onclick="${f}"`:'disabled'}>${note?`<span>${note}</span>`:''}<b>${t.replace('|',' <br>')}</b></button>`;
 return [g&&tile('New|game','titleNew()'),
  l.length&&tile('Your|games','openGames()',wait?`Your turn in ${wait}${wait>1?' leagues':' league'}`:''),
  tile('Battle for|Meatopia','','Coming soon'),
  tile('Create a|wrestler','openCaws()'),
  tile('Online|league','titleLeague()'),
  tile('Training|camp','titleCamp()')].filter(Boolean).join('')}
function html(){const l=games(),g=target(l),as=live(g)?S.as:g&&g.as;
 return `<div class="tthand" aria-hidden="true" style="--cardbg:url(${as?'card-bg-80s.jpg':'card-bg.jpg'})">${LIGHTS}${cards(g)}</div>
 <div class="ttmain"><h1 class="ttlogo">TKSIM</h1><nav class="ttnav" aria-label="Main menu">${plate(g)}<div class="ttms">${menu(l,g)}</div></nav>
 <div class="ttft"><button onclick="titleSaves()">Saves &amp; backups</button><span>${APP_VERSION}</span></div></div>`}
/* The cards are dealt in once, when the menu opens. A redraw while it's up (artwork or photos arriving, a sync) changes only the
   parts that differ and keeps each card's own .tcf, which carries the deal, so nothing is dealt twice. A pixel look fills in its
   own picture (looks.js, data-lk), so its src doesn't count as a difference. */
const plain=h=>h.replace(/src="[^"]*"(?= data-lk=)/g,'');
const parts=h=>{const t=document.createElement('template');t.innerHTML=h;const c=t.content;return {hand:c.querySelector('.tthand'),cards:[...c.querySelectorAll('.tthand>.tkc')],main:c.querySelector('.ttmain')}};
function patch(e,h){const a=parts(BUILT),b=parts(h),hand=e.querySelector('.tthand'),live=[...e.querySelectorAll('.tthand>.tkc')],main=e.querySelector('.ttmain');
 if(!hand||!main||live.length!==b.cards.length||a.cards.length!==b.cards.length)return false;
 if(a.hand.getAttribute('style')!==b.hand.getAttribute('style'))hand.setAttribute('style',b.hand.getAttribute('style'));
 b.cards.forEach((c,i)=>{if(plain(a.cards[i].outerHTML)===plain(c.outerHTML))return;live[i].className=c.className;live[i].querySelector('.tcf').innerHTML=c.querySelector('.tcf').innerHTML});
 if(a.main.outerHTML!==b.main.outerHTML)main.replaceWith(b.main);return true}
/* the deal waits for the pictures and for the phone to finish opening the game (a few smooth frames in a row), or it would be over
   before anyone saw it: 2 s at most */
function deal(e){const hand=e.querySelector('.tthand');if(!hand)return;const t0=performance.now(),late=()=>performance.now()-t0>2000,frame=()=>new Promise(ok=>{const t=setTimeout(ok,120);requestAnimationFrame(()=>{clearTimeout(t);ok()})});
 const imgs=()=>[...hand.querySelectorAll('.tcp img')],drawn=i=>i.complete&&(!i.dataset.lk||/^blob:/.test(i.src));
 (async()=>{try{while(!late()&&(document.readyState!=='complete'||!imgs().every(drawn)))await frame();
  const bg=new Set();[...imgs(),...hand.querySelectorAll('.tcf')].forEach(x=>{for(const m of getComputedStyle(x).backgroundImage.matchAll(/url\("([^"]+)"\)/g))bg.add(m[1])});
  const dec=i=>i.decode?i.decode().catch(()=>{}):0;await Promise.race([Promise.all([...imgs().map(dec),...[...bg].map(u=>{const i=new Image();i.src=u;return dec(i)})]),new Promise(ok=>setTimeout(ok,600))]);
  for(let n=0,p=performance.now();n<4&&!late();){await frame();const q=performance.now();n=q-p<34?n+1:0;p=q}}catch(x){console.warn('title cards',x)}
  hand.classList.add('go')})()}
function draw(){const e=$id('ttl');if(!e)return;const h=html();if(h===BUILT)return;const f=e.contains(document.activeElement)?[...e.querySelectorAll('button')].indexOf(document.activeElement):-1;
 if(!BUILT||!patch(e,h)){e.innerHTML=h;deal(e)}BUILT=h;if(f>=0&&!e.contains(document.activeElement)){const b=e.querySelectorAll('button')[f];if(b)b.focus()}}
window.titleRefresh=()=>{if(UP)draw()};
window.titleShow=function(){if(typeof LIVE!=='undefined'&&LIVE)return;if(typeof TUT!=='undefined'&&TUT){TUT=null;tutHide()}if(S)try{save()}catch(e){}
 /* up first, so closing a sheet doesn't bring on the next one */
 if(!UP){UP=true;BUILT='';const e=document.createElement('div');e.id='ttl';document.body.insertBefore(e,$id('modal'));document.documentElement.classList.add('ttlon');$id('app').inert=true}
 if(modalUp())closeModal();draw()};
/* quiet: the game about to be drawn draws itself */
window.titleHide=function(quiet){if(!UP)return;UP=false;const e=$id('ttl');if(e)e.remove();document.documentElement.classList.remove('ttlon');$id('app').inert=false;
 if(quiet)return;ANIM=true;render();setTimeout(()=>{try{afterIdle()}catch(e){}},60)};

/* ---------------- what the buttons do ---------------- */
window.titlePlay=function(){const g=target(games());if(!g)return titleNew();if(g.active)return titleHide();
 if(g.k==='league')return mpOpen(g.id);if(g.cur)return openActiveSolo();openSolo(g.id)};
/* a fresh start: the solo game you were playing goes on the shelf first, so nothing is written over */
async function clear(){if(ON()||S||soloState()){try{await shelveSolo()}catch(e){console.warn(e);toast("Couldn't put your current game away — your device may be out of storage.");return false}leaveLeagueView();S=null;tab='home';render()}return true}
window.titleNew=async function(){if(await clear()){titleHide()}};
window.titleCamp=async function(){if(!await clear())return;draw();campStart()};
window.titleLeague=function(){openModal(`<div class="h mhd">Online league</div><p class="muted" style="margin-top:0">Two to four GMs, each running a show from their own device. Book when it suits you: the week airs once everyone's card is in.</p>
 <button class="btn" onclick="mpHostForm()">Host a league</button><button class="btn sec" onclick="mpJoinForm()">Join a league</button><button class="btn ghost" onclick="closeModal()">Back</button>`)};
window.titleSaves=function(){openModal(`<div class="h mhd">Saves &amp; backups</div>${cloudCard()}
 <div class="card"><div class="h small">This device</div><div class="muted tiny" style="margin:2px 0 8px">Every game saves here on its own. A backup is one file with all your games, league seats and photos.</div>
 <div class="row"><button class="btn sec" onclick="backupAll()">Back up all</button><button class="btn sec" onclick="restoreAll()">Restore backup</button></div>
 <button class="btn sec" onclick="rcvForm()">Receive a game</button></div><button class="btn ghost" onclick="closeModal()">Back</button>`)};

/* ---------------- a mouse and keyboard: arrows walk the menu; the game's own shortcuts wait ---------------- */
window.addEventListener('keydown',e=>{if(!UP||modalUp()||e.ctrlKey||e.metaKey||e.altKey)return;
 const d={ArrowDown:[0,1],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowLeft:[-1,0]}[e.key];
 if(d){const l=[...document.querySelectorAll('#ttl button:enabled')],at=document.activeElement;
  if(!l.includes(at))l[0].focus();
  else{/* the nearest button that way, keeping to the same column or row where there is one */
   const a=at.getBoundingClientRect(),gap=(p,q,r,s)=>Math.max(0,r-q,p-s);let best=null,min=1/0;
   for(const b of l){if(b===at)continue;const r=b.getBoundingClientRect(),dx=r.left-a.left,dy=r.top-a.top;
    if(d[0]?(dx*d[0]<=1||gap(a.top,a.bottom,r.top,r.bottom)>0):dy*d[1]<=1)continue;
    const c=d[0]?Math.abs(dx):Math.abs(dy)+gap(a.left,a.right,r.left,r.right)*.1+Math.abs(dx)*.01;if(c<min){min=c;best=b}}
   if(best)best.focus()}
  e.preventDefault();e.stopPropagation()}
 else if(e.key==='Enter'&&document.activeElement===document.body){e.preventDefault();e.stopPropagation();titlePlay()}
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
hookStep('render','title: keep it current',{after(){if(UP)draw()}});

/* ---------------- opening the game ---------------- */
if(!BOOT_Q&&!BOOT_J){const open=()=>{try{if(!modalUp())titleShow()}finally{document.documentElement.classList.remove('ttboot')}};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',open,{once:true});else open();
 if(IMGREADY)IMGREADY.then(()=>titleRefresh(),()=>{})}
})();
