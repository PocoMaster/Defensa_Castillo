// =====================================================================
//  UTILIDADES.JS — Funciones pequeñas que se usan en todas partes.
// =====================================================================

// Distancia entre dos objetos que tengan .x e .y (como math.dist en Python)
function distancia(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Mantiene un valor entre un mínimo y un máximo
function limitar(valor, minimo, maximo) {
  return Math.max(minimo, Math.min(maximo, valor));
}

// Número aleatorio entre a y b (como random.uniform en Python)
function aleatorioEntre(a, b) {
  return a + Math.random() * (b - a);
}

// Generador aleatorio con semilla: siempre da la misma secuencia para la
// misma semilla (así el mapa sale igual cada vez). Como random.seed().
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

// Devuelve el elemento de la lista más cercano a "punto" dentro de distanciaMax
function masCercano(lista, punto, distanciaMax = Infinity) {
  let mejor = null;
  let mejorDist = distanciaMax;
  for (const elemento of lista) {
    const d = distancia(elemento, punto);
    if (d <= mejorDist) {
      mejor = elemento;
      mejorDist = d;
    }
  }
  return mejor;
}
