/* TKSim — the budget (v501).
   You can only buy what's in the bank. Tonight's stipulations, production and building all come out of the same money,
   so anything that costs more than what's left is greyed out on the Book screen, and every booker (Suggest the rest, the
   offline rival, the balance bots) follows the same rule. Office choices that cost money need it in the bank too.
   Commitments go ahead whatever the bank says, because their show is built around them: Blood & Guts on its night,
   Money in the Bank, and the stipulation a running arc needs. When the bank can't cover one, the network fronts the
   rest (S.adv) and takes it back out of the weekly TV deal (ADV_CUT of it a week, never into the red).
   Being in the red now only comes from what you owe (payroll, rehab bills, breach payouts): that's what costs morale. */
'use strict';
const ADV_CUT=.35;   /* share of the weekly TV deal that repays a network advance */
const BG_RESERVE=4;
/* v781: a greyed-out option can be paid with a network advance (advTap): one a week, up to ADV_MAX of a week's TV deal owed
   at once, with ADV_FEE on top, repaid the same way as the big-match advances (ADV_CUT of the TV deal a week) */
const ADV_MAX=1,ADV_FEE=.1;  /* the offline rival starts saving for Blood & Guts this many weeks out */

/* ---- commitments: booked whatever the bank says ---- */
function bgArcStips(a){const out=[];try{const l=(typeof arcPlan==='function'?arcPlan(a):null)||[];l.forEach(p=>{if(p&&p.stip)out.push(p.stip)});
 const SL=typeof arcStoryOf==='function'?arcStoryOf(a):null;if(SL&&SL.stip&&a.stage==='pay')out.push(SL.stip);if(a.stip)out.push(a.stip);if(Array.isArray(a.stips))out.push(...a.stips)}catch(e){}return out}
function bgCommit(m,b){if(!m)return false;if(m.type==='mitb')return true;
 const k=typeof stipKey==='function'?stipKey(m):m.stip;if(k==='bng'&&S.week===BNG_WEEK)return true;
 if(!k||k==='std'||!Array.isArray(S.arcs))return false;const ids=(m.sides||[]).flat();
 return S.arcs.some(a=>a&&!a.done&&ids.includes(a.a)&&S.w[a.a]&&S.w[a.a].own===b&&bgArcStips(a).includes(k))}
const bgHum=b=>b==='p'||(typeof ON==='function'&&ON());
const bgMatch=sl=>sl&&sl.k==='match'&&sl.d&&(typeof validMatch!=='function'||validMatch(sl.d));
const bgPrice=(m,b)=>stipPrice(stipKey(m),b);
function bgShow(){try{return curShow()}catch(e){return {ppv:false}}}
/* production for the budget: what's set for this brand (the offline rival's own pick when it hasn't set one) */
function bgProd(b,sh){try{const k=(S.prod&&S.prod[b]&&PROD[S.prod[b]])?S.prod[b]:prodOf(b,sh);return prodCost(k,sh,b)}catch(e){return 0}}
/* what's spoken for tonight: stipulations (minus `skip`), production (unless noProd) and the building */
function bgSpend(b,card,o){o=o||{};const sh=o.sh||bgShow();let s=0;(card||(S.card&&S.card[b])||[]).forEach(sl=>{if(bgMatch(sl)&&sl.d!==o.skip)s+=bgPrice(sl.d,b)});
 if(!o.noProd)s+=bgProd(b,sh);return s}
/* the offline rival keeps Blood & Guts money aside in the weeks before it */
/* and it keeps a cushion of RIVAL_CUSHION of a week's payroll, so a bad week doesn't put it in the red */
let RIVAL_CUSHION=.35;
/* v919: on Hard it gambles: it keeps only this share of the cushion and spends the rest on its shows */
let RIVAL_BOLD=.25;
function bgReserve(b){if(b!=='ai'||(typeof ON==='function'&&ON())||!S||S.phase!=='season')return 0;const d=BNG_WEEK-S.week;return (d>0&&d<=BG_RESERVE?stipPrice('bng',b):0)+Math.round(payroll(b)*RIVAL_CUSHION*(typeof rvReacts==='function'&&rvReacts()?RIVAL_BOLD:1))+(typeof tradeHeld==='function'?tradeHeld():0)}
/* this week's bills that a normal show won't cover (payroll and rehab bills beyond the TV deal and a 3½★ night's takings) stay in the bank */
/* what a week usually brings in: the TV deal plus this brand's usual TV-night takings (tickets, merch, ads; a running average
   of its own shows, or the 3½★ estimate before it has any), minus arena & crew */
function bgEarn(b){try{const g=S.bgG&&S.bgG[b];if(g==null)return weekEst(b);return Math.round(tvSigned(b)+g-opsCost(b))}catch(e){return 0}}
/* what a roster can be paid from each week once the building is paid for (the offline rival signs and re-signs inside it) */
function bgCap(b){return bgEarn(b)}
function bgBills(b){try{if(!S||S.phase!=='season')return 0;return Math.max(0,Math.round(payroll(b)+(typeof medBill==='function'?medBill(b):0)-bgEarn(b)))}catch(e){return 0}}
/* the offline rival makes room for a star it paid over budget for, or when payroll outgrows what it earns:
   its least valuable wrestler (not a champion, not the one it just kept) goes, while it has more than RIVAL_MIN */
