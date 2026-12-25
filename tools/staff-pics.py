#!/usr/bin/env python3
"""Draws the staff as they look in Meatopia (px-*.webp): X Redditino and his five moods, THE COACH, Corduroy Blouse, and the network's
board (the boardroom and the eight faces that come to the door, in four moods). They are looks.js choices drawn by models.js, like the cast.
sbsmode.js puts them in place of the photos in that mode. The names and moods match the photos': inbox.js NEX_NAMES, NEX_MOODS, xrfeed.js XR_MOOD.

python3 tools/staff-pics.py   (needs playwright and Pillow; set CHROME_PATH if Playwright has no browser of its own)"""
import base64, functools, http.server, io, os, random, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
ROOT = Path(__file__).resolve().parent.parent
ME = 's:fair e:brown v:glasses ns:wedge f:heavy '
XR = ME+'b:lean h:curly hc:brown n:silver l:purple '; TEE = XR+'g:tee c1:black c2:purple q:backcap qc:black '
LOOKS = {
 'x-redditino': XR+'g:hoodie c1:purple c2:black q:bucket qc:purple x:smirk o:phone m:crown', 'xr-hype': TEE+'x:laugh es:big o:point m:crown', 'xr-win': TEE+'x:grin o:phone m:crown',
 'xr-meh': TEE+'x:pout es:sleepy o:cup m:crown', 'xr-mad': TEE+'x:snarl eb:slant o:phone m:flame', 'xr-panic': TEE+'x:shock eb:worry es:wide o:flex m:flame',
 'coach': ME+'b:athletic h:short hc:brown g:tank c1:black c2:red x:stern eb:thick o:hips l:red', 'corduroy': ME+'b:lean h:wild hc:brown g:shirt c1:blue c2:black n:tie x:shock eb:worry es:wide o:pray l:blue', '_chest': ME+'b:lean h:wild hc:brown g:shirt c1:blue c2:black n:tie x:shock eb:worry es:wide o:down l:blue'}
HAIR = ['shag', 'slick', 'bald', 'buzz', 'curly', 'part', 'topknot', 'short']  # left to right in the boardroom, as in the photo
MOOD = {'': 'x:stern', '-happy': 'x:grin', '-party': 'x:laugh es:big', '-down': 'x:frown eb:worry es:sleepy'}
for i, h in enumerate(HAIR):
    for m, x in MOOD.items():
        hat = ' q:crown qc:gold' if m == '-party' and i == 3 else ' q:party qc:'+('purple' if i % 2 else 'gold') if m == '-party' and i % 3 != 1 else ''
        pose = ('flex' if i in (3, 6) else 'cup' if i in (0, 5) else 'fist' if i in (2, 7) else 'down') if m == '-party' else 'pray' if i == 3 else 'down'
        LOOKS[f'ex{i}{m}'] = f'{ME}b:athletic h:{h} hc:{"black" if i in (1, 3, 5, 7) else "brown"} g:suit c1:black c2:purple n:tie l:purple o:{pose} {x}{hat}'
JS = '''async L=>{const o={};for(const n in L){const u=await modelDraw({g:'M'},Object.fromEntries(L[n].trim().split(/ +/).map(x=>x.split(':')))),im=new Image();im.src=u;await im.decode();
const c=document.createElement('canvas');c.width=96;c.height=128;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(im,0,0,96,128);o[n]=c.toDataURL();URL.revokeObjectURL(u)}return o}'''
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def save(im, n, k): im.resize((im.width*k, im.height*k), 0).save(ROOT/f'px-{n}.webp', lossless=True, quality=100, method=6)
def rows(d, x, y, m, pal):
    for j, r in enumerate(m):
        for i, c in enumerate(r):
            if c in pal: d.point((x+i, y+j), pal[c])
