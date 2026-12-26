/* ===================== THE FINISH (Meatopia) =====================
   In a Meatopia reveal, the two wrestlers in a main event burst out of their cards, the winner hits a finishing move and
   raises their arms (srPlay, index.html, calls boutFor before the result is marked). A tap skips it, and it does nothing without a
   winner, with reduced motion on, or if anything it needs is missing.

   THE BODIES are real 3D: bodies3d.bin (tools/bout-mesh.py) holds one mesh in the cards' thirteen body types (models.js, TYPES), and everyone
   gets their own mix of them, height and bulk (TALL, frameOf, bodyOf). A move is written for two athletic bodies and fitted to these two (fit). Each frame both bodies are posed,
   drawn into one small depth buffer, so they can hold each other, and coloured in the cards' own shades. What they wear comes from
   modelDraw's kit (models.js): the outfit laid out flat, and the card's own pixel head, set on the neck and turned with it.

   A MOVE (MOVES: s the fan style whose wrestlers do it, n its name; finOf picks each wrestler's) is a list of keys: [time, attacker, victim, extras]. A pose is written from the wrestler's own point of view, x to
   their left, y up, z ahead: hips [yaw, pitch, roll], c chest and h head turned on top of that, la/ra an arm as two directions (upper arm,
   forearm), ll/rl a leg the same way, at where the hips are on the stage (x right, y up, z towards us), g how much the feet or
   whatever is lowest rests on the mat (0: `at` says how high). gr: the attacker's hands go to these spots on the victim's bones. */
(()=>{
if(!window.LK)return;
const PX=8.2,W=400,H=344,FLOOR=316,TAU=Math.PI*2,rad=Math.PI/180,clamp=(v,a,b)=>v<a?a:v>b?b:v;
/* ---------- small maths ---------- */
const norm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
/* a matrix is 9 numbers, row by row */
const ap=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]],apT=(m,v)=>[m[0]*v[0]+m[3]*v[1]+m[6]*v[2],m[1]*v[0]+m[4]*v[1]+m[7]*v[2],m[2]*v[0]+m[5]*v[1]+m[8]*v[2]];
const mul=(a,b)=>{const o=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*3+j]=a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j];return o},tr=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]],cols=(a,b,c)=>[a[0],b[0],c[0],a[1],b[1],c[1],a[2],b[2],c[2]];
const spin=(ax,d)=>{const [x,y,z]=norm(ax),a=d*rad,c=Math.cos(a),s=Math.sin(a),t=1-c;return [t*x*x+c,t*x*y-s*z,t*x*z+s*y,t*x*y+s*z,t*y*y+c,t*y*z-s*x,t*x*z-s*y,t*y*z+s*x,t*z*z+c]};
const eul=([y=0,p=0,r=0])=>mul(mul(spin([0,1,0],y),spin([1,0,0],p)),spin([0,0,1],r));
/* a turn along u with its hinge along h */
const frame=(u,h)=>{u=norm(u);const k=dot(u,h);h=norm(add(h,u,-k));return cols(u,h,cross(u,h))};
/* ---------- the bodies ---------- */
let BODY=null;
const body=()=>BODY=BODY||fetch('bodies3d.bin').then(r=>{if(!r.ok)throw new Error('bodies3d');return r.arrayBuffer()}).then(b=>{const d=new DataView(b);let o=4;const u=()=>{o+=2;return d.getUint16(o-2,true)},nv=u(),nt=u(),nb=u(),ns=u(),take=(T,n)=>{const a=new T(b.slice(o,o+n*T.BYTES_PER_ELEMENT));o+=n*T.BYTES_PER_ELEMENT;o+=o&1;return a};
 const m={nv,nt,nb,par:take(Uint8Array,nb),bi:take(Uint8Array,nv*4),bw:take(Uint8Array,nv*4),tri:take(Uint16Array,nt*3),part:take(Uint8Array,nt),uv:take(Uint8Array,nt*6),b:[]};const nh=u(),nk=u(),mv=m.mv=take(Uint16Array,nh);/* the points of the hands, and (hd) where they go in an open and a gripping hand */
 const light=V=>{/* big plain shapes rather than anatomy: each point's light is shared with its neighbours */const N=new Float32Array(nv*3);
  for(let t=0;t<nt;t++){const p=m.tri[t*3]*3,q=m.tri[t*3+1]*3,r=m.tri[t*3+2]*3,a=V[q]-V[p],b=V[q+1]-V[p+1],c=V[q+2]-V[p+2],d=V[r]-V[p],e=V[r+1]-V[p+1],f=V[r+2]-V[p+2],x=b*f-c*e,y=c*d-a*f,z=a*e-b*d;for(const k of[p,q,r]){N[k]+=x;N[k+1]+=y;N[k+2]+=z}}
  for(let i=0;i<nv*3;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}
  const M=N.slice();for(let t=0;t<nt;t++)for(let k=0;k<3;k++){const p=m.tri[t*3+k]*3,q=m.tri[t*3+(k+1)%3]*3;for(let e=0;e<3;e++){M[p+e]+=N[q+e]*.3;M[q+e]+=N[p+e]*.3}}return M};
 for(let s=0;s<ns;s++){const J=Float32Array.from(take(Int16Array,nb*3),v=>v/500),V=Float32Array.from(take(Int16Array,nv*3),v=>v/500),hd=[...Array(nk)].map(()=>Float32Array.from(take(Int16Array,nh*3),v=>v/500));let N=null,hn=null;
  m.b.push({J,V,hd,get N(){return N=N||light(V)},get hn(){return hn=hn||hd.map(D=>{const A=V.slice();mv.forEach((v,i)=>{for(let e=0;e<3;e++)A[v*3+e]+=D[i*3+e]});const L=light(A);return Float32Array.from(D,(_,i)=>L[mv[i/3|0]*3+i%3])})},at:i=>[J[i*3],J[i*3+1],J[i*3+2]]})}
 return m}).catch(e=>{BODY=null;throw e});
const B='Hips Spine Spine1 Spine2 Neck Head LShoulder LArm LFore LHand LUp LLeg LFoot RShoulder RArm RFore RHand RUp RLeg RFoot'.split(' ').reduce((o,n,i)=>(o[n]=i,o),{});
/* ---------- a pose, worked out bone by bone ---------- */
const I3=[1,0,0,0,1,0,0,0,1];
function rig(M,bd,P,foe){const R=new Array(M.nb).fill(I3),X=[],J=bd.at,root=P.roll?mul(eul(P.hips),spin([0,1,0],P.roll)):eul(P.hips),ch=mul(root,eul(P.c)),hd=mul(ch,eul(P.h)),part=k=>mul(root,eul(P.c.map(v=>v*k)));
 R[0]=root;R[1]=part(.33);R[2]=part(.7);R[3]=ch;R[4]=mul(ch,eul(P.h.map(v=>v*.5)));R[5]=hd;
 X[0]=[0,0,0];const put=i=>{const p=M.par[i];X[i]=add(X[p],ap(R[p],add(J(i),J(p),-1)))};for(let i=1;i<6;i++)put(i);
 /* an arm bent into its own body goes round it instead: first the elbow is pushed out to the skin, then the hand */
 const clear=(a,f,h,u,d)=>{const lo=X[0],up=add(X[3],X[0],-1),n2=dot(up,up),out=(p,r)=>{const t=clamp(dot(add(p,lo,-1),up)/n2,-.1,1),c=add(lo,up,t);let v=add(p,c,-1);const l=Math.hypot(...v);if(l>=r)return p;if(l<.2)v=ap(ch,[0,0,1]);return add(c,norm(v),r)},l1=Math.hypot(...add(J(f),J(a),-1)),l2=Math.hypot(...add(J(h),J(f),-1)),T=bd.rad[0],e=X[a],k=norm(add(out(add(e,u,l1),T*.95+bd.rad[6]*.5),e,-1)),q=add(e,k,l1),mid=add(q,d,l2*.55),m2=out(mid,T+bd.rad[7]*.55),w=out(add(add(q,d,l2),add(m2,mid,-1),1.3),T+bd.rad[7]*.8);return [k,norm(add(w,q,-1))]};
 const limb=(S,sx)=>{const s=B[S+'Shoulder'],a=s+1,f=s+2,h=s+3,q=S==='L'?P.la:P.ra;let u=norm(ap(ch,q.slice(0,3))),d=norm(ap(ch,q.slice(3)));const lift=y=>clamp(y+.3,0,1.2)*24*sx;
  R[s]=mul(ch,spin([0,0,1],lift(norm(q)[1])));put(s);put(a);
  const g=P.gr&&P.gr[S];if(g&&P.gw>0&&(foe||g[0]==='@')){/* reach for a spot on the other body, or a place on the stage */const t=g[0]==='@'?g[1]:add(add(foe.X[B[g[0]]],ap(foe.R[B[g[0]]],g[1]),foe.k||1),foe.at),p=add(X[a],P.at0||P.at),v=add(t,p,-1),l1=Math.hypot(...add(J(f),J(a),-1)),l2=Math.hypot(...add(J(h),J(f),-1)),dd=clamp(Math.hypot(...v),1,(l1+l2)*.99),n=norm(v),c=(l1*l1+dd*dd-l2*l2)/(2*l1*dd),el=ap(ch,[sx*.8,-.5,-.3]),e=norm(add(el,n,-dot(el,n))),uu=add([n[0]*c,n[1]*c,n[2]*c],e,Math.sqrt(Math.max(0,1-c*c))),ff=norm(add([n[0]*dd,n[1]*dd,n[2]*dd],uu,-l1));u=norm(add([u[0]*(1-P.gw),u[1]*(1-P.gw),u[2]*(1-P.gw)],uu,P.gw));d=norm(add([d[0]*(1-P.gw),d[1]*(1-P.gw),d[2]*(1-P.gw)],ff,P.gw))}
  const hh=P.hh?P.hh[S==='L'?0:1]:0;if(hh>0){/* a hand to their own head */const v=add(add(X[5],ap(hd,[sx*1.75,2.1,1.15])),X[a],-1),l1=Math.hypot(...add(J(f),J(a),-1)),l2=Math.hypot(...add(J(h),J(f),-1)),dd=clamp(Math.hypot(...v),1,(l1+l2)*.99),n=norm(v),c=clamp((l1*l1+dd*dd-l2*l2)/(2*l1*dd),-1,1),under=clamp(-ap(ch,[sx,0,0])[1]*1.6,0,1),el=ap(ch,[sx*(1-under),-.15-under*.5,.55+under*.6]),e=norm(add(el,n,-dot(el,n))),uu=add([n[0]*c,n[1]*c,n[2]*c],e,Math.sqrt(1-c*c)),ff=norm(add([n[0]*dd,n[1]*dd,n[2]*dd],uu,-l1)),m=(x,y)=>norm(add([x[0]*(1-hh),x[1]*(1-hh),x[2]*(1-hh)],y,hh));u=m(u,uu);d=m(d,ff)}
  if(bd.rad&&hh<.6)[u,d]=clear(a,f,h,u,d);
 const u0=norm(add(J(f),J(a),-1)),f0=norm(add(J(h),J(f),-1)),h0=cross(u0,[0,0,1]);let hg=cross(u,d);const l=Math.hypot(...hg);if(l<.35)hg=add(hg,cross(u,ap(ch,[0,.25,1])),(.35-l)*2);
  R[a]=mul(frame(u,hg),tr(frame(u0,h0)));put(f);R[f]=mul(frame(d,hg),tr(frame(f0,h0)));put(h);R[h]=R[f]};
 const leg=(S,sx)=>{const a=B[S+'Up'],f=a+1,h=a+2,q=S==='L'?P.ll:P.rl,toe=norm(ap(root,[sx*(P.toe??.3),0,1]));let u=norm(ap(root,q.slice(0,3))),d=norm(ap(root,q.slice(3,6)));put(a);const u0=norm(add(J(f),J(a),-1)),f0=norm(add(J(h),J(f),-1)),h0=cross(u0,[0,0,-1]);let hg=cross(u,d);const l=Math.hypot(...hg),k=cross(u,add([0,0,0],toe,-1));if(l<.35||dot(hg,k)<0)hg=k;
  const o=P.ft&&P.ft[S];if(o&&(o[0]||o[1]||o[2])){/* the foot is planted, or on its way in a step: thigh and shin bend to put it there, the knee still pointing where it did */const l1=Math.hypot(...add(J(f),J(a),-1)),l2=Math.hypot(...add(J(h),J(f),-1)),v=[u[0]*l1+d[0]*l2+o[0],u[1]*l1+d[1]*l2+o[1],u[2]*l1+d[2]*l2+o[2]],D=clamp(Math.hypot(...v),Math.abs(l1-l2)+.2,(l1+l2)*.995),n=norm(v);let e=add(u,n,-dot(u,n));if(Math.hypot(...e)<.12)e=add(toe,n,-dot(toe,n));e=norm(e);const c=clamp((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1);u=norm(add([n[0]*c,n[1]*c,n[2]*c],e,Math.sqrt(1-c*c)));d=norm(add([n[0]*D,n[1]*D,n[2]*D],u,-l1));hg=cross(u,add([0,0,0],e,-1))}
  R[a]=mul(frame(u,hg),tr(frame(u0,h0)));put(f);R[f]=mul(frame(d,hg),tr(frame(f0,h0)));put(h);
  /* a foot on the mat lies flat; in the air it hangs from the shin */
  const flat=P.g>.5&&d[1]<-.55?1:0,up=flat?[0,1,0]:norm([-d[0],-d[1],-d[2]]),fw=norm(add(flat?toe:norm(cross(hg,d).map(v=>-v)),up,-dot(flat?toe:norm(cross(hg,d).map(v=>-v)),up)));R[h]=cols(cross(up,fw),up,fw)};
 limb('L',1);limb('R',-1);leg('L',1);leg('R',-1);return {R,X}}
/* where each corner of the trunk and arms sits on the outfit's sheet, measured on this very body, so stripes run straight and hems are level whatever its shape */
function wrap(M,bd){const o=Float32Array.from(M.uv),{V}=bd,J=bd.at,nk=J(B.Neck)[1]+.25*bd.k0,belt=J(B.Hips)[1]+.55*bd.k0,ay=J(B.LArm)[1]-1.1*bd.k0;let cw=0;for(let t=0;t<M.nt;t++)if((M.part[t]&7)===1)for(let k=0;k<3;k++){const p=M.tri[t*3+k]*3;if(Math.abs(V[p+1]-ay)<.4*bd.k0)cw=Math.max(cw,Math.abs(V[p]))}
 for(let t=0;t<M.nt;t++){const pt=M.part[t]&7;if(pt<1||pt>4)continue;let a0=0;for(let k=0;k<3;k++){const p=M.tri[t*3+k]*3,e=t*6+k*2;if(pt<3){o[e]=clamp(V[p]/cw,-1.6,1.6)*100+128;o[e+1]=clamp((nk-V[p+1])/(nk-belt)*6.35,-1.4,10)*20+20;continue}
   const L=M.part[t]>>3&1,s=L?B.LArm:B.RArm,A=J(s+pt-3),d0=add(J(s+pt-2),A,-1),l=Math.hypot(...d0),d=norm(d0),u=norm(cross(d,[0,0,1])),f=cross(u,d),v=add([V[p],V[p+1],V[p+2]],A,-1);let an=Math.atan2(dot(v,u),dot(v,f));if(!k)a0=an;else if(an-a0>Math.PI)an-=TAU;else if(an-a0<-Math.PI)an+=TAU;o[e]=an/Math.PI*100+128;o[e+1]=dot(v,d)/l*140+56}}
 return o}
/* the hands: how open each one is, and how much it's gripping (left, right, left, right). Holding on always closes them round what they hold */
function hands(M,bd,P){if(!bd.now)return;const w=P.hd.slice();if(P.gw>0&&P.gr)['L','R'].forEach((S,i)=>{if(P.gr[S]){w[i]*=1-P.gw;w[i+2]+=(1-w[i+2])*P.gw}});const o=bd.now;if(w.every((v,i)=>Math.abs(v-o[i])<.02))return;bd.now=w;const {V,N,V0,N0,hd,hn,J}=bd,mv=M.mv;
 for(let i=0;i<mv.length;i++){const q=mv[i]*3,s=V0[i*3]>0?0:1,a=w[s],b=w[s+2],c=Math.max(0,1-a-b);for(let e=0;e<3;e++){const z=i*3+e;V[q+e]=V0[z]+hd[0][z]*a+hd[1][z]*b;N[q+e]=N0[z]*c+hn[0][z]*a+hn[1][z]*b}}}
/* the skin over it: points and their directions, where they stand on the stage */
function skin(M,bd,g,P,out){hands(M,bd,P);const {nv,bi,bw}=M,{V,N,J}=bd;let lo=1e9;for(let i=0;i<nv;i++){let x=0,y=0,z=0,a=0,b=0,c=0;const X=V[i*3],Y=V[i*3+1],Z=V[i*3+2],n0=N[i*3],n1=N[i*3+1],n2=N[i*3+2];
  for(let k=0;k<4;k++){const w=bw[i*4+k]/255;if(!w)continue;const q=bi[i*4+k],r=g.R[q],t=g.X[q],dx=X-J[q*3],dy=Y-J[q*3+1],dz=Z-J[q*3+2];x+=w*(r[0]*dx+r[1]*dy+r[2]*dz+t[0]);y+=w*(r[3]*dx+r[4]*dy+r[5]*dz+t[1]);z+=w*(r[6]*dx+r[7]*dy+r[8]*dz+t[2]);a+=w*(r[0]*n0+r[1]*n1+r[2]*n2);b+=w*(r[3]*n0+r[4]*n1+r[5]*n2);c+=w*(r[6]*n0+r[7]*n1+r[8]*n2)}
  if(y<lo)lo=y;out[i*6]=x;out[i*6+1]=y;out[i*6+2]=z;out[i*6+3]=a;out[i*6+4]=b;out[i*6+5]=c}return lo}
/* ---------- the picture ---------- */
const Zb=new Float32Array(W*H),Cb=new Int32Array(W*H),Lb=new Float32Array(W*H),Ob=new Uint8Array(W*H),Hb=new Int32Array(W*H),Kb=new Uint8Array(W*H),/* how much a pixel's shade is changed, and which finger it's on */Sb=new Int8Array(W*H),Fb=new Uint8Array(W*H),LT=norm([-.62,.68,.62]),TILT=.10;
const sy=(y,z)=>FLOOR-(y-z*TILT)*PX,sx=x=>W/2+x*PX;
const RC=new Map(),un=v=>[v>>16&255,v>>8&255,v&255];
const ramp=v=>{let r=RC.get(v);if(!r){r=LK.ramp(v);RC.set(v,r)}return r};
/* what a place on the body looks like: its colour, and in TS how much darker or lighter it is than its light says (half steps of a shade), from muscles, folds and lines */
let TS=0;
function tint(f,part,left,back,u,v){const K=f.kit;TS=0;if(part===5)return K.glove;if(part===8)return K.boot;
 if(part===7){const d=(v-56)/140;return d>.42?K.boot:d>.36?K.trim:d<.10&&K.leg<0?K.c1:K.leg<0?K.skin:K.leg}
 if(part===6){const d=(v-56)/140;return K.leg>=0?K.leg:d<.16?K.c1:d>.90?K.c1:K.skin}
 let p;if(part<3){u=(u-128)/100;const b=(v-20)/20;if(part===2&&b<.1)u*=.6;if(back&&K.open)u=u<0?Math.min(u,-.62):Math.max(u,.62);if(part===1&&b>7.4&&K.leg<0)return K.c1;
  p=K.row(back&&K.leg<0&&b>5.4?Math.max(b,6.8):b)*96+clamp(48+Math.floor(u*K.half),2,93)}
 else p=clamp((v-56)/140*21|0,0,21)*96+(part-3)*2112+(left?48:0)+((Math.floor(((u-128)/100+1)*23)%46)+46)%46;
 const c=(back?K.back_:K.sheet)[p];if(!back||part>2)TS=K.shade[p];return c<0?K.skin:c}
function mesh(M,f){const {tri,part,nt}=M,uv=f.bd.uv,v=f.v,ax=f.at[0],ay=f.at[1],az=f.at[2],id=f.id;
 for(let t=0;t<nt;t++){const p=tri[t*3]*6,q=tri[t*3+1]*6,r=tri[t*3+2]*6,X0=sx(v[p]+ax),Y0=sy(v[p+1]+ay,v[p+2]+az),X1=sx(v[q]+ax),Y1=sy(v[q+1]+ay,v[q+2]+az),X2=sx(v[r]+ax),Y2=sy(v[r+1]+ay,v[r+2]+az),d=(X1-X0)*(Y2-Y0)-(X2-X0)*(Y1-Y0);if(d>=-1e-6)continue;/* facing away (the screen's y runs down) */
  const x0=Math.max(0,Math.ceil(Math.min(X0,X1,X2)-.5)),x1=Math.min(W-1,Math.floor(Math.max(X0,X1,X2)-.5)),y0=Math.max(0,Math.ceil(Math.min(Y0,Y1,Y2)-.5)),y1=Math.min(H-1,Math.floor(Math.max(Y0,Y1,Y2)-.5)),pt=part[t]&7||8,left=part[t]>>3&1,back=part[t]>>4&1;
  if(x1<x0||y1<y0)continue;const ax_=(Y2-Y0)/d,ay_=(X0-X2)/d,bx_=(Y0-Y1)/d,by_=(X1-X0)/d;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const a=(x+.5-X0)*ax_+(y+.5-Y0)*ay_,b=(x+.5-X0)*bx_+(y+.5-Y0)*by_,c=1-a-b;if(a<0||b<0||c<0)continue;const z=c*v[p+2]+a*v[q+2]+b*v[r+2]+az,o=y*W+x;if(z<=Zb[o])continue;
   const n0=c*v[p+3]+a*v[q+3]+b*v[r+3],n1=c*v[p+4]+a*v[q+4]+b*v[r+4],n2=c*v[p+5]+a*v[q+5]+b*v[r+5],l=Math.sqrt(n0*n0+n1*n1+n2*n2)||1,e=t*6;
   Zb[o]=z;Cb[o]=tint(f,pt,left,back,c*uv[e]+a*uv[e+2]+b*uv[e+4],c*uv[e+1]+a*uv[e+3]+b*uv[e+5]);Lb[o]=.35+.47*(n0*LT[0]+n1*LT[1]+n2*LT[2])/l+.1*n1/l;if(pt===5)Lb[o]=Lb[o]*.7+.2;Ob[o]=id;Kb[o]=pt;Hb[o]=-1;Sb[o]=TS;Fb[o]=pt===5?uv[e]:0}}}
