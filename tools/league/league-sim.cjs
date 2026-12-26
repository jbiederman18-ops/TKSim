// League harness: 2–4 GMs (phones or desktops) in headless Chromium against an in-memory fake Firestore with latency.
//   node tools/league/league-sim.cjs                      a league after an auto-draft: everyone books at once, the last lock-in airs the week, every screen plays the reveal (league.cjs)
//   SCEN=./disturb.cjs  — a phone sits on its open pick sheet while the others book: counts its redraws (should be 0)
//   SCEN=./reload.cjs   — a phone reloads while a card edit waits to go out: the edit must reach the league
//   DRAFT=manual SCEN=./draft.cjs   — a hand-made draft, GMs browsing profiles between picks: how long each pick takes to reach every phone (DRAFT_MS caps it)
//   DRAFT=manual SCEN=./profile.cjs — the GM up next has a profile open: it must switch to Draft and say they're on the clock
//   TUTON=1 DRAFT=manual SCEN=./opening.cjs — first-time GMs: the draft-day opening, THE COACH, the draft tour and week 1's tour on every device
//   GMS=4 SCEN=./audit.cjs — every GM's data stays their own: the round trip to the league copy, no phone-only labels online, every phone agrees
//   GMS=4 SCEN=./redraft.cjs — the offseason redraft: the season ends, every GM taps Start Season at once, they swap (one on auto-draft, one stops early), every phone must agree, then the audit and week 1
//   GMS=4 DESK=1 DRAFT=manual SCEN=./draft.cjs  — a 4-GM league on desktops: the draft at human pace
//   SCEN=./faoffer.cjs — league free agents: counter or let them have it (faanswer.js): passes sign on the spot, a counter waits for airing, 12 hours unanswered counts as a pass
//   SCEN=./traitgoals.cjs — trait goals: set on every phone at once, a week airs, every phone agrees on the progress
// The last line is the verdict for everything the run checked (LEAGUE SIM PASSED ✓ / FAILED ✗), and a failure exits 1.
// SKIP=1 skips each reveal once it's seen moving on its own (on by default in every scenario but league.cjs, which tests the reveal; SKIP=0 plays them out).
// Env: LAT/JIT network latency + jitter per hop in ms (default 150/250), WEEKS, V=1 prints warnings.
//      TUTON=1 first-time GMs (the opening and the Coach's tours play), ALERTS=1 the browser offers turn alerts (the prompt after joining),
//      (without it, every GM answers "Skip tutorial", through __hc, so no tour or tip comes up)
//      AS=1 an All Stars league
//      GMS number of GMs (2–4, default 3), DESK=1 desktop windows (1440×900) instead of phones.
//      PHONE=C puts those GMs (C, or e.g. CD) on a phone while the rest follow DESK — e.g. GMS=3 DESK=1 PHONE=C: two desktops and a phone
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = process.env.ROOT || path.resolve(__dirname, '../..');
const FAKE = fs.readFileSync(path.join(__dirname, 'fakeonline.js'), 'utf8');
const LAT = +(process.env.LAT || 150), JIT = +(process.env.JIT || 250);
// only the default scenario tests the reveal itself; the others that play a week with league.cjs don't sit through it
if (process.env.SKIP == null) process.env.SKIP = /league\.cjs$/.test(process.env.SCEN || 'league.cjs') ? '0' : '1';
const WEEKS = +(process.env.WEEKS || 3);
const GMS = +(process.env.GMS || 3), DESK = !!process.env.DESK;
const GM_NAMES = ['Ann', 'Bob', 'Cat', 'Dee'];
// every problem is logged with '!!' first (or thrown); the last line of the run and the exit code count them all, whatever scenario they came from
let FAILS = 0;
const log = (...a) => { if (String(a[0]).startsWith('!!')) FAILS++; console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a) };
const T0 = Date.now();
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* wait until every phone's edits have reached the league and every phone holds the league's version (a phone keeps its own edits for
   MP_OWN_WAIT before sending them). Gives up after `max` ms and lets the caller's checks say what's wrong. */
