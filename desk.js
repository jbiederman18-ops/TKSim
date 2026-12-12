/* Tony Khan Simulator — desktop layout and mouse & keyboard controls (v374).
   The game was laid out for a phone: one 640px column with a tab bar along the bottom. On a computer screen (1100px and
   wider) this file:
     Layout   — moves the tabs up into the header, widens the column, puts Home, the Office, Titles and Settings in two
                columns, opens sheets as centred dialogs instead of bottom sheets, and docks the booking pick sheet down
                the right side so the card table stays in view (tap another slot on the table to switch to it).
     Mouse    — right-click a wrestler card for their details (the mouse version of holding it); hover feedback on buttons, chips, cards and rows; pointer cursors on everything clickable; a mouse wheel
                scrolls sideways rows (cards, shapes, tabs) without holding Shift.
     Keyboard — 1–6 switch tabs (Home, Book, Roster, Arcs, Titles, Office) and 0 opens Settings; A–E answer a lettered
                choice (office line, showdowns, live calls); Esc closes the open sheet the
                same way a click on the dimmed backdrop does; Tab reaches every clickable panel, and Enter or Space
                presses it. (Already in the game: Space/Enter/→ advance showdowns and the star reveal, Esc closes the
                pick sheet, ←/→/Enter/Esc drive the tutorial.)
   Loaded after cards.js so its styles sit on top. Nothing here changes how the game plays. */
'use strict';
(function(){
const MQ='(min-width:1100px)';
const desk=()=>window.matchMedia(MQ).matches;
window.deskOn=desk;
/* the booking sheet is a side panel at this width (cards.js asks, so it centres the slot in the whole window) */
window.tcSide=desk;

const css=`
@media ${MQ}{
 body:not(.tv){--dk-side:min(600px,42vw);--dk-book:900px}
 /* tabs live in the header */
 body:not(.tv) header.top{min-height:60px;padding-left:24px;padding-right:24px}
 body:not(.tv) nav.tabs{top:0;bottom:auto;left:50%;right:auto;transform:translateX(-50%)!important;height:60px;padding:0;gap:2px;background:none;box-shadow:none;z-index:7;align-items:stretch}
 body:not(.tv) nav.tabs:before,body:not(.tv) nav.tabs:after{display:none}
 body:not(.tv) nav.tabs button{flex:none;flex-direction:row;gap:8px;padding:0 18px;font-size:13px;letter-spacing:.12em;background:none!important;color:#8a857b}
 body:not(.tv) nav.tabs button svg{width:18px;height:18px}
 body:not(.tv) nav.tabs button.on{color:var(--ink)!important}
 body:not(.tv) nav.tabs button.on:before{top:13px;bottom:13px;left:2px;right:2px;height:auto}
 body:not(.tv) nav.tabs.kb{display:flex}
 /* a wider page */
 body:not(.tv) main{max-width:1120px;padding:22px 28px 56px}

 body:not(.tv) main.t-book{max-width:var(--dk-book)}
 body:not(.tv) main:not([class*="t-"]){max-width:760px}
 body:not(.tv) main .chips{flex-wrap:wrap;overflow:visible;margin:0;padding:0 0 2px;gap:5px}
 body:not(.tv) main .chips .flsep{display:none}
 body:not(.tv) .tcdock.tcsheet .tcsc,body:not(.tv) .tcdock.tcsheet .tcshc{flex-wrap:wrap;overflow:visible;row-gap:6px}
 /* two columns on the read-and-decide screens: the show (or the page's banner) across the top, panels below */
 body:not(.tv) main.t-home,body:not(.tv) main.t-office,body:not(.tv) main.t-menu{columns:2;column-gap:20px}
 body:not(.tv) main.t-home>*,body:not(.tv) main.t-office>*,body:not(.tv) main.t-menu>*{break-inside:avoid}
 body:not(.tv) main.t-home>:first-child,body:not(.tv) main.t-office>:first-child,body:not(.tv) main.t-menu>:first-child,
 body:not(.tv) main>.mpb,body:not(.tv) main>.dk-span{column-span:all}
 /* card grids fill the width instead of growing the cards */
 html.tcards body:not(.tv) main .cgrid,html.tcards body:not(.tv) main .tcrg{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:18px 12px}
 html.tcards body:not(.tv) main .cgrid .tkc,html.tcards body:not(.tv) main .tcrg .tkc{--w:140px}
 /* sheets open as centred dialogs */
 body:not(.tv) #modal:not(.lobbyM){bottom:0;align-items:center;padding:24px}
 body:not(.tv) #modal:not(.lobbyM):before,body:not(.tv) #modal:not(.lobbyM):after{display:none}
 body:not(.tv) #modal:not(.lobbyM)>.sheet{max-width:760px;max-height:min(90vh,1100px);padding-bottom:26px;box-shadow:0 0 0 1px #2a2a30,0 30px 80px rgba(0,0,0,.8)}
 body:not(.tv) #modal:not(.lobbyM) .eddock{bottom:-26px;margin-bottom:-26px}
 /* v552: the star reveal fills the window (style.css) — no centred box, no gap round the edge */
 body:not(.tv) #modal:has(#srv){padding:0}
 body:not(.tv) #modal:has(#srv)>.sheet{max-width:none;max-height:none;height:100vh;padding:28px 32px 26px;box-shadow:none}
 body:not(.tv) #modal:has(#srv) #srv{max-width:960px}
}
/* the pick sheet docks down the right; the card table slides left to make room and stays clickable */
@media ${MQ}{
 body:not(.tv) .tcdock.tcsheet{left:auto;right:0;top:60px;bottom:0;width:var(--dk-side);max-width:none;margin:0;height:auto;transform:none;padding-bottom:0;box-shadow:-1px 0 0 var(--gold3)}
 body:not(.tv) .tcdock.tcsheet.enter{animation:dkside .28s cubic-bezier(.2,.9,.3,1) both}
 body:not(.tv) .tcdock.tcsheet:not(.tall) .tcsb{padding-bottom:0;overflow-y:auto}
 body:not(.tv) .tcdock.tcsheet .tcpull{display:none}
 body:not(.tv) .tcdock.tcsheet .tcsh{padding-top:14px}
 body:not(.tv) .tcscrim{display:none}
 body:not(.tv):has(.tcdock.tcsheet) main.t-book{margin-left:max(20px,calc((100vw - var(--dk-side) - var(--dk-book))/2));margin-right:var(--dk-side)}
 html.tcards body:not(.tv) .tcgrid{grid-template-columns:repeat(auto-fill,minmax(128px,1fr))}
 html.tcards body:not(.tv) .tcgrid .tkc{--w:128px}
}
/* big monitors */
@media (min-width:1700px){body:not(.tv){--dk-book:1000px}body:not(.tv) main{max-width:1320px}}
@keyframes dkside{from{transform:translateX(100%)}}
/* mouse: show what can be clicked */
@media (hover:hover) and (pointer:fine){
 [onclick],[data-tcs],[data-tcpick],[data-tcx],[data-tcw],.tcdrop,summary,label[for],select{cursor:pointer}
 button:not(:disabled):hover,.chip:not(:disabled):hover,a.btn:hover{filter:brightness(1.18)}
 nav.tabs button:not(.on):hover{color:#e8e2d4!important}
 .tile:hover,.card[onclick]:hover,.slot:hover,.tcs:hover,details.card>summary:hover{box-shadow:inset 0 0 0 1px rgba(207,171,85,.55)}
 .tkc{transition:transform .14s ease,filter .14s ease}
 .tkc:hover:not(.used):not([aria-disabled="true"]){transform:translateY(-3px);filter:brightness(1.12)}
 .tcgrid .tkc:hover:not(.used){outline:2px solid rgba(245,207,104,.6);outline-offset:2px}
 .choice:hover{filter:brightness(1.15)}
 [role="button"]:focus-visible,[tabindex]:focus-visible{outline:2px solid var(--gold2,#f5cf68);outline-offset:2px}
}`;
const st=document.createElement('style');st.id='deskcss';st.textContent=css;document.head.appendChild(st);

/* ---------- keyboard ---------- */
const typing=t=>!!(t&&(/^(input|textarea|select)$/i.test(t.tagName)||t.isContentEditable));
const modalOpen=()=>{const m=document.getElementById('modal');return !!(m&&!m.classList.contains('hidden'))};
const TABS=['home','book','roster','arcs','titles','office'];
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return;
 if(document.getElementById('tut'))return;/* the tutorial has its own keys */
 if(e.key==='Escape'){
  if(typing(e.target)){e.target.blur();return}
  if(!modalOpen())return;
  const m=document.getElementById('modal');
  /* the same rule as a click on the dimmed backdrop: never in the middle of a showdown or the star reveal */
  if(m.classList.contains('lobbyM')||(typeof PS!=='undefined'&&PS)||(typeof ME!=='undefined'&&ME)||(typeof srOn==='function'&&srOn()))return;
  e.preventDefault();e.stopImmediatePropagation();closeModal();return}
 if(typing(e.target)||e.shiftKey)return;
 /* A–E answer a lettered choice (the office line, promo and match showdowns, live calls) */
 if(/^[a-e]$/i.test(e.key)){const box=document.getElementById('sdbox')||(modalOpen()&&document.getElementById('modal'));if(!box)return;
  const L=e.key.toUpperCase();const c=[...box.querySelectorAll('.choice')].find(x=>{const k=x.querySelector('.key');return k&&k.textContent.trim()===L&&x.offsetParent!==null});
  if(c&&!c.disabled&&!c.classList.contains('dis')){e.preventDefault();e.stopImmediatePropagation();c.click()}return}
 if(/^[0-6]$/.test(e.key)){
  if(!S||!(S.phase==='season'||S.phase==='over')||modalOpen()||(typeof LIVE!=='undefined'&&LIVE)||document.getElementById('srv'))return;
  const t=e.key==='0'?'menu':TABS[+e.key-1];if(typeof tab!=='undefined'&&tab===t)return;
  e.preventDefault();go(t)}},true);

/* Enter / Space on a clickable panel that isn't a real button */
document.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const t=e.target;
 if(!t||!t.hasAttribute||!t.hasAttribute('data-dkb'))return;e.preventDefault();t.click()});
const NATIVE=/^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL|SUMMARY|OPTION)$/;
function tag(root){(root||document).querySelectorAll('[onclick]:not([tabindex]):not([data-dkb])').forEach(el=>{
 if(NATIVE.test(el.tagName)||el.closest('button,a'))return;
 el.setAttribute('tabindex','0');el.setAttribute('data-dkb','');if(!el.hasAttribute('role'))el.setAttribute('role','button')})}
let tq=0;const mo=new MutationObserver(()=>{if(!tq)tq=requestAnimationFrame(()=>{tq=0;tag()})});
function watch(){tag();['app','modal'].forEach(id=>{const n=document.getElementById(id);if(n)mo.observe(n,{childList:true,subtree:true})})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch);else watch();

/* ---------- mouse wheel scrolls sideways rows ---------- */
function hRow(el){for(let n=el;n&&n!==document.body;n=n.parentElement){if(n.scrollWidth>n.clientWidth+2){const cs=getComputedStyle(n);
 if(/(auto|scroll)/.test(cs.overflowX)&&!(n.scrollHeight>n.clientHeight+2&&/(auto|scroll)/.test(cs.overflowY)))return n}}return null}
