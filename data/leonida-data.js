/*
 * VICE HUB — Base de datos curada de Leonida
 * ------------------------------------------------------------------
 * Guía independiente y no oficial creada por fans. Sin afiliación con
 * Rockstar Games ni Take-Two Interactive.
 *
 * Origen de cada dato:
 *  - Coordenadas (x, y) y nombres de lugar marcados con `anchor: 'L###'`
 *    proceden de GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org
 *    (GTADB.org y colaboradores). `anchor: 'label:Nombre'` = centroide de
 *    región/distrito del mismo dataset (posición aproximada).
 *  - Condados: los 5 que usa GTADB ("..., X County"). La asignación de
 *    regiones a condados se deriva por proximidad (estimación).
 *  - Secretos, horarios, clima, recompensas, precios y estadísticas:
 *    ESTIMACIÓN COMUNITARIA / ilustrativa. No confirmado oficialmente.
 *
 * Sistema de coordenadas: unidades de juego, x crece hacia el este y
 * y hacia el norte (igual que GTADB).
 */
(function () {
  'use strict';

  const COUNTIES = [
    { id: 'vice-dale', name: 'Vice-Dale', full: 'Vice-Dale County', emoji: '🌴', color: '#ec4899',
      sub: 'Vice City · Vice Beach · Port Vice City', cam: { x: 200, y: 400, zoom: 0.16 } },
    { id: 'leonard', name: 'Leonard', full: 'Leonard County', emoji: '🌾', color: '#f59e0b',
      sub: 'Lake Leonida · Belville · Waning Sands', cam: { x: -1100, y: 3900, zoom: 0.15 } },
    { id: 'kelly', name: 'Kelly', full: 'Kelly County', emoji: '🏁', color: '#fb923c',
      sub: 'Port Gellhorn · Ambrosia · Capri', cam: { x: -5200, y: 2900, zoom: 0.12 } },
    { id: 'mariana', name: 'Mariana', full: 'Mariana County', emoji: '🐊', color: '#2dd4bf',
      sub: 'Grassrivers · Hamlet · Leonida Keys', cam: { x: -3300, y: -4600, zoom: 0.1 } },
    { id: 'lummox', name: 'Lummox', full: 'Lummox County', emoji: '⛰️', color: '#60a5fa',
      sub: 'Mount Kalaga · Millport · Redhill', cam: { x: -3200, y: 7000, zoom: 0.16 } }
  ];

  const CATEGORIES = [
    { id: 'Misterios', color: '#ec4899', icon: '👁️', glyph: 'sparkle' },
    { id: 'Garajes', color: '#0ea5e9', icon: '🔧', glyph: 'car' },
    { id: 'Armas', color: '#ef4444', icon: '🎯', glyph: 'target' },
    { id: 'Eventos', color: '#f59e0b', icon: '🎉', glyph: 'flag' },
    { id: 'Propiedades', color: '#8b5cf6', icon: '🏠', glyph: 'key' }
  ];

  /* Categorías de la capa GTADB (códigos generados por tools/build_leonida_data.py) */
  const GTADB_CATS = {
    arm: { label: 'Armerías', color: '#dc2626', glyph: 'target' },
    gar: { label: 'Talleres', color: '#0891b2', glyph: 'car' },
    ref: { label: 'Refugios', color: '#7c3aed', glyph: 'key' },
    tra: { label: 'Transporte', color: '#2563eb', glyph: 'plane' },
    srv: { label: 'Servicios', color: '#6366f1', glyph: 'plus' },
    oci: { label: 'Ocio', color: '#f59e0b', glyph: 'star' },
    com: { label: 'Comida', color: '#f97316', glyph: 'food' },
    tie: { label: 'Tiendas', color: '#16a34a', glyph: 'cash' },
    hot: { label: 'Hoteles', color: '#db2777', glyph: 'bed' },
    nat: { label: 'Lugares notables', color: '#0d9488', glyph: 'diamond' },
    res: { label: 'Residencial', color: '#ca8a04', glyph: 'house' },
    ind: { label: 'Industria y oficinas', color: '#78716c', glyph: 'factory' },
    otr: { label: 'Otros', color: '#94a3b8', glyph: 'pin' }
  };

  const C = 'Estimación comunitaria · no confirmado oficialmente';

  const POIS = [
    // ---------------- MISTERIOS ----------------
    { id: 'poi-dexter', reelId: 'reel-dexter', category: 'Misterios', county: 'vice-dale',
      title: 'Edificio estilo Dexter (Ocean Beach)', district: 'Ocean Beach · Vice Beach',
      anchor: 'L20', anchorName: 'The Atoll, Ocean Beach', x: 1957, y: 1137,
      trigger: '02:00 – 04:00 · Despejado', reward: 'Trofeo + $15,000', claim: C,
      desc: 'Rumor viral: un balcón con persianas venecianas frente al mar esconde una caja tras el aire acondicionado.' },
    { id: 'poi-silenthill', reelId: 'reel-silenthill', category: 'Misterios', county: 'kelly',
      title: 'Motel con niebla (Port Gellhorn)', district: 'La Cascara Motel · Port Gellhorn',
      anchor: 'L806', anchorName: 'La Cascara Motel, Gellhorn Ave, Port Gellhorn', x: -6866, y: 3959,
      trigger: '03:00 – 04:30 · Niebla', reward: 'Linterna + cinta estática', claim: C,
      desc: 'Con niebla de madrugada, el hueco de escaleras del motel parecería cambiar y emitir estática por radio.' },
    { id: 'poi-garage', reelId: 'reel-garage', category: 'Misterios', county: 'vice-dale',
      title: 'Garaje secreto (Washington Beach)', district: 'The Zaffre · Washington Beach',
      anchor: 'L9', anchorName: 'The Zaffre, Washington Beach', x: 1851, y: 2054,
      trigger: '24/7 · Despejado', reward: 'Superdeportivo clásico', claim: C,
      desc: 'Montacargas camuflado tras un callejón Art Déco con un superdeportivo violeta. Sin confirmar.' },
    { id: 'poi-bigfoot', reelId: 'reel-bigfoot', category: 'Misterios', county: 'mariana',
      title: 'Criatura en Grassrivers', district: 'Humedales de Grassrivers (sur de Hamlet)',
      anchor: 'label:Grassrivers', anchorName: 'Grassrivers (centroide de distrito)', x: -3078, y: -4000,
      trigger: '01:00 – 04:00 · Tormenta', reward: 'Atuendo criptozoólogo + foto', claim: C,
      desc: 'Avistamiento comunitario de una silueta peluda entre los cipreses durante tormentas nocturnas.' },
    { id: 'poi-liberty', reelId: 'reel-liberty', category: 'Misterios', county: 'lummox',
      title: 'Cartel hacia Liberty City', district: 'Redhill · Mount Kalaga National Park',
      anchor: 'label:Redhill', anchorName: 'Redhill (centroide de distrito)', x: -3745, y: 7270,
      trigger: '24/7 · Despejado', reward: 'Chaqueta vintage + $10,000', claim: C,
      desc: 'Cartel vial desgastado al norte de Leonida que indicaría las millas hasta Liberty City.' },
    { id: 'poi-ufo-lake', reelId: 'reel-ufo', category: 'Misterios', county: 'leonard',
      title: 'Luces bajo Lake Leonida', district: 'Lake Leonida · Leonard County',
      anchor: 'L1000', anchorName: 'Lake Leonida, Leonard County', x: -1975, y: 4732,
      trigger: '00:00 – 03:30 · Despejado', reward: 'Componente espacial + $20,000', claim: C,
      desc: 'Resplandor cian sumergido en el centro del lago, visible desde barco de madrugada.' },
    { id: 'poi-ghost-bridge', category: 'Misterios', county: 'mariana',
      title: 'Eco en el puente de Key Lento', district: 'Bridge · Key Lento (Leonida Keys)',
      anchor: 'L825', anchorName: 'Bridge, Key Lento', x: -2293, y: -4769,
      trigger: '02:00 – 04:00 · Niebla', reward: 'Reloj náutico antiguo', claim: C,
      desc: 'Voces en frecuencia marítima bajo los pilares del puente que une el continente con los cayos.' },

    // ---------------- GARAJES ----------------
    { id: 'poi-garage-starfish', category: 'Garajes', county: 'vice-dale',
      title: 'Mansión con garaje (Starfish Island)', district: 'Starfish Island · Vice-Dale',
      anchor: 'L3284', anchorName: 'Residencia, Starfish Island', x: 845, y: 427,
      trigger: 'Disponible 24/7', reward: 'Garaje VIP (ilustrativo)', claim: C,
      desc: 'Residencia en la isla de Vice Bay conectada por puentes. Ubicación verificada en GTADB; garaje no confirmado.' },
    { id: 'poi-garage-vcia', category: 'Garajes', county: 'vice-dale',
      title: 'Hangar privado VCIA', district: 'Vice City International Airport',
      anchor: 'L216', anchorName: 'Autograph Hangar 2, VCIA', x: -2508, y: -92,
      trigger: 'Disponible 24/7', reward: 'Hangar aéreo (ilustrativo)', claim: C,
      desc: 'Hangar ejecutivo del Aeropuerto Internacional de Vice City.' },
    { id: 'poi-garage-raceway', category: 'Garajes', county: 'kelly',
      title: 'Boxes Gellhorn International Raceway', district: 'Port Gellhorn',
      anchor: 'L281', anchorName: 'Gellhorn International Raceway', x: -6733, y: 2325,
      trigger: 'Disponible 24/7', reward: 'Taller de competición (ilustrativo)', claim: C,
      desc: 'Circuito de alta velocidad de Port Gellhorn. Ubicación verificada en GTADB.' },
    { id: 'poi-garage-ambrosia', category: 'Garajes', county: 'kelly',
      title: 'Taller industrial Ambrosia', district: 'Ambrosia',
      anchor: 'L590', anchorName: 'Ambrosia Raceway Park', x: -2978, y: 4645,
      trigger: 'Disponible 24/7', reward: 'Blindaje pesado (ilustrativo)', claim: C,
      desc: 'Zona de motor junto al Ambrosia Raceway Park (marcado como no confirmado en GTADB).' },
    { id: 'poi-garage-keys', category: 'Garajes', county: 'mariana',
      title: "Brian's Boat Works & Marina", district: 'Key Lento · Leonida Keys',
      anchor: 'L326', anchorName: "Brian's Boat Works & Marina, Key Lento", x: -2539, y: -5858,
      trigger: 'Disponible 24/7', reward: 'Muelle de lanchas (ilustrativo)', claim: C,
      desc: 'Astillero y marina en Key Lento. Ubicación verificada en GTADB (accesible).' },

    // ---------------- ARMAS ----------------
    { id: 'poi-arma-rockridge', category: 'Armas', county: 'vice-dale',
      title: 'Ammu-Nation de Rockridge', district: 'Rockridge · Vice City',
      anchor: 'L1091', anchorName: 'Ammu-Nation?, Rockridge', x: -1246, y: 637,
      trigger: 'Horario comercial', reward: 'Armería (inventario no confirmado)', claim: C,
      desc: 'Armería accesible en Rockridge. GTADB la etiqueta con «?» (nombre por confirmar).' },
    { id: 'poi-arma-portvc', category: 'Armas', county: 'vice-dale',
      title: 'Contenedor en Port Vice City', district: 'Muelles · Port Vice City',
      anchor: 'L132', anchorName: 'Terminal, Port Vice City', x: 323, y: -468,
      trigger: '20:00 – 06:00', reward: 'Escopeta táctica (ilustrativo)', claim: C,
      desc: 'Rumor de contenedor de contrabando entre las grúas del puerto de cruceros y carga.' },
    { id: 'poi-arma-milezero', category: 'Armas', county: 'mariana',
      title: 'Mile Zero Air Station', district: 'Goose Key · Leonida Keys',
      anchor: 'L354', anchorName: 'Mile Zero Air Station, Goose Key', x: -6956, y: -6403,
      trigger: 'Zona restringida', reward: 'Arsenal militar (ilustrativo)', claim: C,
      desc: 'Base aérea en el extremo sur de los cayos. Ubicación verificada en GTADB.' },
    { id: 'poi-arma-redshaw', category: 'Armas', county: 'lummox',
      title: "Redshaw's Gas & General Store", district: 'Lummox County',
      anchor: 'L1676', anchorName: "Redshaw's Gas & General Store", x: -3162, y: 6973,
      trigger: 'Horario comercial', reward: 'Rifle de caza (ilustrativo)', claim: C,
      desc: 'Tienda rural con venta de armas cerca de Mount Kalaga (GTADB: no confirmado).' },

    // ---------------- EVENTOS ----------------
    { id: 'poi-ev-oceanbeach', category: 'Eventos', county: 'vice-dale',
      title: 'Car meet nocturno en Ocean Beach', district: 'Ocean Beach · Vice Beach',
      anchor: 'label:Ocean Beach', anchorName: 'Ocean Beach (centroide)', x: 1709, y: 777,
      trigger: '21:00 – 04:00 · Despejado', reward: '+$25,000 (ilustrativo)', claim: C,
      desc: 'Concentración de deportivos con neón frente a los hoteles Art Déco.' },
    { id: 'poi-ev-airboat', category: 'Eventos', county: 'mariana',
      title: 'Hidrodeslizadores en Grassrivers', district: 'Grassrivers Visitor Center',
      anchor: 'L625', anchorName: 'Grassrivers Visitor Center, Mariana County', x: -2671, y: -4756,
      trigger: '10:00 – 19:00', reward: 'Airboat (ilustrativo)', claim: C,
      desc: 'Carrera por los canales de manglar. Centro de visitantes verificado en GTADB.' },
    { id: 'poi-ev-mudclub', category: 'Eventos', county: 'kelly',
      title: 'Thrillbilly Mud Club', district: 'Route 32 · Kelly County',
      anchor: 'L512', anchorName: 'Thrillbilly Mud Club, Route 32', x: -4007, y: 4756,
      trigger: 'Disponible 24/7', reward: '4x4 off-road (ilustrativo)', claim: C,
      desc: 'Circuito de barro y monster trucks. Ubicación verificada en GTADB.' },
    { id: 'poi-ev-hamlet', category: 'Eventos', county: 'mariana',
      title: 'Noche en Hamlet (Beacon)', district: 'Hamlet · Mariana County',
      anchor: 'L257', anchorName: 'Beacon, Hamlet', x: -2613, y: -3460,
      trigger: '19:00 – 02:00', reward: '+$12,000 + pista (ilustrativo)', claim: C,
      desc: 'Cine/teatro local de Hamlet donde circulan rumores sobre los humedales del sur.' },

    // ---------------- PROPIEDADES ----------------
    { id: 'poi-prop-malibu', category: 'Propiedades', county: 'vice-dale',
      title: 'Malibu (Ocean Beach)', district: 'Ocean Beach · Vice Beach',
      anchor: 'L2159', anchorName: 'Malibu, Ocean Beach', x: 1808, y: -105,
      trigger: 'Ingreso pasivo', reward: 'Negocio (ilustrativo)', claim: C,
      desc: 'Local «Malibu» en Ocean Beach. Su uso como negocio adquirible no está confirmado.' },
    { id: 'poi-prop-laperle', category: 'Propiedades', county: 'vice-dale',
      title: 'Apartamento en La Perle', district: 'La Perle · Vice City',
      anchor: 'L171', anchorName: 'Residencia, La Perle', x: -826, y: 1415,
      trigger: 'Disponible 24/7', reward: 'Garaje (ilustrativo)', claim: C,
      desc: 'Bloque residencial de La Perle, al norte de Downtown.' },
    { id: 'poi-prop-sugar', category: 'Propiedades', county: 'kelly',
      title: 'Ingenio azucarero Allied Crystal', district: 'Ambrosia',
      anchor: 'L399', anchorName: 'Sugar Mill, Allied Crystal, Ambrosia', x: -3017, y: 3347,
      trigger: 'Ingreso pasivo', reward: 'Industria (ilustrativo)', claim: C,
      desc: 'Complejo azucarero de Ambrosia rodeado de cañaverales. Ubicación verificada en GTADB.' },
    { id: 'poi-prop-jason', category: 'Propiedades', county: 'mariana',
      title: 'Casa de Jason (Key Lento)', district: 'Key Lento · Leonida Keys',
      anchor: 'L266', anchorName: "Jason's House, Key Lento", x: -2352, y: -5530,
      trigger: 'Refugio', reward: 'Refugio de la historia', claim: 'Refugio marcado en GTADB (#safehouse)',
      desc: 'Casa de Jason en Key Lento, marcada como refugio accesible en GTADB.' }
  ];

  const REELS = [
    { id: 'reel-dexter', poiId: 'poi-dexter', county: 'vice-dale', art: 'dexter',
      shortTitle: 'UN EDIFICIO DE SERIE EN OCEAN BEACH', title: 'Edificio estilo Dexter',
      startH: 2, endH: 4, reqWeather: 'Despejado', windowLabel: '02:00 – 04:00 · Despejado',
      summary: 'Balcón con persianas frente al mar y caja oculta tras el aire acondicionado.',
      steps: ['Ve a The Atoll (Ocean Beach) entre 02:00 y 04:00 con cielo despejado.',
        'Sube por la escalera exterior al segundo piso.',
        'Inspecciona la ventana entreabierta.'] },
    { id: 'reel-silenthill', poiId: 'poi-silenthill', county: 'kelly', art: 'silenthill',
      shortTitle: 'UN MOTEL QUE SE VUELVE NIEBLA', title: 'Motel con niebla (Port Gellhorn)',
      startH: 3, endH: 4.5, reqWeather: 'Niebla', windowLabel: '03:00 – 04:30 · Niebla',
      summary: 'Con niebla, el hueco de escaleras del La Cascara Motel cambia y emite estática.',
      steps: ['Llega al La Cascara Motel con niebla de madrugada.',
        'Entra al hueco de escaleras con la radio encendida.',
        'Sube al último nivel.'] },
    { id: 'reel-garage', poiId: 'poi-garage', county: 'vice-dale', art: 'garage',
      shortTitle: 'UN GARAJE SECRETO EN VICE BEACH', title: 'Garaje secreto (Washington Beach)',
      startH: 0, endH: 24, reqWeather: 'Despejado', windowLabel: '24/7 · Despejado',
      summary: 'Montacargas camuflado tras un callejón Art Déco con un superdeportivo violeta.',
      steps: ['Entra al callejón trasero de The Zaffre (Washington Beach).',
        'Puentea el panel eléctrico junto al portón.',
        'Baja por la rampa subterránea.'] },
    { id: 'reel-bigfoot', poiId: 'poi-bigfoot', county: 'mariana', art: 'bigfoot',
      shortTitle: 'CRIATURA PELUDA EN GRASSRIVERS', title: 'Criatura en Grassrivers',
      startH: 1, endH: 4, reqWeather: 'Tormenta', windowLabel: '01:00 – 04:00 · Tormenta',
      summary: 'Silueta peluda entre los cipreses iluminada por relámpagos.',
      steps: ['Explora Grassrivers, al sur de Hamlet, durante una tormenta nocturna.',
        'Sigue las huellas junto al canal.',
        'Fotografía la silueta sin disparar.'] },
    { id: 'reel-liberty', poiId: 'poi-liberty', county: 'lummox', art: 'liberty',
      shortTitle: 'CARTEL QUE APUNTA A LIBERTY CITY', title: 'Cartel hacia Liberty City',
      startH: 0, endH: 24, reqWeather: 'Despejado', windowLabel: '24/7 · Despejado',
      summary: 'Cartel vial oxidado al norte de Leonida con las millas a Liberty City.',
      steps: ['Conduce hacia Redhill, al norte de Mount Kalaga.',
        'Detente junto al cartel verde al borde del bosque.',
        'Interactúa con el poste.'] },
    { id: 'reel-ufo', poiId: 'poi-ufo-lake', county: 'leonard', art: 'ufo',
      shortTitle: 'LUCES BAJO LAKE LEONIDA', title: 'Luces bajo Lake Leonida',
      startH: 0, endH: 3.5, reqWeather: 'Despejado', windowLabel: '00:00 – 03:30 · Despejado',
      summary: 'Resplandor cian sumergido en el centro de Lake Leonida.',
      steps: ['Navega al centro de Lake Leonida entre 00:00 y 03:30.',
        'Sumérgete sobre el haz luminoso.',
        'Escanea el objeto.'] }
  ];

  /* Catálogo ilustrativo: nombres de la saga GTA; estadísticas y precios NO oficiales. */
  const CATALOG = {
    vehiculos: [
      { id: 'db-cheetah', poiId: 'poi-garage', name: 'Cheetah Classic', subtitle: 'Superdeportivo · V12',
        spawn: 'Garaje secreto, Washington Beach', price: '$420,000',
        stats: [['Velocidad', 94], ['Aceleración', 91], ['Agarre', 89], ['Blindaje', 60]] },
      { id: 'db-banshee', poiId: 'poi-ev-oceanbeach', name: 'Banshee', subtitle: 'Deportivo · V10',
        spawn: 'Car meet, Ocean Beach', price: '$680,000',
        stats: [['Velocidad', 97], ['Aceleración', 95], ['Agarre', 86], ['Blindaje', 62]] },
      { id: 'db-airboat', poiId: 'poi-ev-airboat', name: 'Airboat de pantano', subtitle: 'Hidrodeslizador',
        spawn: 'Grassrivers Visitor Center', price: '$145,000',
        stats: [['Velocidad', 78], ['Aceleración', 92], ['Agarre', 85], ['Blindaje', 52]] },
      { id: 'db-riata', poiId: 'poi-ev-mudclub', name: 'Riata 4x4', subtitle: 'Off-road · suspensión alta',
        spawn: 'Thrillbilly Mud Club', price: '$310,000',
        stats: [['Velocidad', 81], ['Aceleración', 88], ['Agarre', 95], ['Blindaje', 86]] }
    ],
    armas: [
      { id: 'db-carbine', poiId: 'poi-arma-rockridge', name: 'Carabina modular', subtitle: 'Rifle de asalto',
        spawn: 'Ammu-Nation de Rockridge', price: '$34,000',
        stats: [['Daño', 84], ['Cadencia', 87], ['Alcance', 81], ['Precisión', 90]] },
      { id: 'db-sniper', poiId: 'poi-arma-milezero', name: 'Francotirador pesado', subtitle: 'Largo alcance',
        spawn: 'Mile Zero Air Station', price: '$58,000',
        stats: [['Daño', 99], ['Cadencia', 34], ['Alcance', 99], ['Precisión', 97]] },
      { id: 'db-shotgun', poiId: 'poi-arma-portvc', name: 'Escopeta táctica', subtitle: 'Corta distancia',
        spawn: 'Port Vice City', price: '$24,500',
        stats: [['Daño', 95], ['Cadencia', 66], ['Alcance', 42], ['Precisión', 60]] },
      { id: 'db-hunting', poiId: 'poi-arma-redshaw', name: 'Rifle de caza', subtitle: 'Cerrojo',
        spawn: "Redshaw's General Store", price: '$12,800',
        stats: [['Daño', 88], ['Cadencia', 28], ['Alcance', 90], ['Precisión', 92]] }
    ],
    propiedades: [
      { id: 'db-malibu', poiId: 'poi-prop-malibu', name: 'Malibu', subtitle: 'Club · Ocean Beach',
        spawn: 'Ocean Beach', price: '$1,450,000',
        stats: [['Ingreso', 97], ['Garaje', 70], ['Acceso marítimo', 78], ['Seguridad', 85]] },
      { id: 'db-laperle', poiId: 'poi-prop-laperle', name: 'Apartamento La Perle', subtitle: 'Residencial',
        spawn: 'La Perle, Vice City', price: '$850,000',
        stats: [['Ingreso', 40], ['Garaje', 82], ['Acceso marítimo', 50], ['Seguridad', 76]] },
      { id: 'db-sugar', poiId: 'poi-prop-sugar', name: 'Ingenio Allied Crystal', subtitle: 'Industria · Ambrosia',
        spawn: 'Ambrosia', price: '$1,150,000',
        stats: [['Ingreso', 88], ['Garaje', 82], ['Acceso marítimo', 30], ['Seguridad', 84]] },
      { id: 'db-jason', poiId: 'poi-prop-jason', name: 'Casa de Jason', subtitle: 'Refugio · Key Lento',
        spawn: 'Key Lento', price: 'Historia',
        stats: [['Ingreso', 0], ['Garaje', 40], ['Acceso marítimo', 95], ['Seguridad', 55]] }
    ]
  };

  window.LEONIDA_DATA = Object.freeze({
    version: '2.1.0',
    disclaimer: 'Guía independiente y no oficial creada por fans, sin afiliación con Rockstar Games ni Take-Two Interactive.',
    counties: COUNTIES, categories: CATEGORIES, gtadbCats: GTADB_CATS,
    pois: POIS, reels: REELS, catalog: CATALOG
  });
})();
