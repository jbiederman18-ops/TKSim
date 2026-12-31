/* Tony Khan Simulator — card photos (v170; the on-device cut-out tool was removed in v563).
   A wrestler photo that's already a cut-out (a see-through background, e.g. an iPhone's touch-and-hold → Copy Subject) is
   set on the card backdrop with a soft shadow, so the roster matches. Any other photo is kept as it is, background and all.
   v562: the cut-out is kept beside the card photo (IMG['cut:'+id]) so an All Stars game can rebuild the card on its 80s
   laser grid while 2026 shows the saved gold one. Loaded after the main script. */
'use strict';
(function(){
function imgOf(url){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url})}
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
/* v611: hand a scratch canvas's picture memory back right away. Left for the garbage collector, an All Stars game's
   laser-grid cards (four scratch canvases per card, hundreds of cards) piled up hundreds of MB on a phone. The finished
   pictures are untouched — only the scratch work is let go sooner. */
const drop=(...cs)=>cs.forEach(c=>{try{if(c&&c.width){c.width=0;c.height=0}}catch(e){}});
/* is this picture already a cut-out? (a meaningful share of see-through pixels) */
function hasAlpha(c){const d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=16)if(d[i]<200)n++;return n>d.length/16*.04}
window.photoHasAlpha=hasAlpha;
/* the backdrop is AEW's own black-and-gold card art (card-bg.jpg), the same one behind every card slot */
let BG=null,BGP=null;
function bgReady(){if(BG)return Promise.resolve(BG);if(!BGP)BGP=new Promise(res=>{const im=new Image();im.onload=()=>{BG=im;res(im)};im.onerror=()=>{BGP=null;res(null)};im.src='card-bg.jpg'});return BGP}
bgReady();
function backdrop(x,W,H,w,bg){const B=bg||BG;if(B){const iw=B.naturalWidth,ih=B.naturalHeight,s=Math.max(W/iw,H/ih);x.drawImage(B,(W-iw*s)/2,(H-ih*s)/2,iw*s,ih*s);return}
 x.fillStyle='#111';x.fillRect(0,0,W,H)}
/* subject (a canvas with transparency) → finished card photo */
/* v378: card photos are saved at 480×640 with light compression (were 240×320 at 0.7), so they stay sharp on a 3× phone
   screen and the TV. A photo that's already smaller (saved before v378) keeps its size — scaling it up adds no detail. */
const PW=480,PH=640,PQ=.88;
window.PHOTO_Q=PQ;
function composeC(sub,w,bg){const W=sub.width,H=sub.height;const c=canvas(W,H);const x=c.getContext('2d');backdrop(x,W,H,w,bg);
 x.save();x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=Math.round(W/16);x.shadowOffsetY=Math.round(W/90);x.drawImage(sub,0,0);x.restore();return c}
function compose(sub,w){const W=sub.width,H=sub.height;const c=composeC(sub,w);
 if(W<=PW)return c.toDataURL('image/jpeg',PQ);
 const o=canvas(PW,PH);const ox=o.getContext('2d');ox.imageSmoothingQuality='high';ox.drawImage(c,0,0,PW,PH);return o.toDataURL('image/jpeg',PQ)}
/* a photo on its way in: a cut-out goes on the backdrop (and its cut-out is kept); anything else is saved as it is */
async function cutPhoto(url,id){/* id is where the photo is saved: a wrestler id, or 'as:'+id for an All Stars era photo (v567) */const w=S&&S.w&&(S.w[id]||S.w[String(id).replace(/^as:/,'')]);const im=await imgOf(url);const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height;
 const sub=canvas(W,H);sub.getContext('2d').drawImage(im,0,0,W,H);if(!w||!hasAlpha(sub))return small(url);
 await bgReady();const out=compose(sub,w);try{PEND[id]={from:out,cut:packCut(sub,out)}}catch(e){console.warn('cut keep',e)}return out}
/* a big intake photo that couldn't be cut out still gets saved at the usual card size */
async function small(url){const im=await imgOf(url);if((im.naturalWidth||im.width)<=PW)return url;const c=canvas(PW,PH);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,PW,PH);return c.toDataURL(url.startsWith('data:image/png')?'image/png':'image/jpeg',PQ)}
window.cutWork=()=>[PW,PH];
/* ---- v562: every cut-out is kept beside its card photo, as IMG['cut:'+id], so the card can be rebuilt on a different
   backdrop: an All Stars game shows it on the 80s laser grid, while the saved card photo (on the gold backdrop) stays
   exactly as it was for 2026. To stay small it's one JPEG (a WebP in the shared pack) twice the card's height: the wrestler on top, the see-through
   mask (white = wrestler) underneath. It's tagged with the card photo it came from (;tk=… in the data URL), and a
   cut-out whose card photo was replaced or deleted is dropped on the next save. */
