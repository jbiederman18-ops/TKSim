/* ===================== THE FIGURES =====================
   Every pixel look (Meatopia's cast, created wrestlers, prospects) as a modelled figure: modelDraw(w, look) gives a card
   picture, and lookDraw (looks.js) calls it. The choices, the hair, hats, outfits and props are looks.js's own; this file puts them
   on a body and gives the head a face.

   THE BODIES: bodies.webp holds one 96x128 map for each build (BUILDS: a pair of rows, bare and in loose clothes) and each pose
   (POSES). A pixel says what it is, not what colour it is:
     red: part (1 trunk, 2 neck, 3 upper arm, 4 forearm, 5 hand) + 8 on the wrestler's left (the picture's right) + 16 x light (1 to 5) + 128 on a line
     green and blue: where it sits. Trunk and neck: how far from the middle, how far below the neck. Arms: the way round, the way down.
   So an outfit is drawn once, flat (looks.js, FLAT), and each pixel of the body looks up its colour there (dress) and takes the body's light.
   The bodies were modelled from MakeHuman's base mesh (CC0), posed and rendered outside the game.

   THE FACES: headOf() works out a head from the face choices (shape, eyes, nose, mouth, marks), face() lights it and draws it pixel by
   pixel. What it has no drawing for (creature eyes, face paint, eyewear, a cigar) is stamped by looks.js's own face().
   A picture is W x H pixels of 5 units (480x640). Heads are drawn on looks.js's 80x107 grid and set down with the chin on the neck. */
(()=>{
const W=96,H=128,GW=80,GH=107,CX=48,CHIN=57,U=5;
const POSES=['down','hips','cross','turned','guard','flex1','flex','fist','fan','pole','horn','pray','claw','head','strum'],BUILDS=['lean','athletic','big','woman','strongwoman','bigwoman'];
/* a looks.js pose: the body's pose, and a hand drawn by hand over the model's own */
const POSE={down:['down'],crossed:['cross'],turned:['turned'],chin:['down'],hips:['hips'],fists:['guard','back'],flex1:['flex1','fist'],flex:['flex','fist'],pray:['pray'],point:['fist','point'],fist:['fist','back'],rock:['fist','rock'],peace:['fist','peace'],wave:['fist','open'],thumb:['fan','thumb'],ear:['head'],salute:['head'],
 mic:['horn'],trumpet:['horn'],megaphone:['horn'],broom:['pole'],sign:['pole'],crozier:['pole'],stop:['pole'],bat:['pole'],kendo:['pole'],guitar:['strum'],claws:['claw','claw']};
/* loose clothes: these go on the second row of a build */
const LOOSE=['jacket','studs','biker','robe','furcoat','feather','suit','tux','trench','minis','hoodie','puffer','general','poncho','burlap','varsity','track','strait','vampire','gi','knit','fursuit','plate','armor','space'];
/* costumes with a shape of their own, set over the body */
const STIFF=['barrel','cereal','fridge','blocks','doormat','shell'];
const SUIT=['suit','tux','trench','minis'],HANG=['suit','tux','trench','minis','robe','jacket','hoodie','puffer','poncho','burlap','varsity','track','general','knit','tee','shirt','jersey','apron','toga','gi','ref','waist','vampire','maid','turtle','furcoat','feather','fursuit','fur','doormat'];
/* cloth all the way down: no gap between the legs */
const LONG=['gown','toga','robe','trench','minis','apron','burlap','maid','furcoat','feather'];
/* under these a chest still shows a little */
const CHEST=['tee','shirt','jersey','turtle','knit','ref'];
/* cut on the body itself: cutOf() */
const CUT=['singlet','tank','top','overalls','toga','gown'];
/* gloves that belong to the outfit: whose colour they are */
const GLOVE={gown:r=>r.gear.c1,toon:()=>'#f4f2f8',space:()=>'#d9dce8'};
/* two fists or two claws */
const BOTH=['guard','flex','claw'];
/* below the belt: the outfits that go all the way down (F), and trousers (T); the rest wear trunks */
const FULL=['gown','space','toon','singlet','robe','furcoat','feather','suit','tux','trench','minis','jumpsuit','overalls','toga','fursuit','skeleton','mummy','hero','apron','maid','burlap','poncho','plate','armor','gi','oneshoulder','strait','fur'],TROUSERS=['tee','cutoff','shirt','hoodie','turtle','knit','jersey','varsity','track','puffer','waist','vampire','ref','jacket','studs','biker','vest','battle','general','cape','rash','tank','barrel','cereal','fridge','blocks','doormat','braces'];
const L=window.LK;if(!L)return;const {rgb,mix,MARKN,INKN}=L,num=a=>Math.round(a[0])<<16|Math.round(a[1])<<8|Math.round(a[2]),un=v=>[v>>16&255,v>>8&255,v&255],clamp=(v,a,b)=>v<a?a:v>b?b:v;
/* ---------- colour: line, deep, shade, mid, light, shine, with the shadows leaning cool ---------- */
const RC=new Map();
function ramp(v){let o=RC.get(v);if(o)return o;const [r,g,b]=un(v).map(q=>q/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),l0=(mx+mn)/2,d=mx-mn;let h=0,s=0;if(d){s=l0<=.5?d/(mx+mn):d/(2-mx-mn);h=(mx===r?(g-b)/d+6:mx===g?(b-r)/d+2:(r-g)/d+4)/6%1}
 const h2=(p,q,t)=>{t=(t%1+1)%1;return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p};
 o=[[.13,-.05],[.36,-.035],[.62,-.018],[.84,-.006],[1.04,0],[1.24,.012]].map(([k,sh])=>{const l=Math.min(.97,l0*k+(k>1.2?.05:0)),S=Math.min(1,s*(k<1?1.05:.95)),H_=h>.1&&h<.95||sh<0?h+sh:h,q=l<=.5?l*(1+S):l+S-l*S,p=2*l-q;return [h2(p,q,H_+1/3),h2(p,q,H_),h2(p,q,H_-1/3)].map(x=>Math.floor(255*clamp(x,0,1)))});
 if(RC.size>4000)RC.clear();RC.set(v,o);return o}
/* ---------- the body maps ---------- */
let MAPS=null;
const maps=()=>MAPS=MAPS||new Promise((ok,no)=>{const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);ok({w:im.width,d:x.getImageData(0,0,im.width,im.height).data})}catch(e){no(e)}};im.onerror=()=>{MAPS=null;no(new Error('bodies'))};im.src='bodies.webp'});
function bodyMap(m,build,loose,pose){const y0=(BUILDS.indexOf(build)*2+(loose?1:0))*H,x0=POSES.indexOf(pose)*W,n=W*H,o={pa:new Uint8Array(n),lf:new Uint8Array(n),lv:new Uint8Array(n),ln:new Uint8Array(n),a:new Float32Array(n),b:new Float32Array(n)};
 for(let j=0,p=0;j<H;j++)for(let i=0;i<W;i++,p++){const q=((y0+j)*m.w+x0+i)*4,r=m.d[q];if(!r)continue;const t=r&7;o.pa[p]=t;o.lf[p]=r>>3&1;o.lv[p]=r>>4&7;o.ln[p]=r>>7;const g=m.d[q+1]/127.5-1,b=m.d[q+2];if(t<3){o.a[p]=g*4.2;o.b[p]=b/20-1}else{o.a[p]=g*Math.PI;o.b[p]=b/140-.4}}
 return o}
/* the waist sits a little higher than the maps have it and the legs part lower down, which leaves the hips their room: everything from the
   ribs down reads as further down than it is, and the gap between the legs moves down GAP rows */
const GAP={lean:1,athletic:1,big:-1,woman:2,strongwoman:4,bigwoman:5},low_=b=>b>2.5?2.5+(b-2.5)*1.27:b;
function hips(B,pose,ch,cx1){const build=B.build;const K=GAP[build]||0,E=[];for(let j=0;j<H;j++){let a=-1,o=null;for(let i=CX-24;i<CX+24;i++){const t=B.pa[j*W+i];if(j>CHIN+44&&t===1){if(a>=0&&i-a>1&&a<CX+2&&i>CX-3)o=[a,i];a=i}}E.push(o)}
 for(let j=H-1;j>CHIN+44;j--){if(!K||!E[j]&&!E[j-K])continue;const [x0,x1]=E[j]||[CX,CX],[y0,y1]=E[j-K]||[CX,CX];for(let x=x0-1;x<=x1+1;x++){const p=j*W+x,q=j*W+x0-2;if(x>y0&&x<y1){B.pa[p]=0;continue}B.pa[p]=1;B.lf[p]=x<CX?0:1;B.lv[p]=x<CX?4:3;B.ln[p]=0;B.a[p]=(x+.5-CX)/8.2;B.b[p]=B.b[q]}}
 /* turned away, the chest is laid out again row by row: straight lines stay straight, and the far side is narrower */
 const tw=pose==='turned';if(tw){const C=[],Lx=[],Rx=[];for(let j=CHIN+18;j<CHIN+44;j++){let a=W,z=0,c=0,d=9;for(let i=0;i<W;i++){const p=j*W+i;if(B.pa[p]!==1)continue;a=Math.min(a,i);z=i;const e=Math.abs(B.a[p]);if(e<d){d=e;c=i}}if(d<.5){C.push(c);Lx.push(a);Rx.push(z)}}
  if(C.length){const mid=v=>v.sort((a,b)=>a-b)[v.length>>1],c=mid(C),l=Math.max(4,c-mid(Lx)),r=Math.max(4,mid(Rx)-c)+4;B.ctr=c;B.sr=r;cx1=l;for(let p=0;p<W*H;p++)if(B.pa[p]===1){const x=p%W+.5-(CX+Math.round((c-CX)*clamp(((p/W|0)-CHIN)/15,0,1)));B.a[p]=x/(x<0?l:r)*ch}}}
 for(let p=0;p<W*H;p++)if(B.pa[p]===1){const y=(p/W|0)-CHIN,t=clamp((y-(tw?8:26))/16,0,1);B.b[p]=low_(B.b[p]*(1-t)+(y-3)/8.1*t)}
 return cx1}
/* a drawn hand has a lit side (h), skin (s), shade (d) and lines (k); this rounds it off as the arms are, with a half step where skin meets the light (l) and
   the shade (m). v(i, j): the part at a place, or 0 */
function round(v){return (i,j)=>{const q=v(i,j);if(q!=='s')return q;const N=[[1,0],[-1,0],[0,1],[0,-1]];if(N.some(([a,b])=>v(i+a,j+b)==='d'||v(i+a,j+b)==='s'&&v(i+a*2,j+b*2)==='d'&&v(i-a,j-b)==='s'))return 'm';return N.some(([a,b])=>v(i+a,j+b)==='h')?'l':q}}
/* the hand on an arm that hangs, drawn for the right of the picture with its thumb towards the body: the back of a loose fist, about as wide as
   half the face. A big man's is a little wider, a woman's a little smaller */
const HANG_H=['...hhssssdd..','..hhsssssddd.','.hhssssssssdd','hhhsssssssssd','hhssssssssssd','hhskhhsssssdd','hsskhsssssssd','hsskssssssssd','hsdkhhskhhskd','hsdkhsskhsskd','ddkkhsskhsskd','.kkkhsskhsskd','...khsskhsskd','...kdsdkdsdkd','...kddkkddkd.','....dd..dd...'];
/* on a hip: an open hand, the four fingers laid forward over the hip and pointing down a little, the thumb behind */
const HIP_H=['........hhssss','......hhhsssss','....hhhhssssss','..hhhhsssssssd','hhhhssskssssdd','hssskkkhssssdd','dkkkhhhssksdd.','.hhhssskkssdd.','.dskkkkhhssd..','..khhhhsskd...','..hssskkkdd...','..dkkkhhsd....','....hhssd.....','....ddd.......'];
function handOn(B,s,x,y,pose,hf){const F=/woman/.test(B.build),hip=pose==='hips'||pose==='flex1'&&!s;if(hip){y-=3;x+=s?-3.5:3.5}const M=(hip?HIP_H:HANG_H).flatMap((q,j)=>!F&&(j===3||hip&&j===12)?[q,q]:[q]).map(q=>[...q].map((c,i)=>(B.build==='big'?[1,6,10]:F?[]:[6,10]).includes(i)?c+c:c).join('')),w=M[0].length,x0=Math.round(x-(w-1)/2+(s?-.5:.5)),g=(i,j)=>{const q=(M[j]||'')[s?i:w-1-i];return q&&q!=='.'?q:0},T=round(g),cv=s?{h:5,l:4.5,s:4,m:3.5,d:3,k:1}:{h:3,l:3.5,s:4,m:4.5,d:5,k:1};
  for(let j=0;j<=M.length;j++)for(let i=-1;i<=w;i++){const q=g(i,j),X=x0+i,Y=y+j;if(X<0||X>=W||Y>=H||!q&&!(g(i-1,j)||g(i+1,j)||g(i,j-1)))continue;const p=Y*W+X;B.pa[p]=5;B.lf[p]=s;const l=q?cv[T(i,j)]:1;B.lv[p]=l|0;hf[p]=l%1?1:0;B.ln[p]=q&&q!=='k'?0:1;B.a[p]=s?.6:-.4;B.b[p]=(j+1)/M.length}}
/* an arm that hangs down: the maps bulge at the elbow and pinch at the wrist, so from below the shoulder it is laid out again with an even
   taper, a little fuller at the top of the forearm, and lit as one round shape. hf: half a step lighter */
function hang(B,hf,loose,pose,sides){const K=Object.keys(B).filter(k=>B[k]&&B[k].length===W*H),Y0=73;for(const s of sides){const m={3:[0,0,0],4:[0,0,0],5:[0,0,0]};let yh=0;
  for(let p=0;p<W*H;p++){const t=B.pa[p];if(t>2&&B.lf[p]===s){m[t][0]+=p%W;m[t][1]+=p/W|0;m[t][2]++}}const at=(t,i)=>m[t][i]/Math.max(1,m[t][2]);
  if(!m[4][2]||!m[5][2]||at(4,1)<at(3,1)+9||at(5,1)<at(4,1)+6||Math.abs(at(5,0)-at(3,0))>14)continue;
  const row=y=>{let a=-1,z=-1,h=0;for(let x=s?CX+8:0;x<(s?W:CX-8);x++){const p=y*W+x;if(B.pa[p]>2&&B.lf[p]===s){if(a<0)a=x;z=x;if(B.pa[p]===5)h++}}return a<0?null:[a,z,h]},R=[];for(let y=0;y<H;y++)R.push(row(y));
  yh=R.findIndex(r=>r&&r[2]&&r[2]>=r[1]-r[0]);if(yh<Y0+15||!R[Y0]||!R[yh])continue;const T=R[Y0],E=R[Math.min(H-1,yh+1)]||R[yh],w0=T[1]-T[0]+1,w1=loose?Math.max(E[1]-E[0]+1,(R[yh-2]||E)[1]-(R[yh-2]||E)[0]+1):E[1]-E[0]+1,c0=(T[0]+T[1])/2,c1=(E[0]+E[1])/2,src={};for(const k of K)src[k]=B[k].slice();
  /* where the body's own edge is, from the first row the arm leaves it: what a slimmer arm uncovers is body up to there and nothing beyond */
  let bE=-1;for(let y=Y0;y<yh&&bE<0;y++){const r=R[y];if(!r)continue;const i=s?r[0]-1:r[1]+1;if(src.pa[y*W+i]===1)continue;for(let k=0,x=i;k<30;k++,x+=s?-1:1)if(src.pa[y*W+x]===1||src.pa[y*W+x]===2){bE=x;break}}
  /* an arm with its hand on the hip: the elbow stands out, the forearm comes back in, and there is daylight between the arm and the waist.
     All in steps away from the body's middle: xT the waist, shoulder [So,Si], crook of the elbow Ic, elbow Eo, wrist [Wo,Wi] */
  const hip=pose==='hips'||pose==='flex1'&&!s,F=/woman/.test(B.build),out=x=>s?x-CX:CX-1-x,back=d=>s?CX+d:CX-1-d;let H_=null;
  if(hip){const e=[];for(let y=Y0+8;y<yh-6;y++){const r=R[y],i=r&&(s?r[0]-1:r[1]+1);if(r&&src.pa[y*W+i]===1)e.push(out(i))}e.sort((p,q)=>p-q);const xT=e.length?e[e.length>>1]:out(s?E[0]:E[1]),So=Math.max(out(T[0]),out(T[1])),Si=Math.min(out(T[0]),out(T[1])),ww=(F?10:B.build==='big'?12:11)+(loose?1:0);
   yh-=F?4:5;bE=back(xT);H_={xT,So,Si,Ic:xT+(F?3:4)+(loose?0:1),Eo:Math.min(So+1,loose?47:46),Wi:xT-2,Wo:xT-3+ww};for(let y=yh;y<H;y++)for(let x=0;x<W;x++){const p=y*W+x;if(B.pa[p]>2&&B.lf[p]===s)B.pa[p]=5}}
  const bent=t=>{const h=H_,te=.5,u=t<te?1-t/te:(t-te)/(1-te),o=t<te?h.Eo+(h.So-h.Eo)*u*u:h.Eo+(h.Wo-h.Eo)*u**1.5,i=t<te?h.Ic+(h.Si-h.Ic)*u**1.4:h.Ic+(h.Wi-h.Ic)*u**1.3;return [Math.round(i),Math.round(o)].map(back).sort((p,q)=>p-q)};
  for(let y=62;y<yh;y++){const r=R[y];if(!r)continue;let [a,z]=r;if(y>=Y0){const t=(y-Y0)/(yh-Y0),w=Math.max(/woman/.test(B.build)?9.4:10,w0+(w1-w0)*(t<.45?t*.42:.189+(t-.45)/.55*.811)+(loose?.8:0)*Math.sin(t*Math.PI)),c=c0+(c1-c0)*t+(s?1:-1)*Math.sin(t*Math.PI)*.8;a=Math.round(c-w/2+.5);z=Math.round(c+w/2-.5);a=Math.max(loose?0:1,a);z=Math.min(W-(loose?1:2),z);if(hip)[a,z]=bent(t);
     const inn=s?r[0]-1:r[1]+1,body=src.pa[y*W+inn]===1;for(let x=r[0];x<=r[1];x++){const p=y*W+x;if(src.pa[p]>2&&src.lf[p]===s&&(x<a||x>z)){if(body&&(s?x<a:x>z)){if(bE>=0&&(s?x>bE:x<bE)){B.pa[p]=0;continue}for(const k of K)B[k][p]=src[k][y*W+inn];B.ln[p]=x===bE?1:0}else B.pa[p]=0}}
     for(let x=a;x<=z;x++){const q=y*W+Math.round(r[0]+(x-a)/Math.max(1,z-a)*(r[1]-r[0])),p=y*W+x;if(src.pa[q]<3)continue;for(const k of K)B[k][p]=src[k][q];if(B.pa[p]===5){B.pa[p]=4;B.b[p]=.99}}
     if(hip)for(let x=Math.max(0,r[0]);x<=r[1];x++){const p=y*W+x;if((x<a||x>z)&&src.pa[p]>2&&src.lf[p]===s&&out(x)>H_.xT)B.pa[p]=0}}
   const pit=y<Y0+2;for(let x=a;x<=z;x++){const p=y*W+x;if(B.pa[p]<3||B.pa[p]>4||B.lf[p]!==s)continue;const u=(x-a+.5)/(z-a+1),e=x===a||x===z;if(hip&&B.pa[p]===4&&y>Y0+(yh-Y0)*.55)B.b[p]=clamp(((y-Y0)/(yh-Y0)-.5)/.5-((s?u:1-u)-.5)*.3+.1,.1,.99);/* cuffs and wristbands run square across the forearm */if(pit&&(s?u<.42:u>.6))continue;if(!e||y<Y0)B.ln[p]=0;else if((s?x===z&&x<W-1:x===a&&x>0))B.ln[p]=1;
     const f=(y-Y0)/(yh-Y0);let v=s?u<.12?3:u<.56?4:u<.68?3.5:u<.88?3:2:u<.08?3.5:u<.58?4:u<.7?3.5:u<.9?3:2;
     if(!s&&y>66&&y<76&&u>.24&&u<.46||f>.36&&f<.6&&(s?u>.22&&u<.36:u>.2&&u<.38))v=4.5;
     if(f>.27&&f<.33&&u>.5&&u<.84)v=Math.max(2,v-.5);if(y<Y0&&y<70&&v>3)v=Math.max(v,B.lv[p]===5?5:v);B.lv[p]=v|0;hf[p]=v%1?1:0}}
  /* a hand on the hip uncovers the hip, as far out as the thigh under it */
  let bH=-1,yl=0;for(let p=0;p<W*H;p++)if(B.pa[p]===5&&B.lf[p]===s)yl=Math.max(yl,p/W|0);if(pose==='hips'||pose==='flex1'){const y=Math.min(H-1,yl+3);for(let k=0,x=s?W-1:0;k<40;k++,x+=s?-1:1)if(B.pa[y*W+x]===1||B.pa[y*W+x]===2){bH=x;break}}
  for(let p=0;p<W*H;p++)if(B.pa[p]===5&&B.lf[p]===s){B.pa[p]=0;B.ln[p]=0;const x=p%W;const y=p/W|0,bx=hip&&bH>=0?back(Math.round(H_.xT+(out(bH)-H_.xT)*clamp((y-yh+2)/9,0,1))):bH;if(bH>=0&&(s?x<=bx:x>=bx)){let k=x;while(k!==CX&&B.pa[y*W+k]!==1&&B.pa[y*W+k]!==2)k+=s?-1:1;if(k!==CX){for(const q of K)B[q][p]=B[q][y*W+k+(s?-2:2)];B.ln[p]=x===bx?1:0}}}handOn(B,s,hip?back((H_.Wi+H_.Wo)/2):c1,yh,pose,hf)}}
