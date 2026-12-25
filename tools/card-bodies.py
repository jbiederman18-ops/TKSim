#!/usr/bin/env python3
"""Builds bodies.webp: the bodies the cards are drawn on (models.js). A row for each of the thirteen body types, a column for each pose.

    pip install numpy scipy pillow && pip download anny --no-deps -d /tmp/anny && unzip /tmp/anny/anny-*.whl -d /tmp/anny/x
    python3 tools/card-bodies.py /tmp/anny/x/anny/data/mpfb2                 (about a minute)
    python3 tools/card-bodies.py /tmp/anny/x/anny/data/mpfb2 giant,round     (only those bodies; a third list picks poses)
then tools/cast-pics.py and tools/staff-pics.py, since their pictures are drawn on these.

The body is the ring's: MakeHuman's base mesh and skeleton (CC0), loaded and shaped by tools/bout-mesh.py, here with all its finger bones. fit() gives it the card's
proportions (B2: how wide, how thick the arms), suit() and aim() fit a pose (POSES) to that body, pose() bends it, render() draws it ten times too big, and reduce_() turns
that into the card's pixels. A pixel: red = part (1 trunk, 2 neck, 3 upper arm, 4 forearm, 5 hand) + 8 on the wrestler's left + 16 x twice its light (1 to 5);
green = 128 on a line + where it sits round the part; blue = how far down the arm."""
import sys, numpy as np
from pathlib import Path
from PIL import Image
from scipy.ndimage import maximum_filter, grey_closing
ROOT_ = Path(__file__).resolve().parent.parent
# the skeleton bends joint by joint, from the fingertips back to the collarbone: each joint turns a point by its share of the joint's angle, so nothing pinches at a bend
src=open(ROOT_/'tools/bout-mesh.py').read().split('SH = []')[0].replace("import fast_simplification as fs","").replace('Path(__file__).resolve().parent.parent',f'Path("{ROOT_}")')
exec(src)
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
            b=f'{s}Hand{fg}1'; fp=N(fd-pn0*(fd@pn0)); an_=np.arctan2(np.cross(fp,hd0)@pn0,fp@hd0); V=turn(V,J[BI[b]],pn0,(an_+np.radians((fi-1.5)*A.get('splay',0)+A.get('lean',{}).get(fg,0))*np.sign(np.cross(hd0,acr)@pn0))*CUM[b])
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
DEBUG=0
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

# POSES
FIST=dict(curl=(62,104,58),thumb=[(.62,-.05,.75),(.28,.85,.48),(-.05,1,.0)],gather=0,palmk=.78,fat=1.5)
FLAT=dict(curl=(3,4,3),thumb=[(.85,-.4,.25),(.97,-.12,.2),(.98,.05,.1)],gather=0)
EASY=dict(curl=(8,16,14),thumb=[(.8,-.4,.45),(.9,-.15,.35),(.95,0,.25)],splay=3)
def but(d,**k): d=dict(d); d.update(k); return d
def fingers(**k):
    """a fist with some fingers out"""
    c={q:FIST['curl'] for q in('Index','Middle','Ring','Pinky')}; c.update(k); return c
