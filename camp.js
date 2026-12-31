/* Tony Khan Simulator — Training camp: "The steamroller incident".
   A first-time player's sandbox. You're pulled out of the stands before a show by Corduroy Blouse, executive assistant to
   the late GM, known only as the boss (an unexpected steamroller incident), and run his promotion for four weeks: three TV shows and
   the year's first PPV (a plain one, drawn like any year's: yearcal.js). Then the board hires you, every handshake contract dies with the boss, and your career starts with a
   real draft.
   • campStart()   — from the New game screen: a solo game on Easy, the draft auto-picked for both sides, the
                     network mandate set to "Build a full-blown feud" (the month's lesson), the opening cutscene.
   • Each week has a checklist (CAMP_WK → CAMP_T). Live items tick themselves as the card changes; `post` items are
     judged by the show (rating, heat, the mandate). It shows on Home and on Book.
   • Lessons: a briefing on Home at the start of each week, a Book walkthrough the first time Book opens that week, and
     one-time tips when something first comes up (a promise, a brewing rivalry, tired wrestlers, the Titles screen).
     They play in the tutorial overlay (TUT track 'camp'); some stops are THE COACH's own (TUT_STEPS), the rest are
     Corduroy's (CAMP_S). The regular first-week tour is skipped in a camp game, and in the career game it starts.
   • After every show, a report card: what you hit, what you missed and what each miss cost. After the PPV, the
     graduation report, the board's offer and campCareer() — a Normal game that starts at the draft.
   State: S.camp {st:'on'|'done', log:{wk:{t:[[id,ok,detail]],r,g,ga,seen}}, br, bk, tips:{}} — in the save. Per device:
   localStorage tksim_camp {done, best}.
   Loaded after the main script and every system it reads (last before online.js). */