const PEND={};
const tkOf=u=>{const s=u?u.length+':'+u.slice(-24):'';let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36)};
const cutTk=c=>{const m=/^data:image\/(?:jpeg|webp);tk=([a-z0-9]+);/.exec(c||'');return m?m[1]:''};
function packCut(sub,out){const cw=Math.min(sub.width,PW),ch=Math.round(sub.height*cw/sub.width);const c=canvas(cw,ch*2),x=c.getContext('2d');
 x.fillStyle='#000';x.fillRect(0,0,cw,ch*2);x.imageSmoothingQuality='high';x.drawImage(sub,0,0,cw,ch);
 const t=canvas(cw,ch),tx=t.getContext('2d');tx.drawImage(sub,0,0,cw,ch);const d=tx.getImageData(0,0,cw,ch).data;const m=x.createImageData(cw,ch);
 for(let i=0;i<d.length;i+=4){const a=d[i+3];m.data[i]=m.data[i+1]=m.data[i+2]=a;m.data[i+3]=255}x.putImageData(m,0,ch);
 return c.toDataURL('image/jpeg',.86).replace('data:image/jpeg;base64,','data:image/jpeg;tk='+tkOf(out)+';base64,')}
/* the wrestler back out of a kept cut-out, as a see-through canvas */
async function unpackCut(c){const im=await imgOf(c.replace(/;tk=[a-z0-9]+/,''));const cw=im.naturalWidth||im.width,ch=Math.round((im.naturalHeight||im.height)/2);
 const t=canvas(cw,ch*2),tx=t.getContext('2d');tx.drawImage(im,0,0);const top=tx.getImageData(0,0,cw,ch),bot=tx.getImageData(0,ch,cw,ch).data,d=top.data;
 for(let i=0;i<d.length;i+=4){let a=bot[i];a=a<10?0:a>245?255:a;const k=255/Math.max(a,90);d[i]=Math.min(255,d[i]*k);d[i+1]=Math.min(255,d[i+1]*k);d[i+2]=Math.min(255,d[i+2]*k);d[i+3]=a}
 const o=canvas(cw,ch);o.getContext('2d').putImageData(top,0,0);drop(t);return o}
const wKey=k=>k&&!/^(cut|belt):/.test(k);
const hasCut=id=>!!IMG[id]&&cutTk(IMG['cut:'+id])===tkOf(IMG[id]);
/* before every photo save: file the new cut-outs with their card photos, drop the ones whose photo changed */
function cutSync(){try{for(const id in PEND){if(IMG[id]===PEND[id].from){IMG['cut:'+id]=PEND[id].cut;delete PEND[id]}}
 const ks=Object.keys(PEND);if(ks.length>40)ks.slice(0,ks.length-40).forEach(k=>delete PEND[k]);
 if(IMGALL)Object.keys(IMG).forEach(k=>{if(k.startsWith('cut:')&&!hasCut(k.slice(4)))delete IMG[k]})}catch(e){console.warn('cut sync',e)}}
hookStep('saveImg','cut.js: kept cut-outs',{before(){cutSync()}});
hookStep('saveImgNow','cut.js: kept cut-outs',{before(){cutSync()}});
window.photoHasCut=hasCut;
/* v1216: the shared pack put another version of the same card photo in place (packsync.js): its cut-out goes with it */
window.cutMove=(id,from)=>{const q='cut:'+id,c=IMG[q];if(c&&IMG[id]&&cutTk(c)===tkOf(from))IMG[q]=c.replace(/;tk=[a-z0-9]+/,';tk='+tkOf(IMG[id]))};
/* ---- showing it: in an All Stars game a card with a kept cut-out is rebuilt on the laser grid, once per photo per
   session (as a blob link), and swapped into the page when it's ready. Everything else shows the saved card photo. ---- */
