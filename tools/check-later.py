#!/usr/bin/env python3
"""Season-length choice audit: is every answer at the office door worth picking somewhere, once its later effects land?

check-choices.py measures what an answer does on the day. This plays it forward. Each page plays its own game with the
attentive balance bot (balance-sim.js). At points in the season it takes every office-door decision waiting:
  • front-office situations (CRISES; the ones another system raises are staged the way check-choices.py stages them)
  • every other visitor in the office line (inbox.js inboxList: tapes, medical calls, trades, tampering, reinventions,
    call-ups, the rescue offer when the bank is in the red, ...)
Then it takes each answer on its own copy of the game and plays --horizon weeks on with the bot, --trials times with
different dice (every answer gets the same dice in the same trial). It measures, from just before the answer to the end:
fans, money (the bank less what's owed to the network), talent (the average popularity of your 12 most popular) and
locker-room morale.

    python3 tools/check-later.py                       # every situation and visitor (~15 min)
    python3 tools/check-later.py --only raise,med      # just these (situation keys or visitor kinds)
    python3 tools/check-later.py --no-visitors         # front-office situations only
    python3 tools/check-later.py --flags               # only the decisions it flags

In each case (one situation, at one point of one game) an answer is BEATEN when another answer does at least as well on
fans, money, talent and morale and clearly better on one; "clearly" is past both a floor (FLOOR) and 1.5x the noise between
trials. Flags:
  NEVER BEST   beaten in every case it was tried (2+ cases): a pitfall, the "never right" answer
  ALWAYS BEST  beats every other answer in every case (2+ cases): a chore, not a choice
  NO EFFECT    no answer beats another in any case: what you pick doesn't show within the horizon (a longer
               --horizon may find it, or the choice really doesn't matter)
An answer that needs money the bank doesn't have isn't offered, as in the game. The bot plays the weeks after, so a payoff
that needs a player to follow up (booking a promised match, using a signed prospect) only counts as far as the bot does it.
It changes nothing in the game.
"""
import argparse, asyncio, importlib.util, json, math, os, statistics as st, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location('check_choices', os.path.join(ROOT, 'tools', 'check-choices.py'))
cc = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(cc)
SIM = open(os.path.join(ROOT, 'tools', 'balance-sim.js')).read()

DIMS = ['fans', 'money', 'talent', 'mor']            # what a "beaten" answer loses on
SHOW = ['fans', 'money', 'talent', 'mor']
FLOOR = {'fans': 5000, 'money': 15, 'talent': .5, 'mor': 1.5}

