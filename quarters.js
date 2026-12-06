/* ===================== v462: QUARTER-HOUR RATINGS (the reveal's scoreboard) =====================
   The two-show reveal (index.html srStage) used to be a tug of war on star ratings. The night is won on fans now, so the
   reveal draws the overnights instead: each show's line of fans gained tonight, one segment at a time. A segment's
   plate lands (cards, stars, crowd symbols), then that show's line draws to its point with the segment's number
   next to it. The main event is the overrun at the right edge.
   Each segment's fans come from airing (fbSplit in fanbase.js, stored as seg.fd / seg.fi on the block's segments) and add
   up to the show's real fan change tonight, which is also what decides the night. Old saves without them share the
   night's fans out evenly. */
const QH_W=320,QH_H=176,QH_L=36,QH_R=312,QH_T=12,QH_B=148;
/* the segment's fans; fd is missing on shows aired before v462 */
function qhFd(o,it){if(!it)return 0;const s=it.s;if(s.fdr!=null)return s.fdr;if(s.fd!=null)return s.fd;const b=it.b,n=b.segs.length||1;
 const tot=o.fans&&o.fans[b.brand]!=null?o.fans[b.brand]:0;return Math.round(tot/n)}
/* v578: every printed fan number is in tenths of a K, and a show's segments + bell are rounded together (qhTenthsTo, at airing)
   so the printed lines add up to the printed total */
function qhFmt(v){v=Math.round(v||0);const t=Math.round(Math.abs(v)/100);if(!t)return '+0';if(Math.abs(v)>=1e6)return (v>=0?'+':'−')+fmtFans(Math.abs(v));return (v>=0?'+':'−')+(t/10).toFixed(1)+'K'}
/* tenths of a K for each value, adding up to exactly `target` tenths (largest remainders) */
function qhTenthsTo(vals,target){const x=vals.map(v=>v/100),f=x.map(Math.floor);let need=target-f.reduce((a,v)=>a+v,0);const ord=x.map((v,i)=>[v-f[i],i]).sort((a,b)=>b[0]-a[0]);
 for(let k=0;need>0&&ord.length;k=(k+1)%ord.length){f[ord[k][1]]++;need--}
 for(let k=ord.length-1;need<0&&ord.length;k=(k+ord.length-1)%ord.length){f[ord[k][1]]--;need++}return f}
/* the chart's columns: one per head-to-head round (crossover rounds stay off the chart) */
/* v465: after the bell — the night-wide part of each show's fans (block.fn, its receipt block.bell) gets its own last column */
function qhBn(o,br){const b=o.blocks.find(x=>x.brand===br);return b&&b.fn!=null?(b.fnr!=null?b.fnr:b.fn):null}
function qhHasBell(o,brs){return (brs||['p','ai']).some(br=>qhBn(o,br)!=null)}
function qhInit(R,brs,cols,col){brs=brs||R.ks||['p','ai'];col=col||(R.o&&R.o.col)||null;cols=cols||R.slots||R.rounds.filter(r=>!r.x);const bell=qhHasBell(R.o,brs);const ob=f=>Object.fromEntries(brs.map(b=>[b,f()]));
 R.qh={cols,bell,brs,col:col||null,n:cols.length+(bell?1:0),pts:ob(()=>[{c:0,v:0}]),sum:ob(()=>0),lab:{},ic:ob(()=>({})),lim:2000,shown:null,k:0,fresh:{}};}
function qhCol(rd){const R=SRV;return R&&R.qh?R.qh.cols.indexOf(rd)+1:0}
function qhRdOf(it){const ks=SRV.ks||['p','ai'];return (SRV.qh&&SRV.qh.cols||SRV.rounds).find(r=>ks.some(k=>r[k]===it))}
/* a half landed: that show's line moves one column */
function qhPush(it){const R=SRV;if(!R||!R.qh||!R.two||!it)return;const br=it.b.brand;if(!R.qh.pts[br])return;const rd=qhRdOf(it);if(!rd)return;
 const c=qhCol(rd),P=R.qh.pts[br];/* v651: slots this show had nothing in hold its line flat */for(let j=P[P.length-1].c+1;j<c;j++)if(R.qh.cols[j-1]&&!R.qh.cols[j-1][br])P.push({c:j,v:R.qh.sum[br],d:null});
 qhPushAt(br,c,qhFd(R.o,it),it.s.fi)}
