/* ===================== STAT CHANGES IN THE REVEAL (v772) =====================
   When a segment moves a wrestler's popularity, ring or mic past a whole number, the reveal shows it under that banner:
   the number counts up or down, and a line says why (a losing streak, a win over a bigger name, a better worker to learn
   from, too many weeks on the mic…).
   Each match or promo is measured on its own: applyMatch / applyPromo take a "before" picture of everyone in it, and the
   segment is closed at the start of the next one (or the end of that show's card), so a wrestler booked twice tonight
   shows each segment's own change. The rows ride on the segment's notes array until airPair hands the night back, then
   land on the segment as seg.sx = [[id, stat 'p'|'r'|'m', before, after, why], …]. Nothing here rolls dice or changes a stat. */
(function(){
const SX_MAX=4;/* rows under one banner, biggest changes first */
const SX_N={p:'Popularity',r:'Ring',m:'Mic'};
/* a row gets the full box only when the stat really moved (a whole point or more in this one segment) for a reason worth
   reading; a small drift that just tips over a whole number, or a routine reason, is a small tick beside the name (v810) */
const SX_BIG=1;
const SX_FILL=/^(|A win|A loss|A flat night|A strong showing, even in defeat|The reps add up week after week|They pick things up fast|Time on the mic adds up|Interviews sharpen the mic|Fans warmed to them on the mic|The promo cost them with the crowd|The vignette built them up)\.?( |$)/;
let PEND=null;/* the segment being measured: {notes, ids, pre, why(id,stat,pre,post)} */
const rd=v=>Math.round(+v||0);
const snap=ids=>{const o={};ids.forEach(id=>{const w=S.w[id];if(w)o[id]={p:w.pop,r:w.ring,m:w.mic,k:w.strk||0}});return o};
const nm=id=>S.w[id]?S.w[id].name:'?';
const cap=t=>t?t.charAt(0).toUpperCase()+t.slice(1):'';
const two=l=>l.filter(Boolean).slice(0,2).map(t=>cap(t)+'.').join(' ');/* the two biggest reasons, one short sentence each */

/* close the segment being measured: every whole-number change, with its reason */
function sxClose(){const P=PEND;PEND=null;if(!P||!P.notes)return;const rows=[];
 try{P.ids.forEach(id=>{const w=S.w[id],a=P.pre[id];if(!w||!a)return;const post={p:w.pop,r:w.ring,m:w.mic,k:w.strk||0};
  ['p','r','m'].forEach(k=>{const x=rd(a[k]),y=rd(post[k]);if(x===y)return;const why=P.why(id,k,a,post)||'';
   rows.push([id,k,x,y,why,Math.abs((+post[k]||0)-(+a[k]||0))>=SX_BIG&&!SX_FILL.test(why)?1:0])})});
  rows.sort((x,y)=>(y[5]-x[5])||(Math.abs(y[3]-y[2])-Math.abs(x[3]-x[2])));
  if(rows.length)P.notes._sx=rows.slice(0,SX_MAX)}catch(e){console.warn('statpop',e)}}

/* why a match moved someone */
function matchWhy(m,res,ctx,pre,th){const all=m.sides.flat(),win=m.nc?[]:(m.sides[m.winner]||[]),st=res.stars,ppv=!!(ctx&&ctx.ppv);
 const MB=typeof MB_SHIFT==='number'?MB_SHIFT:0;
 return (id,k,a,b)=>{const won=win.includes(id),lost=!m.nc&&!won;
  if(k==='r'){const best=all.filter(x=>x!==id&&pre[x]).sort((x,y)=>pre[y].r-pre[x].r)[0];const quick=typeof learnSpd==='function'&&learnSpd(S.w[id],'r')>=1.2;
   const l=[];if(best&&pre[best].r>a.r+5)l.push(`learning from working with ${nm(best)} (Ring ${rd(pre[best].r)})`);
   else if(st>=3.5+MB)l.push(`a ${stars(st)} match — good matches sharpen a worker`);else l.push('the reps add up week after week');
   if(quick)l.push('they pick things up fast');return two(l)}
  if(k!=='p')return '';
  const up=b.p>a.p,exp=Math.max(.5,Math.min(3,(a.p-30)/20))+MB,l=[];
  const losers=all.filter(x=>!win.includes(x)&&pre[x]),big=losers.slice().sort((x,y)=>pre[y].p-pre[x].p)[0];
  const tWon=th&&m.title&&S.titles[m.title]&&!th.includes(id)&&(S.titles[m.title].holders||[]).includes(id);
  if(up){
   if(tWon)l.push(`won the ${S.titles[m.title].n} title`);
   else if(won&&ppv)l.push('a win on pay-per-view');
   if(won&&big&&pre[big].p-a.p>=10)l.push(`beat ${nm(big)}, a bigger name — that rub makes careers`);
   if(st>=exp+.5)l.push(`a ${stars(st)} match — more than fans expect at their level`);
   if(won&&b.k>=3)l.push(`${b.k} wins in a row`);
   if(ctx&&ctx.pos==='me')l.push('main-evented the show');
   if(all.length>=3&&!won){const top=all.slice().sort((x,y)=>pre[y].p-pre[x].p)[0];if(top!==id&&pre[top].p-a.p>=10)l.push(`sharing the ring with ${nm(top)} made them look like a bigger deal`)}
   if(!l.length)l.push(won?'a win':'a strong showing, even in defeat');
   return two(l)}
  if(lost&&b.k<=-4)l.push(`${-b.k} losses in a row — fans stop believing in someone who never wins`);
  else if(lost&&b.k<a.k)l.push(all.length>=3?'they took the fall':'a clean loss');
  if(st<exp-.4)l.push(`a ${stars(st)} match — less than fans expect from someone this over`);
  if(!l.length)l.push(lost?'a loss':'a flat night');
  return two(l)}}

/* why a promo moved someone */
function promoWhy(p,cost){const r=p.res||{};const iv=p.type==='interview';
 return (id,k,a,b)=>{
  if(k==='m')return iv?'Interviews sharpen the mic.':'Time on the mic adds up.';
  if(k==='r')return '';
  if(b.p<a.p){if(cost[id]>0)return `On the mic too many weeks in a row — fans are tuning out. A week off the mic resets it.`;
   return r.stars!=null&&r.stars<2.5?`The promo fell flat (${stars(r.stars)}).`:'The promo cost them with the crowd.'}
  if(p.type==='vignette')return a.p<=(typeof PJOB==='object'?PJOB.und:60)?'The vignette introduced them to a lot of fans.':'The vignette built them up.';
  return r.stars!=null&&r.stars>=3?`The promo landed (${stars(r.stars)}) — fans want to see more of them.`:'Fans warmed to them on the mic.'}}

hookStep('applyMatch','statpop.js: before',{before(c,m,res,ctx,notes){sxClose();try{if(!m||!m.sides||!res||!Array.isArray(notes))return;const ids=m.sides.flat().filter(id=>S.w[id]);const pre=snap(ids);
 const th=m.title&&S.titles[m.title]?(S.titles[m.title].holders||[]).slice():null;PEND={notes,ids,pre,why:matchWhy(m,res,ctx||{},pre,th)}}catch(e){console.warn('statpop',e)}}});
hookStep('applyPromo','statpop.js: before',{before(c,p,notes){sxClose();try{if(!p||!p.res||!Array.isArray(notes))return;const ids=[p.a,p.b].filter(id=>id&&S.w[id]);const cost={};
 ids.forEach(id=>{cost[id]=typeof micPopCost==='function'?micPopCost(id):0});PEND={notes,ids,pre:snap(ids),why:promoWhy(p,cost)}}catch(e){console.warn('statpop',e)}}});
/* the end of a show's card closes its last segment, before the night-wide steps (promises, goals) run */
hookStep('tourSweep','statpop.js: end of the card',{before(){sxClose()}});
hookStep('airPair','statpop.js: rows onto the segments',{before(){PEND=null},after(c,out){sxClose();try{(out&&out.blocks||[]).forEach(b=>(b.segs||[]).forEach(s=>{if(s.notes&&s.notes._sx){s.sx=s.notes._sx;delete s.notes._sx}}))}catch(e){console.warn('statpop',e)}}});

/* the rows under a banner: the number shows the final value, and the reveal counts it from the old one (sxPlay) */
function sxHtml(s){const all=s&&s.sx;if(!Array.isArray(all)||!all.length)return '';const by=[];
 const l=all.filter(r=>r[5]!==0),sm=all.filter(r=>r[5]===0&&S.w[r[0]]);/* rows saved before v810 have no flag: full box */
 const tiny=sm.length?`<div class="mcsxs">${sm.map(([id,k,a,b])=>{const up=b>a;
  return `<span class="sxc ${up?'up':'dn'}"><b>${esc(S.w[id].name)}</b> ${SX_N[k]||k} <b class="sxn" data-a="${a}" data-b="${b}">${b}</b><i>${up?'▲':'▼'}</i></span>`}).join('')}</div>`:'';
 if(!l.length)return tiny;
 l.forEach(r=>{if(!S.w[r[0]])return;let g=by.find(x=>x.id===r[0]);if(!g)by.push(g={id:r[0],l:[]});g.l.push(r)});
 return `<div class="mcsx">${by.map(g=>`<div class="sxr"><b class="sxw">${esc(S.w[g.id].name)}</b>${g.l.map(([id,k,a,b,why])=>{const up=b>a;
  return `<div class="sxl ${up?'up':'dn'}"><div class="sxt"><span class="sxs">${SX_N[k]||k}</span>${why?`<span class="sxy">${esc(why)}</span>`:''}</div><span class="sxv"><s>${a}</s><i>${up?'▲':'▼'}</i><b class="sxn" data-a="${a}" data-b="${b}">${b}</b></span></div>`}).join('')}</div>`).join('')}</div>`+tiny}
/* counts each number from where it was to where it is, one step at a time, once the banner's crowds are in */
function sxPlay(h){if(!h||h.dataset.sxp)return;h.dataset.sxp='1';const ns=[...h.querySelectorAll('.mcsx .sxn,.mcsxs .sxn')];if(!ns.length)return;
 const red=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;if(red)return;
 ns.forEach((n,i)=>{const a=+n.dataset.a,b=+n.dataset.b,d=b>a?1:-1,steps=Math.abs(b-a),gap=Math.max(90,Math.min(260,900/steps));let v=a;n.textContent=a;n.classList.add('tick');
  const t0=350+i*250;for(let j=1;j<=steps;j++)setTimeout(()=>{v+=d;if(!n.isConnected)return;n.textContent=v;n.classList.remove('pop');void n.offsetWidth;n.classList.add('pop');if(v===b)n.classList.remove('tick')},t0+j*gap)})}
if(typeof SR_T==='object'&&SR_T)SR_T.sx=1800;/* the reveal holds this long on a banner with stat changes */
if(typeof srChart==='function')hookStep('srChart','statpop.js: count the numbers',{after(c,out,it){try{if(it&&typeof srHalfEl==='function')sxPlay(srHalfEl(it))}catch(e){console.warn('statpop',e)}}});
Object.assign(window,{sxHtml,sxPlay});

})();
