/* Tony Khan Simulator — league free agents: counter or let them have it (v903).
   When a GM makes the first offer for a free agent, every other GM hears about it (a push, and a visitor: the wrestler's
   agent at the office door, or a sheet on the waiting screen once their card is locked in). Each answers once:
   - Make a counter-offer: the usual sealed offer (deals.js). With two or more offers in, the wrestler picks when the week airs.
   - Let them have them: a pass. Once every other GM has passed, the only bidder's offer is decided on the spot, so the
     wrestler can be on that GM's card the same week.
   Nobody answering within FA_WAIT_H hours counts as a pass. The offer's own airing (dealResolveAll) still decides
   anything left open, so an offer is never decided later than before.
   Data: S.offers[id].t0 (when the first offer went in) and .pass[brand] (canonical seats online, via remapKeys).
   Loaded after inbox.js: the visitor joins the office line through inboxList. */
'use strict';
(function(){
const FA_WAIT_H=12;window.FA_WAIT_H=FA_WAIT_H;
const H=3600e3,waitMs=()=>FA_WAIT_H*H;
function lg(){return typeof ON==='function'&&ON()&&typeof simOn==='function'&&simOn()&&!!S&&S.phase==='season'}
const live=()=>typeof LIVE!=='undefined'&&!!LIVE;
const bidders=o=>Object.keys(o&&o.by||{}).filter(k=>localSeats().includes(k));
/* the one GM with an offer in, or null when there are none or several */
function soleBidder(o){const ks=Object.keys(o&&o.by||{}).filter(k=>localSeats().includes(k));return ks.length===1?ks[0]:null}
const timedOut=o=>!!(o&&o.t0)&&Date.now()-o.t0>=waitMs();
/* ready to decide now: everyone else let the only bidder have them, or nobody answered in time. A time-out is decided by
   the bidder's own device; any other device steps in an hour later (the bidder may not open the game). */
function ready(o){const b=soleBidder(o);if(!b)return false;
 if(localSeats().filter(k=>k!==b).every(k=>o.pass&&o.pass[k]))return true;
 return timedOut(o)&&(b==='p'||Date.now()-o.t0>=waitMs()+H)}
function faEarly(){if(!lg()||!S.offers||live())return 0;let n=0;
 Object.keys(S.offers).forEach(id=>{if(ready(S.offers[id])){dealResolveOne(id,[],true);n++}});return n}
window.faEarly=faEarly;
/* offers waiting on this GM's answer: someone else has an offer in, and this GM has neither bid nor passed */
function faAskList(){if(!lg()||!S.offers)return [];
 return Object.keys(S.offers).filter(id=>{const o=S.offers[id],w=S.w[id];return !!w&&!w.own&&bidders(o).length&&!(o.by&&o.by.p)&&!(o.pass&&o.pass.p)&&!timedOut(o)})}
window.faAskList=faAskList;
function hoursLeft(o){return o&&o.t0?Math.max(1,Math.ceil((o.t0+waitMs()-Date.now())/H)):FA_WAIT_H}
/* the visitor: the wrestler's agent with the news */
function faAskOpen(id){const o=S.offers&&S.offers[id],w=S.w[id],bs=bidders(o);if(!o||!w||w.own||!bs.length||bs.includes('p'))return closeModal();
 const many=bs.length>1,who=many?bs.map(nameOf).join(' and '):nameOf(bs[0]),quick=!dealNeedsOffer(w),first=w.name.split(' ')[0],h=hoursLeft(o);
 const line=many?`${who} have both made offers. Get yours in, or tell me you're out.`:[`${who} made us an offer. If you want ${first}, now's the time.`,`${who} wants ${first}. We'll listen to anybody — but we won't wait long.`,`There's an offer from ${who} on the table. Beat it, or tell me you're out.`][(w.id.length+AW())%3];
 openModal(`<div class="h mhd mt">📨 An offer for ${esc(w.name)}</div><div class="duo" style="align-items:center">${face(w)}</div>
 <div class="scene brief ibx"><div class="scs"><span class="scav">${face(w)}</span><div class="scq"><b class="${w.al==='h'?'heel':'face'}">${esc(w.name)}'s agent</b><q>${esc(line)}</q></div></div>
 <div class="brow"><span class="muted tiny">${many?`The offers are sealed, and ${esc(first)} picks the best package when week ${wkOf(o.due)} airs.`:`The offer is sealed. If every GM lets ${esc(who)} have ${esc(first)}, they sign right away.`} Nobody answering in ${h} hour${h===1?'':'s'} counts as letting them go.</span></div></div>
 <div class="muted tiny" style="margin:8px 0">${esc(w.name)} · POP ${Math.round(w.pop)} · ${w.al==='f'?'Face':'Heel'} · asking ${money(signCost(w))} up front and ${moSal(mkt(w))}</div>
 <button class="choice" onclick="faAnswer('${id}','counter')"><span class="key"><span>A</span></span><div>📨 Make a counter-offer${quick?' · '+esc(money(signCost(w))):''}</div><div class="muted tiny">${quick?'Standard terms, sealed.':'Money and promises, sealed.'} ${esc(first)} picks the better package when week ${wkOf(o.due)} airs.</div></button>
 <button class="choice" onclick="faAnswer('${id}','pass')"><span class="key"><span>B</span></span><div>👋 ${many?"I'm out":`Let ${esc(who)} have ${esc(first)}`}</div><div class="muted tiny">You're out for this week.</div></button>`)}
window.faAskOpen=faAskOpen;
window.faAnswer=function(id,k){if(dealLocked())return;const o=S.offers&&S.offers[id],w=S.w[id];if(!o||!w||w.own){closeModal();return render()}
 if(k==='counter'){if(dealNeedsOffer(w))return dealOffer(id);return dealQuick(id)}
 const bs=bidders(o);o.pass=o.pass||{};o.pass.p=1;const n=faEarly();save();render();closeModal();
 toast(n&&w.own?`✍️ ${w.name} signs with ${nameOf(w.own)}.`:bs.length===1?`👋 You let ${nameOf(bs[0])} have ${w.name}.`:`👋 You're out of the running for ${w.name}.`)};
/* the push to every other GM when the first offer goes in (leaguesync.js sends MP_PING with the save) */
window.faPingSend=function(w,off){if(!ON()||typeof MP_PING==='undefined')return;
 const to=localSeats().filter(k=>k!=='p').map(canonKey);if(!to.length)return;
 MP_PING={at:Date.now(),to,body:`📨 ${S.gm} made an offer to ${w.name}. Counter it or let ${S.gm} have ${w.name} — no answer in ${FA_WAIT_H} hours counts as a pass.`}};
/* after each screen draw (and once a minute): decide what's ready, tell a bidder their wrestler signed, and show a GM
   whose card is locked in (so no office door) the visitor on the waiting screen */
const SHOWN=new Set();let MINE=null,MINE_WK=0,T=null;
function modalOpen(){const m=document.getElementById('modal');return !!m&&!m.classList.contains('hidden')}
function tick(){T=null;if(titleUp())return;if(!lg()){MINE=null;return}
 try{if(faEarly()){save();render()}}catch(e){console.warn('faEarly',e)}
 const mine=Object.keys(S.offers||{}).filter(id=>S.offers[id].by&&S.offers[id].by.p);
 if(MINE&&MINE_WK===AW())MINE.filter(id=>!mine.includes(id)&&S.w[id]&&S.w[id].own==='p'&&!(S.offers||{})[id]).forEach(id=>toast(`✍️ ${S.w[id].name} signed with you.`));
 MINE=mine;MINE_WK=AW();
 if(!myTurn()&&!live()&&!modalOpen()){const id=faAskList().find(x=>!SHOWN.has(x+'|'+AW()));if(id){SHOWN.add(id+'|'+AW());faAskOpen(id)}}}
function soon(){if(!T)T=setTimeout(tick,50)}
hookStep('render','faanswer',{after(){soon()}});
setInterval(soon,60000);
})();
