/* Tony Khan Simulator — the road to the PPV (v159).
   Every PPV has a hype meter (0–100) that each brand builds over the weeks before it:
     • every TV show adds hype for a good night and costs some for a bad one
     • hot feuds (35+ heat) you kept going this week add a little each
     • matches you've announced for the PPV — Contract Signings and callouts booked for that PPV — add a lot (up to 4)
     • the go-home show (the TV show right before the PPV) is big: a strong one adds a lot, a flat one costs you
   On the night, hype moves ticket sales (−15% to +15%) and the crowd: a hot build brings extra fans, a cold one costs some.
   Then the meter resets for the next PPV. Shown on Home and the Book screen, with the sell-through and what's driving it.
   Loaded after the main script; hooks in by wrapping globals. */
'use strict';
(function(){
const START=30,ANN=6,ANN_MAX=4;
window.HYPE_ANN=[ANN,ANN_MAX];/* training camp quotes these */
function HY(b){S.hype=S.hype||{};return S.hype[b]=S.hype[b]||{v:START,log:[]}}
function np(){return PPVS[S.week]?{w:S.week,n:PPVS[S.week]}:nextPPVAfter(S.week)}
function announced(b,P){if(!P)return 0;if(b==='ai'&&!ON())return {easy:0,normal:0,hard:1}[S.diff]||0;/* the rival advertises its card; harder rivals build better */let n=0;try{if(b==='p'||!ON())n=(S.promises||[]).filter(pr=>pr.week===P.w&&(pr.kind==='contract'||pr.kind==='callout')).length}catch(e){}return Math.min(ANN_MAX,n)}
function hype(b){const h=HY(b);return clamp(Math.round(h.v+announced(b,np())*ANN),0,100)}
window.hypeOf=hype;
/* what a Contract Signing (or a callout to the PPV) booked tonight adds to the next PPV's hype once it airs */
window.hypeSign=function(b){const P=typeof nextPPVAfter==='function'?nextPPVAfter(S.week):null;if(!P)return null;const n=announced(b||'p',P);return {ppv:P.n,n,max:ANN_MAX,add:n<ANN_MAX?ANN:0}};
const signTxt=b=>{const x=window.hypeSign(b);return !x?'':x.add?` 🎟️ +${x.add} hype for ${x.ppv}.`:` (${x.ppv} already has ${x.max} matches announced: no more hype from signings.)`};
window.hypeSignTxt=signTxt;
const word=v=>v>=80?['🔥','Sold out']:v>=60?['🎟️','Selling fast']:v>=40?['🙂','Steady']:v>=25?['😐','Slow']:['🥶','Empty seats'];
const sell=v=>Math.round(45+v*.55);
function addL(h,d,t){if(!d)return;h.v=clamp(h.v+d,0,100);if(Math.round(d))h.log=(h.log||[]).concat([{d:Math.round(d),t}]).slice(-6)}

/* ---------------- the weekly build (runs before endWeek clears this week's feud activity) ---------------- */
function build(notes){const sh=curShow();const P=np();if(!P)return;const wk=S.week;
 const last=(S.history||[]).filter(x=>x.s===S.season&&x.w===wk).slice(-1)[0];
 brands().forEach(b=>{const h=HY(b);
  if(sh.ppv){const v=hype(b);if(!h.paid){h.paid=wk;const fans=Math.round((v-50)/50*.015*(S.fans[b]||0));if(fans){S.fans[b]=Math.max(50000,S.fans[b]+fans)}
    if(b==='p'||ON()){const [ic,wd]=word(v);const who=ON()?nameOf(b)+"'s ":'';const n=v>=55?`${ic} ${who}${sh.name}: ${wd.toLowerCase()} — ${sell(v)}% of seats sold, and the hot build brought ${fans.toLocaleString()} extra fans.`:v<45?`${ic} ${who}${sh.name}: ${wd.toLowerCase()} — only ${sell(v)}% of seats sold after a cold build (${fans.toLocaleString()} fans).`:`${ic} ${who}${sh.name}: ${wd.toLowerCase()} — ${sell(v)}% of seats sold. A middling build (${fans>=0?'+':''}${fans.toLocaleString()} fans).`;notes.push(n);news(n)}}
   return}
  const r=last&&last[b];if(r!=null)addL(h,(r-3-MB_SHIFT)*6,r>=3+MB_SHIFT?'A good show':'A flat show');
  try{const hot=(S.touched||[]).filter(k=>(S.heat[k]||0)>=FEUD_PAY&&k.split('|').some(id=>S.w[id]&&S.w[id].own===b)).length;if(hot)addL(h,Math.min(8,hot*2),`${hot} hot feud${hot>1?'s':''} kept going`)}catch(e){}
  if(P.w===wk+1&&r!=null){if(r>=3.5+MB_SHIFT)addL(h,10,'Strong go-home show');else if(r<2.75+MB_SHIFT)addL(h,-8,'Flat go-home show')}});}
/* reset after the PPV: the next build starts fresh */
function reset(){const P=np();brands().forEach(b=>{const h=HY(b);if(h.paid&&(!P||h.paid<S.week)){S.hype[b]={v:START,log:[]}}})}
hookStep('endWeek','hype: PPV build-up',{before(ctx,notes){try{build(notes||[])}catch(e){console.warn('hype',e)}},after(){try{reset()}catch(e){}}});
/* hype moves the gate on PPV night */
if(typeof tixRev==='function'){hookStep('tixRev','hype.js',{around(t0,...args){let [b,ppv]=args;const v=t0.apply(this,args);if(!ppv||!S||!S.hype)return v;return Math.round(v*(.85+hype(b)*.003))}})}

/* ---------------- display ---------------- */
function card(compact){const P=np();if(!P||S.phase!=='season')return '';const v=hype('p');const [ic,wd]=word(v);const h=HY('p');const ann=announced('p',P);const goHome=P.w===S.week+1;const tonight=P.w===S.week;
 const tips=[];if(ann<ANN_MAX)tips.push(`Announce PPV matches with a <b>Contract Signing</b> or a challenge in a <b>Callout</b> (${ann}/${ANN_MAX} announced)`);if(goHome)tips.push('This is the <b>go-home show</b>: feature your PPV names and make it a strong one');
 const rows=(h.log||[]).slice(-3).reverse().map(x=>`<div class="row sb tiny"><span>${esc(x.t)}</span><b class="${x.d>=0?'good':'bad'}">${x.d>=0?'+':''}${x.d}</b></div>`).join('')+(ann?`<div class="row sb tiny"><span>${ann} match${ann>1?'es':''} announced</span><b class="good">+${ann*ANN}</b></div>`:'');
 return `<div class="card"><div class="row sb"><b>${ic} ${tonight?'Tonight':`Road to ${esc(P.n)}`}</b><span class="tg ${v>=60?'good':v<25?'bad':''}">${wd} · ${sell(v)}% sold</span></div>
  <div style="height:8px;border-radius:4px;background:var(--line,#333);overflow:hidden;margin:8px 0"><div data-hyv="${v}" style="height:100%;width:${v}%;background:var(--gold2,#e8c35a)"></div></div>
  <div class="muted tiny">Hype ${v}/100 · ${tonight?'it pays off tonight: ticket sales and extra fans':`${P.w-S.week} week${P.w-S.week>1?'s':''} to go`}</div>
  ${compact?'':`${rows?`<div style="margin-top:6px">${rows}</div>`:''}${!tonight&&tips.length?`<div class="tiny" style="margin-top:6px">${tips.map(t=>'💡 '+t).join('<br>')}</div>`:''}`}</div>`}
window.hypeCard=card;
/* v201: on the Book screen the road to the PPV is one line; what's driving it opens on tap */
function slim(){const P=np();if(!P||S.phase!=='season')return '';const v=hype('p');const [ic,wd]=word(v);const tonight=P.w===S.week;const full=card(false);
 const body=full.replace(/^<div class="card">[\s\S]*?<div class="muted tiny">/,'<div class="muted tiny">').replace(/<\/div>$/,'');
 return `<details class="card rfold hyps"><summary><b style="flex:none">${ic} ${tonight?'Tonight':esc(P.n)}</b><span class="hyl muted tiny" style="flex:none">Hype</span><span class="hyb" title="PPV hype ${v}/100: it sets ticket sales and brings extra fans on the night" role="img" aria-label="PPV hype ${v} of 100"><i data-hyv="${v}" style="width:${v}%"></i></span><span class="tg ${v>=60?'good':v<25?'bad':''}" style="flex:none">${wd}${tonight?'':` · ${P.w-S.week} wk${P.w-S.week>1?'s':''} to go`}</span></summary>${body}</details>`}
/* v819: on Home the PPV's hype heads the season card, above the calendar: the PPV's name, how it's selling, a full-width
   meter, and what's driving it on tap (tapping it doesn't open the calendar) */
function homeHype(){const P=np();if(!P||S.phase!=='season'||(typeof homeHas==='function'&&!homeHas('cal')))return '';const v=hype('p');const [ic,wd]=word(v);const tonight=P.w===S.week,left=P.w-S.week;
 const body=card(false).replace(/^<div class="card">[\s\S]*?<div class="muted tiny">[\s\S]*?<\/div>/,'').replace(/<\/div>$/,'');
 return `<details class="hyhome" onclick="event.stopPropagation()"><summary><span class="hyk">${tonight?'Tonight':`Road to · ${left} wk${left>1?'s':''}`}</span>
  <span class="hyt"><b class="hyn">${ic} ${esc(P.n)}</b><span class="tg ${v>=60?'good':v<25?'bad':''}">${wd} · ${sell(v)}% sold</span></span>
  <span class="hym" title="PPV hype ${v}/100: it sets ticket sales and brings extra fans on the night" role="img" aria-label="PPV hype ${v} of 100"><i style="width:${v}%"></i></span>
  <span class="hyf muted tiny"><span>Hype ${v}/100</span><span class="hyw">What's driving it</span></span></summary>${body.trim()?`<div class="hyd">${body}</div>`:''}</details>`}
if(typeof homeView==='function'){hookStep('homeView','hype.js',{around(h0,...args){const out=h0.apply(this,args);let k='';try{k=homeHype()}catch(e){console.warn('home hype',e)}if(!k)return out;
 const c=out.indexOf('<div class="card seascal"'),e=c<0?-1:out.indexOf('>',c);
 if(e>=0)return out.slice(0,e+1)+k+out.slice(e+1);
 const m=out.indexOf('<!--home-mid-->');return m<0?out+k:out.slice(0,m)+k+out.slice(m)}})}
if(typeof bookView==='function'){hookStep('bookView','hype.js',{around(b0,...args){const out=b0.apply(this,args);let k='';try{k=slim()}catch(e){}if(!k)return out;/* right under the show poster: before the card holding this week's goal, or the running order */const nb=out.indexOf('Now booking');const g=nb<0?-1:out.indexOf('<div class="card',nb);const i=g;return i<0?k+out:out.slice(0,i)+k+out.slice(i)}})}
})();
