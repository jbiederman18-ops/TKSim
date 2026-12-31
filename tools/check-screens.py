#!/usr/bin/env python3
"""Same-screens check: proves a cleanup changed nothing on screen.

    python3 tools/check-screens.py <older-commit> [--walks 2] [--steps 50]

Runs the older commit and this checkout side by side in two browsers on a virtual clock (seeded Math.random, Date,
timers and crypto), starts a game, then does the same seeded random walk of clicks in both (plus a walk that starts
from a live show). After every click it compares the page HTML and the computed style of every element (with
::before/::after), at phone (390px) and desktop (1400px) widths. A walk stops at its first difference (later ones only
repeat it). It also fails if the live walk doesn't get a show on the air, or this checkout logs an error the older one doesn't. Use it with tools/check-same.py for refactors and CSS
cleanup. Known noise it ignores: the tutorial spotlight (#tut) position. A sub-pixel difference on SVG text can be
font-loading timing — rerun that walk old-vs-old (ONLY=<walk> VW=<width>) to check.
Needs: pip install playwright (set CHROME_PATH if Playwright's own Chromium isn't installed). Takes 5-6 minutes for
the full set (three walks at two widths), three at a time; JOBS=<n> changes that.
"""
import asyncio, subprocess, sys, json, os, random, re, shutil, argparse
import browser
from oldbuild import checkout
from playwright.async_api import async_playwright

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
_ap = argparse.ArgumentParser(); _ap.add_argument('commit'); _ap.add_argument('--walks', type=int, default=2); _ap.add_argument('--steps', type=int, default=50)
_A = _ap.parse_args()
OLD = checkout(_A.commit)
# the version label is on every screen, and its width moves the header: give the older copy this checkout's version
_ver = re.search(r"const APP_VERSION='v\d+'", open(os.path.join(ROOT, 'index.html'), encoding='utf8').read()).group(0)
_p = os.path.join(OLD, 'index.html'); _h = open(_p, encoding='utf8').read(); open(_p, 'w', encoding='utf8').write(re.sub(r"const APP_VERSION='v\d+'", _ver, _h))
NEW, WALKS, STEPS = ROOT, _A.walks, _A.steps
JOBS = int(os.environ.get('JOBS', '3'))  # walks at once
LIVE = "let g=0;while(S.phase==='draft'&&g++<2000){const b=onClock();const c=draftChoice(b);if(!c){finishDraft();break}draftPick(c.id,b)};;closeModal();try{mandAccept()}catch(e){};S.crisis=S.pitch=null;closeModal();go('book');suggestFill();;goLive()"  # week 1's network mandate waits at the office door: answered, or Go live only opens the office

SEED = """(()=>{let s=%d;Math.random=()=>{s=(s*1103515245+12345)%%2147483648;return s/2147483648};
const T0=Date.UTC(2026,10,26,12);let now=T0;const OD=Date;
window.Date=class extends OD{constructor(...a){if(!a.length)super(now);else super(...a)}static now(){return now}};
performance.now=()=>now-T0;
const q=[];let id=1;
window.setTimeout=(f,ms,...a)=>{const i=id++;q.push({i,t:now+Math.max(0,+ms||0),f,a});return i};
window.setInterval=(f,ms,...a)=>{const i=id++;const r=Math.max(10,+ms||0);q.push({i,t:now+r,f,a,rep:r});return i};
window.clearTimeout=window.clearInterval=i=>{const k=q.findIndex(x=>x.i===i);if(k>=0)q.splice(k,1)};
window.requestAnimationFrame=f=>window.setTimeout(()=>f(now-T0),16);window.cancelAnimationFrame=i=>window.clearTimeout(i);
window.requestIdleCallback=f=>window.setTimeout(()=>f({timeRemaining:()=>10,didTimeout:false}),1);
window.__adv=ms=>{const end=now+ms;let g=0;while(g++<50000){let k=-1;for(let j=0;j<q.length;j++)if(k<0||q[j].t<q[k].t||(q[j].t===q[k].t&&q[j].i<q[k].i))k=j;
  if(k<0||q[k].t>end)break;const x=q[k];now=x.t;if(x.rep)x.t+=x.rep;else q.splice(k,1);
  try{typeof x.f==='function'?x.f(...x.a):(0,eval)(x.f)}catch(e){console.error(e)}}now=end;return g};
let cr=99991;const c8=()=>{cr=(cr*1103515245+12345)%%2147483648;return cr&255};crypto.getRandomValues=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);for(let i=0;i<u.length;i++)u[i]=c8();return a};crypto.randomUUID=()=>'00000000-0000-4000-8000-'+String(c8()*1e9+c8()).padStart(12,'0').slice(-12);
window.__reseed=n=>{s=n;cr=n+99991};
try{localStorage.clear()}catch(e){}})();"""