document.addEventListener('wheel',e=>{if(e.ctrlKey||e.shiftKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;const r=hRow(e.target);if(!r)return;
 const max=r.scrollWidth-r.clientWidth;const to=Math.max(0,Math.min(max,r.scrollLeft+e.deltaY));if(to===r.scrollLeft)return;
 e.preventDefault();r.scrollLeft=to},{passive:false});

/* right-click a wrestler card (or press I on one) for their details — the mouse version of holding it */
function cardDetails(t){const c=t&&t.closest&&t.closest('.tkc[data-tcw]');if(!c||!S||!S.w||!S.w[c.dataset.tcw]||modalOpen()||typeof showW!=='function')return false;
 if((typeof LIVE!=='undefined'&&LIVE)||document.getElementById('srv'))return false;showW(c.dataset.tcw);return true}
document.addEventListener('contextmenu',e=>{if(cardDetails(e.target))e.preventDefault()});
document.addEventListener('keydown',e=>{if((e.key==='i'||e.key==='I')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!typing(e.target)&&cardDetails(e.target))e.preventDefault()});

/* tab hints on hover */
const hint=()=>{const n=document.querySelector('nav.tabs');if(!n||n.dataset.dkh)return;n.dataset.dkh=1;n.querySelectorAll('button').forEach((b,i)=>{if(!b.title)b.title=`${b.textContent.trim()} (${i+1})`})};
const mo2=new MutationObserver(hint);const app=document.getElementById('app');if(app)mo2.observe(app,{childList:true});

/* =====================================================================================================================
   v375 — desktop conventions pass. Same rule as above: only at 1100px+, so phones never see any of it.
     1. A Go live button that never moves (header, right side, G to press) — on Book it mirrors the real Go live button,
        anywhere else it takes you to Book.
     2. Book in two panes: the card on the left, the show's health (attention, Go live, flow, production, the bill,
        feuds, locker room) in a sticky panel on the right. The panel steps aside while the pick sheet is docked.
     3. Roster: Cards / Table switch. The table lists the same wrestlers in the same order, sortable by column.
     4. Wrestler details from the roster or the draft: ‹ › (or ←/→) step through the list. No phone drag bar on dialogs.
     5. Hover info (mouse only, the browser's own delayed tooltip): stat lines, condition, Wild card.
     6. Home drops the tiles that repeat the header tabs.
     7. Draft: the best available as a wide band, Top picks in two columns, everyone available as a table.
     8. Dialog chip rows wrap; wider pages on big monitors; the version number sits beside the logo.
   ===================================================================================================================== */
const css2=`
@media ${MQ}{
 body:not(.tv) .brand .ver{position:static;align-self:flex-end;margin:0 0 3px 10px}
 html body:not(.tv) #modal:not(.lobbyM)>.sheet.sheet:not(.tv-live-sheet):before{display:none}
 body:not(.tv) #modal .chips{flex-wrap:wrap;overflow:visible;row-gap:6px}
 /* 1. the Go live button */
 body:not(.tv) .dkgo{flex:none;height:34px;padding:2px 16px 0;margin:0;border:0;border-radius:0;background:var(--gold2,#f5cf68);color:#141414;font:italic 900 15px/1 'Barlow Condensed','Barlow',sans-serif;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}
 body:not(.tv) .dkgo:disabled{background:#2a2a30;color:#77747c;cursor:default}
 body:not(.tv) .dkgo kbd{font:600 10px/1 'Barlow',sans-serif;opacity:.55;margin-left:8px;letter-spacing:0}
 /* 2. Book in two panes */
 body:not(.tv) main.t-book.dk2{max-width:1240px;display:flex;gap:24px;align-items:flex-start}
 body:not(.tv) main.t-book.dk2>.dkbl{flex:1;min-width:0}
 body:not(.tv) main.t-book.dk2>.dkbl>.card.showcard{margin-left:0;margin-right:0}
 body:not(.tv):has(.tcdock.tcsheet) main.t-book.dk2{max-width:var(--dk-book)}
 /* above the card: Needs your attention beside Goals (and the belts to crown); below it: the rest, two by two */
 body:not(.tv) main.t-book.dk2 .dktop,body:not(.tv) main.t-book.dk2 .dkbot{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start;margin:12px 0}
 body:not(.tv) main.t-book.dk2 .dktop>div,body:not(.tv) main.t-book.dk2 .dkbot>div{display:flex;flex-direction:column;gap:12px;min-width:0}
 body:not(.tv) main.t-book.dk2 .dktop>div>*,body:not(.tv) main.t-book.dk2 .dkbot>div>*{margin:0!important}
 body:not(.tv) main.t-book.dk2 .dkbot{margin-top:18px}
 body:not(.tv) main.t-book.dk2 .dkbot details.prodf:not([open]){padding:14px 16px}
 body:not(.tv):has(.tcdock.tcsheet) main.t-book.dk2 .dktop,body:not(.tv):has(.tcdock.tcsheet) main.t-book.dk2 .dkbot{grid-template-columns:minmax(0,1fr)}
 /* 3. roster table */
 body:not(.tv) main.t-roster>.mt{display:flex;align-items:center;justify-content:space-between;gap:12px}
 body:not(.tv) .dkvw{display:flex;flex:none;gap:2px}
 body:not(.tv) .dkvw button{margin:0;padding:6px 12px;border:0;background:#1d1d22;color:#8a857b;font:700 11px/1 'Barlow',sans-serif;letter-spacing:.12em;text-transform:uppercase}
 body:not(.tv) .dkvw button.on{background:var(--gold2,#f5cf68);color:#141414}
 body:not(.tv) main.dkrtab .tcrg{display:none}
 body:not(.tv) .dkrt{width:100%;border-collapse:collapse;font-size:14px;margin-top:8px}
 body:not(.tv) .dkrt th{position:sticky;top:60px;z-index:1;background:#0d0d10;text-align:right;padding:9px 10px;font:700 11px/1 'Barlow',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#8a857b;border-bottom:1px solid #2a2a30;white-space:nowrap;cursor:pointer;user-select:none}
 body:not(.tv) .dkrt th.on{color:var(--gold2,#f5cf68)}
 body:not(.tv) .dkrt th:first-child,body:not(.tv) .dkrt td:first-child{text-align:left}
 body:not(.tv) .dkrt td{padding:8px 10px;text-align:right;border-bottom:1px solid #1c1c20;font-variant-numeric:tabular-nums;white-space:nowrap}
 body:not(.tv) .dkrt tbody tr{cursor:pointer}
 body:not(.tv) .dkrt tbody tr:hover{background:#17171b}
 body:not(.tv) .dkrt tbody tr:focus-visible{outline:2px solid var(--gold2,#f5cf68);outline-offset:-2px}
 body:not(.tv) .dkrt .nm{display:flex;align-items:center;gap:10px;font-weight:700}
 body:not(.tv) .dkrt .al{width:4px;height:20px;flex:none;background:#4a8fe6}body:not(.tv) .dkrt .al.hl{background:#e6463c}
 body:not(.tv) .dkrt .belt{font:italic 800 11px/1 'Barlow Condensed','Barlow',sans-serif;color:var(--gold2,#f5cf68);letter-spacing:.06em;text-transform:uppercase}
 body:not(.tv) .dkrt .hi{color:#fff;font-weight:700}
 body:not(.tv) .dkrt .lo{color:#e6463c}body:not(.tv) .dkrt .mid{color:#e8b04a}body:not(.tv) .dkrt .dim{color:#6f6b64}
 /* 4. step through the list in wrestler details */
 body:not(.tv) .dkflip{position:absolute;top:12px;right:14px;z-index:3;display:flex;align-items:center;gap:8px;padding:4px;background:#0d0d10;box-shadow:0 0 0 1px #2a2a30;font:700 12px/1 'Barlow',sans-serif;color:#cfc9bc}
 body:not(.tv) .dkflip button{margin:0;width:30px;height:30px;padding:0;border:0;background:#2a2a30;color:#fff;font-size:20px;line-height:1}
 body:not(.tv) .dkflip button:disabled{opacity:.3}
 /* 6. Home: the tiles that repeat the header tabs */
 body:not(.tv) main.t-home .tiles>.tile[onclick="go('roster')"],body:not(.tv) main.t-home .tiles>.tile[onclick="go('titles')"],body:not(.tv) main.t-home .tiles>.tile[onclick="go('office')"]{display:none}
 /* v552: page headers (the draft, Roster, Arcs, Titles, Office, Settings and Home's show banner) bleed past the column
    edge on a phone; on a computer they line up with the panels below them */
 body:not(.tv) main>.card.showcard,body:not(.tv) main>.card.phead{margin-left:0;margin-right:0}
 /* 7. draft (v733): one column. The best available is a wide band above Top picks (two columns), the auto buttons sit small
    in the header's corner, the roster strip names its tiles, and everyone available can switch to a sortable table (Cards / Table) */
 body:not(.tv) main.dkdraft .dhead{position:relative}
 body:not(.tv) main.dkdraft .dhead .dauto{position:absolute;top:16px;right:16px;margin:0;gap:6px}
 body:not(.tv) main.dkdraft .dhead .dauto .btn{flex:none;width:auto;min-height:0;margin:0;padding:7px 12px;font-size:12px}
 body:not(.tv) main.dkdraft .dhead:has(.livebug) .dauto{top:auto;bottom:16px}
 body:not(.tv) main.dkdraft .dcstrip .dcs{gap:6px;padding:7px 0}
 body:not(.tv) main.dkdraft .dcstrip .dcl{display:inline;font:600 12px/1 'Barlow',sans-serif;font-style:normal;color:#9a958c}
 body:not(.tv) main.dkdraft .dcstrip .dcs.need .dcl{color:#f0a29b}
 body:not(.tv) main.dkdraft .dpin .bar{background:#26272d;height:6px}
 body:not(.tv) main.dkdraft .card.dqe{display:flex;align-items:baseline;gap:14px;padding:10px 16px}
 body:not(.tv) main.dkdraft .card.ttape{display:grid;grid-template-columns:auto minmax(220px,1.1fr) minmax(260px,1fr) 230px;grid-template-areas:"pic hd g btn" "pic note note btn";column-gap:24px;row-gap:6px;align-items:center;min-height:0;padding:18px 20px}
 body:not(.tv) main.dkdraft .ttape>*{grid-column:2/4;min-width:0;margin-top:0}
 body:not(.tv) main.dkdraft .ttape>.tt-bg{display:none}
 body:not(.tv) main.dkdraft .ttape>.tt-pic{grid-area:pic;position:static}
 body:not(.tv) main.dkdraft .ttape>.tt-hd{grid-area:hd;min-height:0}
 body:not(.tv) main.dkdraft .ttape .tt-n,body:not(.tv) main.dkdraft .ttape .tt-s{max-width:none}
 body:not(.tv) main.dkdraft .ttape>.tt-g{grid-area:g}
 body:not(.tv) main.dkdraft .ttape>.row.mt{grid-area:btn;flex-direction:column;align-items:stretch;gap:8px}
 body:not(.tv) main.dkdraft .ttape>.row.mt .btn{flex:none!important;margin:0}
 body:not(.tv) main.dkdraft .ttape .dpl{display:block;margin-top:3px;font:600 11px/1 'Barlow',sans-serif;letter-spacing:.02em;text-transform:none}
 body:not(.tv) main.dkdraft .dctop{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
 body:not(.tv) main.dkdraft .dctop .bbr{margin:0}
 body:not(.tv) main.dkdraft .dkdv{display:flex;justify-content:space-between;align-items:center;gap:12px}
 body:not(.tv) main.dkdraft .dkdv>.chips{margin:0}
 body:not(.tv) main.dkdtab>.cgrid{display:none}
 body:not(.tv) main.dkdraft .dkrt th{top:calc(var(--toph,60px) + var(--dpinh,70px))}
 body:not(.tv) .dkrt .fgs{display:inline-flex;gap:3px;margin-left:2px}body:not(.tv) .dkrt .fgs .fgi{width:15px;height:15px;margin:0}
 /* the Draft board: every GM's team side by side */
 body:not(.tv) main.dkdraft{max-width:1240px}
 body:not(.tv) main.dkdraft .dteams{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;align-items:start}
 body:not(.tv) main.dkdraft .dteams>.dteam{margin:0;min-width:0}
 body:not(.tv) main.dkdraft .dteam.oc{box-shadow:inset 0 3px 0 var(--red)}
 body:not(.tv) main.dkdraft .dtr .dts{max-width:40%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 body:not(.tv) main.dkdraft .dtr .dtn{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
}
@media (min-width:1800px){body:not(.tv) main{max-width:1480px}body:not(.tv) main.t-book.dk2{max-width:1400px}body:not(.tv) main.dkdraft{max-width:1400px}}
@media (min-width:1100px) and (max-width:1359px){body:not(.tv) nav.tabs button{padding:0 11px;letter-spacing:.08em}body:not(.tv) .hud .hl{display:none}body:not(.tv) .dkgo kbd{display:none}}
/* 10. tabs placed by fitTabs: --dk-navx is their left edge; dknv1 tightens them, dknv2 shows icons only */
@media ${MQ}{
 html[style*="--dk-navx"] body:not(.tv) nav.tabs{left:var(--dk-navx);transform:none!important}
 html.dknv1 body:not(.tv) nav.tabs button{padding:0 9px;gap:6px;letter-spacing:.05em}
 html.dknv1 body:not(.tv) .hud .hl,html.dknv1 body:not(.tv) .dkgo kbd{display:none}
 html.dknv1 body:not(.tv) .dkgo{padding:2px 12px 0}
 html.dknv2 body:not(.tv) nav.tabs button{font-size:0;letter-spacing:0;padding:0 13px;gap:0}
 /* 11. Titles uses the page width: the title rows sit two to a line, belts in a fixed slot so the names line up */
 body:not(.tv) main.t-titles{max-width:1120px}
 body:not(.tv) main.t-titles .tlist{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:32px}
 body:not(.tv) main.t-titles .tlist>:not(.tlrow){grid-column:1/-1}
 body:not(.tv) main.t-titles .tlist .tlrow:nth-of-type(2){border-top:0}
 body:not(.tv) main.t-titles .tbi{width:58px}
 /* 12. Home: with the tiles that repeat the tabs hidden, the ones left share the full width */
 body:not(.tv) main.t-home .tiles{grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}
}
@media (min-width:1700px){body:not(.tv) main.t-titles{max-width:1320px}}
@media (min-width:1800px){body:not(.tv) main.t-titles{max-width:1480px}}`;
const st2=document.createElement('style');st2.id='deskcss2';st2.textContent=css2;document.head.appendChild(st2);
/* =====================================================================================================================
   v686 — the booking desk. Book on a computer: your roster down the left (drag a wrestler onto the card), each segment
   on one row (what it is · the cards · how it reads), and one Go live button, in the header. Phones never see any of it.
   ===================================================================================================================== */
const css3=`
@media ${MQ}{
 /* one row per segment: the head across the top, then what it is · the cards · how it reads */
 body:not(.tv) main.t-book .tcs .tcin.dkrow{display:grid;grid-template-columns:220px auto minmax(0,1fr);grid-template-rows:auto auto;column-gap:28px;row-gap:6px;align-items:center;padding:14px 20px 14px 18px}
 body:not(.tv) main.t-book .dkrow>.tchd{grid-column:1/-1;grid-row:1;flex-wrap:nowrap}
 body:not(.tv) main.t-book .dkrow>.tchd .tctl{order:0;flex:none;flex-basis:auto;flex-wrap:nowrap}
 body:not(.tv) main.t-book .dkrow>.tchd .tcdet{padding:0;background:none;box-shadow:none;clip-path:none;font-size:12px;color:var(--mut);text-decoration:underline;text-underline-offset:3px}
 body:not(.tv) main.t-book .dkrow>.tchd .tcdet:hover{color:var(--gold);filter:none}
 body:not(.tv) main.t-book .dkrow>.dka{grid-column:1;grid-row:2;min-width:0}
 body:not(.tv) main.t-book .dkrow>.tcmat{grid-column:2;grid-row:2;margin:0;justify-content:flex-start;gap:10px;row-gap:10px}
 body:not(.tv) main.t-book .dkrow>.dkc{grid-column:3;grid-row:2;min-width:0;align-self:stretch;display:flex;flex-direction:column;justify-content:center;border-left:1px solid var(--line);padding-left:24px}
 body:not(.tv) main.t-book .dkrow>.dkc>:not(:first-child){margin-top:8px}
 /* the cards, big enough to read */
 body:not(.tv) main.t-book .tcs .dkrow .tcside .tkc{--w:104px}body:not(.tv) main.t-book .tcs .dkrow .tcdrop{width:104px}body:not(.tv) main.t-book .tcs .dkrow .tcdrop.mini{width:36px}
 body:not(.tv) main.t-book .tcs .dkrow .tcmat.many .tkc{--w:72px}body:not(.tv) main.t-book .tcs .dkrow .tcmat.many .tcdrop{width:72px}
 body:not(.tv) main.t-book .tcs .dkrow .tcvs{font-size:22px;margin:0 4px}
 body:not(.tv) main.t-book .tcs .dkrow .tcsg{gap:4px}
 body:not(.tv) main.t-book .tcs .dkrow .tcwin{min-height:20px;font-size:10.5px}
 /* what it is: the match type big, who wins under it, then stipulation · finish · run-in as links */
 body:not(.tv) main.t-book .dkrow>.dka .tcsum{margin:0;font-size:14px}
 body:not(.tv) main.t-book .dkrow>.dka .tcsum b{display:block;margin-bottom:4px;font:800 italic 20px/1.05 'BC','Barlow Condensed',sans-serif;letter-spacing:.02em;text-transform:uppercase;color:#fff}
 body:not(.tv) main.t-book .dkrow>.dka .tcmods{display:flex;flex-wrap:wrap;gap:2px 0;margin-top:10px;margin-left:-20px;clip-path:inset(-8px -8px -8px 20px)}
 /* a dot hangs before each link; the one that starts a line falls in the clipped margin, so no line starts or ends on a dot */
 body:not(.tv) main.t-book .dkrow>.dka .tcmods .tcm{background:none;clip-path:none;padding:2px 0;font:600 12.5px/1.3 'Barlow',sans-serif;letter-spacing:0;text-transform:none;color:#cfc9bc;text-decoration:underline dotted rgba(255,255,255,.25);text-underline-offset:3px;position:relative;margin-left:20px}
 body:not(.tv) main.t-book .dkrow>.dka .tcmods .tcm.q{color:var(--mut)}
 body:not(.tv) main.t-book .dkrow>.dka .tcmods .tcm.g{background:none;color:var(--gold)}
 body:not(.tv) main.t-book .dkrow>.dka .tcmods .tcm:hover{color:var(--gold);filter:none}
 body:not(.tv) main.t-book .dkrow>.dka .tcmods .tcm::before{content:'·';position:absolute;left:-20px;width:20px;text-align:center;color:#55524c;text-decoration:none}
 /* how it reads: the four lines on the row itself, no box */
 body:not(.tv) main.t-book .dkrow>.dkc .tcpl{margin:0;padding:0;background:none;box-shadow:none;grid-template-columns:1fr;gap:7px;max-width:260px}
 body:not(.tv) main.t-book .dkrow>.dkc .tcpl>span{flex-direction:row;align-items:center;justify-content:space-between;font-size:13px;color:#a9a397}
 body:not(.tv) main.t-book .dkrow>.dkc .tcpl .tcpc{max-width:none}
 /* a promo: its type and what it does */
 body:not(.tv) main.t-book .dkrow .dkpt b{display:block;margin-bottom:6px;font:800 italic 15px/1.1 'BC','Barlow Condensed',sans-serif;letter-spacing:.04em;text-transform:uppercase;color:var(--gold)}
 body:not(.tv) main.t-book .dkrow .dkpt span{display:block;max-width:420px;font-size:13.5px;line-height:1.4;color:#cfc9bc}
 /* trios, 8-man tags and fields: how it reads goes under the cards, across the width */
 body:not(.tv) main.t-book .dkrow:has(>.tcmat.fld),body:not(.tv) main.t-book .dkrow:has(>.tcmat.many .tcside>.tkc:nth-child(3)){grid-template-rows:auto auto auto}
 body:not(.tv) main.t-book .dkrow>.tcmat.fld{grid-column:2/-1}
 body:not(.tv) main.t-book .dkrow>.tcmat.fld~.dkc,body:not(.tv) main.t-book .dkrow>.tcmat.many:has(.tcside>.tkc:nth-child(3))~.dkc{grid-column:2/-1;grid-row:3;border-left:0;padding-left:0;margin-top:6px}
 body:not(.tv) main.t-book .dkrow>.tcmat.fld~.dkc .tcpl,body:not(.tv) main.t-book .dkrow>.tcmat.many:has(.tcside>.tkc:nth-child(3))~.dkc .tcpl{grid-template-columns:repeat(4,minmax(0,1fr));max-width:none;gap:7px 24px}
 body:not(.tv) main.t-book .dkrow>.tcmat.fld~.dkc .tcpl>span,body:not(.tv) main.t-book .dkrow>.tcmat.many:has(.tcside>.tkc:nth-child(3))~.dkc .tcpl>span{justify-content:flex-start;gap:12px}
 /* a narrow card column (the roster and the pick sheet both open on a laptop): how it reads goes under the cards */
 body:not(.tv) main.t-book .tcs:has(>.dkrow){container-type:inline-size}
 @container (max-width:900px){
  body:not(.tv) main.t-book .tcs .tcin.dkrow{grid-template-columns:190px minmax(0,1fr);grid-template-rows:auto auto auto;column-gap:22px}
  body:not(.tv) main.t-book .tcs .dkrow>.tcmat{grid-column:2}
  body:not(.tv) main.t-book .tcs .dkrow>.dkc{grid-column:1/-1;grid-row:3;border-left:0;padding-left:0;margin-top:6px}
  body:not(.tv) main.t-book .tcs .dkrow>.dkc .tcpl{grid-template-columns:repeat(4,minmax(0,1fr));max-width:none;gap:7px 20px}
  body:not(.tv) main.t-book .tcs .dkrow>.dkc .tcpl>span{justify-content:flex-start;gap:10px}
  body:not(.tv) main.t-book .tcs .dkrow>.dkc:has(>.dkpt){grid-column:1;grid-row:2;margin-top:0}
  body:not(.tv) main.t-book .tcs .dkrow .tcside .tkc{--w:88px}body:not(.tv) main.t-book .tcs .dkrow .tcdrop{width:88px}
 }
 /* Go live lives in the header; the panel keeps the card's status */
 body:not(.tv) main.t-book.dk2 .dktop .lvdock .btn.live{display:none}
 body:not(.tv) main.t-book.dk2 .dktop .lvdock{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:#141417;box-shadow:inset 0 0 0 1px var(--line)}
 body:not(.tv) main.t-book.dk2 .dktop .lvdock .lvst{display:flex;flex-direction:row;align-items:baseline;gap:10px;width:100%;justify-content:space-between}
 body:not(.tv) .dkgo.rdy:not(:disabled){background:var(--red,#d6392f);color:#fff}
 /* the roster column */
 body:not(.tv) main.t-book.dk2>.dkbr{display:none}
}
@media (min-width:1250px){
 body:not(.tv) main.t-book.dk2.dkr{max-width:1760px}
 body:not(.tv) main.t-book.dk2>.dkbr{display:flex;flex-direction:column;flex:none;width:clamp(380px,28vw,470px);position:sticky;top:76px;max-height:calc(100vh - 92px);background:#111114;box-shadow:inset 0 0 0 1px var(--line)}
 /* the pick sheet is a roster of its own: the column steps aside while it's open */
 body:not(.tv):has(.tcdock.tcsheet) main.t-book.dk2>.dkbr{display:none}
}
@media ${MQ}{
 body:not(.tv) .dkbr .dkbrh{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:12px 14px 8px}
 body:not(.tv) .dkbr .dkbrh b{font:800 italic 14px/1 'BC','Barlow Condensed',sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--gold)}
 body:not(.tv) .dkbr .dkbrh span{font-size:11.5px;color:var(--mut)}
 body:not(.tv) .dkbr .dkbrf{display:flex;gap:2px;padding:0 14px 10px;border-bottom:1px solid var(--line)}
 body:not(.tv) .dkbr .dkbrf button{flex:1;margin:0;padding:6px 0;border:0;border-radius:0;background:#1d1d22;color:#8a857b;font:700 11px/1 'Barlow',sans-serif;letter-spacing:.1em;text-transform:uppercase}
 body:not(.tv) .dkbr .dkbrf button.on{background:var(--gold2,#f5cf68);color:#141414}
 body:not(.tv) .dkbr .dkbrl{overflow-y:auto;scrollbar-width:thin;padding:0 0 8px}
 body:not(.tv) .dkbr .dkbrg{display:flex;justify-content:space-between;padding:12px 14px 5px;font:700 10.5px/1 'Barlow',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#6f6b64}
 body:not(.tv) .dkbr .dkbrs{align-items:center;padding-top:8px}
 body:not(.tv) .dkbr .dkbrs>span{flex:none;margin-right:6px;font:700 10.5px/1 'Barlow',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#6f6b64}
 body:not(.tv) .dkbr .dkbrk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 8px;justify-items:center;padding:4px 12px 10px}
 html.tcards body:not(.tv) .dkbr .dkbrk .tkc{--w:clamp(110px,calc((28vw - 48px)/3),140px);width:var(--w);cursor:grab}
 html.tcards body:not(.tv) .dkbr .dkbrk .tkc:active{cursor:grabbing}
 html.tcards body:not(.tv) .dkbr .dkbrk .tkc[draggable="false"]{cursor:pointer;opacity:.5}
 html.tcards body:not(.tv) .dkbr .dkbrk .tkc.used{opacity:.4}
 body.dkdrag main.t-book .tcs{box-shadow:inset 0 0 0 1px rgba(242,193,78,.45)}
 body.dkdrag main.t-book .tcs.over{box-shadow:inset 0 0 0 3px var(--gold);background:#1d1a12}
}`;
const st3=document.createElement('style');st3.id='deskcss3';st3.textContent=css3;document.head.appendChild(st3);

/* the reveal (v691): the phone's poster, stacked to fill the window — the main event across the top, the other segments
   two to a row under it with the opener bottom-left (an odd one out, the segment before the main event, runs full width
   under it). Every row shares the window's height and everything on a banner grows with it. The hint and Skip sit on the
   poster's footer. Banners, face-down segments, turn-overs, the drumroll and the crowds are the phone's own. */
const RV='body:not(.tv) #srv:not(.srtv) .mcwrap:not(.fold)',RH='body:not(.tv) #srv:not(.srtv):has(.mcwrap:not(.fold))';
const css4=`@media ${MQ}{
 html body:not(.tv) #modal:has(#srv) #srv:not(.srtv):has(.mcwrap:not(.fold)){max-width:1780px}
 ${RH} .sr-title{display:none}
 ${RV}{max-width:1700px;margin-top:2px}
 ${RV} .mcp.on{display:flex;flex-direction:column;height:calc(100vh - 66px);min-height:560px}
 ${RV} .mch{flex:none;padding:12px 12px 10px}
 ${RV} .mclogo{font-size:min(52px,calc(900px * var(--mc-tk,1) / var(--n)))}
 ${RV} .mch::before{font-size:130px}
 ${RV} .mcrows{flex:1;min-height:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);direction:rtl}
 ${RV} .mcrows>*{direction:ltr}
 ${RV} .mcr.me{grid-column:1/-1}
 ${RV} .mcrows:has(>.mcr.me:first-child){grid-template-rows:minmax(0,1.35fr)}
 ${RV} .mcrows:has(>.mcr:last-child:nth-child(even))>.mcr.me+.mcr{grid-column:1/-1}
 ${RV} .mcr:not(.me){box-shadow:inset 1px 0 0 color-mix(in srgb,var(--mc-rule) 30%,transparent)}
 ${RV} .mcr{display:flex;flex-direction:column;min-height:0}
 ${RV} .mcfr{flex:1;height:auto;min-height:0;container-type:size;--fw:min(calc(100cqh * .82),34cqw)}
 ${RV} .mcr.me .mcfr{--fw:min(calc(100cqh * .85),26cqw)}
 ${RV} .mcfx,${RV} .mcnote{flex:none}
 ${RV} .mcnm small{font-size:clamp(13px,12cqh,26px)}
 ${RV} .mcnm b,${RV} .mcnm b.l2,${RV} .mcnm b.l3{font-size:clamp(20px,24cqh,54px)}
 ${RV} .mcr.me .mcnm small{font-size:clamp(15px,11cqh,30px)}
 ${RV} .mcr.me .mcnm b,${RV} .mcr.me .mcnm b.l2,${RV} .mcr.me .mcnm b.l3{font-size:clamp(24px,23cqh,76px)}
 ${RV} .mcch{font-size:clamp(9px,6cqh,14px)}
 ${RV} .mcvs{font-size:clamp(24px,26cqh,64px)}
 ${RV} .mcr.me .mcvs{font-size:clamp(30px,28cqh,96px)}
 ${RV} .mck{font-size:clamp(9px,6.5cqh,15px);max-width:none}
 ${RV} .mcst .tws{font-size:clamp(15px,10cqh,26px)}
 ${RV} .mcr.me .mcst .tws{font-size:clamp(18px,10cqh,34px)}
 ${RV} .mcwin{font-size:clamp(10px,6cqh,15px)}
 ${RV} .mctx>span{font-size:clamp(17px,14cqh,36px)}
 ${RV} .mcno{font-size:min(60cqh,220px)}
 ${RV} .mcr.me .mcbk b{font-size:clamp(18px,3vh,28px)}
 /* one wrestler (promos, vignettes): the wrestler, their name and the plate sit together in the middle of the banner */
 ${RV} .mcone{display:flex;justify-content:center;align-items:center;gap:clamp(24px,6cqw,90px)}
 ${RV} .mcone>.mcsd{position:relative;flex:none;max-width:60%}
 ${RV} .mcone .mcnm{flex:none;max-width:calc(100cqw * .6 - var(--fw) * .72)}
 ${RV} .mcft{flex:none;padding:10px 22px;align-items:center}
 ${RV} .mcto{margin-left:22px}
 ${RH} .twfoot{max-width:1700px;margin:-62px auto 0;display:flex;justify-content:flex-end;padding:0 150px 0 0;position:relative;z-index:3;pointer-events:none;min-height:0}
 ${RH} .twnext{width:auto!important;margin:0!important;font-size:14px;text-align:right}
 ${RH} .twnext::after{content:'  ·  Space';opacity:.6}
 ${RH} .sr-ctl{max-width:1700px;margin:-21px auto 0;display:flex;justify-content:flex-end;padding:0 16px;position:relative;z-index:4;background:none}
 ${RH} .sr-ctl .muted{display:none}
}`;
const st4=document.createElement('style');st4.id='deskcss4';st4.textContent=css4;document.head.appendChild(st4);
/* the results (v692): a scoreboard across the top (both shows' posters, folded to their fans), the verdict and the season
   race under it, then three columns: how the crowds took your show, X Redditino's timeline, and the best of the night with
   the ratings and the buttons. Only when the crowds are up (two shows, solo); league nights keep the phone's column. */
const F='body:not(.tv) #srv:not(.srtv):has(.mcwrap.fold)',FG=F+' #tw-foot:has(>.srcrowd)',FW=F+' .mcwrap.fold';
const css5=`@media ${MQ}{
 html body:not(.tv) #modal:has(#srv) #srv:not(.srtv):has(.mcwrap.fold){max-width:1780px}
 ${F} .sr-title{display:none}
 ${FW}{max-width:min(1700px,calc(600px * var(--mcn,2)));column-gap:28px;grid-template-columns:repeat(var(--mcn,2),minmax(0,1fr))}
 ${FW} .mch{padding:20px 12px 14px}
 ${FW} .mclogo{font-size:46px}
 ${FW} .mcsub{font-size:12px;margin-top:6px}
 ${FW} .mcft{padding:14px 0 16px}
 ${FW} .mcfl{font-size:13px}
 ${FW} .mcft b{font-size:64px}
 ${FW} .mchint{font-size:12px;margin:10px 0 0;width:100%;text-align:center}
 ${F} #tw-rd:empty{display:none}
 ${FG}{max-width:1700px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr) minmax(0,.85fr);grid-template-rows:auto auto auto auto 1fr;column-gap:28px;align-items:start}
 ${FG}>.winban{grid-column:1/-1;grid-row:1;font-size:38px;padding:10px 40px 8px;margin:0 auto 8px}
 ${FG}>.srseason{grid-column:1/-1;grid-row:2;margin:0 auto 18px}
 ${FG}>.srseason>b{font-size:24px}
 ${FG}>.srcrowd{grid-column:1/3;grid-row:3/6;max-width:none;width:auto;margin:0;padding:14px 18px 12px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);column-gap:28px;align-content:start;align-items:start}
 ${FG}>.srcrowd>:not(.xrf){grid-column:1}
 ${FG}>.srcrowd>.xrf{grid-column:2;grid-row:1/span 40;margin:0}
 ${FG} .srcr2{padding:9px 0}
 ${FG} .srcr2 .fgw b{font-size:20px}
 ${FG} .srcr2 .fgw i{font-size:15px}
 ${FG} .srcr2 em{font-size:18px}
 ${FG} .srcr2 .srwy{font-size:15px}
 ${FG} .srcr2.hd .srch{font-size:13px}
 ${FG} .srcr2.tot span,${FG} .srcr2.tot b{font-size:20px}
 ${FG}>.sr-motn{grid-column:3;grid-row:3;margin:0;padding:22px 18px 20px;background:#0f0f12;border-top:2px solid var(--gold);gap:8px}
 ${FG}>.sr-motn span{font-size:13px}
 ${FG}>.sr-motn b{font:800 italic 28px/1.1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;white-space:normal;text-align:center}
 ${FG}>.sr-motn .tws{font-size:30px}
 ${FG}>.srx{grid-column:3;grid-row:4;font-size:14px;padding:14px 0 0}
 ${FG}>.sr-btns{grid-column:3;grid-row:5;grid-template-columns:1fr;margin-top:18px}
 ${FG}>.sr-btns .btn{padding:16px 8px;font-size:19px}
}
@media ${MQ} and (max-height:1000px){
 ${FW} .mch{padding:10px 12px 8px}
 ${FW} .mclogo{font-size:34px}
 ${FW} .mcft{padding:8px 0 10px}
 ${FW} .mcft b{font-size:46px}
 ${FW} .mchint{margin-top:6px}
 ${FG}>.winban{font-size:30px;padding:7px 32px 5px}
 ${FG}>.srseason{margin-bottom:12px}
 ${FG}>.srseason>b{font-size:20px}
 ${FG} .srcr2{padding:6px 0}
 ${FG} .xrfh{padding-top:8px;padding-bottom:4px}
 ${FG} .xrav.xrm{width:64px;height:64px}
 ${FG} .xrq{padding-top:7px;padding-bottom:7px}
}`;
const st5=document.createElement('style');st5.id='deskcss5';st5.textContent=css5;document.head.appendChild(st5);
/* Full results (v693): the sheet opens to the window. Under the title, the score is a scoreboard (your stars, the verdict
   with the fans, the night's money and the replay, the other show's stars); then three columns: your show's segments (the
   other show folded under them), the fans / also this week / box office, and X Redditino's timeline with Continue. Solo
   nights only; league nights keep the one column. */
const RS='body:not(.tv) #modal .sbody:has(>.rscols)';
const css6=`@media ${MQ}{
 body:not(.tv) #modal:not(.lobbyM)>.sheet:has(>.sbody>.rscols){max-width:1640px;width:calc(100vw - 80px);max-height:calc(100vh - 32px);padding-bottom:16px}
 ${RS} .res-hd .lfl{display:none}
 ${RS} .score{gap:18px;align-items:stretch}
 ${RS} .score>i{display:none}
 ${RS} .score>div:not(.rsmid){display:flex;flex-direction:column;justify-content:center}
 ${RS} .score>div:not(.rsmid) span{font-size:15px}
 ${RS} .score>div:not(.rsmid) .stars{font-size:40px}
 ${RS} .rsmid{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;align-content:center;gap:6px 16px;padding:10px 6px}
 ${RS} .rsmid .winban{flex:0 0 auto}
 ${RS} .score>.rsmid{max-width:680px}
 ${RS} .rsmid::after{content:'';order:1;flex-basis:100%;height:0}
 ${RS} .rsmid .rsum,${RS} .rsmid .center{order:2}
 ${RS} .rsmid .winban{margin:0;font-size:30px}
 ${RS} .rsmid .rsum,${RS} .rsmid .center{margin:0}
 ${RS} .rsmid .rsum{font-size:15px}
 ${RS} .rsmid .rsum i{font:inherit;font-style:normal;color:inherit;opacity:.8}
 ${RS}>.rscols{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,.9fr) minmax(0,.95fr);gap:20px;align-items:start}
 ${RS}>.rscols>div{display:flex;flex-direction:column;gap:12px;min-width:0}
 ${RS}>.rscols .card,${RS}>.rscols>div>.btn{margin:0}
 ${RS} .fbres .fbr{grid-template-columns:auto 1fr;column-gap:14px}
 ${RS} .fbres .fbr small{grid-column:1/-1}
}
@media ${MQ} and (max-height:1000px){
 ${RS} .res-hd{padding:6px 12px 4px;margin-bottom:8px}
 ${RS} .res-hd .showname{margin:4px 0 0}
 ${RS} .score{margin:0 0 10px}
 ${RS} .score>div:not(.rsmid){padding:4px 6px}
 ${RS} .score>div:not(.rsmid) .stars{font-size:30px}
 ${RS} .rsmid{padding:4px 6px;gap:4px 16px}
 ${RS} .rsmid .winban{font-size:24px;padding:5px 22px 3px}
 ${RS} .rseg{padding-top:7px;padding-bottom:7px}
 ${RS} .rseg .whyd{margin-top:2px}
 ${RS} .fbres .fbr{padding:3px 0}
 ${RS} .fbres .fbr small{line-height:1.3}
 ${RS} .res-hd .showname{font-size:32px}
 ${RS} .score>div:not(.rsmid) .stars{font-size:26px}
 ${RS} .xrfh{padding-top:8px;padding-bottom:4px}
 ${RS} .xrav.xrm{width:60px;height:60px}
 ${RS} .xrq{padding-top:6px;padding-bottom:6px}
 ${RS} .rseg .note{margin-top:2px}
}`;
const st6=document.createElement('style');st6.id='deskcss6';st6.textContent=css6;document.head.appendChild(st6);
function rsCols(){if(!desk())return;const sb=document.querySelector('#modal .sbody');if(!sb||sb.querySelector(':scope>.rscols'))return;
 const sc=sb.querySelector(':scope>.score');if(!sc||!sb.querySelector(':scope>.res-hd')||!sb.querySelector(':scope>.fbres'))return;
 const kids=[...sb.children],first=kids.findIndex(e=>e.matches('.card,details.card'));if(first<0)return;
 const W=document.createElement('div');W.className='rscols';const col=[0,1,2].map(i=>{const d=document.createElement('div');d.className='rsc'+i;W.appendChild(d);return d});
 sb.insertBefore(W,kids[first]);
 kids.slice(first).forEach(e=>col[e.matches('.card.mine,.card.theirs')?0:e.matches('.card:has(.xrf),.btn')?2:1].appendChild(e));
 const m=document.createElement('div');m.className='rsmid';sc.children[0].after(m);
 ['.winban','.rsum','.center'].forEach(q=>{const e=sb.querySelector(':scope>'+q);if(e)m.appendChild(e)})}
if(typeof showResults==='function')hookStep('showResults','desk.js',{after(){try{rsCols()}catch(e){}}});
/* Home (v694): a dashboard. The show's banner is one band — its name, city and venue, tonight's headliners, Book the show —
   and the panels sit in three columns under it: what needs you (the line outside your office, the network mandate,
   Backstage this week), the war (Brand war, the PPV's hype, the calendar), and the news (Last show, the Wire). Anything
   else goes to the shortest column. */
const HM='body:not(.tv) main.t-home:has(>.hcols)';
const css7=`@media ${MQ}{
 ${HM}{columns:auto;max-width:1680px}
 ${HM}>.showcard.hhero{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(260px,340px);column-gap:36px;align-items:start;padding-top:14px;padding-bottom:14px;margin-bottom:14px}
 ${HM}>.showcard.hhero>*{grid-column:1}
 ${HM}>.showcard.hhero>.tcfan{grid-column:2;grid-row:1/span 9;align-self:center;margin:0}
 ${HM}>.showcard.hhero>.btn{grid-column:3;grid-row:1/span 9;align-self:center;margin:0;padding:24px 10px;font-size:24px}
 ${HM}>.showcard.hhero .ptop{position:static;justify-content:flex-start;gap:16px}
 ${HM}>.showcard.hhero{min-height:0}
 ${HM}>.hcols .card.tchome .tcfan,${HM}>.hcols .card.tchome>div:not(.h){zoom:.82}
 ${HM}>.hcols .tcdecks .tile{min-height:0;padding-top:12px;padding-bottom:12px}
 ${HM}>.showcard.hhero .showname{margin-top:4px}
 ${HM}>.hcols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:start}
 ${HM}>.hcols>div{display:flex;flex-direction:column;gap:12px;min-width:0}
 ${HM}>.hcols>div>*{margin:0!important}
 ${HM} .wkp .wkr{padding:5px 0;font-size:13.5px;line-height:1.3}
 ${HM} .wkp .wkg{margin-top:9px}
 ${HM} .wkp .wkc{margin-top:8px;padding-top:6px}
}
@media ${MQ} and (max-height:1100px){
 ${HM}>.showcard.hhero{padding-top:10px;padding-bottom:10px}
 ${HM}>.showcard.hhero .showname{font-size:44px}
 ${HM}>.showcard.hhero>.tcfan{zoom:.8}
 ${HM}>.showcard.hhero .lfl{display:none}
 ${HM}>.showcard.hhero .livefrom{margin-bottom:0}
 ${HM} .wkp .wkr{padding:4px 0}
 ${HM}>.hcols .card.tchome .tcfan,${HM}>.hcols .card.tchome>div:not(.h){zoom:.74}
 ${HM}>.hcols{gap:12px}
 ${HM}>.hcols>div{gap:10px}
}`;
const st7=document.createElement('style');st7.id='deskcss7';st7.textContent=css7;document.head.appendChild(st7);
function homeCols(){if(!desk())return;const m=document.querySelector('main.t-home');if(!m||m.querySelector(':scope>.hcols'))return;
 const hero=m.querySelector(':scope>.showcard');if(!hero)return;hero.classList.add('hhero');
 const kids=[];for(let e=hero.nextElementSibling;e;e=e.nextElementSibling)if(getComputedStyle(e).display!=='none')kids.push(e);if(!kids.length)return;
 const W=document.createElement('div');W.className='hcols';const C=[0,1,2].map(i=>{const d=document.createElement('div');d.className='hc'+i;W.appendChild(d);return d});hero.after(W);
 const col=e=>e.matches('.bstrip,.chanth,.wkp')?0:e.matches('.hyps,.seascal')||e.querySelector(':scope>.tcwar')?1:e.matches('.tcdecks')||e.querySelector(':scope>.news')?2:-1;
 const ord=e=>e.matches('.bstrip')?-1:e.querySelector(':scope>.tcwar')?0:e.matches('.hyps')?1:e.matches('.seascal')?2:5;
 const rest=[];kids.forEach(e=>{const k=col(e);if(k<0)rest.push(e);else C[k].appendChild(e)});
 C.forEach(c=>[...c.children].sort((a,b)=>ord(a)-ord(b)).forEach(e=>c.appendChild(e)));
 rest.forEach(e=>{const h=C.map(c=>c.offsetHeight);C[h.indexOf(Math.min(...h))].appendChild(e)});
 /* evening out: while one column runs much longer, a panel that isn't a column's anchor moves to the shortest one */
 const fixed=e=>e.matches('.bstrip,.wkp,.tcdecks')||!!e.querySelector(':scope>.tcwar,:scope>.news');
 for(let n=0;n<3;n++){const h=C.map(c=>c.offsetHeight),hi=h.indexOf(Math.max(...h)),lo=h.indexOf(Math.min(...h));if(h[hi]-h[lo]<80)break;
  let best=null,bestMax=h[hi];[...C[hi].children].filter(e=>!fixed(e)).forEach(e=>{const eh=e.offsetHeight+12,nx=Math.max(h[hi]-eh,h[lo]+eh,...h.filter((_,i)=>i!==hi&&i!==lo));if(nx<bestMax){bestMax=nx;best=e}});
  if(!best)break;C[lo].appendChild(best)}}
hookStep('render','desktop Home',{after(){try{homeCols()}catch(e){console.error('desk home',e)}}});
/* the Office (v695): a short banner (bank, payroll), then three columns: the money (Finances and
   Contracts expiring), the teams and factions, and the tools (Trades, Free
   agents & prospects, History book, Create a wrestler, Game menu) together in one list. Anything else goes to the
   shortest column. */
const OF='body:not(.tv) main.t-office:has(>.ocols)';
const css8=`@media ${MQ}{
 ${OF}{columns:auto;max-width:1680px}
 ${OF}>.phead.ohero{min-height:0;padding-top:12px;padding-bottom:12px;margin-bottom:14px}
 ${OF}>.phead.ohero .lfl{display:none}
 ${OF}>.ocols{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) minmax(0,.9fr);gap:14px;align-items:start}
 ${OF}>.ocols>div{display:flex;flex-direction:column;gap:10px;min-width:0}
 ${OF}>.ocols>div>*{margin:0!important}
 ${OF} .ocolh{font:800 italic 13px 'BC','Barlow Condensed',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#9b978e;padding:2px 2px 0}
}`;
const st8=document.createElement('style');st8.id='deskcss8';st8.textContent=css8;document.head.appendChild(st8);
function officeCols(){if(!desk())return;const m=document.querySelector('main.t-office');if(!m||m.querySelector(':scope>.ocols'))return;
 const hero=m.querySelector(':scope>.phead');if(!hero)return;
 const kids=[];for(let e=hero.nextElementSibling;e;e=e.nextElementSibling)kids.push(e);if(!kids.length)return;hero.classList.add('ohero');
 const W=document.createElement('div');W.className='ocols';const C=[0,1,2].map(i=>{const d=document.createElement('div');d.className='oc'+i;W.appendChild(d);return d});hero.after(W);
 const hd=document.createElement('div');hd.className='ocolh';hd.textContent='Tools';C[2].appendChild(hd);
 const head=e=>((e.querySelector(':scope>.h.small')||{}).textContent||'').toLowerCase(),rest=[];
 kids.forEach(e=>{const h=head(e);
  if(e.matches('.otool,.menu-link'))C[2].appendChild(e);
  else if(/^finances/.test(h)){e.classList.add('ofin');C[0].appendChild(e)}
  else if(/^contracts/.test(h))C[0].appendChild(e);
  else if(/^tag teams/.test(h))C[1].appendChild(e);
  else rest.push(e)});
 if(C[2].children.length===1)hd.remove();
 rest.forEach(e=>{const h=C.map(c=>c.offsetHeight);C[h.indexOf(Math.min(...h))].appendChild(e)})}
hookStep('render','desktop Office',{after(){try{officeCols()}catch(e){console.error('desk office',e)}}});
/* =====================================================================================================================
   v697 — a calmer desk. Yellow is for things you can click: panel labels are small and grey, list rows lose their
   leading emoji, an empty panel is one line, the toast sits at the bottom of the window, and a match's default options
   (Standard · Clean finish · No run-in) show only while you point at it.
   Home says each thing once: the left column is one "Before you go live" list (the office line, the mandate,
   the chant, Backstage this week, vacant titles); the PPV's hype and the calendar are one card; free agents are one
   line per kind; the Wire skips what the page already shows and keeps three items.
   Book: the PPV countdown sits under the show's name, Goals and Production move to the side panel under Needs
   your attention, the champions to crown fold to one line, Suggest the rest / Clear card sit on Tonight's card's
   header line (v736), and every segment but the one you're booking is a compact row.
   ===================================================================================================================== */
const CM='body:not(.tv)';
const css9=`@media ${MQ}{
 html.lk-hy ${CM} main .card .h.small,html.lk-hy ${CM} main .h.small,html.lk-hy ${CM} main .card .h.wkh,${CM} main .wkg,${CM} main .chk,${CM} .dkbr .dkbrh b,html.lk-hy ${CM} main .card.conbar>.row>b,html.lk-hy ${CM} main details.card>summary .h.small{font:700 12px/1.2 'Barlow',sans-serif!important;font-style:normal!important;letter-spacing:.14em!important;text-transform:uppercase;color:#9c978d!important;-webkit-text-fill-color:#9c978d!important}
 ${CM} main .tcs .tclb{color:#e9e4d8}
 ${CM} main .tcs .tcnum{color:#8a857b}
 ${CM} main .wkp .wkr .wki{display:none}
 ${CM} main .wkp .wkr{display:block}
 ${CM} #toast,${CM}.tcbody #toast{top:auto!important;bottom:28px!important}
 ${CM} .dkempty{display:flex;align-items:baseline;gap:12px;padding-top:12px!important;padding-bottom:12px!important}
 ${CM} .dkempty>.dkel{flex:1;color:var(--mut);font-size:13px}
 ${CM} .dkempty>a{font-size:12.5px;color:var(--gold2)}
 /* a match's defaults show while you point at it (or tab into it) */
 ${CM} main.t-book .tcs:not(:hover):not(:focus-within) .dkrow .tcmods .tcm.q{display:none}
 ${CM} main.t-book .tcs .dkrow .tcmods .dkopt{display:none;margin-left:20px;padding:2px 0;font:600 12.5px/1.3 'Barlow',sans-serif;color:var(--mut);text-decoration:underline dotted rgba(255,255,255,.25);text-underline-offset:3px}
 ${CM} main.t-book .tcs:not(:hover):not(:focus-within) .dkrow .tcmods:not(:has(.tcm:not(.q))) .dkopt{display:inline}
}`;
const st9=document.createElement('style');st9.id='deskcss9';st9.textContent=css9;document.head.appendChild(st9);
/* a leading emoji on a line of text goes (the headline cards keep theirs) */
const EMO=/^\s*(?:[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}][️‍\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}]*\s*)+/u;
function unEmo(el){if(!el)return;const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let t;
 while((t=w.nextNode())){if(!t.textContent.trim())continue;if(t.parentElement.closest('.muted')&&el.matches('.news')){continue}
  const s=t.textContent.replace(EMO,m=>/^\s/.test(m)?' ':'');if(s!==t.textContent)t.textContent=s;return}}