OUT=(2,3,2)
DOWN=but(EASY,up=(.20,-.97,.04),fore=(.12,-.98,.18),hand=(.02,-.99,.12),palm=(-.35,-.1,-.93),athletic={'fl':.56,'ul':.70,'hs':1.45},woman={'fl':.62,'hs':1.36})
FLEX=but(FIST,up=(.97,.14,.12),fore=(.03,.99,.1),hand=(-.06,.99,.06),palm=(-.2,0,.97),clav=12,peak=.34,sm=12,athletic={'in':8.5,'ul':.56,'hs':1.9},woman={'in':3,'ul':.70,'hs':1.75,'peak':.24})
SAL=but(FLAT,up=(.95,-.14,.18),fore=0,hand=0,palm=(-.05,-.15,-.98),clav=8,tip=(8,33),over=1.02,athletic={'in':3.5,'ul':.72,'hs':1.22},woman={'in':1,'hs':1.2})
EAR=but(FLAT,up=(.95,-.14,.18),fore=0,hand=(-.42,.90,.05),palm=(-.55,-.1,.82),clav=8,wrist=(20,52),over=1.02,curl=(14,16,12),splay=2,athletic={'in':3.5,'ul':.72,'hs':1.3},woman={'in':1,'hs':1.25})
HIPS=but(FLAT,up=(.60,-.78,-.12),fore=0,hand=(-.72,-.48,.50),palm=(-.40,.25,-.88),curl=(14,12,8),splay=3,zb=16,athletic={'wrist':(35,97),'hs':1.4},woman={'wrist':(26,98),'hs':1.25})
OVER=but(FLAT,up=(.10,-.95,.22),fore=(-.96,.18,.30),hand=(-.98,.12,.05),palm=(-.05,.05,-1),fwd=6,curl=(5,10,8),fl=1.12,zb=8,athletic={'fl':1.18,'hs':1.5},woman={'fl':1.0})
UND=but(FLAT,up=(.10,-.98,.10),fore=(-.97,.10,.05),hand=(-.95,.2,-.1),palm=(0,0,-1),fwd=6,fl=.62,hs=.8)
# a hand held up in front of the shoulder
UP=dict(up=(.22,-.97,.0),fore=0,over=1.02,zb=16,wrel=(3,70),athletic={'hs':1.75,'ul':.86},woman={'hs':1.6,'ul':.80})
FRONT=but(UP,hand=(-.04,1,.05),palm=(-.12,0,.99))
BACK=but(but(FIST,**UP),hand=(-.03,.66,.75),palm=(.05,.75,-.66))
POINT=but(but(FIST,**FRONT),curl=fingers(Index=OUT)); ROCK=but(but(FIST,**FRONT),curl=fingers(Index=OUT,Pinky=OUT)); PEACE=but(but(FIST,**FRONT),curl=fingers(Index=OUT,Middle=OUT),lean=dict(Index=-11,Middle=9))
WAVE=but(but(FLAT,**FRONT),splay=9,thumb=[(.55,-.75,.3),(.72,-.66,.15),(.85,-.5,.05)],fat=1.3)
# round something upright: the fingers' own side of the fist, one above the other
GRIP=but(but(FIST,**UP),hand=(-.62,.30,.72),palm=(-.70,.05,-.70),wrel=(5,72))
THUMB=but(GRIP,thumb=[(.45,-.85,.25),(.15,-1,.05),(.05,-1,0)])
LEAN=but(GRIP,hand=(-.70,.62,.35),palm=(-.45,-.05,-.88),wrel=(5,72))
HORN=but(GRIP,wrist=(27,75),hand=(-.72,.30,.62),athletic={'hs':1.75,'ul':.86},woman={'hs':1.6,'ul':.80,'wrist':(24,75)})
STRUM=but(FIST,up=(.30,-.90,.05),fore=0,hand=(-.95,-.05,.30),palm=(-.2,.1,-.97),wrist=(27,96),zb=16,over=1.1,athletic={'hs':1.6},woman={'hs':1.45})
PRAY=but(FLAT,up=(.42,-.85,.30),fore=0,hand=(.03,1,.12),palm=(-1,0,.12),wrist=(4.5,92),zb=20,over=1.05,athletic={'hs':1.7},woman={'hs':1.5,'wrist':(3.4,92)})
TURN=(but(DOWN,up=(.10,-.99,-.05)),DOWN)
POSE={'down':(DOWN,DOWN),'cross':(UND,OVER),'turned':TURN,'hips':(HIPS,HIPS),'guard':(BACK,BACK),'flex1':(FLEX,HIPS),'flex':(FLEX,FLEX),'pray':(PRAY,PRAY),'point':(POINT,DOWN),'fist':(BACK,DOWN),'rock':(ROCK,DOWN),
      'peace':(PEACE,DOWN),'wave':(WAVE,DOWN),'thumb':(THUMB,DOWN),'ear':(EAR,DOWN),'salute':(SAL,DOWN),'grip':(GRIP,DOWN),'lean':(LEAN,DOWN),'horn':(HORN,DOWN),'guitar':(LEAN,STRUM),'claw':(BACK,BACK)}

