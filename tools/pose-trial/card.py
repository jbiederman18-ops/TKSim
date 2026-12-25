"""One pose -> one 96x128 map (plus 10 columns to the right, for an elbow past the edge), written as json for the trial copy of models.js"""
import sys, json; ARGV=list(sys.argv); from body import *; import body as BM, poses; from PIL import Image
from scipy.ndimage import maximum_filter, minimum_filter, grey_closing, gaussian_filter
W_,H_,EX,CX,CHIN,Q=96,128,10,48,57,10
BM.DEBUG=0
maps_=np.array(Image.open(REPO+'/bodies.webp').convert('RGBA'))
def profile(bi):
    r=maps_[bi*2*128:(bi*2+1)*128,:96,0]; pa=r&7; E=np.full(128,np.nan)
    for y in range(50,128):
        t=[x for x in range(48,96) if pa[y,x] in(1,2)]
        if t: E[y]=max(t)-47
    return E
# THE BODY TYPES (the ring's thirteen, bout.js SHAPES), in card pixels. wide: half the trunk's width at the chest, waist, hips and thighs; joint: how far out the
# shoulder joint sits; arm: how thick the arms are (1: athletic man, fit woman); ln: how long; hand: how big
_M=[(0,10),(.3,9.8),(.6,9.4),(.9,8.3),(1.05,8.1),(1.3,8.6),(1.6,7.4),(1.95,5.6)]; _F=[(0,8),(.3,7.7),(.6,7.4),(.9,6.5),(1.05,6.4),(1.3,6.9),(1.6,5.9),(1.95,4.6)]
def _b(wide,joint,arm,ln=.76,hand=1): return dict(wide=wide,joint=joint,arm=arm,ln=ln,hand=hand)
B2=dict(athletic=_b(None,31,1),lean=_b((19,19,20.5,22),26.5,.80,.77,.92),big=_b((26,28,28.5,29),32.3,1.08,.76,1.05),giant=_b((28,26,27,28),33.6,1.14,.78,1.15),stocky=_b((27,28.5,28.5,28),31.2,1.14,.70,1.05),
        round=_b((25,33,34,32),30.5,1.02,.72,1),skinny=_b((15,14,16,17.5),22,.60,.78,.85),
        woman=_b(None,22.5,1),strongwoman=_b((17,17,20,20.5),25,1.16,.76,1.06),bigwoman=_b((22,23,25,25),28,1.24,.75,1.08),amazon=_b((20,19,22,23),28.5,1.32,.79,1.16),roundwoman=_b((21,27,30,29.5),25.5,1.12,.72,1),slimwoman=_b((13.5,13,16.5,17),20,.84,.78,.92))
for _n,_c in B2.items():
    _f='woman' in _n or _n=='amazon'; _c.update(F=_f,px=11.9 if _f else 10.7,neck=5.5 if _f else 6.95,hs=1.5 if _f else 1.75,smooth=2,rad=[(x,y*_c['arm']) for x,y in(_F if _f else _M)])
    _c['E']=profile(3 if _f else 1) if _c['wide'] is None else np.interp(np.arange(128),(78,95,112,124),_c['wide']); _c['cx']=float(np.nanmax(_c['E'][78:100]))
ARMV={s:CUM[s+'Arm'] for s in('Left','Right')}
BODY=F0[G0=='body']; HEAD=CUM['Head']>.6; FB=BODY[~HEAD[BODY].all(1)]
def field(w,n=6): return smooth(np.repeat(w[:,None],3,1),BODY,np.ones(len(w)),n,.5)[:,0]
SOFT={s:field(ARMV[s]) for s in ARMV}
FORE={s:CUM[s+'ForeArm'] for s in ARMV}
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
    K=np.array(K); K=np.convolve(np.pad(K,2,'edge'),np.ones(5)/5,'valid'); k=np.interp(row,np.r_[56,70,ys],np.r_[1.1,kj,K])
    if BM.DEBUG: print(name,'trunk widths x',K.round(2),'shoulder',round(kj,2))
    for s,sx in(('Left',1),('Right',-1)):
        dx=(kj-1)*J[BI[s+'Arm'],0]; n=[BI[b] for b in B if b.startswith(s) and 'Leg' not in b and 'Foot' not in b and 'Toe' not in b and b!=s+'Shoulder']; J[n,0]+=dx; T[n,0]+=dx
    dxL=C['joint']/px-C['joint']/px/kj; wa=arms; V[:,0]=(V[:,0]*k)*(1-wa)+wa*(V[:,0]+np.sign(V[:,0])*dxL)
    return V,J,T,C
