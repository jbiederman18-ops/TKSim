#!/usr/bin/env python3
"""Publish a Photo Studio pack (the tksim-photos-N.json from Export) as the shared photos every device picks up.

    pip install pillow
    python3 tools/photo-pack.py path/to/tksim-photos-578.json     # about a minute
    python3 tools/photo-pack.py --live                            # rebuild from the first (JPEG) pack online

Writes build/pack/index2.json plus b-*.bin files, named by content hash so a browser never serves a stale one. Every
photo becomes a WebP (a fifth of the size at the same dimensions). A photo that is already a WebP came out of this tool
once, so it is kept as it is: an export from a device never loses quality twice.

A .bin file is the pictures' bytes one after another; the index lists them: [key, hash, bytes, a cut-out's mark].
The hash is that of the finished data URL (FNV-1a, same as packHash in packsync.js), which is how a device tells
"already have it", "an older pack version I can replace" and "the player's own photo, leave it" apart. A photo can be
listed twice: first a small version, then the real one, which is always the last. Order: every wrestler (the
best-known first) and belt in small files, then the full-size cards, belts, and the cut-outs last.

facefit.js knows faces by their photo's hash: this adds the new hashes to its lines. For new photos run tools/face-fit.py next.

The pack is served from Firebase Storage, not the repo (build/ is gitignored). After running this, upload it:
Firebase console -> Storage -> Files -> pack/ : upload every b-*.bin file in build/pack/, then index2.json last, so no
device reads an index whose files aren't there yet. Then delete the b-*.bin files that aren't in build/pack/ any more.
LEAVE index.json and the p-*.json files alone: that is the first pack (JPEG), still used by browsers without WebP.
"""
import base64, concurrent.futures, hashlib, io, json, os, re, sys, unicodedata, urllib.error, urllib.parse, urllib.request
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = os.path.join(ROOT, 'build', 'pack')
Q, SMALL_Q, SMALL_W, BELT_W = 82, 70, 240, 300
FIRST, REST = 900_000, 2_000_000  # bytes a file: small ones first, so photos show soon on a slow connection
EMPTY = 'data:image/webp;base64,'


def fnv(s):  # packHash in packsync.js
    h = 0x811c9dc5
    for c in s.encode('latin1'):
        h = ((h ^ c) * 0x01000193) & 0xffffffff
    return format(h, 'x')


def tk(url):  # tkOf in cut.js: which card photo a cut-out belongs to
    h = 5381
    for c in f'{len(url)}:{url[-24:]}':
        h = (h * 33 + ord(c)) & 0xffffffff
    s = ''
    while h:
        h, r = divmod(h, 36)
        s = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + s
    return s or '0'


def raw(url):
    return base64.b64decode(url.split(',', 1)[1])


def webp(im, q):
    b = io.BytesIO()
    im.save(b, 'WEBP', quality=q, method=6, alpha_quality=95, use_sharp_yuv=True)
    return b.getvalue()


def convert(item):
    """the picture as WebP, and a small one if it's big enough to be worth sending twice"""
    k, url = item
    data = raw(url)
    im = Image.open(io.BytesIO(data))
    alpha = im.mode in ('RGBA', 'LA', 'PA') or 'transparency' in im.info
    im = im.convert('RGBA' if alpha else 'RGB')
    full = data if url.startswith('data:image/webp') else webp(im, Q)
    w = BELT_W if k.startswith('belt:') else SMALL_W
    small = None
    if not k.startswith('cut:') and im.width > w * 1.2:
        small = webp(im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), SMALL_Q)
    return k, full, small


def live(f):
    b = re.search(r'storageBucket:\s*"([^"]+)"', open(os.path.join(ROOT, 'firebase-config.js')).read())[1]
    with urllib.request.urlopen(f'https://firebasestorage.googleapis.com/v0/b/{b}/o/{urllib.parse.quote("pack/" + f, safe="")}?alt=media') as r:
        return json.load(r)


def best_known():
    """the main roster's ids, best first (stub() in title.js)"""
    t = open(os.path.join(ROOT, 'index.html'), encoding='utf8').read()
    l = []
    for x in re.search(r'const RAW ?=`(.*?)`', t, re.S)[1].strip().split('\n'):
        c = x.strip().split('|')
        n = ''.join(ch for ch in unicodedata.normalize('NFD', c[0]) if not unicodedata.combining(ch))
        l.append((-(float(c[4]) * .5 + float(c[5]) * .2 + float(c[6]) * .3), re.sub(r'[^a-z0-9]+', '-', n.lower()).strip('-')))
    return [i for _, i in sorted(l)]


def files(items, size):
    out, cur, n = [], [], 0
    for it in items:
        if cur and n + len(it[1]) > size:
            out.append(cur); cur, n = [], 0
        cur.append(it); n += len(it[1])
    return out + [cur] if cur else out