# CARD
W_,H_,EX,CX,CHIN,Q=96,128,10,48,57,10   # the card, the columns past its right edge, its middle, the chin's row, and how many samples across a pixel
# THE BODY TYPES (the ring's thirteen, in bodies3d.bin's order), in card pixels. wide: half the trunk's width at the chest, waist, hips and thighs; joint: how far out the
# shoulder joint sits; arm: how thick the arms are (1: athletic man, fit woman); ln: how long; hand: how big
_M=[(0,10),(.3,9.8),(.6,9.4),(.9,8.3),(1.05,8.1),(1.3,8.6),(1.6,7.4),(1.95,5.6)]; _F=[(0,8),(.3,7.7),(.6,7.4),(.9,6.5),(1.05,6.4),(1.3,6.9),(1.6,5.9),(1.95,4.6)]
def _b(wide,joint,arm,ln=.76,hand=1,nk=1.1): return dict(wide=wide,joint=joint,arm=arm,ln=ln,hand=hand,nk=nk)
B2=dict(lean=_b((19,19,20.5,22),26.5,.80,.77,.92,1),athletic=_b((23,24,25.5,26),31,1),big=_b((26,28.5,29,29),32.3,1.08,.76,1.05,1.3),
        woman=_b((16.5,17,19.5,20),22.5,1),strongwoman=_b((17,17,20,20.5),25,1.16,.76,1.06,1.2),bigwoman=_b((22,23,25,25),28,1.24,.75,1.08,1.25),
        giant=_b((29,26.5,27.5,28.5),34.3,1.2,.80,1.2,1.4),stocky=_b((27,28.5,28.5,28),31.2,1.14,.70,1.05,1.4),round=_b((25,33,34,32),30.5,1.02,.72,1,1.25),skinny=_b((15,14,16,17.5),22,.60,.78,.85,.85),
        amazon=_b((20,19,22,23),28.5,1.32,.79,1.16,1.2),roundwoman=_b((21,27,30,29.5),25.5,1.12,.72,1,1.15),slimwoman=_b((13.5,13,16.5,17),20,.84,.78,.92,.95))
for _n,_c in B2.items():
    _f='woman' in _n or _n=='amazon'; _c.update(F=_f,px=11.9 if _f else 10.7,neck=5.5 if _f else 6.95,hs=1.5 if _f else 1.75,smooth=2,rad=[(x,y*_c['arm']) for x,y in(_F if _f else _M)])
    _c['E']=np.interp(np.arange(128),(78,95,112,124),_c['wide']); _c['cx']=float(_c['wide'][0])
