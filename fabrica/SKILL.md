---
name: fabrica-de-juegos
description: Fábrica de juegos 3D/2.5D estilizados para el navegador (Three.js), con tres variantes de un mismo estilo - Maqueta gótica (salas isométricas recortadas, luz de vitral y velas), Tinta callejera (contorno gordo, dos tonos, puntos de imprenta) y Pesadilla PS1 (píxel gordo, vértices que tiemblan, niebla). Úsala siempre que pidan crear un juego, prototipo, sala, escenario, jefe o personaje 3D con estilo, o mejorar cómo se ve uno; también si mencionan SARNA, La Perrera, isométrico gótico, dungeon, PS1, low poly retro, contornos de tinta, pixel art 3D o animación "trabada" tipo Megabonk, aunque no nombren esta skill.
---

# Fábrica de juegos

Una base común y tres variantes. El objetivo es que cada juego nuevo arranque con nivel visual de producción y que el tiempo se vaya en la idea, no en rehacer el render. El ejemplo a imitar es **SARNA: LA PERRERA** (`games/sarna/` en el repo game-sandbox).

Lee `ESTILO.md` antes de tocar cualquier cosa que se vea. Ahí están las reglas, las medidas y la tabla de síntomas.

## Qué hay

| Ruta | Para qué |
|---|---|
| `kit/variantes.js` | Las tres variantes como datos. Cambiar de una a otra no recarga. |
| `kit/motor.js` | El render: sombra del sol, tinta por identidad de pieza, vitral proyectado, haces de luz, velas, niebla, tramado. `creaMotor(lienzo, { sol, sala, vidrio })`. |
| `kit/maqueta.js` | Constructor de salas en una sola malla: `caja`, `muro` con ojivas, `vitral`, `columna`, `velas`, `jaula`, `cadena`, `candelabro`, `estandarte`, `jarron`, `escombro`. |
| `kit/actor.js` | Personajes por poses horneadas y claves `[pose, cuadros]`. Silueta roja cuando algo los tapa. |
| `kit/fx.js`, `kit/sonido.js` | Efectos planos con tinta; sonido y música por código. |
| `plantilla/`, `nuevo.mjs` | `node fabrica/nuevo.mjs <id> "<Nombre>"` crea un juego que ya camina. |
| `herramientas/exporta_blender.py` | De un `.blend` animado al formato de poses. |
| `herramientas/tira.cjs`, `mide.py` | Hoja de contactos de una partida y medición de luz y color contra referencias. |

Sin el repo a mano (por ejemplo en un chat de claude.ai), usa los archivos de esta carpeta: son módulos JS planos que solo necesitan `three`, así que también corren en un artefacto con un importmap. Los modelos de SARNA (`public/sarna/modelos.json`) viven solo en el repo: sin él, `ejemplo/` sirve para leer y el personaje sale de `exporta_blender.py`.

## Cómo se hace un juego

1. **Brief de diez líneas** (`games/<id>/BRIEF.md`): quién eres y qué quieres; el verbo principal; qué te castiga; la variante; dos familias de color vecinas para el mundo y un acento por personaje; de dónde viene la luz; qué objeto cuenta la historia del lugar; tres referencias y qué técnica se toma de cada una. Si una línea podría servir para otro juego, todavía es genérica.
2. **`nuevo.mjs`** y las reglas en `src/sim.js`: puro, a paso fijo, con sucesos en `s.ev`. Un piloto que gane la partida desde el principio: sirve de prueba, de demo y para grabar.
3. **Sala gris jugable**: medidas, alturas y obstáculos en `sim.js`, y que el piloto la termine. El arte no arregla un cuarto aburrido.
4. **Luz antes que detalle**: sol, vitral y velas. La mancha más clara tiene que estar donde pasa la acción o en el camino de salida.
5. **Piezas** con `maqueta.js`. Primero las tres que cuentan el lugar, después las que ensucian.
6. **Personajes**: silueta, después color, después poses. Con poses fuertes alcanza; no hay intermedios.
7. **Peso**: pausa de golpe, sacudón, estrella, pedazos, sonido. Todo sale de los sucesos de la sim.
8. **Revisión** (abajo). No se saltea.

## Revisión

1. `tira.cjs` sobre los momentos clave (golpe, salto, muerte) con `--cada 0.083`. Se miran **al menos el 90 % de los cuadros** del clip: los defectos viven en uno o dos cuadros.
2. Una captura al lado de las referencias, y `mide.py` a las dos. Compara elemento por elemento: silueta, piso, ventanas, luz, vegetación u objetos, bordes.
3. Anota tres defectos concretos, corrígelos y vuelve a capturar. Mínimo tres vueltas por sala o personaje.
4. Teclado real, dedos reales (844×390 y 390×844) y las tres variantes.

Di qué revisaste y qué no. Si algo quedó mal, va en el mensaje: "resuelto" solo después de verlo.

## Límites

- Las referencias son para estudiar técnica (paleta, contorno, encuadre, ritmo). Los personajes, nombres y logos de otros no se copian.
- "Indie" no quiere decir modelos flojos: quiere decir un estilo que se reconoce de lejos.
- Un juego sin las tres cosas (verbo claro, algo que castiga, lugar con historia) no pasa a arte.