CAP = r"""(detail)=>{
 document.getAnimations().forEach(a=>{try{a.finish()}catch(e){try{a.pause();a.currentTime=0}catch(e2){}}});
 const H=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)};
 const norm=s=>s.replace(/\bv\d{3,4}\b/g,'vX').replace(/aegm-v\d+/g,'aegm-vX').replace(/blob:[^"')\s]+/g,'blob:X').replace(/127\.0\.0\.1:\d+/g,'HOST').replace(/card flowc venpull/g,'card venpull');
 // reading a property's name is most of the cost: every element has the same standard ones in the same order (then its custom ones), so read those names once
 const STD=[...getComputedStyle(document.body)].filter(p=>!p.startsWith('--')),N=STD.length;
 const ser=cs=>{const a=[];let j=0;if(cs[0]===STD[0]&&cs[N-1]===STD[N-1])for(;j<N;j++)a.push(STD[j]+':'+cs.getPropertyValue(STD[j]));
  const own=[];for(;j<cs.length;j++){const p=cs[j];own.push(p+':'+cs.getPropertyValue(p))}return a.concat(own.sort()).join(';')};
 const els=[...document.querySelectorAll('body *')].filter(e=>!e.closest('#tut'));
 const st=[];const det={};
 for(let i=0;i<els.length;i++){const el=els[i];const cs=getComputedStyle(el);let s=ser(cs);
  for(const ps of ['::before','::after']){const c=getComputedStyle(el,ps);if(c.content&&c.content!=='none'&&c.content!=='normal'){s+='|'+ps+'{'+ser(c)+'}'}}
  s=norm(s);st.push(H(s));if(detail&&detail.includes(i))det[i]={path:(el.tagName+'.'+[...el.classList].join('.')+(el.id?'#'+el.id:'')),s}}
 const cl=document.body.cloneNode(true);cl.querySelectorAll('script,#tut').forEach(e=>e.remove());const bh=norm(cl.innerHTML);
 window.__BH=bh;return {html:H(bh),htmlLen:bh.length,n:els.length,st,det}}"""

LIST = r"""()=>{const bad=/export|import|sign in|sign out|stop syncing|back up|backup|restore|download|install|test connection|use on another device|copy|share|join|host|invite|update|reset|delete|photo|paste|find|upload|bulk|log in|leave|tv mode|party|online|league/i;
 const els=[...document.querySelectorAll('button,[onclick],.choice,summary,a[href]')].filter(e=>{if(e.disabled)return false;const r=e.getBoundingClientRect();if(!r.width||!r.height)return false;
  const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.pointerEvents==='none')return false;const t=(e.textContent||'')+' '+(e.getAttribute('onclick')||'')+' '+(e.getAttribute('aria-label')||'');return !bad.test(t)&&!(e.tagName==='A'&&!/^#|javascript/.test(e.getAttribute('href')||''))});
 window.__L=els;return els.map(e=>(e.textContent||'').trim().slice(0,40))}"""

async def serve(port, d):
    return subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '-d', d, '--bind', '127.0.0.1'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

async def reseed(pages, n):
    # loading (photos, storage, the service worker) uses up random numbers at its own pace: start every action from the same dice
    for p in pages: await p.evaluate(f'__reseed({n})')

async def adv(pg, ms):
    for _ in range(3):
        await pg.evaluate(f"__adv({ms//3})"); await pg.wait_for_timeout(30)