/* ---- arms. Every arm, in every pose, is drawn here as one limb: a shoulder, an elbow and a wrist, with the thickness of the body it's on.
   The torso is the one with its arms down, and what the arms hid is filled in. An arm that hangs or rests on the hip is hang() above; a bent
   one keeps that same shoulder, which belongs to the body, and limb() grows out of it; only a raised arm and the far arm of a turned body have a shoulder of their own. ---- */
/* what a body says about its arms, in steps from the middle for the right of the picture: J the shoulder joint, r its radius, so the outside
   of the shoulder, rw the wrist, yw where the hand starts, edge(y) the side of the body */
function frameArm(B,s,far){const at=(x,y)=>y*W+(s?x:W-1-x),row=y=>{let a=-1,z=-1,h=0;for(let x=CX+6;x<W;x++){const p=at(x,y);if(B.pa[p]>2&&B.lf[p]===s){if(a<0)a=x;z=x;if(B.pa[p]===5)h++}}return a<0?null:[a,z,h]};
 let yw=0;for(let y=88;y<H&&!yw;y++){const q=row(y);if(q&&q[2]&&q[2]>=q[1]-q[0])yw=y}yw=yw||110;const S=row(far?83:74),w=row(yw-3)||S,r=far?Math.max((S[1]-S[0]+1)/2,far.r*.68)*1.2:(S[1]-S[0]+1)/2-.4,x=S[1]-r+.6;let top=0;for(let y=50;y<74&&!top;y++)if([3].includes(B.pa[at(Math.round(x)-2,y)]))top=y;
 const E=[];for(let y=0;y<H;y++){let e=0;for(let i=CX;i<W;i++){const t=B.pa[at(i,y)];if(t===1||t===2)e=i;else if(t>2)break}E.push(e)}const med=E.slice(86,100).sort((a,b)=>a-b)[7];
 const nk=CX+(/woman/.test(B.build)?11:B.build==='big'?16:14);let ny=48;while(ny<CHIN+13&&!(B.pa[at(nk,ny)]&&B.pa[at(nk,ny)]<3))ny++;
 return {far:!!far,x:x-.8,y:far?far.y-far.r+r+4.5:(top||59)+r-1.2,r,so:S[1],rw:Math.max(3.6,(w[1]-w[0]+1)/2),yw,xw:(w[0]+w[1])/2,E,med,nk,ny}}
const YS=76;
/* the arms come off and the body is made whole under them. up: this side's arm is raised, which draws the side of the back up with it */
function unarm(B,m,s,up,keep){const o=/woman/.test(B.build)?-.9:1.2,put=(x,y)=>{const p=y*W+(s?x:W-1-x);if(B.pa[p]===2)return;if(!B.pa[p]){B.lv[p]=4;B.ln[p]=0}else if(y<60||y>92)return;B.pa[p]=1;B.lf[p]=s;const u=(s?x+.5:W-.5-x)-CX-Math.round(((B.ctr||CX)-CX)*clamp((y-CHIN)/15,0,1));B.a[p]=u/(u>0&&B.sr||B.cx1)*B.ch;B.b[p]=Math.max(.15,(y-CHIN+o-(3+o)*clamp((y-74)/18,0,1))/8.1)};
 for(let p=0;p<W*H;p++)if(B.pa[p]>2&&B.lf[p]===s&&!(keep&&(p/W|0)<=YS))B.pa[p]=0;const dx=m.x-m.nk,dy=m.y-m.ny,D=Math.hypot(dx,dy),an=Math.atan2(dy,dx)-Math.asin(Math.min(1,m.r/D)),q=Math.sqrt(Math.max(1,D*D-m.r*m.r)),tx=m.nk+Math.cos(an)*q,ty=m.ny+Math.sin(an)*q;/* the slope of the neck runs on to where it touches the shoulder */
 const side=y=>y>92?Math.min(m.E[y]||m.med,m.med+6):y<=(m.far?m.y+1:69)?W:m.med+(up?up*clamp((92-y)/24,0,1)**1.3:Math.max(1.2,m.x-m.r+1.8-m.med)*clamp((94-y)/14,0,1));
 const fx=Math.max(1,tx-m.nk),far=m.far?8:15,top=x=>{const l=m.ny+(ty-m.ny)*clamp((x-m.nk)/fx,0,1)-(m.far?.6:1.6)*Math.sin(Math.PI*clamp((x-m.nk)/fx,0,1));if(x>m.nk&&!keep)for(let j=48;j<l-.5;j++)if(B.pa[j*W+(s?x:W-1-x)]<3)B.pa[j*W+(s?x:W-1-x)]=0;return l-.5},T=[];for(let x=CX;x<W;x++)T[x]=top(x);for(let y=50;y<H;y++)for(let x=CX;x<W;x++){const p=y*W+(s?x:W-1-x);if(x>side(y)+.01){if(B.pa[p]===1&&y>62&&y<=92)B.pa[p]=0;continue}if(y<82&&!(keep&&y<YS-2)&&B.pa[p]===1&&x>Math.min(m.nk-6,CX+far)){B.ln[p]=0;if(y<72)B.lv[p]=m.far&&x>CX+far?3:4}
  if(x>(m.far&&y<m.y?Math.max(m.x,tx):m.x)&&y<=92||y>92&&x>(m.E[y]||0)||y<T[x]||x<CX+5||keep&&(y<=YS&&!(B.pa[p]===1)||B.pa[p]>2))continue;put(x,y)}}
/* one arm. J, E, Z: shoulder, elbow and wrist as [x, y, how far towards us]; r the radius at each; peak: a flexed bicep. x counts for the
   right of the picture and is turned over for the left */
function limb(B,hf,s,J,E,Z,r,peak,up=peak,behind,own,fold){const X=x=>s?x:W-1-x,c=(a,b,rad,id)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy||1;return (x,y)=>{const t0=((x-a[0])*dx+(y-a[1])*dy)/l2,t=clamp(t0,0,1),px=x-a[0]-dx*t,py=y-a[1]-dy*t,R=rad(t),d=px*px+py*py;return d>R*R?null:[a[2]+(b[2]-a[2])*t+Math.sqrt(R*R-d),px/R,py/R,id,t0,(px*-dy+py*dx)/Math.sqrt(l2)/R]}};
 const P=[c(J,E,t=>r[0]+(r[1]-r[0])*t,3),c(E,Z,t=>r[1]+(r[2]-r[1])*t**1.1+Math.sin(Math.min(1,t*1.5)*Math.PI)*.4,4)];if(peak)P.push(c(peak,peak,()=>peak[3],6));
 const G=new Array(W*H);B.over=[];for(let y=0;y<H;y++)for(let x=0;x<W+8;x++){let b=null,nx=0,ny=0,k=0;const q=P.map(f=>f(x,y));for(const v of q)if(v&&(!b||v[0]>b[0]))b=v;if(!b)continue;for(const v of q)if(v){const w=Math.exp((v[0]-b[0])*.9);nx+=v[1]*w;ny+=v[2]*w;k+=w}const g=[b[0],nx/k,ny/k,b[3],q[0],q[1]];if(x<W)G[y*W+x]=g;else if(fold)B.over.push([x,y,g])}
 /* where the body's own shoulder is what shows */
 const body=(x,y,g)=>own&&y<=YS&&g[3]!==4&&(x<J[0]||B.pa[y*W+X(x)]>0);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const g=G[y*W+x];if(!g)continue;const p=y*W+X(x);let [h,nx,ny,id,u,f]=g;if(body(x,y,g))continue;/* where the arm is still part of the chest it takes the chest's light: its inner side only turns away from the armpit down */
  if(!own&&id!==4&&u&&nx<0){const a=clamp((u[4]-.12)/.4,0,1);nx*=a*a}if(!s)nx=-nx;const nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny)),v=nx*-.5+ny*-.42+nz*.74;
  const fore=id===4||id===3&&u[4]>.78,w=id===4?f:u||f,around=w?w[5]:0;const uv=up&&id===3?v-.3*Math.max(0,ny+.05):v;let l=uv>.675?4:uv>.51?3.5:uv>.12?3:2;
  /* the same light as an arm that hangs (hang()): a lit band along the muscle of each half, and a soft crease under the elbow */
  const run=id===4?f[4]:u?u[4]:0,lit=id===6?v>.84:id===4?v>.79&&run>.16&&run<.62:v>.79&&run>.12&&run<.72;if(lit)l=4.5;else if(id===4&&run>.1&&run<.2&&v<.72&&v>.3)l=Math.max(2,l-.5);
  /* the part of the arm behind the forearm is in its shadow */
  if(id!==4){const n=[[1,0],[-1,0],[0,-1],[0,1]].map(([i,j])=>G[(y+j)*W+x+i]);if(n.some(q=>q&&q[3]===4&&q[0]>h+4))l=2;else if([[2,0],[-2,0]].some(([i])=>{const q=G[y*W+x+i];return q&&q[3]===4&&q[0]>h+4}))l=Math.min(l,3)}
  const over=B.pa[p]&&(B.pa[p]<3||B.lf[p]!==s),edge=over&&[[-1,0],[0,1],[0,-1]].some(([i,j])=>{const q=G[(y+j)*W+x+i];return !q});
  /* the shoulder grows out of the chest: no edge above the joint, a crease from there to the armpit */
  if(over&&behind&&y>J[1]+1)continue;if(over&&!own&&!up&&!behind&&id===3&&B.pa[p]<3&&x<J[0]-r[0]*.4&&y<J[1]+r[0]*.3)continue;if(over&&id!==4&&u&&u[4]<.12){if(up){if(u[4]<.02&&id===3)continue;l=Math.max(l,3.5)}else if(y<J[1]&&!own)l=4}else if(over&&id===3&&!up&&!behind&&!own&&u&&u[4]>.2&&u[4]<.5&&!G[y*W+x-Math.round(1+(u[4]-.2)*5)])l=u[4]<.3?3:2;
  B.pa[p]=fore?4:3;B.lf[p]=s;B.b[p]=fore?clamp(id===4?.1+f[4]*.9:.05,0,.99):clamp(id===6?.3:own?.5+u[4]*.45:u[4]*1.1,-.1,1);B.a[p]=(s?.1:-.1)+around*1.35*(s?-1:1);B.lv[p]=l|0;hf[p]=l%1?1:0;B.ln[p]=0;
  if(edge&&(id===4||u&&u[4]>.62&&!own))B.ln[p]=1}
 /* a forearm that folds back shades the upper arm at the crook of the elbow */
 if(fold)for(let y=0;y<H;y++)for(let x=CX;x<W-2;x++){const p=y*W+X(x),g=G[y*W+x],f=i=>{const q=G[y*W+x+i];return q&&q[3]===4&&q[5]&&q[5][4]>.12};if(g?g[3]===4:B.pa[p]!==1&&B.pa[p]!==3)continue;if(f(1)){B.lv[p]=2;hf[p]=0;if(B.pa[p]===1){B.pa[p]=3;B.lf[p]=s;B.b[p]=.2;B.a[p]=s?.1:-.1;B.ln[p]=0}}else if(f(2)&&B.lv[p]>3){B.lv[p]=3;hf[p]=0}}
 /* and its shadow on the other arm */
 for(let y=2;y<H;y++)for(let x=0;x<W;x++){const p=y*W+X(x);if(!G[y*W+x]&&(G[(y-1)*W+x]||G[(y-2)*W+x])&&B.pa[p]>2&&B.lf[p]!==s){B.lv[p]=2;hf[p]=0}}
 return G}
/* the shoulder of a raised arm, over the chest it belongs to: a lit cap round (cx, cy), and the armpit's fold running up into the chest. The chest's own light is
   laid on later, so these wait in B.dim, as [pixel, light], and torso() puts them down */
function cap(B,m,s,cx,cy,up){const at=(x,y)=>y*W+(s?x:W-1-x),x0=Math.round(m.med)+(up?3:1),D=B.dim=B.dim||[],rx=m.r*.62,ry=m.r*.34;let y0=0;for(let y=60;y<92;y++)if(up?B.pa[at(x0+1,y)]&&!B.pa[at(x0+1,y+1)]&&!y0:B.pa[at(x0+2,y)]>2)y0=y;
 for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<1)D.push([at(x,y),4.5]);
 for(let i=0;y0&&i<8;i++)for(let j=-1;j<2;j++){const x=x0-1-(i*.7|0);if(j<0&&i>4)continue;D.push([at(x+(j<0?1:0),y0-1-i+(j>0?1:0)),j===0?i>(up?3:5)?3:2:3])}}
function hand5(B,s,x,y,bot){for(let j=2*y-bot;j<=bot;j++)for(let i=-3;i<4;i++){const p=j*W+x+i;if(x+i<0||x+i>=W||j<0||j>=H)continue;B.pa[p]=5;B.lf[p]=s;B.lv[p]=4;B.ln[p]=0;B.a[p]=s?.6:-.4;B.b[p]=1}}
/* where the wrist joins a drawn hand, in its own columns and rows; the others narrow into it at the bottom */
const WRIST={lean:[12,16],hip:[9,5]};
/* the maps draw women's arms slight: n pixels more on the outside, all the way from the shoulder down, the hand moving out with them */
function fuller(B,n){const K=Object.keys(B).filter(k=>B[k]&&B[k].length===W*H);for(const s of[0,1])for(let y=56;y<H;y++){const at=x=>y*W+(s?x:W-1-x),g=Math.round(n*clamp((y-56)/9,0,1));let z=W-1;while(z>CX&&!(B.pa[at(z)]>2&&B.lf[at(z)]===s))z--;let a=z;while(a>CX&&B.pa[at(a-1)]>2&&B.lf[at(a-1)]===s)a--;if(!g||z<=CX||z-a<2)continue;
 const o=K.map(k=>{const r=[];for(let x=a;x<=z;x++)r.push(B[k][at(x)]);return r}),h=B.pa[at(z)]===5;for(let x=z+g;x>=a;x--){const i=h?x-g-a:Math.round((x-a)*(z-a)/(z+g-a));if(x<W&&i>=0)K.forEach((k,j)=>B[k][at(x)]=o[j][i])}}}
/* q: pose; at(s): the centre of a raised hand on the maps and its lowest row; hand(s): the drawn hand's rows, or null; head: where the hand at the head ends */
function arms(B,hf,q){const {pose,loose}=q,F=/woman/.test(B.build);if(F){fuller(B,2);if(q.map&&['hips','flex1'].includes(pose))fuller(q.map,2)}const g=loose?.9:0,lim=(x,r)=>Math.min(x,W-1.6-r),m0=frameArm(B,0),ms=[m0,frameArm(B,1,pose==='turned'?m0:0)],up=['flex','flex1','head'];
 const kind=s=>pose==='flex1'?s?'flex':'hips':['flex','guard','claw','cross','pray','hips','strum'].includes(pose)||s||pose==='turned'?pose:'down';
 const hangs=s=>['down','hips'].includes(kind(s))||pose==='turned'&&!s,A=q.map,K=Object.keys(B).filter(k=>B[k]&&B[k].length===W*H);
 /* an arm on the hip hangs as the maps have it in that pose */
 for(const s of[0,1])if(kind(s)==='hips')for(let p=0;p<W*H;p++)if(A.pa[p]>2&&A.lf[p]===s||B.pa[p]>2&&B.lf[p]===s)for(const k of K)B[k][p]=A[k][p];
 /* every arm starts as one that hangs down, so the shoulder is always the body's own. One that's bent in front keeps it, down to the row YS, and grows out of it */
 const D=[0,1].filter(s=>!hangs(s)&&!up.includes(kind(s))&&pose!=='turned'),row={};
 hang(B,hf,loose,'down',D);hang(B,hf,loose,pose,[0,1].filter(hangs));
 for(const s of D){let a=W,z=0;for(let x=CX+8;x<W;x++){const p=YS*W+(s?x:W-1-x);if(B.pa[p]>2&&B.lf[p]===s){a=Math.min(a,x);z=x}}row[s]=[(a+z)/2,(z-a+1)/2]}
 for(const s of[0,1])if(!hangs(s))unarm(B,ms[s],s,up.includes(kind(s))&&(kind(s)==='head'?1.5:5),!!row[s]);
 for(const s of pose==='cross'?[1,0]:[0,1]){if(hangs(s))continue;const m=ms[s],k=kind(s),J=row[s]?[row[s][0],YS,0]:[m.x,m.y,0],r0=row[s]?row[s][1]:m.r,out=x=>s?x:W-1-x,own=!!row[s];
  /* turned away: the far arm hangs behind the chest, so the chest's edge runs down in front of it and shades it */
  if(k==='turned'){const e=[lim(m.so-m.r*.7+1.5,m.r*.7),(m.y+m.yw)/2+2,0],z=[lim(m.xw,m.rw),m.yw+1,0];limb(B,hf,s,J,e,z,[m.r,m.r*.7,m.rw],null,0,s);handOn(B,s,out(m.xw),m.yw,pose,hf);
   const y0=Math.round(m.y+m.r*.15);for(let y=y0;y<m.yw;y++)for(let x=CX+6,d=0;x<W;x++){const p=y*W+x;if(B.pa[p]!==3&&B.pa[p]!==4)continue;if(!d&&B.pa[p-1]!==1)break;const f=(y-y0)/6,w=f<1?1:2;if(d<w)B.lv[p]=2,hf[p]=f<.4?1:0;else if(d<w+2&&f>.5)B.lv[p]=3,hf[p]=0;else break;d++}
   /* and the armpit's fold runs up into the chest */
   let xe=0;for(let x=CX+6;x<W&&!xe;x++)if(B.pa[y0*W+x]>2)xe=x;for(let i=0;xe&&i<5;i++)for(let j=0;j<(i<3?2:1);j++){const p=(y0-i+j)*W+xe-i;if(B.pa[p]&&B.pa[p]!==2){B.lv[p]=i<3&&!j?2:3;hf[p]=0}}continue}
  const re=m.r*.82;
  if(k==='flex'){const a=q.at(s),rf=m.r*.7,ex=lim(m.x+m.r*.6+8,rf),hx=Math.round(out(Math.min(ex+.5,W-9))),ey=m.y-m.r*1.05,z=q.wrist(s,hx,a[2]);
   limb(B,hf,s,[m.x-m.r*.5,m.y-m.r*.35,0],[ex,ey,0],[out(z[0]),z[1],0],[m.r*.9,rf,z[2]+g],[Math.max(m.x-m.r*.55,ex-rf-m.r*.8),ey-m.r*.24,0,m.r*.88]);hand5(B,s,hx,a[1],a[2]);cap(B,m,s,m.x-m.r*1.15,m.y-m.r*.2,1);continue}
  const ey=m.y+(m.yw-m.y)*.5;
  /* a hand at the head: the upper arm goes out to the side as in a flex, and a slimmer forearm comes back to the head, clear of the shoulder */
  if(k==='head'){const rf=m.r*(F?.7:.62),e=[Math.max(W+.4,Math.min(W+6,m.med+30))-rf,m.y+m.r*(F?-.04:.12),3],z=q.head(e).wrist;limb(B,hf,s,F?[m.x-m.r*.55,m.y,0]:[m.x-m.r*.9,m.y-m.r*.12,0],e,[z[0],z[1],9],[m.r*(F?.97:.82),rf,z[2]+g*.6],null,1,0,0,1);
   cap(B,m,s,m.x-m.r*.55,m.y-m.r*.42);continue}
  if(k==='cross'){const e=[lim(m.so-re+1,re),ey-2,3],rw=m.rw+.8;if(s)limb(B,hf,s,J,e,[CX-14,ey-7,6],[r0,re,rw],null,0,0,1);else{const xr=Math.round(m.x-m.r-4);limb(B,hf,s,J,e,[W-1-xr-2,ey-9,14],[r0,re,rw],null,0,0,1);fold(B,xr,Math.round(ey-9-7),hf)}continue}
  if(k==='pray'){const yb=Math.round(ey-6);B.palms=yb-4;limb(B,hf,s,J,[lim(m.so-re+1,re),ey-1,3],[CX+5,yb-3,12],[r0,re,m.rw+g],null,0,0,1);continue}
  /* a hand held up in front: the forearm folds back up over the upper arm */
  const a=q.at(s),hx=Math.round(out(Math.min(s?a[0]:W-1-a[0],W-9)));const z=q.wrist(s,hx,a[2]);
  const e=k==='strum'&&!s?[lim(m.so-re+1,re),ey-2,2]:k==='horn'?[lim(m.x+4,re),ey-1,5]:[lim(m.x+2,re),ey,5];limb(B,hf,s,J,e,[out(z[0]),z[1],15],[r0,re,z[2]+g*.6],null,0,0,1);hand5(B,s,hx,a[1],a[2])
 }
 /* no pinhole left between an arm and the body */
 const seen=new Uint8Array(W*H);for(let p=W;p<W*(H-1);p++){if(B.pa[p]||seen[p]||p%W<2||p%W>W-3)continue;const q=[p];seen[p]=1;for(let i=0;i<q.length;i++)for(const d of[1,-1,W,-W]){const z=q[i]+d;if(z>=0&&z<W*H&&!B.pa[z]&&!seen[z]){seen[z]=1;q.push(z)}}
  if(q.length<7)for(const z of q){let c=z;while(B.pa[c]!==1&&c%W!==CX)c+=c%W<CX?1:-1;for(const k of['pa','lf','a','b'])B[k][z]=B[k][c];B.lv[z]=2;B.ln[z]=0}}
}
/* the hand laid on the other arm when they're crossed */
function fold(B,xr,y0,hf){const F=/woman/.test(B.build)&&B.build!=='bigwoman',FD=F?FOLD.filter((_,j)=>j!==1&&j!==9).map(l=>l.slice(0,3)+l.slice(4)):FOLD,g=(a,b)=>{const q=(FD[b]||'')[a];return q&&q!=='.'?q:0},T=round(g);
 for(let j=-1;j<=FD.length;j++)for(let i=0;i<=FD[0].length;i++){const q=g(i,j),p=(y0+j)*W+xr+i;if(!q&&!(g(i-1,j)||g(i,j-1)||g(i,j+1))||i===0&&!q)continue;B.pa[p]=5;B.lf[p]=0;const z=T(i,j);B.lv[p]=q?{h:5,l:4,s:4,m:3,d:3,k:1}[z]:1;hf[p]='lm'.includes(z||'-')?1:0;B.ln[p]=q&&q!=='k'?0:1;B.a[p]=-.4;B.b[p]=1}}
