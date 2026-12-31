/* Tony Khan Simulator — wrestler pitches (v97).
   Every couple of weeks someone on your roster knocks on the office door with an idea: a new character, a feud they
   want, a partner they click with, or a problem they need you to fix. Since v382 there are two answers: go for it
   (full commitment now: bigger upside, real risk) or sorry, not right now
   (costs some morale — less if they're happy, more if they're not). An unanswered pitch expires after a week.
   Pitches and trials are private to each GM in an online league. Loaded before the main script; everything here is
   only called once the game is running. */
'use strict';
const PITCH_LEN=3; /* weeks a trial runs */
const PCH={try:{i:'🧪',n:'Give it a try'},go:{i:'🚀',n:'Go for it'},no:{i:'🤝',n:'Sorry, not right now'}};
const PSTAR=v=>`${fracTxt(v+MB_SHIFT)}★`;/* v626: pitch bars sit MB_SHIFT higher since the star scale moved up */
/* ---- small helpers ---- */
function pOwn(id){const w=S.w[id];return w&&w.own==='p'?w:null}
function pLast(w){return lastOf(w.name)}
function pRematch(A,B){
 const weeks=recentMeets(A.id,B.id);
 if(!weeks.length)return null;
 const beats=S.fh?.[key(A.id,B.id)]||[];
 const last=fhRec(beats,A.id,B.id)[2];
 if(last?.win!==B.id||!weeks.includes(last.w))return null;
 const them=sexOf(B)==='F'?'her':'him';
 return `"I watched it back. I let go of the leg because I thought I had ${them}. Give me one more match with ${them}. I won't let go this time."`;
}
function pNote(notes,t){S.pitchNews=(S.pitchNews||[]).concat([{w:AW(),t}]).slice(-12);if(notes&&!ON())notes.push(t)}
function pBusy(id){return (S.trials||[]).some(t=>t.a===id||t.b===id)||(S.pitch&&(S.pitch.a===id||S.pitch.b===id))}
function pRecent(id){return S.pitchBy&&S.pitchBy[id]&&AW()-S.pitchBy[id]<6}
function pPool(){return ownList('p').filter(w=>!w.inj&&!pBusy(w.id)&&!pRecent(w.id))}
function pMorCut(w,base){return Math.round(base*(w.mor<40?1.5:w.mor>=75?.5:1))}
/* v119: the unhappier someone is, the more weight they get when it's time to pick who pitches (morale 75+ → 1×, morale 25 → 5×) */
function pWant(w){return 1+Math.max(0,75-w.mor)/12}
function pSince(w){return AW()-(w.lme!=null?w.lme:AW())}
function pSpot(w){return w.pop>=68&&pSince(w)>=3}
function pw(k,r){const w=PITCHES[k].w;return typeof w==='function'?w(r):w}
function pSincePr(w){return AW()-(w.lpr!=null?w.lpr:AW())}
function pMic(w){return w.mic>=62&&w.pop>=45&&pSincePr(w)>=4}
function pRaiseAmt(w){return Math.max(1,Math.round(sal(w)*.15))}
function pRaiseOK(w){return mkt(w)>=sal(w)*1.15&&w.pop>=60&&payroll('p')+pRaiseAmt(w)<=econCap()}
function pRaise(w){const inc=pRaiseAmt(w);if(payroll('p')+inc>econCap())return 0;w.sal=sal(w)+inc;return inc}
/* a real tag team (both on your roster, healthy, no trial) and a tag belt they could chase */
function pTagShots(r){const l=[];S.teams.forEach(tm=>{if(tm.type!=='team'||tm.trialOf||tm.m.length!==2)return;const [a,b]=tm.m.map(id=>S.w[id]);if(!a||!b||!r.includes(a)||!r.includes(b)||a.pop<50)return;
  Object.values(S.titles).forEach(t=>{if(!pShotOK(t,a,b))return;if(t.holders.length&&(t.holders.some(h=>!S.w[h]||S.w[h].own!=='p'||h===a.id||h===b.id||S.w[h].inj)))return;const lo=a.mor<=b.mor?[a,b]:[b,a];l.push({a:lo[0].id,b:lo[1].id,title:t.id})})});return l}
/* v499: can A (with partner B) ask for this belt? Right kind, their division, on their own show */
function pShotOK(t,A,B){return !!(t&&A&&(B?t.kind==='tag':t.kind==='singles')&&[A,B].every(w=>!w||!t.g||!w.g||w.g===t.g)&&(!t.br||!A.own||t.br===A.own))}
/* a request already waiting (or promised) in a save for a belt they can't win is dropped, at no cost */
function pitchLegal(st){if(!st||!st.titles||!st.w)return;const T=st.titles;const bad=x=>{if(!x||!x.title||(x.k!=='shot'&&x.k!=='tagshot'))return false;const t=T[x.title],A=st.w[x.a],B=x.b&&st.w[x.b];
  return !!A&&!pShotOK(t,A,B||null)};
 const one=p=>{if(!p)return;if(bad(p.pitch))p.pitch=null;if(Array.isArray(p.trials))p.trials=p.trials.filter(x=>!bad(x));
  if(p.ctd)for(const tid in p.ctd){const c=p.ctd[tid],t=T[tid],w=c&&st.w[c.a];if(t&&w&&t.g&&w.g&&t.g!==w.g)delete p.ctd[tid]}};
 one(st);if(st.priv)Object.values(st.priv).forEach(one)}