const RIVAL_MIN=22;
function aiMakeRoom(keep,notes,max){max=max||2;let n=0;const fa=aiq('ai').fa;
 while(n<max&&payroll('ai')>bgCap('ai')*fa*1.05){const l=ownList('ai').filter(w=>w!==keep&&!isChamp(w.id)&&!w.inj).sort((x,y)=>val(x)-val(y));if(l.length<RIVAL_MIN)break;const w=l[0];if(!w)break;
  leave(w,`📝 ${S.rival} let ${w.name} go. ${w.name} is now a free agent.`,notes||[]);n++}return n}
window.aiMakeRoom=aiMakeRoom;window.bgReserve=bgReserve;window.bgCap=bgCap;window.bgEarn=bgEarn;
/* money left for tonight */
function bgLeft(b,card,o){return (S.money&&S.money[b]||0)+bgQuick(b,o)-bgSpend(b,card,o)-bgBills(b)-((o&&o.res===false)?0:bgReserve(b))}
/* ---- quick cash (v787): sponsored segments and the sportsbook sponsor pay by the size of the company, not by the show, so
   their money counts toward tonight's card the moment they're switched on (the rest of the sell-outs come out of tonight's
   takings, after the show). It lands in the bank with the night's other money, at the amount the budget counted (BG_QC).
   Only GMs' own sell-outs count: the offline rival decides its sell-outs on the night. o.sellOff leaves one out,
   o.noQuick all of them. */
const SELL_NOW=['spons','shill'];
const sellNow=k=>SELL_NOW.includes(k);
let BG_QC=null;
function bgQuickOf(b,sh){try{if(!bgHum(b)||!S.sell||!S.sell[b])return [];return sellOf(b,sh||bgShow()).filter(sellNow)}catch(e){return []}}
function bgQuick(b,o){o=o||{};if(o.noQuick)return 0;try{return bgQuickOf(b,o.sh).filter(k=>k!==o.sellOff).reduce((a,k)=>a+sellCash(k,{},b),0)}catch(e){return 0}}
window.SELL_NOW=SELL_NOW;window.sellNow=sellNow;window.bgQuick=bgQuick;
/* can this match take stipulation k? */
function bgCanStip(b,m,k,card){if(!m)return true;const pr=stipPrice(k,b);if(!pr)return true;const t=Object.assign({},m,{stip:k});if(bgCommit(t,b))return true;
 return pr<=bgLeft(b,card,{skip:m})}
/* roughly how much of tonight's commitments the network would have to front if the show were booked as it stands */
function bgAdvEst(b){try{const cc=bgCommitCost(b);if(!cc)return 0;const other=bgSpend(b)-cc;const avail=Math.max(0,(S.money[b]||0)+bgQuick(b)-other-bgBills(b));return Math.max(0,cc-avail)}catch(e){return 0}}
window.bgAdvEst=bgAdvEst;
window.bgCanStip=bgCanStip;window.bgBills=bgBills;window.bgLeft=bgLeft;window.bgCommit=bgCommit;window.bgSpend=bgSpend;

/* ---- trimming a card that spends more than the bank (bookers, and a last check before a show) ---- */
function bgTrim(b,card,o){o=o||{};const prot=o.protect||new Set();const dropped=[];let guard=20;
 while(bgLeft(b,card,{noProd:o.noProd})<0&&guard-->0){
  const l=(card||[]).filter(sl=>bgMatch(sl)&&!prot.has(sl.d)&&bgPrice(sl.d,b)>0&&!bgCommit(sl.d,b)&&sl.d.type!=='mitb').sort((x,y)=>bgPrice(y.d,b)-bgPrice(x.d,b));
  if(l.length){const d=l[0].d;dropped.push(STIPS[d.stip]?STIPS[d.stip].n:d.stip);d.stip='std';continue}
  if(!o.noProd&&S.prod&&S.prod[b]&&S.prod[b]!=='std'){S.prod[b]='std';dropped.push('production');continue}break}
 return dropped}
window.bgTrim=bgTrim;

/* the offline rival: its booker and its crowd tuner stay inside the budget (Suggest the rest is trimmed below) */
if(typeof autoBook==='function'){hookStep('autoBook','budget.js',{after(ctx,c,brand,show,extUsed,opt){
 try{if(Array.isArray(c)&&brand!=='p'&&!bgHum(brand))bgTrim(brand,c,{noProd:true})}catch(e){console.warn('budget',e)}return c}})}
/* the rival's production: never more than what's left after its stipulations */
if(typeof aiProd==='function'){hookStep('aiProd','budget.js',{after(ctx,k,b,show){try{const card=S.card&&S.card[b];const room=(S.money[b]||0)-bgSpend(b,card,{noProd:true,sh:show})-bgReserve(b);
 const ord=['max','plus','std'];let i=ord.indexOf(k);while(i<ord.length-1&&prodCost(ord[i],show,b)>room)i++;k=ord[Math.max(0,i)]}catch(e){}return k}})}

/* Suggest the rest (and the bots' assistants): the stipulations it adds have to fit what's left; yours stay */
['suggestCard','suggestCardEngaged'].forEach(fn=>{const f0=window[fn];if(typeof f0!=='function')return;window[fn]=function(){const c=f0.apply(this,arguments);
 try{if(Array.isArray(c)){const was=new Set(((S.card&&S.card.p)||[]).filter(bgMatch).map(sl=>JSON.stringify(sl.d)));const keep=new Set(c.filter(sl=>bgMatch(sl)&&was.has(JSON.stringify(sl.d))).map(sl=>sl.d));bgTrim('p',c,{protect:keep})}}catch(e){console.warn('budget suggest',e)}return c}});

