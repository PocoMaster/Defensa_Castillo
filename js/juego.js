// =====================================================================
//  JUEGO.JS — Reglas y estado de la partida.
//
//  Fases:
//    'preparacion' -> compras, colocas tropas y enciendes almenaras
//    'combate'     -> llega la oleada; puedes mover tus tropas en tiempo real
//    'derrota' / 'victoria'
// =====================================================================

// Estado global de la partida (como un diccionario global en Python)
const J = {
  fase: 'preparacion',
  oro: 0,
  oleada: 0,             // índice de la oleada actual/próxima (0 = la primera)
  castillo: null,
  unidades: [],
  proyectiles: [],
  efectos: [],
  almenaras: [],         // [{ cfg, encendida }]
  colocando: null,       // tipo de tropa que estás colocando, o null
  cola: [],              // enemigos pendientes de aparecer en esta oleada
  refuerzosPendientes: [],
  tiempo: 0,             // segundos desde que empezó la oleada
  velocidad: 1,          // x1, x2, x3
  pausa: false,
  raton: null,           // posición del ratón en el mundo
  t: 0,                  // reloj para animaciones
};

// ------------------------------------------------------------------
//  Partida y oleadas
// ------------------------------------------------------------------

function nuevaPartida() {
  const c = CONFIG.castillo;
  J.oro = CONFIG.economia.oroInicial;
  J.oleada = 0;
  J.castillo = { x: c.x, y: c.y, vida: c.vida, vidaMax: c.vida, radio: c.radio, enfriamiento: 0, golpeado: 0 };
  J.unidades = [];
  J.proyectiles = [];
  J.efectos = [];
  J.almenaras = CONFIG.almenaras.map(cfg => ({ cfg, encendida: false }));
  J.colocando = null;
  J.cola = [];
  J.refuerzosPendientes = [];
  J.pausa = false;
  J.fase = 'preparacion';
}

function comenzarOleada() {
  if (J.fase !== 'preparacion') return;
  const oleada = CONFIG.oleadas[J.oleada];

  // Convertimos los grupos en una lista ordenada de "quién sale y cuándo"
  J.cola = [];
  for (const g of oleada.grupos) {
    for (let k = 0; k < g.cantidad; k++) {
      J.cola.push({ t: (g.inicio || 0) + k * (g.intervalo || 1), tipo: g.tipo, entrada: g.entrada });
    }
  }
  J.cola.sort((a, b) => a.t - b.t);

  J.refuerzosPendientes = J.almenaras
    .filter(a => a.encendida)
    .map(a => ({ t: a.cfg.retraso, cfg: a.cfg }));

  J.tiempo = 0;
  J.colocando = null;
  J.unidades.forEach(u => { u.compradaAhora = false; });
  J.fase = 'combate';
  UI.mensaje(`¡Oleada ${J.oleada + 1}!`, 1500);
}

function terminarOleada() {
  const eco = CONFIG.economia;
  J.oleada++;

  // Refuerzos que no llegaron a tiempo: se devuelve el oro
  for (const r of J.refuerzosPendientes) J.oro += r.cfg.coste;
  J.refuerzosPendientes = [];

  const recompensa = eco.oroPorOleada + J.oleada * eco.bonusPorOleada;
  J.oro += recompensa;

  // Los refuerzos se marchan; tus tropas se curan y vuelven a su puesto
  J.unidades = J.unidades.filter(u => !u.temporal);
  for (const u of J.unidades) {
    u.vida = Math.min(u.vidaMax, u.vida + (u.vidaMax - u.vida) * eco.curacionEntreOleadas);
    u.objetivo = null;
    u.forzado = false;
    u.moviendose = false;
    const p = ajustarAZona(u.guardia.x, u.guardia.y);
    u.x = p.x; u.y = p.y; u.guardia = { x: p.x, y: p.y };
  }
  J.castillo.vida = Math.min(J.castillo.vidaMax, J.castillo.vida + eco.reparacionCastillo);
  J.almenaras.forEach(a => { a.encendida = false; });
  J.proyectiles = [];

  if (J.oleada >= CONFIG.oleadas.length) {
    J.fase = 'victoria';
    UI.pantallaFinal(true);
    return;
  }
  J.fase = 'preparacion';
  UI.mensaje(`¡Oleada superada! +${recompensa} 💰`, 2500);
}

