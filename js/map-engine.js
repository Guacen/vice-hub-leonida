/*
 * VICE HUB — Motor cartográfico de Leonida (Canvas 2D, alta densidad DPI)
 * ------------------------------------------------------------------------
 * - Coordenadas de juego GTADB: x → este, y → norte (1 unidad ≈ 1 m, aprox.).
 * - Renderizado bajo demanda (solo redibuja cuando algo cambia) para ahorrar batería.
 * - Pan con inercia, pinch-zoom anclado al punto focal, rueda anclada al cursor.
 * - Estilos: táctico, satélite nocturno, radar; capa de niebla de guerra.
 * - GPS: A* (8 vecinos) sobre la rejilla terrestre derivada + suavizado por línea de visión.
 * Sin dependencias externas.
 */
(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  const STYLES = {
    tactical: {
      ocean: ['#070417', '#0b0a2a'], grid: 'rgba(34,211,238,0.07)', land: '#17123a', landEdge: 'rgba(34,211,238,0.55)',
      coastGlow: 'rgba(34,211,238,0.35)', countyAlpha: 0.2, countyEdge: 0.55, label: '#f8fafc', sub: 'rgba(226,232,240,0.7)',
      dot: 0.9, lights: false
    },
    satellite: {
      ocean: ['#03101f', '#06203a'], grid: 'rgba(56,189,248,0.05)', land: '#0f1d17', landEdge: 'rgba(45,212,191,0.4)',
      coastGlow: 'rgba(45,212,191,0.28)', countyAlpha: 0.08, countyEdge: 0.25, label: '#fef3c7', sub: 'rgba(254,243,199,0.65)',
      dot: 0.6, lights: true
    },
    radar: {
      ocean: ['#010806', '#02110c'], grid: 'rgba(52,211,153,0.10)', land: 'rgba(16,185,129,0.06)', landEdge: 'rgba(52,211,153,0.9)',
      coastGlow: 'rgba(52,211,153,0.45)', countyAlpha: 0.0, countyEdge: 0.7, label: '#a7f3d0', sub: 'rgba(167,243,208,0.65)',
      dot: 1, lights: false, radar: true
    }
  };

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
      this.cb = opts.callbacks || {};

      this.b = this.geo.bounds;
      this.w = 300; this.h = 400; this.dpr = 1;
      this.cam = { x: -3300, y: 300, z: 0.05 };
      this.tgt = { x: -3300, y: 300, z: 0.05 };
      this.vel = { x: 0, y: 0 };
      this.style = 'tactical';
      this.fog = false;
      this.filters = { county: 'Todos', category: 'Todos', gtadb: true, query: '' };
      this.discovered = new Set();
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
        const lm = { i, name: r[0], x: r[1], y: r[2], cat: r[3], flags: r[4], real: r[5], gid: r[6], county: null };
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
    get zMax() { return 1.6; }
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
    setStyle(s) { if (STYLES[s]) { this.style = s; this._miniBase = null; this.invalidate(); } }
    setFog(on) { this.fog = !!on; this.invalidate(); }
    setFilters(f) { Object.assign(this.filters, f); this.invalidate(); }
    setDiscovered(set) { this.discovered = new Set(set); this.invalidate(); }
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
      const f = this.filters, q = f.query.trim().toLowerCase();
      return this.data.pois.filter((p) => {
        if (f.county !== 'Todos' && p.county !== f.county) return false;
        if (f.category !== 'Todos' && p.category !== f.category) return false;
        if (q && !(`${p.title} ${p.district} ${p.desc}`.toLowerCase().includes(q))) return false;
        return true;
      });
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
      let pinch = null, drag = null, lastTap = { t: 0, x: 0, y: 0 }, samples = [];

      const local = (e) => {
        const r = cv.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };

      cv.addEventListener('pointerdown', (e) => {
        cv.setPointerCapture(e.pointerId);
        const p = local(e);
        ptrs.set(e.pointerId, p);
        this.vel.x = this.vel.y = 0;
        if (ptrs.size === 1) {
          drag = { sx: p.x, sy: p.y, cx: this.tgt.x, cy: this.tgt.y, moved: 0, t: performance.now() };
          samples = [{ x: p.x, y: p.y, t: performance.now() }];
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
        if (!drag) return;
        const isTap = drag.moved < 8 && e.type === 'pointerup';
        if (isTap) {
          const now = performance.now();
          const dbl = now - lastTap.t < 320 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 30;
          lastTap = { t: dbl ? 0 : now, x: p.x, y: p.y };
          if (dbl) {
            const w = this.screenToWorld(p.x, p.y);
            if (this.cb.onDoubleTap) this.cb.onDoubleTap(w);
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

      // Retícula náutica alineada al mundo (cada 1000 u)
      const step = z > 0.25 ? 250 : 1000;
      const tl = this.screenToWorld(0, 0), br = this.screenToWorld(W, H);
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

      ctx.setTransform(d, 0, 0, d, 0, 0);
      const view = { x0: tl.x - 200, x1: br.x + 200, y0: br.y - 200, y1: tl.y + 200 };

      // Satélite nocturno: luces urbanas a partir de la densidad real de lugares
      if (S.lights) this._drawLights(ctx, view);

      // Capa de lugares GTADB
      const lmHits = this.filters.gtadb ? this._drawLandmarks(ctx, view, S) : [];

      // Radar: anillos y barrido alrededor del jugador
      if (S.radar) this._drawRadar(ctx, now);

      // Ruta GPS
      if (this.route) this._drawRoute(ctx, now);

      // Etiquetas
      this._drawLabels(ctx, S);

      // Niebla de guerra
      if (this.fog) this._drawFog(ctx);

      // Pines curados + jugador
      this.hitPins = lmHits;
      this._drawPins(ctx, now);
      this._drawPlayer(ctx, now);
      this._drawCompass(ctx);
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

    _drawLandmarks(ctx, view, S) {
      const z = this.cam.z, cats = this.data.gtadbCats, hits = [];
      const rad = z < 0.06 ? 1.3 : z < 0.15 ? 2 : z < 0.4 ? 3 : 4;
      const showLabels = z >= 0.32;
      const occupied = [];
      const selLm = this.selected && this.selected.kind === 'lm' ? this.selected.id : -1;
      this._eachVisibleLm(view, (lm) => {
        if (!this._lmVisible(lm)) return;
        const s = this.worldToScreen(lm.x, lm.y);
        if (s.x < -10 || s.y < -10 || s.x > this.w + 10 || s.y > this.h + 10) return;
        const col = S.radar ? '#34d399' : (cats[lm.cat] || cats.otr).color;
        ctx.globalAlpha = lm.flags.includes('d') ? 0.35 : S.dot;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(s.x, s.y, lm.i === selLm ? rad + 3 : rad, 0, TAU); ctx.fill();
        if (lm.i === selLm) { ctx.globalAlpha = 1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
        if (z >= 0.08) hits.push({ x: s.x, y: s.y, r: 14, sel: { kind: 'lm', id: lm.i } });
        if (showLabels) {
          const text = lm.name.split(',')[0];
          ctx.font = '600 10px "Plus Jakarta Sans", system-ui, sans-serif';
          const tw = ctx.measureText(text).width;
          const box = { x: s.x + rad + 3, y: s.y - 6, w: tw, h: 12 };
          if (!occupied.some((o) => box.x < o.x + o.w + 4 && box.x + box.w + 4 > o.x && box.y < o.y + o.h && box.y + box.h > o.y)) {
            occupied.push(box);
            ctx.globalAlpha = 0.92;
            ctx.fillStyle = 'rgba(5,3,16,0.75)'; ctx.fillRect(box.x - 2, box.y - 1, tw + 4, 13);
            ctx.fillStyle = '#e2e8f0'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
            ctx.fillText(text, box.x, s.y);
          }
        }
      });
      ctx.globalAlpha = 1;
      return hits;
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
          if (z >= 0.05) txt(c.sub, s.x, s.y + 14, '700 8.5px "JetBrains Mono", monospace', S.sub);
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
        ctx.fillStyle = 'rgba(167,243,208,0.7)'; ctx.font = '700 9px "JetBrains Mono", monospace';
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

    _drawPins(ctx, now) {
      const pulse = (Math.sin(now * 0.005) + 1) / 2;
      const catColor = {};
      this.data.categories.forEach((c) => { catColor[c.id] = c.color; });
      const sel = this.selected && this.selected.kind === 'poi' ? this.selected.id : null;
      const pins = this.visiblePois();
      // Los pines no seleccionados primero; el seleccionado encima
      pins.sort((a, b) => (a.id === sel) - (b.id === sel));
      for (const p of pins) {
        const s = this.worldToScreen(p.x, p.y);
        if (s.x < -30 || s.y < -30 || s.x > this.w + 30 || s.y > this.h + 30) continue;
        const done = this.discovered.has(p.id), isSel = p.id === sel;
        const col = done ? '#10b981' : catColor[p.category] || '#ec4899';
        ctx.beginPath(); ctx.arc(s.x, s.y, (isSel ? 16 + pulse * 8 : 12), 0, TAU);
        ctx.fillStyle = isSel ? 'rgba(255,255,255,0.22)' : col + '38'; ctx.fill();
        // Pin tipo gota
        const r = isSel ? 11 : 8.5;
        ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, TAU);
        ctx.fillStyle = col; ctx.fill();
        ctx.lineWidth = isSel ? 3 : 2; ctx.strokeStyle = isSel ? '#fff' : '#090514'; ctx.stroke();
        if (done) {
          ctx.strokeStyle = '#090514'; ctx.lineWidth = 2.2; ctx.beginPath();
          ctx.moveTo(s.x - 3.5, s.y); ctx.lineTo(s.x - 1, s.y + 2.8); ctx.lineTo(s.x + 4, s.y - 2.8); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(s.x, s.y, 2.8, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
        }
        this.hitPins.push({ x: s.x, y: s.y, r: 24, sel: { kind: 'poi', id: p.id } });
      }
      // los pines curados tienen prioridad en el toque
      this.hitPins.sort((a, b) => (b.sel.kind === 'poi') - (a.sel.kind === 'poi'));
    }

    _drawPlayer(ctx, now) {
      const s = this.worldToScreen(this.player.x, this.player.y);
      const pulse = (Math.sin(now * 0.004) + 1) / 2;
      ctx.beginPath(); ctx.arc(s.x, s.y, 13 + pulse * 6, 0, TAU); ctx.fillStyle = 'rgba(34,211,238,0.25)'; ctx.fill();
      ctx.beginPath(); ctx.arc(s.x, s.y, 9, 0, TAU); ctx.fillStyle = '#090514'; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#22d3ee'; ctx.stroke();
      ctx.fillStyle = '#22d3ee'; ctx.beginPath();
      ctx.moveTo(s.x, s.y - 5); ctx.lineTo(s.x + 4, s.y + 4); ctx.lineTo(s.x, s.y + 2); ctx.lineTo(s.x - 4, s.y + 4); ctx.closePath(); ctx.fill();
    }

    _drawCompass(ctx) {
      const cx = this.w - 30, cy = this.h - 46;
      ctx.save();
      ctx.strokeStyle = 'rgba(34,211,238,0.5)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, 14, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#ec4899'; ctx.beginPath(); ctx.moveTo(cx, cy - 12); ctx.lineTo(cx + 3.5, cy); ctx.lineTo(cx - 3.5, cy); ctx.closePath(); ctx.fill();
      ctx.font = '700 8px "JetBrains Mono", monospace'; ctx.fillStyle = '#22d3ee'; ctx.textAlign = 'center';
      ctx.fillText('N', cx, cy - 18);
      // Barra de escala
      const km = this.cam.z * 1000;
      const unit = km > 120 ? 1 : km > 25 ? 5 : 10;
      const px = unit * km;
      ctx.fillStyle = 'rgba(226,232,240,0.85)'; ctx.fillRect(this.w - 12 - px, this.h - 20, px, 2);
      ctx.textAlign = 'right'; ctx.fillText('≈ ' + unit + ' km', this.w - 12, this.h - 25);
      ctx.restore();
    }

    _drawMini() {
      if (!this.mctx) return;
      const m = this.mctx, W = this.mini.width, H = this.mini.height;
      const sx = W / (this.b.maxX - this.b.minX), sy = H / (this.b.maxY - this.b.minY);
      if (!this._miniBase) {
        const off = document.createElement('canvas'); off.width = W; off.height = H;
        const o = off.getContext('2d'), S = STYLES[this.style];
        o.fillStyle = S.ocean[0]; o.fillRect(0, 0, W, H);
        o.setTransform(sx, 0, 0, -sy, -this.b.minX * sx, this.b.maxY * sy);
        o.fillStyle = S.radar ? '#052e1f' : '#1d1745'; o.fill(this.landPath);
        for (const cp of this.countyPaths) { o.globalAlpha = 0.45; o.fillStyle = this.countyMeta[cp.id].color; o.fill(cp.path); }
        o.globalAlpha = 1; o.strokeStyle = 'rgba(34,211,238,0.8)'; o.lineWidth = 1.5 / sx; o.stroke(this.landPath);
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

  window.LeonidaMap = LeonidaMap;
})();