/* ---- the show: a last check before the bell, then the network covers whatever a commitment left the bank short ---- */
function bgCommitCost(b){return ((S.card&&S.card[b])||[]).filter(sl=>bgMatch(sl)&&bgCommit(sl.d,b)).reduce((a,sl)=>a+bgPrice(sl.d,b),0)}
/* quick cash pays tonight what the budget counted when the card was booked */
hookStep('sellCash','budget: quick cash',{around(prev,k,c,b){const q=BG_QC&&BG_QC[b||'p'];if(q&&q[k]!=null)return q[k];return prev.call(this,k,c,b)}});
hookStep('airPair','budget: quick cash',{around(prev,...args){const q={};
 try{(typeof brands==='function'?brands():['p','ai']).forEach(b=>{const l=bgQuickOf(b);if(l.length){q[b]={};l.forEach(k=>q[b][k]=sellCash(k,{},b))}})}catch(e){console.warn('quick cash',e)}
 BG_QC=q;try{return prev.apply(this,args)}finally{BG_QC=null}}});
hookStep('airPair','budget: trim what the bank can\'t cover',{before(ctx){const pre=ctx.pre={};const bl=ctx.bl=typeof brands==='function'?brands():['p','ai'];S.bgcc={};
 try{bl.forEach(b=>{if(!S.card||!S.card[b]||!S.money||S.money[b]==null)return;const dr=bgTrim(b,S.card[b],{});if(dr.length)pre[b]=dr;const c=bgCommitCost(b);if(c)S.bgcc[b]=c})}catch(e){console.warn('budget show',e)}},
 after(ctx,out){const pre=ctx.pre,bl=ctx.bl;
 try{if(out&&out.cash&&!out.ppv)bl.forEach(b=>{const c=out.cash[b];if(!c||c.tix==null)return;const g=(c.tix||0)+(c.merch||0)+(c.ad||0);S.bgG=S.bgG||{};S.bgG[b]=S.bgG[b]==null?g:Math.round(S.bgG[b]*.75+g*.25)})}catch(e){}
 /* what each show spends on production and stipulations, kept apart for TV nights and PPVs (bgSpendAvg) */
 try{if(out&&out.cash)bl.forEach(b=>{const c=out.cash[b];if(!c||c.stip==null)return;const v=(c.stip||0)+(c.prod||0),k=out.ppv?'ppv':'tv';S.bgS=S.bgS||{};const o=S.bgS[b]=S.bgS[b]||{};o[k]=o[k]==null?v:Math.round(o[k]*(k==='ppv'?.5:.75)+v*(k==='ppv'?.5:.25))})}catch(e){}
 try{bl.forEach(b=>{if(pre[b]&&bgHum(b)&&out&&out.notes)out.notes.push(`${typeof ON==='function'&&ON()?nameOf(b)+': ':''}💸 Not enough in the bank for everything on the card: ${pre[b].join(', ')} ${pre[b].length>1?'were':'was'} dropped before the show.`)})}catch(e){}}});

/* ---- paying the network back, out of the TV deal, never into the red ---- */
/* the week's bills, the way endWeek settles them, to see whether a commitment would leave the bank short */
function bgWeekNet(b){try{return tvSigned(b)-payroll(b)-opsCost(b)-(typeof medBill==='function'?medBill(b):0)}catch(e){return 0}}
hookStep('endWeek','budget: network advances',{before(ctx){const adv=ctx.adv={};
 try{const cc=S.bgcc||{};Object.keys(cc).forEach(b=>{if(!S.money||S.money[b]==null)return;const end=(S.money[b]||0)+bgWeekNet(b);const short=Math.min(cc[b],Math.max(0,-end));
  if(short>0){S.money[b]+=short;S.adv=S.adv||{};S.adv[b]=(S.adv[b]||0)+short;adv[b]=short}});delete S.bgcc}catch(e){console.warn('advance',e)}},
 after(ctx,r,notes){const adv=ctx.adv;
 try{if(!(typeof ON==='function'&&ON())&&S.phase==='season'&&S.money&&S.money.ai!=null)aiMakeRoom(null,[],1)}catch(e){console.warn('rival payroll',e)}
 try{Object.keys(adv).forEach(b=>{if(bgHum(b)&&Array.isArray(notes))notes.push(`${typeof ON==='function'&&ON()?nameOf(b)+': ':''}🏦 The network fronted ${money(adv[b])} for this week's big match. It comes back out of the TV deal over the next few weeks.`)});
  if(S.adv)Object.keys(S.adv).forEach(b=>{if(adv[b])return;const owe=S.adv[b]||0;if(owe<=0){delete S.adv[b];return}const tv=typeof tvSigned==='function'?tvSigned(b):0;
  const pay=Math.max(0,Math.min(owe,Math.round(tv*ADV_CUT),Math.floor(S.money[b]||0)));S.money[b]-=pay;S.adv[b]=owe-pay;if(S.adv[b]<=0)delete S.adv[b];
  if(pay&&bgHum(b)&&Array.isArray(notes))notes.push(`🏦 ${typeof ON==='function'&&ON()?nameOf(b)+' paid':'You paid'} the network back ${money(pay)}${S.adv[b]?` (${money(S.adv[b])} to go)`:' — all square'}.`)})}catch(e){console.warn('advance',e)}}});

