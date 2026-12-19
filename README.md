# Vice Hub — Guía independiente de GTA VI (Leonida)

> **Guía independiente y no oficial creada por fans, sin afiliación con Rockstar Games ni Take-Two Interactive.**

PWA mobile-first (pensada para iPhone/Safari) con mapa ilustrado interactivo de Leonida
(teselas comunitarias nítidas hasta el zoom máximo, buscador y filtros), **guía de cada lugar**
(qué es, qué puedes hacer, qué puedes encontrar, personajes, servicios cercanos y fuentes), easter
eggs con pasos, secretos tapados con spoiler, **dónde está cada coche** (capa 🚗 Vehículos), progreso
100 % persistente, **«Cazando el platino»** (los 55 trofeos, paso a paso) y guía de dinero, vehículos,
garajes, 100 %, equipo y trucos. También como app nativa de Android (Capacitor).

**Web:** https://guacen.github.io/vice-hub-leonida/  ·  En Safari: *Compartir → Añadir a pantalla de inicio*.

## Estructura

```
index.html              Estructura semántica, metas iOS (standalone, safe-areas, notch)
styles.css              Tema Synthwave / Vice City + interfaz clara del mapa (sin frameworks)
tiles/leonida/{z}/{x}_{y}.webp  GENERADO: capa base ilustrada (Yanis V18 · GTADB, CC BY 4.0), niveles 0–6
data/leonida-tiles.js   GENERADO: índice de teselas (qué teselas existen, atribución y cambios)
data/leonida-geo.js     GENERADO: 1.942 lugares GTADB (CC BY 4.0, con etiquetas de función) + costa/condados/GPS derivados
data/leonida-guide.js   Guía por tipo de lugar, región, personaje y lugar concreto, con fuentes enlazadas
data/leonida-data.js    Condados, puntos curados (easter eggs, refugios, garajes, armas, actividades, vehículos) y guía de consulta
                        (dinero, vehículos, garajes, 100 %, equipo, trucos y consejos)
data/leonida-trophies.js  «Cazando el platino»: los 55 trofeos con pasos, consejos, plan en 3 pasos y fuentes
js/map-engine.js        Motor Canvas HiDPI: teselas con caché LRU, marcadores por prioridad sin solaparse, gestos, estilos, A* GPS
js/app.js               Mapa (buscador, filtros, fichas con guía), Secretos, Progreso, Cazando el platino, Guía, botón Atrás, SW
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
- **Marcadores por capas (sin saturar):** con el mapa alejado solo se ven los 69 puntos de Vice Hub
  (pines tipo gota). Si varios se solapan, se agrupan en un pin con número (del color de su capa, o gris
  si se mezclan) y un toque acerca el mapa hasta separarlos. Al acercar aparecen los lugares de GTADB,
  primero los más útiles (con función conocida, guía propia, secretos o personajes) y sin solaparse
  nunca; si varios comparten edificio, el punto lleva una sombra y al tocarlo se elige de una lista.
  Al buscar o filtrar un tipo de lugar, sus puntos aparecen a cualquier zoom.
- **Capa 🚗 Vehículos:** 38 puntos con dónde está cada coche: la lista de deseos de Randy (y su
  concesionario), coches únicos, coches gratis y coches de película. Cada ficha dice cómo conseguirlo,
  si la ubicación es exacta o aproximada y si las guías coinciden; se marcan como «conseguidos» y cuentan
  en el progreso. Las posiciones son propias (lugares de GTADB o aproximadas), no copiadas de mapas de fans.
- **Gestos:** arrastrar y pellizcar como en cualquier mapa; **doble toque = acercar**; **mantener
  pulsado = mover tu posición** (punto azul, origen del GPS). En Android, **Atrás** cierra lo último que
  se abrió (resultados, ventana, ficha) o vuelve al mapa antes de salir de la app.
- **Progreso:** la pestaña *Progreso* cuenta los 69 objetivos curados (anillo, rango con «te faltan N» y
  barras por categoría; los rangos van por proporción del total); los lugares de GTADB se pueden marcar como visitados. Todo se guarda en
  `localStorage` y se puede guardar/restaurar como copia de seguridad (en la app nativa, con el selector
  de archivos del sistema).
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
  «Spoilers abiertos» en Filtros). La pestaña *Secretos → Por lugar* los reúne todos por lugar.
- **Actualizaciones:** la app funciona sin conexión desde caché; cuando hay versión nueva se recarga
  sola si se acaba de abrir, o muestra una barra «Actualizar».

### Guía de consulta

Pestañas *Dinero* (ruta por capítulos, operaciones ilegales, peristas, joyerías, bancos y cámaras,
venta de coches), *Vehículos* (dónde está cada coche con botones al mapa, lista de deseos de Randy,
coches gratis, herramientas de robo, coches raros, motos, aviones, base militar, tanques, barcos y
colección Standout), *Garajes*, *100 %*, *Equipo*, *Trucos* (cómo se
activan y desbloquean, mejoras permanentes, trofeos y recuentos). Cada tarjeta indica
si las guías coinciden (✓), discrepan (≈), si solo lo cuenta una fuente (?) o si es una estimación
comunitaria, y enlaza sus fuentes. Las combinaciones de botones de los trucos no se publican: muchas de
las que circulan se inventaron antes del lanzamiento; el juego las muestra en Progreso → Trucos.
El buscador del mapa también encuentra estas tarjetas («Infernus», «banco», «tanque»…) y abre la
pestaña en la tarjeta; los secretos no se indexan para no destripar nada.

### Cazando el platino

En *Progreso → 🏆 Cazando el platino* (o con el enlace directo `#platino`) están los 55 trofeos de
GTA VI (1 platino, 2 oros, 6 platas y 46 bronces):

