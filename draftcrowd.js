/* ===================== v443: CROWDS IN THE DRAFT =====================
   - dcTally(b): how many of each crowd a GM has drafted so far (a two-crowd wrestler counts for both), drawn on the
     draft header (yours) and on every team on the Draft board.
   - dcNeed(b,w): how much a pick helps a GM's crowds — every crowd needs wrestlers of its own to get a real match each
     week, and a wrestler who clicks with crowds already on the roster (GRP_M) builds better matchups. Added to
     draftChoice for human GMs only (Auto-pick, Sim rest, Auto-draft me); the offline rival drafts as before.
   Weights stay small next to popularity and skill: they decide between wrestlers of similar quality, never take a
   scrub over a star. */
const DC_G=['tech','blood','flip','chaos','beef'];
/* v642: every wrestler's style serves one crowd (Casuals follow star power, not a style), so the five styles share the roster
   evenly: ~5 of 24 each. */
const DC_SHARE={tech:.2,blood:.2,flip:.2,chaos:.2,beef:.2};
const DC_ONE={tech:'Technical wrestler',blood:'Violent wrestler',flip:'Flippy wrestler',chaos:'Chaotic wrestler',beef:'Beefy wrestler'};
const DC_MANY={tech:'Technical wrestlers',blood:'Violent wrestlers',flip:'Flippy wrestlers',chaos:'Chaotic wrestlers',beef:'Beefy wrestlers'};
const DC_FILL={tech:9,blood:9,flip:9,chaos:9,beef:8};
function dcCounts(b){const c={tech:0,blood:0,flip:0,chaos:0,beef:0,und:0};
 (typeof ownList==='function'?ownList(b):[]).forEach(w=>fgOf(w).forEach(g=>{if(c[g]!=null)c[g]++}));return c}
function dcTargets(b){const n=ownList(b).length+(typeof picksLeft==='function'?picksLeft(b):0);const t={};
 DC_G.forEach(g=>t[g]=Math.max(2,Math.round(n*DC_SHARE[g])));return t}
function dcNeed(b,w){const gs=fgOf(w).filter(g=>DC_G.includes(g));if(!gs.length)return {v:1,why:''};
 const c=dcCounts(b),t=dcTargets(b);let v=0,why='',top=0;
 gs.forEach(g=>{const gap=Math.max(0,t[g]-c[g]);const f=gap>0?gap/t[g]*DC_FILL[g]:0;if(f>top){top=f;why=c[g]===0?`your first ${DC_ONE[g]}`:`you need more ${DC_MANY[g]}`}});
 if(!ownList(b).length)why='';v+=top;if(gs.length>1)v+=gs.filter(g=>c[g]<t[g]).length>1?1.5:0;
 /* clicks with wrestlers you already have */
 const mine=ownList(b);let click=0,clash=0;
 if(typeof grpPair==='function')mine.forEach(o=>{let best=-99;fgOf(o).forEach(x=>gs.forEach(y=>best=Math.max(best,grpPair(x,y))));if(best>=5)click++;else if(best<0)clash++});
 v+=Math.min(3,click)*1.2;if(mine.length>=3&&clash>mine.length/2)v-=2.5;
 return {v,why}}
function dcTally(b,cls){const c=dcCounts(b),t=dcTargets(b);
 const it=DC_G.map(g=>`<span class="fgw dct${c[g]?'':' z'}" title="${FG_S[g]}: ${c[g]} drafted">${fgLbl(g,`<b>${c[g]}</b>${FG_S[g]}`)}</span>`);
 if(c.und)it.push(`<span class="fgw dct" title="Undiscovered: ${c.und} drafted">${fgLbl('und',`<b>${c.und}</b>Undiscovered`)}</span>`);
 return `<div class="dcrowd ${cls||''}">${it.join('')}</div>`}
/* v444: the compact roster strip — men, women and the five crowds as small tiles, numbers only; tiles you're behind on
   for this point in the draft are lit. Used on the draft header (yours) and every team on the Draft board. */
