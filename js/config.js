// =====================================================================
//  CONFIG.JS — Todos los números del juego viven aquí.
//
//  Es el archivo pensado para que lo toques tú: funciona como un
//  diccionario de Python. Cambia un valor, guarda, recarga el navegador
//  (F5) y verás el efecto. No hace falta tocar el resto del código para
//  equilibrar el juego.
//
//  Unidades de medida:
//    - Distancias y alcances: en CASILLAS del mapa (1 = una baldosa).
//    - Velocidades: casillas por segundo.
//    - Cadencia: segundos entre ataques (más bajo = ataca más rápido).
//    - Tiempos de oleadas y almenaras: segundos desde que empieza la oleada.
// =====================================================================

const CONFIG = {

  mapa: {
    ancho: 18,          // casillas en el eje X
    alto: 18,           // casillas en el eje Y
    tileAncho: 64,      // píxeles de cada baldosa isométrica (ancho)
    tileAlto: 32,       // píxeles de cada baldosa isométrica (alto)
    semilla: 7,         // cambia este número para otro reparto de árboles
    arboles: 34,
    rocas: 12,
  },

  castillo: {
    x: 5.5, y: 12.5,    // posición del centro del castillo
    vida: 1200,
    defensa: 0.5,       // multiplicador del daño que recibe el castillo (0.5 = la mitad). Los arietes lo ignoran
    radio: 1.9,         // tamaño "físico" (las tropas no pueden atravesarlo)
    zonaDespliegue: 6.5, // radio alrededor del castillo donde puedes colocar tropas
    torres: { daño: 6, alcance: 5, cadencia: 1.0 }, // el castillo dispara solo
  },

  economia: {
    oroInicial: 150,
    oroPorOleada: 50,        // oro al superar una oleada...
    bonusPorOleada: 10,      // ...más este extra multiplicado por el nº de oleada
    reembolsoVenta: 0.75,    // al vender tropas de oleadas anteriores (las recién compradas devuelven el 100%)
    curacionEntreOleadas: 0.5, // fracción de la vida perdida que recuperan tus tropas entre oleadas
    reparacionCastillo: 60,  // vida que recupera el castillo entre oleadas
  },

  // ---------------------------------------------------------------
  //  TUS TROPAS (se compran en la fase de preparación)
  //  dibujo: estilo visual (ver js/dibujo.js)
  //  proyectil: si dispara a distancia ('flecha'), si no ataca cuerpo a cuerpo
  //  aggro: distancia a la que detecta enemigos y va a por ellos
  //  bonusContra: multiplicador de daño contra ciertos enemigos
  // ---------------------------------------------------------------
  unidades: {
    soldado: {
      nombre: 'Soldado', icono: '🗡️', coste: 20,
      vida: 110, daño: 11, alcance: 0.6, cadencia: 1.0, velocidad: 1.2, aggro: 3.5,
      dibujo: 'soldado',
      descripcion: 'Barato y resistente. Aguanta la línea.',
    },
    arquero: {
      nombre: 'Arquero', icono: '🏹', coste: 25,
      vida: 50, daño: 8, alcance: 4.5, cadencia: 1.3, velocidad: 1.1, aggro: 5,
      proyectil: 'flecha', dibujo: 'arquero',
      descripcion: 'Dispara de lejos. Frágil: protégelo.',
    },
    lancero: {
      nombre: 'Lancero', icono: '🔱', coste: 30,
      vida: 130, daño: 12, alcance: 1.0, cadencia: 1.4, velocidad: 1.0, aggro: 3.5,
      bonusContra: { jinete: 2.5, bruto: 1.5, jefe: 1.5 }, dibujo: 'lancero',
      descripcion: 'Letal contra jinetes y brutos.',
    },
    caballero: {
      nombre: 'Caballero', icono: '🐎', coste: 50,
      vida: 220, daño: 20, alcance: 0.7, cadencia: 1.2, velocidad: 1.9, aggro: 3.5,
      montado: true, tamaño: 1.1, dibujo: 'caballero',
      descripcion: 'Rápido y duro. Ideal para tapar huecos.',
    },
  },

  // ---------------------------------------------------------------
  //  ENEMIGOS
  //  recompensa: oro que ganas al matarlo
  //  soloCastillo: ignora tus tropas y va directo a las murallas
//  asedio: hace daño completo al castillo (ignora su defensa)
  // ---------------------------------------------------------------
  enemigos: {
    bandido: {
      nombre: 'Bandido', icono: '🔪',
      vida: 40, daño: 6, alcance: 0.6, cadencia: 1.0, velocidad: 1.0, aggro: 2.5,
      recompensa: 3, dibujo: 'bandido',
    },
    tirador: {
      nombre: 'Tirador', icono: '🎯',
      vida: 30, daño: 7, alcance: 4, cadencia: 1.6, velocidad: 0.9, aggro: 4.5,
      recompensa: 5, proyectil: 'flecha', dibujo: 'tirador',
    },
    bruto: {
      nombre: 'Bruto', icono: '🪓',
      vida: 170, daño: 16, alcance: 0.7, cadencia: 1.5, velocidad: 0.7, aggro: 2,
      recompensa: 10, tamaño: 1.35, dibujo: 'bruto',
    },
    jinete: {
      nombre: 'Jinete', icono: '🏇',
      vida: 70, daño: 9, alcance: 0.7, cadencia: 1.0, velocidad: 2.0, aggro: 2.5,
      recompensa: 6, montado: true, dibujo: 'jinete',
    },
    ariete: {
      nombre: 'Ariete', icono: '🪵',
      vida: 320, daño: 60, alcance: 0.4, cadencia: 2.5, velocidad: 0.45, aggro: 0,
      recompensa: 20, soloCastillo: true, asedio: true, tamaño: 1.2, dibujo: 'ariete',
    },
    jefe: {
      nombre: 'Señor de la Guerra', icono: '👑',
      vida: 1500, daño: 40, alcance: 0.9, cadencia: 1.6, velocidad: 0.6, aggro: 3,
      recompensa: 100, tamaño: 1.7, dibujo: 'jefe',
    },
  },

  // ---------------------------------------------------------------
  //  ENTRADAS: zonas del borde del mapa por donde aparecen unidades.
  //  x e y son rangos [mínimo, máximo]; se elige un punto al azar dentro.
  // ---------------------------------------------------------------
  entradas: {
    este:  { nombre: 'Este',  x: [17.4, 17.4], y: [3, 15] },   // enemigos
    norte: { nombre: 'Norte', x: [7, 16],      y: [0.6, 0.6] }, // enemigos
    oeste: { nombre: 'Oeste', x: [0.6, 0.6],   y: [6, 10] },   // refuerzos
    sur:   { nombre: 'Sur',   x: [2, 8],       y: [17.4, 17.4] }, // refuerzos
  },

  // ---------------------------------------------------------------
  //  ALMENARAS: en la preparación pagas por encenderlas y, durante la
  //  oleada, llegan refuerzos TEMPORALES tras "retraso" segundos.
  //  Cuanto más lejos el aliado, más tarda pero más fuerte es.
  //  reunion: punto al que marchan al llegar (luego puedes moverlos).
  //  desdeOleada: a partir de qué oleada está disponible.
  // ---------------------------------------------------------------
  almenaras: [
    {
      nombre: 'Almenara del Bosque', coste: 30, retraso: 15, desdeOleada: 1,
      x: 2.5, y: 7.5, entrada: 'oeste', reunion: { x: 8.5, y: 9 },
      refuerzos: [{ tipo: 'arquero', cantidad: 4 }],
    },
    {
      nombre: 'Almenara del Río', coste: 55, retraso: 30, desdeOleada: 2,
      x: 9.5, y: 16, entrada: 'sur', reunion: { x: 10, y: 12 },
      refuerzos: [{ tipo: 'caballero', cantidad: 3 }, { tipo: 'lancero', cantidad: 2 }],
    },
    {
      nombre: 'Almenara de la Montaña', coste: 90, retraso: 45, desdeOleada: 5,
      x: 1.5, y: 15.5, entrada: 'sur', reunion: { x: 9, y: 11 },
      refuerzos: [{ tipo: 'caballero', cantidad: 6 }, { tipo: 'arquero', cantidad: 4 }],
    },
  ],

  // ---------------------------------------------------------------
  //  OLEADAS: cada oleada es una lista de grupos.
  //  inicio: segundo en el que sale el primero del grupo
  //  intervalo: segundos entre un enemigo y el siguiente del grupo
  // ---------------------------------------------------------------
  oleadas: [
    { grupos: [
      { tipo: 'bandido', cantidad: 8, entrada: 'este', inicio: 0, intervalo: 1.5 },
    ]},
    { grupos: [
      { tipo: 'bandido', cantidad: 10, entrada: 'este', inicio: 0, intervalo: 1.2 },
      { tipo: 'bandido', cantidad: 5, entrada: 'norte', inicio: 8, intervalo: 1.5 },
    ]},
    { grupos: [
      { tipo: 'bandido', cantidad: 10, entrada: 'este', inicio: 0, intervalo: 1.0 },
      { tipo: 'tirador', cantidad: 4, entrada: 'este', inicio: 6, intervalo: 2 },
      { tipo: 'bandido', cantidad: 6, entrada: 'norte', inicio: 10, intervalo: 1.2 },
    ]},
    { grupos: [
      { tipo: 'bruto', cantidad: 3, entrada: 'este', inicio: 0, intervalo: 4 },
      { tipo: 'bandido', cantidad: 12, entrada: 'norte', inicio: 0, intervalo: 0.9 },
      { tipo: 'tirador', cantidad: 5, entrada: 'este', inicio: 8, intervalo: 1.5 },
    ]},
    { grupos: [
      { tipo: 'bandido', cantidad: 15, entrada: 'este', inicio: 0, intervalo: 0.7 },
      { tipo: 'ariete', cantidad: 1, entrada: 'este', inicio: 10, intervalo: 1 },
      { tipo: 'bruto', cantidad: 2, entrada: 'este', inicio: 12, intervalo: 3 },
      { tipo: 'tirador', cantidad: 6, entrada: 'norte', inicio: 5, intervalo: 1.5 },
    ]},
    { grupos: [
      { tipo: 'jinete', cantidad: 8, entrada: 'norte', inicio: 0, intervalo: 0.8 },
      { tipo: 'bandido', cantidad: 14, entrada: 'este', inicio: 4, intervalo: 0.7 },
      { tipo: 'tirador', cantidad: 6, entrada: 'este', inicio: 10, intervalo: 1.2 },
    ]},
    { grupos: [
      { tipo: 'bruto', cantidad: 5, entrada: 'norte', inicio: 0, intervalo: 3 },
      { tipo: 'ariete', cantidad: 2, entrada: 'este', inicio: 6, intervalo: 8 },
      { tipo: 'bandido', cantidad: 18, entrada: 'este', inicio: 0, intervalo: 0.6 },
      { tipo: 'jinete', cantidad: 6, entrada: 'este', inicio: 15, intervalo: 0.8 },
    ]},
    { grupos: [
      { tipo: 'tirador', cantidad: 10, entrada: 'este', inicio: 0, intervalo: 1 },
      { tipo: 'bandido', cantidad: 20, entrada: 'norte', inicio: 0, intervalo: 0.5 },
      { tipo: 'bruto', cantidad: 4, entrada: 'este', inicio: 10, intervalo: 3 },
      { tipo: 'jinete', cantidad: 8, entrada: 'norte', inicio: 18, intervalo: 0.6 },
    ]},
    { grupos: [
      { tipo: 'ariete', cantidad: 3, entrada: 'norte', inicio: 0, intervalo: 6 },
      { tipo: 'bruto', cantidad: 6, entrada: 'este', inicio: 0, intervalo: 2.5 },
      { tipo: 'bandido', cantidad: 25, entrada: 'este', inicio: 5, intervalo: 0.5 },
      { tipo: 'tirador', cantidad: 10, entrada: 'norte', inicio: 8, intervalo: 1 },
      { tipo: 'jinete', cantidad: 10, entrada: 'este', inicio: 20, intervalo: 0.5 },
    ]},
    { grupos: [
      { tipo: 'jefe', cantidad: 1, entrada: 'este', inicio: 15, intervalo: 1 },
      { tipo: 'bruto', cantidad: 8, entrada: 'norte', inicio: 0, intervalo: 2 },
      { tipo: 'bandido', cantidad: 30, entrada: 'este', inicio: 0, intervalo: 0.45 },
      { tipo: 'tirador', cantidad: 12, entrada: 'este', inicio: 6, intervalo: 0.9 },
      { tipo: 'jinete', cantidad: 12, entrada: 'norte', inicio: 12, intervalo: 0.5 },
      { tipo: 'ariete', cantidad: 3, entrada: 'este', inicio: 20, intervalo: 5 },
    ]},
  ],
};
