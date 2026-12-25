#!/usr/bin/env python3
"""Draws Battle for Meatopia's five home cities, one per style, in code: city-*.webp (96x128, the wrestlers' own grid, saved five times as
big), behind the cards, and cityw-*.webp (400x200), behind the show reveal's banners. The wrestler is the star, so a city stays quiet:
a few flat, close colours, no dithering and next to no detail, a glow where the wrestler stands, and only the landmark that makes it itself.

python3 tools/city-cards.py [folder]   (needs Pillow; writes to the repo unless a folder is given)"""
import math, sys
from pathlib import Path
from PIL import Image, ImageDraw
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
rgb = lambda h: tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
mix = lambda a, b, t: tuple(round(x+(y-x)*t) for x, y in zip(a, b))
#        sky, top to bottom                       glow       far        far lit    near       near lit   ground     light
PAL = {
 'tech':  (['#142c50', '#1a3a64', '#214a78', '#2a5a8a'], '#4a86b0', '#285480', '#5c94bc', '#1f4168', '#2c5a88', '#17324f', '#e0b860'),
 'blood': (['#24102e', '#341436', '#48183c', '#5e2040'], '#c0604c', '#50182e', '#70243a', '#3a1022', '#5a1a2c', '#280a18', '#f0a050'),
 'flip':  (['#0e343c', '#12444a', '#175558', '#1e6864'], '#48a088', '#1a5c5a', '#247268', '#134642', '#1c5e52', '#0d3230', '#b8d070'),
 'chaos': (['#180c38', '#22104c', '#2e1662', '#3c1e78'], '#7848b0', '#36206a', '#4a2e88', '#26124e', '#381e6c', '#1a0c38', '#d890d0'),
 'beef':  (['#14284a', '#1c365c', '#284668', '#3e5868'], '#c09a50', '#5e4c3c', '#80643e', '#44342e', '#5c4634', '#2c2220', '#f0cc70')}

class Pic:
    def __init__(s, k, W, H):
        sky, s.glow, s.far, s.farl, s.near, s.nearl, s.gr, s.lit = PAL[k]
        s.W, s.H, s.sky, s.im = W, H, sky, Image.new('RGB', (W, H), sky[0]); s.d = ImageDraw.Draw(s.im)
    def heavens(s, hz, cx, cy, r):
        """flat bands of sky, then the glow in three flat rings"""
        for i, c in enumerate(s.sky): s.d.rectangle((0, round(hz*i/4), s.W, s.H), fill=c)
        px = s.im.load()
        for y in range(s.H):
            for x in range(s.W):
                q = math.hypot(x+.5-cx, y+.5-cy)/r
                if q < 1: px[x, y] = mix(px[x, y], rgb(s.glow), .5 if q < .5 else .3 if q < .75 else .14)
    def poly(s, p, c): s.d.polygon([(round(x), round(y)) for x, y in p], fill=c)
    def box(s, x, y, w, h, c): x, y = round(x), round(y); s.d.rectangle((x, y, x+max(1, round(w))-1, y+max(1, round(h))-1), fill=c)
    def two(s, x, y, w, h, c, l): s.box(x, y, w, h, c); s.box(x, y, max(2, w*.3), h, l)
    def dome(s, x, y, r, h, c, l):
        for j in range(int(h)):
            w = math.sqrt(max(0, 1-(1-(j+.5)/h)**2))*r; s.box(x-w, y-h+j, w*2, 1, c); s.box(x-w, y-h+j, max(1, w*.6), 1, l)
    def tilt(s, x, y, w, h, a, roof, c, l):
        """a house standing on (x,y), leaning a radians, with a pointed roof"""
        C, Sn = math.cos(a), math.sin(a); P = lambda u, v: (x+u*C+v*Sn, y+u*Sn-v*C)
        s.poly([P(-w/2, 0), P(w/2, 0), P(w/2, h), P(-w/2, h)], c); s.poly([P(-w/2, 0), P(-w/5, 0), P(-w/5, h), P(-w/2, h)], l)
        s.poly([P(-w/2-3, h), P(w/2+3, h), P(0, h+roof)], c); s.poly([P(-w/2-3, h), P(-w/5, h), P(0, h+roof)], l)
        return P

