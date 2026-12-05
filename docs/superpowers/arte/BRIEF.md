# BLUNDER! — identidad visual: exploración de estilos (brief para quien dibuja un estilo)

Pedido de Alex (2026-12-04): trabajar la identidad visual del juego, inspirándose en tres imágenes de referencia, y
**probar al menos 3 estilos distintos mostrando imágenes para compararlos**. Todo lo que sigue es para que cada estilo
salga del juego real (Three.js, cámara ortográfica isométrica), no de una maqueta aparte.

## 1. El juego en lo que importa al arte

- Roguelite isométrico de oleadas. Cámara **ortográfica fija** (azimut 45°, elevación ~52°, ~12 m de alto de vista, sigue
  al héroe). Cada sala es una **maqueta de 24 × 16 m que flota en la oscuridad** (paredes de atrás altas, las de adelante
  bajas para ver adentro, cuatro pilares). Se juega en el **teléfono acostado (844 × 390)** y en escritorio.
- El rival es **el Contrincante**, un jugador de ajedrez que reparte *material*: muertos, bestias y autómatas. Dos clases:
  **el Alfil** (lento, guardia, parry) y **el Caballo** (embiste y salta). Piezas (en `render.ts → foeModel`): peon, sabueso,
  morterista, brote, flor, caparazon, tirador, colgada (con corona), erizo, fatuo, ancla, verdugo, enjambre, fintero,
  escudero, brasero, tambor, carcelero, y la dama (jefe).
- **DD-03: «el arte es mazmorra, no tablero».** El ajedrez asoma en detalles (losas alternadas, una silueta de pieza en un
  relieve, la corona, las clases), nunca como disfraz de tablero. **DD-04** (decidida antes de esta exploración): 3D
  pixelado con el pipeline de GRISÚ; salas como maquetas flotando en negro. Esta exploración puede confirmarla o
  contradecirla: por eso se prueban otras.
- Actos (cada uno con su paleta): **Criptas** (antorchas azules; es el único jugable hoy), Pantano (musgo verde ácido),
  Sanatorio (cian con charcos rojos), Ciudad quemada (negro y amarillo). Final: la mesa del Contrincante.

## 2. Las tres referencias (están en `docs/superpowers/arte/refs/`; mirálas con Read)

1. `ref-1-sanatorio-maqueta.jpg` — sala de sanatorio como **maqueta isométrica low-poly**: vacío negro alrededor, losas
   cian/teal en damero con cruces pintadas en el piso, luz fría que entra del lado de la pared, paredes con la cara de
   adelante cortada, camas y muebles de **facetas lisas**, un solo acento cálido (el personaje amarillo/rojo) y un charco
   de sangre roja. Formas simples, siluetas claras, luz de borde.
2. `ref-2-mazmorra-pintada.jpg` — **mazmorra isométrica «pintada a mano»**: bloques de piedra gordos y biselados, textura
   pintada, velas/antorchas con charcos de luz anaranjada contra una piedra fría azul-gris, musgo verde, cajas de madera,
   escaleras, fondo azul marino. Formas redondeadas, «pufosas», muy legibles.
3. `ref-3-templo-pixel.jpg` — **pixel art** cenital de un templo oscuro: azul-violeta casi negro, losas con textura fina,
   dos braseros que dibujan charcos cálidos, un altar dorado al centro, cientos de vasijas como relleno. Estructura de
   valores: entorno muy oscuro + **luz cálida focal**.

## 3. Cómo se arma un estilo (sistema de estilos ya hecho; NO lo cambies)

`games/blunder/src/estilos/tipos.ts` define `Estilo`; `render.ts` le pide cosas en puntos fijos y lo que no definas queda como
en la prueba en gris. Leé `tipos.ts`, `gris.ts` y `render.ts` (sobre todo `buildRoom`, `foeModel`, `View.sync`, `drawFoe`).
Se elige con `?estilo=<id>` (por ejemplo `/games/blunder/?estilo=pixel`). El registro (`index.ts`) importa **solo** el
archivo del estilo activo: tu archivo tiene que exportar (con nombre o `default`) un objeto `Estilo` con tu `id`. Si no
compila o no carga, la consola lo dice y el juego cae al gris.

- `mat(color, rol)` — material de cada cuerpo (`rol`: pieza, heroe, muro, piso, prop, oro). Tiene que exponer `color`,
  `emissive` y `emissiveIntensity`: **render.ts enciende `emissive` con los avisos** (BLANCO, ROJO, MORADO, ROTO, destello de
  golpe). MeshToon/Standard/Lambert/Phong sirven. Un ShaderMaterial propio tiene que ofrecer esos tres campos.