/* a cloth that hangs from the hips: robes, aprons, gowns */
function skirt(f){const c=f.kit.skirt;if(c<0)return;const n=18,m=6,hR=f.g.R[0],o=f.at,P=[];const kn=[B.LLeg,B.RLeg].map(i=>f.g.X[i]);for(let j=0;j<=m;j++)for(let i=0;i<n;i++){const a=i/n*TAU,t=j/m,r=(1.3*f.bd.hip+t*.62),k=kn[Math.cos(a)>0?0:1],s=Math.min(1,Math.abs(Math.cos(a))*1.6)*t*.8;let p=ap(hR,[Math.cos(a)*r,.9-t*4.6*f.bd.h,Math.sin(a)*r*.9]);const q=add(k,ap(hR,[Math.cos(a)*.85,0,Math.sin(a)*1.05]));p=[p[0]*(1-s)+q[0]*s,p[1]*(1-s*.6)+q[1]*s*.6,p[2]*(1-s)+q[2]*s];p[1]=Math.max(p[1],.1-o[1]);P.push([sx(p[0]+o[0]),sy(p[1]+o[1],p[2]+o[2]),p[2]+o[2],a])}
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){const A=j*n+i,D=j*n+(i+1)%n;for(const T of[[P[A],P[D],P[D+n]],[P[A],P[D+n],P[A+n]]]){const [p,q,r]=T,d=(q[0]-p[0])*(r[1]-p[1])-(r[0]-p[0])*(q[1]-p[1]);if(Math.abs(d)<1e-6)continue;const nn=ap(hR,[Math.cos(P[A][3]),.1,Math.sin(P[A][3])]),L=.35+.47*dot(nn,LT)+(i%3===0?-.12:0);
  for(let y=Math.max(0,Math.ceil(Math.min(p[1],q[1],r[1])-.5));y<=Math.min(H-1,Math.max(p[1],q[1],r[1])-.5);y++)for(let x=Math.max(0,Math.ceil(Math.min(p[0],q[0],r[0])-.5));x<=Math.min(W-1,Math.max(p[0],q[0],r[0])-.5);x++){const a=((x+.5-p[0])*(r[1]-p[1])-(r[0]-p[0])*(y+.5-p[1]))/d,b=((q[0]-p[0])*(y+.5-p[1])-(x+.5-p[0])*(q[1]-p[1]))/d;if(a<0||b<0||a+b>1)continue;const z=p[2]*(1-a-b)+q[2]*a+r[2]*b,o=y*W+x;if(z<=Zb[o])continue;Zb[o]=z;Cb[o]=j===m-1?f.kit.trim:c;Sb[o]=0;Lb[o]=L;Ob[o]=f.id;Kb[o]=1;Hb[o]=-1}}}}
/* the neck: a column of skin from between the shoulders up inside the head, so the two never part however they lean */
function neck(f){const K=f.kit,g=f.g,a=add(add(g.X[B.Neck],ap(g.R[3],[0,ap(g.R[5],[0,0,1])[2]<-.42?.45:-.35,-.05])),f.at),b=add(seat(f),ap(g.R[5],[0,1.1,-.25])),r=neckW(f);for(let i=0;i<=14;i++){const c=add([a[0]*(1-i/14),a[1]*(1-i/14),a[2]*(1-i/14)],b,i/14),X=sx(c[0]),Y=sy(c[1],c[2]),q=r*PX;
 for(let y=Math.max(0,Math.ceil(Y-q));y<=Math.min(H-1,Y+q);y++)for(let x=Math.max(0,Math.ceil(X-q));x<=Math.min(W-1,X+q);x++){const u=(x-X)/q,v=(Y-y)/q,w=1-u*u-v*v;if(w<=0)continue;const z=c[2]+Math.sqrt(w)*r,o=y*W+x;if(z<=Zb[o])continue;Zb[o]=z;Cb[o]=i<10?K.collar??K.skin:K.skin;Sb[o]=i<10&&K.ribs&&((x-X+60)|0)%3===0?-2:0;Lb[o]=(K.collar!=null&&i<10?.4:.27)+.47*(u*LT[0]+Math.sqrt(w)*LT[2]);Ob[o]=f.id;Kb[o]=2;Hb[o]=-1}}}
/* as wide as suits both the shoulders under it and the jaw over it */
const neckW=f=>{const K=f.kit;if(!K.jw){const h=K.head.own;let m=0;for(let j=Math.round(K.cy)-9;j<K.cy-3;j++){let a=-1,z=0;for(let i=K.w/2-22;i<K.w/2+22;i++)if(h[j*K.w+i]){if(a<0)a=i;z=i}if(a>=0)m=Math.max(m,z-a+1)}K.jw=clamp(m,16,40)/PX}return clamp(K.jw*.30*.6+f.bd.rad[0]*.42*.4,.5,1.15)};
/* where the chin rests: down between the shoulders, as on the cards */
const CHINY=-.12,seat=f=>add(add(f.g.X[B.Neck],ap(f.g.R[4],[0,CHINY*(f.bd.h||1),.12])),f.at);
/* the card's own head, set on the neck and turned with it */
function head(f){const K=f.kit,R=f.g.R[5],p=seat(f),up=ap(R,[0,1,0]),fw=ap(R,[0,0,1]),an=Math.atan2(up[0],up[1]-up[2]*TILT),c=Math.cos(an),s=Math.sin(an),from=fw[2]<-.42,px_=Math.round(sx(p[0])),py=Math.round(sy(p[1],p[2])),z=p[2]+(f.fz||0),flip=f.face<0;
 const lay=(pic,z,only)=>{if(!pic)return;const r=74;for(let y=Math.max(0,py-r);y<Math.min(H,py+r);y++)for(let x=Math.max(0,px_-r);x<Math.min(W,px_+r);x++){const dx=x-px_,dy=y-py,a=dx*c+dy*s,b=-dx*s+dy*c;let i=Math.round(a+(flip?-.5:-.5));if(flip)i=-i-1;i+=K.w/2;const j=Math.round(b+K.cy);if(i<0||j<0||i>=K.w||j>=K.h)continue;const v=pic[j*K.w+i];if(!v)continue;const o=y*W+x;/* the chin and beard lie over their own chest and shoulders */if(z+(only&&Ob[o]===f.id&&Kb[o]<4?1.6:0)<=Zb[o])continue;Zb[o]=Math.max(z,Zb[o]);Hb[o]=clamp(v[0],0,255)<<16|clamp(v[1],0,255)<<8|clamp(v[2],0,255);Ob[o]=f.id;Kb[o]=9}};
 neck(f);
 lay(K.back,from?z+3:z-1.6);/* long hair hangs down over the neck */lay(from?K.behind:K.head[f.mood]||K.head.own,from?z+2:z+.35,!from)}
/* what's worn on the back (a cape, wings): a flat board fixed between the shoulders, turning, tilting and foreshortened with them */
function worn(f){const K=f.kit,pic=K.worn;if(!pic)return;const R=f.g.R[3],T=f.bd.rad[0],c=add(add(f.g.X[B.Neck],ap(R,[0,.62,-T-.35])),f.at),r=ap(R,[1,0,0]),u=ap(R,[0,1,0]),k=clamp((f.bd.h+f.bd.thick)/2,.8,1.25),ax=r[0]*k,ay=-(r[1]-r[2]*TILT)*k,bx=-u[0]*k,by=(u[1]-u[2]*TILT)*k,det=ax*by-bx*ay;if(Math.abs(det)<.06)return;
 const px=sx(c[0]),py=sy(c[1],c[2]),E=[[-48,-60],[48,-60],[48,60],[-48,60]].map(([a,b])=>[px+ax*a+bx*b,py+ay*a+by*b]),mm=(i,g)=>Math[g](...E.map(e=>e[i]));
 for(let y=Math.max(0,mm(1,'min')|0);y<=Math.min(H-1,mm(1,'max'));y++)for(let x=Math.max(0,mm(0,'min')|0);x<=Math.min(W-1,mm(0,'max'));x++){const dx=x+.5-px,dy=y+.5-py,a=(dx*by-dy*bx)/det,b=(ax*dy-ay*dx)/det,i=Math.floor(a+K.w/2),j=Math.floor(b+K.cy);if(i<0||j<0||i>=K.w||j>=K.h)continue;const v=pic[j*K.w+i];if(!v)continue;const z=c[2]+(r[2]*a-u[2]*b)*k/PX,o=y*W+x;if(z<=Zb[o]||c[1]+(r[1]*a-u[1]*b)*k/PX<-.2)continue;Zb[o]=z;Hb[o]=clamp(v[0],0,255)<<16|clamp(v[1],0,255)<<8|clamp(v[2],0,255);Ob[o]=f.id;Kb[o]=9}}
/* the two of them, in the cards' shades: a dark line round each body and where one part passes in front of another */
function paint(img){const d=img.data,N4=[1,-1,W,-W];for(let y=0,o=0;y<H;y++)for(let x=0;x<W;x++,o++){const id=Ob[o];if(!id)continue;const k=o*4;let q;
  if(Hb[o]>=0)q=un(Hb[o]);else{const R=ramp(Cb[o]);let edge=0,near=0,seam=0,fing=0;const z=Zb[o];if(x<1||y<1||x>=W-1||y>=H-1)edge=1;else for(let e=0;e<4;e++){const n=N4[e],p=o+n;if(!Ob[p])edge=1;else if(Zb[p]-z>(Kb[o]===5&&Kb[p]===5&&Ob[p]===id?9:.62)&&!(Kb[p]===9&&Kb[o]===2)||Ob[p]!==id&&Zb[p]>z)near=1;else if(Hb[p]<0&&Cb[p]!==Cb[o]&&n<0)seam=1;/* between two fingers */else if(Kb[o]===5&&Kb[p]===5&&Fb[p]>Fb[o])fing=1}
   /* a crease: how far this sits behind what's round it */
   let cv=0;if(!edge)for(let e=0;e<6;e++){const a=RX[e],p=o+RO[e];if(x+a<0||x+a>=W||p<0||p>=W*H||Ob[p]!==id)continue;const d=Zb[p]-z;cv+=d<-.12?-.12:d>.4?.4:d}
   const t=Lb[o]-cv*(Kb[o]===5?.05:.10);let v=(t<.10?1:t<.32?2:t<.50?3:t<.60?3.5:t<.84?4:4.5)+Sb[o]/2;if(seam&&!Sb[o])v--;v=clamp(fing?2:v,1,5);
   q=edge?mixc(R[0],[10,4,18],.4):near?mixc(R[0],R[1],.35):v>4?mixc(R[4],R[5],(v-4)*.55):v%1?mixc(R[v|0],R[(v|0)+1],.5):R[v];
   if(!edge&&!near&&(!Ob[o+2]||!Ob[o+1])&&x>1)q=mixc(q.map(c=>Math.min(255,c*1.2)),KEY[id],.5)}
   if(DIM[id])q=mixc(q,[14,8,26],DIM[id]);
  d[k]=q[0];d[k+1]=q[1];d[k+2]=q[2];d[k+3]=255}}
const RX=[3,-3,0,0,2,-2],RO=[3,-3,3*W,-3*W,2+2*W,-2-2*W],KEY=new Array(30).fill(0),/* a crew stands a little in the dark, so the fight in front of it reads */DIM=[],mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
/* ---------- poses ---------- */
const mir=q=>[-q[0],q[1],q[2],-q[3],q[4],q[5]],pose=(o,b)=>{const p=Object.assign({hips:[0,0,0],c:[0,0,0],h:[0,0,0],la:[.45,-.8,.3,-.2,.35,.9],ll:[.28,-.95,.14,.08,-1,-.12],at:[0,0,0],hd:[0,0,0,0],g:1,gw:0,toe:.3,orb:0,/* how much nearer to us the face is drawn: someone on their shoulders sits behind it */fz:0},b||{},o);if(o.la&&!o.ra)p.ra=mir(o.la);if(o.ll&&!o.rl)p.rl=mir(o.ll);if(!p.ra)p.ra=mir(p.la);if(!p.rl)p.rl=mir(p.ll);return p};
const GUARD=pose({c:[0,10,0],h:[0,-6,0],la:[.5,-.7,.5,-.35,.75,.6],ll:[.27,-.92,.42,.15,-1,-.3],rl:[-.28,-.94,-.05,-.17,-1,-.35]}),
 LEAP=pose({hd:[1,1,0,0],c:[0,-6,0],la:[.95,.35,.2,.5,.85,.2],ll:[.5,-.5,.7,.2,-.8,-.6],rl:[-.35,-.9,-.2,-.1,-.6,-.8],g:0}),
 LAND=pose({hd:[.8,.8,0,0],c:[0,34,0],h:[0,-26,0],la:[.7,-.7,.1,.1,-.6,.8],ll:[.6,-.45,.66,.1,-.9,-.42],g:1}),
 STUN=pose({hd:[.6,.6,.2,.2],c:[8,14,10],h:[6,10,14],la:[.3,-.95,.12,.1,-.85,.4],ll:[.3,-.92,.24,.1,-1,-.24]}),
 BENT=pose({hd:[.3,.3,.5,.5],hips:[0,22,0],c:[0,62,0],h:[0,-4,0],la:[.35,-.7,.6,0,-.6,.8],ll:[.32,-.85,.42,.1,-1,-.3]}),
 FLAT=pose({hd:[.9,.9,0,0],hips:[0,-90,0],c:[0,2,0],h:[14,4,0],la:[.95,-.2,-.1,.75,-.5,.05],ll:[.32,-.95,.06,.16,-1,-.04],rl:[-.3,-.72,.5,-.1,-.9,-.44]}),
 PLANK=pose({hd:[1,1,0,0],c:[0,-6,0],h:[0,-12,0],la:[.8,-.5,-.35,.5,-.8,-.2],ll:[.18,-1,-.05,.05,-1,-.16],g:0}),
 UPW=pose({hd:[1,1,0,0],c:[0,-6,0],h:[0,-4,0],la:[.55,.85,.1,.12,1,.12],ll:[.3,-.95,.12,.17,-1,-.12]}),
 ARCH=pose({hd:[.3,.3,.4,.4],hips:[0,-24,0],c:[0,-26,0],h:[0,-6,0],la:[.45,.6,.65,-.1,.8,.6],ll:[.34,-.82,.55,.1,-.9,-.6]}),
 SQUAT=pose({hd:[.3,.3,.6,.6],hips:[0,10,0],c:[0,24,0],h:[0,-24,0],la:[.45,-.6,.7,-.1,-.2,1],ll:[.66,-.35,.66,.1,-.95,-.4],toe:.6}),
 CHEER=pose({c:[0,-10,0],h:[0,-8,0],la:[.62,.8,.05,.14,1,.1],ll:[.28,-.95,.1,.17,-1,-.1]}),
 FLEXD=pose({c:[0,-4,0],h:[0,4,0],la:[1,.12,.12,-.32,.95,.1],ll:[.3,-.94,.12,.17,-1,-.12]}),
 SIT=pose({hd:[.9,.9,0,0],hips:[0,-8,0],c:[0,10,0],ll:[.42,.02,.9,.15,-.08,.98],la:[.45,-.7,.5,.1,-.5,.85],toe:.2}),
 KNEEL=pose({hd:[.4,.4,.5,.5],c:[0,10,0],ll:[.34,-.86,.4,.05,-.12,-1],la:[.45,-.7,.5,-.1,-.4,.9]}),
 FOURS=pose({hd:[1,1,0,0],hips:[0,72,0],c:[0,8,0],h:[0,-20,0],la:[.3,-.2,.95,.05,-.25,.95],ll:[.28,-.45,.9,.05,-.75,-.68]}),
 RUN=pose({c:[0,22,0],h:[0,-14,0],la:[.4,-.75,.5,-.1,.1,1],ra:[-.4,-.7,-.6,-.1,-.7,.6],ll:[.2,-.95,-.4,.1,-.6,-.8],rl:[-.2,-.5,.85,-.1,-.95,-.2]}),
 RUN2=pose({c:[0,22,0],h:[0,-14,0],ra:[-.4,-.75,.5,.1,.1,1],la:[.4,-.7,-.6,.1,-.7,.6],rl:[-.2,-.95,-.4,-.1,-.6,-.8],ll:[.2,-.5,.85,.1,-.95,-.2]}),
 LIMP=pose({hd:[.5,.5,.4,.4],c:[0,8,0],h:[0,14,0],la:[.3,-1,.15,.1,-.95,.2],ll:[.2,-1,.05,.08,-1,-.2],g:0}),
 TUCK=pose({c:[0,30,0],h:[0,20,0],la:[.4,-.6,.7,-.3,-.5,.6],ll:[.3,.1,.95,.1,-.8,-.6],g:0}),
 POINT=pose({c:[-10,-4,0],h:[8,-10,0],la:[.7,-.72,.1,-.75,-.4,.5],ra:[-.3,.95,.12,-.06,1,.1],ll:[.28,-.95,.1,.17,-1,-.1]});
const A=(p,x,yaw,o)=>pose(Object.assign({},o,{at:[x,(o&&o.y)||0,(o&&o.z)||0],hips:[yaw,...((o&&o.hips)||p.hips).slice(1)]}),p);
const L=52,Rr=-52;/* facing the other one, turned a little to us */
/* everybody's opening: out of the cards, a shot each */
const OPEN=(ax,bx)=>[[0,A(LEAP,ax*1.55,L,{y:7,g:0}),A(LEAP,bx*1.55,Rr,{y:7,g:0})],[.34,A(LEAP,ax*1.2,L,{y:9.2,g:0}),A(LEAP,bx*1.2,Rr,{y:9.2,g:0})],[.62,A(LAND,ax,L),A(LAND,bx,Rr),{hit:.6,fx:'dust'}],[.92,A(GUARD,ax,L),A(GUARD,bx,Rr)],[1.18,A(GUARD,ax*.8,L,{c:[0,14,0]}),A(GUARD,bx*.8,Rr,{c:[34,4,0],ra:[-.8,.1,-.5,-.3,.6,.7]})],
 /* the loser swings first */
 [1.34,A(GUARD,ax*.72,L,{c:[20,-14,8],h:[16,-14,10]}),A(GUARD,bx*.5,Rr,{c:[-38,14,0],ra:[-.1,.05,1,.35,.05,.95]}),{hit:.5,fx:'pop'}],[1.62,A(GUARD,ax*.8,L,{c:[-36,4,0],la:[.85,.1,-.45,.3,.6,.7]}),A(GUARD,bx*.55,Rr)],
 [1.78,A(GUARD,ax*.45,L,{c:[40,16,0],la:[.1,.1,1,-.4,.05,.92]}),A(STUN,bx*.6,Rr,{c:[-26,-22,-8],h:[-24,-18,-8]}),{hit:.8,fx:'pop',hurt:1}],[2.1,A(GUARD,ax*.5,L),A(STUN,bx*.62,Rr)]];
/* and the end: the arms go up over the one who's down */
const WIN=(t,x,q,qx)=>[[t,A(LAND,x,20),q],[t+.45,A(GUARD,x,8,{c:[0,2,0]}),q],[t+.8,A(CHEER,x,0),q,{win:1}],[t+1.15,A(CHEER,x,-6,{la:[.75,.66,.05,.3,.95,.1]}),q],[t+1.5,A(CHEER,x,6),q],[t+1.85,A(FLEXD,x,0),q],[t+2.3,A(FLEXD,x,4,{c:[0,2,0]}),q],[t+2.6,A(CHEER,x,0),q],[t+3.3,A(CHEER,x,-4,{la:[.75,.66,.05,.3,.95,.1]}),q]];
const down=(x,o)=>A(FLAT,x,o&&o.yaw!=null?o.yaw:-90,o);
/* where the winner's hands go */
const HOLD={press:{L:['Spine2',[0,0,-1.1]],R:['Hips',[0,-.3,-1.1]]},head:{L:['Head',[.5,.2,-.6]],R:['Spine2',[-.4,.2,-1.1]]},throat:{R:['Neck',[0,.1,.7]]},behind:{L:['Hips',[.5,.6,1]],R:['Hips',[-.5,.6,1]]},scoop:{L:['Hips',[0,-.6,-1.1]],R:['Spine2',[0,0,-1.1]]},hooks:{L:['LFore',[0,0,0]],R:['RFore',[0,0,0]]},jaw:{L:['Head',[.5,.5,-.8]],R:['Head',[-.5,.5,-.8]]},tights:{L:['Neck',[.2,0,-.6]],R:['Hips',[-.5,.2,1]]},waist:{L:['Hips',[1,.2,-.4]],R:['Hips',[-1,.2,-.4]]}};
/* up onto the broken edge of a hole in the banner: a run at it, a jump to grab it, a pull up, and a crouch on top, turned to where they'll jump (yaw). from, z: where the run starts. dir: -1 for the winner's own
   side, 1 for the far one. How high and how far away the edge is depends on the screen, so these are only the poses: the drawing puts them there (perch, below), by the
   move's PERCH, the same moments: when they start to run, leave the floor, have hold of the edge, have their feet on it, jump off, and are back on the poses' own ground */
const EDGE=(t,dir,yaw,from=5.6,z=3.4)=>{const x=dir*10.4,out=dir*78,wall=dir*150,o={g:0,z:0};return [[t+.2,A(RUN,dir*from,out,{z})],[t+.38,A(RUN2,dir*(from+10.8)/2,out,{z:z*.6})],[t+.52,A(SQUAT,x,out,{c:[0,20,0],la:[.3,-.7,-.7,.2,-.6,-.8]})],
  [t+.7,A(GUARD,x,wall,{...o,y:10,h:[0,-16,0],la:[.3,.95,.2,-.05,1,.12],ll:[.15,-1,.1,.05,-1,-.4]})],[t+.8,A(GUARD,x,wall,{...o,y:10,h:[0,-10,0],la:[.35,.9,.25,-.05,1,.12],ll:[.15,-1,.25,.05,-.9,-.6]})],
  [t+.98,A(GUARD,x,wall,{...o,y:12,c:[0,22,0],la:[.7,-.5,.3,-.1,.6,.7],ll:[.3,-.6,.7,.1,-1,-.3],rl:[-.15,-1,0,-.05,-.9,-.5]})],[t+1.14,A(SQUAT,x,dir*110,{...o,y:13.6,c:[0,34,0],la:[.45,-.85,.35,.05,-1,.2]})],
  [t+1.3,A(SQUAT,x,yaw,{...o,y:14.6,la:[.9,.2,.1,.7,.6,.1]})],[t+1.42,A(SQUAT,x,yaw,{...o,y:14.6,la:[.9,.3,.1,.6,.8,.1]})],[t+1.62,A(SQUAT,x,yaw,{...o,y:14,c:[0,40,0],la:[.5,-.5,-.8,.3,-.5,-.8]})]]},
 PERCH=(t,dir,land,q)=>Object.assign({dir,run:t+.1,jump:t+.46,grab:t+.7,pull:t+.84,top:t+1.14,go:t+1.62,land},q),late=(K,d)=>K.map(k=>[+(k[0]+d).toFixed(3),...k.slice(1)]),UPT=.75;