JS = r'''
async (P) => {
  const res = {};
  const R0 = Math.random;
  const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 };
  const BOT = { spend: true, engaged: false, crude: false, checklist: true, skip: [], pitch: null };
  /*STAGE*/
  /*BTNS*/
  let html = ''; window.openModal = h => { html += h };
  const measure = () => { try { fbSyncAll() } catch (e) { }
    const own = ownList('p'), top = own.map(w => w.pop).sort((a, b) => b - a).slice(0, 12);
    return { fans: S.fans.p, money: S.money.p - ((S.adv && S.adv.p) || 0), talent: top.reduce((a, x) => a + x, 0) / Math.max(1, top.length),
      mor: own.reduce((a, w) => a + w.mor, 0) / Math.max(1, own.length) } };
  /* one answer, played forward: the same dice for every answer in a trial */
  const forward = async (st, apply, seed) => {
    S = JSON.parse(st); Math.random = seeded(seed); const m0 = measure(); html = '';
    try { if (apply() === false) return null } catch (e) { return { err: String(e && e.message || e) } }
    S.crisis = null; try { closeModal() } catch (e) { }
    Math.random = seeded(seed * 3 + 17);   /* the weeks after start from the same dice whatever the answer used */
    try { await SIM({ ...BOT, weeks: P.horizon, from: JSON.stringify(S) }) } catch (e) { return { err: 'sim ' + String(e && e.message || e) } }
    const m1 = measure(); const d = {}; for (const k in m0) d[k] = m1[k] - m0[k]; return d };
  const run = async (key, meta, st, answers) => {
    const row = res[key] = res[key] || { ...meta, cases: [] };
    const cs = { wk: S.week, money: Math.round(S.money.p), ans: {} };
    for (const a of answers) { const out = []; for (let t = 0; t < P.trials; t++) { const d = await forward(st, a.apply, P.seed + t * 7919 + S.week * 131); if (d) out.push(d) }
      if (out.length) cs.ans[a.t] = out }
    if (Object.keys(cs.ans).length > 1) row.cases.push(cs);
    S = JSON.parse(st) };

  /* front-office situations: staged as check-choices.py stages them, answer i applied on the copy */
  const crises = async () => {
    for (const k of P.crises) { const C = CRISES[k]; if (!C || !Array.isArray(C.ch)) continue;
      const st = JSON.stringify(S);
      const stage = () => { const r = ownList('p').filter(w => !w.inj); let A, B;
        if (typeof C.who === 'function') { let p = C.who(r); if (!p && STAGE[k]) p = STAGE[k](r); if (!p) return null; [A, B] = p }
        else { const sh = r.slice().sort(() => Math.random() - .5); A = sh[0]; B = C.need ? sh[1] : null }
        if (!A || (C.need && !B)) return null;
        S.crisis = { k, a: A.id, b: B ? B.id : null, w: S.week, tal: Math.floor(Math.random() * 100) }; return crisisCtx() };
      /* does it fit this roster at all (with the first trial's dice)? */
      Math.random = seeded(P.seed + S.week * 131); const ok = stage(); S = JSON.parse(st); if (!ok) continue;
      const answers = C.ch.map((o, i) => ({ t: o.t, apply: () => { const x = stage(); if (!x) return false;
        if (typeof bgOptCost === 'function') { const c = bgOptCost(o, x); if (c && c > S.money.p) return false }
        C.ch[i].fx(x) } }));
      await run('crisis:' + k, { t: C.t, kind: 'situation' }, st, answers) } };

  /* every other visitor waiting in the office line (inbox.js), as check-choices.py --visitors reads them */
  const SKIP = new Set(['crisis', 'pitch', 'agent', 'ask', 'mand', 'net']);
  const seen = {}, nk = {};
  const visitors = async () => {
    const real = JSON.stringify(S);
    for (const red of [false, S.week % 4 === 1]) { if (red === true) S.money.p = -(typeof redLine === 'function' ? redLine('p') : 100) - 50; else if (red !== false) continue;
      let list = []; try { list = inboxList() } catch (e) { }
      for (const x of list) { if (SKIP.has(x.k) || (P.only.length && !P.only.includes(x.k))) continue;
        if ((nk[x.k] || 0) >= P.cases) continue;
        let who = null; try { who = whoOf(x) } catch (e) { }
        if (!S.w[who] && x.row) { const m = [...String(x.row).matchAll(/'([^'\s]+)'/g)].map(m => m[1]).find(id => S.w[id]); if (m) who = m }
        const id = x.k + '|' + (S.w[who] ? who : (x.id || '')); if (seen[id] != null && S.week - seen[id] < 4) continue; seen[id] = S.week;
        const st = JSON.stringify(S); html = ''; try { if (x.row) html = x.row; else x.open() } catch (e) { continue }
        const B = btns(html); if (B.length < 2) continue; normBtns(B, html); nk[x.k] = (nk[x.k] || 0) + 1;
        const answers = []; for (const b of B) if (!answers.some(a => a.t === b.t)) answers.push({ t: b.t, apply: () => { if (!x.row) x.open(); html = ''; (new Function(b.js)).call(document.body) } });
        await run('visit:' + x.k, { t: (typeof KIND !== 'undefined' && KIND[x.k] ? KIND[x.k].join(' ') : x.k), kind: 'visitor' }, st, answers) }
      S = JSON.parse(real) } };

  /* the main line: a new game, then week by week with the bot */
  await SIM({ ...BOT, diff: P.diff, weeks: P.start });
  while (S.phase === 'season' && S.week <= P.last) {
    if (P.points.includes(S.week) && P.crises.length) await crises();
    if (P.visitors) await visitors();
    Math.random = R0; await SIM({ ...BOT, weeks: 1, from: JSON.stringify(S) }) }
  Math.random = R0;
  return res;
}
'''
JS = JS.replace('  /*STAGE*/\n', cc.STAGE_JS.lstrip('\n')).replace('  /*BTNS*/\n', cc.BTNS_JS.lstrip('\n'))


def judge(row, dims=DIMS):
    """per case: which answers another answer beats (paired by trial), and which beat every other"""
    names = sorted({a for c in row['cases'] for a in c['ans']})
    tried = {a: 0 for a in names}; beaten = {a: 0 for a in names}; tops = {a: 0 for a in names}; any_gap = False
    for c in row['cases']:
        A = c['ans']
        def beats(a, b):
            n = min(len(A[a]), len(A[b])); ge, gt = True, False
            for d in dims:
                diffs = [A[a][t].get(d, 0) - A[b][t].get(d, 0) for t in range(n)]
                m = st.mean(diffs); se = (st.stdev(diffs) / math.sqrt(n)) if n > 1 else 0
                margin = max(FLOOR[d], 1.5 * se)
                if m < -margin: ge = False
                if m > margin: gt = True
            return ge and gt
        for a in A:
            tried[a] += 1
            if any(beats(b, a) for b in A if b != a): beaten[a] += 1; any_gap = True
            if all(beats(a, b) for b in A if b != a): tops[a] += 1
    return names, tried, beaten, tops, any_gap


def avg(row, a, d):
    v = [st.mean(x.get(d, 0) for x in c['ans'][a]) for c in row['cases'] if a in c['ans']]
    return st.mean(v) if v else 0


