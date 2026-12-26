/* Tony Khan Simulator — Open Challenges (v104).
   Book one wrestler and throw the door open. Whoever answers is drawn from your roster and the free agents, matched
   to the challenger's standing: a top star draws a top star, a midcarder draws a midcarder. The crowd builds up a
   favourite in their heads beforehand — get that answer (or someone bigger) and the place erupts; get somebody they
   didn't want and you can hear the air leave the building. Nobody knows who it is until
   that match comes up in the reveal, and nobody scripts the finish: they fight it out. What you've booked shapes who comes: a
   rival or a contender to the challenger's belt is likelier to answer and to be who the crowd wants (ocTie, ocChase). One of
   your own answering starts a rivalry (ocAfter), and winning challenge after challenge builds a run (w.ocr) that makes the
   crowd's favourite likelier to come and pays off for whoever ends it. The offline rival books them too, on the night (ocRival). A free agent who answers and impresses can be signed afterwards at a discount, for one week only.
   Loaded before the main script; everything here only runs once a game is going. */
'use strict';
const OC_OFFER=.6; /* a free agent who impressed signs for 60% of the usual cost */
function ocLvl(w){return w.pop*.55+w.ring*.45}
function ocPending(m){return !!(m&&m.type==='open'&&!(m.open&&m.open.who))}
function ocIssuer(m){const id=m&&m.sides&&m.sides[0]&&m.sides[0][0];return id?S.w[id]:null}
/* everyone who could plausibly answer: your roster (not elsewhere on the card) and unsigned free agents, same division */
function ocPool(I,brand,card){const used=new Set();(card||S.card[brand]||[]).forEach(sl=>{if(!sl||!sl.d)return;if(sl.k==='match'&&sl.d.sides)sl.d.sides.flat().forEach(x=>x&&used.add(x));if(sl.k==='promo'){used.add(sl.d.a);if(sl.d.b)used.add(sl.d.b)}});
 return Object.values(S.w).filter(w=>w!==I&&!w.inj&&w.g===I.g&&!w.cw&&(w.own===brand?!used.has(w.id)&&!inTeam(w.id,I.id):!w.own))}
/* a run: open challenges won in a row, each within OC_GAP weeks of the last. w.ocr={n, w: the week of the last one} */
const OC_GAP=3,OC_RUNMAX=4;
function ocRun(w){return w&&w.ocr&&AW()-w.ocr.w<=OC_GAP?w.ocr.n:0}
/* their heat, once it's a rivalry the crowd knows (they haven't just met) */
/* for the Book screen */
function ocRunTxt(m){const n=ocRun(ocIssuer(m));return n>=2?` · ${n} in a row`:''}
function ocMet(a,b){return recentMeets(a.id,b.id).some(w=>AW()-w<=2)}
function ocTie(I,w){const h=heatOf(I.id,w.id);return h>=FTIER[0][0]&&!isStale(I.id,w.id)&&!ocMet(I,w)?h:0}
/* the #1 contender to a belt the challenger holds */
function ocChase(I,w){return Object.entries(S.ctd||{}).some(([t,c])=>c&&c.a===w.id&&S.titles[t]&&S.titles[t].kind==='singles'&&S.titles[t].holders.includes(I.id))&&!ocMet(I,w)}
/* saved for later: their match is already promised, signed or planned for a coming show */
function ocSaved(a,b,brand){return pendingPromises().some(x=>x.b&&key(x.a,x.b)===key(a.id,b.id))||brand==='ai'&&!ON()&&typeof rvPlanned==='function'&&rvPlanned(a.id,b.id)}
/* who the crowd is hoping for: the biggest name who could realistically show up, with a rival or a contender ahead of a stranger */
function ocHope(I,brand,card){const L=ocLvl(I);const pool=ocPool(I,brand,card).filter(w=>!ocSaved(I,w,brand)&&!ocMet(I,w));const tie=w=>ocTie(I,w)||ocChase(I,w);
 let l=pool.filter(w=>tie(w)||ocLvl(w)>=L-2&&ocLvl(w)<=L+12);if(!l.length)l=pool.filter(w=>ocLvl(w)>=L-15&&ocLvl(w)<=L+15);
 const v=w=>w.pop+ocTie(I,w)*.5+(ocChase(I,w)?15:0);l.sort((a,b)=>v(b)-v(a));return l[0]||null}
