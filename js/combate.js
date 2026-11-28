// =====================================================================
//  COMBATE.JS — Lo que hace cada soldado en cada instante: moverse,
//  pelear, disparar, subir escalas, derribarlas, golpear puertas...
// =====================================================================

// ---------- Movimiento ----------

// ¿Puede pasar directamente de la casilla a a la b? (para el movimiento libre)
function pasoPermitido(a, b, bando) {
  if (a === b) return true;
  if (a < 0 || b < 0) return false;
  const W = MAPA.W;
  const dx = (b % W) - (a % W), dy = Math.floor(b / W) - Math.floor(a / W);
  if (Math.abs(dx) > 1 || Math.abs(dy) > 1) return false;
  if (!MAPA.pasable(a, b, bando)) return false;
  if (dx && dy) return MAPA.pasable(a, a + dx, bando) && MAPA.pasable(a, a + dy * W, bando);
  return true;
}

function bandoDeCamino(s) {
  return s.bando === 'aliado' ? 'aliado' : 'enemigo';
}

// Desplaza al soldado respetando muros y alturas (si choca, se desliza)
function intentarPaso(s, mx, my) {
  const bando = bandoDeCamino(s);
  const a = MAPA.celda(s.x, s.y);
  if (pasoPermitido(a, MAPA.celda(s.x + mx, s.y + my), bando)) { s.x += mx; s.y += my; return; }
  if (pasoPermitido(a, MAPA.celda(s.x + mx, s.y), bando)) s.x += mx;
  else if (pasoPermitido(a, MAPA.celda(s.x, s.y + my), bando)) s.y += my;
}

function girarHacia(s, ang, dt) {
  s.ang += difAngulo(s.ang, ang) * Math.min(1, dt * 10);
}

// Mueve en línea recta hacia (tx, ty). Devuelve true al llegar.
function moverHacia(s, tx, ty, dt, parar = 0) {
  const dx = tx - s.x, dy = ty - s.y;
  const d = Math.hypot(dx, dy);
  if (d <= parar + 0.04) { s.moviendose = false; return true; }
  let v = s.datos.velocidad;
  const i = MAPA.celda(s.x, s.y);
  if (i >= 0 && MAPA.tipo[i] === T.BOSQUE) v *= 0.6;
  if (s.reg.huyendo) v *= 1.15;
  const paso = Math.min(d - parar, v * dt);
  intentarPaso(s, dx / d * paso, dy / d * paso);
  girarHacia(s, Math.atan2(dy, dx), dt);
  s.moviendose = true;
  s.recorrido += paso;
  return false;
}

// Sigue un campo de flujo. Devuelve false si ya está en el destino o no hay camino.
function seguirCampo(s, campo, dt) {
  const i = MAPA.celda(s.x, s.y);
  const sig = CAMINOS.siguiente(campo, i, bandoDeCamino(s) === 'enemigo' && s.datos.montado ? 'jinete' : bandoDeCamino(s));
  if (!sig) return false;
  if (sig.escala) {
    // Toca subir por una escala: espera turno al pie
    const e = sig.escala;
    const base = MAPA.centroDe(e.base);
    if (moverHacia(s, base.x, base.y, dt, 0.25) && e.ocupadaHasta <= J.tiempo) {
      e.ocupadaHasta = J.tiempo + CONFIG.combate.tiempoSubir;
      s.subiendo = { escala: e, t: 0 };
    }
    return true;
  }
  const c = MAPA.centroDe(sig.celda);
  moverHacia(s, c.x, c.y, dt);
  return true;
}

function irAHueco(s, dt) {
  const h = s.hueco;
  const d = Math.hypot(h.x - s.x, h.y - s.y);
  if (d < 0.08) {
    s.moviendose = false;
    girarHacia(s, s.reg.ang, dt);
    return true;
  }
  const ci = MAPA.celda(s.x, s.y), ch = MAPA.celda(h.x, h.y);
  const mismoNivel = MAPA.nivelEn(h.x, h.y) === s.nivel;
  if (ci === ch || (d < 1.6 && mismoNivel) || !s.campo || !seguirCampo(s, s.campo, dt)) {
    moverHacia(s, h.x, h.y, dt);
  }
  return false;
}

// ---------- Daño ----------