def fmt(row, a):
    f = lambda d, x: f"fans {x / 1000:+.0f}K" if d == 'fans' else f"$ {x:+.0f}K" if d == 'money' else f"talent {x:+.1f}" if d == 'talent' else f"morale {x:+.1f}"
    return ', '.join(f(d, avg(row, a, d)) for d in SHOW)


async def main(a):
    from playwright.async_api import async_playwright
    port = cc.free_port()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '-d', ROOT, '--bind', '127.0.0.1'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1); only = [x for x in a.only.split(',') if x]; t0 = time.time(); merged = {}
    try:
        async with async_playwright() as p:
            exe = os.environ.get('CHROME_PATH')
            b = await p.chromium.launch(**({'executable_path': exe} if exe else {}))

            async def page():
                ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page()
                pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
                await pg.goto(f'http://127.0.0.1:{port}/index.html'); await pg.wait_for_timeout(1200)
                await pg.evaluate("try{tutPut({tips:false})}catch(e){}"); await pg.add_script_tag(content=SIM)
                return ctx, pg
            ctx, pg = await page()
            keys = await pg.evaluate("Object.keys(CRISES).filter(k=>CRISES[k]&&Array.isArray(CRISES[k].ch)&&CRISES[k].ch.length>1)")
            await ctx.close()
            if only: keys = [k for k in keys if k in only]
            if a.no_crises: keys = []
            points = [int(x) for x in a.points.split(',')]

            async def one(j):
                ctx, pg = await page()
                share = [k for i, k in enumerate(keys) if i % a.games == j]
                P = {'diff': a.diff, 'horizon': a.horizon, 'trials': a.trials, 'seed': 4242 + j * 100003, 'start': min(points) - 1, 'last': a.last,
                     'points': points, 'crises': share, 'visitors': not a.no_visitors, 'only': only, 'cases': a.cases}
                try: r = await pg.evaluate(JS, P)
                except Exception as e: print(f'game {j}: {str(e)[:300]}', file=sys.stderr); r = {}
                await ctx.close(); return r
            for r in await asyncio.gather(*[one(j) for j in range(a.games)]):
                for k, row in r.items():
                    m = merged.setdefault(k, {**{x: row[x] for x in row if x != 'cases'}, 'cases': []}); m['cases'] += row['cases']
            await b.close()
    finally:
        srv.terminate()
    if a.json: json.dump(merged, open(a.json, 'w'), indent=1)
    print(f"{len(merged)} decisions, {sum(len(r['cases']) for r in merged.values())} cases, "
          f"{a.horizon} weeks on x {a.trials} trials, {time.time() - t0:.0f}s")
    counts = {}
    for k in sorted(merged, key=lambda k: (merged[k]['kind'], k)):
        row = merged[k]
        if not row['cases']: continue
        names, tried, beaten, tops, gap = judge(row)
        fl = []
        many = lambda x: tried[x] >= 2
        for x in names:
            if many(x) and beaten[x] == tried[x]: fl.append(('NEVER BEST', f'"{x}" is beaten in every case ({tried[x]})'))
            if many(x) and tops[x] == tried[x]: fl.append(('ALWAYS BEST', f'"{x}" beats every other answer in every case ({tried[x]})'))
        if not gap and len(row['cases']) >= 2: fl.append(('NO EFFECT', f'no answer beats another within {a.horizon} weeks'))
        for f, _ in fl: counts[f] = counts.get(f, 0) + 1
        if a.flags and not fl: continue
        print(f"\n{k.split(':', 1)[1]} · {row['t']}  ({row['kind']}, {len(row['cases'])} cases)")
        for x in names:
            print(f"  - {x[:52]:<52} {fmt(row, x):<52} unbeaten {tried[x] - beaten[x]}/{tried[x]}")
        for f, t in fl: print(f"  ⚑ {f}: {t}")
    print('\n' + (', '.join(f'{n} {f}' for f, n in sorted(counts.items())) or 'nothing flagged') + '.')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', default='', help='situation keys or visitor kinds, comma-separated')
    ap.add_argument('--games', type=int, default=4, help='games played side by side (front-office situations are split between them)')
    ap.add_argument('--horizon', type=int, default=8, help='weeks played on after each answer')
    ap.add_argument('--trials', type=int, default=6, help='dice per answer per case')
    ap.add_argument('--points', default='8,22', help='weeks at which every front-office situation is taken')
    ap.add_argument('--last', type=int, default=30, help='last week a decision is taken (leave room for the horizon before the season ends)')
    ap.add_argument('--cases', type=int, default=2, help='visits per visitor kind per game')
    ap.add_argument('--diff', default='normal', choices=['easy', 'normal', 'hard'])
    ap.add_argument('--no-visitors', action='store_true'); ap.add_argument('--no-crises', action='store_true')
    ap.add_argument('--flags', action='store_true'); ap.add_argument('--json', help='also write the raw numbers here')
    asyncio.run(main(ap.parse_args()))
