/*
 * Level Up service worker (BLUEPRINT 9.2).
 * - The index shell is cached at RUNTIME (network-first) so it always points
 *   at the latest build's assets — never a stale precache referencing deleted
 *   hashed files (which would 404 and blank the app after a deploy).
 * - Supabase / cross-origin API: network-first, never cached (private, fresh).
 * - Same-origin hashed assets: cache-first (immutable), revalidated in bg.
 *
 * Bump CACHE_VERSION on each deploy that changes caching behaviour; the new
 * worker takes over immediately (skipWaiting + clients.claim) and purges old
 * caches, so users never get stuck on a stale shell.
 */
const CACHE_VERSION = 'v2';
const CACHE = `levelup-${CACHE_VERSION}`;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Cross-origin (Supabase auth/data): network-first, fall back to cache only if present.
  if (url.origin !== self.location.origin) {
    event.respondWith(fetch(request).catch(() => caches.match(request)));
    return;
  }

  // Page navigations: network-first; cache the latest good shell; use it offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
          return res;
        })
        .catch(() => caches.match(request).then((r) => r || caches.match('./'))),
    );
    return;
  }

  // Same-origin hashed assets: serve cached immediately, refresh in the background.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
