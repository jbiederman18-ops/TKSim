/* ===================== TRAITS & FAN-GROUP MATCHUPS (v425)
   Traits replace wrestling styles as the layer that decides who clicks and which stipulations suit whom.
   - Matchups: each wrestler's fan group against the opponent's (GRP_M). Some pairings are made for each other
     (Bloodhounds vs Chaos fiends, Technical vs Flippy); some clash (Casuals vs Bloodhounds, Technical vs Chaos).
   - Every group trait counts as half of its group for matchups: a wrestler gets halfway from the real pairing to the
     pairing that trait's group would have ("bridges"). A Casual Ring General meshes better with a Technical than a plain
     Casual, never as well as a real Technical.
   - Stipulations: the wrestler's group sets the base fit (from the old style table), and traits add their own (TRAITS[t].sb).
   - Slots: a fixed, in-character starting trait; slot 2 opens at TR_TIERS[0] popularity, slot 3 at TR_TIERS[1]. On your
     roster the wrestler comes to the office door with three options (own group / another group / all-rounder), dealt fresh
     each game. The rival and free agents pick for themselves. A coach can open the next slot early.
   w.st stays as hidden build data (durability, portraits, flavor scenes, undiscovered wrestlers' lean); it no longer shows. */
const TR_TIERS=[70,85],TR_SLOTS=3,TR_HOLD=4,TR_DIP=3,TR_COACH_GAP=12,TR_SBMAX=8,TR_SBK=.6;
/* v642: Beefy joins (meat slapping meat clicks; big men vs Violent brawlers or flyers work). v643: Beefy vs Technical clashes — big men are too inflexible for the holds. cas stays for old saves only. */
const GRP_M={cas:{cas:3,tech:3,blood:-4,flip:4,chaos:5},tech:{tech:6,blood:4,flip:6,chaos:-4,beef:-4},blood:{blood:6,flip:4,chaos:6,beef:6},flip:{flip:5,chaos:4,beef:5},chaos:{chaos:2,beef:3},beef:{beef:5}};
const GRP_UND=2;
window.TR_TIERS=TR_TIERS;window.TR_HOLD=TR_HOLD;
function grpPair(x,y){if(x==='und'||y==='und'||!x||!y)return GRP_UND;const a=GRP_M[x]&&GRP_M[x][y];return a!=null?a:(GRP_M[y]&&GRP_M[y][x]!=null?GRP_M[y][x]:GRP_UND)}
/* the group a wrestler leans toward when they don't have one yet (undiscovered: their lean so far, else how they work) */
/* v481: Highlight Machine is a Flippy fans' trait — nobody outside that crowd gets it */
const trOkFor=(w,t)=>t!=='hilite'||fgOf(w).includes('flip');
window.trOkFor=trOkFor;
function trLean(w){const g=fgOf(w)[0];if(g&&g!=='und')return g;const l=typeof fgLean==='function'&&fgLean(w.id);return l||FG_STYLE[w.st]||'beef'}
function trGroupOf(t){return TRAITS[t]&&TRAITS[t].g||null}
function trBridges(w){return (w.tr||[]).filter(t=>trGroupOf(t))}
/* matchup value for a pair: {base, v, by} — base is the groups' pairing, v includes the best bridge, by is who bridges */
/* nc: a Rumble or ladder field, where crowds never clash (a clashing pair plays flat) */
function grpVal(a,b,nc){const A=fgOf(a),B=fgOf(b);let base=-99;for(const x of A)for(const y of B)base=Math.max(base,grpPair(x,y));if(nc&&base<0)base=0;
 let v=base,by=null;
 for(const [w,own,opp] of [[a,A,B],[b,B,A]])for(const t of trBridges(w)){const g=trGroupOf(t);if(own.includes(g))continue;
  for(const y of opp){/* v608: a clash is only bridged by a trait from a crowd the other side gets along with (pairing 5+) */if(base<0&&grpPair(g,y)<5)continue;const x=(base+grpPair(g,y))/2;if(x>v+1e-9){v=x;by={w,t}}}}
 return {base,v,by}}
