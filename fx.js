/* Tony Khan Simulator — broadcast effects (v161).
   Eight visual upgrades for the Classic look, all in one place and all respecting the phone's reduce-motion setting:
     1. Title changes — an "AND NEW" moment with the belt plate sliding in (v391: inside that match's box in the reveal, not full screen)
     2. Debuts & call-ups — a titantron entrance with a name slam and light sweeps; hotter ROH buzz = bigger pop
     3. Results that hit — 5★ segments shake with a star burst, flat ones go grey, "You win the night" sets off fireworks
     4. Live numbers — fans and money in the header count up or down with a floating +/- chip; hype bars fill
     5. Wrestler cards — mood badge for unhappy wrestlers, a soft face/heel edge glow, ROH buzz meters (the hottest names are on Home)
     6. (retired in v225 — the live header's face-off plates carry the names now)
     7. Smoother navigation — screens slide in the direction you move, and the bottom-nav highlight glides between tabs
     8. ROH identity — the ROH screen gets its own red-and-black HonorClub styling
   Loaded last; hooks in by wrapping globals. */
'use strict';
(function(){
const RM=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
const css=`
#fxo{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;flex-direction:column;text-align:center;padding:24px;background:radial-gradient(ellipse at center,rgba(40,30,8,.94),rgba(0,0,0,.97) 70%);cursor:pointer;overflow:hidden;animation:fxIn .25s ease-out both}
#fxo.out{animation:fxOut .35s ease-in both}
@keyframes fxIn{from{opacity:0}to{opacity:1}}@keyframes fxOut{to{opacity:0}}
#fxo .fl{position:absolute;inset:0;background:radial-gradient(circle at 50% 45%,rgba(255,236,170,.9),transparent 55%);opacity:0;animation:fxFlash .9s ease-out .15s both;pointer-events:none}
@keyframes fxFlash{0%{opacity:0}18%{opacity:1}100%{opacity:0}}
#fxo .kk{font:900 italic clamp(18px,5vw,34px)/1 'BC',Impact,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:var(--red,#e2332b);text-shadow:0 0 18px rgba(226,51,43,.6);animation:fxDrop .5s cubic-bezier(.2,1.4,.4,1) .2s both}
#fxo .nmx{font:900 italic clamp(38px,12vw,96px)/.95 'BC',Impact,sans-serif;text-transform:uppercase;color:var(--gold2,#f6dd8e);text-shadow:0 4px 0 #6b5212,0 0 40px rgba(246,221,142,.55);margin:14px 0 14px;animation:fxSlam .55s cubic-bezier(.2,1.5,.3,1) .9s both}
#fxo .sub{font:800 clamp(14px,3.8vw,24px)/1.2 'BC',sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#e9dcc0;animation:fxDrop .5s ease-out 1.25s both}
#fxo .tap{position:absolute;bottom:22px;left:0;right:0;font:600 12px 'Barlow',sans-serif;color:#8d877a;letter-spacing:.1em;text-transform:uppercase;animation:fxIn .4s 1.8s both}
@keyframes fxDrop{from{opacity:0;transform:translateY(-18px)}to{opacity:1;transform:none}}
@keyframes fxSlam{0%{opacity:0;transform:scale(2.4)}60%{opacity:1;transform:scale(.94)}80%{transform:scale(1.03) rotate(-.6deg)}100%{transform:none}}
@keyframes fxBelt{from{opacity:0;transform:translateY(60px) scale(.7)}to{opacity:1;transform:none}}
.fxbi{display:block;max-width:min(88vw,560px);max-height:30vh;object-fit:contain;margin:6px auto 0;filter:drop-shadow(0 10px 30px rgba(0,0,0,.7)) drop-shadow(0 0 26px rgba(246,221,142,.35));animation:fxBelt .7s cubic-bezier(.2,1.2,.3,1) .45s both}
.fxplate{display:inline-block;margin:10px auto 0;padding:10px 26px;border-top:2px solid var(--gold,#d8b449);border-bottom:2px solid var(--gold,#d8b449);background:linear-gradient(90deg,transparent,rgba(216,180,73,.18),transparent);font:900 italic clamp(16px,4.6vw,30px)/1 'BC',Impact,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#f3e6c4;animation:fxBelt .7s cubic-bezier(.2,1.2,.3,1) .45s both}
#fxo .bm{position:absolute;bottom:-20%;width:calc(40vmax / var(--tvz,1));height:calc(140vmax / var(--tvz,1));background:linear-gradient(0deg,rgba(255,230,160,.0),rgba(255,230,160,.18) 60%,transparent);transform-origin:50% 100%;pointer-events:none;-webkit-mask-image:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent);mask-image:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent);will-change:transform}
#fxo .bm.a{left:5%;animation:fxBeamA 3.2s ease-in-out infinite}#fxo .bm.b{right:5%;animation:fxBeamB 3.2s ease-in-out infinite}
@keyframes fxBeamA{0%,100%{transform:rotate(-28deg)}50%{transform:rotate(14deg)}}@keyframes fxBeamB{0%,100%{transform:rotate(28deg)}50%{transform:rotate(-14deg)}}
#fxo.hot .bm{background:linear-gradient(0deg,transparent,rgba(255,120,60,.25) 60%,transparent)}
.fxspark{position:absolute;bottom:0;opacity:0;width:6px;height:6px;border-radius:50%;background:#ffd36b;box-shadow:0 0 8px #ffb02e;animation:fxSpark 1.6s ease-out both;pointer-events:none}
@keyframes fxSpark{0%{transform:translate(0,0);opacity:0}10%{opacity:1}100%{transform:translate(var(--dx),var(--dy));opacity:0}}
.fx5{animation:fxShake .5s ease-in-out}@keyframes fxShake{0%,100%{transform:none}20%{transform:translate(-3px,1px) rotate(-.5deg)}40%{transform:translate(3px,-1px) rotate(.5deg)}60%{transform:translate(-2px,0)}80%{transform:translate(2px,0)}}
.fxstar{position:absolute;font-size:16px;color:#ffe08a;text-shadow:0 0 8px #ffb02e;pointer-events:none;animation:fxStar 1s ease-out both;z-index:5}
@keyframes fxStar{from{transform:translate(0,0) scale(.4);opacity:1}to{transform:translate(var(--dx),var(--dy)) scale(1.1);opacity:0}}
.fxflat{filter:grayscale(.85) brightness(.85);transition:filter .6s}
.hudc{position:relative}
.fxd{position:fixed;transform:translateX(-50%);font:800 11px/1 'Barlow',sans-serif;white-space:nowrap;padding:2px 5px;border-radius:3px;pointer-events:none;animation:fxDelta 2.2s ease-out both;z-index:20}
.fxd.up{color:#0b2a12;background:#5cd07a}.fxd.dn{color:#fff;background:#c0392b}
@keyframes fxDelta{0%{opacity:0;transform:translate(-50%,-4px)}15%{opacity:1;transform:translate(-50%,2px)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,12px)}}
.wc .fxb{position:absolute;right:7px;z-index:3;font:800 10px/1 'Barlow',sans-serif;padding:3px 5px;border-radius:3px;background:rgba(0,0,0,.75);color:#ffcf70;text-shadow:none}
.wc .fxb.st{top:30px}.wc .fxb.md{bottom:46%;font-size:13px;padding:2px 4px}
.wc.af:after,.wc.ah:after{content:"";position:absolute;inset:0;z-index:1;pointer-events:none}
.wc.af:after{background:linear-gradient(90deg,rgba(80,150,255,.28),transparent 22%)}
.wc.ah:after{background:linear-gradient(90deg,rgba(255,70,80,.28),transparent 22%)}
.bzm{display:inline-block;vertical-align:middle;width:64px;height:6px;border-radius:3px;background:#2a2a30;overflow:hidden;margin-left:6px}.bzm i{display:block;height:100%;background:linear-gradient(90deg,#4aa8ff,#ffcf70 55%,#ff5a36);transition:width .8s}
.fxl3{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px}
.fxl3 .b{position:relative;padding:5px 12px 5px 10px;background:linear-gradient(90deg,#0b0b0d,#1d1a12);border-left:4px solid var(--gold,#d8b449);animation:fxL3 .5s cubic-bezier(.2,1,.3,1) both}
.fxl3 .b:nth-child(2){animation-delay:.12s}.fxl3 .b:nth-child(3){animation-delay:.24s}.fxl3 .b:nth-child(4){animation-delay:.36s}
.fxl3 .b b{display:block;font:900 italic 15px/1 'BC',Impact,sans-serif;text-transform:uppercase;color:#fff}.fxl3 .b small{display:block;font:700 10px/1.3 'Barlow',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--gold2,#f6dd8e)}
@keyframes fxL3{from{opacity:0;transform:translateX(-30px)}to{opacity:1;transform:none}}
@keyframes fxTick{to{transform:translateX(-100%)}}
main.fxr>*{animation:fxSlideR .34s cubic-bezier(.2,.8,.2,1) both!important}main.fxl>*{animation:fxSlideL .34s cubic-bezier(.2,.8,.2,1) both!important}
@keyframes fxSlideR{from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:none}}@keyframes fxSlideL{from{opacity:0;transform:translateX(-28px)}to{opacity:1;transform:none}}
nav.tabs .nvi{position:absolute;top:0;left:0;height:3px;background:var(--gold2,#f6dd8e);box-shadow:0 0 10px var(--gold,#d8b449);clip-path:var(--slant);transition:transform .32s cubic-bezier(.3,1.2,.4,1);z-index:2}
nav.tabs.fxn button.on:before{opacity:0}
.roh-x .phead{background:linear-gradient(135deg,#2a0608,#0b0b0d 60%)!important;border-color:#7a1218!important}
.roh-x .phead .dround{color:#ff4b4b!important;text-shadow:0 0 22px rgba(255,60,60,.35)!important}
.roh-x .phead .dk{color:#ff8a8a!important}
.roh-x .card{border-left:3px solid #b3161d}
.roh-x .chip.on{background:linear-gradient(90deg,#b3161d,#6b0c10)!important;color:#fff!important}
.roh-x .h.small{color:#ff8a8a}
.roh-x .tg.good{background:rgba(179,22,29,.25);color:#ff9a9a}
@media (prefers-reduced-motion: reduce){#fxo *,#fxo,.fx5,.fxl3 .b,`;
const css2=`
.fxhost{overflow:hidden}
.fxbox{position:absolute;inset:0;z-index:6;container-type:size;display:grid;grid-template-columns:auto auto;grid-template-rows:1fr auto 1fr;column-gap:16px;align-content:center;justify-content:center;align-items:center;justify-items:start;text-align:left;padding:4px 14px;background:radial-gradient(ellipse at center,#281e08,#050505 75%);pointer-events:none;overflow:hidden;animation:fxIn .25s ease-out both}
.fxbox.out{animation:fxOut .35s ease-in both}
.fxbox .fl{position:absolute;inset:0;background:radial-gradient(circle at 50% 45%,rgba(255,236,170,.9),transparent 60%);opacity:0;animation:fxFlash .9s ease-out .15s both}
.fxbox>:not(.fxbi,.fxplate){grid-column:2}
.fxbox .kk{font:900 italic min(16cqh,5cqw,26px)/1 'BC',Impact,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:var(--red,#e2332b);text-shadow:0 0 14px rgba(226,51,43,.6);animation:fxDrop .5s cubic-bezier(.2,1.4,.4,1) .2s both}
.fxbox .fxbi,.fxbox .fxplate{grid-column:1;grid-row:1/4;margin:0}
.fxbox .fxbi{max-width:34cqw;max-height:86cqh}
.fxbox .fxplate{max-width:34cqw;padding:5cqh 2cqw;text-align:center;font-size:min(14cqh,4.4cqw,26px)}
.fxbox .nmx{font:900 italic min(calc(50cqh / var(--l)),calc(112cqw / var(--c)),68px)/.95 'BC',Impact,sans-serif;text-transform:uppercase;color:var(--gold2,#f6dd8e);text-shadow:0 2px 0 #6b5212,0 0 30px rgba(246,221,142,.55);margin:4cqh 0;white-space:nowrap;animation:fxSlam .55s cubic-bezier(.2,1.5,.3,1) .9s both}
.fxbox .nmx span{display:block}
.fxbox .kk{align-self:end}.fxbox .sub{align-self:start}
.fxbox .sub{font:800 clamp(10px,13cqh,18px)/1.15 'BC',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#e9dcc0;max-width:52cqw;animation:fxDrop .5s ease-out 1.25s both}
@media (prefers-reduced-motion: reduce){.fxbox,.fxbox *{animation:none!important}.fxbox .fl{display:none}}`;
const st2=document.createElement('style');st2.id='fxcss2';st2.textContent=css2;document.head.appendChild(st2);
const st=document.createElement('style');st.id='fxcss';st.textContent=css;document.head.appendChild(st);

/* ---------------- overlays (one at a time, queued) ---------------- */
const Q=[];let ON_=false,MUTE=false;
function overlay(html,cls,ms,extra,rv){if(MUTE)return;Q.push({html,cls,ms,extra,rv});if(!ON_)next()}
function next(){let o=Q.shift();/* v372: title moments queued by the star reveal are dropped once you've left it, so they don't play over the office line */
 while(o&&o.rv&&!(typeof srOn==='function'&&srOn()))o=Q.shift();if(!o){ON_=false;return}ON_=true;let el=document.getElementById('fxo');if(el)el.remove();el=document.createElement('div');el.id='fxo';el.className=o.cls||'';el.innerHTML=o.html+'<div class="tap">Tap to continue</div>';document.body.appendChild(el);
 if(o.extra&&!RM())try{o.extra(el)}catch(e){}
 let done=false;const close=()=>{if(done)return;done=true;clearInterval(wt);el.classList.add('out');setTimeout(()=>{el.remove();next()},330)};el.onclick=e=>{e.stopPropagation();close()};setTimeout(close,RM()?1800:o.ms||3600)
 /* v372: a reveal title moment bows out as soon as the reveal closes */
 const wt=o.rv?setInterval(()=>{if(!(typeof srOn==='function'&&srOn()))close()},250):0}
window.fxOverlay=overlay;
function sparks(el,n,hot){const H=el.clientHeight||innerHeight,W=el.clientWidth||innerWidth;for(let i=0;i<n;i++){const s=document.createElement('i');s.className='fxspark';s.style.left=(10+Math.random()*80)+'%';s.style.setProperty('--dx',(Math.random()*2-1)*Math.min(.12*W,80)+'px');s.style.setProperty('--dy',-H*(.3+Math.random()*.55)+'px');s.style.animationDelay=(Math.random()*1.4)+'s';if(hot)s.style.background='#ff8a3b';el.appendChild(s)}}
/* fireworks: rockets rise from the bottom and burst into gold, red and white sparks (one canvas, ~3.5s) */
function fireworks(n){if(RM())return;const old=document.getElementById('fxfw');if(old)old.remove();const c=document.createElement('canvas');c.id='fxfw';const W=innerWidth,H=innerHeight;
 /* v304: on the TV the page is zoomed up (×2 on a 4K set), and 100vw/100vh get zoomed too — the canvas came out four times
    the size of the screen, most of the show happened off the edge and the browser pushed an 8K layer every frame. Size it in
    the zoomed page's own pixels, keep the backing store at screen resolution (no more than 4K wide), and draw the streaks as
    thick as they'd be on the 1080p picture. */
 const z=+(document.body.style.zoom||1)||1,dpr=Math.min(2,window.devicePixelRatio||1,3840/W),lw=Math.max(1,z);
 c.style.cssText=`position:fixed;left:0;top:0;width:${W/z}px;height:${H/z}px;z-index:9998;pointer-events:none`;c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);document.body.appendChild(c);const x=c.getContext('2d');x.scale(dpr,dpr);
 const COL=['#f6dd8e','#ffcf4a','#d8b449','#fff1c2','#e8b84a','#ffe08a'];const rockets=[],sparks=[];const N=n||6;
 for(let i=0;i<N;i++)rockets.push({t:i*380+Math.random()*200,x:W*(.15+Math.random()*.7),y:H+10,vy:-(H*.0105+Math.random()*H*.003),ty:H*(.18+Math.random()*.3),c:COL[i%COL.length],live:false,done:false});
 const t0=performance.now();let last=t0;
 const step=now=>{const dt=Math.min(40,now-last)/16.7;last=now;const el=now-t0;x.clearRect(0,0,W,H);x.globalCompositeOperation='lighter';x.lineCap='round';
  rockets.forEach(r=>{if(r.done||el<r.t)return;r.live=true;r.y+=r.vy*dt;x.strokeStyle=r.c;x.lineWidth=2.4*lw;x.globalAlpha=.9;x.beginPath();x.moveTo(r.x,r.y-r.vy*5);x.lineTo(r.x,r.y);x.stroke();x.globalAlpha=1;
   if(r.y<=r.ty){r.done=true;const k=46+Math.floor(Math.random()*26),sp=(2.4+Math.random()*1.6)*lw;for(let j=0;j<k;j++){const a=j/k*Math.PI*2+Math.random()*.1,v=sp*(.6+Math.random()*.5);sparks.push({x:r.x,y:r.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,c:Math.random()<.25?'#fff6dc':r.c})}}});
  for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.vy+=.045*lw*dt;p.vx*=.985;p.vy*=.985;p.x+=p.vx*dt;p.y+=p.vy*dt;p.l-=.011*dt;if(p.l<=0){sparks.splice(i,1);continue}x.globalAlpha=Math.max(0,p.l);x.strokeStyle=p.c;x.lineWidth=2*lw;x.beginPath();x.moveTo(p.x-p.vx*4,p.y-p.vy*4);x.lineTo(p.x,p.y);x.stroke()}
  x.globalAlpha=1;if(el<N*380+3600&&(sparks.length||rockets.some(r=>!r.done)))requestAnimationFrame(step);else c.remove()};
 requestAnimationFrame(step)}
