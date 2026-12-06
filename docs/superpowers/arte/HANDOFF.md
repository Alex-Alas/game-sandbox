# BLUNDER! — identidad visual (F5): handoff para retomar en otra sesión

> **Cerrado el 2026-12-06: Alex eligió PIXEL** («implementa el estilo de pixel en el juego de un sólo»; GDD DD-42). Quedó integrado junto con
> el resto de la rama: pixel es el estilo por defecto, el gris queda detrás de `?estilo=gris` y se borró el código de MAQUETA, PINTADO y TINTA
> (sus capturas y fichas quedan acá como registro). Lo que se hizo al cerrarlo: paleta sin señales para todo lo que no es aviso (el borde del
> héroe ya no cae en BLANCO), respaldo de 8 bits sin búferes HalfFloat, número de la vida legible y el arnés de capturas sin rutas fijas.
> El estado vigente está en CLAUDE.md (sección BLUNDER!); lo que sigue es historia de la exploración.

Escrito el 2026-12-05. Rama `claude/blunder-arte` (sale de `claude/blunder-f3`, commit `74fdf05`), **sin PR** (Alex no lo pidió).
Todo lo de acá está subido a esa rama; lo que no está en el repo se dice abajo («Fuera del repo»).

## 0. Lo que pidió Alex (para no perder la intención)

1. «Trabaja en la identidad visual del juego, podavo. Podes inspirarte de las imágenes de referencia q he adjuntado, pero te recomiendo
   experimentar con **al menos 3 estilos diferentes** y me mostres **imágenes para poder compararlos**.» Las tres referencias están en
   `refs/`: diorama low-poly de sanatorio, mazmorra pintada en diorama y templo en pixel art oscuro.
2. Con la skill `arte-2d-gran-produccion` y su librería de efectos: «más sazón». Que **el texto no cubra demasiado de la pantalla**. Que la
   **telegrafía de los ataques** vaya acompañada de **animaciones acordes**.
3. Después: «Acorta» (tiempos) y «decime cuánto falta». Por último pidió subir lo hecho al repo y este handoff.

**Supuesto que nadie confirmó con Alex:** «el juego» no se nombró; asumí **BLUNDER!** (`games/blunder`, hoy en gris; F5 es la fase de arte).
Preguntarle antes de seguir si es ese.

Restricciones de diseño que valen para todo:
- DD-03: «el arte es mazmorra, no tablero». DD-04 (GDD): 3D pixelado con el pipeline de GRISÚ es el candidato de partida. Una recomendación
  que se aparte de DD-04 **la decide Alex**, no la sesión.
- La legibilidad del juego va primero. Colores de los calcos de aviso **reservados** (no se decoran con ellos): BLANCO `#f4f1e8`, ROJO `#ff3b30`,
  MORADO `#b06aff`, DORADO `#f2c14e`, ROTO `#ffd23f`, CELESTE `#7fd8ff`, NARANJA `#ff7a1c`, AZUL `#6f8cff`.
- Tiene que andar en un teléfono de 844×390 acostado y con costo móvil bajo.

## 1. Estado

| Pieza | Estado | Dónde |
|---|---|---|
| **Presupuesto de texto** (núcleo común) | Hecho. 106 fallas → 0 en la escena 10; en teléfono el toque más grande pasó de 8,53 % a 2,34 % de la pantalla y el sello de 88 % a 5,5 % | `hud.ts`, `index.html`, `touch.ts`, `fullscreen.ts`, `PRESUPUESTO-TEXTO.md`, `tools/arte-texto.cjs` |
| **Anticipación** (núcleo común) | Hecho y mirado (escena 11a). Pura, testeada | `src/anim.ts`, `render.ts` (`drawFoe`, `bindParts`, `tells`), `tests/anim.test.mjs`, `capturas/telegrafia/` |
| **Impactos** (núcleo común) | **Casi**: `fx3d.ts` completo y conectado a `render.ts`, 11 tests, vueltas 0–2 hechas y miradas. **Faltó** la corrida final completa (escenas 01–09, 11, 12), revisar 01/02/03b/08/11 y ajustar números en el BRIEF | `src/fx3d.ts`, `tests/fx3d.test.mjs`, `progreso/progreso-impactos.md`, `capturas/impactos/` |
| **MAQUETA** (sanatorio low-poly, ref. 1) | Hecho según su agente: ficha, texto 0 fallas, 11a verificada, consola limpia | `src/estilos/maqueta.ts` + `maqueta/`, `fichas/maqueta.json`, `capturas/maqueta/` |
| **PIXEL** (templo pixel, ref. 3, pipeline estilo GRISÚ) | Hecho según su agente: ficha, texto 0 fallas, 8 señales exactas, consola limpia | `src/estilos/pixel.ts` + `pixel/`, `fichas/pixel.json`, `capturas/pixel/` |
| **PINTADO** (mazmorra pintada, ref. 2) | **Incompleto.** Hay código (8 archivos) y 5 capturas de la primera vuelta; el límite de uso cortó al agente: sin ficha, sin `perf.json`, sin auditoría de texto (10), sin 11a, sin segunda vuelta de crítica | `src/estilos/pintado.ts` + `pintado/`, `capturas/pintado/` |
| **TINTA** (cuarto estilo, extra) | **Descartado por ahora** (para acortar). Solo `tinta/lienzos.ts` y un esqueleto `tinta.ts`; no tiene ficha. Ofrecérselo a Alex después | `src/estilos/tinta*`, `progreso/progreso-estilo-tinta.md` |
| Comparación final + recomendación | **No hecha** | — |

