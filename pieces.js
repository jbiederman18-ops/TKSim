/* ===================== PIXEL PIECES ON A PHOTO (v971) =====================
   A wrestler with a card photo can wear pixel hair, a hat, eyewear, neckwear and an outfit over it. w.px is the list of choices
   (keys and values from the OPTS table in looks.js: h hc sk f fc g c1 c2 pt m q qc v n; what isn't there is their own), plus w.px.a,
   the player's own adjustments: {h:[across, down, size %, tilt], b:[…]} for the head pieces and the outfit. Cosmetic only.
   It saves and syncs with the wrestler, so every value is checked (pxClean) before use.
   Where the pieces go: facefit.js knows each shared photo's face (faceOf); any other photo gets the usual place, and the player
   lines it up under Adjust. pieceDraw (looks.js) draws the pieces; dress() lays them over the photo and makes one picture, kept
   in memory by its key. portrait() shows the plain photo until it's ready, then every <img data-px> with that key is filled in.
   The photo itself is never changed. */
'use strict';
(function(){
const PK=['h','hc','sk','f','fc','g','c1','c2','pt','m','q','qc','v','n'],MAIN=['h','f','g','q','v','n'],CW=480;
/* over a photo: what covers their own hair comes first, what needs a short or shaved head second; shaved looks can't be shown */
const HAIR_ON=[['Works on anyone',['wave','curtains','bangs','side','half','wet','longcurl','waves','feathered','lob','bob','mullet','undercut','pigtails','braids','sidebraid','boxbraids','viking','dreads','afro']],
 ['Best on short hair or a shaved head',['short','crop','part','peak','slick','quiff','spiky','curly','flat','tail','hightail','topknot','buns','tuft','potter','crownbraid','cornrows','twists','puffpair','hightop','skullet','mohawk','liberty']]];
/* outfits that are mostly bare skin have nothing to lay over a photo */
const GEAR_OFF=['bare','net','harness','corset','straps','top','halter','barrel','toon','gown'],NECK_OFF=['fins','angel','batwings','heartback','posse','flies','twin','mess'];/* these stand behind the body, which a photo has no room for */
/* stubble is a shadow on the skin, not a shape to lay over it; a moustache on its own never stretches with an open mouth */
const BEARD_OFF=['stubble','heavy'],TACHE=['stache','pencil','handlebar','walrus'];
const has=(o,v)=>Object.prototype.hasOwnProperty.call(o,v),lim=(v,a,b)=>Math.max(a,Math.min(b,Math.round(+v)||0));
const LIM={x:120,y:120,s:50,t:40};
const adj=a=>Array.isArray(a)?[lim(a[0],-LIM.x,LIM.x),lim(a[1],-LIM.y,LIM.y),lim(a[2],-LIM.s,LIM.s),lim(a[3],-LIM.t,LIM.t)]:[0,0,0,0];
function pxClean(p,w){if(!p||typeof p!=='object')return null;const o={};
 PK.forEach(k=>{const v=p[k];if(typeof v==='string'&&v!=='none'&&has(lookOpts(k,w),v)&&!(k==='g'&&GEAR_OFF.includes(v))&&!(k==='n'&&NECK_OFF.includes(v))&&!(k==='f'&&BEARD_OFF.includes(v))&&!(k==='fc'&&v==='same'))o[k]=v});
 if(!MAIN.some(k=>o[k]))return null;const a=p.a||{},h=adj(a.h),b=adj(a.b);if(h.some(Boolean)||b.some(Boolean))o.a={h,b};return o}
/* ---------- the photo and its face ---------- */
let FIT=null;const HASH={};
const srcOf=w=>{const k=phKey(w);return k?{k,src:IMG[k]}:repoPhoto(w)?{k:'repo:'+w.id,src:repoPhoto(w)}:null};
function faceOf(p){if(!FIT){FIT=new Map();FACEFIT_RAW.split('\n').forEach(l=>{const f=l.split('|');FIT.set(f[0],f)})}
 const f=FIT.get(p.k);if(f){const h=HASH[p.k]&&HASH[p.k].src===p.src?HASH[p.k]:(HASH[p.k]={src:p.src,v:packHash(p.src)});if(f[1].split('/').includes(h.v)){const [,,x,y,z,t,hx,hs,bx,bw,cy,sy,lx,ly,px,py,lb,cx,el,er,jl,jr]=f.map(Number);return {x,y,s:z/100,t,hx,hs:hs/100,bx,bw,cy,sy,lx,ly,px,py,lb,cx,el,er,jl,jr,ok:1}}}
 return {x:237,y:155,s:.9,t:0,hx:237,hs:1,bx:238,bw:0,cy:275,sy:320,lx:237,ly:217,lb:242,cx:237,el:-74,er:74,jl:-67,jr:67}}
/* for the arc props (props.js): the face in the photo this wrestler's card shows, or null when it isn't a measured one */
window.photoFace=w=>{const p=srcOf(w),f=p&&faceOf(p);return f&&f.ok?f:null};
const pic=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('photo'));i.src=u});
const has90=()=>typeof window.AS90==='function'&&!!window.AS90();
/* the picture: the photo, the outfit, then the hair and what's on the head. wd: how wide to make it */
const DRAWN=new Map();
function pieces(w,px){const l=Object.assign({},px);delete l.a;const k=(w.g||'M')+JSON.stringify(l);let d=DRAWN.get(k);if(!d){if(DRAWN.size>120)DRAWN.clear();DRAWN.set(k,d=pieceDraw({g:sexOf(w)},l))}return d}
/* how far down the photo can move (in card units, up to n): only as far as there's plain backdrop above the head to turn over */
function clear(im,f,n){if(n<1)return 0;const W=48,H=64,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,W,H);
 const cx=Math.max(8,Math.min(39,Math.round(f.x/10))),avg=(X,Y,w)=>{const d=x.getImageData(X,Y,w,1).data,s=[0,0,0];for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)s[k]+=d[i+k]*4/d.length;return s};
 for(let j=0;j<n/10;j++){const m=avg(cx-3,j,7),l=avg(0,j,5),r=avg(W-5,j,5);if(Math.min(...[l,r].map(e=>Math.max(...m.map((v,k)=>Math.abs(v-e[k])))))>22)return Math.min(n,Math.max(0,j-1)*10)}return n}
