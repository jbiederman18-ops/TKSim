/* ===================== CREATE A WRESTLER (THE MAIN MENU) AND BATTLE FOR MEATOPIA'S DRAFT POOL =====================
   YOUR WRESTLERS: the main menu's Create a wrestler (openCaws, title.js) keeps wrestlers of your own on this device (LIB.own), each
   with a name, stats, style, trait and look. Every new Meatopia game (S.sbs, data in sbs.js) puts them in the
   draft with the whole cast (sbsRoster, then sbsOpen from newGame). A game keeps its own copy (w.sbo): later edits never touch a
   game under way, where a wrestler changes only by playing, except their name and look.
   TAGLINES are off for now (v1045): nothing shows or edits one, but the cast's (SBS_RAW) and the player's own (bio) are kept.
   There may be no game loaded here, or one of another mode: anything that draws goes through inMode, which lends it an empty
   Meatopia game. Loaded after looks.js, whose editor pieces (lookTabs, lookBody, lookCard) it uses. */
'use strict';
(function(){
const LIB='tksim_sbs',NAME_MAX=80,BIO_MAX=80,LO=20,HI=99;
const STATS=[['ring','In-ring'],['mic','Mic'],['pop','Popularity']],STYLES=['tech','blood','flip','chaos','beef'];
const num=v=>clamp(Math.round(+v)||LO,LO,HI);
/* ---------------- the wrestlers you keep ---------------- */
/* what makes someone who they are: the part you can edit, and all that's kept */
const rec=w=>({id:w.id,name:w.name,bio:w.bio||'',g:sexOf(w),al:w.al,fgc:w.fgc,ring:w.ring,mic:w.mic,pop:w.pop,trS:w.trS,look:lookClean((w.look||{})[w.al],w)});
function put(w,r){const g=r.g==='F'?'F':'M';Object.assign(w,{name:String(r.name||'').trim().slice(0,NAME_MAX)||w.name,bio:String(r.bio||'').trim().slice(0,BIO_MAX),g:'M',al:r.al==='h'?'h':'f',fgc:STYLES.includes(r.fgc)?r.fgc:'beef',
  ring:num(r.ring),mic:num(r.mic),pop:num(r.pop)});
 if(g==='F')w.sx='F';else delete w.sx;w.st=SBS_ST[w.fgc];w.pop0=w.pop;w.trS=TRAITS[r.trS]&&(r.trS!=='hilite'||w.fgc==='flip')?r.trS:'work';w.look={[w.al]:lookClean(r.look,w)};delete w.lk;w.tr=trDeal(w);return w}
const fresh=r=>{const w=mkW(['New wrestler','M','te','f',60,60,60].join('|'));w.id=r.id;w.sbo=1;return put(w,r)};
/* LIB may also hold off and ed, changes to the cast from before v994: they're kept as they are, and nothing reads them */
const libAll=()=>{try{const l=JSON.parse(LS.get(LIB)||'{}');return l&&typeof l==='object'&&!Array.isArray(l)?l:{}}catch(e){return {}}};
const libOwn=()=>{const l=libAll().own;return Array.isArray(l)?l.filter(r=>r&&/^sbo-[a-z0-9]+$/.test(r.id)):[]};
const libPut=own=>LS.set(LIB,JSON.stringify(Object.assign(libAll(),{v:1,own})));
/* a new game's wrestlers: the whole cast, and yours */
window.sbsRoster=function(st){sbsCast().forEach(x=>{const w=sbsMake(x);st.w[w.id]=w});libOwn().forEach(r=>{st.w[r.id]=fresh(r)})};
/* the teams form and the draft opens. A game saved on the old cast screen (phase 'rookies') comes through here too: whoever was
   switched off there stays out, unless that leaves too few to draft */
window.sbsOpen=function(){const need=24*brands().length,l=Object.values(S.w),out=l.filter(w=>w.out),drop=l.length-out.length>=need;
 out.forEach(w=>{if(drop)delete S.w[w.id];else delete w.out});
 Object.values(S.w).forEach(w=>{w.pop0=w.pop;w.tr=trDeal(w)});
 SBS_TEAMS.forEach(([n,type,m])=>{const l=m.map(x=>'sbs-'+slug(x)).filter(id=>S.w[id]);if(l.length>1)S.teams.push({id:'t'+(S.nid++),n,type,m:l})});
 news(`🏆 Meatopia: ${Object.keys(S.w).length} wrestlers, one division, and every title open to everyone. Draft your roster and win the fan war on the road to WrestleMania and All In.`);
 startDraft()};

/* ---------------- your wrestlers: the list ---------------- */
function inMode(f){const was=S;S={v:1,sbs:1,seed:1,season:1,week:1,w:{},titles:{},teams:[],heat:{},chem:{},fans:{},ace:{}};try{return f()}finally{S=was}}
window.openCaws=function(){E=null;const l=libOwn().reverse();
 openModal(`<div class="h mhd">Create a wrestler</div><p class="muted" style="margin-top:0">${l.length?`Your wrestlers are in the draft of every new Meatopia game, alongside the cast. Tap one to change them.`:'Design a wrestler from head to toe. They join the draft of every new Meatopia game, alongside the cast.'}</p>
 <button class="btn" onclick="sbsEdit()">+ New wrestler</button>
 ${l.length?`<div class="sbgrid">${inMode(()=>l.map(r=>`<div class="sbp">${tcCard(fresh(r),{noWear:true,cond:FG_S[r.fgc],condc:'t',attr:`onclick="sbsEdit('${r.id}')"`})}</div>`).join(''))}</div>`:''}
 <button class="btn ghost" onclick="closeModal()">Back</button>`);titleRefresh()};

/* ---------------- the editor ---------------- */
let E=null;
window.sbsEdit=function(id){const r=id&&libOwn().find(r=>r.id===id);
 if(r)E=Object.assign(rec(inMode(()=>fresh(r))),{isNew:false});
 else{E={id:'sbo-'+Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36),isNew:true,name:'',bio:'',g:Math.random()<.5?'M':'F',al:'f',fgc:pick(STYLES),ring:75,mic:75,pop:75,trS:'work'};E.look=lookRandom(E)}
 E.tab='who';draw(true)};
const price=()=>inMode(()=>moSal(mkt({ring:E.ring,mic:E.mic,pop:E.pop})));
function draw(first){openModal(inMode(sheet),!first)}
function sheet(){const seg=(k,l)=>`<div class="chips">${l.map(([v,n])=>`<button type="button" class="chip ${E[k]===v?'on':''}" aria-pressed="${E[k]===v}" onclick="sbsSet('${k}','${v}')">${n}</button>`).join('')}</div>`;
 const tr=Object.keys(TRAITS).filter(k=>k!=='hilite'||E.fgc==='flip'),grp=(n,l)=>l.length?`<optgroup label="${n}">${l.map(k=>`<option value="${k}" ${k===E.trS?'selected':''}>${esc(TRAITS[k].n)}</option>`).join('')}</optgroup>`:'';
 const who=()=>`<label>Wrestler</label>${seg('g',[['M','Man'],['F','Woman']])}<label>Alignment</label>${seg('al',[['f','Face'],['h','Heel']])}
 <label>Style</label>${seg('fgc',STYLES.map(k=>[k,FG_S[k]]))}
 ${STATS.map(([k,n])=>`<label for="sb_${k}">${n} <b class="gold" id="sbv_${k}">${E[k]}</b></label><input type="range" id="sb_${k}" min="${LO}" max="${HI}" value="${E[k]}" oninput="sbsStat('${k}',this.value)">`).join('')}
 <p class="muted tiny">Draft price: <b id="sbPrice">${price()}</b></p>
 <label for="sbT">Starting trait</label><select id="sbT" onchange="sbsSet('trS',this.value)">${grp(`${FG_S[E.fgc]} traits`,tr.filter(k=>TRAITS[k].g===E.fgc))}${grp('Any style',tr.filter(k=>!TRAITS[k].g))}${grp('Other styles',tr.filter(k=>TRAITS[k].g&&TRAITS[k].g!==E.fgc))}</select><p class="muted tiny">${esc(TRAITS[E.trS].d)}</p>`;
 return `<div class="lkhd">${lookCard(E,E.look,E.name)}<div class="lkside"><div class="h mhd">${E.isNew?'New wrestler':'Edit wrestler'}</div>
 <label for="sbN">Ring name</label><input id="sbN" maxlength="${NAME_MAX}" placeholder="Ring name" value="${esc(E.name)}" oninput="sbsText('name',this.value)">
 <button type="button" class="btn sec" onclick="sbsDice()">🎲 Random look</button></div></div>
 ${lookTabs(E.tab,'sbsTab',['who','Wrestler'])}${E.tab==='who'?who():lookBody(E,E.look,E.tab,'sbsLook')}
 <button class="btn mt" onclick="sbsSave()">${E.isNew?'Create wrestler':'Save changes'}</button>${E.isNew?'':'<button class="btn sec danger" onclick="sbsDel()">Delete</button>'}<button class="btn ghost" onclick="openCaws()">Cancel</button>`}
window.sbsText=(k,v)=>{E[k]=v;if(k==='name'){const n=document.querySelector('#modal .lkcard .tcn');if(n){if(n.closest('.pxc'))n.outerHTML=cardName(v||'Ring name');else tcRename(document.querySelector('#modal .lkcard'),v||'Ring name')}}};
window.sbsStat=(k,v)=>{E[k]=num(v);const b=document.getElementById('sbv_'+k),p=document.getElementById('sbPrice');if(b)b.textContent=E[k];if(p)p.textContent=price()};
window.sbsSet=(k,v)=>{E[k]=v;if(k==='g')E.look=lookClean(E.look,E);if(E.trS==='hilite'&&E.fgc!=='flip')E.trS='work';draw()};
window.sbsLook=(k,v)=>{lookPut(E.look,k,v,E);draw()};window.sbsTab=t=>{E.tab=t;draw()};window.sbsDice=()=>{E.look=lookRandom(E);draw()};
/* two wrestlers can't share a name: results and news go by it */
const same=(a,b)=>a.trim().toLowerCase()===b.trim().toLowerCase(),taken=(name,id)=>Object.values(S.w).some(w=>w.id!==id&&same(w.name,name));
window.sbsSave=()=>{if(!E)return;const n=E.name.trim(),own=libOwn();if(!n)return toast('Give your wrestler a ring name.');
 if(own.some(r=>r.id!==E.id&&same(r.name,n))||sbsCast().some(l=>same(l.split('|')[0],n)))return toast(`There's already a ${n}.`);
 const r=rec(inMode(()=>fresh(E))),i=own.findIndex(x=>x.id===r.id),add=i<0;if(add)own.push(r);else own[i]=r;
 libPut(own);/* a full device drops the write without an error */if(!libOwn().some(x=>JSON.stringify(x)===JSON.stringify(r)))return toast("Couldn't save. Your device may be out of storage.");
 openCaws();toast(add?`${n} is ready for the draft.`:`${n} is saved.`)};
window.sbsDel=()=>{if(!E||E.isNew||!confirm(`Delete ${E.name.trim()||'this wrestler'} for good? Games they're already in keep them.`))return;libPut(libOwn().filter(r=>r.id!==E.id));openCaws()};

/* ---------------- once the season is on: a new name ---------------- */
window.sbsName=function(id){const w=S.w[id];if(!sbsOn()||!w||w.own!=='p'||mpLocked())return;
 openModal(`<div class="h mhd">Change name</div><label for="sbN">Ring name</label><input id="sbN" maxlength="${NAME_MAX}" value="${esc(w.name)}">
 <button class="btn mt" onclick="sbsNameSave('${id}')">Save</button><button class="btn ghost" onclick="showW('${id}')">Cancel</button>`)};
window.sbsNameSave=function(id){const w=S.w[id];if(!sbsOn()||!w||w.own!=='p'||mpLocked())return;const n=document.getElementById('sbN').value.trim();if(!n)return toast('Give your wrestler a ring name.');if(taken(n,id))return toast(`There's already a ${n}.`);
 w.name=n;save();render();showW(id)};

/* ---------------- one division, in every mode (oneDiv, sbs.js) ---------------- */
/* anyone who joins later (a prospect, a created wrestler) moves into it; anyone sent to ROH goes back to ROH's own men's and women's divisions */
function sbsFix(){if(!oneDiv())return;Object.values(S.w).forEach(w=>{if(w.g==='F'){w.sx='F';w.g='M'}});
 Object.values(S.farm||{}).forEach(f=>Object.values(f&&f.r||{}).forEach(w=>{if(w.sx){w.g=w.sx;delete w.sx}}))}
window.sbsFix=sbsFix;
/* a game under way keeps up with the cast's looks: anyone still in one we drew gets their line's current look (sbsMake). A line names only some
   of the choices, while the editor (lookClean) saves every one, over 30 of them: that's how a look the player made is told apart, and left alone.
   A turned wrestler may have ours on one side and the player's on the other */
const LOOK_MINE=30,WAS={'sbs-shame-brained-rick':'sbs-shame-brained-elrick','sbs-shame-brained-erik':'sbs-shame-brained-elrick','sbs-miles-away-sarah-thorud':'sbs-distance-lover-slarah','sbs-miles-away-connor-thorud':'sbs-distance-lover-clonner','sbs-madz':'sbs-mladz','sbs-dick-sam-shy':'sbs-dick-sam-shly'};let NOW=null,SEEN=null;
function castLook(w){NOW=NOW||Object.fromEntries(sbsCast().map(x=>{const c=sbsMake(x);return [c.id,c.look[c.al]]}));const k=w&&NOW[WAS[w.id]||w.id];
 if(k&&w.look)['f','h'].forEach(a=>{const o=w.look[a];if(o&&Object.keys(o).length<LOOK_MINE)w.look[a]=Object.assign({},k)});return w}
/* once for each game that's opened; the pictures on Your games' cards go through castLook as they're drawn (facePic, index.html) */
/* and with their names (v1054): someone the cast has renamed takes the new name, in everything the save has written about them too. The id
   stays the old one. A name the player gave them is left alone: only one that's still ours, or that a gimmick covers for now, changes */
const WAS_N={'sbs-shame-brained-rick':'Shame-Brained Rick','sbs-shame-brained-erik':'Shame-Brained Erik','sbs-miles-away-sarah-thorud':'“Miles Away” Sarah Thorüd','sbs-miles-away-connor-thorud':'“Miles Away” Connor Thorüd','sbs-madz':'MADZ','sbs-dick-sam-shy':'Dick “Sam” Shy'};
function castNames(st){const all=[st.w,...Object.values(st.farm||{}).map(f=>f&&f.r)].flatMap(l=>Object.values(l||{})),sw=[];
 all.forEach(w=>{const o=w&&WAS_N[w.id];if(!o||![w.name,w.aka,w.so&&w.so.old].includes(o))return;const l=sbsCast().find(x=>'sbs-'+slug(x.split('|')[0])===WAS[w.id]),n=l&&l.split('|')[0];
  if(n&&!all.some(x=>x&&x!==w&&x.name===n))sw.push([o,n])});
 const team=(st.teams||[]).some(t=>t.n==='Miles Away'&&(t.m||[]).some(id=>/^sbs-miles-away-/.test(id)));if(!sw.length&&!team)return;
 const fix=v=>{sw.forEach(([o,n])=>{if(v.includes(o))v=v.split(o).join(n)});return team&&v.includes('Miles Away')?v.replace(/(^|[^“])Miles Away(?!”)/g,'$1Distance Lovers'):v};
 const walk=o=>{for(const k in o){const v=o[k];if(typeof v==='string'){const n=fix(v);if(n!==v)o[k]=n}else if(v&&typeof v==='object')walk(v)}};walk(st)}
function sbsLooks(){if(!sbsOn()||S===SEEN)return;SEEN=S;castNames(S);[S.w,...Object.values(S.farm||{}).map(f=>f&&f.r)].forEach(l=>Object.values(l||{}).forEach(castLook))}
window.castLook=castLook;window.sbsLooks=sbsLooks;
hookStep('render','sbsmode.js: one division',{before(){if(sbsOn()&&S.phase==='rookies'){sbsOpen();save()}sbsFix();sbsLooks();document.documentElement.classList.toggle('mtp',sbsOn())}});
hookStep('endWeek','sbsmode.js: one division',{before(){sbsFix()}});
hookStep('airPair','sbsmode.js: one division',{before(){sbsFix()}});

const st=document.createElement('style');st.textContent=`
.sbgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:14px 8px;padding:16px 0 12px}
.sbp{min-width:0;cursor:pointer;width:100%;display:flex;justify-content:center}html.tcards .sbgrid .tkc{--w:108px}
/* the home cities, on the same pixels as the wrestler in front of them */
img.ct-tech{background:url(city-tech.webp) 50% 18%/cover}img.ct-blood{background:url(city-blood.webp) 50% 18%/cover}img.ct-flip{background:url(city-flip.webp) 50% 18%/cover}img.ct-chaos{background:url(city-chaos.webp) 50% 18%/cover}img.ct-beef{background:url(city-beef.webp) 50% 18%/cover}
.mcfg img[class^=ct-]{background:none}
/* the staff, drawn like the cast (staffPic, sbs.js) */
html.mtp .nexav{background-image:url(px-netexecs.webp)}html.mtp .nexav.m-happy{background-image:url(px-netexecs-happy.webp)}html.mtp .nexav.m-party{background-image:url(px-netexecs-party.webp)}html.mtp .nexav.m-down{background-image:url(px-netexecs-down.webp)}
html.mtp #modal .nexboard{background-image:url(px-netboard.webp)}html.mtp #modal .nexboard.m-happy{background-image:url(px-netboard-happy.webp)}html.mtp #modal .nexboard.m-party{background-image:url(px-netboard-party.webp)}html.mtp #modal .nexboard.m-down{background-image:url(px-netboard-down.webp)}
html.mtp .xrav{background:#1d4c58 url(px-x-redditino.webp) 50% 12%/190% auto no-repeat}html.mtp .xrav.xrm{background:#1d4c58}html.mtp .xrav.xrm img{object-fit:cover;object-position:50% 8%}
html.mtp .xr-ph .tcf{background:#1d4c58}html.tcards.mtp .xr-ph .tkc .tcp{inset:0}html.tcards.mtp .xr-ph .tkc .tcp img{object-fit:cover;object-position:50% 0}html.mtp #tut .tut-av,html.mtp #modal .cmp-who img{background:#22304a;object-position:50% 12%}
/* the style marks: 16px everywhere, so a drawn pixel is a whole number of screen pixels on any screen (!important: every list sizes its own icons). On a card they grow with it, in the same whole steps */
.fgi.fgpx{fill:currentColor;stroke:none;shape-rendering:crispEdges;width:16px!important;height:16px!important;--pxs:16px}
@media (min-resolution:1.5dppx){.fgi.fgpx{--pxs:8px}}@media (min-resolution:2.5dppx){.fgi.fgpx{--pxs:calc(16px/3)}}
/* the card: nothing written over the wrestler. A plate in the city's colours holds the words, and the style's mark hangs on its edge */
.tkc.pxc{--ct:#4a90d8;--pl:#0e1c34}.pxc.blood{--ct:#d83848;--pl:#2a0c18}.pxc.flip{--ct:#2fa860;--pl:#0a2820}.pxc.chaos{--ct:#8c50d8;--pl:#1e0f3c}.pxc.beef{--ct:#d8902c;--pl:#2e1a0c}
.tkc.pxc .tcf.ph::after,.tkc.pxc .tkst::before{display:none}
.tkc.pxc .tcb{background:var(--pl);border-top:max(2px,calc(var(--w)*.021)) solid var(--ct);padding:calc(var(--w)*.03) min(4px,calc(var(--w)*.035)) calc(var(--w)*.035) min(10px,calc(var(--w)*.1))}
.tkc.pxc .tcn{font-size:calc(var(--w)*var(--fs));line-height:.95;text-shadow:none}.pxc .tcn span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;text-wrap:balance}.pxc .tcn.one span{display:block;white-space:nowrap;text-overflow:ellipsis;overflow-wrap:normal}
.pxc .tcn small{display:block;font-size:calc(var(--w)*var(--fs));line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:color-mix(in srgb,var(--ct) 45%,#fff)}
.tkc.pxc :is(.tkst,.tcc){text-shadow:none}.tkc.pxc .tkst{margin-top:calc(var(--w)*.02)}.tkc.pxc .tcc{font-size:calc(var(--w)*.095)}.tkc.pxc .tkst+.tcc{margin-top:calc(var(--w)*.01)}
.tkc.pxc .tcfg{position:absolute;flex-wrap:nowrap;left:5px;bottom:100%;margin:0;gap:0}.tkc.pxc .tcfg i:not(.prc){background:var(--ct);color:#fff6e0;box-shadow:none}.tkc.pxc .tcfg i.fg-ace{background:var(--gold);color:#1b1406}.tkc.pxc .tcfg i:not(.prc){min-width:max-content;min-height:max-content}.tkc.pxc .tcfg .fgpx{margin:2px;width:max(var(--pxs),round(calc(var(--w)*.15),var(--pxs)))!important;height:max(var(--pxs),round(calc(var(--w)*.15),var(--pxs)))!important}
.tkc.pxc .tcgo{top:auto;bottom:100%}.tkc.pxc.ch .tcb{padding-bottom:calc(var(--w)*.2)}
.sbgrid .pxc .tcc.t{display:none}
/* a rested wrestler needs no word for it: the line is there when stamina has something to say */.tkc.pxc .tcc.fresh{display:none}
@media (min-width:1100px){.sbgrid{grid-template-columns:repeat(auto-fill,minmax(136px,1fr))}html.tcards .sbgrid .tkc{--w:132px}}`;document.head.appendChild(st);
})();