INK = '#100a16'
def tiny(d, x, y, t, c, big=1):
    """3x5 capitals"""
    G = {'A': ['###', '#.#', '###', '#.#', '#.#'], 'B': ['##.', '#.#', '##.', '#.#', '###'], 'C': ['###', '#..', '#..', '#..', '###'], 'E': ['###', '#..', '##.', '#..', '###'], 'H': ['#.#', '#.#', '###', '#.#', '#.#'],
         'I': ['#', '#', '#', '#', '#'], 'K': ['#.#', '#.#', '##.', '#.#', '#.#'], 'N': ['#..#', '##.#', '#.##', '#..#', '#..#'], 'O': ['###', '#.#', '#.#', '#.#', '###'], 'P': ['###', '#.#', '###', '#..', '#..'],
         'R': ['###', '#.#', '##.', '#.#', '#.#'], 'S': ['###', '#..', '###', '..#', '###'], 'T': ['###', '.#.', '.#.', '.#.', '.#.'], 'U': ['#.#', '#.#', '#.#', '#.#', '###'], 'V': ['#.#', '#.#', '#.#', '#.#', '.#.'],
         'W': ['#...#', '#...#', '#.#.#', '#.#.#', '.#.#.'], 'X': ['#.#', '#.#', '.#.', '#.#', '#.#'], ' ': ['..']*5}
    for ch in t:
        g = G[ch]
        for j, r in enumerate(g):
            for i, q in enumerate(r):
                if q == '#': d.rectangle((x+i*big, y+j*big, x+i*big+big-1, y+j*big+big-1), fill=c)
        x += (len(g[0])+1)*big
    return x
def board(p, m):
    """the boardroom, 400x198: seven at the table, one standing with the notes"""
    W, H = 400, 198; im = Image.new('RGB', (W, H), '#3a2018'); d = ImageDraw.Draw(im); party, down = m == '-party', m == '-down'
    for x in range(0, W, 26): d.rectangle((x, 0, x+24, H), fill='#4a2a1c'); d.rectangle((x+2, 0, x+3, H), fill='#5c3624')
    d.rectangle((84, 0, 312, H), fill='#c89a48'); d.rectangle((87, 0, 309, H), fill='#1c1a24'); d.line((120, 0, 87, 40), fill='#282632'); d.line((309, 20, 250, 80), fill='#282632')
    d.rectangle((362, 0, W, H), fill='#241610'); d.rectangle((366, 0, W, 120), fill='#3a4c60' if down else '#7fb4d4')
    for i, h in enumerate((52, 70, 44)): d.rectangle((368+i*12, 120-h, 377+i*12, 120), fill='#2c3a4a' if down else '#5a8cae')
    if down:
        for i in range(26): x, y = 367+i*11 % 33, i*23 % 116; d.line((x, y, x-1, y+3), fill='#6a8098')
    for x in (66, 336): d.rectangle((x-3, 30, x+3, 46), fill=INK); d.rectangle((x-2, 31, x+2, 45), fill='#c09040' if down else '#ffe09a')
    g = '#e8c06a'; d.ellipse((104, 9, 132, 37), outline=g); d.ellipse((112, 9, 124, 37), outline=g); d.line((104, 23, 132, 23), fill=g); d.arc((96, 14, 140, 32), 0, 360, fill=g)
    tiny(d, 148, 10, 'NETWORK EXECUTIVE', g, 2); tiny(d, 148, 25, 'ENTERPRISES', g, 2)
    def man(i, x, y, dim=0):
        f = p[f'ex{i}{m}']
        if dim: a = f.getchannel('A'); f = Image.blend(f.convert('RGB'), Image.new('RGB', f.size, '#1c1420'), dim); f.putalpha(a)
        im.paste(f, (x-48, y), f)
    lo = 7 if down else 0
    man(6, 338, 34+lo, .12)
    for i, x in ((1, 84), (5, 300), (2, 136), (4, 252)): man(i, x, 62+lo, .06)
    d.rounded_rectangle((160, 66, 232, 180), 8, fill=INK); d.rounded_rectangle((162, 68, 230, 180), 7, fill='#2e2a36'); d.rectangle((164, 72, 168, 180), fill='#3e3a48')
    man(0, 30, 68+lo); man(7, 366, 68+lo); man(3, 196, 60+lo)
    d.rectangle((0, 164, W, H), fill=INK); d.rectangle((0, 166, W, H), fill='#5a2c1c'); d.rectangle((0, 166, W, 168), fill='#8a4a2c'); d.rectangle((0, 184, W, H), fill='#44200f')
    for x in ((60, 330) if party else (60, 196, 330)): d.rectangle((x-21, 147, x+21, 174), fill=INK); d.rectangle((x-20, 148, x+20, 172), fill='#8a90a0'); d.rectangle((x-20, 148, x+20, 149), fill='#b4bac8'); d.ellipse((x-4, 156, x+4, 164), outline='#e8c06a')
    for x in (106, 150, 244, 284): d.rectangle((x-5, 163, x+5, 176), fill=INK); d.rectangle((x-4, 164, x+4, 175), fill='#28242e'); d.rectangle((x-2, 168, x+1, 171), fill='#e8c06a')
    if party:
        d.rectangle((174, 158, 218, 178), fill=INK); d.rectangle((175, 159, 217, 166), fill='#fff0e0'); d.rectangle((175, 167, 217, 177), fill='#a868e0'); [d.rectangle((x, 166, x+3, 169), fill='#fff0e0') for x in range(177, 216, 8)]
        for x in (184, 196, 208): d.rectangle((x, 152, x+1, 158), fill='#ffffff'); d.rectangle((x, 149, x+1, 151), fill='#ffc040')
        for x, y, c in ((18, 22, '#9a4ce0'), (38, 14, '#e8b840'), (30, 40, '#c890ff'), (372, 20, '#e8b840'), (388, 34, '#9a4ce0')): d.line((x, y+10, x+2, y+44), fill='#d8c8b0'); d.ellipse((x-10, y-12, x+10, y+11), fill=INK); d.ellipse((x-9, y-11, x+9, y+10), fill=c); d.rectangle((x-5, y-7, x-3, y-4), fill='#ffffff')
        r = random.Random(5)
        for _ in range(110): x, y = r.randrange(W), r.randrange(160); d.rectangle((x, y, x+r.randrange(2)+1, y+1), fill=r.choice(['#ffd24a', '#b06af0', '#ffffff', '#f06a8a']))
    if down: im = Image.blend(im, Image.new('RGB', im.size, '#141a30'), .28)
    return im
