/* Niyam service worker: offline app shell, last-recap data cache, and Web Push. */

const SHELL_CACHE = 'niyam-shell-v2';
const ASSET_CACHE = 'niyam-assets-v2';
const DATA_CACHE = 'niyam-data-v1';

const STREAM_URLS = [
  '/stream/rules.svg',
  '/stream/politics.svg',
  '/stream/sports.svg',
  '/stream/tech.svg',
  '/stream/entertainment.svg',
  '/stream/milestone.svg',
];

const PRECACHE_URLS = [
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  ...STREAM_URLS,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) => cache.add(new Request(url, { cache: 'reload' })))
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => ![SHELL_CACHE, ASSET_CACHE, DATA_CACHE].includes(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const type = event.data && event.data.type;
  if (type === 'CLEAR_DATA') {
    event.waitUntil(caches.delete(DATA_CACHE));
  } else if (type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function isCacheableApi(url) {
  return (
    url.pathname.startsWith('/api/v1/recaps') ||
    url.pathname.startsWith('/api/v1/cards/')
  );
}

async function networkFirstNavigation(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(new Request('/index.html'), response.clone()).catch(() => {});
    }
    return response;
  } catch {
    const cached = (await cache.match('/index.html')) || (await cache.match('/'));
    if (cached) return cached;
    return new Response(
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#8a2be2"><title>Niyam — Offline</title></head><body style="margin:0;background-color:#8a2be2;background-image:linear-gradient(rgba(27,27,25,0.82),rgba(27,27,25,0.82)),linear-gradient(to right,#f8f8ff,#ffa500,#8a2be2);color:#FAF9F5;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px"><div><h1 style="font-size:24px">You are offline</h1><p style="color:#C3C0B6">Open Niyam once while online to save your recap here.</p></div></body></html>',
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

async function networkFirstApi(request, url) {
  const cache = await caches.open(DATA_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok && isCacheableApi(url)) {
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw err;
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response && response.ok) {
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })
    .catch(() => null);
  if (cached) {
    network.catch(() => {});
    return cached;
  }
  const fresh = await network;
  if (fresh) return fresh;
  const shellCache = await caches.open(SHELL_CACHE);
  const shellMatch = await shellCache.match(request);
  if (shellMatch) return shellMatch;
  return new Response('Offline', { status: 503, statusText: 'Offline' });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  // Only handle our own origin. Fonts and other origins go straight to the network.
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (url.pathname.startsWith('/api/v1/')) {
    if (!isCacheableApi(url)) return; // user profile / auth responses are never cached
    event.respondWith(networkFirstApi(request, url));
    return;
  }

  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/stream/') ||
    PRECACHE_URLS.includes(url.pathname)
  ) {
    event.respondWith(staleWhileRevalidate(request));
  }
});

/* ---------- Web Push ---------- */

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : '' };
  }
  const title = payload.title || 'Niyam';
  const options = {
    body: payload.body || "Your recap for today is ready.",
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: payload.tag || 'niyam-recap',
    renotify: true,
    data: { url: payload.url || '/' },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  let targetUrl = '/';
  try {
    targetUrl = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin).href;
  } catch {
    targetUrl = new URL('/', self.location.origin).href;
  }

  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of clientList) {
        if ('focus' in client) {
          try {
            await client.focus();
            if ('navigate' in client) {
              await client.navigate(targetUrl);
            }
            return;
          } catch {
            // Try the next client or open a new window below.
          }
        }
      }
      if (self.clients.openWindow) {
        await self.clients.openWindow(targetUrl);
      }
    })()
  );
});