window.grpVal=grpVal;
const GRP_WORD={cas:'Beefy',tech:'Technical',blood:'Violent',flip:'Flippy',chaos:'Chaotic',beef:'Beefy',und:'Undiscovered'};
function grpName(w){const g=fgOf(w);return g.map(x=>GRP_WORD[x]||x).join('/')}
/* chemistry lines for chemParts: the pairing, then the bridge */
/* a wrestler with a trait from their own crowd is in their element when the pairing already works (TR_ELEM_AT+) */
const TR_ELEM=.5,TR_ELEM_AT=5;
function trElem(w,base){if(base<TR_ELEM_AT)return false;const own=fgOf(w);return (w.tr||[]).some(t=>own.includes(trGroupOf(t)))}
/* v646: the trait behind it, said as what it does for the match: "Ricochet's High Flyer trait boosts the match" */
function trElemT(w){const own=fgOf(w);const t=(w.tr||[]).find(t=>own.includes(trGroupOf(t)));return `${t&&TRAITS[t]?TRAITS[t].n+' ':''}trait boosts the match`}
window.trElemT=trElemT;
function grpParts(a,b,nc){const g=grpVal(a,b,nc);
 /* v609: a clash names the two crowds ("Casuals and Bloodhounds clash"); a trait lift reads as a chemistry boost, never "makes it click" */
 let head=`${grpName(a)} vs ${grpName(b)}`;
 if(g.base<0){const N=typeof FG_S!=='undefined'?FG_S:GRP_WORD;let cx=null;fgOf(a).forEach(x=>fgOf(b).forEach(y=>{if(!cx&&grpPair(x,y)===g.base)cx=[x,y]}));if(cx)head=`${N[cx[0]]||cx[0]} and ${N[cx[1]]||cx[1]} clash`}
 const p=[{t:head,v:g.base}];
 if(g.by)p.push({t:`${g.by.w.name.split(' ')[0]}'s ${TRAITS[g.by.t].n} trait boosts their chemistry`,v:Math.round((g.v-g.base)*10)/10});
 [a,b].forEach(w=>{if(trElem(w,g.base))p.push({t:`${w.name.split(' ')[0]}'s ${trElemT(w)}`,v:TR_ELEM})});return p}
window.grpParts=grpParts;

/* ---- stipulation fit ---- */
const STY_OF_G={tech:'te',flip:'fl',chaos:'sh',blood:'br',beef:'pw'};
function grpStipB(g,k){const st=STIPS[k];if(!st||!st.b)return 0;if(g==='cas')return Math.round(((st.b.pw||0)+(st.b.sh||0))/2);return st.b[STY_OF_G[g]]||0}
/* base fit from the wrestler's group (best of their groups), before traits and specialties */
function trStipBase(w,k){const gs=fgOf(w).map(g=>g==='und'?trLean(w):g);let b=-99;gs.forEach(g=>b=Math.max(b,grpStipB(g,k)));return b===-99?0:b}
function trStipTr(w,k){let b=0;(w.tr||[]).forEach(t=>{const s=TRAITS[t]&&TRAITS[t].sb;if(s&&s[k])b+=s[k]});return Math.round(b*TR_SBK)}
window.trStipBase=trStipBase;window.trStipTr=trStipTr;
/* a trait made for this stipulation also counts straight in the match (under Stipulation, like Daredevil's +4): its sb value, at most
   TR_STIPF a wrestler, so a Submission Specialist in a Submission match is worth about what a Daredevil is in a ladder match */
const TR_STIPF=4;
function trStipFlat(w,k){if(!w||!k||k==='std')return 0;let b=0;(w.tr||[]).forEach(t=>{const s=TRAITS[t]&&TRAITS[t].sb;if(s&&s[k])b+=s[k]});return Math.min(TR_STIPF,b)}
window.trStipFlat=trStipFlat;

