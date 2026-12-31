'use strict';
/* ===================== THE CROWD HAS SEEN IT (v748) =====================
   Fans tire of a gimmick they keep getting. Each brand remembers the gimmicks of its last SEEN_N shows in S.seen[b]
   (one entry a show, recorded after airPair): run-ins ('ri', any kind), cheap finishes ('f:cheat', 'f:dq', 'f:co'; a clean
   win or an upset never wears out) and stipulations ('s:<stip>').
   A match's use of a gimmick counts the shows in that window plus tonight's other matches with it. The first
   SEEN_FREE uses pay in full, then SEEN_K applies. Run-ins have their own allowance and scale. The scale cuts:
     • stars: the positive Stipulation and Run-in lines lose that share, shown as its own "Seen it lately" line
     • heat: a run-in's heat, and the extra heat a cheap finish adds (FIN_HEAT above 1)
   Exempt: a blow-off, a PPV match in a feud hot enough to pay off (FEUD_PAY+), the Rumbles / ladders / gauntlets (their
   stipulation comes with the match) and squashes.
   S.seen is per brand, so it is in remapKeys (league saves keep it by seat). */
const SEEN_N=4,SEEN_FREE=2,SEEN_FREE_RI=5,SEEN_K=[.6,.25],SEEN_K_RI=[.8,.6];
const SEEN_FIN=['cheat','dq','co'];
const seenAiredChaos=new WeakMap();
function seenKeys(m,aired=false){const out=[];if(!m||!m.sides)return out;
 try{if((aired?seenAiredChaos.get(m):undefined)??riEvent(m))out.push('ri')}catch(e){}
 try{const f=finOf(m);if(!m.nc&&SEEN_FIN.includes(f))out.push('f:'+f)}catch(e){}
 try{const s=stipKey(m);if(s&&s!=='std'&&!(typeof isSp==='function'&&isSp(m))&&m.type!=='gauntlet'&&m.type!=='squash')out.push('s:'+s)}catch(e){}
 return out}
function seenLab(k){if(k==='ri')return 'run-ins';if(k.startsWith('f:')){const f=k.slice(2);return f==='dq'?'DQ finishes':f==='co'?'count-out finishes':'heel shenanigans'}
 const s=STIPS[k.slice(2)];return s?s.n+' matches':'that stipulation'}
function seenBrand(m){const id=m&&m.sides&&m.sides.flat().find(x=>x&&S.w[x]);return id?S.w[id].own:null}
function seenExempt(m,ppv,heat){return !m||!!m.bo||(ppv&&(heat||0)>=FEUD_PAY)||m.type==='squash'||(typeof isSp==='function'&&isSp(m))||m.type==='gauntlet'}
/* how many times the crowd has had this gimmick already (the window's shows + tonight's other matches) */
function seenN(m,k,b){b=b||seenBrand(m);if(!b||!S)return 0;
 const past=((S.seen&&S.seen[b])||[]).slice(-SEEN_N).reduce((a,e)=>a+((e&&e[k])||0),0);
 const card=(S.card&&S.card[b])||[];
 let current=card.findIndex(sl=>sl&&sl.d===m);
 if(current<0){
  const sig=JSON.stringify(m.sides);
  current=card.findIndex(sl=>sl&&sl.k==='match'&&sl.d&&JSON.stringify(sl.d.sides)===sig)
 }
 const now=card.filter((sl,i)=>i!==current&&sl&&sl.k==='match'&&sl.d&&(typeof validMatch!=='function'||validMatch(sl.d))&&seenKeys(sl.d).includes(k)).length;
 return past+now}
function seenK(n,k){
 const free=k==='ri'?SEEN_FREE_RI:SEEN_FREE;
 const scale=k==='ri'?SEEN_K_RI:SEEN_K;
 return n<free?1:scale[Math.min(n-free,scale.length-1)]
}
/* the share a gimmick still pays in this match (1 = full) */
function seenMul(m,k,ppv,heat){if(seenExempt(m,ppv,heat))return 1;return seenK(seenN(m,k),k)}
window.seenMul=seenMul;
/* stars: what the worn-out gimmicks take off the match (rateMatch adds it as the "Seen it lately" line) */
window.seenCut=function(m,ctx,heat,parts){if(seenExempt(m,ctx&&ctx.ppv,heat))return null;let lost=0;const why=[];
 seenKeys(m).forEach(k=>{const v=k==='ri'?parts.ri:k.startsWith('s:')?parts.st:0;if(!(v>0))return;const n=seenN(m,k);const mul=seenK(n,k);if(mul>=1)return;
  lost+=v*(1-mul);why.push(`${seenLab(k)}: ${n} already in the last ${SEEN_N} shows and tonight`)});
 return lost>0?{lost,why:`the crowd has seen a lot of ${why.join('; ')}`}:null};
/* heat: the share of a run-in's heat, or of a cheap finish's extra heat, that still lands */
window.seenHeat=function(m,k,ppv,heat){try{return seenMul(m,k,ppv,heat)}catch(e){return 1}};
function seenRunInNote(m,ppv,heat){
 if(seenExempt(m,ppv,heat))return '';
 const n=seenN(m,'ri'),mul=seenK(n,'ri');
 return mul<1?`🥱 ${n+1} run-ins across the last ${SEEN_N} shows and tonight · ${Math.round(mul*100)}% heat`:''
}
/* booking: the worn-out gimmicks in a match, for the tag on its slot */
window.seenTags=function(m,ppv){if(!m||!S||!S.card)return [];let heat=0;try{const s=m.sides;if(s.length>=2&&s[0][0]&&s[1][0])heat=heatOf(s[0][0],s[1][0])}catch(e){}
 if(seenExempt(m,ppv,heat))return [];return seenKeys(m).map(k=>{const n=seenN(m,k);return {k,n,lab:seenLab(k),mul:seenK(n,k)}}).filter(x=>x.mul<1)};
/* a gimmick's tile: how worn it is for this brand before you pick it (the matches already on tonight's card count) */
window.seenTile=function(k,m){if(!S)return '';const b='p';const mm=m||{sides:[[]]};if(m)try{if(seenExempt(m,!!curShow().ppv,fbHeat(m)))return ''}catch(e){}const past=((S.seen&&S.seen[b])||[]).slice(-SEEN_N).reduce((a,e)=>a+((e&&e[k])||0),0);
 const sig=m?JSON.stringify(m.sides):'';const now=((S.card&&S.card[b])||[]).filter(sl=>sl&&sl.k==='match'&&sl.d&&sl.d!==mm&&JSON.stringify(sl.d.sides)!==sig&&seenKeys(sl.d).includes(k)).length;
 const n=past+now,mul=seenK(n,k);return mul<1?` 🥱 The crowd's seen ${n} lately: it pays ${Math.round(mul*100)}% here.`:''};
/* record tonight's gimmicks once the shows have aired (the card is still there until freshCards) */
function seenRecord(){if(!S||!S.card)return;S.seen=S.seen||{};
 for(const b in S.card){const c=S.card[b];if(!Array.isArray(c))continue;const e={};
  c.forEach(sl=>{if(!sl||sl.k!=='match'||!sl.d||(typeof validMatch==='function'&&!validMatch(sl.d)))return;seenKeys(sl.d,true).forEach(k=>e[k]=(e[k]||0)+1)});
  S.seen[b]=(S.seen[b]||[]).concat([e]).slice(-SEEN_N)}}
hookStep('airPair','seenit.js',{after(ctx,out){try{seenRecord()}catch(e){console.warn('seenit',e)}return out}});