/* the sheet an outfit is laid out on for a 3D body (modelDraw's kit) */
function sheetMap(F){const n=W*H,o={pa:new Uint8Array(n),lf:new Uint8Array(n),lv:new Uint8Array(n).fill(4),ln:new Uint8Array(n),a:new Float32Array(n),b:new Float32Array(n)},A=F?1.62:1.85;
 for(let j=0;j<82;j++)for(let i=7;i<89;i++){const p=j*W+i,u=(i+.5-CX)/32;o.b[p]=j/9-1;o.a[p]=u*A;o.pa[p]=o.b[p]<0&&Math.abs(u)<.5?2:1;o.lf[p]=u>0?1:0}
 for(let t=0;t<4;t++)for(let j=0;j<22;j++)for(let i=0;i<22;i++){const p=(84+j)*W+t*24+i;o.pa[p]=t<2?3:4;o.lf[p]=t&1;o.a[p]=((i+.5)/11-1)*Math.PI;o.b[p]=j/21}
 return o}
/* the model's hands only meet in the middle when the arms are folded or the hands pressed together: carry the forearms on from there */
const FOLD=['..hhhhhss......','.hhhhhhhhsss...','hhhsssssshhhhs.','hhssssssssssssd','hsssskkkkkkkkkk','hssssshhhhhhss.','hsssssssssssssd','sssskkkkkkkkkkk','sssssshhhhhhss.','ssssssssssssssd','dssskkkkkkkkkk.','ddsssshhhhsss..','dddssssssssdd..','.dddddddddd....'];
/* a drawing's pixels, as numbers */
async function raster(svg,w,h,mv){return keep(svg+(mv||''),()=>raster1(svg,w,h,mv))}
/* the last drawings made: in the editor one thing changes at a time, so most of each picture is there already */
const KEPT=new Map();
async function keep(key,make){let v=KEPT.get(key);if(v)KEPT.delete(key);else v=await make();KEPT.set(key,v);if(KEPT.size>16)KEPT.delete(KEPT.keys().next().value);return v}
async function raster1(svg,w,h,mv){const im=await L.load(svg),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});if(mv)x.translate(mv[0],mv[1]);x.drawImage(im,0,0);return new Uint32Array(x.getImageData(0,0,w,h).data.buffer)}
const px=v=>v>>>24<128?-1:(v&255)<<16|v&0xff00|v>>>16&255;
/* the commonest colour of a block; a line counts when it fills enough of it */
const CK=new Int32Array(400),CN=new Int32Array(400);
function block(d,w,h,x0,y0,bw,bh,lines=.42){let n=0,ink=0,all=0,best=-1,top=0;for(let b=0;b<bh;b++)for(let a=0;a<bw;a++){const X=Math.round(x0+a),Y=Math.round(y0+b);if(X<0||Y<0||X>=w||Y>=h)continue;const v=px(d[Y*w+X]);all++;if(v===INKN){ink++;continue}let q=0;while(q<n&&CK[q]!==v)q++;if(q===n){CK[n]=v;CN[n++]=0}if(++CN[q]>top){top=CN[q];best=v}}
 return {c:best,ink:all&&ink/all>=lines,any:n>0||ink>0}}
/* ---------- the head ---------- */
/* half the jaw, half the chin, where the chin ends, half the cheeks · how wide the jaw is, how wide the top is, how tall */
const JM={normal:[62,34,280,76,1,1,1],square:[78,54,282,76,1.10,1.02,1],round:[70,42,268,84,1.10,1.06,.92],long:[56,28,290,74,.94,.98,1.10],narrow:[50,20,284,72,.88,.96,1.04],heavy:[80,52,284,82,1.16,1.05,1],jowly:[82,48,280,86,1.17,1.05,.97],lantern:[72,52,290,76,1.06,1,1.06],point:[48,18,286,76,.92,1,1.03]},
 JF={normal:[56,26,276,76,.98,1,1],angular:[60,28,280,74,.98,1,1.02],round:[68,38,266,84,1.06,1.04,.93],long:[54,26,286,72,.94,.98,1.08],heart:[50,18,274,82,.94,1.02,.98],heavy:[76,46,274,84,1.14,1.06,.95],jowly:[74,44,272,86,1.16,1.06,.94],lantern:[62,40,286,74,1.02,1,1.04],point:[48,16,282,76,.92,1,1.02]};
const NOSE={wedge:'straight',button:'button',red:'bulb',broad:'broad',big:'big',long:'long',slits:'slits',broken:'broken',hook:'hook',snout:'snout',beacon:'bulb'};
/* eyes: how wide, how tall, how far from the middle, how much of them the lid covers */
const EYE={big:[6,4,2,0],wide:[7,4,2,0],sleepy:[6,3,2,1],side:[6,3,2,0],cat:[7,3,2,0],narrow:[6,2,2,0],squint:[5,2,2,0],deep:[5,2,2,0],reptile:[6,4,3,0],droop:[6,3,2,1],normal:[6,3,2,0],heavy:[6,3,2,1],glow:[6,4,3,0],buttons:[6,4,2,0],three:[6,3,2,0]};
const BROW={thin:1,normal:2,arch:2,slant:2,cock:2,worry:2,slit:2,thick:3,mono:3,bushy:4,none:0};
const MOOD={stern:'flat',scowl:'angry',snarl:'angry',shout:'angry',grin:'up',laugh:'up',smile:'up',sweet:'up',smirk:'cock',wink:'cock',crazy:'cock',cheeky:'cock',tongue:'cock',frown:'worry',sad:'worry',shock:'worry',foam:'worry',pout:'flat',fork:'flat',fangs:'angry',stitched:'flat'};
/* The faces are friendly ones, rounder and a little shorter than life, with bigger eyes, one glint, small noses, softer brows and a hint of
   blush (v990 in Meatopia, everywhere since v991): soften() rounds the head, cute in features() draws the rest. */
function soften(o){const t=.6,[jw,ch,by,ck]=o.j;o.j=[jw+(ck-jw)*.35*t+2*t,ch+7*t,by-(by>284?14:9)*t,ck+3*t];o.sy=1+(o.sy-1)*(1-.45*t);return o}
function headOf(k,F){const j=(F?JF:JM)[k.j]||(F?JF:JM).normal,w={big:1.10,strong:1.04,lean:.94}[k.b]||1,e=EYE[k.es]||EYE.normal,x=new Set(),dt=k.dt;
 if(dt==='rosy')x.add('apple');if(dt==='folds'||dt==='lines')x.add('folds');if(dt==='lines')x.add('lines');if(k.j==='jowly')x.add('jowl');if(dt==='gaunt')x.add('hollow');if(['grin','laugh','smile'].includes(k.x)&&['round','lantern','normal'].includes(k.j))x.add('dimple');if(k.j==='square'||k.j==='lantern'&&!F)x.add('cleft');
 let n=NOSE[k.ns]||(F?'soft':'mid');if(k.ns==='wedge')n={long:'long',point:'point',narrow:'up',round:'small',heart:'up'}[k.j]||'straight';if(k.ns==='red'&&k.b!=='big'&&['narrow','long','point','normal'].includes(k.j))n='broad';if(k.fp==='mouse'||k.fp==='catface')n='cat';if(k.fp==='dog'||k.fp==='toon')n='dog';
 return soften({sx:j[4]*w,st:j[5]*(1+(w-1)*.6),sy:j[6],j:j.slice(0,4),e:[e[0]-(k.x==='sweet'?0:0),e[1],F?2:e[2]],lid:e[3],cat:k.es==='cat',b:F?{thick:3,bushy:3}[k.eb]||Math.min(2,BROW[k.eb]):BROW[k.eb],n,m:({grin:6,laugh:6,shout:6,crazy:7,snarl:6,pout:4}[k.x]||5)+(k.b==='big'&&!F?1:0)-(F&&!['smirk','wink','pout','stern'].includes(k.x)?1:0),x,ear:k.k||k.fp==='toon'||k.h==='ruff'?0:F?0:({round:0,long:2,narrow:2,jowly:2}[k.j]??1)})}
/* a smooth curve through points that never overshoots them */
function curve(X,Y){const n=X.length,h=[],d=[],m=new Array(n).fill(0);for(let i=0;i<n-1;i++){h[i]=X[i+1]-X[i];d[i]=(Y[i+1]-Y[i])/h[i]}
 for(let i=1;i<n-1;i++)if(d[i-1]*d[i]>0){const a=2*h[i]+h[i-1],b=h[i]+2*h[i-1];m[i]=(a+b)/(a/d[i-1]+b/d[i])}
 const end=(h0,h1,d0,d1)=>{let q=((2*h0+h1)*d0-h0*d1)/(h0+h1);if(q*d0<=0)q=0;else if(d0*d1<=0&&Math.abs(q)>3*Math.abs(d0))q=3*d0;return q};m[0]=end(h[0],h[1],d[0],d[1]);m[n-1]=end(h[n-2],h[n-3],d[n-2],d[n-3]);
 return x=>{let i=0;while(i<n-2&&x>X[i+1])i++;const t=(x-X[i])/h[i],t2=t*t,t3=t2*t;return Y[i]*(2*t3-3*t2+1)+h[i]*m[i]*(t3-2*t2+t)+Y[i+1]*(-2*t3+3*t2)+h[i]*m[i+1]*(t3-t2)}}
const lerp=(x,X,Y)=>{if(x<=X[0])return Y[0];for(let i=1;i<X.length;i++)if(x<=X[i])return Y[i-1]+(Y[i]-Y[i-1])*(x-X[i-1])/(X[i]-X[i-1]);return Y[Y.length-1]};
const N8=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]],N4=[[0,-1],[-1,0],[1,0],[0,1]];
function grow(m,nb,w=GW,h=GH){const o=m.slice();for(let j=0,p=0;j<h;j++)for(let i=0;i<w;i++,p++)if(!m[p])for(const [a,b] of nb){const x=i+a,y=j+b;if(x>=0&&y>=0&&x<w&&y<h&&m[y*w+x]){o[p]=1;break}}return o}
/* the hair, hat and head shape as looks.js draws them, bent to this head's proportions */
async function rawHead(r,c){const cv=document.createElement('canvas');cv.width=480;cv.height=640;const x=cv.getContext('2d',{willReadFrequently:true}),f=L.figure(r),u=f.up*6,up=Math.ceil(f.up*Math.max(1,c.sy))+3;
 const warp=(X,Y)=>{const d0=Y-up*6-48,y=48+d0/(d0<0?Math.max(1,c.sy):c.sy),z=clamp((y-90)/130,0,1),q=c.st+(c.sx-c.st)*z*z*(3-2*z);return [240+(X+.5-240)/q-.5,y+u]};
 const get=s=>s?keep(s+[c.st,c.sx,c.sy],async()=>Int32Array.from(await L.layer(s,x,warp),v=>v===null?-1:v)):new Int32Array(GW*GH).fill(-1);const wide={big:1.2,bigwoman:1.1}[r.build]||1,split=f.split,pack=split&&wide>1?Int32Array.from(await L.layer(split[0],x,(X,Y)=>[X,warp(240,Y)[1]]),v=>v===null?-1:v):null,B=await get(pack?split[1]:f.back),G=await get(f.head);
 /* hair pressed under a hat gets its outline back where the brim cut it */
 if(r.hat&&r.hair)for(const m of[B,G]){const hk=hairKey(r),o=m.slice();for(let p=GW;p<GW*GH-GW;p++)if(o[p]>=0&&o[p]!==INKN&&hk.has(o[p])&&N4.some(([a,b])=>o[p+b*GW+a]<0))m[p]=INKN}
 return {up,split,get,B,G,pack,wide}}
function light(o,li){const g=(o[0]+o[1]+o[2])/3,v=o.map(q=>clamp(g+(q-g)*1.10,0,255)*li);return li<1?mix(v,[30,14,60],.10):v}
/* ---------- hair ----------
   looks.js rules hair with light and dark strands on a flat colour. Here each of its colours is only a step: which colour it
   belongs to, and whether it is a strand catching the light, a gap between strands or hair lying behind */
const SHINY=['prof','curly','longcurl','buns','puffpair','topknot','braids','sidebraid','crownbraid','cornrows','boxbraids','viking','dreads','twists','afro','hightop','potter'];
function hairKey(r){const K=new Map(),add=(c,v)=>{const n=num(c);if(!K.has(n))K.set(n,v)},hx=v=>rgb(v);
 for(const [h,id] of[[r.hair,0],[r.beard,1]]){if(!h||!h.c||h.k==='none'||h.photo)continue;const c=hx(h.c),hi=hx(h.hi||'#fff'),sh=hx(h.sh||'#000'),lo=hx(h.lo||'#000'),b=[c,id],M=(a,z,t)=>a.map((v,i)=>Math.round(v+(z[i]-v)*t));
  if(h.streak)add(hx(h.streak),[0,id,hx(h.streak)]);
  add(c,[0,id]);if(!(r.hat&&num(hi)===0xffffff))add(hi,[1,id]);add(sh,[0,id]);add(lo,[-2,id]);
  for(const [q,s] of[[M(sh,lo,.35),-1],[M(sh,c,.95),1],[M(sh,c,.8),1],[M(c,hi,.35),.5],[M(c,hi,.4),.5]])for(let d=0;d<27;d++)add([q[0]+d%3-1,q[1]+(d/3|0)%3-1,q[2]+(d/9|0)-1],[s,id])}
 return K}
/* hair as the bodies are shaded: a rounded mass lit from the upper left, a band of shine across it, gaps a step darker */
function combed(G,ink,r,k,C,c,up,cy,back,cov){const n0=GW*GH,K=hairKey(r),cl=new Array(n0).fill(null),T=new Float32Array(n0).fill(-9);if(!K.size)return null;
 for(let p=0;p<n0;p++)if(G[p]>=0&&!ink[p]){const v=K.get(G[p]);if(v)cl[p]=v}
 const nb=(p,f)=>{let n=0;for(const [a,b] of N8){const q=p+b*GW+a;if(q>=0&&q<n0&&f(q))n++}return n},src=cl.slice();
 /* a line with hair on both sides is a gap in it, not an outline */
 for(let p=0;p<n0;p++)if(ink[p]){let n=0,v=null;for(const [a,b] of N8){const q=p+b*GW+a;if(q>=0&&q<n0&&src[q]){n++;if(!v||src[q][0]===0)v=src[q]}}
  if(!v)continue;const x=p%GW,A=q=>q>=0&&q<n0&&src[q],thru=A(p-1)&&A(p+1)||A(p-GW)&&A(p+GW)||A(p-GW-1)&&A(p+GW+1)||A(p-GW+1)&&A(p+GW-1);if(thru||n>4)cl[p]=[-1.6,v[1],v[2]];else if(n&&!back)cl[p]=[-3,v[1],v[2]]}
 const curl=SHINY.includes(k.h),gold=k.hc==='blond',tail=['tail','hightail','wild','ruff'].includes(k.h);
 for(let j=0,p=0;j<GH;j++)for(let i=0;i<GW;i++,p++){const v=cl[p];if(!v)continue;const be=v[1]===1,a=(i-C)/17/Math.max(1,c.st),b=(j-up-8)/40;let s=v[0];
  if(back&&tail){if(s===-2)s=-1}else if(back&&s>=0&&nb(p,q=>src[q]&&src[q][0]===-2)>2)s=-1.2;
  const bow=b+a*a*.12,band=be?.55:curl?.9:Math.abs(bow-.17)<.11||b>.75&&Math.abs(bow-.98)<.10?1:a>.8?.7:.25;
  let t=4.25-Math.max(0,a+.1)*2-Math.max(0,-a-1.05)*1.2-(be?Math.max(0,(j-cy-2)/16)*.8:clamp((b-.55)*.7,0,.5))-(back?.5:0);
  if(a>.6)t=Math.max(t,gold||a<1.2||back?2.6:2.3);
  t+=s>0?s*band*1.1:s===-3?-9:s;if(band===1&&!s&&a<.45)t+=.3;
  const u=p-GW,w=p-2*GW;if(u>=0&&(cov[u]&&!cl[u]&&!ink[u]||w>=0&&cov[w]&&!cl[w]&&!ink[w]))t-=.9;
  T[p]=s===-3?-3:clamp(Math.round(t),1,5)}
 /* no lone specks */
 const t0=T.slice();for(let p=GW;p<n0-GW;p++)if(t0[p]>=0){const q=[p-1,p+1,p-GW,p+GW].map(z=>t0[z]).filter(z=>z>=0);if(q.length>2&&q.every(z=>z!==t0[p])&&nb(p,z=>t0[z]===t0[p])<1){q.sort();T[p]=q[q.length>>1]}}
 const tint=q=>q[0]>225&&q[1]>180&&q[2]<110?mix(q,[232,186,96],.3):q,o=new Array(n0).fill(null),TN=new Map(),
  /* pale hair shades to the same soft lavender as white cloth, blond to a quiet gold */
  tones=v=>{let q=TN.get(v);if(!q){const mx=Math.max(...un(v)),mn=Math.min(...un(v));q=ramp(v).map((x,i)=>{if(mx>150&&mx-mn<40&&i<5){const g=(x[0]+x[1]+x[2])/3;return mix(x,[g*1.0,g*.975,g*1.09],.8)}return gold&&mx-mn>90&&mn<150&&i<4&&i>0?mix(x,[[],[112,66,30],[168,112,42],[220,162,58]][i],.6):x});TN.set(v,q)}return q};
 for(let p=0;p<n0;p++)if(cl[p]){const h=cl[p][1]?r.beard:r.hair,R=tones(num(tint(cl[p][2]||rgb(h.c)).map(Math.round)));o[p]=T[p]===-3?mix(R[0],R[1],.45):T[p]===5?mix(R[5],rgb(h.hi),gold||k.hc==='white'?.1:.34):R[T[p]]}
 return o}
