'use strict';
/* ===================== THE OFFSEASON REDRAFT (v828) =====================
   Before every season after the first, each GM can swap part of their roster on the normal draft screen. Every pick
   is a swap: take someone from the pool (everyone unsigned, plus whoever has been sent back) and send one of your own
   back into it, or stop swapping. Nobody can take a wrestler off another GM's roster.
   - Order and swaps come from last season's fans gained: the GM who gained the most picks last and gets RD_SLOTS.lead
     swaps; everyone else gets RD_SLOTS.mid, or RD_SLOTS.far when they gained under RD_FAR of the leader's total.
   - Sending someone back is free (no contract payout). It goes through leave(), so "the ones that got away" remembers it
     as a fair parting.
   - Payroll can rise to the season-one draft cap (capFor × CAP_X), or stay where it is if it's already above that.
   - Champions, rookies, created wrestlers, anyone in one of your arcs and anyone taken in this redraft stay put.
   Everything goes through draftPick/draftChoice/finishDraft, so Auto-pick, Sim rest, the rival and league auto-draft and
   queues all work: a stop is the pseudo-pick RD_PASS. After the redraft the week-1 cards and mandates are dealt again
   from the final rosters. */
const RD_SLOTS={lead:3,mid:6,far:8},RD_ROOM=10,RD_FAR=.75,RD_GAIN=3,RD_PASS='__rdpass';
function rdOn(){return !!(S&&S.phase==='draft'&&S.draft&&S.draft.rd)}
/* the draft's own value of a wrestler (draftChoice's, without the noise) */
function rdVal(w){return w.pop*.5+w.ring*.35+w.mic*.15+room(w.ring)*UPS_K}
function rdPlan(){const bs=brands(),g={};bs.forEach(b=>g[b]=fanGain(b));const ord=bs.slice().sort((a,b)=>g[a]-g[b]);
 const lead=ord[ord.length-1],top=g[lead],n={};
 ord.forEach(b=>n[b]=b===lead?RD_SLOTS.lead:top>0&&g[b]<top*RD_FAR?RD_SLOTS.far:RD_SLOTS.mid);return {ord,n}}
function rdLeft(b){const r=S.draft&&S.draft.rd;if(!r||r.done[b])return 0;return Math.max(0,(r.n[b]||0)-(r.used[b]||0))}
function rdCanBack(w,b){const r=S.draft&&S.draft.rd;return !!(r&&w&&w.own===b&&!w.rookie&&!w.cw&&!isChamp(w.id)&&!(r.got[b]||[]).includes(w.id)&&!(b==='p'&&typeof arcIn==='function'&&arcIn(w.id)))}
function rdBacks(b){return ownList(b).filter(w=>rdCanBack(w,b))}
function rdFits(b,w,y){return payroll(b)-sal(y)+mkt(w)<=(S.draft.capB[b]||0)}
/* who goes back for w: the least valuable one that keeps payroll under the cap, from the same division when possible */
function rdBackFor(b,w){const l=rdBacks(b).filter(y=>rdFits(b,w,y));if(!l.length)return null;const same=l.filter(y=>y.g===w.g);
 return (same.length?same:l).sort((x,y)=>rdVal(x)-rdVal(y))[0]}
function rdChoice(b){if(rdLeft(b)<1)return {id:RD_PASS};let best=null,bv=RD_GAIN;const nz=aiq(b).noise*.3;
 Object.values(S.w).forEach(w=>{if(!inPool(w)||!capOk(w,b))return;const y=rdBackFor(b,w);if(!y)return;const v=rdVal(w)-rdVal(y)+R(0,nz);if(v>bv){bv=v;best=w}});
 return best||{id:RD_PASS}}
/* move the clock to the next GM who still has swaps; finish when nobody does */
function rdNext(d){const r=d.rd,act=b=>rdLeft(b)>0;if(!d.order.some(act)){finishDraft();return}
 let g=0;while(!act(d.order[d.pick])&&g++<64){d.pick++;if(d.pick>=d.order.length){d.pick=0;d.round++}}
 d.rounds=Math.max(d.rounds,d.round);d.at=Date.now()}
function rdStart(p){const bs=brands(),cap=Math.round(capFor(bs.length)*CAP_X),capB={},per=window.RD_ROOM!=null?window.RD_ROOM:RD_ROOM;bs.forEach(b=>capB[b]=Math.round(Math.max(payroll(b),cap)+p.n[b]*per));
 S.draft={rd:{n:p.n,used:{},done:{},got:{},sent:{},back:{}},round:1,pick:0,at:Date.now(),order:p.ord,rounds:Math.max(...p.ord.map(b=>p.n[b])),log:[],capB,pk:(S.draft&&S.draft.pk)||0,prev:S.draft||null};
 S.phase='draft';dv='pick';
 news(`🔄 The offseason redraft is on: ${p.ord.map(b=>`${nameOf(b)} ${p.n[b]} swaps`).join(', ')}. ${nameOf(p.ord[0])} picks first.`);
 save();tab='home';if(ON()){/* season 1's auto-draft and pick queues don't carry over: every GM decides their own swaps */S.online.auto={};S.online.dq={};if(onClock()!=='p')mpPass(`The offseason redraft is on — you're on the clock.`,onClock());else mpPush()}render()}
