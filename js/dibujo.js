// =====================================================================
//  DIBUJO.JS — Todo lo visual, visto desde arriba.
//
//  Estilo dibujos animados: formas simples, colores planos y contorno
//  oscuro. Sin imágenes: todo se dibuja con círculos y líneas, así el
//  juego pesa casi nada. Se dibuja en unidades del MUNDO (casillas):
//  el lienzo ya tiene aplicado el zoom de la cámara.
// =====================================================================

const COLORES = {
  contorno: '#2b2b2b',
  aliado: '#3b7dd8', aliadoOscuro: '#24508f',
  refuerzo: '#3aa655', refuerzoOscuro: '#22703a',
  enemigo: '#d64541', enemigoOscuro: '#8f2a27',
  metal: '#c9ced6', madera: '#8b5a2b', maderaOscura: '#5b3a1e',
  caballo: '#9a6b3f', oro: '#ffd23f', seleccion: '#ffe14d', objetivo: '#ff3b30', enMuralla: '#d9d2c3',
};

function colorDe(reg) {
  if (reg.bando === 'enemigo') return [COLORES.enemigo, COLORES.enemigoOscuro];
  if (reg.refuerzo) return [COLORES.refuerzo, COLORES.refuerzoOscuro];
  return [COLORES.aliado, COLORES.aliadoOscuro];
}

function circulo(ctx, x, y, r, relleno, borde, grosor) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (relleno) { ctx.fillStyle = relleno; ctx.fill(); }
  if (borde) { ctx.strokeStyle = borde; ctx.lineWidth = grosor; ctx.stroke(); }
}

function linea(ctx, x1, y1, x2, y2, color, grosor) {
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = grosor; ctx.lineCap = 'round';
  ctx.stroke();
}

// ---------- Escenario ----------

function dibujarTerreno(ctx) {
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(MAPA.capa, 0, 0, MAPA.W, MAPA.H);
}

function dibujarRestos(ctx) {
  // Flechas clavadas en el suelo
  ctx.strokeStyle = 'rgba(60,40,25,0.7)';
  ctx.lineWidth = 0.05;
  ctx.beginPath();
  for (const f of J.flechasClavadas) {
    ctx.moveTo(f.x, f.y);
    ctx.lineTo(f.x - Math.cos(f.ang) * 0.3, f.y - Math.sin(f.ang) * 0.3);
  }
  ctx.stroke();
  // Caídos en combate
  for (const c of J.cadaveres) {
    const color = c.bando === 'enemigo' ? '#b56a63' : c.refuerzo ? '#79a983' : '#7d9cc9';
    if (c.ariete) {
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.ang);
      ctx.fillStyle = '#4a3a2c'; ctx.fillRect(-1.1, -0.6, 2.2, 1.2); ctx.restore();
      continue;
    }
    if (c.montado) circulo(ctx, c.x - 0.3, c.y, 0.45, '#7b6a58', null);
    circulo(ctx, c.x, c.y, 0.28, color, null);
  }
}

