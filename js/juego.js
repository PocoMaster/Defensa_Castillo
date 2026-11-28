// =====================================================================
//  JUEGO.JS — Estado de la partida, rondas de asalto y almenaras.
//
//  Fases:
//    'preparacion' -> colocas tus regimientos y enciendes una almenara
//    'ronda'       -> el enemigo forma ('formando') y luego asalta ('asalto')
//    'victoria' / 'derrota'
// =====================================================================

const J = {
  fase: 'preparacion',
  faseRonda: null,
  ronda: 0,               // índice de la ronda actual/próxima
  regimientos: [],
  proyectiles: [],
  cadaveres: [],
  flechasClavadas: [],
  refuerzos: [],          // [{ campamento, t }] pendientes de llegar
  tiempo: 0,              // reloj de simulación
  inicioRonda: 0,
  velocidad: 1,
  pausa: false,
  bajasEnemigas: 0,
  bajasPropias: 0,
  renombre: 0,            // ganado en esta partida
  t: 0,                   // reloj de animación
};

function nuevaPartida() {
  MAPA.generar();
  CAMINOS.cache.clear();
  Object.assign(J, {
    fase: 'preparacion', faseRonda: null, ronda: 0, regimientos: [], proyectiles: [], cadaveres: [],
    flechasClavadas: [], refuerzos: [], tiempo: 0, pausa: false, bajasEnemigas: 0, bajasPropias: 0, renombre: 0,
  });

  // Ejército inicial en el patio, en dos filas
  const c = MAPA.centro;
  const lista = CONFIG.ejercitoInicial;
  lista.forEach((tipo, k) => {
    const fila = k < 3 ? -1 : 1;
    const col = (k % 3) - 1;
    const x = c.x + col * 5.5, y = c.y + fila * 5.5;
    const ang = Math.atan2(y - c.y, x - c.x);
    const reg = new Regimiento(tipo, 'aliado', x, y, ang);
    J.regimientos.push(reg);
    ordenarMover(reg, x, y, ang);
  });
}

function comenzarRonda() {
  if (J.fase !== 'preparacion') return;
  const ronda = CONFIG.rondas[J.ronda];
  desplegarEnemigos(ronda);

  // Las almenaras encendidas: sus tropas se ponen en marcha
  for (const k of MAPA.campamentos) {
    if (k.encendido && !k.usado) {
      k.usado = true;
      J.refuerzos.push({ campamento: k, t: J.tiempo + k.retraso });
    }
  }
  J.fase = 'ronda';
  J.faseRonda = 'formando';
  J.inicioRonda = J.tiempo;
  UI.mensaje(`Ronda ${J.ronda + 1}: el enemigo forma frente a las murallas`, 2500);
}

function iniciarAsalto() {
  J.faseRonda = 'asalto';
  UI.mensaje('📯 ¡El enemigo lanza el asalto!', 2500);
}

function terminarRonda() {
  const cfg = CONFIG.combate;
  // Los que huían desaparecen; se retiran escalas
  J.regimientos = J.regimientos.filter(r => r.bando === 'aliado');
  for (const e of [...MAPA.escalas]) MAPA.quitarEscala(e);
  J.proyectiles = [];

  J.ronda++;
  J.renombre += CONFIG.renombre.porRonda;

  // Reparaciones
  const cc = CONFIG.castillo;
  for (const p of MAPA.puertas) {
    if (p.rota) { p.rota = false; p.vida = p.max * cc.reparacionPuertaEntreRondas; MAPA.versionEnemigo++; }
  }
  MAPA.torreon.vida = Math.min(MAPA.torreon.max, MAPA.torreon.vida + cc.reparacionTorreonEntreRondas);

  // Los regimientos recuperan parte de sus bajas
  for (const r of J.regimientos) {
    const faltan = r.maximo - r.vivos;
    const nuevos = Math.floor(faltan * cfg.reposicionEntreRondas);
    const c = r.centro();
    for (let k = 0; k < nuevos; k++) r.soldados.push(new Soldado(r, c.x + aleatorioEntre(-0.5, 0.5), c.y + aleatorioEntre(-0.5, 0.5)));
    if (r.enMuro) guarnecer(r, MAPA.celda(r.centroHuecos().x, r.centroHuecos().y));
    else { const h = r.centroHuecos(); ordenarMover(r, h.x, h.y, r.ang); }
    r.soldados.forEach(s => { s.vida = Math.max(s.vida, s.datos.vida * 0.6); });
  }
  for (const k of MAPA.campamentos) k.encendido = false;

  if (J.ronda >= CONFIG.rondas.length) {
    finDePartida(true);
    return;
  }
  J.fase = 'preparacion';
  J.faseRonda = null;
  UI.mensaje(`🎉 ¡Asalto rechazado! Prepárate para la ronda ${J.ronda + 1}`, 3000);
}

