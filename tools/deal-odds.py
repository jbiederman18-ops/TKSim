#!/usr/bin/env python3
"""Contract talks (deals.js): how likely is every offer you can make, and is the sheet telling the truth?

    python3 tools/deal-odds.py            # the checks and what the words mean, ~15 s
    python3 tools/deal-odds.py --all      # also the odds of every bonus, salary and set of promises

Plays a bot into mid-season, then uses the game's own talks functions on every wrestler of 55+ popularity. Fails on:
  WORDS    an answer the free-agent sheet promises that isn't what the send button does, alone or against a rival's bid
  ROOM     the same for the Read of the room when re-signing
  WALK     letting a wrestler walk out, then paying their price, beats refusing their demands at the table
  HAGGLE   lowballing over three rounds takes over 8% more off a deal than the best single offer (up to 7% is the size of the steps
           on the sheet: a counter lands on the exact line one offer can only get near)
  DOLLAR   a dollar of bonus moves them under .8 or over 2 times as much as a dollar of salary
  MORE     more money or another promise makes a free agent like an offer less
  COUNTER  a counter far over what they first asked
"""
import argparse, asyncio, os, socket, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser(); ap.add_argument('--all', action='store_true'); ap.add_argument('--weeks', type=int, default=12)
ap.add_argument('--seed', type=int, default=7); ap.add_argument('--n', type=int, default=3000, help='offers really sent'); A = ap.parse_args()

async def run():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
    sv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '-d', ROOT, '--bind', '127.0.0.1'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        async with async_playwright() as p:
            exe = os.environ.get('CHROME_PATH'); b = await p.chromium.launch(**({'executable_path': exe} if exe else {})); g = await b.new_page()
            g.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
            await g.add_init_script('(()=>{let s=%d;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};window.__reseed=n=>{s=(%d+n*7919)>>>0}})()' % (A.seed, A.seed))
            await g.goto(f'http://127.0.0.1:{port}/index.html'); await g.wait_for_timeout(1200)
            await g.add_script_tag(content=open(ROOT + '/tools/balance-sim.js', encoding='utf8').read())
            await g.evaluate("__reseed(1);newGame('Bot','Rival','normal',null,{});tutSkip();(()=>{let g=0;while(S.phase==='draft'&&g++<2000){const c=draftChoice(onClock());if(!c){finishDraft();break}draftPick(c.id,onClock())}})()")
            r = await g.evaluate("async n=>{__reseed(2);const r=await SIM({diff:'normal',spend:true,checklist:true,from:JSON.stringify(S),weeks:n});return [r.errs,S.week]}", A.weeks)
            if r[0] or r[1] != A.weeks + 1: sys.exit(f'the test game did not play {A.weeks} weeks: {r}')
            await g.evaluate('__reseed(3)'); r = await g.evaluate(open(ROOT + '/tools/deal-odds.js', encoding='utf8').read(), [A.n]); await b.close(); return r
    finally: sv.kill()

r = asyncio.run(run())
print(r['txt'] if A.all else '\n\n'.join(x for x in r['txt'].split('\n\n') if x.startswith(('WHAT', 'THE READ'))))
print('\n' + ('\n'.join('!! ' + x for x in r['bad']) if r['bad'] else 'Deal odds check passed ✓')); sys.exit(bool(r['bad']))