/* a segment landed in column c: that show's line moves there by its fans */
function qhPushAt(br,c,d,fi){const R=SRV;if(!R||!R.qh||!R.qh.pts[br])return;R.qh.sum[br]+=d;R.qh.pts[br].push({c,v:R.qh.sum[br],d});R.qh.fresh[br]=true;R.qh.lab[br]=c;
 R.qh.ic[br][c]=fi||[];qhDraw()}
/* a round where one show had nothing in that slot: its line holds flat through the column */
function qhHold(rd){const R=SRV;if(!R||!R.qh||!R.two)return;const c=qhCol(rd);R.qh.brs.forEach(br=>{if(rd[br])return;const P=R.qh.pts[br];if(P[P.length-1].c>=c)return;P.push({c,v:R.qh.sum[br],d:null})});qhDraw()}
function qhX(c){const n=SRV.qh.n||1;return QH_L+(QH_R-QH_L)*c/n}
/* the scale only ever widens, in round steps, so a point never sits off the chart and the axis never gives the ending away */
function qhLim(){const Q=SRV.qh;let m=0;Q.brs.forEach(b=>Q.pts[b].forEach(p=>m=Math.max(m,Math.abs(p.v))));
 const st=[2e3,5e3,10e3,20e3,30e3,50e3,75e3,100e3,150e3,200e3,300e3,500e3,750e3,1e6,2e6,5e6];while(Q.lim<m*1.08){const nx=st.find(x=>x>Q.lim);if(!nx){Q.lim=m*1.2;break}Q.lim=nx}return Q.lim}
