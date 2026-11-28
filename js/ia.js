// =====================================================================
//  IA.JS — Decisiones de los regimientos (no de cada soldado).
//
//  Enemigo: forma frente a la muralla y, cuando empieza el asalto, cada
//  regimiento cumple su rol (escala, ariete, apoyo, asalto, jinetes).
//  Aliado: mantiene la posición y ataca a lo que se acerque en campo abierto.
// =====================================================================

// ---------- Despliegue del ejército enemigo ----------

function desplegarEnemigos(ronda) {
  const porLado = {};
  for (const cfg of ronda.regimientos) (porLado[cfg.lado] = porLado[cfg.lado] || []).push(cfg);

  for (const [lado, lista] of Object.entries(porLado)) {
    const L = LADOS[lado];
    const px = -L.ny, py = L.nx;                     // perpendicular al lado
    const c = MAPA.centro;
    const bordeDist = L.nx ? MAPA.W / 2 : MAPA.H / 2;
    const ang = Math.atan2(-L.ny, -L.nx);            // mirando al castillo
    const frente = lista.filter(r => !['apoyo', 'jinetes'].includes(r.rol));
    const atras = lista.filter(r => ['apoyo', 'jinetes'].includes(r.rol));
    // Los arietes van por el camino (centro); el resto a los lados
    frente.sort((a, b) => (b.rol === 'ariete') - (a.rol === 'ariete'));

    const colocar = (grupo, distFormacion) => {
      grupo.forEach((cfg, k) => {
        const desplaz = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 8 + (grupo[0].rol === 'ariete' || k ? 0 : 0);
        const fx = c.x + L.nx * distFormacion + px * desplaz;
        const fy = c.y + L.ny * distFormacion + py * desplaz;
        const sx = c.x + L.nx * (bordeDist - 3) + px * desplaz;
        const sy = c.y + L.ny * (bordeDist - 3) + py * desplaz;
        const reg = new Regimiento(cfg.tipo, 'enemigo', sx, sy, ang, { rol: cfg.rol, lado, escalas: cfg.escalas });
        reg.desplazamiento = desplaz;
        reg.formacion = { x: fx, y: fy };
        J.regimientos.push(reg);
        ordenarMover(reg, fx, fy, ang);
      });
    };
    colocar(frente, CONFIG.castillo.mitad + 13);
    colocar(atras, CONFIG.castillo.mitad + 19);
  }
}

// ---------- IA enemiga ----------

function campoTorreon(bando) {
  const t = MAPA.torreon;
  const fuentes = [];
  for (let y = t.y - t.mitad - 1; y <= t.y + t.mitad; y++) {
    for (let x = t.x - t.mitad - 1; x <= t.x + t.mitad; x++) {
      const i = MAPA.idx(x, y);
      if (MAPA.tipo[i] === T.PATIO) fuentes.push(i);
    }
  }
  return CAMINOS.campo(fuentes, bando);
}

function hayCaminoAlTorreon(reg, bando) {
  const c = reg.centro();
  const campo = campoTorreon(bando);
  return campo[MAPA.celda(c.x, c.y)] < CAMINOS.INF;
}

function actualizarIAEnemiga() {
  if (J.faseRonda !== 'asalto') return;
  const L0 = CONFIG.combate;

  // Sin tropas de asalto (escalas, asalto, arietes) el resto se retira: no tiene sentido seguir
  const asaltantes = J.regimientos.some(r => r.bando === 'enemigo' && !r.huyendo && ['escala', 'asalto', 'ariete'].includes(r.rol));
  if (!asaltantes) {
    for (const r of J.regimientos) {
      if (r.bando === 'enemigo' && !r.huyendo) { r.huyendo = true; r.soldados.forEach(s => { s.tarea = null; }); }
    }
    return;
  }

  for (const reg of J.regimientos) {
    if (reg.bando !== 'enemigo' || reg.huyendo) continue;

    // Moral: si ha perdido demasiados soldados y está fuera, huye
    const c = reg.centro();
    const dentro = c.x > MAPA.limites.x0 && c.x < MAPA.limites.x1 && c.y > MAPA.limites.y0 && c.y < MAPA.limites.y1;
    if (!dentro && reg.vivos / reg.inicial < L0.moralHuida && reg.datos.especial !== 'ariete') {
      reg.huyendo = true;
      reg.soldados.forEach(s => { s.tarea = null; });
      continue;
    }

    const L = LADOS[reg.lado];
    switch (reg.rol) {
      case 'escala': iaEscala(reg, L); break;
      case 'apoyo':
        if (reg.estado !== 'tiro') {
          reg.estado = 'tiro';
          const dist = CONFIG.castillo.mitad + reg.datos.alcance * 0.75;
          ordenarMover(reg, MAPA.centro.x + L.nx * dist - L.ny * reg.desplazamiento * 0.6,
            MAPA.centro.y + L.ny * dist + L.nx * reg.desplazamiento * 0.6, reg.ang);
        }
        break;
      case 'asalto':
        if (!reg.flujo && hayCaminoAlTorreon(reg, 'enemigo')) reg.flujo = campoTorreon('enemigo');
        if (reg.flujo) reg.flujo = campoTorreon('enemigo');   // se recalcula si cambian los caminos
        break;
      case 'jinetes': iaJinetes(reg); break;
    }
  }
}

