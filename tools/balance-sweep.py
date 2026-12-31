#!/usr/bin/env python3
"""Balance sweep: plays full seasons headlessly with an automated GM and prints a comparison table.

The bot books with the in-game "Suggest the rest" assistant and makes promo/match calls, contract and crisis decisions
with the same rules the offline rival uses, so differences between versions show up as drift in the numbers.

    pip install playwright && python3 -m playwright install chromium
    python3 tools/balance-sweep.py                       # this checkout, 20 games x 2 seasons per difficulty
                                                         # (~5 min with --compare; --diff normal ~2 min)
    python3 tools/balance-sweep.py --compare <commit>    # also run an older commit side by side (fetched if needed)
    python3 tools/balance-sweep.py --compare <commit> --only fans,money    # more rows: any whose name holds one of these words
    python3 tools/balance-sweep.py --full                # every measure, season by season (~30 KB: rarely worth reading whole)
    python3 tools/balance-sweep.py --engaged             # also a hands-on booker (stips, finishes, run-ins)
    python3 tools/balance-sweep.py --planner             # also a GM who plans every PPV the way the rival does
    python3 tools/balance-sweep.py --lazy                # also a GM who only taps Suggest and ignores the checklist
    python3 tools/balance-sweep.py --frugal              # the bot never buys production (it does by default, like the rival)

The default bot clears the Needs your attention checklist (promises, clauses, defenses, the weekly goal, the network
mandate), answers the office line, then taps Suggest the rest — an attentive player who leaves the creative booking to the
assistant.
It prints a short table: each measure's average over the seasons played, ± the margin a rerun of the same code could move it (99%).
With --compare (or --pre and the other variants) the last column is the change, and * marks one that luck
would almost never make (3.5 standard errors: about 1 table in 50 of identical code shows one). A change without a * may be luck: play more --games before reading anything into it. Win rates are the noisiest row; fans and stars settle
much sooner.
--compare runs the same bot on both builds, so it is meaningful from v260 (highlight reels) on.

--diff normal runs one difficulty; a variant's 'pre' script runs before the bot: --pre NAME=JS adds one (handy for testing a constant).

--seasons counts 16-week seasons (two a year). Baselines below that say "--seasons 1" were run when it meant a 41-week block, which
is two of them: use --seasons 2 to compare.
v895: a season is 16 weeks (two a year), so --compare against v894 or older sets a 16-week season beside a 40-week one;
six normal games then: you won every season, ~400-430K fans a season, 4-5 mandates offered, 0 errors.

Current baseline (compare new numbers against these; every older run, v354-v831, is in docs/balance-history.md — read it
only when you need an old number):
v919 the rival plans its PPVs. 10-20 games, --seasons 1 (41 weeks = two full 16-week seasons), seasons won S1/S2 (small samples, +-10%):
  Easy:   rookie 80/80%, default 90/100%.   Normal: rookie 0/0%, moderate 36/50%, default 77/77%.
  Hard:   moderate ~0/17%, default ~18/28%.  Fans gained a season: you ~370-400K (default), the rival ~280/220K Easy, ~350/320K
  Normal, ~470/380K Hard. Hard's rival is in the red ~0-.4 weeks a season (it keeps a smaller cushion, RIVAL_BOLD).
v932 with --planner (plans its PPVs; closest to a good player), --seasons 1, 20 games (Easy 10), seasons won S1/S2, default -> planner:
  Easy 90/100 -> 100/100%.   Normal 65/55 -> 90/90%.   Hard 20/25 -> 30/55%.
  5* PPV main events: default 1-3%, planner 30-64%, the rival 42-86%. 5* across all PPV matches: 3-8%, 19-23%, 12-38%.
v935 made the climb to 5* steeper (STAR_TOPK .25 -> .18). Normal, old and new side by side, 20 games x 2 seasons with the planner:
  5* PPV main events: planner 55 -> 25%, the rival 82 -> 51%. Seasons won 35/40 -> 36/40.
v937, the default command (both seasons together, 40 games: two runs of the same code pooled), default bot:
  Easy:   seasons won 100%, fans gained 419K you / 256K the rival, stars 4.00 / 3.88.
  Normal: seasons won ~71%, fans gained 390K / 347K, stars 3.95 / 3.90.
  Hard:   seasons won ~29%, fans gained 392K / 411K, stars 3.96 / 4.00.
v1078 three open belts a show, against v1077, default bot, Normal, 40 games x 2 seasons: seasons won 61 -> 66%, fans 406 -> 399K you / 394 -> 375K
  the rival, stars the same. (Without the double fans for a delivered defense, deliverFans, you gained ~48K fewer a season.)
v1059 star raises (starraise.js) and WAGE_K .6 -> .3, two years (4 seasons) against v1058, default bot. Judge money over two years,
  a standard playthrough. Normal, 24 games: re-signing someone at 88+ popularity $143K -> $170K in year one, $161K -> $202K in year two;
  all renewals together the same (~$1.1M, then ~$2.0M). Seasons won, old -> new: Easy 94 -> 94%, Normal 68 -> 67%, Hard (48 games) ~24 -> ~16%
  (within luck).
v1119 everyone starts with one trait and the GM's own picks are gone, against v1118, 28 games: stars about .1 lower and fans gained a season
  ~20-45K fewer for both sides on every difficulty; seasons won within luck: Easy 93 -> 98%, Normal 71 -> 66%, Hard 11 -> 16%.
"""
import argparse, asyncio, json, os, shutil, socket, statistics as st, subprocess, sys, time
from oldbuild import checkout

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIM = open(os.path.join(ROOT, 'tools', 'balance-sim.js')).read()
ALLPRE = ''  # --all-pre


