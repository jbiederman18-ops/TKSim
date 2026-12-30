/* Tony Khan Simulator — Contracts with strings attached (v108).
   Stars don't just sign for a number any more. An offer is a package: a signing bonus, a weekly salary, and promises —
   creative control, main event spots, a title shot, a place on every PPV. Every wrestler wants different things
   (a big star wants control, a hungry midcarder wants main events), so the best offer isn't always the biggest one.
   - Free agents (popularity 55+): you send a sealed offer. Solo, the rival may send one too and the wrestler picks on
     the spot. In a league, every other GM can send one sealed counter before the week airs; the wrestler picks when
     it does. Since v903 the others are asked to counter or pass (faanswer.js): all passes sign them on the spot.
     Smaller names still sign on the spot.
   - Re-signing: the wrestler makes demands. Agree to some or all, or counter on money. They take it, counter back or
     walk away, depending on their morale, how hot your show is and whether you've kept your word before.
   - Promises are contract terms. Keep them and everyone's happy; break them and morale drops, and a wrestler who's
     been burned three times may walk out. Creative control is shown on the card before you go live: book someone
     with it to lose and they'll fight the finish — about half the time they go over anyway.
   Loaded before the main script; everything here only runs once a game is going. */
'use strict';
const OFFER_POP=55,CC_MAX=3,CC_WEEKS=12;
const ccOn=w=>!!(w&&w.deal&&w.deal.cc&&(w.deal.cc===1||w.deal.cc>=AW()));
function ccCount(b){return ownList(b).filter(ccOn).length}
/* a brand can only have so many people with a say in their finishes */
function ccRoom(w,b){return ccOn(w)&&w.own===b||ccCount(b)<CC_MAX}
const PERKS={
 cc:{i:'🪑',n:'Creative control',d:"They won't agree to lose. Book them to lose and they'll fight the finish.",v:.22},
 me:{i:'⭐',n:'Main event spots',d:'The main event in 2 of their first 4 shows.',v:.14},
 shot:{i:'🏆',n:'Title shot',d:'A title match by an upcoming PPV.',v:.16},
 ppv:{i:'📺',n:'Every PPV',d:'On every PPV card for the rest of the year.',v:.08}};
const PERK_K=['cc','me','shot','ppv'];
function perkDesc(k){if(k!=='shot')return PERKS[k].d;const wk=wkOf(dealShotBy());return `A title match by ${PPVS[wk]?PPVS[wk]+' (week '+wk+')':'week '+wk}.`}
const DL_BONUS=[.6,1,1.5,2],DL_SAL=[.9,1,1.2,1.4],NG_BONUS=[.5,.75,1,1.5,2],NG_SAL=[.85,.93,1,1.1,1.2];
/* v1120: how much of the money they judge is the bonus, the rest being the salary: for a free agent (6 weeks' pay up front) and a re-signing (4).
   Set by what each really costs you over the deal, with cash up front worth about half as much again: at half and half, a fat bonus on a cut
   salary bought the same yes for a fraction of the money. Check with tools/deal-odds.py after changing these, the chips above or CON_LENS */
const DL_WB=.25,NG_WB=.2;
/* v315: re-signing — pay over the ask to buy out a demand you refuse; lowballs can offend anyone; counters dig in on what they care about */
const NG_TOP=2,NG_OFFEND=.9;
function negRefused(){return !!DL&&DL.mode==='neg'&&DL.ask.perks.some(k=>!DL.perks.has(k))}
function negInsult(w,o,ask){const raw=dealRaw(o,ask.bonus,ask.sal,NG_WB);if(raw>=NG_OFFEND)return 0;return clamp((NG_OFFEND-raw)*1.4*(1+(NG_TOUCHY-w.mor)/100)+(w.pop>=80?.08:0)+.04*(w.trust||0),0,.5)}
/* an offer can only offend when the read of the room warns it could (NG_WARN or more), and then at that chance */
const NG_WARN=.15;
function negRisk(w,o,ask){if(o.bonus>=ask.bonus&&o.sal>=ask.sal&&ask.perks.every(k=>o.perks.includes(k)))return 0;const i=negInsult(w,o,ask);return i>=NG_WARN?i:0}
let DL=null,GL_OK=false,DEAL_OUT=[];
/* league: a GM who has locked in their card can still make, answer, revise or withdraw an offer for a free agent before the week airs */
function dealLocked(){if(ON()&&typeof simOn==='function'&&simOn()&&S.phase==='season'&&!myTurn()&&!(typeof LIVE!=='undefined'&&LIVE))return false;return mpLocked()}
/* league: you let another GM have this free agent (faanswer.js) */
function faPassed(id){const o=S.offers&&S.offers[id];return !!(ON()&&o&&o.pass&&o.pass.p)}
/* league: the first offer for a free agent alerts every other GM (faanswer.js fills this in) */
function faPing(w,off){if(typeof faPingSend==='function')try{faPingSend(w,off)}catch(e){console.warn('faPing',e)}}

/* ---------- v824: how long a deal runs ---------- */
/* you pick the length when you make an offer or re-sign: a longer deal asks for a bigger bonus up front (CON_LENS[k].x) and
   holds the salary for longer; a shorter one is cheap to sign. Wrestlers judge the bonus against that length. */
const lenX=o=>conLen(o&&o.len).x;
function dlLenHtml(w,s,left){const k0=DL.len||'std';
 return `<div class="h small mt">Length</div><div class="chips" style="flex-wrap:wrap">${Object.keys(CON_LENS).map(k=>`<button class="chip ${k0===k?'on':''}" aria-pressed="${k0===k}" onclick="dlSet('len','${k}')">${conTerm(w,'p',left,k)} wks</button>`).join('')}</div>`}
/* the Release button: what it frees up, then the decision (releasing is free) */
function releaseAsk(id){if(mpLocked())return;const w=S.w[id];if(!w||w.own!=='p')return;const n=Math.max(0,w.con||0);
 openModal(`<div class="h mhd">Release ${esc(w.name)}?</div><p class="muted">${n} week${n===1?'':'s'} left at ${moSal(sal(w))}${isChamp(id)?' · <b class="bad">their title goes vacant</b>':''}</p>
 ${typeof payRoom==='function'?(r=>`<div class="card"><div class="row sb"><span class="tiny">Left over a month after</span><b class="tiny ${r<0?'bad':'good'}">${sgnMoney(r)}</b></div></div>`)(payRoom('p')+sal(w)*MO):''}
 <button class="btn" onclick="releaseGo('${id}')">Release</button>
 <button class="btn ghost" onclick="closeModal()">Keep them</button>`)}
function releaseGo(id){if(mpLocked())return;const w=S.w[id];if(!w||w.own!=='p')return closeModal();release(id)}
window.releaseAsk=releaseAsk;window.releaseGo=releaseGo;

/* ---------- what a wrestler wants (the same for everyone, every time) ---------- */
function dealWants(w){const r=seeded(w.id+'|wants');const champ=typeof isChamp==='function'&&isChamp(w.id);
 return {money:.75+r()*.5+(w.pop<55?.2:0),
  cc:(w.pop>=85?1.4:w.pop>=78?.8:.3)+r()*.5-.2,
  me:(w.pop>=88?.8:w.pop>=62?1.3:.7)+r()*.4-.2,
  shot:(champ?.3:w.pop>=58?1.25:.7)+r()*.4-.2,
  ppv:(hasT(w,'bigm')?1.3:.8)+r()*.4-.2}}
function dealWantList(w){const W=dealWants(w);return PERK_K.filter(k=>W[k]>=1.05).sort((a,b)=>W[b]-W[a])}
function dealHints(w){const W=dealWants(w);const l=dealWantList(w).slice(0,2).map(k=>`${PERKS[k].i} ${k==='cc'?'Wants a say in their finishes':k==='me'?'Wants to main event':k==='shot'?'Wants a title shot':'Wants the big stage'}`);
 if(W.money>=1.05)l.unshift('💰 Wants to get paid');if(!l.length)l.push('🤝 Open to a fair offer');return l}
