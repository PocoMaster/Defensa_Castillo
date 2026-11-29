# 🏰 Defensa del Castillo

Juego de **defensa de asedios** inspirado en *Aldmark Calls for Aid* y en los asedios de la saga *Total War*. Ves el despliegue del ejército enemigo alrededor de tu castillo, colocas tus regimientos en consecuencia y resistes una gran batalla. Cada asedio superado te lleva a un castillo mayor, hasta una ciudadela de doble muralla. Vista cenital, gráficos sencillos de dibujos animados. Se juega en el navegador y se comparte con un enlace.

## ▶️ Jugar

- **Online:** https://pocomaster.github.io/Defensa_Castillo/
- **En local:** descarga el repositorio y haz **doble clic en `index.html`**. No hace falta instalar nada.

## 🎮 Cómo se juega

1. **Despliegue:** el enemigo ya está formado frente a tus murallas y lo ves entero (el panel lo resume por lados). Con el tiempo parado, coloca tus regimientos dentro de la zona azul: murallas, puertas, calles o la plaza. Puedes encender la **almenara** de un campamento aliado para que lleguen refuerzos a mitad de batalla.
   - **En lo alto de la muralla** solo atacan arqueros y ballesteros. La infantería de arriba solo lucha cuerpo a cuerpo contra los enemigos que suban por escalas, y tira abajo las que nadie usa.
2. **Batalla:** pulsa **⚔️ Comenzar batalla**. El enemigo apoya escalas, lleva arietes contra las puertas y busca la **plaza central** 🚩. Las torres disparan solas y tus soldados cuerpo a cuerpo tiran las escalas que nadie usa.
3. **Victoria** si se acaba el tiempo ⏳ o el enemigo huye o muere. **Derrota** si toma la plaza (tiene que quedarse en ella sin defensores hasta llenar la barra) o si cae toda tu guarnición.
4. Ganar te lleva al siguiente asedio. Hay 4: **Fuerte de Robledo → Castillo de Valdehorno → Gran castillo de Puertollano → Ciudadela de San Telmo** (doble muralla). El progreso se guarda en el navegador.

| Acción | Control |
|---|---|
| Seleccionar regimiento | Clic izquierdo (en sus soldados, su estandarte o su tarjeta) · Mayús/Ctrl = añadir |
| Seleccionar varios | Arrastrar un recuadro · **Q** = todos · **1-9** = por número |
| Mover / desplegar | Clic derecho en el suelo (en el despliegue aparecen allí al instante) |
| Guarnecer la muralla | Clic derecho en la muralla |
| ¿Quién está en la muralla? | Sus soldados se ven más grandes y con más sombra, y su estandarte y su tarjeta llevan una insignia de muralla 🧱 |
| Atacar | Con tropas seleccionadas, pasa el ratón sobre un enemigo (el cursor se vuelve una espada ⚔️) y haz clic (izquierdo o derecho) |
| Formar en línea | Arrastrar con el botón derecho |
| Pausa (con órdenes) | **Espacio** |
| Cámara | **WASD**/flechas, botón central o Alt+arrastrar · **rueda** = zoom · **C** = centrar |
| Táctil | Tocar = seleccionar · tocar el suelo con algo seleccionado = mover · arrastrar = cámara |

## 🛠️ Tecnología

JavaScript puro con Canvas 2D: sin motores, sin librerías y sin paso de compilación.

```
index.html           Página del juego
css/estilo.css       Aspecto de la interfaz
js/config.js         ⭐ TODOS los números: tropas, asedios (castillos y ejércitos), plaza, torres
js/mapa.js           Rejilla del mundo, murallas por anillos, torres, casas, plaza, escalas
js/caminos.js        Búsqueda de caminos (campos de flujo)
js/regimientos.js    Soldados, regimientos, formaciones y órdenes
js/combate.js        Lo que hace cada soldado: moverse, pelear, disparar, subir escalas
js/ia.js             Despliegue y decisiones del enemigo (avance muralla a muralla), defensa aliada
js/juego.js          Campaña, despliegue, batalla, plaza central, almenaras y simulación
js/camara.js         Vista cenital: desplazamiento y zoom
js/dibujo.js         Todo lo visual
js/ui.js             Barra superior, tarjetas, panel de despliegue, pantallas
js/entrada.js        Ratón, táctil y teclado
js/principal.js      Arranque y bucle principal
docs/                Documentación del proyecto
```

Versiones anteriores: la isométrica por oleadas está en la rama `v0.1-isometrico`; el clon de Aldmark por rondas, en la rama `v0.2-rondas`.

## 📚 Documentación

- [Documento de diseño](docs/DISENO.md): análisis de Aldmark, mecánicas de los asedios y hoja de ruta.
- [Guía para modificar el juego viniendo de Python](docs/GUIA_PYTHON_A_JS.md).
