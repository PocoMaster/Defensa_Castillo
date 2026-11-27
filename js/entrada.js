// =====================================================================
//  ENTRADA.JS — Ratón, pantalla táctil y teclado.
//
//  Clic izquierdo sobre tropa      -> seleccionarla (Mayús = añadir)
//  Arrastrar                       -> recuadro de selección
//  Clic en el suelo (con selección) -> mover allí
//  Clic derecho                    -> mover allí
// =====================================================================

const ENTRADA = {
  inicio: null,       // dónde empezó a pulsar
  boton: 0,
  arrastrando: false,
  caja: null,         // recuadro de selección en píxeles de pantalla

  init(lienzo) {
    lienzo.addEventListener('pointerdown', e => {
      lienzo.setPointerCapture(e.pointerId);
      this.inicio = { x: e.clientX, y: e.clientY };
      this.boton = e.button;
      this.arrastrando = false;
    });

    lienzo.addEventListener('pointermove', e => {
      J.raton = ISO.aMundo(e.clientX, e.clientY);
      if (this.inicio && this.boton === 0 && !J.colocando) {
        if (Math.hypot(e.clientX - this.inicio.x, e.clientY - this.inicio.y) > 8) this.arrastrando = true;
        if (this.arrastrando) this.caja = { x1: this.inicio.x, y1: this.inicio.y, x2: e.clientX, y2: e.clientY };
      }
    });

    lienzo.addEventListener('pointerup', e => {
      if (!this.inicio) return;
      const m = ISO.aMundo(e.clientX, e.clientY);
      if (this.boton === 2) {
        ordenarMovimiento(m.x, m.y);
      } else if (this.arrastrando && this.caja) {
        seleccionarEnCaja(this.caja, e.shiftKey);
      } else {
        clicEnMapa(e.clientX, e.clientY, m, e.shiftKey);
      }
      this.inicio = null;
      this.caja = null;
      this.arrastrando = false;
    });

    lienzo.addEventListener('pointerleave', () => { if (!this.inicio) J.raton = null; });
    lienzo.addEventListener('contextmenu', e => e.preventDefault());

    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (J.colocando) J.colocando = null;
        else deseleccionarTodo();
      } else if (e.key === ' ') {
        e.preventDefault();
        alternarPausa();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        venderSeleccion();
      } else if (e.key === 'q' || e.key === 'Q') {
        seleccionarTodas();
      }
    });
  },
};

function clicEnMapa(sx, sy, m, mayus) {
  if (J.fase !== 'preparacion' && J.fase !== 'combate') return;

  // Modo colocar tropa
  if (J.colocando) {
    intentarColocar(J.colocando, m.x, m.y);
    if (J.oro < CONFIG.unidades[J.colocando].coste) J.colocando = null;
    return;
  }

  // Almenaras (solo en preparación)
  if (J.fase === 'preparacion') {
    const i = J.almenaras.findIndex(a => almenaraDisponible(a) && Math.hypot(a.cfg.x - m.x, a.cfg.y - m.y) < 0.8);
    if (i >= 0) { alternarAlmenara(i); return; }
  }

  // ¿Ha pinchado sobre una tropa propia?
  const u = unidadEnPantalla(sx, sy);
  if (u) {
    if (mayus) u.seleccionada = !u.seleccionada;
    else { deseleccionarTodo(); u.seleccionada = true; }
    return;
  }

  // Clic sobre el castillo: deseleccionar
  if (distancia(m, J.castillo) < J.castillo.radio) { deseleccionarTodo(); return; }

  // Clic en el suelo con tropas seleccionadas: moverlas
  if (seleccionadas().length) ordenarMovimiento(m.x, m.y);
}

// Busca la tropa aliada cuyo dibujo esté bajo el puntero
function unidadEnPantalla(sx, sy) {
  let mejor = null, mejorD = Infinity;
  for (const u of J.unidades) {
    if (u.bando !== 'aliado' || !u.viva) continue;
    const p = ISO.aPantalla(u.x, u.y);
    const s = (u.datos.tamaño || 1) * ISO.escala;
    const d = Math.hypot(sx - p.x, sy - (p.y - 13 * s));
    if (d < 16 * s && d < mejorD) { mejor = u; mejorD = d; }
  }
  return mejor;
}

function seleccionarEnCaja(caja, mayus) {
  const x1 = Math.min(caja.x1, caja.x2), x2 = Math.max(caja.x1, caja.x2);
  const y1 = Math.min(caja.y1, caja.y2), y2 = Math.max(caja.y1, caja.y2);
  if (!mayus) deseleccionarTodo();
  for (const u of J.unidades) {
    if (u.bando !== 'aliado' || !u.viva) continue;
    const p = ISO.aPantalla(u.x, u.y);
    const cy = p.y - 10 * ISO.escala;
    if (p.x >= x1 && p.x <= x2 && cy >= y1 && cy <= y2) u.seleccionada = true;
  }
}
