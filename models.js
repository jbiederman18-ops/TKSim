/* ===================== THE FIGURES =====================
   Every pixel look (Battle for Meatopia's cast, created wrestlers, prospects) as a modelled figure: modelDraw(w, look) gives a card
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
const POSE={down:['down'],crossed:['cross'],turned:['turned'],chin:['down'],hips:['hips'],fists:['guard'],flex1:['flex1'],flex:['flex'],pray:['pray'],point:['fist','point'],fist:['fist'],rock:['fist','rock'],peace:['fist','peace'],wave:['fist','open'],thumb:['fan','thumb'],ear:['head'],salute:['head'],
 mic:['horn'],trumpet:['horn'],megaphone:['horn'],broom:['pole'],sign:['pole'],crozier:['pole'],stop:['pole'],bat:['pole'],kendo:['pole'],guitar:['strum'],claws:['claw','claw']};
/* loose clothes: these go on the second row of a build */
const LOOSE=['jacket','studs','biker','robe','furcoat','feather','suit','tux','trench','minis','hoodie','puffer','general','poncho','burlap','varsity','track','strait','vampire','gi','knit','fursuit','plate','armor'];
/* costumes with a shape of their own, set over the body */
const STIFF=['barrel','cereal','fridge','blocks','doormat','shell'];
const SUIT=['suit','tux','trench','minis'],HANG=['suit','tux','trench','minis','robe','jacket','hoodie','puffer','poncho','burlap','varsity','track','general','knit','tee','shirt','jersey','apron','toga','gi','ref','waist','vampire','maid','turtle','furcoat','feather','fursuit','fur','doormat'];
/* below the belt: the outfits that go all the way down (F), and trousers (T); the rest wear trunks */
const FULL=['singlet','robe','furcoat','feather','suit','tux','trench','minis','jumpsuit','overalls','toga','fursuit','skeleton','mummy','hero','apron','maid','burlap','poncho','plate','armor','gi','oneshoulder','strait','fur'],TROUSERS=['tee','cutoff','shirt','hoodie','turtle','knit','jersey','varsity','track','puffer','waist','vampire','ref','jacket','studs','biker','vest','battle','general','cape','rash','tank','barrel','cereal','fridge','blocks','doormat','braces'];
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
function headOf(k,F){const j=(F?JF:JM)[k.j]||(F?JF:JM).normal,w={big:1.10,strong:1.04,lean:.94}[k.b]||1,e=EYE[k.es]||EYE.normal,x=new Set(),dt=k.dt;
 if(dt==='rosy')x.add('apple');if(dt==='folds'||dt==='lines')x.add('folds');if(dt==='lines')x.add('lines');if(k.j==='jowly')x.add('jowl');if(['deep','heavy','droop'].includes(k.es))x.add('bags');if(dt==='gaunt'||!F&&k.b==='lean'&&['long','narrow','point'].includes(k.j))x.add('hollow');if(['grin','laugh','smile'].includes(k.x)&&['round','lantern','normal'].includes(k.j))x.add('dimple');if(k.j==='square'||k.j==='lantern'&&!F)x.add('cleft');
 let n=NOSE[k.ns]||(F?'soft':'mid');if(k.ns==='wedge')n={long:'long',point:'point',narrow:'up',round:'small',heart:'up'}[k.j]||'straight';if(k.ns==='red'&&k.b!=='big'&&['narrow','long','point','normal'].includes(k.j))n='broad';if(k.fp==='mouse'||k.fp==='catface')n='cat';if(k.fp==='dog')n='dog';
 return {sx:j[4]*w,st:j[5]*(1+(w-1)*.6),sy:j[6],j:j.slice(0,4),e:[e[0]-(k.x==='sweet'?0:0),e[1],F?2:e[2]],lid:e[3],cat:k.es==='cat',b:F?Math.min(2,BROW[k.eb]):BROW[k.eb],n,m:({grin:6,laugh:6,shout:6,crazy:7,snarl:6,pout:4}[k.x]||5)+(k.b==='big'&&!F?1:0)-(F?1:0),x,ear:k.k?0:F?0:({round:0,long:2,narrow:2,jowly:2}[k.j]??1)}}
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
 const get=s=>s?keep(s+[c.st,c.sx,c.sy],async()=>Int32Array.from(await L.layer(s,x,warp),v=>v===null?-1:v)):new Int32Array(GW*GH).fill(-1);return {up,B:await get(f.back),G:await get(f.head)}}
