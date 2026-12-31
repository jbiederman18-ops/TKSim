/* Tony Khan Simulator — wrestler arcs (v426).
   You start an arc for someone on your roster from their profile: pay up front, book its build steps, then land the
   payoff segment. The payoff gets a story bonus on the night (more for a better build), brings in fans, and the wrestler
   comes out of it changed: In-ring or Mic, a trait, a second crowd, a team, a turn, a jump in popularity. Miss the
   deadline and the money's gone and they're let down (morale). Two arcs run at once. Superstars (ARC_STAR popularity)
   only get story arcs: a bigger payoff and popularity on top of the rest of the arc, never In-ring or Mic.
   Arcs are yours alone: the rival doesn't run them, and in a league each GM's arcs are private (PRIV in index.html);
   what airs is not: a stop or payoff plays in every GM's reveal (seg.ae, seg.cel).
   ARC_TEXT holds the story lines each arc plays; any line left out falls back to the default.
   Loaded after traits.js; everything here is only called once the game is running. */
(function(){'use strict';
const ARC_SLOTS=2,ARC_STAR=85,ARC_GREAT=4.4,/* v626: was 3.9 before the star scale moved up (swept to keep great payoffs as common as before) */ARC_PAY0=.9,ARC_PAYQ=.4,ARC_PAYMAX=.35,/* v626: a payoff is worth a feud (+0.9 to +1.25★, more on a PPV), was +0.6 to +1 */ARC_PAY_PPV=1.25,ARC_PAY_STORY=1.2,
 ARC_FANS=12000,ARC_G1=5,ARC_G2=8,ARC_FAIL=10,ARC_SLACK=3,ARC_MIN=2.5,ARC_VIGMIN=2,ARC_BUILD=.25,ARC_PROVE=6,ARC_STORYH=[25,35,45,50],ARC_STORYP=60,
 
 /* v437: arcs are for building people up. The price follows the popularity of whoever the story builds (half price at 45 or under,
    full at 80, superstars ×1.5; a build step asks up to ½★ less of someone at 55 or under), and a lower-card payoff lifts them more: up to +ARC_RISEPOP popularity and ×(1+ARC_RISEF) fans
    at 45, fading out at ARC_STAR. An upper-midcarder (70+) whose great payoff lands in the main event or on a PPV breaks through
    (+ARC_BREAK). A superstar in the payoff rubs off on someone below them (+ARC_RUB). Each earlier payoff for the same wrestler
    this season halves the rising-star part. */
 ARC_CP0=.5,ARC_CPLO=45,ARC_CPMID=80,ARC_CPUP=0,ARC_CPSTAR=1.5,ARC_EASE=.5,ARC_EASELO=55,ARC_RISEPOP=4,ARC_RISEF=.4,ARC_BREAK=6,ARC_RUB=2;
let ARC_CAS=.5,ARC_CASCAP=1;
/* v648: an arc's pressure is its price and booking it every week, not star bars. Stops count whenever the right segment
   airs (ARC_BARS 0; 1 brings back the per-stop star bars and the odds gate). v649: an arc gives you ARC_WEEKS weeks to book its stops
   (one a week, spaced however you like) and a week or two more for the payoff, which opens the week after the last stop —
   room to land it within two PPVs. A payoff that needs a PPV still waits for one. How well the build and payoff rated still shapes the reward, a
   little: aRQ scales the stat growth, popularity, breakthrough, morale and fans from ARC_RQ0× (a build averaging ARC_QLO★ or
   less) to ARC_RQ1× (ARC_GREAT★), ARC_GSTAT× the usual training gain in the middle. A great build also earns each arc's own
   top perk (its "great payoff" line). */
let ARC_BARS=0;const ARC_WEEKS=5,ARC_QLO=2.5,ARC_RQ0=.75,ARC_RQ1=1.25,ARC_GSTAT=10;
const ARC_H=new WeakMap();
/* v439: an arc segment hooks the casuals once — as an arc (ARC_CAS a segment, up to ARC_CASCAP) or through the story heat it
   carries in the feud pull, whichever is bigger (ARC_ONCE 0: both, the v438 way). A payoff's fans follow the build: ARC_FBQ0 of
   them at an average build of ARC_FBQLO★ or less, all of them at ARC_GREAT (ARC_FBQ 0: always all). */
let ARC_ONCE=1,ARC_FBQ=1,ARC_FBQ0=.4,ARC_FBQLO=3.25;window.__arcTune=o=>{if('once' in o)ARC_ONCE=o.once;if('fbq' in o)ARC_FBQ=o.fbq;if('fbq0' in o)ARC_FBQ0=o.fbq0;if('cas' in o)ARC_CAS=o.cas;if('cap' in o)ARC_CASCAP=o.cap};
/* ---- the story lines: {A} is the wrestler, {B}/{C} the others in the arc. Leave a key out to use the default. ---- */
const ARC_TEXT=window.ARC_TEXT||{};window.ARC_TEXT=ARC_TEXT;
/* pronouns: {A:they} {B:their} {C:them} … become he/she, his/her, him/her for that wrestler (they when unknown) */
const ARC_PR={they:['he','she'],them:['him','her'],their:['his','her'],theirs:['his','hers'],themself:['himself','herself'],themselves:['himself','herself'],"they're":["he's","she's"],"they've":["he's","she's"],"they'll":["he'll","she'll"],"they'd":["he'd","she'd"]};
ARC_PR.girlfriend=['boyfriend','girlfriend'];
function aPr(w,word){const lw=word.toLowerCase();const f=ARC_PR[lw];const r=!w||!f||!(w.g==='M'||w.g==='F')?lw:f[sexOf(w)==='M'?0:1];return word[0]!==lw[0]?r[0].toUpperCase()+r.slice(1):r}
function aPrFill(t,o){o=o||{};return String(t==null?'':t).replace(/\{([ABC]):([A-Za-z']+)\}/g,(m,k,wd)=>aPr(o[k.toLowerCase()]&&S.w[o[k.toLowerCase()]],wd))}
window.aPr=aPr;
const ARC_DEF_TXT={start:'{A} starts down a new road.',step:'{A}\'s story moves forward.',pay:'{A}\'s story pays off.',great:'The crowd won\'t forget it.',good:'It landed.',fail:'{A} feels let down. The story went nowhere.'};
function arcLine(a,k){const D=aD(a);const T=ARC_TEXT[a.k]||{};const SL=arcStoryOf(a);let t=SL&&SL.txt&&SL.txt[k]!=null?SL.txt[k]:T[k]!=null?T[k]:D&&D.txt&&D.txt[k]!=null?D.txt[k]:ARC_DEF_TXT[k];if(Array.isArray(t))t=t[(a.have||0)%t.length];
 const nm=id=>id&&S.w[id]?S.w[id].name:'';return aPrFill(aXFill(t||'',a),a).replace(/\{F2\}/g,a.fn2||'').replace(/\{F\}/g,a.fn||'').replace(/\{A\}/g,nm(a.a)).replace(/\{B\}/g,nm(a.b)||'their partner').replace(/\{C\}/g,nm(a.c)||'')}

/* ---- small helpers ---- */
const aW=id=>S.w[id];
const aMine=id=>{const w=aW(id);return !!(w&&w.own==='p')};
const aLast=w=>lastOf(w.name);
const aStar=w=>(w.pop||0)>=ARC_STAR;
function arcList(){return (S.arcs=Array.isArray(S.arcs)?S.arcs:[])}
function arcOf(id){return arcList().find(a=>a.a===id)}
function arcIn(id){return arcList().concat(arcHeld()).some(a=>a.a===id||a.b===id||a.c===id)}
window.arcIn=arcIn;
/* v507: arcs on hold sit in their own list, so nothing that runs, scores or books arcs sees them */
function arcHeld(){return (S.arcHeld=Array.isArray(S.arcHeld)?S.arcHeld:[])}
function arcHeldOf(id){return arcHeld().find(a=>a.a===id)}
function aTeams(id){return (S.teams||[]).filter(t=>t.m.includes(id))}
function aMates(id){const s=new Set();aTeams(id).forEach(t=>t.m.forEach(x=>{if(x!==id)s.add(x)}));if(typeof fgKnown==='function'&&aW(id))fgKnown(aW(id)).forEach(o=>s.add(o.id));return [...s].filter(aMine)}
function aRoster(ex){ex=ex||[];return ownList('p').filter(w=>!w.inj&&!ex.includes(w.id)&&!w.retd)}
function aBest(l,f){let b=null,bv=-1e9;l.forEach(w=>{const v=f(w);if(v>bv){bv=v;b=w}});return b}
const aMate=(a,b)=>(S.chem&&S.chem[key(a.id,b.id)])||0;
/* the popularity of whoever this story builds: the successor in Passing the Torch / the Title, else the wrestler */
const ARC_BUILDS_B={torch:1,passtitle:1};
function aBuiltPop(k,id,o){const b=o&&o.b&&aW(o.b);if(ARC_BUILDS_B[k]&&b)return b.pop||0;const A=id&&aW(id);return A?(A.pop||0):null}
function aPopF(p){if(p==null)return 1;if(p>=ARC_STAR)return ARC_CPSTAR;if(p>=ARC_CPMID)return 1+(p-ARC_CPMID)*ARC_CPUP;return ARC_CP0+Math.max(0,p-ARC_CPLO)/(ARC_CPMID-ARC_CPLO)*(1-ARC_CP0)}
function aCost(k,id,o){const D=aDK(k);const base=typeof pCost==='function'?pCost():20;const c=base*(D.lane==='ring'||D.lane==='mic'?2:3)*aPopF(aBuiltPop(k,id,o));return Math.max(5,Math.round(c/5)*5)}
/* how much a payoff lifts someone on the way up: 1 at 45 or under, 0 at superstar, halved for each payoff they already had this season */
function aRiseF(w){if(!w||(w.pop||0)>=ARC_STAR)return 0;const n=(S.arcLog||[]).filter(e=>e.s===S.season&&(e.a===w.id||e.bb===w.id)).length;return clamp((ARC_STAR-(w.pop||0))/(ARC_STAR-ARC_CPLO),0,1)/Math.pow(2,n)}
window.aRiseF=aRiseF;window.aCost=aCost;
function aGrpOf(w){const g=typeof fgOf==='function'?fgOf(w):[];return g.filter(x=>x&&x!=='und')}
function aClash(x,y){return typeof grpPair==='function'&&grpPair(x,y)<0}
function aGood(x,y){return typeof grpPair==='function'&&grpPair(x,y)>=4&&x!==y}
function aStipFor(t){const sb=TRAITS[t]&&TRAITS[t].sb;if(!sb)return null;const l=Object.entries(sb).filter(([k])=>STIPS[k]&&!STIPS[k].ppv&&!STIPS[k].once&&(!STIPS[k].mt||STIPS[k].mt.includes('singles'))).sort((a,b)=>b[1]-a[1]);return l.length?l[0][0]:null}

/* an arc's turn: they end up on that side, and a turn they pitched and are still trialling is settled by it, so it can't undo the story later */
function aTurnTo(A,al){if(!A)return;if(A.al!==al){if(typeof pTurn==='function')pTurn(A);else alTurn(A,al)}A.turnW=AW();if(Array.isArray(S.trials))S.trials=S.trials.filter(t=>!(t.k==='turn'&&t.a===A.id))}
/* ---- a segment as the arcs see it ---- */
function aSegMatch(m,pos){const sh=typeof curShow==='function'?curShow():{};const win=m.nc?[]:(m.sides[m.winner]||[]);
 const ri=typeof riOn==='function'?riOn(m):null;
 /* every run-in in the segment, the opening first; a follow-up save says who it saved (p) */
 const ris=ri?[{x:ri.X.id,t:ri.T.id,k:ri.k}]:[];
 for(const {k,x,t,protect} of (typeof chaosPlan==='function'&&chaosPlan(m)?.beats)||[])if(CHAOS_ARRIVALS.includes(k))ris.push({x,t,k,p:protect});
 return {kind:'match',type:m.type,stip:typeof stipKey==='function'?stipKey(m):(m.stip||'std'),sides:m.sides,ids:m.sides.flat().filter(Boolean),win,fin:typeof finOf==='function'?finOf(m):'clean',pos:pos||'mid',ppv:!!(sh&&sh.ppv),title:m.title||null,nc:!!m.nc,ri:ris.length>0,ris}}
const sRun=(s,x,ks,t)=>(s.ris||[]).some(r=>r.x===x&&r.t===t&&ks.includes(r.k));
/* x saved b: b was in the match, and a follow-up save named them */
const sSave=(s,x,b,ok)=>s.kind==='match'&&s.ids.includes(b)&&s.ris.some(r=>r.x===x&&r.k==='save'&&(!r.p||r.p===b)&&(!ok||ok(r)));
function aSegPromo(p){const sh=typeof curShow==='function'?curShow():{};const ids=[p.a,p.b].filter(Boolean);return {kind:'promo',type:p.type,a:p.a,b:p.b||null,sides:[[p.a]].concat(p.b?[[p.b]]:[]),ids,win:[],ppv:!!(sh&&sh.ppv)}}
const sSide=(s,id)=>s.sides.findIndex(x=>x.includes(id));
const sSame=(s,a,b)=>s.kind==='match'&&s.ids.includes(a)&&s.ids.includes(b)&&sSide(s,a)===sSide(s,b);
const sVs=(s,a,b)=>s.kind==='match'&&s.ids.includes(a)&&s.ids.includes(b)&&sSide(s,a)!==sSide(s,b);
const sTog=(s,a,b)=>s.kind==='promo'&&s.ids.includes(a)&&s.ids.includes(b);
const sWon=(s,a)=>s.kind==='match'&&s.win.includes(a);
const sLost=(s,a)=>s.kind==='match'&&!s.nc&&s.ids.includes(a)&&s.win.length>0&&!s.win.includes(a);
const sOpps=(s,a)=>s.kind!=='match'?[]:s.sides.filter((x,i)=>i!==sSide(s,a)).flat();
const sSingles=s=>s.kind==='match'&&s.sides.length===2&&s.sides.every(x=>x.length===1);
const sBig=s=>s.ppv||s.pos==='me';

/* ---- the arcs ----
   lane: mic / ring / trait (traits, crowds, teams, popularity) / star (superstars only; turns can be star arcs too)
   pick(A): the people in it (b, c, t trait, g group) or null when it can't happen; step(s,a): a build step;
   ok(a): extra rule before the payoff opens; pay(s,a): the payoff; plan(a,stage): what to book (for the checklist's Book it);
   win(a,w,q): what they get (q 'great' or 'good'); also(a,s,notes): what happens on the payoff night whatever the quality;
   tell: the steps' labels in the progress display */
const ARC_PROVE_CROWD={good:.8,great:1.2};
const proveItFans=q=>Math.round(ARC_FANS*ARC_PROVE_CROWD[q]).toLocaleString('en-US');
const ARCS={
 heelturn:{lane:'mic',gets:'Mic, popularity and a feud with {B}, as a heel',star:1,i:'😈',n:'Heel Turn',need:3,
  d:'Team {A:them} with a face friend or partner until the cracks show, then {A:they} turns on {B:them}.',build:'On the same side as {B} (a match, or a promo together)',payoff:'Team with {B} again, and turn on {B:them}',
  tell:['Partners','Cracks showing','Breaking point'],
  pick:A=>{if(A.al!=='f')return null;const l=aMates(A.id).map(aW).filter(w=>w&&w.al==='f'&&!w.inj);const B=aBest(l.length?l:aRoster([A.id]).filter(w=>w.al==='f'),w=>aMate(A,w)*3+w.pop/10+(l.includes(w)?50:0));return B?{b:B.id}:null},
  step:(s,a)=>sSame(s,a.a,a.b)||sTog(s,a.a,a.b),pay:(s,a)=>sSame(s,a.a,a.b),
  plan:(a,st)=>st==='build'?[{kind:'promo',type:'rally',a:a.a,b:a.b},{kind:'match',type:'tag',side:[a.a,a.b],n:2}]:[{kind:'match',type:'tag',side:[a.a,a.b],n:2}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);aTurnTo(A,'h');bumpHeat(a.a,a.b,a.q==='great'?55:35,[],`${A.name} turned on ${B.name}`);mor(B,-6);n.push(`🔄😈 ${A.name} turns on ${B.name}! ${A.name} is a heel now.`)},
  win:(a,w,q)=>({mic:1,pop:q==='great'?3:1.5})},
 faceturn:{lane:'mic',gets:'Mic, popularity and {B} on {A:their} side, as a face',star:1,i:'🔄',n:'Face Turn',need:3,
  d:'Keep {A:them} close to a face until {A:they} can\'t stand by anymore, then {A:they} stands with {B:them}.',build:'In a segment with {B} (any side)',payoff:'On the same side as {B}: the turn',
  tell:['Watching','Second thoughts','Enough'],
  pick:A=>{if(A.al!=='h')return null;const B=aBest(aRoster([A.id]).filter(w=>w.al==='f'),w=>w.pop+aMate(A,w)*2);return B?{b:B.id}:null},
  step:(s,a)=>s.ids.includes(a.a)&&s.ids.includes(a.b),pay:(s,a)=>sSame(s,a.a,a.b),
  plan:(a,st)=>st==='build'?[{kind:'match',type:'singles',vs:[a.a,a.b]},{kind:'promo',type:'callout',a:a.a,b:a.b}]:[{kind:'match',type:'tag',side:[a.a,a.b],n:2}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);aTurnTo(A,'f');const k=key(a.a,a.b);S.chem[k]=clamp((S.chem[k]||0)+2,-5,6);n.push(`🔄 ${A.name} stands with ${B.name}! ${A.name} is a face now.`)},
  win:(a,w,q)=>({mic:1,pop:q==='great'?3:1.5})},
 betrayal:{lane:'mic',gets:'Mic, popularity and a blood feud with {B}',star:1,i:'🗡️',n:'Betrayal',need:3,
  d:'Two heels on top of the world, until one of them wants it all.',build:'On the same side as {B} (at least one win along the way)',payoff:'Team with {B}, then turn on {B:them}',
  tell:['Running buddies','Who\'s carrying who','Knife out'],
  pick:A=>{if(A.al!=='h')return null;const l=aMates(A.id).map(aW).filter(w=>w&&w.al==='h'&&!w.inj);const B=aBest(l.length?l:aRoster([A.id]).filter(w=>w.al==='h'),w=>aMate(A,w)*3+w.pop/10+(l.includes(w)?50:0));return B?{b:B.id}:null},
  step:(s,a)=>{const h=sSame(s,a.a,a.b);if(h&&sWon(s,a.a))a.wins=(a.wins||0)+1;return h},ok:a=>(a.wins||0)>=1,pay:(s,a)=>sSame(s,a.a,a.b),
  plan:(a,st)=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:st==='build'&&!(a.wins||0)?0:null}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);bumpHeat(a.a,a.b,a.q==='great'?85:60,[],`${A.name} betrayed ${B.name}`);mor(B,-8);(S.teams||[]).forEach(t=>{if(t.m.includes(a.a)&&t.m.includes(a.b))t.m=t.m.filter(x=>x!==a.a)});S.teams=(S.teams||[]).filter(t=>t.m.length>=2);
   const fr=typeof fgFriends==='function'?fgFriends(B):[];fr.filter(o=>o.id!==a.a).forEach(o=>mor(o,-4));
   n.push(`🗡️ ${A.name} turns on ${B.name}!${fr.some(o=>o.id===a.a)?` They were friends backstage, and the locker room takes it hard.`:''}`)},
  win:(a,w,q)=>({mic:1,pop:q==='great'?2:1})},
 voice:{lane:'mic',gets:'Mic',i:'🎙️',n:'Find Your Voice',need:3,
  d:'Promos against three different people, then call out someone bigger.',build:'A promo at 3★+ with someone new',payoff:'A promo with someone 10+ more popular than {A} was at the start (or your biggest star)',
  pick:A=>A.mic<90&&aRoster([A.id]).some(w=>w.pop>=A.pop+10)?{}:null,
  step:(s,a)=>{if(s.kind!=='promo'||!s.b||s.a!==a.a&&s.b!==a.a)return false;const o=s.a===a.a?s.b:s.a;a.opp=a.opp||[];if(a.opp.includes(o))return false;a.opp.push(o);return true},min:3,
  pay:(s,a)=>{if(s.kind!=='promo'||!s.ids.includes(a.a))return false;const o=s.a===a.a?s.b:s.a;return !!(o&&aW(o)&&aW(o).pop>=aVoiceBar(a))},
  plan:(a,st)=>{const A=aW(a.a);const o=st==='build'?aBest(aRoster([a.a]).filter(w=>!(a.opp||[]).includes(w.id)),w=>w.pop):aBest(aRoster([a.a]).filter(w=>w.pop>=aVoiceBar(a)),w=>-w.pop);return o?[{kind:'promo',type:st==='build'?'callout':'battle',a:a.a,b:o.id}]:null},
  win:(a,w,q)=>({mic:1.2})},
 mentor:{lane:'ring',gets:'In-ring (more, the bigger the gap), and {B} is happier',i:'🧓',n:'Mentor & Protégé',need:3,
  d:'Learn from a veteran in the ring, then step up against {B:them}.',build:'In a match with {B} (either side)',payoff:'A singles match against {B}',
  pick:A=>{const B=aBest(aRoster([A.id]).filter(w=>w.ring>=A.ring+15),w=>w.ring+aMate(A,w));return B?{b:B.id}:null},
  step:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&s.ids.includes(a.b),pay:(s,a)=>sSingles(s)&&sVs(s,a.a,a.b),
  plan:(a,st)=>st==='build'?[{kind:'match',type:'tag',side:[a.a,a.b],n:2},{kind:'match',type:'singles',vs:[a.a,a.b]}]:[{kind:'match',type:'singles',vs:[a.a,a.b]}],
  win:(a,w,q)=>{const B=aW(a.b);const gap=B?Math.max(0,B.ring-w.ring):15;if(B)mor(B,a.sl==='fraud'?-4:6);return {ring:1+gap/30}}},
 gauntlet:{lane:'ring',gets:'In-ring and popularity',i:'🪜',n:'The Road to Dad',need:3,
  d:'Beat three opponents, each more popular than the last, then a title match.',build:'A singles win over someone more popular than the last one',payoff:'A title match',
  pick:A=>Object.values(S.titles||{}).some(t=>t.kind==='singles'&&t.g===A.g&&t.holders.length&&!t.holders.includes(A.id))?{}:null,
  step:(s,a)=>{if(!sSingles(s)||!s.ids.includes(a.a))return false;const o=aW(sOpps(s,a.a)[0]);if(!o)return false;const lp=a.lp!=null?a.lp:aW(a.a).pop-15;if(o.pop<=lp||!sWon(s,a.a))return false;a.lp=o.pop;a.wins=(a.wins||0)+1;return true},
  pay:(s,a)=>s.kind==='match'&&!!s.title&&s.ids.includes(a.a),
  plan:(a,st)=>{const A=aW(a.a);if(st==='build'){const lp=a.lp!=null?a.lp:A.pop-15;const left=(a.need||3)-(a.have||0);const room=w=>new Set(aRoster([a.a]).filter(x=>x.pop>w.pop).map(x=>x.pop)).size>=left-1;/* two equally popular stars are one rung */return [{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>w.pop>lp&&w.pop<=lp+20&&room(w),win:0},{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>w.pop>lp&&room(w),win:0},{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>w.pop>lp,win:0}]}
   const t=Object.values(S.titles).find(t=>t.kind==='singles'&&t.g===A.g&&t.holders.length===1&&aMine(t.holders[0])&&!aW(t.holders[0]).inj&&t.holders[0]!==a.a);return t?[{kind:'match',type:'singles',vs:[t.holders[0],a.a],title:t.id}]:null},
  win:(a,w,q)=>({ring:1.1,pop:q==='great'?2.5:1})},
 ironman:{lane:'ring',gets:'In-ring, 50% more payoff fans, and on a great payoff Iron Body or Workhorse',i:'🔩',n:'Iron Man Run',need:4,
  d:'A match every single week, then the main event.',build:'A 2¼★+ match (no weeks off in between)',payoff:'The main event',
  pick:A=>A.ring<92?{}:null,
  step:(s,a)=>{if(s.kind!=='match'||!s.ids.includes(a.a))return false;if(a.lw!=null&&AW()>a.lw+1){a.have=0;a.st=[]}a.lw=AW();return true},min:2.25,pay:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&s.pos==='me',
  plan:(a,st)=>[{kind:'match',type:'singles',side:[a.a],n:1,main:st==='pay'?1:0}],
  win:(a,w,q)=>{if(q==='great'&&Array.isArray(w.tr)){const t=['iron','work'].find(x=>!w.tr.includes(x)&&TRAITS[x]);if(t&&aGiveTr(w,t))return {ring:1,fans:1.5,trait:t}}return {ring:1,fans:1.5}}},
 proveit:{lane:'ring',gets:`In-ring and ${proveItFans('good')}–${proveItFans('great')} extra {G} fans, based on the build`,i:'🥊',n:'Prove It',need:2,bstep:0,
  d:'Win over the crowd that doesn\'t get {A:them}, then face its favorite.',build:'A 1¾★+ win over a {G} wrestler',payoff:'A match against {B}',
  pick:A=>{const g=aGrpOf(A)[0];if(!g)return null;const l=aRoster([A.id]).filter(w=>aGrpOf(w).some(x=>aClash(g,x)));const B=aBest(l,w=>w.pop);return B?{b:B.id,g:aGrpOf(B).find(x=>aClash(g,x))}:null},
  recast:(A,o)=>{const g=aGrpOf(A)[0];const B=aW(o.b);return B?Object.assign({},o,{g:aGrpOf(B).find(x=>aClash(g,x))||o.g}):o},
  step:(s,a)=>sWon(s,a.a)&&sOpps(s,a.a).some(id=>aW(id)&&aGrpOf(aW(id)).includes(a.g)),min:1.75,pay:(s,a)=>sVs(s,a.a,a.b),
  plan:(a,st)=>st==='pay'?[{kind:'match',type:'singles',vs:[a.a,a.b]}]:[{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>w.id!==a.b&&aGrpOf(w).includes(a.g),win:0}],
  win:(a,w)=>{
   // The last rating is the payoff. This bonus comes from the build matches.
   const greatBuild=avg(a.st.slice(0,-1))>=ARC_GREAT-aEase(w);
   return {ring:1,grp:a.g,groupBonus:ARC_PROVE_CROWD[greatBuild?'great':'good']};
  }},
 trial:{lane:'ring',gets:'In-ring and popularity',i:'🔥',n:'Trial by Fire',need:2,
  d:'Lose to the best and look good doing it, then get the rematch.',build:'A 3★+ loss to someone 15+ more popular',payoff:'A singles match against someone 15+ more popular',
  pick:A=>A.pop<75&&aRoster([A.id]).some(w=>w.pop>=A.pop+15)?{}:null,
  step:(s,a)=>{const A=aW(a.a);if(!sLost(s,a.a))return false;return s.win.some(id=>aW(id)&&aW(id).pop>=A.pop+15)},min:3,
  pay:(s,a)=>{const A=aW(a.a);return sSingles(s)&&s.ids.includes(a.a)&&sOpps(s,a.a).some(id=>aW(id)&&aW(id).pop>=A.pop+15)},
  plan:(a,st)=>{const A=aW(a.a);return [{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>w.pop>=A.pop+15,win:st==='build'?1:null}]},
  win:(a,w,q)=>({ring:1,pop:q==='great'?3:1.5})},
 school:{lane:'trait',gets:'The {T} trait',i:'🎓',n:'Schooling',need:3,
  d:'Learn a new skill the hard way: the same kind of match, again and again.',build:'A {S} match (against at least 2 different people)',payoff:'A {S} match in the main event or on a PPV',
  pick:A=>{if(!Array.isArray(A.tr)||A.tr.length>=TR_SLOTS)return null;let o=[];try{o=trOptions(A,A.tr.length+1)}catch(e){}const t=o.find(t=>aStipFor(t));return t?{t,stip:aStipFor(t)}:null},
  step:(s,a)=>{if(s.kind!=='match'||!s.ids.includes(a.a)||s.stip!==a.stip)return false;a.opp=a.opp||[];sOpps(s,a.a).forEach(id=>{if(!a.opp.includes(id))a.opp.push(id)});return true},ok:a=>(a.opp||[]).length>=2,
  pay:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&s.stip===a.stip&&sBig(s),
  plan:(a,st)=>[{kind:'match',type:'singles',side:[a.a],n:1,stip:a.stip,main:st==='pay'?1:0,oppF:w=>!(st==='build'&&(a.opp||[]).length===1&&a.opp.includes(w.id))}],
  win:(a,w,q)=>aGiveTr(w,a.t)?{trait:a.t}:{}},
 tap:{lane:'trait',gets:'The Submission Specialist trait',i:'🦂',n:'Make Them Tap',need:3,
  d:'Win, win, win, then make a rival tap out in a Submission match.',build:'A win over someone new',payoff:'Win a Submission match against {B}',bstep:0,
  pick:A=>Array.isArray(A.tr)&&A.tr.length<TR_SLOTS&&!A.tr.includes('subs')&&TRAITS.subs?{t:'subs'}:null,
  step:(s,a)=>{if(!sWon(s,a.a))return false;a.opp=a.opp||[];const o=sOpps(s,a.a).filter(id=>!a.opp.includes(id));if(!o.length)return false;a.opp.push(...o);return true},
  pay:(s,a)=>sWon(s,a.a)&&s.stip==='sub'&&['clean','upset'].includes(s.fin)&&sOpps(s,a.a).includes(a.b),
  plan:(a,st)=>{const A=aW(a.a);if(st==='build')return [{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>!(a.opp||[]).includes(w.id),win:0}];
   return [{kind:'match',type:'singles',vs:[a.a,a.b],stip:'sub',win:0}]},
  win:(a,w,q)=>aGiveTr(w,'subs')?{trait:'subs'}:{}},
 cross:{lane:'trait',gets:'A second crowd: {G} (a good payoff gets {A:them} halfway there)',i:'🌉',n:'Crossover',need:3,
  d:'Win over a second crowd with good matches against its wrestlers.',build:'A 2½★+ match against a {G} wrestler',payoff:'A match against a {G} wrestler in the main event or on a PPV',
  pick:A=>{const g=aGrpOf(A);if(g.length!==1||A.fg2)return null;const opts=Object.keys(GRP_M).filter(x=>x!=='cas'&&aGood(g[0],x)&&aRoster([A.id]).some(w=>aGrpOf(w).includes(x)));if(!opts.length)return null;const r=seeded((S.seed||'')+'|arcx|'+A.id)();return {g:opts[Math.floor(r*opts.length)]}},
  step:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&sOpps(s,a.a).some(id=>aW(id)&&aGrpOf(aW(id)).includes(a.g)),min:2.5,
  pay:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&sBig(s)&&sOpps(s,a.a).some(id=>aW(id)&&aGrpOf(aW(id)).includes(a.g)),
  plan:(a,st)=>[{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>aGrpOf(w).includes(a.g),main:st==='pay'?1:0}],
  need2:a=>aW(a.a)&&aW(a.a).fgh===a.g?2:3,
  win:(a,w,q)=>{if(q==='great'||w.fgh===a.g){w.fg2=a.g;delete w.fgh;return {fg2:a.g}}w.fgh=a.g;return {fgh:a.g}}},
 team:{lane:'trait',gets:'A tag team with {B}',i:'🤝',n:'Form a Tag Team',need:3,
  d:'Put two of them together until they click.',build:'A tag match together at 2¾★+',payoff:'A tag team win together',
  pick:A=>{const l=aRoster([A.id]).filter(w=>!inTeam(A.id,w.id)&&!arcIn(w.id));const B=aBest(l,w=>{try{return teamParts(A,w).reduce((s,x)=>s+x.v,0)*3+w.pop/10}catch(e){return w.pop/10}});return B?{b:B.id}:null},
  step:(s,a)=>sSame(s,a.a,a.b)&&s.sides.every(x=>x.length===2),min:2.75,pay:(s,a)=>sSame(s,a.a,a.b)&&sWon(s,a.a),
  plan:(a,st)=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:st==='pay'?0:null}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);const nm=`${aLast(A)} & ${aLast(B)}`;S.teams=(S.teams||[]);if(!S.teams.some(t=>t.m.includes(a.a)&&t.m.includes(a.b)))S.teams.push({id:'t'+(typeof nextId==='function'?nextId():S.nid++),n:nm,type:'team',m:[a.a,a.b]});
   const k=key(a.a,a.b);S.chem[k]=clamp((S.chem[k]||0)+(a.q==='great'?3:1),-5,6);n.push(`🤝 ${nm} are officially a team.`)},
  win:()=>({})},
 faction:{lane:'trait',gets:'A faction with {B} and {C}',i:'👪',n:'Start a Faction',need:3,
  d:'Bring three together: matches side by side and rallies, then a trios win.',build:'On the same side as {B} or {C}, or a promo with one of them',payoff:'A trios win with {B} and {C}',
  pick:A=>{const l=aRoster([A.id]).filter(w=>w.g===A.g&&!arcIn(w.id)&&w.al===A.al).sort((x,y)=>(aMate(A,y)*3+y.pop/10)-(aMate(A,x)*3+x.pop/10));if(l.length<2)return null;if(aTeams(A.id).some(t=>t.type==='faction'))return null;return {b:l[0].id,c:l[1].id}},
  step:(s,a)=>sSame(s,a.a,a.b)||sSame(s,a.a,a.c)||sTog(s,a.a,a.b)||sTog(s,a.a,a.c),
  pay:(s,a)=>sSame(s,a.a,a.b)&&sSame(s,a.a,a.c)&&sWon(s,a.a),
  plan:(a,st)=>st==='build'?[{kind:'promo',type:'rally',a:a.a,b:(a.have||0)%2?a.c:a.b},{kind:'match',type:'tag',side:[a.a,(a.have||0)%2?a.c:a.b],n:2}]:[{kind:'match',type:'trios',side:[a.a,a.b,a.c],n:3,win:0}],
  also:(a,s,n)=>{const A=aW(a.a);const nm=`${aLast(A)}'s crew`;S.teams=S.teams||[];S.teams.push({id:'t'+(typeof nextId==='function'?nextId():S.nid++),n:nm,type:'faction',m:[a.a,a.b,a.c]});
   [[a.a,a.b],[a.a,a.c],[a.b,a.c]].forEach(([x,y])=>{const k=key(x,y);S.chem[k]=clamp((S.chem[k]||0)+(a.q==='great'?2:1),-5,6)});n.push(`👪 A new faction is born: ${nm}.`)},
  win:()=>({})},
 join:{lane:'trait',gets:'A place in {F}',i:'🚪',n:'Join a Faction',need:3,bstep:0,
  d:'Earn a place in an existing group by fighting at its side.',build:'On the same side as a member of {F}, or a promo with one',payoff:'A Faction Rally with a member of {F}: the induction',
  pick:A=>{const l=(S.teams||[]).filter(t=>(t.type==='faction'||t.type==='trios')&&!t.m.includes(A.id)&&t.m.filter(aMine).length>=2&&t.m.every(id=>!aW(id)||aW(id).g===A.g));const F=aBest(l.map(t=>({t,pop:t.m.reduce((x,id)=>x+(aW(id)?aW(id).pop:0),0)})),x=>x.pop);return F?{f:F.t.id,fn:F.t.n,b:F.t.m.filter(aMine)[0]}:null},
  mem:a=>{const t=(S.teams||[]).find(t=>t.id===a.f);return t?t.m:[]},
  step:(s,a)=>ARCS.join.mem(a).some(id=>id!==a.a&&(sSame(s,a.a,id)||sTog(s,a.a,id))),pay:(s,a)=>s.kind==='promo'&&s.type==='rally'&&ARCS.join.mem(a).some(id=>sTog(s,a.a,id)),
  plan:(a,st)=>{const m=ARCS.join.mem(a).filter(id=>id!==a.a&&aMine(id)&&!aW(id).inj);if(!m.length)return null;return st==='build'?[{kind:'match',type:'tag',side:[a.a,m[0]],n:2},{kind:'promo',type:'rally',a:m[0],b:a.a}]:[{kind:'promo',type:'rally',a:m[0],b:a.a}]},
  also:(a,s,n)=>{const t=(S.teams||[]).find(t=>t.id===a.f);if(t&&!t.m.includes(a.a)){t.m.push(a.a);t.m.forEach(x=>{if(x===a.a)return;const k=key(x,a.a);S.chem[k]=clamp((S.chem[k]||0)+(a.q==='great'?2:1),-5,6)});n.push(`🚪 ${aW(a.a).name} is officially part of ${t.n}.`)}},
  win:(a,w,q)=>({pop:q==='great'?2:1})},
 under:{lane:'trait',gets:'A jump in popularity',i:'🐶',n:'Underdog Run',need:2,
  d:'Lose well, keep coming back, then pull off the upset.',build:'A 2★+ loss',payoff:'Beat someone 20+ more popular',
  pick:A=>A.pop<70&&aRoster([A.id]).some(w=>w.pop>=A.pop+20)?{}:null,
  step:(s,a)=>sLost(s,a.a),min:2,pay:(s,a)=>sWon(s,a.a)&&sOpps(s,a.a).some(id=>aW(id)&&aW(id).pop>=aW(a.a).pop+20),
  plan:(a,st)=>{const A=aW(a.a);return [{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>w.pop>=A.pop+(st==='pay'?20:5),win:st==='pay'?0:1,fin:st==='pay'?'upset':null}]},
  win:(a,w,q)=>({pop:q==='great'?6:3.5})},
 retire:{lane:'trait',gets:'Popularity, and the loser retires',i:'🪦',n:'Force a Retirement',need:2,
  d:'Pick a rival, beat {B:them} twice as the feud boils over, then put {B:their} career on the line. The loser retires for good.',build:'A win over {B}; the feud heats up each time',payoff:'A Retirement match against {B}: whoever loses retires',heatStep:15,
  pick:A=>({}),
  step:(s,a)=>sWon(s,a.a)&&sOpps(s,a.a).includes(a.b),pay:(s,a)=>!s.nc&&sSingles(s)&&sVs(s,a.a,a.b),
  plan:(a,st)=>[{kind:'match',type:'singles',vs:[a.a,a.b],win:st==='build'?0:null}],
  also:(a,s,n)=>{const lo=s.win.includes(a.a)?a.b:s.win.includes(a.b)?a.a:null;if(lo)arcRetire(aW(lo),n,`${aW(lo).name} lost the Retirement match and walks away from the ring for good.`);if(lo===a.a)a.lost=1},
  win:(a,w,q)=>a.lost?{lost:1}:({pop:q==='great'?5:3})},
 stakes:{lane:'trait',gets:'Popularity for the winner; a hit for the loser (popularity and morale)',i:'✂️',n:'Stakes Match',need:2,
  d:'Pick a rival and build it into a feud so big something has to go on the line: the loser pays for it.',build:'Face {B} (a match or a promo); the feud heats up each time',payoff:'A singles match against {B}: the loser pays the price',heatStep:15,
  pick:A=>({}),
  step:(s,a)=>sVs(s,a.a,a.b)||sTog(s,a.a,a.b),pay:(s,a)=>{const stip=arcStoryOf(a)?.stip;return !s.nc&&sSingles(s)&&sVs(s,a.a,a.b)&&(!stip||s.stip===stip)},
  plan:(a,st)=>st==='build'?[{kind:'promo',type:'contract',a:a.a,b:a.b},{kind:'match',type:'singles',vs:[a.a,a.b]}]:[{kind:'match',type:'singles',vs:[a.a,a.b]}],
  also:(a,s,n)=>{const wi=s.win.includes(a.a)?a.a:s.win.includes(a.b)?a.b:null;const lo=wi===a.a?a.b:wi===a.b?a.a:null;if(!lo)return;popx(aW(lo),-4);mor(aW(lo),-6);popx(aW(wi),a.q==='great'?5:3);if(lo===a.a)a.lost=1;n.push(`✂️ ${aW(lo).name} lost, and pays the price.`)},
  win:(a,w,q)=>a.lost?{lost:1}:{}},
 torch:{lane:'star',gets:'A big popularity jump for {B}',i:'🔦',n:'Passing the Torch',need:3,
  d:'Work with a rising wrestler, then put {B:them} over clean.',build:'In a match with {B} (either side)',payoff:'{B} beats {A:them} clean in a singles match',
  pick:A=>{const B=aBest(aRoster([A.id]).filter(w=>w.pop<70&&w.pop>=40&&w.g===A.g),w=>w.ring+w.mic/2);return B?{b:B.id}:null},
  step:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&s.ids.includes(a.b),pay:(s,a)=>sSingles(s)&&sWon(s,a.b)&&sVs(s,a.a,a.b)&&s.fin==='clean',
  plan:(a,st)=>st==='build'?[{kind:'match',type:'tag',side:[a.a,a.b],n:2}]:[{kind:'match',type:'singles',vs:[a.b,a.a],win:0}],
  win:(a,w,q)=>{const B=aW(a.b);if(B){popx(B,q==='great'?8:5);mor(B,8)}return {}}},
 dream:{lane:'star',gets:'Popularity for both',i:'🌟',n:'Dream Match',need:2,
  d:'Two superstars talk their way into the match everyone wants.',build:'A promo with {B}',payoff:'A match against {B} on a PPV',
  pick:A=>{const r=seeded((S.seed||'')+'|dream|'+A.id+'|'+(A.arcN||0));const B=aBest(aRoster([A.id]).filter(w=>w.pop>=ARC_STAR&&!(recentMeets(A.id,w.id)||[]).length),w=>w.pop/10+r()*3);return B?{b:B.id}:null},
  step:(s,a)=>sTog(s,a.a,a.b),pay:(s,a)=>s.ppv&&sVs(s,a.a,a.b),
  plan:(a,st)=>st==='build'?[{kind:'promo',type:'callout',a:a.a,b:a.b}]:[{kind:'match',type:'singles',vs:[a.a,a.b],ppv:1}],
  win:(a,w,q)=>{const B=aW(a.b);if(B)popx(B,q==='great'?2:1);return {pop:q==='great'?2:1}}},
 farewell:{lane:'star',gets:'A huge payoff, then {A:they} retires a legend',i:'🎤',n:'Farewell Run',need:3,last:1,
  d:'One last run of big nights, then a final match, and {A:they} retires a legend.',build:'A 3½★+ match in the main event or on a PPV',payoff:'One final match',
  pick:A=>S.season>=2&&A.pop>=88?{}:null,
  step:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&sBig(s),min:3.5,pay:(s,a)=>s.kind==='match'&&s.ids.includes(a.a),
  plan:(a,st)=>[{kind:'match',type:'singles',side:[a.a],n:1,main:1}],
  also:(a,s,n)=>{arcRetire(aW(a.a),n,`${aW(a.a).name} says goodbye. A legend retires.`);if(typeof hbLog==='function')try{hbLog('farewell',a.a)}catch(e){}},
  win:()=>({fans:2})},
 /* ---- v427: more arcs, so a season's board has room (each runs once a season) ---- */
 shoot:{lane:'mic',star:1,i:'💣',n:'Shoot Promo',need:2,min:3.5,gets:'Mic, popularity and heat with {B} (a payoff under 2★ bombs and costs popularity)',
  d:'Blur the line on the mic until the whole building believes it, then aim it at {A:their} rival.',build:'A promo at 3½★+',payoff:'A promo against {B}',
  pick:A=>A.mic>=60?{}:null,bstep:0,
  step:(s,a)=>s.kind==='promo'&&s.ids.includes(a.a),pay:(s,a)=>sTog(s,a.a,a.b),
  plan:(a,st)=>[{kind:'promo',type:'callout',a:a.a,b:a.b}],
  also:(a,s,n)=>{const last=a.st[a.st.length-1]||3;bumpHeat(a.a,a.b,a.q==='great'?20:12,[],`${aW(a.a).name} went off-script`);if(last<2){popx(aW(a.a),-3);a.bomb=1;n.push(`💣 ${aW(a.a).name}'s shoot promo bombed.`)}},
  win:(a,w,q)=>a.bomb?{mic:.5}:({mic:1.3,pop:q==='great'?3:1})},
 cult:{lane:'mic',i:'🕯️',n:'Cult of Personality',need:3,gets:'A faction {A:they} leads, and Mic',
  d:'Talk people into following {A:them}, one promo at a time.',build:'A promo with someone new (a follower)',payoff:'A Faction Rally with one of the followers',bstep:0,
  pick:A=>A.mic>=65&&!aTeams(A.id).some(t=>t.type==='faction')?{}:null,
  step:(s,a)=>{if(s.kind!=='promo'||!s.b||!s.ids.includes(a.a))return false;const o=s.a===a.a?s.b:s.a;a.opp=a.opp||[];if(a.opp.includes(o))return false;a.opp.push(o);return true},
  pay:(s,a)=>s.kind==='promo'&&s.type==='rally'&&s.ids.includes(a.a)&&(a.opp||[]).some(id=>s.ids.includes(id))&&arcCultFollowers(a,s.ids).length===2,
  plan:(a,st)=>{if(st==='pay'){const f=(a.opp||[]).find(id=>aMine(id)&&!aW(id).inj);return f?[{kind:'promo',type:'rally',a:a.a,b:f}]:null}const A=aW(a.a);const nw=aRoster([a.a]).filter(w=>!(a.opp||[]).includes(w.id));const o=aBest(nw.filter(w=>w.al===A.al&&w.pop<A.pop),w=>w.pop+aMate(A,w)*3)||aBest(nw,w=>-w.pop+aMate(A,w)*3);return o?[{kind:'promo',type:'rally',a:a.a,b:o.id}]:null},
  also:(a,s,n)=>{const m=[a.a,...arcCultFollowers(a,s.kind==='match'?s.sides[sSide(s,a.a)]:s.ids)];if(m.length<3)return;const nm=`${aLast(aW(a.a))}'s following`;S.teams=S.teams||[];S.teams.push({id:'t'+(typeof nextId==='function'?nextId():S.nid++),n:nm,type:'faction',m});
   for(let i=0;i<m.length;i++)for(let j=i+1;j<m.length;j++){const k=key(m[i],m[j]);S.chem[k]=clamp((S.chem[k]||0)+(a.q==='great'?2:1),-5,6)}n.push(`🕯️ ${nm} is born.`)},
  win:(a,w,q)=>({mic:1})},
 redemption:{lane:'mic',i:'🌅',n:'Redemption Road',need:3,gets:'Mic, popularity and a big morale lift',
  d:'Put {A} on the mic to talk about the slump. Then book the wins that get {A:them} back to the main event.',build:'First a promo owning it, then wins',payoff:'A win in the main event',
  pick:A=>A.pop<ARC_STAR?{}:null,setup:(a,A)=>{mor(A,-8);newsP(`🌅 ${A.name} will address the slump on the mic before returning to the ring.`)},
  step:(s,a)=>(a.have||0)===0?s.kind==='promo'&&s.ids.includes(a.a):sWon(s,a.a),pay:(s,a)=>sWon(s,a.a)&&s.pos==='me',
  plan:(a,st)=>st==='build'&&!(a.have||0)?[{kind:'promo',type:'interview',a:a.a}]:[{kind:'match',type:'singles',side:[a.a],n:1,win:0,main:st==='pay'?1:0}],
  also:(a)=>{mor(aW(a.a),a.q==='great'?15:10)},win:(a,w,q)=>({mic:1,pop:q==='great'?2:1})},
 streak:{lane:'ring',i:'🔥',n:'Undefeated Streak',need:4,gets:'In-ring and popularity',
  d:'Win and keep winning. One loss and the streak starts over.',build:'A win (a loss starts it over)',payoff:'A main event or PPV win over someone more popular',
  pick:A=>({}),
  step:(s,a)=>{if(sLost(s,a.a)){a.have=0;a.st=[];return false}return sWon(s,a.a)},pay:(s,a)=>sWon(s,a.a)&&sBig(s)&&sOpps(s,a.a).some(id=>aW(id)&&aW(id).pop>aW(a.a).pop),
  plan:(a,st)=>{const A=aW(a.a);return [{kind:'match',type:'singles',side:[a.a],n:1,win:0,main:st==='pay'&&!curShow().ppv?1:0,oppF:st==='pay'?w=>w.pop>A.pop:w=>w.pop<=A.pop+5}].concat(st==='pay'?[]:[{kind:'match',type:'singles',side:[a.a],n:1,win:0}])},
  win:(a,w,q)=>({ring:1,pop:q==='great'?4:2})},
 comeback:{lane:'ring',i:'🩹',n:'Comeback',need:2,min:3,gets:'In-ring, popularity and a big morale lift',
  d:'A storyline injury takes {A:them} off TV for two weeks. Then the comeback, better than ever.',build:'A 3★+ match',payoff:'A PPV win',offTV:2,
  pick:A=>!A.inj&&!isChampW(A)?{}:null,setup:(a,A)=>{A.inj=Math.max(A.inj||0,2);A.angle=AW();a.end+=2;newsP(`🩹 ${A.name} is "injured" in an angle: off TV for two weeks, back for week ${S.week+2}. The comeback starts then.`)},
  step:(s,a)=>s.kind==='match'&&s.ids.includes(a.a),pay:(s,a)=>s.ppv&&sWon(s,a.a),
  plan:(a,st)=>[{kind:'match',type:'singles',side:[a.a],n:1,win:st==='pay'?0:null,ppv:st==='pay'?1:0}],
  also:(a)=>{mor(aW(a.a),a.q==='great'?12:6)},win:(a,w,q)=>({ring:1,pop:q==='great'?3:1.5})},
 fightchamp:{lane:'ring',star:1,i:'🏆',n:'Fighting Champion',need:3,min:3.5,gets:'In-ring, title prestige and popularity',
  d:'Defend the title against anyone, then defend it on the biggest stage.',build:'A 3½★+ title defense against a new challenger',payoff:'A title defense on a PPV',
  pick:A=>{const t=Object.values(S.titles||{}).find(t=>t.holders.includes(A.id));return t?{t2:t.id}:null},
  step:(s,a)=>{if(!(s.kind==='match'&&s.title===a.t2&&sWon(s,a.a)))return false;a.opp=a.opp||[];const o=sOpps(s,a.a).filter(id=>!a.opp.includes(id));if(!o.length)return false;a.opp.push(...o);return true},
  pay:(s,a)=>s.ppv&&s.title===a.t2&&s.ids.includes(a.a)&&!!S.titles[a.t2]?.holders.includes(a.a),
  plan:(a,st)=>{const t=S.titles[a.t2];if(!t||!t.holders.includes(a.a))return null;const h=t.holders.slice(),n=h.length;const base={kind:'match',type:'singles',side:h,n,title:a.t2,win:0,ppv:st==='pay'?1:0};if(st==='pay')return [base];
   const l=[Object.assign({},base,{oppF:w=>!(a.opp||[]).includes(w.id)})];
   /* team champions in a thin division: one new challenger is enough, the partner can be anyone */
   if(n>1){const pool=aRoster(h).filter(w=>w.g===t.g&&arcFit(w.id)&&!arcIn(w.id)).sort((x,y)=>y.pop-x.pop);const nw=pool.find(w=>!(a.opp||[]).includes(w.id));if(nw){const rest=pool.filter(w=>w.id!==nw.id).slice(0,n-1);if(rest.length===n-1)l.push({kind:'match',type:n===2?'tag':'trios',vs2:[h,[nw.id].concat(rest.map(w=>w.id))],title:a.t2,win:0})}}return l},
  also:(a)=>{const t=S.titles[a.t2];if(t)t.prestige=(t.prestige||0)+(a.q==='great'?5:3)},win:(a,w,q)=>({ring:1,pop:q==='great'?2:1})},
 techshow:{lane:'ring',i:'⚙️',n:'Technical Showcase',need:3,min:3,gets:'In-ring, and Technical fans',
  d:'Pure wrestling: clean finishes, no run-ins, against the best technicians.',build:'A clean 3★+ match against a Technical wrestler, no run-ins',payoff:'A 2 Out of 3 Falls or Iron Man match',
  pick:A=>(aGrpOf(A).includes('tech')||(A.tr||[]).some(t=>TRAITS[t]&&TRAITS[t].g==='tech'))&&aRoster([A.id]).some(w=>aGrpOf(w).includes('tech'))?{}:null,
  step:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&s.fin==='clean'&&!s.ri&&sOpps(s,a.a).some(id=>aW(id)&&aGrpOf(aW(id)).includes('tech')),
  pay:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&(s.stip==='twoof3'||s.stip==='iron'),
  plan:(a,st)=>[{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>aGrpOf(w).includes('tech'),stip:st==='pay'?(curShow().ppv?'iron':'twoof3'):'std'}],
  win:(a,w,q)=>({ring:1,grp:'tech'})},
 hometown:{lane:'trait',i:'🏠',n:'Hometown Hero',need:3,gets:'A big jump in popularity, and casual fans',
  d:'Win on TV week after week, then headline the show.',build:'A win',payoff:'The main event, or a match on a PPV',
  pick:A=>A.pop<85?{}:null,
  step:(s,a)=>sWon(s,a.a),pay:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&(s.ppv||s.pos==='me'),
  plan:(a,st)=>[{kind:'match',type:'singles',side:[a.a],n:1,win:st==='build'?0:null,main:st==='pay'?1:0}],
  win:(a,w,q)=>({pop:q==='great'?5:3,fans:1.5,cas:1})},
 breakup:{lane:'trait',i:'💔',n:'Tag Team Breakup',need:3,gets:'Two singles careers: popularity and a feud',
  d:'The team is falling apart. Let it, and turn partners into rivals.',build:'Two tag losses together, then a promo together',payoff:'A singles match against {B}',
  pick:A=>{const t=aTeams(A.id).find(t=>t.type==='team'&&t.m.length===2&&t.m.every(aMine));return t?{b:t.m.find(x=>x!==A.id)}:null},
  step:(s,a)=>(a.have||0)<2?sSame(s,a.a,a.b)&&sLost(s,a.a):sTog(s,a.a,a.b),pay:(s,a)=>sSingles(s)&&sVs(s,a.a,a.b),
  plan:(a,st)=>st==='pay'?[{kind:'match',type:'singles',vs:[a.a,a.b]}]:(a.have||0)<2?[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:1}]:[{kind:'promo',type:'callout',a:a.a,b:a.b}],
  also:(a,s,n)=>{S.teams=(S.teams||[]).filter(t=>!(t.type==='team'&&t.m.includes(a.a)&&t.m.includes(a.b)));bumpHeat(a.a,a.b,a.q==='great'?50:25,[],'The team split');const wi=s.win[0];if(wi&&aW(wi))popx(aW(wi),3);if(aW(a.b))popx(aW(a.b),a.q==='great'?2:1);n.push(`💔 ${aW(a.a).name} and ${aW(a.b).name} are done as a team.`)},
  win:(a,w,q)=>({pop:q==='great'?2:1})},
 reunion:{lane:'trait',i:'🔁',n:'Reunion',need:2,gets:'The team back together, with chemistry',
  d:'Old partners find their way back to each other.',build:'A save or a promo with {B}',payoff:'A tag win with {B}',
  pick:A=>({}),
  step:(s,a)=>sTog(s,a.a,a.b)||sSame(s,a.a,a.b),pay:(s,a)=>sSame(s,a.a,a.b)&&sWon(s,a.a),
  plan:(a,st)=>st==='build'?[{kind:'promo',type:'rally',a:a.a,b:a.b},{kind:'match',type:'tag',side:[a.a,a.b],n:2}]:[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:0}],
  also:(a,s,n)=>{const nm=`${aLast(aW(a.a))} & ${aLast(aW(a.b))}`;S.teams=S.teams||[];if(!S.teams.some(t=>t.m.includes(a.a)&&t.m.includes(a.b)))S.teams.push({id:'t'+(typeof nextId==='function'?nextId():S.nid++),n:nm,type:'team',m:[a.a,a.b]});const k=key(a.a,a.b);S.chem[k]=clamp((S.chem[k]||0)+(a.q==='great'?3:2),-5,6);n.push(`🔁 ${nm} are back together.`)},
  win:(a,w,q)=>({pop:q==='great'?2:1})},
 hardcore:{lane:'trait',i:'🩸',n:'Hardcore Initiation',need:3,gets:'The {T} trait, and Bloodhound fans',
  d:'Earn your stripes in the rough stuff, then survive a deathmatch.',build:'A hardcore stipulation match (Street Fight, No DQ, Tables…)',payoff:'A deathmatch (Barbed Wire, Texas Death, Lights Out) on a PPV',
  pick:A=>{if(!Array.isArray(A.tr)||A.tr.length>=TR_SLOTS)return null;const t=['bleed','hard'].find(x=>!A.tr.includes(x)&&TRAITS[x]);return t?{t}:null},
  step:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&STIPS[s.stip]&&STIPS[s.stip].g==='hard',pay:(s,a)=>s.ppv&&s.ids.includes(a.a)&&['barbed','texas','lights'].includes(s.stip),
  plan:(a,st)=>[{kind:'match',type:'singles',side:[a.a],n:1,stip:st==='pay'?'texas':'street',ppv:st==='pay'?1:0}],
  win:(a,w,q)=>aGiveTr(w,a.t)?{trait:a.t,grp:'blood'}:{grp:'blood'}},
 flyer:{lane:'trait',i:'🪂',n:'High-Flyer Showcase',need:3,min:2.75,gets:'The {T} trait, and Flippy fans',
  d:'Spotfests and ladders until the highlight reels can\'t keep up.',build:'A 2¾★+ Ladder, Tornado Tag or multi-person match',payoff:'A Ladder match on a PPV',
  pick:A=>{if(!Array.isArray(A.tr)||A.tr.length>=TR_SLOTS)return null;const t=['dare','hilite'].find(x=>!A.tr.includes(x)&&TRAITS[x]&&(typeof trOkFor!=='function'||trOkFor(A,x)));return t?{t}:null},
  step:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&(s.stip==='ladder'||s.stip==='tornado'||s.sides.length>=3),pay:(s,a)=>s.ppv&&s.ids.includes(a.a)&&s.stip==='ladder',
  plan:(a,st)=>[{kind:'match',type:'singles',side:[a.a],n:1,stip:'ladder',ppv:st==='pay'?1:0}],
  win:(a,w,q)=>aGiveTr(w,a.t)?{trait:a.t,grp:'flip'}:{grp:'flip'}},
 rebrand:{lane:'trait',i:'🎭',n:'Rebrand',need:3,gets:'A new name and look, face or heel, a debut pop and Mic',
  d:'Tease a new character in vignettes, then debut it.',build:'A Backstage Vignette',min:ARC_VIGMIN,payoff:'The new character\'s debut (a promo)',
  pick:A=>A.pop<75&&!A.rbArc?{}:null,
  step:(s,a)=>s.kind==='promo'&&s.type==='vignette'&&s.a===a.a,pay:(s,a)=>s.kind==='promo'&&s.a===a.a&&s.type!=='vignette',
  plan:(a,st)=>[{kind:'promo',type:st==='pay'?'openc':'vignette',a:a.a}],
  also:(a,s,n)=>{const w=aW(a.a);w.rbArc=AW();w.rbDue=1;n.push(`🎭 ${w.name} debuts a whole new character. Open ${aPr(w,'their')} profile to name it.`)},
  win:(a,w,q)=>({mic:.8,pop:q==='great'?6:3})},
 lastchase:{lane:'star',i:'⏳',n:'Last Chase',need:3,gets:'A huge payoff on the night, and popularity',
  d:'A veteran superstar\'s last run at the gold.',build:'A win over someone 80+ popularity',payoff:'A title match on a PPV',
  pick:A=>S.season>=2&&Object.values(S.titles||{}).some(t=>t.kind==='singles'&&t.g===A.g&&t.holders.length&&!t.holders.includes(A.id))?{}:null,
  step:(s,a)=>sWon(s,a.a)&&sOpps(s,a.a).some(id=>aW(id)&&aW(id).pop>=80),pay:(s,a)=>{
   if(!s.ppv||!s.title||!s.ids.includes(a.a))return false;
   if(a.sl!=='hangup')return true;
   const holders=S.titles[s.title]?.holders||[];
   return sSingles(s)&&holders.length===1&&sVs(s,a.a,holders[0])
  },
  plan:(a,st)=>{const A=aW(a.a);if(st==='build')return [{kind:'match',type:'singles',side:[a.a],n:1,win:0,oppF:w=>w.pop>=80}];const t=Object.values(S.titles).find(t=>t.kind==='singles'&&t.g===A.g&&t.holders.length===1&&aMine(t.holders[0])&&!aW(t.holders[0]).inj&&t.holders[0]!==a.a);return t?[{kind:'match',type:'singles',vs:[t.holders[0],a.a],title:t.id,ppv:1}]:null},
  win:(a,w,q)=>({pop:q==='great'?2:1})},
 passtitle:{lane:'star',i:'🏅',n:'Passing the Title',need:3,gets:'A champion is made: a big popularity jump for {B}',
  d:'A champion superstar builds up {A:their} successor, then hands {B:them} the belt.',build:'In a segment with {B}',payoff:'{B} wins the title from {A:them}, clean',
  pick:A=>{const t=Object.values(S.titles||{}).find(t=>t.kind==='singles'&&t.holders.length===1&&t.holders[0]===A.id);if(!t)return null;const B=aBest(aRoster([A.id]).filter(w=>w.pop<70&&w.pop>=40&&w.g===A.g),w=>w.ring+w.mic/2);return B?{b:B.id,t2:t.id}:null},
  step:(s,a)=>s.ids.includes(a.a)&&s.ids.includes(a.b),pay:(s,a)=>s.title===a.t2&&sSingles(s)&&sWon(s,a.b)&&sVs(s,a.a,a.b)&&s.fin==='clean'&&!!S.titles[a.t2]?.holders.includes(a.a),
  plan:(a,st)=>st==='build'?[{kind:'match',type:'tag',side:[a.a,a.b],n:2}]:[{kind:'match',type:'singles',vs:[a.b,a.a],title:a.t2,win:0}],
  win:(a,w,q)=>{const B=aW(a.b);if(B){popx(B,q==='great'?8:5);mor(B,10)}return {}}},

 /* ---- v429: arcs from Josh's storylines ---- */
 copycat:{lane:'trait',i:'🪞',n:'Copycat',need:3,gets:'Popularity if it works (a great payoff also takes some of {B}\'s popularity and crowd)',
  d:'Dress like {B:them}, talk like {B:them}, wrestle like {B:them}, then face the original. It could get {A:them} over, or crash and burn.',build:'A segment dressed as {B} (a promo or a match)',payoff:'A match against {B}',
  pick:A=>{if(A.pop>=80)return null;const B=aBest(aRoster([A.id]).filter(w=>w.pop>=A.pop+10&&w.g===A.g),w=>w.pop);return B?{b:B.id}:null},bstep:0,
  step:(s,a)=>s.ids.includes(a.a),pay:(s,a)=>sVs(s,a.a,a.b),
  plan:(a,st)=>st==='pay'?[{kind:'match',type:'singles',vs:[a.a,a.b]}]:[{kind:'promo',type:'callout',a:a.a,b:a.b},{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>w.id!==a.b}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);const last=a.st[a.st.length-1]||3;if(last<2.5){popx(A,-4);a.bomb=1;n.push(`🪞 ${A.name}'s copycat act crashed and burned.`);return}
   if(a.q==='great'){popx(B,-2);const g=aGrpOf(B)[0];if(g&&!aGrpOf(A).includes(g)&&!A.fg2)A.fg2=g;n.push(`🪞 The crowd is buying ${A.name} as the better version of ${B.name}.`)}},
  win:(a,w,q)=>a.bomb?{}:({pop:q==='great'?5:2.5})},
 transform:{lane:'trait',i:'💪',n:'Transformation',need:4,gets:'The {T} trait, and In-ring',
  d:'A month of backstage promos in the weight room, then {A:they} shows up a different animal.',build:'A Backstage Vignette',min:ARC_VIGMIN,payoff:'A match on a PPV',
  pick:A=>{if(!Array.isArray(A.tr)||A.tr.length>=TR_SLOTS)return null;const t=['monster','hard'].find(x=>!A.tr.includes(x)&&TRAITS[x]&&!(x==='monster'&&A.tr.includes('under')));return t?{t}:null},
  step:(s,a)=>s.kind==='promo'&&s.type==='vignette'&&s.a===a.a,pay:(s,a)=>s.ppv&&s.kind==='match'&&s.ids.includes(a.a),
  plan:(a,st)=>st==='build'?[{kind:'promo',type:'vignette',a:a.a}]:[{kind:'match',type:'singles',side:[a.a],n:1,win:0,ppv:1}],
  win:(a,w,q)=>aGiveTr(w,a.t)?{trait:a.t,ring:q==='great'?1:.75}:{ring:q==='great'?1:.75}},
 factionwar:{lane:'trait',i:'⚔️',n:'Faction War',need:3,gets:'Popularity for the winners, and heat across both factions',
  d:'Two factions go to war: {A:theirs} and {B}\'s. If either doesn\'t have one yet, it forms now. Then they settle it on the biggest stage.',build:'A trios match against {B}\'s side, or a Faction Rally with {A:their} own',payoff:'A multi-person war against {B}\'s side on a PPV',
  pick:A=>aRoster([A.id]).filter(w=>w.g===A.g).length>=5?{}:null,
  setup:(a,A)=>{const own=(t,id,ex)=>(t.type==='faction'||t.type==='trios')&&t.m.includes(id)&&!t.m.includes(ex[0])&&t.m.filter(x=>aMine(x)&&!ex.includes(x)).length>=3;const mk=(L,ex)=>{let F=(S.teams||[]).find(t=>own(t,L.id,ex));if(F)return F;
    const two=aRoster([L.id].concat(ex)).filter(w=>w.g===L.g&&!arcIn(w.id)&&!ex.includes(w.id)).sort((x,y)=>(aMate(L,y)*3+y.pop/10+(y.al===L.al?5:0))-(aMate(L,x)*3+x.pop/10+(x.al===L.al?5:0))).slice(0,2);
    F={id:'t'+(typeof nextId==='function'?nextId():S.nid++),n:`${aLast(L)}'s crew`,type:'faction',m:[L.id].concat(two.map(w=>w.id))};S.teams=(S.teams||[]).concat([F]);newsP(`⚔️ ${F.n} forms around ${L.name}.`);return F};
   const B=aW(a.b);const F=mk(A,[a.b]);const G=mk(B,F.m);a.f=F.id;a.fn=F.n;a.f2=G.id;a.fn2=G.n},
  fm:(a,k)=>{const t=(S.teams||[]).find(t=>t.id===(k===2?a.f2:a.f));if(!t)return [];const l=t.m.filter(aMine);if(k!==2)return l;
   /* v478: someone in both factions fights for {A}'s side, never both sides of the same match */
   const F=ARCS.factionwar.fm(a,1);return l.filter(id=>id!==a.a&&!F.includes(id))},
  step:(s,a)=>{const F=ARCS.factionwar.fm(a,1),G=ARCS.factionwar.fm(a,2);if(s.kind==='promo')return s.type==='rally'&&F.some(id=>id!==a.a&&sTog(s,a.a,id));return s.kind==='match'&&s.ids.includes(a.a)&&sOpps(s,a.a).some(id=>G.includes(id))},
  pay:(s,a)=>{const G=ARCS.factionwar.fm(a,2);return s.ppv&&s.kind==='match'&&s.ids.includes(a.a)&&s.ids.length>=6&&sOpps(s,a.a).filter(id=>G.includes(id)).length>=2},
  plan:(a,st)=>{const F=ARCS.factionwar.fm(a,1).filter(id=>id!==a.a&&!aW(id).inj),G=ARCS.factionwar.fm(a,2).filter(id=>!aW(id).inj);if(F.length<2||G.length<3)return st==='build'&&F.length?[{kind:'promo',type:'rally',a:a.a,b:F[0]}]:null;
   const m={kind:'match',type:'trios',vs2:[[a.a,F[0],F[1]],G.slice(0,3)]};if(st==='pay'){m.ppv=1;m.stip='anarchy';m.win=0}return st==='build'?[m,{kind:'promo',type:'rally',a:a.a,b:F[0]}]:[m]},
  also:(a,s,n)=>{const F=ARCS.factionwar.fm(a,1),G=ARCS.factionwar.fm(a,2);F.forEach(x=>G.forEach(y=>bumpHeat(x,y,a.q==='great'?15:8,[],'Faction war')));s.win.forEach(id=>{if(aW(id))popx(aW(id),a.q==='great'?3:1.5)});n.push(`⚔️ The war between ${a.fn} and ${a.fn2} comes to a head.`)},
  win:()=>({})},

 /* ---- v431: arcs from Josh's second round of storylines ---- */
 groundswell:{lane:'trait',i:'📣',n:'Groundswell',need:3,offShow:1,gets:'A huge jump in popularity and a wave of fans, after a few lean weeks',
  d:'Keep {A:them} off TV (or squash {A:them}) while the crowd gets louder and angrier every week. Then give {A:them} the big win.',build:'Leave {A:them} off the show, or have {A:them} lose a squash (it costs you some fans each week)',payoff:'A big win: the main event or on a PPV',
  pick:A=>A.pop<70?{}:null,step:()=>false,pay:(s,a)=>sWon(s,a.a)&&sBig(s),
  plan:(a,st)=>st==='pay'?[{kind:'match',type:'singles',side:[a.a],n:1,win:0,main:curShow().ppv?0:1}]:null,
  win:(a,w,q)=>({pop:q==='great'?10:6,fans:3})},
 breakfree:{lane:'mic',i:'⛓️',n:'Breaking Free',need:3,gets:'A face turn, popularity, a big morale lift and a feud with {B}',
  d:'Weeks of torment at the side of a heel leader, until {A:they} finally turns on {B:them}.',build:'On the same side as {B} (a match, or a promo together)',payoff:'Side with {B} one last time, then turn on {B:them}',
  pick:A=>({}),
  step:(s,a)=>sSame(s,a.a,a.b)||sTog(s,a.a,a.b),pay:(s,a)=>sSame(s,a.a,a.b)||sTog(s,a.a,a.b),
  plan:(a,st)=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:st==='build'?1:null},{kind:'promo',type:'rally',a:a.b,b:a.a}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);aTurnTo(A,'f');bumpHeat(a.a,a.b,a.q==='great'?60:40,[],`${A.name} broke free of ${B.name}`);
   (S.teams||[]).forEach(t=>{if(t.m.includes(a.a)&&t.m.includes(a.b))t.m=t.m.filter(x=>x!==a.a)});S.teams=(S.teams||[]).filter(t=>t.m.length>=2);mor(A,a.q==='great'?12:8);n.push(`⛓️ ${A.name} has had enough, and turns on ${B.name}!`)},
  win:(a,w,q)=>({mic:.8,pop:q==='great'?4:2})},
 sellout:{lane:'trait',i:'👔',n:'The Corporate Offer',need:3,choice:[{k:'sign',n:'👔 Sign',d:'{A:They} shaves {A:their} head in the ring and cuts a live promo selling baby powder, for a top spot. {A:They} turns heel if {A:they} was a face.'},{k:'refuse',n:'✊ Refuse',d:'{A:They} stays true to {A:themself} and the fans. {A:They} turns face if {A:they} was a heel.'}],
  gets:'Your call at the payoff: a top spot and money as a heel (sign), or the fans\' love as a face (refuse)',
  d:'On the verge of stardom, an evil corporate force comes courting. Right before the payoff, you decide what {A:they} chooses.',build:'A promo (the corporation makes its pitch)',payoff:'A main event or PPV match: the decision',
  pick:A=>A.pop>=50&&A.pop<ARC_STAR?{}:null,
  step:(s,a)=>s.kind==='promo'&&s.ids.includes(a.a),pay:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&sBig(s),
  plan:(a,st)=>st==='build'?[{kind:'promo',type:'interview',a:a.a}]:[{kind:'match',type:'singles',side:[a.a],n:1,main:curShow().ppv?0:1}],
  also:(a,s,n)=>{const A=aW(a.a);if(!a.choice)a.choice=seeded((S.seed||'')+'|sell|'+a.id)()<.5?'sign':'refuse';
   if(a.choice==='sign'){aTurnTo(A,'h');popx(A,a.q==='great'?8:5);S.money.p+=Math.round(aCost('sellout')*4);mor(A,4);n.push(`👔 ${A.name} signs with the corporation, shaves ${aPr(A,'their')} head in the middle of the ring and cuts a live promo selling baby powder. A top spot awaits.`)}
   else{aTurnTo(A,'f');popx(A,a.q==='great'?5:3);mor(A,a.q==='great'?14:8);n.push(`✊ ${A.name} turns the corporation down, and the crowd loves ${aPr(A,'them')} for it.`)}},
  win:(a,w,q)=>a.choice==='refuse'?{fans:2}:{}},
 absolute:{lane:'ring',star:1,i:'👑',n:'Absolute Power',need:3,gets:'Heat with {B}, and popularity for whoever wins the final match (more if {B} stops {A:them})',
  d:'A champion corrupted by the title will do anything to keep it, until someone has to stop {A:them} at any cost.',build:'A title defense {A:they} wins however {A:they} can (a dirty finish or a run-in counts)',payoff:'A title match against {B} on a PPV',
  pick:A=>{const t=Object.values(S.titles||{}).find(t=>t.kind==='singles'&&t.holders.length===1&&t.holders[0]===A.id);return t?{t2:t.id}:null},
  step:(s,a)=>{if(!(s.kind==='match'&&s.title===a.t2&&sWon(s,a.a)))return false;if((a.have||0)>=1){const A=aW(a.a);if(A.al==='f')aTurnTo(A,'h')}return true},
  pay:(s,a)=>s.ppv&&s.title===a.t2&&sVs(s,a.a,a.b)&&!!S.titles[a.t2]?.holders.includes(a.a),
  plan:(a,st)=>{const t=S.titles[a.t2];if(!t||!t.holders.includes(a.a))return null;return st==='build'?[{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>w.id!==a.b,title:a.t2,win:0,fin:'cheat'}]:[{kind:'match',type:'singles',vs:[a.a,a.b],title:a.t2,ppv:1}]},
  also:(a,s,n)=>{const wi=s.win[0];bumpHeat(a.a,a.b,40,[],'Absolute power');if(wi===a.b){popx(aW(a.b),a.q==='great'?8:5);n.push(`👑 ${aW(a.b).name} stops ${aW(a.a).name} at last.`)}else if(wi===a.a){popx(aW(a.a),3);n.push(`👑 Nobody can stop ${aW(a.a).name}. Not yet.`)}},
  win:()=>({})},
 earnfight:{lane:'ring',i:'🪓',n:'The Gauntlet',need:3,heatStep:10,bstep:0,gets:'In-ring, popularity, and {B} at last on a PPV',
  d:'Win stipulation matches against new opponents, a different stipulation every time, as the feud with {B} heats up. Then face {B:them} on a PPV.',build:'A win over someone new in a stipulation match, a different stipulation every stop (each stop heats up the feud with {B})',payoff:'A PPV match against {B}',
  pick:A=>({}),
  step:(s,a)=>{if(!sWon(s,a.a)||sOpps(s,a.a).includes(a.b))return false;if(!s.stip||s.stip==='std'||(a.stp||[]).includes(s.stip))return false;a.opp=a.opp||[];const o=sOpps(s,a.a).filter(id=>!a.opp.includes(id));if(!o.length)return false;a.opp.push(...o);(a.stp=a.stp||[]).push(s.stip);return true},
  pay:(s,a)=>s.ppv&&sVs(s,a.a,a.b),
  plan:(a,st)=>st==='build'?[{kind:'match',type:'singles',side:[a.a],n:1,win:0,stip:['street','nodq','tables','falls','ladder','dog','sub','twoof3','lights'].find(k=>!(a.stp||[]).includes(k)),oppF:w=>w.id!==a.b&&!(a.opp||[]).includes(w.id)}]:[{kind:'match',type:'singles',vs:[a.a,a.b],ppv:1}],
  win:(a,w,q)=>({ring:1,pop:q==='great'?3:1.5})},
};
/* ---- v436: arcs from Josh's fourth round of storylines. Each lays out its own stops (stops: name n, text b, test s, plan p, min);
   aStopArc turns them into the arc's build steps. ---- */
/* an arc built from a list of stops (shared by the arc packs below) */
function aStopArc(D){const st=D.stops;const at=a=>st[Math.min((a&&a.have)||0,st.length-1)];D.need=st.length;D.builds=st.map(x=>x.b);D.mins=st.map(x=>x.min!=null?x.min:x.s&&x.s.vig?ARC_VIGMIN:ARC_MIN);D.build=st[0].b;
  if(!D.tell)D.tell=st.map(x=>x.n||'');D.step=(s,a)=>at(a).s(s,a);D.plan=(a,stg)=>stg==='build'?(at(a).p?at(a).p(a):null):D.pplan(a)}
{const vig=(s,a)=>s.kind==='promo'&&s.type==='vignette'&&s.a===a.a;vig.vig=1;const pVig=a=>[{kind:'promo',type:'vignette',a:a.a}];
 const tog=(s,a)=>sTog(s,a.a,a.b);const pTog=(t,bFirst)=>a=>[{kind:'promo',type:t,a:bFirst?a.b:a.a,b:bFirst?a.a:a.b}];
 const withB=(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&s.ids.includes(a.b);
 const fac=A=>aTeams(A.id).find(t=>(t.type==='faction'||t.type==='trios')&&t.m.filter(id=>id!==A.id&&aMine(id)).length>=2);
 const facM=a=>{const t=(S.teams||[]).find(t=>t.id===a.f);return t?t.m.filter(id=>id!==a.a&&aMine(id)):[]};
 const mkTeam=(n,m,type)=>{S.teams=S.teams||[];const t={id:'t'+(typeof nextId==='function'?nextId():S.nid++),n,type,m};S.teams.push(t);return t};
 const chemUp=(m,v)=>{for(let i=0;i<m.length;i++)for(let j=i+1;j<m.length;j++){const k=key(m[i],m[j]);S.chem[k]=clamp((S.chem[k]||0)+v,-5,6)}};
 const peace=(x,y,how)=>{const k=key(x,y);if(S.heat&&S.heat[k]>0&&typeof endFeud==='function')endFeud(k,how,'🤝')};
 const turnTo=aTurnTo;
 Object.assign(ARCS,{
 number:{lane:'ring',i:'🧨',n:'Got Your Number',bstep:0,gets:'In-ring, and on a great payoff Daredevil',
  d:'{B} has {A:their} number. {A:They} loses to {B:them} again and again, until {A:they} comes up with a move too dangerous for anyone else to try. Then {A:they} tries it.',
  payoff:'A singles win over {B}: the move',
  pick:A=>A.ring<92?{}:null,
  stops:[{n:'Beaten',b:'A loss to {B}',s:(s,a)=>sLost(s,a.a)&&sOpps(s,a.a).includes(a.b),p:a=>[{kind:'match',type:'singles',vs:[a.a,a.b],win:1}]},
   {n:'Beaten again',b:'Another loss to {B}',s:(s,a)=>sLost(s,a.a)&&sOpps(s,a.a).includes(a.b),p:a=>[{kind:'match',type:'singles',vs:[a.a,a.b],win:1}]},
   {n:'Back to the drawing board',b:'A Backstage Vignette: a move too dangerous for anyone else',s:vig,p:pVig}],
  pay:(s,a)=>sSingles(s)&&sWon(s,a.a)&&sOpps(s,a.a).includes(a.b),pplan:a=>[{kind:'match',type:'singles',vs:[a.a,a.b],win:0}],
  also:(a,s,n)=>{n.push(`🧨 ${aW(a.a).name} hits the move nobody else would dare, and finally beats ${aW(a.b).name}.`)},
  win:(a,w,q)=>{if(q==='great'&&Array.isArray(w.tr)&&!w.tr.includes('dare')&&TRAITS.dare&&aGiveTr(w,'dare'))return {ring:1,trait:'dare'};return {ring:1.2}}},
 wedding:{lane:'trait',star:1,i:'💒',n:'The Wedding',bstep:0,gets:'Popularity and either a three-way feud or a throuple',
  d:'{B} and {C} are getting married, until {A} reveals {A:they}\'s been married to both of them all along. They settle it three ways, then you decide how it ends.',
  payoff:'A triple threat: {A}, {B} and {C}. Then they all break up, or form a throuple',
  pick:A=>aRoster([A.id]).length>=2?{}:null,
  stops:[{n:'The engagement',b:'A Backstage Vignette with {B} and {C}: the proposal',min:2,s:(s,a)=>s.kind==='promo'&&sTog(s,a.b,a.c),p:a=>[{kind:'promo',type:'vignette',a:a.b,b:a.c}]},
   {n:'Speak now',b:'A promo with {B}: {A} objects. {A:They}\'s been married to {B:them} all along',s:tog,p:pTog('battle')},
   {n:'Married twice',b:'A promo with {C}: and to {C:them} as well',s:(s,a)=>sTog(s,a.a,a.c),p:a=>[{kind:'promo',type:'callout',a:a.a,b:a.c}]}],
  pay:(s,a)=>s.kind==='match'&&s.sides.length===3&&new Set([a.a,a.b,a.c].map(id=>sSide(s,id))).size===3&&![a.a,a.b,a.c].some(id=>sSide(s,id)<0),
  pplan:a=>[{kind:'match',type:'triple',vs2:[[a.a],[a.b],[a.c]]}],
  choice:[{k:'split',n:'💔 They all break up',d:'The booked winner survives the brawl. All three become rivals.'},{k:'throuple',n:'💞 They form a throuple',d:'No contest. All three form a faction and gain chemistry.'}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b),C=aW(a.c);if(!a.choice)a.choice=seeded((S.seed||'')+'|wed|'+a.id)()<.5?'split':'throuple';const m=[a.a,a.b,a.c];
   (S.teams||[]).forEach(t=>{if(t.type==='team'&&t.m.includes(a.b)&&t.m.includes(a.c))t.m=t.m.filter(x=>x!==a.c)});S.teams=(S.teams||[]).filter(t=>t.m.length>=2);
   if(a.choice==='throuple'){m.forEach((x,i)=>m.slice(i+1).forEach(y=>peace(x,y,'They became a throuple')));chemUp(m,a.q==='great'?3:2);const t=mkTeam(`${aLast(A)}, ${aLast(B)} & ${aLast(C)}`,m,'faction');n.push(`💞 ${A.name}, ${B.name} and ${C.name} are a throuple now: ${t.n}.`)}
   else{m.forEach((x,i)=>m.slice(i+1).forEach(y=>bumpHeat(x,y,a.q==='great'?40:25,[],'The wedding from hell')));chemUp([a.b,a.c],-2);[B,C].forEach(w=>mor(w,-4));n.push(`💔 The wedding is off. ${A.name}, ${B.name} and ${C.name} are all done with each other.`)}},
  win:(a,w,q)=>({pop:q==='great'?3:1.5})},
 faith:{lane:'mic',i:'🙏',n:'Crisis of Faith',gets:'Mic, and either a faction that converts or a feud with the one that kicks {A:them} out',
  d:'{A} becomes deeply religious, much to the discomfort of the rest of {F}, until the faction has to decide: convert, or kick {A:them} out.',
  payoff:'A Faction Rally with {B}: the faction converts, or kicks {A:them} out',
  recast:(A,o)=>{const F=aTeams(A.id).find(t=>(t.type==='faction'||t.type==='trios')&&t.m.includes(o.b));return F?Object.assign({},o,{f:F.id,fn:F.n}):o},
  pick:A=>{const F=fac(A);if(!F)return null;const B=aBest(F.m.filter(id=>id!==A.id&&aMine(id)).map(aW).filter(w=>w&&!w.inj),w=>w.pop);return B?{f:F.id,fn:F.n,b:B.id}:null},
  stops:[{n:'The calling',b:'A Backstage Vignette: {A:they} finds religion',s:vig,p:pVig},
   {n:'Preaching',b:'A Faction Rally with someone in {F}: {A:they} won\'t stop preaching',s:(s,a)=>s.kind==='promo'&&s.type==='rally'&&facM(a).some(id=>sTog(s,a.a,id)),p:a=>[{kind:'promo',type:'rally',a:a.a,b:a.b}]},
   {n:'Squirming',b:'On the same side as someone in {F}, who\'d rather not be',s:(s,a)=>facM(a).some(id=>sSame(s,a.a,id)),p:a=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2}]}],
  pay:(s,a)=>s.kind==='promo'&&s.type==='rally'&&facM(a).some(id=>sTog(s,a.a,id)),pplan:a=>[{kind:'promo',type:'rally',a:a.b,b:a.a}],
  choice:[{k:'convert',n:'🙏 Everyone in {F} converts',d:'They find faith together: chemistry for the whole faction, and {A} leads the flock.'},{k:'out',n:'🚪 Kick {A:them} out',d:'{A} is out of {F}: heat with every member, and the crowd feels for {A:them}.'}],
  also:(a,s,n)=>{const A=aW(a.a);const t=(S.teams||[]).find(t=>t.id===a.f);if(!a.choice)a.choice=seeded((S.seed||'')+'|faith|'+a.id)()<.5?'convert':'out';if(!t)return;
   if(a.choice==='convert'){chemUp(t.m,a.q==='great'?2:1);t.m.forEach(id=>{if(id!==a.a&&aW(id))mor(aW(id),3)});n.push(`🙏 Everyone in ${t.n} finds faith. ${A.name} leads the flock now.`)}
   else{const was=t.m.filter(id=>id!==a.a);t.m=was;S.teams=(S.teams||[]).filter(x=>x.m.length>=2);was.forEach(id=>{if(aW(id))bumpHeat(a.a,id,a.q==='great'?35:25,[],`${t.n} kicked ${A.name} out`)});popx(A,a.q==='great'?3:2);n.push(`🚪 ${A.name} is out of ${t.n}.`)}},
  win:(a,w,q)=>({mic:1,pop:q==='great'?2:1})},
 haircut:{lane:'trait',i:'💇',n:'New Haircut',bstep:0,gets:'A new name and look, Mic and a debut pop, and {B} losing {B:their} mind',
  d:'{A} gets a haircut, and everyone is convinced {A:they}\'s a brand new member of the roster. Everyone except {B}, who goes mad trying to get {A:them} to admit it.',
  payoff:'A singles match against {B}: the "debut"',
  pick:A=>A.pop<80&&!A.rbArc?{}:null,
  stops:[{n:'The new arrival',b:'A Backstage Vignette: a "new" wrestler arrives',s:vig,p:pVig},
   {n:'"It\'s the same person!"',b:'A promo with {B}, who insists it\'s {A} with a haircut',s:tog,p:pTog('battle',1)},
   {n:'Losing it',b:'In a match with {B} (either side)',s:withB,p:a=>[{kind:'match',type:'singles',vs:[a.a,a.b]}]}],
  pay:(s,a)=>sSingles(s)&&sVs(s,a.a,a.b),pplan:a=>[{kind:'match',type:'singles',vs:[a.a,a.b]}],
  also:(a,s,n)=>{const w=aW(a.a),B=aW(a.b);w.rbArc=AW();w.rbDue=1;bumpHeat(a.a,a.b,a.q==='great'?30:20,[],`${B.name} won't let the haircut go`);mor(B,-4);
   n.push(`💇 Everyone welcomes the "new arrival". Open ${aPr(w,'their')} profile to name ${aPr(w,'them')}.`);n.push(`🤯 ${B.name} has lost it: "IT'S THE SAME PERSON!"`)},
  win:(a,w,q)=>({mic:.8,pop:q==='great'?5:2.5})},
 goodwill:{lane:'mic',star:1,i:'🎁',n:'Too Good to Be True',bstep:0,gets:'Mic and popularity, and either a face turn and a friend in {B}, or a blood feud with {B}',
  d:'{A} starts handing out presents, hugging opponents and baking apology soufflés. Everyone\'s buying it except {B}.',
  payoff:'Team with {B}: the truth comes out',
  pick:A=>A.al==='h'?{}:null,
  stops:[{n:'Presents',b:'A Backstage Vignette: presents for the kids in the crowd',s:vig,p:pVig},
   {n:'Hugs',b:'A match against someone other than {B} (and a loving hug after)',s:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&!s.ids.includes(a.b),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>w.id!==a.b}]},
   {n:'The soufflé',b:'A Sit-Down Interview: an apology soufflé for everyone {A:they}\'s wronged',s:(s,a)=>s.kind==='promo'&&s.ids.includes(a.a)&&!s.ids.includes(a.b),p:a=>[{kind:'promo',type:'interview',a:a.a}]},
   {n:'Hmmmmm',b:'A promo with {B}, who\'s suspicious',s:tog,p:pTog('battle',1)}],
  pay:(s,a)=>sSame(s,a.a,a.b),pplan:a=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2}],
  choice:[{k:'ruse',n:'🐍 It was all a ruse',d:'{A} only got close to the people {B} loves so {A:they} could turn them against {B:them}. The team loses, {A} stays a heel, and {B} is left with a blood feud and a locker room that doubts {B:them}.'},
   {k:'real',n:'🤗 It was real',d:'The team wins. {A} turns face, and {A:they} and {B} become friends.'}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);if(!a.choice)a.choice=seeded((S.seed||'')+'|gw|'+a.id)()<.5?'ruse':'real';
   if(a.choice==='ruse'){bumpHeat(a.a,a.b,a.q==='great'?70:50,[],`${A.name}'s kindness was a ruse`);mor(B,-8);(typeof fgFriends==='function'?fgFriends(B):[]).filter(o=>o.id!==a.a).forEach(o=>mor(o,-3));n.push(`🐍 It was all a ruse. ${A.name} turns on ${B.name}, and the people ${B.name} loves aren't so sure about ${aPr(B,'them')} anymore.`)}
   else{turnTo(A,'f');peace(a.a,a.b,'Became friends');chemUp([a.a,a.b],a.q==='great'?3:2);mor(B,6);n.push(`🤗 It was real. ${A.name} is a face now, and ${B.name} finally believes it.`)}},
  win:(a,w,q)=>({mic:1,pop:q==='great'?3:1.5})}});
 ['number','wedding','faith','haircut','goodwill'].forEach(k=>aStopArc(ARCS[k]))}
for(const k in ARCS)ARCS[k].k=k;window.ARCS=ARCS;window.ARC_STAR=ARC_STAR;window.ARC_SLOTS=ARC_SLOTS;window.ARC_MIN=ARC_MIN;
/* ---- variants: the big story arcs come in 2–3 versions, and each new game deals one (same name and reward, a different road) ---- */
function arcCultFollowers(a,participants){
 const followers=(a.opp||[]).filter(aMine);
 return [...followers.filter(id=>participants.includes(id)),...followers.filter(id=>!participants.includes(id))].slice(0,2)
}
function arcAbsorbedTrait(winner,loser){
 return (loser?.tr||[]).find(t=>TRAITS[t]&&!(winner?.tr||[]).includes(t)&&!(typeof trClash==='function'&&trClash(t,winner?.tr||[])))
}
function arcFatherChoices(a){
 const candidates=ownList('p').filter(w=>w.id!==a.a&&sexOf(w)==='M'&&!w.retd).map(w=>w.id);
 const random=seeded((S.seed||'')+'|arc-father|'+a.id);
 return Array.from({length:Math.min(2,candidates.length)},()=>candidates.splice(Math.floor(random()*candidates.length),1)[0])
}
function arcSetFather(a,id){
 if(a.father)return a.father;
 const options=arcFatherChoices(a);
 if(id&&!options.includes(id))return null;
 a.father=id||options[0]||null;
 return a.father
}
function arcChatTrait(a,w){
 if(!Array.isArray(w.tr)||w.tr.length>=TR_SLOTS)return null;
 const options=Object.keys(TRAITS).filter(t=>!w.tr.includes(t)&&trOkFor(w,t));
 return options.length?options[Math.floor(seeded((S.seed||'')+'|chatpick|'+a.id)()*options.length)]:null
}
const ARC_VARS={
 heelturn:[{vn:'Partners'},
  {vn:'The Rally',payoff:'A promo with {B} that ends in the turn',pay:(s,a)=>sTog(s,a.a,a.b),
   plan:(a,st)=>st==='build'?[{kind:'promo',type:'rally',a:a.a,b:a.b},{kind:'match',type:'tag',side:[a.a,a.b],n:2}]:[{kind:'promo',type:'attack',a:a.a,b:a.b}]},
  {vn:'Costly Run-in',payoff:'Run in on {B}\'s match and cost {B:them} it',pay:(s,a)=>sRun(s,a.a,['cost','attack'],a.b),
   plan:(a,st)=>st==='build'?[{kind:'promo',type:'rally',a:a.a,b:a.b},{kind:'match',type:'tag',side:[a.a,a.b],n:2}]:[{kind:'match',type:'singles',side:[a.b],n:1,win:1,ri:{x:a.a,t:a.b,k:'cost',turn:true}}]}],
 faceturn:[{vn:'Side by Side'},
  {vn:'The Save',payoff:'Run in and save {B} from a heel',pay:(s,a)=>sSave(s,a.a,a.b,r=>r.p?aW(r.t)?.al==='h':sVs(s,a.b,r.t)),
   plan:(a,st)=>st==='build'?[{kind:'match',type:'singles',vs:[a.a,a.b]},{kind:'promo',type:'callout',a:a.a,b:a.b}]:[{kind:'match',type:'singles',side:[a.b],n:1,oppF:w=>w.al==='h'&&w.id!==a.a,ri:{x:a.a,t:'$opp',k:'save',turn:true}}]},
  {vn:'The Apology',payoff:'A promo with {B}: the apology, and the turn',pay:(s,a)=>sTog(s,a.a,a.b),
   plan:(a,st)=>st==='build'?[{kind:'match',type:'singles',vs:[a.a,a.b]},{kind:'promo',type:'callout',a:a.a,b:a.b}]:[{kind:'promo',type:'interview',a:a.a,b:a.b}]}],
 betrayal:[{vn:'After the Bell'},
  {vn:'Ambush',payoff:'A promo with {B} that ends in an ambush',pay:(s,a)=>sTog(s,a.a,a.b),
   plan:(a,st)=>st==='build'?[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:!(a.wins||0)?0:null}]:[{kind:'promo',type:'attack',a:a.a,b:a.b}]},
  {vn:'Costs Them the Big One',payoff:'Run in on {B}\'s PPV match and cost {B:them} it',pay:(s,a)=>s.ppv&&sRun(s,a.a,['cost'],a.b),
   plan:(a,st)=>st==='build'?[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:!(a.wins||0)?0:null}]:[{kind:'match',type:'singles',side:[a.b],n:1,win:1,ppv:1,ri:{x:a.a,t:a.b,k:'cost'}}]}],
 breakup:[{vn:'Settle It in the Ring'},
  {vn:'The Split on the Mic',build:'A tag loss together',payoff:'A promo together where they split',
   step:(s,a)=>sSame(s,a.a,a.b)&&sLost(s,a.a),pay:(s,a)=>sTog(s,a.a,a.b),
   plan:(a,st)=>st==='pay'?[{kind:'promo',type:'callout',a:a.a,b:a.b}]:[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:1}]}],
 mentor:[{vn:'Student vs Teacher'},
  {vn:'Graduation',payoff:'A tag win with {B} on a PPV',pay:(s,a)=>s.ppv&&sSame(s,a.a,a.b)&&sWon(s,a.a),
   plan:(a,st)=>st==='build'?[{kind:'match',type:'tag',side:[a.a,a.b],n:2},{kind:'match',type:'singles',vs:[a.a,a.b]}]:[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:0,ppv:1}]}],
 gauntlet:[{vn:'One at a Time'},
  {vn:'Multi-Person Road',build:'A Triple Threat or Four-Way win',
   step:(s,a)=>{if(s.kind!=='match'||!s.ids.includes(a.a)||s.sides.length<3||!sWon(s,a.a))return false;a.wins=(a.wins||0)+1;return true},
   plan:(a,st)=>{if(st==='build')return [{kind:'match',type:'triple',side:[a.a],ffa:2,win:0}];return ARCS.gauntlet.plan(a,st)}}],
 torch:[{vn:'Clean in the Middle'},
  {vn:'The Endorsement',payoff:'A promo with {B}: the handoff',pay:(s,a)=>sTog(s,a.a,a.b),
   plan:(a,st)=>st==='build'?[{kind:'match',type:'tag',side:[a.a,a.b],n:2}]:[{kind:'promo',type:'rally',a:a.a,b:a.b}]}],
 dream:[{vn:'Face to Face'},
  {vn:'Dream Team',payoff:'A tag win together on a PPV',pay:(s,a)=>s.ppv&&sSame(s,a.a,a.b)&&sWon(s,a.a),
   plan:(a,st)=>st==='build'?[{kind:'promo',type:'rally',a:a.a,b:a.b}]:[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:0,ppv:1}]}],
 stakes:[{vn:'Pay the Price'},
  {vn:'Loser Leaves Town',gets:'Popularity for the winner; the loser leaves town for 8 weeks',payoff:'A singles match against {B}: the loser leaves for 8 weeks',
   also:(a,s,n)=>{const wi=s.win.includes(a.a)?a.a:s.win.includes(a.b)?a.b:null;const lo=wi===a.a?a.b:wi===a.b?a.a:null;if(!lo)return;const L=aW(lo);L.inj=Math.max(L.inj||0,8);L.susp=true;mor(L,-8);popx(aW(wi),a.q==='great'?5:3);if(lo===a.a)a.lost=1;n.push(`🚪 ${L.name} lost, and leaves town for 8 weeks.`)}}],
 cult:[{vn:'The Rally'},
  {vn:'The Uprising',payoff:'A trios win with two of the followers',
   pay:(s,a)=>s.kind==='match'&&sWon(s,a.a)&&(a.opp||[]).filter(id=>aMine(id)&&sSame(s,a.a,id)).length>=2,
   plan:(a,st)=>{if(st==='build')return ARCS.cult.plan(a,st);const f=(a.opp||[]).filter(id=>aMine(id)&&!aW(id).inj).slice(0,2);return f.length===2?[{kind:'match',type:'trios',side:[a.a].concat(f),n:3,win:0}]:null}}],
 retire:[{vn:'Retirement'},
  {vn:'Absorption',gets:'Popularity, the loser retires, and the winner takes one of the loser\'s traits',
   also:(a,s,n)=>{ARCS.retire.also(a,s,n);const wi=s.win.includes(a.a)?a.a:s.win.includes(a.b)?a.b:null;const lo=wi===a.a?a.b:wi===a.b?a.a:null;if(!wi||!lo)return;const W=aW(wi),L=aW(lo);
    const t=arcAbsorbedTrait(W,L);if(t){W.tr=(W.tr||[]).concat([t]);n.push(`🌀 ${W.name} absorbs ${L.name}'s aura: ${TRAITS[t].i} ${TRAITS[t].n}.`)}}}],
 reunion:[{vn:'Back Together'},
  {vn:'Back for Gold',payoff:'A tag title match together',pay:(s,a)=>sSame(s,a.a,a.b)&&!!s.title,
   plan:(a,st)=>{if(st==='build')return ARCS.reunion.plan(a,st);const A=aW(a.a);const tl=Object.values(S.titles||{}).filter(t=>t.kind==='tag'&&t.g===A.g&&(!t.br||t.br==='p'));const t=tl.find(t=>t.holders.length===2&&t.holders.every(id=>aMine(id)&&!aW(id).inj)&&!t.holders.includes(a.a)&&!t.holders.includes(a.b));
    if(t)return [{kind:'match',type:'tag',vs2:[[a.a,a.b],t.holders.slice()],title:t.id}];const own=tl.find(t=>t.holders.length===2&&t.holders.includes(a.a)&&t.holders.includes(a.b));if(own)return [{kind:'match',type:'tag',side:[a.a,a.b],n:2,title:own.id}];const v=tl.find(t=>!t.holders.length);return v?[{kind:'match',type:'tag',side:[a.a,a.b],n:2,title:v.id}]:null}}]};
window.ARC_VARS=ARC_VARS;
function aVarOf(k){const l=ARC_VARS[k];if(!l||l.length<2)return 0;S.arcVar=S.arcVar||{};if(S.arcVar[k]==null)S.arcVar[k]=Math.floor(seeded((S.seed||'')+'|arcv|'+k)()*l.length);return S.arcVar[k]}
function aDK(k,v,sl){const D=ARCS[k];if(!D)return D;const V=(ARC_VARS[k]||[])[v!=null?v:aVarOf(k)];const X=V?Object.assign({},D,V):D;return sl?aRoadOf(X,(ARC_STORY[k]||[]).find(x=>x.id===sl)):X}
/* v435: a storyline can lay its own road over the arc: stops [{n name, b text, s(seg,a) test, p(a) plan, min}], its own tell names,
   and its own payoff {payoff text, pay test, pplan}. Only runs started with it (a.rd) use it, so older runs keep their road. */
function aRoadOf(D,SL){const R=SL&&SL.road;if(!R)return D;const X=Object.assign({},D);if(R.tell)X.tell=R.tell;if(R.bstep!=null)X.bstep=R.bstep;
 if(R.stops){const st=R.stops;const at=a=>st[Math.min((a&&a.have)||0,st.length-1)];X.need=st.length;delete X.need2;X.ok=R.ok||null;X.offShow=0;
  X.builds=st.map(x=>x.b);X.mins=st.map(x=>x.min!=null?x.min:x.s&&x.s.vig?ARC_VIGMIN:ARC_MIN);delete X.min;X.build=st[0].b;if(!R.tell)X.tell=st.map(x=>x.n||'');
  X.step=(s,a)=>at(a).s(s,a);const P=D.plan;X.plan=(a,stg)=>stg==='build'?(at(a).p?at(a).p(a):null):(R.pplan?R.pplan(a):P(a,stg))}
 else if(R.pplan){const P=D.plan;X.plan=(a,stg)=>stg==='build'?P(a,stg):R.pplan(a)}
 if(R.payoff)X.payoff=R.payoff;if(R.gets)X.gets=R.gets;if(R.pay)X.pay=R.pay;if(R.d)X.d=R.d;return X}
const aBuildAt=(D,i)=>D.builds?D.builds[Math.min(i||0,D.builds.length-1)]:D.build;
/* a lower-card wrestler's build steps ask a little less of them: up to ARC_EASE ★ off at ARC_EASELO popularity or under, none at ARC_CPMID */
const aEase=w=>!w?0:Math.round(clamp((ARC_CPMID-(w.pop||0))/(ARC_CPMID-ARC_EASELO),0,1)*ARC_EASE*2)/2;
function aQF(q,A){const lo=ARC_QLO+(typeof MB_SHIFT==='number'?MB_SHIFT:0);/* on the star scale since v626 */return clamp((q-lo)/Math.max(.5,ARC_GREAT-aEase(A)-lo),0,1)}
function aRQ(q,A){return ARC_RQ0+(ARC_RQ1-ARC_RQ0)*aQF(q,A)}
window.aRQ=aRQ;
const aMinAt=(D,i)=>(D.mins&&D.mins[Math.min(i||0,D.mins.length-1)]!=null?D.mins[Math.min(i||0,D.mins.length-1)]:(D.min||ARC_MIN))+MB_SHIFT;/* v626: arc star bars sit MB_SHIFT higher since the star scale moved up */
function aD(a){return aDK(a.k,a.v,a.rd?a.sl:null)}
window.aDK=aDK;
const aName=(k,v)=>{const D=aDK(k,v);return D?D.n+(D.vn&&ARC_VARS[k]&&ARC_VARS[k].length>1?` · ${D.vn}`:''):''};

/* ---- the board is dealt fresh every game: a core that's always there, story-locked arcs pinned to their milestone,
   and everything else shuffled across the open slots ---- */

/* ---- hidden fits: everyone is secretly made for one arc. Run it with them and the payoff is bigger and they get more out of it;
   it's found for good once it pays off ---- */
const ARC_FIT=1.5;
function arcFitOf(w){if(!w)return null;S.arcFit=S.arcFit||{};if(S.arcFit[w.id]===undefined){const l=Object.keys(ARCS).filter(k=>ARCS[k].lane!=='star');S.arcFit[w.id]=l[Math.floor(seeded((S.seed||'')+'|arcfit|'+w.id)()*l.length)]}return S.arcFit[w.id]}
const arcFitKnown=w=>!!(w&&S.arcFitK&&S.arcFitK[w.id]);
window.arcFitOf=arcFitOf;
/* ---- v429: storylines. An arc is the skeleton; a storyline is the story it tells. Each run deals one of the arc's storylines
   (or none: the default lines). head is the one-line pitch ({A} = the wrestler, {B}/{C} = the others); txt holds the lines
   that play at each moment (start, step, pay, great, good, fail) — leave one out and the arc's default plays. ---- */
const ARC_STORY=window.ARC_STORY||{
 cult:[{id:'cult',head:'{A} starts a cult',txt:{}}],
 mentor:[{id:'bastard',head:'{A} is revealed to be the illegitimate child of {B}',txt:{}},{id:'fraud',head:"{A}'s childhood hero {B} is turning out to be a fraud",txt:{}}],
 gauntlet:[{id:'father',head:'{A} must conquer the gauntlet to discover who {A:their} true father really is',
  need:A=>!!A&&ownList('p').some(w=>w.id!==A.id&&sexOf(w)==='M'&&!w.retd),
  after:(a,s,n)=>{const father=aW(arcSetFather(a));if(father)n.push(`🧬 ${father.name} is revealed as ${aW(a.a).name}'s father.`)},txt:{}}],
 betrayal:[],
 breakup:[{id:'toxic',head:'{A} breaks up with {A:their} terrible, toxic {B:girlfriend} to be with a handsome hunk on the roster',gen:'{A} breaks up with his terrible, toxic girlfriend to be with a handsome hunk on the roster',romance:1,txt:{}}],
 reunion:[{id:'toxic',head:'{A} leaves {A:their} terrible, toxic partner to be with {B}',romance:1,txt:{}}],
 redemption:[{id:'shoot',head:'{A} tried to shoot on an opponent, and now faces a trial and rehabilitation',txt:{}}],
 stakes:[{id:'home',head:"{A} burns down {B}'s childhood home after {B} threatened {A:their} baby",txt:{}}],
 retire:[{id:'home',head:"{A} burns down {B}'s childhood home after {B} threatened {A:their} baby",txt:{}},{id:'absorb',head:'{A} absorbs {B} into {A:their} body and inherits {B:their} aura',vk:1,txt:{}}],
 rebrand:[{id:'dream',head:"{A}'s hero's journey takes place entirely inside a dream",txt:{}},{id:'shadow',head:'{A} enters the shadow realm and comes out a little different, and stranger every week',txt:{}}],
 trial:[{id:'mountain',head:'{A} must prove {A:themself} to a wise old man on a mountain who decides the fates of all mortal souls',txt:{}}],
 join:[{id:'love',head:'{A} falls in love with someone in {F}',romance:1,txt:{}}],
 faceturn:[{id:'love',head:'{A} falls in love with {B}, from the other side of the line',romance:1,txt:{}}],
 copycat:[{id:'copy',head:'{A} starts dressing exactly like {B}: the catchphrases, the moves, everything',txt:{}}],
 transform:[{id:'bulk',head:'{A} spends a full month of television bulking up in backstage promos',txt:{}}],
 factionwar:[{id:'holy',head:'A holy war breaks out between {F} and {F2}',txt:{}}],
 /* v431: Josh's second round */
 groundswell:[{id:'social',head:'{A} starts a groundswell on social media after weeks of being pushed aside, until the crowd is too loud to ignore',txt:{}}],
 breakfree:[{id:'abuse',head:'{A} is fed up after weeks of torment from {B}, and finally turns on {B:them} in one glorious, cathartic moment',txt:{}}],
 sellout:[{id:'corp',head:'On the verge of stardom, {A} is courted by an evil corporation: wear suits, sell baby powder, get a top spot',txt:{}}],
 absolute:[{id:'power',head:'{A} is corrupted by the power of the title and will do anything to keep it, until {B} puts that reign to the test',txt:{}}],
 earnfight:[{id:'run',head:'In order to give {B}, an awful, despised foe, the beating {B:they} so truly deserves, that foe first forces {A} to run The Gauntlet',txt:{}}],
};
(ARC_STORY.heelturn=ARC_STORY.heelturn||[]).push({id:'watch',head:'{A} gets really into {A:their} new luxury watch, and lets it slowly take over {A:their} whole personality',txt:{}});
/* v576: Finish the Story is its own arc: the same climb to a title match, with its own name and story */
ARCS.finishstory=Object.assign({},ARCS.gauntlet,{i:'📕',n:'Finish the Story'});ARC_VARS.finishstory=ARC_VARS.gauntlet;
ARC_STORY.finishstory=[{id:'finish',head:'{A} has to beat three opponents, each more popular than the last, to get a title match',txt:{}}];
(ARC_STORY.under=ARC_STORY.under||[]).push({id:'finish',head:'{A} takes two losses before going after a win over a much bigger name',txt:{}});
ARC_STORY.stakes.push({id:'dog',head:"{B} cooked {A}'s dog and fed it to {A:them}. Now {A} will make {B} feel what a dog feels like",stip:'dog',txt:{}},
 {id:'crimes',head:'Having discovered a taste for crime after accidentally shoplifting at a Kroger, {A} begins to commit crimes in the ring every week for weeks, successfully evading arrest until the promotion finally sends {B} to stop {A:them} in a Lights Out match',stip:'lights',txt:{}},
 {id:'custody',head:"A bombshell: {A} is Dominik Mysterio's biological father, and must wrestle {B} for custody",stip:'ladder',txt:{}});
(ARC_STORY.tap=ARC_STORY.tap||[]).push({id:'hell',head:'{A} travels to the deepest layer of hell to learn the most painful submission hold on this or any plane of existence',txt:{}});
ARC_STORY.rebrand.push({id:'box',head:'{A} spends weeks inside a big mysterious box before {A:their} debut',txt:{}});
ARC_STORY.redemption.push({id:'tape',head:'After a big loss, {A} watches the match over and over, cutting off {A:their} hair as {A:they} goes mad figuring out what went wrong',txt:{}});
(ARC_STORY.streak=ARC_STORY.streak||[]).push({id:'pinfall',head:'{A} took two straight falls in a 2 Out of 3 Falls match, and vows never to be pinned again',txt:{}});
ARC_STORY.mentor.push({id:'violence',head:'{A}, a sweet, lovable babyface, learns the ways of unsettling violence from {B} to beat a foe far more dangerous',need:(A,B)=>A.al==='f'&&!!B&&aGrpOf(B).includes('blood'),txt:{}});
(ARC_STORY.voice=ARC_STORY.voice||[]).push({id:'stutter',head:'{A} overcomes a stutter to become the King of Speech',txt:{}});
ARC_STORY.join.push({id:'cultjoin',head:'{A} joins a cult: {F}',txt:{}});
/* v432: Josh's third round — every arc now tells a story */
const aTagTitle=(a)=>Object.values(S.titles||{}).find(t=>t.kind!=='singles'&&t.holders.length===2&&(!t.g||!aW(a.a)||t.g===aW(a.a).g)&&t.holders.every(id=>aMine(id)&&!aW(id).inj)&&!t.holders.includes(a.a)&&!t.holders.includes(a.b));
Object.assign(ARC_STORY,{
 team:[{id:'twins',head:'{A} discovers {B} was {A:their} fraternal twin, separated at birth. They come together in a beautiful moment of familial bliss and lock it in with a tag title win',
  payPlan:a=>{const t=aTagTitle(a);return t?[{kind:'match',type:'tag',vs2:[[a.a,a.b],t.holders.slice()],title:t.id,win:0}]:null},txt:{}}],
 ironman:[{id:'smile',head:'{A} has lost {A:their} smile. A new challenge with a new stipulation every week, nothing fitting quite right, until {A:they} finally smiles again',vary:1,txt:{}}],
 comeback:[{id:'dirk',head:'Mourning the death of {A:their} beloved Dirk, {A} tries to power through and gets hurt. Now it\'s agonizing rehab and the stages of grief',txt:{}}],
 hometown:[{id:'proveit',head:'{A} is frantic to rise up the card before {A:their} big hometown return, to prove to friends and family this career is actually going well',txt:{}}],
 school:[{id:'manifest',head:'{A} suddenly manifests a new power mid-match, stunning everyone, {A:themself} included. Now {A:they} must control it before it destroys {A:them}',txt:{}}],
 torch:[{id:'movie',head:'{A} finally scored a starring role in next year\'s direct-to-streaming "All Things Through Christ", and hand-picks {B} to take {A:their} spot',txt:{}}],
 faction:[{id:'cult',head:'{A} starts a cult',txt:{}}],
 fightchamp:[{id:'nobody',head:'With no one left to conquer, {A} issues open challenges, until someone answers who could end the reign',
  payPlan:a=>{const t=S.titles[a.t2];if(!t||!t.holders.includes(a.a))return null;const A=aW(a.a);const h=t.holders.slice(),n=h.length,ty=n===1?'singles':n===2?'tag':'trios';
   return [{kind:'match',type:ty,side:h,n,title:a.t2,ppv:1,win:1,oppF:w=>w.pop>=A.pop},{kind:'match',type:ty,side:h,n,title:a.t2,ppv:1,win:1}]},txt:{}}],
 proveit:[{id:'beautiful',head:'Furious at the crowd\'s narrow-mindedness and quote-tweeting in all caps, {A} sets out to prove every style of wrestling is beautiful',txt:{}}],
 cross:[{id:'statusquo',head:'Furious at the woke ideology of “every style of wrestling is beautiful”, {A} goes on a one-person quest to prove {A:their} style of wrestling should only be done against complementary ones, and the status quo must be maintained',txt:{}}],
 techshow:[{id:'mainstream',head:'{A} is going to make technical wrestling a mainstream thing even if it kills {A:them}',txt:{}}],
 hardcore:[{id:'blood',head:'After losing violently, {A} gets a taste for blood with no way to quench it, until a hardcore legend teaches {A:them} to leave the mat sticky and the fans squeamish',txt:{}}],
 flyer:[{id:'high',head:'{A} can jump really high, so {A:they} wants people to see that',txt:{}}],
 dream:[{id:'catering',vk:0,head:'{A} and {B} agree to get out there on the next PPV to give the crowd the best match they’ve ever seen. However, when {A} discovers {B} was the one who sent in that formal complaint to catering about serving “the flesh of living creatures immorally taken from them without their consent” and got meat taken away for everybody, things become more tense and heated than they had initially planned',need:(A,B)=>A.al==='f'&&!!B&&B.al==='f',txt:{}}],
 farewell:[{id:'demons',head:'Ready to hang it up after a long career, {A} must battle the demons of {A:their} past to rid {A:themself} of the guilt that\'s plagued {A:them}, and retire in peace',txt:{}}],
 lastchase:[{id:'hangup',head:'Ready to hang it up after a long career, {A} has one last thing to do: squash that stupid little fucker holding the world title, then retire in peace',
  choice:[{k:'champ',n:'👑 Retire as champion',d:'{A:They} wins the title tonight, then walks away on top.',win:'a'},{k:'fall',n:'🏳️ Go out on {A:their} back',d:'{A:They} loses tonight, then retires.',win:'b'}],
  after:(a,s,n)=>{const A=aW(a.a);if(!A||A.retd)return;arcRetire(A,n,a.choice==='champ'?`${A.name} retires as champion. A legend walks away on top.`:`${A.name} gave it everything, and retires.`)},txt:{}}],
 passtitle:[{id:'worthy',head:'Holder of more world titles than {A:they} can count, {A} can\'t find peace until {B} finally gives {A:them} a fight worth having',txt:{}}],});
(ARC_STORY.shoot=ARC_STORY.shoot||[]).push({id:'fourth',head:'With {A:their} contract running out and nothing left to lose, {A} buries the promotion, the booker, and you, the disgusting pig playing vibecoded wrestling simulators on your phone instead of spending quality time with the people who matter in your life',need:A=>(A.con!=null?A.con:99)<=10,
 after:(a,s,n)=>{if(a.bomb)return;const A=aW(a.a);const t=Object.values(S.titles||{}).find(t=>t.kind==='singles'&&t.g===A.g&&t.holders.length&&!t.holders.includes(A.id));if(t&&typeof tpContender==='function'){tpContender(t.id,A.id,null,n);n.push(`🎙️ It got enormously over: ${A.name} is now the number one contender for the ${t.n} title.`)}},txt:{}});
/* ---- v435: roads that follow the story. A storyline whose arc's stops don't tell its story gets its own stops (and payoff);
   the rest get stop names that match. The reward is always the arc's. ---- */
{const vig=(s,a)=>s.kind==='promo'&&s.type==='vignette'&&s.a===a.a;vig.vig=1;const pVig=a=>[{kind:'promo',type:'vignette',a:a.a}];
 const pro=(s,a)=>s.kind==='promo'&&s.ids.includes(a.a);const tog=(s,a)=>sTog(s,a.a,a.b);const pTog=(t,bFirst)=>a=>[{kind:'promo',type:t,a:bFirst?a.b:a.a,b:bFirst?a.a:a.b}];
 const hard=s=>!!(STIPS[s.stip]&&STIPS[s.stip].g==='hard');const pTag=a=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2}];
 const withB=(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&s.ids.includes(a.b);
 const SL=(k,id)=>(ARC_STORY[k]||[]).find(x=>x.id===id)||{};
 const road=(k,id,r)=>{const x=SL(k,id);if(x.id)x.road=r};
 road('trial','mountain',{d:"Lose to the best, climb the mountain to be judged, then come back and win.",stops:[
   {n:'Humbled',b:'A 3★+ loss to someone 15+ more popular',min:3,s:(s,a)=>{if(!sLost(s,a.a))return false;const f=s.win.find(id=>aW(id)&&aW(id).pop>=aW(a.a).pop+15);if(!f)return false;a.foe=f;return true},
    p:a=>{const A=aW(a.a);return [{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>w.pop>=A.pop+15,win:1}]}},
   {n:'The climb',b:'A Backstage Vignette: the climb up the mountain',s:vig,p:pVig},
   {n:'The wise old man',b:'A Backstage Vignette: the wise old man\'s test',s:vig,p:pVig}],
  payoff:'The return: a singles win over someone 15+ more popular',pay:(s,a)=>sSingles(s)&&sWon(s,a.a)&&sOpps(s,a.a).some(id=>aW(id)&&aW(id).pop>=aW(a.a).pop+15),
  pplan:a=>{const A=aW(a.a);const l=[];if(a.foe&&aW(a.foe)&&aW(a.foe).pop>=A.pop+15)l.push({kind:'match',type:'singles',vs:[a.a,a.foe],win:0});l.push({kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>w.pop>=A.pop+15,win:0});return l}});
 road('heelturn','watch',{d:"Show off the watch, let it come between {A:them} and {B}, then turn on {B:them}.",stops:[
   {n:'The new watch',b:'A Backstage Vignette: {A:they} shows off the watch',s:vig,p:pVig},
   {n:'Checking the time',b:'On the same side as {B} (a match, or a promo together)',s:(s,a)=>sSame(s,a.a,a.b)||tog(s,a),p:pTag},
   {n:'Watch over friendship',b:'A promo with {B}, who calls out the watch',s:tog,p:pTog('battle',1)}]});
 road('mentor','bastard',{d:"Face the truth with {B}, fight it out, then settle it.",stops:[
   {n:'The secret',b:'A promo with {B}: the truth comes out',s:tog,p:pTog('interview')},
   {n:'Bad blood',b:'In a match with {B} (either side)',s:withB,p:a=>[{kind:'match',type:'singles',vs:[a.a,a.b]}]},
   {n:'Blood is thicker',b:'In a match with {B} (either side)',s:withB,p:pTag}]});
 road('mentor','fraud',{d:"Team with {A:their} hero, see through {B:them}, then expose {B:them}.",stops:[
   {n:'Hero worship',b:'A tag match alongside {B}',s:(s,a)=>sSame(s,a.a,a.b),p:pTag},
   {n:'Cracks in the legend',b:'A promo with {B}',s:tog,p:pTog('interview')},
   {n:'The truth',b:'In a match with {B} (either side)',s:withB,p:pTag}],
  payoff:'A singles match against {B}: expose {B:them}',gets:'In-ring (more, the bigger the gap), and {B} is exposed',pay:(s,a)=>sSingles(s)&&sVs(s,a.a,a.b),pplan:a=>[{kind:'match',type:'singles',vs:[a.a,a.b]}]});
 road('mentor','violence',{d:"Learn violence from {B} in the rough stuff, then use it on someone bigger.",stops:[
   {n:'The lessons',b:'A tag match alongside {B}',s:(s,a)=>sSame(s,a.a,a.b),p:pTag},
   {n:'First blood',b:'A hardcore stipulation match (Street Fight, No DQ, Tables…)',s:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&hard(s),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,stip:'street',oppF:w=>w.id!==a.b}]},
   {n:'Unsettling',b:'Another hardcore stipulation match',s:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&hard(s),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,stip:'street',oppF:w=>w.id!==a.b}]}],
  payoff:'Beat someone more popular in a hardcore match',pay:(s,a)=>sWon(s,a.a)&&hard(s)&&sOpps(s,a.a).some(id=>id!==a.b&&aW(id)&&aW(id).pop>aW(a.a).pop),
  pplan:a=>{const A=aW(a.a);return [{kind:'match',type:'singles',side:[a.a],n:1,stip:'street',win:0,oppF:w=>w.id!==a.b&&w.pop>A.pop}]}});
 const home={d:"{B} makes the threat, {A:they} lights the match, then it's settled in the ring.",stops:[
   {n:'The threat',b:'A promo with {B}, who threatens the baby',s:tog,p:pTog('battle',1)},
   {n:'The fire',b:'A Backstage Vignette: {A:they} lights the match',s:vig,p:pVig}]};
 road('stakes','home',home);road('retire','home',home);
 road('stakes','crimes',{d:"Win dirty week after week until the promotion sends {B} to stop {A:them}.",stops:[
   {n:'Crime spree',b:'A win by heel shenanigans or a run-in',s:(s,a)=>sWon(s,a.a)&&(s.fin==='cheat'||s.ri),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,win:0,fin:'cheat',oppF:w=>w.id!==a.b}]},
   {n:'Still at large',b:'Another win by heel shenanigans or a run-in',s:(s,a)=>sWon(s,a.a)&&(s.fin==='cheat'||s.ri),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,win:0,fin:'cheat',oppF:w=>w.id!==a.b}]},
   {n:'Someone steps up',b:'A promo with {B}, sent by the promotion to stop {A:them}',s:tog,p:pTog('contract',1)}]});
 SL('stakes','crimes').need=A=>A.al==='h';
 road('stakes','dog',{tell:['The dinner','Unforgivable']});road('stakes','custody',{tell:['The bombshell','Fit to be a father']});
 road('breakup','toxic',{d:"Lose together, look elsewhere, then end it.",stops:[
   {n:'It\'s not working',b:'A tag loss with {B}',s:(s,a)=>sSame(s,a.a,a.b)&&sLost(s,a.a),p:a=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:1}]},
   {n:'Wandering eyes',b:'A Backstage Vignette: someone new catches {A:their} eye',s:vig,p:pVig},
   {n:'The last straw',b:'A tag loss with {B}',s:(s,a)=>sSame(s,a.a,a.b)&&sLost(s,a.a),p:a=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:1}]}]});
 road('redemption','shoot',{d:"Shoot on someone for real, face the trial, do the rehab, then win {A:their} way back.",stops:[
   {n:'The shoot',b:'A Sneak Attack: {A:they} shoots on someone for real',s:(s,a)=>s.kind==='promo'&&s.type==='attack'&&s.a===a.a,
    p:a=>{const v=aBest(aRoster([a.a]),w=>w.pop+aHeat(a.a,w.id));return v?[{kind:'promo',type:'attack',a:a.a,b:v.id}]:null}},
   {n:'The trial',b:'A promo: {A:they} faces the music',s:pro,p:a=>[{kind:'promo',type:'interview',a:a.a}]},
   {n:'Rehab',b:'A Backstage Vignette: rehab',s:vig,p:pVig},
   {n:'Back in the ring',b:'A win',s:(s,a)=>sWon(s,a.a),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,win:0}]}]});
 road('redemption','tape',{d:"Lose big, watch the tape until it breaks {A:them}, then beat the one who beat {A:them}.",stops:[
   {n:'The big loss',b:'A loss in the main event or on a PPV',s:(s,a)=>{if(!(sLost(s,a.a)&&sBig(s)))return false;a.foe=s.win[0];return true},p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,win:1,main:curShow().ppv?0:1}]},
   {n:'The tape',b:'A Backstage Vignette: watching the loss to {X} again',s:vig,p:pVig},
   {n:'The hair goes',b:'A Backstage Vignette: going mad',s:vig,p:pVig}],
  payoff:'A win over {X} in the main event',pay:(s,a)=>sWon(s,a.a)&&s.pos==='me'&&(!a.foe||!aMine(a.foe)||sOpps(s,a.a).includes(a.foe)),
  pplan:a=>a.foe&&aMine(a.foe)&&!aW(a.foe).inj?[{kind:'match',type:'singles',vs:[a.a,a.foe],win:0,main:1}]:[{kind:'match',type:'singles',side:[a.a],n:1,win:0,main:1}]});
 road('tap','hell',{d:"Go down into hell to learn the hold, come back winning, then make {B} tap.",stops:[
   {n:'The descent',b:'A Backstage Vignette: down into hell',s:vig,p:pVig},
   {n:'The deepest layer',b:'A Backstage Vignette: learning the hold',s:vig,p:pVig},
   {n:'Back from hell',b:'A win over someone new',s:(s,a)=>ARCS.tap.step(s,a),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>w.id!==a.b&&!(a.opp||[]).includes(w.id),win:0}]}]});
 road('team','twins',{d:"The reveal, then tag matches together until they click, then a tag win.",stops:[
   {n:'The reveal',b:'A promo with {B}: separated at birth',s:tog,p:pTog('interview')},
   {n:'Getting to know each other',b:'A tag match together at 2¾★+',min:2.75,s:(s,a)=>sSame(s,a.a,a.b)&&s.sides.every(x=>x.length===2),p:pTag},
   {n:'In sync',b:'A tag match together at 2¾★+',min:2.75,s:(s,a)=>sSame(s,a.a,a.b)&&s.sides.every(x=>x.length===2),p:pTag}]});
 road('comeback','dirk',{d:"Rehab and grief off TV, a match to show {A:they}'s back, then a PPV win.",stops:[
   {n:'Rehab and grief',b:'A Backstage Vignette: the stages of grief',s:vig,p:pVig},
   {n:'Powering through',b:'A 3★+ match',min:3,s:(s,a)=>s.kind==='match'&&s.ids.includes(a.a),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1}]}]});
 road('hardcore','blood',{d:"Lose bloody, chase the taste, learn from a Bloodhound, then survive a deathmatch.",stops:[
   {n:'Beaten bloody',b:'A loss in a hardcore stipulation match',s:(s,a)=>sLost(s,a.a)&&hard(s),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,stip:'street',win:1}]},
   {n:'The taste',b:'A hardcore stipulation match',s:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&hard(s),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,stip:'nodq'}]},
   {n:'The legend\'s lessons',b:'A hardcore stipulation match against a Bloodhound',s:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&hard(s)&&sOpps(s,a.a).some(id=>aW(id)&&aGrpOf(aW(id)).includes('blood')),
    p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,stip:'street',oppF:w=>aGrpOf(w).includes('blood')}]}]});
 road('farewell','demons',{d:"Face the past, a couple more big nights, then one final match.",stops:[
   {n:'The guilt',b:'A Backstage Vignette: facing the past',min:3,s:vig,p:pVig},
   {n:'One more big night',b:'A 3½★+ match in the main event or on a PPV',min:3.5,s:(s,a)=>ARCS.farewell.step(s,a),p:a=>ARCS.farewell.plan(a,'build')},
   {n:'At peace',b:'A 3½★+ match in the main event or on a PPV',min:3.5,s:(s,a)=>ARCS.farewell.step(s,a),p:a=>ARCS.farewell.plan(a,'build')}]});
 [['dream','catering',['The promise','The catering ban']],['faceturn','love',['Stolen glances','Torn','Love wins']],['school','manifest',['It happens','Losing control','Getting a grip']],
  ['reunion','toxic',['Sparks','Back together']],['gauntlet','father',['The first clue','Getting closer','The last door']],
  ['finishstory','finish',['This can\'t happen','This Really Can\'t Happen','This Simply Can\'t Be Done']],['under','finish',['Down','Down again','Still standing']],['rebrand','shadow',['Into the dark','Stranger','Stranger still']],
  ['rebrand','dream',['Falling asleep','Deeper','Lucid']],['rebrand','box',['The box arrives','Something moves','It opens soon']],['transform','bulk',['Bulking','Bigger','Bigger still','Unrecognizable']],
  ['voice','stutter',['First words','Finding a rhythm','Speaking up']],['copycat','copy',['The outfit','The catchphrases','The moves']],['streak','pinfall',['Never again','Still standing','Untouchable','Unpinnable']],
  ['torch','movie',['Casting call','Rehearsals','The handoff']],['hometown','proveit',['Making moves','Calling home','Booking the flight']],['join','love',['Crossing paths','Falling','Welcome to the family']]]
  .forEach(([k,id,t])=>{const x=SL(k,id);if(x.id&&!x.road)x.road={tell:t}})}
/* ---- v436: Josh's fourth round. Five new arcs bring their own roads; five storylines join older arcs with roads that tell them ---- */
{const vig=(s,a)=>s.kind==='promo'&&s.type==='vignette'&&s.a===a.a;vig.vig=1;const pVig=a=>[{kind:'promo',type:'vignette',a:a.a}];
 const tog=(s,a)=>sTog(s,a.a,a.b);const pTog=(t,bFirst)=>a=>[{kind:'promo',type:t,a:bFirst?a.b:a.a,b:bFirst?a.a:a.b}];
 const hard=s=>!!(STIPS[s.stip]&&STIPS[s.stip].g==='hard');const pTag=a=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2}];
 const inFac=A=>aTeams(A.id).some(t=>(t.type==='faction'||t.type==='trios')&&t.m.some(id=>id!==A.id&&aMine(id)));
 const mates=a=>{const s=new Set();aTeams(a.a).filter(t=>t.type==='faction'||t.type==='trios').forEach(t=>t.m.forEach(id=>{if(id!==a.a&&aMine(id))s.add(id)}));return [...s]};
 Object.assign(ARC_STORY,{
  number:[{id:'move',head:'{B} has {A}\'s number, and beats {A:them} again and again, until {A} comes up with a new move too dangerous for anyone else to try, one that could maybe, just maybe, get the win at last',txt:{}}],
  wedding:[{id:'married',head:'{B} and {C}\'s wrestling wedding goes very wrong when {A} reveals {A:they}\'s been married to both of them all along',romance:1,txt:{}}],
  faith:[{id:'religion',head:'{A} becomes deeply religious, much to the discomfort of the rest of {F}, until the faction must decide: convert, or kick {A:them} out',txt:{}}],
  haircut:[{id:'haircut',head:'{A} changes {A:their} hair and everyone is convinced {A:they}\'s an entirely new member of the roster, except {B}, who goes mad trying to get everyone to admit it\'s just {A} with a haircut',txt:{}}],
  goodwill:[{id:'souffle',head:'{A} suddenly starts giving presents to children in the crowd, hugging {A:their} opponents lovingly and baking apology soufflés for everyone {A:they}\'s wronged. Many are getting on board, but {B} is still suspicious something is amiss',txt:{}}]});
 const add=(k,x)=>(ARC_STORY[k]=ARC_STORY[k]||[]).push(x);
 add('team',{id:'blood',head:'In the middle of a blood-soaked brawl, {A} and {B} look at each other in awe, realize they have more in common than they ever thought, and form a tag team',
  road:{d:'Beat each other bloody, see each other for the first time, then fight side by side.',stops:[
   {n:'The brawl',b:'A hardcore stipulation match against {B} (Street Fight, No DQ, Tables…)',s:(s,a)=>sVs(s,a.a,a.b)&&hard(s),p:a=>[{kind:'match',type:'singles',vs:[a.a,a.b],stip:'street'}]},
   {n:'The realization',b:'A promo with {B}: more in common than they thought',s:tog,p:pTog('interview')},
   {n:'Side by side',b:'A tag match together at 2¾★+',min:2.75,s:(s,a)=>sSame(s,a.a,a.b)&&s.sides.every(x=>x.length===2),p:pTag}]},
  after:(a,s,n)=>{const k=key(a.a,a.b);if(S.heat&&S.heat[k]>0&&typeof endFeud==='function'){endFeud(k,'Became a tag team','🤝');n.push(`🩸🤝 The feud between ${aW(a.a).name} and ${aW(a.b).name} is over. They're partners now.`)}},txt:{}});
 add('betrayal',{id:'policy',head:'{A} secretly takes out a life insurance policy on {A:their} tag partner {B}, then starts sabotaging their matches to collect',
  road:{d:'Sign the policy, cost {B} match after match, then finish the job.',stops:[
   {n:'The policy',b:'A Backstage Vignette: {A:they} signs the papers',s:vig,p:pVig},
   {n:'Sabotage',b:'A tag loss with {B}',s:(s,a)=>sSame(s,a.a,a.b)&&sLost(s,a.a),p:a=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:1}]},
   {n:'Accidents happen',b:'Another tag loss with {B}',s:(s,a)=>sSame(s,a.a,a.b)&&sLost(s,a.a),p:a=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:1}]}],bstep:0},
  after:(a,s,n)=>{const B=aW(a.b);if(!B||B.own!=='p'||isChampW(B))return;B.inj=Math.max(B.inj||0,2);B.angle=AW();n.push(`🚑 ${B.name} is stretchered out and off TV for two weeks. ${aW(a.a).name} files the claim.`)},txt:{}});
 add('redemption',{id:'balloon',head:'After a big loss, {A} sinks into a deep depression, starts carrying around a single balloon and dyes {A:their} hair red',
  road:{d:'Sink low with the balloon and the red hair, get through the slump, and fight {A:their} way back.',stops:[
   {n:'The balloon',b:'A loss. {A:They} shows up carrying a single balloon',s:(s,a)=>sLost(s,a.a),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,win:1}]},
   {n:'Red',b:'A loss in {A:their} very next match (a win starts it over). {A:Their} hair is red now',s:(s,a)=>{if(sWon(s,a.a)){a.have=0;a.st=[];return false}return sLost(s,a.a)},p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,win:1}]}],
   payoff:'A win in the main event: {A:they} gets a second balloon'},txt:{}});
 add('voice',{id:'taxidermy',head:'{A} gets deeply into taxidermy and starts cutting ominous promos threatening to stuff {A:their} opponents, and the rest of {A:their} faction is getting uncomfortable',need:A=>inFac(A),
  road:{d:'Show off the workshop, threaten the roster, unsettle {A:their} own faction, then threaten someone bigger.',stops:[
   {n:'The workshop',b:'A Backstage Vignette: {A:they} shows off {A:their} latest specimen',s:vig,p:pVig},
   {n:'Fresh specimens',b:'A promo with someone outside {A:their} faction: a threat to stuff them',s:(s,a)=>s.kind==='promo'&&!!s.b&&s.ids.includes(a.a)&&!s.ids.some(id=>mates(a).includes(id)),
    p:a=>{const m=mates(a);const o=aBest(aRoster([a.a]).filter(w=>!m.includes(w.id)),w=>w.pop);return o?[{kind:'promo',type:'callout',a:a.a,b:o.id}]:null}},
   {n:'Uncomfortable',b:'A Faction Rally with someone in {A:their} faction, who\'d rather be anywhere else',s:(s,a)=>s.kind==='promo'&&s.type==='rally'&&mates(a).some(id=>sTog(s,a.a,id)),
    p:a=>{const m=mates(a).filter(id=>!aW(id).inj);return m.length?[{kind:'promo',type:'rally',a:a.a,b:m[0]}]:null}}],
   payoff:'A promo with someone 10+ more popular: the ultimate trophy'},txt:{}});
 add('faceturn',{id:'ghosts',head:'Over one month, {A} is visited by the ghosts of {A:their} past, present and future, and slowly realizes the error of {A:their} ways',
  setup:(a,A)=>{const r=seeded((S.seed||'')+'|ghosts|'+a.id);const l=aRoster([a.a,a.b]).filter(w=>!arcIn(w.id));const gh=[];while(gh.length<3&&l.length)gh.push(l.splice(Math.floor(r()*l.length),1)[0].id);a.gh=gh},
  road:{d:'Three ghosts, three weeks, then {A:they} wakes up changed and stands with {B}.',bstep:0,stops:[0,1,2].map(i=>({n:['The ghost of the past','The ghost of the present','The ghost of the future'][i],
   b:'A Backstage Vignette with {G'+(i+1)+'}, the '+['Ghost of Wrestling Past','Ghost of Wrestling Present','Ghost of Wrestling Yet to Come'][i],
   s:(s,a)=>{const g=(a.gh||[])[i];return vig(s,a)&&(!g||!aMine(g)||aW(g).inj||s.ids.includes(g))},
   p:a=>{const g=(a.gh||[])[i];return g&&aMine(g)&&!aW(g).inj?[{kind:'promo',type:'vignette',a:a.a,b:g}]:pVig(a)}}))},txt:{}});
 /* v461: Breaking Free's lead-up: saving an ungrateful boss, getting belittled at the rallies, taking the fall */
 (ARC_STORY.breakfree||[]).forEach(x=>{if(x.id==='abuse')x.road={d:'Save {B}, get belittled for it, take the fall for {B:them}, then finally turn on {B:them}.',stops:[
   {n:'No thanks',b:'Run in to save {B} after a match. {B:They} doesn\'t say thanks',s:(s,a)=>sSave(s,a.a,a.b),p:a=>[{kind:'match',type:'singles',side:[a.b],n:1,oppF:w=>w.id!==a.a,ri:{x:a.a,t:'$opp',k:'save'}}]},
   {n:'Belittled',b:'A Faction Rally with {B}, who belittles {A:them} in front of everyone',s:(s,a)=>s.kind==='promo'&&s.type==='rally'&&tog(s,a),p:pTog('rally',1)},
   {n:'Taking the fall',b:'A tag loss alongside {B}, who blames {A:them} for it',s:(s,a)=>sSame(s,a.a,a.b)&&sLost(s,a.a),p:a=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:1}]},
   {n:'The last insult',b:'Another Faction Rally with {B}, who belittles {A:them} again',s:(s,a)=>s.kind==='promo'&&s.type==='rally'&&tog(s,a),p:pTog('rally',1)}]}})}
window.ARC_STORY=ARC_STORY;
/* v626: arc star bars sit MB_SHIFT higher since the star scale moved up (aMinAt); the written bars ("A 3★+ match") move with them */
(function(){if(typeof MB_SHIFT!=='number'||!MB_SHIFT)return;const fr={'':0,'¼':.25,'½':.5,'¾':.75};
 const sh=t=>t.replace(/(\d)(¼|½|¾)?★/g,(_,d,f)=>fracTxt(+d+fr[f||'']+MB_SHIFT)+'★');const seen=new Set();
 const walk=o=>{if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);for(const k of Object.keys(o)){const v=o[k];if(typeof v==='string'){if(v.includes('★'))o[k]=sh(v)}else if(v&&typeof v==='object')walk(v)}};
 walk(ARCS);walk(ARC_STORY)})();
/* v648: no star bars, so the written ones go ("A 3★+ match" → "A match", "A promo at 3★+" → "A promo") */
function aNoBar(t){return String(t).replace(/\s+at\s+\d[¼½¾]?★\+/g,'').replace(/\d[¼½¾]?★\+\s*/g,'')}
(function(){if(ARC_BARS)return;const seen=new Set();
 const walk=o=>{if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);for(const k of Object.keys(o)){const v=o[k];if(typeof v==='string'){if(v.includes('★+'))o[k]=aNoBar(v)}else if(v&&typeof v==='object')walk(v)}};
 walk(ARCS);walk(ARC_STORY)})();
/* the storyline a run would get: dealt by the game, the arc and the wrestler, so the offer and the run agree. vk: only with that variant */
/* one storyline per arc at a time: the arc's story for this stretch (redrawn after each PPV) is dealt from the ones that fit someone on your roster;
   a wrestler it doesn't fit doesn't get the arc until the next deal */
const aStFits=(x,A,B)=>!x.need||(()=>{try{return x.need(A,B)}catch(e){return false}})();
const ARC_SC=new Map();
/* v687: each storyline runs once a season across the roster (Pride of the Town: once per wrestler); an arc is offered while one of its storylines is left */
function arcSLUsed(){const u=new Set(((S.arcUsedSL||{})[S.season]||[]));(S.arcLog||[]).forEach(e=>{if(e.s===S.season&&e.sl)u.add(e.k+':'+e.sl)});arcList().concat(arcHeld()).forEach(a=>{if(a.sl&&aMine(a.a))u.add(a.k+':'+a.sl)});return u}
function arcSLLeft(k,v){const vv=v!=null?v:aVarOf(k);const all=(ARC_STORY[k]||[]).filter(x=>x.vk==null||x.vk===vv);if(ARC_MANY[k])return all;const u=arcSLUsed();return all.filter(x=>!u.has(k+':'+x.id))}
function arcStoryCur(k,v){const vv=v!=null?v:aVarOf(k);const all=arcSLLeft(k,vv);if(all.length<2)return all.length?all[0].id:null;
 const ro=typeof ownList==='function'?ownList('p').filter(w=>!w.retd):[];const key=[S.seed||'',S.season,S.arcPPV||0,k,vv,AW(),ro.length,all.map(x=>x.id).join(',')].join('|');if(ARC_SC.has(key))return ARC_SC.get(key);
 let l=all.filter(x=>!x.need||ro.some(A=>aStFits(x,A,null)||ro.some(B=>B!==A&&aStFits(x,A,B))));if(!l.length)l=all;
 const id=l[Math.floor(seeded((S.seed||'')+'|arcst|'+k+'|'+S.season+'|'+(S.arcPPV||0))()*l.length)].id;if(ARC_SC.size>500)ARC_SC.clear();ARC_SC.set(key,id);return id}
function arcStoryPick(k,id,v,b){const A=aW(id),B=b?aW(b):null;const cur=arcStoryCur(k,v);const x=cur&&(ARC_STORY[k]||[]).find(y=>y.id===cur);return x&&aStFits(x,A,B)?x.id:null}
function arcStoryOf(a){return a&&a.sl?(ARC_STORY[a.k]||[]).find(x=>x.id===a.sl)||null:null}
function arcHead(a,o){const st=o&&o.id?o:arcStoryOf(a);if(!st)return '';const nm=id=>id&&aW(id)?aW(id).name:'';
 return aPrFill(st.head,a).replace(/\{A\}/g,nm(a.a)).replace(/\{B\}/g,nm(a.b)||'their rival').replace(/\{C\}/g,nm(a.c)).replace(/\{F2\}/g,a.fn2||'the other faction').replace(/\{F\}/g,a.fn||'the other faction')}
window.arcStoryPick=arcStoryPick;
function trOpenA(w){return typeof trOpen==='function'&&trOpen(w)}
function isChampW(w){return Object.values(S.titles||{}).some(t=>t.holders.includes(w.id))}
const ARC_LANES={mic:'🎙️ Mic',ring:'🤼 In-ring',trait:'✨ Trait or popularity',star:'🌟 Story'};

/* Prove It: while it runs, they work that crowd's wrestlers like they mean it */
if(typeof chemParts==='function'){hookStep('chemParts','arcs.js',{around(_cp,...args){let [x,y]=args;const p=_cp(x,y);try{if(x&&y&&S&&Array.isArray(S.arcs))S.arcs.forEach(a=>{if(a.k!=='proveit'||a.done)return;const me=a.a===x.id?x:a.a===y.id?y:null;if(!me)return;const o=me===x?y:x;if(aGrpOf(o).includes(a.g))p.push({t:`${me.name.split(' ')[0]} is proving it`,v:ARC_PROVE})})}catch(e){}return p}})}
/* ---- retirement: gone from the roster for good, never back on the market ---- */
function arcRetire(w,notes,msg){if(!w)return;const was=w.own;w.retd=AW();if(typeof leave==='function')leave(w,`🪦 ${msg}`,notes||[]);else{w.own=null;news(msg)}
 Object.values(S.titles||{}).forEach(t=>{if(t.holders.includes(w.id)){t.holders=[];news(`🏆 The ${t.n} title is vacant — ${w.name} has retired.`)}});
 (S.teams||[]).forEach(t=>t.m=t.m.filter(x=>x!==w.id));S.teams=(S.teams||[]).filter(t=>t.m.length>=2);if(S.fa)delete S.fa[w.id];if(was)arcList().concat(arcHeld()).filter(a=>a.b===w.id||a.c===w.id).forEach(a=>a.gone=1)}
if(typeof onMarket==='function'){hookStep('onMarket','arcs.js',{around(_om,...args){let [w]=args;return !!w&&!w.retd&&_om(w)}});window.onMarket=onMarket}
if(typeof inPool==='function'){hookStep('inPool','arcs.js',{around(_ip,...args){let [w]=args;return !w.retd&&_ip(w)}})}
/* a second crowd won through a Crossover */
if(typeof fgOf==='function'){hookStep('fgOf','arcs.js',{around(_fg,...args){let [w]=args;const r=_fg(w);if(!w||!w.fg2||r[0]==='und'||r.includes(w.fg2))return r;return r.slice(0,1).concat([w.fg2])}});window.fgOf=fgOf}
/* a trait earned through a Schooling arc waits at the front of the options when the slot opens */
if(typeof trOptions==='function'){hookStep('trOptions','arcs.js',{around(_to,...args){let [w,slot]=args;const o=_to(w,slot);if(!w||!w.trQ||!TRAITS[w.trQ]||(w.tr||[]).includes(w.trQ))return o;return [w.trQ].concat(o.filter(t=>t!==w.trQ)).slice(0,3)}});window.trOptions=trOptions}
if(typeof trAdd==='function'){hookStep('trAdd','arcs.js',{around(_ta,...args){let [w,t]=args;_ta(w,t);if(w&&w.trQ&&(w.tr||[]).includes(w.trQ))delete w.trQ}})}

/* ---- what's on offer for someone: one Mic, one In-ring, one trait/popularity arc (superstars: three story arcs) ---- */
/* ---- v430: hands. Each wrestler holds three arcs dealt from who they are: their crowd, face or heel, superstar or not,
   weighted by the size of story the calendar calls for. The story doesn't have to exist first — starting an arc creates it.
   Each storyline runs once a season across the roster (arcSLUsed, v687). A few arcs wait for season 2. ---- */
const ARC_GATE={farewell:'s2',lastchase:'s2',retire:'s2'};
const ARC_GATE_TXT={s2:'Year 2 and later'};
function arcGateOk(k){const g=ARC_GATE[k];if(!g)return true;return S.season>=2}
function arcOpenK(k){return arcGateOk(k)}
window.arcOpenK=arcOpenK;
function arcLockTxt(k){return ARC_GATE_TXT[ARC_GATE[k]]||''}
/* v452: arcs anyone who qualifies can run, each wrestler once a season (Pride of the Town: every wrestler can claim a hometown) */
const ARC_MANY={townhero:1};
const arcRanW=(k,id)=>(((S.arcUsedW||{})[S.season]||{})[id]||[]).includes(k);
function arcRan(k){return !ARC_MANY[k]&&!arcSLLeft(k).length}
const arcRunningK=k=>!ARC_MANY[k]&&arcList().concat(arcHeld()).some(a=>a.k===k&&!a.done&&aMine(a.a));
/* story size: small arcs early and right after the big shows, big ones on the road to the season's climaxes */
const ARC_SIZE={heelturn:'s',faceturn:'s',voice:'s',mentor:'s',team:'s',under:'s',trial:'s',school:'s',ironman:'s',comeback:'s',reunion:'s',hometown:'s',redemption:'s',
 gauntlet:'m',finishstory:'m',betrayal:'m',breakup:'m',stakes:'m',cult:'m',cross:'m',proveit:'m',tap:'m',streak:'m',techshow:'m',shoot:'m',faction:'m',join:'m',rebrand:'m',transform:'m',flyer:'m',hardcore:'m',fightchamp:'m',torch:'m',
 groundswell:'m',breakfree:'m',number:'m',haircut:'m',faith:'m',goodwill:'m',wedding:'b',sellout:'b',absolute:'b',earnfight:'m',factionwar:'b',retire:'b',copycat:'b',dream:'b',farewell:'b',lastchase:'b',passtitle:'b',
 townhero:'m',oil:'s',peace:'s',twitch:'m',demo:'m',mouse:'m',likeness:'m',pain:'m',deed:'m',fan:'m',war:'b',gout:'b'};
/* the crowd an arc leans toward: three times as likely for a wrestler of that crowd */
const ARC_LEAN={techshow:'tech',tap:'tech',school:'tech',hardcore:'blood',transform:'blood',flyer:'flip',shoot:'chaos',cult:'chaos',copycat:'chaos',rebrand:'chaos',hometown:'cas',dream:'cas',under:'cas',number:'flip',haircut:'chaos',wedding:'chaos',goodwill:'cas',
 townhero:'cas',fan:'cas',pain:'blood',war:'beef',mouse:'chaos',twitch:'chaos',demo:'chaos'};
const ARC_LEAN_X=3;
function arcPhase(){const wk=S.week||1;const cl=Object.keys(PPVS).map(Number).filter(w=>w===WM_WEEK||w===ALLIN_WEEK);if(!cl.length)cl.push(Math.max(...Object.keys(PPVS).map(Number)));
 const to=cl.filter(w=>w>=wk).map(w=>w-wk)[0],from=cl.filter(w=>w<wk).map(w=>wk-w).pop();let p;
 if(to!=null&&to<=6)p={s:.8,m:1.3,b:2.5,t:'the road to the big show'};else if(from!=null&&from<=3)p={s:2.5,m:1,b:.4,t:'after the big show'};else if(wk<=8)p={s:3,m:1,b:.3,t:'the start of the season'};else p={s:1.3,m:2,b:.8,t:'the middle of the season'};
 if(S.season>=2)p=Object.assign({},p,{b:p.b*1.3,m:p.m*1.1});return p}
window.arcPhase=arcPhase;
function arcWeight(k,A){const ph=arcPhase();let w=ph[ARC_SIZE[k]||'m'];const l=ARC_LEAN[k];if(l&&aGrpOf(A).includes(l))w*=ARC_LEAN_X;if((A.arcLast||[]).includes(k))w*=.3;return w}
/* who can be cast: the people a player chooses between when starting the arc (the default is the best fit) */
const aHeat=(x,y)=>typeof heatOf==='function'?heatOf(x,y):0;
/* Back for Gold (the Reunion variant) ends in a tag title match: the pair must share a division, and neither may hold a belt of it with someone else */
const aGoldRe=()=>((ARC_VARS.reunion||[])[aVarOf('reunion')]||{}).vn==='Back for Gold';
const aGoldOk=(A,w)=>w.g===A.g&&!Object.values(S.titles||{}).some(t=>t.kind==='tag'&&t.g===A.g&&t.holders.some(h=>h===A.id||h===w.id)&&!(t.holders.includes(A.id)&&t.holders.includes(w.id)));
const ARC_CAST={
 heelturn:{b:{lab:'The friend {A:they} turns on',f:(A,w)=>w.al==='f',r:(A,w)=>(aMates(A.id).includes(w.id)?100:0)+aMate(A,w)*3+w.pop/10}},
 faceturn:{b:{lab:'The face {A:they} stands with',f:(A,w)=>w.al==='f',r:(A,w)=>w.pop+aMate(A,w)*2}},
 betrayal:{b:{lab:'The partner {A:they} betrays',f:(A,w)=>w.al==='h',r:(A,w)=>(aMates(A.id).includes(w.id)?100:0)+aMate(A,w)*3+w.pop/10}},
 mentor:{b:{lab:'The mentor',f:(A,w)=>w.ring>=A.ring+15,r:(A,w)=>w.ring+aMate(A,w)}},
 proveit:{b:{lab:'The star {A:they} has to beat',f:(A,w)=>{const g=aGrpOf(A)[0];return !!g&&aGrpOf(w).some(x=>aClash(g,x))},r:(A,w)=>w.pop}},
 team:{b:{lab:'{A:Their} partner',f:(A,w)=>!inTeam(A.id,w.id),r:(A,w)=>{try{return teamParts(A,w).reduce((s,x)=>s+x.v,0)*3+w.pop/10}catch(e){return w.pop/10}}}},
 faction:{b:{lab:'First recruit',f:(A,w)=>w.g===A.g&&w.al===A.al,r:(A,w)=>aMate(A,w)*3+w.pop/10},c:{lab:'Second recruit',f:(A,w)=>w.g===A.g&&w.al===A.al,r:(A,w)=>aMate(A,w)*3+w.pop/10}},
 retire:{b:{lab:'The rival whose career is on the line',f:(A,w)=>w.pop<ARC_STAR&&!isChampW(w),r:(A,w)=>aHeat(A.id,w.id)*2+w.pop}},
 stakes:{b:{lab:'The rival',f:(A,w)=>true,r:(A,w)=>aHeat(A.id,w.id)*2+w.pop}},
 tap:{b:{lab:'Who {A:they} makes tap',f:(A,w)=>w.g===A.g,r:(A,w)=>aHeat(A.id,w.id)*2+w.pop}},
 shoot:{b:{lab:'Who {A:they} aims it at',f:(A,w)=>true,r:(A,w)=>aHeat(A.id,w.id)*2+w.pop}},
 reunion:{b:{lab:'{A:Their} old partner',f:(A,w)=>!inTeam(A.id,w.id)&&(!aGoldRe()||aGoldOk(A,w)),r:(A,w)=>(Object.keys(S.tagW||{}).some(k=>k.split('|').includes(A.id)&&k.split('|').includes(w.id))?100:0)+aMate(A,w)*3+w.pop/10}},
 copycat:{b:{lab:'Who {A:they} copies',f:(A,w)=>w.pop>=A.pop+10&&w.g===A.g,r:(A,w)=>w.pop}},
 torch:{b:{lab:'Who gets the torch',f:(A,w)=>w.pop<70&&w.pop>=40&&w.g===A.g,r:(A,w)=>w.ring+w.mic/2}},
 passtitle:{b:{lab:'The successor',f:(A,w)=>w.pop<70&&w.pop>=40&&w.g===A.g,r:(A,w)=>w.ring+w.mic/2}},
 dream:{b:{lab:'The dream opponent',f:(A,w)=>w.pop>=ARC_STAR,r:(A,w)=>w.pop}},
 breakfree:{b:{lab:'The leader tormenting {A:them}',f:(A,w)=>w.al==='h'&&w.pop>=A.pop-5,r:(A,w)=>(aTeams(A.id).some(t=>t.m.includes(w.id))?100:0)+w.pop}},
 absolute:{b:{lab:'Who has to stop {A:them}',f:(A,w)=>w.g===A.g,r:(A,w)=>w.pop+aHeat(A.id,w.id)}},
 earnfight:{b:{lab:'The despised foe',f:(A,w)=>true,r:(A,w)=>aHeat(A.id,w.id)*2+w.pop}},
 number:{b:{lab:'Who has {A:their} number',f:(A,w)=>w.g===A.g,r:(A,w)=>aHeat(A.id,w.id)*2+w.pop+w.ring/2}},
 wedding:{b:{lab:'Half of the happy couple',f:(A,w)=>true,r:(A,w)=>aMate(A,w)*3+w.pop/10},c:{lab:'The other half',f:(A,w)=>true,r:(A,w)=>aMate(A,w)*3+w.pop/10}},
 faith:{b:{lab:'Who in the faction pushes back',f:(A,w)=>aTeams(A.id).some(t=>(t.type==='faction'||t.type==='trios')&&t.m.includes(w.id)&&t.m.filter(id=>id!==A.id&&aMine(id)).length>=2),r:(A,w)=>w.pop}},
 haircut:{b:{lab:'The rival who isn\'t fooled',f:(A,w)=>true,r:(A,w)=>aHeat(A.id,w.id)*2+w.pop}},
 goodwill:{b:{lab:'The rival who isn\'t buying it',f:(A,w)=>w.al==='f',r:(A,w)=>aHeat(A.id,w.id)*2+w.pop}},
 factionwar:{b:{lab:'The rival leader',f:(A,w)=>!aTeams(A.id).some(t=>(t.type==='faction'||t.type==='trios')&&t.m.includes(w.id)),r:(A,w)=>w.pop+(w.al!==A.al?20:0)}}};
window.ARC_CAST=ARC_CAST;
/* ---- v574: only offer a story they can finish. arcOdds estimates the chance that every build stop clears its star bar in
   time, booked well: the best legal promo type or the plan's best opponent for each stop, one try a week, with the payoff's
   week held back. It assumes rested wrestlers in an ordinary mood and no crowd chant, so offers don't flicker week to week.
   An arc (or a partner choice) under ARC_ODDS_MIN isn't offered. Running arcs are never touched. ---- */
let ARC_ODDS_MIN=.85;/* v631: was .6 — the price buys a story you can finish */
const ARC_OC=new Map();
/* the stars a promo can land, with chances. The opening sets which calls can come up, so each opening is weighed the way
   openScene picks it and its three calls the way dealChoices fills them (one off the scene's hook, one for their side,
   the rest from anything that fits); then quietPromo + finalizePromo are worked through every way the calls can fall */
const AP_C=new Map();
function aPromoScenes(p){const sig=id=>{const w=id&&aW(id);return w?[id,Math.round(w.pop),Math.round(w.mic),Math.round(w.ring),w.al,(w.tr||[]).join(),titlesOf(id).length].join(':'):''};
 const key=[S.seed||'',p.type,sig(p.a),sig(p.b)].join('|');if(AP_C.has(key))return AP_C.get(key);
 const sc=SCENES[p.type];const base=p.b?sc.duo:(sc.solo||sc.duo);const T=titlesOf(p.a)[0];const ctx={A:aW(p.a),B:p.b?aW(p.b):null,X:null,T:T?T.n:'',F:'their crew',QUIET:1};
 const byK=new Map();(base.texts||[base.text]).map(t=>typeof t==='string'?{t}:t).filter(o=>okFor(o,ctx)).forEach(o=>{const K=sceneTags(p,o);const id=[...K].sort().join();const w=(o.al||o.vs?2.5:1)*(o.gim?12:1);const e=byK.get(id);if(e)e.w+=w;else byK.set(id,{K,w})});
 const tot=[...byK.values()].reduce((x,e)=>x+e.w,0);const out=[];
 byK.forEach(e=>{ctx.K=e.K;const el=base.ch.filter(c=>okFor(c,ctx));const ok=c=>!c.ch&&!c.turn&&!c.stp&&!c.drop;let use=el.filter(ok);if(!use.length)use=[{s:'mic',d:.08,h:8,p:2}];
  const av=(l,f)=>l.reduce((x,c)=>x+f(c),0)/l.length;const slots=[];el.filter(c=>c.key&&ok(c)).slice(0,3).forEach(c=>slots.push([c]));
  const hk=use.filter(c=>hookOn(c,e.K));if(hk.length&&slots.length<3)slots.push(hk);const al=use.filter(c=>c.al||c.vs);if(al.length&&slots.length<3)slots.push(al);while(slots.length<3)slots.push(use);
  out.push({w:e.w/tot,pr:av(slots,l=>av(l,c=>chance(c,ctx))),h:av(slots,l=>av(l,c=>c.h||0))});ctx.K=null});
 if(AP_C.size>3000)AP_C.clear();AP_C.set(key,out);return out}
function aPromoDist(p){const A=aW(p.a),B=p.b?aW(p.b):null;if(!SCENES[p.type])return null;let sc;try{sc=aPromoScenes(p)}catch(e){return null}
 const abs=!!(B&&PT[p.type]&&PT[p.type].absent),face=!!B&&!abs&&p.type!=='vignette';const beats=face?(QP_BEATS.duo[p.type]||QP_BEATS.duoDef):QP_BEATS.solo;
 /* the same mic as finalizePromo — a Callout is the one talking, a Promo Battle both equally */
 const base=promoBase(promoMic(p,A,B)),fh=B?heatVal(heatOf(A.id,B.id),false)/STAR_PER:0;/* v626: the same parts as finalizePromo */
 const dist=new Map();
 sc.forEach(({w:wt})=>{const st=clamp(Math.round((base+fh)*4)/4,.5,5);dist.set(st,(dist.get(st)||0)+wt)});return [...dist]}
const aAtLeast=(dist,x)=>dist.reduce((t,d)=>t+(d[0]>=x-1e-9?d[1]:0),0);
/* the same fixed rolls every time, so a match's odds don't wobble between screens */
const AR_ROLLS=(()=>{const r=seeded('arc-odds');return Array.from({length:240},()=>Array.from({length:12},()=>r()))})();
function aMatchP(m,mctx,need){let res;try{res=rateMatch(m,Object.assign({},mctx,{preview:true}))}catch(e){return null}
 const skip=['Tired legs','Morale','Locker room mood','Hyped on the mic tonight'];const det=res.bd.det-res.bd.parts.reduce((x,p)=>x+(skip.includes(p[0])?p[1]:0),0);
 const n=m.sides.flat().length;const pairs=n===2?1:Math.max(1,n);const unk=Math.min(5,res.unknown||0);let hit=0;
 AR_ROLLS.forEach(r=>{let raw=det+(r[0]*6-3)+(r[1]*2-1)*(res.risk||0);for(let i=0;i<unk;i++)raw+=(SPARK_LO+r[2+i]*(SPARK_HI-SPARK_LO))/pairs;
  if(clamp(uStars(raw),.25,5)>=need-1e-9)hit++});return hit/AR_ROLLS.length}
const aCopy=a=>{const o=Object.assign({},a);for(const k in o)if(Array.isArray(o[k]))o[k]=o[k].slice();return o};
/* the segments a good booker could use for one line of the arc's plan */
function aOddsSegs(a,sp){const out=[];const have=id=>{const w=aW(id);return !!(w&&!w.retd)};
 if(sp.kind==='promo'){if(!have(sp.a)||sp.b&&!have(sp.b))return out;const A=aW(sp.a);
  Object.keys(PT).forEach(t=>{const P=PT[t];if(P.opp)return;if(t!==sp.type&&(P.turn||P.champ&&!titlesOf(A.id).length||t==='vignette'&&sp.b))return;if(P.b==='req'&&!sp.b)return;if(P.b==='no'&&sp.b)return;
   const p={type:t,a:sp.a,b:sp.b||null};const s=aSegPromo(p);s.ppv=false;out.push({s,p});
   /* v631: a promo alone can be cut with a helper beside them, either one leading */
   if(!sp.b&&P.b!=='req'&&!P.champ&&t!=='turn')aMates(sp.a).filter(have).filter(id=>id!==a.b&&id!==a.c).map(aW).sort((x,y)=>y.mic-x.mic).slice(0,2).forEach(H=>[[sp.a,H.id],[H.id,sp.a]].forEach(([x,y])=>{const q={type:t,a:x,b:y};const s2=aSegPromo(q);s2.ppv=false;out.push({s:s2,p:q})}))});return out}
 const core=sp.vs2?sp.vs2.flat():sp.vs?sp.vs.slice():(sp.side||[]).slice();if(!core.length||!core.every(have))return out;
 const stip=sp.stip||'std';const shapes=[];
 if(sp.vs2)shapes.push(sp.vs2.map(x=>x.slice()));else if(sp.vs)shapes.push([[sp.vs[0]],[sp.vs[1]]]);
 else{const n=sp.n||1;const g=aW(core[0]).g;const ex=core.concat(sp.ri?[sp.ri.x]:[]);
  const fl=l=>sp.oppF?l.filter(sp.oppF):l;const all=ownList('p').filter(w=>!w.retd&&!ex.includes(w.id)).sort((x,y)=>y.pop-x.pop);
  if(sp.ffa){let o=fl(all.filter(w=>w.g===g)).slice(0,sp.ffa);if(o.length===sp.ffa)shapes.push([core].concat(o.map(w=>[w.id])))}
  else{let pool=fl(all.filter(w=>w.g===g));if(pool.length<n&&!sp.title)pool=fl(all);const top=pool.slice().sort((x,y)=>(y.ring*.7+y.pop*.3)-(x.ring*.7+x.pop*.3)).slice(0,n===1?8:n===2?5:5);
   if(top.length>=n)aCombos(top,n).forEach(cb=>shapes.push([core,cb.map(w=>w.id)]));}}
 shapes.forEach(sides=>{const type=sides.length===3?'triple':sides.length===4?'four':sides[0].length===1&&sides[1].length===1?'singles':sides[0].length===2?'tag':sides[0].length===3?'trios':sp.type;
  let legal=true;try{legal=stip==='std'||stipOk(stip,type,!!sp.ppv)}catch(e){}if(!legal)return;
  const wins=sp.win!=null?[sp.win]:sides.map((x,i)=>i);wins.forEach(w=>{const m={type,stip,sides,winner:w,title:sp.title||''};if(sp.fin){m.fin=sp.fin;try{if(finWhy(m,sp.fin))return}catch(e){}}if(sp.ri){const t=sp.ri.t==='$opp'?(sides[1]||[])[0]:sp.ri.t;if(t)m.ri={k:sp.ri.k,x:sp.ri.x,t,turn:!!sp.ri.turn}}
   const pos=sp.main?'me':'mid';const s=aSegMatch(m,pos);s.ppv=!!sp.ppv;out.push({s,m,ctx:{ppv:!!sp.ppv,pos}})})});
 return out}
/* one stop: the best chance a legal booking gives, and the arc as it stands after it */
function aStopOdds(D,a,i){const A=aW(a.a);let plan=null;try{plan=D.plan(a,'build')}catch(e){}if(!plan||!plan.length)return {p:1,a,blind:1};
 const need=aMinAt(D,i)-aEase(A);const rf=aRiseF(A);
 const eng=[];plan.forEach(sp=>aOddsSegs(a,sp).forEach(c=>eng.push(c)));if(!eng.length)return {p:1,a,blind:1};
 const rate=(list,strict)=>{let best=null;const one=c=>{let after=aCopy(a);if(strict){const r=aStepRun(D,c.s,a);if(!r.t)return;after=r.c}
   const bon=i&&!(a.b&&D.bstep!==0&&!c.s.ids.includes(a.b))?ARC_BUILD*i*(1+rf):0;
   const pb=c.p?aPBFor(a,c.p):null;const nd=pb!=null?Math.min(need,pb):need;
   const p=c.p?(d=>d?aAtLeast(d,nd-bon):null)(aPromoDist(c.p)):aMatchP(c.m,c.ctx,need-bon);if(p==null)return;if(!best||p>best.p)best={p,a:after}};for(const c of list){one(c);if(best&&best.p>=.97)break}return best};
 /* some stops need a run of segments to pass their own test; those are rated on the plan's segments */
 return rate(eng,true)||rate(eng,false)||{p:1,a,blind:1}}
function arcOddsOf(k,id,o){const A=aW(id);if(!A)return {odds:0,stops:[]};const v=aVarOf(k);const sl=arcStoryPick(k,id,v,o.b);const SL=sl&&(ARC_STORY[k]||[]).find(x=>x.id===sl);
 const D=aDK(k,v,SL&&SL.road?sl:null);if(D.offShow)return {odds:1,stops:[]};
 let a=Object.assign({id:'odds',a:id,have:0,st:[],stage:'build',v,sl,rd:SL&&SL.road?1:0,al0:A.al},o);const need=D.need2?D.need2({a:id,g:o.g}):D.need;a.need=need;
 const stops=[];for(let i=0;i<need;i++){a.have=i;const r=aStopOdds(D,a,i);stops.push(r.p);a=aCopy(r.a)}
 /* one try a week; the last week of the window is the payoff's */
 const tries=need+ARC_SLACK;const run=k==='ironman';let d=Array(need+1).fill(0);d[0]=1;
 for(let t=0;t<tries;t++){const n=Array(need+1).fill(0);d.forEach((m,h)=>{if(!m)return;if(h===need){n[h]+=m;return}n[h+1]+=m*stops[h];n[run?0:h]+=m*(1-stops[h])});d=n}
 return {odds:d[need],stops}}
function arcOdds(k,id,o){const A=aW(id);if(!A)return 0;if(!ARC_BARS)return 1;const sig=x=>{const w=x&&aW(x);return w?`${x}:${Math.round(w.pop)}:${Math.round(w.mic)}:${Math.round(w.ring)}`:''};
 const key=[S.seed||'',S.season,AW(),k,sig(id),sig(o.b),sig(o.c),o.t||'',o.g||'',o.stip||'',o.f||'',aRiseF(A),arcStoryCur(k)||''].join('|');
 if(ARC_OC.has(key))return ARC_OC.get(key);let v=1;try{v=arcOddsOf(k,id,o).odds}catch(e){console.warn('arc odds',k,e)}
 if(ARC_OC.size>6000)ARC_OC.clear();ARC_OC.set(key,v);return v}
const aOddsOk=(k,id,o)=>!ARC_ODDS_MIN||arcOdds(k,id,o)>=ARC_ODDS_MIN-1e-9;
window.arcOdds=arcOdds;window.__arcOdds={of:arcOddsOf,promo:aPromoDist,match:aMatchP,set:v=>{ARC_ODDS_MIN=v;ARC_OC.clear();AP_C.clear()},get min(){return ARC_ODDS_MIN}};
/* ---- v631: promo stops by their own standard, helpers on the mic, and growing along the way ----
   A promo stop's bar is the lower of the stop's own bar and the wrestler's personal mark: the stars their usual promo of that
   type lands (worked out like the odds above, at the Mic they started the arc with), plus ARC_PBSTR (0: a solid night by their own standard). Promo types that need a
   second person are judged with that person. A promo stop that wants them alone also counts when a tag partner, faction-mate
   or known friend stands with them (aStepRun): the helper's Mic lifts the promo, and the bar stays the wrestler's own.
   Every stop that counts grows the skill it used (ARC_STEPG × the usual training gain: Mic for a promo, In-ring for a match). */
const ARC_PBSTR=0,ARC_STEPG=2.5;
/* v635: a finished build always gets a fair shot at its payoff: at least ARC_PAYWIN weeks from the week it opens
   (a payoff that needs a PPV still moves on to the next one). Find Your Voice's "someone 10+ more popular" counts from
   where they started, and never asks for more than the biggest star you have. */
const ARC_PAYWIN=2;
function aPayOpen(a,wk){a.stage='pay';a.payFrom=wk+1;a.end=Math.max(a.end,a.payFrom+ARC_PAYWIN-1)}
function aVoiceBar(a){const A=aW(a.a);if(!A)return 999;const base=Math.min(A.pop,a.p0!=null?a.p0:A.pop)+10;const top=Math.max(0,...aRoster([a.a]).map(w=>w.pop));return Math.min(base,top||base)}
function aPB(A,t,mic,b){if(!A||!SCENES[t]||!PT[t])return null;const req=PT[t].b==='req';if(req&&!b)return null;const m0=A.mic;if(mic!=null)A.mic=mic;let d=null;
 try{d=aPromoDist({type:t,a:A.id,b:req?b:null})}catch(e){d=null}finally{A.mic=m0}if(!d||!d.length)return null;
 const tw=d.reduce((x,e)=>x+e[1],0);return Math.round((d.reduce((x,e)=>x+e[0]*e[1],0)/tw+ARC_PBSTR)*4)/4}
/* the bar for a promo segment p in arc a (its own mark, or null when the stop's bar is the lower) */
function aPBFor(a,p){const A=aW(a.a);if(!A||!p||p.kind&&p.kind!=='promo')return null;const o=p.a===a.a?p.b:p.a;if(p.a!==a.a&&p.b!==a.a)return null;
 const m=a.m0!=null?a.m0:A.mic-(a.gm||0);return aPB(A,p.type,m,o)}
const aHelper=(a,id)=>!!id&&id!==a.a&&id!==a.b&&id!==a.c&&aMates(a.a).includes(id);
/* a build stop's test, on a copy of the arc: {t: it counts, c: the arc as it stands after, help: who stood with them} */
function aStepRun(D,s,a){const cp=()=>{const c=Object.assign({},a);for(const k in c)if(Array.isArray(c[k]))c[k]=c[k].slice();return c};
 let c=cp(),t=false;try{t=!!D.step(s,c)}catch(e){t=false}if(t)return {t,c};
 const o=s.kind==='promo'&&s.b&&s.ids.includes(a.a)?(s.a===a.a?s.b:s.a):null;
 if(o&&aHelper(a,o)){const c2=cp();let t2=false;try{t2=!!D.step(Object.assign({},s,{a:a.a,b:null,ids:[a.a],sides:[[a.a]]}),c2)}catch(e){t2=false}if(t2)return {t:true,c:c2,help:o}}
 return {t,c}}
/* the bar a stop shows: {bar} or, when it takes a promo or a match, {bar, pb: the promo's own mark} */
function aBar(D,o,i){const A=aW(o.a);const fx=aMinAt(D,i)-aEase(A);let pl=null;try{pl=D.plan(Object.assign({},o,{have:i,st:(o.st||[]).slice(),stage:'build'}),'build')}catch(e){pl=null}
 const pr=(pl||[]).filter(sp=>sp.kind==='promo');if(!pr.length)return {bar:fx};const pb=Math.min(...pr.map(sp=>{const v=aPBFor(o,sp);return v==null?fx:v}));
 if(pb>=fx)return {bar:fx};return pr.length===pl.length?{bar:pb}:{bar:fx,pb}}
const aBarTxt=(D,o,i,f)=>{const b=aBar(D,o,i);return f(b.bar)+(b.pb!=null?` (a promo: ${b.pb}★+)`:'')};
/* the stop's words with its real bar: a bar written into the words is swapped for it, otherwise it's added in format f */
function aStopWords(o,D,i,f){const w=arcWords(o,aBuildAt(D,i));if(D.offShow)return w;if(!ARC_BARS)return aNoBar(w);const RX=/(\d)([¼½¾]?)★\+/;if(RX.test(w))return w.replace(RX,()=>aBarTxt(D,o,i,v=>v+'★+'));return w+aBarTxt(D,o,i,f)}
window.aStopWords=aStopWords;
function arcCastList(A,k,role,ex,base){const R=(ARC_CAST[k]||{})[role];if(!R)return [];const l=aRoster([A.id].concat(ex||[])).filter(w=>!arcIn(w.id)&&R.f(A,w)&&(role!=='b'||!!arcStoryPick(k,A.id,null,w.id))).sort((x,y)=>R.r(A,y)-R.r(A,x));
 /* a first choice with a second still to come is judged when the pair is known (arcCard) */
 if(!base||role==='b'&&(ARC_CAST[k]||{}).c)return l.slice(0,6);const out=[];for(const w of l){if(out.length>=6)break;let o=Object.assign({},base,{[role]:w.id});const D=ARCS[k];if(D.recast)try{o=D.recast(A,o)||o}catch(e){}if(aOddsOk(k,A.id,o))out.push(w)}return out}
window.arcCastList=arcCastList;
/* one card: the arc as it would run for them, or null when it can't */
function arcCard(A,k){if(!arcOpenK(k)||arcRan(k)||ARC_MANY[k]&&arcRanW(k,A.id))return null;const D=ARCS[k];let p=null;try{p=D.pick(A)}catch(e){p=null}if(!p)return null;
 const C=ARC_CAST[k];if(C){for(const r of ['b','c']){if(!C[r])continue;const l=arcCastList(A,k,r,r==='c'&&p.b?[p.b]:[],Object.assign({k,a:A.id},p));if(!p[r]||!l.some(w=>w.id===p[r])){if(!l.length)return null;p[r]=l[0].id}}}
 if(p.b&&p.c&&p.b===p.c)return null;if(D.recast)try{p=D.recast(A,p)||p}catch(e){}
 /* every arc runs with a storyline that fits them (and their partner or rival); none fits, no arc */
 if(!arcStoryPick(k,A.id,null,p.b))return null;const o=Object.assign({k,a:A.id},p);return aOddsOk(k,A.id,o)?o:null}
function arcLaneOk(A,k){const D=ARCS[k];return aStar(A)?(D.lane==='star'||D.star):D.lane!=='star'}
/* deal a hand: one Mic, one In-ring, one trait/popularity (superstars: three story arcs); an empty lane borrows from the others */
function arcDeal(A,n,keep){S.arcHand=S.arcHand||{};A.arcDeal=(A.arcDeal||0)+1;const r=seeded((S.seed||'')+'|deal|'+A.id+'|'+A.arcDeal+'|'+S.season);const out=(keep||[]).slice();
 const lanes=aStar(A)?[null,null,null]:['mic','ring','trait'];while(lanes.length<(n||3))lanes.push(null);
 const draw=lane=>{const l=Object.keys(ARCS).filter(k=>!out.includes(k)&&arcLaneOk(A,k)&&(!lane||ARCS[k].lane===lane||(lane==='mic'&&ARCS[k].star&&ARCS[k].lane==='mic'))).map(k=>({k,c:arcCard(A,k)})).filter(x=>x.c);
  if(!l.length)return null;const ws=l.map(x=>arcWeight(x.k,A));const tot=ws.reduce((a,b)=>a+b,0);let x=r()*tot;for(let i=0;i<l.length;i++){x-=ws[i];if(x<=0)return l[i].k}return l[l.length-1].k};
 lanes.slice(out.length).forEach(l=>{const k=draw(l)||draw(null);if(k)out.push(k)});
 S.arcHand[A.id]={k:out,at:AW(),ppv:S.arcPPV||0,al:A.al,star:aStar(A)?1:0,end:A.arcEnd||0};return out}
/* the hand they hold now: redealt after a PPV, after one of their arcs ends, or when they turn or become a superstar */
function arcHand(id){const A=aW(id);if(!A||A.own!=='p')return [];S.arcHand=S.arcHand||{};let h=S.arcHand[id];
 if(!h||h.ppv!==(S.arcPPV||0)||h.al!==A.al||h.star!==(aStar(A)?1:0)||(A.arcEnd||0)>h.end)arcDeal(A,3),h=S.arcHand[id];
 let cards=h.k.map(k=>arcCard(A,k)).filter(Boolean);const want=3;
 if(cards.length<Math.min(want,h.k.length||want)&&h.fill!==AW()){arcDeal(A,want,cards.map(c=>c.k));h=S.arcHand[id];h.fill=AW();cards=h.k.map(k=>arcCard(A,k)).filter(Boolean)}return cards}
function arcOffer(id){return arcHand(id)}
window.arcOffer=arcOffer;
function arcUnlockTick(notes){S.arcSeen=S.arcSeen||[];const now=Object.keys(ARC_GATE).filter(arcOpenK);const nw=now.filter(k=>!S.arcSeen.includes(k));
 if(nw.length&&S.arcSeen.length+Object.keys(ARC_GATE).length>0&&S.arcSeenInit){const t=`📖 Bigger stories open up: ${nw.map(k=>ARCS[k].i+' '+ARCS[k].n).join(', ')} can now be assigned.`;newsP(t);if(notes&&!ON())notes.push(t)}S.arcSeen=now;S.arcSeenInit=1}
window.arcUnlockTick=arcUnlockTick;
/* v498: a payoff that only works on a PPV gets a deadline that lands on one, so the window can't close between PPVs.
   Runs on start, on load (rescues runs already in a save) and before the deadline check. */
const aNeedsPPV=D=>{const t=String(D&&D.payoff||'');return /PPV/.test(t)&&!/main event/i.test(t)};
/* v648: when a payoff can really air. arcPayWk: the earliest week (absolute) it can — the stops left at one a week, never
   before the arc's fifth week, and on a PPV when the payoff needs one. arcPayableNow:
   tonight can be it. Nothing asks for a payoff (Book it, the checklist, the network) before then. */
const aSWk=e=>S.week+e-AW();
const aPPVAt=e=>calPpvAt(aSWk(e));/* past the year's end it reads next year's calendar (yearcal.js) */
/* out: weeks before the arc can move (someone in it is off TV) */
function arcPayWk(a,out){const D=aD(a);const from=AW()+(out||0);let w=a.stage==='pay'?Math.max(a.payFrom||0,from):from+Math.max(1,(a.need||0)-(a.have||0));
 if(!aNeedsPPV(D))return w;
 for(let e=w;e<w+SEASON;e++)if(aPPVAt(e))return e;return w}
function arcPayableNow(a){if(!a||a.stage!=='pay'||a.done||AW()<(a.payFrom||0))return false;const D=aD(a);if(!aNeedsPPV(D))return true;
 const sh=typeof curShow==='function'?curShow():null;return !!(sh&&sh.ppv)}
/* "The payoff opens in week 14." / "The payoff is at Full Gear, week 36." / "The payoff is next week." */
function aPayWhen(a){const e=arcPayWk(a);const pv=aNeedsPPV(aD(a))?aPPVAt(e):'';const wk=aSWk(e);
 if(e<=AW())return pv?`The payoff is tonight at ${pv}.`:'The payoff is tonight.';
 if(e===AW()+1)return pv?`The payoff is next week at ${pv}.`:'The payoff is next week.';
 return pv?`The payoff is at ${pv}, week ${wk}.`:`The payoff opens in week ${wk}.`}
/* the stops an arc takes with the storyline it would get (0: no storyline fits, so it can't start), read by arcStart and arcPayBy */
function aNeedOf(k,id,o){const sl=arcStoryPick(k,id,aVarOf(k),o&&o.b);if(!sl)return 0;const SL=(ARC_STORY[k]||[]).find(x=>x.id===sl);const D=SL&&SL.road?aDK(k,null,sl):aDK(k);return D.need2?D.need2({a:id,g:o&&o.g}):D.need}
/* weeks until everyone the arc needs is back (an injury, or the story's own time off TV) */
const aOutW=a=>Math.max(0,...aNeeds(a).map(aW).map(w=>w&&w.inj||0));
/* can this GM land an arc payoff by season week dueWk, with a week to spare? (the network only asks when one can) A running
   arc counts when its stops finish a week before the deadline (or its payoff is already open), waiting for anyone who's out;
   with a slot free, so does an arc on offer that the bank covers and that's short enough to start this week and still leave
   that week, counting any time off TV it opens with. A fresh 3-stop arc needs the whole window, so it doesn't count.
   skip: a running arc to leave out, as if its slot were open */
function arcPayBy(b,dueWk,skip){if(!S||!Array.isArray(S.arcs))return false;const due=AW()+(dueWk-S.week);
 const fits=(a,out)=>arcPayWk(a,out)<=due&&(a.stage==='pay'||AW()+out+Math.max(1,(a.need||0)-(a.have||0))<=due-1);
 const mine=S.arcs.filter(a=>a!==skip&&!a.done&&S.w[a.a]&&S.w[a.a].own===b);if(mine.some(a=>fits(a,aOutW(a))))return true;
 if(mine.length>=ARC_SLOTS||typeof ownList!=='function')return false;const free=w=>{const why=arcCanStart(w.id);return !why||!!skip&&w.id!==skip.a&&!arcOf(w.id)&&!arcHeldOf(w.id)};
 return ownList(b).some(w=>!w.inj&&free(w)&&arcHand(w.id).some(o=>{const D=ARCS[o.k],need=D&&aNeedOf(o.k,w.id,o);if(!need||aCost(o.k,w.id,o)>(S.money[b]||0))return false;
  const sl=arcStoryPick(o.k,w.id,aVarOf(o.k),o.b),SL=(ARC_STORY[o.k]||[]).find(x=>x.id===sl);return fits(Object.assign({},o,{a:w.id,sl,rd:SL&&SL.road?1:0,need,have:0,stage:'build'}),D.offTV||0)}))}
/* an arc that was on course to pay off by the network's deadline (MANDS.arcpay) lost someone, to an injury or for good, and nothing
   else can get there now: the mandate is called off at the deadline (md.hurt, read by its still()) unless it's delivered after all */
function arcMandLost(a){const md=S.mand&&S.mand.p;if(!md||md.k!=='arcpay'||md.done||md.hurt||S.week>md.due)return;const due=AW()+md.due-S.week;
 if(arcPayWk(a)>due||!a.done&&(arcOutList(a).every(w=>w.rein)||arcPayWk(a,aOutW(a))<=due))return;
 if(arcList().some(x=>x!==a&&!x.done&&aMine(x.a)&&arcPayWk(x,aOutW(x))<=due)||arcPayBy('p',md.due,a))return;md.hurt=1}
Object.assign(window,{arcPayWk,arcPayableNow,arcPayBy,aPayWhen});
function aPPVEnd(D,end,st){st=st||S;if(!aNeedsPPV(D))return end;const wkOf=e=>st.week+e-(awBase(st)+st.week);
 for(let e=end;e<end+SEASON;e++)if(calPpvAt(wkOf(e)))return e;return end}
function arcCanStart(id){const A=aW(id);if(!A||A.own!=='p'||A.retd)return 'Not on your roster';if(S.phase!=='season')return 'Arcs start once the season is under way';if(arcOf(id))return `${A.name} is already in an arc`;if(arcHeldOf(id))return `${A.name}'s arc is on hold`;
 const run=arcList().filter(a=>aMine(a.a)).length;if(run>=ARC_SLOTS)return `You have ${ARC_SLOTS} arcs running. Finish one first`;
 if(run+arcReadyList().length>=ARC_SLOTS)return 'A held arc is ready for the open slot. Resume it or drop it first';return ''}
window.arcCanStart=arcCanStart;
/* v461: {X} = whoever beat them at the start of this road (a.foe); {G1}-{G3} = the wrestlers cast as the three ghosts (a.gh) */
function aXFill(t,o){o=o||{};const nm=id=>id&&aW(id)?aW(id).name:'';return String(t==null?'':t).replace(/\{X\}/g,nm(o.foe)||'the wrestler who beat {A:them}').replace(/\{G([123])\}/g,(m,i)=>nm((o.gh||[])[i-1])||(o.k==='mystery'?'a suspect':'a mystery ghost')).replace(/\{K\}/g,nm(o.killer)||'the killer')}
function arcWords(o,txt){const nm=id=>id&&aW(id)?aW(id).name:'';txt=aXFill(txt,o);const t=(o.t&&TRAITS[o.t])?TRAITS[o.t].n:'';const st=o.stip&&STIPS[o.stip]?STIPS[o.stip].n:'';const g=o.g&&typeof FG_N!=='undefined'?FG_N[o.g]:o.g||'';
 return aPrFill(txt||'',o).replace(/\{A\}/g,nm(o.a)||'they').replace(/\{S\} match/g,st&&/match$/i.test(st)?st:st+' match').replace(/\{B\}/g,nm(o.b)).replace(/\{C\}/g,nm(o.c)).replace(/\{S\}/g,st).replace(/\{G\}/g,g).replace(/\{F2\}/g,o.fn2||'the other faction').replace(/\{F\}/g,o.fn||'the faction').replace(/\{T\}/g,t)}
function aStarGets(g){g=String(g||'').replace(/^A lot of In-ring and /,'').replace(/\s*\(or a bit of In-ring and Mic if \{A:their\} slots are full\)/,'')
 .replace(/^(In-ring|Mic)(\s*\([^)]*\))?(,\s*and\s+|,\s*|\s+and\s+)?/,'').replace(/(,\s*|\s+and\s+)(In-ring|Mic)\b(\s*\([^)]*\))?/g,'').replace(/^,\s*/,'').trim();
 if(!g)return 'A bigger payoff and popularity';const pop=/popularity/i.test(g);return 'A bigger payoff'+(pop?', ':', popularity, ')+g}
function arcGain(D,A,a){const st=a&&a.star!=null?!!a.star:aStar(A);return arcWords(a||{},st&&D.lane!=='star'?aStarGets(D.gets):D.gets||'')}
function arcStart(id,i,cast){if(typeof mpLocked==='function'&&mpLocked())return;const why=arcCanStart(id);if(why)return toast(why);const l=arcOffer(id);let o=typeof i==='number'?l[i]:l.find(x=>x.k===i);if(!o)return;const D=aDK(o.k);
 if(cast){const A0=aW(id);o=Object.assign({},o);['b','c'].forEach(r=>{if(cast[r]&&arcCastList(A0,o.k,r,r==='c'?[cast.b||o.b]:[],Object.assign({},o,r==='c'?{b:cast.b||o.b}:{})).some(w=>w.id===cast[r]))o[r]=cast[r]});if(o.b&&o.c&&o.b===o.c)return toast('Pick two different people.');if(D.recast)try{o=D.recast(A0,o)||o}catch(e){}if(!aOddsOk(o.k,id,o))return toast('That pairing is too much of a long shot. Pick someone else.')}
 const c=aCost(o.k,id,o);if(S.money.p<c)return toast(`This arc costs ${money(c)} up front.`);S.money.p-=c;const A=aW(id);A.arcN=(A.arcN||0)+1;
 const sl0=arcStoryPick(o.k,id,aVarOf(o.k),o.b);const SL0=sl0&&(ARC_STORY[o.k]||[]).find(x=>x.id===sl0);const DR=SL0&&SL0.road?aDK(o.k,null,sl0):D;const need=aNeedOf(o.k,id,o)||DR.need;const a=Object.assign({rd:SL0&&SL0.road?1:0,id:'a'+Date.now().toString(36)+Math.floor(Math.random()*999),a:id,m0:Math.round(A.mic),p0:Math.round(A.pop),start:AW(),end:AW()+Math.max(need+ARC_SLACK,ARC_WEEKS+1),have:0,need,st:[],stage:'build',star:aStar(A)?1:0,cost:c,v:aVarOf(o.k),al0:A.al,fit:arcFitOf(A)===o.k?1:0},o);
 a.sl=arcStoryPick(o.k,id,a.v,a.b);if(!a.sl){S.money.p+=c;A.arcN--;return toast('No storyline fits that pairing.')}try{if(D.setup)D.setup(a,A)}catch(e){console.warn('arc setup',e)}try{const SLx=arcStoryOf(a);if(SLx&&SLx.setup)SLx.setup(a,A)}catch(e){console.warn('arc story setup',e)}a.end=aPPVEnd(aD(a),a.end);arcList().push(a);if(S.arcHand)delete S.arcHand[id];S.arcUsed=S.arcUsed||{};(S.arcUsed[S.season]=S.arcUsed[S.season]||[]).push(o.k);S.arcUsedSL=S.arcUsedSL||{};(S.arcUsedSL[S.season]=S.arcUsedSL[S.season]||[]).push(o.k+':'+a.sl);S.arcUsedW=S.arcUsedW||{};{const u=S.arcUsedW[S.season]=S.arcUsedW[S.season]||{};(u[id]=u[id]||[]).push(o.k)}newsP(`📖 ${arcHead(a)||arcLine(a,'start')} (${D.n})`);save();render();arcOpen(id)}
window.arcStart=arcStart;
function arcDrop(id){const a=arcOf(id);if(!a)return;if(!confirm(`Drop ${aW(id).name}'s ${aD(a).n} arc? ${aPr(aW(id),"They'll")} be let down.`))return;arcFail(a,[]);S.arcs=arcList().filter(x=>x!==a);save();render();arcOpen(id)}
window.arcDrop=arcDrop;

/* ---- on the night: the payoff bonus before the rating is set, then progress after it airs ---- */
function arcBonus(a,s){const q=a.st.length?a.st.reduce((x,y)=>x+y,0)/a.st.length:3;let b=ARC_PAY0+clamp((q-3)*ARC_PAYQ,0,ARC_PAYMAX);if(s.ppv)b*=ARC_PAY_PPV;if(a.star||aD(a).lane==='star')b*=ARC_PAY_STORY;if(a.fit)b*=ARC_FIT;return Math.round(b*100)/100}
function arcPre(s){const out={seg:s,st:0,pay:[]};arcList().forEach(a=>{if(a.stage!=='pay'||a.done||AW()<(a.payFrom||0)||![a.a,a.b,a.c].some(id=>id&&s.ids.includes(id))||!aMine(a.a))return;const D=aD(a);let ok=false;try{ok=D.pay(s,a)}catch(e){}
  if(ok&&!out.pay.length){out.pay.push(a);out.st+=arcBonus(a,s)}});
 /* the crowd is invested in a story that's building: a little more each step, for a segment with the people in it */
 if(!out.pay.length){let bb=0;arcList().forEach(a=>{if(a.done||a.stage!=='build'||!a.have||!aMine(a.a)||!s.ids.includes(a.a)||a.b&&aD(a).bstep!==0&&!s.ids.includes(a.b))return;const v=ARC_BUILD*a.have*(1+aRiseF(aW(a.a)));if(v>bb){bb=v;out.bld=a}});out.st+=bb}
 s.arcPay=out.pay;return out}
window.arcMatchPre=function(m,mctx){try{const r=arcPre(aSegMatch(m,mctx&&mctx.pos));const h=arcStoryH(r.seg);if(h)ARC_H.set(m,h);return r}catch(e){console.warn('arcs',e);return null}};
/* a running arc is a story the casuals follow, like a feud: its heat grows with each step, and the payoff is a big one */
function arcStoryH(s){let h=0;if(s.arcPay&&s.arcPay.length)return ARC_STORYP;arcList().forEach(a=>{if(a.done||!a.have||!aMine(a.a)||!s.ids.includes(a.a))return;h=Math.max(h,ARC_STORYH[Math.min(a.have,ARC_STORYH.length)-1])});return h}
if(typeof fbSeg==='function'){hookStep('fbSeg','arcs.js',{after(ctx,r,m,st,me){try{const h=ARC_H.get(m);if(h&&r){if(ARC_ONCE)r.arcH=h;else r.h=Math.max(r.h||0,h);r.arc=h>=ARC_STORYP?2:1}}catch(e){}return r}})}
if(typeof fbPromo==='function'){hookStep('fbPromo','arcs.js',{after(ctx,r,p){try{const h=ARC_H.get(p);if(h&&r)r.arc=h>=ARC_STORYP?2:1}catch(e){}return r}})}
/* casuals follow your wrestlers' stories on top of the feuds: each arc segment on the card hooks a few more (a payoff counts double) */
if(typeof fbCalc==='function'){hookStep('fbCalc','arcs.js',{around(_fc,...args){let [b,segs,show,o]=args;const r=_fc.apply(this,args);try{const n=(segs||[]).reduce((x,sg)=>x+(sg&&sg.arc||0),0);if(n&&r&&r.pct&&r.pct.cas!=null){let add=Math.min(ARC_CASCAP,n*ARC_CAS)*(show&&show.ppv?1.5:1);
   if(ARC_ONCE&&typeof FB_STORYW!=='undefined'){const pull=hs=>{let v=0;hs.sort((x,y)=>y-x).slice(0,FB_STORYW.length).forEach((h,i)=>v+=Math.max(0,h-FB_STORY0)/FB_STORYH*FB_STORYW[i]);return Math.min(FB_STORYCAP,v)*(show&&show.ppv?1.5:1)};
    const ms=segs.filter(sg=>sg&&sg.k==='match');const viaHeat=pull(ms.map(sg=>Math.max(sg.h||0,sg.arcH||0)))-pull(ms.map(sg=>sg.h||0));add=Math.max(add,viaHeat)}r.pct.cas+=add;r.arcStory=add;if(add>=.75&&r.why)r.why.cas='Hooked on the stories — they want to see where they go'}}catch(e){}return r}})}
/* Book's crowd preview: the stars a running arc adds to a booked match or promo. Marks the crowd segment as airing would, and changes nothing else */
window.arcPeek=function(d,pos,sg){try{const r=arcPre(sg.k==='match'?aSegMatch(d,pos):aSegPromo(d)),h=arcStoryH(r.seg);if(h){if(sg.k==='match'){if(ARC_ONCE)sg.arcH=h;else sg.h=Math.max(sg.h||0,h)}sg.arc=h>=ARC_STORYP?2:1}return r.st}catch(e){console.warn('arcs',e);return 0}};
window.arcPromoPre=function(p){try{const r=arcPre(aSegPromo(p));const h=arcStoryH(r.seg);if(h)ARC_H.set(p,h);return r}catch(e){console.warn('arcs',e);return null}};
/* v481: does this segment, as booked, pay off one of your arcs? (highlight reels) — no side effects */
function arcPayoffFor(kind,d,main){try{return arcPre(kind==='promo'?aSegPromo(d):aSegMatch(d,main?'me':'mid')).pay[0]||null}catch(e){return null}}
/* returns true when a payoff landed */
window.arcPost=function(ap,stars,notes){if(!ap||!ap.seg)return false;const s=ap.seg;let landed=false;
 if(!S.arcSeenW||S.arcSeenW.w!==AW())S.arcSeenW={w:AW(),ids:[]};s.ids.forEach(id=>{if(!S.arcSeenW.ids.includes(id))S.arcSeenW.ids.push(id)});
 arcList().forEach(a=>{if(a.k==='groundswell'&&s.type==='squash'&&sLost(s,a.a))a.sqL=AW()});
 arcList().slice().forEach(a=>{if(a.done||!aMine(a.a))return;const D=aD(a);
  if((s.arcPay||[]).includes(a)){a.st.push(stars);landed=true;popFull(()=>arcFinish(a,s,stars,notes));return}
  if(a.stage!=='build'||!s.ids.includes(a.a)&&!(a.b&&s.ids.includes(a.b)))return;
  /* v478: an arc moves one stop a week; a second qualifying segment the same night says so instead of vanishing */
  if(a.lastStep===AW()){if(a.have<a.need){const t=aStepRun(D,s,a).t;
    if(t)notes.push(`📖 ${aW(a.a).name} · ${D.n}: already moved a stop this week. Arcs take one stop a week, so book this again next week.`)}return}
  const A=aW(a.a);if(a.m0==null)a.m0=Math.round(A.mic-(a.gm||0));
  let mn=aMinAt(D,a.have)-aEase(A);const h0=a.have;let t=false,hit=false,help=null;
  if(s.kind==='promo'){const pb=aPBFor(a,s);if(pb!=null&&pb<mn)mn=pb}
  /* v478: the stop's test runs on a copy. It's kept when the stop counts, or when the test failed (some stops reset on a
     loss/win); a segment that was the right booking but fell under the star bar leaves the arc exactly as it was */
  {const r=aStepRun(D,s,a);t=r.t;help=r.help||null;hit=t&&(!ARC_BARS||stars>=mn);if(hit||!t)Object.assign(a,r.c)}
  if(t&&!hit){const nt=`📖 ${aW(a.a).name} · ${D.n}: the right segment, but ${stars.toFixed(2).replace(/\.?0+$/,'')}★ didn't reach the ${mn}★ this stop needs, so it doesn't count yet.`;notes.push(nt)}
  if((hit||!t)&&a.have<h0)notes.push(`📖 ${aW(a.a).name} · ${D.n}: the run was broken, so it starts over.`);
  if(hit){a.have++;a.st.push(stars);a.lastStep=AW();{const o=sOpps(s,a.a).find(id=>id!==a.b);if(o)(a.so=a.so||[]).push(o)}/* v490: who each stop was against, for the payoff reel */if(D.heatStep&&a.b)try{bumpHeat(a.a,a.b,D.heatStep,[],`${D.n}: the story builds`)}catch(e){}const lab=D.tell&&D.tell[Math.min(a.have-1,D.tell.length-1)];
   /* v631: the stop grows the skill it used */
   let gt='';if(A.own==='p'&&!a.star&&D.lane!=='star'){const pr=s.kind==='promo';const v0=pr?A.mic:A.ring;const g=trainGain(v0,pr?1:0)*ARC_STEPG;if(pr)addM(A,g);else addR(A,g);const d=Math.round(((pr?A.mic:A.ring)-v0)*10)/10;if(d>0){a[pr?'gm':'gr']=(a[pr?'gm':'gr']||0)+d;gt=` ${pr?'Mic':'In-ring'} +${d}.`}}
   const nt=`📖 ${A.name} · ${D.n}: ${lab?lab+' — ':''}step ${a.have} of ${a.need}${help&&aW(help)?`, with ${aW(help).name} beside ${aPr(A,'them')}`:''}.${gt}${a.have>=a.need&&(!D.ok||D.ok(a))?(aPayOpen(a,AW()),' '+aPayWhen(a)):''}`;notes.push(nt);
   arcEvPut(nt,{aid:a.id,a:a.a,n:D.n,i:D.i,lab:lab||'',have:a.have,need:a.need,what:arcEvWhat(arcWords(a,aBuildAt(D,a.have-1))),head:arcHead(a)||'',next:a.have>=a.need?'pay':'',nx:a.stage==='pay'?aPayWhen(a):''});
   if(a.have>=a.need&&(!D.ok||D.ok(a)))aPayOpen(a,AW())}});
 S.arcs=arcList().filter(a=>!a.done);return landed};
/* fans for one named crowd (an arc that promises Technical fans, casual fans…), not split across the wrestler's own groups */
function aFansTo(g,n){try{if(typeof fbSync!=='function'||!fbSync('p')||!S.fb||!S.fb.p||S.fb.p[g]==null){S.fans.p+=n;return}
 const go=()=>{const f=S.fb.p;f[g]=Math.max(0,(f[g]||0)+Math.round(n));S.fans.p=fbSum('p')};if(typeof fbStory==='function')fbStory(go);else go()}catch(e){S.fans.p+=n}}
/* the trait an arc promises: it fills an open slot, or goes on top of full ones */
function aGiveTr(w,t){if(typeof trAdd==='function')trAdd(w,t);return Array.isArray(w.tr)&&w.tr.includes(t)?t:null}
/* the skill a payoff promises: ARC_GSTAT weeks of training for someone still learning, and never less than ARC_STATG points,
   so an established star feels it too; it closes at most ARC_STATTOP of the gap to 99. Story, not training: no
   learning-speed roll and no per-gain cap */
const ARC_STATG=5,ARC_STATTOP=.6;
function aStatUp(v,tg,rq,mult){v=+v||0;if(v>=99)return 0;const g=Math.max(ARC_STATG,tg*ARC_GSTAT)*rq*mult;return Math.max(0,Math.min(g,(99-v)*ARC_STATTOP))}
function arcFinish(a,s,stars,notes){const D=aD(a);const A=aW(a.a);if(a.k==='haircut'&&A)A.wig=1;const c0=A?{r:Math.round(A.ring-(a.gr||0)),m:Math.round(A.mic-(a.gm||0)),p:Math.round(A.pop),rb:!!A.rbDue}:null;/* v631: the climb includes what the stops grew */let celBrk=0,celBrkA=0,celFans=0;const q=a.st.reduce((x,y)=>x+y,0)/a.st.length;a.q=q>=ARC_GREAT-aEase(A)?'great':'good';const RQ=aRQ(q,A);a.rq=Math.round(RQ*100)/100;a.done=1;
 /* a Storyteller goal counts the payoff (traits.js) */if(typeof trStory==='function')trStory([a.a]);
 try{if(D.also)D.also(a,s,notes)}catch(e){console.warn('arc payoff',e)}
 try{const SL=arcStoryOf(a);if(SL&&SL.choice){if(!a.choice){const wa=s.win.includes(a.a);const o=SL.choice.find(o=>o.win&&(o.win==='a')===wa)||SL.choice[Math.floor(seeded((S.seed||'')+'|ch|'+a.id)()*SL.choice.length)];a.choice=o.k}const o=SL.choice.find(o=>o.k===a.choice);if(o&&o.fx)o.fx(a,s,notes)}if(SL&&SL.after)SL.after(a,s,notes)}catch(e){console.warn('arc storyline',e)}
 const RW=ARC_BUILDS_B[a.k]&&a.b&&aW(a.b)?aW(a.b):A;const rf=RW&&RW.own==='p'&&!(RW===A&&(a.star||D.lane==='star'))?aRiseF(RW):0;const rp0=RW?(RW.pop||0):0;
 let r={};try{r=D.win?(D.win(a,A,a.q)||{}):{}}catch(e){console.warn('arc reward',e)}
 const story=a.star||D.lane==='star';const parts=[];const FX=a.fit?ARC_FIT:1;if(a.fit){S.arcFitK=S.arcFitK||{};const was=S.arcFitK[a.a];S.arcFitK[a.a]=1;notes.push(`✨ ${was?'':'Found it: '}${A.name} was made for this. ${aName(a.k,a.v)} hits harder with ${aPr(A,'them')}.`)}
 if(r.ring&&A.own){const v0=A.ring;A.ring=v0+aStatUp(v0,trainGain(v0),ARC_BARS?(a.q==='great'?ARC_G2:ARC_G1)/ARC_GSTAT:RQ,r.ring*FX);if(A.ring>v0){A.gx=(A.gx||0)+1;parts.push(`In-ring +${Math.round((A.ring-v0)*10)/10}`)}}
 if(r.mic&&A.own){const v0=A.mic;A.mic=v0+aStatUp(v0,trainGain(v0,1),ARC_BARS?(a.q==='great'?ARC_G2:ARC_G1)/ARC_GSTAT:RQ,r.mic*FX);if(A.mic>v0){A.gx=(A.gx||0)+1;parts.push(`Mic +${Math.round((A.mic-v0)*10)/10}`)}}
 const pop=Math.round(((r.pop||0)+(story?(ARC_BARS?(a.q==='great'?2:1):1.5*RQ):0))*FX*10)/10;if(pop&&A.own){popx(A,pop);parts.push(`popularity +${pop}`)}
 if(r.bpop&&a.b&&aW(a.b)){popx(aW(a.b),r.bpop);parts.push(`${aW(a.b).name} popularity +${r.bpop}`)}
 /* v437: building someone up — the lower on the card, the bigger the lift; a superstar in the payoff rubs off; an upper-midcarder breaks through */
 if(RW&&RW.own==='p'&&rp0<ARC_STAR&&!(RW===A&&(a.star||D.lane==='star'||r.lost))){const who=RW===A?'':RW.name+' ';let x=0;const lab=[];
  if(rf>0){const v=ARC_RISEPOP*rf*(ARC_BARS?(a.q==='great'?1.25:1):RQ)*FX;if(v>=.1){x+=v;lab.push('on the rise')}}
  const st=s.ids.find(id=>id!==RW.id&&aW(id)&&(aW(id).pop||0)>=ARC_STAR);if(st){x+=ARC_RUB;lab.push(`the rub from ${aW(st).name}`);if(aW(st).own==='p')mor(aW(st),3)}
  /* breakthrough: its own jackpot on top of the capped lift */
  const brk=rp0>=70&&(!ARC_BARS||a.q==='great')&&sBig(s);const bv=ARC_BARS?ARC_BREAK:Math.round(ARC_BREAK*RQ*2)/2;if(brk){lab.push('a breakthrough night');celBrk=1;if(RW===A)celBrkA=bv}
  x=Math.round((Math.min(x,ARC_RISEPOP+ARC_RUB)+(brk?bv:0))*10)/10;if(brk)S.arcBrkN=(S.arcBrkN||0)+1;if(x>0){popx(RW,x);parts.push(`${who}popularity +${x} (${lab.join(', ')})`)}}
 if(r.chem&&a.b){const k=key(a.a,a.b);S.chem[k]=clamp((S.chem[k]||0)+r.chem,-5,6)}
 if(r.trait&&TRAITS[r.trait])parts.push(`${TRAITS[r.trait].i} ${TRAITS[r.trait].n}`);if(r.trq&&TRAITS[r.trq])parts.push(`${TRAITS[r.trq].i} ${TRAITS[r.trq].n} is first in line for ${aPr(A,'their')} next trait slot`);
 if(r.fg2&&typeof FG_N!=='undefined')parts.push(`a second style: ${(typeof FG_S!=='undefined'?FG_S:FG_N)[r.fg2]}`);if(r.fgh&&typeof FG_N!=='undefined')parts.push(`halfway to winning over ${FG_N[r.fgh]}`);
 if(r.grp&&A.own){const extra=Math.round(ARC_FANS*(r.groupBonus||.6));aFansTo(r.grp,extra);celFans+=extra;
  parts.push('+'+extra.toLocaleString('en-US')+' '+(typeof FG_S!=='undefined'&&FG_S[r.grp]||r.grp)+' fans')}
 if(A.own&&!r.lost)mor(A,ARC_BARS?(a.q==='great'?10:6):Math.round(8*RQ));
 {const bq=!ARC_BARS?RQ:ARC_FBQ&&a.q!=='great'?ARC_FBQ0+(1-ARC_FBQ0)*clamp((q-ARC_FBQLO)/(ARC_GREAT-aEase(A)-ARC_FBQLO),0,1):1;const f=Math.round(ARC_FANS*(r.fans||1)*bq*(ARC_BARS&&a.q==='great'?1.3:1)*(1+ARC_RISEF*rf)*(typeof fanGrowF==='function'?Math.sqrt(fanGrowF(S.fans.p)):1)/100)*100;if(f>0){const ws=[A,a.b&&aW(a.b)].filter(w=>w&&w.own==='p');try{if(r.cas)aFansTo('cas',f);else if(typeof fbHit==='function'&&ws.length)fbHit('p',ws,f);else S.fans.p+=f}catch(e){S.fans.p+=f}celFans+=f;parts.push(`+${fmtFans(f)} fans`)}}
 A.arcEnd=AW();A.arcLast=(A.arcLast||[]).concat([a.k]).slice(-4);S.arcLog=(S.arcLog||[]).concat([{s:S.season,w:AW(),k:a.k,v:a.v||0,a:a.a,b:a.b||null,q:a.q,fit:a.fit||0,sl:a.sl||null,...(a.father?{father:a.father}:{}),bb:RW&&RW!==A?RW.id:null}]).slice(-40);S.arcDone=(S.arcDone||0)+1;if(a.q==='great')S.arcGreatN=(S.arcGreatN||0)+1;if(a.q==='great'&&s.ppv&&S.season>=2){S.arcM=S.arcM||{};S.arcM.ppvg=S.arcM.ppvg||AW()}
 {const nt=`📖✅ ${arcLine(a,'pay')} ${arcLine(a,a.q)} ${D.n} ${a.q==='great'?'— a great payoff':'paid off'}${parts.length?': '+parts.join(', '):''}.`;notes.push(nt);
  /* v623: what the arc-complete screen shows (arccel.js): the stats before and after, the breakthrough, the fans and the rest */
  let cel=null;let pr=null;try{pr=typeof propsPay==='function'?propsPay(a):null}catch(e){console.warn('arc props',e)}try{if(c0&&aMine(a.a)){const chips=parts.filter(t=>!/^(In-ring|Mic|popularity) \+|^\+.* fans$/.test(t));if(A.rbDue&&!c0.rb)chips.push('🎭 A new character to name on '+aPr(A,'their')+' profile');
   cel={a:a.a,k:a.k,n:D.n,i:D.i||'📖',q:a.q,...(pr?{pr}:{}),r0:c0.r,m0:c0.m,p0:c0.p,r1:Math.round(A.ring),m1:Math.round(A.mic),p1:Math.round(A.pop),brk:celBrk,bp:celBrkA,fb:Math.round(a.bf||0),fp:celFans,chips}}}catch(e){console.warn('arc cel',e)}
  arcEvPut(nt,{a:a.a,n:D.n,i:D.i,lab:a.q==='great'?'A great payoff':'Paid off',have:a.need,need:a.need,pay:1,what:arcLine(a,'pay'),head:arcHead(a)||'',gain:parts.join(', '),...(cel?{cel}:{})})}
 newsP(`📖 ${A.name}'s ${D.n} paid off${a.q==='great'?' in a big way':''}.`)}
function arcFail(a,notes){S.arcFailN=(S.arcFailN||0)+1;{const A0=aW(a.a);if(A0){A0.arcEnd=AW();A0.arcLast=(A0.arcLast||[]).concat([a.k]).slice(-4)}}S.arcFailK=S.arcFailK||{};const fk=a.k+':'+a.stage+':'+a.have;S.arcFailK[fk]=(S.arcFailK[fk]||0)+1;const A=aW(a.a);if(A&&A.own==='p'){mor(A,-(a.star?ARC_FAIL+2:ARC_FAIL));if(a.b&&aW(a.b)&&aW(a.b).own==='p')mor(aW(a.b),-4)}a.done=1;const t=`📖❌ ${arcLine(a,'fail')} (${aD(a).n})`;newsP(t);if(notes&&!ON())notes.push(t);S.arcNews=(S.arcNews||[]).concat([{w:AW(),t}]).slice(-8)}
/* the deadline, and arcs whose people are gone: checked when a show is about to air */
function arcTick(){if(!S||!Array.isArray(S.arcs))return;S.arcs=S.arcs.filter(a=>{if(a.done)return false;const A=aW(a.a);const why=arcGoneWhy(a);
  if(why){a.done=1;arcMandLost(a);arcRefundPay(a,why);return false}
  a.end=aPPVEnd(aD(a),a.end);
  if(AW()>a.end){arcFail(a,[]);return false}return true})}
window.arcTick=arcTick;

/* ===================== v507: HOLDING AN ARC =====================
   When someone in a running arc is unavailable (injured, suspended, retraining, away; a time-off angle the story itself
   wrote doesn't count) you can hold the story or drop it. A held arc keeps its stops and build ratings, gives up its slot
   and its feud stops cooling. Once everyone's back it has first claim on an open slot, with the weeks it had left when the
   absence began (at least one a stop plus the payoff, stretched to a PPV if the payoff needs one). With a slot open it
   waits ARC_HOLD_WAIT weeks, then ends. Dropping it then, or losing someone for good, pays back the unfinished share. */
const ARC_HOLD_WAIT=4;
/* an arc's own angle (the Comeback injury, the stretcher job) is two weeks off TV that its deadline already allows for */
const aPlanned=w=>w.angle!=null&&AW()<w.angle+2;
function aAway(w){return !!(w&&w.inj>0&&!aPlanned(w))}
/* everyone the arc needs: the lead, the cast, a roster foe the road still names, and a champion's tag or trios partners */
function aNeeds(a){const D=aD(a);const ids=[a.a,a.b,a.c];
 if(a.foe&&aMine(a.foe)&&/\{X\}/.test([D.payoff].concat(D.builds?D.builds.slice(a.have):[D.build]).join(' ')))ids.push(a.foe);
 const t=a.t2&&S.titles[a.t2];if(a.k==='fightchamp'&&t&&t.holders.includes(a.a))ids.push(...t.holders);
 return [...new Set(ids.filter(Boolean))]}
function arcOutList(a){return aNeeds(a).map(aW).filter(aAway)}
/* gone for good: the lead or a cast member is off the roster, or the belt the story is about isn't theirs any more while it waits */
function arcGoneWhy(a){const A=aW(a.a);if(!A||A.own!=='p'||A.retd)return 'its lead is gone';if(a.gone||[a.b,a.c].some(id=>id&&(!aW(id)||aW(id).own!=='p')))return 'someone in it is gone';return ''}
const aBeltLost=a=>!!(a.t2&&!(S.titles[a.t2]&&S.titles[a.t2].holders.includes(a.a)));
/* the unfinished share of the price: each stop and the payoff count the same */
function arcRefund(a){return Math.max(0,Math.round((a.cost||0)*(a.need-Math.min(a.have,a.need)+1)/(a.need+1)))}
function aTitleOf(a){const A=aW(a.a);return `${A?A.name+"'s ":''}${aD(a).n}`}
window.aTitleOf=aTitleOf;/* v640: Why that rating? names the arc that paid off */
function arcPutNews(t,notes){newsP(t);if(notes&&!ON())notes.push(t);S.arcNews=(S.arcNews||[]).concat([{w:AW(),t}]).slice(-8)}
function arcRefundPay(a,why,notes){const r=arcRefund(a);S.money.p+=r;arcPutNews(`📖 ${aTitleOf(a)} arc ends: ${why}. ${money(r)} comes back to you.`,notes)}
/* the weeks left when the absence began are what a resumed arc gets back */
function arcMarkBlocked(a){if(arcOutList(a).length){if(!a.blk)a.blk={w:AW(),left:a.end-AW()+1};return true}delete a.blk;return false}
function arcBlocked(a){return !!(a&&!a.done&&aMine(a.a)&&AW()<=a.end&&arcOutList(a).length&&!arcGoneWhy(a))}
function arcReadyList(){return arcHeld().filter(a=>!arcGoneWhy(a)&&!arcOutList(a).length&&!aBeltLost(a))}
const aRunN=()=>arcList().filter(a=>aMine(a.a)&&!a.done).length;
function arcHold(a){if(!arcBlocked(a)||aBeltLost(a))return false;arcMarkBlocked(a);arcMandLost(a);
 a.held={at:AW(),left:Math.max(a.blk.left,a.need-Math.min(a.have,a.need)+1),wait:0};delete a.blk;S.arcs=arcList().filter(x=>x!==a);arcHeld().push(a);
 arcPutNews(`⏸️ ${aTitleOf(a)} arc is on hold.`);return true}
function arcResume(a){if(!arcReadyList().includes(a)||aRunN()>=ARC_SLOTS)return false;
 a.end=aPPVEnd(aD(a),AW()+a.held.left-1);a.payFrom=Math.min(a.payFrom||0,AW());delete a.held;delete a.blk;S.arcHeld=arcHeld().filter(x=>x!==a);arcList().push(a);
 arcPutNews(`▶️ ${aTitleOf(a)} arc picks up where it left off, with ${a.end-AW()+1} week${a.end===AW()?'':'s'} to go.`);return true}
/* ends an arc that's held or can't go on: no one is let down, and the unfinished share comes back */
function arcCancel(a){a.done=1;S.arcs=arcList().filter(x=>x!==a);S.arcHeld=arcHeld().filter(x=>x!==a);const A=aW(a.a);if(A){A.arcEnd=AW();A.arcLast=(A.arcLast||[]).concat([a.k]).slice(-4)}arcRefundPay(a,'you dropped it')}
/* each new week: note new absences, end held arcs that can't come back, and count down the ones waiting on you */
function arcHoldWeek(notes){arcList().forEach(a=>{if(!a.done&&aMine(a.a)&&arcMarkBlocked(a))arcMandLost(a)});
 arcHeld().slice().forEach(a=>{let why=arcGoneWhy(a);if(!why&&aBeltLost(a)&&!arcOutList(a).length)why='the title the story was about is gone';
  if(!why&&arcReadyList().includes(a)){if(a.held.ready==null)a.held.ready=AW();else if(a.held.openW!=null&&a.held.openW===AW()-1)a.held.wait++;
   if(aRunN()<ARC_SLOTS)a.held.openW=AW();if(a.held.wait>=ARC_HOLD_WAIT)why='it waited too long to pick back up'}
  if(why){a.done=1;S.arcHeld=arcHeld().filter(x=>x!==a);arcRefundPay(a,why,notes)}})}
const aOutTxt=w=>`${w.name} is ${w.rein?'retraining':w.susp?(w.away?'away':'suspended'):'injured'}: out ${w.inj} more week${w.inj===1?'':'s'}`;
const aWaitLeft=a=>ARC_HOLD_WAIT-(a.held.wait||0);
function aHeldTxt(a){const out=arcOutList(a);if(out.length)return out.map(aOutTxt).join(' · ');
 return aRunN()<ARC_SLOTS?`Everyone's back. Resume within ${aWaitLeft(a)} week${aWaitLeft(a)===1?'':'s'}.`:'Everyone\'s back. It takes the next open slot.'}
const aHoldNote=a=>`Keeps your finished stops. Frees the slot, and its feud won't cool. When everyone's back it gets the next open slot, with ${Math.max((a.blk?a.blk.left:a.end-AW()+1),a.need-Math.min(a.have,a.need)+1)} weeks to finish${aNeedsPPV(aD(a))?' (more if needed to reach a PPV)':''}.`;
function aChoice(key,fn,t,d){return `<button class="choice" onclick="${fn}"><span class="key"><span>${key}</span></span><div>${t}</div><div class="muted tiny">${esc(d)}</div></button>`}
const aDropNote=a=>`${money(arcRefund(a))} back for the unfinished part. No one is let down. This arc can't run again this year.`;
/* the choice, as the office visit shows it and as the arc's own screen does */
function arcHoldChoices(a,office){const hold=!aBeltLost(a);const k=['A','B','C'];let i=0;
 return (hold?aChoice(k[i++],`arcHoldPick('${a.a}','hold')`,'⏸️ "Hold the story"',aHoldNote(a)):'')
  +aChoice(k[i++],`arcHoldPick('${a.a}','drop')`,`✖️ "Drop it" · +${esc(money(arcRefund(a)))}`,aDropNote(a))
  +(office&&hold?aChoice(k[i++],`arcHoldPick('${a.a}','keep')`,'▶️ "Keep it running"',`The deadline stays: ${Math.max(0,a.end-AW()+1)} week${a.end-AW()===0?'':'s'} left. You can still hold it from the arc while they're out.`):'')}
function arcBackChoices(a){const open=aRunN()<ARC_SLOTS;
 return (open?aChoice('A',`arcHoldPick('${a.a}','resume')`,'▶️ "Pick the story back up"',`${a.held.left} week${a.held.left===1?'':'s'} to finish${aNeedsPPV(aD(a))?', more if needed to reach a PPV':''}.`):'')
  +aChoice(open?'B':'A',`arcHoldPick('${a.a}','drop')`,`✖️ "Drop it" · +${esc(money(arcRefund(a)))}`,aDropNote(a))}
function aCards(a){return `<div class="duo ibx-pics">${[a.a,a.b].filter(id=>id&&aW(id)).map(id=>face(aW(id))).join('')}</div>`}
function arcHeldScreen(a,back){const D=aD(a);const ready=arcReadyList().includes(a);
 return `${aKick(D,a.k,a.v,`${esc(aW(a.a).name)} · ⏸️ On hold`)}<div class="ahd">${esc(arcHead(a)||D.d)}</div>${arcTrack(a.need,a.have,a.stage)}
 <div class="aleft">${esc(aHeldTxt(a))}</div>${ready?arcBackChoices(a):aChoice('A',`arcHoldPick('${a.a}','drop')`,`✖️ "Drop it" · +${esc(money(arcRefund(a)))}`,aDropNote(a))}${back}`}
window.arcHoldPick=function(id,k){if(typeof mpLocked==='function'&&mpLocked())return;const a=arcHeldOf(id)||arcOf(id);if(!a)return closeModal();
 if(k==='hold'){if(!arcHold(a))return}
 else if(k==='resume'){if(!arcResume(a))return toast('No open arc slot yet.')}
 else if(k==='drop'){if(!arcHeldOf(id)&&!arcBlocked(a))return;arcCancel(a)}
 else if(k==='keep'){arcMarkBlocked(a);if(a.blk)a.blk.keep=1}
 else if(k==='wait'){if(a.held)a.held.later=AW()}
 save();try{render()}catch(e){}
 const msg={hold:'The story waits for them.',resume:'The story is back on.',drop:'The story is over, and the unfinished part of the price is back in the bank.',keep:'The deadline stands.',wait:'It stays on hold for now.'}[k];
 openModal(`<div class="h mhd">${esc(aD(a).n)}</div>${aCards(a)}<div class="outcome ok">${esc(msg)}</div><button class="btn" onclick="closeModal()">Done</button>`)};
/* ---- v1133: the first arc. From week 2 of a new game (up to the year's first PPV), a GM who hasn't run an arc yet gets one pitched at the
   office by the wrestler it would do the most for: someone from the lower or middle of the card, in an arc whose stops are easy to follow
   and whose payoff is popularity (FIRST_ARC: about how much). Three stops, so it pays off after that PPV: most arcs run past one, and the
   first shouldn't teach otherwise (the user's call); the two-stop ones only come when no longer one fits anybody. S.arc1 = {id, k}, then done: the answer; each GM's own (PRIV_OWN) ---- */
const FIRST_ARC={hometown:4,townhero:4,redemption:2.5,under:4.75,trial:2.25},FIRST_ARC_POP=70;
const arcEver=()=>arcList().length+arcHeld().length>0||ownList('p').some(w=>w.arcN>0);
window.arcEver=arcEver;
function arcFirstPick(){const cash=(S.money&&S.money.p)||0;let best=null;const r=seeded((S.seed||'')+'|arc1');const scan=(max,stops)=>ownList('p').forEach(w=>{if(w.inj||w.retd||w.pop>=max||arcCanStart(w.id))return;
  for(const k in FIRST_ARC){const x=arcCard(w,k);if(!x||aNeedOf(k,w.id,x)<stops||aCost(k,w.id,x)>cash)continue;
   /* what the payoff brings, and how far their talent is ahead of their name (good segments make a good payoff) */
   const v=(FIRST_ARC[k]+ARC_RISEPOP*aRiseF(w))+(Math.max(w.ring,w.mic)-w.pop)/10+r()*.5;if(!best||v>best.v)best={id:w.id,k,v}}});
 /* the lower card: under FIRST_ARC_POP, or the bottom third of a roster full of names */
 const pops=ownList('p').map(w=>w.pop).sort((a,b)=>a-b),low=Math.max(FIRST_ARC_POP,(pops[Math.floor(pops.length/3)]||0)+.01);
 for(const n of [3,2])for(const p of [low,ARC_STAR])if(!best)scan(p,n);return best&&{id:best.id,k:best.k}}
function arcFirst(){if((S.season||1)>1||S.week<2||S.week>calFirst()||S.arc1&&S.arc1.done||arcEver())return null;
 let f=S.arc1;const w=f&&aW(f.id);if(!w||w.inj||arcCanStart(f.id)||!arcCard(w,f.k)){f=arcFirstPick();if(!f){delete S.arc1;return null}S.arc1=f}
 /* the arc is one of the three they have on offer */
 if(!arcOffer(f.id).some(x=>x.k===f.k)){const h=S.arcHand[f.id];h.k=[f.k].concat(h.k.slice(0,2))}
 return f}
const FIRST_SAY=[`I've been waiting for you to tell me what I'm doing. Give me somebody to work with and let us take it to the pay-per-view.`,`Give me something I can sink my teeth into. I'm done standing around in my gear.`,`Put a camera in front of me. I've got something to say, and I'll back it up when the bell rings.`];
function arcFirstOpen(){const f=arcFirst();if(!f)return closeModal();const A=aW(f.id),x=aPrev(f.id,f.k,Object.assign({},arcOffer(f.id).find(y=>y.k===f.k))),sid=arcStoryPick(f.k,f.id,null,x.b),D=aDK(f.k,null,sid),SL=(ARC_STORY[f.k]||[]).find(y=>y.id===sid),n=aStopN(D,f.id,x),c=aCost(f.k,f.id,x),poor=S.money.p<c;
 openModal(`<div class="h mhd mt">📖 ${esc(A.name)} has a story to pitch</div>${window.picRow?picRow(f.id):''}<div class="scene brief ibx">${voiceH(f.id,FIRST_SAY[[...f.id].reduce((h,c)=>h+c.charCodeAt(0),0)%FIRST_SAY.length])}<div class="brow">An <b>arc</b> is a storyline for one wrestler. Book all of the stops on their storyline before the deadline for major boosts to the wrestler involved.</div></div>
 <div class="card" style="margin:8px 0">${aKick(D,f.k,null,`Deadline: week ${aSWk(aPPVEnd(D,AW()+Math.max(n+ARC_SLACK,ARC_WEEKS+1)))}`)}<div class="ahd sm">${esc(SL?arcHead(Object.assign({a:f.id,k:f.k},x),SL):D.d)}</div>${arcRoad(D,x,n,0,'',aPayTxt(D,x,SL),f.id)}<div class="asec">The reward</div>${arcReward(D,A,x)}</div>
 <button class="choice" ${poor?'disabled':''} onclick="arcFirstPickAns(1)"><span class="key"><span>A</span></span><div>📖 "Let's tell it" · ${money(c)}</div><div class="muted tiny">${poor?`You have ${money(S.money.p)}.`:'The first stop can go on tonight\'s show.'}</div></button>
 <button class="choice" onclick="arcFirstPickAns(0)"><span class="key"><span>B</span></span><div>⏳ "Not right now"</div><div class="muted tiny">The Arcs tab has stories for the rest of your roster too.</div></button>`)}
window.arcFirstPickAns=function(y){if(typeof mpLocked==='function'&&mpLocked())return;const f=arcFirst();if(!f)return closeModal();
 /* the one they pitch is the one they were made for: the payoff has to show how good an arc can be (the user's call) */
 if(y){const F=S.arcFit=S.arcFit||{},was=F[f.id];F[f.id]=f.k;arcStart(f.id,f.k);if(!arcOf(f.id))F[f.id]=was;if(arcOf(f.id)){S.arc1.done='yes';save()}return}
 S.arc1.done='no';save();try{render()}catch(e){}closeModal()};
/* the office line: a new absence to decide on, or a held arc ready to come back to an open slot */
window.arcDeskList=function(){if(!S||S.phase!=='season')return [];const out=arcList().filter(a=>arcBlocked(a)&&!(a.blk&&a.blk.keep)).map(a=>({k:'ahold',id:a.a}));
 {const f=arcFirst();if(f)out.push({k:'afirst',id:f.id})}
 if(aRunN()<ARC_SLOTS)arcReadyList().filter(a=>a.held.later!==AW()).forEach(a=>out.push({k:'aback',id:a.a}));return out};
window.arcDeskOpen=function(k,id){if(k==='afirst')return arcFirstOpen();
 if(k==='ahold'){const a=arcOf(id);if(!a||!arcBlocked(a))return closeModal();arcMarkBlocked(a);
  return openModal(`<div class="h mhd mt">⏸️ A story on the shelf</div>${aCards(a)}<div class="scene brief ibx"><div class="brow"><b>${esc(aTitleOf(a))}</b><br><span class="muted tiny">${esc(arcOutList(a).map(aOutTxt).join(' · '))}. ${a.have} of ${a.need} stops done.${aBeltLost(a)?' The title this story is about is gone.':''}</span></div></div>${arcHoldChoices(a,1)}`)}
 const a=arcHeldOf(id);if(!a)return closeModal();
 openModal(`<div class="h mhd mt">▶️ Ready to pick back up</div>${aCards(a)}<div class="scene brief ibx"><div class="brow"><b>${esc(aTitleOf(a))}</b><br><span class="muted tiny">Everyone's back. ${a.have} of ${a.need} stops done. Resume within ${aWaitLeft(a)} week${aWaitLeft(a)===1?'':'s'}.</span></div></div>${arcBackChoices(a)}${aChoice('C',`arcHoldPick('${a.a}','wait')`,'⏳ "Not yet"','The open slot stays reserved for it.')}`)};
window.arcHeldRows=function(){return arcHeld().filter(a=>aMine(a.a)).map(a=>`<div class="astrip"><div class="arun" onclick="arcOpen('${a.a}')">${aKick(aD(a),a.k,a.v,`${esc(aW(a.a).name)} · ⏸️ On hold`)}${arcTrack(a.need,a.have,a.stage)}<div class="anx"><span>${esc(aHeldTxt(a))}</span></div></div></div>`).join('')};
window.arcHolding={hold:arcHold,blocked:arcBlocked,ready:arcReadyList,week:arcHoldWeek,refund:arcRefund};
/* for the sweep bot: hold what's blocked, resume what's ready */
window.arcAutoHold=function(){let h=0,r=0;arcList().slice().forEach(a=>{if(arcBlocked(a)&&arcHold(a))h++});arcReadyList().forEach(a=>{if(arcResume(a))r++});return {h,r}};
/* a held story's feud doesn't cool or go stale while it waits (the rival's held stories too, rivalstory.js) */
/* v635: a deadline that has passed ends the arc as the new week starts, so a story that's out of time never shows as bookable */
hookStep('endWeek','arcs: deadlines pass',{after(ctx,r,notes){try{if(typeof bothSides==='function')bothSides(arcTick);else arcTick()}catch(e){console.warn('arcs deadline',e)}}});
hookStep('endWeek','arcs: held stories keep their heat',{before(ctx){const keep=ctx.keep={};
  try{const add=l=>(l||[]).forEach(a=>[a.b,a.foe].forEach(o=>{if(!a.a||!o)return;const k=key(a.a,o);if(S.heat[k]>0&&!keep[k]){const f=S.fs&&S.fs[k];keep[k]={h:S.heat[k],f:!!f};if(f&&f.start!=null)f.start++}}));
   bothSides(()=>add(S.arcHeld));add(S.rvHeld)}catch(e){console.warn('arc hold heat',e)}},
 after(ctx,r,notes){const keep=ctx.keep;
  try{for(const k in keep)if(S.heat[k]==null||S.heat[k]<keep[k].h){S.heat[k]=keep[k].h}
   bothSides(()=>arcHoldWeek(Array.isArray(notes)?notes:null));if(typeof rvHoldWeek==='function')rvHoldWeek()}catch(e){console.warn('arc hold',e)}}});
/* the arc rules the offline rival's arcs share (rivalstory.js) */
window.ARC_RULES={aPopF,aRiseF,aEase,aRQ,ARC_WEEKS,get ARC_BARS(){return ARC_BARS},ARC_SLACK,ARC_PAY0,ARC_PAYQ,ARC_PAYMAX,ARC_PAY_PPV,ARC_BUILD,ARC_STORYP,ARC_STORYH,ARC_GREAT,ARC_FBQ0,ARC_FBQLO,ARC_FANS,ARC_RISEF,ARC_RISEPOP,ARC_FAIL};
/* every arc stop and payoff rides on its segment in the week's results (seg.ae: the arc box under the banner, matchcard.js mcNote;
   seg.cel: a payoff's Arc complete data, v753), so in an online league every GM's screen shows it, whoever's arc it is (arccel.js). Built where the payoff lands, under whichever GM's view airs it */
const ARC_CELQ=[];
hookStep('airPair','arcs: stops and payoffs ride on their segment',{before(){ARC_CELQ.length=0},after(ctx,r){try{if(!ARC_CELQ.length||!r||!r.blocks)return;
 ARC_CELQ.forEach(q=>{for(const b of r.blocks)for(const sg of b.segs||[])if((sg.notes||[]).includes(q.t)){(sg.ae=sg.ae||[]).push(Object.assign({t:q.t},q.ev));if(q.cel)sg.cel=q.cel;return}})}catch(e){console.warn('arc cel',e)}finally{ARC_CELQ.length=0}}});
hookStep('airPair','arcs: tick, groundswell, unlocks',{before(ctx){const th=ctx.th={};try{if(typeof bothSides==='function')bothSides(arcTick);else arcTick();S.injSeen=S.injSeen||{};ownList('p').forEach(w=>{if(w.inj)S.injSeen[w.id]=AW()});th.__ppv=!!(curShow()&&curShow().ppv);th.__w=AW();}catch(e){console.warn('arcs',e)}},
 after(ctx,r){const th=ctx.th;try{if(th.__ppv)S.arcPPV=(S.arcPPV||0)+1;/* v582: every GM's groundswell steps in a league, not only the GM whose phone airs the week */if(typeof bothSides==='function')bothSides(()=>arcGroundswell(th.__w,r&&r.notes));else arcGroundswell(th.__w,r&&r.notes);arcUnlockTick(r&&r.notes)}catch(e){console.warn('arcs',e)}
  /* v623: the fans each build step's segment drew add up on its arc, for the arc-complete screen */
  try{(r&&r.blocks||[]).forEach(bl=>(bl.segs||[]).forEach(sg=>(sg.notes||[]).forEach(t=>{const e=window.arcEvOf(t);if(!e||e.pay||!e.aid||e.bfd)return;const a=arcList().find(x=>x.id===e.aid);if(!a)return;e.bfd=1;a.bf=(a.bf||0)+Math.max(0,sg.fdr!=null?sg.fdr:sg.fd||0)})))}catch(e){console.warn('arc build fans',e)}}});

/* Groundswell: a week they're kept off the show (or squashed) is a step; the crowd's anger costs a few fans each time */
const ARC_GS_COST=4000;
function arcGroundswell(wk,notes){arcList().forEach(a=>{if(a.k!=='groundswell'||a.done||a.stage!=='build'||!aMine(a.a))return;const A=aW(a.a);if(A.inj)return;
  const seen=S.arcSeenW&&S.arcSeenW.w===wk?S.arcSeenW.ids:[];if(seen.includes(a.a)&&a.sqL!==wk)return;
  a.have++;a.st.push(3.5);a.lastStep=wk;const cost=ARC_GS_COST+1000*a.have;S.fans.p=Math.max(50000,S.fans.p-cost);
  const t=`📣 "WE WANT ${aLast(A).toUpperCase()}!" The groundswell grows (step ${a.have} of ${a.need}, −${fmtFans(cost)} fans).${a.have>=a.need?` Give ${aPr(A,'them')} the big win.`:''}`;newsP(t);if(notes&&!ON())notes.push(t);
  if(a.have>=a.need)aPayOpen(a,wk)})}
/* How a story ends when its payoff has more than one ending: picked before the show goes live (arcAskPicks). */
function arcChoiceOptions(a){return a&&(aD(a).choice||(arcStoryOf(a)||{}).choice)||[]}
function arcDecisionItems(a){return arcChoiceOptions(a).map(o=>({key:o.k,label:arcWords(a,o.n),info:arcWords(a,o.d)}))}
/* A decision button in the shared .choice layout: the option's leading emoji (or a letter) sits in the key column. */
function arcDecisionBtn(onclick,label,info,i){
 const m=/^(\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*)\s+/u.exec(label||'');
 const key=m?m[1]:'ABCDEF'[i]||'•',text=m?label.slice(m[0].length):label;
 return `<button class="choice" onclick="${onclick}"><span class="key"><span>${key}</span></span><div><b>${esc(text)}</b></div><div class="muted tiny">${esc(info)}</div></button>`}
window.arcDecisionItems=arcDecisionItems;window.arcDecisionBtn=arcDecisionBtn;
function arcApplyDecision(a,k,m){
 const o=arcChoiceOptions(a).find(o=>o.k===k);if(!o)return;
 a.choice=k;if(!m)return;
 m._hrFinal=true;
 if((a.k==='wedding'&&k==='throuple')||(a.k==='war'&&k==='peace')){m.nc=true;return}
 const win=o.win||(a.k==='goodwill'?(k==='real'?'a':'b'):null);
 if(win){const side=m.sides.findIndex(sd=>sd.includes(a.a));if(side>=0){m.winner=win==='a'?side:m.sides.findIndex((_,i)=>i!==side);m.fin='clean';delete m.nc}}
}
/* Go live asks for tonight's endings first: one sheet per story that pays off on this card (and who the true father is, when
   that envelope opens tonight). True while a sheet is up; the last pick goes on to the show. The picks are kept for this
   exact card, so a warning that stops Go live doesn't ask again and a changed card does. */
let ARC_PK=null;
function arcPicksDue(card){const ms=card.filter(sl=>sl.k==='match'&&sl.d),l=[];
 card.forEach(sl=>{const d=sl.d;if(!d)return;const a=arcPayoffFor(sl.k==='match'?'match':'promo',d,sl===ms[ms.length-1]);if(!a)return;
  if(arcChoiceOptions(a).length)l.push({a,d:sl.k==='match'?d:null,t:'choice'});
  if(a.k==='gauntlet'&&a.sl==='father'&&arcFatherChoices(a).length)l.push({a,t:'father'})});return l}
window.arcAskPicks=function(card){const l=arcPicksDue(card);if(!l.length){ARC_PK=null;return false}
 const sig=AW()+JSON.stringify(card.map(sl=>sl.d&&[sl.k,sl.d.sides,sl.d.winner,sl.d.a,sl.d.b,sl.d.type]));if(!ARC_PK||ARC_PK.sig!==sig)ARC_PK={sig,got:{}};
 const got=ARC_PK.got,x=l.find(x=>!got[x.a.id+x.t]);
 if(!x){ARC_PK=null;l.forEach(({a,d,t})=>{const k=got[a.id+t];if(t==='father'){a.father=null;arcSetFather(a,k)}else arcApplyDecision(a,k,d)});return false}
 const a=x.a,nm=esc(aW(a.a).name),pick=k=>`arcPick('${a.id+x.t}','${k}')`;ARC_PK.k=a.id+x.t;
 openModal(`<div class="h mhd">${aD(a).i} ${nm}: ${x.t==='father'?'the envelope':'how it ends'}</div><p class="muted">${x.t==='father'?`After tonight's title match, an envelope comes down to ringside with the name of ${nm}'s true father. Who's in it?`:'This story pays off tonight. Pick the ending before you go live.'}</p>
 ${x.t==='father'?arcFatherChoices(a).map((id,i)=>arcDecisionBtn(pick(id),aW(id).name,'Reveal as the father',i)).join(''):arcDecisionItems(a).map(({key,label,info},i)=>arcDecisionBtn(pick(key),label,info,i)).join('')}
 <button class="btn ghost" onclick="closeModal()">Back to the card</button>`);return true};
window.arcPick=function(id,k){if(!ARC_PK||ARC_PK.k!==id)return;ARC_PK.got[id]=k;closeModal();goLive()};
Object.assign(window,{arcPayoffFor,arcChoiceOptions,arcDecisionItems,arcApplyDecision,arcWords,arcHead,arcStoryOf,arcFatherChoices,arcSetFather,arcAbsorbedTrait,arcChatTrait,arcCultFollowers});
/* ---- what to book: a slot filled straight from the arc (the Book it button and the sweep bot) ---- */
function arcPlan(a){const D=aD(a);if(!D||!D.plan||a.done)return null;try{return D.plan(a,a.stage)}catch(e){return null}}
window.arcPlan=arcPlan;
/* who's already booked: kind 'match' or 'promo' counts only that kind of segment (talking and wrestling on one show is free) */
function arcUsed(c,kind){const u=new Set();c.forEach(sl=>{if(!sl||!sl.d)return;if(sl.k==='match'&&kind!=='promo')sl.d.sides.flat().forEach(id=>u.add(id));if(sl.k==='promo'&&kind!=='match'){u.add(sl.d.a);if(sl.d.b)u.add(sl.d.b)}});return u}
function arcFit(id){const w=aW(id);return !!(w&&!w.inj&&w.own==='p'&&(typeof sta!=='function'||typeof FAT_RISK==='undefined'||sta(w)>=100-FAT_RISK))}
/* the opponents a good booker would pick: the best projected match among the likeliest names */
function aCombos(l,n){if(n===1)return l.map(x=>[x]);const out=[];const go=(st,acc)=>{if(acc.length===n){out.push(acc.slice());return}for(let i=st;i<l.length;i++){acc.push(l[i]);go(i+1,acc);acc.pop()}};go(0,[]);return out}
function aPickOpp(core,pool,n,p,sh){const top=pool.slice(0,n===1?14:n===2?8:6);if(top.length<n)return null;const type=n===1?'singles':n===2?'tag':'trios';let best=null,bv=-1e9;
 aCombos(top,n).forEach(cb=>{const ids=cb.map(w=>w.id);const m={type,stip:p.stip||'std',sides:[core.slice(),ids],winner:p.win!=null?p.win:0,title:''};let v;try{v=rateMatch(m,{ppv:sh&&sh.ppv,preview:true}).raw}catch(e){v=cb.reduce((x,w)=>x+w.pop,0)/n}if(v>bv){bv=v;best=ids}});return best}
/* fill one open slot with the arc's next segment; returns the slot index or -1 */
function arcFill(a,c,opt){opt=opt||{};let l=arcPlan(a);{const SL=arcStoryOf(a);if(SL&&SL.payPlan&&a.stage==='pay'){try{const pp=SL.payPlan(a);if(pp)l=pp}catch(e){}}
  if(!l)return -1;if(SL&&SL.stip&&a.stage==='pay'&&STIPS[SL.stip])l=l.map(p=>p.kind==='match'?Object.assign({},p,{stip:SL.stip}):p);
  if(SL&&SL.vary&&a.stage==='build'){const pool=['street','nodq','falls','sub','tables','lms','iquit','cage','twoof3','ladder'].filter(k=>STIPS[k]&&!STIPS[k].ppv&&!(a.stipU||[]).includes(k));const k=pool[0];if(k){l=l.map(p=>p.kind==='match'&&!p.stip?Object.assign({},p,{stip:k}):p);a.stipU=(a.stipU||[]).concat([k])}}}const sh=curShow();
 for(const p of l){if(p.ppv&&!sh.ppv)continue;const used=arcUsed(c,p.kind==='promo'?'promo':'match');
  if(p.kind==='promo'){const i=c.findIndex(sl=>sl&&sl.k==='promo'&&!sl.d);if(i<0)continue;if([p.a,p.b].some(id=>id&&(used.has(id)||!aW(id)||aW(id).inj||aW(id).own!=='p')))continue;c[i].d={type:PT[p.type]?p.type:p.b?'callout':'openc',a:p.a,b:PT[p.type]&&PT[p.type].b==='no'?null:p.b||null,played:false};return i}
  const ms=c.map((sl,i)=>sl&&sl.k==='match'&&!sl.opt?i:-1).filter(i=>i>=0);const main=ms[ms.length-1];const open=ms.filter(i=>!c[i].d);if(!open.length)continue;
  let i=p.main?(open.includes(main)?main:-1):(open.filter(x=>x!==main)[0]!=null?open.filter(x=>x!==main)[0]:open[0]);if(i<0)continue;
  let sides;const core=p.vs2?p.vs2.flat():p.vs?p.vs.slice():p.side.slice();if(core.some(id=>used.has(id)||!arcFit(id)))continue;
  if(p.ri&&(used.has(p.ri.x)||!arcFit(p.ri.x)||core.includes(p.ri.x)))continue;
  if(p.vs2)sides=p.vs2.map(x=>x.slice());
  else if(p.vs)sides=[[p.vs[0]],[p.vs[1]]];
  else if(p.ffa){const g=aW(core[0]).g;const ex=core.concat(p.ri?[p.ri.x]:[]);const pool0=aRoster(ex).filter(w=>!used.has(w.id)&&arcFit(w.id)&&!arcIn(w.id)&&!(c.some(sl=>sl&&sl.d&&sl.k==='match'&&sl.d.sides.flat().includes(w.id)))).sort((x,y)=>y.pop-x.pop);
   const pick=l=>(p.oppF?l.filter(p.oppF):l).slice(0,p.ffa);let o=pick(pool0.filter(w=>w.g===g));if(o.length<p.ffa&&!p.title)o=pick(pool0);if(o.length<p.ffa)continue;sides=[core].concat(o.map(w=>[w.id]))}
  else{const n=p.n||1;const g=aW(core[0]).g;const pool0=aRoster(core.concat(p.ri?[p.ri.x]:[])).filter(w=>!used.has(w.id)&&arcFit(w.id)&&!core.includes(w.id)&&!arcIn(w.id)&&!(c.some(sl=>sl&&sl.d&&sl.k==='match'&&sl.d.sides.flat().includes(w.id)))).sort((x,y)=>y.pop-x.pop);
   const fl=l=>p.oppF?l.filter(p.oppF):l;let pool=fl(pool0.filter(w=>w.g===g));if(pool.length<n&&!p.title)pool=fl(pool0);
   const opp=aPickOpp(core,pool,n,p,sh);if(!opp)continue;sides=[core,opp]}
  const type=sides.length===3?'triple':sides.length===4?'four':sides[0].length===1&&sides[1].length===1?'singles':sides[0].length===2?'tag':sides[0].length===3?'trios':p.type;
  let title=p.title||'';if(title&&!(typeof eligibleTitles!=='function'||eligibleTitles({type,sides}).includes(title)))title='';
  const win=p.win!=null?p.win:(()=>{let bi=0,bv=-1e9;sides.forEach((sd,k)=>{const v=sd.reduce((x,id)=>x+aW(id).pop,0)/sd.length;if(v>bv){bv=v;bi=k}});return bi})();
  c[i].d={type,stip:p.stip||'std',sides,winner:win,title};if(p.fin)c[i].d.fin=p.fin;
  if(p.ri){const t=p.ri.t==='$opp'?(sides[1]||[])[0]:p.ri.t;if(t)c[i].d.ri={k:p.ri.k,x:p.ri.x,t,turn:!!p.ri.turn}}
  try{if(typeof finWhy==='function'&&c[i].d.fin&&finWhy(c[i].d,c[i].d.fin))delete c[i].d.fin}catch(e){}return i}
 return -1}
/* an arc whose step needs two segments the same night (planAll) books them all, or none */
const _af1=arcFill;function arcFillAll(a,c,opt){const D=aD(a);if(!D.planAll||a.stage!=='build')return _af1(a,c,opt);const l=arcPlan(a);if(!l)return -1;const keep=c.map(sl=>sl&&sl.d);let first=-1;
 for(let k=0;k<l.length;k++){const one=Object.assign({},a);const sv=D.plan;let r;try{D.plan=()=>[l[k]];r=_af1(a,c,opt)}finally{D.plan=sv}if(r<0){c.forEach((sl,i)=>{if(sl)sl.d=keep[i]});return -1}if(first<0)first=r}return first}
window.arcFill=arcFillAll;
/* is the arc's next stop (or its payoff) already on this card? Each segment is tested the way it
   will be scored once it airs (a copy of the arc, so nothing moves) */
function arcCardCheck(a,c){c=c||(S.card&&S.card.p)||[];const D=aD(a);if(!D)return {on:false,reset:false};const ms=c.map((sl,i)=>sl&&sl.k==='match'&&!sl.opt?i:-1).filter(i=>i>=0);const main=ms[ms.length-1];
 let reset=false,seen=false,squashed=false;
 const fought=a.k==='peace'&&a.stage==='build'&&c.some(sl=>sl?.k==='match'&&sl.d?.sides.flat().includes(a.a));
 const hit=c.some((sl,i)=>{if(!sl||!sl.d)return false;const d=sl.d;
  try{const seg=sl.k==='promo'?aSegPromo(d):sl.k==='match'?aSegMatch(d,i===main?'me':'mid'):null;if(!seg)return false;
   if(a.stage==='pay'){const p=arcPre(seg).pay;return !!(p&&p.some(x=>x===a||x&&x.a===a.a))}
   if(D.offShow){seen ||= seg.ids.includes(a.a);squashed ||= seg.type==='squash'&&sLost(seg,a.a);return false}
   const r=aStepRun(D,seg,a);
   if(!r.t&&r.c.have<a.have)reset=true;
   return r.t}catch(e){return false}});
 const off=D.offShow&&a.stage==='build';
 return {on:off?!seen||squashed:hit&&!fought,reset}}
function arcOnCard(a,c){return !!arcCardCheck(a,c).on}
function arcRisk(a,D,left,on,reset){
 if(a.stage==='pay')return !on&&(left<=1||aNeedsPPV(D)&&arcPayWk(a,1)>a.end)?'Last chance to land the payoff.':'';
 if(a.lastStep===AW())return '';
 const reasons=[];
 if(reset)reasons.push('This result resets the run.');
 else if(!on&&a.k==='ironman'&&a.have&&a.lw===AW()-1)reasons.push('Without a match tonight, the run starts over.');
 const remaining=a.need-a.have;
 if(left<remaining)reasons.push(`${remaining} steps left and only ${left} ${left===1?'show':'shows'} to finish them.`);
 else if(!on&&left===remaining)reasons.push(left<=1?'Last week to finish the build.':'Skip tonight and there won’t be enough weeks to finish.');
 return reasons.join(' ')}

window.arcOnCard=arcOnCard;
/* what a segment on Book still has to be for the arcs of the people in it: every stipulation, finish and winner (or promo type)
   is tried through the arc's own test, so what Book marks is always what will count. m: the segment, booked or half-picked.
   One entry an arc: {a, n whose, met, stip/fin/type the choices that count (null when any does), txt the stop in words} */
function arcWants(i,m){const out=[];try{if(!S||S.phase!=='season')return out;const c=(S.card&&S.card.p)||[],sl=c[i];if(!sl||!m)return out;const promo=sl.k==='promo';if(!promo&&(sl.k!=='match'||!sl.d))return out;
 const ids=promo?[m.a,m.b].filter(Boolean):m.sides.flat().filter(Boolean);if(!ids.length)return out;
 const ms=c.map((x,j)=>x&&x.k==='match'&&!x.opt?j:-1).filter(j=>j>=0),main=ms[ms.length-1]===i;
 arcList().forEach(a=>{if(a.done||!aMine(a.a)||![a.a,a.b,a.c].some(id=>id&&ids.includes(id))||arcBlocked(a))return;const D=aD(a),pay=a.stage==='pay';if(!D||D.offShow&&!pay||pay&&(D.autoPay||!arcPayableNow(a)))return;
  if(arcOnCard(a,c.map((x,j)=>j===i?Object.assign({},x,{d:null}):x)))return;/* another segment tonight already does it */
  const ok=s=>{try{return pay?!!D.pay(s,JSON.parse(JSON.stringify(a))):aStepRun(D,s,a).t}catch(e){return false}};
  const w={a,n:aW(a.a).name,pay,met:false,stip:null,fin:null,type:null,txt:pay?aPayTxt(D,a,arcStoryOf(a)):aStopWords(a,D,a.have,v=>` (${v}★+)`)};
  if(promo){const o=m.b?null:m.a===a.a?a.b:a.a;const ks=Object.keys(PT).filter(k=>!PT[k].opp&&!(m.b&&PT[k].b==='no'));
   const t=k=>[m.b||null].concat(o&&PT[k].b!=='no'?[o]:[]).some(b=>(b||PT[k].b!=='req')&&ok(aSegPromo({type:k,a:m.a,b})));
   const hit=ks.filter(t);if(!hit.length)return;w.met=!!PT[m.type]&&(PT[m.type].b!=='req'||!!m.b)&&ok(aSegPromo(m));if(hit.length<ks.length)w.type=hit}
  else{const ppv=!!curShow().ppv,ks=Object.keys(STIPS).filter(k=>k===stipKey(m)||stipOk(k,m.type,ppv,m)),fs=Object.keys(FINS);const sk=new Set(),fk=new Set();
   w.met=ok(aSegMatch(m,main?'me':'mid'));const bare=Object.assign({},m,{nc:false});delete bare.ri;delete bare.chaos;
   const bases=m.ri?[bare,Object.assign({},m,{nc:false})]:[bare];
   bases.forEach(b=>b.sides.forEach((x,j)=>ks.forEach(k=>fs.forEach(f=>{if(sk.has(k)&&fk.has(f))return;const s=aSegMatch(Object.assign({},b,{winner:j,stip:k,fin:f}),'me');if(s.fin===f&&ok(s)){sk.add(k);fk.add(f)}}))));
   if(!sk.size)return;if(sk.size<ks.length)w.stip=[...sk];/* a finish is worth naming only when a clean one won't do */if(!fk.has('clean'))w.fin=[...fk]}
  out.push(w)})}catch(e){console.warn('arc wants',e)}return out}
window.arcWants=arcWants;
/* a stipulation as a match you can ask for: "a Ladder match", "a Street Fight" */
const aStipA=k=>{const n=STIPS[k].n,t=/(match|fight)$/i.test(n)?n:n+' match';return (/^"?[aeiou]/i.test(n)?'an ':'a ')+t};
const aAn=n=>(/^[aeiou]/i.test(n)?'an ':'a ')+n;
/* the line under a segment on Book: what the arc still needs from it, or that it's covered. go: the tab of the pick sheet that settles it */
window.arcWantLine=function(w,m){const who=lastOf(w.n)+(/s$/.test(lastOf(w.n))?"' arc":"'s arc");if(w.met)return {ok:1,who:who+':',t:w.pay?'this is the payoff':`this is stop ${w.a.have+1}`};
 const say=(l,f,many)=>l.length>3?many:orList(l.map(f));
 if(w.type&&!w.type.includes(m.type))return {who,go:'x',t:'needs '+say(w.type,k=>aAn(PT[k].n),'another kind of promo')};
 if(w.stip&&!w.stip.includes(stipKey(m)))return {who,go:'x',t:'needs '+say(w.stip,aStipA,w.stip.every(k=>STIPS[k].g==='hard')?'a hardcore stipulation':w.stip.every(k=>['hard','big'].includes(STIPS[k].g))?'a hardcore or big stipulation':'another stipulation')};
 if(w.fin&&!w.fin.includes(finOf(m)))return {who,go:'f',t:'needs another finish: '+say(w.fin,k=>FINS[k].n,'not a clean one')};
 return {who,t:'needs '+w.txt.charAt(0).toLowerCase()+w.txt.slice(1)}};
/* the kinds of match and promo an arc asks for stand out in its words (html, already escaped) */
function aMark(h){try{const l=Object.values(PT).filter(p=>!p.opp).map(p=>p.n).concat(Object.keys(STIPS).filter(k=>k!=='std'&&!STIPS[k].fd).map(k=>STIPS[k].n)).sort((x,y)=>y.length-x.length).map(n=>esc(n).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 return h.replace(new RegExp('(^|[^\\w])((?:'+l.join('|')+')(?: match)?)(?![\\w])','g'),'$1<b class="arq">$2</b>')}catch(e){return h}}
/* what would have to give way on a full card for the arc's next segment to fit. Nothing is changed: arcFullNote (v937) reads this to
   tell the GM what to clear. One segment gives way (never a title match, a promised match, a challenge, a tournament match, the
   Rumble or ladder match, or another arc's segment), or the arc's own people come out of whatever they were booked in.
   A Rumble or ladder match only gives up the arc's own people from its field, and the main event spot by moving down the card */
function arcRoom(a){const c=S.card.p;const ids=[a.a,a.b,a.c].filter(Boolean);const segIds=sl=>!sl||!sl.d?[]:sl.k==='match'?sl.d.sides.flat():sl.k==='promo'?[sl.d.a,sl.d.b]:[];
 const others=new Set();arcList().forEach(x=>{if(x!==a&&aMine(x.a)&&!x.done)[x.a,x.b,x.c].forEach(id=>id&&others.add(id))});
 let due=[];try{due=typeof duePromises==='function'?duePromises():[]}catch(e){}
 const lock=sl=>!!(sl&&sl.k==='match'&&sl.d&&(sl.d.sp||sl.d.tour));
 const keep=sl=>sl.k==='chal'||lock(sl)||!!(sl.d&&sl.d.title)||segIds(sl).some(id=>others.has(id))||(sl.k==='match'&&due.some(pr=>typeof inMatch==='function'&&inMatch(sl.d,pr.a,pr.b)));
 let pull=false,move=-1;
 const try1=drop=>{const c2=c.map(sl=>Object.assign({},sl,{d:sl.d?JSON.parse(JSON.stringify(sl.d)):sl.d}));drop.forEach(j=>{c2[j].d=null});const out=[];
  if(pull)c2.forEach(sl=>{if(sl&&sl.k==='match'&&sl.d&&sl.d.sp)ids.forEach(id=>{if(spDrop(sl.d,id))out.push(id)})});
  if(move>=0){c2[move].d=c2[main].d;c2[main].d=null}
  const i=arcFillAll(a,c2);return i<0?null:{c2,i,drop,out,moved:move>=0?c2[move].d:null}};
 const ms=c.map((sl,j)=>sl&&sl.k==='match'&&!sl.opt?j:-1).filter(j=>j>=0);const main=ms[ms.length-1];
 const mine=c.map((sl,j)=>sl&&sl.d&&!keep(sl)&&segIds(sl).some(id=>ids.includes(id))?j:-1).filter(j=>j>=0);
 /* one segment gives way, the earliest first and the main event last; then the arc's own people come out of theirs */
 const free=c.map((sl,j)=>sl&&sl.d&&!keep(sl)?j:-1).filter(j=>j>=0).sort((x,y)=>(x===main)-(y===main)||x-y);
 const go=()=>{let r;for(const j of free){r=try1([j]);if(r)return r}
  if(mine.length){r=try1(mine);if(r)return r;for(const j of free)if(!mine.includes(j)){r=try1(mine.concat([j]));if(r)return r}}
  /* a payoff that has to close the show: the locked match in the main event moves to an open spot, or takes another match's */
  if(lock(c[main])){const to=ms.filter(j=>j!==main&&(!c[j].d||free.includes(j))).sort((x,y)=>!!c[x].d-!!c[y].d||y-x);
   for(const j of to){move=j;const d=c[j].d?[j]:[];r=try1(d)||(mine.length?try1([...new Set(d.concat(mine))]):null);move=-1;if(r)return r}}
  return null};
 let r=go();if(r)return r;
 if(c.some(sl=>sl&&sl.k==='match'&&sl.d&&sl.d.sp&&segIds(sl).some(id=>ids.includes(id)))){pull=true;r=try1([])||go()}
 return r}
/* no room: a notice with what to clear, and the card stays as the GM booked it (v937) */
function arcFullNote(a){const c=S.card.p,r=arcRoom(a),ids=[a.a,a.b,a.c].filter(Boolean);const nm=l=>l.map(x=>esc(aW(x).name)).join(' and ');
 const line=sl=>sl.k==='promo'?'a promo':isSp(sl.d)?`the ${esc(spName(sl.d))} match`:esc(vsLine(sl.d));const l=[];
 if(!r)l.push(`Every segment that could give way is a title match, a promised or tournament match, or part of another arc, or someone the arc needs isn't free tonight. Clear a segment yourself, or book the arc another week.`);
 else{const ms=c.map((sl,j)=>sl&&sl.k==='match'&&!sl.opt?j:-1).filter(j=>j>=0),main=ms[ms.length-1];let nM=0,nP=0;
  r.drop.forEach(j=>{const sl=c[j],who=(sl.k==='match'?sl.d.sides.flat():[sl.d.a,sl.d.b]).filter(x=>ids.includes(x));
   if(who.length)l.push(`<b>${nm(who)}</b> ${who.length>1?'are':'is'} already in ${line(sl)}. Swap them out or clear it.`);
   else if(j===main&&r.i===main)l.push(`This one needs the <b>main event</b>. Move or clear ${line(sl)}.`);
   else if(sl.k==='promo')nP++;else nM++});
  if(r.out.length)l.push(`<b>${nm(r.out)}</b> ${r.out.length>1?'are':'is'} in the ${esc(spName(c.find(sl=>sl&&sl.d&&sl.d.sp).d))} field. Take them out.`);
  if(r.moved)l.push(`This one needs the <b>main event</b>. Move ${line(c[main])} to another match spot.`);
  if(nM)l.push(`Every match spot is taken. Clear <b>${nM>1?nM+' matches':'a match'}</b>.`);if(nP)l.push(`Every promo spot is taken. Clear <b>${nP>1?nP+' promos':'a promo'}</b>.`)}
 openModal(`<div class="h mhd mt">📖 Clear room on the card</div>${aCards(a)}<div class="scene brief ibx"><div class="brow"><b>${esc(aTitleOf(a))}</b> doesn't fit on tonight's card yet.</div>${l.map(x=>`<div class="brow">${x}</div>`).join('')}</div><button class="btn" onclick="closeModal();go('book')">Go to the card</button><button class="btn sec" style="margin-top:8px" onclick="closeModal()">Not now</button>`)}
window.arcBook=function(id){if(typeof mpLocked==='function'&&mpLocked())return;const a=arcOf(id);if(!a)return;if(a.stage==='pay'&&!arcPayableNow(a))return toast(aPayWhen(a));
 if(arcFillAll(a,S.card.p)<0)return arcFullNote(a);
 try{closeModal()}catch(e){}save();render();toast(`📖 Booked: ${aD(a).n} for ${aW(id).name}. Change anything you like.`)};

/* the same without a word, for the Road's "Book them all" (road.js): true when it went on the card */
window.arcBookQuiet=function(id){const a=arcOf(id);return !!(a&&!arcBlocked(a)&&!arcOnCard(a)&&(a.stage!=='pay'||arcPayableNow(a))&&arcFillAll(a,S.card.p)>=0)};

/* ---- the progress display ---- */
function arcNow(a){const D=aD(a);const o=a;if(a.stage==='pay'){if(arcPayableNow(a))return `Payoff: ${aPayTxt(D,o,arcStoryOf(a))}`;const e=arcPayWk(a);const pv=aNeedsPPV(D)?aPPVAt(e):'';return `Payoff: ${pv?`${pv}, `:''}week ${aSWk(e)} · ${aPayTxt(D,o,arcStoryOf(a))}`}
 const lab=D.tell&&D.tell[Math.min(a.have,D.tell.length-1)];return `${lab?lab+' · ':''}Next: ${aStopWords(o,D,a.have,v=>` (${v}★+)`)}`}
function arcLeft(a){const l=a.end-AW()+1;return l<=1?'<b class="bad">Last week</b>':`${l} weeks left`}
/* ---- v433: how arcs look. The storyline leads; the stops are a track you can read at a glance; tapping an arc opens
   the road (every stop, the payoff) and the reward. Arcs have their own tab. ---- */
const aFull=()=>arcList().filter(a=>aMine(a.a)&&!a.done).length>=ARC_SLOTS;
const aStopN=(D,id,x)=>D.need2?D.need2({a:id,g:x&&x.g}):D.need;
const aStopName=(D,i)=>(D.tell&&D.tell[i])||'';
const aKick=(D,k,v,extra)=>`<div class="akick"><span>${D.i} ${esc(aName(k,v))}</span>${extra?`<small>${extra}</small>`:''}</div>`;
/* the horizontal track: one diamond per stop, then the payoff star */
function arcTrack(n,have,stage,done){let h='<div class="atrk">';for(let i=0;i<n;i++){const on=i<have,now=!done&&stage==='build'&&i===have;h+=(i?`<i class="arcl ${i<=have?'on':''}"></i>`:'')+`<b class="atn ${on?'on':now?'now':''}"><span>${on?'✓':i+1}</span></b>`}
 return h+`<i class="arcl ${have>=n?'on':''}"></i><b class="atp ${done?'on':stage==='pay'?'now':''}">★</b></div>`}
/* the vertical road on an arc's own screen */
function arcRoad(D,o,n,have,stage,payTxt,wid){let h='<div class="aroad">';const ez=aEase(aW(wid||(o&&o.a)));for(let i=0;i<n;i++){const on=i<have,now=stage==='build'&&i===have;const nm=aStopName(D,i);
  h+=`<div class="ars ${on?'on':now?'now':''}"><b class="arn"><span>${on?'✓':i+1}</span></b><div class="art"><div class="arh">Stop ${i+1}${nm?` · ${esc(nm)}`:''}${now?' <em>Next</em>':''}</div><div class="ard">${aMark(esc(aStopWords(o,D,i,v=>` · ${v}★ or better`)))}</div></div></div>`}
 return h+`<div class="ars pay ${stage==='pay'?'now':''}"><b class="arn"><span>★</span></b><div class="art"><div class="arh">The payoff${stage==='pay'?' <em>Next</em>':''}</div><div class="ard">${aMark(esc(payTxt))}</div></div></div></div>`}
/* the reward as tags */
function aChipSplit(t){const out=[];let d=0,cur='';const flush=()=>{cur.split(d?/$^/:/\s+and\s+(?=[a-z])/).forEach(x=>out.push(x));cur=''};
 const parts=String(t).split(/(\(|\)|;\s*|,\s*(?:and\s+)?)/);let buf='';const segs=[];parts.forEach(x=>{if(x==='(')d++;if(x===')')d--;if(!d&&x!==')'&&/^(;\s*|,\s*(and\s+)?)$/.test(x)){segs.push(buf);buf=''}else buf+=x});segs.push(buf);
 return [].concat(...segs.map(x=>{const m=[];let dd=0,b='';x.split(/(\(|\)|\s+and\s+(?=[a-z]))/).forEach(y=>{if(y==='(')dd++;if(y===')')dd--;if(!dd&&/^\s+and\s+$/.test(y)){m.push(b);b=''}else b+=y});m.push(b);return m})).map(x=>x.trim()).filter(Boolean)}
function arcReward(D,A,o){const t=arcGain(D,A,o);const l=aChipSplit(t);
 const RW=ARC_BUILDS_B[D.k]&&o&&o.b&&aW(o.b)?aW(o.b):A;const rise=RW&&!(RW===A&&(aStar(A)||D.lane==='star'))?aRiseF(RW):0;
 const brk=RW&&RW.own==='p'&&RW.pop>=70&&RW.pop<ARC_STAR&&!(RW===A&&(aStar(A)||D.lane==='star'))?`<span class="argt">${RW===A?'A':esc(RW.name)+':'} breakthrough if the payoff lands in the main event or on a PPV</span>`:'';
 const rl=rise>=.5?`${RW===A?'On the rise':esc(RW.name)+' is on the rise'}: a bigger popularity jump and more fans`:rise>0?'A little extra popularity on the way up':'';
 return `<div class="arwd">${l.map(x=>`<span class="argt">${esc(x.charAt(0).toUpperCase()+x.slice(1))}</span>`).join('')}${rl?`<span class="argt">${rl}</span>`:''}${brk}</div><div class="muted tiny">${ARC_BARS?'A cleaner build makes a bigger payoff.':'Every stop you book counts. Better-rated stops and payoff make the rewards a bit bigger, and a great build earns the top perk.'}</div>`}
/* faction names for a Faction War that hasn't started yet: their faction, or the crew that would form */
const aFacN=L=>{const t=(S.teams||[]).find(t=>(t.type==='faction'||t.type==='trios')&&t.m.includes(L.id)&&t.m.filter(x=>aMine(x)).length>=3);return t?t.n:`${aLast(L)}'s crew`};
const aPrev=(id,k,o)=>k==='factionwar'&&o.b&&aW(o.b)?Object.assign({},o,{fn:o.fn||aFacN(aW(id)),fn2:o.fn2||aFacN(aW(o.b))}):o;
const aHeadOf=(id,k,o)=>{o=aPrev(id,k,o);const sid=arcStoryPick(k,id,null,o.b);const so=sid&&(ARC_STORY[k]||[]).find(y=>y.id===sid);return so?arcHead(Object.assign({a:id,k},o),so):''};
/* the payoff in words; a storyline that ends in one kind of match names it up front ("A one-on-one Ladder match against …") */
function aPayTxt(D,o,sl){const t=arcWords(o,D.payoff),k=sl&&sl.stip;if(!k||!STIPS[k]||t.includes(STIPS[k].n))return t;const m=aStipA(k).replace(/^an? /,'');
 return /^A singles match/.test(t)?t.replace(/^A singles match/,'A one-on-one '+m):`${t}, in ${aStipA(k)}`}

/* a running arc, compact: used on the Arcs tab, the profile and anywhere else that lists arcs */
function arcRowHtml(a,tap){const D=aD(a);const A=aW(a.a);const pay=a.stage==='pay';
 return `<div class="arun"${tap?` onclick="arcOpen('${a.a}')"`:''}>${aKick(D,a.k,a.v,`${esc(A.name)}${a.fit&&arcFitKnown(A)?' ✨':''}`)}<div class="ahd sm">${esc(arcHead(a)||D.d)}</div>${arcTrack(a.need,a.have,a.stage)}
 <div class="anx"><span>${pay?'★ Payoff':`Stop ${a.have+1} of ${a.need}`}: ${aMark(esc(arcNow(a).replace(/^Payoff: /,'').replace(/Next: /,'')))}</span><b>${arcLeft(a)}</b></div></div>`}
window.arcRowHtml=arcRowHtml;
/* v454: what each arc step on tonight's show did, so the reveal can play it out in that segment's box (kept two weeks) */
/* the story beat out of a stop's booking line: "A Backstage Vignette: he leaves it all behind. Keep him…" → "He leaves it all behind." */
function arcEvWhat(t){t=String(t||'');const m=t.match(/:\s*([^.]+)/);if(!m)return t;const x=m[1].trim();return x?x[0].toUpperCase()+x.slice(1)+'.':t}
function arcEvPut(note,o){S.arcEv=(S.arcEv||[]).filter(e=>AW()-e.w<=1);S.arcEv.push(Object.assign({w:AW(),t:note},o));
 const {cel,aid,...ev}=o;ARC_CELQ.push({t:note,ev:JSON.parse(JSON.stringify(ev)),cel:cel?JSON.parse(JSON.stringify(cel)):null})}
window.arcEvOf=function(note){return (S&&S.arcEv||[]).find(e=>e.t===note)||null};
window.arcEvHtml=function(e){const A=aW(e.a);let tr='<div class="atrk">';for(let i=0;i<e.need;i++){const on=i<e.have,nw=!e.pay&&i===e.have-1;tr+=(i?`<i class="arcl ${i<e.have?'on':''}"></i>`:'')+`<b class="atn ${on?'on':''}${nw?' new':''}"><span>${on?'✓':i+1}</span></b>`}
 tr+=`<i class="arcl ${e.pay||e.next==='pay'?'on':''}"></i><b class="atn ap ${e.pay?'on new':e.next==='pay'?'now':''}"><span>★</span></b></div>`;
 return `<div class="twarc${e.pay?' pay':''}"><div class="twak">${e.i||'📖'} ${esc(A?A.name:'')} · ${esc(e.n)}${e.pay?'':` · step ${e.have} of ${e.need}`}</div>${e.head?`<div class="twah">${esc(e.head)}</div>`:''}${tr}<div class="twaw">${e.lab?`<b>${esc(e.lab)}.</b> `:''}${esc(e.what||'')}${e.gain?` <span class="twag">${esc(e.gain)}</span>`:e.next==='pay'?` <span class="twag">${esc(e.nx||'The payoff is next.')}</span>`:''}</div></div>`};
/* v454: running arcs on Home — each arc's stops, next step and deadline at a glance */
window.arcStrip=function(where){try{if(!S||S.phase!=='season')return '';const l=arcList().filter(a=>aMine(a.a)&&!a.done);
 const open=ARC_SLOTS-l.length;const held=arcHeldRows();
 const due=a=>{const wk=(S.week||1)+(a.end-AW());return `Due by week ${wk}`};
 const rows=l.slice().sort((x,y)=>x.end-y.end).map(a=>`<div class="astrip">${arcRowHtml(a,1)}<div class="asdue ${a.end-AW()<1?'bad':''}">${due(a)}</div></div>`).join('');
 return `<div class="card arcstrip"><div class="row sb"><div class="h small" style="margin:0">📖 Your arcs</div><a href="#" class="tiny" style="color:var(--gold2)" onclick="go('arcs');return false">${open>0?`${open} open slot${open>1?'s':''} ›`:'Arcs ›'}</a></div>${rows+held||`<div class="muted tiny" style="margin-top:6px">No arcs running. Start one on the Arcs tab to build a wrestler up.</div>`}</div>`}catch(e){console.warn('arc strip',e);return ''}};
/* v641: the Book screen's goals list — one line per running arc (its next stop and when it's due), held arcs folded into one line */
window.arcGoalRows=function(){try{if(!S||S.phase!=='season')return {rows:[],open:0};const l=arcList().filter(a=>aMine(a.a)&&!a.done).sort((x,y)=>x.end-y.end);
 const rows=l.map(a=>{const D=aD(a);const pay=a.stage==='pay';const left=a.end-AW();
  const nx=(pay?'★ Payoff · ':`Stop ${a.have+1}/${a.need} · `)+arcNow(a).replace(/^Payoff: /,'').replace(/Next: /,'');
  const on=arcOnCard(a);
  const can=!on&&(!D.offShow||pay)&&!(aW(a.a)||{}).inj&&!arcBlocked(a)&&(!pay||arcPayableNow(a))&&!!arcPlan(a);
  return {i:D.i,t:aName(a.k,a.v),who:aW(a.a).name,tr:'arc',later:!on&&!can&&left>=1,sub:nx,subh:aMark(esc(nx)),on:`arcOpen('${a.a}')`,btn:can?['Book it',`arcBook('${a.a}')`]:null,right:on?(D.offShow&&!pay?'✓ Off TV or squashed':'✓ On the card'):left<1?'Due tonight':`Week ${(S.week||1)+left}`,small:can?(left<1?'Due tonight':`Week ${(S.week||1)+left}`):'',good:on,bad:left<1&&!on}});
 const hd=arcHeld().filter(a=>aMine(a.a));if(hd.length)rows.push({i:'⏸️',t:'On hold',who:'',later:true,sub:hd.map(a=>aW(a.a).name).join(', '),on:"go('arcs')",right:''});
 return {rows,open:ARC_SLOTS-l.length}}catch(e){console.warn('arc goals',e);return {rows:[],open:0}}};
/* the profile's Arcs row */
window.arcProfile=function(w){if(!w||w.own!=='p')return '';const a=arcOf(w.id);
 const fk=arcFitKnown(w)?arcFitOf(w):null;const fitRow=fk&&ARCS[fk]?`<div class="pf-row"><span class="pf-l">✨ Made for</span><span class="pf-v">${ARCS[fk].i} ${esc(ARCS[fk].n)}</span></div>`:'';
 const hd=arcHeldOf(w.id);if(hd)return fitRow+`<div class="pf-row pf-arc tap"><span class="pf-l">📖 Arc</span><div class="pf-s">${arcHeldRows().split('<div class="astrip">').filter(x=>x.includes(`arcOpen('${w.id}')`)).map(x=>'<div class="astrip">'+x).join('')}</div></div>`;
 if(a)return fitRow+`<div class="pf-row pf-arc tap"><span class="pf-l">📖 Arc</span><div class="pf-s">${arcRowHtml(a,1)}</div></div>`;
 const part=arcList().concat(arcHeld()).find(x=>x.b===w.id||x.c===w.id);if(part)return `<div class="pf-row"><span class="pf-l">📖 Arc</span><span class="pf-v">In ${esc(aW(part.a).name)}'s ${esc(aD(part).n)}</span></div>`;
 const why=arcCanStart(w.id);const n=why?0:arcOffer(w.id).length;const rb=w.rbDue?`<div class="pf-row"><span class="pf-l">🎭 New character</span><span class="pf-v"><button class="pf-tg" onclick="arcRebrand('${w.id}')">Name it</button></span></div>`:'';
 return rb+fitRow+`<div class="pf-row"><span class="pf-l">📖 Arcs</span><span class="pf-v">${why?`<small>${esc(why)}</small>`:n?`<button class="pf-tg" onclick="arcOpen('${w.id}')">${n} arc${n>1?'s':''}</button>`:`<small>No story fits ${aPr(w,'them')} right now</small>`}</span></div>`};
window.arcRebrand=function(id){const w=aW(id);if(!w||!w.rbDue)return;if(typeof rbAsk==='function'&&rbAsk(w,{i:'🎭',head:`${w.name}'s new character`,verb:'🎭 Debut it',where:'A brand new character.',go:()=>{delete w.rbDue},ok:()=>true}))return;delete w.rbDue;save();render()};

/* a wrestler's arcs, or their running arc */
function arcOpen(id){const A=aW(id);if(!A)return;const a=arcOf(id);
 const hd=arcHeldOf(id);if(hd)return openModal(arcHeldScreen(hd,`<button class="btn sec" onclick="${tab==='arcs'?'closeModal()':`showW('${id}')`}">Back</button>`));
 if(a){const D=aD(a);const pl=arcPlan(a);const can=pl&&S.card&&S.card.p&&S.phase==='season';const sl=arcStoryOf(a);
  return openModal(`${aKick(D,a.k,a.v,`${esc(A.name)} · ${ARC_LANES[a.star?'star':D.lane]}`)}<div class="ahd">${esc(arcHead(a)||D.d)}</div>${arcHead(a)?`<p class="muted adsc">${esc(arcWords(a,D.d))}</p>`:''}
  ${arcTrack(a.need,a.have,a.stage)}
  <div class="asec">The road</div>${arcRoad(D,a,a.need,a.have,a.stage,aPayTxt(D,a,sl))}
  <div class="asec">The reward</div>${arcReward(D,A,a)}
  ${aPlanned(A)&&A.inj>0?`<div class="aleft bad">🩹 Off TV with the storyline injury: back for week ${S.week+A.inj}. The road starts then.</div>`:''}
  <div class="aleft ${a.end-AW()<1?'bad':''}">${arcLeft(a).replace(/<[^>]+>/g,'')} · miss it and ${esc(A.name)} is let down</div>
  ${typeof arcRevealHtml==='function'?arcRevealHtml(a):''}
  ${arcBlocked(a)?`<div class="aleft bad">${esc(arcOutList(a).map(aOutTxt).join(' · '))}</div>${arcHoldChoices(a)}`:`${can&&(a.stage!=='pay'||arcPayableNow(a))?`<button class="btn" onclick="arcBook('${id}')">Book ${a.stage==='pay'?'the payoff':`stop ${a.have+1}`} tonight</button>`:a.stage==='pay'?`<div class="aleft">${esc(aPayWhen(a))}</div>`:''}
  <button class="btn ghost" onclick="arcDrop('${id}')">Drop the arc</button>`}<button class="btn sec" onclick="${tab==='arcs'?'closeModal()':`showW('${id}')`}">Back</button>`)}
 const why=arcCanStart(id);const full=aFull();if(why&&!full){toast(why);return}
 const o=arcOffer(id);const rd='';
 const back=`<button class="btn sec" onclick="${tab==='arcs'?'closeModal()':`showW('${id}')`}">Not now</button>`;
 if(!o.length)return openModal(`<div class="h mhd">${esc(A.name)}</div><p class="muted">No story fits ${esc(A.name)} right now. New arcs come after the next PPV.</p>${rd}${back}`);
 openModal(`<div class="h mhd">${esc(A.name)}'s arcs</div><p class="muted adsc">${aStar(A)?'Superstar stories: a bigger payoff and popularity.':`Stories that fit who ${aPr(A,'they')} is.`} Assign one, book every stop, land the payoff. New arcs come after the next PPV.</p>
 ${o.map(x=>{const D=aDK(x.k,null,arcStoryPick(x.k,id,null,x.b));const c=aCost(x.k,id,x);const n=aStopN(D,id,x);const fit=arcFitKnown(A)&&arcFitOf(A)===x.k;
  return `<button class="arct" onclick="arcCast('${id}','${x.k}')">${aKick(D,x.k,null,`${ARC_LANES[aStar(A)?'star':D.lane]} · ${money(c)}`)}<div class="ahd sm">${esc(aHeadOf(id,x.k,x))}</div>${arcTrack(n,0,'build')}<div class="anx"><span>${n} stop${n>1?'s':''}, then the payoff${fit?' · <b class="gold">✨ Made for this</b>':''}</span><b>›</b></div></button>`}).join('')}
 ${rd}${back}`)}
/* one arc up close before you start it: the road, the reward, and (when it has one) who you cast */
window.arcCast=function(id,k,sel){const A=aW(id);const card=arcOffer(id).find(x=>x.k===k);if(!A||!card)return;const C=ARC_CAST[k];
 sel=Object.assign({b:card.b,c:card.c},window.__arcSel&&window.__arcSel.k===k&&window.__arcSel.id===id?window.__arcSel:{},sel||{});window.__arcSel=Object.assign({id,k},sel);
 const o=aPrev(id,k,Object.assign({},card,sel));const sid=arcStoryPick(k,id,null,o.b);const D=aDK(k,null,sid);const n=aStopN(D,id,o);const c=aCost(k,id,o);const sl=sid&&(ARC_STORY[k]||[]).find(y=>y.id===sid);
 const row=(r,w)=>`<button class="arccast ${sel[r]===w.id?'on':''}" onclick="arcCast('${id}','${k}',{${r}:'${w.id}'})"><b>${esc(w.name)}</b><small>${Math.round(w.pop)} pop · ${w.al==='h'?'heel':'face'}${typeof fgTag==='function'?' '+fgTag(w):''}</small></button>`;
 const roles=C?['b','c'].filter(r=>C[r]):[];
 openModal(`${aKick(D,k,null,`${esc(A.name)} · ${ARC_LANES[aStar(A)?'star':D.lane]}`)}<div class="ahd">${esc(sl?arcHead(Object.assign({a:id,k},o),sl):D.d)}</div><p class="muted adsc">${esc(arcWords(o,D.d))}</p>
 ${roles.map(r=>{const l=arcCastList(A,k,r,r==='c'?[sel.b]:[],Object.assign({},card,sel));return `<div class="asec">${esc(arcWords(o,C[r].lab))}</div><div class="arccastl">${l.map(w=>row(r,w)).join('')}</div>`}).join('')}
 <div class="asec">The road · ${n} stop${n>1?'s':''} in ${ARC_WEEKS} weeks · payoff by ${(()=>{const e=aPPVEnd(D,AW()+Math.max(n+ARC_SLACK,ARC_WEEKS+1));const pv=aNeedsPPV(D)?aPPVAt(e):'';return pv?`${pv}, week ${aSWk(e)}`:`week ${aSWk(e)}`})()}</div>${arcRoad(D,o,n,0,'',aPayTxt(D,o,sl),id)}
 <div class="asec">The reward</div>${arcReward(D,A,o)}
 ${ARCS[k]&&ARCS[k].offTV?`<div class="aleft bad">🩹 Assigning this takes ${esc(A.name)} off TV right away: an injury angle keeps ${aGen('{A:them}',sexOf(A))} off your shows for ${ARCS[k].offTV} weeks (back for week ${S.week+ARCS[k].offTV}).</div>`:''}
 ${aFull()?`<button class="btn" disabled>Both arc slots are busy</button>`:`<button class="btn" ${S.money.p<c?'disabled':''} onclick="window.__arcSel=null;arcStart('${id}','${k}',{b:'${sel.b||''}',c:'${sel.c||''}'})">Assign this arc · ${money(c)}</button>`}<button class="btn sec" onclick="window.__arcSel=null;arcOpen('${id}')">Back</button>`)};
window.arcOpen=arcOpen;
/* the Arcs tab */
/* the Arcs tab: Active (what's running) and Potential (who has a story ready), each led by the wrestler's card */
let ARC_TABV='';window.arcTabV=function(v){ARC_TABV=v;render()};
const aMini=(id,sm)=>{const w=aW(id);return w&&typeof tcCard==='function'?`<span class="acard${sm===2?' xs':sm?' sm':''}">${tcCard(w,{noWear:true,nofg:!!sm})}${sm===1?`<i>${esc(w.name)}</i>`:''}</span>`:''};
function arcActHtml(a){const D=aD(a);const A=aW(a.a);const pay=a.stage==='pay';const cast=[a.b,a.c].filter(id=>id&&aW(id));
 return `<button class="aact" onclick="arcOpen('${a.a}')"><div class="acol">${aMini(a.a)}${cast.length?`<div class="awith${cast.length>1?' two':''}"><small>with</small>${cast.map(id=>aMini(id,1)).join('')}</div>`:''}</div>
 <div class="abody">${aKick(D,a.k,a.v,`${ARC_LANES[a.star?'star':D.lane]}`)}<div class="ahd sm">${esc(arcHead(a)||D.d)}</div>${arcTrack(a.need,a.have,a.stage)}
 <div class="anx"><span>${pay?'★ Payoff':`Stop ${a.have+1} of ${a.need}`}: ${aMark(esc(arcNow(a).replace(/^Payoff: /,'').replace(/Next: /,'')))}</span></div><div class="aleft2 ${a.end-AW()<1?'bad':''}">${arcLeft(a).replace(/<[^>]+>/g,'')}</div></div></button>`}
window.arcsView=function(){const l=arcList().filter(a=>aMine(a.a)&&!a.done);
 const head=typeof pageHead==='function'?pageHead('Storylines','Arcs',''):'';
 if(S.phase!=='season')return head+`<div class="card"><div class="muted">Arcs start once the season is under way.</div></div>`;
 const open=ARC_SLOTS-l.length;
 const busy=id=>arcList().concat(arcHeld()).some(a=>!a.done&&(a.a===id||a.b===id||a.c===id));
 const ready=ownList('p').filter(w=>!w.retd&&!busy(w.id)&&(!arcCanStart(w.id)||aFull())).map(w=>({w,o:arcOffer(w.id)})).filter(x=>x.o.length).sort((x,y)=>y.w.pop-x.w.pop);
 /* with nothing running, the tab opens on Potential (until you pick a view yourself) */
 const v=ARC_TABV?(ARC_TABV==='pot'?'pot':'act'):(!l.length&&open>0&&ready.length?'pot':'act');
 const why=l.length?'':`<div class="card arcwhy"><b>Arcs build wrestlers up.</b> <span class="muted">Book a few stops on TV, then the payoff: popularity, fans and a lasting change (a turn, a trait, a new team).</span></div>`;
 const seg=`<div class="aseg"><button class="${v==='act'?'on':''}" onclick="arcTabV('act')">Active <b>${l.length}/${ARC_SLOTS}</b></button><button class="${v==='pot'?'on':''}" onclick="arcTabV('pot')">Potential <b>${ready.length}</b></button></div>`;
 const news_=(S.arcNews||[]).filter(n=>AW()-n.w<=1);
 /* the Ace's own third slot (ace.js) */
 const ace=typeof aceSlotHtml==='function'?aceSlotHtml(v==='act'):'';let body;
 if(v==='act'){
  body=`<div class="card arcsrun">${l.map(arcActHtml).join('')}${open>0?Array(open).fill(`<button class="aslot" onclick="arcTabV('pot')">Open slot · <b>pick a potential arc</b></button>`).join(''):''}</div>`+ace
   +(arcHeld().length?`<div class="card arcstrip"><div class="h small" style="margin:0">⏸️ On hold</div>${arcHeldRows()}</div>`:'')
   +(news_.length?`<div class="card">${news_.map(n=>`<div class="muted tiny">${esc(n.t)}</div>`).join('')}</div>`:'');
 }else{
  const ks=Object.keys(ARCS);const used=ks.filter(k=>arcRan(k)&&!arcRunningK(k)),gate=ks.filter(k=>!arcOpenK(k));
  const li=(k,t)=>`<div class="arcb"><span>${ARCS[k].i} ${esc(ARCS[k].n)}</span>${t?`<small>${esc(t)}</small>`:''}</div>`;
  const more=used.length||gate.length?`<div class="card"><details class="arcbd"><summary>${used.length} run this year · ${gate.length} waiting for year 2</summary>${used.length?`<div class="arcbh">Every storyline run this year · back next year</div>${used.map(k=>li(k,'')).join('')}`:''}${gate.length?`<div class="arcbh">Waiting for year 2</div>${gate.map(k=>li(k,arcLockTxt(k))).join('')}`:''}</details></div>`:'';
  body=(ready.length?`<div class="card">${arcRecHtml(ready)}</div>`:'')+`<div class="card arcsav">
  ${ready.length?arcPotGroups(ready):'<div class="muted">No story fits anyone right now. New arcs come after the next PPV.</div>'}</div>`+more;
 }
 return head+seg+(v==='act'?'':ace)+why+body};
/* v435: Potential, by arc. Each arc once, with the wrestlers who could run it as small cards; tap it to see each one's story */
let ARC_POTK=null;window.arcPotK=function(k){ARC_POTK=ARC_POTK===k?null:k;render()};
const AGP={they:['he','she','your wrestler','he or she'],them:['him','her','them'],their:['his','her','their'],theirs:['his','hers','theirs'],themself:['himself','herself','themself'],themselves:['himself','herself','themselves'],"they're":["he's","she's","they're"],"they've":["he's","she's","they've"],"they'll":["he'll","she'll","they'll"],"they'd":["he'd","she'd","they'd"]};
/* a line with no one cast yet: the wrestler is "your wrestler" (he / she when the whole group is one or the other, they otherwise), the rest are someone */
/* "they" for a mixed group: verbs after it agree ("until they finally smile", "they've been", "they're back") */
const AG_MOD=/^(can|cannot|can't|must|will|won't|would|could|should|might|may|did|didn't)$/i,AG_PP=/^(been|wronged|got|gotten|done|had|seen|lost|won|become|gone)$/i;
function agVerb(v){if(AG_MOD.test(v))return v;const m={has:'have',is:'are',was:'were',does:'do',doesn:'don'}[v.toLowerCase()];if(m)return m;
 if(/[^aeiou]ies$/.test(v))return v.slice(0,-3)+'y';if(/(ss|sh|ch|x|z|o)es$/.test(v))return v.slice(0,-2);if(/[^su]s$/.test(v))return v.slice(0,-1);return v}

function aGen(t,g){const x=g==='M'?0:g==='F'?1:2;let r=String(t||'');
 if(x===2)r=r.replace(/\{A:(T|t)hey\}'s (\w+)/g,(m,c,w)=>`${c}hey${AG_PP.test(w)?"'ve":"'re"} ${w}`).replace(/\{A:(T|t)hey\} ((?:\w+ly |not )?)(\w+)/g,(m,c,adv,v)=>`${c}hey ${adv}${agVerb(v)}`);
 r=r.replace(/\{([ABC]):([A-Za-z']+)\}/g,(m,k,wd)=>{const lw=wd.toLowerCase();const f=AGP[lw];const v=f?(k==='A'?(x===2&&lw==='they'?'they':f[x]):f[2]==='your wrestler'?'they':f[2]):lw;return wd[0]!==lw[0]?v[0].toUpperCase()+v.slice(1):v})
  .replace(/\{A\}/g,'your wrestler').replace(/\{B\}/g,'someone').replace(/\{C\}/g,'someone else').replace(/\{F2\}/g,'another faction').replace(/\{F\}/g,'a faction').replace(/\{G\}/g,'another crowd').replace(/\{T\}/g,'a new trait').replace(/\{S\} match/g,'one kind of match').replace(/\{S\}/g,'one kind of');
 return r.charAt(0).toUpperCase()+r.slice(1)}
/* v440: Potential, cleaner. Compact rows (name, a two-line hook, price, a few faces); tap one open for its stories, road and wrestlers */
let ARC_PF='all';window.arcPotF=function(f){ARC_PF=f;ARC_POTK=null;render()};
const aFaces=(l,n)=>`<span class="apfc">${l.slice(0,n).map(e=>typeof face==='function'?face(e.w):'').join('')}${l.length>n?`<b class="apmore">+${l.length-n}</b>`:''}</span>`;
/* a storyline named after its arc says it once */
const aSame=(a,b)=>{const c=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');return c(a)===c(b)};
const aPrice=cs=>{const lo=Math.min(...cs),hi=Math.max(...cs);return lo===hi?money(lo):money(lo)+'–'+money(hi)};
function arcPotGroups(ready){const G={};ready.forEach(({w,o})=>o.forEach(x=>{(G[x.k]=G[x.k]||[]).push({w,x,sid:arcStoryPick(x.k,w.id,null,x.b),c:aCost(x.k,w.id,x)})}));
 const cash=(S.money&&S.money.p)||0;const f=ARC_PF;
 if(f==='cash')for(const k in G){G[k]=G[k].filter(e=>e.c<=cash);if(!G[k].length)delete G[k]}
 const ord={mic:0,ring:1,trait:2,star:3};let ks=Object.keys(G).filter(k=>f==='all'||f==='cash'||ARCS[k].lane===f).sort((p,q)=>(ord[ARCS[p].lane]-ord[ARCS[q].lane])||(G[q].length-G[p].length)||ARCS[p].n.localeCompare(ARCS[q].n));
 const lanes=['mic','ring','trait','star'].filter(x=>Object.keys(G).some(k=>ARCS[k].lane===x));
 const chip=(v,t)=>`<button class="${f===v?'on':''}" onclick="arcPotF('${v}')">${t}</button>`;
 let h=`<div class="apchips">${chip('all','All')}${lanes.map(x=>chip(x,ARC_LANES[x].replace(/ or popularity/,''))).join('')}${chip('cash','💰 Affordable')}</div>`;
 if(!ks.length)return h+`<div class="muted" style="padding:10px 0">${f==='cash'?`Nothing fits the ${money(cash)} in the bank right now.`:'Nothing in this lane right now.'}</div>`;
 let lane=null;const heads=f==='all'||f==='cash';
 ks.forEach(k=>{const D=aDK(k);const l=G[k];const open=ARC_POTK===k;
  const SG=[];l.forEach(e=>{let g=SG.find(y=>y.sid===e.sid);if(!g)SG.push(g={sid:e.sid,l:[]});g.l.push(e)});
  const gOf=L=>L.every(e=>sexOf(e.w)==='M')?'M':L.every(e=>sexOf(e.w)==='F')?'F':null;
  const so=sid=>(ARC_STORY[k]||[]).find(y=>y.id===sid);
  const head=sid=>{const x=so(sid);return x?x.gen||x.head:D.d};
  const hook=()=>{const hs=[...new Set(SG.map(g=>so(g.sid)&&so(g.sid).hook).filter(Boolean))];return hs.length===SG.length?hs.join(' · '):D.hook||(SG.length===1?head(SG[0].sid):D.d)};
  if(heads&&D.lane!==lane){lane=D.lane;h+=`<div class="asec apsec">${ARC_LANES[lane]}</div>`}
  h+=`<div class="apg${open?' on':''}"><button class="apgh" onclick="arcPotK('${k}')"><div class="apgm"><div class="apgn">${D.i} ${esc(aName(k))}</div>
   ${(h=>aSame(h,aName(k))?'':`<div class="aphk">${esc(h)}</div>`)(aGen(hook(),gOf(l)))}<small class="appr">${aPrice(l.map(e=>e.c))}</small></div><div class="apgr">${aFaces(l,3)}<i>${open?'▴':'▾'}</i></div></button>`;
  if(open)h+=`<div class="apgl">${SG.map(g=>{const DS=aDK(k,null,g.sid);const n=aStopN(DS,g.l[0].w.id,g.l[0].x);
    return `<div class="apst">${esc(aGen(head(g.sid),gOf(g.l)))}</div><div class="apgt">${arcTrack(n,0,'build')}<small>${n} stop${n>1?'s':''}, then the payoff · tap a wrestler</small></div>
    <div class="apgw">${g.l.map(({w,c})=>{const fit=arcFitKnown(w)&&arcFitOf(w)===k;return `<button class="apw2${c>cash?' dim':''}" onclick="arcCast('${w.id}','${k}')">${aMini(w.id)}<i class="apc">${money(c)}</i>${fit?'<i class="gold">✨ Made for this</i>':''}</button>`}).join('')}</div>`}).join('')}
   <button class="apgx" onclick="arcPotK('${k}')">Close ▴</button></div>`;
  h+='</div>'});return h}
/* v440: this week's pitches. Three wrestler + arc picks, each with the reason it's there; set on Monday, not on every look.
   Leans on need (a contract running out, a breakout window, sitting at home, sinking morale), never on hidden "made for" arcs */
const ARC_REC_N=3,ARC_REC_CON=8,ARC_REC_BRK=70,ARC_REC_LAST={shoot:1};
/* the fewest weeks an arc can take: a stop a week, then the payoff (with the storyline's own stops) */
function aRecWeeks(k,id,x){return aStopN(aDK(k,null,arcStoryPick(k,id,null,x.b)),id,x)+1}
function arcRecWhy(w,o){const p=w.pop||0;if(p>=ARC_STAR)return null;const ran=(S.arcLog||[]).some(e=>e.s===S.season&&(e.a===w.id||e.bb===w.id));
 const con=w.con!=null?w.con:99;if(con<=ARC_REC_CON&&o.some(x=>aRecWeeks(x.k,w.id,x)<=con))return {t:'Contract ending',v:100,con};
 if(p>=ARC_REC_BRK&&!ran)return {t:'Ready to break out',v:80};
 if((w.idle||0)>=2)return {t:'Off TV lately',v:60+(ARC_REC_BRK-p)/2};
 if((w.mor!=null?w.mor:70)<50)return {t:'Morale slipping',v:55+(ARC_REC_BRK-p)/2};
 if(p<60&&!ran)return {t:'Room to grow',v:30+(60-p)};return null}
function arcRecLand(k,id,x,max){const D=aDK(k,null,arcStoryPick(k,id,null,x.b));const n=aStopN(D,id,x);const lo=n,hi=Math.min(max!=null?max:99,Math.max(n+ARC_SLACK,ARC_WEEKS+1));for(let i=lo;i<=hi;i++){const pv=aPPVAt(AW()+i);if(pv)return pv}return null}
function arcRecs(ready){const wk=AW();const cash=()=>(S.money&&S.money.p)||0;const ok=e=>{const w=aW(e.id);if(!w||w.own!=='p'||w.retd||arcIn(w.id)||arcCanStart(w.id))return false;const x=arcOffer(w.id).find(y=>y.k===e.k);return !!x&&aCost(e.k,w.id,x)<=cash()};
 if(S.arcRec&&S.arcRec.w===wk)return S.arcRec.l.filter(ok);
 const r=seeded((S.seed||'')+'|arcrec|'+wk);const out=[],usedK=new Set(),usedW=new Set(),usedT=new Set();
 const cand=ready.map(({w,o})=>({w,o,why:arcRecWhy(w,o)})).filter(c=>c.why).map(c=>Object.assign(c,{j:r()})).sort((p,q)=>q.why.v-p.why.v||p.j-q.j);
 const take=c=>{if(out.length>=ARC_REC_N||usedW.has(c.w.id))return;const l=c.o.filter(x=>!usedK.has(x.k)&&(c.why.con==null||aRecWeeks(x.k,c.w.id,x)<=c.why.con)&&aCost(x.k,c.w.id,x)<=cash()).map(x=>({x,s:(c.why.con!=null&&ARC_REC_LAST[x.k]?4:0)+(arcRecLand(x.k,c.w.id,x,c.why.con)?2:0)+r()})).sort((p,q)=>q.s-p.s);if(!l.length)return;
  const x=l[0].x;usedK.add(x.k);usedW.add(c.w.id);usedT.add(c.why.t);out.push({id:c.w.id,k:x.k,t:c.why.t,ppv:arcRecLand(x.k,c.w.id,x,c.why.con)})};
 /* one of each reason first, so the three pitches cover different needs; then the strongest of the rest */
 cand.forEach(c=>{if(!usedT.has(c.why.t))take(c)});cand.forEach(take);
 S.arcRec={w:wk,l:out};return out}
function arcRecHtml(ready){if(aFull())return `<div class="arec1">⭐ This week's pitches · <b>both arc slots in use</b></div>`;
 const l=arcRecs(ready);if(!l.length)return '';
 return `<div class="arec"><div class="arech">⭐ This week's pitches</div>${l.map(e=>{const w=aW(e.id);const x=arcOffer(e.id).find(y=>y.k===e.k);const D=aDK(e.k);
  return `<button class="arr" onclick="arcCast('${e.id}','${e.k}')">${typeof face==='function'?face(w):''}<span class="arrt"><b>${esc(w.name)}</b><span>${D.i} ${esc(aName(e.k))}${(()=>{const so=(ARC_STORY[e.k]||[]).find(y=>y.id===arcStoryPick(e.k,e.id,null,x&&x.b));return so&&so.hook&&!aSame(so.hook,aName(e.k))?`<i>${esc(so.hook)}</i>`:''})()}</span><span class="arrw"><em>${esc(e.t)}</em>${e.ppv?`<small>Pays off at ${esc(e.ppv)}</small>`:''}</span></span><span class="arrp">${money(aCost(e.k,e.id,x))}<i>›</i></span></button>`}).join('')}</div>`}
/* the Office keeps a pointer; the arcs live on their own tab */
{const st=document.createElement('style');st.textContent=`
.akick{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-family:'BC','Barlow Condensed',sans-serif;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:.06em;color:var(--gold2);font-size:14px}
.akick small{color:rgba(255,255,255,.55);font-size:12px;font-style:normal;font-weight:700;text-align:right}
.ahd,.apst,.aphk,.arrt>span i{font:700 20px/1.4 'BC','Barlow Condensed',sans-serif;letter-spacing:normal;text-transform:none;overflow-wrap:anywhere;color:#fff}
.ahd{margin:8px 0}
.ahd.sm{margin:4px 0 8px}.adsc{margin:0 0 8px}
.atrk{display:flex;align-items:center;margin:10px 4px 6px}
.atn{width:16px;height:16px;flex:none;transform:rotate(45deg);border:2px solid rgba(255,255,255,.28);display:grid;place-items:center;background:#141418}
.atn span{transform:rotate(-45deg);font:800 10px/1 'Barlow',sans-serif;color:rgba(255,255,255,.55)}
.atn.on{background:var(--gold);border-color:var(--gold)}.atn.on span{color:#111}
.atn.now{border-color:var(--gold2)}.atn.now span{color:var(--gold2)}
.arcl{flex:1;height:2px;background:rgba(255,255,255,.16);margin:0 3px;min-width:10px}.arcl.on{background:var(--gold)}
.atp{flex:none;font-size:22px;line-height:1;color:rgba(255,255,255,.25);font-style:normal}.atp.now{color:var(--gold2)}.atp.on{color:var(--gold)}
.anx{display:flex;justify-content:space-between;gap:10px;font-size:13px;color:rgba(255,255,255,.6)}.anx b{white-space:nowrap;color:rgba(255,255,255,.8)}
.twarc{display:none;margin:8px 0 2px;padding:8px 10px 9px;background:#0f0f12;border-left:3px solid var(--gold);text-align:left}
.twh.nt .twarc{display:block;animation:twarcIn .5s ease-out both}.twarc .atrk{margin:8px 2px 6px}
.twarc .atn.new{animation:twarcPop .7s .35s ease-out both}.twarc .twak{font:800 italic 12px/1.2 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--gold2)}
.twarc .twah{font-size:13px;line-height:1.3;color:#fff;margin-top:3px}.twarc .twaw{font-size:13px;line-height:1.35;color:rgba(255,255,255,.75);animation:twarcIn .5s .6s ease-out both}.twarc .twaw b{color:#fff}.twarc .twag{color:var(--gold2)}
@keyframes twarcIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}@keyframes twarcPop{0%{transform:rotate(45deg) scale(.6);filter:brightness(2.2)}60%{transform:rotate(45deg) scale(1.35)}100%{transform:rotate(45deg)}}
.arcstrip .astrip{border-top:1px solid rgba(255,255,255,.08)}.arcstrip .astrip:first-of-type{border-top:0}.arcstrip .astrip .arun{border-top:0;padding-bottom:4px}.arcstrip .asdue{font-size:12px;color:rgba(255,255,255,.5);padding-bottom:10px}.arcstrip .asdue.bad{color:var(--bad,#e66)}
.arun{padding:12px 0;border-top:1px solid rgba(255,255,255,.08);cursor:pointer}.arun:first-of-type{border-top:0}
.aslot{padding:14px;margin-top:8px;border:1px dashed rgba(255,255,255,.18);color:rgba(255,255,255,.45);text-align:center;font-size:13px}
#modal .arct{display:block;width:100%;text-align:left;padding:12px 14px 10px;margin:0 0 10px;background:rgba(255,255,255,.04);border:0;border-left:3px solid var(--gold);color:inherit}
#modal .arct:active{background:rgba(255,255,255,.08)}
.asec{margin:16px 0 6px;padding-bottom:4px;border-bottom:2px solid rgba(207,171,85,.5);font-family:'BC','Barlow Condensed',sans-serif;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:.06em;color:var(--gold2);font-size:15px}
.aroad{position:relative;margin:4px 0}.aroad:before{content:"";position:absolute;left:10px;top:16px;bottom:16px;width:2px;background:rgba(255,255,255,.14)}
.ars{display:flex;gap:14px;padding:7px 0;position:relative}
.arn{width:20px;height:20px;flex:none;margin-top:2px;transform:rotate(45deg);border:2px solid rgba(255,255,255,.3);background:#17171b;display:grid;place-items:center}
.arn span{transform:rotate(-45deg);font:800 11px/1 'Barlow',sans-serif;color:rgba(255,255,255,.6)}
.ars.on .arn{background:var(--gold);border-color:var(--gold)}.ars.on .arn span{color:#111}.ars.on .art{opacity:.55}
.ars.now .arn{border-color:var(--gold2)}.ars.now .arn span{color:var(--gold2)}
.ars.pay .arn{transform:none;border:0;background:#17171b;width:20px}.ars.pay .arn span{transform:none;font-size:20px;color:rgba(255,255,255,.35)}.ars.pay.now .arn{box-shadow:none}.ars.pay.now .arn span{color:var(--gold2)}
.arh{font-weight:800;font-size:14px;text-transform:uppercase;letter-spacing:.05em;color:#fff}.arh em{font-style:normal;color:#111;background:var(--gold2);padding:0 5px;margin-left:4px;font-size:11px}
.ard{font-size:14px;color:rgba(255,255,255,.7);margin-top:1px}.arq{color:var(--gold2)!important;font-weight:700}
.arwd{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 6px}.argt{padding:4px 9px;border:1px solid rgba(207,171,85,.7);color:var(--gold2);font-weight:800;font-size:12px;text-transform:uppercase;letter-spacing:.05em;background:rgba(207,171,85,.08)}
.aleft{margin:14px 0 8px;font-size:13px;color:rgba(255,255,255,.6)}.aleft.bad{color:#ff8a7a}
.arw{display:block;width:100%;text-align:left;background:none;border:0;border-top:1px solid rgba(255,255,255,.08);padding:10px 0;color:inherit;cursor:pointer}.arw:first-of-type{border-top:0}
.arwn{display:flex;justify-content:space-between;align-items:baseline}.arwn b{font-size:16px}.arwn small{color:rgba(255,255,255,.5)}
.arwl{display:flex;flex-direction:column;gap:3px;margin-top:5px}.arwl span{font-size:13.5px;font-style:italic;color:rgba(255,255,255,.75);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

.aseg{display:flex;margin:0 0 12px;border:1px solid rgba(207,171,85,.45)}.aseg button{flex:1;padding:10px 0;background:none;border:0;color:rgba(255,255,255,.6);font:800 italic 16px/1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.06em;cursor:pointer}
.aseg button b{margin-left:4px;color:rgba(255,255,255,.45)}.aseg button.on{background:var(--gold);color:#111}.aseg button.on b{color:#111}
.aact,.apa,.aslot{font-family:inherit}.aact{display:flex;gap:12px;width:100%;text-align:left;background:none;border:0;border-top:1px solid rgba(255,255,255,.08);padding:12px 0;color:inherit;cursor:pointer}.aact:first-child{border-top:0;padding-top:2px}
.acol{flex:none;display:flex;flex-direction:column;align-items:center;gap:6px}.abody{flex:1;min-width:0}
.acard{display:block;flex:none;pointer-events:none}.acard .tkc{--w:78px}.acard.sm{width:64px;text-align:center}.acard.sm .tkc{--w:52px;margin:0 auto}.acard.sm .tkc .tcb{display:none}.acard.sm i{display:block;margin-top:3px;font:700 11px/1.15 'Barlow',sans-serif;font-style:normal;color:rgba(255,255,255,.8)}
.awith{display:flex;flex-wrap:wrap;justify-content:center;gap:3px;width:84px}.awith small{width:100%;text-align:center}.awith.two .acard.sm{width:40px}.awith.two .acard.sm .tkc{--w:38px}.awith.two .acard.sm i{font-size:9.5px}.awith small{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.45)}
.aleft2{margin-top:4px;font-weight:800;font-size:13px;color:rgba(255,255,255,.8)}.aleft2.bad{color:#ff8a7a}
.aslot{display:block;width:100%;background:none;cursor:pointer}.aslot b{color:var(--gold2)}
.abusy{padding:8px 10px;margin-bottom:10px;border-left:3px solid var(--gold);background:rgba(207,171,85,.08);font-size:13px;color:rgba(255,255,255,.75)}
.apot{display:flex;gap:12px;padding:12px 0;border-top:1px solid rgba(255,255,255,.08)}.apot:first-of-type{border-top:0}
.apot .acard .tkc{--w:72px}.apl{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.apa{display:flex;gap:8px;align-items:flex-start;width:100%;text-align:left;background:rgba(255,255,255,.04);border:0;border-left:3px solid rgba(207,171,85,.7);padding:6px 8px;color:inherit;cursor:pointer}
.apa:active{background:rgba(255,255,255,.09)}.api{flex:none;font-size:15px;line-height:1.3}
.apt{min-width:0;font:700 italic 14px/1.2 'Barlow',sans-serif;color:#fff;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.apgs{margin:4px 0 10px}.apgs2{margin:10px 0 2px;font-size:17px}
.apgt{display:flex;flex-direction:column;gap:2px;margin:2px 0 8px}.apgt .atrk{margin:6px 2px 2px;max-width:260px}.apgt small{font-size:12px;color:rgba(255,255,255,.55)}
.apgw{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:10px 8px;margin-bottom:6px}
.apw2{display:flex;flex-direction:column;align-items:center;gap:4px;background:none;border:0;padding:0;color:inherit;cursor:pointer;font-family:inherit}
.apw2 .acard .tkc{--w:72px}.apw2 i{font:700 12px/1.15 'Barlow',sans-serif;font-style:normal;color:rgba(255,255,255,.85);text-align:center}
.apgx{display:block;width:100%;margin-top:6px;padding:8px 0;background:none;border:0;border-top:1px solid rgba(255,255,255,.08);color:rgba(255,255,255,.55);font:800 italic 13px/1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.06em;cursor:pointer}
.apsec{margin:14px 0 4px}.apsec:first-child{margin-top:0}
.apg{border-top:1px solid rgba(255,255,255,.08)}.apg+.apsec{margin-top:18px}
.apgh{display:block;width:100%;text-align:left;background:none;border:0;border-left:3px solid rgba(207,171,85,.7);padding:10px 10px 10px 12px;color:inherit;cursor:pointer;font-family:inherit}
.apg.on .apgh{background:rgba(207,171,85,.08);border-left-color:var(--gold)}.apgh:active{background:rgba(255,255,255,.06)}
.apgd{font-size:13.5px;color:rgba(255,255,255,.7);margin:3px 0 8px}
.apgf{display:flex;align-items:center;justify-content:space-between;gap:8px}.apgf small{font-size:12px;font-weight:700;color:rgba(255,255,255,.6);white-space:nowrap}.apgf small b{color:var(--gold2);margin-left:2px}
.apfc{display:flex;align-items:center;gap:4px;min-width:0}.acard.xs .tkc{--w:34px}.acard.xs .tkc .tcb{display:none}.apmore{font:800 12px 'Barlow',sans-serif;color:rgba(255,255,255,.55);margin-left:2px}
.apgl{padding:2px 0 8px 12px;border-left:3px solid var(--gold);background:rgba(207,171,85,.04)}
.apw{display:flex;gap:10px;align-items:center;width:100%;text-align:left;background:none;border:0;border-top:1px solid rgba(255,255,255,.07);padding:10px 10px 10px 0;color:inherit;cursor:pointer;font-family:inherit}.apw:first-child{border-top:0}
.apw .acard .tkc{--w:60px}.apwt{flex:1;min-width:0}.apwt small{display:block;font:800 italic 12px/1.2 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.06em;color:rgba(255,255,255,.6)}
.apwt>b{display:block;font:700 italic 15px/1.2 'Barlow',sans-serif;color:#fff;margin-top:2px}.apwt .atrk{margin:8px 2px 0}.apw>i{font-style:normal;color:var(--gold2);font-size:20px}
.apt small{display:block;font:800 italic 11px/1.2 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--gold2);margin-bottom:2px}

.apchips{display:flex;gap:6px;overflow-x:auto;margin:0 0 6px;padding-bottom:2px;scrollbar-width:none}.apchips::-webkit-scrollbar{display:none}
.apchips button{flex:none;padding:7px 11px;background:none;border:1px solid rgba(255,255,255,.18);color:rgba(255,255,255,.7);font:800 italic 13px/1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.05em;cursor:pointer;white-space:nowrap}
.apchips button.on{background:var(--gold);border-color:var(--gold);color:#111}
.apgh{display:flex;align-items:center;gap:10px;padding:9px 8px 9px 12px}
.apgm{flex:1;min-width:0}.apgn{font:800 italic 15px/1.15 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.05em;color:var(--gold2)}
.apgn em{font-style:normal;font-weight:700;font-size:11px;letter-spacing:.06em;color:rgba(255,255,255,.5);margin-left:4px}
.aphk{margin-top:3px}
.arrt>span i{display:block}
.apgr{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:5px}.apgr small{font:700 12px/1 'Barlow',sans-serif;color:rgba(255,255,255,.55);white-space:nowrap}.apgr>i{display:none}
.apfc .fav{width:36px;height:46px;margin:0 0 0 3px}html.tcards.lk-hy .apfc .fav{width:36px;height:50px}html.tcards.lk-hy .arr .fav{width:50px;height:70px}.appr{display:block;margin-top:4px;font:700 12px/1 'Barlow',sans-serif;color:rgba(255,255,255,.55)}
@media (min-width:1100px){.arec{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));column-gap:28px}.arech{grid-column:1/-1}.arec .arr{border-top:0}.apg:not(.on){display:flex;align-self:stretch}}.apfc .fav:first-child{margin-left:0}
.apfc{display:flex;align-items:center}.apmore{font:800 11px 'Barlow',sans-serif;color:rgba(255,255,255,.55);margin-left:4px}
.apst{margin:10px 0 2px}
.apw2 .apc{font:700 11px/1 'Barlow',sans-serif;color:rgba(255,255,255,.55);font-style:normal}.apw2.dim{opacity:.45}
.arech{font:800 italic 15px/1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--gold2);margin-bottom:4px}
.arec1{font:800 italic 14px/1.2 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.05em;color:rgba(255,255,255,.55)}.arec1 b{color:rgba(255,255,255,.8)}
.arr{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:none;border:0;border-top:1px solid rgba(255,255,255,.08);padding:9px 0;color:inherit;cursor:pointer;font-family:inherit}.arr:first-of-type{border-top:0}
.arr .fav{width:40px;height:48px;margin:0}
.arrt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.arrt>b{font:700 15px/1.15 'Barlow',sans-serif;color:#fff}.arrt>span{font:600 13px/1.2 'Barlow',sans-serif;color:rgba(255,255,255,.75)}
.arrw{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:2px}.arrw em{font:800 11px/1 'Barlow',sans-serif;font-style:normal;text-transform:uppercase;letter-spacing:.05em;color:var(--gold2);border:1px solid rgba(207,171,85,.7);padding:3px 6px;background:rgba(207,171,85,.08)}
.arrw small{font-size:11.5px;color:rgba(255,255,255,.5)}
.arrp{flex:none;font:700 13px/1 'Barlow',sans-serif;color:rgba(255,255,255,.7);display:flex;align-items:center;gap:6px}.arrp i{font-style:normal;color:var(--gold2);font-size:20px}
`;document.head.appendChild(st)}

/* ---- the Book screen checklist: each arc's next step ---- */
if(typeof attnItems==='function'){hookStep('attnItems','arcs.js',{around(_ai,...args){const out=_ai.apply(this,args);try{if(!S||S.phase!=='season')return out;const c=(S.card&&S.card.p)||[];
 arcList().filter(a=>aMine(a.a)&&!a.done).forEach(a=>{const D=aD(a);const A=aW(a.a);if(A.inj)return;const pay=arcPayableNow(a);if(a.stage==='pay'&&(!pay||D.autoPay))return;
  const left=a.end-AW()+1;const ids=[a.a,a.b,a.c].filter(Boolean);
  const {on,reset}=arcCardCheck(a,c),risk=arcRisk(a,D,left,on,reset);
  out.push({id:'arc'+a.id,g:risk||left<=1?'must':'chance',i:D.i,h:`${A.name} · ${D.n}: ${pay?'the payoff':`step ${a.have+1} of ${a.need}`}`,d:`${pay?aPayTxt(D,a,arcStoryOf(a)):aStopWords(a,D,a.have,v=>` (${v}★+)`)}. ${left<=1?`Last week — miss it and ${aPr(A,"they're")} let down.`:`${left} weeks left.`}`,
   s:risk?['b',risk]:D.offShow&&!pay?(on?['ok','Off TV or losing a squash']:['w','Keep them off TV or book a squash loss']):on?['ok','On the card']:['w','Not on the card'],a:on||D.offShow&&!pay||reset?null:['Book it',`arcBook('${a.a}')`,risk?1:0],gate:!!risk,who:ids,where:`📖 ${aPr(A,'Their')} arc`,
   chip:i=>{const d=c[i]&&c[i].d;if(!d)return null;const ws=c[i].k==='match'?d.sides.flat():[d.a,d.b];if(!ws.includes(a.a))return null;const w=arcWants(i,d).find(x=>x.a===a);return !w?null:w.met?['ok',pay?`${D.n}: the payoff`:`${D.n}: step ${a.have+1}`]:(l=>['w',`${l.who} ${l.t}`])(arcWantLine(w,d))}})})}catch(e){console.warn('arc checklist',e)}return out}});window.attnItems=attnItems}

/* ---- old saves: the Performance Center closes; nobody's mid-arc ---- */
function arcMigrate(st){if(!st)return;if(!Array.isArray(st.arcHeld))st.arcHeld=[];if(!Array.isArray(st.arcs))st.arcs=[];if(Array.isArray(st.training)&&st.training.length)st.training=[];
 /* Finish the Story runs started under the old climb move to their own arc */
 st.arcs.concat(st.arcHeld).forEach(a=>{if(a.k!=='gauntlet'||a.sl!=='finish')return;a.k='finishstory';const u=(st.arcUsed||{})[st.season];if(u&&!a.done){const i=u.indexOf('gauntlet');if(i>=0)u[i]='finishstory'}});
 /* v649: arcs still building get the five-week build window */
 st.arcs.concat(st.arcHeld).forEach(a=>{if(a.done||a.start==null)return;if(a.payMin!=null){/* v649: no waiting for a fifth week */delete a.payMin;if(a.stage==='pay'&&a.payFrom>a.start+1&&a.payFrom>(a.lastStep||0)+1)a.payFrom=Math.max((a.lastStep||a.start)+1,a.start+1)}if(a.stage==='build')a.end=Math.max(a.end,a.start+ARC_WEEKS+1)});
 if(st.week)st.arcs.forEach(a=>{if(a.done)return;try{a.end=aPPVEnd(aD(a),a.end,st)}catch(e){console.warn('arc deadline',e)}})}
window.arcMigrate=arcMigrate;
/* ---- looks ---- */
{const st=document.createElement('style');st.textContent=`.arcrow{padding:6px 0;border-top:1px solid rgba(255,255,255,.08)}.arcrow:first-of-type{border-top:0}
.arcdots{white-space:nowrap;letter-spacing:2px}.ad{font-style:normal;color:rgba(255,255,255,.35)}.ad.on{color:var(--gold)}.ad.pay{margin-left:4px}.ad.pay.on{color:var(--gold);text-shadow:0 0 6px rgba(255,200,0,.5)}
.arcbig{font-size:26px;letter-spacing:6px;margin:6px 0 10px}.arcbd{margin-top:8px}.arcbd summary{cursor:pointer;color:var(--gold);font-weight:600}.arcbh{margin:8px 0 2px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:rgba(255,255,255,.5)}.arcb{display:flex;justify-content:space-between;gap:8px;padding:3px 0;font-size:14px}.arcb small{color:rgba(255,255,255,.55);text-align:right}#modal .choice.arcch{display:block}.pf-arc .pf-s{width:100%}.arcst{font-style:italic;color:var(--gold);margin:2px 0 6px}.arccastl{display:flex;flex-wrap:wrap;gap:6px}.arccast{display:flex;flex-direction:column;align-items:flex-start;padding:8px 10px;min-width:44%;flex:1 1 44%;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.15);color:inherit;text-align:left}.arccast small{opacity:.65;font-size:12px}.arccast.on{border-color:var(--gold);background:rgba(255,200,0,.12)}`;document.head.appendChild(st)}
/* v440: Roster's 📖 Arcs sort, the wrestler-first way in: who has stories ready, and a tap opens them */
window.rosterArcN=function(w){if(!w||w.own!=='p'||w.retd||arcIn(w.id))return arcOf(w.id)?-1:-2;return arcCanStart(w.id)&&!aFull()?0:arcOffer(w.id).length};
window.rosterArcTxt=function(w){if(arcHeldOf(w.id))return '⏸️ Arc on hold';const a=arcOf(w.id);if(a)return `📖 In ${aD(a).n}`;if(arcIn(w.id))return '📖 In a story';const n=rosterArcN(w);return n>0?`📖 ${n} arc${n>1?'s':''} ready`:'No arc fits yet'};
/* v441: a few-word hook per storyline, for the Potential rows and the pitches (the full headline shows once a row is open) */
const ARC_HOOK={cult:'Starting a cult',bastard:'Secret love child',fraud:'Fallen hero',father:'Finding father',toxic:'Toxic ex',
 'redemption/shoot':'Trial and rehab',home:'Burned-down home',absorb:'Aura absorbed',dream:'All a dream',shadow:'The shadow realm',mountain:'Wise old man',
 love:'Forbidden love',copy:'Copycat',bulk:'Bulking season',holy:'Holy war',social:'Trending',abuse:'Breaking point',corp:'Corporate sellout',power:'Power corrupts',
 run:'Run the gauntlet',watch:'Watch obsession',finish:'Finish the story',dog:'The dog incident',crimes:'Crime spree',custody:'Custody battle',hell:'Submission from hell',
 box:'The mystery box',tape:'Watching the tape',pinfall:'Never pinned again',violence:'Learning violence',stutter:'King of Speech',cultjoin:'Joining a cult',
 twins:'Long-lost twin',smile:'Lost smile',dirk:'Death of Dirk','hometown/proveit':'Hometown pressure',manifest:'Sudden powers',movie:'Movie star',nobody:'Open challenges',
 beautiful:'All styles beautiful',statusquo:'Style snob',mainstream:'Mainstream technical','hardcore/blood':'Taste of blood','team/blood':'Bloodbath brothers',high:'Jumps really high',
 catering:'Meat ban',demons:'Past demons',hangup:'One last squash',worthy:'A worthy fight',brigade:'Tribal brigade',fourth:'Burying you',move:'The forbidden move',
 married:'Double marriage',religion:'Found religion',haircut:'New haircut',souffle:'Apology soufflés',policy:'Life insurance',balloon:'The red balloon',taxidermy:'Taxidermy',ghosts:'Three ghosts'};
for(const k in ARC_STORY)(ARC_STORY[k]||[]).forEach(x=>{if(!x.hook)x.hook=ARC_HOOK[k+'/'+x.id]||ARC_HOOK[x.id]||''});
/* v442: each storyline's headline before anyone is cast: the other people are their role (a rival, their tag partner), not "someone" */
const ARC_GEN={bastard:'{A} is revealed to be the illegitimate child of a veteran on the roster',fraud:"{A}'s childhood hero is turning out to be a fraud",
 violence:'{A}, a sweet, lovable babyface, learns the ways of unsettling violence from a veteran to beat a foe far more dangerous',
 policy:'{A} secretly takes out a life insurance policy on {A:their} tag partner, then starts sabotaging their matches to collect',
 'reunion/toxic':'{A} leaves {A:their} terrible, toxic partner to be with an old flame',home:"{A} burns down a rival's childhood home after the rival threatened {A:their} baby",
 dog:"A rival cooked {A}'s dog and fed it to {A:them}. Now {A} will make the rival feel what a dog feels like",crimes:'Having discovered a taste for crime after accidentally shoplifting at a Kroger, {A} begins to commit crimes in the ring every week for weeks, successfully evading arrest until the promotion finally sends {A:their} rival to stop {A:them} in a Lights Out match',
 custody:"A bombshell: {A} is Dominik Mysterio's biological father, and must wrestle a rival for custody",absorb:"{A} absorbs a rival into {A:their} body and inherits the rival's aura",
 'join/love':'{A} falls in love with a member of a rival faction',cultjoin:'{A} joins a cult on the roster',copy:'{A} starts dressing exactly like a top star: the catchphrases, the moves, everything',
 holy:'A holy war breaks out between two factions',abuse:'{A} is fed up after weeks of torment from a heel leader, and finally turns on the leader in one glorious, cathartic moment',
 power:'{A} is corrupted by the power of the title and will do anything to keep it, until a challenger stops {A:them} at any cost',
 run:'In order to give an awful, despised foe the beating they so truly deserve, that foe first forces {A} to run The Gauntlet',
 twins:'{A} discovers another member of the roster was {A:their} fraternal twin, separated at birth. They come together in a beautiful moment of familial bliss and lock it in with a tag title win',
 'team/blood':'In the middle of a blood-soaked brawl, {A} and {A:their} opponent look at each other in awe, realize they have more in common than they ever thought, and form a tag team',
 movie:'{A} finally scored a starring role in next year\'s direct-to-streaming "All Things Through Christ", and hand-picks a rising star to take {A:their} spot',
 catering:'{A} and {A:their} opponent agree to get out there on the next PPV to give the crowd the best match they’ve ever seen. However, when {A} discovers {A:their} rival was the one who sent in that formal complaint to catering about serving “the flesh of living creatures immorally taken from them without their consent” and got meat taken away for everybody, things become more tense and heated than they had initially planned',
 worthy:"Holder of more world titles than {A:they} can count, {A} can't find peace until a rising star finally gives {A:them} a fight worth having",
 move:"A rival has {A}'s number, and beats {A:them} again and again, until {A} comes up with a new move too dangerous for anyone else to try, one that could maybe, just maybe, get the win at last",
 married:"A couple's wrestling wedding goes very wrong when {A} reveals {A:they}'s been married to both of them all along",
 religion:'{A} becomes deeply religious, much to the discomfort of the rest of {A:their} faction, until the faction must decide: convert, or kick {A:them} out',
 haircut:"{A} changes {A:their} hair and everyone is convinced {A:they}'s an entirely new member of the roster, except one rival, who goes mad trying to get everyone to admit it's just {A} with a haircut",
 souffle:"{A} suddenly starts giving presents to children in the crowd, hugging {A:their} opponents lovingly and baking apology soufflés for everyone {A:they}'s wronged. Many are getting on board, but one rival is still suspicious something is amiss"};
for(const k in ARC_STORY)(ARC_STORY[k]||[]).forEach(x=>{const g=ARC_GEN[k+'/'+x.id]||ARC_GEN[x.id];if(g&&!x.gen)x.gen=g});
/* ---- v451: arcs from Josh's fifth round of storylines (the friend's ideas, with Josh's edits). Each lays out its own stops. ---- */
{const ARC_PAIN_FAT=12,ARC_LIKE_X=[.25,.4],ARC_LIKE_WK=8,ARC_OIL_WK=[10,5]/* offered from this many weeks before the year's end to this many: 22-27 of 32, 30-35 in a classic 40-week year */;window.ARC_LIKE_WK=ARC_LIKE_WK;
 const vig=(s,a)=>s.kind==='promo'&&s.type==='vignette'&&s.a===a.a;vig.vig=1;const pVig=a=>[{kind:'promo',type:'vignette',a:a.a}];
 const tog=(s,a)=>sTog(s,a.a,a.b);const pTog=(t,bFirst)=>a=>[{kind:'promo',type:t,a:bFirst?a.b:a.a,b:bFirst?a.a:a.b}];
 const withB=(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&s.ids.includes(a.b);
 const hard=s=>!!(STIPS[s.stip]&&(STIPS[s.stip].g==='hard'||STIPS[s.stip].g==='big'));
 const fac=A=>aTeams(A.id).find(t=>(t.type==='faction'||t.type==='trios')&&t.m.filter(id=>id!==A.id&&aMine(id)).length>=2);
 const chemUp=(m,v)=>{for(let i=0;i<m.length;i++)for(let j=i+1;j<m.length;j++){const k=key(m[i],m[j]);S.chem[k]=clamp((S.chem[k]||0)+v,-5,6)}};
 const peace=(x,y,how)=>{const k=key(x,y);if(S.heat&&S.heat[k]>0&&typeof endFeud==='function')endFeud(k,how,'🤝')};
 /* a rival: anyone they have a rivalry or more with (the feud meter's first tier) */
 const RIV=()=>typeof FTIER!=='undefined'?FTIER[0][0]:20;
 const rivals=A=>Object.keys(S.heat||{}).filter(k=>S.heat[k]>=RIV()&&k.split('|').includes(A.id));
 /* chat's stipulations: TV-legal singles stipulations, dealt by the game and the wrestler */
 const chatStips=(A,n)=>{const pool=Object.keys(STIPS).filter(k=>k!=='std'&&!STIPS[k].ppv&&!STIPS[k].once&&!STIPS[k].fd&&(!STIPS[k].mt||STIPS[k].mt.includes('singles')));const r=seeded((S.seed||'')+'|chat|'+A.id+'|'+S.season+'|'+(A.arcN||0));
  const l=pool.slice();for(let i=l.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l.slice(0,n)};
 Object.assign(ARCS,{
 townhero:{lane:'trait',i:'🏙️',n:'Pride of the Town',bstep:0,gets:'A big jump in popularity, and casual fans',
  d:'{A} is on a quest to claim {B}\'s hometown as {A:their} own. {A:They} claims it on the mic, shows up there like {A:they} grew up on its streets, then takes it from {B} in the main event.',
  payoff:'A singles win over {B} in the main event or on a PPV: the town is {A:theirs}',
  pick:A=>A.pop<ARC_STAR?{}:null,
  stops:[{n:'Staking a claim',b:'A promo with {B}: {A} says {B:their} hometown is {A:their} hometown now',s:tog,p:pTog('battle')},
   {n:'Moving in',b:'A Backstage Vignette: {A:they} tours {B}\'s old high school like it was {A:their} own',s:vig,p:pVig},
   {n:'Turf war',b:'A match with {B} (either result)',s:withB,p:a=>[{kind:'match',type:'singles',vs:[a.a,a.b]}]}],
  pay:(s,a)=>sSingles(s)&&sWon(s,a.a)&&sOpps(s,a.a).includes(a.b)&&sBig(s),pplan:a=>[{kind:'match',type:'singles',vs:[a.a,a.b],win:0,main:1}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);if(B&&B.own==='p')mor(B,-4);n.push(`🏙️ ${A.name} stole ${B?B.name+'\'s':'the'} hometown. The town's hero is ${A.name} now, and ${B?B.name:'the rival'} has to find somewhere else to be from.`)},
  win:(a,w,q)=>({pop:q==='great'?5:3,fans:1.5,cas:1})},
 war:{lane:'mic',i:'🏴',n:'Flags of War',bstep:0,gets:'Mic and popularity, and either peace with {B} or a blood feud',
  d:'{A} and {B} each take up the flag of a nation at war with the other. The anthems, the speeches, the first strike, then a war in the ring. Right before the end, you decide how it ends.',
  payoff:'A Street Fight or bigger against {B}: ceasefire, or total war',
  pick:A=>({}),
  stops:[{n:'Raising the flag',b:'A Backstage Vignette: {A:they} unveils a flag and an anthem',s:vig,p:pVig},
   {n:'The other side',b:'A promo with {B}, who answers with the enemy\'s flag',s:tog,p:pTog('battle',1)},
   {n:'The first strike',b:'A Sneak Attack on {B}',s:(s,a)=>s.kind==='promo'&&s.type==='attack'&&tog(s,a),p:pTog('attack')}],
  pay:(s,a)=>sVs(s,a.a,a.b)&&hard(s),pplan:a=>[{kind:'match',type:'singles',vs:[a.a,a.b],stip:'street'}],
  choice:[{k:'peace',n:'🕊️ Ceasefire',d:'{A} and {B} lower their flags and shake hands: no contest. The feud ends and both gain popularity and chemistry.'},
   {k:'war',n:'💥 Total war',d:'The booked winner stands. {A} and {B} start a blood feud.'}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);if(!a.choice)a.choice=seeded((S.seed||'')+'|war|'+a.id)()<.5?'peace':'war';
   if(a.choice==='peace'){peace(a.a,a.b,'A ceasefire');chemUp([a.a,a.b],a.q==='great'?3:2);if(B)popx(B,a.q==='great'?3:2);n.push(`🕊️ Ceasefire. ${A.name} and ${B.name} lower their flags and shake hands in the middle of the ring.`)}
   else{bumpHeat(a.a,a.b,a.q==='great'?80:60,[],'Total war');n.push(`💥 Total war. ${A.name} and ${B.name} won't stop until one of them surrenders.`)}},
  win:(a,w,q)=>({mic:1,pop:q==='great'?2.5:1.5})},
 likeness:{lane:'trait',i:'👕',n:'Likeness Rights',bstep:0,gets:'Popularity, and {F} sells {B}\'s merch for 8 weeks',
  d:'{A} wants {B}\'s face on {F}\'s shirts. A challenge, a bootleg shirt, a contract, then a match for the rights to {B:their} likeness.',
  payoff:'A singles win over {B}: {F} owns {B:their} likeness',
  recast:(A,o)=>{const F=fac(A);return F?Object.assign({},o,{f:F.id,fn:F.n}):o},
  pick:A=>{const F=fac(A);return F?{f:F.id,fn:F.n}:null},
  stops:[{n:'The challenge',b:'A promo with {B}: "Your face. Our shirts."',s:tog,p:pTog('battle')},
   {n:'The bootleg',b:'A Backstage Vignette: {F}\'s merch table, already selling {B}\'s face',s:vig,p:pVig},
   {n:'The contract',b:'A Contract Signing with {B}: the rights go on the line',s:(s,a)=>s.kind==='promo'&&s.type==='contract'&&tog(s,a),p:pTog('contract')}],
  pay:(s,a)=>sSingles(s)&&sWon(s,a.a)&&sOpps(s,a.a).includes(a.b),pplan:a=>[{kind:'match',type:'singles',vs:[a.a,a.b],win:0}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);const t=(S.teams||[]).find(t=>t.id===a.f);const x=a.q==='great'?ARC_LIKE_X[1]:ARC_LIKE_X[0];
   S.likeW={f:a.f,w:a.b,to:AW()+ARC_LIKE_WK,x};if(t)t.m.forEach(id=>{if(id!==a.a&&aW(id)&&aW(id).own==='p')mor(aW(id),3)});if(B&&B.own==='p')mor(B,-6);
   n.push(`👕 ${t?t.n:A.name} owns ${B.name}'s likeness now: your merch is up ${Math.round(x*100)}% for the next ${ARC_LIKE_WK} weeks.`)},
  win:(a,w,q)=>({pop:q==='great'?3:1.5})},
 pain:{lane:'ring',i:'🩹',n:'Through the Pain',bstep:0,gets:'In-ring and popularity, on a great payoff Iron Body, then a week to heal',
  d:'{A} tries {A:their} best to get injured, turns away the doctor, makes it worse, then wrestles through it on a big night.',
  payoff:'The main event or a PPV match: {A:they} wrestles through it',
  pick:A=>!A.inj&&!isChampW(A)?{}:null,
  stops:[{n:'Asking for it',b:'A hardcore or big stipulation match: {A:they} tries {A:their} best to get injured. Costs extra stamina',s:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&hard(s),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,stip:'street'}]},
   {n:'No doctors',b:'A Backstage Vignette: {A:they} turns away the doctor and tapes {A:their} own ribs',s:vig,p:pVig},
   {n:'Worse',b:'Another hardcore or big stipulation match, worse than the last. Costs extra stamina',s:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&hard(s),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,stip:'nodq'}]}],
  pay:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&sBig(s),pplan:a=>[{kind:'match',type:'singles',side:[a.a],n:1,main:1}],
  also:(a,s,n)=>{const A=aW(a.a);A.inj=Math.max(A.inj||0,1);n.push(a.q==='great'?`🩹 ${A.name} wrestles through all of it. People will be talking about this one for years. Now ${aPr(A,'they')} needs a week to heal.`:`🩹 ${A.name} gets through it, somehow, and needs a week to heal.`)},
  win:(a,w,q)=>{if(q==='great'&&Array.isArray(w.tr)&&!w.tr.includes('iron')&&TRAITS.iron&&aGiveTr(w,'iron'))return {ring:1,pop:3,trait:'iron'};return {ring:1,pop:q==='great'?3:1.5}}},
 oil:{lane:'mic',i:'🕎',n:'Festival of Lights',bstep:0,gets:'Mic, popularity and chemistry with {B}',
  d:'{B} knows a thing or two about the Torah, and teaches {A} the true meaning of Hanukkah: the story, the fight of the few against the many, and the miracle of the lights.',
  payoff:'A tag win with {B}: the miracle',
  pick:A=>S.week>=SEASON-ARC_OIL_WK[0]&&S.week<=SEASON-ARC_OIL_WK[1]?{}:null,
  stops:[{n:'The story',b:'A Sit-Down Interview with {B}: the story of the Maccabees',s:(s,a)=>s.kind==='promo'&&s.type==='interview'&&tog(s,a),p:pTog('interview',1)},
   {n:'The few against the many',b:'A tag match with {B}',s:(s,a)=>sSame(s,a.a,a.b),p:a=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2}]},
   {n:'The lights',b:'A Backstage Vignette: {A:they} lights the menorah',s:vig,p:pVig}],
  pay:(s,a)=>sSame(s,a.a,a.b)&&sWon(s,a.a),pplan:a=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2,win:0}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);if(B&&B.own==='p')mor(B,5);n.push(`🕎 ${A.name} gets it now, and ${B.name} couldn't be prouder. Happy Hanukkah.`)},
  win:(a,w,q)=>({mic:1,pop:q==='great'?2:1,chem:2})},
 peace:{lane:'mic',i:'🌲',n:'Off the Grid',bstep:0,gets:'Mic and popularity, and {A:they} comes back rested and happy',
  d:'{A} walks away from it all to find something {A:they} has been missing. No rivals, no matches: {A:they} has to stay away until {A:they} finds it, then come back a new person.',
  payoff:'A win in {A:their} return match',
  pick:A=>!rivals(A).length&&!isChampW(A)?{}:null,
  stops:[{n:'Walking away',b:'A Backstage Vignette: {A:they} leaves it all behind. Keep {A:them} out of matches and away from rivals',s:vig,p:pVig},
   {n:'Away',b:'A Backstage Vignette, still out of matches and away from rivals',s:vig,p:pVig},
   {n:'Found it',b:'A Backstage Vignette, still out of matches and away from rivals',s:vig,p:pVig}],
  pay:(s,a)=>s.kind==='match'&&sWon(s,a.a),pplan:a=>[{kind:'match',type:'singles',side:[a.a],n:1,win:0}],
  also:(a,s,n)=>{const A=aW(a.a);A.fat=0;mor(A,6);n.push(`🌲 ${A.name} is back, and ${aPr(A,"they're")} a different person: rested, calm and happier than ${aPr(A,"they've")} been in years.`)},
  win:(a,w,q)=>({mic:.8,pop:q==='great'?3:1.5})},
 twitch:{lane:'trait',i:'🎮',n:'Chat Plays',bstep:0,gets:'Popularity, and chat picks {A:them} a new trait (or a bit of In-ring and Mic if {A:their} slots are full)',
  d:'{A} hands {A:their} career to the internet. Chat picks the stipulation every week, then chat picks who {A:they} becomes.',
  payoff:'A match in chat\'s last pick: {S}',
  pick:A=>{const l=chatStips(A,4);return l.length>=4?{stip:l[0]}:null},
  setup:(a,A)=>{const s0=a.stip||chatStips(A,1)[0];a.stips=[s0].concat(chatStips(A,6).filter(k=>k!==s0)).slice(0,4);a.stip=s0},
  stops:[{n:'Going live',b:'A Backstage Vignette: {A:they} hands chat the controls',s:vig,p:pVig},
   {n:'Chat picks',b:'A match in chat\'s pick: {S}',s:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&s.stip===a.stip,p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,stip:a.stip}]},
   {n:'Chat picks again',b:'A match in chat\'s next pick: {S}',s:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&s.stip===a.stip,p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,stip:a.stip}]}],
  pay:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&s.stip===a.stip,pplan:a=>[{kind:'match',type:'singles',side:[a.a],n:1,stip:a.stip}],
  win:(a,w,q)=>{const t=arcChatTrait(a,w);if(t){trAdd(w,t);return {pop:q==='great'?3:1.5,trait:t}}
   return {ring:.6,mic:.6,pop:q==='great'?3:1.5}}}});
 ['townhero','war','likeness','pain','oil','peace','twitch'].forEach(k=>aStopArc(ARCS[k]));
 /* Off the Grid: a stop only counts the week they stay out of matches and have no rivals; a match while building costs them that week's stop */
 {const st=ARCS.peace.step;ARCS.peace.step=(s,a)=>a.brk!==AW()&&!rivals(aW(a.a)).length&&st(s,a)}
 /* the arc hooks that need to know what just aired */
 hookStep('arcPost','arcs.js',{around(_post,...args){let [ap,stars,notes]=args;const s=ap&&ap.seg;const was={};
  try{if(s)arcList().forEach(a=>{if(a.done||!aMine(a.a))return;was[a.id]=a.have;
   if(a.k==='peace'&&a.stage==='build'&&s.kind==='match'&&s.ids.includes(a.a)){a.brk=AW();if(a.lastStep===AW()&&a.have>0){a.have--;a.st.pop();a.lastStep=0}
    if(notes)notes.push(`🌲 ${aW(a.a).name} was pulled back into the ring: no peace this week (Off the Grid).`)}})}catch(e){console.warn('arcs',e)}
  const r=_post.apply(this,args);
  try{arcList().forEach(a=>{if(!(a.id in was)||a.have===was[a.id])return;const A=aW(a.a);
   if(a.k==='pain'&&s&&s.kind==='match'&&A)A.fat=Math.min(90,(A.fat||0)+ARC_PAIN_FAT);
   if(a.k==='twitch'&&Array.isArray(a.stips)){a.stip=a.stips[Math.min(Math.max(0,a.have-1),a.stips.length-1)];if(a.have>1&&notes&&STIPS[a.stip])notes.push(`🎮 Chat has spoken: ${A.name}'s next match is ${STIPS[a.stip].n}.`)}})}catch(e){console.warn('arcs',e)}
  return r}});
 /* Likeness Rights: the faction sells the likeness on top of its own merch for a few weeks */
 if(typeof merchRev==='function'){hookStep('merchRev','arcs.js',{around(_mr,...args){let [b]=args;const v=_mr.apply(this,args);try{const L=S&&S.likeW;if(b==='p'&&L&&AW()<=L.to&&(S.teams||[]).some(t=>t.id===L.f))return Math.round(v*(1+L.x))}catch(e){}return v}})}
 window.__arcRivals=rivals}
/* ---- v451 storylines, crowds, sizes and casting for the new arcs ---- */
Object.assign(ARC_STORY,{
 townhero:[{id:'town',hook:'Hometown thief',head:'{A} steals {B}\'s hometown, and wrestles {B:them} to become its hero',gen:'{A} steals a rival\'s hometown, and wrestles the rival to become its hero',txt:{}}],
 war:[{id:'flags',hook:'Proxy war',head:'{A} and {B} take up the flags of two nations at war, and carry the war into the ring',gen:'{A} and a rival take up the flags of two nations at war, and carry the war into the ring',txt:{}}],
 likeness:[{id:'rights',hook:'Likeness rights',head:'{A} wrestles {B} for the rights to {B:their} likeness, so {F} can sell {B:their} face on its shirts',gen:'{A} wrestles a rival for the rights to the rival\'s likeness, so {A:their} faction can sell it on its shirts',txt:{}}],
 pain:[{id:'pain',hook:'Iconic pain',head:'Chasing an iconic moment, {A} purposefully grievously injures {A:themself} so {A:they} can work through it in a classic match',txt:{}}],
 oil:[{id:'torah',hook:'Hanukkah lessons',head:'{A} learns the true meaning of Hanukkah from {B}, who knows a thing or two about the Torah',gen:'{A} learns the true meaning of Hanukkah from a wrestler who knows a thing or two about the Torah',txt:{}}],
 peace:[{id:'wood',hook:'Woodworking',head:'{A} walks away from wrestling to a cabin and a lathe, and won\'t come back until {A:they}\'s made something with {A:their} own hands',road:{tell:['The cabin','Sawdust','The first chair']},txt:{}},
  {id:'nature',hook:'Into the woods',head:'{A} walks away from wrestling and into the wilderness, and won\'t come back until the forest has taught {A:them} something',road:{tell:['The trailhead','Living off the land','The clearing']},txt:{}},
  {id:'nuns',hook:'Life with the nuns',head:'{A} walks away from wrestling to live with an order of nuns, and won\'t come back until {A:they}\'s learned what they have to teach',road:{tell:['The convent gates','Morning prayers','Sister\'s blessing']},txt:{}},
  {id:'zen',hook:'Inner peace',head:'{A} walks away from wrestling in search of inner peace, and won\'t come back until {A:they} finds it',road:{tell:['Letting go','Stillness','Inner peace']},txt:{}}],
 twitch:[{id:'twitch',hook:'Twitch plays',head:'Twitch Plays {A}: {A:they} hands {A:their} career to chat, who pick {A:their} matches and then who {A:they} becomes',road:{tell:['Going live','Chat picks','Chat picks again']},txt:{}},
  {id:'fcw',hook:'Fan controlled',head:'Fan Controlled {A}: the fans vote on every match {A:they} wrestles, and then on who {A:they} becomes',road:{tell:['Polls are open','The fans have voted','The fans vote again']},txt:{}}]});
Object.assign(ARC_SIZE,{townhero:'m',war:'m',likeness:'m',pain:'m',oil:'s',peace:'s',twitch:'m'});
Object.assign(ARC_LEAN,{townhero:'cas',war:'chaos',likeness:'cas',pain:'blood',twitch:'chaos'});
Object.assign(ARC_CAST,{
 townhero:{b:{lab:'Whose hometown {A:they} steals',f:(A,w)=>true,r:(A,w)=>aHeat(A.id,w.id)*2+w.pop}},
 war:{b:{lab:'Who carries the other flag',f:(A,w)=>true,r:(A,w)=>aHeat(A.id,w.id)*2+w.pop+(w.al!==A.al?20:0)}},
 likeness:{b:{lab:'Whose likeness {A:they}\'s after',f:(A,w)=>!aTeams(A.id).some(t=>(t.type==='faction'||t.type==='trios')&&t.m.includes(w.id)),r:(A,w)=>w.pop}},
 oil:{b:{lab:'Who knows a thing or two about the Torah',f:(A,w)=>true,r:(A,w)=>aMate(A,w)*3+w.pop/5}}});
['townhero','war','likeness','pain','oil','peace','twitch'].forEach(k=>{ARCS[k].k=k});
/* ---- v534: Josh's sixth round. Five new arcs bring their own roads; three storylines join the turns and Form a Tag Team ---- */
{const ARC_FAN_POP=45,ARC_HIT_P=[.35,.65],ARC_HIT_FANS=[14000,22000];
 const vig=(s,a)=>s.kind==='promo'&&s.type==='vignette'&&s.a===a.a;vig.vig=1;const pVig=a=>[{kind:'promo',type:'vignette',a:a.a}];
 const tog=(s,a)=>sTog(s,a.a,a.b);const pTog=(t,bFirst)=>a=>[{kind:'promo',type:t,a:bFirst?a.b:a.a,b:bFirst?a.a:a.b}];
 const pTag=a=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2}];
 const chemUp=(m,v)=>{for(let i=0;i<m.length;i++)for(let j=i+1;j<m.length;j++){const k=key(m[i],m[j]);S.chem[k]=clamp((S.chem[k]||0)+v,-5,6)}};
 const peace=(x,y,how)=>{const k=key(x,y);if(S.heat&&S.heat[k]>0&&typeof endFeud==='function')endFeud(k,how,'🤝')};
 /* the singles belt someone holds alone; the world belt of a division on your show held by someone else on your roster */
 const beltOf=id=>Object.values(S.titles||{}).find(t=>t.kind==='singles'&&t.holders.length===1&&t.holders[0]===id);
 const isWorld=t=>!!t&&t.kind==='singles'&&(typeof titleSlot==='function'?titleSlot(t)==='world'+t.g:/world|wwe|whc|wwew/.test(t.id));
 const worldFor=A=>Object.values(S.titles||{}).find(t=>isWorld(t)&&t.g===A.g&&t.holders.length===1&&aMine(t.holders[0])&&t.holders[0]!==A.id);
 const holderVs=(a,extra)=>{const t=S.titles[a.t];if(!t||t.holders.length!==1||!aMine(t.holders[0])||aW(t.holders[0]).inj||t.holders[0]===a.a)return null;return [Object.assign({kind:'match',type:'singles',vs:[t.holders[0],a.a],title:t.id},extra||{})]};
 Object.assign(ARCS,{
 demo:{lane:'trait',i:'🎵',n:'The Demo',bstep:0,gets:'Popularity, and either {B} as a friend again or a song that might chart',
  d:'{A} has a song demo, and {A:they}\'s sure everyone is out to steal it and make it number one before {A:they} can get it recorded. Week after week {A:they} worries the people closest to {A:them}, until {B} beats some sense back into {A:them}, or gets {A:them} into the studio.',
  payoff:'A promo with {B}: the intervention. Sense gets beaten back into {A:them}, or {A:they} finally lays down the track',
  pick:A=>({}),
  stops:[{n:'The demo',b:'A Backstage Vignette: {A:they} plays a few seconds of the demo, then hides the tape',s:vig,p:pVig},
   {n:'Thieves, all of them',b:'A promo with {B}: {A} accuses {B:them} of trying to steal the song',s:tog,p:pTog('battle')},
   {n:'Trust no one',b:'A promo with anyone but {B}: {A:they} accuses them too',s:(s,a)=>s.kind==='promo'&&!!s.b&&s.ids.includes(a.a)&&!s.ids.includes(a.b),
    p:a=>{const o=aBest(aRoster([a.a,a.b]),w=>w.pop+aMate(aW(a.a),w)*2);return o?[{kind:'promo',type:'callout',a:a.a,b:o.id}]:null}}],
  pay:(s,a)=>tog(s,a),pplan:a=>[{kind:'promo',type:'interview',a:a.b,b:a.a}],
  choice:[{k:'sense',n:'👊 Beat some sense into {A:them}',d:'{B} snaps {A} out of it the hard way. They\'re friends again: chemistry, and {A:their} head is clear.'},
   {k:'studio',n:'🎙️ Get {A:them} in the studio',d:'{A:They} lays down the track. If it charts, casual fans explode. It might just be a mild hit.'}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);if(!a.choice)a.choice=seeded((S.seed||'')+'|demo|'+a.id)()<.5?'sense':'studio';
   if(a.choice==='sense'){peace(a.a,a.b,'Sense beaten back in');chemUp([a.a,a.b],2);mor(A,4);if(B&&B.own==='p')mor(B,3);n.push(`👊 ${B.name} knocks the paranoia right out of ${A.name}. Nobody was ever stealing the song. They hug it out.`)}
   else{const gi=a.q==='great'?1:0;a.hit=seeded((S.seed||'')+'|hit|'+a.id)()<ARC_HIT_P[gi]?1:0;
    if(a.hit){const f=ARC_HIT_FANS[gi];try{if(typeof fbHit==='function')fbHit('p',[],f);else S.fans.p+=f}catch(e){S.fans.p+=f}n.push(`📈 ${A.name}'s song charts! Casual fans can't stop humming it (+${fmtFans(f)} casual fans).`)}
    else n.push(`🎵 ${A.name} lays down the track. It's a mild hit: a few spins, a nice write-up, and nobody stole it.`)}},
  win:(a,w,q)=>a.choice==='sense'?{mic:.8,pop:q==='great'?2:1}:a.hit?{pop:q==='great'?6:4}:{pop:q==='great'?2:1.5}},
 mouse:{lane:'mic',i:'🐭',n:'A Rat that Can Wrestle?',bstep:0,gets:'Mic, popularity and a feud with {B}',
  d:'{A} becomes convinced {B} is being piloted by a lucha mouse hiding under {B:their} hat, and won\'t rest until {A:they} proves to the world that {B} isn\'t the one responsible for {B:their} own success.',
  payoff:'A singles match against {B}: the hat comes off. You decide what\'s under it',
  pick:A=>A.pop<ARC_STAR?{}:null,
  stops:[{n:'Something under there',b:'A Backstage Vignette: {A:they} studies slow-motion footage of {B}\'s hat',s:vig,p:pVig},
   {n:'The truth is out there',b:'A promo with {B}: {A} tells the world about the mouse. {B} has no idea what {A:they}\'s talking about',s:tog,p:pTog('battle')},
   {n:'Grab the hat',b:'A Sneak Attack on {B}: {A:they} goes for the hat',s:(s,a)=>s.kind==='promo'&&s.type==='attack'&&tog(s,a),p:pTog('attack')}],
  pay:(s,a)=>sSingles(s)&&sVs(s,a.a,a.b),pplan:a=>[{kind:'match',type:'singles',vs:[a.a,a.b]}],
  choice:[{k:'mouse',n:'🐭 There\'s a mouse',d:'{A} wins. The hat comes off, and there\'s a tiny masked luchador mouse at the controls. {A:They} was right all along.',win:'a'},
   {k:'hat',n:'🧢 It\'s just a hat',d:'{B} wins. Nothing under there but hair, and {A} swears {A:they} saw a tail. The feud gets worse.',win:'b'}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);if(!a.choice)a.choice=s.win.includes(a.a)?'mouse':'hat';
   if(a.choice==='mouse'){bumpHeat(a.a,a.b,a.q==='great'?35:25,[],'The mouse is real');if(B&&B.own==='p')mor(B,-4);n.push(`🐭 ${A.name} rips the hat off ${B.name}'s head, and there it is: a tiny luchador mouse in a tiny mask, holding tiny reins. The arena loses its mind.`)}
   else{bumpHeat(a.a,a.b,a.q==='great'?60:45,[],'It was just a hat');n.push(`🧢 ${A.name} rips the hat off ${B.name}'s head. Nothing. Just hair. ${A.name} is screaming that ${aPr(A,'they')} saw a tail.`)}},
  win:(a,w,q)=>({mic:1,pop:(q==='great'?2.5:1.5)+(a.choice==='mouse'?1:0)})},
 fan:{lane:'ring',i:'🎟️',n:'Fan From the Crowd',bstep:0,gets:'A lot of In-ring and popularity, and a shot at the title',
  d:'Nobody backstage will answer {B}\'s open challenge, so {B:they} picks {A} out of the crowd as a fan. {A:They} pulls off the shock win, and now has to learn to be a wrestler, quick, if {A:they} hopes to survive the title shot {A:they} earned.',
  payoff:'A title match for {B}\'s belt: win or lose, {A:they} just has to survive it',
  pick:A=>(A.pop||0)<=ARC_FAN_POP?{}:null,
  setup:(a,A)=>{const t=beltOf(a.b);if(t)a.t=t.id},
  stops:[{n:'"Anyone?"',b:'A singles win over {B}: {B:they} issues an open challenge, nobody answers, and {A} hops the rail',s:(s,a)=>sSingles(s)&&sWon(s,a.a)&&sOpps(s,a.a).includes(a.b),p:a=>[{kind:'match',type:'singles',vs:[a.a,a.b],win:0}]},
   {n:'Crash course',b:'A Backstage Vignette: {A:they} learns how to take a bump, and what a turnbuckle is',s:vig,p:pVig},
   {n:'Learning on the job',b:'A match against anyone but {B} (either result)',s:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&!s.ids.includes(a.b),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>w.id!==a.b}]}],
  pay:(s,a)=>s.kind==='match'&&!!a.t&&s.title===a.t&&s.ids.includes(a.a),pplan:a=>holderVs(a),
  also:(a,s,n)=>{const A=aW(a.a);const t=S.titles[a.t];n.push(s.win.includes(a.a)?`🎟️ The fan is the ${t?t.n:'new'} champion! Somebody find ${aPr(A,'their')} ticket stub.`:`🎟️ ${A.name} doesn't win, but ${aPr(A,'they')} survives, and the whole building chants for the fan.`)},
  win:(a,w,q)=>({ring:1.5,pop:q==='great'?4:2})},
 deed:{lane:'trait',i:'🏠',n:'Co-Signed',bstep:0,gets:'Popularity (more if {A:they} wins), and the house (a morale lift for the winner, a blow for the loser)',
  d:'{A} goes to sell {A:their} house and finds out the co-signer on the loan was {B}, {A:their} old roommate. They wrestle for ownership of the home: the loser forfeits their financial stake in the sale.',
  payoff:'A singles match against {B}: the winner takes the house',
  pick:A=>({}),
  stops:[{n:'For sale',b:'A Backstage Vignette: {A:they} plants the For Sale sign, and finds {B}\'s name on the paperwork',s:vig,p:pVig},
   {n:'Old roommates',b:'A promo with {B}: {A} confronts {B:them} about the loan',s:tog,p:pTog('battle')},
   {n:'The stake',b:'A Contract Signing with {B}: both stakes go on the line',s:(s,a)=>s.kind==='promo'&&s.type==='contract'&&tog(s,a),p:pTog('contract')}],
  pay:(s,a)=>sSingles(s)&&sVs(s,a.a,a.b),pplan:a=>[{kind:'match',type:'singles',vs:[a.a,a.b],stip:'ladder'}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);a.won=s.win.includes(a.a)?1:s.win.includes(a.b)?-1:0;bumpHeat(a.a,a.b,a.q==='great'?30:20,[],'The house');
   if(a.won>0){mor(A,5);if(B&&B.own==='p')mor(B,-6);n.push(`🏠 ${A.name} wins the house. ${B.name} signs over ${aPr(B,'their')} stake in the sale and has to find somewhere else to live.`)}
   else if(a.won<0){mor(A,-5);if(B&&B.own==='p')mor(B,5);n.push(`🏠 ${B.name} wins the house. ${A.name} forfeits ${aPr(A,'their')} stake in ${aPr(A,'their')} own home.`)}
   else n.push(`🏠 No winner, no sale. ${A.name} and ${B.name} are roommates again, and neither of them is happy about it.`)},
  win:(a,w,q)=>a.won>0?{pop:q==='great'?3:2}:{pop:q==='great'?1.5:1}},
 gout:{lane:'ring',star:1,i:'🦶',n:'The Gout',bstep:0,gets:'In-ring, popularity and the world title',
  d:'{A} must overcome gout in {A:their} quest to become world champion.',
  payoff:'World championship: win the world title and overcome gout',
  pick:A=>{const t=worldFor(A);return t?{t:t.id}:null},
  stops:[{n:'Ouch, my gout',b:'A Backstage Vignette: {A:they} says {A:their} gout hurts',s:vig,p:pVig},
   {n:'Ouch, ouch, gout',b:'A Backstage Vignette: {A:their} gout still hurts',s:vig,p:pVig},
   {n:'Oooooooh the gout',b:'A Backstage Vignette: oooooooh, the gout',s:vig,p:pVig}],
  pay:(s,a)=>s.kind==='match'&&s.title===a.t&&sWon(s,a.a),pplan:a=>holderVs(a,{win:1}),
  also:(a,s,n)=>{const A=aW(a.a);n.push(`🦶👑 ${A.name} has overcome gout. ${aPr(A,'They')} is world champion.`)},
  win:(a,w,q)=>({ring:1,pop:q==='great'?3:2})}});
 ['demo','mouse','fan','deed','gout'].forEach(k=>{aStopArc(ARCS[k]);ARCS[k].k=k});
 /* storylines: each new arc's own, and three that join older arcs */
 Object.assign(ARC_STORY,{
  demo:[{id:'demo',hook:'Stolen song',head:'{A} is sure everyone is out to steal {A:their} song demo and make it number one before {A:they} can record it, and {B} is getting worried',gen:'{A} is sure everyone is out to steal {A:their} song demo and make it number one before {A:they} can record it, and {A:their} friends are getting worried',txt:{}}],
  mouse:[{id:'mouse',hook:'Lucha mouse',head:'{A} is convinced {B} is being piloted by a lucha mouse under {B:their} hat, and won\'t rest until {A:they} proves it',gen:'{A} is convinced a rival is being piloted by a lucha mouse under the rival\'s hat, and won\'t rest until {A:they} proves it',txt:{}}],
  fan:[{id:'rail',hook:'Hopped the rail',head:'Nobody backstage would answer {B}\'s challenge, so {A} was plucked out of the crowd as a fan. Now {A:they} has to learn to wrestle, quick, before the title shot {A:they} earned',gen:'Nobody backstage would answer a champion\'s challenge, so {A} was plucked out of the crowd as a fan. Now {A:they} has to learn to wrestle, quick, before the title shot {A:they} earned',txt:{}}],
  deed:[{id:'deed',hook:'Co-signer',head:'Selling {A:their} house, {A} finds out the co-signer on the loan was {B}, {A:their} old roommate. They wrestle for the house',gen:'Selling {A:their} house, {A} finds out the co-signer on the loan was {A:their} old roommate. They wrestle for the house',txt:{}}],
  gout:[{id:'gout',hook:'The gout',head:'{A} must overcome gout in {A:their} quest to become world champion',txt:{}}]});
 const add=(k,x)=>(ARC_STORY[k]=ARC_STORY[k]||[]).push(x);
 add('heelturn',{id:'glowbox',hook:'The glowing box',head:'{A} looks inside a glowing box and suddenly understands the meaning of life, but there are no words for it. The only one who knows, {A:they} slowly goes mad, until {A:they} turns on {B}',
  gen:'{A} looks inside a glowing box and suddenly understands the meaning of life, but there are no words for it. The only one who knows, {A:they} slowly goes mad, until {A:they} turns on a friend',
  road:{d:'Open the box, fail to explain it, push away the friend who can\'t understand, then turn on {B:them}.',stops:[
   {n:'The box',b:'A Backstage Vignette: {A:they} looks inside a glowing box, and understands everything',s:vig,p:pVig},
   {n:'No words',b:'A Sit-Down Interview: {A:they} tries to explain it, and can\'t',s:(s,a)=>s.kind==='promo'&&s.type==='interview'&&s.ids.includes(a.a),p:a=>[{kind:'promo',type:'interview',a:a.a}]},
   {n:'You wouldn\'t understand',b:'On the same side as {B}, who just doesn\'t get it (a match, or a promo together)',s:(s,a)=>sSame(s,a.a,a.b)||tog(s,a),p:pTag}],
   payoff:'Team with {B} again: {A} turns on {B:them}, cold and calm'},
  after:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);n.push(`📦 ${A.name} stands over ${B.name} and speaks in a cold, flat monotone: "You are ill prepared to survive in the world I can create."`)},txt:{}});
 add('faceturn',{id:'ham',hook:'The ham',head:'{A} eats a slice of ham so delicious it reminds {A:them} how good life is. {A:They} can\'t be cruel anymore, and stands with {B}',
  gen:'{A} eats a slice of ham so delicious it reminds {A:them} how good life is. {A:They} can\'t be cruel anymore, and stands with a face',
  road:{d:'One bite of ham, a change of heart, a slice for {B}, then {A:they} stands with {B:them}.',stops:[
   {n:'The ham',b:'A Backstage Vignette: {A:they} takes one bite of a slice of ham, and goes quiet',s:vig,p:pVig},
   {n:'Life is good',b:'A Sit-Down Interview: {A:they} talks about the ham, then sunsets, then {A:their} mother',s:(s,a)=>s.kind==='promo'&&s.type==='interview'&&s.ids.includes(a.a),p:a=>[{kind:'promo',type:'interview',a:a.a}]},
   {n:'A slice for you',b:'A promo with {B}: {A:they} offers {B:them} some ham',s:tog,p:pTog('interview')}]},
  after:(a,s,n)=>{n.push(`🍖 ${aW(a.a).name} raises a slice of ham to the crowd. Life is good.`)},txt:{}});
 add('team',{id:'stars',hook:'Written in the stars',head:'{A} discovers a never-before-seen constellation that clearly shows {A:them} winning tag team gold beside {B}. Now {A:they} has to convince {B} the universe has spoken',
  gen:'{A} discovers a never-before-seen constellation that clearly shows {A:them} winning tag team gold beside a wrestler {A:they} swears {A:they} saw in the stars. Now {A:they} has to convince them the universe has spoken',
  need:(A,B)=>!!A&&(!B||B.g===A.g)&&Object.values(S.titles||{}).some(t=>t.kind==='tag'&&t.g===A.g&&(!t.br||t.br==='p')&&!t.holders.includes(A.id)&&!(B&&t.holders.includes(B.id))),
  road:{d:'Find the constellation, convince {B}, win the tag titles together, then {B} sees it too.',stops:[
   {n:'The constellation',b:'A Backstage Vignette: {A:they} finds the new constellation through a telescope',s:vig,p:pVig},
   {n:'The universe has spoken',b:'A promo with {B}: {A:they} shows {B:them} the star chart. {B:They}\'s not convinced',s:tog,p:pTog('interview')},
   {n:'Alignment',b:'A tag match together at 2¾★+',min:2.75,s:(s,a)=>sSame(s,a.a,a.b)&&s.sides.every(x=>x.length===2),p:pTag},
   {n:'Destiny',b:'A tag title win together',s:(s,a)=>sSame(s,a.a,a.b)&&sWon(s,a.a)&&!!s.title&&!!S.titles[s.title]&&S.titles[s.title].kind==='tag',
    p:a=>{const t=aTagTitle(a);if(t)return [{kind:'match',type:'tag',vs2:[[a.a,a.b],t.holders.slice()],title:t.id,win:0}];const v=Object.values(S.titles||{}).find(t=>t.kind==='tag'&&t.g===aW(a.a).g&&(!t.br||t.br==='p')&&!t.holders.length);return v?[{kind:'match',type:'tag',side:[a.a,a.b],n:2,title:v.id,win:0}]:null}}],
   payoff:'A Backstage Vignette with {B}: title in hand, {B} looks up and sees the constellation for the first time',
   pay:(s,a)=>s.kind==='promo'&&s.type==='vignette'&&tog(s,a),pplan:a=>[{kind:'promo',type:'vignette',a:a.b,b:a.a}]},
  after:(a,s,n)=>{n.push(`✨ ${aW(a.b).name} looks up at the night sky with the title in hand, and sees the constellation for the first time.`)},txt:{}});
 Object.assign(ARC_SIZE,{demo:'m',mouse:'m',fan:'m',deed:'m',gout:'m'});
 Object.assign(ARC_LEAN,{demo:'cas',mouse:'chaos',fan:'cas'});
 Object.assign(ARC_CAST,{
  demo:{b:{lab:'The friend who steps in',f:(A,w)=>true,r:(A,w)=>(aMates(A.id).includes(w.id)?100:0)+aMate(A,w)*3+w.pop/10}},
  mouse:{b:{lab:'Who the mouse is piloting',f:(A,w)=>(w.pop||0)>=(A.pop||0)+5,r:(A,w)=>aHeat(A.id,w.id)*2+w.pop+(aGrpOf(w).includes('flip')?15:0)}},
  fan:{b:{lab:'The champion who picks {A:them} out of the crowd',f:(A,w)=>{const t=beltOf(w.id);return !!t&&t.g===A.g&&(w.pop||0)>=(A.pop||0)+20},r:(A,w)=>w.pop}},
  deed:{b:{lab:'The old roommate who co-signed',f:(A,w)=>true,r:(A,w)=>aHeat(A.id,w.id)*2+Math.abs(aMate(A,w))*3+w.pop/5}}})}
/* ---- v842: Josh's seventh round. Five new arcs with their own roads, and the storylines that only renamed an arc's
   generic stops get stops that tell their story ---- */
{const vig=(s,a)=>s.kind==='promo'&&s.type==='vignette'&&s.a===a.a;vig.vig=1;const pVig=a=>[{kind:'promo',type:'vignette',a:a.a}];
 const tog=(s,a)=>sTog(s,a.a,a.b);const pTog=(t,bFirst)=>a=>[{kind:'promo',type:t,a:bFirst?a.b:a.a,b:bFirst?a.a:a.b}];
 const pTag=a=>[{kind:'match',type:'tag',side:[a.a,a.b],n:2}];
 const pro=(t)=>(s,a)=>s.kind==='promo'&&s.type===t&&s.ids.includes(a.a);
 const iv=pro('interview');const pIv=a=>[{kind:'promo',type:'interview',a:a.a}];
 const vigB=(s,a)=>s.kind==='promo'&&s.type==='vignette'&&tog(s,a);const pVigB=a=>[{kind:'promo',type:'vignette',a:a.a,b:a.b}];
 const peace=(x,y,how)=>{const k=key(x,y);if(S.heat&&S.heat[k]>0&&typeof endFeud==='function')endFeud(k,how,'🤝')};
 const chemUp=(x,y,v)=>{const k=key(x,y);S.chem[k]=clamp((S.chem[k]||0)+v,-5,6)};
 /* Murder Mystery: three suspects, all faces, dealt when the arc starts; the one you name as the killer turns heel */
 const susOk=id=>!!id&&aMine(id)&&!aW(id).retd;
 const sus=(a,i)=>{const g=(a.gh||[])[i];return susOk(g)&&!aW(g).inj&&aW(g).al==='f'?g:null};
 const anyFace=a=>(aBest(aRoster([a.a]).filter(w=>w.al==='f'),w=>w.pop+(w.g===aW(a.a).g?100:0))||{}).id||null;
 const susIs=(s,a,i)=>{const g=sus(a,i);return g?s.ids.includes(g):s.ids.some(id=>id!==a.a&&aW(id)&&aW(id).al==='f')};
 function mysterySuspects(a){let l=(a.gh||[]).filter(id=>susOk(id)&&!aW(id).inj&&aW(id).al==='f');if(!l.length)l=aRoster([a.a]).filter(w=>w.al==='f').sort((x,y)=>y.pop-x.pop).slice(0,3).map(w=>w.id);return l}
 const killerOf=a=>a.killer&&susOk(a.killer)?a.killer:null;
 function mysteryReveal(a,kid,notes){const A=aW(a.a),K=aW(kid);if(!A||!K)return;a.killer=kid;aTurnTo(K,'h');try{bumpHeat(a.a,kid,25,[],'The murder')}catch(e){}
  const t=`🔪 ${K.name} did it! ${A.name} reveals the killer from the murder mystery party, and ${K.name} is a heel now.`;newsP(t);if(notes)notes.push(t)}
 window.arcNameKiller=function(wid,kid){const a=arcOf(wid);if(!a||a.k!=='mystery'||a.stage!=='pay'||killerOf(a)||!mysterySuspects(a).includes(kid))return;mysteryReveal(a,kid,null);save();arcOpen(wid)};
 window.arcRevealHtml=function(a){if(!a||a.k!=='mystery'||a.stage!=='pay'||killerOf(a))return '';const A=aW(a.a);
  return `<div class="asec">🔎 The reveal</div><p class="muted tiny">Who did it? The one you name turns heel, and ${esc(A.name)} brings them to justice in the payoff.</p>`
   +mysterySuspects(a).map((id,i)=>arcDecisionBtn(`arcNameKiller('${a.a}','${id}')`,`🔪 ${aW(id).name}`,`Reveal ${aW(id).name} as the killer`,i)).join('')};
 /* The Tax Dog: no one books it. The week the payoff opens, the IRS sends THE TAX DOG to the next show */
 function arcTaxDog(notes){arcList().forEach(a=>{if(a.k!=='taxdog'||a.done||a.stage!=='pay'||!aMine(a.a)||AW()<(a.payFrom||0))return;const A=aW(a.a);if(!A||A.retd)return;
   const s={kind:'match',type:'squash',stip:'std',sides:[['taxdog'],[a.a]],ids:[a.a],win:['taxdog'],fin:'clean',pos:'mid',ppv:false,nc:false};
   const t=`🐕 The IRS has sent THE TAX DOG. It squashes ${A.name} in under a minute and drags ${aPr(A,'them')} out of the building by the boot.`;if(Array.isArray(notes))notes.push(t);newsP(t);
   arcFinish(a,s,0,Array.isArray(notes)?notes:[]);
   /* it airs after the show's own mandate check, so the network's arc payoff is settled here */const md=S.mand&&S.mand.p;if(md&&md.k==='arcpay'&&!md.done&&S.week<=md.due)mandPay('p',Array.isArray(notes)?notes:[],true)});S.arcs=arcList().filter(a=>!a.done)}
 hookStep('airPair','arcs: the Tax Dog',{after(ctx,r){try{const n=r&&r.notes;if(typeof bothSides==='function')bothSides(()=>arcTaxDog(n));else arcTaxDog(n)}catch(e){console.warn('arcs tax dog',e)}}});
 Object.assign(ARCS,{
 mystery:{lane:'mic',star:1,i:'🔪',n:'Murder Mystery',bstep:0,gets:'Mic and popularity, and the killer you name turns heel',
  d:'Someone turns up dead at {A}\'s murder mystery party. {A:They} questions three suspects, all faces, one at a time. Then you name the killer, who turns heel, and {A} brings them to justice in the ring.',
  payoff:'Name the killer on this arc\'s screen, then beat {K} in a singles match: justice',
  pick:A=>aRoster([A.id]).filter(w=>w.al==='f').length>=3?{}:null,
  setup:(a,A)=>{const r=seeded((S.seed||'')+'|mystery|'+a.id);let l=aRoster([a.a]).filter(w=>w.al==='f'&&!arcIn(w.id));const sd=l.filter(w=>w.g===A.g);if(sd.length>=3)l=sd;const gh=[];while(gh.length<3&&l.length)gh.push(l.splice(Math.floor(r()*l.length),1)[0].id);a.gh=gh},
  stops:[{n:'The body',b:'A Backstage Vignette: the lights come back on at {A}\'s murder mystery party, and someone is dead',s:vig,p:pVig},
   {n:'Suspect one',b:'A Sit-Down Interview with {G1}: where were you when the lights went out?',s:(s,a)=>iv(s,a)&&susIs(s,a,0),p:a=>{const g=sus(a,0)||anyFace(a);return g?[{kind:'promo',type:'interview',a:a.a,b:g}]:null}},
   {n:'Suspect two',b:'A Promo Battle with {G2}: the alibi falls apart',s:(s,a)=>pro('battle')(s,a)&&susIs(s,a,1),p:a=>{const g=sus(a,1)||anyFace(a);return g?[{kind:'promo',type:'battle',a:a.a,b:g}]:null}},
   {n:'Suspect three',b:'A match against {G3}, the last suspect, who won\'t say a word',s:(s,a)=>{const g=sus(a,2);return g?sVs(s,a.a,g):s.kind==='match'&&sOpps(s,a.a).some(id=>aW(id)&&aW(id).al==='f')},p:a=>{const g=sus(a,2)||anyFace(a);return g?[{kind:'match',type:'singles',vs:[a.a,g]}]:null}}],
  pay:(s,a)=>{if(!sSingles(s)||!sWon(s,a.a))return false;const k=killerOf(a);return k?sOpps(s,a.a).includes(k):sOpps(s,a.a).some(id=>mysterySuspects(a).includes(id))},
  pplan:a=>{const k=killerOf(a)||mysterySuspects(a)[0];return k?[{kind:'match',type:'singles',vs:[a.a,k],win:0}]:null},
  also:(a,s,n)=>{const A=aW(a.a);if(!killerOf(a)){const k=sOpps(s,a.a).find(id=>mysterySuspects(a).includes(id));if(k)mysteryReveal(a,k,n)}const K=aW(a.killer);
   if(K)n.push(`🔪⚖️ Justice: ${A.name} beats ${K.name}, the killer, in the middle of the ring. Case closed.`)},
  win:(a,w,q)=>({mic:1,pop:q==='great'?3:2})},
 daddy:{lane:'mic',i:'🧸',n:'Big Daddy',bstep:0,gets:'Mic and popularity: the kid stays (morale) or goes home (the crowd\'s sympathy: more fans)',
  d:'A 7-year-old turns up in {A}\'s life. It\'s rough at first, then they get the hang of each other, until {B}, the kid\'s real parent, comes back. Right before the end, you decide who the kid goes home with.',
  payoff:'A singles match against {B}, the kid\'s real parent: who the kid goes home with',
  pick:A=>({}),
  stops:[{n:'Special delivery',b:'A Backstage Vignette: a 7-year-old turns up at {A}\'s locker room door',s:vig,p:pVig},
   {n:'Tough at first',b:'A loss: {A:they} can\'t keep one eye on the kid and the other on {A:their} opponent',s:(s,a)=>sLost(s,a.a),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,win:1,oppF:w=>w.id!==a.b}]},
   {n:'Taking care of each other',b:'A Sit-Down Interview: {A:they} and the kid talk about what they\'ve learned from each other',s:iv,p:pIv},
   {n:'Going great',b:'A win, with the kid up on {A:their} shoulders after the bell',s:(s,a)=>sWon(s,a.a),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,win:0,oppF:w=>w.id!==a.b}]}],
  pay:(s,a)=>sSingles(s)&&sVs(s,a.a,a.b),pplan:a=>[{kind:'match',type:'singles',vs:[a.a,a.b]}],
  choice:[{k:'stays',n:'🧸 The kid stays',d:'{A} wins, and the kid stays with {A:them}. {A:They}\'s never been happier.',win:'a'},
   {k:'home',n:'👋 The kid goes home',d:'{B} wins, and the kid goes home with {B:them}. {A} is heartbroken, and the crowd feels it with {A:them}: more fans.',win:'b'}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);if(!a.choice)a.choice=s.win.includes(a.a)?'stays':'home';
   if(a.choice==='stays'){mor(A,6);try{bumpHeat(a.a,a.b,a.q==='great'?35:25,[],'Custody of the kid')}catch(e){}n.push(`🧸 ${A.name} beats ${B.name}. The kid runs into the ring and jumps into ${A.name}'s arms. They're staying together.`)}
   else{mor(A,-3);peace(a.a,a.b,'The kid went home');chemUp(a.a,a.b,1);n.push(`👋 ${B.name} wins. The kid hugs ${A.name} goodbye and goes home with ${aPr(B,'their')} real parent. There isn't a dry eye in the building.`)}},
  win:(a,w,q)=>a.choice==='home'?{mic:1,pop:q==='great'?2:1.5,fans:1.6}:{mic:1,pop:q==='great'?3:2}},
 taxdog:{lane:'trait',i:'🐕',n:'The Tax Dog',bstep:0,autoPay:1,gets:'Popularity, and a brand-new identity: a new ring name, face or heel',
  d:'Years of unpaid taxes catch up with {A}. {A:They} scrambles to make it right, but it\'s too late: the IRS sends THE TAX DOG, who squashes {A:them}, and {A:they} has to start over under a new identity.',
  payoff:'THE TAX DOG: the IRS books the match itself on your next show (nothing to book). Then {A:they} needs a new identity',
  pick:A=>!A.rbDue?{}:null,
  stops:[{n:'Seven years of letters',b:'A Backstage Vignette: a shoebox full of unopened letters from the IRS',s:vig,p:pVig},
   {n:'Creative accounting',b:'A Sit-Down Interview: {A:they} explains why {A:their} tanning bed and {A:their} boat are business expenses',s:iv,p:pIv},
   {n:'Scrambling',b:'A win: every cent of the purse goes to the IRS. It isn\'t enough',s:(s,a)=>sWon(s,a.a),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,win:0}]}],
  pay:()=>false,pplan:()=>null,
  also:(a,s,n)=>{const w=aW(a.a);w.rbArc=AW();w.rbDue=1;n.push(`🕶️ ${w.name} is gone. Nobody has seen ${aPr(w,'them')}. There is, however, a new wrestler in the locker room. Open ${aPr(w,'their')} profile to name the new identity.`)},
  win:(a,w,q)=>({pop:q==='great'?4:2.5})},
 crayon:{lane:'ring',i:'🖍️',n:'The Purple Crayon',bstep:0,gets:'In-ring and popularity, and {B}\'s respect (chemistry and morale)',
  d:'{A}\'s purple crayon can draw anything: a door, a table, a ladder. But it can\'t draw what {A:they} wants most, the respect of {B}, {A:their} mentor. That {A:they}\'ll have to earn.',
  payoff:'A singles match against {B}: no crayon, just wrestling. Respect, earned',
  pick:A=>({}),
  stops:[{n:'The crayon',b:'A Backstage Vignette: {A:they} draws a door on the wall, and walks right through it',s:vig,p:pVig},
   {n:'Drawing a table',b:'A Tables or Ladder match: {A:they} draws the table (or the ladder)',s:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&(s.stip==='tables'||s.stip==='ladder'),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,stip:'tables',oppF:w=>w.id!==a.b}]},
   {n:'Not impressed',b:'A promo with {B}: {A:they} draws {B:them} a portrait. {B:They} doesn\'t even look at it',s:tog,p:pTog('interview')}],
  pay:(s,a)=>sSingles(s)&&sVs(s,a.a,a.b),pplan:a=>[{kind:'match',type:'singles',vs:[a.a,a.b]}],
  also:(a,s,n)=>{const A=aW(a.a),B=aW(a.b);peace(a.a,a.b,'Respect, earned');chemUp(a.a,a.b,a.q==='great'?3:2);mor(A,6);if(B&&B.own==='p')mor(B,3);
   n.push(`🖍️ After the bell, ${B.name} offers ${A.name} a handshake. ${A.name} drops the purple crayon. ${aPr(A,'They')} didn't need it.`)},
  win:(a,w,q)=>({ring:1,pop:q==='great'?2.5:1.5})},
 pills:{lane:'mic',i:'💊',n:'New Pills',bstep:0,gets:'Mic, popularity and a steadier mood (morale)',
  d:'New pills give {A} a solid baseline, and {A:they} finally starts making real progress in therapy: steady in the ring, open on the mic, then a big night that shows it.',
  payoff:'A win in the main event or on a PPV: the work shows',
  pick:A=>({}),
  stops:[{n:'The prescription',b:'A Backstage Vignette: {A:they} picks up the new prescription',s:vig,p:pVig},
   {n:'A solid baseline',b:'A match with a clean finish, win or lose: no shortcuts, no run-ins',s:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&s.fin==='clean'&&!s.ri&&!s.nc,p:a=>[{kind:'match',type:'singles',side:[a.a],n:1}]},
   {n:'Real progress',b:'A Sit-Down Interview: {A:they} talks openly about therapy',s:iv,p:pIv}],
  pay:(s,a)=>sWon(s,a.a)&&sBig(s),pplan:a=>[{kind:'match',type:'singles',side:[a.a],n:1,win:0,main:1}],
  also:(a,s,n)=>{const A=aW(a.a);mor(A,8);n.push(`💊 ${A.name} is doing the work, and it shows.`)},
  win:(a,w,q)=>({mic:1,pop:q==='great'?3:1.5})}});
 ['mystery','daddy','taxdog','crayon','pills'].forEach(k=>{aStopArc(ARCS[k]);ARCS[k].k=k});
 Object.assign(ARC_STORY,{
  mystery:[{id:'party',hook:'Murder mystery',head:'{A}’s murder mystery party goes horribly wrong as someone turns up dead. Now it’s up to {A:them} to investigate a series of suspects before the culprit is revealed and brought to justice in the ring.',txt:{}}],
  daddy:[{id:'kid',hook:'Big Daddy',head:'{A} finds {A:themself} unexpectedly in possession of a 7-year-old child. It’s tough at first, but they learn to take care of each other. Things are going great, until the kid’s real parent comes back into the picture.',txt:{}}],
  taxdog:[{id:'irs',hook:'The Tax Dog',head:'{A}’s years of tax evasion finally comes to light, and now {A:they} must scramble to fix things with the IRS before the IRS sends the TAX DOG',txt:{}}],
  crayon:[{id:'crayon',hook:'Purple crayon',head:'{A}’s magic purple crayon seems to be able to draw anything, but it can’t seem to draw the one thing {A:they} actually wants: the respect of {A:their} mentor',txt:{}}],
  pills:[{id:'pills',hook:'New pills',head:'{A} starts some new pills and it really helps {A:them} find a solid baseline to start making real progress in {A:their} therapy',txt:{}}]});
 Object.assign(ARC_SIZE,{mystery:'m',daddy:'m',taxdog:'m',crayon:'s',pills:'s'});
 Object.assign(ARC_LEAN,{mystery:'chaos',daddy:'cas',taxdog:'chaos'});
 Object.assign(ARC_CAST,{
  daddy:{b:{lab:'The kid\'s real parent',f:(A,w)=>true,r:(A,w)=>aHeat(A.id,w.id)*2+w.pop}},
  crayon:{b:{lab:'The mentor whose respect {A:they} wants',f:(A,w)=>(w.ring||0)>=(A.ring||0)+10||(w.pop||0)>=(A.pop||0)+10,r:(A,w)=>w.ring+aMate(A,w)*3}}});

 /* ---- storylines that only renamed their arc's stops get stops that tell the story (the arc's payoff stays) ---- */
 const SL=(k,id)=>(ARC_STORY[k]||[]).find(x=>x.id===id)||{};
 const road=(k,id,r)=>{const x=SL(k,id);if(x.id)x.road=r};
 const facM=a=>{const t=(S.teams||[]).find(t=>t.id===a.f);return t?t.m.filter(id=>id!==a.a&&aMine(id)):[]};
 const facUp=a=>facM(a).filter(id=>!aW(id).inj);
 const withF=t=>(s,a)=>s.kind==='promo'&&(!t||s.type===t)&&facM(a).some(id=>sTog(s,a.a,id));
 const sameF=(s,a)=>facM(a).some(id=>sSame(s,a.a,id));
 const pF=(t)=>a=>{const m=facUp(a);return m.length?[{kind:'promo',type:t,a:a.a,b:m[0]}]:null};
 const pSameF=a=>{const m=facUp(a);return m.length?[{kind:'match',type:'tag',side:[a.a,m[0]],n:2}]:null};
 const pWin=a=>[{kind:'match',type:'singles',side:[a.a],n:1,win:0}];
 road('faceturn','love',{tell:['Stolen glances','Torn','Love wins'],stops:[
   {n:'Stolen glances',b:'A Backstage Vignette with {B}: their eyes meet across the locker room',s:vigB,p:pVigB},
   {n:'Torn',b:'A match against {B}: {A:they} can\'t bring {A:themself} to hurt {B:them}',s:(s,a)=>sVs(s,a.a,a.b),p:a=>[{kind:'match',type:'singles',vs:[a.a,a.b]}]},
   {n:'Love wins',b:'A Sit-Down Interview with {B}: {A:they} admits how {A:they} feels',s:(s,a)=>iv(s,a)&&tog(s,a),p:pTog('interview')}]});
 road('voice','stutter',{tell:['First words','Finding a rhythm','Speaking up'],stops:[
   {n:'First words',b:'A Backstage Vignette: speech therapy, one word at a time',s:vig,p:pVig},
   {n:'Finding a rhythm',b:'A Sit-Down Interview: slow, but {A:they} gets every word out',s:iv,p:pIv},
   {n:'Speaking up',b:'A Callout: {A:they} calls someone out without a single stumble',s:(s,a)=>s.kind==='promo'&&s.type==='callout'&&s.a===a.a,
    p:a=>{const o=aBest(aRoster([a.a]),w=>w.pop);return o?[{kind:'promo',type:'callout',a:a.a,b:o.id}]:null}}]});
 road('join','love',{tell:['Crossing paths','Falling','Welcome to the family'],stops:[
   {n:'Crossing paths',b:'A Backstage Vignette with someone in {F}: their eyes meet across catering',s:(s,a)=>s.kind==='promo'&&s.type==='vignette'&&s.a===a.a&&facM(a).some(id=>s.ids.includes(id)),p:a=>{const m=facUp(a);return m.length?[{kind:'promo',type:'vignette',a:a.a,b:m[0]}]:null}},
   {n:'Falling',b:'A Sit-Down Interview with someone in {F}: {A:they} can\'t stop smiling',s:withF('interview'),p:pF('interview')},
   {n:'Welcome to the family',b:'On the same side as someone in {F} in a match: {F} makes room',s:sameF,p:pSameF}]});
 road('join','cultjoin',{tell:['The pamphlet','The recruiter','The initiation'],stops:[
   {n:'The pamphlet',b:'A Backstage Vignette: {A:they} reads {F}\'s pamphlet, twice',s:vig,p:pVig},
   {n:'The recruiter',b:'A Sit-Down Interview with someone in {F}: the pitch',s:withF('interview'),p:pF('interview')},
   {n:'The initiation',b:'On the same side as someone in {F} in a match: the initiation',s:sameF,p:pSameF}]});
 road('stakes','dog',{tell:['The dinner','Unforgivable'],stops:[
   {n:'The dinner',b:'A Promo Battle with {B}, who tells {A} what was really in the stew',s:(s,a)=>pro('battle')(s,a)&&tog(s,a),p:pTog('battle',1)},
   {n:'Unforgivable',b:'A Sneak Attack on {B}',s:(s,a)=>s.kind==='promo'&&s.type==='attack'&&tog(s,a),p:pTog('attack')}]});
 road('stakes','custody',{tell:['The bombshell','Fit to be a father'],stops:[
   {n:'The bombshell',b:'A Sit-Down Interview: the DNA results are in',s:iv,p:pIv},
   {n:'Fit to be a father',b:'A Contract Signing with {B}: custody goes on the line',s:(s,a)=>s.kind==='promo'&&s.type==='contract'&&tog(s,a),p:pTog('contract')}]});
 road('torch','movie',{tell:['Casting call','Rehearsals','The handoff'],stops:[
   {n:'Casting call',b:'A Backstage Vignette: {A:they} gets the part',s:vig,p:pVig},
   {n:'Rehearsals',b:'A tag match alongside {B}: {A:they} shows {B:them} the ropes',s:(s,a)=>sSame(s,a.a,a.b),p:pTag},
   {n:'The handoff',b:'A match against {B}: one last test before filming starts',s:(s,a)=>sVs(s,a.a,a.b),p:a=>[{kind:'match',type:'singles',vs:[a.a,a.b]}]}]});
 road('dream','catering',{tell:['The promise','The catering ban'],stops:[
   {n:'The promise',b:'A promo with {B}: they promise the crowd the best match it\'s ever seen',s:tog,p:pTog('interview')},
   {n:'The catering ban',b:'A Promo Battle with {B}: {A} finds out who filed the complaint',s:(s,a)=>pro('battle')(s,a)&&tog(s,a),p:pTog('battle')}]});
 road('shoot','fourth',{stops:[
   {n:'Nothing to lose',b:'A Sit-Down Interview that goes off-script: {A:their} contract, the promotion, the booker',s:iv,p:pIv},
   {n:'Burying everyone',b:'A Callout: {A:they} calls out the person holding the phone',s:(s,a)=>s.kind==='promo'&&s.type==='callout'&&s.a===a.a,
    p:a=>{const o=aBest(aRoster([a.a]),w=>w.pop);return o?[{kind:'promo',type:'callout',a:a.a,b:o.id}]:null}}]});
 road('hometown','proveit',{tell:['Making moves','Calling home','Booking the flight'],stops:[
   {n:'Making moves',b:'A win: one rung up the card',s:(s,a)=>sWon(s,a.a),p:pWin},
   {n:'Calling home',b:'A Backstage Vignette: {A:they} calls home and stretches the truth a little',s:vig,p:pVig},
   {n:'Booking the flight',b:'Another win, so it\'s actually true now',s:(s,a)=>sWon(s,a.a),p:pWin}]});
 road('reunion','toxic',{tell:['Sparks','Back together'],stops:[
   {n:'Sparks',b:'A Backstage Vignette with {B}: the old spark',s:vigB,p:pVigB},
   {n:'Back together',b:'Run in to save {B} after a match',s:(s,a)=>sSave(s,a.a,a.b),p:a=>[{kind:'match',type:'singles',side:[a.b],n:1,oppF:w=>w.id!==a.a,ri:{x:a.a,t:'$opp',k:'save'}}]}]});
 road('passtitle','worthy',{stops:[
   {n:'Nobody left',b:'A title defense win over anyone but {B}: too easy',s:(s,a)=>!!a.t2&&s.title===a.t2&&sWon(s,a.a)&&!s.ids.includes(a.b),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,title:a.t2,win:0,oppF:w=>w.id!==a.b}]},
   {n:'Someone worth it',b:'A promo with {B}, who steps up',s:tog,p:pTog('battle',1)},
   {n:'Sizing up',b:'A tag match alongside {B}: {A:they} sees what {B:they}\'s got',s:(s,a)=>sSame(s,a.a,a.b),p:pTag}]});
 road('copycat','copy',{tell:['The outfit','The catchphrases','The moves'],stops:[
   {n:'The outfit',b:'A Backstage Vignette: {A:they} shows up in {B}\'s gear',s:vig,p:pVig},
   {n:'The catchphrases',b:'A promo (not a vignette): {B}\'s catchphrases, word for word',s:(s,a)=>s.kind==='promo'&&s.ids.includes(a.a)&&s.type!=='vignette',p:pTog('callout')},
   {n:'The moves',b:'A match against anyone but {B}: every move is {B}\'s',s:(s,a)=>s.kind==='match'&&s.ids.includes(a.a)&&!s.ids.includes(a.b),p:a=>[{kind:'match',type:'singles',side:[a.a],n:1,oppF:w=>w.id!==a.b}]}]});
 road('sellout','corp',{stops:[
   {n:'The limo',b:'A Backstage Vignette: a limo, a man in a suit, a business card',s:vig,p:pVig},
   {n:'The offer',b:'A Sit-Down Interview: {A:they} reads the corporation\'s offer out loud',s:iv,p:pIv},
   {n:'Second thoughts',b:'A promo with a friend: {A:they} asks what {A:they} should do',s:(s,a)=>s.kind==='promo'&&!!s.b&&s.ids.includes(a.a)&&s.type!=='attack',
    p:a=>{const A=aW(a.a);const o=aBest(aRoster([a.a]),w=>aMate(A,w)*3+(aMates(a.a).includes(w.id)?20:0)+w.pop/20);return o?[{kind:'promo',type:'interview',a:a.a,b:o.id}]:null}}]});
 const vigs=(k,id,l)=>road(k,id,{tell:l.map(x=>x[0]),stops:l.map(([n,b])=>({n,b:'A Backstage Vignette: '+b,s:vig,p:pVig}))});
 vigs('rebrand','dream',[['Falling asleep','{A:they} dozes off in the locker room'],['Deeper','a dream inside the dream'],['Lucid','{A:they} realizes {A:they}\'s dreaming']]);
 vigs('rebrand','shadow',[['Into the dark','{A:they} steps into the shadow realm'],['Stranger','{A:they} comes back, and something is off'],['Stranger still','{A:they} answers questions nobody asked']]);
 vigs('rebrand','box',[['The box arrives','a big mysterious box is wheeled into the arena'],['Something moves','something moves inside the box'],['It opens soon','the box starts counting down']]);
 vigs('transform','bulk',[['Bulking','{A:they} eats six chicken breasts on camera'],['Bigger','the weight room at 4 a.m.'],['Bigger still','{A:their} gear doesn\'t fit anymore'],['Unrecognizable','nobody recognizes {A:them} in the hallway']]);
}
})();
