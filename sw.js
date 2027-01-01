// Tony Khan Simulator — offline support. Bump VERSION whenever you upload a new index.html (and APP_VERSION in index.html to match — that's the label shown in the game).
const VERSION = 'aegm-v1228';

const FILES = ['./', './index.html', './style.css', './icons.js', './rivalplan.js', './ace.js', './acefx.js', './starraise.js', './yearcal.js', './promos.js', './howto.js', './fanbase.js', './fanview.js', './allstars.js', './sbs.js', './sbsmode.js', './xrfeed.js', './packsync.js', './keyfix.js', './diag.js', './whyrating.js', './camp.js', './feuddir.js', './statpop.js', './sellout.js', './redraft.js', './showlog.js', './faanswer.js', './corduroy.webp', './seenit.js', './chaos.js', './era90.js', './card-bg-80s.jpg', './fax-hotlineo.webp', './fax-hype.webp', './fax-win.webp', './fax-meh.webp', './fax-mad.webp', './fax-panic.webp', './netboard90.webp', './netboard90-party.webp', './netboard90-happy.webp', './netboard90-down.webp', './netexecs90.webp', './netexecs90-party.webp', './netexecs90-happy.webp', './netexecs90-down.webp', './x-redditino.webp', './coach.webp', './xr-hype.webp', './xr-win.webp', './xr-meh.webp', './xr-mad.webp', './xr-panic.webp', './netboard.webp', './netexecs.webp', './netboard-party.webp', './netboard-happy.webp', './netboard-down.webp', './netexecs-party.webp', './netexecs-happy.webp', './netexecs-down.webp', './traits.js', './arcs.js', './arccel.js', './wig.svg', './props.js', './props/adhesive-bandage.svg', './props/admission-tickets.svg', './props/backpack.svg', './props/balloon.svg', './props/billed-cap.svg', './props/briefcase.svg', './props/carpentry-saw.svg', './props/chains.svg', './props/chipmunk.svg', './props/crayon.svg', './props/crutch.svg', './props/deerstalker.svg', './props/drop-of-blood.svg', './props/envelope.svg', './props/graduation-cap.svg', './props/headphone.svg', './props/lotus.svg', './props/meat-on-bone.svg', './props/menorah.svg', './props/mobile-phone.svg', './props/money-bag.svg', './props/mouse-face.svg', './props/mustache.svg', './props/necktie.svg', './props/optical-disk.svg', './props/package.svg', './props/pipe.svg', './props/prayer-beads.svg', './props/ring.svg', './props/scissors.svg', './props/sparkles.svg', './props/teddy-bear.svg', './props/telescope.svg', './props/videocassette.svg', './props/watch.svg', './props/wig-red.svg', './rivalstory.js', './desk.js', './phone.js', './draftcall.js', './draftcrowd.js', './opps.js', './quarters.js', './brand.js', './matchcard.js', './ppvtheme.js', './budget.js', './profile.js', './fonts/bc-600.woff2', './fonts/bc-700.woff2', './fonts/bc-800.woff2', './fonts/bc-800i.woff2', './fonts/bc-900i.woff2', './fonts/barlow-500.woff2', './fonts/barlow-600.woff2', './fonts/barlow-700.woff2', './fonts/anton.woff2', './fonts/alfaslabone.woff2', './fonts/russoone.woff2', './fonts/blackopsone.woff2', './fonts/graduate.woff2', './fonts/bungee.woff2', './fonts/pressstart.woff2', './fonts/delagothic.woff2', './fonts/pirata.woff2', './fonts/rye.woff2', './fonts/bangers.woff2', './fonts/limelight.woff2', './title.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './icon-maskable-512.png',
  './online.js', './firebase-sdk.js', './firebase-config.js',
  './leaguesync.js', './scenarios.js', './scenarios2.js', './gimmicks.js', './season.js', './pitches.js', './openchal.js', './deals.js',
  './looks.js', './prints.js', './models.js', './bodies.webp', './bout.js', './boutspec.js', './boutteam.js', './bodies3d.bin', './cast.js', './cast.webp', './city-tech.webp', './city-blood.webp', './city-flip.webp', './city-chaos.webp', './city-beef.webp', './cityw-tech.webp', './cityw-blood.webp', './cityw-flip.webp', './cityw-chaos.webp', './cityw-beef.webp', './px-coach.webp', './px-corduroy.webp', './px-netboard-down.webp', './px-netboard-happy.webp', './px-netboard-party.webp', './px-netboard.webp', './px-netexecs-down.webp', './px-netexecs-happy.webp', './px-netexecs-party.webp', './px-netexecs.webp', './px-x-redditino.webp', './px-xr-hype.webp', './px-xr-mad.webp', './px-xr-meh.webp', './px-xr-panic.webp', './px-xr-win.webp', './facefit.js', './pieces.js', './crises2.js', './tutorial.js', './farm.js', './rohleague.js', './morale.js', './friends.js', './prove.js', './backstage.js', './frontoffice.js', './titlepic.js', './road.js', './attention.js', './gotaway.js', './homeco.js', './firstnight.js', './wire.js', './teamsug.js', './history.js', './trades.js', './hype.js', './promofx.js', './fx.js', './belts.js', './wwe.js', './inbox.js', './squash.js', './calendar.js', './cut.js', './sfx.js', './cards.js', './rebrand.js', './sfx/cheer.mp3', './sfx/boo.mp3', './sfx/applause.mp3', './card-bg.jpg'];