/* ---------- the face ---------- */
function face(raw,r,k,c,F,skin0,back){const air=[],/* what hangs in the air beside the head: a cigar's smoke */{up}=raw,n0=GW*GH,G=(back?raw.B:raw.G).slice(),C=39.5,at=(i,j)=>j*GW+i,R=ramp(num(rgb(skin0))),sy=c.sy,Y=y=>up+(48+(y-48)*sy)/6,sk=new Set([...L.SKINS[r.skin].slice(0,3).map(h=>num(rgb(h))),MARKN]),S0=num(rgb(L.SKINS[r.skin][0])),x=k.x,f=r.beard?r.beard.k:'none',mask=!!r.mask;
 const [jw,ch,by,ck]=c.j,cy=Y(by),cw=y=>{const z=clamp((y-90)/130,0,1);return c.st+(c.sx-c.st)*z*z*(3-2*z)};
 let skin=new Uint8Array(n0),ink=new Uint8Array(n0),oth=new Uint8Array(n0);const sort=()=>{for(let p=0;p<n0;p++){const v=G[p];skin[p]=sk.has(v)?1:0;ink[p]=v===INKN?1:0;oth[p]=v>=0&&!skin[p]&&!ink[p]?1:0}};sort();
 const row=y=>Math.round(y);let nod=k.o==='chin'?2:0,ey=row(Y(F?158:152))+nod,ny=row(Y(198))+nod,my0=(r.beard&&{}[f])||0;
 if(!back&&['goatee','vandyke'].includes(f)){const q=G.slice();for(let j=0,p=0;j<GH;j++)for(let i=0;i<GW;i++,p++)if(G[p]>=0&&!skin[p]&&Math.abs(i-C)<11*c.sx&&j>=Y(198))q[p]=j<cy-1?S0:-1;for(let j=0;j<GH-2;j++)for(let i=0;i<GW;i++){const p=at(i,j+2);if(G[p]>=0&&!skin[p]&&Math.abs(i-C)<11*c.sx&&j+2>=Y(198))q[at(i,j)]=G[p]}G.set(q);sort()}
 const near0=grow(oth,N8);let near=near0;{/* the drawing's own lines on bare skin go: this file draws the face */const hole=new Uint8Array(n0);for(let p=0;p<n0;p++)hole[p]=ink[p]&&!near[p]?1:0;let g=skin.slice();for(let t=0;t<4;t++){const q=grow(g,N8);for(let p=0;p<n0;p++)g[p]=q[p]&&(skin[p]||hole[p])?1:0}for(let j=0,p=0;j<GH;j++)for(let i=0;i<GW;i++,p++)if(!mask&&hole[p]&&g[p]&&j>Y(128))skin[p]=1}
 const long=['none','stubble','heavy','goatee','vandyke'].includes(f)||!r.beard,mr=({pencil:40,walrus:40,horse:41,stache:40,handlebar:40})[f]||39;
 let my=long?row(ny+Math.max(4,(cy-ny)*.44)):row(Y((mr-3)*6+2));if(c.n==='snout')my=Math.max(my,ny+5);if(!long)my=Math.max(my,ny+3);
 /* its outline, the same on both sides */
 const sd=curve([48,78,108,144,186,by-54,by-27,by-10],[48,68,73,ck,ck-2,jw+(ck-jw)*.35,jw*.74+ch*.26,ch]),hw=new Float64Array(GH);for(let j=0;j<GH;j++){const s=48+((j-up)*6-48)/sy;if(s>=48&&s<=by-10)hw[j]=sd(s)*cw(s)/6;else if(s>by-10&&s<=by)hw[j]=ch*cw(s)/6*Math.sqrt(Math.max(0,1-((s-by+10)/13)**2))}
 const inn=(i,j)=>Math.abs(i-C)<=Math.round(hw[j]),ears=new Uint8Array(n0);
 if(!back){const y0=Y(126),no=grow(oth,N4);for(let j=0,p=0;j<GH;j++)for(let i=0;i<GW;i++,p++){if(j<y0)continue;const b=inn(i,j);
   if(!b&&(skin[p]||ink[p]&&!near[p]||ink[p]&&!no[p])){G[p]=-1;skin[p]=ink[p]=0}else if(b&&(G[p]<0||ink[p]&&!no[p])&&!mask){G[p]=S0;skin[p]=1;ink[p]=0}}
  const E=[[],[[-1,4],[-2,3]],[[-2,5],[-3,4],[-3,2]]][c.ear];if(!['habitears','ears'].includes(k.q))for(const s of[-1,1])E.forEach(([a,b],d)=>{for(let j=ey+a;j<=ey+b;j++){const i=Math.floor(39.5+s*(Math.floor(hw[j]-.5)+1.5+d)),p=at(i,j);if(G[p]<0||ink[p]&&!near[p]){G[p]=S0;skin[p]=1;ink[p]=0;ears[p]=1}}})}
 /* light: one flat colour, one clean shadow down the far side */
 const lv=new Uint8Array(n0).fill(4),pale=(R[4][0]+R[4][1]+R[4][2])/3>165,dim=(R[4][0]+R[4][1]+R[4][2])/3<=135,X=c.x,bald=['bald','thin','prof'].includes(k.h)&&!r.hat&&!mask;
 for(let j=0,p=0;j<GH;j++)for(let i=0;i<GW;i++,p++){const h=Math.max(1,hw[j]),v=(j-Y(48))/(cy-Y(48)),a=i-C;let q=4;if(a>lerp(v,[0,.3,.46,.58,.74,.9,1],[.62,.6,.52,.66,.56,.34,.1])*h)q=3;if(a>h*.9&&v>.35)q=3;if(j>cy-2.1)q=3;
  if(X.has('apple'))for(const s of[-1,1]){const d=((i-(C+s*h*.6))/4.2)**2+((j-ny-.5)/3.4)**2;if(d<1)q=4;else if(d<1.75&&j>ny+1&&Math.abs(a)<h-1)q=3}
  if(bald&&(Math.abs(a+4.5)<3&&j===Math.floor(Y(48))+3||Math.abs(a+5.5)<2&&j===Math.floor(Y(48))+4))q=5;
  if(dim)for(const s of[-1,1])if(Math.abs(i-(C+s*(c.e[2]+c.e[0]/2)))<c.e[0]/2+1&&j>=ey-c.e[1]&&j<=ey)q=Math.min(q,3);lv[p]=q}
 const cov=new Uint8Array(n0);for(let p=0;p<n0;p++)cov[p]=oth[p]||ink[p]&&near[p]?1:0;
 for(let j=2,p=2*GW;j<GH;j++)for(let i=0;i<GW;i++,p++){if(cov[p-GW]&&j<ey+1||cov[p-2*GW]&&j<ey-2&&i-C>-2)lv[p]=Math.min(lv[p],3);if(ears[p])lv[p]=i<C?4:3}
 const col=new Array(n0).fill(null),line=mix([10,4,18],R[0],.6);
 /* the tones between, as the bodies have them: a soft shine on brow and cheekbone, and a half tone where the light turns into shadow */
 const HL=mix(R[4],R[5],pale?.5:.55),HF=mix(R[3],R[4],.5),SS=mix(R[2],R[3],.55),tone=(p,i,j)=>{const q=lv[p];if(ears[p]||mask)return R[q];if(q<3)return R[q];const h=Math.max(1,hw[j]),u=(i-C)/h,v=(j-Y(48))/(cy-Y(48));
   if(q===3){/* the shadow is soft at its edge and deepest under the hair */if(cov[p-GW]&&j<ey+1)return mix(R[3],R[2],.3);if(j<cy-2.1&&skin[p-1]&&lv[p-1]>3||skin[p-2]&&lv[p-2]>3&&lv[p-1]<4&&(i+j&1)&&!cov[p-2*GW])return HF;return u>.86&&v>.3?SS:R[3]}
   if(j<ey&&(cov[p-2*GW]||cov[p-3*GW]))return HF;if(j>cy-3.4)return HF;
   if(q===5)return R[5];
   const br=((u+.28)/.36)**2+((j-(ey+Y(48))/2+.5)/Math.max(1.5,(ey-Y(48))*.24))**2,ck_=((u+.52)/.24)**2+((j-ny+1.5)/2.6)**2;return br<1&&!bald||ck_<1?HL:R[4]};
 const locks=mask?null:combed(G,ink,r,k,C,c,up,cy,back,back?new Uint8Array(n0):cov);
 for(let j=0,p=0;j<GH;j++)for(let i=0;i<GW;i++,p++){if(G[p]<0)continue;if(skin[p]&&!back){col[p]=tone(p,i,j);continue}if(locks&&locks[p]){col[p]=locks[p];continue}
  /* hair and hats: rounded steps rather than stripes */
  const a=(i-C)/17/Math.max(1,c.st),b=(j-up-22)/24,l=1.12-Math.max(0,a+.12)**1.25*.40-clamp(b,0,1)*.05-(back?.06:0),li=l>1.09?1.09:l>1?1:l>.91?.9:l>.82?.79:l>.73?.69:.6;
  if(ink[p]){let s=[0,0,0],m=0;for(const [q,t] of N8){const y=j+t,z=i+q;if(y<0||z<0||y>=GH||z>=GW)continue;const w=at(z,y);if(oth[w]){const o=un(G[w]);s=s.map((v,e)=>v+o[e]);m++}}col[p]=m?mix(s.map(v=>v/m*.22),[10,4,18],.45):[10,4,18]}
  else{let o=un(G[p]);if(o[0]>225&&o[1]>180&&o[2]<110&&k.hc==='blond'&&!r.hat)o=mix(o,[232,186,96],.42);col[p]=light(o,li)}}
 if(X.has('hollow')&&!back)for(const s of[-1,1])for(let j=ny;j<=Math.min(my+2,cy-4);j++)for(let i=0;i<GW;i++){const a=s*(i-C),h=hw[ny]*.62-(j-ny)*.45,p=at(i,j);if(a>h&&a<h+3.2&&a<hw[j]-1&&skin[p])col[p]=mix(col[p],R[2],.32)}
 if(!back)features();
 /* a rim of coloured light on the far edge, and a dark line round it all */
 const on=(i,j)=>i>=0&&j>=0&&i<GW&&j<GH&&G[at(i,j)]>=0,key=rgb(r.key),o=new Array(n0).fill(null);
 for(let j=0,p=0;j<GH;j++)for(let i=0;i<GW;i++,p++){if(!col[p])continue;const e=!on(i-1,j)||!on(i+1,j)||!on(i,j-1)||!on(i,j+1);let v=col[p];if(e)v=skin[p]&&!back?line:mix(v.map(q=>q*.25),[10,4,18],.4);else if(!back&&i>C&&!on(i+2,j)&&!(skin[p]&&raw.B[at(i+2,j)]>=0))v=mix(v.map(q=>Math.min(255,q*1.1)),key,skin[p]?.42:locks&&locks[p]?.3:.6);o[p]=v}
 const jaw=new Uint8Array(n0);if(!back)for(let j=Math.round(cy)-5,p=j*GW;j<GH;j++)for(let i=0;i<GW;i++,p++)if(col[p]&&skin[p]&&o[p]&&(!on(i-1,j)||!on(i+1,j)||!on(i,j+1)))jaw[p]=1;
 return {o,air,jaw,cy,up,ey,wide:hw[ey],cw:Math.max(...hw.slice(Math.max(0,Math.round(cy)-9),Math.round(cy)-3))};
 function features(){const D1=pale?mix(R[1],[104,52,56],.55):R[1],LT=R[4],D2=pale?mix(R[2],mix(LT,[120,70,80],.42),.6):R[2],MD=pale?mix(R[3],LT,.35):R[3],SH=mix(R[5],LT,.45),paint=k.fp&&!['none','under','hearts','milk','sauce','dog','mouse','toon'].includes(k.fp);
  /* what may be drawn on: bare skin, painted skin, and a mask */
  const hairs=new Set([r.hair,r.beard].filter(Boolean).flatMap(h=>[h.c,h.hi,h.sh,h.lo,h.side]).filter(v=>typeof v==='string'&&v[0]==='#').map(v=>num(rgb(v)))),okp=p=>skin[p]||(paint||mask)&&G[p]>=0&&!hairs.has(G[p])&&(mask||Math.abs(p%GW-C)<hw[p/GW|0]-1&&(p/GW|0)>ey-9);
  const put=(i,j,q,only=true)=>{i=Math.round(i);j=Math.round(j);if(i<0||j<0||i>=GW||j>=GH)return;const p=at(i,j);if(G[p]>=0&&(!only||okp(p)))col[p]=q};
  const tth=[250,246,236],cx=40,PS=(s,i)=>s<0?cx-1-i:cx+i,wh=[246,240,232],ws=mix(wh,D2,.4),dk=[18,10,22],iris=rgb(r.eye||'#5a3416'),hc=k.hc,br={blond:[154,100,32],silver:['brown','deep'].includes(k.s)?[141,138,168]:[108,106,134]}[hc]||mix(rgb(r.brow||num2(line)),[10,4,18],.1),es=k.es,mk=k.mk,gl=k.v==='glasses',lc=k.lc!=='none'&&L.LIPS[k.lc]?rgb(L.LIPS[k.lc]):null,b=k.eb==='slant'?'angry':k.eb==='arch'?'up':k.eb==='worry'?'worry':k.eb==='cock'?'cock':MOOD[x]||'flat',[ew,eh,eg]=c.e,sweet=x==='sweet';
  /* looks.js's own stamps, at this face's heights, one part at a time */
  const old=(want,only)=>{let ph='';const s=L.SKINS[r.skin].map(rgb),sS=[R[4],R[2],R[5],R[1]];
   L.face(Object.assign({},r,want.r||{}),F,(i,j,v)=>{if(want.p.includes(ph)&&i>=0&&j>=0&&i<GW&&j<GH&&(G[at(i,j)]>=0||want.out)){const p=at(i,j);if(only&&!okp(p))return;if(G[p]<0){air.push([i,j,v]);return}col[p]=v}},(i,j)=>{if(i<0||j<0||i>=GW||j>=GH)return null;const p=at(i,j);return G[p]<0?null:skin[p]?sS[0]:un(G[p])},{S:sS[0],SH:sS[1],HI:sS[2],DK:sS[3],MID:R[3],INKc:line,ph:v=>{ph=v},ey,ny:ny,my,up:ny-33,down:false})};
  const happy=['grin','laugh','smile','sweet','cheeky','wink'].includes(x),cross=['snarl','scowl','fangs'].includes(x)||!happy&&b==='angry',wide=es==='wide',big=es==='big'||wide||sweet||x==='shock'||es==='sleepy';/* every choice of eye keeps a shape of its own: option menus show them side by side */
  const cute={
   cheeks(){const q=mix(LT,dim?[214,70,60]:[246,96,96],(k.dt==='rosy'||sweet?.26:.12)*(dim?.7:1));for(const s of[-1,1])for(let j=0;j<3;j++)for(let i=0;i<5;i++)if(!((j!==1)&&(i===0||i===4)))put(PS(s,7+i),ny-1+j,q)},
   box(){const w=big?6:5,h=big?5:es==='narrow'?3:es==='squint'?2:4,a=big?2:3,top=ey-(h>>1);return {w,h,a,z:a+w-1,top,bot:top+h-1}},
   eye(s,shut){const {w,h,a,z,top,bot}=this.box(),Q=(i,j,q)=>put(PS(s,i),j,q),ln_=mix(line,dk,.4);
    if(shut){const y=ey;for(let i=a;i<=z;i++){const e=i===a||i===z;Q(i,y+(e?1:0),ln_);if(w>3&&(i===a+1||i===z-1))Q(i,y+1,mix(ln_,LT,.5))}if(F)Q(z+1,y,ln_);return}
    const glow=es==='reptile'?{green:[150,220,70],gold:[250,190,50],amber:[250,190,50]}[k.e]||mix(iris,[240,214,70],.7):null,cut=(i,j)=>(i===a||i===z)&&(j===top||j===bot)&&w>3,
     lid=['sleepy','droop','heavy'].includes(es)?h>4?2:1:es==='deep'||cross&&h>3?1:0,mad=['crazy','foam'].includes(x),
     pw=!mad&&(big&&!wide||glow)?3:2,sh_=es==='side'?1:0;
    const p0=wide?a+2:a+1,im=PS(s,p0)<PS(s,p0+pw-1)?PS(s,p0):PS(s,p0+pw-1),L0=im+sh_,yt=mad&&h>2?top+(h-2>>1):top+(h>4?1:0),yb=mad?Math.min(bot,yt+1):wide?bot-1:bot;
    for(let j=top;j<=bot;j++)for(let i=a;i<=z;i++)if(!cut(i,j))Q(i,j,glow||(j===top?mix(wh,D2,.25):wh));
    const it=mix(iris,[255,226,190],.16);
    for(let j=yt;j<=yb;j++)for(let i=0;i<pw;i++){if(glow&&pw>2&&i!==pw>>1)continue;const low=yb-j;put(L0+i,j,!mad&&low<2&&h>3?low===0?it:mix(iris,dk,.3):h===3&&!low?mix(iris,dk,.3):dk)}
    /* one glint, high on the same side of both eyes */
    if(!glow&&!mad)put(L0,Math.max(yt,top+lid),[255,255,255]);
    /* the lid */
    for(let q=0;q<lid;q++)for(let i=a;i<=z;i++)if(!(q===0&&cut(i,top)))Q(i,top+q,cross&&q===lid-1&&i>a+(w>>1)-1&&!['sleepy','droop','heavy','squint','narrow','deep'].includes(es)?i>=z-1?wh:dk:MD);
    const ly=top-1+lid;for(let i=a;i<=z;i++){let y=ly;if(!lid&&w>3&&(i===a||i===z))y=top;if(cross&&lid&&i>a+(w>>1))y--;if(es==='droop'&&i>=z-1)y++;Q(i,y,ln_)}
    for(let i=a+1;i<z;i++)Q(i,bot+1,mix(D2,LT,.25));
    if(es==='heavy')for(let i=a;i<=z;i++)Q(i,bot+2,i===a||i===z?MD:D2);
    if(es==='deep'){for(let i=a;i<=z;i++)Q(i,top-1,D2);Q(a-1,top,D2);Q(a-1,top+1,MD)}
    if(es==='squint'){Q(z+1,ey-1,ln_);for(const j of[-2,1])Q(z+2,ey+j,D2);for(let i=a+1;i<=z;i++)Q(i,bot+2,MD)}
    if(c.cat){Q(z+1,ly,ln_);Q(z+2,ly-1,ln_);Q(a,bot,D2)}
    if(mk==='liner'||mk==='smoky'){for(let i=a;i<=z;i++)Q(i,bot+1,mix(line,D1,mk==='liner'?.15:.5));Q(z+1,ly,ln_);if(mk==='liner')Q(z+2,ly-1,ln_)}
    if(x==='sad'&&!glow&&h>3)Q(a+1,bot,mix(wh,[150,200,255],.35));
    if(F){Q(z+1,ly+(w>3&&!lid?1:0),ln_);Q(z+2,ly,ln_);if(c.cat||mk==='liner'){Q(z+2,ly,ln_);Q(z+3,ly-1,ln_)}}
    if(r.mk&&(mk==='shadow'||mk==='smoky')){const q=mk==='smoky'?mix(r.mk.c,line,.35):r.mk.c;for(let i=a;i<=z+1;i++)Q(i,ly-1,mix(q,D2,.1))}
    if(mk==='tears')for(let j=bot+1;j<bot+6;j++)Q(a+(s<0?2:3),j,mix(D2,line,.4))},
   brow(s){const bt=c.b;if(!bt)return;const {w,a,top}=this.box(),n=w+1,th=Math.min(3,bt),m=b==='angry'&&happy?'flat':k.eb==='arch'?'arch':b,bushy=k.eb==='bushy',A={arch:[0,-1,-2,-2,0],angry:[1,1,0,-1,-1],up:[0,-1,-1,-1,0],flat:[0,0,-1,-1,0],worry:[-1,-1,0,0,1],cock:s>0?[1,0,0,0,0]:[-1,-2,-2,-2,-1]}[m]||[0,0,0,0,0],q=mix(br,D2,th>2?.08:.16),y1=top-3-(gl?1:0)-(mk==='shadow'||mk==='smoky'?1:0);
    for(let i=0;i<n;i++)for(let j=0;j<th;j++){if(j===th-1&&th>1&&i===n-1)continue;if(k.eb==='slit'&&s>0&&(i===2||i===3))continue;put(PS(s,a+i),y1+A[Math.min(4,Math.round(i*4/(n-1)))]-j,q)}if(bushy){/* hairs that stick up and out */const t=i=>y1+A[Math.min(4,Math.round(i*4/(n-1)))]-th;for(const i of[1,3])put(PS(s,a+i),t(i),q);put(PS(s,a+n),y1+A[4]-1,q);put(PS(s,a-1),y1+A[0],q)}if(k.eb==='mono')for(let i=0;i<a;i++)for(let j=0;j<2;j++)put(PS(s,i),y1+A[0]-j,q)},
   nose(){const red=k.ns==='beacon'?.85:k.ns==='red'?.42:c.n==='bulb'?.3:0,T_=v=>red?mix(v,[232,62,52],red):v,q_={l:SH,m:T_(mix(LT,D2,.18)),s:T_(D2),k:mix(D1,D2,.35),w:mix(LT,[255,255,255],.75)};
    const rows=k.ns==='button'?['.wl.','lmms','s..s']/* turned up: a glint and two nostrils */:red?['.mmmm.','mwwmms','mwmmms','.kssk.']:({big:['.mm.','lmms','lmmms','.kssk'],broad:['.lmm.','lmmmms','kssssk'],mid:['..s.','.lm.','lmms','.ks.'],straight:['..s.','..s.','.lms','.kks'],up:['.l..','.lms','.ss.'],point:['..s.','.lms','..k.'],long:['.s..','.s..','..s.','..s.','.lms','.lms','.kk.'],hook:['..s.','.lms','..ks','..k.'],broken:['.s..','.sk.','..k.','.lms','.kks']}[c.n]||['.lm.','.ss.']);
    const wd=Math.max(...rows.map(q=>q.length));rows.forEach((q,j)=>[...q].forEach((v,i)=>{if(q_[v])put(cx-(wd>>1)+i,ny-rows.length+1+j,q_[v])}))},
   /* the happy mouths only: a frown, a snarl or a shout is the plain face's */
   mouth(){const lp=lc||(F?mix(D2,[214,74,84],.6):null),ln_=mix(line,D1,.25),pk=[236,116,120],dkm=[126,30,44],P=(rows,o=0)=>rows.forEach((l,j)=>{const w=l.length;[...l].forEach((v,i)=>{const q={k:ln_,w:tth,r:dkm,t:pk,p:lp||mix(D2,LT,.4),d:mix(D2,LT,.35)}[v];if(q)put(cx-(w>>1)+i,my-1+j+o,q,false)})});
    if(['grin','cheeky'].includes(x))P(x==='cheeky'?['..........k','k........kk','kkkkkkkkkk.','.kwwwwwwk..','..krttrk...','...kkkk....']:['k........k','kkkkkkkkkk','.kwwwwwwk.','..krttrk..','...kkkk...'],-1);
    else if(x==='laugh')P(['kkkkkkkkkk','kwwwwwwwwk','krrrrrrrrk','.krttttrk.','..kttttk..','...kkkk...'],-1);
    else if(x==='sweet'||x==='smile')P(lp?['k......k','.kppppk.','..kkkk..','..pppp..']:['k......k','.k....k.','..kkkk..','...dd...']);
    else if(x==='smirk'||x==='wink')P(lp?['.......k','..ppppk.','kkkkkk..','..ppp...']:['.......k','......k.','.kkkkk..','..ddd...']);
    else return false;return true}};
  const odd=['glow','three','buttons'].includes(es),cover=['shades','gold','goggles','vision','binos'].includes(k.v);
  /* face paint laid out pixel by pixel */
  if(!mask&&k.fp==='star'){const q=rgb(L.COL[k.pc]);LPs().STAR.forEach((l,j)=>[...l].forEach((v,i)=>{if(v==='#')put(cx-5-7+i,ey-6+j,i>9?mix(q,[14,10,22],.16):q)}))}
  /* an old cartoon's mouse: dark all round, with a pale face shaped like a heart */
  if(!mask&&k.fp==='toon'){const q=ramp(num(rgb(L.COL[k.pc])));for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const a=i-C,h=hw[j]||0;if(!skin[at(i,j)])continue;const eyes=((Math.abs(a)-5)/6.2)**2+((j-ey+1)/8.2)**2<1,muz=(a/(Math.max(...hw)*.92))**2+((j-(ny+my)/2-1)/(cy-(ny+my)/2+.5))**2<1&&j>ny-4;if(!eyes&&!muz)put(i,j,a>h*.45?q[2]:a<-h*.4?q[4]:q[3])}}
  if(!mask&&k.fp==='scaly'){const q=rgb(L.COL[k.pc]),e=mix(q,[14,10,22],.55),l_=mix(q,[255,255,255],.35);for(let j=Math.round(Y(50));j<cy-1;j++)for(let i=0;i<GW;i++){const a=Math.abs(i-C),h=hw[j]||0;if(a<(j<ey-4?0:j<ny+2?h*.56:h*.66)||a>h-1)continue;const v=j%3,u=(i+(Math.floor(j/3)&1)*2)%4;put(i,j,v===2?(u?e:q):u===0?e:u===1&&!v?l_:i>C?mix(q,e,.3):q)}}
  /* cheeks first: everything else goes over them */
  if(!mask&&!['skull','star','scaly'].includes(k.fp))cute.cheeks();
  /* eyes */
  if(odd&&!cover)old({p:es==='three'?['eyes','third']:['eyes'],r:es==='glow'?{eye:num2(iris.map(v=>Math.min(255,v*255/Math.max(...iris))))}:null});
  else if(!cover)for(const s of[-1,1]){const shut=x==='laugh'||x==='wink'&&s>0;
   if(k.v==='patch'&&s>0){for(let j=-4;j<5;j++){const q=5-(Math.abs(j)>>2)-(j===4?1:0);for(let i=eg-1;i<eg-2+2*q;i++)put(PS(s,i),ey+j,j===-3&&i<eg+4?[56,50,72]:[26,22,36],false)}for(let q=-26;q<26;q++)if(q<-1||q>7)put(cx+3+q,ey-4-q*.3,[26,22,36],false);continue}
   cute.eye(s,shut);if(!mask)cute.brow(s)}
  /* noses, from the bottom up */
  const red=k.ns==='beacon'?q=>mix(q,[250,40,30],.8):k.ns==='red'||c.n==='bulb'&&!['deep','brown'].includes(k.s)?q=>mix(q,[214,60,48],.38):q=>q,ns=c.n,bridge=(q,a)=>new Array(Math.max(0,ny-ey-q)).fill(a);
  if(mask||k.fp==='skull'){if(k.fp==='skull')old({p:['nose']})}
  else if(!['cat','dog','slits','snout'].includes(ns))cute.nose();
  else if(ns==='cat'){for(let i=-2;i<2;i++){put(cx+i,ny-1,[255,111,174],false);put(cx+i,ny-2,[255,154,198],false)}for(const i of[-1,0]){put(cx+i,ny,[200,60,128],false);put(cx+i,ny+1,line,false)}for(const s of[-1,1])for(let q=0;q<6;q++){put(PS(s,7+q),ny+1-(q/3|0),line);put(PS(s,7+q),ny+4+(q>>2),line)}}
  else if(ns==='dog'){const d=[30,24,34];for(let i=-3;i<3;i++)put(cx+i,ny-1,d,false);for(let i=-2;i<2;i++){put(cx+i,ny,d,false);put(cx+i,ny-2,d,false)}for(let i=-1;i<1;i++)put(cx+i,ny+1,d,false);put(cx-2,ny-2,[150,146,164],false);put(cx-1,ny-2,[120,116,134],false)}
  else if(ns==='slits'){for(const s of[-1,1])for(let j=0;j<3;j++)put(PS(s,1+(j===2?1:0)),ny-2+j,line)}
  else if(ns==='snout'){const p1=mix(LT,[246,130,150],.55),p2=mix(R[2],[200,80,110],.5),p3=mix(R[5],[255,196,202],.6);for(let j=-4;j<4;j++)for(let i=-7;i<7;i++){const e=(j===-4||j===3?1:0)+(i===-7||i===6?1:0);if(e<2)put(cx+i,ny+j,e?line:j===-3||i===-6?p3:i>3||j===2?p2:p1,false)}for(const s of[-1,1])for(const j of[-1,0,1]){put(PS(s,2),ny+j,line,false);if(j<1)put(PS(s,3),ny+j,line,false)}}
  /* mouths */
  const td=[198,190,190],rd=[112,18,30],tg=[222,84,92],M_=(i,j,q)=>put(cx+i,my+j,q,false),R_=(j,a,b,q)=>{for(let i=a;i<=b;i++)M_(i,j,q)},full=['soft','broad'].includes(ns),lip=lc||(F?mix(D2,[190,50,60],.55):null);let w=Math.min(c.m,Math.max(3,Math.floor(Math.min(hw[Math.min(GH-1,my)],hw[Math.min(GH-1,my+2)])-1.5)));const mw=w,m_=lip||line;
  if(!mask&&r.beard&&['stubble','heavy'].includes(f)){/* a shadow along the jaw and over the lip, thinner at its edge */const sb=rgb(r.beard.sh),k0=f==='heavy'?.46:.27;
   for(let j=ny-3;j<cy;j++)for(let i=0;i<GW;i++){const p=at(i,j),a=Math.abs(i-C),top=a<4?ny+2:a<c.m+3?ny+3-(a<c.m?1:0):ny+5-(a-c.m-3)*1.3;if(j<top||!skin[p]||!col[p]||ears[p])continue;col[p]=mix(col[p],sb,j<top+1.5||a>hw[j]-1.5?k0*.55:k0)}}
  if(mask){/* the mask's opening: clean skin with a plain mouth in the middle of it */
   const O=[];for(let j=Math.round(ny);j<cy;j++)for(let i=cx-9;i<cx+9;i++)if(skin[at(i,j)])O.push([i,j]);
   if(O.length>8){const y0=Math.min(...O.map(q=>q[1])),y1=Math.max(...O.map(q=>q[1])),m=Math.round((y0+y1)/2);for(let j=y0;j<=y1;j++){const q=O.filter(z=>z[1]===j).map(z=>z[0]),a=Math.min(...q),b=Math.max(...q);for(let i=a;i<=b;i++)put(i,j,j===y1?R[3]:R[4],false)}
    for(let i=-3;i<3;i++)put(cx+i,m,line,false);for(let i=-2;i<2;i++)put(cx+i,m+1,lip||D2,false)}}
  else if(k.fp==='skull')old({p:['mouth']});
  else if(cute.mouth());
  else if(x==='foam'){w=Math.max(4,Math.min(w,5));R_(-2,-w+1,w-2,m_);R_(-1,-w+1,w-2,tth);for(let i=-w+2;i<w-1;i+=3)M_(i,-1,td);R_(0,-w+1,w-2,rd);for(const j of[-1,0]){M_(-w,j,line);M_(w-1,j,line)}M_(-w-1,-2,line);M_(w,-2,line);
   const W_=[244,248,252],V_=[196,214,230];['wwwwwv..ww','wwwwv....w','.wwv.....v','..w.......','..w.......','..v.......'].forEach((l,j)=>[...l].forEach((v,i)=>{if(v!=='.'&&my+1+j<cy+2)M_(i-5,1+j,v==='w'?W_:V_)}))}
  else if(x==='tongue'){w=Math.max(4,w);R_(-1,-w+1,w-2,m_);R_(0,-w+1,w-2,rd);M_(-w,-1,line);M_(w-1,-1,line);M_(-w,0,line);M_(w-1,0,line);R_(1,-w+1,w-2,line);for(let j=0;j<6;j++){R_(j,-2,1,j===5?mix(tg,line,.3):tg);if(j){M_(-3,j,line);M_(2,j,line)}if(j>0&&j<4)M_(0,j,mix(tg,line,.35));if(j<5)M_(-2,j,mix(tg,[255,220,220],.35))}R_(6,-2,1,line)}
  else if(x==='fangs'){w=Math.max(5,w);R_(-2,-w+1,w-2,m_);R_(-1,-w+1,w-2,tth);R_(0,-w+1,w-2,rd);R_(1,-w+2,w-3,rd);R_(2,-w+2,w-3,m_);for(const j of[-1,0]){M_(-w,j,line);M_(w-1,j,line)}M_(-w+1,1,line);M_(w-2,1,line);for(const s of[-1,1]){for(let j=0;j<3;j++)M_(s<0?-w+2:w-3,j,tth);M_(s<0?-w+3:w-4,0,tth);M_(s<0?-w+2:w-3,3,line)}}
  else if(x==='fork'){R_(0,-w+1,w-2,line);M_(-w,-1,line);M_(w-1,-1,line);if(lip){R_(-1,-w+2,w-3,lip);R_(1,-w+2,w-3,lip)}for(let j=0;j<5;j++){M_(-1,j,mix(tg,[255,220,220],.2));M_(0,j,tg)}for(const [i,j] of[[-2,5],[-2,6],[1,5],[1,6]])M_(i,j,tg)}
  else if(x==='stitched'){w=Math.max(5,w+1);R_(0,-w,w-1,line);for(let i=-w+1;i<w;i+=3){M_(i,-1,line);M_(i,-2,mix(line,LT,.35));M_(i,1,line);M_(i,2,mix(line,LT,.35))}}
  else if(x==='crazy'){const big=w>6;w=Math.max(4,w);if(lip)R_(-2,-w+2,w-3,lip);R_(-1,-w,w-1,line);M_(-w-1,-2,line);M_(w,-2,line);R_(0,-w,w-1,tth);R_(1,-w+1,w-2,tth);M_(-w,1,line);M_(w-1,1,line);let e=2;if(big||x==='crazy'){R_(2,-w+2,w-3,tth);M_(-w+1,2,line);M_(w-2,2,line);e=3}
   for(let i=-w+1;i<w-1;i++){if(x==='crazy'&&i%3===0){M_(i,0,td);M_(i,1,td);if(e>2)M_(i,2,td)}else if(i>w>>1){M_(i,0,td);M_(i,1,td)}}R_(e,-w+e,w-1-e,line);if(lip)R_(e,-w+e+1,w-2-e,lip);if(x==='cheeky'){M_(w,-3,line);M_(w+1,-4,line);M_(w,-1,line);M_(w,0,line)}}
  else if(x==='shout'){w=Math.max(3,Math.min(7,w));const h=cy-my>8?4:3;R_(-3,-w+1,w-2,m_);R_(-2,-w+1,w-2,tth);for(let j=-1;j<h-1;j++)R_(j,-w+1,w-2,rd);R_(h-2,-w+2,w-3,tg);for(let j=-2;j<h-1;j++){M_(-w,j,line);M_(w-1,j,line)}M_(-w+1,h-1,line);M_(w-2,h-1,line);R_(h-1,-w+2,w-3,F?line:td);R_(h,-w+2,w-3,m_);for(const s of[-1,1]){put(PS(s,w+1),my-3,D2);put(PS(s,w+2),my-2,D2)}}
  else if(x==='snarl'){w=Math.max(4,w);R_(-2,-w+1,w-2,m_);R_(-1,-w+1,w-2,tth);R_(0,-w+1,w-2,line);R_(1,-w+1,w-2,tth);R_(2,-w+1,w-2,m_);for(let i=-w+1;i<w-1;i++)if(i%3===0){M_(i,-1,td);M_(i,1,td)}for(const j of[-1,0,1]){M_(-w,j,line);M_(w-1,j,line)}for(const s of[-1,1]){put(PS(s,w+1),my-3,D2);put(PS(s,w+1),my-2,D2)}}
  else if(x==='shock'){for(let j=-1;j<4;j++){R_(j,-3,2,rd);M_(-4,j,line);M_(3,j,line)}R_(-2,-3,2,m_);R_(-1,-3,2,tth);R_(3,-2,1,tg);R_(4,-3,2,m_)}
  else if(x==='pout'){w=Math.max(3,mw-2);R_(0,-w,w-1,line);
   if(lip){const a=full?1:2;R_(-1,-w+a,w-a-1,lip);R_(1,-w+1,w-2,lip);M_(-1,1,mix(lip,[255,255,255],.4));M_(0,1,mix(lip,[255,255,255],.4));if(full){R_(2,-w+2,w-3,lip);R_(3,-w+3,w-4,D2)}else R_(2,-w+2,w-3,D2)}else R_(2,-w+2,w-3,D2)}
  else{const dn=x==='frown'||x==='sad'||x==='scowl'&&w>4;R_(0,-w+1,w-2,line);M_(-w,dn?1:0,line);M_(w-1,dn?1:0,line);if(x==='frown'){M_(-w-1,2,line);M_(w,2,line)}if(lip){R_(-1,-w+2,w-3,lip);R_(1,-w+2,w-3,lip);M_(-1,1,mix(lip,[255,255,255],.35));R_(2,-w+2,w-3,full?lip:D2)}else R_(2,-w+2,w-3,D2)}
  /* marks */
  if(!mask){if(X.has('cleft')&&!r.beard){put(cx-1,cy-2,D1);put(cx-1,cy-3,D1);put(cx,cy-2,D2)}
   if(k.dt==='freckles')for(const s of[-1,1])for(const [i,j] of[[4,0],[6,-1],[8,0],[7,1],[5,2]])put(PS(s,i),ny-1+j,D2);
   if(k.dt==='rosy'&&!sweet)for(const s of[-1,1])for(let j=0;j<3;j++)for(let i=6;i<11;i++)if(!((j===0||j===2)&&(i===6||i===10)))put(PS(s,i),ny-1+j,mix(LT,[240,84,92],.45));
   if(X.has('dimple'))for(const s of[-1,1])for(let j=0;j<3;j++)put(PS(s,c.m+2+(j===1?1:0)),my-2+j,D2);
   if(X.has('jowl'))for(const s of[-1,1])for(let j=0;j<4;j++)put(PS(s,c.m+2+(j>1?1:0)),my+j,D2);
   if(X.has('folds'))for(const s of[-1,1]){for(let j=0;j<4;j++)put(PS(s,4+(j>>1)+(ns==='bulb'?1:0)),ny+j,D2);put(PS(s,ew+eg+1),ey+2,D2);put(PS(s,ew+eg+2),ey+3,D2)}
   if(X.has('lines')){for(let i=-5;i<5;i++)put(cx+i,Y(96),D2);for(let i=-3;i<4;i++)put(cx+i,Y(82),D2)}
   if(k.dt==='spot')put(cx+c.m+1,my-3,line);
   if(k.dt==='plaster')for(let j=-5;j<-1;j++)for(let i=-6;i<6;i++){if((j===-5||j===-2)&&(i===-6||i===5))continue;put(cx+i,ny+j,j===-2?mix([196,150,104],D2,.3):i>-3&&i<2?[252,238,214]:(i+j)%3===0&&j===-4?[206,164,118]:[238,206,160],false)}
   if(k.dt==='shiner'){const {w,h,a,z,top,bot}=cute.box(),m=(a+z)/2;for(let j=top-3;j<=bot+4;j++)for(let i=a-3;i<=z+3;i++){if(i>=a&&i<=z&&j>=top-1&&j<=bot)continue;const d=((i-m)/(w/2+2.2))**2+((j-ey-.6)/(h/2+2.8))**2;if(d<1)put(PS(1,i),j,mix(d<.62?R[3]:R[4],dim?[60,20,90]:[104,44,138],d<.62?.62:.4))}cute.brow(1)}
   if(k.dt==='melt'){/* wax or skin running down: soft-edged runs, each ending in a round drop */const hl=mix(R[5],[255,255,255],.3),C4=[D1,hl,LT,R[3],D2],dr=(x,y,l)=>{for(let q=0;q<l;q++)for(let i=-1;i<4;i++)if(q||i>-1&&i<3)put(x+i,y+q,C4[i+1],false);['.dhlrd.','dhhlrrd','dhllrrd','.dlrrd.','..ddd..'].forEach((r,q)=>[...r].forEach((v,i)=>{const c={d:D2,h:hl,l:LT,r:R[3]}[v];if(c)put(x-2+i,y+l+q,c,false)}))};
    dr(cx-14,ey+3,4);dr(cx+9,ey+4,7);dr(cx-8,ny+4,6);dr(cx+3,my+3,2);dr(cx-9,Math.round(Y(76)),1);dr(cx+4,Math.round(Y(70)),2)}
   if(['grease','patches','cigar','wheat','nosering','studs'].includes(k.dt))old({p:['details'],out:['cigar','wheat'].includes(k.dt)});
   if(r.scar)old({p:['scar']});
   if(k.fp==='hearts'){const q=rgb(r.paint.c);['.#.#.','#####','#####','.###.','..#..'].forEach((l,j)=>[...l].forEach((h,i)=>{if(h==='#')for(const x of[29,46])put(x+i,ny-2+j,x>40?mix(q,[20,10,20],.18):i===1&&j===1?mix(q,[255,255,255],.45):q)}))}
   if(k.fp==='milk')['..www..www..','.wwwwwwwwww.','wwwwwwwwwwww','wdd.wddw.ddw'].forEach((l,j)=>[...l].forEach((v,i)=>{if(v!=='.')put(34+i,my-4+j,v==='w'?[252,251,246]:[206,210,224],false)}));
   if(k.fp==='sauce'){const q={s:[138,38,20],h:[212,92,52],d:[88,20,14]};['.................','.hs...........s..','hss..........hss.','.ssd........hssd.','..sd.........sd..','...s.........d...','.....h...........','....hss..........','....sssd.........','.....sd..........','......d..........'].forEach((l,j)=>[...l].forEach((v,i)=>{if(q[v])put(31+i,my-4+j,q[v])}))}}
  if(gl){const fr=['deep','brown'].includes(k.s)?[14,10,20]:[24,18,34],a=eg-1,z=eg+ew,hi=ey-4,lo=ey+3;for(const s of[-1,1]){for(let i=a;i<=z;i++){put(PS(s,i),hi,fr,false);put(PS(s,i),lo,fr,false)}for(let j=hi+1;j<lo;j++){put(PS(s,a),j,fr,false);put(PS(s,z),j,fr,false)}for(let i=z+1;i<z+7;i++)put(PS(s,i),hi+1,fr);put(s>0?PS(s,z-1):PS(s,z-2),hi+1,[255,255,255],false)}for(let i=-a;i<a;i++)put(cx+i,ey-1,fr,false)}
  else if(k.v&&!['none','patch'].includes(k.v))old({p:['eyewear']})}}
