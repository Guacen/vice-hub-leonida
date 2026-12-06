/* Vice Hub — Service Worker
 * Estrategia cache-first: tras la primera visita la app funciona 100% offline.
 * Todas las rutas son relativas al scope (compatible con usuario.github.io/repo/).
 * Teselas del mapa: niveles 0–2 precacheados (Leonida completa); los niveles de
 * detalle se guardan al verse, en una caché propia con límite de tamaño.
 */
'use strict';
const VERSION = 'vicehub-v2.4.0';
const CORE = `${VERSION}-core`;
const RUNTIME = `${VERSION}-runtime`;
const TILE_CACHE = 'vicehub-tiles-yanis18-v2'; // independiente de la versión de la app (v2: agua corregida + z6)
const TILE_LIMIT = 4000; // las teselas z7 pesan ~1,3 KB: 4.000 ≈ 6–8 MB
const PRECACHE = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './data/leonida-geo.js',
  './data/leonida-tiles.js',
  './data/leonida-data.js',
  './data/leonida-guide.js',
  './js/map-engine.js',
  './js/app.js',
  './icons/icon.svg',
  './icons/icon-maskable.svg',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png'
];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,700;0,800;0,900;1,800;1,900&family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';

// Índice de teselas (mismo archivo que usa la app; asigna window.LEONIDA_TILES)
self.window = self;
importScripts('./data/leonida-tiles.js');

function lowTiles(maxZ) {
  const T = self.LEONIDA_TILES, out = [];
  if (!T) return out;
  for (let z = T.minZ; z <= Math.min(maxZ, T.maxZ); z++) {
    const L = T.levels[z], bin = atob(L.bits);
    for (let i = 0; i < L.cols * L.rows; i++) {
      if ((bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1) out.push(`${T.path}${z}/${L.x0 + (i % L.cols)}_${L.y0 + Math.floor(i / L.cols)}.${T.ext}`);
    }
  }
  return out;
}

async function trimTiles() {
  const c = await caches.open(TILE_CACHE);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - TILE_LIMIT; i++) await c.delete(keys[i]);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CORE)
      .then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => caches.open(TILE_CACHE))
      .then((c) => Promise.all(lowTiles(2).map((u) => c.match(u).then((hit) => hit || c.add(u).catch(() => null)))))
      // Hoja de fuentes: intento opcional (si falla, se usan fuentes del sistema)
      .then(() => caches.open(RUNTIME))
      .then((c) => fetch(FONT_CSS, { mode: 'cors' }).then((r) => (r.ok ? c.put(FONT_CSS, r) : null)).catch(() => null))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('vicehub-') && !k.startsWith(VERSION) && k !== TILE_CACHE).map((k) => caches.delete(k))))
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

  // Teselas del mapa: cache-first en su propia caché (inmutables)
  if (url.origin === self.location.origin && url.pathname.includes('/tiles/')) {
    event.respondWith(
      caches.open(TILE_CACHE).then((c) => c.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          c.put(req, res.clone()).then(() => (Math.random() < 0.05 ? trimTiles() : null));
        }
        return res;
      })))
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
