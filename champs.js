/* Tony Khan Simulator — name your champions (v1078).
   Between the draft and the first show, every GM picks who holds their show's three belts: a world, a midcard and a tag
   title, each open to anyone on the roster (oneDiv, sbs.js). S.chp marks a game that starts this way; a save from before
   it still crowns its first champions on TV (inaugList, index.html).
   • champsUp()     — your belts are waiting for a name. render() draws champsView() instead of any tab until they have one,
                      and the tour, the office line and the alerts prompt wait for it.
   • champAuto(b)   — names them for a show: the offline rival (finishDraft), training camp, "Pick for me", and any show that
                      still has a belt without a champion when it airs. Its own rules are the player's: anyone, one belt each.
   The picks are only on this device until "Crown them", which saves them all at once. */
'use strict';
(function(){
const KIND=t=>t.kind==='tag'?'tag':titleSlot(t).replace(/[MF]$/,'');
const ORD=['world','mid','tag'],LAB={world:'World',mid:'Midcard',tag:'Tag team'};
const per=t=>t.kind==='tag'?2:1;
/* the belts of show b that are waiting for their first champion */
const due=b=>S&&S.chp&&S.titles&&S.phase==='season'?Object.values(S.titles).filter(t=>t.inaug&&!t.holders.length&&t.br===b).sort((x,y)=>ORD.indexOf(KIND(x))-ORD.indexOf(KIND(y))):[];
const val=w=>w.pop*.6+w.ring*.4;
/* the top star takes the world title, the best team the tag titles, and the next name down the midcard title */
function best(b,got){got=got||{};const out={},used=new Set(Object.values(got).flat()),l=due(b),is=k=>l.filter(t=>KIND(t)===k&&(got[t.id]||[]).length<per(t));
 const free=()=>ownList(b).filter(w=>!w.inj&&!w.retd&&!used.has(w.id)).sort((x,y)=>val(y)-val(x));
 /* a named team counts for more than two of a faction, and either for more than two strangers */
 const pair=a=>{const f=free();let top=null,ts=-1e9;(a?[S.w[a]]:f).forEach(x=>f.forEach(y=>{if(x===y)return;const v=val(x)+val(y)+chemTeam(x,y)*4+(inTeam(x.id,y.id)>=6?20:0);if(v>ts){ts=v;top=[x.id,y.id]}}));return top};
 [...is('world'),...is('tag'),...is('mid')].forEach(t=>{const f=free(),ids=per(t)===2?pair((got[t.id]||[])[0]):f[0]&&[f[0].id];
  if(ids){out[t.id]=ids;ids.forEach(id=>used.add(id))}});
 return out}
/* won stays empty: a champion who was named never makes the first title change a hot potato */
function crown(b,got){const l=due(b).filter(t=>(got[t.id]||[]).length===per(t));if(!l.length)return;
 l.forEach(t=>{t.holders=got[t.id].slice();t.since=t.last=S.week;t.def=0;delete t.inaug});
 news(`👑 ${nameOf(b)}'s first champions: ${l.map(t=>`${t.holders.map(id=>S.w[id].name).join(' & ')} (${t.n})`).join(', ')}.`);
 if(typeof linSync==='function')linSync('')}
window.champAuto=b=>{b=b||'p';if(due(b).length)crown(b,best(b))};
/* a show's belts in order on the Titles tab: world, midcard, tag */
window.titleOrd=l=>l.slice().sort((x,y)=>ORD.indexOf(KIND(x))-ORD.indexOf(KIND(y)));
window.champsUp=()=>due('p').length>0&&ownList('p').length>=4;

/* ---------------- the screen ---------------- */
let P=null;
function st(){const l=due('p');if(!P||P.k!==S.seed)P={k:S.seed,got:{},act:l[0]&&l[0].id};
 /* a league update can take a belt or a wrestler away while you choose */
 for(const k in P.got)P.got[k]=P.got[k].filter(id=>S.w[id]&&S.w[id].own==='p');if(!l.some(t=>t.id===P.act))P.act=l[0]&&l[0].id;return l}
const need=l=>l.filter(t=>(P.got[t.id]||[]).length<per(t));
window.champsView=function(){const l=st(),A=l.find(t=>t.id===P.act),left=need(l);
 const on=id=>l.find(t=>(P.got[t.id]||[]).includes(id));
 const tile=t=>{const g=P.got[t.id]||[],b=typeof beltImg==='function'&&beltImg(t.id);
  return `<button type="button" class="chb${t===A?' on':''}${g.length===per(t)?' ok':''}" onclick="champAct('${t.id}')" aria-pressed="${t===A}"><small>${LAB[KIND(t)]}</small><span class="chs">${[...Array(per(t))].map((_,i)=>g[i]?`<span class="chc">${tcCard(S.w[g[i]],{noWear:true,nofg:true}).replace(/ tabindex="0" role="button"/,'')}</span>`:'<span class="chc no">?</span>').join('')}</span>${b?`<img src="${b}" alt="">`:''}<b>${esc(t.n)}</b></button>`};
 const mate=A&&per(A)===2&&(P.got[A.id]||[]).length===1?P.got[A.id][0]:null;
 const r=ownList('p').filter(w=>!w.retd).sort((x,y)=>(mate?(inTeam(mate,y.id)?1:0)-(inTeam(mate,x.id)?1:0):0)||y.pop-x.pop);
 const tm=A&&per(A)===2?(S.teams||[]).filter(x=>x.type==='team'&&x.m.filter(id=>S.w[id]&&S.w[id].own==='p').length>=2):[];
 return `${pageHead('Before your first show','Champions','',{sub:'Name one for each belt. Anyone on your roster can hold any of them.'})}
 <div class="chbs">${l.map(tile).join('')}</div>
 ${tm.length?`<div class="chips chtm">${tm.map(x=>`<button type="button" class="chip" onclick="champTeam('${x.id}')">${esc(x.n)}</button>`).join('')}</div>`:''}
 <div class="tcrg">${r.map(w=>{const t=on(w.id);return tcCard(w,{noWear:true,cls:t?'sel':'',tab:t?LAB[KIND(t)]+' champion':mate&&inTeam(mate,w.id)?'Teammate':'',tabc:t?'must':'',cond:`Pop ${Math.round(w.pop)}`,condc:'t',attr:`onclick="champPick('${w.id}')"`})}).join('')}</div>
 <div class="chdock"><button class="btn sec" onclick="champFill()"${left.length?'':' disabled'}>Pick for me</button><button class="btn" onclick="champDone()"${left.length?' disabled':''}>${left.length?`${left.length} belt${left.length>1?'s':''} to go`:'Crown them'}</button></div>`};
const nextBelt=l=>{const n=need(l)[0];if(n)P.act=n.id};
window.champAct=id=>{st();P.act=id;render()};
/* a tap puts them on the lit belt, or takes them off it. Someone on another belt moves to this one */
window.champPick=id=>{const l=st(),t=l.find(x=>x.id===P.act);if(!t||!S.w[id])return;const g=P.got[t.id]||[],had=g.includes(id);
 l.forEach(x=>{if(P.got[x.id])P.got[x.id]=P.got[x.id].filter(y=>y!==id)});
 if(!had){const h=(P.got[t.id]||[]).slice();if(h.length>=per(t))h.shift();h.push(id);P.got[t.id]=h;if(h.length===per(t))nextBelt(l)}
 render()};
window.champTeam=tid=>{const l=st(),t=l.find(x=>x.id===P.act),x=(S.teams||[]).find(x=>x.id===tid);if(!t||!x)return;const ids=x.m.filter(id=>S.w[id]&&S.w[id].own==='p').slice(0,2);
 l.forEach(y=>{if(P.got[y.id])P.got[y.id]=P.got[y.id].filter(id=>!ids.includes(id))});P.got[t.id]=ids;nextBelt(l);render()};
window.champFill=()=>{st();Object.assign(P.got,best('p',P.got));render()};
window.champDone=()=>{const l=st();if(need(l).length)return;crown('p',P.got);P=null;tab='home';save();ANIM=true;render();window.scrollTo(0,0);toast('👑 Your champions are crowned.')};

/* nothing goes live, and no show airs, with a belt nobody was named for */
hookStep('goLive','champs.js',{around(prev,...a){if(champsUp())return render();return prev.apply(this,a)}});
hookStep('airPair','champs.js',{before(){if(S.chp)brands().forEach(b=>champAuto(b))}});

const css=document.createElement('style');css.textContent=`
.chbs{position:sticky;top:var(--chtop,0px);z-index:20;display:grid;grid-template-columns:1fr 1fr 1.5fr;gap:6px;margin:0 -16px;padding:8px 16px;background:#0c0c0f}
.chb{display:flex;flex-direction:column;align-items:center;gap:5px;min-width:0;padding:8px 4px;border:0;border-radius:0;background:#17171b;color:#fff;font:inherit;text-align:center;cursor:pointer;box-shadow:inset 0 0 0 1px #2b2b32}
.chb.on{background:#24211a;box-shadow:inset 0 0 0 2px var(--gold2,#f5cf68)}
.chb small{font-size:11px;color:#a9a6b0}.chb.on small{color:var(--gold2,#f5cf68)}
.chb>b{font-size:12.5px;line-height:1.15;overflow-wrap:anywhere}.chb>img{height:20px;max-width:80%;object-fit:contain}
.chs{display:flex;gap:4px;justify-content:center}.chc{display:block;width:60px;pointer-events:none}html.tcards .chc .tkc{--w:60px;width:60px}html.tcards .chc .tkc :is(.tct,.tcc,.tkst,.tcfg,.tcbelt,.tcbp){display:none}
.chc.no{display:grid;place-items:center;aspect-ratio:3/4;border:1px dashed #55525c;border-radius:6px;color:#77747c;font-size:22px}
.chtm{margin-top:8px}.t-champs{padding-bottom:96px}
.chdock{position:fixed;left:0;right:0;bottom:0;z-index:30;display:grid;grid-template-columns:1fr 2fr;gap:8px;padding:10px 14px calc(10px + env(safe-area-inset-bottom));background:#0c0c0f;border-top:1px solid #2b2b32}.chdock .btn{margin:0;white-space:nowrap}.chdock .btn.sec{padding-left:8px;padding-right:8px}
@media(min-width:1100px){.chbs{--chtop:60px}.chdock{padding-left:max(14px,calc(50% - 360px));padding-right:max(14px,calc(50% - 360px))}.chc{width:92px}html.tcards .chc .tkc{--w:92px;width:92px}}`;
document.head.appendChild(css);
})();
