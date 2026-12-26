/* ===================== v623: ARC COMPLETE =====================
   When one of your arcs pays off, the reveal stops on that segment for a full-screen celebration: ARC COMPLETE under the
   debut beams, the wrestler's card dealt in, then their stats climb a point at a time. A breakthrough stamps on with
   fireworks and its own popularity climb. Then the fans the arc brought in (its build steps' segments plus the payoff's
   own fans) and anything else it gave them. A tap jumps to the end; Continue goes back to the reveal.
   The data comes from arcFinish (arcs.js) as the payoff event's `cel`. Payoffs the reveal skipped past play when it ends.
   */
'use strict';
(function(){
const RM=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
const css=`
#acl{position:fixed;inset:0;z-index:9990;background:var(--bg,#09090a);color:var(--text,#f4f1ea);overflow:hidden;display:flex;justify-content:center;cursor:pointer;animation:aclIn .25s ease-out both}
#acl.out{animation:aclOut .3s ease-in both}
#acl [hidden]{display:none!important}
#acl .aclw{position:relative;width:100%;max-width:440px;height:100%;display:flex;flex-direction:column;padding:max(18px,env(safe-area-inset-top)) 20px max(18px,env(safe-area-inset-bottom));box-sizing:border-box;overflow-y:auto}
#acl .bm{position:absolute;bottom:-20%;width:42%;height:140%;background:linear-gradient(0deg,rgba(255,230,160,0),rgba(255,230,160,.16) 60%,transparent);transform-origin:50% 100%;pointer-events:none;-webkit-mask-image:linear-gradient(90deg,transparent,#000 40%,#000 60%,transparent);mask-image:linear-gradient(90deg,transparent,#000 40%,#000 60%,transparent);transition:opacity 1.2s}
#acl .bm.a{left:-4%;animation:aclBeamA 3.2s ease-in-out infinite}#acl .bm.b{right:-4%;animation:aclBeamB 3.2s ease-in-out infinite}#acl.calm .bm{opacity:.25}
#acl .fl{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 14%,rgba(255,236,170,.75),transparent 55%);opacity:0}
#acl .fl.go{animation:aclFlash .9s ease-out both}
#acl .sp{position:absolute;bottom:0;width:6px;height:6px;border-radius:50%;background:#ffd36b;box-shadow:0 0 8px #ffb02e;opacity:0;pointer-events:none;animation:aclSpark 1.6s ease-out both}
#acl .aclk{font:700 11px/1 'BC',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mut,#a3a09a);position:relative}
#acl .aclh{font:900 italic clamp(40px,12vw,54px)/.95 'BC',Impact,sans-serif;text-transform:uppercase;color:#fff;margin-top:6px;transform-origin:left center;position:relative;animation:aclSlam .45s cubic-bezier(.2,.9,.3,1.2) both}
#acl .acln{font:800 italic 22px/1.1 'BC',sans-serif;color:var(--gold,#f2c14e);margin-top:4px;position:relative}
#acl .aclbar{width:220px;max-width:60%;height:5px;background:var(--gold,#f2c14e);margin-top:12px;transform-origin:left;animation:aclBar .4s .1s ease-out both}
#acl .aclc{position:relative;align-self:center;margin-top:18px}
#acl .aclc .tkc{--w:190px;cursor:default;animation:aclDeal .4s cubic-bezier(.2,.9,.3,1.2) both}
#acl .aclc .tkc .tkst{display:flex}
#acl .aclc.shake .tkc{animation:aclShake .5s ease-in-out}
#acl .aclc.glow .tcf{box-shadow:inset 0 0 0 1px #3a3b42,0 0 26px rgba(242,193,78,.5),0 6px 14px rgba(0,0,0,.55)}
#acl .aclc .shine{position:absolute;top:-20px;bottom:-20px;left:0;width:70px;z-index:5;pointer-events:none;background:linear-gradient(90deg,transparent,rgba(255,241,194,.55),transparent);animation:aclShine .7s .1s ease-in-out both}
#acl .aclc .tcpr.drop{animation:aclWig .85s cubic-bezier(.3,.7,.4,1) both;will-change:transform}
#acl .aclc .tcpr.off{animation:aclOff .6s ease-in both;will-change:transform,opacity}
@keyframes aclWig{0%{transform:translateY(-140%) rotate(-14deg)}55%{transform:translateY(4%) rotate(calc(var(--r,0deg) + 4deg))}75%{transform:translateY(-3%) rotate(calc(var(--r,0deg) - 2deg))}100%{transform:rotate(var(--r,0deg))}}
@keyframes aclOff{0%{transform:rotate(var(--r,0deg))}25%{transform:translateY(8%) rotate(var(--r,0deg))}100%{transform:translateY(-170%) rotate(40deg);opacity:0}}
#acl .aclc .tkst b.up{color:var(--gold2,#f5cf68)}#acl .aclc .tkst b.pp{display:inline-block;animation:aclPop .5s ease-out}
#acl .stamp{position:absolute;left:-50px;right:-50px;top:40%;text-align:center;z-index:6;pointer-events:none;animation:aclStamp .5s cubic-bezier(.2,.9,.3,1.3) both}
#acl .stamp span{display:inline-block;background:var(--red,#c8302a);box-shadow:inset 0 0 0 2px var(--gold,#f2c14e),0 6px 14px rgba(0,0,0,.55);padding:7px 18px 5px;font:900 italic 40px/1 'BC',Impact,sans-serif;text-transform:uppercase;color:#fff}
#acl .aclp{background:var(--st1,#151518);padding:12px 14px;margin-top:8px;position:relative;animation:aclRise .3s ease-out both}
#acl .aclp:first-of-type{margin-top:18px}
#acl .aclst{display:flex;flex-direction:column;gap:10px}
#acl .aclr{display:grid;grid-template-columns:40px minmax(0,1fr) 84px;align-items:center;gap:10px}
#acl .aclr small{font:700 11px/1 'BC',sans-serif;letter-spacing:.1em;color:#a9a397}
#acl .aclr u{position:relative;display:block;height:5px;background:rgba(255,255,255,.14);text-decoration:none}
#acl .aclr u i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,var(--gold3,#a8842e),var(--gold,#f2c14e))}
#acl .aclr u s{position:absolute;top:0;bottom:0;background:var(--gold2,#f5cf68)}
#acl .aclr u em{position:absolute;top:-2px;width:2px;height:9px;margin-left:-1px;background:#7ee0a1;display:none}
#acl .aclr.on u em{display:block}
#acl .aclr .v{text-align:right;white-space:nowrap}
#acl .aclr .v b{font:800 italic 18px/1 'BC',sans-serif;color:#fff}#acl .aclr.on .v b{color:var(--gold2,#f5cf68)}
#acl .aclr .v span{font:800 italic 13px/1 'BC',sans-serif;color:var(--good,#5fcf8c);margin-left:4px}#acl .aclr .v span.bk{color:var(--gold,#f2c14e);margin-left:3px}
#acl .aclf{box-shadow:inset 0 4px 0 var(--gold,#f2c14e);display:flex;justify-content:space-between;align-items:flex-end;gap:10px;padding-top:14px}
#acl .aclf .t{font:700 11px/1 'BC',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--mut,#a3a09a)}
#acl .aclf .n{font:900 italic 38px/1 'BC',Impact,sans-serif;color:var(--gold,#f2c14e);margin-top:6px}
#acl .aclf .sp2{text-align:right;font-size:13px;line-height:1.55;color:var(--mut,#a3a09a)}#acl .aclf .sp2 b{color:var(--text,#f4f1ea);font-weight:700}
#acl.ace .aclst,#acl.ace .aclf{display:none}#acl.ace .aclc .tkc{--w:150px}
#acl .aclx{padding:9px 14px;font-size:14px}
@media(max-height:760px){#acl.ace .aclw{padding-top:max(10px,env(safe-area-inset-top))}#acl.ace .aclc{margin-top:10px}#acl.ace .aclc .tkc{--w:92px}#acl.ace .amst{margin:8px 0 0;zoom:.72}#acl.ace .aclx{padding:5px 12px;font-size:13px}}
#acl .aclgo{margin-top:auto;padding-top:14px;position:relative}
#acl .aclgo button{width:100%;min-height:50px;border:0;border-radius:0;background:var(--gold,#f2c14e);color:var(--ink,#09090a);font:900 italic 20px/1 'BC',Impact,sans-serif;text-transform:uppercase;cursor:pointer;animation:aclRise .3s ease-out both,aclPulse 1.6s 1s infinite}
#acl .aclskip{position:absolute;right:16px;bottom:max(14px,env(safe-area-inset-bottom));font:600 12px 'Barlow',sans-serif;color:#8d877a;letter-spacing:.08em;text-transform:uppercase;pointer-events:none}
@keyframes aclIn{from{opacity:0}to{opacity:1}}@keyframes aclOut{to{opacity:0}}
@keyframes aclBeamA{0%,100%{transform:rotate(-28deg)}50%{transform:rotate(14deg)}}@keyframes aclBeamB{0%,100%{transform:rotate(28deg)}50%{transform:rotate(-14deg)}}
@keyframes aclFlash{0%{opacity:0}18%{opacity:1}100%{opacity:0}}
@keyframes aclSpark{0%{transform:translate(0,0);opacity:0}10%{opacity:1}100%{transform:translate(var(--dx),var(--dy));opacity:0}}
@keyframes aclSlam{0%{transform:scale(1.8);opacity:0}70%{transform:scale(.97);opacity:1}100%{transform:none;opacity:1}}
@keyframes aclBar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes aclRise{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}
@keyframes aclDeal{from{transform:translateY(40px) rotate(-6deg);opacity:0}to{transform:none;opacity:1}}
@keyframes aclShake{0%,100%{transform:none}20%{transform:translate(-4px,1px) rotate(-.6deg)}40%{transform:translate(4px,-1px) rotate(.6deg)}60%{transform:translate(-3px,0)}80%{transform:translate(2px,0)}}
@keyframes aclShine{from{transform:translateX(-140%) skewX(-18deg)}to{transform:translateX(330%) skewX(-18deg)}}
@keyframes aclStamp{0%{transform:scale(2.6) rotate(-4deg);opacity:0}55%{transform:scale(.94) rotate(-4deg);opacity:1}100%{transform:rotate(-4deg);opacity:1}}
@keyframes aclPop{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}
@keyframes aclPulse{0%,100%{box-shadow:0 0 0 0 rgba(242,193,78,0)}50%{box-shadow:0 0 0 5px rgba(242,193,78,.3)}}
@media (prefers-reduced-motion:reduce){#acl *{animation:none!important}#acl .bm,#acl .sp,#acl .fl{display:none}}
`;
{const st=document.createElement('style');st.id='acl-css';st.textContent=css;document.head.appendChild(st)}

const sfx=(k,a,d)=>{try{if(window.SFX)SFX.play(k,a,d)}catch(e){}};
const fk=v=>{v=Math.max(0,Math.round(v||0));return typeof fmtFans==='function'?fmtFans(v):Math.round(v/1000)+'K'};
const esc2=t=>typeof esc==='function'?esc(t):String(t||'');

/* the payoff event for a segment's notes, if it's one of yours that hasn't been celebrated */
/* v753: in an online league every screen plays every GM's payoff, from the segment's copy (seg.cel, arcs.js); once per screen */
const LG_SHOWN=new Set();
function celOf(notes,seg){
 if(seg&&seg.cel&&SRV&&SRV.lg){const c=seg.cel,o=SRV.o||{};if(!S||!S.w||!S.w[c.a])return null;const k=[o.season,o.week,c.a,c.k,c.n].join('|');return LG_SHOWN.has(k)?null:{cel:c,lgk:k}}
 /* the Ace's crowning (ace.js) isn't an arc event: it rides on the match itself */
 if(seg&&seg.cel&&seg.cel.ace){const c=seg.cel,w=S&&S.w&&S.w[c.a],k=[S.season,c.a,(notes||[]).join('|')].join('|');return w&&w.own==='p'&&!LG_SHOWN.has(k)?{cel:c,lgk:k}:null}
 if(typeof window.arcEvOf!=='function')return null;for(const t of notes||[]){const e=arcEvOf(t);if(e&&e.pay&&e.cel&&!e.celShown){const w=S&&S.w&&S.w[e.cel.a];if(w&&w.own==='p')return e}}return null}
window.arcCelOf=celOf;

/* one stat row: label, bar (old value + gain), number with its gain */
const row=(k,l,v0)=>`<div class="aclr" data-k="${k}"><small>${l}</small><u><i style="width:${v0}%"></i><s style="left:${v0}%;width:0"></s><em style="left:${v0}%"></em></u><span class="v"><b>${v0}</b><span></span><span class="bk"></span></span></div>`;

/* an online league's reveal on Autoplay: the celebration plays by itself for a set time
   (a tap jumps to the end, Continue closes it early) */
const ARC_CEL_LG=9000,ARC_CEL_LG_END=7000;window.arcCelLgMs=ARC_CEL_LG;
function arcCelPlay(e,opt){opt=opt||{};return new Promise(res=>{const c=e&&e.cel;const W=c&&S.w[c.a];if(!c||!W){res();return}e.celShown=1;if(e.lgk)LG_SHOWN.add(e.lgk);
 /* someone else's arc (a league): their name on it */
 const who=W.own&&W.own!=='p'&&typeof nameOf==='function'?nameOf(W.own):'';
 const old=document.getElementById('acl');if(old)old.remove();
 /* the arc's props: what they wore going in (was), what comes off with the payoff (off), what goes on (on). An arc with no props of its own has no pr: they wear what they wear now (a payoff from before arc props: the New Haircut wig drops on) */
 const PR=c.pr||{was:null,off:[],on:c.k==='haircut'?['wig']:[]};if(!PR.was)PR.was=typeof propsOf==='function'?propsOf(W).filter(p=>!PR.on.includes(p)):[];
 /* the new look's pictures decode now, well before they drop at 1.5s */
 PR.on.forEach(p=>{const P=window.PROPS&&PROPS[p];if(P&&P.f){const i=new Image();i.src=P.f;if(i.decode)i.decode().catch(()=>{})}});
 const wb=Object.assign({},W,{ring:c.r0,mic:c.m0,pop:c.p0});
 let card='';try{card=typeof tcCard==='function'?tcCard(wb,{noWear:true,nofg:true,props:PR.was}):''}catch(x){card=''}
 const el=document.createElement('div');el.id='acl';el.setAttribute('role','dialog');el.setAttribute('aria-label',`${c.ace?'A new Ace':'Arc complete'}: ${who?who+"'s ":''}${W.name}, ${c.n}`);
 el.innerHTML=`<i class="bm a"></i><i class="bm b"></i><i class="fl"></i><div class="sps"></div><div class="aclw"><div class="aclk">${c.ace?(c.torch?`${esc2(c.torch)} passes the torch`:who?`${esc2(who)} has an Ace`:'Your show has its Ace'):who?`${esc2(who)}'s arc payoff`:'Arc payoff'} · ${esc2(W.name)}</div><div class="aclh">${c.ace?'Crowned the Ace':'Arc complete'}</div><div class="aclnm" hidden><div class="acln">${c.ace?esc2(W.name):esc2(c.n)}</div><div class="aclbar"></div></div><div class="aclc" hidden>${card}</div>${c.ace&&typeof aceCrownHtml==='function'?`<div class="amst" hidden></div>`:''}<div class="aclp aclst" hidden>${row('r','RING',c.r0)}${row('m','MIC',c.m0)}${row('p','POP',c.p0)}</div><div class="aclp aclf" hidden><div><div class="t">Fans this arc brought in</div><div class="n">+0</div></div><div class="sp2">${c.fb>0?`<div>During the build <b class="fb">+0</b></div>`:''}<div>Payoff night <b class="fp">+0</b></div></div></div><div class="aclxs"></div><div class="aclgo" hidden><button type="button">Continue</button></div></div><span class="aclskip">Tap to skip</span>`;
 if(c.ace)el.classList.add('ace');document.body.appendChild(el);
 const q=s=>el.querySelector(s);const sps=q('.sps');const T=[];let RAF=[];let done=false,closed=false;
 const at=(ms,f)=>T.push(setTimeout(()=>{if(!closed)try{f()}catch(x){console.warn('arc cel',x)}},ms));
 const stripB=k=>{const sp=el.querySelectorAll('.aclc .tkst span');const i={r:0,m:1,p:2}[k];return sp[i]&&sp[i].querySelector('b')};
 /* a stat climbs from a to b, one point at a time (ease in and out), with a note per point */
 const climb=(k,from,to,ms,base,extra)=>new Promise(ok=>{const rw=q(`.aclr[data-k="${k}"]`);if(!rw){ok();return}if(to<from){rw.querySelector('b').textContent=to;const sb=stripB(k);if(sb)sb.textContent=to;ok();return}if(to===from){ok();return}rw.classList.add('on');const t0=performance.now();let last=from;const n=to-from;
  const sb=stripB(k);if(sb)sb.classList.add('up');
  const tick=now=>{if(closed)return ok();const f=Math.min(1,(now-t0)/ms),e=f<.5?2*f*f:1-Math.pow(-2*f+2,2)/2;const v=from+n*e;const iv=Math.floor(v+1e-6);
   rw.querySelector('s').style.width=(v-base)+'%';if(iv>last){last=iv;sfx('arctick',iv-from+(extra?3:0));rw.querySelector('b').textContent=iv;if(sb)sb.textContent=iv;
    const g=rw.querySelectorAll('.v span');if(extra)g[1].textContent='+'+(iv-from);else g[0].textContent='+'+(iv-base)}
   if(f<1)RAF.push(requestAnimationFrame(tick));else ok()};RAF.push(requestAnimationFrame(tick))});
 const count=(sel,to,ms)=>{const b=q(sel);if(!b)return;const t0=performance.now();const tick=now=>{if(closed)return;const f=Math.min(1,(now-t0)/ms),e=1-Math.pow(1-f,3);b.textContent='+'+fk(to*e);if(f<1)RAF.push(requestAnimationFrame(tick))};RAF.push(requestAnimationFrame(tick))};
 const pBase=c.p1-c.bp,STAMP='<div class="stamp"><span>Breakthrough!</span></div>';
 /* the arc's props: off with the old, on with the new look (props.js) */
 const dress=anim=>{const f=q('.aclc .tcf');if(!f||f.dataset.pr)return;f.dataset.pr=1;const P=window.PROPS||{};
  /* the arc's props fly off, then the new look drops on (a new prop takes the slot of anything it covers) */
  const slots=new Set(PR.on.map(p=>P[p]&&P[p].s));
  f.querySelectorAll('.tcpr').forEach(x=>{const p=x.dataset.p;if(!PR.off.includes(p)&&!(P[p]&&slots.has(P[p].s)))return;if(!anim){x.remove();return}x.classList.add('off');setTimeout(()=>x.remove(),650)});
  const put=()=>{if(closed&&anim)return;const h=PR.on.map(p=>typeof propHtml==='function'?propHtml(p,anim?'drop':'','',W):'').join('');const nb=f.querySelector('.tcb');if(nb)nb.insertAdjacentHTML('beforebegin',h);else f.insertAdjacentHTML('beforeend',h)};
  if(!anim){put();return}if(!PR.on.length)return;setTimeout(()=>{put();const cw=q('.aclc');setTimeout(()=>{if(!closed){cw.classList.remove('shake');void cw.offsetWidth;cw.classList.add('shake');sfx('pop')}},700)},PR.off.length?450:0)};
 /* the Ace (acefx.js): the last pieces land on the spade, then it fuses */
 const spade=()=>{const m=q('.amst');if(m&&m.hidden){m.hidden=false;m.innerHTML=aceCrownHtml(c)}return m},fuse=()=>{const m=spade(),l=m?m.querySelectorAll('.amk'):[];if(l.length)l[l.length-1].classList.add('done')};
 /* the end state, for a tap or reduced motion */
 const finish=()=>{if(done)return;done=true;closed=true;T.forEach(clearTimeout);RAF.forEach(cancelAnimationFrame);closed=false;
  el.classList.add('calm');['.aclnm','.aclc','.aclst','.aclf','.aclgo'].forEach(s=>{const n=q(s);if(n)n.hidden=false});
  [['r',c.r0,c.r1,0],['m',c.m0,c.m1,0],['p',c.p0,c.p1,c.bp]].forEach(([k,a,b,bk])=>{const rw=q(`.aclr[data-k="${k}"]`);if(!rw)return;const sb=stripB(k);if(sb)sb.textContent=b;
   if(b>a){rw.classList.add('on');if(sb)sb.classList.add('up');rw.querySelector('s').style.width=(b-a)+'%';const g=rw.querySelectorAll('.v span');g[0].textContent='+'+(b-a-bk);if(bk)g[1].textContent='+'+bk}rw.querySelector('b').textContent=b});
  if(c.brk&&!q('.stamp'))q('.aclc').insertAdjacentHTML('beforeend',STAMP);
  if(c.ace)fuse();dress(false);q('.aclf .n').textContent='+'+fk(c.fb+c.fp);if(q('.fb'))q('.fb').textContent='+'+fk(c.fb);q('.fp').textContent='+'+fk(c.fp);chips();const sk=q('.aclskip');if(sk)sk.remove()};
 const chips=()=>{const x=q('.aclxs');if(x.childNodes.length||!(c.chips||[]).length)return;x.innerHTML=c.chips.map(t=>`<div class="aclp aclx">${esc2(t)}</div>`).join('')};
 const close=()=>{if(el.classList.contains('out'))return;closed=true;T.forEach(clearTimeout);RAF.forEach(cancelAnimationFrame);el.classList.add('out');setTimeout(()=>{el.remove();res()},300)};
 el.addEventListener('click',ev=>{ev.stopPropagation();if(ev.target.closest('.aclgo button')){close();return}if(!done)finish()});
 /* the league's timed version: lands on the end state, then closes itself (these timers outlive finish(), which clears T) */
 if(opt.auto){setTimeout(()=>{if(!closed&&!done)finish()},Math.min(ARC_CEL_LG_END,opt.auto-1000));setTimeout(close,opt.auto-300)}
 if(RM()){finish();return}
 /* the show */
 sfx('arcfan');q('.fl').classList.add('go');
 for(let i=0;i<26;i++){const s=document.createElement('i');s.className='sp';s.style.left=(5+Math.random()*90)+'%';s.style.setProperty('--dx',Math.round((Math.random()-.5)*120)+'px');s.style.setProperty('--dy',-Math.round(420+Math.random()*380)+'px');s.style.animationDelay=(Math.random()*.7).toFixed(2)+'s';sps.appendChild(s)}
 at(550,()=>{q('.aclnm').hidden=false});
 at(1050,()=>{q('.aclc').hidden=false});
 at(1500,()=>dress(true));
 at(1500,()=>{el.classList.add('calm')});
 at(1700,()=>{q('.aclst').hidden=false});
 at(c.k==='haircut'?2800:2200,async()=>{
  await climb('r',c.r0,c.r1,400+260*(c.r1-c.r0),c.r0);
  await climb('m',c.m0,c.m1,400+260*(c.m1-c.m0),c.m0);
  await climb('p',c.p0,pBase,400+260*(pBase-c.p0),c.p0);if(closed||done)return;
  let wait=500;
  if(c.ace){spade();await new Promise(r=>at(aceCrownMs(c),r));if(closed||done)return;fuse();sfx('arcbreak');const cw=q('.aclc');cw.classList.add('shake','glow');q('.fl').classList.remove('go');void q('.fl').offsetWidth;q('.fl').classList.add('go');try{if(window.fxFireworks)fxFireworks(6)}catch(x){}wait=700}
  if(c.brk){const cw=q('.aclc');sfx('arcbreak');q('.fl').classList.remove('go');void q('.fl').offsetWidth;q('.fl').classList.add('go');
   cw.insertAdjacentHTML('beforeend',STAMP+'<i class="shine"></i>');cw.classList.add('shake','glow');
   try{if(window.fxFireworks)fxFireworks(5)}catch(x){}
   await new Promise(r=>at(600,r));if(closed||done)return;
   if(c.bp>0){await climb('p',pBase,c.p1,2000,c.p0,true);const sb=stripB('p');if(sb){sb.classList.remove('pp');void sb.offsetWidth;sb.classList.add('pp')}}
   wait=900}
  at(wait,()=>{q('.aclf').hidden=false;if(q('.fb'))count('.fb',c.fb,1100);count('.fp',c.fp,1100);count('.aclf .n',c.fb+c.fp,1100)});
  at(wait+1400,chips);
  at(wait+2100,()=>{done=true;q('.aclgo').hidden=false;const sk=q('.aclskip');if(sk)sk.remove()})});
})}
window.arcCelPlay=arcCelPlay;

/* payoffs the reveal skipped past (Skip, or a tap that landed the segment) play once it ends */
hookStep('srFinal','arccel: payoffs not yet celebrated',{after(){try{const R=SRV;if(!R||!R.o)return;const left=[];(R.o.blocks||[]).forEach(b=>(b.segs||[]).forEach(s=>{const e=celOf(s.notes,s);if(e&&!left.includes(e))left.push(e)}));
 if(left.length)setTimeout(async()=>{for(const e of left)await arcCelPlay(e)},400)}catch(e){console.warn('arc cel',e)}}});
})();