function pNextPPV(){return PPVS[S.week]?{w:S.week,n:PPVS[S.week]}:nextPPVAfter(S.week)}
/* someone in the midcard who wants a match with a bigger star on your roster (not a partner, not already feuding) */
function pDreams(r){const l=[];r.forEach(a=>{if(a.pop<40||a.pop>72)return;r.forEach(b=>{if(a===b||a.g!==b.g||b.pop<75||b.pop<a.pop+12||inTeam(a.id,b.id)||heatOf(a.id,b.id)>=15)return;l.push({a:a.id,b:b.id})})});return l}
function pCost(){return Math.max(15,Math.round(econCap()*.08/5)*5)}
function pTeamOf(a,b){return S.teams.find(t=>t.trialOf===a+'|'+b)}
/* ---- the pitch types. pick(pool) → context or null; text uses {A} {B} {X}. try() returns a trial; go() returns the result text ---- */
const PITCHES={
 turn:{cat:'🎭 New direction',w:2,
  pick:r=>{const l=r.filter(w=>!turnWhip(w)&&w.pop>=35&&(w.mor<65||w.pop<75)&&!(S.arcs||[]).some(x=>!x.done&&x.a===w.id));return l.length?{a:pick(l).id}:null},
  text:x=>x.A.al==='f'?[`"I'm tired of smiling for the cameras. The fans think they know me — let me show them who I really am."`,`"Being the good guy isn't working. I want to go heel. Trust me, I've got a nasty streak nobody's seen."`]
   :[`"Have you heard the crowd lately? They're starting to cheer me. Let me turn and give them what they want."`,`"I'm done being the bad guy. I think I can be the hero this place needs."`],
  head:x=>`${x.A.name} wants to turn ${x.A.al==='f'?'heel':'face'}`,
  try:{d:x=>`They turn now. Give them ${PITCH_LEN-1} segments at ${PSTAR(3)}+ in ${PITCH_LEN} weeks and it sticks with a popularity boost. If not, they quietly turn back — no whiplash.`,
   start:x=>{pTurn(x.A,true);return {goal:'seg',need:2,min:3,txt:`${PITCH_LEN-1} segments at ${PSTAR(3)}+`,prevT:x.prevT}}},
  go:{d:x=>`They turn for good, starting tonight. They're thrilled — but the crowd might not buy it right away (better odds with a good talker).`,
   fx:x=>{pTurn(x.A,false);mor(x.A,12);if(Math.random()<.35+x.A.mic/200){popx(x.A,2);return `${x.A.name} is now a ${x.A.al==='f'?'face':'heel'} — and the fans are all in (+2 popularity).`}popx(x.A,-2);return `${x.A.name} is now a ${x.A.al==='f'?'face':'heel'}. The crowd isn't sure yet (−2 popularity), but ${x.A.name} is fired up.`}},
  ok:t=>{const A=pOwn(t.a);popx(A,1.5);mor(A,10);return `🔄 The turn clicked: ${A.name} is a ${A.al==='f'?'face':'heel'} for good (+1½ popularity).`},
  fail:t=>{const A=pOwn(t.a);if(A.al===t.al){alTurn(A,A.al==='f'?'h':'f');A.turnW=t.prevT}mor(A,-4);return `🔄 The turn didn't get a real chance — ${A.name} quietly goes back to being a ${A.al==='f'?'face':'heel'}.`},
  no:3},
 /* v425: never offered now — traits open with popularity and get picked at the office door (traits.js); kept so a trial already running still settles */
 trait:{cat:'🎭 New direction',w:0,
  pick:r=>null,_old:r=>{const opts=[];r.forEach(w=>{const have=w.tr||[];if(have.length>=4)return;
    [['mouth',w.mic>=62],['crowd',w.al==='f'&&w.pop<80],['bigm',w.pop>=68],['heatm',w.al==='h'],['story',w.ring>=78],['dare',w.st==='fl'||w.st==='sh'],['work',true],['tag',S.teams.some(t=>t.m.includes(w.id))]]
     .forEach(([k,ok])=>{if(ok&&TRAITS[k]&&!have.includes(k))opts.push({a:w.id,tr:k})})});return opts.length?pick(opts):null},
  text:x=>[{mouth:`"Give me a live mic. I've been cutting promos off-camera for weeks. I'm ready to do it in front of a crowd."`,crowd:`"The kids at the signing knew my entrance. Put me on TV and give them somebody to get behind."`,bigm:`"Put me on last against somebody the crowd paid to see. I'll give them a reason to stay till the bell."`,heatm:`"Give me a mic and someone the crowd loves. I'll have the whole building begging for them to hit me."`,story:`"I've been watching tape. Give me somebody who can call it in the ring and I'll make every hold matter."`,dare:`"Book me with somebody who can keep up. I've got a spot off the top I want to pull out on TV."`,work:`"I've been doing extra rounds after training. Book me for a longer match. See how much I've got left at the finish."`,tag:`"Put me on the apron with someone who can go. I can take the heat and get them that hot tag."`}[x.tr]],
  head:x=>`${x.A.name} wants to show off a new skill: ${TRAITS[x.tr].i} ${TRAITS[x.tr].n}`,
  try:{d:x=>`Give them ${x.tr==='mouth'?'2 promos':'2 matches'} at ${PSTAR(3)}+ in ${PITCH_LEN} weeks and they earn ${TRAITS[x.tr].n} (${(t=>t.charAt(0).toLowerCase()+t.slice(1))(TRAITS[x.tr].d.split('.')[0])}).`,
   start:x=>({goal:'seg',need:2,min:3,kind:x.tr==='mouth'?'promo':'match',tr:x.tr,txt:`${x.tr==='mouth'?'2 promos':'2 matches'} at ${PSTAR(3)}+`})},
  go:{d:x=>`Bring in a specialist coach for ${money(pCost())}. They get ${TRAITS[x.tr].n} right away.`,cost:()=>pCost(),
   fx:x=>{S.money.p-=pCost();x.A.tr=(x.A.tr||[]).concat([x.tr]);mor(x.A,8);return `${x.A.name} spends the week with a specialist and comes back with a new edge: ${TRAITS[x.tr].i} ${TRAITS[x.tr].n}.`}},
  ok:t=>{const A=pOwn(t.a);if(!hasT(A,t.tr))A.tr=(A.tr||[]).concat([t.tr]);mor(A,8);return `✨ ${A.name} proved it — they've earned ${TRAITS[t.tr].i} ${TRAITS[t.tr].n}.`},
  fail:t=>{const A=pOwn(t.a);mor(A,-4);return `✨ ${A.name} didn't get the chance to show their new skill. Maybe next time.`},
  no:2},
 wacky:{cat:'🎭 New direction',w:1.5,
  pick:r=>{if(typeof GIMMICKS==='undefined')return null;const used=new Set(Object.values(S.w).map(w=>w.gim).filter(Boolean));const l=r.filter(w=>!w.gim&&w.pop<72&&(w.mor<60||w.ring<75||Math.random()<.3));if(!l.length)return null;const w=pick(l);
   const gs=GIMMICKS.filter(g=>!g.old&&!used.has(g.k)&&g.g===sexOf(w));if(!gs.length)return null;return {a:w.id,gim:pick(gs).k}},
  text:x=>{const g=pGim(x.gim);return [`${esc(x.A.name)} bursts into your office with a sketchbook. "Hear me out: from now on, I'm <b>${esc(g.n)}</b>." ${esc(g.bio)}`]},
  head:x=>`${x.A.name} has a wild new character idea`,
  try:{d:x=>`They debut as ${pGim(x.gim).n} for ${PITCH_LEN} weeks. Two segments at ${PSTAR(2.5)}+ and the new name sticks. If it flops, they go back to being ${x.A.name} (a small popularity hit).`,
   start:x=>Object.assign({goal:'seg',need:2,min:2.5,gim:x.gim,txt:`2 segments at ${PSTAR(2.5)}+`},pRebrand(x.A,x.gim))},
  go:{d:x=>`${x.A.name} debuts as ${pGim(x.gim).n} tonight and keeps the name either way. A good debut sells merch. A bad one costs popularity.`,
   fx:x=>{const nm0=x.A.name;const g=pGim(x.gim);const hit=Math.random()<.45+x.A.mic/400+x.A.pop/400;pRebrand(x.A,x.gim);if(hit){popx(x.A,3);mor(x.A,15);const c=Math.round(econCap()*.06);S.money.p+=c;return `${nm0} debuts as ${g.n} and the crowd loses its mind. The merch sells out (+3 popularity, +${money(c)}).`}
    popx(x.A,-2);mor(x.A,6);return `${nm0} debuts as ${g.n}. The crowd barely reacts (−2 popularity). ${x.A.name} wants to keep working the gimmick.`}},
  ok:t=>{const A=pOwn(t.a);popx(A,2);mor(A,12);return `🎭 It's a hit! ${A.name} is here to stay (+2 popularity).`},
  fail:t=>{const A=pOwn(t.a);const nm=A.name;pUnbrand(A,t);popx(A,-1);mor(A,-5);return nm!==A.name?`🎭 ${nm} never caught on. ${A.name} quietly goes back to their old name and look.`:`🎭 The new character never caught on. ${A.name} quietly goes back to their old look.`},
  no:3},
 feud:{cat:'🔥 Feud request',w:2,
  pick:r=>{const l=[];r.forEach(a=>{if(a.pop<45)return;r.forEach(b=>{if(a===b||a.g!==b.g||inTeam(a.id,b.id)||heatOf(a.id,b.id)>=15||beefOf(a.id,b.id)>=BEEF_MIN)return;
    const v=(a.al!==b.al?20:0)+chemOpp(a,b)*3+Math.min(15,Math.abs(a.pop-b.pop)<15?10:0)+Math.random()*25;l.push([a,b,v])})});l.sort((x,y)=>y[2]-x[2]);return l.length?{a:l[0][0].id,b:l[0][1].id}:null},
  text:({A,B})=>{
   const rematch=pRematch(A,B);
   if(rematch)return [rematch];
   if(A.al==='h'&&B.al==='f'&&B.pop>=75){
    const them=sexOf(B)==='F'?'her':'him';
    return [`"I know you've got plans for ${them}. Give me one show. I'll take the loss. Just let me get in ${sexOf(B)==='F'?'her':'his'} way first."`];
   }
   if(A.mor<55&&S.week>=5)return [`"I've been waiting a month for you to tell me what I'm doing. Give me somebody to work with and let us take it to the pay-per-view."`];
   return [`"${B.name}. Put me in there with ${pLast(B)} and I'll make it the feud of the year."`,`"Everybody backstage knows ${B.name} and I don't get along. Let's put it on TV."`,`"I've watched ${B.name} coast for weeks. Give me ${pLast(B)} and I'll prove I'm better."`];
  },
  head:x=>`${x.A.name} wants a feud with ${x.B.name}`,
  try:{d:x=>`Seed it with a little heat. Put them together (a match or a promo) twice in ${PITCH_LEN} weeks and it takes off.`,
   start:x=>{bumpHeat(x.A.id,x.B.id,12,[],`${x.A.name} asked for it`);return {goal:'pair',need:2,txt:'2 segments together'}}},
  go:{d:x=>`Start it with a bang: big heat right away and a very happy ${pLast(x.A)}. ${x.B.name} won't love being picked${x.A.al===x.B.al?', least of all by someone on their own side':''}.`,
   fx:x=>{bumpHeat(x.A.id,x.B.id,28,[],`${x.A.name} asked for it`);mor(x.A,10);let t=`${x.A.name} vs ${x.B.name} is on — and it's already heated.`;if(x.A.al===x.B.al){mor(x.B,-8);t+=` ${x.B.name} isn't thrilled about being picked by someone on their own side.`}else{mor(x.B,-4);t+=` ${x.B.name} would rather have picked their own fight.`}return t}},
  ok:t=>{const A=pOwn(t.a),B=pOwn(t.b);bumpHeat(t.a,t.b,15,[],'the feud took off');mor(A,8);return `🔥 ${A.name} vs ${B.name} took off — this is a real feud now (+15 heat).`},
  fail:t=>{const A=pOwn(t.a);mor(A,-5);return `🔥 ${A.name} never got their shot at ${S.w[t.b]?S.w[t.b].name:'their rival'}.`},
  no:2},
 partner:{cat:'🤝 Tag team idea',w:1.5,
  pick:r=>{const l=[];r.forEach(a=>r.forEach(b=>{if(a.id>=b.id||a.g!==b.g||inTeam(a.id,b.id)||heatOf(a.id,b.id)>=15||beefOf(a.id,b.id)>=20)return;l.push([a,b,chemTeam(a,b)*4+(a.al===b.al?8:0)+Math.random()*20])}));
   l.sort((x,y)=>y[2]-x[2]);if(!l.length)return null;const [a,b]=Math.random()<.5?[l[0][0],l[0][1]]:[l[0][1],l[0][0]];return {a:a.id,b:b.id}},
  text:x=>[`"Me and ${x.B.name}? We'd tear the tag division apart."`,`"I've been training with ${x.B.name} on off days. We've got double-team moves nobody's seen."`,`"${x.B.name} and I are the best of friends backstage. Let's make it official."`],
  head:x=>`${x.A.name} wants to team with ${x.B.name}`,
  try:{d:x=>`They team up on a trial basis. Two tag matches together at ${PSTAR(2.75)}+ in ${PITCH_LEN} weeks and they're an official team.`,
   start:x=>{S.teams.push({id:'t'+nextId(),n:`${pLast(x.A)} & ${pLast(x.B)}`,type:'team',m:[x.A.id,x.B.id],trialOf:x.A.id+'|'+x.B.id});return {goal:'team',need:2,min:2.75,txt:`2 tag matches together at ${PSTAR(2.75)}+`}}},
  go:{d:x=>`Make it official now: a new tag team with a head start on chemistry. ${(x.A.pop>=x.B.pop?x.A:x.B).name}'s singles run takes a back seat, and sometimes partners clash.`,
   fx:x=>{S.teams.push({id:'t'+nextId(),n:`${pLast(x.A)} & ${pLast(x.B)}`,type:'team',m:[x.A.id,x.B.id]});const k=key(x.A.id,x.B.id);mor(x.A,8);mor(x.B,8);
    const big=x.A.pop>=x.B.pop?x.A:x.B;popx(big,-1);const bk=` ${big.name}'s singles run takes a back seat (−1 popularity).`;
    if(Math.random()<.2){S.chem[k]=clamp((S.chem[k]||0)-1,-5,6);mor(x.A,-6);mor(x.B,-6);return `${pLast(x.A)} & ${pLast(x.B)} are a team — though they're already arguing about whose entrance music to use.${bk}`}S.chem[k]=clamp((S.chem[k]||0)+1.5,-5,6);return `${pLast(x.A)} & ${pLast(x.B)} are officially a team, and they've already got chemistry.${bk}`}},
  ok:t=>{const tm=pTeamOf(t.a,t.b);if(tm)delete tm.trialOf;const A=pOwn(t.a),B=pOwn(t.b);const k=key(t.a,t.b);S.chem[k]=clamp((S.chem[k]||0)+2,-5,6);mor(A,8);mor(B,8);return `🤝 ${pLast(A)} & ${pLast(B)} are an official team now — and their chemistry is better than ever.`},
  fail:t=>{const tm=pTeamOf(t.a,t.b);if(tm)S.teams=S.teams.filter(x=>x!==tm);const A=pOwn(t.a);mor(A,-4);return `🤝 The ${A.name} and ${S.w[t.b]?S.w[t.b].name:'partner'} team never really got going, so they've gone their separate ways.`},
  no:2},
 spot:{cat:'🌟 Spotlight',w:r=>{const l=r.filter(pSpot);return l.length?1.5+Math.min(4,l.filter(w=>w.mor<55).length*1.5):0},
  pick:r=>{const l=r.filter(pSpot);return l.length?{a:wpick(l,w=>pWant(w)+pSince(w)/4).id}:null},
  text:x=>{const n=pSince(x.A);return x.A.mor<45?[`"Honestly? I'm losing patience. Either I'm a main eventer here or I'm not."`,`"${n} weeks without a main event. I'm worth more than this, and you know it."`]:[`"My brother's coming to the next show. He's never seen me go on last. I think I'm ready, if you've got a spot."`,`"It's been ${n} weeks since I main-evented. The fans came to see me — give them what they want."`]},
  head:x=>`${x.A.name} wants a main event`,
  try:{d:x=>`Give them a main event slot within ${PITCH_LEN} weeks. They'll feel it was earned.`,start:x=>({goal:'me',need:1,txt:`main event a show within ${PITCH_LEN} weeks`})},
  go:{d:x=>`"You're closing a show this week or next." A big morale boost if you deliver — and a broken promise if you don't.`,
   start:x=>({goal:'me',need:1,len:2,txt:'main event a show within 2 weeks',big:1}),fx:null},
  ok:t=>{const A=pOwn(t.a);mor(A,t.big?20:12);popx(A,t.big?3:1);return `🌟 ${A.name} got their main event and made the most of it.`},
  fail:t=>{const A=pOwn(t.a);mor(A,t.big?-15:-8);return t.big?`🌟 You promised ${A.name} a main event and didn't deliver. They won't forget it.`:`🌟 ${A.name} never got their main event slot and is not happy about it.`},
  no:3},
 mic:{cat:'🎤 Mic time',w:r=>{const l=r.filter(pMic);return l.length?1+Math.min(3,l.filter(w=>w.mor<55).length):0},
  pick:r=>{const l=r.filter(pMic);return l.length?{a:wpick(l,w=>pWant(w)+pSincePr(w)/4).id}:null},
  text:x=>{const n=pSincePr(x.A);return x.A.mor<45?[`"${n} weeks since anybody handed me a microphone. Am I even on this show?"`,`"I'm a talker and you're letting me rot backstage. Give me a promo or give me an answer."`]:[`"I've got a lot to say and nobody's handing me a mic. Give me a promo segment."`,`"The crowd loves hearing me talk. Let me cut one on TV."`]},
  head:x=>`${x.A.name} wants mic time`,
  try:{d:x=>`Give them a promo within ${PITCH_LEN} weeks — any promo counts.`,start:x=>({goal:'seg',need:1,min:0,kind:'promo',txt:'a promo'})},
  go:{d:x=>`"You're getting a featured promo in the next 2 weeks." A good morale boost if you deliver — a broken promise if you don't.`,
   start:x=>({goal:'seg',need:1,min:0,kind:'promo',len:2,txt:'cut a promo within 2 weeks',big:1}),fx:null},
  ok:t=>{const A=pOwn(t.a);mor(A,t.big?15:10);popx(A,t.big?2:1);return `🎤 ${A.name} got their mic time and the crowd listened.`},
  fail:t=>{const A=pOwn(t.a);mor(A,t.big?-10:-6);return t.big?`🎤 You promised ${A.name} a promo and didn't deliver. They noticed.`:`🎤 ${A.name} never got their mic moment.`},
  no:2},
 tagshot:{cat:'🏆 Title shot',w:r=>{const l=pTagShots(r);return l.length?1.5+Math.min(2,l.filter(c=>S.w[c.a].mor<55).length):0},
  pick:r=>{const l=pTagShots(r);return l.length?wpick(l,c=>pWant(S.w[c.a])):null},
  text:x=>{const t=S.titles[x.title],n=t.n,v=!t.holders.length;return x.A.mor<45?[`"${pLast(x.B)} and I are tired of waiting. Give us the ${n} shot."`]:v?[`"The ${n} titles are sitting there empty. ${pLast(x.B)} and I want them."`]:[`"${pLast(x.B)} and I have been the best team here for weeks. Give us a shot at the ${n} titles."`,`"Put the ${n} titles on the line against us. We'll take them."`]},
  head:x=>`${x.A.name} & ${x.B.name} want the ${S.titles[x.title]?S.titles[x.title].n:''} titles`,
  try:{d:x=>`"Win a match in the next ${PITCH_LEN} weeks and you're next in line." They'll feel it's earned — and they become the #1 contender, with a rivalry to build.`,start:x=>({goal:'wins',need:1,txt:'a win',title:x.title})},
  go:{d:x=>`"You've got it." Put them in a match for the ${S.titles[x.title].n} titles within ${PITCH_LEN} weeks — a big boost for both if you deliver, a broken promise if you don't.`,
   start:x=>({goal:'title',need:1,title:x.title,txt:`a match for the ${S.titles[x.title].n} titles`,big:1}),fx:null},
  ok:t=>{const A=pOwn(t.a),B=pOwn(t.b);mor(A,t.big?15:10);if(B)mor(B,t.big?10:6);popx(A,2);if(!t.big&&t.title&&typeof tpContender==='function')tpContender(t.title,t.a,t.b);return t.big?`🏆 ${A.name} & ${B?B.name:'partner'} got their tag title shot, as promised.`:`🏆 ${A.name} & ${B?B.name:'partner'} earned it — they're the clear top contenders (+2 popularity).`},
  fail:t=>{const A=pOwn(t.a),B=pOwn(t.b);mor(A,t.big?-15:-6);if(B)mor(B,t.big?-8:-3);return t.big?`🏆 You never gave ${A.name} & ${B?B.name:'partner'} the tag title shot you promised.`:`🏆 ${A.name} & ${B?B.name:'partner'} came up short of earning a tag title shot.`},
  no:3},
 raise:{cat:'💰 Contract',w:r=>{const l=r.filter(pRaiseOK);return l.length?1+Math.min(3,l.filter(w=>w.mor<55).length):0},
  pick:r=>{const l=r.filter(pRaiseOK);return l.length?{a:wpick(l,w=>pWant(w)+(mkt(w)/sal(w)-1)*3).id}:null},
  text:x=>x.A.mor<45?[`"I'm worth more than my paycheck says. Fix it, or I'll start listening to other offers."`]:[`"I've been selling tickets on a rookie contract. I think it's time for a raise."`,`"My numbers are up and my pay isn't. Can we talk about a raise?"`],
  head:x=>`${x.A.name} wants a raise`,
  try:{d:x=>`Promise a raise if they deliver: two segments at ${PSTAR(3)}+ within ${PITCH_LEN} weeks. The ${moSal(pRaiseAmt(x.A))} bump kicks in when they do.`,start:x=>({goal:'seg',need:2,min:3,txt:`2 segments at ${PSTAR(3)}+ (earns a raise)`})},
  go:{d:x=>`Give them a ${moSal(pRaiseAmt(x.A))} raise now. A big morale boost, a bigger payroll.`,
   fx:x=>{const inc=pRaise(x.A);if(!inc){mor(x.A,5);return `${x.A.name} wanted more, but there's no room under your payroll cap. They appreciate that you tried (+5 morale).`}mor(x.A,15);return `${x.A.name} signs the new numbers: +${moSal(inc)}. They're thrilled (+15 morale).`}},
  ok:t=>{const A=pOwn(t.a);const inc=pRaise(A);mor(A,inc?12:6);popx(A,1);return inc?`💰 ${A.name} earned it: a ${moSal(inc)} raise as promised.`:`💰 ${A.name} earned a raise, but there's no room under the payroll cap right now. They understand (+6 morale).`},
  fail:t=>{const A=pOwn(t.a);mor(A,-8);return `💰 ${A.name} never got the chance to earn that raise and is not happy about it.`},
  no:3},
 buried:{cat:'🧩 A problem',w:3,
  pick:r=>{const l=r.filter(w=>w.pop>=58&&w.mor<70&&((w.lme!=null&&AW()-w.lme>=5&&w.pop>=70)||S.week-(w.last||0)>=2));return l.length?{a:l.sort((a,b)=>a.mor-b.mor)[0].id}:null},
  text:x=>S.week-(x.A.last||0)>=2
   ?[`"I saw my name on the board when I got here. By the time I'd laced up, it was gone. What happened?"`]
   :[`"I've been stuck in the middle of the card for weeks. Am I still part of your plans?"`,`"I see my name on the board and it's always in the same spot. What do I have to do to get a real chance?"`],
  head:x=>`${x.A.name} feels buried`,
  try:{d:x=>`Promise them a bigger role: put them on TV twice in ${PITCH_LEN} weeks (any match or promo).`,start:x=>({goal:'seg',need:2,min:0,txt:'2 segments'})},
  go:{d:x=>`"You're main eventing within two weeks." A big morale boost if you deliver — and a broken promise if you don't.`,
   start:x=>({goal:'me',need:1,len:2,txt:'main event a show within 2 weeks',big:1}),fx:null},
  ok:t=>{const A=pOwn(t.a);mor(A,t.big?20:15);popx(A,t.big?3:2);return `🧩 ${A.name} got the spot you promised and made the most of it.`},
  fail:t=>{const A=pOwn(t.a);mor(A,t.big?-15:-10);return t.big?`🧩 You promised ${A.name} a main event and didn't deliver. They won't forget it.`:`🧩 ${A.name} is still waiting for that bigger role.`},
  no:3},
 shot:{cat:'🏆 Title shot',w:r=>2+Math.min(3,r.filter(w=>w.pop>=62&&w.mor<55).length),
  pick:r=>{const l=[];r.forEach(w=>{if(w.pop<62||isChamp(w.id))return;Object.values(S.titles).forEach(t=>{if(!pShotOK(t,w))return;if(t.holders.length){const h=S.w[t.holders[0]];if(!h||h.own!=='p'||h===w||h.inj)return}l.push({a:w.id,title:t.id})})});return l.length?wpick(l,c=>pWant(S.w[c.a])):null},
  text:x=>{const t=S.titles[x.title],n=t.n;const v=!t.holders.length;const low=x.A.mor<45;return v?[`"The ${n} title is sitting there empty. Put me in the hunt for it."`,low?`"I'm tired of watching other people chase that vacant ${n} title. Let me chase it."`:`"Somebody has to be the face of the ${n} title. Why not me?"`]:[`"I've beaten everyone you've put in front of me. I want a shot at the ${n} title."`,low?`"I'm done waiting my turn. Give me the ${n} title shot or tell me where I stand."`:`"The ${n} title should be around my waist. Give me one shot."`]},
  head:x=>`${x.A.name} wants a shot at the ${S.titles[x.title]?S.titles[x.title].n:''} title`,
  try:{d:x=>`"Win a match in the next ${PITCH_LEN} weeks and you're next in line." They'll feel it's earned — and they become the #1 contender, with a rivalry to build.`,start:x=>({goal:'wins',need:1,txt:'a win',title:x.title})},
  go:{d:x=>`"You've got it." Put them in a match for the ${S.titles[x.title].n} title within ${PITCH_LEN} weeks — a huge boost if you deliver, a broken promise if you don't.`,
   start:x=>({goal:'title',need:1,title:x.title,txt:`a match for the ${S.titles[x.title].n} title`,big:1}),fx:null},
  ok:t=>{const A=pOwn(t.a);mor(A,t.big?15:10);popx(A,2);if(!t.big&&t.title&&typeof tpContender==='function')tpContender(t.title,t.a);return t.big?`🏆 ${A.name} got their title shot, as promised.`:`🏆 ${A.name} earned it — they're the clear number one contender (+2 popularity).`},
  fail:t=>{const A=pOwn(t.a);mor(A,t.big?-15:-6);return t.big?`🏆 ${A.name} never got the title shot you promised.`:`🏆 ${A.name} came up short of earning a title shot.`},
  no:3},
 ppv:{cat:'📺 Big-show spot',w:r=>{const np=pNextPPV();if(!np||np.w-S.week>4)return 0;const l=r.filter(w=>w.pop>=50);return l.length?1.5+Math.min(3,l.filter(w=>w.mor<60).length):0},
  pick:r=>{const l=r.filter(w=>w.pop>=50);return l.length?{a:wpick(l,w=>pWant(w)).id}:null},
  text:x=>{const np=pNextPPV();const n=np?np.n:'the next PPV';return x.A.mor<45?[`"I sat out the last big show. I'm not sitting out ${n}."`,`"If I'm not on ${n}, what am I even doing here?"`]:[`"${n} is coming up. I want to be on that card."`,`"Put me on ${n}. Big shows are where I do my best work."`]},
  head:x=>{const np=pNextPPV();return `${x.A.name} wants a spot on ${np?np.n:'the next PPV'}`},
  try:{d:x=>{const np=pNextPPV();return `"Earn it." Put them on the ${np?np.n:'PPV'} card if they're ready — any match or promo counts.`},start:x=>{const np=pNextPPV();return {goal:'ppv',need:1,len:np?Math.max(1,np.w-S.week+1):PITCH_LEN,txt:`a spot on ${np?np.n:'the PPV'}`}}},
  go:{d:x=>{const np=pNextPPV();return `"You're on the card." Book them on ${np?np.n:'the PPV'} — a big boost if you deliver, a broken promise if you don't.`},
   start:x=>{const np=pNextPPV();return {goal:'ppv',need:1,len:np?Math.max(1,np.w-S.week+1):PITCH_LEN,txt:`a spot on ${np?np.n:'the PPV'}`,big:1}},fx:null},
  ok:t=>{const A=pOwn(t.a);mor(A,t.big?14:9);popx(A,1);return `📺 ${A.name} got their big-show moment.`},
  fail:t=>{const A=pOwn(t.a);mor(A,t.big?-14:-6);return t.big?`📺 You promised ${A.name} a spot on the big show and left them off.`:`📺 ${A.name} didn't make the big-show card.`},
  no:2},
 dream:{cat:'⭐ Dream match',w:r=>pDreams(r).length?2:0,
  pick:r=>{const l=pDreams(r);return l.length?wpick(l,c=>pWant(S.w[c.a])):null},
  text:x=>{
   const rematch=pRematch(x.A,x.B);
   if(rematch)return [rematch];
   return x.A.mor<45?[`"I've been here long enough. Give me ${x.B.name} — or tell me I'm never getting that chance."`,`"Everyone gets a shot at ${pLast(x.B)} except me. Why?"`]:[`"One match with ${x.B.name}. That's all I'm asking. I'll show you what I can do."`,`"I grew up watching ${x.B.name}. Let me get in the ring with ${pLast(x.B)}."`];
  },
  head:x=>`${x.A.name} wants a match with ${x.B.name}`,
  try:{d:x=>`Book ${x.A.name} vs ${x.B.name} within ${PITCH_LEN} weeks — on any show, any stipulation.`,start:x=>({goal:'vs',need:1,txt:`a match with ${x.B.name}`})},
  go:{d:x=>`"It's happening." Book it within 2 weeks — a big boost if you deliver, a broken promise if you don't.`,start:x=>({goal:'vs',need:1,len:2,txt:`a match with ${x.B.name} within 2 weeks`,big:1}),fx:null},
  ok:t=>{const A=pOwn(t.a);mor(A,t.big?14:10);return `⭐ ${A.name} got the match they wanted.`},
  fail:t=>{const A=pOwn(t.a);mor(A,t.big?-12:-5);return t.big?`⭐ The match you promised ${A.name} never happened.`:`⭐ ${A.name} never got their dream match.`},
  no:2},
 rest:{cat:'🧩 A problem',w:3,
  pick:r=>{const busy=new Set();for(const k in TOURS){const D=TOURS[k];if(S.week>=tourFirst(D)-1&&S.week<=D.final)(tourState('p',k).ent||[]).forEach(id=>busy.add(id))}(S.promises||[]).forEach(pr=>{if(pr.week<=S.week+1){busy.add(pr.a);busy.add(pr.b)}});const l=r.filter(w=>w.fat>=45&&!busy.has(w.id));return l.length?{a:l.sort((a,b)=>b.fat-a.fat)[0].id}:null},
  text:x=>[`"I'm running on fumes. My body needs a week."`,`"Everything hurts. I'll keep going if you need me to, but I need a break."`],
  head:x=>`${x.A.name} needs a break`,
  try:{d:x=>`Keep them out of the ring this week (a promo is fine). They come back fresh and grateful.`,start:x=>({goal:'rest',need:0,len:1,txt:'no matches this week'})},
  go:{d:x=>`Send them home for two full weeks. They'll be completely recharged and very happy — but you're without them.`,
   fx:x=>{x.A.inj=2;x.A.susp=false;x.A.fat=0;mor(x.A,12);return `${x.A.name} heads home to rest for two weeks. They'll come back completely recharged.`}},
  ok:t=>{const A=pOwn(t.a);A.fat=Math.max(0,A.fat-35);mor(A,8);return `🛌 ${A.name} took the week off and is feeling much better.`},
  fail:t=>{const A=pOwn(t.a);mor(A,-10);return `🛌 You told ${A.name} to rest, then put them in a match anyway. They're not happy.`},
  no:2},
 beef:{cat:'🧩 A problem',w:3,
  pick:r=>{const l=[];r.forEach(a=>r.forEach(b=>{if(a!==b&&a.mor<=b.mor&&beefOf(a.id,b.id)>=20)l.push([a,b,beefOf(a.id,b.id)])}));l.sort((x,y)=>y[2]-x[2]);return l.length?{a:l[0][0].id,b:l[0][1].id}:null},
  text:x=>[`"I can't work with ${x.B.name}. Every time we're in the same building it gets ugly."`,`"Either ${pLast(x.B)} goes or I'm going to do something I regret."`],
  head:x=>`${x.A.name} has a problem with ${x.B.name}`,
  try:{d:x=>`Keep them apart for ${PITCH_LEN} weeks (no shared matches or promos). The real heat cools way down.`,start:x=>({goal:'avoid',need:0,txt:'keep them apart'})},
  go:{d:x=>`Sit them both down and clear the air. It might work… or it might get loud.`,
   fx:x=>{if(Math.random()<.55){addBeef(x.A.id,x.B.id,-40);mor(x.A,5);mor(x.B,5);return `${x.A.name} and ${x.B.name} talked it out. They'll never be friends, but they're professionals again.`}addBeef(x.A.id,x.B.id,15);mor(x.A,-6);return `The meeting got loud. Doors were slammed. ${x.A.name} and ${x.B.name} are worse than before.`}},
  ok:t=>{const A=pOwn(t.a);addBeef(t.a,t.b,-25);mor(A,6);return `🧊 Time apart helped — ${A.name} and ${S.w[t.b]?S.w[t.b].name:'their rival'} have cooled off.`},
  fail:t=>{const A=pOwn(t.a);addBeef(t.a,t.b,10);mor(A,-6);return `🧊 You promised to keep them apart, then put ${A.name} in a segment with ${S.w[t.b]?S.w[t.b].name:'them'}. It made things worse.`},
  no:2}};
