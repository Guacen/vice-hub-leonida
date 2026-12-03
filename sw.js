/* Vice Hub — Service Worker
 * Estrategia cache-first: tras la primera visita la app funciona 100% offline.
 * Todas las rutas son relativas al scope (compatible con usuario.github.io/repo/).
 */
'use strict';
const VERSION = 'vicehub-v2.0.0';
const CORE = `${VERSION}-core`;
const RUNTIME = `${VERSION}-runtime`;
const PRECACHE = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './data/leonida-geo.js',
  './data/leonida-data.js',
  './js/map-engine.js',
  './js/app.js',
  './icons/icon.svg',
  './icons/icon-maskable.svg',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,700;0,800;0,900;1,800;1,900&family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CORE)
      .then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' }))))
      // Hoja de fuentes: intento opcional (si falla, se usan fuentes del sistema)
      .then(() => caches.open(RUNTIME))
      .then((c) => fetch(FONT_CSS, { mode: 'cors' }).then((r) => (r.ok ? c.put(FONT_CSS, r) : null)).catch(() => null))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('vicehub-') && !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Navegación: cache-first sobre index.html (ignora #hash y ?query)
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(
      caches.match('./index.html', { ignoreSearch: true })
        .then((hit) => hit || fetch(req))
        .catch(() => caches.match('./'))
    );
    return;
  }

  // Recursos propios: cache-first, con relleno en segundo plano si faltaban
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(RUNTIME).then((c) => c.put(req, copy));
        }
        return res;
      }))
    );
    return;
  }

  // Google Fonts: stale-while-revalidate (opcionales; hay fuentes de sistema)
  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.open(RUNTIME).then((c) => c.match(req).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
          return res;
        }).catch(() => hit);
        return hit || net;
      }))
    );
  }
});