/* how hot a show is compared with the rest of the league (or the rival) */
function dealShow(b){const ks=brands();const a=avg(ks.map(k=>S.fans[k]||0))||1;return clamp(((S.fans[b]||0)/a-1)*.3,-.12,.12)}
function dealRaw(o,B0,S0,wb=DL_WB){return wb*o.bonus/Math.max(1,B0)+(1-wb)*o.sal/Math.max(1,S0)}
function dealPerkU(w,perks){const W=dealWants(w);return (perks||[]).reduce((s,k)=>s+(PERKS[k]?PERKS[k].v*W[k]:0),0)}
/* how good a free-agent offer looks to them (1 = a fair market deal from an average show) */
function dealU(w,o,b){const W=dealWants(w);const g=grudgeF(w,b)/grudgeF(w,'p');/* asking prices are read at yours: a grudge only counts against the GM it's about */return 1+(dealRaw(o,signCost(w)*g*lenX(o),mkt(w)*g)-1)*W.money+dealPerkU(w,o.perks)+dealShow(b)}
/* what they'd say with nobody else bidding: DEAL_OK is the line, DEAL_LUCK the wobble either side of it */
const DEAL_OK=.95,DEAL_LUCK=.02;
const dealWord=u=>u<DEAL_OK-DEAL_LUCK?['bad','They\'ll turn it down']:u<DEAL_OK+DEAL_LUCK?['warnt','Could go either way']:['good','They\'ll sign'];
/* solo: how often this offer would beat a rival's, from 0 to 1 (the same answer every time you look). null for a name the rival doesn't chase */
function dealVs(w,o){if(ON()||w.pop<DEAL_AI_POP)return null;const r=seeded(w.id+'|vs'),u=dealU(w,o,'p'),n=120;let k=0;
 for(let i=0;i<n;i++){const L=()=>(r()*2-1)*DEAL_LUCK,v=u+L();if(v>=DEAL_OK&&v>dealU(w,dealAiOffer(w,r),'ai')+L())k++}return k/n}
const vsWord=p=>p>=.65?['good','You\'d likely win']:p>=.35?['warnt','Could go either way']:p>=.1?['bad','You\'d likely lose']:['bad','A long shot']
function dealSum(o){return `${money(o.bonus)} bonus · ${moSal(o.sal)} · ${conLen(o.len).r.join('–')} weeks${(o.perks||[]).length?' · '+o.perks.map(k=>PERKS[k].i+' '+PERKS[k].n).join(' · '):''}`}

/* ---------- contract terms ---------- */
function dealShotBy(){for(let x=S.week+3;x<=SEASON;x++)if(PPVS[x])return awBase()+x;return awBase()+SEASON}
function dealTerms(w,perks){const d={};(perks||[]).forEach(k=>{
  if(k==='cc')d.cc=AW()+CC_WEEKS;else if(k==='me')d.me={need:2,got:0,by:AW()+3};else if(k==='shot')d.shot={by:dealShotBy()};else if(k==='ppv')d.ppv=S.season});
 if(Object.keys(d).length)w.deal=d;else delete w.deal}
function dealActive(w){const d=w&&w.deal;if(!d)return [];const l=[];if(ccOn(w))l.push('cc');if(d.me)l.push('me');if(d.shot)l.push('shot');if(d.ppv===S.season)l.push('ppv');return l}
const wkOf=aw=>aw-awBase();
function dealTermTxt(w,k){const d=w.deal||{};
 if(k==='cc')return `🪑 Creative control — won't agree to lose${d.cc>1?' (until week '+wkOf(d.cc)+')':''}`;
 if(k==='me')return `⭐ Main event ${d.me.need-d.me.got} more time${d.me.need-d.me.got>1?'s':''} by week ${wkOf(d.me.by)}`;
 if(k==='shot'){const wk=wkOf(d.shot.by);return `🏆 A title match by ${PPVS[wk]?esc(PPVS[wk])+' (week '+wk+')':'week '+wk}`}
 return '📺 On every PPV card this year'}
/* v354: a broken contract term pays out — their agent invokes the clause (BREACH_PAY weeks of salary) */
let BREACH_PAY=6;
const contractBreachFee=w=>Math.round(sal(w)*BREACH_PAY);
function contractBreachText(w){
 const fee=contractBreachFee(w);
 return `Miss the deadline and they lose morale and trust${fee>0?`. Their agent collects ${money(fee)} (${BREACH_PAY} weeks of salary)`:''}.`;
}
function breach(w,b,what,notes){morW(w,-15,'Contract promise broken');w.trust=(w.trust||0)+1;const owe=BREACH_PAY&&S.money&&S.money[b]!=null?contractBreachFee(w):0;if(owe){S.money[b]-=owe;what+=` (their agent collects ${money(owe)})`}
 if(typeof ripple==='function')ripple(w,b);const n=`💔 ${w.name}: ${what} — that was in the contract (morale −15${w.trust>=2?', and they\'re losing trust in '+nameOf(b):''}).`;notes.push(n);if(b==='p'||ON())news(n);
 if(w.trust>=3&&Math.random()<.5)leave(w,`😤 ${w.name} walked out on ${nameOf(b)} after one broken promise too many.`,notes)}
/* a promise kept: they're happier, and a little trust comes back */
function kept(w,what,notes){morW(w,6,'Contract promise kept');if(w.trust)w.trust--;notes.push(`✅ ${w.name} ${what} (morale +6).`)}
/* after a brand's show airs: who main-evented, who had a title match, who was on the card */
function dealAir(b,info,show,notes){if(!(b==='p'||ON()))return;const now=AW();
 ownList(b).forEach(w=>{const d=w.deal;if(!d)return;
  if(d.cc&&d.cc!==1&&d.cc<now+1&&w.own===b){delete d.cc;notes.push(`🪑 ${w.name}'s creative control clause has run out.`)}
  /* hurt at the deadline? that's nobody's fault: the clock waits until they're back */
  if(w.inj){if(d.me&&now>=d.me.by)d.me.by=now+w.inj+2;if(d.shot&&now>=d.shot.by)d.shot.by=now+w.inj+3}
  if(d.me){if(info.me.includes(w.id))d.me.got++;if(d.me.got>=d.me.need){kept(w,'got the main event spots they were promised',notes);delete d.me}else if(now>=d.me.by&&w.own===b){delete d.me;breach(w,b,'never got the main event spots they were promised',notes)}}
  if(w.own!==b)return;
  if(d.shot){if(info.ttl.includes(w.id)){kept(w,'got the title shot in their contract',notes);delete d.shot}else if(now>=d.shot.by){delete d.shot;breach(w,b,'no title shot by the deadline',notes)}}
  if(w.own!==b)return;
  if(d.ppv===S.season&&show.ppv){
   if(info.on.includes(w.id))deliverFans(b,'ppv',w,notes);
   else if(!w.inj)breach(w,b,`left off the ${show.name} card`,notes);
  }
  if(w.own===b&&!ccOn(w)&&!d.me&&!d.shot&&d.ppv!==S.season)delete w.deal})}

/* ---------- creative control ---------- */
/* v195: a wrestler with creative control who's booked to take the fall can be talked round before the show. Three offers,
   each easier to accept than the last: protect them in the finish (they lose to a cheat, a roll-up or a count-out), a big
   win down the line (a main-event or PPV win within CC_BIG weeks), or their win back over the same opponent by the next
   PPV. Their answer depends on the usual things — morale, trust (broken promises), how hot your show is, and who they're
   losing to. Agree and they do the job quietly; a promised win that never comes is a broken promise. */
