/* Tony Khan Simulator — selling out a wrestler (v788).
   From a wrestler's profile you can sell them to a sponsor for quick cash, at the cost of their popularity and morale:
     🎙️ Promo spot      — they read an ad in their next segment (w.soSpot), which rates SO_SPOT_ST★ lower. A little
                          money, a small hit.
     👕 Sponsored gear  — a logo on their gear for SO_GEAR_SHOWS shows. Their merch counts for less while it runs.
     🏷️ Brand gimmick   — repackaged as a brand's mascot (a new ring name) for the rest of the season (at least
                          SO_GIM_MIN weeks). Big money, a big hit, and their merch counts for almost nothing. When it ends
                          they get their name back and win back part of the popularity it cost.
   The money is paid up front, into the bank, so it counts toward tonight's card at once (budget.js reads S.money).
   Pay = the Sponsored segments payment (sellCash 'spons': grows with the company) × the deal × (pop/75)², with a star
   premium above SO_STAR so a top star is worth selling; heels get SO_HEEL of it (brands want them less). Popularity lost
   scales up to 80 and holds there: above 80 the game's own climb (popClimb) already makes each point cost a star far more.
   One deal a week across your roster; none while the network's No Sell Out mandate is live. One sponsor a week
   (soWeekBrand) makes every offer from the menu and the profile; the office door's rep brings their own. Gear and gimmicks can be bought out early by paying back the unearned share. A wrestler with a running deal
   who drops under SO_MELT morale trashes the sponsor in public: the sponsor pulls out and takes back half the unearned
   share. Gear and gimmick deals also add to the sell-out backlash (S.sold) that makes tonight's sell-outs cost more fans.
   A brand rep also turns up at the office door now and then (CRISES.brandrep) with a deal for one of your wrestlers,
   at SO_DOOR × the usual price. The Book screen's Sell out menu (sellCard) has a Sell out a wrestler button that
   walks you through it: who (soMenu), which deal (soPick), sign (soAsk).
   State lives on the wrestler (w.so, w.soAt), so league sync carries it with them; each device settles only its own
   GM's deals ('p'). Loaded last; hooks endWeek, starPower and crisisFill with hookStep. */
'use strict';
(function(){
const SO={spot:{n:'Promo spot',i:'🎙️',pay:.5,pop:1,mor:4},
 gear:{n:'Sponsored gear',i:'👕',pay:3,pop:3,mor:10,merch:.6},
 gim:{n:'Brand gimmick',i:'🏷️',pay:6,pop:8,mor:20,merch:.25}};
const SO_STAR=80,SO_STARK=.025,SO_HEEL=.85,SO_GEAR_SHOWS=4,SO_GIM_MIN=12,SO_BACK=.4,SO_MELT=35,SO_DOOR=1.25,SO_SPOT_ST=.25;
/* the sponsors: a brand gimmick renames the wrestler after the brand itself */
const SO_BR=[{b:"Big Mama's Cornish Hens and Industrial Supplies",f:'Rye'},
 {b:'Stoolebarre Powder Emporium',f:'Abril Fatface'},
 {b:"Sally's Germ Palace",f:'Creepster'},
 {b:"Oh No! It's Cereal!",f:'Luckiest Guy'},
 {b:'Buy My Car! I Am Tired of My Car!',f:'Permanent Marker'},
 {b:"Peeping Perry's Nudist Colony",f:'Pacifico'},
 {b:'JoshChat',f:'Fredoka'},
 {b:'Dyson',f:'Russo One'},
 {b:'The Big Bang Theory, on TBS',f:'Bangers'},
 {b:"Denny's Discount Firefighters",f:'Bungee'}];
window.SO=SO;window.SO_BR=SO_BR;
/* a sponsor's name in its own lettering (f: its font, in style.css; .solg keeps it upright and in its own case) */
const soLogo=br=>{const x=typeof br==='string'?(SO_BR.find(y=>y.b===br)||{b:br}):br;return x.f?`<span class="solg" style="font-family:'${x.f}',sans-serif">${esc(x.b)}</span>`:esc(x.b)};
window.soLogo=soLogo;
const poss=n=>/s$/i.test(n)?n+"'":n+"'s";

const inS=()=>S&&S.phase==='season';
const brIx=(w,salt)=>{let h=0;const s=w.id+'|'+AW()+'|'+(salt||'');for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h)%SO_BR.length};
/* this week's sponsor: one brand a week, the same for every wrestler, running through the whole list before one comes back
   (7 steps around a list of 10 visits every brand); the save's own salt keeps games from sharing a calendar */
const soSalt=()=>{const t=String((S&&(S.rival||''))+'|'+(S&&S.awb||0));let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return Math.abs(h)};
const soWeekBrand=()=>SO_BR[(AW()*7+soSalt())%SO_BR.length];
const soBrand=w=>soWeekBrand();
window.soWeekBrand=soWeekBrand;
/* the gimmick's ring name is the brand's whole name; a second wrestler wearing the same brand at once gets II, III… */
const gimName=(w,br)=>{const used=new Set(Object.values(S.w).filter(x=>x!==w&&x.so&&x.so.old).map(x=>x.name));let n=br.b,i=2;
 while(used.has(n))n=`${br.b} ${['II','III','IV','V','VI'][i-2]||i}`,i++;return n};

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
 if(ON()&&S.online&&(S.online.booked||{}).p)return 'Your show is already booked';
 if(w.so)return `Already in a ${SO[w.so.k].n.toLowerCase()} deal`;
 if(soNosell())return 'The network asked for no sell-outs until the PPV';
 if(soDealtThisWeek())return 'One sponsor deal a week';
 if(k==='spot'&&w.soSpot)return 'Already has an ad to read';
 if(k==='spot'&&(w.inj>0||w.away))return 'Has to be on TV this week';
 return ''}

