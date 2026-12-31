/* ===================== v462: TONIGHT'S FANS, SEGMENT BY SEGMENT =====================
   The night is won on fans. Each segment's fans come from airing (fbSplit in fanbase.js, stored as seg.fd / seg.fdr, and
   per crowd as seg.fg) and add up, with the bell's share (block.fn), to the show's real fan change tonight, which is also
   what decides the night. Old saves without them share the night's fans out evenly. The reveal shows them on the match
   card (matchcard.js); these are the numbers, the bell's receipt and the results screen's totals. */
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
/* v465: after the bell — the night-wide part of each show's fans (block.fn, its receipt block.bell) gets its own last column */
function qhBn(o,br){const b=o.blocks.find(x=>x.brand===br);return b&&b.fn!=null?(b.fnr!=null?b.fnr:b.fn):null}
function qhHasBell(o,brs){return (brs||['p','ai']).some(br=>qhBn(o,br)!=null)}
/* a colour for each seat in a league, the same on the TV and the phones */
function qhColor(k){return ['#c8302a','#5aa8ec','#e8662a','#5fcf8c'][(+String(canonKey(k)).slice(1)||0)%4]}
/* the crowds a segment moved, no numbers (the results screen's league rows) */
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
/* the bell's plate (v503): a receipt of what moved each show's fans beyond its segments. Every line has its size and the
   lines add up to the total. Biggest first; the small ones sit behind a "more" row (one combined line on the TV, which can't be tapped). */