function emptyLine(card,label,text,link){if(!card||card.classList.contains('dkempty'))return;card.classList.add('dkempty');
 card.innerHTML=`<span class="h small" style="margin:0">${esc(label)}</span><span class="dkel">${esc(text)}</span>${link||''}`}
function calm(){if(!desk())return;const m=document.querySelector('#app main');if(!m)return;
 m.querySelectorAll('.wkp .h.wkh,.chk,.news,.wkp .wkr>span:last-child,.card.conbar>.row>b').forEach(unEmo);
 m.querySelectorAll('.card').forEach(c=>{const h=c.querySelector(':scope>.row.sb>.h.small,:scope>.h.small');if(h&&/hottest feuds/i.test(h.textContent)&&/no feuds yet/i.test(c.textContent))emptyLine(c,'Hottest feuds','None yet')});
 const arc=m.querySelector('.card.arcstrip');if(arc&&/no arcs running/i.test(arc.textContent))emptyLine(arc,'Your arcs','None running',`<a href="#" onclick="go('arcs');return false">Start one ›</a>`);
 m.querySelectorAll('details.fbd').forEach(d=>{if(!d._dkc&&/none yet/i.test((d.querySelector('summary')||{}).textContent||'')){d._dkc=1;d.open=false}})}
hookStep('render','desktop calm',{after(){try{calm()}catch(e){console.error('desk calm',e)}}});
/* ---------- Home ---------- */
const HC='body:not(.tv) main.t-home:has(>.hcols)';
const css10=`@media ${MQ}{
 ${HC}>.hcols>.hc0{gap:0;background:#121215;box-shadow:inset 0 0 0 1px var(--line)}
 ${HC}>.hcols>.hc0>.dkhl{padding:14px 16px 10px;font:800 italic 18px/1 'BC','Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#fff}
 ${HC}>.hcols>.hc0>.card{background:none!important;box-shadow:none!important;border-top:1px solid var(--line)}
 ${HC}>.hcols>.hc0>.card.bstrip.hot{box-shadow:inset 3px 0 0 var(--red)!important}
 ${HC}>.hcols>.hc0>.card.warn{border-left:0;padding-top:12px;padding-bottom:12px;font-size:14px}
 ${HC} .wkp>.row.sb>.muted.tiny{display:none}
 ${HC}>.hcols>div>.hyps.dkj{margin-bottom:0!important;box-shadow:inset 1px 0 0 var(--line),inset -1px 0 0 var(--line),inset 0 1px 0 var(--line)}
 ${HC}>.hcols>div>.hyps.dkj+.seascal{margin-top:-12px!important;padding-top:4px;box-shadow:inset 1px 0 0 var(--line),inset -1px 0 0 var(--line),inset 0 -1px 0 var(--line)}
 ${HC}>.hcols>div>.hyps.dkj+.seascal>.row.sb{display:none}
 ${HC}>.hcols>div>.hyps.dkj+.seascal .calstrip{margin-top:0}
 ${HC} .news.dkx{display:none}
 ${HC}>.hcols .tcdecks .tile:not(.tcdkt):not([onclick="go('office')"]){display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto;align-items:center;column-gap:14px;row-gap:2px;min-height:0;padding:12px 16px;text-align:left}
 ${HC}>.hcols .tcdecks .tile:not(.tcdkt)>svg{grid-row:1/3;width:22px;height:22px;margin:0}
 ${HC}>.hcols .tcdecks .tile:not(.tcdkt)>b{grid-column:2;margin:0;font-size:18px;line-height:1}
 ${HC}>.hcols .tcdecks .tile:not(.tcdkt)>span{grid-column:2;margin:0}
 ${HC}>.hcols .tcdecks .tile:not(.tcdkt)>em{display:none}
}`;
const st10=document.createElement('style');st10.id='deskcss10';st10.textContent=css10;document.head.appendChild(st10);
function homeCalm(){if(!desk())return;const m=document.querySelector('main.t-home');if(!m)return;const W=m.querySelector(':scope>.hcols');if(!W||W._dk)return;W._dk=1;
 const C0=W.querySelector('.hc0');
 /* one list: what to do before you go live */
 const warn=W.querySelector('.card.warn');if(warn&&C0&&/vacant/i.test(warn.textContent))C0.appendChild(warn);
 if(C0&&C0.children.length){const h=document.createElement('div');h.className='dkhl';h.textContent='Before you go live';C0.prepend(h)}
 /* the PPV's hype and the calendar: one card */
 const hy=m.querySelector('.hcols .hyps'),sc=m.querySelector('.hcols .seascal');if(hy&&sc&&hy.parentNode===sc.parentNode){hy.after(sc);hy.classList.add('dkj')}
 /* v737: Backstage this week is only what you can act on. Since last week is news: it leads the Wire */
 const wk=W.querySelector('.card.wkp'),cards=[...m.querySelectorAll('.hcols .card')];
 const wire=cards.find(c=>/^the wire/i.test((c.querySelector('.h')||{}).textContent||''));
 let lead=0;
 if(wk&&wire){const hs=[...wk.querySelectorAll(':scope>.wkg')];const g=hs.find(h=>/since last week/i.test(h.textContent));
  if(g){const rows=[];let n=g.nextElementSibling;while(n&&n.matches('.wkr')){rows.push(n);n=n.nextElementSibling}
   const f=wire.querySelector('.news .muted');const wl=f?f.textContent:`W${Math.max(1,S.week-1)}`;const at=wire.querySelector('.news');
   rows.forEach(r=>{const t=r.querySelector(':scope>span:last-child');const d=document.createElement('div');d.className='news dknew';d.innerHTML=`<span class="muted">${esc(wl)}</span> ${t?t.innerHTML.replace(/<span class="rdn">New<\/span>/,''):''}`;
    if(at)wire.insertBefore(d,at);else wire.appendChild(d);r.remove();lead++});g.remove()}}
 /* a stale feud is a tag on its row in Hottest feuds, not a second line here */
 const hot=cards.find(c=>/^hottest feuds/i.test((c.querySelector('.h')||{}).textContent||''));
 if(wk&&hot)wk.querySelectorAll(':scope>.wkr').forEach(r=>{const tx=r.textContent;const mm=tx.match(/^\s*\S*\s*(.+?) vs (.+?) (has gone stale|goes stale in (\d+) weeks?)/);if(!mm)return;
  const row=[...hot.querySelectorAll('.hfr')].find(h=>{const t=(h.querySelector('.hfn')||h).textContent;return t.includes(mm[1].trim())&&t.includes(mm[2].trim())});if(!row)return;
  const tag=document.createElement('em');tag.className='dkstale';tag.textContent=mm[4]?`stale in ${mm[4]} wk${mm[4]==='1'?'':'s'}`:'stale';tag.title='Pay it off at a PPV or blow it off on TV';
  const nm=row.querySelector('.hfn');if(nm)nm.appendChild(tag);r.remove()});
 /* tournaments have their own card */
 const tours=cards.some(c=>/^tournaments/i.test((c.querySelector('.h')||{}).textContent||''));
 if(wk&&tours)wk.querySelectorAll('.wkc>span').forEach(x=>{if(/🏆/.test(x.textContent))x.remove()});
 if(wk){const c=wk.querySelector('.wkc');if(c&&!c.children.length)c.remove();
  wk.querySelectorAll(':scope>.wkg').forEach(h=>{const n=h.nextElementSibling;if(!n||!n.matches('.wkr'))h.remove()});
  const nn=wk.querySelectorAll(':scope>.wkr .rdn').length,b=wk.querySelector('.wkh .rdn');if(b){if(nn)b.textContent=`${nn} new`;else b.remove()}}
 /* the Wire: three items, more when Since last week leads it */
 let k=0;const cap=Math.max(3,lead+2);m.querySelectorAll('.news').forEach(n=>{if(k>=cap)n.classList.add('dkx');else k++})}
