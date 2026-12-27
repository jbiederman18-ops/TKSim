/* Tony Khan Simulator — what fills Home and the Office (v1091).
   Home is your week: tonight's show, Needs you, the Fan war, Since last week, a free agent worth a look, the next PPV, the Dirtsheet.
   The Office is running the company: the line at the door, money, contracts, talent, the History book.
     • needsCard(lead) — Home: who's at the door, contracts about to end, then attention.js's rows (weekData)
     • worthCard()     — Home: the best free agent the bank covers who'd lift your roster, only while there is one
     • talentCard()    — the Office: the market's three best, scouting and ROH, trades, Create a wrestler
     • conCard()       — the Office: every deal that's running down
     • teamCard()      — Roster: tag teams and factions, folded to one line
   Loaded after the main script; homeView, officeView and rosterView call these. */
'use strict';
(function(){
const CO_FA=3,ND_CON=3,ND_SHOW=5;
/* who's worth a look on the market: signings better than half your roster that the bank covers, then anyone leaving
   after this week, then the biggest names */
function faPicks(){const mk=Object.values(S.w).filter(w=>!w.own&&!w.cw&&onMarket(w));const mine=ownList('p').map(ovr).sort((a,b)=>a-b);const mid=mine.length?mine[Math.floor(mine.length/2)]:0;
 const good=w=>ovr(w)>=mid&&signCost(w)<=S.money.p;
 const l=mk.slice().sort((a,b)=>(good(b)-good(a))||((faLeft(b)===1)-(faLeft(a)===1))||(ovr(b)-ovr(a)));
 return {mk,l,good:mk.filter(good),last:mk.filter(w=>faLeft(w)===1).length}}
const has=k=>typeof homeHas!=='function'||homeHas(k),nw=k=>typeof homeNew==='function'?homeNew(k):'';
const GO_FA="rf='fa';go('roster');return false";
const tool=(on,i,t,d)=>`<button class="card otool" onclick="${on}"><span class="oti">${i}</span><span class="ott"><b>${t}</b><span>${d}</span></span><span class="otc">›</span></button>`;
const pic=w=>typeof tcMini==='function'?tcMini(w):face(w);
/* one thing that needs you: a picture or icon, what it is, and its button (two when there's a choice to make: a list of them) */
const row=(ic,t,d,btn)=>`<div class="ndr"><span class="ndi">${ic}</span><span class="ndt">${t}${d?`<small>${d}</small>`:''}</span>${!btn?'':Array.isArray(btn[0])?`<span class="ndb${btn.length>1?' two':''}">${btn.map(b=>`<button class="mini" onclick="${b[1]}">${b[0]}</button>`).join('')}</span>`:`<button class="mini" onclick="${btn[1]}">${btn[0]}</button>`}</div>`;
/* someone who walked away from talks only signs at their price */
const conBtn=w=>w.neg&&w.neg.no>AW()||S.phase!=='season'?[`Re-sign · ${money(resignCost(w))}`,`resign('${w.id}')`]:['Talk',`dealNegotiate('${w.id}')`];

window.needsCard=function(lead){if(!S||S.phase!=='season')return '';const top=[];
 let n=0;try{n=inboxList().length}catch(e){}
 if(n)top.push(row('🚪',`<b>${n===1?'Someone':n+' people'} outside your office</b>`,'Answer them before you go live',['Open','openInbox()']));
 const hot=conWatch().filter(w=>w.con<=CON_URGENT);
 hot.slice(0,ND_CON).forEach(w=>top.push(row(pic(w),`<b>${esc(w.name)}</b>`,`<span class="${conLvl(w)}">${w.con<=1?'Last show on their contract':`${w.con} weeks left on their contract`}</span>`,conBtn(w))));
 if(hot.length>ND_CON)top.push(row('✍️',`<b>${hot.length-ND_CON} more contract${hot.length-ND_CON>1?'s':''} about to end</b>`,'',['See',"go('office')"]));
 const D=typeof weekData==='function'?weekData(lead):{must:0,ch:0,need:[]};
 if(D.must||D.ch)top.push(row('📋',`<b>${D.must?`${D.must} to handle before you go live`:`${D.ch} chance${D.ch===1?'':'s'} tonight`}</b>`,D.must&&D.ch?`And ${D.ch} chance${D.ch===1?'':'s'} tonight`:'',['Book',"go('book')"]));
 const news=D.need.map(r=>row(r.ic,`<span>${r.html}${r.tag}</span>`,'',r.btns));
 const room=Math.max(2,ND_SHOW-top.length),open=!!S.wkOpen,more=news.length-room;
 return `<div class="card hneed" id="wkp"><div class="h small" style="margin:0">Needs you${nw('wk')}</div>${top.join('')}${(open?news:news.slice(0,room)).join('')}${top.length+news.length?'':'<div class="muted" style="margin-top:6px">Nothing right now. Go book your show.</div>'}${more>0?`<button class="ndm" onclick="wkFold()">${open?'Show less ▴':`${more} more ▾`}</button>`:''}</div>`};

window.worthCard=function(){if(!has('fa')||!S||S.phase!=='season')return '';const P=faPicks(),w=P.l[0];if(!w||!P.good.includes(w))return '';
 return `<div class="card hworth"><div class="hwc">${wcard(w,{info:money(signCost(w))})}</div><div class="hwt"><div class="h small" style="margin:0">Worth a look${nw('fa')}</div><b>${esc(w.name)}</b><p>A free agent you can afford${faLeft(w)===1?'. <span class="warnt">Last week to sign them</span>':''}.</p><button class="mini" onclick="dealOffer('${w.id}')">Make an offer</button><button class="mini" onclick="${GO_FA}">See the market</button></div></div>`};

window.talentCard=function(){const {mk,l,good,last}=faPicks();const pr=S.scout&&S.scout.l?S.scout.l.length:0;const farm=typeof farmList==='function'?farmList('p').length:0;
 const tn=(S.trades||[]).filter(t=>t.to===(typeof canonKey==='function'?canonKey('p'):'p')||t.to==='p').length;
 const pick=l.slice(0,CO_FA).map(w=>wcard(w,{info:`${money(signCost(w))}${faLeft(w)===1?' · <b class="warnt">last week</b>':''}`})).join('');
 return `<div class="card hco"><div class="row sb"><div class="h small" style="margin:0">Talent</div><a href="#" class="tiny" onclick="${GO_FA}">Free agent market ›</a></div>
 <div class="muted tiny cosub">${mk.length} on the market${good.length?` · <b class="gold">${good.length} good signing${good.length>1?'s':''} you can afford</b>`:''}${last?` · <span class="warnt">${last} leaving after this week</span>`:''}</div>
 ${pick?`<div class="cgrid cofa">${pick}</div>`:'<div class="muted" style="margin-top:6px">Nobody on the market right now. New names arrive most weeks.</div>'}
 <a href="#" class="corow" onclick="rf='fa';go('roster');SREG_SET('indie');return false"><span>🔎 Scouting${pr?` · ${pr} prospect${pr>1?'s':''}, new board in ${scoutLeft()} wk${scoutLeft()>1?'s':''}`:''}</span><span>🏟️ ROH ${farm}/${typeof FARM_MAX!=='undefined'?FARM_MAX:8} ›</span></a>
 <div class="cotools">${tool('openTrade()','🔁','Trades',tn?`<em class="gold">${tn} offer${tn>1?'s':''} waiting</em>`:'Two wrestlers each way, plus cash')}${tool('openCreate()','✏️','Create a wrestler','Design a rookie of your own')}</div></div>`};

window.conCard=function(){const m=new Map();conWatch().concat(ownList('p').filter(w=>w.con<=6)).forEach(w=>m.set(w.id,w));const l=[...m.values()].sort((a,b)=>a.con-b.con||b.pop-a.pop);
 return `<div class="card hcons"><div class="h small" style="margin:0">Contracts</div>${l.length?l.map(w=>{const up=askSal(w)-sal(w),mood=typeof negMoodTip==='function'?negMoodTip(w).trim():'',b=conBtn(w);
  return `<div class="cxr"><button class="cxw" onclick="showW('${w.id}')">${pic(w)}<span class="cxt"><b>${esc(w.name)}</b><span class="muted"><span class="${conLvl(w)}">${w.con} week${w.con===1?'':'s'} left</span> · ${up>0?`asks ${moSal(askSal(w))}, now on ${moSal(sal(w))}`:`stays at ${moSal(sal(w))}`}</span>${mood?`<span class="muted tiny">${mood}</span>`:''}${typeof roomAfter==='function'?roomAfter(up):''}</span></button><button class="mini" onclick="${b[1]}">${b[0]}</button></div>`}).join(''):'<div class="muted" style="margin-top:6px">Nobody is close to the end of a deal.</div>'}<details class="ohow"><summary>How re-signing works</summary><div class="muted tiny">Re-signing costs a month of the new salary up front. Under each name: what a typical month leaves over once they sign at their price. Wrestlers ask for their market value (never a pay cut). Happy wrestlers ask for less and unhappy ones for more; stars ask for more; 🌟 titles won, PPV main events, 5★ matches, fulfilled ambitions and becoming the Ace make them a more proven headliner, and worth more; a hot show brings every price down.</div></details></div>`};

window.historyRow=()=>tool('openHistory()','📖','History book','Lineages, records, awards, Hall of Fame');

window.teamCard=function(){const l=(S.teams||[]).filter(t=>t.m.filter(id=>S.w[id]&&S.w[id].own==='p').length>=2);let op=false;try{op=localStorage.getItem('tksim_teamo')==='1'}catch(e){}
 const chip=t=>{const n=t.m.filter(id=>S.w[id]&&S.w[id].own==='p').length;return `<button class="chip" onclick="openTeam('${t.id}')">${t.type==='team'?'🤝':'👪'} ${esc(t.n)} <span class="muted">${n}</span>${t.trialOf?' 🧪':''}</button>`};
 return `<details class="card lrd rteams" ${op?'open':''} ontoggle="try{localStorage.setItem('tksim_teamo',this.open?'1':'0')}catch(e){}"><summary><span class="h small" style="margin:0">Tag teams &amp; factions</span><span class="muted tiny">${l.length||'None yet'}</span></summary><div class="chips">${l.map(chip).join('')}<button class="chip on" onclick="openTeam()">+ New team or faction</button></div></details>`};
})();