ARMV={s:CUM[s+'Arm'] for s in('Left','Right')}
BODY=F0[G0=='body']; HEAD=CUM['Head']>.6; FB=BODY[~HEAD[BODY].all(1)]
def field(w,n=6): return smooth(np.repeat(w[:,None],3,1),BODY,np.ones(len(w)),n,.5)[:,0]
SOFT={s:field(ARMV[s]) for s in ARMV}
FORE={s:CUM[s+'ForeArm'] for s in ARMV}
@lru_cache(None)
def fit(name):
    C=B2[name]; V,J,T=build(name,dict(bulk=dict(arm=1.25,fore=1.2,shoulder=1.15,thigh=1,waist=1,neck=1.15,chest=1.05))); px=C['px']; V=V.copy(); J=J.copy(); T=T.copy()
    # arms: an even taper from shoulder to wrist, keeping the muscles' own bumps
    for s in('Left','Right'):
        a,b,c=J[BI[s+'Arm']],J[BI[s+'ForeArm']],J[BI[s+'Hand']]; ca=ARMV[s]; cf=FORE[s]; ch=CUM[s+'Hand']; new=V.copy()
        for p,q,w,o in((a,b,ca*(1-cf),0),(b,c,cf*(1-ch),1)):
            d=N(q-p); L_=np.linalg.norm(q-p); al=(V-p)@d/L_; r=(V-p)-((V-p)@d)[:,None]*d; R=np.linalg.norm(r,axis=1); m=w>.6; xs=np.linspace(0,1,9); have=np.array([np.median(R[m&(np.abs(al-x)<.1)]) if (m&(np.abs(al-x)<.1)).any() else np.nan for x in xs]); ok=~np.isnan(have)
            k=np.interp(o+np.clip(al,0,1),*zip(*C['rad']))/px/np.interp(np.clip(al,0,1),xs[ok],have[ok]); k=1+(k-1)*(ss(-.15,.35,al) if o==0 else 1); new+=r*((k-1)*w)[:,None]
        V=new
    # trunk: as wide as the card's, row by row; the shoulders go out with it
    E=C['E']; row=CHIN+(C['neck']-V[:,1])*px; arms=ARMV['Left']+ARMV['Right']; used=np.zeros(len(V),bool); used[np.unique(BODY)]=1; used&=~HEAD; kj=C['joint']/px/J[BI['LeftArm'],0]
    ys=np.arange(76,127,3); K=[]
    for y in ys:
        m=used&(arms<.15)&(np.abs(row-y)<2.5); K.append(np.nanmean(E[y-1:min(128,y+2)])/px/np.abs(V[m,0]).max())
    K=np.array(K); K=np.convolve(np.pad(K,2,'edge'),np.ones(5)/5,'valid'); k=np.interp(row,np.r_[56,70,ys],np.r_[C['nk'],kj,K])
    for s,sx in(('Left',1),('Right',-1)):
        dx=(kj-1)*J[BI[s+'Arm'],0]; n=[BI[b] for b in B if b.startswith(s) and 'Leg' not in b and 'Foot' not in b and 'Toe' not in b and b!=s+'Shoulder']; J[n,0]+=dx; T[n,0]+=dx
    dxL=C['joint']/px-C['joint']/px/kj; wa=arms; V[:,0]=(V[:,0]*k)*(1-wa)+wa*(V[:,0]+np.sign(V[:,0])*dxL)
    return V,J,T,C
def suit(q,ps,C,s):
    """a pose fitted to the body: elbows stay on the card, hands reach the hips and the other arm"""
    if 'wrel' in q: q['wrist']=(min(C['joint']+q['wrel'][0],41-C['rad'][-1][1]),q['wrel'][1])
    U,L=(2.36,2.19) if C['F'] else (2.56,2.62); rE=C['rad'][3][1]; j=C['joint']
    if 'tip' in q or 'peak' in q or q.get('clav'):
        lim=45.5 if 'peak' in q else (54,48)[C['F']]; ul=q.get('ul',C['ln']); over=lambda u:j+u*U*C['px']*.95+rE-lim
        if over(ul)>9: ul=max(.46,ul-(over(ul)-9)/(U*C['px']*.95))
        q['ul']=ul; q['in']=max(0,over(ul))
    if q.get('hand',0)==HIP_H: q['wrist']=(np.interp(97,(78,95,112),C['wide'][:3])+(10 if C['F'] else 11.5),q['wrist'][1])
    if C['arm']>1.05: q['sm']=max(q.get('sm',0),16)
    if q.get('hand',0)==HIP_H: q['up']=(min(.60,(50.5-j-rE)/(q.get('ul',C['ln'])*U*C['px'])),)+q['up'][1:]
    if 'fwd' not in q and q.get('fl',9)<.7 and C['wide'][1]>C['wide'][0]+3: q['zb']=16; q['up']=(.27,)+q['up'][1:]; q['fore']=(.10,)+q['fore'][1:]
    if ps=='cross' and s=='Right': q['fl']=(j+3)/(L*C['px'])
