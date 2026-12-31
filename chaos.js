'use strict';

/* Further chaos is part of the match booking. All cast entries are wrestler IDs. */
const CHAOS_LIMIT=2;
const CHAOS_AGAIN=.5; /* a rivalry's second and later actions in one segment add this share of their heat */
const CHAOS_TALL_MOM=.5; /* momentum for whoever stands tall (a win is 1) */
const CHAOS_FIGHT_FAT=3;
const CHAOS_ARRIVALS=['attack','save','backup'];

function chaosAllowed(m){
 return !!m && validMatch(m) && m.type!=='open' && !(m.tour&&m.tour.k==='c2');
}
function chaosOutsider(m,id){
 const w=S.w[id], field=m.sides.flat();
 return w && !w.inj && !w.retd && w.own===S.w[field[0]]?.own && !field.includes(id) ? w : null;
}
/* Validate in show order. Later actions can only use people who actually made it to the ring, and an ending needs a run-in. */
function chaosPlan(m,run){
 if(!m?.chaos||!chaosAllowed(m))return null;
 if(run===undefined)run=riOn(m);
 const booking=m.chaos, field=m.sides.flat(), cast=new Set(field), aggressors=new Set();
 const beats=[];
 if(run){
  cast.add(run.X.id);
  if(run.k!=='save')aggressors.add(run.X.id);
 }
 if(run?.k!=='save'){
  for(const beat of (booking.beats||[]).slice(0,CHAOS_LIMIT)){
   const {k,x,t,protect}=beat;
   if(!cast.has(t)||x===t||(k==='backup'&&!aggressors.size))continue;
   if(CHAOS_ARRIVALS.includes(k)&&chaosOutsider(m,x)&&!cast.has(x)){
    if(k==='save'&&(!aggressors.has(t)||!cast.has(protect)||t===protect))continue;
    cast.add(x);
    if(k==='attack'||(k==='backup'&&aggressors.has(t)))aggressors.add(x);
   }else if(k==='fight'&&cast.has(x)&&aggressors.has(t)){
    aggressors.add(x);
   }else continue;
   beats.push(beat);
  }
 }
 const ending=booking.end, ran=!!run||beats.length>0;
 let end=null;
 if(ran&&run?.k!=='save'&&ending?.k==='pull')end=ending;
 if(run?.k!=='save'&&ending?.k==='save'){
  const {x,t,protect}=ending;
  if(chaosOutsider(m,x)&&!cast.has(x)&&aggressors.has(t)&&cast.has(protect)&&protect!==t){
   end=ending;
   cast.add(x);
  }
 }
 // An older booking could include a fight ending and a last shot. The fight ending takes precedence.
 const standing=ending?.k==='last'?ending.x:booking.last;
 const last=ran&&!end&&run?.k!=='save'&&cast.has(standing)?standing:null;
 const turn=!run?.turn&&booking.turn==='save'&&end?.k==='save'&&riTurnKind(S.w[end.x],S.w[end.t],'save')?'save':null;
 return {beats,end,last,turn,cast,aggressors,run};
}
function chaosBooked(plan){return !!(plan&&(plan.beats.length||plan.end||plan.last))}
function chaosPhysical(plan){return !!(plan&&(plan.beats.length||plan.end))}
function riEvent(m){return !!(riOn(m)||chaosPhysical(chaosPlan(m)))}

/* Use when a card edit changes the cast or finish. A missing wrestler can also be skipped at air time. */
function chaosClean(m){
 if(!m.chaos)return false;
 const promoted=chaosPromote(m);
 const old=m.chaos, plan=chaosPlan(m);
 if(!chaosBooked(plan))delete m.chaos;
 else{
  m.chaos={};
  if(plan.beats.length)m.chaos.beats=plan.beats;
  if(plan.end)m.chaos.end=plan.end;
  if(plan.last)m.chaos.end=old.end?.k==='last'?old.end:{k:'last',x:plan.last};
  if(plan.turn)m.chaos.turn=plan.turn;
 }
 return (old.beats?.length||0)!==(plan?.beats.length||0)||
  (old.end||null)!==(m.chaos?.end||null)||!!old.last||(old.turn||null)!==(plan?.turn||null)||promoted;
}
/* With no opening, the first attack becomes it. Only an attack on someone in the match can come first (chaosPlan). */
function chaosPromote(m){
 const plan=chaosPlan(m), first=plan&&!plan.run&&plan.beats[0];
 if(!first)return false;
 m.ri={k:'attack',x:first.x,t:first.t,turn:!!first.turn};
 m.chaos={...m.chaos,beats:plan.beats.slice(1)};
 return true;
}

/* v1150 could book a counter to interference. Keep the booked winner and a finish free of that interference. */
function retireChaosCounters(){
 for(const slots of Object.values(S?.card||{})){
  for(const slot of slots||[]){
   const m=slot?.d;
   if(slot?.k!=='match'||!m?.chaos)continue;
   if(!m.chaos.counter){chaosPromote(m);continue}
   if(m.ri?.k==='cost')delete m.ri;
   delete m.chaos.counter;
   delete m.ev;
   chaosClean(m);
  }
 }
}

function chaosBeatText({k,x,t,protect},name){
 const actor=name(x), target=name(t);
 if(k==='save')return `${actor} saves ${name(protect)} from ${target}`;
 if(k==='attack')return `${actor} attacks ${target}`;
 return `${actor} ${k==='backup'?'backs up':'fights back against'} ${target}`;
}
/* The heat every action builds, in show order. The booking sheet and the show both use this, so what the sheet says is what airs.
   src: 'open', a beat's index, or 'end'. aired: the opening has already been applied (applyRunIn). */