const confetti=fireworks;window.fxFireworks=fireworks;
window.fxConfetti=confetti;

/* ---------------- 1. title changes ---------------- */
const TRX=/(NEW|INAUGURAL) (.+?) CHAMPIONS?: (.+?)(?: make| makes| —|!|$)/;
/* v391: in a reveal, the "And new" moment plays inside that match's own box (host) instead of taking over the whole screen.
   Taps pass straight through to the reveal; the moment clears itself after a few seconds, or goes with the box when the
   next round is drawn. Two belts changing hands in one match play one after the other in the same box. */
function titleParts(note){const m=TRX.exec(note||'');if(!m)return null;const first=m[1]==='INAUGURAL';const title=m[2].replace(/\b\w+/g,w=>w.charAt(0)+w.slice(1).toLowerCase());const who=m[3].trim(),nm=who.split(/(?<=&) |(?<=,) /);/* a line each, sized to fit the banner */
 const id=window.beltIdByName&&beltIdByName(title);const b=id&&window.beltImg&&beltImg(id);
 return {first,title,who,html:`<div class="fl"></div><div class="kk">${first?'The first ever':'And new'}</div>${b?`<img class="fxbi" src="${b}" alt="">`:`<div class="fxplate">${esc(title)}</div>`}<div class="nmx" style="--l:${nm.length};--c:${Math.max(6,...nm.map(x=>x.length))}">${nm.map(x=>`<span>${esc(x)}</span>`).join('')}</div><div class="sub">${esc(title)} Champion${/&/.test(who)?'s':''}</div>`}}
