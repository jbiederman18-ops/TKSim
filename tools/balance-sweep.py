#!/usr/bin/env python3
"""Balance sweep: plays full seasons headlessly with an automated GM and prints a comparison table.

The bot books with the in-game "Suggest the rest" assistant and makes promo/match calls, contract and crisis decisions
with the same rules the offline rival uses, so differences between versions show up as drift in the numbers.

    pip install playwright && python3 -m playwright install chromium
    python3 tools/balance-sweep.py                       # this checkout, 10 games x 2 seasons per difficulty (~1 min)
    python3 tools/balance-sweep.py --compare <commit>    # also run an older commit side by side (fetched if needed)
    python3 tools/balance-sweep.py --engaged             # also a hands-on booker (stips, finishes, run-ins)
    python3 tools/balance-sweep.py --lazy                # also a GM who only taps Suggest and ignores the checklist
    python3 tools/balance-sweep.py --frugal              # the bot never buys production (it does by default, like the rival)

The default bot clears the Needs your attention checklist (promises, clauses, defenses, the weekly goal, the network
mandate), answers the office line, then taps Suggest the rest — an attentive player who leaves the creative booking to the
assistant.
--compare runs the same bot on both builds, so it is meaningful from v260 (highlight reels) on.

--diff normal runs one difficulty; a variant's 'pre' script runs before the bot: --pre NAME=JS adds one (handy for testing a constant).

Current baseline (compare new numbers against these; every older run, v354-v795, is in docs/balance-history.md — read it
only when you need an old number):
v831 sim refresh (tools only) and baseline. The mandate step now chases every live mandate (it knew turn and the roster ones):
  the best singles main event it can draw for me4 / show4 / win2, the hottest feud of its own (a match and a callout) for feud45,
  and new champions, tag defenses and debuts from the week they're handed out (moving tag champions out of other matches);
  rows 'mandates offered/met' and a per-mandate line (met/offered, all seasons) follow the table. 16 games x 3 seasons each:
  Normal, seasons won S1/S2/S3 (fans gained K, S1): lazy 0/0/0% (190), rookie 25/38/25% (627), moderate 75/75/62% (778),
                default 100/100/88% (975), engaged 100/100/100% (1091); rival fans gained ~520-850K.
  Hard:   lazy 0/0/0% (192), rookie 0/6/12% (588), moderate 75/88/69% (835), default 75/88/75% (935), engaged 100/100/100% (1080);
                rival ~580-970K.
  Mandates met a season (of ~11-12): default ~7.5-8.8, engaged ~8.3-8.8, moderate ~6.3-7.8, rookie ~4-5.4, lazy ~1-1.6; the rival
  ~5-6.5 on every difficulty. Per mandate (default bot, Normal, met/offered): turn 62/69, tagdef 34/37, newchamp 34/40, women2 31/35,
  arcpay 66/82, debut 29/36, feud45 56/73, win2 28/38, me4 25/36, show4 17/40, grow 9/52 (tools/check-mandates.py tests each one).
  Known: the rival delivers almost no debut (4/50) or rookie (1/31) mandates — rivalstory.js mandChase has no step for debut,
  me4, show4, win2, feud45 or grow; and the rival spends ~1-5.5 weeks a season in the red on Hard (S2 worst), the player ~0.
"""
import argparse, asyncio, json, os, socket, statistics as st, subprocess, sys, tempfile, time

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


def table(results):
    m = lambda x: round(st.mean(x), 2) if x else '-'
    rows = []
    for key in sorted(results):
        G = results[key]; errs = sum(len(g['errs']) + len(g['perr']) for g in G)
        for sn in (1, 2, 3):
            S = [s for g in G for s in g['seasons'] if s['season'] == sn and s['weeks'] >= 38]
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
    bad = [e for G in results.values() for g in G for e in g['errs'] + g['perr']]
    print('\nerrors:', len(bad)); [print('  ' + e) for e in bad[:10]]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--games', type=int, default=10); ap.add_argument('--seasons', type=int, default=2)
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
    if a.engaged and a.noarcs: variants['engaged-noarcs'] = {'dir': ROOT, 'engaged': True, 'opt': {'arcs': False}}
    if a.lengths: variants['short'] = {'dir': ROOT, 'opt': {'len': 'short'}}; variants['long'] = {'dir': ROOT, 'opt': {'len': 'long'}}
    global ALLPRE; ALLPRE = a.all_pre
    for x in a.pre: n, _, js = x.partition('='); variants[n] = {'dir': ROOT, 'pre': js}
    if a.reckless: variants['reckless'] = {'dir': ROOT, 'opt': {'reckless': True}}
    wt = None
    if a.compare:
        if subprocess.run(['git', '-C', ROOT, 'cat-file', '-e', a.compare + '^{commit}'], capture_output=True).returncode:
            # a shallow clone (Claude's sessions start with one) doesn't have older commits: fetch enough history
            subprocess.run(['git', '-C', ROOT, 'fetch', '-q', '--depth=400', 'origin', 'main'], check=True)
        wt = tempfile.mkdtemp(prefix='tksim-'); subprocess.run(['git', '-C', ROOT, 'worktree', 'add', '-q', '--detach', wt, a.compare], check=True)
        variants[a.compare] = {'dir': wt}
        if a.reckless: variants['reckless-' + a.compare] = {'dir': wt, 'opt': {'reckless': True}}
    try:
        t = time.time(); res = asyncio.run(run(variants, a.games, a.seasons * 41, not a.frugal, (a.diff,) if a.diff else ('easy', 'normal', 'hard')))
        print(f'{sum(len(v) for v in res.values())} games in {round(time.time() - t)}s\n'); table(res)
    finally:
        if wt: subprocess.run(['git', '-C', ROOT, 'worktree', 'remove', '--force', wt])


if __name__ == '__main__':
    main()