HIP_H=HIPS['hand']
def aim(J,ar,C):
    """a hand that has to end at a place on the card (tip: x from the middle, row): the forearm and hand lie along the line from the elbow to it, coming towards us by as much as they're too long"""
    px=C['px']
    for s,sx in(('Left',1),('Right',-1)):
        A=ar[s]
        if 'tip' not in A and 'wrist' not in A: continue
        S,E,H,M=[J[BI[s+x]] for x in('Arm','ForeArm','Hand','HandMiddle1')]; c=J[BI[s+'Shoulder']]; S=c+rot([0,0,1],sx*A.get('clav',0))@(S-c); up=N(np.array(A['up'],float)); E1=np.array([S[0]*sx,S[1],S[2]])+up*np.linalg.norm(E-J[BI[s+'Arm']])*A['ul']; E1[0]-=A.get('in',0)/px
        q=A.get('tip') or A['wrist']; t=np.array([q[0]/px,C['neck']-(q[1]-CHIN)/px]); d=t-E1[:2]; hl=np.linalg.norm(M-H)*1.8*A['hs']*('tip' in A); L_=np.linalg.norm(H-E)*A['fl']+hl; D_=np.linalg.norm(d)
        if L_>D_*A.get('over',1.06): A['fl']*=(D_*A.get('over',1.06)-hl)/(L_-hl); L_=D_*A.get('over',1.06)
        z=np.sqrt(max(L_**2-D_**2,0)); f=N([d[0],d[1],z]); A['fore']=f; A['hand']=f if 'tip' in A else A['hand']
        if D_>L_: A['fl']*=(D_-hl)/(L_-hl)
YAW=dict(turned=-28)
def render(name,ps):
    V,J,T,C=fit(name); J=J.copy(); REST[name]=V; px=C['px']; ar={}
    for s,q in zip(('Left','Right'),POSE[ps]): q=dict(q); q.update(q.get('woman' if C['F'] else 'athletic',{})); suit(q,ps,C,s);  q.setdefault('ul',C['ln']); q.setdefault('fl',C['ln']); q.setdefault('hs',C['hs']); q['hs']*=C['hand']; ar[s]=q
    aim(J,ar,C); V_=V; V=pose(V,J,T,ar,None)
    for s in('Left','Right'):
        e,h=J[BI[s+'ForeArm']],J[BI[s+'Hand']]; V[:,2]+=ar[s].get('zb',0)/px*np.maximum(CUM[s+'Hand'],FORE[s]*np.clip((V_-e)@N(h-e)/np.linalg.norm(h-e),0,1))
    for s,sx in(('Left',1),('Right',-1)):
        if ar[s].get('in'): V[:,0]-=sx*ar[s]['in']/px*SOFT[s]
        V[:,1]+=ar[s].get('lift',0)/px*SOFT[s]
    jo=np.zeros(len(V))
    for s in('Left','Right'): c=ARMV[s]; f=FORE[s]; jo+=np.exp(-((SOFT[s]-.5)/.4)**2)
    V=smooth(V,BODY,np.clip(jo,0,1)*(1-CUM['LeftHand'])*(1-CUM['RightHand']),max(a.get('sm',0) for a in ar.values()) or C['smooth']*4,.5)
    if ps in YAW: V=V@rot([0,1,0],YAW[ps]).T
    n=rnorm(V,BODY); P=np.stack([(CX+V[:,0]*px)*Q,(CHIN+(C['neck']-V[:,1])*px)*Q,V[:,2]*px*Q],1)
    part=np.stack([ARMV['Left'],ARMV['Right'],FORE['Left']+FORE['Right'],CUM['LeftHand']+CUM['RightHand'],CUM['Neck']],1)
    # how far down the arm: 0 to 1 is the upper arm, 1 to 2 the forearm
    al=np.zeros((len(V),1))
    for s in('Left','Right'):
        a,b,c=[J[BI[s+x]] for x in('Arm','ForeArm','Hand')]; f=FORE[s]>.5; V1=REST[name]
        u=np.where(f,1+np.maximum((V1-b)@N(c-b)/np.linalg.norm(c-b),0),np.minimum((V1-a)@N(b-a)/np.linalg.norm(b-a),1)); al[:,0]=np.where(ARMV[s]>.1,u,al[:,0])
    z,m,o,fi=raster(P,FB,(W_+EX)*Q,H_*Q,np.hstack([n,part,al,REST[name][:,:1]*px/C['cx']])); return z/Q,m,o,C
