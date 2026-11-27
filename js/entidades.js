// =====================================================================
//  ENTIDADES.JS — Las "clases" del juego: Unidad y Proyectil.
//  (Igual que una class de Python: constructor = __init__, this = self)
// =====================================================================

let siguienteId = 1;

class Unidad {
  constructor(tipo, bando, x, y, opciones = {}) {
    this.id = siguienteId++;
    this.tipo = tipo;                 // 'soldado', 'bandido', ...
    this.bando = bando;               // 'aliado' o 'enemigo'
    this.datos = bando === 'enemigo' ? CONFIG.enemigos[tipo] : CONFIG.unidades[tipo];
    this.vidaMax = this.datos.vida;
    this.vida = this.vidaMax;
    this.x = x;
    this.y = y;

    this.guardia = { x, y };          // punto que defiende (solo aliados)
    this.forzado = false;             // true = obedece la orden de moverse e ignora enemigos hasta llegar
    this.objetivo = null;             // a quién está atacando
    this.buscar = 0;                  // temporizador para buscar nuevo objetivo
    this.enfriamiento = Math.random() * 0.5;

    this.temporal = !!opciones.temporal;  // refuerzos de almenara: se van al acabar la oleada
    this.compradaAhora = false;           // comprada en esta preparación (se reembolsa entera)
    this.seleccionada = false;

    // Solo visual
    this.animAtaque = 0;
    this.golpeado = 0;
    this.moviendose = false;
    this.mira = bando === 'enemigo' ? -1 : 1;   // 1 = mira a la derecha, -1 = izquierda
    this.fase = Math.random() * 6;              // para que no anden todos sincronizados
  }

  get viva() { return this.vida > 0; }
  get radio() { return 0.28 * (this.datos.tamaño || 1) * (this.datos.montado ? 1.3 : 1); }
}

class Proyectil {
  constructor(x, y, objetivo, daño, atacante, tipo, alturaInicial) {
    this.x = x;
    this.y = y;
    this.objetivo = objetivo;     // una Unidad o el texto 'castillo'
    this.daño = daño;
    this.atacante = atacante;
    this.tipo = tipo;
    this.velocidad = 9;
    this.alturaInicial = alturaInicial;
    this.ultimoDestino = this.destino();
    this.total = Math.max(0.5, distancia(this, this.ultimoDestino));
    this.progreso = 0;
    this.vivo = true;
    this.anterior = null;
  }

  destino() {
    if (this.objetivo === 'castillo') return { x: J.castillo.x, y: J.castillo.y };
    if (this.objetivo.viva) return { x: this.objetivo.x, y: this.objetivo.y };
    return this.ultimoDestino;   // si el objetivo murió, sigue hacia donde estaba
  }

  // Altura en píxeles sobre el suelo (hace una parábola)
  altura() {
    const p = this.progreso;
    return this.alturaInicial * (1 - p) + 12 * p + Math.sin(p * Math.PI) * this.total * 6;
  }

  actualizar(dt) {
    const d = this.destino();
    this.ultimoDestino = d;
    const dist = distancia(this, d);
    const paso = this.velocidad * dt;
    if (dist <= paso) {
      this.vivo = false;
      if (this.objetivo === 'castillo' || this.objetivo.viva) hacerDaño(this.objetivo, this.daño, this.atacante);
      return;
    }
    this.x += (d.x - this.x) / dist * paso;
    this.y += (d.y - this.y) / dist * paso;
    this.progreso = limitar(1 - dist / this.total, 0, 1);
  }
}
