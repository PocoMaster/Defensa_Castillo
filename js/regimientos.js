// =====================================================================
//  REGIMIENTOS.JS — Soldados, regimientos y formaciones.
//
//  Como en Total War, no controlas soldados sueltos sino REGIMIENTOS:
//  un bloque de soldados en formación. Cada soldado tiene un "hueco"
//  (su sitio en la formación) e intenta ir hacia él.
// =====================================================================

let siguienteIdRegimiento = 1;

class Soldado {
  constructor(reg, x, y) {
    this.reg = reg;
    this.x = x;
    this.y = y;
    this.vida = reg.datos.vida;
    this.ang = reg.ang;
    this.nivel = 0;           // 0 = suelo, 1 = muralla
    this.hueco = { x, y };    // su sitio en la formación
    this.campo = null;        // campo de flujo para llegar a su hueco
    this.objetivo = null;     // enemigo con el que pelea
    this.buscar = Math.random() * 0.3;
    this.enfriamiento = Math.random();
    this.recorrido = 0;       // casillas recorridas sin golpear (para la carga de caballería)
    this.subiendo = null;     // { escala, t } mientras sube por una escala
    this.tarea = null;        // { tipo: 'escala', base, cima, t } para los que llevan escalas
    this.golpeado = 0;
    this.anim = 0;
    this.moviendose = false;
  }
  get viva() { return this.vida > 0; }
  get bando() { return this.reg.bando; }
  get datos() { return this.reg.datos; }
}

class Regimiento {
  constructor(tipo, bando, x, y, ang, opciones = {}) {
    this.id = siguienteIdRegimiento++;
    this.tipo = tipo;
    this.datos = CONFIG.tropas[tipo];
    this.bando = bando;
    this.ang = ang;
    this.refuerzo = !!opciones.refuerzo;   // llegado por una almenara (se dibuja en verde)
    this.rol = opciones.rol || null;       // rol del enemigo en el asalto
    this.lado = opciones.lado || null;
    this.escalas = opciones.escalas || 0;
    this.estado = 'formar';
    this.orden = { tipo: 'mantener' };
    this.objetivoReg = null;
    this.flujo = null;                     // campo de flujo común (p. ej. hacia el torreón)
    this.seleccionado = false;
    this.huyendo = false;
    this.enMuro = false;
    this.proximaEscala = 0;

    const huecos = huecosFormacion(this.datos.soldados, x, y, ang, this.datos.filas, separacion(this.datos));
    this.soldados = huecos.map(h => {
      const s = new Soldado(this, h.x, h.y);
      return s;
    });
    this.inicial = this.soldados.length;
    this.maximo = this.datos.soldados;
  }

  get vivos() { return this.soldados.length; }
  // Cuántos de sus soldados están ya en lo alto de la muralla
  get soldadosEnLoAlto() {
    let n = 0;
    for (const s of this.soldados) if (s.nivel === 1 && !s.subiendo) n++;
    return n;
  }
  // ¿Está en lo alto de la muralla? Los tuyos cuando lo está la mayoría;
  // los enemigos en cuanto sube el primero (para ver enseguida la brecha)
  get enLoAlto() {
    const n = this.soldadosEnLoAlto;
    return this.bando === 'enemigo' ? n > 0 : n > this.soldados.length / 2;
  }

  centro() {
    let x = 0, y = 0;
    for (const s of this.soldados) { x += s.x; y += s.y; }
    const n = this.soldados.length || 1;
    return { x: x / n, y: y / n };
  }

  // Centro de los huecos (dónde "debería" estar el regimiento)
  centroHuecos() {
    let x = 0, y = 0;
    for (const s of this.soldados) { x += s.hueco.x; y += s.hueco.y; }
    const n = this.soldados.length || 1;
    return { x: x / n, y: y / n };
  }

  nombre() {
    return this.datos.nombre;
  }
}

function separacion(datos) {
  return datos.montado ? 1.25 : datos.especial === 'ariete' ? 2 : 0.85;
}

// Puntos de una formación en filas, centrada en (x, y) y mirando hacia "ang"
function huecosFormacion(n, x, y, ang, filas, sep, anchoForzado = null) {
  const ancho = anchoForzado || Math.ceil(n / filas);
  const filasReales = Math.ceil(n / ancho);
  const fx = Math.cos(ang), fy = Math.sin(ang);   // hacia delante
  const rx = -fy, ry = fx;                        // hacia la derecha
  const res = [];
  for (let k = 0; k < n; k++) {
    const fila = Math.floor(k / ancho), col = k % ancho;
    const enFila = fila === filasReales - 1 ? n - fila * ancho : ancho;  // la última fila puede ir incompleta
    const lateral = (col - (enFila - 1) / 2) * sep;
    const fondo = (fila - (filasReales - 1) / 2) * sep;
    res.push({ x: x + rx * lateral - fx * fondo, y: y + ry * lateral - fy * fondo });
  }
  return res;
}

// Reparte huecos entre soldados (cada hueco al soldado libre más cercano)
function asignarHuecos(reg, huecos, bando) {
  const libres = [...reg.soldados];
  for (const h of huecos) {
    if (!libres.length) break;
    let mejor = 0, mejorD = Infinity;
    for (let k = 0; k < libres.length; k++) {
      const d = Math.hypot(libres[k].x - h.x, libres[k].y - h.y);
      if (d < mejorD) { mejorD = d; mejor = k; }
    }
    const s = libres.splice(mejor, 1)[0];
    s.hueco = { x: h.x, y: h.y };
    s.campo = CAMINOS.campo([MAPA.celda(h.x, h.y)], bando || reg.bando);
    s.objetivo = null;
  }
}

