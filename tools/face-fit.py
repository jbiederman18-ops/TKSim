#!/usr/bin/env python3
"""Measures the face, the head and the shoulders in every photo of the shared pack and writes facefit.js, so pixel pieces
(pieces.js) and arc props (props.js) land in place.

    pip install mediapipe opencv-python-headless
    python3 tools/face-fit.py            # ~30 s; everything runs on this computer, no photo leaves it
    python3 tools/face-fit.py --fetch    # first downloads the live pack into build/pack/ (public, ~22 MB)

Run it after tools/photo-pack.py has written a new build/pack/. It fetches two small finder models into build/models/ once.
A face is only believed where a head can be: in the top of the photo and of a plausible size (a bare chest can pass for a face).
What no finder can read, mostly masks, is measured by eye in HAND; a photo still without a face is listed at the end: add a line
for it, then look at real cards.
"""
import base64, json, math, multiprocessing, os, re, statistics, sys, urllib.parse, urllib.request
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PACK, MODELS = os.path.join(ROOT, 'build/pack'), os.path.join(ROOT, 'build/models')
MP = 'https://storage.googleapis.com/mediapipe-models/'
MODEL = {'face.task': MP + 'face_landmarker/face_landmarker/float16/latest/face_landmarker.task',
         'person.tflite': MP + 'image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite'}
# by eye, on a 480x640 card: between the eyes x,y | chin x,y | upper lip x,y | tilt (degrees, clockwise) | head left, right, top
HAND = {
    'abyss': (235, 168, 225, 270, 215, 213, 0, 205, 345, 70),
    'as:finn-balor': (183, 180, 190, 262, 182, 215, -3, 140, 270, 55),
    'axiom': (238, 160, 237, 262, 238, 212, 0, 158, 315, 40),
    'bandido': (212, 182, 212, 300, 212, 238, 0, 130, 300, 40),
    'dragon-lee': (205, 160, 222, 283, 212, 224, 8, 140, 310, 45),
    'dralistico': (235, 200, 235, 310, 233, 245, 0, 155, 318, 60),
    'dustin-rhodes': (231, 126, 234, 255, 234, 185, 0, 148, 328, 15),
    'el-clon': (230, 165, 230, 277, 230, 215, 0, 150, 310, 25),
    'evil-uno': (218, 190, 235, 305, 230, 250, -11, 125, 318, 35),
    'great-muta': (258, 135, 245, 258, 250, 178, 6, 165, 345, 45),
    'hechicero': (268, 160, 285, 278, 290, 210, 3, 118, 325, 35),
    'hologram': (245, 165, 245, 270, 243, 208, 0, 158, 328, 15),
    'jushin-thunder-liger': (260, 210, 262, 290, 260, 246, 5, 200, 335, 110),
    'kane': (222, 185, 228, 297, 226, 240, 0, 130, 335, 40),
    'komander': (225, 155, 218, 290, 226, 208, 4, 175, 330, 50),
    'luchasaurus': (227, 135, 225, 260, 226, 195, 0, 150, 310, 40),
    'mascara-dorada': (222, 172, 268, 290, 246, 232, -14, 130, 335, 35),
    'mistico': (238, 180, 237, 300, 238, 235, 0, 152, 335, 30),
    'penta': (218, 195, 222, 303, 221, 243, 0, 135, 310, 40),
    'serpentico': (265, 185, 282, 300, 276, 238, -8, 155, 330, 35),
    'smash': (135, 137, 160, 275, 143, 188, 0, 72, 225, 40),
    'the-beast-mortos': (240, 165, 235, 285, 240, 235, 0, 135, 340, 50),
}


def get(url, to):
    with urllib.request.urlopen(url) as r: d = r.read()
    with open(to, 'wb') as o: o.write(d)


def fetch_pack():
    os.makedirs(PACK, exist_ok=True)
    b = re.search(r'storageBucket:\s*"([^"]+)"', open(os.path.join(ROOT, 'firebase-config.js')).read())[1]
    u = lambda f: f'https://firebasestorage.googleapis.com/v0/b/{b}/o/{urllib.parse.quote("pack/" + f, safe="")}?alt=media'
    get(u('index2.json'), os.path.join(PACK, 'index2.json'))
    for c in json.load(open(os.path.join(PACK, 'index2.json')))['files']: get(u(c['f']), os.path.join(PACK, c['f']))


