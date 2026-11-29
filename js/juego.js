// =====================================================================
//  JUEGO.JS — Estado de la partida: campaña de asedios, despliegue,
//  batalla, plaza central y almenaras.
//
//  Fases de cada asedio (como en Total War):
//    'despliegue' -> ves al enemigo ya formado y colocas tus tropas
//                    dentro de las murallas. El tiempo está parado.
//    'batalla'    -> un único gran asalto. Ganas si aguantas hasta que
//                    se acabe el tiempo o si el enemigo huye/muere.
//                    Pierdes si toma la plaza central.
//    'victoria' / 'derrota'
// =====================================================================

const J = {
  fase: 'despliegue',
  asedio: 0,              // índice del asedio actual en CONFIG.asedios
  regimientos: [],
  proyectiles: [],
  cadaveres: [],
  flechasClavadas: [],
  refuerzos: [],          // [{ campamento, t }] pendientes de llegar
  tiempo: 0,              // reloj de simulación
  inicioBatalla: 0,
  restante: 0,            // segundos que quedan de batalla
  captura: 0,             // 0..1 lo que lleva el enemigo de plaza tomada
  estadoPlaza: 'aliado',  // 'aliado', 'enemigo', 'disputa', 'libre'
  enemigosIniciales: 0,
  velocidad: 1,
  pausa: false,
  bajasEnemigas: 0,
  bajasPropias: 0,
  renombre: 0,            // ganado en este asedio
  t: 0,                   // reloj de animación
};

const CLAVE_PROGRESO = 'defensa_castillo_asedio';
const CLAVE_RENOMBRE = 'defensa_castillo_renombre';

function asedioActual() { return CONFIG.asedios[J.asedio]; }

// Asedio por el que va el jugador (se guarda en el navegador)
function progresoGuardado() {
  try { return limitar(parseInt(localStorage.getItem(CLAVE_PROGRESO) || '0', 10) || 0, 0, CONFIG.asedios.length - 1); }
  catch (e) { return 0; }
}
function guardarProgreso(n) {
  try { localStorage.setItem(CLAVE_PROGRESO, String(n)); } catch (e) { /* sin almacenamiento */ }
}

// Prepara un asedio: genera su castillo, coloca a los dos ejércitos y entra en el despliegue
function cargarAsedio(n) {
  J.asedio = n;
  const asedio = asedioActual();
  MAPA.generar(asedio);
  CAMINOS.cache.clear();
  Object.assign(J, {
    fase: 'despliegue', regimientos: [], proyectiles: [], cadaveres: [], flechasClavadas: [], refuerzos: [],
    tiempo: 0, inicioBatalla: 0, restante: asedio.tiempoBatalla, captura: 0, estadoPlaza: 'aliado',
    pausa: false, bajasEnemigas: 0, bajasPropias: 0, renombre: 0,
  });
  desplegarGuarnicion(asedio);
  desplegarEnemigos(asedio);
  CAMARA.centrarEnCastillo();
}

// Tu guarnición empieza en corro alrededor de la plaza; luego la colocas tú
function desplegarGuarnicion(asedio) {
  const c = MAPA.plaza;
  const n = asedio.guarnicion.length;
  asedio.guarnicion.forEach((tipo, k) => {
    const a = k / n * Math.PI * 2 - Math.PI / 2;
    const r = c.r + 4;
    const x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r;
    const reg = new Regimiento(tipo, 'aliado', x, y, a);
    J.regimientos.push(reg);
    ordenarMover(reg, x, y, a);
    colocarAlInstante(reg);
  });
}

function comenzarBatalla() {
  if (J.fase !== 'despliegue') return;
  // Las almenaras encendidas: sus tropas se ponen en marcha
  for (const k of MAPA.campamentos) {
    if (k.encendido && !k.usado) {
      k.usado = true;
      J.refuerzos.push({ campamento: k, t: J.tiempo + k.retraso });
    }
  }
  J.fase = 'batalla';
  J.inicioBatalla = J.tiempo;
  J.pausa = false;
  UI.mensaje('📯 ¡Comienza el asedio! Defiende la plaza central', 2800);
}

