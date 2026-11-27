// =====================================================================
//  DIBUJO.JS — Todo lo visual: tropas, castillo, árboles, flechas...
//
//  Se dibuja con formas simples (círculos, líneas, polígonos) y un
//  contorno oscuro grueso para conseguir el estilo "dibujos animados".
//  No se usan imágenes, así que el juego pesa muy poco.
//
//  Todas las funciones reciben "ctx" (el pincel del lienzo) y trabajan
//  en píxeles base (ISO.aBase); el zoom lo aplica el lienzo.
// =====================================================================

const COLORES = {
  contorno: '#2b2b2b',
  piel: '#f2c79b',
  aliado: '#3b7dd8', aliadoOscuro: '#2a5ca3',
  refuerzo: '#3aa655', refuerzoOscuro: '#277a3c',
  enemigo: '#d64541', enemigoOscuro: '#9e2f2c',
  metal: '#c9ced6', madera: '#8b5a2b', maderaOscura: '#5b3a1e',
  caballo: '#9a6b3f', caballoOscuro: '#6e4a2a',
  oro: '#ffd23f',
};

// ---------- Formas básicas ----------

function elipse(ctx, x, y, rx, ry, relleno, borde, grosor = 1.5) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  if (relleno) { ctx.fillStyle = relleno; ctx.fill(); }
  if (borde) { ctx.strokeStyle = borde; ctx.lineWidth = grosor; ctx.stroke(); }
}

function poligono(ctx, puntos, relleno, borde, grosor = 1.5) {
  ctx.beginPath();
  ctx.moveTo(puntos[0].x, puntos[0].y);
  for (let i = 1; i < puntos.length; i++) ctx.lineTo(puntos[i].x, puntos[i].y);
  ctx.closePath();
  if (relleno) { ctx.fillStyle = relleno; ctx.fill(); }
  if (borde) { ctx.strokeStyle = borde; ctx.lineWidth = grosor; ctx.lineJoin = 'round'; ctx.stroke(); }
}

function linea(ctx, x1, y1, x2, y2, color, grosor = 2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = grosor;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// Círculo "tumbado" sobre el suelo (se ve como elipse en isométrico)
function circuloSuelo(ctx, cx, cy, radio, relleno, borde, grosor = 2, discontinuo = false) {
  const puntos = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    puntos.push(ISO.aBase(cx + Math.cos(a) * radio, cy + Math.sin(a) * radio));
  }
  if (discontinuo) ctx.setLineDash([8, 6]);
  poligono(ctx, puntos, relleno, borde, grosor);
  ctx.setLineDash([]);
}

function dibujarBarraVida(ctx, x, y, ancho, fraccion) {
  fraccion = limitar(fraccion, 0, 1);
  ctx.fillStyle = COLORES.contorno;
  ctx.fillRect(x - ancho / 2 - 1, y - 1, ancho + 2, 6);
  ctx.fillStyle = fraccion > 0.5 ? '#5ad15a' : fraccion > 0.25 ? '#f0c23b' : '#e5533d';
  ctx.fillRect(x - ancho / 2, y, ancho * fraccion, 4);
}

// ---------- Tropas ----------

function coloresDe(u) {
  if (u.bando === 'enemigo') return [COLORES.enemigo, COLORES.enemigoOscuro];
  if (u.temporal) return [COLORES.refuerzo, COLORES.refuerzoOscuro];
  return [COLORES.aliado, COLORES.aliadoOscuro];
}

function dibujarUnidad(ctx, u, t) {
  const p = ISO.aBase(u.x, u.y);
  const d = u.datos;
  const s = d.tamaño || 1;
  const montado = !!d.montado;

  // Sombra y anillo de selección
  elipse(ctx, p.x, p.y, (montado ? 13 : 9) * s, (montado ? 6 : 4.5) * s, 'rgba(0,0,0,0.25)');
  if (u.seleccionada) elipse(ctx, p.x, p.y, (montado ? 16 : 12) * s, (montado ? 8 : 6) * s, null, '#ffe14d', 2.5);

  // Animaciones: rebote al andar y embestida al atacar
  const rebote = u.moviendose ? Math.abs(Math.sin(t * 10 + u.fase)) * 2.5 : 0;
  const embestida = u.animAtaque > 0 ? Math.sin((u.animAtaque / 0.25) * Math.PI) * 4 : 0;
  const dir = u.mira;
  const x = p.x + dir * embestida;
  const y = p.y - rebote;
  const [color, oscuro] = coloresDe(u);

  if (d.dibujo === 'ariete') {
    dibujarAriete(ctx, x, y, s, dir, oscuro);
  } else {
    let yPersona = y;
    if (montado) {
      dibujarCaballo(ctx, x, y, s, dir, t, u.moviendose);
      yPersona = y - 11 * s;
    }
    dibujarPersona(ctx, x, yPersona, s, dir, color, oscuro, d.dibujo, montado);
  }

  // Destello blanco al recibir un golpe
  if (u.golpeado > 0) elipse(ctx, x, y - (montado ? 20 : 13) * s, 9 * s, 11 * s, 'rgba(255,255,255,0.55)');

  if (u.vida < u.vidaMax || u.seleccionada) {
    dibujarBarraVida(ctx, p.x, p.y - (montado ? 46 : 34) * s, 22 * Math.max(1, s * 0.8), u.vida / u.vidaMax);
  }
}

