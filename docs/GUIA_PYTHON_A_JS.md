# Guía para modificar el juego viniendo de Python

## 1. Flujo de trabajo

1. Abre la carpeta del proyecto en un editor (VS Code va muy bien).
2. Abre `index.html` en el navegador (doble clic).
3. Cambia algo, guarda y pulsa **F5** en el navegador.
4. Si algo falla, pulsa **F12** y mira la pestaña **Consola**: ahí aparecen los errores con el archivo y la línea, como un *traceback* de Python.
5. Cuando te guste, súbelo con `git add . && git commit -m "mensaje" && git push`. GitHub Pages lo publica solo en uno o dos minutos.

> Truco: en la consola (F12) puedes escribir código mientras juegas. Por ejemplo `J.oro = 9999` te da oro, o `J.oleada = 8` te salta a la oleada 9 en la siguiente preparación.

## 2. Lo más habitual: tocar `js/config.js`

Casi todo el equilibrio del juego está ahí, con comentarios. Algunos ejemplos:

```js
// Arqueros más baratos y con más alcance
arquero: { nombre: 'Arquero', icono: '🏹', coste: 20, ..., alcance: 5.5, ... },

// Castillo más duro
castillo: { ..., vida: 2000, ... },

// Añadir un grupo de jinetes a la oleada 3
{ tipo: 'jinete', cantidad: 5, entrada: 'norte', inicio: 12, intervalo: 1 },
```

### Añadir una oleada nueva

Copia uno de los bloques `{ grupos: [ ... ] },` de la lista `oleadas` y pégalo al final. El juego cuenta las oleadas solo, no hay que cambiar nada más.

### Añadir una almenara nueva

Copia una entrada de `almenaras`, cambia el nombre, la posición (`x`, `y`) dentro del mapa de 18×18, los refuerzos y el retraso.

### Añadir un tipo de tropa nuevo

1. Copia una tropa en `unidades` con otra clave, por ejemplo `ballestero: { ... }`. Aparece sola en la tienda.
2. Para su aspecto, pon en `dibujo` un estilo que ya exista (`'arquero'`, `'soldado'`…) o crea uno nuevo añadiendo un `case 'ballestero':` en la función `dibujarPersona` de `js/dibujo.js`.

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

- **Estado de la partida:** el objeto global `J` de `juego.js` (oro, fase, unidades…).
- **Coordenadas:** la lógica usa casillas del mundo (`x`, `y`); `iso.js` las convierte a píxeles isométricos solo para dibujar.
- **IA de las tropas:** funciones `actualizarAliado` y `actualizarEnemigo` en `juego.js`.
- **Aspecto:** `dibujo.js`. Cada tropa son unas cuantas elipses y líneas; cambiar un color en `COLORES` cambia todo el juego.
