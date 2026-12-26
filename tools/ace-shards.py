#!/usr/bin/env python3
"""The seven shards of the Ace mark (acefx.js): cuts the spade (fanbase.js FG_IC.ace) along the cracks below and prints ACE_SH.

    pip install shapely svgelements && python3 tools/ace-shards.py     # writes the ACE_SH block in acefx.js

C is the middle shard, where the blow lands. RAYS are the cracks running out from its corners to past the edge, each with a kink.
Every shard is the ground between two cracks, drawn in by half of GAP, so the gaps are even all the way round.
The seven are the same size (about 19 each, printed when it runs): keep them so when you move a crack, and keep the whole spade covered.
"""
import os, re
from shapely.geometry import Polygon
from svgelements import Path
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAP = .62
C = [(11.9, 8.4), (13.2, 10.8), (16.6, 12.8), (12.3, 14.2), (10.3, 15.3), (8.3, 11.5)]
RAYS = [[(8.0, 6.7), (3.9, 4.6)], [(15.8, 5.5), (20.7, 5.9)], [(20.5, 12.5), (25.9, 13.5)], [(13.1, 15.3), (14.3, 15.9), (14.9, 17.8), (24.4, 19.9)], [(9.7, 19.1), (8.2, 19.1), (-1.5, 18.4)], [(5.3, 13.4), (-3.5, 12.0)]]
# each outer shard: between two rays, then the far corners that close it
OUT = {'fin': (0, 1, [(21, -2), (4.5, -2)]), 'flip': (1, 2, [(26, 13.6), (26, 5)]), 'chaos': (2, 3, [(26, 19), (26, 13.6)]),
       'bar': (3, 4, [(25, 25), (-1, 25)]), 'blood': (4, 5, [(-2, 11.2), (-2, 19)][::-1]), 'tech': (5, 0, [(-2, 4.2), (-2, 11.2)][::-1])}

d = re.search(r'''\n ace:'<path d="([^"]+)"''', open(ROOT + '/fanbase.js').read()).group(1)
p = Path(d); spade = Polygon([(q.x, q.y) for q in (p.point(i / 1600) for i in range(1600))]).buffer(0)
def shard(k):
    if k == 'beef': g = Polygon(C)
    else:
        a, b, end = OUT[k]; g = Polygon([C[a]] + RAYS[a] + (end if k in ('blood', 'tech') else end[::-1]) + RAYS[b][::-1] + [C[b]])
    g = (g if g.is_valid else g.buffer(0)).intersection(spade).buffer(-GAP / 2, join_style=2, mitre_limit=2)
    return max(g.geoms, key=lambda x: x.area) if g.geom_type == 'MultiPolygon' else g
rows = []; n = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')
for k in 'bar tech blood flip chaos beef fin'.split():
    s = shard(k).simplify(.025); c = s.centroid; q = list(s.exterior.coords)[:-1]
    rows.append(f" {k}:[{n(c.x)},{n(c.y)},'M" + 'L'.join(f'{n(x)} {n(y)}' for x, y in q) + "Z']")
    print(k, 'area', round(s.area, 1), 'points', len(q))
# the same shards on Meatopia's 16x16 mark (FG_PX.ace, fanbase.js): a letter for each pixel, the shard nearest its middle
px = [r.strip() for r in re.search(r"\n ace:`(.*?)`", open(ROOT + '/fanbase.js').read(), re.S).group(1).split('\n')]
on = [(x, y) for y, r in enumerate(px) for x, c in enumerate(r) if c != '.']; X = [x for x, _ in on]; Y = [y for _, y in on]
x0, y0, x1, y1 = spade.bounds; fx = (x1 - x0) / (max(X) - min(X) + 1); fy = (y1 - y0) / (max(Y) - min(Y) + 1)
S7 = {c: shard(k) for c, k in dict(b='bar', t='tech', l='blood', p='flip', c='chaos', e='beef', f='fin').items()}
from shapely.geometry import Point
near = lambda x, y: min(S7, key=lambda k: S7[k].distance(Point(x0 + (x - min(X) + .5) * fx, y0 + (y - min(Y) + .5) * fy)))
grid = '\n '.join(''.join(near(x, y) if c != '.' else '.' for x, c in enumerate(r)) for y, r in enumerate(px)); print(grid)
f = ROOT + '/acefx.js'; t = open(f).read()
t, m = re.subn(r"const ACE_SH=\{.*?\};", lambda _: "const ACE_SH={\n" + ',\n'.join(rows) + '};', t, count=1, flags=re.S); assert m == 1
t, m = re.subn(r"const ACE_PX=`.*?`;", lambda _: "const ACE_PX=`" + grid + '`;', t, count=1, flags=re.S); assert m == 1
open(f, 'w').write(t)
