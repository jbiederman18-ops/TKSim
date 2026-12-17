#!/usr/bin/env python3
"""Publish a Photo Studio pack (the tksim-photos-N.json from Export) as the shared photos every device picks up.

    python3 tools/photo-pack.py path/to/tksim-photos-578.json

Writes build/pack/index.json plus chunk files (~6 MB each, named by content hash so a browser never serves a stale
one). packsync.js on each device reads the index and downloads only the chunks holding photos it doesn't have yet.
Each photo in the index carries a hash of its data URL (FNV-1a, same as packHash in packsync.js), which is how a
device tells "already have it", "an older pack version I can replace" and "the player's own photo, leave it" apart.
Re-run with a newer export to replace the pack; old chunks are removed from build/pack/.

The pack is served from Firebase Storage, not the repo (build/ is gitignored). After running this, upload it:
Firebase console -> Storage -> Files -> pack/ : upload every file in build/pack/ (index.json last, so no device
reads an index whose chunks aren't there yet), then delete the p-*.json files that aren't in build/pack/ any more.
"""
import json, os, sys, hashlib

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = os.path.join(ROOT, 'build', 'pack')
CHUNK = 6_000_000


def fnv(s):
    h = 0x811c9dc5
    u = s.encode('utf-16-le')  # UTF-16 code units, like charCodeAt in the browser
    for i in range(0, len(u), 2):
        h ^= u[i] | (u[i + 1] << 8)
        h = (h * 0x01000193) & 0xffffffff
    return format(h, 'x')


def main(path):
    d = json.load(open(path, encoding='utf8'))
    img = d.get('img') or d.get('__img')
    if not isinstance(img, dict):
        sys.exit("That file isn't a photo pack.")
    img = {k: v for k, v in img.items() if isinstance(v, str) and v.startswith('data:image/')
           and not k.split(':')[-1].startswith('rk')}  # created wrestlers' ids differ in every game
    # card photos and belts first, cut-outs last, so one wrestler's photos usually sit in neighbouring chunks
    keys = sorted(img, key=lambda k: (k.startswith('cut:'), k.replace('cut:', '')))
    chunks, cur, size = [], {}, 0
    for k in keys:
        if cur and size + len(img[k]) > CHUNK:
            chunks.append(cur); cur, size = {}, 0
        cur[k] = img[k]; size += len(img[k])
    if cur:
        chunks.append(cur)
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        os.remove(os.path.join(OUT, f))
    index = {'type': 'tksim-photo-pack', 'v': 1, 'n': len(img), 'chunks': []}
    for c in chunks:
        body = json.dumps(c, separators=(',', ':'))
        name = 'p-' + hashlib.sha1(body.encode()).hexdigest()[:12] + '.json'
        open(os.path.join(OUT, name), 'w', encoding='utf8').write(body)
        index['chunks'].append({'f': name, 'h': {k: fnv(v) for k, v in c.items()}})
    open(os.path.join(OUT, 'index.json'), 'w', encoding='utf8').write(json.dumps(index, separators=(',', ':')))
    print(f"{len(img)} photos in {len(chunks)} chunks, {sum(len(v) for v in img.values())/1e6:.1f} MB")
    print(f"Now upload everything in {OUT} to the pack/ folder in Firebase Storage (index.json last).")


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
