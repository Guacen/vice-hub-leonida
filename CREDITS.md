# Créditos y licencias de datos

**Vice Hub** es una guía independiente y no oficial creada por fans, sin afiliación con
Rockstar Games ni Take-Two Interactive. Grand Theft Auto, GTA VI y Leonida son marcas de
sus respectivos propietarios.

## GTA VI Map Tiles — CC BY 4.0 (mapa base ilustrado)

- **Fuente:** «GTA VI Map Tiles (CC BY 4.0) — <https://map.gtadb.org>». Mapa: *Yanis — GTA VI
  Community Map V18* (reconstrucción comunitaria, no oficial). Atribución: gtadb.org y todos sus
  colaboradores, incluido el autor del mapa.
- **Licencia:** [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/)
  (`LICENSE-DATA` del repositorio: «all data and image files … map/tiles/**.jpg … are licensed under
  CC BY 4.0»; el `readme.md` invita expresamente a reutilizar las teselas).
- **Copia auditada:** `github.com/rolux/gtadb.org` @ `c47b7af` — carpeta `maps/tiles/6/yanis,18`
  (8.830 JPEG, niveles 0–5). Solo se leyeron imágenes; no se ejecutó ni se copió código.
- **Cambios realizados** (`tools/build_tiles.py`):
  - Agua recoloreada de azul a turquesa (mapa de degradado por luminancia) y océano profundo uniforme.
  - Eliminadas la leyenda/créditos incrustados y la barra de escala (sustituidas por agua); los
    créditos se muestran en la app (chip «MAPA» y pie del mapa).
  - Agua detectada con una máscara más estricta (azul claramente dominante sobre rojo y verde) para
    no teñir tejados ni piscinas azules.
  - **Niveles extra de detalle (z6 y z7) generados por superresolución ×4** de las teselas z5 con
    el modelo *Real-ESRGAN realesr-animevideov3* (SRVGGNetCompact, © Xintao Wang et al.,
    [BSD-3-Clause](https://github.com/xinntao/Real-ESRGAN/blob/master/LICENSE)), ejecutado solo en
    la generación (`tools/srvgg.py` + `onnxruntime`, MIT). Los pesos se cargan con un deserializador
    restringido propio (`tools/pthload.py`, sin `pickle` arbitrario) y **no** se publican; la web
    solo sirve las imágenes resultantes. z7 (4 px por unidad) es la salida a resolución completa;
    z6 (2 px por unidad) y el z5 publicado se obtienen reduciéndola. El z7 es disperso: solo se
    publican las teselas que aportan detalle frente a ampliar la z6; en el resto, la app amplía la
    tesela madre.
  - Recodificación a WebP y omisión de las teselas que solo contienen océano:
    se publican 33.242 teselas (47,5 MB), niveles 0–7 (z6: 12.146 teselas, 14,5 MB;
    z7: 16.070 teselas, 22,7 MB).
  - Se deriva una máscara tierra/agua (rejilla de 80 u) que alimenta la costa y el GPS.
- Las teselas se sirven desde este mismo sitio (`./tiles/`); la app no hace peticiones a gtadb.org.

## GTA VI Landmarks Data — CC BY 4.0 (lugares)

- **Fuente:** «GTA VI Landmarks Data (CC BY 4.0) — <https://map.gtadb.org>» © GTADB.org y colaboradores.
- **Copias auditadas:** `github.com/rolux/gtadb.org` @ `c47b7af` (`map/data/6/landmarks.json`, código MIT,
  datos CC BY 4.0) y `github.com/EmilienGriffon/leonida-map` @ `a2857d8` (`markers/place-labels.json`,
  mismos datos GTADB bajo CC BY 4.0).
- **Cambios realizados** (`tools/build_leonida_data.py`):
  - Se conservan los 1.888 lugares con nombre y coordenadas y 54 lugares sin nombre que tienen una
    función en el juego (tienda, perista, personaje…), con un nombre provisional propio
    («Peluquería sin nombre, Key Lento»). Se recortan campos (nombre, x, y, categoría, estado,
    referencia real, id, etiquetas de función `#…` y de personaje `@…`).
  - Las etiquetas `demolished`/`closed` de GTADB describen el edificio **real** que inspira cada
    lugar, no el juego: ya no se usan para atenuar marcadores.
  - Las etiquetas originales (y, si faltan, palabras clave del nombre) se agrupan en categorías
    propias (armerías, talleres, transporte, residencial, industria…).
  - **Los límites de condado y la rejilla GPS NO están en el dataset:** se derivan de la máscara
    tierra/agua de las teselas y de los nombres de condado. Son una estimación.
  - La conversión a latitud/longitud real es un ajuste afín por mínimos cuadrados
    (error mediano ≈ 12 km): orientativa.

## Repositorios revisados y descartados

Se auditaron también `EmilienGriffon/leonida-map` (MIT + CC BY 4.0: redistribuye datos de GTADB),
`ruchira-edirisinghe/leonida-secrets` (MIT), `nulljosh/flamingo` (Apache-2.0),
`theihtishaam/GTA-6-Interactive-Map-and-Loot-Tracker` (MIT), `brynts/leonida-map` (MIT),
`deepdotspace/leonida-map` (MIT) y `Moy339339/miami-popup-game-map` (MIT). Solo se usan datos
de GTADB: del resto no se ha copiado código, imágenes, iconos ni datos (repiten los datos de GTADB,
dependen de servicios externos o contienen secretos/botín sin fuente verificable). Las teselas
«day» (capturas del juego) y las de GTA V no se usan.

## Guía de lugares (`data/leonida-guide.js`, `data/leonida-data.js`)

Textos **propios** de Vice Hub, en español, que resumen datos de juego (qué es cada tipo de lugar,
qué se puede hacer, qué se encuentra, personajes, precios de garajes, requisitos del 100 %…)
publicados por medios y guías tras el lanzamiento (19-11-2026). No se ha copiado texto, imagen ni
tabla de ninguna fuente: solo se recogen hechos, y cada ficha enlaza las suyas. Fuentes consultadas
(lista completa con enlaces en `LEONIDA_GUIDE.src`): GameSpot, Insider Gaming, Beebom, DualShockers,
Fextralife Wiki, Dexerto, ComicBook, Sportskeeda, GTA Side, The Tech Basket, Found in
Leonida, GTABase, Game Rant, Mobalytics, iGeeksBlog, PowerPyx, GamesRadar, KeenGamer,
Athlon Sports, Gfinity, Tech4Gamers, Output Lag, Grand Heists, Space4Games, MetaForge,
AlcastHQ, TechWiser, GTA6.house, GTA Playbook, SVG, games.gg, MMO Culture,
Dot Esports, GTA Boss, The Games Wiki, Nerd Snack, GTA6 Land, HotCars, gta.guide, FinalBoss,
GTA VI Tracker, GameLeap, VGC, eGamers, esports.gg, Red Bull, GamerTag Mythras, The Loadout,
Hold to Reset, PlayNews, PC Gamer, GTA Boom, Technobezz y GTA Wiki. En la revisión de diciembre de
2026 (easter eggs, dinero, vehículos y trucos) se añadieron Shacknews, Push Square, BGR, VICE,
Dread Central, NoobFeed, GamesFuze, XboxPlay, GameNGuide y TimeSaver, y fuentes en otros idiomas:
VidaExtra (ES), Dexerto Francia y PlayNews (FR), Critical Hits y Omelete (PT), GIGA (DE),
Cyber.Sports.ru y LandOfGames (RU) y Gamerch (JA). Para la capa de vehículos (diciembre de 2026) se
añadieron Magic Game World y Game8, junto a fichas de VGC, gta.guide, Game Rant, Dexerto, KeenGamer,
FinalBoss, GamesRadar, TimeSaver y games.gg. La investigación se hizo con un buscador web:
los enlaces no se pudieron abrir uno a uno desde el entorno de generación, así que algún enlace
podría haber cambiado de dirección.

Los **secretos** (`LEONIDA_GUIDE.secrets`: códigos, objetos ocultos, armas únicas, misterios) se
muestran siempre tras un spoiler. Cada uno indica si las guías coinciden (`ok`), discrepan en algún
detalle (`var`) o solo lo cuenta una fuente (`pos`, «tómalo como rumor»). Las tarjetas de la guía de
consulta usan además `est` para los recuentos sin cifra oficial («estimación comunitaria»). Las
combinaciones de botones de los trucos no se publican porque no hay una lista verificada: muchas de
las que circulan son de artículos anteriores al lanzamiento. Que una ficha diga «no se
conoce nada oculto» significa que ninguna de las guías consultadas cita nada allí, no que el juego
lo garantice.

- Cuando las fuentes discrepan (precios de garajes, ubicación de algún easter egg, horarios) se
  indica en la ficha (`status: 'var'` / «Las fuentes discrepan»); las posiciones que no están
  en GTADB se marcan como aproximadas.
- **Vehículos:** las ubicaciones de coches son propias: se colocan sobre un lugar de GTADB o, si la
  fuente solo describe la zona, en una posición aproximada que la ficha avisa. No se han copiado
  coordenadas ni conjuntos de datos de mapas de fans (por ejemplo, el mapa de apariciones de Dexerto
  no se usa). Lo que solo recoge una guía se marca como estimación comunitaria (`status: 'one'`).
- Los rumores previos al lanzamiento de versiones anteriores (cartel a Liberty City, garaje secreto,
  luces bajo Lake Leonida…) se han **eliminado** al no aparecer en ninguna fuente posterior.
- Los datos pueden cambiar con parches del juego. Los iconos del mapa y las ilustraciones de las
  tarjetas son trazados SVG propios.

## Cazando el platino (`data/leonida-trophies.js`)

Los pasos, consejos y el plan de los 55 trofeos son **textos propios** en español que resumen, con
nuestras palabras, lo que explican las guías de trofeos publicadas tras el lanzamiento. No se ha
copiado texto, tabla ni imagen de ninguna de ellas, y cada trofeo enlaza sus fuentes.
Fuentes principales: la guía y hoja de ruta de **PowerPyx** y la lista de **GTABase**; se han
contrastado con **FinalBoss**, **GIGA** (alemán), **GameLeap** y **GTA BOOM**, además de las fichas
de la guía de lugares (`LEONIDA_GUIDE.src`) que ya se citaban para colecciones, actividades y dinero.

- Los nombres de los trofeos se dejan en inglés, tal como los recogen esas guías; el menú del juego
  puede mostrarlos traducidos.
- Cuando las guías no coinciden en un requisito (por ejemplo, cuántas historias de «Strangers &
  Freaks» cuentan, o si la meditación del capítulo 1 se puede perder) el trofeo lo indica
  (`status: 'var'`, «Las fuentes discrepan») y aconseja la opción segura.
- La dificultad (4/10), las horas (≈ 200) y el «nada perdible» son **estimaciones de las guías**, no
  datos oficiales de Rockstar Games.
- Los 12 trofeos de la historia se muestran ocultos: su nombre y la misión solo se ven tras un spoiler.
- Las medallas y la copa son trazados SVG propios.

## Tipografías

Barlow Condensed, Plus Jakarta Sans y JetBrains Mono (Google Fonts, SIL Open Font License 1.1).