def main(path):
    if path == '--live':
        img = {}
        for c in live('index.json')['chunks']:
            img.update(live(c['f']))
    else:
        d = json.load(open(path, encoding='utf8'))
        img = d.get('img') or d.get('__img')
    if not isinstance(img, dict):
        sys.exit("That file isn't a photo pack.")
    img = {k: v for k, v in img.items() if isinstance(v, str) and v.startswith('data:image/')
           and not k.split(':')[-1].startswith('rk')}  # created wrestlers' ids differ in every game
    # a device exported before its downloads had finished: its small versions must never become the real photos
    try:
        now = {}
        early = set()
        for f in live('index2.json')['files']:
            for p in f['p']:
                if p[0] in now: early.add((p[0], now[p[0]]))
                now[p[0]] = p[1]
        bad = [k for k, v in img.items() if (k, fnv(v)) in early]
        if bad:
            sys.exit(f"{len(bad)} photos in this export are still the small versions ({', '.join(bad[:5])}…). Open the game on that device, let the photos finish downloading, and export again.")
    except urllib.error.HTTPError as e:
        if e.code != 404: raise
    # a cut-out must have been made from the card photo beside it (cut.js drops any other)
    stray = [k for k, v in img.items() if k.startswith('cut:') and (k[4:] not in img or f';tk={tk(img[k[4:]])};' not in v[:60])]
    for k in stray:
        del img[k]
    if stray:
        print('left out, cut from another photo:', ', '.join(stray))
    with concurrent.futures.ProcessPoolExecutor() as ex:
        done = list(ex.map(convert, img.items(), chunksize=8))
    full = {k: f for k, f, _ in done}
    small = {k: s for k, _, s in done if s}
    url = {k: EMPTY + base64.b64encode(v).decode() for k, v in full.items()}
    mark = {k: tk(url[k[4:]]) for k in full if k.startswith('cut:')}
    for k, m in mark.items():
        url[k] = f'data:image/webp;tk={m};base64,' + url[k][len(EMPTY):]
    hashes = {k: fnv(u) for k, u in url.items()}
    known = {k: i for i, k in enumerate(best_known())}
    order = lambda k: (3 if k.startswith('cut:') else 2 if k.startswith('belt:') else 1 if k.startswith('as:') or k not in known else 0, known.get(k, 0), k)
    entry = lambda k: (k, full[k], hashes[k], mark.get(k))
    first, rest, cuts, prev = [], [], [], {}
    for k in sorted(full, key=order):
        if k.startswith('cut:'):
            cuts.append(entry(k))
        elif k in small:
            prev[k] = fnv(EMPTY + base64.b64encode(small[k]).decode())
            first.append((k, small[k], prev[k], None)); rest.append(entry(k))
        else:
            first.append(entry(k))
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if re.fullmatch(r'b-[0-9a-f]+\.bin|index2\.json', f):
            os.remove(os.path.join(OUT, f))
    index = {'type': 'tksim-photo-pack', 'v': 2, 'n': len(full), 'files': []}
    size = []
    for group, n in ((first, FIRST), (rest, REST), (cuts, REST)):
        size.append(sum(len(x[1]) for x in group))
        for part in files(group, n):
            body = b''.join(x[1] for x in part)
            name = 'b-' + hashlib.sha1(body).hexdigest()[:12] + '.bin'
            open(os.path.join(OUT, name), 'wb').write(body)
            index['files'].append({'f': name, 'p': [[k, h, len(b)] + ([m] if m else []) for k, b, h, m in part]})
    open(os.path.join(OUT, 'index2.json'), 'w', encoding='utf8').write(json.dumps(index, separators=(',', ':')))
    # facefit.js: the same photo under its new hashes
    p = os.path.join(ROOT, 'facefit.js')
    t = open(p, encoding='utf8').read()

    def line(m):
        k, hs = m[2], m[3].split('/')
        if k not in full or not {fnv(img[k]), hashes[k]} & set(hs):
            return m[0]
        return m[1] + k + '|' + '/'.join(dict.fromkeys(hs + [h for h in (hashes[k], prev.get(k)) if h])) + '|'
    t2 = re.sub(r'(^|`)([a-z0-9:-]+)\|([0-9a-f/]+)\|', line, t, flags=re.M)
    if t2 != t:
        open(p, 'w', encoding='utf8').write(t2)
    print(f'{len(full)} photos in {len(index["files"])} files: first look {size[0]/1e6:.1f} MB, full size {size[1]/1e6:.1f} MB, cut-outs {size[2]/1e6:.1f} MB')
    print(f'Now upload the .bin files in {OUT} to pack/ in Firebase Storage, then index2.json last. Leave index.json and the p-*.json files there.')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
