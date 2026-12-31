/* ===================== SHARED PHOTO PACK (v601)
   The pack lives in Firebase Storage, folder pack/ of the bucket in firebase-config.js (v775; it was photos/pack/ in
   the repo before). tools/photo-pack.py writes it from a Photo Studio export into build/pack/, and you upload that. The device imports what it's missing at launch, or as soon as the title hand needs it (IMG, IndexedDB),
   exactly like importing the pack by hand: card photos, All Stars photos, cut-outs and belts. The index lists every
   photo with a hash of its data URL, and only the files holding something new are downloaded.
   - v1216: photos come as WebP (index2.json, b-*.bin: the pictures' own bytes, a quarter of the size). First a small
     version of every wrestler and belt, then the real ones in their place, then the cut-outs. A browser without WebP
     gets the first pack (index.json, p-*.json: JPEG), and so does everyone until the new one is online.
   - A player's own photo always wins. A photo the pack put there is replaced when the pack updates it.
   - A cut-out only comes along with the pack's own card photo (it has to match the card it was cut from, see cut.js).
   - A pack photo the player deleted stays deleted. Nearly all of them gone at once is lost storage, not a choice, so
     they all come again (v1205).
   - A file that fails doesn't stop the others, and is tried again later in the session.
   - If the photo storage can't be used (PSAVED is null), the photos are shown for this session and nothing is recorded.
   - v1217: a device that had the photos and opens without them (PACKLOST) also keeps the pack's files in the cache 'tksim-pack',
     so the next time it happens they come from there, not the internet. It isn't told they were "added": it had them already.
   localStorage 'tksim_pack' remembers, per photo, which pack version this device has already dealt with.
   The service worker never caches it (another site, and the photos are already stored once, in IndexedDB); it only leaves 'tksim-pack' alone. */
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
/* Gives up only when nothing has arrived for 15 seconds: a slow connection needs longer than that for a whole file. */
async function packBlob(url,cache){
 const controller=new AbortController();let timer;const wait=()=>{clearTimeout(timer);timer=setTimeout(()=>controller.abort(),15000)};wait();
 try{const response=await fetch(url,{cache,signal:controller.signal});if(!response.ok)throw Object.assign(new Error('photo pack: '+response.status),{status:response.status});
  const parts=[],reader=response.body.getReader();for(;;){const {done,value}=await reader.read();if(done)break;wait();parts.push(value)}
  return new Blob(parts)}
 finally{clearTimeout(timer)}
}
const packJson=async(url,cache)=>new Response(await packBlob(url,cache)).json();
/* can this browser show a WebP? (iPhones since iOS 14) */
const packWebp=()=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.width===1);i.onerror=()=>r(false);i.src='data:image/webp;base64,UklGRkoAAABXRUJQVlA4WAoAAAAQAAAAAAAAAAAAQUxQSAwAAAARBxAR/Q9ERP8DAABWUDggGAAAABQBAJ0BKgEAAQAAAP4AAA3AAP7mtQAAAA=='});
/* the pack's files, in the order to fetch them: {f, p:[[key, hash, bytes, a cut-out's mark]]}, or null */
async function packIndex(){
 if(await packWebp())try{const ix=await packJson(packUrl('index2.json'),'no-cache');if(ix&&Array.isArray(ix.files)){try{lsPut(PACK_KEY+'2','1')}catch(e){}return ix.files}}
  catch(e){if(e.status!==404&&e.status!==403)throw e;if(localStorage.getItem(PACK_KEY+'2'))return null/* it was there before: don't go back to the big ones */}
 const ix=await packJson(packUrl('index.json'),'no-cache');return ix&&Array.isArray(ix.chunks)?ix.chunks.map(c=>({f:c.f,p:Object.entries(c.h),json:1})):null}
/* one file's photos, as data URLs by key */
async function packFile(file){const kept=await packCopy(file.f);
 if(kept)try{const o=await packRead(file,kept);PACKFROM.copy++;return o}catch(e){}/* a broken copy: download it */
 const b=await packBlob(packUrl(file.f)),o=await packRead(file,b);PACKFROM.net++;
 if(PACKLOST)try{await (await caches.open('tksim-pack')).put(file.f,new Response(b))}catch(e){}/* no room: it downloads again next time */
 return o}
/* PACKLOST: this device had the photos, and nearly all were gone when the game opened. PACKFROM: where this session's files came from */
let PACKLOST=null;const PACKFROM={copy:0,net:0};
async function packCopy(f){if(!PACKLOST||!window.caches)return null;try{const r=await (await caches.open('tksim-pack')).match(f);return r?await r.blob():null}catch(e){return null}}
/* copies of files the pack no longer has */
async function packTidy(ix){try{if(!await caches.has('tksim-pack'))return;const c=await caches.open('tksim-pack'),now=new Set(ix.map(x=>new URL(x.f,location.href).href));for(const r of await c.keys())if(!now.has(r.url))await c.delete(r)}catch(e){}}
async function packRead(file,b){if(file.json)return new Response(b).json();
 const a=new Uint8Array(await b.arrayBuffer()),o={};let at=0;if(a.length!==file.p.reduce((n,x)=>n+x[2],0))throw new Error('photo pack: '+file.f+' is cut short');
 for(const [k,,len,tk] of file.p){let s='';const end=at+len;for(;at<end;at+=32768)s+=String.fromCharCode.apply(null,a.subarray(at,Math.min(end,at+32768)));at=end;
  o[k]='data:image/webp;'+(tk?'tk='+tk+';':'')+'base64,'+btoa(s)}
 return o}