const LPs=()=>window.LKPRINT;
const num2=c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
/* ---------- the figure ---------- */
L.ramp=ramp;
/* kit: nothing is drawn; the pieces a 3D body wears come back instead (bout.js): the head from the front and the back, and the outfit laid
   out flat, a 96x128 sheet. Its top 82 rows are the trunk (across: -41 to 40 of 32nds of the chest; down: 9 to a unit from one above the
   neck), then the right and left upper arm and the right and left forearm, 22 x 22 each */
/* One half a mess (n:mess): the same wrestler drawn twice, as they are and let go to seed, and put together down the middle */
const messy=(k,F)=>Object.assign({},k,{n:'flies',h:F?'wet':'skullet',sk:'none',f:F?'none':'heavy',dt:'grease',g:'cutoff',c1:'white',c2:'brown',pt:'splat',m:'none',es:'droop',eb:'bushy',q:'none',v:'none',fp:'none',mk:F?'tears':'none'});
window.modelDraw=async function(w,look,kit){const k=L.clean(Object.assign({},look),w);if(k.n!=='mess')return drawOne(w,look,kit);
 const a=Object.assign({},k,{n:'none'}),b=messy(k,!L.M(w)),A=await drawOne(w,a,kit),Z=await drawOne(w,b,kit);
 if(kit){const half=(p,q,n,c)=>p&&q?p.map((v,i)=>i%n>=c?q[i]:v):p;for(const e of['own','shout','hurt'])A.head[e]=half(A.head[e],Z.head[e],GW,GW/2);A.back=half(A.back,Z.back,GW,GW/2);A.behind=half(A.behind,Z.behind,GW,GW/2);
  A.sheet=A.sheet.map((v,p)=>{const y=p/W|0,x=p%W;return (y<82?x>=CX:(x/24|0)&1)?Z.sheet[p]:v});return A}
 const pic=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u}),[p,q]=await Promise.all([pic(A),pic(Z)]),c=document.createElement('canvas');c.width=W*U;c.height=H*U;const x=c.getContext('2d'),m=CX*U;x.drawImage(p,0,0,m,c.height,0,0,m,c.height);x.drawImage(q,m,0,c.width-m,c.height,m,0,c.width-m,c.height);URL.revokeObjectURL(A);URL.revokeObjectURL(Z);
 return new Promise((ok,no)=>c.toBlob(b=>b?ok(URL.createObjectURL(b)):no(new Error('look')),'image/png'))};
