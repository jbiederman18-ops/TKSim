#!/usr/bin/env python3
"""Builds bodies3d.bin: the thirteen 3D bodies bout.js poses, blends and scales and draws (the main event's finish in a Meatopia reveal).

    pip install numpy scipy fast-simplification && pip download anny --no-deps -d /tmp/anny && unzip /tmp/anny/anny-*.whl -d /tmp/anny/x
    python3 tools/bout-mesh.py /tmp/anny/x/anny/data/mpfb2

The body is MakeHuman's base mesh with its shape targets and skeleton (all CC0, as packed in the "anny" package). Each build is shaped
(BUILD), given the game's proportions (big hands, broad shoulders, legs a little short), then the cards' own arms, shoulders and
trunk (cards(), from B2), its hands given three shapes (HANDS: fist, open, grab) and feet smoothed into boots,
then cut down to a few thousand triangles. Every build shares the same triangles, weights and outfit coordinates; only where the points
sit differs, so the file holds one mesh and a set of points for each, and bout.js can mix any two (bodyOf). The head is left off: bout.js puts the card's own pixel head there."""
import gzip, json, struct, sys
from functools import lru_cache
from pathlib import Path
import numpy as np
import fast_simplification as fs
ROOT = Path(__file__).resolve().parent.parent
D = Path(sys.argv[1]); TRIS = 4000

def load():
    V, F, G, g = [], [], [], ''
    for l in open(D/'3dobjs/base.obj'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(a) for a in p[1:4]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f':
            q = [int(a.split('/')[0])-1 for a in p[1:]]
            F.append(q[:3]); G.append(g)
            if len(q) == 4: F.append([q[0], q[2], q[3]]); G.append(g)
    return np.array(V), np.array(F), np.array(G)
V0, F0, G0 = load()
@lru_cache(None)
def tgt(n):
    d = np.zeros_like(V0)
    for l in gzip.open(D/f'targets/{n}.target.gz', 'rt'):
        p = l.split()
        if len(p) == 4 and p[0] != '#': d[int(p[0])] = [float(a) for a in p[1:]]
    return d
rig = json.load(open(D/'rigs/standard/rig.mixamo.json'))['bones']; wt = json.load(open(D/'rigs/standard/weights.mixamo.json'))['weights']
sh = lambda n: n.replace('mixamorig:', '')
order = []
def add(b):
    if b in order: return
    if rig[b]['parent']: add(rig[b]['parent'])
    order.append(b)
for b in rig: add(b)
B = [sh(b) for b in order]; BI = {b: i for i, b in enumerate(B)}; PAR = [BI.get(sh(rig[b]['parent']), -1) for b in order]
W = np.zeros((len(V0), len(B)))
for b in order:
    for i, w in wt.get(b, []): W[i, BI[sh(b)]] = w
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
N = lambda v: np.asarray(v, float)/np.linalg.norm(v)
lerp3 = lambda k, v: {'min'+k: max(0, 1-2*v), 'average'+k: 1-abs(2*v-1), 'max'+k: max(0, 2*v-1)}
def rot(ax, deg):
    ax = N(ax); a = np.radians(deg); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])
    return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
