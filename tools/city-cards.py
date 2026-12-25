#!/usr/bin/env python3
"""Draws the five home cities that stand behind Battle for Meatopia's cards (city-tech/blood/flip/chaos/beef.webp), in code, on the
same 96x128 grid as the wrestlers (models.js), saved five times as big like their pictures. A wrestler covers the middle and the
name plate the bottom, so what makes each city itself sits along the top and down both sides, above row 85 or so.

It also draws cityw-beef.webp, the wide scene behind the show reveal's banners (matchcard.js). The other four wide scenes
(cityw-tech/blood/flip/chaos.webp, 400x200) are the ones drawn for the campaign's cutscenes and aren't made here.

python3 tools/city-cards.py   (needs playwright and Pillow; set CHROME_PATH if Playwright has no browser of its own)"""
import base64, io, os
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
JS = r'''([W,H,KS])=>{
const INK='#170b14',C={},hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),col=c=>typeof c==='string'?(C[c]||(C[c]=hex(c))):c;
const h2=(x,y,s=0)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1274126177);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296},sm=t=>t*t*(3-2*t);
const vn=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),u=sm(x-i),v=sm(y-j);return(h2(i,j,s)*(1-u)+h2(i+1,j,s)*u)*(1-v)+(h2(i,j+1,s)*(1-u)+h2(i+1,j+1,s)*u)*v},fbm=(x,y,s)=>vn(x,y,s)*.55+vn(x*2.1,y*2.1,s+7)*.3+vn(x*4.3,y*4.3,s+13)*.15;
const B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],bay=(x,y)=>(B[(y&3)*4+(x&3)]+.5)/16,ramp=(r,t,x,y,d=.5)=>{const v=Math.max(0,Math.min(.9999,t))*(r.length-1),i=Math.floor(v);return r[v-i>.5+(bay(x,y)-.5)*d?i+1:i]};
let D;const set=(x,y,c,a=1)=>{x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=W||y>=H||!c)return;c=col(c);const i=(y*W+x)*4;for(let k=0;k<3;k++)D[i+k]=a>=1?c[k]:D[i+k]+(c[k]-D[i+k])*a;D[i+3]=255};
const F=(c,x,y)=>typeof c==='function'?c(x,y):c,rect=(x,y,w,h,c,a)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)set(x+i,y+j,F(c,x+i,y+j),a)},
 poly=(p,c)=>{const ys=p.map(q=>q[1]);for(let y=Math.floor(Math.min(...ys));y<=Math.max(...ys);y++){const xs=[];p.forEach((q,i)=>{const n=p[(i+1)%p.length],yy=y+.5;if((q[1]<=yy)!==(n[1]<=yy))xs.push(q[0]+(yy-q[1])/(n[1]-q[1])*(n[0]-q[0]))});xs.sort((m,n)=>m-n);for(let k=0;k+1<xs.length;k+=2)for(let x=Math.round(xs[k]);x<Math.round(xs[k+1]);x++)set(x,y,F(c,x,y))}},
 disc=(X,Y,r,c)=>{for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(x*x+y*y<=r*r+r*.6)set(X+x,Y+y,F(c,x,y))},line=(a,b,c,d,k,t=1)=>{const n=Math.max(Math.abs(c-a),Math.abs(d-b),1);for(let i=0;i<=n;i++)rect(Math.round(a+(c-a)*i/n),Math.round(b+(d-b)*i/n),t,t,k)};
/* the sky, and long flat clouds in it */
const air=(R,cl,s,k=.6)=>{for(let y=0;y<H;y++)for(let x=0;x<W;x++){set(x,y,ramp(R,y/92+(fbm(x/30,y/9,s)-.5)*.22,x,y,.6));const v=fbm(x/26,y/4.5,s+50);if(y<74&&v>k)set(x,y,cl[v>k+.07?1:0])}};
/* what is left of Planet Beef, in every sky */
const old=(X,Y,R)=>{for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){if(x*x+y*y>R*R+2)continue;const cut=Math.abs(x*.8-y*.5+Math.sin(y*.9)*1.4);set(X+x,Y+y,cut<1?'#ffb45a':x*x+y*y>R*R-R*1.4&&x+y>0?'#5a1430':ramp(['#7a1e34','#b83c40','#e0705c'],.62-(x+y)/R*.4,x+X,y+Y))}[[3,-3],[5,-1],[4,-5],[7,-4],[6,2]].forEach(([a,b],i)=>rect(X+R-2+a,Y-2+b,i%2?1:2,i%2?1:2,'#c8504a'))};
/* a shape with a dark line round it */
const inked=(p,c)=>{for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1]])poly(p.map(([x,y])=>[x+a,y+b]),INK);poly(p,c)};
const CITY={
/* Catchascatchcandia: the white terraces climbing to the dome, snow behind */
tech(){air(['#12386e','#1f62a8','#3f94d0','#8fcfec','#d8f2f8'],['#6fb6e0','#c4e8f6'],33,.56);old(84,13,6);
 const peak=(p,s)=>poly(p,(x,y)=>{const top=Math.min(...p.map(q=>q[1])),d=y-top+(fbm(x/4,y/5,s)-.5)*14;return d<13?(fbm(x/3,y/3,s+4)>.55?'#c4e0f2':'#f6fcff'):ramp(['#26507e','#3f74a6','#6a9cc4'],.6+(fbm(x/5,y/5,s)-.5)*1.3,x,y)});
 peak([[-16,100],[10,34],[40,100]],3);peak([[56,100],[89,29],[116,100]],8);
 for(let i=0;i<9;i++){const w=21+i*6,y=35+i*11;rect(48-w-1,y-1,w*2+2,13,INK);rect(48-w,y,w*2,12,(x,Y)=>Y<y+2?'#ffffff':Y===y+2?'#7aa4c8':ramp(['#8fb8d8','#c0dcee','#e8f6fc'],.85-(x-48+w)/(w*2)*.6-(Y-y)*.02,x,Y,.4));for(let k=3;k<w*2-4;k+=7)if(Math.abs(k-w+1)>5){rect(48-w+k,y+4,3,6,(h2(i,k)>.72)?'#ffd05a':'#3fc4e0');rect(48-w+k,y+4,1,6,(h2(i,k)>.72)?'#d8902a':'#2a80b0')}
  if(i%2===0&&i)[48-w,47+w].forEach(x=>{disc(x,y-3,3,'#d89a2a');[[0,-4],[0,4],[4,0],[-4,0]].forEach(([a,b])=>rect(x+a,y-3+b,1,1,'#d89a2a'));rect(x-1,y-4,2,2,'#fff0a0')})}
 rect(43,35,10,93,(x,y)=>x<44||x>51?'#7aa4c8':y%3?'#f2faff':'#a0c4de');
 rect(31,20,34,15,INK);rect(32,21,32,14,(x,y)=>(x%4)<1?'#6a94bc':(x%4)<2?'#ffffff':'#c8e0f0');rect(30,18,36,3,'#ffffff');rect(30,20,36,1,'#6a94bc');
 for(let y=0;y<13;y++){const w=Math.round(Math.sqrt(1-(1-y/13)**2)*15)+1;rect(48-w-1,5+y,w*2+2,1,INK);rect(48-w,5+y,w*2,1,(x,Y)=>ramp(['#1c5490','#2f86c8','#7cc8f0','#e0f8ff'],.8-(x-48+w)/(w*2)*.75,x,Y))}rect(47,0,2,6,'#ffd05a')},
/* BLOOD: the great arch, snapped in the middle, with the sun going down in it */
blood(){air(['#3a1a5c','#70307a','#b84a70','#f07a58','#ffb45a','#ffe08a'],['#c85a80','#ffa878'],12,.6);
 for(let y=20;y<96;y++)for(let x=0;x<W;x++){const d=Math.hypot(x-48,(y-60));if(d<27)set(x,y,d<24?'#fff4b8':'#ffd868');else if(d<44&&(44-d)/34>bay(x,y))set(x,y,'#ffc868',.8)}
 old(79,12,8);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=x-47.5,b=Math.min(0,y-52),d=Math.hypot(a,b*1.12)+(fbm(x/4,y/4,5)-.5)*4,gap=y<34&&x>41+(y%5<2?2:0)&&x<59-(y%7<3?3:0);if(d>30&&d<43&&!gap){const e=(d-30)/13,ang=b<0?Math.atan2(b,a)*34:y;set(x,y,d<31.2||d>41.8?INK:((ang%9)+9)%9<1.3?'#4a1020':ramp(['#5c1626','#9c2c34','#d0503c','#f49a5c'],(a<0?.3+(1-e)*.55:.22+(1-e)*.5)+(fbm(x/4,y/4,9)-.5)*.7,x,y,.4))}}
 [[10,44,.5],[15,27,.9],[29,15,1.2],[68,17,-1],[83,33,-.8],[86,50,-.3]].forEach(([x,y,r])=>{line(x-3,y+r*2,x+4,y-r*2,INK,3);line(x-3,y+r*2,x+4,y-r*2,'#fff0dc',2)});
 /* the cliffs, lived in */
 const cliff=(p,s)=>inked(p,(x,y)=>ramp(['#2e0a1c','#5c1428','#942a34','#c84c3c'],.5+(fbm(x/7,y/4,s)-.5)*1.4,x,y));cliff([[-2,58],[7,54],[13,64],[19,74],[24,92],[28,130],[-2,130]],3);cliff([[98,52],[90,56],[84,66],[78,76],[73,94],[69,130],[98,130]],7);
 [[4,64],[88,64],[10,80],[81,82]].forEach(([x,y])=>{rect(x-1,y-1,6,9,INK);rect(x,y,4,7,'#ffc04a');rect(x,y+3,4,1,'#8a3a1c')});
 for(let i=0;i<26;i++){const x=35+i,y=33+Math.sin(i/25*Math.PI)*5;set(x,y,INK);if(i%5===2)rect(x,y+1,2,4,'#e0283a')}},
/* Flipatopolis: grass-topped towers to run up, jump between and hang off */
flip(){air(['#0c5468','#188890','#4cc0a8','#a4e4a8','#f4f0a8'],['#58c0b0','#d0f4d8'],44,.57);old(13,12,6);
 [[22,10,44],[36,9,30],[52,10,38],[64,10,24]].forEach(([x,w,t],k)=>rect(x,t,w,H-t,(X,Y)=>(X-x)%4===2&&Y%6<3?'#e0f8d0':ramp(['#5cb8a4','#8cd8b4'],.7-(X-x)/w*.6,X,Y)));
 const tower=(x,w,t,R)=>{rect(x-1,t,w+2,H-t,INK);rect(x,t,w,H-t,(X,Y)=>{const o=(Y>>2)&1?3:0;return Y%4===3||(X+o)%6===5?R[0]:ramp(R,.95-(X-x)/w*.6,X,Y,.4)});for(let y=t+9;y<H;y+=12)for(let k=4;k<w-4;k+=8){rect(x+k-1,y-1,6,8,INK);rect(x+k,y,4,6,h2(k,y,w)>.4?'#fff0a0':'#2a8098')}
  rect(x-3,t-4,w+6,6,INK);rect(x-2,t-3,w+4,4,(X,Y)=>Y<t-1?'#a8e860':'#4cae48');for(let i=0;i<w+4;i++){if(h2(i,t)>.5)rect(x-2+i,t-4,1,1,'#c8f880');if(h2(i,t,5)>.55)rect(x-2+i,t+1,1,2,'#4cae48')}};
 /* one fell against its neighbour and stayed there */inked([[60,130],[78,130],[70,40],[56,43]],(x,y)=>y%4===3?'#4a2a88':ramp(['#5c34a0','#8a58d0','#b488f0'],.9-(x-56)/20*.6,x,y));
 tower(-3,20,50,['#1c5c3c','#2a8a50','#4cb868']);tower(77,22,31,['#a04c1c','#d87c2c','#f8b04c']);
 [[17,66,9],[68,52,8],[17,92,8]].forEach(([x,y,w])=>{rect(x,y,w,3,INK);rect(x,y,w,2,'#f04838')});
 for(let i=0;i<=96;i++){const y=7+Math.sin(i/96*Math.PI)*7;set(i,y,'#143848');if(i%9===4)for(let k=0;k<5;k++)rect(i-2+(k>>1),y+1+k,5-(k>>1)*2,1,['#f04838','#ffd84a','#a868f0','#ffffff'][(i/9|0)%4])}
 /* one mid-flip, one just landed */
 const lad=(x,y,p)=>p.forEach((r,j)=>[...r].forEach((c,i)=>c!=='.'&&set(x+i,y+j,{k:INK,s:'#f0b888',h:'#3a2018',g:'#2fae5a',y:'#ffd23a',w:'#ffffff'}[c])));
 const J=['.kk....kk','ksk.kk.sk','ksskhhksk','.kskssksk','..kggggk.','...kggk..','..kyyyyk.','..kyykyyk','..kwk.kwk'];lad(19,24,[...J].reverse());lad(82,14,J)},
/* The Isle of Madness: crooked houses that each know which way is up, and stairs to nowhere */
chaos(){air(['#1c0a48','#3c1a80','#6c34b8','#a858d8','#e898ec'],['#8c48cc','#d084e8'],21,.58);old(83,11,6);
 for(let y=86;y<H;y++)for(let x=0;x<W;x++){const a=(x-48)/2,b=y-104,r=Math.hypot(a,b),s=(Math.atan2(b,a)/6.283*2+r/6+20)%1;set(x,y,s<.35?'#b878f0':s<.5?'#8a4cd0':'#4a2098')}
 const P={r:['#7a2050','#c8406c','#f8809c'],b:['#1c5080','#3890b8','#80d8e8'],v:['#4a2494','#7a48cc','#ac80f0'],g:['#44446c','#74749c','#a8a8c8'],y:['#985410','#e09c2c','#ffdc6c']};
 const house=(X,Y,w,h,a,k,rk,rf)=>{const c=Math.cos(a),s=Math.sin(a),at=(x,y)=>{const u=(x-X)*c+(y-Y)*s,v=(x-X)*s-(y-Y)*c;if(v>=0&&v<h&&Math.abs(u)<w/2)return 1;const t=(v-h)/rf;return t>=0&&t<1&&Math.abs(u)<(w/2+2)*(1-t)?2:0};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const px=x+.5,py=y+.5,q=at(px,py);if(!q){if(at(px+1,py)||at(px-1,py)||at(px,py+1)||at(px,py-1))set(x,y,INK);continue}const u=(px-X)*c+(py-Y)*s,v=(px-X)*s-(py-Y)*c,lit=.72-u/w*.7;if(q===2){set(x,y,ramp(P[rk],lit+((v|0)%4===0?-.35:.1),x,y,.4));continue}
   const fl=Math.floor((v-5)/12),vv=v-5-fl*12,side=u>0?1:0,uu=Math.abs(Math.abs(u)-w*.24);let z=ramp(P[k],lit+((v|0)%4===0?-.3:0)+(h2(x>>2,y>>2,3)-.5)*.2,x,y,.4);if(v>5&&vv<7&&uu<2.6&&fl*12+13<h)z=vv<1||vv>=6||uu>1.7?INK:['#ffe860','#78f0f0','#ff90d0'][Math.floor(h2(fl,side,X)*3)];set(x,y,z)}};
 house(40,92,22,68,-.07,'g','y',19);house(62,94,20,54,.12,'v','b',16);house(15,96,22,48,-.16,'r','v',19);house(83,96,20,46,.14,'b','r',18);
 /* one landed on its head */house(9,8,15,15,2.75,'y','r',10);
 for(let i=0;i<8;i++){const x=66+i*4,y=44-i*3;rect(x-1,y-1,6,5,INK);rect(x,y,4,3,['#ffd23a','#f8608c','#60e0e0','#c890ff'][i%4])}},
/* Meatopia City: gold towers and the ship that started it, behind the wall that keeps everyone out */
beef(){air(['#1a3c78','#2f74b0','#6cb8d0','#f8e8a0','#ffcc5c'],['#5ca4cc','#d8f0ec'],25,.57);old(12,11,6);
 for(let y=0;y<90;y++)for(let x=0;x<W;x++){const a=Math.atan2(y-70,x-48),d=Math.hypot(x-48,y-70);if(Math.floor((a/Math.PI+1)*12)%2&&d<66&&(66-d)/70>bay(x,y))set(x,y,'#ffe07a',.75)}
 const tower=(X,w,t)=>{for(let y=t-w;y<100;y++){const r=y<t?Math.sqrt(Math.max(0,1-((t-y)/w)**2))*w:w;rect(Math.round(X-r)-1,y,Math.round(r*2)+2,1,INK);rect(Math.round(X-r),y,Math.round(r*2),1,(x,Y)=>Y===t||Y===t+1?'#8a4a14':ramp(['#a05c14','#d8942a','#ffcc4c','#fff4b0'],.9-(x-X+w)/(w*2)*.85,x,Y,.5))}for(let y=t+6;y<84;y+=8)for(const d of [-w*.45,w*.3])rect(Math.round(X+d),y,2,4,h2(y,X)>.3?'#fff8d0':'#7a3c10');rect(X,t-w-4,1,4,'#fff4b0')};
 tower(33,7,34);tower(64,7,28);tower(8,9,42);tower(22,8,56);tower(74,8,58);
 /* the first ship */inked([[86,8],[91,18],[94,30],[94,58],[78,58],[78,30],[81,18]],(x,y)=>y<21?(x<86?'#ff8070':'#d83a3a'):y>46&&y<50?'#d8942a':ramp(['#8a90a8','#c8ccd8','#ffffff'],.95-(x-78)/16*.9,x,y));inked([[78,46],[78,64],[72,68],[73,54]],'#d83a3a');inked([[94,46],[94,64],[100,68],[99,54]],'#a02432');disc(86,33,5,INK);disc(86,33,4,'#c8842a');disc(86,33,3,(x,y)=>x+y<0?'#c0f8ff':'#48b8d8');
 rect(0,71,W,57,(x,y)=>{const j=(y-71)>>3,o=j&1?7:0;return (y-71)%8===7||(x+o)%14===13?'#6a5444':ramp(['#94785c','#b89c78','#d8c098'],.55+(fbm(x/5,y/5,4)-.5)*.9+((y-71)%8===0?.35:0),x,y,.5)});rect(0,66,W,6,INK);rect(0,67,W,4,(x,y)=>y===67?'#fff0a0':'#e0a030');for(let x=2;x<W;x+=8){rect(x,68,2,2,'#ffffff')}
 const CH=['....kkkkk..','...krrrrrk.','..krrwrrrrk','.krrwwrrrrk','.krrrrrrrrk','.krrrrrrrk.','..krrrrrk..','..kbbkkk...','.kbbk......','kbbk.......','.kk........'];[[2,76],[82,76]].forEach(([X,Y])=>CH.forEach((r,j)=>[...r].forEach((c,i)=>c!=='.'&&set(X+i,Y+j,{k:INK,r:'#d83048',w:'#ff9a90',b:'#fff4dc'}[c]))))}};
/* Meatopia City again, 400x200, for the reveal's banners (cityw-beef.webp): the first ship in the middle of the skyline, the wall, its gate
   and the green outside. A banner shows about 100 rows from the top, half its width until somebody wins */
CITY.wide=()=>{const X0=W/2;for(let y=0;y<H;y++)for(let x=0;x<W;x++){set(x,y,ramp(['#1a3c78','#2f74b0','#6cb8d0','#f8e8a0','#ffcc5c'],y/84+(fbm(x/30,y/9,25)-.5)*.22,x,y,.6));const v=fbm(x/34,y/5,75);if(y<60&&v>.56)set(x,y,v>.63?'#d8f0ec':'#5ca4cc')}
 for(let y=0;y<80;y++)for(let x=0;x<W;x++){const a=Math.atan2(y-66,x-X0),d=Math.hypot(x-X0,y-66);if(Math.floor((a/Math.PI+1)*16)%2&&d<120&&(120-d)/130>bay(x,y))set(x,y,'#ffe07a',.7)}
 old(338,17,11);
 const tower=(X,w,t)=>{for(let y=t-w;y<80;y++){const r=y<t?Math.sqrt(Math.max(0,1-((t-y)/w)**2))*w:w;rect(Math.round(X-r)-1,y,Math.round(r*2)+2,1,INK);rect(Math.round(X-r),y,Math.round(r*2),1,(x,Y)=>Y===t||Y===t+1?'#8a4a14':ramp(['#a05c14','#d8942a','#ffcc4c','#fff4b0'],.9-(x-X+w)/(w*2)*.85,x,Y,.5))}for(let y=t+6;y<64;y+=9)for(let d=-w+4;d<w-3;d+=6)rect(Math.round(X+d),y,2,5,h2(y,X+d)>.3?'#fff8d0':'#7a3c10');rect(X,t-w-5,1,5,'#fff4b0')};
 [[18,9,46],[52,13,34],[84,9,50],[118,12,26],[148,9,44],[170,8,32],[232,8,34],[254,12,22],[284,9,46],[312,12,36],[352,10,48],[384,13,32]].forEach(([a,b,c])=>tower(a,b,c));
 /* the first ship */const q=(p,c)=>inked(p.map(([x,y])=>[X0+x,y]),c);
 q([[0,2],[8,15],[13,30],[13,72],[-13,72],[-13,30],[-8,15]],(x,y)=>y<18?(x<X0?'#ff8070':'#d83a3a'):y>56&&y<61?'#d8942a':ramp(['#8a90a8','#c8ccd8','#ffffff'],.95-(x-X0+13)/26*.9,x,y));q([[-13,48],[-13,76],[-23,80],[-21,60]],'#d83a3a');q([[13,48],[13,76],[23,80],[21,60]],'#a02432');
 disc(X0,37,8,INK);disc(X0,37,7,'#c8842a');disc(X0,37,5,(x,y)=>x+y<-1?'#c0f8ff':'#48b8d8');
 /* the wall: a row of merlons, a gold rail, big worn blocks, buttresses */
 const stone=(x,y,o)=>{const j=(y-72)>>3,s=j&1?9:0;return (y-72)%8===7||(x+s)%18===17?'#5c4840':ramp(['#7c6450','#a4866c','#c8ac88','#e0cca4'],.55+(fbm(x/6,y/5,4)-.5)*1+((y-72)%8===0?.3:0)+(h2((x+s)/18|0,j,2)-.5)*.35+(o||0),x,y,.5)};
 for(let x=2;x<W;x+=16){rect(x-1,65,10,9,INK);rect(x,66,8,8,(a,b)=>b===66?'#f0dcb4':stone(a,b+6,.15))}
 rect(0,72,W,58,(x,y)=>stone(x,y));rect(0,72,W,5,INK);rect(0,73,W,3,(x,y)=>y===73?'#fff0a0':'#e0a030');for(let x=5;x<W;x+=10)rect(x,74,2,2,'#ffffff');
 [40,104,296,360].forEach(x=>{rect(x-8,70,16,60,INK);rect(x-7,71,14,59,(a,b)=>stone(a+5,b,.3-(a-x+7)/14*.5));rect(x-9,68,18,4,INK);rect(x-8,69,16,2,'#f0c050')});
 /* drumstick banners */
 const CH=['....kkkkk..','...krrrrrk.','..krrwrrrrk','.krrwwrrrrk','.krrrrrrrrk','.krrrrrrrk.','..krrrrrk..','..kbbkkk...','.kbbk......','kbbk.......','.kk........'],M={k:INK,r:'#d83048',w:'#ff9a90',b:'#fff4dc'};
 [72,136,264,328].forEach(x=>{poly([[x-10,78],[x+10,78],[x+10,108],[x,102],[x-10,108]],INK);poly([[x-9,79],[x+9,79],[x+9,106],[x,100],[x-9,106]],(a,b)=>b<81?'#fff0a0':ramp(['#c8801c','#f0b43a','#ffd870'],.85-(a-x+9)/18*.7,a,b));CH.forEach((r,j)=>[...r].forEach((c,i)=>c!=='.'&&set(x-5+i,84+j,M[c])))});
 /* the gate, shut, under its sign */
 for(let y=80;y<130;y++){const r=y<100?Math.sqrt(1-((100-y)/20)**2)*22:22;rect(Math.round(X0-r)-4,y,Math.round(r)*2+8,1,INK);rect(Math.round(X0-r)-3,y,Math.round(r)*2+6,1,(a,b)=>ramp(['#a86c1c','#f0b43a','#fff0a0'],.9-(a-X0+25)/50*.7,a,b));rect(Math.round(X0-r),y,Math.round(r)*2,1,(a,b)=>(a-X0+80)%7<2||(b-80)%12<2?'#5a4a5c':'#1c1020')}
 [[-32,1],[32,-1]].forEach(([d])=>{const x=X0+d;rect(x-1,98,3,10,INK);rect(x,99,1,9,'#8a4a14');disc(x,95,4,'#f07a28');disc(x,95,2,'#fff0a0');set(x,89,'#ffb040')});
 /* outside */
 for(let y=122;y<H;y++)for(let x=0;x<W;x++)set(x,y,Math.abs(x-X0)<24+(y-122)*.7+fbm(x/3,y/3,2)*3?ramp(['#a87c44','#d0a868','#e8cc90'],.5+(fbm(x/7,y/3,8)-.5)*1.5,x,y):y<124&&h2(x,y,3)>.45?'#c8f070':ramp(['#1c6438','#2f9248','#60bc4c','#a0dc58'],.72-(y-122)/110+(fbm(x/9,y/3,6)-.5)*1,x,y))};
const out={};for(const k of KS){D=new Uint8ClampedArray(W*H*4);CITY[k]();const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').putImageData(new ImageData(D,W,H),0,0);out[k]=c.toDataURL()}return out}'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None); g = b.new_page(); pics = g.evaluate(JS, [96, 128, ['tech', 'blood', 'flip', 'chaos', 'beef']]); wide = g.evaluate(JS, [400, 200, ['wide']]); b.close()
for k, u in pics.items():
    f = ROOT/f'city-{k}.webp'
    Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB').resize((480, 640), 0).save(f, lossless=True, quality=100, method=6)
    print(f.name, f.stat().st_size//1024, 'KB')
f = ROOT/'cityw-beef.webp'
Image.open(io.BytesIO(base64.b64decode(wide['wide'].split(',')[1]))).convert('RGB').save(f, lossless=True, quality=100, method=6)
print(f.name, f.stat().st_size//1024, 'KB')