function dibujarPersona(ctx, x, y, s, dir, color, oscuro, estilo, montado) {
  const C = COLORES.contorno;

  // Piernas (los jinetes no las enseñan)
  if (!montado) {
    linea(ctx, x - 3 * s, y - 7 * s, x - 3 * s, y - 1 * s, C, 3 * s);
    linea(ctx, x + 3 * s, y - 7 * s, x + 3 * s, y - 1 * s, C, 3 * s);
  }

  // Escudo detrás del brazo (solo algunos estilos)
  if (estilo === 'soldado' || estilo === 'caballero') {
    elipse(ctx, x + dir * 7 * s, y - 11 * s, 4.5 * s, 6 * s, oscuro, C);
    elipse(ctx, x + dir * 7 * s, y - 11 * s, 1.5 * s, 1.5 * s, COLORES.metal, C, 1);
  }

  // Cuerpo, cinturón, cabeza y ojo
  elipse(ctx, x, y - 11 * s, 7 * s, 7.5 * s, color, C);
  linea(ctx, x - 6.5 * s, y - 8.5 * s, x + 6.5 * s, y - 8.5 * s, oscuro, 2 * s);
  elipse(ctx, x, y - 21 * s, 5.5 * s, 5.5 * s, COLORES.piel, C);
  elipse(ctx, x + dir * 2.3 * s, y - 21.5 * s, 0.9 * s, 1.3 * s, C);

  switch (estilo) {
    case 'soldado':
      casco(ctx, x, y, s, COLORES.metal);
      espada(ctx, x - dir * 6 * s, y - 11 * s, dir, s);
      break;
    case 'arquero':
      capucha(ctx, x, y, s, dir, '#4f8a3a');
      arco(ctx, x + dir * 5 * s, y - 13 * s, dir, s);
      break;
    case 'lancero':
      casco(ctx, x, y, s, COLORES.metal);
      lanza(ctx, x + dir * 6 * s, y, dir, s);
      break;
    case 'caballero':
      casco(ctx, x, y, s, COLORES.metal);
      elipse(ctx, x - dir * 1 * s, y - 29 * s, 2.5 * s, 3.5 * s, '#e5533d', C, 1); // penacho
      lanza(ctx, x - dir * 5 * s, y + 4 * s, dir, s * 1.1);
      break;
    case 'bandido':
      capucha(ctx, x, y, s, dir, oscuro);
      linea(ctx, x + dir * 7 * s, y - 10 * s, x + dir * 10 * s, y - 17 * s, COLORES.metal, 2 * s); // daga
      break;
    case 'tirador':
      capucha(ctx, x, y, s, dir, '#6b3d2a');
      arco(ctx, x + dir * 5 * s, y - 13 * s, dir, s);
      break;
    case 'bruto':
      // Calvo con garrote enorme
      linea(ctx, x + dir * 6 * s, y - 9 * s, x + dir * 12 * s, y - 26 * s, COLORES.madera, 4 * s);
      elipse(ctx, x + dir * 12 * s, y - 27 * s, 3.5 * s, 3.5 * s, COLORES.madera, C);
      break;
    case 'jinete':
      capucha(ctx, x, y, s, dir, oscuro);
      espada(ctx, x + dir * 6 * s, y - 11 * s, dir, s);
      break;
    case 'jefe':
      // Corona y hacha
      poligono(ctx, [
        { x: x - 5 * s, y: y - 25 * s }, { x: x - 5 * s, y: y - 31 * s }, { x: x - 2.5 * s, y: y - 27.5 * s },
        { x: x, y: y - 32 * s }, { x: x + 2.5 * s, y: y - 27.5 * s }, { x: x + 5 * s, y: y - 31 * s }, { x: x + 5 * s, y: y - 25 * s },
      ], COLORES.oro, C, 1);
      linea(ctx, x + dir * 7 * s, y - 4 * s, x + dir * 9 * s, y - 30 * s, COLORES.madera, 3 * s);
      poligono(ctx, [
        { x: x + dir * 9 * s, y: y - 30 * s }, { x: x + dir * 16 * s, y: y - 33 * s },
        { x: x + dir * 15 * s, y: y - 22 * s }, { x: x + dir * 8.5 * s, y: y - 24 * s },
      ], COLORES.metal, C, 1.5);
      break;
  }
}