/* ---- the starting trait: fixed and in character ---- */
const TR_START_FIX=(()=>{const o={};`Marina Shafir|subs
Kyle O'Reilly|subs
Josh Alexander|subs
Hechicero|subs
Serena Deeb|subs
Deonna Purrazzo|subs
Wheeler Yuta|subs
Samoa Joe|subs
Daniel Garcia|subs
Claudio Castagnoli|suplex
Shelton Benjamin|suplex
Roderick Strong|suplex
Katsuyori Shibata|hard
Jon Moxley|bleed
Hangman Adam Page|bleed
Gabe Kidd|hard
Ilja Dragunov|hard
Tomohiro Ishii|hard
Eddie Kingston|hard
Brody King|hard
Mark Briscoe|hard
Thunder Rosa|hard
Bishop Kaun|monster
Toa Liona|monster
Lance Archer|monster
Wardlow|monster
Bobby Lashley|monster
Brian Cage|monster
MJF|mouth
Chris Jericho|mouth
MVP|mouth
Christian Cage|heatm
Jay White|heatm
Billy Gunn|dirty
Austin Gunn|dirty
Colten Gunn|dirty
Will Ospreay|dare
Kevin Knight|hilite
Ricochet|hilite
Swerve Strickland|hilite
Bandido|hilite
Mike Bailey|hilite
Orange Cassidy|crowd
Mercedes Moné|bigm
Britt Baker|mouth`.split('\n').forEach(l=>{const [n,t]=l.split('|');o[slug(n)]=t});return o})();
const TR_POOL={tech:['ringg','subs','suplex'],blood:['hard','bleed'],chaos:['heatm','mouth','dirty'],flip:['dare','hilite'],beef:['monster','power']};
const TR_UTIL=['story','work','iron','tag','under','crowd','bigm','show'];/* v642: the star traits (Crowd Favorite, Big Match, Showstopper) are all-rounders now */
/* how in-character a trait is for a wrestler (stats and how they work) */
function trFit(w,t){const s=w.st,r=w.ring,m=w.mic,p=w.pop,h=w.al==='h',f=w.al==='f';
 return ({ringg:r>=86?4:r>=78?1.5:.6,subs:(s==='te'?2:1)+(r>=80?.5:0),suplex:s==='br'||s==='pw'?2.5:1.2,
  monster:s==='pw'?6:s==='br'&&r>=80?1.5:.4,power:s==='pw'?5:s==='br'?1.5:.5,hard:s==='br'?3:1.5,bleed:s==='br'?2.2:1.2,
  heatm:h?(m>=70?4:2):.5,mouth:m>=85?5:m>=78?2.5:.4,dirty:s==='br'?3:h?2:1.2,
  dare:s==='fl'?4:2,hilite:p>=75?3.5:2,crowd:f?(p>=78?4:2):.3,bigm:p>=85?4:1,show:(s==='sh'?3:1.5)+(m>=80?1:0),
  story:r>=84&&m>=72?4:r>=80?1:.3,work:s==='te'||s==='br'?2:1,iron:w.dur!=null?(w.dur>=80?2.5:w.dur>=60?.8:.3):1,
  tag:typeof S!=='undefined'&&S&&S.teams&&S.teams.some(t=>t.type==='team'&&t.m.includes(w.id))?5:.4,under:s==='fl'?2:f&&p<70?1.5:.3})[t]||.5}
function trStart(w){if(w.trS&&TRAITS[w.trS])return w.trS;const fx=(typeof S!=='undefined'&&S&&S.as&&typeof asTr==='function'&&asTr(w.id))||TR_START_FIX[w.id]||TR_START_FIX[slug(w.name||'')];if(fx&&TRAITS[fx]&&trOkFor(w,fx))return fx;
 const pool=(TR_POOL[trLean(w)]||TR_POOL.beef).filter(t=>trOkFor(w,t));const r=seeded('trs|'+w.id+'|'+w.name);
 return pool.map(t=>[t,trFit(w,t)+r()*.3]).sort((a,b)=>b[1]-a[1])[0][0]}
window.trStart=trStart;
const trClash=(t,have)=>(t==='monster'&&have.includes('under'))||(t==='under'&&have.includes('monster'));
/* the three options when a slot opens: one from their own group, one that reaches another group, one all-rounder */
function trOptions(w,slot){const have=w.tr||[];const g=trLean(w);const r=seeded((S&&S.seed||'')+'|tro|'+w.id+'|'+slot);
 const ok=t=>TRAITS[t]&&!have.includes(t)&&!trClash(t,have)&&trOkFor(w,t);
 const pickW=l=>{l=l.filter(ok);if(!l.length)return null;const ws=l.map(t=>trFit(w,t)+.4);let x=r()*ws.reduce((a,b)=>a+b,0);for(let i=0;i<l.length;i++){x-=ws[i];if(x<=0)return l[i]}return l[l.length-1]};
 const out=[];const own=pickW(TR_POOL[g]||[]);if(own)out.push(own);
 const others=Object.keys(TR_POOL).filter(k=>k!==g&&!fgOf(w).includes(k));
 for(let i=0;i<others.length&&out.length<2;i++){const k=others[Math.floor(r()*others.length)];const t=pickW(TR_POOL[k].filter(x=>!out.includes(x)));if(t)out.push(t)}
 const u=pickW(TR_UTIL.filter(x=>!out.includes(x)));if(u)out.push(u);
 while(out.length<3){const t=pickW(Object.keys(TRAITS).filter(x=>!out.includes(x)));if(!t)break;out.push(t)}
 return out}