/* ---- a month of money: three TV weeks and a PPV, the way they settle ---- */
/* what a TV night brings in (tickets, merch, ads): this brand's running average, or the estimate at rating r */
function bgTvNight(b,r){try{const g=S.bgG&&S.bgG[b];if(r==null&&g!=null)return g;r=r==null?MB_PAR:r;let t=tixRev(b,false)+merchRev(b,r,false)+adRev(b,r);const T=econCap()*REV_CAP_TV;if(t>T)t=T+(t-T)*REV_KEEP;return Math.round(t)}catch(e){return 0}}
/* what a PPV night brings in (buys, gate, merch) after the venue bill, at rating r */
function bgPpvNight(b,r){try{r=r==null?MB_PAR:r;let t=tixRev(b,true)+merchRev(b,r,true)+ppvGross((typeof fbAud==='function'?fbAud(b,'ppv'):S.fans[b]),r,false);const T=econCap()*REV_CAP_PPV;if(t>T)t=T+(t-T)*REV_KEEP;return Math.round(t-ppvBill(b,false))}catch(e){return 0}}
/* rehab bills over the next month: each injured wrestler's bill for the weeks they're still out (at most a month) */
function bgMedMonth(b){try{if(typeof medBill!=='function'||!medBill(b))return 0;return Math.round(ownList(b).filter(w=>w.inj>0&&!w.susp&&!w.away).reduce((a,w)=>a+sal(w)*INJ_BILL*Math.min(MO,w.inj),0))}catch(e){return 0}}
/* the rating a forecast is built on: the average of this brand's last BG_RECENT shows, to the nearest ¼★ (the par rating
   before it has any). Every line of the month uses the same one, so the forecast never mixes your own record with a guess. */
const BG_RECENT=4;  /* howto.js's money paragraph quotes it */
function bgRate(b){try{const h=(S.history||[]).filter(x=>x[b]!=null).slice(-BG_RECENT);if(!h.length)return MB_PAR;return Math.round(h.reduce((a,x)=>a+x[b],0)/h.length*4)/4}catch(e){return MB_PAR}}
/* what a show usually spends on production and stipulations: running averages of TV nights and PPVs (S.bgS), fed by airPair */
function bgSpendAvg(b,ppv){const o=S.bgS&&S.bgS[b];const v=o&&o[ppv?'ppv':'tv'];return v==null?0:v}
/* the TV deal next season, at today's audience: renegotiated from the fanbase, with no new-company bonus or light-draft cut */
function bgNextTv(b){try{return Math.round(tvIncome(typeof fbAud==='function'?fbAud(b,'tv'):S.fans[b])*tvDiffF(b))}catch(e){return tvSigned(b)}}
/* the month: TV deal every week, the viewership bonus, three TV nights and one PPV night at the same rating (bgRate unless
   r is given), what your shows usually spend on production and stipulations, arena & crew, payroll and rehab. net = what a
   typical month leaves over. nextNet: the same month next season, the TV deal renegotiated at today's audience (the
   viewership bonus starts again from zero, and season 1's new-company bonus is gone). Selling out isn't counted. */
function bgMonth(b,r){try{const at=r==null?bgRate(b):r;const m={r:at,tv:tvSigned(b)*MO,vb:tvBonus(b)*MO,tvn:bgTvNight(b,at)*(MO-1),ppv:bgPpvNight(b,at),
  spend:Math.round(bgSpendAvg(b,false)*(MO-1)+bgSpendAvg(b,true)),ops:opsCost(b)*MO,pay:payroll(b)*MO,med:bgMedMonth(b)};
 m.net=m.tv+m.vb+m.tvn+m.ppv-m.spend-m.ops-m.pay-m.med;m.nextTv=bgNextTv(b)*MO;m.nextNet=m.net-m.tv-m.vb+m.nextTv;return m}
 catch(e){return {r:MB_PAR,tv:0,vb:0,tvn:0,ppv:0,spend:0,ops:0,pay:0,med:0,net:0,nextTv:0,nextNet:0}}}
function payRoom(b){return bgMonth(b||'p').net}
/* how much worse next season's month is than this one, when it's worse by more than BG_NEXT_K of a month's income (else 0).
   A growing company's renegotiated deal more than replaces the viewership bonus, so next season only shows when the
   audience hasn't grown enough to cover what the new deal loses (season 1's new-company bonus, above all) */
const BG_NEXT_K=.05;
function bgNextDrop(M){const d=M.net-M.nextNet,inc=M.tv+M.vb+M.tvn+M.ppv;return S&&S.phase==='season'&&d>BG_NEXT_K*inc?Math.round(d):0}
window.bgNextDrop=bgNextDrop;
const sgnMoney=v=>`${v>=0?'+':'−'}${money(Math.abs(Math.round(v)))}`;
/* the next PPV's week (this one when tonight is a PPV), or the season's last week when none is left */
function bgPpvWk(){for(let w=S.week;w<=SEASON;w++)if(PPVS[w])return w;return SEASON}
/* the bank after the next PPV, and after the viewership check the network brings the week after it: tonight's card as
   booked, then every week to the PPV at your recent rating (bgRate) and your usual production and stipulations, the TV
   deal, payroll, arena & crew, rehab bills and advance repayments as endWeek settles them. r: the rating to assume. */
