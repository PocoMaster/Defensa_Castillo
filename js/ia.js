// =====================================================================
//  IA.JS — Decisiones de los regimientos (no de cada soldado).
//
//  Enemigo: aparece ya desplegado alrededor del castillo. Al empezar la
//  batalla cada regimiento cumple su rol (escala, ariete, apoyo, asalto,
//  jinetes) y todos buscan llegar a la PLAZA CENTRAL para tomarla.
//  Con doble muralla avanzan por etapas: primero la exterior, luego la
//  interior.
//  Aliado: mantiene la posición y ataca a lo que se acerque en campo abierto.
// =====================================================================

// ---------- Despliegue del ejército enemigo ----------

function desplegarEnemigos(asedio) {
  const porLado = {};
  for (const cfg of asedio.enemigos) (porLado[cfg.lado] = porLado[cfg.lado] || []).push(cfg);
  const mitad = MAPA.limites.mitad;

  for (const [lado, lista] of Object.entries(porLado)) {
    const L = LADOS[lado];
    const px = -L.ny, py = L.nx;                     // perpendicular al lado
    const c = MAPA.centro;
    const ang = Math.atan2(-L.ny, -L.nx);            // mirando al castillo
    const frente = lista.filter(r => !['apoyo', 'jinetes'].includes(r.rol));
    const atras = lista.filter(r => ['apoyo', 'jinetes'].includes(r.rol));
    // Los arietes van en el centro (frente a la puerta); el resto a los lados
    frente.sort((a, b) => (b.rol === 'ariete') - (a.rol === 'ariete'));

    const colocar = (grupo, dist) => {
      grupo.forEach((cfg, k) => {
        const desplaz = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 8;
        const x = c.x + L.nx * dist + px * desplaz;
        const y = c.y + L.ny * dist + py * desplaz;
        const reg = new Regimiento(cfg.tipo, 'enemigo', x, y, ang, { rol: cfg.rol, lado, escalas: cfg.escalas });
        reg.desplazamiento = desplaz;
        J.regimientos.push(reg);
        ordenarMover(reg, x, y, ang);
        colocarAlInstante(reg);
      });
    };
    colocar(frente, mitad + 12);
    colocar(atras, mitad + 18);
  }
  J.enemigosIniciales = J.regimientos.filter(r => r.bando === 'enemigo').reduce((n, r) => n + r.vivos, 0);
}

// ---------- Caminos hacia el objetivo ----------

function campoPlaza(bando) {
  return CAMINOS.campo(MAPA.plaza.celdas, bando, 'plaza');
}

// Campo hacia todas las casillas de zona >= z (para entrar en el siguiente recinto)
function campoZona(z, bando) {
  const fuentes = [];
  for (let i = 0; i < MAPA.zona.length; i++) {
    if (MAPA.zona[i] < z || MAPA.tipo[i] === T.CASA) continue;
    if (MAPA.tipo[i] === T.PUERTA && !MAPA.puertas[MAPA.puertaDe[i]].rota) continue;   // puerta cerrada
    fuentes.push(i);
  }
  return CAMINOS.campo(fuentes, bando, 'zona' + z);
}

// Zona en la que está la mayoría del regimiento (0 = fuera)
function zonaDeRegimiento(reg) {
  const cuenta = [];
  for (const s of reg.soldados) { const z = MAPA.zonaEn(s.x, s.y); cuenta[z] = (cuenta[z] || 0) + 1; }
  let mejor = 0;
  cuenta.forEach((n, z) => { if (n > (cuenta[mejor] || 0)) mejor = z; });
  return mejor;
}

// ¿Puede la mitad del regimiento llegar por este campo?
function puedeLlegar(reg, campo) {
  let n = 0;
  for (const s of reg.soldados) if (campo[MAPA.celda(s.x, s.y)] < CAMINOS.INF) n++;
  return n > reg.vivos / 2;
}

// Elige el campo de flujo para avanzar: a la plaza si hay camino; si no,
// al siguiente recinto (p. ej. de fuera al patio entre murallas). null = no hay camino.
function flujoDeAvance(reg, bando) {
  const plaza = campoPlaza(bando);
  if (puedeLlegar(reg, plaza)) { reg.flujoEsPlaza = true; return plaza; }
  reg.flujoEsPlaza = false;
  const z = zonaDeRegimiento(reg);
  if (z < MAPA.anillos.length) {
    const sig = campoZona(z + 1, bando);
    if (puedeLlegar(reg, sig)) return sig;
  }
  return null;
}

function dentroDeMurallas(x, y) { return MAPA.dentroDelCastillo(x, y); }

// ---------- IA enemiga ----------