self.addEventListener('install', e => {
  // cache:'reload' skips the browser's own HTTP cache (GitHub Pages keeps files ~10 minutes), so a new version never
  // gets stored with a leftover copy of an older index.html or script inside it.
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

// These outlive every version: tksim-hand is the main menu's small card pictures (title.js), tksim-pack a second copy of the
// shared photos on a device that loses them (packsync.js).
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== 'tksim-hand' && k !== 'tksim-pack').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Serve from the cache instantly (works offline), and refresh the cache in the background when online.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // The photo list and the Firebase settings open instantly from the cache too (firebase-config.js blocks the page
  // while it loads, so waiting on a slow connection here froze the whole launch). A fresh copy is fetched in the
  // background every launch, so a change still shows up on the next open. Only the very first visit waits on the network.
  const fresh = url.pathname.endsWith('/photos/manifest.json') ? '{}' : url.pathname.endsWith('/firebase-config.js') ? '' : null;
  if (fresh !== null) {
    const type = fresh ? 'application/json' : 'text/javascript';
    const fallback = () => new Response(fresh, { headers: { 'Content-Type': type } });
    const cacheP = caches.open(VERSION);
    const network = cacheP.then(cache => fetch(e.request, { cache: 'no-cache' }).then(res => {
      if (res.ok) return cache.put(url.pathname, res.clone()).then(() => res, () => res);
      return res;
    }));
    e.waitUntil(network.catch(() => {}));
    e.respondWith(cacheP.then(async cache => {
      const cached = await cache.match(url.pathname) || await cache.match(e.request, { ignoreSearch: true });
      return cached || network.catch(() => fallback());
    }));
    return;
  }
  // Pages are stored under one key (./index.html) so ?game=CODE links don't pile up copies in the cache.
  // Only game pages share the index key. Opening a card image directly must never replace the cached game.
  const nav = e.request.mode === 'navigate' && (url.pathname === new URL('./', self.location.href).pathname || url.pathname === new URL('./index.html', self.location.href).pathname);
  const key = nav ? './index.html' : e.request;
  const cacheP = caches.open(VERSION);
  const network = cacheP.then(cache => fetch(new Request(e.request, { cache: 'no-cache' })).then(res => {
    if (res.ok && res.type === 'basic') return cache.put(key, res.clone()).then(() => res, () => res);
    return res;
  }));
  // Keep the service worker alive until the background refresh has been written to the cache.
  e.waitUntil(network.catch(() => {}));
  e.respondWith(cacheP.then(async cache => {
    const cached = await cache.match(key, { ignoreSearch: true });
    return cached || network.catch(() => new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } }));
  }));
});

// Turn alerts from an online league (sent by Firebase Cloud Messaging).
self.addEventListener('push', e => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (err) { p = { data: { body: e.data && e.data.text() } }; }
  const d = Object.assign({}, p.notification || {}, p.data || {});
  e.waitUntil(self.registration.showNotification(d.title || 'TKSim', {
    body: d.body || "It's your turn!",
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: 'tksim-' + (d.code || 'turn'),
    renotify: true,
    data: { url: d.url || './', code: d.code || '' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) { c.postMessage({ tksim: 'open', code: e.notification.data.code }); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
