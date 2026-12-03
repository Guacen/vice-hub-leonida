# Vice Hub — Guía independiente de GTA VI (Leonida)

> **Guía independiente y no oficial creada por fans, sin afiliación con Rockstar Games ni Take-Two Interactive.**

PWA mobile-first (pensada para iPhone/Safari) con mapa ilustrado interactivo de Leonida
(teselas comunitarias, buscador, filtros por categoría, clústeres y progreso de descubrimientos),
secretos con hora y clima, checklist 100 % persistente y base de datos con comparador.

**Web:** https://guacen.github.io/vice-hub-leonida/  ·  En Safari: *Compartir → Añadir a pantalla de inicio*.

## Estructura

```
index.html              Estructura semántica, metas iOS (standalone, safe-areas, notch)
styles.css              Tema Synthwave / Vice City + interfaz clara del mapa (sin frameworks)
tiles/leonida/{z}/{x}_{y}.webp  GENERADO: capa base ilustrada (Yanis V18 · GTADB, CC BY 4.0), niveles 0–5
data/leonida-tiles.js   GENERADO: índice de teselas (qué teselas existen, atribución y cambios)
data/leonida-geo.js     GENERADO: 1.888 lugares GTADB (CC BY 4.0) + costa/condados/rejilla GPS derivados
data/leonida-data.js    Condados, puntos curados, expedientes, catálogo (estimación comunitaria)
js/map-engine.js        Motor Canvas HiDPI: teselas con caché LRU, clústeres, inercia, pinch, estilos, A* GPS
js/app.js               Mapa (buscador, filtros, progreso), reloj/clima, radar, checklist, comparador, SW
sw.js                   Service Worker cache-first (offline; teselas 0–2 precacheadas, el resto al verse)
manifest.webmanifest    PWA "Vice Hub", tema #090514, standalone
tools/build_tiles.py    Script reproducible que genera tiles/leonida y data/leonida-tiles.js
tools/build_leonida_data.py  Script reproducible que genera data/leonida-geo.js
.github/workflows/deploy-pages.yml  Validación + despliegue en GitHub Pages en cada push a main
```

Todas las rutas son relativas (`./`), por lo que funciona en `usuario.github.io/repo/`.

### Mapa

- **Estilos:** *Ilustrado* (por defecto, teselas), *Táctico*, *Noche* y *Radar* (vectoriales).
- **Marcadores:** puntos curados de Vice Hub (pines tipo gota, nunca se agrupan) y capa GTADB
  con iconos por categoría; por debajo del nivel de calle se agrupan en clústeres con anillo de
  colores por categoría (tocar = acercar o listar).
- **Progreso:** «N de M descubrimientos» suma secretos descubiertos y lugares marcados como visitados
  (se guardan en `localStorage` y se exportan/importan en JSON).

## Desarrollo local

```bash
python3 -m http.server 8000   # abrir http://localhost:8000
```

Regenerar datos y teselas (requiere una copia local de `github.com/rolux/gtadb.org`, `numpy` y `Pillow`;
los scripts solo leen JSON/imágenes como datos y no usan la red):

```bash
python3 -I tools/build_tiles.py gtadb.org/maps/tiles/6/yanis,18 tiles/leonida data/leonida-tiles.js landmask.npy
python3 -I tools/build_leonida_data.py gtadb.org/map/data/6/landmarks.json place-labels.json data/leonida-geo.js landmask.npy
```

Al cambiar archivos publicados, sube `VERSION` en `sw.js` para invalidar la caché offline
(si cambian las teselas, cambia también `TILE_CACHE`).

## Datos y licencias

Ver [CREDITS.md](CREDITS.md). Lugares y coordenadas: *GTA VI Landmarks Data* y mapa base:
*GTA VI Map Tiles* (Yanis — GTA VI Community Map V18), ambos © GTADB.org y colaboradores,
CC BY 4.0 (con cambios). Secretos, recompensas y estadísticas: estimaciones comunitarias / ilustrativas.
