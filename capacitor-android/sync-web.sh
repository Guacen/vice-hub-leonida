#!/usr/bin/env bash
# Copia SOLO los archivos públicos de la web a capacitor-android/www/ para empaquetarlos
# dentro del APK nativo (Capacitor). Reproducible: borra www/ y la regenera desde cero.
#
# - Lista blanca: nada fuera de ella entra en el APK (ni .git, .github, twa-android,
#   capacitor-android, node_modules, tools ni archivos ocultos).
# - Ajustes SOLO en la copia nativa (la web de GitHub Pages no se toca):
#     · sin Service Worker (no se copia sw.js y no se registra): el WebView ya sirve todo
#       desde el APK y un SW solo añadiría cachés duplicadas/obsoletas;
#     · sin Google Fonts ni otras peticiones externas: 100 % offline, fuentes del sistema;
#     · native.css: insets de Android (barra de estado/gestos) y overscroll.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
OUT="$HERE/www"

FILES=(index.html styles.css manifest.webmanifest CREDITS.md)
DIRS=(js data icons tiles)

# Borrado seguro: solo si la ruta es exactamente capacitor-android/www
case "$OUT" in
  */capacitor-android/www) rm -rf -- "$OUT" ;;
  *) echo "Ruta de salida inesperada: $OUT" >&2; exit 1 ;;
esac
mkdir -p "$OUT"

for f in "${FILES[@]}"; do cp -- "$ROOT/$f" "$OUT/$f"; done
for d in "${DIRS[@]}"; do cp -R -- "$ROOT/$d" "$OUT/$d"; done
# Fuera archivos ocultos y restos de herramientas
find "$OUT" -name '.*' -prune -exec rm -rf -- {} +
find "$OUT" \( -name '__pycache__' -o -name '*.pyc' -o -name 'sw.js' \) -prune -exec rm -rf -- {} +

cat > "$OUT/native.css" <<'CSS'
/* Solo en la app nativa (Capacitor). Se carga después de styles.css. */
:root {
  /* Insets de Android: Capacitor (SystemBars) los entrega como env() en WebView >= 140
     o como variables --safe-area-inset-* (modo "css"); en WebView antiguos rellena él. */
  --sat: var(--safe-area-inset-top, env(safe-area-inset-top, 0px));
  --sab: var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
  --sal: var(--safe-area-inset-left, env(safe-area-inset-left, 0px));
  --sar: var(--safe-area-inset-right, env(safe-area-inset-right, 0px));
  /* Fuentes del sistema Android: sin descargas externas (funciona sin conexión) */
  --f-display: "sans-serif-condensed", "Roboto Condensed", "Arial Narrow", system-ui, sans-serif;
  --f-sans: system-ui, Roboto, sans-serif;
  --f-mono: ui-monospace, "Roboto Mono", "Droid Sans Mono", monospace;
}
html { overscroll-behavior-y: contain; background: #090514; }
body { overscroll-behavior: none; -webkit-tap-highlight-color: transparent; }
CSS

# Parches de la copia nativa con comprobación estricta (falla si el original cambió)
node - "$OUT" <<'JS'
const fs = require('fs'), path = require('path');
const out = process.argv[2];
function patch(file, edits) {
  const p = path.join(out, file);
  let s = fs.readFileSync(p, 'utf8');
  for (const [desc, from, to] of edits) {
    const n = from instanceof RegExp ? (s.match(new RegExp(from.source, from.flags + 'g')) || []).length : s.split(from).length - 1;
    if (n !== 1) { console.error(`sync-web: no se pudo aplicar «${desc}» en ${file} (coincidencias: ${n})`); process.exit(1); }
    s = s.replace(from, to);
  }
  fs.writeFileSync(p, s);
}
patch('index.html', [
  ['quitar preconnect googleapis', '  <link rel="preconnect" href="https://fonts.googleapis.com" />\n', ''],
  ['quitar preconnect gstatic', '  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n', ''],
  ['quitar Google Fonts', /^ *<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/[^\n]*\n/m, ''],
  ['CSP sin orígenes externos',
    `style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com; manifest-src 'self'; worker-src 'self';`,
    `style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; worker-src 'none';`],
  ['añadir native.css', '<link rel="stylesheet" href="./styles.css" />', '<link rel="stylesheet" href="./styles.css" />\n  <link rel="stylesheet" href="./native.css" />'],
]);
patch('js/app.js', [
  ['desactivar Service Worker', "if ('serviceWorker' in navigator && (", "if (false /* app nativa: sin Service Worker */ && 'serviceWorker' in navigator && ("],
]);
JS

# Verificaciones: rutas relativas, nada externo cargado, nada sensible
fail=0
if grep -rnE '(src|href)="/[^/]|url\(["'"'"']?/[^/]' "$OUT" --include='*.html' --include='*.css'; then echo "Ruta absoluta encontrada" >&2; fail=1; fi
if grep -rnE "[\"'\`]/(js|data|icons|tiles|styles\.css|index\.html)" "$OUT/js" "$OUT/data"; then echo "Ruta absoluta en JS" >&2; fail=1; fi
if grep -nE '<(script|link)[^>]+(src|href)="https?:' "$OUT/index.html"; then echo "Recurso externo en index.html" >&2; fail=1; fi
if [ -e "$OUT/sw.js" ]; then echo "sw.js no debe estar en la copia nativa" >&2; fail=1; fi
if ! grep -q "if (false /\* app nativa: sin Service Worker \*/" "$OUT/js/app.js"; then echo "Service Worker sin desactivar en la copia nativa" >&2; fail=1; fi
if find "$OUT" \( -name '*.keystore' -o -name '*.jks' -o -name '*.p12' -o -name 'signing.properties' -o -name 'CREDENCIALES*' \) | grep -q .; then echo "Archivo sensible en www/" >&2; fail=1; fi
[ "$fail" -eq 0 ] || exit 1

echo "www/ lista: $(find "$OUT" -type f | wc -l | tr -d ' ') archivos, $(du -sh "$OUT" | cut -f1)"
