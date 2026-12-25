"""MakeHuman body -> shaped build -> posed with real fingers. Everything is worked out in the resting body's own space, joint by joint from the
fingertips back to the collarbone: each joint turns a point by its share of the joint's angle, so nothing pinches or shrinks at a bend."""
import sys, numpy as np
import os; from pathlib import Path; REPO=str(Path(__file__).resolve().parents[2]); DATA=os.environ['MPFB2']
src=open(REPO+'/tools/bout-mesh.py').read().split('SH = []')[0].replace("import fast_simplification as fs","").replace('Path(__file__).resolve().parent.parent',f'Path("{REPO}")')
sys.argv=['x',DATA]; exec(src)
BD={n:(a,p) for n,a,p in BUILD}
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def quat(R):
    K=np.array([[R[0,0]-R[1,1]-R[2,2],0,0,0],[R[0,1]+R[1,0],R[1,1]-R[0,0]-R[2,2],0,0],[R[0,2]+R[2,0],R[1,2]+R[2,1],R[2,2]-R[0,0]-R[1,1],0],[R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1],R[0,0]+R[1,1]+R[2,2]]])/3
    w,v=np.linalg.eigh(K,UPLO='L'); q=v[:,-1][[3,0,1,2]]; return q if q[0]>=0 else -q
def qm(a,b): return np.array([a[0]*b[0]-a[1:]@b[1:],*(a[0]*b[1:]+b[0]*a[1:]+np.cross(a[1:],b[1:]))])
qc=lambda q:q*np.array([1,-1,-1,-1])
def aa(q):
    q=q if q[0]>=0 else -q; s=np.linalg.norm(q[1:]); return (q[1:]/s if s>1e-9 else np.array([1.,0,0]),2*np.arctan2(s,q[0]))
def turn(P,c,ax,ang):
    """rotate points P about c round ax by ang (one angle for each point)"""
    v=P-c; ca,sa=np.cos(ang)[:,None],np.sin(ang)[:,None]; return c+v*ca+np.cross(ax,v)*sa+ax*(v@ax)[:,None]*(1-ca)
def twistof(q,ax):
    d=q[1:]@ax; t=np.array([q[0],*(ax*d)]); n=np.linalg.norm(t); return t/n if n>1e-9 else np.array([1.,0,0,0])
def fr(d,h): d=N(d); h=np.asarray(h,float); h=N(h-d*(h@d)); return np.stack([d,h,np.cross(d,h)],1)
KIDS={i:[] for i in range(len(B))}
for i,p in enumerate(PAR):
    if p>=0: KIDS[p].append(i)
def cum(b):
    st=[BI[b]]; w=np.zeros(len(V0))
    while st: i=st.pop(); w+=W[:,i]; st+=KIDS[i]
    return np.clip(w,0,1)
CUM={b:cum(b) for b in B}
def bend(s,J,T,curl,thumb):
    """the finger joints of one hand: curl gives four fingers' three angles, plus spread; thumb the directions of its three bones in the hand's own axes"""
def build(name,alt={}):
    a,p=BD[name]; a=dict(a); a.update(alt.get('shape',{})); a['bulk']=dict(BD[name][0]['bulk'],**alt.get('bulk',{})); return shape(**a)
