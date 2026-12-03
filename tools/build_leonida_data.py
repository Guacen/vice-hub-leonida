#!/usr/bin/env python3
"""
Genera data/leonida-geo.js a partir del dataset abierto de GTADB.org.

Fuente: GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org
Copias auditadas:
  - github.com/rolux/gtadb.org @ c47b7af  map/data/6/landmarks.json (5.723 lugares)
  - github.com/EmilienGriffon/leonida-map @ a2857d8  markers/place-labels.json
    (centroides de regiones, ciudades y distritos generados a partir de GTADB)
  - landmask.npy (opcional): fracción de tierra por celda de 80 u generada por
    tools/build_tiles.py a partir de las teselas Yanis V18 (CC BY 4.0, GTADB).

Cambios realizados sobre los datos originales (requisito CC BY 4.0):
  * Solo se conservan lugares con nombre y coordenadas; se recortan campos.
  * Las etiquetas se agrupan en categorías propias de Vice Hub.
  * La línea de costa y los límites de condado NO vienen en el dataset: se
    DERIVAN aquí a partir de la máscara de tierra de las teselas (o, sin ella,
    de la densidad de lugares) y de los nombres de condado (estimación, no oficial).

Uso (sin dependencias de red, solo numpy):
  python3 -I tools/build_leonida_data.py landmarks.json place-labels.json data/leonida-geo.js [landmask.npy]
"""
import base64
import json
import re
import sys
from collections import deque

import numpy as np

SRC_COMMIT = ("rolux/gtadb.org@c47b7afd8 (landmarks, teselas Yanis V18) · "
              "EmilienGriffon/leonida-map@a2857d880b9d4982c535ff84884b7afdec6ac79f (place-labels)")

COUNTIES = [  # índice 1..5 en la rejilla
    ("vice-dale", "Vice-Dale County"),
    ("leonard", "Leonard County"),
    ("kelly", "Kelly County"),
    ("mariana", "Mariana County"),
    ("lummox", "Lummox County"),
]

CATS = [  # (código, etiquetas GTADB)
    ("arm", {"#guns"}),
    ("gar", {"#modshop", "#pay'n'spray", "#carwash", "#garage"}),
    ("ref", {"#safehouse"}),
    ("tra", {"#airport", "#train", "#metro", "#metromover", "#bus", "#marina", "transportation"}),
    ("srv", {"#gas", "#hospital", "#police", "#jail", "#bank", "#airbase", "government", "public"}),
    ("oci", {"#racetrack", "#nightclub", "#stripclub", "#bar", "#tennis", "#volleyball", "#gym", "#golf",
             "#ferriswheel", "#blimp", "leisure", "events"}),
    ("com", {"#food", "#fastfood", "#ice", "#drinks", "restaurant"}),
    ("tie", {"#clothes", "#clothing", "#shoes", "#supermarket", "#electronics", "#jewels", "#diamonds", "#liquor",
             "#tattoos", "#hair", "#vendor", "#fence", "#pharmacy", "#bikeshop", "retail", "supermarket"}),
    ("hot", {"hotel"}),
    ("nat", {"natural", "landmark", "#landmark", "#curiosity", "#sculpture", "point-of-interest"}),
    ("res", {"residential"}),
    ("ind", {"industrial", "utilities", "office", "construction"}),
]

