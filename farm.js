/* Tony Khan Simulator — ROH & the farm system (v150).
   Each GM gets a Ring of Honor developmental roster (S.farm[brand]) that lives outside the AEW roster: ROH wrestlers
   don't take roster spots, can't be booked on Dynamite/Collision, and are paid half salary. They work ROH TV every week
   and grow; one can be featured (faster growth and popularity), and any can be sent on a
   10-week excursion to NJPW, CMLL or RevPro. Call them up whenever they're ready; send rookies or low-card names down.
   Scouting covers three territories: the Indies (the existing prospect board), ROH (real ROH-level names plus polished
   regulars) and Overseas (raw but skilled talent from Japan, Mexico and the UK).
   Farm wrestlers sit in S.farm, not S.w, so nothing else in the game sees them until they're called up.
   Loaded after the main script; hooks in by wrapping globals like tutorial.js does. */
'use strict';
(function(){
const FARM_MAX=8,EXC_WK=10,ROH_POP_CAP=50;
/* v815: ROH pay has no $4K floor (half the wrestler's raw value, $1K minimum), and signing to ROH costs ROH_SIGN_X of the
   fee plus a month of ROH pay, so a prospect costs about half as much on ROH as on AEW. */
const ROH_SIGN_X=.75;
/* real ROH-level talent on today's AEW/ROH roster who aren't in the main game: name|g|style|align|ring|mic|pop|pot (pot ignored since v358) */
const ROH_REAL=`Dalton Castle|M|sh|f|72|78|42|74
QT Marshall|M|sh|h|66|76|40|68
Adam Priest|M|br|h|68|58|30|78
Big Boom! A.J.|M|pw|f|52|60|38|60
Jacked Jameson|M|sh|h|62|60|28|72
JD Drake|M|br|h|72|60|32|74
Myles Hawkins|M|fl|f|66|50|26|80
Isiah Kassidy|M|fl|h|72|62|40|78
Marq Quen|M|fl|h|74|50|40|80
Lacey Lane|F|te|f|68|56|34|78
VertVixen|F|br|f|64|55|30|78
Viva Van|F|sh|h|60|62|28|76
Christyan XO|F|br|h|58|55|24|76
Trish Adora|F|br|f|66|60|32|78
Isla Dawn|F|sh|h|70|66|38|80`;
/* v154: known names from outside AEW/ROH/WWE — men from the 2026 PWI 500 (rank in the last field), women from the
   independent and joshi scenes (the 2026 Women's 250 isn't out yet). name|g|style|align|ring|mic|pop|pot(ignored)|board|from|org|pwi */
const KNOWN_RAW=`Leon Slater|M|fl|f|84|62|50|94|indie||TNA|29
Nic Nemeth|M|te|f|84|82|62|86|indie||TNA|40
Frankie Kazarian|M|te|h|80|80|50|82|indie||TNA|44
Mance Warner|M|br|f|74|80|46|80|indie||Indies|52
Mustafa Ali|M|fl|f|84|84|58|86|indie||Indies|55
EFFY|M|br|f|74|80|44|80|indie||GCW|72
Bear Bronson|M|pw|f|74|66|40|80|indie||Indies|87
Moose|M|pw|h|82|72|56|84|indie||TNA|94
Krule|M|pw|h|74|50|36|84|indie||GCW|96
1 Called Manders|M|br|f|76|70|40|84|indie||GCW|105
Matt Riddle|M|te|f|84|74|60|86|indie||MLW|106
Joey Janela|M|br|f|74|80|50|78|indie||GCW|109
Joshua Bishop|M|pw|f|72|58|34|84|indie||Indies|122
Kerry Morton|M|sh|h|72|70|38|84|indie||Indies|169
Trevor Lee|M|fl|h|80|62|40|84|indie||TNA|205
Eddie Edwards|M|te|f|80|66|48|82|indie||TNA|222
Gringo Loco|M|fl|f|76|50|30|80|indie||Indies|248
Alex Kane|M|pw|h|74|72|38|82|indie||MLW|287
Rich Swann|M|fl|f|76|66|44|78|indie||Indies|333
Daga|M|br|h|76|50|34|78|indie||Indies|400
Masha Slamovich|F|br|h|82|62|46|88|indie||TNA|
Steph De Lander|F|br|h|72|72|36|82|indie||Indies|
Jody Threat|F|br|f|72|62|34|82|indie||Indies|
Man Like DeReiss|M|fl|f|80|66|40|90|intl|uk|UK|60
Michael Oku|M|fl|f|82|62|40|92|intl|uk|RevPro|56
Luke Jacobs|M|pw|h|78|58|34|88|intl|uk|RevPro|117
Robbie X|M|fl|f|78|56|32|86|intl|uk|UK|210
Ricky Knight Jr.|M|br|h|74|66|32|84|intl|uk|UK|273
Kidd Bandit|F|fl|f|72|60|28|84|intl|uk|UK|
Session Moth Martina|F|sh|f|66|78|34|76|intl|uk|UK|
Yota Tsuji|M|pw|f|90|74|66|95|intl|jp|NJPW|7
Zack Sabre Jr.|M|te|h|92|74|68|94|intl|jp|NJPW|26
Yoshiki Inamura|M|pw|f|84|62|48|92|intl|jp|NOAH|31
KENTA|M|br|h|80|72|56|80|intl|jp|Japan|67
El Desperado|M|te|h|86|70|50|88|intl|jp|NJPW|73
Shota Umino|M|br|f|82|72|52|92|intl|jp|NJPW|89
Oleg Boltin|M|pw|f|80|50|40|90|intl|jp|NJPW|91
Yuya Uemura|M|te|f|80|60|42|90|intl|jp|Japan|97
Shingo Takagi|M|br|h|88|74|56|88|intl|jp|NJPW|103
Kenoh|M|br|h|84|72|46|86|intl|jp|Japan|156
Kaito Kiyomiya|M|te|f|86|66|50|90|intl|jp|NOAH|166
Saya Kamitani|F|fl|h|86|64|50|94|intl|jp|Japan|
Sareee|F|br|f|84|58|40|90|intl|jp|Japan|
Momo Watanabe|F|pw|h|80|60|40|86|intl|jp|Japan|
Starlight Kid|F|fl|h|80|62|40|90|intl|jp|Stardom|
AZM|F|fl|f|80|56|38|90|intl|jp|Stardom|
Miyu Yamashita|F|br|f|82|60|40|86|intl|jp|Japan|
Templario|M|pw|h|84|52|40|88|intl|mx|CMLL|68
Laredo Kid|M|fl|f|84|52|42|86|intl|mx|Mexico|77
Averno|M|te|h|78|62|40|78|intl|mx|CMLL|112
Atlantis Jr.|M|fl|f|84|56|46|90|intl|mx|CMLL|134
Titán|M|fl|f|84|50|42|88|intl|mx|CMLL|137
Volador Jr.|M|fl|h|84|56|48|86|intl|mx|CMLL|149
Galeno del Mal|M|br|h|76|50|34|80|intl|mx|CMLL|219
Bárbaro Cavernario|M|br|h|80|52|40|86|intl|mx|CMLL|290
Lady Flammer|F|fl|h|76|52|30|86|intl|mx|CMLL|
Zeuxis|F|br|h|74|56|30|80|intl|mx|CMLL|
Dalys|F|pw|h|72|52|30|80|intl|mx|CMLL|`;
/* v221: prospect pricing. Known names cost about what a free agent at their level would (fee + 4 weeks' pay = 6 weeks'
   pay) plus a small premium for upside; generic rookies pay their tier's development fee (ROH tryouts a little less,
   overseas talent a little more). Boards rolled under the old, much higher prices are repriced once. */
const TIER_PREM={prospect:5,bluechip:15,gen:30},ROH_X=.8,INTL_X=1.1;
function realFee(w){return mkt(w)*2+(TIER_PREM[w.tier]||5)}
function baseFee(w){const T=(TIERS[w.tier]||TIERS.prospect).cost;return w.real?realFee(w):w.reg==='roh'?Math.round(T*ROH_X):w.reg==='intl'?Math.round(T*INTL_X):T}
function reprice(){if(!S||S.px221)return;S.px221=1;const s=S.scout||{};
 [].concat(s.l||[],s.roh||[],s.intl||[],(S.tapes||[]).map(t=>t.w)).forEach(w=>{if(w&&w.fee)w.fee=baseFee(w)});
 (S.follow||[]).forEach(f=>{const w=f.w;if(w&&w.fee)w.fee=Math.round(baseFee(w)*Math.pow(1.08,f.up||0))})}
function knownList(){return KNOWN_RAW.trim().split('\n').map(l=>{const f=l.split('|');const w=mkW(f.slice(0,8).join('|'));w.reg=f[8];if(f[9])w.from=f[9];w.org=f[10];if(f[11])w.pwi=+f[11];return w})}
function onBoards(){const s=S.scout||{};return new Set([].concat(s.l||[],s.roh||[],s.intl||[]).map(w=>w.id))}
function known(reg,n,ex){const used=onBoards();(ex||[]).forEach(id=>used.add(id));const l=shuffle(knownList().filter(w=>w.reg===reg&&!taken(w.id)&&!used.has(w.id))).slice(0,n);
 l.forEach(w=>{w.real=1;w.tier=w.ring>=82?'gen':w.ring>=77?'bluechip':'prospect';w.fee=realFee(w);w.con=0;w.mor=80;w.tr=autoTraits(w)});return l}
window.KNOWN_RAW=KNOWN_RAW;window.knownList=knownList;
/* fictional international names */
const INTL={
 jp:{n:'Japan',f:'🇯🇵',st:['te','fl','br'],M:['Kaito Morishima','Ren Kanda','Hiroto Ishizaki','Sora Ogawara','Daichi Hayase','Yuto Nakazono','Takumi Arakawa'],F:['Aoi Kitamura','Hina Sakuraba','Mei Tachibana','Yui Hoshino','Rin Asakura','Saki Mizuno']},
 mx:{n:'Mexico',f:'🇲🇽',st:['fl','fl','te'],M:['Rayo Dorado','Tormenta Azul','Cuervo Rojo','Relámpago Jr.','Halcón Plateado','Zafiro Negro','Titán del Norte'],F:['La Gata Plateada','Estrella Fugaz','Reina Solar','Luna Escarlata','Dama de Jade']},
 uk:{n:'UK',f:'🇬🇧',st:['te','br','te'],M:['Finn Ashby','Jack Holloway','Rhys Pemberton','Ollie Marsden','Kit Brennan','Harvey Lockwood'],F:['Poppy Calloway','Imogen Thorne','Freya Lockhart','Evie Ramsay','Nell Garrity']}};
const EXC={jp:{n:'NJPW',f:'🇯🇵',d:'Strong-style dojo: the biggest in-ring jump and a tougher body.',ring:2.2,mic:1,pop:3,dur:4},
 mx:{n:'CMLL',f:'🇲🇽',d:'Arena México crowds: solid in-ring growth and they come back a bigger draw.',ring:1.8,mic:1,pop:7,dur:0},
 uk:{n:'RevPro',f:'🇬🇧',d:'British technical scene: good in-ring growth and real mic reps.',ring:1.6,mic:2.5,pop:4,dur:0}};
const REG={indie:{n:'Indies',i:'🌱',d:'Raw prospects and wild gimmick acts from the US independents. Cheapest, rawest, longest build.'},
 roh:{n:'ROH',i:'🏟️',d:'Ring of Honor regulars and real ROH-level talent. Polished and ready sooner.'},
 intl:{n:'Overseas',i:'🌏',d:'Skilled imports from Japan, Mexico and the UK. Great in the ring, still learning English promos.'}};
window.FARM_MAX=FARM_MAX;
let SREG='indie',FSEL=null;

/* ---------------- state ---------------- */
function F(b){S.farm=S.farm||{};return S.farm[b]=S.farm[b]||{r:{},feat:null}}
const farmL=b=>Object.values(F(b).r);
const fsal=w=>Math.max(1,Math.round((1+w.pop*w.pop/375+Math.max(0,w.ring-50)*.1)*wageF(w.own||'p')*.5));
const taken=id=>!!S.w[id]||Object.values(S.farm||{}).some(f=>f&&f.r&&f.r[id]);
window.farmList=farmL;
function toFarm(w,b){w.own=null;delete w.sal;w.fsal=fsal(w);w.mor=Math.max(w.mor||0,80);w.fat=0;if(!w.con||w.con<20)w.con=40;F(b).r[w.id]=w}

/* ---------------- scouting boards ---------------- */
function polish(w,ring,mic){w.ring=clamp(w.ring+ring,20,99);w.mic=clamp(w.mic+mic,5,99);return w}
function rohReal(ex){if(S&&S.as&&typeof asProspect==='function')return asProspect(ex);/* All Stars: today's stars who missed the cut */const used=new Set(ex);const l=(ROH_REAL.trim()+(typeof ROH_RAW==='string'?'\n'+ROH_RAW.trim():'')).split('\n').map(x=>mkW(x.trim())).filter(w=>!taken(w.id)&&!used.has(w.id));
 const w=l.length?pick(l):null;if(!w)return null;w.reg='roh';w.real=1;w.tier=w.ring>=66?'bluechip':'prospect';w.fee=realFee(w);w.con=0;w.mor=80;w.tr=autoTraits(w);return w}
function rohGen(){const g=Math.random()<.5?'M':'F';const tier=Math.random()<.3?'bluechip':'prospect';const nm=()=>pick(g==='M'?FIRST_M:FIRST_F)+' '+pick(LAST);let n=nm();for(let i=0;i<8&&Object.values(S.w).some(w=>w.name===n);i++)n=nm();
 const w=polish(makeRookie(n,g,pick(['te','te','br','fl','pw']),pick(['f','h']),tier),RI(14,22),RI(8,16));w.tier=tier;w.reg='roh';w.fee=Math.round(TIERS[tier].cost*ROH_X);w.pop=RI(14,24);w.pop0=w.pop;w.tr=autoTraits(w);return w}
function intlGen(){const k=pick(['jp','mx','uk']),R=INTL[k];const g=Math.random()<.6?'M':'F';const r=Math.random();const tier=r<.15?'gen':r<.6?'bluechip':'prospect';
 const ex=new Set(Object.values(S.w).map(w=>w.name).concat(...Object.values(S.farm||{}).map(f=>Object.values(f.r||{}).map(w=>w.name))));const opts=R[g].filter(n=>!ex.has(n));if(!opts.length)return null;
 const w=polish(makeRookie(pick(opts),g,pick(R.st),pick(['f','h']),tier),RI(16,26),-RI(4,10));w.mic=Math.max(18,w.mic);w.tier=tier;w.reg='intl';w.from=k;w.fee=Math.round(TIERS[tier].cost*INTL_X);w.tr=autoTraits(w);return w}
function boards(){reprice();const s=S.scout;if(!s)return;
 if(!s.roh){const l=[];for(let i=0;i<3;i++){const w=rohReal(l.map(x=>x.id));if(w)l.push(w)}while(l.length<5)l.push(rohGen());s.roh=shuffle(l)}
 if(!s.intl){const l=known('intl',2);for(let i=0;i<8&&l.length<4;i++){const w=intlGen();if(w&&!l.some(x=>x.name===w.name))l.push(w)}s.intl=shuffle(l)}
 /* v154: one or two known indie names on every Indies board, in place of generic prospects first */
 if(!s.kn&&s.l){s.kn=1;const k=known('indie',Math.random()<.5?1:2);k.forEach(w=>{let i=s.l.findIndex(x=>!x.gim&&!x.real);if(i<0)i=s.l.length-1;if(i>=0)s.l[i]=w;else s.l.push(w)})}}
if(typeof scoutTick==='function'){hookStep('scoutTick','farm.js',{around(s0,...args){const before=S&&S.scout;const out=s0.apply(this,args);try{if(S.scout&&S.scout!==before)boards()}catch(e){console.warn('farm boards',e)}return out}})}
function board(reg){boards();const s=S.scout;return !s?[]:reg==='indie'?s.l:s[reg]||[]}
const signCostF=(w,dest)=>dest==='aew'?w.fee+mkt(w)*4:Math.round(w.fee*ROH_SIGN_X)+fsal(w)*4;

window.farmSign=function(reg,i,dest){if(mpLocked())return;const l=board(reg),w=l[i];if(!w)return;
 if(reg==='indie'&&dest==='aew'&&!w.real)return signProspect(i);
 const c=signCostF(w,dest);if(S.money.p<c)return toast('Not enough money.');if(S.money.p<0)return toast("You can't sign anyone while you're in the red.");
 if(dest==='aew'&&ownList('p').length>=30)return toast('Your roster is full (30).');
 if(dest==='roh'&&farmL('p').length>=FARM_MAX)return toast(`Your ROH roster is full (${FARM_MAX}).`);
 if(w.real&&taken(w.id))return toast(`${w.name} just signed elsewhere.`);
 S.money.p-=c;l.splice(i,1);if(!w.real)w.id='rk'+nextId();w.fee=0;w.con=w.real?40:52;w.mor=85;
 const where=REG[reg].i;
 if(dest==='roh'){toFarm(w,'p');news(`${where} ${S.gm} signed ${w.name} to an ROH developmental deal.`);toast(`${w.name} joins your ROH roster.`)}
 else{w.own='p';w.sal=mkt(w);w.deb=AW();S.w[w.id]=w;reunite(w.id);news(`${where} ${S.gm} signed ${w.name} straight to the AEW roster.`);toast(`${w.name} signed! Put them on TV soon for a debut pop.`)}
 save();render()};

/* ---------------- moving between AEW and ROH ---------------- */
window.callUp=function(id){if(mpLocked())return;const f=F('p'),w=f.r[id];if(!w)return;if(S.phase!=='season'&&S.phase!=='over')return toast('Call-ups happen once the season is under way.');
 if(w.exc)return toast(`${w.name} is still on excursion.`);if(ownList('p').length>=30)return toast('Your AEW roster is full (30).');
 delete f.r[id];if(f.feat===id)f.feat=null;const back=w.back;delete w.back;delete w.fsal;delete w.aewCon;
 w.own='p';w.sal=mkt(w);w.deb=AW();w.mor=clamp(w.mor+10,0,100);w.pop=clamp(w.pop+(back?back:3),1,100);S.w[id]=w;
 reunite(id);news(back?`✈️ ${w.name} is back from excursion and called up to AEW — fans can't wait to see what's changed.`:`📣 ${w.name} has been called up from ROH to AEW.`);
 save();render();toast(`${w.name} called up! Book them in the next few weeks for a debut pop.`)};
function reunite(id){try{const me=S.w[id];if(!me||typeof TEAMS==='undefined')return;TEAMS.forEach(([n,type,m])=>{if(!m.includes(id))return;const mates=m.filter(x=>S.w[x]&&S.w[x].own===me.own);if(mates.length<2)return;
  let t=S.teams.find(x=>x.n===n);if(t){if(!t.m.includes(id))t.m.push(id)}else{S.teams.push({id:'t'+(S.nid++),n,type,m:mates});news(`🤝 ${n} are back together on ${nameOf(me.own)}.`)}})}catch(e){console.warn('reunite',e)}}
window.farmReunite=reunite;
const downOk=w=>w&&w.own==='p'&&!isChamp(w.id)&&(w.rookie||w.pop<=45);
window.downOk=downOk;
window.sendDown=function(id){if(mpLocked())return;const w=S.w[id];if(!downOk(w))return toast('Only rookies and wrestlers at 45 popularity or lower can be sent to ROH.');
 if(farmL('p').length>=FARM_MAX)return toast(`Your ROH roster is full (${FARM_MAX}).`);
 if(!confirm(`Send ${w.name} to ROH? They leave the AEW roster (and any team, feud or booked match) to develop on ROH TV at half salary.`))return;
 const keepW=JSON.parse(JSON.stringify(w));
 if(S.card)['p','ai'].forEach(b=>(S.card[b]||[]).forEach(sl=>{const d=sl.d;if(d&&((d.sides&&d.sides.flat().includes(id))||d.a===id||d.b===id||d.c===id))sl.d=null}));
 const aew={c:relRate(keepW),end:AW()+Math.max(0,keepW.con||0)};purgeW(id);toFarm(keepW,'p');if(F('p').r[id])F('p').r[id].aewCon=aew;/* v824: cutting them from ROH still pays out the AEW deal they came down on */news(`🏟️ ${keepW.name} was sent down to ROH to develop.`);save();closeModal();render();toast(`${keepW.name} is on your ROH roster.`)};
window.farmFeature=function(id){const f=F('p');f.feat=f.feat===id?null:id;save();render()};
window.farmRelease=function(id){const f=F('p'),w=f.r[id];if(!w)return;const c=w.aewCon?Math.round(w.aewCon.c*Math.max(0,w.aewCon.end-AW())):0;if((S.money.p||0)<c)return toast(`Not enough in the bank: releasing ${w.name} pays out ${money(c)} of the deal they came down on.`);if(!confirm(`Release ${w.name} from ROH?${c?` You pay out ${money(c)} of the deal they came down on.`:''}`))return;S.money.p-=c;delete f.r[id];if(f.feat===id)f.feat=null;news(`📝 ${S.gm} released ${w.name} from ROH.`);save();render()};
window.farmExc=function(id,k){const f=F('p'),w=f.r[id];if(!w||!EXC[k])return;if(w.exc)return;if(w.done)return toast(`${w.name} has already been on excursion.`);
 w.exc={k,until:AW()+EXC_WK};if(f.feat===id)f.feat=null;news(`✈️ ${w.name} is off on a ${EXC_WK}-week excursion to ${EXC[k].n}.`);save();closeModal();render()};
window.farmExcPick=function(id){const w=F('p').r[id];if(!w)return;
 openModal(`<div class="h mhd">Excursion</div><p class="muted" style="margin-top:0">${esc(w.name)} leaves for ${EXC_WK} weeks and comes back better, with a fresh look. Once per career.</p>
 ${Object.entries(EXC).map(([k,x])=>`<div class="card"><b>${x.f} ${x.n}</b><div class="muted" style="margin:4px 0 8px">${x.d}</div><button class="btn" onclick="farmExc('${id}','${k}')">Send to ${x.n}</button></div>`).join('')}
 <button class="btn ghost" onclick="closeModal()">Not yet</button>`)};

/* ---------------- the week on ROH TV ---------------- */
function farmWeek(notes){if(!S.farm)return;const a=AW();
 for(const b in S.farm){const f=S.farm[b];if(!f||!f.r)continue;const mine=b==='p'||ON();const ws=Object.values(f.r);if(!ws.length)continue;
  if(S.money[b]!=null)S.money[b]-=ws.reduce((x,w)=>x+(w.fsal||fsal(w)),0);
  ws.forEach(w=>{w.con=(w.con||0)-1;
   if(w.exc){const X=EXC[w.exc.k]||EXC.jp;addR(w,Math.max(.4,room(w.ring)*.04*X.ring));addM(w,Math.max(.2,room(w.mic)*.03*X.mic));
    if(a>=w.exc.until){w.ring=Math.min(99,w.ring+2);w.mic=Math.min(99,w.mic+1);if(X.dur)w.dur=Math.min(95,(w.dur||60)+X.dur);w.back=X.pop;w.done=1;delete w.exc;w.mor=clamp(w.mor+10,0,100);
     if(mine){const n=`✈️ ${w.name} is back from ${X.n} — and looks like a different wrestler. Call them up while the buzz is fresh.`;news(n);notes.push(n)}}}
   else if(w.inj>0){w.inj--}
   else{const ft=f.feat===w.id;/* v155: most growth now comes from working the ROH show (rohleague.js); this is the coaching on top */addR(w,Math.max(.2*Math.min(1,room(w.ring)/8),room(w.ring)*(ft?.045:.035)));addM(w,Math.max(.15*Math.min(1,room(w.mic)/8),room(w.mic)*(ft?.04:.025)));
    if(ft&&w.pop<ROH_POP_CAP)w.pop=Math.min(ROH_POP_CAP,w.pop+.3);
    if(Math.random()<.015){w.inj=RI(1,3);if(mine){const n=`🩹 ${w.name} got banged up on ROH TV — out ${w.inj} week${w.inj>1?'s':''}.`;notes.push(n)}}}
   if(w.con<=0&&!w.exc){delete f.r[w.id];if(f.feat===w.id)f.feat=null;if(mine){const n=`📝 ${w.name}'s ROH deal ran out and they left.`;news(n);notes.push(n)}}
   else if(w.con===4&&mine)notes.push(`✍️ ${w.name}'s ROH deal ends in 4 weeks — call them up or extend it from the ROH screen.`)})}}
window.farmExtend=function(id){const w=F('p').r[id];if(!w)return;const c=fsal(w)*4;if(S.money.p<c)return toast('Not enough money.');S.money.p-=c;w.con=(w.con||0)+26;w.fsal=fsal(w);save();render();toast(`${w.name} extended 26 weeks.`)};
hookStep('endWeek','farm: weekly',{after(ctx,r,notes){try{farmWeek(notes||[])}catch(e){console.warn('farm',e)}}});

/* ---------------- views ---------------- */
function regionChips(){return `<div class="chips">${Object.entries(REG).map(([k,r])=>`<button class="chip ${SREG===k?'on':''}" onclick="SREG_SET('${k}')">${r.i} ${r.n} · ${board(k).length}</button>`).join('')}</div>`}
window.SREG_SET=k=>{SREG=k;render();setTimeout(()=>{const e=document.getElementById('faPros');if(e)e.scrollIntoView({block:'start'})},0)};
function prospectCard(w,i){const T=TIERS[w.tier]||TIERS.prospect;const cA=signCostF(w,'aew'),cR=signCostF(w,'roh');const full=farmL('p').length>=FARM_MAX;
 const from=w.org?`${w.from&&INTL[w.from]?INTL[w.from].f+' ':''}${esc(w.org)} · `:w.reg==='intl'&&INTL[w.from]?`${INTL[w.from].f} ${INTL[w.from].n} · `:w.real?'🏟️ ROH roster · ':'';
 return `<div class="card scout${w.gim?' gimc':''}"><div class="row sb"><span class="frow">${face(w)}<span><b>${alSpan(w)}</b><br><span class="muted tiny">${from}${w.g==='M'?"Men's":"Women's"} · ${fgWord(w)} · ${w.al==='f'?'Face':'Heel'}</span></span></span><span class="tg ${w.tier==='gen'?'good':w.tier==='bluechip'?'warnt':''}">${w.pwi?`PWI 500 #${w.pwi}`:w.real?'Known name':T.n}</span></div>
  <div class="pln"><span><b>${growWord(w.ring)}</b></span><span>RNG ${Math.round(w.ring)} · MIC ${Math.round(w.mic)} · POP ${Math.round(w.pop)}</span></div>
  ${(w.tr||[]).length?`<div class="tags" style="margin-top:4px">${w.tr.map(t=>TRAITS[t]?`<span class="tg">${TRAITS[t].i} ${esc(TRAITS[t].n)}</span>`:'').join('')}</div>`:''}
  <div class="row" style="gap:8px;margin-top:8px;align-items:center"><button class="mini on" ${S.money.p<cA?'disabled':''} onclick="farmSign('${SREG}',${i},'aew')">AEW · ${money(cA)}</button><button class="mini" ${S.money.p<cR||full?'disabled':''} onclick="farmSign('${SREG}',${i},'roh')">ROH · ${money(cR)}${full?' (full)':''}</button><span class="muted tiny" style="margin-left:auto;text-align:right">Fee + 4 wks' pay<br>ROH pay ${moSal(fsal(w))}</span></div></div>`}
function scoutHub(){scoutFresh();const s=S.scout;if(!s)return '';boards();const n=scoutLeft();const l=board(SREG);
 return `<div class="card mt" id="faPros" style="scroll-margin-top:70px"><div class="row sb"><div class="h small" style="margin:0">🔎 Scouting</div><span class="muted tiny">New boards in ${n} wk${n>1?'s':''}</span></div>
  <div class="muted tiny" style="margin:4px 0 8px">ROH roster ${farmL('p').length}/${FARM_MAX} · <details class="ohow" style="display:inline"><summary>AEW or ROH?</summary><span class="muted tiny">${REG[SREG].d} <b>AEW</b>: bookable now. <b>ROH</b>: cheaper to sign and pay, develops, call up any time.</span></details></div>${regionChips()}</div>
  ${l.length?l.map(prospectCard).join(''):'<p class="muted center">You signed everyone on this board. New names arrive soon.</p>'}<button class="btn sec" onclick="openCreate()">✏️ Design your own prospect</button>`}
if(typeof faProspects==='function'){faProspects=function(){try{return scoutHub()}catch(e){console.warn(e);return ''}}}

function farmCard(w){const f=F('p');const ft=f.feat===w.id;const X=w.exc&&EXC[w.exc.k];const ready=(w.buzz||0)>=9;
 const st=X?`<span class="tg">✈️ ${X.n} · back in ${Math.max(0,w.exc.until-AW())} wk</span>`:w.inj?`<span class="tg bad">🩹 Out ${w.inj} wk</span>`:w.back?'<span class="tg good">✈️ Back from excursion</span>':ready?'<span class="tg good">🔥 Ready for AEW</span>':'';
 return `<div class="card${ft?' good':''}"><div class="row sb"><span class="frow">${face(w)}<span><b>${esc(w.name)}</b>${ft?' <span class="tg warnt">⭐ Featured</span>':''}<br><span class="muted tiny">${w.g==='M'?"Men's":"Women's"} · ${fgWord(w)} · ${w.al==='f'?'Face':'Heel'} · ${moSal(w.fsal||fsal(w))} · ${w.con} wk left</span></span></span>${st}</div>
  <div class="grid2" style="margin-top:8px"><div><span class="muted tiny">In-ring</span><br><b>${Math.round(w.ring)}</b> <span class="muted tiny">· ${growWord(w.ring)}</span></div><div><span class="muted tiny">Mic · Popularity</span><br><b>${Math.round(w.mic)}</b> · <b>${Math.round(w.pop)}</b></div></div>
  <div class="tiny" style="margin-top:6px">📣 Call up today: <b>${moSal(mkt(w))}</b> on AEW for the ${w.con} weeks left on their deal, however big they get.</div>
  <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap">${X?'':`<button class="mini" onclick="callUp('${w.id}')">📣 Call up</button>`}${X||w.inj?'':`<button class="mini" onclick="farmFeature('${w.id}')">${ft?'Unfeature':'⭐ Feature'}</button>`}${X||w.done?'':`<button class="mini" onclick="farmExcPick('${w.id}')">✈️ Excursion</button>`}${w.con<=8?`<button class="mini" onclick="farmExtend('${w.id}')">✍️ Extend ${money(fsal(w)*4)}</button>`:''}<button class="mini" onclick="farmRelease('${w.id}')">Release</button></div></div>`}
function farmView(){const l=farmL('p').sort((a,b)=>b.ring-a.ring);const pay=l.reduce((x,w)=>x+(w.fsal||fsal(w)),0);
 const cand=ownList('p').filter(downOk);
 return `${pageHead('Ring of Honor','ROH',`<b>${money(pay*MO)}</b><small>ROH payroll / mo</small>`,{sub:`${l.length}/${FARM_MAX} wrestlers · develop on ROH TV every week`})}${chips('rf',[['mine','Mine'],['rival','Rival'],['fa','Free agents'],['roh','🏟️ ROH'],['all','All']],rf)}
 <div class="card mt"><div class="muted">Room for ${FARM_MAX}, growing weekly on ROH TV without using AEW spots. <b>⭐ Feature</b> to grow faster (popularity up to ${ROH_POP_CAP}) · <b>✈️ Excursion</b> for a bigger jump.</div>
 <button class="btn sec" style="margin-top:10px" onclick="rf='fa';SREG_SET('roh')">🔎 Scout new talent</button></div>
 ${l.length?l.map(farmCard).join(''):'<p class="muted center">Nobody on ROH yet. Sign prospects to ROH from Scouting, or send a rookie down.</p>'}
 ${cand.length?`<div class="card"><div class="h small">Send down</div><div class="muted" style="margin-bottom:8px">Rookies and anyone at 45 popularity or lower can go to ROH to develop. Champions can't.</div>${cand.slice(0,12).map(w=>`<div class="prow">${face(w)}<div class="wl"><div class="wn">${esc(w.name)}</div><div class="muted tiny">Popularity ${Math.round(w.pop)} · Ring ${Math.round(w.ring)}${w.rookie?' · ROOKIE':''}</div></div><button class="mini" onclick="sendDown('${w.id}')">🏟️ Send down</button></div>`).join('')}</div>`:''}`}
window.farmView=farmView;window.farmCard=farmCard;
window.FARM={reprice,F,farmL,fsal,toFarm,taken,rohGen,intlGen,known,signCostF,INTL,FARM_MAX,ROH_POP_CAP};
if(typeof rosterView==='function'){hookStep('rosterView','farm.js',{around(r0,...args){if(rf==='roh')return window.farmView();return r0.apply(this,args)}})}
})();