function pGim(k){return (typeof GIMMICKS!=='undefined'&&GIMMICKS.find(g=>g.k===k))||{n:'a brand new character',bio:''}}
/* a new character is a new name: they wrestle, cut promos and show up everywhere under it (the old one is kept as aka,
   so history and photos still find them). Returns what's needed to put the old look back if a trial flops. */
function pRebrand(w,k){const g=pGim(k);const o={nm0:w.name,aka0:w.aka==null?null:w.aka,bio0:w.bio==null?null:w.bio};w.gim=k;
 const nm=typeof GIMMICKS!=='undefined'&&GIMMICKS.some(x=>x.k===k)?g.n:null;
 if(nm&&nm!==w.name&&!Object.values(S.w).some(x=>x!==w&&x.name===nm)){w.aka=w.aka||w.name;w.name=nm;news(`🎭 ${o.nm0} is now ${nm}.`)}else o.nm0=null;
 if(g.bio)w.bio=g.bio;return o}
function pUnbrand(w,t){if(w.gim===t.gim)delete w.gim;const g=pGim(t.gim);
 if(t.nm0&&w.name===g.n){w.name=t.nm0;if(t.aka0==null)delete w.aka;else w.aka=t.aka0}
 if(g.bio&&w.bio===g.bio){if(t.bio0==null)delete w.bio;else w.bio=t.bio0}}