def suit(q,ps,C,s):
    """a pose fitted to the body: elbows stay on the card, hands reach the hips and the other arm"""
    if name_ref(C): return
    U,L=(2.36,2.19) if C['F'] else (2.56,2.62); rE=C['rad'][3][1]; j=C['joint']
    if 'tip' in q or 'peak' in q:
        lim=(54,48)[C['F']] if 'tip' in q else 45.5; ul=q.get('ul',C['ln']); over=lambda u:j+u*U*C['px']*.95+rE-lim
        if over(ul)>9: ul=max(.46,ul-(over(ul)-9)/(U*C['px']*.95))
        q['ul']=ul; q['in']=max(0,over(ul))
    if 'wrist' in q: q['wrist']=(np.interp(97,(78,95,112),C['wide'][:3])+(10 if C['F'] else 11.5),q['wrist'][1])
    if C['arm']>1.05: q['sm']=max(q.get('sm',0),16)
    if ps=='hips': q['up']=(min(.60,(50.5-j-rE)/(q.get('ul',C['ln'])*U*C['px'])),)+q['up'][1:]
    if q.get('fl',9)<.7 and C['wide'][1]>C['wide'][0]+3: q['zb']=16; q['up']=(.27,)+q['up'][1:]; q['fore']=(.10,)+q['fore'][1:]
    if ps=='crossed' and s=='Right': q['fl']=(j+3)/(L*C['px'])
def name_ref(C): return C['wide'] is None
def aim(J,ar,C):
    """a hand that has to end at a place on the card (tip: x from the middle, row): the forearm and hand lie along the line from the elbow to it, coming towards us by as much as they're too long"""
    px=C['px']
    for s,sx in(('Left',1),('Right',-1)):
        A=ar[s]
        if 'tip' not in A and 'wrist' not in A: continue
        S,E,H,M=[J[BI[s+x]] for x in('Arm','ForeArm','Hand','HandMiddle1')]; c=J[BI[s+'Shoulder']]; S=c+rot([0,0,1],sx*A.get('clav',0))@(S-c); up=N(np.array(A['up'],float)); E1=np.array([S[0]*sx,S[1],S[2]])+up*np.linalg.norm(E-J[BI[s+'Arm']])*A['ul']; E1[0]-=A.get('in',0)/px
        q=A.get('tip') or A['wrist']; t=np.array([q[0]/px,C['neck']-(q[1]-CHIN)/px]); d=t-E1[:2]; hl=np.linalg.norm(M-H)*1.8*A['hs']*('tip' in A); L_=np.linalg.norm(H-E)*A['fl']+hl; D_=np.linalg.norm(d)
        if BM.DEBUG: print('elbow px',E1[0]*px,'reach',D_*px,'have',L_*px,'hand',hl*px)
        if L_>D_*A.get('over',1.06): A['fl']*=(D_*A.get('over',1.06)-hl)/(L_-hl); L_=D_*A.get('over',1.06)
        z=np.sqrt(max(L_**2-D_**2,0)); f=N([d[0],d[1],z]); A['fore']=f; A['hand']=f if 'tip' in A else A['hand']
        if D_>L_: A['fl']*=(D_-hl)/(L_-hl)
