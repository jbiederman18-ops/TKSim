/* Used by tools/trait-chase.py (after tools/balance-sim.js): the player books one trait goal on purpose, with
   legal, affordable bookings only. Titles, arcs, tournaments, promises and special matches stay as they are. */
window.CH={done:[],act:[],q:[],why:{}};
hookStep('trVisit','chase',{around(){return null}});
hookStep('trStall','chase',{around(p,b){if(b!=='p')return p.call(this,b)}});
hookStep('trBookFor','chase',{around(p,b,...a){if(b!=='p')return p.call(this,b,...a);return a[0]}});
const chArc=id=>typeof arcIn==='function'&&arcIn(id);
function chFree(sl){const d=sl&&sl.d;return sl&&sl.k==='match'&&(!d||!d.sides||!(d.title||d.tour||d.arc||d.ri||isSp(d)||promiseOf(d)||d.stip==='bng'))}
function chRate(show){let s=0,n=0;const ms=S.card.p.filter(sl=>sl&&sl.k==='match'&&sl.d&&validMatch(sl.d));ms.forEach((sl,i)=>{try{const r=rateMatch(sl.d,{preview:true,ppv:!!show.ppv,main:i===ms.length-1});s+=(r.bd&&r.bd.det!=null&&!isSq(sl.d)?(r.bd.det-STAR_BASE)/STAR_PER:r.stars);n++}catch(e){}});return s}
function chTry(c,show,taken){const w=S.w[c.id],g=w.tg,t=g.t,ppv=!!show.ppv,card=S.card.p;
 const say=r=>{(CH.why[t]=CH.why[t]||{})[r]=(CH.why[t][r]||0)+1;return 0};
 if(w.inj)return say('hurt');
 const slots=card.map((sl,i)=>({sl,i})).filter(x=>x.sl.k==='match');const where=id=>card.findIndex(sl=>sl&&sl.k==='match'&&sl.d&&sl.d.sides&&sl.d.sides.flat().includes(id));
 /* Showstopper: a match they're already in can be moved to the end of the running order */
 if(t==='show'){const i=where(w.id),z=slots[slots.length-1].i;if(i>=0&&i!==z&&card[i].d.sides.length&&!taken.has('main')){const d=card[i].d;card[i].d=card[z].d;card[z].d=d;taken.add('main');d.sides.flat().forEach(y=>taken.add(y));return 1}}
 const at=where(w.id);const setM=at>=0&&!chFree(card[at])?card[at].d:null;
 if(setM&&setM.stip==='std'&&!isSp(setM)&&!setM.tour&&(['iron','dare','hilite'].includes(t)||TR_STIPD.includes(t)&&t!=='monster')){const ks=(t==='iron'?Object.keys(STIPS).filter(k=>STIPS[k].inj>=TR_ROUGH):t==='dare'?Object.keys(STIPS).filter(k=>STIPS[k].dare):trStips(t)).filter(k=>k!=='bng'&&!STIPS[k].fd&&stipOk(k,setM.type,ppv,setM)&&stipPrice(k,'p')<=S.money.p/6&&stipPrice(k,'p')<=bgLeft('p',card,{noProd:true})).sort((a,b)=>STIPS[a].f-STIPS[b].f);if(ks.length){setM.stip=ks[0];c.cash+=stipPrice(ks[0],'p');return 1}}
 if(at>=0&&!chFree(card[at])&&!['mouth','heatm'].includes(t)){return say(trTonight(w)?'done by a set match':'in a set match')}
 const same=o=>o&&o.own==='p'&&o.id!==w.id&&o.g===w.g&&!o.inj&&!o.retd;const freeO=o=>{const i=where(o.id);return !taken.has(o.id)&&(i<0||chFree(card[i])&&!card[i].d.sides.flat().some(x=>taken.has(x)))};
 const pool=ownList('p').filter(o=>same(o)&&freeO(o)&&o.fat<=FAT_RISK&&!chArc(o.id));
 /* a feud partner for the promo and heat goals: opposite alignment, close in popularity */
 const foe=()=>{const dir=o=>t==='story'&&S.fs&&S.fs[key(w.id,o.id)]&&S.fs[key(w.id,o.id)].dir;/* a blood feud has its own ending, which this test doesn't play */if(t==='story'&&(g.x||0)!==(c.x0||0)){c.x0=g.x||0;c.foe=null}let f=c.foe&&S.w[c.foe];if(f&&(!same(f)||dir(f)||t==='heatm'&&(g.seen||[]).includes(key(w.id,f.id))))f=null;if(!f){const used=(g.seen||[]);const l=ownList('p').filter(o=>same(o)&&!inTeam(o.id,w.id)&&!chArc(o.id)&&!used.includes(key(w.id,o.id))&&!dir(o)&&!CH.act.some(x=>x!==c&&x.id===o.id));f=l.sort((a,b)=>(heatOf(b.id,w.id)+(b.al!==w.al?15:0)-Math.abs(b.pop-w.pop)*.4)-(heatOf(a.id,w.id)+(a.al!==w.al?15:0)-Math.abs(a.pop-w.pop)*.4))[0];c.foe=f&&f.id}return f};
 const promo=(b)=>{let i=card.findIndex(sl=>sl.k==='promo'&&sl.d&&sl.d.a===w.id&&sl.d.b===(b?b.id:undefined));if(i>=0)return 1;i=card.findIndex(sl=>sl.k==='promo'&&sl.d&&(sl.d.a===w.id||sl.d.b===w.id));if(i<0)i=card.findIndex(sl=>sl.k==='promo'&&(!sl.d||!taken.has('P'+card.indexOf(sl))&&!chArc(sl.d.a)&&!sl.d.arc));if(i<0)return 0;card.forEach((sl,j)=>{if(sl.k==='promo'&&j!==i&&sl.d&&b&&(sl.d.a===b.id||sl.d.b===b.id))sl.d=null});taken.add('P'+i);card[i].d=b?{type:'battle',a:w.id,b:b.id}:{type:'vignette',a:w.id,b:''};plainPromo(card[i].d,'p');return 1};
 /* put a match on: in w's own slot if it has one, else the weakest free one; everyone in it leaves their other match, which is re-filled */
 const put=(d,main)=>{const ids=d.sides.flat();let i=main?slots[slots.length-1].i:at;if(main&&!chFree(card[i]))return 0;if(i<0){const l=slots.filter(x=>chFree(x.sl)&&!(x.sl.d&&x.sl.d.sides&&x.sl.d.sides.flat().some(y=>taken.has(y))));if(!l.length)return 0;l.sort((a,b)=>(a.i===slots[slots.length-1].i)-(b.i===slots[slots.length-1].i)||pw(a.sl.d)-pw(b.sl.d));i=l[0].i}
  if(card[i].d&&card[i].d.sides&&card[i].d.sides.flat().some(y=>taken.has(y)))return 0;const old=card[i].d&&card[i].d.sides?card[i].d.sides.flat():[];
  const hole=ids.map(where).filter(j=>j>=0&&j!==i);if(hole.some(j=>!chFree(card[j])))return 0;card[i].d=Object.assign({stip:'std',winner:0,title:''},d);ids.forEach(x=>taken.add(x));
  [...new Set(hole)].forEach(j=>{const m=card[j].d;m.sides=m.sides.map(s=>s.map(x=>{if(!ids.includes(x))return x;const r=old.concat(ownList('p').filter(o=>!o.inj&&o.fat<=FAT_OK).sort((a,b)=>b.pop-a.pop).map(o=>o.id)).find(y=>!ids.includes(y)&&where(y)<0&&S.w[y].g===S.w[x].g&&!S.w[y].inj);return r||x}));if(m.sides.flat().some(x=>ids.includes(x)))card[j].d=null});return 1};
 const pw=d=>d&&d.sides?d.sides.flat().reduce((a,id)=>a+S.w[id].pop,0)/d.sides.flat().length:0;
 const q=(o,x)=>{try{return rateMatch(Object.assign({type:'singles',stip:'std',sides:[[w.id],[o.id]],winner:0,title:''},x||{}),{preview:true,ppv,main:false}).bd.det-recentMeets(w.id,o.id).length*3}catch(e){return -99}};
 const best=(l,x)=>l.map(o=>[o,q(o,x)]).sort((a,b)=>b[1]-a[1]).map(z=>z[0]);
 const tired=w.fat>FAT_OK;
 const pay=k=>stipPrice(k,'p')<=S.money.p/6&&(typeof bgLeft!=='function'||stipPrice(k,'p')<=bgLeft('p',card,{noProd:true}));
 const stip=ks=>{let bestv=null;/* money goes to the goal first: other ordinary matches lose their stipulation */card.forEach(sl=>{if(sl.k==='match'&&chFree(sl)&&sl.d&&sl.d.sides&&!sl.d.sides.flat().some(y=>taken.has(y))&&!isSq(sl.d))sl.d.stip='std'});ks.filter(k=>k!=='bng'&&pay(k)).forEach(k=>{if(stipOk(k,'singles',ppv))best(pool,{stip:k}).slice(0,2).forEach(o=>{const v=q(o,{stip:k});if(!bestv||v>bestv.v)bestv={v,d:{type:'singles',stip:k,sides:[[w.id],[o.id]]}}});
   else if(stipOk(k,'tag',ppv)&&pool.length>=3){const l=best(pool);const d={type:'tag',stip:k,sides:[[w.id,l[0].id],[l[1].id,l[2].id]]};let v;try{v=rateMatch(Object.assign({winner:0,title:''},d),{preview:true,ppv}).bd.det}catch(e){return}if(!bestv||v>bestv.v)bestv={v,d}}});
  if(!bestv)return say('no stipulation open');CH.cash=(CH.cash||0);c.cash+=stipPrice(bestv.d.stip,'p');return put(bestv.d)?1:say('no slot')};
 if(t==='mouth'){const f=foe();return (promo(f)?1:0)||say('no promo slot')}
 if(t==='heatm'){const f=foe();if(!f)return say('no foe');const a=promo(f);let b=0;if(!tired&&(at<0||chFree(card[at]))&&!f.inj&&f.fat<=FAT_OK&&freeO(f)&&!recentMeets(w.id,f.id).includes(AW()-1))b=put({type:'singles',sides:[[w.id],[f.id]]});return a||b||say('no slot')}
 if(t==='work'){if(at>=0)return 1;const tagD=()=>{const l=best(pool.filter(o=>o.fat<=FAT_OK));return l.length>=3?{type:'tag',sides:[[w.id,l[0].id],[l[1].id,l[2].id]]}:null};const d=w.fat>20&&tagD()||pool.length&&{type:'singles',sides:[[w.id],[best(pool)[0].id]]};return d&&put(d)?1:say('no slot')}
 if(t==='show'){const l=slots[slots.length-1];if(l.i===at)return 1;if(tired&&!ppv)return say('tired');if(!pool.length)return say('no opponent');return put({type:'singles',sides:[[w.id],[best(pool.filter(o=>o.fat<=FAT_OK).length?pool.filter(o=>o.fat<=FAT_OK):pool)[0].id]]},1)?1:say('main event taken')}
 if(t==='bigm'){if(!ppv)return say('not a PPV');if(at>=0&&card[at].d.sides.length===2){const m=card[at].d;m.winner=m.sides.findIndex(s=>s.includes(w.id));m.fin='clean';return 1}return pool.length&&put({type:'singles',sides:[[w.id],[best(pool)[0].id]]})?1:say('no slot')}
 if(tired)return say('tired');
 if(t==='tag'){let p=c.foe&&S.w[c.foe];if(!p||p.own!=='p'){const tm=(S.teams||[]).find(x=>x.m.includes(w.id));p=tm&&S.w[tm.m.find(i=>i!==w.id)];if(!p||p.own!=='p'||p.g!==w.g)p=ownList('p').filter(o=>same(o)&&!chArc(o.id)&&o.al===w.al).sort((a,b)=>chemTag(w,b)-chemTag(w,a))[0];c.foe=p&&p.id}
  if(!p||p.inj||p.fat>FAT_OK)return say('partner out');if(!freeO(p))return say('partner busy');const l=best(pool.filter(o=>o.id!==p.id&&o.fat<=FAT_OK));return l.length>=2&&put({type:'tag',sides:[[w.id,p.id],[l[0].id,l[1].id]]})?1:say('no slot')}
 if(t==='dare'){const l=best(pool.filter(o=>o.fat<=FAT_OK));return l.length>=2&&put({type:'triple',sides:[[w.id],[l[0].id],[l[1].id]]})?1:say('no slot')}
 if(t==='iron')return stip(Object.keys(STIPS).filter(k=>STIPS[k].inj>=TR_ROUGH&&!STIPS[k].fd));
 if(t==='monster'){const L=sqLocal(w,'p',card);return L&&put({type:'squash',loc:1,sides:[[w.id],[L.id]]})?1:say('no slot')}
 if(t==='story'){const f=foe();if(!f)return say('no foe');const h=heatOf(w.id,f.id);if((g.x||0)<g.xn){if(h<trHeatAt())promo(f);const ok=!f.inj&&f.fat<=FAT_OK&&freeO(f)&&(ppv||h<trHeatAt()&&!recentMeets(w.id,f.id).includes(AW()-1));return ok&&put({type:'singles',sides:[[w.id],[f.id]],fin:'clean'})?1:say('building')}return pool.length&&put({type:'singles',sides:[[w.id],[best(pool)[0].id]]})?1:say('no slot')}
 if(['ringg','under','crowd','mouse'].includes(t)){const l=best(pool.filter(o=>t==='mouse'?trQuick(o):t==='ringg'?o.ring<=g.bar:t==='under'?o.pop>=g.bar:1));return l.length?put({type:'singles',sides:[[w.id],[l[0].id]],fin:'clean'})?1:say('no slot'):say('no such opponent')}
 return stip(trStips(t))}