function light(o,li){const g=(o[0]+o[1]+o[2])/3,v=o.map(q=>clamp(g+(q-g)*1.10,0,255)*li);return li<1?mix(v,[30,14,60],.10):v}
/* ---------- the face ---------- */
function face(raw,r,k,c,F,skin0,back){const {up}=raw,n0=GW*GH,G=(back?raw.B:raw.G).slice(),C=39.5,at=(i,j)=>j*GW+i,R=ramp(num(rgb(skin0))),sy=c.sy,Y=y=>up+(48+(y-48)*sy)/6,sk=new Set([...L.SKINS[r.skin].slice(0,3).map(h=>num(rgb(h))),MARKN]),S0=num(rgb(L.SKINS[r.skin][0])),x=k.x,f=r.beard?r.beard.k:'none',mask=!!r.mask;
 const [jw,ch,by,ck]=c.j,cy=Y(by),cw=y=>{const z=clamp((y-90)/130,0,1);return c.st+(c.sx-c.st)*z*z*(3-2*z)};
 let skin=new Uint8Array(n0),ink=new Uint8Array(n0),oth=new Uint8Array(n0);const sort=()=>{for(let p=0;p<n0;p++){const v=G[p];skin[p]=sk.has(v)?1:0;ink[p]=v===INKN?1:0;oth[p]=v>=0&&!skin[p]&&!ink[p]?1:0}};sort();
 const row=y=>Math.round(y);let nod=k.o==='chin'?2:0,ey=row(Y(F?158:152))+nod,ny=row(Y(198))+nod,my0=(r.beard&&{}[f])||0;
 if(!back&&['goatee','vandyke'].includes(f)){const q=G.slice();for(let j=0,p=0;j<GH;j++)for(let i=0;i<GW;i++,p++)if(G[p]>=0&&!skin[p]&&Math.abs(i-C)<11*c.sx&&j>=Y(198))q[p]=j<cy-1?S0:-1;for(let j=0;j<GH-2;j++)for(let i=0;i<GW;i++){const p=at(i,j+2);if(G[p]>=0&&!skin[p]&&Math.abs(i-C)<11*c.sx&&j+2>=Y(198))q[at(i,j)]=G[p]}G.set(q);sort()}
 const near0=grow(oth,N8);let near=near0;{/* the drawing's own lines on bare skin go: this file draws the face */const hole=new Uint8Array(n0);for(let p=0;p<n0;p++)hole[p]=ink[p]&&!near[p]?1:0;let g=skin.slice();for(let t=0;t<4;t++){const q=grow(g,N8);for(let p=0;p<n0;p++)g[p]=q[p]&&(skin[p]||hole[p])?1:0}for(let j=0,p=0;j<GH;j++)for(let i=0;i<GW;i++,p++)if(!mask&&hole[p]&&g[p]&&j>Y(128))skin[p]=1}
 const long=['none','stubble','heavy','goatee','vandyke'].includes(f)||!r.beard,mr=({walrus:40,horse:41,stache:40,handlebar:40})[f]||39;
 let my=long?row(ny+Math.max(4,(cy-ny)*.44)):row(Y((mr-3)*6+2));if(c.n==='snout')my=Math.max(my,ny+5);if(!long)my=Math.max(my,ny+3);
 /* its outline, the same on both sides */
 const sd=curve([48,78,108,144,186,by-54,by-27,by-10],[48,68,73,ck,ck-2,jw+(ck-jw)*.35,jw*.74+ch*.26,ch]),hw=new Float64Array(GH);for(let j=0;j<GH;j++){const s=48+((j-up)*6-48)/sy;if(s>=48&&s<=by-10)hw[j]=sd(s)*cw(s)/6;else if(s>by-10&&s<=by)hw[j]=ch*cw(s)/6*Math.sqrt(Math.max(0,1-((s-by+10)/13)**2))}
 const inn=(i,j)=>Math.abs(i-C)<=Math.round(hw[j]),ears=new Uint8Array(n0);
 if(!back){const y0=Y(126),no=grow(oth,N4);for(let j=0,p=0;j<GH;j++)for(let i=0;i<GW;i++,p++){if(j<y0)continue;const b=inn(i,j);
   if(!b&&(skin[p]||ink[p]&&!near[p]||ink[p]&&!no[p])){G[p]=-1;skin[p]=ink[p]=0}else if(b&&(G[p]<0||ink[p]&&!no[p])&&!mask){G[p]=S0;skin[p]=1;ink[p]=0}}
  const E=[[],[[-1,4],[-2,3]],[[-2,5],[-3,4],[-3,2]]][c.ear];if(!['habitears','ears'].includes(k.q))for(const s of[-1,1])E.forEach(([a,b],d)=>{for(let j=ey+a;j<=ey+b;j++){const i=Math.floor(39.5+s*(Math.floor(hw[j]-.5)+1.5+d)),p=at(i,j);if(G[p]<0||ink[p]&&!near[p]){G[p]=S0;skin[p]=1;ink[p]=0;ears[p]=1}}})}
 /* light: one flat colour, one clean shadow down the far side */
 const lv=new Uint8Array(n0).fill(4),pale=(R[4][0]+R[4][1]+R[4][2])/3>165,dim=(R[4][0]+R[4][1]+R[4][2])/3<=135,X=c.x,bald=['bald','thin'].includes(k.h)&&!r.hat&&!mask;
 for(let j=0,p=0;j<GH;j++)for(let i=0;i<GW;i++,p++){const h=Math.max(1,hw[j]),v=(j-Y(48))/(cy-Y(48)),a=i-C;let q=4;if(a>lerp(v,[0,.3,.46,.58,.74,.9,1],[.62,.6,.52,.66,.56,.34,.1])*h)q=3;if(a>h*.9&&v>.35)q=F?3:2;if(j>cy-2.1)q=3;
  if(X.has('apple'))for(const s of[-1,1]){const d=((i-(C+s*h*.6))/4.2)**2+((j-ny-.5)/3.4)**2;if(d<1)q=4;else if(d<1.75&&j>ny+1&&Math.abs(a)<h-1)q=3}
  if(bald&&(Math.abs(a+4.5)<3&&j===Math.floor(Y(48))+3||Math.abs(a+5.5)<2&&j===Math.floor(Y(48))+4))q=5;
  if(dim)for(const s of[-1,1])if(Math.abs(i-(C+s*(c.e[2]+c.e[0]/2)))<c.e[0]/2+1&&j>=ey-c.e[1]&&j<=ey)q=Math.min(q,3);lv[p]=q}
 const cov=new Uint8Array(n0);for(let p=0;p<n0;p++)cov[p]=oth[p]||ink[p]&&near[p]?1:0;
 for(let j=2,p=2*GW;j<GH;j++)for(let i=0;i<GW;i++,p++){if(cov[p-GW]&&j<ey+1||cov[p-2*GW]&&j<ey-2&&i-C>-2)lv[p]=Math.min(lv[p],3);if(ears[p])lv[p]=i<C?4:3}
 const col=new Array(n0).fill(null),line=mix([10,4,18],R[0],.6);
 for(let j=0,p=0;j<GH;j++)for(let i=0;i<GW;i++,p++){if(G[p]<0)continue;if(skin[p]&&!back){col[p]=R[lv[p]];continue}
  const a=(i-C)/17/Math.max(1,c.st),b=(j-up-22)/24,l=1.14-Math.max(0,a+.15)*.42-Math.max(0,b)*.16,li=l>1.1?1.16:l>.92?1:l>.78?.8:.64;
  if(ink[p]){let s=[0,0,0],m=0;for(const [q,t] of N8){const y=j+t,z=i+q;if(y<0||z<0||y>=GH||z>=GW)continue;const w=at(z,y);if(oth[w]){const o=un(G[w]);s=s.map((v,e)=>v+o[e]);m++}}col[p]=m?mix(s.map(v=>v/m*.22),[10,4,18],.45):[10,4,18]}
  else col[p]=light(un(G[p]),li)}
 if(X.has('hollow')&&!back)for(const s of[-1,1])for(let j=ny;j<=Math.min(my+2,cy-4);j++)for(let i=0;i<GW;i++){const a=s*(i-C),h=hw[ny]*.62-(j-ny)*.45,p=at(i,j);if(a>h&&a<h+3.2&&a<hw[j]-1&&skin[p])col[p]=mix(col[p],R[2],.32)}
 if(!back)features();
 /* a rim of coloured light on the far edge, and a dark line round it all */
 const on=(i,j)=>i>=0&&j>=0&&i<GW&&j<GH&&G[at(i,j)]>=0,key=rgb(r.key),o=new Array(n0).fill(null);
 for(let j=0,p=0;j<GH;j++)for(let i=0;i<GW;i++,p++){if(!col[p])continue;const e=!on(i-1,j)||!on(i+1,j)||!on(i,j-1)||!on(i,j+1);let v=col[p];if(e)v=skin[p]&&!back?line:mix(v.map(q=>q*.25),[10,4,18],.4);else if(!back&&i>C&&!on(i+2,j))v=mix(v.map(q=>Math.min(255,q*1.2)),key,.75);o[p]=v}
 return {o,cy,up};
 function features(){const D1=pale?mix(R[1],[104,52,56],.55):R[1],LT=R[4],D2=pale?mix(R[2],mix(LT,[120,70,80],.42),.6):R[2],MD=pale?mix(R[3],LT,.35):R[3],SH=mix(R[5],LT,.45),paint=k.fp&&!['none','under','hearts','milk','sauce','dog','mouse'].includes(k.fp);
  /* what may be drawn on: bare skin, painted skin, and a mask */
  const hairs=new Set([r.hair,r.beard].filter(Boolean).flatMap(h=>[h.c,h.hi,h.sh,h.lo,h.side]).filter(v=>typeof v==='string'&&v[0]==='#').map(v=>num(rgb(v)))),okp=p=>skin[p]||(paint||mask)&&G[p]>=0&&!hairs.has(G[p])&&(mask||Math.abs(p%GW-C)<hw[p/GW|0]-1&&(p/GW|0)>ey-9);
  const put=(i,j,q,only=true)=>{i=Math.round(i);j=Math.round(j);if(i<0||j<0||i>=GW||j>=GH)return;const p=at(i,j);if(G[p]>=0&&(!only||okp(p)))col[p]=q};
  const cx=40,PS=(s,i)=>s<0?cx-1-i:cx+i,wh=[246,240,232],ws=mix(wh,D2,.4),dk=[18,10,22],iris=rgb(r.eye||'#5a3416'),hc=k.hc,br={blond:[154,100,32],silver:['brown','deep'].includes(k.s)?[141,138,168]:[108,106,134]}[hc]||mix(rgb(r.brow||num2(line)),[10,4,18],.1),es=k.es,mk=k.mk,gl=k.v==='glasses',lc=k.lc!=='none'&&L.LIPS[k.lc]?rgb(L.LIPS[k.lc]):null,b=k.eb==='slant'?'angry':k.eb==='arch'?'up':k.eb==='worry'?'worry':k.eb==='cock'?'cock':MOOD[x]||'flat',[ew,eh,eg]=c.e,sweet=x==='sweet';
  /* looks.js's own stamps, at this face's heights, one part at a time */
  const old=(want,only)=>{let ph='';const s=L.SKINS[r.skin].map(rgb),sS=[R[4],R[2],R[5],R[1]];
   L.face(Object.assign({},r,want.r||{}),F,(i,j,v)=>{if(want.p.includes(ph)&&i>=0&&j>=0&&i<GW&&j<GH&&(G[at(i,j)]>=0||want.out)){const p=at(i,j);if(only&&!okp(p))return;col[p]=v;if(G[p]<0)G[p]=num(v)}},(i,j)=>{if(i<0||j<0||i>=GW||j>=GH)return null;const p=at(i,j);return G[p]<0?null:skin[p]?sS[0]:un(G[p])},{S:sS[0],SH:sS[1],HI:sS[2],DK:sS[3],MID:R[3],INKc:line,ph:v=>{ph=v},ey,ny:ny,my,up:ny-33,down:false})};
  const odd=['glow','three','buttons'].includes(es),cover=['shades','gold','goggles','vision','binos'].includes(k.v);
  /* eyes */
  if(odd&&!cover)old({p:es==='three'?['eyes','third']:['eyes']});
  else if(!cover)for(const s of[-1,1]){let w=ew,h=eh;const shut=x==='laugh'||x==='wink'&&s>0;if(['snarl','scowl'].includes(x)&&h>3)h--;if(x==='shock'){h=Math.max(4,h+1);w=Math.max(5,w)}if(x==='crazy'||x==='foam'){h=s<0?5:Math.max(2,h-1)}
   const Q=(i,j,q)=>put(PS(s,i),j,q);
   if(k.v==='patch'&&s>0){for(let j=-4;j<5;j++){const q=5-(Math.abs(j)>>2)-(j===4?1:0);for(let i=eg-1;i<eg-2+2*q;i++)put(PS(s,i),ey+j,j===-3&&i<eg+4?[56,50,72]:[26,22,36],false)}for(let q=-26;q<26;q++)if(q<-1||q>7)put(cx+3+q,ey-4-q*.3,[26,22,36],false);continue}
   if(sweet){/* a round, soft eye */for(const [i,j] of[[6,4],[7,4],[8,4],[9,4],[6,5],[7,5],[8,5],[9,5],[7,6],[8,6]])Q(i,ey+j,mix(LT,[246,104,112],.42));for(let i=2;i<7;i++)Q(i,ey-2,dk);Q(7,ey-1,dk);Q(7,ey-2,dk);Q(8,ey-3,dk);for(let j=-1;j<3;j++){for(const i of[2,6])if(j<2)Q(i,ey+j,wh);for(const i of[3,4,5])Q(i,ey+j,j<1?dk:j<2?mix(iris,[112,62,36],.5):mix(D2,line,.3))}Q(4,ey-1,[255,255,255])}
   else if(shut){const a=eg,z=eg+w-1;for(let i=a+1;i<z;i++)Q(i,ey-1,line);for(const i of[a,z])Q(i,ey,line);for(let i=a;i<=z;i++)Q(i,ey+1,i===a||i===z?MD:D2);if(F)Q(z+1,ey-1,line)}
   else{const top=ey-(h-1>>1)-(h>3?1:0),bot=top+h-1,a=eg,z=eg+w-1,rnd=h>3,glow=es==='reptile'?{green:[150,220,70],gold:[250,190,50],amber:[250,190,50]}[k.e]||mix(iris,[255,240,120],.35):null,droop=es==='droop';
    for(let j=top;j<=bot;j++)for(let i=a;i<=z;i++){if(rnd&&(i===a||i===z)&&(j===top||j===bot))continue;if(c.cat&&(i===a&&j<bot||i===z&&j===bot&&h>1))continue;Q(i,j,glow?j===top||i===a||i===z?mix(glow,D1,.4):glow:gl?wh:j===top&&h>1||i===z&&s>0&&w>4?ws:wh)}
    let pw=w<4?1:w<7||h<3?2:3,ph=Math.min(h,h<4?2:3),px_=a+(w-pw>>1)+(es==='side'?s<0?-1:1:0),pt=h>2?top+(h-ph+(h>3?1:0)>>1):top;if(es==='side')px_=s<0?a:z-pw;if(glow){pw=1;ph=h;pt=top;px_=a+(w>>1)}if(x==='shock'||(x==='crazy'||x==='foam')&&s<0){pw=ph=2;pt=top+(h-2>>1);px_=a+(w-2>>1)}
    for(let j=pt;j<pt+ph;j++)for(let i=px_;i<px_+pw;i++)Q(i,j,j===pt+ph-1&&ph>1&&!glow&&x!=='shock'?iris:dk);if(h>2&&!glow)Q(px_+(s<0?pw-1:0),pt,[255,255,255]);
    const ld=Math.min(c.lid,h-1);for(let q=0;q<ld;q++)for(let i=a;i<=z;i++)Q(i,top+q,D2);
    if(['grin','smile'].includes(x)&&h>2&&!glow)for(let i=a;i<=z;i++)if(i===a||i===z||!rnd&&(i===a+1||i===z-1))Q(i,bot,D2);
    for(let i=a;i<=z;i++){if(rnd&&(i===a||i===z)){Q(i,top,line);continue}Q(i,top-1+ld+(droop&&i>=z-1?1:0),line);if(ld)Q(i,top-1,D2);else if(!F&&!rnd&&i>a)Q(i,top-2,D1)}
    if(rnd){for(let j=top+1;j<bot;j++){Q(a-1,j,D1);Q(z+1,j,D1)}for(let i=a+1;i<z;i++)Q(i,bot+1,D1)}else{Q(z+1,top+(h>1?1:0)+(droop?1:0),line);for(let i=a+1;i<=z;i++)Q(i,bot+1,gl?LT:D2)}
    if(es==='deep')for(let i=a-1;i<=z;i++)Q(i,top-2,D2);if(es==='squint'){Q(z+2,ey,D2);Q(z+3,ey-1,D2);Q(z+2,ey+2,D2)}
    if(F){Q(z+1,top-1,line);Q(z+2,top-2,line);if(h>3){Q(z+1,top+1,line);Q(z+2,top,line)}if(c.cat){Q(z,top-2,line);Q(z+1,top-2,line);Q(z+2,top-3,line)}}
    if(mk==='liner'||mk==='smoky'||mk==='tears'){for(let i=a+1;i<=z+1;i++)Q(i,bot+1,mix(line,D1,.4));if(mk==='liner'){Q(z+2,top-1,line);Q(z+3,top-2,line)}}
    if(mk==='tears')for(let j=bot+2;j<bot+9;j++){Q(a+2,j,mix(D2,line,j>bot+6?.4:.8));if(j<bot+6)Q(z-1,j,mix(D2,line,.6))}
    if(mk==='shadow'||mk==='smoky'){const q=mk==='smoky'?mix(r.mk.c,line,.35):r.mk.c;for(let i=a;i<=z+1;i++){Q(i,top-2,mix(q,D2,.15));if(i>a+1)Q(i,top-3,mix(q,MD,.4))}}
    if(X.has('bags'))for(let i=a;i<=z;i++)Q(i,bot+2,i===a||i===z?MD:D2)}
   /* brows: as heavy as the face they're on */
   if(mask)continue;if(sweet){const q=mix(br,[66,40,40],.5);for(const [i,j] of[[3,-5],[4,-6],[5,-6],[6,-6],[7,-5]])Q(i,ey+j,q);continue}
   const bt=c.b;if(!bt)continue;const h2=eh,top=ey-(h2-1>>1)-(h2>3?1:0),n=Math.max(5,w+1);let A={angry:[3,2,1,0,-1,-1,0],up:[0,-1,-2,-2,-2,-2,-1],flat:[1,1,0,0,-1,-1,0],worry:[-3,-2,-2,-1,0,0,1],cock:s>0?[2,2,1,0,-1,-1,0]:[-1,-2,-3,-3,-3,-2,-1]}[b],base=top-2-(bt>3?1:0)-(F&&eh<4?1:0)-(['up','cock','flat'].includes(b)?1:0)-(b==='up'?1:0)-(mk==='shadow'||mk==='smoky'?1:0);
   if(gl){base=Math.min(base,ey-(b==='angry'?8:6));if(b==='angry')A=[2,1,1,0,0,0,0]}const lim=gl?ey-4:top-1-(b==='cock'?1:0),th=i=>i<n*.55?bt:i<n-1?Math.max(1,bt-1):1,d=i=>A[Math.min(6,Math.round(i*6/(n-1)))];let low=-9;for(let i=0;i<n;i++)low=Math.max(low,d(i)+th(i)-1-(th(i)-1>>1));base=Math.min(base,lim-low);
   for(let i=0;i<n;i++){if(k.eb==='slit'&&s>0&&i===4)continue;for(let j=0;j<th(i);j++){const y=base+d(i)-(th(i)-1>>1)+j;if(y<=lim)Q(eg-(bt<3?0:1)+i,y,br)}}
   if(k.eb==='mono')for(let i=0;i<eg;i++)for(let j=0;j<2;j++)Q(i,base+A[0]+j,br)}
  /* noses, from the bottom up */
  const red=k.ns==='beacon'?q=>mix(q,[250,40,30],.8):k.ns==='red'||c.n==='bulb'&&!['deep','brown'].includes(k.s)?q=>mix(q,[214,60,48],.38):q=>q,ns=c.n,bridge=(q,a)=>new Array(Math.max(0,ny-ey-q)).fill(a);
  if(mask||k.fp==='skull'){if(k.fp==='skull')old({p:['nose']})}
  else if(sweet&&c.n==='button'){put(cx-1,ny,SH);put(cx,ny,SH);put(cx-2,ny+1,D2);put(cx+1,ny+1,D2);put(cx-1,ny+1,MD);put(cx,ny+1,MD)}
  else if(ns==='cat'){for(let i=-2;i<2;i++){put(cx+i,ny-1,[255,111,174],false);put(cx+i,ny-2,[255,154,198],false)}for(const i of[-1,0]){put(cx+i,ny,[200,60,128],false);put(cx+i,ny+1,line,false)}for(const s of[-1,1])for(let q=0;q<6;q++){put(PS(s,7+q),ny+1-(q/3|0),line);put(PS(s,7+q),ny+4+(q>>2),line)}}
  else if(ns==='dog'){const d=[30,24,34];for(let i=-3;i<3;i++)put(cx+i,ny-1,d,false);for(let i=-2;i<2;i++){put(cx+i,ny,d,false);put(cx+i,ny-2,d,false)}for(let i=-1;i<1;i++)put(cx+i,ny+1,d,false);put(cx-2,ny-2,[150,146,164],false);put(cx-1,ny-2,[120,116,134],false)}
  else if(ns==='slits'){for(const s of[-1,1])for(let j=0;j<3;j++)put(PS(s,1+(j===2?1:0)),ny-2+j,line)}
  else if(ns==='snout'){const p1=mix(LT,[246,130,150],.55),p2=mix(R[2],[200,80,110],.5),p3=mix(R[5],[255,196,202],.6);for(let j=-4;j<4;j++)for(let i=-7;i<7;i++){const e=(j===-4||j===3?1:0)+(i===-7||i===6?1:0);if(e<2)put(cx+i,ny+j,e?line:j===-3||i===-6?p3:i>3||j===2?p2:p1,false)}for(const s of[-1,1])for(const j of[-1,0,1]){put(PS(s,2),ny+j,line,false);if(j<1)put(PS(s,3),ny+j,line,false)}}
  else{const q_={l:SH,m:LT,s:D2,d:D1,h:MD},rows={button:['..ll..','.lmms.','.k..k.'],small:['.ms.','lmms','kddk'],up:['..ms..','.lms..','.llms.','kkddkk'],soft:['..ms..','.lmms.','lmmmss','kdddk.'],mid:[...bridge(3,'..ms..'),'.lmmss','lmmmss','kkddkk'],straight:[...bridge(3,'.lmsd.'),'.lmmsd','lmmmss','kkddkk'],long:[...bridge(3,'..lms.'),'..lms.','.lmms.','.lmmsd','.kddk.'],point:[...bridge(4,'..ls..'),'..lms..','.llmsd.','..kkd..'],
    broad:[...bridge(4,'...msd..'),'..lmmss..','.lmmmmss.','lmmmmmmssd','kkdkddkdkk'],big:[...bridge(5,'..lmsd..'),'.lmmmsd.','lmmmmmsd','lmmmmssd','.kkddkk.'],bulb:[...bridge(6,'...ms...'),'..llmm..','.llmmmms.','lllmmmmsd','lmmmmmssd','dmmmmsssd','.kkkkkkk.'],hook:[...bridge(5,'..lmsd..'),'.llmmsd.','..lmmssd','..lmmssd','..kkmmsd','....kkk.'],broken:['..lmd...','.lmsd...','..ddmsd.','..lmmsd.','lmmmmmsd','kkdddkkk']}[ns],y1=ny+(ns==='bulb'||ns==='hook'?1:0);
   rows.slice().reverse().forEach((q,j)=>[...q].forEach((v,i)=>{if(v!=='.')put(cx-(q.length>>1)+i,y1-j,v==='k'?line:red(q_[v]))}))}
  /* mouths */
  const tth=[250,246,236],td=[198,190,190],rd=[112,18,30],tg=[222,84,92],M_=(i,j,q)=>put(cx+i,my+j,q,false),R_=(j,a,b,q)=>{for(let i=a;i<=b;i++)M_(i,j,q)},full=['soft','broad'].includes(ns),lip=lc||(F?mix(D2,[190,50,60],.55):null);let w=Math.min(c.m,Math.max(3,Math.floor(Math.min(hw[Math.min(GH-1,my)],hw[Math.min(GH-1,my+2)])-1.5)));const mw=w,m_=lip||line;
  if(!mask&&r.beard&&['stubble','heavy'].includes(f))old({p:['stubble']},true);
  if(mask){/* the mask's opening: clean skin with a plain mouth in the middle of it */
   const O=[];for(let j=Math.round(ny);j<cy;j++)for(let i=cx-9;i<cx+9;i++)if(skin[at(i,j)])O.push([i,j]);
   if(O.length>8){const y0=Math.min(...O.map(q=>q[1])),y1=Math.max(...O.map(q=>q[1])),m=Math.round((y0+y1)/2);for(let j=y0;j<=y1;j++){const q=O.filter(z=>z[1]===j).map(z=>z[0]),a=Math.min(...q),b=Math.max(...q);for(let i=a;i<=b;i++)put(i,j,j===y1?R[3]:R[4],false)}
    for(let i=-3;i<3;i++)put(cx+i,m,line,false);for(let i=-2;i<2;i++)put(cx+i,m+1,lip||D2,false)}}
  else if(k.fp==='skull'||['tongue','fangs','fork','foam','stitched'].includes(x))old({p:['mouth']});
  else if(['grin','crazy','cheeky'].includes(x)){const big=w>6;w=Math.max(4,w);if(lip)R_(-2,-w+2,w-3,lip);R_(-1,-w,w-1,line);M_(-w-1,-2,line);M_(w,-2,line);R_(0,-w,w-1,tth);R_(1,-w+1,w-2,tth);M_(-w,1,line);M_(w-1,1,line);let e=2;if(big||x==='crazy'){R_(2,-w+2,w-3,tth);M_(-w+1,2,line);M_(w-2,2,line);e=3}
   for(let i=-w+1;i<w-1;i++){if(x==='crazy'&&i%3===0){M_(i,0,td);M_(i,1,td);if(e>2)M_(i,2,td)}else if(i>w>>1){M_(i,0,td);M_(i,1,td)}}R_(e,-w+e,w-1-e,line);if(lip)R_(e,-w+e+1,w-2-e,lip);if(x==='cheeky'){M_(w,-3,line);M_(w+1,-4,line);M_(w,-1,line);M_(w,0,line)}}
  else if(x==='laugh'){w=Math.max(4,Math.min(w,6));R_(-2,-w,w-1,m_);M_(-w-1,-3,line);M_(w,-3,line);R_(-1,-w+1,w-2,tth);R_(0,-w+1,w-2,rd);R_(1,-w+2,w-3,rd);R_(2,-w+3,w-4,tg);R_(1,-1,w-4,tg);for(const [j,q] of[[-1,w],[0,w],[1,w-1],[2,w-2]]){M_(-q,j,line);M_(q-1,j,line)}R_(3,-w+3,w-4,m_)}
  else if(x==='shout'){w=Math.max(3,Math.min(7,w));const h=cy-my>8?4:3;R_(-3,-w+1,w-2,m_);R_(-2,-w+1,w-2,tth);for(let j=-1;j<h-1;j++)R_(j,-w+1,w-2,rd);R_(h-2,-w+2,w-3,tg);for(let j=-2;j<h-1;j++){M_(-w,j,line);M_(w-1,j,line)}M_(-w+1,h-1,line);M_(w-2,h-1,line);R_(h-1,-w+2,w-3,F?line:td);R_(h,-w+2,w-3,m_);for(const s of[-1,1]){put(PS(s,w+1),my-3,D2);put(PS(s,w+2),my-2,D2)}}
  else if(x==='snarl'){w=Math.max(4,w);R_(-2,-w+1,w-2,m_);R_(-1,-w+1,w-2,tth);R_(0,-w+1,w-2,line);R_(1,-w+1,w-2,tth);R_(2,-w+1,w-2,m_);for(let i=-w+1;i<w-1;i++)if(i%3===0){M_(i,-1,td);M_(i,1,td)}for(const j of[-1,0,1]){M_(-w,j,line);M_(w-1,j,line)}for(const s of[-1,1]){put(PS(s,w+1),my-3,D2);put(PS(s,w+1),my-2,D2)}}
  else if(x==='shock'){for(let j=-1;j<4;j++){R_(j,-3,2,rd);M_(-4,j,line);M_(3,j,line)}R_(-2,-3,2,m_);R_(-1,-3,2,tth);R_(3,-2,1,tg);R_(4,-3,2,m_)}
  else if(sweet){const ro=lc?mix(lc,line,.3):[176,66,72],lp=lc||[222,104,104];for(const i of[-6,5])M_(i,-2,ro);for(const i of[-5,4])M_(i,-1,ro);R_(-1,-4,3,lp);R_(0,-4,3,tth);M_(-4,0,ro);M_(3,0,ro);R_(1,-3,2,lp)}
  else if(['smile','smirk','wink','pout'].includes(x)){w=Math.max(3,w-1);if(x==='smirk'||x==='wink'){R_(0,-w+1,w-1,line);M_(-w,1,line);M_(w,-1,line);M_(w+1,-2,line)}else if(x==='smile'){R_(0,-w+1,w-2,line);M_(-w,-1,line);M_(w-1,-1,line);M_(-w-1,-2,line);M_(w,-2,line)}else{w=Math.max(3,mw-2);R_(0,-w,w-1,line)}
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
   if(k.dt==='plaster')for(let i=-4;i<4;i++){const y=ny-4+(i<-1?1:i<2?0:-1),e=i===-4||i===3;put(cx+i,y-1,e?line:[246,226,190],false);put(cx+i,y,e?line:[214,178,134],false)}
   if(k.dt==='shiner')for(let i=eg+1;i<eg+ew;i++){put(PS(1,i),ey+2,mix(D2,[90,30,120],.5));put(PS(1,i),ey+3,mix(MD,[90,30,120],.35))}
   if(['grease','patches','melt','cigar','wheat','nosering','studs'].includes(k.dt))old({p:['details'],out:['cigar','wheat','melt'].includes(k.dt)});
   if(r.scar)old({p:['scar']});
   if(k.fp==='hearts'){const q=rgb(r.paint.c);['.#.#.','#####','#####','.###.','..#..'].forEach((l,j)=>[...l].forEach((h,i)=>{if(h==='#')for(const x of[29,46])put(x+i,ny-2+j,x>40?mix(q,[20,10,20],.18):i===1&&j===1?mix(q,[255,255,255],.45):q)}))}
   if(k.fp==='milk')['..www..www..','.wwwwwwwwww.','wwwwwwwwwwww','wdd.wddw.ddw'].forEach((l,j)=>[...l].forEach((v,i)=>{if(v!=='.')put(34+i,my-4+j,v==='w'?[252,251,246]:[206,210,224],false)}));
   if(k.fp==='sauce'){const q={s:[138,38,20],h:[212,92,52],d:[88,20,14]};['.................','.hs...........s..','hss..........hss.','.ssd........hssd.','..sd.........sd..','...s.........d...','.....h...........','....hss..........','....sssd.........','.....sd..........','......d..........'].forEach((l,j)=>[...l].forEach((v,i)=>{if(q[v])put(31+i,my-4+j,q[v])}))}}
  if(gl){const fr=['deep','brown'].includes(k.s)?[14,10,20]:[24,18,34],a=eg-1,z=eg+ew,hi=ey-3,lo=ey+2+(eh>3?1:0);for(const s of[-1,1]){for(let i=a;i<=z;i++){put(PS(s,i),hi,fr,false);put(PS(s,i),lo,fr,false)}for(let j=hi+1;j<lo;j++){put(PS(s,a),j,fr,false);put(PS(s,z),j,fr,false)}for(let i=z+1;i<z+7;i++)put(PS(s,i),hi+1,fr);put(s>0?PS(s,z-1):PS(s,z-2),hi+1,[255,255,255],false)}for(let i=-a;i<a;i++)put(cx+i,ey-1,fr,false)}
  else if(k.v&&!['none','patch'].includes(k.v))old({p:['eyewear']})}}
