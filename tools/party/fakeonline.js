// Fake Firebase for the party-night harness: every call goes to the Node side through window.__fb.
const TKO = window.TKO = { configured: false, ready: false };
const fb = (...a) => window.__fb(JSON.stringify(a)).then(r => r == null ? r : JSON.parse(r));
let LID = 0; const LIS = window.__LIS = {};
window.__fbSnap = (id, data) => { const f = LIS[id]; if (f) f(data == null ? null : JSON.parse(data)); };
const g = c => 'games/' + c;
const rej = () => Promise.reject(new Error('offline'));
Object.assign(TKO, {
  configured: true, ready: true, uid: window.__UID,
  uidReady: Promise.resolve(window.__UID),
  async create(code, data, key) { const r = await fb('create', g(code), data, window.__UID); if (r === 'taken') throw new Error('taken'); },
  async join(code, name, key, show) { const r = await fb('join', code, name, show || '', window.__UID); if (typeof r === 'string') throw new Error(r); return r; },
  async claim(code, key) { const r = await fb('claim', code, window.__UID); if (typeof r === 'string') throw new Error(r); return r; },
  async push(code, fields) { const r = await fb('update', g(code), fields); if (r === 'offline') throw new Error('unavailable'); },
  async pushMerge(code, fn) {
    for (let i = 0; i < 8; i++) {
      const r0 = await fb('get', g(code)); if (r0 === 'offline') throw new Error('unavailable');
      if (!r0.data) throw new Error('nogame');
      const r = fn(r0.data); if (!r || !r.fields) return r;
      const ok = await fb('commit', g(code), r0.ver, r.fields); if (ok === 'offline') throw new Error('unavailable');
      if (ok) return r;
      await new Promise(res => setTimeout(res, 50 * (i + 1)));
    }
    throw new Error('aborted');
  },
  listen(code, cb, missing) { const id = window.__UID + 'L' + (++LID); LIS[id] = d => d ? cb(d) : (missing && missing()); fb('listen', g(code), id); return () => { delete LIS[id]; fb('unlisten', id); }; },
  listenSide(code, cb) { const id = window.__UID + 'L' + (++LID); LIS[id] = d => cb(d); fb('listen', g(code) + '/live/now', id); return () => { delete LIS[id]; fb('unlisten', id); }; },
  sideOK: true,
  pushSide(code, key, value) { const parts = key.split('.'), obj = {}; let cur = obj; parts.forEach((p, i) => { if (i === parts.length - 1) cur[p] = value; else cur = cur[p] = {}; }); obj.at = Date.now(); return fb('set', g(code) + '/live/now', obj, true); },
  async fetch(code) { const r = await fb('get', g(code)); if (r === 'offline') throw new Error('unavailable'); return r.data; },
  soloTv: rej, canAlert() { return !!window.__ALERTS; }, alertsOn() { return false; }, enableAlerts: rej,
  cloudGet: rej, cloudPut: rej, cloudGamePut: rej, cloudSlotPut: rej, cloudLeaguesPut: rej, cloudGameDrop: rej, cloudGameList: rej, cloudGameGet: rej, cloudBackup: rej, cloudBackups: async () => [],
  acct: null, acctSignIn: rej, acctSignOut: rej, acctClaim: rej, diagnose: async () => []
});
window.dispatchEvent(new Event('tko-ready'));