async function dress(w,px,p,wd){const g90=has90()&&window.gridPic?await gridPic(p.k).catch(()=>null):null;
 const [im,d]=await Promise.all([pic(g90||p.src),pieces(w,px)]);const F=sexOf(w)==='F',f=faceOf(p),a=px.a||{h:[0,0,0,0],b:[0,0,0,0]};
 const c=document.createElement('canvas');c.width=wd;c.height=Math.round(wd*(im.naturalHeight/im.naturalWidth));const x=c.getContext('2d'),z=wd/CW;x.imageSmoothingQuality='high';
 /* a tall hat needs room: the photo moves down, and the backdrop above it is its own top edge turned over. Where the head is already
    at the top of the photo there's no backdrop to use, so what stands above the hairline is drawn shorter instead */
 const eye=F?159:153,ha=a.h[2]/100+1,hs=f.hs*(1+a.h[2]/100),H=(eye+d.up*6),need=d.top==null?0:Math.max(0,6-(f.y+a.h[1]+(d.top*6-H)*hs)),room=clear(im,f,Math.min(84,need)),rz=room*z;
 if(rz){x.save();x.translate(0,rz);x.scale(1,-1);x.drawImage(im,0,0,c.width,c.height);x.restore()}
 x.drawImage(im,0,rz,c.width,c.height);x.imageSmoothingEnabled=false;
 const at=(X,Y,S,T,fn)=>{x.save();x.scale(z,z);x.translate(X,Y+room);x.rotate(T*Math.PI/180);x.scale(S,S);fn();x.restore()};
 /* the outfit: as wide as the shoulders, its collar tucked under the chin (the face is left out of it) */
 const half=F?146:206,only=!px.g,lo=f.s*1.02,bs=Math.max(.9,Math.min(f.s*(F?1.95:1.4),Math.max(lo,f.bw/half)))*(1+a.b[2]/100),line=Math.max(f.cy+14*f.s,Math.min(f.cy+74*f.s,f.sy));
 x.save();{const q=new Path2D(),rx=74*f.s*z,top=f.y-30*f.s,ry=(f.cy+5*f.s-top)*z,r=f.t*Math.PI/180;q.rect(0,0,c.width,c.height);q.ellipse(f.x*z-Math.sin(r)*ry*.5,(top+room)*z,rx,ry,r,0,Math.PI*2);x.clip(q,'evenodd')}
 if(only)at(f.x*.6+f.bx*.4+a.b[0],f.cy-26*f.s+a.b[1],Math.max(.95,f.s*(F?1.35:1.2))*(1+a.b[2]/100),a.b[3],()=>x.drawImage(d.body,-240,F?-282:-286,480,642));
 else at(f.bx+a.b[0],line+(px.g==='furcoat'?14:0)+a.b[1],bs,a.b[3],()=>x.drawImage(d.body,-240,F?-344:-338,480,642));
 x.restore();
 /* facial hair, a row at a time: its rows for the eyes, the upper lip, under the lower lip and the chin land on the real ones, and
    each half is as wide as that side of the real face, from the ear down to the jaw, so it follows a turned head and an open mouth */
 if(d.beard)at(f.x+a.h[0],f.y+a.h[1],ha,f.t+a.h[3],()=>{const r=-f.t*Math.PI/180,c=Math.cos(r),n=Math.sin(r),to=(X,Y)=>[(X-f.x)*c-(Y-f.y)*n,(X-f.x)*n+(Y-f.y)*c],s=f.s;
  const [ux,uy]=to(f.lx,f.ly),[mx,my]=to((f.lx+f.cx)/2,f.lb),[kx,ky]=to(f.cx,f.cy),U=222,M=256,D=286,T=TACHE.includes(px.f),wd=v=>Math.max(.4*s,Math.min(1.2*s,v/80)),L=wd(ux-f.jl),R=wd(f.jr-ux),EL=Math.max(.3*s,(ux-f.el)/86),ER=Math.max(.3*s,(f.er-ux)/86);
  const N=px.f==='soul'?[[eye,my-(236-eye)*s,mx],[236,my,mx],[640,my+404*s,kx]]:T?[[eye,uy-(U-eye)*s,ux],[U,uy,ux],[640,uy+(640-U)*s,ux]]:[[eye,0,ux],[U,uy,ux],[M,Math.max(uy+(M-U)*s*.7,my),mx],[D,Math.max(uy+(D-U)*s*.8,ky),kx],[640,Math.max(uy+(D-U)*s*.8,ky)+(640-D)*s,kx]];
  const map=y=>{let i=1;while(i<N.length-1&&y>N[i][0])i++;const p=N[i-1],q=N[i],e=(y-p[0])/(q[0]-p[0]);return [p[1]+(q[1]-p[1])*e,p[2]+(q[2]-p[2])*Math.max(0,e)]};
  for(let j=0;j<107;j++){const [y0,X]=map(j*6),[y1]=map(j*6+6),e=T?0:Math.max(0,Math.min(1,(234-j*6)/48)),l=L+(EL-L)*e,q=R+(ER-R)*e;x.drawImage(d.beard,0,j,40,1,X-240*l,y0,240*l+.4,y1-y0+.6);x.drawImage(d.beard,40,j,40,1,X,y0,240*q,y1-y0+.6)}});
 at(f.hx+a.h[0],f.y+a.h[1],hs,f.t+a.h[3],()=>{const short=need-room>4?Math.max(.55,1-(need-room)/Math.max(1,((H-54-d.top*6)*hs))):1,row=Math.round((H-54)/6);
  x.drawImage(d.head,0,row,80,107-row,-240,row*6-H,480,642-row*6);x.drawImage(d.head,0,0,80,row,-240,row*6-H-row*6*short,480,row*6*short+.5)});
 if(d.eyes)at(f.x+a.h[0],f.y+a.h[1]-(px.v==='up'?16*f.s:0),f.s*1.04*(1+a.h[2]/100),f.t+a.h[3],()=>x.drawImage(d.eyes,-240,-H,480,642));
 const b=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.9));c.width=c.height=0;if(!b)throw new Error('piece');return [URL.createObjectURL(b),room]}
