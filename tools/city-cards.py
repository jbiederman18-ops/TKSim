#!/usr/bin/env python3
"""Draws Meatopia's five home cities, one per style, in code: city-*.webp (96x128, the wrestlers' own grid, saved five times as
big), behind the cards, and cityw-*.webp (400x200), behind the show reveal's banners. The wrestler is the star, so a city stays quiet:
a few flat, close colours, no dithering and next to no detail.

On a card the head and shoulders cover the middle (x 28-68) and everything under y 62, and a raised hand or a prop often fills the
right. So the city's landmark stands on the left (x 4-28, y 8-60), something smaller on the right, and behind the head there is only
the glow: nothing may touch or grow out of a head. Buildings are darker than the sky behind them and lit on the side that faces the glow.
On a banner a wrestler stands at each end, so the landmark is in the middle and what's round it repeats on both sides.

python3 tools/city-cards.py [folder]   (needs Pillow; writes to the repo unless a folder is given)"""
import math, sys
from pathlib import Path
from PIL import Image, ImageDraw
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
rgb = lambda h: tuple(int(h[i:i+2], 16) for i in (1, 3, 5)) if isinstance(h, str) else h
mix = lambda a, b, t: tuple(round(x+(y-x)*t) for x, y in zip(rgb(a), rgb(b)))
#        the sky, from its darkest to the heart of the glow                                  far        far lit    near       near lit   ground     light
PAL = {
 'tech':  (['#12284a', '#17325a', '#1d3f6c', '#254e7e', '#306091', '#3e74a2', '#4d87b1'], '#23507c', '#68a0c4', '#1a3c62', '#5b92ba', '#122a46', '#ecc868'),
 'blood': (['#220e2c', '#321232', '#461638', '#5e1e3e', '#7a2c42', '#964046', '#ae544a'], '#561a34', '#8e3444', '#36101f', '#8a3040', '#220814', '#f4a850'),
 'flip':  (['#123c44', '#164a50', '#1b5a5a', '#226a64', '#2c7c6e', '#389078', '#46a282'], '#1a5a56', '#2f8070', '#0a2c32', '#3a947a', '#0a2a2a', '#c8dc78'),
 'chaos': (['#170b36', '#200f48', '#2c155e', '#3a1e76', '#4c2b8e', '#613ca2', '#764eb4'], '#34206c', '#6040a0', '#221048', '#5c3a9a', '#170a32', '#e898d8'),
 'beef':  (['#152848', '#1e3656', '#304860', '#4c5c64', '#6c7060', '#8c845a', '#a69656'], '#5a4a3e', '#a07c48', '#3e302c', '#8a6a42', '#281e1e', '#f4d47c')}

class Pic:
    def __init__(s, k, W, H, hz, cx, cy, r):
        s.sky, s.far, s.farl, s.near, s.nearl, s.gr, s.lit = PAL[k]; s.W, s.H, s.cx = W, H, cx; s.im = Image.new('RGB', (W, H)); s.d = ImageDraw.Draw(s.im)
        # one run of flat steps: lighter towards the horizon and towards the glow, so the two never cross in a patchwork
        px, n = s.im.load(), len(s.sky)
        for y in range(H):
            for x in range(W):
                q = math.hypot(x+.5-cx, (y+.5-cy)*1.08)/r; t = .3*min(1, y/hz)+.62*(1-min(1, q)**1.6); px[x, y] = rgb(s.sky[min(n-1, int(t*n))])
    def poly(s, p, c): s.d.polygon([(round(x), round(y)) for x, y in p], fill=rgb(c))
    def box(s, x, y, w, h, c): x, y = round(x), round(y); s.d.rectangle((x, y, x+max(1, round(w))-1, y+max(1, round(h))-1), fill=rgb(c))
    def side(s, x): return 1 if x <= s.cx else -1
    def block(s, x, y, w, h, c, l, e=2):
        """a wall whose left top corner is (x,y): lit along its top and down the edge that faces the glow"""
        s.box(x, y, w, h, c); s.box(x+w-e if s.side(x+w/2) > 0 else x, y, e, h, l); s.box(x, y, w, 1, l)
    def dome(s, x, y, r, h, c, l):
        """a dome standing on y, lit on the glow's side"""
        for j in range(int(h)):
            w = round(math.sqrt(max(0, 1-(1-(j+.5)/h)**2))*r); v = max(1, round(w*.5)); s.box(x-w, y-h+j, w*2, 1, c); s.box(x+w-v if s.side(x) > 0 else x-w, y-h+j, v, 1, l)
    def house(s, x, y, w, h, a, roof, c, l, win=0, lit=0):
        """a crooked house standing on (x,y), leaning a radians, with a pointed roof and win windows, the lit-th one bright"""
        C, Sn = math.cos(a), math.sin(a); P = lambda u, v: (x+u*C+v*Sn, y+u*Sn-v*C); m = s.side(x)*(1 if C > 0 else -1)
        s.poly([P(-w/2, 0), P(w/2, 0), P(w/2, h), P(-w/2, h)], c); s.poly([P(m*w/2, 0), P(m*(w/2-2), 0), P(m*(w/2-2), h), P(m*w/2, h)], l)
        if roof: s.poly([P(-w/2, h-2), P(w/2, h-2), P(w/2+3, h), P(-m*w*.12, h+roof), P(-w/2-3, h)], c); s.poly([P(m*w/2, h-2), P(m*(w/2+3), h), P(-m*w*.12, h+roof), P(m*(w/2-2), h)], l)
        for j in range(win): u, v = P(-m*w*.08, h-8-j*13); s.box(u-2, v-3, 4, 6, s.lit if j == lit else mix(c, l, .45))

