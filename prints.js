/* ===================== PRINTS =====================
   What is drawn straight on a figure's own pixels (models.js), after the outfit has been laid on the body: cloth patterns, what hangs
   round the neck, collars, tattoos, and the hand that comes to the head. A flat drawing bent round the body loses anything small: a star
   turns into a smudge, a chain into dashes. So small things are laid out here pixel by pixel, on the card's own grid.

   A pattern is a function (x, y, c) that gives a pixel its colour, or null to leave the cloth as it is. x counts from the middle of the
   body, y down from the chin; c: {a, b} the outfit's two colours, k a dark line, h a light one, as [r,g,b].
   A pattern of looks.js with no line in PRINT is still drawn flat by looks.js (stripes, two-tone, tiger, camo and the big blots). */
(()=>{
const mod=(a,n)=>((a%n)+n)%n,mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),WH=[250,248,244],INK=[16,12,24],hash=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v)};
/* one small picture over and over: every other row starts half a step along. The letters are colours, looked up by f(letter, column, row) */
const rep=(rows,w,h,f)=>(x,y,c)=>{const j=Math.floor(y/h),X=x+(mod(j,2)?w>>1:0)+(rows[0].length>>1),i=Math.floor(X/w),v=(rows[mod(y,h)]||'')[mod(X,w)];return !v||v==='.'?null:f(v,i,j,c)};
const one=(rows,w,h)=>rep(rows,w,h,(v,i,j,c)=>c.b);
const LEO=[['..kk.kk....','.k.....kk..','kk.bbb..k..','k..bbbb....','...bbbb.kk.','kk..bb..k..','.kk....kk..','...kkk.....','..........k'],['...kkk.....','.kk...k..k.','.k.bbb.....','...bbbb.k..','kk.bbbb.kk.','.k..bb..k..','.kk.....k..','...kk.kk...','...........'],['..k...kk...','.kk.b..kk..','.k.bbbb.k..','...bbbb....','.k.bbb..k..','.kk....kk..','...kkk.....','.........k.','........kk.']];
const PRINT={
 pin:(x,y,c)=>mod(x,5)===0?c.b:null,
 check:(x,y,c)=>{const u=mod(x+2,10),v=mod(y,10),a=u<5,b=v<5;if(u===7||v===7)return mix(a||b?mix(c.a,c.b,.5):c.a,INK,.55);return a&&b?c.b:a||b?mix(c.a,c.b,.5):null},
 dots:one(['.##.','####','####','.##.'],9,7),
 checker:(x,y,c)=>(Math.floor(x/4)+Math.floor(y/4))&1?c.b:null,
 stars:one(['..#..','..#..','#####','.###.','.#.#.','#...#'],10,9),
 hearts:one(['##.##','#####','#####','.###.','..#..'],9,8),
 skulls:one(['.#####.','#######','#..#..#','#..#..#','###.###','.#####.','.#.#.#.'],11,10),
 bolts:one(['...##','..##.','.##..','#####','..##.','.##..','.#...'],10,9),
 leopard:(x,y,c)=>{const j=Math.floor(y/9),X=x+(mod(j,2)?6:0)+Math.floor(hash(j,3)*2),i=Math.floor(X/11),m=LEO[Math.floor(hash(i,j)*3)],v=m[mod(y,9)][mod(X,11)];return v==='k'?c.k:v==='b'?mix(c.a,c.b,.75):null},
 floral:rep(['..#.#...','.#####..','..#o#..l','.#####ll','..#.#.l.'],12,8,(v,i,j,c)=>v==='o'?(mod(i+j,2)?WH:[250,196,50]):v==='l'?[58,150,72]:mod(i+j,2)?c.b:[252,240,222]),
 argyle:(x,y,c)=>{const u=Math.abs(mod(x,14)-7),v=Math.abs(mod(y,18)-9),d=u/7+v/9;if(Math.abs(u/7-v/9)<.09&&mod(y,2)===0)return WH;return d<.97?c.b:null},
 zigzag:(x,y,c)=>mod(y+Math.abs(mod(x,8)-4),8)<4?c.b:null,
 zebra:(x,y,c)=>{const q=y+Math.abs(x)*.55+Math.sin(x*.42)*1.6+Math.sin(y*.3+(x>0?1:3))*1.2,t=mod(q,8);return t<(Math.abs(x)<2?0:3.4+Math.sin(x*.5+Math.floor(q/8)*2)*1.1)?c.b:null},
 snake:(x,y,c)=>{const u=Math.abs(mod(x,8)-4),v=Math.abs(mod(y,8)-4),d=u+v,i=Math.floor(x/8)+Math.floor(y/8);if(d===4)return c.k;return d<4?(mod(i,2)?c.b:d<2?c.h:c.b):d>6?c.h:null},
 flames:(x,y,c)=>{const H=[8,11,15,20,26,30,24,17,12,9],G=[7,9,12,15,18,14,11,8,7,7],n=mod(x+3,20),h=n<10?H[n]:G[n-10],z=48-y;return z>h?null:z>h*.62?c.b:z>h*.3?mix(c.b,WH,.4):mix(c.b,WH,.75)},
 galaxy:(x,y,c)=>{const deep=mix(c.a,[14,8,44],.62),n=Math.sin(x*.19+y*.11)+Math.sin(y*.16-x*.1+2)+Math.sin((x+y)*.31)*.35,big=mod(x+Math.floor(y/11)*7,17),v=mod(y,11);
  if(big===8&&v>3&&v<7||v===5&&big>6&&big<10)return WH;if(hash(x,y)>.955)return hash(y,x)>.5?WH:mix(c.b,WH,.6);return n>1.25?mix(c.b,WH,.18):n>.8?mix(deep,c.b,.62):n>.35?mix(deep,c.b,.3):deep},
 sequins:(x,y,c)=>{const j=Math.floor(y/2),X=x+(mod(j,2)?1:0),i=Math.floor(X/2),v=Math.floor(hash(i,j)*8);const g=mod(i*3+j*5,7);return v===0&&g<4?WH:g===2?c.b:g===5?mix(c.a,WH,.34):v===1?mix(c.a,INK,.4):null},
 scales:(x,y,c)=>{const j=Math.floor(y/4),v=mod(y,4),u=mod(x+(mod(j,2)?4:0),8);const e=v===0?u===0:v===1?u===0:v===2?u===1||u===7:u>1&&u<7;return e?c.k:v<2&&(u===2||u===3)?mix(c.b,WH,.45):c.b},
 brick:(x,y,c)=>{const j=Math.floor(y/6),X=x+(mod(j,2)?6:0),i=Math.floor(X/12);if(mod(y,6)===0||mod(X,12)===0)return c.b;const v=hash(i,j);return v<.25?mix(c.a,INK,.22):v>.8?mix(c.a,WH,.16):null},
 gilded:(x,y,c)=>{const j=Math.floor(y/7),X=x+(mod(j,2)?3:0),i=Math.floor(X/7),u=mod(X,7),v=mod(y,7);if(u===6||v===6)return null;const t=mod(i*2+j*3,5),T=[[24,150,160],[206,54,44],[46,140,74]][mod(i+j,3)],pic=[['bbbbbb','bkkkkb','bkhhkb','bkhhkb','bkkkkb','bbbbbb'],['bb.www','bb.wkw','bb.www','bb.kkk','bb.www','bb.wkw'],['.bbbb.','bb..bb','b.bb.b','b.b..b','b.bbbb','.b....'],['..tt..','..tt..','.tttt.','.tttt.','tttttt','tttttt'],['.tttt.','tbbbbt','tbkkbt','tbkkbt','tbbbbt','.tttt.']][t][v][u];return {b:c.b,k:INK,h:T,w:WH,t:T}[pic]||null},
 winks:rep(['..kkk..','.kwffk.','kwffffk','kfffffk','kffffdk','.kffdk.','..kkk..'],11,9,(v,i,j)=>{const f=[[222,48,42],[52,104,224],[244,186,50],[44,158,80]][mod(i*2+j*3,4)];return v==='k'?INK:v==='w'?WH:v==='d'?mix(f,INK,.35):f}),
 /* seventies carpet: wavy bands with a deep pile, every tuft its own shade */
 rug:(x,y,c)=>{const q=mod(y+Math.round(Math.sin(x*.42)*2.6)+3,21),k=q<7?c.a:q<9?[250,232,190]:q<15?c.b:q<17?[250,232,190]:c.a,t=mod(y+Math.floor(hash(x,1)*4),4),h=hash(x,Math.floor((y+Math.floor(hash(x,1)*4))/4));return t===3?mix(k,INK,.42):t===0&&h>.35?mix(k,WH,.24):h<.2?mix(k,INK,.16):mix(k,WH,.001)},
 /* these belong to an outfit, not to the pattern menu */
 net:(x,y,c)=>mod(x+y,6)===0||mod(x-y,6)===0?c.a:null,
 poncho:(x,y,c)=>{const v=y-9;if(v<0)return null;const q=mod(v,17);if(q===0||q===10)return c.b;if(q>1&&q<9){const z=mod(q-2+Math.abs(mod(x,8)-4),7);return z<2?WH:z<4?c.b:null}return null},
 fur:(x,y,c)=>{const u=x+Math.floor(y/3)*2,v=mod(u,5),q=mod(y,3);return v===0&&q>0?mix(c.a,INK,.3):v===2&&q===0?mix(c.a,WH,.5):null}
};
/* ---------- tattoos ---------- laid on the middle of the upper arm, and rings round the forearm */
const TRIBAL=['.....##....','....##...#.','...##...##.','..###..##..','..###.##...','.#.######..','##..######.','##.##..###.','.####...##.','..###..##.#','...######.#','.....####.#','......####.','.......##..'];
/* ---------- round the neck ---------- */
const HANG={
 crucifix:['...kkk...','...kgk...','...kgk...','kkkkgkkkk','kglggggdk','kkkkgkkkk','...kgk...','...kgk...','...kgk...','...kdk...','...kkk...'],
 nut:['...kkkkk...','..kllllsk..','.kllkkksdk.','kllk...kddk','klk.....kdk','kssk...kddk','.kdskkkddk.','..ksssddk..','...kkkkk...'],
 pretzel:['....kkkkk.......kkkkk....','..kkblbbbkk...kkblbbbkk..','.kblbbwbbbbkkkbbbbwbbddk.','.klbbkkkkbbbkbbbkkkkbbdk.','kbbbk...kkbwbbbkk...kbbdk','klbk......kbbbk......kbdk','kbwk.....kbbkbbk.....kwdk','kbbk....kbbk.kbbk....kbdk','kbbbk..kbbk...kbdk..kbbdk','.kbbkkkbbk.....kbdkkkbdk.','.kbbbbbbbk.....kbbbbbbdk.','..kbbwbbbkkkkkkkbbbwbdk..','...kkbbbbbwbbbbwbbbddkk..','.....kkkbbbbbbbbddkkk....','........kkkkkkkkk........'],
 bow:['kkk.....kkk','klbkk.kkbbk','klbbkkkbbdk','klbbkbkbbdk','klbbkkkbddk','kbbkk.kkddk','kkk.....kkk'],
 flower:['.pp.','pyyp','pyyp','.pp.']};
