#!/usr/bin/env python3
"""Measures the face, the head and the shoulders in every photo of the shared pack and writes facefit.js, so pixel pieces land
in place (pieces.js).

    python3 tools/face-fit.py          # macOS only: uses the system's own face and person finders (Vision), nothing leaves the computer

Run it after tools/photo-pack.py has written a new build/pack/. Photos with no face found (mostly masks) are left out: they get
the usual place, and the player lines the pieces up under Adjust.
"""
import base64, glob, json, math, os, statistics, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SWIFT = r'''
import Vision
import AppKit
let dir=CommandLine.arguments[1]
for f in try! FileManager.default.contentsOfDirectory(atPath:dir).sorted() where f.hasSuffix(".jpg") { autoreleasepool {
 guard let im=NSImage(contentsOfFile:dir+"/"+f), let cg=im.cgImage(forProposedRect:nil,context:nil,hints:nil) else {return}
 let W=Double(cg.width),H=Double(cg.height),sz=CGSize(width:W,height:H)
 let r=VNDetectFaceLandmarksRequest(); try? VNImageRequestHandler(cgImage:cg).perform([r])
 guard let o=(r.results ?? []).max(by:{$0.boundingBox.height<$1.boundingBox.height}),let m=o.landmarks,
  let l=m.leftEye?.pointsInImage(imageSize:sz),let e=m.rightEye?.pointsInImage(imageSize:sz),let c=m.faceContour?.pointsInImage(imageSize:sz),!l.isEmpty,!e.isEmpty,!c.isEmpty else {return}
 func mid(_ p:[CGPoint])->(Double,Double){(p.map{Double($0.x)}.reduce(0,+)/Double(p.count),H-p.map{Double($0.y)}.reduce(0,+)/Double(p.count))}
 let a=mid(l),b=mid(e),low=c.min(by:{$0.y<$1.y})!,x=480/W,y=640/H
 /* the person's outline, read as rows of a 480x640 card */
 let q=VNGeneratePersonSegmentationRequest(); q.qualityLevel = .accurate; q.outputPixelFormat=kCVPixelFormatType_OneComponent8
 try? VNImageRequestHandler(cgImage:cg).perform([q]); guard let pb=q.results?.first?.pixelBuffer else {return}
 CVPixelBufferLockBaseAddress(pb,.readOnly); defer{CVPixelBufferUnlockBaseAddress(pb,.readOnly)}
 let mw=CVPixelBufferGetWidth(pb),mh=CVPixelBufferGetHeight(pb),st=CVPixelBufferGetBytesPerRow(pb),px=CVPixelBufferGetBaseAddress(pb)!.assumingMemoryBound(to:UInt8.self)
 func on(_ X:Double,_ Y:Double)->Bool{let i=Int(X/480*Double(mw)),j=Int(Y/640*Double(mh));return i>=0&&j>=0&&i<mw&&j<mh&&px[j*st+i]>127}
 func span(_ X:Double,_ Y:Double)->(Double,Double){var l=X,r=X;while on(l-2,Y){l-=2};while on(r+2,Y){r+=2};return (l,r)}
 let ex=(a.0+b.0)/2*x,ey=(a.1+b.1)/2*y,cx=Double(low.x)*x,cy=(H-Double(low.y))*y,d=max(30,hypot(cx-ex,cy-ey))
 var top=ey;while top>0&&(on(ex,top-2)||on(ex-10,top-2)||on(ex+10,top-2)){top-=2}
 let hd=span(ex,ey-(ey-top)*0.4)
 var sh=(cx,cx),wide:[(Double,(Double,Double))]=[];var yy=cy+d*0.15;while yy<min(636,cy+d*1.35){let s=span(cx,yy);wide.append((yy,s));if s.1-s.0>sh.1-sh.0{sh=s};yy+=4}
 let sy=wide.first(where:{$0.1.1-$0.1.0>=(sh.1-sh.0)*0.72})?.0 ?? cy+d*0.4
 print(f.dropLast(4),a.0*x,a.1*y,b.0*x,b.1*y,Double(low.x)*x,(H-Double(low.y))*y,Double(o.boundingBox.minX)*480,Double(o.boundingBox.width)*480,o.yaw?.doubleValue ?? 0,top,hd.0,hd.1,sh.0,sh.1,sy)
}}
'''


