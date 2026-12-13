/* Tony Khan Simulator — opportunities you book (v454).
   An opportunity at the office door whose answer happens on TV ("Recreate it on Dynamite", "Feature it on TV") doesn't
   play out the moment you pick it. It becomes a promo you owe on this week's show: it lands on the Needs your attention
   checklist with a Book it button, and the outcome plays out when that promo airs — a strong promo makes it land, a weak
   one makes it flop. Leave it off the show and the moment passes, and whoever was promised the spot is let down.
   OPP_TV lists which answers work this way: event key → answer index → {b: also needs {B}, pt: suggested promo type}. */
'use strict';
(function(){
const OPP_TV={
 talent:{1:{pt:'showcase'}},
 karaoke:{1:{b:1,pt:'rally'}},
 viral:{0:{pt:'interview'}},
 dogsave:{0:{pt:'hero'}},
 mentor:{1:{b:1,pt:'rally'}},
 airport:{0:{pt:'hero'}},
 charity:{1:{pt:'hero'}},
 chant:{2:{pt:'callout'}},
 promo:{0:{pt:'callout'},1:{pt:'callout'}},
 award:{0:{pt:'trophy'}},
 celeb:{0:{pt:'guest'},1:{pt:'guest'}},
 leak:{1:{pt:'readit'}},
 belt:{1:{pt:'whodunit'}},
 dirtsheet:{1:{pt:'readit'}},
 post:{0:{pt:'apology'}},
 scrum:{0:{pt:'shoot'}},
 botch:{1:{pt:'meme'}}
};
/* Promo types that exist only for something owed from the office door (opp:true). The picker offers one only to the
   wrestler who owes it, the week it's owed; anyone else holding the mic is switched to a Sit-Down Interview. Their scenes
   are OPP_SCENES (promos.js). Booked as that type, the moment counts OPP_FIT more stars when it plays out. */
const OPP_PT={
 apology:{n:'Public Apology',s:'Make it right in front of everyone.',d:'Owed from the office door: the wrestler faces the crowd about what they posted. A sincere one wins fans back; a forced one makes it worse.'},
 shoot:{n:'Worked Shoot',s:'Blur the line between real and scripted.',d:'Owed from the office door: the press-conference meltdown, played as part of the show. Nobody should be able to tell what was real.'},
 readit:{n:'Read the Report',s:'Mock the dirt sheets on live TV.',d:'Owed from the office door: the wrestler reads the report out loud and takes it apart. Funny lands; defensive backfires.'},
 meme:{n:'Own the Meme',s:'Laugh at the flub before the internet does.',d:'Owed from the office door: the wrestler faces the meme of the week head-on. A good talker turns it into a moment.'},
 hero:{n:'Hero\'s Welcome',s:'The crowd thanks a real-life hero.',d:'Owed from the office door: the moment that went around the internet, live in the arena. Big popularity when it lands.'},
 trophy:{n:'Award Presentation',s:'Hand over the fans\' award.',d:'Owed from the office door: the fan-voted trophy presented live. A face thanks the fans; a heel thanks themselves.'},
 showcase:{n:'Talent Showcase',s:'Show off the hidden talent live.',d:'Owed from the office door: the hidden talent from the backstage video, done in front of a live crowd.'},
 whodunit:{n:'Who Stole the Title?',s:'Turn the missing belt into a mystery.',d:'Owed from the office door: the champion tells the world their belt was stolen. Sell it and the title means more; flop and it looks like a prop.'},
 guest:{n:'Celebrity Guest',s:'A famous fan joins the show.',d:'Owed from the office door: the celebrity comes out with the wrestler. New eyeballs if it works.'}};
const OPP_FIT=.5;
Object.keys(OPP_PT).forEach(k=>{if(typeof SCENES==='undefined'||!SCENES[k])return;PT[k]=Object.assign({b:'no',opp:true},OPP_PT[k]);SC_HOME[k]='ring'});
const OPP_LETDOWN=4;
function oppList(){return (S.opps=Array.isArray(S.opps)?S.opps:[])}
function oppOpen(){return oppList().filter(o=>!o.done&&S.w[o.a]&&S.w[o.a].own==='p')}
function oppTag(k,i){const C=typeof CRISES!=='undefined'&&CRISES[k];return C&&OPP_TV[k]&&OPP_TV[k][i]||null}
function oppNames(o){const A=S.w[o.a],B=o.b&&S.w[o.b];return A?A.name+(B?' & '+B.name:''):''}
/* who the promo needs, and whether a promo on the card has them */
function oppHit(o,p){if(!p||!p.a)return false;const ids=[p.a,p.b].filter(Boolean);return ids.includes(o.a)&&(!o.b||ids.includes(o.b))}
/* booked as the promo type made for it */
function oppFits(o,p){return !!(p&&PT[o.pt]&&PT[o.pt].opp&&p.type===o.pt&&p.a===o.a)}
function oppPT(o){return PT[o.pt]&&PT[o.pt].opp?PT[o.pt].n:''}
/* an office-door promo type is on offer to whoever owes it this week (no one picked yet: anyone who owes one) */
window.oppTypeOk=function(k,a){if(!PT[k]||!PT[k].opp)return true;try{return oppOpen().some(o=>o.pt===k&&o.due>=AW()&&(!a||o.a===a))}catch(e){return false}};
/* the event a promo of that type is about, for its opener */
function oppKindFor(p){const o=p&&oppOpen().find(o=>o.pt===p.type&&o.a===p.a&&o.due>=AW());return o?o.k:''}

/* picking a TV answer books it instead of resolving it */
window.oppChoose=function(i){try{const c=S&&S.crisis;const tg=c&&oppTag(c.k,i);
  if(tg&&!(typeof mpLocked==='function'&&mpLocked())&&S.phase==='season'){const C=CRISES[c.k];const x=crisisCtx();if(!tg.b||x.B){
   const o={id:'op'+AW()+'_'+c.k,k:c.k,ci:i,a:c.a,b:tg.b&&x.B?x.B.id:null,pt:tg.pt||'',due:AW(),tal:c.tal,c:JSON.parse(JSON.stringify(c))};oppList().push(o);S.crisis=null;
   const t=`${C.i} ${C.t}: ${crisisFill(C.ch[i].t,x)}. Book ${oppNames(o)} in a promo on this week's show; how it lands decides how it goes.`;news(t);save();render();
   openModal(`<div class="h mhd">${esc(C.t)}</div><div class="duo" style="align-items:center"><span style="font-size:38px;line-height:1">${C.i}</span>${face(x.A)}${x.B?face(x.B):''}</div><div class="outcome ok">📺 On this week's show: put <b>${esc(oppNames(o))}</b> in a promo${oppPT(o)?`. This week only, their promo types include a <b>${esc(oppPT(o))}</b>, made for this: it gives the moment its best shot`:''}. A strong promo makes it land; leave it off the show and the moment passes.</div><div class="row" style="gap:8px"><button class="btn" onclick="oppBook('${o.id}')">Book it now</button><button class="btn sec" onclick="closeModal()">Later</button></div>`);return true}}}catch(e){console.warn('opp',e)}return false};

/* the Book it button: the first open promo slot (the bonus promo counts), with the suggested promo type */
window.oppBook=function(id){const o=oppList().find(x=>x.id===id);if(!o)return;try{closeModal()}catch(e){}if(typeof mpLocked==='function'&&mpLocked())return;
 const c=S.card.p;let i=c.findIndex(sl=>sl&&sl.k==='promo'&&!sl.d&&!sl.opt);if(i<0)i=c.findIndex(sl=>sl&&sl.k==='promo'&&!sl.d);
 if(i<0){go('book');return toast('Every promo slot is taken. Swap one out for this.')}
 const ids=[o.a,o.b].filter(Boolean);c[i].d={type:PT[o.pt]&&(PT[o.pt].b!=='req'||o.b)?o.pt:o.b?'callout':'openc',a:o.a,b:PT[o.pt]&&PT[o.pt].b==='no'?'':o.b||''};
 if(PT[c[i].d.type].b==='req'&&!c[i].d.b)c[i].d.type='openc';save();if(typeof tab!=='undefined'&&tab!=='book')go('book');else render();toast(`📺 Booked: ${oppNames(o)}${oppPT(o)?' in a '+oppPT(o):''}.`)};

/* when the promo airs, the answer plays out: the promo's stars decide any roll of the dice in it */
window.oppSeg=function(b,p,st,notes){if(b!=='p'||!S.opps)return;oppOpen().forEach(o=>{if(o.done||o.due>AW()||!oppHit(o,p))return;const C=CRISES[o.k];if(!C||!C.ch[o.ci])return;
 const keep=S.crisis,rnd=Math.random;let txt='';const sv=oppFits(o,p)?Math.min(5,st+OPP_FIT):st;
 try{S.crisis=o.c;const x=crisisCtx();let n=0;const r0=clamp((4.2-sv)/3.2,.02,.98);Math.random=()=>n++===0?r0:rnd();txt=C.ch[o.ci].fx(x)}catch(e){console.warn('opp fx',e)}finally{Math.random=rnd;S.crisis=keep}
 o.done=1;if(txt){const t=`${C.i} ${C.t}: ${txt}`;notes.push(t);news(t)}})};

/* after the show: anything owed and not on it fizzles */
hookStep('airPair','opportunities: missed ones let wrestlers down',{before(ctx){ctx.wk=AW()},after(ctx,r){const wk=ctx.wk;try{oppList().forEach(o=>{if(o.done||o.due>wk)return;o.done=1;const A=S.w[o.a];if(!A||A.own!=='p')return;
  const C=CRISES[o.k];mor(A,-OPP_LETDOWN);if(o.b&&S.w[o.b]&&S.w[o.b].own==='p')mor(S.w[o.b],-OPP_LETDOWN);news(`${C?C.i+' '+C.t+': ':''}${oppNames(o)} never made it on the show. The moment passed, and ${o.b?'they were':esc(A.name)+' was'} let down.`)});
  S.opps=oppList().filter(o=>!o.done||AW()-o.due<2)}catch(e){console.warn('opp sweep',e)}}});

/* on the checklist, up top: it's owed tonight */
if(typeof attnItems==='function'){hookStep('attnItems','opps.js',{around(_ai,...args){const out=_ai.apply(this,args);try{if(!S||S.phase!=='season')return out;const c=(S.card&&S.card.p)||[];
 oppOpen().filter(o=>o.due>=AW()).forEach(o=>{const C=CRISES[o.k];if(!C)return;const A=S.w[o.a];if(A.inj)return;const on=c.some(sl=>sl&&sl.k==='promo'&&oppHit(o,sl.d));
  out.push({id:o.id,g:'must',i:C.i,h:`${C.t}: ${oppNames(o)} in a promo`,d:on?(oppPT(o)&&!c.some(sl=>sl&&sl.k==='promo'&&oppFits(o,sl.d))?`On the card. Make it a ${oppPT(o)} to give it its best shot.`:'On the card. A strong promo makes it land.'):`You said yes at the office. Put them in a promo tonight${oppPT(o)?` (a ${oppPT(o)} fits it best)`:''} or the moment passes.`,
   s:on?['ok','On the card']:['b','Not on the card'],a:on?null:['Book it',`oppBook('${o.id}')`,1],gate:false,who:[o.a,o.b].filter(Boolean),where:'📺 Tonight',
   chip:i=>{const sl=c[i];return sl&&sl.k==='promo'&&oppHit(o,sl.d)?['ok',`${C.i} ${C.t}`]:null}})})}catch(e){console.warn('opp checklist',e)}return out}});window.attnItems=attnItems}

/* an office-door promo type held by someone who doesn't owe one this week becomes a Sit-Down Interview */
hookStep('cardTidy','opps.js: office-door promo types',{after(ctx,r,c){try{(c||[]).forEach(sl=>{const d=sl&&sl.k==='promo'&&sl.d;if(!d||d.played||!PT[d.type]||!PT[d.type].opp)return;
 const A=S.w[d.a];if(A&&A.own==='p'&&!oppTypeOk(d.type,d.a))d.type='interview'})}catch(e){console.warn('opp tidy',e)}}});
/* the opener is about the event it was owed for */
hookStep('openScene','opps.js: openers for the event',{around(prev,p,...rest){const sc=p&&PT[p.type]&&PT[p.type].opp&&SCENES[p.type];const base=sc&&sc.solo;
 if(!base||!base.texts)return prev.call(this,p,...rest);const k=oppKindFor(p),all=base.texts;const mine=all.filter(t=>t&&t.op&&t.op===k),gen=all.filter(t=>!(t&&t.op));
 base.texts=mine.length?mine:gen;try{return prev.call(this,p,...rest)}finally{base.texts=all}}});
})();
