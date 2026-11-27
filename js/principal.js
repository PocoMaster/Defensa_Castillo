// =====================================================================
//  PRINCIPAL.JS — Arranque y bucle principal (como el "while True" de
//  un juego en Pygame: actualizar -> dibujar -> repetir).
// =====================================================================

const lienzo = document.getElementById('lienzo');
const ctx = lienzo.getContext('2d');
let dpr = 1;

function redimensionar() {
  dpr = window.devicePixelRatio || 1;
  lienzo.width = Math.floor(window.innerWidth * dpr);
  lienzo.height = Math.floor(window.innerHeight * dpr);
  lienzo.style.width = window.innerWidth + 'px';
  lienzo.style.height = window.innerHeight + 'px';
  const arriba = document.getElementById('barra-superior').offsetHeight;
  // El panel inferior cambia de contenido, así que reservamos siempre su altura fija (definida en el CSS)
  const altoPanel = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--alto-panel')) || 0;
  const abajo = altoPanel + 8;
  ISO.ajustar(window.innerWidth, window.innerHeight, arriba + 6, abajo + 6);
}

function dibujar() {
  // Fondo (cielo)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cielo = ctx.createLinearGradient(0, 0, 0, window.innerHeight);
  cielo.addColorStop(0, '#a9dcf7');
  cielo.addColorStop(1, '#e3f4ff');
  ctx.fillStyle = cielo;
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

  // A partir de aquí todo se dibuja en coordenadas "base" con zoom aplicado
  ctx.setTransform(dpr * ISO.escala, 0, 0, dpr * ISO.escala, dpr * ISO.offX, dpr * ISO.offY);
  MAPA.dibujarSuelo(ctx);
  dibujarAyudasSuelo();

  // Ordenamos por profundidad (x + y): lo de atrás primero
  const cosas = [];
  for (const d of MAPA.decoracion) {
    cosas.push({ p: d.x + d.y, f: () => (d.tipo === 'arbol' ? dibujarArbol(ctx, d) : dibujarRoca(ctx, d)) });
  }
  for (const u of J.unidades) cosas.push({ p: u.x + u.y, f: () => dibujarUnidad(ctx, u, J.t) });
  cosas.push({ p: J.castillo.x + J.castillo.y, f: () => dibujarCastillo(ctx, J.castillo, J.t) });
  for (const a of J.almenaras) {
    if (!almenaraDisponible(a)) continue;
    const resaltada = J.fase === 'preparacion' && J.raton && Math.hypot(a.cfg.x - J.raton.x, a.cfg.y - J.raton.y) < 0.8;
    cosas.push({ p: a.cfg.x + a.cfg.y, f: () => dibujarAlmenara(ctx, a, J.t, resaltada) });
  }
  cosas.sort((a, b) => a.p - b.p);
  for (const c of cosas) c.f();

  for (const p of J.proyectiles) dibujarProyectil(ctx, p);
  for (const e of J.efectos) dibujarEfecto(ctx, e);

  // Recuadro de selección (en píxeles de pantalla)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (ENTRADA.caja) {
    const c = ENTRADA.caja;
    ctx.fillStyle = 'rgba(255,225,77,0.15)';
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 2;
    ctx.fillRect(c.x1, c.y1, c.x2 - c.x1, c.y2 - c.y1);
    ctx.strokeRect(c.x1, c.y1, c.x2 - c.x1, c.y2 - c.y1);
  }
}

// Zona de despliegue, flechas de entrada enemiga, fantasma al colocar...
function dibujarAyudasSuelo() {
  if (J.fase === 'preparacion') {
    circuloSuelo(ctx, J.castillo.x, J.castillo.y, CONFIG.castillo.zonaDespliegue, 'rgba(255,255,255,0.18)', 'rgba(255,255,255,0.8)', 2, true);

    // Flechas rojas en las entradas que usará la próxima oleada
    const oleada = CONFIG.oleadas[J.oleada];
    if (oleada) {
      const usadas = new Set(oleada.grupos.map(g => g.entrada));
      for (const nombre of usadas) {
        const e = CONFIG.entradas[nombre];
        const ini = { x: (e.x[0] + e.x[1]) / 2, y: (e.y[0] + e.y[1]) / 2 };
        const dx = J.castillo.x - ini.x, dy = J.castillo.y - ini.y, d = Math.hypot(dx, dy);
        const ux = dx / d, uy = dy / d;
        const pulso = (Math.sin(J.t * 4) + 1) * 0.3;
        const base = { x: ini.x + ux * (0.5 + pulso), y: ini.y + uy * (0.5 + pulso) };
        const punta = { x: base.x + ux * 1.8, y: base.y + uy * 1.8 };
        const izq = { x: base.x - uy * 0.7, y: base.y + ux * 0.7 };
        const der = { x: base.x + uy * 0.7, y: base.y - ux * 0.7 };
        poligono(ctx, [ISO.aBase(izq.x, izq.y), ISO.aBase(punta.x, punta.y), ISO.aBase(der.x, der.y)],
          'rgba(214,69,65,0.75)', COLORES.contorno, 2);
      }
    }
  }

  // Puestos de las tropas seleccionadas
  for (const u of J.unidades) {
    if (u.seleccionada && J.fase === 'combate') {
      circuloSuelo(ctx, u.guardia.x, u.guardia.y, 0.15, 'rgba(255,225,77,0.5)', null);
    }
  }

  // Fantasma de la tropa que se va a colocar
  if (J.colocando && J.raton) {
    const valido = enZonaDespliegue(J.raton.x, J.raton.y) && huecoLibre(J.raton.x, J.raton.y);
    circuloSuelo(ctx, J.raton.x, J.raton.y, 0.35, valido ? 'rgba(90,209,90,0.4)' : 'rgba(229,83,61,0.4)', valido ? '#5ad15a' : '#e5533d', 2);
    ctx.globalAlpha = 0.6;
    dibujarUnidad(ctx, { x: J.raton.x, y: J.raton.y, datos: CONFIG.unidades[J.colocando], bando: 'aliado', mira: 1,
      vida: 1, vidaMax: 1, animAtaque: 0, golpeado: 0, moviendose: false, fase: 0 }, J.t);
    ctx.globalAlpha = 1;
  }
}

// ---------- Bucle principal ----------

let ultimoInstante = performance.now();

function bucle(ahora) {
  const dt = Math.min(0.05, (ahora - ultimoInstante) / 1000);  // segundos desde el último fotograma
  ultimoInstante = ahora;
  J.t += dt;
  if (!J.pausa) {
    for (let i = 0; i < J.velocidad; i++) actualizar(dt);
  }
  dibujar();
  UI.actualizar();
  requestAnimationFrame(bucle);
}

// ---------- Arranque ----------

MAPA.generar();
nuevaPartida();
UI.init();
ENTRADA.init(lienzo);
window.addEventListener('resize', redimensionar);
redimensionar();
requestAnimationFrame(bucle);
