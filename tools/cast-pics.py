#!/usr/bin/env python3
"""Draws every Battle for Meatopia wrestler (SBS_RAW, sbs.js) with models.js and packs the pictures into cast.webp, so their cards
show at once instead of being drawn one by one on the player's device. cast.js says which look each picture is of: a look that isn't
in it (a changed line, an edited or created wrestler) is drawn live, so forgetting to run this only costs speed.

Run it after changing sbs.js, looks.js, prints.js, models.js or bodies.webp:   python3 tools/cast-pics.py   (~1 min; needs playwright and Pillow)
--check only says whether cast.js still matches."""
import base64, functools, http.server, io, json, os, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
W, H, COLS = 96, 128, 16

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None)
        pages = []
        for _ in range(4):
            g = b.new_page(); g.goto(f'http://127.0.0.1:{srv.server_port}/index.html')
            g.wait_for_function('window.modelDraw&&window.lookPacked&&window.sbsCast', timeout=30000); pages.append(g)
        keys = pages[0].evaluate('sbsCast().map(l=>lookPacked.key(sbsMake(l)))')
        if '--check' in sys.argv:
            have = set(pages[0].evaluate('lookPacked.keys()')); miss = [i for i, k in enumerate(keys) if k not in have]
            print(f'{len(keys)-len(miss)} of {len(keys)} cast pictures are current' + (' ✓' if not miss else ': run tools/cast-pics.py')); b.close(); sys.exit(1 if miss else 0)
        n = len(keys); sheet = Image.new('RGBA', (W*COLS, H*-(-n//COLS)))
        js = '''async([from,step])=>{const o=[],L=sbsCast();for(let i=from;i<L.length;i+=step){const w=sbsMake(L[i]),u=await modelDraw({g:sexOf(w)},w.look[w.al]),im=new Image();im.src=u;await im.decode();const c=document.createElement('canvas');c.width=96;c.height=128;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(im,0,0,96,128);o.push([i,c.toDataURL()]);URL.revokeObjectURL(u)}return o}'''
        for k, g in enumerate(pages): g.evaluate(f'window.__r=null;({js})([{k},4]).then(r=>window.__r=r,e=>window.__r=String(e.stack||e))&&0')
        for g in pages:
            g.wait_for_function('window.__r!==null', timeout=180000); r = g.evaluate('window.__r')
            if isinstance(r, str): sys.exit(r)
            for i, d in r: sheet.paste(Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))), (i % COLS*W, i//COLS*H))
        b.close()
    sheet.save(ROOT/'cast.webp', lossless=True, quality=100, method=6)
    (ROOT/'cast.js').write_text('/* made by tools/cast-pics.py: the look each picture in cast.webp is of, in order */\nwindow.CAST_PICS=' + json.dumps(keys, separators=(',', ':')) + ';\n')
    print(n, 'pictures,', (ROOT/'cast.webp').stat().st_size//1024, 'KB')
main()
