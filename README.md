# 🏰 Defensa del Castillo

Clon casero de **Aldmark Calls for Aid**: defiendes un castillo amurallado en el centro del mapa contra asaltos con escalas y arietes. Vista cenital, gráficos sencillos de dibujos animados y regimientos al estilo Total War. Se juega en el navegador y se comparte con un enlace.

## ▶️ Jugar

- **Online:** https://pocomaster.github.io/Defensa_Castillo/ (hay que activar GitHub Pages en *Settings → Pages → Deploy from a branch → main / (root)*)
- **En local:** descarga el repositorio y haz **doble clic en `index.html`**. No hace falta instalar nada.

## 🎮 Cómo se juega

1. **Preparación:** coloca tus regimientos en las murallas o en campo abierto. Los exploradores te dicen por qué lados vendrá el enemigo y con qué tropas.
2. **Almenaras:** enciende la de un campamento aliado del mapa. Sus tropas llegarán durante la ronda; cuanto más lejos está el campamento, más tardan.
3. **Asalto:** el enemigo forma frente a las murallas y ataca. Apoya escalas para subir al adarve y lleva arietes contra las puertas. Tus soldados cuerpo a cuerpo tiran abajo las escalas que nadie está usando.
4. Si cae el **torreón central**, pierdes. Resiste los 5 asaltos para ganar.

| Acción | Control |
|---|---|
| Seleccionar regimiento | Clic izquierdo (en sus soldados, su estandarte o su tarjeta) · Mayús/Ctrl = añadir |
| Seleccionar varios | Arrastrar un recuadro · **Q** = todos · **1-9** = por número |
| Mover | Clic derecho en el suelo |
| Guarnecer la muralla | Clic derecho en la muralla |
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
js/config.js         ⭐ TODOS los números: tropas, rondas, almenaras, castillo
js/mapa.js           Rejilla del mundo, castillo, puertas, escalas, campamentos
js/caminos.js        Búsqueda de caminos (campos de flujo)
js/regimientos.js    Soldados, regimientos, formaciones y órdenes
js/combate.js        Lo que hace cada soldado: moverse, pelear, disparar, subir escalas
js/ia.js             Decisiones de los regimientos (asalto enemigo, defensa aliada)
js/juego.js          Estado de la partida, rondas, almenaras y bucle de simulación
js/camara.js         Vista cenital: desplazamiento y zoom
js/dibujo.js         Todo lo visual
js/ui.js             Barra superior, tarjetas, panel de preparación, pantallas
js/entrada.js        Ratón, táctil y teclado
js/principal.js      Arranque y bucle principal
docs/                Documentación del proyecto
```

La primera versión (isométrica y por oleadas) está guardada en la rama `v0.1-isometrico`.

## 📚 Documentación

- [Documento de diseño](docs/DISENO.md): análisis de Aldmark, mecánicas del clon y hoja de ruta.
- [Guía para modificar el juego viniendo de Python](docs/GUIA_PYTHON_A_JS.md).