function dibujarPuertas(ctx) {
  for (const p of MAPA.puertas) {
    const [ax, ay, bx, by] = p.zona;
    const vertical = p.lado === 'este' || p.lado === 'oeste';
    if (p.rota) {
      // Astillas en el suelo
      ctx.fillStyle = '#6e4a2a';
      for (let k = 0; k < 7; k++) {
        const x = ax + ((k * 37) % 10) / 10 * (bx - ax), y = ay + ((k * 53) % 10) / 10 * (by - ay);
        ctx.save(); ctx.translate(x, y); ctx.rotate(k); ctx.fillRect(-0.4, -0.08, 0.8, 0.16); ctx.restore();
      }
      continue;
    }
    ctx.fillStyle = p.golpeado > 0 ? '#c9874a' : COLORES.madera;
    ctx.fillRect(ax, ay, bx - ax, by - ay);
    ctx.strokeStyle = COLORES.maderaOscura; ctx.lineWidth = 0.06;
    // Tablones
    for (let k = 1; k < 4; k++) {
      ctx.beginPath();
      if (vertical) { ctx.moveTo(ax, ay + k * (by - ay) / 4); ctx.lineTo(bx, ay + k * (by - ay) / 4); }
      else { ctx.moveTo(ax + k * (bx - ax) / 4, ay); ctx.lineTo(ax + k * (bx - ax) / 4, by); }
      ctx.stroke();
    }
    // Herrajes
    ctx.strokeStyle = '#555'; ctx.lineWidth = 0.12;
    ctx.beginPath();
    if (vertical) { ctx.moveTo(ax + 0.5, ay); ctx.lineTo(ax + 0.5, by); ctx.moveTo(bx - 0.5, ay); ctx.lineTo(bx - 0.5, by); }
    else { ctx.moveTo(ax, ay + 0.5); ctx.lineTo(bx, ay + 0.5); ctx.moveTo(ax, by - 0.5); ctx.lineTo(bx, by - 0.5); }
    ctx.stroke();
    ctx.strokeStyle = COLORES.contorno; ctx.lineWidth = 0.1;
    ctx.strokeRect(ax, ay, bx - ax, by - ay);
    // Grietas según el daño
    const daño = 1 - p.vida / p.max;
    if (daño > 0.3) {
      ctx.strokeStyle = '#2b1a0e'; ctx.lineWidth = 0.08;
      ctx.beginPath();
      const cx = (ax + bx) / 2, cy = (ay + by) / 2;
      ctx.moveTo(cx - 0.8, cy - 0.3); ctx.lineTo(cx, cy + 0.2); ctx.lineTo(cx + 0.7, cy - 0.4);
      if (daño > 0.6) { ctx.moveTo(cx - 0.3, cy + 0.6); ctx.lineTo(cx + 0.2, cy - 0.1); ctx.lineTo(cx + 0.9, cy + 0.5); }
      ctx.stroke();
    }
  }
}

// Plaza central: mástil con la bandera del dueño y un aro que muestra la captura
function dibujarPlaza(ctx, t) {
  const p = MAPA.plaza;
  const enemiga = J.estadoPlaza === 'enemigo' || J.captura >= 0.5;
  // Aro de captura (rojo = lo que lleva tomado el enemigo)
  circulo(ctx, p.x, p.y, p.r, null, J.estadoPlaza === 'disputa' ? 'rgba(255,225,77,0.8)' : 'rgba(43,43,43,0.5)', 0.12);
  if (J.captura > 0) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * J.captura);
    ctx.strokeStyle = COLORES.enemigo; ctx.lineWidth = 0.35; ctx.stroke();
  }
  // Mástil y bandera ondeando
  circulo(ctx, p.x, p.y, 0.35, '#6b6256', COLORES.contorno, 0.08);
  linea(ctx, p.x, p.y, p.x, p.y - 3, COLORES.maderaOscura, 0.14);
  const ola = Math.sin(t * 4) * 0.25;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 3);
  ctx.quadraticCurveTo(p.x + 1, p.y - 3.2 + ola, p.x + 2, p.y - 2.9);
  ctx.lineTo(p.x + 2, p.y - 1.9);
  ctx.quadraticCurveTo(p.x + 1, p.y - 2.2 + ola, p.x, p.y - 2);
  ctx.closePath();
  ctx.fillStyle = enemiga ? COLORES.enemigo : COLORES.aliado; ctx.fill();
  ctx.strokeStyle = COLORES.contorno; ctx.lineWidth = 0.08; ctx.stroke();
}

// Durante el despliegue se resalta la zona donde puedes colocar tropas
function dibujarZonaDespliegue(ctx, t) {
  if (J.fase !== 'despliegue') return;
  const { x0, y0, x1, y1 } = MAPA.limites;
  ctx.fillStyle = 'rgba(59,125,216,0.12)';
  ctx.fillRect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2);
  ctx.setLineDash([0.8, 0.5]);
  ctx.lineDashOffset = -t * 2;
  ctx.strokeStyle = 'rgba(59,125,216,0.9)'; ctx.lineWidth = 0.18;
  ctx.strokeRect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2);
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
}