function dcShort(b){const own=ownList(b),n=own.length,fin=n+(typeof picksLeft==='function'?picksLeft(b):0),pr=fin?n/fin:0;
 const c=dcCounts(b),t=dcTargets(b),o={};DC_G.forEach(g=>o[g]=c[g]<Math.floor(t[g]*pr+.5));
 const wn=own.filter(w=>w.g==='F').length;o.F=!oneDiv()&&n>=3&&wn/n<.3;return o}
/* Team strips filter drafted picks; the pinned strip filters available picks using the existing draft filters. */
let dtf='all';
function dcHas(w,f){return !f||f==='all'?true:f==='M'||f==='F'?sexOf(w)===f:f==='f'||f==='h'?w.al===f:fgOf(w).includes(f)}
function dcF(k){dtf=dtf===k&&dv==='teams'?'all':k;dv='teams';render()}
function dcPoolKey(k){return k==='M'||k==='F'?'g':k==='f'||k==='h'?'al':'fg'}
function dcPoolF(k){const f=dcPoolKey(k),same=dv==='pick'&&FL[f]===k;dv='pick';FL[f]=same?'all':k;render()}
function dcFilterName(f,n){const one=n===1;return f==='M'?(one?'man':'men'):f==='F'?(one?'woman':'women'):f==='f'?(one?'face':'faces'):f==='h'?(one?'heel':'heels'):(one?DC_ONE[f]:DC_MANY[f])||(FG_S[f]?FG_S[f]+(one?' wrestler':' wrestlers'):'wrestlers')}
function dcFilterChips(){const own=ownList('p'),c=dcCounts('p'),m=own.filter(w=>sexOf(w)==='M').length;
 const o=[['all','All'],['M',`Men ${m}`],['F',`Women ${own.length-m}`],['f',`Faces ${own.filter(w=>w.al==='f').length}`],['h',`Heels ${own.filter(w=>w.al==='h').length}`]].concat(DC_G.map(g=>[g,`${FG_S[g]} ${c[g]}`]));if(c.und)o.push(['und',`Undiscovered ${c.und}`]);
 return chips('dtf',o,dtf).replace('class="chips"','class="chips dtfc"')}
function dcStrip(b,cls,opt){opt=opt||{};const own=ownList(b),c=dcCounts(b),sh=dcShort(b),m=own.filter(w=>sexOf(w)==='M').length,f=own.length-m;
 const tile=(k,ic,n,ti)=>{const on=opt.pool?dv==='pick'&&FL[dcPoolKey(k)]===k:dv==='teams'&&dtf===k;return `<button type="button" class="dcs${sh[k]?' need':''}${n?'':' z'}${on?' on':''}" onclick="${opt.pool?'dcPoolF':'dcF'}('${k}')" title="${ti}: ${n}${sh[k]?' — short':''}" aria-label="${ti}: ${n} drafted; filter ${opt.pool?'available':'drafted'} wrestlers" aria-pressed="${on}"><span class="dcn">${ic}<b>${n}</b></span><span class="dcl">${ti}</span></button>`};
 const faces=own.filter(w=>w.al==='f').length;
 return `<div class="dcstrip${opt.need?' dcneed':''}${oneDiv()&&!c.und?'':' dcwide'} ${cls||''}">${oneDiv()?'':`${tile('M','<i class="dcg">M</i>',m,'Men')}${tile('F','<i class="dcg">W</i>',f,'Women')}<span class="dcsep"></span>`}${DC_G.map(g=>tile(g,`<i class="fg-${g}">${fgIc(g)}</i>`,c[g],FG_S[g])).join('')}${c.und?tile('und',`<i class="fg-und">${fgIc('und')}</i>`,c.und,'Undiscovered'):''}${tile('f',giHtml('😇'),faces,'Faces')}${tile('h',giHtml('😈'),own.length-faces,'Heels')}</div>`}