- `sala(v)` — reemplaza el armado de la sala (piso, losa, paredes, pilares, antorchas, props). Todo cuelga de `v.root`. Se
  usan `W`, `H`, `PILLARS` de `sim/arena.ts` (los pilares son colisión: no los muevas). **Marcá cada malla de pilar con
  `o.userData.pilar = true`**: la vitrina del elenco (escena 04) esconde los pilares con esa marca. Devuelve
  `{ update(t, dt) }` si algo se anima (llamas, polvo).
- `luces(v)` — reemplaza las luces (`v.scene`, `v.sun`, las antorchas son PointLight).
- `modelo(v, id, g, body)` — se llama por cada pieza y por el héroe ya armados: sumales detalles (ojos, brasas, contorno de
  casco invertido, runas, pequeños accesorios) **sin cambiar tamaño ni silueta base ni la hitbox** (la sim manda).
- `dibujar(v)` — reemplaza `renderer.render` (post-proceso: render a baja resolución, contorno, paleta, bloom, viñeta…).
  `tamano(v, w, h)` avisa de los cambios de pantalla. `listo(v)` corre una vez; `cuadro(v, s, dt)` cada cuadro.
- `css` — CSS extra con `body[data-estilo="<id>"]` para el HUD (`#hud #bars .bar #eval #table #banner #toast #stamp #notes`),
  las pantallas (`#title #pause #clear #dead`, botones `.big`, `.cls`) y el logo **BLUNDER!**. Las fuentes son las del
  sistema o `@font-face` de archivos que ya estén en el repo (`public/hub/fonts/`); nada de red.
- `fondo`, `antialias` — del renderer.

**Reglas**
1. Solo editás **tu** archivo `src/estilos/<id>.ts` y, si querés partirlo, archivos nuevos en `src/estilos/<id>/`. No toques
   `render.ts`, `main.ts`, `index.ts`, `tipos.ts`, la sim ni el HTML. Si algo no se puede con los puntos de enganche,
   usá los campos públicos de `View` (`v.scene`, `v.root`, `v.cam`, `v.renderer`, `v.hero`, `v.decals`…) desde `listo`/`cuadro`,
   y si de verdad hace falta un gancho nuevo, decilo en el informe en vez de hackearlo.
2. TypeScript con sintaxis borrable (sin `enum`/`namespace`), imports con extensión `.ts`. Comentarios en español.
3. Otros estilos se están haciendo **al mismo tiempo en el mismo árbol**: no hagas `git add/commit/stash/checkout`
   (el commit lo hace quien coordina) y no borres nada que no sea tuyo. `npx tsc --noEmit -p tsconfig.json` te sirve, pero
   mirá solo los errores de tus archivos (los de otros estilos no son tuyos).
4. Nada de assets binarios nuevos: texturas por Canvas 2D / shaders / geometría. (Un estilo que dependa de arte hecho
   a mano tiene que decirlo en el informe: es parte de su costo.)

### Anticipación: la pose de cada pieza (`src/anim.ts`; ya hecha, NO la cambies)

Cada pieza **anticipa antes de golpear**: se retrae contra el golpe, tiembla cada vez más, golpea de golpe (estirada) y recobra
(las pesadas, más lento). La pose sale de **una función pura**, `animFoe(...)` (`src/anim.ts`), que solo mira el estado de la
sim (`f.st`, los cuadros desde que entró, `f.wn` y `windF`): no guarda estado, no toca la sim y no mueve la hitbox ni el calco
del piso (el cuerpo se corre a lo sumo 0,45 m de `f.x/f.y`). `render.ts` la aplica a `v.g` y a sub-partes con **marca**:
`o.userData.rol`. Todo lo que tu estilo cuelgue de `v.g` (en `modelo()`) **se mueve solo con la pose**; no hace falta que lo animes.
Si tu estilo **reemplaza** una de las partes marcadas, ponele la misma marca al nodo nuevo (se vuelve a buscar después de
`modelo()`); si la marca falta, esa parte no se anima (el cuerpo sí) y nada se rompe.

| `userData.rol` | pieza | qué hace la pose | notas |
|---|---|---|---|
| `tubo` | Morterista | el tubo se levanta a apuntar | también de ahí sale el humo |
| `arma` | Tirador, Verdugo, Fintero | el arma apunta y sube (Tirador); el hacha sube por encima del hombro y cae (Verdugo); el puñal amaga alto (Fintero) | el pivote es la mano |
| `filo` | Verdugo | (de ahí salta la chispa) | va dentro de `arma` |
| `petalos` | Flor | se abren con la vuelta | un grupo, sin escala propia |
| `cupula` | Caparazón | vibra al avisar y salta al golpe | |
| `llama` | Fuego Fatuo | se contrae y titila | |
| `alas` | Enjambre | zumban | |
| `escudo` | Escudero | se echa atrás y embiste | |
| `ancla` | Ancla | se alza y cae | |
| `brasas` | Brasero | crecen y se encienden; de ahí salen las brasas | |
| `palos`, `tambor` | Tambor | redoblan a ritmo creciente | |
| `brazos` | Carcelero | se estiran y se cierran | |
| `brazo` | Dama | el barrido, la embestida y el agarre | |
| `corona` | Colgada | (sin pose propia; sigue girando) | |

