/* ===================== PRINTS =====================
   What is drawn straight on a figure's own pixels (models.js), after the outfit has been laid on the body: cloth patterns, what hangs
   round the neck, collars, tattoos, and the hand that comes to the head. A flat drawing bent round the body loses anything small: a star
   turns into a smudge, a chain into dashes. So small things are laid out here pixel by pixel, on the card's own grid.

   A pattern is a function (x, y, c) that gives a pixel its colour, or null to leave the cloth as it is. x counts from the middle of the
   body, y down from the chin; c: {a, b} the outfit's two colours, k a dark line, h a light one, as [r,g,b].
   A pattern of looks.js with no line in PRINT is still drawn flat by looks.js. */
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
 stripes:(x,y,c)=>mod(y-2,8)<4?c.b:null,
 split:(x,y,c)=>x>=0?c.b:null,
 tiger:(x,y,c)=>{const s=x<0?1:0,u=Math.abs(x+.5),j=Math.floor((y+u*.42+s*2)/7),v=(y+u*.42+s*2)-j*7,h=hash(j,s+5),e=3+h*7,w=Math.min(3.4,(u-e)*.42)+Math.sin(u*.55+h*6)*.6;return u>e&&v<w?c.b:null},
 camo:(x,y,c)=>{const f=(i,j)=>Math.sin(i*.23+Math.sin(j*.31)*1.7)+Math.sin(j*.27+Math.sin(i*.19+2)*1.9)+Math.sin((i+j)*.17+1)*.6,X=Math.floor(x/2)*2,Y=Math.floor(y/2)*2;return f(X+90,Y+40)>1.05?mix(c.a,INK,.72):f(X,Y+7)>.72?c.b:f(X+37,Y+71)>.5?mix(c.a,INK,.4):null},
 splat:(x,y,c)=>{let o=null;const I=Math.floor(x/13),J=Math.floor(y/13);for(let j=J-1;j<=J+1;j++)for(let i=I-1;i<=I+1;i++){const X=i*13+3+hash(i,j)*7,Y=j*13+3+hash(j,i+9)*7,r=2+hash(i+3,j)*3,d=Math.hypot(x-X,y-Y),t=Math.atan2(y-Y,x-X),z=[c.b,WH,mix(c.b,c.a,.4)][Math.floor(hash(i,j+4)*3)];if(d<r+Math.sin(t*5+i*2)*.7||Math.abs(x-X)<.8&&y>Y&&y<Y+r*2.1||Math.hypot(x-X-r*1.5,y-Y+r*.7)<1.1||Math.hypot(x-X+r*1.4,y-Y-r)<1)o=z}return o},
 clay:(x,y,c)=>{const I=Math.floor(x/14),J=Math.floor(y/13);for(let j=J-1;j<=J+1;j++)for(let i=I-1;i<=I+1;i++){if(hash(i,j+2)<.3)continue;const X=i*14+4+hash(i,j)*7,Y=j*13+4+hash(j,i+9)*6,r=1.8+hash(i+3,j)*2.4,d=Math.hypot((x-X)*.9,y-Y);if(d<r||Math.hypot(x-X-r*1.2,y-Y-r)<r*.5)return d<r*.5?mix(c.b,INK,.16):c.b}return null},
 cow:(x,y,c)=>{const I=Math.floor(x/16),J=Math.floor(y/14);for(let j=J-1;j<=J+1;j++)for(let i=I-1;i<=I+1;i++){if(hash(i+1,j+2)<.18)continue;const X=i*16+5+hash(i,j)*6+(mod(j,2)?8:0),Y=j*14+4+hash(j,i+9)*6,t=Math.atan2(y-Y,x-X),n=hash(i,j)*6,r=3.8+hash(i+3,j)*2.6+Math.sin(t*2+n)*1.5+Math.sin(t*3+n*2)*.9;if(Math.hypot(x-X,y-Y)<r)return c.b}return null},
 cells:(x,y,c)=>{const j=Math.floor(y/11),X=x+(mod(j,2)?6:0),i=Math.floor(X/12),d=Math.hypot(mod(X,12)-5-hash(i,j)*2,mod(y,11)-5),r=3.4+hash(j,i)*1.3,K=mix(c.b,INK,.6);return d<1.2?K:d<r?mix(c.b,WH,.28):d<r+1.1?K:null},
 /* these belong to an outfit, not to the pattern menu */
 net:(x,y,c)=>mod(x+y,6)===0||mod(x-y,6)===0?c.a:null,
 poncho:(x,y,c)=>{const v=y-9;if(v<0)return null;const q=mod(v,17);if(q===0||q===10)return c.b;if(q>1&&q<9){const z=mod(q-2+Math.abs(mod(x,8)-4),7);return z<2?WH:z<4?c.b:null}return null},
 fur:(x,y,c)=>{const q=y+Math.floor(hash(x,7)*6),v=mod(q,6),h=hash(x,Math.floor(q/6)+31);return h<.3&&v<4?mix(c.a,INK,v===3?.42:.26):h>.76&&v<4?mix(c.a,WH,v===0?.42:.24):v===5&&h>.5?mix(c.a,INK,.14):null}
};
/* ---------- outfits ---------- the ones whose small parts are drawn straight on the figure: numbers, buttons, stripes, bones, lacing.
   OUT[outfit](q, K) gives a pixel its colour: null for bare skin, undefined to leave it as looks.js has it. q: {t} the part (1 trunk, 3 upper
   arm, 4 forearm), {x, y} as in a pattern, {u} how far out (1: the side of the chest), {b} how far down (6.35: the belt), {v, r} along and
   round an arm, {s} -1 or 1 for the side, {skin} bare as it stands. K: {a, b} the two colours, {k} a dark line, {lt, dk} a lighter and a
   darker main colour, {w} the chest's half width in pixels, {n} the neck's, {F} */