function hacerDaño(obj, cantidad, atacante, aDistancia) {
  if (!obj.viva) return;
  const d = obj.datos;
  const bonus = atacante?.datos?.bonusContra?.[obj.reg.tipo] || 1;
  const armadura = aDistancia ? (d.armaduraDistancia ?? d.armadura) : d.armadura;
  const cobertura = aDistancia && obj.nivel === 1 ? CONFIG.combate.coberturaMuro : 1;
  obj.vida -= cantidad * bonus * (1 - armadura) * cobertura * aleatorioEntre(0.8, 1.2);
  obj.golpeado = 0.12;
  if (obj.vida <= 0) {
    obj.vida = 0;
    J.cadaveres.push({ x: obj.x, y: obj.y, ang: obj.ang, bando: obj.bando, refuerzo: obj.reg.refuerzo, montado: !!d.montado, ariete: d.especial === 'ariete' });
    if (J.cadaveres.length > 900) J.cadaveres.shift();
    if (obj.bando === 'enemigo') J.bajasEnemigas++;
    else J.bajasPropias++;
  }
}

function golpear(s, obj) {
  girarHacia(s, Math.atan2(obj.y - s.y, obj.x - s.x), 0.2);
  if (s.enfriamiento > 0) return;
  const d = s.datos;
  s.enfriamiento = d.cadencia * aleatorioEntre(0.85, 1.15);
  s.anim = 0.2;
  let mult = 1;
  if (d.carga && s.recorrido > 4) mult = d.carga;
  s.recorrido = 0;
  hacerDaño(obj, d.distancia ? (d.ataqueCerca || d.ataque * 0.5) : d.ataque * mult, s, false);
}

function disparar(s, obj) {
  girarHacia(s, Math.atan2(obj.y - s.y, obj.x - s.x), 0.3);
  if (s.enfriamiento > 0) return;
  const d = s.datos;
  s.enfriamiento = d.cadencia * aleatorioEntre(0.85, 1.25);
  s.anim = 0.25;
  const precision = d.precision + (s.nivel === 1 ? 0.1 : 0);
  const acierto = Math.random() < precision;
  const dist = Math.hypot(obj.x - s.x, obj.y - s.y);
  // Si falla, la flecha cae cerca
  const tx = obj.x + (acierto ? 0 : aleatorioEntre(-1.5, 1.5));
  const ty = obj.y + (acierto ? 0 : aleatorioEntre(-1.5, 1.5));
  J.proyectiles.push({
    x0: s.x, y0: s.y, tx, ty, t: 0, dur: Math.max(0.25, dist / 20),
    obj, acierto, daño: d.ataque, atacante: s, virote: d.arma === 'ballesta',
  });
}

function actualizarProyectiles(dt) {
  for (const p of J.proyectiles) {
    p.t += dt;
    if (p.t >= p.dur) {
      p.fin = true;
      if (p.acierto && p.obj.viva) hacerDaño(p.obj, p.daño, p.atacante, true);
      else J.flechasClavadas.push({ x: p.tx, y: p.ty, ang: Math.atan2(p.ty - p.y0, p.tx - p.x0) });
    }
  }
  J.proyectiles = J.proyectiles.filter(p => !p.fin);
  if (J.flechasClavadas.length > 400) J.flechasClavadas.splice(0, J.flechasClavadas.length - 400);
}

// ---------- Comportamiento de cada soldado ----------

function esEnemigoDe(s) {
  return o => o.bando !== s.bando && o.viva && !o.subiendo && o.nivel === s.nivel;
}