function casco(ctx, x, y, s, color) {
  ctx.beginPath();
  ctx.arc(x, y - 22 * s, 6 * s, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = COLORES.contorno; ctx.lineWidth = 1.5; ctx.stroke();
}

function capucha(ctx, x, y, s, dir, color) {
  poligono(ctx, [
    { x: x - dir * 4 * s, y: y - 26 * s }, { x: x - dir * 10 * s, y: y - 18 * s }, { x: x - dir * 3 * s, y: y - 19 * s },
  ], color, COLORES.contorno, 1.5);
  ctx.beginPath();
  ctx.arc(x, y - 22 * s, 6.3 * s, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = COLORES.contorno; ctx.lineWidth = 1.5; ctx.stroke();
}

function espada(ctx, x, y, dir, s) {
  linea(ctx, x, y, x - dir * 3 * s, y - 15 * s, COLORES.metal, 2.5 * s);
  linea(ctx, x - 3 * s, y - 2 * s, x + 3 * s, y - 2 * s, COLORES.maderaOscura, 2 * s);
}

function arco(ctx, x, y, dir, s) {
  const r = 8 * s;
  const inicio = dir > 0 ? -1.2 : Math.PI - 1.2;
  ctx.beginPath();
  ctx.arc(x, y, r, inicio, inicio + 2.4);
  ctx.strokeStyle = COLORES.madera; ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round'; ctx.stroke();
  const a1 = { x: x + Math.cos(inicio) * r, y: y + Math.sin(inicio) * r };
  const a2 = { x: x + Math.cos(inicio + 2.4) * r, y: y + Math.sin(inicio + 2.4) * r };
  linea(ctx, a1.x, a1.y, a2.x, a2.y, '#eeeeee', 0.8);
}

function lanza(ctx, x, y, dir, s) {
  const puntaX = x + dir * 3 * s, puntaY = y - 36 * s;
  linea(ctx, x, y - 2 * s, puntaX, puntaY, COLORES.madera, 2 * s);
  poligono(ctx, [
    { x: puntaX - 2.5 * s, y: puntaY + 1 * s }, { x: puntaX + 2.5 * s, y: puntaY + 1 * s }, { x: puntaX + dir * 0.5 * s, y: puntaY - 6 * s },
  ], COLORES.metal, COLORES.contorno, 1);
}

function dibujarCaballo(ctx, x, y, s, dir, t, moviendose) {
  const C = COLORES.contorno;
  const paso = moviendose ? Math.sin(t * 14) * 3 * s : 0;
  // Patas
  linea(ctx, x - 7 * s + paso, y - 6 * s, x - 7 * s + paso, y, C, 2.5 * s);
  linea(ctx, x - 3 * s - paso, y - 6 * s, x - 3 * s - paso, y, C, 2.5 * s);
  linea(ctx, x + 3 * s + paso, y - 6 * s, x + 3 * s + paso, y, C, 2.5 * s);
  linea(ctx, x + 7 * s - paso, y - 6 * s, x + 7 * s - paso, y, C, 2.5 * s);
  // Cola
  linea(ctx, x - dir * 11 * s, y - 11 * s, x - dir * 15 * s, y - 4 * s, COLORES.caballoOscuro, 3 * s);
  // Cuerpo
  elipse(ctx, x, y - 10 * s, 12 * s, 6 * s, COLORES.caballo, C);
  // Cuello y cabeza
  poligono(ctx, [
    { x: x + dir * 7 * s, y: y - 12 * s }, { x: x + dir * 10 * s, y: y - 20 * s },
    { x: x + dir * 14 * s, y: y - 19 * s }, { x: x + dir * 11 * s, y: y - 10 * s },
  ], COLORES.caballo, C, 1.5);
  elipse(ctx, x + dir * 14 * s, y - 18 * s, 4.5 * s, 3 * s, COLORES.caballo, C);
  linea(ctx, x + dir * 8 * s, y - 14 * s, x + dir * 10.5 * s, y - 21 * s, COLORES.caballoOscuro, 2 * s); // crin
  elipse(ctx, x + dir * 15 * s, y - 19 * s, 0.8 * s, 0.8 * s, C);
}

function dibujarAriete(ctx, x, y, s, dir, oscuro) {
  const C = COLORES.contorno;
  elipse(ctx, x - 8 * s, y - 3.5 * s, 3.5 * s, 3.5 * s, COLORES.maderaOscura, C);
  elipse(ctx, x + 8 * s, y - 3.5 * s, 3.5 * s, 3.5 * s, COLORES.maderaOscura, C);
  // Tronco con punta de hierro
  poligono(ctx, [
    { x: x - 13 * s, y: y - 13 * s }, { x: x + 13 * s, y: y - 13 * s },
    { x: x + 13 * s, y: y - 7 * s }, { x: x - 13 * s, y: y - 7 * s },
  ], COLORES.madera, C);
  elipse(ctx, x + dir * 14 * s, y - 10 * s, 3 * s, 3.5 * s, '#7d838c', C);
  // Tejadillo
  poligono(ctx, [
    { x: x - 11 * s, y: y - 14 * s }, { x: x + 11 * s, y: y - 14 * s },
    { x: x + 6 * s, y: y - 24 * s }, { x: x - 6 * s, y: y - 24 * s },
  ], oscuro, C);
}

// ---------- Castillo ----------

// Caja isométrica (un "cubo") centrada en (cx, cy) del mundo.
// m = medio lado en casillas, h = altura en píxeles, z = altura a la que empieza
function cajaIso(ctx, cx, cy, m, h, z, cTecho, cIzq, cDer) {
  const C = COLORES.contorno;
  const suelo = [ISO.aBase(cx - m, cy - m), ISO.aBase(cx + m, cy - m), ISO.aBase(cx + m, cy + m), ISO.aBase(cx - m, cy + m)];
  const b = suelo.map(p => ({ x: p.x, y: p.y - z }));
  const a = suelo.map(p => ({ x: p.x, y: p.y - z - h }));
  poligono(ctx, [b[3], b[2], a[2], a[3]], cIzq, C, 2);
  poligono(ctx, [b[2], b[1], a[1], a[2]], cDer, C, 2);
  poligono(ctx, a, cTecho, C, 2);
  return { base: b, techo: a };
}

function almenasEnBorde(ctx, p1, p2, n, color) {
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = p1.x + (p2.x - p1.x) * t;
    const y = p1.y + (p2.y - p1.y) * t;
    poligono(ctx, [
      { x: x - 3, y: y }, { x: x + 3, y: y }, { x: x + 3, y: y - 6 }, { x: x - 3, y: y - 6 },
    ], color, COLORES.contorno, 1.2);
  }
}

function torreRedonda(ctx, wx, wy, r, h, cMuro, cTecho) {
  const C = COLORES.contorno;
  const p = ISO.aBase(wx, wy);
  ctx.beginPath();
  ctx.moveTo(p.x - r, p.y - h);
  ctx.lineTo(p.x - r, p.y);
  ctx.ellipse(p.x, p.y, r, r / 2, 0, Math.PI, 0, true);
  ctx.lineTo(p.x + r, p.y - h);
  ctx.closePath();
  ctx.fillStyle = cMuro; ctx.fill();
  ctx.strokeStyle = C; ctx.lineWidth = 2; ctx.stroke();
  elipse(ctx, p.x, p.y - h, r, r / 2, '#e6dfcf', C, 2);
  // Ventana
  poligono(ctx, [
    { x: p.x - 2, y: p.y - h * 0.55 }, { x: p.x + 2, y: p.y - h * 0.55 },
    { x: p.x + 2, y: p.y - h * 0.55 - 8 }, { x: p.x - 2, y: p.y - h * 0.55 - 8 },
  ], '#3a2f28', null);
  // Tejado cónico
  elipse(ctx, p.x, p.y - h, r + 3, (r + 3) / 2, cTecho, C, 2);
  poligono(ctx, [
    { x: p.x - r - 3, y: p.y - h }, { x: p.x + r + 3, y: p.y - h }, { x: p.x, y: p.y - h - r * 2.4 },
  ], cTecho, C, 2);
}

function dibujarCastillo(ctx, c, t) {
  const { x, y } = c;
  const m = 1.35;
  const muroTecho = '#d8d0bf', muroIzq = '#a99f8c', muroDer = '#c2b9a6';
  const techo = '#3b7dd8';

  torreRedonda(ctx, x - m, y - m, 11, 50, muroDer, techo); // torre trasera

  const muro = cajaIso(ctx, x, y, m, 30, 0, muroTecho, muroIzq, muroDer);
  const a = muro.techo;
  almenasEnBorde(ctx, a[3], a[0], 6, muroTecho);
  almenasEnBorde(ctx, a[0], a[1], 6, muroTecho);

  // Puerta en la cara derecha (la que mira a los enemigos)
  const puerta = ISO.aBase(x + m, y);
  poligono(ctx, [
    { x: puerta.x - 7, y: puerta.y + 3.5 }, { x: puerta.x + 7, y: puerta.y - 3.5 },
    { x: puerta.x + 7, y: puerta.y - 19.5 }, { x: puerta.x - 7, y: puerta.y - 12.5 },
  ], '#5b3a1e', COLORES.contorno, 2);

  // Torre del homenaje con tejado a cuatro aguas
  const torre = cajaIso(ctx, x, y, 0.55, 34, 30, muroTecho, muroIzq, muroDer);
  const tt = torre.techo;
  const cumbre = { x: (tt[0].x + tt[2].x) / 2, y: (tt[0].y + tt[2].y) / 2 - 30 };
  poligono(ctx, [tt[3], tt[2], cumbre], '#2a5ca3', COLORES.contorno, 2);
  poligono(ctx, [tt[2], tt[1], cumbre], techo, COLORES.contorno, 2);

  // Bandera ondeando
  linea(ctx, cumbre.x, cumbre.y, cumbre.x, cumbre.y - 20, COLORES.contorno, 2);
  const ola = Math.sin(t * 5) * 3;
  poligono(ctx, [
    { x: cumbre.x, y: cumbre.y - 20 }, { x: cumbre.x + 16, y: cumbre.y - 16 + ola }, { x: cumbre.x, y: cumbre.y - 11 },
  ], COLORES.oro, COLORES.contorno, 1.5);

  almenasEnBorde(ctx, a[3], a[2], 6, muroTecho);
  almenasEnBorde(ctx, a[2], a[1], 6, muroTecho);

  torreRedonda(ctx, x - m, y + m, 11, 50, muroIzq, techo); // izquierda
  torreRedonda(ctx, x + m, y - m, 11, 50, muroDer, techo); // derecha
  torreRedonda(ctx, x + m, y + m, 11, 50, muroDer, techo); // delantera

  // Humo cuando el castillo está dañado
  const fraccion = c.vida / c.vidaMax;
  if (fraccion < 0.6) {
    const centro = ISO.aBase(x, y);
    const n = fraccion < 0.3 ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const fase = (t * 0.6 + i / n) % 1;
      elipse(ctx, centro.x - 20 + i * 12 + Math.sin(t + i) * 4, centro.y - 50 - fase * 60,
        6 + fase * 10, 6 + fase * 10, `rgba(80,80,80,${0.5 * (1 - fase)})`);
    }
  }
  if (c.golpeado > 0) {
    const centro = ISO.aBase(x, y);
    elipse(ctx, centro.x, centro.y - 30, 60, 40, 'rgba(255,80,60,0.18)');
  }
}

