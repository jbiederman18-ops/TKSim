/* ===================== TAG TEAM FINISHERS (Meatopia) =====================
   When a team wins and the match type has no ending of its own, the winner and a partner finish it together. Sits on top of bout.js (BOUT.KIT) and the melee (boutspec.js).

   A MOVE (s:'tag') has three lists of poses instead of two: k(o) gives the winner's and the loser's as any other move does, with the partner's on it as .mate, a pose for
   each of the same moments. Written by role: in a lift, `low` does the lifting and `high` does the flying, and o.lift says which of them the winner is ('w' lifts, 'm' the
   partner does: the stronger one of the two, whoever gets the win).
   PATH fits the three of them to each other: the loser goes with whoever lifts them, the other one is moved to meet the loser, then the lifter is kept clear of the
   loser and the other one clear of both. The partner is the first of the winner's side (more[0]). */
(()=>{
if(!window.BOUT||!BOUT.KIT||!BOUT.melee)return;
const {A,OPEN,WIN,HOLD,down,L,Rr,GUARD,LEAP,LAND,STUN,BENT,FLAT,PLANK,UPW,SQUAT,SIT,RUN,RUN2,LIMP,TUCK,KNEEL,add,clamp,OPENED,blend,mir,fit,way,stand,limbs,near,when,bodyOf}=BOUT.KIT;
/* how far behind the one who's down they stand afterwards */
const BACK=-4.6;
const at=(T,t)=>{let k=0;while(k<T.length-2&&t>=T[k+1][0])k++;const p=T[k],q=T[k+1]||p,u=clamp((t-p[0])/((q[0]-p[0])||1),0,1);return blend(p[1],q[1],u*u*(3-2*u))},on=(T,t)=>(T.find(k=>k[0]===t)||[0,at(T,t)])[1];
const wins=(t,x)=>WIN(t,x,FLAT).map(k=>{k[1].at[2]=BACK;return [k[0],k[1],k[3]]});
/* running over to where the move starts */
const dash=(P,Q,t0,t1)=>{const [x,,z]=P.at,[X,,Z]=Q.at,far=Math.hypot(X-x,(Z-z)*.7),n=Math.max(1,Math.round(far/3.4)),y=X>x?64:-64,o=[];for(let i=1;i<n;i++){const u=i/n;o.push([+(t0+(t1-t0)*u).toFixed(3),A(i&1?RUN:RUN2,x+(X-x)*u,y,{z:z+(Z-z)*u})])}return o};
/* the winner's kick that opens every one of them, then over to their place. w: their own list from there on */
const KICKT=[[2.28,A(GUARD,-1.4,L,{c:[30,0,0],rl:[-.2,-.3,-.9,0,-.7,-.7]})],[2.44,A(GUARD,-.6,L,{c:[-20,-16,0],rl:[-.1,.35,.95,-.05,.5,.85]})],[2.62,A(GUARD,-1,L)]],GO=2.62;
/* the three lists put together. e: what happens when, l: the loser from the kick on */
function three(w,l,m,e){const S=OPEN(-5.6,5.6),s=S[S.length-1];w=[[OPENED,s[1]],...KICKT,...dash(KICKT[2][1],w[0][1],GO,w[0][0]),...w];l=[[OPENED,s[2]],[2.44,A(STUN,3.8,Rr,{c:[0,-26,0],h:[0,-24,0]})],...l];const x=Object.assign({2.44:{hit:.9,fx:'pop'}},e);for(const k of w)if(k[2])x[k[0]]=k[2];
 const T=[...new Set([...w,...l,...m].map(k=>k[0]).concat(Object.keys(x).map(Number)))].sort((p,q)=>p-q),K=[...S,...T.slice(1).map(t=>x[t]?[t,on(w,t),on(l,t),x[t]]:[t,on(w,t),on(l,t)])];K.mate=T.filter(t=>t>=m[0][0]).map(t=>[t,on(m,t)]);return K}
/* who does what: the winner's list ends with their arms up at x, the partner's is left where it is (BOUT.party takes over) */
const roles=(o,low,high,t,xl,xh)=>o.lift==='m'?[[...high,...wins(t,xh)],low]:[[...low,...wins(t,xl)],high];
const flip=P=>Object.assign({},P,{at:[-P.at[0],P.at[1],P.at[2]],hips:[-P.hips[0],P.hips[1],-P.hips[2]],c:[-P.c[0],P.c[1],-P.c[2]],h:[-P.h[0],P.h[1],-P.h[2]],la:mir(P.ra),ra:mir(P.la),ll:mir(P.rl),rl:mir(P.ll),hd:[P.hd[1],P.hd[0],P.hd[3],P.hd[2]]});
/* the same thing from the other side of x */
const across=(T,x)=>T.map(k=>{const P=flip(k[1]);P.at[0]+=2*x;return [k[0],P]});
const SHIN={L:['LLeg',[0,-1.8,.7]],R:['RLeg',[0,-1.8,.7]]};
Object.assign(BOUT.MOVES,{
 /* up on one's shoulders, and the other one takes their head off */
 doomsday:{s:'tag',lift:1,n:'Doomsday Device',k:o=>{const dn=down(11.4,{z:1.6}),up=(x,p,q)=>A(SIT,x,-58,Object.assign({hips:[0,p,0],y:16.8,g:0,z:-1.2,ll:[.8,-.3,.85,-.12,-1,.5],la:[.9,.3,.3,.5,.8,.2],c:[0,4,0]},q)),
   low=[[3.2,A(GUARD,9,-76)],[3.4,A(SQUAT,8,-82,{c:[0,34,0]})],[3.62,A(SQUAT,6.6,-74,{c:[0,30,0],gr:SHIN,gw:.8})],[4.0,A(GUARD,5.4,-56,{fz:3,gr:SHIN,gw:1})],[4.5,A(GUARD,5.4,-54,{fz:3,c:[0,-2,4],gr:SHIN,gw:1})],[5.02,A(GUARD,5.4,-54,{fz:3,gr:SHIN,gw:1})],[5.16,A(GUARD,5.2,-54,{c:[0,10,0],gr:SHIN,gw:.3})],[5.42,A(LAND,4.6,-50,{z:-5.4})],[5.9,A(GUARD,3.8,-20,{z:BACK})]],
   high=[[3.2,A(GUARD,-10.6,60)],[3.9,A(GUARD,-11,60,{la:[.6,.75,.1,.1,1,.1]})],[4.3,A(SQUAT,-11.6,66,{c:[0,34,0],h:[0,-30,0]})],[4.46,A(RUN,-9.6,76)],[4.6,A(RUN2,-7.4,78)],[4.72,A(SQUAT,-5.6,78,{la:[.5,-.6,-.7,.2,-.7,-.7]})],[4.88,A(LEAP,-3,76,{y:15,c:[-26,-4,0],ra:[-1,.2,-.2,-1,.25,.1],ll:[.3,-.3,.8,.1,-.9,-.5]})],
    [5.02,A(LEAP,-.2,74,{y:18.4,c:[34,6,0],ra:[-.5,.2,.85,-.2,.15,1],ll:[.3,-.6,.6,.1,-.9,-.5]})],[5.16,A(LEAP,.2,72,{y:16.4,z:3,c:[40,14,0],ra:[-.1,.1,1,.4,.1,.9]})],[5.42,A(LAND,-2.6,64,{z:2})],[5.9,A(GUARD,-4,30,{z:-1})]],[w,m]=roles(o,low,high,6.05,3.4,-5);
  return three(w,[[2.9,A(STUN,4,-64)],[3.4,A(STUN,4,-82)],[3.62,A(STUN,4.4,-84,{c:[0,-4,0],ll:[.55,-.85,.2,.2,-1,-.1]})],[3.8,up(5.2,-6,{y:14.6,z:.4})],[4.0,up(6.5,-2,{y:17.6})],[4.25,up(6.6,4,{c:[4,8,-6]})],[4.5,up(6.6,-4,{c:[-4,-4,8],la:[.9,.6,.1,.6,.9,.1]})],[4.8,up(6.6,0,{la:[.8,.2,.5,.2,.8,.6]})],[5.02,up(6.8,-14,{c:[0,-16,0],h:[0,-30,0]})],[5.18,A(PLANK,8.2,-88,{hips:[0,-64,0],y:16.4,la:[1,.3,.2,.9,.5,.2],ll:[.3,-.6,.7,.1,-.9,.2]})],[5.42,A(FLAT,11,-90,{z:1.6,ll:[.35,-.3,.95,.1,-.5,.9]})],[5.56,A(FLAT,11.2,-90,{y:2.6,g:0,z:1.6})],[5.75,dn],[10,dn]],m,
   {5.02:{hit:2.3,fx:'pop',at:4.6,y:22},5.42:{hit:2.2,fx:'slam',at:11}})}},
 /* thrown up by one, caught round the neck on the way down by the other */
 threed:{s:'tag',lift:1,n:'3D',k:o=>{const dn=A(PLANK,5,-90,{hips:[0,90,0],y:1.9,z:-1.4,la:[.9,.3,.2,.6,.8,.2]}),
   low=[[3.2,A(GUARD,3,66)],[3.5,A(SQUAT,3.4,72)],[3.72,A(SQUAT,3.6,76,{gr:HOLD.waist,gw:1})],[4.0,A(UPW,3.8,76,{gr:HOLD.waist,gw:1})],[4.2,A(UPW,3.8,74,{gr:HOLD.waist,gw:.8,c:[0,-10,0]})],[4.36,A(UPW,4,66,{z:-2})],[4.64,A(LAND,4.6,30,{z:-5})],[5.2,A(GUARD,4.4,10,{z:-5})]],
   high=[[3.2,A(GUARD,-8.6,62)],[3.9,A(GUARD,-8.6,62,{c:[0,10,0]})],[4.05,A(SQUAT,-8,50,{c:[0,20,0],h:[0,-34,0]})],[4.24,A(LEAP,-7.2,0,{y:14,la:[.8,.6,-.2,.4,.8,-.4]})],[4.4,A(PLANK,-7,-76,{hips:[0,-44,0],y:14.6,gr:HOLD.jaw,gw:1,ll:[.35,-.8,.4,.1,-.9,-.3]})],[4.64,A(FLAT,-7.6,-90,{z:1.2,gr:HOLD.jaw,gw:1})],[4.8,A(FLAT,-7.6,-90,{z:1.2})],[5.1,A(FLAT,-7.6,-90,{z:1.2})],[5.4,A(SIT,-9,-30,{hips:[0,-6,0],z:1})],[5.62,A(SQUAT,-9.6,-10)]],[w,m]=roles(o,low,high,5.85,3.4,-10.4);
  return three(w,[[2.9,A(STUN,7.4,-60)],[3.3,A(STUN,8.4,-70,{c:[0,14,0]})],[3.5,A(RUN,7.4,-82)],[3.72,A(BENT,6.4,-88,{hips:[0,24,0],c:[0,20,0]})],[3.9,A(PLANK,5.8,-90,{hips:[0,52,0],y:13.4,la:[.8,.2,.5,.6,.5,.6]})],[4.06,A(PLANK,5,-90,{hips:[0,80,0],y:17.4,la:[.9,.2,.3,.8,.5,.3]})],[4.24,A(PLANK,4,-90,{hips:[0,96,0],y:18.8,z:-.8,la:[1,.3,.1,.9,.5,.1]})],[4.4,A(PLANK,3.4,-90,{hips:[0,92,0],y:15.4,z:-1.4,h:[0,-26,0],la:[1,.4,.1,.9,.6,.1]})],[4.64,A(PLANK,3,-90,{hips:[0,92,0],y:2.4,z:-1.4,la:[.9,-.1,.3,.7,.5,.2]})],[4.8,A(PLANK,4.2,-90,{hips:[0,90,0],y:3.2,z:-1.4,la:[.9,.1,.3,.7,.6,.2]})],[5.05,dn],[10,dn]],m,
   {3.72:{hit:.6,fx:'dust',at:6,solo:1},4.64:{hit:2.4,fx:'slam',at:-2.4}})}},
 /* one each side of the jaw, right on the beat */
 superkicks:{s:'tag',n:'Double superkick',k:()=>{const X=2,dn=down(4.4,{z:2.4}),kick={hips:[0,0,38],c:[0,0,10],h:[0,0,-26],ll:[.72,.72,.06,.74,.7,.04],rl:[-.02,-1,.05,.3,-.95,0],la:[.5,-.7,.4,.2,.4,.8],ra:[-.8,-.3,.3,-.3,.6,.6]},
   one=[[3.2,A(GUARD,-8,24)],...[3.36,3.74].flatMap(t=>[[t,A(GUARD,-8,24,{ll:[.4,-.4,.85,.1,-.9,-.3]})],[+(t+.18).toFixed(2),A(GUARD,-8,24,{c:[0,14,0]})]]),[4.1,A(GUARD,-7.4,20)],[4.26,A(GUARD,-6,10)],[4.4,A(GUARD,-5.8,4,{c:[0,4,6],ll:[.8,.1,.6,-.1,-.5,.2]})],[4.56,A(GUARD,-4.4,0,kick)],[4.8,A(GUARD,-4.6,0,Object.assign({},kick,{hips:[0,0,34],ll:[.78,.64,.06,.8,.6,.04]}))],[5.02,A(GUARD,-7.4,14,{z:-2.4})],[5.3,A(GUARD,-7.6,20,{z:BACK})]];
  return three([...one,...wins(5.85,-7)],[[2.9,A(STUN,3,-40)],[3.3,A(STUN,X,-14)],[3.7,A(STUN,X,8,{c:[8,18,8]})],[4.1,A(STUN,X,-6,{ll:[.5,-.62,.6,.16,-.85,-.55],c:[-8,12,-8]})],[4.45,A(STUN,X,0,{ll:[.5,-.62,.6,.16,-.85,-.55],c:[0,2,0],h:[0,-4,0]})],[4.56,A(STUN,X,0,{ll:[.5,-.62,.6,.16,-.85,-.55],c:[0,-6,0],h:[0,-26,0],la:[.62,-.7,-.2,.5,-.8,.2]})],[4.72,A(STUN,X,-10,{c:[0,-4,0],h:[0,-20,0],la:[.5,-.9,0,.3,-1,0]})],[5.0,A(STUN,X,-56,{c:[0,-6,6],h:[0,-24,0],la:[.4,-.95,0,.2,-1,0],z:1})],[5.34,dn],[5.48,A(FLAT,4.4,-90,{y:2.4,g:0,z:2.4})],[5.65,dn],[10,dn]],across(one,X),
   {3.54:{hit:.5,fx:'dust',at:X,solo:1},3.92:{hit:.6,fx:'dust',at:X,solo:1},4.56:{hit:2.4,fx:'pop',at:X,y:16.5},5.34:{hit:1.7,fx:'slam',at:3.4}})}}
});
/* which one a team does: one of the winner's style, always the same for the same two */
const BY={beef:['doomsday'],tech:['threed','doomsday'],flip:['doomsday','superkicks'],blood:['threed'],chaos:['superkicks']};
BOUT.teamOf=(w,m)=>{const l=BY[BOUT.styleOf(w)]||BY.beef;return l[[w.id,m.id].map(String).sort().join().split('').reduce((h,c)=>h+c.charCodeAt(0),0)%l.length]};
const power=(M,k)=>{const b=bodyOf(M,k);return b.thick*b.h};
BOUT.lifter=(M,kw,km)=>power(M,km)>power(M,kw)?'m':'w';
/* K: the move with its brawl, before it's fitted, mate: the partner's part of it. Gives back the fitted move, and sets the partner's list (K.crowd[0]) */
BOUT.teamPath=async(M,K0,br,o,kw,kl,km)=>{const gap=br.gap,c=br.crowd[0],mate=K0.mate.map(k=>[k[0]+gap,k[1]]),t1=mate[0][0],low=o.lift==='m',K=fit(M,br.K,kw,kl),near0=v=>Math.round(v*1e4),G=new Map(mate.map(k=>[near0(k[0]),k[1]]));
 const F=new Map(fit(M,br.K.filter(k=>G.has(near0(k[0]))).map(k=>[k[0],G.get(near0(k[0])),k[2],k[3]]),km,kl).map(k=>[near0(k[0]),k])),T=[],meet=(P,d)=>{P.at=[P.at[0]+d[0],P.at[1]+(P.g<.5?d[1]:0),P.at[2]]};
 for(const k of K){const f=F.get(near0(k[0]));if(!f)continue;const d=add(k[2].at,f[2].at,-1);if(low){meet(k[1],[-d[0],-d[1]]);k[2]=f[2]}else meet(f[1],d);T.push([k[0],f[1]])}
 /* the partner gets up if they were dropped, and comes over */
 const go=OPENED+gap+.08,was=c.K.map(k=>[k[0],k[1]]),P=at(was,go);let S=P;const pre=was.filter(k=>k[0]<go-.7);if(c.hurt<1e9){const X=clamp(P.at[0],-11.4,11.4),z=P.at[2];pre.push([go-.7,at(was,go-.7)],[go-.36,A(SIT,X,P.hips[0]*.4,{z,c:[0,24,0]})],[go,S=A(SQUAT,X,T[0][1].at[0]>X?40:-40,{z})]);c.up=go-.5}else pre.push([go,P]);
 const C=[...pre,...dash(S,T[0][1],go,t1),...T];c.K=C.map(k=>[k[0],k[1],k[1]]);c.tag=1;
 /* keeping three apart */
 const end=K[K.length-1][0]-.35,winT=K.find(k=>k[3]&&k[3].win)[0],a={id:1,kit:kw},b={id:2,kit:kl},m={id:3,kit:km},[one,two]=low?[m,a]:[a,m],pose=(f,t)=>f===a?when(K,t,1):when(c.K,t,1),grip=()=>({X:b.g.X,R:b.g.R,at:b.at,k:b.bd.thick});
 const D1=await way(end,t=>{const Q=when(K,t,2);stand(M,b,Q,null);stand(M,one,pose(one,t),grip());return [near(limbs(M,one,one.g,one.at),limbs(M,b,b.g,b.at)),1-Q.g]});
 const D2=await way(end,t=>{const Q=when(K,t,2),d=D1(t),P=pose(one,t),R=pose(two,t);Q.at=[Q.at[0],Q.at[1]+d[1],Q.at[2]];P.at=[P.at[0]+d[2],P.at[1],P.at[2]+d[0]];stand(M,b,Q,null);stand(M,one,P,grip());stand(M,two,R,grip());const A2=limbs(M,two,two.g,two.at);return [[...near(A2,limbs(M,b,b.g,b.at)),...near(A2,limbs(M,one,one.g,one.at))],R.g-1]});
 /* the partner's way ends where the celebration begins */
 const mine=low?D1:D2,his=low?D2:D1;K.dz=t=>{const d=D1(t),h=his(t);return [h[0],d[1],h[2],low?h[1]:0]};
 const sh=t=>{const v=1-clamp((t-winT+1.1)/.5,0,1),d=mine(t);return [d[2]*v,low?0:d[1]*v,d[0]*v]};
 sh.from=go;return {K,sh}};
})();