function actualizarSoldado(s, dt) {
  s.enfriamiento -= dt;
  s.golpeado -= dt;
  s.anim -= dt;
  s.buscar -= dt;
  const reg = s.reg, d = s.datos;

  // Subiendo por una escala
  if (s.subiendo) {
    const e = s.subiendo.escala;
    s.subiendo.t += dt;
    if (!e.colocada) {             // ¡la han tirado abajo!
      s.subiendo = null;
      hacerDaño(s, 15, null, false);
      return;
    }
    const base = MAPA.centroDe(e.base), cima = MAPA.centroDe(e.cima);
    const k = Math.min(1, s.subiendo.t / CONFIG.combate.tiempoSubir);
    s.x = base.x + (cima.x - base.x) * k;
    s.y = base.y + (cima.y - base.y) * k;
    if (k >= 1) { s.subiendo = null; s.nivel = 1; }
    return;
  }

  if (reg.huyendo) {
    const L = LADOS[reg.lado] || { nx: 1, ny: 0 };
    moverHacia(s, s.x + L.nx * 5, s.y + L.ny * 5, dt);
    return;
  }

  if (d.especial === 'ariete') { actualizarAriete(s, dt); return; }

  // Lleva una escala: va a apoyarla en la muralla
  if (s.tarea && s.tarea.tipo === 'escala') {
    const t = s.tarea;
    const base = MAPA.centroDe(t.base);
    const llegado = Math.hypot(base.x - s.x, base.y - s.y) < 0.6;
    if (!llegado) {
      if (!seguirCampo(s, CAMINOS.campo([t.base], 'enemigo'), dt)) moverHacia(s, base.x, base.y, dt);
    } else {
      s.moviendose = false;
      t.progreso = (t.progreso || 0) + dt;
      if (t.progreso >= CONFIG.combate.tiempoColocarEscala) {
        MAPA.colocarEscala(t.base, t.cima, reg);
        s.tarea = null;
      }
    }
    // Aun así se defiende si le atacan de cerca
    const cerca = REJILLA.masCercano(s.x, s.y, 0.9, esEnemigoDe(s));
    if (cerca) golpear(s, cerca);
    return;
  }

  const enMarcha = reg.orden.tipo === 'mover' && !reg.flujo && Math.hypot(s.hueco.x - s.x, s.hueco.y - s.y) > 1;
  const atacando = reg.orden.tipo === 'atacar' && reg.objetivoReg && reg.objetivoReg.vivos > 0;
  const enFlujo = reg.flujo && !enMarcha;

  // ---- Tiradores ----
  if (d.distancia) {
    const cerca = REJILLA.masCercano(s.x, s.y, 0.9, esEnemigoDe(s));
    if (cerca) { golpear(s, cerca); s.moviendose = false; return; }
    if (!enMarcha) {
      if (!s.objetivo || !s.objetivo.viva || s.buscar <= 0) {
        s.buscar = 0.5;
        const alcance = d.alcance * (s.nivel === 1 ? CONFIG.combate.bonusAlcanceMuro : 1);
        // Prefiere al regimiento que se le ha ordenado atacar
        let obj = null;
        if (atacando) obj = REJILLA.masCercano(s.x, s.y, alcance, o => o.reg === reg.objetivoReg && o.viva);
        s.objetivo = obj || REJILLA.masCercano(s.x, s.y, alcance, o => o.bando !== s.bando && o.viva);
      }
      if (s.objetivo && s.objetivo.viva) {
        const alcance = d.alcance * (s.nivel === 1 ? CONFIG.combate.bonusAlcanceMuro : 1);
        if (Math.hypot(s.objetivo.x - s.x, s.objetivo.y - s.y) <= alcance) {
          s.moviendose = false;
          disparar(s, s.objetivo);
          return;
        }
      }
      if (atacando && !s.objetivo) {   // acercarse hasta tener a tiro al objetivo
        const c = reg.objetivoReg.centro();
        if (!seguirCampo(s, CAMINOS.campo([MAPA.celda(c.x, c.y)], bandoDeCamino(s)), dt)) moverHacia(s, c.x, c.y, dt);
        return;
      }
    }
    if (enFlujo && seguirCampo(s, reg.flujo, dt)) return;
    irAHueco(s, dt);
    return;
  }

  // ---- Cuerpo a cuerpo ----
  const radio = enMarcha ? 0.9 : atacando ? 5 : CONFIG.combate.radioReaccion;
  let obj = s.objetivo;
  if (!obj || !obj.viva || obj.subiendo || obj.nivel !== s.nivel || s.buscar <= 0) {
    s.buscar = 0.3;
    obj = null;
    if (atacando) obj = REJILLA.masCercano(s.x, s.y, radio, o => o.reg === reg.objetivoReg && esEnemigoDe(s)(o));
    // Con orden de ataque va a por su objetivo y solo se para si alguien le corta el paso
    if (!obj) obj = REJILLA.masCercano(s.x, s.y, atacando ? 0.9 : radio, esEnemigoDe(s));
    s.objetivo = obj;
  }
  // Correa: si defiende un puesto, no se aleja demasiado de él
  if (obj && !atacando && !enFlujo && Math.hypot(s.hueco.x - s.x, s.hueco.y - s.y) > CONFIG.combate.radioReaccion + 1.5) {
    obj = s.objetivo = null;
  }

  if (obj) {
    const alcance = d.alcance + d.radio + obj.datos.radio;
    if (Math.hypot(obj.x - s.x, obj.y - s.y) <= alcance) { s.moviendose = false; golpear(s, obj); }
    else moverHacia(s, obj.x, obj.y, dt, alcance - 0.1);
    return;
  }

  if (atacando) {
    const c = reg.objetivoReg.centro();
    const campo = CAMINOS.campo([MAPA.celda(c.x, c.y)], s.bando === 'aliado' ? 'aliado' : (d.montado ? 'jinete' : 'enemigo'));
    if (!seguirCampo(s, campo, dt)) moverHacia(s, c.x, c.y, dt);
    return;
  }

  if (enFlujo) {
    // Enemigos que llegan al torreón: lo atacan
    const i = MAPA.celda(s.x, s.y);
    if (reg.flujo[i] === 0 && s.bando === 'enemigo') {
      s.moviendose = false;
      atacarTorreon(s);
      return;
    }
    if (seguirCampo(s, reg.flujo, dt)) return;
  }
  irAHueco(s, dt);
}