async function quiet(max = 30000) { const t = Date.now(); let ok = 0;
  while (Date.now() - t < max) { const r = await Promise.all(Object.values(pages).map(p => p.pg.evaluate(async () => { const r = JSON.parse(await window.__fb(JSON.stringify(['get', 'games/' + LMP.code])));
      return !mpT && !MP_PENDING && !mpHasUnsent() && ((S.online && S.online.rev) || 0) === (r.data.rev || 0) }).catch(() => false)));
    ok = r.every(Boolean) ? ok + 1 : 0; if (ok >= 2) return true; await sleep(300) }
  log('(phones still had something to send or load after', max / 1000 + 's)'); return false }

// ---------- static server ----------
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/json', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p);
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b) }) });

// ---------- fake Firestore ----------
const docs = new Map(); // path -> {data, ver}
const lis = new Map();  // id -> {pg, path, next}
const pages = {};       // name -> {pg, online}
const stats = { writes: 0, commits: 0, stale: 0, snaps: {} };
const clone = x => JSON.parse(JSON.stringify(x));
const lat = () => LAT + Math.random() * JIT;
function setPath(o, k, v) { const ps = k.split('.'); let c = o; ps.slice(0, -1).forEach(p => { if (!c[p] || typeof c[p] !== 'object') c[p] = {}; c = c[p] }); c[ps[ps.length - 1]] = v }
function deep(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') deep(a[k], b[k]); else a[k] = b[k] } return a }
function notify(p) { const d = docs.get(p); for (const [id, l] of lis) if (l.path === p) deliver(id, l, d ? clone(d.data) : null) }
function deliver(id, l, data) { const pg = pages[l.who]; const at = Math.max(Date.now() + lat(), l.next + 5); l.next = at;
  setTimeout(() => { if (!lis.has(id) || !pg.online) return; stats.snaps[l.who] = (stats.snaps[l.who] || 0) + 1;
    pg.pg.evaluate(([i, s]) => window.__fbSnap(i, s), [id, data == null ? null : JSON.stringify(data)]).catch(() => {}) }, at - Date.now()) }
function write(p, fn) { const d = docs.get(p) || { data: null, ver: 0 }; d.data = fn(d.data ? d.data : {}) || d.data; d.ver++; docs.set(p, d); stats.writes++; notify(p) }
async function handle(who, a) {
  const pg = pages[who]; await sleep(lat()); if (!pg.online) return 'offline';
  const [op, ...x] = a; let out;
  if (op === 'get') { const d = docs.get(x[0]); out = { data: d ? clone(d.data) : null, ver: d ? d.ver : 0 } }
  else if (op === 'create') { if (docs.has(x[0])) out = 'taken'; else { const data = x[1]; const uids = {}; for (let i = 0; i < (data.n || 2); i++) uids['s' + i] = i ? null : x[2]; write(x[0], () => ({ ...data, uids, updated: Date.now() })); out = 'ok' } }
  else if (op === 'join') { const p = 'games/' + x[0], d = docs.get(p); if (!d) out = 'nogame'; else { const mine = Object.keys(d.data.uids).find(k => d.data.uids[k] === x[3]);
      if (mine) out = { seat: mine, data: clone(d.data) }; else { const open = Object.keys(d.data.uids).sort().find(k => !d.data.uids[k]); if (!open) out = 'full';
        else { write(p, o => { o.uids[open] = x[3]; o.names = o.names || {}; o.names[open] = x[1]; o.shows = o.shows || {}; o.shows[open] = x[2] || ['Dynamite', 'Collision', 'Rampage'][+open.slice(1)]; return o }); out = { seat: open, data: clone(docs.get(p).data), key: 'KEY' + open } } } } }
  else if (op === 'claim') { const p = 'games/' + x[0], d = docs.get(p); const s = d && Object.keys(d.data.uids).find(k => d.data.uids[k] === x[1]); out = s ? { seat: s, data: clone(d.data) } : 'badkey' }
  else if (op === 'update') { write(x[0], o => { for (const k in x[1]) setPath(o, k, x[1][k]); o.updated = Date.now(); return o }); out = 'ok' }
  else if (op === 'set') { write(x[0], o => x[2] ? deep(o, x[1]) : x[1]); out = 'ok' }
  else if (op === 'commit') { const d = docs.get(x[0]); if (!d || d.ver !== x[1]) { stats.stale++; out = false } else { stats.commits++; write(x[0], o => { for (const k in x[2]) setPath(o, k, x[2][k]); o.updated = Date.now(); return o }); out = true } }
  else if (op === 'listen') { const l = { who, path: x[0], next: 0 }; lis.set(x[1], l); const d = docs.get(x[0]); deliver(x[1], l, d ? clone(d.data) : null); out = 'ok' }
  else if (op === 'unlisten') { lis.delete(x[0]); out = 'ok' }
  return out === undefined ? null : JSON.stringify(out) }

// ---------- pages ----------
const TUT = process.env.TUTON ? '{}' : JSON.stringify({ draft: 999, season: 999, reveal: 999, tips: false });
async function mkPage(b, who, uid, vp) {
  const ctx = await b.newContext({ viewport: vp || (DESK ? { width: 1440, height: 900 } : { width: 390, height: 844 }) });
  await ctx.route('**/online.js', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
  await ctx.route('**/photos/pack/**', r => r.fulfill({ status: 404, body: '' }));
  await ctx.route('**/sw.js', r => r.fulfill({ status: 404, body: '' }));
  await ctx.exposeBinding('__fb', (src, j) => handle(who, JSON.parse(j)));
  await ctx.addInitScript(([uid, tut, EVT, AL, TO]) => { window.__UID = uid; window.__EVENTS = EVT; window.__ALERTS = AL; try { if (!localStorage.getItem('tksim_tut')) localStorage.setItem('tksim_tut', tut) } catch (e) { }
    window.__hc = () => { if (!TO && window.tutSkip) tutSkip(); if (!(typeof XR_INTRO !== 'undefined' && XR_INTRO)) closeModal() }; window.__EV = []; window.__ev = s => { window.__EV.push([Date.now(), s]); if (window.__EV.length > 400) window.__EV.shift() }; }, [uid, TUT, !!process.env.EVENTS, !!process.env.ALERTS, !!process.env.TUTON]);
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => { errs.push(String(e).slice(0, 300)); log('!!', who, 'PAGEERROR', String(e).slice(0, 300)) });
  pg.on('console', m => { if (m.type() === 'error') { errs.push(m.text().slice(0, 300)); log(who, 'console.error', m.text().slice(0, 200)) } else if (process.env.V && m.type() === 'warning') log(who, 'warn', m.text().slice(0, 200)) });
  pg.on('dialog', d => d.accept());
  pages[who] = { pg, online: true, errs, ctx };
  await pg.goto(`http://127.0.0.1:${PORT}/index.html`); await pg.waitForFunction(() => typeof render === 'function' && window.TKO && TKO.ready);
  await pg.evaluate(() => { /* instrument: count renders and modal opens with the caller */
    window.__R = 0; window.__M = []; hookStep('render', 'harness', { before() { window.__R++ } });
    hookStep('openModal', 'harness', { before(ctx, h) { const t = String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70); window.__M.push(t); window.__ev('modal: ' + t) } });
    if (window.__EVENTS) { const se0 = sitEvent; sitEvent = function (m, b) { return se0(m, b) || (Math.random() < .8 ? { k: 'overtime', V: S.w[m.sides[0][0]], O: null } : null) } }
    hookStep('closeModal', 'harness', { before() { window.__ev('closeModal ' + (S && S.phase) + ' ' + String(new Error().stack).split('\n').slice(2, 9).map(l => l.trim().replace(/http:[^ ]*\//, '')).join(' < ')) } });
  });
  return pg }
let PORT;
const st = pg => pg.evaluate(() => S ? { ph: S.phase, wk: S.week, rev: S.online && S.online.rev, booked: S.online && S.online.booked, R: window.__R, modal: !document.getElementById('modal').classList.contains('hidden'), LIVE: typeof LIVE !== 'undefined' && LIVE, pend: MP_PENDING, held: !!MP_HELD } : null);

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); PORT = srv.address().port;
  const b = await chromium.launch();
  const P = {}; for (let i = 0; i < GMS; i++) { const k = 'ABCD'[i]; P[k] = await mkPage(b, k, 'u' + k, (process.env.PHONE || '').includes(k) ? { width: 390, height: 844 } : null) }
  const A = P.A;
  log(GMS, 'GMs on', DESK ? 'desktops' : 'phones', '· online league', '· desk layout', await A.evaluate(() => !!(window.deskOn && deskOn())));
  // host
  await A.evaluate(([n, as]) => { mpHostForm(); $('#mpName').value = 'Ann'; $('#mpShow').value = 'Ann Show'; MPN = n; if (as) SROS = 'as'; return mpHost() }, [GMS, !!process.env.AS]);
  await sleep(800); const code = await A.evaluate(() => LMP.code); log('league', code);
  await A.evaluate(() => __hc());
  for (const [pg, n] of Object.keys(P).slice(1).map((k, i) => [P[k], GM_NAMES[i + 1]])) { await pg.evaluate(([c, n]) => { mpJoinForm(); $('#mpName').value = n; $('#mpShow').value = n + ' TV'; $('#mpCode').value = c; return mpJoin() }, [code, n]); await sleep(300); await pg.evaluate(() => __hc()) }
  await sleep(1500);
  log('seats', JSON.stringify(await A.evaluate(() => localSeats().map(k => nameOf(k)))));
  // rookies: all ready at once
  await Promise.all(Object.values(P).map(pg => pg.evaluate(() => { __hc(); rookiesDone() })));
  await sleep(3000);
  for (const k in P) log(k, JSON.stringify(await st(P[k])));
  // draft: everyone turns on auto-draft at once (DRAFT=manual leaves the draft to the scenario)
  if (process.env.DRAFT !== 'manual') {
  await Promise.all(Object.values(P).map(pg => pg.evaluate(() => { __hc(); if (S.phase === 'draft' && !(S.online.auto && S.online.auto.p)) simDraft() })));
  for (let i = 0; i < 40; i++) { await sleep(500); const s = await Promise.all(Object.values(P).map(st)); if (s.every(x => x.ph === 'season')) break }
  // everyone names their first champions at the same moment (champs.js): nobody's may be lost
  const mine = () => JSON.stringify(Object.values(S.titles).filter(t => t.holders.length && S.w[t.holders[0]].own === 'p').map(t => t.n + ':' + t.holders.map(id => S.w[id].name).join('+')).sort());
  const named = {}; await Promise.all(Object.entries(P).map(async ([k, pg]) => { named[k] = await pg.evaluate(() => { __hc(); if (!champsUp()) return 'never asked'; champFill(); champDone() }) || await pg.evaluate(mine) }));
  await sleep(6000);
  for (const k in P) { const now = await P[k].evaluate(mine), empty = await P[k].evaluate(() => Object.values(S.titles).filter(t => !t.holders.length).length); log(k, now === named[k] && !empty ? 'champions' : '!! champions lost', now, empty ? empty + ' belts empty here' : '') }
  }
  for (const k in P) log(k, JSON.stringify(await st(P[k])));
  require(path.resolve(__dirname, process.env.SCEN || './league.cjs'))({ P, st, log, sleep, quiet, pages, stats, WEEKS }).then(async () => {
    for (const k in pages) { const p = pages[k]; log(k, 'renders', await p.pg.evaluate(() => window.__R), 'snaps', stats.snaps[k], 'errs', p.errs.length) }
    log('server', JSON.stringify({ writes: stats.writes, commits: stats.commits, stale: stats.stale }));
    log(FAILS ? `LEAGUE SIM FAILED ✗ (${FAILS} problem${FAILS > 1 ? 's' : ''}, marked !!)` : 'LEAGUE SIM PASSED ✓');
    await b.close(); srv.close(); process.exit(FAILS ? 1 : 0) }).catch(async e => { console.error(e); console.log('LEAGUE SIM FAILED ✗ (it crashed)'); await b.close(); process.exit(1) });
})().catch(e => { console.error(e); console.log('LEAGUE SIM FAILED ✗ (it crashed while setting up)'); process.exit(1) });