const crew=(q,w=.42,d=.95)=>q.u<w&&q.b<d*Math.sqrt(1-(q.u/w)**2),vee=(q,w,d)=>q.b<d&&q.u<w*(1-q.b/d),at=(rows,x,y)=>(rows[y]||'')[x];
const sleeve=(q,c,to=.62)=>q.skin&&q.v>to?undefined:c;/* a short sleeve ends where looks.js ends it */
const ONE=['..kkkk.','.kbbbk.','kbbbbk.','kbbbbk.','kkkbbk.','..kbbk.','..kbbk.','..kbbk.','..kbbk.','..kbbk.','.kkbbkk','.kbbbbk','.kbbbbk','.kkkkkk'];
const drape=(q,K,c,t)=>{if(q.t===3)return q.v<.2?c:q.v<.27?t:undefined;if(q.t!==1)return undefined;const e=Math.min(1.5,(q.u-.2)*2.1);return q.u>.2&&q.b<e?c:q.u>.12&&q.b<e+.22?t:undefined};
const clasp=(q,K)=>{const x=Math.abs(q.x+.5),y=q.y;if(x>K.n-1&&x<K.n+3&&y>3&&y<8)return x>K.n+2||y===4||y===7||x<K.n?K.k:K.gold;const c=6+Math.round(3*(1-(x/K.n)**2));return x<K.n&&(y===c||y===c+1)?y===c?K.gold:mix(K.gold,INK,.45):undefined};
const SHIELD=['kkkkkkkkkkkkkkkkkkk','kbbbbbbbbbbbbbbbbbk','kbbbbbbbbbbbbbbbbbk','.kbbbbbbbbbbbbbbbk.','.kbbbbbbbbbbbbbbbk.','.kbbbbbbbbbbbbbbbk.','..kbbbbbbbbbbbbbk..','..kbbbbbbbbbbbbbk..','...kbbbbbbbbbbbk...','...kbbbbbbbbbbbk...','....kbbbbbbbbbk....','.....kbbbbbbbk.....','......kbbbbbk......','.......kbbbk.......','........kbk........','.........k.........'];
const MEDAL=['...kkkkk...','.kklllbbkk.','.kllbbbbbk.','kllbbkbbbdk','klbbkkkbbdk','klbkkkkkbdk','kbbbkkkbbdk','kbbbkbkbddk','.kbbbbbbdk.','.kkbbbddkk.','...kkkkk...'];
const DEER=['b.b...','bbb..b','.b...b','.bbbb.','.bbbb.','.b..b.','.b..b.'],TREE=['..b..','.bbb.','.bbb.','bbbbb','bbbbb','..b..','..b..'];
const PATCH=[['kkkkkkkkkk','kwwwwwwwwk','kwkkkkkkwk','kwkwkkwkwk','kwkwkkwkwk','kwkkwwkkwk','kwwkkkkwwk','kwwkwkwwwk','kwwwwwwwwk','kkkkkkkkkk'],['..kkkk..','.krrrrk.','krrwwrrk','krwrrwrk','krwrrwrk','krrwwrrk','.krrrrk.','..kkkk..'],['....kkkkk','...kbbbk.','..kbbbk..','.kbbbkkk.','kbbbbbbk.','kkkkbbk..','..kbbk...','.kbbk....','.kbk.....','.kk......'],['kkkkkkkkkkk','kbbbbbbbbbk','kbwwbwbwwbk','kbbbbbbbbbk','kkkkkkkkkkk']];
const PELVIS=['.bbbb...bbbb.','bbbbbbbbbbbbb','bbbkbbbbbkbbb','.bbbbkbkbbbb.','..bbbbbbbbb..','...bb.k.bb...','....bbbbb....'];
const vest=(q,K)=>{if(q.t===3||q.t===4)return q.t===4&&q.v>.86?undefined:WH;if(q.t!==1||q.b>6.35)return undefined;if(vee(q,.26,1.1))return null;const x=q.x;
 if(vee(q,.42,3.5))return x===2?mix(WH,INK,.22):(x===0||x===-1)&&q.y>9&&mod(q.y,7)<2?K.b:WH;if(vee(q,.62,4.1))return vee(q,.45,3.72)?K.k:K.dk;
 if(x===1)return K.k;if((x===-1||x===-2)&&q.y>33&&mod(q.y,6)<2)return K.b;if(q.u>.42&&q.u<.8&&Math.abs(q.y-42)<1)return K.k;return K.a};
