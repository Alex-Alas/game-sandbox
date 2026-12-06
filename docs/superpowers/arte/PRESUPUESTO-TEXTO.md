# BLUNDER! — presupuesto de texto en pantalla

Pedido de Alex (2026-12-04): «medir bien el texto para que no cubra demasiado de la pantalla». Hay un presupuesto por tipo de
texto, un auditor que lo mide en el juego real (escena 10 de `games/blunder/tools/arte-shots.cjs`, código en
`games/blunder/tools/arte-texto.cjs`) y un HUD ya ajustado para cumplirlo. Vale para **todos** los estilos: un estilo puede
cambiar tipografía, color y forma por su `css`, pero no superar estos números (se audita igual que el gris).

Principio: la cámara sigue al héroe, así que **el centro es del héroe y de los avisos del piso** (los calcos BLANCO/ROJO/MORADO/…
no se tocan). El texto vive en los bordes; lo que tiene que pasar por el centro (el sello de un golpe) pasa rápido y suelta
el centro enseguida.

## 1. Los criterios

La «zona de juego» es el rectángulo centrado del **56 % del ancho × 60 % del alto** (x 22–78 %, y 20–80 %). Todos los
porcentajes son de la **ventana completa** y se miden con `getBoundingClientRect()` (DOM) y con los `fillText` del lienzo 2D
del HUD (números y etiquetas de las piezas, botones táctiles). Se mide en **1280×720** y en el **teléfono acostado 844×390
con toque** (DPR 2). Las cifras «real» son el peor caso de las 55 situaciones por pantalla de la corrida final del gris
(`/home/alx/blunder-arte-out/texto/gris/texto.json`).

| Criterio | Qué mide | Escritorio (tope · real) | Teléfono (tope · real) | Por qué |
|---|---|---|---|---|
| Permanente | Lo que no se va nunca en combate: mesa, lectura de la mesa, evaluación, vida y Calma, estado, ficha de enroque, barra de la Dama, y la cabeza de la partida anotada si está plegada. Cajas con fondo cuentan enteras; textos sin caja, lo que ocupan | ≤ 3 % · 1,41 % | ≤ 4 % · 2,39 % | Es el texto que el jugador tiene encima todo el tiempo |
| HUD fijo en la zona | Área del HUD fijo (permanente + partida anotada + jugada del Contrincante + barra del blunder) que cae en la zona de juego | ≤ 0,3 % · 0 % | ≤ 0,3 % · 0 % | El centro no se tapa con texto que no se va |
| Partida anotada desplegada | Su caja, en el lugar por defecto (derecha) | ≤ 3 % · 2,30 % | ≤ 5 % · 4,26 % | Es lo más grande que hay en el HUD |
| Partida anotada a la izquierda | Ídem, en la otra esquina (en el teléfono hay más alto libre: el joystick está más abajo) | ≤ 3 % · 2,30 % | ≤ 6,5 % · 6,43 % | Opción del jugador, fuera del centro |
| Partida anotada arriba | Ídem, arriba al centro | solo se informa | solo se informa | Opción del jugador que entra a la zona por diseño: se mide, no se juzga |
| Aviso (toast) | Caja del aviso con fondo | ≤ 1,8 % · 1,20 % | ≤ 2,5 % · 2,34 % | Un aviso es una frase, no un cartel |
| Aviso: líneas y largo | Líneas que ocupa y caracteres de la más larga | ≤ 2 líneas · ≤ 44 caracteres (real 33) | ídem | Se lee de un vistazo |
| Aviso: lugar | Área del aviso dentro de la zona de juego | 0 % | 0 % | Va abajo, entre el joystick y los botones |
| Sello (el golpe del BLUNDER, ¡CAPTURA!, ¡JAQUE!…) | Área máxima de título + subtítulo en el cuadro más grande de su animación (muestras cada 50 ms) | ≤ 6 % · 5,35 % | ≤ 6 % · 5,48 % | Impacta, pero no es una pantalla |
| Sello: tiempo en el centro | Milisegundos con más de 0,1 % del área dentro de la zona | ≤ 1200 ms · 600 | ≤ 1200 ms · 750 | Pega y se va a la banda de arriba |
| Sello: opacidad | Opacidad máxima dentro de la zona pasados 450 ms del golpe | ≤ 0,7 | ≤ 0,7 | Después del golpe se ve a través |
| Sello en reposo | El sello ya arriba no pisa mesa, lectura, jugada, barra del blunder ni barras | 0 px² | 0 px² | Se re-mide cada cuadro: la barra del blunder lo empuja |
| Letra mínima | Tamaño de cualquier texto visible: DOM, lienzo y etiquetas de los botones táctiles | ≥ 11 px | ≥ 11 px | Legible en el teléfono |
| No pisar controles | Texto sobre los círculos del joystick y de los cuatro botones táctiles (con los tamaños del jugador) | 0 px² | 0 px² | El pulgar manda |
| No pisar barras | Texto sobre las barras de vida/Calma/evaluación | 0 px² | 0 px² | Lo vital se lee siempre |
| Números flotantes | Un número del lienzo (PARRY, −12…) sobre lo fijo del HUD | 0 px² | 0 px² | Una pieza pegada al borde de arriba no tapa la mesa |
| Pantallas completas | En sala limpia, muerte, pausa y título, el botón principal queda a la vista (el scroll del registro o de «cómo se juega» es esperable) | sí | sí | No se puede quedar atrapado |

