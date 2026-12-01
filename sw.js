const scope = self.registration.scope;
const cachePrefix = 'pixel-angler:' + scope + ':';
const cacheName = cachePrefix + 'c56503e3b916ccf7';
const url = path => new URL(path, scope).href;
const game = url('index.html');
const assets = [game, url('manifest.json'), url('icon-192.png'), url('icon-512.png')];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(
    assets.map(asset => new Request(asset, {cache: 'reload'}))
  )).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(cachePrefix) && key !== cacheName).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const path = new URL(request.url);
  path.search = '';
  const key = request.mode === 'navigate' && (path.href === scope || path.href === game)
    ? game : assets.includes(path.href) ? path.href : null;
  if (!key) return;
  event.respondWith(caches.open(cacheName).then(async cache => {
    const cached = await cache.match(key);
    return cached ?? fetch(request);
  }));
});