// ---------------------------------------------------------------
//  Órdenes
// ---------------------------------------------------------------

// Mover un regimiento a un punto. Si el punto es la muralla (y es aliado), la guarnece.
function ordenarMover(reg, x, y, ang = null, ancho = null) {
  const celda = MAPA.celda(x, y);
  // Durante el despliegue solo se puede colocar a las tropas dentro de las murallas
  const desplegando = J.fase === 'despliegue' && reg.bando === 'aliado';
  if (desplegando && (celda < 0 || MAPA.zona[celda] === 0)) {
    UI.mensaje('Durante el despliegue solo puedes colocar tropas dentro de las murallas');
    return;
  }
  if (reg.bando === 'aliado' && celda >= 0 && MAPA.esMuro(MAPA.tipo[celda]) && !reg.datos.montado && !reg.datos.especial) {
    guarnecer(reg, celda);
    return;
  }
  if (ang === null) {
    const c = reg.centro();
    ang = Math.hypot(x - c.x, y - c.y) > 1 ? Math.atan2(y - c.y, x - c.x) : reg.ang;
  }
  reg.ang = ang;
  reg.enMuro = false;
  const bando = reg.bando === 'aliado' ? 'aliado' : (reg.datos.montado ? 'jinete' : 'enemigo');
  const huecos = huecosFormacion(reg.vivos, x, y, ang, reg.datos.filas, separacion(reg.datos), ancho)
    .map(h => {
      const i = CAMINOS.celdaValida(h.x, h.y, bando, 0, desplegando);
      if (i === MAPA.celda(h.x, h.y)) return h;
      const c = MAPA.centroDe(i);
      return { x: c.x + aleatorioEntre(-0.2, 0.2), y: c.y + aleatorioEntre(-0.2, 0.2) };
    });
  asignarHuecos(reg, huecos, bando);
  reg.orden = { tipo: 'mover', x, y };
  reg.objetivoReg = null;
  if (desplegando) colocarAlInstante(reg);
}

// En el despliegue los regimientos aparecen directamente en su sitio (como en Total War)
function colocarAlInstante(reg) {
  for (const s of reg.soldados) {
    s.x = s.hueco.x; s.y = s.hueco.y;
    s.nivel = MAPA.nivelEn(s.x, s.y);
    s.ang = reg.ang;
    s.moviendose = false;
  }
  reg.orden = { tipo: 'mantener' };
}

// Coloca el regimiento a lo largo del adarve (una casilla por soldado)
function guarnecer(reg, celdaInicial) {
  // Casillas de muralla ya reservadas por otros regimientos aliados
  const ocupadas = new Set();
  for (const r of J.regimientos) {
    if (r === reg || r.bando !== 'aliado' || !r.enMuro) continue;
    for (const s of r.soldados) ocupadas.add(MAPA.celda(s.hueco.x, s.hueco.y));
  }
  // Recorremos la muralla desde el punto pulsado (búsqueda en anchura)
  const vistas = new Set([celdaInicial]);
  const cola = [celdaInicial];
  const elegidas = [];
  while (cola.length && elegidas.length < reg.vivos) {
    const i = cola.shift();
    if (!ocupadas.has(i)) elegidas.push(i);
    const cx = i % MAPA.W, cy = Math.floor(i / MAPA.W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!MAPA.dentro(cx + dx, cy + dy)) continue;
      const j = MAPA.idx(cx + dx, cy + dy);
      if (!vistas.has(j) && MAPA.esMuro(MAPA.tipo[j])) { vistas.add(j); cola.push(j); }
    }
  }
  const huecos = elegidas.map(i => MAPA.centroDe(i));
  asignarHuecos(reg, huecos, 'aliado');
  // Mirando hacia fuera del castillo (hacia el lado de la muralla pulsado)
  const c = MAPA.centroDe(celdaInicial);
  const dx = c.x - MAPA.centro.x, dy = c.y - MAPA.centro.y;
  reg.ang = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : Math.PI) : (dy > 0 ? Math.PI / 2 : -Math.PI / 2);
  reg.enMuro = true;
  reg.orden = { tipo: 'mover', x: c.x, y: c.y };
  reg.objetivoReg = null;
  if (J.fase === 'despliegue') colocarAlInstante(reg);
}

function ordenarAtacar(reg, objetivo) {
  reg.orden = { tipo: 'atacar' };
  reg.objetivoReg = objetivo;
  reg.enMuro = false;
}

// Reparte una línea (arrastrada con el botón derecho) entre varios regimientos
function ordenarLinea(regs, a, b) {
  const largo = Math.hypot(b.x - a.x, b.y - a.y);
  const angLinea = Math.atan2(b.y - a.y, b.x - a.x);
  const ang = angLinea - Math.PI / 2;  // miran perpendicular a la línea
  const anchos = regs.map(r => Math.ceil(r.vivos / r.datos.filas) * separacion(r.datos));
  const total = anchos.reduce((s, w) => s + w, 0);
  const escala = Math.max(largo, total * 0.6) / total;
  let pos = (largo - total * escala) / 2;
  regs.forEach((r, k) => {
    const w = anchos[k] * escala;
    const t = (pos + w / 2) / (largo || 1);
    const cx = a.x + (b.x - a.x) * t, cy = a.y + (b.y - a.y) * t;
    const columnas = Math.max(1, Math.min(r.vivos, Math.round(w / separacion(r.datos))));
    ordenarMover(r, cx, cy, ang, columnas);
    pos += w;
  });
}
