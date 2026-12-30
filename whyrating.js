/* ===================== WHY THAT RATING? (v640)
   Every line in a segment's "Why that rating?" says, in plain words, what earned it: who, which crowds, which feud, which
   belt, what was tired or unhappy. rateMatch / finalizePromo call these after the numbers are settled (never in a preview),
   so nothing here changes a rating; it only explains one. The lines still add up to the stars on the plate. */
(function(){
const nm=w=>w&&w.name||'?';
function list(a){a=a.filter(Boolean);if(a.length<=1)return a.join('');if(a.length>4)return a.slice(0,3).join(', ')+` and ${a.length-3} more`;return a.slice(0,-1).join(', ')+' and '+a[a.length-1]}
const CN=g=>(typeof FG_N!=='undefined'&&FG_N[g])||g;
function tierWord(h){return h>=75?'a blood feud':h>=45?'a feud':h>=20?'a rivalry':'just a spark so far'}
function pairWord(v,n){const s=n>1?'s':'';return v>=6?`dream crowd match-up${s}`:v>=5?`great crowd match-up${s}`:v>=4?`strong crowd match-up${s}`:v>=3?`decent crowd match-up${s}`:v>=2?`okay crowd match-up${s}`:v>=0?`flat crowd match-up${s}`:`crowd${s} that clash`}
/* the crowd pairs behind a matchup, one crowd each: "Technical vs Beefy" */
function crowdPairs(a,b,base){const W=typeof FG_S!=='undefined'?FG_S:{},o=[];fgOf(a).forEach(x=>fgOf(b).forEach(y=>{if(grpPair(x,y)===base)o.push(`${W[x]||x} vs ${W[y]||y}`)}));return o}
const sideOf=(m,id)=>m.sides.findIndex(s=>s.includes(id));
function opPairs(sides){const o=[];for(let i=0;i<sides.length;i++)for(let j=i+1;j<sides.length;j++)for(const a of sides[i])for(const b of sides[j])o.push([a,b]);return o}

/* the crowd matchup, split into the parts the player can act on. Their sum is exactly chem in rateMatch. */
function rwChem(m,sides,chem){
 const tagT=TAG_T.includes(m.type),tw=tagT?1:.6;const op=opPairs(sides);const on=op.length;
 const C={pair:{v:0,t:[]},al:{v:0,n:0,d:0},hist:{v:0},tr:{v:0,t:[]},team:{v:0,t:[]}};const nc=isSp(m);
 op.forEach(([a,b])=>{const gp=grpParts(a,b,nc),cp=chemParts(a,b,nc);
  C.pair.v+=gp.reduce((s,x)=>s+x.v,0);const g=grpVal(a,b,nc),ex=[];if(g.by)ex.push(`${nm(g.by.w)}'s ${TRAITS[g.by.t].n} trait`);
  const el=[a,b].filter(w=>typeof trElem==='function'&&trElem(w,g.base));el.forEach(w=>ex.push(`${nm(w)}'s ${trElemT(w).replace(/ boosts the match$/,'')}`));
  C.pair.t.push({a,b,base:gp[0].v,head:gp[0].t,ex});
  cp.slice(gp.length).forEach(x=>{if(/^(Face vs|Heel vs|Dream match)/.test(x.t)){C.al.v+=x.v;if(x.v>0)C.al.n++;if(x.t==='Dream match')C.al.d++}else if(x.t==='History together')C.hist.v+=x.v;else{let t=x.t;[a,b].forEach(w=>{const f=w.name.split(' ')[0];if(f!==w.name&&(t.startsWith(f+' ')||t.startsWith(f+"'")))t=w.name+t.slice(f.length)});if(t==='Monster vs Underdog'){const mo=hasT(a,'monster')?a:b;t+=` (${nm(mo)} vs ${nm(mo===a?b:a)})`}else if(t==='Daredevil spot-fest')t+=` (${nm(a)} and ${nm(b)})`;C.tr.v+=x.v;C.tr.t.push(t)}});
  if(m.tour){const t=tourAl(a,b);C.al.v+=t;if(t)C.al.n++}});
 let tn=0;sides.forEach(s=>{for(let i=0;i<s.length;i++)for(let j=i+1;j<s.length;j++){tn++;teamParts(s[i],s[j]).forEach(x=>{C.team.v+=x.v;C.team.t.push(x.t)})}});
 const out=[];const add=(lab,v,why)=>out.push([lab,v,'b',why]);
 /* crowd pairing */
 {const v=on?C.pair.v/on:0;let why;
  /* "great crowd match-ups: Technical vs Beefy, Flippy vs Beefy · okay crowd match-up: …" */
  const by=new Map(),ex=new Set();C.pair.t.forEach(p=>{const L=by.get(p.base)||new Set();let cp=crowdPairs(p.a,p.b,p.base);if(!cp.length)cp=[p.head.replace(/ clash$/,'')];
   cp.forEach(x=>{const r=x.split(' vs ').reverse().join(' vs ');if(![...by.values()].some(Q=>Q.has(r)))L.add(x)});by.set(p.base,L);p.ex.forEach(x=>ex.add(x))});
  why=[...by.entries()].filter(e=>e[1].size).sort((x,y)=>y[0]-x[0]).slice(0,3).map(([v,L])=>`${pairWord(v,L.size)}: ${[...L].slice(0,4).join(', ')}`).concat([...ex]).join(' · ')
  add('Crowd pairing',v,why)}
 /* face vs heel */
 {const v=on?C.al.v/on:0;let why='';
  if(m.tour)why='tournament: any pairing counts';
  else if(on===1){const [a,b]=op[0];const h=a.al==='h'?a:b,f=a.al==='h'?b:a;why=a.al!==b.al?`${nm(f)} (face) vs ${nm(h)} (heel)`:C.al.d?'dream match: two 85+ Ring workers':`both ${a.al==='f'?'faces: nobody to boo':'heels: nobody to cheer'}`}
  else why=`${C.al.n} of ${on} match-ups face vs heel`;
  add('Face vs heel',v,why)}
 if(on)add('History together',C.hist.v/on,C.hist.v>0?'good matches together before':'past matches didn\'t click');
 /* "Daredevil spot-fest (A, B and C)": one line per trait matchup, every name in it once */
 if(on){const g=new Map();C.tr.t.forEach(t=>{const x=t.match(/^(Daredevil spot-fest) \((.*) and (.*)\)$/),k=x?x[1]:t;if(!g.has(k))g.set(k,new Set());if(x){g.get(k).add(x[2]);g.get(k).add(x[3])}});
  add('Trait matchups',C.tr.v/on,[...g].map(([k,n])=>n.size?`${k} (${list([...n])})`:k).join(' · '))}
 if(tn){const v=C.team.v/tn*tw;const t=[...new Set(C.team.t)];add('Partners',v,t.length?t.join(' · '):'')}
 /* keep it exact: anything left over (rounding, a rule added later) goes to the crowd pairing */
 const s=out.reduce((a,x)=>a+x[1],0);if(Math.abs(s-chem)>1e-6)out[0][1]+=chem-s;
 return out}

function rwMatch(m,ctx,o){const W={};const all=o.all,sides=o.sides,multi=o.multi;
 const S_=sides.map(s=>s.map(w=>w.id));
 /* In-ring work */
 {const rs=all.map(w=>`${nm(w)} ${Math.round(w.ring)}`);let t=all.length>4?`Ring average ${Math.round(all.reduce((a,w)=>a+w.ring,0)/all.length)} (${all.length} wrestlers)`:`Ring: ${rs.join(', ')}`;
  if(o.carry)t+=' · top two workers carry it';
  W._ring=t}
 if(o.spark&&o.sparks.length){const s=o.sparks.slice().sort((a,b)=>Math.abs(b.v)-Math.abs(a.v))[0];const a=S.w[s.a],b=S.w[s.b];
  W['How they actually clicked']=`first ${s.team?'team-up':'meeting'}: ${nm(a)} & ${nm(b)} clicked ${o.spark>0?'better':'worse'} than expected`}
 if(o.sameB){const cnt={};opPairs(sides).forEach(([a,b])=>fgOf(a).filter(g=>g!=='und'&&fgOf(b).includes(g)).forEach(g=>cnt[g]=(cnt[g]||0)+1));const g=Object.keys(cnt).sort((x,y)=>cnt[y]-cnt[x])[0];
  W['Opponents share a crowd']=`same crowd on both sides${g?`: ${CN(g)}`:''}`}
 if(o.typeB){const f=all.filter(w=>fgOf(w).includes('flip')).length,c=all.filter(w=>fgOf(w).includes('chaos')).length;
  W['Multi-person chaos']=`${list([f?`${f} Flippy`:'',c?`${c} Chaos`:''])} in a multi-person match`}
 if(o.traitB){const l=[],g=(t,ok,say)=>{const ws=all.filter(w=>ok&&hasT(w,t));if(ws.length)l.push(`${TRAITS[t].n}: ${list(ws.map(nm))} (${say})`)};
  g('bigm',ctx.ppv,'PPV');g('dare',multi,'wild match');g('show',o.main,'main event');g('mouse',o.plain,'no stipulation');W.Traits=l.join(' · ')}
 if(o.aceT)W['The Ace']=`${list(all.filter(isAce).map(nm))} in the main event`;
 /* Story */
 if(o.heat>0){let bp=null,bh=-1;opPairs(sides).forEach(([a,b])=>{const h=heatOf(a.id,b.id);if(h>bh){bh=h;bp=[a,b]}});
  if(bp)W['Feud heat']=`${nm(bp[0])} vs ${nm(bp[1])}: ${tierWord(bh)} (heat ${Math.round(bh)})${ctx.ppv?' · PPV boost':''}`}
 if(m.title&&S.titles[m.title]){const T=S.titles[m.title];W['Title on the line']=`${T.n} (${typeof presTier==='function'?presTier(T).toLowerCase()+' belt':'prestige '+Math.round(T.prestige)})`}
 if(o.boil)W['Boiling over']=`${o.boil} finally got hands on each other`;
 if(o.prB){const pr=promiseOf(m,true);W['Promise payoff']=`promised match${pr&&pr.kind==='contract'?' (contract)':pr&&pr.ppv?' (PPV)':''} delivered`}
 if(o.owT){const g={};all.forEach(w=>{const k=owedWhy(w,m,ctx);if(k)(g[k]=g[k]||[]).push(nm(w))});W['Getting what they were owed']=Object.keys(g).map(k=>`${list(g[k])} ${k==='pitch'?'has an open pitch':DELIVER_TXT[k]||'got what they were owed'}`).join(' · ')}
 if(o.hyT)W['Hyped on the mic tonight']='set up by a promo earlier tonight';
 if(o.momB){const up=all.filter(w=>(w.mom||0)>0),dn=all.filter(w=>(w.mom||0)<0);W.Momentum=o.momB>0?`win streak: ${list(up.map(nm))}`:`cold after losses: ${list(dn.map(nm))}`}
 /* Spectacle */
 if(o.sk!=='std'){const st=STIPS[o.sk]||{};const fit=all.filter(w=>stipBon(w,o.sk,true)>0),bad=all.filter(w=>stipBon(w,o.sk,true)<0);let t='';
  if(fit.length)t=`${st.n} suits ${list(fit.map(nm))}`;else if(bad.length)t=`${st.n} doesn't suit ${list(bad.map(nm))}`;else t=`${st.n} suits nobody here`;
  /* v921: traits the stipulation brings out count here, not under Traits */
  const tw=all.filter(w=>(typeof trStipFlat==='function'&&trStipFlat(w,o.sk)>0)||(!multi&&st.dare&&hasT(w,'dare')));if(tw.length)t+=` · made for ${list(tw.map(nm))}'s traits`;
  if(o.heat>=50)t+=' · hot feud (50+) sells it';else if(fit.length)t+=' · 50+ heat would sell it more';
  W.Stipulation=t}
 {const k=finOf(m),f=o.finB,hot=o.heat>=30,blow=ctx.ppv&&o.heat>=FEUD_PAY;const L=FINS[k].n;let t='';
  if(k==='clean')t=blow?'clean PPV payoff to a hot feud ('+FEUD_PAY+'+)':'';
  else if(k==='upset'){const u=(m.sides[m.winner]||[]).map(id=>S.w[id]).find(w=>hasT(w,'under'));t=f>0?`Underdog ${nm(u)} stole it`:'upset without an Underdog: a fluke'}
  else t=blow?'hot PPV feud wanted a clean finish':hot?'cheap finish, softened by a hot feud (30+)':'cheap finish, no feud behind it';
  if(t)W[L]=t}
 {const l=[];if(ctx.allin)l.push(typeof WM_WEEK!=='undefined'&&S.week===WM_WEEK?'WrestleMania, the grandest stage of the year':'All In, the biggest night of the year');else if(ctx.ppv)l.push('a PPV crowd');if(ctx.special)l.push('a TV special');if(m.tour)l.push('a tournament match');if(m.xo)l.push('a crossover match');if(isSp(m))l.push(`the ${spName(m)}`);
  if(l.length)W['The occasion']=l.join(' · ')}
 if(o.riB){const r=riOn(m);W['Run-in']=!r?'':o.riB>=1?`${nm(r.X)} on ${nm(r.T)} paid off their feud (30+)`:o.riB<0?'cheap with DQs on':'fits a no-DQ match'}
 /* Condition */
 if(o.fatT){const t=all.filter(w=>w.fat>FAT_OK).sort((a,b)=>b.fat-a.fat);W['Tired legs']=`worn down: ${list(t.map(w=>`${nm(w)} (fatigue ${Math.round(w.fat)})`))}`}
 if(o.morT){const lo=all.filter(w=>(w.mor==null?60:w.mor)<MOR_SLUMP),hi=all.filter(w=>(w.mor==null?60:w.mor)>MOR_FIRE);const p=[];
  const cz=(w,g)=>{const c=typeof moodCause==='function'&&moodCause(w,g);return c?`: ${c}`:''};
  if(lo.length)p.push(`phoning it in: ${list(lo.map(w=>`${nm(w)} (morale ${Math.round(w.mor)}${cz(w,-1)})`))}`);if(hi.length)p.push(`fired up: ${list(hi.map(w=>`${nm(w)} (morale ${Math.round(w.mor)}${cz(w,1)})`))}`);
  W.Morale=p.join(' · ')}
 if(o.lrT){const w=all.find(w=>w.own);W['Locker room mood']=`roster morale ${Math.round(lockerMood(w.own))} (under ${LR_MID})`}
 if(o.morT&&typeof moodLine==='function')W._mw=moodLine(all);
 if(o.ptT)W['Prove them wrong']=`undrafted, out to prove it: ${list(all.filter(w=>typeof ptwOn==='function'&&ptwOn(w)).map(nm))}`;
 return W}

function rwPromo(p,ctx,st,mic,who){const W={};const A=ctx.A,B=ctx.B;
 W._ring=`Mic: ${who.map(w=>`${nm(w)} ${Math.round(w.mic)}${hasT(w,'mouth')?` (+8 ${TRAITS.mouth?TRAITS.mouth.n:'trait'})`:''}`).join(', ')}${B&&p.type!=='battle'&&who.length>1?` · ${nm(A)} leads`:''}`;
 if(B&&A){const h=heatOf(A.id,B.id);if(h>0)W['Feud heat']=`${nm(A)} vs ${nm(B)}: ${tierWord(h)} (heat ${Math.round(h)})`}
 const cz=(w,g)=>{const c=typeof moodCause==='function'&&moodCause(w,g);return c?`: ${c}`:''};
 const l=who.filter(w=>(w.mor==null?60:w.mor)<MOR_SLUMP).map(w=>`${nm(w)} unhappy (morale ${Math.round(w.mor)}${cz(w,-1)})`).concat(who.filter(w=>(w.mor==null?60:w.mor)>MOR_FIRE).map(w=>`${nm(w)} fired up (morale ${Math.round(w.mor)}${cz(w,1)})`));
 if(typeof moodLine==='function')W._mw=moodLine(who);
 const lr=who[0]&&who[0].own?lockerHit(who[0].own):0;if(lr)l.push(`roster morale ${Math.round(lockerMood(who[0].own))}`);
 if(typeof ptwOn==='function')who.filter(ptwOn).forEach(w=>l.push(`${nm(w)} out to prove them wrong`));
 if(l.length)W['Morale & locker room']=l.join(' · ');
 return W}

/* lines added after the rating (in-match moments, chants, arcs…) that don't carry their own reason */
const WHY_X={'In-match moments':'how it went on the night','Crowd chant':'booked who the crowd chanted for',
 'Debut pop':'a debut',
 'Money in the Bank cash-in':'briefcase cash-in','Arc building':'a step in one of your arcs',
 'Arc payoff':'an arc paid off','Story payoff':'an arc paid off','Creative control':'creative control: fought the finish'};
function arcWhy(ASG){try{if(typeof aTitleOf!=='function'||!ASG)return '';const a=ASG.pay&&ASG.pay[0];if(a)return `pays off ${aTitleOf(a)}`;
 if(ASG.bld)return `a step in ${aTitleOf(ASG.bld)}`}catch(e){}return ''}

window.rwChem=rwChem;window.rwMatch=rwMatch;window.rwPromo=rwPromo;window.WHY_X=WHY_X;window.arcWhy=arcWhy;
})();
