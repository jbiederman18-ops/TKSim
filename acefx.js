'use strict';
/* ===================== THE ACE MARK (v1059) =====================
   The spade in seven pieces, laid over the wrestler's own style mark, which greys out underneath. A piece is a step of Crowned the Ace
   (ace.js): the stem is the popularity and In-ring bar, one piece for each style, and the tip is the finale. When the last one lands the
   pieces close up and fuse. The next Ace moves them: a piece breaks off the Ace's mark and flies onto the challenger's (the first six
   as their feud heats up, the tip with the win).
   - acePcs(w): the pieces a run has now. aceMark(style,have,{fresh,from,done,s}): the drawing. fresh: pieces that fly in now;
     from: how far to the left they come from (px), otherwise they drop in; done: fused. Every move is CSS, so it plays when it's shown.
   - Where it plays: naming someone (aceNameFx), the box under a segment's banner (seg.ax, aceSegHtml, from matchcard.js mcNote), the
     Arcs tab (whatever is new since it was last on screen), and the crowning (aceCrownHtml, in arccel.js's celebration). */
const ACE_P=['bar','tech','blood','flip','chaos','beef','fin'];
/* the shards, cut by tools/ace-shards.py: [middle x, middle y, outline] in the 24x24 drawing's units. Change the cracks there, never here */
const ACE_SH={
 bar:[12.03,18.08,'M9.63 20.69L14.37 20.69L14.11 20.23L13.91 19.69L13.78 19.14L13.71 18.51L13.69 16.94L13.91 16.55L14.26 16.81L14.04 16.12L12.89 15.54L12.21 14.6L10.58 15.5L10.31 17.22L10.3 18.36L10.21 19.17L9.99 19.97Z'],
 tech:[7.4,9.94,'M4.32 12.93L5.23 13.08L8.11 11.25L11.32 8.49L8.03 7.05L7.28 7.74L6.18 8.86L5.53 9.58L5.12 10.14L4.78 10.78L4.52 11.47L4.37 12.18Z'],
 blood:[7.4,14.97,'M4.36 13.56L4.46 14.11L4.6 14.61L4.79 15.09L5.03 15.55L5.32 15.99L5.61 16.34L5.94 16.65L6.33 16.92L6.74 17.13L7.18 17.27L7.63 17.36L8.09 17.37L8.54 17.32L8.95 17.21L9.35 17.04L9.75 16.8L9.98 15.35L8.18 11.94L5.37 13.72Z'],
 flip:[16.58,10.14,'M13.6 10.68L16.67 12.48L19.65 12.25L19.53 11.63L19.32 11L19.04 10.41L18.69 9.85L18.2 9.26L17.3 8.32L15.57 6.68Z'],
 chaos:[16.64,14.97,'M15.04 17.21L15.45 17.32L15.87 17.38L16.29 17.37L16.71 17.31L17.12 17.19L17.51 17.02L17.89 16.79L18.23 16.51L18.54 16.18L18.83 15.79L19.1 15.34L19.31 14.86L19.6 13.9L19.67 13.39L19.69 12.87L16.66 13.11L12.8 14.36L13.31 15.06L14.56 15.68Z'],
 beef:[11.68,12.09,'M8.69 11.57L10.43 14.88L12.18 13.91L15.85 12.72L12.97 11.02L11.81 8.89Z'],
 fin:[12.21,6.44,'M8.53 6.59L12.12 8.16L13.19 10.12L15.09 6.25L12 3.42Z']};
/* which way a shard flies: straight out from the middle. ACE_TINT: how light its gold is, like the facets of a cut stone */
const aceDir=p=>{const [x,y]=ACE_SH[p],a=x-12,b=y-11.6,l=Math.hypot(a,b)||1;return p==='beef'?[0,-.6]:[a/l,b/l].map(v=>+v.toFixed(2))};
const ACE_TINT={bar:'#dca638',tech:'#ffd977',blood:'#e9b344',flip:'#f0bd4c',chaos:'#d59d30',beef:'#f7ca5e',fin:'#ffe08a'};
const aceShard=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ACE_SH[p][2]}"/></svg>`;
const aceSvg=()=>`<svg viewBox="0 0 24 24" aria-hidden="true">${FG_IC.ace}</svg>`;
/* the pieces of a run; the torch's follow the feud's heat */
function acePcs(w){const g=w&&w.ax;if(!g)return [];if(g.t==='torch')return ACE_P.slice(0,Math.min(6,Math.floor(heatOf(w.id,g.o)/trHeatAt()*6)));
 return ACE_P.filter(p=>p==='bar'?aceBig(w):p!=='fin'&&!aceLeft(g).includes(p))}
