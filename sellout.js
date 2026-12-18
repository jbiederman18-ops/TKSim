/* Tony Khan Simulator — selling out a wrestler (v788).
   From a wrestler's profile you can sell them to a sponsor for quick cash, at the cost of their popularity and morale:
     🎙️ Promo spot      — they read an ad on TV. A little money, a small hit.
     👕 Sponsored gear  — a logo on their gear for SO_GEAR_SHOWS shows. Their merch counts for less while it runs.
     🏷️ Brand gimmick   — repackaged as a brand's mascot (a new ring name) for the rest of the season (at least
                          SO_GIM_MIN weeks). Big money, a big hit, and their merch counts for almost nothing. When it ends
                          they get their name back and win back part of the popularity it cost.
   The money is paid up front, into the bank, so it counts toward tonight's card at once (budget.js reads S.money).
   Pay = the Sponsored segments payment (sellCash 'spons': grows with the company) × the deal × (pop/75)², with a star
   premium above SO_STAR so a top star is worth selling; heels get SO_HEEL of it (brands want them less). Popularity lost
   scales up to 80 and holds there: above 80 the game's own climb (popClimb) already makes each point cost a star far more.
   One deal a week across your roster; none while the network's No Sell Out mandate is live; champions can't take a
   gimmick. Gear and gimmicks can be bought out early by paying back the unearned share. A wrestler with a running deal
   who drops under SO_MELT morale trashes the sponsor in public: the sponsor pulls out and takes back half the unearned
   share. Gear and gimmick deals also add to the sell-out backlash (S.sold) that makes tonight's sell-outs cost more fans.
   A brand rep also turns up at the office door now and then (CRISES.brandrep) with a deal for one of your wrestlers,
   at SO_DOOR × the usual price.
   State lives on the wrestler (w.so, w.soAt), so league sync carries it with them; each device settles only its own
   GM's deals ('p'). Loaded last; hooks endWeek, starPower and crisisFill with hookStep. */