/* ---------- made once, cards before the editor's option pictures ---------- */
const ROOM=new Map();/* how far each picture's photo moved down for a tall hat: the arc props on the card (props.js) go with it */
window.pxRoom=w=>{const p=w&&w.px&&srcOf(w),px=p&&pxClean(w.px,w);return px&&ROOM.get(keyFor(w,px,p,CW))||0};
const PIC=new Map(),JOB=new Map(),Q=[],QT=[];let RUN=false;const LAST={};
const imgs=k=>[...document.querySelectorAll('img[data-px]')].filter(i=>i.dataset.px===k);
const keyFor=(w,px,p,wd)=>[w.g,p.k,p.src.length,p.src.slice(-16).replace(/[^\w]/g,''),has90()?1:0,wd,JSON.stringify(px).replace(/["{}\[\]]/g,'')].join('|');
function want(w,px,p,wd){const k=keyFor(w,px,p,wd);if(!PIC.has(k)&&!JOB.has(k)){JOB.set(k,1);(wd<CW?QT:Q).push({k,w:{g:sexOf(w),id:w.id},px,p,wd});if(!RUN){RUN=true;setTimeout(run,0)}}return k}
async function run(){while(Q.length||QT.length){const t=!Q.length,q=t?QT.shift():Q.shift();
  if(!t||imgs(q.k).length)try{const [u,rm]=await dress(q.w,q.px,q.p,q.wd);PIC.set(q.k,u);if(rm)ROOM.set(q.k,rm);imgs(q.k).forEach(i=>{i.src=u;const c=i.closest('.tcf');if(c)c.querySelectorAll('.tcpr').forEach(e=>e.style.setProperty('--pr',rm/6.4+'%'))})}catch(e){console.warn('pixel piece',e)}
  JOB.delete(q.k);if(t)await new Promise(ok=>setTimeout(ok,0))}
 RUN=false;if(PIC.size>220){const on=new Set([...document.querySelectorAll('img[data-px]')].map(i=>i.dataset.px));for(const [k,u] of PIC){if(PIC.size<=140)break;if(on.has(k)||Object.values(LAST).includes(u))continue;PIC.delete(k);URL.revokeObjectURL(u)}}}
hookStep('portrait','pieces.js: pixel pieces over the photo',{around(p0,...args){const h=p0.apply(this,args);const w=args[0];if(!w||!w.px)return h;
 try{const p=srcOf(w),px=p&&pxClean(w.px,w);if(!px)return h;const k=want(w,px,p,CW),u=PIC.get(k);if(u)LAST[w.id]=u;
  const o=h.replace(/ data-c90="[^"]*"/,'').replace('<img ',`<img data-px="${esc(k)}" `);return u||LAST[w.id]?o.replace(/src="[^"]*"/,`src="${u||LAST[w.id]}"`):o}catch(e){console.warn('pixel pieces',e);return h}}});
/* their own hair is covered: the wig an old haircut left behind steps aside (props.js) */
window.pxHair=w=>{const p=w&&w.px&&srcOf(w)&&pxClean(w.px,w);return !!(p&&p.h)};
/* ---------- the picker, from the profile ---------- */
let ED=null;
const TABS=[['hair','Hair'],['beard','Facial hair'],['gear','Outfit'],['head','Head'],['fit','Adjust']];
window.pxCan=w=>!!(w&&w.own==='p'&&srcOf(w));
window.openPieces=function(id){if(mpLocked())return;const w=S.w[id];if(!pxCan(w))return;const p=pxClean(w.px,w)||{};ED={id,tab:'hair',px:JSON.parse(JSON.stringify(p))};edit()};
const thumb=(w,k,v)=>{const p=srcOf(w),t=Object.assign({},ED.px,{[k]:v});if(k==='h')delete t.q;const px=pxClean(t,w);const src=typeof photoSrc==='function'&&phKey(w)?photoSrc(p.k):p.src;
 if(!px)return `<span class="lkth pxth"><img src="${src}" alt=""></span>`;const key=want(w,px,p,200);return `<span class="lkth pxth"><img src="${PIC.get(key)||src}" data-px="${esc(key)}" alt=""></span>`};
function opts(w,k,label,list){const c=lookOpts(k,w),cur=ED.px[k]||'none',row=l=>`<div class="lkop">${l.map(v=>`<button type="button" aria-pressed="${v===cur}" class="${v===cur?'on':''}" onclick="pxSet('${k}','${v}')">${thumb(w,k,v)}<b>${v==='none'?({h:'Their own',g:'Their own'}[k]||'None'):c[v]}</b></button>`).join('')}</div>`;
 return `<label>${label}</label>${row(['none'])}`+list.map(([n,l])=>`${n?`<div class="lkgp">${n}</div>`:''}${row(l.filter(v=>v!=='none'&&has(c,v)))}`).join('')}
function sw(w,k,label,off=[]){const c=lookOpts(k,w),f=lookSw(k),cur=ED.px[k]||Object.keys(c)[0];return `<label>${label} <span class="lkn">${c[cur]}</span></label><div class="lksw">${Object.entries(c).filter(([v])=>!off.includes(v)).map(([v,n])=>`<button type="button" class="${v===cur?'on':''}" aria-pressed="${v===cur}" aria-label="${n}" title="${n}" style="${f(v)?`background:${f(v)}`:''}" onclick="pxSet('${k}','${v}')">${f(v)?'':'✕'}</button>`).join('')}</div>`}
const groups=(k,off=[])=>lookGroups[k].map(([n,s])=>[n,Object.keys(s).filter(v=>!off.includes(v))]).filter(g=>g[1].length);
function nudge(g,label){const B=(i,d,t,s)=>`<button type="button" class="btn sec sm" aria-label="${label}: ${t}" onclick="pxNudge('${g}',${i},${d})">${s}</button>`;
 return `<label>${label}</label><div class="pxnd">${B(0,-6,'left','←')}${B(0,6,'right','→')}${B(1,-6,'up','↑')}${B(1,6,'down','↓')}${B(2,-4,'smaller','−')}${B(2,4,'bigger','+')}${B(3,-3,'tilt left','↺')}${B(3,3,'tilt right','↻')}</div>`}
function body(w){const p=ED.px,t=ED.tab;
 if(t==='hair')return (p.h?sw(w,'hc','Hair colour'):'')+opts(w,'h','Hairstyle',HAIR_ON)+(p.h?sw(w,'sk','Streak'):'');
 if(t==='beard')return (p.f?sw(w,'fc','Facial hair colour',['same']):'')+opts(w,'f','Facial hair',groups('f',BEARD_OFF));
 if(t==='gear')return (p.g?sw(w,'c1','Main colour')+sw(w,'c2','Second colour'):'')+opts(w,'g','Outfit',groups('g',GEAR_OFF))+(p.g?opts(w,'pt','Pattern',[['',Object.keys(lookOpts('pt',w))]]):'');
 if(t==='head')return (p.q?sw(w,'qc','Headwear colour'):'')+opts(w,'v','Eyewear',[['',Object.keys(lookOpts('v',w))]])+opts(w,'n','Around the neck',[['',Object.keys(lookOpts('n',w)).filter(v=>!NECK_OFF.includes(v))]])+opts(w,'q','Headwear',groups('q'));
 const hd=p.h||p.f||p.q||p.v,bd=p.g||p.n;return !hd&&!bd?'<p class="muted tiny">Pick some hair, an outfit or a hat first, then line it up with the photo here.</p>'
  :`<p class="muted tiny">Line the pieces up with the photo.</p>${hd?nudge('h','Hair, facial hair, hat and eyewear'):''}${bd?nudge('b','Outfit and neckwear'):''}<button type="button" class="btn ghost" onclick="pxReset()">Back to the usual place</button>`}
function edit(keep){const w=S.w[ED.id];if(!pxCan(w)){ED=null;return closeModal()}const any=pxClean(ED.px,w);
 const c=tcCard(Object.assign({},w,{px:any}),{noWear:true,nofg:true});
 openModal(`<div class="lkhd"><div class="lkcard">${c}</div><div class="lkside"><div class="h mhd">Change look</div><p class="muted tiny">Pixel hair, facial hair, clothes and accessories, over their photo.</p>${any?'<button type="button" class="btn sec" onclick="pxOff()">Take it all off</button>':''}</div></div>
 <div class="lktabs" role="tablist">${TABS.map(([k,n])=>`<button type="button" role="tab" aria-selected="${k===ED.tab}" class="${k===ED.tab?'on':''}" onclick="pxTab('${k}')">${n}</button>`).join('')}</div>${body(w)}
 <button class="btn mt" onclick="pxSave()">Save look</button><button class="btn ghost" onclick="showW('${w.id}')">Cancel</button>`,keep)}
window.pxTab=t=>{if(ED){ED.tab=t;edit(1)}};
window.pxSet=(k,v)=>{if(!ED)return;const p=ED.px;if(v==='none')delete p[k];else p[k]=v;
 /* a first pick comes in a colour that shows */
 if(k==='h'&&v!=='none'&&!p.hc)p.hc='black';if(k==='f'&&v!=='none'&&!p.fc)p.fc=p.hc||'black';if(k==='g'&&v!=='none'){if(!p.c1)p.c1='black';if(!p.c2)p.c2='red'}if(k==='q'&&v!=='none'&&!p.qc)p.qc='black';if(k==='n'&&v!=='none'&&!p.c2)p.c2='red';edit(1)};
window.pxNudge=(g,i,d)=>{if(!ED)return;const a=ED.px.a=ED.px.a||{h:[0,0,0,0],b:[0,0,0,0]};const v=a[g].slice();v[i]+=d;a[g]=adj(v);edit(1)};
window.pxReset=()=>{if(ED){delete ED.px.a;edit(1)}};
window.pxOff=()=>{if(ED){ED.px={};edit(1)}};
window.pxSave=function(){if(mpLocked())return;const w=ED&&S.w[ED.id];if(!pxCan(w))return;const p=pxClean(ED.px,w);if(p)w.px=p;else delete w.px;delete LAST[w.id];ED=null;save();render();showW(w.id);toast(p?`${w.name} has a new look.`:`${w.name} is back to their own look.`)};
window.pxClean=pxClean;
})();