Verificado antes de subir: `npx tsc -p tsconfig.json --noEmit` limpio y `node --test games/blunder/tests/*.test.mjs` **92/92**.
Prueba de humo en el árbol ya unido (estilos + impactos, escenas 01 y 11): ver §3.

Números medidos en escena 09 (SwiftShader: sirven para **comparar**, no son tiempos de un teléfono; la máquina estaba compartida y el ms es ruidoso):

| | escritorio llamadas / triángulos / ms | teléfono 844×390 llamadas / triángulos / ms |
|---|---|---|
| gris (línea base) | 92 / 3,8 k / 9,9 | 73 / 1,7 k / 4,9 |
| maqueta | 55 / 5,1 k / 4,1 | 33 / 4,2 k / 4,3–5,7 |
| pixel | 84 / 8,6 k / 6,6 | 64 / 7,1 k / 6,2 |
| pintado | sin medir | sin medir |
| + impactos (`fx3d`, sobre gris) | +2 llamadas; tope 160 partículas; mejor de 3: 3,1–4,3 ms con y 4,4–5,0 sin (ruido) | +2 llamadas; 4,0–5,0 con y 4,0–4,5 sin |

## 2. Cómo correr y capturar

- Juego: `npm run dev` y abrir `/games/blunder/?estilo=gris|pixel|maqueta|pintado|tinta` (también `localStorage`). `__blunder.estilos()` lista los ids,
  `__blunder.estilo` es el activo, `__blunder.elenco(true)` pone las 19 piezas en filas para compararlas, `__blunder.start(sala, seed, clase)`.
- El registro (`src/estilos/index.ts`) es **perezoso**: solo se importa el archivo del estilo activo; si falla, el juego cae al gris con `console.error`. Así
  un estilo roto no tumba a los demás. Ganchos de un estilo (`tipos.ts`): `mat(color, rol)` (roles pieza/heroe/muro/piso/prop/oro), `sala`, `luces`,
  `modelo`, `listo`, `cuadro`, `dibujar`, `tamano`, `css`, `fondo`, `antialias`. Los pilares llevan `userData.pilar`; las partes animables, `userData.rol`.
- Capturas deterministas (reloj congelado, mismas escenas y semillas): `games/blunder/tools/arte.sh <estilo> <puerto> <salida> [01,05,...]` desde la raíz del
  worktree. Levanta vite solo y usa `flock /tmp/arte.lock` (**un solo Chromium** a la vez: la máquina tiene poca RAM). `arte.sh stop <puerto>` lo apaga.
  Escenas: 01 pelea Alfil, 02 pelea Caballo, 03/03b Dama, 04 elenco (04a-c por filas), 05 sala entera, 06 sala limpia, 07 título, 08 teléfono 844×390 ×2,
  09 costo (`perf.json`), 10 auditoría de texto (`texto.json`; sale con código 3 si hay fallas), 11 telegrafía (hojas 11a–f), 12 galería de impactos (12a nacimiento,
  12b pico, 12c final, 12d/12e golpes reales).