def tech(p, cx, gy, z):
    for x, t, w in ([(-4, 40, 42), (101, 34, 46)] if z == 1 else [(60, 34, 74), (345, 28, 84), (-10, 62, 50), (412, 66, 46)]):
        p.poly([(x-w, gy+60), (x, t), (x+w, gy+60)], p.far); p.poly([(x, t), (x-w*.17, t+13), (x-w*.04, t+10), (x+w*.03, t+16), (x+w*.17, t+13)], p.farl)
    k = 1 if z == 1 else .95; y = gy-(20 if z == 1 else 12); st = 17 if z == 1 else 15
    for i in range(9): w = 24+i*(9 if z == 1 else 19); p.two(cx-w*k, y+i*st, w*2*k, st+1, p.near, mix(rgb(p.near), rgb(p.nearl), .5)); p.box(cx-w*k, y+i*st, w*2*k, 1, p.nearl)
    p.box(cx-20*k, y-14*k, 40*k, 14*k, p.near)
    for i in range(6): p.box(cx-18*k+i*7*k, y-13*k, 2, 13*k, p.farl)
    p.box(cx-23*k, y-16*k, 46*k, 3, p.farl); p.dome(cx, y-16*k, 18*k, 17*k, p.far, p.farl); p.box(cx-1, y-39*k, 2, 7*k, p.lit)
def blood(p, cx, gy, z):
    r0, r1 = (33, 44) if z == 1 else (46, 61); cy = gy+4
    for y in range(p.H):
        for x in range(p.W):
            a, b = x+.5-cx, min(0, y+.5-cy); q = math.hypot(a, b)
            if r0 < q < r1 and not (b < -r0*.75 and -7 < a+(y % 5 > 2)*2 < 11): p.im.putpixel((x, y), rgb(p.farl if q < r0+3 else p.far))
    for sx in (-1, 1):
        for t in (.35, .8, 1.2): x, y = cx+sx*math.cos(t)*(r1-1), cy-math.sin(t)*(r1-1); p.poly([(x, y-2), (x+sx*7, y-7), (x, y+3)], p.farl)
        w = 24 if z == 1 else 118; e = cx+sx*(p.W/2)
        p.poly([(e, gy-8), (e-sx*w*.45, gy-(2 if z == 1 else 12)), (e-sx*w*.6, gy+14), (e-sx*w, gy+34), (e-sx*w*1.15, p.H), (e, p.H)], p.near)
        p.poly([(e, gy-8), (e-sx*w*.45, gy-(2 if z == 1 else 12)), (e-sx*w*.4, gy+2), (e, gy-2)], p.nearl)
        for i in range(1 if z == 1 else 3): p.box(e-sx*(9+i*26)-2, gy+12+i*9, 4, 6, p.lit)
    p.box(0, gy+56, p.W, 80, p.gr)
def flip(p, cx, gy, z):
    far = [(20, 14, 34), (38, 12, 20), (58, 14, 26)] if z == 1 else [(20, 24, 44), (92, 22, 34), (150, 26, 22), (222, 24, 30), (286, 26, 40), (350, 24, 26)]
    near = [(-4, 21, 48), (78, 24, 32)] if z == 1 else [(-6, 40, 62), (52, 34, 84), (118, 30, 70), (180, 40, 44), (248, 32, 76), (308, 34, 62), (364, 44, 38)]
    for x, w, t in far: p.box(x, t, w, p.H, p.far)
    for x, w, t in near:
        p.two(x, t, w, p.H, p.near, p.nearl); p.box(x-2, t-3, w+4, 4, p.farl)
        for j in range(3): p.box(x+w*.55, t+10+j*15, 4, 6, p.far if j != 1 else p.lit)
    for x in range(0, p.W): p.im.putpixel((x, round((7 if z == 1 else 8)+math.sin(x/p.W*math.pi)*(6 if z == 1 else 8))), rgb(p.farl))
