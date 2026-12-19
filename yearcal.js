/* Tony Khan Simulator — the year's calendar (v893).
   A save's calendar is data, S.cal: how many weeks the year runs (len), which PPV airs on which week (ppv: week → key),
   the TV specials (sp: week → name), Blood & Guts' week (bng) and the week of each tournament's final (tour).
   Every calendar name the game reads is a global getter on it, worked out once per calendar and look:
     SEASON (the year's length), PPVS (week → name), SPECIALS, RR_WEEK, WM_WEEK, MITB_WEEK, ALLIN_WEEK, BNG_WEEK and
     FD_WEEK (the crossover PPV's week), plus calTour(k) for TOURS (season.js).
   So a loaded save, a league update or a new year changes the calendar everywhere at once. A PPV that isn't on the year's
   calendar has no week (its *_WEEK is undefined, so `S.week===X_WEEK` is never true).
   calYear(st) builds a year's calendar: a new game and every new year (nextSeason) store one in S.cal. A save without
   one reads CAL_CLASSIC, the 40-week year.
   PPV names come from the key: All Stars (S.as) reads its own names for the same keys.
   Loaded first among the game's scripts, before season.js and wwe.js. */
'use strict';
(function(){
const PPV_NAMES={rumble:'Royal Rumble',revolution:'Revolution',mania:'WrestleMania',don:'Double or Nothing',mitb:'Money in the Bank',
 allin:'All In',slam:'SummerSlam',allout:'All Out',gear:'Full Gear',survivor:'Survivor Series'};
/* All Stars: the same PPVs, named for shows from across wrestling history */
const AS_PPV_NAMES={rumble:'Royal Rumble',revolution:'SuperBrawl',mania:'WrestleMania',don:'Slammiversary',mitb:'Money in the Bank',
 allin:'All In',slam:'Heat Wave',allout:'Bash at the Beach',gear:'Halloween Havoc',survivor:'Starrcade'};
const CAL_CLASSIC=Object.freeze({len:40,
 ppv:Object.freeze({4:'rumble',8:'revolution',12:'mania',16:'don',20:'mitb',24:'allin',28:'slam',32:'allout',36:'gear',40:'survivor'}),
 sp:Object.freeze({2:'Grand Slam',6:'Spring BreakThru',14:'Summer Blockbuster',18:'Beach Break',22:'Blood & Guts',34:'Fright Night',38:'Winter Is Coming'}),
 bng:22,tour:Object.freeze({ohc:16,ohcw:16,c2:36})});
/* the PPV keys and what each one is for */
const CAL_WK={RR_WEEK:'rumble',WM_WEEK:'mania',MITB_WEEK:'mitb',ALLIN_WEEK:'allin',FD_WEEK:'survivor'};

function calYear(st){const c=CAL_CLASSIC;return {len:c.len,ppv:Object.assign({},c.ppv),sp:Object.assign({},c.sp),bng:c.bng,tour:Object.assign({},c.tour)}}

let memo=null;
function calNow(){const st=typeof S!=='undefined'?S:null;const c=st&&st.cal||CAL_CLASSIC;const as=!!(st&&st.as);
 if(memo&&memo.c===c&&memo.as===as)return memo;
 const names=as?AS_PPV_NAMES:PPV_NAMES,ppvs={},wk={};
 Object.keys(c.ppv).map(Number).sort((a,b)=>a-b).forEach(w=>{const k=c.ppv[w];ppvs[w]=names[k]||PPV_NAMES[k]||k;if(wk[k]==null)wk[k]=w});
 memo={c,as,len:c.len,ppvs,wk,sp:Object.assign({},c.sp||{}),bng:c.bng,tour:c.tour||{}};return memo}
function calTour(k){const f=calNow().tour[k];return f==null?undefined:f}
/* the key of the PPV on week w (or undefined) */
function calKey(w){const c=calNow().c;return c.ppv[w]}

const G=(n,f)=>Object.defineProperty(globalThis,n,{get:f,configurable:true,enumerable:false});
G('SEASON',()=>calNow().len);G('PPVS',()=>calNow().ppvs);G('SPECIALS',()=>calNow().sp);G('BNG_WEEK',()=>calNow().bng);
Object.keys(CAL_WK).forEach(n=>G(n,()=>calNow().wk[CAL_WK[n]]));
Object.assign(globalThis,{calYear,calNow,calTour,calKey,CAL_CLASSIC,PPV_NAMES,AS_PPV_NAMES});
})();
