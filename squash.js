/* Tony Khan Simulator — Squash matches (v178).
   A quick, one-sided win that builds a wrestler up. The tradeoff: a squash is short and never a great match (it caps around
   2½★), so it's momentum at the cost of show quality.
     • Against local enhancement talent (v1072: one of the game's own prospects, below): costs nothing but the slot. Nobody
       on your roster gets hurt by it.
     • Against someone on your roster: the winner gets more out of beating a name, but the loser pays — the more popular they
       are, the more it costs them (a burial), and their morale takes a hit.
     • The same wrestler squashing week after week gets less each time: the first squash in a stretch of SQ_WIN weeks is
       full value, then 60%, 30%, then nothing.
     • Backfire: squash someone more popular than the winner and the crowd turns on it — the winner loses ground instead.
     • v700: a squash can be for a title (v701: either way — a squashed champion loses it), and a run-in can follow one (after the bell: the finish is set).
   Loaded before the main script; everything here only runs once a game is going. */
'use strict';
const SQ_WIN=6,SQ_DIM=[1,.6,.3,0],SQ_CAP=2.5;
const isSq=m=>!!m&&m.type==='squash';
/* ---- local talent (v1072): the independent wrestlers (KNOWN_RAW, SQ_INDIE popularity or lower) and the gimmick
   acts from the scouting boards (gimmicks.js), plus SQ_LTW invented women, since nearly all of those are men. Meatopia has
   no real wrestlers, so it goes without the first group. They are worked out from the game's seed, never saved, and sit in S.w as hidden (non-enumerable)
   entries: S.w[id] finds one, so a match, the reveal and the history can show them, while everything that lists S.w (free
   agents, the draft, roster counts, the save itself) passes them by. ensureTraits (index.html) puts them in on every load. */
const SQ_LTW=15,SQ_INDIE=50,SQ_CITY={fl:'flip',te:'tech',br:'blood',sh:'chaos',pw:'beef'},isLt=w=>!!w&&!!w.lt;
function sqMake(st,id,n,g,s,al,tier,x){const r=seeded((st.seed||'')+'|lt|'+id),ri=(a,b)=>a+Math.floor(r()*(b-a+1)),T=TIERS[tier]||TIERS.prospect,pop=ri(40,48);
 const w={id,name:n,g,st:s,al,ring:clamp(ri(...T.ring)+(x&&x.ring||0),20,99),mic:clamp(ri(...T.mic)+(x&&x.mic||0),5,99),pop,pop0:pop,own:null,fat:0,inj:0,mor:80,con:0,mom:0,w:0,l:0,last:0,rookie:false,dur:ri(40,85),lt:1,tier};
 if(x){w.gim=x.k;w.bio=x.bio}if(oneDiv(st)&&g==='F'){w.sx='F';w.g='M'}/* one division */if(st.sbs)w.fgc=SQ_CITY[s];/* the city behind their card */
 return sqTr(w)}
function sqTr(w){
 /* their trait is dealt the first time anyone asks: a saved game opens before traits.js has loaded */
 const set=v=>Object.defineProperty(w,'tr',{value:v,enumerable:true,writable:true,configurable:true});
 Object.defineProperty(w,'tr',{enumerable:true,configurable:true,set,get(){set([]);set(autoTraits(w));return w.tr}});return w}
function sqLocals(st){if(!st||!st.w||typeof GIMMICKS==='undefined')return [];const out=[],names=new Set();
 const put=w=>{Object.defineProperty(st.w,w.id,{value:w,enumerable:false,writable:true,configurable:true});if(!w.gim||!GIM[w.gim].old&&!(st.sbs&&w.gim==='cuba3'))out.push(w)};/* a retired act is never offered, but one already booked still resolves. Meatopia has a Cuba Gooding III of its own */
 GIMMICKS.forEach(g=>{put(sqMake(st,'lt-'+g.k,g.n,g.g,g.st,g.al,g.tier,g))});
 /* rid is who they really are: the id they'd have if someone signed them, which finds their look, photo and style */
 if(!st.sbs)KNOWN_RAW.trim().split('\n').forEach(l=>{const f=l.split('|');if(f[8]!=='indie'||+f[6]>SQ_INDIE)return;const w=mkW(f.slice(0,7).join('|'));w.rid=w.pid=w.id;w.id='lt-'+w.id;w.lt=1;if(oneDiv(st)&&w.g==='F'){w.sx='F';w.g='M'}put(sqTr(w))});
 for(let i=0;i<SQ_LTW;i++){const r=seeded((st.seed||'')+'|ltn|'+i),any=l=>l[Math.floor(r()*l.length)];let nm='';do nm=any(FIRST_F)+' '+any(LAST);while(names.has(nm));names.add(nm);
  put(sqMake(st,'lt-w'+i,nm,'F',any(Object.keys(STYLE_N)),any(['f','h']),'prospect'))}
 return out}