# skill levels: the chance each checklist step gets done in a week (balance-sim.js opt.stepP), plus resting and arcs.
# The default bot does every step every week and picks opponents with the match preview (an expert's discipline);
# --engaged books hands-on on top of that; --lazy does none of it.
ROOKIE = {'stepP': {'promises': .7, 'clauses': .5, 'trials': .4, 'arcs': .8, 'directions': .5, 'defenses': .6, 'goal': .2, 'mandate': .2, 'chant': .2, 'promos': .3},
          'restP': .5, 'arcSlots': 1}
MODERATE = {'stepP': {'promises': .95, 'clauses': .85, 'trials': .7, 'arcs': .95, 'directions': .8, 'defenses': .8, 'goal': .5, 'mandate': .6, 'chant': .5, 'promos': .6},
            'restP': .85, 'arcSlots': 2}


def port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p


async def run(variants, games, weeks, spend=True, diffs=('easy', 'normal', 'hard')):
    from playwright.async_api import async_playwright
    srv, results = [], {}
    for v in variants.values():
        v['port'] = port()
        srv.append(subprocess.Popen([sys.executable, '-m', 'http.server', str(v['port']), '-d', v['dir'], '--bind', '127.0.0.1'],
                                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL))
    time.sleep(1)
    try:
        async with async_playwright() as p:
            exe = os.environ.get('CHROME_PATH')
            b = await p.chromium.launch(**({'executable_path': exe} if exe else {}))
            sem = asyncio.Semaphore(6)

            async def one(name, diff):
                v = variants[name]
                async with sem:
                    ctx = await b.new_context(); pg = await ctx.new_page(); perr = []
                    pg.on('pageerror', lambda e: perr.append(str(e)[:200]))
                    pg.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
                    try:
                        await pg.goto(f"http://127.0.0.1:{v['port']}/index.html"); await pg.wait_for_timeout(800)
                        if ALLPRE and v.get('dir') == ROOT: await pg.add_script_tag(content=ALLPRE)
                        if v.get('pre'): await pg.add_script_tag(content=v['pre'])
                        await pg.add_script_tag(content=SIM)
                        r = await pg.evaluate(f"SIM({{diff:'{diff}',weeks:{weeks},spend:{str(spend).lower()},engaged:{str(v.get('engaged', False)).lower()},crude:{str(v.get('crude', False)).lower()},checklist:{str(v.get('checklist', True)).lower()},skip:{json.dumps(v.get('skip', []))},pitch:{json.dumps(v.get('pitch'))},...{json.dumps(v.get('opt', {}))}}})")
                    except Exception as e:
                        r = {'seasons': [], 'errs': ['runner: ' + str(e)[:200]]}
                    r['perr'] = perr; results.setdefault(f'{name}|{diff}', []).append(r); await ctx.close()
            await asyncio.gather(*[one(n, d) for n in variants for d in diffs for _ in range(games)])
            await b.close()
    finally:
        for s in srv: s.kill()
    return results