/* why them, in a few words for the Book screen */
function ocHopeWhy(I,h){return !I||!h?'':ocChase(I,h)?'the #1 contender':ocTie(I,h)?'their rival':''}
const OC_FA=.5; /* your own roster is likelier to answer than a free agent of the same standing: that's where a rivalry starts */
const OC_HOPE=.25,OC_HOPEMAX=.6; /* chance the crowd gets exactly who they wanted: up with their feud, a title chase and the run */
function ocHopeP(I,h){return Math.min(OC_HOPEMAX,OC_HOPE+Math.min(.25,ocTie(I,h)/200)+(ocChase(I,h)?.1:0)+.05*Math.min(OC_RUNMAX,ocRun(I)))}
function ocDraw(I,brand,hopeId){const L=ocLvl(I);const all=ocPool(I,brand),free=all.filter(w=>!ocSaved(I,w,brand)),pool=free.length?free:all;if(!pool.length)return null;const h=hopeId&&pool.find(w=>w.id===hopeId);
 if(h&&Math.random()<ocHopeP(I,h))return h;const rest=pool.filter(w=>w!==h);if(!rest.length)return h||null;
 return wpick(rest,w=>{const d=ocLvl(w)-L;return Math.exp(-(d/7)*(d/7))*(d>12?.3:1)*(1+ocTie(I,w)/20)*(ocChase(I,w)?2:1)*(ocMet(I,w)?.2:1)*(w.own?1:OC_FA)+.0001})}
/* how the crowd takes it: the stars, the fans, and the few words the reveal uses */
function ocVerdict(I,W,hope){if(hope&&W.id===hope.id)return {k:'dream',st:.5,fans:4000,t:'the crowd got who they wanted'};
 const H=hope?hope.pop:I.pop;
 if(W.pop>=H-4)return {k:'big',st:.25,fans:2000,t:'huge reaction'};
 if(W.pop>=Math.min(H-12,I.pop-5))return {k:'ok',st:0,fans:0,t:'solid reaction'};
 return {k:'flat',st:-.5,fans:-2500,t:hope?`the crowd wanted ${hope.name}`:'flat reaction'}}
