/* How the game shows your fans (v1121): one look for the three places that count them. Display only, nothing here changes a score.
   - fbResultsCard: The fans, in Full results: how each crowd took the show, and the fans it brought or cost
   - fbCoverHelp: the Your crowds sheet: who your fans are, each crowd's last shows, what it wants, and where the other show stands with it
   - fanWarHtml: the Fan war, on Home: both totals, who leads, and who holds each crowd. It opens Your crowds
   A crowd is always the same row (fvRow): its symbol on a tile, its name in its colour, the number that matters at the right.
   The crowds' night at the end of the reveal is fbCrowdOne (fanbase.js). */
(function(){
const cl=d=>Math.abs(d)<100?'muted':d>0?'good':'bad';
const row=(g,name,num,body,c)=>`<div class="fvr fg-${g} ${c||''}"><span class="fvi">${fgIc(g)}</span><span class="fvn">${name}</span><span class="fvd">${num}</span>${body?`<div class="fvb">${body}</div>`:''}</div>`;
/* the show across from you, or null (a bye week, everyone on their own night) */
function foe(){return S&&S.fans&&S.fans.ai!=null&&!(ON()&&(!S._view.opp||allIn()))?'ai':null}

/* ---- Full results ---- */
function fbResultsCard(o){const r=o&&o.fb&&o.fb.p;if(!r||!r.before||!r.after)return '';
 const dd=FB_G.map(g=>Math.round(r.after[g]-r.before[g])),net=dd.reduce((a,d)=>a+d,0),end=FB_G.reduce((a,g)=>a+r.after[g],0);
 /* tenths of a K, rounded together so the rows add up to the total */
 const tn=qhTenthsTo(dd,Math.round(net/100)),k1=t=>!t?'0':(t>0?'+':'−')+(Math.abs(t)/10).toFixed(1)+'K',tc=t=>!t?'muted':t>0?'good':'bad';
 const top=Math.max(1,...tn.map(Math.abs));
 const rows=FB_G.map((g,i)=>{const t=tn[i],v=fbVd(r,g),sw=r.sw&&r.sw[g]||0,tr=fbTrend(g);
  const run=tr.n<=-2?`<b class="bad">Down ${-tr.n} shows in a row</b>`:tr.n>=3?`<b class="good">Up ${tr.n} shows in a row</b>`:'';
  const why=[esc(r.why&&r.why[g]||''),Math.abs(sw)>=500?`${fmtFans(Math.abs(sw))} ${sw>0?'came over from':'left for'} the other show`:'',run].filter(Boolean).join('. ');
  const w=Math.max(t?3:0,Math.abs(t)/top*50).toFixed(1);
  return row(g,FG_N[g],`<b class="${tc(t)}">${k1(t)}</b>`,`<div class="fvv"><em class="${v[1]}">${v[0]}</em><span class="fvm"><i class="${t<0?'fvlo':'fvup'}" style="width:${w}%"></i></span></div>${why?`<small>${why}</small>`:''}`)}).join('');
 return `<div class="card fbres"><div class="fvh"><span class="h small">The fans</span><b class="${tc(tn.reduce((a,t)=>a+t,0))}">${k1(tn.reduce((a,t)=>a+t,0))}</b><small>${fmtFans(end)} fans now</small></div>${rows}${r.conv>=500?`<div class="muted tiny fvf">${fmtFans(r.conv)} casual fans became hardcore fans tonight.</div>`:''}</div>
 ${typeof xrFeedHtml==='function'?`<div class="card" style="padding:0">${xrFeedHtml(o,'p',true,'')}</div>`:''}`}

/* ---- Your crowds ---- */
/* the last six shows, oldest first: a bar up for fans gained, down for fans lost */
function spark(h){const n=6,l=h.slice(0,n).reverse(),top=Math.max(1,...l.map(Math.abs)),W=11,H=14;
 const bars=l.map((d,i)=>{const x=(n-l.length+i)*W,t=Math.abs(d)<100?1:Math.max(2,Math.round(Math.abs(d)/top*(H-1)));return `<rect class="${cl(d)}" x="${x}" y="${d<0?H:H-t}" width="8" height="${t}"/>`}).join('');
 return `<svg class="fvs" viewBox="0 0 ${n*W-3} ${H*2}" role="img" aria-label="Last ${l.length} shows: ${l.map(fbSgn).join(', ')}"><path d="M0 ${H}h${n*W-3}"/>${bars}</svg>`}
function fbCoverHelp(){const f=fbSync('p');if(!f)return;const T=fbSum('p')||1,k=foe(),a=k?fbSync(k):null;
 const rows=FB_G.map(g=>{const tr=fbTrend(g),h=tr.h,dn=tr.n<=-2,up=tr.n>=3;
  const st=!h.length?'':dn?`<em class="bad">Down ${-tr.n} in a row</em>`:up?`<em class="good">Up ${tr.n} in a row</em>`:`<em class="${cl(h[0])}">${Math.abs(h[0])<100?'Steady':fbSgn(h[0])} last show</em>`;
  const d=a?f[g]-a[g]:0;
  return row(g,FG_N[g],`<b>${fmtFans(f[g])}</b>`,`<div class="fvv">${st||'<em class="muted">No shows yet</em>'}${h.length?spark(h):''}</div><small>${a?`<span class="fvl">${Math.abs(d)<100?`Level with ${esc(S.rival)}`:`${fbK(Math.abs(d))} ${d>0?'more':'fewer'} than ${esc(S.rival)}`}</span>`:''}<b>Wants</b> ${esc(fbWant(g))}</small>`,dn?'slip':'')}).join('');
 openModal(`<div class="fvh big"><span class="h mhd">Your crowds</span><b>${fmtFans(T)}</b><small>fans</small></div>
 <div class="fvmix" aria-hidden="true">${FB_G.map(g=>`<i class="fg-${g}" style="flex:${Math.max(1,Math.round(f[g]/T*1000))} 0 0"></i>`).join('')}</div>
 <p class="muted fvp">Every style crowd needs a match of its own each show, or it shrinks. Casuals follow the whole card.</p>${rows}<button class="btn ghost" onclick="closeModal()">Close</button>`)}

/* ---- the Fan war ---- */
function fanWarHtml(){const k=foe();if(!k)return '';const f=fbSync('p'),a=fbSync(k),gp=fanWar('p'),ga=fanWar(k);
 /* the lead is the difference between the two totals as printed */
 const ld=Math.max(gp,ga)>=1e6?gp-ga:(Math.round(gp/1000)-Math.round(ga/1000))*1000;
 const w=Math.min(47,Math.abs(gp-ga)/(gp+ga+20000)*150);
 const side=(nm,lb,v,g,c)=>`<div class="${c}"><span>${String(nm||'').trim().toLowerCase()===lb.toLowerCase()?lb:esc(nm)}</span><b>${fmtFans(v)}</b><small class="${cl(g)}">${g<0?'−':'+'}${fmtFans(Math.abs(g))} this season</small></div>`;
 return `<button class="fw" onclick="fbCoverHelp()"><span class="fwt"><b>Fan war</b><i>Your crowds ›</i></span>
 <div class="fws">${side(S.gm,'You',gp,fanGain('p'),'y')}<div class="fwl ${ld>0?'y':ld<0?'r':''}"><b>${ld?fmtFans(Math.abs(ld)):'Even'}</b><span>${ld>0?'ahead':ld<0?'behind':'so far'}</span></div>${side(S.rival,ON()?'Friend':'Rival',ga,fanGain(k),'r')}</div>
 <div class="fwm"><i class="${gp>=ga?'y':'r'}" style="width:${w.toFixed(1)}%"></i></div>
 <div class="fwk">Your lead with each crowd</div><div class="fwc">${FB_G.map(g=>{const d=f[g]-a[g];return `<span title="${FG_N[g]}: ${fmtFans(f[g])} to ${fmtFans(a[g])}"><i class="fg-${g}">${fgIc(g)}</i><b class="${cl(d)}">${Math.abs(d)<100?'even':fbSgn(d)}</b></span>`}).join('')}</div></button>`}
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
.fw{display:block;width:100%;margin:4px 0 8px;padding:12px;background:#1d1e23;border:0;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.fwt{display:flex;justify-content:space-between;align-items:baseline;font:700 12px/1 'BC',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--mut)}.fwt b{font-weight:800}.fwt i{font-style:normal;color:var(--gold2)}
.fws{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:end;margin-top:12px}
.fws>div{display:flex;flex-direction:column;gap:3px;min-width:0}.fws>.r:last-child{text-align:right}
.fws span{font:800 italic 14px/1.1 'BC',sans-serif;letter-spacing:.03em;text-transform:uppercase;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fws>.y:first-child span{color:var(--gold2)}.fws>.r:last-child span{color:var(--heel)}
.fws>div>b{font:900 italic 32px/1 'BC',sans-serif}.fws small{font-size:12px;white-space:nowrap}
.fws>.fwl{align-items:center;padding:7px 10px 6px;background:var(--s3)}.fws>.fwl b{font-size:20px}.fws>.fwl span{font-size:12px}.fws>.fwl.y{background:var(--gold);color:#140f02}.fws>.fwl.r{background:var(--red);color:#fff}
.fwm{position:relative;height:8px;margin:12px 0;background:#0d0d10}.fwm:after{content:"";position:absolute;left:50%;top:-3px;bottom:-3px;width:2px;margin-left:-1px;background:var(--text)}
.fwm i{position:absolute;top:0;bottom:0}.fwm .y{right:50%;background:var(--gold)}.fwm .r{left:50%;background:var(--red)}
.fwk{margin-bottom:8px;color:var(--mut);font-size:12px;text-align:center}
.fwc{display:grid;grid-template-columns:repeat(6,minmax(0,1fr))}.fwc span{display:flex;flex-direction:column;align-items:center;gap:4px;border-left:1px solid var(--line)}.fwc span:first-child{border-left:0}
.fwc .fgi{display:block;width:18px;height:18px;margin:0}.fwc b{font:700 13px/1 'BC',sans-serif}
`;document.head.appendChild(c);
})();