def pose(V,J,T,arms,pr,spread=None):
    """arms: for Left/Right (+x/-x): up (upper arm dir), hinge, fore (forearm dir), hand (dir), palm (normal), clav (deg), curl {finger:(a,b,c)}, splay, thumb, sx: lengths"""
    V=V.copy(); J=J.copy(); T=T.copy(); P=V
    for s,sx in(('Left',1),('Right',-1)):
        A=arms[s]; m=np.array([sx,1,1.]); j=lambda b:J[BI[s+b]]
        S0,E0,H0=j('Arm'),j('ForeArm'),j('Hand'); u0,f0=N(E0-S0),N(H0-E0); h0=N(np.cross(u0,f0))   # the way the elbow bends at rest
        hd0=N(j('HandMiddle1')-H0); ac=j('HandPinky1')-j('HandIndex1'); pn0=N(np.cross(hd0,ac))*sx
        cv=sum(N(T[BI[s+'Hand'+q+'3']]-j('Hand'+q+'3'))-N(j('Hand'+q+'2')-j('Hand'+q+'1')) for q in('Index','Middle','Ring','Pinky'))
        if pn0@cv<0: pn0=-pn0
        acr=N(ac-hd0*(ac@hd0))
        # fingers a little fatter, for a chunky hand, and lying side by side
        gb=0
        for q in('Thumb','Index','Middle','Ring','Pinky'):
            for k in(1,2,3):
                b=BI[f'{s}Hand{q}{k}']; d=N(T[b]-J[b]); v=V-J[b]; al=(v@d)/np.linalg.norm(T[b]-J[b]); v=v-(v@d)[:,None]*d; gb=gb+v*((A.get('fat',1.3)-1)*W[:,b]*(ss(0,.6,al) if k==1 else 1))[:,None]
        V=V+gb
        # fingers
        for fi,fg in enumerate(('Index','Middle','Ring','Pinky')):
            fd=N(j('Hand'+fg+'2')-j('Hand'+fg+'1')); ax=N(np.cross(fd,N(pn0+acr*(1.5-fi)*A.get('gather',.1)))); an=A['curl'][fg] if isinstance(A['curl'],dict) else A['curl']
            for k in(3,2,1): b=f'{s}Hand{fg}{k}'; V=turn(V,J[BI[b]],ax,np.radians(an[k-1])*CUM[b])
            b=f'{s}Hand{fg}1'; fp=N(fd-pn0*(fd@pn0)); an_=np.arctan2(np.cross(fp,hd0)@pn0,fp@hd0); V=turn(V,J[BI[b]],pn0,(an_+np.radians((fi-1.5)*A.get('splay',0))*np.sign(np.cross(hd0,acr)@pn0))*CUM[b])
        td=[j('HandThumb2')-j('HandThumb1'),j('HandThumb3')-j('HandThumb2'),T[BI[s+'HandThumb3']]-j('HandThumb3')]; Gp=np.eye(3); L=[]
        for d0,g in zip(td,A['thumb']):
            g=hd0*g[0]+acr*g[1]+pn0*g[2]; d=Gp@N(d0); ax=np.cross(d,N(g)); l=np.linalg.norm(ax); D=rot(ax,np.degrees(np.arctan2(l,d@N(g)))) if l>1e-6 else np.eye(3); L.append(Gp.T@D@Gp); Gp=D@Gp
        for k in(3,2,1): ax,an=aa(quat(L[k-1])); b=f'{s}HandThumb{k}'; V=turn(V,J[BI[b]],ax,an*CUM[b])
        # fingers a little fatter, for a chunky hand
        # a fist is squat: the palm folds up on itself
        al=np.clip((V-H0)@hd0,0,np.linalg.norm(j('HandMiddle1')-H0)); V=V+hd0*(al*(A.get('palmk',1)-1)*CUM[s+'Hand'])[:,None]
        # sizes: hand, and how long each half of the arm is
        ch=ss(0,1,CUM[s+'Hand']); V=H0+(V-H0)*(1+(A['hs']-1)*ch)[:,None]
        # targets, given for the left arm and mirrored
        up,fo,hn,pa=[N(np.array(A[k],float)*m) for k in('up','fore','hand','palm')]
        hi=N(np.cross(up,fo))
        Gc=rot([0,0,1],sx*A.get('clav',0))@rot([0,1,0],-sx*A.get('fwd',0))
        Gu=fr(up,hi)@fr(u0,h0).T; ang=np.arccos(np.clip(up@fo,-1,1)); an0=np.arccos(np.clip(u0@f0,-1,1)); th=ang-an0
        Gf=Gu@rot(h0,np.degrees(th)); Gh=fr(hn,pa)@fr(hd0,pn0).T
        # wrist = twist along the forearm, after a plain bend
        q=quat(Gf.T@Gh); t=twistof(q,f0); w=qm(qc(t),q); ax,an=aa(w); V=turn(V,H0,ax,an*ss(.05,.95,CUM[s+'Hand'])); info=np.degrees(an)
        tx,ta=aa(t); ta*=np.sign(tx@f0) or 1; ta=(ta+np.pi)%(2*np.pi)-np.pi
        if 'ftw' in A and abs(ta-np.radians(A['ftw']))>np.pi: ta+=2*np.pi*np.sign(np.radians(A['ftw'])-ta)
        al=(V-E0)@f0/np.linalg.norm(H0-E0); V=turn(V,E0,f0,ta*ss(.1,1.0,al)*CUM[s+'ForeArm'])
        cf=CUM[s+'ForeArm']; g=A.get('fl',1); V=V+f0*(np.clip((V-E0)@f0,0,np.linalg.norm(H0-E0))*(g-1)*cf)[:,None]
        # the biceps gathers as the elbow bends
        fx=np.cross(h0,u0); al=(V-S0)@u0/np.linalg.norm(E0-S0); r=(V-S0)-((V-S0)@u0)[:,None]*u0; fr_=np.clip(r@fx/np.maximum(np.linalg.norm(r,axis=1),1e-6),0,1); wa=W[:,BI[s+'Arm']]
        V=V+fx*(A.get('peak',0)*np.exp(-((al-.50)/.2)**2)*fr_**1.2*wa)[:,None]
        V=turn(V,E0,h0,th*ss(.02,.98,cf))
        q=quat(Gc.T@Gu); t=twistof(q,u0); sw=qm(q,qc(t)); tx,ta=aa(t); ta*=np.sign(tx@u0) or 1; ta=(ta+np.pi)%(2*np.pi)-np.pi
        ca=CUM[s+'Arm']; V=turn(V,S0,u0,ta*ss(-.05,.75,al)*ca)
        g=A.get('ul',1); V=V+u0*(np.clip((V-S0)@u0,0,np.linalg.norm(E0-S0))*(g-1)*ca)[:,None]
        ax,an=aa(sw); V=turn(V,S0,ax,an*ss(0,1,ca)**.9)
        cs=CUM[s+'Shoulder']; ax,an=aa(quat(Gc)); V=turn(V,j('Shoulder'),ax,an*cs)
        if DEBUG: print(s,'wrist bend',round(info),'forearm twist',round(np.degrees(aa(twistof(quat(Gf.T@Gh),f0))[1])),'upper twist',round(np.degrees(ta)),'elbow',round(np.degrees(ang)))
    return V
