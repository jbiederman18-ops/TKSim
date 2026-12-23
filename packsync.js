/* ===================== SHARED PHOTO PACK (v601)
   The pack lives in Firebase Storage, folder pack/ of the bucket in firebase-config.js (v775; it was photos/pack/ in
   the repo before). tools/photo-pack.py writes it from a Photo Studio export into build/pack/, and you upload that. A few seconds after launch each device imports whatever it's missing into its own photos (IMG, IndexedDB),
   exactly like importing the pack by hand: card photos, All Stars photos, cut-outs and belts. The index lists every
   photo with a hash of its data URL, and only the chunks holding something new are downloaded.
   - A player's own photo always wins. A photo the pack put there is replaced when the pack updates it.
   - A cut-out only comes along with the pack's own card photo (it has to match the card it was cut from, see cut.js).
   - A pack photo the player deleted stays deleted.
   localStorage 'tksim_pack' remembers, per photo, which pack version this device has already dealt with.
   The service worker never caches it (another site, and the photos are already stored once, in IndexedDB). */
const PACK_KEY='tksim_pack';
/* a file of the pack in Firebase Storage (public read for pack/ only, see firebase/storage.rules) */
function packUrl(f){const b=window.TK_FIREBASE&&TK_FIREBASE.storageBucket;return b?'https://firebasestorage.googleapis.com/v0/b/'+b+'/o/'+encodeURIComponent('pack/'+f)+'?alt=media':null}
function packHash(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(16)}
let PACKING=false;
async function packSync(){if(PACKING||typeof fetch==='undefined'||navigator.onLine===false)return;PACKING=true;
 try{await (IMGREADY||Promise.resolve());
  const u=packUrl('index.json');if(!u)return;const r=await fetch(u,{cache:'no-cache'});if(!r.ok)return;const ix=await r.json();if(!ix||!Array.isArray(ix.chunks))return;
  let seen={};try{seen=JSON.parse(localStorage.getItem(PACK_KEY)||'{}')||{}}catch(e){}
  const keep=()=>{try{localStorage.setItem(PACK_KEY,JSON.stringify(seen))}catch(e){}};
  const want={},where={};ix.chunks.forEach(c=>{for(const k in c.h){want[k]=c.h[k];where[k]=c.f}});
  const keys=Object.keys(want).filter(k=>seen[k]!==want[k]).sort((a,b)=>a.startsWith('cut:')-b.startsWith('cut:'));
  if(!keys.length)return;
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
  keep();if(!take.size)return;
  const files=[...new Set([...take].map(k=>where[k]))];let n=0;
  for(const f of files){let c;try{const res=await fetch(packUrl(f));if(!res.ok)continue;c=await res.json()}catch(e){continue}
   const got=Object.keys(c).filter(k=>take.has(k)&&typeof c[k]==='string'&&c[k].startsWith('data:image/'));if(!got.length)continue;
   const old={};got.forEach(k=>{old[k]=IMG[k];IMG[k]=c[k]});
   if(!await saveImgNow()){got.forEach(k=>{if(old[k]==null)delete IMG[k];else IMG[k]=old[k]});toast('Not enough storage on this device for the shared photos.');break}
   got.forEach(k=>{seen[k]=want[k];if(!k.startsWith('cut:'))n++});keep()}
  if(n){if(S)try{render()}catch(e){}else if(window.titleRefresh)titleRefresh();toast(`📸 ${n} shared photo${n>1?'s':''} added.`)}
 }catch(e){console.warn('photo pack',e)}finally{PACKING=false}}
window.addEventListener('load',()=>setTimeout(packSync,3000));
