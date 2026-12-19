/*
 * VICE HUB — «Cazando el platino»: los 55 trofeos de GTA VI, paso a paso.
 * Guía independiente y no oficial creada por fans, sin afiliación con
 * Rockstar Games ni Take-Two Interactive.
 *
 * Textos propios en español que resumen guías públicas (enlazadas en `src`,
 * claves de LEONIDA_GUIDE.src). Por defecto cada trofeo cita PowerPyx y GTABase,
 * que coinciden en nombres, requisitos y pasos; cuando una guía añade un detalle
 * que las otras no confirman, el texto lo dice («según…») y `status` es 'var'.
 *
 * Campos de cada trofeo:
 *   id, name (nombre en inglés, como en las guías), grade ('pt'|'g'|'s'|'b'),
 *   hidden (oculto en la consola), group, req (qué pide, en una línea),
 *   when (desde cuándo se puede), steps (paso a paso), tip, note (discrepancias),
 *   status ('ok'|'var'), pois [[id, etiqueta]], lm [[gid GTADB, etiqueta]],
 *   at {x, y, label} (zona aproximada), card [id de ficha de la Guía o 'tab:<pestaña>', etiqueta],
 *   rev [fichas de la Guía que enlazan de vuelta a este trofeo],
 *   src (fuentes extra). Los de historia llevan story: true, chapter y mission:
 *   su nombre y su misión son spoilers y la app los tapa.
 */