/* a created wrestler nobody has signed. Working as local talent costs them nothing but a loss on their record: sqPrep notes
   how they were before the bell, sqAfter puts it back */
const sqMine=w=>!!w&&!w.own&&!!(w.cw||w.sbo),SQ_WAS=new Map(),SQ_KEEP=['inj','ring','mic','pop','mor','mom','momy','strk','fat','feat','lme'];
const sqSigned=w=>[S.w].concat(Object.values(S.farm||{}).map(f=>f&&f.r||{})).some(o=>w.rid?!!o[w.rid]:!!w.gim&&Object.values(o).some(x=>x.gim===w.gim));
/* one for this match: the same division, not already booked, and not an act someone has signed (to a roster or to ROH) */
function sqLocal(W,brand,card,not){if(!W)return null;const used=new Set();(card||[]).forEach(sl=>{if(sl&&sl.d&&sl.k==='match'&&sl.d.sides)sl.d.sides.flat().forEach(x=>x&&used.add(x))});
 const pool=Object.values(S.w).filter(w=>!w.own&&!w.inj&&w.g===W.g&&!w.cw&&w.id!==W.id&&w.id!==not&&!used.has(w.id));
 /* v1074: wrestlers you made (w.cw; w.sbo in Meatopia) while nobody has them signed: a third of the time, when there are any */
 const made=Object.values(S.w).filter(w=>sqMine(w)&&!w.inj&&!w.retd&&w.g===W.g&&w.id!==W.id&&w.id!==not&&!used.has(w.id));if(made.length&&Math.random()<1/3)return made[Math.floor(Math.random()*made.length)];
 let lt=sqLocals(S).filter(w=>w.g===W.g&&w.id!==not&&!used.has(w.id)&&!sqSigned(w));const ind=lt.filter(w=>w.rid);if(Math.random()<Math.min(.5,ind.length/12))lt=ind;/* half the time, an indie name (less often for the women: there are three) */
 if(lt.length)return lt[Math.floor(Math.random()*lt.length)];
 if(!pool.length)return null;
 pool.sort((a,b)=>a.pop-b.pop);const low=pool.filter(w=>w.pop<=45);const l=(low.length?low:pool).slice(0,6);return l[Math.floor(Math.random()*l.length)]}
/* how many squashes this wrestler has won lately (before tonight) */
function sqRecent(id){const l=(S.sqLog&&S.sqLog[id])||[];return l.filter(w=>AW()-w<SQ_WIN).length}
function sqMult(id){return SQ_DIM[Math.min(SQ_DIM.length-1,sqRecent(id))]}
/* does the crowd buy it? Squashing someone more popular backfires */
function sqBackfire(W,L){return !!(W&&L&&L.own&&L.pop>W.pop+5)}
/* the rating: a squash is short, so the winner's star power decides it — capped well below a real match */
function sqStars(m,preview){const W=S.w[m.sides[0][0]],L=S.w[m.sides[1][0]];if(!W||!L)return 1;
 let u=1+(W.pop-40)/40+(W.ring-60)/80;
 if(sqBackfire(W,L))u-=.75;else if(L.own&&L.pop>=70&&L.al==='f')u-=.25;/* fans don't love watching a favorite flattened */
 if(sqMult(W.id)<1)u-=.25*(1-sqMult(W.id));/* the act gets old */
 if(typeof hasT==='function'&&hasT(W,'monster'))u+=.25;/* a Monster flattening someone is what the crowd came for */
 if(!preview)u+=R(-.25,.25);return clamp(u,.5,SQ_CAP)}
