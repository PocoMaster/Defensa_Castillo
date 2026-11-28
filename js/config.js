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
    ancho: 96,
    alto: 72,
    semilla: 3,          // cambia el número para otro mapa (bosques, campamentos aliados...)
    pxPorCasilla: 14,    // tamaño de una casilla con zoom 1
    densidadBosque: 0.55,
  },

  castillo: {
    mitad: 10,           // la muralla mide 2*mitad casillas de lado (exterior)
    grosorMuro: 2,       // casillas de ancho del adarve (el pasillo de la muralla)
    anchoPuerta: 4,
    mitadTorreon: 3,     // edificio central (si cae, pierdes)
    vidaTorreon: 4000,
    vidaPuerta: 900,
    reparacionPuertaEntreRondas: 0.5,   // fracción de la vida que recupera una puerta rota
    reparacionTorreonEntreRondas: 400,
  },

  combate: {
    bonusAlcanceMuro: 1.3,     // los tiradores en la muralla llegan más lejos
    coberturaMuro: 0.35,       // daño a distancia que recibe quien está en la muralla (0.35 = 35%)
    tiempoColocarEscala: 3,
    tiempoSubir: 1.4,          // segundos que tarda un soldado en subir por una escala
    tiempoDerribarEscala: 2.5, // defensores junto a una escala vacía la tiran abajo
    recargaEscala: 6,          // tras perder una escala, tardan esto en colocar otra
    moralHuida: 0.3,           // un regimiento enemigo huye al quedarle este % de soldados
    radioReaccion: 2.5,        // un soldado defiende su puesto contra enemigos a esta distancia
    aggroRegimiento: 7,        // un regimiento en campo abierto ataca enemigos a esta distancia
    reposicionEntreRondas: 0.3, // % de bajas que recupera un regimiento entre rondas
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

  // Tu ejército al empezar (se coloca en el patio del castillo)
  ejercitoInicial: ['infanteria', 'infanteria', 'lanceros', 'arqueros', 'arqueros', 'caballeria'],

  // ---------------------------------------------------------------
  //  ALMENARAS: por el mapa hay campamentos aliados. Entre rondas
  //  enciendes la almenara de UNO y sus tropas llegan durante la
  //  siguiente ronda. Tardan más cuanto más lejos están.
  //  Los aliados se quedan contigo el resto del asedio.
  // ---------------------------------------------------------------
  almenaras: {
    numeroCampamentos: 4,
    porRonda: 1,
    segundosPorCasilla: 0.9,   // retraso = distancia al castillo * esto
    plantillas: [
      { nombre: 'Aldea de Robledo', tropas: ['infanteria', 'arqueros'] },
      { nombre: 'Señorío de Valdehorno', tropas: ['caballeria', 'caballeria'] },
      { nombre: 'Monasterio de San Telmo', tropas: ['lanceros', 'infanteria', 'infanteria'] },
      { nombre: 'Villa de Puertollano', tropas: ['ballesteros', 'arqueros'] },
      { nombre: 'Fortín del Paso', tropas: ['infanteria', 'lanceros', 'ballesteros'] },
    ],
  },

  // ---------------------------------------------------------------
  //  RONDAS DE ASALTO
  //  Cada ronda el enemigo forma su ejército frente a uno o varios
  //  lados del castillo y asalta. Roles:
  //    escala  -> lleva escalas, las apoya en la muralla y sube
  //    ariete  -> va a por la puerta de ese lado
  //    apoyo   -> tiradores que disparan a la muralla
  //    asalto  -> espera una brecha (puerta rota o escalas) y entra
  //    jinetes -> caza tus tropas fuera de la muralla o carga por la puerta rota
  // ---------------------------------------------------------------
  rondas: [
    { regimientos: [
      { tipo: 'infanteria', rol: 'escala', lado: 'este', escalas: 3 },
      { tipo: 'infanteria', rol: 'escala', lado: 'este', escalas: 3 },
      { tipo: 'arqueros', rol: 'apoyo', lado: 'este' },
    ]},
    { regimientos: [
      { tipo: 'infanteria', rol: 'escala', lado: 'norte', escalas: 3 },
      { tipo: 'ariete', rol: 'ariete', lado: 'norte' },
      { tipo: 'infanteria', rol: 'asalto', lado: 'norte' },
      { tipo: 'arqueros', rol: 'apoyo', lado: 'norte' },
      { tipo: 'infanteria', rol: 'escala', lado: 'este', escalas: 3 },
    ]},
    { regimientos: [
      { tipo: 'infanteria', rol: 'escala', lado: 'este', escalas: 3 },
      { tipo: 'infanteria', rol: 'escala', lado: 'este', escalas: 3 },
      { tipo: 'arqueros', rol: 'apoyo', lado: 'este' },
      { tipo: 'ariete', rol: 'ariete', lado: 'sur' },
      { tipo: 'lanceros', rol: 'asalto', lado: 'sur' },
      { tipo: 'caballeria', rol: 'jinetes', lado: 'sur' },
      { tipo: 'ballesteros', rol: 'apoyo', lado: 'sur' },
    ]},
    { regimientos: [
      { tipo: 'infanteria', rol: 'escala', lado: 'oeste', escalas: 4 },
      { tipo: 'infanteria', rol: 'escala', lado: 'oeste', escalas: 4 },
      { tipo: 'ariete', rol: 'ariete', lado: 'oeste' },
      { tipo: 'arqueros', rol: 'apoyo', lado: 'oeste' },
      { tipo: 'infanteria', rol: 'escala', lado: 'norte', escalas: 3 },
      { tipo: 'ariete', rol: 'ariete', lado: 'norte' },
      { tipo: 'ballesteros', rol: 'apoyo', lado: 'norte' },
      { tipo: 'caballeria', rol: 'jinetes', lado: 'norte' },
      { tipo: 'infanteria', rol: 'asalto', lado: 'norte' },
    ]},
    { regimientos: [
      { tipo: 'infanteria', rol: 'escala', lado: 'este', escalas: 4 },
      { tipo: 'infanteria', rol: 'escala', lado: 'este', escalas: 4 },
      { tipo: 'ariete', rol: 'ariete', lado: 'este' },
      { tipo: 'arqueros', rol: 'apoyo', lado: 'este' },
      { tipo: 'ballesteros', rol: 'apoyo', lado: 'este' },
      { tipo: 'lanceros', rol: 'asalto', lado: 'este' },
      { tipo: 'infanteria', rol: 'escala', lado: 'sur', escalas: 4 },
      { tipo: 'ariete', rol: 'ariete', lado: 'sur' },
      { tipo: 'arqueros', rol: 'apoyo', lado: 'sur' },
      { tipo: 'caballeria', rol: 'jinetes', lado: 'sur' },
      { tipo: 'caballeria', rol: 'jinetes', lado: 'norte' },
      { tipo: 'infanteria', rol: 'escala', lado: 'norte', escalas: 3 },
      { tipo: 'infanteria', rol: 'asalto', lado: 'norte' },
    ]},
  ],

  // Segundos que el enemigo espera formado antes de lanzar el asalto
  esperaAntesDelAsalto: 25,

  // Renombre (se guarda entre partidas; servirá para las mejoras)
  renombre: { porRonda: 10, porVictoria: 50, porCadaBajas: 10 /* 1 punto por cada 10 enemigos */ },
};