function bgProject(b,r){try{if(!S||S.phase!=='season')return null;b=b||'p';const at=r==null?bgRate(b):r;const P=bgPpvWk();let bank=S.money[b]||0,owe=(S.adv&&S.adv[b])||0;
 const inj=ownList(b).filter(w=>w.inj>0&&!w.susp&&!w.away).map(w=>({n:w.inj,c:sal(w)*INJ_BILL}));const hum=typeof MOR_HUM!=='function'||MOR_HUM(b);
 const tv=tvSigned(b),vb=tvBonus(b),pay=payroll(b),ops=opsCost(b);let view=hum?((S.view&&S.view[b]&&S.view[b].amt)||0):0;
 for(let w=S.week;w<=P;w++){const ppv=!!PPVS[w];
  bank+=(ppv?bgPpvNight(b,at):bgTvNight(b,at))-(w===S.week?bgSpend(b)-bgQuick(b):bgSpendAvg(b,ppv));
  const k=w-S.week,med=INJ_BILL&&hum?inj.reduce((a,x)=>a+(x.n>k?x.c:0),0):0;
  bank+=tv+(hum?0:vb)-pay-ops-med;if(hum)view+=vb;
  if(owe>0){const p=Math.max(0,Math.min(owe,Math.round(tv*ADV_CUT),Math.floor(bank)));bank-=p;owe-=p}}
 return {bank:Math.round(bank+view),view:Math.round(view),wk:P,ppv:PPVS[P]||'the season finale',owe:Math.round(owe)}}catch(e){return null}}
window.bgProject=bgProject;window.bgRate=bgRate;window.bgPpvWk=bgPpvWk;
/* ---- does the bank last? the Finances card's headline (finSay) ----
   A new company loses money every month by design: the draft cap (CAP_X) sits above the cap the economy runs on (ECON_X), the
   starting bank covers the gap, and a growing audience closes it around midseason. So the card only warns when the bank is
   really heading for the red with the audience growing the way it has been. */
/* weekly growth of the TV audience this year: today's against the one the year's deal was signed at (read back from the deal) */
function bgPace(b){try{const d=S.tvdeal&&S.tvdeal[b],n=(S.history||[]).filter(x=>x.s===S.season&&x[b]!=null).length;if(d==null||!n)return 0;
 const f0=250000*Math.pow(Math.max(0,1+(d/econCap()-TV_BASE)/TV_GROW-.6)/.4,2);return (fbAud(b,'tv')-f0)/n}catch(e){return 0}}
/* weeks until the bank can't cover payroll (past redLine), or 0 when it holds for BG_RUN weeks: every week at the recent
   rating and usual spending, tickets, ads, buys and the viewership bonus growing with the audience (bgPace) */
const BG_RUN=4;  /* one PPV cycle: looking 12 weeks out cried wolf in over half of healthy new games */
function bgRunway(b){try{if(!S||S.phase!=='season')return 0;b=b||'p';const at=bgRate(b),a0=fbAud(b,'tv'),pace=bgPace(b),F0=fanF(a0),d=S.tvdeal&&S.tvdeal[b],red=redLine(b);
 const mTv=merchRev(b,at,false),mPpv=merchRev(b,at,true),tvn=bgTvNight(b,at),ppv=bgPpvNight(b,at),fix=tvSigned(b)-payroll(b)-opsCost(b),med=bgMedMonth(b)/MO;
 let bank=S.money[b]||0,view=(S.view&&S.view[b]&&S.view[b].amt)||0,due=0;
 for(let k=0;k<BG_RUN&&S.week+k<=SEASON;k++){const w=S.week+k,P=!!PPVS[w],f=Math.max(50000,a0+pace*k),x=fanF(f)/F0;bank+=due;due=0;
  bank+=P?ppv+(ppv-mPpv)*(x-1):tvn+(tvn-mTv)*(x-1);bank-=k?bgSpendAvg(b,P):bgSpend(b)-bgQuick(b);bank+=fix-(k<MO?med:0);
  if(d!=null)view+=Math.max(0,(tvIncome(f)-d)*TV_VIEW);if(P){due=view;view=0}
  if(bank<-red)return k+1}
 return 0}catch(e){return 0}}
/* the average rating that would break a typical month even, to the next ¼★ (null when 5★ wouldn't) */
function bgEven(b){for(let r=Math.max(1,bgRate(b));r<=5;r+=.25)if(bgMonth(b,r).net>=0)return r;return null}
/* the headline: what a typical month does to you, whether the bank covers it, and what to do about it */
const BG_NEW_WK=12,BG_AIM=[3.75,4];  /* a full-cap company's month usually turns positive around week 8 */
function finSay(M,pj){const lose=money(-M.net),run=inRed('p')?0:bgRunway('p'),now=S.phase==='season',yng=now&&S.season===1&&S.week<=BG_NEW_WK;
 const cover=pj&&pj.bank>=0?`Your bank covers you through ${esc(pj.ppv)}, with about ${money(pj.bank)} left. `:pj?`Your bank dips to about ${money(pj.bank)} by ${esc(pj.ppv)}, so go easy on extras. `:'';
 if(M.net>=0)return {warn:false,h:`You make about ${money(M.net)} a month more than you spend.`,t:'That\'s your room for new contracts and bigger nights.'};
 if(!run&&!inRed('p')&&yng)return {warn:false,h:`You spend about ${lose} a month more than you make. That's normal for a new company.`,
  t:`${cover}Growing your audience closes the gap: ${M.r>=BG_AIM[1]?`keep your shows at ${BG_AIM[1]}★ or better`:`aim for ${M.r>=BG_AIM[0]?'':`${fracTxt(BG_AIM[0])}★ shows now and `}${BG_AIM[1]}★ ${M.r>=BG_AIM[0]?'shows ':''}by midseason`}.`};
 const ev=bgEven('p'),up=ownList('p').filter(w=>w.con<=6),fix=[];
 fix.push(ev?`average about ${fracTxt(ev)}★`:'grow your audience');
 if(M.spend>0)fix.push(`trim the ${money(M.spend)} a month you spend on production and stipulations`);
 if(up.length)fix.push(`let an expiring contract go (${up.length} up within 6 weeks, ${moSal(up.reduce((a,w)=>a+sal(w),0))})`);
 return {warn:!!run,h:run?`You're on course to miss payroll ${run===1?'this week':`in about ${run} weeks`}.`:`You spend about ${lose} a month more than you make.`,
  t:`${run?`You spend about ${lose} a month more than you make. `:cover}To close the gap: ${fix.length>1?fix.slice(0,-1).join(', ')+' or '+fix[fix.length-1]:fix[0]}.`}}