AREA = dict(arm=('Arm',), fore=('ForeArm',), thigh=('UpLeg',), shin=('Leg',), neck=('Neck',), shoulder=('Shoulder',), chest=('Spine2', 'Spine1'), waist=('Spine',), hips=('Hips',))
def shape(fem, muscle, weight, cup=.5, bulk={}, gut=0, vee=0, seat=0):
    V = V0.copy(); g = 'female' if fem else 'male'; V += tgt(f'macrodetails/caucasian-{g}-young')
    for m, mw in lerp3('muscle', muscle).items():
        for w, ww in lerp3('weight', weight).items():
            k = mw*ww
            if k <= 0: continue
            V += k*tgt(f'macrodetails/universal-{g}-young-{m}-{w}'); V += k*tgt(f'macrodetails/proportions/{g}-young-{m}-{w}-idealproportions')
            if fem:
                for c, cw in lerp3('cup', cup).items():
                    if cw > 0 and c != 'averagecup' and (D/f'targets/breast/female-young-{m}-{w}-{c}-averagefirmness.target.gz').exists(): V += k*cw*tgt(f'breast/female-young-{m}-{w}-{c}-averagefirmness')
    for n, k in (('stomach/stomach-pregnant-incr', gut), ('torso/torso-vshape-incr', vee), ('buttocks/buttocks-volume-incr', seat)):
        if k: V += k*tgt(n)
    def at(e):
        if e['strategy'] == 'CUBE': return V[np.unique(F0[G0 == e['cube_name']])].mean(0)
        if e['strategy'] == 'VERTEX': return V[e['vertex_index']]
        return V[e['vertex_indices']].mean(0)
    J = np.array([at(rig[b]['head']) for b in order]); T = np.array([at(rig[b]['tail']) for b in order])
    for k, g_ in bulk.items():
        for b in AREA[k]:
            for sd in (('Left', 'Right') if b not in B else ('',)):
                i = BI[sd+b]; a = J[i]; d = N(T[i]-a); r = V-a; al = r@d; r = r-al[:, None]*d
                k = .45+.55*np.clip(al/np.linalg.norm(T[i]-a)/.45, 0, 1) if b == 'Arm' else 1+0*al  # an arm grows less where it meets the shoulder, so that stays round
                V += r*(g_-1)*k[:, None]*W[:, i:i+1]
    return V, J, T
# the hands a match needs: how far each finger joint bends, how far the fingers spread, and where the three joints of the thumb point (along the hand, across it, out of the palm)
HANDS = dict(fist=((70, 92, 56), 0, ((.80, .12, .55), (.62, .62, .55), (.10, 1, -.12))),
             open=((9, 13, 9), 8, ((.62, -.66, .35), (.78, -.55, .22), (.90, -.35, .10))),
             grab=((34, 48, 34), 5, ((.55, -.35, .75), (.60, .05, .80), (.62, .35, .70))))
def rest(V, J, T, sc, hand='fist'):
    """the proportions and the hands, worked into the resting body"""
    CURL, SPLAY, THUMB = HANDS[hand]
    n = len(B); R = [np.eye(3)]*n; X = np.zeros((n, 3)); S = np.ones((n, 3)); set_ = {}
    for s, sx in (('Left', 1), ('Right', -1)):
        h = BI[s+'Hand']; hd = N(J[BI[s+'HandMiddle1']]-J[h]); ac = J[BI[s+'HandPinky1']]-J[BI[s+'HandIndex1']]; pn = N(np.cross(hd, ac))*sx
        cv = sum(N(T[BI[s+'Hand'+q+'3']]-J[BI[s+'Hand'+q+'3']])-N(J[BI[s+'Hand'+q+'2']]-J[BI[s+'Hand'+q+'1']]) for q in ('Index', 'Middle', 'Ring', 'Pinky'))
        if pn@cv < 0: pn = -pn
        acr = N(ac-hd*(ac@hd))
        for fi, fg in enumerate(('Index', 'Middle', 'Ring', 'Pinky')):
            fd = N(J[BI[s+'Hand'+fg+'2']]-J[BI[s+'Hand'+fg+'1']]); ax = N(np.cross(fd, N(pn+acr*(1.5-fi)*.1))); acc = 0; sp = rot(pn, (fi-1.5)*SPLAY*np.sign(np.cross(hd, acr)@pn))
            for k, am in zip((1, 2, 3), CURL): acc += am; set_[f'{s}Hand{fg}{k}'] = sp@rot(ax, acc)
        td = [J[BI[s+'HandThumb2']]-J[BI[s+'HandThumb1']], J[BI[s+'HandThumb3']]-J[BI[s+'HandThumb2']], T[BI[s+'HandThumb3']]-J[BI[s+'HandThumb3']]]
        for k, (d0, g) in enumerate(zip(td, [q[0]*hd+q[1]*acr+q[2]*pn for q in THUMB])):
            ax = np.cross(N(d0), N(g)); l = np.linalg.norm(ax); set_[f'{s}HandThumb{k+1}'] = rot(ax, np.degrees(np.arctan2(l, N(d0)@N(g)))) if l > 1e-6 else np.eye(3)
    V = V.copy(); f0 = V.copy()
    for s in ('Left', 'Right'):
        for fg in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'):
            for k in (1, 2, 3):
                b = BI[f'{s}Hand{fg}{k}']; d = N(T[b]-J[b]); r = f0-J[b]; r = r-(r@d)[:, None]*d; V += r*(.38*W[:, b])[:, None]  # chunky fingers, as on the cards
    for i, b in enumerate(B):
        p = PAR[i]
        if p < 0: X[i] = J[i]
        else:
            fing = 'Hand' in b and not b.endswith('Hand'); R[i] = set_.get(b, R[p] if fing else np.eye(3)); S[i] = S[p] if fing else 1; X[i] = X[p]+R[p]@((J[i]-J[p])*S[p])
        if b in sc: S[i] = np.ones(3)*sc[b]
    out = np.zeros_like(V)
    for i in range(n): out += W[:, i:i+1]*(((V-J[i])*S[i])@R[i].T+X[i])
    return out, X
