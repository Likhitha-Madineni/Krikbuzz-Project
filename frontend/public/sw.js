// Krikbuzz Live Service Worker — Offline shell & cached scorecard support (PWA Bonus)
const CACHE_NAME = 'krikbuzz-live-v3';
const APP_SHELL = ['/', '/index.html', '/manifest.json', '/icon.svg'];

/** Caches the page and the scripts and styles it uses, so it opens offline after a single visit. */
async function cacheAppShell() {
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll(APP_SHELL);
  const html = await (await cache.match('/index.html')).text();
  await cache.addAll([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    cacheAppShell().catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.pathname.startsWith('/ws')) {
    return;
  }

  // Pages come from the network first, so a new release shows up immediately
  if (request.mode === 'navigate' && !url.pathname.startsWith('/swagger-ui')) {
    event.respondWith(fetch(request).catch(() => caches.match('/index.html')));
    return;
  }

  // Never cache per-user responses: they would outlive logout and leak between accounts
  const isPublicMatchData =
    url.pathname.startsWith('/api/matches') && !url.pathname.endsWith('/predictions/mine');
  if (url.pathname.startsWith('/api/') && !isPublicMatchData) {
    return;
  }

  // Network-first for API match snapshots so offline fans still see the last cached scorecard
  if (url.pathname.startsWith('/api/matches')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  if (url.pathname.startsWith('/v3/') || url.pathname.startsWith('/swagger-ui')) {
    return;
  }

  // Stale-while-revalidate for static shell assets
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response.ok && url.origin === self.location.origin) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached || caches.match('/index.html'));
      return cached || networkFetch;
    })
  );
});

// Tapping a wicket alert opens the match
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((open) =>
      open.length ? open[0].focus() : self.clients.openWindow('/match/demo')
    )
  );
});