hookStep('render','desktop Home: calm',{after(){try{homeCalm()}catch(e){console.error('desk home calm',e)}}});
/* ---------- Book ---------- */
const BK='body:not(.tv) main.t-book.dk2';
const css11=`@media ${MQ}{
 ${BK}>.dkbl>.showcard+.hyps{margin-top:-12px;box-shadow:inset 1px 0 0 var(--line),inset -1px 0 0 var(--line),inset 0 -1px 0 var(--line)}
 ${BK}>.dkbl>.showcard .venue.mt{display:none}
 ${BK} .dktop:has(.card.attn) .lvdock{display:none}
 ${BK} .dktop .card.bkgoals .gl{padding-left:0;padding-right:0}
 ${BK} .dkfold>.h.small{cursor:pointer;display:flex;justify-content:space-between;align-items:baseline;margin:0!important}
 ${BK} .dkfold>.h.small:after{content:'▸';color:var(--mut)}
 ${BK} .dkfold.open>.h.small:after{content:'▾'}
 ${BK} .dkfold:not(.open)>:not(.h){display:none}
 ${BK} .dkfold>.h.small i{font-style:normal;margin-left:auto;margin-right:10px;color:var(--mut);letter-spacing:0;text-transform:none}
 /* every segment but the one you're booking is a compact row */
 ${BK} .tcs:not(.act) .tcin.dkrow{padding-top:9px;padding-bottom:9px;row-gap:4px}
 ${BK} .tcs:not(.act) .dkrow .tcside .tkc{--w:66px}${BK} .tcs:not(.act) .dkrow .tcdrop{width:66px}
 ${BK} .tcs:not(.act) .dkrow .tcmat.many .tkc{--w:58px}${BK} .tcs:not(.act) .dkrow .tcmat.many .tcdrop{width:58px}
 ${BK} .tcs:not(.act) .dkrow .tcvs{font-size:17px}
 ${BK} .tcs:not(.act) .dkrow>.dka .tcsum b{font-size:17px}
 ${BK} .tcs:not(.act) .dkrow>.dka .tcmods{margin-top:6px}
 ${BK} .tcs:not(.act) .tcin.dkrow:not(:has(>.tcmat.fld)):not(:has(>.tcmat.many .tcside>.tkc:nth-child(3))){grid-template-columns:180px auto minmax(0,1fr);grid-template-rows:auto auto}
 ${BK} .tcs:not(.act) .dkrow:not(:has(>.tcmat.fld)):not(:has(>.tcmat.many .tcside>.tkc:nth-child(3)))>.tcmat{grid-column:2}
 ${BK} .tcs:not(.act) .dkrow:not(:has(>.tcmat.fld)):not(:has(>.tcmat.many .tcside>.tkc:nth-child(3)))>.dkc{grid-column:3;grid-row:2;margin-top:0;border-left:1px solid var(--line);padding-left:18px}
 ${BK} .tcs:not(.act) .dkrow>.dkc .tcpl{grid-template-columns:repeat(2,max-content);max-width:none;gap:6px 22px}
 ${BK} .tcs:not(.act) .dkrow>.dkc .tcpl>span{font-size:11px;justify-content:flex-start;gap:8px;white-space:nowrap}
 /* side by side, the labels share a column so the pips start in a line: Basics and Spectacle on the left, Story and Star power on the right */
 ${BK} .tcs:not(.act) .dkrow:not(:has(>.tcmat.fld)):not(:has(>.tcmat.many .tcside>.tkc:nth-child(3)))>.dkc .tcpl{grid-template-columns:repeat(4,max-content);column-gap:8px;align-items:center}
 ${BK} .tcs:not(.act) .dkrow:not(:has(>.tcmat.fld)):not(:has(>.tcmat.many .tcside>.tkc:nth-child(3)))>.dkc .tcpl>span:not(.tcpc){display:contents}
 ${BK} .tcs:not(.act) .dkrow:not(:has(>.tcmat.fld)):not(:has(>.tcmat.many .tcside>.tkc:nth-child(3)))>.dkc .tcpl>span:not(.tcpc)>.pipm{width:68px}
 ${BK} .tcs:not(.act) .dkrow:not(:has(>.tcmat.fld)):not(:has(>.tcmat.many .tcside>.tkc:nth-child(3)))>.dkc .tcpl>span:nth-child(odd):not(.tcpc)>.pipm{margin-right:14px}
 ${BK} .tcs:not(.act) .dkrow .tcwin{min-height:16px;font-size:9.5px}
 ${BK} .tcs:not(.act) .dkrow .dkpt span{font-size:12.5px}
}`;
const st11=document.createElement('style');st11.id='deskcss11';st11.textContent=css11;document.head.appendChild(st11);
let CHMP=false;window.dkChamp=()=>{CHMP=!CHMP;document.querySelectorAll('main.t-book .dkfold.dkch').forEach(e=>e.classList.toggle('open',CHMP))};
function bookCalm(m){if(!m.classList.contains('dk2'))return;const L=m.querySelector(':scope>.dkbl');if(!L)return;
 /* the PPV countdown under the show's name */
 const sc=L.querySelector(':scope>.showcard'),hy=L.querySelector(':scope>.hyps');if(sc&&hy&&sc.nextElementSibling!==hy)sc.after(hy);
 /* the champions to crown: one line until you open it */
 L.querySelectorAll('.card.warn').forEach(w=>{const h=w.querySelector(':scope>.h.small');if(!h||w.classList.contains('dkfold')||!/crown/i.test(h.textContent))return;
  const n=w.querySelectorAll(':scope>.row').length;if(n<3)return;w.classList.add('dkfold','dkch');w.classList.toggle('open',CHMP);
  h.insertAdjacentHTML('beforeend',`<i>${n}</i>`);h.setAttribute('role','button');h.tabIndex=0;h.onclick=()=>dkChamp();h.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();dkChamp()}}});
 /* Suggest the rest / Clear card right above the slots */
 const ac=L.querySelector(':scope>.row.bkacts'),rd=L.querySelector(':scope>.rord');
 if(ac&&rd){const top=rd.previousElementSibling;if(top&&top!==ac&&top.nextElementSibling!==ac)top.after(ac)}}