function boxTitle(host,html){if(MUTE||!host||!host.isConnected)return;const q=host._fxq||(host._fxq=[]);q.push(html);if(q.length===1)boxNext(host)}
function boxNext(host){const q=host._fxq;if(!q||!q.length||!host.isConnected){if(host)host._fxq=null;return}
 const pos=getComputedStyle(host).position;if(pos==='static')host.style.position='relative';host.classList.add('fxhost');
 const el=document.createElement('div');el.className='fxbox';el.innerHTML=q[0];host.appendChild(el);if(!RM())try{sparks(el,14)}catch(e){}
 setTimeout(()=>{el.classList.add('out');setTimeout(()=>{el.remove();q.shift();if(!q.length){host.classList.remove('fxhost');host._fxq=null}else boxNext(host)},330)},RM()?1800:4000)}
function titleFx(note,rv,host){const t=titleParts(note);if(!t)return;
 if(host!==undefined)return boxTitle(host,t.html);
 overlay(t.html,'',4200,el=>sparks(el,26),rv)}
window.fxTitle=titleFx;
/* v479: how long a segment's new-champion moments take in its box, so the reveal can keep the plates lit until they've played */
window.fxTitleMs=function(notes){const n=(notes||[]).filter(x=>TRX.test(x)).length;return n*(RM()?2130:4330)};
function segTitles(notes,host){(notes||[]).forEach(n=>{if(TRX.test(n))titleFx(n,true,host||null)})}
/* solo reveal: when a segment's stars land */
if(typeof srDone==='function'){hookStep('srDone','fx.js',{around(d0,...args){let [it]=args;const was=it&&it.ok;const out=d0.apply(this,args);try{if(it&&!was&&!MUTE){hit(it);segTitles(it.s&&it.s.notes,typeof srFxHost==='function'?srFxHost(it):null)}}catch(e){}return out}})}
if(typeof srFinal==='function'){hookStep('srFinal','fx.js',{around(f0,...args){let [instant]=args;if(instant)MUTE=true;let out;try{out=f0.apply(this,args)}finally{MUTE=false}
 try{const o=SRV&&SRV.o;if(o&&o.hourWin==='p')setTimeout(()=>fireworks(6),instant?100:900)}catch(e){}return out}})}