/* v472: once the crowds table is up the chart folds to a shorter strip (k 0→1), so the table and the tap fit on screen */
const QH_FOLD=(QH_B-QH_T)*.5;
function qhBot(){const Q=SRV&&SRV.qh;return QH_B-(Q?Q.k||0:0)*QH_FOLD}
function qhY(v,lim){const B=qhBot(),mid=(QH_T+B)/2;return mid-(v/lim)*(B-QH_T)/2}
function qhSvg(){const Q=SRV.qh,QB=qhBot(),QHh=QH_H-(Q.k||0)*QH_FOLD,n=Q.cols.length,tgt=qhLim(),lim=Q.shown||tgt,y0=qhY(0,lim);const meX1=Q.bell?(qhX(n)+qhX(n+1))/2:QH_R;
 const grid=[lim,lim/2,0,-lim/2,-lim].map(v=>{const y=qhY(v,lim);return `<line x1="${QH_L}" y1="${y}" x2="${QH_R}" y2="${y}" class="${v?'qhg':'qhz'}"/>${Math.abs(v)===lim||!v?`<text x="${QH_L-5}" y="${y+3.5}" class="qhax" text-anchor="end">${v?qhFmt(v>0?tgt:-tgt):'0'}</text>`:''}`}).join('');
 const meX=n>1?(qhX(n-1)+qhX(n))/2:QH_L;
 const over=Q.cols[n-1]&&Q.cols[n-1].main?`<rect x="${meX}" y="${QH_T-4}" width="${meX1-meX+(Q.bell?0:4)}" height="${QB-QH_T+8}" class="qhov"/>${(Q.k||0)<.5?`<text x="${(meX+meX1)/2}" y="${QB+1}" class="qhovt" text-anchor="middle">${Q.bell?'Over':'Overrun'}</text>`:''}`:'';
 const xl=Q.cols.map((r,i)=>`<text x="${qhX(i+1)}" y="${QB+16}" class="qhxl${r.main?' me':''}" text-anchor="middle">${r.main?'ME':i+1}</text>`).join('')+(Q.bell?`<text x="${qhX(n+1)}" y="${QB+16}" class="qhxl" text-anchor="middle">🔔</text>`:'');
 const sc=(br,pr)=>Q.col&&Q.col[br]?` style="${pr}:${Q.col[br]}"`:'';
 const line=br=>{const P=Q.pts[br];let h='';for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];const nw=Q.fresh[br]&&i===P.length-1&&!SRV.inst;
   h+=`<line x1="${qhX(a.c)}" y1="${qhY(a.v,lim)}" x2="${qhX(b.c)}" y2="${qhY(b.v,lim)}" data-a="${a.v}" data-b="${b.v}" pathLength="1" class="qhl ${br}${nw?' nw':''}${nw&&Q.cols[b.c-1]&&Q.cols[b.c-1].main?' sl':''}"${sc(br,'stroke')}/>`}
  const L=P[P.length-1];if(P.length>1)h+=`<circle cx="${qhX(L.c)}" cy="${qhY(L.v,lim)}" data-v="${L.v}" r="4.5" class="qhd ${br}${Q.fresh[br]&&!SRV.inst?' nw':''}"${sc(br,'fill')}/>`;return h};
 /* only each show's latest number is on the chart; the higher point's sits above it, the lower one's below */
 const lab=()=>{const out=[];const L={};Q.brs.forEach(br=>{const P=Q.pts[br],q=P[P.length-1];if(P.length>1&&q.d!=null&&Q.lab[br]===q.c)L[br]=q});
  const Y={};Q.brs.forEach(br=>{const q=L[br];if(!q)return;const oth=Q.brs.filter(x=>x!==br&&L[x]&&L[x].c===q.c);const up=!oth.length?q.v>=0:oth.every(x=>q.v>=L[x].v);Y[br]=qhY(q.v,lim)+(up?-9:16)});
  if(Q.brs.length===2){const [a,b]=Q.brs;
   /* two labels in the same column never sit on top of each other */
   if(Y[a]!=null&&Y[b]!=null&&L[a].c===L[b].c&&Math.abs(Y[a]-Y[b])<15){const hi=Y[a]<=Y[b]?a:b,lo=hi===a?b:a,m=(Y[a]+Y[b])/2;Y[hi]=m-7.5;Y[lo]=m+7.5}}
  else{const ks=Q.brs.filter(b=>Y[b]!=null).sort((a,b)=>Y[a]-Y[b]);for(let i=1;i<ks.length;i++)if(L[ks[i]].c===L[ks[i-1]].c&&Y[ks[i]]-Y[ks[i-1]]<15)Y[ks[i]]=Y[ks[i-1]]+15}
  Q.brs.forEach(br=>{const q=L[br];if(!q)return;const x=qhX(q.c),y=Y[br];const end=x>QH_R-30;
   out.push(`<text x="${end?x-7:x+7}" y="${y}" data-v="${q.v}" data-o="${(y-qhY(q.v,lim)).toFixed(2)}" class="qhn ${br}${Q.fresh[br]&&!SRV.inst?' nw':''}" text-anchor="${end?'end':'start'}"${sc(br,'fill')}>${qhFmt(q.d)}</text>`)});return out.join('')};
 return `<svg viewBox="0 0 ${QH_W} ${QHh}" class="qhsvg" role="img" aria-label="Fans gained tonight, segment by segment">${over}${grid}${xl}${Q.brs.slice().reverse().map(line).join('')}${lab()}</svg>`}
/* the crowds each segment moved, in a row under the chart — yours, unless the other booker's total is picked */
function qhIcons(){const Q=SRV.qh;if(typeof fgIc!=='function')return '';const I=Q.ic[SRV.who||'p']||{};return Object.keys(I).map(c=>{const l=(I[c]||[]).slice(0,2);if(!l.length)return '';
 return `<span class="qhic" style="left:${(qhX(+c)/QH_W*100).toFixed(2)}%">${l.map(([g,s])=>`<i class="fg-${g}">${fgIc(g)}<b>${s>0?'▲':'▼'}</b></i>`).join('')}</span>`}).join('')}
/* v471: when the scale widens, the lines already drawn ease down to it instead of jumping */
function qhDraw(){const el=document.getElementById('qh-chart');if(!el||!SRV||!SRV.qh)return;const Q=SRV.qh,tgt=qhLim();
 if(Q.raf){cancelAnimationFrame(Q.raf);Q.raf=0}
 if(Q.shown==null||SRV.inst||tgt<Q.shown||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches))Q.shown=tgt;
 el.innerHTML=qhSvg()+`<div class="qhics">${qhIcons()}</div>`;Q.fresh={};if(Q.shown<tgt)qhEase(el,Q.shown,tgt)}