/* the starts and ends several moves share: up into a fireman's carry; a kick, then up to the top rope; a win after whole turns */
const CARRY=[[2.4,A(SQUAT,.4,L,{gr:HOLD.press,gw:1}),A(BENT,3.6,-60)],[2.85,A(SQUAT,.3,L,{la:[.9,.4,.3,.2,.6,.8]}),A(PLANK,.6,L-90,{hips:[0,82,0],y:9.4,g:0,orb:1.4})],[3.15,A(UPW,.3,L,{c:[0,8,0],la:[1,.3,.1,.3,.7,.6]}),A(PLANK,.3,L-90,{hips:[0,90,0],y:14.2,g:0,orb:1.7})]],
 UPTOP=[[2.3,A(GUARD,-1.2,L,{c:[30,0,0],rl:[-.2,-.3,-.9,0,-.7,-.7]}),A(STUN,2.8,Rr)],[2.46,A(GUARD,-.6,L,{c:[-20,-16,0],rl:[-.1,.35,.95,-.05,.5,.85]}),A(STUN,3.6,Rr,{c:[0,-30,0],h:[0,-24,0]}),{hit:.9,fx:'pop'}],[2.75,A(GUARD,-3.2,L,{z:3.2}),down(3.6),{hit:.7,fx:'dust',at:3.6}],
  ...EDGE(2.75,-1,72).map(([t,p])=>[t,p,down(3.6)])],
 FOLD=x=>A(FLAT,x,-90,{c:[0,34,0],h:[0,20,0]}),more=(K,i,d)=>K.map(k=>[k[0],Object.assign({},k[1],{hips:k[1].hips.map((v,j)=>j===i?v+d:v)}),k[2],k[3]]),turned=(K,d)=>more(K,0,d),tipped=(K,d)=>more(K,1,d);
