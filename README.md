# Vice Hub — Guía independiente de GTA VI (Leonida)

> **Guía independiente y no oficial creada por fans, sin afiliación con Rockstar Games ni Take-Two Interactive.**

PWA mobile-first (pensada para iPhone/Safari) con mapa ilustrado interactivo de Leonida
(teselas comunitarias nítidas hasta el zoom máximo, buscador, filtros, clústeres y progreso), **guía de
cada lugar** (qué es, qué puedes hacer, qué puedes encontrar, personajes, servicios cercanos y
fuentes), easter eggs con pasos, checklist 100 % persistente y guía de garajes, 100 % y equipo.

**Web:** https://guacen.github.io/vice-hub-leonida/  ·  En Safari: *Compartir → Añadir a pantalla de inicio*.

## Estructura

```
index.html              Estructura semántica, metas iOS (standalone, safe-areas, notch)
styles.css              Tema Synthwave / Vice City + interfaz clara del mapa (sin frameworks)
tiles/leonida/{z}/{x}_{y}.webp  GENERADO: capa base ilustrada (Yanis V18 · GTADB, CC BY 4.0), niveles 0–6
data/leonida-tiles.js   GENERADO: índice de teselas (qué teselas existen, atribución y cambios)
data/leonida-geo.js     GENERADO: 1.942 lugares GTADB (CC BY 4.0, con etiquetas de función) + costa/condados/GPS derivados
data/leonida-guide.js   Guía por tipo de lugar, región, personaje y lugar concreto, con fuentes enlazadas
data/leonida-data.js    Condados, puntos curados (easter eggs, refugios, garajes, armas, actividades) y guía de consulta
                        (dinero, vehículos, garajes, 100 %, equipo, trucos y consejos)
js/map-engine.js        Motor Canvas HiDPI: teselas con caché LRU, clústeres, inercia, pinch, estilos, A* GPS
js/app.js               Mapa (buscador, filtros, fichas con guía), reloj, radar, checklist, guía de consulta, SW
sw.js                   Service Worker cache-first (offline; teselas 0–2 precacheadas, el resto al verse)
manifest.webmanifest    PWA "Vice Hub", tema #090514, standalone
tools/build_tiles.py    Script reproducible que genera tiles/leonida y data/leonida-tiles.js
tools/srvgg.py          Superresolución ×4 (Real-ESRGAN compacto) para los niveles z6 y z7, vía onnxruntime
tools/pthload.py        Lector restringido de pesos .pth (sin pickle arbitrario)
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
- **Zoom sin pixelar:** los niveles z6 (2 px por unidad de juego) y z7 (4 px por unidad) se generan con
  superresolución. El z7 es *disperso*: solo se publican las teselas en las que la superresolución añade
  detalle real (16.070 teselas, 22,7 MB); donde falta, el motor amplía la tesela madre (`sparseFrom` en `data/leonida-tiles.js`).
  El zoom máximo tiene en cuenta la densidad de píxeles de la pantalla (1,25× la resolución del nivel
  más detallado en píxeles físicos), así que en móviles no se amplía nunca una tesela más de la cuenta.
- **Fichas:** cada lugar combina su tipo (etiqueta de función de GTADB: armería, peluquería,
  gasolinera, perista…), notas concretas del lugar, el personaje vinculado, la región, los servicios
  más cercanos y las fuentes. Se puede buscar por tipo («armería», «gasolinera») o por personaje.
- **¿Hay algo oculto aquí?:** todas las fichas responden si el lugar esconde un misterio, un objeto,
  un código o un arma, y si hay secretos a menos de 700 m. Solo se ve el tipo (🔮 Misterio, 🎁 Objeto
  oculto, 🔢 Código…); el detalle queda tras un spoiler que abre el usuario (o siempre abierto con
  «Spoilers abiertos» en Filtros). La pestaña *Guía → Secretos* los reúne todos por lugar.
- **Actualizaciones:** la app funciona sin conexión desde caché; cuando hay versión nueva se recarga
  sola si se acaba de abrir, o muestra una barra «Actualizar».

### Guía de consulta

Pestañas *Dinero* (ruta por capítulos, operaciones ilegales, peristas, joyerías, bancos y cámaras,
venta de coches), *Vehículos* (herramientas de robo, coches raros con su ubicación, motos, aviones,
base militar, tanques, barcos y colección Standout), *Garajes*, *100 %*, *Equipo*, *Trucos* (cómo se
activan y desbloquean, mejoras permanentes, trofeos, recuentos) y *🔒 Secretos*. Cada tarjeta indica
si las guías coinciden (✓), discrepan (≈), si solo lo cuenta una fuente (?) o si es una estimación
comunitaria, y enlaza sus fuentes. Las combinaciones de botones de los trucos no se publican: muchas de
las que circulan se inventaron antes del lanzamiento; el juego las muestra en Progreso → Trucos.
El buscador del mapa también encuentra estas tarjetas («Infernus», «banco», «tanque»…) y abre la
pestaña en la tarjeta; los secretos no se indexan para no destripar nada.

## Desarrollo local

```bash
python3 -m http.server 8000   # abrir http://localhost:8000
```

Regenerar datos y teselas (requiere una copia local de `github.com/rolux/gtadb.org`, `numpy` y `Pillow`;
los scripts solo leen JSON/imágenes como datos y no usan la red):

```bash
# El 5.º argumento (opcional) son los pesos realesr-animevideov3.pth de Real-ESRGAN (BSD-3) para z6 y z7;
# requiere onnxruntime. Sin él se generan los niveles 0–5. ~1,5 h en CPU.
# ONLY_LEVELS=7 escribe solo las teselas de ese nivel (el índice se genera completo igualmente).
python3 -I tools/build_tiles.py gtadb.org/maps/tiles/6/yanis,18 tiles/leonida data/leonida-tiles.js landmask.npy realesr-animevideov3.pth
python3 -I tools/build_leonida_data.py gtadb.org/map/data/6/landmarks.json place-labels.json data/leonida-geo.js landmask.npy
```

Al cambiar archivos publicados, sube `VERSION` en `sw.js` para invalidar la caché offline
(si cambian las teselas, cambia también `TILE_CACHE`).

## Datos y licencias

Ver [CREDITS.md](CREDITS.md). Lugares y coordenadas: *GTA VI Landmarks Data* y mapa base:
*GTA VI Map Tiles* (Yanis — GTA VI Community Map V18), ambos © GTADB.org y colaboradores,
CC BY 4.0 (con cambios). Guía: textos propios que resumen medios y guías publicados tras el
lanzamiento (enlazados en cada ficha); los datos pueden variar entre fuentes y con parches.