// ---------- Decoración ----------

function dibujarArbol(ctx, d) {
  const p = ISO.aBase(d.x, d.y);
  const s = d.tam;
  const C = COLORES.contorno;
  const verdes = d.variante < 0.5 ? ['#3f9a3a', '#4fb447'] : ['#2f8a45', '#43a65a'];
  elipse(ctx, p.x, p.y, 12 * s, 5 * s, 'rgba(0,0,0,0.2)');
  poligono(ctx, [
    { x: p.x - 3 * s, y: p.y }, { x: p.x + 3 * s, y: p.y }, { x: p.x + 2.5 * s, y: p.y - 16 * s }, { x: p.x - 2.5 * s, y: p.y - 16 * s },
  ], COLORES.madera, C, 1.5);
  elipse(ctx, p.x - 6 * s, p.y - 20 * s, 9 * s, 8 * s, verdes[0], C);
  elipse(ctx, p.x + 6 * s, p.y - 21 * s, 9 * s, 8 * s, verdes[0], C);
  elipse(ctx, p.x, p.y - 30 * s, 10 * s, 9 * s, verdes[1], C);
  elipse(ctx, p.x - 3 * s, p.y - 33 * s, 3 * s, 2 * s, 'rgba(255,255,255,0.25)');
}

function dibujarRoca(ctx, d) {
  const p = ISO.aBase(d.x, d.y);
  const s = d.tam;
  elipse(ctx, p.x, p.y, 10 * s, 4.5 * s, 'rgba(0,0,0,0.2)');
  poligono(ctx, [
    { x: p.x - 9 * s, y: p.y }, { x: p.x - 7 * s, y: p.y - 8 * s }, { x: p.x - 1 * s, y: p.y - 12 * s },
    { x: p.x + 7 * s, y: p.y - 9 * s }, { x: p.x + 9 * s, y: p.y - 1 * s },
  ], '#a5a9ae', COLORES.contorno, 1.5);
  linea(ctx, p.x - 3 * s, p.y - 9 * s, p.x + 4 * s, p.y - 7 * s, 'rgba(255,255,255,0.4)', 1.5);
}