/* v736 — the card comes first. The show's banner is one slim band; Suggest the rest and Clear card are small buttons in
   line with Tonight's card's header (both stay at the top as you scroll); when nothing needs fixing, Needs your attention and
   Goals move under the card; booked cards are the roster column's size; and every wrestler in a feud wears its heat on
   their roster card. */
const css12=`@media ${MQ}{
 ${BK}>.dkbl>.showcard{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:baseline;column-gap:18px;row-gap:2px;min-height:0;padding:12px 20px 14px}
 ${BK}>.dkbl>.showcard>.ptop{display:contents}
 ${BK}>.dkbl>.showcard .kicker{grid-column:1/3;grid-row:1;margin:0}
 ${BK}>.dkbl>.showcard .livebug{grid-column:3;grid-row:1/3;align-self:center}
 ${BK}>.dkbl>.showcard .showname{grid-column:1;grid-row:2;margin:0;font-size:34px;line-height:1}
 ${BK}>.dkbl>.showcard .lfs{grid-column:2;grid-row:2;margin:0;font-size:14px}
 ${BK}>.dkbl>.dkcardh{position:sticky;top:60px;z-index:6;margin:14px 0 0!important;padding:8px 0;background:var(--bg)}
 ${BK}>.dkbl>.row.bkacts.dkinh{position:sticky;top:60px;z-index:7;width:max-content;margin-left:auto;margin-bottom:8px;padding:0;background:none;align-items:center;gap:8px}
 ${BK}>.dkbl>.row.bkacts.dkinh .btn{flex:none;width:auto;min-height:0;margin:0;padding:7px 14px;font-size:13px;background:none;color:var(--gold2);box-shadow:inset 0 0 0 1px rgba(245,207,104,.55)}
 ${BK}>.dkbl>.row.bkacts.dkinh .btn:hover{background:rgba(245,207,104,.1)}
 ${BK}>.dkbl>.row.bkacts.dkinh .btn.ghost{color:#9c978d;box-shadow:none;text-decoration:underline;text-underline-offset:3px;padding-left:6px;padding-right:6px}
 ${BK}>.dkbl>.row.bkacts.dkinh .btn.ghost:hover{color:#fff;background:none}
 ${BK}>.dkbl>.dkcardh+.row.bkacts.dkinh:empty{display:none}
 ${BK}>.dkbl>.dktop.dklow{margin-top:18px}
 /* booked cards are the roster column's size (--dkcw, measured from it), in every segment; a crowded match a little smaller */
 ${BK} .tcs .dkrow .tcside .tkc,${BK} .tcs:not(.act) .dkrow .tcside .tkc{--w:var(--dkcw,120px)}
 ${BK} .tcs .dkrow .tcdrop:not(.mini),${BK} .tcs:not(.act) .dkrow .tcdrop:not(.mini){width:var(--dkcw,120px)}
 ${BK} .tcs .dkrow .tcmat.many .tkc,${BK} .tcs:not(.act) .dkrow .tcmat.many .tkc{--w:calc(var(--dkcw,120px)*.72)}
 ${BK} .tcs .dkrow .tcmat.many .tcdrop:not(.mini),${BK} .tcs:not(.act) .dkrow .tcmat.many .tcdrop:not(.mini){width:calc(var(--dkcw,120px)*.72)}
 ${BK} .tcs:not(.act) .dkrow .tcvs{font-size:22px}
 body:not(.tv) .dkbr .tkc{position:relative}
 body:not(.tv) .dkbr .dkheat{position:absolute;top:6px;right:6px;z-index:3;padding:2px 6px;background:rgba(10,10,12,.85);box-shadow:inset 0 0 0 1px rgba(255,120,60,.6);font:800 12px/1.1 'Barlow',sans-serif;color:#ffb48a;pointer-events:none}
 html.lk-hy body:not(.tv) header.top .hud .hudc.dkbank{background:var(--s2);color:var(--text)}
 html.lk-hy body:not(.tv) header.top .hud .hudc.dkbank b{color:var(--text)}
 html.lk-hy body:not(.tv) header.top .hud .hudc.dkbank i.hl{color:var(--mut)}
 html.lk-hy body:not(.tv) header.top .hud .hudc.dkbank em.hnet,html.lk-hy body:not(.tv) header.top .hud .hudc.dkbank em.hnet i.hl{color:var(--mut)}
 html.lk-hy body:not(.tv) header.top .hud .hudc.dkbank em.hnet.dkneg,html.lk-hy body:not(.tv) header.top .hud .hudc.dkbank em.hnet.dkneg i.hl{color:var(--bad)}
 html.lk-hy body:not(.tv) header.top .hud .hudc.dkbank em.hnet.dkpos,html.lk-hy body:not(.tv) header.top .hud .hudc.dkbank em.hnet.dkpos i.hl{color:var(--good)}
 body:not(.tv) main.t-home .hfr .dkstale{margin-left:8px;padding:1px 6px;font:700 10.5px/1.4 'Barlow',sans-serif;font-style:normal;letter-spacing:.06em;text-transform:uppercase;color:#e8b04a;box-shadow:inset 0 0 0 1px rgba(232,176,74,.5)}
 body:not(.tv) .dkgo .dkgl{margin-left:8px;font:600 11px/1 'Barlow',sans-serif;letter-spacing:.02em;text-transform:none;font-style:normal}
}`;
const st12=document.createElement('style');st12.id='deskcss12';st12.textContent=css12;document.head.appendChild(st12);
function bookFirst(m){if(!m.classList.contains('dk2'))return;const L=m.querySelector(':scope>.dkbl');if(!L)return;
 const rc=m.querySelector(':scope>.dkbr .tkc');if(rc&&rc.offsetWidth)m.style.setProperty('--dkcw',rc.offsetWidth+'px');
 const rd=L.querySelector(':scope>.rord');if(!rd)return;
 let hd=rd.previousElementSibling;while(hd&&hd.matches('.bkacts'))hd=hd.previousElementSibling;
 if(hd&&hd.matches('.row.sb')&&/tonight's card/i.test(hd.textContent)){hd.classList.add('dkcardh');
  /* the buttons keep their own row (cards.js redraws the header's insides), pulled up onto the header's line, left of Running order */
  const ac=L.querySelector(':scope>.row.bkacts');
  if(ac){ac.classList.add('dkinh');if(hd.nextElementSibling!==ac)hd.after(ac);if(ac.nextElementSibling!==rd)ac.after(rd);
   ac.querySelectorAll('.btn').forEach(b=>{const t=b.textContent.replace(EMO,'');if(t!==b.textContent)b.textContent=t});
   const ro=[...hd.querySelectorAll('button')].pop();ac.style.marginRight=((ro?ro.offsetWidth:0)+16)+'px';ac.style.marginTop=-hd.offsetHeight+'px';ac.style.height=hd.offsetHeight+'px'}
  else if(hd.nextElementSibling!==rd)rd.before(hd)}
 /* nothing to fix: what needs you and the goals wait under the card */
 const tp=L.querySelector(':scope>.dktop'),at=tp&&tp.querySelector('.card.attn');
 if(tp){const clear=!at||!at.querySelector('.attop');tp.classList.toggle('dklow',clear);
  if(clear){if(rd.nextElementSibling!==tp)rd.after(tp)}else{const h=L.querySelector(':scope>.dkcardh')||rd;if(h.previousElementSibling!==tp)h.before(tp)}}}
