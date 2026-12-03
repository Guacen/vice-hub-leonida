/* Vice Hub — Guía de Leonida (GTA VI, lanzado el 19-11-2026 en PS5 y Xbox Series X|S).
 * Textos propios en español redactados a partir de medios y guías de la comunidad
 * (enlazados en «src»). Son datos de juego resumidos, no copias. Cuando las fuentes
 * discrepan se indica. Puede cambiar con parches del juego.
 * Estructura:
 *   types   → qué es / qué hacer / qué encontrar por tipo de lugar (según etiquetas GTADB)
 *   tags    → etiqueta de función GTADB (#guns, #clothes…) → tipo
 *   cats    → categoría Vice Hub → tipo por defecto
 *   regions → las 6 regiones de Leonida
 *   chars   → personajes vinculados a lugares (@bret, @moses…)
 *   places  → notas concretas por id de GTADB (L123)
 *   secrets → misterios y objetos ocultos; la app los muestra tras un spoiler
 */
window.LEONIDA_GUIDE = {
  version: "1.1.0",
  updated: "2026-12-03",
  note: "Guía comunitaria basada en medios y guías publicadas tras el lanzamiento. Las cifras (precios, recuentos) varían entre fuentes y pueden cambiar con parches: compruébalas en el juego.",
  src: {
    gtadb: ["GTA VI Landmarks Data (GTADB, CC BY 4.0)", "https://map.gtadb.org"],
    gs_dexter: ["GameSpot — Cómo encontrar el apartamento de Dexter", "https://www.gamespot.com/articles/how-to-find-dexter-morgans-apartment-in-gta-6/"],
    ig_dexter: ["Insider Gaming — Apartamento de Dexter Morgan", "https://insider-gaming.com/dexter-morgans-apartment-gta-6/"],
    bb_dexter: ["Beebom — Easter eggs de Dexter", "https://beebom.com/gta-6-dexter-easter-eggs/"],
    ds_silent: ["DualShockers — Referencia a Silent Hill", "https://www.dualshockers.com/gta-6-silent-hill-reference/"],
    fx_eggs: ["Fextralife Wiki — Secretos y easter eggs", "https://gta6.wiki.fextralife.com/All_Secrets_and_Easter_Eggs_in_GTA_6"],
    dx_nest: ["Dexerto — Nido de huevos de Pascua", "https://www.dexerto.com/wikis/gta-6/easter-eggs/easter-egg-nest-easter-egg/"],
    cb_eggs: ["ComicBook — Easter eggs tras el lanzamiento", "https://comicbook.com/gaming/list/5-most-exciting-gta-6-easter-eggs-players-have-found-after-launch-day/"],
    sk_cryptid: ["Sportskeeda — Críptidos y lugares inquietantes", "https://www.sportskeeda.com/gta/7-creepiest-locations-cryptid-sightings-gta-6"],
    gside_eggs: ["GTA Side — Easter eggs encontrados", "https://gtaside.com/tips/gta6/easter-eggs/"],
    tb_eggs: ["The Tech Basket — OVNI, Skunk Ape y más", "https://www.thetechbasket.com/gta-6-easter-eggs-secrets/"],
    fil_scoop: ["Found in Leonida — Contenedores SCOOP de Port Vice City", "https://foundinleonida.com/en/location/contenedores-port-vice-city"],
    gb_scoop: ["GTABase — Mapa de contenedores SCOOP", "https://www.gtabase.com/gta-6/map/?feature=scoop-container"],
    gr_garages: ["Game Rant — Comprar garajes (trofeo Little Boxes)", "https://gamerant.com/gta-6-store-cars-garage-little-boxes/"],
    sk_garages: ["Sportskeeda — Garajes y precios", "https://www.sportskeeda.com/esports/gta-6-all-garage-locations-prices"],
    mob_garages: ["Mobalytics — Garajes: ubicaciones y precios", "https://mobalytics.gg/gamebase/guides/grand-theft-auto-6-garages-locations-prices"],
    gb_garages: ["GTABase — Cómo desbloquear garajes", "https://www.gtabase.com/gta-6/articles/how-to-unlock-garages-in-gta-6"],
    sk_house: ["Sportskeeda — ¿Se pueden comprar casas?", "https://www.sportskeeda.com/gta/can-you-buy-house-gta-6"],
    bb_safe: ["Beebom — Refugios de GTA 6", "https://beebom.com/gta-6-safehouse-locations/"],
    ig_safe: ["iGeeksBlog — Refugios y cómo se desbloquean", "https://www.igeeksblog.com/gta-6-safehouse-locations/"],
    gb_daily: ["GTABase — Misión Daily Driver", "https://www.gtabase.com/gta-6/missions/daily-driver"],
    ppx_daily: ["PowerPyx — Daily Driver (Moses)", "https://www.powerpyx.com/gta-6-daily-driver-steal-the-crawler-for-moses-walkthrough/"],
    grd_act: ["GamesRadar — Actividades secundarias", "https://www.gamesradar.com/games/grand-theft-auto/gta-6-side-activities/"],
    sk_act: ["Sportskeeda — Actividades: baloncesto, kayak, gimnasio…", "https://www.sportskeeda.com/gta/all-side-activities-gta-6-basketball-kayaking-gym"],
    gr_fish: ["Game Rant — Pesca y caza", "https://gamerant.com/gta-6-side-activities-fishing-hunting/"],
    gb_range: ["GTABase — Galerías de tiro", "https://www.gtabase.com/gta-6/map/?feature=shooting-range"],
    kg_range: ["KeenGamer — Galerías de tiro y medallas", "https://www.keengamer.com/articles/guides/gta-6-all-shooting-range-locations-and-gold-medals/"],
    gb_golf: ["GTABase — Golf", "https://www.gtabase.com/gta-6/map/?feature=golf"],
    ath_sports: ["Athlon Sports — Deportes incluidos", "https://athlonsports.com/sports-video-games/gta-6-sports-activities-list"],
    gf_strip: ["Gfinity — Clubes: precios y qué hacer", "https://www.gfinityesports.com/article/gta-6-strip-clubs-locations-prices-and-everything-you-can-do-inside"],
    gb_club: ["GTABase — Discotecas", "https://www.gtabase.com/gta-6/map/?feature=nightclub"],
    t4g_bars: ["Tech4Gamers — Bares y bebidas", "https://gta.tech4gamers.com/gta-6/guides/bar-locations/"],
    gf_shops: ["Gfinity — Todas las tiendas y negocios", "https://www.gfinityesports.com/article/gta-6-store-guide-every-confirmed-shop-and-business"],
    ol_clothes: ["Output Lag — Ropa, máscaras y cortes de pelo", "https://outputlag.com/guides/gta-6-clothes-masks-haircuts/"],
    gs_outfits: ["GameSpot — Conjuntos de Jason y Lucia", "https://www.gamespot.com/articles/gta-6-outfits-jason-lucia-other-characters/"],
    gr_ue: ["Game Rant — Tiendas exclusivas de la Ultimate Edition", "https://gamerant.com/gta-6-ultimate-edition-exclusive-shops/"],
    grd_ue: ["GamesRadar — Contenido de la Ultimate Edition", "https://www.gamesradar.com/games/grand-theft-auto/gta-6-ultimate-edition-pre-order-bonuses/"],
    ol_rob: ["Output Lag — Atracos a tiendas y bancos", "https://outputlag.com/guides/gta-6-how-to-rob-stores-heists/"],
    gh_rob: ["Grand Heists — Atracos a tiendas", "https://grandheists.com/robberies/stores/"],
    ppx_yas: ["PowerPyx — Yasmani Cabrera", "https://www.powerpyx.com/gta-6-yasmani-cabrera-character/"],
    ol_yas: ["Output Lag — Trabajos de Yasmani", "https://outputlag.com/guides/gta-6-yasmani-jobs/"],
    s4g_bret: ["Space4Games — Bret Vogel y la caza", "https://space4games.com/en/games-en/gta-6-bret-vogel-hunting-killtelligence-guide/"],
    mf_hunt: ["MetaForge — Guía de caza", "https://metaforge.app/gta-6/gta-6-hunting-guide"],
    gb_strangers: ["GTABase — Strangers & Freaks", "https://www.gtabase.com/gta-6/strangers-missions/"],
    al_strangers: ["AlcastHQ — Strangers and Freaks", "https://alcasthq.com/gta-6-strangers-and-freaks/"],
    gb_chars: ["GTABase — Personajes", "https://www.gtabase.com/gta-6/characters/"],
    tw_chars: ["TechWiser — Todos los personajes", "https://techwiser.com/gta-6-all-characters/"],
    tw_missions: ["TechWiser — Todas las misiones", "https://techwiser.com/gta-6-missions/"],
    ol_chars: ["Output Lag — Personajes", "https://outputlag.com/guides/gta-6-characters/"],
    gh_brian: ["GTA6.house — Brian Heder", "https://gta6.house/library/characters/brian-heder"],
    gp_racing: ["GTA Playbook — Carreras y Yago", "https://gtaplaybook.com/gta6/guides/racing/"],
    svg_map: ["SVG — Lugares clave de Leonida", "https://www.svg.com/2321415/gta-6-map-guide-key-locations-leonida-secrets/"],
    gg_regions: ["games.gg — Regiones y rutas de Leonida", "https://games.gg/grand-theft-auto-vi/guides/grand-theft-auto-6-leonida-map-guide-regions-routes/"],
    mmo_map: ["MMO Culture — Regiones, distritos y lugares", "https://mmoculture.com/tips-guides/gta-6-map-guide/"],
    dots_travel: ["Dot Esports — Viaje rápido: taxis, RydeMe, bus y tren", "https://dotesports.com/gta/guides/gta-6-fast-travel"],
    gfi_travel: ["Gfinity — Opciones de transporte", "https://www.gfinityesports.com/article/gta-6-can-you-fast-travel-all-transit-options-explained"],
    boss_wanted: ["GTA Boss — Nivel de búsqueda", "https://www.gtaboss.gg/gta-6/guides/gta-6-wanted-system"],
    t4g_pns: ["Tech4Gamers — Pay 'n' Spray", "https://gta.tech4gamers.com/gta-6/properties/pay-n-spray/"],
    tgw_gas: ["The Games Wiki — Gasolineras", "https://thegameswiki.com/gta6/wiki/gas-stations"],
    ns_food: ["Nerd Snack — Comida y restaurantes", "https://nerdsnack.com/gta-6-food-restaurants/"],
    g6l_food: ["GTA6 Land — Comida, peso y salud", "https://gta6land.com/en/features/food-and-health"],
    dots_air: ["Dot Esports — Aviones, cazas y helicópteros", "https://dotesports.com/gta/guides/all-types-of-aircraft-in-gta-6-planes-jets-choppers"],
    kg_air: ["KeenGamer — Cómo conseguir un caza", "https://www.keengamer.com/articles/guides/gta-6-how-to-get-a-fighter-jet-plane-and-helicopter/"],
    hc_race: ["HotCars — Circuito, Mud Club y calles", "https://www.hotcars.com/gta-6-has-a-real-racetrack-a-mud-club-and-plenty-of-supercar-streets/"],
    gtag_races: ["gta.guide — Todas las carreras", "https://gta.guide/gta-6/guides/all-races"],
    fb_boats: ["FinalBoss — Barcos, marinas y motos de agua", "https://finalboss.io/gta-6-boats-marinas-jet-skis"],
    waink: ["GTA VI Tracker — Guía de WAiNK", "https://gta6playertracker.com/en/encyclopedia/guides/waink-locations-guide"],
    gl_collect: ["GameLeap — Coleccionables y 100 %", "https://www.gameleap.com/articles/gta-6-all-collectibles-and-what-you-need-for-100-completion"],
    gtag_100: ["gta.guide — 100 % de compleción", "https://gta.guide/gta-6/guides/100-percent-completion"],
    egm_lockup: ["eGamers — Código del Brian's Lockup", "https://egamers.io/gta-6-brians-lockup-keypad-code-7700/"],
    ppx_labfees: ["PowerPyx — Misión «Lab Fees» (Collect Brian's Rent)", "https://powerpyx.com/gta-6-lab-fees-collect-brians-rent-walkthrough"],
    vgc_labfees: ["VGC — Misión «Lab Fees»", "https://www.videogameschronicle.com/guide/gta-6-lab-fees-mission-walkthrough/"],
    bb_labfees: ["Beebom — «Lab Fees» y el perista de Brian", "https://beebom.com/gta-6-lab-fees-mission/"],
    wiki_stash: ["GTA Wiki — Jason's Stash", "https://gta.wiki/w/The_Stash"],
    vgc_stash: ["VGC — Recuperar el alijo de Jason", "https://www.videogameschronicle.com/guide/gta-6-recover-jasons-stash-grand-theft-auto/"],
    mf_rainy: ["MetaForge — «Rainy Day Fund» de la casa de Jason", "https://metaforge.app/gta-6/gta-6-jasons-house-rainy-day-fund"],
    ig_return: ["Insider Gaming — Qué pasa si vuelves a la casa de Jason", "https://insider-gaming.com/jasons-house-gta-6-what-happens-return/"],
    esg_return: ["esports.gg — ¿Se puede volver a la casa de Jason?", "https://esports.gg/guides/grand-theft-auto-6/can-you-return-to-jasons-key-lento-house-in-gta-6/"],
    rb_eggs: ["Red Bull — Easter eggs de GTA 6", "https://www.redbull.com/ca-en/gta-6-easter-eggs"],
    mob_eggs: ["Mobalytics — Easter eggs de GTA 6", "https://mobalytics.gg/gamebase/guides/grand-theft-auto-6-easter-eggs"],
    gtm_eggs: ["GamerTag Mythras — Easter eggs y dónde encontrarlos", "https://gamertagmythras.com/blog/gta-6/gta-6-easter-eggs-secrets"],
    tl_eggs: ["The Loadout — 23 secretos de Leonida", "https://theloadout.com/gta-6-easter-eggs-23-secrets-players-have-found-in-leonida"],
    fb_keys: ["FinalBoss — Leonida Keys: secretos de Key Lento", "https://finalboss.io/gta-6-leonida-keys-locations"],
    tgw_keylento: ["The Games Wiki — Key Lento", "https://thegameswiki.com/gta6/wiki/key-lento"],
    kg_mandy: ["KeenGamer — Casa de Mandy y secretos ocultos (ES)", "https://www.keengamer.com/es/articulos/guias/gta-vi-ubicacion-de-la-casa-de-mandy-y-secretos-ocultos/"],
    bb_mandy: ["Beebom — Casa de Mandy: ubicación y qué pasa si vas", "https://beebom.com/gta-6-mandy-house-location/"],
    dx_mandy: ["Dexerto — La teoría de los jugadores sobre Mandy", "https://www.dexerto.com/gta/gta-6-players-are-thirsting-over-character-who-might-actually-be-a-serial-killer-3429730/"],
    dx_scarface: ["Dexerto — Easter egg de Scarface", "https://www.dexerto.com/wikis/gta-6/easter-eggs/scarface/"],
    htr_scarface: ["Hold to Reset — Easter eggs de Scarface", "https://holdtoreset.com/where-to-find-the-scarface-easter-eggs-in-gta-6/"],
    vgc_marbelle: ["VGC — Marbelle Hotel: ubicación y código de la caja fuerte", "https://www.videogameschronicle.com/guide/gta-6-marbelle-hotel-location-and-safe-code-how-to-find-the-silent-hill-easter-egg/"],
    pn_marbelle: ["PlayNews — Caja fuerte del Marbelle Hotel (ES)", "https://www.playnews.gg/es/guias/codigo-de-la-caja-fuerte-del-marbelle-hotel-en-gta-6-donde-encontrarlo-y-que-contiene-easter-egg-de-silent-hill"],
    vgc_bunker: ["VGC — Búnkeres del presidente: códigos y recompensas", "https://www.videogameschronicle.com/guide/gta-6-presidents-bunker-questline-walkthrough-all-locations-codes-puzzles-and-rewards/"],
    gb_bunker: ["GTABase — Los búnkeres del presidente Russo (ES)", "https://www.gtabase.com/es/gta-6/strangers/president-russos-bunkers"],
    bb_tank: ["Beebom — Tanque gratis en el búnker secreto", "https://beebom.com/gta-6-free-tank-secret-bunker-location/"],
    pcg_ufo: ["PC Gamer — El misterio de la casa del OVNI", "https://pcgamer.com/games/grand-theft-auto/the-5-year-long-mystery-of-the-ufo-house-has-finally-been-solved-in-gta-6-but-one-npc-knows-too-much"],
    dx_npc: ["Dexerto — El NPC consciente (casa de San Andreas)", "https://www.dexerto.com/wikis/gta-6/easter-eggs/self-aware-npc-easter-egg-san-andreas-house/"],
    dx_ufohouse: ["Dexerto — Easter egg de la casa OVNI", "https://www.dexerto.com/wikis/gta-6/easter-eggs/ufo-house-easter-egg/"],
    mf_vercetti: ["MetaForge — ¿Se puede entrar en Vercetti Estate?", "https://metaforge.app/gta-6/gta-6-vercetti-estate-can-you-go-inside"],
    gbm_vercetti: ["GTA Boom — Cómo encontrar Vercetti Estate", "https://www.gtaboom.com/how-to-find-the-vercetti-estate-in-gta-6-a2d6"],
    dx_dexter2: ["Dexerto — Apartamento de Dexter: el kit y el barco", "https://www.dexerto.com/gta/gta-6-players-find-dexters-apartment-serial-killer-kit-and-can-even-steal-his-boat-3429888/"],
    vgc_safes: ["VGC — Todas las cajas fuertes y sus códigos", "https://www.videogameschronicle.com/guide/gta-6-safe-codes-every-safe-combination-location/"],
    dx_safes: ["Dexerto — Códigos y cajas fuertes", "https://www.dexerto.com/wikis/gta-6/safe-codes-and-locations/"],
    tb_safe: ["Technobezz — Código 44017 de la caravana", "https://www.technobezz.com/gta-6-trailer-safe-code"],
    gbm_pelican: ["GTA Boom — Armas ocultas de Pelican Valley", "https://www.gtaboom.com/gta-6-where-to-find-four-hidden-weapons-in-pelican-valley-and-the-griffin-bunker-in-chapter-1-13f1"],
    gg_crab: ["games.gg — Crabshack VF5", "https://games.gg/grand-theft-auto-vi/guides/grand-theft-auto-6-crabshack-vf5-location-how-to-get-smg-variant/"],
    pn_crab: ["PlayNews — Pelican Valley Outpost y la Crabshack VF5", "https://www.playnews.gg/en/guides/pelican-valley-outpost-gta-6-how-to-get-the-crabshack-vf5-smg-and-the-codes"],
    kg_shacks: ["KeenGamer — Fishing Shacks: todos los objetos de valor", "https://www.keengamer.com/articles/guides/gta-6-fishing-shacks-walkthrough-all-valuables/"],
    gg_shacks: ["games.gg — Fishing Shacks: botín y objeto clave", "https://games.gg/grand-theft-auto-vi/guides/grand-theft-auto-6-fishing-shacks-location-loot-key-valuable/"],
    gg_rv: ["games.gg — Sunrise RV Park: objetos clave", "https://games.gg/grand-theft-auto-vi/guides/sunrise-rv-park-all-key-valuables-locations-grand-theft-auto-6/"],
    mob_rv: ["Mobalytics — Robo de Sunrise RV Park", "https://mobalytics.gg/gamebase/guides/grand-theft-auto-6-sunrise-rv-park-robbery"]
  },

  /* ------------------------------------------------------------ Tipos */
  types: {
    guns: {
      label: "Armería", glyph: "target",
      what: "Tienda de armas. En Leonida conviven los Ammu-Nation con armerías independientes como Iron & Oak (Stockyard), Pawn & Gun (Port Gellhorn) o Redshaw's (Mount Kalaga).",
      todo: ["Comprar armas, munición, chaleco antibalas, paracaídas y accesorios (miras, silenciadores, cargadores).",
        "Practicar en las galerías de tiro: contrarrelojes con medallas de oro (42 en total según las guías) que cuentan para el 100 %. Las dos grandes son Griffin Shooting Range (Balsero, junto a un Ammu-Nation) y Rodgers Ranch (Kelly County).",
        "En algunas (Phil's Ammu-Nation, Big Shots, Iron & Oak) también hay ropa táctica y accesorios."],
      find: ["Revólveres Hawk & Little Morgan a la venta en los Ammu-Nation a partir del capítulo 2 (según las guías).", "Pañuelo de estilo «Negan» en varias tiendas."],
      tips: ["Entra con el nivel de búsqueda a cero: con estrellas no podrás comprar con tranquilidad."],
      src: ["gf_shops", "ol_clothes", "kg_range", "gb_range"]
    },
    clothes: {
      label: "Tienda de ropa", glyph: "cash",
      what: "Tienda de ropa o calzado (icono de camiseta en el mapa del juego). Las tiendas de una misma cadena comparten catálogo: Slinger, Suburban, Urban Legendz… y tiendas de segunda mano como Aline's o Hamlet Thrift.",
      todo: ["Comprar ropa, calzado, gorras, gafas y máscaras para Jason y Lucia, y guardar conjuntos.",
        "Cambiar de aspecto después de un delito: la policía recuerda tu ropa y tu cara, no solo el coche."],
      find: ["Stock 305 (Stockyard) es la tienda exclusiva y la más cara; abre en el capítulo 1.", "Tiendas de recuerdos y bañadores, como Wonder Whale (Key Lento), con el merchandising «Goodtime Gear»."],
      src: ["gf_shops", "ol_clothes", "gs_outfits", "boss_wanted"]
    },
    hair: {
      label: "Peluquería", glyph: "star",
      what: "Peluquería o barbería.",
      todo: ["Cortes y peinados; barba y bigote para Jason; maquillaje y uñas para Lucia.",
        "Algunos estilos solo existen en salones concretos (por ejemplo, el «Close Sides Tousled Quiff» en Au Courant, Onyx Salon y Crosstown Cutz)."],
      find: ["Sara's Unisex Salon (Hamlet) tiene estilos exclusivos de la Ultimate Edition."],
      src: ["ol_clothes", "gr_ue"]
    },
    tattoos: {
      label: "Estudio de tatuajes", glyph: "star",
      what: "Estudio de tatuajes; cada uno tiene diseños propios.",
      todo: ["Tatuar a Jason o a Lucia.", "Desbloquear diseños escaneando revistas de tatuajes con la app WAiNK del móvil."],
      find: ["Electric Fang Tattoo (Stockyard): más de 50 diseños firmados por el colectivo FAILE."],
      src: ["gf_shops", "waink"]
    },
    modshop: {
      label: "Taller de tuning", glyph: "car",
      what: "Taller de personalización de vehículos.",
      todo: ["Personalizar pintura, llantas, motor, suspensión y otras piezas.", "Reparar el coche (el juego indica que puedes hacerlo en cualquier Pay 'n' Spray o taller)."],
      find: ["Rideout Customs (Crosstown) y One-Eyed Willie's (especialista en todoterreno) forman parte de la Ultimate Edition."],
      src: ["gr_ue", "grd_ue", "t4g_pns"]
    },
    paynspray: {
      label: "Pay 'n' Spray", glyph: "car",
      what: "Taller de reparación y pintura rápida.",
      todo: ["Reparar el vehículo y cambiarle el color.", "Quitarle el «calor» al coche para que la policía deje de identificarlo. Ojo: tu ropa y tu aspecto siguen reconocibles."],
      find: [],
      tips: ["Las fuentes no se ponen de acuerdo en si borra las estrellas: varias indican que con nivel de búsqueda alto está cerrado y que solo limpia el coche."],
      src: ["t4g_pns", "boss_wanted"]
    },
    garage: {
      label: "Garaje", glyph: "car",
      what: "Garaje para guardar vehículos. Es la única propiedad que se puede comprar en GTA VI (no hay casas ni negocios en venta).",
      todo: ["Guardar coches para conservarlos.", "Comprar garajes en la app Vice City Real Estate, disponible tras la misión «Daily Driver» de Moses (capítulo 2)."],
      find: ["Ocho garajes de compra (precio orientativo según la mayoría de guías; GTABase y Game Rant dan cifras ~25 % más altas): Mitchell Auto Center (~4.000 $), Persistence Road en Western Belville (~7.600 $), 7th Avenue (~12.000 $), Store n' Bolt en Ambrosia (~16.800 $), Wyatt Motors en Ambrosia (~21.600 $), Vela Rota Drive en Port Gellhorn (~24.000 $), Bonita Court en Washington Island (~34.000 $) y Atlantic Court en Ocean Beach (~40.000 $).",
        "Gratis: Port Gellhorn Station (historia), NE 15th Street y Pegassi Residences (capítulo 5).",
        "Trofeo «Little Boxes»: tener los ocho garajes."],
      src: ["gr_garages", "sk_garages", "mob_garages", "gb_garages"]
    },
    safehouse: {
      label: "Refugio", glyph: "house",
      what: "Casa segura que te da la historia (no se compran).",
      todo: ["Descansar, cambiarte de ropa y guardar la partida.", "Punto de partida de varias misiones del capítulo."],
      find: ["Refugios por capítulo según las guías: 1) casa de Jason en Key Lento; 2) Starlet Motel en Port Gellhorn; 3) apartamento 201 de Vice City Heights (Bayside); 4) habitación 701 del hotel Y Vice City (Washington Beach); 5) ático en Pegassi Residences (Tequesta Retreat). GTADB marca los cuatro primeros con la etiqueta #safehouse."],
      src: ["bb_safe", "ig_safe", "sk_house"]
    },
    gas: {
      label: "Gasolinera", glyph: "cash",
      what: "Gasolinera con tienda (unas 57 en Leonida según una wiki, la mayoría en Vice-Dale County).",
      todo: ["Repostar: el combustible también baja con la conducción automática.", "Comprar comida y bebida (algunas dan mejoras temporales).", "Reparación parcial del coche en el surtidor.", "Algunas se pueden atracar («Stick Up»)."],
      find: [],
      src: ["tgw_gas", "ol_rob"]
    },
    store: {
      label: "Tienda y supermercado", glyph: "cash",
      what: "Tienda de alimentación, supermercado o tienda de conveniencia.",
      todo: ["Comprar comida y bebida: recuperan vida (los objetos de corazón naranja dan vida extra temporal).",
        "Atraco «Stick Up»: amenaza al dependiente para vaciar la caja; presiónalo o busca en la trastienda el código de la caja fuerte, apaga la alarma y destruye la grabación de las cámaras.",
        "Tras un atraco la tienda cierra un tiempo (entre un día y un par de días de juego, según la fuente)."],
      find: ["La bebida «Zombix», de los objetos que más curan según las guías, se vende en tiendas de conveniencia."],
      tips: ["Cada atraco sube el nivel de búsqueda: deja un vehículo de huida cerca y cambia de ropa o de máscara."],
      src: ["ol_rob", "gh_rob", "ns_food"]
    },
    liquor: {
      label: "Licorería", glyph: "cash",
      what: "Licorería.",
      todo: ["Comprar bebida.", "Es uno de los objetivos típicos de los atracos «Stick Up» (caja registradora y, a veces, caja fuerte)."],
      find: [], src: ["ol_rob", "gh_rob"]
    },
    food: {
      label: "Comida", glyph: "food",
      what: "Restaurante, comida rápida o puesto de comida.",
      todo: ["Comer para recuperar salud.", "La dieta cuenta: abusar de la comida basura hace engordar a Jason y Lucia; el ejercicio gana músculo.", "Los mostradores de comida rápida pueden atracarse («Stick Up»)."],
      find: [], src: ["ns_food", "g6l_food", "ol_rob"]
    },
    bar: {
      label: "Bar", glyph: "star",
      what: "Bar (las guías cuentan más de 120 en Leonida).",
      todo: ["Tomar algo (puedes emborracharte).", "Jugar al billar: siete bares tienen rival fijo, como Skeeter's (Hamlet), Zotico's (Balsero), The Thirsty Wolf (Belville) o Jacob's Tavern (Millport)."],
      find: ["Bares de azotea con vistas en algunos hoteles (Neo Paloma, Vesper, Rico Huxley)."],
      src: ["t4g_bars", "sk_act"]
    },
    club: {
      label: "Club nocturno", glyph: "star",
      what: "Club de la vida nocturna de Leonida: NINE1NINE, The Vault (discoteca electrónica, sin striptease), Jack of Hearts y Delights Cabaret.",
      todo: ["Beber, bailar y pedir bailes privados o VIP (precios distintos según el club y la fuente).", "Buscar las cartas de bailarinas ocultas en los clubes de striptease."],
      find: ["No se pueden comprar clubes ni bares: no hay negocios en propiedad en el modo historia."],
      src: ["gf_strip", "gb_club", "sk_house"]
    },
    jewels: {
      label: "Joyería", glyph: "diamond",
      what: "Joyería o tienda de relojes.",
      todo: ["Objetivo de los «trabajos de joyería» de Yasmani (capítulo 3).", "Las joyas se venden a un perista: Yasmani (Little Cuba) es quien mejor paga joyas y billetes marcados."],
      find: ["Los relojes de lujo cuentan como «estilos descubiertos» para el 100 % (según las guías)."],
      src: ["ppx_yas", "ol_yas", "gl_collect"]
    },
    fence: {
      label: "Perista / empeños", glyph: "cash",
      what: "Casa de empeños que compra objetos robados.",
      todo: ["Vender botín de robos (joyas, billetes marcados, narcóticos…).", "Cada perista paga distinto: Yasmani prefiere joyas y billetes marcados; Tyrone paga más por narcóticos."],
      find: [], src: ["ppx_yas", "ol_yas"]
    },
    bank: {
      label: "Banco", glyph: "cash",
      what: "Banco o sucursal con cajeros.",
      todo: ["Ingresar el efectivo en un cajero: si mueres o te arrestan pierdes el dinero de bolsillo y algo de la cuenta.", "Yasmani encarga más adelante «trabajos de cajero» (ATM)."],
      find: [], src: ["boss_wanted", "ol_yas", "ol_rob"]
    },
    hospital: {
      label: "Hospital", glyph: "plus",
      what: "Hospital.",
      todo: ["Si te matan («Wasted») pierdes el efectivo de bolsillo y una pequeña cantidad de tu cuenta, igual que si te arrestan."],
      find: [], src: ["boss_wanted"]
    },
    police: {
      label: "Policía", glyph: "plus",
      what: "Comisaría u oficina del sheriff.",
      todo: ["Evita la zona con estrellas. Un arresto («Busted») cuesta lo mismo que morir: el efectivo de bolsillo y algo de la cuenta.", "Con seis estrellas el nivel de búsqueda ya no baja: solo acaba con arresto, muerte o recargando partida."],
      find: [], src: ["boss_wanted"]
    },
    jail: {
      label: "Prisión", glyph: "plus",
      what: "Centro penitenciario (zona restringida).",
      todo: ["Lucia empieza la historia saliendo de prisión."],
      find: [], src: ["tw_chars"]
    },
    airport: {
      label: "Aeropuerto", glyph: "plane",
      what: "Aeropuerto. El Vice City International (VCIA) es el principal de Leonida.",
      todo: ["Encontrar aviones y helicópteros en pistas y hangares (llevártelos atrae a la policía).", "Llegar en transporte público: metro, Metro Mover y tren paran en VCIA."],
      find: ["El gran cartel «Vice City» del aeropuerto."],
      src: ["dots_air", "kg_air", "gfi_travel"]
    },
    airbase: {
      label: "Base militar", glyph: "target",
      what: "Instalación militar restringida.",
      todo: ["Entrar da nivel de búsqueda alto (cuatro estrellas según las guías).", "Es de los pocos sitios con avión de combate: el P-996 Lazer suele estar en la zona norte de la pista; también hay Buzzard y Cargobob, según la fuente."],
      find: ["Una forma de entrar es el salto acrobático «Mile Zero Air Station Southeast» por encima del perímetro."],
      src: ["kg_air", "dots_air", "gg_regions"]
    },
    marina: {
      label: "Marina", glyph: "plane",
      what: "Puerto deportivo o embarcadero.",
      todo: ["Coger lanchas, barcas de pesca y motos de agua (las guías hablan de tomarlas, no de comprarlas).", "Pescar desde el barco: 35 especies, con captura y suelta.", "Bucear: 33 descubrimientos submarinos y 7 tesoros de Kenton cuentan para el 100 %."],
      find: ["Brian's Boat Works & Marina (Key Lento), la Vice City Marina y los muelles de Port Gellhorn son los puntos de barcos más citados."],
      src: ["fb_boats", "sk_act", "gl_collect"]
    },
    transit: {
      label: "Transporte público", glyph: "plane",
      what: "Parada o estación del transporte público (autobús, metro, Metro Mover o tren).",
      todo: ["Viajar en autobús, metro o tren: van con horario (hay que esperar) y puedes saltarte el trayecto pagando.", "Ferry entre islas (~50 $).", "No hay viaje rápido desde el mapa: la alternativa es pedir un Paradise Taxi o un RydeMe y pagar ~100 $ para saltar el viaje."],
      find: ["Las líneas de metro elevado (Metro Train Line y Mule City Line) conectan Vice City con VCIA."],
      src: ["dots_travel", "gfi_travel"]
    },
    racetrack: {
      label: "Circuito", glyph: "flag",
      what: "Circuito o recinto de carreras.",
      todo: ["Carreras de circuito: Gellhorn International Raceway (10–11 pruebas; antes hay una vuelta de presentación con Beau).", "Off-road y barro en Thrillbilly Mud Club; también hay pruebas en Boone Speedway (Hamlet) y Ambrosia Raceway Park.", "Unas 40 carreras en total según las guías."],
      find: [], src: ["hc_race", "gtag_races"]
    },
    gym: {
      label: "Gimnasio", glyph: "star",
      what: "Gimnasio.",
      todo: ["Hacerte socio en recepción.", "Cardio para más resistencia y pesas para más fuerza; el personaje que no controlas puede entrenar a tu lado.", "La forma física cambia con el ejercicio y la dieta."],
      find: [], src: ["grd_act", "sk_act"]
    },
    golf: {
      label: "Golf", glyph: "flag",
      what: "Campo de golf o minigolf.",
      todo: ["Jugar al golf o al minigolf: la puntuación depende de los golpes.", "Desafío «Golf rookie»: 18 hoyos en menos de 30 minutos en King Gator o Frontier Adventure Golf."],
      find: ["Campos citados: Leaf Links (Vice Beach) y Mount Hailes Club (Waning Sands); minigolf en King Gator (Buckskin) y Frontier Adventure Golf (Waning Sands)."],
      src: ["gb_golf", "sk_act"]
    },
    tennis: {
      label: "Pista deportiva", glyph: "flag",
      what: "Pista deportiva. El tenis no es jugable: las pistas son decorado.",
      todo: ["Cerca suele haber canchas de baloncesto: hay 100 aros, cada uno con su balón, y el 100 % pide 90."],
      find: [], src: ["ath_sports", "gtag_100"]
    },
    waink: {
      label: "Punto WAiNK", glyph: "diamond",
      what: "Lugar emblemático, escultura o curiosidad. GTADB lo etiqueta así: probablemente es uno de los puntos que se escanean con la app WAiNK del móvil.",
      todo: ["Escanéalo: mantén arriba en la cruceta para abrir WAiNK y R1/RB para escanear (a pie, no desde el coche).",
        "Hay 108 puntos (31 lugares emblemáticos, 35 curiosidades, 23 esculturas, 4 vallas de Peewees y 15 grafitis No Flusher). Con 100 escaneos ganas el trofeo «You WAiNKer!» y completas ese apartado del 100 %."],
      find: ["Los escaneos desbloquean diseños de las revistas de tatuajes y de estilo."],
      src: ["waink", "gtag_100"]
    },
    vendor: { label: "Puesto ambulante", glyph: "food", what: "Puesto de comida o bebida.", todo: ["Comprar algo de comer para recuperar salud."], find: [], src: ["ns_food"] },
    hotel: {
      label: "Hotel", glyph: "bed",
      what: "Hotel. Casi todos son fachadas; si está marcado como accesible, se puede entrar.",
      todo: ["Algunos tienen bares de azotea o de piscina (Rico Huxley, Crastenburg, High Tide…).", "La habitación 701 del Y Hotel es el refugio del capítulo 4."],
      find: [], src: ["t4g_bars", "bb_safe"]
    },
    res: {
      label: "Residencial", glyph: "house",
      what: "Edificio de viviendas. No se pueden comprar casas en GTA VI.",
      todo: ["Si está marcado como accesible, puedes entrar: algunos encargos ocurren en edificios residenciales (por ejemplo, Randy te pide robar un coche de lujo en Hathaway Apartments, Ocean Beach)."],
      find: [], src: ["sk_house", "tw_missions"]
    },
    ind: { label: "Industria y oficinas", glyph: "factory", what: "Zona industrial, de oficinas, servicios o en obras.", todo: ["Explorar: algunas zonas industriales salen en misiones o esconden coleccionables."], find: [], src: ["gtadb"] },
    retail: {
      label: "Comercio", glyph: "cash",
      what: "Comercio o local de negocio.",
      todo: ["Si es accesible, puedes entrar.", "Los pequeños comercios (tiendas, licorerías, comida rápida y algunas gasolineras) pueden atracarse con un «Stick Up»."],
      find: [], src: ["ol_rob"]
    },
    leisure: {
      label: "Ocio", glyph: "star",
      what: "Lugar de ocio o espectáculos.",
      todo: ["Actividades de ocio de Leonida: billar, golf y minigolf, baloncesto, gimnasio, pesca, caza, carreras, galerías de tiro, meditación, kayak, buceo y recreativas."],
      find: [], src: ["sk_act", "grd_act"]
    },
    public: { label: "Servicio público", glyph: "plus", what: "Edificio público o de la administración.", todo: [], find: [], src: ["gtadb"] },
    nature: {
      label: "Naturaleza", glyph: "diamond",
      what: "Paraje natural: playa, lago, río, pantano o monte.",
      todo: ["Pescar (35 especies, captura y suelta; las raras necesitan mejor cebo).", "Cazar y estudiar animales: el 100 % pide estudiar 100 de 255.", "Meditar en los puntos de meditación (cuentan para el 100 %).", "Kayak, moto de agua o hidrodeslizador según la zona."],
      find: [], src: ["gr_fish", "sk_act", "gtag_100"]
    },
    place: { label: "Lugar", glyph: "pin", what: "Lugar de Leonida identificado por la comunidad de GTADB.", todo: [], find: [], src: ["gtadb"] }
  },

  /* Etiqueta de función GTADB → tipo (la primera que coincida manda) */
  tags: {
    "#safehouse": "safehouse", "#garage": "garage", "#guns": "guns", "#modshop": "modshop", "#pay'n'spray": "paynspray",
    "#clothes": "clothes", "#clothing": "clothes", "#shoes": "clothes", "#hair": "hair", "#tattoos": "tattoos",
    "#jewels": "jewels", "#diamonds": "jewels", "#fence": "fence", "#bank": "bank", "#gas": "gas",
    "#supermarket": "store", "#pharmacy": "store", "#electronics": "retail", "#bikeshop": "retail", "#liquor": "liquor",
    "#food": "food", "#fastfood": "food", "#ice": "food", "#drinks": "bar", "#vendor": "vendor", "#bar": "bar",
    "#nightclub": "club", "#stripclub": "club", "#hospital": "hospital", "#police": "police", "#jail": "jail",
    "#airport": "airport", "#airbase": "airbase", "#marina": "marina", "#train": "transit", "#metro": "transit",
    "#metromover": "transit", "#bus": "transit", "#racetrack": "racetrack", "#gym": "gym", "#golf": "golf",
    "#tennis": "tennis", "#volleyball": "tennis", "#landmark": "waink", "#sculpture": "waink", "#curiosity": "waink",
    "#ferriswheel": "leisure", "#blimp": "leisure", "#carwash": "paynspray"
  },
  cats: { hot: "hotel", res: "res", ind: "ind", oci: "leisure", com: "food", tie: "retail", srv: "public", nat: "nature", tra: "transit", arm: "guns", gar: "modshop", ref: "safehouse", otr: "place" },

  /* Lugares sin tipo: descripción a partir del nombre (traducción del nombre en GTADB) */
  names: [
    ["Lifeguard", "Torre de socorrista en la playa."],
    ["Oceanarium", "Parte del Vice City Oceanarium, el acuario y parque marino de Catalan Key."],
    ["Cabins?\\b", "Cabaña o alojamiento rural."],
    ["Tunnel", "Túnel."],
    ["\\bDam\\b", "Presa."],
    ["Water Tower", "Depósito de agua elevado."],
    ["Bridge", "Puente."],
    ["Church|Chapel|Cathedral", "Iglesia o capilla."],
    ["School|Academy|University|College", "Centro educativo."],
    ["Grandstand", "Gradas."],
    ["Runway", "Pista de aterrizaje."],
    ["Guard Booth|Guardhouse", "Garita de seguridad."],
    ["Coast Guard", "Base de la guardia costera."],
    ["Container Crane", "Grúa de contenedores del puerto."],
    ["Radio Mast|Antenna", "Antena de radio."],
    ["Rent|Rental", "Alquiler de vehículos o equipo."],
    ["Restrooms", "Aseos públicos."],
    ["Lighthouse", "Faro."],
    ["Pier|Dock", "Muelle o embarcadero."],
    ["Park\\b", "Parque."],
    ["Cemetery", "Cementerio."],
    ["Fire Station|Fire Dept", "Parque de bomberos."],
    ["Post Office|Postal|Mail", "Oficina de correos o mensajería."],
    ["Realty|Real Estate", "Inmobiliaria."],
    ["Tower", "Torre o edificio en altura."]
  ],

  /* Tipos que se buscan en «Cerca» */
  near: ["gas", "store", "food", "guns", "clothes", "paynspray", "modshop", "hospital", "safehouse", "transit", "fence"],

  /* ------------------------------------------------------------ Regiones */
  regions: {
    vc: {
      name: "Vice City", county: "Vice-Dale County",
      what: "La gran ciudad de Leonida, inspirada en Miami: Downtown, Little Cuba, Crosstown, Stockyard, Salton, Bayside, La Perle, Tequesta… y, al otro lado de la bahía, Vice Beach (Ocean Beach, Washington Beach).",
      todo: ["Compras y estilo: Stock 305 y Electric Fang Tattoo en Stockyard.", "Vida nocturna en Downtown (NINE1NINE, The Vault) y Crosstown (Jack of Hearts).", "Carreras callejeras «Hit 'N Run VC» (capítulo 3) por Salton, La Perle, Ocean Beach y Gloriana Key, y quedadas de coches.", "Metro, Metro Mover y tren hasta el aeropuerto VCIA."],
      find: ["Varios easter eggs y secretos: los lugares que esconden algo llevan la etiqueta 🔒 en su ficha.", "El perista Yasmani en Little Cuba."],
      src: ["gg_regions", "mmo_map", "gtag_races", "gf_shops"]
    },
    keys: {
      name: "Leonida Keys", county: "Mariana County (sur)",
      what: "Cadena de islas tropicales unidas por puentes y calzadas, con pueblos pequeños, marinas y playas. Aquí empieza la historia: Jason vive en Key Lento.",
      todo: ["Barcos, buceo y pesca.", "Mile Zero Air Station (Goose Key): base militar con cazas, a cuatro estrellas."],
      find: ["Casa de Jason y Brian's Boat Works & Marina (Key Lento), Wonder Whale (recuerdos «Goodtime Gear») y folletos de Kirk que inician la historia del Skunk Ape."],
      src: ["gg_regions", "svg_map", "kg_air"]
    },
    grass: {
      name: "Grassrivers", county: "Mariana County",
      what: "Los humedales de Leonida, inspirados en los Everglades, con Hamlet como pueblo principal y Watson Bay al oeste.",
      todo: ["Hidrodeslizador, fauna salvaje y caza.", "Mucho terreno todoterreno."],
      find: ["En Hamlet: Sara's Unisex Salon, Kurt's Barber Shop, billar en Skeeter's, Boone Speedway y la agencia de Mia Caminos.", "El Skunk Ape ronda los pantanos al sur de Cottonmouth Lake."],
      src: ["gg_regions", "mmo_map", "sk_cryptid"]
    },
    gellhorn: {
      name: "Port Gellhorn", county: "Kelly County",
      what: "Costa del Golfo venida a menos: moteles baratos, atracciones cerradas y negocios de carretera.",
      todo: ["Gellhorn International Raceway (al sur de Port Gellhorn).", "Barro y motos de tierra en Thrillbilly Mud Club.", "Galería de tiro de Rodgers Ranch."],
      find: ["Starlet Motel (refugio del capítulo 2), Watkins Auto Parts (Moses), Pawn & Gun y Delights Cabaret."],
      src: ["gg_regions", "hc_race", "kg_range", "cb_eggs"]
    },
    ambrosia: {
      name: "Ambrosia", county: "Leonard County",
      what: "Interior industrial del azúcar junto a Lake Leonida: la refinería Allied Crystal, bandas de moteros y el corazón todoterreno del mapa.",
      todo: ["Rutas todoterreno.", "Ambrosia Raceway Park."],
      find: ["Garajes Store n' Bolt y Wyatt Motors.", "Billar en The Thirsty Wolf (Belville)."],
      src: ["gg_regions", "mob_garages", "t4g_bars"]
    },
    kalaga: {
      name: "Mount Kalaga", county: "Lummox County",
      what: "Parque nacional y naturaleza salvaje al norte del estado.",
      todo: ["Caza con Bret Vogel (Killtelligence Provisions).", "Pesca y pistas todoterreno."],
      find: ["Redshaw's Gas & General Store (armas) y, en Millport, billar en Jacob's Tavern y estación de tren."],
      src: ["gg_regions", "s4g_bret", "t4g_bars"]
    }
  },

  /* ------------------------------------------------------------ Personajes */
  chars: {
    "@brian": { name: "Brian Heder", role: "Casero de Jason y veterano del contrabando", text: "Deja vivir a Jason sin pagar alquiler a cambio de que cobre deudas a otros inquilinos. Lleva el astillero y la marina de Key Lento con su mujer Lori.", src: ["gh_brian", "tw_chars"] },
    "@mandy": { name: "Mandy", role: "Inquilina de Brian", text: "Vive en una de las casas de Brian en los Cayos y siente debilidad por Jason.", src: ["tw_chars"] },
    "@mia": { name: "Mia Caminos", role: "Madre de Lucia", text: "Tiene un negocio inmobiliario en Hamlet; las guías la relacionan con la misión «Mami Knows Best» (capítulo 3). Hay fuentes que sitúan su negocio en Vice City.", src: ["ol_chars", "tw_chars"] },
    "@bret": { name: "Bret Vogel", role: "Cazador y amigo de Jason del ejército", text: "Dirige Killtelligence, un negocio de caza y carne. Su misión «Veteran Hunted» (capítulo 2, solo Jason) es el tutorial de caza: un único disparo a la cabeza o al corazón deja la presa perfecta; recompensa de 500 $ y el rifle Killtelligence SM-69. Después compra tus piezas y te envía «Target Decks» (encargos de animales; cuentan para el 100 %).", src: ["s4g_bret", "mf_hunt"] },
    "@wyman": { name: "Wyman", role: "Desguace Wyman's World", text: "Según una guía, la historia de Billy y el Mud Club empieza a través de Wyman.", src: ["gb_strangers"] },
    "@billy": { name: "Billy", role: "Líder de una banda de motos de tierra", text: "Personaje del capítulo 2 con su propio trofeo («The Lone Rider», según una guía). Su línea gira en torno a Thrillbilly Mud Club.", src: ["gb_strangers", "al_strangers"] },
    "@moses": { name: "Moses", role: "Robo de vehículos por encargo (Port Gellhorn)", text: "En «Daily Driver» (capítulo 2) envía a Lucia a por un Canis Crawler blanco de 1982 junto al viejo Traders Union: 1.250 $ (+500 $ si llega en buen estado), el garaje gratuito de Port Gellhorn Station y la app Vice City Real Estate para comprar garajes.", src: ["gb_daily", "ppx_daily"] },
    "@yasmani": { name: "Yasmani Cabrera", role: "Perista de Little Cuba", text: "Lo conoces al final de «Boobie Time» (capítulo 3) en su tienda de vapeo. Es quien mejor paga joyas y billetes marcados. Tras el primer trabajo de joyería te da la Snap Gun (ganzúa silenciosa); después llegan trabajos de cajeros y de préstamos.", src: ["ppx_yas", "ol_yas"] },
    "@yago": { name: "Yago", role: "Contacto de las carreras", text: "Las guías lo vinculan a las carreras callejeras y a la lista de Strangers & Freaks.", src: ["gp_racing", "gb_strangers"] },
    "@randy": { name: "Randy Kozlov", role: "Perista ruso de coches de lujo", text: "Te pide robar un coche de alta gama aparcado en un edificio de Ocean Beach (Hathaway Apartments, según una guía).", src: ["tw_missions"] },
    "@raul": { name: "Raul Bautista", role: "Jefe de la banda de atracos", text: "Planea los grandes golpes de los capítulos 3 y 4, de «Credit Check» a «The Cartel Heist».", src: ["tw_missions", "gb_chars"] },
    "@andrea": { name: "Andrea", role: "Estafas de la banda de Raul", text: "Se encarga de los engaños de la banda.", src: ["tw_missions"] },
    "@karim": { name: "Karim", role: "Experto técnico de la banda", text: "Corta alarmas y controla cámaras desde su portátil.", src: ["tw_missions"] },
    "@raymond": { name: "Raymond", role: "Personaje vinculado a este lugar", text: "GTADB asocia este edificio a Raymond; aún no hay información fiable sobre su papel.", src: ["gtadb"] },
    "@cal": { name: "Cal Hampton", role: "Amigo de Jason y teórico de la conspiración", text: "Vive en los Cayos, lejos del centro de Key Lento; una wiki de fans lo relaciona también con Brian Heder.", src: ["tgw_keylento"] },
    "@tyrone": { name: "Tyrone", role: "Camello de «Kitty Litter»", text: "Sus misiones («Take Out Kitty Litter», «Spin On This») van de localizar y cerrar laboratorios. Como perista, paga más por narcóticos.", src: ["tw_missions", "ppx_yas"] }
  },

  /* ------------------------------------------------------------ Lugares concretos */
  places: {
    L266: { what: "Casa de Jason en Key Lento, propiedad de Brian Heder: el primer refugio del juego.", todo: ["Refugio del capítulo 1: aquí empieza la historia de Jason.", "Kayak Crest de la Ultimate Edition junto a la casa."], find: ["Casa propiedad de Brian Heder (ver personaje)."], src: ["bb_safe", "fb_boats", "gh_brian"] },
    L326: { what: "Astillero y marina de Brian Heder, casero de Jason, en Key Lento.", todo: ["Base de Brian Heder: barcos y contrabando local.", "Punto de partida para salir a pescar o bucear en los Cayos."], src: ["gh_brian", "fb_boats"] },
    L304: { todo: ["Refugio del capítulo 2 (tras huir de Méndez, según las guías)."], src: ["bb_safe"] },
    L348: { what: "Tienda de recambios de Port Gellhorn donde trabaja Moses.", todo: ["Negocio de Moses: encargos de robo de vehículos.", "Aquí se entrega el Canis Crawler de «Daily Driver»."], src: ["gb_daily", "ppx_daily"] },
    L968: { find: ["En la misión «Daily Driver», el Canis Crawler blanco de 1982 está junto a este viejo edificio sindical (hay enemigos alrededor)."], src: ["gb_daily", "ppx_daily"] },
    L538: { find: ["Las guías citan un garaje gratuito «Port Gellhorn Station» que se obtiene tras «Daily Driver»."], src: ["gb_daily", "gb_garages"] },
    L281: { todo: ["Circuito principal: 10–11 carreras. Antes hay una vuelta de presentación con Beau."], src: ["hc_race", "gtag_races"] },
    L512: { what: "Recinto de barro y todoterreno de Kelly County, territorio de la banda de motos de Billy.", todo: ["Carreras de barro y todoterreno; banda de motos de tierra de Billy (capítulo 2)."], src: ["hc_race", "gb_strangers"] },
    L1570: { todo: ["Óvalo de carreras de Hamlet."], src: ["hc_race"] },
    L590: { todo: ["Circuito de Ambrosia (GTADB aún lo marca como no confirmado)."], src: ["hc_race"] },
    L354: { todo: ["Base militar: cuatro estrellas al entrar.", "Caza P-996 Lazer en la zona norte; también Buzzard y Cargobob según la fuente."], find: ["Entrada por el salto acrobático «Mile Zero Air Station Southeast»."], src: ["kg_air", "dots_air"] },
    L4780: { what: "Negocio de caza y carne de Bret Vogel, en los bosques de Mount Kalaga.", todo: ["Vende aquí tus presas de caza a Bret y recibe sus «Target Decks»."], find: ["Cabaña en los bosques de Mount Kalaga: conviene marcarla en el GPS porque desde la carretera cuesta verla."], src: ["s4g_bret", "mf_hunt"] },
    L5101: { what: "Agencia inmobiliaria de Mia Caminos, la madre de Lucia, en Hamlet.", todo: ["Negocio de Mia Caminos, madre de Lucia."], src: ["ol_chars"] },
    L3131: { what: "Tienda de vapeo de Little Cuba que sirve de tapadera a Yasmani Cabrera, el perista.", todo: ["Tienda de Yasmani: vende aquí joyas y billetes marcados y recoge sus encargos (desde el capítulo 3)."], src: ["ppx_yas", "ol_yas"] },
    L2824: { what: "Local de Little Cuba que GTADB asocia a Yago.", todo: ["GTADB vincula este local a Yago (carreras)."], src: ["gtadb", "gp_racing"] },
    L1488: { todo: ["Tienda de ropa exclusiva y la más cara; abre en el capítulo 1."], src: ["gf_shops", "ol_clothes"] },
    L1482: { find: ["Más de 50 diseños firmados por FAILE para Jason y Lucia."], src: ["gf_shops"] },
    L360: { find: ["Estilos de pelo y barba exclusivos de la Ultimate Edition; maquillaje y uñas para Lucia."], src: ["ol_clothes", "gr_ue"] },
    L370: { find: ["Barbería de Hamlet citada en las guías de estilo."], src: ["gf_shops"] },
    L3786: { find: ["Uno de los pocos salones con el corte «Close Sides Tousled Quiff»."], src: ["ol_clothes"] },
    L1074: { find: ["Una de las tres armerías con ropa táctica y accesorios."], src: ["ol_clothes"] },
    L1661: { find: ["Una de las tres armerías con ropa táctica y accesorios."], src: ["ol_clothes"] },
    L298: { find: ["Armería de Port Gellhorn citada en las guías de tiendas."], src: ["gf_shops"] },
    L2375: { todo: ["Taller de tuning de la Ultimate Edition."], src: ["gr_ue"] },
    L332: { find: ["Merchandising exclusivo «Goodtime Gear» (capítulo 1)."], src: ["ol_clothes"] },
    L1690: { what: "Hotel abandonado de Crosstown.", src: ["ds_silent"] },
    L131: { todo: ["Ático refugio del capítulo 5 (tras «Operation Savage Glory», según las guías).", "Garaje gratuito de Pegassi Residences (3 plazas)."], src: ["bb_safe", "gb_garages"] },
    L130: { find: ["Ver Pegassi Residences North Tower: refugio del capítulo 5."], src: ["bb_safe"] },
    L190: { todo: ["Club de Downtown; bailes VIP (unos 300 $ según una guía)."], src: ["gf_strip", "gb_club"] },
    L556: { todo: ["Discoteca electrónica (sin striptease)."], src: ["gf_strip"] },
    L172: { todo: ["Club de striptease de Crosstown; bailes privados (unos 1.000 $ según una guía)."], src: ["gf_strip"] },
    L629: { todo: ["Delights Cabaret: el club más barato según una guía."], src: ["gf_strip"] },
    L4719: { todo: ["Billar con rival fijo."], src: ["t4g_bars"] },
    L3398: { todo: ["Billar con rival fijo."], src: ["t4g_bars"] },
    L2938: { todo: ["Billar con rival fijo."], src: ["t4g_bars"] },
    L533: { todo: ["Campo de golf citado por las guías para los desafíos de golf."], src: ["gb_golf"] },
    L3785: { todo: ["Minigolf: desafío «Golf rookie» (18 hoyos en menos de 30 min)."], src: ["gb_golf", "sk_act"] },
    L264: { find: ["Dexerto sitúa en una antena de radio de Bluegrass, al norte de Hamlet, el nido de huevos pintados: sube (unos 7 minutos), lanza un huevo y verás una escena."], src: ["dx_nest", "cb_eggs"] },
    L3748: { find: ["El Skunk Ape (el «Bigfoot» de Leonida) ronda los pantanos al sur del lago. Su historia empieza leyendo un folleto de Kirk (Hamlet o Key Lento)."], src: ["sk_cryptid", "gside_eggs", "tb_eggs"] },
    L3447: { find: ["Una guía sitúa al Skunk Ape en Gullet Marsh."], src: ["gside_eggs"] },
    L345: { find: ["Gran cartel «Vice City» en el aeropuerto."], src: ["fx_eggs"] },
    L54: { todo: ["Encargo de Randy: robar el coche de lujo aparcado aquí (según una guía)."], src: ["tw_missions"] },
    L625: { todo: ["Punto de partida para recorrer los canales en hidrodeslizador (exploración libre, no hay carrera oficial)."], src: ["hc_race", "gg_regions"] },
    L16: { todo: ["Refugio del capítulo 4: habitación 701 del hotel."], src: ["bb_safe", "ig_safe"] },
    L475: { todo: ["Refugio del capítulo 3: apartamento 201."], src: ["bb_safe", "ig_safe"] },
    L1091: { find: ["GTADB aún marca el nombre con «?», pero es una armería accesible de Rockridge."], src: ["gtadb"] },
    L4889: { what: "Edificio sin nombre en GTADB que las guías identifican como Trinity Apartments.", src: ["gs_dexter", "ig_dexter", "bb_dexter"] },
    L132: { find: ["Zona de contenedores SCOOP de Port Vice City: al abrirlos se encuentran objetos como el arma Cargo H&L .38, según las guías."], src: ["fil_scoop", "gb_scoop"] },
    L4395: { what: "Trastero de Brian Heder en el sur de Key Lento: su punto de entrega. Una guía sitúa la puerta en el callejón lateral junto al Isla Tropical Private Club.", chars: ["@brian"],
      todo: ["Misión «Lab Fees» / «Collect Brian's Rent» (capítulo 1): aquí guardas el ácido con el que te pagan el alquiler.", "Después funciona como el primer perista del juego: Brian paga aquí por narcóticos, joyas y billetes marcados."],
      find: ["La puerta tiene un teclado con código (ver «¿Hay algo oculto aquí?»)."], src: ["ppx_labfees", "bb_labfees", "vgc_labfees", "egm_lockup"] },
    L503: { what: "Casa de Brian Heder (GTADB la llama Heder's Residence), en Key Lento.", chars: ["@brian"], src: ["gtadb"] },
    L848: { what: "Casa de Cal en Key Lento, según el nombre que le da GTADB.", chars: ["@cal"], src: ["tgw_keylento"] },
    L1018: { what: "Bungaló de madera azul claro en Peach Palm Drive, a un paso de la casa de Jason. Entras en la misión «Pipework» (capítulo 1): Jason va a cobrar el alquiler de Brian y acaba arreglando las tuberías.",
      todo: ["Misión «Pipework» (capítulo 1).", "Puedes volver después: la casa sigue en su sitio."], src: ["kg_mandy", "bb_mandy"] },
    L46: { what: "Motel de Shore Drive, en Ocean Beach.", src: ["dx_scarface"] },
    L445: { what: "Búnker en Sharktooth Island, un islote al norte de Waning Sands. Se llega en barco.", src: ["vgc_bunker"] },
    L3749: { what: "Islote al norte de Waning Sands. Se llega en barco.", src: ["vgc_bunker"] },
    L2731: { what: "Mansión de Starfish Island que homenajea la de Tommy Vercetti en GTA Vice City (2002). Las puertas están cerradas: el interior amueblado solo se ve por las ventanas.", src: ["mf_vercetti", "gbm_vercetti"] },
    L3446: { what: "Bahía de los pantanos al noroeste de Key Lento. En un islote están los Fishing Shacks, escondite de la banda Kingfishers.", src: ["kg_shacks"] },
    L265: { what: "Parque de caravanas de Pelican Valley; es uno de los robos del mapa.", src: ["mob_rv"] }
  },

  /* ------------------------------------------------------------ Secretos (con spoiler)
   * La app solo dice que hay algo; el detalle queda oculto hasta que el usuario lo abre.
   * at: ids de GTADB del lugar exacto, o "zone:<región>" si las guías no dan un lugar concreto.
   * kind: tipo que se muestra sin destripar nada. status: ok | var | pos (como los puntos curados). */
  secretKinds: {
    misterio: ["🔮", "Misterio"], objeto: ["🎁", "Objeto oculto"], codigo: ["🔢", "Código secreto"],
    arma: ["🔫", "Arma única"], dinero: ["💰", "Dinero escondido"], guino: ["🥚", "Easter egg"]
  },
  secrets: [
    { id: "lockup-code", at: ["L4395"], kind: "codigo", status: "ok", title: "La puerta del trastero de Brian",
      text: "El teclado de la puerta se abre con 7700: varias guías coinciden en el número.",
      steps: ["Misión «Lab Fees» (también «Collect Brian's Rent»), capítulo 1, después de «Gone Fishing».", "Ve a Moonstone Boutique (Key Lento) a cobrar el alquiler atrasado: el dueño paga con el ácido de su laboratorio de la trastienda (código 0420).", "Trae el ácido aquí y teclea 7700 para guardarlo."],
      reward: "600 $ (llegan más tarde al buzón de Jason) y este perista desbloqueado", src: ["ppx_labfees", "bb_labfees", "egm_lockup"] },
    { id: "jason-stash", at: ["L266"], kind: "dinero", status: "ok", title: "Escondite bajo el suelo del dormitorio",
      text: "Junto a la cama de Jason aparece la opción «STASH»: bajo unas tablas sueltas puedes guardar o sacar dinero. Lo que guardes ahí no se pierde si mueres o te detienen.",
      steps: ["Ponte junto a la cama hasta que salga «STASH».", "Elige depositar o retirar."], src: ["vgc_stash", "wiki_stash"] },
    { id: "jason-fire", at: ["L266"], kind: "misterio", status: "var", title: "Qué pasa con la casa después del capítulo 1",
      text: "Al final del capítulo 1 Jason y Lucia tienen que abandonar la casa, que acaba quemada, y el dinero que guardaste en el escondite se pierde. Si vuelves, bajo el suelo del dormitorio queda una caja metálica con el «Rainy Day Fund» (5.000 $ fijos, guardaras lo que guardaras) y la colección de fotos de Jason.",
      steps: ["En el capítulo 2 la zona sale en rojo por la policía: conviene esperar (más adelante se va).", "Coge del dormitorio la caja con los 5.000 $ y las fotos: mirarlas y recogerlas mejora la relación entre Jason y Lucia.", "Fuera, bajo las escaleras, está Dolores, la serpiente."],
      reward: "5.000 $ y las fotos de Jason", src: ["vgc_stash", "mf_rainy", "ig_return", "esg_return"] },
    { id: "jason-eggs", at: ["L266"], kind: "guino", status: "var", title: "Guiños dentro y fuera de la casa",
      text: "El barco oxidado amarrado junto a la casa sería el que le robaron a Michael De Santa en GTA V: una guía dice que el GPS del timón muestra el mapa de Los Santos; otra solo lo da como probable. Dentro hay una foto del barco junto a la tele, el libro «Lethal by Design – A Liberty City Memoir» de Tom Everett en la mesa y una consola que parodia la PS5. De noche, la tele emite un reportaje de Weazel News sobre el Skunk Ape.",
      src: ["rb_eggs", "mob_eggs", "gtm_eggs"] },
    { id: "mandy-yard", at: ["L1018"], kind: "misterio", status: "var", title: "Lo que esconde la casa de Mandy",
      text: "Rodea la casa hasta los cubos de basura: hay bidones de ácido, lejía, productos de limpieza y sierras, y un rectángulo de tierra removida que parece una tumba reciente. En el maletero de su coche hay cinta, cuerda y un cuchillo de carnicero (las guías no coinciden en qué está en el coche y qué en el patio). Las tuberías de la cocina también esconden algo raro. Que Mandy sea una asesina en serie es una teoría de los jugadores: el juego no lo confirma.",
      steps: ["Entra durante «Pipework» (capítulo 1) o vuelve más tarde.", "Al salir en «Pipework», recoge del suelo la caja de puros Macizo que tira Mandy (opcional).", "Si vuelves después del capítulo 1 hay una escena oculta extra."],
      src: ["kg_mandy", "bb_mandy", "dx_mandy"] },
    { id: "sunlite-scarface", at: ["L46"], kind: "arma", status: "var", title: "La habitación de la motosierra",
      text: "Guiño a la película «Scarface» (1983): el motel copia el de Ocean Drive donde se rodó la escena de la motosierra. Solo funciona en una franja horaria.",
      steps: ["Ve entre las 12:00 y las 13:00 (hora del juego).", "Sube a la segunda planta: apartamento 3C, la primera puerta a la derecha al subir las escaleras (las guías varían un poco).", "Tras los disparos y la escena de huida se abre la puerta.", "Coge la subfusil del lado opuesto a la puerta y vete rápido: la policía llega enseguida."],
      reward: "Subfusil silenciado Little Friend W-10", src: ["dx_scarface", "htr_scarface"] },
    { id: "bunker-sharktooth", at: ["L445", "L3749"], kind: "misterio", status: "var", title: "Los búnkeres del presidente Russo",
      text: "Cadena de acertijos que empieza en Vice City y termina en un búnker con un tanque. Este de Sharktooth Island es el primero.",
      steps: ["Habla con José Bermúdez, el hombre acusado de matar al presidente, en el monumento Friends of Freedom de Downtown. Pregúntale qué pasó de verdad y te dará la dirección de su piso (NW 4th Avenue, Little Cuba, según una guía).", "En el piso hay planos del búnker, un discurso grabado de Russo, un teléfono con el vídeo del magnicidio y una foto que pone «Sharktooth Island».", "Puerta del búnker: 010317 (el cumpleaños de Russo, 3 de enero de 1917).", "Caja fuerte de dentro: 2975 (solo lo da una guía). Guarda la pistola legendaria Russo's 1922 y una foto con la palabra «OBSESS» al dorso.", "«OBSESS» escrito con dígitos de 7 segmentos da 085355: el código del segundo búnker (cerca de Big Pine)."],
      reward: "Pistola Russo's 1922; al final, tanque gratis, dos pistolas únicas, un fusil de asalto y mejora permanente de Focus", src: ["vgc_bunker", "gb_bunker", "bb_tank"] },
    { id: "bunker-bigpine", at: ["L3441"], kind: "misterio", status: "var", title: "El segundo búnker del presidente",
      text: "Trampilla con un teclado escondido en el tronco de un árbol, pasada la arboleda del otro lado de Big Pine (al noroeste de Grassrivers). Otra guía lo sitúa en el norte de Mariana County. Es la segunda parte de la cadena que empieza en Sharktooth Island.",
      steps: ["Código del teclado: 085355 (sale de la palabra «OBSESS»; una guía da 090607).", "Según una guía, el tanque vuelve a aparecer si lo pierdes."],
      reward: "Tanque gratis, armas únicas y mejora permanente de Focus", src: ["bb_tank", "vgc_bunker", "gb_bunker"] },
    { id: "cottonmouth-safe", at: ["L3748"], kind: "codigo", status: "var", title: "La caja fuerte de la caravana",
      text: "En una caravana junto al lago hay una caja fuerte con el código 44017. Las cifras están repartidas en fotos y notas cerca de la cama; otra guía dice que en la pared y que la caja está bajo el microondas.",
      reward: "Carta coleccionable Los Santos Pounders", src: ["tb_safe", "vgc_safes", "dx_safes"] },
    { id: "vercetti", at: ["L2731"], kind: "guino", status: "pos", title: "Lo que se dice de la mansión",
      text: "No se puede entrar. Una única fuente describe un acertijo que empieza en una antena de radio y acaba con la camisa y la moto de Tommy; ninguna otra guía lo confirma, así que tómalo como rumor.",
      src: ["mf_vercetti", "gbm_vercetti"] },
    { id: "fishing-shacks", at: ["L3446"], kind: "arma", status: "var", title: "El rifle de los Fishing Shacks",
      text: "Los Fishing Shacks son un escondite muy vigilado de la banda Kingfishers en un islote de Wetman Bay. Se puede ir desde el capítulo 1, en barco, hidroavión o helicóptero.",
      steps: ["Objeto clave: el rifle Kingfishers W-22 con silenciador, en un maletín abierto junto al fregadero de la casa grande del muelle (otra guía dice que en la encimera).", "Registra también bajo el suelo de la casa principal: hay más objetos de valor, armas, dinero y cocaína."],
      reward: "Rifle Kingfishers W-22 (silenciado)", src: ["kg_shacks", "gg_shacks"] },
    { id: "rv-revolver", at: ["L265"], kind: "arma", status: "pos", title: "El revólver de la caravana",
      text: "En el robo de Sunrise RV Park, una de las caravanas tiene un maletín de pistola abierto con un revólver único.",
      src: ["gg_rv", "mob_rv"] },
    { id: "pelican-cabin", at: ["zone:grass"], kind: "arma", status: "var", title: "La cabaña ensangrentada de Pelican Valley",
      text: "En los pantanos al suroeste de Hamlet hay una cabaña destrozada y manchada de sangre. En el suelo del edificio grande junto al agua está el revólver Swamp Bait Akulus y, cerca del porche trasero, el rifle de francotirador Cruel Huntsman's SM-69 (las guías no coinciden en el sitio exacto).",
      reward: "Revólver Swamp Bait Akulus y rifle Cruel Huntsman's SM-69", src: ["gbm_pelican"] },
    { id: "crabshack", at: ["zone:grass"], kind: "codigo", status: "var", title: "El cobertizo cerrado de Pelican Valley",
      text: "En el puesto de investigación de Pelican Valley hay un cobertizo de barcas cerrado con teclado. El código es 0212.",
      reward: "Subfusil Crabshack VF5", src: ["gg_crab", "pn_crab"] },
    { id: "ufo-house", at: ["zone:ambrosia"], kind: "misterio", status: "var", title: "La casa del cohete",
      text: "En el oeste de Ambrosia, cerca de la licorería, hay una casa con un cohete casero en el tejado y un OVNI dibujado en el jardín.",
      steps: ["Ve de noche, después de las 2:00.", "Sube al tejado por la escalera de atrás y siéntate en la silla que mira al pueblo.", "De día se puede entrar en la casa: dentro hay otro misterio."],
      src: ["dx_ufohouse", "pcg_ufo"] },
    { id: "npc-house", at: ["zone:ambrosia"], kind: "misterio", status: "ok", title: "El NPC que sabe demasiado",
      text: "En las calles residenciales de Belville hay una casa con valla blanca y dos palmeras: la de la foto del OVNI que apareció en 2021 en el bar Lil' Probe'Inn de GTA San Andreas – The Definitive Edition. La puerta principal está sellada, así que entra por el garaje: hay un tablón conspiranoico de alguien que cree vivir en una simulación («IT'S A SIMULATION», caras repetidas, coches que desaparecen, «Why can't I leave Leonida???»). No hace falta ninguna misión.",
      src: ["dx_npc", "pcg_ufo"] }
  ]
};
