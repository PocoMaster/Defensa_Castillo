// =====================================================================
//  MAPA.JS — La rejilla del mundo: terreno, castillo, puertas, escalas
//  y campamentos aliados. También decide por dónde se puede caminar.
//
//  El mapa es una rejilla de casillas. Cada casilla tiene un tipo (T).
//  Hay dos "alturas": el SUELO y la MURALLA (adarve). Solo se pasa de
//  una a otra por las escaleras interiores (desde el patio) o, para el
//  enemigo, por las escalas que apoya desde fuera.
// =====================================================================

const T = { HIERBA: 0, CAMINO: 1, BOSQUE: 2, PATIO: 3, MURO: 4, TORRE: 5, PUERTA: 6, TORREON: 7 };

const LADOS = {
  norte: { nx: 0, ny: -1, nombre: 'Norte' },
  sur:   { nx: 0, ny: 1, nombre: 'Sur' },
  este:  { nx: 1, ny: 0, nombre: 'Este' },
  oeste: { nx: -1, ny: 0, nombre: 'Oeste' },
};

const MAPA = {
  W: 0, H: 0,
  tipo: null,        // Uint8Array con el tipo de cada casilla
  puertaDe: null,    // Int8Array: índice de la puerta de cada casilla (-1 si no es puerta)
  tono: null,        // variación de color de cada casilla
  centro: null,
  puertas: [],
  torreon: null,
  escalas: [],
  escalasPorCelda: new Map(),
  campamentos: [],
  arboles: [],
  versionEnemigo: 0, // sube cada vez que cambian los caminos del enemigo (escalas, puertas rotas)
  capa: null,        // lienzo con el terreno ya dibujado (para no redibujarlo cada fotograma)

  idx(cx, cy) { return cx + cy * this.W; },
  dentro(cx, cy) { return cx >= 0 && cy >= 0 && cx < this.W && cy < this.H; },
  celda(x, y) {
    const cx = Math.floor(x), cy = Math.floor(y);
    return this.dentro(cx, cy) ? this.idx(cx, cy) : -1;
  },
  centroDe(i) { return { x: (i % this.W) + 0.5, y: Math.floor(i / this.W) + 0.5 }; },
  esMuro(t) { return t === T.MURO || t === T.TORRE; },
  nivelEn(x, y) { const i = this.celda(x, y); return i >= 0 && this.esMuro(this.tipo[i]) ? 1 : 0; },

  // ¿Puede un soldado del bando dado pasar de la casilla a a la casilla b (vecinas)?
  // bando: 'aliado', 'enemigo' o 'jinete' (enemigo a caballo: no sube por escalas)
  pasable(a, b, bando) {
    if (b < 0) return false;
    const tb = this.tipo[b];
    if (tb === T.TORREON) return false;
    if (tb === T.PUERTA && bando !== 'aliado' && !this.puertas[this.puertaDe[b]].rota) return false;
    const ta = this.tipo[a];
    const ma = this.esMuro(ta), mb = this.esMuro(tb);
    if (ma === mb) return true;
    // Cambio de altura: solo entre el patio y la muralla (escaleras interiores)
    return (ma && tb === T.PATIO) || (mb && ta === T.PATIO);
  },

  // Vecinos transitables de la casilla i (8 direcciones, sin cortar esquinas)
  vecinos(i, bando, fn) {
    const W = this.W, cx = i % W, cy = (i - cx) / W;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx, ny = cy + dy;
        if (!this.dentro(nx, ny)) continue;
        const j = nx + ny * W;
        if (!this.pasable(i, j, bando)) continue;
        if (dx && dy && (!this.pasable(i, i + dx, bando) || !this.pasable(i, i + dy * W, bando))) continue;
        fn(j, null);
      }
    }
    // Las escalas colocadas unen el suelo exterior con la muralla (solo para el enemigo)
    if (bando === 'enemigo') {
      const lista = this.escalasPorCelda.get(i);
      if (lista) for (const e of lista) if (e.colocada) fn(e.base === i ? e.cima : e.base, e);
    }
  },

  generar() {
    const m = CONFIG.mapa, c = CONFIG.castillo;
    const W = this.W = m.ancho, H = this.H = m.alto;
    const rnd = crearAleatorio(m.semilla);
    this.tipo = new Uint8Array(W * H);
    this.puertaDe = new Int8Array(W * H).fill(-1);
    this.tono = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) this.tono[i] = rnd();

    const cx0 = Math.floor(W / 2), cy0 = Math.floor(H / 2);
    this.centro = { x: cx0, y: cy0 };
    const x0 = cx0 - c.mitad, x1 = cx0 + c.mitad;   // [x0, x1)
    const y0 = cy0 - c.mitad, y1 = cy0 + c.mitad;
    const g = c.grosorMuro, p = c.anchoPuerta / 2;
    const poner = (ax, ay, bx, by, t, puerta = -1) => {
      for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
        if (!this.dentro(x, y)) continue;
        this.tipo[this.idx(x, y)] = t;
        if (puerta >= 0) this.puertaDe[this.idx(x, y)] = puerta;
      }
    };

    // Caminos desde cada puerta hasta el borde del mapa
    poner(cx0 - p, 0, cx0 + p, y0, T.CAMINO);
    poner(cx0 - p, y1, cx0 + p, H, T.CAMINO);
    poner(0, cy0 - p, x0, cy0 + p, T.CAMINO);
    poner(x1, cy0 - p, W, cy0 + p, T.CAMINO);

    // Bosques con "ruido" suave, lejos del castillo y de los caminos
    const ruido = this.crearRuido(rnd, 9);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = this.idx(x, y);
      if (this.tipo[i] !== T.HIERBA) continue;
      const d = Math.hypot(x - cx0, y - cy0);
      if (d < c.mitad + 9) continue;
      if (ruido(x, y) > m.densidadBosque + Math.max(0, 0.25 - (d - c.mitad - 9) * 0.02)) {
        this.tipo[i] = T.BOSQUE;
        if (rnd() < 0.55) this.arboles.push({ x: x + 0.2 + rnd() * 0.6, y: y + 0.2 + rnd() * 0.6, r: 0.7 + rnd() * 0.5, v: rnd() });
      }
    }

    // Castillo: patio, murallas, torres, puertas y torreón
    poner(x0, y0, x1, y1, T.MURO);
    poner(x0 + g, y0 + g, x1 - g, y1 - g, T.PATIO);
    for (const [tx, ty] of [[x0 - 1, y0 - 1], [x1 - 3, y0 - 1], [x0 - 1, y1 - 3], [x1 - 3, y1 - 3]]) {
      poner(tx, ty, tx + 4, ty + 4, T.TORRE);
    }
    const datosPuertas = [
      { lado: 'norte', zona: [cx0 - p, y0, cx0 + p, y0 + g], exterior: { x: cx0, y: y0 - 1.5 }, interior: { x: cx0, y: y0 + g + 1.5 } },
      { lado: 'sur',   zona: [cx0 - p, y1 - g, cx0 + p, y1], exterior: { x: cx0, y: y1 + 1.5 }, interior: { x: cx0, y: y1 - g - 1.5 } },
      { lado: 'oeste', zona: [x0, cy0 - p, x0 + g, cy0 + p], exterior: { x: x0 - 1.5, y: cy0 }, interior: { x: x0 + g + 1.5, y: cy0 } },
      { lado: 'este',  zona: [x1 - g, cy0 - p, x1, cy0 + p], exterior: { x: x1 + 1.5, y: cy0 }, interior: { x: x1 - g - 1.5, y: cy0 } },
    ];
    this.puertas = datosPuertas.map((d, n) => {
      poner(...d.zona, T.PUERTA, n);
      return { ...d, indice: n, vida: c.vidaPuerta, max: c.vidaPuerta, rota: false, golpeado: 0 };
    });
    const t = c.mitadTorreon;
    poner(cx0 - t, cy0 - t, cx0 + t, cy0 + t, T.TORREON);
    this.torreon = { x: cx0, y: cy0, mitad: t, vida: c.vidaTorreon, max: c.vidaTorreon, golpeado: 0 };
    this.limites = { x0, y0, x1, y1 };

    // Campamentos aliados para las almenaras
    const cfg = CONFIG.almenaras;
    const plantillas = [...cfg.plantillas].sort(() => rnd() - 0.5);
    this.campamentos = [];
    let intentos = 0;
    while (this.campamentos.length < cfg.numeroCampamentos && intentos < 500) {
      intentos++;
      const ang = rnd() * Math.PI * 2, dist = 26 + rnd() * 20;
      const x = cx0 + Math.cos(ang) * dist, y = cy0 + Math.sin(ang) * dist;
      if (x < 5 || y < 5 || x > W - 5 || y > H - 5) continue;
      if (this.campamentos.some(k => Math.hypot(k.x - x, k.y - y) < 18)) continue;
      const pl = plantillas[this.campamentos.length % plantillas.length];
      this.campamentos.push({
        ...pl, x, y, encendido: false, usado: false,
        retraso: Math.round(Math.hypot(x - cx0, y - cy0) * cfg.segundosPorCasilla),
      });
      // Despejamos el bosque alrededor del campamento
      for (let yy = Math.floor(y) - 3; yy <= y + 3; yy++) for (let xx = Math.floor(x) - 3; xx <= x + 3; xx++) {
        if (this.dentro(xx, yy) && this.tipo[this.idx(xx, yy)] === T.BOSQUE) this.tipo[this.idx(xx, yy)] = T.HIERBA;
      }
      this.arboles = this.arboles.filter(a => Math.hypot(a.x - x, a.y - y) > 3.5);
    }

    this.escalas = [];
    this.escalasPorCelda.clear();
    this.dibujarCapa();
  },

  // Ruido de valores suavizado (para que los bosques salgan en manchas)
  crearRuido(rnd, escala) {
    const gw = Math.ceil(this.W / escala) + 2, gh = Math.ceil(this.H / escala) + 2;
    const v = Array.from({ length: gw * gh }, () => rnd());
    const suave = t => t * t * (3 - 2 * t);
    return (x, y) => {
      const fx = x / escala, fy = y / escala;
      const ix = Math.floor(fx), iy = Math.floor(fy);
      const tx = suave(fx - ix), ty = suave(fy - iy);
      const a = v[ix + iy * gw], b = v[ix + 1 + iy * gw], c = v[ix + (iy + 1) * gw], d = v[ix + 1 + (iy + 1) * gw];
      return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
    };
  },

  // Casillas donde el enemigo puede apoyar escalas en un lado de la muralla
  puntosDeEscala(lado) {
    const { x0, y0, x1, y1 } = this.limites;
    const L = LADOS[lado];
    const res = [];
    const largo = x1 - x0;
    for (let k = 0; k < largo; k++) {
      let cima;
      if (lado === 'norte') cima = this.idx(x0 + k, y0);
      if (lado === 'sur') cima = this.idx(x0 + k, y1 - 1);
      if (lado === 'oeste') cima = this.idx(x0, y0 + k);
      if (lado === 'este') cima = this.idx(x1 - 1, y0 + k);
      const cc = this.centroDe(cima);
      const base = this.celda(cc.x + L.nx, cc.y + L.ny);
      if (this.tipo[cima] !== T.MURO || base < 0 || this.esMuro(this.tipo[base]) || this.tipo[base] === T.PUERTA) continue;
      res.push({ base, cima });
    }
    return res;
  },

  colocarEscala(base, cima, regimiento) {
    const e = { base, cima, colocada: true, ocupadaHasta: 0, derribo: 0, regimiento };
    this.escalas.push(e);
    for (const k of [base, cima]) {
      if (!this.escalasPorCelda.has(k)) this.escalasPorCelda.set(k, []);
      this.escalasPorCelda.get(k).push(e);
    }
    this.versionEnemigo++;
    return e;
  },

  quitarEscala(e) {
    e.colocada = false;
    this.escalas = this.escalas.filter(x => x !== e);
    for (const k of [e.base, e.cima]) {
      const l = (this.escalasPorCelda.get(k) || []).filter(x => x !== e);
      if (l.length) this.escalasPorCelda.set(k, l); else this.escalasPorCelda.delete(k);
    }
    this.versionEnemigo++;
  },

  romperPuerta(p) {
    p.rota = true;
    p.vida = 0;
    this.versionEnemigo++;
  },

  // ------------------------------------------------------------
  //  Dibujo del terreno en un lienzo aparte (se hace una sola vez)
  // ------------------------------------------------------------
  dibujarCapa() {
    const esc = CONFIG.mapa.pxPorCasilla * 2;
    const lienzo = document.createElement('canvas');
    lienzo.width = this.W * esc;
    lienzo.height = this.H * esc;
    const g = lienzo.getContext('2d');
    g.scale(esc, esc);
    g.lineJoin = 'round';

    const colores = {
      [T.HIERBA]: ['#8fcf5f', '#88c958', '#93d364'],
      [T.CAMINO]: ['#d9bb7e', '#d3b476', '#dcc083'],
      [T.BOSQUE]: ['#6fae4a', '#69a845', '#74b34e'],
      [T.PATIO]: ['#cfc4a8', '#c9bea2', '#d4c9ae'],
      [T.MURO]: ['#bdb6a6', '#b8b1a1', '#c2bbab'],
      [T.TORRE]: ['#bdb6a6', '#b8b1a1', '#c2bbab'],
      [T.PUERTA]: ['#a88f6a', '#a88f6a', '#a88f6a'],
      [T.TORREON]: ['#8c8475', '#8c8475', '#8c8475'],
    };
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const i = this.idx(x, y);
      const lista = colores[this.tipo[i]];
      g.fillStyle = lista[Math.floor(this.tono[i] * 3)];
      g.fillRect(x, y, 1.02, 1.02);
    }

    // Matas de hierba para dar textura
    const rnd = crearAleatorio(CONFIG.mapa.semilla + 99);
    g.strokeStyle = 'rgba(60,110,40,0.35)';
    g.lineWidth = 0.08;
    for (let k = 0; k < this.W * this.H * 0.08; k++) {
      const x = rnd() * this.W, y = rnd() * this.H;
      if (this.tipo[this.celda(x, y)] !== T.HIERBA) continue;
      g.beginPath();
      g.moveTo(x - 0.15, y); g.lineTo(x - 0.05, y - 0.3);
      g.moveTo(x, y); g.lineTo(x + 0.05, y - 0.35);
      g.moveTo(x + 0.15, y); g.lineTo(x + 0.2, y - 0.25);
      g.stroke();
    }

    // Contorno de muralla: borde exterior oscuro y almenas
    const { x0, y0, x1, y1 } = this.limites;
    const C = COLORES.contorno;
    g.strokeStyle = C; g.lineWidth = 0.12;
    g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    const gm = CONFIG.castillo.grosorMuro;
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.08;
    g.strokeRect(x0 + gm, y0 + gm, x1 - x0 - 2 * gm, y1 - y0 - 2 * gm);
    g.fillStyle = '#9d9585';
    for (let k = x0; k < x1; k += 1) {
      if (k % 2) continue;
      g.fillRect(k + 0.1, y0, 0.8, 0.3); g.fillRect(k + 0.1, y1 - 0.3, 0.8, 0.3);
    }
    for (let k = y0; k < y1; k += 1) {
      if (k % 2) continue;
      g.fillRect(x0, k + 0.1, 0.3, 0.8); g.fillRect(x1 - 0.3, k + 0.1, 0.3, 0.8);
    }

    // Torres redondas en las esquinas
    for (const [tx, ty] of [[x0 + 1, y0 + 1], [x1 - 1, y0 + 1], [x0 + 1, y1 - 1], [x1 - 1, y1 - 1]]) {
      g.beginPath(); g.arc(tx, ty, 2.3, 0, Math.PI * 2);
      g.fillStyle = '#c9c2b2'; g.fill(); g.strokeStyle = C; g.lineWidth = 0.12; g.stroke();
      g.beginPath(); g.arc(tx, ty, 1.6, 0, Math.PI * 2);
      g.fillStyle = '#b3ab9a'; g.fill(); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.06; g.stroke();
      for (let a = 0; a < 12; a++) {
        const ang = a / 12 * Math.PI * 2;
        g.save(); g.translate(tx + Math.cos(ang) * 2.05, ty + Math.sin(ang) * 2.05); g.rotate(ang);
        g.fillStyle = '#9d9585'; g.fillRect(-0.15, -0.3, 0.3, 0.6); g.restore();
      }
    }

    // Torreón: tejado a cuatro aguas visto desde arriba
    const tr = this.torreon, m = tr.mitad;
    const esq = [[tr.x - m, tr.y - m], [tr.x + m, tr.y - m], [tr.x + m, tr.y + m], [tr.x - m, tr.y + m]];
    const tonos = ['#3b7dd8', '#2a5ca3', '#3b7dd8', '#5b95e3'];
    for (let k = 0; k < 4; k++) {
      const a = esq[k], b = esq[(k + 1) % 4];
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(tr.x, tr.y); g.closePath();
      g.fillStyle = tonos[k]; g.fill(); g.strokeStyle = C; g.lineWidth = 0.1; g.stroke();
    }
    g.strokeStyle = C; g.lineWidth = 0.14; g.strokeRect(tr.x - m, tr.y - m, 2 * m, 2 * m);

    // Árboles (copas redondas)
    for (const a of this.arboles) {
      g.beginPath(); g.arc(a.x + 0.15, a.y + 0.2, a.r, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fill();
      g.beginPath(); g.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      g.fillStyle = a.v < 0.5 ? '#3f9a3a' : '#2f8a45'; g.fill();
      g.strokeStyle = C; g.lineWidth = 0.08; g.stroke();
      g.beginPath(); g.arc(a.x - a.r * 0.3, a.y - a.r * 0.3, a.r * 0.35, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill();
    }

    // Borde del mapa
    g.strokeStyle = C; g.lineWidth = 0.2; g.strokeRect(0, 0, this.W, this.H);
    this.capa = lienzo;
  },
};
