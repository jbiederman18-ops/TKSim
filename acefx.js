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
/* the pieces tile the 24x24 drawing: points in its own units, and which way each one sits out from the middle while it's loose */
const ACE_SH={bar:[[0,19],[10.6,16.4],[13.2,16.2],[24,19],[24,24],[0,24]],
 tech:[[0,8.6],[11,7.4],[10.2,11.4],[5.5,13.4],[0,12]],blood:[[0,12],[5.5,13.4],[10.2,11.4],[10.6,16.4],[0,19]],
 flip:[[24,7],[14.5,9.2],[13.8,12.2],[18.5,14],[24,12.6]],chaos:[[24,12.6],[18.5,14],[13.8,12.2],[13.2,16.2],[24,19]],
 beef:[[11,7.4],[14.5,9.2],[13.8,12.2],[13.2,16.2],[10.6,16.4],[10.2,11.4]],fin:[[0,0],[24,0],[24,7],[14.5,9.2],[11,7.4],[0,8.6]]};
const ACE_OUT={bar:[0,1],tech:[-1,-.4],blood:[-.9,.6],flip:[1,-.4],chaos:[.9,.6],beef:[0,0],fin:[0,-1]};
const acePoly=p=>`polygon(${ACE_SH[p].map(([x,y])=>`${(x/24*100).toFixed(2)}% ${(y/24*100).toFixed(2)}%`).join(',')})`;
const aceSvg=()=>`<svg viewBox="0 0 24 24" aria-hidden="true">${FG_IC.ace}</svg>`;
/* the pieces of a run; the torch's follow the feud's heat */
function acePcs(w){const g=w&&w.ax;if(!g)return [];if(g.t==='torch')return ACE_P.slice(0,Math.min(6,Math.floor(heatOf(w.id,g.o)/trHeatAt()*6)));
 return ACE_P.filter(p=>p==='bar'?aceBig(w):p!=='fin'&&!aceLeft(g).includes(p))}
const aceUnder=w=>{const l=fgWas(w);return FG_IC[l[0]]?l[0]:'und'};
function aceMark(style,have,o){o=o||{};const fresh=o.fresh||[];
 return `<span class="amk ${o.cls||''}${o.done?' done':''}" style="--s:${o.s||72}px${o.from?`;--fx:${-o.from}px;--fy:0px`:''}" aria-hidden="true"><span class="amu${have.length===7&&o.old?' back':''}" style="color:${FG_C[style]}"><svg viewBox="0 0 24 24">${FG_IC[style]}</svg></span>${ACE_P.map(p=>{const [x,y]=ACE_OUT[p],on=have.includes(p),k=fresh.indexOf(p);
  return `<i class="amg" style="clip-path:${acePoly(p)};--x:${x};--y:${y}">${aceSvg()}</i>${on?`<i class="amf${k>=0?' new':''}" style="clip-path:${acePoly(p)};--x:${x};--y:${y};--c:${FG_C[p]||FG_C.ace}${k>=0?`;--d:${((o.wait||.35)+k*.45).toFixed(2)}s`:''}">${aceSvg()}</i>`:''}`}).join('')}<i class="amw">${aceSvg()}</i></span>`}
/* two marks side by side: what the challenger has, the Ace no longer does */
function aceDuo(uA,uC,have,o){o=o||{};const s=o.s||72,gap=o.gap||28,left=ACE_P.filter(p=>!have.includes(p));
 return `<span class="amd" style="gap:${gap}px">${aceMark(uA,left,{s,cls:left.length?'':'back'})}${aceMark(uC,have,Object.assign({},o,{s,from:s+gap}))}</span>`}
