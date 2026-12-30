# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Fábrica de juegos para el navegador: un motor y once estilos compartidos en `fabrica/`, y cada juego en `games/<id>/`. **Las notas de cada juego están en `games/<id>/CLAUDE.md`: leelas antes de tocar ese juego.**

## Comandos

```bash
npm install
npm run dev                                          # Vite en :5173 · portada en / · cada juego en /games/<id>/ (PORT=n para otro puerto)
npm run nuevo -- <id> "<Nombre>" --estilo <estilo>   # juego nuevo que ya se juega (sin argumentos, lista los estilos)
npm test                                             # pruebas de todos los juegos en paralelo; npm test -- <id> … para algunos
npm run typecheck                                    # tsc sobre los juegos en TypeScript (lista en tsconfig.json)
npm run revisa -- <id> tira.jpg --cada 0.083         # hoja de cuadros de una partida, con el dev server andando
npm run artefacto -- <id> <carpeta> "<descripción>"  # junta un juego de la fábrica para un artefacto de claude.ai
npm run build                                        # salida en dist/
```

Una prueba suelta: `node --test games/<id>/tests/<archivo>.test.mjs`. No hay linter. Lo que no tiene pruebas se verifica en el navegador (`.claude/launch.json`, config `sandbox`).

## Arquitectura

- Vite multi-página: todo `games/<id>/index.html` entra solo al build y todo `games/<id>/tests/*.test.mjs` entra solo a `npm test` y al CI (`.github/workflows/prueba.yml`). Assets en `public/<id>/`.
- Lo que sí se registra a mano: la ficha en la portada y su grabación (`GAMES` de `tools/hub-media.mjs`), el `include` de `tsconfig.json` si es TypeScript, y una línea en la tabla de abajo.
- La norma de los juegos nuevos: `src/sim.js` (o `src/sim/`) es pura, a paso fijo y con azar por semilla, y Node la corre sin compilar; lo que se ve y se oye sale de sus sucesos. Un piloto juega solo: es la prueba, la demo y la grabación. `window.__<id>` expone el juego para probarlo sin reloj.
- Comentarios y textos de interfaz en español.
- `master` publica en GitHub Pages. El repositorio es público: las imágenes de referencia de terceros (`public/refs/`) no se suben.

## La fábrica (`fabrica/`)

También es la skill `fabrica-de-juegos` (enlace en `.claude/skills/`). El flujo está en `SKILL.md`, las reglas de estilo, medidas y síntomas en `ESTILO.md`, y `PROYECTO.md` es lo que se pega en un Proyecto de claude.ai. El ejemplo completo es SARNA.

- El kit es JS sin compilar que solo importa `three`: así corre igual en Vite y en un artefacto. No le metas TypeScript ni dependencias.
- `kit/variantes.js`: los once estilos, solo datos (`BASE` + lo que cambia). `escenas/escenas.js`: la escena de muestra de cada uno; `escenas/zonas.js`: por dónde se camina (puro, lo usa la simulación).
- `kit/motor.js`: sombra del sol → escena en baja a dos texturas (color + identidad en el alfa; normal + brillo) → bloom → composición. La tinta sale de comparar identidades (`dat.y`; ≥ 300 = personaje) y profundidad. La geometría fija lleva `position, normal, col, dat(material, id, brillo, variación)`; `userData.sinSombra` no tapa el sol y `tapaSol` solo lo ve el sol. Los colores van como se ven, sin sRGB, y las luces pasan de 1: comprimí antes del contraste o el fuego sale verde. `conjunto()`/`muestra()` cambian de escena sin recargar.
- `kit/maqueta.js` funde la sala en una malla; las losas quedan con el tope en y ≤ 0 para no comerse alfombras y avisos.
- `kit/actor.js`: poses horneadas (formato en `ESTILO.md`), claves `[pose, cuadros a 24/s]`. **Stop motion:** cada pose se duplica y se sostiene `MOV.sosten` de su clave (72 %), y el salto a la siguiente ocupa el resto; `raiz` muestrea giro y avance de los enemigos a 12 por segundo. El desplazamiento de quien juega siempre es suave.
- `referencias.json` dice qué referencia inspiró cada estilo y qué técnica se tomó; `herramientas/referencias.py <carpeta>` arma `public/refs/` para la galería del artefacto.
- Modelos: `herramientas/exporta_blender.py` (cualquier `.blend`) o, para los de SARNA, `games/sarna/arte/v3/exporta.py`.