/* sign a deal (door: the rep's price and brand from the office door) */
function soApply(w,k,o){o=o||{};const b='p',br=o.br||soBrand(w);const pay=Math.round(soPay(w,k,b)*(o.mult||1));
 const L=soPopLoss(w,k),M=soMorLoss(w,k);
 S.money[b]+=pay;w.pop=clamp(w.pop-L,1,100);
 if(typeof mlog==='function')mlog(w,-M,'Sold out to a sponsor');else w.mor=clamp(w.mor-M,0,100);
 w.soAt=AW();
 let t;
 if(k==='spot'){w.soSpot={b:br.b,at:AW()};t=`🎙️ ${w.name} will read an ad for ${br.b} in their next segment (+${money(pay)}).`}
 else{const wk=soWeeks(w,k);w.so={k,b:br.b,pay,at:AW(),end:AW()+wk-1,wk,pl:L};
  if(k==='gim'){w.so.old=w.name;w.name=gimName(w,br);t=`🏷️ ${w.so.old} is now ${w.name} (+${money(pay)}).`}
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
 Object.values(S.w).forEach(w=>{if(w.soSpot&&(w.last===S.week||w.own!=='p'))delete w.soSpot;const s=w.so;if(!s)return;
  if(w.own!=='p'){if(!ON()||!w.own)soEnd(w,'left',null);return}
  if(AW()>=s.end)soEnd(w,'done',n);else if(w.mor<SO_MELT)soEnd(w,'melt',n)})}catch(e){console.warn('sellout',e)}}});

/* merch: a sponsored wrestler's popularity counts for less toward star power while the deal runs */
hookStep('starPower','sellout.js',{around(prev,...args){const b=args[0];const ch=[];try{ownList(b).forEach(w=>{if(w.so&&SO[w.so.k].merch!=null){ch.push([w,w.pop]);w.pop=w.pop*SO[w.so.k].merch}})}catch(e){}
 try{return prev.apply(this,args)}finally{ch.forEach(([w,p])=>{w.pop=p})}}});

/* the ad read: the segment of a wrestler with an ad to read rates SO_SPOT_ST★ lower, previews included, with its own line in
   "Why that rating?" (Condition). Matches work in raw score (STAR_PER a star), promos in stars. */