def lantern(p, x, y, r):
    """the lamp room on top of a dome, standing on y and r wide each way: lit all round, under a cap, with a soft halo"""
    h = r+2; px = p.im.load(); cy = y-1-h/2
    for v in range(round(cy-r*3), y):
        for u in range(x-r*3, x+r*3):
            if math.hypot(u+.5-x, v+.5-cy) < r*2.6 and px[u, v] in [rgb(c) for c in p.sky]: px[u, v] = mix(px[u, v], '#9cd0ea', .26)
    p.box(x-r-1, y-1, r*2+2, 1, p.farl); p.box(x-r, y-1-h, r*2, h, p.lit); p.box(x-1, y-h, 2, h-1, '#fff0c0')
    for u in (x-r, x+r-1): p.box(u, y-1-h, 1, h, p.near)
    p.box(x-r-1, y-2-h, r*2+2, 1, p.farl); p.box(x-r+1, y-3-h, r*2-2, 1, p.farl); p.box(x-1, y-5-h, 2, 2, p.farl)
def temple(p, x, y, k, steps, sh, grow, half=0):
    """a columned hall under a dome, on top of a stepped pyramid; y is where the steps begin"""
    w = round(13*k); col = round(12*k)
    p.box(x-w+2, y-col, w*2-4, col, p.near)
    for i in range(5): p.box(x-w+2+round(i*(w*2-6)/4), y-col, 2, col, p.farl)
    p.box(x-w-1, y-col-3, w*2+2, 3, p.farl); p.box(x-w-1, y-col-1, w*2+2, 1, p.far); p.dome(x, y-col-3, round(10*k), round(10*k), p.far, p.farl); lantern(p, x, y-col-2-round(10*k), 3 if k < 1 else 4)
    for i in range(steps):
        u = w+3+i*grow; a = x-u; b = x+u; c = mix(p.near, p.far, max(0, .5-i*.12))
        p.box(a, y+i*sh, b-a, p.H, c); p.box(a, y+i*sh, b-a, 1, p.nearl if half or not i else mix(c, p.nearl, .35))
        if half: p.box(x+u*.55, y+i*sh+1, u*.45, sh-1, mix(c, p.nearl, .16))
        else: p.box(b-2, y+i*sh, 2, sh, mix(c, p.nearl, .5))
def peak(p, x, t, w, b):
    p.poly([(x-w, b), (x, t), (x+w, b), (x+w, 200), (x-w, 200)], p.far)
    p.poly([(x, t), (x-w*.26, t+(b-t)*.26), (x-w*.1, t+(b-t)*.2), (x+w*.02, t+(b-t)*.27), (x+w*.14, t+(b-t)*.2), (x+w*.26, t+(b-t)*.26)], p.farl)
def tech(p, z):
    if z == 1: peak(p, 81, 22, 40, 78); temple(p, 19, 41, .92, 8, 9, 8)
    else:
        for x, t, w in ((56, 30, 74), (344, 30, 74), (-4, 52, 56), (404, 52, 56)): peak(p, x, t, w, 104)
        temple(p, 200, 46, 1.3, 9, 13, 20, 1)