/* v588: the roster strip and cap room pinned under the top bar on every draft screen (league, solo and the supplemental draft) */
function dcPin(capHtml){return `<div class="dpin">${dcStrip('p','',{need:true,pool:true})}${capHtml||''}</div>`}
function dcPinTop(){
 const header=document.querySelector('header.top'),pin=document.querySelector('.dpin');
 const style=document.documentElement.style;
 // Overlap the header edge by one pixel to cover subpixel rounding while scrolling.
 if(header)style.setProperty('--toph',(header.offsetHeight-1)+'px');
 if(pin)style.setProperty('--dpinh',pin.offsetHeight+'px');
}
if(typeof render==='function')hookStep('render','draftcrowd.js: pin height',{after(){try{if(S&&S.phase==='draft')dcPinTop()}catch(e){}}});
/* the browser tab says when it's your pick in a league, so a GM in another tab or window sees it */
let dcTitle0=null;
function dcTabTitle(){if(dcTitle0==null)dcTitle0=document.title;let t=dcTitle0;try{if(S&&S.phase==='draft'&&typeof ON==='function'&&ON()&&onClock()==='p')t='● Your pick — '+dcTitle0}catch(e){}if(document.title!==t)document.title=t}
if(typeof render==='function')hookStep('render','draftcrowd.js: tab title',{after(){try{dcTabTitle()}catch(e){}}});
window.addEventListener('resize',()=>{try{if(S&&S.phase==='draft')dcPinTop()}catch(e){}});
/* how much a GM wants a wrestler right now: talent, upside, crowd needs, over-budget penalty (Auto-pick adds noise) */
function dcScore(b,w,allow,mine,n){n=n||dcNeed(b,w);return w.pop*.5+w.ring*.35+w.mic*.15+room(w.ring)*UPS_K+(isChamp(w.id)?8:0)+(mine.some(o=>inTeam(o.id,w.id))?6:0)+n.v-Math.max(0,mkt(w)-allow)*.9}
/* v595: Top picks for you — the draft's short list: the best fits for what your roster still needs, within your price
   range (this pick's share of your cap room, front-loaded by pickBudget), ranked like Auto-pick without its dice. Each row says why. */
const DC_TOP_N=6,DC_TOP_PRICE=1.15;
function dcTop(b,skip){try{if(!S.draft)return [];const mine=ownList(b);const allow=pickBudget(b);
 let pool=flApply(Object.values(S.w).filter(w=>inPool(w)&&w.id!==skip&&capOk(w,b)));const inRange=pool.filter(w=>mkt(w)<=allow*DC_TOP_PRICE);if(inRange.length>=3)pool=inRange;
 const wn=mine.filter(w=>w.g==='F').length,needF=!oneDiv()&&mine.length>=3&&wn/mine.length<.3;
 return pool.map(w=>{const n=dcNeed(b,w);let v=dcScore(b,w,allow,mine,n);if(needF&&w.g==='F')v+=6;
  const why=[];if(n.why)why.push(n.why.replace(/^you need more /,'more ').replace(/^more (.+) wrestlers$/,'you need $1').replace(/^your first /,'first '));if(needF&&w.g==='F')why.push('women\'s division');
  return {w,v,why}}).sort((a,c)=>c.v-a.v).slice(0,DC_TOP_N).map(x=>{const more=dcWhyMore(x.w,allow,mine,x.why.length?1:2);x.why=x.why.concat(more).slice(0,2).join(' · ')||'solid all-rounder';return x})}catch(e){console.warn('top picks',e);return []}}
/* what sets a wrestler apart, so no two rows read alike: a title, a tag partner you already have, where they rank among
   everyone left on the board (the best talker left, top-5 in-ring), and how the price sits against this pick's budget */
