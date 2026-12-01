// Offline play with safe updates:
//  - pages (navigations, index.html) are network-first, so a new release is picked up at once;
//  - hashed assets and fonts are cache-first (their names change on every release);
//  - the install step bypasses the HTTP cache so a stale index.html is never stored;
//  - every built script and style is stored too (the build fills in ASSETS), so screens loaded on demand open offline.
const CACHE = 'cd-v0.12.1';
const ASSETS = [];
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'fonts/source-serif-4.woff2', 'fonts/inter.woff2', 'fonts/jetbrains-mono.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => {
      const store = (u, cache) => fetch(new Request(u, { cache })).then((r) => (r.ok ? c.put(u, r) : undefined));
      // Pages are fetched afresh. Built files have a new name each release, so the browser's copy is safe to reuse.
      return Promise.all([...SHELL.map((u) => store(u, /\.woff2$/.test(u) ? 'default' : 'reload')), ...ASSETS.map((u) => store(u, 'default'))]);
    })
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const isPage = (req) => req.mode === 'navigate' || /\/(index\.html)?$/.test(new URL(req.url).pathname);

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (isPage(req)) {
    e.respondWith(fetch(req, { cache: 'no-cache' })
      .then((res) => { if (res.ok) caches.open(CACHE).then((c) => c.put('index.html', res.clone())); return res; })
      .catch(() => caches.match('index.html').then((r) => r || caches.match('./'))));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    // These are our own static files, so a "Vary" header must not hide a stored copy from a request with other headers.
    const hit = await cache.match(req, { ignoreSearch: true, ignoreVary: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  }));
});
