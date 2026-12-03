# Créditos y licencias de datos

**Vice Hub** es una guía independiente y no oficial creada por fans, sin afiliación con
Rockstar Games ni Take-Two Interactive. Grand Theft Auto, GTA VI y Leonida son marcas de
sus respectivos propietarios.

## GTA VI Landmarks Data — CC BY 4.0

- **Fuente:** GTA VI Landmarks Data © GTADB.org y colaboradores — <https://map.gtadb.org>
- **Licencia:** [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/)
- **Copia auditada:** `github.com/EmilienGriffon/leonida-map` @ `a2857d8` (código MIT, datos CC BY 4.0
  en `LICENSE-DATA`): `map/data/6/landmarks.json` y `markers/place-labels.json`.
- **Cambios realizados** (`tools/build_leonida_data.py`):
  - Solo se conservan los 1.554 lugares con nombre y coordenadas; se recortan campos
    (nombre, x, y, etiquetas resumidas, referencia real, id).
  - Las etiquetas originales se agrupan en categorías propias (armerías, talleres, transporte…).
  - **La línea de costa, los límites de condado y la rejilla GPS NO están en el dataset:**
    se derivan de la densidad de los 4.976 puntos con coordenadas. Son una estimación.
  - La conversión a latitud/longitud real es un ajuste afín por mínimos cuadrados
    (error mediano ≈ 12 km): orientativa.

No se ha copiado código, imágenes, teselas, iconos ni fuentes de ese repositorio.

## Contenido propio (estimación comunitaria)

Secretos, horarios, clima de activación, recompensas, precios y estadísticas de
vehículos/armas/propiedades son contenido ilustrativo o rumores comunitarios **no confirmados
oficialmente**. Cada punto curado indica a qué lugar de GTADB está anclado.

## Tipografías

Barlow Condensed, Plus Jakarta Sans y JetBrains Mono (Google Fonts, SIL Open Font License 1.1).
