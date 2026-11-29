# Guía para modificar el juego viniendo de Python

## 1. Flujo de trabajo

1. Abre la carpeta del proyecto en un editor (VS Code va muy bien).
2. Abre `index.html` en el navegador (doble clic).
3. Cambia algo, guarda y pulsa **F5** en el navegador.
4. Si algo falla, pulsa **F12** y mira la pestaña **Consola**: ahí aparecen los errores con el archivo y la línea, como un *traceback* de Python.
5. Cuando te guste, súbelo con `git add . && git commit -m "mensaje" && git push`. GitHub Pages lo publica solo en uno o dos minutos.

> Truco: en la consola (F12) puedes escribir código mientras juegas, por ejemplo `J.velocidad = 3` para ir más rápido (más trucos al final de esta guía).

## 2. Lo más habitual: tocar `js/config.js`

Casi todo el equilibrio del juego está ahí, con comentarios. Algunos ejemplos:

```js
// Arqueros con más alcance
arqueros: { ..., alcance: 16, ... },

// Que al enemigo le cueste más tomar la plaza
castillo: { ..., tiempoCaptura: 120, ... },

// Empezar el asedio 1 con más tropas
guarnicion: ['infanteria', 'infanteria', 'lanceros', 'arqueros', 'arqueros', 'caballeria'],

// Añadir un regimiento con escalas al asedio 2 por el sur
{ tipo: 'infanteria', rol: 'escala', lado: 'sur', escalas: 3 },
```

### Añadir un asedio nuevo

Copia uno de los bloques `{ nombre: ..., murallas: [...], ... },` de la lista `asedios` y pégalo donde quieras (el orden de la lista es el orden de la campaña). Lo que puedes cambiar:

- `murallas`: lista de anillos, del exterior al interior. Cada uno con `mitad` (la mitad del lado), `puertas` (lados con puerta) y, si quieres, `torresIntermedias: true`. Para una triple muralla, pon tres anillos (deja al menos 9 casillas de diferencia de `mitad` entre uno y otro).
- `casas`: de 0 (ninguna) a 1 (todas las parcelas posibles).
- `tiempoBatalla`: segundos que hay que aguantar.
- `guarnicion`: tus regimientos.
- `enemigos`: cada regimiento lleva `tipo` (de la lista `tropas`), `rol` (`escala`, `ariete`, `apoyo`, `asalto`, `jinetes`) y `lado` (`norte`, `sur`, `este`, `oeste`). Los arietes conviene ponerlos en un lado con puerta.

El mapa se hace del tamaño justo para el castillo (`margenX`/`margenY` en `mapa`).

### Añadir un campamento aliado

Añade una entrada a `almenaras.plantillas` con un nombre y su lista de tropas. Cada asedio elige 3 al azar (`numeroCampamentos`).

### Añadir un tipo de tropa nuevo

1. Copia una tropa en `tropas` con otra clave, por ejemplo `piqueros: { ... }`.
2. Para su aspecto, pon en `arma` uno que ya exista (`'espada'`, `'lanza'`, `'arco'`, `'ballesta'`) o añade uno nuevo en la función `dibujarSoldado` de `js/dibujo.js`.
3. Úsala en una `guarnicion`, en un campamento o en un ejército enemigo.

### Otro mapa

Cambia `mapa.semilla`: los bosques, las casas y los campamentos salen distintos.

## 3. Chuleta Python → JavaScript

| Python | JavaScript |
|---|---|
| `x = 5` | `let x = 5;` (cambia) · `const x = 5;` (no cambia) |
| `# comentario` | `// comentario` |
| `if a and b or not c:` | `if (a && b \|\| !c) { ... }` |
| `elif` | `else if` |
| `a == b` | `a === b` (usa siempre tres `=`) |
| `None` | `null` (o `undefined`) |
| `True / False` | `true / false` |
| `def suma(a, b=1): return a + b` | `function suma(a, b = 1) { return a + b; }` |
| `lambda x: x * 2` | `x => x * 2` |
| `lista = [1, 2, 3]` | `const lista = [1, 2, 3];` |
| `len(lista)` | `lista.length` |
| `lista.append(4)` | `lista.push(4);` |
| `for x in lista:` | `for (const x of lista) { ... }` |
| `for i in range(10):` | `for (let i = 0; i < 10; i++) { ... }` |
| `[x * 2 for x in lista]` | `lista.map(x => x * 2)` |
| `[x for x in lista if x > 0]` | `lista.filter(x => x > 0)` |
| `any(x > 0 for x in lista)` | `lista.some(x => x > 0)` |
| `d = {'vida': 100}` | `const d = { vida: 100 };` |
| `d['vida']` | `d.vida` o `d['vida']` |
| `for k, v in d.items():` | `for (const [k, v] of Object.entries(d)) { ... }` |
| `f"Oro: {oro}"` | `` `Oro: ${oro}` `` (con comillas invertidas) |
| `class Unidad:` / `def __init__(self, ...)` | `class Unidad {` / `constructor(...) {` |
| `self.vida` | `this.vida` |
| `print(x)` | `console.log(x)` |
| `import random; random.random()` | `Math.random()` |
| `math.sqrt`, `math.pi` | `Math.sqrt`, `Math.PI` |

Diferencias que más confunden:

- Los bloques van entre `{ }`. La indentación es solo estética, pero mantenla.
- El `;` al final de línea es casi siempre opcional; en este proyecto se usa.
- `const lista = []` **sí** permite hacer `lista.push(...)`: `const` impide reasignar la variable, no modificar su contenido.
- No hay división entera `//`: usa `Math.floor(a / b)`.

## 4. Cómo está organizado el código

El juego funciona igual que un bucle de Pygame:

```
while True:            ->  function bucle() { ... requestAnimationFrame(bucle) }
    eventos()          ->  entrada.js (ratón/teclado, con "listeners")
    actualizar(dt)     ->  juego.js: actualizar(dt)
    dibujar()          ->  principal.js: dibujar()
```

- **Estado de la partida:** el objeto global `J` de `juego.js` (fase, asedio, regimientos, captura de la plaza…).
- **El mundo:** una rejilla de casillas (`mapa.js`). Cada casilla tiene un tipo (`T.HIERBA`, `T.MURO`, `T.PUERTA`…).
- **Regimientos y soldados:** clases `Regimiento` y `Soldado` en `regimientos.js`. Cada soldado tiene un `hueco` en la formación.
- **Comportamiento:** `ia.js` decide qué hace cada regimiento (cada 0,4 s) y `combate.js` qué hace cada soldado (cada fotograma).
- **Caminos:** `caminos.js` calcula un "campo de flujo": la distancia de cada casilla al destino. El soldado solo va a la casilla vecina con menor distancia.
- **Aspecto:** `dibujo.js`. Cambiar un color en `COLORES` cambia todo el juego.

> Trucos en la consola (F12): `UI.irAAsedio(3)` salta a la ciudadela; `J.captura = 0` vacía la barra de captura de la plaza; `CONFIG.castillo.tiempoCaptura = 9999` hace la plaza casi imposible de tomar para probar.
