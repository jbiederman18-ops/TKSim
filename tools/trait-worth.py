#!/usr/bin/env python3
"""What each trait adds (traits.js): is it a real improvement for whoever holds it, and does it match its tier?

    python3 tools/trait-worth.py              # 20 games of two seasons on Normal, ~1 min

A bot that plans its PPVs plays; one wrestler from every match is rated with and without each trait (tools/trait-worth.js). Stars a
match: "booked" as the bot booked it with no thought for the trait, "built" when the match is made for it (opponent, stipulation,
triple threat, less the cost), "any foe" against someone drawn at random. A wrestler works about 11 matches a season, so .1 is about
a star a season. It fails when a trait makes its holder's matches worse on average.

Not every trait shows here. Per use, in raw points shared by the match (9.5 to a star): Showstopper .37 stars in a singles main event,
Big Match .47 on a PPV, Tag Specialist .42 in a tag match, Mouthpiece .34-.56 a promo. Workhorse, Iron Body, Heat Magnet, Crowd Favorite and
Highlight Machine work between matches. Giving a whole roster the trait for a year (v1043, 14 games, +-27K fans): Storyteller +148K,
Mouthpiece +91K, Big Match +58K, Crowd Favorite +45K, Showstopper +44K (one holder a night), Heat Magnet +19K, Highlight Machine +14K
(4 holders); Workhorse and Iron Body cut injuries by about a half and a third.

Baseline (v1043), built / any foe, own style: Daredevil .18/.06, Storyteller .18/.27, Monster .17/.08, Submission Specialist .15/.01,
Dirty Brawler .12/0, Underdog .10/.13, Ring General .09/.12, Hard Hitter .07, Suplex Machine .05, Powerhouse .05, Bleeder .03, Mighty Mouse
0/.09. A trait from another style is worth about .1 more against any foe when it softens a clash, and nothing extra when it doesn't.
"""
import argparse, asyncio, collections, os, socket, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser(); ap.add_argument('--games', type=int, default=20); ap.add_argument('--par', type=int, default=6); A = ap.parse_args()
PRE = open(ROOT + '/tools/balance-sim.js').read() + ';\n' + open(ROOT + '/tools/trait-worth.js').read(); CHROME = os.environ.get('CHROME_PATH')
JS = """async()=>{const r=await SIM({diff:'normal',weeks:32,spend:true,checklist:true,plan:true,beforeAir:TW.before});
 return {T:TW.T,e:TW.err.concat(r.errs).slice(0,3),n:Object.fromEntries(Object.keys(TRAITS).map(t=>[t,[TRAITS[t].n,TR_TIER[t]]]))}}"""

async def run():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
    sv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '-d', ROOT, '--bind', '127.0.0.1'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(**({'executable_path': CHROME} if CHROME else {})); sem = asyncio.Semaphore(A.par)
            async def one():
                async with sem:
                    c = await b.new_context(); g = await c.new_page(); g.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
                    await g.goto(f'http://127.0.0.1:{port}/index.html'); await g.wait_for_timeout(900)
                    await g.add_script_tag(content=PRE); r = await g.evaluate(JS); await c.close(); return r
            R = await asyncio.gather(*[one() for _ in range(A.games)]); await b.close(); return R
    finally: sv.kill()

t0 = time.time(); R = asyncio.run(run()); bad = []; T = collections.defaultdict(lambda: [0] * 5)
err = collections.Counter(e for r in R for e in r['e'])
if err: bad.append(f'errors: {err.most_common(3)}')
for r in R:
    for k, v in r['T'].items(): T[k] = [a + b for a, b in zip(T[k], v)]
N = R[0]['n']; print(f'{A.games} games, {time.time() - t0:.0f}s\n')
for g, h in (('1', 'THEIR OWN STYLE, OR ANY'), ('2', "ANOTHER STYLE'S, no clash to soften (same tier)"), ('3', "ANOTHER STYLE'S, softens a clash (one tier up)")):
    print(f'{h}\n  {"trait":22}tier    n | booked  built  any foe')
    for k, v in sorted(((k, v) for k, v in T.items() if k[-1] == g), key=lambda x: (N[x[0][:-1]][1], -x[1][3] / max(1, x[1][2]))):
        n, tier = N[k[:-1]]; x = (v[1] / v[0], v[3] / max(1, v[2]), v[4] / v[0])
        print(f'  {n:22}{min(3, tier + (g == "3")):4}{v[0]:6} |{x[0]:6.2f}{x[1]:7.2f}{x[2]:8.2f}')
        if v[0] >= 100 and min(x) < -.02: bad.append(f'{n} makes matches worse (group {g}: {min(x):.2f} stars a match)')
print('\n' + ('\n'.join('!! ' + b for b in bad) if bad else 'Trait worth check passed ✓')); sys.exit(bool(bad))