def tiers(p, x, y, w, h, cols, rows, aw, ah, lit, c, l):
    """rows of round arches in a wall, as in an old arena"""
    gx, gy = w/cols, h/rows
    for r in range(rows):
        for u in range(round(x), round(x+w)):
            if 0 <= u < p.W and p.im.getpixel((u, round(y+r*gy))) == rgb(c): p.im.putpixel((u, round(y+r*gy)), rgb(l))
        for i in range(cols):
            u, v = round(x+gx*(i+.5)-aw/2), round(y+r*gy+(gy-ah)/2+1)
            if any(p.im.getpixel((min(p.W-1, max(0, round(a))), round(v-2))) != rgb(c) for a in (u-1, u+aw)): continue
            k = p.lit if (r, i) in lit else mix(c, p.sky[0], .55); p.box(u+1, v, aw-2, 1, k); p.box(u, v+1, aw, ah-1, k)
def banner(p, x, y, h, m, k=1):
    p.box(x, y, 2, h, p.near); p.box(x-1, y-2, 4, 2, p.nearl); a = x+2 if m > 0 else x; w, d = 11*k*m, 17*k
    p.poly([(a, y+2), (a+w, y+2), (a+w, y+d), (a+w*.5, y+d-5*k), (a, y+d)], '#8e2a3e')
def blood(p, z):
    if z == 1:
        p.poly([(-1, 14), (13, 14), (15, 19), (18, 18), (20, 27), (24, 29), (25, 41), (30, 43), (32, 56), (66, 56), (71, 49), (75, 50), (79, 41), (96, 41), (96, 128), (-1, 128)], p.near)
        tiers(p, 0, 17, 27, 45, 3, 3, 5, 9, {(1, 1)}, p.near, mix(p.near, p.nearl, .7))
        for a, b in (((0, 14), (13, 14)), ((20, 27), (24, 29)), ((25, 41), (30, 43)), ((32, 56), (66, 56)), ((66, 56), (71, 49)), ((79, 41), (96, 41))): p.d.line((a, b), fill=rgb(p.nearl))
        tiers(p, 77, 44, 18, 18, 2, 1, 5, 9, set(), p.near, p.nearl); banner(p, 77, 14, 28, 1)
        p.box(0, 74, 96, 60, p.gr)
    else:
        top = [(0, 62), (30, 56), (60, 53), (82, 38), (98, 40), (104, 34), (128, 26), (150, 23), (160, 25), (163, 34), (172, 36), (176, 48), (186, 52), (214, 52), (224, 45), (232, 47), (238, 36), (262, 33), (272, 37), (300, 42), (318, 42), (322, 53), (342, 55), (372, 57), (400, 62)]
        p.poly(top+[(400, 200), (0, 200)], p.near); p.d.line(top, fill=rgb(p.nearl))
        tiers(p, 84, 28, 232, 72, 16, 4, 7, 11, {(1, 3), (2, 6), (2, 9), (1, 12), (3, 4), (3, 11)}, p.near, p.nearl)
        tiers(p, 0, 64, 84, 36, 6, 2, 7, 11, {(0, 2), (1, 4)}, p.near, p.nearl); tiers(p, 316, 64, 84, 36, 6, 2, 7, 11, {(1, 1), (0, 3)}, p.near, p.nearl)
        for x, y, m in ((112, 6, 1), (286, 12, -1)): banner(p, x, y, 32, m, 1.2)
        p.box(0, 100, 400, 1, p.nearl); p.box(0, 101, 400, 100, p.gr)
        for i in range(3): p.box(0, 114+i*(16+i*6), 400, 1, mix(p.gr, p.near, .7))