const QH_ROWS=4,QH_TV_ROWS=6;
/* tenths of a K, rounded so the printed lines add up to the printed total */
function qhTenths(vals){const x=vals.map(v=>v/100),f=x.map(Math.floor);let need=Math.round(x.reduce((a,v)=>a+v,0))-f.reduce((a,v)=>a+v,0);
 x.map((v,i)=>[v-f[i],i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{if(need>0){f[i]++;need--}});return f}
function qhAmt(t){return t?(t>0?'+':'−')+(Math.abs(t)/10).toFixed(1)+'K':'0'}
/* the bell's lines for one show: [label, tenths] (biggest first, as aired), rounded so they add up to the bell's printed step */
function qhBellRows(o,br){const b=o.blocks.find(x=>x.brand===br);if(!b||!b.bell)return null;
 const them=o.blocks.filter(x=>x.brand!=='x').length>2?'other shows':srNm(br==='p'?'ai':'p');
 const bn=qhBn(o,br),t=bn!=null?qhTenthsTo(b.bell.map(x=>x[1]),Math.round(bn/100)):qhTenths(b.bell.map(x=>x[1]));
 const rows=b.bell.map(([l],i)=>[l.replace('{them}',them),t[i]]).filter(x=>x[1]);
 const cv=b.conv&&b.conv.length?`<div class="qhcv">Casuals converted, none lost: ${b.conv.map(([g,v])=>`${fbK(v)} to ${esc(FG_N[g])}`).join(', ')}</div>`:'';
 return {rows,sum:t.reduce((a,v)=>a+v,0),cv}}
const qhRow=([l,v])=>`<div class="qhwhy"><span>${esc(l)}</span><b class="${v>0?'good':'bad'}">${qhAmt(v)}</b></div>`;
/* the bell's own step on the stage: the show's name and the step's fans head the plate, its lines underneath */
function qhBellHtml(br,who){const o=SRV.o,x=qhBellRows(o,br);
 const head=amt=>`<div class="twh ${br} dn nt qhbell"><div class="twhd"><span class="twl">${esc(who)}</span>${amt}</div>`;
 if(!x||!x.rows.length)return head('')+'<div class="qhwhy muted">Nothing else moved</div></div>';
 const {rows,sum,cv}=x,tv=!!(SRV.tv&&!SRV.lg),max=tv?QH_TV_ROWS:QH_ROWS,cut=rows.length>max?max-1:rows.length;
 const rest=rows.slice(cut),rs=rest.reduce((a,x)=>a+x[1],0);
 const more=!rest.length?'':tv?qhRow([`${rest.length} smaller changes`,rs]):`<details class="qhmore"><summary class="qhwhy"><span>${rest.length} more</span><b class="${rs>0?'good':rs<0?'bad':''}">${qhAmt(rs)}</b></summary>${rest.map(qhRow).join('')}</details>`;
 return head(`<b class="qhbt ${sum>0?'good':sum<0?'bad':''}">${qhAmt(sum)}</b>`)+rows.slice(0,cut).map(qhRow).join('')+more+cv+'</div>'}
/* the bell inside the crowd table: tonight's fans as two steps, the segments then after the bell, which opens to its lines */
function qhBellStep(o,br,at){const bn=qhBn(o,br);if(bn==null)return '';const x=qhBellRows(o,br);const tot=Math.round(qhTotal(o,br)/100),bt=Math.round(bn/100),sg=tot-bt;
 const cl=v=>v>0?'good':v<0?'bad':'';const lines=x&&x.rows.length?x.rows.map(qhRow).join('')+x.cv:'<div class="qhwhy muted">Nothing else moved</div>';
 return `<details class="qhstep"${at||''}><summary><span>Segments <b class="${cl(sg)}">${qhAmt(sg)}</b></span><span class="qhstb">After the bell <b class="${cl(bt)}">${qhAmt(bt)}</b></span></summary><div class="qhstl">${lines}</div></details>`}
Object.assign(window,{qhColor,qhBellHtml,qhBellStep,qhBellRows,qhHasBell,qhLoIcon,qhPlateIcons,qhNight,qhFmt,qhFd,qhTotal,qhTenths,qhTenthsTo});
(function(){const c=document.createElement('style');c.textContent=`
.qhwhy{display:flex;gap:10px;align-items:baseline;justify-content:space-between;font-size:14px;line-height:1.3;margin:3px 0;text-align:left}.qhwhy span{min-width:0}.qhwhy b{white-space:nowrap;font:900 italic 16px/1 'BC',sans-serif}
.qhmore summary{list-style:none;cursor:pointer;color:var(--mut);min-height:28px;margin:0;align-items:center;-webkit-tap-highlight-color:transparent}.qhmore summary::-webkit-details-marker{display:none}
.qhmore summary span::after{content:' ▾'}.qhmore[open] summary span::after{content:' ▴'}.qhmore[open] summary b{visibility:hidden}
.twh.qhbell .qhwhy{font-size:13px;margin:1px 0}.twh.qhbell .qhwhy b{font-size:15px}
.twh.qhbell .twhd{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.qhbt{font:900 italic 19px/1 'BC',sans-serif;white-space:nowrap}
.qhstep{margin:2px 0 4px;padding:0 2px}.qhstep summary{list-style:none;display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:32px;cursor:pointer;font:700 11px/1 'BC',sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--mut);-webkit-tap-highlight-color:transparent}.qhstep summary::-webkit-details-marker{display:none}
.qhstep summary b{font:900 italic 15px/1 'BC',sans-serif;letter-spacing:0;margin-left:5px}.qhstb::after{content:' ▾'}.qhstep[open] .qhstb::after{content:' ▴'}
.qhstl{padding:2px 0 6px 10px;box-shadow:inset 2px 0 0 var(--line)}.qhstl .qhwhy{font-size:13px;margin:2px 0}.qhstl .qhwhy b{font-size:15px}
body:not(.tv) .srv.mcard .twh.qhbell{gap:1px;padding-top:6px;padding-bottom:6px}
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
.srv.mcard .twpair{min-height:0;justify-content:flex-start}
body:not(.tv) .srv.mcard{min-height:min(760px,calc(100dvh - 100px))}
.srv.mcard .twrd{margin:8px 0 6px}
body:not(.tv) .srv.mcard .twh{gap:5px;padding-top:8px;padding-bottom:8px}
.qhcap{display:flex;justify-content:space-between;align-items:baseline;padding:0 2px 2px}
.qhcap span{font:900 italic 13px/1 'BC',sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--text)}
.qhcap em{font:700 10px 'BC',sans-serif;font-style:normal;letter-spacing:.14em;text-transform:uppercase;color:var(--mut)}
.twfi i{display:inline-flex;align-items:center;font-style:normal}
.twfi{display:inline-flex;gap:5px;margin-right:6px;opacity:0;transition:opacity .4s}.twh.nt .twfi{opacity:1}
.twfi .twlo{color:#ff6b5f}.twfi .twlo svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:square;stroke-linejoin:miter}.twfi .fgi{width:15px;height:15px;margin:0}.twfi b{font-size:10px;margin-left:1px}
.twhd .twsv{display:flex;align-items:center}
.twsc em.qht{color:var(--mut)}
/* v472: the next tap stays in reach while the crowds table is longer than the screen; v474: flush with the true screen bottom (sheet pads 24px + the home-indicator inset below its sticky edge) */
.qhstick{position:sticky;bottom:calc(-24px - env(safe-area-inset-bottom));z-index:3;margin-top:6px;padding:7px 0 max(7px,calc(env(safe-area-inset-bottom) - 16px));background:#141417;box-shadow:inset 0 1px 0 var(--line)}
/* v477: a slim bar — the tap sits just above the home indicator instead of a full inset of empty space below it */
.qhstick .twnext{font-size:15px;line-height:20px}
@media (max-width:1099px){
 /* The reveal sheet extends below the viewport. Dock the winner cue to the screen and leave room to scroll its controls clear. */
 #srv:has(.qhstick){padding-bottom:calc(27px + max(7px,env(safe-area-inset-bottom)))}
 .qhstick{position:fixed;bottom:0;left:16px;right:16px;max-width:640px;margin:0 auto;padding-bottom:max(7px,env(safe-area-inset-bottom))}
}`;document.head.appendChild(c)})();