function finAsedio(victoria, motivo) {
  if (J.fase === 'victoria' || J.fase === 'derrota') return;
  const r = CONFIG.renombre;
  J.renombre = Math.floor(J.bajasEnemigas / r.porCadaBajas);
  if (victoria) {
    J.renombre += r.porVictoria + Math.floor(J.restante * r.porSegundoSobrante);
    guardarProgreso(Math.min(J.asedio + 1, CONFIG.asedios.length - 1));
  }
  try {
    localStorage.setItem(CLAVE_RENOMBRE, String(renombreTotal() + J.renombre));
  } catch (e) { /* sin almacenamiento: no pasa nada */ }
  J.fase = victoria ? 'victoria' : 'derrota';
  UI.pantallaFinal(victoria, motivo);
}

function renombreTotal() {
  try { return parseInt(localStorage.getItem(CLAVE_RENOMBRE) || '0', 10) || 0; } catch (e) { return 0; }
}

// ---------- Almenaras ----------

function almenarasDisponibles() {
  return CONFIG.almenaras.porAsedio - MAPA.campamentos.filter(k => k.encendido && !k.usado).length;
}

function alternarAlmenara(k) {
  if (J.fase !== 'despliegue' || k.usado) return;
  if (k.encendido) { k.encendido = false; return; }
  if (almenarasDisponibles() <= 0) {
    UI.mensaje(`Solo puedes encender ${CONFIG.almenaras.porAsedio} almenara por asedio`);
    return;
  }
  k.encendido = true;
  UI.mensaje(`🔥 ${k.nombre} acudirá a los ${k.retraso} s de empezar la batalla`, 2500);
}

function llegadaRefuerzos(k) {
  // Marchan hacia la puerta exterior más cercana a su campamento
  const puertas = MAPA.puertas.filter(p => p.anillo === 0);
  const puerta = puertas.reduce((a, b) => (Math.hypot(a.exterior.x - k.x, a.exterior.y - k.y) < Math.hypot(b.exterior.x - k.x, b.exterior.y - k.y) ? a : b));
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

// ---------- Plaza central ----------

// Cuenta quién está en la plaza y avanza (o retrocede) la captura
function actualizarPlaza(dt) {
  const p = MAPA.plaza, cfg = CONFIG.castillo;
  let aliados = 0, enemigos = 0;
  REJILLA.cerca(p.x, p.y, p.r, s => {
    if (!s.viva || s.nivel !== 0 || s.subiendo || s.reg.huyendo) return;
    if (Math.hypot(s.x - p.x, s.y - p.y) > p.r) return;
    if (s.bando === 'aliado') aliados++; else enemigos++;
  });
  const antes = J.estadoPlaza;
  if (enemigos && aliados) J.estadoPlaza = 'disputa';
  else if (enemigos) J.estadoPlaza = 'enemigo';
  else if (aliados) J.estadoPlaza = 'aliado';
  else J.estadoPlaza = 'libre';

  if (J.estadoPlaza === 'enemigo') J.captura += dt / cfg.tiempoCaptura;
  else if (J.estadoPlaza === 'aliado') J.captura -= dt * cfg.recuperacionCaptura / cfg.tiempoCaptura;
  J.captura = limitar(J.captura, 0, 1);

  if (J.estadoPlaza === 'enemigo' && antes !== 'enemigo') UI.mensaje('⚠️ ¡El enemigo está tomando la plaza!', 2500);
  if (J.captura >= 1) finAsedio(false, 'El enemigo ha tomado la plaza central.');
}

// ---------- Simulación ----------

let temporizadorIA = 0;

function actualizar(dt) {
  // En el despliegue el tiempo está parado: solo colocas tropas
  if (J.fase !== 'batalla') return;
  J.tiempo += dt;
  J.restante = Math.max(0, asedioActual().tiempoBatalla - (J.tiempo - J.inicioBatalla));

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
  actualizarTorres(dt);
  actualizarProyectiles(dt);
  actualizarEscalas(dt);
  for (const p of MAPA.puertas) p.golpeado = Math.max(0, p.golpeado - dt);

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

  actualizarPlaza(dt);
  if (J.fase !== 'batalla') return;
  if (J.restante <= 0) { finAsedio(true, 'Has resistido hasta el final: el enemigo levanta el asedio.'); return; }
  if (!J.regimientos.some(r => r.bando === 'enemigo' && !r.huyendo)) finAsedio(true, 'El ejército enemigo ha sido derrotado.');
  else if (!J.regimientos.some(r => r.bando === 'aliado')) finAsedio(false, 'Tu guarnición ha caído entera.');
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
