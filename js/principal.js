// =====================================================================
//  PRINCIPAL.JS — Arranque y bucle principal (como el "while True" de
//  Pygame: actualizar -> dibujar -> repetir).
// =====================================================================

const lienzo = document.getElementById('lienzo');
const ctx = lienzo.getContext('2d');
let dpr = 1;

function redimensionar() {
  dpr = window.devicePixelRatio || 1;
  CAMARA.ancho = window.innerWidth;
  CAMARA.alto = window.innerHeight;
  lienzo.width = Math.floor(CAMARA.ancho * dpr);
  lienzo.height = Math.floor(CAMARA.alto * dpr);
  lienzo.style.width = CAMARA.ancho + 'px';
  lienzo.style.height = CAMARA.alto + 'px';
}

function dibujar() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#5f8f3e';
  ctx.fillRect(0, 0, CAMARA.ancho, CAMARA.alto);

  // Coordenadas del mundo: 1 unidad = 1 casilla
  const e = CAMARA.escala;
  ctx.setTransform(dpr * e, 0, 0, dpr * e, dpr * (CAMARA.ancho / 2 - CAMARA.x * e), dpr * (CAMARA.alto / 2 - CAMARA.y * e));
  dibujarTerreno(ctx);
  dibujarRestos(ctx);
  dibujarZonaDespliegue(ctx, J.t);
  dibujarPuertas(ctx);
  const resaltado = ENTRADA.raton && MAPA.campamentos.find(k => Math.hypot(k.x - ENTRADA.raton.x, k.y - ENTRADA.raton.y) < 3);
  dibujarCampamentos(ctx, J.t, resaltado);
  dibujarPlaza(ctx, J.t);
  dibujarAyudas(ctx, J.t);
  dibujarEscalas(ctx);
  dibujarSoldados(ctx);
  dibujarProyectiles(ctx);

  // Encima, en píxeles de pantalla
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  dibujarEstandartes(ctx);
  if (ENTRADA.caja) {
    const c = ENTRADA.caja;
    ctx.fillStyle = 'rgba(255,225,77,0.15)';
    ctx.strokeStyle = COLORES.seleccion;
    ctx.lineWidth = 2;
    ctx.fillRect(c.x1, c.y1, c.x2 - c.x1, c.y2 - c.y1);
    ctx.strokeRect(c.x1, c.y1, c.x2 - c.x1, c.y2 - c.y1);
  }
}

let ultimoInstante = performance.now();

function bucle(ahora) {
  const dt = Math.min(0.05, (ahora - ultimoInstante) / 1000);
  ultimoInstante = ahora;
  J.t += dt;
  ENTRADA.actualizarCamara(dt);
  ENTRADA.actualizarCursor(lienzo);
  if (!J.pausa) {
    for (let k = 0; k < J.velocidad; k++) actualizar(dt);
  }
  dibujar();
  UI.actualizar();
  requestAnimationFrame(bucle);
}

// ---------- Arranque ----------
redimensionar();
cargarAsedio(progresoGuardado());
UI.init();
ENTRADA.init(lienzo);
window.addEventListener('resize', redimensionar);
requestAnimationFrame(bucle);