async def page(b, port, seed, vw):
    ctx = await b.new_context(viewport=vw)
    pg = await ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.on('console', lambda m: errs.append('console: ' + m.text[:160]) if m.type in ('error', 'warning') and not re.search(r'Failed to load resource|Firebase|firebase|network', m.text) else None)
    pg.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
    await pg.add_init_script(SEED % seed)
    await pg.goto(f'http://127.0.0.1:{port}/index.html'); await pg.wait_for_timeout(2500); await adv(pg, 3000)
    # past the title screen, onto New game (builds from before v977 open there)
    await pg.evaluate("window.titleNew&&titleUp()&&titleNew()"); await adv(pg, 500)
    return ctx, pg, errs

async def faces(pg):
    # generated faces (looks.js) are drawn in real time, not on the virtual clock, and slower the busier the machine: wait until each has its
    # picture, then tick on, so what the page does about them has happened too
    # (polled from here: wait_for_function would poll on the page's own timers, which this script holds still)
    for _ in range(600):
        if await pg.evaluate("[...document.querySelectorAll('img[data-lk]')].every(i=>i.src.startsWith('blob:')&&i.complete)"):
            await adv(pg, 150); return True
        await pg.wait_for_timeout(100)
    return False

async def compare(po, pn, label, report):
    # some touches (keyboard hints, photos) land a moment after a screen is drawn: a mismatch only counts if it's still there once both have settled
    for t in range(4):
        if not all(await asyncio.gather(faces(po), faces(pn))): report['log'].append(f'  faces not drawn after a minute: {label}')
        a, b = await asyncio.gather(*(p.evaluate(f"({CAP})(null)") for p in (po, pn)))
        if a['html'] == b['html'] and a['st'] == b['st']: break
        if t < 3:
            await reseed((po, pn), 4000 + t); await asyncio.gather(adv(po, 900), adv(pn, 900)); await pn.wait_for_timeout(300)
    bad = []
    if a['n'] != b['n']: bad.append(f"element count {a['n']} vs {b['n']}")
    if a['html'] != b['html']:
        ha = await po.evaluate("window.__BH"); hb = await pn.evaluate("window.__BH")
        j = next((j for j in range(min(len(ha), len(hb))) if ha[j] != hb[j]), 0)
        bad.append(f"html differs ({a['htmlLen']} vs {b['htmlLen']}): {ha[max(0,j-150):j+80]!r} VS {hb[max(0,j-150):j+80]!r}")
    diff = [i for i in range(min(len(a['st']), len(b['st']))) if a['st'][i] != b['st'][i]]
    if diff:
        da = await po.evaluate(f"({CAP})({json.dumps(diff[:3])})"); db = await pn.evaluate(f"({CAP})({json.dumps(diff[:3])})")
        for i in diff[:3]:
            x, y = da['det'][str(i)], db['det'][str(i)]
            xs, ys = x['s'], y['s']; j = next((j for j in range(min(len(xs), len(ys))) if xs[j] != ys[j]), min(len(xs), len(ys)))
            pd = [xs[max(0, j-90):j+60], ys[max(0, j-90):j+60]]
            bad.append(f"style differs on {x['path']}: {pd}")
        bad.append(f"{len(diff)} elements with style differences")
    report['states'] += 1
    if bad:
        report['diffs'].append((label, bad)); report['log'].append('\n    '.join(['  DIFF', label, *[x[:420] for x in bad[:2]]]))
    return not bad