const GRID={};let GBG=null,GQ=[],GRUN=false;
function gridBg(){if(!GBG)GBG=imgOf('card-bg-80s.jpg').catch(()=>{GBG=null;return null});return GBG}
const as90=()=>typeof window.AS90==='function'&&window.AS90();
function gridUrl(k,c){const g=GRID[k];if(g&&g.c===c)return g.u;return null}
function gridWant(k){const c=IMG['cut:'+k];if(!c||!hasCut(k))return;const g=GRID[k];if(g&&g.c===c)return;if(!GQ.some(q=>q[0]===k))GQ.push([k,c]);if(!GRUN)setTimeout(gridRun,0)}
/* v611: a card is rebuilt on the laser grid only when it's on screen or about to scroll on. Building every card a list
   might show (the All Stars draft board has hundreds) unpacked every cut-out at once and held ~300 MB of pictures on the
   phone. Same picture, same quality — just made when it's needed. */
const GIO=typeof IntersectionObserver==='function'?new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;GIO.unobserve(e.target);const k=e.target.dataset.c90;if(k)gridWant(k)}),{rootMargin:'900px 0px'}):null;
/* v612: with the worker doing the work, every card a list shows is also made quietly in the background (on-screen ones jump
   the line), so by the time you scroll to a card it's usually ready — no gold flash. A finished card is only a small JPEG. */
const GQB=[];
function gridLater(k){if(!gridWorker())return;const c=IMG['cut:'+k];if(!c||!hasCut(k))return;const g=GRID[k];if(g&&g.c===c)return;if(!GQB.some(q=>q[0]===k))GQB.push([k,c]);if(!GRUN)setTimeout(gridRun,0)}
function gridWatch(n){try{if(!n||n.nodeType!==1)return;const l=n.matches&&n.matches('img[data-c90]')?[n]:[];n.querySelectorAll&&n.querySelectorAll('img[data-c90]').forEach(i=>l.push(i));
 l.forEach(i=>{if(GIO)GIO.observe(i);else gridWant(i.dataset.c90)});l.forEach(i=>gridLater(i.dataset.c90))}catch(e){}}
if(typeof MutationObserver==='function')new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(gridWatch))).observe(document.documentElement,{childList:true,subtree:true});
/* v612: the rebuilding happens off to the side (a background worker), so scrolling, card flips and the reveal never wait on
   it. Same steps and the same picture as before. A phone that can't do that (before iOS 16.4) builds it here as it always did. */
const GW_SRC=`let BG=null;
onmessage=async e=>{const m=e.data;try{if(m.bg){BG=await createImageBitmap(m.bg);return}
 const im=await createImageBitmap(m.cut);const cw=im.width,ch=Math.round(im.height/2);
 const t=new OffscreenCanvas(cw,ch*2),tx=t.getContext('2d',{willReadFrequently:true});tx.drawImage(im,0,0);im.close();
 const top=tx.getImageData(0,0,cw,ch),bot=tx.getImageData(0,ch,cw,ch).data,d=top.data;
 for(let i=0;i<d.length;i+=4){let a=bot[i];a=a<10?0:a>245?255:a;const k=255/Math.max(a,90);d[i]=Math.min(255,d[i]*k);d[i+1]=Math.min(255,d[i+1]*k);d[i+2]=Math.min(255,d[i+2]*k);d[i+3]=a}
 const o=new OffscreenCanvas(cw,ch);o.getContext('2d').putImageData(top,0,0);t.width=t.height=0;
 const c=new OffscreenCanvas(cw,ch),x=c.getContext('2d');
 if(BG){const iw=BG.width,ih=BG.height,s=Math.max(cw/iw,ch/ih);x.drawImage(BG,(cw-iw*s)/2,(ch-ih*s)/2,iw*s,ih*s)}else{x.fillStyle='#111';x.fillRect(0,0,cw,ch)}
 x.save();x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=Math.round(cw/16);x.shadowOffsetY=Math.round(cw/90);x.drawImage(o,0,0);x.restore();o.width=o.height=0;
 const b=await c.convertToBlob({type:'image/jpeg',quality:.9});c.width=c.height=0;postMessage({id:m.id,b})}catch(err){postMessage({id:m.id,err:String(err)})}};`;
let GW=null,GWOK=null,GWN=0;const GWP={};
function gridWorker(){if(GWOK!==null)return GWOK?GW:null;
 try{if(typeof OffscreenCanvas!=='function'||typeof createImageBitmap!=='function'||typeof Worker!=='function'||!OffscreenCanvas.prototype.convertToBlob)throw 0;
  GW=new Worker(URL.createObjectURL(new Blob([GW_SRC],{type:'text/javascript'})));
  GW.onmessage=e=>{const p=GWP[e.data.id];if(!p)return;delete GWP[e.data.id];e.data.b?p.res(e.data.b):p.rej(e.data.err)};
  GW.onerror=()=>{GWOK=false;Object.keys(GWP).forEach(id=>{GWP[id].rej('worker');delete GWP[id]})};
  fetch('card-bg-80s.jpg').then(r=>r.blob()).then(bg=>GW.postMessage({bg})).catch(()=>{});GWOK=true;return GW}catch(e){GWOK=false;return null}}
