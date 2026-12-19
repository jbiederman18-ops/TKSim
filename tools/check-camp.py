#!/usr/bin/env python3
"""Plays Training camp ("the steamroller incident") from the stands to draft day in a headless browser.

Checks: the opening scene plays, every week's briefing and Book walkthrough come up on their own and find what they
point at, each week's checklist reads tonight's card without errors, four shows air, a report card follows each one,
the graduation report and the board's offer play, and "Start draft day" lands in a real draft with the first-week tour
skipped. Corduroy's stops follow the tutorial's rules: under TUT_WORDS words, no patch-note phrasing (TUT_BANNED).

    pip install playwright && python3 -m playwright install chromium
    python3 tools/check-camp.py            # add --shots DIR to save a screenshot of every stop
"""
import asyncio, os, re, subprocess, sys, time, socket, argparse, importlib.util
PICK = int(os.environ.get('CAMP_PICK', '0'))  # which reply to pick at the end of the opening scene

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('ct', os.path.join(ROOT, 'tools', 'check-tutorial.py'))
ct = importlib.util.module_from_spec(spec); spec.loader.exec_module(ct)

# Answers whatever sheet is up. Never with the office's "Step out": the visitor stays in line and Go live brings them straight
# back, so stepping out loops forever (this failed the check whenever a prospect tape turned up).
SETTLE = """(()=>{const m=document.getElementById('modal');if(m.classList.contains('hidden'))return 0;
 if(m.querySelector('.res-hd,#srv'))return 0;if(/report card|Graduation report/.test(m.textContent))return 0;if(m.dataset.xri)return 0;
 const any=m.querySelector('[onclick*="attnGoAnyway"]');if(any){any.click();return 1}
 const c=[...m.querySelectorAll('.choice:not([disabled])')];if(c.length){c[c.length-1].click();return 1}
 const bt=[...m.querySelectorAll('button:not([disabled])')].filter(b=>b.offsetParent&&!/ghost/.test(b.className)&&!/inboxStepOut/.test(b.getAttribute('onclick')||''));if(bt.length){bt[0].click();return 1}
 closeModal();return 1})()"""