const chemTag=(a,b)=>{try{return chemOpp(a,b)}catch(e){return 0}};
/* tasks: [trait, band]; bands by popularity place on the roster */
function chStart(){const own=ownList('p').filter(w=>!w.inj&&!w.tg&&!w.chd&&!chArc(w.id)&&!w.retd);
 while(CH.act.length<CH.par&&CH.q.length){let hit=-1,w=null;for(let i=0;i<CH.q.length&&!w;i++){const [t,band]=CH.q[i];if(CH.act.some(c=>c.t===t||['show'].includes(t)&&c.t==='show'))continue;
   const l=own.filter(o=>!o.chd&&!CH.act.some(c=>c.id===o.id||c.foe===o.id)&&trOkFor(o,t)&&(band==='top'?o.pop>=85:band==='mid'?o.pop>=70&&o.pop<85:o.pop<70));
   const sorted=l.sort((a,b)=>trFit(b,t)-trFit(a,t)+Math.random()-.5);for(const o of sorted){const keep=o.tr;o.tr=[trStart(o)].filter(x=>x!==t);if(o.tr.length&&!trClash(t,o.tr)&&(!TRG[t].ok||TRG[t].ok(o))){w=o;hit=i;break}o.tr=keep}}
  if(!w)break;const [t,band]=CH.q.splice(hit,1)[0];w.chd=1;delete w.tg;w.tg=trGoalNew(w,t);CH.act.push({id:w.id,t,band,at:AW(),pop:w.pop,mic:w.mic,tier:trTierOf(w,t),need:w.tg.need,cost:0,cash:0,used:0,hurt:0})}}