const spotIn=ids=>ids.map(id=>S.w[id]).filter(w=>w&&w.soSpot);
const spotWhy=l=>`${l.map(w=>w.name).join(' and ')} stopped to read an ad for ${l[0].soSpot.b}.`;
hookStep('rateMatch','sellout.js',{after(ctx,out,m){try{if(!out||!m||!m.sides)return;const l=spotIn(m.sides.flat());if(!l.length)return;
 const toS=x=>clamp(Math.round(uRaw(x)*4)/4,.25,5);
 if(out.bd&&out.bd.det!=null&&out.raw!=null){const D=SO_SPOT_ST*STAR_PER;out.raw-=D;out.bd.det-=D;out.bd.parts.push(['Sponsor ad read',-D,'c',spotWhy(l)]);
  out.stars=toS(out.raw);if(out.sw!=null){out.lo=toS(out.bd.det-out.sw);out.hi=toS(out.bd.det+out.sw)}}
 else{out.stars=clamp(out.stars-SO_SPOT_ST,.25,5);if(out.raw!=null)out.raw-=SO_SPOT_ST*STAR_PER}
 out.soAd=1}catch(e){console.warn('sellout ad',e)}}});
hookStep('finalizePromo','sellout.js',{after(ctx,r,p){try{const res=p&&p.res;if(!res||res.soAd)return;const l=spotIn([p.a,p.b].filter(Boolean));if(!l.length)return;
 res.u-=SO_SPOT_ST;res.stars=clamp(Math.round(res.u*4)/4,.5,5);res.soAd=1;if(res.bd0&&res.bd0.parts)res.bd0.parts.push(['Sponsor ad read',-SO_SPOT_ST,'c',spotWhy(l)])}catch(e){console.warn('sellout ad',e)}}});

/* ---------------- the profile's Sponsors section ---------------- */
const fx1=v=>(Math.round(v*10)/10).toString();
function soRows(w,id,m){const s=w.so;let body='';const M=m?',1':'';
 if(w.soSpot)body+=`<div class="pf-row"><span class="pf-l">🎙️ Ad to read · ${esc(w.soSpot.b)}</span><span class="pf-v warnt">−${fracTxt(SO_SPOT_ST)}★</span><div class="pf-s">Their next segment rates a little lower while they read it.</div></div>`;
 if(s){const left=soLeft(w),owe=soRefund(w,1);
  body+=`<div class="pf-row"><span class="pf-l">${SO[s.k].i} ${SO[s.k].n} · ${soLogo(s.b)}${s.old?`<br><small>Real name: ${esc(s.old)}</small>`:''}</span><span class="pf-v">${left} show${left===1?'':'s'} left</span><div class="pf-s">Paid ${money(s.pay)}. Their merch counts for ${Math.round(SO[s.k].merch*100)}% while it runs. Under ${SO_MELT} morale they'll trash the sponsor, who pulls out and takes back half of what's left.</div></div>
  <div class="pf-act"><button class="btn sec" onclick="soBuyAsk('${id}'${M})">Buy out the deal · repay ${money(owe)}</button></div>`}
 else{body+=Object.keys(SO).map(k=>{const why=soBlock(w,k);const pay=soPay(w,k);
   return `<div class="pf-row${why?' pf-lock':' tap'}"${why?'':` onclick="soAsk('${id}','${k}'${M})"`}><span class="pf-l">${SO[k].i} ${SO[k].n}</span><span class="pf-v ${why?'':'good'}">+${money(pay)}</span><div class="pf-s">${why?esc(why):`−${fx1(soPopLoss(w,k))} popularity · −${soMorLoss(w,k)} morale${k==='spot'?` · next segment −${fracTxt(SO_SPOT_ST)}★`:k==='gear'?` · ${SO_GEAR_SHOWS} shows`:k==='gim'?` · ${soWeeks(w,k)} weeks, new ring name`:''}`}</div></div>`}).join('')}
 return body}
function soHtml(w,id){if(!inS()||w.own!=='p')return '';return `<section class="pf-sec"><div class="pf-h"><span>Sponsors</span></div>${soRows(w,id)}</section>`}
window.soHtml=soHtml;