function pTurn(w,trial){alTurn(w,w.al==='f'?'h':'f');w.turnW=AW();news(`🔄 ${w.name} has turned ${w.al==='f'?'FACE':'HEEL'}${trial?' (trial run)':''}.`)}
/* v719: a broken "Go for it" promise costs the wrestler who asked twice what an honest "not right now" would have, after the
   boost they got for the yes, so saying yes and not delivering is never kinder than saying no */
function pBroken(t){const P=PITCHES[t.k],A=pOwn(t.a);if(!A)return P.fail(t);const m0=A.mor;const txt=P.fail(t);
 if(t.big){const want=10+2*pMorCut(A,P.no*3),got=m0-A.mor;if(want>got)mor(A,-(want-got))}return txt}
/* the pitch's topic, for the morale log (the reveal names it when someone phones it in or goes the extra mile) */
const pTopic=k=>{const c=String(PITCHES[k]&&PITCHES[k].cat||'').replace(/^\S+\s+/,'');return !c?'Their pitch':c==='A problem'?'Their complaint':`${c} pitch`};
const pWhy=(k,t,f)=>typeof morWhy==='function'?morWhy(`${pTopic(k)}: ${t}`,f):f();
function pCtx(p){const x=Object.assign({},p);x.A=S.w[p.a];x.B=p.b?S.w[p.b]:null;return x}
/* ---- weekly tick: expire the open pitch, end trials that ran out of time, maybe bring a new pitch ---- */
function pitchTick(notes){if(S.phase!=='season')return;bothSides(()=>pitchTickOne(notes))}
function pitchTickOne(notes){S.trials=(S.trials||[]).filter(t=>!t.b||S.w[t.b]);if(S.pitch&&S.pitch.b&&!S.w[S.pitch.b])S.pitch=null;
 const p=S.pitch;if(p&&AW()>p.w){const A=S.w[p.a];S.pitch=null;if(A&&A.own==='p'){const P=PITCHES[p.k];pWhy(p.k,'you never answered',()=>mor(A,-pMorCut(A,(P?P.no:2)*3)));pNote(notes,`📨 ${A.name} never heard back about their idea and took it as a no.`)}}
 S.trials=S.trials.filter(t=>{const P=PITCHES[t.k];if(!P)return false;if(t.k==='partner'&&!pTeamOf(t.a,t.b))return false;if(!pOwn(t.a)||(t.b&&!pOwn(t.b))){if(t.k==='partner'){const tm=pTeamOf(t.a,t.b);if(tm)S.teams=S.teams.filter(x=>x!==tm)}return false}
  if(AW()>t.end){const good=t.goal==='rest'||t.goal==='avoid';pNote(notes,good?pWhy(t.k,'promise kept',()=>P.ok(t)):pWhy(t.k,'promise broken',()=>pBroken(t)));if(!good&&typeof ripple==='function')ripple(S.w[t.a]);return false}return true});
 if(!S.pitch&&S.week>=2&&S.week<SEASON&&AW()-(S.pitchLast||0)>=1&&Math.random()<pPitchP())pitchGen()}