window.trOptions=trOptions;
const trSlotsFor=w=>1+TR_TIERS.filter(x=>(w.pop||0)>=x).length;
/* v454: on your roster a new slot is earned by holding the popularity, not by touching it once — TR_HOLD shows at or
   above the tier (a dip of TR_DIP or more starts the count over). Everyone else opens slots as soon as they reach the tier. */
const trNeed=w=>TR_TIERS[(w.tr||[]).length-1];
const trHeld=w=>{if(w.own!=='p')return true;const n=trNeed(w);return n!=null&&w.trHi&&w.trHi.n===n&&typeof AW==='function'&&AW()-w.trHi.w>=TR_HOLD};
const trOpen=w=>w&&Array.isArray(w.tr)&&w.tr.length<Math.min(TR_SLOTS,trSlotsFor(w))&&trHeld(w);
function trHoldTick(){if(!S||!S.w)return;ownList('p').forEach(w=>{if(!Array.isArray(w.tr)||w.tr.length>=TR_SLOTS)return;const n=trNeed(w);if(n==null)return;
 if((w.pop||0)>=n){if(!w.trHi||w.trHi.n!==n)w.trHi={n,w:AW()}}else if(w.trHi&&(w.pop||0)<n-TR_DIP)delete w.trHi})}
function trLeft(w){const n=trNeed(w);if(n==null||(w.pop||0)<n||!w.trHi||w.trHi.n!==n)return null;return Math.max(0,TR_HOLD-(AW()-w.trHi.w))}
window.trLeft=trLeft;
window.trSlotsFor=trSlotsFor;
/* everyone off your roster (and new-game rosters) picks for themselves: usually their own group, sometimes another
   group or an all-rounder — dealt fresh each game */
const TR_AI_W=[.55,.25,.2];
function trAiPick(w,slot){slot=slot||(w.tr||[]).length+1;const o=trOptions(w,slot);if(!o.length)return null;const r=seeded((S&&S.seed||'')+'|trai|'+w.id+'|'+slot)();
 let x=r*TR_AI_W.slice(0,o.length).reduce((a,b)=>a+b,0);for(let i=0;i<o.length;i++){x-=TR_AI_W[i]||0;if(x<=0)return o[i]}return o[0]}
function trAdd(w,t){if(!w||!TRAITS[t]||!trOkFor(w,t))return;w.tr=(w.tr||[]).concat([t]).slice(0,Math.max(TR_SLOTS,(w.tr||[]).length+1))}
/* new games, rookies, prospects: the starting trait, plus whatever their popularity has already opened */
function trDeal(w){const out=[trStart(w)];const n=Math.min(TR_SLOTS,trSlotsFor(w));const tmp={...w,tr:out};
 for(let s=2;s<=n;s++){const t=trAiPick(tmp,s);if(t)out.push(t);tmp.tr=out}return out}
window.trDeal=trDeal;
/* old saves: everyone keeps the traits they have, and gains their starting trait in front */
function trMigrate(st){if(!st||!st.w)return;
 /* v481: anyone outside the Flippy crowd holding Highlight Machine swaps it for a trait from their own crowd */
 if(!st.trv2){Object.values(st.w).forEach(w=>{if(!Array.isArray(w.tr)||!w.tr.includes('hilite')||trOkFor(w,'hilite'))return;
  const t=(TR_POOL[trLean(w)]||TR_POOL.beef).concat(TR_UTIL).find(x=>TRAITS[x]&&!w.tr.includes(x)&&!trClash(x,w.tr)&&trOkFor(w,x))||null;
  w.tr=w.tr.map(x=>x==='hilite'?t:x).filter(Boolean);if(w.trS==='hilite')delete w.trS});st.trv2=1}
 if(st.trv)return;Object.values(st.w).forEach(w=>{if(!Array.isArray(w.tr))return;const s=trStart(w);if(!w.tr.includes(s))w.tr=[s].concat(w.tr.filter(x=>!trClash(x,[s])))});st.trv=1}
window.trMigrate=trMigrate;
/* after every show: anyone not on your roster who has an open slot picks one (offline only; in a league each GM picks for their own) */
function trAuto(){if(!S||!S.w)return;Object.values(S.w).forEach(w=>{if(w.own==='p'||!trOpen(w))return;if(ON()&&w.own)return;const t=trAiPick(w);if(t)trAdd(w,t)})}
window.trAuto=trAuto;
hookStep('airPair','traits: unlocks and holds',{after(){try{trAuto()}catch(e){console.warn('traits',e)}try{trHoldTick()}catch(e){console.warn('traits hold',e)}}});