const MOVES={
 press:{s:'beef',n:'Gorilla press slam',k:()=>[...OPEN(-5.6,5.6),
  [2.45,A(SQUAT,-.6,L,{gr:HOLD.press,gw:1}),A(STUN,3.6,-90,{hips:[-90,20,0]})],
  [2.62,A(SQUAT,-.6,40,{gr:HOLD.press,gw:1}),A(PLANK,2.6,-90,{hips:[-90,-20,0],y:8.4,z:2.4})],
  [2.8,A(SQUAT,-.4,30,{gr:HOLD.press,gw:1}),A(PLANK,.6,-90,{hips:[-90,-60,0],y:8.6,z:2.4})],
  [3.25,A(UPW,-.4,14,{gr:HOLD.press,gw:1}),A(PLANK,0,-90,{hips:[-90,-92,0],y:16.6,z:-.7})],
  [3.55,A(UPW,-.4,10,{gr:HOLD.press,gw:1,ll:[.5,-.8,.35,.1,-1,-.3]}),A(PLANK,0,-90,{hips:[-90,-90,0],y:15.6,z:-.7})],
  [3.95,A(UPW,-.4,14,{gr:HOLD.press,gw:1}),A(PLANK,0,-90,{hips:[-90,-92,0],y:17,z:-.7,la:[.9,.2,-.3,.7,.6,-.2]})],
  [4.18,A(UPW,-.6,30,{c:[0,26,0],la:[.4,.2,.9,0,-.3,1]}),A(PLANK,3.4,-90,{hips:[-90,-96,0],y:10,z:1})],
  [4.34,A(BENT,-1.6,34,{c:[0,44,0],la:[.35,-.5,.8,0,-.8,.6]}),down(4.4,{z:1.4}),{hit:2,fx:'slam',at:4.4}],
  [4.46,A(BENT,-2.6,34,{c:[0,44,0]}),A(FLAT,4.5,-90,{y:2.4,g:0,z:1.4})],[4.64,A(LAND,-4,30),down(4.6,{z:1.4})],...WIN(4.9,-7.2,down(4.6,{z:1.4}))]},
 vertical:{s:'tech',n:'Vertical suplex',k:()=>{const dn=A(FLAT,-5,-90,{hips:[0,270,0],z:2});return [...OPEN(-5.6,5.6),
  [2.4,A(BENT,.8,76,{hips:[0,6,0],c:[0,24,0],gr:HOLD.tights,gw:1}),A(BENT,5.6,-72,{c:[0,56,0]})],
  [2.7,A(SQUAT,1.6,76,{gr:HOLD.tights,gw:1}),A(BENT,5.6,-80,{hips:[0,44,0],y:7.4,g:0})],
  [3.05,A(UPW,2.2,66,{gr:HOLD.tights,gw:1}),A(PLANK,5,-90,{hips:[0,118,0],y:14,g:0})],
  [3.4,A(UPW,2.4,62,{gr:HOLD.tights,gw:1,c:[0,-10,0]}),A(PLANK,3.3,-90,{hips:[0,176,0],y:17.6,g:0,z:.8})],
  [4.0,A(ARCH,2.4,62,{hips:[0,-8,0],gr:HOLD.tights,gw:1}),A(PLANK,2.4,-90,{hips:[0,186,0],y:17.7,g:0,z:.8})],
  [4.22,A(ARCH,2,72,{hips:[0,-50,0],gr:HOLD.tights,gw:.8,y:4.6,g:0}),A(PLANK,-3.2,-90,{hips:[0,232,0],y:11.4,g:0,z:1.6})],
  [4.4,A(FLAT,2.6,90,{la:[.5,.8,.3,.3,.9,.3],z:-1.2}),dn,{hit:2,fx:'slam',at:-4}],
  [4.52,A(FLAT,2.6,90,{z:-1.2}),A(FLAT,-5,-90,{hips:[0,270,0],y:2.3,g:0,z:2})],[4.75,A(FLAT,2.8,90,{z:-1.2}),dn],
  [5.1,A(SQUAT,4,60,{hips:[0,-14,0],la:[.8,-.7,-.3,.4,-.9,.1]}),dn],...WIN(5.4,8.2,dn)]}},
 ssp:{s:'flip',n:'Shooting star press',k:()=>[...OPEN(-5.6,5.6),...UPTOP,...late([
  [3.92,A(LEAP,-7,80,{hips:[0,-40,0],y:18.6,g:0,la:[.5,.85,.1,.3,1,0]}),down(3.6)],
  [4.14,A(LEAP,-3,86,{hips:[0,-150,0],y:19.4,g:0,ll:[.3,-.3,.9,.1,-.7,-.7]}),down(3.6)],
  [4.36,A(PLANK,.8,90,{hips:[0,-235,0],y:14.4,la:[.9,.4,.2,.8,.6,.2]}),down(3.6)],
  [4.56,A(PLANK,3,90,{hips:[0,-272,0],y:3.4,la:[.95,.1,.4,.7,.2,.6]}),A(FLAT,3.6,-90,{c:[0,34,0],h:[0,20,0]}),{hit:2,fx:'slam',at:3.6}],
  [4.7,A(PLANK,2.4,90,{hips:[0,-268,0],y:4.6,la:[.95,.1,.4,.7,.2,.6]}),down(3.6)],
  [4.86,A(FOURS,.6,80,{hips:[0,-292,0],z:3,y:5,g:0}),down(3.6)],[5.05,A(LAND,-2.4,60,{hips:[0,-360,0],z:3.2}),down(3.6)],...tipped(WIN(5.4,-7.2,down(3.8)),-360)],UPT)],perch:PERCH(2.75,-1,5.24)},
 piledriver:{s:'blood',n:'Piledriver',k:()=>[...OPEN(-5.6,5.6),
  [2.4,A(BENT,-.4,66,{hips:[0,8,0],c:[0,38,0],gr:HOLD.waist,gw:1}),A(BENT,3.8,-80)],
  [2.8,A(SQUAT,-.3,60,{gr:HOLD.waist,gw:1}),A(PLANK,2.0,-90,{hips:[0,96,0],y:7.4,g:0})],
  [3.2,A(GUARD,-.3,54,{c:[0,-8,0],gr:HOLD.waist,gw:1}),A(PLANK,1.5,-90,{hips:[0,180,0],y:11.2,g:0,la:[.5,.7,.3,.3,.9,.2]})],
  [3.6,A(GUARD,-.3,50,{c:[0,-12,0],gr:HOLD.waist,gw:1}),A(PLANK,1.4,-90,{hips:[0,184,0],y:11.6,g:0,la:[.5,.7,.3,.3,.9,.2],ll:[.4,-1,.3,.2,-.8,-.5]})],
  [3.86,A(LEAP,-.3,50,{c:[0,-4,0],y:9.6,gr:HOLD.waist,gw:1}),A(PLANK,1.4,-90,{hips:[0,182,0],y:14,g:0,la:[.5,.7,.3,.3,.9,.2]})],
  [4.06,A(SQUAT,-.4,50,{hips:[0,-8,0],ll:[.7,-.05,.7,.4,-.1,.9],gr:HOLD.waist,gw:1}),A(PLANK,1.4,-90,{hips:[0,182,0],y:8.6,g:0,h:[0,24,0]}),{hit:2.2,fx:'slam',at:1.4}],
  [4.3,A(SQUAT,-.4,50,{hips:[0,-8,0],ll:[.7,-.05,.7,.4,-.1,.9],la:[.6,-.5,.6,.2,-.3,.9]}),A(PLANK,1.8,-90,{hips:[0,196,0],y:8.2,g:0,h:[0,24,0]})],
  [4.62,A(SQUAT,-2.4,50,{z:-2.6,ll:[.7,-.3,.66,.2,-.8,-.3]}),A(FLAT,4.2,-90,{hips:[0,270,0]}),{hit:.7,fx:'dust',at:5}],...WIN(4.95,-7.2,A(FLAT,4.2,-90,{hips:[0,270,0]}))]},
 airplane:{s:'chaos',n:'Airplane spin',k:()=>[...OPEN(-5.6,5.6),
  [2.4,A(SQUAT,.4,L,{gr:HOLD.press,gw:1}),A(BENT,3.6,-60)],
  [2.85,A(SQUAT,.3,L,{la:[.9,.4,.3,.2,.6,.8]}),A(PLANK,.6,L-90,{hips:[0,82,0],y:9.4,g:0,orb:1.4})],
  [3.15,A(UPW,.3,L,{c:[0,12,0],la:[1,.3,.1,.3,.7,.6]}),A(PLANK,.3,L-90,{hips:[0,90,0],y:14.2,g:0,orb:1.7})],
  [3.55,A(UPW,.3,L+180,{c:[0,12,0],la:[1,.3,.1,.3,.7,.6]}),A(PLANK,.3,L+90,{hips:[0,90,0],y:14.2,g:0,orb:1.7})],
  [3.8,A(UPW,.3,L+360,{c:[0,12,0],la:[1,.3,.1,.3,.7,.6]}),A(PLANK,.3,L+270,{hips:[0,90,0],y:14.2,g:0,orb:1.7,la:[1,0,-.2,1,.1,-.2]})],
  [4.0,A(UPW,.3,L+540,{c:[0,12,0],la:[1,.3,.1,.3,.7,.6]}),A(PLANK,.3,L+450,{hips:[0,90,0],y:14.2,g:0,orb:1.7,la:[1,0,-.2,1,.1,-.2]})],
  [4.2,A(UPW,.3,L+720,{c:[0,12,0],la:[1,.3,.1,.3,.7,.6]}),A(PLANK,.3,L+630,{hips:[0,90,0],y:14.4,g:0,orb:1.5,la:[1,0,-.2,1,.1,-.2]})],
  [4.36,A(UPW,.2,L+720,{c:[0,0,0]}),A(PLANK,.8,680,{hips:[0,86,0],y:17.6,g:0,la:[1,.1,0,1,.2,0]})],
  [4.5,A(UPW,.2,L+720,{c:[0,22,0],la:[.4,.2,.9,0,-.3,1]}),A(PLANK,3,750,{hips:[0,88,0],y:12,g:0,z:1.4,la:[1,.1,0,1,.2,0]})],
  [4.66,A(BENT,-2.6,L+720,{c:[0,40,0]}),A(PLANK,4,810,{hips:[0,90,0],y:2,la:[.9,.3,.2,.6,.8,.2]}),{hit:2,fx:'slam',at:4}],
  [4.8,A(BENT,-3.8,L+720,{z:-1.6,c:[0,40,0]}),A(PLANK,4,810,{hips:[0,90,0],y:2.9,la:[.9,.3,.2,.6,.8,.2]})],[5.0,A(STUN,-5,L+720,{z:-1,c:[0,10,-14]}),A(PLANK,4,810,{hips:[0,90,0],y:1.9,la:[.9,.3,.2,.6,.8,.2]})],
  ...WIN(5.35,-7.2,A(PLANK,4,810,{hips:[0,90,0],y:1.9,la:[.9,.3,.2,.6,.8,.2]})).map(k=>[k[0],Object.assign({},k[1],{hips:[k[1].hips[0]+720,k[1].hips[1],k[1].hips[2]]}),k[2],k[3]])]},
 /* ----- Beefy */
 powerbomb:{s:'beef',n:'Powerbomb',k:()=>{const dn=down(4.6,{z:1});return [...OPEN(-5.6,5.6),
  [2.4,A(BENT,-.6,66,{hips:[0,8,0],c:[0,40,0],gr:HOLD.waist,gw:1}),A(BENT,4,-80)],
  [2.75,A(SQUAT,-.4,60,{gr:HOLD.waist,gw:1}),A(BENT,3.4,-88,{hips:[0,100,0],y:9,g:0})],
  [3.05,A(UPW,-.4,56,{gr:HOLD.waist,gw:1}),A(TUCK,2.6,-88,{hips:[0,230,0],y:13.6})],
  [3.35,A(UPW,-.4,52,{gr:HOLD.waist,gw:1}),A(SIT,1.5,-88,{hips:[0,350,0],y:15,g:0,ll:[.3,0,.95,.1,-.95,.3]})],
  [3.85,A(UPW,-.5,52,{gr:HOLD.waist,gw:1,c:[0,-10,0]}),A(SIT,1.4,-88,{hips:[0,346,0],y:15.4,g:0,c:[0,-10,0],la:[.9,.5,0,.5,.8,.2],ll:[.3,0,.95,.1,-.95,.3]})],
  [4.02,A(GUARD,-.4,56,{c:[0,24,0],gr:HOLD.waist,gw:1}),A(TUCK,3.6,-90,{hips:[0,310,0],y:12.6})],
  [4.18,A(BENT,-.9,60,{c:[0,50,0],gr:HOLD.waist,gw:1}),A(FLAT,4.4,-90,{hips:[0,270,0],z:1,ll:[.35,.5,.8,.1,.1,1]}),{hit:2.2,fx:'slam',at:5}],
  [4.32,A(BENT,-1.9,60,{c:[0,46,0]}),A(FLAT,4.5,-90,{hips:[0,270,0],y:2.4,g:0,z:1,ll:[.35,.2,.95,.1,-.3,.9]})],[4.6,A(LAND,-4.2,40),A(FLAT,4.6,-90,{hips:[0,270,0],z:1})],...WIN(4.9,-7.2,A(FLAT,4.6,-90,{hips:[0,270,0],z:1}))]}},
 chokeslam:{s:'beef',n:'Chokeslam',k:()=>[...OPEN(-5.6,5.6),
  [2.35,A(GUARD,-1.4,40,{c:[14,2,0],gr:HOLD.throat,gw:1,la:[.7,.7,.1,.2,.9,.4]}),A(STUN,3.2,-70,{c:[0,-12,0],h:[0,-16,0]}),{hit:.7,fx:'pop'}],
  [2.85,A(GUARD,-1.2,40,{c:[14,2,0],gr:HOLD.throat,gw:1,la:[.6,.8,.1,.1,1,.1]}),A(STUN,3,-70,{c:[0,-14,0],h:[0,-20,0],la:[.3,.2,.9,-.4,.3,.8]})],
  [3.05,A(SQUAT,-1,40,{gr:HOLD.throat,gw:1,la:[.8,.1,-.3,.4,-.5,.5]}),A(SQUAT,3,-76,{h:[0,-20,0]})],
  [3.4,A(UPW,-.8,40,{gr:HOLD.throat,gw:1,la:[.9,.1,-.3,.6,.7,.3]}),A(LIMP,2.6,-80,{hips:[0,-8,0],y:15.4,la:[.3,.2,.9,-.4,.3,.8]})],
  [3.95,A(UPW,-.8,40,{gr:HOLD.throat,gw:1,la:[.9,.1,-.3,.6,.7,.3]}),A(LIMP,2.6,-80,{hips:[0,-12,0],y:15.8,la:[.3,.2,.9,-.4,.3,.8],ll:[.25,-.8,.5,.1,-.9,-.5]})],
  [4.12,A(GUARD,-.6,44,{c:[8,30,0],gr:HOLD.throat,gw:1}),A(LIMP,4.2,-86,{hips:[0,-55,0],y:10.6,z:1})],
  [4.26,A(BENT,-1,46,{c:[10,54,0],gr:HOLD.throat,gw:.7}),down(4.5,{z:1.2}),{hit:2.1,fx:'slam',at:5}],
  [4.4,A(BENT,-2,46,{c:[10,50,0]}),down(4.5,{y:2.4,g:0,z:1.2})],[4.65,A(LAND,-4.4,34),down(4.6,{z:1.2})],...WIN(4.95,-7.2,down(4.6,{z:1.2}))]},
 spear:{s:'beef',n:'Spear',k:()=>[...OPEN(-5.6,5.6),
  [2.4,A(GUARD,-8,60),A(STUN,2.4,Rr)],[2.8,A(KNEEL,-10,66,{c:[0,34,0],h:[0,-34,0]}),A(STUN,2,Rr,{c:[-8,16,-8]})],[3.25,A(KNEEL,-10.2,66,{c:[0,40,0],h:[0,-40,0]}),A(STUN,1.8,Rr)],
  [3.42,A(RUN,-8,76,{c:[0,34,0]}),A(STUN,1.8,Rr)],[3.58,A(RUN2,-5.6,80,{c:[0,40,0]}),A(STUN,1.8,-60,{c:[0,-4,0],h:[0,-8,0]})],
  [3.74,A(PLANK,-3.4,86,{hips:[0,66,0],y:8,la:[.4,.4,.9,-.3,.2,.95]}),A(STUN,2,-70,{c:[0,0,0],la:[.6,-.2,.7,.3,.4,.8]})],
  [3.84,A(PLANK,-1.8,88,{hips:[0,78,0],y:8.2,gr:HOLD.waist,gw:1}),A(TUCK,3.2,-86,{hips:[0,-6,0],y:9.4,c:[0,50,0],la:[.4,-.1,1,0,.1,1]}),{hit:2.2,fx:'pop'}],
  [4.02,A(PLANK,-.6,90,{hips:[0,84,0],y:6,gr:HOLD.waist,gw:1}),A(TUCK,4.2,-88,{hips:[0,-46,0],y:6.4,c:[0,40,0],la:[.4,-.1,1,0,.1,1]})],
  [4.2,A(PLANK,-.2,90,{hips:[0,88,0],y:2.4,gr:HOLD.waist,gw:1}),down(4.4,{z:-1}),{hit:1.2,fx:'slam',at:4.4}],
  [4.5,A(FOURS,-1.6,78,{h:[0,-40,0]}),down(4.6,{z:-1})],...WIN(4.85,-7.2,down(4.6,{z:-1}))]},
 f5:{s:'beef',n:'F5',k:()=>[...OPEN(-5.6,5.6),...CARRY,
  [3.55,A(UPW,.3,L,{c:[0,8,0],la:[1,.3,.1,.3,.7,.6]}),A(PLANK,.3,L-90,{hips:[0,90,0],y:14.2,g:0,orb:1.7})],
  [3.75,A(SQUAT,.3,L-14,{la:[1,.4,.1,.3,.7,.6]}),A(PLANK,.3,L-100,{hips:[0,90,0],y:12.6,g:0,orb:1.7})],
  [3.95,A(UPW,.2,L+30,{c:[24,0,0],la:[.8,.6,.3,.3,.8,.5]}),A(PLANK,.8,42,{hips:[0,86,0],y:16,g:0,orb:1.4,la:[1,.1,0,1,.2,0]})],
  [4.15,A(GUARD,-.4,L+100,{c:[30,10,0],la:[1,.2,.3,.8,.1,.6]}),A(PLANK,3,182,{hips:[0,84,0],y:11,g:0,la:[1,.1,0,1,.2,0]})],
  [4.34,A(BENT,-2.2,L+170,{c:[20,30,0]}),A(PLANK,5.4,270,{hips:[0,90,0],y:2,la:[.9,.3,.2,.6,.8,.2]}),{hit:2.1,fx:'slam',at:4.6}],
  [4.48,A(BENT,-3.8,L+220,{c:[0,30,0]}),A(PLANK,5.7,270,{hips:[0,90,0],y:2.9,la:[.9,.3,.2,.6,.8,.2]})],[4.75,A(LAND,-5.4,L+290),A(PLANK,5.9,270,{hips:[0,90,0],y:1.9,la:[.9,.3,.2,.6,.8,.2]})],
  ...turned(WIN(5.1,-8.4,A(PLANK,5.9,270,{hips:[0,90,0],y:1.9,la:[.9,.3,.2,.6,.8,.2]})),360)]},
 /* ----- Technical */
 german:{s:'tech',n:'German suplex',k:()=>{const dn=A(FLAT,-5,90,{z:1.6});return [...OPEN(-5.6,5.6),
  [2.35,A(GUARD,-.6,60,{gr:HOLD.behind,gw:.6}),A(STUN,2.6,20)],[2.6,A(GUARD,-.4,72,{c:[0,16,0],gr:HOLD.behind,gw:1}),A(STUN,2.2,76,{c:[0,14,0]})],
  [3.0,A(SQUAT,-.2,76,{gr:HOLD.behind,gw:1}),A(STUN,2.2,80,{c:[0,20,0],la:[.7,-.2,.5,.3,.3,.9]})],
  [3.3,A(ARCH,.2,80,{hips:[0,-14,0],gr:HOLD.behind,gw:1}),A(LIMP,2,84,{hips:[0,-24,0],y:11.6,la:[.9,.4,.2,.5,.8,.2]})],
  [3.55,A(ARCH,.4,84,{hips:[0,-44,0],y:7.6,g:0,gr:HOLD.behind,gw:1}),A(LIMP,-.6,88,{hips:[0,-88,0],y:14.4,la:[.9,.5,.2,.5,.8,.2],ll:[.25,-.7,.7,.1,-1,-.2]})],
  [3.78,A(ARCH,.8,86,{hips:[0,-84,0],y:6.6,g:0,c:[0,-34,0],ll:[.4,-.3,-.95,.1,-.1,-1],gr:HOLD.behind,gw:1}),A(TUCK,-3.4,90,{hips:[0,-172,0],y:8.4,c:[0,40,0],h:[0,30,0]}),{hit:2.2,fx:'slam',at:-3.4}],
  [4.2,A(ARCH,.8,86,{hips:[0,-86,0],y:6.4,g:0,c:[0,-34,0],ll:[.4,-.3,-.95,.1,-.1,-1],gr:HOLD.behind,gw:1}),A(TUCK,-3.4,90,{hips:[0,-176,0],y:8.2,c:[0,40,0],h:[0,30,0]})],
  [4.5,A(FLAT,2.8,90,{z:-1.2}),A(FLAT,-4.4,90,{hips:[0,-120,0],y:4,g:0,z:1.6}),{hit:.6,fx:'dust',at:-5}],[4.8,A(SQUAT,4,60,{hips:[0,-14,0],la:[.8,-.7,-.3,.4,-.9,.1]}),dn],...WIN(5.1,7.2,dn)]}},
 ddt:{s:'tech',n:'DDT',k:()=>{const dn=A(PLANK,6,-90,{hips:[0,90,0],y:1.9,la:[.9,.3,.2,.6,.8,.2]});return [...OPEN(-5.6,5.6),
  [2.35,A(GUARD,-1,L,{c:[20,-10,0],rl:[-.1,.05,1,0,-.4,.9]}),A(BENT,3.6,-70,{c:[0,46,0]}),{hit:.8,fx:'pop'}],
  [2.7,A(GUARD,-.6,80,{c:[0,14,0],gr:HOLD.head,gw:1}),A(BENT,5.2,-84,{hips:[0,14,0]})],[3.1,A(GUARD,-.6,80,{c:[0,18,0],gr:HOLD.head,gw:1}),A(BENT,5.2,-84,{hips:[0,16,0],la:[.6,-.4,.7,.4,-.3,.9]})],
  [3.3,A(ARCH,-.6,82,{gr:HOLD.head,gw:1}),A(BENT,4.4,-88,{hips:[0,46,0],y:8.4,g:0})],
  [3.5,A(ARCH,-1.8,86,{hips:[0,-50,0],y:5.4,g:0,gr:HOLD.head,gw:1}),A(PLANK,3.6,-90,{hips:[0,112,0],y:8.6,c:[0,14,0]})],
  [3.64,A(FLAT,-3.4,88,{gr:HOLD.head,gw:1,ll:[.35,-.5,.85,.1,-.9,-.4]}),A(PLANK,2.4,-90,{hips:[0,146,0],y:8.4,h:[0,16,0],ll:[.2,-1,.1,.1,-1,-.1]}),{hit:2.2,fx:'slam',at:0}],
  [3.95,A(FLAT,-4,88,{z:-2.2}),A(PLANK,2.4,-90,{hips:[0,158,0],y:8.8,h:[0,16,0]})],[4.3,A(FLAT,-4.6,88,{z:-2.4}),dn,{hit:.8,fx:'dust',at:6}],
  [4.65,A(SQUAT,-6.6,50,{z:-1.6,hips:[0,-14,0],la:[.8,-.7,-.3,.4,-.9,.1]}),dn],...WIN(4.95,-8.4,dn)]}},
 pedigree:{s:'tech',n:'Pedigree',k:()=>{const dn=A(PLANK,6,-90,{hips:[0,90,0],y:1.9,la:[.9,-.2,.1,.5,-.8,.1]});return [...OPEN(-5.6,5.6),
  [2.35,A(GUARD,-1,L,{c:[20,-10,0],rl:[-.1,.05,1,0,-.4,.9]}),A(BENT,3.6,-70,{c:[0,46,0]}),{hit:.8,fx:'pop'}],
  [2.75,A(GUARD,-.4,70,{c:[0,26,0],gr:HOLD.hooks,gw:1,ll:[.6,-.85,.2,.1,-1,-.2]}),A(BENT,4.8,-88,{hips:[0,30,0],la:[.7,.2,-.8,.3,.7,-.7]})],
  [3.2,A(GUARD,-.4,66,{c:[0,20,0],h:[0,-20,0],gr:HOLD.hooks,gw:1,ll:[.6,-.85,.2,.1,-1,-.2]}),A(BENT,4.8,-88,{hips:[0,32,0],la:[.6,.4,-.8,.2,.8,-.6]})],
  [3.45,A(LEAP,-.3,66,{y:11,c:[0,24,0],gr:HOLD.hooks,gw:1,ll:[.6,-.6,.4,.2,-.6,-.8]}),A(PLANK,4.6,-90,{hips:[0,84,0],y:9.6,la:[.6,.4,-.8,.2,.8,-.6]})],
  [3.64,A(KNEEL,-.6,66,{c:[0,34,0],gr:HOLD.hooks,gw:1,ll:[.6,-.7,.4,.1,-.12,-1]}),A(PLANK,5,-90,{hips:[0,100,0],y:2.6,la:[.6,.4,-.8,.2,.8,-.6]}),{hit:2.2,fx:'slam',at:-1}],
  [3.8,A(KNEEL,-.6,66,{c:[0,30,0],ll:[.6,-.7,.4,.1,-.12,-1]}),A(PLANK,5.1,-90,{hips:[0,94,0],y:3,la:[.7,.2,-.6,.4,.4,-.7]})],
  [4.2,A(KNEEL,-2,50,{c:[0,0,0]}),dn],[4.55,A(SQUAT,-6,40),dn],...WIN(4.85,-8.4,dn)]}},
 brainbuster:{s:'tech',n:'Brainbuster',k:()=>{const dn=A(FLAT,-5,-90,{hips:[0,270,0],z:2});return [...OPEN(-5.6,5.6),
  [2.4,A(BENT,.8,76,{hips:[0,6,0],c:[0,24,0],gr:HOLD.tights,gw:1}),A(BENT,5.6,-72,{c:[0,56,0]})],
  [2.7,A(SQUAT,1.6,76,{gr:HOLD.tights,gw:1}),A(BENT,5.6,-80,{hips:[0,44,0],y:7.4,g:0})],
  [3.0,A(UPW,1.6,66,{gr:HOLD.tights,gw:1}),A(PLANK,5,-90,{hips:[0,118,0],y:14,g:0})],
  [3.3,A(UPW,1.2,62,{gr:HOLD.tights,gw:1,c:[0,-10,0]}),A(PLANK,3,-90,{hips:[0,176,0],y:17.6,z:.8})],
  [4.0,A(UPW,1.2,58,{gr:HOLD.tights,gw:1,c:[0,-12,0]}),A(PLANK,2.6,-90,{hips:[0,180,0],y:17.8,z:.8,ll:[.1,-1,0,.05,-1,-.05]})],
  [4.16,A(SQUAT,.8,64,{hips:[0,-20,0],gr:HOLD.tights,gw:1}),A(PLANK,2.4,-90,{hips:[0,180,0],y:12.4,z:.8})],
  [4.3,A(SIT,-1.6,70,{hips:[0,-26,0],ll:[.85,.1,.6,.5,-.1,.85],gr:HOLD.tights,gw:.7}),A(PLANK,2.4,-90,{hips:[0,182,0],y:9,z:.8,h:[0,16,0]}),{hit:2.3,fx:'slam',at:2.4}],
  [4.6,A(FLAT,.4,90,{z:-2.8,ll:[.35,-.5,.85,.1,-.9,-.4]}),A(PLANK,1.6,-90,{hips:[0,196,0],y:9,z:1.8,h:[0,16,0]})],[4.95,A(SQUAT,4,60,{hips:[0,-14,0],la:[.8,-.7,-.3,.4,-.9,.1]}),dn,{hit:.8,fx:'dust',at:-5}],
  ...WIN(5.3,8.2,dn)]}},
 /* ----- Flippy: all from the top */
 splash450:{s:'flip',n:'450 splash',k:()=>[...OPEN(-5.6,5.6),...UPTOP,...late([
  [3.85,A(LEAP,-7.6,84,{hips:[0,40,0],y:18.6,la:[.5,.85,.1,.3,1,0]}),down(3.6)],
  [4.05,A(TUCK,-4,88,{hips:[0,170,0],y:19}),down(3.6)],[4.25,A(TUCK,-.8,90,{hips:[0,310,0],y:16.4}),down(3.6)],
  [4.4,A(PLANK,1.4,90,{hips:[0,410,0],y:10.6,la:[.9,.4,.2,.8,.6,.2]}),down(3.6)],
  [4.54,A(PLANK,3,90,{hips:[0,448,0],y:3.4,la:[.95,.1,.4,.7,.2,.6]}),FOLD(3.6),{hit:2.1,fx:'slam',at:3.6}],
  [4.68,A(PLANK,2.2,90,{hips:[0,450,0],y:5,la:[.95,.1,.4,.7,.2,.6]}),down(3.6)],[4.86,A(FOURS,.6,80,{hips:[0,432,0],z:3,y:5,g:0}),down(3.6)],[5.05,A(LAND,-2.4,60,{hips:[0,360,0],z:3.2}),down(3.7)],...tipped(WIN(5.4,-7.2,down(3.8)),360)],UPT)],perch:PERCH(2.75,-1,5.22)},
 swanton:{s:'flip',n:'Swanton bomb',k:()=>[...OPEN(-5.6,5.6),...UPTOP,...late([
  [3.85,A(PLANK,-7.4,84,{hips:[0,44,0],y:19,la:[1,.1,0,1,.1,0]}),down(3.6)],[4.1,A(PLANK,-3.6,88,{hips:[0,96,0],y:20,la:[1,.1,0,1,.1,0]}),down(3.6)],
  [4.35,A(TUCK,.6,90,{hips:[0,176,0],y:15.4}),down(3.6)],[4.56,A(FLAT,3.6,90,{hips:[0,262,0],y:3.8,g:0,la:[1,.1,.1,1,.1,.1]}),FOLD(3.6),{hit:2.1,fx:'slam',at:3.6}],
  [4.7,A(FLAT,2.8,90,{hips:[0,272,0],y:4.8,g:0,la:[1,.1,.1,1,.1,.1]}),down(3.6)],[4.95,A(SIT,-1,80,{hips:[0,330,0],z:3.2}),down(3.7)],[5.2,A(SQUAT,-3.4,60,{hips:[0,362,0],z:3.2}),down(3.8)],...tipped(WIN(5.45,-7.2,down(3.8)),360)],UPT)],perch:PERCH(2.75,-1,5.24)},
 moonsault:{s:'flip',n:'Moonsault',k:()=>[...OPEN(-5.6,5.6),...UPTOP.slice(0,3),...EDGE(2.75,-1,-72).map(([t,p])=>[t,p,down(3.6)]),...late([
  [3.95,A(ARCH,-7.4,-84,{hips:[0,-50,0],y:19,g:0,la:[.5,.85,.1,.3,1,0]}),down(3.6)],[4.2,A(ARCH,-3,-90,{hips:[0,-150,0],y:19,g:0,la:[.7,.7,.1,.4,1,0]}),down(3.6)],
  [4.42,A(PLANK,1.4,-90,{hips:[0,-226,0],y:12.6,la:[.9,.4,.2,.8,.6,.2]}),down(3.6)],[4.6,A(PLANK,4,-90,{hips:[0,-268,0],y:3.4,la:[.95,.1,.4,.7,.2,.6]}),FOLD(3.6),{hit:2.1,fx:'slam',at:3.6}],
  [4.74,A(PLANK,3.6,-90,{hips:[0,-270,0],y:4.8,la:[.95,.1,.4,.7,.2,.6]}),down(3.6)],[4.92,A(FOURS,2.4,-70,{hips:[0,-290,0],z:3.4,y:5,g:0}),down(3.6)],[5.15,A(LAND,-2.4,-50,{hips:[0,-360,0],z:3.2}),down(3.7)],...tipped(WIN(5.45,-7.2,down(3.8)),-360)],UPT)],perch:PERCH(2.75,-1,5.28)},
 destroyer:{s:'flip',n:'Canadian Destroyer',k:()=>{const dn=A(FLAT,-4.6,-90,{z:1.6});return [...OPEN(-5.6,5.6),
  [2.35,A(GUARD,-1,L,{c:[20,-10,0],rl:[-.1,.05,1,0,-.4,.9]}),A(BENT,3.6,-70,{c:[0,46,0]}),{hit:.8,fx:'pop'}],
  [2.75,A(GUARD,-1.6,76,{c:[0,24,0],gr:HOLD.waist,gw:.9}),A(BENT,3.6,-86,{hips:[0,30,0]})],[3.1,A(SQUAT,-1.4,80,{c:[0,34,0],gr:HOLD.waist,gw:1}),A(BENT,3.4,-88,{hips:[0,34,0]})],
  [3.35,A(TUCK,.6,86,{hips:[0,80,0],y:14.6,gr:HOLD.waist,gw:1,ll:[.5,-.6,.6,.2,-.9,-.3]}),A(BENT,3,-90,{hips:[0,10,0],y:8.8,g:0,c:[0,60,0]})],
  [3.6,A(TUCK,3.6,90,{hips:[0,200,0],y:16,gr:HOLD.waist,gw:1,ll:[.5,-.6,.6,.2,-.9,-.3]}),A(PLANK,2.4,-90,{hips:[0,-70,0],y:12})],
  [3.8,A(TUCK,3.8,90,{hips:[0,300,0],y:12,gr:HOLD.waist,gw:1,ll:[.6,-.2,.8,.3,-.5,.8]}),A(PLANK,3.8,-90,{hips:[0,-140,0],y:12.4})],
  [3.98,A(SIT,.8,78,{hips:[0,352,0],gr:HOLD.waist,gw:1,ll:[.9,-.05,.5,.6,-.1,.8]}),A(PLANK,3.4,-90,{hips:[0,-180,0],y:8.8,h:[0,20,0]}),{hit:2.3,fx:'slam',at:3.4}],
  [4.35,A(SIT,.8,74,{hips:[0,352,0],ll:[.9,-.05,.5,.6,-.1,.8]}),A(PLANK,3,-90,{hips:[0,-168,0],y:9,z:1.6,h:[0,20,0]})],[4.75,A(SIT,3.4,50,{hips:[0,352,0],z:-2.4}),dn,{hit:.8,fx:'dust',at:-5}],[5.05,A(SQUAT,6,40,{hips:[0,360,0]}),dn],...tipped(WIN(5.35,8.2,dn),360)]}},
 /* ----- Violent */
 tombstone:{s:'blood',n:'Tombstone piledriver',k:()=>{const dn=A(FLAT,5.4,90,{z:1});return [...OPEN(-5.6,5.6),
  [2.4,A(BENT,-.2,60,{hips:[0,8,0],c:[0,34,0],gr:HOLD.scoop,gw:1}),A(STUN,3,-80)],
  [2.75,A(SQUAT,-.2,56,{gr:HOLD.scoop,gw:1}),A(PLANK,2.4,-90,{hips:[0,0,60],y:10})],[3.05,A(GUARD,-.2,54,{gr:HOLD.scoop,gw:1,c:[0,-6,0]}),A(PLANK,2,-90,{hips:[0,0,130],y:12.4})],
  [3.3,A(GUARD,-.2,54,{c:[0,-8,0],gr:HOLD.behind,gw:1}),A(PLANK,1.7,-90,{hips:[0,0,180],y:12,la:[.4,.8,.3,.2,.9,.2]})],
  [3.8,A(GUARD,-.2,54,{c:[0,-12,0],h:[0,-10,0],gr:HOLD.behind,gw:1}),A(PLANK,1.7,-90,{hips:[0,0,180],y:12.4,la:[.4,.8,.3,.2,.9,.2],ll:[.3,-1,.2,.1,-.9,-.4]})],
  [4.0,A(KNEEL,-.3,54,{c:[0,0,0],gr:HOLD.behind,gw:1}),A(PLANK,1.7,-90,{hips:[0,0,180],y:8.8,la:[.4,.8,.3,.2,.9,.2]}),{hit:2.3,fx:'slam',at:1.6}],
  [4.35,A(KNEEL,-.4,54,{c:[0,10,0],gr:HOLD.behind,gw:1}),A(PLANK,1.8,-90,{hips:[0,0,180],y:9})],[4.75,A(KNEEL,-3,46,{c:[0,0,0]}),A(PLANK,5.4,-90,{hips:[0,-90,180],y:2.2,z:1}),{hit:.8,fx:'dust',at:6}],
  ...WIN(5.1,-8.2,A(PLANK,5.4,-90,{hips:[0,-90,180],y:1.9,z:1}))]}},
 stomp:{s:'blood',n:'Curb stomp',k:()=>{const dn=A(PLANK,5.8,-90,{hips:[0,90,0],y:1.9,la:[.9,.3,.2,.6,.8,.2]});return [...OPEN(-5.6,5.6),
  [2.35,A(GUARD,-1,L,{c:[20,-10,0],rl:[-.1,.05,1,0,-.4,.9]}),A(BENT,3.6,-70,{c:[0,46,0]}),{hit:.8,fx:'pop'}],
  [2.75,A(GUARD,-5,L),A(KNEEL,4.6,-80,{c:[0,50,0]})],[3.15,A(GUARD,-9.4,60,{c:[0,20,0]}),A(FOURS,5,-84)],
  [3.4,A(RUN,-7,74),A(FOURS,5,-84)],[3.55,A(RUN2,-5,76),A(FOURS,5,-84,{h:[0,-34,0]})],
  [3.75,A(LEAP,-2.4,70,{y:14.6,la:[.9,.5,0,.7,.7,.2],ll:[.4,-.5,.8,.1,-.8,-.6],rl:[-.2,-.1,1,-.1,-.8,.5]}),A(FOURS,5,-86,{h:[0,-34,0]})],
  [3.92,A(GUARD,-2.6,66,{y:11.6,g:0,c:[0,20,0],la:[.9,.3,-.2,.7,.5,.1],ll:[.4,-.7,-.5,.1,-.5,-.9],rl:[-.2,-.85,.5,-.05,-1,.1]}),A(PLANK,5,-88,{hips:[0,92,0],y:2.6,c:[0,6,0],la:[.7,-.2,.4,.6,.5,.2]}),{hit:2.2,fx:'slam',at:-2}],
  [4.1,A(LEAP,-4,60,{y:12.4}),A(PLANK,5,-90,{hips:[0,90,0],y:2.8,la:[.8,0,.3,.6,.7,.2]})],[4.35,A(LAND,-7.4,50),dn],...WIN(4.7,-8.4,dn)]}},
 lariat:{s:'blood',n:'Lariat',k:()=>{const dn=A(PLANK,5.9,-90,{hips:[0,-270,0],y:1.9,la:[.9,.3,.2,.6,.8,.2]});return [...OPEN(-5.6,5.6),
  [2.4,A(GUARD,-8.4,L),A(STUN,2,Rr)],[2.75,A(GUARD,-9.6,50,{c:[0,-6,0],ra:[-.6,.8,.1,-.2,1,.1]}),A(STUN,1.6,Rr,{c:[-8,20,-8]})],[3.1,A(GUARD,-9.8,60,{c:[-20,10,0],ra:[-1,.1,-.2,-.9,.1,.1]}),A(STUN,1.6,-60)],
  [3.28,A(RUN,-7.6,74,{ra:[-1,.1,-.1,-1,.2,.1]}),A(STUN,1.6,-64)],[3.45,A(RUN2,-5,74,{ra:[-1,.15,-.2,-1,.2,.1]}),A(STUN,1.6,-70,{c:[0,0,0]})],
  [3.62,A(GUARD,-1.4,66,{c:[36,8,0],ra:[-.5,.18,.85,-.2,.15,1]}),A(STUN,1.9,-76,{c:[0,-22,0],h:[0,-24,0]}),{hit:2.3,fx:'pop'}],
  [3.8,A(GUARD,.2,60,{c:[30,16,0],ra:[.1,.1,1,.5,.1,.8]}),A(PLANK,3,-88,{hips:[0,-90,0],y:12.6,la:[1,.3,.2,.9,.5,.2]})],
  [3.98,A(GUARD,.4,56,{c:[24,20,0],ra:[.3,0,1,.7,.1,.7]}),A(TUCK,4.2,-90,{hips:[0,-200,0],y:10.4})],[4.14,A(GUARD,0,54,{c:[16,16,0]}),dn,{hit:1.4,fx:'slam',at:4.4}],
  [4.28,A(GUARD,-.4,50),A(PLANK,5.2,-90,{hips:[0,-270,0],y:2.9,la:[.9,.3,.2,.6,.8,.2]})],[4.55,A(LAND,-5,40),dn],...WIN(4.85,-8.4,dn)]}},
 gts:{s:'blood',n:'Go to sleep',k:()=>{const dn=A(FLAT,4.4,-90);return [...OPEN(-5.6,5.6),...CARRY,
  [3.6,A(UPW,.1,L,{c:[0,8,0],la:[1,.3,.1,.3,.7,.6]}),A(PLANK,.3,L-90,{hips:[0,90,0],y:14.2,g:0,orb:1.7})],
  [3.85,A(UPW,-1.4,58,{la:[.5,.7,.6,.1,.4,.9]}),A(PLANK,3.4,-62,{hips:[0,80,0],y:15.4,la:[.8,.2,.4,.5,.3,.7]})],
  [4.08,A(GUARD,-2,64,{c:[0,-16,0],rl:[-.12,.45,.95,-.05,-.9,.3]}),A(PLANK,4.8,-84,{hips:[0,58,0],y:9.6,c:[0,10,0],la:[.7,-.4,.4,.5,-.6,.4]}),{hit:2.3,fx:'pop'}],
  [4.26,A(GUARD,-2.2,60,{c:[0,-10,0],rl:[-.12,.1,1,-.05,-1,.1]}),A(STUN,4.4,-92,{hips:[0,-8,0],y:10,g:0,c:[0,-26,0],h:[0,-34,0],la:[.8,.2,-.3,.6,.4,-.2]})],
  [4.5,A(GUARD,-2.6,54),A(STUN,3.8,-90,{hips:[0,-16,0],c:[0,-16,0],ll:[.3,-.7,.6,.1,-.9,-.6]})],[4.8,A(GUARD,-3,50),dn,{hit:1,fx:'dust',at:4.4}],...WIN(5.1,-7.2,dn)]}},
 /* ----- Chaotic */
 stunner:{s:'chaos',n:'Stunner',k:()=>[...OPEN(-5.6,5.6),
  [2.35,A(GUARD,-1,L,{c:[20,-10,0],rl:[-.1,.05,1,0,-.4,.9]}),A(BENT,3.8,-70,{c:[0,44,0]}),{hit:.8,fx:'pop'}],
  [2.65,A(GUARD,.2,-20,{la:[.7,.4,-.4,.1,.6,-.7]}),A(BENT,4.6,-84,{c:[0,34,0]})],[2.9,A(GUARD,-.2,-74,{c:[0,6,0],gr:HOLD.jaw,gw:1}),A(BENT,4.8,-88,{c:[0,28,0],hips:[0,18,0],h:[0,-20,0]})],
  [3.1,A(LEAP,-.4,-78,{y:10.4,gr:HOLD.jaw,gw:1,ll:[.4,-.4,.9,.1,-.8,.2]}),A(BENT,4.7,-88,{c:[0,26,0],hips:[0,18,0],h:[0,-20,0]})],
  [3.26,A(SIT,-1.4,-78,{gr:HOLD.jaw,gw:1}),A(KNEEL,4.4,-90,{hips:[0,24,0],c:[0,24,0],h:[0,-34,0]}),{hit:2.3,fx:'pop'}],
  [3.48,A(SIT,-1.8,-76,{c:[0,20,0]}),A(ARCH,4.4,-90,{hips:[0,-8,0],y:12.4,g:0,h:[0,-24,0],la:[.8,.2,-.4,.7,.5,-.2]})],
  [3.75,A(SIT,-2,-70),A(STUN,3.6,-90,{hips:[0,-14,0],c:[0,-14,0],h:[0,-20,0]})],[4.05,A(SIT,-2.2,-60),down(4.6),{hit:1.2,fx:'slam',at:4.6}],
  [4.4,A(SQUAT,-3.6,-30,{hips:[0,4,0]}),down(4.6)],...WIN(4.7,-7.2,down(4.6))]},
 cutter:{s:'chaos',n:'Cutter',k:()=>{const dn=A(PLANK,6,-90,{hips:[0,90,0],y:1.9,z:-1.4,la:[.9,.3,.2,.6,.8,.2]});return [...OPEN(-5.6,5.6),
  [2.4,A(SQUAT,-7,60,{c:[0,40,0]}),A(STUN,2.4,Rr)],[2.9,A(SQUAT,-7,60,{c:[0,44,0],h:[0,-40,0]}),A(STUN,2.6,-60,{c:[0,20,0]})],
  [3.1,A(RUN,-4.4,70),A(STUN,2.8,-70)],[3.3,A(LEAP,-1,10,{y:12.6,la:[.8,.6,-.2,.4,.8,-.4]}),A(STUN,3.4,-80,{c:[0,18,0]})],
  [3.48,A(PLANK,-3.2,-76,{hips:[0,-50,0],y:12.6,gr:HOLD.jaw,gw:1,ll:[.35,-.8,.4,.1,-.9,-.3]}),A(BENT,4.2,-88,{hips:[0,40,0],y:9.6,g:0,c:[0,24,0],h:[0,-24,0]})],
  [3.68,A(FLAT,-5.4,-90,{z:1.2,gr:HOLD.jaw,gw:1}),A(PLANK,5.4,-90,{hips:[0,92,0],y:2.4,z:-1.4,la:[.9,-.1,.3,.7,.5,.2]}),{hit:2.2,fx:'slam',at:-.4}],
  [3.84,A(FLAT,-5.4,-90,{z:1.2}),A(PLANK,5.6,-90,{hips:[0,90,0],y:3,z:-1.4,la:[.9,.1,.3,.7,.6,.2]})],[4.2,A(FLAT,-5.6,-90,{z:1.2}),dn],[4.55,A(SIT,-6,-50,{hips:[0,-6,0]}),dn],[4.8,A(SQUAT,-6.4,-10),dn],...WIN(5.05,-8.4,dn)]}},
 superkick:{s:'chaos',n:'Superkick',k:()=>[...OPEN(-5.6,5.6),
  [2.4,A(GUARD,-7,20),A(STUN,3.4,Rr)],...[2.65,3.0].flatMap(t=>[[t,A(GUARD,-7,24,{ll:[.4,-.4,.85,.1,-.9,-.3]}),A(STUN,3.4,Rr,{c:[8,18,8]})],[t+.17,A(GUARD,-7,24),A(STUN,3.4,Rr),{hit:.5,fx:'dust',at:-5}]]),
  [3.4,A(GUARD,-4.6,16),A(STUN,3.4,-60,{c:[0,2,0],h:[0,-4,0]})],[3.55,A(GUARD,-2.8,6,{c:[0,4,6],ll:[.8,.1,.6,-.1,-.5,.2]}),A(STUN,3.4,-66,{c:[0,0,0],h:[0,-4,0]})],
  [3.7,A(GUARD,-3.6,0,{hips:[0,0,28],c:[0,0,14],h:[0,0,-20],ll:[.9,.42,.1,.9,.55,.05],rl:[-.02,-1,.05,.3,-.95,0],la:[.5,-.7,.4,.2,.4,.8],ra:[-.8,-.3,.3,-.3,.6,.6]}),A(STUN,3.8,-76,{c:[0,-24,0],h:[0,-44,0]}),{hit:2.3,fx:'pop'}],
  [3.92,A(GUARD,-3.6,0,{hips:[0,0,20],c:[0,0,12],h:[0,0,-20],ll:[.95,.28,.1,1,.25,.05],rl:[-.02,-1,.05,.3,-.95,0]}),A(STUN,3.6,-84,{hips:[0,-24,0],y:9.4,g:0,c:[0,-20,0],h:[0,-30,0],la:[.9,.3,0,.7,.7,0]})],
  [4.2,A(GUARD,-5,14),down(4.6),{hit:1.3,fx:'slam',at:4.6}],[4.34,A(GUARD,-5.6,20),down(4.6,{y:2.4,g:0})],[4.6,A(GUARD,-6.2,30),down(4.6)],...WIN(4.9,-7.2,down(4.6))]},
 claymore:{s:'chaos',n:'Claymore kick',k:()=>[...OPEN(-5.6,5.6),
  [2.4,A(GUARD,-8.4,L),A(STUN,3,Rr)],[2.85,A(SQUAT,-10,60,{c:[0,30,0],h:[0,-34,0]}),A(STUN,3,Rr,{c:[8,18,8]})],
  [3.05,A(RUN,-8.6,74),A(STUN,3,Rr)],[3.2,A(RUN2,-6.6,76),A(STUN,3,-60)],[3.35,A(RUN,-4.8,78),A(STUN,3,-64)],
  [3.52,A(LEAP,-3.6,70,{hips:[0,-34,0],y:12.4,ll:[.2,-.5,.8,.1,-.9,-.2],rl:[-.15,-.2,1,-.05,-.3,1]}),A(STUN,3,-70,{c:[0,2,0]})],
  [3.66,A(PLANK,-3.6,66,{hips:[0,-62,0],y:14.6,la:[.9,.2,-.2,.8,.4,.1],ll:[.3,-.7,.6,.1,-.7,-.7],rl:[-.12,-.75,.65,-.05,-.8,.6]}),A(STUN,3.6,-78,{c:[0,-24,0],h:[0,-40,0]}),{hit:2.3,fx:'pop'}],
  [3.85,A(PLANK,-4.4,70,{hips:[0,-78,0],y:9,z:2,la:[.9,.2,-.2,.8,.4,.1],rl:[-.12,-.85,.5,-.05,-.9,.4]}),A(PLANK,4.4,-88,{hips:[0,-50,0],y:9,la:[.9,.4,.2,.7,.7,.2]})],
  [4.02,A(FLAT,-5,80,{z:3.2,la:[.9,-.2,-.1,.75,-.5,.05]}),down(4.7),{hit:1.4,fx:'slam',at:4.7}],[4.4,A(FLAT,-5,80,{z:3.2}),down(4.7)],[4.7,A(SQUAT,-5.4,50,{z:2.8,hips:[0,-14,0],la:[.8,-.7,-.3,.4,-.9,.1]}),down(4.7)],...WIN(5.0,-7.2,down(4.7))]}
};
/* between two keys */
function blend(a,b,t){const l=(x,y)=>x+(y-x)*t,ar=(x,y)=>x.map((v,i)=>l(v,y[i])),o={gr:b.gw?b.gr:a.gr};if(a.gw&&b.gw&&a.gr&&b.gr)o.gr=Object.fromEntries(Object.keys(b.gr).map(S=>{const p=a.gr[S],q=b.gr[S];return [S,p&&p[0]==='@'&&q[0]==='@'?['@',ar(p[1],q[1])]:q]}));for(const k of['hips','c','h','la','ra','ll','rl','at','hd'])o[k]=ar(a[k],b[k]);for(const k of['g','gw','toe','orb','fz'])o[k]=l(a[k],b[k]);if(a.roll||b.roll)o.roll=l(a.roll||0,b.roll||0);if(a.hh||b.hh)o.hh=ar(a.hh||[0,0],b.hh||[0,0]);return o}
function when(K,t,i){let k=0;while(k<K.length-2&&t>=K[k+1][0])k++;const p=K[k],q=K[k+1],u=clamp((t-p[0])/(q[0]-p[0]),0,1),hit=q[3]&&q[3].hit>=.5,P=blend(p[i],q[i],hit?u*u:u*u*(3-2*u));if(K.sh)P.at=add(P.at,K.sh(t));return P}
/* ---------- one frame of the pair ---------- */
/* how low the head reaches, hair and hat too: it's bigger than the mesh under it */
function crown(f){const K=f.kit;if(!K.tall){const h=K.head.own;let j=0;while(j<K.h&&!h.slice(j*K.w,(j+1)*K.w).some(Boolean))j++;K.tall=clamp((K.cy-j)/PX,2,8)}const R=f.g.R[B.Head],p=f.g.X[B.Neck][1]+ap(f.g.R[4],[0,CHINY*(f.bd.h||1),0])[1];return p+Math.min(0,R[4]*K.tall)-Math.abs(R[3])*1.6-Math.abs(R[5])*.6}
function stand(M,f,P,foe){f.bd=bodyOf(M,f.kit);f.v=f.v||new Float32Array(M.nv*6);f.fz=P.fz;P.at0=P.at;f.g=rig(M,f.bd,P,foe);
 const lo=Math.min(skin(M,f.bd,f.g,P,f.v),crown(f)+.5),y=Math.max(-lo,-lo*P.g+P.at[1]*(1-P.g));f.at=[P.at[0],y,P.at[2]];P.at0=f.at;
 /* the hands know where the shoulders are once the feet are down */
 if(P.gw>0&&(foe||P.gr)){P.at0=f.at;f.g=rig(M,f.bd,P,foe);skin(M,f.bd,f.g,P,f.v)}}
