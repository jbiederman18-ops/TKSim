/* ===================== TRAITS & FAN-GROUP MATCHUPS (v425)
   Traits replace wrestling styles as the layer that decides who clicks and which stipulations suit whom.
   - Matchups: each wrestler's fan group against the opponent's (GRP_M). Some pairings are made for each other
     (Bloodhounds vs Chaos fiends, Technical vs Flippy); some clash (Casuals vs Bloodhounds, Technical vs Chaos).
   - Every group trait counts as half of its group for matchups: a wrestler gets halfway from the real pairing to the
     pairing that trait's group would have ("bridges"). A Casual Ring General meshes better with a Technical than a plain
     Casual, never as well as a real Technical.
   - Stipulations: the wrestler's group sets the base fit (from the old style table), and traits add their own (TRAITS[t].sb).
   - Slots: a fixed, in-character starting trait, and up to TR_SLOTS in all. On a roster the rest are earned with ambitions
     (TRG): the GM picks what a wrestler goes for, and the more a trait is worth (TR_TIER: bronze, silver, gold) the longer
     its goal. A show works on up to TR_VIS goals wrestlers bring to the office and, on top, the GM's own picks: one
     from season two, one more once TR_AMB goals of either kind are met (S.trP). The rival follows the same rules. Established names in a new game are
     dealt the traits their popularity says they've already earned (TR_TIERS).
   w.st stays as hidden build data (durability, portraits, flavor scenes, undiscovered wrestlers' lean); it no longer shows. */