/* c: {set(i, j, colour) only where there is a body, any(i, j, colour) anywhere, cx, y (the chin's row), F, n: half the neck, col: the outfit's second colour} */
const curve=(w,d,p=.5)=>{const o=[];let l=0;for(let x=-w;x<=w;x++){const y=Math.round(d*Math.pow(1-(x/w)**2,p));if(x>-w)for(let q=Math.min(l,y);q<=Math.max(l,y);q++)o.push([x<=0&&y>l&&q<y?x-1:x,q]);else o.push([x,y]);l=y}return o.filter((v,i)=>!i||v[0]!==o[i-1][0]||v[1]!==o[i-1][1])};
const pic=(c,rows,x,y,pal)=>rows.forEach((l,j)=>[...l].forEach((v,i)=>{if(pal[v])c.set(x+i,y+j,pal[v])}));
function chain(c,f,w,d){const q=curve(w,d,.62),dk=mix(f,INK,.42),lt=mix(f,WH,.55);for(const [x,y] of q)c.set(c.cx+x,c.y+y+2,mix(f,INK,.78));q.forEach(([x,y],i)=>{const v=i%4<2?(x<0?lt:f):dk;c.set(c.cx+x,c.y+y,v);c.set(c.cx+x,c.y+y+1,i%4<2?f:dk)})}
/* a shirt's two collar points, from the side of the neck to the middle */
function points(c,f){const n=c.n+3,D=mix(f,INK,.72);for(const s of[-1,1]){const on=(x,r)=>{const xi=Math.max(1,Math.round(n*(1-Math.max(0,r)/6.5))),w=r<5?7:r<6?5:r<7?3:1;return r>=-3&&r<8&&x>=xi&&x<xi+w};
 for(let r=-3;r<9;r++)for(let x=0;x<n+9;x++){const i=c.cx+(s<0?-1-x:x);if(on(x,r))c.set(i,c.y+r,s<0?f:mix(f,INK,.14));else if(on(x-1,r)||on(x+1,r)||on(x,r-1))c.set(i,c.y+r,D)}}}
