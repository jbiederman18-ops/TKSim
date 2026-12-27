/* ===================== YOUR PICK UNLOCKED (v1114)
   When a slot for the GM's own ambition opens (traits.js: season two starts, or TR_AMB ambitions are fulfilled), it's revealed once over
   the whole screen: the lock breaks off, an arrow hits the target, and the button goes straight to choosing someone.
   - Plays by itself on Home or Book as soon as nothing else is up (the office line, a sheet, a tour, a live show), never on a GM who
     can't act. While something is up it looks again every WAIT ms.
   - S.apSeen: which slots have been revealed, 1 for season two's + 2 for the fulfilled one (private to each GM). A save without it only
     gets the reveal for a slot that has just opened (trPickOpen).
   - The way there: pickTrack() draws the checkmarks and the lock, and pickStep() is the banner at the top of Home that stamps the newest
     one (S.apF: how many it has shown). The one that opens the slot gets the reveal instead.
   The booking side (the row under Goals, tonight's to-do) stays until the slot is used. */
(function(){
const WAIT=1200;let T=0;
/* the slots to reveal now, as bits */
function due(){if(!S||S.phase!=='season'||S.camp&&S.camp.st==='on'||typeof trPickOpen!=='function'||typeof mpLockedQuiet==='function'&&mpLockedQuiet())return 0;
 return trPickOpen(S.apSeen)}
/* anything on screen or about to be: it waits its turn */
function taken(){const m=document.getElementById('modal');
 return titleUp()||typeof LIVE!=='undefined'&&!!LIVE||typeof TUT!=='undefined'&&!!TUT||typeof TUT_OFFER!=='undefined'&&!!TUT_OFFER||typeof XR_INTRO!=='undefined'&&!!XR_INTRO||
  typeof SRV!=='undefined'&&!!SRV||!m||!m.classList.contains('hidden')||!!document.querySelector('#ypr,#acr,#anx,#acl,#prpop,#tcdock.tcsheet')||
  typeof inboxList==='function'&&inboxList().length>0}
/* an ambition fulfilled since the banner last showed, with more to go */
function step(){if(!S||S.phase!=='season'||tab!=='home'||S.camp&&S.camp.st==='on'||typeof mpLockedQuiet==='function'&&mpLockedQuiet())return false;const p=trPk('p');return !!p.w&&p.f<TR_AMB&&p.f>(S.apF||0)}
const up=()=>(tab==='home'||tab==='book')&&due()?2:step()?1:0;
function look(){T=0;const u=up();if(!u)return;if(taken()||document.getElementById('yst')&&u===1){T=setTimeout(look,WAIT);return}if(u===2)pickReveal();else pickStep()}
hookStep('render','your pick: the slot opens',{after(){try{if(!T&&up())T=setTimeout(look,600)}catch(e){console.warn('your pick',e)}}});

const TICK='<svg viewBox="0 0 24 24"><path d="M4 13l5 5L20 6"/></svg>',PAD='<svg class="ytl" viewBox="0 0 24 24"><path class="s" d="M7 11V8a5 5 0 0 1 10 0v3"/><path class="b" d="M4 11h16v11H4z"/></svg>';
/* from: the first checkmark to stamp in now */
const marks=from=>{const f=trPk('p').f;return `<span class="ytm" aria-hidden="true">${Array.from({length:TR_AMB},(_,i)=>`<i class="${i<f?'on':''}${i<f&&i>=from?' new':''}">${i<f?TICK:''}</i>`).join('')}${PAD}</span>`};
/* bare: the checkmarks and the lock without the words */
window.pickTrack=bare=>`<div class="ytk${bare?' bare':''}">${marks(TR_AMB)}${bare?'':`<b>${trToGo()}<small>Every fulfilled ambition counts</small></b>`}</div>`;
function pickStep(){const p=trPk('p'),w=S.w[p.w],from=S.apF||0;S.apF=p.f;save();
 const el=document.createElement('button');el.type='button';el.id='yst';el.setAttribute('aria-label',`${w?w.name+' fulfilled an ambition':'Ambition fulfilled'}. ${trToGo()}. Open Ambitions`);
 el.innerHTML=`<span class="yts">${w?esc(w.name)+' fulfilled an ambition':'Ambition fulfilled'}</span><span class="ytr">${marks(from)}<b>${trToGo()}</b></span>`;
 document.body.appendChild(el);try{if(window.SFX)setTimeout(()=>SFX.stamp(),550)}catch(e){}
 let t=0;const off=()=>{clearTimeout(t);el.classList.add('out');setTimeout(()=>el.remove(),300)};t=setTimeout(off,6000);
 el.addEventListener('click',()=>{off();if(!taken())trFree()})}

const LOCK=`<svg class="ypl" viewBox="0 0 120 120" aria-hidden="true"><path class="yp-sh" d="M42 58V42a18 18 0 0 1 36 0v16" fill="none" stroke="#a3a09a" stroke-width="9"/><path d="M28 56h64v46H28z" fill="#a3a09a"/><path d="M56 70h8v18h-8z" fill="#151518"/></svg>`;
const AIM=`<svg class="ypt" viewBox="0 0 120 120" aria-hidden="true"><g class="yp-rg"><circle cx="54" cy="66" r="44" fill="#1b1406"/><circle cx="54" cy="66" r="34" fill="#f4f1ea"/><circle cx="54" cy="66" r="24" fill="#c8302a"/><circle cx="54" cy="66" r="13" fill="#f4f1ea"/><circle cx="54" cy="66" r="6" fill="#c8302a"/></g>
<g class="yp-ar"><path d="M54 66L98 22" stroke="#1b1406" stroke-width="6"/><path d="M90 30V14L104 0v16h16L106 30z" fill="#1b1406"/></g></svg>`;
function pickReveal(bits){const b=bits||due();if(!b||document.getElementById('ypr'))return;const amb=!!(b&2),two=trOwnCap()>1;S.apSeen=(S.apSeen||0)|b;if(!bits)save();
 const head=b===3?'Two picks':two?'Second pick':'Your pick',why=b===3?`Season two, and ${TR_AMB} ambitions fulfilled`:amb?`${TR_AMB} ambitions fulfilled`:'Season two';
 const el=document.createElement('div');el.id='ypr';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',`${head} unlocked`);
 el.innerHTML=`<i class="yp-fl"></i><div class="ypw"><div class="ypk">${why}</div>
 ${amb?`<div class="ypp" aria-hidden="true">${Array.from({length:TR_AMB},(_,i)=>`<i style="animation-delay:${.35+i*.22}s"><svg viewBox="0 0 24 24"><path d="M4 13l5 5L20 6"/></svg></i>`).join('')}</div>`:''}
 <div class="yps"><i class="yp-rw"></i><i class="yp-rw two"></i><div class="ypb"><i class="yp-gd"></i>${AIM}</div>${LOCK}</div>
 <div class="yph">${head} <br><em>unlocked</em></div>
 <p>Give anyone on your roster an ambition, and you choose the trait they go for.${b===3?' You can have two going at once.':two?' You can have two of your own going at once.':' Once they fulfill it, you pick again.'}</p>
 <div class="ypg"><button type="button" class="btn">Choose someone</button><button type="button" class="btn ghost">Later</button></div></div>`;
 document.body.appendChild(el);
 const sfx=k=>{try{if(window.SFX)SFX.play(k)}catch(e){}},t=[];let done=false;const finish=()=>{done=true;t.forEach(clearTimeout);el.classList.add('done')};
 if((()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}})())finish();
 else t.push(setTimeout(()=>{sfx('arcbreak');try{if(window.fxFireworks)fxFireworks(3)}catch(e){}},1950),setTimeout(finish,3300));
 const close=f=>{t.forEach(clearTimeout);window.removeEventListener('keydown',key,true);window.pickShut=null;el.remove();render();if(f)f()};
 /* the game's own keys stay off while it's up */
 const key=e=>{if(e.key==='Tab'){const l=[...el.querySelectorAll('button')],i=l.indexOf(document.activeElement);e.preventDefault();e.stopPropagation();l[(i+(e.shiftKey?l.length-1:1))%l.length].focus();return}
  e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}else if(!done&&(e.key==='Enter'||e.key===' ')){e.preventDefault();finish()}};window.addEventListener('keydown',key,true);
 el.addEventListener('click',e=>{if(!done)return finish();const x=e.target.closest('button');if(x)close(x.classList.contains('ghost')?null:()=>trFree())});
 window.pickShut=()=>close();el.querySelector('.btn').focus({preventScroll:true})}