function puntoEntrada(nombre) {
  const e = CONFIG.entradas[nombre];
  return { x: aleatorioEntre(e.x[0], e.x[1]), y: aleatorioEntre(e.y[0], e.y[1]) };
}

function llegarRefuerzos(cfg) {
  let i = 0;
  for (const grupo of cfg.refuerzos) {
    for (let k = 0; k < grupo.cantidad; k++) {
      const p = puntoEntrada(cfg.entrada);
      const u = new Unidad(grupo.tipo, 'aliado', p.x, p.y, { temporal: true });
      // Se colocan en formación alrededor del punto de reunión
      const angulo = i * 2.4, radio = 0.4 + 0.25 * Math.sqrt(i);
      u.guardia = { x: cfg.reunion.x + Math.cos(angulo) * radio, y: cfg.reunion.y + Math.sin(angulo) * radio };
      u.forzado = true;
      J.unidades.push(u);
      i++;
    }
  }
  UI.mensaje(`🔥 ¡Llegan refuerzos! (${cfg.nombre})`, 2200);
}

// ------------------------------------------------------------------
//  Acciones del jugador
// ------------------------------------------------------------------

function dentroMapa(x, y) {
  const m = CONFIG.mapa;
  return x >= 0.3 && y >= 0.3 && x <= m.ancho - 0.3 && y <= m.alto - 0.3;
}

function enZonaDespliegue(x, y) {
  const c = J.castillo;
  const d = Math.hypot(x - c.x, y - c.y);
  return dentroMapa(x, y) && d <= CONFIG.castillo.zonaDespliegue && d >= c.radio + 0.3;
}

// Si un punto queda fuera de la zona de despliegue, lo acerca al borde de la zona
function ajustarAZona(x, y) {
  const c = J.castillo;
  const dx = x - c.x, dy = y - c.y;
  const d = Math.hypot(dx, dy) || 1;
  const r = limitar(d, c.radio + 0.4, CONFIG.castillo.zonaDespliegue);
  const m = CONFIG.mapa;
  return { x: limitar(c.x + dx / d * r, 0.4, m.ancho - 0.4), y: limitar(c.y + dy / d * r, 0.4, m.alto - 0.4) };
}

function huecoLibre(x, y) {
  return !J.unidades.some(u => u.viva && Math.hypot(u.x - x, u.y - y) < 0.55);
}

function intentarColocar(tipo, x, y) {
  const d = CONFIG.unidades[tipo];
  if (J.oro < d.coste) { UI.mensaje('No tienes oro suficiente'); return false; }
  if (!enZonaDespliegue(x, y)) { UI.mensaje('Solo puedes desplegar en la zona clara alrededor del castillo'); return false; }
  if (!huecoLibre(x, y)) return false;
  J.oro -= d.coste;
  const u = new Unidad(tipo, 'aliado', x, y);
  u.compradaAhora = true;
  J.unidades.push(u);
  return true;
}

function seleccionadas() {
  return J.unidades.filter(u => u.seleccionada && u.viva);
}

function deseleccionarTodo() {
  J.unidades.forEach(u => { u.seleccionada = false; });
}

function seleccionarTodas() {
  J.unidades.forEach(u => { u.seleccionada = u.bando === 'aliado' && u.viva; });
}

function venderSeleccion() {
  if (J.fase !== 'preparacion') return;
  let total = 0;
  for (const u of seleccionadas()) {
    if (u.bando !== 'aliado' || u.temporal) continue;
    const reembolso = Math.floor(u.datos.coste * (u.compradaAhora ? 1 : CONFIG.economia.reembolsoVenta));
    total += reembolso;
    u.vida = 0;
  }
  J.unidades = J.unidades.filter(u => u.viva);
  if (total > 0) { J.oro += total; UI.mensaje(`Vendido: +${total} 💰`); }
}