/* a wrestler in a feud wears its heat on their roster card */
function railHeat(){const R=document.querySelector('main.t-book .dkbr');if(!R||!S||!S.heat||typeof feudList!=='function')return;
 const best=new Map();feudList('p').forEach(f=>{if(typeof heatTier==='function'&&heatTier(f.h)<0)return;[[f.a,f.b],[f.b,f.a]].forEach(([x,y])=>{const o=best.get(x.id);if(!o||f.h>o.h)best.set(x.id,{h:f.h,vs:y.name})})});
 R.querySelectorAll('[data-dkw]').forEach(c=>{const f=best.get(c.dataset.dkw);let b=c.querySelector(':scope>.dkheat');
  if(!f){if(b)b.remove();return}const t=`🔥 ${Math.round(f.h)}`;if(!b){b=document.createElement('span');b.className='dkheat';c.appendChild(b)}if(b.textContent!==t)b.textContent=t;
  const tip=`Feud with ${f.vs} · heat ${Math.round(f.h)}`;if(!c.title.includes(tip))c.title=tip+(c.title?' — '+c.title:'')})}
/* the reveal says "click" on a computer: its hints were written for a phone ("Tap for segment 2", "Tap anywhere to advance") */
function clickWords(){const m=document.getElementById('modal');if(!m||!desk()||!document.getElementById('srv'))return;
 const tw=document.createTreeWalker(m,NodeFilter.SHOW_TEXT);let t;
 while((t=tw.nextNode())){const o=t.nodeValue;if(!/tap/i.test(o))continue;let n=o.replace(/Tap anywhere to advance/,'Click or press Space to advance');
  if(t.parentNode&&t.parentNode.closest('#tw-foot,.mchint,#mc'))n=n.replace(/\bTap\b/g,'Click').replace(/\btap\b/g,'click').replace(/\bTAP\b/g,'CLICK');if(n!==o)t.nodeValue=n}}
let cwQ=false;const mo5=new MutationObserver(()=>{if(cwQ)return;cwQ=true;requestAnimationFrame(()=>{cwQ=false;mo5.disconnect();try{clickWords()}finally{const m=document.getElementById('modal');if(m)mo5.observe(m,{childList:true,subtree:true,characterData:true})}})});
const mo5go=()=>{const m=document.getElementById('modal');if(m)mo5.observe(m,{childList:true,subtree:true,characterData:true});else setTimeout(mo5go,500)};mo5go();


const live=()=>(typeof LIVE!=='undefined'&&LIVE)||!!document.getElementById('srv');
const mainEl=()=>document.querySelector('#app main');