(function () {
  'use strict';

  const BASE_SRC = ['ppx_trophies', 'gb_trophylist'];

  const META = {
    platinum: 'Vice Got a Price!',
    total: 55,
    split: '1 platino, 2 oros, 6 platas y 46 bronces',
    hiddenCount: 28,
    facts: [
      ['Dificultad', '4 de 10 (estimación de PowerPyx)'],
      ['Tiempo', '≈ 200 horas'],
      ['Partidas', 'Basta con una'],
      ['Online', 'Ningún trofeo'],
      ['Perdibles', 'Ninguno, según PowerPyx, GTABase y GIGA']
    ],
    rules: [
      'Nada de trucos: mientras hay uno activo no saltan trofeos ni se puede guardar.',
      'Guarda a mano al empezar y al acabar cada capítulo: hay 15 ranuras manuales y 1 automática, y no se pueden repetir misiones.',
      'No hay niveles de dificultad ni «nueva partida +»: todo sale en una sola partida.',
      'Nada se pierde: lo que te falte lo puedes hacer en modo libre al terminar la historia.',
      'Única duda: la meditación del capítulo 1. Hazla por si acaso (mira «Positive Mental Attitude»).'
    ],
    roadmap: [
      ['Historia y secundarias', '60–80 h', 'Juega la historia y haz los encargos opcionales que vayan saliendo. De paso, escanea coches con WAiNK y estudia animales con los prismáticos: todo cuenta para el 100 %.'],
      ['La lista del 100 %', '≈ 100 h', 'Al acabar la historia aparece en Progreso → Estadísticas → 100 %. Lo que hiciste antes ya cuenta. Con ella caen solos casi todos los trofeos.'],
      ['Extraños y limpieza', '≈ 10 h', '«Strangers & Freaks» no entra en el 100 %: remata esas historias y los trofeos sueltos que te falten (filtra por «Me faltan»).']
    ],
    src: ['ppx_trophies', 'gb_trophylist', 'fb_trophies', 'giga_trophies', 'gl_trophies', 'boom_trophies']
  };

  // Orden de la lista: primero lo que hay que buscar; la historia (automática) al final
  const GROUPS = [
    ['cien', '💯', '100 % y actividades', 'Colecciones, carreras y acrobacias'],
    ['encargos', '🤝', 'Encargos', 'Historias de personajes'],
    ['robos', '💰', 'Robos y policía', 'Golpes, huidas y dinero'],
    ['curiosas', '🎲', 'Curiosidades', 'Rápidos y divertidos'],
    ['historia', '📖', 'Historia', 'Salen solos al avanzar']
  ];

  const AREA = {
    keyLento: { x: -2409, y: -5832, label: 'Key Lento' },
    littleCuba: { x: -1182, y: 102, label: 'Little Cuba' },
    gellhorn: { x: -6480, y: 3787, label: 'Port Gellhorn' },
    ambrosia: { x: -3018, y: 4152, label: 'Ambrosia' },
    belville: { x: -1378, y: 2889, label: 'Belville' },
    oceanBeach: { x: 1709, y: 777, label: 'Ocean Beach' }
  };

  const STORY = [
    ['tr-paradise', 'Just Like Paradise', 'b', 1, 'Termina «Gone Fishing», la primera misión del capítulo 1.'],
    ['tr-paradise-lost', 'Paradise Lost', 'b', 1, 'Termina el capítulo 1 (salta al acabar «What\u2019s in the Bag?», ya en el capítulo 2).'],
    ['tr-trust', 'Trust', 'b', 2, 'Termina la misión «Breakfast Run» (capítulo 2).'],
    ['tr-drug-money', 'T**s Ass Drug Money', 'b', 2, 'Termina el capítulo 2.'],
    ['tr-bank', 'Break the Bank', 'b', 3, 'Termina la misión «The Cartel Heist» (capítulo 3).'],
    ['tr-vice-city', 'Vice City, Baby!', 'b', 3, 'Termina el capítulo 3.'],
    ['tr-family', 'Family Matters', 'b', 4, 'Termina la misión «Child\u2019s Play» (capítulo 4).'],
    ['tr-dwnfall', 'DWNFALL', 'b', 4, 'Termina la misión «Headliners» (capítulo 4).'],
    ['tr-hijacked', 'Hi-Jacked', 'b', 4, 'Termina la misión «VCIA Takedown» (capítulo 4).'],
    ['tr-top-world', 'Top Of The World, Ma', 'b', 4, 'Termina el capítulo 4.'],
    ['tr-snow', 'Snow Storm', 'b', 5, 'Termina la misión «Operation Savage Glory» (capítulo 5).'],
    ['tr-get-off', 'You Gotta Know When to Get Off', 'g', 5, 'Termina la última misión de la historia, «The End of the Road».']
  ].map(([id, name, grade, chapter, mission]) => ({
    id, name, grade, hidden: true, group: 'historia', story: true, chapter, mission,
    req: `Trofeo de la historia del capítulo ${chapter}.`,
    when: `Capítulo ${chapter}`,
    steps: ['Sigue la historia: salta solo al terminar la misión.', 'Es obligatorio para avanzar, así que no se puede perder.'],
    status: 'ok'
  }));

  const OTHERS = [
    /* ------------------------------ 100 % ------------------------------ */
    { id: 'tr-long-road', name: 'A Long Road', grade: 'g', group: 'cien',
      req: 'Completa el 100 % del juego.', when: 'Al acabar la historia (lo de antes ya cuenta)',
      steps: [
        'Termina la historia: entonces aparece la lista en Progreso → Estadísticas → 100 %.',
        'Lo que hiciste antes ya cuenta y nada de la lista se pierde.',
        'Se pide entero: todos los robos (con las 8 cámaras acorazadas y las 39 operaciones de bandas), los descubrimientos submarinos, todos los oros de las galerías de tiro, todas las carreras de drones y las 15 barajas de caza de Bret.',
        'De lo demás basta una parte: 100 misiones opcionales, 200 de 277 vehículos escaneados, 100 de 255 animales estudiados, 15 de 18 meditaciones, 70 de 80 desafíos, 300 acrobacias y 100 escaneos WAiNK.',
        'Ve por zonas y tacha lo que te falte en la lista del juego.'
      ],
      tip: 'Las entregas de Moses y de Randy cuentan como misiones opcionales, y una meditación hecha con Jason y con Lucia suma dos.',
      card: ['tab:cien', 'El 100 % en la Guía'], src: ['fb_trophies'], status: 'ok' },
    { id: 'tr-stunts', name: 'Cunning Stunts', grade: 's', group: 'cien',
      req: 'Completa 250 acrobacias.', when: 'Desde el principio',
      steps: [
        'Valen 250 cualesquiera de las 397: 130 saltos acrobáticos, 202 pasos bajo puentes, 40 vuelos «a cuchillo» (de canto) y 25 saltos base.',
        'Lo más rápido: pasar en avión o helicóptero por debajo de los puentes.',
        'El reto extra de cada acrobacia no hace falta.',
        'Lleva la cuenta en Progreso → Actividades → Acrobacias; el mapa del juego puede mostrar todos los puntos.'
      ],
      tip: 'El 100 % pide 300: ya que estás, sigue un poco más.', status: 'ok' },
    { id: 'tr-master', name: 'Master of None', grade: 'b', group: 'cien',
      req: 'Prueba una vez cada tipo de actividad.', when: 'Según avanzas',
      steps: [
        'Son 9 tipos: pesca, caza, golf, galería de tiro, billar (gana a un rival), baloncesto (encesta), un videojuego, ganar una carrera (de coches, un desafío de carrera o de drones Top Fun) y las acrobacias.',
        'De acrobacias, haz una de cada tipo para ir sobre seguro: salto, paso bajo puente, vuelo a cuchillo y salto base.',
        'Mira lo que te falta en Progreso → Actividades; en el mapa salen con iconos azules.'
      ],
      note: 'PowerPyx pide una acrobacia de cada tipo; GTABase dice que basta una cualquiera.',
      status: 'var' },
    { id: 'tr-shootist', name: 'The Shootist', grade: 's', group: 'cien',
      req: 'Consigue oro en todos los desafíos de las galerías de tiro.', when: 'Según descubres galerías',
      steps: [
        'Hay 12 galerías de tiro con 42 desafíos: necesitas oro en todos.',
        'Repite cada desafío hasta sacar el oro.',
        'Las galerías también suben tu Focus, que te vendrá bien para «Gunslinger».'
      ],
      card: ['c-range', 'Galerías de tiro'], status: 'ok' },
    { id: 'tr-top-fun', name: 'Top Fun', grade: 'b', group: 'cien',
      req: 'Gana una carrera de drones Top Fun en cada lugar.', when: 'Según descubres el mapa',
      steps: [
        'Hay 14 lugares de Top Fun con 42 carreras de drones en total.',
        'Para el trofeo basta con ganar una en cada lugar.',
        'El 100 % pide las 42: hazlas todas mientras estés allí y te ahorras volver.'
      ],
      status: 'ok' },
    { id: 'tr-races', name: 'Earn Cash, Not Kudos', grade: 'b', group: 'cien',
      req: 'Gana 20 carreras distintas.', when: 'Según descubres el mapa',
      steps: [
        'Hay 40 carreras: gana 20 diferentes.',
        'Ganar otra vez la misma no suma.',
        'Las hay en circuito, de barro y por la calle.'
      ],
      pois: [['poi-ev-raceway', 'Gellhorn Raceway']], card: ['c-races', 'Carreras'], status: 'ok' },
    { id: 'tr-arcade', name: 'Stick Fiddler', grade: 'b', group: 'cien',
      req: 'Termina un juego arcade.', when: 'Desde el capítulo 1',
      steps: [
        'En la tele de casa tienes tres juegos desde el capítulo 1: Tenebrae Lux, Street Trash III y Time Jackers Rewind.',
        'El cuarto, Bang For Your Buck, está en máquinas recreativas repartidas por Leonida.',
        'Llega al final de uno cualquiera (todos sus niveles).'
      ],
      pois: [['poi-ref-jason', 'Casa de Jason']], status: 'ok' },
    { id: 'tr-meditate', name: 'Positive Mental Attitude', grade: 'b', group: 'cien',
      req: 'Medita en todos los puntos de meditación de Leonida.', when: 'Capítulo 2 (tras «Coffee Break») para acabarlo',
      steps: [
        'Por si acaso, haz la del capítulo 1: la mañana después de «Down to Earth», en casa de Jason (Key Lento), sigue a Lucia al balcón y acepta cuando te ofrezca meditar.',
        'Hay 18 meditaciones en 10 lugares, con icono morado en el mapa.',
        'Meditar en un punto con Jason y otra vez con Lucia suma dos.',
        'La última pide a los dos juntos: desde «Coffee Break» (capítulo 2) puedes llamar a tu compañero e ir juntos.',
        'Lleva la cuenta en Progreso → Colecciones → Exploración → Meditaciones.'
      ],
      note: 'PowerPyx, GTABase y GIGA confirman que la meditación del capítulo 1 no hace falta; FinalBoss y GameLeap aconsejan no saltártela. Hacerla no cuesta nada.',
      pois: [['poi-ref-jason', 'Casa de Jason']], src: ['fb_trophies', 'gl_trophies', 'giga_trophies'], status: 'var' },
    { id: 'tr-cards', name: "Don't Touch My Deck", grade: 's', group: 'cien',
      req: 'Completa 3 colecciones de cartas.', when: 'Desde el principio',
      steps: [
        'Hay 18 colecciones de cartas coleccionables: basta con completar 3 cualesquiera.',
        'Mira cuánto te falta de cada una en Progreso → Colecciones.'
      ],
      status: 'ok' },
    { id: 'tr-waink', name: 'You WAiNKer!', grade: 's', group: 'cien',
      req: 'Escanea con WAiNK 100 lugares.', when: 'Desde el principio',
      steps: [
        'Abre la app WAiNK del móvil: mantén arriba en la cruceta y pulsa R1 / RB.',
        'Valen 100 cualesquiera: lugares emblemáticos (31), curiosidades (35), esculturas (23), vallas de Peewees (4) y grafitis No Flusher (15).',
        'Escanea todo lo llamativo que veas por el camino.'
      ],
      card: ['c-waink', 'Escaneos WAiNK'], status: 'ok' },
    { id: 'tr-challenges', name: 'One Last Thing', grade: 'b', group: 'cien',
      req: 'Completa 50 desafíos.', when: 'Desde el principio',
      steps: [
        'Hay 80 desafíos en Progreso → Desafíos; los hechos llevan un tic.',
        'Muchos se completan solos mientras juegas.',
        'El 100 % pide 70, así que este cae por el camino.'
      ],
      status: 'ok' },
    { id: 'tr-whip', name: 'Whip It Good', grade: 'b', group: 'cien',
      req: 'Descubre 100 vehículos.', when: 'Desde el principio',
      steps: [
        'Escanea 100 vehículos distintos con WAiNK: no hace falta conducirlos.',
        'Ponte junto a una calle con tráfico y escanea lo que pase.',
        'El 100 % pide 200 modelos, así que este sale solo.'
      ],
      status: 'ok' },
    { id: 'tr-goodtime', name: 'The Goodtime State', grade: 'b', group: 'cien',
      req: 'Explora todo Leonida.', when: 'Cuando puedas volar',
      steps: [
        'Quita la niebla de todo el mapa.',
        'Lo más rápido es en avión: sobrevuela cada zona que siga oscura en el mapa del juego.'
      ],
      card: ['v-air', 'Aviones y helicópteros'], status: 'ok' },
    { id: 'tr-strength', name: 'Personal Best', grade: 'b', hidden: true, group: 'cien',
      req: 'Lleva la fuerza al máximo con Jason y con Lucia.', when: 'Capítulo 2 (tras «Coffee Break»)',
      steps: [
        'Hazte socio de un gimnasio: salen en Mapa → Actividades (icono de pesa).',
        'Entrena con tu compañero al lado: mientras entrenas con uno, el otro entrena solo. Progreso doble.',
        'Tras la historia también puedes entrenar en casa.',
        'Mira la fuerza en el menú (Jason y Lucia → personaje → Fuerza).'
      ],
      status: 'ok' },

    /* ----------------------------- Encargos ----------------------------- */
    { id: 'tr-cal', name: 'Baited My Tackle', grade: 'b', group: 'encargos',
      req: 'Gana a Cal en un desafío de pesca.', when: 'Capítulo 1 (tras «Feng Shui»)',
      steps: [
        'Haz la misión «Feng Shui» del capítulo 1: ahí conoces a Cal.',
        'Al rato te escribe y marca un punto de pesca con icono morado al oeste de Key Lento.',
        'Haz su encargo de pesca y gánale.'
      ],
      at: AREA.keyLento, card: ['c-fish', 'Pesca'], status: 'ok' },
    { id: 'tr-andy', name: 'Road to Rehabilitation', grade: 'b', hidden: true, group: 'encargos',
      req: 'Completa la última misión de Andy.', when: 'Capítulo 3 · solo con Lucia',
      steps: [
        'En el capítulo 3, Andy llama a Lucia y le manda una dirección de Belville.',
        'Haz sus encargos en orden: «Climbing the Cellerichain», «Pay the Cellerica Fee», «Peach!», «Read the Label» y «Puff Puff Pass».',
        'El último da el trofeo. Siguen disponibles tras la historia.'
      ],
      at: AREA.belville, src: ['fb_trophies'], status: 'ok' },
    { id: 'tr-kenton', name: 'This Was No Boat Accident', grade: 'b', hidden: true, group: 'encargos',
      req: 'Completa la última misión de Kenton.', when: 'Capítulo 1; vuelve en el 2 o el 3',
      steps: [
        'Tras «Island Dreams» (capítulo 1), Kenton te llama y aparece su icono verde «KR» en Key Lento.',
        'Te manda a pecios: bucea hasta los cofres morados del mapa y desentierra el tesoro con el detector de metales.',
        'Al acabar el capítulo 1 desaparece un tiempo. Vuelve a escribir a Jason en el capítulo 2 o 3 (llamar a Brian con Jason lo adelanta, según PowerPyx).',
        'Remata con «Maritime Dispute», en su tienda: da el trofeo.'
      ],
      tip: 'Sus 7 tesoros cuentan para el 100 %: los ves en Progreso → Colecciones.',
      at: AREA.keyLento, card: ['c-dive', 'Buceo'], status: 'ok' },
    { id: 'tr-billy', name: 'The Lone Rider', grade: 'b', hidden: true, group: 'encargos',
      req: 'Completa la última misión de Billy.', when: 'Capítulo 2 (tras «Coffee Break»)',
      steps: [
        'Tras «Coffee Break», ve al Thrillbilly Mud Club (Kelly County).',
        'Empieza con «Thrillbillies»; Billy te avisa por mensaje de cada encargo nuevo.',
        'Sigue con «Twist Wrist Smash Grab», «Mall Rats» y «The Impaler».',
        'El quinto, «Hometown Heroes», da el trofeo. Siguen disponibles tras la historia.'
      ],
      tip: 'En la primera carrera basta con no llegar el último (según FinalBoss).',
      pois: [['poi-ev-mudclub', 'Thrillbilly Mud Club']], src: ['fb_trophies'], status: 'ok' },
    { id: 'tr-strangers', name: 'Strangers & Freaks', grade: 's', group: 'encargos',
      req: 'Completa 8 historias de extraños por Leonida.', when: 'Capítulos 2–4; siguen tras la historia',
      steps: [
        'Solo cuentan algunas. Según PowerPyx valen estas 9: Kirk (el Skunk Ape), Kyle, Alvan (turistas desaparecidos), Yago, Pilot Pete, el Dr. Merle («The Final Flush»), Freddie, Papa Audacity y Dodos Rising.',
        'No cuentan las de Moses, Tyrone, Yasmani, Andy, Billy ni Eddie.',
        'Mira el contador del trofeo antes y después del final de cada historia para ver qué ha sumado.',
        'No entran en el 100 % y siguen ahí tras la historia: déjalas para el final si quieres.'
      ],
      note: 'GTABase cuenta solo 8 válidas (sin Dodos Rising) y PowerPyx 9. Si las haces todas, vas sobrado.',
      tip: 'Según FinalBoss, Kyle se empieza con un folleto junto a la recepción del Starlet Motel (capítulo 2).',
      pois: [['poi-ref-starlet', 'Starlet Motel (Kyle)']], src: ['fb_trophies'], status: 'var' },
    { id: 'tr-randy', name: 'Supply & Demand', grade: 'b', hidden: true, group: 'encargos',
      req: 'Completa la última misión de Randy.', when: 'Capítulo 3 (tras «Clonin\u2019 Keys, Makin\u2019 Gs»)',
      steps: [
        'En «Clonin\u2019 Keys, Makin\u2019 Gs» (capítulo 3) consigues el Key Cloner para robar deportivos de lujo.',
        'Randy te da su lista de deseos con 16 coches: la ves en Mapa → Robos → Lista de Randy.',
        'Escanea deportivos con WAiNK para saber si están en la lista y llévalos a su garaje (icono «RK», oeste de Vice City). Si llegan enteros, paga más.',
        'Haz sus encargos: «Steal the Coquette D10», «Dale Mamba», «Mansion Thrax» y, al final, «Delivery Day», que da el trofeo.'
      ],
      tip: 'En la capa 🚗 Vehículos de esta app tienes dónde suele estar cada coche de la lista.',
      pois: [['poi-v-randy', 'Garaje de Randy']], card: ['v-randy', 'Lista de Randy'], status: 'ok' },
    { id: 'tr-tyrone', name: 'Spin On This!', grade: 'b', hidden: true, group: 'encargos',
      req: 'Completa la última misión de Tyrone.', when: 'Capítulo 3 (tras «Here, Kitty Kitty») · solo con Jason',
      steps: [
        'Tras «Here, Kitty Kitty» (capítulo 3) aparecen en Vice City marcadores morados de laboratorios.',
        'Con Jason, destrúyelos («Take Out Kitty Litter»). Mira los mensajes entre uno y otro.',
        'Cuando hayas destruido bastantes, Tyrone te da «Spin On This» («Shut Down the Labs»): complétala para el trofeo.'
      ],
      src: ['fb_trophies'], status: 'ok' },
    { id: 'tr-bret', name: 'Fair Game', grade: 'b', hidden: true, group: 'encargos',
      req: 'Caza un animal único para Bret.', when: 'Capítulo 2 (tras «Coffee Break») · solo con Jason',
      steps: [
        'Tras «Coffee Break», Bret escribe a Jason: haz «Veteran Hunted» en Lummox County. Te da el rifle Killtelligence SM-69 (después lo sacas de la taquilla de armas de cualquier Ammu-Nation).',
        'Abre sus barajas de caza (Mapa → Actividades → Target Deck) y caza los animales que pide.',
        'Mátalos de un tiro limpio al punto débil para que queden en estado bueno o perfecto, y llévaselos con Jason.',
        'Cualquier animal único de las 3 últimas barajas da el trofeo: la pantera, el coyote o el zorro blanco «Snapmatic».'
      ],
      tip: 'Atajo: caza uno de los 9 animales únicos Snapmatic, fotografía el cadáver para Bret y llámale. Para el 100 % harás las 15 barajas igualmente.',
      pois: [['poi-ev-hunting', 'Killtelligence (Bret)']], card: ['c-animals', 'Fauna'], rev: ['e-sm69'], status: 'ok' },
    { id: 'tr-moses', name: 'On the Spot', grade: 'b', group: 'encargos',
      req: 'Registra 10 vehículos en la app Scooter Bros.', when: 'Capítulo 2 (misión de Moses)',
      steps: [
        'La misión de Moses del capítulo 2 te da la app Scooter Bros.',
        'Necesitas sitio libre en tus garajes (mira «Little Boxes»).',
        'Lleva coches robados a su taller de Port Gellhorn, píntalos y regístralos. Al principio solo acepta coches sin rastreador: compruébalo escaneando con WAiNK.',
        'Desde el capítulo 3, cualquier Pay \u2019n\u2019 Spray registra también coches con rastreador estándar.',
        'Cada registro cuesta dinero: usa coches y motos baratos.'
      ],
      pois: [['poi-moses', 'Taller de Moses']], src: ['fb_trophies'], status: 'ok' },

    /* ------------------------- Robos y policía ------------------------- */
    { id: 'tr-hot', name: 'Hot Together', grade: 'b', group: 'robos',
      req: 'Pierde 4 estrellas de búsqueda junto a tu compañero.', when: 'Capítulo 2 (tras «Coffee Break»)',
      steps: [
        'Llama a tu compañero: mantén derecha en la cruceta y pulsa triángulo / Y.',
        'Consigue 4 estrellas de búsqueda.',
        'Escapa: solo cuenta cuando sales de la zona roja de búsqueda.',
        'Para despistarlos: una moto rápida o el túnel del tren al norte de Ambrosia, que esquiva policía y helicópteros.'
      ],
      tip: 'Los robos a cámaras acorazadas siempre dan 4 estrellas: suele caer ahí sin buscarlo.', status: 'ok' },
    { id: 'tr-retail', name: 'Retail Therapy', grade: 'b', group: 'robos',
      req: 'Roba 3 tiendas seguidas con tu compañero sin perder la búsqueda.', when: 'Capítulo 2 (tras «Coffee Break»)',
      steps: [
        'Ve con tu compañero y lleva chaleco, bombas lapa y Zombix para curarte.',
        'Roba 3 objetivos de robo (iconos verdes) seguidos mientras la búsqueda sigue activa (luces rojas y azules parpadeando).',
        'Si pierdes las estrellas entre una tienda y otra, empieza otra tanda.',
        'Buen sitio: las 3 joyerías del norte de Vice City, muy juntas (desde los trabajos de joyería de Yasmani, capítulo 3).'
      ],
      tip: 'El trofeo tarda unos 30 segundos en salir. Si no sale, roba una cuarta.',
      card: ['m-jewel', 'Joyerías'], src: ['fb_trophies'], status: 'ok' },
    { id: 'tr-sneak', name: 'Sneakthief', grade: 'b', group: 'robos',
      req: 'Roba una joyería sin que te detecten.', when: 'Capítulo 3 (trabajos de Yasmani)',
      steps: [
        'Haz los trabajos de joyería de Yasmani (capítulo 3): te dan la Snap Gun, una ganzúa silenciosa.',
        'Entra por la puerta trasera con la Snap Gun. Si la tiras abajo, salta la alarma.',
        'En la trastienda busca la nota con la combinación de la caja fuerte, borra las grabaciones y desactiva la alarma.',
        'Vacía la caja fuerte sin que te vean y sal por detrás.'
      ],
      tip: 'Richardson Jewelry & Diamonds (Vice City) va bien. Si te ven, vuelve cuando la joyería se reinicie.',
      pois: [['poi-ev-yasmani', 'Yasmani']], card: ['m-jewel', 'Joyerías'], rev: ['e-snap'], src: ['fb_trophies'], status: 'ok' },
    { id: 'tr-vaults', name: 'Maximum Withdrawal', grade: 's', group: 'robos',
      req: 'Roba 5 cámaras acorazadas y escapa.', when: 'Capítulo 4 («That\u2019s Where The Money Is…»)',
      steps: [
        'Haz la misión opcional «That\u2019s Where The Money Is…» (capítulo 4): su primer banco ya cuenta.',
        'Sigue un furgón de seguridad hasta su banco y entra en la cámara mientras está abierta.',
        'Pesa demasiado para uno: pásale una bolsa a tu compañero.',
        'Siempre dan 4 estrellas: huye en una moto rápida y cambia luego de vehículo.',
        'Repite en 5 bancos distintos. Hay 8, y el 100 % pide los 8.'
      ],
      tip: 'Yasmani vende chivatazos de furgones por 10.000 $ tras sus trabajos «Payday Loans». Cada cámara da hasta 205.000 $.',
      pois: [['poi-ev-yasmani', 'Yasmani']], card: ['m-vaults', 'Cámaras acorazadas'], src: ['fb_trophies'], status: 'ok' },
    { id: 'tr-blitz', name: 'A Classic Blitz Play', grade: 'b', group: 'robos',
      req: 'Roba un furgón blindado y escapa.', when: 'Cuando tengas bombas lapa',
      steps: [
        'Lo fácil: sale solo con el primer robo a una cámara acorazada (capítulo 4), al escapar de la zona roja o pasar por un Pay \u2019n\u2019 Spray.',
        'Antes de eso: cierra el paso a un furgón blindado, pega una bomba lapa en sus puertas traseras y vuélalas.',
        'Coge el dinero y escapa de la búsqueda.'
      ],
      card: ['m-vaults', 'Cámaras acorazadas'], src: ['fb_trophies'], status: 'ok' },
    { id: 'tr-pest', name: 'Pest Control', grade: 'b', group: 'robos',
      req: 'Roba una operación ilegal de cada banda.', when: 'Desde el capítulo 2',
      steps: [
        'Las operaciones ilegales son los iconos amarillos del mapa: mira de qué banda es cada una antes de ir.',
        'Roba una de cada una de las 9 bandas: coge todos los objetos de valor marcados y vete.',
        'Lleva la cuenta en Progreso → Bandas.'
      ],
      tip: 'El 100 % pide las 39 operaciones.',
      card: ['m-illegal', 'Operaciones ilegales'], src: ['fb_trophies'], status: 'ok' },
    { id: 'tr-bowling', name: "Let's Go Bowling", grade: 'b', hidden: true, group: 'robos',
      req: 'Completa el golpe a la bolera de Kolt & Associates.', when: 'Capítulo 2 («Hit Kingpin Bowling»)',
      steps: [
        'Es la operación de banda de Kingpin Bowling, en Port Gellhorn («Hit Kingpin Bowling», capítulo 2). Compra antes bombas lapa en Ammu-Nation.',
        'Coge los 3 objetos de valor: el reloj de lujo (despacho del sureste), la escopeta Gutterball Moreland 850 (mesa del noreste) y la caja fuerte (despacho del pasillo noreste).',
        'Para la caja fuerte: el código es 0300 según PowerPyx; si no te funciona, vuélala con una bomba lapa.',
        'Escapa de la policía: entonces salta el trofeo.'
      ],
      tip: 'No hace falta todo en una visita, pero el golpe tarda en volver a estar disponible.',
      at: AREA.gellhorn, card: ['m-illegal', 'Operaciones ilegales'], src: ['fb_trophies', 'giga_trophies'], status: 'ok' },
    { id: 'tr-payday', name: 'Bad Luck, I Guess', grade: 'b', hidden: true, group: 'robos',
      req: 'Vuelve a robar el Payday Loans del prólogo.', when: 'Capítulo 3 (tras «Credit Check») · solo con Lucia',
      steps: [
        'Tras «Credit Check» (capítulo 3), ve sola con Lucia al Payday Loans de Little Cuba (Vice City), el del prólogo.',
        'Neutraliza a la seguridad y vacía las 3 cajas registradoras.',
        'Huye a pie: si te vas en coche no cuenta.',
        'El trofeo sale al poco de ponerte a salvo.'
      ],
      at: AREA.littleCuba, status: 'ok' },
    { id: 'tr-dime', name: 'Dime on the Dollar', grade: 'b', group: 'robos',
      req: 'Gana 250.000 $ blanqueando billetes marcados.', when: 'Capítulo 3 (tras «Credit Check»)',
      steps: [
        'En «Credit Check» (capítulo 3) consigues el inhibidor de tinta (Dye Pack Jammer).',
        'Roba bancos y Payday Loans: el botín sale en billetes marcados.',
        'Véndelos a un perista: Yasmani, en Vice City, es el que más paga.',
        'Es un total acumulado: con los robos del 100 % te sobra.'
      ],
      pois: [['poi-ev-yasmani', 'Yasmani']], card: ['m-fences', 'Peristas'], src: ['fb_trophies'], status: 'ok' },
    { id: 'tr-gunslinger', name: 'Gunslinger', grade: 'b', group: 'robos',
      req: 'Abate a 5 enemigos en un solo uso de Combat Focus.', when: 'Cuando quieras; mejor con el Focus subido',
      steps: [
        'Combat Focus se activa mientras apuntas (pulsa los dos sticks).',
        'Dura poco: llena antes el Focus (come, bebe o dúchate en casa) y usa Adrenalina para alargarlo.',
        'Solo cuentan enemigos como los de las bandas: policías, soldados y civiles no.',
        'Una escopeta a corta distancia o un fusil de asalto van bien.'
      ],
      tip: 'Buen sitio: la operación de Irons Building Supply, en Ambrosia. Sube al tejado por la escalera: abajo se juntan 6 moteros. Guarda antes a mano.',
      at: AREA.ambrosia, status: 'ok' },

    /* --------------------------- Curiosidades --------------------------- */
    { id: 'tr-plane', name: 'Catch Me If You Can', grade: 'b', hidden: true, group: 'curiosas',
      req: 'Llévate un avión de pasajeros del aeropuerto de Vice City.', when: 'Cuando quieras',
      steps: [
        'Ve al aeropuerto de Vice City (VCIA).',
        'Elige un avión de pasajeros enganchado a una pasarela de embarque: los aparcados en la pista no valen. Las puertas E3 y E4 son las más fáciles.',
        'Atraviesa la valla de la pista y entra por la escalera que hay junto a la pasarela.',
        'Retrocede hasta la pista, despega y aléjate 1 km del aeropuerto.'
      ],
      lm: [['L345', 'Aeropuerto de Vice City']], status: 'ok' },
    { id: 'tr-tank', name: 'Challenging Tank', grade: 'b', hidden: true, group: 'curiosas',
      req: 'Roba un tanque Rhino y úsalo.', when: 'Cuando quieras',
      steps: [
        'Ve a la base militar Mile Zero Air Station, en Goose Key, al suroeste de Key Lento.',
        'Los tanques están en la parte sur de la base.',
        'Súbete a uno y dispara a los enemigos desde dentro hasta que salte el trofeo.'
      ],
      pois: [['poi-arma-milezero', 'Mile Zero Air Station']], card: ['v-base', 'Base militar'], status: 'ok' },
    { id: 'tr-martini', name: 'In The Beginning…', grade: 'b', hidden: true, group: 'curiosas',
      req: 'Tómate un cóctel con vistas en Ocean Beach.', when: 'Cuando llegues a Vice City',
      steps: [
        'Ve al Ocean View Rooftop Bar, en Ocean Beach (Vice City).',
        'Pide un Apple Martini.',
        'Bébetelo de pie junto a la barra y espera a que termine la animación antes de irte.'
      ],
      at: AREA.oceanBeach, src: ['fb_trophies'], status: 'ok' },
    { id: 'tr-banshee', name: 'Capital Offense', grade: 'b', hidden: true, group: 'curiosas',
      req: 'Sal de un concesionario atravesando el escaparate.', when: 'Capítulo 3 (Key Cloner)',
      steps: [
        'Consigue el Key Cloner en «Clonin\u2019 Keys, Makin\u2019 Gs» (capítulo 3).',
        'Ve al concesionario del sur de Vice City y clona la llave del Banshee azul del escaparate: solo vale ese coche.',
        'Arranca y sal a toda velocidad atravesando el cristal. El trofeo salta a los pocos segundos.'
      ],
      pois: [['poi-v-banshee', 'El Banshee azul']], status: 'ok' },
    { id: 'tr-actions', name: 'Actions Speak Louder', grade: 'b', hidden: true, group: 'curiosas',
      req: 'Haz 500 acciones que cambien tu perfil criminal.', when: 'Desde el principio',
      steps: [
        'Activa las notificaciones del Perfil criminal en Ajustes → Interfaz.',
        'Casi todo el mundo lo consigue sin buscarlo: robos, huidas limpias, borrar pruebas…',
        'Mira el contador de 500 en la lista de trofeos.'
      ],
      tip: 'No te acerques al perfil «Irredeemable»: es permanente.', src: ['fb_trophies'], status: 'ok' },
    { id: 'tr-ufo', name: 'The Truth Is Out There', grade: 'b', hidden: true, group: 'curiosas',
      req: 'Descubre qué pasa en el bosque de Kelly County (easter egg del OVNI).', when: 'De noche, después de las 2:00',
      steps: [
        'Ve solo, sin tu compañero, a la carretera al noroeste del Starlet Motel (Kelly County) después de las 2:00.',
        'Busca un coche parado con las luces parpadeando. No siempre aparece: si no está, vete y vuelve.',
        'Sigue el camino que entra en el bosque junto al coche hasta el OVNI y acércate.',
        'Ayuda a la mujer abducida a volver a su coche.'
      ],
      pois: [['poi-ufo', 'Dónde aparece']], status: 'ok' },
    { id: 'tr-ten-pin', name: 'Ten Pin', grade: 'b', hidden: true, group: 'curiosas',
      req: 'Derriba a 10 peatones a patadas desde una moto en 60 segundos.', when: 'Cuando quieras',
      steps: [
        'Súbete a una moto o una bici cualquiera.',
        'Da patadas a 10 peatones en menos de 60 segundos (cuadrado / X mientras conduces).',
        'Hazlo en calles llenas de gente: Vice City u Ocean Beach.'
      ],
      status: 'ok' },
    { id: 'tr-treat', name: 'Treat Yo Self', grade: 'b', group: 'curiosas',
      req: 'Gasta 100.000 $ en tiendas.', when: 'Desde el principio',
      steps: [
        'Cuenta lo que gastas en todas las tiendas juntas.',
        'Lo que más rápido suma: armas, mejoras de coche y tatuajes.',
        'Si al final te falta, usa los filtros de tiendas del mapa del juego.'
      ],
      src: ['fb_trophies'], status: 'ok' },
    { id: 'tr-boxes', name: 'Little Boxes', grade: 'b', group: 'curiosas',
      req: 'Compra todos los garajes.', when: 'Capítulo 2 (tras «Daily Driver»)',
      steps: [
        'Tras «Daily Driver» (capítulo 2), abre la app Vice City Real Estate en el móvil.',
        'Compra los 8 garajes de pago: unos 160.000 $ en total.',
        'Los 4 garajes que te da la historia no cuentan.'
      ],
      card: ['g-mitchell', 'Los 8 garajes y sus precios'], rev: ['c-garages'], src: ['fb_trophies'], status: 'ok' }
  ];

  const LIST = OTHERS.concat(STORY).map((t) => Object.assign({ hidden: false, pois: [], lm: [], src: [] }, t, {
    src: BASE_SRC.concat((t.src || []).filter((k) => !BASE_SRC.includes(k)))
  }));

  window.LEONIDA_TROPHIES = Object.freeze({ meta: META, groups: GROUPS, list: LIST });
})();