/* ---------------- 3. results that hit ---------------- */
function burst(el){if(RM()||!el)return;el.classList.remove('fx5');void el.offsetWidth;el.classList.add('fx5');const pos=getComputedStyle(el).position;if(pos==='static')el.style.position='relative';
 for(let i=0;i<10;i++){const s=document.createElement('span');s.className='fxstar';s.textContent='★';s.style.left='50%';s.style.top='50%';const a=Math.random()*Math.PI*2,r=50+Math.random()*70;s.style.setProperty('--dx',Math.cos(a)*r+'px');s.style.setProperty('--dy',Math.sin(a)*r+'px');s.style.animationDelay=(Math.random()*.2)+'s';el.appendChild(s);setTimeout(()=>s.remove(),1400)}}
function hit(it){const v=it.s&&it.s.stars;if(v==null)return;const id=it.b.brand==='p'?'srh-p':it.b.brand==='ai'?'srh-ai':'srh-x';const el=document.getElementById(id)||document.getElementById(`srw-${it.bi}-${it.si}`);if(!el)return;
 if(v>=5)burst(el);else if(v<2)el.classList.add('fxflat')}

/* ---------------- 2. debuts & call-ups ---------------- */
function entrance(w,kind,buzz){if(!w)return;const hot=(buzz||0)>=9;const big=hot||kind==='star';
 overlay(`<div class="bm a"></div><div class="bm b"></div><div class="fl"></div><div class="kk">${kind==='callup'?'Called up from ROH':kind==='star'?'All Elite':'Debuting'}</div><div class="nmx">${esc(w.name)}</div><div class="sub">${oneDiv()?'':divWord(w.g)+' division · '}${fgWord(w)} · ${w.al==='f'?'Face':'Heel'}${hot?' · 🔥 Hot buzz':''}</div>`,hot?'hot':'',big?4200:3400,el=>sparks(el,big?44:18,hot))}