/* 1. the Go live button */
function goBtn(){const r=document.querySelector('header.top .hdr-r');if(!r)return;let b=r.querySelector('.dkgo');
 let lab=null,dis=false,act=null,sub='';
 if(desk()&&S&&S.phase==='season'&&!live()){
  if(typeof tab!=='undefined'&&tab==='book'){const lv=document.querySelector('#app main .lvdock .btn.live');if(lv){lab=lv.textContent.replace(/▸/g,'').trim();dis=lv.disabled;act=()=>lv.click();const st=lv.parentElement&&lv.parentElement.querySelector('.lvst b');if(dis&&st&&st.textContent.trim())sub=st.textContent.trim()}}
  else if(typeof tab==='undefined'||tab!=='home'){lab='Book the show';act=()=>{go('book');window.scrollTo(0,0)}}}
 if(!lab){if(b)b.remove();return}
 if(!b){b=document.createElement('button');b.className='dkgo';b.onclick=()=>{if(b._a&&!b.disabled)b._a()};const g=r.querySelector('.gsw');r.insertBefore(b,g||null)}
 const html=`${esc(lab)} ▸${sub?`<span class="dkgl">${esc(sub)}</span>`:''}<kbd>G</kbd>`;if(b.innerHTML!==html)b.innerHTML=html;b.disabled=dis;b._a=act;b.title=sub?`${lab} — ${sub} first`:`${lab} (G)`;b.classList.toggle('rdy',typeof tab!=='undefined'&&tab==='book')}
document.addEventListener('keydown',e=>{if((e.key!=='g'&&e.key!=='G')||e.ctrlKey||e.metaKey||e.altKey||typing(e.target)||modalOpen()||document.getElementById('tut'))return;
 const b=document.querySelector('header.top .dkgo');if(!desk())return;
 /* Home has no header button (v697): G is its banner's Book the show */
 if(!b&&typeof tab!=='undefined'&&tab==='home'&&S&&S.phase==='season'&&!live()){e.preventDefault();go('book');window.scrollTo(0,0);return}
 if(!b||b.disabled)return;e.preventDefault();b.click()});

/* 2. Book: the roster on the left, everything else in one column around the card. Above the card, Needs your
   attention beside Goals (and the belts to crown); below it, feuds, the locker room, production and the bill, two by two. */
const TOPL=[':scope>.card.attn',':scope>.lvdock'],TOPR=[':scope>.card.bkgoals',':scope>.card.warn'];
const BOTL=[':scope>details.fbd',':scope>details.lrd:not(.fbd)'],BOTR=[':scope>.card.prodstrip',':scope>details.prodf'];
function bookPanes(m){if(!m.classList.contains('t-book'))return;
 let L=m.querySelector(':scope>.dkbl');if(!L){L=document.createElement('div');L.className='dkbl'}
 let R=m.querySelector(':scope>.dkbr');if(!R){R=document.createElement('aside');R.className='dkbr';R.setAttribute('aria-label','Your roster')}
 [...m.children].forEach(n=>{if(n!==L&&n!==R&&n.id!=='tcdock'&&!n.classList.contains('tcscrim')&&!/^(SCRIPT|STYLE)$/.test(n.tagName))L.appendChild(n)});
 if(L.parentNode!==m)m.insertBefore(L,m.firstChild);m.classList.add('dk2');
 /* two grids, each two stacks; a panel that isn't there leaves its stack shorter */
 const grid=(cls,before,l,r)=>{let G=L.querySelector(':scope>.'+cls);if(!G){G=document.createElement('div');G.className=cls;G.innerHTML='<div></div><div></div>'}
  const [a,b]=G.children;l.forEach(q=>{const n=L.querySelector(q);if(n)a.appendChild(n)});r.forEach(q=>{const n=L.querySelector(q);if(n)b.appendChild(n)});
  if(!a.children.length&&!b.children.length){G.remove();return}if(before&&before.parentNode===L)L.insertBefore(G,before);else if(G.parentNode!==L)L.appendChild(G)};
 const rd=L.querySelector(':scope>.rord');let hd=rd&&rd.previousElementSibling;while(hd&&hd.matches('.bkacts'))hd=hd.previousElementSibling;
 grid('dktop',hd,TOPL,TOPR);grid('dkbot',null,BOTL,BOTR);
 if(R){if(R.parentNode!==m||R.nextSibling!==L)m.insertBefore(R,L);m.classList.add('dkr');rail(R)}}
/* 13. the roster column (v686): every wrestler you can book, free ones first by popularity. Drag one onto a segment, a
   + space or a wrestler already on the card (cards.js tcDropW); click for their details. */
let RG='';try{RG=localStorage.getItem('dk_rg')||''}catch(e){}
window.dkRG=g=>{RG=RG===g?'':g;try{localStorage.setItem('dk_rg',RG)}catch(e){}const R=document.querySelector('main .dkbr');if(R)rail(R);try{railHeat()}catch(e){}};
function onCard(){const at=new Map();const c=(S.card&&S.card.p)||[];const dr=(window.TCARD&&TCARD.dr)||{};
 c.forEach((sl,i)=>{const d=sl&&(sl.d||dr[i]);if(!d)return;const ids=Array.isArray(d.sides)?d.sides.flat():[d.a,d.b,d.c];
  ids.filter(Boolean).forEach(id=>{if(!at.has(id))at.set(id,[]);if(!at.get(id).includes(i))at.get(id).push(i)})});return at}
/* the roster column is the Roster screen's card grid: everyone you can book, free tonight first, sorted by Pop, Ring,
   Mic, Stamina or Morale. Drag a card onto the card table (cards.js tcDropW); click it for details. */
const RCOL=[['pop','Pop'],['ring','Ring'],['mic','Mic'],['sta','Stamina'],['mor','Morale']];
let RK='pop';try{RK=localStorage.getItem('dk_rk')||'pop'}catch(e){}if(!RCOL.some(x=>x[0]===RK))RK='pop';
window.dkRK=k=>{RK=k;try{localStorage.setItem('dk_rk',k)}catch(e){}const R=document.querySelector('main .dkbr');if(R)rail(R);try{railHeat()}catch(e){}};
function rail(R){if(!S||!S.w)return;const at=onCard();const full=typeof fullIn==='function'?fullIn('p'):new Set();
 const all=ownList('p').filter(w=>!RG||w.g===RG);
 const free=[],bk=[],out=[];all.forEach(w=>(w.inj?out:at.has(w.id)?bk:free).push(w));
 const val={ring:w=>w.ring,mic:w=>w.mic,pop:w=>w.pop,sta:w=>sta(w),mor:w=>w.mor};
 const by=(a,b)=>val[RK](b)-val[RK](a)||b.pop-a.pop||a.name.localeCompare(b.name);free.sort(by);bk.sort(by);out.sort(by);
 const card=w=>{const sl=at.get(w.id)||[];const tip=w.inj?`${w.name} — out ${w.inj} more week${w.inj>1?'s':''}`:`${w.name} · Stamina ${Math.round(sta(w))} · Morale ${Math.round(w.mor)} — drag onto the card, click for details`;
  return tcCard(w,{used:full.has(w.id),tab:sl.length?sl.map(i=>'#'+(i+1)).join(' '):'',attr:`data-dkw="${w.id}" draggable="${w.inj?'false':'true'}" onclick="showW('${w.id}')" title="${esc(tip)}"`})};
 const grp=(n,l)=>l.length?`<div class="dkbrg"><span>${n} · ${l.length}</span></div><div class="dkbrk">${l.map(card).join('')}</div>`:'';
 const html=`<div class="dkbrh"><b>Your roster</b><span>Drag onto the card · click for details</span></div>
  <div class="dkbrf" role="group" aria-label="Show">${[['','All'],['M','Men'],['F','Women']].map(([g,n])=>`<button class="${RG===g?'on':''}" aria-pressed="${RG===g}" onclick="dkRG('${g}')">${n}</button>`).join('')}</div>
  <div class="dkbrf dkbrs" role="group" aria-label="Sort by"><span>Sort</span>${RCOL.map(([k,n])=>`<button class="${RK===k?'on':''}" aria-pressed="${RK===k}" onclick="dkRK('${k}')">${n}</button>`).join('')}</div>
  <div class="dkbrl">${grp('Free tonight',free)}${grp('On the card',bk)}${grp('Out',out)}${all.length?'':'<p class="muted" style="padding:12px 14px">Nobody here.</p>'}</div>`;
 if(R._h===html)return;const l=R.querySelector('.dkbrl');const y=l?l.scrollTop:0;R.innerHTML=html;R._h=html;const l2=R.querySelector('.dkbrl');if(l2)l2.scrollTop=y}
/* dragging from the column (the browser's own drag and drop: a mouse thing) */
let DG=null;
const dgOver=()=>document.querySelectorAll('main.t-book .tcs.over,main.t-book .tcdrop.over,main.t-book .tcs [data-tcon].over').forEach(x=>x.classList.remove('over'));
const dgEnd=()=>{DG=null;dgOver();document.body.classList.remove('dkdrag')};
const dgHit=t=>t&&t.closest?(t.closest('.tcs [data-tcon]')||t.closest('.tcdrop:not(.ghost)')||t.closest('main.t-book .tcs')):null;
document.addEventListener('dragstart',e=>{const r=e.target.closest&&e.target.closest('.dkbr [data-dkw]');if(!r)return;if(r.getAttribute('draggable')!=='true'){e.preventDefault();return}
 DG=r.dataset.dkw;try{e.dataTransfer.setData('text/plain',DG);e.dataTransfer.effectAllowed='copy'}catch(x){}document.body.classList.add('dkdrag')});
document.addEventListener('dragover',e=>{if(!DG)return;const h=dgHit(e.target);if(!h)return;e.preventDefault();try{e.dataTransfer.dropEffect='copy'}catch(x){}
 if(!h.classList.contains('over')){dgOver();h.classList.add('over')}});
document.addEventListener('dragleave',e=>{if(DG&&!e.relatedTarget)dgOver()});
document.addEventListener('drop',e=>{if(!DG)return;const id=DG,t=e.target;dgEnd();if(!dgHit(t))return;e.preventDefault();if(typeof tcDropW==='function')tcDropW(t,id)});
document.addEventListener('dragend',dgEnd);

/* 3. roster table */
let RT=false;try{RT=localStorage.getItem('dk_rtab')==='1'}catch(e){}
let TS=null;/* {k,d} for the columns the game's own sort doesn't have (name, contract, salary) */
const COLS=[['name','Wrestler'],['ring','Ring'],['mic','Mic'],['pop','Pop'],['mor','Morale'],['sta','Stamina'],['dur','Durability'],['con','Contract'],['sal','Salary']];
const RSK=['ring','mic','pop','mor','sta','dur'];
window.dkRT=v=>{RT=!!v;try{localStorage.setItem('dk_rtab',RT?'1':'0')}catch(e){}render()};
window.dkRS=k=>{if(RSK.includes(k)){TS=null;if(rs!==k){rs=k}else return}else TS={k,d:TS&&TS.k===k?-TS.d:(k==='name'?1:-1)};render()};
const tone=v=>v>=85?'hi':v<40?'lo':v<60?'mid':'';
let lastRS=null;
document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('main.t-roster>.mt .chip');if(c)TS=null},true);
function rosterTable(m){if(!m.classList.contains('t-roster'))return;
 /* picking one of the game's sort buttons drops a table-only sort (Wrestler, Contract, Salary) */
 if(typeof rs!=='undefined'){if(lastRS!==null&&rs!==lastRS)TS=null;lastRS=rs}const g=m.querySelector(':scope>.tcrg');const sr=m.querySelector(':scope>.mt');if(!g||!sr)return;
 if(!sr.querySelector('.dkvw'))sr.insertAdjacentHTML('beforeend',`<div class="dkvw" role="group" aria-label="View"><button class="${RT?'':'on'}" onclick="dkRT(0)">Cards</button><button class="${RT?'on':''}" onclick="dkRT(1)">Table</button></div>`);
 m.classList.toggle('dkrtab',RT);
 /* a table-only sort isn't one of the buttons, so none of them is lit */
 sr.querySelectorAll(':scope>.chips>.chip').forEach(c=>{const k=(c.getAttribute('onclick')||'').match(/rs='(\w+)'/);if(k)c.classList.toggle('on',!(RT&&TS)&&k[1]===rs)});
 const old=m.querySelector(':scope>.dkrt');if(!RT){if(old)old.remove();return}if(old)return;
 let l=[...g.querySelectorAll(':scope>[data-tcw]')].map(c=>S.w[c.dataset.tcw]).filter(Boolean);
 const val={name:w=>w.name.toLowerCase(),con:w=>w.own?w.con:-1,sal:w=>sal(w)};
 if(TS&&val[TS.k])l=l.slice().sort((a,b)=>{const x=val[TS.k](a),y=val[TS.k](b);return (x<y?-1:x>y?1:0)*TS.d});
 const onK=TS?TS.k:rs;
 const row=w=>{const t=titlesOf(w.id)[0];const s=sta(w),d=durOf(w);const mine=w.own==='p';
  return `<tr tabindex="0" data-id="${w.id}" onclick="showW('${w.id}')" onkeydown="if(event.key==='Enter'){showW('${w.id}')}"><td><span class="nm"><i class="al ${w.al==='f'?'':'hl'}"></i>${esc(w.name)}${t?` <span class="belt">${esc(t.n)}</span>`:''}${w.inj?` <span class="lo">${w.susp?'Suspended':'Hurt'} ${w.inj}w</span>`:''}</span></td>
  <td class="${tone(w.ring)}">${Math.round(w.ring)}</td><td class="${tone(w.mic)}">${Math.round(w.mic)}</td><td class="${tone(w.pop)}">${Math.round(w.pop)}</td>
  <td class="${mine?tone(w.mor):'dim'}">${mine&&typeof moodWord==='function'?`${esc(moodWord(w.mor)[1])} · `:''}${Math.round(w.mor)}</td>
  <td class="${s<50?'lo':s<75?'mid':''}">${Math.round(s)}</td><td class="${tone(d)}">${Math.round(d)}</td>
  <td class="${w.own&&w.con<=8?'mid':''}">${w.own?`${w.con} wk${w.con===1?'':'s'}`:'—'}</td><td>${money(sal(w))}</td></tr>`};
 g.insertAdjacentHTML('afterend',`<table class="dkrt"><thead><tr>${COLS.map(([k,n])=>`<th class="${k===onK?'on':''}" onclick="dkRS('${k}')">${n}${k===onK?(TS&&TS.d>0?' ▲':' ▼'):''}</th>`).join('')}</tr></thead><tbody>${l.map(row).join('')}</tbody></table>${l.length?'':'<p class="muted">Nobody matches those filters.</p>'}`)}