function dcWhyMore(w,allow,mine,n){const out=[];const t=titlesOf(w.id)[0];if(t)out.push(`holds the ${t.n}`);
 const p=mine.find(o=>inTeam(o.id,w.id));if(p)out.push(`tags with ${p.name}`);
 const left=Object.values(S.w).filter(x=>inPool(x));const rk=k=>1+left.filter(x=>x[k]>w[k]).length,tie=k=>left.some(x=>x!==w&&x[k]===w[k]);
 const st=[['pop','biggest star','draw'],['ring','best in-ring worker','in-ring'],['mic','best talker','talker']].map(([k,one,top])=>({k,one,top,r:rk(k)})).sort((a,b)=>a.r-b.r)[0];
 if(st.r===1&&!tie(st.k))out.push(`${st.one} left`);else if(st.r<=5)out.push(`top-5 ${st.top} left`);
 else if(sexOf(w)==='F'){const r=1+left.filter(x=>sexOf(x)==='F'&&ovr(x)>ovr(w)).length;if(r<=3)out.push(r===1?'best woman left':`top-3 woman left`)}
 if(isFinite(allow)&&!(S.draft&&S.draft.rd)){const c=mkt(w),d=Math.round(allow-c);if(d>=2)out.push(`${money(d)} under budget`);else if(d<=-2)out.push(`${money(-d)} over budget`)}
 return out.slice(0,n)}
function dcTopHtml(skip){const l=dcTop('p',skip);if(!l.length)return '';
 return `<div class="h small dcth">Top picks for you <span>best fits for your roster, in order</span></div><div class="bboard dctop">${l.map((x,i)=>`<button class="bbr ${x.w.al==='f'?'fc':'hl'}" onclick="showW('${x.w.id}')"><span class="bbk">${i+1}</span><span class="fav">${portrait(x.w)}</span><span class="bbn"><b>${esc(x.w.name)}</b><small>${fgOf(x.w).map(g=>`<span class="fg-${g}">${fgIc(g)}</span>`).join('')}${esc(x.why)}</small></span><span class="bbo">${ovr(x.w)}</span><span class="bbm">${dPrice(x.w)}</span></button>`).join('')}</div>`}
/* draftChoice + crowd needs for human GMs; Auto-pick says why */
if(typeof draftChoice==='function'){hookStep('draftChoice','draftcrowd.js',{around(dc0,...args){let [brand]=args;
 if(!S.draft)return dc0.apply(this,args);
 try{let pool=Object.values(S.w).filter(w=>inPool(w));const mine=ownList(brand);
  const fit=pool.filter(w=>capOk(w,brand));pool=fit.length?fit:pool.sort((a,b)=>mkt(a)-mkt(b)).slice(0,1);
  const allow=pickBudget(brand);
  const wn=mine.filter(w=>w.g==='F').length;const needF=!oneDiv()&&mine.length>=3&&wn/mine.length<.3;
  const cand=needF?pool.filter(w=>w.g==='F'):pool;const list=cand.length?cand:pool;
  let best=null,bv=-1e9,bw='';list.forEach(w=>{const n=dcNeed(brand,w);const v=dcScore(brand,w,allow,mine,n)+R(0,aiq(brand).noise);if(v>bv){bv=v;best=w;bw=n.why}});
  if(best)window.__dcWhy=bw;return best}catch(e){console.warn('draft crowds',e);return dc0.apply(this,args)}}})}
if(typeof autoPick==='function'){autoPick=window.autoPick=function(){if(mpLocked())return;if(onClock()!=='p')return;window.__dcWhy='';const c=draftChoice('p');if(!c)return;const why=window.__dcWhy;pDraft(c.id);
 if(c.own==='p')toast(why?`Auto-pick: ${c.name} — ${why}.`:`Auto-pick: ${c.name}.`)}}