function dibujarEscalas(ctx) {
  for (const e of MAPA.escalas) {
    const a = MAPA.centroDe(e.base), b = MAPA.centroDe(e.cima);
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const px = -Math.sin(ang) * 0.28, py = Math.cos(ang) * 0.28;
    const x0 = a.x - Math.cos(ang) * 0.4, y0 = a.y - Math.sin(ang) * 0.4;
    linea(ctx, x0 + px, y0 + py, b.x + px, b.y + py, COLORES.maderaOscura, 0.12);
    linea(ctx, x0 - px, y0 - py, b.x - px, b.y - py, COLORES.maderaOscura, 0.12);
    for (let k = 0; k <= 4; k++) {
      const t = k / 4;
      const x = x0 + (b.x - x0) * t, y = y0 + (b.y - y0) * t;
      linea(ctx, x + px, y + py, x - px, y - py, COLORES.madera, 0.08);
    }
    if (e.derribo > 0) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, 0.6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * e.derribo / CONFIG.combate.tiempoDerribarEscala);
      ctx.strokeStyle = COLORES.seleccion; ctx.lineWidth = 0.12; ctx.stroke();
    }
  }
}

function dibujarCampamentos(ctx, t, resaltado) {
  for (const k of MAPA.campamentos) {
    if (k === resaltado && J.fase === 'despliegue' && !k.usado) circulo(ctx, k.x, k.y, 3.2, 'rgba(255,225,77,0.2)', COLORES.seleccion, 0.12);
    // Tiendas
    for (let n = 0; n < 4; n++) {
      const a = n / 4 * Math.PI * 2 + 0.4;
      const x = k.x + Math.cos(a) * 1.7, y = k.y + Math.sin(a) * 1.7;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(-0.7, -0.6); ctx.lineTo(0.7, -0.6); ctx.lineTo(0.7, 0.6); ctx.lineTo(-0.7, 0.6); ctx.closePath();
      ctx.fillStyle = k.usado ? '#bdb3a0' : '#efe2c4'; ctx.fill();
      ctx.strokeStyle = COLORES.contorno; ctx.lineWidth = 0.07; ctx.stroke();
      linea(ctx, -0.7, 0, 0.7, 0, '#a8977a', 0.06);
      ctx.restore();
    }
    // Almenara (pila de leña)
    circulo(ctx, k.x, k.y, 0.75, '#7a6b5a', COLORES.contorno, 0.08);
    if (k.encendido || (k.usado && J.refuerzos.some(r => r.campamento === k))) {
      const f = 0.15 * Math.sin(t * 12);
      circulo(ctx, k.x, k.y, 0.65 + f, '#ff8c1a', COLORES.contorno, 0.06);
      circulo(ctx, k.x, k.y, 0.35 - f, '#ffe14d', null);
    } else {
      linea(ctx, k.x - 0.5, k.y - 0.3, k.x + 0.5, k.y + 0.3, COLORES.madera, 0.18);
      linea(ctx, k.x - 0.5, k.y + 0.3, k.x + 0.5, k.y - 0.3, COLORES.madera, 0.18);
    }
    // Estandarte verde
    linea(ctx, k.x + 1, k.y - 0.2, k.x + 1, k.y - 2.2, COLORES.contorno, 0.08);
    ctx.beginPath(); ctx.moveTo(k.x + 1, k.y - 2.2); ctx.lineTo(k.x + 2.1, k.y - 1.9 + Math.sin(t * 4) * 0.1); ctx.lineTo(k.x + 1, k.y - 1.5); ctx.closePath();
    ctx.fillStyle = k.usado ? '#8a9a8a' : COLORES.refuerzo; ctx.fill(); ctx.strokeStyle = COLORES.contorno; ctx.lineWidth = 0.06; ctx.stroke();
  }
}

// ---------- Soldados ----------