def PR(leg, hand, foot, chest, neck, th, hips=1):
    d = {'Neck': (neck, .92, neck), 'Spine2': chest, 'Spine1': (1+(chest[0]-1)*.6, chest[1], 1+(chest[2]-1)*.6), 'Spine': (1, chest[1], 1), 'Hips': (hips, 1, 1+(hips-1)*.6)}
    for q in ('Left', 'Right'): d.update({q+'UpLeg': (th, leg, th), q+'Leg': (1+(th-1)*.5, leg, 1+(th-1)*.5), q+'Foot': foot, q+'Hand': hand, q+'Shoulder': (chest[0], 1, 1)})
    return d
# the body types, in models.js's order (TYPES)
BUILD = [
 ('lean',        dict(fem=0, muscle=.72, weight=.34, bulk=dict(arm=1.85, fore=1.62, shoulder=1.2, thigh=.98, shin=1.04, neck=1.4, waist=1.04)), PR(.93, 1.32, 1.02, (1.06, 1.04, 1.02), 1.0, 1.0)),
 ('athletic',    dict(fem=0, muscle=1, weight=.52, vee=.8, bulk=dict(arm=2.15, fore=1.85, shoulder=1.42, chest=1.12, neck=1.45, thigh=1.18, shin=1.2, waist=1.12)), PR(.88, 1.40, 1.05, (1.34, 1.03, 1.2), 1.2, 1.08)),
 ('big',         dict(fem=0, muscle=1, weight=1, gut=.55, bulk=dict(arm=2.0, fore=1.85, shoulder=1.45, chest=1.24, neck=1.6, thigh=1.26, shin=1.32, waist=1.42)), PR(.84, 1.58, 1.16, (1.42, 1.05, 1.34), 1.5, 1.24, 1.16)),
 ('woman',       dict(fem=1, muscle=.68, weight=.42, bulk=dict(arm=2.0, fore=1.72, thigh=1.08, shin=1.12, shoulder=1.18, neck=1.35, waist=1.04)), PR(.90, 1.26, .98, (1.08, 1.02, 1.04), 1.0, 1.08, 1.05)),
 ('strongwoman', dict(fem=1, muscle=1, weight=.5, vee=.5, bulk=dict(arm=2.0, fore=1.8, thigh=1.22, shin=1.3, shoulder=1.4, chest=1.12, neck=1.45, waist=1.2)), PR(.88, 1.40, 1.02, (1.34, 1.02, 1.16), 1.2, 1.18)),
 ('bigwoman',    dict(fem=1, muscle=.85, weight=1, gut=.35, seat=.5, bulk=dict(arm=2.0, fore=1.75, thigh=1.22, shin=1.28, shoulder=1.3, chest=1.16, neck=1.45, waist=1.4)), PR(.85, 1.42, 1.04, (1.3, 1.03, 1.24), 1.25, 1.22, 1.14)),
 ('giant',       dict(fem=0, muscle=1, weight=.72, bulk=dict(arm=2.15, fore=1.92, shoulder=1.5, chest=1.2, neck=1.6, thigh=1.26, shin=1.34, waist=1.34)), PR(.93, 1.72, 1.24, (1.42, 1.10, 1.26), 1.5, 1.14, 1.06)),
 ('stocky',      dict(fem=0, muscle=1, weight=.8, gut=.25, bulk=dict(arm=2.05, fore=1.95, shoulder=1.6, chest=1.3, neck=1.65, thigh=1.2, shin=1.5, waist=1.6)), PR(.68, 1.6, 1.12, (1.6, .94, 1.4), 1.6, 1.34, 1.2)),
 ('round',       dict(fem=0, muscle=.45, weight=1, gut=1.5, seat=.6, bulk=dict(arm=1.95, fore=1.72, shoulder=1.25, chest=1.2, neck=1.55, thigh=1.3, shin=1.2, waist=1.65)), PR(.76, 1.42, 1.06, (1.22, 1.0, 1.32), 1.35, 1.18, 1.26)),
 ('skinny',      dict(fem=0, muscle=.4, weight=.12, bulk=dict(arm=1.6, fore=1.45, shoulder=1.08, thigh=.9, shin=.98, neck=1.35, waist=.92)), PR(.99, 1.26, 1.04, (.92, 1.05, .92), .9, .92, .94)),
 ('amazon',      dict(fem=1, muscle=1, weight=.62, vee=.4, bulk=dict(arm=2.1, fore=1.9, thigh=1.22, shin=1.36, shoulder=1.45, chest=1.16, neck=1.5, waist=1.3)), PR(.98, 1.52, 1.1, (1.42, 1.08, 1.2), 1.3, 1.18, 1.08)),
 ('roundwoman',  dict(fem=1, muscle=.4, weight=1, gut=1.25, seat=1, bulk=dict(arm=2.0, fore=1.68, thigh=1.22, shin=1.22, shoulder=1.15, chest=1.15, neck=1.4, waist=1.6)), PR(.77, 1.36, 1.0, (1.18, 1.0, 1.28), 1.15, 1.26, 1.28)),
 ('slimwoman',   dict(fem=1, muscle=.45, weight=.2, bulk=dict(arm=1.7, fore=1.52, thigh=1.0, shin=1.0, shoulder=1.08, neck=1.3, waist=.95)), PR(.99, 1.2, .96, (.98, 1.04, .98), .92, .96)),
]
# the bones the game poses, and which of the skeleton's bones each one carries
RB = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head']+[s+b for s in ('Left', 'Right') for b in ('Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot')]
def owner(b):
    for s in ('Left', 'Right'):
        if b.startswith(s+'Hand'): return s+'Hand'
        if b in (s+'ToeBase', s+'Toe_End', s+'Foot'): return s+'Foot'
    if b in RB: return b
    return 'Head'