DEBUG=1
def rnorm(V,F):
    n=np.zeros_like(V); c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for k in range(3): np.add.at(n,F[:,k],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def raster(P,F,w,h,attr):
    """P: x, y (pixels, y down), z towards us. attr: a value for each point, mixed across the face"""
    zb=np.full((h,w),-1e9); fi=np.full((h,w),-1,int); bc=np.zeros((h,w,3))
    A,B_,C=P[F[:,0]],P[F[:,1]],P[F[:,2]]; ar=(B_[:,0]-A[:,0])*(C[:,1]-A[:,1])-(C[:,0]-A[:,0])*(B_[:,1]-A[:,1])
    lo=np.floor(np.minimum(np.minimum(A,B_),C)[:,:2]).astype(int); hi=np.ceil(np.maximum(np.maximum(A,B_),C)[:,:2]).astype(int)
    for f in np.nonzero(ar<0)[0]:
        x0,x1,y0,y1=max(lo[f,0],0),min(hi[f,0]+1,w),max(lo[f,1],0),min(hi[f,1]+1,h)
        if x0>=x1 or y0>=y1: continue
        X=np.arange(x0,x1)+.5; Y=(np.arange(y0,y1)+.5)[:,None]; a,b,c=A[f],B_[f],C[f]
        w1=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/ar[f]; w2=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/ar[f]; w0=1-w1-w2
        ok=(w0>=-1e-6)&(w1>=-1e-6)&(w2>=-1e-6); z=w0*a[2]+w1*b[2]+w2*c[2]; ok&=z>zb[y0:y1,x0:x1]
        if ok.any(): zb[y0:y1,x0:x1][ok]=z[ok]; fi[y0:y1,x0:x1][ok]=f; q=np.stack([w0,w1,w2],-1); bc[y0:y1,x0:x1][ok]=q[ok]
    m=fi>=0; out=np.zeros((h,w,attr.shape[1])); out[m]=(attr[F[fi[m]]]*bc[m][:,:,None]).sum(1); return zb,m,out,fi