window.fxEntrance=entrance;
const wrapG=(name,fn)=>{const f0=window[name];if(typeof f0!=='function')return;const w=function(){return fn(f0,this,arguments)};window[name]=w;try{if(name==='sign')sign=w}catch(e){}};
wrapG('callUp',(f0,t,a)=>{const id=a[0];let buzz=0;try{const r=(S.farm&&S.farm.p&&S.farm.p.r)||{};buzz=r[id]?r[id].buzz||0:0}catch(e){}const out=f0.apply(t,a);try{const w=S.w[id];if(w&&w.own==='p')entrance(w,'callup',buzz)}catch(e){}return out});
wrapG('sign',(f0,t,a)=>{const id=a[0];const was=S.w[id]&&S.w[id].own;const out=f0.apply(t,a);try{const w=S.w[id];if(w&&w.own==='p'&&was!=='p')entrance(w,w.pop>=70?'star':'debut')}catch(e){}return out});
wrapG('farmSign',(f0,t,a)=>{const [reg,i,dest]=a;let w=null;try{const s=S.scout||{};w=(reg==='indie'?s.l:s[reg]||[])[i]}catch(e){}const out=f0.apply(t,a);try{if(dest==='aew'&&w){const W=Object.values(S.w).find(x=>x.name===w.name&&x.own==='p');if(W)entrance(W,'debut')}}catch(e){}return out});