def read_pack():
    """every card photo of the pack: {key: (data URL, its hashes: first the real one, then the small version's)}"""
    out = {}
    p = os.path.join(PACK, 'index2.json')
    for c in json.load(open(p))['files'] if os.path.exists(p) else []:
        b, at = open(os.path.join(PACK, c['f']), 'rb').read(), 0
        for k, h, n, *_ in c['p']:
            if not k.startswith(('cut:', 'belt:')):
                out[k] = 'data:image/webp;base64,' + base64.b64encode(b[at:at + n]).decode(), [h] + (out[k][1] if k in out else [])
            at += n
    return out


def old_hashes():
    """the hashes already in facefit.js, oldest first: phones can still hold an earlier version of a photo that hasn't changed"""
    t = open(os.path.join(ROOT, 'facefit.js'), encoding='utf8').read()
    return {k: h.split('/') for k, h in re.findall(r'(?:^|`)([a-z0-9:-]+)\|([0-9a-f/]+)\|', t, re.M)}


def measure(items):
    """for each photo: its hash, the face's points and the head's and shoulders' edges, all on a 480x640 card"""
    import cv2, mediapipe as mp, numpy as np
    from mediapipe.tasks.python import vision as V, BaseOptions as B
    cv2.setNumThreads(1)
    model = lambda f: B(model_asset_path=os.path.join(MODELS, f))
    finder = V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=model('face.task'), num_faces=4,
        min_face_detection_confidence=.3, min_face_presence_confidence=.3))
    person = V.ImageSegmenter.create_from_options(V.ImageSegmenterOptions(base_options=model('person.tflite'), output_category_mask=True))
    pic = lambda a: mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(a))
    out = []
    for key, url in items:
        im = cv2.imdecode(np.frombuffer(base64.b64decode(url.split(',', 1)[1]), np.uint8), cv2.IMREAD_COLOR)
        im = cv2.cvtColor(cv2.resize(im, (480, 640), interpolation=cv2.INTER_CUBIC), cv2.COLOR_BGR2RGB)

        def faces(x0, y0, w, h, z):
            a = im[y0:y0 + h, x0:x0 + w]
            if z != 1: a = cv2.resize(a, None, fx=z, fy=z, interpolation=cv2.INTER_CUBIC)
            l = [np.array([[p.x * w + x0, p.y * h + y0] for p in f]) for f in finder.detect(pic(a)).face_landmarks]
            ok = [f for f in l if f[[33, 263], 1].mean() < 350 and 24 < math.dist(f[[33, 263]].mean(0), f[152]) < 215]
            return min(ok, key=lambda f: f[:, 1].mean()) if ok else None
        f = None
        if key not in HAND:
            f = faces(0, 0, 480, 640, 1)
            for y in (0, 60):
                if f is None: f = faces(70, y, 340, 340, 3)
        if key in HAND:
            ex, ey, cx, cy, lx, ly, t, hl, hr, top = HAND[key]
            r = dict(e=(ex, ey), c=(cx, cy), l=(lx, ly), t=t, o=ex, b=ly + (cy - ly) * .42)
        elif f is not None:
            m = lambda *i: f[list(i)].mean(0)
            le, re_ = m(33, 133, 159, 145), m(263, 362, 386, 374)
            e = (le + re_) / 2
            r = dict(e=tuple(e), c=tuple(f[152]), l=tuple(m(0, 0, 2)), t=math.degrees(math.atan2(re_[1] - le[1], re_[0] - le[0])),
                     o=(f[234][0] + f[454][0]) / 2, b=f[17][1], j=tuple(map(tuple, f[[234, 454, 172, 397]])))
        else:
            out.append((key, None)); continue
        # 0 backdrop, 1 hair, 2 body, 3 face, 4 clothes, 5 something else
        parts = person.segment(pic(im)).category_mask.numpy_view().squeeze()
        mask = parts > 0

        def span(X, Y):
            X, Y = int(X), int(Y); l = r_ = X
            while l - 2 >= 0 and mask[Y, l - 2]: l -= 2
            while r_ + 2 < 480 and mask[Y, r_ + 2]: r_ += 2
            return l, r_
        (ex, ey), (cx, cy) = r['e'], r['c']
        d = max(24, math.dist(r['e'], r['c']))
        if key not in HAND:
            top = ey
            while top > 2 and any(mask[int(top - 2), min(479, max(0, int(ex + q)))] for q in (0, -10, 10)): top -= 2
            hl, hr = span(ex, ey - (ey - top) * .4)
        sh, wide, y = (cx, cx), [], cy + d * .15
        while y < min(636, cy + d * 1.35):
            s = span(cx, y); wide.append((y, s))
            if s[1] - s[0] > sh[1] - sh[0]: sh = s
            y += 4
        sy = next((q for q, s in wide if s[1] - s[0] >= (sh[1] - sh[0]) * .72), cy + d * .4)
        # a spot to stand on: the top of the shoulder on the right, clear of the head
        px = min(425, max(cx, ex) + d * 1.08)
        tops = []
        for q in (-12, 0, 12):
            col = np.isin(parts[int(ey):, int(min(479, px + q))], (2, 4, 5)).nonzero()[0]
            if len(col): tops.append(ey + col[0])
        py = min(sy + d * .35, sorted(tops)[len(tops) // 2]) if tops else sy
        r.update(px=px, py=py, top=top, hl=hl, hr=hr, sl=sh[0], sr=sh[1], sy=sy)
        out.append((key, {k: v if k == 'j' else tuple(map(float, v)) if isinstance(v, tuple) else float(v) for k, v in r.items()}))
    return out


def line(key, h, v):
    (ex, ey), (cx, cy), (lx, ly) = v['e'], v['c'], v['l']
    s = math.dist(v['e'], v['c']) / 133 * 1.03                      # 133: from the eyes to the chin on the pixel figure
    x = ex + (v['o'] - ex) * .5                                     # a turned head has more of its skull behind it
    t = v['t'] * .85
    # the head pieces: over the skull (or the real hair), measured across the forehead and up to its top
    wide = (v['hr'] - v['hl']) / 2
    if wide > 20:
        big = wide > 100 * s                                        # a lot of hair, or a hand beside the head: lean on the face
        hx = x + max(-34 * s, min(34 * s, (v['hl'] + v['hr']) / 2 - x)) * (.35 if big else 1)
        hs = max(s, min(s * (1.14 if big else 1.24), max(wide / 86, (ey - v['top']) / 118)))
    else:
        hx, hs = x, s
    # the outfit: across the shoulders
    half = max(0, (v['sr'] - v['sl']) / 2)
    bx = x + max(-60, min(60, (v['sl'] + v['sr']) / 2 - x)) * .6
    # how far out the face goes on each side, along its own tilt: by the ears, then the jaw (facial hair)
    a = math.radians(max(-22, min(22, t)))
    out = [(p[0] - x) * math.cos(a) + (p[1] - ey) * math.sin(a) for p in v['j']] if 'j' in v else [-82 * s, 82 * s, -74 * s, 74 * s]
    n = [x, ey, max(20, min(180, s * 100)), max(-22, min(22, t)), hx, hs * 100, bx, half, cy, v['sy'], lx, ly, v['px'], v['py'], v['b'], cx] + out
    return '|'.join([key, h] + [str(round(q)) for q in n])


def main():
    if '--fetch' in sys.argv: fetch_pack()
    os.makedirs(MODELS, exist_ok=True)
    for f, u in MODEL.items():
        if not os.path.exists(os.path.join(MODELS, f)): get(u, os.path.join(MODELS, f))
    pack, old = read_pack(), old_hashes()
    items = sorted((k, v) for k, (v, _) in pack.items())
    # a photo whose real version is already listed is the same picture: its older versions stay listed
    hashes = {k: '/'.join(dict.fromkeys((old[k] if h[0] in old.get(k, []) else []) + h)) for k, (_, h) in pack.items()}
    if not items: raise SystemExit('build/pack/ is empty: run tools/photo-pack.py first, or pass --fetch')
    n = min(4, os.cpu_count() or 1)
    with multiprocessing.get_context('spawn').Pool(n) as pool:
        got = dict(r for l in pool.map(measure, [items[i::n] for i in range(n)]) for r in l)
    lines = [line(k, hashes[k], got[k]) for k, v in items if got[k]]
    with open(os.path.join(ROOT, 'facefit.js'), 'w') as o:
        o.write("""/* Where the face sits in each photo of the shared pack (v971), so a pixel hairstyle or outfit (pieces.js) and an arc's prop
   (props.js) land in the right place.
   One line a photo: its key | its hashes (packHash: a player's own photo never matches; one for each version the pack has had) | the face's middle, across | the
   eye line, down (both on a 480x640 card) | its size in % of the pixel face | its tilt in degrees | the head's middle, across, and
   its size in % (hair and hats) | the shoulders' middle, across, half their width, the chin and the shoulder line, down (outfits)
   | the upper lip, across and down | the top of the shoulder on the right, across and down
   | the bottom of the lower lip, down | the chin, across | how far the face reaches
   left and right of its middle by the ears, then at the jaw (facial hair).
   Written by tools/face-fit.py from build/pack/; run it again when the pack changes. */
const FACEFIT_RAW=`""" + '\n'.join(sorted(lines)) + '`;\n')
    none = [k for k, _ in items if not got[k]]
    print(f'{len(lines)} faces measured' + (f'; no face found, add a line to HAND: {", ".join(none)}' if none else ', every photo ✓'))


if __name__ == '__main__': main()