/* a wrestler's mark as it stands: on the Arcs tab a piece that's new since the last look flies in */
const ACE_LAST={};
window.aceNowHtml=function(w,s){const have=acePcs(w),k=(S.seed||'')+w.id+w.ax.t+w.ax.at,was=ACE_LAST[k],fresh=was?have.filter(p=>!was.includes(p)):[];
 if(!was)ACE_LAST[k]=have;else if(fresh.length||was.length>have.length)setTimeout(()=>{ACE_LAST[k]=have},900);
 const A=w.ax.t==='torch'&&S.w[w.ax.o];return A?aceDuo(aceUnder(A),aceUnder(w),have,{s:s||72,fresh}):aceMark(aceUnder(w),have,{s:s||72,fresh})};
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
.amk>i{position:absolute;inset:0;font-style:normal;--g:calc(var(--s)*.022);transform:translate(calc(var(--x,0)*var(--g)),calc(var(--y,0)*var(--g)))}
.amu{position:absolute;inset:17%;filter:grayscale(1) brightness(1.7);opacity:.75}.amu svg{fill:none;stroke:currentColor;stroke-width:1.8}
.amg svg{fill:rgba(12,12,15,.5);stroke:#cfab55;stroke-width:.9}
.amf svg{fill:var(--gold,#f2c14e);stroke:#ffe7a3;stroke-width:.5}
.amw{opacity:0}.amw svg{fill:var(--gold,#f2c14e);stroke:#fff3c9;stroke-width:.6}
.amk .amf.new{animation:amIn .75s var(--d,0s) cubic-bezier(.3,.9,.3,1) both}.amk .amf.new svg{animation:amHue .95s var(--d,0s) ease-out both}
.amd{display:inline-flex;align-items:center;justify-content:center}.amd .amk[style*="--fx"] .amf.new{animation:amFly .85s var(--d,0s) cubic-bezier(.5,.05,.3,1) both}
/* a mark with every piece gone: the wrestler's own style comes back */
.amk.back .amg{opacity:0;transition:opacity .6s}.amk.back .amu{filter:none;opacity:1;animation:amBack 1s 1.2s ease-out both}
/* fused */
.amk.done{animation:amGlow 2.2s .5s ease-in-out infinite}.amk.done .amf,.amk.done .amg{transform:none;transition:transform .35s cubic-bezier(.6,0,.4,1)}.amk.done .amf.new{animation:none}.amk.done .amf.new svg{animation:none}.amk.done .amw{animation:amFuse .8s .3s cubic-bezier(.2,.9,.3,1.3) both}.amk.done .amu{opacity:0;transition:opacity .3s}
.amk.done:before{content:"";position:absolute;inset:-45%;z-index:-1;background:repeating-conic-gradient(rgba(255,226,140,.3) 0 8deg,transparent 8deg 24deg);-webkit-mask-image:radial-gradient(circle,#000 25%,transparent 68%);mask-image:radial-gradient(circle,#000 25%,transparent 68%);animation:amRays 14s linear infinite,amIn2 .6s .4s ease-out both}
.amsg{text-align:center!important}.amsg .amk,.amsg .amd{margin:12px auto 8px}.amsg .amd .amk{margin:0}
.aceslot .amk.done:before{inset:-22%}
.aceslot .amrow{display:flex;justify-content:center;padding:14px 0 6px;border-top:1px solid rgba(255,255,255,.08);margin-top:10px}
#acl .amst{align-self:center;margin:16px 0 4px;position:relative;z-index:0}
#anx{position:fixed;inset:0;z-index:9990;background:var(--bg,#09090a);color:var(--text,#f4f1ea);display:flex;overflow-y:auto;animation:acrIn .25s ease-out both}
#anx .anw{margin:auto;max-width:440px;width:100%;box-sizing:border-box;padding:24px 20px max(24px,env(safe-area-inset-bottom));text-align:center}
#anx .ank{font:800 14px/1 'BC',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--gold2)}#anx .anm{margin:34px 0 26px}#anx .anh{font:900 italic 40px/1 'BC',Impact,sans-serif;text-transform:uppercase}#anx p{font-size:16px;line-height:1.4;color:var(--mut,#a3a09a)}
#anx .amk:not(.back) .amu,#anx .amd .amk:last-child .amu{animation:amGrey 1s .7s ease-out both}
#anx .anm>.amk .amg,#anx .amd .amk:last-child .amg{animation:amCrack 1.5s 1.1s both}
#anx .anh,#anx p,#anx .btn{animation:acrUp .4s 2.3s ease-out both}
#anx.skip *{animation-delay:-20s!important}
@keyframes amIn{0%{transform:translate(calc(var(--x)*var(--s)*.9),calc(var(--y)*var(--s)*.9 - var(--s)*.15)) rotate(35deg) scale(1.5);opacity:0}30%{opacity:1}72%{transform:translate(0,0) scale(.94)}100%{transform:translate(calc(var(--x)*var(--g)),calc(var(--y)*var(--g)));opacity:1}}
@keyframes amFly{0%{transform:translate(var(--fx),0)}14%{transform:translate(calc(var(--fx) - 3px),2px) rotate(-5deg)}28%{transform:translate(calc(var(--fx) + 3px),-2px) rotate(5deg)}62%{transform:translate(calc(var(--fx)*.45),calc(var(--s)*-.42)) rotate(24deg) scale(1.2)}90%{transform:translate(0,0) scale(.94)}100%{transform:translate(calc(var(--x)*var(--g)),calc(var(--y)*var(--g)))}}
@keyframes amHue{0%,55%{fill:var(--c);stroke:#fff}72%{fill:#fff;stroke:#fff}100%{fill:var(--gold,#f2c14e);stroke:#ffe7a3}}
@keyframes amFuse{0%{opacity:0;transform:scale(1)}35%{opacity:1;transform:scale(1.22);filter:brightness(2.2)}100%{opacity:1;transform:scale(1);filter:none}}
@keyframes amGlow{0%,100%{filter:drop-shadow(0 0 6px rgba(242,193,78,.55))}50%{filter:drop-shadow(0 0 20px rgba(255,214,110,.95))}}
@keyframes amRays{to{rotate:360deg}}@keyframes amIn2{from{opacity:0;scale:.4}to{opacity:1;scale:1}}
@keyframes amBack{from{filter:grayscale(1);opacity:.75}to{filter:none;opacity:1}}@keyframes amGrey{from{filter:none;opacity:1;transform:scale(1.25)}to{filter:grayscale(1) brightness(1.7);opacity:.75;transform:none}}
@keyframes amCrack{0%{opacity:0;transform:scale(2)}26%{opacity:1;transform:scale(.96)}34%,46%{opacity:1;transform:none}56%{transform:translate(calc(var(--x)*var(--s)*.09),calc(var(--y)*var(--s)*.09)) rotate(calc(var(--x)*4deg))}100%{opacity:1;transform:translate(calc(var(--x)*var(--g)),calc(var(--y)*var(--g)))}}
@media (prefers-reduced-motion:reduce){.amk,.amk *,.amk:before,#anx *{animation:none!important;transition:none!important}.amk.done .amw{opacity:1}}`;document.head.appendChild(s)})();