async function drawOne(w,look,kit){const F=!L.M(w),m=await maps(),k=L.clean(Object.assign({},look),w),r=L.recipe(w,look),c=headOf(k,F),g=k.g,o=k.o==='lean'?'crossed':k.o,P=POSE[o]||['fan'],loose=LOOSE.includes(g);r.jaw=c.j.slice();
 /* small patterns and what hangs round the neck are laid on the body's own pixels (prints.js), so looks.js leaves them out of its flat drawing */
 const LP=window.LKPRINT,G0=r.gear,print=g==='net'||g==='poncho'?g:g==='furcoat'?'fur':G0.x&&G0.x!=='sequins'?null:LP.PRINT[G0.pt]?G0.pt:!G0.pt&&G0.x?G0.x:null,own_=!kit&&['ref','knit','mummy'].includes(g),pat=!!(G0.pt||print),plain=print&&!['net','poncho','fur'].includes(print);
 if(plain)r.gear=Object.assign({},r.gear,{pt:null,x:null});if(own_)r.gear=Object.assign({},r.gear,{x:null,pt:null});if(g==='net'||g==='furcoat')r.gear=Object.assign({},r.gear,{x:null});
 const nk=kit?null:G0.chain?(k.n==='silver'?'silver':'gold'):LP.NECKS.includes(G0.neck)?G0.neck:null,ink_=!kit&&r.tattoo?r.tattoo.side:0;if(nk)r.gear=Object.assign({},r.gear,{neck:null,chain:null});if(ink_)r.tattoo=null;
 /* everything looks.js draws: the head (standing straight), what's in the hand, and the outfit as flat colours */
 const hr=Object.assign({},r,{pose:'down',nofly:1,paint:['star','scaly','toon'].includes(k.fp)?null:r.paint}),raw=await rawHead(hr,c),hold=[];L.figure(Object.assign({},r,{hold}));
 const mk={marks:[]};let fl,ft;if(k.g==='robe'&&r.under)r.under=num2(mix(rgb(r.gear.c1),[10,4,18],.35));L.flat({marks:[]});try{fl=L.figure(Object.assign({},r,{pose:'down'}));L.flat(mk);ft=L.figure(Object.assign({},r,{pose:'down',armless:1}))}finally{L.flat(null)}
 const worn=CUT.includes(g)&&(r.gear.neck||r.gear.chain);let fn;if(worn){L.flat({marks:[]});try{fn=L.figure(Object.assign({},r,{pose:'down',armless:1,gear:Object.assign({},r.gear,{neck:null,chain:null})}))}finally{L.flat(null)}}
 const skin=L.SKINS[r.skin][0],S0=num(rgb(skin)),slv=fl.slv||r.tattoo,TA=slv?await raster(fl.body,480,720):null,T=await raster(ft.body,480,720),TW=fn?await raster(fn.body,480,720):null,B=kit?sheetMap(F):Object.assign(bodyMap(m,r.build,loose,P[0]==='turned'?'turned':'down'),{build:r.build}),n=W*H,WW=W+10,out=new Array(WW*H).fill(null),own=new Uint8Array(WW*H);/* own: 1 body, 2 raised arm, 3 on top */
 const hd=face(raw,r,k,c,F,skin,false),bk=face(raw,r,k,c,F,skin,true),oy0=CHIN-Math.round(hd.cy)+(k.o==='chin'?4:0);/* chin down: the head sinks between the shoulders, and the face looks out from under the brow (face()) */let topRow=GH;hd.o.forEach((v,p)=>{if(v)topRow=Math.min(topRow,p/GW|0)});
 /* tall hair and hats push the figure down to fit; short and tall ones stand lower and higher */
 let dy=Math.max(0,Math.min(5,topRow+oy0-6),1-(topRow+oy0));if(k.ht==='short')dy=Math.max(dy,16);if(k.ht==='tall')dy=Math.max(-6,1-(topRow+oy0));const oy=oy0+dy,key=rgb(r.key);
 const set=(i,j,v,z)=>{if(i>=0&&j>=0&&i<WW&&j<H){out[j*WW+i]=v;if(z)own[j*WW+i]=z}};
 if(k.n==='flies')LP.flies((i,j,v)=>set(i,j,v));
 /* wings, fins and the like open wider behind a big one (rawHead) */
 if(raw.pack&&!kit){const o=face(Object.assign({},raw,{B:raw.pack}),r,k,c,F,skin,true).o;for(let j=0;j<GH;j++)for(let X=0;X<WW;X++){const i=Math.floor((X+.5-CX)/raw.wide+GW/2);if(i>=0&&i<GW&&o[j*GW+i])set(X,j+oy,o[j*GW+i])}}
 bk.o.forEach((v,p)=>{if(v)set(p%GW+8,(p/GW|0)+oy,v)});
 /* the head's shadow on the neck */
 /* a thin neck gets a little wider, and runs out into the shoulders */
 {const e=F?r.build==='strongwoman'?[3,4,4,3,1,1]:[4,4,4,3,3,2,1]:r.build==='lean'?[1,1,1,1,1,1]:[];e.forEach((wd,q)=>{const j=CHIN-4+q;for(const s of[-1,1]){let x=CX;while(B.pa[j*W+x+s]&&B.pa[j*W+x+s]<3)x+=s;const p0=j*W+x;if(!B.pa[p0]||B.pa[p0+s])continue;for(let d=1;d<=wd;d++){const p=p0+s*d;if(B.pa[p])break;B.pa[p]=1;B.lf[p]=B.lf[p0];B.lv[p]=s<0?4:3;B.ln[p]=0;B.a[p]=B.a[p0]+s*d*.12;B.b[p]=Math.max(0,B.b[p0])}B.ln[p0]=0}})}
 {const y1=CHIN+(k.o==='chin'?4:0);for(let j=y1-4;j<y1+4;j++)for(let i=0;i<W;i++){const p=j*W+i;if((B.pa[p]===2||B.pa[p]===1&&B.b[p]<1)&&Math.abs(i-CX+.5)<hd.cw+3-Math.max(0,j-y1)*1.2)B.lv[p]=Math.min(B.lv[p],3)}}
 /* how wide this chest is */
 let ch=1,cx1=1;for(let p=0;p<n;p++)if(B.pa[p]===1&&p%W<CX&&B.b[p]>3.4&&B.b[p]<5.6&&Math.abs(B.a[p])<4){const z=CX-p%W-.5;if(z>cx1){cx1=z;ch=Math.abs(B.a[p])}}
 if(kit)ch=F?1.62:1.85;
 if(!kit)cx1=hips(B,P[0],ch,cx1);const cxr=y=>B.ctr===undefined?CX:CX+Math.round((B.ctr-CX)*clamp(y/15,0,1));/* the middle of the chest: turned away, it runs across from under the chin */
 /* capes, wings and the like sit on the body, not on the head: bout.js hangs them between the shoulders */
 let hair=bk.o,pack=null;if(kit&&raw.split){const part=async s=>face(Object.assign({},raw,{B:await raw.get(s)}),r,k,c,F,skin,true).o;pack=await part(raw.split[0]);hair=await part(raw.split[1])}
 const hf=new Uint8Array(n);let HH=null;const [HK,hold_]=(h=>[P[1]||(['grip','lean'].includes(h)?h:0),h])(!P[1]&&hold.length&&P[0]!=='strum'?((L.RAISE[k.o]||[])[0]||[])[2]:P[0]==='strum'?'lean':0);
 /* a drawn hand on this body: its rows, and where it goes with its middle at x and its last row at bot */
 const handAt=(lf,x,bot)=>{const nm=P[0]==='strum'&&!lf?'hip':HK,Hn=L.HAND[nm];if(!Hn)return null;const [,dc,dr,map]=Hn,sm=F&&r.build!=='bigwoman',M0=map.filter((_,j)=>!sm||dr[1]!==j).map(q=>[...q].filter((_,i)=>!sm||dc[0]!==i).join('')),wd=Math.max(...M0.map(q=>q.length)),x0=Math.round(x-wd/2),y0=bot+2-M0.length,X=i=>lf?x0+i:x0+wd-1-i;let w=WRIST[nm];if(!w){const l=M0[M0.length-1],a=l.search(/[^.]/),z=l.length-1-[...l].reverse().join('').search(/[^.]/);w=[(a+z)/2,M0.length-1,(z-a+1)/2]}return {M0,wd,X,y0,wrist:[X(w[0]),y0+w[1],w[2]||(sm?4.4:4.8)]}};
 if(!kit){B.ch=ch;B.cx1=cx1;const A=P[0]==='down'||P[0]==='turned'?null:bodyMap(m,r.build,loose,P[0]);arms(B,hf,{pose:P[0],loose,map:A,at:s=>{let x=0,y=0,q=0,b=0;for(let p=0;p<n;p++)if(A.pa[p]===5&&A.lf[p]===s){x+=p%W;y+=p/W|0;q++;b=Math.max(b,p/W|0)}return [x/q,Math.round(y/q),b]},wrist:(s,x,b)=>handAt(s,x,b).wrist,head:e=>HH=LP.headhand(k.o,CX+Math.round(hd.wide),hd.ey+oy0-4,hd.ey+oy0+2,e)});torso()}
 /* dress the body */
 const GL=GLOVE[g]?num(rgb(GLOVE[g](r))):null;const D={lean:[178,122,64,92,47],athletic:[200,138,76,98,57],big:[226,168,92,158,66],woman:[140,92,46,68,33],strongwoman:[158,102,54,76,37],bigwoman:[176,128,64,118,42]}[r.build],kx=D[1]/(F?1.62:1.85),stiff=STIFF.includes(g),full=FULL.includes(g),trs=TROUSERS.includes(g),cut=SUIT.includes(g)||g==='burlap',crisp=!pat&&(SUIT.includes(g)||['jacket','robe','biker','studs','vest','toga','waist'].includes(g)),low=trs?num(rgb(r.gear.c2)):num(rgb(r.gear.c1)),tc=trs?(num(rgb(L.COL.black))===low||r.gear.c1===r.gear.c2||['white','gold','lime','pink','orange','red'].includes(k.c2)?num(rgb('#2c2c3a')):low):low,sy=d=>d<2.1?300+(d-.3)*86:455+(d-2.1)*37.3,wear=new Uint8Array(n),trim=new Uint8Array(n),co=new Int32Array(n).fill(-1),ln=new Uint8Array(n),lum=v=>{const q=un(v);return (q[0]+q[1]+q[2])/3},dkt=lum(num(rgb(r.gear.c1)))<62?num(mix(rgb(r.gear.c1),[14,10,24],.55)):num(rgb('#2c2c3a'));
 for(let p=0;p<n;p++){const t=B.pa[p];if(!t)continue;const a=B.a[p],b=B.b[p];let q;if(g==='space'&&(t===3&&b>.5&&b<.62||t===4&&b>.86&&b<.97)){co[p]=num(rgb(t===3?r.gear.c2:'#9aa0b6'));continue}if(g==='toon'){const m=Math.abs(a)/(F?1.62:1.85);if(kit&&t<3&&b>5.2&&b<5.95&&m>.2&&m<.42){co[p]=0xfaf8f4;trim[p]=1;continue}co[p]=t===5?GL:t<3&&b>4.5?num(rgb(r.gear.c1)):num(rgb(r.gear.c2));continue}
  if(t<3){if(b>6.35&&!full){co[p]=b<6.75?num(rgb(r.gear.c1===r.gear.c2||trs?'#1c1a24':r.gear.c2)):tc;continue}const xx=Math.abs(a)*kx,y=Math.max(Math.min(cut?565:full?640:690,sy(Math.max(t===2?-.6:-.3,b))),t===2||xx<D[4]+10?0:314+(xx-D[4]-10)*.36),w=y<460?D[1]:D[1]+(D[3]-D[1])*Math.min(1,(y-460)/140);q=block(T,480,720,240+clamp(a/(F?1.62:1.85),-.95,.95)*w-4,y-4,9,9,t===2?2:.6);if(cut&&b>5.7)q={c:num(rgb(r.gear.c1))};if(cut&&g!=='burlap'&&b>1.6&&t===1&&(q.c===S0||q.c<0))q={c:g==='trench'||g==='minis'?0xeceaf0:num(rgb(r.gear.c1))};if(b>6.35&&(q.c===S0||q.c<0)&&!['singlet','oneshoulder'].includes(g))q={c:tc}}
  else if(t===5){co[p]=GL!==null?GL:['fursuit','mummy'].includes(g)?num(rgb(r.gear.c1)):S0;continue}
  else{const s=B.lf[p]?1:-1,tat=!fl.slv&&r.tattoo,y=t===3?352+clamp(b,0,1)*158:512+clamp(b,0,1)*172;q=g==='barrel'||!slv||tat&&s!==tat.side?{c:S0}:block(TA,480,720,240+s*(D[0]-D[2]/2)+Math.sin(a)*D[2]*.36-4,y-4,9,9,.55);if(tat&&(q.c===num(rgb(r.gear.c1))||q.c===num(rgb(r.gear.c2))))q={c:S0}}
  if(t<3&&CUT.includes(g)){const v=recut(g,p);let on=0;if(TW&&b<5){const w=D[1],x0=Math.round(240+clamp(a/(F?1.62:1.85),-.95,.95)*w),y0=Math.round(sy(Math.max(-.3,b)));for(let e=-3;e<=3;e+=2)for(let d=-3;d<=3;d+=2)if(T[(y0+e)*480+x0+d]!==TW[(y0+e)*480+x0+d])on++}if(on>7){wear[p]=1;if(q.ink&&q.c<0)q={c:INKN}}else if(v!==null){if(!v)q={c:S0};else if(v===2)q={c:num(rgb(r.under))};else if(r.gear.pt&&g!=='toga'){const w=D[1],z=block(T,480,720,240+clamp(a/(F?1.62:1.85),-.95,.95)*w-4,(b<3.4?sy(b)+150:sy(b))-4,9,9,.6);q={c:z.c===S0||z.c<0?num(rgb(r.gear.c1)):z.c}}else q={c:num(rgb(r.gear.c1))}}else if(!on&&g!=='top'&&(q.c===S0||q.c<0))q={c:num(rgb(r.gear.c1))}}
  if(['cereal','blocks','doormat'].includes(g)&&t!==5&&t!==4&&(q.c!==S0||t<3)&&!(t===2||t<3&&b<.35))q={c:num(rgb(g==='cereal'?'#eceaf0':r.gear.c2))};if(['cereal','blocks','doormat'].includes(g)&&t>2&&t<5)q={c:t===3&&b<.72?num(rgb(g==='cereal'?'#eceaf0':r.gear.c2)):S0};
  if(g==='blocks'&&t<3&&q.c!==S0&&(t===2||b<.35))q={c:num(rgb(r.gear.c2))};
  if(t===3&&fl.slv&&g!=='cutoff'&&q.c===S0&&b<.3)q={c:block(TA,480,720,240+(B.lf[p]?1:-1)*(D[0]-D[2]/2)-4,404,9,9,2).c};
  if(t>2&&t<5&&g==='furcoat')q={c:num(rgb(r.gear.c1))};
  if(g==='oneshoulder'&&t>2)q={c:S0};if(CHEST.includes(g)&&t===1&&q.ink&&b>1.6&&b<3.4&&Math.abs(B.a[p])>.2*ch)q={c:q.c};
  if((g==='suit'||g==='tux')&&t===1){const m=B.a[p]/ch;/* a jacket, cut away under its button, over dark trousers */if(b>6.5||b>5.3&&Math.abs(m)<(b-5.3)*.3)q={c:dkt};else if(b>4.7&&b<5.4&&p%W===CX)q={c:q.c,ink:1}}
  co[p]=q.c<0?S0:q.c;if(g==='gown'){if(t===4||t===3&&b>.82)co[p]=GL;else if(t===1&&co[p]!==S0){/* pale layers down the front */const m=Math.abs(B.a[p])/ch;if(b>4.3&&m<.06+(b-4.3)*.17&&(b*1.15+m*1.2)%1.15>.16)co[p]=num(rgb(r.gear.c2))}}if(g==='space'&&t===4&&co[p]===S0)co[p]=num(rgb(r.gear.c1));if(t===4&&r.gear.wrist&&b>.74&&b<.95&&co[p]===S0)co[p]=num(rgb(r.gear.wrist));ln[p]=t<3&&q.ink&&q.c!==S0?1:0}
 if(g==='varsity')for(let p=0;p<n;p++)if(B.pa[p]===3&&co[p]===num(rgb(r.gear.c1)))co[p]=num(rgb(r.gear.c2));
 /* no bare specks on a shoulder or a sleeve: a small patch of skin takes the cloth next to it */
 if(fl.slv&&!CUT.includes(g)&&!['cutoff','net','strait'].includes(g)){const seen=new Uint8Array(n);for(let p0=0;p0<n;p0++){if(seen[p0]||co[p0]!==S0||!B.pa[p0]||B.pa[p0]>4)continue;const c=[p0],near=new Map;let ok=1;seen[p0]=1;for(let i=0;i<c.length;i++){const p=c[i],t=B.pa[p];if(t<3&&(B.b[p]>1.3||Math.abs(p%W+.5-CX)<17))ok=0;for(const z of[p-1,p+1,p-W,p+W]){if(z<0||z>=n||!B.pa[z])continue;if(B.pa[z]===5){ok=0;continue}if(co[z]===S0){if(!seen[z]){seen[z]=1;c.push(z)}}else if(co[z]>=0)near.set(co[z],(near.get(co[z])||0)+1)}}
  if(ok&&c.length<=40&&near.size){const q=[...near].sort((a,b)=>b[1]-a[1])[0][0];for(const p of c){co[p]=q;ln[p]=0}}}}
 if(['hoodie','turtle','knit','track','puffer','general','waist','vampire','gi','hero','strait','skeleton','mummy','jumpsuit','rash','varsity','fursuit','burlap'].includes(g))for(const s of[0,1]){/* a long sleeve covers the shoulder and the whole arm */const m=new Map;for(let p=0;p<n;p++)if(B.pa[p]===3&&B.lf[p]===s&&co[p]!==S0)m.set(co[p],(m.get(co[p])||0)+1);if(!m.size)continue;const v=[...m].sort((a,b)=>b[1]-a[1])[0][0];
  for(let p=0;p<n;p++){const t=B.pa[p];if(co[p]===S0&&B.lf[p]===s&&(t===3||t===4&&B.b[p]<.78||t===1&&B.b[p]<1.5&&Math.abs(B.a[p])>ch*.62)){co[p]=v;ln[p]=0}}}
 /* a maid's apron, its bib and straps straight and its edge frilled */
 if(g==='maid'&&!kit)for(let p=0;p<n;p++){const b=B.b[p],u=Math.abs(B.a[p])/ch;if(B.pa[p]!==1||b<.7||b>4.4||Math.abs(p%W-CX)<5&&b<1.4)continue;const e=((p/W|0)&3)<2?.6:.54,on=b<1.5?u>.3&&u<e:u<e;co[p]=num(rgb(on?r.gear.c2:r.gear.c1));ln[p]=0}
 if(g==='jumpsuit')for(let p=0;p<n;p++)if(B.pa[p]<3&&B.b[p]>6.45&&co[p]!==S0){co[p]=num(rgb(r.gear.c1));ln[p]=0}
 const C1=num(rgb(r.gear.c1));
 tidy();if(!kit)outfit();if(kit)prints();const cl=p=>co[p]>=0&&co[p]!==S0;
 if(kit)return kitOf();
 if(CUT.includes(g)&&F)for(let p=0;p<(CHIN+1)*W;p++)if(B.pa[p]&&B.pa[p]<3&&!wear[p]){co[p]=S0;ln[p]=0}/* straps stop at the shoulder, not up the neck */
 if(CUT.includes(g)){/* the trim along the edge, buckles, folds */const C2=num(rgb(r.gear.c2)),src=co.slice(),C1_=num(rgb(r.gear.c1)),bare=q=>!wear[q]&&B.pa[q]>0&&B.pa[q]<3&&src[q]===S0;
  if(r.gear.neck==='scarf')for(let p=0;p<n;p++)if(wear[p]&&N4.some(([a,b])=>{const q=p+b*W+a;return B.pa[q]===1&&!wear[q]}))ln[p]=1;
  if(g!=='overalls')for(let p=F?(CHIN+3)*W:W;p<n-W;p++)if(B.pa[p]&&B.pa[p]<3&&src[p]!==S0&&B.b[p]<4&&(g!=='toga'||B.a[p]/ch>-.4)&&(bare(p-W)||bare(p+W)||bare(p-1)||bare(p+1)||g==='toga'&&bare(p-2*W))&&!wear[p]){co[p]=C2;trim[p]=1}
  for(let p=0;p<n;p++){if(B.pa[p]!==1||src[p]===S0)continue;const b=B.b[p],m=B.a[p]/ch;
   if(g==='toga')ln[p]=0;if(g==='overalls'&&b>1.9&&b<6&&src[p]===C1_){B.ln[p]=0;hf[p]=0;B.lv[p]=m>.34?3:4}}
  if(g==='overalls'){const y=CHIN+22,w=F?5:7,G=num(rgb('#e0b030'));for(let j=0;j<9&&!pat;j++)for(let i=-w;i<w;i++)if(j===0||j===8||i===-w||i===w-1){const p=(y+j)*W+CX+i;if(!((j===8)&&(i===-w||i===w-1))&&B.pa[p]===1)ln[p]=1}
   for(const s of[-1,1]){const x=Math.round(CX+s*.38*cx1-.5);for(let j=0;j<3;j++)for(let i=-1;i<2;i++){const p=(CHIN+17+j)*W+x+i;if(B.pa[p]!==1)continue;co[p]=G;trim[p]=1;B.lv[p]=j?3:5}}}}
 /* the outfit's sheet with its trim and emblem, the colours below the belt, and the head in the expressions a match needs */
 function kitOf(){const C2=num(rgb(r.gear.c2)),src=co.slice();if(CUT.includes(g)&&g!=='overalls')for(let p=W;p<82*W;p++)if(B.pa[p]&&src[p]!==S0&&!wear[p]&&B.b[p]<4&&N4.some(([a,b])=>{const q=p+b*W+a;return B.pa[q]>0&&B.pa[q]<3&&!wear[q]&&src[q]===S0}))co[p]=C2;
  for(const [e,x,d,sm,cc] of emblems(mk.marks,g,F,r.gear.c2)){const q=(sm?L.PXS:L.PXM)[e]||L.PXM[e]||PLUS[e];if(!q)continue;const X=CX+(x-240)/D[1]*32-q[0].length*1.05,Y=(1+d)*9-q.length*.55;for(let j=0;j<q.length*1.1;j++)for(let i=0;i<q[0].length*2.1;i++){const p=Math.round(Y+j)*W+Math.round(X+i);if((q[j/1.1|0]||'')[i/2.1|0]==='#'&&B.pa[p]===1&&cl(p))co[p]=num(rgb(cc))}}
  const mood=(x,es)=>{const z=Object.assign({},k,{x},es?{es}:{}),h=headOf(z,F);return face(raw,Object.assign({},r,{jaw:h.j.slice()}),z,h,F,skin,false).o},own=num(rgb(r.gear.c1)),bootC=lum(C2)<150&&C2!==S0?C2:num(rgb('#2c2c3a')),leg=g==='burlap'?own:trs||cut?(cut?dkt:tc):full?own:-1;
  return {F,build:Math.max(0,BUILDS.indexOf(r.build)),sheet:co,skin:S0,glove:GL??S0,cy:hd.cy,cx:GW/2,w:GW,h:GH,head:{own:hd.o,shout:mood('shout'),hurt:mood('shock','squint')},back:hair,worn:pack,behind:behind(),leg,boot:bootC,trim:C2,c1:own,skirt:LONG.includes(g)&&g!=='furcoat'||g==='waist'&&0?own:-1,open:cut||HANG.includes(g),key}}
 /* the back of the head: the same outline, all hair (or all skin) where the face would be */
 function behind(){const q=k.h==='bald'?ramp(S0):null,hc=q||ramp(num(rgb((L.HAIR[k.hc]||L.HAIR.black)[0]))),o=hd.o.slice(),sk=ramp(S0),bare=j=>{let n=0;for(let i=GW/2-9;i<GW/2+9;i++){const v=o[j*GW+i];if(v&&sk.some(s=>Math.abs(s[0]-v[0])+Math.abs(s[1]-v[1])+Math.abs(s[2]-v[2])<20))n++}return n>7};
  /* under a hat, the back of the head starts where the face does */
  let brim=0;if(r.hat){brim=Math.round(hd.cy)-22;for(let j=brim-1,gap=0;j>8&&gap<6;j--)if(bare(j)){brim=j;gap=0}else gap++}for(let j=0;j<GH;j++){let a=-1,z=-1;for(let i=0;i<GW;i++)if(o[j*GW+i]){if(a<0)a=i;z=i}if(a<0||j<brim||r.mask)continue;for(let i=a+1;i<z;i++){const u=(i-GW/2)/14;if(Math.abs(u)>1.15)continue;o[j*GW+i]=j>hd.cy-9?ramp(S0)[j>hd.cy-3?2:3]:(i*3+(j>>2))%7===0&&!q?hc[2]:hc[u>.45?2:u>-.1?3:4]}}return o}
 const folds=()=>{for(let p=0;p<n;p++)if(B.pa[p]===1&&cl(p)&&!trim[p]){const m=B.a[p]/ch,b=B.b[p],e=.25+Math.max(0,m+.34)*2.05+Math.max(0,m)*.35;if(m>-.75+Math.max(0,b-4)*.1)for(const [d,w] of[[.9,.2],[2,.26],[3.4,.26]])if(b>e+d&&b<e+d+w)B.lv[p]=Math.max(2,B.lv[p]-1)}};
 /* a long hem hangs straight across the legs */
 if(LONG.includes(g))for(let j=CHIN+40;j<H;j++){let a=-1;for(let i=1;i<W;i++){const p=j*W+i;if(B.pa[p]===1){if(a>=0&&i-a>1&&i-a<30)for(let x=a+1;x<i;x++){const q=j*W+x;B.pa[q]=1;co[q]=co[j*W+a];B.a[q]=(x-CX)/8.2;B.b[q]=B.b[p];B.lv[q]=3;B.ln[q]=0}a=i}else if(B.pa[p])a=-1}}
 if(g==='gown')skirt();
 prints();if(g==='studs'||g==='biker')metal();inked();
 const under=(u,b)=>{const d=(u-.46)/.36,y=2.3+.34*Math.sqrt(Math.max(0,1-d*d));return Math.abs(d)<1&&b>y&&b<y+.2};
 /* loose clothes hang: the muscles under them don't show, only the way they turn from the light */
 if(HANG.includes(g))for(let p=0;p<n;p++){if(B.pa[p]!==1||!cl(p)||B.b[p]<.7)continue;hf[p]=0;const a=B.a[p]/(F?1.62:1.85),b=B.b[p],h=Math.max(0,2.3-b)*.5;B.lv[p]=a>.8+h?2:a>.28+h?3:CHEST.includes(g)&&under(Math.abs(B.a[p]/ch),b)||g!=='toga'&&Math.abs(a+.55-(b-4)*.05)<.05&&b>3.4&&b<5.6?3:4;const x=p%W;if(x>0&&x<W-1&&B.pa[p-1]<3&&B.pa[p+1]<3)B.ln[p]=0}
 /* where the cloth stops, worked out on the body itself so the edges come out clean: u is how far out (1: the side of the chest), b how far down.
    0 skin, 1 cloth, 2 what's worn under dungarees */
 function cutOf(g,u,b,m){const bow=(w,y0,y1)=>b<y0?w:b>=y1?0:w*Math.sqrt(1-((b-y0)/(y1-y0))**2),arm=(w,y0,y1)=>b<y0?w:w+(1.2-w)*Math.min(1,(b-y0)/(y1-y0))**1.7;
  if(g==='singlet')return u>=bow(.27,.9,2.3)&&u<=arm(.5,1.1,2.7)?1:0;
  if(g==='tank'||g==='top')return u>=bow(F?.4:.38,.3,F?2:1.7)&&u<=arm(.66,.6,2.3)?1:0;
  if(g==='gown'){const d=(u-.4)/.42,y=2.15-.85*Math.sqrt(Math.max(0,1-d*d));return b>=y||u<.09&&b>2.05?1:0}
  if(g==='overalls'){if(b<1.9?u>.3&&u<.46:u<(b<3?.5:.5+.75*Math.min(1,(b-3)/1.2)**1.4))return 1;return r.under&&(b>2.2||u>=bow(.38,.3,1.8)&&u<=arm(.72,.6,2.3))?2:0}
  const e=.25+Math.max(0,m+.34)*2.05+Math.max(0,m)*.35;return m<-.34||b>e?1:0}
 function recut(g,p){const b=B.b[p],m=B.a[p]/ch,u=Math.abs(m),v=cutOf(g,u,b,m);if(g==='toga'||g==='gown')return b>6?1:v;if(g==='top'&&b>2.6)return null;return b>4.3?null:v}
 /* a full skirt: it stands out from the waist, and no leg shows through it */
 function skirt(){for(let j=CHIN+44;j<H;j++){let a=0,z=0;for(let i=1;i<W;i++)if(B.pa[j*W+i]===1){if(!a)a=i;z=i}if(!a)continue;const e=Math.round(Math.min(13,(j-CHIN-43)**1.05*.62)),x0=Math.max(1,a-e),x1=Math.min(W-2,z+e),C1_=num(rgb(r.gear.c1)),C2_=num(rgb(r.gear.c2));
   for(let i=x0;i<=x1;i++){const p=j*W+i,m=(i-CX+.5)/Math.max(1,(x1-x0)/2),u=Math.abs(m),d=(j-CHIN-43)/28;if(B.pa[p]>2)continue;B.pa[p]=1;B.lf[p]=m>0?1:0;B.a[p]=m*ch;hf[p]=0;B.ln[p]=0;ln[p]=0;const w=.1+d*.42,fold=Math.abs(((m*(9-d*2)+20)%2)-1);
    co[p]=u<w?C2_:C1_;B.lv[p]=u<w?((j-CHIN+Math.round(Math.abs(m)*9))%7===0?2:m>.16?3:4):m>.62?2:fold<.3?2:m>.3?3:m<-.5&&fold>.7?5:4;if(u>=w&&u<w+.07)B.lv[p]=1}}}
 /* a stray pixel takes the colour round it */
 function tidy(){for(let t=0;t<2;t++){const src=co.slice();for(let p=W;p<n-W;p++){if(src[p]<0)continue;let same=0;for(const [a,b] of N8)if(src[p+b*W+a]===src[p]&&++same>1)break;if(same>1)continue;same=0;const m={};let best=src[p],top=0;for(const [a,b] of N8){const q=p+b*W+a;if(src[q]<0||(B.pa[q]<3)!==(B.pa[p]<3))continue;if(src[q]===src[p])same++;const z=m[src[q]]=(m[src[q]]||0)+1;if(z>top){top=z;best=src[q]}}if(same<2&&top>=3)co[p]=best}}}

 /* below the belt: rounded hips, the crease where each thigh starts, running down to where the legs part, and the thighs themselves */
 function pelvis(p,x,y,m,b,u){if(B.ln[p]&&N8.some(([i,j])=>{const q=B.pa[p+j*W+i];return !q||q>2}))return;B.ln[p]=0;const y1=H-CHIN-6,X=Math.abs(x+.5),t=clamp((y1-y)/15,0,1.2),c=1.5+cx1*.78*t**1.25;
  let v=m>.8?2:m>.62?3:m>.52?3.5:m<-.93?3.5:4;if(Math.abs(X-c)<.8&&y<y1+1&&t<1)v=Math.max(2,v-(t>.75?.5:1));else if(X<c&&X>c-3&&t<.9&&m>0)v=Math.max(2,v-.5);
  if(X>c&&y>y1-9&&X<c+2+(y-y1+9)*.3)v=Math.max(2,v-.5);B.lv[p]=v|0;hf[p]=v%1?1:0}
 /* small parts of an outfit, straight on the figure (prints.js, OUT), and a high neck closed up to the collar */
 function outfit(){function b2(){const c=rgb(r.gear.c2);return c.join()===rgb(r.gear.c1).join()?mix(c,[14,10,22],.45):c}const OPEN=['cape','straps','battle','biker','vampire','jacket','studs','vest','robe','feather','furcoat','fur','braces','harness'],SL=HANG.concat('space','fridge','rash','jumpsuit','hero','skeleton','strait','plate','armor').filter(v=>!['toga','fur','apron','maid','doormat','waist','vampire'].includes(v)),under=r.under?rgb(r.under):b2(),f=LP.OUT[g],tw=P[0]==='turned',a=rgb(r.gear.c1),b=rgb(r.gear.c2),INK=[16,12,24],WH=[250,248,244],K={a,b,k:mix(a,INK,.62),lt:mix(a,WH,.22),dk:mix(a,INK,.32),gold:[246,196,60],mark:mk.marks.length,w:cx1,F,n:F?r.build==='woman'?7:8:{lean:8,athletic:9,big:11}[r.build]};
  for(let p=0;p<n;p++){const t=B.pa[p];if(!t)continue;const y=(p/W|0)-CHIN,x=p%W-(t===1?cxr(y):CX),s=B.lf[p]?1:-1,skin=co[p]===S0;
   if(f&&t!==2){let v=f(t===1?{t,x,y,u:tw?Math.abs(B.a[p])/ch:Math.abs(x+.5)/cx1,b:low_((y-3)/8.1),s,skin}:{t,x,y,v:B.b[p],r:B.a[p],s,skin},K);if(v===null){const y1=low_((y-3)/8.1),u1=tw?Math.abs(B.a[p])/ch:Math.abs(x+.5)/cx1;co[p]=F&&t===1&&g!=='corset'&&OPEN.includes(g)&&cutOf('top',u1,y1)?num(under):S0;ln[p]=0;if(g==='corset')continue}else if(v){co[p]=num(v);ln[p]=0}}
   if(CUT.includes(g)&&t===1&&!worn&&g!=='overalls'||SL.includes(g)&&t===1&&y<14&&Math.abs(x)>K.n+3/* no seam lines on the shoulder */)ln[p]=0;
   if(SL.includes(g)&&co[p]===S0&&(t===1&&B.b[p]<1&&Math.abs(p%W+.5-CX)>K.n+4||t===3&&B.b[p]<.3)){co[p]=C1;ln[p]=0}
   if(F&&t===1&&ln[p]&&HANG.includes(g)&&B.b[p]>2&&B.b[p]<4.3&&Math.abs(x)>3)ln[p]=0}}
 /* the chest and stomach, drawn to suit the build: rounded muscles in one soft step of shade, with one thin darker line under the chest.
    m: how far out (1: the side), b: how far down (about 8 rows to one) */
 function torso(){const tw=P[0]==='turned',bd=r.build,big=bd==='big'||bd==='bigwoman',fit=bd==='athletic'||bd==='strongwoman',pb=F?big?3.05:2.75:{lean:2.55,athletic:2.8,big:3}[bd],arm=q=>B.pa[q]>2;
  for(let p=W;p<n-W;p++){if(B.pa[p]!==1)continue;const y=(p/W|0)-CHIN,x=p%W-cxr(y),m=tw?B.a[p]/ch:(x+.5)/cx1,b=low_((y-3)/8.1),u=Math.abs(m);if(b<0)continue;if(b>6.35){pelvis(p,x,y,m,b,u);continue}
   const edge=N8.some(([i,j])=>{const q=B.pa[p+j*W+i];return !q||q>2});if(B.ln[p]&&edge)continue;B.ln[p]=0;
   const mid=x===0,near=(v,w)=>Math.abs(b-v)<w/2;
   /* the light: from the upper left, round the side. Half steps are a tone between two (hf) */
   const c=F?.46:.47,wd=F?.4:.47,d=(u-c)/wd,e=pb-(F?.62:.5)*d*d*(u>c?1.15:.6),rib=b>pb-.1,edge_=big&&rib?.62-.13*((b-4.3)/1.9)**2:rib?.5+.12*((b-4.7)/1.6)**2:.66-.1*Math.max(0,b-1.2)/(pb-1.2)+Math.max(0,2.3-b)*.42/* above the armpit the chest flows into the shoulder, with no side of its own */,t=m-edge_;
   let v=t>.36?2:t>.05?3:t>0?3.5:m<-.93&&b>2.3?3.5:4;
   if(b>1.6&&(arm(p-1)||arm(p-2)))v=Math.min(v,arm(p-1)?3:3.5);
   const dn=(k=1)=>{v=Math.max(2,v-k)},soft=()=>dn(.5);
   if(!big&&u>.14&&u<.54&&near(.62-u*.45,.13))soft();
   /* the chest: each side a rounded mass, lit at the top, turning into shade along its lower edge */
   if(Math.abs(d)<1&&b>1.4){const g=1-d*d;
    if(b>=e&&b<e+.14)v=Math.min(v,Math.abs(d)<.62?2.5:3);else if(b>=e&&b<e+.14+.42*g)dn(b<e+.14+.2*g?1:.5);else if(b<e&&b>e-(F?.5:.42)*g&&(m>0?u:-u)>(m>0?c-.1:-c+.02))soft()}
   if(mid&&b>(F?1.7:1.35)&&b<pb-.1)dn(F?2:1);else if(x===1&&!tw&&b>1.6&&b<pb&&!F)soft();
   if(!big||!F){const h=((m+.45)/.26)**2+((b-(F?1.95:1.65))/.42)**2;if(h<1&&v===4)v=4.5}
   if(big){/* a round stomach: lit at the front, shaded underneath, resting on the belt */
    const q=5.95-.7*u*u;if(near(q,.14)&&u>.1&&u<.84)dn();else if(b>q&&b<6.3)soft();else if(b>q-.4&&m>.05)soft();
    if(near(4.2+u*.3,.13)&&u>.8&&u<.97)dn();if((x===0||x===-1)&&near(5.1,.25))v=2;if(((m+.3)/.24)**2+((b-4.35)/.5)**2<1&&v===4)v=4.5}
   else{const ab=fit||!F,H=fit?[3.55,4.15,4.75,5.35]:[3.55,4.25,4.95],w=(F?.32:.4)-Math.max(0,b-4.2)*.03;
    if(b>pb+.4&&b<5.1){if(mid)dn(ab?1:.5);
     if(ab)for(let i=1;i<H.length;i++){/* each row of blocks: a shaded lower edge that rises towards the side */const z=H[i]-u*(.3+i*.12)-b;if(u>.05&&u<w*(i===H.length-1?.8:1)){if(z>=0&&z<.13)dn();else if(z>=.13&&z<.27&&m>0||z>=.13&&z<.25&&u>w*.6)soft()}}
     if(ab&&u>=w&&u<w+.05&&b<4.75)soft()}
    if(fit&&u>.68&&u<.92)for(const h of[3.2,3.75,4.3])if(near(h-(u-.68)*1.2,.14))soft();
    if(!F&&b>5.1&&b<6.2){const z=u-(.76-(b-5.1)*.4);if(Math.abs(z)<.035)dn(m>0?.5:.5)}
    if(x===0&&near(5.45,.25))v=2}
   B.lv[p]=v|0;hf[p]=v%1?1:0}
  if(B.dim)for(const [p,v] of B.dim)if(B.pa[p]>0&&B.pa[p]<5&&!B.ln[p]){if(v>4){if(B.lv[p]===4)hf[p]=1}else if(v<=B.lv[p]){B.lv[p]=v;hf[p]=0}}}
 /* the pattern, on the plain cloth of the outfit's main colour */
 /* rows of studs on a studded jacket's shoulders, sleeves and front; a biker jacket's slanted zips, zipped cuffs and snaps */
 function metal(){if(kit)return;const sk=p=>co[p]===S0||co[p]<0,cl=(x,y)=>{const p=y*W+x;return x>=0&&x<W&&y>=0&&y<n/W&&(B.pa[p]===1||B.pa[p]===3||B.pa[p]===4)&&!sk(p)},put=(x,y,c)=>{const p=y*W+x;co[p]=num(c);ln[p]=0},I=[244,246,252],D=[92,98,116],K=[14,12,20];
  if(g==='studs')for(let y=2;y<n/W-2;y+=4)for(let x=(y>>2&1)*2+1;x<W-2;x+=4){const p=y*W+x;if(![[0,0],[1,0],[0,1],[1,1],[2,0],[-1,1]].every(([i,j])=>cl(x+i,y+j)))continue;const t=B.pa[p];if(co[p]!==num(rgb(r.gear.c1))||t===1&&B.b[p]>1.7&&(B.b[p]<5.2||B.b[p]>6.1)||t===3&&B.b[p]>.62||t===4&&B.b[p]<.7)continue;put(x,y,I);put(x+1,y,[186,192,206]);put(x,y+1,[160,166,184]);put(x+1,y+1,D)}
  if(g==='biker'){for(const s of[-1,1]){/* front zip, along the open edge */for(let y=0;y<n/W;y++){let e=-1;for(let x=CX|0;x>0&&x<W-1;x+=s){const p=y*W+x;if(B.pa[p]!==1)break;if(!sk(p)){e=x;break}}if(e<0||e===(CX|0)||B.b[y*W+e]<2.2||B.b[y*W+e]>6.3)continue;put(e,y,y&1?I:D);put(e+s,y,K)}
    /* pocket zip and chest zip */const z=(x0,y0,l,k)=>{for(let i=0;i<l;i++){const x=Math.round(CX+s*(x0+i)),y=Math.round(y0-i*k);if(!cl(x,y)||!cl(x,y+1))continue;put(x,y,i&1?D:I);put(x,y+1,K)}},yb=v=>{for(let y=0;y<n/W;y++){const p=y*W+Math.round(CX+s*ch*3);if(B.pa[p]===1&&B.b[p]>=v)return y}return 0},o=F?9:15;
    z(o,yb(4.6)||0,F?8:11,.5)}
   for(let p=0;p<n;p++)if(B.pa[p]===4&&!sk(p)&&B.b[p]>.34&&Math.abs(B.a[p])<.09){co[p]=num((p/W|0)&1?I:D);ln[p]=0}}}
 function prints(){if(!print)return;const f=LP.PRINT[print],a=rgb(r.gear.c1),b0=rgb(r.gear.c2),same=r.gear.c1===r.gear.c2,b=same?mix(a,lum(num(a))>150?[20,14,30]:[255,255,255],.3):b0,q={a,b,k:mix(a,[14,10,22],.72),h:mix(a,[255,255,255],.35)},A=num(a),B2=num(b0),fur=print==='fur'?Object.assign({},q,{a:b0}):null;
  for(let p=0;p<n;p++){const t=B.pa[p];if(!t||t===5&&g!=='gown')continue;const net=print==='net';if(fur&&t<3&&co[p]!==S0&&co[p]!==A&&!(r.under&&co[p]===num(rgb(r.under))))co[p]=B2;if(net?co[p]<0||t<3&&B.b[p]>6.35:co[p]!==A&&!(fur&&co[p]===B2))continue;if(!full&&!net&&t<3&&B.b[p]>6.35)continue;if(print==='poncho'&&t===4)continue;
   let x=p%W-CX,y=(p/W|0)-CHIN;if(kit){if(t<3){x=Math.floor(B.a[p]*8.2);y=Math.round((B.b[p]+.3)*8.1)}else{x=Math.floor((p%W%24)/1.5);y=Math.floor(((p/W|0)-84)/1.1)+(t===4?20:0)}}
   const v=f(x,y,fur&&co[p]===B2?fur:q);if(v)co[p]=num(v.map(Math.round))}}
 /* tattoos: dark ink in the skin of one arm */
 function inked(){if(!ink_)return;const lf=ink_>0?1:0,I=num([34,46,66]),T=LP.TRIBAL;for(const t of[3,4]){let sx=0,sy=0,c=0;for(let p=0;p<n;p++)if(B.pa[p]===t&&B.lf[p]===lf){sx+=p%W;sy+=p/W|0;c++}if(c<30)continue;
   if(t===3){const X=Math.round(sx/c-T[0].length/2),Y=Math.round(sy/c-T.length/2);T.forEach((l,j)=>[...l].forEach((h,i)=>{const p=(Y+j)*W+X+(lf?i:l.length-1-i);if(h==='#'&&(B.pa[p]===3||B.pa[p]===1&&B.b[p]<2)&&co[p]===S0)co[p]=I}))}
   else for(let p=0;p<n;p++)if(B.pa[p]===4&&B.lf[p]===lf&&co[p]===S0){const b=B.b[p];if(b>.3&&b<.4||b>.48&&b<.54||b>.4&&b<=.48&&(p%W+(p/W|0))%3===0)co[p]=I}}}
 if(g==='toga')folds();
 const shiny=lum(S0)>140;
 const paintBody=want=>{for(let j=0,p=0;j<H;j++)for(let i=0;i<W;i++,p++){if(!B.pa[p]||!want(p))continue;const R=ramp(co[p]);let v=B.lv[p],q;const on=(a,b)=>{const x=i+a,y=j+b;return y>=H||x<0||x>=W||y<0||B.pa[y*W+x]>0};
   if(B.ln[p])q=B.pa[p]===1&&co[p]===S0&&B.b[p]<3?R[2]:mix(R[0],R[1],.35);else if(ln[p]&&!crisp)q=R[1];else{q=v===5&&co[p]===S0&&shiny?mix(R[4],R[5],B.pa[p]<3?.38:.6):hf[p]&&v<5?mix(R[v],R[v+1],v===4?.3:.5):R[v];if(crisp&&B.pa[p]===1&&co[p]===C1&&N4.some(([a,b])=>{const z=p+b*W+a;return B.pa[z]===1&&co[z]!==C1}))q=R[1];else if(cl(p)&&!trim[p]&&N4.some(([a,b])=>{const x=i+a,y=j+b,z=y*W+x;return x>=0&&y>=0&&x<W&&y<H&&B.pa[z]&&(B.pa[z]<3)===(B.pa[p]<3)&&!cl(z)&&B.pa[z]!==5}))q=R[Math.max(1,v-2)]}
   if(!on(-1,0)||!on(1,0)||!on(0,-1)||!on(0,1))q=mix(R[0],[10,4,18],.4);else if(i>CX&&!on(2,0))q=mix(q.map(z=>Math.min(255,z*1.2)),key,.6);
   set(i,j+dy,q,B.pa[p]>2?2:1)}};
 const lifted=p=>B.pa[p]>3&&(P[0]!=='down'&&P[0]!=='turned')&&(B.lf[p]||['cross','hips','guard','flex','pray','claw','strum'].includes(P[0]));
 paintBody(()=>true);
 /* the emblem, straight on the chest */
 for(const [e,x,d,sm,cc] of emblems(mk.marks,g,F,r.gear.c2)){const q=(sm?L.PXS:L.PXM)[e]||L.PXM[e]||PLUS[e];if(!q)continue;const X=Math.round(cxr(20)+(x-240)/kx*8.2-q[0].length/2),yy=Math.round(CHIN+3+d*8.1-q.length/2),R=ramp(num(rgb(cc)));if(pat||g==='armor'){const E=ramp(num(rgb(r.gear.c1)))[inky(cc)?5:0]/* a dark emblem gets a light edge */,h=(i,j)=>(q[j]||'')[i]==='#';for(let j=-1;j<=q.length;j++)for(let i=-1;i<=q[0].length;i++){const p=(yy+j)*W+X+i;if(B.pa[p]===1&&cl(p)&&(N8.some(([a,b])=>h(i+a,j+b))))set(X+i,yy+j+dy,E)}}q.forEach((l,j)=>[...l].forEach((h,i)=>{if(h!=='#')return;const p=(yy+j)*W+X+i;if(B.pa[p]===1&&cl(p))set(X+i,yy+j+dy,R[clamp(B.lv[p],2,5)])}))}
 /* a costume with a shape of its own: drawn as looks.js has it, lit, with the arms back in front */
 if(stiff){const f=L.figure(Object.assign({},r,{pose:'down',only:1,gear:Object.assign({},G0,{neck:null,chain:null})})),d=await raster(f.body,480,640),Q=new Array(n).fill(null);for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const q=block(d,480,640,i*6,j*6,6,6,.5);if(q.c<0&&!q.ink)continue;const y=j+CHIN-48+dy,x=i+8;if(y<H)Q[y*W+x]=q.ink?[16,10,22]:light(un(q.c),1.1-Math.max(0,(i-30)/50)*.35)}
  for(let p=0;p<n;p++)if(Q[p]&&(p/W|0)===GH-1+CHIN-48+dy)Q[p]=[16,10,22];
  Q.forEach((v,p)=>{if(v)set(p%W,p/W|0,v,1)});paintBody(p=>B.pa[p]>2)}
 /* what's round the neck, over the clothes and under the chin */
 {const y=CHIN+(k.o==='chin'?4:0),in_=(i,j)=>i>=0&&j>=0&&i<W&&j<H,q={F,cx:CX,y,n:F?(r.build==='woman'?7:8):{lean:8,athletic:9,big:11}[r.build],main:rgb(r.gear.c1),col:rgb(r.gear.c2),any:(i,j,v)=>{if(in_(i,j))set(i,j+dy,v,1)},set:(i,j,v)=>{const t=in_(i,j)&&B.pa[j*W+i];if(t===1||t===2)set(i,j+dy,v.map(z=>z*(i>CX+5?.88:1)),1)}};
  if(LP.COLLAR[g])LP.COLLAR[g](q);if(nk)LP.neck(nk,q)}
 /* where the jaw meets the neck the line between them is skin in shadow, not black */
 const jaw=ramp(S0),jl=mix(jaw[0],jaw[1],.55);hd.o.forEach((v,p)=>{if(!v)return;const x=p%GW+8,y=(p/GW|0)+oy,u=out[y*WW+x],q=hd.jaw[p]&&u&&own[(y+1)*WW+x]===1;set(x,y,q?jl:v,3)});
 hd.air.forEach(([i,j,v])=>set(i+8,j+oy,v,3));
 /* a raised arm comes in front of the head; what it holds goes behind the hand */
 const cen=lf=>{let x=0,y=0,q=0;for(let p=0;p<n;p++)if(B.pa[p]===5&&B.lf[p]===lf){x+=p%W;y+=p/W|0;q++}return q?[x/q,y/q]:null};
 let side=0;for(const h of hold){const at=cen(1);if(!at)continue;if(h.k==='cash')at[0]-=r.build==='big'?7:2;const d=await raster(L.svg(`<defs>${hold.defs||''}</defs>${h.svg}`),780,860,[390-Math.round(h.x),560-Math.round(h.y)]);for(let j=-93;j<50;j++)for(let i=-65;i<65;i++){if(!d[(561+j*6)*780+391+i*6]&&!d[(564+j*6)*780+394+i*6])continue;const q=block(d,780,860,390+i*6,560+j*6,6,6,.45);if(q.c<0&&!q.ink)continue;if(j+at[1]+dy>0)side=Math.max(side,Math.round(at[0])+i-W+2);const x=Math.round(at[0])+i,y=Math.round(at[1])+j+dy-(-1);set(x,y,q.ink?[16,10,22]:light(un(q.c),q.c===INKN?1:1.02),3)}}
 if(k.o==='stop'){/* its lettering, a pixel to a pixel */let a=WW,z=0,t=H,b=0;const red=v=>v&&v[0]>170&&v[1]<90&&v[2]<90,at=cen(1);for(let j=0;j<(at?at[1]+dy-8:0);j++)for(let i=0;i<WW;i++)if(own[j*WW+i]===3&&red(out[j*WW+i])&&i>at[0]-14){a=Math.min(a,i);z=Math.max(z,i);t=Math.min(t,j);b=Math.max(b,j)}
  const x0=Math.round((a+z)/2)-7,y0=Math.round((t+b)/2)-3;if(z>a)for(let j=-1;j<8;j++)for(let i=-2;i<18;i++){const q=(y0+j)*WW+x0+i;if(x0+i>=a&&x0+i<=z&&out[q]&&out[q][1]>90)out[q]=[222,52,42]}
  if(z>a)['###.###.###.###','#....#..#.#.#.#','###..#..#.#.###','..#..#..#.#.#..','..#..#..#.#.#..','###..#..###.#..'].forEach((l,j)=>[...l].forEach((h,i)=>{if(h==='#')set(x0+i,y0+j,[255,255,255],3)}))}
 const bare=out.slice(),uo=own.slice();/* the prop, as it is without the hand */
 if(P[0]!=='down'&&P[0]!=='turned')paintBody(lifted);
 /* round a prop: the drawn grip */
 const held=hold_,Hk=HK,half=c=>{c.l=mix(c.s,c.h,.45);c.m=mix(c.s,c.d,.5)};
 if(Hk){for(const lf of BOTH.includes(P[0])||P[0]==='strum'?[1,0]:[1]){const at=cen(lf);if(!at)continue;const bot=(()=>{let y=0;for(let p=0;p<n;p++)if(B.pa[p]===5&&B.lf[p]===lf)y=Math.max(y,p/W|0);return y})(),hn=handAt(lf,at[0],bot);if(!hn)continue;const {M0,wd,X,y0}=hn;
   for(let p=0;p<n;p++)if(B.pa[p]===5&&B.lf[p]===lf&&own[((p/W|0)+dy)*WW+p%W]===2){const q=((p/W|0)+dy)*WW+p%W;if(held&&((p/W|0)>bot-4||P[0]==='strum'&&!lf))continue;if(uo[q]===3){out[q]=bare[q];own[q]=3;continue}out[q]=null;own[q]=0;const j=(q/WW|0)-oy,i=q%WW-8;if(j>=0&&j<GH&&i>=0&&i<GW){const v=hd.o[j*GW+i]||bk.o[j*GW+i];if(v)out[q]=v}}
   const R=ramp(GL!==null?GL:['fursuit','mummy'].includes(g)?num(rgb(r.gear.c1)):S0),cv=lf?{h:R[5],s:R[4],d:R[2],k:R[0]}:{h:R[3],s:R[4],d:R[5],k:R[0]},v=(i,j)=>{const q=(M0[j]||'')[i];return q&&q!=='.'?q:0},T=round(v);half(cv);
   for(let j=-1;j<M0.length;j++)for(let i=-1;i<=wd;i++){const q=v(i,j),x=X(i);if(q)set(x,y0+j+dy,cv[T(i,j)]||cv.s,3);else if(v(i-1,j)||v(i+1,j)||v(i,j+1)||v(i,j-1))set(x,y0+j+dy,mix(R[0],[10,4,18],.4),3)}}}
 if(HH){const R=ramp(GL!==null?GL:['fursuit','mummy'].includes(g)?num(rgb(r.gear.c1)):S0),cv={h:R[5],s:R[4],d:R[3],k:mix(R[0],[10,4,18],.3)};const M=new Map(HH.map(([i,j,v])=>[j*999+i,v])),T=round((i,j)=>M.get(j*999+i)||0);half(cv);HH.forEach(([i,j])=>set(i,j+dy,cv[T(i,j)],3))}
 if(B.palms){const M0=L.HAND.pray[3].filter((_,j)=>!L.HAND.pray[2].includes(j)),R=ramp(S0);for(const s of[1,-1]){const cv=s>0?{h:R[4],s:R[3],d:R[2],k:R[0]}:{h:R[5],s:R[4],d:R[3],k:R[0]},v=(i,j)=>{const q=(M0[j]||'')[i];return q&&q!=='.'?q:0},T=round(v);half(cv);for(let j=-1;j<=M0.length;j++)for(let i=0;i<=M0[0].length;i++){const q=v(i,j),x=s>0?CX+i:CX-1-i,y=B.palms+4-M0.length+j+dy;if(q)set(x,y,s>0&&i===0?R[1]:cv[T(i,j)],3);else if(v(i-1,j)||v(i,j+1)||v(i,j-1))set(x,y,mix(R[0],[10,4,18],.4),3)}}}
 /* an elbow past the edge of the maps: the same light, in the cloth or skin just inside the edge, and everyone steps aside for it */
 if(B.over&&B.over.length){const O=new Set(B.over.map(([x,y])=>y*WW+x)),on=(x,y)=>x<W?B.pa[y*W+x]>0:O.has(y*WW+x);
  for(const [x,y,[,nx,ny]] of B.over){const q=y*W+2*W-1-x,R=ramp(B.pa[q]>2?co[q]:S0),v=nx*-.5+ny*-.42+Math.sqrt(Math.max(0,1-nx*nx-ny*ny))*.74;let c=v>.55?R[4]:v>.4?mix(R[3],R[4],.5):v>.1?R[3]:R[2];
   if(!on(x+1,y)||!on(x-1,y)||!on(x,y-1)||!on(x,y+1))c=mix(R[0],[10,4,18],.4);else if(!on(x+2,y))c=mix(c.map(z=>Math.min(255,z*1.2)),key,.6);side=Math.max(side,x-W+1);set(x,y+dy,c,2)}}
 stamps();
 function stamps(){const at0=(rows,x,y,pal)=>rows.forEach((l,j)=>[...l].forEach((h,i)=>{if(pal[h])set(x+i,y+j+dy,pal[h],3)}));
  if(g==='minis'){/* somebody is looking out from between the buttons, twice */const R=ramp(S0),K=[10,4,18],f=['...kkkkkkkkkkk...','..khhhhhhhhhhhk..','.kkhhhhhhhhhhhkk.','.kkhssssssssdhkk.','.kksskksssskkdkk.','.kkswkwssswkwdkk.','.kkswkwssswkwdkk.','.kksssssdssssdkk.','.kksssssssssddkk.','kffkffksssdkffkff','kffkffkdssdkffkff','kffkffkddddkffkff','.kk.kk.kkkk.kk.kk'];
   [[73,[34,28,40]],[91,[206,92,32]]].forEach(([y,h])=>at0(f,CX-8,y,{k:K,h,s:R[4],d:R[3],w:[246,240,232],f:R[4]}))}
  if(g==='toon')for(const s of[-1,1])at0(['.ww.','wwws','wwws','wwws','wwws','.ss.'],CX+(s<0?-10:6),CHIN+44,{w:[250,248,244],s:[198,196,214]});
  if(g==='space'){/* a control box on the chest with its two hoses, and a mission patch */const q=rgb(r.gear.c2),K=[16,12,24];for(const s of[-1,1])for(let j=0;j<8;j++){const x=CX+(s<0?-1:0)+s*(9-(j>3?j-3:0)),y=CHIN+9+j;set(x,y+dy,K,3);set(x+s,y+dy,q,3);set(x+2*s,y+dy,K,3)}
   at0(['kkkkkkkkkkkkkk','khhhhhhhhhhhsk','khrrhbbhggghsk','khrrhbbhgghhsk','khhhhhhhhhhhsk','khddddddhwwhsk','khdddddohwwhsk','ksssssssssssdk','kkkkkkkkkkkkkk'],CX-7,CHIN+15,{k:K,h:[222,226,238],s:[160,166,186],d:[44,50,74],o:[110,240,150],r:[226,56,48],b:[54,118,230],g:[242,186,50],w:[250,250,252]});
   at0(['.kkkk.','kbbbbk','kbwbyk','kbbwbk','.kkkk.'],CX+9,CHIN+27,{k:K,b:[32,70,170],w:[255,255,255],y:[250,200,60]})}
  if(g==='waist')[[0,0],[1,1],[2,2],[3,2],[4,2],[5,1],[6,0]].forEach(([i,j])=>set(CX-9+i,CHIN+44+j+dy,[246,196,60],3))}
 /* to a picture */
 /* a tall one still reaches the bottom: the thighs carry on, each lit as one leg, and a hand cut off at the fingers gets its fingertips */
 if(dy<0){const y0=(H-1)*W,leg=!LONG.includes(g)&&!stiff,run=[];if(leg)for(let i=0;i<W;i++)if(B.pa[y0+i]&&B.pa[y0+i]<3){if(run.length&&run[run.length-1][1]===i-1)run[run.length-1][1]=i;else run.push([i,i])}if(run.length===1)run.splice(0,1,[run[0][0],CX-1],[CX,run[0][1]]);/* thighs that touch are still two */
  const tips=r.build==='big'?2:0,next=[];
  for(let e=-1;e<-dy;e++){const j=H+dy+e;for(let i=0;i<WW;i++){const last=out[(H+dy-1)*WW+i];let v=last;if(i<W&&own[(H+dy-1)*WW+i]%3){const p=y0+i,t=B.pa[p];
    if(t>3){const R=ramp(co[p]);v=e<Math.max(tips,0)?last:e===tips?mix(R[0],[10,4,18],.4):null}
    else if(t&&run.length>1&&run.length<4){const z=run.find(q=>i>=q[0]&&i<=q[1]),R=ramp(co[p]),m=(i-CX+.5)/Math.max(1,cx1),inner=z[1]<CX?z[1]-i:i-z[0],outer=Math.min(i-z[0],z[1]-i);
     if(outer>1||z[1]<CX&&outer===1){const w=m>.8?2:m>.62?3:m>.52?3.5:m<-.93?3.5:4,s=Math.max(2,w-(inner<7-e*.5?.5:0));v=s%1?mix(R[s|0],R[(s|0)+1],.5):R[s]}}}
   next[(e+1)*WW+i]=v}}next.forEach((v,q)=>{out[(H+dy-1)*WW+q]=v})}
 const im=new ImageData(WW,H);side=Math.min(side,8);/* a wide prop: everyone steps aside for it */
 for(let p=0;p<WW*H;p++)if(out[p]){im.data[p*4]=out[p][0];im.data[p*4+1]=out[p][1];im.data[p*4+2]=out[p][2];im.data[p*4+3]=255}
 let s=document.createElement('canvas');s.width=W;s.height=H;s.getContext('2d').putImageData(im,-side,0);
 if(k.o==='lean'){const e=document.createElement('canvas');e.width=W;e.height=H;const x=e.getContext('2d');for(let j=0;j<H;j++)x.drawImage(s,0,j,W,1,Math.round((H-j)*.17)-9,j,W,1);s=e}
 const z=document.createElement('canvas');z.width=W*U;z.height=H*U;const x=z.getContext('2d');x.imageSmoothingEnabled=false;
 if(k.n==='twin'){x.filter='brightness(.66)';x.save();x.translate(480,0);x.scale(-1,1);x.drawImage(s,0,0,W,H,120,-10,480,640);x.drawImage(s,0,H-3,W,3,120,622,480,18);x.restore();x.filter='none';x.drawImage(s,0,0,W,H,35,0,480,640)}else x.drawImage(s,0,0,480,640);
 return new Promise((ok,no)=>z.toBlob(b=>b?ok(URL.createObjectURL(b)):no(new Error('look')),'image/png'))}