function dibujarAlmenara(ctx, a, t, resaltada) {
  const cfg = a.cfg;
  const p = ISO.aBase(cfg.x, cfg.y);
  if (resaltada) circuloSuelo(ctx, cfg.x, cfg.y, 0.75, 'rgba(255,225,77,0.25)', '#ffe14d', 2);
  const caja = cajaIso(ctx, cfg.x, cfg.y, 0.22, 20, 0, '#bdb5a5', '#8f8676', '#a79e8e');
  const top = caja.techo;
  const cx = (top[0].x + top[2].x) / 2, cy = (top[0].y + top[2].y) / 2;
  // Cuenco con leña
  elipse(ctx, cx, cy - 2, 10, 5, COLORES.maderaOscura, COLORES.contorno);
  if (a.encendida) {
    const f = Math.sin(t * 12) * 2;
    poligono(ctx, [{ x: cx - 8, y: cy - 3 }, { x: cx + 8, y: cy - 3 }, { x: cx + 1, y: cy - 26 + f }], '#ff8c1a', COLORES.contorno, 1.5);
    poligono(ctx, [{ x: cx - 4, y: cy - 4 }, { x: cx + 4, y: cy - 4 }, { x: cx, y: cy - 17 - f }], '#ffe14d', null);
  } else {
    linea(ctx, cx - 6, cy - 4, cx + 5, cy - 8, COLORES.madera, 3);
    linea(ctx, cx - 4, cy - 8, cx + 6, cy - 4, COLORES.madera, 3);
  }
}