CH.before=()=>{const show=curShow();if(S.phase!=='season')return;chStart();const taken=new Set();CH.act.slice().sort((a,b)=>(b.t==='show')-(a.t==='show')||a.at-b.at).forEach(c=>{const w=S.w[c.id];if(!w||w.own!=='p'||!w.tg)return;c.wk=(c.wk||0)+1;const r0=chRate(show);let r=0;try{r=chTry(c,show,taken)}catch(e){CH.err=(CH.err||[]).concat(c.t+' '+e.message+(e.stack||'').split('\n')[1]).slice(0,5)}if(r){taken.add(c.id);c.used++;c.cost+=r0-chRate(show)}});
 /* keep the wrestler and their partner fresh: off tonight if it does nothing for the goal */
 CH.act.forEach(c=>{const w=S.w[c.id];if(!w||!w.tg||c.t==='work')return;[w,c.t==='tag'&&S.w[c.foe]].filter(Boolean).forEach(o=>{if(taken.has(o.id)&&o===w||o.fat<12)return;const i=S.card.p.findIndex(sl=>sl.k==='match'&&sl.d&&sl.d.sides&&sl.d.sides.flat().includes(o.id));if(i<0||!chFree(S.card.p[i])||S.card.p[i].d.sides.flat().some(y=>taken.has(y)))return;const m=S.card.p[i].d,on=new Set(S.card.p.flatMap(sl=>sl.k==='match'&&sl.d&&sl.d.sides?sl.d.sides.flat():[]));const r=ownList('p').filter(z=>!on.has(z.id)&&z.g===o.g&&!z.inj&&z.fat<=FAT_OK).sort((a,b)=>b.pop-a.pop)[0];if(r)m.sides=m.sides.map(sd=>sd.map(y=>y===o.id?r.id:y))})});
 /* make every promo and match real */S.card.p.forEach(sl=>{if(sl.k==='match'&&sl.d&&!validMatch(sl.d))sl.d=null})};
CH.after=()=>{CH.act=CH.act.filter(c=>{const w=S.w[c.id];if(w&&w.inj)c.hurt++;const got=w&&w.tr.includes(c.t);const age=(c.wk||0);const end=got?'got':!w||w.own!=='p'?'left':!w.tg?'lost':age>=32?'timeout':'';if(!end)return true;c.end=end;if(w&&w.tg){c.n=w.tg.n;c.x=w.tg.x;delete w.tg}else c.x=0;CH.done.push(c);return false})};
hookStep('airPair','chase',{after(){try{CH.after()}catch(e){CH.err=(CH.err||[]).concat('after '+e.message)}}});