**Excepción documentada:** la partida anotada en vivo y su «última jugada» siguen el tamaño que el jugador elige en AJUSTES
(`NOTE_SIZE`, mínimo y por defecto 70 %: 8,4 px de texto y 7,1 px de hora). No se les pide 11 px; se les pide caja chica y en
el borde (criterios de arriba). La pantalla de muerte y la pausa muestran el registro a 11 px.

También se informa (sin tope) `lienzo`: el área de los números y etiquetas del lienzo, y `flot_pisados`: cuántos pares de
números flotantes se pisan más de un tercio (en el peor caso inventado de 14 a la vez dan 0).

## 2. Cómo auditar un estilo

Desde la raíz del worktree (el servidor del puerto lo levanta `arte.sh` si no está; un solo Chromium a la vez por `flock`):

```
games/blunder/tools/arte.sh <estilo> <puerto> /tmp/arte/<carpeta> 10
echo $?          # 0 = sin fallas, 3 = hay fallas, 1 = el script se cayó
```

- Tarda unos 6-8 minutos (110 situaciones: 55 por pantalla). Para iterar: `TEXTO_SOLO='<regex>'`, que filtra por el nombre de la
  situación (`<esc|tel>-<id>`), por ejemplo `TEXTO_SOLO='tel-sello|tel-toast-ancla'`.
- Si sale `FALLÓ clock.pauseAt: Cannot fast-forward to the past` es la primera carga lenta tras tocar código: el script ya
  reintenta solo (3 veces); si persiste, repetí la corrida.
- Salida: `<carpeta>/texto.json` y un PNG por situación en `<carpeta>/texto/` (`tel-…` y `esc-…`; los sellos tienen el del golpe y
  `-reposo`; los del teléfono que fallan tienen además `hd-…` a DPR 2). La consola termina con `fallas: N máximos: {…}` y
  `consola limpia` (o los errores de consola).
- **Mirá los PNG**: el auditor mide cajas, no belleza ni solapes con el escenario.

Leer `texto.json`:

- `fallas`: lista de `{id, fallas[]}` con el motivo en castellano («toast 3.1% > 2.5%», «sello en reposo pisa lo fijo del HUD»…).
  Vacía = pasa. Es lo primero que hay que mirar.
- `maximos.esc` / `maximos.tel`: el peor caso de cada criterio de la tabla (`permanente`, `notas_desplegadas`, `toast`, `sello`,
  `zona_toast`, `sello_t_en_zona_ms`). `peores`: qué situación es esa.
- `situaciones[]`: una por situación, con `vp` (`esc`/`tel`), `cat` (`combate`, `toast`, `stamp`, `notas`, `pantalla`), los
  porcentajes (`perm`, `notas`, `toast`, `stamp`, `lienzo`, `hud_zona`), la letra mínima (`min_dom`, `min_notas`, `min_lienzo`,
  `min_botones`), `items[]` (cada texto con `area_pct`, `zona_pct`, `px`, y si corresponde `lineas`, `cpl`, `sobre_botones_px2`,
  `sobre_barras_px2`, `flot_sobre_hud_px2`), `sello` (la animación muestreada: `pico_pct`, `t_en_zona_ms`, `zona_max_pct`,
  `reposo`, `sobre_hud_px2`, `muestras`) y `pantalla` (`card_pct`, `scroll`, `fuera`).
- `presupuesto`: la tabla de topes que se usó.

Las situaciones son: combate del Alfil y del Caballo (con números flotantes, partida anotada plegada, barra del blunder, corona
llevada, lectura + jugada del Contrincante), **los 26 avisos** con sus textos reales (los de `hud.ts`, `fullscreen.ts` y las 16
lecturas de `sim/director.ts` con la pieza de nombre más largo), **los 12 sellos** (golpe y reposo), la partida anotada en sus
tres lugares, plegada y «solo la última», y las pantallas completas.