/* rateMatch hook: replace the score with the squash rating, keeping the rest of the result intact */
function sqRate(m,res,ctx){const u=sqStars(m,ctx&&ctx.preview);const raw=STAR_BASE+u*STAR_PER;
 res.raw=raw;res.stars=clamp(Math.round(u*4)/4,.25,5);res.lo=clamp(Math.round((u-.5)*4)/4,.25,5);res.hi=clamp(Math.round(Math.min(SQ_CAP,u+.5)*4)/4,.25,5);res.sw=.5;res.risk=0;res.sparks=[];res.unknown=0;
 res.bd={base:raw,det:raw,parts:[['Squash',0]],sq:true,rw:'A squash is short and one-sided, so it tops out around 2½★: the winner\'s star power decides it.'};return res}
function sqCost(L){return {pop:clamp((L.pop-35)*.08,.3,4),mor:L.pop>=70?12:L.pop>=50?7:4}}
function sqGain(W,L){const base=L&&L.own?1+Math.max(0,L.pop-45)*.05:1.5;return base*sqMult(W.id)}
/* before the bell: local talent who got signed (or hurt) in the meantime is swapped for someone else */
function sqPrep(m,brand,card){if(!isSq(m)||!m.sides)return;m.winner=0;m.fin='clean';m.stip='std';delete m.bo;if(m.ri&&m.ri.k==='cost')m.ri.k='attack';
 const W=S.w[m.sides[0][0]];const lid=m.sides[1][0];if(isLt(S.w[lid]))sqLocals(S);/* they start every match fresh */const L=lid&&S.w[lid];
 const sgn=isLt(L)&&sqSigned(L);if(sqMine(L))SQ_WAS.set(lid,Object.fromEntries(SQ_KEEP.map(k=>[k,L[k]])));else SQ_WAS.delete(lid);
 if(m.loc&&(!L||sgn||L.inj||(L.own&&L.own!==brand))){const n=sqLocal(W,brand,card,lid);if(n)m.sides[1]=[n.id]}
 if(m.title&&!eligibleTitles(m).includes(m.title))m.title=''}
/* after the match: the winner's push, the loser's cost, and the log that drives diminishing returns */
function sqAfter(b,m,res,notes){if(!isSq(m)||m.nc)return;const W=S.w[m.sides[0][0]],L=S.w[m.sides[1][0]];if(!W||!L)return;const mine=b==='p'||ON();
 if(sqMine(L)&&SQ_WAS.has(L.id)){const o=SQ_WAS.get(L.id);SQ_KEEP.forEach(k=>{if(o[k]===undefined)delete L[k];else L[k]=o[k]});SQ_WAS.delete(L.id)}
 S.sqLog=S.sqLog||{};const k=sqMult(W.id);
 if(sqBackfire(W,L)){W.pop=clamp(W.pop-.75,1,100);momMove(W,-1,`squashed ${lastOf(L.name)} and it backfired`);morW(L,-4,'Squashed on TV');
  if(mine)notes.push(`😬 The crowd wasn't having it — ${L.name} is the bigger star, and squashing them made ${W.name} look worse, not better.`)}
 else{const g=sqGain(W,L);if(g>0){W.pop=clamp(W.pop+g*(1-W.pop/110),1,100);momMove(W,1,`squashed ${lastOf(L.name)}`);W.mor=clamp(W.mor+3,0,100)}
  if(mine){if(k>=1)notes.push(`💪 ${W.name} ran right through ${L.name}${L.own?'':' (local talent)'} — a statement win that builds them up.`);
   else if(k>0)notes.push(`💪 Another squash for ${W.name}. It still helps, but the crowd has seen this before.`);
   else notes.push(`🥱 ${W.name}'s squashes have stopped meaning anything — give them a real opponent.`)}}
 if(L.own){const c=sqCost(L);L.pop=clamp(L.pop-c.pop,1,100);morW(L,-c.mor,'Squashed on TV');momMove(L,-1,`squashed by ${lastOf(W.name)}`);
  if(mine)notes.push(L.pop>=60?`⚰️ That was a burial — ${L.name} looked like a nobody out there, and they know it.`:`📉 ${L.name} took a beating that'll take a while to live down.`)}
 (S.sqLog[W.id]=(S.sqLog[W.id]||[]).filter(w=>AW()-w<SQ_WIN)).push(AW())}