/* KEEPING THEM APART: a body as eleven rounded limbs, each as thick as its mesh is round that bone, to find where the two sink into each other */
const LIMBS=[['Hips','Spine2',1],['Spine2','Neck',1],['LUp','LLeg',1],['LLeg','LFoot',.8],['RUp','RLeg',1],['RLeg','RFoot',.8],['LArm','LFore',.5],['LFore','LHand',.3],['RArm','RFore',.5],['RFore','RHand',.3]].map(([p,q,w])=>[B[p],B[q],w]);
const girth=(M,bd)=>{if(bd.rad)return bd.rad;return bd.rad=LIMBS.map(([p,q])=>{const A=bd.at(p),D=add(bd.at(q),A,-1),l=dot(D,D);let n=0,sum=0;for(let i=0;i<M.nv;i++){let k=0;for(let e=1;e<4;e++)if(M.bw[i*4+e]>M.bw[i*4+k])k=e;const own=M.bi[i*4+k];if(own!==p&&!(p===B.Hips&&(own===B.Spine||own===B.Spine1)))continue;const v=add([bd.V[i*3],bd.V[i*3+1],bd.V[i*3+2]],A,-1),u=clamp(dot(v,D)/l,0,1);if(u<=.02||u>=.98)continue;sum+=Math.hypot(...add(v,D,-u));n++}return n?sum/n:.8})};
const limbs=(M,f,g,at)=>{const w=girth(M,bodyOf(M,f.kit)),o=LIMBS.map(([p,q,k],i)=>[add(g.X[p],at),add(g.X[q],at),w[i],k]),h=add(g.X[B.Head],at),u=ap(g.R[B.Head],[0,1,0]);o.push([add(h,u,.9),add(h,u,2.6),1.5,1]);return o};
/* how close two lines come: a to b and c to d, the second one moved by x, y and z */
const gap=(a,b,c,d,y=0,z=0,x=0)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-c[0],vy=d[1]-c[1],vz=d[2]-c[2],wx=a[0]-c[0]-x,wy=a[1]-c[1]-y,wz=a[2]-c[2]-z,A=ux*ux+uy*uy+uz*uz,E=vx*vx+vy*vy+vz*vz,F=vx*wx+vy*wy+vz*wz,C=ux*wx+uy*wy+uz*wz,G=ux*vx+uy*vy+uz*vz,n=A*E-G*G;let s=n>1e-6?clamp((G*F-C*E)/n,0,1):0,t=(G*s+F)/E;if(t<0){t=0;s=clamp(-C/A,0,1)}else if(t>1){t=1;s=clamp((G-C)/A,0,1)}const X=wx+ux*s-vx*t,Y=wy+uy*s-vy*t,Z=wz+uz*s-vz*t;return Math.sqrt(X*X+Y*Y+Z*Z)};
/* the pairs near enough to touch at all, then how much they sink in for one step */
const near=(A,C)=>{const o=[];for(const [p,q,r,w] of A)for(const [p2,q2,r2,w2] of C){const R=r+r2,hx=Math.min(Math.max(p[0],q[0]),Math.max(p2[0],q2[0]))-Math.max(Math.min(p[0],q[0]),Math.min(p2[0],q2[0]));if(hx>-R-1.8)o.push([p,q,p2,q2,R*.92,w*w2])}return o};
const sunk=(L,y,z,x)=>{let v=0;for(const [p,q,p2,q2,r,w] of L){const d=r-gap(p,q,p2,q2,y,-z,-x);if(d>0)v+=d*d*w}return v};
/* the attacker steps nearer to us or further away, which the eye hardly sees, or a little to the side, and someone in the air rides a little higher, by whatever keeps the
   two clear of each other: the smoothest path through the finish, worked out once before it starts */
const STEP=[-4.8,-4,-3.2,-2.4,-1.6,-.8,0,.8,1.6,2.4,3.2,4,4.8].flatMap(z=>[0,.9,1.8].flatMap(y=>[-1.8,-.9,0,.9].map(x=>[z,y,x])));
async function apart(M,K,a,b,end){return way(end,t=>{const [P,Q]=poses(K,t);stand(M,b,Q,null);stand(M,a,P,{X:b.g.X,R:b.g.R,at:b.at,k:b.bd.thick});return [near(limbs(M,a,a.g,a.at),limbs(M,b,b.g,b.at)),1-Q.g]})}
/* touch(t): poses them and says which limbs could meet, and how free the second one is to rise (below 0, the first one) */
async function way(end,touch){let tick=performance.now();const F=12,N=Math.ceil(end*F)+1,from=[];let run=null;const n=STEP.length,go=STEP.map(p=>STEP.map(q=>(p[0]-q[0])**2*.4+(p[1]-q[1])**2*.6+(p[2]-q[2])**2*.6));
 for(let i=0;i<N;i++){const [L,air]=touch(i/F);if(performance.now()-tick>9){await new Promise(r=>setTimeout(r));tick=performance.now()}const c=STEP.map(([z,y,x])=>(L.length?sunk(L,y*air,z,x):0)*2+z*z*.01+y*y*.05+x*x*.06);
  if(!run){run=c;from.push(null);continue}const nx=new Array(n),fr=new Array(n);for(let j=0;j<n;j++){let best=1e9,k0=0;for(let k=0;k<n;k++){const q=run[k]+go[j][k];if(q<best){best=q;k0=k}}nx[j]=best+c[j];fr[j]=k0}run=nx;from.push(fr)}
 let j=run.indexOf(Math.min(...run));const path=new Array(N);for(let i=N-1;i>=0;i--){path[i]=STEP[j];if(from[i])j=from[i][j]}
 const sm=path.map((_,i)=>[0,1,2].map(e=>{let v=0,n=0;for(let k=-1;k<=1;k++){const w=2-Math.abs(k);v+=path[clamp(i+k,0,N-1)][e]*w;n+=w}return v/n}));
 return t=>{const u=clamp(t*F,0,N-1),i=Math.floor(u),q=sm[Math.min(N-1,i+1)];return sm[i].map((v,e)=>v+(q[e]-v)*(u-i))}}
/* A BODY OF THEIR OWN: the body type their look says, how much of a fuller (or thinner) one is mixed in, and a height. TALL names the cast's heights by
   character; anyone else gets a little of both worked out from their id */
const TALL=`1.2:long-way|1.16:brick-hardly,goldberg|1.14:helllga|1.12:the-tooth,burlap,big-tobacco,three-minis,wax-pres|1.1:sbs-rick,deckin,pencil,barnaby|1.08:met-gala|1.07:moby-dick,connor|1.06:sbs-he-carpet,fridge,houseboat,hogslapper,ted-turnsby,climt,neesen,greek,roman,zaddy,grinch,kroeger,fantass|1.05:zang,creator,she-carpet,liberty,eileen,lactose,red-queen,perfect,katy|1.04:trukk,jack-smack,the-crab,futurist,tallglass,two-dicks|1.03:knifer,liz-ard,eat-pray|1.02:porkpie|1:one-man,jugg,main-man,plaster,jenga|.98:terry-pudding,burgerman,nastyman,tax-evadin,hatter,single-sock,skeevy|.97:term-life,loud-lenny,2-holds,daragh|.95:goth-faze,daisy|.94:smark,matt-matt,nacho,toots,samurai,holly,blorb|.93:giuliani,sam-shy,bashful,cat-from,zip-r,jaxxon,pj-pants|.92:lemon,greasy,stephanie|.9:turtle,hammond,mcrib,sweeps,breadn,freddie,cuba,pissboy,tiddly|.84:a-dog,rudy-from,gerbil,mickeld,mandy|.82:shrimp`.split('|').map(l=>{const [h,v]=l.split(':');return [+h,v.split(',')]});
function frameOf(w,build,ht){const id=String(w.id),n=[...id].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261),u=(n%97)/96-.5,v=((n>>>9)%89)/88-.5,q=id.startsWith('sbs-')&&TALL.find(b=>b[1].some(k=>id.includes(k)));
 return {s:build,h:(q?q[0]+u*.02:1+u*.1)*(ht==='tall'?1.1:ht==='short'?.76:1),f:v*(q?.3:.6)}}
function bodyOf(M,K){if(K.bd)return K.bd;const F=K.frame||{s:K.build,h:1,f:0},A=M.b[F.s],to=M.b[K.F?(F.f>0?5:12):F.f>0?2:9],k=Math.abs(F.f),J=A.J.map((v,i)=>(v+(to.J[i]-v)*k)*F.h),V=A.V.map((v,i)=>(v+(to.V[i]-v)*k)*F.h),bd={J,V,N:A.N.slice(),at:i=>[J[i*3],J[i*3+1],J[i*3+2]]};bd.V0=Float32Array.from({length:M.mv.length*3},(_,i)=>V[M.mv[i/3|0]*3+i%3]);bd.N0=Float32Array.from({length:M.mv.length*3},(_,i)=>A.N[M.mv[i/3|0]*3+i%3]);bd.hd=A.hd.map((D,e)=>D.map((v,i)=>(v+(to.hd[e][i]-v)*k)*F.h));bd.hn=A.hn;bd.now=[0,0,0,0];bd.k0=F.h;bd.uv=wrap(M,bd);
 const hips=b=>{let n=0,sum=0;for(let i=0;i<M.nv;i++){const y=b.V[i*3+1]-b.J[1];if(M.bi[i*4]!==B.Hips||y<-.2)continue;sum+=Math.hypot(b.V[i*3],b.V[i*3+2]-b.J[2]);n++}return sum/n};
 bd.h=J[B.Head*3+1]/M.b[1].J[B.Head*3+1];bd.hip=hips(bd)/hips(M.b[1]);bd.thick=girth(M,bd)[0]/girth(M,M.b[1])[0];girth(M,bd);return K.bd=bd}
/* A MOVE FITTED TO THE TWO OF THEM: whoever's in the air by themselves keeps the same height over the mat; whoever's being lifted is as much higher as the
   lifter is taller; and the two stand as much further apart as they're bigger. Landings stay on the mat, or on the body that's lying there */
function fit(M,K,ka,kb){const A=bodyOf(M,ka),Q=bodyOf(M,kb),R=M.b[1],v=new Float32Array(M.nv*6),low=(bd,kit,P0)=>{const P=Object.assign({},P0,{gw:0,hd:[0,0,0,0]}),g=rig(M,bd,P,null);return Math.min(skin(M,bd,g,P,v),crown({kit,bd,g})+.5)},r0=girth(M,R)[0],wide=girth(M,A)[0]+girth(M,Q)[0]-2*r0,slam=(K.find(k=>k[0]>2&&k[3]&&k[3].fx==='slam')||[99])[0];let home=null;
 return K.map(([t,p,q,x])=>{p=Object.assign({},p);q=Object.assign({},q);const lp=p.at[1]+low(R,ka,p),lq=q.at[1]+low(R,kb,q),flat=Math.abs(Math.cos(q.hips[1]*rad))<.5&&(q.g>.5||lq<1),dx=q.at[0]-p.at[0],d=Math.abs(dx),s=Math.sign(dx)||1;
  let yp=p.at[1],yq=q.at[1],xp=p.at[0],xq=q.at[0],zp=p.at[2];
  if(p.g<1)yp=(flat&&d<6&&lp>.8&&lp<5?lp*Q.thick:lp)-low(A,ka,p);
  if(q.g<1)yq=(flat&&lq<.9?0:lq>.5?lq*A.h:lq)-low(Q,kb,q)+(q.orb>.5?.6:0);
  if(t>=slam&&p.g>.5&&q.at[2]>-20){/* they get up where they landed: nobody shuffles along sitting or kneeling, and on their feet it's a step or two at most, on the far side of the one who's down */const g=rig(M,A,p,null),up=Math.min(g.X[B.LFoot][1],g.X[B.RFoot][1])<-5*A.h;if(!home)home=[xp,zp,up];const w=up?3.2:.4;xp=clamp(xp,home[0]-w,home[0]+w);zp=!up?home[1]:flat?Math.min(zp,q.at[2]+(home[2]?0:2.4)-4.4*clamp((t-slam)/.5,0,1)):zp}
  else if(d>.3&&t>.9){const near=clamp((8-d)/3,0,1),e=(d*((A.h+Q.h)/2-1)+wide*.7)*near*Math.min(1,d/2.5);xp-=s*e/2;xq+=s*e/2}
  p.at=[xp,yp,zp];q.at=[xq,yq,q.at[2]+(home&&!home[2]?2.4*clamp((t-slam)/.4,0,1):0)];if(q.orb)q.orb+=.4+wide*.35;return x?[t,p,q,x]:[t,p,q]})}
/* the move a match ends with: the one asked for, a team's own (boutteam.js), or the winner's finisher */
const moveOf=o=>{const mate=(o.more||[])[0],team=mate&&mate.ally&&window.BOUT.teamPath,m=MOVES[o.move];return m&&(m.s!=='tag'||team)?o.move:team&&!m?window.BOUT.teamOf(o.w,mate.w):finOf(o.w)};
const PATHS=new Map(),pathOf=(M,o,kw,kl,km)=>{const m=moveOf(o),tag=MOVES[m].s==='tag',n=(o.more||[]).length,key=[m,tag?o.more[0].w.id:'',kw.build,kl.build,o.w.id,o.l.id,n,(o.more||[]).filter(q=>q.ally).length,o.item].join();if(!PATHS.has(key)){if(PATHS.size>12)PATHS.clear();if(tag)o=Object.assign({},o,{lift:MOVES[m].lift?window.BOUT.lifter(M,kw,km):''});let k0=MOVES[m].k(o);const br=n&&window.BOUT.melee?window.BOUT.melee(k0,o.more):null;PATHS.set(key,(async()=>{let K,sh;if(tag)({K,sh}=await window.BOUT.teamPath(M,k0,br,o,kw,kl,km));else{if(br)k0=br.K;K=fit(M,k0,kw,kl)}K.mv=MOVES[m];K.o=o;if(br){K.gap=br.gap;K.crowd=br.crowd;K.hits=br.hits}if(!tag)K.dz=await apart(M,K,{id:1,kit:kw},{id:2,kit:kl},K[K.length-1][0]-.35);if(K.crowd&&window.BOUT.party)window.BOUT.party(K,poses(K,K.find(k=>k[3]&&k[3].win)[0]+.4)[0].at);K.ft=[1,2].map(i=>steps(M,K,i,bodyOf(M,i===1?kw:kl),K[K.length-1][0]));if(sh)K.crowd[0].K.sh=sh;K.sq=writhe(K);return K})())}return PATHS.get(key)};
/* DOWN, NOT OUT: once the loser is flat for good they hold their head, roll, kick and try to get up, so nobody looks dead. SQ: what they go through, on their back and face down (roll: how far onto their side, towards us; hh: which hands hold the head, placed in rig());
   writhe() finds when it starts (after the last hit, or once the winner is off them), squirm() gives the pose */