/* ---- the office door: a slot opened on your roster ---- */
function trVisit(){if(!S||!S.w)return null;const l=ownList('p').filter(trOpen).sort((a,b)=>b.pop-a.pop);return l[0]||null}
window.trVisit=trVisit;
/* w given: say whether it's their own crowd's trait or one that reaches another group */
function trDesc(t,w){const T=TRAITS[t];if(!T)return '';const g=T.g;if(!g)return T.d;if(w&&fgOf(w).includes(g))return T.d;return T.d+` Reaches the ${FG_N[g]}.`}
window.trDesc=trDesc;
function trLine(w){const s=w.tr.length+1,seed=w.id+s;const pk=l=>l[Math.abs([...seed].reduce((h,c)=>(h*31+c.charCodeAt(0))|0,0))%l.length];
 return pk([`I've been putting in the work and the crowd's noticed. I'm ready to add something new. Which way do you want me to go?`,
  `I'm pretty sure I've mastered my craft. What more do you need from me?`,
  `I'm not the same wrestler I was when I got here. Tell me what you need from me and I'll make it mine.`])}
function trChoiceBtns(w,fn){const o=trOptions(w,w.tr.length+1);const K='ABC';
 return o.map((t,i)=>{const T=TRAITS[t];const g=T.g;const own=g&&fgOf(w).includes(g);
  return `<button class="choice" onclick="${fn}(${i})"><span class="key"><span>${K[i]}</span></span><div>${T.i} <b>${esc(T.n)}</b>${g?` <span class="muted tiny">· ${own?'their own crowd':'reaches '+FG_N[g]}</span>`:''}</div><div class="muted tiny">${esc(T.d)}</div></button>`}).join('')}
function openTr(){const w=trVisit();if(!w)return closeModal();
 openModal(`<div class="h mhd mt">✨ ${esc(w.name)} is looking ambitious</div><div class="scene brief ibx">${typeof voiceH==='function'?voiceH(w.id,trLine(w)):`<p>${esc(trLine(w))}</p>`}<div class="brow"><span class="muted tiny">${esc(w.name)} held ${TR_TIERS[w.tr.length-1]}+ popularity for ${TR_HOLD} shows and opened trait slot ${w.tr.length+1} of ${TR_SLOTS}.</span></div></div>
 ${trChoiceBtns(w,'trPick')}`)}
window.openTr=openTr;
function trAnswer(i){const w=trVisit();if(!w)return null;const t=trOptions(w,w.tr.length+1)[i];if(!t)return null;trAdd(w,t);mor(w,4);
 news(`✨ ${w.name} adds ${TRAITS[t].i} ${TRAITS[t].n}.`);return `${w.name} comes back with a new edge: ${TRAITS[t].i} ${TRAITS[t].n}.`}
window.trAnswer=trAnswer;
window.trPick=function(i){if(typeof mpLocked==='function'&&mpLocked())return;const w0=trVisit();const pics=w0&&window.picRow?picRow(w0.id):'';const t=trAnswer(i);if(!t)return closeModal();try{save()}catch(e){}try{render()}catch(e){}
 const left=typeof inboxList==='function'?inboxList().length:0;const on=typeof inboxCur==='function'&&inboxCur();
 openModal(`<div class="h mhd">New edge</div>${pics}<div class="outcome ok">${esc(t)}</div>
 <button class="btn" onclick="closeModal()">${on?(left?`Call in the next one (${left} waiting) ▸`:'Line\'s clear — back to work ▸'):'Back to work'}</button>`)};

/* ---- a coach opens the next slot early ---- */
function trCoachOk(w){if(!w||w.own!=='p'||!Array.isArray(w.tr)||w.tr.length>=TR_SLOTS||trOpen(w))return false;const need=TR_TIERS[w.tr.length-1];return need!=null&&(w.pop||0)>=need-TR_COACH_GAP&&!w.trCo}
const trCoachCost=()=>typeof pCost==='function'?pCost()*2:60;
window.trCoach=function(id){if(typeof mpLocked==='function'&&mpLocked())return;const w=S.w[id];if(!trCoachOk(w))return;const c=trCoachCost();
 if(S.money.p<c)return toast(`A specialist coach costs ${money(c)}.`);
 openModal(`<div class="h mhd mt">🎓 A specialist coach for ${esc(w.name)}</div><p class="muted">${money(c)} for a week with a specialist. Pick what they work on.</p>${trChoiceBtns(w,'trCoachPick')}<button class="btn ghost" onclick="showW('${id}')">Not now</button>`);window.__trCo=id};