function atacarTorreon(s) {
  const t = MAPA.torreon;
  girarHacia(s, Math.atan2(t.y - s.y, t.x - s.x), 0.3);
  if (s.enfriamiento > 0) return;
  s.enfriamiento = s.datos.cadencia;
  s.anim = 0.2;
  t.vida = Math.max(0, t.vida - s.datos.ataque);
  t.golpeado = 0.15;
}

function actualizarAriete(s, dt) {
  const p = MAPA.puertas.find(x => x.lado === s.reg.lado);
  if (!p || p.rota) { s.reg.huyendo = true; return; }   // misión cumplida: se retira
  if (J.faseRonda !== 'asalto') { irAHueco(s, dt); return; }
  const d = Math.hypot(p.exterior.x - s.x, p.exterior.y - s.y);
  if (d > 1.0) {
    if (!seguirCampo(s, CAMINOS.campo([MAPA.celda(p.exterior.x, p.exterior.y)], 'enemigo'), dt)) {
      moverHacia(s, p.exterior.x, p.exterior.y, dt);
    }
    return;
  }
  s.moviendose = false;
  girarHacia(s, Math.atan2(p.interior.y - s.y, p.interior.x - s.x), 0.3);
  if (s.enfriamiento > 0) return;
  s.enfriamiento = s.datos.cadencia;
  s.anim = 0.4;
  p.vida -= s.datos.ataque;
  p.golpeado = 0.2;
  if (p.vida <= 0) {
    MAPA.romperPuerta(p);
    UI.mensaje(`¡La puerta ${LADOS[p.lado].nombre.toLowerCase()} ha caído!`, 2500);
  }
}

// Los defensores tiran abajo las escalas que nadie está usando
function actualizarEscalas(dt) {
  for (const e of [...MAPA.escalas]) {
    if (e.ocupadaHasta > J.tiempo) { e.derribo = 0; continue; }
    const cima = MAPA.centroDe(e.cima);
    let defensor = false, atacante = false;
    REJILLA.cerca(cima.x, cima.y, 1.3, o => {
      if (!o.viva || o.nivel !== 1) return;
      const d = Math.hypot(o.x - cima.x, o.y - cima.y);
      if (o.bando === 'aliado' && !o.datos.distancia && d < 1.3) defensor = true;
      if (o.bando === 'enemigo' && d < 0.8) atacante = true;
    });
    if (defensor && !atacante) {
      e.derribo += dt;
      if (e.derribo >= CONFIG.combate.tiempoDerribarEscala) {
        MAPA.quitarEscala(e);
        if (e.regimiento) e.regimiento.proximaEscala = J.tiempo + CONFIG.combate.recargaEscala;
      }
    } else {
      e.derribo = Math.max(0, e.derribo - dt);
    }
  }
}

// Empuja a los soldados que se solapan para que no se amontonen
function separarSoldados(todos) {
  for (const a of todos) {
    if (a.subiendo) continue;
    const ra = a.datos.radio;
    REJILLA.cerca(a.x, a.y, ra + 1.2, b => {
      if (b === a || b.subiendo || b.nivel !== a.nivel) return;
      // Regimientos amigos se atraviesan al marchar (como en Total War), así no se atascan
      if (a.bando === b.bando && a.reg !== b.reg && (a.moviendose || b.moviendose)) return;
      const dx = a.x - b.x, dy = a.y - b.y;
      const minimo = ra + b.datos.radio;
      const d2 = dx * dx + dy * dy;
      if (d2 >= minimo * minimo || d2 < 1e-6) return;
      const d = Math.sqrt(d2);
      // El que está quieto en su puesto empuja menos (las formaciones aguantan)
      const peso = a.moviendose ? 0.5 : 0.25;
      const empuje = (minimo - d) * peso;
      intentarPaso(a, dx / d * empuje, dy / d * empuje);
    });
  }
}
