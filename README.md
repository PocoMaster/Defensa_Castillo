# 🏰 Defensa del Castillo

Juego de defensa de castillo en vista isométrica, con gráficos sencillos de dibujos animados, pensado para jugar en el navegador y compartirlo con amigos con un simple enlace.

Inspirado en *Aldmark Calls for Aid*: sin economía ni construcción de base, todo gira en torno a **dónde colocas tus tropas**, **cuándo pides refuerzos** y **cómo reaccionas durante la batalla**.

## ▶️ Jugar

- **Online:** https://pocomaster.github.io/Defensa_Castillo/ (GitHub Pages; se activa en *Settings → Pages → Deploy from a branch → main / root*)
- **En local:** descarga el repositorio y haz **doble clic en `index.html`**. No necesita instalar nada ni servidor.

## 🎮 Cómo se juega

1. **Preparación:** compra tropas en el panel inferior y colócalas en la zona clara alrededor del castillo. Puedes recolocarlas libremente (selecciónalas y haz clic en el suelo).
2. **Almenaras:** paga por encender una almenara y, durante la oleada, llegarán refuerzos temporales. Los más fuertes tardan más en llegar.
3. **Oleada:** el enemigo ataca en tiempo real. Selecciona tropas y muévelas para tapar huecos.
4. Sobrevive a las 10 oleadas.

| Acción | Control |
|---|---|
| Seleccionar tropa | Clic izquierdo (Mayús = añadir) |
| Seleccionar varias | Arrastrar un recuadro / tecla **Q** = todas |
| Mover | Clic en el suelo con tropas seleccionadas, o clic derecho |
| Pausa | **Espacio** |
| Cancelar / deseleccionar | **Esc** |
| Vender (solo en preparación) | **Supr** |

## 🛠️ Tecnología

JavaScript puro + Canvas 2D. Sin motores, sin librerías, sin paso de compilación. Todo el juego pesa unos 80 KB.

```
index.html          Página del juego
css/estilo.css      Aspecto de la interfaz
js/config.js        ⭐ TODOS los números del juego (tropas, enemigos, oleadas, almenaras)
js/juego.js         Reglas: fases, oleadas, combate, IA de las tropas
js/dibujo.js        Cómo se dibuja cada cosa (estilo dibujos animados)
js/mapa.js          Terreno, caminos y decoración
js/entidades.js     Clases Unidad y Proyectil
js/iso.js           Conversión mundo <-> pantalla isométrica
js/ui.js            Barra superior, panel inferior y pantallas
js/entrada.js       Ratón, táctil y teclado
js/principal.js     Arranque y bucle principal
docs/               Documentación del proyecto
```

## 📚 Documentación

- [Documento de diseño](docs/DISENO.md): concepto, mecánicas, unidades y hoja de ruta.
- [Guía para modificar el juego viniendo de Python](docs/GUIA_PYTHON_A_JS.md).
