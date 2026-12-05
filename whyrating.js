/* ===================== WHY THAT RATING? (v640)
   Every line in a segment's "Why that rating?" says, in plain words, what earned it: who, which crowds, which feud, which
   belt, what was tired or unhappy. rateMatch / finalizePromo call these after the numbers are settled (never in a preview),
   so nothing here changes a rating; it only explains one. The lines still add up to the stars on the plate. */
(function(){
const nm=w=>w&&w.name||'?';
function list(a){a=a.filter(Boolean);if(a.length<=1)return a.join('');if(a.length>4)return a.slice(0,3).join(', ')+` and ${a.length-3} more`;return a.slice(0,-1).join(', ')+' and '+a[a.length-1]}
const CN=g=>(typeof FG_N!=='undefined'&&FG_N[g])||g;
function tierWord(h){return h>=75?'a blood feud':h>=45?'a feud':h>=20?'a rivalry':'just a spark so far'}
function pairWord(v){return v>=6?'crowds made for each other':v>=5?'a great crowd match-up':v>=4?'a strong crowd match-up':v>=3?'a decent crowd match-up':v>=2?'an okay crowd match-up':v>=0?'crowds that don\'t do much for each other':'crowds that clash'}
const sideOf=(m,id)=>m.sides.findIndex(s=>s.includes(id));
function opPairs(sides){const o=[];for(let i=0;i<sides.length;i++)for(let j=i+1;j<sides.length;j++)for(const a of sides[i])for(const b of sides[j])o.push([a,b]);return o}

/* the crowd matchup, split into the parts the player can act on. Their sum is exactly chem in rateMatch. */
function rwChem(m,sides,chem){
 const tagT=TAG_T.includes(m.type),tw=tagT?1:.6;const op=opPairs(sides);const on=op.length;
 const C={pair:{v:0,t:[]},al:{v:0,n:0,d:0},hist:{v:0},tr:{v:0,t:[]},team:{v:0,t:[]}};
 op.forEach(([a,b])=>{const gp=grpParts(a,b),cp=chemParts(a,b);
  C.pair.v+=gp.reduce((s,x)=>s+x.v,0);const g=grpVal(a,b),ex=[];if(g.by)ex.push(`${nm(g.by.w)}'s ${TRAITS[g.by.t].n} trait helps them mesh.`);
  const el=[a,b].filter(w=>typeof trElem==='function'&&trElem(w,g.base));if(el.length)ex.push(`${list(el.map(nm))} ${el.length>1?'are':'is'} in their element, with a trait from their own crowd.`);
  C.pair.t.push({a,b,base:gp[0].v,head:gp[0].t,ex});
  cp.slice(gp.length).forEach(x=>{if(/^(Face vs|Heel vs|Dream match)/.test(x.t)){C.al.v+=x.v;if(x.v>0)C.al.n++;if(x.t==='Dream match')C.al.d++}else if(x.t==='History together')C.hist.v+=x.v;else{let t=x.t;[a,b].forEach(w=>{const f=w.name.split(' ')[0];if(f!==w.name&&(t.startsWith(f+' ')||t.startsWith(f+"'")))t=w.name+t.slice(f.length)});if(t==='Monster vs Underdog'){const mo=hasT(a,'monster')?a:b;t+=` (${nm(mo)} vs ${nm(mo===a?b:a)})`}else if(t==='Two Monsters'||t==='Daredevil spot-fest')t+=` (${nm(a)} and ${nm(b)})`;C.tr.v+=x.v;C.tr.t.push(t)}});
  if(m.tour){const t=tourAl(a,b);C.al.v+=t;if(t)C.al.n++}});
 let tn=0;sides.forEach(s=>{for(let i=0;i<s.length;i++)for(let j=i+1;j<s.length;j++){tn++;teamParts(s[i],s[j]).forEach(x=>{C.team.v+=x.v;C.team.t.push(x.t)})}});
 const out=[];const add=(lab,v,why)=>out.push([lab,v,'b',why]);
 /* crowd pairing */
 {const v=on?C.pair.v/on:0;let why;
  if(on===1){const p=C.pair.t[0];why=`${nm(p.a)} (${grpName(p.a)}) vs ${nm(p.b)} (${grpName(p.b)}): ${pairWord(p.base)}.`;if(p.ex.length)why+=' '+p.ex.join(' ')}
  else{const seen=new Map();C.pair.t.forEach(p=>{const k=p.head;if(!seen.has(k))seen.set(k,p)});const arr=[...seen.values()].sort((x,y)=>y.base-x.base);
   why=`Every matchup across the ring counts, averaged: ${list(arr.slice(0,3).map(p=>`${p.head.replace(/ clash$/,'')} (${pairWord(p.base).replace(/^an? /,'')})`))}.`}
  add('Crowd pairing',v,why)}
 /* face vs heel */
 {const v=on?C.al.v/on:0;let why='';
  if(m.tour)why='In a tournament it\'s about winning, so any pairing plays like face vs heel.';
  else if(on===1){const [a,b]=op[0];const h=a.al==='h'?a:b,f=a.al==='h'?b:a;why=a.al!==b.al?`${nm(h)} is the heel and ${nm(f)} the face: someone to cheer, someone to boo.`:C.al.d?'Two 85+ Ring workers: a dream match, even without a heel.':`Both ${a.al==='f'?'faces, so there\'s nobody to boo':'heels, so there\'s nobody to cheer'}: no lift.`}
  else why=`${C.al.n} of ${on} matchups across the ring are face vs heel.`;
  add('Face vs heel',v,why)}
 if(on)add('History together',C.hist.v/on,C.hist.v>0?'They\'ve had good matches together before.':'Their past matches together haven\'t clicked.');
 if(on)add('Trait matchups',C.tr.v/on,[...new Set(C.tr.t)].join(' · ')+'.');
 if(tn){const v=C.team.v/tn*tw;const t=[...new Set(C.team.t)];add('Partners',v,t.length?t.join(' · ')+'.':'')}
 /* keep it exact: anything left over (rounding, a rule added later) goes to the crowd pairing */
 const s=out.reduce((a,x)=>a+x[1],0);if(Math.abs(s-chem)>1e-6)out[0][1]+=chem-s;
 return out}

function rwMatch(m,ctx,o){const W={};const all=o.all,sides=o.sides,multi=o.multi;
 const S_=sides.map(s=>s.map(w=>w.id));
 /* In-ring work */
 {const rs=all.map(w=>`${nm(w)} ${Math.round(w.ring)}`);let t=all.length>4?`Ring averages ${Math.round(all.reduce((a,w)=>a+w.ring,0)/all.length)} across ${all.length} wrestlers.`:`Ring: ${list(rs)}.`;
  const lo=all.reduce((a,w)=>w.ring<a.ring?w:a,all[0]),hi=all.reduce((a,w)=>w.ring>a.ring?w:a,all[0]);
  if(o.carry)t+=' In a bigger match the two best workers carry it.';else if(all.length>1&&hi.ring-lo.ring>=8)t+=` A match leans toward its weaker worker, so ${nm(lo)} holds it back.`;
  W._ring=t}
 if(o.spark&&o.sparks.length){const s=o.sparks.slice().sort((a,b)=>Math.abs(b.v)-Math.abs(a.v))[0];const a=S.w[s.a],b=S.w[s.b];
  W['How they actually clicked']=`First time ${s.team?'teaming':'in the ring together'}: ${nm(a)} and ${nm(b)} clicked ${o.spark>0?'better':'worse'} than anyone expected. It counts as their history from now on.`}
 if(o.sameB){const cnt={};opPairs(sides).forEach(([a,b])=>fgOf(a).filter(g=>g!=='und'&&fgOf(b).includes(g)).forEach(g=>cnt[g]=(cnt[g]||0)+1));const g=Object.keys(cnt).sort((x,y)=>cnt[y]-cnt[x])[0];
  W['Opponents share a crowd']=`Opponents from the same crowd${g?` (${CN(g)})`:''} give that crowd the match it came for.`}
 if(o.typeB){const f=all.filter(w=>fgOf(w).includes('flip')).length,c=all.filter(w=>fgOf(w).includes('chaos')).length;
  W['Multi-person chaos']=`${list([f?`${f} Flippy`:'',c?`${c} Chaos`:''])} wrestler${f+c>1?'s':''} in a multi-person match: room for wild spots.`}
 if(o.traitB){const l=[],g=(t,ok,say)=>{const ws=all.filter(w=>ok&&hasT(w,t));if(ws.length)l.push(`${TRAITS[t].n}: ${list(ws.map(nm))} ${say}`)};
  g('bigm',ctx.ppv,'rise to a PPV');g('dare',multi||o.st.dare,'thrive in this kind of match');g('show',o.main,'shine in the main event');W.Traits=l.join('. ')+'.'}
 /* Story */
 if(o.heat>0){let bp=null,bh=-1;opPairs(sides).forEach(([a,b])=>{const h=heatOf(a.id,b.id);if(h>bh){bh=h;bp=[a,b]}});
  if(bp)W['Feud heat']=`${nm(bp[0])} vs ${nm(bp[1])} is ${tierWord(bh)} (heat ${Math.round(bh)})${o.big&&o.on>1?', the hottest rivalry in the match':''}. Hotter feuds are worth more${ctx.ppv?', and a PPV makes them count extra':''}.`}
 if(m.title&&S.titles[m.title]){const T=S.titles[m.title];W['Title on the line']=`The ${T.n}${/title|championship|belt/i.test(T.n)?'':' title'} (prestige ${Math.round(T.prestige)}). The bigger the belt, the more it adds.`}
 if(o.boil)W['Boiling over']=`After weeks of talk, ${o.boil} finally got their hands on each other.`;
 if(o.prB){const pr=promiseOf(m);W['Promise payoff']=`The match you promised${pr&&pr.kind==='contract'?' in a contract':pr&&pr.ppv?' for this PPV':''}, delivered.`}
 if(o.owT){const g={};all.forEach(w=>{const k=owedWhy(w,m,ctx);if(k)(g[k]=g[k]||[]).push(nm(w))});W['Getting what they were owed']=`${list(Object.keys(g).map(k=>`${list(g[k])} ${DELIVER_TXT[k]||'got what they were owed'}`))}, and went out hungry.`}
 if(o.hyT)W['Hyped on the mic tonight']='A promo earlier tonight with both sides set this match up.';
 if(o.momB){const up=all.filter(w=>(w.mom||0)>0),dn=all.filter(w=>(w.mom||0)<0);W.Momentum=o.momB>0?`Coming in on a winning streak: ${list(up.map(nm))}.`:`Coming in cold after losses: ${list(dn.map(nm))}.`}
 /* Spectacle */
 if(o.sk!=='std'){const st=STIPS[o.sk]||{};const fit=all.filter(w=>stipBon(w,o.sk,true)>0),bad=all.filter(w=>stipBon(w,o.sk,true)<0);let t='';
  if(fit.length)t=`${st.n} suits ${list(fit.map(nm))}. A stipulation lifts the weaker worker most.`;else if(bad.length)t=`${st.n} doesn't suit ${list(bad.map(nm))}.`;else t=`${st.n} doesn't suit anyone in particular here.`;
  if(o.heat>=50)t+=' A feud this hot (50+) sells the gimmick, too.';else if(fit.length)t+=' A feud with 50+ heat would sell the gimmick for more.';
  W.Stipulation=t}
 {const k=finOf(m),f=o.finB,hot=o.heat>=30,blow=ctx.ppv&&o.heat>=35;const L=FINS[k].n;let t='';
  if(k==='clean')t=blow?'A clean finish to a hot feud (35+) on a PPV: the payoff fans wanted.':'';
  else if(k==='upset'){const u=(m.sides[m.winner]||[]).map(id=>S.w[id]).find(w=>hasT(w,'under'));t=f>0?`An Underdog (${nm(u)}) stole it, and the crowd loved it.`:'An upset from someone who isn\'t an Underdog feels like a fluke.'}
  else t=blow?'Fans wanted a hot PPV feud settled cleanly, not a cheap ending.':hot?'A cheap ending, softened because the feud is hot (30+).':'A cheap ending with no real feud behind it to justify it.';
  if(t)W[L]=t}
 {const l=[];if(ctx.allin)l.push('All In, the biggest night of the year');else if(ctx.ppv)l.push('a PPV crowd');if(ctx.special)l.push('a TV special');if(m.tour)l.push('a tournament match');if(m.xo)l.push('a crossover match');if(isSp(m))l.push(`the ${spName(m)}`);
  if(l.length)W['The occasion']=`Big nights get a bigger reaction: ${list(l)}.`}
 if(o.riB){const r=riOn(m);W['Run-in']=!r?'':o.riB>=1?`${nm(r.X)} running in on ${nm(r.T)} paid off their feud (30+ heat).`:o.riB<0?'A run-in that costs the match feels cheap when disqualifications are on.':'In a no-DQ match, a run-in is part of the chaos.'}
 /* Condition */
 if(o.fatT){const t=all.filter(w=>w.fat>FAT_OK).sort((a,b)=>b.fat-a.fat);W['Tired legs']=`Worn down: ${list(t.map(w=>`${nm(w)} (fatigue ${Math.round(w.fat)})`))}. A week off clears it.`}
 if(o.morT){const lo=all.filter(w=>(w.mor==null?60:w.mor)<MOR_SLUMP),hi=all.filter(w=>(w.mor==null?60:w.mor)>MOR_FIRE);const p=[];
  if(lo.length)p.push(`unhappy and phoning it in: ${list(lo.map(w=>`${nm(w)} (morale ${Math.round(w.mor)})`))}`);if(hi.length)p.push(`fired up: ${list(hi.map(w=>`${nm(w)} (morale ${Math.round(w.mor)})`))}`);
  W.Morale=p.join('; ').replace(/^./,c=>c.toUpperCase())+'.'}
 if(o.lrT){const w=all.find(w=>w.own);W['Locker room mood']=`Your roster's average morale is ${Math.round(lockerMood(w.own))}. Under ${LR_MID}, it drags on every segment.`}
 if(o.ptT)W['Prove them wrong']=`Out to prove everyone wrong after going undrafted: ${list(all.filter(w=>typeof ptwOn==='function'&&ptwOn(w)).map(nm))}.`;
 return W}

function rwPromo(p,ctx,st,mic,who){const W={};const A=ctx.A,B=ctx.B;
 W._ring=`Mic: ${list(who.map(w=>`${nm(w)} ${Math.round(w.mic)}${hasT(w,'mouth')?` (+8 for ${TRAITS.mouth?TRAITS.mouth.n:'their trait'})`:''}`))}.${B&&p.type!=='battle'&&who.length>1?` ${nm(A)} leads it, so their mic counts most.`:''}`;
 const oks=st.oks||[],ok=oks.filter(Boolean).length;if(oks.length)W['Their calls']=`${ok} of ${oks.length} of your calls landed.`;
 if(B&&A){const h=heatOf(A.id,B.id);if(h>0)W['Feud heat']=`${nm(A)} vs ${nm(B)} is ${tierWord(h)} (heat ${Math.round(h)}).`}
 if(st.heat>0)W['Heat they stirred up']='The promo itself got the crowd heated.';
 const l=who.filter(w=>(w.mor==null?60:w.mor)<MOR_SLUMP).map(w=>`${nm(w)} is unhappy (morale ${Math.round(w.mor)})`).concat(who.filter(w=>(w.mor==null?60:w.mor)>MOR_FIRE).map(w=>`${nm(w)} is fired up (morale ${Math.round(w.mor)})`));
 const lr=who[0]&&who[0].own?lockerHit(who[0].own):0;if(lr)l.push(`your roster's average morale is ${Math.round(lockerMood(who[0].own))}`);
 if(typeof ptwOn==='function')who.filter(ptwOn).forEach(w=>l.push(`${nm(w)} is out to prove them wrong`));
 if(l.length)W['Morale & locker room']=l.join('; ').replace(/^./,c=>c.toUpperCase())+'.';
 return W}

/* lines added after the rating (live calls, chants, arcs…) that don't carry their own reason */
const WHY_X={'In-match moments':'How the live calls in this match played out.','Crowd chant':'You booked the wrestler the crowd was chanting for.',
 'Fresh return':'Back after time away, and the crowd was glad to see them.','Debut pop':'A debut: the crowd pops for someone new.',
 'Money in the Bank cash-in':'The briefcase came into play, and the crowd erupted.','Arc building':'A step in one of your arcs: the crowd is invested in where it goes.',
 'Arc payoff':'The payoff of one of your arcs.','Story payoff':'The payoff of one of your arcs.','Creative control':'A wrestler with creative control fought the finish.'};
function arcWhy(ASG){try{if(typeof aTitleOf!=='function'||!ASG)return '';const a=ASG.pay&&ASG.pay[0];if(a)return `The payoff of ${aTitleOf(a)}.`;
 if(ASG.bld)return `A step in ${aTitleOf(ASG.bld)}: the crowd is invested in where it goes.`}catch(e){}return ''}

window.rwChem=rwChem;window.rwMatch=rwMatch;window.rwPromo=rwPromo;window.WHY_X=WHY_X;window.arcWhy=arcWhy;
})();