function neck(k,c){const f=c.col,n=c.n,lt=mix(f,WH,.35),dk=mix(f,INK,.35),K=mix(f,INK,.8),w=c.F?11:15,d=c.F?12:14,cx=c.cx,y0=c.y,GO=[246,196,60],SI=[204,210,222];
 if(k==='gold'||k==='silver')return chain(c,k==='gold'?GO:SI,w,d);
 if(k==='crucifix'){chain(c,GO,w,d);return pic(c,HANG.crucifix,cx-5,y0+d,{k:[84,46,14],g:GO,l:[255,240,180],d:[196,134,34]})}
 if(k==='nuts'){chain(c,SI,w,d);const P={k:[24,24,34],l:[236,240,248],s:SI,d:[134,140,158]};pic(c,HANG.nut,cx,y0+d+3,P);return pic(c,HANG.nut,cx-10,y0+d+1,P)}
 if(k==='pretzel'){for(const s of[-1,1])for(let j=0;j<12;j++)c.set(cx+(s<0?-1:0)+s*Math.round(n+3-j*.25),y0+j,[232,220,190]);return pic(c,HANG.pretzel,cx-12,y0+11,{k:[74,34,12],b:[190,108,42],l:[232,164,88],d:[142,74,26],w:WH})}
 if(k==='tie'){points(c,WH);const L=c.F?26:32;for(let j=0;j<5;j++)for(let i=-3;i<=3;i++){const h=2.6-j*.35,e=Math.abs(i)>h;if(Math.abs(i)<=h+1)c.set(cx+i,y0+5+j,e||j===0||j===4?K:i<0?lt:f)}
  for(let j=0;j<=L;j++){const h=j>L-4?(L-j)*.9:1.6+j/L*2.2;for(let i=-5;i<=5;i++)if(Math.abs(i)<=h+1)c.set(cx+i,y0+10+j,Math.abs(i)>h||j===L?K:mod(j+i,9)<3?lt:i>1?dk:f)}return}
 if(k==='bow'){points(c,WH);return pic(c,HANG.bow,cx-5,y0+4,{k:K,l:lt,b:f,d:dk})}
 if(k==='clergy'){for(let j=-3;j<6;j++)for(let i=-n-2;i<=n+1;i++){const b=Math.round(Math.sqrt(Math.max(0,1-((i+.5)/(n+3))**2))*3),q=j-b;if(q>-3&&q<3)c.set(cx+i,y0+j,q===2?[10,8,14]:i>=-3&&i<3&&j>1?WH:[44,42,54])}return}
 if(k==='scarf'){const T=(i,j,v)=>c.set(cx+i,y0+j,v),L=c.F?28:34;for(let j=0;j<L;j++)for(let i=-10;i<=-2;i++){const e=i===-10||i===-2,b=mod(j,10);if(j>L-5&&mod(i,2))continue;T(i,j+4,e?K:j>L-5?lt:b<3?mix(f,f[0]+f[1]+f[2]>560?[190,60,60]:WH,.7):i>-5?dk:f)}
  for(let i=-n-7;i<n+7;i++){const u=(i+.5)/(n+7),b=Math.round(Math.sqrt(1-u*u)*5);for(let j=-5;j<5;j++){const v=mod(j*2-i,9);T(i,j+b,j===4||j===-5||Math.abs(u)>.94?K:v===0?dk:j<-1?lt:u>.35?dk:f)}}return}
 /* a rope of feathers: a soft, ragged edge and short strokes all lying the same way */
 if(k==='boa'){const q=curve(c.F?13:17,c.F?17:21,.55),R=9,x0=-(c.F?13:17)-R,x1=-x0,y1=(c.F?17:21)+R,on=(i,j)=>{let d=99;for(const [x,y] of q){const e=Math.hypot(x-i,(y-j)*1.05);if(e<d)d=e}return d<3.6+(mod(i*2+j*3,5)<2?1.7:0)+hash(i,j)*.5};
  for(let j=-R;j<=y1;j++)for(let i=x0;i<=x1;i++){if(on(i,j)){const v=mod(i+j*2+Math.floor(j/3),6);c.any(cx+i,y0+j,v===0?mix(f,WH,.62):v===1?lt:v===4?dk:i>7?mix(f,INK,.18):f)}else if(on(i-1,j)||on(i+1,j)||on(i,j-1)||on(i,j+1))c.any(cx+i,y0+j,K)}return}
 if(k==='lei'){const q=curve(w,d+3,.6);let n0=0;q.forEach(([x,y],i)=>{c.set(cx+x,y0+y+1,[40,120,58]);if(i%2)c.set(cx+x,y0+y+3,[30,92,46])});q.forEach(([x,y],i)=>{if(i%5!==2)return;const p=[[255,92,168],[252,250,246],[255,150,50],[250,206,60]][n0++%4];for(let b=-1;b<5;b++)for(let a=-1;a<5;a++)if((HANG.flower[b]||'')[a]!=='.'&&(HANG.flower[b]||'')[a]||[[-1,0],[1,0],[0,-1],[0,1]].some(([u,v])=>{const t=(HANG.flower[b+v]||'')[a+u];return t&&t!=='.'})){const t=(HANG.flower[b]||'')[a];c.set(cx+x+a-2,y0+y+b-1,t==='p'?p:t==='y'?(p[2]<80&&p[0]===250?[222,70,50]:[250,190,40]):[60,24,40])}})}}
