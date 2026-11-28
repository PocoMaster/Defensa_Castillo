// =====================================================================
//  CAMARA.JS — Vista cenital: desplazamiento y zoom.
//  Convierte entre coordenadas del mundo (casillas) y de la pantalla.
// =====================================================================

const CAMARA = {
  x: 0, y: 0,        // punto del mundo que se ve en el centro de la pantalla
  zoom: 1,
  ancho: 0, alto: 0, // tamaño de la ventana

  get escala() { return CONFIG.mapa.pxPorCasilla * this.zoom; },

  aPantalla(x, y) {
    return { x: (x - this.x) * this.escala + this.ancho / 2, y: (y - this.y) * this.escala + this.alto / 2 };
  },

  aMundo(px, py) {
    return { x: (px - this.ancho / 2) / this.escala + this.x, y: (py - this.alto / 2) / this.escala + this.y };
  },

  // Encuadra el castillo y sus alrededores
  centrarEnCastillo() {
    this.x = MAPA.centro.x;
    this.y = MAPA.centro.y;
    const visible = 52;  // casillas de alto que queremos ver
    this.zoom = limitar(Math.min(this.alto / visible, this.ancho / (visible * 1.4)) / CONFIG.mapa.pxPorCasilla, 0.4, 3);
  },

  zoomEn(factor, px, py) {
    const antes = this.aMundo(px, py);
    this.zoom = limitar(this.zoom * factor, 0.35, 3.5);
    const despues = this.aMundo(px, py);
    this.x += antes.x - despues.x;
    this.y += antes.y - despues.y;
    this.limitar();
  },

  mover(dx, dy) {
    this.x += dx;
    this.y += dy;
    this.limitar();
  },

  limitar() {
    this.x = limitar(this.x, 0, MAPA.W);
    this.y = limitar(this.y, 0, MAPA.H);
  },
};