RW = np.zeros((len(V0), len(RB)))
for i, b in enumerate(B): RW[:, RB.index(owner(b))] += W[:, i]
ri = RB.index
def smooth(V, F, m, n, k):
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); V = V.copy()
    for _ in range(n):
        a = np.zeros_like(V); c = np.zeros(len(V)); np.add.at(a, E[:, 0], V[E[:, 1]]); np.add.at(c, E[:, 0], 1); V += (a/np.maximum(c, 1)[:, None]-V)*(k*m)[:, None]
    return V
def normals(V, F):
    n = np.zeros_like(V); c = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])
    for k in range(3): np.add.at(n, F[:, k], c)
    return n/np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)

body = F0[G0 == 'body']; head = RW[:, ri('Head')] > .62; body = body[~head[body].all(1)]
foot = RW[:, ri('LeftFoot')]+RW[:, ri('RightFoot')]; shin = RW[:, ri('LeftLeg')]+RW[:, ri('RightLeg')]
# THE LINES the cards' bodies follow: the side runs from the ribs into the outside of the thigh without pinching at the waist (WAIST: how much of that line
# a build keeps there), the thigh is widest where it leaves the hip, and a big belly is round, not pointed
WAIST = dict(lean=.96, athletic=.93, big=1.12, woman=.90, strongwoman=.91, bigwoman=1.02, giant=.95, stocky=1.18, round=1.16, skinny=.95, amazon=.91, roundwoman=1.12, slimwoman=.89)
def lines(n, V, jt, gut):
    at = lambda b: jt[ri(b)]
    V = V.copy(); arms = sum(RW[:, ri(s+b)] for s in ('Left', 'Right') for b in ('Arm', 'ForeArm', 'Hand')); legs = [RW[:, ri(s+'UpLeg')] for s in ('Left', 'Right')]; used = np.zeros(len(V), bool); used[np.unique(body)] = 1
    tor = np.clip(1-arms-sum(legs)-RW[:, ri('Neck')]-RW[:, ri('Head')]-shin-foot, 0, 1)
    if gut > .3: V = smooth(V, body, tor*np.clip(V[:, 2]*2, 0, 1), int(38*gut), .5)
    hy, cy = at('Hips')[1], at('LeftArm')[1]-1.25; lw = lambda y, m, h=.28: np.abs(V[used & m & (np.abs(V[:, 1]-y) < h), 0]).max()
    chest = lw(cy, tor > .75); hip = lw(hy-.25, arms < .2); ys = np.linspace(hy-.4, cy, 24); have = np.array([lw(y, arms < .25) for y in ys]); t = np.clip((ys-hy)/(cy-hy), 0, 1)
    want = (hip+(chest-hip)*t)*(1-(1-WAIST[n])*np.sin(np.pi*np.clip(t*1.15, 0, 1))); k = np.convolve(np.pad(np.maximum(want/have, 1), 2, 'edge'), np.ones(5)/5, 'valid'); g = 1+(np.interp(V[:, 1], ys, k, 1, 1)-1)*tor
    V[:, 0] *= g; V[:, 2] = jt[0][2]+(V[:, 2]-jt[0][2])*(1+(g-1)*.45)
    for s, w in zip(('Left', 'Right'), legs):
        a, c = at(s+'UpLeg'), at(s+'Leg'); d = c-a; l = np.linalg.norm(d); d = d/l; q = V-a; al = np.clip(q@d/l, 0, 1); q = q-(q@d)[:, None]*d; V += q*((-.13*np.sin(np.pi*np.clip(al*1.25, 0, 1)))*w)[:, None]
    return V
