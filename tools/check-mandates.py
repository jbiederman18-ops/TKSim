#!/usr/bin/env python3
"""Mandate check: can every network mandate the game hands out actually be delivered?

The rule (season.js MANDS): a mandate is only handed out when there's a way to it right now. It may cost the GM something
else they wanted (a slot, a title, money, a feud), but it must never come down to luck or be out of reach. Each mandate's
ok() is the gate. This check tests the gate: it plays games to many points in a season, and at each point, for every
mandate whose ok() lets it through, hands that mandate out on a copy of the game and plays on to its PPV with the attentive
bot from tools/balance-sim.js (checklist, Suggest the rest, and the mandate step that chases every live mandate; with
mandHard it signs the debut, starts the arc and books both before anything else, so a miss points at the game). It
reports, per mandate, how often it was delivered, missed, or called off by the network (MANDS[k].off: a roster mandate
injuries put out of reach).

    python3 tools/check-mandates.py                     # Normal, 4 games x 8 points in each of two years (~1 min)
    python3 tools/check-mandates.py --games 8 --diff hard --only me4,show4,win2
    python3 tools/check-mandates.py --idle              # also a bot that never chases mandates: what you'd get for free

Flags:
  NEVER       offered and never delivered — the gate lets through mandates that can't be done
              (this fails the check)
  UNCERTAIN   delivered under 80% of the time by a bot that chases it — it leans on luck or skill, not on a booking choice
A miss names what the mandate's live line said on the last night it counted (mandLive), so you can see whether the bot or the
mandate is at fault. The bot is a fair player, not a perfect one: read UNCERTAIN as "look at this", not as proof.
Needs: pip install playwright (set CHROME_PATH if Playwright's own Chromium isn't installed).
"""
import argparse, asyncio, json, os, socket, subprocess, sys, time
import browser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIM = open(os.path.join(ROOT, 'tools', 'balance-sim.js'), encoding='utf8').read()
# the weeks the game hands mandates out: week 1 and the week after each PPV (yearcal.js), in year 1 and again in year 2 after the
# offseason. The check fails if the game never gets to one of them.
POINTS = [1, 5, 9, 13, 17, 21, 25, 29]
# never handed out in the game this check plays, so their absence is not a gap; anything else that never comes up is
NOT_HERE = {'show4': 'retired', 'nosell': 'retired', 'grow': 'online only', 'win2': 'online only, 2 GMs',
            'women2': 'saves from before one shared division'}

JS = r'''
async ([diff, points, only, idle]) => {
  const out = { cases: [], errs: [] };
  /* the network hands out a new mandate the same night it calls one off, so note the call-off as it happens */
  if (!window.__offOn) { window.__offOn = 1; hookStep('mandOff', 'check-mandates', { after(ctx, r, b, md) { if (r && b === 'p') window.__off = md.k } }) }
  const live = Object.keys(MANDS).filter(k => !only.length || only.includes(k));
  const base = { diff, spend: true, engaged: false, checklist: true, skip: [], pitch: null };
  const r0 = await SIM({ ...base, weeks: 0 }); out.errs.push(...r0.errs);
  let snap = JSON.stringify(S), at = 0;
  const season = () => S.season || 1;
  for (const [sn, wk] of points) {
    if (wk > SEASON) { out.errs.push(`point week ${wk} is past the year's ${SEASON} weeks: fix POINTS`); continue }
    // play on to that point (into season 2 through the offseason redraft when asked)
    let g = 0; S = JSON.parse(snap);
    while ((season() < sn || S.week < wk || S.phase !== 'season') && g++ < 120) { const r = await SIM({ ...base, from: JSON.stringify(S), weeks: 1 }); out.errs.push(...r.errs) }
    snap = JSON.stringify(S);
    if (season() !== sn || S.week !== wk || S.phase !== 'season') { out.errs.push(`meant to test year ${sn} week ${wk}, got year ${season()} week ${S.week} (${S.phase})`); continue }
    const np = nextPPVAfter(S.week - 1); if (!np) continue;
    for (const k of live) {
      for (const chase of idle ? [true, false] : [true]) {
        S = JSON.parse(snap);
        let okNow = false; try { okNow = !!MANDS[k].ok('p', np) } catch (e) { out.errs.push(k + ' ok(): ' + e.message) }
        if (!okNow) { out.cases.push({ k, sn, wk, chase, gate: 0 }); continue }
        S.mand = S.mand || {}; S.mand.p = null;
        const wp = wpick; wpick = l => l.includes(k) ? k : null; try { mandNew('p', []) } finally { wpick = wp }
        const md = S.mand.p; if (!md || md.k !== k) { out.cases.push({ k, sn, wk, chase, gate: 0 }); continue }
        const due = md.due, weeks = due - S.week + 2; let said = '';
        let res = 'miss'; window.__off = null;
        try {
          /* play to the PPV one week at a time, so the live line on the last night can be read before it airs */
          let ref = JSON.stringify(S);
          for (let i = 0; i < weeks; i++) {
            const peek = () => { const cur = S.mand && S.mand.p; if (cur && cur.k === k && !cur.done && S.week <= due) { try { const l = mandLive(cur); if (l && l.s !== 'x') said = `week ${S.week}: ${l.t || ''}` } catch (e) { } } };
            const r = await SIM({ ...base, from: ref, weeks: 1, mandates: chase ? undefined : false, mandHard: chase, beforeAir: peek }); out.errs.push(...r.errs);
            const m = (r.seasons || []).map(s => (s.mdp || {})[k]).filter(Boolean);
            if (m.some(x => x[1])) { res = 'ok'; break }
            if (m.some(x => x[2])) { res = 'miss'; break }
            const cur = S.mand && S.mand.p;
            if (window.__off === k) { res = 'off'; break }
            if (!cur || cur.k !== k) break;
            ref = JSON.stringify(S);
          }
        } catch (e) { out.errs.push(k + ': ' + e.message); res = 'err' }
        out.cases.push({ k, sn, wk, chase, gate: 1, res, said: String(said).replace(/<[^>]+>/g, '').slice(0, 120) });
      }
    }
  }
  return out;
}
'''


