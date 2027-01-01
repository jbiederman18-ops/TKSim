/* How the game shows your fans (v1121): one look for the three places that count them. Display only, nothing here changes a score.
   - fbResultsCard: The fans, in Full results: how each crowd took the show, and the fans it brought or cost
   - fbCoverHelp: the Your crowds sheet: who your fans are, each crowd's last shows, what it wants, and where the other show stands with it
   - fanWarHtml: the Fan war, on Home: both totals, who leads, and who holds each crowd. It opens Your crowds. With three or four GMs
     (race()) it's raceHtml: everyone in order, and your place with each crowd
   In a league, Full results has a total a GM to tap, each with their own fans card (lgCrowds, index.html).
   A crowd is always the same row (fvRow): its symbol on a tile, its name in its colour, the number that matters at the right.
   The crowds' night at the end of the reveal is fbCrowdOne (fanbase.js). */
(function(){
const cl=d=>Math.abs(d)<100?'muted':d>0?'good':'bad';
const row=(g,name,num,body,c)=>`<div class="fvr fg-${g} ${c||''}"><span class="fvi">${fgIc(g)}</span><span class="fvn">${name}</span><span class="fvd">${num}</span>${body?`<div class="fvb">${body}</div>`:''}</div>`;
/* the show across from you, or null (a bye week, everyone on their own night) */
function foe(){return S&&S.fans&&S.fans.ai!=null&&!(ON()&&(!S._view.opp||allIn()))?'ai':null}

/* three or four GMs: every show is in the race at once */
const race=()=>ON()&&nSeats()>2;
const ORD=['1st','2nd','3rd','4th'];
/* your place with a crowd (or with everyone, g left out): {n: your place, d: your lead over the next GM, or how far the leader is ahead (negative), k: that GM} */
function place(g){const v=k=>g?(fbSync(k)||{})[g]||0:fanWar(k),me=v('p'),o=localSeats().filter(k=>k!=='p'&&S.fans[k]!=null).sort((a,b)=>v(b)-v(a));
 return {n:1+o.filter(k=>v(k)>me).length,d:me-v(o[0]),k:o[0],of:o.length+1}}

/* ---- Full results: br is whose night, who their name (empty for your own) ---- */
function fbResultsCard(o,br,who){br=br||'p';const r=o&&o.fb&&o.fb[br];if(!r||!r.before||!r.after)return '';
 /* the reasons are worded for the booker reading about their own show */
 const say=t=>who?t.replace('than your usual','than their usual').replace('up to your usual','up to their usual'):t;
 /* the show(s) those fans went to or came from */
 const them=(g,d)=>{const ks=Object.keys(o.fb).filter(k=>k!==br&&((o.fb[k].sw||{})[g]||0)*d<0);return ks.length?ks.map(k=>k==='p'?'you':esc(nameOf(k))).join(' and '):'the other show'};
 const dd=FB_G.map(g=>Math.round(r.after[g]-r.before[g])),net=dd.reduce((a,d)=>a+d,0),end=FB_G.reduce((a,g)=>a+r.after[g],0);
 /* tenths of a K, rounded together so the rows add up to the total */
 const tn=qhTenthsTo(dd,Math.round(net/100)),k1=t=>!t?'0':(t>0?'+':'−')+(Math.abs(t)/10).toFixed(1)+'K',tc=t=>!t?'muted':t>0?'good':'bad';
 const top=Math.max(1,...tn.map(Math.abs));
 const rows=FB_G.map((g,i)=>{const t=tn[i],v=fbVd(r,g),sw=r.sw&&r.sw[g]||0,tr=fbTrend(g,br);
  const run=tr.n<=-2?`<b class="bad">Down ${-tr.n} shows in a row</b>`:tr.n>=3?`<b class="good">Up ${tr.n} shows in a row</b>`:'';
  const why=[esc(say(r.why&&r.why[g]||'')),Math.abs(sw)>=500?`${fmtFans(Math.abs(sw))} ${sw>0?'came over from':'left for'} ${them(g,sw)}`:'',run].filter(Boolean).join('. ');
  const w=Math.max(t?3:0,Math.abs(t)/top*50).toFixed(1);
  return row(g,FG_N[g],`<b class="${tc(t)}">${t?k1(t):'steady'}</b>`,`<div class="fvv"><em class="${v[1]}">${v[0]}</em><span class="fvm"><i class="${t<0?'fvlo':'fvup'}" style="width:${w}%"></i></span></div>${why?`<small>${why}</small>`:''}`)}).join('');
 return `<div class="card fbres"><div class="fvh"><span class="h small">${who?esc(who)+'’s fans':'The fans'}</span><b class="${tc(tn.reduce((a,t)=>a+t,0))}">${k1(tn.reduce((a,t)=>a+t,0))}</b><small>${fmtFans(end)} fans now</small></div>${rows}${r.conv>=500?`<div class="muted tiny fvf">${fmtFans(r.conv)} casual fans became hardcore fans tonight.</div>`:''}</div>
 ${typeof xrFeedHtml==='function'?`<div class="card" style="padding:0">${xrFeedHtml(o,br,!who,'',who||'')}</div>`:''}`}

/* ---- Your crowds ---- */
/* the last six shows, oldest first: a bar up for fans gained, down for fans lost */
function spark(h){const n=6,l=h.slice(0,n).reverse(),top=Math.max(1,...l.map(Math.abs)),W=11,H=14;
 const bars=l.map((d,i)=>{const x=(n-l.length+i)*W,t=Math.abs(d)<100?1:Math.max(2,Math.round(Math.abs(d)/top*(H-1)));return `<rect class="${cl(d)}" x="${x}" y="${d<0?H:H-t}" width="8" height="${t}"/>`}).join('');
 return `<svg class="fvs" viewBox="0 0 ${n*W-3} ${H*2}" role="img" aria-label="Last ${l.length} shows: ${l.map(fbSgn).join(', ')}"><path d="M0 ${H}h${n*W-3}"/>${bars}</svg>`}
function fbCoverHelp(){const f=fbSync('p');if(!f)return;const T=fbSum('p')||1,k=race()?null:foe(),a=k?fbSync(k):null;
 const rows=FB_G.map(g=>{const tr=fbTrend(g),h=tr.h,dn=tr.n<=-2,up=tr.n>=3;
  const st=!h.length?'':dn?`<em class="bad">Down ${-tr.n} in a row</em>`:up?`<em class="good">Up ${tr.n} in a row</em>`:`<em class="${cl(h[0])}">${Math.abs(h[0])<100?'Steady':fbSgn(h[0])} last show</em>`;
  const d=a?f[g]-a[g]:0,q=race()?place(g):null;
  return row(g,FG_N[g],`<b>${fmtFans(f[g])}</b>`,`<div class="fvv">${st||'<em class="muted">No shows yet</em>'}${h.length?spark(h):''}</div><small>${q?`<span class="fvl"><b class="fvp1">${ORD[q.n-1]} of ${q.of}</b> · ${Math.abs(q.d)<100?'level with':fbK(Math.abs(q.d))+(q.d>0?' ahead of':' behind')} ${esc(nameOf(q.k))}</span>`:a?`<span class="fvl">${Math.abs(d)<100?`Level with ${esc(S.rival)}`:`${fbK(Math.abs(d))} ${d>0?'more':'fewer'} than ${esc(S.rival)}`}</span>`:''}<b>Wants</b> ${esc(fbWant(g))}</small>`,dn?'slip':'')}).join('');
 openModal(`<div class="fvh big"><span class="h mhd">Your crowds</span><b>${fmtFans(T)}</b><small>fans</small></div>
 <div class="fvmix" aria-hidden="true">${FB_G.map(g=>`<i class="fg-${g}" style="flex:${Math.max(1,Math.round(f[g]/T*1000))} 0 0"></i>`).join('')}</div>
 <p class="muted fvp">Every style crowd needs a match of its own each show, or it shrinks. Casuals follow the whole card.</p>${rows}<button class="btn ghost" onclick="closeModal()">Close</button>`)}

/* ---- the Fan war: a card of its own on Home ---- */
/* its heading; nw is Home's New tag */
const warTop=nw=>`<span class="fwt"><span class="h small">Fan war${nw||''}</span><i>Your crowds ›</i></span>`;
/* a crowd that has gone the same way for a while, under its number */
const run=g=>{const n=fbTrend(g).n;return n<=-2?`<em class="bad">▼${-n} shows</em>`:n>=3?`<em class="good">▲${n} shows</em>`:''};
/* the crowd slipping worst, and what brings it back */
const slipSay=()=>{const x=fbSliding('p')[0];return x?`<div class="fwx"><b class="fg-${x.g}">${fgIc(x.g)} ${FG_N[x.g]}</b> are slipping. They want ${esc(fbWant(x.g))}.</div>`:''};
/* three or four GMs: the race in order, each show's audience as a bar of its crowds, and your place with each crowd */
function raceHtml(nw){const l=localSeats().filter(k=>S.fans[k]!=null).sort((a,b)=>fanWar(b)-fanWar(a)),top=fanWar(l[0])||1,K=v=>v>=1e6?v:Math.round(v/1000)*1000;
 const rows=l.map((k,i)=>{const v=fanWar(k),g=fanGain(k),f=fbSync(k),gap=i?K(top)-K(v):K(v)-K(fanWar(l[1]||l[0]));
  return `<div class="fwr${k==='p'?' me':''}" style="--c:${qhColor(k)}"><span class="fwp">${i+1}</span><span class="fwn"><b>${esc(nameOf(k))}</b><small>${esc(showNames()[k]||'')}${k==='ai'&&!allIn()&&S._view.opp?' · you face them this week':''}</small></span><b class="fwv">${fmtFans(v)}</b>
  <span class="fwb"><span style="width:${(v/top*100).toFixed(1)}%">${FB_G.map(c=>`<i class="fg-${c}" style="flex:${Math.max(1,Math.round(f[c]/Math.max(1,v)*1000))} 0 0"></i>`).join('')}</span></span>
  <small class="fwg"><span class="${cl(g)}">${g<0?'−':'+'}${fmtFans(Math.abs(g))} this season</span><span>${!gap?'level':i?fmtFans(gap)+' behind':'leads by '+fmtFans(gap)}</span></small></div>`}).join('');
 return `<div class="card hwar"><button class="fw" onclick="fbCoverHelp()">${warTop(nw)}${rows}
 <div class="fwk">Your place with each crowd</div><div class="fwc">${FB_G.map(g=>{const q=place(g);return `<span title="${FG_N[g]}: ${ORD[q.n-1]} of ${q.of}"><i class="fg-${g}">${fgIc(g)}</i><b class="${q.n===1?'gold':''}">${ORD[q.n-1]}</b><small class="${cl(q.d)}">${Math.abs(q.d)<100?'even':fbSgn(q.d)}</small>${run(g)}</span>`}).join('')}</div>${slipSay()}</button></div>`}
function fanWarHtml(nw){if(race())return raceHtml(nw);const k=foe();if(!k)return '';const f=fbSync('p'),a=fbSync(k),gp=fanWar('p'),ga=fanWar(k);
 /* the lead is the difference between the two totals as printed */
 const ld=Math.max(gp,ga)>=1e6?gp-ga:(Math.round(gp/1000)-Math.round(ga/1000))*1000;
 /* the bar is everyone watching either show, split between the two; the tick is halfway */
 const sh=gp+ga>0?gp/(gp+ga)*100:50,pc=Math.round(sh);
 const side=(nm,lb,v,g,c)=>`<div class="${c}"><span>${String(nm||'').trim().toLowerCase()===lb.toLowerCase()?lb:esc(nm)}</span><b>${fmtFans(v)}</b><small class="${cl(g)}">${g<0?'−':'+'}${fmtFans(Math.abs(g))} this season</small></div>`;
 return `<div class="card hwar"><button class="fw" onclick="fbCoverHelp()">${warTop(nw)}
 <div class="fws">${side(S.gm,'You',gp,fanGain('p'),'y')}<div class="fwl ${ld>0?'y':ld<0?'r':''}"><b>${ld?fmtFans(Math.abs(ld)):'Even'}</b><span>${ld>0?'ahead':ld<0?'behind':'so far'}</span></div>${side(S.rival,ON()?'Friend':'Rival',ga,fanGain(k),'r')}</div>
 <div class="fwm" title="Share of all fans"><i class="y" style="width:${clamp(sh,14,86).toFixed(1)}%">${pc}%</i><i class="r">${100-pc}%</i></div>
 <div class="fwk">Your lead with each crowd</div><div class="fwc">${FB_G.map(g=>{const d=f[g]-a[g];return `<span title="${FG_N[g]}: ${fmtFans(f[g])} to ${fmtFans(a[g])}"><i class="fg-${g}">${fgIc(g)}</i><b class="${cl(d)}">${Math.abs(d)<100?'even':fbSgn(d)}</b>${run(g)}</span>`}).join('')}</div>${slipSay()}</button></div>`}

/* Booking coverage belongs to the running order. The selected crowd lives only in the view. */
let bookCrowd=null;
hookStep('render','fanview.js',{before(){if(tab!=='book')bookCrowd=null}});
const bookMarks={good:['▲','Positive'],bad:['▼','Drawback'],muted:['–','Context']};
/* one phrase per status: the verdict the reveal is likeliest to give (fbVerdict, fbCasVerdict), or on a close one, that verdict
   and the way luck could tip it. An outlined bar is the part that's up to luck.
   ▼ isn't about tonight's verdict: it marks a crowd missed two shows running that this card still misses (fbBookOwed). */
const bookWords={'Loved it':'Looks strong','Let down':'Set to let them down','Ignored':'Nothing for them','Big draw':'Big draw','On board':'On board','Tuned out':'Set to tune out'};
const bookLuck={up:{'Wanted more':'Within reach','On board':'Could be a big draw','Let down':'May let them down','Tuned out':'May tune out'},
 down:{'Loved it':'Should land','Big draw':'Likely a big draw','Wanted more':'Shaky','On board':'Shaky'}};
function bookStatus({vd,taste,close,unfinished,loses,promoAppearance}){
 if(vd==='Tuned out'&&unfinished)return 'Not enough yet';
 if(vd==='Ignored'&&unfinished)return 'Nothing for them yet';
 if(promoAppearance)return 'Promo appearance';
 if(loses)return (taste?'A taste':'Just short')+' · May lose fans';
 return close&&bookLuck[close][vd]||(vd==='Wanted more'?(taste?'A taste':'Just short'):bookWords[vd]);
}
const bookWarns=d=>d.vd==='Let down'||!!d.loses||(d.vd==='Tuned out'||d.vd==='Ignored')&&!d.unfinished;
function bookMark(d){
 if(d.promoAppearance)return 'Promo';
 if(d.owed)return `<svg viewBox="0 0 12 9"><path d="M1.5 1.5h9L6 7.5z"/></svg>`;
 const luck=d.loses?-1:d.close==='up'?d.level:d.close==='down'?d.level-1:-1;
 return [0,1].map(i=>`<i class="${i===luck?'luck':i<d.level?'on':''}"></i>`).join('');
}
const bookTone=d=>d.promoAppearance?'':bookWarns(d)||d.level&&d.close==='down'&&d.level<2?'warnt':d.level===2||d.level&&d.close==='up'?'sure':'';
function bookRead(panel,rord,coverage){
 const read=panel.querySelector('#fb-book-read');
 const detail=coverage[bookCrowd];
 const notes=detail?detail.notes:[];
 const sources=new Set(notes.flatMap(note=>note.slots));
 if(detail)read.style.setProperty('--crowd-color',FG_C[bookCrowd]);
 read.hidden=!detail;
 const html=detail?`<div class="fb-book-summary"><strong>${FG_N[bookCrowd]}</strong><span class="${bookTone(detail)}">${bookStatus(detail)}</span></div>
  <ul role="list">${notes.map(({tone,text})=>{
   const [mark,label]=bookMarks[tone];
   return `<li><span class="${tone}" role="img" aria-label="${label}">${mark}</span>${esc(text)}</li>`;
  }).join('')}</ul>`:'';
 if(read.bookMarkup!==html){read.innerHTML=html;read.bookMarkup=html}
 for(const slot of rord.querySelectorAll(':scope > [data-dp]')){
  const on=sources.has(Number(slot.dataset.dp.slice('slot:'.length)));
  slot.classList.toggle('fb-book-source',on);
  if(on)slot.style.setProperty('--crowd-color',FG_C[bookCrowd]);
  else slot.style.removeProperty('--crowd-color');
 }
 panel.querySelectorAll('button[data-crowd]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.crowd===bookCrowd)));
}
function fbPaintBook(panel,rord,card,show){
 const coverage=fbBookCoverage(card,show);
 const lights=panel.querySelector('.fb-book-lights');
 const html=FB_G.map(g=>{
  const detail=coverage[g];
  return `<button type="button" data-crowd="${g}" data-level="${detail.level}" style="--crowd-color:${FG_C[g]}" aria-label="${FG_N[g]}, ${bookStatus(detail)}${detail.owed?', underserved lately':''}" aria-controls="fb-book-read">
   <span class="fb-book-symbol" aria-hidden="true">${fgIc(g)}</span>
   <span class="fb-book-bars" aria-hidden="true">${bookMark(detail)}</span>
  </button>`;
 }).join('');
 // Keep the focused light mounted when the card table repaints an unchanged preview.
 if(lights.bookMarkup!==html){lights.innerHTML=html;lights.bookMarkup=html}
 lights.onclick=e=>{
  const button=e.target.closest('button[data-crowd]');
  if(!button)return;
  const crowd=button.dataset.crowd;
  bookCrowd=bookCrowd===crowd?null:crowd;
  bookRead(panel,rord,coverage);
 };
 bookRead(panel,rord,coverage);
}
window.fbPaintBook=fbPaintBook;

Object.assign(window,{fbResultsCard,fbCoverHelp,fanWarHtml});

const c=document.createElement('style');c.textContent=`
.fvh{display:flex;align-items:baseline;gap:8px;padding-bottom:8px}.fvh .h{margin:0 auto 0 0!important}.fvh>b{font:900 italic 26px/1 'BC',sans-serif}.fvh>small{color:var(--mut);font-size:13px}
.fvh.big>b{font-size:30px;color:var(--gold2)}
.fvr{display:grid;grid-template-columns:34px minmax(0,1fr) auto;column-gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--line)}
.fvi{grid-row:1/3;align-self:start;display:grid;place-items:center;width:34px;height:34px;background:#0d0d10;box-shadow:inset 0 0 0 1px currentColor}.fvi .fgi{width:20px;height:20px;margin:0}
.fvn{font:800 italic 16px/1.1 'BC',sans-serif;letter-spacing:.03em;text-transform:uppercase}
.fvd{font:800 19px/1 'BC',sans-serif;color:var(--text);text-align:right}.fvd b{font-weight:800}
.fvb{grid-column:2/4;color:var(--text)}.fvb small{display:block;margin-top:3px;color:#b9b5ad;font-size:13px;line-height:1.35}.fvb small>b{color:var(--mut)}.fvb small>b.bad{color:var(--bad)}.fvb small>b.good{color:var(--good)}
.fvv{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:2px}.fvv em{font:800 italic 14px/1.2 'BC',sans-serif;letter-spacing:.03em;text-transform:uppercase}.fvv em.warn{color:var(--gold)}
.fvm{position:relative;flex:none;width:92px;height:6px;background:var(--s2)}.fvm:after{content:"";position:absolute;left:50%;top:-3px;bottom:-3px;width:1px;background:var(--mut)}
.fvm i{position:absolute;top:0;bottom:0}.fvm .fvup{left:50%;background:var(--good)}.fvm .fvlo{right:50%;background:var(--bad)}
.fvs{flex:none;width:63px;height:28px;margin:-2px 0 -6px}.fvs path{stroke:#55524c;stroke-width:1;fill:none}.fvs .good{fill:var(--good)}.fvs .bad{fill:var(--bad)}.fvs .muted{fill:var(--mut)}
.fvr.slip{box-shadow:inset 3px 0 0 var(--bad);padding-left:12px}
.fvl{display:block;color:var(--text)}.fvp{margin:10px 0 12px;font-size:14px}.fvf{margin-top:6px}
.fvmix{display:flex;gap:2px;height:14px}.fvmix i{background:currentColor}
.fw{display:block;width:100%;margin:0;padding:0;background:none;border:0;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.fwt{display:flex;justify-content:space-between;align-items:baseline;font:700 13px/1 'BC',sans-serif;letter-spacing:.08em;text-transform:uppercase}.fwt .h{margin:0!important}.fwt i{font-style:normal;color:var(--gold2)}
.fws{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:end;margin-top:12px}
.fws>div{display:flex;flex-direction:column;gap:3px;min-width:0}.fws>.r:last-child{text-align:right}
.fws span{font:800 italic 14px/1.1 'BC',sans-serif;letter-spacing:.03em;text-transform:uppercase;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fws>.y:first-child span{color:var(--gold2)}.fws>.r:last-child span{color:var(--heel)}
.fws>div>b{font:900 italic 32px/1 'BC',sans-serif}.fws small{font-size:12px;white-space:nowrap}
.fws>.fwl{align-items:center;padding:7px 10px 6px;background:var(--s3)}.fws>.fwl b{font-size:20px}.fws>.fwl span{font-size:12px}.fws>.fwl.y{background:var(--gold);color:#140f02}.fws>.fwl.r{background:var(--red);color:#fff}
.fwm{position:relative;display:flex;height:24px;margin-top:12px;font:800 italic 15px/24px 'BC',sans-serif}.fwm:after{content:"";position:absolute;left:50%;top:-4px;bottom:-4px;width:2px;margin-left:-1px;background:var(--text)}
.fwm i{padding:0 8px;box-sizing:border-box}.fwm .y{flex:none;background:var(--gold);color:#140f02}.fwm .r{flex:1;background:var(--red);color:#fff;text-align:right}
.fwm+.fwk{margin-top:16px}
.fvp1{color:var(--text)!important}
.fwr{display:grid;grid-template-columns:24px minmax(0,1fr) auto;column-gap:10px;align-items:center;margin-top:10px;padding:8px 10px;background:#1d1e23;box-shadow:inset 3px 0 0 var(--c)}.fwr.me{background:#2b2618}
.fwp{grid-row:1/4;font:900 italic 26px/1 'BC',sans-serif;color:var(--c);text-align:center}
.fwn{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 8px;min-width:0}.fwn b{font:800 italic 17px/1.1 'BC',sans-serif;text-transform:uppercase;overflow-wrap:anywhere}.fwr.me .fwn b{color:var(--gold2)}.fwn small,.fwg{color:var(--mut);font-size:12px}
.fwv{font:900 italic 24px/1 'BC',sans-serif}
.fwb{grid-column:2/4;margin:6px 0 4px;background:#0d0d10}.fwb>span{display:flex;gap:1px;height:7px}.fwb i{background:currentColor}
.fwg{grid-column:2/4;display:flex;justify-content:space-between;gap:10px}
.fwr+.fwk{margin-top:12px}.fwc small{font-size:11.5px;line-height:1}
.fwk{margin-bottom:8px;color:var(--mut);font-size:12px;text-align:center}
.fwc{display:grid;grid-template-columns:repeat(6,minmax(0,1fr))}.fwc span{display:flex;flex-direction:column;align-items:center;gap:4px;border-left:1px solid var(--line)}.fwc span:first-child{border-left:0}
.fwc .fgi{display:block;width:18px;height:18px;margin:0}.fwc b{font:700 14px/1 'BC',sans-serif}.fwc em{font:700 11.5px/1 'BC',sans-serif;white-space:nowrap}
.fwx{margin-top:12px;padding-top:10px;border-top:1px solid var(--line);color:#b9b5ad;font-size:14px;line-height:1.4}.fwx b{font:800 italic 15px/1 'BC',sans-serif;letter-spacing:.03em;text-transform:uppercase}.fwx .fgi{width:16px;height:16px;margin:0 2px 0 0;vertical-align:-3px}
`;document.head.appendChild(c);
})();
