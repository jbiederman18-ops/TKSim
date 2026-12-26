/* TKSim — star raises (v1059).
   What a wrestler does between deals goes into their next asking price: titles won, PPV main events, 5★ matches, fulfilled ambitions,
   becoming the Ace. w.sr = {e: the week their deal ends, t, m, f, g, a: how many of each, c: what's left of the raise before}. A deal
   that ends later than e is a new one, so everything that re-signs, extends or signs a wrestler starts the count again without calling
   anything here (srOf). A new deal keeps SR_KEEP of the last raise, so a star who keeps delivering costs more deal after deal, and
   one who stops gets cheaper.
   The rival's wrestlers count the same way. A free agent keeps what they did (mkt, index.html), so letting a star go and signing
   them back is no cheaper. Company size asks for less in exchange (WAGE_K, index.html). Tuned for a playthrough of about two years: the first and second renewals are what the player feels.
   starX(w) is the raise as a multiplier: in askX for someone under contract, in mkt for a free agent. Screens show it as money. */
'use strict';
const SR_W={t:.15,m:.09,f:.03,g:.05,a:.2};
let SR_CAP=.6,SR_KEEP=.5;
/* what they give back (v1062): once a raise passes DRAW_MIN they're a draw. In the main event, every point past it brings fans (DRAW_F at
   100 points, DRAW_P times that on a PPV) and PPV buys (DRAW_G of the gate); the show's DRAW_N biggest draws in the match count. A star
   draws at the raise paid for in the deal they're on (sr.p), or the one they've built since if it's bigger, so paying for a star buys
   their draw for the whole deal. The floor keeps small raises spread over a whole roster from drawing as much as a few real stars. Building a few,
   stacking names and sharing the spotlight should win about equally often: tools/star-push.py checks that */
