// =====================================================================
//  ENTRADA.JS — Ratón, pantalla táctil y teclado (controles tipo Total War).
//
//  Izquierdo: seleccionar (clic) / recuadro (arrastrar)
//  Derecho:   mover (clic) / línea de formación (arrastrar) / atacar (sobre enemigo)
//  Central o Alt+izquierdo: mover la cámara · Rueda: zoom
//  Táctil:    toque = seleccionar; con algo seleccionado, toque en el suelo = mover;
//             arrastrar con un dedo = mover la cámara
// =====================================================================

// Cursor con forma de espada (dibujo SVG; la punta está arriba a la izquierda)
const CURSOR_ESPADA = 'url("data:image/svg+xml;utf8,' + encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'>" +
  "<g stroke='#2b2b2b' stroke-width='1.5' stroke-linejoin='round'>" +
  "<path d='M2 2 L8 3 L22 17 L17 22 L3 8 Z' fill='#e8ecf1'/>" +
  "<path d='M14 24 L24 14 L26.5 16.5 L16.5 26.5 Z' fill='#ffd23f'/>" +
  "<path d='M21 23 L23 21 L28 26 L26 28 Z' fill='#8b5a2b'/>" +
  "<circle cx='28.5' cy='28.5' r='2.2' fill='#ffd23f'/></g></svg>") + '") 2 2, crosshair';

const ENTRADA = {
  inicio: null,
  boton: 0,
  arrastrando: false,
  caja: null,
  lineaFormacion: null,
  teclas: new Set(),
  raton: null,          // posición del ratón en el mundo
  pantalla: null,       // posición del ratón en la pantalla
  enemigoBajoCursor: null, // regimiento enemigo bajo el ratón (con tropas seleccionadas)

  init(lienzo) {
    lienzo.addEventListener('pointerdown', e => {
      lienzo.setPointerCapture(e.pointerId);
      this.inicio = { x: e.clientX, y: e.clientY, mundo: CAMARA.aMundo(e.clientX, e.clientY), camX: CAMARA.x, camY: CAMARA.y };
      this.boton = (e.button === 0 && e.altKey) ? 1 : e.button;
      this.tactil = e.pointerType === 'touch';
      this.arrastrando = false;
    });

    lienzo.addEventListener('pointermove', e => {
      this.raton = CAMARA.aMundo(e.clientX, e.clientY);
      this.pantalla = { x: e.clientX, y: e.clientY, tipo: e.pointerType };
      if (!this.inicio) return;
      const dx = e.clientX - this.inicio.x, dy = e.clientY - this.inicio.y;
      if (Math.hypot(dx, dy) > 8) this.arrastrando = true;
      if (!this.arrastrando) return;
      if (this.boton === 1 || (this.tactil && this.boton === 0)) {
        CAMARA.x = this.inicio.camX - dx / CAMARA.escala;
        CAMARA.y = this.inicio.camY - dy / CAMARA.escala;
        CAMARA.limitar();
      } else if (this.boton === 0) {
        this.caja = { x1: this.inicio.x, y1: this.inicio.y, x2: e.clientX, y2: e.clientY };
      } else if (this.boton === 2 && seleccionados().length) {
        this.lineaFormacion = { a: this.inicio.mundo, b: this.raton };
      }
    });

    lienzo.addEventListener('pointerup', e => {
      if (!this.inicio) return;
      const m = CAMARA.aMundo(e.clientX, e.clientY);
      if (this.boton === 0 && !this.arrastrando) {
        clicIzquierdo(e.clientX, e.clientY, m, e.shiftKey || e.ctrlKey);
      } else if (this.boton === 0 && this.caja) {
        seleccionarEnCaja(this.caja, e.shiftKey || e.ctrlKey);
      } else if (this.boton === 2) {
        if (this.lineaFormacion && Math.hypot(this.lineaFormacion.b.x - this.lineaFormacion.a.x, this.lineaFormacion.b.y - this.lineaFormacion.a.y) > 1.5) {
          ordenarLinea(seleccionados(), this.lineaFormacion.a, this.lineaFormacion.b);
        } else {
          clicDerecho(e.clientX, e.clientY, m);
        }
      }
      this.inicio = null;
      this.caja = null;
      this.lineaFormacion = null;
      this.arrastrando = false;
    });

    lienzo.addEventListener('pointerleave', () => { if (!this.inicio) this.pantalla = null; });
    lienzo.addEventListener('contextmenu', e => e.preventDefault());
    lienzo.addEventListener('wheel', e => {
      e.preventDefault();
      CAMARA.zoomEn(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX, e.clientY);
    }, { passive: false });

    window.addEventListener('keydown', e => {
      this.teclas.add(e.key.toLowerCase());
      if (e.key === ' ') { e.preventDefault(); alternarPausa(); }
      if (e.key === 'Escape') deseleccionarTodo();
      if (e.key === 'q' || e.key === 'Q') J.regimientos.forEach(r => { r.seleccionado = r.bando === 'aliado'; });
      if (e.key === 'c' || e.key === 'C') CAMARA.centrarEnCastillo();
      if (/^[1-9]$/.test(e.key)) {
        const propios = J.regimientos.filter(r => r.bando === 'aliado');
        const reg = propios[+e.key - 1];
        if (reg) {
          if (!e.shiftKey) deseleccionarTodo();
          reg.seleccionado = true;
        }
      }
    });
    window.addEventListener('keyup', e => this.teclas.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.teclas.clear());
  },

  // Cambia el cursor a una espada si hay tropas seleccionadas y el ratón
  // está sobre un regimiento enemigo. Se llama cada fotograma porque las
  // tropas se mueven aunque el ratón esté quieto.
  actualizarCursor(lienzo) {
    let enemigo = null;
    const p = this.pantalla;
    if (p && p.tipo !== 'touch' && !this.inicio && seleccionados().length &&
        (J.fase === 'batalla' || J.fase === 'despliegue')) {
      const m = CAMARA.aMundo(p.x, p.y);
      if (!regimientoEn(p.x, p.y, m, 'aliado')) enemigo = regimientoEn(p.x, p.y, m, 'enemigo');
    }
    this.enemigoBajoCursor = enemigo;
    const cursor = enemigo ? CURSOR_ESPADA : 'default';
    if (lienzo.style.cursor !== cursor) lienzo.style.cursor = cursor;
  },

  // Desplazamiento de cámara con teclado (se llama cada fotograma)
  actualizarCamara(dt) {
    const v = 40 / CAMARA.zoom * dt;
    if (this.teclas.has('w') || this.teclas.has('arrowup')) CAMARA.mover(0, -v);
    if (this.teclas.has('s') || this.teclas.has('arrowdown')) CAMARA.mover(0, v);
    if (this.teclas.has('a') || this.teclas.has('arrowleft')) CAMARA.mover(-v, 0);
    if (this.teclas.has('d') || this.teclas.has('arrowright')) CAMARA.mover(v, 0);
  },
};