const aceUnder=w=>{const l=fgWas(w);return FG_IC[l[0]]?l[0]:'und'};
function aceMark(style,have,o){o=o||{};const fresh=o.fresh||[];
 return `<span class="amk ${o.cls||''}${o.done?' done':''}" style="--s:${o.s||72}px${o.from?`;--fx:${-o.from}px;--fy:0px`:''}" aria-hidden="true"><span class="amu${have.length===7&&o.old?' back':''}" style="color:${FG_C[style]}"><svg viewBox="0 0 24 24">${FG_IC[style]}</svg></span>${ACE_P.map(p=>{const [x,y]=aceDir(p),v=`--x:${x};--y:${y};transform-origin:${(ACE_SH[p][0]/.24).toFixed(1)}% ${(ACE_SH[p][1]/.24).toFixed(1)}%`,on=have.includes(p),k=fresh.indexOf(p);
  return `<i class="amg" style="${v}">${aceShard(p)}</i>${on?`<i class="amf${k>=0?' new':''}" style="${v};--t:${ACE_TINT[p]};--c:${FG_C[p]||FG_C.ace}${k>=0?`;--d:${((o.wait||.35)+k*.45).toFixed(2)}s`:''}">${aceShard(p)}</i>`:''}`}).join('')}<i class="amo">${aceSvg()}</i><i class="amw">${aceSvg()}</i></span>`}
/* two marks side by side: what the challenger has, the Ace no longer does */
function aceDuo(uA,uC,have,o){o=o||{};const s=o.s||72,gap=o.gap||28,left=ACE_P.filter(p=>!have.includes(p));
 return `<span class="amd" style="gap:${gap}px">${aceMark(uA,left,{s,cls:left.length?'':'back'})}${aceMark(uC,have,Object.assign({},o,{s,from:s+gap}))}</span>`}
/* a wrestler's mark as it stands: on the Arcs tab a piece that's new since the last look flies in */
const ACE_LAST={};
window.aceNowHtml=function(w,s){const have=acePcs(w),k=(S.seed||'')+w.id+w.ax.t+w.ax.at,was=ACE_LAST[k],fresh=was?have.filter(p=>!was.includes(p)):[];
 if(!was)ACE_LAST[k]=have;else if(fresh.length||was.length>have.length)setTimeout(()=>{ACE_LAST[k]=have},900);
 const A=w.ax.t==='torch'&&S.w[w.ax.o];return A?aceDuo(aceUnder(A),aceUnder(w),have,{s:s||72,fresh}):aceMark(aceUnder(w),have,{s:s||72,fresh})};
/* the shards on Meatopia's 16x16 mark, cut by tools/ace-shards.py too: a letter for each pixel */
const ACE_PX=`.......ff.......
 ......ffff......
 .....ffffff.....
 ....tffffffp....
 ...tttttfffpp...
 ..ttttttefpppp..
 .ttttteeefppppp.
 .tttteeeeeeppppp
 .ttllleeeeeepppp
 .llllleeeecccccc
 ..lllll.bcccccc.
 ...lll.bb.bccc..
 .......bbb......
 ......bbbbb.....
 .....bbbbbbb....
 ......bbbbb.....`;
const ACE_PK={bar:'b',tech:'t',blood:'l',flip:'p',chaos:'c',beef:'e',fin:'f'},ACE_PC={};
/* the spade's one-pixel outline (*), or one shard's pixels, less the row or column it shares with the next one, which stays dark as the crack */
const acePxPath=k=>{if(ACE_PC[k]!=null)return ACE_PC[k];const G=ACE_PX.split('\n').map(r=>r.trim()),at=(x,y)=>(G[y]||'')[x]||'.',other=(x,y)=>{const c=at(x,y);return c!=='.'&&c!==k};
 let d='';G.forEach((r,y)=>[...r].forEach((c,x)=>{if(c===k&&!other(x+1,y)&&!other(x,y+1))d+=`M${x} ${y}h1v1h-1z`;else if(k==='*'&&c!=='.'&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>at(x+a,y+b)==='.'))d+=`M${x} ${y}h1v1h-1z`}));return ACE_PC[k]=d};
