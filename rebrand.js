/* Tony Khan Simulator — rebrands (v341).
   Calling someone up from ROH, or signing a prospect to ROH or AEW, is a fresh start — so before it happens you get a chance
   to repackage them: a makeover (their pixel look, looks.js), a new ring name (yours, or one of a few ideas) and which side
   of the line they start on. Keeping
   everything as it is stays one tap.
   Wraps callUp(id), farmSign(reg,i,dest), tapeAct(i,'roh') and followAct(i,'roh'). The new look is put on the wrestler
   before the original runs (so the call-up entrance shows the new name) and taken back off if the original refuses
   (no money, roster full…), so nothing changes on a failed signing. The old name is kept as w.aka for the history.
   Loaded after fx.js, sfx.js and inbox.js so it wraps the finished versions. */
'use strict';
(function(){
const MONO=['Vortex','Havoc','Onyx','Ember','Riot','Solace','Nova','Brick','Zenith','Wraith','Saint','Rook','Blaze','Mercy','Titan','Venom','Halo','Static','Jinx','Echo','Ravage','Lynx','Ash','Fury','Ghost','Spark','Kaos','Sable','Dagger','Valor'];
const NICK=['"The Natural"','"Big Time"','"The Spark"','"Hollywood"','"Wildcat"','"The Sniper"','"Sweet"','"The Phenom"','"Lights Out"','"The Prodigy"'];
/* v350: every name in the game, not only signed wrestlers — both ROH rosters, the scouting boards, tapes and the watchlist */
function allNames(){const l=Object.values(S.w||{});try{Object.values(S.farm||{}).forEach(f=>l.push(...Object.values((f&&f.r)||{})))}catch(e){}
 try{const s=S.scout||{};Object.values(s).forEach(v=>{if(Array.isArray(v))l.push(...v)})}catch(e){}
 try{(S.tapes||[]).concat(S.follow||[]).forEach(x=>{if(x&&x.w)l.push(x.w)})}catch(e){}return l}
const used=(n,self)=>allNames().some(x=>x&&x!==self&&x.name&&x.name.toLowerCase()===n.toLowerCase());
function ideas(w){const out=[];const add=n=>{if(n&&n!==w.name&&!used(n)&&!out.includes(n))out.push(n)};
 const F=sexOf(w)==='M'?FIRST_M:FIRST_F;const last=w.name.split(' ').slice(-1)[0];
 for(let i=0;i<12&&out.length<1;i++)add(pick(MONO));
 for(let i=0;i<12&&out.length<2;i++)add(pick(F)+' '+pick(LAST));
 for(let i=0;i<12&&out.length<3;i++)add(pick(NICK)+' '+(w.name.split(' ').length>1?w.name.split(' ')[0]:last));
 return out}
let RB=null;   /* {w, go:fn, verb, n, al, ideas, look: the makeover (null: their own look), mk: the makeover being tried, tab} */
const clean=v=>String(v||'').replace(/[<>"`]/g,'').replace(/\s+/g,' ').trim().slice(0,28);
/* a makeover is a pixel look (looks.js), so it's there for anyone whose card shows one; a photo stays as it is */
const canMk=w=>typeof lookHas==='function'&&lookHas(w)&&!phKey(w)&&!repoPhoto(w);
/* the look they have on in this sheet: the makeover, or their own (whichever side is picked: a turn doesn't change it) */
const wears=r=>r.look||lookNow(r.w);
function goTxt(r){const nm=clean(r.n)||r.w.name;const as=nm!==r.w.name||r.al!==r.w.al;return r.verb+(as?` as ${nm}${r.al!==r.w.al?` (${r.al==='f'?'face':'heel'})`:''}`:'')+(r.look&&!as?' with a new look':'')}
function sheet(keep){const r=RB;if(!r)return;if(r.mk)return makeover(keep);const w=r.w;const nm=clean(r.n)||w.name;
 openModal(`<div class="h mhd mt">${r.i} ${esc(r.head)}</div><div class="rbc">${card(r,nm)}</div>
 ${canMk(w)?`<button type="button" class="btn sec" onclick="rbMake()">🎨 ${r.look?'Change the makeover':'Give them a makeover'}</button>${r.look?'<button type="button" class="btn ghost" onclick="rbOld()">Back to their own look</button>':''}`:''}
 <p class="muted tiny" style="margin:6px 0 10px">Change ${canMk(w)?'the look, the name':'the name'} or the character, or keep them as they are.</p>
 <label>Ring name</label><input id="rbName" maxlength="28" value="${esc(nm)}" oninput="rbType(this.value)">
 <div class="chips rbn" style="margin-top:6px;flex-wrap:wrap"><button type="button" class="chip ${nm===w.name?'on':''}" onclick="rbPick(-1)">${esc(w.name)}</button>${r.ideas.map((n,i)=>`<button type="button" class="chip ${nm===n?'on':''}" onclick="rbPick(${i})">${esc(n)}</button>`).join('')}<button type="button" class="chip" onclick="rbMore()">↻ More</button></div>
 <label style="margin-top:12px;display:block">Character</label><div class="chips"><button type="button" class="chip ${r.al==='f'?'on':''}" onclick="rbAl('f')">Face</button><button type="button" class="chip ${r.al==='h'?'on':''}" onclick="rbAl('h')">Heel</button></div>
 <button class="btn" id="rbGo" style="margin-top:14px" onclick="rbGo()">${esc(goTxt(r))}</button>
 <button class="btn ghost" onclick="rbCancel()">Not now</button>`,keep)}
/* the makeover: the look editor, starting from what they have on */
function makeover(keep){const r=RB,w=Object.assign({},r.w,{al:r.al});
 openModal(`<div class="lkhd">${lookCard(w,r.mk,clean(r.n)||w.name)}<div class="lkside"><div class="h mhd">Makeover</div><button type="button" class="btn sec" onclick="rbDice()">🎲 Surprise me</button></div></div>
 ${lookTabs(r.tab,'rbTab')}${lookBody(w,r.mk,r.tab,'rbLook')}
 <button class="btn mt" onclick="rbKeep()">Use this look</button><button class="btn ghost" onclick="rbBack()">Cancel</button>`,keep)}
const typed=()=>{RB.n=clean((document.getElementById('rbName')||{}).value)||RB.n};
window.rbMake=function(){if(!RB)return;typed();RB.mk=Object.assign({},wears(RB));RB.tab='hair';sheet()};
window.rbLook=(k,v)=>{if(RB&&RB.mk){lookPut(RB.mk,k,v,RB.w);sheet(1)}};window.rbTab=t=>{if(RB){RB.tab=t;sheet(1)}};
window.rbDice=()=>{if(RB&&RB.mk){const k=lookRandom(Object.assign({},RB.w,{al:RB.al}));/* new hair and gear on the same person */['b','s','j','e','es','eb','ns','dt','z'].forEach(x=>k[x]=RB.mk[x]);RB.mk=k;sheet(1)}};
window.rbKeep=()=>{if(RB&&RB.mk){RB.look=lookClean(RB.mk,RB.w);RB.mk=null;sheet()}};
window.rbBack=()=>{if(RB){RB.mk=null;sheet()}};window.rbOld=()=>{if(RB){typed();RB.look=null;sheet(1)}};
/* their wrestler card, wearing the new look as you pick it */
function card(r,nm){const w=r.w,al=r.al;if(typeof tcCard!=='function')return face(w);let h='';try{h=tcCard(Object.assign({},w,{name:nm,al},canMk(w)?{look:{[al]:wears(r)}}:{}),{cls:'tcsm',noWear:true})}catch(e){return face(w)}return h}
function ask(w,o){if(typeof mpLocked==='function'&&mpLocked())return false;RB=Object.assign({w,n:w.name,al:w.al,ideas:ideas(w)},o);sheet();return true}
window.rbType=function(v){if(!RB)return;RB.n=v;const b=document.getElementById('rbGo');const w=RB.w;const nm=clean(v)||w.name;
 if(b)b.textContent=goTxt(RB);
 const cn=document.querySelector('#modal .rbc .tcn');if(cn)cn.textContent=nm;
 document.querySelectorAll('#modal .rbn .chip').forEach(c=>{if(!/More$/.test(c.textContent))c.classList.toggle('on',c.textContent===nm)})};
window.rbPick=function(i){if(!RB)return;RB.n=i<0?RB.w.name:RB.ideas[i];sheet()};
window.rbMore=function(){if(!RB)return;RB.n=clean((document.getElementById('rbName')||{}).value)||RB.n;RB.ideas=ideas(RB.w);sheet()};
window.rbAl=function(a){if(!RB)return;RB.n=clean((document.getElementById('rbName')||{}).value)||RB.n;RB.al=a;sheet()};
window.rbCancel=function(){RB=null;closeModal()};
window.rbGo=function(){const r=RB;if(!r)return;RB=null;const w=r.w;let nm=clean((document.getElementById('rbName')||{}).value)||w.name;
 if(nm!==w.name&&used(nm,w)){RB=r;r.n=nm;return toast(`There's already a ${nm} in the game.`)}
 const old={name:w.name,al:w.al,aka:w.aka,look:w.look,lk:w.lk,lkA:w.lkA};const ren=nm!==w.name,turn=r.al!==w.al;
 /* a new name keeps the person: the look drawn from the old name is saved with them. A makeover is worn on both sides until a turn gets its own */
 if(r.look)w.look={[r.al]:r.look};else if(ren&&!w.look){const l=lookBoth(w);if(l)w.look=l}
 if(ren){w.aka=w.aka||old.name;w.name=nm}if(turn)alTurn(w,r.al);if(r.look)delete w.lk;delete w.lkA;/* the makeover was on offer right here */
 /* the sheet goes first, so the original's own toasts and entrance land on a clear screen (and the office line moves on) */
 closeModal();let ok=false;try{r.go();ok=r.ok()}catch(e){console.warn('rebrand',e)}
 if(!ok){w.name=old.name;w.al=old.al;['lk','lkA'].forEach(k=>{if(old[k]==null)delete w[k];else w[k]=old[k]});if(old.aka==null)delete w.aka;else w.aka=old.aka;if(old.look==null)delete w.look;else w.look=old.look;try{save();render()}catch(e){}return}
 if(ren||turn||r.look){news(`🎭 ${ren?`${old.name} is now ${nm}`:nm}${turn?`${ren?' — and they\'re':' is'} a ${r.al==='f'?'face':'heel'} now`:''}${r.look?ren||turn?', with a whole new look':' has a whole new look':''}. ${r.where}`);save();try{render()}catch(e){}}};
/* skip the sheet when the original would refuse anyway, so its own message shows right away */
const farmFull=()=>{try{return Object.keys(((S.farm||{}).p||{}).r||{}).length>=(window.FARM&&FARM.FARM_MAX||8)}catch(e){return false}};
const W0=(n,fn)=>{const f=window[n];if(typeof f!=='function')return;window[n]=fn(f)};
W0('callUp',f0=>function(id){const fr=((S.farm||{}).p||{}).r||{};const w=fr[id];const a=arguments,t=this;
 if(!w||w.exc||(S.phase!=='season'&&S.phase!=='over')||ownList('p').length>=30)return f0.apply(t,a);
 if(!ask(w,{i:'📣',head:`Calling up ${w.name}`,verb:'📣 Call them up',where:'Fresh off the call-up from ROH.',go:()=>f0.apply(t,a),ok:()=>!!(S.w[id]&&S.w[id].own==='p')}))return f0.apply(t,a)});
const inFarm=w=>Object.values(((S.farm||{}).p||{}).r||{}).includes(w);
W0('farmSign',f0=>function(reg,i,dest){const a=arguments,t=this;const s=S.scout||{};const w=(reg==='indie'?s.l:s[reg]||[])[i];
 if(!w||S.money.p<0||dest==='roh'&&farmFull())return f0.apply(t,a);
 if(dest!=='roh'){if(ownList('p').length>=30||S.money.p<FARM.signCostF(w,'aew')||w.real&&FARM.taken(w.id))return f0.apply(t,a);
  if(!ask(w,{i:'✍️',head:`Signing ${w.name} to AEW`,verb:'✍️ Sign to AEW',where:'Straight to the AEW roster.',go:()=>f0.apply(t,a),ok:()=>w.own==='p'&&S.w[w.id]===w}))return f0.apply(t,a);return}
 if(!ask(w,{i:'🏟️',head:`Signing ${w.name} to ROH`,verb:'🏟️ Sign to ROH',where:'Starting fresh on ROH.',go:()=>f0.apply(t,a),ok:()=>inFarm(w)}))return f0.apply(t,a)});
W0('tapeAct',f0=>function(i,k){const a=arguments,t=this;if(k!=='roh')return f0.apply(t,a);const x=(S.tapes||[])[i];const w=x&&x.w;
 if(!w||farmFull())return f0.apply(t,a);
 if(!ask(w,{i:'🏟️',head:`Signing ${w.name} to ROH`,verb:'🏟️ Sign to ROH',where:'Starting fresh on ROH.',go:()=>{const j=(S.tapes||[]).indexOf(x);if(j>=0)f0.call(t,j,'roh')},ok:()=>inFarm(w)}))return f0.apply(t,a)});
W0('followAct',f0=>function(i,k){const a=arguments,t=this;if(k!=='roh')return f0.apply(t,a);const x=(S.follow||[])[i];const w=x&&x.w;
 if(!w||farmFull())return f0.apply(t,a);
 if(!ask(w,{i:'🏟️',head:`Signing ${w.name} to ROH`,verb:'🏟️ Sign to ROH',where:'Starting fresh on ROH.',go:()=>{const j=(S.follow||[]).indexOf(x);if(j>=0)f0.call(t,j,'roh')},ok:()=>inFarm(w)}))return f0.apply(t,a)});
window.rbAsk=(w,o)=>ask(w,o);
(function(){const c=document.createElement('style');c.textContent=`#modal .rbc{display:flex;justify-content:center;margin:4px 0 2px}#modal .rbc .tkc{pointer-events:none}`;document.head.appendChild(c)})();
})();
