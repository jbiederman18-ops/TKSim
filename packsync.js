/* ===================== SHARED PHOTO PACK (v601)
   The pack lives in Firebase Storage, folder pack/ of the bucket in firebase-config.js (v775; it was photos/pack/ in
   the repo before). tools/photo-pack.py writes it from a Photo Studio export into build/pack/, and you upload that. The device imports what it's missing at launch, or as soon as the title hand needs it (IMG, IndexedDB),
   exactly like importing the pack by hand: card photos, All Stars photos, cut-outs and belts. The index lists every
   photo with a hash of its data URL, and only the chunks holding something new are downloaded.
   - A player's own photo always wins. A photo the pack put there is replaced when the pack updates it.
   - A cut-out only comes along with the pack's own card photo (it has to match the card it was cut from, see cut.js).
   - A pack photo the player deleted stays deleted. Nearly all of them gone at once is lost storage, not a choice, so
     they all come again (v1205).
   - A file that fails doesn't stop the others, and is tried again later in the session.
   - If the photo storage can't be used (PSAVED is null), the photos are shown for this session and nothing is recorded.
   localStorage 'tksim_pack' remembers, per photo, which pack version this device has already dealt with.
   The service worker never caches it (another site, and the photos are already stored once, in IndexedDB). */
const PACK_KEY='tksim_pack';
/* a file of the pack in Firebase Storage (public read for pack/ only, see firebase/storage.rules) */
function packUrl(f){const b=window.TK_FIREBASE&&TK_FIREBASE.storageBucket;return b?'https://firebasestorage.googleapis.com/v0/b/'+b+'/o/'+encodeURIComponent('pack/'+f)+'?alt=media':null}
function packHash(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(16)}
/* PACKREADY: the first try has settled, one way or the other */
let PACKING=null,PACKREADY=false,PACKLEFT=false,PACKTRY=0;
function packSync(){return PACKING||(PACKING=loadPhotoPack().then(done=>{
 PACKLEFT=!done;PACKREADY=true;if(window.titleRefresh)titleRefresh();
 if(!done&&PACKTRY<3)setTimeout(packAgain,[10000,60000,300000][PACKTRY++])
}))}
function packAgain(){if(!PACKLEFT)return;PACKLEFT=false;PACKING=null;packSync()}
/* Gives up only when nothing has arrived for 15 seconds: a file is about 6 MB, which a slow connection needs longer for. */
async function packJson(url,cache){
 const controller=new AbortController();let timer;const wait=()=>{clearTimeout(timer);timer=setTimeout(()=>controller.abort(),15000)};wait();
 try{const response=await fetch(url,{cache,signal:controller.signal});if(!response.ok)throw new Error('photo pack: '+response.status);
  const parts=[],reader=response.body.getReader();for(;;){const {done,value}=await reader.read();if(done)break;wait();parts.push(value)}
  return await new Response(new Blob(parts)).json()}
 finally{clearTimeout(timer)}
}
/* true: nothing left to fetch. false: something didn't arrive, worth another try. */
async function loadPhotoPack(){if(typeof fetch==='undefined')return true;if(navigator.onLine===false)return false;
 let n=0,left=false;
 try{await (IMGREADY||Promise.resolve());
  const u=packUrl('index.json');if(!u)return true;const ix=await packJson(u,'no-cache');if(!ix||!Array.isArray(ix.chunks))return true;
  const mem=PSAVED===null;
  let seen={};if(!mem)try{seen=JSON.parse(localStorage.getItem(PACK_KEY)||'{}')||{}}catch(e){}
  const keep=()=>{if(!mem)try{lsPut(PACK_KEY,JSON.stringify(seen))}catch(e){}};
  const want={},where={};ix.chunks.forEach(c=>{for(const k in c.h){want[k]=c.h[k];where[k]=c.f}});
  const had=Object.keys(seen).filter(k=>want[k]&&!k.startsWith('cut:'));
  if(had.length>=20&&had.filter(k=>IMG[k]!=null).length<had.length*.1)seen={};
  const keys=Object.keys(want).filter(k=>seen[k]!==want[k]).sort((a,b)=>a.startsWith('cut:')-b.startsWith('cut:'));
  if(!keys.length)return true;
  const take=new Set();let i=0;
  for(const k of keys){if(++i%20===0)await new Promise(r=>setTimeout(r,0));/* hashing ~100 KB strings: let the game breathe */
   const have=IMG[k];
   if(k.startsWith('cut:')){const b=k.slice(4);const bh=take.has(b)?want[b]:IMG[b]!=null?packHash(IMG[b]):null;
    if(bh===want[b]&&have!=null&&packHash(have)===want[k]){seen[k]=want[k];continue}
    if(bh===want[b])take.add(k);else seen[k]=want[k];continue}
   if(have==null){if(seen[k])seen[k]=want[k];else take.add(k);continue}
   const hh=packHash(have);
   if(hh!==want[k]&&seen[k]&&hh===seen[k])take.add(k);/* an older pack photo: update it */
   else seen[k]=want[k]/* already have it, or it's the player's own */}
  keep();if(!take.size)return true;
  const files=[...new Set([...take].map(k=>where[k]))];let bad=0,drawn=0;
  /* v1215: the first file comes alone, so photos show soonest on a slow connection; after it, three download at a time */
  const coming=[];const fetchTo=n=>{while(coming.length<Math.min(n,files.length)){const p=packJson(packUrl(files[coming.length]));p.catch(()=>{});coming.push(p)}};
  for(let i=0;i<files.length;i++){let c;fetchTo(i?i+3:1);try{c=await coming[i];coming[i]=null;bad=0}catch(e){left=true;if(++bad>1||navigator.onLine===false)break;continue}/* two in a row: the connection is down */
   const got=Object.keys(c).filter(k=>take.has(k)&&typeof c[k]==='string'&&c[k].startsWith('data:image/'));if(!got.length)continue;
   const old={};got.forEach(k=>{old[k]=IMG[k];IMG[k]=c[k];if(mem)PMEM[k]=c[k]});
   if(!mem&&!await saveImgNow()){got.forEach(k=>{if(old[k]==null)delete IMG[k];else IMG[k]=old[k]});toast('Not enough storage on this device for the shared photos.');left=false;break}
   got.forEach(k=>{if(k.startsWith('cut:')&&IMG[k]==null&&IMG[k.slice(4)]==null){left=true;return}/* its card photo hasn't come yet (cut.js dropped it) */
    seen[k]=want[k];if(!k.startsWith('cut:'))n++});keep();
   if(Date.now()-drawn>4000){drawn=Date.now();packShow()}}
 }catch(e){console.warn('photo pack',e);left=true}
 if(n){if(S)try{render()}catch(e){}toast(`📸 ${n} shared photo${n>1?'s':''} added.`)}
 return !left}
/* photos so far, while the rest download: on the menu, or on a screen nobody is in the middle of using */
function packShow(){try{if(typeof titleUp==='function'&&titleUp())titleRefresh();else if(S&&!busy()&&!(typeof LIVE!=='undefined'&&LIVE))render()}catch(e){}}
window.addEventListener('load',()=>setTimeout(packSync,3000));
window.addEventListener('online',packAgain);