/* v153: a pitch can come any week — about every two weeks, more often when people are unhappy */
function pPitchP(){const up=ownList('p').filter(w=>w.mor<55).length;return Math.min(.9,.45+up*.06)}
function pitchGen(){const r=pPool();if(r.length<4)return;const keys=Object.keys(PITCHES);
 for(let n=0;n<6;n++){const ok=keys.filter(k=>!(S.pitchK||[]).slice(-2).includes(k)&&pw(k,r)>0);if(!ok.length)return;const k=wpick(ok,k=>pw(k,r));const c=PITCHES[k].pick(r);if(!c)continue;
  S.pitch=Object.assign({k,w:AW()},c);S.pitchLast=AW();S.pitchBy=S.pitchBy||{};S.pitchBy[c.a]=AW();S.pitchK=(S.pitchK||[]).concat([k]).slice(-4);return}}
/* ---- answering ---- */
function pitchChoices(p){const P=PITCHES[p.k],x=pCtx(p);const A=x.A;const cut=pMorCut(A,P.no*3);
 return [{k:'go',d:P.go.d(x),cost:P.go.cost?P.go.cost():0},{k:'no',d:`${A.name} loses ${cut} morale${A.mor>=75?' (they\'re happy enough to shrug it off)':A.mor<40?' (they\'re already unhappy, so it stings)':''}.`}]}