const SQ={up:[
  {roll:0,hh:[1,1],c:[0,20,0],h:[0,14,8],ll:[.3,-.35,.9,.08,-.95,-.4],rl:[-.26,-.8,.5,-.1,-1,-.3]},
  {roll:72,hh:[1,1],c:[0,30,0],h:[0,18,-6],ll:[.2,-.3,.95,.08,-.85,-.65],rl:[-.2,-.5,.85,-.06,-.8,-.75]},
  {roll:58,hh:[1,1],c:[0,18,0],h:[0,8,8],ll:[.2,-.75,.6,.06,-.9,-.4],rl:[-.2,-.25,.95,-.06,-.85,-.6]},
  {roll:-8,hh:[1,1],c:[0,-4,0],h:[0,-6,-8],ll:[.3,-.6,.75,.1,-.95,-.45],rl:[-.3,-.92,.3,-.1,-1,-.2]},
  {roll:-20,hh:[1,1],c:[0,24,0],h:[0,14,6],ll:[.25,-.35,.9,.06,-.9,-.55],rl:[-.2,-.65,.7,-.06,-.9,-.55]},
  {roll:0,hh:[1,0],c:[0,32,0],h:[0,16,0],ra:[-.8,-.5,.3,-.3,-.6,.75],ll:[.3,-.9,.3,.1,-1,-.15],rl:[-.3,-.4,.9,-.1,-.9,-.5]}],
 dn:[
  {roll:0,hh:[1,1],c:[0,-4,0],h:[0,-4,8],ll:[.2,-1,.02,.05,-.35,-.95],rl:[-.2,-1,.02,-.05,-1,-.05]},
  {roll:74,hh:[1,1],c:[0,28,0],h:[0,16,-6],ll:[.2,-.35,.95,.06,-.85,-.65],rl:[-.2,-.55,.8,-.06,-.8,-.7]},
  {roll:100,hh:[1,1],c:[0,20,0],h:[0,10,8],ll:[.2,-.75,.6,.06,-.9,-.4],rl:[-.2,-.3,.95,-.06,-.85,-.6]},
  {roll:40,hh:[1,1],c:[0,14,0],h:[0,6,-6],ll:[.22,-.8,.5,.05,-.95,-.4],rl:[-.22,-.95,.2,-.05,-.7,-.7]},
  {roll:0,hh:[1,0],c:[0,-22,0],h:[0,-16,0],ra:[-.45,-.1,.9,-.1,.35,1],ll:[.22,-1,.05,.05,-1,-.05],rl:[-.22,-1,.02,-.05,-.3,-.95]}]};
const writhe=K=>{const flat=q=>Math.abs(Math.cos(q.hips[1]*rad))<.35&&(q.g>.5||q.at[1]<3)&&q.at[2]>-20;let i=K.length;while(i>1&&flat(K[i-1][2]))i--;if(i>=K.length)return null;const hit=Math.max(0,...K.filter(k=>k[3]&&k[3].hit).map(k=>k[0])),win=(K.find(k=>k[3]&&k[3].win)||K[K.length-1])[0];return {t:Math.max(K[i][0],hit,win-1.3)+.15,up:Math.sin(K[K.length-1][2].hips[1]*rad)<0,n:[...String(K.o.l.id)].reduce((h,c)=>(h*31+c.charCodeAt(0))%97,7)}};
function squirm(q,t,S){const L=S.up?SQ.up:SQ.dn,b=.62,u=(t-S.t)/b,k=Math.floor(u),at=i=>Object.assign({},q,{la:[.6,.3,.7,-.4,.8,.3],ra:[-.6,.3,.7,.4,.8,.3],hd:[.6,.6,.2,.2],gw:0,g:1},L[(i+S.n)%L.length]),f=clamp((u-k)/.72,0,1),P=blend(at(k),at(k+1),f*f*(3-2*f)),w=clamp((t-S.t)/.45,0,1),o=(P.roll*=ap(mul(eul(q.hips),spin([0,1,0],90)),[0,0,1])[2]<0?-1:1,blend(q,P,w*w*(3-2*w)));o.h=[o.h[0]+Math.sin(t*8)*4*w,o.h[1],o.h[2]];if(q.ft)o.ft=Object.fromEntries(Object.keys(q.ft).map(s=>[s,q.ft[s].map(v=>v*(1-w))]));return o}
/* the two poses at a moment, with that done */
const poses=(K,t)=>{const p=when(K,t,1),q=when(K,t,2);if(K.dz){const [z,y,x,up=0]=K.dz(t);p.at=[p.at[0]+x,p.at[1]+up,p.at[2]+z];q.at=[q.at[0],q.at[1]+y,q.at[2]]}if(q.orb){const y=p.hips[0]*rad;q.at=[q.at[0]-Math.sin(y)*q.orb,q.at[1],q.at[2]-Math.cos(y)*q.orb]}if(K.ft){p.ft=K.ft[0](t);q.ft=K.ft[1](t)}/* they don't stop while the winner climbs back into the card */if(K.sq&&t>K.sq.t)return [p,squirm(q,t>=K[K.length-1][0]-.4&&K.live>t?K.live:t,K.sq)];return [p,q]};
/* FEET THAT STAY PUT: a foot on the mat stays where it was set down until the body has moved off it, then it's lifted and put down where it'll be needed next, one foot
   at a time. Worked out once for the whole finish; the result is how far each foot is from where the pose has it: across, up and away from us */
function steps(M,K,i,bd,end){const F=60,N=Math.ceil(end*F)+1,S=['L','R'],nat=[];for(let k=0;k<N;k++){const P=poses(K,k/F)[i-1],g=rig(M,bd,P,null),X=S.map(s=>g.X[B[s+'Foot']]),lo=Math.min(X[0][1],X[1][1],g.X[0][1]-1.2);nat.push(S.map((s,e)=>{const kn=g.X[B[s+'Leg']],sh=add(X[e],kn,-1),stood=X[e][1]<-4*bd.h;return {x:X[e][0]+P.at[0],z:X[e][2]+P.at[2],on:P.g>.7&&X[e][1]<lo+.9&&(!stood||sh[1]<-.45*Math.hypot(...sh))}}))}
 const out=S.map(()=>[]),st=S.map((_,e)=>({off:[0,0],at:null,go:null}));
 for(let k=0;k<N;k++)for(const e of k&1?[0,1]:[1,0]){const n=nat[k][e],s=st[e],o=st[1-e];let up=0;
  if(!n.on){s.at=s.go=null;s.off=s.off.map(v=>Math.abs(v)<.02?0:v*.8);out[e].push([s.off[0],0,s.off[1]]);continue}
  if(!s.at)s.at=[n.x+s.off[0],n.z+s.off[1]];
  if(!s.go){const far=Math.hypot(s.at[0]-n.x,s.at[1]-n.z),m=nat[Math.min(N-1,k+9)][e],soon=Math.hypot(s.at[0]-m.x,s.at[1]-m.z);if(far>.9&&!o.go||far>2.8||soon>2.4&&!o.go){const d=far>2.2||soon>3.4?8:12;let j=Math.min(N-1,k+d+4);while(j>k&&!nat[j][e].on)j--;s.go={k,d,a:s.at.slice(),b:[nat[j][e].x,nat[j][e].z]}}}
  if(s.go){const q=s.go,u=clamp((k-q.k)/q.d,0,1),w=u*u*(3-2*u);s.at=[0,1].map(v=>q.a[v]+(q.b[v]-q.a[v])*w);up=Math.sin(u*Math.PI)*clamp(.35+Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1])*.22,.4,1.3);if(u>=1)s.go=null}
  s.off=[s.at[0]-n.x,s.at[1]-n.z];out[e].push([s.off[0],up,s.off[1]])}
 return t=>{const u=clamp(t*F,0,N-1),k=Math.floor(u),j=Math.min(N-1,k+1),r={};S.forEach((s,e)=>{r[s]=out[e][k].map((v,q)=>v+(out[e][j][q]-v)*(u-k))});return r}}
/* only: draw just these (each one on their own while they fly in); mv.gone(t): the loser can't be seen (shut in a coffin) */
function pair(M,K,t,a,b,img,more,only){
 /* whoever is down for good only squirms: they're drawn a dozen times a second and kept in between, and the rest go in over them */
 const out=(more||[]).filter(f=>!f.ally&&!f.crew&&t>f.hurt+.4&&(!only||only.includes(f))),key=out.map(f=>f.id).join()+'@'+Math.floor(t*12),BUF=[Zb,Cb,Lb,Ob,Hb,Kb,Sb,Fb];if(out.length&&K.kept&&K.kept.key===key)K.kept.b.forEach((v,i)=>BUF[i].set(v));else{Zb.fill(-1e9);Ob.fill(0);if(out.length){for(const f of out){stand(M,f,crowdPose(f,t),null);KEY[f.id]=un(LKnum(f.kit.key));mesh(M,f);skirt(f);worn(f);head(f)}K.kept={key,b:BUF.map(v=>v.slice())}}}
 const [pa,pb]=poses(K,t),has=f=>!only||only.includes(f);stand(M,b,pb,null);stand(M,a,pa,{X:b.g.X,R:b.g.R,at:b.at,k:b.bd.thick});
 const show=[a,b].filter(f=>has(f)&&!(f===b&&K.mv&&K.mv.gone&&K.mv.gone(moveT(K,t))));for(const f of more||[])if(has(f)&&!out.includes(f)){stand(M,f,crowdPose(f,t),f.tag?{X:b.g.X,R:b.g.R,at:b.at,k:b.bd.thick}:null);show.push(f)}
 for(const f of show){KEY[f.id]=un(LKnum(f.kit.key));mesh(M,f);skirt(f);worn(f);head(f)}if(K.mv&&K.mv.props&&(!only||only.props))K.mv.props(moveT(K,t),{a,b,o:K.o,t});img.data.fill(0);paint(img)}
/* a melee puts its brawl between a move's opening and the rest of it: the move's own clock leaves that out */
const moveT=(K,t)=>!K.gap||t<OPENED?t:Math.max(OPENED,t-K.gap),OPENED=2.1;
/* everyone but the first two climbs out of the holes those left: hands on the edge, a pull up, a foot onto it, a drop to the stage, then a run to their place.
   f.u: how far along (0 to 1), f.way: which way they're off to (draw works out the path, and keeps their hands on the edge as they pull) */
const CLIMBS=1.4,climb=(f,P)=>{const u=f.u,x=P.at[0],y=f.way*62,o={z:P.at[2]},Q=[
  [0,A(GUARD,x,0,{...o,hd:[.2,.2,0,0],c:[0,4,0],h:[0,10,0],la:[.42,.8,.4,-.05,.95,.3],ll:[.2,-1,.05,.05,-1,-.3]})],
  [.1,A(GUARD,x,0,{...o,hd:[.2,.2,0,0],c:[0,4,0],h:[0,10,0],la:[.42,.8,.4,-.05,.95,.3],ll:[.2,-1,.05,.05,-1,-.3]})],
  [.22,A(GUARD,x,0,{...o,hd:[.2,.2,0,0],c:[0,16,0],h:[0,-6,0],la:[.75,-.35,-.1,-.1,.75,.6],ll:[.2,-1,.05,.05,-1,-.3]})],
  [.34,A(GUARD,x,0,{...o,hd:[.4,.4,0,0],c:[0,26,0],h:[0,-22,0],la:[.45,-.85,.3,.05,-1,.25],ll:[.2,-1,.1,.05,-1,-.3]})],
  [.44,A(SQUAT,x,y*.3,{...o,c:[0,34,0],h:[0,-26,0],la:[.45,-.8,.45,0,-1,.3],ll:[.5,.1,.85,.1,-1,-.2],rl:[-.5,-.1,.85,-.1,-1,-.3]})],
  [.5,A(SQUAT,x,y*.5,{...o,c:[0,24,0],h:[0,-18,0],la:[.8,-.4,.2,.4,-.2,.8]})],
  [.57,A(LEAP,x,y*.6,{...o,c:[0,10,0],h:[0,-10,0],la:[.85,.4,.2,.5,.8,.1]})],
  [.64,A(LEAP,x,y*.6,{...o,c:[0,12,0],h:[0,-14,0],la:[.9,.2,.2,.5,.7,.2]})],
  [.68,A(LAND,x,y*.8,o)],[.74,A(RUN,x,y,o)],[.8,A(RUN2,x,y,o)],[.86,A(RUN,x,y,o)],[.92,A(RUN2,x,y,o)],[1,P]],i=Math.max(1,Q.findIndex(k=>k[0]>=u)),p=Q[i-1],q=Q[i];return blend(p[1],q[1],clamp((u-p[0])/(q[0]-p[0]),0,1))};
const crowdPose=(f,t)=>{const P=when(f.K,t,1);if(f.u!=null)return climb(f,P);if(f.pull){/* on the way back into the card they close up round their wrestler */const u=f.pull.u;P.at=[P.at[0]+(f.pull.at[0]+f.near-P.at[0])*u,P.at[1],P.at[2]+(-2.5-P.at[2])*u]}P.ft=f.ft?f.ft(t):null;return t>f.hurt+1.1&&!(t>=f.up)&&Math.abs(Math.cos(P.hips[1]*rad))<.35?squirm(P,t,{t:f.hurt+1.1,up:Math.sin(P.hips[1]*rad)<0,n:f.id*3}):P};
const LKnum=c=>c[0]<<16|c[1]<<8|c[2];
const hexc=(h,d)=>/^#[0-9a-f]{6}$/i.test(h||'')?un(parseInt(h.slice(1),16)):d;
/* ---------- playing it ---------- */
const ST={pw:'beef',te:'tech',br:'blood',fl:'flip',sh:'chaos'},styleOf=w=>{const g=(typeof fgWas==='function'?fgWas(w):[w.fgc])||[];return Object.values(ST).includes(g[0])?g[0]:ST[w.st]||'beef'};
/* everyone has one finisher, always the same: the one they're named under here, else one of their style's, drawn from their id. A wrestler
   whose style changes takes up a move of the new one */
const SIG={press:'burgerman,fridge-cold,houseboat',powerbomb:'brick-hardly,terry-pudding,one-man',chokeslam:'big-tobacco,the-tooth',spear:'titan,moby,the-crab',f5:'he-carpet,hammond,jugg',
 vertical:'perfect,pencil',german:'eileen,enzyme,pretzel',ddt:'ankle,term-life',pedigree:'2-holds,greek',brainbuster:'kevin-windows,futurist',
 ssp:'heather-on,sarah',splash450:'freddie,zip-r',swanton:'met-gala,greasy',moonsault:'katy,cat-from',destroyer:'the-zang,shrimp',
 piledriver:'friendly,burlap',tombstone:'long-way,samurai',stomp:'knifer,eczema',lariat:'towel,climt,hogslapper',gts:'orthodontist,neesen',
 airplane:'madz,hatter,tourist',stunner:'party-animal,grinch,shame',cutter:'red-queen,village-pope,miz',superkick:'deeee,mickeld,three-minis',claymore:'rudy-from,a-dog'};
const finOf=w=>{const s=styleOf(w),id=String(w.id),m=Object.keys(MOVES).filter(k=>MOVES[k].s===s);return m.find(k=>SIG[k].split(',').some(n=>id.includes(n)))||m[[...id].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)%m.length]};
const KITS=new Map(),kitOf=(w,look)=>{let l=look||window.lookNow&&lookNow(w);if(!l)return Promise.reject(new Error('no look'));if(SEVERAL[l.n])l=Object.assign({},l,{n:'none'});const key=w.id+JSON.stringify(l);if(!KITS.has(key)){if(KITS.size>40)KITS.clear();const p=modelDraw({g:sexOf(w)},l,1).then(k=>Object.assign(k,{frame:frameOf(w,k.build,l.ht)}));KITS.set(key,p);p.catch(()=>KITS.delete(key))}return KITS.get(key)};
/* WRESTLERS WHO ARE SEVERAL PEOPLE: a look whose n is one of these has the others drawn behind it on the card; here each of them is a body of their own (the crew). Each
   line is one of them: what's different from the wrestler's own look. They burst out with their wrestler, stand behind the fight, and cheer or drop to their knees with the result */
const SEVERAL={twin:[{}],posse:['b:lean h:bald f:long hc:grey q:none x:stern j:long','b:stocky h:short f:none q:kabuto qc:grey x:scowl j:round','b:skinny h:tail f:none q:headband qc:white x:shock j:narrow es:wide','b:big h:short f:bushy q:straw qc:grey x:snarl j:jowly','b:lean h:topknot f:stache q:none x:frown j:lantern eb:slant','b:round h:topknot f:beard hc:grey q:none x:grin j:round'].map(l=>Object.fromEntries(l.split(' ').map(k=>k.split(':'))))},
 crewOf=w=>{const l=window.lookNow&&lookNow(w),c=l&&SEVERAL[l.n];return c?Promise.all(c.map((d,i)=>kitOf(Object.keys(d).length?Object.assign({},w,{id:w.id+'~'+i}):w,Object.assign({},l,{n:'none'},d)))):Promise.resolve([])};
/* a winning partner's crew runs along behind them to where the team celebrates (BOUT.party, boutspec.js) */
const follow=(T,at,i,x,z,winT,lo,hi)=>{const X=clamp(at[0]+(i&1?1:-1)*(2.4+(i>>1)*2.4),lo+2.4,hi-2.4),Z=at[2]-5-(i&1)*3,y=X>x?66:-66,run=Math.abs(X-x)>1.6?[RUN,RUN2,RUN]:[GUARD],go=run.map((p,k)=>{const u=(k+1)/(run.length+1),P=A(p,x+(X-x)*u,run.length>1?y:0,{z:z+(Z-z)*u});return [winT-.8+.8*u,P,P]});
 return [...T.filter(k=>k[0]<winT-.8),...go,...T.filter(k=>k[0]>=winT-.01).map(k=>{const P=Object.assign({},k[1],{at:[X,k[1].at[1],Z]});return [k[0],P,P]})]};
/* what one of a crew does, as a list of poses. c: {x,z where they stand, i which of them, slams, winT, end, won, hurt: when their wrestler goes down, up: and is back up, open: the poses that get them there, t0: when they're there} */
function crewTrack(c){const {x,z,i}=c,yaw=clamp(-x*6,-52,52),j=i*.07,T=c.open.slice(),g=(p,o)=>A(p,x,(o&&o.yaw!=null?o.yaw:yaw),Object.assign({z},o)),stop=Math.min(c.hurt,c.winT);let q=i;
 for(let t=c.t0;t<stop-.35;t+=.42+(i%3)*.05,q++)T.push([t,q%4===1?g(GUARD,{c:[14,16,0],la:[.5,-.2,.9,-.2,.5,.9]}):q%4===3?g(GUARD,{c:[-12,2,0],h:[0,-10,0],ra:[-.4,.7,.4,-.1,1,.2]}):g(GUARD)]);
 if(c.won)for(const s of c.slams)if(s>c.t0+.3&&s<stop-.7){for(let k=T.length;k--;)if(T[k][0]>s-.1&&T[k][0]<s+.7)T.splice(k,1);T.push([s,g(SQUAT)],[s+.22+j,g(CHEER,{y:1.6,g:0})],[s+.5+j,g(CHEER)])}
 const joy=(from)=>{for(let t=from+j,k=i;t<c.end+.5;t+=.4,k++)T.push([t,k%5===4?g(FLEXD,{yaw:yaw*.3}):g(CHEER,Object.assign({yaw:yaw*.3+(k&1?-6:6)},k&1?{la:[.75,.66,.05,.3,.95,.1]}:{y:1.1,g:.1}))])};
 if(c.hurt<c.end){const h=c.hurt+j;T.push([c.hurt,g(GUARD)],[h+.2,g(STUN,{la:[.7,.5,.4,-.6,.7,-.1],hd:[1,1,0,0]})],[h+.75,g(STUN)],[h+1.25,g(KNEEL,{c:[0,24,0],h:[0,20,0]})]);if(c.up<c.end){T.push([Math.max(h+1.3,c.up),g(KNEEL,{c:[0,24,0],h:[0,20,0]})]);joy(Math.max(h+1.7,c.winT))}else T.push([c.end+.4,g(KNEEL,{c:[0,30,0],h:[0,24,0]})])}else if(c.won)joy(c.winT);
 T.sort((a,b)=>a[0]-b[0]);const l=T[T.length-1];T.push([Math.max(l[0],c.end)+.5,l[1]]);return T.map(k=>[k[0],k[1],k[1]])}
