/* Tony Khan Simulator — the year's calendar (v893).
   A save's calendar is data, S.cal: how many weeks the year runs (len), which PPV airs on which week (ppv: week → key),
   the TV specials (sp: week → name), Blood & Guts' week (bng) and the week of each tournament's final (tour).
   Every calendar name the game reads is a global getter on it, worked out once per calendar and look:
     SEASON (the year's length), SEASON_MID (the week season one ends, or undefined in a classic year), PPVS (week → name), SPECIALS, RR_WEEK, WM_WEEK, MITB_WEEK, ALLIN_WEEK, BNG_WEEK,
     plus calTour(k) for TOURS (season.js).
   So a loaded save, a league update or a new year changes the calendar everywhere at once. A PPV that isn't on the year's
   calendar has no week (its *_WEEK is undefined, so `S.week===X_WEEK` is never true).
   calYear(st) builds a year's calendar: a new game and every new year (nextSeason) store one in S.cal. A save without
   one reads CAL_CLASSIC, the 40-week year, until its year ends.
   PPV names come from the key: All Stars (S.as) reads its own names for the same keys.
   Loaded first among the game's scripts, before season.js and wwe.js. */
'use strict';
(function(){
const PPV_NAMES={rumble:'Royal Rumble',revolution:'Revolution',mania:'WrestleMania',don:'Double or Nothing',mitb:'Money in the Bank',
 allin:'All In',slam:'SummerSlam',allout:'All Out',gear:'Full Gear',worlds:'Worlds End'};
/* All Stars: the same PPVs, named for shows from across wrestling history */
const AS_PPV_NAMES={rumble:'Royal Rumble',revolution:'SuperBrawl',mania:'WrestleMania',don:'Slammiversary',mitb:'Money in the Bank',
 allin:'All In',slam:'Heat Wave',allout:'Bash at the Beach',gear:'Halloween Havoc',worlds:'Starrcade'};
const CAL_CLASSIC=Object.freeze({len:40,
 ppv:Object.freeze({4:'rumble',8:'revolution',12:'mania',16:'don',20:'mitb',24:'allin',28:'slam',32:'allout',36:'gear',40:'worlds'}),
 sp:Object.freeze({2:'Grand Slam',6:'Spring BreakThru',14:'Summer Blockbuster',18:'Beach Break',22:'Blood & Guts',34:'Fright Night',38:'Winter Is Coming'}),
 bng:22,tour:Object.freeze({ohc:16,ohcw:16,c2:36})});
/* the PPV keys and what each one is for */
const CAL_WK={RR_WEEK:'rumble',WM_WEEK:'mania',MITB_WEEK:'mitb',ALLIN_WEEK:'allin'};

/* v895: a year is two 16-week seasons. v911: season one has Money in the Bank at week 8 and runs to WrestleMania; season
   two opens with the Continental Classic final at week 20 (v912), holds the Royal Rumble at week 24 and runs to All In,
   where the Rumble winner gets their shot (rrShotWeek, wwe.js) with one PPV in between. The other four PPVs are drawn from the plain ones, seeded by the
   save's seed and the year, so every phone in a league draws the same year. */
const CAL_PLAIN=['revolution','don','slam','allout','gear','worlds'];
const CAL_SP=Object.freeze({2:'Grand Slam',6:'Spring BreakThru',10:'Beach Break',14:'Summer Blockbuster',18:'Fright Night',26:'Blood & Guts',30:'Winter Is Coming'});
function calRng(a){a=a>>>0||1;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
function calYear(st){st=st||{};const y=st.season||1;const r=calRng((st.seed||0)^Math.imul(y,0x9E3779B1));
 const pool=CAL_PLAIN.slice();for(let i=pool.length-1;i>0;i--){const j=Math.floor(r()*(i+1));const t=pool[i];pool[i]=pool[j];pool[j]=t}
 return {len:32,mid:16,ppv:{4:pool[0],8:'mitb',12:pool[1],16:'mania',20:pool[2],24:'rumble',28:pool[3],32:'allin'},
  sp:Object.assign({},CAL_SP),bng:26,tour:{c2:20}}}

/* the PPV names a roster uses: 2026's (Meatopia's too), All Stars' (true) or an older Meatopia save's ('sbs', sbs.js) */
const namesFor=st=>st&&st.sbs?(st.sbs===1?'sbs':false):!!(st&&st.as);
const namesOf=as=>as==='sbs'?SBS_PPV_OLD:as?AS_PPV_NAMES:PPV_NAMES;
let memo=null;
function calNow(){const st=typeof S!=='undefined'?S:null;const c=st&&st.cal||CAL_CLASSIC;const as=namesFor(st);
 if(memo&&memo.c===c&&memo.as===as)return memo;
 const names=namesOf(as),ppvs={},wk={};
 Object.keys(c.ppv).map(Number).sort((a,b)=>a-b).forEach(w=>{const k=c.ppv[w];ppvs[w]=names[k]||PPV_NAMES[k]||k;if(wk[k]==null)wk[k]=w});
 memo={c,as,len:c.len,mid:c.mid,ppvs,wk,sp:Object.assign({},c.sp||{}),bng:c.bng,tour:c.tour||{}};return memo}
/* the PPV on season week w, looking past the year's end into next year's calendar (the draw is seeded, so it's known now) */
let nxt=null;
function calPpvAt(w){const n=calNow();if(w<1)return '';if(w<=n.len)return n.ppvs[w]||'';
 const st=typeof S!=='undefined'?S:null;if(!st)return '';const k=(st.seed||0)+':'+(st.season+1)+':'+n.as;
 if(!nxt||nxt.k!==k){const c=calYear({seed:st.seed,season:st.season+1});nxt={k,c}}
 const x=(w-n.len-1)%nxt.c.len+1,key=nxt.c.ppv[x];return key?(namesOf(n.as)[key]||key):''}
/* the season a week belongs to: a year with a midpoint (mid) has two, a classic year one. seasonSpan() is the current one's
   first and last week (while a season's results are up, phase 'over', the one that just ended); seasonNo() its number
   for the player (S.sn counts every season played; S.season keeps counting years) */
function seasonSpan(st){st=st||S;const n=calNow();const w=st.phase==='over'?st.week-1:st.week;
 return n.mid&&w>n.mid?{from:n.mid+1,to:n.len}:{from:1,to:n.mid||n.len}}
function seasonNo(st){st=st||(typeof S!=='undefined'?S:null);return st?(st.sn||st.season||1):1}
const inSeason=x=>!!x&&x.s===S.season&&x.w>=seasonSpan().from;
/* a classic-calendar save that hasn't aired its first PPV yet (week 4 or earlier, offline) takes the new year's calendar now:
   its first PPV is a plain one. Later saves switch at their next offseason (nextSeason).
   v915: an offline year drawn before v911 (the Rumble at week 8, Money in the Bank at 20) that hasn't reached week 8 takes
   the v912 layout: Money in the Bank at 8, the Continental Classic final at 20, the Rumble at 24. Weeks 4, 12 and 28 keep
   their draw (the week-24 draw moves to 20), and promises and mandates due on a moved week take its new name. */
function calEarly(st){if(!st||!st.w||st.online||st.phase==='over')return;
 if(!st.cal){if(st.week<=4)st.cal=calYear(st);return}
 const c=st.cal,p=c.ppv;if(!(c.len===32&&p[8]==='rumble'&&p[20]==='mitb'&&st.week<8))return;
 st.cal=Object.assign({},c,{ppv:Object.assign({},p,{8:'mitb',20:p[24],24:'rumble'}),tour:{c2:20}});
 const N=k=>namesOf(namesFor(st))[k]||PPV_NAMES[k]||k,moved=w=>w===8||w===20||w===24;
 (st.promises||[]).forEach(pr=>{if(pr&&pr.ppv&&moved(pr.week))pr.ppv=N(st.cal.ppv[pr.week])});
 for(const b in st.mand||{}){const md=st.mand[b];if(md&&md.ppv&&moved(md.due))md.ppv=N(st.cal.ppv[md.due])}}
function calTour(k){const f=calNow().tour[k];return f==null?undefined:f}
/* the key of the PPV on week w (or undefined) */
function calKey(w){const c=calNow().c;return c.ppv[w]}
/* the week of the year's first PPV: where a new career's Road to its first PPV and training camp end */
function calFirst(){return Math.min(...Object.keys(calNow().c.ppv).map(Number))}

const G=(n,f)=>Object.defineProperty(globalThis,n,{get:f,configurable:true,enumerable:false});
G('SEASON',()=>calNow().len);G('SEASON_MID',()=>calNow().mid);G('PPVS',()=>calNow().ppvs);G('SPECIALS',()=>calNow().sp);G('BNG_WEEK',()=>calNow().bng);
Object.keys(CAL_WK).forEach(n=>G(n,()=>calNow().wk[CAL_WK[n]]));
Object.assign(globalThis,{calYear,calNow,calTour,calKey,calFirst,calEarly,calPpvAt,seasonSpan,seasonNo,inSeason,CAL_CLASSIC,PPV_NAMES,AS_PPV_NAMES});
})();
