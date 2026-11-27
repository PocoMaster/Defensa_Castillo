// =====================================================================
//  UI.JS — Interfaz en HTML: barra superior, panel inferior y pantallas.
//  (Los botones son HTML normal por encima del lienzo del juego.)
// =====================================================================

const UI = {
  claveDelPanel: '',
  temporizadorMensaje: null,

  init() {
    this.el = {
      vida: document.getElementById('vida-castillo'),
      textoVida: document.getElementById('texto-vida'),
      oro: document.getElementById('oro'),
      oleada: document.getElementById('oleada'),
      pausa: document.getElementById('btn-pausa'),
      velocidad: document.getElementById('btn-velocidad'),
      panel: document.getElementById('panel-inferior'),
      mensaje: document.getElementById('mensaje'),
      pantalla: document.getElementById('pantalla'),
    };
    this.el.pausa.addEventListener('click', () => alternarPausa());
    this.el.velocidad.addEventListener('click', () => cambiarVelocidad());
    this.pantallaInicio();
  },

  // Se llama en cada fotograma; solo reconstruye el panel cuando cambia algo importante
  actualizar() {
    const c = J.castillo;
    this.el.vida.style.width = (100 * c.vida / c.vidaMax) + '%';
    this.el.vida.style.background = c.vida / c.vidaMax > 0.5 ? '#5ad15a' : c.vida / c.vidaMax > 0.25 ? '#f0c23b' : '#e5533d';
    this.el.textoVida.textContent = Math.ceil(c.vida);
    this.el.oro.textContent = J.oro;
    this.el.oleada.textContent = `${Math.min(J.oleada + 1, CONFIG.oleadas.length)} / ${CONFIG.oleadas.length}`;
    this.el.pausa.textContent = J.pausa ? '▶' : '⏸';
    this.el.velocidad.textContent = 'x' + J.velocidad;

    const nSel = seleccionadas().length;
    const clave = [J.fase, J.oleada, nSel, J.colocando, J.almenaras.map(a => a.encendida ? 1 : 0).join('')].join('|');
    if (clave !== this.claveDelPanel) {
      this.claveDelPanel = clave;
      this.construirPanel();
    }
    this.actualizarPanel();
  },

  construirPanel() {
    const p = this.el.panel;
    const nSel = seleccionadas().length;

    if (J.fase === 'preparacion') {
      const tienda = Object.entries(CONFIG.unidades).map(([tipo, d]) => `
        <button class="carta ${J.colocando === tipo ? 'activa' : ''}" data-comprar="${tipo}" data-coste="${d.coste}"
          title="${d.descripcion}\nVida ${d.vida} · Daño ${d.daño} · Alcance ${d.alcance}">
          <span class="icono-grande">${d.icono}</span>
          <span class="nombre">${d.nombre}</span>
          <span class="coste">${d.coste} 💰</span>
        </button>`).join('');

      const almenaras = J.almenaras.map((a, i) => {
        if (!almenaraDisponible(a)) return '';
        const tropas = a.cfg.refuerzos.map(r => `${r.cantidad}× ${CONFIG.unidades[r.tipo].icono}`).join(' ');
        return `<button class="almenara ${a.encendida ? 'encendida' : ''}" data-almenara="${i}" data-coste="${a.encendida ? 0 : a.cfg.coste}">
          <span>${a.encendida ? '🔥' : '🪵'} ${a.cfg.nombre}</span>
          <small>${tropas} · llegan a los ${a.cfg.retraso}s · ${a.cfg.coste} 💰</small>
        </button>`;
      }).join('');

      p.innerHTML = `
        <div class="seccion"><h3>Tropas</h3><div class="fila">${tienda}</div></div>
        <div class="seccion"><h3>Almenaras (refuerzos)</h3><div class="columna">${almenaras}</div></div>
        <div class="seccion"><h3>Próxima oleada</h3><div class="previa">${this.textoPrevia()}</div></div>
        <div class="seccion acciones">
          ${nSel ? `<div class="seleccion">${nSel} seleccionada${nSel > 1 ? 's' : ''}
            <button data-accion="vender">Vender</button><button data-accion="deseleccionar">✖</button></div>` : ''}
          <button class="boton-grande" data-accion="comenzar">⚔️ ¡Comenzar oleada!</button>
        </div>`;
    } else if (J.fase === 'combate') {
      p.innerHTML = `
        <div class="seccion"><h3>⚔️ Oleada ${J.oleada + 1} en curso</h3><div id="info-combate" class="previa"></div></div>
        <div class="seccion"><h3>Refuerzos</h3><div id="info-refuerzos" class="previa"></div></div>
        <div class="seccion acciones">
          ${nSel ? `<div class="seleccion">${nSel} seleccionada${nSel > 1 ? 's' : ''}
            <button data-accion="deseleccionar">✖</button></div>` : ''}
          <div class="ayuda">Selecciona tropas (clic o arrastrar) y haz clic en el suelo para moverlas.
            <button data-accion="todas">Seleccionar todas (Q)</button></div>
        </div>`;
    } else {
      p.innerHTML = '';
    }

    // Conectar los botones recién creados
    p.querySelectorAll('[data-comprar]').forEach(b => b.addEventListener('click', () => {
      const tipo = b.dataset.comprar;
      J.colocando = J.colocando === tipo ? null : tipo;
      deseleccionarTodo();
    }));
    p.querySelectorAll('[data-almenara]').forEach(b => b.addEventListener('click', () => alternarAlmenara(+b.dataset.almenara)));
    p.querySelectorAll('[data-accion]').forEach(b => b.addEventListener('click', () => {
      const accion = b.dataset.accion;
      if (accion === 'comenzar') comenzarOleada();
      if (accion === 'vender') venderSeleccion();
      if (accion === 'deseleccionar') deseleccionarTodo();
      if (accion === 'todas') seleccionarTodas();
    }));
  },

  // Cosas que cambian cada fotograma sin reconstruir el panel
  actualizarPanel() {
    this.el.panel.querySelectorAll('[data-coste]').forEach(b => {
      b.classList.toggle('sin-oro', J.oro < +b.dataset.coste);
    });
    const info = document.getElementById('info-combate');
    if (info) {
      const vivos = J.unidades.filter(u => u.bando === 'enemigo').length;
      info.innerHTML = `Enemigos en el campo: <b>${vivos}</b><br>Por llegar: <b>${J.cola.length}</b>`;
    }
    const ref = document.getElementById('info-refuerzos');
    if (ref) {
      ref.innerHTML = J.refuerzosPendientes.length
        ? J.refuerzosPendientes.map(r => `🔥 ${r.cfg.nombre}: ${Math.ceil(r.t - J.tiempo)}s`).join('<br>')
        : '<span class="tenue">Sin refuerzos pendientes</span>';
    }
  },

  textoPrevia() {
    const oleada = CONFIG.oleadas[J.oleada];
    if (!oleada) return '';
    const porEntrada = {};
    for (const g of oleada.grupos) {
      const nombre = CONFIG.entradas[g.entrada].nombre;
      porEntrada[nombre] = porEntrada[nombre] || {};
      porEntrada[nombre][g.tipo] = (porEntrada[nombre][g.tipo] || 0) + g.cantidad;
    }
    return Object.entries(porEntrada).map(([entrada, tipos]) =>
      `<div><b>${entrada}:</b> ${Object.entries(tipos).map(([t, n]) =>
        `<span title="${CONFIG.enemigos[t].nombre}">${n}× ${CONFIG.enemigos[t].icono}</span>`).join(' ')}</div>`
    ).join('');
  },

  mensaje(texto, ms = 1800) {
    const m = this.el.mensaje;
    m.textContent = texto;
    m.classList.add('visible');
    clearTimeout(this.temporizadorMensaje);
    this.temporizadorMensaje = setTimeout(() => m.classList.remove('visible'), ms);
  },

  mostrarPantalla(html) {
    this.el.pantalla.innerHTML = `<div class="tarjeta">${html}</div>`;
    this.el.pantalla.classList.add('visible');
  },

  ocultarPantalla() {
    this.el.pantalla.classList.remove('visible');
  },

  pantallaInicio() {
    this.mostrarPantalla(`
      <h1>🏰 Defensa del Castillo</h1>
      <p>El enemigo marcha sobre tus murallas. ¡Resiste ${CONFIG.oleadas.length} oleadas!</p>
      <ul>
        <li><b>Preparación:</b> compra tropas y colócalas en la zona clara junto al castillo.
          Haz clic en tus tropas y luego en el suelo para recolocarlas.</li>
        <li><b>Almenaras:</b> enciéndelas para pedir refuerzos. Llegan durante la oleada, pero tardan.</li>
        <li><b>Oleada:</b> selecciona tropas (clic o arrastrando un recuadro) y haz clic en el suelo
          (o clic derecho) para moverlas en tiempo real.</li>
        <li><b>Teclas:</b> Espacio = pausa · Q = seleccionar todas · Esc = cancelar · Supr = vender</li>
      </ul>
      <button class="boton-grande" id="btn-jugar">¡A las murallas!</button>`);
    document.getElementById('btn-jugar').addEventListener('click', () => this.ocultarPantalla());
  },

  pantallaFinal(victoria) {
    this.mostrarPantalla(victoria
      ? `<h1>🎉 ¡Victoria!</h1><p>El castillo ha resistido las ${CONFIG.oleadas.length} oleadas.
         Vida restante: <b>${Math.ceil(J.castillo.vida)}</b></p>
         <button class="boton-grande" id="btn-reiniciar">Jugar otra vez</button>`
      : `<h1>💀 El castillo ha caído</h1><p>Aguantaste hasta la oleada <b>${J.oleada + 1}</b>.</p>
         <button class="boton-grande" id="btn-reiniciar">Intentarlo de nuevo</button>`);
    document.getElementById('btn-reiniciar').addEventListener('click', () => {
      nuevaPartida();
      this.claveDelPanel = '';
      this.ocultarPantalla();
    });
  },
};

function alternarPausa() {
  J.pausa = !J.pausa;
}

function cambiarVelocidad() {
  J.velocidad = J.velocidad >= 3 ? 1 : J.velocidad + 1;
}