function ordenarMovimiento(x, y) {
  const sel = seleccionadas();
  if (!sel.length) return;
  const m = CONFIG.mapa;
  const columnas = Math.ceil(Math.sqrt(sel.length));
  const filas = Math.ceil(sel.length / columnas);
  const espacio = 0.7;

  sel.forEach((u, i) => {
    const fila = Math.floor(i / columnas), col = i % columnas;
    let px = x + (col - (columnas - 1) / 2) * espacio;
    let py = y + (fila - (filas - 1) / 2) * espacio;
    if (J.fase === 'preparacion') {
      // En preparación se recolocan al instante (dentro de la zona)
      if (!enZonaDespliegue(px, py)) {
        const q = ajustarAZona(px, py);
        px = q.x; py = q.y;
      }
      u.x = px; u.y = py;
      u.guardia = { x: px, y: py };
    } else {
      px = limitar(px, 0.4, m.ancho - 0.4);
      py = limitar(py, 0.4, m.alto - 0.4);
      u.guardia = { x: px, y: py };
      u.forzado = true;
      u.objetivo = null;
    }
  });
  J.efectos.push({ tipo: 'marca', x, y, vida: 0.6, max: 0.6 });
}

function almenaraDisponible(a) {
  return (a.cfg.desdeOleada || 1) <= J.oleada + 1;
}

function alternarAlmenara(i) {
  if (J.fase !== 'preparacion') return;
  const a = J.almenaras[i];
  if (!almenaraDisponible(a)) return;
  if (a.encendida) {
    a.encendida = false;
    J.oro += a.cfg.coste;
  } else if (J.oro >= a.cfg.coste) {
    a.encendida = true;
    J.oro -= a.cfg.coste;
  } else {
    UI.mensaje('No tienes oro suficiente para encender esta almenara');
  }
}

// ------------------------------------------------------------------
//  Simulación (se llama muchas veces por segundo)
// ------------------------------------------------------------------

function actualizar(dt) {
  // Efectos visuales (textos flotantes, humo...)
  for (const e of J.efectos) e.vida -= dt;
  J.efectos = J.efectos.filter(e => e.vida > 0);
  for (const u of J.unidades) {
    u.animAtaque = Math.max(0, u.animAtaque - dt);
    u.golpeado = Math.max(0, u.golpeado - dt);
  }
  J.castillo.golpeado = Math.max(0, J.castillo.golpeado - dt);

  if (J.fase !== 'combate') {
    J.unidades.forEach(u => { u.moviendose = false; });
    return;
  }

  J.tiempo += dt;

  // Aparecen enemigos según la cola
  while (J.cola.length && J.cola[0].t <= J.tiempo) {
    const s = J.cola.shift();
    const p = puntoEntrada(s.entrada);
    J.unidades.push(new Unidad(s.tipo, 'enemigo', p.x, p.y));
  }

  // Llegan refuerzos de las almenaras
  for (let i = J.refuerzosPendientes.length - 1; i >= 0; i--) {
    if (J.refuerzosPendientes[i].t <= J.tiempo) {
      llegarRefuerzos(J.refuerzosPendientes[i].cfg);
      J.refuerzosPendientes.splice(i, 1);
    }
  }

  for (const u of J.unidades) if (u.viva) actualizarUnidad(u, dt);
  separarUnidades();
  actualizarCastillo(dt);
  for (const p of J.proyectiles) p.actualizar(dt);
  J.proyectiles = J.proyectiles.filter(p => p.vivo);

  // Quitar a los muertos con una nubecita
  for (const u of J.unidades) {
    if (!u.viva) J.efectos.push({ tipo: 'humo', x: u.x, y: u.y, vida: 0.5, max: 0.5 });
  }
  J.unidades = J.unidades.filter(u => u.viva);

  if (J.castillo.vida <= 0) {
    J.fase = 'derrota';
    UI.pantallaFinal(false);
  } else if (!J.cola.length && !J.unidades.some(u => u.bando === 'enemigo')) {
    terminarOleada();
  }
}