window.pickReveal=pickReveal;

const s=document.createElement('style');s.textContent=`
#ypr{position:fixed;inset:0;z-index:9990;background:var(--bg,#09090a);color:var(--text,#f4f1ea);display:flex;overflow:hidden;animation:ypIn .3s ease-out both}
#ypr .ypw{position:relative;width:100%;max-width:440px;max-height:100%;margin:auto;padding:max(18px,env(safe-area-inset-top)) 20px max(18px,env(safe-area-inset-bottom));box-sizing:border-box;overflow:hidden auto;text-align:center}
#ypr .ypk{font:800 15px/1.1 'BC',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--gold2)}
#ypr .ypp{display:flex;justify-content:center;gap:8px;margin-top:14px}#ypr .ypp i{width:30px;height:30px;background:var(--gold);display:grid;place-items:center;animation:ypPop .3s cubic-bezier(.2,.9,.3,1.3) both}#ypr .ypp svg{width:20px;fill:none;stroke:#1b1406;stroke-width:4}
#ypr .yps{position:relative;width:168px;height:168px;margin:34px auto 30px;animation:ypShake .5s 1.1s linear}
#ypr .ypb{position:absolute;inset:0;border:3px solid #55555c;background:#151518;overflow:hidden;animation:ypEdge .01s 1.95s both}#ypr .yp-gd{position:absolute;inset:0;background:var(--gold);animation:ypGold .3s 1.6s ease-out both}
#ypr svg.ypl,#ypr svg.ypt{position:absolute;left:14px;top:14px;width:134px;height:134px}#ypr svg.ypl{left:17px;top:17px;overflow:visible;animation:ypFall .55s 1.55s cubic-bezier(.5,0,.9,.6) both}
#ypr .ypl .yp-sh{transform-origin:78px 58px;animation:ypOpen .16s 1.4s ease-out both}
#ypr .ypt{overflow:visible}#ypr .ypt .yp-rg{transform-origin:54px 66px;animation:ypRing .3s 1.65s cubic-bezier(.2,.9,.3,1.3) both,ypHit .35s 1.95s ease-out}
#ypr .ypt .yp-ar{animation:ypArrow .16s 1.8s ease-in both}
#ypr .yp-rw{position:absolute;inset:0;border:4px solid var(--gold2);opacity:0;animation:ypWave .7s 1.95s ease-out}#ypr .yp-rw.two{animation-delay:2.1s}
#ypr .yp-fl{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 38%,rgba(255,236,170,.65),transparent 55%);opacity:0;animation:ypFl .8s 1.95s ease-out}
#ypr .yph{font:900 italic clamp(50px,15vw,68px)/.9 'BC',Impact,sans-serif;text-transform:uppercase;color:#fff;animation:ypSlam .4s 2.15s cubic-bezier(.2,.9,.3,1.2) both}#ypr .yph em{color:var(--gold2)}
#ypr p{font-size:17px;line-height:1.4;margin:16px 0 0;animation:ypUp .35s 2.55s ease-out both}
#ypr .ypg{margin-top:20px;animation:ypUp .35s 2.85s ease-out both}
#ypr.done .ypw *,#ypr.done .yp-fl{animation:none}#ypr.done .ypb{border-color:var(--gold)}#ypr.done .ypl{display:none}
@keyframes ypIn{from{opacity:0}to{opacity:1}}@keyframes ypPop{from{transform:scale(0)}to{transform:none}}
@keyframes ypShake{0%,100%{transform:none}15%,55%{transform:translateX(-6px)}35%,75%{transform:translateX(6px)}}
@keyframes ypEdge{to{border-color:var(--gold)}}@keyframes ypGold{from{transform:scaleY(0)}to{transform:none}}
@keyframes ypOpen{to{transform:rotate(38deg)}}@keyframes ypFall{0%{transform:none;opacity:1}100%{transform:translate(-26px,190px) rotate(-38deg);opacity:0}}
@keyframes ypRing{from{transform:scale(0)}to{transform:none}}@keyframes ypHit{0%{transform:none}25%{transform:translate(-5px,5px) scale(.94)}60%{transform:translate(2px,-2px)}100%{transform:none}}
@keyframes ypArrow{from{transform:translate(130px,-130px)}to{transform:none}}@keyframes ypWave{0%{transform:none;opacity:1}100%{transform:scale(1.9);opacity:0}}
@keyframes ypFl{0%{opacity:0}18%{opacity:1}100%{opacity:0}}@keyframes ypSlam{0%{transform:scale(1.8);opacity:0}70%{transform:scale(.96);opacity:1}100%{transform:none}}@keyframes ypUp{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}
/* the checkmarks and the lock */
.ytm{display:inline-flex;align-items:center;gap:5px;flex:none}.ytm i{width:22px;height:22px;box-sizing:border-box;border:2px solid #55555c;display:grid;place-items:center}.ytm i.on{background:var(--gold);border-color:var(--gold)}
.ytm i svg{width:15px;height:15px;fill:none;stroke:#1b1406;stroke-width:4}.ytm .ytl{width:24px;height:24px;margin-left:3px}.ytl .s{fill:none;stroke:#a3a09a;stroke-width:3}.ytl .b{fill:#a3a09a}
.ytk small{display:block;font-size:13px;font-weight:400;color:var(--mut,#a3a09a);margin-top:2px}.ytk{display:flex;align-items:center;gap:12px;background:#1e1e22;padding:10px 12px;margin:10px 0;font-size:15px;line-height:1.25}.ytk.bare{background:none;padding:0;margin:8px 0 0}
#yst{position:fixed;z-index:9000;left:50%;top:calc(env(safe-area-inset-top) + 64px);width:min(420px,calc(100vw - 24px));margin-left:calc(min(420px,100vw - 24px)/-2);box-sizing:border-box;background:#151518;color:#f4f1ea;border:2px solid var(--gold);padding:12px 14px;text-align:left;cursor:pointer;animation:ytIn .35s cubic-bezier(.2,.9,.3,1.1) both}
#yst .yts{display:block;font:800 15px/1.15 'BC',sans-serif;letter-spacing:.04em;text-transform:uppercase;color:var(--gold2);margin-bottom:9px}#yst .ytr{display:flex;align-items:center;gap:12px;font:600 15px/1.25 'Barlow',sans-serif}
#yst i.new{animation:ytBox .01s .55s both}#yst i.new svg{animation:ytStamp .35s .5s cubic-bezier(.2,.9,.3,1.3) both}#yst .ytl{animation:ytRattle .5s .85s linear}#yst.out{animation:ytOut .28s ease-in both}
@keyframes ytIn{from{transform:translateY(-160px)}to{transform:none}}@keyframes ytOut{to{transform:translateY(-160px);opacity:0}}@keyframes ytBox{from{background:transparent;border-color:#55555c}}@keyframes ytStamp{from{transform:scale(3);opacity:0}to{transform:none;opacity:1}}
@keyframes ytRattle{0%,100%{transform:none}15%,55%{transform:rotate(-14deg)}35%,75%{transform:rotate(14deg)}}
@media (max-height:700px){#ypr .yps{margin:20px auto 18px}#ypr .yph{font-size:46px}#ypr p{font-size:16px;margin-top:10px}#ypr .ypg{margin-top:12px}}
@media (max-height:480px){#ypr .ypp{display:none}#ypr .yps{width:104px;height:104px;margin:12px auto}#ypr svg.ypl,#ypr svg.ypt{left:8px;top:8px;width:82px;height:82px}#ypr .yph{font-size:36px}#ypr .yph br{display:none}#ypr .ypg{display:flex;gap:8px}#ypr .ypg .btn{margin:0}}
@media (prefers-reduced-motion:reduce){#yst,#yst *,#ypr,#ypr *{animation:none!important}}`;document.head.appendChild(s)})();
