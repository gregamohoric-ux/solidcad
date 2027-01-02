// MoGrOv SolidCAD PWA Service Worker (auto-precached by Vite)
// Enables Desktop / Chromebook PWA installation, 1st-visit offline operation, and safe update prompts.

const CACHE_NAME = 'solidcad-pwa-v0.4.64-20270102-061320';
const PRECACHE_ASSETS = [
  "./",
  "./assets/__vite-browser-external-CNwbv88j.js",
  "./assets/index-DMHbfQPP.css",
  "./assets/index-DVH4R9Qz.js",
  "./assets/kernel.worker-vAT5_G2w.js",
  "./assets/manifold-B_yLhOkb.wasm",
  "./assets/mogrov-easygear-ByAw4YKb.scplg",
  "./assets/mogrov-easygear-DcogHJ22.js",
  "./assets/mogrov-solidbevel-BLxua1hO.js",
  "./assets/mogrov-solidbevel-D1jFQl0x.scplg",
  "./assets/mogrov-solidmorph-CUZ_Nefm.js",
  "./assets/mogrov-solidmorph-e3t3DVEu.scplg",
  "./assets/mogrov-threads-bolts-BjLStGrR.js",
  "./assets/mogrov-threads-bolts-Bw_0j98J.scplg",
  "./icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512-maskable.png",
  "./icons/icon-512.png",
  "./index.html",
  "./manifest.json"
];

const EFFECTIVE_CACHE = CACHE_NAME.startsWith('__') ? 'solidcad-pwa-v0.4.64' : CACHE_NAME;
const EFFECTIVE_PRECACHE = Array.isArray(PRECACHE_ASSETS) ? PRECACHE_ASSETS : [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(EFFECTIVE_CACHE).then((cache) =>
      Promise.allSettled(
        EFFECTIVE_PRECACHE.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => {})
        )
      )
    )
  );
  // First install activates immediately; subsequent updates wait until user clicks "Update Now"
  if (!self.registration || !self.registration.active) {
    self.skipWaiting();
  }
});

self.addEventListener('message', (event) => {
  if (event && event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('solidcad-pwa-') && k !== EFFECTIVE_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Skip cross-origin calls (PayPal, Google Apps Script, CDN), local dev endpoints, and standalone /packer/
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/__solidcad/')) return;
  if (url.pathname === '/packer' || url.pathname.startsWith('/packer/')) return;

  // Navigation requests (HTML): Network-first so new deployments update promptly, cache fallback offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(EFFECTIVE_CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html') || caches.match('./')))
    );
    return;
  }

  // Static assets (JS, CSS, WASM, SCPLG, SVG, PNG): Cache-first with background refresh
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(EFFECTIVE_CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