'use strict';
(function(){
const CAMP_KEY='tksim_camp';
const CAMP_N=4;                                         /* the camp runs up to and including the year's first PPV (calFirst, yearcal.js) */
const ppvN=()=>tvc(()=>PPVS[CAMP_N],'')||'the PPV';       /* its name */
const BLOW=typeof FEUD_PAY==='number'?FEUD_PAY:45;       /* heat a feud needs for a PPV blow-off */
const MIC_OK=85,MIC_HOT=20;                              /* a promo needs a talker, or a rivalry's heat behind it */
const ASSIST={n:'Corduroy Blouse',r:'Executive Assistant',img:'corduroy.webp'};
const COACH={n:'THE COACH',r:'Head Trainer',img:'coach.webp'};
const C=()=>S&&S.camp&&!ON()?S.camp:null;
const ACT=()=>{const c=C();return c&&c.st==='on'?c:null};
const store=()=>{try{return JSON.parse(localStorage.getItem(CAMP_KEY)||'{}')||{}}catch(e){return {}}};
const keep=o=>{try{localStorage.setItem(CAMP_KEY,JSON.stringify(Object.assign(store(),o)))}catch(e){}};
const Wr=id=>id&&S.w[id];
const nm=id=>Wr(id)?esc(Wr(id).name):'someone';
const tvc=(f,fb)=>{try{const v=f();return v==null||(typeof v==='number'&&!isFinite(v))?fb:v}catch(e){return fb}};

/* ---------------- reading tonight's card ---------------- */
const card=()=>(S.card&&S.card.p)||[];
const full=m=>!!m&&Array.isArray(m.sides)&&m.sides.length>=2&&m.sides.every(s=>Array.isArray(s)&&s.length&&s.every(id=>Wr(id)));
const sp=m=>typeof isSp==='function'&&isSp(m);
const matches=()=>card().filter(sl=>sl&&sl.k==='match'&&full(sl.d)).map(sl=>sl.d);
const promos=()=>card().filter(sl=>sl&&sl.k==='promo'&&sl.d&&Wr(sl.d.a)).map(sl=>sl.d);
function pairs(m){const o=[];for(let i=0;i<m.sides.length;i++)for(let j=i+1;j<m.sides.length;j++)for(const a of m.sides[i])for(const b of m.sides[j])o.push([a,b]);return o}
function mainEvent(){const c=card();for(let i=c.length-1;i>=0;i--)if(c[i]&&c[i].k==='match')return full(c[i].d)?c[i].d:null;return null}
const ids=m=>m.sides.flat();
const opp=(a,b)=>Wr(a)&&Wr(b)&&Wr(a).al!==Wr(b).al;
/* your rivalries, hottest first */
function myHeat(){const out=[];for(const k in (S.heat||{})){const [a,b]=k.split('|');if(Wr(a)&&Wr(b)&&Wr(a).own==='p'&&Wr(b).own==='p'&&S.heat[k]>0)out.push({a,b,h:S.heat[k]})}return out.sort((x,y)=>y.h-x.h)}
const lvl=n=>tvc(()=>FTIER[n][0],[20,45,75][n]);
const stOK=()=>100-tvc(()=>FAT_OK,35);
const goHome=()=>3.5+tvc(()=>MB_SHIFT,.75);
const bar=()=>tvc(()=>MB_BAR,3.5);
const fr=v=>tvc(()=>fracTxt(v),String(v));
const fansTxt=n=>tvc(()=>fmtFans(n),Math.round(n/1000)+'K');
const sgn=n=>(n>=0?'+':'−')+fansTxt(Math.abs(n));
const go_=(t)=>`go('${t}')`;

/* ---------------- the checklist items ----------------
   live() → {ok:true|false|null, d:'state', a:[label,js]}  (ok null = doesn't apply this week; the row is hidden)
   post(r) → same, judged after the show with r = {rating, gain, gainAi, ppv, mand}
   why — what it pays, for the row's "why" and the report card */
const CAMP_T={
 door:{i:'🚪',t:'Answer everyone at your office door',why:'Nothing goes live while someone is waiting. Every yes is a promise you have to keep, and every no costs a little morale, so answer with the card in mind.',
  live(){const n=tvc(()=>inboxList().length,0);return n?{ok:false,d:`${n} waiting`,a:['Open the door','openInbox()']}:{ok:true,d:'Line\'s clear'}}},
 world:{i:'🌍',t:'Crown a world champion',why:'Belts start vacant, and your world champion is the prize every big story chases: the Royal Rumble winner earns a title shot at them. With the world title vacant, nobody has anything to chase.',
  live(){const W=tvc(()=>Object.values(S.titles).filter(t=>t.br==='p'&&t.kind!=='tag'&&titleSlot(t).startsWith('world')),[]);
   const m=matches().find(m=>m.title&&W.some(t=>t.id===m.title&&!t.holders.length)&&finCrowns(m));if(m)return {ok:true,d:`The ${esc(S.titles[m.title].n)} title is on the line`};
   if(W.some(t=>t.holders.length))return {ok:true,d:'You have a world champion'};return W.length?{ok:false,d:'Your world title is vacant',a:['Titles',go_('titles')]}:{ok:null}}},
 crown:{i:'👑',t:'Crown a champion',why:'Belts start vacant. A champion gives the Casuals a title to care about, and every defense builds the belt. Or build to the PPV: get a feud to 🔥'+tvc(()=>FIRST_HEAT,65)+', settle it clean over the belt, and the belt starts Prestigious.',
  live(){const v=tvc(()=>inaugList().filter(t=>!crownHeld(t)).map(t=>t.id),[]);if(!v.length)return tvc(()=>inaugList().length,0)?{ok:true,d:tvc(()=>{const p=crownPlan(inaugList().find(crownHeld));return `Building to ${esc(p.n)}${p.full?`: 🔥${p.h} of ${FIRST_HEAT}`:''}`},'Building to your PPV')}:{ok:null};const m=matches().find(m=>m.title&&v.includes(m.title)&&finCrowns(m));
   return m?{ok:true,d:`The ${esc(S.titles[m.title].n)} title is on the line`}:{ok:false,d:`${v.length} belt${v.length>1?'s':''} without a champion`,a:['Titles',go_('titles')]}}},
 fh:{i:'⚔️',t:'Book a face vs heel match',why:'Face vs heel lifts a match\'s Basics and builds feud heat nearly twice as fast as two faces or two heels.',
  live(){const m=matches().find(m=>!sp(m)&&pairs(m).some(([a,b])=>opp(a,b)));return m?{ok:true,d:pairs(m).filter(([a,b])=>opp(a,b)).slice(0,1).map(([a,b])=>`${nm(a)} vs ${nm(b)}`)[0]}:{ok:false,d:matches().length?'Every match is face vs face or heel vs heel':'Nothing booked yet'}}},
 crowds:{i:'👥',t:'Give every crowd a match of its own',why:'Each hardcore crowd needs a real match of its own every show, or it shrinks and drifts to the rival. The symbols on a booked match show which crowds it reaches. One wrestler in their style is often only a taste; both sides in their style is a full serving.',
  live(){if(typeof FB_HC==='undefined'||typeof fbMatchGroups!=='function')return {ok:null};
   const have=new Set(ownList('p').filter(w=>!w.inj).flatMap(w=>tvc(()=>fgOf(w),[])).filter(g=>FB_HC.includes(g)));
   const got=new Set(matches().flatMap(m=>tvc(()=>fbMatchGroups(m),[])));const need=[...have];const miss=need.filter(g=>!got.has(g));
   const lab=g=>`${tvc(()=>fgIc(g),'')} ${esc(FG_N[g]||g)}`;
   return {ok:!miss.length&&need.length>0,d:miss.length?`${need.length-miss.length}/${need.length} · missing ${miss.map(lab).join(', ')}`:`All ${need.length} crowds have something`}}},
 star:{i:'⭐',t:'Get your biggest star on the show',why:'Big names draw the Casuals, who are most of your viewers, from anywhere on the card. The last match counts the most, so save your best match for it.',
  live(){const top=ownList('p').filter(w=>!w.inj).sort((a,b)=>b.pop-a.pop)[0];if(!top)return {ok:null};const on=matches().some(m=>ids(m).includes(top.id))||promos().some(p=>p.a===top.id||p.b===top.id);
   return on?{ok:true,d:`${esc(top.name)} (${Math.round(top.pop)} popularity) is on the card`}:{ok:false,d:`${esc(top.name)} is your biggest name, and not on the card`}}},
 mic:{i:'🎤',t:`Hand the mic to talkers (${MIC_OK}+ Mic) or a rivalry`,why:'A promo\'s stars come from the talker\'s Mic and the feud\'s heat. Mic 85 is about 3★ on its own, and a rivalry behind it lifts that. A mumbler drags the show down.',
  live(){const p=promos();if(!p.length)return {ok:false,d:'No promos booked yet'};const weak=p.filter(x=>Wr(x.a).mic<MIC_OK&&!(x.b&&heatOf(x.a,x.b)>=MIC_HOT));return weak.length?{ok:false,d:`${weak.map(x=>nm(x.a)+' ('+Math.round(Wr(x.a).mic)+')').join(', ')} on the mic`}:{ok:true,d:`${p.length} promo${p.length>1?'s':''} worth hearing`}}},
 bar:{i:'📊',t:`Beat ${fr(bar())}★ as a show`,why:`Every crowd judges each segment against ${fr(bar())}★. Beat it and they grow; fall short and they wander off.`,
  post(r){return {ok:r.rating>=bar(),d:`${fr(Math.round(r.rating*4)/4)}★ show`}}},
 feud:{i:'🔥',t:'Keep a rivalry going',why:'Story lifts a match past the bar, and most of story is feud heat. Rivals who keep meeting — in the ring or face to face on the mic — keep building it.',
  live(){const hot=myHeat().filter(x=>x.h>=8);const on=hot.find(x=>matches().some(m=>inMatch(m,x.a,x.b))||promos().some(p=>p.b&&(p.a===x.a&&p.b===x.b||p.a===x.b&&p.b===x.a)));
   return on?{ok:true,d:`${nm(on.a)} and ${nm(on.b)} (🔥${Math.round(on.h)}) meet again`}:{ok:false,d:hot.length?`Hottest: ${nm(hot[0].a)} and ${nm(hot[0].b)} (🔥${Math.round(hot[0].h)})`:'No rivalries yet: book a face vs heel match'}}},
 norep:{i:'🔁',t:'Don\'t rerun last week\'s matches',why:'The same pairing two weeks running builds only half the heat. Alternate: wrestle one week, talk the next.',
  live(){const m=matches();if(!m.length)return {ok:false,d:'Nothing booked yet'};const r=m.filter(x=>!sp(x)).flatMap(pairs).find(([a,b])=>tvc(()=>repMatch(a,b),false));return r?{ok:false,d:`${nm(r[0])} and ${nm(r[1])} met last week`}:{ok:true,d:'Every match is fresh'}}},
 f2f:{i:'🗣️',t:'A face and a heel go face to face on the mic',why:'A promo between two rivals builds heat without costing stamina, and a promo before their match hypes it.',
  live(){const p=promos().find(p=>p.b&&opp(p.a,p.b));return p?{ok:true,d:`${nm(p.a)} and ${nm(p.b)}`}:{ok:false,d:'Pick a two-person promo (Promo Battle, Sneak Attack, Contract Signing) with a face and a heel'}}},
 fresh:{i:'🔋',t:`Nobody under ${stOK()} stamina wrestles`,why:`Below ${stOK()} stamina matches suffer and injuries start, and the risk climbs fast below ${100-tvc(()=>FAT_RISK,55)}. A Fresh wrestler never gets hurt in a match. A promo-only week gives back the most.`,
  live(){if(!matches().length)return {ok:false,d:'Nothing booked yet'};const t=[...new Set(matches().flatMap(ids))].filter(id=>tvc(()=>sta(Wr(id)),100)<stOK());return t.length?{ok:false,d:`Tired: ${t.map(id=>nm(id)+' ('+sta(Wr(id))+')').join(', ')}`}:{ok:true,d:'Everyone in a match is fresh'}}},
 prom:{i:'📜',t:'Keep tonight\'s promises',why:'A kept promise sends that wrestler out hungry and brings in fans. A broken one costs morale, the whole locker room hears about it, and a contract term pays out six weeks of salary.',
  live(){const d=tvc(()=>duePromises(),[]).filter(pr=>Wr(pr.a)&&Wr(pr.b)&&Wr(pr.a).own==='p'&&Wr(pr.b).own==='p');if(!d.length)return {ok:null};
   const miss=d.filter(pr=>!matches().some(m=>inMatch(m,pr.a,pr.b)&&(!pr.title||m.title===pr.title)));return miss.length?{ok:false,d:`Not booked: ${miss.map(pr=>nm(pr.a)+' vs '+nm(pr.b)).join(', ')}`}:{ok:true,d:`${d.length} promised match${d.length>1?'es':''} booked`}}},
 brew:{i:'🌡️',t:`A rivalry reaches ${lvl(0)} heat (🔥 brewing)`,why:'A rivalry brewing is the first step toward a PPV payoff. Face vs heel, titles on the line and messy finishes build it fastest.',
  post(){const h=myHeat()[0];return h&&h.h>=lvl(0)?{ok:true,d:`${nm(h.a)} and ${nm(h.b)}: 🔥${Math.round(h.h)}`}:{ok:false,d:h?`Hottest is 🔥${Math.round(h.h)}`:'No rivalries yet'}}},
 sign:{i:'✍️',get t(){return `Announce ${anPpv(ppvN())} match with a Contract Signing`},why:`Every match you announce for the PPV adds ${tvc(()=>HYPE_ANN[0],3)} to ${tvc(()=>HYPE_ANN[2],12)} hype, more the hotter the feud (up to ${tvc(()=>HYPE_ANN[1],4)} matches), and hype sells seats and brings fans on the night.`,
  live(){const p=promos().find(p=>p.type==='contract'&&p.b);const pend=(S.promises||[]).filter(pr=>pr.kind==='contract'&&pr.week===CAMP_N);
   return p?{ok:true,d:`${nm(p.a)} vs ${nm(p.b)} goes on the ${ppvN()} card`}:pend.length?{ok:true,d:`${pend.length} match${pend.length>1?'es':''} already signed`}:{ok:false,d:'Tap a promo slot and pick Contract Signing'}}},
 boil:{i:'💥',t:'Two rivals talk without touching',why:'Rivals who cut promos in two different weeks with no match between them for 4 weeks are boiling over: when they finally fight, the match gets +¼★ and 1.5× heat.',
  live(){const now=AW();const p=promos().find(p=>p.b&&((S.ph&&S.ph[key(p.a,p.b)])||[]).some(w=>w<now&&now-w<=4)&&!matches().some(m=>inMatch(m,p.a,p.b))&&!tvc(()=>feudPhysical(p.a,p.b,4),false));
   if(p)return {ok:true,d:`${nm(p.a)} and ${nm(p.b)}: their second promo, no match`};
   const near=promos().find(p=>p.b&&tvc(()=>feudPhysical(p.a,p.b,4),false));
   return {ok:false,d:near?`${nm(near.a)} and ${nm(near.b)} wrestled in the last 4 weeks: pick a pair who haven't`:'A second promo for two rivals who had one before, with no match between them in the last 4 weeks'}}},
 gohome:{i:'🏠',t:`A strong go-home show (${fr(goHome())}★)`,why:`The last TV show before a PPV matters most: ${fr(goHome())}★ or better adds a big chunk of hype, and a flat one costs some.`,
  post(r){return {ok:r.rating>=goHome(),d:`${fr(Math.round(r.rating*4)/4)}★ show`}}},
 ready:{i:'🎯',get t(){return `A feud ready for ${ppvN()} (${BLOW}+ heat)`},why:`A PPV match pays off a feud at ${BLOW}+ heat with a clean finish: the biggest payoff in the game. Below that, the match settles nothing and the feud loses half its heat.`,
  post(){const h=myHeat()[0];return h&&h.h>=BLOW?{ok:true,d:`${nm(h.a)} and ${nm(h.b)}: 🔥${Math.round(h.h)}`}:{ok:false,d:h?`Hottest is 🔥${Math.round(h.h)}`:'No rivalries yet'}}},
 belt:{i:'🏆',t:'Put a title on the line',why:'A title match lifts the card and draws the Casuals. A great defense builds the belt, and a new champion gets more popular. A PPV is the biggest stage for one.',
  live(){const m=matches().find(m=>m.title&&S.titles[m.title]);return m?{ok:true,d:`The ${esc(S.titles[m.title].n)} title is on the line`}:{ok:false,d:'No title match booked yet',a:['Titles',go_('titles')]}}},
 blow:{i:'🧨',t:`Blow off a ${BLOW}+ heat feud with a clean finish`,why:'A clean finish on a PPV settles the feud for the biggest payoff there is: a morale boost for both, and the winner gets more popular.',
  live(){const hot=myHeat().filter(x=>x.h>=BLOW);if(!hot.length)return {ok:false,d:'No feud is at '+BLOW+' heat yet'};
   const m=matches().find(m=>!sp(m)&&pairs(m).some(([a,b])=>heatOf(a,b)>=BLOW));if(!m)return {ok:false,d:`${nm(hot[0].a)} vs ${nm(hot[0].b)} (🔥${Math.round(hot[0].h)}) isn't booked`};
   const cl=(m.fin||'clean')==='clean';return cl?{ok:true,d:'Booked with a clean finish'}:{ok:false,d:'Booked, but with a screwy finish: it won\'t settle'}}},
 prod:{i:'🎆',t:'Buy production for the PPV',why:'Pyro and spectacle lift the show\'s stars, pull in Casuals and sell extra PPV buys. It costs more at a PPV and pays more there too.',
  live(){const k=tvc(()=>prodOf('p',curShow()),'std');return k!=='std'?{ok:true,d:esc(tvc(()=>PROD[k].n,k))}:{ok:false,d:'Pick it above Go live'}}},
 arc:{i:'📖',get t(){return tvc(arcEver,false)?'Book the next stop of your arc':'Start an arc'},why:'An arc is a storyline for one wrestler: book all of its stops, one a week, and the payoff before the deadline for major boosts: popularity, fans and a lasting change. It does the most for the lower card.',
  live(){if(!tvc(arcEver,false))return S.week===2?{ok:false,d:'Nobody has a story yet',a:['Arcs',go_('arcs')]}:{ok:null};const r=tvc(()=>arcGoalRows().rows.find(r=>r.tr==='arc'&&!r.later),null);return r?{ok:!!r.good,d:`${esc(r.who)}: ${esc(r.sub)}`}:{ok:null}}},
 mand:{i:'📺',t:'Deliver the network mandate',why:`The network pays cash and fans for its mandate, and docks ${fansTxt(tvc(()=>MAND_MISS,8000))} fans if you miss it.`,
  live(){const md=S.mand&&S.mand.p;if(!md||!MANDS[md.k])return {ok:null};if(md.done)return {ok:md.done==='ok',d:md.done==='ok'?'Delivered':md.done==='off'?'Called off':'Missed'};let lv=null;try{lv=mandLive(md)}catch(e){}return {ok:false,d:`${esc(MANDS[md.k].n)}${lv&&lv.t?' · '+esc(lv.t):''}`}},
  post(r){return r.mand==='ok'?{ok:true,d:'Delivered'}:{ok:false,d:'Not delivered'}}},
 night:{i:'🥇',t:'Win the night',why:'Whoever gains more fans wins the night, and PPVs swing far more fans than TV.',
  post(r){return {ok:r.gain>r.gainAi,d:`${sgn(r.gain)} vs the rival's ${sgn(r.gainAi)}`}}}};
window.CAMP_T=CAMP_T;
/* `post` items show "After the show" while booking; items with both live and post are judged by post */

const CAMP_WK={
 1:{n:'Learn the card',tasks:['door','world','fh','crowds','star','mic','bar']},
 2:{n:'Build stories',tasks:['door','arc','crown','feud','f2f','norep','fresh','prom','brew']},
 3:{n:'The go-home show',tasks:['door','sign','arc','boil','norep','fresh','prom','gohome','ready']},
 4:{get n(){return ppvN()},tasks:['door','belt','blow','arc','prom','prod','fresh','mand','night']}};
window.CAMP_WK=CAMP_WK;

function rowState(id,res){const T=CAMP_T[id];if(res&&res[id])return res[id];
 if(T.post&&!T.live)return {ok:null,d:'Judged after the show',later:1};let s;try{s=T.live()}catch(e){console.warn('camp',id,e);s={ok:null}}return s}

/* ---------------- the checklist card ---------------- */
function rowsH(wk,res,small){const W=CAMP_WK[wk];if(!W)return '';
 return W.tasks.map(id=>{const T=CAMP_T[id];const s=rowState(id,res);if(s.ok===null&&!s.later)return '';
  const k=s.later?'later':s.ok?'ok':'no';const mark=s.later?'⏳':s.ok?'✓':'○';
  return `<details class="cmp-r ${k}"><summary><span class="cmp-i">${T.i}</span><span class="cmp-t"><b>${esc(T.t)}</b><small>${s.d||''}</small></span><span class="cmp-s">${mark}</span></summary>
  <div class="cmp-why">${esc(T.why)}${s.a&&!small?` <button class="chbtn" onclick="event.stopPropagation();${s.a[1]}">${esc(s.a[0])}</button>`:''}</div></details>`}).join('')}
function dots(){const c=C();return `<span class="cmp-dots">${[1,2,3,4].slice(0,CAMP_N).map(w=>`<i class="${w<S.week||c&&c.st==='done'?'done':w===S.week?'on':''}"></i>`).join('')}</span>`}
function campCard(where){const c=C();if(!c)return '';
 if(c.st==='done')return `<div class="card cmp"><div class="row sb"><b>🎓 Training camp complete</b>${dots()}</div><div class="muted" style="margin:4px 0 8px">The board gave you the job. Your career starts on draft day.</div><div class="row"><button class="btn" onclick="campGrad()">Your report card</button><button class="btn sec" onclick="campCareer()">Start draft day</button></div></div>`;
 if(S.week>CAMP_N)return '';const W=CAMP_WK[S.week];if(!W)return '';
 const live=CAMP_WK[S.week].tasks.map(id=>rowState(id)).filter(s=>s.ok!==null);const done=live.filter(s=>s.ok).length;
 return `<div class="card cmp"><div class="row sb"><div><div class="cmp-k">🎓 Training camp · Week ${S.week} of ${CAMP_N}</div><div class="h small" style="margin:2px 0 0">${esc(W.n)}</div></div>${dots()}</div>
 <div class="cmp-bar"><i style="width:${live.length?Math.round(done/live.length*100):0}%"></i></div>
 <div class="muted tiny" style="margin:6px 0 2px">${done} of ${live.length} done · tap a line for why it matters</div>${rowsH(S.week)}
 <div class="row sb" style="margin-top:8px"><a href="#" class="tiny" style="color:var(--gold2)" onclick="campReplay();return false">↺ Replay this week's lesson</a>${where==='home'?`<a href="#" class="tiny" style="color:var(--gold2)" onclick="go('book');return false">Book the show ›</a>`:''}</div></div>`}
window.campCard=campCard;

/* ---------------- the lessons ----------------
   Corduroy's stops (CAMP_S) and THE COACH's (TUT_STEPS, by id) in the tutorial overlay. A stop with a target the screen
   doesn't show sits in the middle of the screen. */
const A_=ASSIST;
const tgt=(...sels)=>()=>{for(const s of sels){const e=typeof s==='function'?s():document.querySelector(s);if(e&&e.getClientRects().length)return e}return null};
const campEl=tgt('main .card.cmp');
const CAMP_S={
 'a.w1':{who:A_,sel:campEl,t:'The Boss\'s clipboard',b:()=>`Okay. Breathe. The Boss's clipboard was doing most of the work anyway. I've always figured it was the real Booker and he was just the meat suit bringing his ideas into action. Anyway, it's yours now: <b>The Checklist</b>. Each line ticks itself the moment tonight's card handles it. Lines marked <b>⏳</b> are judged by how the show goes. Tap any line to see why it matters.<br><br>Week one is the basics: answer everyone at your office door, crown a world champion, give every crowd something and get your biggest star on the show.<br><br>Our head trainer is going to explain how we win. He's… he's great. You'll love him.`},
 'a.book1':{who:A_,t:'Where the show gets made',b:()=>`This is the <b>Book</b> screen. Tonight is ${tvc(()=>cardMatches(false),3)} matches and 2 promos, top to bottom in the order they air.<br><br>Fill the empty slots, watch the checklist tick, and when it's all green, hit <b>Go live</b>. The Coach will walk you through a match. I'll be right here. Holding the clipboard. Not panicking.`},
 'a.goals':{who:A_,sel:tgt('main .bkgoals'),opt:true,t:'What the network wants',b:()=>{const md=S.mand&&S.mand.p;const M=md&&MANDS[md.k];return `These are your <b>Goals</b>. The big one is the <b>📺 network mandate</b>${M?`: <b>${esc(M.n)}</b>, due at ${ppvN()}`:''}. Deliver it and the network pays ${md?tvc(()=>money(md.cash),'cash'):'cash'} and ${md?fansTxt(md.fans)+' fans':'fans'}. Miss it and we lose ${fansTxt(tvc(()=>MAND_MISS,8000))} fans. The Boss taped it to his monitor.<br><br>The <b>weekly goal</b> is a bonus with no penalty. When the crowd chants for someone, put them anywhere on the card for a pop.`}},
 'a.w2':{who:A_,sel:campEl,t:'Week two: stories',b:()=>`Good news: the network didn't notice anything. Bad news: a show with no stories is a show nobody comes back to.<br><br>Story is what lifts a match past ${fr(bar())}★, and most of story is <b>feud heat</b>, the 🔥 on a card. 🔥 is a rivalry brewing (${lvl(0)}), 🔥🔥 a full-blown feud (${lvl(1)}), 🔥🔥🔥 a blood feud (${lvl(2)}), once you give it a direction: what they're fighting over, and how it ends.<br><br>Pick the two or three rivalries you want to pay off at ${ppvN()} and keep them going, in the ring one week and face to face on the mic the next. Promos cost no stamina, so the tired ones can still talk.<br><br>Somebody's outside with an <b>arc</b>, too: a storyline that's all theirs. Book every stop before the deadline and they get major boosts.<br><br>A tip for next week: start one pair who haven't wrestled on the mic tonight, and keep them out of the ring.`},
 'a.w3':{who:A_,sel:tgt('main .card.hyps',campEl),t:'Week three: the go-home show',b:()=>`${ppvN()} is next week, our first PPV, and this is how many seats we sell: the <b>📣 hype meter</b>, on the button that opens the Road. Good shows push it up. Every match you <b>announce</b> for it adds ${tvc(()=>HYPE_ANN[0],3)} to ${tvc(()=>HYPE_ANN[2],12)}, more the hotter the feud, up to ${tvc(()=>HYPE_ANN[1],4)} matches: book a <b>Contract Signing</b> promo and that match is official.<br><br>Tonight is the <b>go-home show</b>. A ${fr(goHome())}★ night adds a big chunk of hype; a flat one costs us.<br><br>The Boss's favorite trick: two rivals who <b>talk without touching</b>. Promos in two different weeks and no match between them for 4 weeks, and when they finally fight they're <b>boiling over</b>: +¼★ and a lot more heat. Pick a pair who haven't wrestled yet. A signing counts as talking, so it can be the second promo.`},
 'a.sign':{who:A_,t:'Making it official',b:()=>`To announce ${anPpv(ppvN())} match: tap a promo slot, pick <b>Contract Signing</b>, then your two rivals. When it airs, the match goes on the PPV card by itself, and the fans start buying tickets for it.<br><br>Pick rivals you'll keep apart until ${ppvN()}. Signings rarely end peacefully, which is the point.`},
 'a.w4':{who:A_,sel:campEl,t:'PPV night',b:()=>`This is it: <b>${ppvN()}</b>, our first PPV. The Boss would have loved this. Probably from the front row, in a very nice shirt.<br><br>A PPV is a bigger card, ${tvc(()=>cardMatches(true),5)} matches, in front of a bigger crowd, and the fans swing far harder than on TV, both ways.<br><br>Your big feud gets its payoff tonight: ${BLOW}+ heat and a <b>clean</b> finish. Put a title on the line, pay off every promise on the card, and spend on production. Tonight is what it's for.`},
 'a.belt':{who:A_,sel:tgt('main .slot:not(.done)','main .slot',campEl),t:'Gold on the big stage',b:()=>`Put a belt on one of tonight's matches: open the match and use its <b>Title</b> tab. Your champion defends it, or a vacant belt gets its first champion. Settle a feud at 🔥${tvc(()=>FIRST_HEAT,65)}+ over a vacant one, clean, and it starts Prestigious.<br><br>A face challenging a heel champion, or the other way round, is the match the crowd paid to see.`},
 'k.promise':{who:A_,t:'You made a promise',b:()=>`You said yes, so it's a <b>promise</b>. It sits on your checklist and on the Book screen until it's done.<br><br>Keep it and that wrestler goes out hungry and brings in fans. Break it and they sour on you, the whole locker room hears about it, and breaking a contract term pays out six weeks of their salary. Friends backstage take it personally too.<br><br>The Boss never broke a promise. That we know of.`},
 'k.heat':{who:A_,t:'Something\'s brewing',b:()=>{const h=myHeat()[0];return `${h?`<b>${nm(h.a)}</b> and <b>${nm(h.b)}</b> have`:'Two of yours have'} a rivalry brewing 🔥. That's money.<br><br>Keep them crossing paths and it grows: a full-blown feud at ${lvl(1)}, a blood feud at ${lvl(2)} once it has a direction. Settle it with a <b>clean</b> finish at ${BLOW}+ heat, on a PPV for the biggest payoff. Leave a feud 8 weeks without a PPV match and it rots.`}},
 'k.door':{who:A_,sel:tgt(`nav.tabs button[onclick="go('home')"]`),t:'Someone\'s at the door',b:()=>`People line up outside your office at the start of every week: wrestlers with pitches and demands, agents, the network. Nothing goes live until everyone has an answer, and every answer moves somebody's morale.<br><br>The Boss said yes to almost everything. Then he wrote it all down. Write it all down.`}};
window.CAMP_S=CAMP_S;
const stepOf=id=>{const s=CAMP_S[id]||(typeof TUT_STEPS!=='undefined'&&TUT_STEPS.find(x=>x.id===id));if(!s)return null;return Object.assign({id,who:s.who||COACH},s)};
/* the lesson plan: what plays on Home at the start of each week (brief) and the first time Book opens that week (book) */
const PLAN={
 1:{brief:['a.w1','r.win','t.wwe','s.door'],book:['a.book1','a.goals','s.buzz','t.flow','t.card','s.live']},
 2:{brief:['a.w2'],book:['s.feuds','t.stam']},
 3:{brief:['a.w3'],book:['a.sign']},
 4:{brief:['a.w4','t.ppv'],book:['a.belt','s.live']}};
/* the regular coach tips each lesson already covers, marked seen so they don't come up again */
function markSeen(list){try{const st=tutStore(),seen=st.seen||{};list.forEach(id=>{if(typeof TUT_STEPS!=='undefined'&&TUT_STEPS.some(s=>s.id===id))seen[id]=TUT_REV});tutPut({seen})}catch(e){}}

function play(list,label,done){if(typeof TUT==='undefined'||TUT)return false;const steps=list.map(stepOf).filter(Boolean).filter(s=>!(s.opt&&s.sel&&!tutFind(s)));if(!steps.length){if(done)done(true);return false}
 markSeen(list);{const c=C();if(c){c.tips=c.tips||{};list.forEach(id=>c.tips[id]=1)}}TUT={steps,i:0,track:'camp',label,back:typeof tab!=='undefined'?tab:'home',seed:S.seed,last:'Got it',done:d=>{try{if(done)done(d)}finally{setTimeout(()=>{try{render()}catch(e){}},30)}}};
 document.addEventListener('keydown',tutKey);tutShow(1);return true}
window.campReplay=function(){const c=C();if(!c||!PLAN[S.week])return;const l=PLAN[S.week];play(l.brief.concat(tab==='book'?l.book:[]),`Training camp · week ${S.week}`)};

/* ---------------- one-time tips ---------------- */
const TIPS=[
 {id:'k.promise',on:()=>(S.promises||[]).some(pr=>pr.week>=S.week&&Wr(pr.a)&&Wr(pr.a).own==='p')||(S.trials||[]).some(t=>Wr(t.a)&&Wr(t.a).own==='p')},
 {id:'k.heat',on:()=>{const h=myHeat()[0];return !!h&&h.h>=lvl(0)}},
 {id:'t.stam',on:()=>tab==='book'&&ownList('p').some(w=>!w.inj&&sta(w)<stOK())},
 {id:'titles',steps:['s.tpic','t.titles'],on:()=>tab==='titles'}];

/* ---------------- who sees what, after every render ---------------- */
function quiet(){if(titleUp())return false;if(typeof LIVE!=='undefined'&&LIVE)return false;if(typeof TUT!=='undefined'&&TUT||typeof TUT_OFFER!=='undefined'&&TUT_OFFER)return false;if(typeof XR_INTRO!=='undefined'&&XR_INTRO)return false;
 if(typeof SRV!=='undefined'&&SRV)return false;const m=document.getElementById('modal');return !(m&&!m.classList.contains('hidden'))}
function campAuto(){const c=C();if(!c||S.phase!=='season'||!quiet())return;
 /* the report card for the show that just aired */
 const lw=Object.keys(c.log||{}).map(Number).find(w=>c.log[w]&&!c.log[w].seen);if(lw){c.log[lw].seen=1;save();return campReport(lw)}
 if(c.st!=='on')return;
 if(S.week>CAMP_N)return;
 const P=PLAN[S.week];
 if(c.br!==S.week&&(tab==='home'||tab==='book')){c.br=S.week;save();if(S.week===1)tutVisit('home');return play(P.brief,`Training camp · week ${S.week}`)}
 if(c.br===S.week&&c.bk!==S.week&&tab==='book'){c.bk=S.week;save();tutVisit('book');return play(P.book,`Training camp · week ${S.week}`)}
 if(c.br!==S.week)return;
 c.tips=c.tips||{};for(const t of TIPS){if(c.tips[t.id])continue;let on=false;try{on=t.on()}catch(e){}if(!on)continue;
  const list=t.steps||[t.id];const ok=list.map(stepOf).filter(Boolean).filter(s=>!s.sel||tutFind(s));if(!ok.length)continue;
  c.tips[t.id]=1;save();if(t.id==='titles')tutVisit('titles');return play(list,t.id==='titles'?'Training camp':'Training camp · tip')}}

/* ---------------- after each show: what got done ---------------- */
let SNAP=null;   /* the live checklist as you went live (the card as booked, before the show changes anything) */
function snapLive(){const wk=S.week;if(!CAMP_WK[wk])return;const o={};CAMP_WK[wk].tasks.forEach(id=>{const T=CAMP_T[id];if(T.live)try{o[id]=T.live()}catch(e){}});SNAP={wk,o}}
hookStep('goLive','camp: what was booked',{before(){try{if(ACT()&&S.week<=CAMP_N)snapLive()}catch(e){console.warn(e)}}});
hookStep('airPair','camp: the report',{before(ctx){try{if(!ACT()||S.week>CAMP_N)return;ctx.f0={p:S.fans.p,ai:S.fans.ai};if(!SNAP||SNAP.wk!==S.week)snapLive();ctx.snap=SNAP}catch(e){console.warn(e)}},
 after(ctx,out){try{const c=ACT();if(!c||!ctx.f0)return;const wk=S.week;const h=(S.history||[]).filter(x=>x.s===S.season&&x.w===wk).slice(-1)[0]||{};
  const r={rating:+h.p||0,gain:S.fans.p-ctx.f0.p,gainAi:S.fans.ai-ctx.f0.ai,ppv:!!PPVS[wk],mand:S.mand&&S.mand.p&&S.mand.p.done};
  const res={};CAMP_WK[wk].tasks.forEach(id=>{const T=CAMP_T[id];let s=null;try{s=T.post?T.post(r):(ctx.snap&&ctx.snap.o[id])||T.live()}catch(e){s={ok:null}}res[id]=s});
  c.log=c.log||{};c.log[wk]={res,r:Math.round(r.rating*100)/100,g:r.gain,ga:r.gainAi,seen:0};SNAP=null;
  if(wk>=CAMP_N){c.st='done';const n=campScore();const st=store();keep({done:1,best:Math.max(st.best||0,n.pct)})}}catch(e){console.warn('camp',e)}}});

function campScore(){const c=C();let hit=0,all=0;for(const w in (c&&c.log)||{}){const res=c.log[w].res||{};for(const id in res){const s=res[id];if(!s||s.ok===null)continue;all++;if(s.ok)hit++}}return {hit,all,pct:all?Math.round(hit/all*100):0}}
const verdict=p=>p>=90?'The Boss would have cried. He cried a lot, but still.':p>=70?'That\'s a real show. The network is very calm about it. I am very calm about it.':p>=45?'We got through it. Nobody walked out. Mostly.':'Okay. Okay okay okay. We learn. We regroup. I have a stress ball.';
function repRows(wk){const L=C().log[wk];return CAMP_WK[wk].tasks.map(id=>{const s=L.res[id];if(!s||s.ok===null)return '';const T=CAMP_T[id];
 return `<div class="cmp-rr ${s.ok?'ok':'no'}"><span class="cmp-i">${s.ok?'✅':'❌'}</span><span class="cmp-t"><b>${T.i} ${esc(T.t)}</b><small>${s.d||''}</small>${s.ok?'':`<em>${esc(T.why)}</em>`}</span></span></div>`}).join('')}
function campReport(wk){const c=C();const L=c&&c.log[wk];if(!L)return;const res=Object.values(L.res).filter(s=>s&&s.ok!==null);const hit=res.filter(s=>s.ok).length;const pct=res.length?hit/res.length*100:0;
 const last=wk>=CAMP_N;const nx=CAMP_WK[wk+1];
 openModal(`<div class="h mhd">Week ${wk} report card</div><div class="cmp-who"><img src="${staffPic(ASSIST.img)}" alt=""><div><b>${esc(ASSIST.n)}</b><span>${esc(verdict(pct))}</span></div></div>
 <div class="cmp-sum"><span><b>${hit}/${res.length}</b>checklist</span><span><b>${fr(Math.round(L.r*4)/4)}★</b>show</span><span><b>${sgn(L.g)}</b>fans</span><span><b>${sgn(L.ga)}</b>rival</span></div>
 ${repRows(wk)}<p class="muted tiny" style="margin-top:10px">Open <b>Why that rating?</b> under any segment in the results to see exactly what lifted or sank it.</p>
 ${last?`<button class="btn" onclick="closeModal();campGrad()">Your graduation report ▸</button>`:`<div class="muted" style="margin:8px 0">Next week: <b>${esc(nx?nx.n:'')}</b></div><button class="btn" onclick="closeModal()">On to week ${wk+1} ▸</button>`}`)}
window.campReport=campReport;
window.campGrad=function(){const c=C();if(!c)return;const sc=campScore();
 const wks=Object.keys(c.log||{}).map(Number).sort((a,b)=>a-b);
 const miss={};wks.forEach(w=>{const res=c.log[w].res;for(const id in res)if(res[id]&&res[id].ok===false)miss[id]=(miss[id]||0)+1});
 const top=Object.keys(miss).filter(id=>CAMP_T[id]).sort((a,b)=>miss[b]-miss[a]).slice(0,3);
 const war=tvc(()=>fanWar('p')-fanWar('ai'),S.fans.p-S.fans.ai);
 openModal(`<div class="h mhd">Graduation report</div><div class="cmp-who"><img src="${staffPic(ASSIST.img)}" alt=""><div><b>${esc(ASSIST.n)}</b><span>${esc(verdict(sc.pct))}</span></div></div>
 <div class="cmp-sum"><span><b>${sc.hit}/${sc.all}</b>checklist</span><span><b>${sc.pct}%</b>score</span><span><b>${war>=0?'+':'−'}${fansTxt(Math.abs(war))}</b>${war>=0?'ahead':'behind'}</span></div>
 ${wks.map(w=>{const L=c.log[w];const r=Object.values(L.res).filter(s=>s&&s.ok!==null);return `<div class="cmp-rr ok"><span class="cmp-i">${w===CAMP_N?'🏟️':'📺'}</span><span class="cmp-t"><b>Week ${w}: ${esc(CAMP_WK[w].n)}</b><small>${r.filter(s=>s.ok).length}/${r.length} · ${fr(Math.round(L.r*4)/4)}★ · ${sgn(L.g)} fans</small></span></div>`}).join('')}
 ${top.length?`<div class="h small" style="margin-top:12px">Take these into your career</div>${top.map(id=>`<div class="cmp-rr no"><span class="cmp-i">${CAMP_T[id].i}</span><span class="cmp-t"><b>${esc(CAMP_T[id].t)}</b><em>${esc(CAMP_T[id].why)}</em></span></div>`).join('')}`:'<p>You hit everything. Every single box. I need to sit down.</p>'}
 <button class="btn" onclick="closeModal();campOffer()">What happens now? ▸</button><button class="btn ghost" onclick="closeModal()">Keep playing this promotion</button>`)};

/* ---------------- the job offer and the career ---------------- */
window.campOffer=function(){storyScene({who:ASSIST,shout:'Psst!',go:'Draft day!',hd:['The morning after',ppvN(),'📋 Board meeting'],reply:'🤝 "Where do I sign?"',
 lines:[`You did it. ${ppvN()}'s in the books, and the network had no idea The Boss was… you know. Flat.`,
  `Okay, they know. Somebody posted the loading dock footage. But the board watched the last four weeks, and they want you. Permanently. General manager. Your name on the door.`,
  `One small thing. Every contract in this building was a handshake deal with The Boss, and those went into the ground with him. The whole roster's a free agent.`,
  `So tomorrow is draft day. Your draft. Your roster. And the rival's going to be in the room too. I've already ordered you a lanyard. A real one.`],
 then:()=>campCareer(true)})};
window.campCareer=function(sure){if(!sure&&!confirm('Start your career? A new game on Normal begins at the draft. This camp game stays under Single player on the main menu.'))return;
 const g=S.gm,r=S.rival,sh=S.show,br=S.brand;keep({done:1});
 newGame(g,r,'normal');if(sh)S.show=sh;if(br)S.brand=br;try{tutWeekMark(S.seed);tutPut({tips:true});tutPagesPut(S.seed,['road','arcs'])}catch(e){}
 news(`🎓 ${g} takes over as general manager after a month in the chair. Every handshake deal died with the old boss: today, the whole roster is up for grabs.`);
 save();closeModal();tab='home';render();try{loadRepoPhotos()}catch(e){}};

/* ---------------- starting it ---------------- */
/* the cold open: a dark arena, an awful crunch, then screaming from backstage — and then Corduroy finds you */
function coldOpen(){if(typeof openModal!=='function')return openScene();
 openModal(`<div class="sdw xr-w cmp-cold" onclick="campCold()">${typeof liveHd==='function'?liveHd('','Before the show','Section 112, row F',[],'🎟️ In the stands'):''}<div class="cmp-dark"><p class="cmp-cap" id="cmpCap">Thirty minutes to showtime. The arena is filling up.</p><p class="cmp-sfx" id="cmpSfx"></p></div></div>`);
 const X={kind:'cold',then:()=>openScene(),t:[]};XR_INTRO=X;
 const at=(ms,f)=>X.t.push(setTimeout(()=>{if(XR_INTRO===X)try{f()}catch(e){}},ms));
 const cap=(id,t,cl)=>{const e=document.getElementById(id);if(e){e.textContent=t;e.className=id==='cmpSfx'?'cmp-sfx on'+(cl?' '+cl:''):'cmp-cap'}};
 at(900,()=>{try{SFX.play('crunch')}catch(e){}cap('cmpSfx','*CRRRUNCH*','shake')});
 at(2600,()=>{try{SFX.play('horror')}catch(e){}cap('cmpSfx','*screaming, from somewhere backstage*','')});
 at(3400,()=>cap('cmpCap','Somebody is running up the aisle. Toward you.'));
 at(5600,()=>campCold())}
window.campCold=function(){const X=XR_INTRO;if(!X||X.kind!=='cold')return;X.t.forEach(clearTimeout);XR_INTRO=false;openScene()};
function openScene(){storyScene({who:ASSIST,shout:'You!',go:'Showtime!',hd:['Before the show','Section 112, row F','🎟️ In the stands'],
 lines:[`Excuse me. Excuse me! You, in the aisle seat! You look responsible. I need you. Right now. Please.`,
  `I'm Corduroy. Corduroy Blouse. Yes, really. I'm The Boss's executive assistant. He's our general manager. Was. There was a steamroller incident. No time.`,
  `The show goes live tonight, our first PPV is ${CAMP_N} weeks out, and the network pulls the plug if they find out nobody's in charge.`,
  `Take this clipboard please, I beg you. I beg you. You're going to be fine. There's no steamroller there anymore. It's fine. I'll walk you through everything he did, week by week. His headphones I think are intact, let's just pop them on and get you booking.`],
 choices:[{label:'What are you talking about?',end:'🎧 Put the headphones on',then:[`Get your ass backstage and book this show or I will tell them you were driving that steamroller.`]},
  {label:"Of course, let's rock!",end:'🎧 Put the headphones on',then:[`Thank you, thank you, thank you! Let's go!`]}],
 then:()=>{try{render()}catch(e){}}})}
window.campStart=function(){const g=(($('#gmName')||{}).value||'').trim()||'You';const rv=(($('#rvName')||{}).value||'').trim()||'The Rival Office';
 newGame(g,rv,'easy');soloShows();
 /* The Boss's roster: the draft picks itself for both sides */
 let guard=0;while(S.phase==='draft'&&guard++<400){const b=onClock();const ch=draftChoice(b);if(!ch){finishDraft();break}draftPick(ch.id,b)}
 if(S.phase==='draft')finishDraft();
 S.camp={st:'on',log:{},tips:{},br:0,bk:0};
 /* the month's mandate is the month's lesson: build a full-blown feud by the first PPV */
 try{const md=S.mand&&S.mand.p;if(md&&MANDS.feud45&&md.k!=='feud45'){md.k='feud45';const rw=mandReward('feud45');md.cash=rw.cash;md.fans=rw.fans;md.h45=mandH45('p')}}catch(e){console.warn(e)}
 try{tutWeekMark(S.seed);tutPut({tips:true});tutPagesPut(S.seed,['road','arcs'])}catch(e){}
 S.news=[];news(`🎓 ${g} has been pulled out of the stands to run the show after The Boss's unexpected steamroller incident. ${ppvN()} is ${CAMP_N} weeks away.`);
 save();try{closeModal()}catch(e){}tab='home';render();try{loadRepoPhotos()}catch(e){}
 setTimeout(coldOpen,60)};

/* ---------------- hooks ---------------- */
hookStep('render','camp: lessons, tips and report cards',{after(){setTimeout(()=>{try{campAuto()}catch(e){console.warn('camp',e)}},260)}});
/* closing the results (or any sheet) doesn't redraw: look again once it's gone */
if(typeof closeModal==='function')hookStep('closeModal','camp: after a sheet closes',{after(ctx,out){if(C())setTimeout(()=>{try{campAuto()}catch(e){console.warn('camp',e)}},320);return out}});
if(typeof homeView==='function')hookStep('homeView','camp.js',{around(h0,...args){const out=h0.apply(this,args);let k='';try{k=campCard('home')}catch(e){console.warn(e)}if(!k)return out;
 const i=out.indexOf('<!--home-mid-->');return i<0?k+out:out.slice(0,i)+k+out.slice(i)}});
if(typeof bookView==='function')hookStep('bookView','camp.js',{around(b0,...args){const out=b0.apply(this,args);let k='';try{if(S.phase==='season')k=campCard('book')}catch(e){console.warn(e)}if(!k)return out;
 for(const m of ['<div class="card attn','<div class="row sb" style="margin-top:14px">']){const i=out.indexOf(m);if(i>=0)return out.slice(0,i)+k+out.slice(i)}return k+out}});
if(typeof setupView==='function')hookStep('setupView','camp.js',{around(s0,...args){const out=s0.apply(this,args);const first=!tvc(()=>gamesList().length,0);
 const row=`<button class="card otool ${first?'cmp-new':''}" onclick="campStart()"><span class="oti">🎓</span><span class="ott"><b>Training camp${first?' · new here? start here':''}</b><span>Get pulled out of the stands to run a show for ${CAMP_N} weeks, up to its first PPV. Learn the game week by week, then draft your own roster.</span></span><span class="otc">›</span></button>`;
 return out.replace('<!--setup-rows-->',row+'<!--setup-rows-->')}});

(function(){const c=document.createElement('style');c.textContent=`
.cmp-dark{background:#000;min-height:260px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:18px;padding:24px;text-align:center;cursor:pointer}
.cmp-cap{color:var(--mut);font-size:15px;margin:0;animation:sdin .6s ease-out}.cmp-sfx{margin:0;font:800 italic 30px 'BC',sans-serif;letter-spacing:.06em;color:#fff;opacity:0;text-transform:uppercase}
.cmp-sfx.on{opacity:1;animation:sdin .3s ease-out}.cmp-sfx.on:not(.shake){font-size:17px;color:#e66;text-transform:none}.cmp-sfx.shake{animation:cmpShake .5s linear}
@keyframes cmpShake{0%,100%{transform:none}20%{transform:translate(-6px,3px)}40%{transform:translate(5px,-4px)}60%{transform:translate(-4px,2px)}80%{transform:translate(3px,-2px)}}
.card.cmp .cmp-k{font:800 italic 12px 'BC',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--gold2)}
.card.cmp .cmp-dots{display:flex;gap:5px}.card.cmp .cmp-dots i{width:22px;height:6px;background:var(--line)}.card.cmp .cmp-dots i.on{background:var(--gold)}.card.cmp .cmp-dots i.done{background:var(--good)}
.card.cmp .cmp-bar{height:3px;background:var(--line);margin-top:8px}.card.cmp .cmp-bar i{display:block;height:100%;background:var(--gold)}
.cmp-r{border-top:1px solid var(--line)}.cmp-r summary{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 0;cursor:pointer;list-style:none}.cmp-r summary::-webkit-details-marker{display:none}
.cmp-i{font-size:16px;text-align:center}.cmp-t{font-size:14px;line-height:1.25;min-width:0}.cmp-t b{color:var(--text,#fff)}.cmp-t small{display:block;color:var(--mut);font-size:12.5px}
.cmp-s{font:900 18px 'BC',sans-serif;color:var(--mut);min-width:20px;text-align:center}.cmp-r.ok .cmp-s{color:var(--good)}.cmp-r.ok .cmp-t b{color:var(--mut)}.cmp-r.later .cmp-s{font-size:15px}
.cmp-why{font-size:13px;line-height:1.4;color:var(--text);padding:0 0 10px 34px}.cmp-why .chbtn{margin-top:6px;display:block;min-height:32px;padding:4px 12px;border:0;background:var(--gold);color:#16120a;font:900 italic 14px 'BC',sans-serif;text-transform:uppercase;cursor:pointer}
.otool.cmp-new{box-shadow:inset 0 0 0 2px var(--gold)}
#modal .cmp-who{display:flex;gap:10px;align-items:center;margin:4px 0 10px}#modal .cmp-who img{width:52px;height:52px;object-fit:cover;object-position:50% 10%;border:1px solid var(--gold);background:var(--st2,#222)}#modal .cmp-who b{display:block}#modal .cmp-who span{color:var(--mut);font-size:14px}
#modal .cmp-sum{display:flex;gap:6px;margin:6px 0 10px}#modal .cmp-sum span{flex:1;background:var(--line);padding:6px 4px;text-align:center;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--mut)}#modal .cmp-sum b{display:block;font:900 20px 'BC',sans-serif;color:var(--text);letter-spacing:0}
#modal .cmp-rr{display:grid;grid-template-columns:24px minmax(0,1fr);gap:10px;padding:8px 0;border-top:1px solid var(--line)}#modal .cmp-rr .cmp-t em{display:block;font-style:normal;font-size:12.5px;color:var(--text);margin-top:3px;opacity:.85}`;document.head.appendChild(c)})();
})();