const stepH=(n,t)=>`<div class="muted tiny" style="letter-spacing:.08em;text-transform:uppercase">Sell out a wrestler · step ${n} of 3</div><div class="h mhd">${t}</div>`;
/* the confirm screen: every change as its own line, grouped by when it happens */
function soAsk(id,k,m){const w=S.w[id];if(!w)return;const why=soBlock(w,k);if(why){toast(why);return}const br=soBrand(w);const pay=soPay(w,k);
 const L=soPopLoss(w,k),M=soMorLoss(w,k),p0=Math.round(w.pop),m0=Math.round(w.mor),p1=Math.round(Math.max(1,w.pop-L)),m1=Math.max(0,m0-M);
 const it=(l,v,c,sub)=>`<div class="pf-row"><span class="pf-l">${l}</span>${v!=null?`<span class="pf-v ${c||''}">${v}</span>`:''}${sub?`<div class="pf-s">${sub}</div>`:''}</div>`;
 const grp=(h,rows)=>`<div class="pf-sub so-when">${h}</div>${rows.join('')}`;
 const wk=soWeeks(w,k),span=k==='gear'?`${wk} shows`:`${wk} weeks`,merch=SO[k].merch!=null?Math.round(SO[k].merch*100):100;
 const now=[it(`${soLogo(br)} pays`,`+${money(pay)}`,'good'),it('Popularity',`${p0} → ${p1}`,'bad'),it('Morale',`${m0} → ${m1}`,'bad',k!=='spot'&&m1<SO_MELT?`Under ${SO_MELT}: they'll trash the sponsor this week, and it takes back half.`:'')];
 if(k==='gim')now.push(it('Ring name',soLogo({b:gimName(w,br),f:br.f})));
 if(k!=='spot')now.push(it('Sell-out backlash','+1','warnt','Tonight\'s sell-outs cost more fans'));
 let body;
 if(k==='spot')body=grp('Right now',now)+grp('Their next segment',[it('Reads the ad on air',`−${fracTxt(SO_SPOT_ST)}★`,'bad')]);
 else{const during=[k==='gim'?it(`Wrestles as ${soLogo({b:gimName(w,br),f:br.f})}`):it(`${soLogo(br)} on their gear`),
   it('Their merch counts for',`${merch}%`,'bad'),
   it(`If morale drops under ${SO_MELT}`,'Sponsor pulls out','warnt','and takes back half of what\'s left'),
   it('Buy out any time','Repay what\'s left')];
  const after=k==='gim'?[it('Ring name back',esc(w.name)),it('Popularity back',`+${fx1(L*SO_BACK)}`,'good'),it('Morale',`+10`,'good'),it('Merch','Back to normal','good')]:
   [it('Logo comes off'),it('Merch','Back to normal','good')];
  body=grp('Right now',now)+grp(`For the next ${span}`,during)+grp(`After ${span}`,after)}
 openModal(`${m?stepH(3,`${SO[k].i} ${SO[k].n} for ${esc(w.name)}`):`<div class="h mhd">${SO[k].i} ${SO[k].n} for ${esc(w.name)}</div>`}${body}
  <div class="pf-act"><button class="btn" onclick="soSign('${id}','${k}'${m?',1':''})">Sign the deal · +${money(pay)}</button><button class="btn ghost" onclick="${m?`soPick('${id}')`:`showW('${id}')`}">${m?'Back: pick another deal':'Not now'}</button></div>`)}
function soSign(id,k,m){if(typeof mpLocked==='function'&&mpLocked())return;const w=S.w[id];if(!w||soBlock(w,k))return m?soPick(id):showW(id);const r=soApply(w,k);save();render();
 openModal(`<div class="h mhd">${SO[k].i} Deal signed</div>${window.picRow?picRow(id):''}<div class="outcome ok">${esc(r.t)}</div><div class="muted tiny center">−${fx1(r.L)} popularity · −${r.M} morale</div>${m?`<button class="btn" onclick="closeModal()">Back to booking</button>`:`<button class="btn" onclick="showW('${id}')">Back to ${esc(w.name)}</button>`}`)}
function soBuyAsk(id,m){const w=S.w[id];if(!w||!w.so)return;const owe=soRefund(w,1);
 openModal(`<div class="h mhd">Buy out ${esc(w.so.b)}</div><p class="scene">Pay back ${money(owe)}, the share of the deal still to run.${w.so.k==='gim'?` ${esc(w.name)} gets their name back and wins back ${Math.round(SO_BACK*100)}% of the popularity it cost.`:''}</p>
  <div class="pf-act"><button class="btn" onclick="soBuy('${id}'${m?',1':''})">Buy it out · −${money(owe)}</button><button class="btn ghost" onclick="${m?`soPick('${id}')`:`showW('${id}')`}">Keep the deal</button></div>`)}