/* a jacket that hangs open: f colours the cloth; long ones show the trunks under them */
const open_=(q,K,w,f,long)=>{if(q.t===3||q.t===4)return undefined;if(q.t!==1||q.b>6.35&&!long)return undefined;const e=Math.max(3,Math.round(K.w*w)),x=Math.abs(q.x+.5);if(x<e)return q.b>6.35?K.dk:null;return x<e+1?K.k:f(x,e)};
/* a suit's front: the shirt, two lapels with a notch, one button */
const lapels=(q,K,long)=>{if(q.t!==1||q.b>5&&!long)return undefined;if(vee(q,.16,.9))return null;const x=Math.abs(q.x+.5),i=K.w*.32*(1-q.b/4.4),o=K.w*(q.b<1.5?.5+q.b*.05:.68*(1-(q.b-1.5)/3.1));if(q.b<4.4&&x<i)return q.x===0?mix(WH,INK,.2):WH;if(q.b<4.5&&x<o)return x>o-1||x<i+1?K.k:q.b>1.3&&q.b<1.5?K.k:K.dk;if(q.b>=4.4&&q.x===0)return K.k;return !long&&q.b>4.55&&q.b<4.85&&(q.x===-1||q.x===-2)?K.k:K.a};
const studsOn=(q,K)=>{const X=Math.round(K.w*.42),d=Math.abs(q.x+.5)-X;return d>=0&&d<2.5&&[24,25,26,35,36,37].includes(q.y)?q.y%11===4||d>1.5?mix(K.b,INK,.4):K.b:null};
const OUT={
 jersey(q,K){if(q.t===3)return sleeve(q,q.v>.4&&q.v<.56?K.b:K.a);if(q.t!==1||q.b>6.35)return undefined;if(vee(q,.34,1.05))return null;if(vee(q,.46,1.5))return K.b;if(q.b>5.5&&q.b<6)return K.b;
  if(!K.mark)for(const X of[-9,2]){const v=at(ONE,q.x-X,q.y-17);if(v&&v!=='.')return v==='k'?K.k:K.b}return K.a},
 ref(q,K){const c=mod(q.x+2,8)<4?K.b:K.a;if(q.t===3)return sleeve(q,c);if(q.t!==1||q.b>6.35)return undefined;return vee(q,.34,1.5)?null:c},
 shirt(q,K){if(q.t===3)return sleeve(q,K.a);if(q.t!==1||q.b>6.35)return undefined;if(vee(q,.3,1.25))return null;if(q.x===2&&q.b>1)return K.k;if((q.x===-1||q.x===0)&&q.y>13&&mod(q.y,9)<2)return q.x||!mod(q.y,9)?WH:mix(WH,INK,.35);return K.a},
 varsity(q,K){if(q.t===3)return K.b;if(q.t===4)return q.skin&&q.v>.8?undefined:q.v>.76?(mod(q.x,3)?K.a:K.dk):K.b;if(q.t!==1||q.b>6.35)return undefined;if(crew(q,.36,.6))return null;if(crew(q,.47,.98))return mod(q.x,3)?K.b:mix(K.b,INK,.4);if(q.b>5.75)return mod(q.x,3)?K.b:mix(K.b,INK,.4);
  if(q.x===2)return K.k;if((q.x===-1||q.x===-2)&&q.y>13&&mod(q.y,9)<2)return q.x+2||!mod(q.y,9)?mix(WH,INK,mod(q.y,9)?.3:0):WH;const x=Math.abs(q.x+.5),d=q.y-(41-Math.floor((x-9)*.6));return x>9&&x<K.w*.8&&d>=0&&d<4?d===0||d===3?K.k:K.b:K.a},
 cape(q,K){const c=q.t===1&&clasp(q,K);return c||(drape(q,K,K.a,K.b)??(q.t===1&&q.b<6.35||q.t===3?null:undefined))},
 hero(q,K){const c=q.t===1&&clasp(q,K);if(c)return c;const d=drape(q,K,K.b,mix(K.b,INK,.4));if(d)return d;if(q.t===3)return K.a;if(q.t!==1)return undefined;if(q.b>6.2)return K.a;if(crew(q,.36,.8))return null;if(q.b>5.6&&q.b<6.2)return Math.abs(q.x+.5)<4?(Math.abs(q.x+.5)>3?K.k:mix(K.b,WH,.6)):K.b;const v=at(SHIELD,q.x+9,q.y-13);return v==='k'?K.k:v==='b'?K.b:K.a},
 knit(q,K){if(q.t===4&&q.v>.72)return q.skin?undefined:mod(q.x,2)?K.b:mix(K.b,INK,.3);if(q.t===1&&q.b>6.35||![1,3,4].includes(q.t))return undefined;if(q.t===1&&crew(q,.36,.6))return null;if(q.t===1&&crew(q,.47,.98)||q.t===1&&q.b>5.95)return mod(q.x,2)?K.b:mix(K.b,INK,.3);
  const y=mod(q.y-10,28);if(y===0||y===10||y===17||y===27)return WH;if(y>1&&y<9){const i=Math.floor((q.x+5)/10),v=at(mod(i,2)?TREE:DEER,mod(q.x+5,10)-2,y-2);return v==='b'?K.b:K.a}if(y===12||y===14)return mod(q.x+(y===14?2:0),4)===0?WH:K.a;if(y>19&&y<25)return mod(Math.abs(mod(q.x,8)-4)+y,5)<2?K.b:K.a;return K.a},
 corset(q,K){if(q.t!==1||q.b>6.3)return q.t>2?null:undefined;const d=(q.u-.45)/.5,e=2.1-.62*Math.sqrt(Math.max(0,1-d*d));if(q.b<e)return null;if(q.b<e+.24)return K.b;const x=Math.abs(q.x);if(x<=4){const z=Math.abs(mod(q.y,7)-3);return x===4?K.k:x===z||x===z+1&&z<3?K.b:K.dk}for(const w of[.42,.7,.92])if(Math.abs(Math.abs(q.x+.5)-Math.round(K.w*w)+.5)<.6)return K.k;return K.a},
 skeleton(q,K){const D=mix(K.b,INK,.35);if(q.t===3||q.t===4){if(q.skin&&q.v>.7)return undefined;const r=q.r,e=q.v<.12||q.v>.8;if(q.t===3)return q.v>.08&&q.v<.93&&Math.abs(r)<(e?.62:.36)?K.b:K.a;return q.v>.06&&q.v<.74&&(Math.abs(r-.42)<.2||Math.abs(r+.42)<.2)?K.b:K.a}
  if(q.t!==1)return undefined;if(crew(q,.36,.8))return null;const x=Math.abs(q.x),u=q.u,y=q.y;if(y>44){const v=at(PELVIS,q.x+6,y-47);return v==='b'?K.b:v==='k'?D:x<=1&&y<47?K.b:K.a}
  if(u<.66&&Math.abs(y-7+u*3)<1.1&&x>1)return K.b;if(x<=1&&y>7&&y<46)return y>31&&mod(y,4)===3?K.a:x?K.b:y<24?mix(K.b,WH,.4):K.b;
  for(let i=0;i<5;i++){const w=[.74,.84,.86,.78,.6][i],c=12+i*5+Math.round(5*(u/w)**2);if(u<w&&x>1&&(y===c||y===c+1&&i<4))return q.x>K.w*.4?D:K.b}return K.a},
 mummy(q,K){if(q.t===5)return undefined;const j=Math.floor(q.y/12),z=mod(Math.round(q.y+(mod(j,2)?.16:-.13)*q.x*(q.t>2?1.6:1)),6);return z===0?mix(K.a,INK,.42):z===1?mix(K.a,WH,.4):z===5?mix(K.a,INK,.14):K.a},
 straps(q,K){if(q.t>2)return null;if(q.t!==1||q.b>6.3)return undefined;const m_=at(MEDAL,q.x+5,q.y-22),v=K.mark&&m_==='k'&&Math.abs(q.x)<4&&Math.abs(q.y-27)<4?'b':m_;if(v&&v!=='.')return {k:mix(K.b,INK,.72),l:mix(K.b,WH,.5),b:K.b,d:mix(K.b,INK,.3)}[v];const x=Math.abs(q.x+.5),c=(K.n+3)*(1-(q.y+1)/25),d=x-c;return q.y<23&&d>-2.6&&d<2.6?Math.abs(d)>1.7?K.k:q.x<0?K.lt:K.a:null},
 battle(q,K){if(q.t===3)return q.v<.13+mod(q.x,3)*.03?K.a:null;if(q.t===4)return null;if(q.t!==1||q.b>6.35)return undefined;const e=Math.round(K.w*(q.b<1.2?.36:.42)),x=Math.abs(q.x+.5);if(x<e)return null;if(x<e+1)return K.k;if(x<e+2)return K.lt;
  const c=Math.round(K.w*.72);for(const [i,X,y] of[[0,-c-5,22],[1,-c-4,36],[2,c-4,16],[3,c-5,34]]){const v=at(PATCH[i],q.x-X,q.y-y);if(v&&v!=='.'&&x>=e+2)return {k:INK,w:WH,b:K.b,r:[214,48,44]}[v]}return K.a},
 waist:vest,
 vampire(q,K){const c=q.t===1&&clasp(q,K);if(c)return c;return drape(q,K,K.a,K.b)??vest(q,K)},
 toga:q=>q.t>2?q.t===3&&q.s<0&&q.v<.2?undefined:null:undefined,
 strait(q,K){if(q.t===3||q.t===4)return q.t===3||!(q.skin&&q.v>.8)?K.a:undefined;if(q.t!==1)return undefined;if(crew(q,.36,.6))return null;if(crew(q,.44,.85))return K.dk;
  const y=q.y-13,i=Math.floor(y/10),j=y-i*10;if(i>=0&&i<4&&j<5&&q.y<47){const x=q.x;if(Math.abs(x)<4&&j<5){const e=Math.abs(x)===3||j===0||j===4;return e?[214,220,232]:j===2?[96,102,122]:K.k}return j===0||j===4?K.k:j===1?mix(K.b,WH,.25):K.b}return q.x===0&&q.y<48?K.k:K.a},
 biker(q,K){if(q.t===3||q.t===4)return q.t===3||!(q.skin&&q.v>.8)?K.a:undefined;if(q.t!==1||q.b>6.35)return undefined;const e=Math.round(K.w*.36),x=Math.abs(q.x+.5),l=e+Math.max(0,Math.min(K.w*.36,(3-q.b)*K.w*.17));if(x<e)return null;if(q.b<3){if(x<l)return K.lt;if(x<l+1)return K.k}return q.b>5.95?K.dk:K.a},
 top(q,K){return q.t!==1||q.b<2.7?undefined:q.b<4.75?K.a:q.b<5.05?K.b:q.b<6.3?null:undefined},
 /* jackets open down the front: e is where the edge is, in pixels from the middle */
 jacket(q,K){return open_(q,K,.36,(x,e)=>x<e+2||q.b<1.7&&x<K.w*.62-(q.b>1.2?(q.b-1.2)*K.w*.3:0)?K.b:q.b>5.95?K.dk:K.a)},
 studs(q,K){return OUT.jacket(q,K)},
 vest(q,K){return q.t>2?null:open_(q,K,.42,(x,e)=>x<e+2?K.b:q.b<2.4&&q.u>.82-(2.4-q.b)*.12?null:q.b>6.05?K.dk:K.a)},
 robe(q,K){return q.t===3||q.t===4?undefined:open_(q,K,.28,(x,e)=>x<e+K.w*.24?K.b:x<e+K.w*.24+1?mix(K.b,INK,.45):K.a,1)},
 feather(q,K){return OUT.robe(q,K)},
 /* a wide shaggy collar all the way down the front, and cuffs to match */
 furcoat(q,K){const r=[0,1,1,2,1,0][mod(q.y,6)];return q.t===4?q.skin&&q.v>.8?undefined:q.v>.74?K.b:K.a:q.t>2?undefined:open_(q,K,.17,(x,e)=>x<e+K.w*(q.b<2?.4:.4-Math.min(.12,(q.b-2)*.05))+r?K.b:K.a,1)},
 suit(q,K){return lapels(q,K)},tux(q,K){return lapels(q,K)},
 trench(q,K){if(q.t===1&&q.b>5.2&&q.b<5.8)return Math.abs(q.x+.5)<4?Math.abs(q.x+.5)>3||q.b<5.33||q.b>5.68?K.b:K.dk:K.dk;const v=lapels(q,K,1);return v===K.a&&studsOn(q,K)||v},
 minis(q,K){const v=lapels(q,K,1);return v===K.a&&studsOn(q,K)||v},
 track(q,K){if(q.t!==1||q.b>6.35)return undefined;const x=Math.abs(q.x+.5);if(x<1)return mod(q.y,2)?[206,212,224]:K.k;const d=q.y-(12+Math.round((K.w*.86-x)*.42));return x<K.w*.86&&d>=0&&d<4?K.b:K.a},
 jumpsuit(q,K){if(q.t!==1)return undefined;if(crew(q,.36,.7))return null;if(q.b>5.95&&q.b<6.35)return K.k;if(q.x===0||q.x===-1)return q.b<5.95&&q.b>.6?q.x&&mod(q.y,2)?mix(K.b,INK,.35):K.b:K.a;const X=Math.round(K.w*.32);return q.x>=X&&q.x<X+7&&q.y>12&&q.y<16?K.b:K.a},
 rash(q,K){if(q.t===3)return K.b;if(q.t!==1||q.b>6.35)return undefined;if(crew(q,.36,.65))return null;if(crew(q,.44,.95))return K.b;const e=.8-.2*Math.sin(Math.min(1,q.b/6)*Math.PI);return q.u>e?K.b:q.u>e-.05?K.k:K.a},
 general(q,K){const G=K.b,D=mix(G,INK,.4);if(q.t===3)return q.v<.2?(mod(q.x,2)&&q.v>.13?D:G):K.a;if(q.t!==1||q.b>6.35)return undefined;if(crew(q,.4,.5))return G;const x=Math.abs(q.x+.5),y=mod(q.y-9,7),w=Math.round(K.w*(.72-q.b*.04));if(q.y>8&&q.y<44){if(x<2&&y<3)return y===1&&x<1?mix(G,WH,.55):G;if(x<w&&y<2)return y?D:G;if(x>=w&&x<w+2&&y<3)return G}return x<1?K.k:K.a},
 gi(q,K){if(q.t!==1)return undefined;const D=mix(K.b,INK,.45),x=q.x+.5,w=K.w;if(q.b>5.7&&q.b<6.45)return Math.abs(x)<4?(Math.abs(x)>3?D:mix(K.b,WH,.2)):q.b<5.82||q.b>6.32?D:K.b;
  if(q.b>=6.45){for(const [X,l] of[[-4,9],[3,12]]){const d=x-X-(X<0?-1:1)*(q.y-49)*.18;if(q.y-49<l&&Math.abs(d)<2.6)return Math.abs(d)>1.6||q.y-49>=l-1?D:K.b}return K.a}
  const c=-K.n-1+(w*.42+K.n+1)*q.b/5.7,d=x-c,e=K.n+1-(K.n+2)*q.b/3.1,f=x-e;if(Math.abs(d)<3.1)return Math.abs(d)>2.1?D:K.b;if(d>0&&q.b<3.1&&Math.abs(f)<3.1)return Math.abs(f)>2.1?D:K.b;return d>0&&f<0&&q.b<2.6?null:K.a},
 poncho(q,K){const N=mix(K.a,INK,.6);if(q.t===3)return K.a;if(q.t===4)return q.v<.2?(mod(q.x,2)?K.b:mix(K.b,INK,.4)):q.skin&&q.v>.75?undefined:N;if(q.t!==1)return undefined;if(vee(q,.34,1.05))return null;if(vee(q,.44,1.4))return K.b;const e=6.55-q.u*1.35;return q.b<e?K.a:q.b<e+.25?K.b:q.b<e+.6?(mod(q.x,2)?K.b:N):N},
 armor(q,K){if(q.t!==1)return undefined;if(crew(q,.4,.6))return null;if(crew(q,.5,1))return K.dk;if(q.b>6.35)return mod(q.x,6)<1?mix(K.b,INK,.6):mod(q.x,6)<3?mix(K.b,INK,.2):K.b;const y=mod(q.y-10,7);if(q.y<10)return K.a;return y===0?K.k:y===1?K.lt:y>2&&y<5&&mod(q.x+Math.floor((q.y-10)/7)*2,5)<2?K.b:K.a},
 plate(q,K){return q.t===1&&q.b>7?K.a:undefined},
 fur(q,K){if(q.t>2)return null;if(q.t!==1)return undefined;const m=(q.x+.5)/K.w,e=.35+(m+.8)*1.15+hash(q.x,1)*.35;if(m<-.86&&q.b<1.6||q.b<e)return null;const k=Math.floor(hash(q.x,3)*6),h=hash(q.x,Math.floor((q.y+k)/6)),t=mod(q.y+k,6);return h<.3&&t<5?K.dk:h>.74&&t<4?K.lt:K.a},
 maid(q,K){return q.t===1&&q.b>6?(q.b<6.35?K.a:q.u<.74?K.b:q.u<.79?mix(K.b,INK,.35):K.a):undefined},
 apron(q,K){if(q.t===3)return sleeve(q,K.b);if(q.t!==1)return undefined;const u=q.u,b=q.b;if(b<1.7){if(u>.34&&u<.46&&b>.1)return K.a;return crew(q,.34,.7)?null:K.b}const w=b<3?.6:.6+.6*Math.min(1,(b-3)/1.3)**1.5;if(u>w)return K.b;if(b<1.85||u>w-.05&&b<4.2)return K.k;const x=Math.abs(q.x+.5);return x<9&&q.y>33&&q.y<43&&(x>8||q.y===34||q.y===42)?K.k:K.a},
 braces(q,K){if(q.t>2)return null;if(q.t!==1||q.b>6.35)return undefined;const d=Math.abs(q.x+.5)-Math.round(K.w*.5);if(d<-2||d>2)return null;return q.b>5.5?(d===-2||d===2||q.b<5.62?mix(K.gold,INK,.5):K.gold):d===-2||d===2?K.k:q.x<0&&d>0?K.lt:K.a},
 harness(q,K){if(q.t>2)return null;if(q.t!==1||q.b>6.3)return undefined;const x=Math.abs(q.x+.5),y=q.y,r=Math.hypot(x,y-20),G=K.gold;if(r<5.2)return r>4.2||r<2?mix(G,INK,.6):y<19?mix(G,WH,.45):G;const lin=(x0,y0,x1,y1)=>{const l=Math.hypot(x1-x0,y1-y0);return x>=Math.min(x0,x1)-1&&x<=Math.max(x0,x1)+1?Math.abs((x-x0)*(y1-y0)-(y-y0)*(x1-x0))/l:9},
  d=Math.min(lin(K.w*.62,0,2,19),lin(3,21,K.w+1,27),y>22?x:9);return d<1.7?q.x<0&&y<20?K.lt:K.a:d<2.6?K.k:null},
 halter(q,K){if(q.t>2)return null;if(q.t!==1||q.b>6.3)return undefined;const {u,b}=q;if(b<.55)return u<.36?K.b:null;const w=.3+.95*Math.max(0,(b-.5)/2)**1.25,hole=u<.13&&b>1&&b<2.1;if(b>5.05||u>w||hole)return null;return b>4.75||u>w-.09&&b<2.1||u<.2&&b>.85&&b<2.25?K.b:K.a},
 oneshoulder(q,K){if(q.t>2)return null;if(q.t!==1)return undefined;const m=(q.x+.5)/K.w,e=.05+Math.max(0,m+.42)*1.75,w=q.b<2.6?.72+.3*Math.max(0,(q.b-.6)/2)**1.5:2;if(q.b<e||-m>w||q.b>2.6&&0)return null;return q.b<e+.3||-m>w-.08?K.b:K.a},
 gown(q,K){return q.t===3?q.v>.8?K.a:null:undefined},
 hoodie(q,K){if(q.t!==1||q.b>6.35)return undefined;return (Math.abs(q.x+.5)===4.5||Math.abs(q.x+.5)===3.5)&&q.y>9&&q.y<(q.x<0?19:17)?K.b:K.a},
 fursuit(q,K){if(q.t!==1)return undefined;const w=.62*Math.sqrt(Math.max(0,Math.min(1,(q.b-.9)/.9)));if(q.u<w&&q.b>.9){return hash(q.x,Math.floor(q.y/3))>.93?mix(K.b,INK,.22):K.b}const h=hash(q.x,Math.floor((q.y+hash(q.x,3)*5)/5));return h<.24?K.dk:h>.8?K.lt:K.a},
 shell(q,K){return q.t===3?q.v<.62?K.a:null:q.t===4?null:undefined}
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
 /* a rope of feathers: each one a strand across the rope, some longer than others, so the edge is ragged */
 if(k==='boa'){const q=curve(c.F?13:17,c.F?17:21,.55),R=9,x0=-(c.F?13:17)-R,x1=-x0,y1=(c.F?17:21)+R,near=(i,j)=>{let d=99,t=0;q.forEach(([x,y],n)=>{const e=Math.hypot(x-i,(y-j)*1.05);if(e<d){d=e;t=n}});const [x,y]=q[t],s=(i-x)*x/300+(j-y)/20>0?1:0,a=hash(t>>1,s+3);return {d,t,s,on:d<3.3+a*2.7}};
  for(let j=-R;j<=y1;j++)for(let i=x0;i<=x1;i++){const p=near(i,j);if(p.on){const a=hash(p.t,p.s+9),v=p.d<1.1?(p.t%3?f:lt):p.s&&p.d>2.4?(a<.6?dk:f):a<.28?dk:a>.62?(p.s?lt:mix(f,WH,.6)):f;c.any(cx+i,y0+j,i>7?mix(v,INK,.16):v)}else if([[-1,0],[1,0],[0,-1],[0,1]].some(([a,b])=>near(i+a,j+b).on))c.any(cx+i,y0+j,K)}return}
 if(k==='lei'){const q=curve(w,d+3,.6);let n0=0;q.forEach(([x,y],i)=>{c.set(cx+x,y0+y+1,[40,120,58]);if(i%2)c.set(cx+x,y0+y+3,[30,92,46])});q.forEach(([x,y],i)=>{if(i%5!==2)return;const p=[[255,92,168],[252,250,246],[255,150,50],[250,206,60]][n0++%4];for(let b=-1;b<5;b++)for(let a=-1;a<5;a++)if((HANG.flower[b]||'')[a]!=='.'&&(HANG.flower[b]||'')[a]||[[-1,0],[1,0],[0,-1],[0,1]].some(([u,v])=>{const t=(HANG.flower[b+v]||'')[a+u];return t&&t!=='.'})){const t=(HANG.flower[b]||'')[a];c.set(cx+x+a-2,y0+y+b-1,t==='p'?p:t==='y'?(p[2]<80&&p[0]===250?[222,70,50]:[250,190,40]):[60,24,40])}})}}