const CC_BIG=4;
const CC_OFF={prot:{n:'Protect them in the finish',i:'🛡️',base:.35},big:{n:'A big win down the line',i:'⭐',base:.55},back:{n:'Their win back',i:'🔁',base:.75}};
const ccDeal=(m,id)=>m&&m.ccOk&&m.ccOk[id];
function ccLosers(m,b){if(!m||!m.sides||m.nc||m.type==='open'&&!(m.open&&m.open.who))return [];/* v140: in a 3+ person match only the one taking the pin is really losing */const ids=m.sides.flat().length>=3&&typeof pinOf==='function'?[pinOf(m)].filter(Boolean):m.sides.flatMap((s,i)=>i===m.winner?[]:s);return ids.map(id=>S.w[id]).filter(w=>w&&w.own===b&&ccOn(w)&&!w.inj&&!ccHeld(m,w))}
/* an agreement only holds while the booking still matches it (a protected finish must still be protected) */
function ccHeld(m,w){const d=ccDeal(m,w.id);if(!d)return false;if(d.k==='prot')return finOf(m)!=='clean';return true}
function ccTag(m){const l=ccLosers(m,'p');return l.length?`<span class="tg bad">🪑 ${esc(l.map(w=>lastOf(w.name)).join(', '))} won't agree to lose</span>`:''}
function ccOpp(m,w){const win=(m.sides[m.winner]||[]).map(id=>S.w[id]).filter(Boolean);return win.sort((a,b)=>b.pop-a.pop)[0]||null}
/* the finish that protects them in this match, or why there isn't one */
function ccProtFin(m){const cur=finOf(m);if(cur!=='clean')return {k:cur};const ks=m.title?['cheat','upset']:['cheat','upset','co','dq'];const k=ks.find(k=>FINS[k]&&!finWhy(m,k));
 return k?{k}:{why:m.title?'With a title changing hands, only a heel cheating or an upset roll-up protects them — neither fits this match':'This match needs a clean finish'}}
function ccBy(){const np=nextPPV();if(np&&np.in>0)return {wk:AW()+np.in,n:np.n};const nx=nextPPVAfter(S.week);return nx?{wk:AW()+nx.w-S.week,n:nx.n}:{wk:AW()+CC_BIG,n:'week '+wkOf(AW()+CC_BIG)}}
function ccWhy(m,w,k){if(k==='prot'){const f=ccProtFin(m);return f.why||''}if(k==='back'){const o=ccOpp(m,w);if(!o)return 'Nobody to beat back';if(o.own!==w.own)return `${o.name} isn't on your roster`;}return ''}
function ccOdds(w,m,k){const o=ccOpp(m,w);let p=CC_OFF[k].base+(w.mor-55)/150+dealShow(w.own)-.08*(w.trust||0)-(w.pop>=85?.05:0);
 if(o)p+=o.pop>=w.pop+10?.1:o.pop<=w.pop-10?-.12:0;return clamp(p,.05,.95)}
const ccWord=p=>p>=.7?['good','Likely']:p>=.45?['warnt','Could go either way']:['bad','Unlikely'];
function ccDesc(m,w,k){const o=ccOpp(m,w);if(k==='prot'){const f=ccProtFin(m);return f.k?`They lose by ${FINS[f.k].n.toLowerCase()} — no clean pin`:''}
 if(k==='big')return `A main-event or PPV win within ${CC_BIG} weeks`;const by=ccBy();return o?`Beat ${o.name} by ${by.n}`:''}
function ccRow(i,m,w,gate){const d=ccDeal(m,w.id);const tried=(m.ccTried&&m.ccTried[w.id])||[];const o=ccOpp(m,w);
 if(ccHeld(m,w))return `<div class="card"><b>${esc(w.name)}</b> <span class="tg good">Agreed</span><div class="muted tiny">${CC_OFF[d.k].i} ${esc(CC_OFF[d.k].n)} — ${esc(d.t)}</div></div>`;
 const opts=Object.keys(CC_OFF).map(k=>{const why=ccWhy(m,w,k);const no=tried.includes(k);const [c,word]=ccWord(ccOdds(w,m,k));
  if(why||no)return `<div class="choice" style="opacity:.55"><span class="key"><span>${no?'✕':CC_OFF[k].i}</span></span><div><b>${CC_OFF[k].n}</b><div class="muted tiny">${no?'They turned this down':esc(why)}</div></div></div>`;
  return `<button class="choice" onclick="ccTry(${i},'${w.id}','${k}',${gate?1:0})"><span class="key"><span>${CC_OFF[k].i}</span></span><div><b>${CC_OFF[k].n}</b> <span class="tg ${c}">${word}</span><div class="muted tiny">${esc(ccDesc(m,w,k))}</div></div></button>`}).join('');
 return `<div class="card warn"><b>${esc(w.name)}</b> is booked to lose${o?' to '+esc(o.name):''}, but has creative control.<div class="muted tiny" style="margin:2px 0 6px">Morale ${Math.round(w.mor)}${w.trust?` · ${w.trust} broken promise${w.trust>1?'s':''}`:''} · offer them something to do the job, or they'll fight the finish live.</div>${opts}</div>`}
function ccNegHtml(gate,only){const c=S.card.p||[];const l=[];c.forEach((sl,i)=>{if(!sl||sl.k!=='match'||!sl.d||sl.d.nc)return;const m=sl.d;
  const ids=m.sides.flat().length>=3&&typeof pinOf==='function'?[pinOf(m)].filter(Boolean):m.sides.flatMap((s,j)=>j===m.winner?[]:s);
  ids.map(id=>S.w[id]).filter(w=>w&&w.own==='p'&&ccOn(w)&&!w.inj&&(!only||w.id===only)).forEach(w=>l.push(ccRow(i,m,w,gate)))});
 const open=ccIssues(c).length;
 return `<div class="h mhd">Creative control</div>${l.join('')||'<div class="muted">Nobody with creative control is booked to lose.</div>'}
 ${gate?(open?`<button class="btn" onclick="closeModal();go('book')">Change the card</button><button class="btn sec" onclick="GL_OK=true;closeModal();goLive()">Go live anyway</button>`:`<button class="btn" onclick="GL_OK=true;closeModal();goLive()">Go live ▸</button><button class="btn sec" onclick="closeModal()">Back</button>`):`<button class="btn" onclick="closeModal();render()">Done</button>`}`}
function ccTalk(i,id){openModal(ccNegHtml(false,id))}
function ccTry(i,id,k,gate){if(mpLocked&&mpLocked())return;const sl=S.card.p[i];const m=sl&&sl.d;const w=S.w[id];if(!m||!w||ccWhy(m,w,k))return;
 m.ccTried=m.ccTried||{};const tr=m.ccTried[id]=m.ccTried[id]||[];if(tr.includes(k))return;
 if(Math.random()<ccOdds(w,m,k)){m.ccOk=m.ccOk||{};const o=ccOpp(m,w);let t='';
  if(k==='prot'){const f=ccProtFin(m);m.fin=f.k;t=`they'll lose by ${FINS[f.k].n.toLowerCase()}`}
  else if(k==='big')t=`you owe them a main-event or PPV win within ${CC_BIG} weeks`;
  else {const by=ccBy();t=`you owe them a win over ${o.name} by ${by.n}`}
  m.ccOk[id]={k,t,b:o?o.id:null};toast(`🤝 ${w.name} agrees: ${t}.`)}
 else{tr.push(k);toast(`🚫 ${w.name} turns it down.`)}
 save();openModal(ccNegHtml(!!gate,gate?null:id))}
window.ccTalk=ccTalk;window.ccTry=ccTry;
/* at air time: they either take over the finish or do the job under protest — unless you made a deal */
function ccFinish(m,b){if(!(b==='p'||ON()))return null;
 /* deals made before the show: the job happens quietly, and any promised win is now owed */
 m.sides.flat().map(id=>S.w[id]).filter(w=>w&&w.own===b&&ccOn(w)&&ccHeld(m,w)).forEach(w=>{const d=ccDeal(m,w.id);const lost=!(m.sides[m.winner]||[]).includes(w.id);if(!lost||d.k==='prot')return;
  S.ccOwe=(S.ccOwe||[]).filter(x=>x.a!==w.id).concat([{a:w.id,k:d.k,b:d.b,made:AW(),by:d.k==='big'?AW()+CC_BIG:ccBy().wk}])});
 const l=ccLosers(m,b);if(!l.length)return null;const w=l.sort((x,y)=>y.pop-x.pop)[0];
 if(!m._hrFinal&&Math.random()<.5){m.winner=m.sides.findIndex(s=>s.includes(w.id));return {pen:.25,note:`🪑 Creative control: ${w.name} refused the finish and went over instead (−¼★).`}}
 morW(w,-18,'You overruled their creative control');w.trust=(w.trust||0)+1;return {pen:0,note:`🪑 ${w.name} did the job under protest — they have creative control and you overruled them (morale −18).`}}
