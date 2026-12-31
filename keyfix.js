'use strict';
/* ===================== THE PAGE'S OWN FRAME (v996) =====================
   iOS can go on holding space for a keyboard that was open in another app, and then slides the whole page, header and tab bar
   with it, within that space as you scroll. Nothing a page can do makes it let go, so in the installed app on an iPhone
   (`SHELL`, html.shell) the document never scrolls at all: #app is a fixed frame that scrolls inside itself, and the fixed
   things have nothing to ride on. The rest of the code keeps using window.scrollY / scrollTo / scrollBy and the window's
   scroll event, which stand for #app here. Everywhere else the page scrolls as usual. */
(function(){
const app=document.getElementById('app');
window.SHELL=!!app&&navigator.standalone===true&&navigator.maxTouchPoints>0&&Math.min(screen.width,screen.height)<600;
if(!SHELL)return;
document.documentElement.classList.add('shell');
const natTo=window.scrollTo.bind(window),d=Object.getOwnPropertyDescriptor(window,'scrollY')||Object.getOwnPropertyDescriptor(Window.prototype,'scrollY'),natY=()=>d&&d.get?d.get.call(window):document.documentElement.scrollTop;
['scrollY','pageYOffset'].forEach(k=>Object.defineProperty(window,k,{configurable:true,get:()=>app.scrollTop}));
Object.defineProperty(document,'scrollingElement',{configurable:true,get:()=>app});
window.scrollTo=window.scroll=(...a)=>app.scrollTo(...a);window.scrollBy=(...a)=>app.scrollBy(...a);
/* iOS still slides the document to show a text box above the keyboard: put it back whenever nobody is typing */
window.shellTop=()=>{if(!typingNow()&&(natY()||window.visualViewport&&visualViewport.offsetTop>1))natTo(0,0)};
window.addEventListener('scroll',shellTop,{passive:true});if(window.visualViewport)visualViewport.addEventListener('scroll',shellTop);
app.addEventListener('scroll',()=>window.dispatchEvent(new Event('scroll')),{passive:true});
/* a swipe that starts on something with nothing to scroll (the tab bar, a short sheet) would slide the document: stop it */
let dead=false;
const scrolls=t=>{for(let e=t;e&&e.nodeType===1&&e!==document.body;e=e.parentElement){if(e.matches('input[type=range],textarea'))return true;const c=getComputedStyle(e);
 if(/auto|scroll/.test(c.overflowY)&&e.scrollHeight>e.clientHeight||/auto|scroll/.test(c.overflowX)&&e.scrollWidth>e.clientWidth)return true;if(c.position==='fixed')return false}return false};
document.addEventListener('touchstart',e=>{dead=e.touches.length===1&&!typingNow()&&!scrolls(e.target)},{passive:true});
document.addEventListener('touchmove',e=>{if(dead&&e.cancelable)e.preventDefault()},{passive:false});
})();

/* ===================== LEFTOVER KEYBOARD SPACE (v995) =====================
   iOS can go on holding space for an on-screen keyboard that's gone, even one that was open in another app before the
   player switched here. The visible area is then a keyboard shorter than the page, so everything fixed (the header, the tab
   bar, Go live) slides by that much as you scroll, and scrolling doesn't clear it.
   `off()` spots it from the numbers alone, whatever caused it: the visible area is well short of the page (or shifted down it)
   while nobody is typing. It's checked on coming back to the app, when a sheet closes and when scrolling or a resize settles.
   The ways to make iOS measure again, gentlest first, each tried once per spell: move the page a pixel and back
   (navResync), touch the viewport tag, then, on the next tap (iOS only allows it then), focus and leave a text box that
   asks for no keyboard. The bar itself is never moved by these numbers: iOS sometimes reports stale ones (v132).
   What was seen and which step cleared it is kept on this device (LOG) and shown in ⚙️ Game once there's something to show. */