let DRAW_F=10000,DRAW_P=2,DRAW_G=.35;const DRAW_N=2,DRAW_MIN=.2;
const SR_SLACK=3;/* weeks a deal's end can wobble while a show airs; every extension is longer than this */
(function(){
const end=w=>AW()+Math.max(0,w.con||0);
const sum=r=>Math.min(SR_CAP,Object.keys(SR_W).reduce((a,k)=>a+SR_W[k]*(r[k]||0),r.c||0));
function srOf(w){const r=w&&w.sr;if(!r)return null;if(!(w.own&&end(w)>r.e+SR_SLACK))return r;const p=+sum(r).toFixed(3),c=+(p*SR_KEEP).toFixed(3);return c>=.01?{e:end(w),c,p}:null}
/* how far past the floor they draw */
function drawX(w){const r=srOf(w);return r?Math.max(0,Math.max(r.p||0,sum(r))-DRAW_MIN):0}
function starAdd(w,k){if(!w||!w.own||!SR_W[k])return;const r=w.sr=srOf(w)||{e:end(w)};r[k]=(r[k]||0)+1}
function starX(w){const r=srOf(w);return r?1+sum(r):1}
const N=['','a','two','three','four','five','six','seven','eight','nine'];
const cnt=(n,one,many)=>n===1?`a ${one}`:`${N[n]||n} ${many}`;
/* "two title wins, a PPV main event and becoming your Ace", biggest first */
function starDid(w){const r=srOf(w);if(!r)return '';const l=[];
 if(r.a)l.push('becoming the Ace');if(r.t)l.push(cnt(r.t,'title win','title wins'));if(r.m)l.push(cnt(r.m,'PPV main event','PPV main events'));
 if(r.g)l.push(cnt(r.g,'fulfilled ambition','fulfilled ambitions'));if(r.f)l.push(cnt(r.f,'5★ match','5★ matches'));
 if(r.c>=.03)l.push('what they did before this deal');
 return l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0]||''}
/* what it adds to their asking salary a week: nothing while the salary they're on already covers it */
function starPay(w){const x=starX(w);if(x<=1||!w.own)return 0;return Math.max(0,askSal(w)-Math.max(sal(w),Math.round(mkt(w)*askX(w)/x)))}
/* What the player reads is one idea, how proven a headliner they are (v1064): popularity is how much the crowd loves them now, headliner is
   what they've proven at the top of the card. Keep "draw" for what popularity does to casuals. A push earns the rank and a proven headliner
   is worth more: never write that paying someone makes them one, never itemise titles or main events as part of a price (it reads as a fine
   for pushing someone), and never say "star raise" on screen: that's the code's word for the price */
/* the five steps. Unproven is anything under the floor: no extra fans yet */
const DRAW_LV=[[0,'Unproven'],[DRAW_MIN,'Proven'],[.32,'Major'],[.45,'Elite'],[SR_CAP,'Legendary']];
function drawLv(w){const r=srOf(w);if(!r)return 0;const l=Math.max(r.p||0,sum(r));return DRAW_LV.filter(a=>l>=a[0]+(a[0]===DRAW_MIN?.01:-1e-9)).length}
const drawName=w=>`${DRAW_LV[Math.max(1,drawLv(w))-1][1]} headliner`;
function starTip(w){return w&&w.own&&starDid(w)?` 🌟 ${drawName(w)}: ${drawSay(w)}.`:''}
/* the same in a few words, for the Read of the room */
function drawBit(w){const x=drawX(w);return x>=.01?`+${fanK(drawFans(x))} fans a main event · worth more`:'on the rise · worth a little more'}
/* what they bring in, for the short lines */
function drawSay(w){const x=drawX(w);return x>=.01?`brings +${fanK(drawFans(x))} fans to a main event, +${fanK(drawFans(x,1))} on a PPV`:'on the way to Proven, where the extra fans start'}
/* the profile's header, under Ring, Mic and Pop: their standing, what they bring and what it's built on */
function starHero(w){if(S.phase!=='season'&&S.phase!=='over')return '';const d=starDid(w),x=drawX(w),lv=Math.max(1,drawLv(w)),bars=DRAW_LV.slice(1);
 return `<div class="pf-hl"><div class="pf-hlr"><small>🌟 Headliner</small><b class="${x>=.01?'on':''}">${DRAW_LV[lv-1][1]}</b><span class="drm" role="img" aria-label="${lv-1} of ${bars.length}">${bars.map((a,n)=>`<i class="${n<lv-1?'on':''}"></i>`).join('')}</span></div>
  <div class="pf-s">${x>=.01?`<b class="good">+${fanK(drawFans(x))} fans</b> in ${w.own==='p'?'your':'a'} main event · PPV <b class="good">+${fanK(drawFans(x,1))}</b>, +${Math.max(1,Math.round(starBuys(x)*100))}% buys${d?`<br>Built on ${esc(d)}`:''}`:d?`Built on ${esc(d)}. At Proven, they bring extra fans to a main event`:'Titles and PPV main events get them to Proven, and extra fans in a main event'}</div></div>`}
/* the gold banner in a card's top right corner, from Proven up: the headliner star over one to four pips, the same count as the profile's
   meter. Everyone else's card stays clean */
function hlBadge(w){const n=drawLv(w)-1;if(n<1)return '';
 return `<i class="hlb" role="img" title="${drawName(w)}" aria-label="${drawName(w)}"><svg viewBox="0 0 20 25" aria-hidden="true"><path class="on" d="M10 1.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.8l-5.2 2.7 1-5.8L1.6 7.6l5.8-.8z"/>${[0,1,2,3].map(k=>`<rect class="${k<n?'on':''}" x="${1.2+k*4.6}" y="19.5" width="3.8" height="4"/>`).join('')}</svg></i>`}
/* the profile's Contract section */
function starRow(w){return w.own&&(S.phase==='season'||S.phase==='over')&&starPay(w)?`<div class="pf-s pf-wo">💰 <b>Next deal:</b> asks ${moSal(askSal(w))}.</div>`:''}
const drawFans=(x,ppv)=>Math.round(x*DRAW_F*(ppv?DRAW_P:1)/100)*100;
const starBuys=x=>x*DRAW_G;
const fanK=n=>`${+(n/1000).toFixed(1)}K`;
/* the main event's draw, read at the bell: {fans, x: the raises that count, say} or null */
function starDraw(ids,b,ppv){const l=ids.map(id=>S.w[id]).filter(w=>w&&w.own===b).map(w=>[w,drawX(w)]).filter(a=>a[1]>=.01).sort((p,q)=>q[1]-p[1]).slice(0,DRAW_N);if(!l.length)return null;
 const x=l.reduce((a,p)=>a+p[1],0),fans=drawFans(x,ppv);return {fans,x,say:`🌟 ${l.map(p=>p[0].name).join(' and ')} headlined: +${fanK(fans)} fans${ppv?' and more PPV buys':''}.`}}
Object.assign(window,{starDraw,drawX,starBuys,srOf,starAdd,starX,starDid,starPay,starTip,starRow,starHero,hlBadge,drawLv,drawName,drawSay,drawBit});
hookStep('applyMatch','star raises',{before(c,m){const t=m&&m.title&&S.titles[m.title];c.h=t?t.holders.slice().sort().join():null},
 after(c,out,m,res,ctx){try{if(!m||!m.sides||m.nc||m.type==='squash')return;const win=m.sides[m.winner]||[],all=m.sides.flat();const t=m.title&&S.titles[m.title];
  if(t&&t.holders.length&&t.holders.slice().sort().join()!==c.h)t.holders.forEach(id=>{if(win.includes(id))starAdd(S.w[id],'t')});
  /* a field match (a Rumble, Money in the Bank) is its winner's main event */
  if(ctx&&ctx.ppv&&isMainSlot(m,ctx))(isSp(m)?win:all).forEach(id=>starAdd(S.w[id],'m'));
  if(res&&res.stars>=5)all.forEach(id=>starAdd(S.w[id],'f'))}catch(e){console.warn('starraise',e)}}});
/* a new deal is written down once a show has aired, so the next one is told apart from it */
hookStep('airPair','star raises',{after(){Object.values(S.w).forEach(w=>{if(!w.sr||!w.own)return;const r=srOf(w);if(r!==w.sr){if(r)w.sr=r;else delete w.sr}})}});
hookStep('leave','star raises',{after(c,r,w){if(w&&w.sr&&!w.own)w.sr.e=AW()}});
})();