REST={}
_y,_x=np.mgrid[-9:10,-9:10]; DISC=_x**2+_y**2<=81
LIGHT=np.array([-.5,.42,.74])
def level(v): return np.where(v>.675,4,np.where(v>.51,3.5,np.where(v>-.02,3,2)))
def reduce_(z,m,o,C):
    """to the card's pixels: what each one is, its light, and where a line runs"""
    w,h=W_+EX,H_; f=lambda a:a.reshape(h,Q,w,Q).transpose(0,2,1,3).reshape(h,w,Q*Q)
    L_,R_=o[...,3],o[...,4]; cls=np.where(~m,0,np.where(L_>.5,2,np.where(R_>.5,3,1))); hand=(o[...,6]>.5)&m
    # between fingers: where the surface drops well below what's around it
    gap=np.zeros_like(hand)
    for side in(L_>.5,R_>.5):
        ys,xs=np.nonzero(hand&side)
        if not len(ys): continue
        c=np.s_[max(ys.min()-20,0):ys.max()+21,max(xs.min()-20,0):xs.max()+21]; H=(hand&side)[c]; Z=z[c]; far=maximum_filter(np.where(H,Z,-99),31)-6
        gap[c]|=H&(grey_closing(np.where(H,Z,np.where(m[c],np.minimum(Z,far),far)),footprint=DISC)-Z>tuning['gap'])
    c=f(cls); k=np.stack([(c==i).sum(2) for i in range(4)],2)/(Q*Q); C1=np.where(k[...,0]>.5,0,k[...,1:].argmax(2)+1)
    same=c==C1[...,None]; cnt=np.maximum(same.sum(2),1); av=lambda a:(f(a)*same).sum(2)/cnt
    N3=np.stack([av(o[...,i]) for i in range(3)],2); N3/=np.maximum(np.linalg.norm(N3,axis=2,keepdims=True),1e-9); v=N3@LIGHT
    ha_=av(o[...,6]); v=np.where(ha_>.5,v*.7+.30*.72,v)
    fo,ha,ne,alo,zav=av(o[...,5]),av(o[...,6]),av(o[...,7]),av(o[...,8]),av(z*m); ga=av(gap.astype(float))
    pa=np.where(C1==0,0,np.where(C1==1,np.where(ne>.5,2,1),np.where(ha>.5,5,np.where(fo>.5,4,3)))); lf=np.where(C1==2,1,np.where(C1==3,0,(np.arange(w)>=CX)[None])) ; lv=level(v)
    lv=np.where((C1>1)&(v>.80)&(pa!=5),4.5,lv); lv=np.where((pa==5)&(v>.745),4.5,lv)
    ln=np.zeros((h,w),int); id_=np.where(C1==0,0,np.where(C1==1,1,C1*10+(pa>3)))
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
        z2=np.roll(zav,(-dy,-dx),(0,1)); i2=np.roll(id_,(-dy,-dx),(0,1)); ln|=(C1>1)&(i2>0)&(i2!=id_)&(zav-z2>np.where(i2//10==id_//10,5,tuning['edge']))
        sh=(i2>0)&(i2!=id_)&(id_>0)&(z2-zav>np.where(i2//10==id_//10,5,tuning['edge'])); lv=np.where(sh&(dx!=0)|sh&(dy==-1),np.minimum(lv,2),lv)
    nb=sum(np.roll(ln,(i,j),(0,1)) for i in(-1,0,1) for j in(-1,0,1)); ln=np.where(nb<4,0,ln)
    kn=(pa==5)&(ga>tuning['k']); near=sum(np.roll(kn,(i,j),(0,1)).astype(int) for i in(-1,0,1) for j in(-1,0,1)); lone=kn&(near<3); kn&=~lone; ga=np.where(lone,0,ga); lv=np.where(kn,1,np.where((pa==5)&(ga>tuning['k']*.5),np.minimum(lv,3),lv))
    a=np.where(pa>2,np.where(lf==1,.1,-.1)+N3[...,0]*1.35*np.where(lf==1,-1,1)*-1,np.clip(av(o[...,9]),-1.5,1.5)); b=np.where(pa==3,np.clip(alo,-.1,1),np.where(pa==4,np.clip(alo-1,0,.99),1.))
    # the neck runs up behind the jaw, and the legs part
    x=np.abs(np.arange(w)+.5-CX); nw=min((np.nonzero((pa[y]>0)&(x<16))[0].size/2 for y in(58,59)),default=9); up=(np.arange(h)[:,None]<CHIN+2)&(np.arange(h)[:,None]>40)&(x<min(nw,11)); pa=np.where(up,2,np.where((np.arange(h)[:,None]<CHIN-3)&(pa<3),0,pa))
    lv=np.where(up,np.where(np.arange(w)<CX,4,3),lv); ln=np.where(up,0,ln); pa=np.where((np.arange(h)[:,None]>123)&(x<(np.arange(h)[:,None]-123)*.8)&(pa==1),0,pa)
    return dict(pa=pa,lf=np.broadcast_to(lf,pa.shape).astype(int),lv=lv,ln=ln,a=a,b=b)
tuning=dict(gap=.22,edge=2.2,k=.34)
def one(a):
    n,p=a; z,m,o,C=render(n,p); d=reduce_(z,m,o,C); on=d['pa']>0; t=d['pa']<3
    R=d['pa']|d['lf']<<3|np.round(d['lv']*2).astype(int)<<4; a_=np.where(t&(p not in YAW),0,d['a']); G=d['ln']<<7|np.clip(np.round((a_/1.6+1)*63),0,126).astype(int); b_=np.where(t,0,np.clip(np.round((d['b']+.1)*230),0,255)).astype(int)
    return np.where(on[...,None],np.stack([R,G,b_],2),0).astype('uint8')
if __name__=='__main__':
    from multiprocessing import Pool
    out=ROOT_/'bodies.webp'; want=set(sys.argv[2].split(',')) if len(sys.argv)>2 else set(B2); only=sys.argv[3].split(',') if len(sys.argv)>3 else POSE; jobs=[(n,p) for n in B2 if n in want for p in only]; w,h=W_+EX,H_
    sheet=np.array(Image.open(out).convert('RGB')) if len(sys.argv)>2 else np.zeros((h*len(B2),w*len(POSE),3),'uint8')
    with Pool() as pl:
        for (n,p),q in zip(jobs,pl.imap(one,jobs,3)): y,x=list(B2).index(n)*h,list(POSE).index(p)*w; sheet[y:y+h,x:x+w]=q
    Image.fromarray(sheet).save(out,lossless=True,quality=100,method=6); print(len(jobs),'maps;',out.stat().st_size//1024,'KB; poses:',' '.join(POSE),'; bodies:',' '.join(B2))
