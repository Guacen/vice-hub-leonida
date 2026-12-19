/*
 * VICE HUB — Lógica de la aplicación
 * Guía independiente y no oficial creada por fans, sin afiliación con
 * Rockstar Games ni Take-Two Interactive.
 *
 * Principios de interfaz: poca información a la vez (resumen primero y detalle
 * plegable), textos claros sin jerga, acciones principales arriba y a mano, y
 * el botón «Atrás» de Android cierra lo último que se abrió.
 */
(function () {
  'use strict';

  const D = window.LEONIDA_DATA;
  const G = window.LEONIDA_GEO;
  const T = window.LEONIDA_TILES || null;
  const GU = window.LEONIDA_GUIDE || null; // guía por tipo de lugar, región y personaje (opcional)
  const TR = window.LEONIDA_TROPHIES || null; // «Cazando el platino» (opcional)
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
  const CAT_ONE = { Misterios: 'Misterio', Refugios: 'Refugio', Garajes: 'Garaje', Armas: 'Arma', Actividades: 'Actividad', Vehículos: 'Vehículo' };
  const catOne = (id) => CAT_ONE[id] || id;
  // Textos de la ficha según el tipo de punto: un coche se «consigue»; un lugar se «visita»
  const SHEET_TXT = {
    base: { todo: 'Qué puedes hacer', find: 'Qué puedes encontrar', off: 'Marcar como hecho', on: '✓ Hecho', toast: '✓ Hecho · tu progreso sube' },
    car: { todo: 'Cómo conseguirlo', find: 'Ten en cuenta', off: 'Marcar como conseguido', on: '✓ Conseguido', toast: '✓ Conseguido · tu progreso sube' },
    place: { todo: 'Cómo funciona', find: 'Ten en cuenta', off: 'Marcar como visitado', on: '✓ Visitado', toast: '✓ Visitado · tu progreso sube' }
  };
  const sheetTxt = (p) => SHEET_TXT[p.category !== 'Vehículos' ? 'base' : p.place ? 'place' : 'car'];
  /** Subtítulo corto de un punto: «Vehículo · Lista de Randy · Vice-Dale». */
  const poiMeta = (p) => `${catOne(p.category)}${p.tag ? ' · ' + p.tag : ''} · ${countyName(p.county)}`;
  const countyName = (id) => (COUNTY.get(id) || { name: '—' }).name;
  const GLY = window.LeonidaMap.GLYPHS;
  const icon = (glyph, color) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="${color || '#fff'}" fill-rule="evenodd" d="${GLY[glyph] || GLY.pin}"/></svg>`;
  const PIN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';
  const fmtN = (n) => n.toLocaleString('es-ES');
  const fmtKm = (km) => km.toFixed(1).replace('.', ',');
  const fmtDist = (u) => (u < 950 ? `${Math.round(u / 10) * 10} m` : `${(u / 1000).toFixed(1).replace('.', ',')} km`);
  const STATUS = { ok: ['ok', '✓ Coinciden varias fuentes'], var: ['warn', '≈ Las fuentes discrepan en algún detalle'], pos: ['warn', '≈ Ubicación aproximada'], one: ['warn', '? Solo lo recoge una guía: estimación comunitaria'] };

  /* ============================ Persistencia ============================ */
  const KEY = 'vicehub_v2';
  const LEGACY_KEY = 'vicehub_leonida_canvas_v1';
  const LEGACY_IDS = { 'poi-arma-littlecuba': 'poi-arma-rockridge', 'poi-arma-kalaga': 'poi-arma-redshaw',
    'poi-prop-jason': 'poi-ref-jason', 'poi-garage-raceway': 'poi-ev-raceway', 'poi-garage-keys': 'poi-ev-marina' };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* noop */ } }
  };
  const sanitizeIds = (list) => new Set((Array.isArray(list) ? list : [])
    .map((id) => (typeof id === 'string' ? LEGACY_IDS[id] || id : null)).filter((id) => id && POI.has(id)));
  const LM_GIDS = new Set(G.landmarks.map((l) => l[6]));
  const sanitizeGids = (list) => new Set((Array.isArray(list) ? list : []).filter((g) => typeof g === 'string' && LM_GIDS.has(g)));
  // Trofeos: los 54 que se marcan a mano (el platino llega solo al tener los demás)
  const TRO = TR ? TR.list : [];
  const TBY = new Map(TRO.map((t) => [t.id, t]));
  const sanitizeTro = (list) => new Set((Array.isArray(list) ? list : []).filter((id) => typeof id === 'string' && TBY.has(id)));

  const state = {
    tab: 'mapa',
    discovered: new Set(),
    visited: new Set(), // lugares GTADB marcados como visitados (id GTADB)
    trophies: new Set(), // trofeos conseguidos (id de LEONIDA_TROPHIES)
    settings: { style: T ? 'illustrated' : 'tactical', fog: false, gtadb: true, lmCat: 'all', labels: true, minimap: false, hintSeen: false, player: null, splashSeen: false, progView: 'map' },
    minutes: 150, weather: 'Despejado',
    mapCounty: 'Todos', mapCat: 'Todos',
    radarFilter: 'Todos', secretView: 'eggs', checkQuery: '', checkStatus: 'Todos',
    troGroup: 'all', troStatus: 'all', troOpen: new Set(),
    baseCat: 'dinero',
    selected: null, routeTarget: null
  };

  function load() {
    const raw = store.get(KEY);
    if (raw) {
      try {
        const o = JSON.parse(raw);
        state.discovered = sanitizeIds(o.discovered);
        state.visited = sanitizeGids(o.visited);
        state.trophies = sanitizeTro(o.trophies);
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
    ['labels', 'minimap', 'hintSeen', 'spoilers'].forEach((k) => { if (typeof s[k] === 'boolean') out[k] = s[k]; });
    if (typeof s.gtadb === 'boolean') out.gtadb = s.gtadb;
    if (typeof s.lmCat === 'string' && (s.lmCat === 'all' || D.gtadbCats[s.lmCat])) out.lmCat = s.lmCat;
    if (typeof s.splashSeen === 'boolean') out.splashSeen = s.splashSeen;
    if (s.progView === 'map' || s.progView === 'platino') out.progView = s.progView;
    if (s.player && Number.isFinite(s.player.x) && Number.isFinite(s.player.y)) out.player = { x: +s.player.x, y: +s.player.y };
    return out;
  }
  function save() {
    store.set(KEY, JSON.stringify({ v: 2, discovered: [...state.discovered], visited: [...state.visited], trophies: [...state.trophies], settings: state.settings }));
  }

  /* =============================== Aviso ================================ */
  let toastT = 0;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('show'), 2600);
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
        if (sp && sp.y > map.h * 0.34) map.flyTo(pl.x, pl.y - (map.h * 0.24) / map.tgt.z);
      },
      onCluster: (items) => openCluster(items),
      onLongPress: (w) => {
        map.setPlayer(w.x, w.y);
        state.settings.player = { x: Math.round(w.x), y: Math.round(w.y) }; save();
        if (state.routeTarget) traceRoute(state.routeTarget, true);
        toast('📍 Tu posición está ahora aquí');
      },
      onHover: (w) => updateCoords(w.x, w.y)
    }
  });

  /* ============================ Guía de lugares ============================ */
  // Tipo de cada lugar: etiqueta de función de GTADB (#guns, #gas…) o, si no hay, su categoría.
  const byType = new Map();
  const regionOf = (lm) => {
    const n = lm.name;
    if (/Vice City|Vice Beach|Port Vice|International Airport/.test(n)) return 'vc';
    if (/Ambrosia|Belville|Lake Leonida|Waning Sands/.test(n)) return 'ambrosia';
    if (/Port Gellhorn|Capri/.test(n)) return 'gellhorn';
    if (/Kalaga|Millport|Redhill/.test(n)) return 'kalaga';
    if (/Key Lento|Goose Key|Southwind|Keys/.test(n) || lm.y < -5150) return 'keys';
    if (/Hamlet|Grassrivers|Watson Bay|Bluegrass|Mariana County/.test(n)) return 'grass';
    if (/Kelly County/.test(n)) return 'gellhorn';
    if (/Lummox County/.test(n)) return 'kalaga';
    if (/Leonard County/.test(n)) return 'ambrosia';
    return { 'vice-dale': 'vc', leonard: 'ambrosia', kelly: 'gellhorn', mariana: 'grass', lummox: 'kalaga' }[lm.county] || null;
  };
  if (GU) {
    map.landmarks.forEach((lm) => {
      const tags = lm.fn ? lm.fn.split(' ') : [];
      const tagType = tags.map((t) => GU.tags[t]).find((t) => t && GU.types[t]);
      lm.type = tagType || GU.cats[lm.cat] || 'place';
      lm.region = regionOf(lm);
      if (tagType) {
        lm.glyph = GU.types[tagType].glyph;
        if (!byType.has(tagType)) byType.set(tagType, []);
        byType.get(tagType).push(lm);
      }
      const pl0 = GU.places[lm.gid];
      lm.chars = [...new Set(tags.filter((t) => t[0] === '@').concat(pl0 && pl0.chars ? pl0.chars : []))].filter((t) => GU.chars[t]);
      lm.kw = [GU.types[lm.type].label].concat(lm.chars.map((c) => GU.chars[c].name)).join(' ');
    });
    // «Turn 16, Gellhorn International Raceway», «Pool, Starlet Motel»…: lugar principal cercano
    // con el mismo nombre (se excluyen ciudades, regiones y parajes naturales).
    const areas = new Set(G.labels.cities.concat(G.labels.regions).map((a) => a[0]));
    const byFirst = new Map();
    map.landmarks.forEach((l) => {
      const k = l.name.split(',')[0].trim();
      if (areas.has(k) || l.type === 'nature' || l.type === 'place') return;
      if (!byFirst.has(k)) byFirst.set(k, []);
      byFirst.get(k).push(l);
    });
    map.landmarks.forEach((lm) => {
      const parts = lm.name.split(',').map((x) => x.trim());
      if (parts.length < 2) return;
      let best = null, bd = 1500;
      (byFirst.get(parts[1]) || []).forEach((o) => {
        const d = Math.hypot(o.x - lm.x, o.y - lm.y);
        if (o !== lm && d < bd) { bd = d; best = o; }
      });
      lm.parent = best;
    });
  }

  /* -------- Piezas de las fichas: listas plegables con recuento -------- */
  const uniq = (items) => [...new Set((items || []).filter(Boolean))];
  const bulList = (items, ordered) => {
    const l = uniq(items), tag = ordered ? 'ol' : 'ul';
    return l.length ? `<${tag} class="bul">${l.map((i) => `<li>${esc(i)}</li>`).join('')}</${tag}>` : '';
  };
  const fold = (title, inner, n) => (inner ? `<details class="fold"><summary><span>${esc(title)}</span>${n ? `<span class="fold-n">${esc(n)}</span>` : ''}</summary><div class="fold-body">${inner}</div></details>` : '');
  const bulFold = (title, items) => { const l = uniq(items); return l.length ? fold(title, bulList(l), l.length) : ''; };
  const spSec = (title, items, ordered) => { const l = bulList(items, ordered); return l ? `<div class="sp-sec"><h4>${esc(title)}</h4>${l}</div>` : ''; };
  const srcLinks = (keys) => {
    if (!GU) return '';
    const seen = new Set(), out = [];
    (keys || []).forEach((k) => { if (GU.src[k] && !seen.has(k)) { seen.add(k); out.push(GU.src[k]); } });
    return out.map(([label, url]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a></li>`).join('');
  };
  function sourcesFold(keys, notes) {
    const links = srcLinks(keys);
    const lines = (notes || []).filter(Boolean).map((t) => `<p class="fine">${esc(t)}</p>`).join('');
    return links || lines ? fold('Fuentes y fiabilidad', `${lines}${links ? `<ul class="src">${links}</ul>` : ''}`) : '';
  }

  function nearby(lm) {
    if (!GU) return [];
    const out = [];
    GU.near.forEach((t) => {
      let best = null, bd = Infinity;
      (byType.get(t) || []).forEach((o) => {
        if (o === lm) return;
        const d = Math.hypot(o.x - lm.x, o.y - lm.y);
        if (d < bd) { bd = d; best = o; }
      });
      if (best && bd < 2500) out.push([bd, best, t]);
    });
    return out.sort((a, b) => a[0] - b[0]).slice(0, 5);
  }
  // Lugar GTADB de referencia de un punto curado (su ancla, o el más cercano si es aproximado)
  const LM_BY_GID = new Map(map.landmarks.map((l) => [l.gid, l]));
  const POI_BY_ANCHOR = new Map(D.pois.filter((p) => map.anchored.has(p.anchor)).map((p) => [p.anchor, p.id]));
  const gotoAttrs = (l) => (POI_BY_ANCHOR.has(l.gid) ? `data-kind="poi" data-id="${esc(POI_BY_ANCHOR.get(l.gid))}"` : `data-kind="lm" data-id="${l.i}"`);
  function anchorLm(p) {
    const g = p.anchor.replace(/^near:/, '');
    return LM_BY_GID.get(g) || null;
  }
  /** «Servicios cerca» y «En la zona» (región) para un lugar, plegados. */
  function contextBlocks(lm, skip) {
    if (!GU || !lm) return '';
    const rg = GU.regions[lm.region], near = nearby(lm);
    const nearHtml = near.length ? fold('Servicios cerca', `<ul class="near">${near.map(([d, o, t]) =>
      `<li><button data-action="goto" ${gotoAttrs(o)}><span><span class="nm">${esc(GU.types[t].label)}</span><span class="meta">${esc(o.name.split(',')[0])} · a ${fmtDist(d)}</span></span></button></li>`).join('')}</ul>`, near.length) : '';
    const zs = SECRETS.filter((x) => x.zone && x.zone === lm.region && !(skip || []).includes(x.id));
    const zsHtml = zs.length ? `<div class="sp-sec"><h4>🔒 Secretos de la zona sin lugar exacto</h4>${zs.map((x) => spoilerHtml(x)).join('')}</div>` : '';
    const zone = rg ? fold(`En la zona: ${rg.name}`, `<p>${esc(rg.what)}</p>${spSec('Qué hacer', rg.todo)}${spSec('Qué encontrar', rg.find)}${zsHtml}`, zs.length ? `🔒 ${zs.length}` : '') : '';
    return nearHtml + zone;
  }

  /* ===================== Secretos (con spoiler) ===================== */
  // Cada ficha responde «¿hay algo oculto aquí?» sin destripar nada: solo dice el tipo
  // (misterio, objeto oculto, código…) y el detalle queda dentro de un <details> que abre el usuario.
  const SK = (GU && GU.secretKinds) || {};
  const SSTATUS = { ok: '✓ Coinciden varias guías', var: '≈ Las guías discrepan en algún detalle', pos: '? Solo lo cuenta una fuente: tómalo como rumor', est: '≈ Estimación comunitaria: no hay cifra oficial' };
  const SECRETS = [];
  if (GU) {
    (GU.secrets || []).forEach((x) => {
      const zone = x.at.find((a) => a.startsWith('zone:'));
      const lms = x.at.map((a) => LM_BY_GID.get(a)).filter(Boolean);
      SECRETS.push(Object.assign({}, x, { zone: zone ? zone.slice(5) : null, lms, pts: lms.map((l) => [l.x, l.y]) }));
    });
    // Los puntos curados de «Misterios» también cuentan como secretos cercanos
    D.pois.filter((p) => p.category === 'Misterios').forEach((p) => SECRETS.push({
      id: p.id, poi: p.id, kind: 'misterio', status: p.status, title: p.title, text: p.what, lms: [], pts: [[p.x, p.y]], zone: null
    }));
  }
  const SECRETS_AT = new Map();
  SECRETS.forEach((x) => x.lms.forEach((l) => { if (!SECRETS_AT.has(l.gid)) SECRETS_AT.set(l.gid, []); SECRETS_AT.get(l.gid).push(x); }));
  // Prioridad de cada lugar en el mapa: con el mapa alejado solo caben los más útiles
  // (con función conocida, guía propia, secretos o personajes); el resto aparece al acercar.
  map.landmarks.forEach((lm) => {
    lm.prio = (lm.fn ? 3 : 0) + (GU && GU.places[lm.gid] ? 2 : 0) + (SECRETS_AT.has(lm.gid) ? 3 : 0) + (lm.chars && lm.chars.length ? 2 : 0)
      + (lm.flags.includes('u') ? 0 : 1) + (lm.flags.includes('e') ? 1 : 0) + (lm.type && lm.type !== 'place' ? 1 : 0);
  });
  const kindOf = (x) => SK[x.kind] || ['🔒', 'Secreto'];
  const secretPlace = (x) => {
    const p = x.poi && POI.get(x.poi);
    if (p) return p.district.split('·')[0].trim();
    if (x.lms[0]) return x.lms[0].name.split(',')[0].trim();
    const rg = x.zone && GU.regions[x.zone];
    return rg ? rg.name : 'Leonida';
  };
  function spoilerHtml(x, dist) {
    const [ic, label] = kindOf(x);
    const target = x.poi ? `data-kind="poi" data-id="${esc(x.poi)}"` : x.lms[0] ? gotoAttrs(x.lms[0]) : '';
    const where = target ? `<button class="btn btn-ghost" data-action="goto" ${target}>${x.poi ? 'Ver su ficha' : `Ir a ${esc(x.lms[0].name.split(',')[0])}`}</button>` : '';
    return `<details class="spoiler"${state.settings.spoilers ? ' open' : ''}><summary><span class="sp-k">${ic} ${esc(label)}${dist != null ? `<span class="sp-at">${esc(secretPlace(x))} · a ${fmtDist(dist)}</span>` : ''}</span><span class="sp-h" aria-hidden="true"></span></summary>
      <div class="sp-body"><p class="sp-t">${esc(x.title)}</p>${x.text ? `<p>${esc(x.text)}</p>` : ''}${x.steps && x.steps.length ? bulList(x.steps, true) : ''}${x.reward ? `<p class="amber">🏆 ${esc(x.reward)}</p>` : ''}${x.poi ? '' : `<p class="claim">${esc(SSTATUS[x.status] || '')}</p>`}${dist != null && where ? `<div class="btn-row">${where}</div>` : ''}${x.src && x.src.length ? `<ul class="src">${srcLinks(x.src)}</ul>` : ''}</div></details>`;
  }
  const secretDist = (x, px, py) => Math.min(...x.pts.map(([sx, sy]) => Math.hypot(sx - px, sy - py)));
  /** ¿Hay algo oculto aquí? o: { gid, x, y, skip:[ids], noEntry, mystery } */
  function hiddenBlock(o) {
    if (!GU) return '';
    const here = (o.gid && SECRETS_AT.get(o.gid)) || [];
    const skip = new Set(here.map((x) => x.id).concat(o.skip || []));
    const near = SECRETS.filter((x) => !skip.has(x.id) && x.pts.length).map((x) => [secretDist(x, o.x, o.y), x])
      .filter(([d]) => d < 700).sort((a, b) => a[0] - b[0]).slice(0, 4);
    if (!here.length && !near.length) {
      return o.mystery ? '' : `<p class="hidden-none"><span aria-hidden="true">🔍</span><span>No se conoce nada oculto aquí${o.noEntry ? ' y no consta que se pueda entrar' : ''}.</span></p>`;
    }
    const n = here.length, kinds = [...new Set(here.map((x) => kindOf(x)[1].toLowerCase()))];
    const title = n ? `🔒 Aquí hay ${n === 1 ? 'un secreto' : n + ' secretos'}: ${kinds.join(', ')}` : `🔒 ${o.mystery ? 'Más secretos cerca' : 'Aquí no, pero hay secretos cerca'}`;
    const lead = n ? '<p class="hidden-line">Ábrelo solo si quieres el spoiler.</p>' : '<p class="hidden-line">A menos de 700 m. Ábrelos solo si quieres el spoiler.</p>';
    const sub = near.length ? `${n ? `<p class="hidden-line">Cerca, a menos de 700 m, hay ${near.length === 1 ? 'otro' : near.length + ' más'}:</p>` : ''}${near.map(([d, x]) => spoilerHtml(x, d)).join('')}` : '';
    return `<section class="hidden-box"><p class="hidden-title">${esc(title)}</p>${lead}${here.map((x) => spoilerHtml(x)).join('')}${sub}</section>`;
  }

  /* ===================== Cazando el platino: piezas ===================== */
  const GRADE = { pt: 'Platino', g: 'Oro', s: 'Plata', b: 'Bronce' };
  const CUP_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0V4z"/><path d="M16.5 5.5h3v1.5a3 3 0 0 1-3 3M7.5 5.5h-3v1.5a3 3 0 0 0 3 3M12 13.5V17M8.5 20.5h7M9.5 17h5"/></svg>';
  const medal = (g) => `<span class="medal m-${g}" aria-hidden="true">${CUP_SVG}</span>`;
  const TGROUP = new Map((TR ? TR.groups : []).map(([id, ic, label, sub]) => [id, { id, ic, label, sub }]));
  // Ficha de la Guía por id («m-vaults» → «dinero:5») para los botones de ida y vuelta
  const CARD_AT = new Map();
  D.catalogTabs.forEach(([cat]) => (D.catalog[cat] || []).forEach((it, i) => CARD_AT.set(it.id, `${cat}:${i}`)));
  // Trofeos ligados a cada punto del mapa y a cada ficha de la Guía (los de historia no: son spoiler)
  const TRO_BY_POI = new Map(), TRO_BY_CARD = new Map();
  const pushTo = (m, k, v) => { if (!m.has(k)) m.set(k, []); if (!m.get(k).includes(v)) m.get(k).push(v); };
  TRO.filter((t) => !t.story).forEach((t) => {
    t.pois.forEach(([id]) => pushTo(TRO_BY_POI, id, t));
    (t.card ? [t.card[0]] : []).concat(t.rev || []).filter((c) => CARD_AT.has(c)).forEach((c) => pushTo(TRO_BY_CARD, c, t));
  });
  const troDoneCount = () => TRO.filter((t) => state.trophies.has(t.id)).length;
  /** Accesos «Trofeo · Bronce / Capital Offense ›» que llevan a su paso a paso. */
  const troLinks = (list) => (list && list.length ? `<div class="tro-links">${list.map((t) =>
    `<button class="tro-link" data-action="goto-trophy" data-id="${esc(t.id)}">${medal(t.grade)}<span><span class="lbl">Trofeo · ${GRADE[t.grade]}${state.trophies.has(t.id) ? ' · ✓ conseguido' : ' · cómo conseguirlo'}</span><span class="nm">${esc(t.name)}</span></span><span class="chev" aria-hidden="true">›</span></button>`).join('')}</div>` : '');

  const NAME_RX = GU ? (GU.names || []).map(([rx, txt]) => [new RegExp(rx, 'i'), txt]) : [];
  const nameWhat = (lm) => { const n = lm.name.split(',')[0]; const hit = NAME_RX.find(([rx]) => rx.test(n)); return hit ? hit[1] : ''; };
  /** Cuerpo de la ficha de un lugar GTADB: qué es, secreto, y el resto plegado. */
  function guideBlocks(lm) {
    if (!GU) return '';
    const ty = GU.types[lm.type] || GU.types.place, pl = GU.places[lm.gid] || {}, rg = GU.regions[lm.region];
    const chars = lm.chars.map((c) => GU.chars[c]);
    const par = lm.parent, pty = par && (GU.types[par.type] || GU.types.place), ppl = par && (GU.places[par.gid] || {});
    const inherit = par && lm.type === 'place' && !chars.length; // sin tipo propio: se usa la guía del lugar principal
    const parName = par && par.name.split(',')[0];
    const what = pl.what || (lm.type === 'place' && chars.length ? `Lugar vinculado a ${chars.map((c) => c.name).join(' y ')} (${chars[0].role.toLowerCase()}).`
      : inherit ? `Parte de ${parName} (${pty.label.toLowerCase()}). ${ppl.what || pty.what}` : (lm.type === 'place' && nameWhat(lm)) || ty.what);
    const extra = [];
    if (lm.flags.includes('n')) extra.push('GTADB aún no conoce su nombre en el juego.');
    if (lm.real) extra.push(`Inspirado en (mundo real, según GTADB): ${lm.real}.`);
    const parHtml = par ? `<button class="part-of" data-action="goto" ${gotoAttrs(par)}><span><span class="lbl">Forma parte de</span><span class="nm">${esc(parName)}</span></span></button>` : '';
    const charHtml = chars.length ? fold(chars.length === 1 ? `Personaje: ${chars[0].name}` : 'Personajes',
      chars.map((c) => `<div class="gchar"><b>${esc(c.name)}</b><span class="role">${esc(c.role)}</span><p>${esc(c.text)}</p></div>`).join('')) : '';
    const keys = (pl.src || []).concat(chars.flatMap((c) => c.src || []), ty.src || [], inherit ? (ppl.src || []).concat(pty.src || []) : [], rg ? rg.src : []).filter((k) => k !== 'gtadb');
    return `<p class="sheet-desc">${esc(what)}</p>
      ${extra.map((t) => `<p class="sheet-desc sub">${esc(t)}</p>`).join('')}
      ${parHtml}
      ${hiddenBlock({ gid: lm.gid, x: lm.x, y: lm.y, noEntry: !lm.flags.includes('e') && (lm.type === 'res' || lm.type === 'hotel' || /House|Residence|Cabin|Trailer|Mansion|Estate|Apartment|Condo/i.test(lm.name.split(',')[0])) })}
      ${bulFold('Qué puedes hacer', (pl.todo || []).concat(ty.todo || [], inherit ? (ppl.todo || []).concat(pty.todo || []) : []))}
      ${bulFold('Qué puedes encontrar', (pl.find || []).concat(ty.find || [], inherit ? (ppl.find || []).concat(pty.find || []) : []))}
      ${bulFold('Consejos', (ty.tips || []).concat(inherit ? pty.tips || [] : []))}
      ${charHtml}
      ${contextBlocks(lm)}
      ${sourcesFold(keys, [GU.note, `Lugar: GTA VI Landmarks Data · ${lm.gid} · CC BY 4.0 (map.gtadb.org).`])}`;
  }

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
  function lmKind(lm) {
    const ty = GU && GU.types[lm.type];
    if (lm.type === 'place' && lm.chars && lm.chars.length) return 'Contacto';
    return ty ? ty.label : (D.gtadbCats[lm.cat] || D.gtadbCats.otr).label;
  }

  /* ============================ Ficha de lugar ============================ */
  // Orden pensado para no abrumar: qué es y dónde → qué hacer (botones) → datos clave →
  // descripción → ¿hay algo oculto? → el resto, plegado con su recuento.
  function openSheet(sel) {
    const pl = placeOf(sel);
    if (!pl) return;
    const same = state.selected && state.selected.kind === sel.kind && state.selected.id === sel.id;
    state.selected = sel;
    map.select(sel);
    hideHint(true);
    $('map-wrap').classList.add('sheet-open');
    const card = $('poi-sheet-card');
    const routed = state.routeTarget && state.routeTarget.kind === sel.kind && state.routeTarget.id === sel.id;
    const gpsBtn = `<button class="btn ${routed ? 'btn-ghost' : 'btn-grad'}" data-action="route" data-kind="${sel.kind}" data-id="${esc(sel.id)}">${routed ? '🧭 Ruta activa' : '🧭 Cómo llegar'}</button>`;
    const close = '<button class="icon-x" data-action="close-sheet" aria-label="Cerrar ficha">✕</button>';
    if (sel.kind === 'poi') {
      const p = pl.ref, done = state.discovered.has(p.id), cat = CAT.get(p.category), tx = sheetTxt(p);
      const verified = p.anchor.startsWith('L'), mystery = p.category === 'Misterios';
      const reel = p.reelId && D.reels.find((r) => r.id === p.reelId);
      const secretBox = mystery ? `<section class="hidden-box"><p class="hidden-title">🔒 El secreto</p><p class="hidden-line">Es un misterio: ábrelo solo si quieres el spoiler.</p>
        <details class="spoiler"${state.settings.spoilers ? ' open' : ''}><summary><span class="sp-k">🔮 Cómo se hace y qué encuentras</span><span class="sp-h" aria-hidden="true"></span></summary><div class="sp-body">
        ${reel ? spSec('Paso a paso', reel.steps, true) : ''}${spSec('Qué puedes hacer', p.todo)}${spSec('Qué puedes encontrar', p.find)}</div></details></section>` : '';
      card.innerHTML = `
        <div class="sheet-head">
          <div class="sheet-heading">
            <p class="sheet-kicker"><span class="dot" data-c="${esc(cat.color)}"></span>${esc(poiMeta(p))}${verified ? '' : ' <span class="badge warn">Ubicación aproximada</span>'}</p>
            <h3 id="poi-sheet-title" class="sheet-title">${esc(p.title)}</h3>
            <p class="sheet-meta">${esc(p.district)}</p>
          </div>
          ${close}
        </div>
        <div class="sheet-actions">
          ${gpsBtn}
          <button class="btn btn-ghost ${done ? 'is-on' : ''}" data-action="toggle-done" data-id="${esc(p.id)}">${done ? tx.on : tx.off}</button>
        </div>
        <div class="facts-row">
          <div class="fact"><span class="fact-k">Cuándo</span><span class="fact-v">${esc(p.when)}</span></div>
          <div class="fact"><span class="fact-k">Recompensa</span><span class="fact-v reward">${esc(p.reward)}</span></div>
        </div>
        ${troLinks(TRO_BY_POI.get(p.id))}
        <p class="sheet-desc">${esc(p.what)}</p>
        ${secretBox || bulFold(tx.todo, p.todo) + bulFold(tx.find, p.find)}
        ${hiddenBlock({ gid: verified ? p.anchor : null, x: p.x, y: p.y, skip: [p.id].concat(p.secret || []), mystery })}
        ${contextBlocks(anchorLm(p), p.secret ? [p.secret] : [])}
        ${sourcesFold(p.src, [STATUS[p.status] ? STATUS[p.status][1] : '', `Ubicación: ${p.anchorName}${verified ? ' (GTADB)' : ''}.`])}`;
    } else {
      const lm = pl.ref, cat = D.gtadbCats[lm.cat] || D.gtadbCats.otr;
      const parts = lm.name.split(',').map((s) => s.trim());
      const seen = state.visited.has(lm.gid);
      const badges = (lm.flags.includes('e') ? '<span class="badge ok">Se puede entrar</span>' : '') + (lm.flags.includes('u') ? '<span class="badge warn">Sin confirmar</span>' : '');
      card.innerHTML = `
        <div class="sheet-head">
          <div class="sheet-heading">
            <p class="sheet-kicker"><span class="dot" data-c="${esc(cat.color)}"></span>${esc(lmKind(lm))}${lm.county ? ` · ${esc(countyName(lm.county))}` : ''}${badges ? ' ' + badges : ''}</p>
            <h3 id="poi-sheet-title" class="sheet-title">${esc(parts[0])}</h3>
            ${parts.length > 1 ? `<p class="sheet-meta">${esc(parts.slice(1).join(' · '))}</p>` : ''}
          </div>
          ${close}
        </div>
        <div class="sheet-actions">
          ${gpsBtn}
          <button class="btn btn-ghost ${seen ? 'is-on' : ''}" data-action="toggle-visited" data-id="${esc(lm.gid)}">${seen ? '✓ Visitado' : 'Marcar como visitado'}</button>
        </div>
        ${GU ? guideBlocks(lm) : `${lm.real ? `<p class="sheet-desc">Inspirado en (mundo real, según GTADB): <strong>${esc(lm.real)}</strong></p>` : ''}<p class="fine">Lugar: GTA VI Landmarks Data · ${esc(lm.gid)} · CC BY 4.0 (map.gtadb.org).</p>`}`;
    }
    paintSwatches(card);
    $('poi-sheet').hidden = false;
    if (!same) card.scrollTop = 0;
  }
  function closeSheet() {
    state.selected = null;
    map.select(null);
    $('poi-sheet').hidden = true;
    $('map-wrap').classList.remove('sheet-open');
  }

  // Varios lugares en el mismo edificio: lista para elegir
  function openCluster(items) {
    const rows = items.slice(0, 60).map((sel) => {
      const pl = placeOf(sel);
      if (!pl) return '';
      const st = sel.kind === 'poi' ? CAT.get(pl.ref.category) : (D.gtadbCats[pl.ref.cat] || D.gtadbCats.otr);
      const meta = sel.kind === 'poi' ? `${catOne(pl.ref.category)} · ${countyName(pl.ref.county)}` : `${lmKind(pl.ref)} · ${pl.ref.name.split(',').slice(1).join(',').trim() || 'Leonida'}`;
      return `<li><button data-action="goto" data-kind="${sel.kind}" data-id="${esc(sel.id)}"><span class="sw" data-c="${esc(st.color)}">${icon(sel.kind === 'lm' && pl.ref.glyph ? pl.ref.glyph : st.glyph)}</span><span><span class="nm">${esc(pl.name)}</span><span class="meta">${esc(meta)}</span></span></button></li>`;
    }).join('');
    $('cluster-card').innerHTML = `<div class="modal-head"><h2 class="modal-title">${items.length} lugares en este punto</h2><button class="icon-x" data-action="close-modal" aria-label="Cerrar">✕</button></div><ul class="cluster-list">${rows}</ul>`;
    paintSwatches($('cluster-card'));
    openModal('cluster-modal');
  }
  function paintSwatches(root) {
    root.querySelectorAll('[data-c]').forEach((el) => { if (!el.matches('.bar-fill')) el.style.background = el.dataset.c; });
  }

  function traceRoute(target, silent) {
    const pl = placeOf(target);
    if (!pl) return;
    const r = map.computeRoute(map.player, { x: pl.x, y: pl.y });
    if (!r) { toast('No se pudo calcular la ruta'); return; }
    state.routeTarget = { kind: target.kind, id: target.id };
    map.setRoute({ pts: r.pts, km: r.km });
    const fmt = (h) => { const s = Math.round(h * 3600); return s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min` : s >= 60 ? `${Math.floor(s / 60)} min` : `${s} s`; };
    $('gps-dest').textContent = pl.name;
    $('gps-stats').textContent = `≈ ${fmtKm(r.km)} km · 🚗 ${fmt(r.km / 90)} · 🚁 ${fmt(r.km / 200)}${r.overWater ? ' · con tramo por mar' : ''}`;
    $('gps-card').hidden = false;
    if (state.selected) openSheet(state.selected);
    if (!silent) toast(`🧭 Ruta trazada: ${fmtKm(r.km)} km`);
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
      map.flyTo(pl.x, pl.y - (map.h * 0.24) / z, z);
      if (route) traceRoute(sel, true);
      openSheet(sel);
    });
  }

  /* ---------------------------- Filtros del mapa ---------------------------- */
  function buildMapBars() {
    $('county-bar').innerHTML = [`<button class="chip" data-action="county" data-county="Todos">Toda Leonida</button>`]
      .concat(D.counties.map((c) => `<button class="chip" data-action="county" data-county="${c.id}"><span class="sw" data-c="${c.color}"></span>${esc(c.name)}</button>`)).join('');
    $('cat-bar').innerHTML = [`<button class="chip" data-action="cat" data-cat="Todos">Todos <span class="n">${D.pois.length}</span></button>`]
      .concat(D.categories.map((c) => `<button class="chip" data-action="cat" data-cat="${c.id}"><span class="ico sw" data-c="${c.color}">${icon(c.glyph)}</span>${esc(c.id)} <span class="n">${D.pois.filter((p) => p.category === c.id).length}</span></button>`)).join('');
    const counts = {};
    map.landmarks.forEach((l) => { counts[l.cat] = (counts[l.cat] || 0) + 1; });
    $('lm-bar').innerHTML = [`<button class="chip" data-action="lm-cat" data-cat="all">Todos <span class="n">${fmtN(map.landmarks.length)}</span></button>`]
      .concat(Object.entries(D.gtadbCats).filter(([k]) => counts[k]).sort((a, b) => counts[b[0]] - counts[a[0]])
        .map(([k, v]) => `<button class="chip" data-action="lm-cat" data-cat="${k}"><span class="ico sw" data-c="${v.color}">${icon(v.glyph)}</span>${esc(v.label)} <span class="n">${counts[k]}</span></button>`)).join('');
    $('gtadb-kicker').textContent = `${fmtN(map.landmarks.length)} lugares: tiendas, talleres, armerías…`;
    // Los colores de muestra usan style inline: se aplican vía CSSOM para respetar la CSP
    paintSwatches($('filter-modal'));
  }
  const setSwitch = (id, on) => $(id).setAttribute('aria-checked', String(!!on));
  function markChips(action, attr, value) {
    document.querySelectorAll(`[data-action="${action}"]`).forEach((b) => {
      const on = b.dataset[attr] === value;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }
  function applyMapFilters() {
    markChips('county', 'county', state.mapCounty);
    markChips('cat', 'cat', state.mapCat);
    markChips('lm-cat', 'cat', state.settings.lmCat);
    setSwitch('btn-gtadb', state.settings.gtadb);
    $('lm-bar').classList.toggle('is-off', !state.settings.gtadb);
    map.setFilters({ county: state.mapCounty, category: state.mapCat, gtadb: state.settings.gtadb, lmCat: state.settings.lmCat });
    const custom = state.mapCounty !== 'Todos' || state.mapCat !== 'Todos' || !state.settings.gtadb || state.settings.lmCat !== 'all';
    $('filter-badge').hidden = !custom;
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
    setSwitch('btn-fog', state.settings.fog);
    map.setFog(state.settings.fog);
    setSwitch('btn-spoilers', state.settings.spoilers);
    setSwitch('btn-labels', state.settings.labels);
    map.setLabels(state.settings.labels);
    setSwitch('btn-minimap', state.settings.minimap);
    $('minimap').hidden = !state.settings.minimap;
  }

  /* ------------------------------- Búsqueda ------------------------------- */
  const searchIndex = [];
  D.pois.forEach((p) => searchIndex.push({ sel: { kind: 'poi', id: p.id }, name: p.title, meta: poiMeta(p), color: CAT.get(p.category).color, glyph: CAT.get(p.category).glyph, hay: norm(`${p.title} ${p.district} ${p.what} ${p.category} ${p.tag || ''} ${(p.aka || []).join(' ')}`), alias: (p.aka || []).map(norm), boost: 2 }));
  map.landmarks.forEach((lm) => {
    if (map.anchored.has(lm.gid)) return; // ya aparece como punto curado
    const st = D.gtadbCats[lm.cat] || D.gtadbCats.otr;
    const label = GU && lm.type && lm.type !== 'place' && lm.fn ? GU.types[lm.type].label : lmKind(lm);
    searchIndex.push({ sel: { kind: 'lm', id: lm.i }, name: lm.name.split(',')[0], meta: `${label} · ${lm.name.split(',').slice(1).join(',').trim() || 'Leonida'}`, color: st.color, glyph: lm.glyph || st.glyph, hay: norm(`${lm.name} ${lm.real} ${lm.kw || ''}`), boost: (lm.flags.includes('u') ? 0 : 1) + (lm.fn ? 1 : 0) });
  });
  // Fichas de la guía (dinero, vehículos, trucos…): «Infernus» o «banco» llevan a su ficha.
  // Los secretos no se indexan: su título ya es un spoiler.
  const CARD_LOOK = { dinero: ['cash', '#16a34a'], vehiculos: ['car', '#2563eb'], garajes: ['key', '#d97706'], cien: ['check', '#7c3aed'], equipo: ['target', '#dc2626'], consejos: ['star', '#db2777'] };
  D.catalogTabs.forEach(([cat, label]) => (D.catalog[cat] || []).forEach((it, i) => {
    const [glyph, color] = CARD_LOOK[cat] || ['star', '#475569'];
    searchIndex.push({ sel: { kind: 'card', id: `${cat}:${i}` }, name: it.name, meta: `Guía · ${label.replace(/^\S+\s+/, '')}${it.subtitle ? ' · ' + it.subtitle : ''}`, color, glyph,
      hay: norm([it.name, it.subtitle, it.text, label].concat(it.list || [], it.steps || []).join(' ')), boost: 1 });
  }));
  // Trofeos: «platino», «Little Boxes» o «garajes» llevan a su paso a paso (los de historia no se indexan: spoiler)
  if (TR) {
    searchIndex.push({ sel: { kind: 'plat', id: 'platino' }, name: 'Cazando el platino', meta: `Progreso · los ${TR.meta.total} trofeos paso a paso`, color: '#d97706', glyph: 'star',
      hay: norm(`cazando el platino trofeos trofeo logros ${TR.meta.platinum}`), alias: ['platino', 'trofeos', 'logros'], boost: 3 });
    TRO.filter((t) => !t.story).forEach((t) => searchIndex.push({ sel: { kind: 'trophy', id: t.id }, name: t.name, meta: `Trofeo · ${GRADE[t.grade]} · ${t.req}`, color: '#d97706', glyph: 'star',
      hay: norm(`${t.name} ${t.req} trofeo ${GRADE[t.grade]}`), boost: 1 }));
  }
  const areaIndex = G.labels.districts.concat(G.labels.cities, G.labels.regions).filter((v, i, a) => a.findIndex((w) => w[0] === v[0]) === i)
    .map(([name, x, y]) => ({ area: true, name, x, y, hay: norm(name) }));

  const SEARCH_ACT = { card: 'data-action="goto-card"', trophy: 'data-action="goto-trophy"', plat: 'data-action="open-plat"' };
  let searchT = 0;
  function runSearch(q) {
    const list = $('search-results');
    const nq = norm(q.trim());
    map.setFilters({ query: q });
    $('btn-search-clear').hidden = !q;
    if (nq.length < 2) { list.hidden = true; list.innerHTML = ''; return; }
    const terms = nq.split(/\s+/);
    const score = (it) => {
      if (!terms.every((t) => it.hay.includes(t))) return -1;
      // un alias que empieza por lo buscado («Randy», «Ecto-1») cuenta como si fuera el nombre
      return (it.hay.startsWith(terms[0]) || (it.alias && it.alias.some((a) => a.startsWith(nq))) ? 3 : 0) + (it.boost || 0) + (norm(it.name).includes(nq) ? 2 : 0);
    };
    const areas = areaIndex.filter((a) => a.hay.includes(nq)).slice(0, 3);
    const hits = searchIndex.map((it) => [score(it), it]).filter((s) => s[0] >= 0).sort((a, b) => b[0] - a[0]).slice(0, 25).map((s) => s[1]);
    if (!areas.length && !hits.length) { list.innerHTML = '<li class="no-res">Sin resultados. Prueba con otra palabra (por ejemplo «armería» o «Infernus»).</li>'; list.hidden = false; return; }
    list.innerHTML = areas.map((a) => `<li><button data-action="goto-area" data-x="${a.x}" data-y="${a.y}" role="option"><span class="sw" data-c="#0f172a">${icon('pin')}</span><span><span class="nm">${esc(a.name)}</span><span class="meta">Zona del mapa</span></span></button></li>`).join('')
      + hits.map((h) => `<li><button ${SEARCH_ACT[h.sel.kind] || `data-action="goto" data-kind="${h.sel.kind}"`} data-id="${esc(h.sel.id)}" role="option"><span class="sw" data-c="${esc(h.color)}">${icon(h.glyph)}</span><span><span class="nm">${esc(h.name)}</span><span class="meta">${esc(h.meta)}</span></span></button></li>`).join('');
    paintSwatches(list);
    list.hidden = false;
  }

  /* ========================= Hora de la partida ========================= */
  function clock(m) {
    m = ((Math.floor(m) % 1440) + 1440) % 1440;
    const h = Math.floor(m / 60), mm = m % 60;
    return { t24: `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, dec: h + mm / 60 };
  }
  function reelActive(r) {
    const { dec } = clock(state.minutes);
    const on = r.startH <= r.endH ? dec >= r.startH && dec < r.endH : dec >= r.startH || dec < r.endH; // franjas que cruzan la medianoche
    return on && (r.reqWeather === 'Cualquiera' || r.reqWeather === state.weather);
  }
  function renderTime() {
    const active = D.reels.filter(reelActive).length;
    $('clock-detail').textContent = clock(state.minutes).t24;
    if (document.activeElement !== $('time-slider')) $('time-slider').value = Math.floor(state.minutes) % 1440;
    $('active-list').textContent = active === D.reels.length
      ? `A esta hora se pueden ver los ${D.reels.length}.`
      : `A esta hora se pueden ver ${active} de ${D.reels.length}. Los demás solo salen a otras horas.`;
  }

  /* ============================== Secretos ============================== */
  const ART = {
    dexter: '<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice"><rect width="240" height="340" fill="#140824"/><rect x="34" y="70" width="172" height="190" rx="8" fill="#2b081b" stroke="#ec4899" stroke-width="2.5"/><g stroke="#090514" stroke-width="5"><line x1="38" y1="98" x2="202" y2="98"/><line x1="38" y1="124" x2="202" y2="124"/><line x1="38" y1="150" x2="202" y2="150"/><line x1="38" y1="176" x2="202" y2="176"/><line x1="38" y1="202" x2="202" y2="202"/></g><rect x="84" y="148" width="72" height="14" rx="2" fill="#ec4899"/></svg>',
    silenthill: '<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice"><rect width="240" height="340" fill="#0d171f"/><circle cx="120" cy="155" r="95" fill="#2c3e44" opacity=".55"/><path d="M25,310 L90,115 L150,115 L215,310" stroke="#5b757d" stroke-width="3.5" fill="none"/><circle cx="120" cy="126" r="12" fill="#06090c"/><path d="M100,205 L106,142 L134,142 L140,205 Z" fill="#06090c"/></svg>',
    nest: '<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice"><rect width="240" height="340" fill="#0b1630"/><path d="M120,330 L104,120 L136,120 Z" fill="none" stroke="#475569" stroke-width="4"/><path d="M110,250 L130,200 M130,250 L110,200 M108,180 L132,150" stroke="#334155" stroke-width="3"/><circle cx="120" cy="70" r="5" fill="#ef4444"/><path d="M74,118 Q120,148 166,118 L158,104 Q120,124 82,104 Z" fill="#7c5a33"/><ellipse cx="102" cy="104" rx="11" ry="14" fill="#f472b6"/><ellipse cx="121" cy="100" rx="11" ry="14" fill="#22d3ee"/><ellipse cx="140" cy="104" rx="11" ry="14" fill="#fde047"/></svg>',
    scoop: '<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice"><rect width="240" height="340" fill="#071a2b"/><path d="M40,40 L40,170 M40,48 L210,48 M160,48 L160,120" stroke="#f59e0b" stroke-width="5" fill="none"/><rect x="136" y="120" width="50" height="22" fill="#0ea5e9"/><rect x="18" y="210" width="104" height="44" fill="#ec4899"/><rect x="122" y="210" width="104" height="44" fill="#22d3ee"/><rect x="40" y="254" width="104" height="44" fill="#8b5cf6"/><rect x="144" y="254" width="90" height="44" fill="#f59e0b"/><text x="70" y="238" text-anchor="middle" fill="#fff" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="900" font-size="18">SCOOP</text></svg>',
    bigfoot: '<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice"><rect width="240" height="340" fill="#06261d"/><path d="M145,45 L125,115 L145,115 L120,185" stroke="#22d3ee" stroke-width="2.5" fill="none"/><circle cx="118" cy="132" r="16" fill="#05090c"/><path d="M84,265 L92,152 L144,152 L154,265 Z" fill="#05090c"/><circle cx="112" cy="130" r="2.5" fill="#f59e0b"/><circle cx="124" cy="130" r="2.5" fill="#f59e0b"/></svg>',
    ufo: '<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice"><rect width="240" height="340" fill="#061224"/><circle cx="120" cy="165" r="72" fill="#0e7490" opacity=".3"/><ellipse cx="120" cy="165" rx="54" ry="22" fill="#083344" stroke="#22d3ee" stroke-width="2.5"/><circle cx="120" cy="165" r="14" fill="#22d3ee" opacity=".7"/></svg>',
    portal: '<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice"><rect width="240" height="340" fill="#12051f"/><ellipse cx="120" cy="165" rx="70" ry="108" fill="none" stroke="#ec4899" stroke-width="5"/><ellipse cx="120" cy="165" rx="52" ry="86" fill="none" stroke="#22d3ee" stroke-width="3.5"/><ellipse cx="120" cy="165" rx="34" ry="62" fill="#7c3aed" opacity=".45"/><path d="M58,330 L60,252 M60,252 Q40,238 22,246 M60,252 Q80,234 98,242 M60,252 Q56,230 44,220" stroke="#090514" stroke-width="6" fill="none" stroke-linecap="round"/></svg>',
    ghostship: '<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice"><rect width="240" height="340" fill="#06121f"/><path d="M50,118 L240,70 L240,150 Z" fill="#fde047" opacity=".16"/><rect x="34" y="120" width="18" height="150" fill="#1e293b"/><rect x="30" y="106" width="26" height="14" fill="#fde047"/><path d="M0,270 Q60,262 120,270 T240,270 L240,340 L0,340 Z" fill="#0b2a3a"/><g opacity=".55" fill="#a5f3fc"><path d="M110,250 L210,250 L196,270 L124,270 Z"/><path d="M158,248 L158,150 L196,236 Z"/><path d="M150,248 L150,170 L118,236 Z"/></g></svg>',
    tmnt: '<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice"><rect width="240" height="340" fill="#071a12"/><circle cx="120" cy="150" r="92" fill="#0f2e22" stroke="#14532d" stroke-width="8"/><ellipse cx="120" cy="262" rx="88" ry="16" fill="#84cc16" opacity=".55"/><circle cx="78" cy="226" r="14" fill="#166534"/><rect x="66" y="220" width="24" height="5" fill="#3b82f6"/><circle cx="106" cy="232" r="14" fill="#166534"/><rect x="94" y="226" width="24" height="5" fill="#ef4444"/><circle cx="134" cy="232" r="14" fill="#166534"/><rect x="122" y="226" width="24" height="5" fill="#a855f7"/><circle cx="162" cy="226" r="14" fill="#166534"/><rect x="150" y="220" width="24" height="5" fill="#f97316"/></svg>'
  };

  function renderRadar() {
    const active = D.reels.filter(reelActive);
    $('radar-filters').innerHTML = [['Todos', `Todos (${D.reels.length})`], ['Activos', `Visibles a esta hora (${active.length})`]]
      .map(([f, label]) => `<button class="chip ${state.radarFilter === f ? 'is-on' : ''}" data-action="radar-filter" data-f="${f}" aria-pressed="${state.radarFilter === f}">${esc(label)}</button>`).join('');
    const items = state.radarFilter === 'Activos' ? active : D.reels;
    const list = $('radar-grid');
    if (!items.length) { list.innerHTML = '<li class="empty">A esta hora no se ve ninguno. Mueve la hora de arriba (prueba hacia las 02:00).</li>'; return; }
    list.innerHTML = items.map((r) => {
      const act = reelActive(r), done = state.discovered.has(r.poiId);
      return `<li><button class="egg ${act ? 'is-active' : ''}" data-action="open-reel" data-id="${esc(r.id)}">
        <span class="egg-art" aria-hidden="true">${ART[r.art] || ART.ufo}</span>
        <span class="egg-body"><span class="egg-title">${esc(r.title)}</span><span class="egg-meta">${esc(countyName(r.county))} · ${esc(r.windowLabel)}</span>
          <span class="egg-badges">${act ? '<span class="badge ok">Visible ahora</span>' : '<span class="badge">A otra hora</span>'}${done ? '<span class="badge done">✓ Hecho</span>' : ''}</span></span>
        <span class="chev" aria-hidden="true">›</span>
      </button></li>`;
    }).join('');
  }
  function openReel(id) {
    const r = D.reels.find((x) => x.id === id);
    if (!r) return;
    const p = POI.get(r.poiId), done = state.discovered.has(r.poiId);
    $('reel-card').innerHTML = `
      <div class="reel-hero">
        <span class="reel-art" aria-hidden="true">${ART[r.art] || ART.ufo}</span>
        <div class="over top"><button class="icon-x" data-action="close-modal" aria-label="Cerrar">✕</button></div>
        <div class="over bot"><p class="eyebrow">Easter egg · ${esc(countyName(r.county))}</p><h2 class="modal-title">${esc(r.title)}</h2></div>
      </div>
      <div class="modal-body">
        <div class="facts-row">
          <div class="fact"><span class="fact-k">Cuándo</span><span class="fact-v">${esc(r.windowLabel)}</span></div>
          <div class="fact"><span class="fact-k">Recompensa</span><span class="fact-v reward">${esc(p.reward)}</span></div>
        </div>
        <p class="sheet-desc">${esc(r.summary)}</p>
        <ol class="steps">${r.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
        <div class="btn-row">
          <button class="btn btn-grad" data-action="goto" data-kind="poi" data-id="${esc(r.poiId)}">🧭 Ver en el mapa</button>
          <button class="btn btn-ghost ${done ? 'is-on' : ''}" data-action="toggle-done" data-id="${esc(r.poiId)}" data-reel="${esc(r.id)}">${done ? '✓ Hecho' : 'Marcar como hecho'}</button>
        </div>
        ${sourcesFold(p.src, [STATUS[p.status] ? STATUS[p.status][1] : '', `Ubicación: ${p.anchorName}.`])}
      </div>`;
    $('reel-card').setAttribute('aria-label', r.title);
    openModal('reel-modal');
  }
  /** Todos los secretos agrupados por lugar (solo dónde y de qué tipo; el detalle, tapado). */
  function renderSecretPlaces() {
    if (!SECRETS.length) { $('secret-intro').textContent = 'No hay secretos por lugar en esta versión.'; $('secret-grid').innerHTML = ''; return; }
    const groups = new Map();
    SECRETS.forEach((x) => {
      const pa = x.poi && POI.get(x.poi).anchor; // un misterio curado se junta con los secretos de su mismo lugar
      const k = (pa && pa.startsWith('L') ? pa : x.poi) || (x.lms[0] && x.lms[0].gid) || 'zone:' + x.zone;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(x);
    });
    $('secret-intro').textContent = `${SECRETS.length} secretos en ${groups.size} lugares. Solo ves dónde están y de qué tipo son: el detalle está tapado hasta que lo abras.`;
    $('secret-grid').innerHTML = [...groups.values()].map((list) => {
      const x = list[0], px = list.find((y) => y.poi), p = px && POI.get(px.poi), l = x.lms[0], rg = x.zone && GU.regions[x.zone];
      const parts = l ? l.name.split(',').map((t) => t.trim()) : [];
      const place = p ? p.district : l ? (parts.length > 1 ? `${parts[0]} · ${parts[parts.length - 1]}` : parts[0]) : rg ? `${rg.name} (sin lugar exacto)` : 'Leonida';
      const go = p ? `<button class="btn btn-ghost" data-action="goto" data-kind="poi" data-id="${esc(p.id)}">🧭 Ver en el mapa</button>`
        : l ? `<button class="btn btn-ghost" data-action="goto" ${gotoAttrs(l)}>🧭 Ver en el mapa</button>` : '';
      const kinds = [...new Set(list.map((y) => kindOf(y).join(' ')))].join(' · ');
      return `<article class="place-card"><div><p class="kinds">${esc(kinds)}</p><h3>${esc(place)}</h3></div>${list.map((y) => spoilerHtml(y)).join('')}${go ? `<div class="btn-row">${go}</div>` : ''}</article>`;
    }).join('');
  }
  function setSecretView(v) {
    state.secretView = v === 'places' ? 'places' : 'eggs';
    $('secret-eggs').hidden = state.secretView !== 'eggs';
    $('secret-places').hidden = state.secretView !== 'places';
    document.querySelectorAll('[data-action="secret-view"]').forEach((b) => {
      const on = b.dataset.view === state.secretView;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', String(on));
    });
  }

  /* ============================== Progreso ============================== */
  function renderChecklist() {
    const total = D.pois.length, done = state.discovered.size, pct = Math.round((done / total) * 100);
    $('hud-pct').textContent = `${pct}%`;
    $('ring-pct').textContent = `${pct}%`;
    $('ring-count').textContent = `${done} de ${total}`;
    $('ring-stroke').style.strokeDashoffset = (201.06 - (pct / 100) * 201.06).toFixed(2);
    // Gradiente de meta: siempre se dice cuánto falta para el siguiente rango
    // Los rangos van por proporción (¼ y ½ del total) para que sigan teniendo sentido al crecer la guía
    const tExp = Math.ceil(total / 4), tKing = Math.ceil(total / 2);
    let rank = 'Turista en Vice Beach', sub = done ? `Te faltan ${Math.max(0, tExp - done)} para ser Explorador nocturno.` : 'Marca lo que vayas encontrando para subir de rango.';
    if (done >= total) { rank = 'Leyenda de Leonida'; sub = '¡Lo tienes todo! 100 % de Leonida completado.'; }
    else if (done >= tKing) { rank = 'Rey de Vice City'; sub = `Te faltan ${total - done} para ser Leyenda de Leonida.`; }
    else if (done >= tExp) { rank = 'Explorador nocturno'; sub = `Te faltan ${tKing - done} para ser Rey de Vice City.`; }
    $('rank-title').textContent = rank;
    $('rank-sub').textContent = sub;

    $('cat-bars').innerHTML = D.categories.map((c) => {
      const items = D.pois.filter((p) => p.category === c.id), cd = items.filter((p) => state.discovered.has(p.id)).length;
      return `<div class="bar"><div class="bar-head"><b>${esc(c.icon)} ${esc(c.id)}</b><span>${cd} de ${items.length}</span></div><div class="bar-track"><div class="bar-fill" data-w="${items.length ? Math.round((cd / items.length) * 100) : 0}" data-c="${c.color}"></div></div></div>`;
    }).join('');

    const q = norm(state.checkQuery.trim());
    const list = D.pois.filter((p) => {
      const isDone = state.discovered.has(p.id);
      if (state.checkStatus === 'Pendientes' && isDone) return false;
      if (state.checkStatus === 'Completados' && !isDone) return false;
      return !q || norm(`${p.title} ${countyName(p.county)} ${p.reward} ${p.category} ${p.tag || ''} ${(p.aka || []).join(' ')}`).includes(q);
    });
    $('check-list').innerHTML = list.length ? list.map((p) => {
      const isDone = state.discovered.has(p.id);
      return `<li class="check-item ${isDone ? 'done' : ''}">
        <button class="check-toggle" data-action="toggle-done" data-id="${p.id}" role="checkbox" aria-checked="${isDone}">
          <span class="box" aria-hidden="true">${isDone ? '✓' : ''}</span>
          <span><span class="check-title">${esc(p.title)}</span><span class="check-meta">${esc(poiMeta(p))} · <span class="rw">${esc(p.reward)}</span></span></span>
        </button>
        <button class="go-btn" data-action="goto" data-kind="poi" data-id="${p.id}" aria-label="Ver ${esc(p.title)} en el mapa">${PIN_SVG}</button>
      </li>`;
    }).join('') : `<li class="empty">${state.checkStatus === 'Completados' && !q ? 'Aún no has marcado nada como hecho. ¡Empieza por un secreto cercano!' : 'Nada coincide con tu búsqueda.'}</li>`;
    paintBars($('cat-bars'));
  }
  function paintBars(root) {
    root.querySelectorAll('[data-w]').forEach((b) => { b.style.width = b.dataset.w + '%'; if (b.dataset.c) b.style.background = b.dataset.c; });
  }
  function toggleDone(id) {
    if (!POI.has(id)) return;
    if (state.discovered.has(id)) { state.discovered.delete(id); toast('Marcado como pendiente'); }
    else { state.discovered.add(id); toast(sheetTxt(POI.get(id)).toast); }
    save(); syncAll();
  }

  /* ========================= Cazando el platino ========================= */
  // Resumen arriba (anillo + cuánto falta), plan en 3 pasos plegable y la lista:
  // cada trofeo es una fila con casilla y, al tocarlo, su paso a paso. Los de la
  // historia van tapados (nombre y misión son spoiler) salvo con «Spoilers abiertos».
  const troShown = (t) => !t.story || !!state.settings.spoilers;
  function setProgressView(v) {
    state.settings.progView = v === 'platino' && TR ? 'platino' : 'map';
    const plat = state.settings.progView === 'platino';
    $('progress-map').hidden = plat;
    $('progress-plat').hidden = !plat;
    document.querySelectorAll('[data-action="progress-view"]').forEach((b) => {
      const on = b.dataset.view === state.settings.progView;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', String(on));
    });
    if (state.tab === 'checklist') {
      const h = plat ? '#platino' : '#checklist';
      if (location.hash !== h) history.replaceState(null, '', h);
    }
  }
  function renderPlatPlan() {
    if (!TR) return;
    const m = TR.meta;
    $('plat-badges').innerHTML = [['⏱ ≈ 200 h', ''], ['📈 Dificultad 4/10', ''], ['✓ Nada perdible', 'ok'], ['🎮 Una partida, sin online', '']]
      .map(([txt, cls]) => `<span class="badge ${cls}">${esc(txt)}</span>`).join('');
    $('plat-plan-body').innerHTML = `<p class="fine">${m.total} trofeos: ${esc(m.split)} (${m.hiddenCount} ocultos).</p>
      <ol class="plan">${m.roadmap.map(([t, h, p]) => `<li><span class="plan-t">${esc(t)}<span class="plan-h">${esc(h)}</span></span><p>${esc(p)}</p></li>`).join('')}</ol>
      <p class="plan-sub">Reglas de oro</p>${bulList(m.rules)}
      ${fold('Datos y fuentes', `<dl class="facts">${m.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl><ul class="src">${srcLinks(m.src)}</ul>`)}`;
    // El plan se abre solo a quien empieza; con algún trofeo marcado queda plegado (se abre al tocarlo)
    $('plat-plan').open = state.trophies.size === 0;
  }
  function troBody(t) {
    const done = state.trophies.has(t.id);
    const mark = `<button class="btn btn-ghost ${done ? 'is-on' : ''}" data-action="toggle-trophy" data-id="${esc(t.id)}">${done ? '✓ Conseguido' : 'Marcar como conseguido'}</button>`;
    const facts = `<div class="facts-row"><div class="fact"><span class="fact-k">Desde</span><span class="fact-v">${esc(t.when)}</span></div><div class="fact"><span class="fact-k">Trofeo</span><span class="fact-v">${GRADE[t.grade]}${t.hidden ? ' · oculto' : ''}</span></div></div>`;
    const src = sourcesFold(t.src, [SSTATUS[t.status] || '']);
    if (!troShown(t)) {
      return `${facts}<p>Sale solo al avanzar en la historia: es obligatorio, así que no se puede perder.</p>
        <details class="spoiler"><summary><span class="sp-k">🔒 Nombre y misión</span><span class="sp-h" aria-hidden="true"></span></summary><div class="sp-body"><p class="sp-t">${esc(t.name)}</p><p>${esc(t.mission)}</p></div></details>
        <div class="btn-row">${mark}</div>${src}`;
    }
    const go = t.pois.filter(([id]) => POI.has(id)).map(([id, label]) => `<button class="btn btn-ghost" data-action="goto" data-kind="poi" data-id="${esc(id)}">🧭 ${esc(label)}</button>`)
      .concat(t.lm.map(([g, label]) => [LM_BY_GID.get(g), label]).filter(([l]) => l).map(([l, label]) => `<button class="btn btn-ghost" data-action="goto" ${gotoAttrs(l)}>🧭 ${esc(label)}</button>`))
      .concat(t.at ? [`<button class="btn btn-ghost" data-action="goto-area" data-x="${t.at.x}" data-y="${t.at.y}">🗺️ Ver la zona (≈ ${esc(t.at.label)})</button>`] : [])
      .concat(t.card && t.card[0].startsWith('tab:') && D.catalog[t.card[0].slice(4)] ? [`<button class="btn btn-ghost" data-action="base-tab" data-cat="${esc(t.card[0].slice(4))}">📖 ${esc(t.card[1])}</button>`] : [])
      .concat(t.card && CARD_AT.has(t.card[0]) ? [`<button class="btn btn-ghost" data-action="goto-card" data-id="${esc(CARD_AT.get(t.card[0]))}">📖 ${esc(t.card[1])}</button>`] : []);
    return `${facts}
      ${t.story ? `<p>${esc(t.mission)}</p>` : ''}
      <ol class="steps">${t.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      ${t.tip ? `<p class="tro-tip">💡 ${esc(t.tip)}</p>` : ''}
      ${t.note ? `<p class="claim">≈ ${esc(t.note)}</p>` : ''}
      <div class="btn-row">${mark}${go.join('')}</div>${src}`;
  }
  function troItem(t) {
    const done = state.trophies.has(t.id), open = state.troOpen.has(t.id), shown = troShown(t);
    const name = shown ? t.name : `🔒 Oculto · capítulo ${t.chapter}`;
    const req = t.story ? (shown ? `Historia · capítulo ${t.chapter}` : 'Sale solo al avanzar en la historia') : t.req;
    return `<li class="tro ${done ? 'done' : ''}" id="tro-${esc(t.id)}">
      <div class="tro-row">
        <button class="tro-check" data-action="toggle-trophy" data-id="${esc(t.id)}" role="checkbox" aria-checked="${done}" aria-label="Conseguido: ${esc(name)}"><span class="box" aria-hidden="true">${done ? '✓' : ''}</span></button>
        <button class="tro-open" data-action="tro-open" data-id="${esc(t.id)}" aria-expanded="${open}" aria-controls="trb-${esc(t.id)}">${medal(t.grade)}<span class="tro-txt"><span class="tro-name">${esc(name)}</span><span class="tro-req"><span class="visually-hidden">${GRADE[t.grade]}. </span>${esc(req)}</span></span></button>
      </div>
      <div class="tro-body" id="trb-${esc(t.id)}"${open ? '' : ' hidden'}>${open ? troBody(t) : ''}</div>
    </li>`;
  }
  function renderTrophies() {
    if (!TR) return;
    const all = TRO.length, got = troDoneCount(), plat = got >= all;
    const n = got + (plat ? 1 : 0), total = all + 1;
    $('plat-num').textContent = n;
    $('plat-stroke').style.strokeDashoffset = (201.06 - (n / total) * 201.06).toFixed(2);
    $('plat-sub').textContent = plat ? '¡Platino conseguido! Leonida es tuya.'
      : got ? `Te faltan ${all - got} para el platino. ¡Sigue así!` : 'Marca los que ya tengas y sigue el plan de abajo.';
    const groups = [['all', 'Todos', TRO]].concat(TR.groups.map(([id, ic, label]) => [id, `${ic} ${label}`, TRO.filter((t) => t.group === id)]));
    $('tro-groups').innerHTML = groups.map(([id, label, list]) => {
      const on = state.troGroup === id, d = list.filter((t) => state.trophies.has(t.id)).length;
      return `<button class="chip ${on ? 'is-on' : ''}" data-action="tro-group" data-group="${id}" aria-pressed="${on}">${esc(label)} <span class="n">${d}/${list.length}</span></button>`;
    }).join('');
    const vis = TRO.filter((t) => (state.troGroup === 'all' || t.group === state.troGroup)
      && (state.troStatus === 'all' || (state.troStatus === 'done') === state.trophies.has(t.id)));
    let html = '', last = null;
    vis.forEach((t) => {
      if (state.troGroup === 'all' && t.group !== last) {
        const g = TGROUP.get(t.group);
        html += `<li class="tro-head"><b>${esc(g.ic)} ${esc(g.label)}</b> <span>${esc(g.sub)}</span></li>`;
        last = t.group;
      }
      html += troItem(t);
    });
    $('tro-list').innerHTML = html || `<li class="empty">${state.troStatus === 'done' ? 'Aún no has marcado ningún trofeo. Toca la casilla de uno cuando lo consigas.' : '¡No te falta ninguno de este tipo! Prueba con otro.'}</li>`;
  }
  function toggleTrophyOpen(id, btn) {
    const t = TBY.get(id), body = $('trb-' + id);
    if (!t || !body) return;
    const open = !state.troOpen.has(id);
    if (open) { state.troOpen.add(id); body.innerHTML = troBody(t); } else state.troOpen.delete(id);
    body.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  }
  function toggleTrophy(id, fromList) {
    if (!TBY.has(id)) return;
    if (state.trophies.has(id)) { state.trophies.delete(id); toast('Trofeo marcado como pendiente'); }
    else {
      state.trophies.add(id);
      const got = troDoneCount();
      toast(got >= TRO.length ? `🏆 ¡Platino! «${TR.meta.platinum}»` : `🏆 ¡Conseguido! Llevas ${got} de ${TRO.length + 1}`);
    }
    save(); renderTrophies(); renderBase();
    if (state.selected) openSheet(state.selected);
    // Teclado y lectores de pantalla: el foco vuelve a la casilla de ese trofeo si sigue en la lista
    const again = fromList && $('tro-list').querySelector(`[data-id="${CSS.escape(id)}"][data-action="toggle-trophy"]`);
    if (again) again.focus({ preventScroll: true });
  }
  /** Abre «Cazando el platino» con ese trofeo desplegado y a la vista. */
  function gotoTrophy(id) {
    const t = TBY.get(id);
    if (!t) return;
    if (state.troGroup !== 'all' && state.troGroup !== t.group) state.troGroup = 'all';
    if (state.troStatus !== 'all') { state.troStatus = 'all'; setSegment('[data-action="tro-status"]', 'status', 'all'); }
    state.troOpen.add(id);
    switchTab('checklist'); setProgressView('platino'); save(); renderTrophies();
    const li = $('tro-' + id);
    if (li) {
      li.scrollIntoView({ block: 'start' });
      li.classList.remove('is-flash'); void li.offsetWidth; li.classList.add('is-flash');
    }
  }
  async function exportJson() {
    const payload = { app: 'Vice Hub — Guía independiente de GTA VI', format: 'vicehub-progress', v: 2, exportedAt: new Date().toISOString(), discoveredIds: [...state.discovered], visitedGtadbIds: [...state.visited], trophyIds: [...state.trophies] };
    const text = JSON.stringify(payload, null, 2);
    const name = `vicehub-leonida-${new Date().toISOString().slice(0, 10)}.json`;
    // App nativa: el WebView no descarga archivos; se guarda con el selector del sistema
    const cap = window.Capacitor;
    if (cap && typeof cap.nativePromise === 'function' && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) {
      try {
        const r = await cap.nativePromise('ViceHubFiles', 'save', { name, data: text });
        toast(r && r.saved ? '✓ Copia guardada' : 'No se guardó la copia');
      } catch (e) { toast('No se pudo guardar la copia'); }
      return;
    }
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('✓ Copia guardada en Descargas');
  }
  function importJson(file) {
    if (!file) return;
    if (file.size > 512 * 1024) { toast('Ese archivo es demasiado grande'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const list = Array.isArray(parsed) ? parsed : parsed && parsed.discoveredIds;
        if (!Array.isArray(list)) throw new Error('formato');
        state.discovered = sanitizeIds(list);
        if (parsed && Array.isArray(parsed.visitedGtadbIds)) state.visited = sanitizeGids(parsed.visitedGtadbIds);
        if (parsed && Array.isArray(parsed.trophyIds)) state.trophies = sanitizeTro(parsed.trophyIds);
        save(); syncAll();
        toast(`✓ Copia restaurada (${state.discovered.size} de ${D.pois.length}${state.trophies.size ? ` · ${state.trophies.size} trofeos` : ''})`);
      } catch (e) { toast('Ese archivo no es una copia de Vice Hub'); }
    };
    reader.readAsText(file);
  }

  /* ================================ Guía ================================ */
  function renderBase() {
    if (!D.catalog[state.baseCat]) state.baseCat = D.catalogTabs[0][0];
    $('base-tabs').innerHTML = D.catalogTabs.map(([k, label]) => {
      const m = label.match(/^(\S+)\s+(.+)$/), on = k === state.baseCat;
      return `<button class="tile ${on ? 'is-on' : ''}" data-action="base-cat" data-cat="${k}" role="tab" aria-selected="${on}"><span class="tile-ico" aria-hidden="true">${esc(m ? m[1] : '•')}</span><span>${esc(m ? m[2] : label)}</span></button>`;
    }).join('');
    $('base-grid').innerHTML = (D.catalog[state.baseCat] || []).map((it, i) => {
      // Botones al mapa: capa entera, puntos curados, lugares GTADB (uno o varios) o zona aproximada
      const layer = it.showCat && CAT.has(it.showCat)
        ? `<button class="btn btn-grad" data-action="show-cat" data-cat="${esc(it.showCat)}">${esc(CAT.get(it.showCat).icon)} Ver todos en el mapa</button>` : '';
      const poiGo = (it.poiId ? [[it.poiId, 'Ver en el mapa']] : []).concat(it.pois || []).filter(([id]) => POI.has(id))
        .map(([id, label]) => `<button class="btn btn-ghost" data-action="goto" data-kind="poi" data-id="${esc(id)}">🧭 ${esc(label)}</button>`).join('');
      const lmGo = [].concat(it.lm || []).map((g) => LM_BY_GID.get(g)).filter(Boolean).map((l) =>
        `<button class="btn btn-ghost" data-action="goto" ${gotoAttrs(l)}>🧭 ${esc(l.name.split(',')[0])}</button>`).join('');
      const plat = it.platino && TR ? '<button class="btn btn-grad" data-action="open-plat">🏆 Abrir «Cazando el platino»</button>' : '';
      const go = plat + layer + poiGo + lmGo
        || (it.at ? `<button class="btn btn-ghost" data-action="goto-area" data-x="${it.at.x}" data-y="${it.at.y}">🗺️ Ver la zona (≈ ${esc(it.at.label)})</button>` : '');
      const facts = it.facts && it.facts.length ? `<dl class="facts">${it.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : '';
      const st = it.status && SSTATUS[it.status];
      return `<article class="db-card" data-card="${esc(state.baseCat)}:${i}">
        <div class="db-head"><div><h3 class="db-name">${esc(it.name)}</h3>${it.subtitle ? `<p class="db-sub">${esc(it.subtitle)}</p>` : ''}</div>${it.price ? `<span class="price">${esc(it.price)}</span>` : ''}</div>
        ${it.text ? `<p class="db-text">${esc(it.text)}</p>` : ''}
        ${it.steps && it.steps.length ? `<ol class="db-list">${it.steps.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
        ${it.list && it.list.length ? `<ul class="db-list">${it.list.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
        ${facts}
        ${go ? `<div class="btn-row">${go}</div>` : ''}
        ${troLinks(TRO_BY_CARD.get(it.id))}
        ${it.src && it.src.length || st ? fold('Fuentes y fiabilidad', `${st ? `<p class="${it.status === 'ok' ? 'fine' : 'claim'}">${esc(st)}</p>` : ''}${it.src && it.src.length ? `<ul class="src">${srcLinks(it.src)}</ul>` : ''}`) : ''}
      </article>`;
    }).join('');
  }

  /* ============================ Navegación ============================ */
  const TABS = ['mapa', 'radar', 'checklist', 'base'];
  function switchTab(tab) {
    if (!TABS.includes(tab)) return;
    const changed = state.tab !== tab;
    state.tab = tab;
    document.body.classList.toggle('on-map', tab === 'mapa');
    TABS.forEach((t) => { $('tab-' + t).hidden = t !== tab; });
    document.querySelectorAll('.tab-btn').forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('is-on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $('search-results').hidden = true;
    if (tab === 'mapa') requestAnimationFrame(() => map._resize());
    if (tab === 'radar') renderRadar();
    if (changed && tab !== 'mapa') $('tab-' + tab).scrollTop = 0;
    const hash = '#' + (tab === 'checklist' && state.settings.progView === 'platino' ? 'platino' : tab);
    if (location.hash !== hash) history.replaceState(null, '', hash);
  }
  let lastFocus = null;
  function openModal(id) {
    lastFocus = document.activeElement;
    $(id).hidden = false;
    const f = $(id).querySelector('button');
    if (f) f.focus({ preventScroll: true });
  }
  const MODALS = ['reel-modal', 'reset-modal', 'filter-modal', 'info-modal', 'cluster-modal'];
  function closeModals() {
    MODALS.forEach((id) => { $(id).hidden = true; });
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  /** Botón/gesto «Atrás» (app nativa): cierra lo último que se abrió; si no hay nada, vuelve al mapa.
   *  Devuelve false cuando no queda nada que cerrar (entonces Android sale de la app). */
  function back() {
    if (!$('splash').hidden) return false;
    const res = $('search-results');
    if (!res.hidden) { res.hidden = true; $('map-search').blur(); return true; }
    if (MODALS.some((id) => !$(id).hidden)) { closeModals(); return true; }
    if (document.activeElement === $('map-search')) { $('map-search').blur(); return true; }
    if (state.selected) { closeSheet(); return true; }
    if (state.tab !== 'mapa') { switchTab('mapa'); return true; }
    return false;
  }
  function toggleVisited(gid) {
    if (!LM_GIDS.has(gid)) return;
    if (state.visited.has(gid)) { state.visited.delete(gid); toast('Marcado como pendiente'); }
    else { state.visited.add(gid); toast('✓ Lugar visitado'); }
    save(); map.setVisited(state.visited);
    if (state.selected) openSheet(state.selected);
  }
  function syncAll() {
    map.setDiscovered(state.discovered);
    map.setVisited(state.visited);
    renderTime(); renderRadar(); renderSecretPlaces(); renderChecklist(); renderTrophies(); renderBase();
    if (state.selected) openSheet(state.selected);
  }

  /* Pista inicial del mapa: una sola vez, sin animaciones que distraigan, y se va sola */
  let hintT = 0;
  function hideHint(now) {
    const h = $('map-hint');
    clearTimeout(hintT);
    if (!state.settings.hintSeen) { state.settings.hintSeen = true; save(); }
    if (h.hidden) return;
    if (now) { h.hidden = true; return; }
    h.classList.add('is-leaving');
    setTimeout(() => { h.hidden = true; h.classList.remove('is-leaving'); }, 400);
  }
  function showHint() {
    if (state.settings.hintSeen) return;
    $('map-hint').hidden = false;
    hintT = setTimeout(() => hideHint(), 9000);
    $('map-canvas').addEventListener('pointerdown', () => { clearTimeout(hintT); hintT = setTimeout(() => hideHint(), 3000); }, { once: true });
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
      case 'close-splash': $('splash').hidden = true; state.settings.splashSeen = true; save(); showHint(); break;
      case 'map-style': state.settings.style = t.dataset.style; save(); applyMapStyle(); break;
      case 'toggle-fog': state.settings.fog = !state.settings.fog; save(); applyMapStyle(); break;
      case 'toggle-gtadb': state.settings.gtadb = !state.settings.gtadb; save(); applyMapFilters(); break;
      case 'lm-cat': state.settings.lmCat = t.dataset.cat; state.settings.gtadb = true; save(); applyMapFilters(); break;
      case 'toggle-labels': state.settings.labels = !state.settings.labels; save(); applyMapStyle(); break;
      case 'toggle-minimap': state.settings.minimap = !state.settings.minimap; save(); applyMapStyle(); break;
      case 'toggle-spoilers':
        state.settings.spoilers = !state.settings.spoilers; save(); applyMapStyle();
        if (state.selected) openSheet(state.selected);
        renderSecretPlaces(); renderTrophies();
        break;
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
      case 'show-cat': {
        // Desde la Guía: solo esa capa en el mapa, con toda Leonida a la vista
        const c = CAT.get(t.dataset.cat);
        if (!c) break;
        closeModals(); switchTab('mapa'); $('search-results').hidden = true; $('map-search').value = ''; runSearch('');
        state.mapCounty = 'Todos'; state.mapCat = c.id; applyMapFilters();
        requestAnimationFrame(() => map.fitAll());
        toast(`${c.icon} Solo ${c.id.toLowerCase()} en el mapa · cámbialo en Filtros`); break;
      }
      case 'zoom-in': map.zoomBy(1.6); break;
      case 'zoom-out': map.zoomBy(1 / 1.6); break;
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
      case 'goto-card': {
        const [cat] = id.split(':');
        $('search-results').hidden = true; $('map-search').value = ''; runSearch(''); $('map-search').blur();
        if (!D.catalog[cat]) break;
        state.baseCat = cat; renderBase(); switchTab('base');
        const card = $('base-grid').querySelector(`[data-card="${CSS.escape(id)}"]`);
        if (card) {
          card.scrollIntoView({ block: 'center' });
          card.classList.remove('is-flash'); void card.offsetWidth; card.classList.add('is-flash');
        }
        break;
      }
      case 'goto-area':
        closeModals(); switchTab('mapa'); $('search-results').hidden = true; $('map-search').value = ''; runSearch('');
        requestAnimationFrame(() => map.flyTo(+t.dataset.x, +t.dataset.y, 0.3)); break;
      case 'radar-filter': state.radarFilter = t.dataset.f; renderRadar(); break;
      case 'secret-view': setSecretView(t.dataset.view); break;
      case 'check-status': state.checkStatus = t.dataset.status; setSegment('[data-action="check-status"]', 'status', state.checkStatus); renderChecklist(); break;
      case 'progress-view': setProgressView(t.dataset.view); save(); if (state.tab === 'checklist') $('tab-checklist').scrollTop = 0; break;
      case 'tro-status': state.troStatus = t.dataset.status; setSegment('[data-action="tro-status"]', 'status', state.troStatus); renderTrophies(); break;
      case 'tro-group': state.troGroup = t.dataset.group; renderTrophies(); break;
      case 'tro-open': toggleTrophyOpen(id, t); break;
      case 'toggle-trophy': toggleTrophy(id, !!t.closest('#tro-list')); break;
      case 'goto-trophy':
      case 'open-plat':
        closeModals(); $('search-results').hidden = true;
        if (t.closest('#search-results')) { $('map-search').value = ''; runSearch(''); $('map-search').blur(); }
        if (a === 'goto-trophy') gotoTrophy(id);
        else { switchTab('checklist'); setProgressView('platino'); save(); $('tab-checklist').scrollTop = 0; }
        break;
      case 'base-tab': state.baseCat = t.dataset.cat; renderBase(); switchTab('base'); break;
      case 'export': exportJson(); break;
      case 'ask-reset': openModal('reset-modal'); break;
      case 'do-reset': state.discovered.clear(); state.visited.clear(); state.trophies.clear(); save(); syncAll(); closeModals(); toast('Progreso borrado'); break;
      case 'close-modal': closeModals(); break;
      case 'reload-app': location.reload(); break;
      case 'base-cat': {
        state.baseCat = t.dataset.cat; renderBase();
        const grid = $('base-grid');
        if (grid.getBoundingClientRect().top < 0) grid.scrollIntoView({ block: 'start' });
        break;
      }
      default: break;
    }
  });

  MODALS.forEach((id) => {
    $(id).addEventListener('click', (e) => { if (e.target.id === id) closeModals(); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('search-results').hidden) { $('search-results').hidden = true; return; }
    if (MODALS.some((id) => !$(id).hidden)) { closeModals(); return; }
    closeSheet();
  });

  $('time-slider').addEventListener('input', (e) => { state.minutes = +e.target.value; renderTime(); renderRadar(); });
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
  buildMapBars();
  if (state.settings.player) map.setPlayer(state.settings.player.x, state.settings.player.y);
  applyMapStyle(); applyMapFilters();
  map.preloadTiles(2);
  $('info-lm-count').textContent = fmtN(map.landmarks.length);
  document.body.classList.add('on-map');
  updateCoords(map.player.x, map.player.y);
  setSecretView('eggs');
  if (!TR) $('pv-plat').parentElement.hidden = true;
  renderPlatPlan();
  setProgressView(state.settings.progView);
  syncAll();
  if (!state.settings.splashSeen) $('splash').hidden = false;
  else showHint();
  const initial = (location.hash || '').slice(1);
  if (initial === 'platino' && TR) { setProgressView('platino'); switchTab('checklist'); }
  else if (initial && initial !== 'mapa') switchTab(initial);

  /* ============================ Service Worker ============================ */
  // La app se sirve desde caché (funciona sin conexión). Cuando llega una versión nueva,
  // el SW nuevo toma el control: si la app se acaba de abrir se recarga sola; si no,
  // aparece una barra fija «Actualizar».
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    const t0 = Date.now(), hadCtrl = !!navigator.serviceWorker.controller;
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadCtrl || reloading) return; // primera instalación: nada que actualizar
      if (Date.now() - t0 < 20000 && !state.selected) { reloading = true; location.reload(); return; }
      $('update-bar').hidden = false;
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }).then((reg) => {
        // En iOS la app puede quedarse abierta días: buscar versión nueva al volver a ella
        document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => null); });
      }).catch(() => { /* sin SW: la app sigue funcionando online */ });
    });
  }

  // API mínima: depuración en consola y botón «Atrás» de la app nativa (MainActivity)
  window.ViceHub = { state, map, back };
})();
