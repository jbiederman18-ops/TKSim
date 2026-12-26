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
 bar:[12.09,18.08,'M9.63 20.69L14.37 20.69L14.15 20.29L13.97 19.87L13.75 18.94L13.69 18.25L13.69 16.94L13.8 16.74L13.72 16.65L13.4 15.2L12.83 13.99L11.62 15.52L10.31 16.64L10.31 18.27L10.23 19.09L9.99 19.97Z'],
 tech:[7.5,10.29,'M4.32 12.67L6.54 13.07L9.64 11.19L10.92 7.45L8.34 8.14L7.51 7.53L5.69 9.4L5.1 10.17L4.79 10.75L4.55 11.37L4.4 12.01Z'],
 blood:[7.86,14.87,'M4.33 13.3L4.43 14.01L4.62 14.67L4.9 15.31L5.26 15.9L5.63 16.37L6.07 16.75L6.56 17.05L7.09 17.25L7.53 17.34L7.99 17.37L8.44 17.34L8.87 17.24L9.79 16.27L11.03 15.21L9.74 11.86L6.66 13.73Z'],
 flip:[16.57,10.05,'M16.33 9.09L13.62 9.75L16.05 11.55L18.99 10.47L19.1 10.51L18.83 10.05L18.52 9.63L17.33 8.34Z'],
 chaos:[16.8,14.34,'M15.13 17.24L15.61 17.35L16.13 17.38L16.65 17.32L17.12 17.19L17.57 16.99L17.99 16.71L18.38 16.37L18.72 15.96L19.05 15.43L19.31 14.86L19.51 14.27L19.63 13.7L19.69 13.07L19.67 12.45L19.57 11.83L19.41 11.25L19.01 11.13L16.12 12.19L13.31 13.55L14 15L14.28 16.35Z'],
 beef:[12.21,11.4,'M10.23 11.39L11.49 14.68L12.7 13.15L15.4 11.84L12.66 9.81L11.47 7.75Z'],
 fin:[12.72,6.56,'M7.98 7.1L8.46 7.46L11.55 6.64L13.05 9.24L16.07 8.51L16.88 7.9L12 3.42Z']};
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
 ....ffffffff....
 ...ttttteffff...
 ..ttttteeffppp..
 .tttttteeeppppp.
 .tttttteeeeepccc
 .ttttlleeeeccccc
 .lllllleeccccccc
 ..lllll.bbccccc.
 ...lll.bb.cccc..
 .......bbb......
 ......bbbbb.....
 .....bbbbbbb....
 ......bbbbb.....`;
const ACE_PK={bar:'b',tech:'t',blood:'l',flip:'p',chaos:'c',beef:'e',fin:'f'},ACE_PC={};
/* k: a shard's letter, * for the whole spade, + for what's inside its one-pixel outline, or a style for its own mark there */
const acePxPath=k=>{if(ACE_PC[k]!=null)return ACE_PC[k];const G=ACE_PX.split('\n').map(r=>r.trim()),at=(x,y)=>(G[y]||'')[x]||'.',ins=(x,y)=>[[0,0],[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>at(x+a,y+b)!=='.'),st=FG_PX[k]&&FG_PX[k].split('\n').map(r=>r.trim());
 let d='';G.forEach((r,y)=>[...r].forEach((c,x)=>{if(k==='*'?c!=='.':k==='+'?ins(x,y):st?ins(x,y)&&(st[y]||'')[x]==='#':c===k)d+=`M${x} ${y}h1v1h-1z`}));return ACE_PC[k]=d};
/* on the wrestler card (fgTag, fanbase.js): the size of any other style mark, so it stays flat: the spade's gold outline is the shape to read, the style
   faint inside it, and the pieces fill it with solid gold, no cracks. The Ace's own mark loses them while someone takes the torch. Half-tone: tonight's card would win it */
window.aceCardHtml=function(w){if(!w||!w.own||!S||S.phase!=='season')return null;let have,pend=[];
 if(w.ax){have=acePcs(w);if(w.own==='p')try{pend=acePend(w)}catch(e){}}
 else if(isAce(w)){const t=torchChaser(w.own);if(!t)return null;const x=acePcs(t);if(!x.length)return null;have=ACE_P.filter(p=>!x.includes(p))}else return null;
 const u=aceUnder(w),tag=`<i class="fg-${u} amcard" role="img" title="${have.length} of 7 pieces of the Ace" aria-label="${FG_S[u]}, ${have.length} of 7 pieces of the Ace">`,pc=(on,p,d)=>on||pend.includes(p)?`<path class="${on?'on':'pend'}" style="--t:${ACE_TINT[p]}" d="${d}"/>`:'';
 /* Meatopia: its own pixel mark, the same, drawn on the 16x16 grid */
 if(typeof sbsOn==='function'&&sbsOn())return tag+fgIc(u).replace(/(<svg[^>]*>).*<\/svg>/s,(m,o)=>`${o}<path class="amps" d="${acePxPath('*')}"/><path class="ampi" d="${acePxPath('+')}"/><path class="ampu" d="${acePxPath(u)}"/></svg>`).replace('</svg>',ACE_P.map(p=>pc(have.includes(p),p,acePxPath(ACE_PK[p]))).join('')+'</svg>')+'</i>';
 return tag+`<svg class="amcu" viewBox="0 0 24 24">${FG_IC[u]}</svg><svg class="amcs" viewBox="1.5 1 21 21">${ACE_P.map(p=>pc(have.includes(p),p,ACE_SH[p][2])).join('')}<g class="amco">${FG_IC.ace}</g></svg></i>`};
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
.tkc .tcfg i.amcard{position:relative}.amcard .fgpx .amps,.amcard .fgpx .on{fill:#f2c14e;stroke:none}.amcard .fgpx .ampi{fill:#17110c}.amcard .fgpx .ampu{fill:color-mix(in srgb,var(--ct) 60%,#17110c)}.amcard .fgpx .pend{fill:#8a6d2b;stroke:none}.tkc.pxc .tcfg i.amcard:not(.prc){background:#17110c}.amcard .fgpx .on{fill:var(--t);stroke:none}.amcard .fgpx .pend{fill:#8a6d2b;stroke:none}
.amcard .amcu{position:absolute;inset:30%;width:40%;height:40%;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;opacity:.5}.amcard .amcs,.tkc .tcfg .fg-ace:not(.amcard) .fgi:not(.fgpx){position:absolute;inset:5%;width:90%;height:90%;overflow:visible;stroke-linejoin:round}
.amcard .amco{fill:none;stroke:#f2c14e;stroke-width:1.7}.amcard .amcs .on{fill:#f2c14e;stroke:#f2c14e;stroke-width:.75}.amcard .amcs .pend{fill:#8a6d2b;stroke:#8a6d2b;stroke-width:.75}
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