# WHAT THE CARDS' BODIES MEASURE (tools/card-bodies.py), in card pixels. wide: half the trunk's width at the chest, waist, hips and thighs; joint: how far out the
# shoulder joint sits; arm: how thick the arms are (1: athletic man, fit woman); ln: how long; hand: how big
_M=[(0,10),(.3,9.8),(.6,9.4),(.9,8.3),(1.05,8.1),(1.3,8.6),(1.6,7.4),(1.95,5.6)]; _F=[(0,8),(.3,7.7),(.6,7.4),(.9,6.5),(1.05,6.4),(1.3,6.9),(1.6,5.9),(1.95,4.6)]
def _b(wide,joint,arm,ln=.76,hand=1,nk=1.1): return dict(wide=wide,joint=joint,arm=arm,ln=ln,hand=hand,nk=nk)
B2=dict(lean=_b((19,19,20.5,22),26.5,.80,.77,.92,1),athletic=_b((23,24,25.5,26),31,1),big=_b((26,28.5,29,29),32.3,1.08,.76,1.05,1.3),
        woman=_b((16.5,17,19.5,20),22.5,1),strongwoman=_b((17,17,20,20.5),25,1.16,.76,1.06,1.2),bigwoman=_b((22,23,25,25),28,1.24,.75,1.08,1.25),
        giant=_b((29,26.5,27.5,28.5),34.3,1.2,.80,1.2,1.4),stocky=_b((27,28.5,28.5,28),31.2,1.14,.70,1.05,1.4),round=_b((25,33,34,32),30.5,1.02,.72,1,1.25),skinny=_b((15,14,16,17.5),22,.60,.78,.85,.85),
        amazon=_b((20,19,22,23),28.5,1.32,.79,1.16,1.2),roundwoman=_b((21,27,30,29.5),25.5,1.12,.72,1,1.15),slimwoman=_b((13.5,13,16.5,17),20,.84,.78,.92,.95))
