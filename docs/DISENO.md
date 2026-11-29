# Documento de diseño — Defensa del Castillo

*Versión 0.3 · noviembre 2026 · inspirado en* Aldmark Calls for Aid *y en los asedios de la saga* Total War

## 1. Referencia: cómo funciona Aldmark Calls for Aid

*Aldmark Calls for Aid* (Studio Miley, Steam, noviembre 2026) es un RTS medieval de defensa de asedios, centrado en el mando en el campo de batalla. Lo que sabemos por su ficha de Steam, SteamDB, las reseñas y los foros:

| Aspecto | Aldmark |
|---|---|
| Vista | Cenital 2D (etiquetas *Top-Down*, *2D*, *Minimalist*). Gráficos muy simples, con opción de convertir a los soldados en formas geométricas. |
| Escenario | Una ciudad amurallada en el centro de un mapa generado al azar, que crece en cada nivel. |
| Sin gestión | No hay construcción de base, recolección ni economía: todo es combate. |
| Asedio enemigo | Escalas, arietes, torres de asedio y catapultas. Más adelante, líneas de suministro enemigas que puedes cortar. |
| Tropas | 7 tipos: infantería, lanceros, caballería, arqueros, ballesteros, monjes… Se organizan en regimientos que guarnecen la muralla o luchan fuera. |
| Muralla | Hay que colocar bien a los tiradores y la infantería; las filas se intercambian cuando suben enemigos. Los defensores tiran las escalas. Las flechas hacen poco daño a quien está cubierto en la muralla. |
| Almenaras | Entre rondas exploras el entorno para ver qué aliados hay y enciendes una almenara para llamarlos. Los lejanos tardan más en llegar. |
| Ritmo | Rondas de asalto en tiempo real, con pausa en la que se pueden dar órdenes. |
| Progresión | Cada batalla da renombre, ganes o pierdas. Se gasta en la *Muster*: mejoras de unidades, tropas nuevas y fortificaciones. Es un roguelite con modo infinito. |

## 2. Concepto (v0.3): asedios estilo Total War

Ya no hay rondas. Cada nivel es **un asedio**: una única gran batalla, preparada como en Total War.

1. **Despliegue:** el ejército enemigo ya está formado alrededor del castillo y se ve entero (por qué lados viene, con escalas, arietes, caballería…). Con el tiempo parado, colocas tus regimientos dentro de las murallas para responder a ese despliegue.
2. **Batalla:** pulsas *Comenzar batalla* y empieza un único asalto en tiempo real (con pausa activa).
3. **Resultado:** si ganas, pasas al siguiente asedio, en un castillo más grande y contra un ejército mayor.

Pilares:
1. **Ligero y compartible:** navegador, doble clic, sin instalaciones.
2. **Fácil de modificar:** todos los números están en `js/config.js` y el código está en español y comentado.
3. **Leer al enemigo y desplegar en consecuencia:** el interés está en la preparación y en reaccionar a tiempo.
4. **Legibilidad:** vista cenital, colores planos, estandartes claros encima de cada regimiento.

## 3. Bucle de un asedio

```
DESPLIEGUE (tiempo parado)
  · El enemigo aparece formado: primera línea (escalas, arietes, asalto)
    y segunda línea (arqueros, ballesteros, caballería)
  · El panel resume su ejército por lados
  · Colocas tus regimientos dentro de la zona azul (el recinto amurallado):
    murallas, puertas, calles, plaza. Aparecen directamente en su sitio.
  · Opcional: enciendes la almenara de un campamento aliado
        │
BATALLA (tiempo limitado: 4-7 min según el asedio)
  · Cada regimiento enemigo cumple su rol (§6) y todos buscan la plaza
  · Las torres disparan solas; llegan los refuerzos de la almenara
        │
RESULTADO
  · Victoria → renombre y siguiente asedio (el progreso se guarda)
  · Derrota → reintentar el mismo asedio
```

**Victoria:** se acaba el tiempo, o el ejército enemigo es destruido o huye.
**Derrota:** el enemigo **toma la plaza central** o cae toda tu guarnición.

### La plaza central (punto de captura)
- Círculo de 4 casillas de radio en el centro, con una bandera.
- Si hay enemigos en ella y **ningún defensor**, la barra de captura sube (75 s para tomarla del todo).
- Si hay de los dos bandos, queda **en disputa** y la barra se congela.
- Si solo hay defensores, la barra baja el doble de rápido.

## 4. La campaña: castillos que crecen