async def walk(b, ports, seed, vw, steps, report, prefix=''):
    co, po, eo = await page(b, ports[0], seed, vw); cn, pn, en = await page(b, ports[1], seed, vw)
    rng = random.Random(seed * 7 + vw['width'])
    try:
        if not await compare(po, pn, f'{seed}/{vw["width"]} boot', report): return
        n = seed
        # "Skip tutorial", when both builds have it (v1057): no tours or tips over the screens being compared
        skip = [await p.evaluate("typeof tutSkip==='function'") for p in (po, pn)]
        for js in ["startGame()", "tutSkip()" if all(skip) else "closeModal()", "simDraft()", "closeModal&&closeModal()"]:
            n += 1; await reseed((po, pn), n)
            for p in (po, pn):
                try: await p.evaluate(f"(()=>{{try{{if(typeof TUT!=='undefined'&&TUT&&typeof tutEnd==='function')tutEnd()}}catch(e){{}};{js}}})()")
                except Exception: pass
            await asyncio.gather(adv(po, 1500), adv(pn, 1500))
            if not await compare(po, pn, f'{seed}/{vw["width"]} {js}', report): return
        if prefix:
            for js in prefix.split(';;'):
                n += 1; await reseed((po, pn), n)
                for p in (po, pn):
                    try: await p.evaluate(f"(()=>{{{js}}})()")
                    except Exception as ex: report['log'].append('  prefix err ' + str(ex)[:120])
                await asyncio.gather(adv(po, 2500), adv(pn, 2500))
                if not await compare(po, pn, f'{seed}/{vw["width"]} prefix {js[:40]}', report): return
            if not await pn.evaluate("typeof SRV!=='undefined'&&!!SRV"):
                report['diffs'].append((f'{seed}/{vw["width"]}', ['no show aired'])); report['log'].append('  the live walk never got a show on the air: fix LIVE at the top of this script'); return
        clicked = []
        for k in range(steps):
            la = await po.evaluate(f"({LIST})()"); lb = await pn.evaluate(f"({LIST})()")
            if la != lb:
                report['diffs'].append((f'{seed}/{vw["width"]} step {k}', ['clickable lists differ'])); report['log'].append(f'  DIFF clickables {seed} {k}'); break
            if not la:
                report['log'].append(f'  no clickables at step {k}'); break
            i = rng.randrange(len(la)); n += 1; await reseed((po, pn), n)
            for p in (po, pn):
                try: await p.evaluate(f"(()=>{{const e=window.__L[{i}];if(e)e.click()}})()")
                except Exception as ex: pass
            await asyncio.gather(adv(po, 1500), adv(pn, 1500))
            if po.url.split('/',3)[3] != pn.url.split('/',3)[3] or '127.0.0.1' not in po.url:
                report['log'].append(f'  url {po.url}'); break
            clicked.append(la[i][:28]); ok = await compare(po, pn, f'{seed}/{vw["width"]} step {k} [{la[i]}]', report)
            if not ok: break
        report['log'].append('  clicked: ' + ' | '.join(clicked))
    finally:
        report['errs_old'] += eo; report['errs_new'] += en
        await co.close(); await cn.close()

async def main():
    P1, P2 = (int(x) for x in os.environ.get('PORTS', '9101,9102').split(','))
    srv = [await serve(P1, OLD), await serve(P2, NEW)]
    await asyncio.sleep(1)
    report = {'states': 0, 'diffs': [], 'errs_old': [], 'errs_new': []}
    slots = asyncio.Semaphore(JOBS)
    async def run(b, w, vw):
        # its own report, printed in one piece when the walk ends, so walks don't mix their lines
        mine = {'states': 0, 'diffs': [], 'errs_old': [], 'errs_new': [], 'log': []}
        async with slots:
            try: await walk(b, (P1, P2), 1000 + w * 17, vw, STEPS, mine, LIVE if w == WALKS else '')
            finally:
                for k in report: report[k] += mine[k]
                print(*mine['log'], f"walk {w} {vw['width']}: {mine['states']} states, {len(mine['diffs'])} diffs", sep='\n', flush=True)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(**browser.options())
            widths = [{'width': int(os.environ['VW']), 'height': 844}] if os.environ.get('VW') else [{'width': 390, 'height': 844}, {'width': 1400, 'height': 900}]
            await asyncio.gather(*(run(b, w, vw) for w in ([int(os.environ['ONLY'])] if os.environ.get('ONLY') else range(WALKS + 1)) for vw in widths))
            await b.close()
    finally:
        [s.kill() for s in srv]
    print('STATES', report['states'], 'DIFFS', len(report['diffs']))
    print('errors old', len(report['errs_old']), 'new', len(report['errs_new']))
    shutil.rmtree(OLD, ignore_errors=True)
    new_errs = sorted({re.sub(r'127\.0\.0\.1:\d+', 'HOST', e) for e in report['errs_new']} - {re.sub(r'127\.0\.0\.1:\d+', 'HOST', e) for e in report['errs_old']})
    if new_errs: print('errors only this checkout logs:', new_errs[:4])
    ok = not report['diffs'] and not new_errs
    print('Same screens ✓' if ok else 'The screens differ ✗'); sys.exit(0 if ok else 1)

asyncio.run(main())