function rdFinish(){const d=S.draft,r=d.rd,n=[];
 brands().forEach(b=>{const got=(r.got[b]||[]).map(id=>S.w[id]).filter(w=>w&&w.own===b),sent=(r.sent[b]||[]).map(id=>S.w[id]).filter(Boolean);
  got.forEach(w=>{w.pop0=w.pop;w.mor=Math.max(w.mor||0,75);w.deb=AW()});
  news(got.length?`🔄 ${nameOf(b)} swapped ${sent.map(w=>w.name).join(', ')} for ${got.map(w=>w.name).join(', ')}.`:`🔄 ${nameOf(b)} kept its roster.`)});
 Object.values(S.w).forEach(w=>{if(!w.own)w.con=0});
 S.draft=d.prev||null;S.phase='season';S.fa={};marketTick(undefined,true);
 /* the week-1 mandates were dealt for the old rosters: deal them again for the new ones */
 if(S.week===1&&typeof mandNew==='function'){S.mand=S.mand||{};brands().forEach(b=>{try{mandNew(b,n)}catch(e){console.warn('redraft mandate',e)}})}
 freshCards();news('📋 The redraft is complete. Week 1 is here!');save()}

/* ---- the draft engine, in redraft mode ---- */
hookStep('nextSeason','redraft.js',{before(ctx){try{ctx.p=S&&S.phase==='over'&&!(typeof mpLocked==='function'&&mpLocked())?rdPlan():null}catch(e){console.warn('redraft plan',e)}},
 after(ctx){try{if(ctx.p&&!window.RD_OFF&&S.phase==='season'&&S.week===1)rdStart(ctx.p)}catch(e){console.warn('redraft',e)}}});
hookStep('picksLeft','redraft.js',{around(prev,...a){return S.draft&&S.draft.rd?rdLeft(a[0]):prev.apply(this,a)}});
hookStep('capReserve','redraft.js',{around(prev,...a){return S.draft&&S.draft.rd?0:prev.apply(this,a)}});
hookStep('capOk','redraft.js',{around(prev,...a){const [w,b]=a;if(!(S.draft&&S.draft.rd))return prev.apply(this,a);
 return rdBacks(b).some(y=>rdFits(b,w,y))}});
hookStep('draftOk','redraft.js',{around(prev,...a){return S.draft&&S.draft.rd?capOk(a[0],a[1]):prev.apply(this,a)}});
hookStep('draftChoice','redraft.js',{around(prev,...a){return S.draft&&S.draft.rd?rdChoice(a[0]):prev.apply(this,a)}});
hookStep('draftPick','redraft.js',{around(prev,...a){const [id,b]=a,d=S.draft;if(!d||!d.rd)return prev.apply(this,a);const r=d.rd;
 if(onClock()!==b)return;
 if(id!==RD_PASS&&rdLeft(b)>0){const w=S.w[id];if(!w||w.own||!inPool(w))return;
  let y=S.w[r.back[b]];if(!rdCanBack(y,b)||!rdFits(b,w,y))y=rdBackFor(b,w);delete r.back[b];
  if(!y)return;
  {r.used[b]=(r.used[b]||0)+1;(r.got[b]=r.got[b]||[]).push(id);(r.sent[b]=r.sent[b]||[]).push(y.id);
   leave(y,`🔄 ${nameOf(b)} sent ${y.name} back into the redraft pool.`,[]);
   prev.apply(this,a);if(d.log[0])d.log[0]+=` (for ${y.name})`;
   if(S.draft===d&&S.phase==='draft'){rdNext(d);save()}return}}
 r.done[b]=1;delete r.back[b];d.log.unshift(`R${d.round} · ${nameOf(b)}: done swapping`);
 d.pick++;if(d.pick>=d.order.length){d.pick=0;d.round++}rdNext(d);save()}});
hookStep('finishDraft','redraft.js',{around(prev,...a){return S.draft&&S.draft.rd?rdFinish():prev.apply(this,a)}});

/* ---- your turn: choose who goes back ---- */
hookStep('pDraft','redraft.js',{around(prev,...a){const [id]=a;if(!rdOn())return prev.apply(this,a);
 if(mpLocked()||onClock()!=='p')return;const r=S.draft.rd;
 if(id===RD_PASS){draftPick(RD_PASS,'p');closeModal();if(ON())mpDraftStep();render();return}
 const w=S.w[id];if(!w||w.own||!inPool(w))return prev.apply(this,a);
 const y=S.w[r.back.p];if(rdCanBack(y,'p')&&rdFits('p',w,y))return prev.apply(this,a);
 rdBackSheet(id)}});