Además salen **partículas ("tells")** del mismo pool de `burst` (≤ 2 por pieza y por cuadro): polvo del Sabueso y de la Dama,
chispa del hacha, humo del tubo y del Tirador, brasas del Brasero, motas de la Flor, polvo del golpe del Ancla. Son de color
neutro o del propio material, **nunca el color exacto de una señal del piso**; tu estilo no tiene que hacer nada con ellas.
Revisión: escena `11` (abajo).

### Impactos: partículas, sombras y peso de los golpes (`src/fx3d.ts` + `View.onEvents`; ya hecho, NO lo cambies)

Un golpe ya no es «cubitos que saltan»: es la receta de la skill (`vfx-y-game-feel.md`) llevada a Three.js. Todo son **formas dibujadas por shader**
que nacen de golpe y se **erosionan** (no brillos que se desvanecen), y todo sale **en el mismo cuadro** del evento: estallido + estrella + aro +
chispas + brasas (+ escombros y una mancha en el piso si es pesado). Dos mallas compartidas, `name = 'fx3d'` (no las escondas ni las reemplaces):
**el aire** (1 llamada, tope **160 vivas** en un solo pool que comparte con los «tells» de las piezas; lleno, la nueva pisa a la más gastada) y
**el piso** (1 llamada, tope 40 calcos: sombras de contacto + a lo sumo 8 manchas, `renderOrder 1`: **debajo** de los calcos de aviso, que quedan enteros).

| Tipo (`TIPO.*`) | Forma y comportamiento | Dónde sale |
|---|---|---|
| `CHISPA` | aguja alargada en su velocidad, punta clara; cae y rebota una vez | todo golpe |
| `POLVO` | bocanada con borde de tinta y lado en sombra; se infla y se **erosiona** con ruido | golpes medios y pesados, aterrizajes, tells |
| `ESCOMBRO` | polígono anguloso con tinta y caras con luz; rebota y se asienta | pesados, muertes, estampes |
| `ESTRELLA` | destello de 4 puntas (0,15 / 0,20 / 0,25 s) con núcleo blanco; las puntas se acortan | todo golpe |
| `BRASA` | núcleo duro + halo que titila (aditiva); sube | pesados, fuego, celebraciones |
| `LINEA` | trazo fino que se come desde la cola | salto, DIAGONAL, embestida del Sabueso y la Dama, piezas lanzadas |
| `ARO` / `ONDA` | anillo de frente que se afina y se erosiona / el mismo, tendido en el piso (trazo fino en metros) | golpes; los `wave()` de siempre (ya no gastan calcos) |

Tres **pesos** (`PESOS` en `fx3d.ts`) escalan número de partículas, tamaño, sacudón, destello de la víctima, aplastamiento y **hitstop visual**
(2 y 4 cuadros en medio y pesado; hasta 5 en lo más grande; es solo del render: congela partículas y el cuerpo de la víctima, **no** la sim ni los
calcos de aviso ni al héroe). El sacudón mueve la imagen (no gira la cámara) con dos senos por eje (83/51 y 71/39 Hz), nunca ruido por cuadro;
`view.shake` es la amplitud. Los golpes pesados y los aterrizajes (la Dama, el pisotón) dejan **grietas o una mancha oscura** que se apaga en ~1,7 s. Bajo el héroe y cada pieza hay una **sombra de
contacto** blanda que se achica con la altura. Los colores de señal no se usan para decorar el piso: el piso lleva solo oscuro y tenue.

**Para los estilos:** `v.fxEscala` (1 por defecto) multiplica la **cantidad** de partículas de impacto (en el teléfono, `innerWidth < 900`, además ×0,6 y los
tamaños ×1,2); un estilo con poco presupuesto lo baja en `listo()`. Las partículas son del aire y se dibujan con el resto de la escena: si tu `dibujar`
pasa por un render target, salen con tu paleta y tu contorno como todo lo demás. Revisión: escena `12` (galería de las 35 recetas en 3 instantes
-nacimiento 0,03 s, pico 0,12 s, final 0,45 s- y dos golpes reales, escritorio y teléfono); costo en la `09` (`*_sin_fx` = lo mismo con estas dos mallas apagadas).

## 4. Lo que NO se puede romper: legibilidad del juego (criterio nº 1)

