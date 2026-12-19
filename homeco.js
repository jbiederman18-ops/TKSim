/* Tony Khan Simulator — Home's "Your company" card (v818).
   Everything you do to build the roster, in one place on Home: the free-agent market (the best few on it, with photos),
   the prospect boards and your ROH roster, your tag teams and factions (each opens the editor), trades and the history book.
   The Office keeps the money: Finances, Contracts expiring, Create a wrestler and the Game menu.
   Loaded after the main script; homeView calls companyCard(). */
'use strict';
(function(){
const CO_FA=3;
/* who's worth a look on the market: signings better than half your roster that the bank covers, then anyone leaving
   after this week, then the biggest names */
function faPicks(){const mk=Object.values(S.w).filter(w=>!w.own&&!w.cw&&onMarket(w));const mine=ownList('p').map(ovr).sort((a,b)=>a-b);const mid=mine.length?mine[Math.floor(mine.length/2)]:0;
 const good=w=>ovr(w)>=mid&&signCost(w)<=S.money.p;
 const l=mk.slice().sort((a,b)=>(good(b)-good(a))||((faLeft(b)===1)-(faLeft(a)===1))||(ovr(b)-ovr(a)));
 return {mk,l,good:mk.filter(good).length,last:mk.filter(w=>faLeft(w)===1).length}}
const has=k=>typeof homeHas!=='function'||homeHas(k),nw=k=>typeof homeNew==='function'?homeNew(k):'';
function faBlock(){if(!has('fa'))return '';const {mk,l,good,last}=faPicks();const pr=S.scout&&S.scout.l?S.scout.l.length:0;const farm=typeof farmList==='function'?farmList('p').length:0;
 const go="rf='fa';go('roster');return false";
 const pick=l.slice(0,CO_FA).map(w=>wcard(w,{info:`${money(signCost(w))}${faLeft(w)===1?' · <b class="warnt">last week</b>':''}`})).join('');
 return `<div class="cosec"><div class="row sb"><b class="coh">Free agents${nw('fa')}</b><a href="#" class="tiny" onclick="${go}">Market ›</a></div>
 <div class="muted tiny cosub">${mk.length} on the market${good?` · <b class="gold">${good} good signing${good>1?'s':''} you can afford</b>`:''}${last?` · <span class="warnt">${last} leaving after this week</span>`:''}</div>
 ${pick?`<div class="cgrid cofa">${pick}</div>`:'<div class="muted" style="margin-top:6px">Nobody on the market right now. New names arrive most weeks.</div>'}
 ${has('scout')?`<a href="#" class="corow" onclick="rf='fa';go('roster');SREG_SET('indie');return false"><span>🔎 Scouting${pr?` · ${pr} prospect${pr>1?'s':''}, new board in ${scoutLeft()} wk${scoutLeft()>1?'s':''}`:''}</span><span>🏟️ ROH ${farm}/${typeof FARM_MAX!=='undefined'?FARM_MAX:8}${nw('scout')} ›</span></a>`:''}</div>`}
function teamBlock(){if(!has('teams'))return '';const l=(S.teams||[]).filter(t=>t.m.filter(id=>S.w[id]&&S.w[id].own==='p').length>=2);
 const chip=t=>{const n=t.m.filter(id=>S.w[id]&&S.w[id].own==='p').length;return `<button class="chip" onclick="openTeam('${t.id}')">${t.type==='team'?'🤝':'🛡️'} ${esc(t.n)} <span class="muted">${n}</span>${t.trialOf?' 🧪':''}</button>`};
 return `<div class="cosec"><div class="row sb"><b class="coh">Tag teams &amp; factions${nw('teams')}</b><span class="muted tiny">${l.length||'None yet'}</span></div>
 <div class="chips coteams">${l.map(chip).join('')}<button class="chip on" onclick="openTeam()">+ New team or faction</button></div></div>`}
function toolBlock(){const n=(S.trades||[]).filter(t=>t.to===(typeof canonKey==='function'?canonKey('p'):'p')||t.to==='p').length;
 const tr=n||has('trades'),hb=has('hist');if(!tr&&!hb)return '';
 return `<div class="cotools">${tr?`<button class="card otool" onclick="openTrade()"><span class="oti">🔁</span><span class="ott"><b>Trades${nw('trades')}</b><span>${n?`<em class="gold">${n} offer${n>1?'s':''} waiting</em>`:'Two wrestlers each way, plus cash'}</span></span><span class="otc">›</span></button>`:''}
 ${hb?`<button class="card otool" onclick="openHistory()"><span class="oti">📖</span><span class="ott"><b>History book${nw('hist')}</b><span>Lineages, records, awards, Hall of Fame</span></span><span class="otc">›</span></button>`:''}</div>`}
window.companyCard=function(){if(!S||(S.phase!=='season'&&S.phase!=='over'))return '';
 let h='';try{h=faBlock()+teamBlock()+toolBlock()}catch(e){console.warn('company card',e);return ''}if(!h)return '';
 return `<div class="card hco"><div class="h small" style="margin:0">Your company</div><div class="muted tiny" style="margin:2px 0 0">Sign, trade and team up your talent</div>${h}</div>`};
})();