/* ---------- collars and hoods ---------- the parts of an outfit that show who it is at the neck */
const COLLAR={
 /* the metal ring a space helmet locks into */
 space(c){const n=c.n+(c.F?7:8);for(let j=-4;j<9;j++)for(let i=-n;i<n;i++){const u=(i+.5)/n,b=Math.round(Math.sqrt(Math.max(0,1-u*u))*4),q=j-b;if(q<-3||q>3)continue;const e=q===-3||q===3||i===-n||i===n-1;c.any(c.cx+i,c.y+j,e?INK:q===0?[96,102,124]:mix(u<-.3?[236,240,250]:u<.3?[196,202,218]:[142,148,170],INK,q>0?.15:0))}},
 turtle(c){const f=c.main,n=c.n+1,K=mix(f,INK,.75);for(let j=-6;j<6;j++)for(let i=-n-1;i<=n;i++){const b=Math.round(Math.sqrt(Math.max(0,1-((i+.5)/(n+1.5))**2))*2),q=j-b;if(q>3||j<-6)continue;c.any(c.cx+i,c.y+j,i===-n-1||i===n||q===3?K:q===2?mix(f,INK,.3):mod(i,3)===0?mix(f,INK,.28):mix(f,WH,i<0?.2:.08))}},
 hoodie(c){const f=c.main,K=mix(f,INK,.78),rx=c.F?16:20,ry=9;for(let j=-11;j<=10;j++)for(let i=-rx-1;i<=rx;i++){const u=(i+.5)/rx,v=j/ry,d=u*u+v*v,e=((i+.5)/(c.n+2.5))**2+((j+3)/7.5)**2;if(d>1.12||e<.8)continue;c.any(c.cx+i,c.y+j,d>.93||e<1.08?K:u<-.25?mix(f,WH,.2):u>.4?mix(f,INK,.3):mix(f,WH,.05))}
  const y=c.y+31,w=c.F?9:12;for(let j=0;j<11;j++)for(const s of[-1,1]){const x=w-(j<5?4-j:0)+(j>=5?1:0)-1;c.set(c.cx+(s<0?-1-x:x),y+j,K)}for(let i=-w+4;i<w-4;i++)c.set(c.cx+i,y,K)},
 shirt(c){points(c,mix(c.main,WH,.28))},ref(c){points(c,mix(c.main,INK,.3))},waist(c){points(c,WH)},
 track(c){const f=c.main,n=c.n+2,K=mix(f,INK,.75);for(let j=-5;j<5;j++)for(let i=-n-1;i<=n;i++){const b=Math.round(Math.sqrt(Math.max(0,1-((i+.5)/(n+1.5))**2))*3),q=j-b;if(q>2)continue;if(Math.abs(i+.5)<2.6-(5-j)*.0&&j>1)continue;c.any(c.cx+i,c.y+j,i===-n-1||i===n||q===2?K:q===0?c.col:f)}}};