function pitchStart(p,spec){const len=spec.len||PITCH_LEN;const t=Object.assign({k:p.k,a:p.a,b:p.b||null,start:AW(),end:AW()+len-1,have:0,al:S.w[p.a].al},spec);S.trials=(S.trials||[]).concat([t]);if(t.goal==='title'&&typeof tpSync==='function')tpSync([]);return t}
function pitchChoose(k){if(typeof mpLocked==='function'&&mpLocked())return;const p=S.pitch;if(!p||!PITCHES[p.k])return closeModal();const P=PITCHES[p.k];const x=pCtx(p);if(!x.A||x.A.own!=='p'){S.pitch=null;save();return closeModal()}
 let txt='';x.prevT=x.A.turnW;const hd=P.head(x);/* before the answer changes their name or side */
 if(k==='try'){const sp=P.try.start(x);sp.prevT=x.prevT;const t=pitchStart(p,sp);pWhy(p.k,'you gave it a try',()=>mor(x.A,4));txt=`${PCH.try.i} Trial on: ${x.A.name} has ${t.end-t.start+1} week${t.end>t.start?'s':''} — the goal is ${t.txt}. Track it on the Book screen's checklist.`}
 else if(k==='go'){if(P.go.cost&&S.money.p<P.go.cost()){toast('Not enough money for that.');return}
  if(P.go.start){const sp=P.go.start(x);const t=pitchStart(p,sp);pWhy(p.k,'you said go for it',()=>mor(x.A,10));txt=`${PCH.go.i} Promise made: ${t.txt}. ${x.A.name} is fired up — don't let them down.`}else txt=`${PCH.go.i} ${pWhy(p.k,'you said go for it',()=>P.go.fx(x))}`}
 else{const cut=pMorCut(x.A,P.no*3);pWhy(p.k,'you said not right now',()=>mor(x.A,-cut));txt=`${PCH.no.i} You tell ${x.A.name} not right now. They understand — mostly (−${cut} morale).`}
 S.pitch=null;S.pitchNews=(S.pitchNews||[]).concat([{w:AW(),t:txt}]).slice(-12);save();render();
 openModal(`<div class="h mhd">${esc(hd)}</div>${window.picRow?picRow(p.a,p.b):''}<div class="outcome ok">${esc(txt)}</div><button class="btn" onclick="openBrief()">Back to work</button>`)}