def pack_hash(s):  # packHash() in packsync.js
    x = 0x811c9dc5
    for c in s.encode('latin1'):
        x = ((x ^ c) * 0x01000193) & 0xffffffff
    return format(x, 'x')


def main():
    keys = []
    with tempfile.TemporaryDirectory() as t:
        parts = [os.path.join(t, f'img{i}') for i in range(4)]
        for d in parts: os.mkdir(d)
        for f in glob.glob(os.path.join(ROOT, 'build/pack/p-*.json')):
            for k, v in json.load(open(f)).items():
                if k.startswith(('cut:', 'belt:')): continue
                with open(os.path.join(parts[len(keys) % 4], f'{len(keys)}.jpg'), 'wb') as o: o.write(base64.b64decode(v.split(',', 1)[1]))
                keys.append((k, pack_hash(v)))
        src = os.path.join(t, 'f.swift')
        with open(src, 'w') as o: o.write(SWIFT)
        exe = os.path.join(t, 'f')
        subprocess.run(['swiftc', '-O', src, '-o', exe], check=True, capture_output=True)
        with ThreadPoolExecutor(4) as pool:
            out = '\n'.join(pool.map(lambda d: subprocess.run([exe, d], check=True, capture_output=True, text=True).stdout.strip(), parts))
    if not keys: raise SystemExit('build/pack/ is empty: run tools/photo-pack.py first')
    rows = [(int(p[0]), [float(x) for x in p[1:]]) for p in (l.split() for l in out.splitlines())]
    mid = lambda v: ((v[0] + v[2]) / 2, (v[1] + v[3]) / 2)
    chin = lambda v: math.hypot(v[4] - mid(v)[0], v[5] - mid(v)[1])
    ratio = statistics.median(v[7] / chin(v) for _, v in rows if chin(v) > 20)
    lines = []
    for n, v in rows:
        mx, my = mid(v)
        # 133: from the eyes to the chin on the pixel figure. A turned head has more of its skull behind it.
        s = (.55 * chin(v) + .45 * v[7] / ratio) / 133
        x = (mx + v[6] + v[7] / 2) / 2 - (16 * s * math.copysign(1, v[8]) if abs(v[8]) > .5 else 0)
        t = math.degrees(math.atan2(v[3] - v[1], v[2] - v[0])) * .85
        # the head pieces: over the skull (or the real hair), measured across the forehead and up to its top
        top, hl, hr, sl, sr, sy = v[9:15]
        wide = (hr - hl) / 2
        if wide > 20:
            big = wide > 100 * s                       # a lot of hair, or a hand beside the head: lean on the face
            hx = x + max(-34 * s, min(34 * s, (hl + hr) / 2 - x)) * (.35 if big else 1)
            hs = max(s, min(s * (1.14 if big else 1.24), max(wide / 86, (my - top) / 118)))
        else:
            hx, hs = x, s
        # the outfit: across the shoulders
        cx, cy, half = v[4], v[5], max(0, (sr - sl) / 2)
        bx = x + max(-60, min(60, (sl + sr) / 2 - x)) * .6
        lines.append(f'{keys[n][0]}|{keys[n][1]}|{round(x)}|{round(my)}|{round(max(45, min(180, s * 100)))}|{round(max(-22, min(22, t)))}|{round(hx)}|{round(hs * 100)}|{round(bx)}|{round(half)}|{round(cy)}|{round(sy)}')
    with open(os.path.join(ROOT, 'facefit.js'), 'w') as o:
        o.write("""/* Where the face sits in each photo of the shared pack (v971), so a pixel hairstyle or outfit lands in the right place (pieces.js).
   One line a photo: its key | the photo's hash (packHash: a player's own photo never matches) | the face's middle, across | the
   eye line, down (both on a 480x640 card) | its size in % of the pixel face | its tilt in degrees | the head's middle, across, and
   its size in % (hair and hats) | the shoulders' middle, across, half their width, the chin and the shoulder line, down (outfits).
   Written by tools/face-fit.py from build/pack/; run it again when the pack changes. */
const FACEFIT_RAW=`""" + '\n'.join(sorted(lines)) + '`;\n')
    print(f'{len(lines)} faces measured, {len(keys) - len(lines)} photos with no face found')


main()
