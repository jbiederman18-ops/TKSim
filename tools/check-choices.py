#!/usr/bin/env python3
"""Choice audit: are the office door's answers real choices?

Plays a few weeks into a season, then for every front-office situation (CRISES: index.html, crises2.js and the packs that
add to it) takes each answer on its own copy of the same game, with the same dice, many times over. It measures what the
answer does right away and prints every situation with each answer's average effect.

    python3 tools/check-choices.py                  # every situation (~1 min)
    python3 tools/check-choices.py --only fight,award --trials 60
    python3 tools/check-choices.py --flags          # only the situations it flags

Flags:
  DOMINATED  an answer is no better than another on every measure, on average and at worst, and worse on at least one,
             so nobody should pick it
             (for an answer that spends money, money counts as a measure, so paying for something better is a real trade)
  FLAT       an answer changes almost nothing anyone can see
  SAME       two answers do nearly the same thing
  TV         the answer books a promo on this week's show (opps.js) — measured as if that promo lands; its real effect
             waits on the promo, so treat flags on it as a hint

Measures (the answering wrestler is A, the second one B): fans, money in the bank, weekly payroll, A and B morale and
popularity, everyone else's morale, the roster's In-ring + Mic, A's contract length and tiredness, title prestige, all feud heat and real backstage heat on the roster, weeks A is out, and whether it set up something for later
(a promise, a trial, a TV moment, a tag team, chemistry, a turn, a trait or a crowd). These are immediate effects only: chemistry, traits and other slow effects count as
"later". It changes nothing in the game.
"""
import argparse, asyncio, json, os, re, socket, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIMS = ['fans', 'money', 'wage', 'Amor', 'Apop', 'Bmor', 'Bpop', 'room', 'heat', 'beef', 'out', 'tired', 'skill', 'con', 'prestige']
GOOD = {'fans': 1, 'money': 1, 'Amor': 1, 'Apop': 1, 'Bmor': 1, 'Bpop': 1, 'room': 1, 'heat': 1, 'beef': -1, 'out': -1, 'wage': -1, 'tired': -1, 'skill': 1, 'con': 1, 'prestige': 1}
# how big a change has to be to count (anything under it is noise)
EPS = {'fans': 300, 'money': 2, 'Amor': 1, 'Apop': .3, 'Bmor': 1, 'Bpop': .3, 'room': .05, 'heat': 1, 'beef': 2, 'out': .1, 'wage': .5, 'tired': 3, 'skill': .3, 'con': .5, 'prestige': 1}

