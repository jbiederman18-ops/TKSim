/* ===================== BATTLE FOR MEATOPIA: THE CAST SCREEN AND THE EDITOR =====================
   A Battle for Meatopia game (S.sbs, data in sbs.js) opens on the cast (S.phase 'rookies', drawn by sbsView): every character is a card
   you can edit, switch off (w.out) or put back as they were, and you can add your own (w.sbo). Everything about them can be
   changed until the draft starts (sbsStart). After that a wrestler changes only by playing, except their name, tagline and look.
   YOUR CAST: what you change is kept on this device (LIB: who's off, the edits, your own wrestlers), so the next Battle for Meatopia
   game opens on the cast you left. A game keeps its own copy: later edits never touch a game under way.
   Loaded after looks.js, whose editor pieces (lookTabs, lookBody, lookCard) it uses. */
'use strict';
(function(){
const LIB='tksim_sbs',NAME_MAX=80,BIO_MAX=80,LO=20,HI=99;
const STATS=[['ring','In-ring'],['mic','Mic'],['pop','Popularity']],STYLES=['tech','blood','flip','chaos','beef'];
const num=v=>clamp(Math.round(+v)||LO,LO,HI);
/* ---------------- the cast you keep ---------------- */
/* what makes someone who they are: the part you can edit, and all that's kept */
const rec=w=>({id:w.id,name:w.name,bio:w.bio||'',g:sexOf(w),al:w.al,fgc:w.fgc,ring:w.ring,mic:w.mic,pop:w.pop,trS:w.trS,look:lookClean((w.look||{})[w.al],w)});
function put(w,r){const g=r.g==='F'?'F':'M';Object.assign(w,{name:String(r.name||'').trim().slice(0,NAME_MAX)||w.name,bio:String(r.bio||'').trim().slice(0,BIO_MAX),g:'M',al:r.al==='h'?'h':'f',fgc:STYLES.includes(r.fgc)?r.fgc:'beef',
  ring:num(r.ring),mic:num(r.mic),pop:num(r.pop)});
 if(g==='F')w.sx='F';else delete w.sx;w.st=SBS_ST[w.fgc];w.pop0=w.pop;w.trS=TRAITS[r.trS]&&(r.trS!=='hilite'||w.fgc==='flip')?r.trS:'work';w.look={[w.al]:lookClean(r.look,w)};delete w.lk;w.tr=trDeal(w);return w}
const fresh=r=>{const w=mkW(['New wrestler','M','te','f',60,60,60].join('|'));w.id=r.id;w.sbo=1;return put(w,r)};
const libGet=()=>{try{const l=JSON.parse(LS.get(LIB)||'{}');return {off:Array.isArray(l.off)?l.off:[],ed:l.ed&&typeof l.ed==='object'?l.ed:{},own:Array.isArray(l.own)?l.own:[]}}catch(e){return {off:[],ed:{},own:[]}}};
const orig=id=>{const l=sbsCast().find(l=>'sbs-'+slug(l.split('|')[0])===id);return l?sbsMake(l):null};
const changed=w=>{const o=orig(w.id);return !!o&&JSON.stringify(rec(o))!==JSON.stringify(rec(w))};
function libPut(){const l={v:1,off:[],ed:{},own:[]};Object.values(S.w).forEach(w=>{if(w.out)l.off.push(w.id);if(w.sbo)l.own.push(rec(w));else if(changed(w))l.ed[w.id]=rec(w)});LS.set(LIB,JSON.stringify(l))}
/* a new game's wrestlers: the cast as you last left it */
window.sbsRoster=function(st){const l=libGet(),add=w=>{if(l.off.includes(w.id))w.out=1;st.w[w.id]=w};
 sbsCast().forEach(x=>{const w=sbsMake(x);add(l.ed[w.id]?put(w,l.ed[w.id]):w)});
 l.own.forEach(r=>{if(r&&/^sbo-[a-z0-9]+$/.test(r.id))add(fresh(r))})};

/* ---------------- the cast screen ---------------- */
const need=()=>24*brands().length;/* the rounds in a two-GM draft (startDraft) */
let SHOW='all',Q='';
const inDraft=()=>Object.values(S.w).filter(w=>!w.out);
const pre=()=>sbsOn()&&S.phase==='rookies';
const pass=w=>(SHOW==='all'||(SHOW==='on'?!w.out:SHOW==='off'?!!w.out:!!w.sbo))&&(!Q||w.name.toLowerCase().includes(Q));
window.sbsView=function(){const all=Object.values(S.w).sort((a,b)=>!!b.sbo-!!a.sbo||ovr(b)-ovr(a)||(a.name<b.name?-1:1)),n=inDraft().length,short=need()-n;
 const count={all:all.length,on:n,off:all.length-n,own:all.filter(w=>w.sbo).length};
 const chip=(k,t)=>`<button class="chip ${SHOW===k?'on':''}" aria-pressed="${SHOW===k}" onclick="sbsShow('${k}')">${t} ${count[k]}</button>`;
 const l=all.filter(pass);
 return pageHead('Battle for Meatopia','The cast',`<b>${n}</b><small>in the draft</small>`,{sub:'Tap anyone to change them. Once the draft starts, only names and looks can change.'})+
 `<div class="card sbbar"><div class="flbar"><input id="sbq" type="search" placeholder="Search by name…" value="${esc(Q)}" oninput="sbsFind(this)"></div>
 <div class="chips">${chip('all','All')}${chip('on','In')}${chip('off','Out')}${chip('own','Yours')}</div>
 <div class="row"><button class="btn sec" onclick="sbsEdit()">+ Add your own</button><button class="btn sec" onclick="sbsReset()">Reset the cast</button></div></div>
 <div class="sbgrid">${l.map(w=>`<div class="sbc${w.out?' out':''}"><div class="sbp" onclick="sbsEdit('${w.id}')">${tcCard(w,{noWear:true,cond:w.sbo?'Yours':FG_S[w.fgc],condc:'t'})}</div><button class="chip ${w.out?'':'on'}" aria-pressed="${!w.out}" aria-label="${esc(w.name)}: ${w.out?'out of':'in'} the draft" onclick="sbsFlip('${w.id}')">${w.out?'Out':'In'}</button></div>`).join('')||'<p class="muted">Nobody here.</p>'}</div>
 <div class="sbgo"><button class="btn" ${short>0?'disabled':''} onclick="sbsStart()">Start the draft</button>${short>0?`<span class="muted tiny">The draft needs ${need()} wrestlers. Bring in ${short} more.</span>`:''}</div>`};
window.sbsShow=k=>{SHOW=k;render()};
let QT=0;
window.sbsFind=e=>{Q=e.value.trim().toLowerCase();clearTimeout(QT);QT=setTimeout(()=>{const p=e.selectionStart;render();const n=document.getElementById('sbq');if(n){n.focus();try{n.setSelectionRange(p,p)}catch(_){}}},180)};
window.sbsFlip=id=>{const w=pre()&&S.w[id];if(!w)return;if(w.out)delete w.out;else w.out=1;libPut();save();render()};
window.sbsReset=()=>{if(!pre()||!confirm('Put every original character back as they started, and in the draft? Wrestlers you added stay.'))return;
 Object.values(S.w).forEach(w=>{if(!w.sbo)delete S.w[w.id]});sbsCast().forEach(x=>{const w=sbsMake(x);w.tr=trDeal(w);S.w[w.id]=w});libPut();save();render();toast('The cast is back to the original.')};
/* everyone who's out leaves this game, the teams form, and the draft opens */
window.sbsStart=function(){if(!pre()||inDraft().length<need())return;
 Object.values(S.w).forEach(w=>{if(w.out)delete S.w[w.id];else{w.pop0=w.pop;w.tr=trDeal(w)}});
 SBS_TEAMS.forEach(([n,type,m])=>{const l=m.map(x=>'sbs-'+slug(x)).filter(id=>S.w[id]);if(l.length>1)S.teams.push({id:'t'+(S.nid++),n,type,m:l})});
 news(`🐟 Battle for Meatopia: ${Object.keys(S.w).length} wrestlers, one division, and every title open to everyone. Draft your roster and win the fan war on the road to ${SBS_PPV_NAMES.mania} and ${SBS_PPV_NAMES.allin}.`);
 startDraft();render();window.scrollTo(0,0)};

/* ---------------- the editor ---------------- */
let E=null;
window.sbsEdit=function(id){if(!pre())return;const w=id&&S.w[id];
 if(w)E=Object.assign(rec(w),{isNew:false});
 else{E={id:'sbo-'+Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36),isNew:true,name:'',bio:'',g:Math.random()<.5?'M':'F',al:'f',fgc:pick(STYLES),ring:75,mic:75,pop:75,trS:'work'};E.look=lookRandom(E)}
 E.tab='who';draw(true)};
const price=()=>moSal(mkt({ring:E.ring,mic:E.mic,pop:E.pop}));
function draw(first){const seg=(k,l)=>`<div class="chips">${l.map(([v,n])=>`<button type="button" class="chip ${E[k]===v?'on':''}" aria-pressed="${E[k]===v}" onclick="sbsSet('${k}','${v}')">${n}</button>`).join('')}</div>`;
 const w=!E.isNew&&S.w[E.id],tr=Object.keys(TRAITS).filter(k=>k!=='hilite'||E.fgc==='flip'),grp=(n,l)=>l.length?`<optgroup label="${n}">${l.map(k=>`<option value="${k}" ${k===E.trS?'selected':''}>${esc(TRAITS[k].n)}</option>`).join('')}</optgroup>`:'';
 const who=()=>`<label for="sbB">Tagline</label><input id="sbB" maxlength="${BIO_MAX}" placeholder="One line about them" value="${esc(E.bio)}" oninput="sbsText('bio',this.value)">
 <label>Wrestler</label>${seg('g',[['M','Man'],['F','Woman']])}<label>Alignment</label>${seg('al',[['f','Face'],['h','Heel']])}
 <label>Style</label>${seg('fgc',STYLES.map(k=>[k,FG_S[k]]))}
 ${STATS.map(([k,n])=>`<label for="sb_${k}">${n} <b class="gold" id="sbv_${k}">${E[k]}</b></label><input type="range" id="sb_${k}" min="${LO}" max="${HI}" value="${E[k]}" oninput="sbsStat('${k}',this.value)">`).join('')}
 <p class="muted tiny">Draft price: <b id="sbPrice">${price()}</b></p>
 <label for="sbT">Starting trait</label><select id="sbT" onchange="sbsSet('trS',this.value)">${grp(`${FG_S[E.fgc]} traits`,tr.filter(k=>TRAITS[k].g===E.fgc))}${grp('Any style',tr.filter(k=>!TRAITS[k].g))}${grp('Other styles',tr.filter(k=>TRAITS[k].g&&TRAITS[k].g!==E.fgc))}</select><p class="muted tiny">${esc(TRAITS[E.trS].d)}</p>`;
 openModal(`<div class="lkhd">${lookCard(E,E.look,E.name)}<div class="lkside"><div class="h mhd">${E.isNew?'Add your own':'Edit wrestler'}</div>
 <label for="sbN">Ring name</label><input id="sbN" maxlength="${NAME_MAX}" placeholder="Ring name" value="${esc(E.name)}" oninput="sbsText('name',this.value)">
 <button type="button" class="btn sec" onclick="sbsDice()">🎲 Random look</button></div></div>
 ${lookTabs(E.tab,'sbsTab',['who','Wrestler'])}${E.tab==='who'?who():lookBody(E,E.look,E.tab,'sbsLook')}
 <button class="btn mt" onclick="sbsSave()">${E.isNew?'Add to the cast':'Save changes'}</button>${w&&w.sbo?`<button class="btn sec danger" onclick="sbsDel()">Delete</button>`:w&&changed(w)?`<button class="btn sec" onclick="sbsOrig()">Back to the original</button>`:''}<button class="btn ghost" onclick="closeModal()">Cancel</button>`,!first)}
window.sbsText=(k,v)=>{E[k]=v;if(k==='name'){const n=document.querySelector('#modal .lkcard .tcn');if(n){if(n.closest('.pxc'))n.outerHTML=cardName(v||'Ring name');else n.textContent=v||'Ring name'}}};
window.sbsStat=(k,v)=>{E[k]=num(v);const b=document.getElementById('sbv_'+k),p=document.getElementById('sbPrice');if(b)b.textContent=E[k];if(p)p.textContent=price()};
window.sbsSet=(k,v)=>{E[k]=v;if(k==='g')E.look=lookClean(E.look,E);if(E.trS==='hilite'&&E.fgc!=='flip')E.trS='work';draw()};
window.sbsLook=(k,v)=>{lookPut(E.look,k,v,E);draw()};window.sbsTab=t=>{E.tab=t;draw()};window.sbsDice=()=>{E.look=lookRandom(E);draw()};
/* two wrestlers can't share a name: results and news go by it */
const taken=(name,id)=>Object.values(S.w).some(w=>w.id!==id&&w.name.trim().toLowerCase()===name.trim().toLowerCase());
window.sbsSave=()=>{if(!pre()||!E)return;const n=E.name.trim();if(!n)return toast('Give your wrestler a ring name.');if(taken(n,E.id))return toast(`There's already a ${n}.`);
 if(E.isNew)S.w[E.id]=fresh(E);else if(S.w[E.id])put(S.w[E.id],E);const add=E.isNew;E=null;libPut();save();closeModal();render();toast(add?`${n} joins the cast.`:`${n} is saved.`)};
window.sbsDel=()=>{const w=pre()&&E&&S.w[E.id];if(!w||!w.sbo||!confirm(`Delete ${w.name} for good?`))return;delete S.w[w.id];E=null;libPut();save();closeModal();render()};
window.sbsOrig=()=>{const o=pre()&&E&&orig(E.id);if(!o)return;const out=S.w[o.id]&&S.w[o.id].out;o.tr=trDeal(o);if(out)o.out=1;S.w[o.id]=o;E=null;libPut();save();closeModal();render();toast(`${o.name} is back to the original.`)};

/* ---------------- once the season is on: a new name ---------------- */
window.sbsName=function(id){const w=S.w[id];if(!sbsOn()||!w||w.own!=='p'||mpLocked())return;
 openModal(`<div class="h mhd">Change name</div><label for="sbN">Ring name</label><input id="sbN" maxlength="${NAME_MAX}" value="${esc(w.name)}"><label for="sbB">Tagline</label><input id="sbB" maxlength="${BIO_MAX}" placeholder="One line about them" value="${esc(w.bio||'')}">
 <button class="btn mt" onclick="sbsNameSave('${id}')">Save</button><button class="btn ghost" onclick="showW('${id}')">Cancel</button>`)};
window.sbsNameSave=function(id){const w=S.w[id];if(!sbsOn()||!w||w.own!=='p'||mpLocked())return;const n=document.getElementById('sbN').value.trim();if(!n)return toast('Give your wrestler a ring name.');if(taken(n,id))return toast(`There's already a ${n}.`);
 w.name=n;w.bio=document.getElementById('sbB').value.trim();save();render();showW(id)};

/* ---------------- one division (sbs.js) ---------------- */
/* anyone who joins later (a prospect, a created wrestler) moves into it; anyone sent to ROH goes back to ROH's own men's and women's divisions */
function sbsFix(){if(!sbsOn())return;Object.values(S.w).forEach(w=>{if(w.g==='F'){w.sx='F';w.g='M'}});
 Object.values(S.farm||{}).forEach(f=>Object.values(f&&f.r||{}).forEach(w=>{if(w.sx){w.g=w.sx;delete w.sx}}))}
window.sbsFix=sbsFix;
hookStep('render','sbsmode.js: one division',{before(){sbsFix();document.documentElement.classList.toggle('mtp',sbsOn())}});
hookStep('endWeek','sbsmode.js: one division',{before(){sbsFix()}});
hookStep('airPair','sbsmode.js: one division',{before(){sbsFix()}});

const st=document.createElement('style');st.textContent=`
.sbgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:14px 8px;padding-bottom:20px}
.sbc{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0}.sbp{cursor:pointer;width:100%;display:flex;justify-content:center}html.tcards .sbgrid .tkc{--w:108px}
.sbc .chip{min-width:64px}.sbc.out .sbp{opacity:.35;filter:grayscale(1)}
.sbbar .chips{margin:12px 0;padding:0}.sbbar .btn{margin-top:0}
.sbgo{position:sticky;bottom:0;z-index:4;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 0 calc(10px + env(safe-area-inset-bottom));background:var(--bg,#0b0b0e)}.sbgo .btn{margin:0}
.pf-bio{margin-top:6px;font-size:14px;line-height:1.35;color:var(--text)}
/* the home cities, on the same pixels as the wrestler in front of them */
img.ct-tech{background:url(city-tech.webp) 50% 18%/cover}img.ct-blood{background:url(city-blood.webp) 50% 18%/cover}img.ct-flip{background:url(city-flip.webp) 50% 18%/cover}img.ct-chaos{background:url(city-chaos.webp) 50% 18%/cover}img.ct-beef{background:url(city-beef.webp) 50% 18%/cover}
.mcfg img[class^=ct-]{background:none}
/* the staff, drawn like the cast (staffPic, sbs.js) */
html.mtp .nexav{background-image:url(px-netexecs.webp)}html.mtp .nexav.m-happy{background-image:url(px-netexecs-happy.webp)}html.mtp .nexav.m-party{background-image:url(px-netexecs-party.webp)}html.mtp .nexav.m-down{background-image:url(px-netexecs-down.webp)}
html.mtp #modal .nexboard{background-image:url(px-netboard.webp)}html.mtp #modal .nexboard.m-happy{background-image:url(px-netboard-happy.webp)}html.mtp #modal .nexboard.m-party{background-image:url(px-netboard-party.webp)}html.mtp #modal .nexboard.m-down{background-image:url(px-netboard-down.webp)}
html.mtp .xrav{background:#1d4c58 url(px-x-redditino.webp) 50% 12%/190% auto no-repeat}html.mtp .xrav.xrm{background:#1d4c58}html.mtp .xrav.xrm img{object-fit:cover;object-position:50% 8%}
html.mtp .xr-ph .tcf{background:#1d4c58}html.tcards.mtp .xr-ph .tkc .tcp{inset:0}html.tcards.mtp .xr-ph .tkc .tcp img{object-fit:cover;object-position:50% 0}html.mtp #tut .tut-av,html.mtp #modal .cmp-who img{background:#22304a;object-position:50% 12%}
.fgi.fgpx{fill:currentColor;stroke:none;shape-rendering:crispEdges}
/* the card: nothing written over the wrestler. A plate in the city's colours holds the words, and the style's mark hangs on its edge */
.tkc.pxc{--ct:#4a90d8;--pl:#0e1c34}.pxc.blood{--ct:#d83848;--pl:#2a0c18}.pxc.flip{--ct:#2fa860;--pl:#0a2820}.pxc.chaos{--ct:#8c50d8;--pl:#1e0f3c}.pxc.beef{--ct:#d8902c;--pl:#2e1a0c}
.tkc.pxc .tcf.ph::after,.tkc.pxc .tkst::before{display:none}
.tkc.pxc .tcb{background:var(--pl);border-top:max(2px,calc(var(--w)*.021)) solid var(--ct);padding:calc(var(--w)*.03) 4px calc(var(--w)*.035) 10px}
.tkc.pxc .tcn{font-size:calc(var(--w)*var(--fs));line-height:.95;text-shadow:none}.pxc .tcn span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;text-wrap:balance}.pxc .tcn.one span{display:block;white-space:nowrap;text-overflow:ellipsis;overflow-wrap:normal}
.pxc .tcn small{display:block;font-size:calc(var(--w)*var(--fs));line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:color-mix(in srgb,var(--ct) 45%,#fff)}
.tkc.pxc :is(.tkst,.tcc){text-shadow:none}.tkc.pxc .tkst{margin-top:calc(var(--w)*.02)}.tkc.pxc .tcc{font-size:calc(var(--w)*.095)}.tkc.pxc .tkst+.tcc{margin-top:calc(var(--w)*.01)}
.tkc.pxc .tcfg{position:absolute;left:5px;bottom:100%;margin:0;gap:0}.tkc.pxc .tcfg i[class]{background:var(--ct);color:#fff6e0;box-shadow:none}.tkc.pxc .tcfg i.fg-ace{background:var(--gold);color:#1b1406}.tkc.pxc .tcfg .fgi{width:80%;height:80%}
.tkc.pxc .tcgo{top:auto;bottom:100%}.tkc.pxc.ch .tcb{padding-bottom:calc(var(--w)*.2)}
.sbgrid .pxc .tcc.t{display:none}
/* a rested wrestler needs no word for it: the line is there when stamina has something to say */.tkc.pxc .tcc.fresh{display:none}
html.lk-hy .sbc .chip.on{background:none;color:var(--mut);box-shadow:inset 0 0 0 1px #3a3b42}.sbc .chip.on::before{content:'';display:inline-block;width:8px;height:8px;margin-right:6px;background:var(--good)}
@media (min-width:1100px){.sbgrid{grid-template-columns:repeat(auto-fill,minmax(136px,1fr))}html.tcards .sbgrid .tkc{--w:132px}}`;document.head.appendChild(st);
})();