const num2=c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
/* ---------- the figure ---------- */
window.modelDraw=async function(w,look){const F=!L.M(w),m=await maps(),k=L.clean(Object.assign({},look),w),r=L.recipe(w,look),c=headOf(k,F),g=k.g,o=k.o==='lean'?'crossed':k.o,P=POSE[o]||['fan'],loose=LOOSE.includes(g);r.jaw=c.j.slice();
 /* everything looks.js draws: the head (standing straight), what's in the hand, and the outfit as flat colours */
 const hr=Object.assign({},r,{pose:'down'}),raw=await rawHead(hr,c),hold=[];L.figure(Object.assign({},r,{hold}));
 const mk={marks:[]};let fl,ft;if(k.g==='robe'&&r.under)r.under=num2(mix(rgb(r.gear.c1),[10,4,18],.35));L.flat({marks:[]});try{fl=L.figure(Object.assign({},r,{pose:'down'}));L.flat(mk);ft=L.figure(Object.assign({},r,{pose:'down',armless:1}))}finally{L.flat(null)}
 const skin=L.SKINS[r.skin][0],S0=num(rgb(skin)),slv=fl.slv||r.tattoo,TA=slv?await raster(fl.body,480,720):null,T=await raster(ft.body,480,720),B=bodyMap(m,r.build,loose,P[0]),n=W*H,WW=W+10,out=new Array(WW*H).fill(null),own=new Uint8Array(WW*H);/* own: 1 body, 2 raised arm, 3 on top */
 const hd=face(raw,r,k,c,F,skin,false),bk=face(raw,r,k,c,F,skin,true),oy0=CHIN-Math.round(hd.cy)+(k.o==='chin'?4:0);/* chin down: the head sinks between the shoulders, and the face looks out from under the brow (face()) */let topRow=GH;hd.o.forEach((v,p)=>{if(v)topRow=Math.min(topRow,p/GW|0)});
 /* tall hair and hats push the figure down to fit; short and tall ones stand lower and higher */
 let dy=Math.max(0,Math.min(5,topRow+oy0-6),1-(topRow+oy0));if(k.ht==='short')dy=Math.max(dy,16);if(k.ht==='tall')dy=Math.max(-6,1-(topRow+oy0));const oy=oy0+dy,key=rgb(r.key);
 const set=(i,j,v,z)=>{if(i>=0&&j>=0&&i<WW&&j<H){out[j*WW+i]=v;if(z)own[j*WW+i]=z}};
 bk.o.forEach((v,p)=>{if(v)set(p%GW+8,(p/GW|0)+oy,v)});
 /* dress the body */
 const D={lean:[178,122,64,92,47],athletic:[200,138,76,98,57],big:[226,168,92,158,66],woman:[140,92,46,68,33],strongwoman:[158,102,54,76,37],bigwoman:[176,128,64,118,42]}[r.build],kx=D[1]/(F?1.62:1.85),stiff=STIFF.includes(g),full=FULL.includes(g),trs=TROUSERS.includes(g),cut=SUIT.includes(g)||g==='burlap',crisp=!r.gear.pt&&(SUIT.includes(g)||['jacket','robe','biker','studs','vest','toga','waist'].includes(g)),low=trs?num(rgb(r.gear.c2)):num(rgb(r.gear.c1)),tc=trs?(num(rgb(L.COL.black))===low||r.gear.c1===r.gear.c2||['white','gold','lime','pink','orange','red'].includes(k.c2)?num(rgb('#2c2c3a')):low):low,sy=d=>d<2.1?300+(d-.3)*86:455+(d-2.1)*37.3,co=new Int32Array(n).fill(-1),ln=new Uint8Array(n);
 for(let p=0;p<n;p++){const t=B.pa[p];if(!t)continue;const a=B.a[p],b=B.b[p];let q;
  if(t<3){if(b>6.35&&!full){co[p]=b<6.75?num(rgb(r.gear.c1===r.gear.c2||trs?'#1c1a24':r.gear.c2)):tc;continue}const xx=Math.abs(a)*kx,y=Math.max(Math.min(cut?565:full?640:690,sy(Math.max(t===2?-.6:-.3,b))),t===2||xx<D[4]+10?0:314+(xx-D[4]-10)*.36),w=y<460?D[1]:D[1]+(D[3]-D[1])*Math.min(1,(y-460)/140);q=block(T,480,720,240+clamp(a/(F?1.62:1.85),-.95,.95)*w-4,y-4,9,9,t===2?2:.6);if(cut&&b>5.7)q={c:num(rgb(r.gear.c1))};if(cut&&g!=='burlap'&&b>1.6&&t===1&&(q.c===S0||q.c<0))q={c:g==='trench'||g==='minis'?0xeceaf0:num(rgb(r.gear.c1))};if(b>6.35&&(q.c===S0||q.c<0)&&!['singlet','oneshoulder'].includes(g))q={c:tc}}
  else if(t===5){co[p]=['fursuit','mummy'].includes(g)?num(rgb(r.gear.c1)):S0;continue}
  else{const s=B.lf[p]?1:-1,tat=!fl.slv&&r.tattoo,y=t===3?352+clamp(b,0,1)*158:512+clamp(b,0,1)*172;q=g==='barrel'||!slv||tat&&s!==tat.side?{c:S0}:block(TA,480,720,240+s*(D[0]-D[2]/2)+Math.sin(a)*D[2]*.36-4,y-4,9,9,.55);if(tat&&(q.c===num(rgb(r.gear.c1))||q.c===num(rgb(r.gear.c2))))q={c:S0}}
  co[p]=q.c<0?S0:q.c;if(t===4&&r.gear.wrist&&b>.74&&b<.95&&co[p]===S0)co[p]=num(rgb(r.gear.wrist));ln[p]=t<3&&q.ink&&q.c!==S0?1:0}
 tidy();const cl=p=>co[p]>=0&&co[p]!==S0;
 /* loose clothes hang: the muscles under them don't show, only the way they turn from the light */
 if(HANG.includes(g))for(let p=0;p<n;p++){if(B.pa[p]!==1||!cl(p)||B.b[p]<.7)continue;const a=B.a[p]/(F?1.62:1.85),b=B.b[p];B.lv[p]=a>.8?2:a>.28?3:b>1.9&&b<2.5&&a>-.5||Math.abs(a+.55-(b-4)*.05)<.05&&b>3.4&&b<5.6?3:4;const x=p%W;if(x>0&&x<W-1&&B.pa[p-1]<3&&B.pa[p+1]<3)B.ln[p]=0}
 /* a stray pixel takes the colour round it */
 function tidy(){for(let t=0;t<2;t++){const src=co.slice();for(let p=W;p<n-W;p++){if(src[p]<0)continue;let same=0;for(const [a,b] of N8)if(src[p+b*W+a]===src[p]&&++same>1)break;if(same>1)continue;same=0;const m={};let best=src[p],top=0;for(const [a,b] of N8){const q=p+b*W+a;if(src[q]<0||(B.pa[q]<3)!==(B.pa[p]<3))continue;if(src[q]===src[p])same++;const z=m[src[q]]=(m[src[q]]||0)+1;if(z>top){top=z;best=src[q]}}if(same<2&&top>=3)co[p]=best}}}
 const C1=num(rgb(r.gear.c1));
 const paintBody=want=>{for(let j=0,p=0;j<H;j++)for(let i=0;i<W;i++,p++){if(!B.pa[p]||!want(p))continue;const R=ramp(co[p]);let v=B.lv[p],q;const on=(a,b)=>{const x=i+a,y=j+b;return y>=H||x<0||x>=W||y<0||B.pa[y*W+x]>0};
   if(B.ln[p])q=mix(R[0],R[1],.35);else if(ln[p]&&!crisp)q=R[1];else{q=R[v];if(crisp&&B.pa[p]===1&&co[p]===C1&&N4.some(([a,b])=>{const z=p+b*W+a;return B.pa[z]===1&&co[z]!==C1}))q=R[1];else if(cl(p)&&N4.some(([a,b])=>{const x=i+a,y=j+b,z=y*W+x;return x>=0&&y>=0&&x<W&&y<H&&B.pa[z]&&(B.pa[z]<3)===(B.pa[p]<3)&&!cl(z)&&B.pa[z]!==5}))q=R[Math.max(1,v-2)]}
   if(!on(-1,0)||!on(1,0)||!on(0,-1)||!on(0,1))q=mix(R[0],[10,4,18],.4);else if(i>CX&&!on(2,0))q=mix(q.map(z=>Math.min(255,z*1.2)),key,.6);
   set(i,j+dy,q,B.pa[p]>2?2:1)}};
 const lifted=p=>B.pa[p]>3&&(P[0]!=='down'&&P[0]!=='turned')&&(B.lf[p]||['cross','hips','guard','flex','pray','claw','strum'].includes(P[0]));
 paintBody(()=>true);
 /* the emblem, straight on the chest */
 for(const [e,x,y,s,cc] of mk.marks){const sm=s<=.55,q=(sm?L.PXS:L.PXM)[e]||L.PXM[e]||PLUS[e];if(!q)continue;const d=y<455?.3+(y-300)/86:2.1+(y-455)/37.3,X=Math.round(CX+(x-240)/kx*8.2-q[0].length/2),yy=Math.round(CHIN+3+d*8.1-q.length/2),R=ramp(num(rgb(cc)));q.forEach((l,j)=>[...l].forEach((h,i)=>{if(h!=='#')return;const p=(yy+j)*W+X+i;if(B.pa[p]===1&&cl(p))set(X+i,yy+j+dy,R[clamp(B.lv[p],2,5)])}))}
 /* a costume with a shape of its own: drawn as looks.js has it, lit, with the arms back in front */
 if(stiff){const f=L.figure(Object.assign({},r,{pose:'down',only:1})),d=await raster(f.body,480,640),Q=new Array(n).fill(null);for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const q=block(d,480,640,i*6,j*6,6,6,.5);if(q.c<0&&!q.ink)continue;const y=j+CHIN-48+dy,x=i+8;if(y<H)Q[y*W+x]=q.ink?[16,10,22]:light(un(q.c),1.1-Math.max(0,(i-30)/50)*.35)}
  Q.forEach((v,p)=>{if(v)set(p%W,p/W|0,v,1)});paintBody(p=>B.pa[p]>2)}
 hd.o.forEach((v,p)=>{if(v)set(p%GW+8,(p/GW|0)+oy,v,3)});
 /* a raised arm comes in front of the head; what it holds goes behind the hand */
 const cen=lf=>{let x=0,y=0,q=0;for(let p=0;p<n;p++)if(B.pa[p]===5&&B.lf[p]===lf){x+=p%W;y+=p/W|0;q++}return q?[x/q,y/q]:null};
 let side=0;for(const h of hold){const at=cen(1);if(!at)continue;const d=await raster(L.svg(`<defs>${hold.defs||''}</defs>${h.svg}`),780,860,[390-Math.round(h.x),560-Math.round(h.y)]);for(let j=-93;j<50;j++)for(let i=-65;i<65;i++){if(!d[(561+j*6)*780+391+i*6]&&!d[(564+j*6)*780+394+i*6])continue;const q=block(d,780,860,390+i*6,560+j*6,6,6,.45);if(q.c<0&&!q.ink)continue;if(j+at[1]+dy>0)side=Math.max(side,Math.round(at[0])+i-W+2);const x=Math.round(at[0])+i,y=Math.round(at[1])+j+dy-(-1);set(x,y,q.ink?[16,10,22]:light(un(q.c),q.c===INKN?1:1.02),3)}}
 if(P[0]!=='down'&&P[0]!=='turned')paintBody(lifted);
 if(P[1]){const Hn=L.HAND[P[1]];for(const lf of P[1]==='claw'?[1,0]:[1]){const at=cen(lf);if(!at||!Hn)continue;const [ax,dc,dr,map]=Hn,M0=map.filter((_,j)=>!dr.includes(j)).map(q=>[...q].filter((_,i)=>!dc.includes(i)).join('')),s=lf?1:-1,wd=Math.max(...M0.map(q=>q.length)),bot=(()=>{let y=0;for(let p=0;p<n;p++)if(B.pa[p]===5&&B.lf[p]===lf)y=Math.max(y,p/W|0);return y})();
   for(let p=0;p<n;p++)if(B.pa[p]===5&&B.lf[p]===lf&&own[((p/W|0)+dy)*WW+p%W]===2){const q=((p/W|0)+dy)*WW+p%W;out[q]=null;own[q]=0;const j=(q/WW|0)-oy,i=q%WW-8;if(j>=0&&j<GH&&i>=0&&i<GW){const v=hd.o[j*GW+i]||bk.o[j*GW+i];if(v)out[q]=v}}
   const R=ramp(S0),cv=lf?{h:R[5],s:R[4],d:R[2],k:R[0]}:{h:R[3],s:R[4],d:R[5],k:R[0]},x0=Math.round(at[0]-wd/2),y0=bot+2-M0.length,v=(i,j)=>{const q=(M0[j]||'')[i];return q&&q!=='.'?q:0};
   for(let j=-1;j<M0.length;j++)for(let i=-1;i<=wd;i++){const q=v(i,j),x=s>0?x0+i:x0+wd-1-i;if(q)set(x,y0+j+dy,cv[q]||cv.s,3);else if(v(i-1,j)||v(i+1,j)||v(i,j+1)||v(i,j-1))set(x,y0+j+dy,mix(R[0],[10,4,18],.4),3)}}}
 /* to a picture */
 if(dy<0)for(let j=H+dy;j<H;j++)for(let i=0;i<WW;i++)out[j*WW+i]=out[(H+dy-1)*WW+i];/* a tall one still reaches the bottom */
 const im=new ImageData(WW,H);side=Math.min(side,8);/* a wide prop: everyone steps aside for it */
 for(let p=0;p<WW*H;p++)if(out[p]){im.data[p*4]=out[p][0];im.data[p*4+1]=out[p][1];im.data[p*4+2]=out[p][2];im.data[p*4+3]=255}
 let s=document.createElement('canvas');s.width=W;s.height=H;s.getContext('2d').putImageData(im,-side,0);
 if(k.o==='lean'){const e=document.createElement('canvas');e.width=W;e.height=H;const x=e.getContext('2d');for(let j=0;j<H;j++)x.drawImage(s,0,j,W,1,Math.round((H-j)*.17)-9,j,W,1);s=e}
 const z=document.createElement('canvas');z.width=W*U;z.height=H*U;const x=z.getContext('2d');x.imageSmoothingEnabled=false;
 if(k.n==='twin'){x.filter='brightness(.66)';x.drawImage(s,0,0,W,H,90,-10,480,640);x.drawImage(s,0,H-3,W,3,90,622,480,18);x.filter='none';x.drawImage(s,0,0,W,H,-55,0,480,640)}else x.drawImage(s,0,0,480,640);
 return new Promise((ok,no)=>z.toBlob(b=>b?ok(URL.createObjectURL(b)):no(new Error('look')),'image/png'))};
/* emblems looks.js has only as shapes */
const PLUS={cross:['...####...','...####...','##########','##########','...####...','...####...','...####...','...####...'],star:['....##....','....##....','...####...','##########','.########.','..######..','..######..','.###..###.','.#......#.'],heart:['.##....##.','####..####','##########','##########','.########.','..######..','...####...','....##....']};
})();