def render(name,ps,tw={}):
    V,J,T,C=fit(name); REST[name]=V; px=C['px']; ar={}
    for s,q in zip(('Left','Right'),poses.POSE[ps]): q=dict(q); q.update(q.get('woman' if C['F'] else 'athletic',{})); suit(q,ps,C,s);  q.setdefault('ul',C['ln']); q.setdefault('fl',C['ln']); q.setdefault('hs',C['hs']); q['hs']*=C['hand']; ar[s]=q
    aim(J,ar,C); V_=V; V=pose(V,J,T,ar,None)
    for s in('Left','Right'):
        e,h=J[BI[s+'ForeArm']],J[BI[s+'Hand']]; V[:,2]+=ar[s].get('zb',0)/px*np.maximum(CUM[s+'Hand'],FORE[s]*np.clip((V_-e)@N(h-e)/np.linalg.norm(h-e),0,1))
    for s,sx in(('Left',1),('Right',-1)):
        if ar[s].get('in'): V[:,0]-=sx*ar[s]['in']/px*SOFT[s]
        V[:,1]+=ar[s].get('lift',0)/px*SOFT[s]
    jo=np.zeros(len(V))
    for s in('Left','Right'): c=ARMV[s]; f=FORE[s]; jo+=np.exp(-((SOFT[s]-.5)/.4)**2)
    V=smooth(V,BODY,np.clip(jo,0,1)*(1-CUM['LeftHand'])*(1-CUM['RightHand']),max(a.get('sm',0) for a in ar.values()) or C['smooth']*4,.5)
    n=rnorm(V,BODY); P=np.stack([(CX+V[:,0]*px)*Q,(CHIN+(C['neck']-V[:,1])*px)*Q,V[:,2]*px*Q],1)
    part=np.stack([ARMV['Left'],ARMV['Right'],FORE['Left']+FORE['Right'],CUM['LeftHand']+CUM['RightHand'],CUM['Neck']],1)
    # how far along each half of the arm
    al=np.zeros((len(V),1))
    for s in('Left','Right'):
        a,b,c=[J[BI[s+x]] for x in('Arm','ForeArm','Hand')]; f=FORE[s]>.5; V1=REST[name]
        u=np.where(f,(V1-b)@N(c-b)/np.linalg.norm(c-b),(V1-a)@N(b-a)/np.linalg.norm(b-a)); al[:,0]=np.where(ARMV[s]>.1,u,al[:,0])
    z,m,o,fi=raster(P,FB,(W_+EX)*Q,H_*Q,np.hstack([n,part,al])); return z/Q,m,o,C