- **Ojo**: guardar un archivo de `src/` con vite abierto recarga **todas** las páginas, también la que se está capturando. No editar `src/` mientras corre una captura
  (los archivos de un estilo que no es el activo no recargan la página). `tsc` con `flock /tmp/tsc.lock` (poca RAM).
- Lo que el arnés necesita y **no está en el repo**: `playwright-core` en `/home/alx/.cache/blf3-pw`, el headless shell de
  `/home/alx/.cache/ms-playwright/chromium_headless_shell-1255` y sus libs en `/home/alx/.cache/blf3-libs` (rutas fijas en la cabecera de `tools/arte-shots.cjs`).
  Es la misma receta de la memoria «Playwright en el homelab»; en otra máquina hay que ajustar esas rutas.

## 3. Prueba de humo del árbol unido

Después de unir los archivos de estilo (que se hicieron en una copia sin los impactos) con el núcleo (que ya tiene los impactos conectados), se corrieron las escenas **01 y 11**
de **maqueta, pixel y pintado** con `arte.sh`: los tres cargan, **consola limpia**, y las hojas de telegrafía (11a–f) se dibujan con los calcos y la anticipación en cada estilo
(mirada la 11a de los tres lado a lado). Los tres se distinguen claramente entre sí. **Qué NO se verificó todavía**: las escenas 02–10 y 12 sobre el árbol unido (en especial los
efectos de impacto con la paleta cerrada de pixel), ni el costo (09) ni el texto (10) de pintado.

## 4. Lo que falta, en orden

1. **Confirmar con Alex** que «el juego» es BLUNDER! (§0).
2. **Terminar PINTADO** (el agente se cortó). Con el árbol ya unido se puede trabajar directo en este worktree (antes se trabajaba en una copia para no chocar con el núcleo):
   dos vueltas captura → crítica → corrección, corrida 01–11 una sola vez al final, `perf.json`, `texto.json` en 0 fallas, 11a mirada, ficha como las de `fichas/`.
   Ojo: `progreso/progreso-estilo-pintado.md` está viejo (dice «nada aún» aunque ya hay código y capturas); no sabemos con precisión hasta dónde llegó el agente, así que
   mirar primero las capturas y correr la escena 10 y la 11a antes de decidir qué rehacer.
3. **Cerrar IMPACTOS**: corrida final completa (01–09, 11, 12), mirar 01/02/03b/08/11 con cada estilo (sobre todo **pixel**, que dibuja con render target y paleta cerrada:
   verificar que las partículas no se cuantizan a un color de señal ni se pierden) y actualizar los números del BRIEF si cambian.
4. **Integración por estilo**: `for e in gris maqueta pixel pintado; do games/blunder/tools/arte.sh $e 5200 /home/alx/blunder-arte-out/final/$e; done` y revisar consola, texto (10) y 11a de cada uno.
5. **Hojas comparativas** para Alex: una página HTML (Playwright) o `ffmpeg hstack` con los estilos lado a lado en las escenas 01, 04 (elenco), 05, 08 (teléfono), 11a (telegrafía) y 12 (impactos), a
   1280 px de ancho. Se mandan con `SendUserFile`. Es el entregable que él pidió.
6. **Crítica y recomendación** (la hace la sesión, con criterios): legibilidad de los avisos y siluetas a 844×390, identidad frente a la referencia, costo móvil, escalado a los 4 actos
   (las fichas describen cómo cambia la paleta por acto: ninguno está implementado más que las Criptas), costo de producción, coherencia con DD-03/DD-04. Decidir con Alex si se sale de DD-04.
7. Opcional: **TINTA** (cuarto estilo) si Alex lo quiere; el diseño está en `progreso/progreso-estilo-tinta.md`.
8. Cuando Alex elija estilo: llevarlo al GDD (decisión DD nueva), dejar solo ese (o `gris` + ese) y borrar los demás, y pasar `CLAUDE.md` de «en curso» a lo definitivo.

## 5. Lo que ya sabemos de cada estilo (de sus fichas; son afirmaciones de los agentes, verificarlas al mirar)