function finDePartida(victoria) {
  const r = CONFIG.renombre;
  J.renombre += Math.floor(J.bajasEnemigas / r.porCadaBajas) + (victoria ? r.porVictoria : 0);
  try {
    const total = (parseInt(localStorage.getItem('aldmark_renombre') || '0', 10) || 0) + J.renombre;
    localStorage.setItem('aldmark_renombre', String(total));
  } catch (e) { /* sin almacenamiento: no pasa nada */ }
  J.fase = victoria ? 'victoria' : 'derrota';
  UI.pantallaFinal(victoria);
}

function renombreTotal() {
  try { return parseInt(localStorage.getItem('aldmark_renombre') || '0', 10) || 0; } catch (e) { return 0; }
}

// ---------- Almenaras ----------

function almenarasDisponibles() {
  return CONFIG.almenaras.porRonda - MAPA.campamentos.filter(k => k.encendido && !k.usado).length;
}

function alternarAlmenara(k) {
  if (J.fase !== 'preparacion' || k.usado) return;
  if (k.encendido) { k.encendido = false; return; }
  if (almenarasDisponibles() <= 0) {
    UI.mensaje(`Solo puedes encender ${CONFIG.almenaras.porRonda} almenara por ronda`);
    return;
  }
  k.encendido = true;
  UI.mensaje(`🔥 ${k.nombre} acudirá a los ${k.retraso} s de empezar la ronda`, 2500);
}

function llegadaRefuerzos(k) {
  // Marchan hacia la puerta más cercana a su campamento
  const puerta = MAPA.puertas.reduce((a, b) => (Math.hypot(a.exterior.x - k.x, a.exterior.y - k.y) < Math.hypot(b.exterior.x - k.x, b.exterior.y - k.y) ? a : b));
  const L = LADOS[puerta.lado];
  k.tropas.forEach((tipo, n) => {
    const ang = Math.atan2(puerta.exterior.y - k.y, puerta.exterior.x - k.x);
    const reg = new Regimiento(tipo, 'aliado', k.x + aleatorioEntre(-2, 2), k.y + aleatorioEntre(-2, 2), ang, { refuerzo: true });
    J.regimientos.push(reg);
    const lateral = (n - (k.tropas.length - 1) / 2) * 7;
    ordenarMover(reg, puerta.exterior.x + L.nx * 5 - L.ny * lateral, puerta.exterior.y + L.ny * 5 + L.nx * lateral, Math.atan2(L.ny, L.nx));
  });
  UI.mensaje(`🔥 ¡Han llegado los refuerzos de ${k.nombre}!`, 3000);
}

// ---------- Simulación ----------

let temporizadorIA = 0;

function actualizar(dt) {
  if (J.fase === 'victoria' || J.fase === 'derrota') return;
  J.tiempo += dt;

  // Todos los soldados vivos en una lista, con su altura actual
  const todos = [];
  for (const r of J.regimientos) for (const s of r.soldados) {
    if (!s.subiendo) s.nivel = MAPA.nivelEn(s.x, s.y);
    todos.push(s);
  }
  REJILLA.reconstruir(todos);

  temporizadorIA -= dt;
  if (temporizadorIA <= 0) {
    temporizadorIA = 0.4;
    actualizarIAEnemiga();
    actualizarIAAliada();
  }

  for (const s of todos) actualizarSoldado(s, dt);
  separarSoldados(todos);
  actualizarProyectiles(dt);
  actualizarEscalas(dt);
  for (const p of MAPA.puertas) p.golpeado = Math.max(0, p.golpeado - dt);
  MAPA.torreon.golpeado = Math.max(0, MAPA.torreon.golpeado - dt);

  // Retirar muertos, regimientos destruidos y los que han huido del mapa
  for (const r of J.regimientos) r.soldados = r.soldados.filter(s => s.viva && !(r.huyendo && fueraDelMapa(s)));
  J.regimientos = J.regimientos.filter(r => r.soldados.length > 0);

  // Refuerzos de las almenaras
  for (const ref of [...J.refuerzos]) {
    if (J.tiempo >= ref.t) {
      llegadaRefuerzos(ref.campamento);
      J.refuerzos = J.refuerzos.filter(x => x !== ref);
    }
  }

  if (J.fase === 'ronda') {
    if (J.faseRonda === 'formando' && J.tiempo - J.inicioRonda >= CONFIG.esperaAntesDelAsalto) iniciarAsalto();
    if (MAPA.torreon.vida <= 0) { finDePartida(false); return; }
    const quedan = J.regimientos.some(r => r.bando === 'enemigo' && !r.huyendo);
    if (!quedan && J.faseRonda === 'asalto') terminarRonda();
  }
}

function fueraDelMapa(s) {
  return s.x < 1 || s.y < 1 || s.x > MAPA.W - 1 || s.y > MAPA.H - 1;
}

// Regimientos aliados seleccionados
function seleccionados() {
  return J.regimientos.filter(r => r.seleccionado && r.bando === 'aliado');
}

function deseleccionarTodo() {
  J.regimientos.forEach(r => { r.seleccionado = false; });
}