const dataBlob=u=>fetch(u).then(r=>r.blob());
async function gridBuild(k,c){const w=gridWorker();
 if(w){try{const cut=await dataBlob(c.replace(/;tk=[a-z0-9]+/,''));return await new Promise((res,rej)=>{const id=++GWN;GWP[id]={res,rej};w.postMessage({id,cut})})}catch(e){/* fall through to the old way */}}
 const bg=await gridBg();if(!bg)return null;const sub=await unpackCut(c);const cv=composeC(sub,S&&S.w&&S.w[k],bg);
 const b=await new Promise(r=>cv.toBlob(r,'image/jpeg',.9));drop(sub,cv);return b}
async function gridRun(){if(GRUN)return;GRUN=true;try{while(GQ.length||GQB.length){const [k,c]=GQ.length?GQ.pop()/* newest first: what just scrolled on */:GQB.shift();if(GRID[k]&&GRID[k].c===c)continue;if(IMG['cut:'+k]!==c)continue;
 try{const b=await gridBuild(k,c);if(!b)continue;const u=URL.createObjectURL(b);const old=GRID[k];GRID[k]={c,u};if(old)setTimeout(()=>{try{URL.revokeObjectURL(old.u)}catch(e){}},8000);
  document.querySelectorAll('img[data-c90="'+k+'"]').forEach(i=>{i.src=u})}catch(e){console.warn('grid card',e)}
 if(!GW)await new Promise(r=>setTimeout(r,0))}}finally{GRUN=false}}
/* v971: the picture an All Stars card shows, once it's ready, for pieces.js to draw on (null: no cut-out, the card photo) */
window.gridPic=async k=>{const c=IMG['cut:'+k];if(!c||!hasCut(k))return null;const g=gridUrl(k,c);if(g)return g;const b=await gridBuild(k,c);if(!b)return null;const u=URL.createObjectURL(b);GRID[k]={c,u};return u};
hookStep('portrait','cut.js: All Stars cards on the laser grid',{around(p0,...args){const h=p0.apply(this,args);
 try{const w=args[0];if(!w||!as90())return h;const k=typeof phKey==='function'?phKey(w):IMG[w.id]?w.id:(w.pid&&IMG[w.pid]?w.pid:null);const c=k&&hasCut(k)&&IMG['cut:'+k];if(!c)return h;
  const u=gridUrl(k,c);return u?h.replace(/src="[^"]*"/,'src="'+u+'"'):h.replace('<img ','<img data-c90="'+k+'" ')}catch(e){return h}}});
/* every photo comes in through here (Photo Studio, Quick photos, paste, bulk import). Never loses the photo. */
window.cutIn=async function(url,id){if(!url)return url;try{return await cutPhoto(url,id)}catch(e){console.warn('photo in',e);try{return await small(url)}catch(x){return url}}};
/* how much of the device's storage the game is using */
async function storeLine(){try{const e=await navigator.storage.estimate();if(!e||!e.quota)return '';const mb=x=>x>=1e9?(x/1e9).toFixed(1)+' GB':Math.round(x/1e6)+' MB';return `The game is using ${mb(e.usage||0)} of the ${mb(e.quota)} this device allows it.`}catch(e){return ''}}
window.cutStore=async function(){const el=document.getElementById('cutstore');if(el)el.textContent=await storeLine()};
/* the Photo Studio card: how to get a matching cut-out */
window.cutCard=function(){const ks=Object.keys(IMG).filter(k=>wKey(k)&&S.w[k.replace(/^as:/,'')]);const cut=ks.filter(hasCut).length,rest=ks.length-cut;
 return `<div class="card mt"><b>✂️ Cut-outs</b><div class="muted tiny" style="margin-top:4px">Paste a picture with a see-through background and the wrestler is set on the card backdrop, so the roster matches (and goes on the 80s grid in All Stars). On an iPhone, touch and hold the wrestler in a photo and choose <b>Copy Subject</b>. Any other picture is kept as it is.</div>${ks.length?`<div class="muted tiny" style="margin-top:6px">${cut} of ${ks.length} photos are cut-outs.${rest?` To put the others on the 80s grid in All Stars, paste them again with Copy Subject.`:''}</div>`:''}</div>`};
})();
