#!/usr/bin/env python3
"""Measures clipping in the main event finishes (bout.js): plays every move with eight pairs of bodies, the last four badly mismatched, and reports how far the two bodies sink
into each other or the mat, worst moment of each move. python3 tools/bout-check.py [move ...]   (~20 s; needs playwright)
"deep" is the share of the finish where a torso, leg or head is more than a third of its thickness inside the other body."""
import functools, http.server, os, sys, threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
# the file's own pieces, handed out for the check only
SRC = (ROOT/'bout.js').read_text().replace('Object.assign(window,{boutPlay', 'window.__b={pathOf,steps,bodyOf,fit,MOVES,when,poses,stand,limbs,gap,apart,body,kitOf,crown,LIMBS,B};Object.assign(window,{boutPlay')
JS = r'''async([mv,flat])=>{const q=__b,M=await q.body(),PAIRS=[['Burgerman','Goth Faze'],['Goth Faze','Burgerman'],['Rudy, from','One Man'],['Helllga','Seven Samurai'],['Long Way Down','Lil Gary'],['Rudy, from','Brick Hardly'],['Goth Faze','Turtle'],['Trukk','Tallglass']],N=q.LIMBS.map(l=>Object.keys(q.B).find(k=>q.B[k]===l[0])).concat('Head'),out=[];
 for(const [i,j] of PAIRS){const f=n=>sbsMake(sbsCast().find(l=>l.includes(n))),a={id:1,kit:await q.kitOf(f(i))},b={id:2,kit:await q.kitOf(f(j))},K=q.fit(await q.body(),q.MOVES[mv].k(),a.kit,b.kit),end=K[K.length-1][0]-.35;const T0=performance.now();if(!flat){K.dz=await q.apart(M,K,a,b,end);K.ft=[a,b].map((f,i)=>q.steps(M,K,i+1,q.bodyOf(M,f.kit),end+.35))}const ms=performance.now()-T0;
  let deep=0,n=0,worst=[0],mat=[0];for(let t=.6;t<end;t+=.05){const [pa,pb]=q.poses(K,t);q.stand(M,b,pb,null);q.stand(M,a,pa,{X:b.g.X,R:b.g.R,at:b.at,k:b.bd.thick});const A=q.limbs(M,a,a.g,a.at),C=q.limbs(M,b,b.g,b.at);let bad=0;
   A.forEach((p,x)=>C.forEach((r,y)=>{if(p[3]<.8||r[3]<.8)return;const d=((p[2]+r[2])-q.gap(p[0],p[1],r[0],r[1]))/Math.min(p[2],r[2]);if(d>.35)bad=1;if(d>worst[0])worst=[d,t,N[x]+'>'+N[y]]}));n++;deep+=bad;
   for(const f of[a,b]){const y=q.crown(f)+f.at[1];if(y<mat[0])mat=[y,t]}}
  out.push([deep/n,worst,mat,ms])}return out}'''
# the tag team moves (boutteam.js), three at a time: winner, loser, partner. Overlaps count for any two of the three, from when the move starts
TEAM = r'''async mv=>{const q=__b,M=await q.body(),SETS=[['Village Pope','Guetta','Brick Hardly'],['Brick Hardly','One Man','Shrimp'],['Long Way Down','Shrimp','Lil Gary'],['Goth Faze','The Tooth','Pencil'],['Rudy, from','Turtle','Helllga'],['Burgerman','Goth Faze','Breadn']],out=[],N=q.LIMBS.map(l=>Object.keys(q.B).find(k=>q.B[k]===l[0])).concat('Head');
 for(const S of SETS){const W=S.map(n=>sbsMake(sbsCast().find(l=>l.includes(n)))),z=sbsMake(sbsCast().find(l=>l.includes('Zang'))),k=await Promise.all(W.map(w=>q.kitOf(w))),T0=performance.now(),K=await q.pathOf(M,{w:W[0],l:W[1],move:mv,more:[{w:W[2],ally:true},{w:z,ally:false}]},k[0],k[1],k[2]),ms=performance.now()-T0,c=K.crowd[0].K,f=k.map((kit,i)=>({id:i+1,kit})),win=K.find(e=>e[3]&&e[3].win)[0];let deep=0,n=0,worst=[0],mat=[0];
  for(let t=c.sh.from;t<win-.3;t+=.05){const [pa,pb]=q.poses(K,t);q.stand(M,f[1],pb,null);const b=f[1],g={X:b.g.X,R:b.g.R,at:b.at,k:b.bd.thick};q.stand(M,f[0],pa,g);q.stand(M,f[2],q.when(c,t,1),g);const L=f.map(e=>q.limbs(M,e,e.g,e.at));let bad=0;
   for(const [i,j] of[[0,1],[2,1],[0,2]])L[i].forEach((p,x)=>L[j].forEach((r,y)=>{if(p[3]<.8||r[3]<.8)return;const d=((p[2]+r[2])-q.gap(p[0],p[1],r[0],r[1]))/Math.min(p[2],r[2]);if(d>.35)bad=1;if(d>worst[0])worst=[d,t-K.gap,'WLP'[i]+N[x]+'>'+'WLP'[j]+N[y]]}));n++;deep+=bad;for(const e of f){const y=q.crown(e)+e.at[1];if(y<mat[0])mat=[y,t]}}
  out.push([deep/n,worst,mat,ms])}return out}'''
TAGS = __import__('re').findall(r"^ (\w+):\{s:'tag'", (ROOT/'boutteam.js').read_text(), 8)
def run(moves):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None); g = b.new_page()
        g.route('**/bout.js', lambda r: r.fulfill(body=SRC, content_type='text/javascript'))
        g.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); g.wait_for_function('window.__b&&window.sbsCast&&window.modelDraw&&window.BOUT&&!!BOUT.teamPath', timeout=40000)
        r = {m: g.evaluate(TEAM, m) if m in TAGS else g.evaluate(JS, [m, '--flat' in sys.argv]) for m in moves or g.evaluate('Object.keys(__b.MOVES)')}; b.close(); return r
if __name__ == '__main__':
    want = [a for a in sys.argv[1:] if a[0] != '-']
    names = want or __import__('re').findall(r"^ (\w+):\{s:'", SRC, 8) + 'ladder table chair cage dog coffin clutch'.split() + TAGS  # the match types' (boutspec.js); the other weapons swing like the chair
    with ThreadPoolExecutor(4) as ex: res = {k: v for d in ex.map(run, [names[i::4] for i in range(4) if names[i::4]]) for k, v in d.items()}
    tot = 0
    for m in names:
        r = res[m]; tot += sum(x[0] for x in r)/len(r); w = max(r, key=lambda x: x[1][0]); f = min(r, key=lambda x: x[2][0])
        print(f"{m:12s} deep {' '.join(f'{x[0]*100:3.0f}%' for x in r)}   worst {w[1][0]:.2f} at {w[1][1]:.2f} {w[1][2]}   mat {f[2][0]:.2f}")
    print(f'{len(names)} moves, deep {tot/len(names)*100:.1f}% of the time; working out the path took up to {max(x[3] for r in res.values() for x in r):.0f} ms')