window.bgRunway=bgRunway;window.bgPace=bgPace;window.finSay=finSay;
/* what a contract does to the budget: dSal = the change in weekly salary, bonus = due on signing */
function roomCard(dSal,bonus,o){o=o||{};const M=bgMonth('p'),r0=M.net,r1=r0-dSal*MO,n1=M.nextNet-dSal*MO,bank=S.money.p||0;const cls=v=>v>=0?'good':'bad';
 return `<div class="card"><div class="row sb"><span>Left over a month</span><span><b class="${cls(r0)}">${sgnMoney(r0)}</b> → <b class="${cls(r1)}">${sgnMoney(r1)}</b>/mo</span></div>
 ${bgNextDrop(M)?`<div class="row sb"><span class="muted tiny">Next season, at today's audience</span><span class="tiny"><b class="${cls(n1)}">${sgnMoney(n1)}</b>/mo</span></div>`:''}
 ${r1<0?`<div class="tiny"><b class="bad">You'd lose about ${money(-r1)} in a typical month</b> (3 TV shows and a PPV at ${fracTxt(M.r)}★).</div>`:''}
 ${bonus?`<div class="row sb" style="margin-top:4px"><span class="tiny">Bonus due on signing</span><span class="tiny">${money(bonus)} of ${money(bank)} in the bank → <b class="${cls(bank-bonus)}">${money(bank-bonus)}</b></span></div>`:''}</div>`}
/* one line for a quick re-sign button */
function roomAfter(dSal){const r=payRoom('p')-dSal*MO;return `<span class="${r>=0?'muted':'bad'} tiny">Left over a month after: ${sgnMoney(r)}</span>`}
window.bgMonth=bgMonth;window.payRoom=payRoom;window.roomCard=roomCard;window.roomAfter=roomAfter;window.bgTvNight=bgTvNight;window.bgPpvNight=bgPpvNight;

/* ---- two PPVs before the year ends: a heads-up when next year's month looks worse than this one (bgNextDrop) ---- */
const BG_WARN=()=>SEASON-7;   /* the week that starts right after the year's third-last PPV */
hookStep('endWeek','budget: next year\'s TV deal',{after(ctx,r,notes){try{if(ON()||S.phase!=='season'||S.week!==BG_WARN()||!Array.isArray(notes))return;
 const M=bgMonth('p'),l=tvLaunch('p'),d=bgNextDrop(M);if(!d)return;const n=`📺 Two PPVs left in the year, and your audience hasn't grown enough to keep next year's money where it is. The TV deal is renegotiated at your audience: about ${moSal(bgNextTv('p'))} at today's fans${l?`, without the ${moSal(l)} new-company bonus`:''}. A typical month would leave ${sgnMoney(M.nextNet)} (${sgnMoney(M.net)} now). Grow the audience before the year ends, or go easy on contracts that carry into next year.`;
 notes.push(n);news(n)}catch(e){console.warn('next season',e)}}});

/* ---- the Office: what's owed to the network ---- */
if(typeof finCard==='function'){hookStep('finCard','budget.js',{after(ctx,h){try{const o=S.adv&&S.adv.p,a=bgAdvEst('p');let x='';
 if(a>0)x+=`<div class="tiny mt">🏦 Tonight's card costs ${money(a)} more than your budget. The network fronts up to that for the big match (less if tonight's takings cover some) and takes it back out of your TV deal (up to ${Math.round(ADV_CUT*100)}% a week).</div>`;
 if(o>0)x+=`<div class="muted tiny mt">🏦 Owed to the network: <b>${money(o)}</b>, repaid from the TV deal (up to ${Math.round(ADV_CUT*100)}% a week).</div>`;
 if(S.phase==='season')x+=`<div class="mt">${advTag()}</div>`;
 if(x&&typeof h==='string')h=h.replace(/<\/div>\s*$/,x+'</div>')}catch(e){}return h}})}

/* ---- paying for a greyed-out option with a network advance (human GMs) ---- */
/* tap a greyed-out stipulation, production or office choice twice and the network fronts what the bank is short, ADV_FEE on
   top: one advance a week (S.advWk holds the week it was taken), and never more than ADV_MAX of a week's TV deal owed at once */