Autoprueba: `TEXTO_AUTOPRUEBA=1 TEXTO_SOLO='flotantes|sello-blunder-corona' games/blunder/tools/arte.sh gris 5200 /tmp/arte/x 10`
deja el HUD de arriba «sin medidas» y la corrida **tiene que fallar** (números flotantes y sello pisando la mesa; así se
comprueba que el auditor no se quedó ciego). Referencia: `/home/alx/blunder-arte-out/texto/autoprueba-texto.json` (4 fallas).

Qué se puede tocar desde un estilo (`css` en `body[data-estilo="<id>"]`): tipografía, color, borde, fondo, sombra y forma de
`#toast`, `#stamp`, `#table`, `#notes`, etc. Lo que se **cambie de tamaño o de lugar** (font-size, padding, bordes gruesos,
`position`, `max-width`, `white-space`) hay que re-auditarlo: un borde de 6 px o una fuente display más ancha alcanzan para
pasar de 2 a 3 líneas en el teléfono. Una caja de aviso o de sello con fondo cuenta entera, no solo el texto.

## 3. Cifras del gris: antes y después

«Antes» = HUD del repo sin tocar (`/home/alx/blunder-arte-out/texto/antes/texto.json`, medido con la primera versión del auditor:
mismas mediciones; tope de letra 10 px en escritorio y partida anotada 4 % en lugar de 3 %). «Después» = corrida final
(`…/gris/texto.json`, 0 fallas; `…/pixel/texto.json`, el mismo HUD con otro id de estilo, también 0 y los mismos números).
Fallas totales: **106 → 0** (escritorio 51 de 55 situaciones, teléfono 55 de 55, antes).

| Medida (peor caso) | Esc antes | Esc después | Tel antes | Tel después |
|---|---|---|---|---|
| Permanente en combate | 1,39 % | 1,41 % | 3,37 % | 2,39 % |
| Partida anotada derecha | 2,27 % | 2,30 % | 4,26 % | 4,26 % |
| Partida anotada izquierda | 2,27 % | 2,30 % | 6,35 % | 6,43 % |
| Aviso: área | 3,31 % | 1,20 % | 8,53 % | 2,34 % |
| Aviso: área dentro de la zona | 3,31 % | 0 % | 8,53 % | 0 % |
| Aviso: líneas · caracteres de la más larga | 2 · 77 | 2 · 33 | 3 · 49 | 2 · 33 |
| Aviso: letra | 13 px | 13 px | 13 px | 11 px |
| Sello: pico | 38,82 % | 5,35 % | 88,44 % | 5,48 % |
| Sello: tiempo en la zona | 1900 ms | 600 ms | 1900 ms | 750 ms |
| Sello: máximo dentro de la zona | 23,52 % | 5,18 % | 37,85 % | 3,63 % |
| Sello en reposo (área) | 21,37 % | 1,00 % | 48,68 % | 0,89 % |
| Letra mínima, sin la partida anotada | 10 px | 11 px | 10 px | 11 px |
| Etiqueta de botón táctil | — | — | 10 px | 11 px |
| Lienzo (números) en el peor caso de 14 a la vez | 1,82 % | 2,75 % | 3,32 % | 4,81 % |

Casos concretos del teléfono, antes → después: «¡FICHA DE ENROQUE!» 88,44 % → 5,27 % (ocupaba casi toda la pantalla 1,9 s);
«¡CAPTURA!» 65,10 % → 2,85 %; aviso del Ancla 6,11 % encima de los botones → 2,29 % entre joystick y botones; aviso de pantalla
completa 8,53 % en 3 líneas → 2,34 % en 2. Capturas lado a lado en `/home/alx/blunder-arte-out/texto/antes/` y `…/gris/`.

Lo que **subió** (y por qué está bien): el permanente de escritorio y las partidas anotadas en 0,02-0,08 puntos (letra de 10 → 11 px en
barras y cabecera), y el área de los números del lienzo en el caso extremo (ahora no se pisan, así que ocupan más, pero se leen).
La partida anotada a la izquierda del teléfono queda en 6,4 %: la opción existe y el CSS original le da más alto que a la derecha.

## 4. Qué cambió en el HUD (una línea de por qué cada uno)

`games/blunder/index.html`
- **`#toast`**: abajo al centro (`bottom: 3,4 vh`), `white-space: pre-line`, ancho ≤ 46 caracteres, 13 px (11 px en `body.compact`), fondo
  oscuro y borde del color de su señal (`data-tono`); la palabra clave va en ese color (`<b class="tg">`); se esfuma el último 0,3 s.
  Antes estaba al 22 % de alto, sobre el héroe, con frases de hasta 77 caracteres.
