// =====================================================================
//  UTILIDADES.JS — Funciones pequeñas que se usan en todas partes.
// =====================================================================

function distancia(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function limitar(valor, minimo, maximo) {
  return Math.max(minimo, Math.min(maximo, valor));
}

function aleatorioEntre(a, b) {
  return a + Math.random() * (b - a);
}

// Generador aleatorio con semilla (como random.seed en Python)
function crearAleatorio(semilla) {
  let s = semilla >>> 0;
  return function () {
    s += 0x6D2B79F5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Diferencia entre dos ángulos en el rango -PI..PI
function difAngulo(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// ---------------------------------------------------------------
//  Rejilla espacial: divide el mapa en celdas para encontrar rápido
//  a los soldados cercanos (sin comparar todos contra todos).
// ---------------------------------------------------------------
const REJILLA = {
  tam: 3,
  celdas: new Map(),

  reconstruir(soldados) {
    this.celdas.clear();
    for (const s of soldados) {
      const k = Math.floor(s.x / this.tam) + Math.floor(s.y / this.tam) * 1000;
      let lista = this.celdas.get(k);
      if (!lista) { lista = []; this.celdas.set(k, lista); }
      lista.push(s);
    }
  },

  // Llama a fn(soldado) para cada soldado a menos de "radio" de (x, y)
  cerca(x, y, radio, fn) {
    const x0 = Math.floor((x - radio) / this.tam), x1 = Math.floor((x + radio) / this.tam);
    const y0 = Math.floor((y - radio) / this.tam), y1 = Math.floor((y + radio) / this.tam);
    for (let gy = y0; gy <= y1; gy++) {
      for (let gx = x0; gx <= x1; gx++) {
        const lista = this.celdas.get(gx + gy * 1000);
        if (lista) for (const s of lista) fn(s);
      }
    }
  },

  // El soldado más cercano que cumpla la condición
  masCercano(x, y, radio, condicion) {
    let mejor = null, mejorD = radio;
    this.cerca(x, y, radio, s => {
      if (!condicion(s)) return;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < mejorD) { mejor = s; mejorD = d; }
    });
    return mejor;
  },
};
