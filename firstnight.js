/* Tony Khan Simulator — Home for a brand-new GM (v857).
   A new career's Home grows with the GM instead of opening with everything at once.
   • Week 1, before the first show airs: "Your first night" — the show, the line at the door, a checklist (answer the door,
     crown a champion, fill the card, go live). Nothing else.
   • Each other Home card turns up in the week it starts to mean something (HOME_AT), with a "New" tag that week:
     the brand war, the Dirtsheet, the calendar and free agents once a show has aired; trades, scouting, ROH and teams a
     week later; the History book after the first PPV.
   Only a game's first season, solo or online (not training camp, which has its own Home, and not a challenge); everywhere else
   homeHas() is always true. homeView (index.html), companyCard (homeco.js) and homeHype (hype.js) ask homeHas().
   Loaded after homeco.js. */
'use strict';
/* the week each Home card first shows in a new career */
const HOME_AT={war:2,wire:2,cal:2,fa:2,scout:3,teams:3,trades:3,hist:5};
function homeEarly(){if(typeof S==='undefined'||!S||S.phase!=='season'||(S.season||1)>1)return false;
 if(S.camp&&S.camp.st==='on')return false;if(S.chal)return false;return true}
function homeHas(k){return !homeEarly()||S.week>=(HOME_AT[k]||1)}
function homeNew(k){return homeEarly()&&S.week>1&&S.week===HOME_AT[k]?' <span class="hnew">New</span>':''}
function firstNight(){return homeEarly()&&S.week===1}
window.homeEarly=homeEarly;window.homeHas=homeHas;window.homeNew=homeNew;window.firstNight=firstNight;

/* the checklist: each line ticks itself as the card changes */
function fnSteps(){const c=(S.card&&S.card.p)||[];let door=0;try{door=typeof inboxList==='function'?inboxList().length:0}catch(e){}
 const on=typeof ON==='function'&&ON(),locked=on&&!!((S.online||{}).booked||{}).p;
 const vac=tid=>!!tid&&S.titles[tid]&&!S.titles[tid].holders.length;
 const crowned=c.some(sl=>sl&&sl.k==='match'&&sl.d&&vac(sl.d.title));
 const full=c.length&&c.every(sl=>sl&&(sl.k==='chal'||sl.opt||(typeof slotFull==='function'&&slotFull(sl))));
 const nx=typeof crownNext==='function'?crownNext():null;const md=S.mand&&S.mand.p;const net=md&&!md.done&&md.k==='newchamp';
 return [
  {ok:!door,t:'Answer your office door',s:door?`${door===1?'One person is':door+' people are'} waiting. Every answer moves somebody's morale.`:'Everyone has an answer.',on:door?'openInbox()':''},
  {ok:crowned,t:'Crown your first champion',s:`Put a vacant title on a match. The winner is your champion${net?', and the network wants one by '+esc(md.ppv):''}.`,on:crowned?'':nx?`crownBook('${nx.id}')`:"go('book')"},
  {ok:!!full,t:'Fill the card',s:`${typeof cardMatches==='function'?cardMatches(false):3} matches and the promos. Face against heel, and a match for every crowd.`,on:full?'':"go('book')"},
  on?{ok:locked,t:'Lock in your card',s:'The week airs once every GM has locked in. Beat 3½★ in a segment and its crowd grows.',on:locked?'':"go('book')"}
   :{ok:false,t:'Go live',s:'Beat 3½★ in a segment and its crowd grows.',on:"go('book')"}]}
window.firstNightCard=function(){if(!firstNight())return '';
 const st=fnSteps(),nxt=st.findIndex(x=>!x.ok);
 const row=(x,i)=>`<${x.on?'button':'div'} class="fnrow${x.ok?' done':''}${i===nxt?' next':''}"${x.on?` onclick="${x.on}"`:''}><span class="fnn">${x.ok?'✓':i+1}</span><span class="fnt"><b>${x.t}</b><span>${x.s}</span></span>${x.on?'<span class="fnc">›</span>':''}</${x.on?'button':'div'}>`;
 return `<div class="card fnight"><div class="h small" style="margin:0">Your first night</div><div class="muted tiny" style="margin:2px 0 0">Win more fans than ${typeof ON==='function'&&ON()?'the other GMs':esc(S.rival||'the rival')} this week</div>
 <div class="fnl">${st.map(row).join('')}</div></div>`};
