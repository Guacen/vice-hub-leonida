# Vice Hub — Guía independiente de GTA VI (Leonida)

> **Guía independiente y no oficial creada por fans, sin afiliación con Rockstar Games ni Take-Two Interactive.**

PWA mobile-first (pensada para iPhone/Safari) con mapa interactivo de Leonida, secretos con
hora y clima, checklist 100 % persistente y base de datos con comparador.

**Web:** https://guacen.github.io/vice-hub-leonida/  ·  En Safari: *Compartir → Añadir a pantalla de inicio*.

## Estructura

```
index.html              Estructura semántica, metas iOS (standalone, safe-areas, notch)
styles.css              Tema Dark Synthwave / Vice City (sin frameworks)
data/leonida-geo.js     GENERADO: 1.554 lugares GTADB (CC BY 4.0) + costa/condados/rejilla GPS derivados
data/leonida-data.js    Condados, 24 puntos curados, expedientes, catálogo (estimación comunitaria)
js/map-engine.js        Motor Canvas HiDPI: inercia, pinch focal, minimapa, estilos, niebla, A* GPS
js/app.js               Reloj/clima, radar, checklist (localStorage + JSON), comparador, búsqueda, SW
sw.js                   Service Worker cache-first (offline completo tras la primera visita)
manifest.webmanifest    PWA "Vice Hub", tema #090514, standalone
tools/build_leonida_data.py  Script reproducible que genera data/leonida-geo.js
.github/workflows/deploy-pages.yml  Validación + despliegue en GitHub Pages en cada push a main
```

Todas las rutas son relativas (`./`), por lo que funciona en `usuario.github.io/repo/`.

## Desarrollo local

```bash
python3 -m http.server 8000   # abrir http://localhost:8000
```

Regenerar datos (requiere una copia local del dataset GTADB y `numpy`):

```bash
python3 -I tools/build_leonida_data.py landmarks.json place-labels.json data/leonida-geo.js
```

Al cambiar archivos publicados, sube `VERSION` en `sw.js` para invalidar la caché offline.

## Datos y licencias

Ver [CREDITS.md](CREDITS.md). Lugares y coordenadas: *GTA VI Landmarks Data* © GTADB.org y
colaboradores, CC BY 4.0 (con cambios). Secretos, recompensas y estadísticas: estimaciones
comunitarias / ilustrativas.
