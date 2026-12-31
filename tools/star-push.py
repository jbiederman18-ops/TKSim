#!/usr/bin/env python3
"""Can you win with a few built stars, a star-heavy roster or a shared spotlight? (starraise.js: star raises and star draw)

    python3 tools/star-push.py                      # 32 games of two years each way on Normal, ~6 min
    python3 tools/star-push.py --js "DRAW_F=0;DRAW_G=0"   # the same with other numbers, tried without editing the game

The same bot plays each way; just before each show its card is changed for its biggest names.
  few    the usual draft; the 4 biggest win the title matches they're in, and one of them main events
  heavy  the usual draft, then signs the biggest names it can carry with spare money; the 8 biggest take turns in the main event
  share  the usual draft; the 4 biggest lose their title matches and someone else main events
No way should run away with it: it fails when the best is more than --gap K fans a season ahead of the worst, past what luck explains.
Baseline (v1192, the default command), fans a season and seasons won: few 369K 62%, heavy 367K 73%, share 352K 59%, each +-7K and
+-6%; few is 17+-9K ahead of share. Star draw brings the player 42K, 33K and 19K of those. (v1062: 405K, 398K and 390K. Easy 413K,
410K, 397K; Hard 388K, 386K, 374K.)
Taking the most popular name that fits with every draft pick (opt draft 'stars') is a poor way
to build a star-heavy roster: 385K, 46%.
"""
import argparse, asyncio, importlib.util, os, statistics as st, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, ROOT + '/tools')
sp = importlib.util.spec_from_file_location('bs', ROOT + '/tools/balance-sweep.py'); bs = importlib.util.module_from_spec(sp); sp.loader.exec_module(bs)
ap = argparse.ArgumentParser(); ap.add_argument('--games', type=int, default=32); ap.add_argument('--weeks', type=int, default=66)
ap.add_argument('--gap', type=int, default=20); ap.add_argument('--only', default='few,heavy,share'); ap.add_argument('--js', default=''); ap.add_argument('--diff', default='normal'); A = ap.parse_args()
bs.SIM = bs.SIM + ";{const s=window.SIM;window.SIM=async o=>{o.beforeAir=SP.before;const r=await s(o);r.sp=SP.log;return r}}"
PRE = r""";window.SP={ids:[],log:{ch:[],x:[],big:[],pay:[],bank:[],d:{p:0,ai:0}},before(){const N=%d,push=%s,turns=%s,I=SP.ids=SP.ids.filter(id=>S.w[id]&&S.w[id].own==='p');
 ownList('p').sort((a,b)=>b.pop-a.pop).forEach(w=>{if(I.length<N&&!I.includes(w.id))I.push(w.id)});
 const T=new Set(I),has=m=>m.sides.flat().some(x=>T.has(x)),c=S.card.p,ms=c.map((s,i)=>i).filter(i=>c[i]&&c[i].k==='match'&&c[i].d&&c[i].d.sides&&validMatch(c[i].d));
 if(!turns)ms.forEach(i=>{const m=c[i].d;if(!m.title||isSp(m)||m.tour||ocPending(m))return;const a=m.sides.map(s=>s.some(x=>T.has(x))),k=a.filter(Boolean).length;
  if(!k||k===a.length||push&&k>1)return;const v=a.indexOf(push);if(m.winner!==v){m.winner=v;m.fin='clean';delete m.pin}});
 if(ms.length>1){const l=ms[ms.length-1],last=SP.last||(SP.last={}),old=i=>Math.max(...c[i].d.sides.flat().filter(x=>T.has(x)).map(x=>AW()-(last[x]??-9)));if(!isSp(c[l].d)&&(turns||push!==has(c[l].d))){let o=ms.slice(0,-1).reverse().filter(i=>!isSp(c[i].d)&&has(c[i].d)===push);if(turns)o=o.filter(i=>!has(c[l].d)||old(i)>old(l)).sort((a,b)=>old(b)-old(a));o=o[0];if(o!=null)[c[o].d,c[l].d]=[c[l].d,c[o].d]}c[l].d.sides.flat().forEach(x=>last[x]=AW())}
 SP.log.big.push(ownList('p').filter(w=>w.pop>=85).length);SP.log.pay.push(payroll('p'));SP.log.bank.push(S.money.p);SP.log.ch.push(I.filter(isChamp).length);SP.log.x.push(I.reduce((a,id)=>a+starX(S.w[id])-1,0)/I.length)}};
{const o=window.starDraw;window.starDraw=function(i,b,q){const r=o(i,b,q);if(r)SP.log.d[b]+=r.fans;return r}};%s;"""
E = lambda l: (sum(l) / len(l), (st.variance(l) / len(l)) ** .5 if len(l) > 1 else 0)

WAYS = {'few': (4, 'true', 'false', {}), 'heavy': (8, 'true', 'true', {'invest': 1}), 'share': (4, 'false', 'false', {})}

async def main():
    bad = 0; fans = {}; ways = [k for k in WAYS if k in A.only.split(',')]
    res = await asyncio.gather(*[bs.run({k: {'dir': ROOT, 'pre': PRE % (*WAYS[k][:3], A.js), 'opt': WAYS[k][3]}}, A.games, A.weeks, True, (A.diff,)) for k in ways])
    for k, r in zip(ways, res):
        G = next(iter(r.values())); errs = [e for g in G for e in g['errs'] + g['perr']]; bad += len(errs)
        ss = lambda g: [s['end'] for s in g['seasons'] if s['weeks'] >= 14]
        gain = lambda b: E([st.mean(s['fansGained'][b] / 1e3 for s in ss(g)) for g in G]); fans[k] = gain('p')
        won = E([100 * st.mean((s['fans']['p'] > s['fans']['ai']) if s.get('war') == 'total' else (s['fansGained']['p'] > s['fansGained']['ai']) for s in ss(g)) for g in G])
        dr = lambda b: st.mean(g['sp']['d'][b] / 1e3 / len(ss(g)) for g in G); av = lambda q: st.mean(st.mean(g['sp'][q]) for g in G)
        print(f"{k:6} {len(G)} games · fans a season {fans[k][0]:.0f}±{fans[k][1]:.0f}K (rival {gain('ai')[0]:.0f}K) · seasons won {won[0]:.0f}±{won[1]:.0f}% · star draw {dr('p'):.0f}K (rival {dr('ai'):.0f}K)"
              f" · 85+ stars {av('big'):.1f} · belts {av('ch'):.1f} · raise {100 * av('x'):.0f}% · payroll {av('pay'):.0f} · bank {av('bank'):.0f}, ends {st.mean(g['sp']['bank'][-1] for g in G):.0f}, weeks in the red {100 * st.mean(st.mean(x < 0 for x in g['sp']['bank']) for g in G):.0f}%", *errs[:3], sep='\n' if errs else '')
    hi, lo = max(fans, key=lambda k: fans[k][0]), min(fans, key=lambda k: fans[k][0]); d = fans[hi][0] - fans[lo][0]; se = (fans[hi][1] ** 2 + fans[lo][1] ** 2) ** .5
    ok = not bad and d - se <= A.gap; print(f"best to worst: {hi} is {d:.0f}±{se:.0f}K fans a season ahead of {lo}")
    print('Star push check passed ✓' if ok else 'Star push check FAILED: errors' if bad else f'Star push check FAILED: {hi} runs away with it')
    sys.exit(0 if ok else 1)
if __name__ == '__main__': asyncio.run(main())