CARDPX = 51.5; RINGPX = 8.2  # the card's trunk from chin to belt; a ring unit in pixels (bout.js, PX)
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def cards(n, V, jt):
    """the card's body, at the ring's size: how thick the arms are all the way down, how far out the shoulders sit, how wide the trunk is"""
    c = B2[n]; fem = 'woman' in n or n == 'amazon'; at = lambda b: jt[ri(b)]; V = V.copy(); jt = jt.copy(); used = np.zeros(len(V), bool); used[np.unique(body)] = 1
    nk = at('Neck')[1]+.25; belt = at('Hips')[1]+.55; k0 = (nk-belt)*RINGPX/CARDPX; arms = {s: sum(RW[:, ri(s+b)] for b in ('Arm', 'ForeArm', 'Hand')) for s in ('Left', 'Right')}; both = arms['Left']+arms['Right']
    X, Y = zip(*(_F if fem else _M)); new = V.copy()
    for s in ('Left', 'Right'):
        for p, q, o in (('Arm', 'ForeArm', 0), ('ForeArm', 'Hand', 1)):
            p, w, q = at(s+p), RW[:, ri(s+p)], at(s+q); d = N(q-p); L = np.linalg.norm(q-p); al = (V-p)@d/L; r = (V-p)-((V-p)@d)[:, None]*d; R = np.linalg.norm(r, axis=1); xs = np.linspace(0, 1, 9)
            have = np.array([np.median(R[used & (w > .5) & (np.abs(al-x) < .1)]) if (used & (w > .5) & (np.abs(al-x) < .1)).any() else np.nan for x in xs]); ok = ~np.isnan(have)
            g = np.interp(o+np.clip(al, 0, 1), X, Y)*c['arm']*ARMK/RINGPX/np.interp(np.clip(al, 0, 1), xs[ok], have[ok]); g = 1+(g-1)*(ss(-.1, .4, al) if o == 0 else 1); new += r*((g-1)*w)[:, None]
    V = new
    # the trunk, row by row, full at the chest and half way at the belt, where the ring's legs take over; the shoulders go out with it
    rows = np.linspace(belt-.6, nk-1.1, 14); tor = np.clip(1-both-RW[:, ri('Neck')]-RW[:, ri('Head')], 0, 1); t = lambda y: np.clip((nk-y)/(nk-belt), 0, 1.1)
    want = np.interp(t(rows), (.40, .74, 1.07), c['wide'][:3])*k0/RINGPX; have = np.array([np.abs(V[used & (both < .15) & (np.abs(V[:, 1]-y) < .25), 0]).max() for y in rows]); g = 1+(want/have-1)*np.interp(t(rows), (.55, 1), (1, .5))
    g = np.clip(np.convolve(np.pad(g, 2, 'edge'), np.ones(5)/5, 'valid'), .88, 1.35); g = np.interp(V[:, 1], rows, g); leg = sum(RW[:, ri(s+b)] for s in ('Left', 'Right') for b in ('UpLeg', 'Leg', 'Foot'))
    ax = at('LeftArm')[0]; dx = np.clip(c['joint']*k0/RINGPX-ax, -.25, .55); m = 1+(g-1)*tor*(1-np.clip(leg*1.5, 0, 1))
    V[:, 0] = V[:, 0]*(1+(m-1)*(1-both))+np.sign(V[:, 0])*dx*both; V[:, 2] = jt[0][2]+(V[:, 2]-jt[0][2])*(1+(m-1)*.4)
    for s, sx in (('Left', 1), ('Right', -1)):
        for b in ('Arm', 'ForeArm', 'Hand'): jt[ri(s+b), 0] += sx*dx
    # where the arm meets the chest, one round shape
    seam = np.clip(1-np.abs(smooth(np.repeat(both[:, None], 3, 1), body, np.ones(len(V)), 4, .5)[:, 0]-.5)/.5, 0, 1); return smooth(V, body, seam, 5, .5), jt