function dibujarSoldados(ctx) {
  const simple = CAMARA.escala < 7;   // muy alejado: solo círculos
  for (const reg of J.regimientos) {
    const [color, oscuro] = colorDe(reg);
    if (reg === ENTRADA.enemigoBajoCursor || (reg.marcadoHasta || 0) > J.t) {
      for (const s of reg.soldados) circulo(ctx, s.x, s.y, s.datos.radio + 0.14, null, COLORES.objetivo, 0.1);
    }
    for (const s of reg.soldados) {
      if (reg.datos.especial === 'ariete') { dibujarAriete(ctx, s, oscuro); continue; }
      if (simple) {
        if (reg.seleccionado) circulo(ctx, s.x, s.y, s.datos.radio + 0.15, COLORES.seleccion, null);
        // En la muralla: borde claro para distinguirlos de los que están abajo
        circulo(ctx, s.x, s.y, s.datos.radio, color, s.nivel === 1 ? COLORES.enMuralla : null, 0.12);
        continue;
      }
      dibujarSoldado(ctx, s, color, oscuro, reg.seleccionado);
    }
  }
}

function dibujarSoldado(ctx, s, color, oscuro, seleccionado) {
  const d = s.datos, r = d.radio, C = COLORES.contorno;
  ctx.save();
  ctx.translate(s.x, s.y);
  // En lo alto de la muralla se dibujan algo más grandes y con la sombra más lejos: se ve que están "arriba"
  const arriba = s.nivel === 1 && !s.subiendo;
  if (s.subiendo) ctx.scale(0.85, 0.85);
  else if (arriba) ctx.scale(1.15, 1.15);
  const sombra = arriba ? 0.22 : 0.06;
  ctx.rotate(s.ang);
  const emb = s.anim > 0 ? 0.15 : 0;   // embestida al atacar

  if (d.montado) {
    // Caballo visto desde arriba
    ctx.beginPath(); ctx.ellipse(sombra, sombra * 1.3, r * 1.6, r * 0.8, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill();
    if (seleccionado) { ctx.beginPath(); ctx.ellipse(0, 0, r * 1.7, r * 0.95, 0, 0, Math.PI * 2); ctx.strokeStyle = COLORES.seleccion; ctx.lineWidth = 0.12; ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.45, r * 0.65, 0, 0, Math.PI * 2);
    ctx.fillStyle = COLORES.caballo; ctx.fill(); ctx.strokeStyle = C; ctx.lineWidth = 0.06; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(r * 1.5, 0, r * 0.45, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    linea(ctx, -r * 1.4, 0, -r * 1.9, 0, '#5a3d22', 0.1);  // cola
  } else {
    circulo(ctx, sombra, sombra * 1.3, r, arriba ? 'rgba(0,0,0,0.32)' : 'rgba(0,0,0,0.22)', null);
    if (seleccionado) circulo(ctx, 0, 0, r + 0.1, null, COLORES.seleccion, 0.1);
  }

  const rb = d.montado ? r * 0.55 : r;   // jinete más pequeño encima del caballo
  // Arma
  if (d.arma === 'espada') linea(ctx, rb * 0.3, rb * 0.65, rb * 0.4 + 0.5 + emb, rb * 0.8, COLORES.metal, 0.08);
  if (d.arma === 'lanza') {
    linea(ctx, -rb * 0.6, rb * 0.55, rb * 2.6 + emb, rb * 0.55, COLORES.madera, 0.07);
    linea(ctx, rb * 2.4 + emb, rb * 0.55, rb * 2.85 + emb, rb * 0.55, COLORES.metal, 0.1);
  }
  if (d.arma === 'arco') {
    ctx.beginPath(); ctx.arc(rb * 0.2, 0, rb * 1.05, -1.15, 1.15);
    ctx.strokeStyle = COLORES.madera; ctx.lineWidth = 0.07; ctx.stroke();
    const tensa = s.anim > 0 ? -0.15 : 0;
    linea(ctx, rb * 0.2 + Math.cos(1.15) * rb * 1.05, -Math.sin(1.15) * rb * 1.05, rb * 0.3 + tensa, 0, '#eee', 0.025);
    linea(ctx, rb * 0.2 + Math.cos(1.15) * rb * 1.05, Math.sin(1.15) * rb * 1.05, rb * 0.3 + tensa, 0, '#eee', 0.025);
  }
  if (d.arma === 'ballesta') {
    linea(ctx, rb * 0.2, 0, rb * 1.5, 0, COLORES.madera, 0.1);
    linea(ctx, rb * 1.2, -rb * 0.7, rb * 1.2, rb * 0.7, '#666', 0.07);
  }
  // Cuerpo
  circulo(ctx, 0, 0, rb, color, C, 0.06);
  // Escudo
  if (d.escudo) {
    ctx.beginPath(); ctx.ellipse(rb * 0.55, -rb * 0.55, rb * 0.32, rb * 0.55, 0.6, 0, Math.PI * 2);
    ctx.fillStyle = oscuro; ctx.fill(); ctx.strokeStyle = C; ctx.lineWidth = 0.05; ctx.stroke();
  }
  // Casco o capucha
  circulo(ctx, 0, 0, rb * 0.55, d.distancia ? oscuro : COLORES.metal, C, 0.04);
  if (s.golpeado > 0) circulo(ctx, 0, 0, rb, 'rgba(255,255,255,0.6)', null);
  ctx.restore();
}

function dibujarAriete(ctx, s, oscuro) {
  const C = COLORES.contorno;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.ang);
  const emb = s.anim > 0 ? 0.3 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-1.05, -0.55, 2.3, 1.25);
  // Tronco con punta de hierro
  ctx.fillStyle = COLORES.madera; ctx.fillRect(-1.2 + emb, -0.18, 2.6, 0.36);
  ctx.strokeStyle = C; ctx.lineWidth = 0.06; ctx.strokeRect(-1.2 + emb, -0.18, 2.6, 0.36);
  circulo(ctx, 1.45 + emb, 0, 0.26, '#6f747c', C, 0.06);
  // Tejadillo
  ctx.fillStyle = oscuro; ctx.fillRect(-1.1, -0.6, 2.1, 1.2);
  ctx.strokeRect(-1.1, -0.6, 2.1, 1.2);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.05;
  for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(-1.1 + k * 0.42, -0.6); ctx.lineTo(-1.1 + k * 0.42, 0.6); ctx.stroke(); }
  linea(ctx, -1.1, 0, 1.0, 0, 'rgba(0,0,0,0.4)', 0.06);
  if (s.golpeado > 0) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-1.1, -0.6, 2.1, 1.2); }
  ctx.restore();
}

