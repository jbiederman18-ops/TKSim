#!/usr/bin/env python3
"""Checks that the shared photos (packsync.js) and the device's photo storage (index.html, loadImg) survive bad luck.

A small made-up photo pack is served from this computer, so nothing is downloaded. Each case is its own device: a first
launch, a relaunch, a photo the player deleted, storage that was wiped, fails once, always fails or never answers, a slow
file, a file that fails once, a connection that never answers, a photo saved before the others have loaded, slow storage,
where the menu's cards come first, a first request to open it that never answers, and the small copies of the menu's cards:
kept even when the game is closed right after they show, shown while the storage is silent, replaced when their photo is gone, and saved even when there's no room left for saved games.
loses-photos loses them every time it closes: they download once more, then come from a second copy, and aren't called new.
game-first is a saved game: its roster's photos come first, before the menu, and a save partway through loses nothing.
small-first, upgrade and no-webp are about the pack itself: small versions come before the real ones and a photo changed in
between is left alone; a device with the first (JPEG) pack gets the WebP one and keeps its cut-outs; a browser without WebP,
or a game older than the upload, gets the first pack.

    python3 tools/check-photos.py        # about a minute; the cases run at the same time
"""
import asyncio, base64, http.server, json, os, sys, threading, time
import browser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')
WEBP = base64.b64decode('UklGRkoAAABXRUJQVlA4WAoAAAAQAAAAAAAAAAAAQUxQSAwAAAARBxAR/Q9ERP8DAABWUDggGAAAABQBAJ0BKgEAAQAAAP4AAA3AAP7mtQAAAA==')
PACK, HITS, FILES, SMALL, OPEN_UP = {}, {}, 4, 20, set()
CUTS = ('small-first', 'upgrade', 'no-webp')  # these devices' pack has cut-outs too


def fnv(s):
    h = 0x811c9dc5
    for c in s.encode():
        h = ((h ^ c) * 0x01000193) & 0xffffffff
    return format(h, 'x')


def mark(url):  # tkOf in cut.js
    h, s = 5381, ''
    for c in f'{len(url)}:{url[-24:]}':
        h = (h * 33 + ord(c)) & 0xffffffff
    while h:
        h, r = divmod(h, 36)
        s = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + s
    return s


def data(kind, body, tk=None):
    return f'data:image/{kind};' + (f'tk={tk};' if tk else '') + 'base64,' + base64.b64encode(body).decode()


def build(ids):
    """The first pack is index.json with four p- files. The second is index2.json: four b- files, where the first 20 wrestlers
    have a small version, and b-4 with those 20 in full. 'cuts/' holds both again with cut-outs for ten of them."""
    for at, n in (('', 0), ('cuts/', 10)):
        old = [{k: data('png', PNG + k.encode()) for k in ids[i::FILES]} for i in range(FILES)]
        if n:
            old.append({'cut:' + k: data('jpeg', b'old cut ' + k.encode(), mark(data('png', PNG + k.encode()))) for k in ids[:n]})
        for i, c in enumerate(old):
            PACK[f'{at}p-{i}.json'] = json.dumps(c).encode()
        PACK[at + 'index.json'] = json.dumps({'type': 'tksim-photo-pack', 'v': 1, 'chunks': [{'f': f'p-{i}.json', 'h': {k: fnv(v) for k, v in c.items()}} for i, c in enumerate(old)]}).encode()
        full = lambda k: WEBP + b'full ' + k.encode()
        new = [[(k, WEBP + b'small ' + k.encode() if k in ids[:SMALL] else full(k), None) for k in ids[i::FILES]] for i in range(FILES)]
        new.append([(k, full(k), None) for k in ids[:SMALL]])
        if n:
            new.append([('cut:' + k, b'new cut ' + k.encode(), mark(data('webp', full(k)))) for k in ids[:n]])
        for i, c in enumerate(new):
            PACK[f'{at}b-{i}.bin'] = b''.join(x[1] for x in c)
        PACK[at + 'index2.json'] = json.dumps({'type': 'tksim-photo-pack', 'v': 2, 'files': [
            {'f': f'b-{i}.bin', 'p': [[k, fnv(data('webp', x, m)), len(x)] + ([m] if m else []) for k, x, m in c]} for i, c in enumerate(new)]}).encode()


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a):
        super().__init__(*a, directory=ROOT)

    def log_message(self, *a):
        pass

    def do_GET(self):
        """/fakepack/<case>/<file>"""
        if not self.path.startswith('/fakepack/'):
            return super().do_GET()
        case, f = self.path.split('?')[0].split('/')[2:4]
        n = HITS[case, f] = HITS.get((case, f), 0) + 1
        try:
            if case == 'stalled':
                time.sleep(40)
            if case == 'fails-once' and f == 'b-1.bin' and n == 1:
                return self.send_error(503)
            if case == 'upgrade' and f == 'index2.json' and 'upgrade' not in OPEN_UP:
                return self.send_error(404)
            if (case, f) in (('small-first', 'b-4.bin'), ('upgrade', 'b-5.bin')):
                while case + f not in OPEN_UP:
                    time.sleep(.05)
            body = PACK[('cuts/' if case in CUTS else '') + f]
            self.send_response(200)
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            if case == 'slow' and f == 'b-0.bin':
                for i in range(9):  # 18 seconds for one file, never silent for long
                    self.wfile.write(body[i * 50:(i + 1) * 50])
                    self.wfile.flush()
                    time.sleep(2)
                body = body[450:]
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass


# cut.js's own mark for the photo a cut-out was made from (tkOf)
TK = """(u=>{const s=u.length+':'+u.slice(-24);let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36)})(IMG[k])"""

STATE = """(()=>({ready:PACKREADY,photos:Object.keys(IMG).length,saved:PSAVED&&Object.keys(PSAVED).length,
 list:Object.keys(JSON.parse(localStorage.tksim_pack||'{}')).length,ls:localStorage.getItem(KEY+'_img'),
 cards:document.querySelectorAll('#ttl .tkc').length,real:[...document.querySelectorAll('#ttl .tkc .tcp img[data-ph]')].length}))()"""
# How the photo storage misbehaves: %s is the body of a replacement open()
OPEN = """{const o=IDBFactory.prototype.open;let n=0;IDBFactory.prototype.open=function(...a){if(a[0]==='allelitegm'){%s}return o.apply(this,a)}}"""
# Reading the photos in bulk goes slowly; the menu reads its ten or fewer in one go, so they aren't held. %s runs once a held read is done (r is the real request, f the stand-in)
BULK = """{const g=IDBObjectStore.prototype.get,seen=new WeakMap();IDBObjectStore.prototype.get=function(...a){const r=g.apply(this,a),n=(seen.get(this.transaction)||0)+1;
  seen.set(this.transaction,n);if(this.name!=='img'||n<=10)return r;window.HELD=(window.HELD||0)+1;const f={};r.onsuccess=()=>{%s};return f}}"""
DISK = """new Promise((res,rej)=>{const r=indexedDB.open('allelitegm',1);r.onerror=()=>rej(r.error);r.onsuccess=()=>{const q=r.result.transaction('img').objectStore('img').count();q.onsuccess=()=>{r.result.close();res(q.result)}}})"""