function actualizarIAEnemiga() {
  if (J.fase !== 'batalla') return;
  const L0 = CONFIG.combate;
  const enemigos = J.regimientos.filter(r => r.bando === 'enemigo' && !r.huyendo);

  // Sin tropas de asalto (escalas, asalto, arietes) o con el ejército diezmado, se retiran todos
  const asaltantes = enemigos.some(r => ['escala', 'asalto', 'ariete'].includes(r.rol));
  const quedan = enemigos.reduce((n, r) => n + r.vivos, 0);
  if (enemigos.length && (!asaltantes || quedan < J.enemigosIniciales * L0.moralEjercito)) {
    for (const r of enemigos) { r.huyendo = true; r.soldados.forEach(s => { s.tarea = null; }); }
    UI.mensaje('🏳️ ¡El ejército enemigo se retira!', 3000);
    return;
  }

  for (const reg of enemigos) {
    // Moral: huye si ha perdido demasiados soldados (dentro del castillo aguanta más)
    const c = reg.centro();
    const limite = dentroDeMurallas(c.x, c.y) ? L0.moralHuidaDentro : L0.moralHuida;
    if (reg.vivos / reg.inicial < limite && reg.datos.especial !== 'ariete') {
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
          const dist = MAPA.limites.mitad + reg.datos.alcance * 0.75;
          ordenarMover(reg, MAPA.centro.x + L.nx * dist - L.ny * reg.desplazamiento * 0.6,
            MAPA.centro.y + L.ny * dist + L.nx * reg.desplazamiento * 0.6, reg.ang);
        }
        break;
      case 'asalto': reg.flujo = flujoDeAvance(reg, 'enemigo'); break;
      case 'jinetes': iaJinetes(reg); break;
    }
  }
}

function iaEscala(reg, L) {
  // ¿Qué muralla toca asaltar? La del recinto en el que está la mayoría
  const z = zonaDeRegimiento(reg);
  const anillo = Math.min(z, MAPA.anillos.length - 1);

  // Espera pegado a esa muralla, frente a su zona
  if (reg.etapa !== anillo) {
    reg.etapa = anillo;
    const d = MAPA.anillos[anillo].mitad + 3;
    ordenarMover(reg, MAPA.centro.x + L.nx * d - L.ny * reg.desplazamiento * 0.6,
      MAPA.centro.y + L.ny * d + L.nx * reg.desplazamiento * 0.6, reg.ang);
  }

  // Mantener tantas escalas apoyadas en esa muralla como tenga el regimiento
  if (z < MAPA.anillos.length) {
    const propias = MAPA.escalas.filter(e => e.regimiento === reg && e.anillo === anillo).length;
    const enCamino = reg.soldados.filter(s => s.tarea).length;
    if (propias + enCamino < reg.escalas && J.tiempo >= reg.proximaEscala) {
      const punto = elegirPuntoEscala(reg, anillo);
      const libres = reg.soldados.filter(s => !s.tarea && s.nivel === 0 && !s.subiendo && MAPA.zonaEn(s.x, s.y) === z);
      if (punto && libres.length) {
        const cb = MAPA.centroDe(punto.base);
        libres.sort((a, b) => Math.hypot(a.x - cb.x, a.y - cb.y) - Math.hypot(b.x - cb.x, b.y - cb.y));
        libres[0].tarea = { tipo: 'escala', base: punto.base, cima: punto.cima, anillo, progreso: 0 };
        reg.proximaEscala = J.tiempo + 0.8;
      }
    }
  }
  // Con escalas puestas (o una brecha), los demás suben y avanzan
  reg.flujo = flujoDeAvance(reg, 'enemigo');
}

function elegirPuntoEscala(reg, anillo) {
  const ocupadas = new Set();
  for (const e of MAPA.escalas) ocupadas.add(e.base);
  for (const r of J.regimientos) for (const s of r.soldados) if (s.tarea) ocupadas.add(s.tarea.base);
  const c = reg.centro();
  const candidatos = MAPA.puntosDeEscala(reg.lado, anillo).filter(p => {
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
    const d = Math.hypot(rc.x - c.x, rc.y - c.y);
    if (!dentroDeMurallas(rc.x, rc.y) && d < mejorD) { mejor = r; mejorD = d; }
  }
  if (mejor) {
    if (reg.objetivoReg !== mejor) ordenarAtacar(reg, mejor);
    reg.flujo = null;
    return;
  }
  if (reg.orden.tipo === 'atacar') { reg.orden = { tipo: 'mantener' }; reg.objetivoReg = null; }
  // Si alguna puerta ha caído, cargan hacia dentro
  reg.flujo = flujoDeAvance(reg, 'jinete');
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
      // Dentro del castillo no salen a por enemigos de fuera: solo reaccionan a los que han entrado
      const dentro = MAPA.dentroDelCastillo(c.x, c.y);
      let mejor = null, mejorD = aggro;
      for (const r of J.regimientos) {
        if (r.bando !== 'enemigo' || !r.vivos || r.huyendo) continue;
        for (const s of r.soldados) {
          if (s.nivel !== 0 || s.subiendo) continue;
          if (dentro && !MAPA.dentroDelCastillo(s.x, s.y)) continue;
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