function qhEase(el,from,to){const Q=SRV.qh,t0=performance.now(),D=550;
 const step=now=>{const k=Math.min(1,(now-t0)/D),e=1-Math.pow(1-k,3),L=from+(to-from)*e;Q.shown=L;
  el.querySelectorAll('line[data-a]').forEach(l=>{l.setAttribute('y1',qhY(+l.dataset.a,L));l.setAttribute('y2',qhY(+l.dataset.b,L))});
  el.querySelectorAll('circle[data-v]').forEach(c=>c.setAttribute('cy',qhY(+c.dataset.v,L)));
  el.querySelectorAll('text[data-v]').forEach(t=>t.setAttribute('y',qhY(+t.dataset.v,L)+(+t.dataset.o)));
  Q.raf=k<1?requestAnimationFrame(step):0};Q.raf=requestAnimationFrame(step)}
/* v463: the chart is the scoreboard — it sits at the top of the stage, with each show's name and running total in its line's
   colour (ids srs-p / srs-ai, which srDone and srFinal update) */
function qhHtml(R,G,Rv){qhInit(R);const ks=R.qh.brs,many=ks.length>2;
 const nm=(k,i)=>R.nm?R.nm[k]:i?Rv:G;
 return `<div class="qhwrap"><div class="qhcap"><span>The overnights</span><em id="qh-sub">Fans gained tonight</em></div><div class="qhleg${many?' many':''}"${many?` style="grid-template-columns:repeat(${ks.length>3?2:ks.length},1fr)"`:''}>${ks.map((k,i)=>`<div class="qht ${many?'n':k}" id="srs-${k}"${many&&R.qh.col&&R.qh.col[k]?` style="--c:${R.qh.col[k]}"`:''}><span>${esc(nm(k,i))}</span><b>+0</b><em>So far</em></div>`).join('')}</div><div class="qhchart" id="qh-chart">${qhSvg()}</div></div>`}
/* a colour for each seat in a league, the same on the TV and the phones */
function qhColor(k){return ['#c8302a','#5aa8ec','#e8662a','#5fcf8c'][(+String(canonKey(k)).slice(1)||0)%4]}
/* the plate's crowds: which crowds this segment moved, no numbers */
/* v578: a segment that landed under the stars its crowd expects wears the "under the bar" mark beside its stars */
const QH_LO_IC='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16" /><path d="M12 9v9M7.5 14 12 18.5 16.5 14"/></svg>';
function qhLoIcon(s){const lo=s&&s.lo;if(!lo)return '';const who=typeof FG_N!=='undefined'&&FG_N[lo.g]?FG_N[lo.g]:'the crowd';return `<i class="twlo" title="Under what ${esc(who)} expect (${lo.b.toFixed(2).replace(/0$/,'')}★)">${QH_LO_IC}</i>`}
function qhPlateIcons(s){const lo=qhLoIcon(s);const l=s&&s.fi;if((!l||!l.length||typeof fgIc!=='function')&&!lo)return '';if(!l||!l.length||typeof fgIc!=='function')return `<span class="twfi">${lo}</span>`;return `<span class="twfi">${lo}${l.map(([g,v])=>`<i class="fg-${g}" title="${FG_N[g]}">${fgIc(g)}<b>${v>0?'▲':'▼'}</b></i>`).join('')}</span>`}
/* who won the night: the most fans gained tonight; the show rating breaks a tie */
function qhNight(o){const ks=o.ks||['p','ai'];const sum=br=>{const b=o.blocks.find(x=>x.brand===br);if(!b)return null;if(b.segs.some(s=>s.fd!=null))return b.segs.reduce((a,s)=>a+(s.fd||0),0)+(b.fn||0);
  if(o.fb&&o.fb[br]&&typeof fbNight==='function')return fbNight(o.fb[br]);return o.fans&&o.fans[br]!=null?o.fans[br]:null};
 const t=ks.map(sum);if(t.some(v=>v==null))return null;const m=Math.max(...t);let w=ks.filter((k,i)=>t[i]===m);if(w.length===1)return w[0];
 const r=o.ratings||{};if(w.some(k=>r[k]==null))return 'tie';const mr=Math.max(...w.map(k=>r[k])),b=w.filter(k=>mr-r[k]<1e-9);return b.length===1?b[0]:'tie'}