let ADV_TAP=null;const ADV_TAP_MS=4000;
const advRound=v=>Math.max(5,Math.ceil(v/5)*5);
/* why the network won't front `need` right now ('' when it will) */
function advWhy(need,b){b=b||'p';try{if(!S||S.phase!=='season'||typeof tvSigned!=='function')return 'off';
 if(S.advWk&&S.advWk[b]===AW())return 'The network already fronted you money this show.';
 const owe=(S.adv&&S.adv[b])||0;if(owe+Math.round(advRound(need)*(1+ADV_FEE))>Math.round(tvSigned(b)*ADV_MAX))return owe?`The network won't front more until you pay back some of the ${money(owe)} you owe.`:'That\'s more than the network will front.';
 return ''}catch(e){return 'off'}}
function advOk(need){return !advWhy(need)}
/* advances left this show: 0 once one is taken this week, or when what's owed leaves no room under the cap */
function advLeft(b){return advWhy(5,b)?0:1}
const advLeftTxt=n=>`${n} advance${n===1?'':'s'} remaining`;
/* the small "N advances remaining" tag (Book screen production, the Office's finances) */
function advTag(){if(!S||S.phase!=='season')return '';const n=advLeft('p');return `<span class="tg ${n?'good':''} advtag" title="Tap a greyed-out option twice and the network fronts what the bank is short (${Math.round(ADV_FEE*100)}% on top, one a show).">🏦 ${advLeftTxt(n)}</span>`}
/* the hint on a greyed-out option */
function advHint(need){return advOk(need)?` Tap twice to have the network front ${money(advRound(need))} (${advLeftTxt(advLeft('p'))}).`:''}
/* the first tap explains, a second tap on the same option within ADV_TAP_MS takes the advance; true once the money is in the bank */
function advTap(key,need,what){if(typeof mpLocked==='function'&&mpLocked())return false;need=advRound(need);const why=advWhy(need);
 if(why){toast(`Not enough in the bank for ${what}.${why==='off'?'':' '+why}`);return false}
 const owe=Math.round(need*(1+ADV_FEE)),now=Date.now();
 if(!(ADV_TAP&&ADV_TAP.k===key&&now-ADV_TAP.t<ADV_TAP_MS)){ADV_TAP={k:key,t:now};toast(`Short ${money(need)} for ${what}. Tap again: the network fronts it, you pay back ${money(owe)}.`);return false}
 ADV_TAP=null;advTake(need,what);return true}
/* the network fronts `need` now (rounded up, ADV_FEE on top), no questions asked: the caller has checked advWhy */
function advTake(need,what){need=advRound(need);const owe=Math.round(need*(1+ADV_FEE));S.money.p=(S.money.p||0)+need;S.adv=S.adv||{};S.adv.p=(S.adv.p||0)+owe;S.advWk=S.advWk||{};S.advWk.p=AW();
 setTimeout(()=>toast(`🏦 The network fronted ${money(need)} for ${what}. You owe it ${money(S.adv.p)}, out of your TV deal.`),0)}
window.advWhy=advWhy;window.advLeft=advLeft;window.advTag=advTag;window.advOk=advOk;window.advHint=advHint;window.advTap=advTap;

/* ---- office choices that cost money need it in the bank ---- */
function bgOptCost(o,x){const t=(o.t||'')+' '+(o.d||'');if(/\{COST\}/.test(t)&&x&&x.cost)return x.cost;const m=t.match(/\(\$(\d+(?:\.\d+)?)(K|M)\)/);return m?Math.round(+m[1]*(m[2]==='M'?1000:1)):0}
window.bgOptCost=bgOptCost;
if(typeof openCrisis==='function'){hookStep('openCrisis','budget.js',{around(oc,...args){const r=oc.apply(this,args);
 try{const c=S.crisis;if(!c||!CRISES[c.k])return r;const C=CRISES[c.k];const x=crisisCtx();const cost=C.ch.map(o=>bgOptCost(o,x));const bank=S.money.p||0;
  if(!cost.some((v,i)=>!v||v<=bank))return r;
  document.querySelectorAll('#modal .choice, .modal .choice').forEach((el,i)=>{if(cost[i]&&cost[i]>bank){el.classList.add('dis');el.setAttribute('aria-disabled','true');el.style.opacity='.45';const n=document.createElement('div');n.className='muted tiny';n.textContent=`Not enough in the bank (${money(bank)}).${advHint(cost[i]-bank)}`;el.appendChild(n)}})}catch(e){}return r}})}
if(typeof crisisChoose==='function'){hookStep('crisisChoose','budget.js',{around(cc,...args){let [i]=args;try{const c=S.crisis;if(c&&CRISES[c.k]){const C=CRISES[c.k];const x=crisisCtx();const cost=C.ch.map(o=>bgOptCost(o,x));
 if(cost[i]&&cost[i]>(S.money.p||0)&&cost.some(v=>!v||v<=(S.money.p||0))&&!advTap('crisis:'+c.k+':'+i,cost[i]-(S.money.p||0),'that'))return}}catch(e){}return cc.apply(this,args)}})}