(function(){
const KEY='tksim_screen',vv=window.visualViewport,touch=!!vv&&navigator.maxTouchPoints>0;/* a computer has nothing to watch */
let LOG=[];try{LOG=JSON.parse(localStorage.getItem(KEY))||[]}catch(e){}if(!Array.isArray(LOG))LOG=[];
let SPELL=null,T=0,BACK=0;
const r=Math.round,page=()=>Math.max(innerHeight,document.documentElement.clientHeight);
const nums=()=>`seen ${r(vv.height)}+${r(vv.offsetTop)} page ${innerHeight}/${document.documentElement.clientHeight} screen ${screen.height} zoom ${r(vv.scale*100)/100} scroll ${r(scrollY)}`;
const note=s=>{LOG.push(`${new Date().toISOString().slice(5,19)} ${s} · ${nums()}`);LOG=LOG.slice(-24);try{localStorage.setItem(KEY,JSON.stringify(LOG))}catch(e){}};
const off=()=>touch&&!document.hidden&&!typingNow()&&Math.abs(vv.scale-1)<.05&&(!SHELL&&page()-vv.height>180||vv.offsetTop>120)/* more than a browser's own bars take */;

/* in the frame, space iOS holds on to does no harm until the document has slid */
const STEPS=SHELL?[['frame reset',()=>shellTop()]]:[['page nudge',()=>navResync()],
 ['viewport tag',()=>{const m=document.querySelector('meta[name=viewport]');if(!m)return;const c=m.content;m.content=c+',minimum-scale=1';setTimeout(()=>{m.content=c;navResync()},80)}]];
function check(why){clearTimeout(T);
 if(!off()){if(SPELL&&!document.hidden&&!typingNow()){note(`cleared after ${SPELL.last||'nothing'} (${why})`);SPELL=null}return}
 if(!SPELL){SPELL={n:0,last:''};note(`stuck (${why}${BACK&&Date.now()-BACK<15000?', just back in the app':''})`)}
 /* a sheet holds the page still, so the steps wait for it to close */
 if(LOCK_Y!==null||SPELL.n>=STEPS.length)return;
 const [name,f]=STEPS[SPELL.n++];SPELL.last=name;try{f()}catch(e){}
 T=setTimeout(()=>check('after '+name),450)}
const soon=(why,ms)=>{if(!touch)return;clearTimeout(T);T=setTimeout(()=>check(why),ms)};
window.screenCheck=check;

/* the last step needs a tap */
document.addEventListener('click',e=>{if(SHELL||!SPELL||SPELL.n<STEPS.length||SPELL.tap||LOCK_Y!==null||!off())return;
 if(e.target.closest&&e.target.closest('input,textarea,select,label'))return;
 SPELL.tap=1;SPELL.last='tap';const i=document.createElement('input');i.id='kfx';i.setAttribute('inputmode','none');i.setAttribute('aria-hidden','true');i.tabIndex=-1;
 i.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;border:0;padding:0;font-size:16px';document.body.appendChild(i);i.focus({preventScroll:true});
 setTimeout(()=>{i.blur();i.remove();navResync();soon('after tap',450)},60)},true);

/* back in the app: always nudge, as the numbers may not show it yet, then look */
const back=()=>{if(document.hidden)return;BACK=Date.now();setTimeout(()=>{navResync();soon('back in the app',500)},350)};
if(touch){document.addEventListener('visibilitychange',back);window.addEventListener('pageshow',back);
window.addEventListener('scroll',()=>soon('scroll',250),{passive:true});vv.addEventListener('scroll',()=>soon('scroll',250));vv.addEventListener('resize',()=>soon('resize',500))}

/* a text box is left properly before its sheet goes or changes, so iOS sees the keyboard close */
const leave=()=>{if(typingNow()&&document.activeElement.closest('#modal'))document.activeElement.blur()};
hookStep('openModal','keyfix.js: leave the text box',{before(){leave()}});
hookStep('closeModal','keyfix.js: leave the text box',{before(){leave()},after(){setTimeout(()=>{if(NAV_OWED)navResync();soon('sheet closed',450)},400)}});

window.screenReport=()=>LOG.join('\n');
window.screenCopy=()=>{const t=`TKSim ${APP_VERSION} screen check\n${screenReport()}\nnow · ${nums()}`,done=()=>toast('Screen check copied.');
 const old=()=>{const a=document.getElementById('scrTxt');if(a){a.select();document.execCommand('copy');done()}};try{navigator.clipboard.writeText(t).then(done,old)}catch(e){old()}};
hookStep('menuView','keyfix.js: screen check',{after(ctx,out){if(!LOG.length)return;
 return out.replace('<!--sync-check-->',()=>`<div class="card"><div class="h small">📱 Screen check</div><p class="muted tiny" style="margin-top:0">If the tab bar comes loose again, copy this report while the problem is visible. It records when the bar moved and what put it back.</p><textarea id="scrTxt" readonly rows="5" class="synctxt">${esc(screenReport())}</textarea><button class="btn sec" onclick="screenCopy()">Copy screen check</button></div><!--sync-check-->`)}});
})();