/* 4. step through the list in wrestler details */
let FL=null,FI=-1;
function listIds(){const m=mainEl();if(!m)return [];const inDraft=S&&S.phase==='draft';if(!inDraft&&!(typeof tab!=='undefined'&&tab==='roster'))return [];
 const src=m.querySelector(':scope>.dkrt')&&RT?[...m.querySelectorAll(':scope>.dkrt tr[data-id]')].map(r=>r.dataset.id):[...m.querySelectorAll('[data-tcw]')].filter(c=>!c.closest('#tcdock')).map(c=>c.dataset.tcw);
 return [...new Set(src)]}
if(typeof showW==='function'){hookStep('showW','desk.js',{around(sw0,...args){let [id]=args;const flip=FL&&FL._flip;const fromEd=typeof WD_BACK!=='undefined'&&!!WD_BACK;const out=sw0.apply(this,args);
  try{if(!flip){FL=desk()&&!fromEd?listIds():null}if(FL)FL._flip=false;FI=FL?FL.indexOf(id):-1;
   if(desk()&&FL&&FI>=0&&FL.length>1){const sh=document.querySelector('#modal>.sheet');if(sh&&sh.querySelector('.wdt')&&!sh.querySelector('.dkflip')){
    sh.insertAdjacentHTML('afterbegin',`<div class="dkflip"><button aria-label="Previous wrestler" title="Previous (←)" ${FI>0?'':'disabled'} onclick="dkFlip(-1)">‹</button><span>${FI+1} / ${FL.length}</span><button aria-label="Next wrestler" title="Next (→)" ${FI<FL.length-1?'':'disabled'} onclick="dkFlip(1)">›</button></div>`)}}}catch(e){}
  return out}})}
window.dkFlip=d=>{if(!FL||FI<0)return;const j=FI+d;if(j<0||j>=FL.length)return;FL._flip=true;showW(FL[j]);const sh=document.querySelector('#modal>.sheet');if(sh)sh.scrollTop=0};
document.addEventListener('keydown',e=>{if((e.key!=='ArrowLeft'&&e.key!=='ArrowRight')||typing(e.target)||!desk()||!modalOpen()||!document.querySelector('#modal .dkflip'))return;e.preventDefault();dkFlip(e.key==='ArrowLeft'?-1:1)});

/* 5. hover info — the browser's own tooltip, so it only ever shows for a mouse, after a pause */
/* v737: the top bar spells it out: fans "188K behind" / "279K ahead" the rival, and the bank with its weekly change in red or green */
function hudWords(){if(!desk())return;const h=document.querySelector('header.top .hud');if(!h)return;
 const ld=h.querySelector('em.hlead');if(ld&&!ld.dataset.dkw){const t=ld.textContent.trim(),n=t.replace(/^[▲▼]\s*/,'');if(/^[▲▼]/.test(t))ld.textContent=`${n} ${t[0]==='▲'?'ahead':'behind'}`;ld.dataset.dkw=1}
 const c=[...h.querySelectorAll('.hudc')].find(x=>x.querySelector('em.hnet'));if(c&&!c.dataset.dkw){c.dataset.dkw=1;c.classList.add('dkbank');
  const b=c.querySelector(':scope>b');if(b&&!c.querySelector('.dkbl2'))b.insertAdjacentHTML('afterend','<i class="hl dkbl2"> BANK</i>');
  const e=c.querySelector('em.hnet');const t=e.textContent.trim();e.classList.toggle('dkneg',/^[−-]/.test(t));e.classList.toggle('dkpos',/^\+/.test(t));e.title='Change in a typical TV week'}}
function tips(root){if(!desk()||!S||!S.w)return;(root||document).querySelectorAll('.tkc[data-tcw]:not([data-dkt])').forEach(c=>{const w=S.w[c.dataset.tcw];if(!w)return;c.setAttribute('data-dkt','');
  const st=c.querySelector('.tkst');if(st)st.title=`Ring ${Math.round(w.ring)} · Mic ${Math.round(w.mic)} · Popularity ${Math.round(w.pop)}`;
  const cc=c.querySelector('.tcc');if(cc&&!cc.title)cc.title=w.inj?`Out ${w.inj} more week${w.inj>1?'s':''}`:`Stamina ${Math.round(sta(w))}${w.own==='p'?` · Morale ${Math.round(w.mor)}`:''}`});
 (root||document).querySelectorAll('.tell.wild:not([title])').forEach(t=>t.title='Wild card: this one could land well above or below the guess');
 const hc=document.querySelectorAll('header.top .hudc');if(hc[2]&&!hc[2].title)hc[2].title='Bank'}

/* 7. draft */
function draftCols(m){m.classList.toggle('dkdraft',!!(S&&S.phase==='draft'))}
/* everyone available as cards by default, or a table (Table / Cards switch, remembered). The rows follow the grid's own
   order and filters; a column header sorts by the draft's own sort (ds), the same as the chips above it */
let DT=false;try{DT=localStorage.getItem('dk_dtab')==='1'}catch(e){}
window.dkDT=v=>{DT=!!v;try{localStorage.setItem('dk_dtab',DT?'1':'0')}catch(e){}render()};
window.dkDS=k=>{ds=k;render()};
const DCOLS=[['','Wrestler'],['','Crowds'],['ovr','Overall'],['ring','Ring'],['mic','Mic'],['pop','Pop'],['sal','Salary']];
function draftTable(m){const g=m.querySelector(':scope>.cgrid');const sc=g&&g.previousElementSibling&&g.previousElementSibling.previousElementSibling;
 m.classList.toggle('dkdtab',!!g&&DT);if(!g)return;
 if(sc&&sc.classList.contains('chips')&&!sc.parentElement.classList.contains('dkdv')){const w=document.createElement('div');w.className='dkdv';sc.replaceWith(w);w.append(sc);
  w.insertAdjacentHTML('beforeend',`<div class="dkvw" role="group" aria-label="View"><button class="${DT?'':'on'}" onclick="dkDT(0)">Cards</button><button class="${DT?'on':''}" onclick="dkDT(1)">Table</button></div>`)}
 const old=m.querySelector(':scope>.dkrt');if(!DT){if(old)old.remove();return}if(old)return;
 const l=[...g.querySelectorAll(':scope>[data-tcw]')].map(c=>S.w[c.dataset.tcw]).filter(Boolean);
 const row=w=>{const t=titlesOf(w.id)[0];
  return `<tr tabindex="0" data-id="${w.id}" onclick="showW('${w.id}')" onkeydown="if(event.key==='Enter'){showW('${w.id}')}"><td><span class="nm"><i class="al ${w.al==='f'?'':'hl'}"></i>${esc(w.name)}${t?` <span class="belt">${esc(t.n)}</span>`:''}</span></td>
  <td style="text-align:left"><span class="fgs">${fgOf(w).map(x=>`<span class="fg-${x}" title="${esc(FG_S[x]||x)}">${fgIc(x)}</span>`).join('')}</span> <span class="dim">${fgOf(w).map(x=>esc(FG_S[x]||x)).join(' · ')}</span></td>
  <td class="hi">${ovr(w)}</td><td class="${tone(w.ring)}">${Math.round(w.ring)}</td><td class="${tone(w.mic)}">${Math.round(w.mic)}</td><td class="${tone(w.pop)}">${Math.round(w.pop)}</td><td>${dPrice(w)}</td></tr>`};
 g.insertAdjacentHTML('afterend',`<table class="dkrt"><thead><tr>${DCOLS.map(([k,n])=>k?`<th class="${k===ds?'on':''}" onclick="dkDS('${k}')">${n}${k===ds?' ▼':''}</th>`:`<th style="cursor:default;text-align:left">${n}</th>`).join('')}</tr></thead><tbody>${l.map(row).join('')}</tbody></table>${l.length?'':'<p class="muted">Nobody matches those filters.</p>'}`)}

/* 10. the header never overlaps (v682). The tabs are fixed and centred on the window, but the counters and the header's
   Go live button on the right are as wide as their text, so below ~1500px they ran into the last tabs (at 1100px they
   covered Office). The tabs stay centred on the window when they fit, otherwise centre in the gap between the logo and
   the counters; if even that is too narrow they tighten (level 1), then show icons only with the name on hover (level 2). */
const NV=['dknv1','dknv2'];
function fitTabs(){const R=document.documentElement,n=document.querySelector('nav.tabs'),h=document.querySelector('header.top');
 const off=()=>{R.classList.remove(...NV);R.style.removeProperty('--dk-navx')};
 if(!desk()||!n||!h||getComputedStyle(n).display==='none'){off();return}
 const br=h.querySelector('.brand'),hr=h.querySelector('.hdr-r');if(!br||!hr){off();return}
 const z=pageZ(),W=innerWidth/z;
 for(let lv=0;lv<=NV.length;lv++){NV.forEach((c,i)=>R.classList.toggle(c,i<lv));
  const L=br.getBoundingClientRect().right/z+16,Rt=hr.getBoundingClientRect().left/z-16,w=n.getBoundingClientRect().width/z;
  const x=Math.min(Math.max(W/2-w/2,L),Rt-w);
  if(x>=L-0.5||lv===NV.length){R.style.setProperty('--dk-navx',Math.max(L,x).toFixed(1)+'px');return}}}
window.dkFitTabs=fitTabs;
window.addEventListener('resize',()=>requestAnimationFrame(()=>{try{fitTabs()}catch(e){}}));
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{try{fitTabs()}catch(e){}});

function layout(){if(!desk()){fitTabs();return}const m=mainEl();if(m){try{bookPanes(m)}catch(e){console.warn('dk book',e)}try{bookCalm(m)}catch(e){console.warn('dk book calm',e)}try{bookFirst(m)}catch(e){console.warn('dk book first',e)}try{railHeat()}catch(e){console.warn('dk rail heat',e)}try{rosterTable(m)}catch(e){console.warn('dk roster',e)}try{draftCols(m)}catch(e){}try{draftTable(m)}catch(e){console.warn('dk draft table',e)}}
 try{goBtn()}catch(e){}try{tips()}catch(e){}try{hudWords()}catch(e){}try{fitTabs()}catch(e){}}
hookStep('render','desktop layout',{after(){layout()}});
let lq=0;const mo3=new MutationObserver(()=>{if(!lq)lq=requestAnimationFrame(()=>{lq=0;layout()})});
function watch3(){layout();['app','modal'].forEach(id=>{const n=document.getElementById(id);if(n)mo3.observe(n,{childList:true,subtree:true})})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch3);else watch3();
/* only when the window crosses the desktop width (phones resize constantly as the address bar slides — leave those alone) */
let rz=0,was=desk();window.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{const d=desk();if(d===was)return;was=d;if(typeof render==='function'&&S&&!live()&&!modalOpen()&&!document.getElementById('tut'))render()},200)});
/* 8. big screens (v551). A PC driving a 4K screen at 100% Windows scaling reports a 3840×2160 window, so the desktop
   layout — built for 1100–1920px — sat in a narrow strip of small text down the middle. At 1.25× a 1080p window or more (v682; was 1.5×, which left a 2560×1440 monitor half empty),
   the whole page is scaled up (CSS zoom on <body>) so it reads like a
   1920×1080 screen. Phones, ordinary monitors and 150%/200% scaling come out at 1× and are untouched.
   Under zoom, viewport units (vh, vw…) are scaled along with everything else, so 90vh became 180% of the window; every
   stylesheet rule using them is rewritten once to divide by the page zoom (--tvz), and pageZ() lets
   the few scripts that place things from getBoundingClientRect() turn screen pixels back into page pixels. */
const BIGZ=1.25;
window.pageZ=()=>+(document.body&&document.body.style.zoom)||1;
const VU=/(-?\d*\.?\d+)(dvh|svh|lvh|vh|vw|vmin|vmax)\b/g,DONE=new WeakSet();
function vuRule(r){if(DONE.has(r))return;DONE.add(r);
 if(r.cssRules)for(const c of r.cssRules)vuRule(c);
 const st=r.style;if(!st)return;
 for(let i=0;i<st.length;i++){const k=st[i],v=st.getPropertyValue(k);if(!v||v.includes('--tvz')||!/\d(dvh|svh|lvh|vh|vw|vmin|vmax)\b/.test(v))continue;
  st.setProperty(k,v.replace(VU,'calc($1$2 / var(--tvz,1))'),st.getPropertyPriority(k))}}
function vuFix(){for(const sh of document.styleSheets){let rs;try{rs=sh.cssRules}catch(e){continue}for(const r of rs)vuRule(r)}}
window.vuFix=vuFix;
let vuOn=false;const mo4=new MutationObserver(()=>{if(vuOn)vuFix()});
/* once anything is zoomed, keep every stylesheet fixed, including ones scripts add later */
window.vuStart=()=>{if(vuOn)return;vuOn=true;vuFix();mo4.observe(document.head,{childList:true});if(document.body)mo4.observe(document.body,{childList:true})};
function bigScale(){const b=document.body;if(!b)return;
 const z=desk()?Math.min(innerWidth/1920,innerHeight/1080):1,v=z>=BIGZ?String(Math.round(z*100)/100):'';
 if(v)vuStart();
 if(b.style.zoom!==v){b.style.zoom=v;if(v)b.style.setProperty('--tvz',v);else b.style.removeProperty('--tvz')}}
window.bigScale=bigScale;
hookStep('render','big screens',{after(){bigScale()}});
window.addEventListener('resize',()=>{try{bigScale()}catch(e){}});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bigScale);else bigScale();
/* 9. while a sheet holds the page still (index.html pageLock pins <body> at the scrolled spot), the header used to slide
   up out of view with the page while the tabs (fixed) stayed put over the show banner. It's held at the top instead. */
function lkHdr(on){let e=document.getElementById('dklk');if(!on||!desk()||!LOCK_Y){if(e)e.remove();return}
 if(!e){e=document.createElement('style');e.id='dklk';document.head.appendChild(e)}e.textContent=`body:not(.tv) header.top{position:relative;top:${LOCK_Y/pageZ()}px}`}
hookStep('pageLock','desktop header',{after(){lkHdr(true)}});
hookStep('pageUnlock','desktop header',{before(){lkHdr(false)}});
})();
