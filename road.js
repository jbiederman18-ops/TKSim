/* Tony Khan Simulator — the Road to the PPV (v1089): the tab that shows what you're building toward.
   Four views share the tab: The card (this file, tab 'road'), Arcs ('arcs', arcs.js), Feuds ('feuds', the feud board from
   index.html) and Titles ('titles'). Each keeps its own value of `tab`, so go('arcs') and go('titles') work from anywhere;
   roadOn(tab) says whether the Road button is lit.
   The card is a planning tool and nothing more (the user's call): penciling a match gives no hype, fans or stars and
   dropping one costs nothing. Stops booked from here are ordinary segments, worth what they'd be worth booked on Book.
     • S.rdp         — the matches you've penciled in: [{a, b, w}], w the PPV's week counted like AW(). Each GM's own (PRIV)
     • roadCard()    — the PPV's matches: signed, promised and owed ones first, then your pencils
     • roadNext(r)   — the next stop for one of them tonight: null when there's nothing to book
     • roadOwed()    — everything you owe: matches, title shots, office promises, contract clauses, briefcases
   Loaded after cards.js, desk.js and phone.js. */
'use strict';
(function(){
const VIEWS=[['road','The card'],['arcs','Arcs'],['feuds','Feuds'],['titles','Titles']];
window.roadOn=t=>VIEWS.some(v=>v[0]===t);
const W=id=>S.w[id];const mineW=id=>{const w=W(id);return !!(w&&w.own==='p'&&!w.retd)};
const busy=()=>{try{return !!(mpLockedQuiet()||ON()&&S.online&&S.online.booked&&S.online.booked.p||typeof LIVE!=='undefined'&&LIVE)}catch(e){return false}};
const HOT=()=>FEUD_PAY,WARM=()=>FEUD_BREW;
const ln=id=>esc(lastOf(W(id).name));
const wks=n=>n<=0?'Tonight':n===1?'Next week':`In ${n} weeks`;

/* ---------- the pencils ---------- */
function pencils(){const P=nextPPV();if(!P)return [];const at=AW()+P.in;return (Array.isArray(S.rdp)?S.rdp:[]).filter(x=>x&&x.w===at&&mineW(x.a)&&mineW(x.b))}
function roadSpots(P){return (P.w===RR_WEEK?CARD_RR:P.w===MITB_WEEK?CARD_MITB:CARD_PPV).filter(k=>k==='match').length}
/* matches the calendar puts on that card by itself */
function roadSet(P){const out=[];try{spKeysFor(P.w).forEach(k=>out.push([SPK[k].i,SPK[k].n]))}catch(e){}
 try{Object.keys(TOURS).forEach(k=>{const D=TOURS[k];if(D.final===P.w&&(tourFirst(D)>=S.week||tourState('p',k)))out.push([D.i,`${D.n} final`])})}catch(e){}return out}

/* ---------- the card ---------- */
function roadCard(){const p=nextPPV();if(!p)return null;const P={n:p.n,in:p.in,w:S.week+p.in};const rows=[],seen=new Set();
 const add=r=>{const k=key(r.a,r.b);if(seen.has(k)||!mineW(r.a)||!mineW(r.b))return;seen.add(k);r.h=heatOf(r.a,r.b);r.inj=[r.a,r.b].filter(id=>W(id).inj>0);r.on=onCard(r.a,r.b);
  r.st=r.set?(r.h>=HOT()?4:3):r.h>=WARM()?2:1;rows.push(r)};
 (S.promises||[]).filter(x=>x.week===P.w).forEach(x=>add({a:x.a,b:x.b,set:1,t:x.title||'',tag:x.kind==='shot'?'Owed':x.kind==='contract'?'Signed':'Promised',why:x.why||''}));
 try{tpList().filter(e=>e.week===P.w&&e.champ&&e.champ.length===1&&!e.B).forEach(e=>add({a:e.a,b:e.champ[0].id,set:1,t:e.title,tag:'Owed',why:e.lab}))}catch(e){console.warn('road',e)}
 pencils().forEach(x=>add({a:x.a,b:x.b,pen:1}));
 return {P,rows,set:roadSet(P),spots:roadSpots(P)}}
const LV=['','Idea','Heating up','Official','Ready'];
/* the arc two wrestlers share, if they're in one */
function arcFor(a,b){try{return (S.arcs||[]).find(x=>!x.done&&[x.a,x.b,x.c].includes(a)&&[x.a,x.b,x.c].includes(b))||null}catch(e){return null}}

/* ---------- booking a stop ---------- */
const open_=k=>S.card&&S.card.p?S.card.p.map((sl,i)=>sl&&sl.k===k&&!sl.d?i:-1).filter(i=>i>=0):[];
const micFirst=(a,b)=>W(a).mic>=W(b).mic?[a,b]:[b,a];
const free=id=>{const w=W(id);return w&&!w.inj&&!w.away&&!w.susp&&!fullIn('p').has(id)};
const talked=id=>S.card.p.some(sl=>sl&&sl.k==='promo'&&sl.d&&(sl.d.a===id||sl.d.b===id));
/* a tag match that keeps the two apart until the night: each with their best fresh partner, a teammate first */
function tagFor(a,b){const used=usedIn('p');if([a,b].some(id=>!free(id)||used.has(id)))return null;const promised=new Set((S.promises||[]).flatMap(x=>[x.a,x.b]));
 const pick=(id,not)=>ownList('p').filter(w=>w.id!==a&&w.id!==b&&w.id!==not&&w.g===W(id).g&&!w.retd&&free(w.id)&&!used.has(w.id)&&sta(w)>=100-FAT_OK)
  .sort((x,y)=>(inTeam(id,y.id)-inTeam(id,x.id))||((y.al===W(id).al)-(x.al===W(id).al))||(promised.has(x.id)-promised.has(y.id))||y.pop-x.pop)[0];
 const p=pick(a),q=p&&pick(b,p.id);return p&&q?[[a,p.id],[b,q.id]]:null}
function oneOnOne(a,b){const m={type:'singles',stip:'std',sides:[[a],[b]],winner:0,title:''};return m}
/* every stop that would move this match along tonight, the suggested one first */
function stopsFor(r){const {a,b}=r,out=[];const ppv=curShow().ppv;if([a,b].some(id=>!free(id)&&W(id).inj))return out;
 const P=nextPPV();
 if(P&&P.in===0){const L=[a,b].every(free)&&![a,b].some(id=>usedIn('p').has(id));return L?[{k:'match',n:'The match',d:r.t&&S.titles[r.t]?`For the ${S.titles[r.t].n} title`:'One-on-one, as planned',seg:'match'}]:[]}
 const quiet=[a,b].some(id=>micRun(id)>=MIC_FREE),talk=talkRun(a,b)>=TALK_FREE,air=![a,b].some(talked);
 if(air){const at={k:'attack',n:PT.attack.n,d:'The most heat of any segment',seg:'promo'},ba={k:'battle',n:PT.battle.n,d:'Face to face on the mic: both of them count',seg:'promo'},co={k:'contract',n:PT.contract.n,d:`Makes the match official for ${P?P.n:'the PPV'}`,seg:'promo'};
  const sign=!r.set&&!ppv;let l;
  if(sign&&(r.h>=WARM()||P&&P.in===1))l=[co,at,ba];else if(r.h<WARM()||talk||quiet)l=[at,ba];else l=[ba,at];
  if(sign&&!l.includes(co))l.push(co);out.push(...l)}
 const tg=tagFor(a,b);if(tg)out.push({k:'tag',n:'Tag match',d:`With ${lastOf(W(tg[0][1]).name)} and ${lastOf(W(tg[1][1]).name)}: saves the one-on-one`,seg:'match',sides:tg});
 return out}
function roadNext(r){if(S.phase!=='season'||r.on||busy())return null;const ar=arcFor(r.a,r.b);
 if(ar&&arcPlan(ar)&&!arcOnCard(ar)&&!r.inj.length){const g=(arcGoalRows().rows||[]).find(x=>x.on===`arcOpen('${ar.a}')`);if(g&&g.btn)return {arc:ar.a,n:g.sub,seg:'arc'}}
 const l=stopsFor(r);return l.find(x=>open_(x.seg).length)||null}
/* puts one stop on tonight's card in an open segment; never touches a booked one */
function put(r,s,i){if(s.arc)return !!(window.arcBookQuiet&&window.arcBookQuiet(s.arc));const o=open_(s.seg);if(!o.length)return false;if(i==null||!o.includes(i))i=s.k==='match'?o[o.length-1]:o[0];const c=S.card.p;
 if(s.seg==='promo'){let [x,y]=micFirst(r.a,r.b);if(s.k==='attack'&&W(x).al!==W(y).al&&W(x).al==='f')[x,y]=[y,x];c[i].d={type:s.k,a:x,b:y}}
 else if(s.k==='tag'){const m={type:'tag',stip:'std',sides:s.sides.map(x=>x.slice()),winner:0,title:''};c[i].d=m}
 else{const m=oneOnOne(r.a,r.b);let et=[];try{et=eligibleTitles(m).filter(t=>S.titles[t].kind==='singles'&&S.titles[t].holders.length)}catch(e){}m.title=r.t&&et.includes(r.t)?r.t:et[0]||'';c[i].d=m}
 return true}
const segName=i=>`Segment ${i+1}`;
const showN=()=>{const sh=curShow();return sh.ppv?sh.name:sh.mine};

let RS=null;/* the open sheet: {a, b, k, i} */
const rowOf=(a,b)=>{const c=roadCard();return c&&c.rows.find(r=>key(r.a,r.b)===key(a,b))};
window.roadStop=function(a,b,k,i){if(mpLocked()||busy())return;const r=rowOf(a,b);if(!r)return closeModal();const l=stopsFor(r);
 if(!l.length)return toast(`${lastOf(W(a).name)} and ${lastOf(W(b).name)} can't do more tonight.`);
 const first=l.find(x=>open_(x.seg).length)||l[0];const s=l.find(x=>x.k===k)||first;const o=open_(s.seg);if(i==null||!o.includes(i))i=s.k==='match'?o[o.length-1]:o[0];RS={a,b,k:s.k,i};const P=nextPPV();
 openModal(`<div class="h mhd mt">Book a stop</div><div class="rdsh"><div class="rdpr">${pic(a,62)}${pic(b,62)}</div><div><div class="rdnm">${ln(a)} vs ${ln(b)}</div><div class="muted">${P.in?`For ${esc(P.n)} · ${P.in} show${P.in>1?'s':''} to go`:`Tonight at ${esc(P.n)}`}</div></div></div>
 ${l.map(x=>{const n=open_(x.seg).length;return `<button class="choice rdo${x.k===s.k?' on':''}" aria-pressed="${x.k===s.k}" ${n?'':'disabled'} onclick="roadStop('${a}','${b}','${x.k}')"><span><b>${esc(x.n)}</b><small class="muted">${n?esc(x.d):`Every ${x.seg} segment is booked`}</small></span>${x===first&&n?'<i>Suggested</i>':''}</button>`}).join('')}
 ${o.length?`<div class="rdin"><span class="muted">Goes in</span><div class="chips">${o.map(j=>`<button class="chip ${j===i?'on':''}" onclick="roadStop('${a}','${b}','${s.k}',${j})">${segName(j)}</button>`).join('')}</div></div><button class="btn mt" onclick="roadPut()">Put it on ${esc(showN())}</button>`:`<button class="btn mt" onclick="closeModal();go('book')">Go to the card</button>`}<button class="btn sec mt" onclick="closeModal()">Not now</button>`,1)};
window.roadPut=function(){if(!RS||mpLocked()||busy())return;const r=rowOf(RS.a,RS.b);const s=r&&stopsFor(r).find(x=>x.k===RS.k);const i=RS.i;closeModal();if(!r||!s||!put(r,s,i))return toast('That segment is taken. Pick another.');RS=null;save();render();toast(`${s.n}: on tonight's card in ${segName(i).toLowerCase()}.`)};
/* every match's next stop, then every arc's, into whatever is still open */
function rest(){const c=roadCard();const out=[];if(!c)return out;c.rows.forEach(r=>{const n=roadNext(r);if(n)out.push({r,n})});
 try{(arcGoalRows().rows||[]).forEach(g=>{const m=/^arcOpen\('(.+)'\)$/.exec(g.on||'');if(g.btn&&m&&!out.some(x=>x.n.arc===m[1]))out.push({n:{arc:m[1]}})})}catch(e){}return out}
window.roadRest=function(){if(mpLocked()||busy())return;let n=0,left=0;
 rest().forEach(x=>{let s=x.n;if(!s.arc){const r=rowOf(x.r.a,x.r.b);s=r&&roadNext(r)}if(s&&put(x.r,s))n++;else left++});
 save();render();toast(n?`Booked ${n} stop${n>1?'s':''}.${left?` ${left} didn't fit: no open segment left for ${left>1?'them':'it'}.`:''}`:'No open segment fits what\'s left.')};

/* ---------- penciling ---------- */
function room(c){return c.spots-c.set.length-c.rows.length}
window.roadPencil=function(a,b){if(mpLocked()||busy())return;const c=roadCard();if(!c)return;if(a===b||!mineW(a)||!mineW(b))return;if(rowOf(a,b))return toast('That match is already on the road.');
 if(room(c)<=0)return toast(`${c.P.n} is full. Drop a match first.`);
 S.rdp=pencils().concat([{a,b,w:AW()+c.P.in}]);save();render();toast(`Penciled in for ${c.P.n}.`)};
window.roadDrop=function(a,b){if(mpLocked()||busy())return;S.rdp=pencils().filter(x=>key(x.a,x.b)!==key(a,b));save();render()};
window.roadPick=function(){if(mpLocked()||busy())return;const c=roadCard();if(!c)return;const back=()=>closeModal();
 const pool=no=>()=>ownList('p').filter(w=>!w.retd&&w.id!==no&&(!no||w.g===W(no).g||oneDiv()));
 openPicker({title:`Pencil in for ${c.P.n}`,sort:'fit',pool:pool(),back,onPick:a=>openPicker({title:`Against ${W(a).name}`,sort:'fit',pool:pool(a),feud:w=>{const h=heatOf(a,w.id);return h>=1?{h}:null},back:()=>roadPick(),onPick:b=>{closeModal();roadPencil(a,b)}})})};
/* who else could go on: #1 contenders, hot feuds, champions with no challenger */
function ideas(c){const out=[],taken=new Set(c.rows.flatMap(r=>[r.a,r.b]));const add=(a,b,t)=>{if(out.length>=3||!mineW(a)||!mineW(b)||a===b||taken.has(a)||taken.has(b)||W(a).inj>c.P.in||W(b).inj>c.P.in)return;taken.add(a);taken.add(b);out.push({a,b,t})};
 try{tpList().filter(e=>e.in==null&&e.champ&&e.champ.length===1&&!e.B).forEach(e=>add(e.a,e.champ[0].id,`${lastOf(e.w.name)} is owed a ${e.t.n} title shot`))}catch(e){}
 feudList('p').filter(f=>f.h>=WARM()).forEach(f=>add(f.a.id,f.b.id,isStale(f.a.id,f.b.id)?'Their feud has gone stale: end it here':f.h>=HOT()?'Hot enough to settle on a PPV':heatName(f.h)));
 Object.values(S.titles).filter(t=>t.kind==='singles'&&t.holders.length===1&&mineW(t.holders[0])).forEach(t=>{const h=W(t.holders[0]);const f=ownList('p').filter(w=>w.id!==h.id&&w.g===h.g&&!w.retd&&!taken.has(w.id)&&w.inj<=c.P.in).sort((x,y)=>heatOf(h.id,y.id)-heatOf(h.id,x.id)||(y.al!==h.al)-(x.al!==h.al)||y.pop-x.pop)[0];if(f)add(h.id,f.id,`A ${t.n} title defense`)});
 return out}

/* ---------- everything you owe ---------- */
/* left: weeks until it's due (null: no date). bad: tonight is the last chance and it isn't booked */
function roadOwed(){if(!S||S.phase!=='season')return [];const out=[];let A={};try{attnItems().forEach(x=>{A[x.id]=x})}catch(e){console.warn('road owed',e)}
 const act=x=>x&&x.a?x.a:null,okd=x=>!!(x&&x.s&&x.s[0]==='ok');
 const dt=wk=>PPVS[wk]?`${PPVS[wk]} · ${wks(wk-S.week)}`:wks(wk-S.week);
 (S.promises||[]).filter(x=>x.week>=S.week&&W(x.a)&&W(x.b)&&mineW(x.a)).forEach(x=>{const t=x.title&&S.titles[x.title],q=A['pr'+key(x.a,x.b)];
  out.push({i:t?'🏹':x.kind==='contract'?'📜':'🎯',ids:t?[x.a]:[x.a,x.b],what:t?`${t.n} title shot`:'One-on-one',why:x.why||(x.kind==='contract'?'Signed':x.kind==='shot'?'Earned':'Promised'),left:x.week-S.week,when:dt(x.week),ok:okd(q),bad:!!(q&&q.s[0]==='b'),a:act(q)})});
 (S.trials||[]).forEach(t=>{const P=typeof PITCHES!=='undefined'&&PITCHES[t.k];if(!P||!mineW(t.a)||t.b&&!W(t.b))return;const q=A['trial'+t.a+t.k],left=t.end-AW();
  const count=t.goal==='rest'||t.goal==='avoid'?'':`${t.have||0} of ${t.need||1} done`;out.push({i:'🤝',ids:[t.a],what:String(t.txt||'').replace(/^./,c=>c.toUpperCase()),why:'Your word at the office door'+(count?' · '+count:''),left,when:left<=0?'Tonight':left===1?'By next week':`${left} weeks left`,ok:okd(q),bad:!!(q&&q.s[0]==='b'&&left<=0),a:act(q)})});
 try{dealOwed().forEach(({w,k})=>{const d=w.deal,q=A['deal'+k+w.id];const p=nextPPV();
  if(k==='shot'&&(S.promises||[]).some(x=>x.kind==='shot'&&x.a===w.id&&x.week>=S.week))return;
  const left=k==='me'?d.me.by-AW():k==='shot'?d.shot.by-AW():p?p.in:0;
  out.push({i:k==='me'?'⭐':k==='shot'?'🏆':'📺',ids:[w.id],what:k==='me'?`${d.me.need-d.me.got} more main event${d.me.need-d.me.got>1?'s':''}`:k==='shot'?'A title match':'A spot on every PPV this year',why:'In their contract',left,when:k==='ppv'&&p?`${p.n} · ${wks(p.in)}`:left<=0?'Tonight':`By ${PPVS[S.week+left]||'week '+(S.week+left)}`,ok:okd(q),bad:!!(q&&q.s[0]==='b'),a:act(q)})})}catch(e){console.warn('road deals',e)}
 Object.entries(S.ctd||{}).forEach(([tid,c])=>{const t=S.titles[tid];if(!t||!mineW(c.a)||(S.promises||[]).some(x=>x.a===c.a&&x.title===tid))return;const h=t.holders[0];
  out.push({i:'☝️',ids:[c.a].concat(c.b&&mineW(c.b)?[c.b]:[]),what:`${t.n} title shot`,why:'#1 contender',left:null,when:'No date yet',pen:!c.b&&h&&mineW(h)&&t.holders.length===1?[c.a,h]:null})});
 try{tpCases().forEach(w=>{const left=SEASON-(AW()-S.mitb[w.id].aw);out.push({i:'💼',ids:[w.id],what:'Money in the Bank briefcase',why:'Can cash in on any world champion of yours',left,when:left<=1?'Last chance':`${left} weeks to cash in`})})}catch(e){}
 return out.sort((x,y)=>(x.left==null)-(y.left==null)||x.left-y.left)}
window.roadOwed=roadOwed;window.roadCard=roadCard;window.roadNext=roadNext;
function owedRow(x){const lk=busy();return `<div class="rdow${x.bad?' bad':''}"><span class="rdf">${x.ids.map(id=>`<span onclick="showW('${id}')">${face(W(id))}</span>`).join('')}</span><div class="rdt"><b>${x.i} ${x.ids.map(ln).join(x.what==='One-on-one'?' vs ':' &amp; ')}</b><span>${esc(x.what)}</span><small class="muted">${esc(x.why)}</small></div>
 <div class="rdw"><b class="${x.bad?'bad':x.ok?'good':''}">${x.ok?'✓ On tonight':esc(x.when)}</b>${!lk&&!x.ok&&x.a?`<button class="mini" onclick="${x.a[1]}">${esc(x.a[0])}</button>`:!lk&&x.pen&&!rowOf(...x.pen)?`<button class="mini" onclick="roadPencil('${x.pen[0]}','${x.pen[1]}')">Pencil in</button>`:''}</div></div>`}

/* ---------- drawing ---------- */
const pic=(id,w)=>typeof tcCard==='function'?tcCard(W(id),{noWear:true}).replace('<div class="',`<div style="--w:${w}px" onclick="showW('${id}')" class="`):face(W(id));
function bar(){let n={};try{n.arcs=(S.arcs||[]).filter(a=>!a.done).length;n.feuds=feudList('p').filter(f=>f.h>=8).length}catch(e){}
 return `<div class="rdseg" role="group" aria-label="Road views">${VIEWS.map(([k,t])=>`<button class="${tab===k?'on':''}${k==='arcs'&&typeof aceWait==='function'&&aceWait()?' acegl':''}" aria-pressed="${tab===k}" onclick="go('${k}')">${t}${n[k]?` <b>${n[k]}</b>`:''}</button>`).join('')}</div>`}
function whyTxt(r){const l=[];const t=r.t&&S.titles[r.t]||Object.values(S.titles).find(t=>t.kind==='singles'&&t.holders.length===1&&(t.holders[0]===r.a||t.holders[0]===r.b));if(t)l.push(`${esc(t.n)} title`);
 if(r.why)l.push(esc(r.why));const ar=arcFor(r.a,r.b);if(ar)l.push(`${ln(ar.a)}'s arc`);l.push(r.h>=1?esc(heatName(r.h)):'No feud yet');return l.slice(0,3).join('<br>')}
function rowHtml(r){const n=roadNext(r),lk=busy(),P=nextPPV();
 let foot;if(r.on)foot=`<div><small class="muted">${P.in?'Tonight\'s stop':'Tonight'}</small><b>Booked</b></div><span class="good rdok">✓ On tonight</span>`;
 else if(r.inj.length)foot=`<div><small class="muted">On hold</small><b>${r.inj.map(ln).join(' and ')} ${r.inj.length>1?'are':'is'} hurt</b></div>`;
 else if(n)foot=`<div><small class="muted">Next stop</small><b>${esc(n.n)}</b></div><button class="mini rdb" onclick="${n.arc?`arcBook('${n.arc}')`:`roadStop('${r.a}','${r.b}')`}">Book it</button>`;
 else foot=`<div><small class="muted">Next stop</small><b>${lk?'Your card is locked in':'No open segment for them tonight'}</b></div>`;
 return `<div class="card rdm"><div class="rdtop"><div class="rdpr">${pic(r.a,80)}${pic(r.b,80)}</div><div class="rdtx">${r.tag?`<span class="tg rdtag">${r.tag}</span>`:!lk?`<button class="rdx" aria-label="Drop ${ln(r.a)} vs ${ln(r.b)}" onclick="roadDrop('${r.a}','${r.b}')">✕</button>`:''}<div class="rdnm">${ln(r.a)} vs ${ln(r.b)}</div><div class="muted rdwh">${whyTxt(r)}</div><div class="rdst" role="img" aria-label="Build: ${LV[r.st]}">${[1,2,3,4].map(i=>`<i class="${i<=r.st?'f':''}"></i>`).join('')}</div><div class="rdlv">${LV[r.st]}</div></div></div><div class="rdft">${foot}</div></div>`}
window.roadView=function(){const c=S.phase==='season'?roadCard():null;if(!c)return bar()+`<div class="card"><div class="muted">The road to the next PPV starts with the new season.</div></div>`;
 const {P,rows,set}=c,v=typeof hypeOf==='function'?hypeOf('p'):0,lk=busy(),left=lk?[]:rest(),on=rows.filter(r=>r.on).length,rm=room(c),id=lk||rm<=0?[]:ideas(c);
 const ow=roadOwed(),near=ow.filter(x=>x.left!=null&&x.left<=P.in),far=ow.filter(x=>!(x.left!=null&&x.left<=P.in));
 const nOpen=open_('match').length+open_('promo').length;
 return bar()+`<div class="card rdhd"><div class="row sb"><span class="rdk">${P.in?'Road to':'Tonight'}</span><span class="rdk rdgo">${P.in?`${P.in} show${P.in>1?'s':''} to go`:'Show night'}</span></div><div class="rdbig">${esc(P.n)}</div><div class="rdbar" role="img" aria-label="PPV hype ${v} of 100"><i style="width:${v}%"></i></div><div class="row sb muted"><span>Hype ${v}</span><span>${Math.round(45+v*.55)}% sold</span></div></div>
 ${left.length||on?`<div class="card rdall"><div><b>${left.length?`${left.length} stop${left.length>1?'s':''} to book tonight`:'Tonight\'s stops are booked ✓'}</b><small class="muted">${nOpen?`${nOpen} open segment${nOpen>1?'s':''} left`:'Your card is full'}</small></div>${left.length>1&&nOpen?`<button class="mini rdb" onclick="roadRest()">Book them all</button>`:''}</div>`:''}
 <div class="rdgrid">${set.map(x=>`<div class="card rdset"><b>${x[0]} ${esc(x[1])}</b><small class="muted">Already on this card</small></div>`).join('')}${rows.map(rowHtml).join('')}</div>
 ${rm>0&&!lk?`<button class="rdop" onclick="roadPick()">+ Pencil in a match · ${rm} open spot${rm>1?'s':''}</button>`:''}
 ${id.length?`<div class="card rdid"><div class="h small">Could fill a spot</div>${id.map(x=>`<div class="rdow"><div class="rdpr">${pic(x.a,54)}${pic(x.b,54)}</div><div class="rdt"><b>${ln(x.a)} vs ${ln(x.b)}</b><small class="muted">${esc(x.t)}</small></div><button class="mini" onclick="roadPencil('${x.a}','${x.b}')">Pencil in</button></div>`).join('')}</div>`:''}
 <div class="card rdowe"><div class="h small">You owe</div>${near.map(owedRow).join('')||'<div class="muted">Nothing due by this PPV.</div>'}${far.length?`<div class="rdfar">Further down the road</div>${far.map(owedRow).join('')}`:''}</div>`};
/* Feuds: the feud board from Book, always open here */
window.feudsView=function(){return bar()+pageHead('Storylines','Feuds','')+(S.phase==='season'?feudBoard(true):'<div class="card"><div class="muted">Feuds pick up again with the new season.</div></div>')};
['arcsView','titlesView'].forEach(f=>hookStep(f,'the Road bar',{after(c,r){return bar()+r}}));
/* the Road button: while the Ace's special arc waits, it opens Arcs */
hookStep('go','road.js',{around(prev,t,...a){return prev.call(this,t==='road'&&S&&typeof aceWait==='function'&&aceWait()?'arcs':t,...a)}});
/* how many promises run out tonight, on the tab */
function badge(){const b=document.querySelector(`nav.tabs button[onclick="go('road')"]`);if(!b)return;let n=0;try{if(S.phase==='season'&&!busy())n=roadOwed().filter(x=>x.bad).length}catch(e){}
 let i=b.querySelector('.rdn');if(!n){if(i)i.remove();return}if(!i){i=document.createElement('i');i.className='rdn';b.appendChild(i)}if(i.textContent!==String(n)){i.textContent=n;i.setAttribute('aria-label',n+' due tonight')}}
hookStep('render','road.js: due tonight',{after(){try{badge()}catch(e){console.warn('road',e)}}});

const st=document.createElement('style');st.textContent=`
.rdseg{display:flex;border:1px solid var(--gold3);margin:0 0 12px}.rdseg button{flex:1;background:none;border:0;padding:13px 2px;font:800 italic 15px/1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--mut);cursor:pointer;white-space:nowrap}
.rdseg button b{font-weight:800;opacity:.75}.rdseg button.on{background:var(--gold);color:var(--ink)}.rdseg button.acegl:not(.on){color:var(--gold2);box-shadow:inset 0 0 0 2px var(--gold)}
.rdk{font:800 italic 14px/1.1 'BC','Barlow Condensed',sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--gold)}.rdk.rdgo{color:var(--text)}
.rdbig{font:900 italic 50px/.95 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;margin:7px 0 12px;overflow-wrap:anywhere}.rdbar{height:8px;background:var(--s3);margin:0 0 8px}.rdbar i{display:block;height:100%;background:var(--gold)}
.card.rdall{display:flex;align-items:center;justify-content:space-between;gap:12px}.rdall b,.rdall small{display:block}
.card.rdm{padding:0}.rdtop{display:flex;gap:12px;align-items:center;padding:14px}.rdpr{display:flex;gap:6px;flex:none;align-items:flex-start}.rdtx{flex:1;min-width:0;position:relative}
.rdnm{font:800 italic 19px/1.05 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;margin-bottom:4px;overflow-wrap:anywhere}.rdwh{font-size:13.5px;line-height:1.35}.rdx+.rdnm{padding-right:30px}
.rdtag{display:inline-block;margin:0 0 6px;color:var(--gold2)}.rdx{position:absolute;top:-12px;right:-12px;width:44px;height:44px;background:none;border:0;color:var(--mut);font-size:15px;cursor:pointer}
.rdst{display:flex;gap:3px;margin:9px 0 5px}.rdst i{flex:1;height:6px;background:var(--s3)}.rdst i.f{background:var(--gold)}.rdlv{font:700 13px/1 'BC','Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--gold2)}
.rdft{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px;background:var(--s2);border-top:1px solid var(--line)}.rdft small,.rdft b{display:block}.rdft>div{min-width:0}.rdok{flex:none;font:800 italic 15px/1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase}
html.lk-hy .mini.rdb{flex:none;background:var(--gold);color:var(--ink);padding:12px 14px;font-size:15px}
.t-feuds .fbd>summary{pointer-events:none}.t-feuds .fbd>summary .chev,.t-feuds .fbd>summary:after{display:none!important}.card.rdset b,.card.rdset small{display:block}.rdop{display:block;width:100%;background:none;border:1.5px dashed #55555e;color:var(--mut);padding:17px 8px;margin:0 0 12px;font:800 italic 16px/1.1 'BC','Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.05em;cursor:pointer}
.rdow{display:flex;align-items:center;gap:10px;padding:11px 0;border-top:1px solid var(--line)}.rdow.bad{box-shadow:inset 3px 0 0 var(--bad);padding-left:10px}.rdt{flex:1;min-width:0}.rdt b,.rdt span,.rdt small{display:block}.rdf{display:flex;flex:none;cursor:pointer}.rdw{flex:none;max-width:42%;text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:6px;font-size:13px}.rdow .mini{flex:none}
.rdfar{margin-top:14px;padding-bottom:8px;font:800 italic 14px/1 'BC','Barlow Condensed',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
.rdsh{display:flex;gap:12px;align-items:center;margin:10px 0 14px}.rdsh .rdnm{font-size:23px}
.choice.rdo{display:flex;justify-content:space-between;align-items:center;gap:10px}.choice.rdo b,.choice.rdo small{display:block}.choice.rdo.on{border-color:var(--gold);box-shadow:inset 4px 0 0 var(--gold)}.choice.rdo:disabled{opacity:.5}.choice.rdo i{flex:none;font:700 13px/1 'BC','Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--gold2)}
.rdin{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px}.rdin .chips{margin:0}
nav.tabs .rdn{position:absolute;top:2px;left:calc(50% + 8px);min-width:17px;height:17px;padding:0 4px;background:var(--red);color:#fff;font:800 12px/17px 'BC','Barlow Condensed',sans-serif;text-align:center;z-index:3}
@media(max-width:359px){.rdtop{flex-direction:column;align-items:stretch}}
@media(min-width:1100px){.rdgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 14px;align-items:start}body:not(.tv) nav.tabs .rdn{left:auto;right:2px;top:8px}}
`;document.head.appendChild(st);
})();