const cardPic=async w=>{const k=lookNow(w),u=await LK.draw({g:sexOf(w)},k),i=new Image();i.src=u;await i.decode();return i};
const css=`#bout{position:fixed;inset:0;z-index:9000;opacity:1;overflow:hidden;cursor:pointer;touch-action:manipulation}#bout.off{opacity:0;transition:opacity .2s}
#bout canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}
#bout{container-type:size}
/* the winner's banner is a piece of the show's own poster (matchcard.js .mch): its backdrop, its lettering and ink, its rules, and the show's name ghosted
   behind WINNER. The poster's --mc-* colours are copied onto it (o.look) */
#bout .bt{--mc-f:'BCU','BC','Barlow Condensed',Impact,sans-serif;position:absolute;left:0;right:0;top:5%;text-align:center;pointer-events:none;visibility:hidden;clip-path:inset(0 50%);background:var(--mc-bg)}
#bout .bt::before,#bout .bt::after{content:'';position:absolute;left:0;right:0;z-index:2;height:5px;background:linear-gradient(90deg,var(--mc-b) 0 50%,var(--mc-a) 50% 100%)}
#bout .bt::before{top:0}#bout .bt::after{bottom:0}
#bout .bt.on{visibility:visible;clip-path:inset(0);transition:clip-path .22s cubic-bezier(.2,.9,.3,1)}
#bout .bt.by{clip-path:inset(0 50%);visibility:hidden;transition:clip-path .16s ease-in,visibility 0s .16s}
#bout .bk{--z:clamp(34px,min(16cqw,14cqh),136px);position:relative;overflow:hidden;height:calc(var(--z) * 1.12);padding-top:5px;display:flex;align-items:center;justify-content:center;
 background:var(--mc-fd,radial-gradient(46% 120% at 50% 50%,var(--mc-row) 25%,transparent 100%)),var(--mc-bk,radial-gradient(circle,color-mix(in srgb,var(--mc-b) 45%,transparent) 1px,transparent 1.7px) 0 0/7px 7px),color-mix(in srgb,var(--mc-row) 82%,var(--mc-b))}
#bout .bk::before{content:attr(data-nm);display:var(--mc-gh,block);position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:var(--mc-tw,800) calc(var(--z) * 1.5)/1 var(--mc-tf,var(--mc-f));text-transform:var(--mc-tt,uppercase);white-space:nowrap;color:transparent;-webkit-text-stroke:1.5px color-mix(in srgb,var(--mc-a) 34%,transparent)}
#bout .bk .mclogo{position:relative;max-width:none;overflow:visible;font-size:calc(var(--z) * min(1,var(--mc-tk,1)))}
/* the longer word a size down, clear of what a backdrop has at its sides */#bout .bk.pl .mclogo{font-size:calc(var(--z) * .84 * min(1,var(--mc-tk,1)))}
#bout .bw{position:relative;background:var(--mc-a);color:#111;font:800 clamp(19px,min(8cqw,7cqh),64px)/1 var(--mc-f);text-transform:uppercase;padding:.2em 14px calc(.14em + 5px);text-wrap:balance}
#bout .bt.on .bk .mclogo{animation:boutwin .4s .08s cubic-bezier(.2,1.5,.4,1) backwards}
@keyframes boutwin{from{transform:scale(1.7);opacity:0}}
#bout .bs{position:absolute;right:16px;top:max(14px,env(safe-area-inset-top));font:600 12px 'Barlow',sans-serif;color:#cfc8dc;background:#07050c;padding:6px 8px}`;
/* who the banner names: a team of up to three by name, a bigger one by its star */
const winNames=o=>{const al=(o.more||[]).filter(q=>q.ally).map(q=>q.w.name),ln=n=>typeof lastOf==='function'?lastOf(n):n;return esc(!al.length?o.w.name:al.length<3?[o.w.name,...al].map(ln).join(', ').replace(/, ([^,]*)$/,' & $1'):`${o.w.name} & team`)};
const RM=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
const TC=.95,LANDS=.6,BACK=.5;/* how long the banner holds before they burst out of it, their flight to the stage, and the winner's way back */
/* the room the finish takes from the moment they land: from where to where, and how high */
function room(M,K,a,b,end,mate){let lo=99,hi=-99,top=0;for(let t=LANDS;t<end;t+=.05){const both=poses(K,t),c0=K.crowd&&K.crowd[0],side=c0&&c0.tag&&mate&&t>c0.K.sh.from?[[mate,3]]:[];if(side.length)both.push(when(c0.K,t,1));for(const [f,k] of[[a,1],[b,2],...side]){if(k===2&&K.mv.gone&&K.mv.gone(moveT(K,t)))continue;const P=both[k-1],bd=bodyOf(M,f.kit),g=rig(M,bd,P,null),low=Math.min(g.X[B.LFoot][1],g.X[B.RFoot][1],g.X[B.Head][1],g.X[0][1]-1)-1,y0=-low*P.g+P.at[1]*(1-P.g);for(const [j,r] of[[B.Head,3],[0,2],[B.LFoot,1],[B.RFoot,1],[B.LHand,.8],[B.RHand,.8]]){const x=P.at[0]+g.X[j][0]+(j===B.Head?g.R[B.Head][1]*2.4:0);lo=Math.min(lo,x-r);hi=Math.max(hi,x+r);top=Math.max(top,y0+g.X[j][1]+(j===B.Head?1+Math.max(1.5,g.R[B.Head][4]*(f.kit.tall||4)):1))}}}/* and the room for the props, and for everyone else */if(K.mv.room){const [p,q,h]=K.mv.room;lo=Math.min(lo,p);hi=Math.max(hi,q);top=Math.max(top,h)}for(const c of K.crowd||[])for(const k of c.K){const r=k[1].hips[1]<-60||k[1].hips[1]>60?10.6:3.5;if(k[0]<LANDS+.4)continue;lo=Math.min(lo,k[1].at[0]-r);hi=Math.max(hi,k[1].at[0]+r)}return [Math.max(lo,-W/2/PX),Math.min(hi,W/2/PX),Math.min(top,FLOOR/PX)]}
/* the banner as a picture, to break into pieces: its colours, the home cities if it has them, and the two portraits where they stand */
async function bannerPic(o,box,figs,pics,k){const c=document.createElement('canvas');c.width=Math.max(2,Math.round(box.w*k));c.height=Math.max(2,Math.round(box.h*k));const x=c.getContext('2d');x.scale(k,k);x.imageSmoothingEnabled=false;const g=x.createLinearGradient(0,0,0,box.h),q=hexc(o.b,[60,40,90]);g.addColorStop(0,`rgb(${q.map(v=>v*.75|0)})`);g.addColorStop(1,`rgb(${q.map(v=>v*.4|0)})`);x.fillStyle=g;x.fillRect(0,0,box.w,box.h);
 if(o.spot)for(const e of o.spot.box.querySelectorAll('.mcci')){const s=getComputedStyle(e),u=(s.backgroundImage.match(/url\("?([^")]+)/)||[])[1];if(!u)continue;try{const i=new Image();i.src=u;await i.decode();const rt=e.classList.contains('r'),w=Math.max(400,box.w),h=w*i.height/i.width,num=(v,d)=>{const m=/(-?[\d.]+)%(?:\s*\+\s*(-?[\d.]+)px)?/.exec(v);return m?(d*m[1]/100+(+m[2]||0)):0};x.save();x.beginPath();x.rect(rt?box.w/2:0,0,box.w/2,box.h);x.clip();x.drawImage(i,(rt?box.w/2:0)+num(s.backgroundPositionX,box.w/2-w),num(s.backgroundPositionY,box.h-h),w,h);x.restore()}catch(e){}}
 figs.forEach((f,i)=>{x.save();x.beginPath();x.rect(0,0,box.w,box.h);x.clip();x.drawImage(pics[i],f.x-box.x,f.y-box.y,f.w,f.h);x.restore()});x.strokeStyle=o.a||'#ffd23a';x.lineWidth=2;x.strokeRect(1,1,box.w-2,box.h-2);return c}
/* plays the finish over the reveal itself: o={w,l: wrestlers, left: true when the winner stands on the left, a,b: the show's colours, spot: {box: the banner,
   l,r: its two portraits, floor: what they land on (its top edge), shake: what a slam rattles}, move: a key of MOVES}. Resolves when it ends or is tapped away. BOUT.at holds it at one moment, for a look */
async function boutPlay(o){const left=o.left!==false,[M,kw,kl,cw,cl,...km]=await Promise.all([body(),kitOf(o.w),kitOf(o.l),cardPic(o.w),cardPic(o.l),...(o.more||[]).map(q=>kitOf(q.w))]),crews=await Promise.all([o.w,o.l,...(o.more||[]).map(q=>q.w)].map(crewOf)),many=crews[0].length||(o.more||[]).some(q=>q.ally);const K=await pathOf(M,o,kw,kl,km[0]);if(o.still&&!o.still())return;K.kept=null;
 if(!document.getElementById('boutcss')){const s=document.createElement('style');s.id='boutcss';s.textContent=css;document.head.appendChild(s)}
 const mv=K.mv,end=K[K.length-1][0]-.35,label=typeof mv.n==='function'?mv.n(o):mv.n,el=document.createElement('div');el.id='bout';el.setAttribute('role','img');el.setAttribute('aria-label',`${o.w.name} beats ${o.l.name}${o.more&&o.more.length?` and ${o.more.filter(q=>!q.ally).length} more`:''}: ${label}`);
 /* the banner sits behind the canvas, so the confetti falls in front of it */el.innerHTML=`<div class="bt" aria-hidden="true"><div class="bk${many?' pl':''}" data-nm="${esc(o.show||'')}">${(w=>o.word?o.word(w):`<div class="mclogo">${w}</div>`)(many?'Winners':'Winner')}</div><div class="bw">${winNames(o)}</div></div><canvas></canvas><span class="bs">Tap to skip</span>`;{const A=o.a||'#ffd23a',B=o.b||'#e2433a';el.querySelector('.bt').style.cssText=o.look||`--mc-bg:#0d0d10;--mc-row:#1d1a22;--mc-a:${A};--mc-b:${B};--mc-ink:linear-gradient(180deg,#fff 0,${A} 70%);--mc-edge:#07050c`}document.body.appendChild(el);
 const cv=el.querySelector('canvas'),x=cv.getContext('2d'),a={id:1,kit:kw,mood:'shout',face:1},b={id:2,kit:kl,mood:'own',face:1},more=(K.crowd||[]).map((c,i)=>({id:3+i,kit:km[i],mood:'own',face:1,K:c.K,d:c.d,ally:c.ally,tag:c.tag,from:c.from,hurt:c.hurt,up:c.up,ft:steps(M,c.K,1,bodyOf(M,km[i]),K[K.length-1][0])})),small=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c},offA=small(),oa=offA.getContext('2d'),img=oa.createImageData(W,H),/* everyone drawn on their own has a canvas of their own: Safari can put drawImage off until the frame is done, so one filled twice in a frame shows the second picture in both places */own1=f=>{const c=f.cv=f.cv||small();c.getContext('2d').putImageData(img,0,0);return c};
 const sfx=k=>{try{if(window.SFX)SFX.play(k)}catch(e){}},hits=K.filter(k=>k[3]&&k[3].hit).concat(K.hits||[]),done=new Set(),winT=K.find(k=>k[3]&&k[3].win)[0];
 /* the screen in its own pixels, whatever the page's zoom. fy: the line they fight on, the top of the show's total; when that's off the screen, a stage edge of its own */
 const cr=cv.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1),V={w:Math.round(cr.width*dpr),h:Math.round(cr.height*dpr)},side=left?1:-1;cv.width=V.w;cv.height=V.h;x.imageSmoothingEnabled=false;
 const rc=e=>{const r=e.getBoundingClientRect(),q=V.w/cr.width;return {x:(r.left-cr.left)*q,y:(r.top-cr.top)*q,w:r.width*q,h:r.height*q}},pics=left?[cw,cl]:[cl,cw],fl=o.spot&&o.spot.floor&&rc(o.spot.floor),own=!fl||fl.h<4||fl.y<V.h*.5||fl.y>V.h-20*dpr;V.fy=own?V.h*.88:fl.y+2*dpr;if(own&&o.spot){const z=rc(o.spot.box);if(z.y+z.h>V.fy&&z.y<V.h*.5)V.fy=Math.min(V.h-8*dpr,z.y+z.h+6*dpr)}
 /* as big as the whole finish has room for, and standing still: the reveal is the stage, so nothing zooms */
 let [lo,hi,top]=room(M,K,a,b,end,more[0]);DIM.length=0;
  /* the rest of whoever is several people. The first two's fly out with them and spread out behind the fight; anyone else's climb out after them and stay by them */
  if(crews.some(c=>c.length)){const slams=K.filter(k=>k[3]&&k[3].fx==='slam').map(k=>k[0]),fell=slams.length?slams[0]:winT-1,big=crews[0].length>2&&crews[1].length>2,deep=K.crowd&&K.crowd.length?-21:-7;let id=3+more.length;
   crews.slice(0,2).forEach((c,e)=>{const n=c.length,s=e?1:-1;if(!n)return;if(n>2){const w=Math.max(0,22-(hi-lo))/2;lo-=w;hi+=w}else if(e)hi=Math.max(hi,11);else lo=Math.min(lo,-11);lo=Math.max(lo,-W/2/PX);hi=Math.min(hi,W/2/PX);c.forEach((kit,i)=>{const L0=poses(K,0)[e].at,p=big?(e?hi:lo)-s*(2.4+i*((hi-lo)/2-3)/(n-1)):n>2?lo+2.4+i*(hi-lo-4.8)/(n-1):s*(8.6-i*3),x=p,z=deep-(i&1?5:0),near=(i&1?1:-1)*(1.6+i*.35),t0=.62+i*.05,yaw=-s*40,/* they land on their own side, then hurry round behind to their places */x1=s*(s*x>0?clamp(s*x,3,9):3+i*.4),far=Math.abs(x-x1)>1;
     more.push({id:id++,kit,crew:1,lead:e?b:a,near,mood:'own',face:1,won:!e,ally:!e,hurt:e?fell:1e9,up:1e9,K:crewTrack({x,z,i,slams,winT,end:end+BACK,won:!e,hurt:e?fell:1e9,up:1e9,t0:t0+(far?.8:.35),open:[[0,A(LEAP,L0[0]+near,yaw,{y:7+(i%3)*.8,z:-2-i*.5,g:0})],[.34,A(LEAP,(L0[0]+near)*.45+x1*.55,yaw,{y:9.4+(i%3)*.7,z:z*.6,g:0})],[t0,A(LAND,x1,yaw,{z})],...(far?[[t0+.22,A(RUN,x1+(x-x1)*.3,yaw*1.7,{z})],[t0+.42,A(RUN2,x1+(x-x1)*.75,yaw*1.7,{z})]]:[])]})})})});
   crews.slice(2).forEach((c,j)=>{const f=more[j],q=f.K,at=when(q,f.d+CLIMBS,1).at;c.forEach((kit,i)=>{const x=clamp(at[0]+(i&1?1:-1)*(2.4+(i>>1)*2.4),lo+2.4,hi-2.4),z=at[2]-4-(i&1)*3,d=f.d+.14*(i+1);const T=crewTrack({x,z,i,slams:[],winT,end:end+BACK,won:f.ally,hurt:f.hurt,up:f.up,t0:d+CLIMBS+.1,open:[[0,A(GUARD,x,0,{z})]]});more.push({id:id++,kit,crew:1,lead:f.ally?f:null,near:(i&1?1:-1)*1.6,mood:'own',face:1,won:f.ally,ally:f.ally,from:f.from,d,hurt:f.hurt,up:f.up,K:f.ally?follow(T,when(q,winT,1).at,i,x,z,winT,lo,hi):T})})});
   for(const f of more)if(f.crew)f.ft=steps(M,f.K,1,bodyOf(M,f.kit),end+BACK)}
  const bt=el.querySelector('.bt'),cp=V.h/(el.clientHeight||V.h/dpr),bh=bt.offsetHeight*cp,/* how high the winner and their partners get while they celebrate */wt=(()=>{let m=16;for(const [f,at] of[[a,t=>poses(K,t)[0]],...more.filter(q=>q.ally&&!q.crew).map(q=>[q,t=>when(q.K,t,1)])])for(let t=winT;t<end;t+=.1){const kw=f.kit,P=at(t),g=rig(M,bodyOf(M,kw),P,null),low=Math.min(g.X[B.LFoot][1],g.X[B.RFoot][1],g.X[B.Head][1],g.X[0][1]-1)-1,y0=-low*P.g+P.at[1]*(1-P.g);for(const j of[B.Head,B.LHand,B.RHand])m=Math.max(m,y0+g.X[j][1]+(j===B.Head?1+Math.max(1.5,g.R[B.Head][4]*(kw.tall||4)):1))}return m+(mv.high?3.6:0)/* what they pulled down is held over their head */})();
 /* the banner and the two portraits on it; without one, a banner's worth of the middle of the screen */
 let box=o.spot&&rc(o.spot.box),figs;if(!box||box.w<40||box.h<30||box.y+box.h<20||box.y>V.h-20){const w=Math.min(V.w,V.h*1.2),h=w*.32;box={x:(V.w-w)/2,y:V.h*.3,w,h};figs=[0,1].map(i=>({x:box.x+(i?w*.98-h*.95:w*.02),y:box.y+h*.02,w:h*.95,h:h*.95*4/3}))}else figs=[o.spot.l,o.spot.r].map((e,i)=>{/* the portrait fills its space, cut to fit (object-fit cover, 50% 10%): on a tall banner it's the sides that are cut. vw: how much of it shows */const r=rc(e),im=pics[i],k=Math.max(r.w/im.width,r.h/im.height),w=im.width*k,h=im.height*k;return {x:r.x+(r.w-w)/2,y:r.y+(r.h-h)*.1,w,h,vw:r.w}});
 /* hh: half as tall as a hole is. edge: its bottom, which top-rope moves go off; whoever's crouching there has to fit between it and the top of the screen */
 const hh=figs.map(f=>Math.min(box.h*.45,(f.vw||f.w)*.75)),mid=box.y+box.h*.5,edge=e=>mid+hh[e]*.9,crouch=()=>{const q=mv.perch;if(!q)return 9;const f=q.high&&K.o.lift!=='m'?more[0]:a,bd=bodyOf(M,f.kit);let m=0;for(const u of[q.top+.16,q.top+.3,q.go-.04]){const t=u+(K.gap||0),P=f===a?poses(K,t)[0]:when(f.K,t,1),g=rig(M,bd,P,null);m=Math.max(m,g.X[B.Head][1]+1+Math.max(1.5,g.R[B.Head][4]*(f.kit.tall||4))-Math.min(g.X[B.LFoot][1],g.X[B.RFoot][1])+1)}return Math.max(V.h/900,(edge(q.dir*side<0?0:1)-6*dpr)/(m*PX))};
 /* the winner's banner hangs just over them, so there's always room left for it */
 V.s=Math.min(V.w/((hi-lo+.6)*PX),(V.fy-4*dpr)/((top+.4)*PX),(V.fy-bh-8*dpr)/((wt+.4)*PX),V.h/270,crouch());bt.style.top=Math.max(0,(V.fy-(wt+.4)*PX*V.s-bh-Math.min(26*dpr,V.h*.03))/cp)+'px';
 const pic=await bannerPic(o,box,figs,pics,1);if(o.still&&!o.still())return el.remove();
 const heads=figs.map(f=>({x:f.x+f.w/2,y:f.y+f.h*.34,k:f.w/96}));/* where each head is, and how big a card's pixel is there */
 const seed=(n=>()=>(n=n*16807%2147483647)/2147483647)(4242),bits=[],GX=22,GY=5,pt=[];for(let j=0;j<=GY;j++)for(let i=0;i<=GX;i++)pt.push([box.w*(i+(i&&i<GX?(seed()-.5)*.7:0))/GX,box.h*(j+(j&&j<GY?(seed()-.5)*.7:0))/GY]);
 for(let j=0;j<GY;j++)for(let i=0;i<GX;i++){const p=[pt[j*(GX+1)+i],pt[j*(GX+1)+i+1],pt[(j+1)*(GX+1)+i+1],pt[(j+1)*(GX+1)+i]],d=seed()<.5;for(const t of d?[[p[0],p[1],p[2]],[p[0],p[2],p[3]]]:[[p[0],p[1],p[3]],[p[1],p[2],p[3]]]){const cx=(t[0][0]+t[1][0]+t[2][0])/3,cy=(t[0][1]+t[1][1]+t[2][1])/3,sd=cx<box.w/2?0:1,h=heads[sd];if(Math.abs(box.x+cx-figs[sd].x-figs[sd].w/2)>figs[sd].w*.62)continue;const dx=box.x+cx-h.x,dy=box.y+cy-h.y,l=Math.hypot(dx,dy)||1,v=V.s*(120+seed()*210);bits.push({t,cx,cy,vx:dx/l*v,vy:dy/l*v-V.s*60,r:(seed()-.5)*14,g:1+seed()*1.3})}}
 /* the cracks: out from behind each of them, to the edges */
 const cracks=heads.flatMap((h,s)=>[...Array(9)].map((_,i)=>{let q=i/9*TAU+seed()*.5,px=h.x,py=h.y;const L=[[px,py]];for(let n=0;n<7;n++){q+=(seed()-.5)*1.1;const l=box.h*(.1+seed()*.1);px+=Math.cos(q)*l;py+=Math.sin(q)*l*.8;L.push([px,py])}return L}));
 const shook=o.spot?[o.spot.l,o.spot.r]:[],quake=o.spot&&o.spot.shake,dusk=v=>{if(dusk.v!==v)el.style.backgroundColor=`rgba(7,5,12,${dusk.v=v})`},jolt=(X,Y)=>{const v=X||Y?`translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`:'';if(v===(jolt.v||''))return;jolt.v=v;cv.style.transform=v;if(quake)quake.style.transform=v},calm=()=>{shook.forEach(e=>{e.style.transform='';e.style.visibility=''});jolt(0,0)};
 /* the holes they leave in their cards, and where a slam cracks the stage */
 /* each whole and inside the banner, whatever its height */const holes=figs.map((f,e)=>{const n=17,cx=f.x+f.w/2;return [...Array(n)].map((_,i)=>{const q=(i+(seed()-.5)*.8)/n*TAU,k=.72+seed()*.34;return [cx+Math.cos(q)*(f.vw||f.w)*.37*k,mid+(Math.sin(q)>.62?.9:Math.sin(q)*k)*hh[e]]})}),lips=figs.map((f,e)=>({x:f.x+f.w/2,y:mid+hh[e]*.64,h:hh[e]*2.2,edge:edge(e)})),big=hits.filter(k=>k[3].fx==='slam'&&k[3].hit>=1.5)[0],rifts=[...Array(7)].map((_,i)=>{let X=(i-3)*3,Y=0;const L=[[X,Y]];for(let n=0;n<4;n++){X+=(i-3)*(2.5+seed()*3)+(seed()-.5)*5;Y+=2+seed()*3.5;L.push([X,Y])}return L});
 return new Promise(res=>{let raf=0,closed=false,t0=0;const close=()=>{if(closed)return;closed=true;cancelAnimationFrame(raf);calm();el.classList.add('off');setTimeout(()=>el.remove(),200);res()};el._close=close;el._win=winT+TC;el.addEventListener('click',e=>{e.stopPropagation();close()});const key=e=>{if(closed)return document.removeEventListener('keydown',key,true);if([' ','Enter','ArrowRight','Escape'].includes(e.key)){e.preventDefault();e.stopPropagation();close()}};document.addEventListener('keydown',key,true);
  const held=()=>o.at!=null?o.at:window.BOUT.at,frame=now=>{if(closed)return;if(o.still&&!o.still())return close();t0=t0||now;const h=held(),T=h!=null?h:(now-t0)/1000;try{draw(T)}catch(e){console.warn('bout',e);return close()}if(T>end+TC+BACK&&h==null)return close();raf=requestAnimationFrame(frame)};
  /* confetti: two bursts from the corners of the stage, up past the winner, and a steady fall. Each piece turns over as it drops, and its path is worked out from
     the time alone. d: seconds since the win */
  const CC=[o.a||'#ffd23a','#ffffff',o.b||'#e2433a','#3fc6f0','#ff5fa2','#6fdc5a'],rnd=(n=>()=>(n=n*16807%2147483647)/2147483647)(777),pu=Math.max(dpr*1.6,Math.min(V.w,V.h)/270),bits2=[...Array(Math.round(clamp(V.w*V.h/(pu*pu)/330,150,460)))].map((_,i)=>({c:CC[i%6],x:rnd(),v:.34+rnd()*.26,p:rnd()*TAU,f:5+rnd()*7,z:3+rnd()*2.4,d:rnd()*3.2,b:i%2<1,sd:i%4<2,a:rnd(),e:.45+rnd()*.75}));
  function confetti(d){for(const p of bits2){let X,Y;if(p.b){/* thrown up and in, slowed by the air */const w=1-Math.exp(-4.5*d);X=(p.sd?V.w:0)+(p.sd?-1:1)*V.w*.62*p.e*(.25+p.a*.75)*w;Y=V.fy-V.fy*.84*p.e*w+V.h*.17*d*d/(1+d*.3)}else{const q=d-p.d*.3;if(q<0)continue;X=p.x*V.w;Y=-12*pu+q*p.v*V.h*1.15;Y=Y>V.h?(Y%(V.h+12*pu))-6*pu:Y}
    X+=Math.sin(d*2.2+p.p)*5*pu;if(Y>V.h||Y<-12*pu)continue;const t=Math.cos(d*p.f+p.p),h=Math.max(1,Math.round(Math.abs(t)*p.z));x.fillStyle=p.c;x.globalAlpha=1;x.fillRect(Math.round(X/pu)*pu,Math.round(Y/pu)*pu,Math.round(p.z*.8)*pu,h*pu);if(t<0){x.fillStyle='rgba(7,5,12,.28)';x.fillRect(Math.round(X/pu)*pu,Math.round(Y/pu)*pu,Math.round(p.z*.8)*pu,h*pu)}}}
  /* whoever is on their way up to the edge of a hole, on it, or in the air off it: who, and how far that puts them from where their poses have them */
  const pc=mv.perch,pf=pc&&(pc.high&&K.o.lift!=='m'?more[0]:a);let left0=null;
  function perch(t){const u=moveT(K,t);if(!pc||u<=pc.run||u>=pc.land||t>=winT)return null;const L=lips[pc.dir*side<0?0:1],s=V.s,ox=V.w/2-(lo+hi)/2*side*PX*s,scr=(f,j)=>oyOf(f.g.X[j][1]+f.at[1],f.g.X[j][2]+f.at[2]),oyOf=(y,z)=>V.fy+(sy(y,z)-FLOOR)*s,
    /* feet on the edge, or hands on it and the rest hanging, never lower than the floor */stood=f=>[L.x-ox-side*f.at[0]*PX*s,L.edge-Math.max(scr(f,B.LFoot),scr(f,B.RFoot))-PX*s],hung=f=>{const q=stood(f);return [q[0],Math.min(L.edge-(scr(f,B.LHand)+scr(f,B.RHand))/2+PX*s*.3,V.fy-L.edge+q[1])]},ease=v=>v*v*(3-2*v),k=(p,q)=>clamp((u-p)/(q-p),0,1);
   if(u>=pc.go){if(!left0||left0.s!==s){const f={id:9,kit:pf.kit},T=t-u+pc.go;stand(M,f,pf===a?poses(K,T)[0]:when(pf.K,T,1),null);left0={s,d:stood(f)}}const e=k(pc.go,pc.land),y=left0.d[1]*(1-e*e),/* never off the top of the screen */over=Math.min(...[B.Head,B.LHand,B.RHand,B.LFoot,B.RFoot].map(j=>scr(pf,j)-(j===B.Head?4:1)*PX*s))+y;return [left0.d[0]*(1-e),y-Math.min(0,over)]}
   const h=hung(pf),q=stood(pf),e=ease(k(pc.pull,pc.top)),j=k(pc.jump,pc.grab);return [h[0]*ease(k(pc.run,pc.grab))*(1-e)+q[0]*e,u<pc.jump?0:h[1]*(1-(1-j)**2)*(1-e)+q[1]*e]}
  function draw(T){const t=T-TC;let shake=0,flash=0;x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.clearRect(0,0,V.w,V.h);
   window.BOUT.flip=side<0;/* the picture's turned round for a winner from the right: lettering has to be written backwards */
   dusk((.5*(t<0?clamp(T/TC,0,1):1-clamp((t-end)/BACK,0,1))).toFixed(2));
   if(t<0){/* the banner rumbles and cracks from behind the two of them */const j=clamp(T/TC,0,1),amp=j*j*3.5;shook.forEach((e,i)=>{const s=1+j*j*.12;e.style.transform=`translate(${((Math.random()-.5)*2*amp).toFixed(1)}px,${((Math.random()-.5)*2*amp).toFixed(1)}px) scale(${s.toFixed(3)})`});
    if(!o.spot)x.drawImage(pic,box.x+(Math.random()-.5)*amp*2,box.y,box.w,box.h);
    const g=clamp((T-.25)/(TC-.25),0,1);x.save();x.beginPath();x.rect(box.x,box.y,box.w,box.h);x.clip();for(const [c,w] of[['#07050c',3.2],['#fff6c4',1.5]]){x.strokeStyle=c;x.lineWidth=w*Math.max(1.4,V.s*.8);x.lineJoin='miter';for(const L of cracks){const n=g*(L.length-1);if(n<=0)continue;x.beginPath();x.moveTo(...L[0]);for(let i=1;i<=Math.ceil(n);i++){const e=Math.min(1,n-i+1),p=L[i-1],q=L[i];x.lineTo(p[0]+(q[0]-p[0])*e,p[1]+(q[1]-p[1])*e)}x.stroke()}}x.restore();return}
   if(!done.has('out')){done.add('out');sfx('boutout');shook.forEach(e=>{e.style.transform='';e.style.visibility='hidden'})}
   for(const k of hits){const d=t-k[0],p=k[3];if(d<0||d>.5)continue;shake=Math.max(shake,p.hit*3.2*(1-d/.5));if(p.hit>=1.5&&d<.09)flash=1-d/.09;if(!done.has(k)){done.add(k);if(p.snd&&p.snd!=='none')p.snd.split('+').forEach(sfx);if(p.hit>=1.5)sfx('boutslam');else if(!p.snd)sfx('bouthit')}}
   const P=clamp(t,0,end),s=V.s,back=clamp((t-end)/BACK,0,1),ox=V.w/2-(lo+hi)/2*side*PX*s,oy=V.fy;
   /* a slam rattles the whole reveal, the stage dropping under it first */jolt(Math.sin(T*71)*shake*.5,shake?Math.cos((T*57)%TAU)*shake*.9:0);
   /* what they left behind: a hole in each card, cracks running out of it */
   x.save();x.beginPath();x.rect(box.x,box.y,box.w,box.h);x.clip();if(!o.spot)x.drawImage(pic,box.x,box.y,box.w,box.h);x.lineJoin='miter';x.strokeStyle='#07050c';x.lineWidth=1.6*dpr;for(const L of cracks){x.beginPath();L.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.stroke()}
   for(const h of holes){x.beginPath();h.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.fillStyle='#07050c';x.fill();x.strokeStyle=o.a||'#ffd23a';x.lineWidth=1.5*dpr;x.stroke()}
   /* the thickness of the card along the bottom of a hole someone climbs back up to: something to stand on */
   if(pc){const i=pc.dir*side<0?0:1,F=holes[i].filter(p=>Math.abs(p[1]-lips[i].edge)<.01).map(p=>p[0]),l=Math.min(...F)-2*dpr,w=Math.max(...F)+2*dpr-l,h=Math.max(3*dpr,2.6*V.s);x.fillStyle='#07050c';x.fillRect(l-dpr,lips[i].edge-dpr,w+2*dpr,h*2.1+2*dpr);x.fillStyle=o.b||'#5a4080';x.fillRect(l,lips[i].edge+h,w,h*1.1);x.fillStyle=o.a||'#ffd23a';x.fillRect(l,lips[i].edge,w,h)}x.restore();
   /* the winner's banner covers the holes as it opens (it's behind the canvas) */
   if(t>=winT&&!back){const u=1-(1-clamp((t-winT)/.2,0,1))**3;x.clearRect(V.w/2*(1-u),bt.offsetTop*cp,V.w*u,bh)}
   if(own){x.fillStyle='#07050c';x.fillRect(0,V.fy,V.w,V.h);x.fillStyle=o.a||'#ffd23a';x.fillRect(0,V.fy,V.w,3*dpr)}
   if(big&&t>=big[0]&&back<1){const X=ox+(big[3].at!=null?big[3].at:0)*side*PX*s;for(const [c,w] of[['#07050c',3],['#fff6c4',1]]){x.strokeStyle=c;x.lineWidth=w*dpr;x.globalAlpha=(c[1]==='f'?Math.max(.25,1-(t-big[0])*2):1)*(1-back);for(const L of rifts){x.beginPath();L.forEach((p,i)=>i?x.lineTo(X+p[0]*s*1.4,oy+p[1]*s*1.1):x.moveTo(X+p[0]*s*1.4,oy));x.stroke()}}x.globalAlpha=1}
   x.save();
   K.live=t;b.mood=K.some(k=>k[3]&&k[3].hurt&&t>=k[0])||K.sq&&t>K.sq.t-.4?'hurt':'own';a.mood=t<1.62?'own':'shout';for(const f of more)f.mood=t>=f.hurt&&!(t>=f.up)?'hurt':t<1?'own':'shout';
   /* in the air on their way out of the cards, each on their own; then everyone together. Afterwards the winner goes back, their partners with them */
   const home=back>0?poses(K,P)[0].at:null,up=pc&&back<=0&&moveT(K,P)>pc.run&&moveT(K,P)<pc.land;for(const f of more){const u=(t-f.d)/CLIMBS;f.u=u<1?u:null;f.pull=home&&f.lead&&f.lead!==b?{u:Math.min(1,back*1.6),at:f.lead===a?home:when(f.lead.K,P,1).at}:null;if(f.crew)DIM[f.id]=f.won&&t>winT?.2:.42}const two=t<LANDS?[b,a]:[],air=back>0?[...more.filter(f=>f.ally&&!f.crew),a]:two,climbers=more.filter(f=>f.u!=null),here=(back>0?[b,...more]:[b,a,...more]).filter(f=>!air.includes(f)&&!air.includes(f.lead)&&!climbers.includes(f)&&!(f===pf&&up));here.props=back>0||t>=LANDS;pair(M,K,P,a,b,img,more,here);oa.putImageData(img,0,0);
   /* the winner's side is worked out facing right, so a winner from the right is turned round */
   const st=(px,py)=>[ox+(px-W/2)*side*s,oy+(py-FLOOR)*s],put=(c)=>{x.save();x.translate(ox,oy);x.scale(side*s,s);x.drawImage(c,-W/2,-FLOOR);x.restore()};
   x.save();x.translate(ox,oy);x.scale(side*s,s);x.translate(-W/2,-FLOOR);
   for(const f of here){if(back>0||f===b&&mv.gone&&mv.gone(moveT(K,P)))continue;const c=f.g.X[B.Spine],hx=sx(f.at[0]+c[0]*.5),fy=FLOOR+f.at[2]*TILT*PX|0,h=clamp(1-(f.at[1]-6)/16,.25,1),hd=f.g.X[B.Head],w=(16*(f.bd.h+f.bd.thick)/2+Math.abs(hd[0])*5)*h;x.fillStyle='rgba(20,8,30,.42)';for(let q=-4;q<=4;q++){const v=w*Math.sqrt(1-(q/4.6)**2);x.fillRect(hx+hd[0]*2-v|0,(f.at[2]<-2?fy:FLOOR)+q-1,v*2|0,1)}}x.restore();
   /* whoever went first is nearer to us */for(const f of climbers.sort((p,q)=>p.u-q.u)){const u=f.u;if(u<0)continue;const i=(f.from===0)===left?0:1,L=lips[i],k0=Math.min(s,L.h*.95/(18*PX)),z=when(f.K,t,1).at,[tx,ty]=st(sx(z[0]),sy(0,z[2])),go=tx>L.x?1:-1;f.way=go*side;pair(M,K,P,a,b,img,more,[f]);const pic1=own1(f);
    /* X, Y: where their feet are. Until there's a foot on the edge they hang from their hands */const hop=clamp((u-.5)/.16,0,1),run=clamp((u-.68)/.27,0,1),/* side by side along the edge */spot=L.x+[0,1,-1][Math.round((f.d-.8)/.36)%3]*L.h*.2,X=spot+go*L.h*.16*hop+(tx-spot-go*L.h*.16)*run,hands=(sy(0,f.at[2])-Math.max(...[B.LHand,B.RHand].map(j=>sy(f.g.X[j][1]+f.at[1],f.g.X[j][2]+f.at[2]))))*k0,hang=L.y+hands-L.h*.05+(u<.07?(1-u/.07)*L.h*.3:0),on=clamp((u-.34)/.1,0,1),edge=hang+(L.y-hang)*on*on*(3-2*on),
     Y=hop<1?edge+(oy-edge)*hop*hop-Math.sin(hop*Math.PI)*L.h*.08:oy+(ty-oy)*run,k=k0+(s-k0)*run;
    x.save();if(u<.46){x.beginPath();holes[i].forEach((p,n)=>n?x.lineTo(...p):x.moveTo(...p));x.closePath();/* by now they lean out over the top of it */if(u>.2)x.rect(0,0,V.w,L.y-L.h*.45);x.clip()}else if(hop>=1){x.fillStyle='rgba(20,8,30,.42)';x.beginPath();x.ellipse(X,Y,40*k,5*k,0,0,TAU);x.fill()}
    x.translate(X,Y);x.scale(side*k,k);x.drawImage(pic1,-sx(f.at[0]),-sy(0,f.at[2]));x.restore();if(!done.has(f)){done.add(f);sfx('boutclimb')}}
   if(!back||back<.8&&(T*18|0)%2)put(offA);
   if(up){pair(M,K,P,a,b,img,more,[pf]);const c=own1(pf),d=perch(P)||[0,0];x.save();x.translate(ox+d[0],oy+d[1]);x.scale(side*s,s);x.drawImage(c,-W/2,-FLOOR);x.restore();
    /* and what it knocks off the edge */const L=lips[pc.dir*side<0?0:1],u=moveT(K,P);for(const [k,v] of[[pc.grab,1],[pc.top,.8],[pc.go,1.4]]){const e=u-k;if(e<0||e>.7)continue;if(!done.has('edge'+k)){done.add('edge'+k);sfx('boutclimb')}for(let i=0;i<9;i++){const h=n=>{const v=Math.sin(n)*43758.5;return v-Math.floor(v)},r=h(i*3.7+k),q=h(i*9.1+k*2),z=(1.5+q*3)*s;x.fillStyle=i%3?o.b||'#5a4080':o.a||'#ffd23a';x.fillRect(L.x+((r-.5)*44+(r-.5)*50*e*v)*s,L.edge+(q*4-(10+q*50)*v*e+(150+q*90)*e*e)*s,z,z)}}}/* the loser blinks out, as beaten characters do */
   x.save();x.translate(ox,oy);x.scale(side*s,s);x.translate(-W/2,-FLOOR);
   for(const k of hits){const p=k[3],d=t-k[0];if(d<0||d>.55||!p.fx)continue;const q=when(K,k[0],2),cx=sx(p.at!=null?p.at:p.fx==='dust'?q.at[0]:(when(K,k[0],1).at[0]+q.at[0])/2),big=p.fx==='slam',cy=p.y!=null?FLOOR-p.y*PX:p.fx==='pop'?FLOOR-104:FLOOR,n=big?34:p.fx==='pop'?12:16;for(let i=0;i<n;i++){const s=(i*7919%97)/97,v=p.fx==='pop'?i/n*TAU:Math.PI*(1+i/(n-1)),r=(6+s*(big?74:30))*Math.sqrt(d/.55),z=big?3:2;x.globalAlpha=1-d/.55;x.fillStyle=(p.bits||['#fff6c4','#ffffff',o.a||'#ffb43a'])[i%3];x.fillRect(cx+Math.cos(v)*r*(big?1.3:1)|0,cy+Math.sin(v)*r*(p.fx==='pop'?1:.55)|0,z,z)}
    if(p.fx==='dust'&&!p.solo){for(const s of[0,1]){if(s&&k[0]>1)continue;const f=when(K,k[0],1).at[0];for(let i=0;i<10;i++){x.fillStyle='#d8d0e0';x.fillRect(sx(f)+(i-4.5)*5*Math.sqrt(d*3)|0,FLOOR-2-(i%3)*d*10|0,2,2)}}}x.globalAlpha=1}
   x.restore();
   if(t>=winT){if(!done.has('win')){done.add('win');sfx(o.w.al==='h'?'boo':'pop');bt.classList.add('on')}confetti(t-winT)}
   if(back>0&&!done.has('back')){done.add('back');bt.classList.add('by')}
   x.restore();
   /* out of the banner, in front of everything: from the size and place of the portrait to the ring. The winners go back the same way */
   for(const f of air){pair(M,K,P,a,b,img,more,[f,...more.filter(q=>q.lead===f)]);const pic1=own1(f),e0=back>0?1-back:clamp(t/LANDS,0,1),e=back>0?e0*e0*(3-2*e0):1-(1-e0)**2,at=heads[(f!==b)===left?0:1],hd=add(f.g.X[B.Head],f.at),up=f.g.R[B.Head],hx=sx(hd[0]+up[1]*1.8),hy=sy(hd[1]+up[4]*1.8,hd[2]),[tx,ty]=st(hx,hy),k=at.k+(s-at.k)*e,arc=Math.sin(e0*Math.PI),kk=k*(1+arc*.35);x.save();{const q=clamp((1-e)*1.6-.5,0,1),y=V.h+(box.y+box.h-V.h)*q*q*(3-2*q);if(q>0){x.beginPath();x.rect(0,0,V.w,y);x.clip()}}x.translate(at.x+(tx-at.x)*e,at.y+(ty-at.y)*e-arc*V.s*(back>0?18:10));x.scale(side*kk,kk);x.drawImage(pic1,-hx,-hy);x.restore()}
   /* the pieces of the banner */
   if(t<1.1)for(const p of bits){const X=box.x+p.cx+p.vx*t,Y=box.y+p.cy+p.vy*t+V.s*230*t*t*p.g;if(Y>V.h+60)continue;const k=1+t*.9;x.save();x.translate(X,Y);x.rotate(p.r*t);x.scale(k*Math.max(.15,Math.abs(Math.cos(p.r*t*1.3))),k);x.beginPath();x.moveTo(p.t[0][0]-p.cx,p.t[0][1]-p.cy);x.lineTo(p.t[1][0]-p.cx,p.t[1][1]-p.cy);x.lineTo(p.t[2][0]-p.cx,p.t[2][1]-p.cy);x.closePath();x.clip();x.drawImage(pic,-p.cx,-p.cy,box.w,box.h);x.restore()}
   if(t<.14)flash=1-t/.14;
   if(flash>0){x.globalAlpha=flash*(t<.14?.75:.4);x.fillStyle='#fff';if(t<.14)x.fillRect(box.x,box.y,box.w,box.h);else x.fillRect(0,0,V.w,V.h);x.globalAlpha=1}}
  try{draw(held()!=null?held():0)}catch(e){console.warn('bout',e);return close()}raf=requestAnimationFrame(frame)})}
