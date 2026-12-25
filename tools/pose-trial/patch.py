p='trial/models.js'; s=open('v1024/models.js').read()
def r(a,b):
    global s; assert s.count(a)==1,(a[:60],s.count(a)); s=s.replace(a,b)
# the arms and hands drawn by hand are not used: the posed body's own map takes their place, once the card has measured the chest as usual
r("if(!kit){B.ch=ch;B.cx1=cx1;const A=","const M3=!kit&&window.__T3&&window.__T3[(look.bt||(F?'woman':'athletic'))+'_'+k.o];if(M3){if(look.bt)cx1=M3.cx;B.ch=ch;B.cx1=cx1;put3(B,M3,hf,cx1,ch,look.bt);if(M3.torso){torso();blend3(B,M3,hf,cx1)}}else if(!kit){B.ch=ch;B.cx1=cx1;const A=")
r("const [HK,hold_]=(h=>","const [HK,hold_]=window.__T3&&window.__T3[(look.bt||(F?'woman':'athletic'))+'_'+k.o]&&!kit?[look.fist3?P[1]:0,0]:(h=>")
r("/* one arm. J, E, Z:","""function put3(B,M,hf,cx1,ch,look3bt){const WW=M.w;B.over=[];B.keep=B.lv.slice();for(let y=0;y<H;y++)for(let x=0;x<WW;x++){const q=y*WW+x,p=y*W+x,t=M.pa[q];if(x>=W){if(t)B.over.push([x,y,[0,M.nx[q],M.ny[q]]]);continue}
  /* the trunk below the ribs is the card's own; above, it is the posed body's */
  if(y<CHIN+8&&!t&&(B.pa[p]===1||B.pa[p]===2)&&Math.abs(x+.5-CX)<9)continue;if(y<CHIN-3&&t<3&&Math.abs(x+.5-CX)>(look3bt?10:14)&&y>CHIN-14){B.pa[p]=0;continue}if(y<CHIN-3&&t<3){if(B.pa[p]>2)B.pa[p]=0;continue}
  B.pa[p]=t;if(!t){B.ln[p]=0;continue}B.lf[p]=M.lf[q];const l=M.lv[q];B.lv[p]=l|0;hf[p]=l%1?1:0;B.ln[p]=M.ln[q];
  if(t<3){B.a[p]=(x+.5-CX)/cx1*ch;const o=/woman/.test(B.build)?-.9:1.2,yy=y-CHIN+o-(3+o)*clamp((y-74)/18,0,1);B.b[p]=t===2?Math.min(-.05,yy/8.1):low_(yy/8.1)}else{B.a[p]=M.a[q];B.b[p]=M.b[q]}}}
/* the drawn chest and stomach, giving way to the model's own light towards the shoulders */
function blend3(B,M,hf,cx1){for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=y*W+x;if(B.pa[p]!==1)continue;const l=M.lv[y*M.w+x],u=Math.abs(x+.5-CX)/cx1,b=(y-CHIN-3)/8.1;const w=clamp((u-.62)/.2,0,1)*clamp((3-b)/.8,0,1);const v=B.lv[p]+hf[p]*.5,o=Math.round((v+(l-v)*w)*2)/2;if(w>.05){B.lv[p]=o|0;hf[p]=o%1?1:0}if(M.ln[y*M.w+x])B.ln[p]=1}}
/* one arm. J, E, Z:""")
# load
r("const maps=()=>MAPS=","const maps=async()=>{if(!window.__T3)window.__T3=await(await fetch('maps.json')).json();return maps0()},maps0=()=>MAPS=")
open(p,'w').write(s)
