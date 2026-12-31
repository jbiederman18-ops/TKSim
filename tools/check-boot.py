#!/usr/bin/env python3
"""Boot check: catches the release mistakes that break the installed (offline) game without breaking the code.

    python3 tools/check-boot.py            # needs: pip install playwright (set CHROME_PATH if Playwright's Chromium isn't installed)
    python3 tools/check-boot.py --static   # file checks only, no browser

Checks:
  1. every <script src> / stylesheet index.html loads is in sw.js FILES (or the offline game misses it),
     and every FILES entry exists on disk
  2. sw.js VERSION ('aegm-vNNN') matches APP_VERSION ('vNNN') in index.html
  3. no stray images in the repo root that nothing uses (screenshots committed by accident)
  4. the game boots, starts a new game, drafts and opens every tab with no page errors — on a phone, on a desktop
     (1440px, desk.js) and with the All Stars and Meatopia rosters, side by side
  5. on each of them the first show airs, its reveal plays to the end (Meatopia's main event fight included), the results
     open, and the game is the same after a reload
  6. every hookStep() in the code has registered (HOOKS)
GitHub runs it on every push that touches the game (.github/workflows/tutorial.yml).
"""
import argparse, asyncio, os, re, socket, subprocess, sys, time
import browser

# hookStep calls that only register when their function exists, which it doesn't at boot (none right now)
NOT_AT_BOOT = set()
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
problems = []


def read(p):
    return open(os.path.join(ROOT, p), encoding='utf8').read()


def static_checks():
    html, sw = read('index.html'), read('sw.js')
    files = [f[2:] for f in re.findall(r"'(\./[^']*)'", sw.split('const FILES')[1].split('];')[0])]
    files = [f for f in files if f]
    loaded = re.findall(r'<script[^>]*\ssrc="([^"]+)"', html) + re.findall(r'<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"', html)
    for f in loaded:
        f = f.split('?')[0]
        if not f.startswith('http') and f not in files:
            problems.append(f'index.html loads {f} but it is not in sw.js FILES')
    for f in files:
        if not os.path.exists(os.path.join(ROOT, f)):
            problems.append(f'sw.js FILES lists {f}, which does not exist')
    v = re.search(r"const VERSION = 'aegm-(v\d+)'", sw)
    a = re.search(r"const APP_VERSION='(v\d+)'", html)
    if not v or not a or v.group(1) != a.group(1):
        problems.append(f"sw.js VERSION ({v and v.group(1)}) and APP_VERSION ({a and a.group(1)}) don't match")
    text = ''.join(read(f) for f in os.listdir(ROOT) if f.endswith(('.js', '.html', '.webmanifest', '.css')))
    for f in os.listdir(ROOT):
        if f.endswith(('.png', '.jpg', '.jpeg', '.gif', '.webp')) and f not in text:
            problems.append(f'{f} in the repo root is not used anywhere — delete it (or move it out of the repo)')


async def show(q, label, step, errs):
    """The first show: a wrestler's page, a match's sheet, Go live, the whole reveal, the results, then a reload. srPlay swallows
    its own errors, so a broken reveal shows up here as one that never finishes."""
    await step("showW(ownList('p')[0].id)")
    await step("closeModal();try{mandAccept()}catch(e){};S.crisis=S.pitch=null;closeModal();go('book');suggestFill();"
               "segDetails(S.card.p.findIndex(s=>s.k==='match'&&s.d))")
    await step("closeModal();goLive()", 800)
    if not await q.evaluate("S.week===2&&typeof SRV!=='undefined'&&!!SRV"):
        problems.append(f'{label}: Go live did not air week 1'); return
    st, was, still = None, None, time.time()
    while time.time() - still < 40:  # stuck on one segment that long is broken, however busy the machine; the earlier ones are tapped
        # through, the main event (Meatopia: its fight) plays out
        try:
            st = await q.evaluate("(()=>{if(!SRV||SRV.done)return 'done';SRV.sp=.15;const m=(SRV.rounds[SRV.i]||{}).main;"
                                  "if(!SRV.busy||!m)srAdvance();return `segment ${SRV.i+1} of ${SRV.rounds.length}`})()")
        except Exception as e:
            problems.append(f'{label}: the reveal broke after {st}: {str(e)[:160]}'); break
        if st == 'done' or errs: break
        if st != was: was, still = st, time.time()
        await q.wait_for_timeout(250)
    if st != 'done': problems.append(f'{label}: the reveal stopped at {st}')
    await step("showResults()")
    if not await q.evaluate("!!document.querySelector('#modal .res-hd')"): problems.append(f'{label}: Full results did not open after the show')
    await step("closeModal();go('home')", 1500)
    kept = "S?[S.seed,S.week,S.fans.p,S.money.p,Object.keys(S.w).length].join():''"
    was = await q.evaluate(kept)
    await q.reload(); await q.wait_for_timeout(1500)
    if errs: problems.append(f'{label}: page errors after a reload: ' + ' | '.join(errs)); errs.clear()
    if await q.evaluate(kept) != was: problems.append(f'{label}: the game was not the same after a reload')


