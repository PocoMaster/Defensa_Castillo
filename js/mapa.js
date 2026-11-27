// =====================================================================
//  MAPA.JS — Genera y dibuja el terreno: hierba, caminos y decoración.
// =====================================================================

const MAPA = {
  casillas: [],     // casillas[x][y] = { tono, camino }
  decoracion: [],   // árboles y rocas: { tipo, x, y, tam, variante }

  generar() {
    const m = CONFIG.mapa;
    const c = CONFIG.castillo;
    const rnd = crearAleatorio(m.semilla);

    // 1) Baldosas de hierba con un tono ligeramente distinto cada una
    this.casillas = [];
    for (let x = 0; x < m.ancho; x++) {
      const columna = [];
      for (let y = 0; y < m.alto; y++) {
        columna.push({ tono: rnd(), camino: false });
      }
      this.casillas.push(columna);
    }

    // 2) Caminos de tierra desde cada entrada enemiga hasta el castillo
    for (const nombre of ['este', 'norte']) {
      const e = CONFIG.entradas[nombre];
      const inicio = { x: (e.x[0] + e.x[1]) / 2, y: (e.y[0] + e.y[1]) / 2 };
      for (let t = 0; t <= 1; t += 0.005) {
        // Pequeña curva para que el camino no sea una línea recta perfecta
        const curva = Math.sin(t * Math.PI) * 1.5;
        const px = inicio.x + (c.x - inicio.x) * t + curva * 0.5;
        const py = inicio.y + (c.y - inicio.y) * t - curva * 0.5;
        this.marcarCamino(Math.floor(px), Math.floor(py));
      }
    }

    // 3) Árboles y rocas, evitando castillo, caminos y almenaras
    this.decoracion = [];
    const libre = (x, y) => {
      if (Math.hypot(x - c.x, y - c.y) < c.radio + 1.2) return false;
      const casilla = this.casillas[Math.floor(x)]?.[Math.floor(y)];
      if (!casilla || casilla.camino) return false;
      for (const a of CONFIG.almenaras) if (Math.hypot(x - a.x, y - a.y) < 1.2) return false;
      for (const d of this.decoracion) if (Math.hypot(x - d.x, y - d.y) < 0.9) return false;
      return true;
    };
    let intentos = 0;
    let arboles = 0, rocas = 0;
    while ((arboles < m.arboles || rocas < m.rocas) && intentos < 2000) {
      intentos++;
      const x = 0.5 + rnd() * (m.ancho - 1);
      const y = 0.5 + rnd() * (m.alto - 1);
      if (!libre(x, y)) continue;
      // Menos árboles dentro de la zona de despliegue para dejar sitio a las tropas
      const enZona = Math.hypot(x - c.x, y - c.y) < c.zonaDespliegue;
      if (enZona && rnd() < 0.75) continue;
      if (arboles < m.arboles) {
        this.decoracion.push({ tipo: 'arbol', x, y, tam: 0.8 + rnd() * 0.5, variante: rnd() });
        arboles++;
      } else {
        this.decoracion.push({ tipo: 'roca', x, y, tam: 0.6 + rnd() * 0.6, variante: rnd() });
        rocas++;
      }
    }
  },

  marcarCamino(x, y) {
    if (this.casillas[x] && this.casillas[x][y]) this.casillas[x][y].camino = true;
  },

  // Dibuja una baldosa con forma de rombo
  baldosa(ctx, x, y, relleno, borde) {
    const a = ISO.aBase(x, y), b = ISO.aBase(x + 1, y), c = ISO.aBase(x + 1, y + 1), d = ISO.aBase(x, y + 1);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fillStyle = relleno;
    ctx.fill();
    if (borde) { ctx.strokeStyle = borde; ctx.lineWidth = 1; ctx.stroke(); }
  },

  dibujarSuelo(ctx) {
    const m = CONFIG.mapa;
    const verdes = ['#86cf58', '#7ec850', '#78c24b'];
    const tierras = ['#dcbb7c', '#d4b273'];

    // Borde de tierra (da sensación de "isla" de dibujos animados)
    const g1 = ISO.aBase(0, m.alto), g2 = ISO.aBase(m.ancho, m.alto), g3 = ISO.aBase(m.ancho, 0);
    const grosor = 16;
    poligono(ctx, [g1, g2, { x: g2.x, y: g2.y + grosor }, { x: g1.x, y: g1.y + grosor }], '#9c6b3c', COLORES.contorno, 2);
    poligono(ctx, [g2, g3, { x: g3.x, y: g3.y + grosor }, { x: g2.x, y: g2.y + grosor }], '#b98149', COLORES.contorno, 2);

    for (let x = 0; x < m.ancho; x++) {
      for (let y = 0; y < m.alto; y++) {
        const cas = this.casillas[x][y];
        const color = cas.camino
          ? tierras[cas.tono < 0.5 ? 0 : 1]
          : verdes[Math.floor(cas.tono * verdes.length)];
        this.baldosa(ctx, x, y, color, 'rgba(0,0,0,0.05)');
      }
    }

    // Contorno exterior del mapa
    const g0 = ISO.aBase(0, 0);
    poligono(ctx, [g0, g3, g2, g1], null, COLORES.contorno, 2);
  },
};
