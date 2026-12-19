/* Tony Khan Simulator — season systems (v80).
   Tournaments (Continental Classic, Owen Hart Cups), the Casino Gauntlet, Forbidden Door dream matches,
   network mandates, card suggestions, season scoring and the offseason.
   Loaded before index.html's main script; everything here runs lazily, so it can use the main script's helpers. */
'use strict';

/* ===================== TOURNAMENTS ===================== */
const TOURS={
 /* the week of each final is the year's calendar (calTour, yearcal.js). v168: the Continental Classic ends at Full Gear (a save that was already in its closing weeks when the calendar changed finishes that year's on the old schedule) */
 c2:{n:'Continental Classic',i:'♾️',g:'M',title:'cont',get rr(){const f=this.final;return [f-3,f-2,f-1]},get final(){return ccLate()?40:calTour('c2')},
  get d(){return `${typeof S!=='undefined'&&S&&S.titles&&!S.titles.cont?'A round robin.':'Round robin for the Continental title.'} Four of your best men wrestle three weeks of block matches (3 points a win, Continental Crown rules: no run-ins), and the top two meet at ${PPVS[this.final]}.`}},
 /* v168: the Owen Hart Cups end at Double or Nothing */
 ohc:{n:'Owen Hart Cup',i:'🏆',g:'M',prize:'world',get semi(){return this.final-3},get final(){return calTour('ohc')},
  d:"Knockout bracket for four of your best men. The winner earns a world title shot at All In against your own show's champion."},
 ohcw:{n:"Women's Owen Hart Cup",i:'🏆',g:'F',prize:'wworld',get semi(){return this.final-2},get final(){return calTour('ohcw')},
  d:"Knockout bracket for four of your best women. The winner earns a women's world title shot at All In against your own show's champion."}};
/* v197: belts never leave their show, so a tournament's world-title prize is the winner's own show's best world title of the division */
function tourPz(b,k){const D=TOURS[k];if(!D||!D.prize)return null;const pz=S.titles[D.prize];if(pz&&(!pz.br||pz.br===b))return pz;
 return (typeof WORLD_T!=='undefined'&&WORLD_T[D.g]||[]).map(id=>S.titles[id]).filter(x=>x&&x.br===b).sort((x,y)=>y.prestige-x.prestige)[0]||null}
function ccLate(){return typeof S!=='undefined'&&!!S&&S.ccLate===S.season}
const RR4=[[[0,1],[2,3]],[[0,2],[1,3]],[[0,3],[1,2]]];
function tourState(b,k){S.tour=S.tour||{};const T=S.tour[b]||(S.tour[b]={});let t=T[k];if(!t||t.s!==S.season)t=T[k]={s:S.season,ent:null,res:[],win:null};return t}
/* entrants lock the first time the tournament needs them. A field the GM picked is used as chosen (anyone hurt or gone
   is replaced by the next best); otherwise the brand's four best healthy workers of that division are entered. */
const tourFirst=D=>D.rr?D.rr[0]:D.semi;
function tourEnt(b,k){const t=tourState(b,k);const D=TOURS[k];if(t.ent&&(t.lock||!t.pick))return t.ent;
 const pool=ownList(b).filter(w=>w.g===D.g&&!w.inj).sort((x,y)=>(y.pop+y.ring)-(x.pop+x.ring));
 if(t.pick&&t.ent){const out=[],gone=[];t.ent.forEach(id=>{const w=S.w[id];if(w&&w.own===b&&!w.inj&&w.g===D.g)out.push(id);else gone.push(id)});
  const pz=tourPz(b,k);const champ=pz&&pz.holders[0];pool.forEach(w=>{if(out.length<4&&!out.includes(w.id)&&w.id!==champ)out.push(w.id)});
  t.lock=1;if(out.length<4){t.ent=[];return t.ent}t.ent=out;
  if(gone.length&&(b==='p'||ON()))news(`${D.i} ${gone.map(id=>S.w[id]?S.w[id].name:'An entrant').join(' and ')} can't compete — ${out.slice(4-gone.length).map(id=>S.w[id].name).join(' and ')} take${gone.length>1?'':'s'} the spot in the ${D.n}.`);
  return t.ent}
 t.lock=1;const ent=[];
 const tt=D.title&&S.titles[D.title];const th=tt&&tt.holders[0]&&S.w[tt.holders[0]];if(th&&th.own===b&&!th.inj&&th.g===D.g)ent.push(th.id);
 const pz=tourPz(b,k);const champ=pz&&pz.holders[0];
 pool.forEach(w=>{if(ent.length<4&&!ent.includes(w.id)&&w.id!==champ)ent.push(w.id)});
 t.ent=ent.length===4?ent:[];if(t.ent.length&&(b==='p'||ON())){const n=`${D.i} The ${D.n} field is set: ${ent.map(id=>S.w[id].name).join(', ')}.`;news(n)}
 return t.ent}
const tourWon=(t,id)=>{const r=t.res.find(x=>x.id===id);return r?r.w:null};
function c2Table(t){const pts={};t.ent.forEach(id=>pts[id]=0);t.res.filter(r=>r.lab==='Block').forEach(r=>{if(r.w)pts[r.w]=(pts[r.w]||0)+3});
 return t.ent.slice().sort((a,b)=>pts[b]-pts[a]||((t.res.find(r=>r.lab==='Block'&&[r.a,r.b].includes(a)&&[r.a,r.b].includes(b))||{}).w===a?-1:1)||(S.w[b]?S.w[b].pop:0)-(S.w[a]?S.w[a].pop:0)).map(id=>({id,p:pts[id]}))}
/* v531: in a tournament's first week you name the field yourself — nothing is entered or booked for you until you do */
function tourPending(k){const D=TOURS[k];if(!D||!S||S.phase!=='season'||S.week!==tourFirst(D))return false;const t=tourState('p',k);
 if(t.pick||t.lock||t.res.length)return false;const pz=tourPz('p',k);const champ=pz&&pz.holders[0];
 return ownList('p').filter(w=>w.g===D.g&&!w.inj&&w.id!==champ).length>=4}
const tourPendingList=()=>Object.keys(TOURS).filter(tourPending);
/* nobody there to ask (a show aired without the Book screen, as in the balance sweep): enter the four best and book them */
function tourAutoPending(){tourPendingList().forEach(k=>{tourEnt('p',k);if(S.card&&S.card.p)tourReslot(k)})}
/* the tournament matches a brand owes this week: [{id,lab,a,b}] */
function tourPairs(b){const out=[];const wk=S.week;
 for(const k in TOURS){const D=TOURS[k];const due=(D.rr&&(D.rr.includes(wk)||D.final===wk))||(D.semi===wk||D.final===wk);if(!due)continue;
  if(b==='p'&&tourPending(k))continue;
  const ent=tourEnt(b,k);if(ent.length!==4)continue;const t=tourState(b,k);const id=(lab,n)=>`${k}:${S.season}:${lab}:${n}`;
  if(D.rr&&D.rr.includes(wk)){RR4[D.rr.indexOf(wk)].forEach(([i,j],n)=>out.push({k,id:id('Block',wk*10+n),lab:'Block',a:ent[i],b:ent[j]}))}
  else if(D.rr&&wk===D.final){const tb=c2Table(t);out.push({k,id:id('Final',0),lab:'Final',a:tb[0].id,b:tb[1].id})}
  else if(wk===D.semi){out.push({k,id:id('Semi',0),lab:'Semi-final',a:ent[0],b:ent[3]},{k,id:id('Semi',1),lab:'Semi-final',a:ent[1],b:ent[2]})}
  else if(wk===D.final&&!D.rr){const s0=tourWon(t,id('Semi',0)),s1=tourWon(t,id('Semi',1));if(s0&&s1)out.push({k,id:id('Final',0),lab:'Final',a:s0,b:s1})}}
 return out.filter(x=>!tourState(b,x.k).res.some(r=>r.id===x.id))}
/* record a result (from the ring, a forfeit or a no-contest) and move the tournament along */
function tourRecord(b,x,w,notes,how){const t=tourState(b,x.k);if(t.res.some(r=>r.id===x.id))return;const D=TOURS[x.k];
 t.res.push({id:x.id,lab:x.lab==='Semi-final'?'Semi':x.lab,a:x.a,b:x.b,w});const W=S.w[w],L=S.w[w===x.a?x.b:x.a];const mine=b==='p'||ON();
 if(how&&W&&mine){const n=`${D.i} ${D.n}: ${W.name} advances — ${how}.`;notes.push(n);news(n)}
 if(x.lab==='Block'&&mine&&t.res.filter(r=>r.lab==='Block').length===6){const tb=c2Table(t);notes.push(`${D.i} ${D.n} final standings: ${tb.map(r=>`${S.w[r.id]?S.w[r.id].name:'?'} ${r.p}`).join(' · ')}. ${S.w[tb[0].id].name} and ${S.w[tb[1].id].name} meet at ${PPVS[D.final]}.`)}
 if(x.lab==='Semi-final'&&mine&&W)notes.push(`${D.i} ${W.name} is through to the ${D.n} final at ${PPVS[D.final]||'week '+D.final}.`);
 if(x.lab!=='Final'||!W)return;
 t.win=w;W.pop=clamp(W.pop+4,1,100);W.mor=clamp(W.mor+10,0,100);const n=`${D.i} ${W.name} wins the ${D.n}!`;news(n);notes.push(n);
 if(!D.prize)return;const pz=tourPz(b,x.k);const h=pz&&pz.holders[0]&&S.w[pz.holders[0]];
 if(!pz||!h||h.own!==b){W.pop=clamp(W.pop+2,1,100);if(mine&&pz&&!h)notes.push(`🎟️ The ${pz.n} title is vacant, so ${W.name} is first in line when it's crowned.`);return}
 if(h.id===w){notes.push(`👑 The champion proves the point — ${W.name} already holds the ${pz.n} title.`);return}
 if(b==='p'){addPromise({kind:'shot',a:w,b:h.id,week:ALLIN_WEEK,ppv:PPVS[ALLIN_WEEK],title:pz.id,why:`${D.n} winner`});notes.push(`🎟️ ${W.name} has earned a ${pz.n} title shot against ${h.name} at ${PPVS[ALLIN_WEEK]}.${ON()?'':" It'll be waiting on your card."}`)}else{t.shot=w;t.stitle=pz.id}}
function tourMatch(x){const m={type:'singles',stip:'std',sides:[[x.a],[x.b]],winner:0,title:'',tour:{k:x.k,id:x.id,lab:x.lab}};
 if(x.lab==='Final'&&TOURS[x.k].title&&eligibleTitles(m).includes(TOURS[x.k].title))m.title=TOURS[x.k].title;return m}
/* this week's tournament matches as booked matches; injured entrants forfeit before the show */
function tourDue(b,used,notes){const out=[];tourPairs(b).forEach(x=>{const A=S.w[x.a],B=S.w[x.b];
  if(!A||!B||A.own!==b||B.own!==b||A.inj||B.inj){const ok=[A,B].filter(w=>w&&w.own===b&&!w.inj);const w=ok.length?ok.sort((p,q)=>q.pop-p.pop)[0].id:(A?x.a:x.b);tourRecord(b,x,w,notes||[],'by forfeit');return}
  if(used&&(used.has(x.a)||used.has(x.b)))return;out.push(tourMatch(x))});return out}
function tourResult(b,m,notes){const x=Object.assign({},m.tour,{a:m.sides[0][0],b:m.sides[1][0]});if(!TOURS[x.k])return;
 const w=m.nc?[x.a,x.b].sort((p,q)=>S.w[q].pop-S.w[p].pop)[0]:m.sides[m.winner][0];tourRecord(b,x,w,notes,m.nc?'the officials send them through after the no-contest':'')}
/* anything still owed after the show (a match that couldn't happen) is settled by forfeit */
function tourSweep(b,notes){tourPairs(b).forEach(x=>{const ok=[x.a,x.b].map(id=>S.w[id]).filter(w=>w&&w.own===b&&!w.inj);tourRecord(b,x,(ok.length?ok.sort((p,q)=>q.pop-p.pop)[0]:S.w[x.a]||S.w[x.b]).id,notes,'by forfeit')})}
/* the tournament box on Home: from three weeks out until the final, near the top. Before it starts it counts down and asks
   for your field; once it's running it shows the bracket (or the block table) with this week's matches */
const tourWkName=w=>PPVS[w]?`${PPVS[w]} (week ${w})`:`week ${w}`;
function tourPrizeTxt(b,k){const D=TOURS[k];if(D.prize){const pz=tourPz(b,k);const h=pz&&pz.holders[0]&&S.w[pz.holders[0]];return pz?`${pz.n} title shot at ${PPVS[ALLIN_WEEK]}${h?` vs ${h.name}`:''}`:'A world title shot'}
 const ct=D.title&&S.titles[D.title];return ct?`The ${ct.n} title${ct.holders[0]&&S.w[ct.holders[0]]?` (${S.w[ct.holders[0]].name} defends it in the final if entered)`:''}`:'Bragging rights and a big push'}
/* the matches a tournament holds in a given week, from a field in seed order */
function tourWeekPairs(k,w){const D=TOURS[k];if(D.rr){const n=D.rr.indexOf(w);return n>=0?RR4[n]:[]}return w===D.semi?[[0,3],[1,2]]:[]}
function tourMini(id,cls){const w=S.w[id];return w?`<span class="tbw ${cls||''}">${face(w)}<b class="${w.al==='f'?'face':'heel'}">${esc(w.name.split(' ').slice(-1)[0])}</b></span>`:`<span class="tbw tbd"><b>TBD</b></span>`}
/* the field editor, on Home and in the first-week sheet alike: the whole tournament laid out, every spot tappable.
   inSheet: a spot's chooser comes back to the sheet when it's done */
function tourEditBody(k,inSheet){const D=TOURS[k];const t=tourState('p',k);const pend=tourPending(k);const first=tourFirst(D);const f=tourField(k);
 const sp=j=>tourSpotBtn(k,j,f[j],false,`openTourSpot('${k}',${j},${inSheet?1:0})`);
 const note=pend?`<div class="tbcall now"><b>Starts tonight.</b> Lock in these four or tap anyone to swap them.</div>`:`<div class="tiny muted tbnote">${t.pick?'Your field. Tap anyone to swap them.':`Your four best, as it stands. Tap anyone to swap them; unchanged, this is the field at week ${first}.`}</div>`;
 if(D.rr)return `${note}<div class="tpblock">${[0,1,2,3].map(sp).join('')}</div><div class="tiny muted">Everyone meets everyone · 3 points a win</div>${tourRRWeeks(k,f)}${tourFinalBox(k,f)}`;
 const semi=(i,j)=>`<div class="tpsemi">${sp(i)}<div class="tpvs">vs</div>${sp(j)}${tpPips(tpRead(k,f[i],f[j],D.semi),false)}</div>`;
 return `${note}<div class="tbl">Semi-finals · week ${D.semi}${D.semi===S.week?' · tonight':''}</div><div class="tpbr">${semi(0,3)}${semi(1,2)}</div>${tourFinalBox(k,f)}`}
