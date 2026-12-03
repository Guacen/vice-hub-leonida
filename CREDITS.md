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
  - Recodificación a WebP (calidad 72) y omisión de las teselas que solo contienen océano:
    se publican 5.015 teselas (~10 MB).
  - Se deriva una máscara tierra/agua (rejilla de 80 u) que alimenta la costa y el GPS.
- Las teselas se sirven desde este mismo sitio (`./tiles/`); la app no hace peticiones a gtadb.org.

## GTA VI Landmarks Data — CC BY 4.0 (lugares)

- **Fuente:** «GTA VI Landmarks Data (CC BY 4.0) — <https://map.gtadb.org>» © GTADB.org y colaboradores.
- **Copias auditadas:** `github.com/rolux/gtadb.org` @ `c47b7af` (`map/data/6/landmarks.json`, código MIT,
  datos CC BY 4.0) y `github.com/EmilienGriffon/leonida-map` @ `a2857d8` (`markers/place-labels.json`,
  mismos datos GTADB bajo CC BY 4.0).
- **Cambios realizados** (`tools/build_leonida_data.py`):
  - Se conservan los 1.888 lugares con nombre y coordenadas; se recortan campos
    (nombre, x, y, categoría, estado, referencia real, id).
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

## Contenido propio (estimación comunitaria)

Secretos, horarios, clima de activación, recompensas, precios y estadísticas de
vehículos/armas/propiedades son contenido ilustrativo o rumores comunitarios **no confirmados
oficialmente**. Cada punto curado indica a qué lugar de GTADB está anclado. Los iconos del mapa
son trazados SVG propios.

## Tipografías

Barlow Condensed, Plus Jakarta Sans y JetBrains Mono (Google Fonts, SIL Open Font License 1.1).