JS = r'''
async ([only, N, TV]) => {
  const base = JSON.stringify(S);
  const ks = Object.keys(CRISES).filter(k => !only.length || only.includes(k));
  const res = {};
  const room = (ids) => { const l = ownList('p').filter(w => !ids.includes(w.id)); return l.reduce((a, w) => a + w.mor, 0) / Math.max(1, l.length) };
  const tot = (o) => Object.values(o || {}).reduce((a, v) => a + (+v || 0), 0);
  const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 };
  const R0 = Math.random, toast0 = window.toast, modal0 = window.openModal;
  window.toast = () => {}; window.openModal = () => {};
  for (const k of ks) {
    const C = CRISES[k]; if (!C || !Array.isArray(C.ch)) continue;
    const row = { t: C.t, good: !!C.good, ch: C.ch.map((o, i) => ({ t: o.t, d: o.d || '', tv: !!(TV[k] && TV[k].includes(i)), n: 0, sum: {}, lo: {}, hi: {}, later: 0, err: 0 })), skip: 0 };
    for (let tr = 0; tr < N; tr++) {
      for (let i = 0; i < C.ch.length; i++) {
        S = JSON.parse(base); Math.random = seeded(9001 + tr * 7919);
        let A, B;
        try {
          const r = ownList('p').filter(w => !w.inj);
          if (typeof C.who === 'function') { const p = C.who(r); if (!p) { row.skip++; continue } [A, B] = p }
          else { const sh = r.slice().sort(() => Math.random() - .5); A = sh[0]; B = C.need ? sh[1] : null }
          if (!A || (C.need && !B)) { row.skip++; continue }
          S.crisis = { k, a: A.id, b: B ? B.id : null, w: S.week, tal: Math.floor(Math.random() * 100) };
          const x = crisisCtx();
          const hk = B ? key(A.id, B.id) : null; const A0al = A.al;
          const m0 = { fans: (fbSyncAll(), S.fans.p), money: S.money.p, Amor: A.mor, Apop: A.pop, Bmor: B ? B.mor : 0, Bpop: B ? B.pop : 0, room: room([A.id, B && B.id]),
            heat: tot(S.heat), beef: tot(S.beef), out: A.inj || 0, wage: payroll('p'), tired: A.fat || 0, skill: ownList('p').reduce((t, w) => t + w.ring + w.mic, 0), con: A.con, prestige: tot(Object.fromEntries(Object.entries(S.titles).map(([k, t]) => [k, t.prestige]))),
            later: JSON.stringify([S.promises, S.trials, S.opps, S.owe, S.pend, S.pitchK, S.teams, hk ? S.chem[hk] : 0, S.w[A.id].al, S.w[A.id].tr, B ? S.w[B.id].al : 0, S.w[A.id].fgc, S.fgx && S.fgx[A.id]])};
          C.ch[i].fx(x);
          const a = S.w[A.id], b = B ? S.w[B.id] : null;
          const m1 = { fans: (fbSyncAll(), S.fans.p), money: S.money.p, Amor: a.mor, Apop: a.pop, Bmor: b ? b.mor : 0, Bpop: b ? b.pop : 0, room: room([A.id, B && B.id]),
            heat: tot(S.heat), beef: tot(S.beef), out: a.inj || 0, wage: payroll('p'), tired: a.fat || 0, skill: ownList('p').reduce((t, w) => t + w.ring + w.mic, 0), con: a.con, prestige: tot(Object.fromEntries(Object.entries(S.titles).map(([k, t]) => [k, t.prestige]))),
            later: JSON.stringify([S.promises, S.trials, S.opps, S.owe, S.pend, S.pitchK, S.teams, hk ? S.chem[hk] : 0, S.w[A.id].al, S.w[A.id].tr, B ? S.w[B.id].al : 0, S.w[A.id].fgc, S.fgx && S.fgx[A.id]])};
          const o = row.ch[i]; o.n++;
          for (const d in m0) if (d !== 'later') { const x = m1[d] - m0[d]; o.sum[d] = (o.sum[d] || 0) + x; o.lo[d] = Math.min(o.lo[d] ?? x, x); o.hi[d] = Math.max(o.hi[d] ?? x, x) }
          if (m1.later !== m0.later) o.later++;
          if (S.w[A.id].al !== A0al) o.turn = (o.turn || 0) + 1;
        } catch (e) { row.ch[i].err++; row.ch[i].lastErr = String(e && e.message || e) }
      }
    }
    row.ch.forEach(o => { o.avg = {}; for (const d in o.sum) o.avg[d] = o.sum[d] / Math.max(1, o.n); o.later = o.later / Math.max(1, o.n); o.turn = (o.turn || 0) / Math.max(1, o.n); delete o.sum });
    res[k] = row;
  }
  Math.random = R0; window.toast = toast0; window.openModal = modal0; S = JSON.parse(base);
  return res;
}
'''


def opp_tv():
    """the answers opps.js books as a promo on this week's show (OPP_TV), read from the file"""
    src = open(os.path.join(ROOT, 'opps.js')).read()
    blk = src[src.index('const OPP_TV={'):]; blk = blk[:blk.index('};')]
    return {m.group(1): [int(i) for i in re.findall(r'(\d+):\{', m.group(2))] for m in re.finditer(r'^ (\w+):\{(.*)\},?$', blk, re.M)}


def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p


