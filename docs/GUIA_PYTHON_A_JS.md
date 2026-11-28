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

// Torreón más duro
castillo: { ..., vidaTorreon: 6000, ... },

// Empezar con más tropas
ejercitoInicial: ['infanteria', 'infanteria', 'lanceros', 'arqueros', 'arqueros', 'caballeria', 'ballesteros'],

// Añadir un regimiento con escalas a la ronda 2 por el sur
{ tipo: 'infanteria', rol: 'escala', lado: 'sur', escalas: 3 },
```

### Añadir una ronda nueva

Copia uno de los bloques `{ regimientos: [ ... ] },` de la lista `rondas` y pégalo al final. Cada regimiento lleva `tipo` (de la lista `tropas`), `rol` (`escala`, `ariete`, `apoyo`, `asalto`, `jinetes`) y `lado` (`norte`, `sur`, `este`, `oeste`). El juego cuenta las rondas solo.

### Añadir un campamento aliado

Añade una entrada a `almenaras.plantillas` con un nombre y su lista de tropas. Cada partida elige 4 al azar (`numeroCampamentos`).

### Añadir un tipo de tropa nuevo

1. Copia una tropa en `tropas` con otra clave, por ejemplo `piqueros: { ... }`.
2. Para su aspecto, pon en `arma` uno que ya exista (`'espada'`, `'lanza'`, `'arco'`, `'ballesta'`) o añade uno nuevo en la función `dibujarSoldado` de `js/dibujo.js`.
3. Úsala en `ejercitoInicial`, en un campamento o en una ronda enemiga.

### Otro mapa

Cambia `mapa.semilla`: los bosques y los campamentos salen distintos.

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

- **Estado de la partida:** el objeto global `J` de `juego.js` (ronda, regimientos, proyectiles…).
- **El mundo:** una rejilla de casillas (`mapa.js`). Cada casilla tiene un tipo (`T.HIERBA`, `T.MURO`, `T.PUERTA`…).
- **Regimientos y soldados:** clases `Regimiento` y `Soldado` en `regimientos.js`. Cada soldado tiene un `hueco` en la formación.
- **Comportamiento:** `ia.js` decide qué hace cada regimiento (cada 0,4 s) y `combate.js` qué hace cada soldado (cada fotograma).
- **Caminos:** `caminos.js` calcula un "campo de flujo": la distancia de cada casilla al destino. El soldado solo va a la casilla vecina con menor distancia.
- **Aspecto:** `dibujo.js`. Cambiar un color en `COLORES` cambia todo el juego.

> Truco en la consola (F12): `J.ronda = 3` salta a la ronda 4 en la siguiente preparación; `MAPA.torreon.vida = 99999` hace el torreón casi invencible para probar.
