/* ============================================================================
   NegarKhodro Gen-3 Diag PWA Service Worker (Full Offline Cache-First Engine)
   ============================================================================ */

const CACHE_PREFIX = 'negarkhodro-diag3-pwa-';
const CACHE_NAME = CACHE_PREFIX + 'v7';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './styles.css',
  './home.css',
  './diag.css',
  './checkup.css',
  './assistant.css',
  './explorer.css',
  './dock.css',
  './pwa.css',
  './launch.css',
  './launch.js',
  './tinyasr.js',
  './scenarios.js',
  './diag-menu-data.js',
  './notch.js',
  './assistant.js',
  './explorer.js',
  './voice-orb.js',
  './voice-meter.js',
  './app.js',
  './diag.js',
  './checkup.js',
  './home.js',
  './dock.js',
  './pwa.js',
  './assets/vazirmatn-arabic-wght-normal.woff2',
  './assets/ice.svg',
  './assets/negarkhodro.png',
  './assets/diag.svg',
  './assets/test.svg',
  './assets/help.svg',
  './assets/chat-glass.svg',
  './assets/vehicle.svg',
  './assets/vehicle-scan.png',
  './assets/subsystems.png',
  './assets/parts-0.png',
  './assets/parts-1.png',
  './assets/parts-2.png',
  './assets/parts-3.png',
  './assets/parts-4.png',
  './assets/parts-5.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-512-maskable.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/favicon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests: serve cached index.html immediately offline, update in background
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then((cached) => {
        const networkFetch = fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy));
          }
          return res;
        }).catch(() => cached);
        return cached || networkFetch;
      })
    );
    return;
  }

  // The decoder's idle warm-up is also the offline download. Keep a single
  // transfer and let the dashboard install even when voice storage is full.
  if (url.href === new URL('./assets/tinyasr/fa.data.js',self.location.href).href) {
    const pack = caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(req);
      if (cached) return cached;
      const response = await fetch(req);
      if (response.ok) await cache.put(req,response.clone()).catch(() => {});
      return response;
    });
    event.respondWith(pack);
    return;
  }

  // Static assets: Cache-first for instant offline startup, fallback to network
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