/* ---------- collars and hoods ---------- the parts of an outfit that show who it is at the neck */
const COLLAR={
 /* the metal ring a space helmet locks into */
 space(c){const n=c.n+(c.F?7:8);for(let j=-4;j<9;j++)for(let i=-n;i<n;i++){const u=(i+.5)/n,b=Math.round(Math.sqrt(Math.max(0,1-u*u))*4),q=j-b;if(q<-3||q>3)continue;const e=q===-3||q===3||i===-n||i===n-1;c.any(c.cx+i,c.y+j,e?INK:q===0?[96,102,124]:mix(u<-.3?[236,240,250]:u<.3?[196,202,218]:[142,148,170],INK,q>0?.15:0))}},
 turtle(c){const f=c.main,n=c.n+1,K=mix(f,INK,.75);for(let j=-6;j<6;j++)for(let i=-n-1;i<=n;i++){const b=Math.round(Math.sqrt(Math.max(0,1-((i+.5)/(n+1.5))**2))*2),q=j-b;if(q>3||j<-6)continue;c.any(c.cx+i,c.y+j,i===-n-1||i===n||q===3?K:q===2?mix(f,INK,.3):mod(i,3)===0?mix(f,INK,.28):mix(f,WH,i<0?.2:.08))}},
 hoodie(c){const f=c.main,K=mix(f,INK,.78),rx=c.F?16:20,ry=9;for(let j=-11;j<=10;j++)for(let i=-rx-1;i<=rx;i++){const u=(i+.5)/rx,v=j/ry,d=u*u+v*v,e=((i+.5)/(c.n+2.5))**2+((j+3)/7.5)**2;if(d>1.12||e<.8)continue;c.any(c.cx+i,c.y+j,d>.93||e<1.08?K:u<-.25?mix(f,WH,.2):u>.4?mix(f,INK,.3):mix(f,WH,.05))}
  const y=c.y+31,w=c.F?9:12;for(let j=0;j<11;j++)for(const s of[-1,1]){const x=w-(j<5?4-j:0)+(j>=5?1:0)-1;c.set(c.cx+(s<0?-1-x:x),y+j,K)}for(let i=-w+4;i<w-4;i++)c.set(c.cx+i,y,K)},
 shirt(c){points(c,mix(c.main,WH,.28))},
 track(c){const f=c.main,n=c.n+2,K=mix(f,INK,.75);for(let j=-5;j<5;j++)for(let i=-n-1;i<=n;i++){const b=Math.round(Math.sqrt(Math.max(0,1-((i+.5)/(n+1.5))**2))*3),q=j-b;if(q>2)continue;if(Math.abs(i+.5)<2.6-(5-j)*.0&&j>1)continue;c.any(c.cx+i,c.y+j,i===-n-1||i===n||q===2?K:q===0?c.col:f)}}};