/* where an emblem sits, as [how far down the chest, sideways], for the outfits whose neckline, pocket, lapel or skirt is in the way of looks.js's place for it */
const SPOT={M:{hoodie:[2.75],straps:[2.95],gown:[3.2],gi:[2.45,332],armor:[2.85],overalls:[3.2]},F:{hoodie:[2.75],straps:[2.95],gown:[3.35],gi:[2.4,312],armor:[2.85],overalls:[3.2],top:[3.45],tank:[3.5]}};
const inky=h=>{const [a,b,c]=rgb(h);return a*.3+b*.59+c*.11<70};
/* one emblem a figure: what is worn under the outfit (a woman's top) has none of its own. [emblem, x, how far down, small, colour] */
function emblems(l,g,F,C2){const u=m=>F&&m[2]===450&&m[3]===.62,top=l.filter(m=>!u(m)),s=(SPOT[F?'F':'M'][g]||[]);
 return (top.length?top:['top','tank'].includes(g)?l:[]).slice(0,1).map(([e,x,y,z,cc])=>{if(g==='gown')cc=C2;if(g==='straps'&&inky(C2))cc='#eceaf0';return [e,s[1]||x,s[0]||(y<455?.3+(y-300)/86:2.1+(y-455)/37.3),z<=.55&&g!=='armor',cc]})}
/* emblems looks.js has only as shapes */
const PLUS={cross:['....##....','....##....','....##....','.########.','.########.','....##....','....##....','....##....','....##....','....##....','....##....'],star:['....##....','....##....','...####...','##########','.########.','..######..','..######..','.###..###.','.#......#.'],heart:['.##....##.','####..####','##########','##########','.########.','..######..','...####...','....##....']};
})();