def port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p


async def run(a):
    from playwright.async_api import async_playwright
    pt = port()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(pt), '-d', ROOT, '--bind', '127.0.0.1'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    pts = [[1, w] for w in POINTS] + [[2, w] for w in POINTS]
    only = [x for x in (a.only or '').split(',') if x]
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(**browser.options())
            sem = asyncio.Semaphore(4)

            async def one(i):
                async with sem:
                    ctx = await b.new_context(); pg = await ctx.new_page(); perr = []
                    pg.on('pageerror', lambda e: perr.append(str(e)[:200]))
                    pg.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
                    await pg.goto(f'http://127.0.0.1:{pt}/index.html'); await pg.wait_for_timeout(800)
                    await pg.add_script_tag(content=SIM)
                    try:
                        r = await pg.evaluate(JS, [a.diff, pts, only, a.idle])
                    except Exception as e:
                        r = {'cases': [], 'errs': ['runner: ' + str(e)[:200]]}
                    r['errs'] += perr; await ctx.close(); return r
            res = await asyncio.gather(*[one(i) for i in range(a.games)])
            await b.close()
    finally:
        srv.kill()
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--games', type=int, default=4); ap.add_argument('--diff', default='normal', choices=['easy', 'normal', 'hard'])
    ap.add_argument('--only', help='comma-separated mandate keys'); ap.add_argument('--idle', action='store_true', help='also a bot that never chases mandates')
    ap.add_argument('--misses', action='store_true', help='list misses for every mandate, not only flagged ones')
    a = ap.parse_args()
    t = time.time(); res = asyncio.run(run(a))
    cases = [c for r in res for c in r['cases']]; errs = [e for r in res for e in r['errs']]
    print(f'{a.games} games, {len(cases)} mandate cases in {round(time.time() - t)}s ({a.diff})\n')
    every = {c['k'] for c in cases}; keys = sorted({c['k'] for c in cases if c['gate']}); flagged = 0; never = []
    for chase in ([True, False] if a.idle else [True]):
        if a.idle: print('chasing it' if chase else 'not chasing it (idle bot)')
        for k in keys:
            C = [c for c in cases if c['k'] == k and c['chase'] == chase]; G = [c for c in C if c['gate']]
            n = {x: sum(1 for c in G if c.get('res') == x) for x in ('ok', 'miss', 'off', 'err')}
            done = n['ok'] + n['miss']
            flag = ''
            if chase and G and n['ok'] == 0 and done: flag = '⚑ NEVER'
            elif chase and done >= 3 and n['ok'] / done < .8: flag = '⚑ UNCERTAIN'
            flagged += bool(flag)
            if 'NEVER' in flag: never.append(k)
            rate = f"{round(100 * n['ok'] / done)}%" if done else '—'
            print(f"  {k:<9} offered {len(G):>3}/{len(C):<3}  delivered {n['ok']:>3}  missed {n['miss']:>3}  called off {n['off']:>2}  {rate:>5}  {flag}")
            if chase and (flag or a.misses):
                for c in [c for c in G if c.get('res') == 'miss'][:3]:
                    print(f"      missed: year {c['sn']} week {c['wk']}" + (f" — last live line, {c['said']}" if c['said'] else ''))
        print()
    print('errors:', len(errs)); [print('  ' + e) for e in errs[:10]]
    gone = every - set(keys)
    if gone & set(NOT_HERE): print('not part of a solo game:', ', '.join(f'{k} ({NOT_HERE[k]})' for k in sorted(gone & set(NOT_HERE))))
    if gone - set(NOT_HERE): print('never offered, so not tested:', ', '.join(sorted(gone - set(NOT_HERE))))
    print(f"{len(keys)} mandates, {flagged} flagged." + (f" ✗ can't be delivered: {', '.join(never)}" if never else ''))
    sys.exit(1 if errs or never else 0)


if __name__ == '__main__':
    main()