# Si las etiquetas no bastan, se usan palabras clave del nombre (categorización propia
# de Vice Hub, aproximada; no forma parte del dataset original).
KEYWORDS = [
    ("gar", r"auto|autos|autocare|auto repair|repair|salvage|tires?|car wash|body shop|mechanic|customs"),
    ("tra", r"bus stop|station|airport|airfield|marina|dock|docks|pier|ferry|metro|parking|heliport|terminal|bridge|toll"),
    ("hot", r"hotel|aparthotel|motel|inn|resort|suites|hostel|lodge"),
    ("com", r"restaurant|diner|cafe|café|pizza|pizzeria|burger|grill|taco|tacos|bbq|bakery|kitchen|donuts?|chicken|seafood|sushi|steakhouse|coffee|cantina|eatery|deli|food|foods|cooking"),
    ("oci", r"bar|club|lounge|casino|theat(er|re)|cinema|arena|stadium|golf|bowling|arcade|gym|museum|gallery|opera|ballet|pub|tavern|saloon|speedway|raceway|aquarium|zoo|amphitheat(er|re)"),
    ("tie", r"store|shop|mart|market|pharmacy|mall|outlet|boutique|liquor|pawn|jewel(s|ry|ers)?|dealership|motors|supply|hardware|salon|barber|laundromat|laundry|plaza|tattoo|clothing|appliances|imports|furniture"),
    ("srv", r"church|school|hospital|clinic|police|fire|court|courthouse|library|post office|bank|city hall|cemetery|chapel|academy|university|college|prison|jail|gas|fuel|sheriff|medical"),
    ("nat", r"beach|island|lake|river|swamp|bay|creek|forest|trail|park|reserve|lagoon|canal|springs?|preserve|lighthouse|monument|statue"),
    ("res", r"apartments?|condos?|condominiums?|residences?|house|homes?|villas?|estates?|mansion|trailer|lofts|townhomes?|cottages?"),
    ("ind", r"warehouse|factory|plant|industrial|offices?|construction|depot|yard|storage|power|substation|refinery|mill|tanks?|recycling|junkyard|scrapyard|quarry|farm|hangar|distribution|radio mast|antenna"),
]
KEYWORDS = [(code, re.compile(r"\b(" + rx + r")\b", re.I)) for code, rx in KEYWORDS]


# Nombre provisional (propio de Vice Hub) para lugares sin nombre en GTADB ("?, Zona")
# que sí tienen una función en el juego (etiqueta # o personaje @).
UNNAMED = {
    "#supermarket": "Supermercado", "#marina": "Marina", "#hair": "Peluquería", "#vendor": "Puesto ambulante",
    "#fence": "Casa de empeños", "#gas": "Gasolinera", "#clothes": "Tienda de ropa", "#shoes": "Zapatería",
    "#food": "Restaurante", "#fastfood": "Comida rápida", "#modshop": "Taller de tuning", "#tattoos": "Estudio de tatuajes",
    "#tennis": "Pista de tenis", "#landmark": "Lugar emblemático", "#police": "Comisaría", "#metromover": "Estación de Metro Mover",
    "#metro": "Estación de metro", "#racetrack": "Circuito", "#train": "Estación de tren", "#pay'n'spray": "Pay 'n' Spray",
    "#electronics": "Tienda de electrónica", "#bar": "Bar", "#guns": "Armería",
}


def fn_tags(tags):
    """Etiquetas de función (#tienda) y de personaje (@nombre) de GTADB, sin las internas (//)."""
    return [t for t in tags if (t.startswith("#") or t.startswith("@")) and len(t) > 1]


def unnamed_label(fn):
    for t in fn:
        if t in UNNAMED:
            return UNNAMED[t] + " sin nombre"
    for t in fn:
        if t.startswith("@"):
            return "Lugar de " + t[1:].capitalize()
    return None


def categorize(tags, name=""):
    for code, keys in CATS:
        if keys & set(tags):
            return code
    first = name.split(",")[0]
    for code, rx in KEYWORDS:
        if rx.search(first):
            return code
    return "otr"


def blur(a, sigma):
    r = int(3 * sigma)
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    a = np.apply_along_axis(lambda m: np.convolve(m, k, mode="same"), 0, a)
    a = np.apply_along_axis(lambda m: np.convolve(m, k, mode="same"), 1, a)
    return a