function mirarHacia(u, dx, dy) {
  const enPantalla = dx - dy;   // dirección horizontal en pantalla
  if (enPantalla > 0.01) u.mira = 1;
  else if (enPantalla < -0.01) u.mira = -1;
}

// Mueve la unidad hacia (tx, ty) y se detiene a "parar" casillas. Devuelve true si ya ha llegado.
function moverHacia(u, tx, ty, dt, parar = 0) {
  const dx = tx - u.x, dy = ty - u.y;
  const d = Math.hypot(dx, dy);
  if (d <= parar + 0.02) { u.moviendose = false; return true; }
  const paso = Math.min(u.datos.velocidad * dt, d - parar);
  u.x += dx / d * paso;
  u.y += dy / d * paso;
  u.moviendose = true;
  mirarHacia(u, dx, dy);
  return false;
}

// Distancia "de borde a borde" hasta el objetivo
function distanciaAtaque(u, obj) {
  if (obj === 'castillo') return distancia(u, J.castillo) - J.castillo.radio - u.radio;
  return distancia(u, obj) - u.radio - obj.radio;
}

function atacar(u, obj) {
  u.moviendose = false;
  const ox = obj === 'castillo' ? J.castillo.x : obj.x;
  const oy = obj === 'castillo' ? J.castillo.y : obj.y;
  mirarHacia(u, ox - u.x, oy - u.y);
  if (u.enfriamiento > 0) return;
  u.enfriamiento = u.datos.cadencia;
  u.animAtaque = 0.25;
  if (u.datos.proyectil) {
    J.proyectiles.push(new Proyectil(u.x, u.y, obj, u.datos.daño, u, u.datos.proyectil, 16));
  } else {
    hacerDaño(obj, u.datos.daño, u);
  }
}

function hacerDaño(obj, cantidad, atacante) {
  if (obj === 'castillo') {
    const defensa = atacante?.datos?.asedio ? 1 : CONFIG.castillo.defensa;
    J.castillo.vida = Math.max(0, J.castillo.vida - cantidad * defensa);
    J.castillo.golpeado = 0.15;
    return;
  }
  if (!obj.viva) return;
  const bonus = atacante?.datos?.bonusContra?.[obj.tipo] || 1;
  obj.vida -= cantidad * bonus;
  obj.golpeado = 0.12;
  if (obj.vida <= 0) {
    obj.vida = 0;
    obj.seleccionada = false;
    if (obj.bando === 'enemigo') {
      J.oro += obj.datos.recompensa;
      J.efectos.push({ tipo: 'texto', texto: '+' + obj.datos.recompensa, color: COLORES.oro, x: obj.x, y: obj.y, vida: 1, max: 1 });
    }
  }
}

function actualizarUnidad(u, dt) {
  u.enfriamiento -= dt;
  u.buscar -= dt;
  if (u.bando === 'aliado') actualizarAliado(u, dt);
  else actualizarEnemigo(u, dt);
}

