/* Tony Khan Simulator — the Dirtsheet's show reports (v818; the Wire until v819).
   The Dirtsheet on Home is league news: signings, releases, walkouts, injuries, turns and title changes already land in
   S.news, and after every week each show gets a report of its own: how the night went, who headlined and the match of the
   night. In a league (v819) airPair runs once per pairing inside asPair, where S.gm, S.rival and showNames() are that
   pairing's two GMs, so every GM's show gets its report on the device that airs the week; a seat on a bye has no show.
   Loaded after the main script. */
'use strict';
(function(){
const st=v=>`${fracTxt(Math.round(v*4)/4)}★`;
const isMatch=seg=>Number.isInteger(seg.wi);
function report(bl,show,r){const segs=(bl&&bl.segs||[]).filter(s=>s&&s.txt&&s.stars!=null);if(!segs.length||r==null)return '';
 const matches=segs.filter(isMatch);const main=matches[matches.length-1];
 const best=segs.filter(s=>s!==main).sort((a,b)=>b.stars-a.stars)[0];
 const rating=st(r);
 let t=pick([`📰 ${show} earned ${rating}.`,`📰 ${show} finished at ${rating}.`,`📰 ${show} drew a ${rating} rating.`]);
 if(best&&best.stars>=3.75&&(!main||best.stars>main.stars)){
  const match=isMatch(best);
  const detail=best.sub&&!match?` (${best.sub.split(' · ')[0]})`:'';
  t+=` ${match?'Match':'Segment'} of the night: ${best.txt}${detail}, ${st(best.stars)}.`;
 }
 if(main)t+=` Main event: ${main.txt}, ${st(main.stars)}.`;
 return t}
hookStep('airPair','wire.js: show reports',{before(ctx){ctx.wk=S.week;ctx.sh=curShow()},after(ctx,L){try{if(!L||!L.blocks||!L.ratings)return;
 const sh=ctx.sh||{},nm=showNames();
 ['p','ai'].forEach(b=>{const bl=L.blocks.find(x=>x.brand===b);const show=sh.ppv?`${b!=='p'?S.rival+"'s":!ON()&&/^you$/i.test(S.gm)?'Your':S.gm+"'s"} ${sh.name}`:(b==='p'?sh.mine||nm.p:sh.theirs||nm.ai);
  const t=report(bl,show,L.ratings[b]);if(t){S.news.push({w:ctx.wk,t});if(S.news.length>80)S.news.shift()}})}catch(e){console.warn('wire report',e)}}});
})();
