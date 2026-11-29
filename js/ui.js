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
      asedio: document.getElementById('asedio'),
      plaza: document.getElementById('barra-plaza'),
      textoPlaza: document.getElementById('texto-plaza'),
      reloj: document.getElementById('reloj'),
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
    this.el.asedio.textContent = `${J.asedio + 1} / ${CONFIG.asedios.length}`;
    this.el.plaza.style.width = (100 * J.captura) + '%';
    this.el.textoPlaza.textContent = J.captura > 0 ? Math.floor(J.captura * 100) + '%' :
      { aliado: 'tuya', enemigo: '¡enemigo!', disputa: 'en disputa', libre: 'vacía' }[J.estadoPlaza];
    const seg = Math.ceil(J.restante);
    this.el.reloj.textContent = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`;
    this.el.puertas.innerHTML = MAPA.puertas.map(p =>
      `<span title="Puerta ${LADOS[p.lado].nombre}${p.anillo ? ' (muralla interior)' : ''}" class="${p.rota ? 'rota' : p.vida < p.max ? 'dañada' : ''} ${p.anillo ? 'interior' : ''}">${LADOS[p.lado].nombre[0]}</span>`).join('');
    this.el.pausa.textContent = J.pausa ? '▶' : '⏸';
    this.el.velocidad.textContent = 'x' + J.velocidad;
    this.el.aviso.classList.toggle('visible', J.pausa && J.fase === 'batalla');

    let estado = '';
    if (J.fase === 'despliegue') estado = `Despliegue · ${asedioActual().nombre}`;
    else if (J.fase === 'batalla') {
      const enemigos = J.regimientos.filter(r => r.bando === 'enemigo' && !r.huyendo);
      estado = `⚔️ ${enemigos.length} regimientos enemigos · ${enemigos.reduce((n, r) => n + r.vivos, 0)} soldados`;
    }
    for (const r of J.refuerzos) estado += ` · 🔥 refuerzos en ${Math.ceil(r.t - J.tiempo)} s`;
    this.el.estado.textContent = estado;

    this.actualizarTarjetas();
    this.actualizarPanel();
  },

  // ---------- Tarjetas de regimientos (abajo, como en Total War) ----------
  actualizarTarjetas() {
    const propios = J.regimientos.filter(r => r.bando === 'aliado');
    const clave = propios.map(r => `${r.id}:${r.vivos}:${r.seleccionado ? 1 : 0}:${r.enLoAlto ? 1 : 0}`).join('|');
    if (clave === this.claveTarjetas) return;
    this.claveTarjetas = clave;
    this.el.tarjetas.innerHTML = propios.map((r, k) => {
      const f = r.vivos / r.maximo;
      const muralla = !r.enLoAlto ? '' : r.datos.distancia
        ? ' · En la muralla: dispara a los enemigos de abajo'
        : ' · En la muralla: solo lucha contra los enemigos que suban por escalas (y las tira abajo)';
      return `<button class="tarjeta-reg ${r.seleccionado ? 'activa' : ''} ${r.refuerzo ? 'refuerzo' : ''}" data-reg="${r.id}" title="${r.datos.nombre} (tecla ${k + 1})${muralla}">
        ${r.enLoAlto ? '<span class="insignia-muralla" title="En la muralla">🧱</span>' : ''}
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

  // ---------- Panel de despliegue (exploradores, almenaras, comenzar) ----------
  actualizarPanel() {
    const visible = J.fase === 'despliegue';
    const clave = visible ? `${J.asedio}|${MAPA.campamentos.map(k => (k.encendido ? 1 : 0) + (k.usado ? 2 : 0)).join('')}` : 'oculto';
    if (clave === this.clavePanel) return;
    this.clavePanel = clave;
    if (!visible) { this.el.panel.classList.remove('visible'); return; }

    const asedio = asedioActual();
    const porLado = {};
    for (const r of asedio.enemigos) {
      porLado[r.lado] = porLado[r.lado] || {};
      const t = CONFIG.tropas[r.tipo];
      const clave = r.rol === 'escala' ? `${t.icono}🪜` : t.icono;
      porLado[r.lado][clave] = (porLado[r.lado][clave] || 0) + 1;
    }
    const exploracion = Object.entries(porLado).map(([lado, tipos]) =>
      `<div><b>${LADOS[lado].nombre}:</b> ${Object.entries(tipos).map(([i, n]) => `${n}× ${i}`).join(' &nbsp;')}</div>`).join('');

    const almenaras = MAPA.campamentos.map((k, n) => `
      <button class="almenara ${k.encendido ? 'encendida' : ''}" data-campamento="${n}">
        <span>${k.encendido ? '🔥' : '🪵'} ${k.nombre}</span>
        <small>${k.tropas.map(t => CONFIG.tropas[t].icono).join(' ')} · llegan a los ${k.retraso} s</small>
      </button>`).join('');

    const total = asedio.enemigos.reduce((n, r) => n + CONFIG.tropas[r.tipo].soldados, 0);
    this.el.panel.innerHTML = `
      <h3>${asedio.nombre}</h3>
      <small class="solo-escritorio">${asedio.descripcion}</small>
      <div class="bloque-panel"><h4>👁️ Ejército enemigo (${asedio.enemigos.length} regimientos · ${total} soldados)</h4>${exploracion}
        <small class="tenue">🪜 = lleva escalas · 🪵 = ariete</small></div>
      <div class="bloque-panel solo-escritorio"><h4>🛡️ Despliegue</h4>
        <small>Coloca tus tropas dentro de la zona azul: en la muralla, junto a las puertas o en la plaza.
        El tiempo está parado hasta que comiences.</small></div>
      <div class="bloque-panel"><h4>🔥 Almenara (${CONFIG.almenaras.porAsedio} por asedio)</h4>
        <div class="columna">${almenaras}</div></div>
      <button class="boton-grande" id="btn-comenzar">⚔️ Comenzar batalla</button>`;
    this.el.panel.classList.add('visible');
    this.el.panel.querySelectorAll('[data-campamento]').forEach(b =>
      b.addEventListener('click', () => alternarAlmenara(MAPA.campamentos[+b.dataset.campamento])));
    document.getElementById('btn-comenzar').addEventListener('click', () => comenzarBatalla());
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
    const progreso = progresoGuardado();
    this.mostrarPantalla(`
      <h1>🏰 Defensa del Castillo</h1>
      <p>Una corona rival viene a por tus fortalezas. Resiste ${CONFIG.asedios.length} asedios, cada uno más duro que el anterior:
        del pequeño fuerte a la ciudadela de doble muralla.</p>
      <ul>
        <li><b>Despliegue:</b> el enemigo ya está formado frente a tus murallas. Míralo bien y coloca tus regimientos dentro del castillo donde más falta hagan. Luego pulsa <b>Comenzar batalla</b>.</li>
        <li><b>Victoria:</b> aguanta hasta que se acabe el tiempo ⏳ o haz huir al enemigo. <b>Derrota:</b> si toma la <b>plaza central</b> 🚩 (tiene que quedarse en ella sin defensores).</li>
        <li><b>Clic izquierdo</b> en un regimiento (o en su tarjeta/estandarte) para seleccionarlo. Arrastra para seleccionar varios.</li>
        <li><b>Clic derecho</b> en el suelo para moverlo, <b>en la muralla</b> para guarnecerla. <b>Arrastra con el derecho</b> para dibujar la línea de la formación. Con tropas seleccionadas el cursor se vuelve una <b>espada</b> sobre un enemigo: haz clic para atacarlo.</li>
        <li><b>En lo alto de la muralla</b> (soldados más grandes y estandarte con 🧱) solo atacan los <b>arqueros y ballesteros</b>. La infantería de arriba solo lucha contra los enemigos que suban por <b>escalas</b>, y tira abajo las que nadie usa. Abajo, el cuerpo a cuerpo es solo entre los que están en el suelo.</li>
        <li>El enemigo también trae <b>arietes</b> contra las puertas. Las <b>torres</b> disparan solas.</li>
        <li><b>Espacio</b> = pausa (puedes dar órdenes) · <b>WASD</b>/flechas o botón central = cámara · <b>rueda</b> = zoom · <b>1-9</b> = regimientos</li>
      </ul>
      <button class="boton-grande" id="btn-jugar">${progreso ? `Continuar: asedio ${progreso + 1}` : '¡A las murallas!'}</button>
      ${progreso ? '<button id="btn-campana">Empezar la campaña desde el principio</button>' : ''}`);
    document.getElementById('btn-jugar').addEventListener('click', () => this.ocultarPantalla());
    const b = document.getElementById('btn-campana');
    if (b) b.addEventListener('click', () => { guardarProgreso(0); this.irAAsedio(0); });
  },

  irAAsedio(n) {
    cargarAsedio(n);
    this.claveTarjetas = this.clavePanel = '';
    this.ocultarPantalla();
    UI.mensaje(`🏰 ${asedioActual().nombre}: despliega tus tropas`, 3000);
  },

  pantallaFinal(victoria, motivo) {
    const ultimo = J.asedio >= CONFIG.asedios.length - 1;
    const campañaGanada = victoria && ultimo;
    this.mostrarPantalla(`
      <h1>${campañaGanada ? '👑 ¡Campaña completada!' : victoria ? '🎉 ¡Asedio rechazado!' : '💀 El castillo ha caído'}</h1>
      <p><b>${asedioActual().nombre}.</b> ${motivo}</p>
      <p>Enemigos abatidos: <b>${J.bajasEnemigas}</b> · Bajas propias: <b>${J.bajasPropias}</b></p>
      <p>Renombre ganado: <b>${J.renombre}</b> (total: ${renombreTotal()})</p>
      ${victoria && !ultimo ? `<button class="boton-grande" id="btn-siguiente">Siguiente asedio: ${CONFIG.asedios[J.asedio + 1].nombre}</button>` : ''}
      <button class="${victoria && !ultimo ? '' : 'boton-grande'}" id="btn-repetir">${victoria ? 'Repetir este asedio' : 'Reintentar el asedio'}</button>
      ${campañaGanada ? '<button id="btn-desde-cero">Empezar la campaña otra vez</button>' : ''}`);
    const sig = document.getElementById('btn-siguiente');
    if (sig) sig.addEventListener('click', () => this.irAAsedio(J.asedio + 1));
    document.getElementById('btn-repetir').addEventListener('click', () => this.irAAsedio(J.asedio));
    const cero = document.getElementById('btn-desde-cero');
    if (cero) cero.addEventListener('click', () => { guardarProgreso(0); this.irAAsedio(0); });
  },
};

function alternarPausa() { J.pausa = !J.pausa; }
function cambiarVelocidad() { J.velocidad = J.velocidad >= 3 ? 1 : J.velocidad + 1; }