/* ---------------- 4. live numbers ---------------- */
let LAST=null;
function fmtF(v){return typeof fmtFans==='function'?fmtFans(v):String(v)}
function tween(el,from,to,fmt){if(RM()||!el){if(el)el.textContent=fmt(to);return}const t0=performance.now(),D=900;const step=t=>{const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);el.textContent=fmt(Math.round(from+(to-from)*e));if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
/* not while the reveal is up, nor in a league while a week you haven't watched is waiting (the week lands a moment before
   its reveal opens): it floats over the stage and gives away tonight's fans before the first banner turns */
function chip(host,d,txt){if(!host||!d||document.getElementById('srv')||(typeof ON==='function'&&ON()&&typeof mpUnseen==='function'&&mpUnseen()))return;const r=host.getBoundingClientRect(),Z=window.pageZ?pageZ():1;const c=document.createElement('span');c.className='fxd '+(d>0?'up':'dn');c.style.left=(r.left+r.width/2)/Z+'px';c.style.top=r.bottom/Z+2+'px';c.textContent=(d>0?'+':'−')+txt;document.body.appendChild(c);setTimeout(()=>c.remove(),2300)}
function numbers(){if(!S||!S.fans||!S.money||!(S.phase==='season'||S.phase==='over')){LAST=null;return}const now={f:S.fans.p,m:S.money.p,k:(S.gm||'')+'|'+S.season};
 if(LAST&&LAST.k===now.k){const h=document.querySelectorAll('header .hud .hudc');const fe=h[1]&&h[1].querySelector('b'),me=h[2]&&h[2].querySelector('b');
  if(now.f!==LAST.f&&fe){tween(fe,LAST.f,now.f,fmtF);chip(h[1],now.f-LAST.f,fmtF(Math.abs(now.f-LAST.f)))}
  if(now.m!==LAST.m&&me){tween(me,LAST.m,now.m,money);chip(h[2],now.m-LAST.m,money(Math.abs(now.m-LAST.m)))}}
 LAST=now;
 /* hype bars fill from where they were */
 document.querySelectorAll('[data-hyv]').forEach(b=>{const v=+b.dataset.hyv;const p=window.__HYP;if(p!=null&&p!==v&&!RM()){b.style.transition='none';b.style.width=p+'%';void b.offsetWidth;b.style.transition='width .9s cubic-bezier(.2,.8,.2,1)';b.style.width=v+'%'}window.__HYP=v})}

/* ---------------- 5. wrestler cards ---------------- */
if(typeof wcard==='function'){hookStep('wcard','fx.js',{around(w0,...args){let [w,o]=args;let h=w0.apply(this,args);try{if(!w)return h;const inS=S&&(S.phase==='season'||S.phase==='over');let add='';
 if(inS&&w.own==='p'&&w.mor<50&&typeof moodWord==='function')add+=`<span class="fxb md" title="${esc(moodWord(w.mor)[1])}">${moodWord(w.mor)[0]}</span>`;
 h=h.replace('<button class="wc ','<button class="wc '+(w.al==='f'?'af ':'ah '));
 if(add){const i=h.indexOf('<div class="nm">');if(i>0)h=h.slice(0,i)+add+h.slice(i)}}catch(e){}return h}})}
/* ROH buzz meter on farm cards */
if(typeof window.farmCard==='function'){hookStep('farmCard','fx.js',{after(ctx,h,w){try{const b=clamp((w.buzz||0)/15*100,0,100);h=h.replace(/(Call-up buzz [^<]*<b>[^<]*<\/b>)/,`$1<span class="bzm"><i style="width:${b}%"></i></span>`)}catch(e){}return h}})}

/* ---------------- hottest on the roster (weekly briefing) ---------------- */
/* tracks each of your wrestlers' popularity over the last 4 weeks; "hot" = win streak + momentum + recent popularity gains */
hookStep('endWeek','fx: popularity history for the hot list',{after(){try{brands().forEach(b=>ownList(b).forEach(w=>{w.ph4=(w.ph4||[]).concat([Math.round(w.pop*10)/10]).slice(-5)}))}catch(e){}}});
function heatScore(w){const ph=w.ph4||[];const gain=ph.length>1?w.pop-ph[0]:0;return {s:Math.max(0,w.strk||0)*2+Math.max(0,w.mom||0)*1.5+Math.max(0,gain)*1.2+(w.lme!=null&&AW()-w.lme<=1?1.5:0),gain}}
function hotList(){return ownList('p').filter(w=>!w.inj).map(w=>Object.assign({w},heatScore(w))).filter(x=>x.s>=4).sort((a,b)=>b.s-a.s).slice(0,5)}
window.hotList=hotList;
if(typeof briefItems==='function'){hookStep('briefItems','fx.js',{around(b0,...args){const sec=b0.apply(this,args);try{const l=hotList();if(l.length){
 const why=x=>{const r=[];if((x.w.strk||0)>=3)r.push(`${x.w.strk}-match win streak`);if(x.gain>=1)r.push(`+${Math.round(x.gain)} popularity in ${Math.min(4,(x.w.ph4||[]).length-1)} weeks`);if((x.w.mom||0)>=3)r.push('strong momentum');if(x.w.lme!=null&&AW()-x.w.lme<=1)r.push('fresh off a main event');return r.join(' · ')||'on a roll'};
 const row=`<div class="brow"><span class="muted tiny">Ride the wave — feature them or put them next to someone you're building.</span></div>`;
 const at=sec.findIndex(x=>x.i==='🗓️');const item={i:'🔥',t:'Hottest on your roster',rows:l.map((x,i)=>`<div class="brow"><b>${i+1}. <a href="#" onclick="closeModal();showW('${x.w.id}');return false">${esc(x.w.name)}</a></b> <span class="muted tiny">· POP ${Math.round(x.w.pop)}</span><br><span class="tiny">${why(x)}</span></div>`).concat([row])};
 if(at<0)sec.push(item);else sec.splice(at,0,item)}}catch(e){console.warn(e)}return sec}})}

/* ---------------- 6. lower-thirds on live segments ----------------
   v225: retired. The live header's face-off plates (index.html, lvPlates) carry each side's name and its title / team / record line. */

/* ---------------- 7. smoother navigation ---------------- */
const ORDER=['home','roster','book','road','feuds','titles','arcs','office','menu'];let DIR=null,NAVL=null;
if(typeof go==='function'){hookStep('go','fx.js',{before(ctx,t){const a=ORDER.indexOf(tab),b=ORDER.indexOf(t);DIR=a>=0&&b>=0&&a!==b?(b>a?'fxr':'fxl'):null;}})}
function navFx(){const n=document.querySelector('nav.tabs');if(!n)return;const on=n.querySelector('button.on');if(!on){const x=n.querySelector('.nvi');if(x)x.remove();NAVL=null;return}n.classList.add('fxn');let i=n.querySelector('.nvi'),fresh=false;if(!i){i=document.createElement('i');i.className='nvi';n.appendChild(i);fresh=true}
 const bk=on.querySelector('.bkin'),L=on.offsetLeft+(bk?bk.offsetLeft:on.offsetWidth*.1),W=bk?bk.offsetWidth:on.offsetWidth*.8;
 /* v305: the highlight glides with a transform instead of left/width, so the slide doesn't re-lay out the page every frame */
 i.style.top=on.offsetTop+(bk?bk.offsetTop:0)+'px';i.style.height=(bk||on).offsetHeight+'px';i.style.width=W+'px';
 /* v621: every redraw builds a new nav, and its new highlight used to glide in from the far left (Home) each time — on party night,
    with other GMs' updates redrawing the screen, the Book highlight kept sliding in over and over. A new highlight now starts where
    the last one was, so a redraw of the same tab doesn't move, and a real tab change still glides from the old tab. */
 if(fresh&&(!NAVL||NAVL.l===L||RM())){i.style.transition='none';i.style.transform=`translateX(${L}px)`;void i.offsetWidth;i.style.transition=''}
 if(NAVL&&NAVL.l!==L&&!RM()){i.style.transition='none';i.style.transform=`translateX(${NAVL.l}px)`;void i.offsetWidth;i.style.transition=''}
 i.style.transform=`translateX(${L}px)`;NAVL={l:L,w:W}}
hookStep('render','fx: screen transitions and numbers',{before(ctx){ctx.d=DIR;DIR=null},after(ctx){const d=ctx.d;try{const m=document.querySelector('main');if(m&&d&&!RM()){m.classList.remove('enter');m.classList.add(d)}navFx();numbers()}catch(e){}}});

/* ---------------- 8. ROH identity ---------------- */
if(typeof window.farmView==='function'){hookStep('farmView','fx.js',{around(v0,...args){return `<div class="roh-x">${v0.apply(this,args)}</div>`}})}
})();
