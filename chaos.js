'use strict';

/* Further chaos is part of the match booking. All cast entries are wrestler IDs. */
const CHAOS_LIMIT=2;
const CHAOS_HEAT={backup:4,fight:5,save:8,attack:9,pull:8};
const CHAOS_FIGHT_FAT=3;
const CHAOS_ARRIVALS=['attack','save','backup'];

function chaosAllowed(m){
 return !!m && validMatch(m) && m.type!=='open' && !(m.tour&&m.tour.k==='c2');
}
function chaosOutsider(m,id){
 const w=S.w[id], field=m.sides.flat();
 return w && !w.inj && !w.retd && w.own===S.w[field[0]]?.own && !field.includes(id) ? w : null;
}
/* Validate in show order. Later actions can only use people who actually made it to the ring. */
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
   if(!cast.has(t)||x===t)continue;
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
 const ending=booking.end;
 let end=null;
 if(run?.k!=='save'&&ending?.k==='pull')end=ending;
 if(run?.k!=='save'&&ending?.k==='save'){
  const {x,t,protect}=ending;
  if(chaosOutsider(m,x)&&!cast.has(x)&&aggressors.has(t)&&cast.has(protect)&&protect!==t){
   end=ending;
   cast.add(x);
  }
 }
 // An older booking could include a fight ending and a last shot. The fight ending takes precedence.
 const standing=ending?.k==='last'?ending.x:booking.last;
 const last=!end&&run?.k!=='save'&&cast.has(standing)?standing:null;
 const turn=!run?.turn&&booking.turn==='save'&&end?.k==='save'&&riTurnKind(S.w[end.x],S.w[end.t],'save')?'save':null;
 return {beats,end,last,turn,cast,aggressors,run};
}
function chaosBooked(plan){return !!(plan&&(plan.beats.length||plan.end||plan.last))}
function chaosPhysical(plan){return !!(plan&&(plan.beats.length||plan.end))}
function riEvent(m){return !!(riOn(m)||chaosPhysical(chaosPlan(m)))}

/* Use when a card edit changes the cast or finish. A missing wrestler can also be skipped at air time. */
function chaosClean(m){
 if(!m.chaos)return false;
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
  (old.end||null)!==(m.chaos?.end||null)||!!old.last||(old.turn||null)!==(plan?.turn||null);
}

/* v1150 could book a counter to interference. Keep the booked winner and a finish free of that interference. */
function retireChaosCounters(){
 for(const slots of Object.values(S?.card||{})){
  for(const slot of slots||[]){
   const m=slot?.d;
   if(slot?.k!=='match'||!m?.chaos?.counter)continue;
   if(m.ri?.k==='cost')delete m.ri;
   delete m.chaos.counter;
   delete m.ev;
   chaosClean(m);
  }
 }
}