window.trCoachPick=function(i){const w=S.w[window.__trCo];if(!trCoachOk(w))return closeModal();const t=trOptions(w,w.tr.length+1)[i];if(!t)return closeModal();
 S.money.p-=trCoachCost();w.trCo=1;trAdd(w,t);mor(w,4);news(`🎓 ${w.name} adds ${TRAITS[t].i} ${TRAITS[t].n} after a week with a specialist.`);save();render();
 openModal(`<div class="h mhd">New edge</div><div class="outcome ok">${esc(w.name)} comes back with ${TRAITS[t].i} ${TRAITS[t].n}.</div><button class="btn" onclick="closeModal()">Back to work</button>`)};

/* ---- profile: the three slots ---- */
function trSlotsHtml(w){const l=(w.tr||[]).filter(t=>TRAITS[t]);const rows=l.map(t=>`<div class="pf-row pf-tr"><span class="pf-l">${TRAITS[t].i} <b>${TRAITS[t].n}</b></span><div class="pf-s">${esc(trDesc(t,w))}</div></div>`);
 for(let s=l.length+1;s<=TR_SLOTS;s++){const need=TR_TIERS[s-2];const co=s===l.length+1&&trCoachOk(w);
  rows.push(`<div class="pf-row pf-tr pf-lock"><span class="pf-l">🔒 <b>Slot ${s}</b></span><div class="pf-s">${s===l.length+1&&trLeft(w)!=null?`At ${need} popularity: ${trLeft(w)>0?`opens after ${trLeft(w)} more show${trLeft(w)>1?'s':''} there`:'opens this week'}.`:`Unlocks after ${TR_HOLD} shows at ${need}+ popularity.`}${co?` <button class="chip" onclick="trCoach('${w.id}')">🎓 Coach it now · ${money(trCoachCost())}</button>`:''}</div></div>`)}
 return rows.join('')}
window.trSlotsHtml=trSlotsHtml;

/* ---- the style matchup chart: one builder for the tour (tutorial.js) and the chart sheet (Matchups on the Book screen,
   ? by Basics in Match details). No whitespace between cells so the tour's word count reads the prose, not the grid.
   hi: crowds whose rows are highlighted (a wrestler's own) ---- */
const CHEM_T=[[6,'★★','Dream','top'],[5,'★','Great','up'],[4,'✓','Good','up'],[0,'•','Okay','mid'],[-99,'✕','Clash','dn']];
function chemChart(hi){hi=hi||[];const G=['tech','blood','flip','chaos','beef'],tier=v=>CHEM_T.find(t=>v>=t[0]);
 const head=G.map(g=>`<th title="${esc(FG_S[g])}">${fgLbl(g,'')}</th>`).join('');
 const rows=G.map(a=>`<tr${hi.includes(a)?' class="hr"':''}><th>${fgLbl(a,FG_S[a])}</th>${G.map(b=>{const t=tier(grpPair(a,b));return `<td class="tc-${t[3]}" title="${esc(FG_S[a]+' vs '+FG_S[b]+': '+t[2])}">${t[1]}</td>`}).join('')}</tr>`).join('');
 const key=CHEM_T.map(t=>`<span class="tc-${t[3]}">${t[1]} ${t[2]}</span>`).join(' ');
 return `<table class="tut-chem"><tr><th></th>${head}</tr>${rows}</table><div class="tut-chemk">${key}</div>`}
window.chemChart=chemChart;
window.styChart=function(id,back){const w=id&&S.w[id];back=back||(w?`showW('${id}')`:'closeModal()');
 openModal(`<div class="row sb"><div class="h mhd" style="margin:0">Style matchups</div><button class="mini" onclick="${back}">${w?'Back':'Close'}</button></div>
 <p class="muted tiny">Each wrestler has a style, and some styles are made for each other while others clash. Face vs heel, past matches and traits add on top. Pairs who've never shared a ring are a guess until they do.</p>
 <div style="overflow-x:auto">${chemChart(w?fgOf(w):[])}</div>
 ${w?`<p class="tiny muted">Highlighted: ${esc(w.name)} (${esc(fgWord(w))}).</p>`:''}`)};