def chaos(p, cx, gy, z):
    L = ([(8, 26, 34, -.2, 20), (90, 24, 44, .16, 20), (30, 22, 62, -.08, 18), (67, 20, 54, .12, 18)] if z == 1 else
         [(96, 34, 34, -.24, 24), (302, 34, 38, .2, 24), (140, 34, 52, -.12, 26), (258, 34, 50, .14, 26), (200, 40, 62, .05, 30)])
    for i, (x, w, h, a, rf) in enumerate(L):
        c = (p.far, p.farl) if i < 2 else (p.near, p.nearl); P = p.tilt(x, gy+34, w, h, a, rf, *c)
        for j in range(2): u, v = P(w*.2, h*.45+j*13-4); p.box(u-2, v-3, 4, 6, p.lit if j else p.far if i > 1 else p.near)
    P = p.tilt(*((14, 5, 15, 14, 2.8, 11) if z == 1 else (56, 16, 20, 18, 2.75, 14)), p.far, p.farl)
    for i in range(6 if z == 1 else 9): x, y = (70+i*5, gy-24-i*4) if z == 1 else (330+i*7, gy-8-i*6); p.box(x, y, 5, 2, p.farl)
    p.box(0, gy+30, p.W, p.H, p.gr)
    for i in range(1, 6): p.d.arc((cx-i*18*z, gy+44-i*5, cx+i*18*z, gy+44+i*12), 0, 360, fill=p.near)
def beef(p, cx, gy, z):
    L = [(7, 9, 38), (24, 8, 50), (40, 8, 26), (60, 8, 30)] if z == 1 else [(16, 11, 48), (52, 14, 32), (90, 10, 50), (124, 13, 24), (158, 10, 42), (242, 10, 42), (276, 13, 24), (312, 10, 50), (348, 14, 32), (386, 11, 48)]
    for x, r, t in L:
        p.two(x-r, t, r*2, p.H, p.far, p.farl); p.dome(x, t, r, r, p.far, p.farl); p.box(x-r, t, r*2, 1, p.near); p.box(x, t-r-4, 1, 5, p.farl)
    x, t, k = (84, 10, .8) if z == 1 else (cx, 4, 1.15); b = gy+8
    p.poly([(x-10*k, b-24), (x-19*k, b), (x-10*k, b)], p.near); p.poly([(x+10*k, b-24), (x+19*k, b), (x+10*k, b)], p.near)
    p.box(x-10*k, t+22*k, 20*k, b-t-22*k, mix(rgb(p.farl), rgb(p.glow), .45)); p.box(x-10*k, t+22*k, 6*k, b-t-22*k, mix(rgb(p.farl), (255, 240, 210), .4))
    p.dome(x, t+22*k, 10*k, 22*k, '#8a4038', '#a85444'); p.d.ellipse((x-4*k, t+28*k, x+4*k, t+36*k), fill=p.sky[2])
    p.box(0, gy, p.W, p.H, p.near); p.box(0, gy, p.W, 2, p.farl)
    for i in range(0, p.W, 14): p.box(i+2, gy-5, 8, 5, p.near)
    for j in range(4):
        for i in range(-1, p.W//40+1): p.box(i*40+(j % 2)*20, gy+12+j*15, 14, 1, mix(rgb(p.near), rgb(p.nearl), .6))
    if z > 1:
        p.d.ellipse((cx-18, gy+10, cx+18, gy+46), fill=p.gr); p.box(cx-18, gy+28, 37, 40, p.gr)
        for sx in (-1, 1): p.box(cx+sx*27-1, gy+22, 3, 5, p.lit)
    p.box(0, gy+(74 if z == 1 else 54), p.W, p.H, p.gr)
for k, f in dict(tech=tech, blood=blood, flip=flip, chaos=chaos, beef=beef).items():
    p = Pic(k, 96, 128); p.heavens(86, 48, 44, 46); f(p, 48, 62, 1); p.im.resize((480, 640), 0).save(OUT/f'city-{k}.webp', lossless=True, quality=100, method=6)
    p = Pic(k, 400, 200); p.heavens(96, 200, 50, 110); f(p, 200, 66, 2); p.im.save(OUT/f'cityw-{k}.webp', lossless=True, quality=100, method=6)