**MAQUETA** (`fichas/maqueta.json`): vacío negro, losas teal-verdoso en damero (apenas visible: 1,27:1 entre losas, a propósito), muros de atrás altos con ventanales y los de adelante cortados, utilería
de sanatorio solo en dos muros, tira de LED, héroe **ámbar como único acento cálido**, sangre carmesí apagada (nunca el ROJO de señal). Caras planas (`flatShading` + color por vértice), 3 luces sin ninguna puntual,
sin post-proceso. Lo más barato y lo más legible (señales sin tocar: BLANCO 6:1, CELESTE 4,4:1 sobre el piso). Débil: más sombrío que la referencia, piezas grises de poco croma, ROJO de poca alfa que queda
pardo sobre teal, deja mucho negro en el teléfono acostado. Solo implementado el acto de las Criptas.

**PIXEL** (`fichas/pixel.json`): ~315 px de alto ampliado a factor entero (vecino más cercano), contorno de 1 px, paleta cerrada cuantizada en OKLab con tramado Bayer, las 8 señales son entradas exactas de la
paleta, cámara anclada a la rejilla de píxeles (sin temblor). Es lo más cercano a DD-04 / GRISÚ. Débil: en el charco de un brasero ROJO y NARANJA quedan a ΔE ≈ 17 del ámbar (se apoyan en el borde de tinta y el tramado),
las piezas pierden forma a esa resolución (Peón/Sabueso se parecen), triángulos 2,3× (escritorio) y 4,2× (teléfono) del gris, necesita WebGL2 con HalfFloat renderizable (si no, cae al gris), `scene.background` debe ser `null`.
Riesgo anotado: el contorno claro del héroe cuantiza a BLANCO exacto; moverlo a la entrada `HEROE #e0dae6`.

**PINTADO**: sin ficha. Plan del agente (en `progreso/progreso-estilo-pintado.md`): bloques redondeados con oclusión ambiental en el color de vértice, piso Voronoi con musgo y grietas solo cerca de paredes,
`MeshToon` con rampa suave + luz de borde, luz hemisférica fría + sol frío (única sombra) + 3 antorchas ámbar sin sombra, viñeta y grano. En la captura 01 (`capturas/pintado/`) se ve piedra empedrada con musgo.

## 6. Trampas aprendidas (para no repetirlas)

- **El tope de uso de 5 h de la cuenta** cortó los workflows dos veces (a las 20:47, a la 01:15 y otra vez a media mañana del 5/12, con reinicio a las 12:40 de El Salvador). Un agente que corre cuando salta devuelve `null` y deja sus archivos parciales. Conviene
  **lanzar de a poco** (2–3 agentes), pedir a cada uno que escriba su avance en `progreso/` y no esperar que un workflow largo sobreviva; retomar con las notas, no de cero.
- **Una sola Chromium** (RAM ~1 GB libre) y **tsc bajo `flock`**. `/tmp` de este equipo es RAM: lo importante se copió acá.
- Los scripts de los workflows están en `workflows/` (`blunder-estilos.js`, `blunder-impactos.js`, `blunder-nucleo-sazon.js`; lo de «CONTINUACIÓN» es la nota que se les pasó al retomar). **Rutas viejas**:
  `blunder-estilos.js` manda a los agentes a trabajar en `/home/alx/game-sandbox-arte-estilos` (una copia suelta, sin git, que ya no hace falta: los estilos están unidos acá) y a usar el puerto 5201. Para
  relanzar, cambiar esa ruta por la raíz del worktree y el puerto por 5200. Se invocan con la herramienta `Workflow` y `args` = lista de ids (`["pintado"]`). `blunder-impactos.js` ya apunta a este worktree.
- `clock.pauseAt: Cannot fast-forward to the past` sale a veces al abrir la página: `arte-shots.cjs` reintenta 3 veces. `sleep N && cat` está bloqueado por el entorno: usar `run_in_background` o `Monitor`.
- No usar `?` / `!` ni el ROJO de señal como adorno del piso; no meter `font-size: 0` en textos del HUD (la auditoría mide 0 px y falla: pasó en el logo de pixel).

## 7. Fuera del repo (por si se necesita)

- `/home/alx/game-sandbox-arte-estilos/`: copia suelta con los archivos de estilo (ya unidos acá) y `src/estilos/tinta/lienzos.ts`. Se puede borrar.
- `/home/alx/blunder-arte-out/{maqueta,pixel,pintado,texto}/`: capturas a tamaño completo (~90 MB). En el repo solo hay JPEG a 1280 px de las escenas clave en `capturas/`.
- `/tmp/arte/`: RAM; se pierde al reiniciar (lo útil ya está en `progreso/`, `fichas/` y `capturas/`).