// Regimiento (aliado o enemigo) bajo el puntero: primero estandartes, luego soldados
function regimientoEn(sx, sy, m, bando = null) {
  for (const b of (J.banderas || [])) {
    if ((bando === null || b.reg.bando === bando) && sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h) return b.reg;
  }
  let mejor = null, mejorD = 0.9;
  for (const r of J.regimientos) {
    if (bando !== null && r.bando !== bando) continue;
    for (const s of r.soldados) {
      const d = Math.hypot(s.x - m.x, s.y - m.y) - s.datos.radio;
      if (d < mejorD) { mejorD = d; mejor = r; }
    }
  }
  return mejor;
}

function clicIzquierdo(sx, sy, m, añadir) {
  if (J.fase === 'victoria' || J.fase === 'derrota') return;
  const reg = regimientoEn(sx, sy, m, 'aliado');
  if (reg) {
    if (!añadir) deseleccionarTodo();
    reg.seleccionado = añadir ? !reg.seleccionado : true;
    return;
  }
  // Con tropas seleccionadas, clic sobre un regimiento enemigo = ¡al ataque!
  const enemigo = regimientoEn(sx, sy, m, 'enemigo');
  if (enemigo && seleccionados().length) {
    ordenarAtaque(seleccionados(), enemigo);
    return;
  }
  // Campamentos aliados (almenaras)
  if (J.fase === 'despliegue') {
    const k = MAPA.campamentos.find(k => Math.hypot(k.x - m.x, k.y - m.y) < 3);
    if (k) { alternarAlmenara(k); return; }
  }
  // En táctil no hay botón derecho: tocar el suelo con algo seleccionado = mover
  if (ENTRADA.tactil && seleccionados().length) { clicDerecho(sx, sy, m); return; }
  deseleccionarTodo();
}

function clicDerecho(sx, sy, m) {
  const sel = seleccionados();
  if (!sel.length) return;
  const enemigo = regimientoEn(sx, sy, m, 'enemigo');
  if (enemigo) {
    ordenarAtaque(sel, enemigo);
    return;
  }
  if (sel.length === 1) { ordenarMover(sel[0], m.x, m.y); return; }
  // Varios regimientos: si es muralla, cada uno guarnece un tramo; si no, en línea
  const celda = MAPA.celda(m.x, m.y);
  if (celda >= 0 && MAPA.esMuro(MAPA.tipo[celda])) {
    sel.forEach(r => ordenarMover(r, m.x, m.y));
    return;
  }
  const c = sel.reduce((acc, r) => { const k = r.centro(); return { x: acc.x + k.x / sel.length, y: acc.y + k.y / sel.length }; }, { x: 0, y: 0 });
  const ang = Math.atan2(m.y - c.y, m.x - c.x);
  const ancho = sel.reduce((s, r) => s + Math.ceil(r.vivos / r.datos.filas) * separacion(r.datos) + 1, 0);
  const px = -Math.sin(ang), py = Math.cos(ang);
  ordenarLinea(sel, { x: m.x - px * ancho / 2, y: m.y - py * ancho / 2 }, { x: m.x + px * ancho / 2, y: m.y + py * ancho / 2 });
}

// Lanza a los regimientos seleccionados contra un enemigo y lo marca en rojo un momento
function ordenarAtaque(regs, enemigo) {
  if (J.fase === 'despliegue') { UI.mensaje('Primero termina el despliegue: pulsa «Comenzar batalla»'); return; }
  regs.forEach(r => ordenarAtacar(r, enemigo));
  enemigo.marcadoHasta = J.t + 0.8;
}

function seleccionarEnCaja(caja, añadir) {
  const x1 = Math.min(caja.x1, caja.x2), x2 = Math.max(caja.x1, caja.x2);
  const y1 = Math.min(caja.y1, caja.y2), y2 = Math.max(caja.y1, caja.y2);
  if (!añadir) deseleccionarTodo();
  for (const r of J.regimientos) {
    if (r.bando !== 'aliado') continue;
    if (r.soldados.some(s => { const p = CAMARA.aPantalla(s.x, s.y); return p.x >= x1 && p.x <= x2 && p.y >= y1 && p.y <= y2; })) {
      r.seleccionado = true;
    }
  }
}
