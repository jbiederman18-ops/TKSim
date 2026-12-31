/* Tony Khan Simulator — Feud directions (v759).
   A feud can't become a blood feud (FTIER[2], 🔥75) until it has a direction: what the two are fighting over (FD_DIRS, or
   the GM's own words) and the one way it can end:
     - a match made for it (FD_STIPS, added to STIPS with fd:1 — bookable only between that pair, fdStipOk), or
     - for a direction in the GM's own words, that or an outcome: the loser turns, the loser is written off TV for FD_OFF weeks, or a title changes hands.
   Without a direction the heat stops at FD_CAP (fdCap, called from bumpHeat and applyEv). With one, nothing else blows the
   feud off (fdLock, read by applyMatch's feud loop); a decisive finish (clean or upset) that meets the ending settles it
   (fdSettle, an applyMatch step). Feuds that were already blood feuds before this existed keep the old rules.
   S.fs[pair].dir = {a,b: who did what to whom, i: FD_DIRS index (-1 = the GM's own words in t), r: the ending's key,
                     w: the week it was picked, rv: the week a show announced it, auto: picked by the rival}
   The first show that books either of them announces it: the sentence plays under that segment's banner in the reveal (fdEvHtml, read by
   matchcard.js's mcNote) on every GM's screen, and it goes on the Dirtsheet. The offline rival (and pairs no GM owns) pick their
   own, always an ending match, and the rival books it on PPVs (autoBook step).
   Loaded after the main script. */