function soBuy(id,m){if(typeof mpLocked==='function'&&mpLocked())return;const w=S.w[id];const back=()=>m?soPick(id):showW(id);if(!w||!w.so)return back();soEnd(w,'buyout');save();render();back()}

/* ---------------- the walkthrough from the Book screen's Sell out menu ---------------- */
/* a reason no deal can be signed this week, whoever it's for ('' if one can) */
function soWeekBlock(){if(!inS())return 'Only during the season';if(ON()&&S.online&&(S.online.booked||{}).p)return 'Your show is already booked';
 if(soNosell())return 'The network asked for no sell-outs until the PPV';if(soDealtThisWeek())return "You've signed this week's sponsor deal";return ''}
const soBest=w=>Object.keys(SO).filter(k=>!soBlock(w,k)).reduce((a,k)=>Math.max(a,soPay(w,k)),0);
/* step 1: this week's sponsor, then who (your roster as cards, biggest stars first) */
function soMenu(){if(!inS())return;const wb=soWeekBlock(),br=soWeekBrand();const l=ownList('p').slice().sort((a,b)=>b.pop-a.pop);
 const cards=l.map(w=>{const best=soBest(w);
  const why=!w.so&&w.soSpot?'🎙️ Ad to read':'';
  return wcard(w,{why,info:w.so?`Signed · ${soLeft(w)} show${soLeft(w)===1?'':'s'} left`:best?`up to +${money(best)}`:'No deal fits',on:`soPick('${w.id}')`})}).join('');
 openModal(`${stepH(1,`<span class="solg-big">${soLogo(br)}</span>offered to sponsor a wrestler`)}
  ${wb?`<div class="pf-note warnt" style="margin:8px 0">🚫 ${esc(wb)}. You can still look.</div>`:''}<div class="cgrid mt">${cards}</div><button class="btn ghost mt" onclick="closeModal()">Back to booking</button>`)}
/* step 2: which deal */
function soPick(id){const w=S.w[id];if(!w||w.own!=='p')return soMenu();const br=soWeekBrand();
 openModal(`${stepH(2,`Which deal for ${esc(w.name)}?`)}${w.so?'':`<div class="solg-sub">${soLogo(br)}</div>`}<div class="pf-sec" style="margin-top:8px">${soRows(w,id,1)}</div>
  <button class="btn ghost mt" onclick="soMenu()">Back: pick someone else</button>`)}
/* the menu's own button, under the company sell-outs */
hookStep('sellCard','sellout.js',{after(ctx,html){if(typeof html!=='string'||!inS())return;try{
 const l=ownList('p');const best=l.reduce((a,w)=>Math.max(a,soBest(w)),0);const run=l.filter(w=>w.so||w.soSpot).length;const wb=soWeekBlock();
 return html+`<div class="row sb mt"><b class="tiny">🤝 Sell out a wrestler</b><span class="muted tiny">Paid now · costs them, not your fans</span></div><div class="sells"><button class="sell" onclick="soMenu()"><span class="si">💼</span><span class="st"><b>Sell out a wrestler</b><small>${wb?esc(wb):`This week: ${soLogo(soWeekBrand())}`}${run?` ${run} deal${run===1?'':'s'} running.`:''}</small></span><span class="sv"><b class="good">${best&&!wb?`up to +${money(best)} now`:'See deals'}</b><small class="bad">Their popularity &amp; morale</small></span></button></div>`}catch(e){console.warn('sellout menu',e)}}});
Object.assign(window,{soAsk,soSign,soBuyAsk,soBuy,soBlock,soMenu,soPick});

/* ---------------- the brand rep at the office door ---------------- */
if(typeof CRISES!=='undefined')CRISES.brandrep={t:'A brand rep is waiting',i:'💼',good:true,vars:SO_BR.map(x=>x.b),
 who:r=>{if(soNosell()||soDealtThisWeek())return null;const l=shuffle(r.filter(w=>!w.so&&w.pop>=45));return l[0]?[l[0]]:null},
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