Los avisos son **calcos en el piso** (`MeshBasicMaterial` transparente, `renderOrder 2`) con el idioma del juego:
BLANCO `#f4f1e8` se para o se corta, ROJO `#ff3b30` se evita, MORADO `#b06aff` agarra, DORADO `#f2c14e` oportunidad
(ROTO `#ffd23f`), CELESTE `#7fd8ff` la Calma / el parry, NARANJA `#ff7a1c` fuego, AZUL `#6f8cff` el campo del Ancla.
Esos **colores de señal están reservados**: el escenario no puede usar el mismo tono con saturación parecida cerca de
donde van los avisos (el piso es lo más delicado). Con post-proceso (paleta, cuantización, bloom, tonemapping) los
colores de señal tienen que **sobrevivir reconocibles** y seguir distinguiéndose entre sí (ROJO vs NARANJA vs MORADO;
BLANCO vs CELESTE). Además: el héroe tiene que destacar siempre de lo que lo rodea; las piezas se distinguen por
silueta aun en miniatura; y todo se lee en **844 × 390**. Un estilo bonito donde no se lee el aviso **falla**.

Presupuesto móvil (teléfono medio): pocas llamadas de dibujo, nada de decenas de luces con sombra, post-proceso barato
(pocas pasadas a resolución interna ≤ pantalla), texturas chicas. Anotá lo que cueste.

Presupuesto de texto en pantalla: el centro es del héroe y de los avisos del piso, así que el texto del HUD tiene tope de área
(permanente ≤ 3 % en escritorio y ≤ 4 % en el teléfono; un aviso ≤ 1,8 % / 2,5 %, en 2 líneas como mucho y fuera de la zona de
juego; un sello ≤ 6 % y menos de 1,2 s en el centro) y letra mínima de 11 px. Tu `css` puede cambiar tipografía, color y forma, no
superar esos topes. Audítalo con la escena 10: `games/blunder/tools/arte.sh <id> <puerto> <salida> 10` mide el estilo real
en 1280×720 y 844×390 con toque y escribe `texto.json` (0 fallas = pasa; sale con código 3 si falla). Tablas, lectura del JSON
y cambios hechos al HUD en `docs/superpowers/arte/PRESUPUESTO-TEXTO.md`.

## 5. Herramientas

- Capturas: `games/blunder/tools/arte.sh <id> <puerto> <salida> [escenas]` (servidor `npm run dev` propio de cada puerto; un
  solo Chromium a la vez en toda la máquina por `flock`: puede esperar turno; la máquina tiene poca RAM, **no abras otro
  Chromium ni otro `vite` por tu cuenta**). Escenas: `01` Alfil en la sala 3, `02` Caballo en la sala 4, `03` la Dama
  (entrada y embestida), `04` el elenco de todas las piezas sin pilares (y `04a/b/c`, una fila de cerca cada una), `05` la sala entera sin nadie, `06` sala
  limpia con premios y puertas, `07` título, `08` teléfono 844 × 390 con toque, `09` costo (JSON `perf.json`: ms por
  cuadro bajo SwiftShader —solo sirve para comparar estilos entre sí—, llamadas, triángulos). `11` la **telegrafía**: una grilla con el `drawFoe` real (filas = las piezas que atacan, columnas = reposo / aviso 33 % / 66 % / 100 % / golpe / recobro, de perfil), en hojas `11a`…`11f`; `TELE_ROWS=4,9` agrega la fila 4 y la 9 de cerca (`11z-*`); ahí se ve que cada pieza lee «anticipa → golpea → recobra» y que el calco coincide con el golpe. `12` la **galería de impactos** (ver «Impactos»): `12a-nacimiento`, `12b-pico`, `12c-final` y los golpes reales `12d`/`12e`. Con `--solo 01,05` corrés
  solo esas. Una corrida completa tarda unos minutos: usá subconjuntos mientras iterás y la completa al final.
- Mirá cada PNG con la herramienta Read. Compará contra las referencias. **Sé crítico**: si algo no se lee o no se parece
  a lo que querías, arreglalo antes de informar; no entregues capturas que no te convenzan.
- Salida final en `/home/alx/blunder-arte-out/<id>/` (se crea sola con el tercer argumento de `arte.sh`).
- Consola: el script imprime los errores de consola (shaders que no compilan, etc.). Tienen que dar «consola limpia».

## 6. Qué entregar (informe estructurado + archivos)

Un estilo es una **identidad**, no solo un filtro: además del aspecto 3D, definí (en el código y en el informe) la paleta
(con roles: piedra, luz, acento, señal), el logo/título y el HUD con su CSS, y cómo se vería cada acto con otra paleta
(una línea por acto; no hace falta implementarlo). Antes de informar corré **todas** las escenas y revisá la consola.
