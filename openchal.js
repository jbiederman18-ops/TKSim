/* Tony Khan Simulator — Open Challenges (v104).
   Book one wrestler and throw the door open. Whoever answers is drawn from your roster and the free agents, matched
   to the challenger's standing: a top star draws a top star, a midcarder draws a midcarder. The crowd builds up a
   favourite in their heads beforehand — get that answer (or someone bigger) and the place erupts; get somebody they
   didn't want and you can hear the air leave the building. Nobody knows who it is until
   that match comes up in the reveal, and nobody scripts the finish: they fight it out. A free agent who answers and impresses can be signed afterwards at a discount, for one week only.
   Loaded before the main script; everything here only runs once a game is going. */
'use strict';
const OC_OFFER=.6; /* a free agent who impressed signs for 60% of the usual cost */
function ocLvl(w){return w.pop*.55+w.ring*.45}
function ocPending(m){return !!(m&&m.type==='open'&&!(m.open&&m.open.who))}
function ocIssuer(m){const id=m&&m.sides&&m.sides[0]&&m.sides[0][0];return id?S.w[id]:null}
/* everyone who could plausibly answer: your roster (not elsewhere on the card) and unsigned free agents, same division */
function ocPool(I,brand,card){const used=new Set();(card||S.card[brand]||[]).forEach(sl=>{if(!sl||!sl.d)return;if(sl.k==='match'&&sl.d.sides)sl.d.sides.flat().forEach(x=>x&&used.add(x));if(sl.k==='promo'){used.add(sl.d.a);if(sl.d.b)used.add(sl.d.b)}});
 return Object.values(S.w).filter(w=>w!==I&&!w.inj&&w.g===I.g&&!w.cw&&(w.own===brand?!used.has(w.id)&&!inTeam(w.id,I.id):!w.own))}
/* who the crowd is hoping for: the biggest name who could realistically show up */
function ocHope(I,brand,card){const L=ocLvl(I);const pool=ocPool(I,brand,card);let l=pool.filter(w=>ocLvl(w)>=L-2&&ocLvl(w)<=L+12);if(!l.length)l=pool.filter(w=>ocLvl(w)>=L-15&&ocLvl(w)<=L+15);l.sort((a,b)=>b.pop-a.pop);return l[0]||null}
const OC_HOPE=.25; /* chance the crowd gets exactly who they wanted */
function ocDraw(I,brand,hopeId){const L=ocLvl(I);const pool=ocPool(I,brand);if(!pool.length)return null;const h=hopeId&&pool.find(w=>w.id===hopeId);
 if(h&&Math.random()<OC_HOPE)return h;const rest=pool.filter(w=>w!==h);if(!rest.length)return h||null;
 return wpick(rest,w=>{const d=ocLvl(w)-L;return Math.exp(-(d/7)*(d/7))*(d>12?.3:1)+.0001})}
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
 const v=ocVerdict(I,W,hope);m.open.v=v.k;m.open.fans=v.fans;
 m.winner=ocContest(m);/* nobody scripts the finish, and the crowd can tell: +¼★ */const ev=evNew(m),st=v.st+.25;ev.stars+=st;
 ev.notes.push('🎤 '+evLine(`${m.open.fa?'Free agent ':''}${W.name} answered the challenge${m.winner?' and won':''}`,st,v.fans?`${v.fans>0?'+':'−'}${(Math.abs(v.fans)/1000)}K fans`:'',v.t));return true}
function ocContest(m){const I=S.w[m.sides[0][0]],W=S.w[m.sides[1][0]];const sc=(w,b)=>ocLvl(w)+(w.mom||0)*2+R(0,22)+b;return sc(W,0)>sc(I,3)?1:0}
/* after the match airs: a free agent who impressed can be signed at a discount for a week */
function ocAfter(b,m,res,notes){if(!m.open||!m.open.who)return;const W=S.w[m.open.who];if(!W)return;
 if(m.open.fans)S.fans[b]=Math.max(50000,(S.fans[b]||0)+m.open.fans);
 if(!m.open.fa||W.own)return;const won=m.sides[m.winner]&&m.sides[m.winner].includes(W.id);
 if(m.title&&won&&S.titles[m.title]&&S.titles[m.title].holders.includes(W.id))W.ocKeep=AW();
 if(res.stars>=3+MB_SHIFT||won){S.ocOffer={id:W.id,cost:Math.max(5,Math.round(signCost(W)*OC_OFFER)),w:AW()};
  notes.push(`📝 ${W.name} made an impression. The locker room wants them to stay — you can sign them at a discount (${money(S.ocOffer.cost)}) this week.${W.ocKeep?' They\'re holding your title, so sign them or it will be vacated.':''}`)}
 else notes.push(`👋 ${W.name} heads back to free agency.`)}
function ocOfferLive(){const o=S.ocOffer;if(!o||!S.w[o.id]||S.w[o.id].own||AW()>o.w+1){if(o)S.ocOffer=null;return null}return o}
function ocSign(){if(typeof mpLocked==='function'&&mpLocked())return;const o=ocOfferLive();if(!o)return closeModal();const w=S.w[o.id];
 if(ownList('p').length>=30)return toast('Your roster is full (30).');if(S.money.p<o.cost)return toast('Not enough money.');
 S.money.p-=o.cost;w.sal=mkt(w);w.own='p';w.con=conTerm(w,'p',0);w.mor=85;w.fee=0;delete w.ocKeep;if(S.fa)delete S.fa[w.id];S.ocOffer=null;
 news(`✍️ ${S.gm} signed ${w.name} after their open challenge.`);save();closeModal();render();toast(`${w.name} signed!`)}
function ocPass(){const o=S.ocOffer;if(o&&S.w[o.id]){const w=S.w[o.id];delete w.ocKeep}S.ocOffer=null;save();render();if(typeof openBrief==='function')openBrief()}
function ocBrief(){const o=ocOfferLive();if(!o)return [];const w=S.w[o.id];
 return [{i:'📝',t:'Open challenge contract offer',tag:'This week only',rows:[`<div class="brow"><div class="row sb"><span>${face(w)} <b>${esc(w.name)}</b> · POP ${Math.round(w.pop)}<br><span class="muted tiny">Usually ${money(signCost(w))} to sign — yours for ${money(o.cost)}${w.ocKeep?' · holding your title: sign or it\'s vacated':''}</span></span></div><div class="row" style="margin-top:6px"><button class="mini" onclick="ocSign()">Sign ${money(o.cost)}</button><button class="mini" onclick="ocPass()">Pass</button></div></div>`]}]}