const TR_TIERS=[70,85],TR_SLOTS=3,TR_VIS=3,TR_AMB=3,TR_CHASE=TR_VIS+2,TR_SBMAX=8,TR_SBK=.6;
/* v642: Beefy joins (meat slapping meat clicks; big men vs Violent brawlers or flyers work). v643: Beefy vs Technical clashes — big men are too inflexible for the holds. cas stays for old saves only. */
const GRP_M={cas:{cas:3,tech:3,blood:-4,flip:4,chaos:5},tech:{tech:6,blood:4,flip:6,chaos:-4,beef:-4},blood:{blood:6,flip:4,chaos:6,beef:6},flip:{flip:5,chaos:4,beef:5},chaos:{chaos:2,beef:3},beef:{beef:5}};
const GRP_UND=2;
window.TR_TIERS=TR_TIERS;window.TR_CHASE=TR_CHASE;
const GRP_ACE=4;/* the Ace (ace.js): never less than this with anyone, whatever their own style makes of it */
function grpPair(x,y){if(x==='und'||y==='und'||!x||!y)return GRP_UND;const a=GRP_M[x]&&GRP_M[x][y];return a!=null?a:(GRP_M[y]&&GRP_M[y][x]!=null?GRP_M[y][x]:GRP_UND)}
/* the group a wrestler leans toward when they don't have one yet (undiscovered: their lean so far, else how they work) */
/* v481: Highlight Machine is a Flippy fans' trait — nobody outside that crowd gets it */
const trOkFor=(w,t)=>t!=='hilite'||fgOf(w).includes('flip');
window.trOkFor=trOkFor;
function trLean(w){const g=fgOf(w)[0];if(g&&g!=='und')return g;const l=typeof fgLean==='function'&&fgLean(w.id);return l||FG_STYLE[w.st]||'beef'}
function trGroupOf(t){return TRAITS[t]&&TRAITS[t].g||null}
function trBridges(w){return (w.tr||[]).filter(t=>trGroupOf(t))}
/* matchup value for a pair: {base, v, by, ace} — ace is the Ace whose floor (GRP_ACE) it is; base is the groups' pairing, v includes the best bridge, by is who bridges */
/* nc: a Rumble or ladder field, where crowds never clash (a clashing pair plays flat) */
function grpVal(a,b,nc){const A=fgOf(a),B=fgOf(b);let base=-99;for(const x of A)for(const y of B)base=Math.max(base,grpPair(x,y));if(nc&&base<0)base=0;
 let v=base,by=null;
 for(const [w,own,opp] of [[a,A,B],[b,B,A]])for(const t of trBridges(w)){const g=trGroupOf(t);if(own.includes(g))continue;
  for(const y of opp){/* v608: a clash is only bridged by a trait from a crowd the other side gets along with (pairing 5+) */if(base<0&&grpPair(g,y)<5)continue;const x=(base+grpPair(g,y))/2;if(x>v+1e-9){v=x;by={w,t}}}}
 if(v<GRP_ACE){const w=isAce(a)?a:isAce(b)?b:null;if(w)return {base:GRP_ACE,v:GRP_ACE,by:null,ace:w}}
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
 if(g.ace)head=`${g.ace.name} clicks with anyone`;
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
/* a trait made for this stipulation also counts straight in the match (under Stipulation, like Daredevil's +4): its sb value,
   times TR_STIPX for the traits whose stipulations are most of what they do (TR_STIPD), at most TR_STIPF a wrestler */
const TR_STIPF=8,TR_STIPX=2,TR_STIPD=['subs','suplex','hard','bleed','dirty','monster','power','hilite'];
function trStipFlat(w,k){if(!w||!k||k==='std')return 0;let b=0;(w.tr||[]).forEach(t=>{const s=TRAITS[t]&&TRAITS[t].sb;if(s&&s[k])b+=s[k]*(TR_STIPD.includes(t)?TR_STIPX:1)});return Math.min(TR_STIPF,b)}
window.trStipFlat=trStipFlat;

/* Mighty Mouse: a singles or tag match (two sides) with nothing added to it */
const TR_MM=2,trPlain=m=>!!m&&stipKey(m)==='std'&&!isSq(m)&&!trMulti(m),trQuick=w=>fgOf(w).some(g=>g==='flip'||g==='tech');
window.TR_MM=TR_MM;window.trPlain=trPlain;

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
Bishop Kaun|power
Toa Liona|power
Lance Archer|monster
Wardlow|monster
Bobby Lashley|monster
Brian Cage|power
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
const TR_POOL={tech:['ringg','subs','suplex'],blood:['hard','bleed'],chaos:['heatm','mouth','dirty'],flip:['dare','hilite','mouse'],beef:['monster','power']};
const TR_UTIL=['story','work','iron','tag','under','crowd','bigm','show'];/* v642: the star traits (Crowd Favorite, Big Match, Showstopper) are all-rounders now */
/* how in-character a trait is for a wrestler (stats and how they work) */
function trFit(w,t){const s=w.st,r=w.ring,m=w.mic,p=w.pop,h=w.al==='h',f=w.al==='f';
 return ({ringg:r>=86?4:r>=78?1.5:.6,subs:(s==='te'?2:1)+(r>=80?.5:0),suplex:s==='br'||s==='pw'?2.5:1.2,
  monster:s==='pw'?6:s==='br'&&r>=80?1.5:.4,power:s==='pw'?5:s==='br'?1.5:.5,hard:s==='br'?3:1.5,bleed:s==='br'?2.2:1.2,
  heatm:h?(m>=70?4:2):.5,mouth:m>=85?5:m>=78?2.5:.4,dirty:s==='br'?3:h?2:1.2,
  dare:s==='fl'?4:2,hilite:p>=75?3.5:2,mouse:s==='fl'?(p<45?4.1:2.2):.3,crowd:f?(p>=78?4:2):.3,bigm:p>=85?4:1,show:(s==='sh'?3:1.5)+(m>=80?1:0),
  story:r>=84&&m>=72?4:r>=80?1:.3,work:s==='te'||s==='br'?2:1,iron:w.dur!=null?(w.dur>=80?2.5:w.dur>=60?.8:.3):1,
  tag:typeof S!=='undefined'&&S&&S.teams&&S.teams.some(t=>t.type==='team'&&t.m.includes(w.id))?5:.4,under:s==='fl'?2:f&&p<70?1.5:.3})[t]||.5}
const TR_UP=60;
function trStart(w){if(w.trS&&TRAITS[w.trS])return w.trS;const fx=(typeof S!=='undefined'&&S&&S.as&&typeof asTr==='function'&&asTr(w.id))||TR_START_FIX[w.id]||TR_START_FIX[slug(w.name||'')];if(fx&&TRAITS[fx]&&trOkFor(w,fx))return fx;
 const g=trLean(w);let pool=(TR_POOL[g]||TR_POOL.beef).filter(t=>trOkFor(w,t));const r=seeded('trs|'+w.id+'|'+w.name);
 /* a new game's roster: names still on the way up (under TR_UP popularity) start with one of their style's Bronze traits, and flyers and
    brawlers, who all fit theirs about as well, split between them (they were nearly all Daredevils and Hard Hitters) */
 const nw=typeof S!=='undefined'&&S&&S.phase==='draft';if(nw){const l=pool.filter(t=>(w.pop||0)<TR_UP?trTierOf(w,t)===1:trSuits(w,t));if(l.length)pool=l}
 if(nw&&(g==='flip'||g==='blood'))return pool.map(t=>[t,({dare:3,hilite:3,mouse:2.7,hard:3,bleed:2.7}[t]||2)+r()]).sort((a,b)=>b[1]-a[1])[0][0];
 return pool.map(t=>[t,trFit(w,t)+r()*.3]).sort((a,b)=>b[1]-a[1])[0][0]}
window.trStart=trStart;
const trClash=(t,have)=>(t==='monster'&&have.includes('under'))||(t==='under'&&have.includes('monster'));
/* a trait nobody is dealt when it would do little for them: no mic for a Mouthpiece, or for the ones about who's across the ring, fewer than
   one in five of the roster (their division, 45+ popularity) that far below them, or above them for an Underdog */
const trShare=(w,f)=>{const l=typeof S!=='undefined'&&S&&S.w?Object.values(S.w).filter(o=>o.id!==w.id&&o.g===w.g&&o.pop>=45):[];return l.length<20||l.filter(f).length>=l.length*.2};
const trSuits=(w,t)=>!(t==='under'&&!trShare(w,o=>o.pop>=w.pop+TR_MORE)||t==='monster'&&!trShare(w,o=>o.pop<=w.pop-TR_MORE)||t==='ringg'&&!trShare(w,o=>o.ring<=w.ring-TR_LESS)||t==='mouth'&&w.mic<70||t==='crowd'&&w.al!=='f'||
 t==='tag'&&!(typeof S!=='undefined'&&S&&(S.teams||[]).some(x=>x.type==='team'&&x.m.includes(w.id))));
/* what an established name already has when a game deals them: from their own group, another group or the all-rounders */
function trDealOpts(w,slot){const have=w.tr||[];const g=trLean(w);const r=seeded((S&&S.seed||'')+'|tro|'+w.id+'|'+slot);
 /* at most one Gold to start with: a second one has to be earned */
 const gold=have.some(t=>trTierOf(w,t)===3);
 const ok=t=>TRAITS[t]&&!have.includes(t)&&!trClash(t,have)&&trOkFor(w,t)&&trSuits(w,t)&&!(gold&&trTierOf(w,t)===3);
 const pickW=l=>{l=l.filter(ok);if(!l.length)return null;const ws=l.map(t=>trFit(w,t)+.4);let x=r()*ws.reduce((a,b)=>a+b,0);for(let i=0;i<l.length;i++){x-=ws[i];if(x<=0)return l[i]}return l[l.length-1]};
 const out=[];const own=pickW(TR_POOL[g]||[]);if(own)out.push(own);
 const others=Object.keys(TR_POOL).filter(k=>k!==g&&!fgOf(w).includes(k));
 for(let i=0;i<others.length&&out.length<2;i++){const k=others[Math.floor(r()*others.length)];const t=pickW(TR_POOL[k].filter(x=>!out.includes(x)));if(t)out.push(t)}
 const u=pickW(TR_UTIL.filter(x=>!out.includes(x)));if(u)out.push(u);
 while(out.length<3){const t=pickW(Object.keys(TRAITS).filter(x=>!out.includes(x)));if(!t)break;out.push(t)}
 return out}
const trSlotsFor=w=>1+TR_TIERS.filter(x=>(w.pop||0)>=x).length;
window.trSlotsFor=trSlotsFor;
/* everyone off your roster (and new-game rosters) picks for themselves: usually their own group, sometimes another
   group or an all-rounder — dealt fresh each game */
const TR_AI_W=[.55,.25,.2];
function trAiPick(w,slot){slot=slot||(w.tr||[]).length+1;let o=trDealOpts(w,slot);
 /* a name this big has something better than Bronze by now (Violent wrestlers have no Silver or Gold of their own) */
 if((w.tr||[]).every(t=>trTierOf(w,t)===1)){const b=o.filter(t=>trTierOf(w,t)>1);if(b.length)o=b}if(!o.length)return null;const r=seeded((S&&S.seed||'')+'|trai|'+w.id+'|'+slot)();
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
 /* v940: slots for the GM's own picks. A v939 save that had earned a pick starts with one ambition fulfilled; goals already running stay */
 st.trP=st.trP||{};for(const b in st.trP){const p=st.trP[b];if(p.f==null)st.trP[b]={f:p.ev?1:0}}Object.values(st.w).forEach(w=>{if(w.tg)delete w.tg.b});
 if(st.trv)return;Object.values(st.w).forEach(w=>{if(!Array.isArray(w.tr))return;const s=trStart(w);if(!w.tr.includes(s))w.tr=[s].concat(w.tr.filter(x=>!trClash(x,[s])))});st.trv=1}
window.trMigrate=trMigrate;
/* ===================== TRAIT GOALS =====================
   Players know these as ambitions, whoever set them; the code calls one a goal.
   A trait is earned on purpose: the GM picks what a wrestler goes for (w.tg, one a wrestler, up to TR_CHASE a show) and only that goal
   counts. Dropping a goal banks its progress in w.tp[trait] for when it's picked again (a streak isn't banked).
   Who comes to the office about one is decided by TRAIT MOMENTS below (w.trE).
   w.tg is the goal a wrestler is working on: {t: the trait, n / need: the main count, x / xn: a second count some goals have,
   at: the week it was picked, co: a coach already helped, seen: feuds already counted, p: tag wins by partner, c: a coach's head start,
   wk: the last week they worked}. Counts come from applyMatch, applyPromo, bumpHeat, endFeud and arcFinish as a show airs
   (every show's wrestlers, so a league counts them all on the device that airs the week); trTick after the show hands out what's
   been earned. Tiers follow what a trait adds over a season to a wrestler who's used for it, counted in match stars (tools/
   trait-chase.py measures how long each takes): gold about 2-5 (a promo star is worth two thirds of a match star, a Crowd Favorite's hook
   about two thirds of a star a night), silver 1-2, bronze under 1 (tools/trait-worth.py
   measures it). A trait from another crowd is one tier up only when it softens a clash that wrestler has (trSoft): that's worth
   about a tenth of a star a match, and without a clash to soften it's worth nothing extra. */
const TR_TIER={mouth:3,crowd:3,tag:3,dare:3,show:3,hilite:2,ringg:2,under:2,bigm:2,story:3,work:2,heatm:2,monster:2,subs:2,suplex:1,hard:1,bleed:1,dirty:1,power:1,iron:1,mouse:1};
const TR_TN=['','🥉 Bronze','🥈 Silver','🥇 Gold'];
const TR_DOOR_AT=3,TR_LESS=8,TR_MORE=10,TR_ROUGH=1.5;
/* does this trait soften a clash the wrestler's own style has? The same rule as grpVal: Technical, Chaotic and Beefy wrestlers have a
   clash to soften; Violent and Flippy ones have none */
function trSoft(w,t){const g=trGroupOf(t);if(!g||!w)return false;const own=fgOf(w).map(x=>x==='und'?trLean(w):x);if(own.includes(g)||trLean(w)===g)return false;
 return Object.keys(GRP_M).some(y=>y!=='cas'&&own.every(x=>grpPair(x,y)<0)&&grpPair(g,y)>=5)}
function trTierOf(w,t){return Math.min(3,(TR_TIER[t]||2)+(trSoft(w,t)?1:0))}
window.trTierOf=trTierOf;
const trHeatAt=()=>typeof FEUD_PAY==='number'?FEUD_PAY:45;
const trStips=t=>Object.keys(TRAITS[t].sb||{}).filter(k=>STIPS[k]&&!STIPS[k].fd);
const orList=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' or '+l[l.length-1];
const trFoes=(m,id)=>m.sides.filter(s=>!s.includes(id)).flat();
const trMulti=m=>['triple','four','gauntlet'].includes(m.type)||isSp(m);
const trMates=(w,f)=>ownList(w.own).filter(o=>o.id!==w.id&&o.g===w.g&&!o.retd&&f(o)).length;
/* need: how many, by tier. txt(g): the goal in words. m(w,m,c): what a match adds (c: ppv, main, won, and st: everyone's Ring and
   popularity before it). p: what leading a promo adds. ok: whether they can do it on this roster */
const trStipGoal=t=>({need:[0,2,3,5],txt:g=>`Work ${g.need} matches in a stipulation they thrive in: ${orList(trStips(t).map(k=>STIPS[k].n))}`,m:(w,m)=>!isSq(m)&&trStips(t).includes(stipKey(m))?1:0});
/* the opponents these two goals ask for, fixed the day the goal is picked: the wrestler's own rise can't move it out of reach. If
   the roster changes until fewer than two opponents qualify, the bar moves to where two do (trEase) */
const trBar=(w,t)=>t==='under'?Math.ceil(w.pop+TR_MORE):Math.floor(w.ring-TR_LESS);
function trEase(w){const g=w.tg;if(!g||g.bar==null)return;const u=g.t==='under',v=ownList(w.own).filter(o=>o.id!==w.id&&o.g===w.g&&!o.retd).map(o=>u?o.pop:o.ring).sort((a,b)=>u?b-a:a-b);
 if(v.length>=2)g.bar=u?Math.min(g.bar,Math.floor(v[1])):Math.max(g.bar,Math.ceil(v[1]))}
const TRG={
 mouth:{need:[0,12,12,12],xn:4,once:1,txt:g=>`Lead a promo on ${g.need} shows, ${g.xn} of them against someone they have ${trHeatAt()}+ heat with`,p:()=>1,px:(w,p)=>p.b&&heatOf(w.id,p.b)>=trHeatAt()?1:0,xt:'in a hot feud'},
 bigm:{need:[0,3,3,3],txt:g=>`Win at ${g.need} PPVs in a row (sitting one out doesn't break it)`,once:1,m:(w,m,c,g)=>!c.ppv||isSq(m)||m.nc?0:c.won?1:-(g.n||0)},
 show:{need:[0,8,8,8],xn:1,txt:g=>`Wrestle in the main event of ${g.need} shows, at least ${g.xn} of them a PPV`,once:1,m:(w,m,c)=>c.main?1:0,mx:(w,m,c)=>c.main&&c.ppv?1:0,xt:'on a PPV'},
 dare:{need:[0,7,7,7],txt:g=>`Work ${g.need} multi-person matches (three sides or more), or matches in ${orList(Object.keys(STIPS).filter(k=>STIPS[k].dare&&!STIPS[k].fd).map(k=>STIPS[k].n))}`,m:(w,m)=>!isSq(m)&&(trMulti(m)||(STIPS[stipKey(m)]||{}).dare)?1:0},
 work:{need:[0,6,6,6],txt:g=>`Wrestle on ${g.need} shows in a row (time out injured doesn't break it)`,row:1},
 tag:{need:[0,6,6,6],txt:g=>`Win ${g.need} tag matches with the same partner`,tag:1},
 ringg:{need:[0,5,5,6],txt:g=>g.bar!=null?`Work ${g.need} matches against someone at ${g.bar} In-ring or lower`:`Work ${g.need} matches against someone ${TR_LESS}+ lower In-ring`,ok:w=>trMates(w,o=>o.ring<=trBar(w,'ringg'))>=3,m:(w,m,c,g)=>!isSq(m)&&trFoes(m,w.id).some(id=>c.st[id]&&c.st[id].r<=(g.bar!=null?g.bar:c.st[w.id].r-TR_LESS))?1:0},
 under:{need:[0,4,4,4],txt:g=>g.bar!=null?`Beat someone with ${g.bar}+ popularity ${g.need} times`:`Beat someone ${TR_MORE}+ more popular ${g.need} times`,ok:w=>trMates(w,o=>o.pop>=trBar(w,'under'))>=3,m:(w,m,c,g)=>c.won&&trFoes(m,w.id).some(id=>c.st[id]&&c.st[id].p>=(g.bar!=null?g.bar:c.st[w.id].p+TR_MORE))?1:0},
 story:{need:[0,6,6,6],xn:2,txt:g=>`Finish ${g.xn} stories (an arc's payoff or a settled feud) and work ${g.need} matches`,m:(w,m)=>isSq(m)?0:1,xt:'stories finished'},
 hilite:Object.assign(trStipGoal('hilite'),{need:[0,4,4,4]}),
 mouse:{need:[0,4,5,6],txt:g=>`Work ${g.need} singles or tag matches with no stipulation against a Flippy or Technical wrestler`,ok:w=>trMates(w,trQuick)>=3,m:(w,m)=>trPlain(m)&&trFoes(m,w.id).some(id=>S.w[id]&&trQuick(S.w[id]))?1:0},
 heatm:{need:[0,2,3,4],txt:g=>`Take ${g.need} feuds to ${trHeatAt()} heat`,heat:1},
 crowd:{need:[0,9,9,9],txt:g=>`Win ${g.need} matches as a face`,ok:w=>w.al==='f',m:(w,m,c)=>c.won&&w.al==='f'&&!isSq(m)?1:0},
 iron:{need:[0,4,4,4],txt:g=>`Work ${g.need} matches in a rough stipulation (No DQ, a Street Fight, Tables, anything as hard on the body)`,m:(w,m)=>!isSq(m)&&(STIPS[stipKey(m)]||{}).inj>=TR_ROUGH?1:0},
 monster:{need:[0,2,3,5],txt:g=>`Win ${g.need} squash matches`,m:(w,m,c)=>isSq(m)&&c.won?1:0}};
['subs','suplex','hard','bleed','dirty','power'].forEach(t=>TRG[t]=trStipGoal(t));TRG.subs.need=[0,3,5,7];TRG.dirty.need=[0,3,4,6];/* its stipulations are the everyday ones */
window.TRG=TRG;
const trGoalNew=(w,t)=>{const G=TRG[t],g={t,n:0,need:G.need[trTierOf(w,t)],at:AW()};if(t==='under'||t==='ringg')g.bar=trBar(w,t);if(G.xn){g.x=0;g.xn=G.xn}
 /* a feud that's already this hot isn't the wrestler's work */
 if(G.heat)g.seen=Object.keys(S.heat||{}).filter(k=>S.heat[k]>=trHeatAt()&&k.split('|').includes(w.id));return g};
const trGoalTxt=g=>TRG[g.t].txt(g);
const trDone=g=>g.n>=g.need&&(g.x||0)>=(g.xn||0);
const trLeftTxt=g=>`${Math.min(g.n,g.need)} of ${g.need}${g.xn?` · ${Math.min(g.x||0,g.xn)} of ${g.xn} ${TRG[g.t].xt}`:''}`;
/* the three to choose from: a bronze, a silver and a gold when they have one of each, most in character first. Each trait's draw is
   its own seeded roll, so the choice holds still while the roster around them changes */
/* every trait they could still earn, and how far along each one is (0 to 1) */
const trCould=w=>{const have=w.tr||[];return Object.keys(TRAITS).filter(t=>TRG[t]&&!have.includes(t)&&!trClash(t,have)&&trOkFor(w,t))};
const trAll=w=>trCould(w).filter(t=>t===w.trQ||!TRG[t].ok||!w.own||TRG[t].ok(w));
const trNeed=(w,t)=>TRG[t].need[trTierOf(w,t)];
const trFrac=(w,t)=>{const g=trPeek(w,t);return (Math.min(g.n,g.need)+Math.min(g.x||0,g.xn||0))/(g.need+(g.xn||0))};
/* the goal as it would start today: banked progress, or what they've really done lately when a fresh moment points here (trHead),
   whichever is further along */
const trPeek=(w,t)=>{const g=trGoalNew(w,t),b=t!=='work'&&w.tp&&w.tp[t];if(b){['x','p','seen','c','co','lw','hw'].forEach(k=>{if(b[k]!=null)g[k]=b[k]});g.n=b.n||0}
 const h=trHead(w,t);if(h){g.n=Math.max(g.n,h.n);if(g.xn)g.x=Math.max(g.x||0,h.x);if(h.p){g.p=Object.assign({},g.p);for(const o in h.p)g.p[o]=Math.max(g.p[o]||0,h.p[o])}
  /* the feuds just counted can't count again */if(TRG[t].heat)g.seen=[...new Set((g.seen||[]).concat(trGoalNew(w,t).seen))]}g.n0=g.n+(g.x||0);return g};
/* the three on offer: a bronze, a silver and a gold when they have one of each. The trait their moment points to takes its own
   tier; the rest are the most in character, with a small seeded roll so two alike wrestlers don't always ask for the same thing */
function trOptions(w,slot){const e=trHot(w),own=fgOf(w);
 const l=trAll(w)
  .map(t=>({t,k:trTierOf(w,t),v:(e&&e.t===t?99:0)+trFit(w,t)+(own.includes(trGroupOf(t))?1.5:0)+2*trFrac(w,t)+seeded((S&&S.seed||'')+'|trg|'+w.id+'|'+slot+'|'+t)()})).sort((a,b)=>b.v-a.v);
 const out=[];[1,2,3].forEach(k=>{const x=l.find(o=>o.k===k);if(x)out.push(x)});
 [2,3,1].forEach(k=>l.filter(o=>o.k===k).forEach(o=>{if(out.length<3&&!out.includes(o))out.push(o)}));
 return out.sort((a,b)=>a.k-b.k).map(o=>o.t)}
window.trOptions=trOptions;
const trOpen=w=>!!w&&Array.isArray(w.tr)&&w.tr.length<TR_SLOTS&&!w.tg;
const trChasing=b=>ownList(b).filter(w=>w.tg);
/* the slots: TR_VIS for the goals wrestlers bring to the office (w.tg.v), and on top the GM's own picks, for anyone at any time:
   one from season two, and one more, whenever it comes, once TR_AMB ambitions of either kind are fulfilled. S.trP[brand]={f: fulfilled, at: the week
   that opened the slot}. A goal over its side's limit (an older save) just runs on */
const trPk=b=>(S.trP||{})[b]||{f:0};
const trOwnCap=b=>(seasonNo()>=2?1:0)+(trPk(b||'p').f>=TR_AMB?1:0);
const trCap=(b,v)=>v?TR_VIS:trOwnCap(b);
const trUsed=(b,v)=>trChasing(b).filter(w=>!!w.tg.v===!!v).length;
const trRoom=(b,v)=>trCap(b,v)-trUsed(b,v);
/* an ambition fulfilled: true when it opens the slot */
function trFulfil(b){S.trP=S.trP||{};const p=S.trP[b]=S.trP[b]||{f:0};p.f++;if(p.f!==TR_AMB)return false;p.at=AW();return true}
window.trPk=trPk;window.trOwnCap=trOwnCap;window.TR_AMB=TR_AMB;window.TR_VIS=TR_VIS;
window.trChasing=trChasing;window.trRoom=trRoom;
/* v: from an office visit. Backing someone while their moment is fresh lifts their morale, more at a crossroads */
function trGoalSet(w,t,v){if(!w||!trOpen(w)||!TRG[t]||trRoom(w.own,v)<=0)return false;const e=trHot(w);if(e)mor(w,e.t?2:5);w.tg=trPeek(w,t);if(v)w.tg.v=1;if(w.tp)delete w.tp[t];delete w.trE;return true}
/* drop the goal: the progress is banked, except a streak */
function trUntrack(w){const g=w&&w.tg;if(!g)return;if(g.t==='work'||g.t==='bigm'){delete w.tg;return}const b={n:g.n};['x','p','seen','c','co','lw','hw'].forEach(k=>{if(g[k]!=null)b[k]=g[k]});(w.tp=w.tp||{})[g.t]=b;delete w.tg}
window.trUntrack=trUntrack;
window.trGoalStart=trGoalSet;

/* ---- counting: a show airs ---- */
const trSnap=m=>{const st={};m.sides.flat().forEach(id=>{const w=S.w[id];if(w)st[id]={r:w.ring,p:w.pop}});return st};
/* what a match adds to a goal: [main count, second count] */
function trMatchAdd(w,m,c,t,g){const G=TRG[t];if(!G)return [0,0];if(G.once&&g.lw===AW())return [0,0];return [G.m?G.m(w,m,c,g):0,G.mx?G.mx(w,m,c,g):0]}
/* run f(goal, trait) on the goal a wrestler is going for */
function trEach(w,f){if(w&&w.own&&Array.isArray(w.tr)&&w.tg&&TRG[w.tg.t])f(w.tg,w.tg.t)}
const trWon=(m,id)=>!m.nc&&(m.sides[m.winner]||[]).includes(id);
/* what each wrestler has really done lately toward every trait they don't have, goal or no goal: w.trL[trait]=[[week, main count, second
   count, partner or opponent]...]. It earns nothing by itself; it's where a breakthrough's head start comes from (trHead). Kept
   TR_BACK weeks before a moment, for as long as one stays fresh */
const TR_BACK=6;
const trLogs=w=>!!w&&!!w.own&&Array.isArray(w.tr)&&w.tr.length<TR_SLOTS;
function trLog(w,t,n,x,o){if(!trLogs(w)||w.tr.includes(t)||!(n||x))return;const L=w.trL=w.trL||{};
 if(n<0){delete L[t];return}/* a streak broke */
 const l=L[t]=L[t]||[],now=AW(),e=TRG[t].once&&l.find(z=>z[0]===now);
 if(e){e[1]=Math.max(e[1],n);e[2]=Math.max(e[2]||0,x||0)}else l.push(o?[now,n,x||0,o]:x?[now,n,x]:[now,n])}
function trLogMatch(w,m,c){if(!trLogs(w))return;Object.keys(TRG).forEach(t=>{if(w.tr.includes(t))return;
 if(TRG[t].tag){const s=m.sides.find(x=>x.includes(w.id));if(s.length>1&&c.won)s.forEach(o=>{if(o!==w.id)trLog(w,t,1,0,o)});return}
 const [n,x]=trMatchAdd(w,m,c,t,{n:1});trLog(w,t,n,x)})}
function trLogTrim(w){if(!w.trL)return;const from=AW()-TR_BACK-TR_HOT;if(!trLogs(w)){delete w.trL;return}
 for(const t in w.trL){const l=w.trL[t].filter(z=>z[0]>=from);if(l.length&&!w.tr.includes(t))w.trL[t]=l;else delete w.trL[t]}
 if(!Object.keys(w.trL).length)delete w.trL}
hookStep('applyMatch','traits: goals',{before(c,m){try{c.st=trSnap(m);const T=m.title&&S.titles[m.title];if(T&&T.holders.length)c.belt={t:T,h:T.holders.slice(),wk:T.won!=null?AW()-T.won:0}}catch(e){}},after(c,r,m,res,ctx){try{if(!c.st)return;ctx=ctx||{};trMatchMoments(m,res,ctx,c);
 m.sides.flat().forEach(id=>{const w=S.w[id];if(!w)return;w.trWk=w.trTv=AW();const mc={ppv:!!ctx.ppv,main:ctx.pos==='me',won:trWon(m,id),st:c.st,stars:res&&res.stars||0};trLogMatch(w,m,mc);trEach(w,(g,t)=>{
  if(TRG[t].tag){const s=m.sides.find(x=>x.includes(id));if(s.length>1&&trWon(m,id)){g.p=g.p||{};s.forEach(o=>{if(o!==id)g.p[o]=(g.p[o]||0)+1});g.n=(g.c||0)+Math.max(...Object.values(g.p))}return}
  const [n,x]=trMatchAdd(w,m,mc,t,g);if(n&&TRG[t].got)TRG[t].got(w,m,mc,g);if(n||x){g.n+=n;if(TRG[t].xn)g.x=(g.x||0)+x;g.lw=AW()}})})}catch(e){console.warn('trait goals',e)}}});
hookStep('applyPromo','traits: goals',{after(c,r,p){try{const w=p&&p.res&&S.w[p.a];if(!w)return;[p.a,p.b].forEach(id=>{if(S.w[id])S.w[id].trTv=AW()});if(p.b&&S.w[p.b]&&p.res.stars>=TR_GREAT&&heatOf(p.a,p.b)>=trHeatAt())trMoment(w,'promo','mouth',2,{o:p.b});trLog(w,'mouth',1,TRG.mouth.px(w,p));trEach(w,(g,t)=>{const G=TRG[t];if(!G.p)return;const hot=G.px?G.px(w,p):0;if(g.lw!==AW()){g.n+=G.p(w,p);g.lw=AW()}if(hot&&g.hw!==AW()){g.x=(g.x||0)+hot;g.hw=AW()}})}catch(e){console.warn('trait goals',e)}}});
hookStep('bumpHeat','traits: goals',{before(c,a,b){c.h=S.heat[key(a,b)]||0},after(c,r,a,b){try{const k=key(a,b);if((S.heat[k]||0)<trHeatAt())return;
 if(c.h<trHeatAt())[[a,b],[b,a]].forEach(([x,y])=>{trLog(S.w[x],'heatm',1,0,y);if(S.w[x]&&trFit(S.w[x],'heatm')>=2)trMoment(S.w[x],'heat','heatm',1.2,{o:y})});[a,b].forEach(id=>trEach(S.w[id],(g,t)=>{if(!TRG[t].heat||(g.seen||[]).includes(k))return;(g.seen=g.seen||[]).push(k);g.n++}))}catch(e){console.warn('trait goals',e)}}});
const trStory=ids=>ids.forEach((id,i)=>{if(id&&S.w[id]){trEach(S.w[id],(g,t)=>{if(t==='story')g.x=(g.x||0)+1});trLog(S.w[id],'story',0,1);trMoment(S.w[id],'story','story',2,{o:ids[1-i]})}});
hookStep('endFeud','traits: goals',{after(c,r,k,how,ic){try{if(ic==='💥')trStory(k.split('|'))}catch(e){console.warn('trait goals',e)}}});
window.trStory=trStory;/* an arc's payoff counts too: arcFinish (arcs.js) calls it */
/* after the show: streaks and crossroads, then whoever got there has their trait */
function trTick(out){const notes=out&&out.notes||[],mine=[];
 Object.values(S.w).forEach(w=>{trEach(w,(g,t)=>{if(TRG[t].row){if(w.trWk===AW())g.n++;else if(!w.inj)g.n=0}});const g=w.tg;
  if(g&&(!w.own||!TRG[g.t]||(w.tr||[]).includes(g.t))){if(w.own||!TRG[g.t])delete w.tg}else if(g)trEase(w);
  if(!w.own||!Array.isArray(w.tr))return;trTickMoments(w);trLogTrim(w);
  /* the goal always lands once it's met, even if an arc filled the last slot first */
  if(w.tg&&trDone(w.tg)&&trCould(w).includes(w.tg.t)){const t=w.tg.t;delete w.tg;trAdd(w,t);mor(w,4);S.trN=(S.trN||0)+1;const T=`${TRAITS[t].i} ${TRAITS[t].n}`,n=`✨ ${w.name} fulfilled an ambition: ${T}.`;news(n);
   let more='';if(typeof starAdd==='function')starAdd(w,'g');const open=trFulfil(w.own),f=trPk(w.own).f;if(w.own==='p'&&!ON())more=open?` That's ${TR_AMB} ambitions, so you've opened ${trOwnCap()>1?'a second slot':'a slot'} for your own pick.`:f<TR_AMB?` ${f} of ${TR_AMB} toward ${trSlotN()} for your own pick.`:'';
   if(w.own==='p'||ON())notes.push(n+more)}
  /* a trait that rules the goal out ends the goal */
  if(w.tg&&trClash(w.tg.t,w.tr))delete w.tg;
  const q=w.tg;if(q){if(w.own==='p'&&!ON()&&(q.sn!==q.n||(q.sx||0)!==(q.x||0)))mine.push(`${w.name}'s ${TRAITS[q.t].n} ${trLeftTxt(q)}`);q.sn=q.n;q.sx=q.x||0}});
 if(mine.length)notes.push(`🎯 Ambitions: ${mine.join('; ')}.`)}
window.trTick=trTick;

/* ---- the rival works on goals under the same rules: its own pick, its own visits, the same counts ---- */
const TR_STALL=8;
/* the trait worth the most for the weeks it would take: about how long each goal runs for this wrestler, the way a show gets booked */
function trAiGoal(w,l){const star=w.pop>=75,team=(S.teams||[]).some(x=>x.type==='team'&&x.m.includes(w.id)),face=w.al==='f';
 const wks=t=>({show:star?14:60,bigm:star?9:15,mouth:w.mic>=80?22:45,work:20,crowd:face?14:99,under:9,story:typeof arcIn==='function'&&arcIn(w.id)?8:16,heatm:16,ringg:9,tag:team?14:60,dare:14,iron:6,monster:40}[t]||TRG[t].need[trTierOf(w,t)]*2);
 let b=null,bv=-1;(l||trAll(w)).forEach(t=>{const v=trTierOf(w,t)/(wks(t)*Math.max(.15,1-trFrac(w,t)))*(t===w.tgX?.1:1);if(v>bv){bv=v;b=t}});return b}
/* a goal that has gone nowhere gives up its place */
function trStall(b){trChasing(b).forEach(w=>{const g=w.tg;if(AW()-g.at>=TR_STALL&&g.n+(g.x||0)-(g.n0||0)<(AW()-g.at)/6){w.tgX=g.t;trUntrack(w)}})}
window.trStall=trStall;
function trAuto(){if(!S||!S.w||ON())return;const l=ownList('ai');trStall('ai');
 const v=trDoor('ai');if(v){const t=trAiGoal(v,trOptions(v,v.tr.length+1));if(t&&trGoalSet(v,t,1))v.tgW=AW()}
 l.filter(w=>trOpen(w)&&!w.inj&&!w.retd).sort((a,b)=>b.pop-a.pop).forEach(w=>{if(trRoom('ai')>0){const t=trAiGoal(w);if(t)trGoalSet(w,t)}})}
window.trAuto=trAuto;window.trAiGoal=trAiGoal;
/* booking for a goal the way a GM would: at most one wrestler working on a goal is brought onto a TV card in an ordinary match,
   wrestlers already on it get the stipulation or the win their goal asks for. Everything is paid for and rated like any booking.
   Nobody is swapped out of a match that means something already (a title, a feud, a tournament, a promise, a run-in).
   The rival's cards and the balance bot (tools/balance-sim.js) use it. */
function trBookFor(b,card,show){const ppv=!!show.ppv;const story=m=>b==='ai'&&typeof aiProgs==='function'&&aiProgs().some(p=>inMatch(m,p.a,p.b));const plain=sl=>sl&&sl.k==='match'&&sl.d&&sl.d.type==='singles'&&sl.d.stip==='std'&&!sl.d.title&&!sl.d.tour&&!sl.d.ri&&!sl.d.arc&&!promiseOf(sl.d)&&heatOf(sl.d.sides[0][0],sl.d.sides[1][0])<20&&!story(sl.d)&&sl.d.sides.flat().every(id=>S.w[id]);
 const on=id=>card.some(sl=>sl&&sl.d&&(sl.d.sides?sl.d.sides.flat().includes(id):sl.d.a===id||sl.d.b===id));const arc=id=>typeof arcIn==='function'&&arcIn(id);
 const want=w=>{const t=w.tg.t;return t==='iron'?Object.keys(STIPS).filter(k=>STIPS[k].inj>=TR_ROUGH):t==='dare'?Object.keys(STIPS).filter(k=>STIPS[k].dare):TR_STIPD.includes(t)&&t!=='monster'?trStips(t):null};
 const winner=t=>['crowd','under','bigm'].includes(t);const l=trChasing(b).filter(w=>TRG[w.tg.t]&&!w.inj);
 if(!ppv){const off=l.filter(w=>!on(w.id)&&!arc(w.id)&&w.fat<=FAT_OK&&(want(w)||winner(w.tg.t)&&w.tg.t!=='bigm'||['work','ringg','story','mouse'].includes(w.tg.t))).sort((x,y)=>y.tg.n/y.tg.need-x.tg.n/x.tg.need);
  off.some(w=>{for(const sl of card.filter(plain)){const m=sl.d,i=S.w[m.sides[0][0]].pop<=S.w[m.sides[1][0]].pop?0:1,out=m.sides[i][0],o=S.w[m.sides[1-i][0]];
   if(S.w[out].g!==w.g||o.g!==w.g||S.w[out].tg||arc(out)||arc(o.id)||inTeam(w.id,o.id)||recentMeets(w.id,o.id).length||typeof rvPlanned==='function'&&b==='ai'&&(rvPlanned(w.id,o.id)||rvPlanned(out,o.id)))continue;
   if(w.tg.t==='mouse'&&!trQuick(o))continue;if(w.tg.t==='under'&&o.pop<(w.tg.bar!=null?w.tg.bar:w.pop+TR_MORE)||w.tg.t==='ringg'&&o.ring>(w.tg.bar!=null?w.tg.bar:w.ring-TR_LESS))continue;m.sides[i]=[w.id];return true}return false})}
 /* a stipulation can go on any ordinary match, a title or a tag included */
 const open=sl=>sl&&sl.k==='match'&&sl.d&&sl.d.sides&&['singles','tag','trios'].includes(sl.d.type)&&sl.d.stip==='std'&&!sl.d.tour&&!sl.d.arc&&!story(sl.d)&&!promiseOf(sl.d);
 let n=0;l.forEach(w=>{const at=card.find(x=>open(x)&&x.d.sides.flat().includes(w.id)),ks=want(w);
  if(at&&ks&&n<(ppv?2:1)){const m=at.d;const k=ks.filter(k=>k!=='bng'&&!STIPS[k].fd&&stipOk(k,m.type,ppv,m)&&stipPrice(k,b)<=(S.money[b]||0)/8&&(typeof bgLeft!=='function'||stipPrice(k,b)<=bgLeft(b,card,{noProd:true}))).sort((x,y)=>STIPS[x].f-STIPS[y].f||STIPS[x].c-STIPS[y].c)[0];if(k){m.stip=k;n++}}
  const sl=plain(at)||at&&at.d.type==='singles'&&!at.d.title&&heatOf(...at.d.sides.flat())<20?at:null;if(!sl)return;const m=sl.d;
  if(winner(w.tg.t)&&(w.tg.t!=='bigm'||ppv)){const i=m.sides.findIndex(s=>s.includes(w.id));const o=S.w[m.sides[1-i][0]];if(o.pop-w.pop<25||w.tg.t==='under'){m.winner=i;if(finWhy(m,m.fin||'clean'))m.fin='clean'}}});
 return card}
window.trBookFor=trBookFor;
hookStep('autoBook','traits: the rival books for its goals',{after(c,card,brand,show){if(brand==='ai'&&!ON()&&Array.isArray(card)&&show&&S.phase==='season')try{trBookFor('ai',card,show)}catch(e){console.warn('trait goals rival',e)}return card}});
hookStep('airPair','traits: goals earned',{after(c,out){try{trTick(out)}catch(e){console.warn('traits',e)}try{trAuto()}catch(e){console.warn('traits rival',e)}}});

/* ---- does tonight's card move a goal along? (the goals list on Book) ---- */
function trTonight(w){const g=w.tg,G=g&&TRG[g.t],c=S.card&&S.card.p||[],sh=curShow();if(!G)return false;const ms=c.filter(sl=>sl&&sl.k==='match'&&sl.d&&sl.d.sides&&sl.d.sides.every(s=>s.length&&s.every(id=>S.w[id])));const last=ms.length>=3?ms[ms.length-1]:null;
 for(const sl of c){const d=sl&&sl.d;if(!d)continue;if(sl.k==='promo'){if(G.p&&d.a===w.id&&(g.n<g.need||G.px&&G.px(w,d)))return true;continue}
  if(!ms.includes(sl)||!d.sides.flat().includes(w.id))continue;if(G.row)return true;
  if(G.tag){const s=d.sides.find(x=>x.includes(w.id));if(s.length>1&&trWon(d,w.id))return true;continue}
  const a=trMatchAdd(w,d,{ppv:!!sh.ppv,main:sl===last,won:trWon(d,w.id),st:trSnap(d)},g.t,g);if(a[0]&&g.n<g.need||a[1]&&g.x<g.xn)return true}return false}
/* one short line a goal: the count is beside it, the full goal is on the profile a tap opens */
const TR_SHORT={mouth:'Lead promos',bigm:'Win at PPVs in a row',show:'Main event',dare:'Three sides or more, ladders or tables',work:'Wrestle every show',tag:'Win tags with one partner',story:'Work matches, finish stories',heatm:'Heat up feuds',crowd:'Win as a face',iron:'Rough stipulations',monster:'Win squashes',mouse:'Plain matches with Flippy or Technical'};
/* shorter still, for a wrestler card's tab */
const TR_CARD={dare:'Multi-person or wild match',work:'Wrestle tonight',tag:'Win a tag',story:'Work a match',heatm:'Heat up a feud',iron:'Rough stipulation',monster:'Win a squash',bigm:'Win tonight',mouth:'Lead a promo',mouse:'Flippy or Technical foe'};
const trGoalShort=g=>g.t==='ringg'?(g.bar!=null?`Opponents at ${g.bar} In-ring or lower`:`Opponents ${TR_LESS}+ lower In-ring`):g.t==='under'?(g.bar!=null?`Beat someone with ${g.bar}+ popularity`:`Beat someone ${TR_MORE}+ more popular`):TR_SHORT[g.t]||trStips(g.t).map(k=>STIPS[k].n).join(', ');
function trGoalRows(){if(!S||S.phase!=='season')return [];const pick=[];
 /* an open pick of your own leads, with who has a head start waiting */
 if(trGoalLink()&&trRoom('p')>0&&trFreeL().length){const h=trFreeL().filter(w=>trHot(w)),c=trOwnCap();pick.push({i:'🎯',t:c>1?'Your picks':'Your pick',sub:h.length?`Something just happened: ${h.slice(0,2).map(w=>w.name).join(', ')}${h.length>2?` and ${h.length-2} more`:''}`:'Give anyone an ambition',right:`${trUsed('p')} of ${c}`,small:trPickNew()?'New':'',good:!!trPickNew(),on:'trFree()',cls:'trpick'})}
 return pick.concat(trChasing('p').filter(w=>TRG[w.tg.t]).sort((a,b)=>(a.tg.v||0)-(b.tg.v||0)).map(w=>{const g=w.tg,T=TRAITS[g.t];let on=false;try{on=trTonight(w)}catch(e){}
 return {i:T.i,t:T.n,who:w.name,tr:g.t,later:!on&&(!!w.inj||!curShow().ppv&&(g.t==='bigm'||g.t==='show'&&g.n>=g.need)),sub:trGoalShort(g),right:`${Math.min(g.n,g.need)}/${g.need}`,small:on?'✓ Tonight':g.xn?`${Math.min(g.x||0,g.xn)}/${g.xn} ${TRG[g.t].xt}`:'',good:on,on:`showW('${w.id}')`}}))}
window.trGoalRows=trGoalRows;
/* who could take a trait goal today, anyone with a head start first; the goals list's link; and the sheet it opens */
const trNear=w=>trAll(w).map(t=>({t,f:trFrac(w,t)})).sort((a,b)=>b.f-a.f||trTierOf(w,b.t)-trTierOf(w,a.t));
const trFreeL=()=>ownList('p').filter(w=>trOpen(w)&&!w.inj&&!w.retd).map(w=>[w,(trNear(w)[0]||{f:0}).f,trHot(w)?1:0]).sort((a,b)=>b[2]-a[2]||b[1]-a[1]||b[0].pop-a[0].pop).map(x=>x[0]);
function trGoalLink(){if(!S||S.phase!=='season'||S.camp&&S.camp.st==='on')return '';return trChasing('p').length||trRoom('p')>0&&trFreeL().length?'Ambitions':''}
window.trGoalLink=trGoalLink;
window.trFree=function(){if(typeof mpLocked==='function'&&mpLocked())return;const run=trChasing('p').filter(w=>TRG[w.tg.t]),l=trRoom('p')>0?trFreeL():[],hot=l.filter(w=>trHot(w)),rest=l.filter(w=>!trHot(w));
 const goal=w=>`<div class="pf-row pf-tr"><span class="pf-l">${TRAITS[w.tg.t].i} <b>${TRAITS[w.tg.t].n}</b></span><div class="pf-s"><b>${esc(w.name)}</b> · ${esc(trGoalTxt(w.tg))}. <b>${esc(trLeftTxt(w.tg))}</b><div style="margin-top:6px"><button class="chip" onclick="trGoalDrop('${w.id}',1)">Drop the ambition</button></div></div></div>`;
 const sec=v=>{const r=run.filter(w=>!!w.tg.v===v),c=trCap('p',v);
  if(v)return `<div class="h small mt">From your wrestlers: ${r.length} of ${c}</div>${r.map(goal).join('')}<p class="muted">${r.length>=c?`These slots are full, so nobody else will come to your office with an ambition until one is fulfilled or dropped.`:'They bring these to your office after a big night or a rough patch.'}</p>`;
  return (c||r.length?`<div class="h small mt">${c>1?'Your picks':'Your pick'}: ${c?`${r.length} of ${c}`:r.length}</div>${r.map(goal).join('')}`:'')};
 const lock=trPk('p').f<TR_AMB?`<div class="pf-row pf-tr pf-lock"><span class="pf-l">🔒 <b>${trOwnCap()?'Your second pick':'Your pick'}</b></span><div class="pf-s">${esc(trLockTxt())}</div></div>`:'';
 openModal(`<div class="h mhd mt">🎯 Ambitions</div>${trOwnCap()?'':sec(true)+lock}
 ${sec(false)}${hot.length?`<div class="h small mt">Something just happened</div>${hot.map(w=>{const e=trEv(w);return `<button class="choice" onclick="trGoalOpen('${w.id}',1)"><span class="key"><span>🔥</span></span><div><b>${esc(w.name)}</b><div class="muted tiny">${esc(e.t)} · <b style="color:var(--gold2)">${esc(e.g)}</b> · ${e.left}</div></div></button>`}).join('')}`:''}
 ${rest.length?`<div class="h small mt">${hot.length?'Everyone else':'Pick a wrestler'}</div><div class="cgrid">${rest.map(w=>{const n=trNear(w)[0],g=n&&n.f?trPeek(w,n.t):null;return wcard(w,{info:g?`${TRAITS[n.t].n} ${g.n+(g.x||0)}/${g.need+(g.xn||0)}`:'',on:`trGoalOpen('${w.id}',1)`})}).join('')}</div>`:''}
 ${trOwnCap()?lock+sec(true):''}<button class="btn ghost" onclick="closeModal()">Done</button>`)};
/* the booking sheet: whether this kind of segment can move a wrestler's goal along, and how far along it is. main: it's the main event */
function trCardGoal(w,promo,main){const g=w&&w.own==='p'&&w.tg,G=g&&TRG[g.t];if(!G||S.phase!=='season')return null;
 if(promo?!(G.p||G.heat):G.p)return null;if(g.t==='bigm'&&!curShow().ppv||g.t==='show'&&!main)return null;
 let on=false;try{on=trTonight(w)}catch(e){}
 const left=g.n<g.need;return {on,n:left||!g.xn?`${Math.min(g.n,g.need)}/${g.need}`:`${Math.min(g.x||0,g.xn)}/${g.xn}`,tab:trStips(g.t).length&&!TR_SHORT[g.t]?`${TRAITS[g.t].n} match`:TR_CARD[g.t]||trGoalShort(g),say:`${TRAITS[g.t].n}: ${trGoalTxt(g)}. ${trLeftTxt(g)}`}}
window.trCardGoal=trCardGoal;

/* ===================== TRAIT MOMENTS =====================
   A wrestler comes to the office because something just happened to them: w.trE={k: what, t: the trait it points to, w: week, s: how
   big it was, o: who else was in it, sh / st: the show or stipulation, no: they've been turned down, r: trL was being kept}. Two kinds:
   - a breakthrough points to one trait and its goal starts with what they've really done toward it in the TR_BACK weeks up to that moment, and since (trHead);
   - a crossroads (a skid, weeks off TV, a turn, back from injury, a lost title) has no trait of its own, and backing them lifts morale more.
   A moment has to stand out for that wrestler: the same kind again within TR_ROUT weeks is routine (w.trM: the last week of each), and the
   show's three biggest names count for less. It stays fresh TR_HOT weeks. The rival's wrestlers get the same head starts. */
const TR_HOT=3,TR_ROUT=6,TR_GAP=2,TR_GREAT=4;
const trHot=w=>{const e=w&&w.trE;return e&&AW()-e.w<=TR_HOT&&(!e.t||trAll(w).includes(e.t))?e:null};
function trHead(w,t){const e=w&&w.trE;if(!e||e.t!==t||AW()-e.w>TR_HOT)return null;const G=TRG[t],need=trNeed(w,t),xn=G.xn||0;
 const l=(w.trL&&w.trL[t]||[]).filter(z=>z[0]>e.w-TR_BACK);let n=0,x=0,p=null;
 if(G.row)n=w.trRun||0;/* shows in a row, up to today */
 else if(!l.length&&!e.r){n=t==='story'?0:1;x=xn&&(t!=='show'||e.sh)?1:0;if(G.tag&&e.o)p={[e.o]:1}}/* a moment from before the record was kept (no e.r): the moment itself */
 else if(G.tag){p={};l.forEach(z=>p[z[3]]=(p[z[3]]||0)+z[1]);n=Math.max(0,...Object.values(p))}
 else if(G.heat)n=new Set(l.map(z=>z[3])).size;
 else l.forEach(z=>{n+=z[1];x+=z[2]||0});
 n=Math.min(n,need);x=Math.min(x,xn);if(n>=need&&x>=xn)n=need-1;/* the last one is always still to do */
 return n||x?{n,x,p}:null}
const trBig3=w=>ownList(w.own).filter(o=>o.pop>w.pop).length<3;
function trMoment(w,k,t,s,x){if(!w||!w.own||!Array.isArray(w.tr))return;const M=w.trM=w.trM||{},m=t||'x',last=M[m],now=AW();M[m]=now;
 if(last!=null&&last!==now&&now-last<TR_ROUT||w.tg||w.tr.length>=TR_SLOTS||S.phase!=='season'||t&&!trAll(w).includes(t))return;
 if(trBig3(w))s-=.6;const o=trHot(w);if(o&&!o.no&&o.s-(now-o.w)*.5>=s)return;w.trE=Object.assign({k,w:now,s,r:1},t?{t}:{},x)}
/* what a match says about everyone in it. c.st: Ring and popularity before the bell */
function trMatchMoments(m,res,ctx,c){const st=res&&res.stars||0,sk=stipKey(m),sq=isSq(m),great=st>=TR_GREAT&&!sq,sh=ctx.ppv?ctx.name:'';
 m.sides.flat().forEach(id=>{const w=S.w[id];if(!w||!w.own||!c.st[id])return;const won=trWon(m,id),foes=trFoes(m,id).filter(x=>c.st[x]),me=c.st[id];
  if(won&&!sq&&ctx.ppv)trMoment(w,'ppv','bigm',2.2,{sh});
  if(great&&ctx.pos==='me'&&!trBig3(w))trMoment(w,'main','show',2,{sh});
  if(won&&!sq){const big=foes.slice().sort((a,b)=>c.st[b].p-c.st[a].p)[0];if(big&&c.st[big].p-me.p>=TR_MORE)trMoment(w,'upset','under',2+Math.min(1,(c.st[big].p-me.p-TR_MORE)/15),{o:big})}
  if(won&&m.type==='tag'&&!sq){const s=m.sides.find(x=>x.includes(id)),pal=s.find(x=>x!==id);if(pal&&((S.tagW||{})[s.slice().sort().join('|')]||0)>=1)trMoment(w,'tag','tag',1.8,{o:pal})}
  if(sq&&won&&trFit(w,'monster')>=4)trMoment(w,'squash','monster',1);
  if(!great)return;
  if(won&&w.al==='f'&&trFit(w,'crowd')>=2&&st>=TR_GREAT+.25)trMoment(w,'cheer','crowd',1.4,{sh});
  if(trFit(w,'ringg')>=1.5&&m.type==='singles'&&me.r-c.st[foes[0]].r>=TR_LESS)trMoment(w,'carry','ringg',1.4,{o:foes[0]});
  if(trFit(w,'mouse')>=2&&trPlain(m)&&foes.some(x=>S.w[x]&&trQuick(S.w[x])))trMoment(w,'quick','mouse',1.2,{o:foes.find(x=>S.w[x]&&trQuick(S.w[x]))});
  if(sk!=='std'){const l=trAll(w).filter(t=>TR_STIPD.includes(t)&&((TRAITS[t].sb||{})[sk]||0)>=2&&trFit(w,t)>=1.5).sort((a,b)=>trFit(w,b)-trFit(w,a));if(l[0])trMoment(w,'stip',l[0],1.7,{st:sk});
   if((STIPS[sk]||{}).inj>=TR_ROUGH&&trFit(w,'iron')>=2)trMoment(w,'rough','iron',1.2,{st:sk})}
  if((trMulti(m)||(STIPS[sk]||{}).dare)&&trFit(w,'dare')>=4)trMoment(w,'wild','dare',1.6)});
 const B=c.belt;if(B&&B.wk>=8&&!B.t.holders.some(h=>B.h.includes(h)))B.h.forEach(h=>trMoment(S.w[h],'belt','',1.8,{st:B.t.id}))}
/* once a week, for what only shows over time */
function trTickMoments(w){const now=AW();if(w.inj){w.trOut=(w.trOut||0)+1;return}
 w.trRun=w.trWk===now?(w.trRun||0)+1:0;if(w.trRun===6)trMoment(w,'run','work',1.2);
 if(w.trOut){if(w.trOut>=3)trMoment(w,'back','',1.6);delete w.trOut}
 if(w.turnW===now)trMoment(w,'turn','',1.8);
 if(w.trWk===now&&w.strk===-4)trMoment(w,'skid','',1.5);
 if(w.trTv!=null&&now-w.trTv===4&&w.pop>=50)trMoment(w,'idle','',1.3)}

/* ---- the office door: the biggest fresh moment comes in, with at least TR_GAP weeks between visits, never in the first weeks or at
   training camp, or with every slot for wrestlers' own ambitions taken. The GM's own pick is separate: from a profile or Goals ---- */
function trVisit(){if(!S||!S.w||S.phase!=='season'||S.camp&&S.camp.st==='on')return null;return trDoor('p')}
function trDoor(b){if(AW()<TR_DOOR_AT||trRoom(b,1)<=0)return null;const own=ownList(b);if(own.some(w=>w.tgW!=null&&AW()-w.tgW<TR_GAP))return null;
 const v=e=>e.s-(AW()-e.w)*.5;
 return own.filter(w=>trOpen(w)&&!w.inj&&!w.retd&&trHot(w)&&!w.trE.no).sort((a,b)=>v(b.trE)-v(a.trE)||b.pop-a.pop)[0]||null}
window.trVisit=trVisit;
const trStN=k=>{const n=(STIPS[k]||{}).n||'';return n+(/(fight|match|stampede|arena|guts)$/i.test(n)?'':' match')};
const trAn=s=>(/^["“'‘]?[aeiou]/i.test(s)?'an ':'a ')+s;
/* w given: say whether it's their own crowd's trait or one that reaches another group */
function trDesc(t,w){const T=TRAITS[t];if(!T)return '';const g=T.g;if(!g)return T.d;if(w&&fgOf(w).includes(g))return T.d;return T.d+` Reaches the ${FG_N[g]}.`}
window.trDesc=trDesc;
const TR_SAY={
 ppv:e=>[`I just won at ${e.sh}, and I want that feeling again. Where do we go from here?`,`${e.sh} was the biggest win I've had in a while. Let me build on it.`],
 main:(e,o)=>[`You put me in the main event${e.sh?` of ${e.sh}`:''} and I delivered. I want to be somebody you can count on up there.`,`That main event${e.sh?` at ${e.sh}`:''} proved I belong there. Will you back me?`],
 upset:(e,o)=>[`I beat ${o}. Nobody saw it coming, and I'm not done. Point me at something.`,`Everybody's still talking about me beating ${o}. Let's not waste it.`],
 tag:(e,o)=>[`Me and ${o} keep winning together. I think there's something there.`,`${o} and I are clicking. Tell me where you want me to take it.`],
 promo:(e,o)=>[`You heard that crowd when I went at ${o}. I can do that every week if you give me the time.`,`That promo with ${o} was the best I've been on the mic. I want to get even better.`],
 story:(e,o)=>[o?`It's settled with ${o}, and we told that story right. I want a bigger one.`:`We told that story right, start to finish. I'm ready for what's next.`],
 heat:(e,o)=>[`Me and ${o} have got people picking sides. I'm good at this. Let me do more of it.`],
 squash:()=>[`That squash took me no time at all. Give me something that makes the whole roster nervous.`],
 cheer:()=>[`Did you hear them out there? They're behind me. Let's do something with it.`],
 quick:(e,o)=>[`Did you see how fast ${o} and I were going? No tables, no ladders. That's my kind of match.`],
 carry:(e,o)=>[`I got a great match out of ${o}. I can do that with anybody you put in front of me.`],
 stip:e=>[`I tore it up in that ${trStN(e.st)}. I've found something. Let me run with it.`,`You put me in ${trAn(trStN(e.st))} and I came alive. Where do we take it?`],
 rough:e=>[`I walked out of that ${trStN(e.st)} on my own two feet. I can take more than you think.`],
 wild:()=>[`That was chaos, and I loved every second of it. Let me do what I do.`],
 run:()=>[`Six shows in a row and I haven't missed one. Tell me what I'm working toward.`],
 skid:()=>[`I can't buy a win right now. Something has to change, and I'd rather you help me change it.`,`Four straight losses. I need something new to work on before people give up on me.`],
 idle:()=>[`I've been home for a month. If you've got a plan for me, I'm ready to put the work in.`,`People are going to forget what I look like. Give me something to come back with.`],
 turn:()=>[`I'm not who I was a week ago. Help me figure out who I am now.`,`New attitude. Now I need something to back it up.`],
 back:()=>[`I had a lot of time to think while I was hurt. I want to come back better than I left.`],
 belt:e=>[`Losing the ${(S.titles[e.st]||{}).n||''} title stings. I need something to work toward.`,`I'm not the ${(S.titles[e.st]||{}).n||''} champion anymore. So who am I? Help me answer that.`]};
function trLine(w){const e=trHot(w),F=e&&TR_SAY[e.k];const l=F?F(e,e.o&&S.w[e.o]?S.w[e.o].name:'a bigger name'):[`Point me at something. Tell me what you need from me and I'll earn it.`];
 return l[Math.abs([...w.id+(e?e.w:'')].reduce((h,c)=>(h*31+c.charCodeAt(0))|0,0))%l.length]}
window.trMood=w=>{const e=trHot(w);return e&&!e.t?'wants a change':'has an ambition'};
/* key: answer with the trait itself (a profile or Goals), else with its place; all: every trait, not just the three */
function trChoiceBtns(w,fn,key,all){const o=all?trNear(w).map(x=>x.t):trOptions(w,w.tr.length+1);const K='ABC';
 return o.map((t,i)=>{const G=trPeek(w,t),T=TRAITS[t],g=T.g,own=g&&fgOf(w).includes(g);
  return `<button class="choice" onclick="${fn}(${key?`'${t}'`:i})"><span class="key"><span>${all?T.i:K[i]}</span></span><div>${all?'':T.i+' '}<b>${esc(T.n)}</b> <span class="muted tiny">· ${TR_TN[trTierOf(w,t)]}${g&&!own?` · reaches ${FG_N[g]}${trSoft(w,t)?', softens a clash':''}`:''}</span></div><div class="muted tiny">${esc(T.d)}<div style="margin-top:4px;color:var(--text)"><b>Goal:</b> ${esc(trGoalTxt(G))}.${G.n||G.x?` <b style="color:var(--gold2)">${trHead(w,t)?'🔥 From recent shows: ':''}${esc(trLeftTxt(G))} already done</b>`:''}</div></div></button>`}).join('')}
/* the slot still to open, and why a pick can't be set right now (a profile: nothing before the first goal) */
const trSlotN=()=>trOwnCap()?'a second slot':'a slot';
const trLockTxt=()=>`Fulfill ${TR_AMB} ambitions to open this slot: ${trPk('p').f} of ${TR_AMB}.${seasonNo()<2?' You also get a slot when season two starts.':''}`;
const trFullTxt=()=>trRoom('p')>0?'':trOwnCap()?`${trOwnCap()>1?'Your picks are':'Your pick is'} taken: ${trChasing('p').filter(w=>!w.tg.v).map(w=>w.name).join(', ')}.`:trChasing('p').length||trPk('p').f?`You can give someone an ambition yourself from season two, or once ${TR_AMB} ambitions are fulfilled (${trPk('p').f} of ${TR_AMB}).`:'';
/* a slot that opened in the last three weeks with nobody in it: Home says so (attention.js) */
/* the slots that opened in the last few weeks, as bits: 1 season two's, 2 the one TR_AMB fulfilled ambitions open */
function trPickBits(){const at=trPk('p').at;return (seasonNo()===2&&S.week-seasonSpan().from<=2?1:0)|(at!=null&&AW()-at<=3?2:0)}
function trPickNew(){if(!S||S.phase!=='season'||S.camp&&S.camp.st==='on'||trRoom('p')<=0||!trFreeL().length)return 0;return trPickBits()?trRoom('p'):0}
/* the open slots not revealed yet (pickfx.js); seen: S.apSeen */
window.trPickOpen=function(seen){const have=(seasonNo()>=2?1:0)|(trPk('p').f>=TR_AMB?2:0);if(!have||trRoom('p')<=0||!trFreeL().length)return 0;return seen==null?have&trPickBits():have&~seen};
window.trPickNew=trPickNew;
/* a moment as a line of news, and how long it stays fresh */
function trEv(w){const e=trHot(w);if(!e)return null;const o=e.o&&S.w[e.o]?S.w[e.o].name:'',left=TR_HOT-(AW()-e.w)+(e.w<AW()?1:0);
 const t={ppv:`Won at ${e.sh}`,main:e.sh?`Main evented ${e.sh}`:'Great main event',upset:`Beat ${o||'a bigger name'}`,tag:`Keeps winning with ${o||'a partner'}`,promo:`Hot promo with ${o||'a rival'}`,story:o?`Settled it with ${o}`:'Finished a story',
  heat:`Hot feud with ${o||'a rival'}`,squash:'Dominant squash',cheer:'Great win as a face',carry:`Great match with ${o||'an opponent'}`,quick:`Fast-paced match with ${o||'an opponent'}`,stip:`Great ${trStN(e.st)}`,rough:`Survived a rough ${trStN(e.st)}`,wild:'Great wild match',run:'Six shows in a row',
  skid:'Four straight losses',idle:'A month off TV',turn:`Just turned ${w.al==='f'?'face':'heel'}`,back:'Back from injury',belt:`Lost the ${(S.titles[e.st]||{}).n||''} title`}[e.k]||'Something happened';
 const g=e.t&&trPeek(w,e.t);return {t,g:g?`${TRAITS[e.t].n} ${g.n+(g.x||0)}/${g.need+(g.xn||0)}`:'wants a change',left:left<=1?'1 week left':`${left} weeks left`}}
window.trEv=trEv;
function openTr(){const w=trVisit();if(!w)return closeModal();
 openModal(`<div class="h mhd mt">🎯 ${esc(w.name)} ${trMood(w)}</div><div class="scene brief ibx">${typeof voiceH==='function'?voiceH(w.id,trLine(w)):`<p>${esc(trLine(w))}</p>`}<div class="brow"><span class="muted tiny">${trHot(w).t?'Pick what they go for.':'Pick what they go for. Backing them lifts their morale.'}${trPk('p').f<TR_AMB?` Fulfill ${TR_AMB} ambitions to open ${trSlotN()} for your own pick: ${trPk('p').f} of ${TR_AMB} so far.`:''}${trRoom('p',1)===1?' This takes the last slot for ambitions your wrestlers bring you, so nobody else will come in with one until one is fulfilled or dropped.':''}</span></div></div>
 ${trChoiceBtns(w,'trPick')}<button class="btn ghost" onclick="trPick(-1)">Not now</button>`)}
window.openTr=openTr;
/* i: which of the three; -1 sends them away for a while */
function trAnswer(i){const w=trVisit();if(!w)return null;if(i<0){w.trE.no=1;w.tgW=AW();return `${w.name} heads back to the locker room.`}
 const t=trOptions(w,w.tr.length+1)[i];if(!t||!trGoalSet(w,t,1))return null;w.tgW=AW();
 return `${w.name} goes to work on ${TRAITS[t].i} ${TRAITS[t].n}.`}
window.trAnswer=trAnswer;
window.trPick=function(i){if(typeof mpLocked==='function'&&mpLocked())return;const w0=trVisit();const pics=w0&&window.picRow?picRow(w0.id):'';const t=trAnswer(i);if(!t)return closeModal();try{save()}catch(e){}try{render()}catch(e){}
 const left=typeof inboxList==='function'?inboxList().length:0;const on=typeof inboxCur==='function'&&inboxCur();
 openModal(`<div class="h mhd">${i<0?'Another time':'An ambition to chase'}</div>${pics}<div class="outcome ${i<0?'':'ok'}">${esc(t)}</div>
 <button class="btn" onclick="closeModal()">${on?(left?`Call in the next one (${left} waiting) ▸`:'Line\'s clear — back to work ▸'):'Back to work'}</button>`)};

/* ---- the same choice from a profile, and dropping a goal ---- */
let TR_ID=null,TR_LIST=0;/* TR_LIST: opened from the goals list's list, so it goes back there */
window.trGoalOpen=function(id,list,all){if(typeof mpLocked==='function'&&mpLocked())return;const w=S.w[id];if(!w||w.own!=='p'||!trOpen(w))return;if(trRoom('p')<=0)return toast(trFullTxt());const ev=trEv(w);TR_ID=id;TR_LIST=list?1:0;
 openModal(`<div class="h mhd mt">🎯 An ambition for ${esc(w.name)}</div>${ev?`<p style="margin-top:0"><b style="color:var(--gold2)">🔥 ${esc(ev.t)} · ${ev.left}</b></p>`:''}${trChoiceBtns(w,'trGoalPick',1,all)}${all?'':`<button class="btn sec" onclick="trGoalOpen('${id}',${list?1:0},1)">See every trait</button>`}<button class="btn ghost" onclick="${list?'trFree()':`showW('${id}')`}">${list?'Back':'Not now'}</button>`)};
window.trGoalPick=function(t){if(typeof mpLocked==='function'&&mpLocked())return;const w=S.w[TR_ID];if(!w||w.own!=='p'||!trOpen(w))return closeModal();if(!trAll(w).includes(t)||!trGoalSet(w,t))return closeModal();save();render();if(!TR_LIST)return showW(w.id);toast(`${w.name} goes to work on ${TRAITS[t].n}.`);trFree()};
window.trGoalDrop=function(id,list,sure){if(typeof mpLocked==='function'&&mpLocked())return;const w=S.w[id];if(!w||w.own!=='p'||!w.tg)return;const g=w.tg;
 if(!sure&&(g.t==='work'||g.t==='bigm')&&g.n>0)return openModal(`<div class="h mhd mt">Drop ${esc(w.name)}'s ${TRAITS[g.t].n} ambition?</div><p class="muted" style="margin-top:0">It's a streak, so the ${esc(trLeftTxt(g))} is lost.</p><button class="btn" onclick="trGoalDrop('${id}',${list?1:0},1)">Drop the ambition</button><button class="btn sec" onclick="${list?'trFree()':`showW('${id}')`}">Keep going</button>`);
 trUntrack(w);save();render();if(list)trFree();else showW(id)};

/* ---- a coach: once a goal, a third of the main count, never the last step ---- */
const trCoachAdd=g=>Math.min(Math.ceil(g.need/3),g.need-1-g.n);
function trCoachOk(w){return !!(w&&w.own==='p'&&w.tg&&TRG[w.tg.t]&&!w.tg.co&&trCoachAdd(w.tg)>0)}
const trCoachCost=()=>typeof pCost==='function'?pCost()*2:60;
window.trCoach=function(id){if(typeof mpLocked==='function'&&mpLocked())return;const w=S.w[id];if(!trCoachOk(w))return;const c=trCoachCost();
 if(S.money.p<c)return toast(`A specialist coach costs ${money(c)}.`);const g=w.tg,n=trCoachAdd(g);S.money.p-=c;g.co=1;g.c=(g.c||0)+n;g.n+=n;news(`🎓 ${w.name} spends a week with a specialist coach.`);save();render();showW(id);toast(`${TRAITS[g.t].n}: ${trLeftTxt(g)}`)};

/* ---- profile: the slots ---- */
function trSlotsHtml(w){const mine=w.own==='p'&&S.phase==='season';const rows=(w.tr||[]).filter(t=>TRAITS[t]).map(t=>`<div class="pf-row pf-tr"><span class="pf-l">${TRAITS[t].i} <b>${TRAITS[t].n}</b></span><div class="pf-s">${esc(trDesc(t,w))}</div></div>`);
 const g=mine&&w.tg&&TRG[w.tg.t]?w.tg:null;let free=TR_SLOTS-(w.tr||[]).length;
 if(g){free--;rows.push(`<div class="pf-row pf-tr"><span class="pf-l">🎯 <b>Going for ${TRAITS[g.t].n}</b></span><div class="pf-s">${esc(trGoalTxt(g))}. <b>${esc(trLeftTxt(g))}</b><div style="margin-top:6px">${trCoachOk(w)?`<button class="chip" onclick="trCoach('${w.id}')">🎓 Coach: +${trCoachAdd(g)} · ${money(trCoachCost())}</button> `:''}<button class="chip" onclick="trGoalDrop('${w.id}')">Drop the ambition</button></div></div></div>`)}
 for(let i=0;i<free;i++){const can=mine&&!g&&!i;rows.push(`<div class="pf-row pf-tr pf-lock"><span class="pf-l">🔒 <b>Open slot</b></span><div class="pf-s">${can?(trRoom('p')>0?`<button class="chip" onclick="trGoalOpen('${w.id}')">🎯 Give them an ambition</button>`:esc(trFullTxt())):''}</div></div>`)}
 /* a fresh moment's head start, and progress banked from a goal that was dropped */
 if(mine&&trOwnCap()&&(w.tr||[]).length<TR_SLOTS){const nr=trNear(w).filter(x=>x.f>0&&!(g&&g.t===x.t)).slice(0,4),can=!g&&trRoom('p')>0;if(nr.length)rows.push(`<div class="pf-row pf-tr"><span class="pf-l">📈 <b>Already started</b></span><div class="pf-s">${nr.map(x=>{const b=trPeek(w,x.t);return `<div style="margin-bottom:6px">${TRAITS[x.t].i} <b>${TRAITS[x.t].n}</b> · ${esc(trLeftTxt(b))}${trHead(w,x.t)?` <span class="muted">· 🔥 ${esc(trEv(w).t)}, ${trEv(w).left}</span>`:''}${can?` <button class="chip" onclick="trTrackNow('${w.id}','${x.t}')">Go for it</button>`:''}</div>`}).join('')}</div></div>`)}
 return rows.join('')}
window.trTrackNow=function(id,t){const w=S.w[id];if(!w||w.own!=='p')return;TR_ID=id;TR_LIST=0;trGoalPick(t)};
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
 const ic=s=>{const g=[];s.forEach(w=>fgMarks(w).forEach(x=>{if(!g.includes(x))g.push(x)}));return `<span class="prs">${g.map(x=>`<i class="fg-${x}">${fgIc(x)}</i>`).join('')}</span>`};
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