function dibujarProyectiles(ctx) {
  for (const p of J.proyectiles) {
    const k = p.t / p.dur;
    const x = p.x0 + (p.tx - p.x0) * k, y = p.y0 + (p.ty - p.y0) * k;
    const altura = Math.sin(k * Math.PI) * Math.min(2, p.dur * 2);  // parábola (se nota en la sombra)
    const ang = Math.atan2(p.ty - p.y0, p.tx - p.x0);
    const lx = Math.cos(ang) * 0.35, ly = Math.sin(ang) * 0.35;
    linea(ctx, x - lx, y - ly + altura * 0.15, x + lx, y + ly + altura * 0.15, 'rgba(0,0,0,0.2)', 0.06);
    linea(ctx, x - lx, y - ly - altura * 0.3, x + lx, y + ly - altura * 0.3, p.virote ? '#3a2a1a' : '#4a3020', p.virote ? 0.09 : 0.06);
  }
}

// ---------- Ayudas visuales ----------

function dibujarAyudas(ctx, t) {
  // Destino de los regimientos seleccionados
  for (const r of seleccionados()) {
    if (r.orden.tipo !== 'mover') continue;
    ctx.fillStyle = 'rgba(255,225,77,0.35)';
    for (const s of r.soldados) { ctx.beginPath(); ctx.arc(s.hueco.x, s.hueco.y, 0.15, 0, Math.PI * 2); ctx.fill(); }
  }
  // Seleccionados que van al ataque: línea roja hasta su objetivo
  ctx.setLineDash([0.6, 0.4]);
  for (const r of seleccionados()) {
    if (r.orden.tipo !== 'atacar' || !r.objetivoReg || !r.objetivoReg.vivos) continue;
    const a = r.centro(), b = r.objetivoReg.centro();
    linea(ctx, a.x, a.y, b.x, b.y, 'rgba(255,59,48,0.8)', 0.14);
  }
  ctx.setLineDash([]);
  // Línea de formación mientras se arrastra con el botón derecho
  const l = ENTRADA.lineaFormacion;
  if (l) {
    linea(ctx, l.a.x, l.a.y, l.b.x, l.b.y, COLORES.seleccion, 0.2);
    const ang = Math.atan2(l.b.y - l.a.y, l.b.x - l.a.x) - Math.PI / 2;
    const mx = (l.a.x + l.b.x) / 2, my = (l.a.y + l.b.y) / 2;
    linea(ctx, mx, my, mx + Math.cos(ang) * 1.5, my + Math.sin(ang) * 1.5, COLORES.seleccion, 0.15);
  }
}