async def main(shots):
    from playwright.async_api import async_playwright
    port = ct.free_port()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '-d', ROOT, '--bind', '127.0.0.1'],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    problems, seen, n = [], [], 0
    try:
        async with async_playwright() as p:
            exe = os.environ.get('CHROME_PATH')
            b = await p.chromium.launch(**({'executable_path': exe} if exe else {}))
            pg = await b.new_page(viewport={'width': 390, 'height': 844})
            errs, warns = [], []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: m.type == 'warning' and 'camp' in m.text and warns.append(m.text))
            pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
            await pg.goto(f'http://127.0.0.1:{port}/index.html')
            await pg.wait_for_timeout(1200)
            ev = pg.evaluate

            async def shot(name):
                nonlocal n
                if shots:
                    os.makedirs(shots, exist_ok=True); n += 1
                    await pg.screenshot(path=os.path.join(shots, f'{n:02d}-{name}.png'))

            async def scene(what):
                try:
                    await pg.wait_for_function("!!(XR_INTRO&&XR_INTRO.kind==='story')", timeout=4000)
                except Exception:
                    problems.append(f'{what}: the scene did not play'); return
                await pg.wait_for_timeout(300); await shot(what)
                for _ in range(40):
                    if not await ev("!!XR_INTRO"):
                        return
                    if await ev("!!(XR_INTRO&&XR_INTRO.choices&&!XR_INTRO.picked&&XR_INTRO.i>=XR_INTRO.lines.length-1&&!XR_INTRO.typing)"):
                        await shot(what + ' choice')
                        await ev(f"xrChoose({PICK})"); await pg.wait_for_timeout(250); continue
                    await ev("XR_INTRO&&!XR_INTRO.busy&&xrIntroTap()"); await pg.wait_for_timeout(250)
                problems.append(f'{what}: the scene never finished')

            async def lesson(what, first=None):
                try:
                    await pg.wait_for_function("!!(TUT&&TUT.track==='camp')", timeout=5000)
                except Exception:
                    problems.append(f'{what} did not come up'); return
                if first and await ev("TUT.steps[0].id") != first:
                    problems.append(f'{what}: expected {first} first, got {await ev("TUT.steps[0].id")}')
                for _ in range(20):
                    sid = await ev("TUT&&TUT.track==='camp'?TUT.steps[TUT.i].id:null")
                    if not sid:
                        return
                    await pg.wait_for_timeout(350)
                    seen.append(sid); await shot(sid)
                    await ev('tutNext()'); await pg.wait_for_timeout(120)

            async def settle():
                for _ in range(30):
                    if not await ev(SETTLE):
                        return
                    await pg.wait_for_timeout(300)

            # the New game screen offers it
            if 'Training camp' not in await ev("setupView()"):
                problems.append('the New game screen has no Training camp row')
            await ev("campStart()")
            try:
                await pg.wait_for_function("!!(XR_INTRO&&XR_INTRO.kind==='cold')", timeout=4000)
                await pg.wait_for_timeout(3000); await shot('cold open')
            except Exception:
                problems.append('the cold open did not play')
            await scene('opening')
            if await ev("!(S.camp&&S.phase==='season'&&S.week===1&&ownList('p').length>=12)"):
                problems.append('campStart did not set up a drafted week-1 game')
            if await ev("S.mand&&S.mand.p&&S.mand.p.k") != 'feud45':
                problems.append("the camp's network mandate is not 'Build a full-blown feud'")

            for wk in range(1, 5):
                await ev("go('home')")
                await lesson(f'week {wk} briefing', {1: 'a.w1', 2: 'a.w2', 3: 'a.w3', 4: 'a.w4'}[wk])
                await pg.wait_for_timeout(900); await settle()
                await ev("go('book')"); await pg.wait_for_timeout(300); await settle()
                await lesson(f'week {wk} Book walkthrough')
                # any one-time tip that's due
                for _ in range(4):
                    await pg.wait_for_timeout(500)
                    if await ev("!!(TUT&&TUT.track==='camp')"):
                        await lesson(f'a week {wk} tip')
                    else:
                        break
                await settle()
                await ev("suggestFill()"); await pg.wait_for_timeout(300)
                card = await ev("campCard('book')")
                rows = len(re.findall(r'class="cmp-r ', card))
                if rows < 4:
                    problems.append(f'week {wk}: the checklist shows only {rows} lines')
                if f'Week {wk} of' not in card:
                    problems.append(f'week {wk}: the checklist card is not for this week')
                await shot(f'week{wk}-book')
                w0 = await ev('S.week')
                for _ in range(6):
                    await ev("TUT&&tutEnd(false)")
                    await ev("goLive()"); await pg.wait_for_timeout(300); await settle()
                    if await ev("!!LIVE||S.week>" + str(w0)):
                        break
                await ev("LIVE&&finishLive()"); await pg.wait_for_timeout(500)
                for _ in range(60):
                    st = await ev("({t:TUT&&TUT.track,srv:typeof SRV!=='undefined'&&!!SRV,res:!!document.querySelector('#modal:not(.hidden) .res-hd'),rep:/report card/.test((document.querySelector('#modal:not(.hidden)')||{}).textContent||'')})")
                    if st['rep']:
                        break
                    if st['t'] == 'reveal':
                        await ev("srAdvance();tutNext()")
                    elif st['t']:
                        await ev("tutNext()")
                    elif st['srv']:
                        await ev("typeof srSkip==='function'&&srSkip()")
                        await ev("document.getElementById('srv')&&showResults()")
                    elif st['res']:
                        await ev("closeModal()")
                    else:
                        await settle()
                    await pg.wait_for_timeout(400)
                if await ev('S.week') != w0 + 1:
                    problems.append(f'week {wk}: the show did not air')
                if not await ev("/report card/.test((document.querySelector('#modal:not(.hidden)')||{}).textContent||'')"):
                    problems.append(f'week {wk}: no report card after the show'); continue
                await shot(f'week{wk}-report')
                log = await ev(f"(()=>{{const L=S.camp.log[{wk}];return Object.entries(L.res).filter(([k,s])=>s&&s.ok!==null).map(([k,s])=>(s.ok?'✓':'✗')+k).join(' ')+' · '+L.r+'★ · '+L.g+' fans'}})()")
                print(f'  week {wk}: {log}')
                if wk < 4:
                    await ev("closeModal()"); await pg.wait_for_timeout(400)

            # graduation, the offer, draft day
            if await ev("S.camp&&S.camp.st") != 'done':
                problems.append('the camp was not marked done after the Rumble')
            await ev("closeModal();campGrad()"); await pg.wait_for_timeout(400)
            if not await ev("/Graduation report/.test(document.getElementById('modal').textContent)"):
                problems.append('the graduation report did not open')
            await shot('graduation')
            await ev("closeModal();campOffer()")
            await scene('the offer')
            await pg.wait_for_timeout(500)
            if await ev("!(S.phase==='draft'&&!S.camp&&S.diff==='normal')"):
                problems.append('Start draft day did not start a Normal game at the draft')
            if not await ev("tutWeekSeen()"):
                problems.append("the career game will replay the first-week tour the camp already taught")

            # Corduroy's stops follow the tutorial's writing rules
            for sid, words, txt in await ev("""Object.entries(CAMP_S).map(([id,s])=>{const d=document.createElement('div');let t='';try{t=s.b()}catch(e){t='ERR '+e}d.innerHTML=t;
                    return [id,d.textContent.split(/\\s+/).filter(Boolean).length,(typeof s.t==='function'?s.t():s.t)+' '+d.textContent]})"""):
                if words > await ev('TUT_WORDS'):
                    problems.append(f'{sid}: {words} words — keep stops under TUT_WORDS')
                if 'ERR ' in txt or 'undefined' in txt or 'NaN' in txt:
                    problems.append(f'{sid}: text did not render cleanly')
                for pat in ct.TUT_BANNED:
                    m = re.search(pat, txt, re.I)
                    if m:
                        problems.append(f'{sid}: "{m.group(0)}" reads like design notes or history')
            for m in await ev('TUT_MISS'):
                if 'target' in m:
                    problems.append(f'a stop could not find what it points at: {m}')
            for w in warns:
                problems.append(f'console: {w}')
            for e in errs:
                problems.append(f'page error: {e}')
            await b.close()
    finally:
        srv.kill()

    print(f'Saw {len(seen)} stops: ' + ', '.join(seen))
    if problems:
        print('\nTRAINING CAMP CHECK FAILED:')
        for pr in problems:
            print('  ✗ ' + pr)
        sys.exit(1)
    print('Training camp check passed ✓')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--shots', help='folder to save a screenshot of every stop')
    asyncio.run(main(ap.parse_args().shots))