def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None); g = b.new_page(); g.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); g.wait_for_function('!!window.modelDraw')
        p = {n: Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA') for n, u in g.evaluate(JS, LOOKS).items()}; b.close()
    # what they carry: a whistle and a name on the shirt, a clipboard held in both hands
    d = ImageDraw.Draw(p['coach']); d.line((40, 58, 47, 76), fill='#c8ccd8'); d.line((56, 58, 49, 76), fill='#8a90a0'); d.rectangle((45, 76, 52, 82), fill=INK); d.rectangle((46, 77, 51, 81), fill='#d8dce8'); d.point((48, 79), INK)
    d.rectangle((37, 85, 59, 93), fill='#c8323c'); tiny(d, 39, 87, 'COACH', '#fff4e0')
    p['corduroy'].paste(p['_chest'].crop((42, 62, 54, 76)), (42, 62))  # his hands meet behind the clipboard, out of sight
    d = ImageDraw.Draw(p['corduroy']); d.rectangle((31, 74, 65, 114), fill=INK); d.rectangle((32, 75, 64, 113), fill='#b07a44'); d.rectangle((35, 80, 61, 110), fill='#f4ecd8'); d.rectangle((42, 72, 54, 78), fill=INK); d.rectangle((43, 73, 53, 77), fill='#a8b0c0')
    for j in range(5): d.rectangle((38, 85+j*5, 57-(j % 2)*6, 86+j*5), fill='#a89c88')
    for x, s in ((28, 1), (61, -1)):
        for j in range(4): d.rectangle((x, 92+j*4, x+7, 96+j*4), fill=INK); d.rectangle((x+1, 93+j*4, x+6, 95+j*4), fill='#e8b088' if j % 2 else '#f0c09c')
    for n in ('x-redditino', 'xr-hype', 'xr-win', 'xr-meh', 'xr-mad', 'xr-panic', 'coach', 'corduroy'): save(p[n], n, 5)
    for m in MOOD:
        save(board(p, m), 'netboard'+m, 3); s = Image.new('RGB', (8*56, 56), '#2c2434')
        for i in range(8):
            f = p[f'ex{i}{m}']; y = f.getbbox()[1]; y = min(next(yy for yy in range(128) if any(f.getpixel((x, yy))[3] for x in range(36, 60))), 14); c = f.crop((20, y-3, 76, y+53)); s.paste(c, (i*56, 0), c)
        save(s, 'netexecs'+m, 4)
    print(sum(f.stat().st_size for f in ROOT.glob('px-*.webp'))//1024, 'KB in', len(list(ROOT.glob('px-*.webp'))), 'pictures')
main()