function openPitch(){const p=S.pitch;if(!p||!PITCHES[p.k])return;const P=PITCHES[p.k],x=pCtx(p);if(!x.A||x.A.own!=='p'||(p.b&&!x.B)){S.pitch=null;save();return}
 const said=P.text(x);const line=said[(p.v!=null?p.v:(p.v=RI(0,said.length-1)))%said.length];
 openModal(`<div class="muted"><span class="live-tag" style="background:var(--gold);color:#111">PITCH</span>${esc(P.cat)} · expires after this week</div><div class="h mhd mt">${esc(P.head(x))}</div><div class="duo" style="align-items:center">${face(x.A)}${x.B?face(x.B):''}</div><p class="scene">${p.k==='wacky'?line:esc(line)}</p>
 <div class="muted tiny" style="margin-bottom:8px">${esc(x.A.name)} · morale ${Math.round(x.A.mor)} · POP ${Math.round(x.A.pop)} · ${x.A.al==='f'?'Face':'Heel'}</div>
 ${pitchChoices(p).map((c,i)=>`<button class="choice" ${c.cost&&S.money.p<c.cost?'disabled':''} onclick="pitchChoose('${c.k}')"><span class="key"><span>${'ABC'[i]}</span></span><div>${PCH[c.k].i} ${PCH[c.k].n}</div><div class="muted tiny">${esc(c.d)}</div></button>`).join('')}
 <button class="btn ghost" onclick="openBrief()">Decide later</button>`)}