async def main():
    from playwright.async_api import async_playwright
    http.server.ThreadingHTTPServer.request_queue_size = 256  # twenty games open at once; the usual queue of 5 stalls some
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{srv.server_port}'
    source = open(os.path.join(ROOT, 'packsync.js'), encoding='utf-8').read()
    start = source.index('function packUrl(f)')
    end = source.index('\n', start)
    problems = []

    async with async_playwright() as p:
        b = await p.chromium.launch(**browser.options())

        async def device(case):
            c = await b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
            js = source[:start] + f"function packUrl(f){{return '/fakepack/{case}/'+f}}" + source[end:]
            if case == 'no-webp':
                assert 'const packWebp=()=>' in js
                js = js.replace('const packWebp=()=>', 'const packWebp=()=>false&&')
            await c.route('**/packsync.js', lambda r: r.fulfill(body=js, content_type='text/javascript'))
            return c

        async def launch(c, case, init=None):
            pg = await c.new_page()
            pg.on('pageerror', lambda e: problems.append(f'{case}: page error: {e}'))
            if init:
                await pg.add_init_script(init)
            await pg.goto(base + '/index.html')
            return pg

        async def until(pg, case, js, secs, what):
            try:
                await pg.wait_for_function(js, timeout=secs * 1000)
            except Exception:
                problems.append(f'{case}: {what}; {await pg.evaluate(STATE)}')

        def expect(case, ok, what, st):
            if not ok:
                problems.append(f'{case}: {what}; {st}')

        def downloads(case):
            return sum(n for (k, f), n in HITS.items() if k == case and not f.startswith('index'))

        # the made-up pack uses real wrestlers' ids, so the menu can deal them
        pg = await b.new_page()
        await pg.goto(base + '/index.html')
        ids = await pg.evaluate("RAW.trim().split('\\n').map(l=>slug(l.trim().split('|')[0])).slice(0,60)")
        await pg.close()
        build(ids)
        ALL = f"PACKREADY&&Object.keys(IMG).length==={len(ids)}&&!{json.dumps([data('webp', WEBP + b'small ' + k.encode()) for k in ids[:SMALL]])}.some(u=>Object.values(IMG).includes(u))"

        async def filled(case):
            c = await device(case)
            pg = await launch(c, case)
            await until(pg, case, ALL, 20, 'first launch did not get every photo')
            await until(pg, case, "document.querySelectorAll('#ttl .tkc img[data-ph]').length===5", 5, 'the menu has no photo cards')
            return c, pg

        WIPE = "(async()=>{(await idb()).close();await new Promise((r,j)=>{const q=indexedDB.deleteDatabase('allelitegm');q.onsuccess=r;q.onerror=q.onblocked=j})})()"
        TOLD = "document.querySelector('#toast').textContent.includes('added')"

        async def relaunch():
            case = 'relaunch'
            c, pg = await filled(case)
            await pg.evaluate(f"(async()=>{{delete IMG['{ids[3]}'];saveImg();await new Promise(r=>setTimeout(r,500))}})()")
            await pg.close()
            before = downloads(case)
            pg = await launch(c, case)
            await until(pg, case, 'PACKREADY', 20, 'the pack never settled')
            st = await pg.evaluate(STATE)
            expect(case, st['photos'] == len(ids) - 1, 'a deleted photo came back, or others went', st)
            expect(case, downloads(case) == before, 'photos were downloaded again', st)

        async def wiped():
            case = 'wiped'
            c, pg = await filled(case)
            await pg.evaluate(WIPE)
            await pg.close()
            pg = await launch(c, case)
            await until(pg, case, ALL, 20, 'lost photos were not downloaded again')
            st = await pg.evaluate(STATE)
            expect(case, st['saved'] == len(ids) and st['real'] == 5, 'not saved, or no photo cards', st)

        async def loses_photos():
            """A device that loses its photos every time it closes downloads them once more, then uses its second copy, and never says they were added"""
            case = 'loses-photos'
            c, pg = await filled(case)
            await until(pg, case, TOLD, 3, 'a new device was not told its photos were added')
            await pg.evaluate("localStorage.removeItem('tksim_pack')")  # no room for the list, as with many saved games
            for i in range(3):
                await pg.evaluate(WIPE)
                await pg.close()
                before = downloads(case)
                pg = await launch(c, case)
                await until(pg, case, ALL, 20, 'lost photos did not come back')
                await pg.wait_for_timeout(300)
                st = await pg.evaluate(STATE)
                expect(case, st['saved'] == len(ids) and not await pg.evaluate(TOLD), 'not saved, or announced as new', st)
                expect(case, (downloads(case) == before) == (i > 0), f'loss {i + 1}: {downloads(case) - before} downloads', st)
                says = await pg.evaluate("titleSaves(),document.querySelector('#modal').textContent")
                expect(case, ('second copy' if i else 'downloaded again') in says, 'Saves & backups does not say what happened', says[-400:])
                if i == 1:  # one copy is damaged: only that file downloads
                    await pg.evaluate("caches.open('tksim-pack').then(c=>c.put('b-0.bin',new Response('x')))")
                    await pg.evaluate(WIPE)
                    await pg.close()
                    before = downloads(case)
                    pg = await launch(c, case)
                    await until(pg, case, ALL, 20, 'a damaged copy left photos missing')
                    expect(case, downloads(case) == before + 1, f'a damaged copy: {downloads(case) - before} downloads', st)

        async def open_fails_once():
            case = 'open-fails-once'
            c, pg = await filled(case)
            await pg.close()
            before = downloads(case)
            pg = await launch(c, case, OPEN % "if(!n++)throw new Error('lost')")
            await until(pg, case, ALL, 20, 'photos missing')
            st = await pg.evaluate(STATE)
            expect(case, st['saved'] == len(ids) and downloads(case) == before, 'the storage was not opened again', st)

        async def storage_out(case, body):
            c, pg = await filled(case)
            await pg.close()
            pg = await launch(c, case, OPEN % body)
            await until(pg, case, "document.querySelectorAll('#ttl .tkc').length===5", 16, 'the menu never dealt its cards')
            await until(pg, case, ALL, 25, 'photos not shown for the session')
            await until(pg, case, "document.querySelectorAll('#ttl .tkc img[data-ph]').length===5", 5, 'no photo cards')
            await pg.evaluate("(async()=>{IMG.mine='data:image/png;base64,AAAA';saveImg();await new Promise(r=>setTimeout(r,300))})()")
            st = await pg.evaluate(STATE)
            expect(case, json.loads(st['ls'] or '{}') == {'mine': 'data:image/png;base64,AAAA'}, "only the player's own photo belongs in localStorage", {'ls': len(st['ls'] or '')})
            expect(case, st['list'] == len(ids), 'the list of handled photos changed', {**st, 'ls': None})
            await pg.close()
            pg = await launch(c, case)
            await until(pg, case, f"PACKREADY&&Object.keys(IMG).length==={len(ids) + 1}&&!!IMG.mine", 20, "the player's photo was not kept once storage worked again")

        async def slow():
            c = await device('slow')
            pg = await launch(c, 'slow')
            await until(pg, 'slow', ALL, 40, 'a slow file was given up on')
            st = await pg.evaluate(STATE)
            expect('slow', st['real'] == 5, 'no photo cards', st)

        async def fails_once():
            case = 'fails-once'
            c = await device(case)
            pg = await launch(c, case)
            await until(pg, case, f"PACKREADY&&Object.keys(IMG).length==={len(ids) - len([k for k in ids[1::FILES] if k not in ids[:SMALL]])}", 15, 'one failed file stopped the others')
            await until(pg, case, ALL, 20, 'the failed file was not tried again')

        async def stalled():
            c = await device('stalled')
            pg = await launch(c, 'stalled')
            await until(pg, 'stalled', "document.querySelectorAll('#ttl .tkc').length===5", 16, 'the menu waited for photos that never came')

        async def early_save():
            case = 'early-save'
            c, pg = await filled(case)
            await pg.close()
            pg = await launch(c, case, """addEventListener('DOMContentLoaded',()=>{});{const o=IDBFactory.prototype.open;IDBFactory.prototype.open=function(...a){
              if(a[0]!=='allelitegm'||window.EARLY)return o.apply(this,a);window.EARLY=true;
              setTimeout(()=>{window.EMPTY=!Object.keys(IMG).length;IMG.mine='data:image/png;base64,AAAA';saveImg()},0);
              throw new Error('lost')}}""")
            await until(pg, case, 'PACKREADY', 20, 'the pack never settled')
            st = await pg.evaluate(STATE)
            expect(case, await pg.evaluate('window.EMPTY===true'), 'the test saved too late to mean anything', st)
            disk = await pg.evaluate(DISK)
            expect(case, disk == len(ids) + 1 == st['photos'], f'saving during startup lost photos ({disk} on the device)', st)

        async def slow_storage():
            case = 'slow-storage'
            c, pg = await filled(case)
            await pg.close()
            pg = await launch(c, case, BULK % "const t=setInterval(()=>{if(window.LETIN){clearInterval(t);f.result=r.result;f.onsuccess()}},50)")
            await until(pg, case, "document.querySelectorAll('#ttl .tkc img[data-ph]').length===5", 10, 'the menu has no photo cards')
            st = await pg.evaluate(STATE)
            expect(case, await pg.evaluate('window.HELD>0') and st['photos'] < len(ids) and not st['ready'], 'the menu waited for every photo', st)
            was = await pg.evaluate("[...document.querySelectorAll('#ttl .tcn')].map(x=>x.textContent).join()")
            await pg.evaluate('window.LETIN=true;0')
            await until(pg, case, ALL, 20, 'the rest of the photos never came')
            expect(case, was == await pg.evaluate("[...document.querySelectorAll('#ttl .tcn')].map(x=>x.textContent).join()"), 'the cards changed as photos arrived', st)

        async def game_first():
            """Your roster's photos come first, and cut-outs last. They're usable before the rest are in, a save then loses nothing, and the game isn't drawn under the menu"""
            case = 'game-first'
            c, pg = await filled(case)
            mine = await pg.evaluate("""(async()=>{startGame();tutSkip();closeModal();let g=0;
              while(S.phase==='draft'&&g++<2000){const b=onClock(),c=draftChoice(b);if(!c){finishDraft();break}draftPick(c.id,b)}
              closeModal();go('home');saveLocal();const l=Object.keys(IMG),m=ownList('p').map(w=>w.id).filter(k=>IMG[k]);
              l.slice(0,40).forEach(k=>{IMG['cut:'+k]='data:image/jpeg;tk='+tkOf(IMG[k])+';base64,AAAA'});await saveImgNow();await new Promise(r=>setTimeout(r,300));return m})()""".replace('tkOf(IMG[k])', TK))
            await pg.close()
            pg = await launch(c, case, """{const g=IDBObjectStore.prototype.get;window.ORDER=[];IDBObjectStore.prototype.get=function(k){if(this.name==='img')ORDER.push(k);
              const r=g.call(this,k);if(!String(k).startsWith('cut:')||window.LETIN||ORDER.filter(x=>x===k).length>1)return r;
              const f={};r.onsuccess=()=>{const t=setInterval(()=>{if(window.LETIN){clearInterval(t);f.result=r.result;f.onsuccess()}},50)};return f}}""")
            await until(pg, case, f"Object.keys(IMG).filter(k=>!k.startsWith('cut:')).length==={len(ids)}", 10, 'the photos waited for the cut-outs')
            await until(pg, case, 'titleUp()', 15, 'the menu did not open')
            st = await pg.evaluate(STATE)
            order = await pg.evaluate('ORDER')
            expect(case, mine and set(order[:len(mine)]) == set(mine), 'your roster was not read first', {'mine': mine, 'read': order[:len(mine)]})
            expect(case, await pg.evaluate("!IMGALL&&!!S&&!document.querySelector('#app main')"), 'the game was drawn under the menu, or everything was already in', st)
            await pg.evaluate("IMG.mine='data:image/png;base64,AAAA';saveImg();window.LETIN=true;0")
            await until(pg, case, 'IMGALL&&PACKREADY', 15, 'the cut-outs never came')
            await pg.wait_for_timeout(400)
            disk = await pg.evaluate(DISK)
            expect(case, disk == len(ids) + 41, f'a save while photos loaded lost some ({disk} on the device)', st)
            await pg.evaluate('titlePlay()')
            await until(pg, case, "!titleUp()&&!!document.querySelector('#app main')", 5, 'leaving the menu did not draw the game')

        COPIES = "caches.open('tksim-hand').then(c=>c.match('tksim-hand.json')).then(r=>r?r.json():null)"
        SILENT = OPEN % 'return {}'

        async def kept(pg, case, secs, what):
            # wait_for_function takes a promise for a yes, so this asks and waits for the answer itself
            end = time.time() + secs
            while not await pg.evaluate(COPIES):
                if time.time() > end:
                    problems.append(f'{case}: {what}; {await pg.evaluate(STATE)}')
                    return
                await pg.wait_for_timeout(50)

        async def with_hand(case):
            c, pg = await filled(case)
            await kept(pg, case, 15, 'the small copies of the cards were not kept')
            return c, pg

        NAMES = "[...document.querySelectorAll('#ttl .tcn')].map(x=>x.textContent).join()"
        CARDS = "document.querySelectorAll('#ttl .tthand.go .tkc img[data-ph]').length===5"

        async def hand_first():
            case = 'hand-first'
            c, pg = await with_hand(case)
            await pg.close()
            pg = await launch(c, case, OPEN % "if(!window.LETIN)return {}")
            await until(pg, case, CARDS, 3.5, 'the menu waited for the photo storage')
            st = await pg.evaluate(STATE)
            was = await pg.evaluate(NAMES)
            expect(case, not st['photos'], 'the test let the photos in too soon', st)
            before = downloads(case)
            await pg.evaluate('window.LETIN=true')
            await until(pg, case, ALL, 20, 'the photos never came')
            expect(case, was == await pg.evaluate(NAMES), 'the cards changed as photos arrived', st)
            await pg.evaluate("(async()=>{saveImg();await new Promise(r=>setTimeout(r,300))})()")
            small = await pg.evaluate("(async()=>{const u=(await " + COPIES + ").l.map(c=>c.u);return Object.values(IMG).some(x=>u.includes(x))})()")
            expect(case, not small and downloads(case) == before, 'a small copy took the place of a photo, or photos were downloaded again', st)

        async def hand_quick_exit():
            case = 'hand-quick-exit'
            c, pg = await filled(case)
            await pg.evaluate("caches.delete('tksim-hand')")
            await pg.close()
            # the rest of the photos never finish loading, as when the game is closed right after the cards show
            pg = await launch(c, case, BULK % "")
            await until(pg, case, CARDS, 5, 'the cards did not come first')
            await kept(pg, case, 2, 'closing the game right after the cards showed lost their small copies')
            expect(case, await pg.evaluate('window.HELD>0&&!PACKREADY'), 'the test let the photos in too soon', await pg.evaluate(STATE))

        async def hand_changed():
            case = 'hand-changed'
            c, pg = await with_hand(case)
            who = await pg.evaluate("(async()=>{const k=(await " + COPIES + ").l[0].k;delete IMG[k];saveImg();await new Promise(r=>setTimeout(r,400));return k})()")
            await pg.close()
            pg = await launch(c, case)
            await until(pg, case, f"Object.keys(IMG).length==={len(ids) - 1}&&{CARDS}&&!document.querySelector('#ttl .tkc img[data-ph=\"{who}\"]')", 15, 'a removed photo stayed on the menu')

        async def second_open():
            case = 'second-open'
            c, pg = await filled(case)
            await pg.close()
            before = downloads(case)
            pg = await launch(c, case, OPEN % "if(!n++)return {}")
            await until(pg, case, ALL, 20, 'photos missing')
            st = await pg.evaluate(STATE)
            opened = await pg.evaluate('PHT.open')
            expect(case, 0 < opened < 3500 and downloads(case) == before, f'the storage was not asked again soon ({opened:.0f} ms)', st)

        async def no_room():
            case = 'no-room'
            c, pg = await filled(case)
            await pg.evaluate("caches.delete('tksim-hand')")
            await pg.evaluate("(()=>{let n=1<<20;for(let i=0;n>16;i++)try{localStorage.setItem('fill'+i,'x'.repeat(n))}catch(e){n>>=1}})()")
            await pg.close()
            pg = await launch(c, case)
            await kept(pg, case, 15, 'a full save space kept the small copies from being saved')
            await pg.close()
            pg = await launch(c, case, SILENT)
            await until(pg, case, CARDS, 3.5, 'a full save space made the menu wait for the photo storage')

        # which version of each photo is showing (o: the first pack, s: small, f: full), and whether its cut-out belongs to it
        KINDS = """(()=>{const o={};for(const k in IMG)if(!k.startsWith('cut:')){const b=IMG[k].startsWith('data:image/png')?'o':atob(IMG[k].split(',')[1]).includes('small ')?'s':'f';o[k]=b+(photoHasCut(k)?'+':'')}return o})()"""

        def versions(first, rest, but={}):
            return {**{k: (first if i < SMALL else rest) + ('+' if but is not None and i < 10 and first != 's' else '') for i, k in enumerate(ids)}, **(but or {})}

        async def small_first():
            case = 'small-first'
            c = await device(case)
            pg = await launch(c, case)
            await until(pg, case, f"Object.keys(PSAVED).length==={len(ids)}&&Object.keys(JSON.parse(localStorage.tksim_pack||'{{}}')).length==={len(ids)}", 20, 'the small versions did not come first')
            st = await pg.evaluate(STATE)
            expect(case, await pg.evaluate(KINDS) == versions('s', 'f'), 'not the small versions', st)
            await pg.evaluate(f"(async()=>{{IMG['{ids[0]}']='data:image/png;base64,AAAA';delete IMG['{ids[1]}'];await saveImgNow()}})()")
            OPEN_UP.add(case + 'b-4.bin')
            want = versions('f', 'f', {ids[0]: 'o'})
            del want[ids[1]]
            await until(pg, case, 'PACKREADY', 20, 'the pack never settled')
            got = await pg.evaluate(KINDS)
            expect(case, got == want, 'a photo changed meanwhile was replaced, or others are not the real ones', {k: (got.get(k), want.get(k)) for k in {*got, *want} if got.get(k) != want.get(k)})
            before = downloads(case)
            await pg.wait_for_timeout(400)
            await pg.close()
            pg = await launch(c, case)
            await until(pg, case, 'PACKREADY', 20, 'the pack never settled')
            expect(case, await pg.evaluate(KINDS) == want and downloads(case) == before, 'something changed or was downloaded on the next launch', st)

        async def upgrade():
            case = 'upgrade'
            c = await device(case)
            pg = await launch(c, case)
            await until(pg, case, 'PACKREADY', 20, 'the pack never settled')
            st = await pg.evaluate(STATE)
            expect(case, await pg.evaluate(KINDS) == versions('o', 'o'), 'the first pack did not come while the second is not online', st)
            await pg.evaluate(f"(async()=>{{IMG['{ids[0]}']='data:image/png;base64,AAAA';delete IMG['{ids[1]}'];await saveImgNow()}})()")
            await pg.close()
            OPEN_UP.add(case)
            want = versions('f', 'f', {ids[0]: 'o'})
            del want[ids[1]]
            pg = await launch(c, case)
            await until(pg, case, "Object.values(PSAVED).filter(u=>u.startsWith('data:image/webp;base64')).length===%d" % (len(ids) - 2), 20, 'the new versions never came')
            got = await pg.evaluate(KINDS)
            expect(case, got == want, 'wrong photos, or a cut-out was lost with its card photo', {k: (got.get(k), want.get(k)) for k in {*got, *want} if got.get(k) != want.get(k)})
            OPEN_UP.add(case + 'b-5.bin')
            await until(pg, case, 'PACKREADY', 20, 'the pack never settled')
            cuts = await pg.evaluate("Object.keys(IMG).filter(k=>k.startsWith('cut:')&&IMG[k].startsWith('data:image/webp;tk=')).length")
            expect(case, cuts == 8 and await pg.evaluate(KINDS) == want, f'{cuts} of 8 new cut-outs', st)
            twice = [f for f in ('p-0.json', 'b-0.bin') if HITS.get((case, f)) != 1]
            expect(case, not twice, f'downloaded again: {twice}', st)

        async def no_webp():
            case = 'no-webp'
            c = await device(case)
            pg = await launch(c, case)
            await until(pg, case, 'PACKREADY', 20, 'the pack never settled')
            expect(case, await pg.evaluate(KINDS) == versions('o', 'o') and not HITS.get((case, 'index2.json')), 'did not get the first pack', await pg.evaluate(STATE))

        async def run(name, job):
            try:
                await job
            except Exception as e:
                problems.append(f'{name}: {e}')
        await asyncio.gather(*[run(n, j) for n, j in (
            ('relaunch', relaunch()), ('wiped', wiped()), ('loses-photos', loses_photos()), ('open-fails-once', open_fails_once()),
            ('never-opens', storage_out('never-opens', "throw new Error('lost')")),
            ('never-answers', storage_out('never-answers', 'return {}')),
            ('slow', slow()), ('fails-once', fails_once()), ('stalled', stalled()), ('early-save', early_save()),
            ('slow-storage', slow_storage()), ('hand-first', hand_first()), ('hand-quick-exit', hand_quick_exit()), ('hand-changed', hand_changed()),
            ('second-open', second_open()), ('no-room', no_room()), ('game-first', game_first()),
            ('small-first', small_first()), ('upgrade', upgrade()), ('no-webp', no_webp()))])
        await b.close()
    for x in problems:
        print('✗', x)
    print('Photos ✓ 20 cases' if not problems else f'{len(problems)} problem(s)')
    return 1 if problems else 0


if __name__ == '__main__':
    code = asyncio.run(main())
    sys.stdout.flush()
    os._exit(code)