async def boot_checks(selected):
    from playwright.async_api import async_playwright
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]
    # four stages load ~95 files each at once: http.server's own queue of 5 stalls some for a second or more
    serve = ("import http.server as h, functools as f, sys; S = h.ThreadingHTTPServer; S.request_queue_size = 256; "
             "S(('127.0.0.1', int(sys.argv[1])), f.partial(h.SimpleHTTPRequestHandler, directory=sys.argv[2])).serve_forever()")
    srv = subprocess.Popen([sys.executable, '-c', serve, str(port), ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        await asyncio.sleep(1)
        async with async_playwright() as p:
            b = await p.chromium.launch(**browser.options())
            steps = ["startGame()", "tutSkip()", "simDraft()", "closeModal()",
                     "let g=0;while(S.phase==='draft'&&g++<2000){const b=onClock();const c=draftChoice(b);if(!c){finishDraft();break}draftPick(c.id,b)}",
                     "if(Object.values(S.titles).some(t=>t.holders.length)||!inaugList().length)throw new Error('a belt has a champion before week 1')",
                     "closeModal()"] + [f"go('{t}')" for t in ('home', 'book', 'roster', 'road', 'arcs', 'feuds', 'titles', 'office')] + ["go('book');suggestFill()", "go('home')", "go('book')"]
            # the same walk on a phone, on a desktop (desk.js takes over at 1100px+) and with the All Stars roster (era90.js's skin)
            passes = [('phone', {'width': 390, 'height': 844}, ''), ('desktop', {'width': 1440, 'height': 900}, ''),
                      ('All Stars', {'width': 390, 'height': 844}, "SROS='as';"),
                      ('SBS', {'width': 390, 'height': 844}, "SROS='sbs';")]
            hooks = None

            async def stage(label, vp, pre):
                nonlocal hooks
                ctx = await b.new_context(viewport=vp); q = await ctx.new_page()
                errs = []
                q.on('pageerror', lambda e: errs.append(str(e)[:200]))
                # errors the game catches and only logs (a broken screen piece still shows as console.error/warn); the check runs offline,
                # so a failed download is not one
                q.on('console', lambda m: errs.append('console: ' + m.text[:200]) if m.type in ('error', 'warning') and re.search(r'ReferenceError|TypeError|SyntaxError|RangeError', m.text) and 'Failed to fetch' not in m.text else None)
                q.on('dialog', lambda d: asyncio.ensure_future(d.accept()))

                async def step(js, wait=500):
                    try:
                        await q.evaluate(f"(()=>{{{js}}})()")
                    except Exception as e:
                        problems.append(f'{label}: {js[:80]} failed: {str(e)[:160]}')
                    await q.wait_for_timeout(wait)
                    if errs: problems.append(f'{label}: page errors after {js[:80]}: ' + ' | '.join(errs)); errs.clear()

                await q.goto(f'http://127.0.0.1:{port}/index.html'); await q.wait_for_timeout(1500)
                if errs: problems.append(f'{label}: page errors while booting: ' + ' | '.join(errs)); errs.clear()
                if not await q.evaluate("titleUp()&&!!document.querySelector('#ttl .ttgo')"): problems.append(f'{label}: the title screen did not open')
                # Meatopia: make a wrestler from the main menu first; they must be in the draft
                sbs = ["openCaws()", "sbsEdit()", "sbsText('name','Boot Check');sbsTab('hair')", "sbsSave()", "closeModal();titleNew()"] if label == 'SBS' else []
                for js in sbs + [pre + steps[0]] + steps[1:]: await step(js)
                if label == 'SBS' and not await q.evaluate("Object.values(S.w).some(w=>w.sbo&&w.name==='Boot Check')"):
                    problems.append('SBS: a wrestler made on the main menu is not in the game')
                if pre and not await q.evaluate("!!(S&&S.sbs)" if label == 'SBS' else "!!(S&&S.as)||document.documentElement.classList.contains('as90')"):
                    problems.append(f'{label}: the game did not start on that roster')
                await show(q, label, step, errs)
                if label == 'phone':
                    hooks = await q.evaluate("typeof HOOKS==='object'?Object.fromEntries(Object.entries(HOOKS).map(([k,v])=>[k,v.length])):null")
                await ctx.close()

            await asyncio.gather(*[stage(*x) for x in passes if x[0].lower().replace(' ', '-') in selected])
            if 'phone' in selected:
                if hooks is None: problems.append('HOOKS is missing')
                else:
                    # every hookStep(...) in the code must have registered by the time the game is up
                    want = {}
                    for f in sorted(os.listdir(ROOT)):
                        if f.endswith('.js') and f not in ('firebase-sdk.js', 'sw.js') or f == 'index.html':
                            for m in re.finditer(r"hookStep\('([A-Za-z_$][\w$]*)',", read(f)):
                                want[m.group(1)] = want.get(m.group(1), 0) + 1
                    want['endWeek'] -= 1  # the usage example in index.html's HOOKS comment
                    for k in NOT_AT_BOOT: want.pop(k, None)
                    for k, n in sorted(want.items()):
                        if hooks.get(k, 0) != n:
                            problems.append(f'{hooks.get(k, 0)} hookStep steps registered on {k}, {n} in the code — a step failed to register (is {k} a global function by then?)')
                print('hook steps registered:', sum((hooks or {}).values()))
            await b.close()
    finally:
        srv.kill()


parser = argparse.ArgumentParser(description=__doc__)
group = parser.add_mutually_exclusive_group()
group.add_argument('--static', action='store_true', help='file checks only')
group.add_argument('--stage', choices=['phone', 'desktop', 'all-stars', 'sbs'], help='one browser stage, for diagnosis only')
args = parser.parse_args()
if not args.stage:
    static_checks()
if not args.static:
    asyncio.run(boot_checks({args.stage} if args.stage else {'phone', 'desktop', 'all-stars', 'sbs'}))
if problems:
    print('Boot check failed:'); [print('  ✗', x) for x in problems]; sys.exit(1)
print('Boot check passed ✓' if not args.stage and not args.static else f'Boot stage {args.stage or "static"} passed ✓ (partial)')