Object.assign(window,{dcWhyMore,dcHas,dcF,dcPoolF,dcFilterChips,dcFilterName,DC_SHARE,dcCounts,dcNeed,dcTally,dcStrip,dcPin,dcPinTop,dcScore,dcTop,dcTopHtml});
(function(){const s=document.createElement('style');s.textContent=`
.dcrowd{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:8px;font-size:12.5px}
.dcrowd .dct b{margin:0 .3em 0 0;color:#fff;font-weight:800}
.dcrowd .dct.z{opacity:.45}
.dteam .dcrowd{margin:6px 0 2px;font-size:11.5px}
.dcth span{margin-left:8px;font:600 12px/1 'Barlow',sans-serif;letter-spacing:0;text-transform:none;color:var(--mut)}
.dctop .bbk{flex:none;width:16px;font:900 italic 18px/1 'BC',sans-serif;color:#6d6860}
.dcstrip .dcl{display:none}
.dctop .bbr,.dtl .bbr{min-height:52px;padding-top:7px;padding-bottom:7px}.dctop .bbn,.dtl .bbn{display:flex;flex-direction:column;gap:3px}.dctop .bbn b,.dtl .bbn b{font-weight:600}.dctop .bbn,.dtl .bbn{white-space:normal}html.tcards.lk-hy .dctop .fav,html.tcards.lk-hy .dtl .fav{flex:none;width:34px;height:46px}.dctop .bbn small,.dtl .bbn small{display:flex;align-items:center;gap:5px;font:600 12px/1.2 'Barlow',sans-serif;color:var(--mut)}.dctop .bbn small .fgi,.dtl .bbn small .fgi{width:14px;height:14px;margin:0}
.dtl .bbk{flex:none;width:30px;font:900 italic 16px/1 'BC',sans-serif;color:#6d6860}.dtl .bbm{color:var(--mut)}
.dcstrip{display:flex;align-items:stretch;gap:4px;margin:10px 0 0;flex-wrap:nowrap}
.dcstrip .dcs{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:3px;padding:6px 0;background:rgba(0,0,0,.35);border:0;border-radius:0;border-bottom:2px solid transparent;font:800 italic 16px/1 'BC',sans-serif}
.dcstrip .dcs b{color:#fff}.dcstrip .dcs.z b{color:#6d6860}
.dcstrip .dcs.need{background:rgba(229,70,59,.14);border-bottom-color:#e5463b}
.dcstrip .dcs{cursor:pointer}.dcstrip .dcs.on{background:#2a2412;border-bottom-color:var(--gold2)}
.dtfc{margin:0 -16px 10px}body:not(.tv) main .chips.dtfc{margin-bottom:12px}
.dcstrip .dcs .fgi,.dcstrip .dcs svg.gi{width:17px;height:17px;margin:0;vertical-align:0}
.dcstrip .dcg{font:800 italic 13px/1 'BC',sans-serif;color:#9a958c;font-style:italic}
.dcstrip .dcsep{flex:0 0 4px}
@media(max-width:540px){.dcstrip{gap:3px}.dcstrip .dcs{gap:2px}.dcstrip .dcn{gap:2px}.dcstrip.dcwide{flex-wrap:wrap}.dcstrip.dcwide .dcs{flex:1 0 17%}.dcstrip.dcwide .dcsep{display:none}}
.dcstrip .dcn{display:flex;align-items:center;gap:3px}
.dpin{position:sticky;top:var(--toph,56px);z-index:6;margin:-6px 0 12px;padding:8px 10px 9px;background:#121317;border-bottom:1px solid #2a2a30}
.dpin .dcstrip{margin:0}
.dpin .capline{display:flex;justify-content:space-between;gap:8px;align-items:baseline;font-size:13px;margin-top:7px}
.dpin .capline .bar{flex:1}
.dteam .dcstrip{margin:6px 0 4px}.dteam .dcstrip .dcs{font-size:14px;padding:4px 0}
.dhead .dhd{display:flex;align-items:flex-end;justify-content:space-between;gap:10px}
.dhead .dround.dsm{font-size:38px;margin:2px 0 6px;white-space:nowrap}.dhead .dround.dsm small{font-size:.5em;margin-left:.25em;-webkit-text-fill-color:#8a8580;color:#8a8580}
.dhead .capline{display:flex;justify-content:space-between;gap:8px;align-items:baseline;font-size:14px}
.dhead .capbox .bar{margin-top:6px}
`;document.head.appendChild(s)})();
