#!/usr/bin/env python3
"""
Genera la capa base ilustrada de Vice Hub (tiles/leonida/) y su índice
(data/leonida-tiles.js) a partir de las teselas comunitarias de GTADB.

Fuente: "Yanis — GTA VI Community Map V18", publicada en el repositorio de
GTADB.org (github.com/rolux/gtadb.org, carpeta maps/tiles/6/yanis,18).
Licencia: CC BY 4.0 — "GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org",
atribución: gtadb.org y todos sus colaboradores (incluido el autor del mapa).

Cambios realizados (requisito CC BY 4.0):
  * Nivel 5 limpiado y nivel 6 nuevo (x2) con superresolución Real-ESRGAN
    (modelo realesr-animevideov3, BSD-3-Clause; inferencia con onnxruntime).
  * Recoloreado del agua (azul -> turquesa) y océano profundo uniforme.
  * Se eliminan la leyenda/créditos incrustados y la barra de escala (se
    sustituyen por agua); los créditos se muestran en la app.
  * Recodificación a WebP y omisión de teselas de océano uniforme.
  * Se deriva una máscara tierra/agua (rejilla de 80 u) para costa y GPS.

Uso (solo lee imágenes y pesos como datos; sin red):
  python3 tools/build_tiles.py <dir yanis,18> tiles/leonida data/leonida-tiles.js [landmask.npy] [realesr-animevideov3.pth]
  (sin el .pth se omite el nivel 6 y el nivel 5 se toma tal cual)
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
    # Agua: azul saturado (b-r >= 80). Los tejados azul grisáceo (b-r ~ 45) no cuentan.
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    return np.clip((b - r - 55) / 25.0, 0, 1) * np.clip((b - g + 8) / 28.0, 0, 1)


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


SR_MARGIN = 12  # píxeles de contexto de las teselas vecinas (evita costuras)


def context_tile(level, tx, ty, deep):
    """Tesela 256 con un margen de SR_MARGIN px tomado de sus vecinas."""
    big = np.empty((768, 768, 3), np.uint8)
    big[:] = np.array(deep, np.uint8)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            p = level.get((tx + dx, ty + dy))
            if p:
                big[(dy + 1) * 256:(dy + 2) * 256, (dx + 1) * 256:(dx + 2) * 256] = np.asarray(Image.open(p).convert("RGB"))
    m = SR_MARGIN
    return big[256 - m:512 + m, 256 - m:512 + m]


def save_tile(out_dir, z, tx, ty, out, deep_t):
    if np.abs(out.astype(int) - deep_t.round().astype(int)).max() <= 3:
        return 0  # océano uniforme: lo pinta el motor
    dst = os.path.join(out_dir, str(z), f"{tx}_{ty}.webp")
    Image.fromarray(out).save(dst, "WEBP", quality=74 if z >= 5 else 72, method=5)
    return os.path.getsize(dst)


def main(src, out_dir, js_path, mask_path=None, model_path=None):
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

    up = None
    if model_path:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import srvgg
        up = srvgg.Upscaler(model_path)

    kept_tiles = {}
    total = size = 0
    for z in sorted(tiles):
        os.makedirs(os.path.join(out_dir, str(z)), exist_ok=True)
        if z == 5 and up:
            os.makedirs(os.path.join(out_dir, "6"), exist_ok=True)
        level = {(tx, ty): p for tx, ty, p in tiles[z]}
        for i, (tx, ty, p) in enumerate(sorted(tiles[z])):
            total += 1
            rgb8 = np.asarray(Image.open(p).convert("RGB"))
            if rgb8.shape[:2] != (256, 256):
                continue
            if z == 5 and up:
                if np.abs(rgb8.astype(int) - np.array(deep)).max() <= 6:
                    continue  # océano: ni nivel 5 ni 6
                m4 = SR_MARGIN * 4
                big = up(context_tile(level, tx, ty, deep))[m4:m4 + 1024, m4:m4 + 1024]
                img = Image.fromarray(big)
                half = np.asarray(img.resize((512, 512), Image.LANCZOS), dtype=float)
                for sy in (0, 1):
                    for sx in (0, 1):
                        sub = half[sy * 256:(sy + 1) * 256, sx * 256:(sx + 1) * 256]
                        wx, wy = world_grid(6, tx * 2 + sx, ty * 2 + sy)
                        out, _ = grade(sub, wx, wy)
                        b = save_tile(out_dir, 6, tx * 2 + sx, ty * 2 + sy, out, grade.deep_t)
                        if b:
                            size += b
                            kept_tiles.setdefault(6, set()).add((tx * 2 + sx, ty * 2 + sy))
                rgb = np.asarray(img.resize((256, 256), Image.LANCZOS), dtype=float)
                if i % 200 == 0:
                    print("  z5", i, "/", len(tiles[z]), flush=True)
            else:
                rgb = rgb8.astype(float)
            wx, wy = world_grid(z, tx, ty)
            out, _ = grade(rgb, wx, wy)
            b = save_tile(out_dir, z, tx, ty, out, grade.deep_t)
            if b:
                size += b
                kept_tiles.setdefault(z, set()).add((tx, ty))
        print("z", z, "tiles", len(tiles[z]), "kept", len(kept_tiles.get(z, ())), flush=True)

    levels = {}
    for z in sorted(kept_tiles):
        xs = [t[0] for t in kept_tiles[z]]
        ys = [t[1] for t in kept_tiles[z]]
        x0, y0 = min(xs), min(ys)
        cols, rows = max(xs) - x0 + 1, max(ys) - y0 + 1
        bits = np.zeros(cols * rows, dtype=np.uint8)
        for tx, ty in kept_tiles[z]:
            bits[(ty - y0) * cols + (tx - x0)] = 1
        levels[z] = {"x0": x0, "y0": y0, "cols": cols, "rows": rows,
                     "bits": base64.b64encode(np.packbits(bits).tobytes()).decode()}
    kept = sum(len(v) for v in kept_tiles.values())

    meta = {
        "source": "GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org",
        "map": "Yanis — GTA VI Community Map V18 (reconstrucción comunitaria, no oficial)",
        "attribution": "gtadb.org y todos sus colaboradores",
        "license": "CC BY 4.0 — https://creativecommons.org/licenses/by/4.0/",
        "via": SRC_ID,
        "changes": "Nivel 5 limpiado y nivel 6 generado con superresolución (Real-ESRGAN, BSD-3), agua recoloreada a turquesa, leyenda y escala eliminadas, recodificación WebP, teselas de océano uniformes omitidas.",
    }
    js = ("/* Generado por tools/build_tiles.py — NO EDITAR A MANO.\n"
          " * Índice de la capa base ilustrada (tiles/leonida/{z}/{x}_{y}.webp).\n"
          " * Teselas: Yanis — GTA VI Community Map V18 · GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org\n"
          " * Cambios: niveles 5-6 con superresolución, agua recoloreada, leyenda/escala eliminadas, WebP.\n */\n"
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
    main(*sys.argv[1:6])