ARMK = .88
def made(q):
    n, a, p = q; V0_, J, T = shape(**a); one = {}
    for h in HANDS:
        V, X = rest(V0_, J, T, p, h); jt = np.array([X[BI[b]] for b in RB])
        V = smooth(V, body, np.clip(foot*1.2, 0, 1), 10, .5); nm = normals(V, body); V += nm*(.13*np.clip(foot+shin*(V[:, 1:2][:, 0] < jt[ri('LeftLeg'), 1]-1.3), 0, 1))[:, None]
        V = lines(n, V, jt, a.get('gut', 0)); V, jt = cards(n, V, jt); lo = V[np.unique(body), 1].min(); V[:, 1] -= lo; jt[:, 1] -= lo
        for s in ('Left', 'Right'): V += (V-jt[ri(s+'Hand')])*(.14*RW[:, ri(s+'Hand')])[:, None]
        one[h] = V
    return n, one['fist'], jt, one
SH = []
from multiprocessing import get_context
with get_context('fork').Pool(4) as pl: SH = pl.map(made, BUILD, 1)
# cut down on the athletic body; every kept point is one of the original's, so the other builds follow
ids = np.unique(body); re = np.full(len(V0), -1); re[ids] = np.arange(len(ids)); base = SH[1][1][ids]
big = SH[1][3]['grab'].copy(); hw = {s: RW[:, ri(s+'Hand')] for s in ('Left', 'Right')}  # with the hands half closed and drawn large, so they keep their fingers
for s in hw: h = SH[1][2][ri(s+'Hand')]; big += (big-h)*(.45*hw[s])[:, None]
big = big[ids]
pts, tri = fs.simplify(big.astype(np.float32), re[body].astype(np.int32), target_count=TRIS, agg=4)
from scipy.spatial import cKDTree
near = cKDTree(big).query(pts)[1]; tri = near[tri]; tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
use = np.unique(tri); back = np.full(len(ids), -1); back[use] = np.arange(len(use)); tri = back[tri]; keep = ids[use]
w = RW[keep]; top = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, top, 1); tw /= tw.sum(1, keepdims=True); q = np.round(tw*255).astype(int); q[:, 0] += 255-q.sum(1)
# outfit coordinates: per triangle its part (1 trunk, 2 neck, 3 upper arm, 4 forearm, 5 hand, 6 thigh, 7 shin, 8 foot) and side; per corner how far round and how far down
_, V, J, _h = SH[1]; P = V[keep]
grp = {1: ['Hips', 'Spine', 'Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder'], 2: ['Neck', 'Head'], 3: ['LeftArm', 'RightArm'], 4: ['LeftForeArm', 'RightForeArm'], 5: ['LeftHand', 'RightHand'], 6: ['LeftUpLeg', 'RightUpLeg'], 7: ['LeftLeg', 'RightLeg'], 8: ['LeftFoot', 'RightFoot']}
gw = np.stack([w[:, [ri(b) for b in grp[k]]].sum(1) for k in range(1, 9)], 1); part = gw[tri].sum(1).argmax(1)+1
nk, hp = J[ri('Neck')], J[ri('Hips')]; belt = hp[1]+.55; arm_y = J[ri('LeftArm'), 1]-1.1
cw = np.abs(P[(np.abs(P[:, 1]-arm_y) < .35) & (gw.argmax(1) == 0), 0]).max(); nrm = normals(base, re[body])[back[use] if 0 else use]
FW = np.stack([np.zeros(len(V0))+.35]+[sum(W[:, BI[f'{s}Hand{q}{k}']] for s in ('Left', 'Right') for k in (1, 2, 3)) for q in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')], 1); FING = FW[keep].argmax(1)
side = (P[tri][:, :, 0].mean(1) > 0).astype(int); uv = np.zeros((len(tri), 3, 2)); bk = np.zeros(len(tri), int)
for t, f in enumerate(tri):
    p = P[f]; s = 'Left' if side[t] else 'Right'; k = part[t]
    if k == 5: uv[t] = FING[tri[t]].max(0)*40+8, 128  # which finger: bout.js draws a line between them
    elif k <= 2:
        uv[t, :, 0] = np.clip(p[:, 0]/cw, -1.27, 1.27)*100+128; uv[t, :, 1] = np.clip((nk[1]+.25-p[:, 1])/(nk[1]+.25-belt)*6.35, -1, 10)*20+20
        bk[t] = nrm[f][:, 2].mean() < -.05
    else:
        a, c = {3: ('Arm', 'ForeArm'), 4: ('ForeArm', 'Hand'), 5: ('ForeArm', 'Hand'), 6: ('UpLeg', 'Leg'), 7: ('Leg', 'Foot'), 8: ('Leg', 'Foot')}[k]; a, c = J[ri(s+a)], J[ri(s+c)]; d = c-a; L = np.linalg.norm(d); d /= L
        u = np.cross(d, [0, 0, 1.]); u = N(u); f_ = np.cross(u, d); r = p-a; al = r@d/L; r = r-(r@d)[:, None]*d; an = np.arctan2(r@u, r@f_); an = np.where(an-an[0] > np.pi, an-2*np.pi, np.where(an-an[0] < -np.pi, an+2*np.pi, an))
        uv[t, :, 0] = np.clip(an/np.pi*100+128, 0, 255); uv[t, :, 1] = np.clip(al*140+56, 0, 255)
uv = np.clip(np.round(uv), 0, 255).astype(np.uint8)
out = [struct.pack('<4sHHHH', b'BOD2', len(keep), len(tri), len(RB), len(SH))]
par = [RB.index(owner(B[PAR[BI[b]]])) if PAR[BI[b]] >= 0 else 255 for b in RB]
out += [bytes(par), top.astype(np.uint8).tobytes(), q.astype(np.uint8).tobytes(), tri.astype('<u2').tobytes(), (part+8*side+16*bk).astype(np.uint8).tobytes(), uv.tobytes()]
# the other hands: the points that move, and for each body where they go
mv = np.nonzero(np.max([np.abs(o[h]-o['fist'])[keep].max(1) for _, _, _, o in SH for h in ('open', 'grab')], 0) > 2e-3)[0]
out += [struct.pack('<HH', len(mv), 2), mv.astype('<u2').tobytes()]
for n, V, J, o in SH: out += [np.round(J*500).astype('<i2').tobytes(), np.round(V[keep]*500).astype('<i2').tobytes()]+[np.round((o[h]-V)[keep][mv]*500).astype('<i2').tobytes() for h in ('open', 'grab')]
# each block starts on an even byte
blob = b''
for o in out: blob += o+(b'\0' if len(o) % 2 else b'')
(ROOT/'bodies3d.bin').write_bytes(blob); print(len(keep), 'points,', len(mv), 'in the hands,', len(tri), 'triangles,', len(blob)//1024, 'KB; tall:', [(n, round(float(V[keep][:, 1].max()), 1), 'waist', round(float(np.ptp(V[keep][np.abs(V[keep][:, 1]-J[1][1]) < .5][:, 2])), 1)) for n, V, J, _ in SH])
