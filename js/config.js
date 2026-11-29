// =====================================================================
//  CONFIG.JS — Todos los números del juego viven aquí.
//
//  Funciona como un diccionario de Python: cambia un valor, guarda y
//  recarga el navegador (F5). No hace falta tocar el resto del código
//  para equilibrar el juego.
//
//  Medidas: distancias en CASILLAS del mapa (1 casilla ≈ 1 soldado),
//  velocidades en casillas/segundo, tiempos en segundos.
// =====================================================================

const CONFIG = {

  mapa: {
    semilla: 3,          // cambia el número para otros mapas (bosques, casas, campamentos...)
    pxPorCasilla: 14,    // tamaño de una casilla con zoom 1
    densidadBosque: 0.55,
    margenX: 30,         // casillas de campo entre la muralla exterior y el borde (izq./der.)
    margenY: 24,         // casillas de campo entre la muralla exterior y el borde (arriba/abajo)
  },

  castillo: {
    grosorMuro: 2,       // casillas de ancho del adarve (el pasillo de la muralla)
    anchoPuerta: 4,
    vidaPuerta: 1500,
    radioPlaza: 4,       // la plaza central: si el enemigo la toma, pierdes
    tiempoCaptura: 75,   // segundos que el enemigo tiene que tenerla SIN defensores para tomarla
    recuperacionCaptura: 2,  // tus tropas la recuperan este nº de veces más rápido
  },

  // Las torres de la muralla disparan solas a los enemigos cercanos
  torres: {
    alcance: 15,
    cadencia: 2.4,       // segundos entre disparos
    daño: 9,
    precision: 0.55,
  },

  combate: {
    bonusAlcanceMuro: 1.3,     // los tiradores en la muralla llegan más lejos
    coberturaMuro: 0.35,       // daño a distancia que recibe quien está en la muralla (0.35 = 35%)
    tiempoColocarEscala: 5,
    tiempoSubir: 1.8,          // segundos que tarda un soldado en subir por una escala
    tiempoDerribarEscala: 2.5, // defensores junto a una escala vacía la tiran abajo
    recargaEscala: 10,         // tras perder una escala, tardan esto en colocar otra
    bonusDefensorMuro: 1.5,    // tus soldados cuerpo a cuerpo en la muralla pegan más fuerte (ventaja de altura)
    moralHuida: 0.2,           // un regimiento enemigo FUERA de las murallas huye con este % de soldados
    moralHuidaDentro: 0.1,     // ...y DENTRO del castillo aguanta hasta este %
    moralEjercito: 0.25,       // si al ejército enemigo le queda este % del total, huye entero
    radioReaccion: 2.5,        // un soldado defiende su puesto contra enemigos a esta distancia
    aggroRegimiento: 7,        // un regimiento en campo abierto ataca enemigos a esta distancia
  },

  // ---------------------------------------------------------------
  //  TIPOS DE TROPA (los usan tanto tú como el enemigo)
  //  soldados/filas: tamaño y forma del regimiento
  //  armadura: reduce el daño (0 a 1)
  //  alcance: distancia de ataque (cuerpo a cuerpo ≈ 0.5)
  //  distancia: true = dispara proyectiles
  //  precision: probabilidad de acertar
  //  bonusContra: multiplica el daño contra ciertos tipos
  //  carga: multiplica el primer golpe tras correr (caballería)
  // ---------------------------------------------------------------
  tropas: {
    infanteria: {
      nombre: 'Infantería', icono: '🛡️', soldados: 20, filas: 4,
      vida: 40, ataque: 7, armadura: 0.35, alcance: 0.5, cadencia: 1.1, velocidad: 2.2,
      radio: 0.36, arma: 'espada', escudo: true,
    },
    lanceros: {
      nombre: 'Lanceros', icono: '🔱', soldados: 20, filas: 4,
      vida: 40, ataque: 6, armadura: 0.25, alcance: 0.9, cadencia: 1.3, velocidad: 2.0,
      radio: 0.36, arma: 'lanza', bonusContra: { caballeria: 2.5, ariete: 1.5 },
    },
    arqueros: {
      nombre: 'Arqueros', icono: '🏹', soldados: 16, filas: 2,
      vida: 24, ataque: 6, armadura: 0.05, alcance: 14, cadencia: 2.2, velocidad: 2.2,
      radio: 0.34, arma: 'arco', distancia: true, precision: 0.6, ataqueCerca: 3,
    },
    ballesteros: {
      nombre: 'Ballesteros', icono: '🎯', soldados: 12, filas: 2,
      vida: 28, ataque: 13, armadura: 0.15, alcance: 16, cadencia: 3.8, velocidad: 2.0,
      radio: 0.34, arma: 'ballesta', distancia: true, precision: 0.75, ataqueCerca: 3,
    },
    caballeria: {
      nombre: 'Caballería', icono: '🐎', soldados: 10, filas: 2,
      vida: 75, ataque: 11, armadura: 0.3, alcance: 0.6, cadencia: 1.1, velocidad: 5,
      radio: 0.55, arma: 'espada', montado: true, carga: 2.2,
    },
    ariete: {
      nombre: 'Ariete', icono: '🪵', soldados: 1, filas: 1,
      vida: 600, ataque: 70, armadura: 0.3, armaduraDistancia: 0.9, alcance: 0.4, cadencia: 2.5, velocidad: 0.8,
      radio: 1.1, especial: 'ariete',
    },
  },

  // ---------------------------------------------------------------
  //  ALMENARAS: por el mapa hay campamentos aliados. Durante el
  //  despliegue puedes encender la almenara de UNO y sus tropas
  //  llegarán en mitad de la batalla. Tardan más cuanto más lejos están.
  // ---------------------------------------------------------------
  almenaras: {
    numeroCampamentos: 3,
    porAsedio: 1,
    segundosPorCasilla: 2,     // retraso = distancia al castillo * esto
    plantillas: [
      { nombre: 'Aldea de Robledo', tropas: ['infanteria', 'arqueros'] },
      { nombre: 'Señorío de Valdehorno', tropas: ['caballeria', 'caballeria'] },
      { nombre: 'Monasterio de San Telmo', tropas: ['lanceros', 'infanteria'] },
      { nombre: 'Villa de Puertollano', tropas: ['ballesteros', 'arqueros'] },
      { nombre: 'Fortín del Paso', tropas: ['infanteria', 'lanceros', 'ballesteros'] },
    ],
  },

  // ---------------------------------------------------------------
  //  ASEDIOS (la campaña). Cada uno es UNA gran batalla.
  //
  //  murallas: lista de anillos, del EXTERIOR al INTERIOR.
  //     mitad   -> la muralla mide 2*mitad casillas de lado
  //     puertas -> en qué lados hay puerta ('norte', 'sur', 'este', 'oeste')
  //     torresIntermedias -> torres extra a mitad de cada lienzo de muralla
  //  casas: densidad de casas dentro del recinto interior (0 = ninguna)
  //  tiempoBatalla: si resistes este tiempo, ganas
  //  guarnicion: tu ejército
  //  enemigos: su ejército. Roles:
  //     escala  -> lleva escalas, las apoya en la muralla y sube
  //     ariete  -> va a por la puerta (de su lado, o la más cercana)
  //     apoyo   -> tiradores que disparan a la muralla
  //     asalto  -> espera una brecha (puerta rota o escalas) y entra
  //     jinetes -> caza tus tropas fuera de la muralla o carga por la brecha
  // ---------------------------------------------------------------
  asedios: [
    {
      nombre: 'Fuerte de Robledo',
      descripcion: 'Una empalizada de piedra con una sola puerta. Una avanzadilla enemiga quiere tomarla.',
      murallas: [{ mitad: 9, puertas: ['sur'] }],
      casas: 0,
      tiempoBatalla: 240,
      guarnicion: ['infanteria', 'infanteria', 'lanceros', 'arqueros', 'arqueros'],
      enemigos: [
        { tipo: 'infanteria', rol: 'escala', lado: 'este', escalas: 3 },
        { tipo: 'infanteria', rol: 'escala', lado: 'este', escalas: 3 },
        { tipo: 'arqueros', rol: 'apoyo', lado: 'este' },
        { tipo: 'infanteria', rol: 'escala', lado: 'este', escalas: 2 },
        { tipo: 'ariete', rol: 'ariete', lado: 'sur' },
        { tipo: 'infanteria', rol: 'asalto', lado: 'sur' },
        { tipo: 'arqueros', rol: 'apoyo', lado: 'sur' },
      ],
    },
    {
      nombre: 'Castillo de Valdehorno',
      descripcion: 'Un castillo con dos puertas. El enemigo llega por el norte y el oeste con caballería.',
      murallas: [{ mitad: 12, puertas: ['norte', 'sur'] }],
      casas: 0.3,
      tiempoBatalla: 300,
      guarnicion: ['infanteria', 'infanteria', 'lanceros', 'arqueros', 'arqueros', 'caballeria'],
      enemigos: [
        { tipo: 'ariete', rol: 'ariete', lado: 'norte' },
        { tipo: 'infanteria', rol: 'asalto', lado: 'norte' },
        { tipo: 'infanteria', rol: 'escala', lado: 'norte', escalas: 3 },
        { tipo: 'arqueros', rol: 'apoyo', lado: 'norte' },
        { tipo: 'caballeria', rol: 'jinetes', lado: 'norte' },
        { tipo: 'infanteria', rol: 'escala', lado: 'oeste', escalas: 3 },
        { tipo: 'infanteria', rol: 'escala', lado: 'oeste', escalas: 3 },
        { tipo: 'lanceros', rol: 'escala', lado: 'oeste', escalas: 2 },
        { tipo: 'ballesteros', rol: 'apoyo', lado: 'oeste' },
        { tipo: 'arqueros', rol: 'apoyo', lado: 'oeste' },
      ],
    },
    {
      nombre: 'Gran castillo de Puertollano',
      descripcion: 'Cuatro puertas, torres en cada lienzo y un barrio de casas. Dos ejércitos atacan a la vez.',
      murallas: [{ mitad: 15, puertas: ['norte', 'sur', 'este', 'oeste'], torresIntermedias: true }],
      casas: 0.5,
      tiempoBatalla: 360,
      guarnicion: ['infanteria', 'infanteria', 'infanteria', 'lanceros', 'arqueros', 'arqueros', 'ballesteros', 'caballeria'],
      enemigos: [
        { tipo: 'ariete', rol: 'ariete', lado: 'este' },
        { tipo: 'lanceros', rol: 'asalto', lado: 'este' },
        { tipo: 'infanteria', rol: 'escala', lado: 'este', escalas: 3 },
        { tipo: 'infanteria', rol: 'escala', lado: 'este', escalas: 3 },
        { tipo: 'arqueros', rol: 'apoyo', lado: 'este' },
        { tipo: 'ballesteros', rol: 'apoyo', lado: 'este' },
        { tipo: 'ariete', rol: 'ariete', lado: 'sur' },
        { tipo: 'infanteria', rol: 'asalto', lado: 'sur' },
        { tipo: 'infanteria', rol: 'escala', lado: 'sur', escalas: 3 },
        { tipo: 'arqueros', rol: 'apoyo', lado: 'sur' },
        { tipo: 'caballeria', rol: 'jinetes', lado: 'sur' },
        { tipo: 'infanteria', rol: 'escala', lado: 'norte', escalas: 3 },
        { tipo: 'infanteria', rol: 'escala', lado: 'norte', escalas: 3 },
        { tipo: 'infanteria', rol: 'asalto', lado: 'norte' },
        { tipo: 'ballesteros', rol: 'apoyo', lado: 'norte' },
      ],
    },
    {
      nombre: 'Ciudadela de San Telmo',
      descripcion: 'Doble muralla: si cae la exterior, aún puedes resistir tras la interior. El rey enemigo lo lanza todo.',
      murallas: [
        { mitad: 19, puertas: ['norte', 'sur', 'este', 'oeste'], torresIntermedias: true },
        { mitad: 10, puertas: ['norte', 'sur'] },
      ],
      casas: 0.5,
      tiempoBatalla: 420,
      guarnicion: ['infanteria', 'infanteria', 'infanteria', 'lanceros', 'lanceros', 'arqueros', 'arqueros', 'arqueros', 'ballesteros', 'caballeria'],
      enemigos: [
        { tipo: 'ariete', rol: 'ariete', lado: 'norte' },
        { tipo: 'infanteria', rol: 'asalto', lado: 'norte' },
        { tipo: 'lanceros', rol: 'asalto', lado: 'norte' },
        { tipo: 'infanteria', rol: 'escala', lado: 'norte', escalas: 3 },
        { tipo: 'arqueros', rol: 'apoyo', lado: 'norte' },
        { tipo: 'ballesteros', rol: 'apoyo', lado: 'norte' },
        { tipo: 'caballeria', rol: 'jinetes', lado: 'norte' },
        { tipo: 'ariete', rol: 'ariete', lado: 'oeste' },
        { tipo: 'infanteria', rol: 'escala', lado: 'oeste', escalas: 3 },
        { tipo: 'infanteria', rol: 'escala', lado: 'oeste', escalas: 3 },
        { tipo: 'infanteria', rol: 'asalto', lado: 'oeste' },
        { tipo: 'arqueros', rol: 'apoyo', lado: 'oeste' },
        { tipo: 'infanteria', rol: 'escala', lado: 'sur', escalas: 3 },
        { tipo: 'lanceros', rol: 'asalto', lado: 'sur' },
        { tipo: 'arqueros', rol: 'apoyo', lado: 'sur' },
        { tipo: 'caballeria', rol: 'jinetes', lado: 'sur' },
        { tipo: 'infanteria', rol: 'escala', lado: 'sur', escalas: 3 },
        { tipo: 'ariete', rol: 'ariete', lado: 'este' },
        { tipo: 'infanteria', rol: 'escala', lado: 'este', escalas: 3 },
        { tipo: 'infanteria', rol: 'escala', lado: 'este', escalas: 3 },
        { tipo: 'infanteria', rol: 'asalto', lado: 'este' },
        { tipo: 'arqueros', rol: 'apoyo', lado: 'este' },
      ],
    },
  ],

  // Renombre (se guarda entre partidas; servirá para las mejoras)
  renombre: { porVictoria: 30, porCadaBajas: 10 /* 1 punto por cada 10 enemigos */, porSegundoSobrante: 0.1 },
};