/* ---------- the hand that comes to the head ---------- from the wrist W up to the head: a salute's fingertips stop at the brow, a cupped
   hand stands at the ear. put(i, j, part): h lit, s skin, d shade, k line, and a (lit), b, c (shade) for the last of the forearm, which may be in a sleeve */
const CUP=['.kkkkk.....','khhsskkk...','khhkssksk..','.khkhkskdk.','.khkhkskdk.','..khkhksddk','..khhsssddk','.kkhssssddk','khhssssssdk','khssssssddk','.kkkssssddk','....kssssdk','....kkkkkkk'];
function headhand(k,wx,wy,edge,brow,ear,put){const limb=(ax,ay,bx,by,w,part,open)=>{const l=Math.hypot(bx-ax,by-ay)||1,ux=(bx-ax)/l,uy=(by-ay)/l,at=(i,j)=>{const t=(i-ax)*ux+(j-ay)*uy,n=(i-ax)*uy-(j-ay)*ux;return [t/l,-n]};
  const on=(i,j)=>{const [t,n]=at(i,j);return t>=0&&t<=1&&Math.abs(n)<=w(t)};for(let j=Math.floor(Math.min(ay,by))-9;j<Math.max(ay,by)+9;j++)for(let i=Math.floor(Math.min(ax,bx))-9;i<Math.max(ax,bx)+9;i++){if(on(i,j)){const [t,n]=at(i,j);put(i,j,part(t,n))}else if(on(i-1,j)||on(i+1,j)||on(i,j-1)||on(i,j+1)){const t=at(i,j)[0];if(t>0&&(t<=1||!open))put(i,j,'k')}}};
 const arm=(bx,by)=>{const l=Math.hypot(wx-bx,wy-by)||1;limb(wx+(wx-bx)/l*4,wy+(wy-by)/l*4,bx,by,()=>4.4,(t,n)=>n>2.4?'a':n<-2?'c':'b',1)};
 if(k==='salute'){const tx=edge-2,ty=brow,l=Math.hypot(wx-tx,wy-ty),q=Math.min(1,18/l),mx=tx+(wx-tx)*q,my=ty+(wy-ty)*q;if(l>18)arm(mx-(wx-mx)/l*3,my-(wy-my)/l*3);
  limb(mx,my,tx,ty,t=>t<.12?3.6:t<.5?4.8:t<.82?4:2.4,(t,n)=>t>.45&&(Math.abs(n-1.6)<.5||Math.abs(n+1.2)<.5)?'k':n>1.6?'h':n<-2.4?'d':'s');return}
 const x0=edge-3,y0=ear-7;arm(x0+8,y0+11);CUP.forEach((l,j)=>[...l].forEach((v,i)=>{if(v!=='.')put(x0+i,y0+j,v)}))}
/* flies, wings up, round someone who smells. put(i, j, colour) */
const FLY=['ww....ww','wvw..wvw','.wvkkvw.','..rkkr..','..kggk..','..kggk..','...kk...'];
function flies(put){[[8,10],[2,31],[17,24],[5,52],[78,8],[87,26],[74,27],[84,49]].forEach(([x,y],n)=>FLY.forEach((l,j)=>[...l].forEach((v,i)=>{const c={w:[214,226,240],v:[150,168,196],k:[24,20,32],g:[74,98,60],r:[226,52,44]}[v];if(c)put(x+i,y+j+(n%2&&j<2?1:0),c)})))}
/* a star round one eye, and a skin of scales */
const STAR=['.......#.......','......###......','......###......','.....#####.....','###############','.#############.','...#########...','....#######....','...#########...','...####.####...','..###.....###..','.##.........##.'];
window.LKPRINT={flies,STAR,PRINT,TRIBAL,neck,NECKS:['gold','silver','crucifix','nuts','pretzel','tie','bow','clergy','scarf','boa','lei'],COLLAR,headhand};
})();