function chaosFx(m,plan,stars,aired){
 const {beats,end,run}=plan, heat=new Map(), hit=new Set(), turned=new Set(), opponents=new Map(), fx=[];
 const who=id=>turned.has(id)?{...S.w[id],al:S.w[id].al==='f'?'h':'f'}:S.w[id];
 const now=(x,t)=>heat.get(key(x,t))??heatOf(x,t);
 const land=(src,k,x,t,turn)=>{
  const X=who(x), T=who(t), tag=key(x,t), flips=turn?riTurnKind(X,T,k):null, h0=now(x,t);
  const g=riGain({X,T,k,turn:!!flips},stars,m)*(hit.has(tag)?CHAOS_AGAIN:1), h1=addHeat(h0,g);
  hit.add(tag);heat.set(tag,h1);opponents.set(x,t);
  if(flips)turned.add(x);
  fx.push({src,k,x,t,g,h0,h1,turn:flips,same:!flips&&X.al===T.al});
 };
 if(run){
  if(aired){hit.add(key(run.X.id,run.T.id));if(run.k!=='save')opponents.set(run.X.id,run.T.id)}
  else land('open',run.k,run.X.id,run.T.id,run.turn);
 }
 const fought=run?[[run.X.id,run.T.id]]:[];
 beats.forEach(({k,x,t,turn},i)=>{
  let foe=t;
  if(k==='backup'){
   const side=m.sides.findIndex(team=>team.includes(t));
   foe=opponents.get(t)||[...opponents].find(([,id])=>id===t)?.[0]||
    (side>=0?m.sides.find((team,j)=>j!==side&&team.length)?.[0]:null);
   if(!foe||foe===x)return;
  }
  land(i,k,x,foe,turn&&!run?.turn);
  fought.push([x,foe]);
 });
 if(end?.k==='save')land('end','save',end.x,end.t,plan.turn==='save');
 if(end?.k==='pull'){
  const [x,t]=fought.reduce((a,b)=>now(...b)>now(...a)?b:a);
  land('end','pull',x,t);
 }
 return fx;
}

/* A whole segment uses the crowd's run-in allowance once. The reveal gets one line for everything after the opening. */
function applyFurtherChaos(m,plan,notes,stars=2.5){
 if(!m.chaos)return;
 const name=id=>S.w[id].name, short=id=>lastOf(S.w[id].name);
 const arriving=[...(m.chaos.beats||[]).filter(beat=>CHAOS_ARRIVALS.includes(beat.k)).map(beat=>beat.x),
  m.chaos.end?.k==='save'?m.chaos.end.x:null];
 for(const id of new Set(arriving.filter(Boolean))){
  if(S.w[id]?.inj&&!plan?.cast.has(id))notes.push(`🚫 ${name(id)} couldn't make the run-in — injured.`);
 }
 if(!chaosBooked(plan))return;
 const {beats,end,last}=plan, fx=chaosFx(m,plan,stars,true), said=[];
 for(const f of fx)if(f.turn){
  const beat=f.src==='end'?end:beats[f.src];
  const saved=f.k==='save'?[S.w[beat.protect]].filter(w=>w.al==='f'):[];
  applyRiTurn({X:S.w[f.x],T:S.w[f.t],k:f.k},saved,notes);
 }
 for(const {k,x,t,protect} of beats){
  said.push(chaosBeatText({k,x,t,protect},short));
  if(CHAOS_ARRIVALS.includes(k))runInWork(S.w[x],S.w[t],k);
  else S.w[x].fat=clamp(S.w[x].fat+CHAOS_FIGHT_FAT,0,100);
 }
 if(end?.k==='save'){
  said.push(chaosBeatText(end,short));
  runInWork(S.w[end.x],S.w[end.t],'save');
 }
 if(end?.k==='pull')said.push('officials pull them apart');
 if(last){
  said.push(`${short(last)} stands tall and gains momentum`);
  momMove(S.w[last],CHAOS_TALL_MOM,'stood tall after a run-in');
 }
 const ppv=curShow().ppv, pairs=new Map();let crowd='';
 for(const {k,x,t,g} of fx){
  const tag=key(x,t), h0=heatOf(x,t);
  if(!crowd)crowd=seenRunInNote(m,ppv,h0);
  if(!pairs.has(tag))pairs.set(tag,{x,t,h0,repeat:riRecent(x,t)});
  bumpHeat(x,t,g,notes,{save:'after a save',pull:'after a pull-apart',fight:'after fighting back',backup:'after sending backup'}[k]||'after a run-in');
 }
 if(!S.rin)S.rin={};
 const gained=[...pairs].map(([tag,{x,t,h0,repeat}])=>{
  S.rin[tag]=[...new Set((S.rin[tag]||[]).concat([AW()]))].slice(-4);
  return `🔥 ${short(x)} vs ${short(t)} ${Math.round(h0)} → ${Math.round(heatOf(x,t))}${repeat?' (same pair as last week · half heat)':''}`;
 });
 if(crowd&&!notes.some(note=>note.includes(crowd)))gained.push(crowd);
 notes.push(`${beats.length?'🏃':end?.k==='pull'?'💥':end?'🦸':'📸'} ${[said.join(', ').replace(/^./,c=>c.toUpperCase()),...gained].join(' · ')}`);
}

retireChaosCounters(); // The initial local save can be loaded before this script runs.
hookStep('dataUpdate','chaos',{after(ctx,result,st){if(st===S)retireChaosCounters()}});
hookStep('airPair','chaos',{before(){retireChaosCounters()}});