/* on the wrestler card (fgTag, fanbase.js), in the style mark's place and the size of one. The spade's gold outline reads first; inside it the
   seven pieces are kept apart by dark cracks: empty ones in the style's own colour, with its mark behind them, won ones in gold, and dim gold for
   those tonight's card would win. The crowned Ace is the same spade in one solid piece. The Ace's pieces leave while someone takes the torch */
window.aceCardHtml=function(w){if(!w||!w.own||!S||S.phase!=='season')return null;let have,pend=[];
 if(w.ax){have=acePcs(w);if(w.own==='p')try{pend=acePend(w)}catch(e){}}
 else if(isAce(w)){const t=torchChaser(w.own);if(!t)return null;const x=acePcs(t);if(!x.length)return null;have=ACE_P.filter(p=>!x.includes(p))}else return null;
 const u=aceUnder(w),tag=`<i class="fg-${u} amcard" role="img" title="${have.length} of 7 pieces of the Ace" aria-label="${FG_S[u]}, ${have.length} of 7 pieces of the Ace">`,pc=(on,p,d)=>`<path class="${on?'on':pend.includes(p)?'pend':'off'}" d="${d}"/>`;
 /* Meatopia: its own pixel mark, the same, drawn on the 16x16 grid */
 if(typeof sbsOn==='function'&&sbsOn())return tag+fgIc(u).replace(/(<svg[^>]*>).*<\/svg>/s,(m,o)=>o+ACE_P.map(p=>pc(have.includes(p),p,acePxPath(ACE_PK[p]))).join('')+`<path class="amps" d="${acePxPath('*')}"/></svg></i>`);
 return tag+`<svg class="amcs" viewBox="1.5 1 21 21">${ACE_P.filter(p=>!have.includes(p)).map(p=>pc(0,p,ACE_SH[p][2])).join('')}<g class="amcu" transform="translate(6.9 6.1) scale(.42)">${FG_IC[u]}</g>${have.map(p=>pc(1,p,ACE_SH[p][2])).join('')}<g class="amco">${FG_IC.ace}</g></svg></i>`};
/* a segment that added pieces: x={a,o: the Ace being chased,u,uo: their styles,was,now} */
const ACE_PN={bar:'Big enough for the spot',tech:'Technical piece',blood:'Violent piece',flip:'Flippy piece',chaos:'Chaotic piece',beef:'Beefy piece'};
window.aceSegHtml=function(x){const w=S.w[x.a],A=x.o&&S.w[x.o];if(!w)return '';const fresh=x.now.filter(p=>!x.was.includes(p)),wait=.6;
 return `<div class="twarc amsg"><div class="twak">♠️ ${esc(w.name)} · ${A?'The next Ace':'Crowned the Ace'}</div>${A?aceDuo(x.uo,x.u,x.now,{s:84,fresh,wait}):aceMark(x.u,x.now,{s:96,fresh,wait})}<div class="twaw"><b>${A?`${fresh.length} piece${fresh.length>1?'s':''} of the spade`:fresh.map(p=>ACE_PN[p]).join(', ')}.</b> <span class="twag">${x.now.length>=6?'The finale is next.':`${x.now.length} of 7`}</span></div></div>`};
/* the crowning, for arccel.js: the mark before the last pieces land; .go sets them off */
window.aceCrownHtml=c=>c.o?aceDuo(c.uo,c.u,ACE_P,{s:128,gap:34,fresh:ACE_P.filter(p=>!c.was.includes(p)),wait:.5}):aceMark(c.u,ACE_P,{s:158,fresh:ACE_P.filter(p=>!c.was.includes(p)),wait:.5});
window.aceCrownMs=c=>500+ACE_P.filter(p=>!c.was.includes(p)).length*450+750;

/* ---- naming someone: their style greys out, the spade comes down on it and cracks ---- */
window.aceNameFx=function(w){return new Promise(res=>{const T=w.ax&&w.ax.t==='torch',A=T&&S.w[w.ax.o],have=acePcs(w),el=document.createElement('div');el.id='anx';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',`${w.name}: ${T?'The next Ace':'Crowned the Ace'}`);
 el.innerHTML=`<div class="anw"><div class="ank">${T?`${esc(A?A.name:'The Ace')} holds the spade`:'Crowned the Ace'}</div><div class="anm">${T?aceDuo(aceUnder(A),aceUnder(w),have,{s:128,gap:34,fresh:have,wait:2.6}):aceMark(aceUnder(w),have,{s:176,fresh:have,wait:2.6})}</div><div class="anh">${esc(w.name)}</div><p>${T?'As their feud heats up, pieces break away. The last one falls in a PPV main event.':'Seven pieces to win. Bring them together and the spade is theirs.'}</p><button type="button" class="btn">Let's go</button></div>`;
 document.body.appendChild(el);const sfx=k=>{try{if(window.SFX)SFX.play(k)}catch(e){}},t=[setTimeout(()=>sfx('arcfan'),200),setTimeout(()=>sfx('arcbreak'),1500)];
 const close=()=>{t.forEach(clearTimeout);document.removeEventListener('keydown',key,true);el.remove();res()},key=e=>{if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();close()}};document.addEventListener('keydown',key,true);
 el.addEventListener('click',e=>{if(e.target.closest('button')||el.classList.contains('skip'))close();else el.classList.add('skip')});el.querySelector('button').focus({preventScroll:true})})};