function tourCard(b){b=b||'p';const l=[];for(const k in TOURS){const D=TOURS[k];const first=tourFirst(D);if(S.week>D.final||S.week<first-3)continue;
  const t=tourState(b,k);const pend=b==='p'&&tourPending(k);const ent=pend?null:S.week>=first?tourEnt(b,k):t.ent;const can=b==='p'&&tourCanPick(k);
  const away=first-S.week;const tonight=(D.rr&&D.rr.includes(S.week))||S.week===D.semi||S.week===D.final;
  const tag=t.win?'Champion':pend?'Starts tonight':away>0?`In ${away} week${away>1?'s':''}`:S.week===D.final?'Final tonight':tonight?'Tonight':'Running';
  const sched=D.rr?`Round robin · weeks ${D.rr[0]}–${D.rr[2]} · top two meet at ${tourWkName(D.final)}`:`Knockout · semi-finals week ${D.semi} · final at ${tourWkName(D.final)}`;
  let body='';
  if(can)body=tourEditBody(k,0);
  else if(pend||!ent||!ent.length){body=`<div class="tbcall ${pend?'now':''}"><b>${pend?`Name your four ${D.g==='M'?'men':'women'} before the show.`:t.pick?'':`Pick four ${D.g==='M'?'men':'women'}.`}</b>${pend?'':` Unpicked, your four best are entered at week ${first}.`}</div>`}
  else if(D.rr){const tb=S.week>=first?c2Table(t):ent.map(id=>({id,p:0}));const wins=id=>t.res.filter(r=>r.lab==='Block'&&r.w===id).length,played=id=>t.res.filter(r=>r.lab==='Block'&&(r.a===id||r.b===id)).length;
   body=`<div class="tbtab">${tb.map((r,i)=>`<div class="tbrow ${i===1?'cut':''} ${t.win===r.id?'won':''}"><span class="tbn">${i+1}</span>${tourMini(r.id)}<span class="tbwl">${wins(r.id)}–${played(r.id)-wins(r.id)}</span><b class="tbp">${r.p}</b></div>`).join('')}</div><div class="tiny muted">Top two go to the final</div>`}
  else{const res=lab=>t.res.filter(r=>r.lab===lab);const s=res('Semi'),f=res('Final')[0];
   const mt=(a,bb,r)=>`<div class="tbm">${tourMini(a,r?(r.w===a?'win':'out'):'')}<i>vs</i>${tourMini(bb,r?(r.w===bb?'win':'out'):'')}</div>`;
   const semi=(i,j,n)=>{const r=s.find(x=>x.id.endsWith(':Semi:'+n));return mt(ent[i],ent[j],r)};
   const fa=s.find(x=>x.id.endsWith(':Semi:0')),fb=s.find(x=>x.id.endsWith(':Semi:1'));
   body=`<div class="tbbr"><div class="tbcol"><div class="tbl">Semi-finals · week ${D.semi}</div>${semi(0,3,0)}${semi(1,2,1)}</div><div class="tbcol fin"><div class="tbl">Final · ${esc(PPVS[D.final]||'week '+D.final)}</div>${mt(fa?fa.w:null,fb?fb.w:null,f)}</div></div>`}
  /* this week's matches, so it's clear what's already on tonight's card */
  const now=ent&&ent.length===4&&!pend?tourPairs(b).filter(x=>x.k===k):[];
  const tn=now.length?`<div class="tbnow"><span class="tbl">On tonight's card</span>${now.map(x=>`<div>${esc(S.w[x.a]?S.w[x.a].name:'?')} vs ${esc(S.w[x.b]?S.w[x.b].name:'?')}${x.lab==='Final'?' · Final':''}</div>`).join('')}</div>`:'';
  const pickBtn=pend?`<button class="btn" onclick="tourLockAuto('${k}')" ${tourField(k).every(Boolean)?'':'disabled'}>Lock in these four</button>`:'';
  l.push(`<div class="card tourbox ${pend?'urgent':''}"><div class="tbhd"><span class="tbic">${D.i}</span><div class="tbt"><div class="tbk">Tournament</div><div class="tbname">${esc(D.n)}</div></div><span class="tg ${pend?'bad':tonight?'warn':''}">${tag}</span></div>
   <div class="tiny muted">${esc(sched)}</div>${can?'':`<div class="tbprize">🏆 ${t.win?`<b>${esc(S.w[t.win]?S.w[t.win].name:'')}</b> wins it`:esc(tourPrizeTxt(b,k))}</div>`}${body}${tn}${pickBtn}</div>`)}
 return l.join('')}

/* ===================== CASINO GAUNTLET ===================== */
/* six enter one at a time; the winner earns a title shot at the next PPV */
function gauntletPrize(b,m,notes){if(m.nc)return;const W=S.w[m.sides[m.winner][0]];if(!W)return;const np=nextPPVAfter(S.week);const mine=b==='p'||ON();
 const ts=Object.values(S.titles).filter(t=>t.kind==='singles'&&t.g===W.g&&t.holders.length&&!t.holders.includes(W.id)&&S.w[t.holders[0]]&&S.w[t.holders[0]].own===b).sort((x,y)=>y.prestige-x.prestige);
 W.pop=clamp(W.pop+2,1,100);W.mor=clamp(W.mor+6,0,100);
 if(!np||!ts.length){if(mine)notes.push(`🎰 ${W.name} wins the Casino Gauntlet — bragging rights, and the crowd is buzzing.`);return}
 const t=ts[0],h=S.w[t.holders[0]];
 if(b==='p'){addPromise({kind:'shot',a:W.id,b:h.id,week:np.w,ppv:np.n,title:t.id,why:'Casino Gauntlet winner'});notes.push(`🎰 ${W.name} wins the Casino Gauntlet and earns a ${t.n} title shot against ${h.name} at ${np.n}!`)}
 else{S.aiShot={a:W.id,title:t.id,week:np.w};if(mine)notes.push(`🎰 ${W.name} wins the Casino Gauntlet and earns a ${t.n} title shot at ${np.n}!`)}}

/* ===================== FORBIDDEN DOOR: crossover dream matches ===================== */
const otherBrand=b=>b==='p'?'ai':'p';
/* v239: in an all-compete league each brand's dream matches are against its nominal rival (the next seat round) */
const xoOther=b=>typeof allIn==='function'&&allIn()?localKey(oppOf(canonKey(b),S.week,nSeats())):otherBrand(b);
/* v124: grudges from invasions this Forbidden Door season (both wrestlers still healthy and on opposite brands) */
function xoSeeds(brand,used){const out=[];(S.xoSeed||[]).filter(x=>AW()-x.w<=4).slice().reverse().forEach(x=>{const A=S.w[x.a],B=S.w[x.b];
 if(out.length>=2||!A||!B||A.own!==brand||!B.own||B.own===brand||A.inj||B.inj||used.has(A.id)||out.some(o=>o.a===x.a||o.b===x.b))return;out.push({a:x.a,b:x.b});used.add(x.a)});return out}
function xoAuto(brand,used,n){const seeded=xoSeeds(brand,used);if(seeded.length>=n)return seeded.slice(0,n);const other=xoOther(brand);const theirs=new Set();((S.card&&S.card[other])||[]).forEach(sl=>{if(!sl.d)return;if(sl.k==='match')sl.d.sides.flat().forEach(id=>theirs.add(id));if(sl.k==='chal'&&sl.d.c)theirs.add(sl.d.c);if(sl.k==='xo'){theirs.add(sl.d.a);theirs.add(sl.d.b)}});
 const mineL=ownList(brand).filter(w=>!w.inj&&!used.has(w.id)).sort((a,b)=>b.pop-a.pop);const opp=ownList(other).filter(w=>!w.inj&&!theirs.has(w.id));const out=[];
 out.push(...seeded);mineL.splice(0,mineL.length,...mineL.filter(w=>!seeded.some(x=>x.a===w.id)));
 for(const A of mineL){if(out.length>=n)break;const c=opp.filter(o=>o.g===A.g&&!out.some(x=>x.b===o.id)).sort((x,y)=>(chemOpp(A,y)*2+y.pop)-(chemOpp(A,x)*2+x.pop))[0];if(c){out.push({a:A.id,b:c.id});used.add(A.id)}}
 return out}
function openXo(i){if(mpLocked())return;const sl=S.card.p[i];const used=usedIn('p',i);const other='ai';
 openPicker({title:'Your wrestler',cur:sl.d&&sl.d.a,clear:!!sl.d,g:'all',sort:'ovr',pool:()=>ownList('p').filter(w=>!w.inj&&!used.has(w.id)),info:w=>`${fgWord(w)} · Pop ${Math.round(w.pop)}`,back:()=>{closeModal();render()},
  onPick:a=>{if(!a){S.card.p[i].d=null;save();closeModal();render();return}const A=S.w[a];const taken=new Set(S.card.p.filter((x,j)=>j!==i&&x.k==='xo'&&x.d).map(x=>x.d.b));
   openPicker({title:`${A.name} vs… (from ${nameOf(other)})`,g:'all',sort:'fit',chem:w=>chemOpp(A,w),pool:()=>ownList(other).filter(w=>!w.inj&&!taken.has(w.id)),info:w=>`<em class="chm ${chemOpp(A,w)>=6?'cg':chemOpp(A,w)>=0?'cn':'cb'}">Chem ${Math.round(chemOpp(A,w))}</em> Pop ${Math.round(w.pop)}`,back:()=>openXo(i),
    onPick:b=>{if(!b)return openXo(i);S.card.p[i].d={a,b};save();closeModal();render();toast(`⚔️ Dream match signed: ${A.name} vs ${S.w[b].name}.`)}})}})}
/* air the dream matches: neither GM controls both sides, so the winner is decided in the ring */
function airXo(order,ctx,vals,extra,out){const segs=[];
 order.forEach(b=>{const other=xoOther(b);(S.card[b]||[]).forEach(sl=>{if(sl.k!=='xo'||!sl.d)return;const A=S.w[sl.d.a];let B=S.w[sl.d.b];if(!A||A.own!==b||A.inj)return;
  const busy=new Set();((S.card[other])||[]).forEach(x=>{if(x.d&&x.k==='match')x.d.sides.flat().forEach(id=>busy.add(id));if(x.d&&x.k==='chal'&&x.d.c)busy.add(x.d.c)});segs.forEach(s=>s.ids&&s.ids.forEach(id=>busy.add(id)));
  const notes=[];if(!B||B.own!==other||B.inj||busy.has(B.id)){const was=B;B=ownList(other).filter(w=>!w.inj&&!busy.has(w.id)&&w.g===A.g).sort((x,y)=>y.pop-x.pop)[0];if(!B)return;if(was)notes.push(`🔁 ${was.name} couldn't make it — ${B.name} steps up for ${nameOf(other)} instead.`)}
  const m={type:'singles',stip:'std',sides:[[A.id],[B.id]],winner:0,title:'',xo:1};const sc=w=>w.ring*.4+w.pop*.4+(w.mom||0)*2+R(0,25);m.winner=sc(B)>sc(A)?1:0;
  const res=rateMatch(m,ctx);applyMatch(m,res,Object.assign({},ctx,{pos:'mid'}),notes);const W=S.w[m.sides[m.winner][0]];const L=S.w[m.sides[1-m.winner][0]];/* v106: 4K to the winner's brand; a 4★+ dream match pays the losing brand 2K too */extra[W.own]=(extra[W.own]||0)+4000;const share=res.stars>=4+MB_SHIFT&&L&&L.own&&L.own!==W.own;if(share)extra[L.own]=(extra[L.own]||0)+2000;
  W.pop=clamp(W.pop+2,1,100);vals[b].push(res.stars);segs.push({sd:m.sides.map(x=>x.slice()),wi:m.winner,txt:matchText(m),sub:`${PPVS[FD_WEEK]} dream match · booked by ${nameOf(b)}`,stars:res.stars,notes:[`⚔️ First time ever! ${W.name} wins it for ${nameOf(W.own)} (+4K fans${share?`; a dream match that delivered — ${nameOf(L.own)} gets +2K too`:''}).`].concat(notes),ids:[A.id,B.id]})})});
 if(segs.length)out.blocks.push({brand:'x',label:`⚔️ ${PPVS[FD_WEEK]} dream matches`,segs:segs.map(s=>({txt:s.txt,sub:s.sub,stars:s.stars,notes:s.notes,sd:s.sd,wi:s.wi}))})}

/* ===================== NETWORK MANDATES ===================== */
/* every PPV cycle the TV network asks each GM for something specific. Deliver for a bonus; miss it and they're disappointed. */
const MANDS={
/* every mandate must be deliverable when it's handed out: ok() only lets one through when there's a way to it right now
   (it can still cost the GM something else they wanted) */
 /* a pair of this GM's whose projected range bottoms out at 4¾★ (mandBest lo), and a TV show before the PPV to put them on */
 me4:{off:1,n:'Headline a TV show with a 4¾★ main event',i:'🎬',t:1.5,ok:(b,np)=>np.w>S.week&&mandBest(b).lo>=4.75,
  /* called off when the pair it was handed out for (md.pair) got hurt or left before the deadline */still:(b,md)=>!md.hurt&&(md.pair||[]).every(id=>S.w[id]&&S.w[id].own===b&&!S.w[id].retd)},
 /* retired: a whole show's rating leans on every segment and the promos played live, so no booking makes it certain */
 show4:{n:'Put on a 4½★ show',i:'⭐',t:1.5,ok:()=>false},
 women2:{off:1,n:"Book two women's matches on the same show",i:'💃',t:.75,ok:b=>ownList(b).filter(w=>w.g==='F'&&!w.inj).length>=4},
 /* a singles belt on this show, held by one of yours (or vacant), and a healthy wrestler of yours who can take it */
 newchamp:{off:1,n:'Crown a new champion',i:'👑',ok:b=>Object.values(S.titles).some(t=>{if(t.kind!=='singles'||!mandBelt(t,b))return false;const h=t.holders[0]&&S.w[t.holders[0]];
  if(h&&(h.inj||h.own!==b))return false;return ownList(b).some(w=>!w.inj&&!w.retd&&w.g===t.g&&(!h||w.id!==h.id))})},
 /* a free agent this GM can afford, and room on the roster */
 debut:{off:1,n:'Debut a new signing',i:'✨',ok:b=>ownList(b).length<30&&Object.values(S.w).some(w=>onMarket(w)&&!w.retd&&!w.inj&&signCost(w,b)<=(S.money[b]||0))},
 tagdef:{off:1,n:'Successfully defend a tag title',i:'🤝',ok:b=>Object.values(S.titles).some(t=>t.kind!=='singles'&&t.holders.length&&t.holders.every(id=>S.w[id]&&S.w[id].own===b&&!S.w[id].inj))},
 /* a healthy prospect of this GM's and someone of theirs to beat */
 rookie:{off:1,n:'Give a developing prospect a win',i:'🌱',ok:b=>{const ws=ownList(b).filter(w=>!w.inj&&!w.retd);return ws.some(r=>r.rookie&&ws.some(o=>o!==r&&o.g===r.g))}},
 /* retired: it paid for doing nothing. Kept so a save that holds one still settles it; never handed out */
 nosell:{n:"No Sell Out options (sponsors, price hikes, merch blitzes) until the PPV",i:'🙅',ok:()=>false,end:1},
 /* the audience gained from the day it's handed out (md.f0) to the PPV night, MAND_GROW of it. Only in online leagues: offline,
    no booking makes it certain */
 grow:{get n(){const md=S&&S.mand&&S.mand.p;return `Add ${fmtFans(md&&md.k==='grow'&&md.need||MAND_GROW)} fans to your audience`},i:'📡',t:1.5,ok:()=>ON()},
 /* a head-to-head in a two-GM league, for a GM who has shown they can beat the other show: a quarter of the nights so far, at
    least 3 played. Offline it comes down to the rival's card, so it isn't handed out */
 win2:{n:'Win the ratings war two weeks in a row',i:'📈',t:1.5,ok:b=>{if(!ON()||nSeats()>2)return false;const hw=S.hourWins||{},all=Object.values(hw).reduce((a,n)=>a+(n||0),0);return all>=3&&(hw[b]||0)>=all/4}},
 /* v426: story mandates — the network wants storytelling, and pays more for it */
 /* v648: an arc's payoff waits for its fifth week, so the network only asks when a running arc can pay off by the PPV */
 arcpay:{n:"Pay off a wrestler's arc",i:'📖',story:1,ok:(b,np)=>(b==='p'||ON())&&typeof arcOffer==='function'&&(typeof arcPayBy!=='function'||!!np&&arcPayBy(b,np.w))},
 turn:{n:'Turn someone heel or face',i:'🔄',story:1,t:.75,ok:b=>b==='p'||ON()},
 /* a feud of this GM's that a feud match every TV week before the PPV takes there (MAND_HEATWK a week, counted low) */
 feud45:{off:1,get n(){return `Build a feud to a full-blown feud (${FEUD_PAY} heat)`},i:'🔥',story:1,ok:(b,np)=>!!mandFeud(b,np),
  /* called off when one of the feud it was handed out for (md.fk) got hurt or left before the deadline */still:(b,md)=>!md.hurt&&(md.fk?md.fk.split('|'):[]).every(id=>S.w[id]&&S.w[id].own===b&&!S.w[id].retd)}};