function qhTotal(o,br){const b=o.blocks.find(x=>x.brand===br);return b?b.segs.reduce((a,s,i)=>a+qhFd(o,{s,b}),0)+(b.fnr!=null?b.fnr:b.fn||0):0}
/* the bell: both lines take their night-wide step together. Safe to call twice. */
function qhBell(inst){const R=SRV;if(!R||!R.qh||!R.qh.bell||R.qh.rung)return false;R.qh.rung=true;const c=R.qh.n,was=R.inst;if(inst)R.inst=true;
 R.qh.brs.forEach(br=>{const d=qhBn(R.o,br)||0;R.qh.sum[br]+=d;R.qh.pts[br].push({c,v:R.qh.sum[br],d});R.qh.fresh[br]=true;R.qh.lab[br]=c});qhDraw();R.inst=was;return true}
/* the bell's plate (v503): a receipt of what moved each show's fans beyond its segments. Every line has its size and the
   lines add up to the total. Biggest first; the small ones sit behind a "more" row (one combined line on the TV, which can't be tapped). */
const QH_ROWS=4,QH_TV_ROWS=6;
/* tenths of a K, rounded so the printed lines add up to the printed total */
function qhTenths(vals){const x=vals.map(v=>v/100),f=x.map(Math.floor);let need=Math.round(x.reduce((a,v)=>a+v,0))-f.reduce((a,v)=>a+v,0);
 x.map((v,i)=>[v-f[i],i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{if(need>0){f[i]++;need--}});return f}
function qhAmt(t){return t?(t>0?'+':'−')+(Math.abs(t)/10).toFixed(1)+'K':'0'}
function qhBellHtml(br,who){const o=SRV.o,b=o.blocks.find(x=>x.brand===br);
 const head=`<div class="twh ${br} dn nt qhbell"><div class="twhd"><span class="twl">${esc(who)}</span></div>`;
 if(!b||!b.bell)return head+'<div class="qhwhy muted">Nothing else moved</div></div>';
 const them=o.blocks.filter(x=>x.brand!=='x').length>2?'other shows':srNm(br==='p'?'ai':'p');
 const t=qhTenths(b.bell.map(x=>x[1]));const rows=b.bell.map(([l],i)=>[l.replace('{them}',them),t[i]]).filter(x=>x[1]);
 const sum=t.reduce((a,v)=>a+v,0),tv=!!SRV.tv,max=tv?QH_TV_ROWS:QH_ROWS,cut=rows.length>max?max-1:rows.length;
 const row=([l,v])=>`<div class="qhwhy"><span>${esc(l)}</span><b class="${v>0?'good':'bad'}">${qhAmt(v)}</b></div>`;
 const rest=rows.slice(cut),rs=rest.reduce((a,x)=>a+x[1],0);
 const more=!rest.length?'':tv?row([`${rest.length} smaller changes`,rs]):`<details class="qhmore"><summary class="qhwhy"><span>${rest.length} more</span><b class="${rs>0?'good':rs<0?'bad':''}">${qhAmt(rs)}</b></summary>${rest.map(row).join('')}</details>`;
 const cv=b.conv&&b.conv.length?`<div class="qhcv">Casuals converted, none lost: ${b.conv.map(([g,v])=>`${fbK(v)} to ${esc(FG_N[g])}`).join(', ')}</div>`:'';
 return head+(rows.length?rows.slice(0,cut).map(row).join('')+more+`<div class="qhwhy qhsum"><span>After the bell</span><b class="${sum>0?'good':sum<0?'bad':''}">${qhAmt(sum)}</b></div>`:'<div class="qhwhy muted">Nothing else moved</div>')+cv+'</div>'}
/* v472: fold the chart for the crowds table; instant on Skip and with reduced motion */
function qhFold(inst){const R=SRV;if(!R||!R.qh||R.qh.k>=1)return;const Q=R.qh,el=document.getElementById('qh-chart');if(Q.raf){cancelAnimationFrame(Q.raf);Q.raf=0}Q.shown=qhLim();
 const draw=()=>{if(el)el.innerHTML=qhSvg()+`<div class="qhics">${qhIcons()}</div>`};
 if(inst||R.inst||!el||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){Q.k=1;Q.fresh={};return draw()}
 const k0=Q.k,t0=performance.now(),D=450;Q.fresh={};
 const step=now=>{const t=Math.min(1,(now-t0)/D),e=1-Math.pow(1-t,3);Q.k=k0+(1-k0)*e;draw();Q.raf=t<1?requestAnimationFrame(step):0};Q.raf=requestAnimationFrame(step)}
Object.assign(window,{qhColor,qhFold,qhBell,qhBellHtml,qhHtml,qhInit,qhSvg,qhPush,qhPushAt,qhHold,qhDraw,qhPlateIcons,qhNight,qhFmt,qhFd,qhTotal,qhTenths});
(function(){const c=document.createElement('style');c.textContent=`
.qhwrap{margin:8px 0 2px}
.qhwhy{display:flex;gap:10px;align-items:baseline;justify-content:space-between;font-size:14px;line-height:1.3;margin:3px 0;text-align:left}.qhwhy span{min-width:0}.qhwhy b{white-space:nowrap;font:900 italic 16px/1 'BC',sans-serif}
.qhsum{border-top:1px solid var(--line);padding-top:5px;margin-top:5px;font-weight:700}.qhsum b{font-size:19px}
.qhmore summary{list-style:none;cursor:pointer;color:var(--mut);min-height:28px;margin:0;align-items:center;-webkit-tap-highlight-color:transparent}.qhmore summary::-webkit-details-marker{display:none}
.qhmore summary span::after{content:' ▾'}.qhmore[open] summary span::after{content:' ▴'}.qhmore[open] summary b{visibility:hidden}
.twh.qhbell .qhwhy{font-size:13px;margin:1px 0}.twh.qhbell .qhwhy b{font-size:15px}.twh.qhbell .qhsum b{font-size:17px}.twh.qhbell .qhsum{padding-top:4px;margin-top:2px}
body:not(.tv) .srv.qh .twh.qhbell{gap:1px;padding-top:6px;padding-bottom:6px}
.qhcv{font-size:12px;line-height:1.3;color:var(--mut);margin-top:3px;text-align:left}
.qhleg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:4px 0 6px}
.qht{display:flex;align-items:baseline;gap:7px;min-width:0;padding:6px 10px;background:#141417;box-shadow:inset 3px 0 0 var(--gold),inset 0 0 0 1px var(--line)}
.qht.ai{flex-direction:row-reverse;box-shadow:inset -3px 0 0 var(--heel),inset 0 0 0 1px var(--line)}
.qht span{font:700 11px/1 'BC',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--mut);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qht.p span{color:var(--gold)}
.qht b{font:900 italic 22px/1 'BC',sans-serif;margin-left:auto;color:var(--gold);white-space:nowrap}.qht.ai b{margin-left:0;margin-right:auto;color:var(--heel)}
.qht em{display:none}.qht.win{box-shadow:inset 3px 0 0 var(--gold),inset 0 0 0 1px var(--gold)}.qht.ai.win{box-shadow:inset -3px 0 0 var(--heel),inset 0 0 0 1px var(--gold)}
.qht.tap{cursor:pointer;min-height:44px;align-items:center;-webkit-tap-highlight-color:transparent;transition:opacity .2s}
.qht.tap:not(.sel){opacity:.55}
.qht.tap.sel{background:#2b2618}.qht.ai.tap.sel{background:#2e1b19}
.qht.tap.sel::after{content:'';position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid transparent;border-bottom:0;border-top-color:var(--gold)}
.qht.ai.tap.sel::after{border-top-color:var(--heel)}
.qht{position:relative}
.qht b.punch{animation:twPunch .5s cubic-bezier(.2,1.6,.4,1)}
.srv.qh .twpair{min-height:0;justify-content:flex-start}
.srv.qh .qhwrap,.srv.qh .twpair{transition:opacity .35s ease,filter .35s ease}
.srv.qh.dim .qhwrap{position:relative;z-index:2}
.srv.qh.qf-p .qhwrap{opacity:.3;filter:saturate(.4)}
.srv.qh.qf-c .twpair{opacity:.3;filter:saturate(.4)}
body:not(.tv) .srv.qh{min-height:min(760px,calc(100dvh - 100px))}
.srv.qh .twrd{margin:8px 0 6px}
body:not(.tv) .srv.qh .twcd .tkc{--w:58px;width:58px}
body:not(.tv) .srv.qh .twps.cards{gap:8px}
body:not(.tv) .srv.qh .twh{gap:5px;padding-top:8px;padding-bottom:8px}
.qhcap{display:flex;justify-content:space-between;align-items:baseline;padding:0 2px 2px}
.qhcap span{font:900 italic 13px/1 'BC',sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--text)}
.qhcap em{font:700 10px 'BC',sans-serif;font-style:normal;letter-spacing:.14em;text-transform:uppercase;color:var(--mut)}
.qhchart{position:relative;background:#141417;box-shadow:inset 0 0 0 1px var(--line);padding:2px 0}.qhchart:has(.qhic){padding-bottom:22px}
.qhsvg{display:block;width:100%;height:auto;overflow:visible}
.qhg{stroke:rgba(255,255,255,.06);stroke-width:1}.qhz{stroke:rgba(255,255,255,.22);stroke-width:1;stroke-dasharray:3 3}
.qhax{fill:var(--mut);font:700 9px 'BC',sans-serif;letter-spacing:.04em}
.qhxl{fill:var(--mut);font:700 10px 'BC',sans-serif}.qhxl.me{fill:var(--red)}
.qhov{fill:rgba(242,193,78,.07)}.qhovt{fill:rgba(242,193,78,.55);font:700 9px 'BC',sans-serif;letter-spacing:.14em;text-transform:uppercase}
.qhl{stroke-width:3;stroke-linecap:round;fill:none}.qhl.p{stroke:var(--gold)}.qhl.ai{stroke:var(--heel)}
.qhl.nw{stroke-dasharray:1;stroke-dashoffset:1;animation:qhDraw .7s cubic-bezier(.4,.1,.3,1) forwards}.qhl.nw.sl{animation-duration:1.6s}
@keyframes qhDraw{to{stroke-dashoffset:0}}
.qhd.p{fill:var(--gold)}.qhd.ai{fill:var(--heel)}.qhd{stroke:#141417;stroke-width:2}
.qhd.nw{opacity:0;animation:qhPop .35s cubic-bezier(.2,1.6,.4,1) .65s forwards;transform-box:fill-box;transform-origin:center}
.qhl.sl~.qhd.nw,.qhd.nw.sl{animation-delay:1.55s}
@keyframes qhPop{from{opacity:0;transform:scale(2.2)}to{opacity:1;transform:none}}
.qhn{font:900 italic 12px 'BC',sans-serif;paint-order:stroke;stroke:#141417;stroke-width:3.5px;stroke-linejoin:round}.qhn.p{fill:var(--gold)}.qhn.ai{fill:var(--heel)}
.qhn.nw{opacity:0;animation:qhIn .3s ease-out .75s forwards}
@keyframes qhIn{to{opacity:1}}
.qhics{position:absolute;left:0;right:0;bottom:3px;height:16px}
.qhic{position:absolute;top:0;transform:translateX(-50%);display:flex;gap:1px;white-space:nowrap}
.qhic i,.twfi i{display:inline-flex;align-items:center;font-style:normal}
.qhic .fgi{width:12px;height:12px;margin:0}.qhic b{font-size:8px;line-height:1}
.twfi{display:inline-flex;gap:5px;margin-right:6px;opacity:0;transition:opacity .4s}.twh.nt .twfi{opacity:1}
.twfi .twlo{color:#ff6b5f}.twfi .twlo svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:square;stroke-linejoin:miter}.twfi .fgi{width:15px;height:15px;margin:0}.twfi b{font-size:10px;margin-left:1px}
.twhd .twsv{display:flex;align-items:center}
.twh.mini{padding-top:7px;padding-bottom:7px}.twh.mini .twps,.twh.mini>.twt,.twh.mini .twnote,.twh.mini .twarc{display:none}
.twsc em.qht{color:var(--mut)}
body.tv .qhwrap{max-width:900px;margin:12px auto 0}
/* v472: on a wide screen the chart keeps a sensible size instead of stretching to the sheet's width */
@media (min-width:700px){body:not(.tv) .srv.qh .qhwrap{max-width:560px;margin-left:auto;margin-right:auto}}
/* v472: the next tap stays in reach while the crowds table is longer than the screen; v474: flush with the true screen bottom (sheet pads 24px + the home-indicator inset below its sticky edge) */
.qhstick{position:sticky;bottom:calc(-24px - env(safe-area-inset-bottom));z-index:3;margin-top:6px;padding:7px 0 max(7px,calc(env(safe-area-inset-bottom) - 16px));background:#141417;box-shadow:inset 0 1px 0 var(--line)}
/* v477: a slim bar — the tap sits just above the home indicator instead of a full inset of empty space below it */
.qhstick .twnext{font-size:15px;line-height:20px}`;document.head.appendChild(c)})();