function actualizarAliado(u, dt) {
  const d = u.datos;

  // Orden directa del jugador: va al punto sin distraerse
  if (u.forzado) {
    if (moverHacia(u, u.guardia.x, u.guardia.y, dt)) u.forzado = false;
    return;
  }

  // Si el objetivo murió o se alejó demasiado del puesto, lo olvida
  let obj = u.objetivo;
  if (obj && (!obj.viva || distancia(obj, u.guardia) > d.aggro * 2 + 2)) obj = null;

  // Cada poco tiempo busca al enemigo más cercano cerca de él o de su puesto
  if (!obj || u.buscar <= 0) {
    u.buscar = 0.4;
    let mejor = null, mejorD = Infinity;
    for (const e of J.unidades) {
      if (e.bando !== 'enemigo' || !e.viva) continue;
      const de = distancia(e, u);
      // También acude si alguien está asaltando las murallas no muy lejos de él
      const asaltaCastillo = distanciaAtaque(e, 'castillo') < 1.2 && de <= d.aggro * 2;
      if ((de <= d.aggro || distancia(e, u.guardia) <= d.aggro || asaltaCastillo) && de < mejorD) { mejor = e; mejorD = de; }
    }
    obj = mejor;
  }
  u.objetivo = obj;

  if (obj) {
    if (distanciaAtaque(u, obj) > d.alcance) moverHacia(u, obj.x, obj.y, dt, d.alcance + u.radio + obj.radio - 0.05);
    else atacar(u, obj);
  } else {
    moverHacia(u, u.guardia.x, u.guardia.y, dt);
  }
}

function actualizarEnemigo(u, dt) {
  const d = u.datos;
  let obj = null;

  if (!d.soloCastillo) {
    obj = u.objetivo;
    if (obj && (!obj.viva || distancia(obj, u) > d.aggro + 1)) obj = null;
    if (!obj || u.buscar <= 0) {
      u.buscar = 0.4;
      obj = masCercano(J.unidades.filter(a => a.bando === 'aliado' && a.viva), u, d.aggro);
    }
  }
  u.objetivo = obj;

  if (obj) {
    if (distanciaAtaque(u, obj) > d.alcance) moverHacia(u, obj.x, obj.y, dt, d.alcance + u.radio + obj.radio - 0.05);
    else atacar(u, obj);
  } else {
    // Sin nadie cerca: a por el castillo
    if (distanciaAtaque(u, 'castillo') > d.alcance) {
      moverHacia(u, J.castillo.x, J.castillo.y, dt, J.castillo.radio + u.radio + d.alcance - 0.05);
    } else {
      atacar(u, 'castillo');
    }
  }
}

// Empuja a las unidades que se solapan para que no se amontonen en un punto
function separarUnidades() {
  const lista = J.unidades;
  const c = J.castillo;
  const m = CONFIG.mapa;
  for (let i = 0; i < lista.length; i++) {
    const a = lista[i];
    for (let j = i + 1; j < lista.length; j++) {
      const b = lista[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const minimo = a.radio + b.radio;
      if (Math.abs(dx) > minimo || Math.abs(dy) > minimo) continue;
      const d = Math.hypot(dx, dy);
      if (d < minimo && d > 0.0001) {
        const empuje = (minimo - d) / 2;
        a.x -= dx / d * empuje; a.y -= dy / d * empuje;
        b.x += dx / d * empuje; b.y += dy / d * empuje;
      }
    }
    // Nadie atraviesa el castillo
    const dc = distancia(a, c);
    const minC = c.radio + a.radio;
    if (dc < minC && dc > 0.0001) {
      a.x = c.x + (a.x - c.x) / dc * minC;
      a.y = c.y + (a.y - c.y) / dc * minC;
    }
    a.x = limitar(a.x, 0.2, m.ancho - 0.2);
    a.y = limitar(a.y, 0.2, m.alto - 0.2);
  }
}

// Las torres del castillo disparan solas al enemigo más cercano
function actualizarCastillo(dt) {
  const c = J.castillo;
  const torres = CONFIG.castillo.torres;
  c.enfriamiento -= dt;
  if (c.enfriamiento > 0) return;
  const enemigos = J.unidades.filter(u => u.bando === 'enemigo' && u.viva);
  const e = masCercano(enemigos, c, torres.alcance + c.radio);
  if (e) {
    c.enfriamiento = torres.cadencia;
    J.proyectiles.push(new Proyectil(c.x + aleatorioEntre(-1, 1), c.y + aleatorioEntre(-1, 1), e, torres.daño, null, 'flecha', 55));
  }
}