def marching_squares(field, level):
    """Devuelve anillos cerrados (en coordenadas de celda) del contorno field==level."""
    f = np.pad(field, 1, constant_values=field.min() - 1)
    rows, cols = f.shape
    segs = []

    def interp(p1, p2, v1, v2):
        t = (level - v1) / (v2 - v1) if v2 != v1 else 0.5
        return (p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1]))

    for r in range(rows - 1):
        for c in range(cols - 1):
            tl, tr, br, bl = f[r, c], f[r, c + 1], f[r + 1, c + 1], f[r + 1, c]
            idx = (tl > level) * 8 + (tr > level) * 4 + (br > level) * 2 + (bl > level)
            if idx in (0, 15):
                continue
            P = {"t": ((c, r), (c + 1, r), tl, tr), "r": ((c + 1, r), (c + 1, r + 1), tr, br),
                 "b": ((c, r + 1), (c + 1, r + 1), bl, br), "l": ((c, r), (c, r + 1), tl, bl)}
            pairs = {1: [("l", "b")], 2: [("b", "r")], 3: [("l", "r")], 4: [("t", "r")],
                     5: [("l", "t"), ("b", "r")], 6: [("t", "b")], 7: [("l", "t")], 8: [("l", "t")],
                     9: [("t", "b")], 10: [("l", "b"), ("t", "r")], 11: [("t", "r")], 12: [("l", "r")],
                     13: [("b", "r")], 14: [("l", "b")]}[idx]
            for a, b in pairs:
                ka = ("e", P[a][0], P[a][1])
                kb = ("e", P[b][0], P[b][1])
                segs.append((ka, kb, interp(*P[a]), interp(*P[b])))
    # Unir segmentos en anillos
    adj = {}
    pos = {}
    for ka, kb, pa, pb in segs:
        adj.setdefault(ka, []).append(kb)
        adj.setdefault(kb, []).append(ka)
        pos[ka], pos[kb] = pa, pb
    seen = set()
    rings = []
    for start in adj:
        if start in seen:
            continue
        ring = [start]
        seen.add(start)
        prev, cur = None, start
        while True:
            nxt = [n for n in adj[cur] if n != prev and n not in seen]
            if not nxt:
                break
            prev, cur = cur, nxt[0]
            seen.add(cur)
            ring.append(cur)
        if len(ring) > 3:
            rings.append([(pos[k][0] - 1, pos[k][1] - 1) for k in ring])
    return rings


def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    a, b = np.array(pts[0]), np.array(pts[-1])
    ab = b - a
    n = np.hypot(*ab) or 1e-9
    if n < 1e-6:
        d = [float(np.hypot(*(np.array(p) - a))) for p in pts[1:-1]]
    else:
        d = [abs(ab[0] * (p[1] - a[1]) - ab[1] * (p[0] - a[0])) / n for p in pts[1:-1]]
    i = int(np.argmax(d)) + 1
    if d[i - 1] > eps:
        return rdp(pts[: i + 1], eps)[:-1] + rdp(pts[i:], eps)
    return [pts[0], pts[-1]]


def ring_area(r):
    return 0.5 * sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r)))


