/* ===================== YOUR PICK UNLOCKED (v1114)
   When a slot for the GM's own ambition opens (traits.js: season two starts, or TR_AMB ambitions are fulfilled), it's revealed once over
   the whole screen: the lock breaks off, an arrow hits the target, and the button goes straight to choosing someone.
   - Plays by itself on Home or Book as soon as nothing else is up (the office line, a sheet, a tour, a live show), never on a GM who
     can't act. While something is up it looks again every WAIT ms.
   - S.apSeen: which slots have been revealed, 1 for season two's + 2 for the fulfilled one (private to each GM). A save without it only
     gets the reveal for a slot that has just opened (trPickOpen).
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
function look(){T=0;if(tab!=='home'&&tab!=='book'||!due())return;if(taken()){T=setTimeout(look,WAIT);return}pickReveal()}
hookStep('render','your pick: the slot opens',{after(){try{if(!T&&(tab==='home'||tab==='book')&&due())T=setTimeout(look,600)}catch(e){console.warn('your pick',e)}}});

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
@media (max-height:700px){#ypr .yps{margin:20px auto 18px}#ypr .yph{font-size:46px}#ypr p{font-size:16px;margin-top:10px}#ypr .ypg{margin-top:12px}}
@media (max-height:480px){#ypr .ypp{display:none}#ypr .yps{width:104px;height:104px;margin:12px auto}#ypr svg.ypl,#ypr svg.ypt{left:8px;top:8px;width:82px;height:82px}#ypr .yph{font-size:36px}#ypr .yph br{display:none}#ypr .ypg{display:flex;gap:8px}#ypr .ypg .btn{margin:0}}
@media (prefers-reduced-motion:reduce){#ypr,#ypr *{animation:none!important}}`;document.head.appendChild(s)})();