- **Arriba, tu avance:** anillo «X de 55», lo que falta para el platino y cuatro datos clave (≈ 200 h,
  dificultad 4/10, nada perdible, una sola partida y sin online).
- **Tu plan en 3 pasos:** historia y secundarias, la lista del 100 % y la limpieza final, con las
  «reglas de oro» (por ejemplo, que los trucos desactivan los trofeos). Se muestra abierto hasta que
  marcas el primer trofeo.
- **Cada trofeo, paso a paso:** qué pide, desde cuándo se puede, los pasos numerados, un consejo y,
  si hace falta, botones para ir al lugar del mapa o a la tarjeta de la guía que lo explica. Se marca
  con la casilla de la izquierda y se guarda con el resto del progreso (también en la copia de seguridad).
- **Filtros:** *Todos / Me faltan / Conseguidos* y por grupo (100 % y actividades, Encargos, Robos y
  policía, Curiosidades e Historia).
- **Sin destripes:** los 12 trofeos de la historia salen como «🔒 Oculto · capítulo N»; el nombre y la
  misión quedan tras un spoiler (o a la vista con «Spoilers abiertos») y no aparecen en el buscador.
- **Conectado con el resto:** las fichas del mapa y las tarjetas de la guía enlazan sus trofeos, y el
  buscador encuentra los trofeos por su nombre («Little Boxes») o la sección con «platino».
- Los nombres van en inglés, como en las guías; si las fuentes discrepan en un requisito se indica (≈).

### Diseño de la interfaz

Pensada para no abrumar a quien la abre por primera vez:

- **Lo importante primero:** cada ficha empieza por qué es, dónde está y dos botones (*Cómo llegar* y
  *Marcar como hecho*); el resto va plegado con su recuento («Qué puedes hacer · 3»).
- **Legible en el móvil:** texto base de 16 px (en la interfaz, nada por debajo de 13 px salvo los créditos del mapa),
  contraste AA sobre el fondo oscuro, sin texto monoespaciado ni mayúsculas largas.
- **Fácil de tocar:** botones, chips y filas de al menos 44 px; en los interruptores se puede tocar todo
  el renglón; el control de hora tiene una zona táctil de 44 px.
- **Calma:** sin parpadeos ni animaciones que compitan por la atención; la pista inicial del mapa se
  muestra una sola vez y desaparece sola.
- **App nativa (Android):** la barra de navegación del sistema se oculta (deslizar desde el borde
  inferior la muestra un momento) y la barra de estado se mantiene.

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
lanzamiento (enlazados en cada ficha y en cada trofeo); los datos pueden variar entre fuentes y con parches.