function ccIssues(c){return (c||[]).filter(sl=>sl&&sl.k==='match'&&sl.d).flatMap(sl=>ccLosers(sl.d,'p').map(w=>({w,m:sl.d})))}
/* checked when you lock in or go live: talk them round, change the card, or go live anyway */
function ccGate(c){if(GL_OK){GL_OK=false;return false}const l=ccIssues(c);if(!l.length)return false;openModal(ccNegHtml(true));return true}
/* promised wins: kept when they get it, broken when the deadline passes */
function ccOweLabel(x){const B=x.b&&S.w[x.b];return x.k==='big'?'a big win (main event or PPV)':`a win over ${B?B.name:'their opponent'}`}
window.ccOweLabel=ccOweLabel;
/* the applyMatch/endWeek hooks that settle promised wins live in morale.js (loaded after the main script) */

/* ---------- what's owed this week (Book screen + briefing) ---------- */
function dealOwed(){const out=[];ownList('p').forEach(w=>{dealActive(w).forEach(k=>{if(k!=='cc')out.push({w,k})})});return out}
function dealBookCard(c){const sh=curShow();const on=new Set();let meIds=[];const ms=(c||[]).filter(sl=>sl.k==='match'&&sl.d&&sl.d.sides);
 (c||[]).forEach(sl=>{if(!sl.d)return;if(sl.k==='match'&&sl.d.sides)sl.d.sides.flat().forEach(id=>on.add(id));if(sl.k==='promo'){on.add(sl.d.a);if(sl.d.b&&promoHasSpeaker(sl.d,sl.d.b))on.add(sl.d.b)}if(sl.k==='chal')on.add(sl.d.c)});
 if(ms.length)meIds=ms[ms.length-1].d.sides.flat();
 const rows=dealOwed().filter(x=>!x.w.inj).map(({w,k})=>{const d=w.deal;let ok=false,urgent=false;
  if(k==='me'){ok=meIds.includes(w.id);urgent=d.me.need-d.me.got>=d.me.by-AW()+1}
  else if(k==='shot'){ok=ms.some(sl=>sl.d.title&&sl.d.sides.flat().includes(w.id))||(c||[]).some(sl=>sl.k==='chal'&&sl.d&&sl.d.c===w.id);urgent=AW()>=d.shot.by}
  else if(k==='ppv'){if(!sh.ppv)return '';ok=on.has(w.id);urgent=true}
  return `<div style="margin:3px 0">${ok?'✅':urgent?'⚠️':'📜'} <b>${esc(w.name)}</b> · ${dealTermTxt(w,k)}${ok?' <span class="muted tiny">— booked tonight</span>':urgent?' <span class="bad tiny">— due tonight</span>':''}</div>`}).filter(Boolean);
 const cc=ownList('p').filter(w=>ccOn(w)&&!w.inj&&on.has(w.id));
 if(!rows.length&&!cc.length)return '';
 return `<div class="card ${rows.some(r=>r.includes('⚠️'))?'warn':''}"><div class="h small">📜 Contract promises</div>${rows.join('')}${cc.length?`<div class="muted tiny" style="margin-top:4px">🪑 Creative control on tonight's card: ${cc.map(w=>esc(w.name)).join(', ')} — book them to win, or expect a fight over the finish.</div>`:''}</div>`}

/* ---------- making an offer to a free agent ---------- */
function dealNeedsOffer(w){return !!w&&!w.cw&&w.pop>=OFFER_POP&&S.phase==='season'}
function offerOf(id){return S.offers&&S.offers[id]||null}
/* v126: while another GM is still booking (league weeks booked at the same time, or party night), smaller names don't
   go to whoever taps first: you send a quick sealed offer on standard terms, anyone still booking can counter, and the
   wrestler picks when the week airs (the hotter show usually wins). With nobody left to compete, they sign on the spot. */
function dealQuickNeeded(w){if(!w||w.own||w.cw||!ON()||S.phase!=='season'||dealNeedsOffer(w)||!simOn())return false;
 if(offerOf(w.id))return true;const o=S.online||{};return localSeats().some(k=>k!=='p'&&!(o.booked||{})[k])}
function dealQuick(id){if(dealLocked())return;const w=S.w[id];if(!w||w.own)return;if(faPassed(id))return toast(`You let ${w.name} go this week.`);const c=signCost(w);if(S.money.p<c)return toast('Not enough money.');if(ownList('p').length>=30)return toast('Your roster is full (30).');
 if(w.snub&&w.snub[canonKey('p')]>=AW())return toast(`${w.name} isn't taking your calls this week — try again next week.`);
 S.offers=S.offers||{};const ex=S.offers[id];const off=ex||(S.offers[id]={due:AW(),by:{},t0:Date.now()});off.by=off.by||{};const counter=Object.keys(off.by).some(k=>k!=='p');if(!ex)faPing(w,off);
 off.by.p={bonus:c,sal:mkt(w),perks:[],quick:1,at:Date.now()};S.fa=S.fa||{};S.fa[id]=Math.max(S.fa[id]||0,off.due);
 news(counter?`📨 ${S.gm} sent a counter-offer for ${w.name}.`:`📨 ${S.gm} made an offer to free agent ${w.name}.`);
 save();closeModal();render();toast(`📨 Offer sent. ${w.name} decides once every GM has answered, or when week ${wkOf(off.due)} airs.`)}
function dealQuickHtml(w){const id=w.id,mine=myBid(id),ofr=offerOf(id),others=ofr?Object.keys(ofr.by||{}).filter(k=>k!=='p').length:0;
 const note=`<div class="muted center tiny">${mine?`Your offer is in. ${esc(w.name)} decides when the week airs`:'Another GM is still booking, so this is a sealed offer'}${others?` — <b class="gold">${others} other offer${others>1?'s are':' is'} in</b>`:''}.</div>`;
 return mine?`<button class="btn sec" onclick="dealWithdraw('${id}')">Withdraw my offer</button>${note}`:`<button class="btn" onclick="dealQuick('${id}')">📨 ${others?'Send a counter-offer':'Make an offer'} · ${money(signCost(w))}</button>${note}`}
function myBid(id){const o=offerOf(id);return o&&o.by&&o.by.p||null}
function dealOffer(id){if(dealLocked())return;const w=S.w[id];if(!w||w.own)return;if(!onMarket(w)&&!offerOf(id))return toast(`${w.name} isn't on the market right now.`);if(faPassed(id))return toast(`You let ${w.name} go this week.`);
 if(w.snub&&w.snub[ON()?canonKey('p'):'p']>=AW())return toast(`${w.name} isn't taking your calls this week — try again next week.`);
 const mine=myBid(id);DL={id,mode:'sign',bi:1,si:1,len:mine&&CON_LENS[mine.len]?mine.len:'std',perks:new Set(mine?mine.perks:[])};
 if(mine){const at=i=>i<0?1:i;DL.bi=at(DL_BONUS.findIndex(x=>Math.max(1,Math.round(signCost(w)*lenX(DL)*x))===mine.bonus));DL.si=at(DL_SAL.findIndex(x=>Math.round(mkt(w)*x)===mine.sal))}
 renderDeal()}
/* what they ask for at the length on the table (DL.ask keeps the standard-length bonus) */
function negAsk(){return Object.assign({},DL.ask,{bonus:Math.max(1,Math.round(DL.ask.bonus*lenX(DL)))})}
function dlOffer(){const w=S.w[DL.id];const B=DL.mode==='sign'?signCost(w)*lenX(DL):negAsk().bonus,Sl=DL.mode==='sign'?mkt(w):DL.ask.sal;const bx=DL.mode==='sign'?DL_BONUS:NG_BONUS,sx=DL.mode==='sign'?DL_SAL:NG_SAL;
 return {bonus:Math.max(1,Math.round(B*bx[DL.bi])),sal:Math.max(1,Math.round(Sl*sx[DL.si])),len:DL.len||'std',perks:PERK_K.filter(k=>DL.perks.has(k)&&(k!=='cc'||ccRoom(w,'p')))}}
function dlSet(k,v){if(!DL)return;const neg=DL.mode==='neg';if(k==='perk'&&v==='cc'&&!DL.perks.has('cc')&&!ccRoom(S.w[DL.id],'p'))return toast(`You already have ${CC_MAX} wrestlers with creative control.`);if(k==='perk'){DL.perks.has(v)?DL.perks.delete(v):DL.perks.add(v)}else DL[k]=v;
 if(neg&&!negRefused()){DL.bi=Math.min(DL.bi,NG_TOP);DL.si=Math.min(DL.si,NG_TOP)}renderDeal()}
function dlChips(arr,cur,key,base,unit,max){return `<div class="chips" style="flex-wrap:wrap">${arr.map((x,i)=>max!=null&&i>max?'':`<button class="chip ${cur===i?'on':''}" onclick="dlSet('${key}',${i})">${unit==='/mo'?moSal(Math.max(1,Math.round(base*x))):money(Math.max(1,Math.round(base*x)))+unit}</button>`).join('')}</div>`}
function renderDeal(){if(!DL)return;const w=S.w[DL.id];if(!w)return closeModal();if(DL.mode==='neg')return renderNeg();
 const o=dlOffer(),u=dealU(w,o,'p'),[cls,word]=dealWord(u);const W=dealWants(w);const mine=myBid(DL.id),ofr=offerOf(DL.id);
 const others=ofr?Object.keys(ofr.by||{}).filter(k=>k!=='p'):[];const due=ofr?wkOf(ofr.due):dealDue();
 const lg=ON()?`<p class="muted tiny">Sealed bid — ${others.length?`${esc(w.name)} picks when week ${due} airs.`:`if every other GM lets you have them, ${esc(w.name)} signs right away; otherwise they pick when week ${due} airs.`}${others.length?` <b class="gold">${others.length} other offer${others.length>1?'s are':' is'} in.</b>`:''}</p>`:'',vs=dealVs(w,o),[vc,vw]=vs==null?[]:vsWord(vs),sh=dealShow('p'),tone=c=>c==='bad'?'bad':c==='warnt'?'gold':'good';
 openModal(`<div class="h mhd">Offer to ${esc(w.name)}</div><div class="muted">POP ${Math.round(w.pop)} · asking ${money(Math.round(signCost(w)*lenX(DL)))} up front and ${moSal(mkt(w))}</div>
 <div class="tags" style="margin:8px 0">${dealHints(w).concat(sh>=.03?['🔥 Likes your hot show']:sh<=-.03?['🧊 Your show is behind']:[]).map(h=>`<span class="tg">${h}</span>`).join(' ')}</div>${typeof byeMood==='function'&&byeMood(w)?`<p class="muted tiny">${esc(byeMood(w))}</p>`:''}
 ${dlLenHtml(w,o.sal,0)}
 <div class="h small mt">Signing bonus</div>${dlChips(DL_BONUS,DL.bi,'bi',signCost(w)*lenX(DL),'')}
 <div class="h small mt">Salary</div>${dlChips(DL_SAL,DL.si,'si',mkt(w),'/mo')}
 <div class="h small mt">Promises</div>${PERK_K.map(k=>k==='cc'&&!ccRoom(w,'p')?`<div class="choice" style="opacity:.55"><span class="key"><span>🪑</span></span><div><b>Creative control</b> <span class="muted tiny">full (${CC_MAX} max)</span></div></div>`:`<button class="choice ${DL.perks.has(k)?'on':''}" onclick="dlSet('perk','${k}')" style="${DL.perks.has(k)?'box-shadow:inset 0 0 0 2px var(--gold)':''}"><span class="key"><span>${DL.perks.has(k)?'✓':PERKS[k].i}</span></span><div><b>${PERKS[k].n}</b>${W[k]>=1.05?' <span class="tg good">they want this</span>':''}${DL.perks.has(k)?`<div class="muted tiny">${esc(perkDesc(k))}</div>`:''}</div></button>`).join('')}
 <div class="card"><div class="row sb"><span>${vs==null&&!ON()?'Their answer':'If nobody else bids'}</span><b class="${tone(cls)}">${word}</b></div>${vs==null?'':`<div class="row sb" style="gap:8px;margin-top:4px"><span>If ${esc(S.rival)} bids too</span><b class="${tone(vc)}" style="text-align:right">${vw}</b></div>`}</div>${typeof roomCard==='function'?roomCard(o.sal,o.bonus):''}
 ${lg}<button class="btn" ${S.money.p<o.bonus?'disabled':''} onclick="dealSend()">${mine?'Update my sealed offer':'Send sealed offer'} · ${money(o.bonus)}</button>${mine?`<button class="btn sec" onclick="dealWithdraw('${DL.id}')">Withdraw my offer</button>`:''}<button class="btn ghost" onclick="DL=null;closeModal()">Cancel</button>`)}
/* the week a league offer resolves: this week if every other GM can still answer before it airs, otherwise next week */
function dealDue(){if(!ON())return AW();const o=S.online;const others=localSeats().filter(k=>k!=='p');return others.every(k=>!(o.booked||{})[k])?AW():AW()+1}
function dealSend(){if(!DL||(ON()?dealLocked():mpLocked()))return;const w=S.w[DL.id];const o=dlOffer();if(S.money.p<o.bonus)return toast('Not enough money.');if(ownList('p').length>=30)return toast('Your roster is full (30).');
 if(!ON())return dealSolo(w,o);
 S.offers=S.offers||{};const ex=S.offers[w.id];const first=!ex||!Object.keys(ex.by||{}).length;const off=ex||(S.offers[w.id]={due:dealDue(),by:{},t0:Date.now()});if(!ex)faPing(w,off);
 off.by.p=Object.assign(o,{at:Date.now()});S.fa=S.fa||{};S.fa[w.id]=Math.max(S.fa[w.id]||0,off.due);
 if(first)news(`📨 ${S.gm} made a sealed offer to free agent ${w.name}. Other GMs can counter or let ${S.gm} have them.`);else if(!ex.by.p)news(`📨 ${S.gm} sent a sealed counter for ${w.name}.`);
 DL=null;save();closeModal();render();toast(`📨 Offer sent. ${w.name} decides once every GM has answered, or when week ${wkOf(off.due)} airs.`)}
function dealWithdraw(id){if(dealLocked())return;const o=offerOf(id);if(!o||!o.by.p)return;delete o.by.p;if(!Object.keys(o.by).length)delete S.offers[id];DL=null;save();closeModal();render();toast('Offer withdrawn.')}

/* solo: the rival may bid too; the wrestler picks right away */
const DEAL_AI_POP=60;
function dealAiBid(w){if(ownList('ai').length>=30||w.pop<DEAL_AI_POP)return null;const g=grudgeF(w,'p'),c=Math.round(signCost(w)/g);if(S.money.ai<c)return null;
 if(Math.random()>clamp((w.pop-50)/45,.12,.8))return null;const o=dealAiOffer(w,Math.random);if(S.money.ai<o.bonus)o.bonus=S.money.ai;return o}
/* what it puts on the table when it does bid */
function dealAiOffer(w,rnd){const g=grudgeF(w,'p'),W=dealWants(w),smart=(aiq('ai').smart||0)*.5+.35,r=(a,b)=>a+rnd()*(b-a);
 const perks=PERK_K.filter(k=>W[k]>=1.05&&rnd()<smart&&(k!=='cc'||rnd()<.45));
 return {bonus:Math.round(Math.round(signCost(w)/g)*r(.95,1.35)),sal:Math.round(mkt(w)/g*r(.95,1.25)),perks}}
function dealWhy(w,win,lose){if(!lose)return '';const W=dealWants(w);const rw=dealRaw(win.o,signCost(w)*lenX(win.o),mkt(w)),rl=dealRaw(lose.o,signCost(w)*lenX(lose.o),mkt(w));
 const pk=PERK_K.filter(k=>win.o.perks.includes(k)&&!lose.o.perks.includes(k)).sort((a,b)=>W[b]-W[a])[0];
 if(pk&&W[pk]>=1)return `the ${PERKS[pk].n.toLowerCase()}`;if(rw>rl+.05)return 'the bigger paycheck';if(dealShow(win.b)>dealShow(lose.b)+.02)return 'the hotter show';if(win.o.quick&&lose.o.quick)return 'a gut feeling — it was that close';return 'the better overall package'}
function dealSign(w,b,o){if(o.perks.includes('cc')&&ccCount(b)>=CC_MAX&&(b==='p'||ON()))o=Object.assign({},o,{perks:o.perks.filter(k=>k!=='cc')});S.money[b]-=o.bonus;w.sal=o.sal;w.own=b;w.con=conTerm(w,b,0,o.len);w.mor=clamp(78+o.perks.length*4,0,95);w.fee=0;if(S.fa)delete S.fa[w.id];if(S.phase==='season')w.deb=AW();dealTerms(w,o.perks)}
function dealSolo(w,o){const ai=dealAiBid(w);const bids=[{b:'p',o,u:dealU(w,o,'p')+R(-DEAL_LUCK,DEAL_LUCK)}];if(ai)bids.push({b:'ai',o:ai,u:dealU(w,ai,'ai')+R(-DEAL_LUCK,DEAL_LUCK)});
 bids.sort((x,y)=>y.u-x.u);const top=bids[0];const ok=top.u>=DEAL_OK;DL=null;
 if(ok){dealSign(w,top.b,top.o);news(top.b==='p'?`✍️ ${S.gm} signed free agent ${w.name}${ai?` after a bidding war with ${S.rival}`:''}.`:`✍️ ${S.rival} won the bidding war for ${w.name}.`)}
 else{w.snub=Object.assign(w.snub||{},{p:AW()})}
 save();render();
 const card=x=>`<div class="card ${ok&&x===top?'mine':''}"><div class="row sb"><b>${x.b==='p'?esc(S.gm):esc(S.rival)}</b>${ok&&x===top?'<span class="tg good">Signed</span>':''}</div><div class="muted tiny">${dealSum(x.o)}</div></div>`;
 openModal(`<div class="h mhd">${ai?'🤝 The sealed offers are in':'📝 '+esc(w.name)+' has an answer'}</div>${bids.map(card).join('')}
 <p>${ok?(top.b==='p'?`<b class="gold">${esc(w.name)} signs with you!</b>${ai?` They went with ${dealWhy(w,top,bids[1])}.`:''} Put them on a show in the next few weeks for a debut pop.`:`<b>${esc(w.name)} signs with ${esc(S.rival)}</b> — they went with ${dealWhy(w,top,bids[1])}.`):`${esc(w.name)} turned it down. They won't take your calls again until next week.`}</p>
 ${ok&&top.b==='p'&&o.perks.length?`<p class="muted tiny">Now in their contract: ${o.perks.map(k=>PERKS[k].i+' '+PERKS[k].n).join(', ')}. You'll see what's owed on the Book screen.</p>`:''}<button class="btn" onclick="closeModal()">OK</button>`)}

/* league: offers that are due get decided when the week airs (runs inside the airing, so every phone agrees) */
function dealResolveAll(notes){DEAL_OUT=[];if(!S.offers||!ON())return;const now=AW();
 Object.keys(S.offers).forEach(id=>{const off=S.offers[id];if((off.due||0)>now&&!dealAllIn(off))return;const rec=dealResolveOne(id,notes);if(rec)DEAL_OUT.push(rec)})}
/* every GM has made an offer or let the others have them (or the time to answer is up): no need to wait past this week's airing */
function dealAllIn(off){return localSeats().every(k=>off.by&&off.by[k]||off.pass&&off.pass[k])||!!off.t0&&Date.now()-off.t0>=(typeof FA_WAIT_H!=='undefined'?FA_WAIT_H:12)*3600e3}
/* one offer decided now: at airing (dealResolveAll), or early once every other GM has let the only bidder have them (faanswer.js) */
function dealResolveOne(id,notes,early){const off=S.offers[id];if(!off)return null;const now=AW();delete S.offers[id];const w=S.w[id];if(!w||w.own)return null;
  const bids=Object.keys(off.by||{}).map(b=>({b,o:off.by[b]})).filter(x=>localSeats().includes(x.b));
  const ok=bids.filter(x=>(S.money[x.b]||0)>=x.o.bonus&&ownList(x.b).length<30);
  ok.forEach(x=>x.u=dealU(w,x.o,x.b)+R(-DEAL_LUCK,DEAL_LUCK));ok.sort((a,b)=>b.u-a.u||(a.o.at||0)-(b.o.at||0));const top=ok[0];
  const rec={id,name:w.name,bids:bids.map(x=>({b:canonKey(x.b),s:dealSum(x.o)})),win:null,why:''};
  if(top&&(top.u>=DEAL_OK||top.o.quick)){dealSign(w,top.b,top.o);rec.win=canonKey(top.b);rec.why=bids.length>1?dealWhy(w,top,ok[1]):'';
   const n=`✍️ ${w.name} signs with ${nameOf(top.b)}${bids.length>1?` — picked from ${bids.length} sealed offers for ${rec.why}`:early?' — nobody else made a counter-offer':''}.`;notes.push(n);news(n)}
  else{const n=`🚫 ${w.name} turned down ${bids.length>1?'every offer':'the offer from '+nameOf(bids[0]&&bids[0].b||'p')} and stays a free agent.`;notes.push(n);news(n);
   bids.forEach(x=>{w.snub=w.snub||{};w.snub[canonKey(x.b)]=now+1})}
  return rec}
function dealLocal(d){return Object.assign({},d,{win:d.win?localKey(d.win):null,bids:d.bids.map(x=>Object.assign({},x,{b:localKey(x.b)}))})}

/* ---------- re-signing: their demands, your answer ---------- */
/* their opening demand is the same price every other screen quotes (askSal/resignCost: morale, star power, show heat) */
function dealDemands(w){const have=dealActive(w);const n=w.pop>=72?2:w.pop>=58?1:0;return dealWantList(w).filter(k=>(!have.includes(k)||k==='cc')&&dealWants(w)[k]>=1.15).slice(0,n)}
function dealAsk(w){return {bonus:Math.max(1,resignCost(w)),sal:askSal(w),perks:dealDemands(w)}}
function dealNegotiate(id){if(mpLocked())return;const w=S.w[id];if(!w||w.own!=='p')return;
 if(w.neg&&w.neg.no&&w.neg.no>AW())return toast(`${w.name} walked away from the table. Try again in week ${wkOf(w.neg.no)}.`);
 if(!w.neg||w.neg.no||w.neg.wk!==AW())w.neg={r:1,wk:AW(),ask:dealAsk(w)};
 DL={id,mode:'neg',bi:2,si:2,len:CON_LENS[w.neg.len]?w.neg.len:'std',ask:w.neg.ask,perks:new Set(w.neg.ask.perks.filter(k=>k!=='cc'||ccRoom(w,'p')))};renderDeal()}
/* v719: on their last show they know you're out of time, so they bend less (NEG_LAST) */
const NEG_LAST=.04;
/* morale's part is read from the same neutral point as the price (MOR_ASK0); NEG_BASE() carries the rest (read at call time: index.html defines MOR_ASK0 after this file loads), so the sum is
   exactly .06+(mor-55)/250 as before */
const NEG_MOR=w=>(w.mor-MOR_ASK0)/250,NEG_BASE=()=>.06+(MOR_ASK0-55)/250,NEG_TRUST=.06,NEG_STAR=.04,NEG_TIME=.03;
/* lowballs offend more below this morale (negInsult) */
const NG_TOUCHY=55;
function negLenient(w){return NEG_BASE()+NEG_MOR(w)+dealShow('p')+(w.con>4?NEG_TIME:0)-(w.con<=1?NEG_LAST:0)-NEG_TRUST*(w.trust||0)-(w.pop>=80?NEG_STAR:0)}
/* v1120: their bottom line is set when talks open. A counter gives up part of the way to it (negCounter keeps what's left in w.neg.rm), so
   holding out finds their line but never moves it */
const negLeft=w=>w.neg&&w.neg.r>1&&w.neg.rm!=null?w.neg.rm:negLenient(w);
/* how far under their ask (bonus and salary together) an offer can come and still be taken, with every demand agreed */
const negRoom=w=>negLeft(w)/Math.max(.01,dealWants(w).money);
/* what refusing a demand adds to the offer they need, as a share of their ask (bonus and salary together) */
const negBuyout=(w,k)=>.5*PERKS[k].v*dealWants(w)[k]/Math.max(.01,dealWants(w).money);
/* the least offer they'll take with these demands refused, against their ask (+ over, - under): exactly negSend's line */
const negNeed=(w,refused)=>refused.reduce((a,k)=>a+negBuyout(w,k),0)-negRoom(w);
const NG_MAXRAW=NG_WB*NG_BONUS[NG_BONUS.length-1]+(1-NG_WB)*NG_SAL[NG_SAL.length-1];
/* v1120: with no talks to be had (they walked out, or the season's over), the re-sign price has no promises in it, so it covers what refusing
   their demands costs at the table: read by askSal (index.html), so every screen quotes it. 1 while talks are open.
   After a walkout they give up none of the room they'd have had */
function plainX(w){if(!w||w.own!=='p')return 1;const out=!!(w.neg&&w.neg.no>AW());if(!out&&S.phase!=='over')return 1;const d=dealDemands(w);if(!d.length)return 1;return Math.max(1,1+negNeed(w,d)+(out?Math.max(0,negRoom(w)):0))}
/* their counter to an offer they didn't take: they meet you partway on money and dig in on the demand they care about most, but never ask
   for less than they'd take. rm: how much further they'd bend from it */
function negCounter(w,o,ask){const W=dealWants(w);const dropped=ask.perks.filter(k=>!o.perks.includes(k)).sort((a,b)=>W[b]-W[a]);const keep=dropped.filter((k,j)=>W[k]>=1.15&&(j===0||k==='cc')).slice(0,2);
 const gone=dropped.length>keep.length,extra=gone?1.1:1,L=negLeft(w),low=gone?1-L:Math.min(1,1-L);
 const nx={bonus:Math.max(o.bonus,(ask.bonus+o.bonus)/2*extra),sal:Math.max(o.sal,(ask.sal+o.sal)/2*extra),perks:o.perks.filter(k=>ask.perks.includes(k)).concat(keep)};
 const u=negU(w,nx,ask);if(u<low){const raw=dealRaw(nx,ask.bonus,ask.sal,NG_WB),f=(raw+(low-u)/Math.max(.01,W.money))/raw;nx.bonus*=f;nx.sal*=f}
 nx.bonus=Math.max(1,Math.round(nx.bonus));nx.sal=Math.max(1,Math.round(nx.sal));
 return {nx,keep,rm:Math.max(0,negU(w,nx,ask)-low)}}
/* sizes in words: talks never show the player an exact percentage (v927) */
const negSize=x=>{x=Math.abs(x);return x<.045?'a little ':x<.115?'':'a lot '};
const negFar=x=>{x=Math.abs(x);return x<.045?'a little ':x<.115?'':'well '};
const negOdds=r=>r<.25?'a small risk':'a real risk';
/* the Read of the room: a reason and what it does, one thing each (the user's call: no strings of "asks a little less · deals easier").
   What a reason adds to or takes off the salary they ask, in money; one that doesn't move the price says if it makes them easier or harder to sign.
   Red costs you, green helps, on every line, headliners too (the user's call) */
function negWhy(w){const l=[],P=mkt(w)*askX(w),now=sal(w),sh=dealShow('p');
 /* f: the reason's part in askX. They never ask for less than they're on now (askSal) */
 const add=(i,t,f,ease)=>{const d=f?Math.max(now,P)-Math.max(now,P/f):0,m=Math.round(Math.abs(d)*MO);if(!m&&!ease)return;
  l.push({i,t,d:m?`${moSal(Math.abs(d))} ${d>0?'more':'less'}`:ease>0?'easier to sign':'harder to sign',c:(m?d<0:ease>0)?'good':'bad'})};
 const mw=typeof moodWord==='function'?moodWord(w.mor):['','Morale'],ml=NEG_MOR(w);
 add(mw[0],mw[1],morAsk(w),Math.abs(ml)>=.005?ml:0);
 add(sh>0?'🔥':'🧊',sh>0?'Hot show':'Show is behind',showAsk(w),Math.abs(sh)>=.005?sh:0);
 add('⭐',w.pop>=80?'Top star':'Big name',popAsk(w),w.pop>=80?-1:0);
 if(w.own&&w.sr&&typeof starX==='function')add('🌟',drawLv(w)>1?drawName(w):'On the rise',starX(w),0);
 if(w.trust)add('💔',`${w.trust} broken promise${w.trust>1?'s':''}`,0,-1);
 if(w.con>4)add('📅','Plenty of time left',0,1);else if(w.con<=1)add('⏳','Last show on their deal',0,-1);
 return l}
function negWhyHtml(w,refused){const r=negRoom(w),nd=negNeed(w,refused||[]);
 return `${negWhy(w).map(x=>`<div class="row sb" style="gap:8px;margin-top:4px"><span class="tiny">${x.i} ${esc(x.t)}</span><span class="tiny ${x.c==='bad'?'bad':x.c==='good'?'good':'muted'}" style="text-align:right">${esc(x.d)}</span></div>`).join('')}
 <div class="tiny" style="margin-top:6px">${refused&&refused.length?(nd>NG_MAXRAW-1?`Refusing ${refused.length>1?'those demands':'that demand'} costs more than the top offer covers — they'll only sign with it agreed.`:nd>.005?`With what you've refused, they'll want an offer <b>${negFar(nd)}over their ask</b>.`:nd<-.005?`Even with what you've refused, they'd take an offer <b>${negFar(nd)}under their ask</b>.`:`With what you've refused, they'll want their full ask.`):r>.005?'':`They won't take less than their full ask.`}</div>`}
/* before talks: one line on how their mood is moving the price, when it is */
function negMoodTip(w){if(!w||w.own!=='p')return '';const star=typeof starTip==='function'?starTip(w):'';return negMoodSay(w)+star}
function negMoodSay(w){const mx=morAsk(w)-1;if(Math.abs(mx)<.03)return '';const mw=typeof moodWord==='function'?moodWord(w.mor):['',''];
 return mx>0?` ${mw[0]} ${mw[1]} (morale ${Math.round(w.mor)}): asking ${negSize(mx)}more than if they were happy${w.con>1?' — lift their mood before talks to bring it down':''}.`:` ${mw[0]} ${mw[1]} here: asking ${negSize(mx)}less.`}
window.negMoodTip=negMoodTip;
function negU(w,o,ask){const W=dealWants(w);return 1+(dealRaw(o,ask.bonus,ask.sal,NG_WB)-1)*W.money-.5*dealPerkU(w,ask.perks.filter(k=>!o.perks.includes(k)))}
/* exactly what negSend will do: sign (g>=0), counter (g>=-.3 before round 3) or walk; an offer that can offend says roughly how likely */
function negWord(w,o,ask){if(o.bonus>=ask.bonus&&o.sal>=ask.sal&&ask.perks.every(k=>o.perks.includes(k)))return ['good','They\'ll sign'];const g=negU(w,o,ask)-(1-negLeft(w)),rk=negRisk(w,o,ask),odds=negOdds(rk);const last=(w.neg&&w.neg.r||1)>=3;
 if(g>=0)return rk?['warnt',`They'll sign, but there's ${odds} it insults them`]:['good','They\'ll sign'];
 if(g<-.3)return ['bad','They\'ll walk away'];if(last)return ['bad','Final round — they\'ll walk'];
 return rk?['bad',`They'll counter, with ${odds} they walk out insulted`]:['warnt','They\'ll counter']}
function renderNeg(){const w=S.w[DL.id];const ask=negAsk();const o=dlOffer();const [cls,word]=negWord(w,o,ask);const r=w.neg?w.neg.r:1;
 openModal(`<div class="h mhd">Re-signing ${esc(w.name)}</div><div class="muted">${Math.max(0,w.con)} week${w.con===1?'':'s'} left · morale ${Math.round(w.mor)}${w.trust?` · ${w.trust} broken promise${w.trust>1?'s':''}`:''}${r>1?` · round ${r} of 3`:''}</div>
 <div class="card"><div class="h small">${r>1?'Their counter':'Their ask'}</div><div>💰 ${money(ask.bonus)} to sign · ${moSal(ask.sal)} for ${conTerm(w,'p',w.con,DL.len)} more weeks</div></div>
 ${dlLenHtml(w,o.sal,w.con)}
 <div class="h small mt">Signing bonus</div>${dlChips(NG_BONUS,DL.bi,'bi',ask.bonus,'',negRefused()?null:NG_TOP)}
 <div class="h small mt">Salary</div>${dlChips(NG_SAL,DL.si,'si',ask.sal,'/mo',negRefused()?null:NG_TOP)}${negRefused()?`<div class="muted tiny" style="margin-top:6px">Refusing a demand? Offer more than they asked to make up for it.</div>`:''}
 ${ask.perks.includes('cc')&&!ccRoom(w,'p')?`<div class="muted tiny">🪑 You already have ${CC_MAX} wrestlers with creative control, so you can't agree to that one.</div>`:''}${ask.perks.length?`<div class="h small mt">Their demands</div>${ask.perks.map(k=>`<button class="choice" onclick="dlSet('perk','${k}')" style="${DL.perks.has(k)?'box-shadow:inset 0 0 0 2px var(--gold)':''}"><span class="key"><span>${DL.perks.has(k)?'✓':'✕'}</span></span><div><b>${PERKS[k].n}</b> <span class="tg ${DL.perks.has(k)?'good':'bad'}">${DL.perks.has(k)?'Agreed':'Refused'}</span><div class="muted tiny">${esc(perkDesc(k))}${DL.perks.has(k)?'':` Refusing it means they'll want ${negSize(negBuyout(w,k))}more money.`}</div></div></button>`).join('')}`:''}
 <div class="card"><div class="row sb"><span>Read of the room</span><b class="${cls==='bad'?'bad':cls==='warnt'?'gold':'good'}">${word}</b></div>${negWhyHtml(w,ask.perks.filter(k=>!o.perks.includes(k)))}</div>${typeof roomCard==='function'?roomCard(o.sal-sal(w),o.bonus,{now:sal(w)}):''}
 <button class="btn" ${S.money.p<o.bonus?'disabled':''} onclick="negSend()">${o.bonus===ask.bonus&&o.sal===ask.sal&&o.perks.length===ask.perks.length?'Agree to everything':'Send this offer'} · ${money(o.bonus)}</button><button class="btn ghost" onclick="DL=null;closeModal()">Not now</button>`)}