def main(lm_path, labels_path, out_path, mask_path=None):
    lm = json.load(open(lm_path, encoding="utf-8"))
    labels = json.load(open(labels_path, encoding="utf-8"))
    pts = [(k, v) for k, v in lm.items() if isinstance(v[1], list) and len(v[1]) == 2]
    XY = np.array([v[1] for _, v in pts], dtype=float)

    CELL = 80.0
    x0, y1 = -10400.0, 9400.0  # esquina NO (y crece hacia el norte)
    cols, rows = int((3800 - x0) / CELL), int((y1 + 8800) / CELL)

    def to_cell(x, y):
        return (x - x0) / CELL, (y1 - y) / CELL

    dens = np.zeros((rows, cols))
    for x, y in XY:
        c, r = to_cell(x, y)
        if 0 <= int(r) < rows and 0 <= int(c) < cols:
            dens[int(r), int(c)] += 1
    field = blur(np.minimum(dens, 3), 2.6)
    LEVEL = 0.055

    # Condado por vecino más cercano entre lugares etiquetados "..., X County"
    seeds, seed_ids = [], []
    for _, v in pts:
        for i, (_, name) in enumerate(COUNTIES):
            if v[0].endswith(name):
                seeds.append(v[1])
                seed_ids.append(i + 1)
    # Vice City y Vice Beach pertenecen a Vice-Dale County: sus lugares se usan
    # también como semillas (evita que el vecino más cercano los asigne a Leonard).
    for _, v in pts:
        if v[0].endswith(", Vice City") or v[0].endswith(", Vice Beach"):
            seeds.append(v[1])
            seed_ids.append(1)
    seeds = np.array(seeds)
    seed_ids = np.array(seed_ids)
    cy, cx = np.mgrid[0:rows, 0:cols]
    wx = x0 + (cx + 0.5) * CELL
    wy = y1 - (cy + 0.5) * CELL
    county = np.zeros((rows, cols), dtype=np.uint8)
    flat = np.stack([wx.ravel(), wy.ravel()], 1)
    best = np.full(len(flat), np.inf)
    bid = np.zeros(len(flat), dtype=np.uint8)
    for s, sid in zip(seeds, seed_ids):
        d = (flat[:, 0] - s[0]) ** 2 + (flat[:, 1] - s[1]) ** 2
        m = d < best
        best[m] = d[m]
        bid[m] = sid
    county = bid.reshape(rows, cols)
    # Suavizado por mayoría (3 pasadas) para limpiar fronteras ruidosas
    for _ in range(3):
        votes = np.stack([blur((county == i + 1).astype(float), 3.0) for i in range(5)])
        county = (np.argmax(votes, 0) + 1).astype(np.uint8)

    def to_world_ring(ring, eps):
        far = max(range(len(ring)), key=lambda i: (ring[i][0] - ring[0][0]) ** 2 + (ring[i][1] - ring[0][1]) ** 2)
        ring = rdp(ring[: far + 1], eps)[:-1] + rdp(ring[far:] + [ring[0]], eps)[:-1]
        return [round(v) for c, r in ring for v in (x0 + c * CELL, y1 - r * CELL)]

    tile_frac = np.load(mask_path) if mask_path else None
    if tile_frac is not None:
        assert tile_frac.shape == (rows, cols), tile_frac.shape
        # Costa a partir de las teselas: tierra = más de la mitad de la celda
        m = (tile_frac > 0.5).astype(float)
    else:
        # Cierre morfológico (dilatar + erosionar): une barrios cercanos.
        m = (field > LEVEL).astype(float)
        m = (blur(m, 1.8) > 0.08).astype(float)
        m = (blur(m, 1.8) > 0.92).astype(float)
        m = np.maximum(m, (field > LEVEL).astype(float))
    outside = np.zeros_like(m, dtype=bool)
    q = deque([(0, 0)])
    outside[0, 0] = True
    while q:
        r, c = q.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            rr, cc = r + dr, c + dc
            if 0 <= rr < rows and 0 <= cc < cols and not outside[rr, cc] and m[rr, cc] == 0:
                outside[rr, cc] = True
                q.append((rr, cc))
    # Rellenar solo lagunas interiores pequeñas (< ~350 celdas)
    seen = outside.copy()
    for r0 in range(rows):
        for c0 in range(cols):
            if seen[r0, c0] or m[r0, c0] == 1:
                continue
            comp, q = [], deque([(r0, c0)])
            seen[r0, c0] = True
            while q:
                r, c = q.popleft()
                comp.append((r, c))
                for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    rr, cc = r + dr, c + dc
                    if 0 <= rr < rows and 0 <= cc < cols and not seen[rr, cc] and m[rr, cc] == 0:
                        seen[rr, cc] = True
                        q.append((rr, cc))
            if len(comp) < 350:
                for r, c in comp:
                    m[r, c] = 1.0
    landf = blur(m, 1.0 if tile_frac is not None else 1.3)
    if tile_frac is not None:
        field = landf * LEVEL * 2  # condados recortados a la costa de las teselas
    else:
        field = np.maximum(field, landf * LEVEL * 2)  # coherente para condados y GPS
    land_rings = [r for r in marching_squares(landf, 0.5) if abs(ring_area(r)) > 2]
    land = [to_world_ring(r, 0.45) for r in land_rings]

    county_polys = []
    for i, (cid, name) in enumerate(COUNTIES):
        f = field * blur((county == i + 1).astype(float), 1.2)
        rings = [r for r in marching_squares(f, LEVEL) if abs(ring_area(r)) > 3]
        county_polys.append([to_world_ring(r, 0.5) for r in rings])

    # Rejilla de navegación GPS (más gruesa y permisiva para unir puentes)
    NAV = 2  # 2x2 celdas -> 160 u
    nrows, ncols = rows // NAV, cols // NAV
    navfield = field[: nrows * NAV, : ncols * NAV].reshape(nrows, NAV, ncols, NAV).max(axis=(1, 3))
    navcounty = county[: nrows * NAV, : ncols * NAV][::NAV, ::NAV]
    if tile_frac is not None:
        # GPS: celdas con algo de tierra (puentes y calzadas estrechas incluidos)
        navland = tile_frac[: nrows * NAV, : ncols * NAV].reshape(nrows, NAV, ncols, NAV).max(axis=(1, 3)) > 0.22
        navcounty = county[: nrows * NAV, : ncols * NAV].reshape(nrows, NAV, ncols, NAV)[:, 0, :, 0]
        nav = np.where(navland, navcounty, 0).astype(np.uint8)
    else:
        nav = np.where(navfield > LEVEL * 0.6, navcounty, 0).astype(np.uint8)
    # Mantener solo la componente conectada mayor + islas con lugares
    nav_b64 = base64.b64encode(nav.tobytes()).decode()

    # Ajuste afín juego -> lat/lon real (pares GTADB con referencia real)
    A, B = [], []
    for _, v in pts:
        if isinstance(v[4], list) and len(v[4]) == 2:
            A.append([v[1][0], v[1][1], 1.0])
            B.append(v[4])
    A, B = np.array(A), np.array(B)
    coef, *_ = np.linalg.lstsq(A, B, rcond=None)
    resid = np.abs(A @ coef - B)
    med = np.median(resid, 0)
    keep = (resid[:, 0] < 4 * med[0]) & (resid[:, 1] < 4 * med[1])
    coef, *_ = np.linalg.lstsq(A[keep], B[keep], rcond=None)
    err_km = float(np.median(np.hypot((A[keep] @ coef - B[keep])[:, 0] * 111, (A[keep] @ coef - B[keep])[:, 1] * 100)))

    # Lugares con nombre
    named = []
    for k, v in pts:
        name = (v[0] or "").strip()
        tags = v[6] or []
        fn = fn_tags(tags)
        flags = ""
        if not name or name.startswith("?"):
            label = unnamed_label(fn)
            if not label:
                continue
            # "?, Route 1, Key Lento" -> "Peluquería sin nombre, Route 1, Key Lento"
            name = label + name.lstrip("?").rstrip()
            flags += "n"
        # "demolished"/"closed" en GTADB se refieren al edificio REAL, no al juego: no se usan.
        flags += ("u" if "unconfirmed" in tags else "") + ("e" if "enterable" in tags else "")
        real = (v[3] or "").split(",")[0].strip()
        named.append([k, name, round(v[1][0]), round(v[1][1]), categorize(tags, name), flags, real, " ".join(fn)])
    named.sort(key=lambda r: int(r[0][1:]))

    def lab(lst):
        return [[d["name"], round(d["x"]), round(d["y"])] for d in lst]

    geo = {
        "meta": {
            "source": "GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org",
            "license": "CC BY 4.0 — https://creativecommons.org/licenses/by/4.0/",
            "via": SRC_COMMIT,
            "changes": "Recorte de campos, categorías propias (etiquetas + palabras clave del nombre), nombre provisional para lugares sin nombre con función en el juego; costa (teselas Yanis V18), condados y rejilla GPS derivados (estimación).",
            "landmarks": len(named),
            "pointsUsedForCoast": int(len(XY)),
            "latLonFitMedianErrorKm": round(err_km, 1),
        },
        "bounds": {"minX": -10000, "maxX": 3400, "minY": -8600, "maxY": 9200},
        "counties": [{"id": cid, "name": name, "polys": county_polys[i]} for i, (cid, name) in enumerate(COUNTIES)],
        "land": land,
        "nav": {"cell": CELL * NAV, "x0": x0, "y1": y1, "cols": ncols, "rows": nrows, "data": nav_b64},
        "latLon": [[round(float(c), 10) for c in row] for row in coef.T.tolist()],
        "labels": {"regions": lab(labels["regions"]), "cities": lab(labels["cities"]),
                   "districts": lab(labels["districts"])},
        "landmarks": [r[1:7] + [r[0], r[7]] for r in named],
    }
    js = ("/* Generado por tools/build_leonida_data.py — NO EDITAR A MANO.\n"
          " * Datos: GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org (GTADB.org y colaboradores).\n"
          " * Cambios: recorte/categorización; costa, condados y rejilla GPS derivados (estimación comunitaria).\n"
          " * landmarks: [nombre, x, y, categoría, flags(u=no confirmado,e=accesible,n=sin nombre en GTADB), referencia real, id GTADB, etiquetas de función/personaje]\n */\n"
          "window.LEONIDA_GEO = " + json.dumps(geo, ensure_ascii=False, separators=(",", ":")) + ";\n")
    open(out_path, "w", encoding="utf-8").write(js)
    print("landmarks", len(named), "land rings", len(land), "county rings", [len(p) for p in county_polys],
          "nav", ncols, nrows, "fit err km", round(err_km, 1), "bytes", len(js.encode()))


if __name__ == "__main__":
    main(*sys.argv[1:5])
