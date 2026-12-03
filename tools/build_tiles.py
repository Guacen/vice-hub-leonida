#!/usr/bin/env python3
"""
Genera la capa base ilustrada de Vice Hub (tiles/leonida/) y su índice
(data/leonida-tiles.js) a partir de las teselas comunitarias de GTADB.

Fuente: "Yanis — GTA VI Community Map V18", publicada en el repositorio de
GTADB.org (github.com/rolux/gtadb.org, carpeta maps/tiles/6/yanis,18).
Licencia: CC BY 4.0 — "GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org",
atribución: gtadb.org y todos sus colaboradores (incluido el autor del mapa).

Cambios realizados (requisito CC BY 4.0):
  * Recoloreado del agua (azul -> turquesa) y océano profundo uniforme.
  * Se eliminan la leyenda/créditos incrustados y la barra de escala (se
    sustituyen por agua); los créditos se muestran en la app.
  * Recodificación a WebP y omisión de teselas de océano uniforme.
  * Se deriva una máscara tierra/agua (rejilla de 80 u) para costa y GPS.

Uso (solo lee imágenes como datos; sin red):
  python3 -I tools/build_tiles.py <dir yanis,18> tiles/leonida data/leonida-tiles.js [landmask.npy]
"""
import base64
import json
import os
import re
import sys

import numpy as np
from PIL import Image

SRC_ID = "rolux/gtadb.org@c47b7afd8 · maps/tiles/6/yanis,18"
MAP_PX0 = 1024  # tamaño del mapa en el nivel 0 (px); 32768 u de juego
HALF = 16384.0

# Zonas que no son mapa (coordenadas de juego): leyenda lateral y barra de escala
LEGEND_X = 3880.0
SCALEBAR = (-200.0, 3450.0, -8360.0, -7650.0)  # x0, x1, y0, y1
FEATHER = 160.0

def world_grid(z, tx, ty):
    s = 2 ** z / 32.0
    px = tx * 256 + np.arange(256) + 0.5
    py = ty * 256 + np.arange(256) + 0.5
    wx = px / s - HALF
    wy = HALF - py / s
    return np.meshgrid(wx, wy)