/* v426: mandates matter more — a bigger reward, a bigger miss, and story mandates come up more often and pay extra */
/* the best singles TV match this GM's healthy roster can put on, standard or with any stipulation allowed on TV that the bank
   covers: lo, the bottom of the projected range of the booking with the highest one (a match always rates inside its range),
   with m that booking; hi, the top of any. The 4¾★ main event is only handed out when lo reaches it, so booking m as the
   main event delivers it (the stipulation is the price). */
function mandBest(b){const ws=ownList(b).filter(w=>!w.inj&&!w.retd);const ctx={ppv:false,preview:true};const o={lo:0,hi:0,m:null};
 const top=ws.slice().sort((x,y)=>y.pop+y.ring-x.pop-x.ring).slice(0,10);
 const sts=['std'].concat(Object.keys(STIPS).filter(k=>k!=='std'&&stipOk(k,'singles',false)&&stipPrice(k,b)<=(S.money[b]||0)));
 top.forEach((x,i)=>top.slice(i+1).forEach(y=>{if(y.g!==x.g)return;
  sts.forEach(k=>{try{const m={type:'singles',stip:k,sides:[[x.id],[y.id]],winner:0,title:''};const r=rateMatch(m,ctx);if(!r)return;if(r.hi>o.hi)o.hi=r.hi;
   if(r.lo>o.lo||r.lo===o.lo&&o.m&&o.m.stip!=='std'&&(k==='std'||stipPrice(k,b)<stipPrice(o.m.stip,b))){o.lo=r.lo;o.m=m}}catch(e){}})}));return o}
/* the sure way to a mandate the network names when it hands one out (the office visit and the mandate card show it) */
function mandHow(md){const W=id=>S.w[id];if(!md)return '';
 if(md.k==='me4'&&(md.pair||[]).length===2&&md.pair.every(W)){const st=md.stip&&md.stip!=='std'&&STIPS[md.stip]?` (${STIPS[md.stip].n})`:'';return `${W(md.pair[0]).name} vs ${W(md.pair[1]).name}${st} as the main event of a TV show, both fresh, gets there.`}
 if(md.k==='feud45'&&md.fk){const [a,b]=md.fk.split('|').map(W);if(a&&b)return `${a.name} and ${b.name} (${Math.round(S.heat[md.fk]||0)} heat): a match between them on every TV show before the PPV gets there.`}
 return ''}
/* feud45: the feud of this GM's (both healthy, under FEUD_PAY) that's closest to it, if a feud match on every TV show before the
   PPV gets it there at MAND_HEATWK a week (counted low, before the feud's own diminishing returns) */
const MAND_HEATWK=5;
function mandFeud(b,np){if(!np)return null;const tv=np.w-S.week;if(tv<1)return null;let best=null;
 Object.keys(S.heat||{}).forEach(k=>{const h=S.heat[k]||0;if(h>=FEUD_PAY)return;const ids=k.split('|'),ws=ids.map(id=>S.w[id]);
  if(ws.some(w=>!w||w.own!==b||w.inj||w.retd)||ws[0].g!==ws[1].g)return;let x=h;for(let i=0;i<tv;i++)x+=MAND_HEATWK*(1-x/115);
  if(x>=FEUD_PAY&&(!best||h>best.h))best={k,h}});return best}
/* a belt on this GM's show (leagues and two-show games give every belt a show; otherwise it's whoever holds it) */
const mandBelt=(t,b)=>t.br?t.br===b:!t.holders.length||!!(S.w[t.holders[0]]&&S.w[t.holders[0]].own===b);
/* the audience target: last month's growth and a tenth more (rounded to 5K, 40K–150K), MAND_GROW without one */
function mandGrowNeed(b,old){if(!old||old.f0==null)return MAND_GROW;const g=(S.fans[b]||0)-old.f0;return Math.max(40000,Math.min(150000,Math.round(g*1.1/5000)*5000))}
/* t: the mandate's difficulty tier. The reward scales with how often a player delivers it (×.75 for the ones nearly
   everybody does, ×1.5 for the ones most miss) */
const MAND_FIRST='newchamp';
const MAND_CASH=.4,MAND_FANS=14000,MAND_MISS=8000,MAND_STORY=1.3,MAND_STORY_W=2,MAND_GROW=75000;
const mandReward=k=>{const M=MANDS[k];const x=(M&&M.story?MAND_STORY:1)*(M&&M.t||1);return {cash:Math.round(econCap()*MAND_CASH*x),fans:Math.round(MAND_FANS*x/1000)*1000}};
function mandH45(b){return Object.keys(S.heat||{}).filter(k=>S.heat[k]>=FEUD_PAY&&k.split('|').some(id=>S.w[id]&&S.w[id].own===b))}
function mandNew(b,notes){const np=nextPPVAfter(S.week-1);if(!np)return;S.mand=S.mand||{};const old=S.mand[b],last=old&&old.k;
 const l=Object.keys(MANDS).filter(k=>k!==last&&MANDS[k].ok(b,np));if(!l.length)return;
 /* a new career's first mandate is about what week 1 teaches, crowning the first champions, whenever a vacant belt can be crowned */
 const k=S.week===1&&!(S.season>1)&&l.includes(MAND_FIRST)?MAND_FIRST:wpick(l,k=>MANDS[k].story?MAND_STORY_W:1);if(!MANDS[k])return;const rw=mandReward(k);
 S.mand[b]={k,due:np.w,ppv:np.n,cash:rw.cash,fans:rw.fans,st:0,f0:S.fans[b]||0};if(k==='feud45'){S.mand[b].h45=mandH45(b);const f=mandFeud(b,np);if(f)S.mand[b].fk=f.k}if(k==='me4'){const o=mandBest(b);if(o.m){S.mand[b].pair=o.m.sides.flat();S.mand[b].stip=o.m.stip}}if(k==='grow')S.mand[b].need=mandGrowNeed(b,old);if(b==='p'||ON()){const n=`📺 New network mandate: ${MANDS[k].n} by ${np.n} (+${money(rw.cash)}, +${fmtFans(rw.fans)} fans).`;newsP(n,b);if(notes&&!ON())notes.push(n)}}
function mandPay(b,notes,ok){const md=S.mand&&S.mand[b];if(!md||md.done)return;md.done=ok?'ok':'fail';const mine=b==='p'||ON();const who=ON()?nameOf(b)+': ':'';
 if(ok){S.money[b]+=md.cash;S.fans[b]+=md.fans;if(mine)notes.push(`📺✅ ${who}Mandate delivered — ${MANDS[md.k].n}. The network is thrilled (+${money(md.cash)}, +${fmtFans(md.fans)} fans).`)}
 else{S.fans[b]=Math.max(50000,S.fans[b]-MAND_MISS);if(typeof fbSync==='function')try{fbSync(b)}catch(e){}if(mine)notes.push(`📺❌ ${who}Missed the network's mandate — ${MANDS[md.k].n}. They're disappointed (−${fmtFans(MAND_MISS)} fans).`)}}
const mandGrown=(b,md)=>Math.max(0,(S.fans[b]||0)-(md.f0||0));
/* a roster mandate (MANDS[k].off) that injuries or the roster took out of reach before the deadline is called off, not missed:
   the network never holds a GM to one that couldn't be done */
function mandOff(b,md,notes){const M=MANDS[md.k];if(!M||!M.off)return false;let can=true;try{can=!!(M.still?M.still(b,md):M.ok(b,{w:md.due,n:md.ppv}))}catch(e){}if(can)return false;
 md.done='off';if(b==='p'||ON())notes.push(`📺 ${ON()?nameOf(b)+': ':''}The network called off its mandate — ${M.n}. It couldn't be done any more, so nothing's lost.`);return true}
/* inf: what happened on this brand's show tonight */
function mandCheck(b,inf,rating,show,hourWin,notes){const md=S.mand&&S.mand[b];if(!md||md.done)return;const k=md.k;let ok=false;
 if(k==='me4')ok=!show.ppv&&inf.me>=4.75;else if(k==='show4')ok=rating>=4.5;/* v626: the star scale moved up ½★ (MB_SHIFT) */else if(k==='women2')ok=inf.women>=2;else if(k==='newchamp')ok=inf.newch;else if(k==='debut')ok=inf.deb;
 else if(k==='tagdef')ok=inf.tagdef;else if(k==='rookie')ok=inf.rkw;
 else if(k==='arcpay')ok=!!inf.arc;else if(k==='turn')ok=ownList(b).some(w=>w.turnW===AW());else if(k==='feud45'){const h0=new Set(md.h45||[]);ok=mandH45(b).some(x=>!h0.has(x))}
 else if(k==='nosell'){if(inf.sold){mandPay(b,notes,false);return}}
 else if(k==='grow')ok=mandGrown(b,md)>=(md.need||MAND_GROW);
 else if(k==='win2'&&!show.ppv&&hourWin!=null){md.st=hourWin===b?(md.st||0)+1:0;ok=md.st>=2}
 if(ok)mandPay(b,notes,true)}
/* start of a new week: settle anything that came due, and hand out a new mandate after each PPV */
function mandTick(notes){if(S.phase!=='season')return;weekTick();S.mand=S.mand||{};brands().forEach(b=>{let md=S.mand[b];/* the wrestlers a mandate was handed out for (me4's pair, feud45's feud): hurt at any point before the deadline calls it off */if(md&&!md.done&&S.week<=md.due+1&&(md.pair||(md.fk&&md.fk.split('|'))||[]).some(id=>S.w[id]&&S.w[id].inj))md.hurt=1;/* v587: winning two nights running is a two-show mandate; a 3–4 GM league that still holds one gets a fresh one */if(md&&!md.done&&md.k==='win2'&&ON()&&nSeats()>2){mandNew(b,notes);md=S.mand[b]}if(md&&!md.done&&S.week>md.due&&mandOff(b,md,notes||[]))md=S.mand[b];if(md&&!md.done&&S.week>md.due)mandPay(b,notes||[],md.k==='grow'?mandGrown(b,md)>=(md.need||MAND_GROW):!!MANDS[md.k].end);
  const cur=S.mand[b];if(!cur||(cur.done&&(S.week===1||PPVS[S.week-1]))||S.week>cur.due)mandNew(b,notes)})}
function mandCard(){const md=S.mand&&S.mand.p;if(!md||!MANDS[md.k])return '';const left=md.due-S.week;
 return `<div class="card mand"><div class="row sb"><span class="h small" style="margin:0">📺 Network mandate</span>${md.done==='off'?'<b class="muted">Called off</b>':md.done?`<b class="${md.done==='ok'?'good':'bad'}">${md.done==='ok'?'✅ Delivered':'❌ Missed'}</b>`:`<span class="muted tiny">${left<=0?'Due tonight':`${left} week${left>1?'s':''} left`}</span>`}</div>
 <div style="margin-top:6px">${MANDS[md.k].i} <b>${esc(MANDS[md.k].n)}</b>${md.done?'':` by ${esc(md.ppv)}`}</div>${md.done?'':liveLine(mandLive(md),'This card')}${md.done||!mandHow(md)?'':`<div class="muted tiny">${esc(mandHow(md))}</div>`}${md.done?'':`<div class="muted tiny">Reward: ${money(md.cash)} and ${fmtFans(md.fans)} fans. Miss it and you lose ${fmtFans(MAND_MISS)} fans.${md.k==='win2'&&md.st?` · Streak: ${md.st}`:''}</div>`}</div>`}

/* ===================== WEEKLY MINI-GOALS & CROWD CHANTS (v89) =====================
 Every week each GM gets one small goal (a little cash and fans, no penalty for missing it), and the crowd starts
 chanting for someone on the roster — book them that week for a pop. */
const GOALS={
 me4:{n:'Get a 4¾★ main event',i:'🎬',ok:sh=>!sh.ppv,chk:(f,r)=>f.me>=4.75},
 title:{n:'Put a title on the line',i:'🏆',ok:(sh,b)=>Object.values(S.titles).some(t=>t.holders.length&&S.w[t.holders[0]]&&S.w[t.holders[0]].own===b),chk:f=>f.title>0},
 women:{n:"Book a women's match",i:'💃',ok:(sh,b)=>ownList(b).filter(w=>w.g==='F'&&!w.inj).length>=2,chk:f=>f.women>=1},
 tag:{n:'Book a tag or trios match',i:'🤝',ok:()=>true,chk:f=>f.tag>0},
 stip:{n:'Book a stipulation match',i:'⛓️',ok:()=>true,chk:f=>f.stip>0},
 promo:{n:'Land a 4¼★ promo',i:'🎤',ok:()=>true,chk:f=>f.pr>=4.25},
 show:{n:'Put on a 4¼★ show',i:'⭐',ok:()=>true,chk:(f,r)=>r>=4.25},
 floor:{n:'No match under 3¼★',i:'🧱',ok:()=>true,chk:f=>f.nm>0&&f.lo>=3.25},
 rookie:{n:'Give a prospect a 3¾★ match',i:'🌱',ok:(sh,b)=>ownList(b).some(w=>w.rookie&&!w.inj),chk:f=>f.rk}};
/* econCap is already in $K: about 5% of a week's cap (≈$20–25K). v95 fix — this used to pay $5M a goal. */
const goalReward=()=>({cash:Math.max(10,Math.round(econCap()*.05/5)*5),fans:3000});
/* goals handed out before the fix carried the $5M payout; cap them at the real reward */
const goalCash=g=>Math.min(g.cash||0,goalReward().cash);
/* v362: what booking the chanted wrestler is worth to that segment (stars) and in fans */
let CHANT_ST=.5,CHANT_FANS=5000,CHANT_ODDS=.25;
const CHANTS=['“We want {L}!”','“{U}! {U}! {U}!”','“Let’s go {L}!”','“{L} deserves it!”'];
function weekTick(){if(S.phase!=='season')return;S.goal=S.goal||{};S.chant=S.chant||{};const sh=curShow();const wk=AW();
 brands().filter(b=>b==='p'||ON()||(typeof rvGoals==='function'&&rvGoals(b))).forEach(b=>{if(!S.goal[b]||S.goal[b].w!==wk){const last=S.goal[b]&&S.goal[b].k;const l=Object.keys(GOALS).filter(k=>k!==last&&GOALS[k].ok(sh,b));if(l.length){const rw=goalReward();S.goal[b]={k:pick(l),w:wk,cash:rw.cash,fans:rw.fans}}}
  if(!S.chant[b]||S.chant[b].w!==wk){const was=S.chant[b]&&S.chant[b].id;/* v630: the crowd only starts a chant every so often (about one week in four, never two weeks running); a quiet week is {w} with no id */
   const ranLast=!!(was&&S.chant[b].w===wk-1);
   const pool=ownList(b).filter(w=>!w.inj&&w.id!==was&&w.pop<80);S.chant[b]={w:wk};if(pool.length&&!ranLast&&Math.random()<CHANT_ODDS){const w=pick(pool);const L=w.name.split(' ').slice(-1)[0];S.chant[b]={id:w.id,w:wk,t:pick(CHANTS).replace('{L}',L).replace(/\{U\}/g,L.toUpperCase())}}}})}