function rdBackSheet(id){const w=S.w[id];const rec=rdBackFor('p',w);
 const l=rdBacks('p').sort((x,y)=>(y.g===w.g)-(x.g===w.g)||rdVal(x)-rdVal(y));
 openModal(`<div class="h">Who goes back?</div><p class="muted">${esc(w.name)} joins you at ${moSal(mkt(w))}. Pick who goes back into the pool. They leave for free.</p>
 ${l.map(y=>{const ok=rdFits('p',w,y);return `<button class="card otool" ${ok?`onclick="rdBack('${id}','${y.id}')"`:'disabled'} style="width:100%;text-align:left${ok?'':';opacity:.5'}"><span class="ott"><b>${esc(y.name)}${rec&&y.id===rec.id?' <span class="tg good">Suggested</span>':''}</b><span>${y.g==='M'?"Men's":"Women's"} · RNG ${Math.round(y.ring)} · MIC ${Math.round(y.mic)} · POP ${Math.round(y.pop)} · ${moSal(sal(y))}${ok?'':' · over your cap'}</span></span></button>`}).join('')||'<p class="muted">Nobody on your roster can go back (champions, rookies and wrestlers in your arcs stay).</p>'}
 <button class="btn sec" style="margin-top:8px" onclick="closeModal()">Cancel</button>`)}
function rdBack(id,yid){if(!rdOn())return;S.draft.rd.back.p=yid;closeModal();pDraft(id,1)}
function rdDone(){if(!rdOn()||onClock()!=='p')return;if(!confirm('Done swapping? You keep the rest of your roster.'))return;pDraft(RD_PASS)}

/* ---- the screen ---- */
hookStep('dPickLabel','redraft.js',{after(ctx,r,w,oc){if(rdOn()&&oc==='p'&&r==='Make the pick')return 'Swap them in'}});
function rdHead(){const d=S.draft,r=d.rd;
 const row=b=>`<span class="tg${b==='p'?' good':''}">${esc(nameOf(b))}: ${r.done[b]?'done':`${rdLeft(b)} of ${r.n[b]} swaps left`}</span>`;
 return `<div class="card"><div class="h small">🔄 Offseason redraft</div><div class="muted tiny" style="margin:4px 0 8px">Every pick is a swap: take someone from the pool and send one of yours back, for free. Whoever gained the fewest fans last season picks first and gets the most swaps. Payroll can rise to ${moSal(d.capB.p)}. Champions, rookies and wrestlers in your arcs stay.</div>
 <div class="tags" style="margin:0">${d.order.map(row).join('')}</div>
 ${rdLeft('p')>0?`<button class="btn sec" style="margin-top:8px" ${onClock()==='p'?'':'disabled'} onclick="rdDone()">Done swapping</button>`:''}</div>`}
hookStep('draftView','redraft.js',{after(ctx,h){try{if(S.draft&&S.draft.rd)return rdHead()+h}catch(e){console.warn('redraft view',e)}}});

/* ---- picking far below the best on the board (any draft): ask first ---- */
const DW_GAP=12,DW_KEY='tksim_dwarn';
function dwOff(){try{return localStorage.getItem(DW_KEY)==='off'}catch(e){return false}}
hookStep('pDraft','redraft.js warn',{around(prev,...a){const [id,force]=a;const d=S.draft,w=S.w[id];
 if(force||window.__dwSkip||!d||!w||w.own||dwOff()||onClock()!=='p'||(typeof mpLocked==='function'&&mpLocked())||!draftOk(w,'p'))return prev.apply(this,[id]);
 /* the same Best available the Tale of the tape shows */
 const best=Object.values(S.w).filter(x=>inPool(x)&&draftOk(x,'p')).sort((x,y)=>ovr(y)-ovr(x)||y.pop-x.pop)[0];
 if(!best||best.id===id||ovr(best)-ovr(w)<DW_GAP)return prev.apply(this,[id]);
 const save$=mkt(best)-mkt(w);
 openModal(`<div class="h">Sure about ${esc(w.name)}?</div><p>${esc(best.name)} is still on the board: RNG ${Math.round(best.ring)} · MIC ${Math.round(best.mic)} · POP ${Math.round(best.pop)}. ${esc(w.name)} is RNG ${Math.round(w.ring)} · MIC ${Math.round(w.mic)} · POP ${Math.round(w.pop)}${save$>0?`, and costs ${moSal(save$)} less`:''}.</p>
 <div class="row" style="gap:8px"><button class="btn" style="flex:1" onclick="closeModal();pDraft('${best.id}',1)">Take ${esc(best.name)}</button><button class="btn sec" style="flex:1" onclick="closeModal();pDraft('${id}',1)">Take ${esc(w.name)}</button></div>
 <button class="mini" style="margin-top:10px" onclick="dwStop('${id}')">Don't ask me again</button>`)}});
/* Auto-pick is the game's own choice: never ask about it */
if(typeof autoPick==='function'){const ap0=autoPick;autoPick=window.autoPick=function(){window.__dwSkip=1;try{return ap0.apply(this,arguments)}finally{window.__dwSkip=0}}}
function dwStop(id){try{lsPut(DW_KEY,'off')}catch(e){}closeModal();pDraft(id,1)}

Object.assign(window,{rdOn,rdVal,rdPlan,rdLeft,rdCanBack,rdBacks,rdBackFor,rdChoice,rdStart,rdFinish,rdBack,rdDone,rdBackSheet,rdHead,dwStop,RD_SLOTS,RD_PASS});