/* true: nothing left to fetch. false: something didn't arrive, worth another try. */
async function loadPhotoPack(){if(typeof fetch==='undefined'||!packUrl(''))return true;if(navigator.onLine===false)return false;
 let left=false,drew=false;const added=new Set();
 try{await (IMGREADY||Promise.resolve());
  const ix=await packIndex();if(!ix)return true;
  const mem=PSAVED===null;
  let seen={};if(!mem)try{seen=JSON.parse(localStorage.getItem(PACK_KEY)||'{}')||{}}catch(e){}
  const keep=()=>{if(!mem)try{lsPut(PACK_KEY,JSON.stringify(seen))}catch(e){}};
  /* want: each photo's real version, the last one listed. small: the one that comes before it, if there is one */
  const want={},small={};ix.forEach(c=>c.p.forEach(([k,h])=>{if(want[k])small[k]=want[k];want[k]=h}));
  const had=Object.keys(seen).filter(k=>want[k]&&!k.startsWith('cut:'));
  const gone=had.length>=20&&had.filter(k=>IMG[k]!=null).length<had.length*.1;if(gone)seen={};
  /* decided once, at launch. 'tksim_pack3' (the whole pack was here) says so when localStorage had no room for the list */
  if(PACKLOST===null){const all=Object.keys(want).filter(k=>!k.startsWith('cut:'));let whole=false;try{whole=!!localStorage.getItem(PACK_KEY+'3')}catch(e){}
   PACKLOST=mem||gone||whole&&all.filter(k=>IMG[k]!=null).length<all.length*.1}
  packTidy(ix);const whole=()=>{if(!mem)try{lsPut(PACK_KEY+'3','1')}catch(e){}};
  const keys=Object.keys(want).filter(k=>seen[k]!==want[k]).sort((a,b)=>a.startsWith('cut:')-b.startsWith('cut:'));
  if(!keys.length){whole();return true}
  /* was: what each photo to fetch looked like, so one the player changes or removes meanwhile is left alone */
  const take=new Set(),was={};let i=0;
  for(const k of keys){if(++i%20===0)await new Promise(r=>setTimeout(r,0));/* hashing ~100 KB strings: let the game breathe */
   const have=was[k]=IMG[k];
   if(k.startsWith('cut:')){const b=k.slice(4);const bh=take.has(b)?want[b]:IMG[b]!=null?packHash(IMG[b]):null;
    if(bh===want[b]&&have!=null&&packHash(have)===want[k]){seen[k]=want[k];continue}
    if(bh===want[b])take.add(k);else seen[k]=want[k];continue}
   if(have==null){if(seen[k])seen[k]=want[k];else take.add(k);continue}
   const hh=packHash(have);
   if(hh!==want[k]&&(seen[k]&&hh===seen[k]||hh===small[k]))take.add(k);/* an older pack photo, or the small one: update it */
   else seen[k]=want[k]/* already have it, or it's the player's own */}
  keep();if(!take.size){whole();return true}
  /* a small version is only for a wrestler with no photo yet */
  const needs=(k,h)=>take.has(k)&&(h===want[k]||was[k]==null);
  const files=ix.filter(c=>c.p.some(([k,h])=>needs(k,h)));let bad=0,drawn=0;
  /* v1215: the first file comes alone, so photos show soonest on a slow connection; after it, four download at a time */
  const coming=[];const fetchTo=n=>{while(coming.length<Math.min(n,files.length)){const p=packFile(files[coming.length]);p.catch(()=>{});coming.push(p)}};
  for(let i=0;i<files.length;i++){let c;fetchTo(i?i+4:1);try{c=await coming[i];coming[i]=null;bad=0}catch(e){left=true;if(++bad>1||navigator.onLine===false)break;continue}/* two in a row: the connection is down */
   const got=files[i].p.filter(([k,h])=>needs(k,h)&&typeof c[k]==='string'&&c[k].startsWith('data:image/')).filter(([k])=>{
    if(k.startsWith('cut:')||IMG[k]===was[k])return true;take.delete(k);seen[k]=want[k];return false/* theirs now */});if(!got.length)continue;drew=true;
   const old={},cuts={};got.forEach(([k])=>{const q='cut:'+k;old[k]=IMG[k];if(want[q])cuts[q]=IMG[q];IMG[k]=c[k];if(mem)PMEM[k]=c[k];
    if(old[k]!=null&&want[q]&&window.cutMove){cutMove(k,old[k]);if(mem&&IMG[q])PMEM[q]=IMG[q]}});
   const back=(k,v)=>{if(v==null)delete IMG[k];else IMG[k]=v};
   if(!mem&&!await saveImgNow()){got.forEach(([k])=>back(k,old[k]));Object.keys(cuts).forEach(k=>back(k,cuts[k]));toast('Not enough storage on this device for the shared photos.');left=false;break}
   got.forEach(([k,h])=>{if(k.startsWith('cut:')&&IMG[k]==null){left=true;return}/* its card photo hasn't come yet (cut.js dropped it) */
    seen[k]=h;if(!k.startsWith('cut:')){if(old[k]==null)added.add(k);was[k]=c[k]}});keep();
   if(Date.now()-drawn>4000||!i){drawn=Date.now();packShow()}}
  if(!left)whole();
 }catch(e){console.warn('photo pack',e);left=true}
 const n=added.size;if(drew&&S)try{render()}catch(e){}if(n&&!PACKLOST)toast(`📸 ${n} shared photo${n>1?'s':''} added.`);
 return !left}
/* photos so far, while the rest download: on the menu, or on a screen nobody is in the middle of using */
function packShow(){try{if(typeof titleUp==='function'&&titleUp())titleRefresh();else if(S&&!busy()&&!(typeof LIVE!=='undefined'&&LIVE))render()}catch(e){}}
window.addEventListener('load',()=>setTimeout(packSync,3000));
window.addEventListener('online',packAgain);
