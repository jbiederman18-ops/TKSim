/* Tony Khan Simulator — this season's cards (v838).
   Every show that airs is kept, trimmed, in S.showLog (key season*100+week): each matchup's cards with every segment's
   line, stars and headline note, the ratings, fans and the night's winner. Only the current season is kept.
   A row on Home's calendar card (always there in season) opens the list; each week folds open to its full card.
   The log is captured on save() and when Home draws the calendar card, as soon as a new S.last appears (the week just aired: S.last.week===S.week-1), so it
   works the same solo and in a league (where it's shared, remapped by seat like S.last). Nothing in play reads it. */
'use strict';
(function(){
const r2=v=>typeof v==='number'?Math.round(v*100)/100:v;
function trimPair(p){const o={ratings:{},fans:{}};
 for(const k in p.ratings||{})o.ratings[k]=r2(p.ratings[k]);for(const k in p.fans||{})o.fans[k]=Math.round(p.fans[k]||0);
 if(p.places)o.places=Object.assign({},p.places);if(p.hourWin)o.hourWin=p.hourWin;
 if(p.cash){o.cash={};for(const k in p.cash)if(p.cash[k]&&p.cash[k].net!=null)o.cash[k]={net:Math.round(p.cash[k].net)}}
 o.blocks=(p.blocks||[]).map(b=>({brand:b.brand,label:b.label,rating:r2(b.rating),segs:(b.segs||[]).map(s=>{const x={txt:s.txt,sub:s.sub,stars:r2(s.stars)};
  if(s.ov>=.25)x.ov=r2(s.ov);const n=(s.notes||[])[0];if(n)x.note=n;return x})}));
 return o}
function slCapture(){if(typeof S==='undefined'||!S||!S.w)return;const L=S.last;if(!L||!L.blocks&&!L.pairs||L.week!==S.week-1)return;
 const k=S.season*100+L.week,lg=S.showLog=S.showLog||{};if(lg[k])return;
 for(const x in lg)if(Math.floor(+x/100)!==S.season)delete lg[x];
 lg[k]={week:L.week,ppv:!!L.ppv,title:L.title||'',pairs:(L.pairs||[L]).map(trimPair)}}
window.slCapture=slCapture;
hookStep('save','showlog.js',{before(){try{slCapture()}catch(e){console.warn('showlog',e)}}});
/* a league save keeps the log by seat, like S.last */
hookStep('remapKeys','showlog.js',{after(ctx,st,s0,f){try{const lg=s0&&s0.showLog;if(!lg)return;const rv=v=>typeof v==='string'&&BK.test(v)?f(v):v;
 for(const k in lg)(lg[k].pairs||[]).forEach(o=>{o.ratings=mapObj(o.ratings,f);o.fans=mapObj(o.fans,f);if(o.places)o.places=mapObj(o.places,f);if(o.cash)o.cash=mapObj(o.cash,f);if(o.hourWin)o.hourWin=rv(o.hourWin);(o.blocks||[]).forEach(b=>b.brand=rv(b.brand))})}catch(e){console.warn('showlog',e)}}});

function slWeeks(){const lg=(S&&S.showLog)||{};return Object.keys(lg).filter(k=>Math.floor(+k/100)===S.season&&+k%100>=seasonSpan().from).sort((a,b)=>b-a).map(k=>lg[k])}
function minePair(e){return (e.pairs||[]).find(p=>(p.blocks||[]).some(b=>b.brand==='p'))||null}
const ORD=['1st','2nd','3rd','4th'];
function verdict(e,p){const R=p.ratings||{},pl=p.places&&p.places.p,n=p.places?Object.keys(p.places).length:0;
 if(pl&&n>2)return {t:`${ORD[pl-1]} of ${n}`,w:pl===1};const ks=Object.keys(R).filter(k=>k!=='p');if(!ks.length||R.p==null)return null;
 const won=p.hourWin?p.hourWin==='p':R.p>=R[ks[0]];return {t:won?'Won':'Lost',w:won}}
function segRow(s,mine){return `<div class="seg rseg"><div class="rst"><div class="rsw"><div class="muted tiny">${esc(s.sub||'')}</div><div class="rsn">${esc(s.txt||'')}</div></div><div class="rsr"><div class="stars">${stars(s.stars||0)}${s.ov?`<span class="ovtag">+${fracTxt(s.ov)}★</span>`:''}</div></div></div>${mine&&s.note?`<div class="note">${esc(s.note)}</div>`:''}</div>`}
function blockHtml(b){const head=`<div class="h small" style="margin:0">${esc(b.brand==='p'?'Your card':b.label||nameOf(b.brand))}</div>${b.rating!=null?`<div class="stars">${stars(b.rating)}</div>`:''}`;
 const inner=b.segs.length?b.segs.map(s=>segRow(s,b.brand==='p')).join(''):'<div class="muted">Nothing aired.</div>';
 return b.brand==='p'?`<div class="slmine"><div class="row sb">${head}</div>${inner}</div>`:`<details class="rfold slthem"><summary><span class="row sb" style="flex:1">${head}</span></summary>${inner}</details>`}
function weekHtml(e,first){const p=minePair(e);if(!p)return '';const v=verdict(e,p),R=p.ratings||{},f=p.fans&&p.fans.p,c=p.cash&&p.cash.p;
 const mineB=p.blocks.filter(b=>b.brand==='p'),other=p.blocks.filter(b=>b.brand!=='p');
 const facts=[f!=null?`Fans <b class="${f>=0?'good':'bad'}">${f>=0?'+':'−'}${fmtFans(Math.abs(f))}</b>`:'',c?`Show net <b class="${c.net>=0?'good':'bad'}">${c.net>=0?'+':'−'}${money(Math.abs(c.net))}</b>`:''].filter(Boolean).join(' · ');
 return `<details class="card rfold slwk${e.ppv?' ppv':''}"${first?' open':''}><summary><span class="slwn">Wk ${e.week}</span><span class="sltt">${esc(e.ppv?e.title:SPECIALS[e.week]||showNames().p)}${e.ppv?' <i>PPV</i>':''}</span><span class="slst">${v?`<b class="${v.w?'good':'bad'}">${v.t}</b> · `:''}${stars(R.p||0)}</span></summary>
  ${facts?`<div class="muted tiny slfacts">${facts}</div>`:''}${mineB.concat(other).map(blockHtml).join('')}${first&&S.last&&S.last.week===e.week?`<button class="mini" onclick="closeModal();showResults()">Full results for week ${e.week} ›</button>`:''}</details>`}
function openShowLog(){const l=slWeeks();
 openModal(`<div class="h">This season's cards</div><div class="muted tiny" style="margin:2px 0 10px">Every show you've aired this season, newest first. Tap a week to see its card.</div>
  ${l.length?l.map((e,i)=>weekHtml(e,i===0)).join(''):'<div class="card muted">Your cards show up here after each show airs.</div>'}
  <button class="btn" onclick="closeModal()">Close</button>`)}
window.openShowLog=openShowLog;
/* Home: a row on the calendar card, under Last week */
if(typeof calStrip==='function')hookStep('calStrip','showlog.js',{after(ctx,r){if(!r||typeof r!=='string')return;try{slCapture()}catch(e){}const n=slWeeks().length;
 const row=`<button class="callast slopen" onclick="event.stopPropagation();openShowLog()"><span class="h small" style="margin:0">This season's cards</span><span>${n?`${n} show${n>1?'s':''}`:'None yet'} ›</span></button>`;
 return r.replace(/<\/div>$/,row+'</div>')}});
})();