def summary(results, base, only=''):
    """the short table: one number a game (its seasons averaged), then the mean over games and a 99% margin"""
    won = lambda s: 1 if (s['end']['fans']['p'] > s['end']['fans']['ai'] if s['end'].get('war') == 'total' else s['end']['fansGained']['p'] > s['end']['fansGained']['ai']) else 0
    mains = lambda b: lambda s: (lambda l: st.mean([q[0] >= 5 for q in l]) * 100 if l else None)([q for q in s.get('ppv' + b, []) if q[1]])
    mand = lambda s: sum(v[1] for v in (s.get('mdp') or {}).values())
    ROWS = [('seasons won %', lambda s: won(s) * 100), ('nights won %', lambda s: 100 * s['wins'] / s['weeks']),
            ('show stars, you', lambda s: st.mean(s['rp'])), ('show stars, rival', lambda s: st.mean(s['rai'])),
            ('fans gained K, you', lambda s: s['end']['fansGained']['p'] / 1000), ('fans gained K, rival', lambda s: s['end']['fansGained']['ai'] / 1000),
            ('money $K, you', lambda s: s['end']['money']['p']), ('money $K, rival', lambda s: s['end']['money']['ai']),
            ('PPV mains 5★ %, you', mains('p')), ('PPV mains 5★ %, rival', mains('ai')),
            ('morale', lambda s: s['end']['mor']['p']), ('injured a week', lambda s: s['injP'] / s['weeks']), ('median popularity', lambda s: s['end']['medPop'])]
    MORE = [('weeks in the red, you', lambda s: s.get('redWk', 0)), ('weeks in the red, rival', lambda s: s.get('redWkAI', 0)), ('payroll $K a week', lambda s: s['end']['payroll']['p']),
            ('match stars', lambda s: st.mean(s['matchStars']) if s['matchStars'] else None), ('promo stars', lambda s: st.mean(s['promoStars']) if s['promoStars'] else None),
            ('popularity 85+', lambda s: s['end']['pop85']), ('title changes', lambda s: s['titleChanges']), ('mandates met', mand), ('arcs paid off', lambda s: (s['end'].get('arcs') or {}).get('paid', 0)),
            ('stipulation money $K a week', lambda s: s.get('stipPc', 0) / s['weeks'])]
    if only: ROWS = [r for r in ROWS + MORE if any(x.strip().lower() in r[0].lower() for x in only.split(','))]
    if not ROWS: print('--only matched no row; it can match:', ', '.join(r[0] for r in MORE)); return
    def stat(key, f):
        g = [[x for x in (f(s) for s in r['seasons'] if s['weeks'] >= 14) if x is not None] for r in results.get(key, [])]
        g = [st.mean(x) for x in g if x]
        return (st.mean(g), (st.variance(g) if len(g) > 1 else 0) / len(g), len(g)) if g else None
    names = [base] + [n for n in dict.fromkeys(k.split('|')[0] for k in results) if n != base]
    for diff in dict.fromkeys(d for d in ('easy', 'normal', 'hard') if any(k.endswith('|' + d) for k in results)):
        n0 = stat(f'{base}|{diff}', ROWS[0][1])
        print(f"{diff.upper()} ({n0[2] if n0 else 0} games each)".ljust(28) + base.rjust(15) + ''.join(f'{n[:15]:>17}{"change":>10}' for n in names[1:]))
        for lbl, f in ROWS:
            a = stat(f'{base}|{diff}', f)
            if not a: continue
            d = 0 if abs(a[0]) >= 100 else 1 if abs(a[0]) >= 10 else 2
            line = f'  {lbl:<26}' + f'{a[0]:.{d}f} ±{2.6 * a[1] ** .5:.{d}f}'.rjust(15)
            for n in names[1:]:
                b = stat(f'{n}|{diff}', f)
                if not b: line += f'{"-":>17}{"":>10}'; continue
                ch, mg = b[0] - a[0], 3.5 * (a[1] + b[1]) ** .5  # stricter than the ± shown: ~40 rows a table would star one by luck every few runs at 99%
                line += f'{b[0]:.{d}f} ±{2.6 * b[1] ** .5:.{d}f}'.rjust(17) + (f'{ch:+.{d}f}' + ('*' if abs(ch) > mg and mg else ' ')).rjust(10)
            print(line)
        print()
    short = {k: sum(not [s for s in r['seasons'] if s['weeks'] >= 14] for r in G) for k, G in results.items()}
    if any(short.values()): print('games that never finished a season (left out):', {k: v for k, v in short.items() if v})


