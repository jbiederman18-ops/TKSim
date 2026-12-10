/* ===================== SHOW IDENTITY =====================
   Each GM picks one of six looks for their show alongside its name: a colour scheme and a title font. The look paints
   that show's poster in the reveal (matchcard.js mcTheme), and its name wherever the TV and the league card list the
   shows. PPVs keep their own stage and colours (ppvtheme.js), so every GM's PPV card wears the event's look.
   Online, each seat's pick is kept with the league's show names (the league's `brands`, seat → id) and copied into
   S.online.brand (view keys, like S.online.show) by mpApplyNames; solo games keep it in S.brand.p. A show with no pick
   keeps the look it always had (Dynamite's own, or one picked from its name). */
(function(){
/* pal: [page, page 2, accent a (names, logo), accent b (VS, kickers)] as matchcard.js mcPal reads them;
   f: the title font; k: how much bigger (or smaller) than the standard lettering it sets, since the fonts run wide or narrow */
const BRANDS={
 prime:{n:'Prime Time',d:'Navy and gold, tall headline type',pal:['#0a0f2e','#182660','#f5c542','#4f8cff'],f:"'Anton'",k:1.12,ls:'.02em'},
 inferno:{n:'Inferno',d:'Black-red and fire, heavy slab type',pal:['#170504','#3d0d06','#ff7a1a','#ffd23a'],f:"'Alfa Slab One'",k:.8,ls:'0'},
 neon:{n:'Neon',d:'Violet and electric blue, wide techno type',pal:['#0c0620','#2a1056','#38e1ff','#ff4fd8'],f:"'Russo One'",k:.84,ls:'.01em'},
 steel:{n:'Steel',d:'Gunmetal and red, stencil type',pal:['#0e1013','#2a2f37','#d7dde6','#e2332b'],f:"'Black Ops One'",k:.8,ls:'.01em'},
 varsity:{n:'Varsity',d:'Forest green and cream, college type',pal:['#05140c','#0f3a24','#f1e6c4','#3fd27a'],f:"'Graduate'",k:.8,ls:'.02em'},
 hollywood:{n:'Hollywood',d:'Black and hot pink, marquee type',pal:['#0d070d','#320c2a','#ff4fa3','#ffd36b'],f:"'Bungee'",k:.72,ls:'0'}};
const BR_IDS=Object.keys(BRANDS);
function brOk(id){return typeof id==='string'&&!!BRANDS[id]}
/* a show's pick, by the same keys as showNames() (p = you) */
function brandOf(k){if(typeof S==='undefined'||!S||!k)return null;const m=S.online?S.online.brand:S.brand;const id=m&&m[k];return brOk(id)?id:null}
/* what the match card paints a show with: its colours and its lettering */
function brTheme(k){const id=brandOf(k);if(!id)return null;const b=BRANDS[id];return {id,pal:b.pal,f:b.f,k:b.k,ls:b.ls}}
/* a show's name in its own lettering (the TV's lobby, standings and reveal titles, the league card) */
function brName(k,txt){const t=esc(txt==null?'':txt);const id=brandOf(k);if(!id)return t;const b=BRANDS[id];return `<span class="brn" style="--br-f:${b.f};--br-a:${b.pal[2]};--br-ls:${b.ls}">${t}</span>`}
/* ---- the picker: six swatches, each a small poster with the show's name in that look ---- */
let BRSEL=null;
function brDefault(taken){const s=LS.get('tksim_brand');if(brOk(s)&&!(taken||[]).includes(s))return s;return BR_IDS.find(id=>!(taken||[]).includes(id))||BR_IDS[0]}
/* classic: solo's extra choice, the show's own look (Dynamite's) */
/* o: name (the show), input (the name field to follow), taken (other GMs' picks), sel (the current pick), classic (solo) */
function brPick(o){o=o||{};const taken=o.taken||[];BRSEL=brOk(o.sel)&&!taken.includes(o.sel)?o.sel:o.classic?null:brDefault(taken);
 const nm=String(o.name||'').trim()||'Your show';const sw=id=>{const b=BRANDS[id],t=taken.includes(id);
  return `<button type="button" class="brsw${BRSEL===id?' on':''}" data-br="${id}" ${t?'disabled':''} aria-pressed="${BRSEL===id}" onclick="brSel('${id}',this)" style="--b0:${b.pal[0]};--b1:${b.pal[1]};--ba:${b.pal[2]};--bb:${b.pal[3]};--bf:${b.f};--bk:${b.k};--bls:${b.ls}"><span class="brsn" style="--bl:${nm.length}">${esc(nm)}</span><span class="brsl">${esc(b.n)}${t?' · taken':''}</span></button>`};
 return `<label>Your show's look</label><div class="brpick"${o.input?` data-in="${o.input}"`:''}>${o.classic?`<button type="button" class="brsw brcl${BRSEL===null?' on':''}" data-br="" aria-pressed="${BRSEL===null}" onclick="brSel('',this)"><span class="brsn" style="--bl:${nm.length}">${esc(nm)}</span><span class="brsl">Classic</span></button>`:''}${BR_IDS.map(sw).join('')}</div>
 <p class="muted tiny brdesc">${esc(BRSEL?BRANDS[BRSEL].d:'The show’s own colours')}. Your show’s match card and name on the TV wear it; PPVs bring their own look.</p>`}
function brSel(id,el){BRSEL=id||null;const p=el&&el.closest('.brpick');if(!p)return;p.querySelectorAll('.brsw').forEach(e=>{const on=(e.dataset.br||null)===BRSEL;e.classList.toggle('on',on);e.setAttribute('aria-pressed',on)});
 const d=p.nextElementSibling;if(d&&d.classList.contains('brdesc'))d.firstChild.textContent=(BRSEL?BRANDS[BRSEL].d:'The show’s own colours')+'. Your show’s match card and name on the TV wear it; PPVs bring their own look.'}
/* the swatches spell out the show's name as it's typed */
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.id)return;const p=document.querySelector(`.brpick[data-in="${t.id}"]`);if(!p)return;
 const v=String(e.target.value||'').trim()||'Your show';p.querySelectorAll('.brsn').forEach(x=>{x.textContent=v;x.style.setProperty('--bl',v.length)})});
/* the league's picks (seat → id) into this device's view; a seat that hasn't picked keeps its show's own look */
function brApply(brands){if(!brands||typeof S==='undefined'||!S||!S.online)return;S.online.brand=S.online.brand||{};for(const k in brands)if(brOk(brands[k])&&BK.test(k))S.online.brand[localKey(k)]=brands[k]}
/* the other seats' picks, as the league has them (only one GM per look) */
function brTaken(brands,me){return Object.entries(brands||{}).filter(([k,v])=>k!==me&&brOk(v)).map(([,v])=>v)}
Object.assign(window,{BRANDS,brandOf,brTheme,brName,brPick,brSel,brApply,brTaken,brOk,brDefault});
Object.defineProperty(window,'BRSEL',{get:()=>BRSEL,set:v=>{BRSEL=v}});
})();