- **`#stamp`**: tamaño `clamp(18px, 5,4 vmin, 44px)` en una línea, borde de 3 px, subtítulo chico, y una animación de 1,9 s
  (`@keyframes stamp`): pega abajo-centro (`--dy`), a los 0,3 s se pone al 62 %, planea a la banda de arriba (`--rest`) a mitad de
  tamaño y se va. Antes: `clamp(30px, 8vw, 64px)` quebrado en 3 líneas, quieto 1,9 s al 30 % de alto.
- **`#table` y `#read` con versión corta** (`.l` largo / `.s` corto, `body.compact`): `A1 · S4/6 · MESA 10/13 · RES 5` y `te lee → Morterista`. En el
  teléfono la mesa y la lectura largas se cortaban con «…».
- **`#topc`**: `max-width` descuenta las barras (+38 px por lado) para que no las pise.
- **Letra a 11 px**: `#hptxt` (10), `#boss .ph` (10), `.log .nt .tm/.why` (10,2/10,8): nada por debajo del piso fuera de la partida anotada.
- **`#notehead`**: `nowrap`, menos separación y piso de 8,4 px (era 7,1 px y se cortaba), y **`#notelist` con degradé arriba** (la
  línea que asoma a medias se desvanece en vez de quedar cortada por la mitad).
- **`.pos-izq`**: `left` 40 px, a la derecha del «−0,6» de la evaluación (lo pisaba).
- **Título en el teléfono acostado** (`@media (max-height: 520px)`): tarjeta de 600 px y márgenes chicos, para que JUGAR quede sin scroll.

`games/blunder/src/hud.ts`
- **`toast(msg, secs, tono)`**: HTML con `[[PALABRA]]` coloreada por señal; en el teléfono se acomoda entre el joystick y los botones con la
  geometría real de `touch.ts` (respeta los tamaños y el modo zurdo del jugador).
- **Textos más cortos**, uno por aviso: `ANCLA: sin DIAGONAL en su campo.\nElegí CLAVADA o DESVÍO.`, `FRENESÍ listo`, `TE LEE → X`, sellos con
  subtítulo de ≤ 36 caracteres, barra del blunder `PIEZA COLGADA · 10 s`, `♛ CORONA: solo SALTO`, `ROTO AL VUELO`, `ARRANCADA`. Frases de hasta 77
  caracteres bajan a ≤ 44 por línea, en 2 líneas.
- **Colores de señal en los avisos** (`Tono`): BLANCO, ROJO, MORADO, DORADO, ROTO, CELESTE, NARANJA, AZUL; son los de la tabla del brief.
- **`bigStamp` / `stampPos()`**: el golpe cae al 22 % de alto (al 15 % en el teléfono, para no pisar la cabeza del héroe) y el lugar de
  reposo es el borde de abajo de lo fijo del centro de arriba + 9 px; se re-mide cada cuadro mientras el sello vive porque la barra
  del blunder aparece junto con el sello y empuja todo hacia abajo.
- **Números del lienzo** (`float()` y `draw()`): sin repetidos (ni cinco «PARRY !» juntos), escalonados al salir, tope de 24 (eran 40), 11 px
  los chicos y 13 los grandes en pantalla chica, **sin pisarse entre sí** (al salir se corren hacia arriba hasta no tocarse) y **sin pasar
  por encima de la mesa** (una pieza pegada al borde de arriba deja sus números justo debajo, apilados).
- **Modo `body.compact`** (alto < 520 px o ancho < 600 px): activa las versiones cortas y los tamaños del teléfono.
- Etiqueta de élite de 10 a 11 px.

`games/blunder/src/touch.ts`: etiquetas de los botones con piso de 11 px (los de 8 caracteres bajaban a 9-10 px).
`games/blunder/src/fullscreen.ts`: el aviso de «sin pantalla completa» pasa de 118 caracteres en una línea a 63 en 2 líneas.

`games/blunder/tools/arte-texto.cjs` (escena 10) y `arte-shots.cjs` (la engancha, devuelve código 3 con fallas y reintenta el reloj).

## 5. Límites conocidos

- Partida anotada en vivo a 8,4 px por defecto (`NOTE_SIZE` 70 %): es secundaria y translúcida, y el jugador la agranda en AJUSTES.
  Subir el piso cuesta área de pantalla; es una decisión de diseño pendiente.
- Partida anotada «arriba al centro» en el teléfono: 6,4 % de la pantalla y pisa al héroe. Es opción del jugador (no es el lugar por
  defecto) y por eso se informa pero no se juzga.
- Las tarjetas de muerte y de «cómo se juega» hacen scroll en el teléfono (el botón principal queda a la vista).
- Con 14 números a la vez en una esquina el lienzo llega a 4,8 % del teléfono: es un caso inventado para forzar el auditor, no sale en partida.
- El auditor mide cajas y tamaños, no contraste ni solape con el escenario: la lectura de un aviso sobre una textura ruidosa se mira en los PNG.
