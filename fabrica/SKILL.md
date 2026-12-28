---
name: fabrica-de-juegos
description: Fábrica de juegos 3D/2.5D estilizados para el navegador (Three.js), con once estilos listos (Maqueta gótica, Tinta callejera, Pesadilla PS1, Catedral roja, Cuento pintado, Medianoche 98, Damero onírico, Píxel al ocaso, Verde enfermo, Barrio a pleno sol y Taller de facetas), generador de juegos, animación stop motion con poses duplicadas y diseño de combate por retos. Úsala siempre que pidan crear un juego, prototipo, sala, escenario, jefe, enemigo o personaje 3D con estilo, sumar un estilo a partir de imágenes de referencia, o mejorar cómo se ve, se anima o se juega uno; también si mencionan SARNA, La Perrera, isométrico gótico, dungeon, PS1, low poly retro, contornos de tinta, cel shading, pixel art 3D, stop motion o animación tipo Megabonk, aunque no nombren esta skill.
---

# Fábrica de juegos

Una base común y once estilos que son solo datos. El objetivo es que cada juego nuevo arranque con nivel visual de producción y que el tiempo se vaya en la idea, no en rehacer el render. El ejemplo a imitar es **SARNA: LA PERRERA** (`games/sarna/` en el repo game-sandbox).

Lee `ESTILO.md` antes de tocar cualquier cosa que se vea. Ahí están las reglas, las medidas y la tabla de síntomas.

## Qué hay

| Ruta | Para qué |
|---|---|
| `kit/variantes.js` | Los once estilos como datos. Cambiar de uno a otro no recarga. |
| `kit/motor.js` | El render: sombra del sol, tinta por identidad de pieza, vitral, haces, velas, niebla, cielos, facetas, óleo, paletas, TV. `creaMotor(lienzo, { sol, sala, vidrio })`; varias escenas con `conjunto()` y `muestra()`. |
| `kit/maqueta.js` | Constructor de salas en una sola malla: `caja`, `muro` con ojivas, `vitral`, `columna`, `velas`, `jaula`, `cadena`, `candelabro`, `estandarte`, `jarron`, `escombro`. |
| `escenas/` | Una escena de muestra por familia de estilos (`ponEscena`), piezas sueltas (pino, torre, farol, ajedrez) y `zonas.js` con lo caminable. |
| `kit/actor.js` | Personajes por poses horneadas con stop motion (`MOV`). `conColores` hace enemigos nuevos sin pesar más. |
| `kit/fx.js`, `kit/sonido.js`, `kit/entrada.js` | Efectos planos con tinta; sonido y música por código; teclado, ratón, mando y táctil. |
| `plantilla/`, `nuevo.mjs` | `npm run nuevo -- <id> "<Nombre>" --estilo <estilo>` crea un juego con combate, tandas, piloto y pruebas, en la escena de ese estilo. |
| `referencias.json` | Qué referencia inspiró cada estilo y qué técnica se tomó de ella. |
| `herramientas/exporta_blender.py` | De un `.blend` animado al formato de poses. |
| `herramientas/tira.cjs`, `mide.py` | Hoja de contactos de una partida (`npm run revisa`) y medición de luz y color contra referencias. |

Sin el repo a mano (por ejemplo en un chat de claude.ai), usa los archivos de esta carpeta: son módulos JS planos que solo necesitan `three`, así que también corren en un artefacto con un importmap. Los modelos de SARNA (`public/sarna/modelos.json`) viven solo en el repo: sin él, `ejemplo/` sirve para leer y el personaje sale de `exporta_blender.py`.

## Cómo se hace un juego

1. **Brief de diez líneas** (`games/<id>/BRIEF.md`): quién eres y qué quieres; el verbo principal; qué te castiga; el estilo; dos familias de color vecinas para el mundo y un acento por personaje; de dónde viene la luz; qué objeto cuenta la historia del lugar; tres referencias y qué técnica se toma de cada una. Si una línea podría servir para otro juego, todavía es genérica.
2. **`npm run nuevo`** y las reglas en `src/sim.js`: puro, a paso fijo, con sucesos en `s.ev`. Un piloto que gane la partida desde el principio: sirve de prueba, de demo y para grabar.
3. **El reto antes que el arte.** Tabla de verbos y qué enemigo niega cada uno (ejemplo: `games/sarna/DISENO.md`). Cada enemigo es una pregunta con una respuesta que conviene, y se presenta solo antes de mezclarlo. Prueba automática: con todos los verbos el piloto gana; con uno solo, no.
4. **Sala gris jugable**: medidas, alturas y obstáculos en `sim.js`, y que el piloto la termine. El arte no arregla un cuarto aburrido.
5. **Luz antes que detalle**: sol, vitral y velas. La mancha más clara tiene que estar donde pasa la acción o en el camino de salida.
6. **Piezas** con `maqueta.js`. Primero las tres que cuentan el lugar, después las que ensucian.
7. **Personajes**: silueta, después color, después poses. Pocas y fuertes: la animación es stop motion (sección 7 de `ESTILO.md`).
8. **Peso**: pausa de golpe, sacudón, estrella, pedazos, sonido. Todo sale de los sucesos de la sim.
9. **Revisión** (abajo). No se saltea.

## Sumar un estilo desde referencias

1. Mira cada imagen y anota técnica, no contenido: paleta, luz, contorno, lente, tamaño del píxel, material. Agrúpalas: un estilo es lo que comparten, no una imagen.
2. Escríbelo en `referencias.json` (qué se toma de cada una) y como datos en `kit/variantes.js`. Si falta una perilla en el motor, agrégala apagada en `BASE`.
3. Dale una escena propia si el lugar es parte del estilo, con su zona en `zonas.js`.
4. Captura al lado de las referencias y corrige elemento por elemento hasta que se note la familia.

## Revisión

1. `tira.cjs` sobre los momentos clave (golpe, salto, muerte) con `--cada 0.083`. Se miran **al menos el 90 % de los cuadros** del clip: los defectos viven en uno o dos cuadros.
2. Una captura al lado de las referencias, y `mide.py` a las dos. Compara elemento por elemento: silueta, piso, ventanas, luz, vegetación u objetos, bordes.
3. Anota tres defectos concretos, corrígelos y vuelve a capturar. Mínimo tres vueltas por sala o personaje.
4. Teclado real, dedos reales (844×390 y 390×844) y el estilo elegido.

Di qué revisaste y qué no. Si algo quedó mal, va en el mensaje: "resuelto" solo después de verlo.

## Límites

- Las referencias son para estudiar técnica (paleta, contorno, encuadre, ritmo). Los personajes, nombres y logos de otros no se copian.
- "Indie" no quiere decir modelos flojos: quiere decir un estilo que se reconoce de lejos.
- Un juego sin las tres cosas (verbo claro, algo que castiga, lugar con historia) no pasa a arte.
