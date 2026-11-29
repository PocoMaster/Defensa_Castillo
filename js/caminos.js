// =====================================================================
//  CAMINOS.JS — Búsqueda de caminos con "campos de flujo".
//
//  En vez de calcular una ruta para cada soldado, calculamos desde el
//  destino la distancia (en pasos) a TODAS las casillas del mapa
//  (búsqueda en anchura, BFS). Luego cada soldado solo tiene que ir a
//  la casilla vecina con menor distancia: como el agua bajando una
//  cuesta. Así cientos de soldados encuentran el camino sin coste.
// =====================================================================

const CAMINOS = {
  cache: new Map(),
  INF: 32000,

  // Devuelve un campo (Int16Array con la distancia de cada casilla al destino)
  // nombre (opcional): clave corta para la caché cuando hay muchos destinos (p. ej. 'plaza')
  campo(destinos, bando, nombre = null) {
    const clave = bando + '|' + (bando !== 'aliado' ? MAPA.versionEnemigo + '|' : '') + (nombre || destinos.join(','));
    let c = this.cache.get(clave);
    if (c) return c;
    if (this.cache.size > 400) this.cache.clear();

    const n = MAPA.W * MAPA.H;
    c = new Int16Array(n).fill(this.INF);
    const cola = new Int32Array(n);
    let ini = 0, fin = 0;
    for (const d of destinos) {
      if (d >= 0 && c[d] === this.INF) { c[d] = 0; cola[fin++] = d; }
    }
    while (ini < fin) {
      const i = cola[ini++];
      const di = c[i] + 1;
      // Recorremos desde el destino hacia fuera (las reglas de paso son simétricas)
      MAPA.vecinos(i, bando, j => {
        if (c[j] > di) { c[j] = di; cola[fin++] = j; }
      });
    }
    this.cache.set(clave, c);
    return c;
  },

  // Siguiente paso para alguien en la casilla i siguiendo el campo c.
  // Devuelve { celda, escala } o null si ya está en el destino o no hay camino.
  siguiente(c, i, bando) {
    if (i < 0 || c[i] === 0 || c[i] >= this.INF) return null;
    let mejor = null, mejorD = c[i], escala = null;
    MAPA.vecinos(i, bando, (j, e) => {
      if (c[j] < mejorD) { mejorD = c[j]; mejor = j; escala = e; }
    });
    return mejor === null ? null : { celda: mejor, escala };
  },

  // Casilla transitable más cercana a un punto (por si se manda a alguien a una casa, una puerta...)
  // soloDentro: solo casillas dentro del castillo (para el despliegue)
  celdaValida(x, y, bando, nivelDeseado = null, soloDentro = false) {
    const c0 = MAPA.celda(limitar(x, 0.5, MAPA.W - 0.5), limitar(y, 0.5, MAPA.H - 0.5));
    const ok = i => i >= 0 && MAPA.tipo[i] !== T.CASA && (!soloDentro || MAPA.zona[i] > 0) &&
      !(MAPA.tipo[i] === T.PUERTA && bando !== 'aliado' && !MAPA.puertas[MAPA.puertaDe[i]].rota) &&
      (nivelDeseado === null || (MAPA.esMuro(MAPA.tipo[i]) ? 1 : 0) === nivelDeseado);
    if (ok(c0)) return c0;
    const cx = c0 % MAPA.W, cy = Math.floor(c0 / MAPA.W);
    for (let r = 1; r < 12; r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (!MAPA.dentro(cx + dx, cy + dy)) continue;
        const i = MAPA.idx(cx + dx, cy + dy);
        if (ok(i)) return i;
      }
    }
    return c0;
  },
};