/* ---- trial progress, called after every segment airs ---- */
function pitchSeg(seg,notes0){const ids=seg.sides.flat().filter(Boolean);ids.forEach(id=>{const w=S.w[id];if(!w)return;if(w.lpr==null||seg.kind==='promo')w.lpr=AW()});const l=S.trials;if(!l||!l.length)return;
 const notes={push:t=>{notes0.push(t);S.pitchNews=(S.pitchNews||[]).concat([{w:AW(),t}]).slice(-12)}};
 S.trials=l.filter(t=>{if(!ids.includes(t.a))return true;const P=PITCHES[t.k];if(!P||!pOwn(t.a))return true;
  const side=s=>seg.sides.findIndex(x=>x.includes(s));let hit=false;
  if(t.goal==='seg')hit=seg.stars>=(t.min?t.min+MB_SHIFT:0)&&(!t.kind||t.kind===seg.kind)&&(t.kind!=='promo'||seg.absent!==t.a);
  else if(t.goal==='pair')hit=!!t.b&&ids.includes(t.b);
  else if(t.goal==='team')hit=seg.kind==='match'&&!!t.b&&side(t.a)===side(t.b)&&seg.stars>=(t.min?t.min+MB_SHIFT:0);
  else if(t.goal==='wins')hit=seg.kind==='match'&&seg.won&&seg.won.includes(t.a);
  else if(t.goal==='me')hit=seg.kind==='match'&&seg.pos==='me';
  else if(t.goal==='title')hit=seg.kind==='match'&&seg.title===t.title;
  else if(t.goal==='ppv')hit=!!(typeof curShow==='function'&&curShow()&&curShow().ppv);
  else if(t.goal==='vs')hit=seg.kind==='match'&&!!t.b&&ids.includes(t.b)&&side(t.a)!==side(t.b);
  else if(t.goal==='rest'){if(seg.kind!=='match')return true;notes.push(pWhy(t.k,'promise broken',()=>P.fail(t)));return false}
  else if(t.goal==='avoid'){if(t.b&&ids.includes(t.b)){notes.push(pWhy(t.k,'promise broken',()=>P.fail(t)));return false}return true}
  if(t.k==='turn'&&S.w[t.a].al!==t.al)return false;
  if(hit){
   t.have=(t.have||0)+1;
   if(t.have>=t.need){
    notes.push(pWhy(t.k,'promise kept',()=>P.ok(t)));
    deliverFans('p','pitch',S.w[t.a],notes0);
    return false;
   }
  }
  return true;
 });
}
/* ---- briefing sections ---- */
function pitchBrief(){const sec=[];const p=S.pitch;
 if(p&&PITCHES[p.k]&&pOwn(p.a)&&(!p.b||S.w[p.b])){const P=PITCHES[p.k],x=pCtx(p);sec.push({rep:1,i:'📨',t:'A pitch for you',tag:'New',rows:[`<div class="brow pitchrow" onclick="openPitch()"><span>${face(x.A)}</span><span><b>${esc(P.head(x))}</b><br><span class="muted tiny">${esc(P.cat)} · answer this week or they'll take it as a no</span></span><span class="gold">›</span></div>`]})}
 const tl=(S.trials||[]).filter(t=>PITCHES[t.k]&&pOwn(t.a)&&(!t.b||S.w[t.b]));
 if(tl.length)sec.push({rep:1,i:'🧪',t:'Trials and promises',rows:tl.map(t=>{const A=S.w[t.a],B=t.b&&S.w[t.b];const left=t.end-AW()+1;const P=PITCHES[t.k];
   const prog=t.goal==='rest'||t.goal==='avoid'?'':` · <b>${t.have||0}/${t.need}</b>`;
   return `<div class="brow"><b>${esc(P.head(pCtx(t)))}</b><br><span class="muted tiny">Goal: ${esc(t.txt)}${prog} · ${left<=1?'<b class="bad">last week</b>':`${left} weeks left`}${t.big?' · 🚀 you promised':''}</span></div>`})});
 const nw=(S.pitchNews||[]).filter(n=>AW()-n.w<=1&&n.w<AW());
 if(nw.length)sec.push({i:'📬',t:'Last week: how your calls turned out',rows:nw.map(n=>`<div class="brow tiny">${esc(n.t)}</div>`)});
 return sec}