(function(){const s=document.createElement('style');s.textContent=`
.amk{position:relative;display:inline-block;flex:none;width:var(--s);height:var(--s)}.amk svg{width:100%;height:100%;display:block;overflow:visible;stroke-linecap:round;stroke-linejoin:round}
.amk>i{position:absolute;inset:0;font-style:normal}
.amu{position:absolute;inset:23%;filter:grayscale(1) brightness(1.7);opacity:.75}.amu svg{fill:none;stroke:currentColor;stroke-width:1.8}
.amg svg{fill:rgba(12,12,15,.42);stroke:#b8964a;stroke-width:.34}
.amf svg{fill:var(--t);stroke:#ffefbd;stroke-width:.3}
.amo{opacity:0}.amo svg{fill:none;stroke:#f2c14e;stroke-width:.8}
.amw{opacity:0}.amw svg{fill:var(--gold,#f2c14e);stroke:#ffe9ae;stroke-width:1.1}
.amk .amf.new{animation:amIn .75s var(--d,0s) cubic-bezier(.3,.9,.3,1) both}.amk .amf.new svg{animation:amHue .95s var(--d,0s) ease-out both}
.amd{display:inline-flex;align-items:center;justify-content:center}.amd .amk[style*="--fx"] .amf.new{animation:amFly .85s var(--d,0s) cubic-bezier(.5,.05,.3,1) both}
/* a mark with every piece gone: the wrestler's own style comes back */
.amk.back .amg{opacity:0;transition:opacity .6s}.amk.back .amu{filter:none;opacity:1;animation:amBack 1s 1.2s ease-out both}
/* fused */
.amk.done{animation:amGlow 2.2s .5s ease-in-out infinite}.amk.done .amg{opacity:0}.amk.done .amf svg{animation:amWeld .45s ease-in both!important}.amk.done .amf.new{animation:none}.amk.done .amw{animation:amFuse .8s .3s cubic-bezier(.2,.9,.3,1.3) both}.amk.done .amu{opacity:0;transition:opacity .3s}
.amk.done:before{content:"";position:absolute;inset:-45%;z-index:-1;background:repeating-conic-gradient(rgba(255,226,140,.3) 0 8deg,transparent 8deg 24deg);-webkit-mask-image:radial-gradient(circle,#000 25%,transparent 68%);mask-image:radial-gradient(circle,#000 25%,transparent 68%);animation:amRays 14s linear infinite,amIn2 .6s .4s ease-out both}
.tkc .tcfg i.amcard{position:relative}.tkc.pxc .tcfg i.amcard:not(.prc){background:#17110c}
.amcard .amcu{fill:none;stroke:currentColor;stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round;opacity:.75}.amcard .amcs,.tkc .tcfg .fg-ace:not(.amcard) .fgi:not(.fgpx){position:absolute;inset:5%;width:90%;height:90%;overflow:visible;stroke-linejoin:round}
.amcard .on{fill:#f2c14e}.amcard .pend{fill:#94742c}.amcard .off{fill:currentColor;opacity:.2}.amcard .amcs>path{stroke:#000;stroke-width:.4}.amcard .amco{fill:none;stroke:#f2c14e;stroke-width:1.5}.amcard .fgpx .off{fill:color-mix(in srgb,var(--ct) 40%,#17110c);opacity:1}.amcard .fgpx .amps{fill:#f2c14e}.amcard .fgpx .ampu{fill:color-mix(in srgb,var(--ct) 80%,#fff)}
/* the Ace's own mark: the same spade, all gold */.tkc .tcfg .fg-ace:not(.amcard){position:relative}.tkc:not(.pxc) .tcfg .fg-ace:not(.amcard) .fgi{fill:#f2c14e;stroke:#f2c14e}
.aceslot .amcard{display:none!important}
.amsg{text-align:center!important}.amsg .amk,.amsg .amd{margin:12px auto 8px}.amsg .amd .amk{margin:0}
.aceslot .amk.done:before{inset:-22%}
.aceslot .amrow{display:flex;justify-content:center;padding:14px 0 6px;border-top:1px solid rgba(255,255,255,.08);margin-top:10px}
#acl .amst{align-self:center;margin:16px 0 4px;position:relative;z-index:0}
#anx{position:fixed;inset:0;z-index:9990;background:var(--bg,#09090a);color:var(--text,#f4f1ea);display:flex;overflow-y:auto;animation:acrIn .25s ease-out both}
#anx .anw{margin:auto;max-width:440px;width:100%;box-sizing:border-box;padding:24px 20px max(24px,env(safe-area-inset-bottom));text-align:center}
#anx .ank{font:800 14px/1 'BC',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--gold2)}#anx .anm{margin:34px 0 26px}#anx .anh{font:900 italic 40px/1 'BC',Impact,sans-serif;text-transform:uppercase}#anx p{font-size:16px;line-height:1.4;color:var(--mut,#a3a09a)}
#anx .amk:not(.back) .amu,#anx .amd .amk:last-child .amu{animation:amGrey 1s .7s ease-out both}
#anx .anm>.amk .amg,#anx .amd .amk:last-child .amg{animation:amCrack 1s 1.5s both}
#anx .anm>.amk .amo,#anx .amd .amk:last-child .amo{animation:amSlam .62s 1s both}
#anx .anh,#anx p,#anx .btn{animation:acrUp .4s 2.3s ease-out both}
#anx.skip *{animation-delay:-20s!important}
@keyframes amIn{0%{transform:translate(calc(var(--x)*var(--s)*.9),calc(var(--y)*var(--s)*.9 - var(--s)*.15)) rotate(35deg) scale(1.5);opacity:0}30%{opacity:1}72%{transform:translate(0,0) scale(.94)}100%{transform:none;opacity:1}}
@keyframes amFly{0%{transform:translate(var(--fx),0)}14%{transform:translate(calc(var(--fx) - 3px),2px) rotate(-5deg)}28%{transform:translate(calc(var(--fx) + 3px),-2px) rotate(5deg)}62%{transform:translate(calc(var(--fx)*.45),calc(var(--s)*-.42)) rotate(24deg) scale(1.2)}90%{transform:translate(0,0) scale(.94)}100%{transform:none}}
@keyframes amHue{0%,55%{fill:var(--c);stroke:#fff}72%{fill:#fff;stroke:#fff}100%{fill:var(--t);stroke:#ffefbd}}
@keyframes amFuse{0%{opacity:0;transform:scale(1)}35%{opacity:1;transform:scale(1.22);filter:brightness(2.2)}100%{opacity:1;transform:scale(1);filter:none}}
@keyframes amGlow{0%,100%{filter:drop-shadow(0 0 6px rgba(242,193,78,.55))}50%{filter:drop-shadow(0 0 20px rgba(255,214,110,.95))}}
@keyframes amRays{to{rotate:360deg}}@keyframes amIn2{from{opacity:0;scale:.4}to{opacity:1;scale:1}}
@keyframes amBack{from{filter:grayscale(1);opacity:.75}to{filter:none;opacity:1}}@keyframes amGrey{from{filter:none;opacity:1;transform:scale(1.25)}to{filter:grayscale(1) brightness(1.7);opacity:.75;transform:none}}
@keyframes amSlam{0%{opacity:0;transform:scale(2.2)}40%{opacity:1;transform:scale(.95)}55%,95%{opacity:1;transform:none}100%{opacity:0;transform:none}}
@keyframes amCrack{0%{opacity:0;transform:none}1%{opacity:1}30%{opacity:1;transform:translate(calc(var(--x)*var(--s)*.11),calc(var(--y)*var(--s)*.11)) rotate(calc(var(--x)*9deg))}100%{opacity:1;transform:none}}
@keyframes amWeld{to{fill:var(--gold,#f2c14e);stroke:var(--gold,#f2c14e);stroke-width:1}}
@media (prefers-reduced-motion:reduce){.amk,.amk *,.amk:before,#anx *{animation:none!important;transition:none!important}.amk.done .amw{opacity:1}}`;document.head.appendChild(s)})();
