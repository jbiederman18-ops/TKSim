#!/usr/bin/env python3
"""Choice audit: are the office door's answers real choices?

    --pitches  wrestler pitches: "Sorry, not right now" against "Go for it" on the day, and, for a promise, kept and broken
               (BREAK IT: saying yes and breaking it beats saying no; NOT WORTH IT: keeping it is worth less than no;
               NO NEVER / GO NEVER: one answer is never worse than the other)
    --agents   agents' contract calls: the asking price, re-sign fee and how far they'll bend in talks with two shows left
               and on the last show, and what they'd cost off the market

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

JS_PITCH = r'''
async ([only, N]) => {
  const base = JSON.stringify(S);
  const tot = (o) => Object.values(o || {}).reduce((a, v) => a + (+v || 0), 0);
  const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 };
  const room = (ids) => { const l = ownList('p').filter(w => !ids.includes(w.id)); return l.reduce((a, w) => a + w.mor, 0) / Math.max(1, l.length) };
  const snap = (A, B, hk) => ({ fans: (fbSyncAll(), S.fans.p), money: S.money.p, wage: payroll('p'), Amor: S.w[A.id].mor, Apop: S.w[A.id].pop, Bmor: B ? S.w[B.id].mor : 0, Bpop: B ? S.w[B.id].pop : 0,
    room: room([A.id, B && B.id]), heat: tot(S.heat), beef: tot(S.beef), out: S.w[A.id].inj || 0, tired: S.w[A.id].fat || 0,
    skill: ownList('p').reduce((t, w) => t + w.ring + w.mic, 0), con: S.w[A.id].con, prestige: 0 });
  const R0 = Math.random, sv = [window.toast, window.openModal, window.render, window.save, window.closeModal];
  window.toast = window.openModal = window.render = window.save = window.closeModal = () => {};
  const res = {};
  for (const k of Object.keys(PITCHES).filter(k => !only.length || only.includes(k))) {
    const P = PITCHES[k];
    const row = { t: k, cat: P.cat, ch: ['no', 'go', 'kept', 'broken'].map(c => ({ t: c, n: 0, sum: {}, lo: {}, hi: {}, later: 0, err: 0, tv: false })), skip: 0, txt: '' };
    for (let tr = 0; tr < N; tr++) {
      S = JSON.parse(base); Math.random = seeded(4242 + tr * 7919);
      const pool = pPool(); let c = null; try { c = pw(k, pool) > 0 ? P.pick(pool) : null } catch (e) {}
      if (!c) { row.skip++; continue }
      const p0 = Object.assign({ k, w: AW() }, c); const st = JSON.stringify(S);
      for (const [i, how] of ['no', 'go', 'kept', 'broken'].entries()) {
        S = JSON.parse(st); Math.random = seeded(777 + tr * 31);
        const o = row.ch[i];
        try {
          S.pitch = JSON.parse(JSON.stringify(p0)); const x = pCtx(S.pitch); const A = x.A, B = x.B; const hk = B ? key(A.id, B.id) : null;
          if (P.go.cost && S.money.p < P.go.cost()) S.money.p = P.go.cost() + 1;
          const m0 = snap(A, B, hk);
          if (how === 'no') pitchChoose('no');
          else {
            const n0 = (S.trials || []).length; pitchChoose('go');
            const t = (S.trials || []).length > n0 ? S.trials[S.trials.length - 1] : null;
            if (how !== 'go') { if (!t) { o.n = -1; continue } row.txt = t.txt || '';
              S.trials = S.trials.filter(z => z !== t);
              if (how === 'kept') P.ok(t); else { (typeof pBroken === 'function' ? pBroken(t) : P.fail(t)); if (t.goal !== 'rest' && t.goal !== 'avoid' && typeof ripple === 'function') ripple(S.w[t.a]) } }
            else if (t) row.promise = 1;
          }
          const m1 = snap(A, B, hk); o.n++;
          for (const d in m0) { const v = m1[d] - m0[d]; o.sum[d] = (o.sum[d] || 0) + v; o.lo[d] = Math.min(o.lo[d] ?? v, v); o.hi[d] = Math.max(o.hi[d] ?? v, v) }
        } catch (e) { o.err++; o.lastErr = String(e && e.message || e) }
      }
    }
    row.ch = row.ch.filter(o => o.n > 0); row.ch.forEach(o => { o.avg = {}; for (const d in o.sum) o.avg[d] = o.sum[d] / o.n; delete o.sum });
    res[k] = row;
  }
  Math.random = R0; [window.toast, window.openModal, window.render, window.save, window.closeModal] = sv; S = JSON.parse(base);
  return res;
}
'''

JS_AGENT = r'''
() => {
  const out = [];
  const base = JSON.stringify(S);
  ownList('p').filter(w => w.pop >= 55 || isChamp(w.id)).forEach(w0 => {
    const r = { n: w0.name, pop: Math.round(w0.pop), mor: Math.round(w0.mor), sal: sal(w0) };
    for (const c of [2, 1]) { S = JSON.parse(base); const w = S.w[w0.id]; w.con = c; r['ask' + c] = askSal(w); r['cost' + c] = resignCost(w); r['len' + c] = typeof negLenient === 'function' ? negLenient(w) : 0 }
    S = JSON.parse(base); { const w = S.w[w0.id]; w.own = null; w.con = 0; r.mkt = mkt(w); r.sign = signCost(w); r.offer = typeof dealNeedsOffer === 'function' ? !!dealNeedsOffer(w) : null }
    out.push(r) });
  S = JSON.parse(base); return out;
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


def dominates(a, b):
    """a is at least as good as b on every measure, on average and at worst, and better on one"""
    def v(o, d): x = o['avg'].get(d, 0) * GOOD[d]; return 0 if abs(x) < EPS[d] else x
    def worst(o, d): return (o['lo'] if GOOD[d] > 0 else o['hi']).get(d, 0) * GOOD[d]
    return (all(v(a, d) >= v(b, d) - EPS[d] * .5 for d in DIMS) and any(v(a, d) > v(b, d) + EPS[d] for d in DIMS)
            and all(worst(a, d) >= worst(b, d) - EPS[d] for d in DIMS))


def pitch_report(res):
    NM = {'no': 'Sorry, not right now', 'go': 'Go for it (on the day)', 'kept': 'Go for it, promise kept', 'broken': 'Go for it, promise broken'}
    nf = 0
    for k, row in res.items():
        ch = {o['t']: o for o in row['ch']}
        if not ch: print(f"\n{k} · {row['cat']}  [never fit]"); continue
        fl = []
        if 'kept' in ch:   # a promise: keeping it costs a slot on the card, so only compare no with the broken promise
            if dominates(ch['broken'], ch['no']): fl.append(('BREAK IT', 'saying yes and breaking the promise beats saying no'))
            if dominates(ch['no'], ch['kept']): fl.append(('NOT WORTH IT', 'keeping the promise is worth less than saying no'))
        elif 'go' in ch and 'no' in ch:
            if dominates(ch['go'], ch['no']): fl.append(('NO NEVER', '"Go for it" is never worse than "Sorry, not right now"'))
            if dominates(ch['no'], ch['go']): fl.append(('GO NEVER', '"Sorry, not right now" is never worse than "Go for it"'))
        nf += bool(fl)
        print(f"\n{k} · {row['cat']}{('  — promise: ' + row['txt']) if row.get('txt') else ''}")
        for t in ('no', 'go', 'kept', 'broken'):
            if t in ch and not (t == 'go' and 'kept' in ch): print(f"  - {NM[t]:<34} {fmt(ch[t])}")
        for f, t in fl: print(f"  ⚑ {f}: {t}")
    print(f"\n{len(res)} pitches, {nf} flagged.")


def agents_report(rows):
    print(f"{'wrestler':<24}{'pop':>4}{'mor':>5}{'salary':>8}{'ask, 2 left':>13}{'ask, last':>11}{'re-sign 2':>11}{'re-sign 1':>11}{'market ask':>12}{'sign fee':>10}")
    for r in sorted(rows, key=lambda r: -r['pop']):
        print(f"{r['n'][:23]:<24}{r['pop']:>4}{r['mor']:>5}{r['sal']:>8}{r['ask2']:>13}{r['ask1']:>11}{r['cost2']:>11}{r['cost1']:>11}{r['mkt']:>12}{r['sign']:>10}")
    n = len(rows)
    up = sum(r['ask1'] > r['ask2'] or r['cost1'] > r['cost2'] or r['len1'] < r['len2'] - 1e-9 for r in rows)
    cheap = sum(r['mkt'] < r['ask1'] and not r['offer'] for r in rows)
    print(f"\n{n} wrestlers with an agent call. Waiting a week costs more (asking price, re-sign fee or how far they'll bend in talks) for {up} of them"
          f"{' — waiting is free, so the screen\'s warning that talks get pricier near the deadline is not true' if up == 0 else ''}.")
    print(f"Letting them go and signing them back off the market is cheaper than re-signing for {cheap} (no offer needed).")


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
            if a.agents:
                res = await pg.evaluate(JS_AGENT); await b.close(); return agents_report(res)
            if a.pitches:
                res = await pg.evaluate(JS_PITCH, [a.only.split(',') if a.only else [], a.trials]); await b.close(); return pitch_report(res)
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
    ap.add_argument('--pitches', action='store_true', help='wrestler pitches instead: no / go / promise kept / promise broken')
    ap.add_argument('--agents', action='store_true', help="agents' contract calls instead: the price now, next week, and on the market")
    asyncio.run(main(ap.parse_args()))
