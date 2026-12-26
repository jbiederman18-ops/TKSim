#!/usr/bin/env python3
"""Is building a few stars worth what they cost? (starraise.js: star raises and star draw)

    python3 tools/star-push.py                      # 40 games of two years each way on Normal, ~5 min
    python3 tools/star-push.py --js "DRAW_F=0;DRAW_G=0"   # the same with other numbers, tried without editing the game

The same bot plays both sides of the comparison; just before each show its card is changed for its --stars biggest names. "push": they
win the title matches they're in and one of them main events. "share": they lose those title matches and someone else main events.
BASELINE
"""
import argparse, asyncio, importlib.util, os, statistics as st, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, ROOT + '/tools')
sp = importlib.util.spec_from_file_location('bs', ROOT + '/tools/balance-sweep.py'); bs = importlib.util.module_from_spec(sp); sp.loader.exec_module(bs)
ap = argparse.ArgumentParser(); ap.add_argument('--games', type=int, default=40); ap.add_argument('--weeks', type=int, default=66)
ap.add_argument('--stars', type=int, default=4); ap.add_argument('--js', default=''); ap.add_argument('--diff', default='normal'); A = ap.parse_args()
bs.SIM = bs.SIM + ";{const s=window.SIM;window.SIM=async o=>{o.beforeAir=SP.before;const r=await s(o);r.sp=SP.log;return r}}"
PRE = r""";window.SP={ids:[],log:{ch:[],x:[],d:{p:0,ai:0}},before(){const N=%d,push=%s,I=SP.ids=SP.ids.filter(id=>S.w[id]&&S.w[id].own==='p');
 ownList('p').sort((a,b)=>b.pop-a.pop).forEach(w=>{if(I.length<N&&!I.includes(w.id))I.push(w.id)});
 const T=new Set(I),has=m=>m.sides.flat().some(x=>T.has(x)),c=S.card.p,ms=c.map((s,i)=>i).filter(i=>c[i]&&c[i].k==='match'&&c[i].d&&c[i].d.sides&&validMatch(c[i].d));
 ms.forEach(i=>{const m=c[i].d;if(!m.title||isSp(m)||m.tour||ocPending(m))return;const a=m.sides.map(s=>s.some(x=>T.has(x))),k=a.filter(Boolean).length;
  if(!k||k===a.length||push&&k>1)return;const v=a.indexOf(push);if(m.winner!==v){m.winner=v;m.fin='clean';delete m.pin}});
 if(ms.length>1){const l=ms[ms.length-1];if(!isSp(c[l].d)&&push!==has(c[l].d)){const o=ms.slice(0,-1).reverse().find(i=>!isSp(c[i].d)&&has(c[i].d)===push);if(o!=null)[c[o].d,c[l].d]=[c[l].d,c[o].d]}}
 SP.log.ch.push(I.filter(isChamp).length);SP.log.x.push(I.reduce((a,id)=>a+starX(S.w[id])-1,0)/I.length)}};
{const o=window.starDraw;window.starDraw=function(i,b,q){const r=o(i,b,q);if(r)SP.log.d[b]+=r.fans;return r}};%s;"""
E = lambda l: (sum(l) / len(l), (st.variance(l) / len(l)) ** .5 if len(l) > 1 else 0)

async def main():
    bad = 0; fans = {}
    res = await asyncio.gather(*[bs.run({k: {'dir': ROOT, 'pre': PRE % (A.stars, 'true' if k == 'push' else 'false', A.js)}}, A.games, A.weeks, True, (A.diff,)) for k in ('push', 'share')])
    for k, r in zip(('push', 'share'), res):
        G = next(iter(r.values())); errs = [e for g in G for e in g['errs'] + g['perr']]; bad += len(errs)
        ss = lambda g: [s['end'] for s in g['seasons'] if s['weeks'] >= 14]
        gain = lambda b: E([st.mean(s['fansGained'][b] / 1e3 for s in ss(g)) for g in G]); fans[k] = gain('p')
        won = E([100 * st.mean((s['fans']['p'] > s['fans']['ai']) if s.get('war') == 'total' else (s['fansGained']['p'] > s['fansGained']['ai']) for s in ss(g)) for g in G])
        dr = lambda b: st.mean(g['sp']['d'][b] / 1e3 / len(ss(g)) for g in G)
        print(f"{k:6} {len(G)} games · fans a season {fans[k][0]:.0f}±{fans[k][1]:.0f}K (rival {gain('ai')[0]:.0f}K) · seasons won {won[0]:.0f}±{won[1]:.0f}% · star draw {dr('p'):.0f}K (rival {dr('ai'):.0f}K)"
              f" · belts held by the stars {st.mean(st.mean(g['sp']['ch']) for g in G):.1f} · their raise {100 * st.mean(st.mean(g['sp']['x']) for g in G):.0f}%", *errs[:3], sep='\n' if errs else '')
    d = fans['push'][0] - fans['share'][0]; se = (fans['push'][1] ** 2 + fans['share'][1] ** 2) ** .5
    ok = not bad and d > 2 * se; print(f"push - share: {d:+.0f}±{se:.0f}K fans a season"); print('Star push check passed ✓' if ok else 'Star push check FAILED: building stars is not clearly worth it' if not bad else 'Star push check FAILED: errors')
    sys.exit(0 if ok else 1)
if __name__ == '__main__': asyncio.run(main())
