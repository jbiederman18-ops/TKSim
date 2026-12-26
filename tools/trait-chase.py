#!/usr/bin/env python3
"""Trait goals (traits.js): can each one be finished on purpose, and do the ones worth more take longer?

    python3 tools/trait-chase.py                    # 36 games on Normal, ~90 s
    python3 tools/trait-chase.py --games 60         # steadier numbers
    python3 tools/trait-chase.py --only tag,show    # just these traits

Every game plays two years. Three wrestlers at a time are given a goal and booked for it every week (tools/trait-chase.js), the
rest of the show is the usual attentive bot's. For each trait it prints, by the goal's tier (a trait from another crowd is one
tier up when it softens a clash, trSoft): how many finished, the weeks it took (median and 9 in 10), the match stars the show gave up for it and the
stipulation money. "left" is a wrestler who was released, traded or signed elsewhere first.

It fails on: a trait whose finish rate is clearly under 85% (Storyteller 50%) of the wrestlers who stayed (32 weeks) — a rate the
sample could show by bad luck less than once in 100 runs; a smaller dip is only noted (--only <trait> gives it more games) — a script error, or tiers out of order
(the median bronze, silver and gold goal have to take longer in that order). The bot is a careful booker, not a perfect
one: it never plays a blood feud's own ending (Storyteller), so a straggler there isn't an impossible goal.

Storyteller asks for two finished stories, and the bot never runs an arc for it, so it only has to finish half of those.

Current baseline (v1043, goals started from zero, no head start): bronze about 6 weeks, silver 7, gold 12.
"""
import argparse, asyncio, collections, json, math, os, random, socket, statistics as st, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALL = 'mouth crowd tag dare show hilite ringg under bigm story work heatm monster subs suplex hard bleed dirty power iron mouse'.split()
ap = argparse.ArgumentParser(); ap.add_argument('--games', type=int, default=36); ap.add_argument('--only', default=''); ap.add_argument('--par', type=int, default=9)
A = ap.parse_args(); T = [t for t in A.only.split(',') if t] or ALL
PRE = open(ROOT + '/tools/balance-sim.js').read() + ';\n' + open(ROOT + '/tools/trait-chase.js').read()
CHROME = os.environ.get('CHROME_PATH')

def script(i):
    q = [(t, b) for t in T for b in ('top', 'mid')]; random.Random(i).shuffle(q)
    return ("async()=>{CH.par=3;CH.q=%s;const r=await SIM({diff:'normal',weeks:62,spend:true,checklist:true,beforeAir:CH.before});"
            "return {d:CH.done,e:(CH.err||[]).concat(r.errs.slice(0,3)),all:Object.keys(TRG)}}" % json.dumps(q))

def luck(got, n, rate):
    """the chance of got or fewer finishing out of n when the real rate is `rate`"""
    return sum(math.comb(n, i) * rate ** i * (1 - rate) ** (n - i) for i in range(got + 1))

async def run():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
    sv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '-d', ROOT, '--bind', '127.0.0.1'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(**({'executable_path': CHROME} if CHROME else {})); sem = asyncio.Semaphore(A.par)
            async def one(i):
                async with sem:
                    c = await b.new_context(); g = await c.new_page(); er = []
                    g.on('pageerror', lambda e: er.append(str(e)[:200])); g.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
                    await g.goto(f'http://127.0.0.1:{port}/index.html'); await g.wait_for_timeout(900)
                    await g.add_script_tag(content=PRE); r = await g.evaluate(script(i)); r['e'] += er; await c.close(); return r
            R = await asyncio.gather(*[one(i) for i in range(A.games)]); await b.close(); return R
    finally: sv.kill()

t0 = time.time(); R = asyncio.run(run()); D = [d for r in R for d in r['d']]; bad = []
err = collections.Counter(e for r in R for e in r['e'])
if err: bad.append(f'errors: {err.most_common(3)}')
if not A.only and set(R[0]['all']) != set(ALL): bad.append(f"this script's trait list is out of date: {set(R[0]['all']) ^ set(ALL)}")
print(f'{A.games} games, {len(D)} goals, {time.time() - t0:.0f}s')
med = {}
for k, n in ((1, 'BRONZE'), (2, 'SILVER'), (3, 'GOLD')):
    L = [d for d in D if d['tier'] == k]; ok = [d['wk'] for d in L if d['end'] == 'got']
    if not ok: continue
    med[k] = st.median(ok); print(f'\n{n}: median {med[k]:g} weeks\n  trait    need   n  done  left | weeks  9in10 | stars given up  $K')
    by = collections.defaultdict(list); [by[d['t']].append(d) for d in L]
    for t, l in sorted(by.items(), key=lambda x: st.median([d['wk'] for d in x[1] if d['end'] == 'got'] or [99])):
        g = [d for d in l if d['end'] == 'got']; w = sorted(d['wk'] for d in g) or [0]; left = sum(d['end'] == 'left' for d in l)
        print(f"  {t:8}{l[0]['need']:4}{len(l):5}{len(g):5}{left:6}  |{st.median(w):6g}{w[min(len(w) - 1, int(len(w) * .9))]:6} |{st.mean([d['cost'] for d in g] or [0]):10.1f}{st.mean([d['cash'] for d in g] or [0]):9.0f}")
for t in T:
    l = [d for d in D if d['t'] == t and d['end'] != 'left']; g = sum(d['end'] == 'got' for d in l)
    if not l: bad.append(f'{t} was never tried')
    else:
        need = .5 if t == 'story' else .85
        if luck(g, len(l), need) < .01: bad.append(f'{t}: only {g} of {len(l)} finished')
        elif g / len(l) < need: print(f'  note: {t} finished {g} of {len(l)}, under {need:.0%} but within luck for that many (--only {t} to look closer)')
if not A.only and not (med.get(1, 0) < med.get(2, 0) < med.get(3, 0)): bad.append(f'tiers out of order: {med}')
print('\n' + ('\n'.join('!! ' + b for b in bad) if bad else 'Trait goals check passed ✓')); sys.exit(bool(bad))