/* ---------- the hand that comes to the head ---------- from the wrist W up to the head: a salute's fingertips stop at the brow, a cupped
   hand stands at the ear. put(i, j, part): h lit, s skin, d shade, k line, and a (lit), b, c (shade) for the last of the forearm, which may be in a sleeve */
const CUP=['...kkkkkk.....','..khhkhhkkk...','.khhskhskhsk..','.khsskhskhsdk.','khhsskhskhsdk.','khsssksskhsddk','khsssksskssddk','khssssssssssdk','khhsssssssssdk','.khhssssssssdk','..khhsssssssdk','...khhsssssddk','....kssssssddk','....ksssssddk.'];
/* the hand alone, as [x, y, part], for an arm whose elbow is at e; .wrist is where the forearm meets it */
function headhand(k,edge,brow,ear,e){const o=[],put=(i,j,v)=>o.push([i,j,v]);
 if(k==='salute'){/* the back of a flat hand: t runs from the fingertips to the wrist, n across it with the light on the plus side; the thumb lies along the underside */
  const ax=edge-2,ay=brow,l=Math.hypot(e[0]-ax,e[1]-ay)||1,ux=(e[0]-ax)/l,uy=(e[1]-ay)/l,LN=18,at=(i,j)=>{const x=i-ax,y=j-ay;return [x*ux+y*uy,x*uy-y*ux]},hi=t=>t<3?2.2+t*.75:t<13?4.5:4.5-(t-13)*.12,lo=t=>t<4?-1.6-t*.7:t<13?-4.4:-4.4+(t-13)*.12,
   th=(t,n)=>t>6.2&&t<14.5&&n<=lo(t)+.6&&n>=-6.6+Math.max(0,8.4-t)*.9+Math.max(0,t-11.5)*.75,on=(i,j)=>{const [t,n]=at(i,j);return t>=0&&t<=LN&&(n<=hi(t)&&n>=lo(t)||th(t,n))};
  for(let j=Math.floor(ay)-10;j<ay+30;j++)for(let i=Math.floor(ax)-10;i<ax+30;i++){const [t,n]=at(i,j);
   if(on(i,j))put(i,j,t<8.5&&t>.8&&(Math.abs(n-1.6)<.5||Math.abs(n+1.4)<.5)||t>5.6&&t<11.5&&Math.abs(n+4.1)<.5?'k':n>hi(t)-1.3&&t<12?'h':t>8.5&&t<10.6&&(Math.abs(n-3)<.8||Math.abs(n)<.8)?'h':th(t,n)&&n<-5.4||n<lo(t)+1.2&&t>10?'d':'s');
   else if(t<LN&&(on(i-1,j)||on(i+1,j)||on(i,j-1)||on(i,j+1)))put(i,j,'k')}
  o.wrist=[ax+ux*(LN-1),ay+uy*(LN-1),4.6];return o}
 const x0=edge-3,y0=ear-8;CUP.forEach((l,j)=>[...l].forEach((v,i)=>{if(v!=='.')put(x0+i,y0+j,v)}));o.wrist=[x0+8.5,y0+12,4.4];return o}
/* flies, wings up, round someone who smells. put(i, j, colour) */
const FLY=['ww....ww','wvw..wvw','.wvkkvw.','..rkkr..','..kggk..','..kggk..','...kk...'];
function flies(put){[[8,10],[2,31],[17,24],[5,52],[78,8],[87,26],[74,27],[84,49]].forEach(([x,y],n)=>FLY.forEach((l,j)=>[...l].forEach((v,i)=>{const c={w:[214,226,240],v:[150,168,196],k:[24,20,32],g:[74,98,60],r:[226,52,44]}[v];if(c)put(x+i,y+j+(n%2&&j<2?1:0),c)})))}
/* a star round one eye, and a skin of scales */
const STAR=['.......#.......','......###......','......###......','.....#####.....','###############','.#############.','...#########...','....#######....','...#########...','...####.####...','..###.....###..','.##.........##.'];
window.LKPRINT={OUT,flies,STAR,PRINT,TRIBAL,neck,NECKS:['gold','silver','crucifix','nuts','pretzel','tie','bow','clergy','scarf','boa','lei'],COLLAR,headhand};
})();
