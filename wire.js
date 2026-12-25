/* Tony Khan Simulator — the Dirtsheet's show reports (v818; the Wire until v819).
   The Dirtsheet on Home is league news: signings, releases, walkouts, injuries, turns and title changes already land in
   S.news, and after every week each show gets a report of its own: how the night went, who headlined and the match of the
   night. In a league (v819) airPair runs once per pairing inside asPair, where S.gm, S.rival and showNames() are that
   pairing's two GMs, so every GM's show gets its report on the device that airs the week; a seat on a bye has no show.
   Loaded after the main script. */
'use strict';
(function(){
const MAIN_RE=/ def\. | vs\.? |draw/i;
const lead=r=>r>=4.5?pick(['a blowout','an all-timer of a night','a show people will be talking about for weeks']):r>=4?pick(['a strong night','a hit','a night that delivered']):r>=3.5?pick(['a solid night','a steady show','a decent night']):r>=3?pick(['an uneven night','a so-so show','a show that never got going']):pick(['a flat night','a rough night','a night to forget']);
const st=v=>`${fracTxt(Math.round(v*4)/4)}★`;
function report(bl,show,r){const segs=(bl&&bl.segs||[]).filter(s=>s&&s.txt&&s.stars!=null);if(!segs.length||r==null)return '';
 const ms=segs.filter(s=>MAIN_RE.test(s.txt));const main=ms[ms.length-1];
 const best=segs.filter(s=>s!==main).sort((a,b)=>b.stars-a.stars)[0];
 let t=`📰 ${show} report: ${lead(r)} (${st(r)}).`;
 if(main)t+=` ${main.txt} headlined (${st(main.stars)}).`;
 if(best&&best.stars>=3.75&&(!main||best.stars>main.stars))t+=` ${MAIN_RE.test(best.txt)?'Match':'Segment'} of the night: ${best.txt}${best.sub&&!MAIN_RE.test(best.txt)?` (${best.sub.split(' · ')[0]})`:''}, ${st(best.stars)}.`;
 return t}
hookStep('airPair','wire.js: show reports',{before(ctx){ctx.wk=S.week;ctx.sh=curShow()},after(ctx,L){try{if(!L||!L.blocks||!L.ratings)return;
 const sh=ctx.sh||{},nm=showNames();
 ['p','ai'].forEach(b=>{const bl=L.blocks.find(x=>x.brand===b);const show=sh.ppv?`${b!=='p'?S.rival+"'s":!ON()&&/^you$/i.test(S.gm)?'Your':S.gm+"'s"} ${sh.name}`:(b==='p'?sh.mine||nm.p:sh.theirs||nm.ai);
  const t=report(bl,show,L.ratings[b]);if(t){S.news.push({w:ctx.wk,t});if(S.news.length>80)S.news.shift()}})}catch(e){console.warn('wire report',e)}}});
})();