REST={}
_y,_x=np.mgrid[-9:10,-9:10]; DISC=_x**2+_y**2<=81
LIGHT=np.array([-.5,.42,.74])
def level(v): return np.where(v>.675,4,np.where(v>.51,3.5,np.where(v>-.02,3,2)))
def reduce_(z,m,o,C):
    """to the card's pixels: what each one is, its light, and where a line runs"""
    w,h=W_+EX,H_; f=lambda a:a.reshape(h,Q,w,Q).transpose(0,2,1,3).reshape(h,w,Q*Q)
    L_,R_=o[...,3],o[...,4]; cls=np.where(~m,0,np.where(L_>.5,2,np.where(R_>.5,3,1))); hand=(o[...,6]>.5)&m
    # between fingers: where the surface drops well below what's around it
    zz=np.where(hand,z,-99); hz=grey_closing(np.where(hand,z,np.where(m,np.minimum(z,maximum_filter(zz,31)-6),maximum_filter(zz,31)-6)),footprint=DISC); gap=hand&(hz-z>tuning['gap']); nzv=o[...,:3]@LIGHT
    c=f(cls); k=np.stack([(c==i).sum(2) for i in range(4)],2)/(Q*Q); C1=np.where(k[...,0]>.5,0,k[...,1:].argmax(2)+1)
    same=c==C1[...,None]; cnt=np.maximum(same.sum(2),1); av=lambda a:(f(a)*same).sum(2)/cnt
    N3=np.stack([av(o[...,i]) for i in range(3)],2); N3/=np.maximum(np.linalg.norm(N3,axis=2,keepdims=True),1e-9); v=N3@LIGHT
    ha_=av(o[...,6]); v=v-.02*(ha_>.5)
    fo,ha,ne,alo,zav=av(o[...,5]),av(o[...,6]),av(o[...,7]),av(o[...,8]),av(z*m); ga=av(gap.astype(float))
    pa=np.where(C1==0,0,np.where(C1==1,np.where(ne>.5,2,1),np.where(ha>.5,5,np.where(fo>.5,4,3)))); lf=np.where(C1==2,1,np.where(C1==3,0,(np.arange(w)>=CX)[None])) ; lv=level(v)
    lv=np.where((C1>1)&(v>.80)&(pa!=5),4.5,lv); lv=np.where((pa==5)&(v>.76),5,lv); lv=np.where((pa==5)&(v>.70)&(v<=.76),4.5,lv)
    ln=np.zeros((h,w),int); id_=np.where(C1==0,0,np.where(C1==1,1,C1*10+(pa>3)))
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
        z2=np.roll(zav,(-dy,-dx),(0,1)); i2=np.roll(id_,(-dy,-dx),(0,1)); ln|=(C1>1)&(i2>0)&(i2!=id_)&(zav-z2>np.where(i2//10==id_//10,5,tuning['edge']))
        sh=(i2>0)&(i2!=id_)&(id_>0)&(z2-zav>np.where(i2//10==id_//10,5,tuning['edge'])); lv=np.where(sh&(dx!=0)|sh&(dy==-1),np.minimum(lv,2),lv)
    nb=sum(np.roll(ln,(i,j),(0,1)) for i in(-1,0,1) for j in(-1,0,1)); ln=np.where(nb<4,np.where(nb<3,0,ln),ln)
    kn=(pa==5)&(ga>tuning['k']); near=sum(np.roll(kn,(i,j),(0,1)).astype(int) for i in(-1,0,1) for j in(-1,0,1)); lone=kn&(near<3); kn&=~lone; ga=np.where(lone,0,ga); lv=np.where(kn,1,np.where((pa==5)&(ga>tuning['k']*.5),np.minimum(lv,3),lv))
    a=np.where(pa>2,np.where(lf==1,.1,-.1)+N3[...,0]*1.35*np.where(lf==1,-1,1)*-1,0); b=np.where(pa==3,np.clip(alo,-.1,1),np.where(pa==4,np.clip(alo,0,.99),1.))
    return dict(pa=pa,lf=lf.astype(int),lv=lv,ln=ln,a=a,b=b,nx=N3[...,0],ny=-N3[...,1])
tuning=dict(gap=.22,edge=2.2,k=.34)
def one(a):
    n,p=a; z,m,o,C=render(n,p); d=reduce_(z,m,o,C); v=o[...,:3]@LIGHT; im=np.full(m.shape+(3,),110.); im[m]=np.clip(v[m,None]*.8+.25,0,1)*np.array([230,180,150])
    return dict({k:np.round(v,3).ravel().tolist() for k,v in d.items()},w=W_+EX,torso=1,cx=B2[n]['cx']),im[::2,::2].astype('uint8')
if __name__=='__main__':
    from multiprocessing import Pool
    L_=[(n,p) for n in B2 for p in poses.POSE if len(ARGV)<2 or n in ARGV[1].split(',')]
    with Pool(4) as pl: R_=pl.map(one,L_,len(poses.POSE))
    import os; D_=json.load(open('maps.json')) if len(ARGV)>1 and os.path.exists('maps.json') else {}
    D_.update({f'{n}_{p}':r[0] for (n,p),r in zip(L_,R_)}); json.dump(D_,open('maps.json','w')); k=len(poses.POSE)
    Image.fromarray(np.vstack([np.hstack([r[1] for r in R_[i:i+k]]) for i in range(0,len(R_),k)])).save('hi.png')