function negSend(){if(!DL||mpLocked())return;const w=S.w[DL.id];const ask=negAsk();const o=dlOffer();if(S.money.p<o.bonus)return toast('Not enough money.');
 const u=negU(w,o,ask),need=1-negLeft(w);const r=w.neg?w.neg.r:1;DL=null;
 const all=o.bonus>=ask.bonus&&o.sal>=ask.sal&&ask.perks.every(k=>o.perks.includes(k));
 /* v319: decide the insult up front — it was read before it was declared, so any offer short of everything threw and did nothing */
 const insulted=!all&&Math.random()<negRisk(w,o,ask);
 if(all||(u>=need&&!insulted)){S.money.p-=o.bonus;w.sal=o.sal;w.con=Math.max(0,w.con)+conTerm(w,'p',w.con,o.len);morW(w,all?12:6,'Re-signed');delete w.neg;dealTerms(w,o.perks);
  news(`✍️ ${w.name} re-signed with ${S.gm}.`);save();render();
  return openModal(`<div class="h mhd">Deal done</div><p><b>${esc(w.name)}</b> is signed through ${w.con} more weeks at ${moSal(w.sal)}.</p>${o.perks.length?`<p class="muted tiny">In the contract: ${o.perks.map(k=>PERKS[k].i+' '+PERKS[k].n).join(', ')}. You'll see what's owed on the Book screen.</p>`:''}<button class="btn" onclick="closeModal()">OK</button>`)}
 if(!insulted&&u>=need-.3&&r<3){/* their counter: negCounter */
  const {nx,keep,rm}=negCounter(w,o,ask);nx.bonus=Math.max(1,Math.round(nx.bonus/lenX(o)));
  w.neg={r:r+1,wk:AW(),ask:nx,len:o.len,rm};morW(w,-2,'Contract talks dragged on');save();
  DL={id:w.id,mode:'neg',bi:2,si:2,len:o.len,ask:nx,perks:new Set(nx.perks)};renderDeal();
  return toast(`${w.name} came back with a counter${keep.length?` — they won't budge on ${PERKS[keep[0]].n.toLowerCase()}`:''}.`)}
 w.neg={no:AW()+2};morW(w,-(insulted?10:6),insulted?'Insulted by your contract offer':'Contract talks fell through');save();render();
 openModal(`<div class="h mhd">${esc(w.name)} walks away</div><p>${insulted?'They took that offer as an insult. ':'They\'re not taking that. '}${w.con<=2?"Their contract is almost up — if nothing changes, they'll test free agency.":`They'll talk again in two weeks. Until then they'll only re-sign for ${moSal(askSal(w))}, no haggling.`}</p><p class="muted tiny">Morale −${insulted?10:6}.</p><button class="btn" onclick="closeModal()">OK</button>`)}

/* ---------- briefing section ---------- */
function dealBrief(){const sec=[];const nm=w=>`<a href="#" onclick="closeModal();showW('${w.id}');return false">${esc(w.name)}</a>`;
 if(S.offers&&ON()){const rows=Object.keys(S.offers).map(id=>{const o=S.offers[id],w=S.w[id];if(!w||w.own)return '';const ks=Object.keys(o.by||{});const mine=!!o.by.p;
   const out=!mine&&o.pass&&o.pass.p;
   return `<div class="row sb brow"><span>${nm(w)} · POP ${Math.round(w.pop)}<br><span class="muted tiny">${ks.length} sealed offer${ks.length>1?'s':''}${mine?' (one is yours)':out?' (you let them go)':''} · decides when week ${wkOf(o.due)} airs</span></span>${out?'':`<button class="mini" onclick="closeModal();dealOffer('${id}')">${mine?'Revise':'Counter'}</button>`}</div>`}).filter(Boolean);
  if(rows.length)sec.push({i:'📨',t:'Sealed offers on the table',u:rows.length&&Object.values(S.offers).some(o=>!o.by.p&&o.due<=AW()),rows})}
 const owed=dealOwed().filter(({w,k})=>!w.inj&&(k!=='ppv'||curShow().ppv));
 if(owed.length)sec.push({rep:1,i:'📜',t:'Contract promises',rows:owed.map(({w,k})=>`<div class="brow">${nm(w)} · ${dealTermTxt(w,k)}</div>`)});
 return sec}
