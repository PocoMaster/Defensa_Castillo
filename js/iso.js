// =====================================================================
//  ISO.JS — Conversión entre coordenadas del MUNDO y de la PANTALLA.
//
//  El mundo es una cuadrícula normal (x, y) medida en casillas.
//  La vista isométrica la "gira 45º y la aplasta" para que parezca 3D:
//
//      pantallaX = (x - y) * anchoBaldosa / 2
//      pantallaY = (x + y) * altoBaldosa  / 2
//
//  Toda la lógica del juego trabaja en coordenadas de mundo; solo al
//  dibujar se convierte a pantalla.
// =====================================================================

const ISO = {
  escala: 1,   // zoom para que el mapa quepa en la ventana
  offX: 0,     // desplazamiento del mapa en pantalla
  offY: 0,

  // Mundo -> píxeles "base" (sin zoom ni desplazamiento). Se usa al dibujar,
  // porque el lienzo ya tiene aplicado el zoom con setTransform.
  aBase(x, y) {
    const m = CONFIG.mapa;
    return {
      x: (x - y) * m.tileAncho / 2,
      y: (x + y) * m.tileAlto / 2,
    };
  },

  // Mundo -> píxeles reales de la pantalla
  aPantalla(x, y) {
    const p = this.aBase(x, y);
    return { x: p.x * this.escala + this.offX, y: p.y * this.escala + this.offY };
  },

  // Píxeles reales de la pantalla -> mundo (para saber dónde ha hecho clic el ratón)
  aMundo(px, py) {
    const m = CONFIG.mapa;
    const bx = (px - this.offX) / this.escala;
    const by = (py - this.offY) / this.escala;
    const a = bx / (m.tileAncho / 2);
    const b = by / (m.tileAlto / 2);
    return { x: (a + b) / 2, y: (b - a) / 2 };
  },

  // Calcula zoom y desplazamiento para que el mapa entero quepa en pantalla
  ajustar(anchoPantalla, altoPantalla, margenArriba, margenAbajo) {
    const m = CONFIG.mapa;
    const anchoMapa = (m.ancho + m.alto) * m.tileAncho / 2;
    const altoMapa = (m.ancho + m.alto) * m.tileAlto / 2 + 16; // +16 por el borde de tierra
    const extraArriba = 90; // árboles y castillo sobresalen por arriba
    const altoDisponible = Math.max(100, altoPantalla - margenArriba - margenAbajo);

    this.escala = Math.min((anchoPantalla - 16) / anchoMapa, altoDisponible / (altoMapa + extraArriba));
    const minX = -m.alto * m.tileAncho / 2; // punto más a la izquierda del mapa
    this.offX = (anchoPantalla - anchoMapa * this.escala) / 2 - minX * this.escala;
    this.offY = margenArriba + (altoDisponible - (altoMapa + extraArriba) * this.escala) / 2 + extraArriba * this.escala;
  },
};