function iaEscala(reg, L) {
  // Huecos de espera: pegados a la muralla, frente a su zona
  if (reg.estado !== 'escalando') {
    reg.estado = 'escalando';
    const d = CONFIG.castillo.mitad + 3;
    ordenarMover(reg, MAPA.centro.x + L.nx * d - L.ny * reg.desplazamiento * 0.7,
      MAPA.centro.y + L.ny * d + L.nx * reg.desplazamiento * 0.7, reg.ang);
  }
  // Mantener tantas escalas apoyadas como tenga el regimiento
  const propias = MAPA.escalas.filter(e => e.regimiento === reg).length;
  const enCamino = reg.soldados.filter(s => s.tarea).length;
  if (propias + enCamino < reg.escalas && J.tiempo >= reg.proximaEscala) {
    const punto = elegirPuntoEscala(reg);
    const fuera = reg.soldados.filter(s => !s.tarea && s.nivel === 0 && !s.subiendo &&
      !(s.x > MAPA.limites.x0 && s.x < MAPA.limites.x1 && s.y > MAPA.limites.y0 && s.y < MAPA.limites.y1));
    if (punto && fuera.length) {
      const cb = MAPA.centroDe(punto.base);
      fuera.sort((a, b) => Math.hypot(a.x - cb.x, a.y - cb.y) - Math.hypot(b.x - cb.x, b.y - cb.y));
      fuera[0].tarea = { tipo: 'escala', base: punto.base, cima: punto.cima, progreso: 0 };
      reg.proximaEscala = J.tiempo + 0.8;
    }
  }
  // Con escalas puestas, los demás suben y van a por el torreón
  reg.flujo = (propias > 0 || hayCaminoAlTorreon(reg, 'enemigo')) ? campoTorreon('enemigo') : null;
}

function elegirPuntoEscala(reg) {
  const ocupadas = new Set();
  for (const e of MAPA.escalas) ocupadas.add(e.base);
  for (const r of J.regimientos) for (const s of r.soldados) if (s.tarea) ocupadas.add(s.tarea.base);
  const c = reg.centro();
  const candidatos = MAPA.puntosDeEscala(reg.lado).filter(p => {
    const cp = MAPA.centroDe(p.base);
    for (const o of ocupadas) { const co = MAPA.centroDe(o); if (Math.hypot(co.x - cp.x, co.y - cp.y) < 2.5) return false; }
    return true;
  });
  if (!candidatos.length) return null;
  candidatos.sort((a, b) => {
    const ca = MAPA.centroDe(a.base), cb = MAPA.centroDe(b.base);
    return Math.hypot(ca.x - c.x, ca.y - c.y) - Math.hypot(cb.x - c.x, cb.y - c.y);
  });
  // Un poco de azar para que no apoyen siempre la misma
  return candidatos[Math.floor(Math.random() * Math.min(3, candidatos.length))];
}

function iaJinetes(reg) {
  const c = reg.centro();
  // ¿Hay tropas tuyas fuera de las murallas cerca? A por ellas
  let mejor = null, mejorD = 30;
  for (const r of J.regimientos) {
    if (r.bando !== 'aliado' || !r.vivos) continue;
    const rc = r.centro();
    const fuera = !(rc.x > MAPA.limites.x0 && rc.x < MAPA.limites.x1 && rc.y > MAPA.limites.y0 && rc.y < MAPA.limites.y1);
    const d = Math.hypot(rc.x - c.x, rc.y - c.y);
    if (fuera && d < mejorD) { mejor = r; mejorD = d; }
  }
  if (mejor) {
    if (reg.objetivoReg !== mejor) ordenarAtacar(reg, mejor);
    reg.flujo = null;
    return;
  }
  if (reg.orden.tipo === 'atacar') { reg.orden = { tipo: 'mantener' }; reg.objetivoReg = null; }
  // Si alguna puerta ha caído, cargan hacia dentro
  reg.flujo = hayCaminoAlTorreon(reg, 'jinete') ? campoTorreon('jinete') : null;
}

// ---------- IA aliada ----------

function actualizarIAAliada() {
  const aggro = CONFIG.combate.aggroRegimiento;
  for (const reg of J.regimientos) {
    if (reg.bando !== 'aliado' || !reg.vivos) continue;

    // Ha llegado a su destino
    if (reg.orden.tipo === 'mover' && reg.soldados.every(s => Math.hypot(s.hueco.x - s.x, s.hueco.y - s.y) < 1.2)) {
      reg.orden = { tipo: 'mantener' };
    }

    // Objetivo de ataque destruido o en huida
    if (reg.orden.tipo === 'atacar' && (!reg.objetivoReg || !reg.objetivoReg.vivos || reg.objetivoReg.huyendo)) {
      reg.orden = { tipo: 'mantener' };
      reg.objetivoReg = null;
    }

    // En campo abierto (no en la muralla) responde a enemigos cercanos
    if (reg.orden.tipo === 'mantener' && !reg.enMuro && !reg.datos.distancia) {
      const c = reg.centroHuecos();
      let mejor = null, mejorD = aggro;
      for (const r of J.regimientos) {
        if (r.bando !== 'enemigo' || !r.vivos || r.huyendo) continue;
        for (const s of r.soldados) {
          if (s.nivel !== 0 || s.subiendo) continue;
          const d = Math.hypot(s.x - c.x, s.y - c.y);
          if (d < mejorD) { mejorD = d; mejor = r; }
        }
      }
      if (mejor) { reg.orden = { tipo: 'atacar', auto: true }; reg.objetivoReg = mejor; }
    }

    // Un ataque automático no persigue demasiado lejos de su puesto
    if (reg.orden.tipo === 'atacar' && reg.orden.auto) {
      const c = reg.centroHuecos(), o = reg.objetivoReg.centro();
      if (Math.hypot(o.x - c.x, o.y - c.y) > aggro + 6) { reg.orden = { tipo: 'mantener' }; reg.objetivoReg = null; }
    }
  }
}
