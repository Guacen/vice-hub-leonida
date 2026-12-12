/*
 * VICE HUB — Motor cartográfico de Leonida (Canvas 2D, alta densidad DPI)
 * ------------------------------------------------------------------------
 * - Coordenadas de juego GTADB: x → este, y → norte (1 unidad ≈ 1 m, aprox.).
 * - Renderizado bajo demanda (solo redibuja cuando algo cambia) para ahorrar batería.
 * - Pan con inercia, pinch-zoom anclado al punto focal, rueda anclada al cursor.
 * - Estilos: ilustrado (teselas Yanis V18 · GTADB, CC BY 4.0), táctico, satélite nocturno,
 *   radar; capa de niebla de guerra.
 * - Marcadores con icono por categoría y agrupación (clústeres con anillo de categorías).
 * - GPS: A* (8 vecinos) sobre la rejilla terrestre derivada + suavizado por línea de visión.
 * Sin dependencias externas.
 */
(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const LM_MIN_Z = 0.075; // zoom (≈ condado) desde el que se ven los lugares GTADB sin buscar ni filtrar
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  const STYLES = {
    illustrated: {
      tiles: true, ui: 'light', ocean: ['#349fbc', '#349fbc'], label: '#0f172a', sub: 'rgba(15,23,42,0.7)',
      mini: { ocean: '#349fbc', land: '#cfe3a0', edge: 'rgba(255,255,255,0.9)' }
    },
    tactical: {
      ui: 'dark', ocean: ['#070417', '#0b0a2a'], grid: 'rgba(34,211,238,0.07)', land: '#17123a', landEdge: 'rgba(34,211,238,0.55)',
      coastGlow: 'rgba(34,211,238,0.35)', countyAlpha: 0.2, countyEdge: 0.55, label: '#f8fafc', sub: 'rgba(226,232,240,0.7)',
      lights: false, mini: { ocean: '#070417', land: '#1d1745', edge: 'rgba(34,211,238,0.8)' }
    },
    satellite: {
      ui: 'dark', ocean: ['#03101f', '#06203a'], grid: 'rgba(56,189,248,0.05)', land: '#0f1d17', landEdge: 'rgba(45,212,191,0.4)',
      coastGlow: 'rgba(45,212,191,0.28)', countyAlpha: 0.08, countyEdge: 0.25, label: '#fef3c7', sub: 'rgba(254,243,199,0.65)',
      lights: true, mini: { ocean: '#03101f', land: '#0f1d17', edge: 'rgba(45,212,191,0.6)' }
    },
    radar: {
      ui: 'dark', ocean: ['#010806', '#02110c'], grid: 'rgba(52,211,153,0.10)', land: 'rgba(16,185,129,0.06)', landEdge: 'rgba(52,211,153,0.9)',
      coastGlow: 'rgba(52,211,153,0.45)', countyAlpha: 0.0, countyEdge: 0.7, label: '#a7f3d0', sub: 'rgba(167,243,208,0.65)',
      lights: false, radar: true, mini: { ocean: '#010806', land: '#052e1f', edge: 'rgba(52,211,153,0.8)' }
    }
  };

  // Iconos propios (24×24, relleno evenodd) para marcadores y leyendas
  const GLYPHS = {
    sparkle: 'M12 2.5l2.3 6.4 6.7 2.6-6.7 2.6L12 20.5l-2.3-6.4L3 11.5l6.7-2.6z',
    diamond: 'M7.2 4h9.6l4.2 5.2L12 20.5 3 9.2zM9 9.4l3 6.6 3-6.6z',
    key: 'M7 7.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM11.4 10.6H21v2.8h-1.7V16h-2.6v-2.6h-5.3z',
    flag: 'M5.8 3H8v18H5.8zM9.2 4H19l-2.6 4 2.6 4H9.2z',
    garage: 'M12 2.8L2.5 8.6V21h3.6v-9.2h11.8V21h3.6V8.6zM7.4 13.2h9.2v1.7H7.4zM7.4 16.2h9.2v1.7H7.4zM7.4 19.2h9.2V21H7.4z',
    wrench: 'M12.48 14L7.4 19.08A1.75 1.75 0 0 1 4.92 16.6L10 11.52A5.6 5.6 0 0 1 17.38 3.93L13.94 7.37L16.63 10.06L20.07 6.62A5.6 5.6 0 0 1 12.48 14Z',
    car: 'M4 11.5l1.8-4.9a2 2 0 0 1 1.9-1.3h8.6a2 2 0 0 1 1.9 1.3l1.8 4.9a2 2 0 0 1 1.5 1.9V18h-2v1.5a1 1 0 0 1-1 1h-1.6a1 1 0 0 1-1-1V18H8.1v1.5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V18h-2v-4.6A2 2 0 0 1 4 11.5zm2.4-.3h11.2l-1.2-3.6H7.6zM6.5 13a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm11 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
    target: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm0 2.6a6.4 6.4 0 1 0 0 12.8 6.4 6.4 0 0 0 0-12.8zM12 9.4a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2z',
    plane: 'M21 15.5v-2l-7.5-4.7V4a1.5 1.5 0 0 0-3 0v4.8L3 13.5v2l7.5-2.3v4.6l-2 1.5V21l3.5-1 3.5 1v-1.7l-2-1.5v-4.6z',
    plus: 'M9.8 4h4.4v5.8H20v4.4h-5.8V20H9.8v-5.8H4V9.8h5.8z',
    star: 'M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z',
    food: 'M5.5 3h1.6v5.2h1.1V3h1.6v5.2H11V3h1.6v6.4a2.6 2.6 0 0 1-2 2.5V21H8v-9.1a2.6 2.6 0 0 1-2.5-2.5zM16 3c1.9.6 3.2 2.6 3.2 5.6v4.2h-1.8V21H15V3z',
    cash: 'M13.3 3v1.9c1.9.3 3.3 1.4 3.6 3.3h-2.6c-.2-.8-.9-1.3-2.1-1.3-1.3 0-2 .5-2 1.3 0 .9.9 1.2 2.6 1.6 2.6.6 4.4 1.4 4.4 3.9 0 2-1.5 3.3-3.9 3.6V19h-2.1v-1.7c-2.3-.3-3.8-1.6-4-3.7h2.7c.2 1 1 1.6 2.4 1.6 1.4 0 2.2-.5 2.2-1.4 0-.9-.8-1.2-2.8-1.7-2.4-.5-4.2-1.4-4.2-3.7 0-1.9 1.4-3.2 3.7-3.5V3z',
    bed: 'M3 6h2.4v6.2H11V8.4h6.6a3.4 3.4 0 0 1 3.4 3.4V18h-2.4v-2.4H5.4V18H3zM8 8.2a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z',
    house: 'M12 3.2l9 7.6h-2.6V20h-4.6v-5.6h-3.6V20H5.6v-9.2H3z',
    factory: 'M3 20.5V10.2l5 3V10.2l5 3V10.2l5 3V3.5h3v17zM6 16.5v2h2.5v-2zm5 0v2h2.5v-2zm5 0v2h2.5v-2z',
    pin: 'M12 2.5a6.8 6.8 0 0 1 6.8 6.8c0 4.9-6.8 12.2-6.8 12.2S5.2 14.2 5.2 9.3A6.8 6.8 0 0 1 12 2.5zm0 4.2a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2z',
    check: 'M9.5 16.2L5.3 12l-1.8 1.8 6 6 11-11-1.8-1.8z'
  };
  const GLYPH_PATHS = {};
  const glyphPath = (name) => GLYPH_PATHS[name] || (GLYPH_PATHS[name] = new Path2D(GLYPHS[name] || GLYPHS.pin));

  function decodeB64(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function pathFromRings(rings) {
    const p = new Path2D();
    for (const r of rings) {
      p.moveTo(r[0], r[1]);
      for (let i = 2; i < r.length; i += 2) p.lineTo(r[i], r[i + 1]);
      p.closePath();
    }
    return p;
  }

  // Cola de prioridad binaria mínima para A*
  class Heap {
    constructor() { this.k = []; this.v = []; }
    get size() { return this.k.length; }
    push(key, val) {
      const k = this.k, v = this.v;
      let i = k.length; k.push(key); v.push(val);
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (k[p] <= key) break;
        k[i] = k[p]; v[i] = v[p]; i = p;
      }
      k[i] = key; v[i] = val;
    }
    pop() {
      const k = this.k, v = this.v, top = v[0];
      const lk = k.pop(), lv = v.pop();
      if (k.length) {
        let i = 0; const n = k.length;
        for (;;) {
          let c = 2 * i + 1;
          if (c >= n) break;
          if (c + 1 < n && k[c + 1] < k[c]) c++;
          if (k[c] >= lk) break;
          k[i] = k[c]; v[i] = v[c]; i = c;
        }
        k[i] = lk; v[i] = lv;
      }
      return top;
    }
  }

  class LeonidaMap {
    constructor(opts) {
      this.canvas = opts.canvas;
      this.ctx = this.canvas.getContext('2d');
      this.mini = opts.minimap;
      this.mctx = this.mini ? this.mini.getContext('2d') : null;
      this.geo = opts.geo;
      this.data = opts.data;
      // Lugares GTADB que ya representa un punto curado (mismo id): no se duplica el marcador
      this.anchored = new Set(this.data.pois.map((p) => p.anchor).filter((a) => /^L\d+$/.test(a)));
      this.tiles = opts.tiles || null;
      this.cb = opts.callbacks || {};

      this.b = this.geo.bounds;
      this.w = 300; this.h = 400; this.dpr = 1;
      this.cam = { x: -3300, y: 300, z: 0.05 };
      this.tgt = { x: -3300, y: 300, z: 0.05 };
      this.vel = { x: 0, y: 0 };
      this.style = this.tiles ? 'illustrated' : 'tactical';
      this.fog = false;
      this.labels = true;
      this.filters = { county: 'Todos', category: 'Todos', gtadb: true, lmCat: 'all', query: '' };
      this.discovered = new Set();
      this.visited = new Set();
      this._mk = null; // caché de marcadores filtrados
      this.tileCache = new Map();
      this.frameNo = 0;
      this.selected = null; // { kind, id }
      this.player = { x: -700, y: 120 }; // Downtown, Vice City
      this.route = null; // { pts: [[x,y],...], km, name }
      this.hitPins = [];
      this.dirty = true;
      this.animUntil = 0;
      this.t0 = performance.now();

      this._prepareGeo();
      this._bindInput();
      this._resize();
      this.fitAll(true);
      if (window.ResizeObserver) new ResizeObserver(() => this._resize()).observe(this.canvas.parentElement);
      else window.addEventListener('resize', () => this._resize());
      document.addEventListener('visibilitychange', () => { if (!document.hidden) this.invalidate(); });
      this._loop = this._loop.bind(this);
      requestAnimationFrame(this._loop);
    }

    /* ------------------------- Preparación de datos ------------------------- */
    _prepareGeo() {
      const g = this.geo;
      this.landPath = pathFromRings(g.land);
      this.countyMeta = {};
      this.data.counties.forEach((c) => { this.countyMeta[c.id] = c; });
      this.countyPaths = g.counties.map((c) => ({ id: c.id, path: pathFromRings(c.polys) }));
      const nav = g.nav;
      this.nav = { ...nav, grid: decodeB64(nav.data) };
      this.countyIndex = [null].concat(g.counties.map((c) => c.id));

      // Lugares GTADB + índice espacial por cubetas
      const B = 600;
      this.bucket = B;
      this.lmGrid = new Map();
      this.landmarks = g.landmarks.map((r, i) => {
        const lm = { i, name: r[0], x: r[1], y: r[2], cat: r[3], flags: r[4], real: r[5], gid: r[6], fn: r[7] || '', kw: '', glyph: null, county: null };
        lm.county = this.countyAt(lm.x, lm.y);
        const key = Math.floor(lm.x / B) + ',' + Math.floor(lm.y / B);
        if (!this.lmGrid.has(key)) this.lmGrid.set(key, []);
        this.lmGrid.get(key).push(lm);
        return lm;
      });

      // Etiquetas de condado: centroides publicados en GTADB ("X County")
      this.countyLabels = [];
      g.labels.regions.forEach(([name, x, y]) => {
        const c = this.data.counties.find((k) => k.full === name);
        if (c) this.countyLabels.push({ id: c.id, text: c.full.toUpperCase(), sub: c.sub.toUpperCase(), x, y, color: c.color });
      });
      const countyNames = new Set(this.data.counties.map((c) => c.full));
      this.regionLabels = g.labels.regions.filter((r) => !countyNames.has(r[0]) && r[0] !== 'Leonida');
      this.cityLabels = g.labels.cities;
      this.districtLabels = g.labels.districts.filter((d) => !countyNames.has(d[0]));

      // Estilo visual de cada categoría (color + icono)
      this.poiStyle = {};
      this.data.categories.forEach((c) => { this.poiStyle[c.id] = { color: c.color, glyph: c.glyph || 'pin' }; });
      this.lmStyle = {};
      Object.entries(this.data.gtadbCats).forEach(([k, v]) => { this.lmStyle[k] = { color: v.color, glyph: v.glyph || 'pin' }; });

      // Índice de teselas disponibles (las de océano uniforme no existen)
      if (this.tiles) {
        this.tileBits = {};
        Object.entries(this.tiles.levels).forEach(([z, L]) => {
          this.tileBits[z] = { ...L, bits: decodeB64(L.bits) };
        });
        STYLES.illustrated.ocean = [this.tiles.ocean, this.tiles.ocean];
        STYLES.illustrated.mini.ocean = this.tiles.ocean;
      }
    }

    /* ------------------------------ Utilidades ------------------------------ */
    countyAt(x, y) {
      const n = this.nav;
      const c = Math.floor((x - n.x0) / n.cell), r = Math.floor((n.y1 - y) / n.cell);
      if (c < 0 || r < 0 || c >= n.cols || r >= n.rows) return null;
      return this.countyIndex[n.grid[r * n.cols + c]] || null;
    }
    latLon(x, y) {
      const L = this.geo.latLon; // [[a,b,c],[d,e,f]] → lat = a·x + b·y + c
      return { lat: L[0][0] * x + L[0][1] * y + L[0][2], lon: L[1][0] * x + L[1][1] * y + L[1][2] };
    }
    worldToScreen(x, y) {
      return { x: (x - this.cam.x) * this.cam.z + this.w / 2, y: (this.cam.y - y) * this.cam.z + this.h / 2 };
    }
    screenToWorld(sx, sy) {
      return { x: (sx - this.w / 2) / this.cam.z + this.cam.x, y: this.cam.y - (sy - this.h / 2) / this.cam.z };
    }
    get zMin() { return Math.min(this.w / (this.b.maxX - this.b.minX), this.h / (this.b.maxY - this.b.minY)) * 0.85; }
    /** Zoom máximo: con teselas, no ampliar más de 1,25× la resolución del nivel más detallado
     *  medida en píxeles FÍSICOS (z7 = 4 px/unidad → 1,6 incluso en móviles con DPR 2,5).
     *  Así el mapa no se pixela al acercarse en pantallas de alta densidad. */
    get zMax() {
      const T = this.tiles;
      if (!T) return 1.6;
      const res = T.size0 * Math.pow(2, T.maxZ) / (2 * T.half); // px por unidad de juego
      return Math.min(1.6, Math.max(0.5, 1.25 * res / Math.max(1, this.dpr)));
    }
    invalidate(ms) {
      this.dirty = true;
      if (ms) this.animUntil = Math.max(this.animUntil, performance.now() + ms);
    }
    _clampTarget() {
      this.tgt.z = clamp(this.tgt.z, this.zMin, this.zMax);
      this.tgt.x = clamp(this.tgt.x, this.b.minX, this.b.maxX);
      this.tgt.y = clamp(this.tgt.y, this.b.minY, this.b.maxY);
    }

    /* --------------------------------- API ---------------------------------- */
    setStyle(s) {
      if (!STYLES[s] || (STYLES[s].tiles && !this.tiles)) return;
      this.style = s; this._miniBase = null; this.invalidate();
    }
    get isLight() { return STYLES[this.style].ui === 'light'; }
    setFog(on) { this.fog = !!on; this.invalidate(); }
    setLabels(on) { this.labels = !!on; this.invalidate(); }
    setFilters(f) { Object.assign(this.filters, f); this._mk = null; this.invalidate(); }
    setDiscovered(set) { this.discovered = new Set(set); this._mk = null; this.invalidate(); }
    setVisited(set) { this.visited = new Set(set); this._mk = null; this.invalidate(); }
    select(sel) { this.selected = sel; this.invalidate(); }
    flyTo(x, y, z) {
      this.tgt.x = x; this.tgt.y = y; if (z) this.tgt.z = z;
      this.vel.x = this.vel.y = 0;
      this._clampTarget(); this.invalidate(1200);
    }
    fitAll(instant) {
      const cx = (this.b.minX + this.b.maxX) / 2, cy = (this.b.minY + this.b.maxY) / 2;
      this.tgt = { x: cx, y: cy, z: this.zMin / 0.85 * 0.98 };
      this._clampTarget();
      if (instant) this.cam = { ...this.tgt };
      this.invalidate(1200);
    }
    zoomBy(f, sx, sy) {
      if (sx == null) { sx = this.w / 2; sy = this.h / 2; }
      const before = this.screenToWorld(sx, sy);
      const nz = clamp(this.tgt.z * f, this.zMin, this.zMax);
      // Mantener el punto bajo el cursor fijo (sobre el objetivo)
      const tx = before.x - (sx - this.w / 2) / nz;
      const ty = before.y + (sy - this.h / 2) / nz;
      this.tgt.z = nz; this.tgt.x = tx; this.tgt.y = ty;
      this._clampTarget(); this.invalidate(900);
    }
    setPlayer(x, y) { this.player = { x, y }; this.invalidate(); }

    visiblePois() {
      const f = this.filters, q = norm(f.query.trim());
      return this.data.pois.filter((p) => {
        if (f.county !== 'Todos' && p.county !== f.county) return false;
        if (f.category !== 'Todos' && p.category !== f.category) return false;
        if (q && !norm(`${p.title} ${p.district} ${p.what} ${p.tag || ''} ${(p.aka || []).join(' ')}`).includes(q)) return false;
        return true;
      });
    }

    /** Marcadores visibles con los filtros actuales (secretos + capa GTADB). */
    markers() {
      if (this._mk) return this._mk;
      const f = this.filters, q = norm(f.query.trim());
      const pois = [], lms = [];
      for (const p of this.visiblePois()) {
        const st = this.poiStyle[p.category] || { color: '#ec4899', glyph: 'pin' };
        pois.push({ kind: 'poi', id: p.id, x: p.x, y: p.y, color: st.color, glyph: st.glyph, cat: p.category, name: p.title, done: this.discovered.has(p.id) });
      }
      if (f.gtadb) {
        for (const lm of this.landmarks) {
          if (this.anchored.has(lm.gid) || !this._lmVisible(lm)) continue;
          if (q.length >= 2 && !norm(lm.name + ' ' + lm.real + ' ' + lm.kw).includes(q)) continue;
          const st = this.lmStyle[lm.cat] || this.lmStyle.otr;
          lms.push({ kind: 'lm', id: lm.i, x: lm.x, y: lm.y, color: st.color, glyph: lm.glyph || st.glyph, cat: lm.cat, name: lm.name.split(',')[0], done: this.visited.has(lm.gid), prio: lm.prio || 0 });
        }
      }
      this._mk = { pois, lms, total: pois.length + lms.length, done: pois.filter((m) => m.done).length + lms.filter((m) => m.done).length };
      return this._mk;
    }

    /* ------------------------------ GPS / A* -------------------------------- */
    _nearestLand(c, r) {
      const n = this.nav;
      if (n.grid[r * n.cols + c]) return [c, r];
      for (let rad = 1; rad < 40; rad++) {
        let best = null, bd = Infinity;
        for (let dr = -rad; dr <= rad; dr++) {
          for (let dc = -rad; dc <= rad; dc++) {
            if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue;
            const cc = c + dc, rr = r + dr;
            if (cc < 0 || rr < 0 || cc >= n.cols || rr >= n.rows || !n.grid[rr * n.cols + cc]) continue;
            const d = dc * dc + dr * dr;
            if (d < bd) { bd = d; best = [cc, rr]; }
          }
        }
        if (best) return best;
      }
      return null;
    }
    _cellOf(x, y) {
      const n = this.nav;
      return [clamp(Math.floor((x - n.x0) / n.cell), 0, n.cols - 1), clamp(Math.floor((n.y1 - y) / n.cell), 0, n.rows - 1)];
    }
    _cellCenter(c, r) {
      const n = this.nav;
      return [n.x0 + (c + 0.5) * n.cell, n.y1 - (r + 0.5) * n.cell];
    }
    _los(a, b) { // línea de visión sobre celdas de tierra (Bresenham)
      const n = this.nav;
      let [x0, y0] = a; const [x1, y1] = b;
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        if (!n.grid[y0 * n.cols + x0]) return false;
        if (x0 === x1 && y0 === y1) return true;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }
    computeRoute(from, to) {
      const n = this.nav, cols = n.cols;
      const s = this._nearestLand(...this._cellOf(from.x, from.y));
      const t = this._nearestLand(...this._cellOf(to.x, to.y));
      if (!s || !t) return null;
      const N = cols * n.rows, si = s[1] * cols + s[0], ti = t[1] * cols + t[0];
      const g = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
      const h = (i) => Math.hypot((i % cols) - t[0], ((i / cols) | 0) - t[1]);
      const heap = new Heap();
      g[si] = 0; heap.push(h(si), si);
      const D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
      let found = si === ti;
      while (heap.size && !found) {
        const i = heap.pop();
        if (closed[i]) continue;
        closed[i] = 1;
        if (i === ti) { found = true; break; }
        const c = i % cols, r = (i / cols) | 0;
        for (const [dc, dr, cost] of D) {
          const cc = c + dc, rr = r + dr;
          if (cc < 0 || rr < 0 || cc >= cols || rr >= n.rows) continue;
          const j = rr * cols + cc;
          if (!n.grid[j] || closed[j]) continue;
          if (dc && dr && (!n.grid[r * cols + cc] || !n.grid[rr * cols + c])) continue; // sin cortar esquinas
          const ng = g[i] + cost;
          if (ng < g[j]) { g[j] = ng; prev[j] = i; heap.push(ng + h(j), j); }
        }
      }
      let cells = [];
      if (found) {
        for (let i = ti; i !== -1; i = prev[i]) cells.push([i % cols, (i / cols) | 0]);
        cells.reverse();
      } else {
        cells = [s, t]; // islas desconectadas: tramo directo (barco/helicóptero)
      }
      // Suavizado: string-pulling por línea de visión
      const simple = [cells[0]];
      let anchor = 0;
      for (let k = 2; k < cells.length; k++) {
        if (!this._los(cells[anchor], cells[k])) { simple.push(cells[k - 1]); anchor = k - 1; }
      }
      if (cells.length > 1) simple.push(cells[cells.length - 1]);
      const pts = [[from.x, from.y]].concat(simple.map((c) => this._cellCenter(c[0], c[1])), [[to.x, to.y]]);
      let len = 0;
      for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
      return { pts, km: len / 1000, overWater: !found };
    }
    setRoute(r) { this.route = r; this.invalidate(); }

    /* ------------------------------ Entrada --------------------------------- */
    _bindInput() {
      const cv = this.canvas;
      const ptrs = new Map();
      let pinch = null, drag = null, lastTap = { t: 0, x: 0, y: 0 }, samples = [], pressT = 0;
      // Mantener pulsado (sin mover) = mover tu posición; sin menú contextual del navegador
      cv.addEventListener('contextmenu', (e) => e.preventDefault());

      const local = (e) => {
        const r = cv.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };

      cv.addEventListener('pointerdown', (e) => {
        try { cv.setPointerCapture(e.pointerId); } catch (err) { /* puntero ya liberado: se sigue sin captura */ }
        const p = local(e);
        ptrs.set(e.pointerId, p);
        this.vel.x = this.vel.y = 0;
        clearTimeout(pressT);
        if (ptrs.size === 1) {
          drag = { sx: p.x, sy: p.y, cx: this.tgt.x, cy: this.tgt.y, moved: 0, t: performance.now() };
          samples = [{ x: p.x, y: p.y, t: performance.now() }];
          pressT = setTimeout(() => {
            if (!drag || drag.moved >= 8 || ptrs.size !== 1) return;
            drag.long = true;
            if (this.cb.onLongPress) this.cb.onLongPress(this.screenToWorld(p.x, p.y));
          }, 600);
        } else if (ptrs.size === 2) {
          const [a, b] = [...ptrs.values()];
          const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: this.tgt.z, world: this.screenToWorld(mid.x, mid.y) };
          drag = null;
        }
      });

      cv.addEventListener('pointermove', (e) => {
        const p = local(e);
        if (!ptrs.has(e.pointerId)) {
          if (e.pointerType === 'mouse' && this.cb.onHover) this.cb.onHover(this.screenToWorld(p.x, p.y));
          return;
        }
        ptrs.set(e.pointerId, p);
        if (pinch && ptrs.size >= 2) {
          const [a, b] = [...ptrs.values()];
          const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
          const z = clamp(pinch.z * (d / pinch.d), this.zMin, this.zMax);
          // El punto del mundo bajo el centro del pellizco sigue a los dedos
          this.cam.z = this.tgt.z = z;
          this.cam.x = this.tgt.x = pinch.world.x - (mid.x - this.w / 2) / z;
          this.cam.y = this.tgt.y = pinch.world.y + (mid.y - this.h / 2) / z;
          this._clampTarget();
          this.invalidate();
        } else if (drag) {
          const dx = p.x - drag.sx, dy = p.y - drag.sy;
          drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
          this.cam.x = this.tgt.x = drag.cx - dx / this.tgt.z;
          this.cam.y = this.tgt.y = drag.cy + dy / this.tgt.z;
          this._clampTarget();
          const now = performance.now();
          samples.push({ x: p.x, y: p.y, t: now });
          while (samples.length > 2 && now - samples[0].t > 90) samples.shift();
          if (this.cb.onHover) this.cb.onHover({ x: this.tgt.x, y: this.tgt.y });
          this.invalidate();
        }
      });

      const end = (e) => {
        if (!ptrs.has(e.pointerId)) return;
        const p = local(e);
        ptrs.delete(e.pointerId);
        if (pinch) {
          if (ptrs.size < 2) pinch = null;
          if (ptrs.size === 1) { // continuar arrastre con el dedo restante sin saltos
            const q = [...ptrs.values()][0];
            drag = { sx: q.x, sy: q.y, cx: this.tgt.x, cy: this.tgt.y, moved: 99, t: performance.now() };
            samples = [];
          }
          return;
        }
        clearTimeout(pressT);
        if (!drag) return;
        if (drag.long) { drag = null; return; } // ya se usó como «mantener pulsado»
        const isTap = drag.moved < 8 && e.type === 'pointerup';
        if (isTap) {
          const now = performance.now();
          const dbl = now - lastTap.t < 320 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 30;
          lastTap = { t: dbl ? 0 : now, x: p.x, y: p.y };
          if (dbl) {
            this.zoomBy(2, p.x, p.y); // doble toque = acercar, como en cualquier mapa
          } else {
            this._tap(p.x, p.y);
          }
        } else if (samples.length >= 2) {
          // Inercia: velocidad media de los últimos ~90 ms
          const a = samples[0], b = samples[samples.length - 1], dt = Math.max(16, b.t - a.t);
          this.vel.x = -((b.x - a.x) / dt) * 16 / this.tgt.z;
          this.vel.y = ((b.y - a.y) / dt) * 16 / this.tgt.z;
          this.invalidate(1500);
        }
        drag = null;
      };
      cv.addEventListener('pointerup', end);
      cv.addEventListener('pointercancel', end);
      cv.addEventListener('lostpointercapture', end);

      cv.addEventListener('wheel', (e) => {
        e.preventDefault();
        const p = local(e);
        const f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018));
        this.zoomBy(f, p.x, p.y);
      }, { passive: false });

      // iOS Safari: bloquear gesto nativo de zoom sobre el mapa
      ['gesturestart', 'gesturechange'].forEach((t) => cv.addEventListener(t, (e) => e.preventDefault()));

      cv.tabIndex = 0;
      cv.addEventListener('keydown', (e) => {
        const step = 120 / this.tgt.z;
        const k = e.key;
        if (k === '+' || k === '=') this.zoomBy(1.3);
        else if (k === '-') this.zoomBy(1 / 1.3);
        else if (k === 'ArrowLeft') this.flyTo(this.tgt.x - step, this.tgt.y);
        else if (k === 'ArrowRight') this.flyTo(this.tgt.x + step, this.tgt.y);
        else if (k === 'ArrowUp') this.flyTo(this.tgt.x, this.tgt.y + step);
        else if (k === 'ArrowDown') this.flyTo(this.tgt.x, this.tgt.y - step);
        else return;
        e.preventDefault();
      });

      if (this.mini) {
        this.mini.addEventListener('pointerdown', (e) => {
          const r = this.mini.getBoundingClientRect();
          const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
          this.flyTo(this.b.minX + fx * (this.b.maxX - this.b.minX), this.b.maxY - fy * (this.b.maxY - this.b.minY));
        });
      }
    }

    _tap(sx, sy) {
      let best = null, bd = Infinity;
      for (const h of this.hitPins) {
        const d = Math.hypot(sx - h.x, sy - h.y);
        if (d <= h.r && d < bd) { bd = d; best = h; }
      }
      if (best && best.sel.kind === 'stack') {
        if (best.sel.zoom && this._zoomToGroup(best.sel.items)) return; // grupo de pines: acercar
        if (this.cb.onCluster) this.cb.onCluster(best.sel.items.map((it) => ({ kind: it.kind, id: it.id })));
        return;
      }
      if (best) { if (this.cb.onSelect) this.cb.onSelect(best.sel); return; }
      if (this.cb.onSelect) this.cb.onSelect(null);
    }

    _resize() {
      const r = this.canvas.parentElement.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return; // pestaña oculta
      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      this.w = r.width; this.h = r.height;
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      if (this.mini) {
        const md = Math.min(window.devicePixelRatio || 1, 2);
        this.mini.width = Math.round(96 * md); this.mini.height = Math.round(128 * md);
        this._miniBase = null;
      }
      this._fog = null;
      this._clampTarget();
      this.invalidate();
    }

    /* ------------------------------ Bucle ----------------------------------- */
    _loop(now) {
      requestAnimationFrame(this._loop);
      if (document.hidden || this.w < 2) return;
      const c = this.cam, t = this.tgt;
      // Inercia
      if (Math.abs(this.vel.x) + Math.abs(this.vel.y) > 0.01 / c.z) {
        t.x += this.vel.x; t.y += this.vel.y;
        this.vel.x *= 0.92; this.vel.y *= 0.92;
        this._clampTarget();
        this.dirty = true;
      } else { this.vel.x = this.vel.y = 0; }
      // Interpolación suave hacia el objetivo
      const k = 0.2;
      const dz = t.z - c.z, dx = t.x - c.x, dy = t.y - c.y;
      if (Math.abs(dz) > c.z * 0.0005 || Math.abs(dx) * c.z > 0.2 || Math.abs(dy) * c.z > 0.2) {
        // interpolación logarítmica del zoom para que se sienta uniforme
        c.z = Math.exp(Math.log(c.z) + (Math.log(t.z) - Math.log(c.z)) * k);
        c.x += dx * k; c.y += dy * k;
        this.dirty = true;
      } else if (c.x !== t.x || c.y !== t.y || c.z !== t.z) {
        c.x = t.x; c.y = t.y; c.z = t.z; this.dirty = true;
      }
      const animating = this.route || this.selected || STYLES[this.style].radar || now < this.animUntil;
      if (!this.dirty && !animating) return;
      this.dirty = false;
      this.frameNo++;
      this._draw(now);
      this._drawMini();
      if (this.cb.onFrame) this.cb.onFrame();
    }

    /* ------------------------------ Dibujo ---------------------------------- */
    _worldTransform(ctx) {
      const d = this.dpr, z = this.cam.z;
      ctx.setTransform(d * z, 0, 0, -d * z, d * (this.w / 2 - this.cam.x * z), d * (this.h / 2 + this.cam.y * z));
    }

    _draw(now) {
      const ctx = this.ctx, S = STYLES[this.style], d = this.dpr, z = this.cam.z, W = this.w, H = this.h;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      // Océano
      const og = ctx.createLinearGradient(0, 0, 0, H);
      og.addColorStop(0, S.ocean[0]); og.addColorStop(1, S.ocean[1]);
      ctx.fillStyle = og; ctx.fillRect(0, 0, W, H);
      const tl = this.screenToWorld(0, 0), br = this.screenToWorld(W, H);

      if (S.tiles) {
        // Capa base ilustrada (teselas)
        this._drawTiles(ctx);
      } else {
        // Retícula náutica alineada al mundo (cada 1000 u)
        const step = z > 0.25 ? 250 : 1000;
        ctx.strokeStyle = S.grid; ctx.lineWidth = 1; ctx.beginPath();
        for (let x = Math.ceil(tl.x / step) * step; x < br.x; x += step) { const s = this.worldToScreen(x, 0).x; ctx.moveTo(s | 0, 0); ctx.lineTo(s | 0, H); }
        for (let y = Math.floor(tl.y / step) * step; y > br.y; y -= step) { const s = this.worldToScreen(0, y).y; ctx.moveTo(0, s | 0); ctx.lineTo(W, s | 0); }
        ctx.stroke();

        // Tierra + condados (Path2D en coordenadas de mundo)
        this._worldTransform(ctx);
        ctx.save();
        ctx.shadowColor = S.coastGlow; ctx.shadowBlur = 14 * d;
        ctx.fillStyle = S.land; ctx.fill(this.landPath);
        ctx.restore();
        this._worldTransform(ctx);
        for (const cp of this.countyPaths) {
          const meta = this.countyMeta[cp.id];
          const dim = this.filters.county !== 'Todos' && this.filters.county !== cp.id;
          if (S.countyAlpha > 0) {
            ctx.globalAlpha = dim ? S.countyAlpha * 0.25 : S.countyAlpha * (this.filters.county === cp.id ? 1.8 : 1);
            ctx.fillStyle = meta.color; ctx.fill(cp.path);
          }
          ctx.globalAlpha = dim ? 0.15 : S.countyEdge;
          ctx.strokeStyle = meta.color; ctx.lineWidth = 1.2 / z; ctx.setLineDash([6 / z, 5 / z]);
          ctx.stroke(cp.path);
        }
        ctx.setLineDash([]); ctx.globalAlpha = 1;
        ctx.strokeStyle = S.landEdge; ctx.lineWidth = 1.6 / z; ctx.stroke(this.landPath);
      }

      ctx.setTransform(d, 0, 0, d, 0, 0);
      const view = { x0: tl.x - 200, x1: br.x + 200, y0: br.y - 200, y1: tl.y + 200 };

      // Satélite nocturno: luces urbanas a partir de la densidad real de lugares
      if (S.lights) this._drawLights(ctx, view);

      // Radar: anillos y barrido alrededor del jugador
      if (S.radar) this._drawRadar(ctx, now);

      // Ruta GPS
      if (this.route) this._drawRoute(ctx, now);

      // Etiquetas propias (el estilo ilustrado ya las trae en las teselas)
      if (!S.tiles) this._drawLabels(ctx, S);

      // Niebla de guerra
      if (this.fog) this._drawFog(ctx);

      // Marcadores, clústeres y jugador
      this.hitPins = [];
      this._drawMarkers(ctx, now, S);
      this._drawPlayer(ctx, now);
      this._drawCompass(ctx);
    }

    /* ------------------------------ Teselas --------------------------------- */
    _hasTile(z, x, y) {
      const L = this.tileBits[z];
      if (!L) return false;
      const c = x - L.x0, r = y - L.y0;
      if (c < 0 || r < 0 || c >= L.cols || r >= L.rows) return false;
      const i = r * L.cols + c;
      return (L.bits[i >> 3] >> (7 - (i & 7))) & 1;
    }
    _tile(z, x, y, request) {
      const key = z + '/' + x + '/' + y;
      let e = this.tileCache.get(key);
      if (e) {
        this.tileCache.delete(key); this.tileCache.set(key, e); // LRU
        e.frame = this.frameNo;
        return e;
      }
      if (!request) return null;
      const img = new Image();
      e = { img, ok: false, frame: this.frameNo };
      img.decoding = 'async';
      img.onload = () => { e.ok = true; this.invalidate(); };
      img.onerror = () => { e.err = true; };
      img.src = this.tiles.path + z + '/' + x + '_' + y + '.' + this.tiles.ext;
      this.tileCache.set(key, e);
      if (this.tileCache.size > 700) {
        for (const [k, v] of this.tileCache) {
          if (this.tileCache.size <= 560) break;
          if (v.frame < this.frameNo - 1 && !k.startsWith('0/') && !k.startsWith('1/') && !k.startsWith('2/')) this.tileCache.delete(k);
        }
      }
      return e;
    }
    /** Precarga los niveles bajos (mapa completo, ~110 teselas) para que siempre haya fondo. */
    preloadTiles(maxZ) {
      if (!this.tiles) return;
      for (let z = this.tiles.minZ; z <= Math.min(maxZ, this.tiles.maxZ); z++) {
        const L = this.tileBits[z];
        for (let r = 0; r < L.rows; r++) for (let c = 0; c < L.cols; c++) {
          if (this._hasTile(z, L.x0 + c, L.y0 + r)) this._tile(z, L.x0 + c, L.y0 + r, true);
        }
      }
    }
    _drawTiles(ctx) {
      const T = this.tiles, d = this.dpr, z = this.cam.z, half = T.half;
      // Nivel cuya resolución cubre la densidad de píxeles del dispositivo
      const L = clamp(Math.ceil(Math.log2(z * d * (2 * half) / T.size0) - 0.2), T.minZ, T.maxZ);
      const unit = (2 * half) / (T.size0 * Math.pow(2, L) / T.tile); // unidades de mundo por tesela
      const tl = this.screenToWorld(0, 0), br = this.screenToWorld(this.w, this.h);
      const tx0 = Math.floor((tl.x + half) / unit), tx1 = Math.floor((br.x + half) / unit);
      const ty0 = Math.floor((half - tl.y) / unit), ty1 = Math.floor((half - br.y) / unit);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const sparse = T.sparseFrom || Infinity;
      for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
          const has = this._hasTile(L, tx, ty);
          if (!has && L < sparse) continue; // océano uniforme: ya pintado
          const a = this.worldToScreen(tx * unit - half, half - ty * unit);
          const b = this.worldToScreen((tx + 1) * unit - half, half - (ty + 1) * unit);
          const X0 = Math.round(a.x * d), Y0 = Math.round(a.y * d);
          const DW = Math.round(b.x * d) - X0, DH = Math.round(b.y * d) - Y0;
          if (has) {
            const e = this._tile(L, tx, ty, true);
            if (e.ok) { ctx.drawImage(e.img, X0, Y0, DW, DH); continue; }
          }
          // Mientras carga (o nivel disperso sin tesela propia): recorte ampliado del antecesor
          this._drawAncestor(ctx, L, tx, ty, X0, Y0, DW, DH, !has);
        }
      }
      ctx.restore();
    }
    /** Dibuja el recorte del antecesor más cercano ya cargado. En los niveles dispersos
     *  (≥ sparseFrom) una tesela ausente no es océano: se sube hasta encontrar la madre y,
     *  si `request`, se pide la primera existente para que se vea nítida en cuanto cargue. */
    _drawAncestor(ctx, L, tx, ty, X0, Y0, DW, DH, request) {
      const T = this.tiles, sparse = T.sparseFrom || Infinity;
      let ask = request;
      for (let k = 1; L - k >= T.minZ; k++) {
        const Lk = L - k, f = 1 << k, ax = Math.floor(tx / f), ay = Math.floor(ty / f);
        if (!this._hasTile(Lk, ax, ay)) {
          if (Lk >= sparse) continue; // nivel disperso: seguir subiendo
          return; // océano
        }
        const pe = this._tile(Lk, ax, ay, ask);
        ask = false;
        if (pe && pe.ok) {
          const sz = T.tile / f;
          ctx.drawImage(pe.img, (tx - ax * f) * sz, (ty - ay * f) * sz, sz, sz, X0, Y0, DW, DH);
          return;
        }
      }
    }

    _eachVisibleLm(view, fn) {
      const B = this.bucket;
      for (let bx = Math.floor(view.x0 / B); bx <= Math.floor(view.x1 / B); bx++) {
        for (let by = Math.floor(view.y0 / B); by <= Math.floor(view.y1 / B); by++) {
          const arr = this.lmGrid.get(bx + ',' + by);
          if (arr) for (const lm of arr) fn(lm);
        }
      }
    }

    _lmVisible(lm) {
      const f = this.filters;
      if (f.county !== 'Todos' && lm.county !== f.county) return false;
      if (f.lmCat && f.lmCat !== 'all' && lm.cat !== f.lmCat) return false;
      return true;
    }

    _drawLights(ctx, view) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const z = this.cam.z, r = clamp(110 * z, 1.5, 14);
      this._eachVisibleLm(view, (lm) => {
        const s = this.worldToScreen(lm.x, lm.y);
        ctx.fillStyle = lm.cat === 'nat' ? 'rgba(52,211,153,0.10)' : 'rgba(251,191,36,0.16)';
        ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, TAU); ctx.fill();
      });
      ctx.restore();
    }

    _drawLabels(ctx, S) {
      const z = this.cam.z;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const txt = (t, x, y, font, color) => {
        ctx.font = font;
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(5,3,16,0.85)'; ctx.strokeText(t, x, y);
        ctx.fillStyle = color; ctx.fillText(t, x, y);
      };
      if (z < 0.2) {
        for (const c of this.countyLabels) {
          if (this.filters.county !== 'Todos' && this.filters.county !== c.id) continue;
          const s = this.worldToScreen(c.x, c.y);
          txt(c.text, s.x, s.y, 'italic 900 ' + (z < 0.045 ? 13 : 17) + 'px "Barlow Condensed", "Arial Narrow", sans-serif', c.color);
          if (z >= 0.05) txt(c.sub, s.x, s.y + 15, '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif', S.sub);
        }
      }
      if (z >= 0.06) {
        const list = z < 0.18 ? this.regionLabels : z < 0.32 ? this.cityLabels : this.districtLabels;
        const size = z < 0.18 ? 11 : 12;
        for (const [name, x, y] of list) {
          const s = this.worldToScreen(x, y);
          if (s.x < -80 || s.x > this.w + 80 || s.y < -20 || s.y > this.h + 20) continue;
          txt(name.toUpperCase(), s.x, s.y, '800 ' + size + 'px "Barlow Condensed", "Arial Narrow", sans-serif', S.label);
        }
      }
    }

    _drawRadar(ctx, now) {
      const p = this.worldToScreen(this.player.x, this.player.y);
      const z = this.cam.z;
      ctx.save();
      ctx.strokeStyle = 'rgba(52,211,153,0.35)'; ctx.lineWidth = 1;
      for (const km of [1, 2, 4, 8]) {
        const r = km * 1000 * z;
        if (r < 8 || r > 4000) continue;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.stroke();
        ctx.fillStyle = 'rgba(167,243,208,0.8)'; ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(km + ' km', p.x + r + 4, p.y);
      }
      const a = (now / 1000) * 1.4;
      const R = Math.max(this.w, this.h);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
      g.addColorStop(0, 'rgba(52,211,153,0.28)'); g.addColorStop(1, 'rgba(52,211,153,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.arc(p.x, p.y, R, a - 0.5, a); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    _drawRoute(ctx, now) {
      const pts = this.route.pts.map(([x, y]) => this.worldToScreen(x, y));
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const path = () => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); };
      if (this.isLight) { path(); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 9; ctx.stroke(); }
      path(); ctx.strokeStyle = 'rgba(236,72,153,0.3)'; ctx.lineWidth = 11; ctx.stroke();
      path(); ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 4.5; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -now * 0.035; ctx.stroke();
      ctx.restore();
    }

    _drawFog(ctx) {
      const d = this.dpr;
      if (!this._fog || this._fog.width !== this.canvas.width || this._fog.height !== this.canvas.height) {
        this._fog = document.createElement('canvas');
        this._fog.width = this.canvas.width; this._fog.height = this.canvas.height;
      }
      const f = this._fog.getContext('2d');
      f.setTransform(1, 0, 0, 1, 0, 0);
      f.globalCompositeOperation = 'source-over';
      f.clearRect(0, 0, this._fog.width, this._fog.height);
      f.fillStyle = 'rgba(6,3,18,0.9)'; f.fillRect(0, 0, this._fog.width, this._fog.height);
      f.globalCompositeOperation = 'destination-out';
      const hole = (x, y, rw) => {
        const s = this.worldToScreen(x, y), r = Math.max(18, rw * this.cam.z) * d;
        const g = f.createRadialGradient(s.x * d, s.y * d, r * 0.35, s.x * d, s.y * d, r);
        g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        f.fillStyle = g; f.beginPath(); f.arc(s.x * d, s.y * d, r, 0, TAU); f.fill();
      };
      hole(this.player.x, this.player.y, 1600);
      for (const p of this.data.pois) if (this.discovered.has(p.id)) hole(p.x, p.y, 1100);
      if (this.route) for (const [x, y] of this.route.pts) hole(x, y, 500);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this._fog, 0, 0); ctx.restore();
    }

    /* ---------------------------- Marcadores -------------------------------- */
    _glyph(ctx, name, x, y, size, color) {
      const k = size / 24;
      ctx.save();
      ctx.translate(x - 12 * k, y - 12 * k); ctx.scale(k, k);
      ctx.fillStyle = color; ctx.fill(glyphPath(name), 'evenodd');
      ctx.restore();
    }
    _badgeDone(ctx, x, y) {
      ctx.beginPath(); ctx.arc(x, y, 6.5, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, 5.2, 0, TAU); ctx.fillStyle = '#10b981'; ctx.fill();
      this._glyph(ctx, 'check', x, y, 9, '#ffffff');
    }
    /** Marcador circular: sombra, borde blanco, color de categoría e icono. */
    _dot(ctx, m, s, r, isSel, pulse) {
      if (isSel) {
        ctx.beginPath(); ctx.arc(s.x, s.y, r + 7 + pulse * 6, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
      }
      ctx.beginPath(); ctx.arc(s.x, s.y + 1.6, r + 2.2, 0, TAU); ctx.fillStyle = 'rgba(15,23,42,0.28)'; ctx.fill();
      ctx.beginPath(); ctx.arc(s.x, s.y, r + 2.2, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, TAU); ctx.fillStyle = m.color; ctx.fill();
      if (r >= 8) this._glyph(ctx, m.glyph, s.x, s.y, r * 1.3, '#ffffff');
      if (m.done) this._badgeDone(ctx, s.x + r * 0.8, s.y - r * 0.8);
    }
    /** Pin tipo gota para los secretos de Vice Hub (más visibles que la capa GTADB). */
    /** Silueta de gota blanca del pin, con su sombra en el suelo. */
    _drop(ctx, s, cy, r, shadow) {
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 6 + shadow, 2.6, 0, 0, TAU);
      ctx.fillStyle = 'rgba(15,23,42,0.35)'; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - 1);
      ctx.bezierCurveTo(s.x - 4, cy + r * 0.95, s.x - r - 2.2, cy + r * 0.55, s.x - r - 2.2, cy);
      ctx.arc(s.x, cy, r + 2.2, Math.PI, 0);
      ctx.bezierCurveTo(s.x + r + 2.2, cy + r * 0.55, s.x + 4, cy + r * 0.95, s.x, s.y - 1);
      ctx.closePath();
      ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(15,23,42,0.25)'; ctx.stroke();
    }
    _pin(ctx, m, s, isSel, pulse) {
      const r = isSel ? 16 : 13.5, cy = s.y - r - 9;
      this._drop(ctx, s, cy, r, isSel ? pulse * 5 : 0);
      ctx.beginPath(); ctx.arc(s.x, cy, r, 0, TAU); ctx.fillStyle = m.done ? '#10b981' : m.color; ctx.fill();
      this._glyph(ctx, m.done ? 'check' : m.glyph, s.x, cy, r * 1.25, '#ffffff');
      if (isSel) { ctx.beginPath(); ctx.arc(s.x, cy, r + 5 + pulse * 4, 0, TAU); ctx.strokeStyle = m.color; ctx.lineWidth = 2; ctx.stroke(); }
      return { x: s.x, y: cy, r: r + 10 };
    }
    /** Pin con número: varios puntos de Vice Hub que se solapan con el mapa alejado.
     *  Color de su categoría si todos son de la misma; gris pizarra si se mezclan; verde si están hechos. */
    _groupPin(ctx, g, s) {
      const n = g.items.length, r = 15, cy = s.y - r - 9;
      const one = g.items.every((m) => m.cat === g.items[0].cat);
      const color = g.items.every((m) => m.done) ? '#10b981' : one ? g.items[0].color : '#334155';
      // un segundo disco asoma detrás: «aquí hay varios»
      ctx.beginPath(); ctx.arc(s.x + 6, cy - 5, r + 2.2, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(15,23,42,0.25)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(s.x + 6, cy - 5, r, 0, TAU); ctx.fillStyle = color; ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1;
      this._drop(ctx, s, cy, r, 0);
      ctx.beginPath(); ctx.arc(s.x, cy, r, 0, TAU); ctx.fillStyle = color; ctx.fill();
      ctx.font = `800 ${n > 99 ? 11 : 14}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff';
      ctx.fillText(String(n), s.x, cy + 0.5);
      return { x: s.x, y: cy, r: r + 10 };
    }
    /** Agrupa los puntos curados que se solapan en pantalla a este zoom. Solo depende del zoom
     *  (no del encuadre), así que nada parpadea al arrastrar; se recalcula al cambiar de zoom. */
    _poiGroups(pois, z, isSel) {
      const key = this.selected ? this.selected.kind + ':' + this.selected.id : '';
      const c = this._grp;
      if (c && c.mk === this._mk && c.z === z && c.key === key) return c.groups;
      const SEP = 30 / z; // 30 px entre cabezas de pin
      const gs = pois.filter((m) => !isSel(m)).map((m) => ({ x: m.x, y: m.y, items: [m] }));
      for (let merged = true; merged;) {
        merged = false;
        for (let i = 0; i < gs.length && !merged; i++) {
          for (let j = i + 1; j < gs.length; j++) {
            const a = gs[i], b = gs[j];
            if (Math.hypot(a.x - b.x, a.y - b.y) >= SEP) continue;
            const na = a.items.length, nb = b.items.length;
            a.x = (a.x * na + b.x * nb) / (na + nb); a.y = (a.y * na + b.y * nb) / (na + nb);
            a.items = a.items.concat(b.items);
            gs.splice(j, 1); merged = true; break;
          }
        }
      }
      // El pin del grupo se clava en su punto más céntrico: siempre un lugar real, nunca el mar
      for (const g of gs) {
        let best = g.items[0], bd = Infinity;
        for (const m of g.items) { const d = Math.hypot(m.x - g.x, m.y - g.y); if (d < bd) { bd = d; best = m; } }
        g.x = best.x; g.y = best.y;
      }
      this._grp = { mk: this._mk, z, key, groups: gs };
      return gs;
    }
    /** Acerca el mapa hasta separar un grupo de pines; false si ya no se puede acercar más. */
    _zoomToGroup(items) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const it of items) { x0 = Math.min(x0, it.x); x1 = Math.max(x1, it.x); y0 = Math.min(y0, it.y); y1 = Math.max(y1, it.y); }
      const z = this.cam.z;
      const fit = Math.min(this.w * 0.6 / Math.max(x1 - x0, 1), this.h * 0.45 / Math.max(y1 - y0, 1));
      const zt = Math.min(this.zMax, Math.max(z * 2, fit));
      if (zt < z * 1.15) return false;
      // Los pines se dibujan por encima de su punto: se centra un poco más arriba
      this.flyTo((x0 + x1) / 2, (y0 + y1) / 2 + 20 / zt, zt);
      return true;
    }
    /** Varios lugares en el mismo edificio: un segundo disco asoma detrás del marcador. */
    _stackHint(ctx, s, r) {
      ctx.beginPath(); ctx.arc(s.x + 4, s.y - 4, r + 2.2, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(15,23,42,0.3)'; ctx.stroke();
    }

    _drawMarkers(ctx, now, S) {
      const { pois, lms } = this.markers();
      const z = this.cam.z, W = this.w, H = this.h, f = this.filters;
      const pulse = (Math.sin(now * 0.005) + 1) / 2;
      const sel = this.selected;
      const isSel = (m) => sel && sel.kind === m.kind && sel.id === m.id;
      const light = S.ui === 'light';

      // Capa GTADB con divulgación progresiva (como un mapa de calles): con el mapa alejado solo
      // se ven los puntos de Vice Hub; al acercarse aparecen los lugares sin solaparse, primero los
      // más importantes, y el resto surge al seguir acercando. Si el usuario busca o elige un tipo
      // de lugar, se muestran a cualquier zoom. En esta capa no hay clústeres numerados: menos ruido visual.
      const explicit = norm(f.query.trim()).length >= 2 || (f.lmCat && f.lmCat !== 'all');
      const showLm = explicit || z >= LM_MIN_Z;
      const r = z < 0.2 ? 6.5 : z < 0.45 ? 9 : 11; // radio del marcador
      const D = 2 * (r + 2.2) + (z >= 0.85 ? 3 : z >= 0.45 ? 10 : z >= 0.2 ? 20 : 30); // separación mínima
      const margin = D + 30;
      const m0 = this.screenToWorld(-margin, -margin), m1 = this.screenToWorld(W + margin, H + margin);

      // Rejilla de pantalla: solo acelera la búsqueda de vecinos (la decisión usa distancias exactas,
      // así que no depende del encuadre y los puntos no parpadean al arrastrar el mapa).
      const CELL = 64, grid = new Map();
      const cellKey = (cx, cy) => (cx + 64) * 2048 + (cy + 64);
      const occupy = (o) => {
        const k = cellKey(Math.floor(o.x / CELL), Math.floor(o.y / CELL));
        const c = grid.get(k);
        if (c) c.push(o); else grid.set(k, [o]);
      };
      const nearestConflict = (x, y, rr) => {
        const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
        let best = null, bd = Infinity;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
          const c = grid.get(cellKey(cx + i, cy + j));
          if (!c) continue;
          for (const o of c) {
            const dx = o.x - x, dy = o.y - y, d2 = dx * dx + dy * dy, lim = o.r + rr;
            if (d2 < lim * lim && d2 < bd) { bd = d2; best = o; }
          }
        }
        return best;
      };

      // 1) Los pines de Vice Hub reservan su hueco primero: nunca se ocultan. Si se solapan
      //    (mapa alejado), se agrupan en un pin con número y un toque acerca el mapa.
      const groups = this._poiGroups(pois, z, isSel);
      const selPoi = pois.find(isSel);
      const pinSpots = groups.concat(selPoi ? [selPoi] : []);
      for (const m of pinSpots) {
        const s = this.worldToScreen(m.x, m.y);
        occupy({ x: s.x, y: s.y - 22, r: 19 });
        occupy({ x: s.x, y: s.y - 4, r: 8 });
      }
      // 2) Lugares GTADB por prioridad; si chocan con uno ya colocado se ocultan, salvo que estén
      //    en el mismo edificio (< 15 unidades): entonces se apilan y un toque los lista.
      const placed = [];
      let selItem = null;
      if (showLm) {
        const cand = [];
        for (const m of lms) {
          if (m.x < m0.x || m.x > m1.x || m.y > m0.y || m.y < m1.y) continue;
          if (isSel(m)) { selItem = m; continue; }
          cand.push(m);
        }
        cand.sort((a, b) => b.prio - a.prio || a.id - b.id);
        if (selItem) {
          const s = this.worldToScreen(selItem.x, selItem.y);
          occupy({ x: s.x, y: s.y, r: D / 2 + 3, m: selItem, stack: null });
        }
        for (const m of cand) {
          const s = this.worldToScreen(m.x, m.y);
          const hit = nearestConflict(s.x, s.y, D / 2);
          if (hit) {
            if (hit.stack && Math.hypot(hit.m.x - m.x, hit.m.y - m.y) < 15) hit.stack.push(m);
            continue;
          }
          const o = { x: s.x, y: s.y, r: D / 2, m, s, stack: [] };
          occupy(o);
          placed.push(o);
        }
      }

      // Huecos ocupados por marcadores: los nombres no se dibujan encima de ellos
      const blocks = [];
      const block = (x, y, rad) => { const b = { x: x - rad, y: y - rad, w: rad * 2, h: rad * 2 }; blocks.push(b); return b; };
      const drawn = [];
      for (const o of placed) {
        const s = o.s;
        if (s.x < -r - 8 || s.x > W + r + 8 || s.y < -r - 8 || s.y > H + r + 8) continue;
        if (o.stack.length) this._stackHint(ctx, s, r);
        this._dot(ctx, o.m, s, r, false, pulse);
        drawn.push([o.m, s, block(s.x, s.y, r + 2)]);
        this.hitPins.push({ x: s.x, y: s.y, r: r + 10, sel: o.stack.length ? { kind: 'stack', items: [o.m].concat(o.stack) } : { kind: 'lm', id: o.m.id } });
      }
      for (const m of pinSpots) {
        const s = this.worldToScreen(m.x, m.y);
        block(s.x, s.y - 22, 16);
      }
      if (selItem) { const s = this.worldToScreen(selItem.x, selItem.y); block(s.x, s.y, r + 5); }
      blocks.push({ x: W - 130, y: H - 130, w: 130, h: 130 }); // brújula, escala y créditos
      // Nombres junto a los marcadores: a la derecha o, si no cabe, a la izquierda;
      // se omiten si tapan otro marcador u otro nombre.
      if (this.labels && z >= 0.4) {
        const hits = (b, own) => blocks.some((o) => o !== own && b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y);
        ctx.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        for (const [m, s, own] of drawn) {
          if (s.x < -60 || s.x > W + 60 || s.y < 0 || s.y > H) continue;
          const tw = ctx.measureText(m.name).width;
          let box = null;
          for (const bx of [s.x + r + 5, s.x - r - 5 - tw]) {
            const b = { x: bx - 2, y: s.y - 8, w: tw + 4, h: 16 };
            if (!hits(b, own)) { box = b; break; }
          }
          if (!box) continue;
          blocks.push(box);
          const tx = box.x + 2;
          ctx.textAlign = 'left';
          ctx.lineWidth = 3.5; ctx.strokeStyle = light ? 'rgba(255,255,255,0.95)' : 'rgba(5,3,16,0.9)';
          ctx.strokeText(m.name, tx, s.y);
          ctx.fillStyle = light ? '#0f172a' : '#e2e8f0';
          ctx.fillText(m.name, tx, s.y);
        }
      }
      // Puntos curados (nunca se ocultan; los que se solapan, en un pin con número) y lo seleccionado encima
      for (const g of groups) {
        const s = this.worldToScreen(g.x, g.y);
        if (s.x < -40 || s.y < -10 || s.x > W + 40 || s.y > H + 60) continue;
        if (g.items.length === 1) {
          const m = g.items[0];
          const hit = this._pin(ctx, m, s, false, pulse);
          this.hitPins.push({ ...hit, sel: { kind: 'poi', id: m.id } });
        } else {
          const hit = this._groupPin(ctx, g, s);
          this.hitPins.push({ ...hit, sel: { kind: 'stack', zoom: true, items: g.items.map((m) => ({ kind: 'poi', id: m.id, x: m.x, y: m.y })) } });
        }
      }
      if (selItem) {
        const s = this.worldToScreen(selItem.x, selItem.y);
        this._dot(ctx, selItem, s, Math.max(r, 9) + 3, true, pulse);
        this.hitPins.push({ x: s.x, y: s.y, r: r + 12, sel: { kind: 'lm', id: selItem.id } });
      }
      if (selPoi) {
        const s = this.worldToScreen(selPoi.x, selPoi.y);
        const hit = this._pin(ctx, selPoi, s, true, pulse);
        this.hitPins.push({ ...hit, sel: { kind: 'poi', id: selPoi.id } });
      }
      // Los secretos y lo dibujado encima tienen prioridad en el toque
      this.hitPins.reverse();
    }

    _drawPlayer(ctx, now) {
      const s = this.worldToScreen(this.player.x, this.player.y);
      const pulse = (Math.sin(now * 0.004) + 1) / 2;
      const col = this.isLight ? '#2563eb' : '#22d3ee';
      ctx.beginPath(); ctx.arc(s.x, s.y, 14 + pulse * 7, 0, TAU);
      ctx.fillStyle = this.isLight ? 'rgba(37,99,235,0.22)' : 'rgba(34,211,238,0.25)'; ctx.fill();
      ctx.beginPath(); ctx.arc(s.x, s.y, 10, 0, TAU); ctx.fillStyle = this.isLight ? '#ffffff' : '#090514'; ctx.fill();
      ctx.beginPath(); ctx.arc(s.x, s.y, 7.5, 0, TAU); ctx.fillStyle = col; ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath();
      ctx.moveTo(s.x, s.y - 4.5); ctx.lineTo(s.x + 3.5, s.y + 3.5); ctx.lineTo(s.x, s.y + 1.8); ctx.lineTo(s.x - 3.5, s.y + 3.5); ctx.closePath(); ctx.fill();
    }

    _drawCompass(ctx) {
      const L = this.isLight;
      const cx = this.w - 30, cy = this.h - 78; // por encima de la línea de créditos
      ctx.save();
      if (L) { ctx.beginPath(); ctx.arc(cx, cy, 16, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill(); }
      ctx.strokeStyle = L ? 'rgba(15,23,42,0.35)' : 'rgba(34,211,238,0.5)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, 14, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#ec4899'; ctx.beginPath(); ctx.moveTo(cx, cy - 12); ctx.lineTo(cx + 3.5, cy); ctx.lineTo(cx - 3.5, cy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = L ? '#94a3b8' : 'rgba(148,163,184,0.7)'; ctx.beginPath(); ctx.moveTo(cx, cy + 12); ctx.lineTo(cx + 3.5, cy); ctx.lineTo(cx - 3.5, cy); ctx.closePath(); ctx.fill();
      ctx.font = '800 10px "Plus Jakarta Sans", system-ui, sans-serif'; ctx.fillStyle = L ? '#0f172a' : '#22d3ee'; ctx.textAlign = 'center';
      ctx.fillText('N', cx, cy - 20);
      // Barra de escala
      const km = this.cam.z * 1000; // píxeles por kilómetro
      const units = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
      let unit = units[0];
      for (const u of units) if (u * km <= 110) unit = u;
      const px = unit * km;
      const label = '≈ ' + (unit < 1 ? Math.round(unit * 1000) + ' m' : unit + ' km');
      ctx.lineJoin = 'round';
      ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
      if (L) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(this.w - 14 - px, this.h - 42, px + 4, 6); }
      ctx.fillStyle = L ? '#0f172a' : 'rgba(226,232,240,0.85)'; ctx.fillRect(this.w - 12 - px, this.h - 40, px, 2);
      ctx.textAlign = 'right';
      if (L) { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.strokeText(label, this.w - 12, this.h - 46); }
      ctx.fillText(label, this.w - 12, this.h - 46);
      ctx.restore();
    }

    _drawMini() {
      if (!this.mctx) return;
      const m = this.mctx, W = this.mini.width, H = this.mini.height;
      const sx = W / (this.b.maxX - this.b.minX), sy = H / (this.b.maxY - this.b.minY);
      if (!this._miniBase) {
        const off = document.createElement('canvas'); off.width = W; off.height = H;
        const o = off.getContext('2d'), S = STYLES[this.style], M = S.mini;
        o.fillStyle = M.ocean; o.fillRect(0, 0, W, H);
        o.setTransform(sx, 0, 0, -sy, -this.b.minX * sx, this.b.maxY * sy);
        o.fillStyle = M.land; o.fill(this.landPath);
        for (const cp of this.countyPaths) { o.globalAlpha = S.tiles ? 0.25 : 0.45; o.fillStyle = this.countyMeta[cp.id].color; o.fill(cp.path); }
        o.globalAlpha = 1; o.strokeStyle = M.edge; o.lineWidth = 1.5 / sx; o.stroke(this.landPath);
        this._miniBase = off;
      }
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.drawImage(this._miniBase, 0, 0);
      const X = (x) => (x - this.b.minX) * sx, Y = (y) => (this.b.maxY - y) * sy;
      const vw = this.w / this.cam.z, vh = this.h / this.cam.z;
      m.strokeStyle = '#ec4899'; m.lineWidth = Math.max(1.5, W / 64);
      m.strokeRect(X(this.cam.x - vw / 2), Y(this.cam.y + vh / 2), vw * sx, vh * sy);
      m.fillStyle = '#22d3ee'; m.beginPath(); m.arc(X(this.player.x), Y(this.player.y), Math.max(2.5, W / 36), 0, TAU); m.fill();
      if (this.route) {
        const end = this.route.pts[this.route.pts.length - 1];
        m.fillStyle = '#ec4899'; m.beginPath(); m.arc(X(end[0]), Y(end[1]), Math.max(2.5, W / 40), 0, TAU); m.fill();
      }
    }
  }

  LeonidaMap.GLYPHS = GLYPHS;
  window.LeonidaMap = LeonidaMap;
})();
