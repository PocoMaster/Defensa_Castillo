// =====================================================================
//  UI.JS — Interfaz en HTML: barra superior, tarjetas de regimientos,
//  panel de preparación, mensajes y pantallas.
// =====================================================================

const UI = {
  claveTarjetas: '',
  clavePanel: '',
  temporizadorMensaje: null,

  init() {
    this.el = {
      torreon: document.getElementById('vida-torreon'),
      textoTorreon: document.getElementById('texto-torreon'),
      ronda: document.getElementById('ronda'),
      estado: document.getElementById('estado'),
      puertas: document.getElementById('puertas'),
      pausa: document.getElementById('btn-pausa'),
      velocidad: document.getElementById('btn-velocidad'),
      tarjetas: document.getElementById('tarjetas'),
      panel: document.getElementById('panel-preparacion'),
      mensaje: document.getElementById('mensaje'),
      pantalla: document.getElementById('pantalla'),
      aviso: document.getElementById('aviso-pausa'),
    };
    this.el.pausa.addEventListener('click', () => alternarPausa());
    this.el.velocidad.addEventListener('click', () => cambiarVelocidad());
    this.pantallaInicio();
  },

  actualizar() {
    const t = MAPA.torreon;
    const f = t.vida / t.max;
    this.el.torreon.style.width = (100 * f) + '%';
    this.el.torreon.style.background = f > 0.5 ? '#5ad15a' : f > 0.25 ? '#f0c23b' : '#e5533d';
    this.el.textoTorreon.textContent = Math.ceil(t.vida);
    this.el.ronda.textContent = `${Math.min(J.ronda + 1, CONFIG.rondas.length)} / ${CONFIG.rondas.length}`;
    this.el.puertas.innerHTML = MAPA.puertas.map(p =>
      `<span title="Puerta ${LADOS[p.lado].nombre}" class="${p.rota ? 'rota' : p.vida < p.max ? 'dañada' : ''}">${LADOS[p.lado].nombre[0]}</span>`).join('');
    this.el.pausa.textContent = J.pausa ? '▶' : '⏸';
    this.el.velocidad.textContent = 'x' + J.velocidad;
    this.el.aviso.classList.toggle('visible', J.pausa && (J.fase === 'ronda' || J.fase === 'preparacion'));

    let estado = '';
    if (J.fase === 'preparacion') estado = 'Preparación';
    else if (J.faseRonda === 'formando') estado = `Asalto en ${Math.ceil(CONFIG.esperaAntesDelAsalto - (J.tiempo - J.inicioRonda))} s`;
    else if (J.faseRonda === 'asalto') estado = `¡Asalto! · ${J.regimientos.filter(r => r.bando === 'enemigo' && !r.huyendo).length} regimientos enemigos`;
    for (const r of J.refuerzos) estado += ` · 🔥 refuerzos en ${Math.ceil(r.t - J.tiempo)} s`;
    this.el.estado.textContent = estado;

    this.actualizarTarjetas();
    this.actualizarPanel();
  },

  // ---------- Tarjetas de regimientos (abajo, como en Total War) ----------
  actualizarTarjetas() {
    const propios = J.regimientos.filter(r => r.bando === 'aliado');
    const clave = propios.map(r => `${r.id}:${r.vivos}:${r.seleccionado ? 1 : 0}`).join('|');
    if (clave === this.claveTarjetas) return;
    this.claveTarjetas = clave;
    this.el.tarjetas.innerHTML = propios.map((r, k) => {
      const f = r.vivos / r.maximo;
      return `<button class="tarjeta-reg ${r.seleccionado ? 'activa' : ''} ${r.refuerzo ? 'refuerzo' : ''}" data-reg="${r.id}" title="${r.datos.nombre} (tecla ${k + 1})">
        <span class="icono-grande">${r.datos.icono}</span>
        <span class="nombre">${r.datos.nombre}</span>
        <span class="efectivos">${r.vivos}/${r.maximo}</span>
        <span class="barra-mini"><span style="width:${f * 100}%;background:${f > 0.5 ? '#5ad15a' : f > 0.25 ? '#f0c23b' : '#e5533d'}"></span></span>
      </button>`;
    }).join('');
    this.el.tarjetas.querySelectorAll('[data-reg]').forEach(b => {
      b.addEventListener('click', e => {
        const reg = J.regimientos.find(r => r.id === +b.dataset.reg);
        if (!reg) return;
        if (!e.shiftKey && !e.ctrlKey) deseleccionarTodo();
        reg.seleccionado = !(e.shiftKey || e.ctrlKey) || !reg.seleccionado;
      });
      b.addEventListener('dblclick', () => {
        const reg = J.regimientos.find(r => r.id === +b.dataset.reg);
        if (reg) { const c = reg.centro(); CAMARA.x = c.x; CAMARA.y = c.y; }
      });
    });
  },

  // ---------- Panel de preparación ----------
  actualizarPanel() {
    const visible = J.fase === 'preparacion';
    const clave = visible ? `${J.ronda}|${MAPA.campamentos.map(k => (k.encendido ? 1 : 0) + (k.usado ? 2 : 0)).join('')}` : 'oculto';
    if (clave === this.clavePanel) return;
    this.clavePanel = clave;
    if (!visible) { this.el.panel.classList.remove('visible'); return; }

    const ronda = CONFIG.rondas[J.ronda];
    const porLado = {};
    for (const r of ronda.regimientos) {
      porLado[r.lado] = porLado[r.lado] || {};
      const t = CONFIG.tropas[r.tipo];
      const clave = r.rol === 'escala' ? `${t.icono}🪜` : t.icono;
      porLado[r.lado][clave] = (porLado[r.lado][clave] || 0) + 1;
    }
    const exploracion = Object.entries(porLado).map(([lado, tipos]) =>
      `<div><b>${LADOS[lado].nombre}:</b> ${Object.entries(tipos).map(([i, n]) => `${n}× ${i}`).join(' &nbsp;')}</div>`).join('');

    const almenaras = MAPA.campamentos.map((k, n) => `
      <button class="almenara ${k.encendido ? 'encendida' : ''} ${k.usado ? 'usada' : ''}" data-campamento="${n}" ${k.usado ? 'disabled' : ''}>
        <span>${k.usado ? '✔' : k.encendido ? '🔥' : '🪵'} ${k.nombre}</span>
        <small>${k.tropas.map(t => CONFIG.tropas[t].icono).join(' ')} · ${k.usado ? 'ya acudieron' : `llegan a los ${k.retraso} s`}</small>
      </button>`).join('');

    this.el.panel.innerHTML = `
      <h3>Ronda ${J.ronda + 1} de ${CONFIG.rondas.length}</h3>
      <div class="bloque-panel"><h4>👁️ Exploradores</h4>${exploracion}
        <small class="tenue">🪜 = lleva escalas</small></div>
      <div class="bloque-panel"><h4>🔥 Almenaras (${CONFIG.almenaras.porRonda} por ronda)</h4>
        <div class="columna">${almenaras}</div>
        <small class="tenue">También puedes pulsar los campamentos en el mapa.</small></div>
      <button class="boton-grande" id="btn-comenzar">⚔️ ¡Que venga el asalto!</button>`;
    this.el.panel.classList.add('visible');
    this.el.panel.querySelectorAll('[data-campamento]').forEach(b =>
      b.addEventListener('click', () => alternarAlmenara(MAPA.campamentos[+b.dataset.campamento])));
    document.getElementById('btn-comenzar').addEventListener('click', () => comenzarRonda());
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

  ocultarPantalla() { this.el.pantalla.classList.remove('visible'); },

  pantallaInicio() {
    this.mostrarPantalla(`
      <h1>🏰 Defensa del Castillo</h1>
      <p>Una corona rival asedia tu castillo. Resiste ${CONFIG.rondas.length} asaltos.</p>
      <ul>
        <li><b>Clic izquierdo</b> en un regimiento (o en su tarjeta/estandarte) para seleccionarlo. Arrastra para seleccionar varios.</li>
        <li><b>Clic derecho</b> en el suelo para moverlo. <b>Clic derecho en la muralla</b> para guarnecerla. Con tropas seleccionadas, el cursor se vuelve una <b>espada</b> sobre un enemigo: <b>haz clic</b> para lanzarlas al ataque.</li>
        <li><b>Arrastra con el derecho</b> para dibujar la línea de la formación.</li>
        <li>El enemigo trae <b>escalas</b> (tus soldados cuerpo a cuerpo en la muralla las tiran abajo) y <b>arietes</b> contra las puertas.</li>
        <li>Entre rondas, enciende una <b>almenara</b>: sus aliados acudirán, pero tardan más cuanto más lejos están.</li>
        <li><b>Espacio</b> = pausa (puedes dar órdenes en pausa) · <b>WASD</b>/flechas o botón central = mover la cámara · <b>rueda</b> = zoom · <b>1-9</b> = regimientos</li>
      </ul>
      <p class="tenue">Si cae el torreón central, cae el castillo.</p>
      <button class="boton-grande" id="btn-jugar">¡A las murallas!</button>`);
    document.getElementById('btn-jugar').addEventListener('click', () => this.ocultarPantalla());
  },

  pantallaFinal(victoria) {
    this.mostrarPantalla(`
      <h1>${victoria ? '🎉 ¡El castillo resiste!' : '💀 El castillo ha caído'}</h1>
      <p>${victoria ? `Has rechazado los ${CONFIG.rondas.length} asaltos.` : `Resististe hasta la ronda ${J.ronda + 1}.`}</p>
      <p>Enemigos abatidos: <b>${J.bajasEnemigas}</b> · Bajas propias: <b>${J.bajasPropias}</b></p>
      <p>Renombre ganado: <b>${J.renombre}</b> (total: ${renombreTotal()})</p>
      <button class="boton-grande" id="btn-reiniciar">Jugar otra vez</button>`);
    document.getElementById('btn-reiniciar').addEventListener('click', () => {
      nuevaPartida();
      this.claveTarjetas = this.clavePanel = '';
      CAMARA.centrarEnCastillo();
      this.ocultarPantalla();
    });
  },
};

function alternarPausa() { J.pausa = !J.pausa; }
function cambiarVelocidad() { J.velocidad = J.velocidad >= 3 ? 1 : J.velocidad + 1; }