def water_weight(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    return np.clip((b - r - 40) / 35.0, 0, 1) * np.clip((b - g + 8) / 28.0, 0, 1)


# Mapa de degradado para el agua: profundo -> somero -> orilla (tonos turquesa)
WATER_STOPS = [(-0.35, (38, 128, 160)), (0.0, (52, 160, 188)), (0.3, (74, 190, 206)),
               (0.6, (122, 214, 222)), (1.0, (192, 238, 238))]


def teal(rgb):
    lum = rgb[..., 0] * 0.3 + rgb[..., 1] * 0.59 + rgb[..., 2] * 0.11
    t = np.clip((lum - 92.0) / 78.0, WATER_STOPS[0][0], 1.0)
    out = np.zeros(rgb.shape, float)
    for (t0, c0), (t1, c1) in zip(WATER_STOPS, WATER_STOPS[1:]):
        m = (t >= t0) & (t <= t1)
        k = ((t - t0) / (t1 - t0))[m][:, None]
        out[m] = np.array(c0) * (1 - k) + np.array(c1) * k
    return out


class Grader:
    def __init__(self, deep):
        self.deep = np.array(deep, float)
        self.deep_t = teal(self.deep.reshape(1, 1, 3)).reshape(3)

    def __call__(self, rgb, wx, wy):
        w = water_weight(rgb)
        t = teal(rgb)
        dist = np.sqrt(((rgb - self.deep) ** 2).sum(-1))
        dw = np.clip((30 - dist) / 12.0, 0, 1)[..., None]
        t = t * (1 - dw) + self.deep_t * dw
        out = rgb * (1 - w[..., None]) + t * w[..., None]
        # Leyenda y barra de escala -> agua profunda (con fundido suave)
        a = np.clip((wx - (LEGEND_X - FEATHER)) / FEATHER, 0, 1)
        x0, x1, y0, y1 = SCALEBAR
        inside = np.minimum.reduce([wx - x0, x1 - wx, wy - y0, y1 - wy])
        a = np.maximum(a, np.clip(inside / 60.0 + 1, 0, 1) * (inside > -60))
        out = out * (1 - a[..., None]) + self.deep_t * a[..., None]
        landw = (1 - w) * (1 - a)
        return np.clip(out, 0, 255).astype(np.uint8), landw


def main(src, out_dir, js_path, mask_path=None):
    tiles = {}
    for z in range(0, 6):
        d = os.path.join(src, str(z))
        for f in os.listdir(d):
            m = re.fullmatch(r"(\d+),(\d+),(\d+)\.jpg", f)
            if m and int(m.group(1)) == z:
                tiles.setdefault(z, []).append((int(m.group(3)), int(m.group(2)), os.path.join(d, f)))

    # Color del océano profundo = color más frecuente en el nivel 0
    hist = {}
    for _, _, p in tiles[0]:
        a = np.asarray(Image.open(p).convert("RGB")).reshape(-1, 3)
        for c, n in zip(*np.unique(a, axis=0, return_counts=True)):
            hist[tuple(c)] = hist.get(tuple(c), 0) + n
    deep = max(hist, key=hist.get)
    grade = Grader(deep)
    ocean = "#%02x%02x%02x" % tuple(int(round(v)) for v in grade.deep_t)
    print("deep", deep, "->", ocean)

    levels = {}
    total = kept = size = 0
    for z in sorted(tiles):
        xs = [t[0] for t in tiles[z]]
        ys = [t[1] for t in tiles[z]]
        x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        cols, rows = x1 - x0 + 1, y1 - y0 + 1
        bits = np.zeros(cols * rows, dtype=np.uint8)
        os.makedirs(os.path.join(out_dir, str(z)), exist_ok=True)
        for tx, ty, p in tiles[z]:
            total += 1
            rgb = np.asarray(Image.open(p).convert("RGB"), dtype=float)
            if rgb.shape[:2] != (256, 256):
                continue
            wx, wy = world_grid(z, tx, ty)
            out, _ = grade(rgb, wx, wy)
            if np.abs(out.astype(int) - grade.deep_t.round().astype(int)).max() <= 3:
                continue  # océano uniforme: lo pinta el motor
            dst = os.path.join(out_dir, str(z), f"{tx}_{ty}.webp")
            Image.fromarray(out).save(dst, "WEBP", quality=72, method=5)
            size += os.path.getsize(dst)
            bits[(ty - y0) * cols + (tx - x0)] = 1
            kept += 1
        levels[z] = {"x0": x0, "y0": y0, "cols": cols, "rows": rows,
                     "bits": base64.b64encode(np.packbits(bits).tobytes()).decode()}
        print("z", z, "tiles", len(tiles[z]), "kept", int(bits.sum()))

    meta = {
        "source": "GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org",
        "map": "Yanis — GTA VI Community Map V18 (reconstrucción comunitaria, no oficial)",
        "attribution": "gtadb.org y todos sus colaboradores",
        "license": "CC BY 4.0 — https://creativecommons.org/licenses/by/4.0/",
        "via": SRC_ID,
        "changes": "Agua recoloreada a turquesa, leyenda y escala eliminadas, recodificación WebP, teselas de océano uniformes omitidas.",
    }
    js = ("/* Generado por tools/build_tiles.py — NO EDITAR A MANO.\n"
          " * Índice de la capa base ilustrada (tiles/leonida/{z}/{x}_{y}.webp).\n"
          " * Teselas: Yanis — GTA VI Community Map V18 · GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org\n"
          " * Cambios: agua recoloreada, leyenda/escala eliminadas, WebP, océano uniforme omitido.\n */\n"
          "window.LEONIDA_TILES = " + json.dumps({
              "meta": meta, "path": "./tiles/leonida/", "ext": "webp", "tile": 256, "size0": MAP_PX0,
              "half": HALF, "minZ": 0, "maxZ": max(levels), "ocean": ocean, "levels": levels,
          }, ensure_ascii=False, separators=(",", ":")) + ";\n")
    open(js_path, "w", encoding="utf-8").write(js)
    print("tiles", total, "kept", kept, "bytes", size)

    if mask_path:
        # Máscara de tierra en la rejilla de 80 u de tools/build_leonida_data.py
        CELL, gx0, gy1 = 80.0, -10400.0, 9400.0
        gcols, grows = int((3800 - gx0) / CELL), int((gy1 + 8800) / CELL)
        z = 3
        s = 2 ** z / 32.0
        acc = np.zeros((grows, gcols))
        cnt = np.zeros((grows, gcols))
        for tx, ty, p in tiles[z]:
            rgb = np.asarray(Image.open(p).convert("RGB"), dtype=float)
            wx, wy = world_grid(z, tx, ty)
            _, landw = grade(rgb, wx, wy)
            c = ((wx - gx0) / CELL).astype(int)
            r = ((gy1 - wy) / CELL).astype(int)
            ok = (c >= 0) & (c < gcols) & (r >= 0) & (r < grows)
            np.add.at(acc, (r[ok], c[ok]), landw[ok])
            np.add.at(cnt, (r[ok], c[ok]), 1)
        frac = np.where(cnt > 0, acc / np.maximum(cnt, 1), 0)
        np.save(mask_path, frac.astype(np.float32))
        print("landmask", frac.shape, "land cells(>0.5)", int((frac > 0.5).sum()))


if __name__ == "__main__":
    main(*sys.argv[1:5])