def errors(results):
    bad = [e for G in results.values() for g in G for e in g['errs'] + g['perr']]
    print('errors:', len(bad)); [print('  ' + e) for e in bad[:10]]
    return len(bad)


def table(results):
    m = lambda x: round(st.mean(x), 2) if x else '-'
    rows = []
    for key in sorted(results):
        G = results[key]; errs = sum(len(g['errs']) + len(g['perr']) for g in G)
        for sn in sorted({s['season'] for g in G for s in g['seasons']}):
            S = [s for g in G for s in g['seasons'] if s['season'] == sn and s['weeks'] >= 14]
            if not S: continue
            E = [s['end'] for s in S]
            rows.append({'variant|difficulty': key, 'season': sn, 'n': len(S),
                         'show★ you': m([st.mean(s['rp']) for s in S]), 'show★ rival': m([st.mean(s['rai']) for s in S]),
                         'weeks won': m([s['wins'] / s['weeks'] for s in S]),
                         'fans gained K you': m([e['fansGained']['p'] / 1000 for e in E]), 'fans gained K rival': m([e['fansGained']['ai'] / 1000 for e in E]),
                         'seasons won': m([1 if (e['fans']['p'] > e['fans']['ai'] if e.get('war') == 'total' else e['fansGained']['p'] > e['fansGained']['ai']) else 0 for e in E]),
                         'bank $K you': m([e['money']['p'] for e in E]), 'bank $K rival': m([e['money']['ai'] for e in E]), 'payroll $K/wk you': m([e['payroll']['p'] for e in E]),
                         'released': m([s.get('cuts', 0) for s in S]), 'payouts $K': m([s.get('payout', 0) for s in S]),
                         'pop 90+': m([e['pop90'] for e in E]), 'pop 85+': m([e['pop85'] for e in E]), 'pop 80+': m([e['pop80'] for e in E]),
                         'median pop': m([e['medPop'] for e in E]), 'morale': m([e['mor']['p'] for e in E]),
                         'injured/wk': m([s['injP'] / s['weeks'] for s in S]), 'checklist/wk': m([s.get('checklist', 0) / s['weeks'] for s in S]), 'promo★': m([st.mean(s['promoStars']) for s in S if s['promoStars']]),
                         **{f'{n} {w}': m([x for s in S for x in [f(q) for q in s.get('ppv' + b, []) if q[1] or n.startswith('PPV 5')]]) for w, b in (('you', 'p'), ('rival', 'ai')) for n, f in (('PPV main★', lambda q: q[0]), ('PPV main 5★', lambda q: q[0] >= 5), ('PPV 5★', lambda q: q[0] >= 5))},
                         **({'planned/season': m([s.get('planN', 0) for s in S]), 'planned: signed': m([s['planSigned'] / s['planN'] if s.get('planSigned') else 0 for s in S if s.get('planN')]), 'planned: heat': m([s['planHeat'] / s['planN'] for s in S if s.get('planN')])} if any(s.get('planN') for s in S) else {}),
                         'match★': m([st.mean(s['matchStars']) for s in S if s['matchStars']]), 'title changes': m([s['titleChanges'] for s in S]), 'reels you': m([e.get('reels',0) for e in E]), 'reels blood feud': m([e.get('reelsBlood',0) for e in E]),
                         **({('fans ' + g + ' K'): m([e['fb']['p'].get(g, 0) / 1000 for e in E if e.get('fb')]) for g in ('cas', 'tech', 'blood', 'flip', 'chaos', 'beef')} if any(e.get('fb') for e in E) else {}),
                         **({('show gain ' + k): m([e['fbd'].get(k, 0) / 1000 for e in E if e.get('fbd')]) for k in ('p.cas', 'p.tech', 'p.blood', 'p.flip', 'p.chaos', 'p.beef', 'ai.cas', 'ai.tech', 'ai.blood', 'ai.flip', 'ai.chaos', 'ai.beef')} if any(e.get('fbd') for e in E) else {}),
                         **({'arcs started': m([e['arcs']['started'] for e in E]), 'arcs paid': m([e['arcs']['paid'] for e in E]), 'arcs great': m([e['arcs']['great'] for e in E]), 'breakthroughs': m([e['arcs'].get('brk', 0) for e in E]), 'arcs failed': m([e['arcs']['failed'] for e in E])} if any(e.get('arcs') for e in E) else {}),
                         **({'arc wrestler pop': m([e['arcs'].get('pop', 0) for e in E]), 'arc spend $K': m([e['arcs'].get('cost', 0) for e in E]), 'midcard → 75+': m([e['rise']['up70'] for e in E if e.get('rise')]), 'new 85+ stars': m([e['rise']['star'] for e in E if e.get('rise')]), 'pop gain under 75': m([e['rise']['gain'] for e in E if e.get('rise')])} if any(e.get('arcs') for e in E) else {}),
                         'stips/show you': m([s.get('stipP', 0) / s['weeks'] for s in S]), 'stip $K/wk you': m([s.get('stipPc', 0) / s['weeks'] for s in S]), 'stip $K/wk rival': m([s.get('stipAIc', 0) / s['weeks'] for s in S]),
                         'B&G price': m([s.get('bngPrice', 0) for s in S if s.get('bngPrice')]), 'bank at B&G': m([s.get('bankBng', 0) for s in S if s.get('bngPrice')]), 'B&G you': m([s.get('bngPc', 0) for s in S]), 'B&G rival': m([s.get('bngAI', 0) for s in S]), 'min bank you': m([s.get('minBank', 0) for s in S]), 'min bank rival': m([s.get('minBankAI', 0) for s in S]),
                         'rival roster': m([s['aiW'][-1][4] for s in S if s.get('aiW')]), 'rival payroll': m([s['aiW'][-1][2] for s in S if s.get('aiW')]), 'weeks red you': m([s.get('redWk', 0) for s in S]), 'weeks red rival': m([s.get('redWkAI', 0) for s in S]), 'max advance you': m([s.get('adv', 0) for s in S]), 'max advance rival': m([s.get('advAI', 0) for s in S]),
                         'mandates offered you': m([sum(v[0] for v in (s.get('mdp') or {}).values()) for s in S]), 'mandates met you': m([sum(v[1] for v in (s.get('mdp') or {}).values()) for s in S]),
                         'mandates offered rival': m([sum(v[0] for v in (s.get('mdai') or {}).values()) for s in S]), 'mandates met rival': m([sum(v[1] for v in (s.get('mdai') or {}).values()) for s in S]),
                         'buzz you': m([e['buzz']['p'] for e in E if e.get('buzz')]), 'buzz rival': m([e['buzz']['ai'] for e in E if e.get('buzz')]),
                         'errors': errs})
    if not rows: print('no complete seasons'); return
    keys = list(dict.fromkeys(k for r in rows for k in r))
    for k in keys: print(f'{k:>20} ' + ' '.join(f'{str(r.get(k, "-")):>16}' for r in rows))
    # each network mandate: how often it was handed out and how often it was delivered (you / rival), all seasons together
    print()
    for key in sorted(results):
        for side, lbl in (('mdp', 'you'), ('mdai', 'rival')):
            T = {}
            for g in results[key]:
                for s in g['seasons']:
                    for k, v in (s.get(side) or {}).items():
                        t = T.setdefault(k, [0, 0, 0]); t[0] += v[0]; t[1] += v[1]; t[2] += v[2]
            if T: print(f'mandates {key} {lbl}: ' + ' · '.join(f'{k} {v[1]}/{v[0]}' for k, v in sorted(T.items())))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--games', type=int, default=20); ap.add_argument('--seasons', type=int, default=2, help='16-week seasons to play (two a year)')
    ap.add_argument('--full', action='store_true', help='every measure, season by season, instead of the short table')
    ap.add_argument('--only', default='', metavar='WORDS', help='just the rows whose name holds one of these comma-separated words, from a longer list')
    ap.add_argument('--compare', help='an older commit/tag to run side by side')
    ap.add_argument('--diff', choices=['easy', 'normal', 'hard'], help='one difficulty only (faster)')
    ap.add_argument('--frugal', action='store_true', help='the bot never buys production')
    ap.add_argument('--engaged', action='store_true', help='also a hands-on booker (stips, finishes, run-ins, title challenges) to compare with Suggest the rest')
    ap.add_argument('--lazy', action='store_true', help='also a GM who only taps Suggest the rest and ignores the checklist')
    ap.add_argument('--allstars', action='store_true', help='also the default bot on the All Stars roster')
    ap.add_argument('--noarcs', action='store_true', help='also the default bot without arcs (it keeps two running otherwise)')
    ap.add_argument('--rookie', action='store_true', help='also a first-season player: keeps most promises, books about half of the rest of the checklist, rests half the tired, one arc, picks opponents by popularity')
    ap.add_argument('--moderate', action='store_true', help='also a regular player: handles most of the checklist but not all, rests most of the tired, two arcs, picks opponents by popularity')
    ap.add_argument('--arclow', action='store_true', help='also the default bot giving arcs to its least popular wrestlers first (it picks upper-midcard first otherwise)')
    ap.add_argument('--lengths', action='store_true', help='also the default bot re-signing everyone to short deals, and to long ones')
    ap.add_argument('--all-pre', default='', metavar='JS', help='JS run on the page first for every variant (try a setting on every skill level)')
    ap.add_argument('--pre', action='append', default=[], metavar='NAME=JS', help='also the default bot with JS run on the page first (e.g. --pre "fa1=AIQ.hard.fa=1"); repeatable')
    ap.add_argument('--planner', action='store_true', help='also a GM who plans each PPV: picks its matches early, builds and signs them, books the best one last (with --engaged, a hands-on one too)')
    ap.add_argument('--reckless', action='store_true', help='also a GM who chases every big free agent 40%% over on salary and cuts people to make room (with --compare, on both builds)')
    a = ap.parse_args()
    variants = {'current': {'dir': ROOT}}
    if a.engaged: variants['engaged'] = {'dir': ROOT, 'engaged': True}
    if a.lazy: variants['lazy'] = {'dir': ROOT, 'checklist': False}
    if a.allstars: variants['allstars'] = {'dir': ROOT, 'opt': {'as': True}}
    if a.noarcs: variants['noarcs'] = {'dir': ROOT, 'opt': {'arcs': False}}
    if a.arclow: variants['arclow'] = {'dir': ROOT, 'opt': {'arcLow': True}}
    if a.rookie: variants['rookie'] = {'dir': ROOT, 'crude': True, 'opt': ROOKIE}
    if a.moderate: variants['moderate'] = {'dir': ROOT, 'crude': True, 'opt': MODERATE}
    if a.planner: variants['planner'] = {'dir': ROOT, 'opt': {'plan': True}}
    if a.engaged and a.planner: variants['engaged-planner'] = {'dir': ROOT, 'engaged': True, 'opt': {'plan': True}}
    if a.engaged and a.noarcs: variants['engaged-noarcs'] = {'dir': ROOT, 'engaged': True, 'opt': {'arcs': False}}
    if a.lengths: variants['short'] = {'dir': ROOT, 'opt': {'len': 'short'}}; variants['long'] = {'dir': ROOT, 'opt': {'len': 'long'}}
    global ALLPRE; ALLPRE = a.all_pre
    for x in a.pre: n, _, js = x.partition('='); variants[n] = {'dir': ROOT, 'pre': js}
    if a.reckless: variants['reckless'] = {'dir': ROOT, 'opt': {'reckless': True}}
    wt = None
    if a.compare:
        wt = checkout(a.compare)
        variants[a.compare] = {'dir': wt}
        if a.reckless: variants['reckless-' + a.compare] = {'dir': wt, 'opt': {'reckless': True}}
    try:
        t = time.time(); res = asyncio.run(run(variants, a.games, a.seasons * 17, not a.frugal, (a.diff,) if a.diff else ('easy', 'normal', 'hard')))
        print(f'{sum(len(v) for v in res.values())} games in {round(time.time() - t)}s\n')
        table(res) if a.full else summary(res, a.compare or 'current', a.only)
        expected = {(name + '|' + diff) for name in variants for diff in ((a.diff,) if a.diff else ('easy', 'normal', 'hard'))}
        incomplete = {}
        for key in sorted(expected):
            group = res.get(key, [])
            short = sum(sum(s['weeks'] >= 14 for s in r['seasons']) < a.seasons for r in group)
            if len(group) != a.games or short:
                incomplete[key] = {'games': len(group), 'expected': a.games, 'short_games': short}
        if incomplete:
            print('incomplete simulation samples:', incomplete)
        bad = errors(res)
    finally:
        if wt: shutil.rmtree(wt, ignore_errors=True)
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