| Asedio | Castillo | Murallas | Tu ejército | Enemigo | Tiempo |
|---|---|---|---|---|---|
| 1. Fuerte de Robledo | Fuerte pequeño, 1 puerta | 1 anillo (18×18) | 5 regimientos | 7 | 4:00 |
| 2. Castillo de Valdehorno | 2 puertas, algunas casas | 1 anillo (24×24) | 6 | 10 | 5:00 |
| 3. Gran castillo de Puertollano | 4 puertas, torres en cada lienzo, barrio | 1 anillo (30×30) | 8 | 15 | 6:00 |
| 4. Ciudadela de San Telmo | Doble muralla | 2 anillos (38×38 y 20×20) | 10 | 22 | 7:00 |

Elementos del castillo:
- **Murallas** con adarve de 2 casillas. **Dos alturas:** suelo y muralla. Se sube por las escaleras desde el patio de *dentro* de esa muralla; desde fuera solo por escalas enemigas.
- **Torres** en las esquinas (y a mitad de lienzo en los castillos grandes). Disparan solas al enemigo más cercano (alcance 15) salvo que haya enemigos encima.
- **Puertas** (1500 de vida). Tus tropas las cruzan siempre; el enemigo solo cuando están rotas.
- **Casas:** obstáculos que forman calles. Nunca bloquean las avenidas de las puertas, la plaza ni las escaleras.
- **Ciudadela:** si cae la muralla exterior, el enemigo queda en el patio entre murallas y tiene que asaltar la interior (escalas otra vez o arietes contra las puertas interiores).

## 5. Regimientos

Cada regimiento es un bloque de soldados en filas. Cada soldado tiene su hueco en la formación, pelea por su cuenta contra lo que tenga cerca y vuelve a su sitio.

| Tropa | Soldados | Papel |
|---|---|---|
| 🛡️ Infantería | 20 | Escudo y espada. Aguanta la muralla y tira escalas. |
| 🔱 Lanceros | 20 | Daño ×2,5 contra caballería y ×1,5 contra arietes. |
| 🏹 Arqueros | 16 | Alcance 14 (+30 % en la muralla). Frágiles. |
| 🎯 Ballesteros | 12 | Lentos, pero pegan fuerte y llegan lejos. |
| 🐎 Caballería | 10 | Muy rápida; la carga multiplica el primer golpe ×2,2. |
| 🪵 Ariete | 1 | Solo enemigo. Muy blindado contra flechas. Rompe puertas. |

Reglas de combate:
- **Cobertura:** quien está en la muralla recibe solo el 35 % del daño a distancia.
- **Ventaja de altura:** tus soldados cuerpo a cuerpo en la muralla pegan ×1,5.
- **Alturas:** el cuerpo a cuerpo solo es posible entre soldados a la misma altura. Desde lo alto de la muralla solo atacan los tiradores (arqueros, ballesteros) y las torres; la infantería de arriba no puede golpear a quien está al pie del muro: solo lucha contra los enemigos que suben por escalas (y tira abajo las escalas vacías).
- **Se ve quién está arriba:** los soldados en la muralla se dibujan un 15 % más grandes y con la sombra más desplazada (sensación de altura); con el zoom muy alejado llevan un borde claro. El estandarte y la tarjeta de tus regimientos muestran una insignia de muralla almenada cuando la mayoría está arriba. Los regimientos enemigos la muestran en su estandarte en cuanto sube el primer soldado, para ver enseguida dónde hay una brecha.
- **Escalas:** colocar una cuesta 5 s y subir 1,8 s por soldado. Un defensor cuerpo a cuerpo junto a una escala vacía la tira en 2,5 s; quien estuviera subiendo cae y se hace daño. Tras perder una escala tardan 10 s en traer otra.
- **Moral:** un regimiento enemigo huye al quedarle el 20 % (fuera) o el 10 % (dentro del castillo). Si al ejército enemigo le queda menos del 25 % del total, o ya no tiene tropas de asalto, se retira entero.
- **Tus tropas dentro del castillo** solo reaccionan a enemigos que hayan entrado: no salen por la puerta a perseguir a los de fuera (tendrías que ordenarlo tú).

## 6. El asalto enemigo (IA)

Cada regimiento enemigo tiene un **rol**, definido en `config.js` para cada asedio:

| Rol | Comportamiento |
|---|---|
| `escala` | Se pega a la muralla de su lado y mantiene apoyadas N escalas; el resto sube y avanza hacia la plaza. En la ciudadela repite la operación con la muralla interior. |
| `ariete` | Va a la puerta de su lado (o a la más cercana a la que pueda llegar) y la golpea hasta romperla. Si hay muralla interior, sigue hacia sus puertas. Si no le quedan puertas, se retira. |
| `apoyo` | Tiradores que se colocan a tiro de la muralla exterior y disparan a los defensores. |
| `asalto` | Espera formado hasta que hay un camino (puerta rota o escalas) y avanza recinto a recinto hacia la plaza. |
| `jinetes` | Cazan a tus regimientos fuera de las murallas; si se abre una brecha sin escalas, cargan hacia la plaza. |

Al llegar a la plaza, los soldados se reparten por ella para tomarla.

## 7. Almenaras

- En el mapa hay 3 campamentos aliados, elegidos al azar de una lista.
- Durante el despliegue puedes encender la almenara de **uno**. Sus regimientos llegan durante la batalla, tras un retraso de 2 s por casilla de distancia, y marchan hacia la puerta exterior más cercana. Tú decides después qué hacen.

## 8. Controles

Seleccionar con clic izquierdo o recuadro; mover con clic derecho; guarnecer con clic derecho en la muralla; formar en línea arrastrando con el derecho; atacar con el cursor de espada; pausa activa con Espacio; velocidad x1/x2/x3.

## 9. Decisiones técnicas

| Decisión | Motivo |
|---|---|
| JavaScript puro + Canvas 2D | Cero dependencias, se abre con doble clic, código legible. |
| Rejilla de casillas con dos alturas | Modela muralla, adarve, puertas y escalas de forma simple. |
| Campos de flujo (BFS) para los caminos | Cientos de soldados encuentran el camino sin recalcular rutas individuales. Se recalculan solo cuando cambia el mapa (escala puesta o quitada, puerta rota). |
| Rejilla espacial | Para encontrar enemigos cercanos sin comparar todos contra todos. |
| Terreno dibujado una vez en un lienzo aparte | Rendimiento: cada fotograma solo se dibujan las cosas que se mueven. |
| Regimientos amigos se atraviesan al marchar | Como en Total War; evita atascos en el patio. |
| «Zona» por casilla (nº de murallas que la rodean) | Permite varios anillos de muralla: las escaleras solo unen una muralla con el patio de su interior, y la IA sabe en qué recinto está. |
| Despliegue con el tiempo parado | Las órdenes colocan al regimiento al instante, como en Total War; la simulación no corre hasta «Comenzar batalla». |

## 10. Hoja de ruta

### v0.2 — Clon base de Aldmark ✅
Mapa cenital procedural, castillo central, 6 tipos de tropa, escalas, arietes, almenaras, rondas, controles estilo Total War, pausa activa y renombre guardado. Cursor de espada para atacar.

### v0.3 — Asedios estilo Total War ✅
Campaña de 4 asedios con castillos que crecen (hasta la ciudadela de doble muralla), despliegue viendo al enemigo, una batalla por asedio con temporizador, plaza central como punto de captura, torres que disparan, casas y calles, progreso guardado.

### v0.4 — Máquinas de asedio y profundidad táctica
- Torres de asedio (puente ancho al adarve) y catapultas (dañan murallas y abren brechas).
- Despliegue enemigo con variaciones aleatorias para que cada intento sea distinto.
- Intercambio automático de filas en la muralla: los tiradores se retiran cuando sube el enemigo.
- Aceite hirviendo sobre las puertas y monjes (curan o dan moral).
- Sonidos simples: cuerno de asalto, choques, flechas.

### v0.5 — Campaña con consecuencias
- **Muster:** gastar renombre en mejoras permanentes (más soldados, puertas reforzadas, nuevos tipos de tropa…).
- Los veteranos que sobreviven pasan al siguiente asedio.
- Líneas de suministro enemigas que se pueden cortar.

### v1.0 — Para picarse con amigos
- Modo infinito con tabla de récords.
- Semilla compartida para retos con el mismo mapa.
- Mejor soporte táctil (zoom con dos dedos, panel plegable).

## 11. Notas de equilibrio

- Probado con bots: un bot que guarnece los lados atacados, deja una reserva en la plaza y la manda a contraatacar cuando el enemigo entra gana los asedios 1-3 en 1,5-3 minutos y pierde la ciudadela. Un bot totalmente pasivo los pierde todos. Falta confirmarlo jugando.
- Valores a vigilar en `config.js`: `tiempoCaptura`, `bonusDefensorMuro`, `tiempoColocarEscala`, `moralHuida`, `moralEjercito`, `vidaPuerta`, `torres` y el tamaño de cada ejército enemigo.