// ---------- Proyectiles y efectos ----------

function dibujarProyectil(ctx, pr) {
  const p = ISO.aBase(pr.x, pr.y);
  const z = pr.altura();
  const x = p.x, y = p.y - z;
  if (pr.anterior) {
    const ang = Math.atan2(y - pr.anterior.y, x - pr.anterior.x);
    const lx = Math.cos(ang) * 7, ly = Math.sin(ang) * 7;
    linea(ctx, x - lx, y - ly, x + lx, y + ly, '#4a3020', 2);
    linea(ctx, x + lx * 0.7, y + ly * 0.7, x + lx, y + ly, '#dddddd', 2.5);
  }
  pr.anterior = { x, y };
}

function dibujarEfecto(ctx, e) {
  const p = ISO.aBase(e.x, e.y);
  const prog = 1 - e.vida / e.max;
  if (e.tipo === 'texto') {
    ctx.globalAlpha = 1 - prog;
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORES.contorno;
    ctx.strokeText(e.texto, p.x, p.y - 30 - prog * 25);
    ctx.fillStyle = e.color;
    ctx.fillText(e.texto, p.x, p.y - 30 - prog * 25);
    ctx.globalAlpha = 1;
  } else if (e.tipo === 'humo') {
    for (let i = 0; i < 4; i++) {
      const a = i * 1.6;
      elipse(ctx, p.x + Math.cos(a) * prog * 12, p.y - 10 + Math.sin(a) * prog * 6 - prog * 8,
        4 + prog * 6, 4 + prog * 6, `rgba(240,240,240,${0.8 * (1 - prog)})`);
    }
  } else if (e.tipo === 'marca') {
    ctx.globalAlpha = 1 - prog;
    circuloSuelo(ctx, e.x, e.y, 0.2 + prog * 0.5, null, '#ffe14d', 2.5);
    ctx.globalAlpha = 1;
  }
}