## Portada (`index.html`)

- «El arenero»: fondo de arena con grano (SVG en el CSS) y una ficha por juego con los colores y el logo de su propia pantalla de título (`.g-<juego>`), así la portada habla bajito y cada juego con su voz. Tipografía Bricolage Grotesque auto-hospedada en `public/hub/fonts/` (recortada a latín y pesos 400–800; licencia OFL al lado). CATAPUM, BANANAZO, FLECHAZO, FILO, CHIBOLAZO, ABISMO, CHISPAZO y DOWNCASTLE son fichas anchas (`.wide`; BANANAZO y FILO con el video a la derecha; DOWNCASTLE, CHIBOLAZO, ABISMO y CHISPAZO dentro de un teléfono, `.phone`, porque se juegan en vertical); HYPERFLOWGEON lleva «En construcción».
- Toda la ficha es el enlace (`.name a::after`). El estilo del logo va en `.logo`, nunca en el `h2` ni en el `a`: un `transform` o `filter` ahí vuelve al título el bloque contenedor del `::after` y la ficha deja de ser clicable.
- Vistas previas a lo Poki: póster `.webp` + loop mudo de 6 s por juego en `public/hub/` (`preload="none"`), en WebM VP9 (los Chromium sin H.264, como el de Playwright, no reproducen MP4) y MP4 H.264 de respaldo para Safari. Un solo video a la vez: con ratón, el de la ficha bajo el cursor o con foco y, si no, el de CATAPUM; en táctil, el de la ficha más visible. Nada con animaciones reducidas ni con ahorro de datos.
- `node tools/hub-media.mjs [juego… | og]` (con `npm run dev`) regraba pósters, loops y `og.jpg` (la imagen al compartir el link). Corre cada juego con un reloj virtual (rAF y `performance.now` controlados) y `Math.random` con semilla: clips fluidos y repetibles aunque el Chromium sin GPU renderice lento. La preparación de cada uno (bots, piloto automático, teclas, semilla) está en `GAMES`; el póster es el primer cuadro del loop y el final se funde con el principio. Ojo: guardar `index.html` con el dev server abierto recarga **todas** las páginas, también la que se está grabando; ELYTRA y FLECHAZO conviene grabarlas contra `npm run build` + `npx vite preview` (`PORT=4173`): tardan (ELYTRA ~30 min, FLECHAZO ~10; WebGL por software) y así editar el código no recarga la grabación.

## Juegos

| Id | Juego | Técnica |
|---|---|---|
| `sarna` | SARNA: La Perrera, pelea por tandas con jefe. **Ejemplo de la fábrica** | Kit de la fábrica |
| `elytra` | Vuelo y circuitos | Three.js + Rapier |
| `downcastle` | Cooperativo vertical con cuerda, online | Canvas 2D |
| `vortice` | Arcade de una mano | Canvas 2D |
| `lucero` | Match-3 por niveles | Canvas 2D |
| `hyperflowgeon` | Movimiento y combate 2.5D (en construcción) | TypeScript, Canvas 2D |
| `catapum` | Brawler con cartas y terreno que se rompe, online | TypeScript, Canvas 2D |
| `bananazo` | Desactivar bombas de a tres, online | TypeScript, Canvas 2D |
| `flechazo` | Rompecabezas de flechas en primera persona | TypeScript, Three.js |
| `filo` | Escaparate de arte 2D entintado | TypeScript, WebGL2 propio |
| `grisu` | Roguelite 2.5D en 3D pixelado (F1) | TypeScript, Three.js |
| `chibolazo` | Pinball roguelite | Canvas 2D |
| `abismo` | Survivor con dash y tiempo lento | Canvas 2D |
| `chispazo` | Microjuegos en paneles neumórficos | DOM + SVG |
| `blunder` | Roguelite isométrico con ajedrez (F3) | TypeScript, Three.js |
| `ascenso` | Movement shooter en un castillo | TypeScript, Three.js |
| `daybreakers` | DRAWN APART: un viaje entre reinos, cada uno con su estilo de dibujo | TypeScript, Three.js |
| `standofflimits` | STAND-OFF-LIMITS: party game de duelos y pretextos en tercera persona, online. El libro de presentación es `libro.html` | Three.js |

CATAPUM, BANANAZO y STAND-OFF-LIMITS usan el servidor de salas de DOWNCASTLE (`games/downcastle/server/`).