'use strict';
(function(){
const SO={spot:{n:'Promo spot',i:'🎙️',pay:.5,pop:1,mor:4},
 gear:{n:'Sponsored gear',i:'👕',pay:3,pop:3,mor:10,merch:.6},
 gim:{n:'Brand gimmick',i:'🏷️',pay:6,pop:8,mor:20,merch:.25}};
const SO_STAR=80,SO_STARK=.025,SO_HEEL=.85,SO_GEAR_SHOWS=4,SO_GIM_MIN=12,SO_BACK=.4,SO_MELT=35,SO_DOOR=1.25;
/* fictional sponsors and the mascot name each one gives a wrestler ({L}: the last word of their ring name) */
const SO_BR=[{b:'Turbo Cola',g:'Turbo {L}'},{b:'MegaMart',g:'Mega {L}'},{b:'CrunchKing Cereal',g:'{L} the Cruncher'},
 {b:'Vroom Auto Insurance',g:'Vroom {L}'},{b:'SnoozeCo Mattresses',g:'{L} Snooze'},{b:'BurgerBarn',g:'Big Barn {L}'},
 {b:'GlowPhone',g:'{L} Glow'},{b:'Kwik Loans',g:'Kwik {L}'}];
window.SO=SO;window.SO_BR=SO_BR;

const inS=()=>S&&S.phase==='season';
const brIx=(w,salt)=>{let h=0;const s=w.id+'|'+AW()+'|'+(salt||'');for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h)%SO_BR.length};
const soBrand=w=>SO_BR[brIx(w)];
const lastW=n=>{const p=String(n).replace(/"[^"]*"/g,'').trim().split(/\s+/);return p[p.length-1]||n};
const gimName=(w,br)=>br.g.replace('{L}',lastW(w.name));

/* what a deal pays and costs */
function soPay(w,k,b){const base=sellCash('spons',{},b||w.own||'p');const p=w.pop;
 return Math.max(1,Math.round(base*SO[k].pay*Math.pow(p/75,2)*(1+SO_STARK*Math.max(0,p-SO_STAR))*(w.al==='h'?SO_HEEL:1)))}
const soPopLoss=(w,k)=>Math.round(SO[k].pop*Math.min(w.pop,80)/80*10)/10;
const soMorLoss=(w,k)=>Math.round(SO[k].mor*(.5+.5*Math.min(w.pop,90)/75));
const soWeeks=(w,k)=>k==='gear'?SO_GEAR_SHOWS:k==='gim'?Math.max(SO_GIM_MIN,SEASON-S.week+1):0;
window.soPay=soPay;

/* why a deal can't be signed right now ('' if it can) */
function soNosell(){const md=S.mand&&S.mand.p;return !!(md&&!md.done&&md.k==='nosell')}
function soDealtThisWeek(){return ownList('p').some(w=>w.soAt===AW())}
function soBlock(w,k){if(!inS()||w.own!=='p')return 'Not on your roster';
 if(w.so)return `Already in a ${SO[w.so.k].n.toLowerCase()} deal`;
 if(soNosell())return 'The network asked for no sell-outs until the PPV';
 if(soDealtThisWeek())return 'One sponsor deal a week';
 if(k==='spot'&&(w.inj>0||w.away))return 'Has to be on TV this week';
 if(k==='gim'&&isChamp(w.id))return "Champions can't be rebranded";
 return ''}

/* sign a deal (door: the rep's price and brand from the office door) */
function soApply(w,k,o){o=o||{};const b='p',br=o.br||soBrand(w);const pay=Math.round(soPay(w,k,b)*(o.mult||1));
 const L=soPopLoss(w,k),M=soMorLoss(w,k);
 S.money[b]+=pay;w.pop=clamp(w.pop-L,1,100);
 if(typeof mlog==='function')mlog(w,-M,'Sold out to a sponsor');else w.mor=clamp(w.mor-M,0,100);
 w.soAt=AW();
 let t;
 if(k==='spot')t=`🎙️ ${w.name} reads an ad for ${br.b} on TV (+${money(pay)}).`;
 else{const wk=soWeeks(w,k);w.so={k,b:br.b,pay,at:AW(),end:AW()+wk-1,wk,pl:L};
  if(k==='gim'){w.so.old=w.name;w.name=gimName(w,br);t=`🏷️ ${w.so.old} is now ${w.name}, brought to you by ${br.b} (+${money(pay)}).`}
  else t=`👕 ${w.name} wears ${br.b} on their gear for the next ${wk} shows (+${money(pay)}).`;
  if(!S.sold)S.sold={};S.sold[b]=(S.sold[b]||0)+1}
 news(t);return {t,pay,L,M}}

/* end a deal: natural (the run is over), buyout (you pay back the unearned share), melt (the sponsor pulls out) */
function soLeft(w){const s=w.so;return s?Math.max(0,s.end-AW()+1):0}
function soRefund(w,share){const s=w.so;if(!s||!s.wk)return 0;return Math.round(s.pay*Math.min(1,soLeft(w)/s.wk)*share)}
function soEnd(w,how,notes){const s=w.so;if(!s)return '';const mineW=w.own==='p';let t='';
 const owe=how==='buyout'?soRefund(w,1):how==='melt'?soRefund(w,.5):0;
 if(owe&&mineW)S.money.p-=owe;
 if(s.k==='gim'){const now=w.name;if(s.old)w.name=s.old;
  if(how==='melt')t=`💥 ${w.name} tore into ${s.b} on live TV. The sponsor pulled out of the gimmick${owe?` and wants ${money(owe)} back`:''}. ${now} is gone; ${w.name} is back.`;
  else{const back=Math.round((s.pl||0)*SO_BACK*10)/10;w.pop=clamp(w.pop+back,1,100);
   if(typeof mlog==='function')mlog(w,10,'Free of the sponsor gimmick');else w.mor=clamp(w.mor+10,0,100);
   t=`🆓 Free at last: ${now} is ${w.name} again${how==='buyout'?` (you paid ${s.b} back ${money(owe)})`:''}. The crowd welcomes them back (+${back} popularity).`}}
 else t=how==='melt'?`💥 ${w.name} trashed ${s.b} in an interview. The sponsor pulled the gear deal${owe?` and wants ${money(owe)} back`:''}.`:
  how==='buyout'?`👕 ${w.name}'s ${s.b} gear deal is bought out (−${money(owe)}).`:`👕 ${w.name}'s ${s.b} gear deal is over.`;
 delete w.so;if(mineW||ON()){news(t);if(notes)notes.push(t)}return t}

/* the week ends: deals that ran out, deals on wrestlers who left, sponsors pulling out of an unhappy wrestler */
hookStep('endWeek','sellout.js',{before(ctx,notes){try{if(!inS())return;const n=notes||[];
 Object.values(S.w).forEach(w=>{const s=w.so;if(!s)return;
  if(w.own!=='p'){if(!ON()||!w.own)soEnd(w,'left',null);return}
  if(AW()>=s.end)soEnd(w,'done',n);else if(w.mor<SO_MELT)soEnd(w,'melt',n)})}catch(e){console.warn('sellout',e)}}});

/* merch: a sponsored wrestler's popularity counts for less toward star power while the deal runs */
hookStep('starPower','sellout.js',{around(prev,...args){const b=args[0];const ch=[];try{ownList(b).forEach(w=>{if(w.so&&SO[w.so.k].merch!=null){ch.push([w,w.pop]);w.pop=w.pop*SO[w.so.k].merch}})}catch(e){}
 try{return prev.apply(this,args)}finally{ch.forEach(([w,p])=>{w.pop=p})}}});

/* ---------------- the profile's Sponsors section ---------------- */
const fx1=v=>(Math.round(v*10)/10).toString();
function soHtml(w,id){if(!inS()||w.own!=='p')return '';const s=w.so;let body='';
 if(s){const left=soLeft(w),owe=soRefund(w,1);
  body=`<div class="pf-row"><span class="pf-l">${SO[s.k].i} ${SO[s.k].n} · ${esc(s.b)}${s.old?`<br><small>Real name: ${esc(s.old)}</small>`:''}</span><span class="pf-v">${left} show${left===1?'':'s'} left</span><div class="pf-s">Paid ${money(s.pay)}. Their merch counts for ${Math.round(SO[s.k].merch*100)}% while it runs. Under ${SO_MELT} morale they'll trash the sponsor, who pulls out and takes back half of what's left.</div></div>
  <div class="pf-act"><button class="btn sec" onclick="soBuyAsk('${id}')">Buy out the deal · repay ${money(owe)}</button></div>`}
 else{body=Object.keys(SO).map(k=>{const why=soBlock(w,k);const pay=soPay(w,k);
   return `<div class="pf-row${why?' pf-lock':' tap'}"${why?'':` onclick="soAsk('${id}','${k}')"`}><span class="pf-l">${SO[k].i} ${SO[k].n}</span><span class="pf-v ${why?'':'good'}">+${money(pay)}</span><div class="pf-s">${why?esc(why):`−${fx1(soPopLoss(w,k))} popularity · −${soMorLoss(w,k)} morale${k==='gear'?` · ${SO_GEAR_SHOWS} shows`:k==='gim'?` · ${soWeeks(w,k)} weeks, new ring name`:''}`}</div></div>`}).join('')}
 return `<section class="pf-sec"><div class="pf-h"><span>Sponsors</span></div>${body}</section>`}
window.soHtml=soHtml;

function soAsk(id,k){const w=S.w[id];if(!w)return;const why=soBlock(w,k);if(why){toast(why);return}const br=soBrand(w);const pay=soPay(w,k);
 const what=k==='spot'?`${esc(w.name)} reads a ${esc(br.b)} ad on this week's show.`:k==='gear'?`${esc(br.b)}'s logo goes on ${esc(w.name)}'s gear for the next ${SO_GEAR_SHOWS} shows. Their merch counts for ${Math.round(SO.gear.merch*100)}% meanwhile.`:
  `${esc(w.name)} becomes <b>${esc(gimName(w,br))}</b>, ${esc(br.b)}'s mascot, for ${soWeeks(w,k)} weeks. Their merch counts for ${Math.round(SO.gim.merch*100)}% meanwhile. When it ends they get their name back and win back ${Math.round(SO_BACK*100)}% of the popularity it cost.`;
 openModal(`<div class="h mhd">${SO[k].i} ${SO[k].n}</div><p class="scene">${what}</p>
  <div class="pf-row"><span class="pf-l">${esc(br.b)} pays now</span><span class="pf-v good">+${money(pay)}</span></div>
  <div class="pf-row"><span class="pf-l">Popularity</span><span class="pf-v bad">−${fx1(soPopLoss(w,k))}</span></div>
  <div class="pf-row"><span class="pf-l">Morale</span><span class="pf-v bad">−${soMorLoss(w,k)}</span><div class="pf-s">${esc(w.name)} is at ${Math.round(w.mor)}.${k!=='spot'?` Under ${SO_MELT} while the deal runs, they trash the sponsor.`:''}</div></div>
  ${k!=='spot'?`<div class="pf-row"><span class="pf-l">Sell-out backlash</span><span class="pf-v warnt">+1</span><div class="pf-s">Sponsored segments and other sell-outs cost more fans tonight.</div></div>`:''}
  <div class="pf-act"><button class="btn" onclick="soSign('${id}','${k}')">Sign the deal · +${money(pay)}</button><button class="btn ghost" onclick="showW('${id}')">Not now</button></div>`)}
function soSign(id,k){if(typeof mpLocked==='function'&&mpLocked())return;const w=S.w[id];if(!w||soBlock(w,k))return showW(id);const r=soApply(w,k);save();render();
 openModal(`<div class="h mhd">${SO[k].i} Deal signed</div>${window.picRow?picRow(id):''}<div class="outcome ok">${esc(r.t)}</div><div class="muted tiny center">−${fx1(r.L)} popularity · −${r.M} morale</div><button class="btn" onclick="showW('${id}')">Back to ${esc(w.name)}</button>`)}
function soBuyAsk(id){const w=S.w[id];if(!w||!w.so)return;const owe=soRefund(w,1);
 openModal(`<div class="h mhd">Buy out ${esc(w.so.b)}</div><p class="scene">Pay back ${money(owe)}, the share of the deal still to run.${w.so.k==='gim'?` ${esc(w.name)} gets their name back and wins back ${Math.round(SO_BACK*100)}% of the popularity it cost.`:''}</p>
  <div class="pf-act"><button class="btn" onclick="soBuy('${id}')">Buy it out · −${money(owe)}</button><button class="btn ghost" onclick="showW('${id}')">Keep the deal</button></div>`)}
function soBuy(id){if(typeof mpLocked==='function'&&mpLocked())return;const w=S.w[id];if(!w||!w.so)return showW(id);soEnd(w,'buyout');save();render();showW(id)}
Object.assign(window,{soAsk,soSign,soBuyAsk,soBuy,soBlock});

/* ---------------- the brand rep at the office door ---------------- */
if(typeof CRISES!=='undefined')CRISES.brandrep={t:'A brand rep is waiting',i:'💼',good:true,vars:SO_BR.map(x=>x.b),
 who:r=>{if(soNosell()||soDealtThisWeek())return null;const l=shuffle(r.filter(w=>!w.so&&!isChamp(w.id)&&w.pop>=45));return l[0]?[l[0]]:null},
 text:'A rep from {VAR} is in the lobby with a contract already printed. They want {A}, and they\'ll pay over the usual rate to get them this week.',
 ch:[{t:'Put {VAR} on {A}\'s gear',d:'{SO_GEAR}',fx:c=>soDoor(c,'gear')},
  {t:'Sell them the whole gimmick',d:'{SO_GIM}',fx:c=>soDoor(c,'gim')},
  {t:'Tell them {A} isn\'t for sale',d:'{A} hears about it and appreciates it (+6 morale).',fx:c=>{mor(c.A,6);return `The rep leaves with the contract unsigned. Word gets back to ${c.A.name}, who's glad you said no.`}}]};
function soDoor(c,k){const w=c.A;if(soBlock(w,k))return `The ${c.vr||'sponsor'} rep checks the fine print and leaves: the deal can't go ahead this week.`;
 const br=SO_BR.find(x=>x.b===c.vr)||soBrand(w);return soApply(w,k,{br,mult:SO_DOOR}).t}
const doorLine=(w,k)=>{return `+${money(Math.round(soPay(w,k)*SO_DOOR))} now. −${fx1(soPopLoss(w,k))} popularity, −${soMorLoss(w,k)} morale${k==='gear'?`, for ${SO_GEAR_SHOWS} shows`:`, a new ring name for ${soWeeks(w,k)} weeks`}.`};
hookStep('crisisFill','sellout.js',{after(ctx,r,t,x){if(typeof r!=='string'||r.indexOf('{SO_')<0||!x||!x.A)return;
 return r.replace('{SO_GEAR}',doorLine(x.A,'gear')).replace('{SO_GIM}',doorLine(x.A,'gim'))}});
})();