/* v481: Highlight Machine — every big spot ends up on social media: a 3½★+ match with one in it hooks extra Flippy fans and casuals */
const TR_HM={flip:.5,cas:.2,cap:2,min:4.25};
/* Crowd Favorite: a 4¼★+ match or promo with one in it hooks extra casual fans (at most TR_CF.cap segments a show) */
const TR_CF={cas:.6,cap:2,min:4.25};/* v626: min was 3.5 before the star scale moved up (MB_SHIFT) */
if(typeof fbCalc==='function'){hookStep('fbCalc','traits.js',{around(_fc,...args){let [b,segs,show,o]=args;const r=_fc.apply(this,args);try{if(!r||!r.pct||!segs)return r;
 const hm=segs.filter(sg=>sg&&sg.k==='match'&&sg.st>=TR_HM.min&&sg.ids.some(id=>hasT(S.w[id],'hilite'))).slice(0,TR_HM.cap);
 hm.forEach(sg=>{const i=segs.indexOf(sg);['flip','cas'].forEach(g=>{if(r.pct[g]==null)return;r.pct[g]+=TR_HM[g];if(r.sc&&r.sc[i]){r.sc[i][g]=(r.sc[i][g]||0)+TR_HM[g]}})});
 if(hm.length&&r.wy&&r.wy.flip&&!/viral/.test(r.wy.flip))r.wy.flip+=' · the big spots went viral';
 const cf=segs.filter(sg=>sg&&(sg.k==='match'||sg.k==='promo')&&sg.st>=TR_CF.min&&(sg.ids||[]).some(id=>hasT(S.w[id],'crowd'))).slice(0,TR_CF.cap);
 cf.forEach(sg=>{const i=segs.indexOf(sg);if(r.pct.cas==null)return;r.pct.cas+=TR_CF.cas;if(r.sc&&r.sc[i])r.sc[i].cas=(r.sc[i].cas||0)+TR_CF.cas});
 if(cf.length&&r.wy&&r.wy.cas&&!/favorite/.test(r.wy.cas))r.wy.cas+=' · a crowd favorite won them over'}catch(e){}return r}})}

/* ===================== v589: PAIRINGS YOU CAN SEE
   The crowd matchup (GRP_M) shown where you make the choice, in one mark:
   - pairK(a,b): 'ok' the crowds click (pairing worth 5+, bridges included), 'no' they clash (a negative pairing nobody's
     trait bridges), 'br' a clash a trait bridges, '' nothing to say. pairWorst ranks a set: clash, bridged, click, plain.
   - The draft (v591: clashes only, kept quiet): the Tale of the tape and a pool wrestler's profile count how many of your
     roster they clash with, and how many of those a trait bridges.
   - Booking (v591: warnings only): once a side is picked, a card carries a ✕ or a gold bridge against the other side.
   - The booked plate (v590: only for a clash or a bridge, so it reads as a warning): each side's crowd symbols joined by
     the mark, and the trait doing the bridging lit in gold. */
const PAIR_OK=5,PAIR_RANK={no:3,br:2,ok:1,'':0};
function pairK(a,b,nc){if(!a||!b)return '';const g=grpVal(a,b,nc);if(g.base<0)return g.by?'br':'no';return g.v>=PAIR_OK?'ok':''}
function pairWorst(ks){let k='';ks.forEach(x=>{if(PAIR_RANK[x]>PAIR_RANK[k])k=x});return k}
const PAIR_SVG={ok:'<path d="M9.5 14.5l5 -5"/><path d="M11 6.5l1.3 -1.3a4 4 0 0 1 5.6 5.6l-1.3 1.3"/><path d="M13 17.5l-1.3 1.3a4 4 0 0 1 -5.6 -5.6l1.3 -1.3"/>',
 no:'<path d="M6 6l12 12"/><path d="M18 6l-12 12"/>'};
