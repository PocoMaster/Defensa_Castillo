# Documento de diseño — Defensa del Castillo

*Versión 0.1 · noviembre 2026*

## 1. Concepto

Defiendes un castillo en un mapa isométrico pequeño contra oleadas de enemigos cada vez más duras. No hay economía compleja ni construcción de base: el juego va de **posicionamiento**, **momento de los refuerzos** y **reacción en tiempo real**.

Referencia principal: *Aldmark Calls for Aid* (Studio Miley, 2026), un RTS medieval centrado en el mando en el campo de batalla. Su mecánica estrella son las almenaras para pedir refuerzos aliados: cuanto más lejos están, más tiempo hay que aguantar hasta que llegan.

## 2. Pilares

1. **Ligero y compartible.** Se juega en el navegador con un enlace, o con doble clic en `index.html`. Sin instalaciones.
2. **Fácil de modificar.** Todos los números están en `js/config.js`. El código está en español y comentado, pensado para alguien que viene de Python.
3. **Decisiones claras.** Pocas unidades, cada una con un papel claro. La dificultad sale de las combinaciones y del momento en que llega cada cosa, no de memorizar estadísticas.
4. **Estilo dibujos animados.** Formas simples con contorno grueso y colores planos, todo dibujado por código (sin imágenes).

## 3. Bucle de juego

```
┌─> PREPARACIÓN (sin límite de tiempo)
│     · Comprar tropas y colocarlas en la zona de despliegue
│     · Recolocar las tropas que sobrevivieron
│     · Encender almenaras (pagar refuerzos que llegarán con retraso)
│     · Ver qué enemigos vienen y por dónde
│
│   OLEADA (tiempo real)
│     · Los enemigos aparecen por las entradas según el guion de la oleada
│     · Las tropas luchan solas cerca de su puesto
│     · El jugador selecciona y mueve tropas para reaccionar
│     · Llegan los refuerzos de las almenaras encendidas
│
│   FIN DE OLEADA
│     · Oro de recompensa, curación parcial, reparación del castillo
└──── Los refuerzos temporales se marchan
```

**Derrota:** el castillo llega a 0 de vida. **Victoria:** superar las 10 oleadas.

## 4. Control: desplegar y ajustar

- **En preparación**, mover una tropa la recoloca al instante (solo dentro de la zona de despliegue).
- **Durante la oleada**, mover una tropa le da una orden forzada: camina hasta el punto ignorando a los enemigos y, al llegar, ese punto pasa a ser su nuevo **puesto de guardia**.
- Cada tropa defiende su puesto. Ataca a los enemigos que se acercan a ella o a su puesto (radio `aggro`), acude también si ve que asaltan las murallas cerca de ella, y vuelve al puesto si el enemigo se aleja demasiado.

## 5. Tropas del jugador

| Tropa | Coste | Papel |
|---|---|---|
| 🗡️ Soldado | 20 | Barato y resistente. Forma la línea. |
| 🏹 Arquero | 25 | Ataca de lejos, frágil. Detrás de la línea. |
| 🔱 Lancero | 30 | Daño extra contra jinetes, brutos y el jefe. |
| 🐎 Caballero | 50 | Rápido y duro. Reserva móvil para tapar huecos. |

Además, el castillo dispara flechas solo a los enemigos cercanos.

## 6. Enemigos

| Enemigo | Rasgo |
|---|---|
| 🔪 Bandido | Básico, llega en masa. |
| 🎯 Tirador | Ataca a distancia; castiga a los arqueros. |
| 🪓 Bruto | Mucha vida y golpe fuerte; lento. |
| 🏇 Jinete | Muy rápido; se cuela por los huecos. |
| 🪵 Ariete | Ignora a las tropas y va a por las murallas. Hace daño completo al castillo. |
| 👑 Señor de la Guerra | Jefe de la última oleada. |

Las murallas reducen a la mitad el daño de todo lo que no sea un arma de asedio, así que los arietes son una amenaza prioritaria.

## 7. Almenaras (refuerzos)

| Almenara | Coste | Llegan a los | Refuerzos | Disponible desde |
|---|---|---|---|---|
| Del Bosque | 30 | 15 s | 4 arqueros | oleada 1 |
| Del Río | 55 | 30 s | 3 caballeros + 2 lanceros | oleada 2 |
| De la Montaña | 90 | 45 s | 6 caballeros + 4 arqueros | oleada 5 |

- Los refuerzos son **temporales** (en verde): se marchan al acabar la oleada.
- Si la oleada acaba antes de que lleguen, se devuelve el oro.
- La decisión es de tiempo: ¿pagas refuerzos rápidos y flojos, o fuertes que quizá lleguen tarde?

## 8. Mapa

- Cuadrícula de 18×18 casillas en vista isométrica.
- Castillo en el lado oeste. Los enemigos entran por el **este** y el **norte**; los refuerzos llegan por el **oeste** y el **sur** (por detrás del castillo).
- La zona de despliegue es un círculo alrededor del castillo, marcado en la preparación.
- En la preparación, unas flechas rojas indican por qué entradas vendrá la próxima oleada.

## 9. Decisiones técnicas

| Decisión | Motivo |
|---|---|
| JavaScript puro + Canvas 2D (sin Phaser ni otro motor) | Cero dependencias, carga instantánea, funciona con doble clic y todo el código es legible y modificable. |
| Scripts normales en vez de módulos ES | Los módulos no funcionan al abrir el HTML con doble clic (`file://`). |
| Gráficos por código | Pesa casi nada y es fácil cambiar colores y formas. Más adelante se podrían usar sprites (p. ej. los packs isométricos CC0 de Kenney). |
| Datos separados de la lógica (`config.js`) | Para equilibrar el juego sin tocar código. |
| GitHub Pages | Publicar es hacer `git push`. |

## 10. Hoja de ruta

### v0.1 — Prototipo jugable ✅
- Mapa isométrico, castillo, 4 tropas, 6 enemigos, 3 almenaras, 10 oleadas.
- Despliegue, selección (clic y recuadro) y órdenes de movimiento en tiempo real.
- Pausa y velocidad x1/x2/x3.

### v0.2 — Sensaciones y equilibrio
- Ajustar la dificultad tras partidas reales (ver notas abajo).
- Sonidos simples (golpes, flechas, cuerno de oleada).
- Pantalla de resumen al final de cada oleada (bajas, oro ganado).
- Mejor soporte para móvil en vertical (zoom y desplazamiento del mapa).
- Atajos para guardar grupos de tropas (Ctrl+1…).

### v0.3 — Profundidad
- Mejoras entre oleadas (murallas más resistentes, más daño de las torres, tropas veteranas).
- Varios mapas y selección de dificultad.
- Obstáculos que bloquean el paso (ríos, puentes, empalizadas).
- Habilidades activas con tiempo de recarga (lluvia de flechas, carga de caballería).

### v1.0 — Para picarse con amigos
- Puntuación por partida y tabla de récords compartida.
- Modo infinito.
- Posibles retos semanales con la misma semilla para todos.

## 11. Notas de equilibrio y preguntas abiertas

- Con un bot que coloca tropas al azar y no las mueve, se cae hacia la oleada 5–7. Un jugador que mueve las tropas debería llegar más lejos, pero hay que confirmarlo jugando.
- ¿Deben las tropas ganar experiencia si sobreviven?
- ¿Límite máximo de tropas para que no se resuelva todo comprando en masa?
- ¿Las almenaras deberían poder encenderse también durante la oleada (más caras)?