def tank(p, x, y, w):
    """a water tank on legs, standing on y"""
    h = round(w*.8); lg = round(w*.45); t = y-lg-h
    for u in (1, w-3): p.box(x+u, y-lg, 2, lg, p.near)
    p.box(x+1, y-lg+round(lg*.45), w-2, 1, p.near); p.block(x, t, w, h, p.near, p.nearl); p.box(x, t+h//2, w, 1, mix(p.near, p.nearl, .3))
    n = round(w*.34)
    for j in range(n): u = round((j+1)*(w/2+1)/n); p.box(x+w/2-u, t-n+j, u*2, 1, p.near); p.box(x+w/2+(u-2 if p.side(x+w/2) > 0 else -u), t-n+j, 2, 1, p.nearl)
LEAP = ['.....##...', '.#...##...', '..######..', '....###.##', '....###...', '..######..', '.##....##.', '##......#.', '#.........']
def leaper(p, x, y, m, c):
    for j, l in enumerate(LEAP):
        for i, ch in enumerate(l):
            if ch == '#': p.im.putpixel((x+(i if m > 0 else 9-i), y+j), rgb(c))
def tower(p, x, y, w, wins, lit):
    p.block(x, y, w, p.H, p.near, p.nearl); p.box(x-2, y-2, w+4, 3, p.nearl); p.box(x-2, y, w+4, 1, p.near)
    for j in range(wins):
        for i in range(max(1, w//14)): p.box(x+5+i*10, y+8+j*13, 4, 6, p.lit if (j, i) == lit else mix(p.near, p.nearl, .35))
def flip(p, z):
    if z == 1:
        for x, y, w in ((22, 40, 15), (39, 50, 16), (57, 44, 14)): p.box(x, y, w, 90, p.far); p.box(x, y, w, 1, p.farl)
        tower(p, -3, 37, 27, 2, (0, 1)); tank(p, 4, 35, 16); tower(p, 74, 34, 26, 3, (1, 0)); p.box(66, 32, 10, 2, p.nearl); leaper(p, 73, 16, -1, p.near)
    else:
        for x, y, w in ((18, 50, 34), (78, 40, 26), (140, 52, 28), (170, 42, 24), (206, 42, 24), (232, 52, 28), (296, 40, 26), (348, 50, 34)): p.box(x, y, w, 200, p.far); p.box(x, y, w, 1, p.farl)
        for x, y, w, n, l in ((-6, 58, 40, 5, (1, 1)), (46, 66, 40, 5, (0, 1)), (100, 54, 44, 6, (1, 2)), (158, 76, 34, 4, (0, 0)), (208, 76, 34, 4, (1, 1)), (256, 46, 44, 6, (2, 0)), (314, 66, 40, 5, (1, 0)), (366, 58, 40, 5, (0, 1))): tower(p, x, y, w, n, l)
        tank(p, 108, 52, 24); p.box(242, 44, 14, 2, p.nearl); leaper(p, 194, 40, 1, p.near); tank(p, 324, 64, 18)

def chaos(p, z):
    if z == 1:
        p.house(35, 100, 20, 40, .14, 14, p.far, p.far); p.house(62, 100, 18, 38, -.1, 14, p.far, p.far)
        p.house(12, 100, 22, 58, .06, 24, p.near, p.nearl, 3, 1); p.house(83, 100, 24, 52, -.08, 0, p.near, p.nearl, 2, 1); p.house(79, 14, 17, 18, 3.3, 18, mix(p.far, p.farl, .35), p.farl, 1, 0)
        p.box(0, 96, 96, 40, p.gr)
    else:
        for x, w, h, a, r in ((22, 30, 28, .2, 18), (150, 26, 30, .22, 20), (248, 26, 30, -.2, 20), (380, 30, 28, -.2, 18)): p.house(x, 108, w, h, a, r, p.far, p.farl)
        for x, w, h, a, r, n in ((66, 32, 44, -.16, 26, 2), (112, 32, 36, .14, 24, 2), (288, 32, 38, -.16, 24, 2), (336, 32, 0, 0, 0, 0), (200, 38, 54, .06, 34, 3)):
            if h: p.house(x, 108, w, h, a, r, p.near, p.nearl, n, 1)
        p.house(334, 108, 30, 34, .1, 0, p.near, p.nearl, 1, 0); p.house(334, 31, 22, 20, 3.0, 20, mix(p.far, p.farl, .35), p.farl, 1, 0)
        p.box(0, 104, 400, 100, p.gr); p.box(0, 104, 400, 1, p.nearl)
        top = p.im.crop((0, 0, 400, 105))
        for i in range(1, 6): p.d.arc((200-i*46, 122-i*5, 200+i*46, 122+i*13), 0, 360, fill=mix(p.gr, p.near, .8))
        p.im.paste(top, (0, 0))

def rocket(p, x, t, b, r):
    """the ship everyone came in, still standing behind the wall: a pointed nose at t, a full belly r wide each way, and fins that sweep down to b"""
    RED, HULL = ('#64302e', '#8e4238', '#b85e48'), ('#6c6052', '#94836a', '#c2aa80', '#e0c896'); m = p.side(x); e = b-round((b-t)*.1); n = e-t
    def hw(v): return r*math.sin(math.pi/2*min(1, v/.42))**.85 if v < .42 else r*(1-.38*((v-.42)/.58)**1.8)
    # the fins behind the hull: out from its side, down past its foot, hollowed underneath
    f0 = t+n*.6; reach = r*.95
    for y in range(round(f0), b):
        q = (y-f0)/(b-f0); o = hw(min(1, (y-t)/n)) if y < e else r*.62; out = r*.8+reach*q**.75; inn = o-1 if q < .72 else o+(out-o)*((q-.72)/.28)**.8*.8
        for d in (-1, 1): a, z = sorted((x+d*inn, x+d*out)); p.box(a, y, max(1, z-a), 1, RED[1 if d == m else 0]); p.box(x+d*out-(1 if d > 0 else 0), y, 1, 1, RED[2 if d == m else 1])
    p.box(x-r*.42, e, r*.84, max(2, (b-e)*.55), p.near)
    for y in range(t, e):
        v = (y-t+.5)/n; w = max(1, round(hw(v))); c = (RED[0], RED[1], RED[1], RED[2]) if v < .3 or v > .93 else HULL
        for u in range(-w, w): q = (u+.5)*m/w; p.box(x+u, y, 1, 1, c[0 if q < -.5 else 1 if q < .1 else 2 if q < .68 else 3])
        if .3 <= v < .3+1.01/n: p.box(x-w, y, w*2, 1, HULL[0])
    # the porthole: a dark rim, glass and a glint
    q = max(3, round(r*.45)); y = t+round(n*.47)
    for d, c in ((q, RED[0]), (q-1, p.sky[2])):
        for v in range(-d, d):
            w = round(math.sqrt(d*d-(v+.5)**2)); p.box(x-w, y+v, w*2, 1, c)
    p.box(x-q+2, y-q+2, 2, 1, '#a8c4cc'); p.box(x-q+2, y-q+3, 1, 1, '#a8c4cc')
    # the middle fin, edge on
    p.box(x-1, t+round(n*.74), 2, b-t-round(n*.74), RED[1]); p.box(x if m > 0 else x-1, t+round(n*.74), 1, b-t-round(n*.74), RED[2])
def silo(p, x, r, t):
    p.box(x-r, t, r*2, 128, p.far); v = max(2, round(r*.5)); p.box(x+r-v if p.side(x) > 0 else x-r, t, v, 128, p.farl); p.dome(x, t, r, r, p.far, p.farl); p.box(x-r, t, r*2, 1, p.near); p.box(x-1, t-r-3, 2, 3, p.farl)
def wall(p, y, h, step=14):
    p.box(0, y, p.W, 200, p.near); p.box(0, y, p.W, 1, p.nearl)
    for i in range(0, p.W, step): p.box(i+2, y-5, step-6, 6, p.near); p.box(i+2, y-5, step-6, 1, p.nearl)
    for j in range(h):
        for i in range(-1, p.W//40+1): p.box(i*40+(j % 2)*20, y+13+j*14, 14, 1, mix(p.near, p.nearl, .3))
def beef(p, z):
    if z == 1: silo(p, 41, 5, 45); silo(p, 74, 7, 34); silo(p, 89, 8, 23); rocket(p, 20, 6, 57, 8); wall(p, 60, 2); p.box(0, 92, 96, 60, p.gr)
    else:
        for x, r, t in ((16, 11, 44), (50, 14, 30), (88, 10, 46), (122, 13, 24), (156, 9, 42), (244, 9, 42), (278, 13, 24), (312, 10, 46), (350, 14, 30), (384, 11, 44)): silo(p, x, r, t)
        rocket(p, 200, 2, 63, 10); wall(p, 66, 3)
        # the billboard the city hangs on its own wall, with its mark on it, and the gate under it
        for x in (94, 306): p.box(x-33, 72, 66, 32, p.gr); p.box(x-31, 74, 62, 28, mix(p.lit, p.near, .35)); chop(p, x, 76, mix(p.near, p.gr, .4))
        p.d.ellipse((182, 78, 218, 114), fill=rgb(p.gr)); p.box(182, 96, 37, 40, p.gr); p.box(0, 118, 400, 90, p.gr); p.box(0, 118, 400, 1, mix(p.gr, p.nearl, .4))
        for m in (-1, 1): p.box(200+m*27-1, 90, 3, 5, p.lit)
# Meatopia City's mark (FG_PX, fanbase.js), redrawn smaller to fit the billboard
CHOP = """.....#####..
....#######.
...#########
...#########
...#########
...########.
....#######.
....#####...
.#.##.......
#####.......
.###........
..##........""".split()
def chop(p, x, y, c):
    for j, r in enumerate(CHOP):
        for i, u in enumerate(r):
            if u == '#': p.box(x-12+i*2, y+j*2, 2, 2, c)

for k, f in dict(tech=tech, blood=blood, flip=flip, chaos=chaos, beef=beef).items():
    p = Pic(k, 96, 128, 80, 48, 38, 62); f(p, 1); p.im.resize((480, 640), 0).save(OUT/f'city-{k}.webp', lossless=True, quality=100, method=6)
    p = Pic(k, 400, 200, 100, 200, 46, 170); f(p, 2); p.im.save(OUT/f'cityw-{k}.webp', lossless=True, quality=100, method=6)