// ---------- Estandartes (en píxeles de pantalla, tamaño fijo) ----------

// Insignia de "en la muralla": un trozo de muralla almenada junto al estandarte
function dibujarInsigniaMuralla(ctx, x, y) {
  const w = 16, h = 14, m = 4;   // ancho, alto y alto de las almenas
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y + h / 2);
  ctx.lineTo(x - w / 2, y - h / 2);
  for (let k = 0; k < 3; k++) {   // tres almenas
    const x0 = x - w / 2 + k * (w / 3);
    ctx.lineTo(x0 + w / 6, y - h / 2);
    ctx.lineTo(x0 + w / 6, y - h / 2 + m);
    ctx.lineTo(x0 + w / 3, y - h / 2 + m);
    if (k < 2) ctx.lineTo(x0 + w / 3, y - h / 2);
  }
  ctx.lineTo(x + w / 2, y + h / 2);
  ctx.closePath();
  ctx.fillStyle = COLORES.enMuralla; ctx.fill();
  ctx.strokeStyle = COLORES.contorno; ctx.lineWidth = 2; ctx.stroke();
}

function dibujarEstandartes(ctx) {
  J.banderas = [];
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const reg of J.regimientos) {
    if (!reg.vivos) continue;
    const c = reg.centro();
    let minY = Infinity;
    for (const s of reg.soldados) minY = Math.min(minY, s.y);
    const p = CAMARA.aPantalla(c.x, minY);
    const x = p.x, y = p.y - 22;
    const [color] = colorDe(reg);
    const w = 46, h = 20;
    ctx.globalAlpha = reg.huyendo ? 0.5 : 1;
    ctx.fillStyle = color;
    const apuntado = reg === ENTRADA.enemigoBajoCursor || (reg.marcadoHasta || 0) > J.t;
    ctx.strokeStyle = reg.seleccionado ? COLORES.seleccion : apuntado ? COLORES.objetivo : COLORES.contorno;
    ctx.lineWidth = reg.seleccionado || apuntado ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, 6);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillText(`${reg.datos.icono}${reg.vivos}`, x, y + 1);
    // Barra de efectivos
    const f = reg.vivos / reg.maximo;
    ctx.fillStyle = COLORES.contorno; ctx.fillRect(x - w / 2, y + h / 2 + 2, w, 4);
    ctx.fillStyle = f > 0.5 ? '#5ad15a' : f > 0.25 ? '#f0c23b' : '#e5533d';
    ctx.fillRect(x - w / 2 + 1, y + h / 2 + 3, (w - 2) * f, 2);
    if (reg.huyendo) { ctx.fillStyle = '#fff'; ctx.fillText('🏳️', x + w / 2 + 8, y); }
    if (reg.enLoAlto) dibujarInsigniaMuralla(ctx, x - w / 2 - 9, y);
    ctx.globalAlpha = 1;
    J.banderas.push({ reg, x: x - w / 2, y: y - h / 2, w, h });
  }
  // Vida de las puertas dañadas
  for (const p of MAPA.puertas) {
    if (p.rota || p.vida >= p.max) continue;
    const c = CAMARA.aPantalla((p.zona[0] + p.zona[2]) / 2, (p.zona[1] + p.zona[3]) / 2);
    ctx.fillStyle = COLORES.contorno; ctx.fillRect(c.x - 25, c.y - 4, 50, 8);
    ctx.fillStyle = '#e5933d'; ctx.fillRect(c.x - 24, c.y - 3, 48 * p.vida / p.max, 6);
  }
}