/* the crowd gets its wish: first segment on the card with the chanted wrestler gets the pop */
function chantHit(b,ids){const c=S.chant&&S.chant[b];if(!c||c.w!==AW()||c.hit||!ids.includes(c.id))return null;const w=S.w[c.id];if(!w)return null;
 c.hit=true;w.pop=clamp(w.pop+2,1,100);w.mor=clamp(w.mor+5,0,100);return `📣 The crowd got its wish — ${w.name}! The place comes unglued (+${CHANT_ST>=.5?'½':'¼'}★, +2 popularity, +${fmtFans(CHANT_FANS)} fans).`}
function goalCheck(b,inf,rating,show,notes){const g=S.goal&&S.goal[b];if(!g||g.w!==AW()||g.done||!GOALS[g.k])return;
 if(!GOALS[g.k].chk(inf,rating,show))return;g.done=true;g.cash=goalCash(g);S.money[b]+=g.cash;S.fans[b]+=g.fans;
 if(b==='p'||ON())notes.push(`🎯 ${ON()?nameOf(b)+': ':''}Weekly goal hit — ${GOALS[g.k].n} (+${money(g.cash)}, +${fmtFans(g.fans)} fans).`)}
function weekGoalsCard(){if(S.phase!=='season')return '';if(!S.goal||!S.goal.p||S.goal.p.w!==AW()||!S.chant||!S.chant.p||S.chant.p.w!==AW())weekTick();
 const g=S.goal&&S.goal.p,c=S.chant&&S.chant.p;const cw=c&&S.w[c.id];if(!(g&&GOALS[g.k])&&!cw)return '';
 return `<div class="card wkg">${g&&GOALS[g.k]?`<div class="row sb"><span><span class="tiny muted">🎯 This week's goal</span><br><b>${GOALS[g.k].i} ${esc(GOALS[g.k].n)}</b>${g.done?'':liveLine(goalLive(g.k))}</span><span class="tiny ${g.done?'good':'muted'}" style="text-align:right">${g.done?'✅ Done':`+${money(goalCash(g))}<br>+${fmtFans(g.fans)} fans`}</span></div>`:''}${cw?`<div class="row sb wkc" onclick="showW('${cw.id}')"><span><span class="tiny muted">📣 The crowd is chanting</span><br><b>${esc(c.t)}</b></span><span class="tiny muted" style="text-align:right">Book ${esc(cw.name.split(' ').slice(-1)[0])}<br>for a pop</span></div>`:''}</div>`}

/* ===================== LIVE GOAL TRACKER (v92) =====================
 Reads the card as it's booked right now and says whether the weekly goal and the network mandate are on track.
 Matches use their projected range, promos a guess from mic skill, the show the same weighting the ratings use. */
function cardProj(){const sh=curShow();const c=(S.card&&S.card.p)||[];const ctx={ppv:sh.ppv,allin:sh.ppv&&SUPER(S.week),preview:true};
 const P={sh,booked:0,me:null,women:0,title:0,tag:0,stip:0,pr:null,nm:0,loMid:5,loLo:5,loHi:5,rk:0,newch:false,tagdef:false,deb:false,show:null,fs:[]};
 const ch=S.chant&&S.chant.p&&S.chant.p.w===AW()?S.chant.p.id:null;let chUsed=false;const stUsed=new Set();
 const meSlot=c.map((sl,i)=>sl.k==='match'?i:-1).filter(i=>i>=0).pop();
 const mids=[],half=[];
 c.forEach((sl,si)=>{if(!sl.d||fixedK(sl))return;
  if(sl.k==='match'){const m=sl.d;if(!validMatch(m))return;const ids=m.sides.flat();const ws=ids.map(id=>S.w[id]);if(ws.some(w=>w.inj))return;
   const r=rateMatch(m,ctx);const dws=typeof debutWsOf==='function'?debutWsOf(m).filter(Boolean):ws;let bump=Math.min(1,dws.filter(w=>w.deb).reduce((a,w)=>a+debutStars(w,sh.ppv),0));if(ch&&!chUsed&&ids.includes(ch)){bump+=CHANT_ST;chUsed=true}
   /* v350: a chair stashed under the ring comes out in that wrestler's next match (+¼★ live, see stashHit) — count it here too */
   {const sid=ids.find(id=>S.stash&&S.stash[id]!=null&&S.stash[id]<AW()&&AW()-S.stash[id]<=10&&!stUsed.has(id));if(sid){bump+=.25;stUsed.add(sid)}}
   const mid=clamp((r.lo+r.hi)/2+bump,.25,5),hi=clamp(r.hi+bump,.25,5),lo=clamp(r.lo+bump,.25,5);P.booked++;if(typeof fbSeg==='function')P.fs.push(fbSeg(m,mid,si===meSlot));P.nm++;mids.push(mid);half.push((hi-lo)/2);
   if(ws.some(w=>w.g==='F'))P.women++;if(m.title)P.title++;if(m.type==='tag'||m.type==='trios'||m.type==='tag8'||m.sides[0].length>1)P.tag++;if(stipKey(m)!=='std')P.stip++;
   P.loMid=Math.min(P.loMid,mid);P.loLo=Math.min(P.loLo,lo);P.loHi=Math.min(P.loHi,hi);if(si===meSlot)P.me={mid,hi,lo};
   if((m.sides[m.winner]||[]).some(id=>S.w[id]&&S.w[id].rookie&&S.w[id].own==='p'))P.rkw=true;
   if(ws.some(w=>w.rookie&&w.own==='p'))P.rk=Math.max(P.rk,{y:2,m:1,n:.5}[rangeLv({lo,hi},3.75)]);
   if(dws.some(w=>w.deb&&w.own==='p'))P.deb=true;
   const t=m.title&&S.titles[m.title];const win=(m.sides[m.winner]||[]).slice().sort().join('|');const f=finOf(m);
   if(t&&t.holders.length&&win){const held=t.holders.slice().sort().join('|');const wo=S.w[(m.sides[m.winner]||[])[0]];
    if(win!==held&&f!=='dq'&&f!=='co'&&wo&&wo.own==='p')P.newch=true;
    if(win===held&&t.kind!=='singles'&&S.w[t.holders[0]]&&S.w[t.holders[0]].own==='p')P.tagdef=true}
   else if(t&&!t.holders.length&&win){const wo=S.w[(m.sides[m.winner]||[])[0]];if(wo&&wo.own==='p')P.newch=true}}
  else if(sl.k==='promo'){const p=sl.d;if(!S.w[p.a])return;let st=p.res?p.res.stars:promoEst(p);const ids=[p.a,p.b].filter(Boolean);
   st+=Math.min(1,ids.map(id=>S.w[id]).filter(w=>w&&w.deb).reduce((a,w)=>a+debutStars(w,sh.ppv),0));if(ch&&!chUsed&&ids.includes(ch)){st+=CHANT_ST;chUsed=true}
   st=clamp(st,.5,5);P.booked++;if(typeof fbPromo==='function')P.fs.push(fbPromo(p,st));P.pr=Math.max(P.pr||0,st);mids.push(st);half.push(PROMO_SW);
   if(ids.some(id=>S.w[id]&&S.w[id].deb&&S.w[id].own==='p'))P.deb=true}});
 if(mids.length){const wavg=v=>{let s=0,ws=0;v.forEach((x,i)=>{const w=i===v.length-1?1.6:1;s+=x*w;ws+=w});return s/ws};
  const pk=prodOf('p',sh);const pb=typeof prodB==='function'?prodB(pk,sh):(PROD[pk]&&PROD[pk].b||0);
  const m=wavg(mids)+pb,ws=mids.length+.6;
  /* every segment rolls its own luck, so the show's swing is much narrower than everything going wrong or right at once */
  const sw=Math.sqrt(half.reduce((s,x,i)=>s+Math.pow(x*(i===half.length-1?1.6:1),2),0))/ws;
  P.show={mid:clamp(m,0,5),lo:clamp(m-sw,0,5),hi:clamp(m+sw,0,5)}}
 return P}
/* status: y = on track, m = could go either way, n = not yet, x = doesn't apply this week */
const LV=(s,t)=>({s,t});
/* the verdict comes from the range the booking can really land in: all of it at or past the bar is on track, part of it
 could happen, none of it isn't there yet. The line says it in words, never in stars. */
const PROMO_SW=0;/* a promo has no luck in it: promoEst is what airs */
function rangeLv(r,th){return r.lo>=th?'y':r.hi>=th?'m':'n'}
const rangeTx=(v,what)=>`${what[0].toUpperCase()+what.slice(1)} ${v==='y'?'looks strong enough':v==='m'?'could get there on a good night':"isn't strong enough yet"}`;
function starLive(r,th,what){if(!r)return LV('n',`Book ${what} to see a projection`);const v=rangeLv(r,th);return LV(v,rangeTx(v,what))}
function goalLive(k){const P=cardProj();if(!P.booked)return LV('n','Nothing booked yet');
 switch(k){
  case 'me4':return starLive(P.me,4.75,'your main event');
  case 'title':return P.title?LV('y','A title is on the line'):LV('n','No title match booked');
  case 'women':return P.women?LV('y',`${P.women} women's match${P.women>1?'es':''} booked`):LV('n',"No women's match booked");
  case 'tag':return P.tag?LV('y','Tag/trios match booked'):LV('n','No tag or trios match booked');
  case 'stip':return P.stip?LV('y','Stipulation match booked'):LV('n','No stipulation match booked');
  case 'promo':{if(P.pr==null)return LV('n','No promo booked');const v=rangeLv({lo:P.pr-PROMO_SW,hi:P.pr+PROMO_SW},4.25);return LV(v,rangeTx(v,'your best promo'))}
  case 'show':return starLive(P.show,4.25,'the show');
  case 'floor':{if(!P.nm)return LV('n','No matches booked');const v=rangeLv({lo:P.loLo,hi:P.loHi},3.25);return LV(v,rangeTx(v,'your weakest match'))}
  case 'rookie':return P.rk>=2?LV('y','Your prospect looks ready to deliver'):P.rk>=1?LV('m','Your prospect is on the edge'):P.rk?LV('n',"Your prospect's match doesn't look ready"):LV('n','No prospect booked')}
 return LV('x','')}
function mandLive(md){const P=cardProj();const sh=P.sh;if(!P.booked&&md.k!=='nosell'&&md.k!=='win2'&&md.k!=='grow')return LV('n','Nothing booked yet');
 switch(md.k){
  case 'me4':return sh.ppv?LV('x','Only counts on a TV show'):starLive(P.me,4.75,'your main event');
  case 'show4':return starLive(P.show,4.5,'the show');
  case 'women2':return P.women>=2?LV('y',`${P.women} women's matches booked`):LV('n',`${P.women} of 2 women's matches booked`);
  case 'newchamp':return P.newch?LV('y','A new champion gets crowned'):LV('n','No title change booked');
  case 'debut':return P.deb?LV('y','A new signing debuts'):LV('n','No new signing on the card');
  case 'tagdef':return P.tagdef?LV('y','Your tag champs retain'):LV('n','No tag title defense booked');
  case 'rookie':return P.rkw?LV('y','Your prospect is booked to win'):LV('n',P.rk?'Your prospect is booked to lose':'No prospect booked');
  case 'nosell':return sellOf('p',sh).length?LV('n',"You've sold out this week — it'll count against you"):LV('y','No sell-outs — keep it that way');
  case 'grow':{const g=mandGrown('p',md),N=md.need||MAND_GROW;return g>=N?LV('y','Target reached — it pays out tonight'):LV(g>=N*.6?'m':'n',`${fmtFans(g)} of ${fmtFans(N)} gained so far — tonight's fans count`)}
  case 'win2':return sh.ppv?LV('x','No ratings war on PPV weeks'):LV('m',`Streak ${md.st||0}/2 — it comes down to the rival`);
  case 'arcpay':{const l=(S.arcs||[]).filter(a=>a.stage==='pay'&&S.w[a.a]&&S.w[a.a].own==='p'&&(typeof arcPayableNow!=='function'||arcPayableNow(a)));if(!(S.arcs||[]).length)return LV('n','No arc running — start one from a wrestler\'s profile');if(!l.length){const w=(S.arcs||[]).filter(a=>!a.done&&S.w[a.a]&&S.w[a.a].own==='p'&&typeof aPayWhen==='function').map(a=>arcPayWk(a)).sort((x,y)=>x-y)[0];return LV('m',w!=null?`No payoff can air tonight — the next opens week ${S.week+w-AW()}`:'An arc is still building')}
   const on=l.some(a=>(S.card.p||[]).some(sl=>sl&&sl.d&&(sl.k==='match'?sl.d.sides.flat().includes(a.a):sl.d.a===a.a||sl.d.b===a.a)));return on?LV('m','An arc payoff could be on the card — it has to fit the payoff'):LV('n','An arc is ready for its payoff')}
  case 'turn':return (S.arcs||[]).some(a=>['heelturn','faceturn'].includes(a.k)&&a.stage==='pay'&&(typeof arcPayableNow!=='function'||arcPayableNow(a)))?LV('m','A turn arc is ready for its payoff'):(S.card.p||[]).some(sl=>sl&&sl.k==='promo'&&sl.d&&sl.d.type==='turn')?LV('y','A Heel / Face Turn promo is booked'):LV('n','No turn booked (a turn arc, a turn promo or a run-in turn)');
  case 'feud45':{if(md.fk&&S.heat[md.fk]!=null&&md.fk.split('|').every(id=>S.w[id])){const h=S.heat[md.fk],[x,y]=md.fk.split('|').map(id=>S.w[id]);const on=(S.card.p||[]).some(sl=>sl&&sl.d&&(sl.k==='match'?sl.d.sides.flat():[sl.d.a,sl.d.b]).filter(id=>id===x.id||id===y.id).length===2);
   return LV(h>=FEUD_PAY?'y':on?'m':'n',`${x.name} and ${y.name}: ${Math.round(h)} of ${FEUD_PAY} heat${on?' · they meet tonight':' · not on tonight\'s card'}`)}const top=Object.keys(S.heat||{}).filter(k=>k.split('|').every(id=>S.w[id]&&S.w[id].own==='p')).map(k=>S.heat[k]).filter(h=>h<FEUD_PAY).sort((a,b)=>b-a)[0];return LV(top>=FEUD_PAY-10?'m':'n',top?`Hottest feud under ${FEUD_PAY}: ${Math.round(top)}`:'No feud building yet')}}
 return LV('x','')}
function liveLine(l,pre){if(!l||l.s==='x'&&!l.t)return '';/* "Not yet · Nothing booked yet" says it twice */if(l.s==='n'&&/^Nothing booked/.test(l.t||''))return `<div class="glive n"><b>${pre?esc(pre)+': ':''}⏳ ${esc(l.t)}</b></div>`;const ic={y:'✅ On track',m:'🤞 Could happen',n:'⏳ Not yet',x:'➖ Not this week'}[l.s];
 return `<div class="glive ${l.s}"><b>${pre?esc(pre)+': ':''}${ic}</b>${l.t?` · ${esc(l.t)}`:''}</div>`}

/* ===================== ADVERTISED MAIN EVENT & THE MAIN EVENT WAR ===================== */
function rivalAd(){if(!ON()||!S.card||!S.card.ai||curShow().ppv)return null;/* booking at the same time: cards stay secret until the week airs */if(simOn())return null;if(ON()&&!(S.online.booked&&S.online.booked.ai))return null;
 const ms=S.card.ai.filter(sl=>sl.k==='match'&&sl.d&&validMatch(sl.d));const me=ms[ms.length-1];if(!me)return null;const r=rateMatch(me.d,{preview:true});return {m:me.d,lo:r.lo,hi:r.hi}}
/* your main event against the advertised one, from both ranges */
function rivalCmp(me,a){return !me?['n','Book your main event to compare']:me.lo>=a.hi?['ok','Yours looks stronger']:me.hi<=a.lo?['w','Theirs looks stronger']:(me.lo+me.hi)/2>=(a.lo+a.hi)/2?['ok','Close, yours has the edge']:['w','Close, theirs has the edge']}
function rivalAdHtml(mode){const a=rivalAd();if(!a)return '';const nm=esc(curShow().theirs||'show');
 if(mode==='line')return `<div class="rivalad"><div class="lft">Rival ad · ${nm}</div><div class="lfc">${esc(vsLine(a.m))}</div><div class="lfs">${esc(a.m.title&&S.titles[a.m.title]?S.titles[a.m.title].n+' title':MT[a.m.type].n)} · beat it for +3K fans</div></div>`;
 return `<div class="card dial"><div class="dk">Across the dial<b>${nm}</b></div><div class="dm"><div class="dv">${esc(vsLine(a.m))}</div><div class="tiny muted" style="margin-top:3px">${esc(a.m.title&&S.titles[a.m.title]?S.titles[a.m.title].n+' title':MT[a.m.type].n)} · beat it for +3K fans</div></div></div>`}

/* ===================== SUGGEST A CARD ===================== */
/* the GM's assistant books the empty slots — keeps everything you've already booked, promised or entered in a tournament */
/* ===== Suggest the rest (v265): the best matches on paper, nothing more =====
   It books the strongest matches it can from the wrestlers themselves — popularity, in-ring ability, crowd matchups and
   traits, face vs heel and freshness (no rematch from the last few weeks) — since v353 not stamina or morale. It ignores everything from the
   briefing: promises, contract clauses, pitches, title defenses, the weekly goal and the crowd chant are all the GM's to
   handle, and so is building and paying off feuds (it counts a feud's current heat, nothing more). Every match it books is a plain singles match with a clean finish and no title on the line.
   Since v352 the game's own match preview (minus stamina and morale) picks the matches. Anything already on the card stays put. */
function suggestCard(){const sh=curShow();const c=JSON.parse(JSON.stringify(S.card.p));const used=new Set();
 c.forEach(sl=>{if(!sl.d)return;if(sl.k==='match')sl.d.sides.flat().forEach(id=>id&&used.add(id));if(sl.k==='promo'){used.add(sl.d.a);if(sl.d.b)used.add(sl.d.b)}if(sl.k==='chal'&&sl.d.c)used.add(sl.d.c);if(sl.k==='xo')used.add(sl.d.a)});
 /* a Rumble or ladder field you haven't filled: Suggest tops it up with the best free entrants */
 c.forEach(sl=>{if(sl.k==='match'&&sl.d&&isSp(sl.d))spTopUp('p',sl.d,used)});
 const W=id=>S.w[id];const ok=id=>{const w=W(id);return !!(w&&w.own==='p'&&!w.inj&&!used.has(id))};
 const mIdx=()=>c.map((sl,i)=>sl.k==='match'&&!sl.opt?i:-1).filter(i=>i>=0);const mainI=()=>{const l=mIdx();return l[l.length-1]};
 const empty=()=>mIdx().filter(i=>!c[i].d);
 const winner=sides=>{let bi=0,bv=-1e9;sides.forEach((sd,i)=>{const v=avg(sd.map(id=>W(id).pop+(W(id).mom||0)*3));if(v>bv){bv=v;bi=i}});return bi};
 const put=(i,sides)=>{c[i].d={type:'singles',stip:'std',sides,winner:winner(sides),title:''};sides.flat().forEach(id=>used.add(id))};
 /* v352: the game's own match preview decides. v353: on ability alone — building feuds, resting people and keeping them happy
    are the GM's job, so Suggest will happily book someone exhausted or miserable if they're the best on paper.
    v473: what's hot right now counts — feud heat, face vs heel with history and a feud boiling over are part of a match's
    numbers, so a hot pairing rates like it will on the night. Suggest never plans a feud (it doesn't build heat on purpose,
    hold a match for a PPV or book a blow-off); it just reads the numbers. The room's mood (the same for every pair) and
    promise payoffs are left out. Every healthy pair is rated (v352–v472 rated a quick-score shortlist of 60,
    which missed the best pair now and then, most of all in the main event). */
 const NOT=['Tired legs','Morale','Locker room mood','Getting what they were owed','Promise payoff'];
 const real=(sides,main)=>{const m={type:'singles',stip:'std',sides,winner:0,title:''};m.winner=winner(m.sides);
  try{const r=rateMatch(m,{ppv:sh.ppv,preview:true,main});return r.raw-(r.bd?r.bd.parts.filter(p=>NOT.includes(p[0])).reduce((a,p)=>a+p[1],0):0)}catch(e){return -1e9}};
 /* fill the main event first, then the rest — each with the best pair still available (a fresh pairing beats a rematch from the last month) */
 const mi=mainI();const order=empty().sort((x,y)=>(x===mi?-1:y===mi?1:x-y));
 order.forEach(i=>{const l=ownList('p').filter(w=>ok(w.id));let best=null,bv=-1e9;
  for(let x=0;x<l.length;x++)for(let y=x+1;y<l.length;y++){const A=l[x],B=l[y];if(inTeam(A.id,B.id))continue;const sd=[[A.id],[B.id]];const v=real(sd,i===mi)-recentMeets(A.id,B.id).length*25;if(v>bv){bv=v;best=sd}}
  if(best)put(i,best)});
 /* a thin roster: the freshest two who can go, so a required slot is never left empty */
 empty().forEach(i=>{const l=ownList('p').filter(w=>!w.inj).sort((a,b)=>sta(b)-sta(a));const a=l.find(w=>!used.has(w.id))||l[0];const o=a&&(l.find(w=>w.id!==a.id&&!used.has(w.id))||l.find(w=>w.id!==a.id));if(a&&o)put(i,[[a.id],[o.id]])});
 /* promos: the best talkers not already in a promo. v473: ranked the way promos actually land (promoEst's weights, unrounded:
    mic counts more than popularity, and a Motormouth talks like +8 mic), from the whole healthy roster — a promo costs no
    stamina since v392, so being in a match tonight doesn't rule anyone out — and always a Backstage Vignette, the solo
    promo that rates best (about +0.1★ over a Callout at every mic level in a quiet-promo sweep) */
 const exP=new Set();c.forEach(sl=>{if(sl.k==='promo'&&sl.d){exP.add(sl.d.a);if(sl.d.b)exP.add(sl.d.b)}});
 const talk=w=>w.mic+(hasT(w,'mouth')?8:0);/* v626: promos rate on Mic, not popularity */
 c.forEach(sl=>{if(sl.d||sl.k!=='promo'||sl.opt)return;const A=ownList('p').filter(w=>!w.inj&&!exP.has(w.id)).sort((a,b)=>talk(b)-talk(a))[0];
  if(!A)return;sl.d={type:'vignette',a:A.id,b:null,played:false};exP.add(A.id)});
 return c}
/* the old assistant: books like a sharp rival (stips, finishes, run-ins, the title challenge). Kept for the balance
   sweep's "engaged booker" bot, so tuning can check that a hands-on GM clearly beats Suggest the rest. */
function suggestCardEngaged(){const sh=curShow();const c=JSON.parse(JSON.stringify(S.card.p));const used=new Set();
 c.forEach(sl=>{if(!sl.d)return;if(sl.k==='match')sl.d.sides.flat().forEach(id=>id&&used.add(id));if(sl.k==='promo'){used.add(sl.d.a);if(sl.d.b)used.add(sl.d.b)}if(sl.k==='chal'&&sl.d.c)used.add(sl.d.c);if(sl.k==='xo')used.add(sl.d.a)});
 /* a Rumble or ladder field you haven't filled: Suggest tops it up with the best free entrants */
 c.forEach(sl=>{if(sl.k==='match'&&sl.d&&isSp(sl.d))spTopUp('p',sl.d,used)});
 const gen=autoBook('p',sh,[...used],{smart:1});const ms=gen.filter(x=>x.k==='match'&&x.d),ps=gen.filter(x=>x.k==='promo'&&x.d);
 const exP=new Set();c.forEach(sl=>{if(sl.k==='promo'&&sl.d){exP.add(sl.d.a);if(sl.d.b)exP.add(sl.d.b)}});
 /* v168: when some slots are already taken (a Rumble, a ladder match, a promised or tournament match), the assistant generates
  more matches than it has room for — keep the best ones (it used to keep the first ones, which dropped its strongest matches),
  put the best of them nearest the main event and the next best up front */
 {const empty=c.map((sl,i)=>sl.k==='match'&&!sl.d&&!sl.opt?i:-1).filter(i=>i>=0);if(ms.length&&empty.length){const sc=new Map(ms.map(x=>[x,rateMatch(x.d,{ppv:sh.ppv,preview:true}).raw]));
  const keep=ms.slice().sort((a,b)=>sc.get(b)-sc.get(a)).slice(0,empty.length).sort((a,b)=>sc.get(a)-sc.get(b));
  const order=keep.length>=3?[keep[keep.length-2]].concat(keep.slice(0,-2),[keep[keep.length-1]]):keep;ms.splice(0,ms.length,...order)}}
 c.forEach(sl=>{if(sl.d)return;if(sl.k==='match'){if(sl.opt)return;const x=ms.shift();if(x)sl.d=x.d}
  else if(sl.k==='promo'){if(sl.opt&&sh.ppv)return;let x=ps.shift();while(x&&(exP.has(x.d.a)||x.d.b&&exP.has(x.d.b)))x=ps.shift();const p=x?x.d:autoPromo('p',exP);if(p){delete p.res;p.played=false;sl.d=p;exP.add(p.a);if(p.b)exP.add(p.b)}}
  else if(sl.k==='xo'){const x=xoAuto('p',used,1)[0];if(x)sl.d=x}});
 /* put the strongest match last and a strong one first */
 return c}
function suggestFill(){if(mpLocked())return;if(tourPendingList().length)return openTourPick(tourPendingList()[0]);const before=S.card.p.filter(slotFull).length;S.card.p=suggestCard();const n=S.card.p.filter(slotFull).length-before;save();render();toast(n?`✨ Booked ${n} segment${n>1?'s':''} — the best matches on paper. Promises, title defenses, feuds and requests are up to you.`:'Nothing left to fill.')}
/* what Clear card and a segment's own clear button may empty: anything booked except promised, tournament, Royal Rumble and Money in the Bank matches */
function slotClearable(sl){return !!(sl&&sl.d&&!(sl.k==='match'&&(sl.d.tour||sl.d.sp||promiseOf(sl.d))))}
function clearCard(){if(mpLocked()||!S.card.p.some(slotClearable))return;if(!confirm('Clear everything on this card except promised, tournament, Royal Rumble and Money in the Bank matches?'))return;
 S.card.p.forEach(sl=>{if(slotClearable(sl))sl.d=null});save();render()}


/* ===================== SEASON SCORING ===================== */
/* v401: each season's fan war is decided by total audience (fanWar). It used to be fans gained that season, but since the fan engine
   (v399–v400) a big audience costs you every week — casuals tune out and underserved crowds switch shows in proportion to what you
   have — so holding a lead is the work, and counting only gains punished whoever had built one. fanGain stays for display. */
const fanWar=b=>Math.round(S.fans[b]||0);
const fanGain=b=>Math.round((S.fans[b]||0)-((S.fans0&&S.fans0[b])!=null?S.fans0[b]:250000));
function seasonStart(){S.fans0={};brands().forEach(b=>S.fans0[b]=S.fans[b]);{const old=S.tvdeal||{};S.tvdeal={};brands().forEach(b=>S.tvdeal[b]=tvIncome(typeof fbAud==='function'?fbAud(b,'tv'):S.fans[b]));const b0=brands()[0];if(old[b0]!=null&&old[b0]!==S.tvdeal[b0])news(`📺 New TV deals for Season ${S.season}: ${brands().map(b=>`${nameOf(b)} ${moSal(S.tvdeal[b])}`).join(', ')}.`)}Object.values(S.w).forEach(w=>{w.pop0=w.pop;w.w0=w.w||0;w.l0=w.l||0});S.tagW={};S.bestP=null;S.mand={};S.aiShot=null}
function seasonMigrate(st){if(!st||!st.w||st.v80)return;st.v80=1;const S0=S;S=st;try{
 if(!st.fans0){st.fans0={};for(const b in st.fans)st.fans0[b]=st.season===1?250000:st.fans[b]}
 if(st.phase==='season'&&!st.mand)mandTick();
 if(st.phase==='over'&&!st.awards){st.awards=seasonAwards();st.offs=offseasonPlan()}
 /* a save sitting on Forbidden Door week was dealt a TV card before it became a PPV: deal the PPV card */
 if(st.phase==='season'&&!ON()&&st.week===FD_WEEK&&st.card&&st.card.p&&!st.card.p.some(sl=>sl.k==='xo')){st.card={p:newCard().p,ai:null}}
 }finally{S=S0}}

/* ===================== AWARDS & THE OFFSEASON ===================== */
/* veterans' birth years, so the clock catches up with them over a long save */
const BORN={'billy-gunn':1963,'dustin-rhodes':1969,'chris-jericho':1970,'christian-cage':1973,'adam-copeland':1973,'shelton-benjamin':1975,'tomohiro-ishii':1975,'lance-archer':1977,'samoa-joe':1979,'claudio-castagnoli':1980,'kofi-kingston':1981,'eddie-kingston':1981,'kota-ibushi':1982,'rocky-romero':1982,'kenny-omega':1983,'roderick-strong':1983,'mark-briscoe':1984,'orange-cassidy':1984,'brian-cage':1984,'jon-moxley':1985,'jay-lethal':1985,'matt-jackson':1985,'tommaso-ciampa':1985,'serena-deeb':1986,'thunder-rosa':1986,'austin-creed':1986,'kazuchika-okada':1987,'hikaru-shida':1987};
const ageOf=(w,season)=>S&&S.as?null:BORN[w.id]?2026+(season||S.season)-1-BORN[w.id]:null;
function retireOdds(w){const a=ageOf(w);if(a==null)return 0;const d=durOf(w);let p=a>=55?.3:a>=50?.15:a>=46?.06:a>=42?.015:0;if(d<45)p*=1.5;return Math.min(.6,p)}
function seasonAwards(){const all=Object.values(S.w).filter(w=>w.own);const sc=w=>(w.pop-(w.pop0||w.pop))*1.2+((w.w||0)-(w.w0||0))*.8-((w.l||0)-(w.l0||0))*.3+(isChamp(w.id)?6:0)+w.pop*.15;
 const top=(l,f)=>l.slice().sort((a,b)=>f(b)-f(a))[0];const A=[];const add=(t,i,w,why)=>{if(w)A.push({t,i,id:w.id,own:w.own,why})};
 const m=top(all.filter(w=>w.g==='M'),sc),f=top(all.filter(w=>w.g==='F'),sc);
 add('Wrestler of the Year','🏅',m,m&&`${(m.w||0)-(m.w0||0)}–${(m.l||0)-(m.l0||0)} this season, popularity ${Math.round(m.pop)}`);
 add("Women's Wrestler of the Year",'🏅',f,f&&`${(f.w||0)-(f.w0||0)}–${(f.l||0)-(f.l0||0)} this season, popularity ${Math.round(f.pop)}`);
 const br=top(all,w=>w.pop-(w.pop0||w.pop));if(br&&br.pop-(br.pop0||br.pop)>=5)add('Breakout Star','🚀',br,`+${Math.round(br.pop-br.pop0)} popularity`);
 const rk=top(all.filter(w=>w.rookie&&w.ring>=45),w=>w.pop-(w.pop0||w.pop)+w.ring*.1);if(rk)add('Rookie of the Year','🌱',rk,`In-ring ${Math.round(rk.ring)}, popularity ${Math.round(rk.pop)}`);
 const tg=Object.entries(S.tagW||{}).sort((a,b)=>b[1]-a[1])[0];
 let feud=null;(S.fha||[]).filter(f=>f.s===S.season).forEach(f=>{const pk=Math.max(0,...f.l.map(x=>x.h||0));if(!feud||pk>feud.pk)feud={a:f.a,b:f.b,pk,how:f.how}});for(const k in S.heat){if(!feud||S.heat[k]>feud.pk){const [a,b]=k.split('|');feud={a,b,pk:S.heat[k],how:'Still going'}}}
 return {s:S.season,list:A,motY:S.best,poty:S.bestP||null,tag:tg&&tg[1]>=3?{ids:tg[0].split('|'),n:tg[1]}:null,feud:feud&&S.w[feud.a]&&S.w[feud.b]?feud:null}}
/* what the offseason will bring: decided when the season ends, so the GM can see it coming */
function offseasonPlan(){const ret=[],dec=[],call=[];
 Object.values(S.w).forEach(w=>{const a=ageOf(w,S.season+1);if(a==null)return;if(Math.random()<retireOdds(w))ret.push(w.id);else if(a>=40)dec.push({id:w.id,d:a>=50?3:a>=45?2:1})});
 Object.values(S.w).forEach(w=>{if(w.own&&w.rookie&&w.ring>=60)call.push(w.id)});
 return {ret,dec,call}}
function offseasonApply(notes){const o=S.offs||{ret:[],dec:[],call:[]};const A=S.awards;
 if(A){A.list.forEach(x=>{const w=S.w[x.id];if(w){w.pop=clamp(w.pop+2,1,100);w.mor=clamp(w.mor+10,0,100)}});(S.hof=S.hof||[]).push({s:A.s,l:A.list.map(x=>({t:x.t,n:S.w[x.id]?S.w[x.id].name:'?'}))})}
 o.dec.forEach(x=>{const w=S.w[x.id];if(!w)return;w.ring=Math.max(40,w.ring-x.d)});
 o.call.forEach(id=>{const w=S.w[id];if(!w||!w.own)return;w.rookie=false;w.pop=clamp(w.pop+6,1,100);w.mor=clamp(w.mor+10,0,100);w.deb=AW();news(`📣 ${w.name} has been called up from developmental — expect a big debut.`)});
 o.ret.forEach(id=>{const w=S.w[id];if(!w)return;const n=`🎖️ ${w.name} has retired. Thank you for the memories.`;news(n);(S.retired=S.retired||[]).push({n:w.name,s:S.season});purgeW(id)});
 S.offs=null;S.awards=null}
/* remove a wrestler from the world entirely (retirement), cleaning up everything that points at them */
function purgeW(id){const st=S;if(!st.w[id])return;Object.values(st.titles||{}).forEach(t=>{if(t.holders.includes(id)){t.holders=[];news(`🏆 The ${t.n} title has been vacated.`)}});
 delete st.w[id];(st.teams||[]).forEach(t=>t.m=t.m.filter(x=>x!==id));['heat','chem','mh','mhx','ph','pht','fs','fh','rin','h2h','beef'].forEach(k=>{if(st[k])for(const x in st[k])if(x.split('|').includes(id))delete st[k][x]});
 if(st.fa)delete st.fa[id];st.training=(st.training||[]).filter(t=>t.id!==id);st.promises=(st.promises||[]).filter(p=>p.a!==id&&p.b!==id);if(st.priv)for(const k in st.priv){const x=st.priv[k];if(x){if(x.training)x.training=x.training.filter(t=>t.id!==id);if(x.promises)x.promises=x.promises.filter(p=>p.a!==id&&p.b!==id);if(x.crisis&&(x.crisis.a===id||x.crisis.b===id))x.crisis=null}}
 if(st.crisis&&(st.crisis.a===id||st.crisis.b===id))st.crisis=null;if(st.fha)st.fha=st.fha.filter(f=>f.a!==id&&f.b!==id)}
function awardsHtml(){const A=S.awards;if(!A)return '';const nm=id=>S.w[id]?esc(S.w[id].name):'?';const mark=b=>b?`<span class="tg ${b==='p'?'good':''}">${b==='p'?'You':esc(nameOf(b))}</span>`:'';
 return `<div class="card"><div class="h small">🏆 Season ${A.s} awards</div>${A.list.map(x=>`<div class="row sb" style="margin:6px 0"><span>${x.i} <span class="muted tiny">${esc(x.t)}</span><br><b>${nm(x.id)}</b> ${mark(x.own)}<br><span class="muted tiny">${esc(x.why||'')}</span></span></div>`).join('')}
 ${A.tag?`<div style="margin:6px 0">🤝 <span class="muted tiny">Tag Team of the Year</span><br><b>${A.tag.ids.map(nm).join(' & ')}</b> <span class="muted tiny">· ${A.tag.n} wins together</span></div>`:''}
 ${A.feud?`<div style="margin:6px 0">🔥 <span class="muted tiny">Feud of the Year</span><br><b>${nm(A.feud.a)} vs ${nm(A.feud.b)}</b> <span class="muted tiny">· peaked at ${Math.round(A.feud.pk)} heat · ${esc(A.feud.how)}</span></div>`:''}
 ${A.motY?`<div style="margin:6px 0">⭐ <span class="muted tiny">Match of the Year</span><br>${esc(A.motY.t)} <span class="stars">${stars(A.motY.s)}</span></div>`:''}
 ${A.poty?`<div style="margin:6px 0">🎤 <span class="muted tiny">Promo of the Year</span><br>${esc(A.poty.t)} <span class="stars">${stars(A.poty.s)}</span></div>`:''}
 <div class="muted tiny">Award winners start next season with a popularity and morale boost.</div></div>`}
function offseasonHtml(){const o=S.offs;if(!o)return '';const nm=id=>S.w[id]?esc(S.w[id].name):'?';const own=id=>S.w[id]&&S.w[id].own;
 const exp=ownList('p').filter(w=>w.con<=10).sort((a,b)=>a.con-b.con);
 const ret=o.ret.filter(id=>S.w[id]);const dec=o.dec.filter(x=>S.w[x.id]&&own(x.id)==='p');const call=o.call.filter(id=>own(id)==='p');
 return `<div class="card"><div class="h small">📋 The offseason</div>
 ${ret.length?`<div class="mur"><div class="muh">🎖️ Retirements</div>${ret.map(id=>`<div class="tiny">${nm(id)} <span class="muted">(age ${ageOf(S.w[id],S.season+1)}${own(id)?' · '+esc(nameOf(own(id))):''})</span> is hanging up the boots.</div>`).join('')}</div>`:''}
 ${dec.length?`<div class="mur"><div class="muh">⏳ Father Time</div>${dec.map(x=>`<div class="tiny">${nm(x.id)} loses ${x.d} in-ring (age ${ageOf(S.w[x.id],S.season+1)}).</div>`).join('')}</div>`:''}
 ${call.length?`<div class="mur"><div class="muh">📣 Called up from developmental</div>${call.map(id=>`<div class="tiny">${nm(id)} — debut buzz and a popularity bump next season.</div>`).join('')}</div>`:''}
 <div class="mur"><div class="muh">✍️ Contracts expiring soon</div>${exp.length?exp.map(w=>`<div class="row sb" style="margin:4px 0"><span class="tiny"><b>${esc(w.name)}</b> · ${Math.max(0,w.con)} wk${w.con===1?'':'s'} left · asks ${moSal(askSal(w))} · ${typeof roomAfter==='function'?roomAfter(askSal(w)-sal(w)):''}</span><button class="mini" onclick="resign('${w.id}')">Re-sign ${money(resignCost(w))}</button></div>`).join(''):(ownList('p').length<Math.round(((S.draft&&S.draft.rounds)||24)*.75)?`<div class="tiny bad">No deals ending — but your roster is down to ${ownList('p').length}. Sign free agents before the new season.</div>`:'<div class="tiny muted">Nobody — your roster is locked up.</div>')}</div>
 ${!ret.length&&!dec.length&&!call.length?'<div class="tiny muted">A quiet offseason: no retirements or call-ups this year.</div>':''}</div>`}

/* ===================== PICK YOUR OWN FIELD ===================== */
/* the GM chooses the four entrants (and, for a knockout, the seeding) from three weeks out until the first matches air */
function tourCanPick(k){const D=TOURS[k];if(!D||!S||S.phase!=='season')return false;const first=tourFirst(D);const t=tourState('p',k);
 return S.week>=first-3&&S.week<=first&&!t.res.length}
let TP=null;
/* what a wrestler is already down for, so the field can be picked around your plans */
function tpPlans(w){const out=[];
 const on=((S.card&&S.card.p)||[]).map((sl,i)=>{if(!sl.d||sl.k!=='match'||sl.d.tour&&sl.d.tour.k===TP.k||!(sl.d.sides||[]).flat().includes(w.id))return '';return `On tonight's card: ${esc(vsLine(sl.d))}`}).filter(Boolean);
 let l=[];try{const own=TOURS[TP.k];l=wCommit(w).filter(x=>x.i!=='🏆'&&!(x.tour&&x.t.includes('In the '+own.n+(tourState('p',TP.k).lock?' ·':' field'))))}catch(e){}
 return on.concat(l.map(x=>`${x.i} ${x.t}`))}
/* first-week matches for a field, in the order they're listed on the preview */
function tpRound(k,ent){const D=TOURS[k];return (D.rr?RR4[0]:[[0,3],[1,2]]).map(([i,j],n)=>tourMatch({k,id:`${k}:${S.season}:${D.rr?'Block':'Semi'}:${D.rr?S.week*10+n:n}`,lab:D.rr?'Block':'Semi-final',a:ent[i],b:ent[j]}))}
/* where those matches go on this week's card: open slots first, then your ordinary matches (earliest first, so the main event
   goes last), and a promised match only when nothing else is left. Specials, other tournaments and promos stay put. */
function tourSlots(k,n){const c=S.card.p;const rank=i=>{const d=c[i].d;if(!d||d.tour&&d.tour.k===k)return 0;if(d.tour||d.sp)return 9;return promiseOf(d)?2:1};
 return c.map((sl,i)=>sl.k==='match'&&!sl.opt?i:-1).filter(i=>i>=0&&rank(i)<9).sort((a,b)=>rank(a)-rank(b)||(rank(a)===0?b-a:a-b)).slice(0,n)}
function tpPreview(){const ms=tpRound(TP.k,TP.sel);const slots=tourSlots(TP.k,ms.length);const c=S.card.p;
 const out=slots.map(i=>c[i].d).filter(d=>d&&!(d.tour&&d.tour.k===TP.k));
 const kept=c.filter((sl,i)=>sl.k==='match'&&sl.d&&!slots.includes(i)&&!(sl.d.tour&&sl.d.tour.k===TP.k)).flatMap(sl=>(sl.d.sides||[]).flat());
 const twice=TP.sel.filter(id=>kept.includes(id)&&ms.some(m=>m.sides.flat().includes(id))).map(id=>esc(S.w[id].name));
 return `<div class="tbnow tpprev"><div class="tbl">Goes on tonight's card</div>${ms.map(m=>`<div><b>${esc(vsLine(m))}</b></div>`).join('')}${out.map(d=>{const pr=promiseOf(d);return `<div class="${pr?'bad':'warn'} tpcut">Takes the place of ${esc(vsLine(d))}${pr?` — a ${pr.kind==='contract'?'contracted':'promised'} match. Skipping it costs fans and morale.`:'.'}</div>`}).join('')}${twice.length?`<div class="warn tpcut">Wrestling twice tonight: ${twice.join(', ')}.</div>`:''}</div>`}
/* the picker (v821): the bracket (or block) on top with a spot per entrant and the quality of every match it makes, the roster
   below. Tap a spot, then a wrestler; each wrestler shows how they'd match up with whoever that spot faces. */
/* the tournament sheet (Book's checklist, Go live and Suggest the rest open it in a tournament's first week): the same bracket as
   Home, plus what tonight's first-round matches would take off the card */
function openTourPick(k){if(mpLocked())return;if(!tourCanPick(k))return toast('That field is already set.');const D=TOURS[k];const t=tourState('p',k);
 const pend=tourPending(k);const f=tourField(k);TP={k,sel:f.slice(),at:null};const now=S.week===tourFirst(D)&&!!(S.card&&S.card.p);
 openModal(`<div class="tphd"><div class="h mhd">${D.i} ${esc(D.n)}</div><div class="tiny muted">${esc(D.rr?`Round robin · weeks ${D.rr[0]}–${D.rr[2]}`:`Knockout · semi-finals week ${D.semi}`)}</div></div>
 <div class="card tourbox tpsheet">${tourEditBody(k,1)}</div>${pend&&now&&f.every(Boolean)?tpPreview():''}
 ${pend?`<button class="btn" ${f.every(Boolean)?'':'disabled'} onclick="tourLockAuto('${k}')">Lock in these four</button><button class="btn ghost" onclick="tpLater()">Decide later</button>`:`<button class="btn" onclick="TP=null;closeModal();render()">Done</button>`}`)}
/* who a spot faces, in the order the matches come */
function tpFoes(k,at){const D=TOURS[k];if(D.rr)return [0,1,2,3].filter(j=>j!==at);return [[0,3],[1,2]].map(p=>p[0]===at?p[1]:p[1]===at?p[0]:-1).filter(j=>j>=0)}
function tpShow(k,w){return {ppv:!!PPVS[w]}}
/* the read on one pairing: the same pips the card table shows */
function tpRead(k,a,b,w){try{if(!a||!b||!S.w[a]||!S.w[b])return null;const m=tourMatch({k,id:`${k}:${S.season}:pv:${a}:${b}`,lab:'Block',a,b});const x=mdOf(m,tpShow(k,w));
 if(!x||x.sq||!x.p)return null;return {p:x.p,s:x.r&&x.r.stars||0}}catch(e){return null}}
function tpPips(x,short){if(!x)return `<span class="tpq muted tiny">${short?'':'Fill both spots to see the match'}</span>`;
 return `<span class="tpq">${[['Basics',x.p.basics],['Story',x.p.story],['Spectacle',x.p.big],['Star power',x.p.star]].slice(0,short?2:4).map(([n,v])=>`<span>${n}${segH(v)}</span>`).join('')}</span>`}
/* the rest of the tournament after the first round, from a field in seed order: the final for a knockout, every block week for a round robin */
const tlast=id=>id&&S.w[id]?S.w[id].name.split(' ').slice(-1)[0]:'?';
function tourFinalBox(k,f){const D=TOURS[k];const who=D.rr?['1st in the block','2nd in the block']:[`Winner of ${tlast(f[0])} / ${tlast(f[3])}`,`Winner of ${tlast(f[1])} / ${tlast(f[2])}`];
 return `<div class="tparrow" aria-hidden="true">▼</div><div class="tpfinal"><div class="tbl">Final · ${esc(tourWkName(D.final))}</div><div class="tpfm"><span>${esc(who[0])}</span><i>vs</i><span>${esc(who[1])}</span></div>${!D.rr&&f.every(Boolean)?(()=>{/* you pick who advances, so the final can be any of four pairings: show the best one on paper */
  const best=[[0,1],[0,2],[3,1],[3,2]].map(([a,b])=>({a:f[a],b:f[b],x:tpRead(k,f[a],f[b],D.final)})).filter(o=>o.x).sort((p,q)=>q.x.s-p.x.s)[0];
  return best?`<div class="tpbest"><span class="tiny muted">Best final on paper: <b>${esc(tlast(best.a))} vs ${esc(tlast(best.b))}</b></span>${tpPips(best.x,false)}</div>`:''})():''}<div class="tbprize">🏆 ${esc(tourPrizeTxt('p',k))}</div></div>`}
function tourRRWeeks(k,f){const D=TOURS[k];return `<div class="tpsched">${D.rr.map((w,n)=>`<div class="tpwk"><div class="tbl">Week ${w}${w===S.week?' · tonight':''}</div>${RR4[n].map(([i,j])=>`<div class="tpm"><span>${f[i]&&S.w[f[i]]?esc(S.w[f[i]].name):'?'} <i>vs</i> ${f[j]&&S.w[f[j]]?esc(S.w[f[j]].name):'?'}</span>${tpPips(tpRead(k,f[i],f[j],w),false)}</div>`).join('')}</div>`).join('')}</div>`}
function tourSpotBtn(k,j,id,on,act){const D=TOURS[k];const w=id&&S.w[id];
 return `<button class="tpspot ${on?'on':''} ${w?'':'empty'}" ${act?`onclick="${act}"`:'disabled'} aria-pressed="${on}" aria-label="${D.rr?'Entrant':'Seed #'+(j+1)}${w?': '+esc(w.name)+(act?', tap to change':''):''}">${w?`${face(w)}<span class="tpsn"><b class="${w.al==='f'?'face':'heel'}">${esc(w.name)}</b><small>Ring ${Math.round(w.ring)} · Pop ${Math.round(w.pop)}</small></span>`:`<span class="tpsn"><b>+</b><small>${D.rr?'Entrant':'Seed #'+(j+1)}</small></span>`}${D.rr?'':`<i class="tpseed">#${j+1}</i>`}</button>`}
function renderTourPick(){const D=TOURS[TP.k];const now=S.week===tourFirst(D)&&!!(S.card&&S.card.p);const ct=D.title&&S.titles[D.title];const pz=tourPz('p',TP.k);
 const at=TP.at;const foes=tpFoes(TP.k,at).map(j=>TP.sel[j]).filter(Boolean);const fw=D.rr?D.rr[0]:D.semi;
 const l=ownList('p').filter(w=>w.g===D.g).map(w=>{const rs=foes.filter(f=>f!==w.id).map(f=>tpRead(TP.k,w.id,f,fw)).filter(Boolean);
   const avg=rs.length?{p:{basics:rs.reduce((a,x)=>a+x.p.basics,0)/rs.length,story:rs.reduce((a,x)=>a+x.p.story,0)/rs.length},s:rs.reduce((a,x)=>a+x.s,0)/rs.length}:null;return {w,avg}})
  .sort((a,b)=>(a.w.inj?1:0)-(b.w.inj?1:0)||(b.avg?b.avg.s:-9)-(a.avg?a.avg.s:-9)||(b.w.pop+b.w.ring)-(a.w.pop+a.w.ring));
 const fn=foes.filter(f=>S.w[f]).map(f=>S.w[f].name.split(' ').slice(-1)[0]);
 const row=({w,avg})=>{const i=TP.sel.indexOf(w.id);const on=i>=0;const champ=ct&&ct.holders.includes(w.id);const isPz=pz&&pz.holders.includes(w.id);const dis=w.inj||isPz;
  return `<button class="lr tprow ${dis?'out':''} ${on?'in':''}" ${dis?'disabled':''} onclick="tpToggle('${w.id}')">${face(w)}<span class="lrn"><b class="${w.al==='f'?'face':'heel'}">${esc(w.name)}</b><span class="muted tiny">${fgWord(w)} · Ring ${Math.round(w.ring)} · Pop ${Math.round(w.pop)}${champ?` · 🏆 ${esc(ct.n)} champ`:''}${isPz?` · holds the ${esc(pz.n)} title`:''}</span>${!dis&&avg?`<span class="tpvsr tiny"><span class="muted">vs ${esc(fn.join(', '))}</span>${tpPips(avg,true)}</span>`:''}${tpPlans(w).map(x=>`<span class="tiny warn" style="display:block">${x}</span>`).join('')}</span><span class="lrs">${w.inj?'OUT':on?`<b class="gold">${D.rr?'IN':'#'+(i+1)}</b>`:''}</span></button>`};
 if(TP.spot){const cw=TP.sel[at]&&S.w[TP.sel[at]];openModal(`<div class="tphd"><div class="h mhd">${D.i} ${esc(D.n)}</div><div class="tiny muted">${D.rr?'Round robin entrant':`Seed #${at+1}`}${fn.length?` · ${D.rr?'meets':'faces'} ${esc(fn.join(', '))}${D.rr?'':' in the semi-final'}`:''}</div></div>
  ${ct&&ct.holders.length&&S.w[ct.holders[0]]&&S.w[ct.holders[0]].own==='p'?`<div class="tiny muted">Leave your ${esc(ct.n)} champion out and the final isn't for the title.</div>`:''}<div class="tplh tiny muted">Sorted by how they match up. Tap one to put them in${cw?` for ${esc(cw.name)}`:''}${D.rr?'':'; someone already in the field swaps spots'}.</div>
  <div>${l.map(row).join('')}</div><button class="btn ghost" onclick="tpBack()">${cw?`Keep ${esc(cw.name)}`:'Cancel'}</button>`);return}}
/* "Decide later" keeps the prompt from reopening on its own this week; Book's checklist and Go live still bring it up */
let TP_LATER={};
const tpLaterKey=k=>`${S.seed||''}:${S.gm}:${S.season}:${S.week}:${k}`;
function tpLater(){if(TP&&tourPending(TP.k))TP_LATER[tpLaterKey(TP.k)]=1;TP=null;closeModal();render()}
function tourPrompt(){const k=tourPendingList().find(k=>!TP_LATER[tpLaterKey(k)]);if(!k)return false;openTourPick(k);return true}
/* a wrestler goes in the spot you're filling; one already in the field swaps places with whoever is there */
function tpToggle(id){if(!TP)return;let at=TP.at;const i=TP.sel.indexOf(id);if(TP.spot&&i===at)return tpBack();
 if(at==null)at=TP.sel.indexOf(null);if(at<0||at==null){if(i>=0){TP.sel[i]=null;TP.at=i;return renderTourPick()}return toast('Four is a full field. Tap a spot to change who fills it.')}
 if(i===at){TP.sel[at]=null;return renderTourPick()}
 const was=TP.sel[at];TP.sel[at]=id;if(i>=0)TP.sel[i]=was||null;
 if(TP.spot&&TP.sel.every(Boolean))return tpSave();
 const nx=TP.sel.indexOf(null);TP.at=nx>=0?nx:null;renderTourPick()}
/* the four who'd be entered if you changed nothing (the same rule as the first week's auto-entry) */
function tourAutoField(k){const D=TOURS[k];const pz=tourPz('p',k);const champ=pz&&pz.holders[0];const ct=D.title&&S.titles[D.title];const sel=[];
 const th=ct&&ct.holders[0]&&S.w[ct.holders[0]];if(th&&th.own==='p'&&!th.inj&&th.g===D.g)sel.push(th.id);
 ownList('p').filter(w=>w.g===D.g&&!w.inj&&w.id!==champ).sort((x,y)=>(y.pop+y.ring)-(x.pop+x.ring)).forEach(w=>{if(sel.length<4&&!sel.includes(w.id))sel.push(w.id)});
 while(sel.length<4)sel.push(null);return sel}
/* the field as it stands: yours if you picked one, otherwise the four best */
function tourField(k){const t=tourState('p',k);if(t.pick&&t.ent&&t.ent.length===4){const f=t.ent.map(id=>S.w[id]&&S.w[id].own==='p'?id:null);return f}return tourAutoField(k)}
/* take the field shown on Home as it is */
function tourLockAuto(k){if(mpLocked()||!tourCanPick(k))return;const f=tourField(k);if(!f.every(Boolean))return toast('Tap the empty spots to fill the field first.');TP={k,sel:f.slice(),at:null};tpSave()}
/* tap a spot in the Home box: just that spot's choices, and a tap saves the field */
function openTourSpot(k,j,back){if(mpLocked())return;if(!tourCanPick(k))return toast('That field is already set.');TP={k,sel:tourField(k).slice(),at:j,spot:1,back:!!back};renderTourPick()}
/* leave a spot's chooser without changing it: back to the sheet if it came from there */
function tpBack(){const b=TP&&TP.back&&TP.k;TP=null;if(b)return openTourPick(b);closeModal()}
function tpSave(){if(!TP||TP.sel.filter(Boolean).length!==4)return;const k=TP.k,D=TOURS[k],back=TP.back;const t=tourState('p',k);const was=t.pick;t.ent=TP.sel.slice();t.pick=1;t.lock=S.week>=tourFirst(D)?1:0;TP=null;
 const msg=[];if(S.week===tourFirst(D)&&S.card&&S.card.p)msg.push(...tourReslot(k));
 if(!was)news(`${D.i} ${S.gm} set the ${D.n} field: ${t.ent.map(id=>S.w[id].name).join(', ')}.`);save();closeModal();render();if(back)openTourPick(k);toast(`${D.i} ${was?'Field updated':'Field locked in'}.${msg.length?' '+msg.join(' '):''}`)}
/* the first round goes onto this week's card (replacing the old field's matches if the field changed) */
function tourReslot(k){const c=S.card.p;const ms=tourPairs('p').filter(x=>x.k===k).map(tourMatch);const slots=tourSlots(k,ms.length);const msg=[];
 c.forEach(sl=>{if(sl.k==='match'&&sl.d&&sl.d.tour&&sl.d.tour.k===k)sl.d=null});
 /* the earlier slots take the first matches, so the card reads in bracket order */
 slots.sort((a,b)=>a-b);
 slots.forEach((i,n)=>{const old=c[i].d;if(old)msg.push(`${vsLine(old)} came off the card.`);c[i].d=ms[n]});return msg}

/* ===================== WEEKLY BRIEFING (v95) =====================
 briefItems() still gathers the week's sections (contracts, morale, backstage heat, stale feuds, the calendar, the
 market…), and other files add theirs. Since v324 nothing pops up: inbox.js takes the rows that need an answer to the
 office line, attention.js weekPanel() shows the rest on Home as news, and tonight's to-dos are the Book checklist. */
/* v138: contracts kept sneaking up on people, so the countdown now follows you: a Home card, the top of the briefing,
 a 📝 tag on the Book screen and a check before you go live on anyone's last show. */
const CON_SOON=5,CON_STAR=9,CON_URGENT=3;
function conWatch(){return ownList('p').filter(w=>w.con<=CON_SOON||(w.con<=CON_STAR&&w.pop>=70)).sort((a,b)=>a.con-b.con||b.pop-a.pop)}
function conLvl(w){return w.con<=1?'bad':w.con<=CON_URGENT?'warnt':''}
/* v186: one way to say when a deal runs out. con counts shows left including tonight's. */
function conWhen(w){return w.con<=1?'after this show':w.con===2?"after next week's show":`in ${w.con-1} weeks`}
/* what walks out the door with them — said wherever a deal is about to end */
function conStakes(w){const out=[];const ts=titlesOf(w.id);if(ts.length)out.push(`they hold the ${ts.map(t=>t.n).join(' and ')} title${ts.length>1?'s':''} — ${ts.length>1?'they\'re':'it\'s'} vacated if they leave`);
 if(S.mitb&&S.mitb[w.id])out.push('the Money in the Bank briefcase goes with them');
 let hot=null;for(const k in S.heat){if(S.heat[k]<FEUD_PAY)continue;const [a,b]=k.split('|');const o=a===w.id?b:b===w.id?a:null;if(o&&S.w[o]&&S.w[o].own==='p'&&(!hot||S.heat[k]>hot[1]))hot=[o,S.heat[k]]}
 if(hot)out.push(`their feud with ${S.w[hot[0]].name} ends unpaid`);
 return out.length?out.join('; ').replace(/^./,c=>c.toUpperCase())+'.':''}
function conTxt(w){return w.con<=1?'last show':`${Math.max(0,w.con)} wk${w.con===1?'':'s'} left`}
function conTag(w){return `<span class="tg ${conLvl(w)}">⏳ ${conTxt(w)}</span>`}
function conHome(){if(!S||S.phase!=='season')return '';const l=conWatch();if(!l.length)return '';const hot=l.filter(w=>w.con<=CON_URGENT);
 return `<div class="card conbar ${hot.length?'warn':''}"><div class="row sb"><b>✍️ Contract countdown</b><span class="muted tiny">${hot.length?`${hot.length} need${hot.length>1?'':'s'} a deal now`:'Coming up'}</span></div>${(()=>{/* v201: only the deals that need a decision soon; the rest are one tap away */const show=hot.length?hot:l.slice(0,3);const rest=l.length-show.length;
  if(typeof cardsOn==='function'&&cardsOn()&&typeof tcCard==='function')return `<div class="tcrow">${show.map(w=>tcCard(w,{noWear:true,cond:conTxt(w),tab:w.con<=1?'Last show':w.con<=CON_URGENT?'Needs a deal':'',tabc:'must',cls:'tccon',attr:`onclick="dealNegotiate('${w.id}')"`})).join('')}${rest>0?`<button class="tcmore" onclick="openCal()"><b>+${rest}</b>more on the calendar</button>`:''}</div>`;
  return `<div class="conchips">${show.map(w=>`<button class="conchip ${conLvl(w)}" onclick="dealNegotiate('${w.id}')">${esc(w.name)}<b>${conTxt(w)}</b></button>`).join('')}${rest>0?`<button class="conchip" onclick="openCal()">+${rest} more<b>on the calendar</b></button>`:''}</div>`})()}${l.some(w=>w.con<=1)?'<div class="tiny bad" style="margin-top:6px">Anyone on their last show becomes a free agent the moment this show ends — and the rival can sign them.</div>':''}</div>`}
/* Book screen: a one-line reminder while you build the card */
function conBook(){const l=ownList('p').filter(w=>w.con<=CON_URGENT).sort((a,b)=>a.con-b.con);if(!l.length)return '';
 return `<div class="card warn" style="padding:10px 12px"><b>✍️ Contracts ending:</b> ${l.map(w=>`<a href="#" onclick="dealNegotiate('${w.id}');return false" style="color:var(--gold2)">${esc(w.name)}</a> <span class="tg ${conLvl(w)}">${conTxt(w)}</span>`).join(' · ')}</div>`}
/* checked when you go live: anyone whose contract ends tonight. Once you've seen it this week it won't nag again. */
function conGate(){const a=AW();if(!S.conAck||S.conAck.wk!==a)S.conAck={wk:a,ids:[]};const l=ownList('p').filter(w=>w.con<=1&&!S.conAck.ids.includes(w.id));if(!l.length)return false;
 openModal(`<div class="h mhd">Last show on their contract</div><p class="muted" style="margin-top:0">When tonight's show ends, ${l.length>1?'these wrestlers become free agents':'this wrestler becomes a free agent'} unless you re-sign them first.</p>${l.map(w=>{const blk=w.neg&&w.neg.no>a;return `<div class="card warn"><div class="row sb"><span><b>${esc(w.name)}</b> · POP ${Math.round(w.pop)}${isChamp(w.id)?' · 🏆 holds a title':''}<br><span class="muted tiny">${blk?'Walked away from talks — only a re-sign at their price works now':'Wants about '+moSal(askSal(w))}</span></span>${blk?`<button class="mini" onclick="conGateSign('${w.id}')">Re-sign ${money(resignCost(w))}</button>`:`<button class="mini" onclick="closeModal();dealNegotiate('${w.id}')">Negotiate</button>`}</div></div>`}).join('')}
 <button class="btn sec" onclick="S.conAck.ids.push(${l.map(w=>`'${w.id}'`).join(',')});save();closeModal();goLive()">Let ${l.length>1?'them':esc(l[0].name.split(' ')[0])} go · go live</button><button class="btn ghost" onclick="closeModal()">Back</button>`);return true}
function conGateSign(id){resign(id);if(S.w[id]&&S.w[id].own==='p'&&S.w[id].con>1)goLive()}
function briefItems(){const mine=ownList('p');const sec=cdBrief().concat(typeof ocBrief==='function'?ocBrief():[]).concat(typeof pitchBrief==='function'?pitchBrief():[]).concat(typeof dealBrief==='function'?dealBrief():[]);const nm=w=>`<a href="#" onclick="closeModal();showW('${w.id}');return false">${esc(w.name)}</a>`;
 /* contracts — v138: always the first section, a longer runway, and a clear countdown on every name */
 const exp=conWatch();
 if(exp.length){const last=exp.filter(w=>w.con<=1).length;sec.unshift({rep:1,i:'✍️',t:last?`Contracts running out · ${last} on their last show`:'Contracts running out',u:exp.some(w=>w.con<=CON_URGENT),con:1,rows:exp.map(w=>{const blk=w.neg&&w.neg.no>AW();
  return `<div class="row sb brow"><span>${nm(w)} ${conTag(w)}<br><span class="muted tiny">${blk?'Walked away from talks · back at the table week '+wkOf(w.neg.no)+(w.neg.no>AW()+w.con-1?' — too late to negotiate, re-sign at their price':''):'Wants about '+moSal(askSal(w))+(dealWantList(w).length&&w.pop>=58?' plus a say in things':'')+'.'+(typeof negMoodTip==='function'?negMoodTip(w):'')}${w.con<=1?' · <b class="bad">becomes a free agent after this show</b>':''}</span></span>${blk?`<button class="mini" onclick="briefResign('${w.id}')">Re-sign ${money(resignCost(w))}</button>`:`<button class="mini" onclick="closeModal();dealNegotiate('${w.id}')">Negotiate</button>`}</div>`})})}
 /* morale */
 const sad=mine.filter(w=>!w.inj&&w.mor<45).sort((a,b)=>a.mor-b.mor).slice(0,6);
 if(sad.length)sec.push({rep:1,i:'😠',t:'Morale to watch',u:sad.some(w=>w.mor<SIT_MOR),rows:sad.map(w=>`<div class="brow">${nm(w)} · morale <b class="${w.mor<SIT_MOR?'bad':''}">${Math.round(w.mor)}</b><br><span class="muted tiny">${w.mor<SIT_MOR?'Could go off-script in a match — ':''}${w.mor<10?'may demand their release · ':''}a win, a main event spot or a title shot will help</span></div>`)});
 /* real backstage heat */
 const bf=[];for(let i=0;i<mine.length;i++)for(let j=i+1;j<mine.length;j++){const v=beefOf(mine[i].id,mine[j].id);if(v>=25)bf.push([mine[i],mine[j],v])}
 bf.sort((a,b)=>b[2]-a[2]);
 if(bf.length)sec.push({rep:1,i:'☢️',t:'Backstage drama',u:bf.some(x=>x[2]>=BEEF_MIN),rows:bf.slice(0,4).map(([A,B,v])=>`<div class="brow">${nm(A)} & ${nm(B)} · real heat <b class="${v>=BEEF_MIN?'bad':''}">${v}</b><br><span class="muted tiny">${v>=BEEF_MIN?'Putting them in a ring together could turn ugly':'Simmering — keep them apart and it will cool off'}</span></div>`)});
 /* feuds going stale */
 const fs=[];for(const k in S.heat){const f=S.fs&&S.fs[k];const [a,b]=k.split('|');const A=S.w[a],B=S.w[b];if(!f||f.paid||!A||!B||(A.own!=='p'&&B.own!=='p')||S.heat[k]<FEUD_BREW)continue;const age=AW()-f.start;if(f.stale||age>=5)fs.push({A,B,h:S.heat[k],left:8-age,stale:f.stale})}
 if(fs.length){const np=nextPPV();sec.push({rep:1,i:'🥱',t:'Feuds that need a payoff',u:fs.some(x=>x.stale),rows:fs.sort((a,b)=>a.left-b.left).slice(0,5).map(x=>`<div class="brow">${nm(x.A)} vs ${nm(x.B)} · heat <b>${Math.round(x.h)}</b><br><span class="muted tiny">${x.stale?'Already stale and cooling fast':`Goes stale in ${Math.max(1,x.left)} week${x.left===1?'':'s'}`}${x.stale?' — blow it off on TV, freshen it with a gimmick match'+(np&&x.h>=FEUD_PAY?`, or end it at ${esc(np.n)}${np.in?` (${np.in} wk${np.in===1?'':'s'})`:' (this week)'}`:''):np?(x.h>=FEUD_PAY?` — blow it off at ${esc(np.n)}${np.in?` (${np.in} wk${np.in===1?'':'s'})`:' (this week)'}`:` — build it past 35 to end it at ${esc(np.n)}, or keep it fresh with a gimmick match`):''}</span></div>`)})}
 /* calendar */
 const cal=[];{const l=cdLeft();if(l!=null&&S.w[S.cdown.a])cal.push(`⏳ The countdown from ${esc(S.w[S.cdown.a].name)}'s promo hits zero ${l?`in <b>${l} week${l>1?'s':''}</b>`:'<b>after this show</b>'}`)}const np=nextPPV();if(np)cal.push(`📅 <b>${esc(np.n)}</b> ${np.in?`in ${np.in} week${np.in===1?'':'s'}`:'is <b>this week</b>'}`);
 for(const k in TOURS){const D=TOURS[k];const first=tourFirst(D);const d=first-S.week;if(d>=0&&d<=3)cal.push(`${D.i} <b>${esc(D.n)}</b> ${d?`starts in ${d} week${d===1?'':'s'} — pick your field`:'starts <b>this week</b>'}`);else if(S.week>first&&S.week<=D.final)cal.push(`${D.i} <b>${esc(D.n)}</b> is under way${S.week===D.final?' — the final is this week':''}`)}
 const vac=Object.values(S.titles).filter(t=>!t.holders.length&&t.br==='p');if(vac.length)cal.push(`👑 Yours to crown: ${vac.map(t=>esc(t.n)).join(', ')}`);
 mine.filter(w=>w.inj).sort((a,b)=>a.inj-b.inj).slice(0,5).forEach(w=>cal.push(`🚑 ${nm(w)} ${w.rein?'is retraining':w.susp?'is suspended':'is injured'} — back in ${w.inj} week${w.inj===1?'':'s'}`));
 if(cal.length)sec.push({i:'🗓️',t:'On the calendar',rows:cal.map(x=>`<div class="brow">${x}</div>`)});
 /* health */
 const inj=mine.filter(w=>w.inj).sort((a,b)=>a.inj-b.inj);const tired=mine.filter(w=>!w.inj&&w.fat>=FAT_RISK);
 if(inj.length||tired.length)sec.push({rep:1,i:'🚑',t:'Health',rows:inj.map(w=>`<div class="brow">${nm(w)} · ${w.rein?'retraining':w.susp?'suspended':'injured'} — back in ${w.inj} week${w.inj===1?'':'s'}</div>`).concat(tired.map(w=>`<div class="brow">${nm(w)} · 🔋 exhausted — rest them or risk an injury</div>`))});
 /* free agents leaving */
 const fa=Object.values(S.w).filter(w=>onMarket(w)&&!w.cw&&faLeft(w)===1&&w.pop>=55).sort((a,b)=>b.pop-a.pop).slice(0,4);
 if(fa.length)sec.push({rep:1,i:'🆕',t:'Last week to sign',rows:fa.map(w=>`<div class="brow">${nm(w)} · POP ${Math.round(w.pop)} · signs for ${money(signCost(w))}</div>`)});
 return sec}
/* v324: the briefing is the "This week" panel on Home (attention.js weekPanel) — no pop-up. Anything that used to
   reopen the briefing after a decision now lands back on Home with the panel in view. */
function openBrief(){if(!S||S.phase!=='season')return;const m=document.getElementById('modal');if(m&&!m.classList.contains('hidden'))closeModal();
 if(typeof tab!=='undefined'&&tab!=='home')go('home');else render();setTimeout(()=>{const p=document.getElementById('wkp');if(p&&p.scrollIntoView)try{p.scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}},80)}
function briefResign(id){resign(id);openBrief()}
/* show it once per week, the first time Home is on screen with nothing else open */
/* v324: nothing pops up any more — the office line forms on its own (inbox.js) and the briefing is a panel on Home */
function briefAuto(){}

/* v111: star ratings were recalibrated (a solid show is ~3½★ now, 5★ is rare) and fan growth slows as a company gets big */
function starMigrate(st){if(!st||!st.w||st.v111)return;st.v111=1;if(st.phase!=='season'&&st.phase!=='over')return;const S0=S;S=st;try{news('📏 Star ratings have been recalibrated: a solid show now rates about 3½★, a great one 4★ and up, and 5★ is rare. Fan growth also slows as your company gets bigger.')}finally{S=S0}}

/* ===================== v113: THE ROLLING CALENDAR ===================== */
/* Seasons used to be 24 weeks (WrestleDream → All In). A save in progress keeps its place in the PPV cycle:
   its next PPV stays its next PPV (at most 3 weeks out), the absolute week count carries on unbroken, and any
   promise, mandate or rival title shot booked for a week moves with it. */
const OLD_PPVS={3:'WrestleDream',7:'Full Gear',11:'Worlds End',15:'Revolution',20:'Double or Nothing',22:'Forbidden Door',24:'All In'};
/* the v113 calendar these old saves were mapped onto (v168 renamed the PPVs but kept the weeks) */
const CAL2_PPVS={4:'Revolution',8:'Dynasty',12:'Double or Nothing',16:'Forbidden Door',20:'Redemption',24:'All In',28:'All Out',32:'WrestleDream',36:'Full Gear',40:'Worlds End'};
function calMapWeek(w){if(w>OLD_SEASON)return SEASON+(w-OLD_SEASON);if(w<1)return w;
 let x=w;while(x<=OLD_SEASON&&!OLD_PPVS[x])x++;const nw=+Object.keys(CAL2_PPVS).find(k=>CAL2_PPVS[k]===OLD_PPVS[x]);return nw-Math.min(x-w,3)}
function calMigrate(st){if(!st||!st.w||st.cal2)return;st.cal2=1;if(st.awb==null)st.awb=(st.season-1)*OLD_SEASON;
 if(st.phase!=='season'&&st.phase!=='over')return;const w0=st.week;const nw=st.phase==='over'?SEASON+1:calMapWeek(w0);
 st.awb+=w0-nw;st.week=nw;const mv=p=>{if(p&&typeof p.week==='number')p.week=calMapWeek(p.week)};
 (st.promises||[]).forEach(mv);if(st.priv)for(const k in st.priv)if(st.priv[k])(st.priv[k].promises||[]).forEach(mv);
 if(st.mand)for(const b in st.mand){const m=st.mand[b];if(m&&typeof m.due==='number')m.due=calMapWeek(m.due)}
 if(st.aiShot)mv(st.aiShot);
 const S0=S;S=st;try{news(`📅 New calendar: the year now runs ${PPVS[4]} → ${PPVS[SEASON]} with a PPV every 4 weeks. All In is the midyear supershow, and the season (awards and offseason) wraps after ${PPVS[SEASON]}. ${st.phase==='season'?`You're now in week ${nw} of ${SEASON}${(()=>{const n=nextPPV();return n?` — next up: ${n.n}${n.in?` in ${n.in} week${n.in>1?'s':''}`:' (this week)'}`:''})()}.`:''}`)}finally{S=S0}}

/* ===================== THE COUNTDOWN (v138) =====================
 The "countdown clock" promo twist now goes somewhere. A clock appears on the big screen during one of your solo
 promos and counts down for CD_WKS weeks (it shows in the This week panel). When it hits zero, a real free agent from the other
 side of the face/heel line debuts and goes after the wrestler who had the mic — instant heat — and you get first
 dibs on signing them that week at a discount. The more the promo hyped the clock, the bigger the debut.
 If you or the rival sign them before the clock runs out, the debut happens anyway — for whoever signed them. */
const CD_WKS=3,CD_GAP=10;
function cdCand(A){if(!A||!S||S.cdown||(S.cdLast&&AW()-S.cdLast<CD_GAP))return null;const mx=S.myst&&S.myst.x;
 const l=Object.values(S.w).filter(w=>!w.own&&!w.cw&&!w.rookie&&!w.inj&&w.id!==mx&&w.al!==A.al&&w.pop>=55&&!(typeof onMarket==='function'&&!onMarket(w))).sort((a,b)=>b.pop-a.pop).slice(0,8);return l.length?pick(l):null}
function cdStart(x,a,h,notes){if(S.cdown||!S.w[x]||!S.w[a])return;S.cdown={x,a,h:Math.max(0,Math.min(3,h||0)),at:AW(),due:AW()+CD_WKS};if(S.fa)S.fa[x]=Math.max(S.fa[x]||0,AW()+CD_WKS+1);
 const n=`⏳ A countdown clock appeared during ${S.w[a].name}'s promo — it hits zero in ${CD_WKS} weeks. Who is it for?`;news(n);notes.push(n)}
function cdLeft(){const c=S.cdown;return c&&!c.done?Math.max(0,c.due-AW()):null}
function cdTick(notes){const c=S.cdown;if(!c)return;
 if(c.done){if(AW()>c.done+1){S.cdown=null}return}
 if(AW()<c.due)return;const X=S.w[c.x],A=S.w[c.a];S.cdLast=AW();
 if(!X||X.inj){S.cdown=null;const n=`⏳ The countdown hit zero… and nothing happened. Fans are furious they were left hanging.`;news(n);notes.push(n);if(A&&A.own==='p')A.pop=clamp(A.pop-1,1,100);return}
 const hype=c.h;const heat=14+hype*4;
 if(A&&A.own)bumpHeat(X.id,A.id,heat,notes,'the countdown debut');
 X.pop=clamp(X.pop+1+hype,1,100);
 if(X.own==='p'){X.deb=AW();X.mor=clamp(X.mor+8,0,100);S.cdown=null;const n=`⏳ The countdown hit zero — and it was for your own signing! ${X.name} debuts${A?` and goes right after ${A.name}`:''}. The crowd erupts.`;news(n);notes.push(n);return}
 if(X.own){S.cdown=null;const n=`⏳ The countdown hit zero — ${X.name} debuts for ${nameOf(X.own)}${A?` and lays out ${A.name}`:''}! The rival got there first.`;news(n);notes.push(n);return}
 const cost=Math.max(5,Math.round(signCost(X)*(.8-hype*.08)));c.done=AW();c.cost=cost;if(S.fa)S.fa[X.id]=Math.max(S.fa[X.id]||0,AW()+1);
 const n=`⏳ The countdown hit zero: ${X.name} debuts${A?` and confronts ${A.name}`:''}! They're a free agent — you have first dibs this week (${money(cost)}).`;news(n);notes.push(n)}
function cdOfferLive(){const c=S.cdown;if(!c||!c.done||AW()>c.done+1)return null;const X=S.w[c.x];if(!X||X.own){S.cdown=null;return null}return c}
function cdSign(){if(typeof mpLocked==='function'&&mpLocked())return;const c=cdOfferLive();if(!c)return closeModal();const w=S.w[c.x];
 if(ownList('p').length>=30)return toast('Your roster is full (30).');if(S.money.p<c.cost)return toast('Not enough money.');
 S.money.p-=c.cost;w.sal=mkt(w);w.own='p';w.con=conTerm(w,'p',0);w.mor=88;w.fee=0;w.deb=AW();if(S.fa)delete S.fa[w.id];S.cdown=null;
 news(`✍️ ${S.gm} signed ${w.name} after their countdown debut.`);save();closeModal();render();toast(`${w.name} signed!`)}
function cdPass(){S.cdown=null;save();render();if(typeof openBrief==='function')openBrief()}
function cdBrief(){const c=cdOfferLive();if(!c)return [];const w=S.w[c.x],A=S.w[c.a];
 return [{i:'⏳',t:'The countdown debut',tag:'This week only',rows:[`<div class="brow"><span><b>${esc(w.name)}</b> · POP ${Math.round(w.pop)} · ${w.al==='f'?'face':'heel'}<br><span class="muted tiny">Debuted ${A?`going after ${esc(A.name)} (a ready-made feud) `:''}· usually ${money(signCost(w))} to sign — yours for ${money(c.cost)}, with debut buzz</span></span><div class="row" style="margin-top:6px"><button class="mini" onclick="cdSign()">Sign ${money(c.cost)}</button><button class="mini" onclick="cdPass()">Pass</button></div></div>`]}]}