/* A whole segment uses the crowd's run-in allowance once. Give each pair one heat gain at its strongest beat. */
function applyFurtherChaos(m,plan,notes){
 if(!m.chaos)return;
 const arriving=[...(m.chaos.beats||[]).filter(beat=>CHAOS_ARRIVALS.includes(beat.k)).map(beat=>beat.x),
  m.chaos.end?.k==='save'?m.chaos.end.x:null];
 for(const id of new Set(arriving.filter(Boolean))){
  const w=S.w[id];
  if(w?.inj&&!plan?.cast.has(id))notes.push(`🚫 ${w.name} couldn't make the run-in — injured.`);
 }
 if(!chaosBooked(plan))return;
 const {beats,end,last,turn,run,cast}=plan;
 const match=new Set(m.sides.flat()), worked=new Set(run?[run.X.id]:[]), gains=new Map();
 const name=id=>S.w[id].name;
 const pair=(x,t,g,why)=>{
  const tag=key(x,t);
  if(run&&tag===key(run.X.id,run.T.id))return;
  if(!gains.has(tag)||g>gains.get(tag).g)gains.set(tag,{x,t,g,why});
 };
 const work=id=>{
  if(worked.has(id)||match.has(id))return;
  worked.add(id);
  const w=S.w[id];w.fat=clamp(w.fat+RUNIN_FAT,0,100);w.last=S.week;
 };
 const opponents=new Map();
 if(run&&run.k!=='save')opponents.set(run.X.id,run.T.id);
 for(const {k,x,t,protect} of beats){
  if(CHAOS_ARRIVALS.includes(k))work(x);
  if(k==='backup'){
   notes.push(`🏃 ${name(x)} runs in to back up ${name(t)}.`);
   const side=m.sides.findIndex(team=>team.includes(t));
   const foe=opponents.get(t)||[...opponents].find(([,id])=>id===t)?.[0]||
    (side>=0?m.sides.find((team,i)=>i!==side&&team.length)?.[0]:null);
   if(foe){opponents.set(x,foe);pair(x,foe,CHAOS_HEAT.backup,'after sending backup')}
  }else if(k==='save'){
   notes.push(`🦸 ${name(x)} runs in to save ${name(protect)} and drives back ${name(t)}.`);
   opponents.set(x,t);pair(x,t,CHAOS_HEAT.save,'after a save');
  }else if(k==='attack'){
   S.w[t].fat=clamp(S.w[t].fat+RUNIN_ATTACK_FAT,0,100);
   notes.push(`👊 ${name(x)} runs in and lays out ${name(t)}.`);
   opponents.set(x,t);pair(x,t,CHAOS_HEAT.attack,'after a run-in attack');
  }else{
   S.w[x].fat=clamp(S.w[x].fat+CHAOS_FIGHT_FAT,0,100);
   notes.push(`💥 ${name(x)} fights back against ${name(t)}.`);
   opponents.set(x,t);pair(x,t,CHAOS_HEAT.fight,'after fighting back');
  }
 }
 if(end?.k==='save'){
  work(end.x);
  const rescuer=S.w[end.x], attacker=S.w[end.t];
  const turns=turn==='save'&&riTurnKind(rescuer,attacker,'save');
  if(turns)applyRiTurn({X:rescuer,T:attacker,k:'save'},[S.w[end.protect]].filter(w=>w.al==='f'),notes);
  notes.push(`🦸 ${name(end.x)} saves ${name(end.protect)} and runs off ${name(end.t)}.`);
  pair(end.x,end.t,CHAOS_HEAT.save*(turns?RUNIN_TURN_HEAT:1),'after a save');
 }
 if(end?.k==='pull'){
  notes.push(`💥 Pull-apart! Officials break up a brawl involving ${new Intl.ListFormat('en').format([...cast].map(name))}.`);
  // Keep a single heat award. Honor older picks that made it to the ring.
  let {x,t}=end;
  x??=end.sides?.[0]?.[0];
  t??=end.sides?.[1]?.[0];
  if(x===t||!cast.has(x)||!cast.has(t)){
   const rivals=[...gains.values()];
   if(run)rivals.push({x:run.X.id,t:run.T.id});
   for(const [i,side] of m.sides.entries()){
    const others=m.sides.slice(i+1).flat();
    for(const x of side)for(const t of others)rivals.push({x,t});
   }
   ({x,t}=rivals.sort((a,b)=>heatOf(b.x,b.t)-heatOf(a.x,a.t))[0]||{});
  }
  if(x&&t)pair(x,t,CHAOS_HEAT.pull,'after a pull-apart');
 }
 const ppv=curShow().ppv;let crowd='';
 for(const [tag,{x,t,g,why}] of gains){
  const heat=heatOf(x,t), repeat=riRecent(x,t);
  if(!crowd)crowd=seenRunInNote(m,ppv,heat);
  const gain=g*(repeat?.5:1)*seenHeat(m,'ri',ppv,heat);
  bumpHeat(x,t,gain,notes,why);
  notes.push(`🔥 ${name(x)} vs ${name(t)} · ${Math.round(heat)} → ${Math.round(heatOf(x,t))}${repeat?' · same pair as last week · half heat':''}`);
  if(!S.rin)S.rin={};
  S.rin[tag]=((S.rin[tag]||[]).concat([AW()])).slice(-4);
 }
 if(crowd&&!notes.some(note=>note.includes(crowd)))notes.push(crowd);
 if(last)notes.push(`📸 Last shot: ${name(last)} stands tall.`);
}

retireChaosCounters(); // The initial local save can be loaded before this script runs.
hookStep('dataUpdate','chaos',{after(ctx,result,st){if(st===S)retireChaosCounters()}});
hookStep('airPair','chaos',{before(){retireChaosCounters()}});