def flags(row):
    out = []
    ch = [o for o in row['ch'] if o['n']]
    if len(ch) < 2: return out
    def v(o, d): x = o['avg'].get(d, 0) * GOOD[d]; return 0 if abs(x) < EPS[d] else x
    def worst(o, d): return (o['lo'] if GOOD[d] > 0 else o['hi']).get(d, 0) * GOOD[d]
    def better(a, b):  # a is at least as good as b everywhere and better somewhere
        ge = all(v(a, d) >= v(b, d) - EPS[d] * .5 for d in DIMS)
        gt = any(v(a, d) > v(b, d) + EPS[d] for d in DIMS)
        # a gamble with a better average doesn't beat a safe answer: a's worst case has to be as good as b's too
        safe = all(worst(a, d) >= worst(b, d) - EPS[d] for d in DIMS)
        return ge and gt and safe and (a['later'] >= b['later'] - .2) and not a['tv'] and not b['tv']
    for b in ch:
        for a in ch:
            if a is not b and better(a, b):
                out.append(('DOMINATED', f'"{b["t"]}" is never better than "{a["t"]}"')); break
    for o in ch:
        if all(v(o, d) == 0 for d in DIMS) and o['later'] < .2 and not o['tv']:
            out.append(('FLAT', f'"{o["t"]}" changes almost nothing'))
    for i, a in enumerate(ch):
        for b in ch[i + 1:]:
            if all(abs(v(a, d) - v(b, d)) < EPS[d] for d in DIMS) and abs(a['later'] - b['later']) < .2 and not (all(v(a, d) == 0 for d in DIMS)):
                out.append(('SAME', f'"{a["t"]}" and "{b["t"]}" do the same thing'))
    return out


def fmt(o):
    a = o['avg']; bits = []
    for d in DIMS:
        x = a.get(d, 0)
        if abs(x) >= EPS[d]:
            bits.append(f"{d} {x:+.0f}" if d not in ('Apop', 'Bpop', 'room', 'out', 'skill', 'wage') else f"{d} {x:+.1f}")
    if o['later'] >= .2: bits.append(f"sets up later {o['later']:.0%}")
    if o.get('turn', 0) >= .2: bits.append(f"turns A {o['turn']:.0%}")
    if o['tv']: bits.append('TV')
    if o['err']: bits.append(f"ERR {o['err']}: {o.get('lastErr', '')[:60]}")
    return ', '.join(bits) or '—'


async def main(a):
    from playwright.async_api import async_playwright
    port = free_port()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '-d', ROOT, '--bind', '127.0.0.1'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        async with async_playwright() as p:
            exe = os.environ.get('CHROME_PATH')
            b = await p.chromium.launch(**({'executable_path': exe} if exe else {}))
            pg = await b.new_page(viewport={'width': 390, 'height': 844})
            pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
            await pg.goto(f'http://127.0.0.1:{port}/index.html'); await pg.wait_for_timeout(1200)
            await pg.evaluate("try{tutPut({tips:false})}catch(e){}")
            await pg.evaluate("newGame('Bot','Rival','normal',null,{});(()=>{let g=0;while(S.phase==='draft'&&g++<2000){const c=draftChoice(onClock());if(!c){finishDraft();break}draftPick(c.id,onClock())}})()")
            # a few weeks in, so feuds, morale and money have moved
            for _ in range(a.weeks):
                await pg.evaluate("S.crisis=null;S.pitch=null;try{closeModal()}catch(e){};suggestFill();try{airPair();endWeek()}catch(e){console.warn(e)};try{closeModal()}catch(e){}")
            res = await pg.evaluate(JS, [a.only.split(',') if a.only else [], a.trials, opp_tv()])
            await b.close()
    finally:
        srv.terminate()
    if a.json: json.dump(res, open(a.json, 'w'), indent=1)
    nf = 0
    for k, row in res.items():
        fl = flags(row)
        if a.flags and not fl: continue
        nf += bool(fl)
        print(f"\n{k} · {row['t']}{' (opportunity)' if row['good'] else ''}{f'  [never fit {row["skip"]}x]' if row['skip'] else ''}")
        for o in row['ch']:
            print(f"  - {o['t'][:60]:<60} {fmt(o)}")
        for f, t in fl: print(f"  ⚑ {f}: {t}")
    print(f"\n{len(res)} situations, {nf} flagged.")


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', default=''); ap.add_argument('--trials', type=int, default=30)
    ap.add_argument('--weeks', type=int, default=6); ap.add_argument('--flags', action='store_true')
    ap.add_argument('--json', help='also write the raw numbers here')
    asyncio.run(main(ap.parse_args()))
