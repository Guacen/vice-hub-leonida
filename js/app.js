/*
 * VICE HUB — Lógica de la aplicación
 * Guía independiente y no oficial creada por fans, sin afiliación con
 * Rockstar Games ni Take-Two Interactive.
 */
(function () {
  'use strict';

  const D = window.LEONIDA_DATA;
  const G = window.LEONIDA_GEO;
  const T = window.LEONIDA_TILES || null;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  if (!D || !G || !window.LeonidaMap) {
    document.body.insertAdjacentHTML('afterbegin', '<p class="panel">No se pudieron cargar los datos de Leonida.</p>');
    return;
  }

  const POI = new Map(D.pois.map((p) => [p.id, p]));
  const COUNTY = new Map(D.counties.map((c) => [c.id, c]));
  const CAT = new Map(D.categories.map((c) => [c.id, c]));
  const countyName = (id) => (COUNTY.get(id) || { name: '—' }).name;
  const GLY = window.LeonidaMap.GLYPHS;
  const icon = (glyph, color) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="${color || '#fff'}" fill-rule="evenodd" d="${GLY[glyph] || GLY.pin}"/></svg>`;
  const fmtN = (n) => n.toLocaleString('es-ES');

  /* ============================ Persistencia ============================ */
  const KEY = 'vicehub_v2';
  const LEGACY_KEY = 'vicehub_leonida_canvas_v1';
  const LEGACY_IDS = { 'poi-arma-littlecuba': 'poi-arma-rockridge', 'poi-ev-oceandrive': 'poi-ev-oceanbeach', 'poi-arma-kalaga': 'poi-arma-redshaw' };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* noop */ } }
  };
  const sanitizeIds = (list) => new Set((Array.isArray(list) ? list : [])
    .map((id) => (typeof id === 'string' ? LEGACY_IDS[id] || id : null)).filter((id) => id && POI.has(id)));
  const LM_GIDS = new Set(G.landmarks.map((l) => l[6]));
  const sanitizeGids = (list) => new Set((Array.isArray(list) ? list : []).filter((g) => typeof g === 'string' && LM_GIDS.has(g)));

  const state = {
    tab: 'mapa',
    discovered: new Set(),
    visited: new Set(), // lugares GTADB marcados como descubiertos (id GTADB)
    settings: { style: T ? 'illustrated' : 'tactical', fog: false, gtadb: true, lmCat: 'all', labels: true, minimap: false, hintSeen: false, player: null, splashSeen: false },
    minutes: 150, weather: 'Despejado', live: true,
    mapCounty: 'Todos', mapCat: 'Todos',
    radarFilter: 'Todos', checkQuery: '', checkStatus: 'Todos',
    baseCat: 'vehiculos', compare: [],
    selected: null, routeTarget: null
  };

  function load() {
    const raw = store.get(KEY);
    if (raw) {
      try {
        const o = JSON.parse(raw);
        state.discovered = sanitizeIds(o.discovered);
        state.visited = sanitizeGids(o.visited);
        Object.assign(state.settings, o.settings && typeof o.settings === 'object' ? pickSettings(o.settings) : {});
      } catch (e) { /* datos corruptos: se ignoran */ }
    } else {
      const legacy = store.get(LEGACY_KEY);
      if (legacy) { try { state.discovered = sanitizeIds(JSON.parse(legacy)); save(); } catch (e) { /* noop */ } }
    }
  }
  function pickSettings(s) {
    const out = {};
    if (['tactical', 'satellite', 'radar'].includes(s.style) || (s.style === 'illustrated' && T)) out.style = s.style;
    if (typeof s.fog === 'boolean') out.fog = s.fog;
    ['labels', 'minimap', 'hintSeen'].forEach((k) => { if (typeof s[k] === 'boolean') out[k] = s[k]; });
    if (typeof s.gtadb === 'boolean') out.gtadb = s.gtadb;
    if (typeof s.lmCat === 'string' && (s.lmCat === 'all' || D.gtadbCats[s.lmCat])) out.lmCat = s.lmCat;
    if (typeof s.splashSeen === 'boolean') out.splashSeen = s.splashSeen;
    if (s.player && Number.isFinite(s.player.x) && Number.isFinite(s.player.y)) out.player = { x: +s.player.x, y: +s.player.y };
    return out;
  }
  function save() {
    store.set(KEY, JSON.stringify({ v: 2, discovered: [...state.discovered], visited: [...state.visited], settings: state.settings }));
  }

  /* =============================== Toast ================================ */
  let toastT = 0;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* ================================ Mapa ================================ */
  const map = new window.LeonidaMap({
    canvas: $('map-canvas'), minimap: $('minimap'), geo: G, data: D, tiles: T,
    callbacks: {
      onSelect: (sel) => {
        if (!sel) { closeSheet(); return; }
        openSheet(sel);
        // Si el marcador queda bajo la ficha inferior, desplazar la cámara
        const pl = placeOf(sel), sp = pl && map.worldToScreen(pl.x, pl.y);
        if (sp && sp.y > map.h * 0.42) map.flyTo(pl.x, pl.y - (map.h * 0.2) / map.tgt.z);
      },
      onCluster: (items) => openCluster(items),
      onDoubleTap: (w) => {
        map.setPlayer(w.x, w.y);
        state.settings.player = { x: Math.round(w.x), y: Math.round(w.y) }; save();
        if (state.routeTarget) traceRoute(state.routeTarget, true);
        toast('📍 Posición del jugador actualizada');
      },
      onHover: (w) => updateCoords(w.x, w.y)
    }
  });

  function updateCoords(x, y) {
    const ll = map.latLon(x, y);
    const c = map.countyAt(x, y);
    $('hud-coords').textContent = `x ${Math.round(x)} · y ${Math.round(y)} · ${c ? countyName(c) : 'Mar'}`;
    $('hud-coords').title = `≈ ${ll.lat.toFixed(3)}°N ${Math.abs(ll.lon).toFixed(3)}°W (equivalente Florida real, ajuste afín ±${G.meta.latLonFitMedianErrorKm} km)`;
  }

  function placeOf(sel) {
    if (!sel) return null;
    if (sel.kind === 'poi') {
      const p = POI.get(sel.id);
      return p && { kind: 'poi', id: p.id, name: p.title, x: p.x, y: p.y, ref: p };
    }
    const lm = map.landmarks[sel.id];
    return lm && { kind: 'lm', id: lm.i, name: lm.name.split(',')[0], x: lm.x, y: lm.y, ref: lm };
  }

  function openSheet(sel) {
    const pl = placeOf(sel);
    if (!pl) return;
    state.selected = sel;
    map.select(sel);
    if (!state.settings.hintSeen) { state.settings.hintSeen = true; save(); $('map-hint').hidden = true; }
    $('map-wrap').classList.add('sheet-open');
    const card = $('poi-sheet-card');
    const routed = state.routeTarget && state.routeTarget.kind === sel.kind && state.routeTarget.id === sel.id;
    const gpsBtn = `<button class="btn ${routed ? 'btn-ghost' : 'btn-grad'}" data-action="route" data-kind="${sel.kind}" data-id="${esc(sel.id)}">${routed ? '🧭 Ruta activa' : '🧭 Trazar ruta GPS'}</button>`;
    if (sel.kind === 'poi') {
      const p = pl.ref, done = state.discovered.has(p.id), cat = CAT.get(p.category);
      const verified = p.anchor.startsWith('L');
      card.innerHTML = `
        <div class="row-between">
          <div>
            <div class="tagrow">
              <span class="tag pink">${esc(cat.icon)} ${esc(p.category)}</span>
              <span class="tag cyan">${esc(countyName(p.county))}</span>
              <span class="tag ${verified ? 'ok' : 'warn'}">${verified ? '📍 Lugar GTADB ' + esc(p.anchor) : '≈ Posición aproximada'}</span>
            </div>
            <h3 id="poi-sheet-title" class="display sheet-title">${esc(p.title)}</h3>
            <p class="sheet-meta">${esc(p.district)} · <span class="mono cyan">x ${p.x} · y ${p.y}</span></p>
          </div>
          <button class="mini-x" data-action="close-sheet" aria-label="Cerrar">✕</button>
        </div>
        <p class="sheet-desc">${esc(p.desc)}</p>
        <div class="infobar"><span>⏱ <strong>${esc(p.trigger)}</strong></span><span class="amber">🏆 ${esc(p.reward)}</span></div>
        <p class="claim">⚠ ${esc(p.claim)}. Ancla: ${esc(p.anchorName)}.</p>
        <div class="btn-row">
          ${p.reelId ? `<button class="btn btn-ghost" data-action="open-reel" data-id="${esc(p.reelId)}">▶ Expediente</button>` : ''}
          ${gpsBtn}
          <button class="btn btn-ghost ${done ? 'is-on' : 'cyan'}" data-action="toggle-done" data-id="${esc(p.id)}">${done ? '✓ Descubierto' : 'Marcar descubierto'}</button>
        </div>`;
    } else {
      const lm = pl.ref, cat = D.gtadbCats[lm.cat] || D.gtadbCats.otr;
      const parts = lm.name.split(',').map((s) => s.trim());
      const seen = state.visited.has(lm.gid);
      card.innerHTML = `
        <div class="row-between">
          <div>
            <div class="tagrow">
              <span class="tag cyan">${esc(cat.label)}</span>
              ${lm.county ? `<span class="tag pink">${esc(countyName(lm.county))}</span>` : ''}
              ${lm.flags.includes('u') ? '<span class="tag warn">No confirmado</span>' : '<span class="tag ok">GTADB</span>'}
              ${lm.flags.includes('d') ? '<span class="tag warn">Demolido/cambiado</span>' : ''}
              ${lm.flags.includes('e') ? '<span class="tag ok">Accesible</span>' : ''}
            </div>
            <h3 id="poi-sheet-title" class="display sheet-title">${esc(parts[0])}</h3>
            <p class="sheet-meta">${esc(parts.slice(1).join(' · ') || 'Leonida')} · <span class="mono cyan">x ${lm.x} · y ${lm.y}</span></p>
          </div>
          <button class="mini-x" data-action="close-sheet" aria-label="Cerrar">✕</button>
        </div>
        ${lm.real ? `<p class="sheet-desc">🌎 Inspirado en (mundo real, según GTADB): <strong>${esc(lm.real)}</strong></p>` : ''}
        <p class="fine">Fuente: GTA VI Landmarks Data · ${esc(lm.gid)} · CC BY 4.0 (map.gtadb.org)</p>
        <div class="btn-row">${gpsBtn}<button class="btn btn-ghost ${seen ? 'is-on' : 'cyan'}" data-action="toggle-visited" data-id="${esc(lm.gid)}">${seen ? '✓ Descubierto' : 'Marcar descubierto'}</button></div>`;
    }
    $('poi-sheet').hidden = false;
  }
  function closeSheet() {
    state.selected = null;
    map.select(null);
    $('poi-sheet').hidden = true;
    $('map-wrap').classList.remove('sheet-open');
  }

  // Clúster al zoom máximo: lista para elegir
  function openCluster(items) {
    const rows = items.slice(0, 60).map((sel) => {
      const pl = placeOf(sel);
      if (!pl) return '';
      const st = sel.kind === 'poi' ? CAT.get(pl.ref.category) : (D.gtadbCats[pl.ref.cat] || D.gtadbCats.otr);
      const meta = sel.kind === 'poi' ? `${pl.ref.category} · ${countyName(pl.ref.county)}` : `${st.label} · ${pl.ref.name.split(',').slice(1).join(',').trim() || 'Leonida'}`;
      return `<li><button data-action="goto" data-kind="${sel.kind}" data-id="${esc(sel.id)}"><span class="sw" data-c="${esc(st.color)}">${icon(st.glyph)}</span><span><span class="nm">${esc(pl.name)}</span><span class="meta">${esc(meta)}</span></span></button></li>`;
    }).join('');
    $('cluster-card').innerHTML = `<div class="row-between"><div><span class="kicker cyan">Mismo punto del mapa</span><h3 class="display h2">${items.length} lugares</h3></div><button class="mini-x" data-action="close-modal" aria-label="Cerrar">✕</button></div><ul class="cluster-list">${rows}</ul>`;
    paintSwatches($('cluster-card'));
    openModal('cluster-modal');
  }
  function paintSwatches(root) {
    root.querySelectorAll('.sw[data-c]').forEach((el) => { el.style.background = el.dataset.c; });
  }

  function traceRoute(target, silent) {
    const pl = placeOf(target);
    if (!pl) return;
    const r = map.computeRoute(map.player, { x: pl.x, y: pl.y });
    if (!r) { toast('No se pudo calcular la ruta'); return; }
    state.routeTarget = { kind: target.kind, id: target.id };
    map.setRoute({ pts: r.pts, km: r.km });
    const fmt = (h) => { const s = Math.round(h * 3600); return s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`; };
    $('gps-dest').textContent = pl.name;
    $('gps-stats').textContent = `≈ ${r.km.toFixed(1)} km · 🚗 ${fmt(r.km / 90)} · 🚁 ${fmt(r.km / 200)}${r.overWater ? ' · tramo por mar' : ''}`;
    $('gps-card').hidden = false;
    if (state.selected) openSheet(state.selected);
    if (!silent) toast(`🧭 Ruta GPS trazada (${r.km.toFixed(1)} km)`);
  }
  function clearRoute() {
    state.routeTarget = null;
    map.setRoute(null);
    $('gps-card').hidden = true;
    if (state.selected) openSheet(state.selected);
  }

  function jumpTo(sel, zoom, route) {
    switchTab('mapa');
    const pl = placeOf(sel);
    if (!pl) return;
    if (sel.kind === 'poi') {
      // Asegurar que el pin es visible con los filtros actuales
      const p = pl.ref;
      if ((state.mapCounty !== 'Todos' && state.mapCounty !== p.county) || (state.mapCat !== 'Todos' && state.mapCat !== p.category)) {
        state.mapCounty = 'Todos'; state.mapCat = 'Todos'; applyMapFilters();
      }
    }
    requestAnimationFrame(() => {
      const z = zoom || 0.45;
      // Desplazar la cámara para que el punto quede por encima de la ficha inferior
      map.flyTo(pl.x, pl.y - (map.h * 0.2) / z, z);
      if (route) traceRoute(sel, true);
      openSheet(sel);
    });
  }

  /* ---------------------------- Barras de filtros ---------------------------- */
  function buildMapBars() {
    $('county-bar').innerHTML = [`<button class="chip" data-action="county" data-county="Todos">Toda Leonida</button>`]
      .concat(D.counties.map((c) => `<button class="chip" data-action="county" data-county="${c.id}"><span class="sw" data-c="${c.color}"></span>${esc(c.name)}</button>`)).join('');
    $('cat-bar').innerHTML = [`<button class="chip" data-action="cat" data-cat="Todos">Todos <span class="n">${D.pois.length}</span></button>`]
      .concat(D.categories.map((c) => `<button class="chip" data-action="cat" data-cat="${c.id}"><span class="ico sw" data-c="${c.color}">${icon(c.glyph)}</span>${esc(c.id)} <span class="n">${D.pois.filter((p) => p.category === c.id).length}</span></button>`)).join('');
    const counts = {};
    map.landmarks.forEach((l) => { counts[l.cat] = (counts[l.cat] || 0) + 1; });
    $('lm-bar').innerHTML = [`<button class="chip" data-action="lm-cat" data-cat="all">Todas <span class="n">${fmtN(map.landmarks.length)}</span></button>`]
      .concat(Object.entries(D.gtadbCats).filter(([k]) => counts[k]).sort((a, b) => counts[b[0]] - counts[a[0]])
        .map(([k, v]) => `<button class="chip" data-action="lm-cat" data-cat="${k}"><span class="ico sw" data-c="${v.color}">${icon(v.glyph)}</span>${esc(v.label)} <span class="n">${counts[k]}</span></button>`)).join('');
    $('gtadb-kicker').textContent = `Lugares GTADB (${fmtN(map.landmarks.length)})`;
    // Los colores de muestra usan style inline: se aplican vía CSSOM para respetar la CSP
    paintSwatches($('filter-modal'));
  }
  function setPressed(id, on) { const el = $(id); el.classList.toggle('is-on', on); el.setAttribute('aria-pressed', String(on)); }
  function applyMapFilters() {
    document.querySelectorAll('[data-action="county"]').forEach((b) => b.classList.toggle('is-on', b.dataset.county === state.mapCounty));
    document.querySelectorAll('[data-action="cat"]').forEach((b) => b.classList.toggle('is-on', b.dataset.cat === state.mapCat));
    document.querySelectorAll('[data-action="lm-cat"]').forEach((b) => b.classList.toggle('is-on', b.dataset.cat === state.settings.lmCat));
    $('btn-gtadb').setAttribute('aria-checked', String(state.settings.gtadb));
    $('lm-bar').classList.toggle('is-off', !state.settings.gtadb);
    map.setFilters({ county: state.mapCounty, category: state.mapCat, gtadb: state.settings.gtadb, lmCat: state.settings.lmCat });
    const custom = state.mapCounty !== 'Todos' || state.mapCat !== 'Todos' || !state.settings.gtadb || state.settings.lmCat !== 'all';
    $('filter-badge').hidden = !custom;
    updateProgress();
  }
  function updateProgress() {
    const m = map.markers();
    $('progress-text').textContent = `${fmtN(m.done)} de ${fmtN(m.total)} descubrimientos`;
  }
  function setSegment(selector, attr, value) {
    document.querySelectorAll(selector).forEach((b) => {
      const on = b.dataset[attr] === value;
      b.classList.toggle('is-on', on);
      if (b.hasAttribute('aria-checked')) b.setAttribute('aria-checked', String(on));
    });
  }
  function applyMapStyle() {
    setSegment('[data-action="map-style"]', 'style', state.settings.style);
    map.setStyle(state.settings.style);
    setPressed('btn-fog', state.settings.fog);
    map.setFog(state.settings.fog);
    $('btn-labels').setAttribute('aria-pressed', String(state.settings.labels));
    map.setLabels(state.settings.labels);
    setPressed('btn-minimap', state.settings.minimap);
    $('minimap').hidden = !state.settings.minimap;
    $('map-info-label').textContent = state.settings.style === 'illustrated' ? 'Yanis V18 · GTADB' : state.settings.style === 'radar' ? 'Radar · GTADB' : state.settings.style === 'satellite' ? 'Noche · GTADB' : 'Táctico · GTADB';
  }

  /* ------------------------------- Búsqueda ------------------------------- */
  const searchIndex = [];
  D.pois.forEach((p) => searchIndex.push({ sel: { kind: 'poi', id: p.id }, name: p.title, meta: `${p.category} · ${countyName(p.county)}`, color: CAT.get(p.category).color, glyph: CAT.get(p.category).glyph, hay: norm(`${p.title} ${p.district} ${p.desc} ${p.category}`), boost: 2 }));
  map.landmarks.forEach((lm) => searchIndex.push({ sel: { kind: 'lm', id: lm.i }, name: lm.name.split(',')[0], meta: `${(D.gtadbCats[lm.cat] || D.gtadbCats.otr).label} · ${lm.name.split(',').slice(1).join(',').trim() || 'Leonida'}`, color: (D.gtadbCats[lm.cat] || D.gtadbCats.otr).color, glyph: (D.gtadbCats[lm.cat] || D.gtadbCats.otr).glyph, hay: norm(`${lm.name} ${lm.real}`), boost: lm.flags.includes('u') ? 0 : 1 }));
  const areaIndex = G.labels.districts.concat(G.labels.cities, G.labels.regions).filter((v, i, a) => a.findIndex((w) => w[0] === v[0]) === i)
    .map(([name, x, y]) => ({ area: true, name, x, y, hay: norm(name) }));

  let searchT = 0;
  function runSearch(q) {
    const list = $('search-results');
    const nq = norm(q.trim());
    map.setFilters({ query: q });
    updateProgress();
    $('btn-search-clear').hidden = !q;
    if (nq.length < 2) { list.hidden = true; list.innerHTML = ''; return; }
    const terms = nq.split(/\s+/);
    const score = (it) => {
      if (!terms.every((t) => it.hay.includes(t))) return -1;
      return (it.hay.startsWith(terms[0]) ? 3 : 0) + (it.boost || 0) + (norm(it.name).includes(nq) ? 2 : 0);
    };
    const areas = areaIndex.filter((a) => a.hay.includes(nq)).slice(0, 3);
    const hits = searchIndex.map((it) => [score(it), it]).filter((s) => s[0] >= 0).sort((a, b) => b[0] - a[0]).slice(0, 25).map((s) => s[1]);
    if (!areas.length && !hits.length) { list.innerHTML = '<li class="no-res">Sin resultados</li>'; list.hidden = false; return; }
    list.innerHTML = areas.map((a) => `<li><button data-action="goto-area" data-x="${a.x}" data-y="${a.y}" role="option"><span class="sw" data-c="#0f172a">${icon('pin')}</span><span><span class="nm">${esc(a.name)}</span><span class="meta">Zona · centroide GTADB</span></span></button></li>`).join('')
      + hits.map((h) => `<li><button data-action="goto" data-kind="${h.sel.kind}" data-id="${esc(h.sel.id)}" role="option"><span class="sw" data-c="${esc(h.color)}">${icon(h.glyph)}</span><span><span class="nm">${esc(h.name)}</span><span class="meta">${esc(h.meta)}</span></span></button></li>`).join('');
    paintSwatches(list);
    list.hidden = false;
  }

  /* ============================ Reloj y clima ============================ */
  function clock(m) {
    m = ((Math.floor(m) % 1440) + 1440) % 1440;
    const h = Math.floor(m / 60), mm = m % 60, hh = String(h).padStart(2, '0'), ms = String(mm).padStart(2, '0');
    return { t24: `${hh}:${ms}`, t12: `${String(((h + 11) % 12) + 1).padStart(2, '0')}:${ms} ${h >= 12 ? 'PM' : 'AM'}`, dec: h + mm / 60 };
  }
  function reelActive(r) {
    const { dec } = clock(state.minutes);
    return dec >= r.startH && dec < r.endH && (r.reqWeather === 'Cualquiera' || r.reqWeather === state.weather);
  }
  function renderClock() {
    const c = clock(state.minutes), active = D.reels.filter(reelActive);
    $('hud-clock').textContent = c.t24;
    $('hud-weather-emoji').textContent = state.weather === 'Niebla' ? '🌫️' : state.weather === 'Tormenta' ? '⛈️' : (c.dec >= 20 || c.dec < 6 ? '🌙' : '☀️');
    $('hud-active').textContent = `${active.length} activo${active.length === 1 ? '' : 's'}`;
    $('map-clock').textContent = c.t24;
    $('map-weather-emoji').textContent = $('hud-weather-emoji').textContent;
    $('map-active').textContent = $('hud-active').textContent;
    $('clock-detail').textContent = `${c.t12} · ${state.weather}`;
    if (document.activeElement !== $('time-slider')) $('time-slider').value = Math.floor(state.minutes) % 1440;
    const el = $('active-list');
    const sig = active.map((r) => r.id).join();
    if (el.dataset.sig === sig) return;
    el.dataset.sig = sig;
    el.innerHTML = active.length
      ? `<span class="txt"><strong class="pink">● ${active.length} activo${active.length === 1 ? '' : 's'}:</strong> ${active.map((r) => esc(r.title)).join(' · ')}</span><button class="pill pill-green" data-action="radar-active">Ver</button>`
      : '<span class="txt muted">Ningún secreto activo ahora. Prueba las 02:30 con cielo despejado.</span>';
    if (state.tab === 'radar') renderRadar();
  }

  /* ============================ Radar viral ============================ */
  const ART = {
    dexter: '<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice"><rect width="240" height="340" fill="#140824"/><rect x="34" y="70" width="172" height="190" rx="8" fill="#2b081b" stroke="#ec4899" stroke-width="2.5"/><g stroke="#090514" stroke-width="5"><line x1="38" y1="98" x2="202" y2="98"/><line x1="38" y1="124" x2="202" y2="124"/><line x1="38" y1="150" x2="202" y2="150"/><line x1="38" y1="176" x2="202" y2="176"/><line x1="38" y1="202" x2="202" y2="202"/></g><rect x="84" y="148" width="72" height="14" rx="2" fill="#ec4899"/></svg>',
    silenthill: '<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice"><rect width="240" height="340" fill="#0d171f"/><circle cx="120" cy="155" r="95" fill="#2c3e44" opacity=".55"/><path d="M25,310 L90,115 L150,115 L215,310" stroke="#5b757d" stroke-width="3.5" fill="none"/><circle cx="120" cy="126" r="12" fill="#06090c"/><path d="M100,205 L106,142 L134,142 L140,205 Z" fill="#06090c"/></svg>',
    garage: '<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice"><rect width="240" height="340" fill="#120b24"/><rect x="40" y="76" width="160" height="6" rx="3" fill="#22d3ee"/><polygon points="48,82 192,82 228,280 12,280" fill="#22d3ee" opacity=".1"/><path d="M36,225 L58,180 L102,164 L156,166 L198,198 L206,232 L32,232 Z" fill="#8b5cf6" stroke="#ec4899" stroke-width="2.5"/><circle cx="72" cy="232" r="18" fill="#090514" stroke="#22d3ee" stroke-width="3"/><circle cx="168" cy="232" r="18" fill="#090514" stroke="#22d3ee" stroke-width="3"/></svg>',
    bigfoot: '<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice"><rect width="240" height="340" fill="#06261d"/><path d="M145,45 L125,115 L145,115 L120,185" stroke="#22d3ee" stroke-width="2.5" fill="none"/><circle cx="118" cy="132" r="16" fill="#05090c"/><path d="M84,265 L92,152 L144,152 L154,265 Z" fill="#05090c"/><circle cx="112" cy="130" r="2.5" fill="#f59e0b"/><circle cx="124" cy="130" r="2.5" fill="#f59e0b"/></svg>',
    liberty: '<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice"><rect width="240" height="340" fill="#160f2e"/><rect x="115" y="135" width="10" height="195" fill="#241b36"/><rect x="30" y="96" width="180" height="58" rx="8" fill="#0a5c44" stroke="#f8fafc" stroke-width="2.5"/><text x="120" y="122" text-anchor="middle" fill="#fff" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="900" font-size="20">LIBERTY CITY</text><text x="120" y="141" text-anchor="middle" fill="#fde047" font-family="monospace" font-size="10">NORTH · ??? MI</text></svg>',
    ufo: '<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice"><rect width="240" height="340" fill="#061224"/><circle cx="120" cy="165" r="72" fill="#0e7490" opacity=".3"/><ellipse cx="120" cy="165" rx="54" ry="22" fill="#083344" stroke="#22d3ee" stroke-width="2.5"/><circle cx="120" cy="165" r="14" fill="#22d3ee" opacity=".7"/></svg>'
  };

  function buildRadarFilters() {
    const used = new Set(D.reels.map((r) => r.county));
    $('radar-filters').innerHTML = [`<button class="chip" data-action="radar-filter" data-f="Activos"><span class="dot-live" aria-hidden="true"></span> Activos ahora</button>`,
      `<button class="chip" data-action="radar-filter" data-f="Todos">Todos (${D.reels.length})</button>`]
      .concat(D.counties.filter((c) => used.has(c.id)).map((c) => `<button class="chip" data-action="radar-filter" data-f="${c.id}">${esc(c.name)}</button>`)).join('');
  }
  function renderRadar() {
    document.querySelectorAll('[data-action="radar-filter"]').forEach((b) => b.classList.toggle('is-on', b.dataset.f === state.radarFilter));
    let items = D.reels;
    if (state.radarFilter === 'Activos') items = items.filter(reelActive);
    else if (state.radarFilter !== 'Todos') items = items.filter((r) => r.county === state.radarFilter);
    const grid = $('radar-grid');
    if (!items.length) { grid.innerHTML = '<div class="panel muted small">No hay secretos activos con esta hora y clima. Ajusta el simulador ☀️ de la cabecera.</div>'; return; }
    grid.innerHTML = items.map((r) => {
      const act = reelActive(r), done = state.discovered.has(r.poiId);
      return `<button class="reel ${act ? 'is-active' : ''}" data-action="open-reel" data-id="${r.id}" aria-label="${esc(r.title)}">
        <span class="reel-art" aria-hidden="true">${ART[r.art] || ART.ufo}</span>
        <span class="reel-top"><span class="reel-badges">${act ? '<span class="tag ok">● Activo</span>' : ''}${done ? '<span class="tag pink">✓ Hecho</span>' : ''}</span><span class="reel-play" aria-hidden="true">▶</span></span>
        <span class="reel-bottom"><span class="reel-title">${esc(r.shortTitle)}</span><span class="reel-meta"><span class="amber">${esc(countyName(r.county))}</span><span>${esc(r.windowLabel.split(' · ')[0])}</span></span></span>
      </button>`;
    }).join('');
  }
  function openReel(id) {
    const r = D.reels.find((x) => x.id === id);
    if (!r) return;
    const p = POI.get(r.poiId), done = state.discovered.has(r.poiId);
    $('reel-card').innerHTML = `
      <div class="reel-hero">
        <span class="reel-art" aria-hidden="true">${ART[r.art] || ART.ufo}</span>
        <div class="over top"><span class="tag pink">${esc(countyName(r.county))}</span><button class="mini-x" data-action="close-modal" aria-label="Cerrar">✕</button></div>
        <div class="over bot"><span class="kicker cyan">Expediente viral</span><h3 class="display h2">${esc(r.title)}</h3></div>
      </div>
      <div class="modal-body">
        <div class="infobar"><span class="muted">Ventana y clima</span><strong>${esc(r.windowLabel)}</strong></div>
        <p class="sheet-desc">${esc(r.summary)}</p>
        <ol class="steps">${r.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
        <p class="claim">⚠ ${esc(p.claim)}. Ubicación anclada a: ${esc(p.anchorName)}.</p>
        <div class="btn-row">
          <button class="btn btn-grad" data-action="goto" data-kind="poi" data-id="${esc(r.poiId)}" data-route="1">🧭 Ver en mapa + GPS</button>
          <button class="btn btn-ghost ${done ? 'is-on' : 'cyan'}" data-action="toggle-done" data-id="${esc(r.poiId)}" data-reel="${esc(r.id)}">${done ? '✓ Descubierto' : 'Marcar descubierto'}</button>
        </div>
      </div>`;
    $('reel-card').setAttribute('aria-label', r.title);
    openModal('reel-modal');
  }

  /* ============================== Checklist ============================== */
  function renderChecklist() {
    const total = D.pois.length, done = [...state.discovered].length, pct = Math.round((done / total) * 100);
    $('hud-pct').textContent = `${pct}%`;
    $('ring-pct').textContent = `${pct}%`;
    $('ring-count').textContent = `${done}/${total}`;
    $('ring-stroke').style.strokeDashoffset = (201.06 - (pct / 100) * 201.06).toFixed(2);
    let rank = 'Turista en Vice Beach', sub = `Descubre ${Math.max(0, 8 - done)} ubicaciones más para ascender a Explorador nocturno.`;
    if (pct === 100) { rank = 'Leyenda de Leonida'; sub = '¡100% de los 5 condados completado!'; }
    else if (done >= 16) { rank = 'Rey de Vice City'; sub = `Te faltan ${total - done} para Leyenda de Leonida.`; }
    else if (done >= 8) { rank = 'Explorador nocturno'; sub = `Completa ${16 - done} más para Rey de Vice City.`; }
    $('rank-title').textContent = rank;
    $('rank-sub').textContent = sub;

    $('cat-bars').innerHTML = D.categories.map((c) => {
      const items = D.pois.filter((p) => p.category === c.id), cd = items.filter((p) => state.discovered.has(p.id)).length;
      return `<div class="bar"><div class="bar-head"><b>${esc(c.icon)} ${esc(c.id)}</b><span class="muted">${cd}/${items.length}</span></div><div class="bar-track"><div class="bar-fill" data-w="${items.length ? Math.round((cd / items.length) * 100) : 0}" data-c="${c.color}"></div></div></div>`;
    }).join('');

    const q = norm(state.checkQuery.trim());
    const list = D.pois.filter((p) => {
      const isDone = state.discovered.has(p.id);
      if (state.checkStatus === 'Pendientes' && isDone) return false;
      if (state.checkStatus === 'Completados' && !isDone) return false;
      return !q || norm(`${p.title} ${countyName(p.county)} ${p.reward} ${p.category}`).includes(q);
    });
    $('check-list').innerHTML = list.length ? list.map((p) => {
      const isDone = state.discovered.has(p.id);
      return `<li class="check-item ${isDone ? 'done' : ''}">
        <button class="check-toggle" data-action="toggle-done" data-id="${p.id}" role="checkbox" aria-checked="${isDone}">
          <span class="box" aria-hidden="true">${isDone ? '✓' : ''}</span>
          <span><span class="check-title">${esc(p.title)}</span><span class="check-meta">${esc(countyName(p.county))} · ${esc(p.category)} · <span>${esc(p.reward)}</span></span></span>
        </button>
        <button class="go-btn" data-action="goto" data-kind="poi" data-id="${p.id}" data-route="1" aria-label="Ver ${esc(p.title)} en el mapa">🧭</button>
      </li>`;
    }).join('') : '<li class="panel muted small">Nada que mostrar con este filtro.</li>';
    paintBars($('cat-bars'));
  }
  function paintBars(root) {
    root.querySelectorAll('[data-w]').forEach((b) => { b.style.width = b.dataset.w + '%'; if (b.dataset.c) b.style.background = b.dataset.c; });
  }
  function toggleDone(id) {
    if (!POI.has(id)) return;
    if (state.discovered.has(id)) { state.discovered.delete(id); toast('Marcado como pendiente'); }
    else { state.discovered.add(id); toast('✓ Descubierto · progreso actualizado'); }
    save(); syncAll();
  }
  function exportJson() {
    const payload = { app: 'Vice Hub — Guía independiente de GTA VI', format: 'vicehub-progress', v: 2, exportedAt: new Date().toISOString(), discoveredIds: [...state.discovered], visitedGtadbIds: [...state.visited] };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = `vicehub-leonida-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Archivo JSON exportado');
  }
  function importJson(file) {
    if (!file) return;
    if (file.size > 512 * 1024) { toast('Archivo demasiado grande'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const list = Array.isArray(parsed) ? parsed : parsed && parsed.discoveredIds;
        if (!Array.isArray(list)) throw new Error('formato');
        state.discovered = sanitizeIds(list);
        if (parsed && Array.isArray(parsed.visitedGtadbIds)) state.visited = sanitizeGids(parsed.visitedGtadbIds);
        save(); syncAll();
        toast(`Progreso importado (${state.discovered.size}/${D.pois.length})`);
      } catch (e) { toast('JSON no válido'); }
    };
    reader.readAsText(file);
  }

  /* ============================ Base de datos ============================ */
  function renderBase() {
    setSegment('[data-action="base-cat"]', 'cat', state.baseCat);
    $('compare-count').textContent = state.compare.length;
    $('base-grid').innerHTML = (D.catalog[state.baseCat] || []).map((it) => {
      const sel = state.compare.includes(it.id);
      return `<article class="db-card ${sel ? 'is-sel' : ''}">
        <div class="row-between"><div><span class="kicker cyan">${esc(it.subtitle)}</span><h3 class="db-name">${esc(it.name)}</h3></div><span class="price">${esc(it.price)}</span></div>
        <p class="fine">📍 ${esc(it.spawn)}</p>
        ${it.stats.map(([l, v]) => `<div class="stat-row"><div class="stat-head"><span>${esc(l)}</span><b>${v}</b></div><div class="bar-track"><div class="bar-fill" data-w="${v}"></div></div></div>`).join('')}
        <div class="btn-row">
          <button class="btn btn-ghost" data-action="goto" data-kind="poi" data-id="${esc(it.poiId)}" data-route="1">🧭 Ver en mapa</button>
          <button class="btn ${sel ? 'btn-grad' : 'btn-ghost cyan'}" data-action="compare" data-id="${esc(it.id)}" aria-pressed="${sel}">${sel ? '✓ Elegido' : '⚖️ Comparar'}</button>
        </div>
      </article>`;
    }).join('');
    paintBars($('base-grid'));

    const counts = {};
    map.landmarks.forEach((l) => { counts[l.cat] = (counts[l.cat] || 0) + 1; });
    const max = Math.max(...Object.values(counts));
    $('gtadb-stats').innerHTML = Object.entries(D.gtadbCats).filter(([k]) => counts[k]).sort((a, b) => counts[b[0]] - counts[a[0]])
      .map(([k, v]) => `<button class="bar" data-action="lm-cat-go" data-cat="${k}"><div class="bar-head"><b>${esc(v.label)}</b><span class="muted">${counts[k]}</span></div><div class="bar-track"><div class="bar-fill" data-w="${Math.round((counts[k] / max) * 100)}" data-c="${v.color}"></div></div></button>`).join('');
    paintBars($('gtadb-stats'));
  }
  function toggleCompare(id) {
    const i = state.compare.indexOf(id);
    if (i >= 0) state.compare.splice(i, 1);
    else { if (state.compare.length >= 2) state.compare.shift(); state.compare.push(id); }
    renderBase();
    if (state.compare.length === 2) openCompare();
  }
  function openCompare() {
    const items = D.catalog[state.baseCat] || [];
    const a = items.find((i) => i.id === state.compare[0]), b = items.find((i) => i.id === state.compare[1]);
    if (!a || !b) { toast('Elige 2 tarjetas con ⚖️ para comparar'); return; }
    const card = $('compare-card');
    card.innerHTML = `<div class="modal-body">
      <div class="row-between"><span class="kicker cyan">⚖️ Comparativa lado a lado</span><button class="mini-x" data-action="close-modal" aria-label="Cerrar">✕</button></div>
      <div class="cmp-grid">
        <div class="panel"><p class="db-name">${esc(a.name)}</p><p class="mono pink fine">${esc(a.price)}</p></div>
        <div class="panel"><p class="db-name">${esc(b.name)}</p><p class="mono cyan fine">${esc(b.price)}</p></div>
      </div>
      ${a.stats.map(([l, va], k) => {
        const vb = b.stats[k] ? b.stats[k][1] : 0;
        return `<div class="stat-row"><div class="stat-head"><b class="pink">${va}${va > vb ? ' ▲' : ''}</b><span>${esc(l)}</span><b class="cyan">${vb > va ? '▲ ' : ''}${vb}</b></div>
          <div class="cmp-grid"><div class="bar-track cmp-l"><div class="bar-fill" data-w="${va}"></div></div><div class="bar-track cmp-r"><div class="bar-fill" data-w="${vb}"></div></div></div></div>`;
      }).join('')}
      <p class="fine warn-inline">Valores ilustrativos, no oficiales.</p>
      <button class="btn btn-grad btn-block" data-action="close-modal">Cerrar comparativa</button>
    </div>`;
    paintBars(card);
    openModal('compare-modal');
  }

  /* ============================ Navegación ============================ */
  function switchTab(tab) {
    if (!['mapa', 'radar', 'checklist', 'base'].includes(tab)) return;
    state.tab = tab;
    document.body.classList.toggle('on-map', tab === 'mapa');
    ['mapa', 'radar', 'checklist', 'base'].forEach((t) => { $('tab-' + t).hidden = t !== tab; });
    document.querySelectorAll('.tab-btn').forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('is-on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (tab === 'mapa') requestAnimationFrame(() => map._resize());
    if (tab === 'radar') renderRadar();
    if (location.hash !== '#' + tab) history.replaceState(null, '', '#' + tab);
  }
  let lastFocus = null;
  function openModal(id) {
    lastFocus = document.activeElement;
    $(id).hidden = false;
    const f = $(id).querySelector('button');
    if (f) f.focus({ preventScroll: true });
  }
  const MODALS = ['reel-modal', 'compare-modal', 'reset-modal', 'filter-modal', 'info-modal', 'cluster-modal'];
  function closeModals() {
    MODALS.forEach((id) => { $(id).hidden = true; });
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function toggleVisited(gid) {
    if (!LM_GIDS.has(gid)) return;
    if (state.visited.has(gid)) { state.visited.delete(gid); toast('Marcado como pendiente'); }
    else { state.visited.add(gid); toast('✓ Lugar descubierto'); }
    save(); map.setVisited(state.visited); updateProgress();
    if (state.selected) openSheet(state.selected);
  }
  function syncAll() {
    map.setDiscovered(state.discovered);
    map.setVisited(state.visited);
    updateProgress();
    renderClock(); renderRadar(); renderChecklist(); renderBase();
    if (state.selected) openSheet(state.selected);
  }

  /* ========================= Delegación de eventos ========================= */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-action]');
    if (!t) {
      if (!e.target.closest('.search-box')) $('search-results').hidden = true;
      return;
    }
    const a = t.dataset.action, id = t.dataset.id;
    switch (a) {
      case 'tab': switchTab(t.dataset.tab); break;
      case 'close-splash': $('splash').hidden = true; state.settings.splashSeen = true; save(); break;
      case 'toggle-weather': {
        const d = $('weather-drawer'); d.hidden = !d.hidden;
        ['btn-weather', 'btn-map-clock'].forEach((b) => $(b).setAttribute('aria-expanded', String(!d.hidden))); break;
      }
      case 'toggle-live':
        state.live = !state.live;
        t.setAttribute('aria-pressed', String(state.live));
        $('live-label').textContent = `1 s = 1 min · ${state.live ? 'ON' : 'OFF'}`; break;
      case 'weather':
        state.weather = t.dataset.weather; setSegment('[data-action="weather"]', 'weather', state.weather); renderClock(); renderRadar(); break;
      case 'radar-active': state.radarFilter = 'Activos'; $('weather-drawer').hidden = true; switchTab('radar'); break;
      case 'map-style': state.settings.style = t.dataset.style; save(); applyMapStyle(); break;
      case 'toggle-fog':
        state.settings.fog = !state.settings.fog; save(); applyMapStyle();
        toast(state.settings.fog ? '🌫️ Niebla de guerra: descubre lugares para revelar el mapa' : 'Niebla desactivada'); break;
      case 'toggle-gtadb': state.settings.gtadb = !state.settings.gtadb; save(); applyMapFilters(); break;
      case 'lm-cat': state.settings.lmCat = t.dataset.cat; state.settings.gtadb = true; save(); applyMapFilters(); break;
      case 'toggle-labels':
        state.settings.labels = !state.settings.labels; save(); applyMapStyle();
        toast(state.settings.labels ? '🏷️ Nombres de lugares visibles' : 'Nombres de lugares ocultos'); break;
      case 'toggle-minimap': state.settings.minimap = !state.settings.minimap; save(); applyMapStyle(); break;
      case 'open-filters': $('search-results').hidden = true; openModal('filter-modal'); break;
      case 'map-info': openModal('info-modal'); break;
      case 'reset-filters':
        state.mapCounty = 'Todos'; state.mapCat = 'Todos'; state.settings.gtadb = true; state.settings.lmCat = 'all'; save();
        applyMapFilters(); map.fitAll(); toast('Filtros restablecidos'); break;
      case 'clear-search': $('map-search').value = ''; runSearch(''); $('map-search').focus(); break;
      case 'toggle-visited': toggleVisited(id); break;
      case 'county': {
        state.mapCounty = t.dataset.county; applyMapFilters();
        const c = COUNTY.get(state.mapCounty);
        if (c) map.flyTo(c.cam.x, c.cam.y, c.cam.zoom); else map.fitAll();
        break;
      }
      case 'cat': state.mapCat = t.dataset.cat; applyMapFilters(); break;
      case 'zoom-in': map.zoomBy(1.45); break;
      case 'zoom-out': map.zoomBy(1 / 1.45); break;
      case 'reset-view': map.fitAll(); break;
      case 'locate-player': map.flyTo(map.player.x, map.player.y, Math.max(map.tgt.z, 0.3)); break;
      case 'clear-gps': clearRoute(); break;
      case 'close-sheet': closeSheet(); break;
      case 'route': traceRoute({ kind: t.dataset.kind, id: t.dataset.kind === 'lm' ? +id : id }); break;
      case 'toggle-done': toggleDone(id); if (t.dataset.reel) openReel(t.dataset.reel); break;
      case 'open-reel': openReel(id); break;
      case 'goto': {
        closeModals();
        $('search-results').hidden = true;
        if (t.closest('#search-results')) { $('map-search').value = ''; runSearch(''); $('map-search').blur(); }
        const sel = { kind: t.dataset.kind, id: t.dataset.kind === 'lm' ? +id : id };
        jumpTo(sel, sel.kind === 'lm' ? 0.6 : 0.45, t.dataset.route === '1');
        break;
      }
      case 'goto-area': $('search-results').hidden = true; $('map-search').value = ''; runSearch(''); map.flyTo(+t.dataset.x, +t.dataset.y, 0.3); break;
      case 'radar-filter': state.radarFilter = t.dataset.f; renderRadar(); break;
      case 'check-status': state.checkStatus = t.dataset.status; setSegment('[data-action="check-status"]', 'status', state.checkStatus); renderChecklist(); break;
      case 'export': exportJson(); break;
      case 'ask-reset': openModal('reset-modal'); break;
      case 'do-reset': state.discovered.clear(); state.visited.clear(); save(); syncAll(); closeModals(); toast('Progreso reiniciado al 0%'); break;
      case 'close-modal': closeModals(); break;
      case 'base-cat': state.baseCat = t.dataset.cat; state.compare = []; renderBase(); break;
      case 'compare': toggleCompare(id); break;
      case 'open-compare': openCompare(); break;
      case 'lm-cat-go':
        state.settings.lmCat = t.dataset.cat; state.settings.gtadb = true; save(); applyMapFilters(); switchTab('mapa'); map.fitAll();
        toast(`Capa GTADB: ${D.gtadbCats[t.dataset.cat].label}`); break;
      default: break;
    }
  });

  MODALS.forEach((id) => {
    $(id).addEventListener('click', (e) => { if (e.target.id === id) closeModals(); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('search-results').hidden) { $('search-results').hidden = true; return; }
    closeModals(); closeSheet(); $('weather-drawer').hidden = true;
    ['btn-weather', 'btn-map-clock'].forEach((b) => $(b).setAttribute('aria-expanded', 'false'));
  });

  $('time-slider').addEventListener('input', (e) => { state.minutes = +e.target.value; renderClock(); renderRadar(); });
  $('map-search').addEventListener('input', (e) => { clearTimeout(searchT); const v = e.target.value; searchT = setTimeout(() => runSearch(v), 80); });
  $('map-search').addEventListener('focus', (e) => { if (e.target.value.trim().length >= 2) runSearch(e.target.value); });
  $('map-search').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { const first = $('search-results').querySelector('button'); if (first) first.click(); e.target.blur(); }
  });
  $('check-search').addEventListener('input', (e) => { state.checkQuery = e.target.value; renderChecklist(); });
  $('import-file').addEventListener('change', (e) => { importJson(e.target.files && e.target.files[0]); e.target.value = ''; });

  /* ================================ Inicio ================================ */
  load();
  const legal = $('legal-template').content;
  document.querySelectorAll('.legal-foot').forEach((f) => f.appendChild(legal.cloneNode(true)));
  buildMapBars(); buildRadarFilters();
  if (state.settings.player) map.setPlayer(state.settings.player.x, state.settings.player.y);
  applyMapStyle(); applyMapFilters();
  map.preloadTiles(2);
  $('map-hint').hidden = state.settings.hintSeen;
  $('info-lm-count').textContent = fmtN(map.landmarks.length);
  document.body.classList.add('on-map');
  updateCoords(map.player.x, map.player.y);
  syncAll();
  if (!state.settings.splashSeen) { $('splash').hidden = false; }
  const initial = (location.hash || '').slice(1);
  if (initial && initial !== 'mapa') switchTab(initial);

  // Reloj en vivo: 1 s real = 1 min en Leonida (simulación)
  setInterval(() => {
    if (!state.live || document.hidden) return;
    state.minutes = (state.minutes + 1) % 1440;
    renderClock();
  }, 1000);

  /* ============================ Service Worker ============================ */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).then((reg) => {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('Nueva versión lista · recarga para actualizar');
          });
        });
      }).catch(() => { /* sin SW: la app sigue funcionando online */ });
    });
  }

  // Exponer para depuración en consola
  window.ViceHub = { state, map };
})();