'use strict';
(function(){
const FD_AT=FTIER[2][0],FD_CAP=FD_AT-1,FD_ASK=60,FD_OFF=3,FD_N=3;
Object.assign(window,{FD_AT,FD_CAP,FD_ASK,FD_OFF});

/* the matches a direction can end in: only bookable between the two it was made for */
const FD_STIPS={
 bday:{n:'Birthday Brawl',i:'🎂',b:{sh:5,br:3},d:'Party hats, streamers and a sheet cake that won\'t survive the night.'},
 bake:{n:'Bake-Off Brawl',i:'🍌',b:{sh:4,br:3,te:1},d:'Two ovens, one ring and flour everywhere.'},
 play:{n:'Battle for Timmy\'s Soul',i:'🧒',b:{sh:5,br:2,te:1},d:'Timmy sits ringside with a juice box. Whoever wins raises him.'},
 band:{n:'Battle of the Bands',i:'🎸',b:{sh:6,br:2},d:'Amps on the apron and a drum kit waiting to be thrown.'},
 lumber:{n:'Flannel Lumberjack Match',i:'🐻',b:{pw:5,br:4},d:'Burly men in flannel around the ring throw anyone who leaves it back in.'},
 storm:{n:'Storm Chaser Match',i:'🌪️',b:{br:4,pw:3,sh:2},d:'Wind machines, rain from the rafters and a weather map behind the ring.'},
 prom:{n:'Prom Fight',i:'👑',b:{sh:5,te:2,fl:1},d:'Tuxedos, a punch bowl and a crown for whoever is left standing.'},
 scaff:{n:'Scaffold Match',i:'🏗',b:{fl:5,sh:3,pw:-1},d:'Twenty feet up on a scaffold. Send them off it to win.'},
 makeover:{n:'Home Makeover Match',i:'🛋️',b:{sh:4,br:4},d:'A living room built around the ring, and everything in it breaks.'},
 dance:{n:'Dance-Off',i:'🕺',b:{sh:6,fl:2},d:'A dance-off first, then a fight.'},
 spag:{n:'Spaghetti Mayhem',i:'🍝',b:{br:4,sh:4,fl:1},d:'A ring full of noodles and sauce. Nobody keeps their footing.'},
 brawl:{n:'Parking Lot Brawl',i:'👊',b:{br:7,pw:3,te:-2},d:'Out in the parking lot, between the cars.'},
 duel:{n:'The Duel',i:'🤠',b:{te:4,sh:4,br:1},d:'Back to back, ten paces, then all bets are off.'},
 beat:{n:'Playground Beatdown',i:'🛝',b:{br:5,fl:3,sh:1},d:'Swings, a slide and one very suspicious teeter-totter.'},
 delete:{n:'Fight for the Right of Deletion',i:'🗑️',b:{te:4,sh:3,br:2},d:'The listicle hangs above the ring. Whoever wins decides if it stays up.'},
 peak:{n:'Race to the Peak',i:'🏔️',b:{fl:4,pw:3,sh:2},d:'A climbing wall over the ring and a flag at the top. Plant it to win.'},
 pole:{n:'Anthony on a Pole Match',i:'🧺',b:{sh:5,fl:3},d:'Anthony waits in his carrier atop a pole in the corner. Whoever brings him down takes him home.'},
 music:{n:'Music Mayhem',i:'🎷',b:{sh:5,br:3,te:1},d:'Instruments in every corner, and every one of them is a weapon.'},
 library:{n:'Rumble at the Library',i:'📚',b:{br:4,te:3,sh:2},d:'Tall shelves, heavy encyclopedias and a globe nobody can agree on.'},
 jail:{n:'Loser Goes Back to Jail Match',i:'🚔',b:{br:4,sh:4},d:'A jail cell at ringside. The loser spends the night in it.'},
 jerry:{n:'Justice for Jerry Match',i:'🪦',b:{br:5,sh:4},d:'A framed photo of Jerry Partridge watches from ringside. Ten bells first, then a fight.'},
 knob:{n:'Doorknob Death',i:'🚪',b:{br:6,pw:3},d:'Locked doors all around the ring and a sack full of doorknobs to swing.'},
 tattoo:{n:'Tattoo Gun Ladder Match',i:'🪜',b:{fl:5,br:3,pw:-1},d:'A tattoo gun hangs above the ring. Whoever climbs up and grabs it gets to use it.'},
 court:{n:'Divorce Court Clash',i:'⚖️',b:{sh:5,te:3,br:1},d:'A judge at ringside, a gavel within reach and everything split down the middle.'}};
Object.entries(FD_STIPS).forEach(([k,s])=>{STIPS[k]=Object.assign({g:'feud',fd:1,inj:1.3,f:6,c:10,hb:5},s);STIP_COST[k]=STIPS[k].c});
['scaff','peak','pole','tattoo'].forEach(k=>{FIN_NOPIN.add(k);FIN_NOTAP.add(k)});

/* the directions: {A} did it to {B}. r: the FD_STIPS match that ends it;
   wa / wb: the blowoff line when A / B wins (a direction in the GM's own words uses fdLast's plain one);
   own(A,B): the ending is a match named for the pair (an fdx_ entry, like a write-in), with its icon oi and line od. New ones go on the end: saves keep a direction by its index */
const FD_DIRS=[
 {t:'{A} threw {B} a birthday bash, but forgot {B} is a Jehovah\'s Witness.',r:'bday',
  wa:'{A} wins, so {B} is getting a party every year, like it or not.',
  wb:'{B} put {A} face-first through the sheet cake, and nobody is ever singing to {B:them} again.'},
 {t:'{A} ate {B}\'s last slice of banana bread.',r:'bake',
  wa:'{A} beat {B} and ate the new loaf too.',
  wb:'{B} won back {B:their} honor and a fresh loaf, and {A} doesn\'t get a slice.'},
 {t:'{A} secretly raised {B}\'s child to be a bit of a rascal.',r:'play',
  wa:'{A} keeps Timmy, who celebrated by kicking {B} in the shin.',
  wb:'{B} gets {B:their} kid back, and Timmy is grounded until college.'},
 {t:'{A} freed {B} from jail, but {B} was having a nice time in there.',r:'jail',
  wa:'{A} sent {B} back to jail for the night, and {B} had a lovely time.',
  wb:'{B} got {A} locked up for the night. {A} admits the pudding was excellent.'},
 {t:'{A}\'s garage band covered {B}\'s song without asking.',r:'band',
  wa:'{A}\'s garage band closed the show with {B}\'s song, and it\'s the better version.',
  wb:'{B} smashed the last guitar, and {A}\'s garage band has broken up over creative differences.'},
 {t:'{B} carried {A} to the top of Mount Everest after {A:they} passed out, and now {A} is convinced {B} was trying to steal {A:their} mountaineering glory.',r:'peak',
  wa:'{A} planted the flag, and nobody had to carry {A:them} this time.',
  wb:'{B} planted the flag, then carried {A} back down the mountain. Again.'},
 {t:'{A} called {B} a twink, but {B} identifies more as a bear.',r:'lumber',
  wa:'The flannel has spoken: {A} won, and {B} is a twink until further notice.',
  wb:'{B} mauled {A}, and nobody will ever question that {B} is a bear again.'},
 {t:'{A}\'s shockingly accurate weather predictions on TikTok are making licensed meteorologist {B} look bad by comparison.',r:'storm',
  wa:'{A} called it: a 100% chance of {B} losing. That license is going in the shredder.',
  wb:'{B} made landfall on {A}, who never saw it coming. Always trust a licensed meteorologist.'},
 {t:'{A} and {B} went to the same high school, and {A} won\'t stop bringing up how badly {B} embarrassed {B:themself} at prom.',r:'prom',
  wa:'{A} took the crown, and now has a second embarrassing night of {B}\'s to bring up forever.',
  wb:'{B} is finally prom royalty, and {A} is the one going home covered in punch.'},
 {t:'{A} bought {B} skydiving lessons for {B:their} anniversary, knowing {B:they\'re} scared of heights.',r:'scaff',
  wa:'{A} threw {B} off the scaffold, and is already shopping for {B}\'s next anniversary.',
  wb:'{B} conquered {B:their} fear of heights by throwing {A} off one.'},
 {t:'Word got back to {B} that {A} called {B:their} interior design choices "cheugy" after a dinner party.',r:'makeover',
  wa:'{A} won, and {B}\'s "Live, Laugh, Love" sign did not survive.',
  wb:'{B} put {A} through the coffee table, and it really tied the room together.'},
 {t:'{A}\'s "mating dance" at the bar toward {B}\'s partner was a little much.',r:'dance',
  wa:'{A} won with the mating dance, and {B}\'s partner is clapping a little too hard.',
  wb:'{B} shut the mating dance down for good. {A} is banned from the bar and the dance floor.'},
 {t:'{A} was really just feeling like kicking {B}\'s ass.',r:'brawl',
  wa:'{A} felt like kicking {B}\'s ass, and then {A} kicked {B}\'s ass.',
  wb:'{A} felt like kicking {B}\'s ass, but {B} did all the ass-kicking.'},
 {t:'{A} slurped down the whole noodle when trying to Lady and the Tramp it with {B}.',r:'spag',
  wa:'{A} buried {B} in pasta and slurped down the last noodle, too.',
  wb:'{B} beat {A} and finally got a whole noodle of {B:their} own. It was not shared.'},
 {t:'{A} shot {B} with a gun and isn\'t sorry about it.',r:'duel',
  wa:'{A} won the duel and still isn\'t sorry about it.',
  wb:'{B} got even at ten paces, and now {A} is a little bit sorry.'},
 {t:'{A} went so hard on the teeter-totter that it sent {B} off the chair, and {B} will not be convinced it was an accident.',r:'beat',
  wa:'{A} launched {B} off the teeter-totter again, and that one was definitely not an accident.',
  wb:'{B} sent {A} flying off the teeter-totter and swears it was an accident.'},
 {t:'{A} put {B} at the top of a rather unflattering Buzzfeed listicle.',r:'delete',
  wa:'{A} won, so the listicle stays up, with tonight added as a bonus entry about {B}.',
  wb:'{B} deleted the listicle, and most of {A}.'},
 {t:'{A} hired {B} to watch {A:their} dog, Anthony, over the holidays, and {B} fell in love with the dog and won\'t give him up.',r:'pole',
  wa:'{A} brought Anthony down and is taking him home. {B} gets him on weekends.',
  wb:'{B} brought Anthony down and is keeping him. {A} gets a holiday card with a paw print.'},
 {t:'{A} played a fleshy clarinet made from {B}\'s wife, and {B} took exception to that.',r:'music',
  wa:'{A} played {B} out of the building on the fleshy clarinet. Nobody enjoyed it.',
  wb:'{B} silenced the fleshy clarinet for good and is taking {B:their} wife home.'},
 {t:'{A} really, really, really, really, really doesn\'t like {B}.',own:(A,B)=>`Kill ${B.name} Deathmatch`,oi:'🔪',od:'Barbed wire, thumbtacks and a lot of pent-up feelings.',
  wa:'{A} won, and still really, really, really doesn\'t like {B}.',
  wb:'{B} survived the match named after killing {B:them}. {A} really, really doesn\'t like that.'},
 {t:'{A}\'s souped-up monster truck guzzles gas and flies right in the face of {B}\'s environmentalist movement.',r:'brawl',
  wa:'{A} beat {B}, then parked the monster truck on {B}\'s hybrid and left the engine running.',
  wb:'{B} beat {A} and is turning the monster truck into a community garden.'},
 {t:'{B} has finally had enough of arguing with {A} about whether the earth is flat.',r:'library',
  wa:'{A} won, so for tonight the earth is whatever shape {A} says it is.',
  wb:'{B} ended the argument by hitting {A} with the globe.'},
 {t:'{A} went too far by mocking the death of {B}\'s beloved manager, Jerry Partridge. It\'s up to {B} to avenge Jerry\'s name.',r:'jerry',
  wa:'{A} won, and there\'s no justice for Jerry tonight.',
  wb:'{B} got justice for Jerry. Rest easy, Jerry Partridge.'},
 {t:'{A} removed all the doorknobs from {B}\'s house, trapping {B:them} inside for weeks.',r:'knob',
  wa:'{A} won and left with every doorknob in the arena. {B} could be in there for weeks.',
  wb:'{B} beat {A} with a sack of doorknobs, and every door in {B:their} house opens again.'},
 {t:'{A} getting a new tattoo that reads "I hate {B}" was all the evidence {B} needed that their friendship really was over.',r:'tattoo',
  wa:'{A} grabbed the tattoo gun and added a second line: "And I beat {B}, too."',
  wb:'{B} grabbed the tattoo gun, and {A}\'s tattoo now reads "I hate losing to {B}."'},
 {t:'{B} bears a shocking resemblance to {A}\'s ex-spouse, and {A} is going to take out years of hurt from that relationship on {B}.',r:'court',
  wa:'The court rules for {A}, who gets the house, the boat and some closure. {B} never even met the ex.',
  wb:'Case dismissed: {B} won, and {A} owes {B:them} alimony.'}];
window.FD_DIRS=FD_DIRS;window.FD_STIPS=FD_STIPS;
/* a match the GM names for a write-in direction: its own STIPS entry (fdx_<pair>), at a set price, re-made from S.fs on load */
const FD_OWN_C=20,FD_OWN_B={sh:3,br:3,pw:1,fl:1,te:1};window.FD_OWN_C=FD_OWN_C;
const ownKey=k=>'fdx_'+String(k).replace(/[^A-Za-z0-9]/g,'_');
function fdReg(st){st=st||S;if(!st||!st.fs)return;for(const k in st.fs){const d=st.fs[k]&&st.fs[k].dir;
 /* a feud saved when its direction ended another way (a heel turn, written off TV) takes the match it ends in now */
 const D=d&&d.i>=0&&FD_DIRS[d.i];if(D&&D.r&&d.r!==D.r)d.r=D.r;
 if(!d||!/^fdx_/.test(d.r||'')||!d.sn)continue;
 if(!STIPS[d.r]||STIPS[d.r].n!==d.sn){STIPS[d.r]={n:d.sn,i:d.si||'✍️',g:'feud',fd:1,own:1,inj:1.3,f:6,c:FD_OWN_C,hb:5,b:Object.assign({},FD_OWN_B),d:d.sd||'A match made for this feud.'};STIP_COST[d.r]=FD_OWN_C}}}
window.fdReg=fdReg;
/* a picked list direction as a stored one: own() ones get the pair's named match */
const fdDirOf=(i,x,y,k)=>{const D=FD_DIRS[i];if(!D)return null;if(!D.own)return {a:x,b:y,i,r:D.r};return {a:x,b:y,i,r:ownKey(k),sn:D.own(W(x),W(y)).slice(0,40),si:D.oi,sd:D.od}};
const isM=r=>!!(FD_STIPS[r]||/^fdx_/.test(r||'')&&STIPS[r]);

const W=id=>S&&S.w&&S.w[id];
const fill=(t,a,b)=>{const A=W(a),B=W(b);return String(t||'').replace(/\{([AB]):([A-Za-z']+)\}/g,(m,k,wd)=>typeof aPr==='function'?aPr(k==='A'?A:B,wd):wd).replace(/\{A\}/g,A?A.name:'').replace(/\{B\}/g,B?B.name:'')};
const fdOf=k=>{const f=S&&S.fs&&S.fs[k];return f&&f.dir||null};
const side=(m,id)=>(m.sides||[]).findIndex(s=>s.includes(id));
const human=w=>!!w&&(ON()?!!w.own:w.own==='p');
const mineW=w=>!!w&&(w.own==='p'||ON()&&!!w.own);
const pairs=m=>{const ids=[...new Set((m.sides||[]).flat().filter(Boolean))],out=[];for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)out.push(key(ids[i],ids[j]));return out};
/* a title one of them holds and the other doesn't */
function titleHeld(a,b){const t=Object.values(S.titles||{}).find(t=>t.holders&&t.holders.length&&t.holders.includes(a)!==t.holders.includes(b));return t?{t,h:t.holders.includes(a)?a:b,o:t.holders.includes(a)?b:a}:null}
function fdLine(d){return d.i>=0&&FD_DIRS[d.i]?fill(FD_DIRS[d.i].t,d.a,d.b):String(d.t||'')}
/* the blowoff line: the direction's own for whoever won, or the plain one for a direction in the GM's own words */
function fdLast(d,wid){const D=d.i>=0&&FD_DIRS[d.i],t=D&&(wid===d.a?D.wa:D.wb);return t?fill(t,d.a,d.b):`${W(wid).name} gets the last word.`}
/* the ending in plain words: its icon, its name and exactly what has to happen */
function fdEnd(d){const A=W(d.a),B=W(d.b);if(!A||!B)return {i:'',n:'',d:''};const r=d.r,dec='clean or with an upset';
 if(isM(r)||/^fdx_/.test(r||'')){const n=d.sn||STIPS[r].n;return {i:STIPS[r]?STIPS[r].i:d.si||'✍️',n,d:`Only a ${n} ends it. Book ${A.name} vs ${B.name} in one (it opens up for these two only) and finish it ${dec}.`}}
 if(r==='turn'){const tw=w=>`${w.name} turns ${w.al==='f'?'heel':'face'}`;return {i:'🔄',n:'The loser turns',d:`Book ${A.name} vs ${B.name}. Whoever loses ${dec} turns: if ${A.name} loses, ${tw(A)}; if ${B.name} loses, ${tw(B)}. Then it's over.`}}
 if(r==='heel'){const tw=w=>w.al==='f'?`${w.name} turns heel`:`${w.name}, already a heel, just gets nastier`;return {i:'😈',n:'Heel turn',d:`Book ${A.name} vs ${B.name}. Whoever loses ${dec} turns heel: if ${A.name} loses, ${tw(A)}; if ${B.name} loses, ${tw(B)}. Then it's over.`}}
 if(r==='off')return {i:'🚑',n:'The loser is written off TV',d:`Book ${A.name} vs ${B.name}. Whoever loses ${dec} is written off TV for ${FD_OFF} weeks, and the feud is over.`};
 if(r==='title'){const th=titleHeld(d.a,d.b);return {i:'🏆',n:'A title changes hands',d:th?`Book ${A.name} vs ${B.name} with the ${th.t.n} title on the line. If ${W(th.o).name} wins it ${dec}, the feud is over.`:`One of them has to win a title from the other, ${dec}. Neither holds one right now.`}}
 return {i:'',n:'',d:''}}
/* the endings you can give a direction in your own words */
function fdEndKeys(a,b){const A=W(a),B=W(b);return Object.keys(FD_STIPS).concat(['turn'],A&&B&&(A.al==='f'||B.al==='f')?['heel']:[],['off'],titleHeld(a,b)?['title']:[])}
window.fdOf=fdOf;window.fdLine=fdLine;window.fdLast=fdLast;window.fdEnd=fdEnd;window.fdEndKeys=fdEndKeys;

/* ---------- the rules ---------- */
/* heat that would make it a blood feud stops just short of it until the feud has a direction */
const CAP_SAID={};
/* the reveal says a feud is ready to be unleashed (once a show) when it first reaches FD_ASK, or when it hits the cap */
const fdRdyNote=(k,notes,cap)=>{if(!notes||CAP_SAID[k]===AW()||(S.fs&&S.fs[k]&&S.fs[k].dirNo))return;const [a,b]=k.split('|');const A=W(a),B=W(b);if(!A||!B||!(mineW(A)||mineW(B)))return;
 CAP_SAID[k]=AW();notes.push(`🩸 Blood feud ready to be unleashed: ${A.name} vs ${B.name}${cap?". It can't get any hotter until you give it a direction":''}`)};
window.fdCap=function(k,before,h,notes){if(fdOf(k)||before>=FD_AT)return h;
 if(h<FD_AT){if(before<FD_ASK&&h>=FD_ASK)fdRdyNote(k,notes,0);return h}
 fdRdyNote(k,notes,1);return Math.min(h,FD_CAP)};
/* where fdCap would stop the heat, without announcing anything (for previews) */
window.fdPeek=(k,before,h)=>fdOf(k)||before>=FD_AT||h<FD_AT?h:Math.min(h,FD_CAP);
/* does this match meet the ending? A decisive finish, the two on opposite sides, one of them winning, and the ending itself */
function fdMet(d,m,fin,win,th){if(!m||!m.sides||m.nc||(fin!=='clean'&&fin!=='upset'))return false;
 const sa=side(m,d.a),sb=side(m,d.b);if(sa<0||sb<0||sa===sb)return false;const wa=win.includes(d.a),wb=win.includes(d.b);if(wa===wb)return false;
 if(isM(d.r))return stipKey(m)===d.r;if(d.r==='turn'||d.r==='heel'||d.r==='off')return true;
 if(d.r==='title'){const t=m.title&&S.titles[m.title];if(!t)return false;return (th||t.holders).includes(wa?d.b:d.a)}
 return false}
/* applyMatch's feud loop: 0 = no direction (the usual rules), 1 = it has one and this isn't the ending (heat only), 2 = the ending (fdSettle ends it) */
window.fdLock=function(k,m,fin,win){const d=fdOf(k);if(!d)return 0;return fdMet(d,m,fin,win)?2:1};
/* a feud's ending match can only be booked between those two */
window.fdStipOk=function(k,m){if(k&&typeof k==='object')k=Object.keys(STIPS).find(x=>STIPS[x]===k);if(!m||!m.sides||!S||!S.fs)return false;
 return !!fdStipPair(k,m)};
/* the two whose feud that ending match is for, if they're across from each other in it */
window.fdStipPair=function(k,m){for(const p of pairs(m)){const d=fdOf(p);if(d&&d.r===k&&side(m,d.a)!==side(m,d.b))return [d.a,d.b]}return null};
function fdSettle(m,ctx,notes,th){if(!m||!m.sides||!S.fs)return;const fin=m.nc?'clean':finOf(m);const win=m.nc?[]:(m.sides[m.winner]||[]);
 pairs(m).forEach(k=>{const d=fdOf(k);if(!d||!fdMet(d,m,fin,win,th))return;const wid=win.includes(d.a)?d.a:d.b,lid=wid===d.a?d.b:d.a;const Wi=W(wid),Lo=W(lid);if(!Wi||!Lo)return;
  if(d.r==='title'){const t=S.titles[m.title];if(!t||!t.holders.includes(wid))return}
  const E=fdEnd(d),ppv=!!ctx.ppv,show=ctx.name||(ppv?'the PPV':'TV');
  [Wi,Lo].forEach(w=>w.mor=clamp(w.mor+(ppv?6:5),0,100));Wi.pop=clamp(Wi.pop+(ppv?2:1.5),1,100);
  let x='';
  if(d.r==='heel'){if(Lo.al==='f'){if(typeof pTurn==='function')pTurn(Lo);else{alTurn(Lo,'h');Lo.turnW=AW()}x=` ${Lo.name} has turned heel.`}else x=` ${Lo.name} only gets nastier.`}
  if(d.r==='turn'){if(typeof pTurn==='function')pTurn(Lo);else{alTurn(Lo,Lo.al==='f'?'h':'f');Lo.turnW=AW()}x=` ${Lo.name} has turned ${Lo.al==='f'?'face':'heel'}.`}
  if(d.r==='off'){Lo.inj=Math.max(Lo.inj||0,FD_OFF);Lo.away=true;x=` ${Lo.name} is written off TV for ${FD_OFF} weeks.`}
  const last=fdLast(d,wid);
  const n=`💥 Feud settled on ${show}: ${Wi.name} vs ${Lo.name}${isM(d.r)?` ended in ${/^The /.test(E.n)?E.n:'the '+E.n}`:` — ${E.n.toLowerCase()}`}. ${last}${x} The feud is over.`;
  notes.push(n);news(n);fhLog(d.a,d.b,{n:`Settled on ${show}: ${E.n}`});
  /* the night it ends, the ending is no secret: it plays in its own box under this segment's banner */
  S.fdEv=(S.fdEv||[]).filter(e=>AW()-e.w<=1);S.fdEv.push({w:AW(),t:n,end:1,s:fdLine(d),e:`${E.i} ${E.n}`,x:last+x});endFeud(k,`Settled on ${show} (${E.n}) — ${last}`,'💥')})}
hookStep('render','feuddir.js: named matches',{before(){try{fdReg()}catch(e){}}});
hookStep('airPair','feuddir.js: named matches',{before(){try{fdReg()}catch(e){}}});
hookStep('feudInit','feuddir.js: named matches',{after(c,r,st){try{fdReg(st)}catch(e){}}});
hookStep('applyMatch','feuddir.js: endings',{before(c,m){c.th=m&&m.title&&S.titles[m.title]?S.titles[m.title].holders.slice():null},
 after(c,r,m,res,ctx,notes){try{fdSettle(m,ctx||{},notes||[],c.th)}catch(e){console.warn('feud ending',e)}}});

/* ---------- picking one ---------- */
/* directions another feud is using right now aren't offered again while enough others are left */
function fdUsed(){const u=new Set();for(const k in (S.fs||{})){const d=S.fs[k]&&S.fs[k].dir;if(d&&d.i>=0)u.add(d.i)}return u}
function fdOpts(k){const r=seeded(String(S.seed||0)+'|fd|'+k+'|'+AW());const u=fdUsed();let ix=FD_DIRS.map((_,i)=>i);if(ix.length-[...u].filter(i=>ix.includes(i)).length>=FD_N)ix=ix.filter(i=>!u.has(i));for(let i=ix.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[ix[i],ix[j]]=[ix[j],ix[i]]}return ix.slice(0,FD_N)}
window.fdOpts=fdOpts;let FDV=null;
window.fdOpen=function(a,b,sw){if(!S)return;const k=key(a,b);const f=S.fs&&S.fs[k];const A0=W(a),B0=W(b);if(!A0||!B0||!f||!heatOf(a,b))return toast('That feud is already over.');
 if(fdOf(k))return openFeud(a,b);
 if(sw==null)sw=A0.al==='f'&&B0.al==='h'?true:A0.al===B0.al?seeded(String(S.seed||0)+'|fdr|'+k)()<.5:false;
 const x=sw?b:a,y=sw?a:b,X=W(x),Y=W(y);FDV={k,a,b,x,y,sw};
 const row=i=>{const D=FD_DIRS[i];const E=fdEnd(fdDirOf(i,x,y,k));return `<div class="fdopt"><div class="fdsen">${esc(fill(D.t,x,y))}</div><div class="fdend"><small>${E.i} Ends with</small><b>${esc(E.n)}</b><div class="muted tiny">${esc(E.d)}</div></div><button class="btn mt" onclick="fdPick(${i})">Pick this</button></div>`};
 const ek=fdEndKeys(x,y);const e0={d:fdOwnTxt(X,Y)};
 openModal(`<div class="fdpick"><div class="fdph"><small>🩸 Unleash the blood feud</small><div class="fdpv"><span class="fdpw">${face(X)}<b>${esc(X.name)}</b></span><em>vs</em><span class="fdpw r"><b>${esc(Y.name)}</b>${face(Y)}</span></div><span class="fdph-h">🔥 ${Math.round(heatOf(a,b))}</span></div>
 <p class="muted fdpi">Pick what they're fighting over. It decides the <b>only</b> way the feud can end, and the first segment you book with either of them announces the story to everyone.</p>
 <button class="fdpsw" onclick="fdOpen('${a}','${b}',${!sw})">⇄ Swap who did it to whom</button>
 ${fdOpts(k).map(row).join('')}
 <div class="fdopt own"><div class="fdpk">✍️ Write your own</div><textarea id="fdTxt" class="mt" rows="2" maxlength="140" oninput="this.style.height='auto';this.style.height=this.scrollHeight+2+'px'" placeholder="${esc(X.name)} keyed ${esc(Y.name)}'s car."></textarea>
 <label class="mt">How it ends</label><select id="fdEnd" class="mt" onchange="fdEndShow()"><option value="own">✍️ Name your own match (${money(Math.round(FD_OWN_C*sizeF('p')))} to book)</option>${ek.map(r=>{const E=fdEnd({a:x,b:y,i:-1,r});return `<option value="${r}">${E.i} ${esc(E.n)}</option>`}).join('')}</select>
 <input id="fdSn" class="mt" maxlength="40" placeholder="Name the match, e.g. Car Wash Carnage">
 <div class="muted tiny mt" id="fdEndD">${esc(e0.d)}</div><button class="btn mt" onclick="fdPick(-1)">Pick this</button></div>
 <div class="row fdpno"><button class="btn ghost" onclick="closeModal()">Not yet</button><button class="btn ghost" onclick="fdNo('${a}','${b}')">No thanks</button></div></div>`)};
/* no thanks: it stays a full-blown feud (capped below a blood feud) and stops asking; its feud sheet can still set a direction */
window.fdNo=function(a,b){if(!S)return;if(typeof mpLocked==='function'&&mpLocked())return toast('Your card is locked in.');const f=S.fs&&S.fs[key(a,b)];const c=document.getElementById('fdclash');if(c)c.remove();if(!f)return;f.dirNo=AW();
 save();closeModal();if(typeof render==='function')render();toast('No blood feud. It stays a full-blown feud; set their direction from its feud sheet any time.')};
function fdOwnTxt(A,B){return `Only the match you name ends it. Booking it costs ${money(Math.round(FD_OWN_C*sizeF('p')))}. Book ${A.name} vs ${B.name} in it (it opens up for these two only) and finish it clean or with an upset.`}
window.fdEndShow=function(){const s=document.getElementById('fdEnd'),o=document.getElementById('fdEndD'),n=document.getElementById('fdSn');if(!s||!o||!FDV)return;const own=s.value==='own';if(n)n.hidden=!own;
 o.textContent=own?fdOwnTxt(W(FDV.x),W(FDV.y)):fdEnd({a:FDV.x,b:FDV.y,i:-1,r:s.value}).d};
window.fdPick=function(i){if(!FDV||!S)return;if(typeof mpLocked==='function'&&mpLocked())return toast('Your card is locked in.');const {k,x,y}=FDV;const f=S.fs&&S.fs[k];if(!f||f.dir){closeModal();return}
 let d;if(i>=0){d=fdDirOf(i,x,y,k);if(!d)return}
 else{const el=document.getElementById('fdTxt');const t=(el&&el.value||'').trim().replace(/\s+/g,' ').slice(0,140);if(t.length<6)return toast('Write what they\'re fighting over first.');
  let r=(document.getElementById('fdEnd')||{}).value;let sn='';
  if(r==='own'){const ne=document.getElementById('fdSn');sn=(ne&&ne.value||'').trim().replace(/\s+/g,' ').slice(0,40);if(sn.length<3)return toast('Name the match that ends it.');r=ownKey(k)}
  else if(!fdEndKeys(x,y).includes(r))return;d={a:x,b:y,i:-1,t:/[.!?"”]$/.test(t)?t:t+'.',r};if(sn)d.sn=sn}
 d.w=AW();f.dir=d;fdReg();fhLog(x,y,{ic:'🧭',n:'A direction: '+fdLine(d)});FDV=null;
 save();closeModal();if(typeof render==='function')render();toast('🩸 The blood feud is unleashed. Book either of them to announce it.')};

/* the rival (and pairs no GM owns) pick their own, always one that ends in a match they can book */
function fdAuto(){if(!S||!S.heat||!S.fs)return;const all=FD_DIRS.map((D,i)=>i).filter(i=>FD_STIPS[FD_DIRS[i].r]);
 for(const k in S.heat){if((S.heat[k]||0)<FD_ASK||!S.fs[k]||fdOf(k))continue;const [a,b]=k.split('|');const A=W(a),B=W(b);if(!A||!B||human(A)||human(B))continue;
  const sw=A.al==='f'&&B.al==='h'?true:A.al===B.al?Math.random()<.5:false;const u=fdUsed(),ok=all.filter(i=>!u.has(i));const i=pick(ok.length?ok:all);
  S.fs[k].dir={a:sw?b:a,b:sw?a:b,i,r:FD_DIRS[i].r,w:AW(),auto:1,rv:A.own||B.own?undefined:AW()}}}
hookStep('endWeek','feuddir.js: the rival picks',{after(){try{fdAuto()}catch(e){console.warn('feud directions',e)}}});
/* the rival books the ending on a PPV (or once the feud has gone stale) when the two already meet on its card */
hookStep('autoBook','feuddir.js: endings on the card',{after(c,card,brand,show){try{if(brand!=='ai'||ON()||!Array.isArray(card)||!show)return;
 card.forEach(sl=>{if(!sl||sl.k!=='match'||!sl.d||!sl.d.sides||sl.d.tour||SP_STIP[sl.d.type])return;const m=sl.d;
  for(const p of pairs(m)){const d=fdOf(p);if(!d||!isM(d.r)||side(m,d.a)===side(m,d.b))continue;if(!show.ppv&&!isStale(d.a,d.b))continue;m.stip=d.r;if(m.fin&&m.fin!=='clean'&&m.fin!=='upset')m.fin='clean';break}})}catch(e){console.warn('feud endings',e)}}});

/* ---------- announcing it ---------- */
/* the first show that books either of them announces it, under the banner of a segment with both of them (or one of them);
   a show without them says nothing yet */
function fdAnnounce(out){if(!out||!out.blocks||!S.fs)return;
 for(const k in S.fs){const d=S.fs[k]&&S.fs[k].dir;if(!d||d.rv)continue;const A=W(d.a),B=W(d.b);if(!A||!B){d.rv=AW();continue}
  const has=(s,id)=>(s.sd||[]).flat().includes(id);let bl=null,seg=null,two=false;
  for(const both of [true,false]){for(const b of out.blocks){if(!b.brand||b.brand==='x'||!b.segs||!(A.own===b.brand||B.own===b.brand))continue;
    const s=b.segs.find(s=>both?has(s,d.a)&&has(s,d.b):has(s,d.a)||has(s,d.b));if(s){bl=b;seg=s;two=both;break}}if(seg)break}
  if(!seg)continue;
  const E=fdEnd(d),line=fdLine(d),note=`📖 New storyline: ${line}`;
  seg.notes=(seg.notes||[]).concat([note]);
  S.fdEv=(S.fdEv||[]).filter(e=>AW()-e.w<=1);S.fdEv.push({w:AW(),t:note,s:line,v:two?'':`${A.name} vs ${B.name}`});
  /* the Wire tells everyone the story; how it ends stays with the GM who picked it */
  d.rv=AW();news(`📖 ${A.name} vs ${B.name}: ${line}`);if(bl.brand==='p'||ON())newsP(`🧭 Only you know how ${A.name} vs ${B.name} ends: ${E.i} ${E.n}.`,bl.brand)}}
hookStep('airPair','feuddir.js: storylines',{after(c,out){try{fdAnnounce(out)}catch(e){console.warn('feud storylines',e)}}});
window.fdEvOf=t=>(S&&S.fdEv||[]).find(e=>e.t===t)||null;
window.fdEvHtml=e=>e.end?`<div class="twarc fdst pay"><div class="twak">💥 The blood feud is over</div><div class="twah">${esc(e.s)}</div><div class="twaw">How it ended: <span class="twag">${esc(e.e)}</span>. ${esc(e.x||'')}</div></div>`:`<div class="twarc fdst"><div class="twak">🩸 A blood feud is born${e.v?` — ${esc(e.v)}`:''}</div><div class="twah">${esc(e.s)}</div></div>`;

/* ---------- on screen ---------- */
/* the feud sheet: the direction and its ending, or the button to pick one */
function fdFeudCard(a,b){const k=key(a,b);const box=document.querySelector('#modal .fdecs');if(!box)return;const A=W(a),B=W(b);const d=fdOf(k);const h=heatOf(a,b);
 const mine=A&&B&&(A.own==='p'||B.own==='p');let html='';
 if(d){const E=fdEnd(d);html=`<div class="card fdec go fddir"><div class="h small">🧭 The direction</div><div class="fdsen">${esc(fdLine(d))}</div><div class="fdend">${mine?`<b>${E.i} Ends with: ${esc(E.n)}</b><div class="muted tiny">${esc(E.d)} Nothing else ends it. Only you know this.</div>`:'<b>🔒 How it ends is their secret.</b>'}</div></div>`;
  const blow=box.querySelector('.fdec:not(.fddir)');if(blow&&/Blow it off/.test(blow.textContent))blow.remove();box.querySelectorAll('.fdec:not(.fddir)').forEach(c=>c.classList.add('fdwide'))}
 else if(h>=FEUD_PAY&&h<FD_AT&&mine){const no=S.fs[k]&&S.fs[k].dirNo;const hot=h>=FD_ASK&&!no;html=`<div class="card fdec ${hot?'go fdsim':''} fddir"><div class="h small">🩸 ${hot?'Unleash the blood feud':'Give it a direction'}</div><div class="muted tiny">${no?'You kept this one a feud. Change your mind any time: ':''}Pick what they're fighting over and the only way it ends. Until then it can't become a blood feud (🔥${FD_AT}).</div><button class="btn mt" onclick="${hot?`fdUnleash('${a}','${b}')`:`fdOpen('${a}','${b}')`}">${hot?'Unleash it':'Set their direction'}</button></div>`}
 if(html)box.insertAdjacentHTML('afterbegin',html)}
/* the feud's status line (booking screens, feud sheet): a directed feud ends only its own way */
hookStep('feudInfo','feuddir.js: the direction',{after(c,r,a,b){if(r)r.dk=key(a,b)}});
hookStep('feudTag','feuddir.js: the ending',{after(c,r,fi){const d=fi&&fi.dk&&fdOf(fi.dk);if(!d||fi.stale||!/^💥/.test(r||''))return;if(![d.a,d.b].some(id=>W(id)&&W(id).own==='p'))return '🔒 Ends their own way';const E=fdEnd(d);return `${E.i} Ends only with: ${E.n}`}});
hookStep('openFeud','feuddir.js: the direction',{after(c,r,a,b){try{fdFeudCard(a,b)}catch(e){console.warn(e)}}});

/* Tonight's to-do (attention.js calls this inside attnItems) */
window.fdAttn=function(add,x){if(!S||!S.heat||!S.fs)return;
 for(const k in S.heat){const h=S.heat[k]||0;const [a,b]=k.split('|');const A=W(a),B=W(b);if(!A||!B||!(A.own==='p'||B.own==='p')||!S.fs[k])continue;const d=fdOf(k);
  if(!d&&h>=FD_ASK&&h<FD_AT&&!S.fs[k].dirNo){const cap=h>=FD_CAP-.5;
   add({id:'fd'+k,g:'office',i:'🧭',h:`Unleash the blood feud: ${A.name} vs ${B.name}`,d:`Pick what they're fighting over and how it ends.${cap?' It can\'t get any hotter until you do.':` It can't become a blood feud (🔥${FD_AT}) until you do.`}`,s:['w',cap?'Stuck below a blood feud':'Undecided'],a:['Unleash it',`fdUnleash('${a}','${b}')`,1],gate:false,who:[a,b],where:null})}
  else if(d&&isM(d.r)&&x&&x.against){
   const sg=x.against(d.a,d.b);if(!sg)continue;
   const m=sg.d,stip=stipKey(m)===d.r,n=STIPS[d.r].n,canAir=matchCanAir(m);
   const settles=canAir&&fdMet(d,m,finOf(m),m.sides[m.winner]||[]);
   const status=settles?['ok','Ending booked']:!canAir?['w','Match unavailable']:!stip?['w','Ending stipulation missing']:['w','Booked result leaves the feud open'];
   add({id:'fde'+k,g:'chance',i:STIPS[d.r].i,h:`${A.name} vs ${B.name} · ${n}`,d:`The feud ends when one of them beats the other in the ${n} with a Clean finish or an Upset roll-up.`,s:status,a:settles?null:['Open it',`tcSeg(${sg.i})`],gate:false,who:[a,b],where:null});
  }
 }
};

/* ---------- unleashing it: the simmer, the clash ---------- */
/* your feuds ready for a direction, hottest first */
function fdReady(){if(!S||S.phase!=='season'||!S.heat||!S.fs)return [];const out=[];
 for(const k in S.heat){const h=S.heat[k]||0;if(h<FD_ASK||h>=FD_AT||!S.fs[k]||fdOf(k)||S.fs[k].dirNo)continue;const [a,b]=k.split('|');const A=W(a),B=W(b);if(!A||!B||A.own!=='p'&&B.own!=='p')continue;out.push({a,b,h})}
 return out.sort((x,y)=>y.h-x.h)}
window.fdReady=fdReady;
const unlRow=(f,big)=>{const A=W(f.a),B=W(f.b);return `<button class="fdunl${big?' big':''}" onclick="event.stopPropagation();event.preventDefault();fdUnleash('${f.a}','${f.b}')"><span class="fdunk">🩸 Unleash the Blood Feud</span><span class="fdunn">${esc(A.name)} <i>vs</i> ${esc(B.name)}</span><span class="fdunh">🔥 ${Math.round(f.h)}</span></button>`};
/* Book: the Your feuds box simmers, and opening it plays the clash */
hookStep('feudBoard','feuddir.js: ready to unleash',{after(c,r){const l=fdReady();if(!l.length||typeof r!=='string')return;
 return r.replace('<details class="card lrd fbd"','<details class="card lrd fbd fdsim"').replace('<summary>','<summary onclick="if(!this.parentNode.open&&window.fdBoardOpen)setTimeout(fdBoardOpen,80)">').replace('</summary>','</summary>'+l.map(f=>unlRow(f)).join(''))}});
let FD_SEEN=0;window.fdBoardOpen=function(){if(Date.now()-FD_SEEN<1500)return;const f=fdReady()[0];if(f)fdUnleash(f.a,f.b)};
/* Home: only while one is ready */
hookStep('homeView','feuddir.js: ready to unleash',{after(c,r){const l=fdReady();if(!l.length||typeof r!=='string')return;const box=`<div class="card fdsim fdhome">${l.slice(0,2).map(f=>unlRow(f,true)).join('')}</div>`;
 const i=r.indexOf('<!--home-mid-->');return i<0?box+r:r.slice(0,i)+box+r.slice(i)}});
/* the clash: their cards fly in from both sides and slam together, then the title stamps in */
window.fdUnleash=function(a,b){const A=W(a),B=W(b);if(!A||!B)return;FD_SEEN=Date.now();const old=document.getElementById('fdclash');if(old)old.remove();
 const red=matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;const cardOf=w=>typeof tcCard==='function'?tcCard(w,{noWear:true,nofg:true}):face(w);
 const el=document.createElement('div');el.id='fdclash';el.className='fdclash'+(red?' still':'');
 el.innerHTML=`<div class="fdcl-emb"></div><div class="fdcl-cards"><div class="fdcl-c l">${cardOf(A)}</div><div class="fdcl-x"></div><div class="fdcl-c r">${cardOf(B)}</div></div>
 <div class="fdcl-t"><small>Unleash the blood feud between</small><b>${esc(A.name)}</b><em>and</em><b>${esc(B.name)}</b></div>
 <div class="fdcl-go"><button class="btn" onclick="event.stopPropagation();fdClashGo()">Set their direction ▸</button><button class="btn ghost" onclick="event.stopPropagation();fdNo('${a}','${b}')">No thanks</button></div>`;
 el.onclick=()=>el.classList.add('done');el.dataset.a=a;el.dataset.b=b;document.body.appendChild(el);
 /* the impact sound lands with the cards (0.7s into the clash) */
 if(window.SFX&&SFX.play&&!red){SFX.play('overtop');setTimeout(()=>{const c=document.getElementById('fdclash');if(c&&!c.classList.contains('done'))SFX.play('door')},700)}};
window.fdClashGo=function(){const el=document.getElementById('fdclash');if(!el)return;
 const a=el.dataset.a,b=el.dataset.b;el.classList.add('out');setTimeout(()=>el.remove(),250);fdOpen(a,b)};
})();