PAIR_SVG.br=PAIR_SVG.ok;
const PAIR_W={ok:'Clicks',no:'Clash',br:'Bridged'};
function pairIc(k){return PAIR_SVG[k]?`<svg class="pri" viewBox="0 0 24 24" aria-hidden="true">${PAIR_SVG[k]}</svg>`:''}
/* the mark on a card in the pick sheet (sits beside the crowd symbols) */
function pairChip(k){return k&&k!=='ok'?`<i class="prc pr-${k}" title="${PAIR_W[k]}">${pairIc(k)}</i>`:''}
/* the trait doing the bridging, for a pair */
/* v600: the draft names who on your roster this wrestler clashes with; a clash a trait bridges isn't a problem, so it isn't listed */
function pairDraftLine(w){if(!w)return '';const l=(typeof ownList==='function'?ownList('p'):[]).filter(x=>x.id!==w.id&&pairK(w,x)==='no');if(!l.length)return '';
 const nm=l.slice().sort((a,b)=>b.pop-a.pop).map(x=>esc(x.name));const shown=nm.length>3?nm.slice(0,2).concat([`${nm.length-2} more`]):nm;
 const txt=shown.length>1?shown.slice(0,-1).join(', ')+' and '+shown[shown.length-1]:shown[0];
 return `<div class="prline" aria-label="Wrestlers on your roster whose crowds clash with this one"><span class="pr-no">${pairIc('no')}</span><span>Clashes with ${txt}</span></div>`}
/* the booked plate: crowd symbols per side joined by the mark (a clash also says so) */
function pairPlate(d){try{if(!d||!d.sides||d.sides.length<2||isSp(d))return '';const sides=d.sides.map(s=>s.map(id=>S.w[id]).filter(Boolean));if(sides.some(s=>!s.length))return '';
 const ks=[];
 for(let i=0;i<sides.length;i++)for(let j=i+1;j<sides.length;j++)for(const a of sides[i])for(const b of sides[j])ks.push(pairK(a,b));
 /* v607: the plate only warns — a clash (✕) or a clash a trait bridges (gold link). Pairs that click, even thanks to a trait, show nothing here */
 const k=pairWorst(ks);if(k!=='no'&&k!=='br')return '';
 const ic=s=>{const g=[];s.forEach(w=>fgOf(w).forEach(x=>{if(!g.includes(x))g.push(x)}));return `<span class="prs">${g.map(x=>`<i class="fg-${x}">${fgIc(x)}</i>`).join('')}</span>`};
 const join=sides.length===2?`<span class="prj pr-${k||'n'}">${k?pairIc(k):'<b>·</b>'}</span>`:'<span class="prj pr-n"><b>·</b></span>';
 /* v599: a bridged pair is just the crowds joined by the gold link — which trait bridges it is in Match details */
 const bz='';
 const word=k==='no'?`<span class="prw pr-${k}">${PAIR_W[k]}${sides.length>2?' '+pairIc(k):''}</span>`:'';
 return `<div class="prpl" aria-label="How their crowds pair">${sides.map(ic).join(join)}${word}${bz}</div>`}catch(e){return ''}}
window.pairK=pairK;window.pairWorst=pairWorst;window.pairChip=pairChip;window.pairDraftLine=pairDraftLine;window.pairPlate=pairPlate;
(function(){const s=document.createElement('style');s.textContent=`
.pri{display:inline-block;width:1.15em;height:1.15em;vertical-align:-.22em;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:square;stroke-linejoin:miter;flex:none}
.pr-ok{color:#7fd67a}.pr-no{color:#ff6b5f}.pr-br{color:var(--gold2)}.pr-n{color:var(--mut)}
.tkc .tcfg i.prc{background:#000;box-shadow:inset 0 0 0 1px currentColor}.tkc .tcfg i.prc .pri{width:74%;height:74%;margin:0;vertical-align:0}
.prline{display:flex;flex-wrap:wrap;align-items:center;gap:4px 7px;margin-top:8px;font:600 12.5px/1.3 'Barlow',sans-serif;color:var(--mut)}.prline>b{color:var(--mut);font-weight:700}.prline .pri{margin-right:3px}
.tcs .prpl,.prpl{display:flex;flex-wrap:wrap;align-items:center;gap:5px 6px;margin-top:9px;font:800 italic 11px/1 'BC','Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase}
.prpl .prs{display:inline-flex;gap:2px}.prpl .prs i{display:flex;align-items:center;justify-content:center;width:19px;height:19px;background:#000;box-shadow:inset 0 0 0 1px #4a4128}.prpl .prs .fgi{width:14px;height:14px;margin:0}
.prpl .prj{display:inline-flex;align-items:center}.prpl .prj .pri{width:16px;height:16px}
.prpl .prw{margin-left:3px}.prpl .prw .pri{width:13px;height:13px;margin-left:2px}
.prpl .prb{padding:3px 6px;background:#2a210a;color:var(--gold2);box-shadow:inset 0 0 0 1px var(--gold);letter-spacing:.04em}
`;document.head.appendChild(s)})();