/* a friend's visit: the bonus and the dinner need the money */
if(typeof fgAnswer==='function'){hookStep('fgAnswer','budget.js',{around(fa,...args){let [i]=args;try{const x=fgVisit();if(x&&i===0){const c=x.v.d<0?fgCost(x.F,x.A):15;if((S.money.p||0)<c&&!advTap('fg',c-(S.money.p||0),'that'))return ''}}catch(e){}return fa.apply(this,args)}})}
if(typeof openFg==='function'){hookStep('openFg','budget.js',{after(ctx,r){try{const x=fgVisit();if(x){const c=x.v.d<0?fgCost(x.F,x.A):15;if((S.money.p||0)<c){const el=document.querySelector('[onclick="fgPick(0)"]');if(el){el.classList.add('dis');el.setAttribute('aria-disabled','true');el.style.opacity='.45';const n=document.createElement('div');n.className='muted tiny';n.textContent=`Not enough in the bank (${money(S.money.p||0)}).${advHint(c-(S.money.p||0))}`;el.appendChild(n)}}}}catch(e){}return r}})}

/* ---- switching a quick-cash sell-out off (v787) ---- */
/* its money leaves tonight's budget at once. If the card no longer fits, a sheet lists what it was paying for: cut
   stipulations or production until it fits, have the network front the rest, or keep the sell-out. Commitments (Blood &
   Guts on its night, Money in the Bank, an arc's stipulation) aren't on the list: the network covers those on the night. */
let SOFF=null;
function sellOffItems(){const sh=bgShow(),out=[];
 ((S.card&&S.card.p)||[]).forEach((sl,i)=>{if(!bgMatch(sl)||bgCommit(sl.d,'p'))return;const pr=bgPrice(sl.d,'p');const k=stipKey(sl.d);
  if(pr>0)out.push({i,pr,n:STIPS[k]?STIPS[k].n:'Stipulation',w:(sl.d.sides||[]).map(sideName).join(' vs ')})});
 const pk=prodOf('p',sh);if(pk!=='std'){const pc=prodCost(pk,sh);if(pc>0)out.push({prod:true,pr:pc,n:PROD[pk].n})}
 return out}
function sellOffShort(k){return Math.max(0,Math.ceil(-bgLeft('p',null,{sellOff:k})))}
function sellOffLocked(){return (typeof mpLocked==='function'&&mpLocked())||(typeof ON==='function'&&ON()&&((S.online&&S.online.booked)||{}).p)}
function sellOffDone(){const k=SOFF;SOFF=null;if(!k||!S.sell||!S.sell.p)return;S.sell.p=S.sell.p.filter(x=>x!==k);closeModal();save();render();
 toast(`${SELL[k].n} switched off. Tonight's card fits the bank.`)}
function sellOffSheet(){const k=SOFF;if(!k||!SELL[k])return;const short=sellOffShort(k),it=sellOffItems();if(!short||!it.length)return sellOffDone();
 const o=SELL[k],q=sellCash(k,{},'p'),need=advRound(short),adv=advOk(need);
 openModal(`<div class="muted"><span class="live-tag">THE BILL</span>${esc(bgShow().name||'Tonight')}</div><div class="h mhd mt">Switch off ${o.i} ${esc(o.n)}?</div>
 <p class="scene">Its ${money(q)} is paying for tonight's card. Without it you're <b class="bad">${money(short)} short</b>, so you can no longer afford everything below. Cut something until it fits${adv?', have the network front the rest':''}, or keep the sell-out.</p>
 ${it.map((x,j)=>`<button class="choice" onclick="sellOffCut(${j})"><span class="key"><span>✂️</span></span><div>${x.prod?`Standard production instead of ${esc(x.n)}`:`${esc(x.w)}: standard match instead of ${esc(x.n)}`}</div><div class="muted tiny">Saves ${money(x.pr)}${x.pr>=short?' · enough on its own':''}</div></button>`).join('')}
 ${adv?`<button class="choice" onclick="sellOffAdv()"><span class="key"><span>🏦</span></span><div>Have the network front ${money(need)}</div><div class="muted tiny">You pay back ${money(Math.round(need*(1+ADV_FEE)))} out of your TV deal · ${advLeftTxt(advLeft('p'))}</div></button>`:''}
 <button class="choice" onclick="sellOffKeep()"><span class="key"><span>💵</span></span><div>Keep ${esc(o.n)} on</div><div class="muted tiny">${money(q)} stays in tonight's budget</div></button>`)}
function sellOffOpen(k){SOFF=k;sellOffSheet()}
function sellOffCut(j){if(sellOffLocked())return;const x=sellOffItems()[j];if(!x)return sellOffSheet();
 if(x.prod){S.prod=S.prod||{};S.prod.p='std'}else{const sl=S.card.p[x.i];if(sl&&sl.d)sl.d.stip='std'}
 toast(x.prod?`Standard production tonight (saves ${money(x.pr)}).`:`${x.w}: standard match (saves ${money(x.pr)}).`);save();sellOffSheet()}
function sellOffAdv(){if(sellOffLocked()||!SOFF)return;const short=sellOffShort(SOFF);if(!short)return sellOffDone();const need=advRound(short);if(!advOk(need))return sellOffSheet();
 advTake(need,'tonight\'s card');sellOffDone()}
function sellOffKeep(){SOFF=null;closeModal()}
if(typeof setSell==='function')hookStep('setSell','budget: quick cash',{around(prev,k){
 try{if(!sellOffLocked()&&sellNow(k)&&S.sell&&(S.sell.p||[]).includes(k)&&S.phase==='season'&&sellOffShort(k)>0&&sellOffItems().length)return sellOffOpen(k)}catch(e){console.warn('sell-off',e)}
 return prev.call(this,k)}});
window.advTake=advTake;window.sellOffOpen=sellOffOpen;window.sellOffCut=sellOffCut;window.sellOffAdv=sellOffAdv;window.sellOffKeep=sellOffKeep;