/* a segment's finish: the winner and the loser who takes it, everyone else in the match (ally: on the winner's side), and the move its match type calls
   for (BOUT.special, boutspec.js), or none for the winner's own finisher */
function boutOf(s){const c=srPick(s),w=c&&c.find(x=>x.r==='w'),l=c&&c.find(x=>x.r==='l');if(!w||!l||!S.w[w.id]||!S.w[l.id])return null;const more=(s.sd||[]).flatMap((x,i)=>x.filter(id=>id!==w.id&&id!==l.id&&S.w[id]).map(id=>({w:S.w[id],ally:i===s.wi}))).sort((a,b)=>b.ally-a.ally).slice(0,8);
 return Object.assign({w:S.w[w.id],l:S.w[l.id],left:c.indexOf(w)<c.indexOf(l),more},window.BOUT.special?window.BOUT.special(s,S.w[w.id]):{})}
/* where the reveal's page rests for a main event with a finish: the banner in view, a stage's worth of page under it, and room over it for whoever stands on the edge of a
   hole. It's part of the reveal's own glide to the match (mcCur, matchcard.js), so nothing moves when they burst out. False when this banner has no finish */
window.boutView=function(h){try{if(typeof sbsOn!=='function'||!sbsOn()||RM()||!h||!h.closest('#srv')||!h.classList.contains('me'))return false;const box=h.querySelector('.mcfr');if(!box)return false;const H=innerHeight,z=box.getBoundingClientRect(),top=Math.max(0,Math.min(H*.26,H*.6-z.height));
 if(z.top>=Math.min(top,H*.16)&&z.bottom<=H*.84)return true;box.style.scrollMarginTop=top+'px';box.scrollIntoView({block:'start',behavior:'smooth'});box.style.scrollMarginTop='';return true}catch(e){return false}};
/* the reveal asks for this segment's finish: it = {s: the segment, b: its show}, h its banner (matchcard.js) */
window.boutFor=function(it,h,still){try{if(typeof sbsOn!=='function'||!sbsOn()||RM()||!h)return null;const c=boutOf(it.s);if(!c)return null;const p=h.closest('.mcp'),v=k=>p?getComputedStyle(p).getPropertyValue(k).trim():'',q=k=>h.querySelector(`.mcsd.${k} .mcfg img`),box=h.querySelector('.mcfr'),L=q('l'),R=q('r');
 /* the reveal has already brought the banner to its place (boutView, from mcCur); if the player has scrolled away since, it glides back first */
 const out=()=>{const z=box.getBoundingClientRect();return z.top<0||z.bottom>innerHeight*.84},settle=box&&out()&&boutView(h)?new Promise(r=>{let y=null,n=0;const go=()=>{const q=box.getBoundingClientRect().top;if(q===y||n++>70)return r();y=q;setTimeout(go,60)};setTimeout(go,60)}):Promise.resolve();
 return settle.then(()=>still&&!still()?null:boutPlay(Object.assign(c,{a:v('--mc-a'),b:v('--mc-b'),look:p?p.getAttribute('style'):'',word:p&&window.mcWord?w=>mcWord(p,w):null,show:p&&p.querySelector('.mch')?p.querySelector('.mch').dataset.nm:'',spot:box&&L&&R?{box,l:L,r:R,floor:p.querySelector('.mcft'),shake:document.getElementById('srv')}:null,still}))).catch(e=>{console.warn('bout',e)})}catch(e){console.warn('bout',e);return null}};
/* get a main event's pieces ready while the rest of the card plays */
window.boutReady=function(R){try{if(typeof sbsOn!=='function'||!sbsOn()||RM())return;R.rounds.filter(r=>r.main).forEach(async r=>{try{const c=boutOf(srIt(r).s);if(!c)return;const [M,kw,kl,km]=await Promise.all([body(),kitOf(c.w),kitOf(c.l),...c.more.map(q=>kitOf(q.w)),...[c.w,c.l,...c.more.map(q=>q.w)].map(crewOf)]);await pathOf(M,c,kw,kl,km)}catch(e){}})}catch(e){}};
/* one wrestler standing, as big as they are in the ring: a canvas with their feet on its bottom edge (the try-it page's line-up) */
window.boutBody=async function(w){/* .shape: which body type it's built from */const [M,kit]=await Promise.all([body(),kitOf(w)]),c=document.createElement('canvas'),x=(c.width=W,c.height=FLOOR+4,c.getContext('2d')),i=x.createImageData(W,H),f={id:1,kit,mood:'own',face:1};Zb.fill(-1e9);Ob.fill(0);stand(M,f,A(CHEER,0,0,{c:[0,2,0],h:[0,0,0],la:[.42,-.9,.1,.12,-.95,.35]}),null);KEY[1]=un(LKnum(kit.key));mesh(M,f);skirt(f);worn(f);head(f);paint(i);x.putImageData(i,0,0);c.shape=kit.build;return c};
/* what boutspec.js builds on: the poses, and the picture its props are drawn into */
const KIT={A,FOURS,EDGE,PERCH,pose,mir,OPEN,WIN,HOLD,UPTOP,down,L,Rr,GUARD,LEAP,LAND,STUN,BENT,FLAT,PLANK,UPW,ARCH,SQUAT,CHEER,FLEXD,SIT,KNEEL,RUN,RUN2,LIMP,TUCK,POINT,B,PX,W,H,FLOOR,TILT,LT,Zb,Ob,Hb,Kb,sx,sy,ramp,mixc,add,dot,cross,norm,ap,clamp,OPENED,CLIMBS,blend,fit,way,stand,limbs,near,when,bodyOf};
Object.assign(window,{boutPlay,boutOf,BOUT:{MOVES,styleOf,finOf,KIT,at:null,end:s=>MOVES[s].k({}).slice(-1)[0][0]+TC-.35+BACK}});
})();
