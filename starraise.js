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
const SR_SLACK=3;/* weeks a deal's end can wobble while a show airs; every extension is longer than this */
(function(){
const end=w=>AW()+Math.max(0,w.con||0);
const sum=r=>Math.min(SR_CAP,Object.keys(SR_W).reduce((a,k)=>a+SR_W[k]*(r[k]||0),r.c||0));
function srOf(w){const r=w&&w.sr;if(!r)return null;if(!(w.own&&end(w)>r.e+SR_SLACK))return r;const c=+(sum(r)*SR_KEEP).toFixed(3);return c>=.01?{e:end(w),c}:null}
function starAdd(w,k){if(!w||!w.own||!SR_W[k])return;const r=w.sr=srOf(w)||{e:end(w)};r[k]=(r[k]||0)+1}
function starX(w){const r=srOf(w);return r?1+sum(r):1}
const N=['','a','two','three','four','five','six','seven','eight','nine'];
const cnt=(n,one,many)=>n===1?`a ${one}`:`${N[n]||n} ${many}`;
/* "two title wins, a PPV main event and becoming your Ace", biggest first */
function starDid(w){const r=srOf(w);if(!r)return '';const l=[];
 if(r.a)l.push('becoming the Ace');if(r.t)l.push(cnt(r.t,'title win','title wins'));if(r.m)l.push(cnt(r.m,'PPV main event','PPV main events'));
 if(r.g)l.push(cnt(r.g,'fulfilled ambition','fulfilled ambitions'));if(r.f)l.push(cnt(r.f,'5★ match','5★ matches'));
 if(r.c>=.03)l.push('what they did before that');
 return l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0]||''}
/* what it adds to their asking salary a week: nothing while the salary they're on already covers it */
function starPay(w){const x=starX(w);if(x<=1||!w.own)return 0;return Math.max(0,askSal(w)-Math.max(sal(w),Math.round(mkt(w)*askX(w)/x)))}
function starTip(w){const p=starPay(w);return p?` 🌟 Their price includes ${moSal(p)} for ${starDid(w)}.`:''}
/* the profile's Contract section */
function starRow(w){if(!w.own||S.phase!=='season'&&S.phase!=='over')return '';const d=starDid(w);if(!d)return '';const p=starPay(w);
 return `<div class="pf-s pf-wo">🌟 <b>Star raise:</b> ${p?`their next deal asks ${moSal(askSal(w))}, and ${moSal(p)} of it is`:'covered by the salary they\'re on,'} for ${esc(d)}${starX(w)>=1+SR_CAP-1e-9?' (as high as it goes)':''}.</div>`}
Object.assign(window,{srOf,starAdd,starX,starDid,starPay,starTip,starRow});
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
