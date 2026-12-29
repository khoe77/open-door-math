/* Open Door Math service worker: keeps the whole site on the device so it works offline. */
var CACHE = 'odm-v7';
var FILES = ['./', 'index.html', 'css/styles.css', 'js/engine.js', 'js/problems.js', 'js/checker.js', 'js/typed.js', 'js/path.js', 'js/content.js', 'js/graphs.js', 'js/app.js',
  'vendor/qrcode.js', 'fonts/lexend-latin-400-normal.woff2', 'fonts/lexend-latin-600-normal.woff2', 'manifest.json',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];
// A new version downloads in the background, straight from the network, then waits.
// The page shows "New version ready"; the new version takes over only when the student taps Refresh.
// (The very first visit has nothing to replace, so it starts at once.)
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }));
});
self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'odm-refresh') self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Cache first: a file kept for this version is always used as it is, so the site stays on one version
// until the student taps Refresh. The network is used only for a file that is not kept.
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (/\/videos\//.test(new URL(e.request.url).pathname) || e.request.headers.has('range')) return; // videos stream from the network and are never kept
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(e.request).then(function (res) {
        if (res && res.ok && res.type === 'basic') c.put(e.request, res.clone());
        return res;
      });
    });
  }));
});
