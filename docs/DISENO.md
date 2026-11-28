# Documento de diseño — Defensa del Castillo

*Versión 0.2 · noviembre 2026 · clon de* Aldmark Calls for Aid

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

## 2. Concepto del clon

Defiendes un castillo en el centro del mapa contra una serie de **asaltos**: no oleadas sueltas, sino un ejército que forma frente a tus murallas y ataca con un plan. Controlas **regimientos** (bloques de soldados en formación, como en Total War), no personajes sueltos.

Pilares:
1. **Ligero y compartible:** navegador, doble clic, sin instalaciones.
2. **Fácil de modificar:** todos los números están en `js/config.js` y el código está en español y comentado.
3. **El asedio como puzle en tiempo real:** dónde guarneces, a quién mandas fuera, cuándo llegan los refuerzos.
4. **Legibilidad:** vista cenital, colores planos, estandartes claros encima de cada regimiento.

## 3. Bucle de una partida

```
PREPARACIÓN (sin límite de tiempo, el mundo sigue vivo)
  · Exploradores: por qué lados viene el enemigo y con qué
  · Colocar regimientos (murallas, patio, campo abierto)
  · Encender 1 almenara de un campamento aliado del mapa
        │
RONDA: FORMACIÓN (25 s)
  · El ejército enemigo entra por el borde del mapa y forma frente a la muralla
  · Aún puedes recolocar tus tropas
        │
RONDA: ASALTO
  · Cada regimiento enemigo cumple su rol (ver §6)
  · Llegan los refuerzos de la almenara
  · Termina cuando el enemigo es destruido o huye
        │
ENTRE RONDAS
  · Puertas reparadas a medias, torreón +400
  · Los regimientos recuperan el 30 % de sus bajas
  · +10 de renombre
```

**Derrota:** cae el torreón. **Victoria:** resistir las 5 rondas (+50 de renombre).

## 4. El castillo

- Muralla cuadrada de 20×20 casillas en el centro del mapa, con un adarve de 2 casillas de ancho.
- 4 torres de esquina (también son adarve) y 4 puertas, una por lado (900 de vida cada una).
- Patio interior y **torreón** central (4000 de vida). Si cae, pierdes.
- **Dos alturas:** suelo y muralla. Desde el patio se sube al adarve por las escaleras interiores. Desde fuera solo se sube por escalas enemigas.
- Tus tropas cruzan las puertas siempre (se abren para ellas). El enemigo solo cuando están rotas.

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
- **Alturas:** el cuerpo a cuerpo solo es posible entre soldados a la misma altura.
- **Escalas:** un soldado sube cada 1,4 s por escala. Si un defensor cuerpo a cuerpo está junto a una escala vacía, la tira en 2,5 s. Si la tira mientras alguien sube, ese soldado cae y se hace daño.
- **Moral:** un regimiento enemigo fuera de las murallas huye al quedarle el 30 % de sus soldados.

## 6. El asalto enemigo (IA)

Cada regimiento enemigo tiene un **rol**, definido en `config.js` para cada ronda:

| Rol | Comportamiento |
|---|---|
| `escala` | Se pega a la muralla y mantiene apoyadas N escalas; el resto sube y va a por el torreón. Si le tiran una escala, vuelve a intentarlo a los 6 s. |
| `ariete` | Va a la puerta de su lado y la golpea hasta romperla; luego se retira. |
| `apoyo` | Tiradores que se colocan a tiro de la muralla y disparan a los defensores. |
| `asalto` | Espera formado hasta que hay un camino al torreón (puerta rota o escalas) y entra. |
| `jinetes` | Cazan a tus regimientos fuera de las murallas; si una puerta cae, cargan hacia dentro. |

Si no quedan tropas de asalto (escala, asalto o ariete), el resto del ejército se retira.

## 7. Almenaras

- En el mapa hay 4 campamentos aliados (con tiendas y un estandarte verde), elegidos al azar de una lista.
- En cada preparación puedes encender la almenara de **uno**. Sus regimientos llegan a mitad de la ronda siguiente, tras un retraso de 0,9 s por casilla de distancia.
- Los refuerzos (en verde) se quedan contigo el resto de la partida. Cada campamento solo acude una vez.

## 8. Decisiones técnicas

| Decisión | Motivo |
|---|---|
| JavaScript puro + Canvas 2D | Cero dependencias, se abre con doble clic, código legible. |
| Rejilla de casillas con dos alturas | Modela muralla, adarve, puertas y escalas de forma simple. |
| Campos de flujo (BFS) para los caminos | Cientos de soldados encuentran el camino sin recalcular rutas individuales. Se recalculan solo cuando cambia el mapa (escala puesta o quitada, puerta rota). |
| Rejilla espacial | Para encontrar enemigos cercanos sin comparar todos contra todos. |
| Terreno dibujado una vez en un lienzo aparte | Rendimiento: cada fotograma solo se dibujan las cosas que se mueven. |
| Regimientos amigos se atraviesan al marchar | Como en Total War; evita atascos en el patio. |

## 9. Hoja de ruta

### v0.2 — Clon base ✅
Mapa cenital procedural, castillo central, 6 tipos de tropa, escalas, arietes, almenaras, 5 rondas, controles estilo Total War, pausa activa y renombre guardado.

### v0.3 — Asedio completo
- Torres de asedio (puente ancho al adarve) y catapultas (dañan muralla y torres; abren brechas).
- Intercambio automático de filas en la muralla: los tiradores se retiran cuando sube el enemigo.
- Monjes (curan o dan moral).
- Sonidos simples: cuerno de asalto, choques, flechas.

### v0.4 — Roguelite
- **Muster:** gastar renombre en mejoras permanentes (más soldados, puertas reforzadas, nuevos tipos de tropa…).
- Varios niveles con mapas cada vez más grandes.
- Exploración real: niebla de guerra entre rondas y campamentos por descubrir.
- Líneas de suministro enemigas que se pueden cortar.

### v1.0 — Para picarse con amigos
- Modo infinito con tabla de récords.
- Semilla compartida para retos con el mismo mapa.
- Mejor soporte táctil (zoom con dos dedos, panel plegable).

## 10. Notas de equilibrio

- Un bot que solo guarnece los lados atacados y no da más órdenes llega a la ronda 5 y pierde ahí. Un jugador que mueve tropas, usa la caballería contra los arietes y elige bien las almenaras debería poder ganar. Falta confirmarlo jugando.
- Valores a vigilar en `config.js`: `vidaTorreon`, `coberturaMuro`, `tiempoDerribarEscala`, `moralHuida` y el tamaño de las rondas 4 y 5.