/* as the show airs (airPair): who answers, how the crowd takes it, and who wins */
function ocResolve(m,brand){const I=ocIssuer(m);if(!I)return false;m.open=m.open||{};const hope=m.open.hope&&S.w[m.open.hope]?S.w[m.open.hope]:null;
 const W=ocDraw(I,brand,hope&&!hope.inj&&(hope.own===brand||!hope.own)?hope.id:null);if(!W)return false;
 m.sides[1]=[W.id];m.type='singles';m.winner=0;m.fin='clean';delete m.ri;m.open.who=W.id;m.open.fa=!W.own;
 const v=ocVerdict(I,W,hope);m.open.v=v.k;m.open.h0=heatOf(I.id,W.id);
 m.winner=ocContest(m);/* nobody scripts the finish, and the crowd can tell: +¼★ */const run=m.open.run=ocRun(I),end=m.winner&&run>=2?Math.min(OC_RUNMAX,run):0;/* two in a row is a run */
 /* ending a run: fans for the show and a star made of whoever did it */
 const fans=m.open.fans=v.fans+end*OC_ENDF;m.open.end=end;const ev=evNew(m),st=v.st+.25;ev.stars+=st;
 ev.notes.push('🎤 '+evLine(`${m.open.fa?'Free agent ':''}${W.name} answered the challenge${end?` and ended ${I.name}'s run at ${run}`:m.winner?' and won':run?`, but ${I.name} made it ${run+1} in a row`:''}`,st,fans?`${fans>0?'+':'−'}${(Math.abs(fans)/1000)}K fans`:'',v.t));return true}
const OC_ENDF=1500,OC_ENDP=1; /* a run's end, for each challenge it had won (up to OC_RUNMAX): fans, and popularity for the winner */
const OC_RIV=7,OC_RIVB=12; /* the rivalry an answer starts: any answer; one the crowd wanted, or that beat the challenger */
function ocContest(m){const I=S.w[m.sides[0][0]],W=S.w[m.sides[1][0]];const sc=(w,b)=>ocLvl(w)+(w.mom||0)*2+R(0,22)+b;return sc(W,2*Math.min(OC_RUNMAX,m.open&&m.open.run||0))>sc(I,3)?1:0}/* the longer the run, the harder everyone comes for it */
/* after the match airs: a free agent who impressed can be signed at a discount for a week */
function ocAfter(b,m,res,notes){if(!m.open||!m.open.who)return;const W=S.w[m.open.who];if(!W)return;
 if(m.open.fans)S.fans[b]=Math.max(50000,(S.fans[b]||0)+m.open.fans);
 const I=S.w[m.sides[0][0]];if(I&&!m.nc){if(m.winner===0)I.ocr={n:(m.open.run||0)+1,w:AW()};else delete I.ocr}
 if(m.open.end&&!m.nc)W.pop=clamp(W.pop+m.open.end*OC_ENDP*2*(1-W.pop/110),1,100);
 const riv=m.open.v==='dream'||m.winner&&!m.nc?OC_RIVB:OC_RIV;
 /* one of the show's own: a rivalry starts (unless this match just settled the one they had) */
 if(I&&!m.open.fa&&heatOf(I.id,W.id)>=(m.open.h0||0))bumpHeat(I.id,W.id,riv*(hasT(I,'heatm')||hasT(W,'heatm')?1.3:1),notes,'answering the open challenge');
 if(!m.open.fa||W.own)return;const won=m.sides[m.winner]&&m.sides[m.winner].includes(W.id);
 if(m.title&&won&&S.titles[m.title]&&S.titles[m.title].holders.includes(W.id))W.ocKeep=AW();
 if(b==='ai'&&!ON())return ocRivalSign(W,I,riv,res.stars>=3+MB_SHIFT||won,notes);
 if(res.stars>=3+MB_SHIFT||won){S.ocOffer={id:W.id,by:I&&I.id,riv,cost:Math.max(5,Math.round(signCost(W)*OC_OFFER)),w:AW()};
  notes.push(`📝 ${W.name} made an impression. The locker room wants them to stay — you can sign them at a discount (${money(S.ocOffer.cost)}) this week.${W.ocKeep?' They\'re holding your title, so sign them or it will be vacated.':''}`)}
 else notes.push(`👋 ${W.name} heads back to free agency.`)}
function ocOfferLive(){const o=S.ocOffer;if(!o||!S.w[o.id]||S.w[o.id].own||AW()>o.w+1){if(o)S.ocOffer=null;return null}return o}
function ocSign(){if(typeof mpLocked==='function'&&mpLocked())return;const o=ocOfferLive();if(!o)return closeModal();const w=S.w[o.id];
 if(ownList('p').length>=30)return toast('Your roster is full (30).');if(S.money.p<o.cost)return toast('Not enough money.');
 S.money.p-=o.cost;w.sal=mkt(w);w.own='p';w.con=conTerm(w,'p',0);w.mor=85;w.fee=0;delete w.ocKeep;if(S.fa)delete S.fa[w.id];S.ocOffer=null;
 if(o.by&&S.w[o.by]&&S.w[o.by].own==='p')bumpHeat(o.by,w.id,o.riv||OC_RIV,[],'answering the open challenge');
 news(`✍️ ${S.gm} signed ${w.name} after their open challenge.`);save();closeModal();render();toast(`${w.name} signed!`)}
function ocPass(){const o=S.ocOffer;if(o&&S.w[o.id]){const w=S.w[o.id];delete w.ocKeep}S.ocOffer=null;save();render();if(typeof openBrief==='function')openBrief()}
function ocBrief(){const o=ocOfferLive();if(!o)return [];const w=S.w[o.id];
 return [{i:'📝',t:'Open challenge contract offer',tag:'This week only',rows:[`<div class="brow"><div class="row sb"><span>${face(w)} <b>${esc(w.name)}</b> · POP ${Math.round(w.pop)}<br><span class="muted tiny">Usually ${money(signCost(w))} to sign — yours for ${money(o.cost)}${w.ocKeep?' · holding your title: sign or it\'s vacated':''}</span></span></div><div class="row" style="margin-top:6px"><button class="mini" onclick="ocSign()">Sign ${money(o.cost)}</button><button class="mini" onclick="ocPass()">Pass</button></div></div>`]}]}

/* ---- the offline rival ---- */
/* on a TV night it can turn one of its singles matches into an open challenge: a champion's TV defense, the belt still on the line, or
   an ordinary match, to keep a run going or start one with a champion or someone on a hot streak. Same draw, same coin-flip finish as yours */
const OC_RV={start:.4,keep:.85};
function ocRival(card,show){if(ON()||!Array.isArray(card)||!show||show.ppv||S.phase!=='season')return;const np=nextPPV();if(np&&np.in===1)return;/* the go-home show is for the PPV's matches */
 if(card.some(sl=>sl&&sl.d&&sl.d.type==='open'))return;
 const own=new Set((S.rvProm||[]).map(x=>x.id));
 const used=new Set();card.forEach(sl=>{const d=sl&&sl.d;if(!d)return;if(sl.k==='match'&&d.sides)d.sides.flat().forEach(i=>used.add(i));if(sl.k==='promo'){used.add(d.a);if(d.b)used.add(d.b)}});
 const main=card.filter(sl=>sl&&sl.k==='match'&&sl.d).pop();/* advertised all week, so it stays */
 const free=card.filter(sl=>{const d=sl&&sl!==main&&sl.k==='match'&&sl.d;return d&&d.type==='singles'&&!d.tour&&!d.ri&&!d.arc&&!d.cash&&!d.sp&&!d._pr&&!d._rv&&(!d.stip||stipOk(d.stip,'open',false,d))&&validMatch(d)&&heatOf(...d.sides.flat())<FTIER[0][0]&&!d.sides.flat().some(i=>own.has(i))});if(!free.length)return;
 const holds=(w,t)=>S.titles[t]&&S.titles[t].holders.includes(w.id),
  /* the match they'd take: their own tonight (a title match only if the belt is theirs), else any ordinary one */
  slot=w=>{const m=free.find(x=>x.d.sides.flat().includes(w.id));return m?(!m.d.title||holds(w,m.d.title)?m:null):used.has(w.id)||w.fat>=FAT_OK?null:free.find(x=>!x.d.title)||null};
 const ok=w=>!w.inj&&!w.retd&&!!slot(w);/* its PPV opponent stays away (ocSaved) */
 const l=ownList('ai').filter(ok),run=l.filter(w=>ocRun(w)).sort((a,b)=>ocRun(b)-ocRun(a))[0];let I=null;
 if(run){if(Math.random()<OC_RV.keep)I=run}
 else if(Math.random()<OC_RV.start)I=l.filter(w=>Object.values(S.titles).some(t=>t.kind==='singles'&&t.holders[0]===w.id)||(w.mom||0)>=3).sort((a,b)=>b.pop-a.pop)[0];
 if(!I)return;const sl=slot(I);
 const t=S.titles[sl.d.title]||Object.values(S.titles).find(t=>t.kind==='singles'&&t.holders.length===1&&t.holders[0]===I.id&&S.week-t.last>=3);
 const h=ocHope(I,'ai',card.filter(x=>x!==sl));sl.d={type:'open',sides:[[I.id],['']],winner:0,fin:'clean',stip:sl.d.stip||'std',title:t?t.id:'',open:{for:I.id,hope:h?h.id:null}}}
/* a free agent who impressed on the rival's show: it can sign them at the same discount, that night, if it can afford them */
function ocRivalSign(W,I,riv,good,notes){if(!good)return notes.push(`👋 ${W.name} heads back to free agency.`);const c=Math.max(5,Math.round(signCost(W,'ai')*OC_OFFER)),belt=!!W.ocKeep;
 const fits=ownList('ai').length<30&&(belt?S.money.ai>=c:S.money.ai>=c*1.5+econCap()&&payroll('ai')+mkt(W,'ai')<=(typeof bgCap==='function'?bgCap('ai'):weekEst('ai'))*aiq('ai').fa);
 delete W.ocKeep;if(!fits)return notes.push(`👋 ${W.name} made an impression, then headed back to free agency.`);
 S.money.ai-=c;W.sal=mkt(W,'ai');W.own='ai';W.con=RI(20,40);W.mor=85;W.fee=0;if(S.fa)delete S.fa[W.id];if(I)bumpHeat(I.id,W.id,riv,notes,'answering the open challenge');
 const n=`✍️ ${S.rival} signed ${W.name} after the open challenge.`;news(n);notes.push(n)}
