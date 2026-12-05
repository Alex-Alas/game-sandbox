export const meta = {
  name: 'blunder-nucleo-sazon',
  description: 'BLUNDER!: cierre del presupuesto de texto, animaciones de anticipación por pieza y efectos de impacto (núcleo común a todos los estilos)',
  phases: [
    { title: 'Texto', detail: 'medir y acotar cuánta pantalla cubre el texto' },
    { title: 'Telegrafía', detail: 'animaciones de anticipación que acompañan cada aviso' },
    { title: 'Impactos', detail: 'efectos de golpe con la receta de la skill' },
  ],
}

const SCHEMA = {
  type: 'object',
  properties: {
    resumen: { type: 'string' },
    archivos: { type: 'array', items: { type: 'string' } },
    capturas: { type: 'array', items: { type: 'string' } },
    numeros: { type: 'string' },
    pendientes: { type: 'array', items: { type: 'string' } },
  },
  required: ['resumen', 'archivos', 'capturas', 'pendientes'],
}

const BASE = `
CONTEXTO. BLUNDER! es un roguelite isométrico (Three.js, cámara ortográfica) que vive en el worktree /home/alx/game-sandbox-arte
(rama claude/blunder-arte), carpeta games/blunder. Alex (el dueño) está trabajando la identidad visual y pidió, sobre el sistema de
estilos ya armado: «más sazón» con la librería de efectos de la skill arte-2d-gran-produccion, «medir bien el texto para que no cubra demasiado
de la pantalla» y «acompañar la telegrafía de los ataques con animaciones acordes». Vos hacés UNA parte de eso, en el núcleo común (vale para
todos los estilos, que solo cambian materiales/luces/post-proceso/CSS).

LEÉ PRIMERO: docs/superpowers/arte/BRIEF.md (secciones 1, 3, 4 y 5), la sección «BLUNDER!» de /home/alx/game-sandbox-arte/CLAUDE.md,
src/estilos/tipos.ts y el render (src/render.ts) y el HUD (src/hud.ts, index.html) en lo que te toque.
La skill está en /home/alx/.claude/skills/synced/a621accc-09b5-4783-9934-23e340e9a3eb_153901e5-e70f-432f-902b-777fb9dc0fc4/arte-2d-gran-produccion/
(SKILL.md y references/*.md; el kit 2D en assets/kit/ es de referencia de técnicas, es Canvas2D/WebGL2 y no se copia tal cual a Three.js).

REGLAS DURAS
- La legibilidad del juego es el criterio nº 1. Los calcos de aviso en el piso (BLANCO #f4f1e8, ROJO #ff3b30, MORADO #b06aff, DORADO #f2c14e, ROTO #ffd23f,
  CELESTE #7fd8ff, NARANJA #ff7a1c, AZUL #6f8cff) NO se tocan ni se tapan: lo que agregues los acompaña, no compite.
- No toques src/sim/ (es pura y determinista; sus tests tienen que seguir verdes). El render solo dibuja.
- Móvil acostado 844×390 y bajo costo: pocas llamadas de dibujo, nada de decenas de luces, pools con tope, geometrías/materiales compartidos.
- Comentarios en español, TypeScript de sintaxis borrable (sin enum/namespace), imports con extensión .ts.
- NO hagas git add/commit/stash/checkout/reset. Otros agentes trabajan en el mismo árbol: no borres nada que no sea tuyo y tocá solo los archivos de tu tarea.
- Capturas: SOLO con games/blunder/tools/arte.sh (desde la raíz del worktree): "games/blunder/tools/arte.sh gris 5200 /tmp/arte/<tu-carpeta> <escenas>".
  El vite del puerto 5200 ya está corriendo. NO abras otro Chromium ni otro vite (la máquina tiene poca RAM y arte.sh serializa con flock).
  Guardar src/* o index.html recarga las páginas abiertas: no edites mientras una captura tuya está corriendo (esperala con un until-loop sobre su log o con run_in_background).
  Escenas existentes: 01 lucha Alfil, 02 lucha Caballo, 03 la Dama, 04 elenco (04a/b/c filas), 05 sala entera, 06 sala limpia, 07 título, 08 teléfono 844×390, 09 costo (perf.json).
  Para lo que no exista, agregá una escena a games/blunder/tools/arte-shots.cjs siguiendo el estilo de las demás (reloj congelado con page.clock, __blunder.advance).
- MIRÁ cada PNG que generes con la herramienta Read y sé crítico: compará, anotá defectos concretos, corregí y volvé a capturar (mínimo tres vueltas). No informes algo que no te convenza.
- Antes de informar: "npx tsc --noEmit -p tsconfig.json" (en la raíz del worktree, sin errores), "node --test games/blunder/tests/*.test.mjs" (verde) y las escenas que correspondan con consola limpia.
- PROGRESO: mantené al día un archivo /tmp/arte/progreso-<tu-parte>.md (hecho / falta / decisiones) tras cada vuelta: la cuenta puede cortarte por límite de uso y quien retome tiene que poder seguir sin rehacer.
- Tu informe final es el valor devuelto (JSON por el schema): resumen concreto (qué cambió y por qué), archivos tocados, rutas absolutas de las capturas clave, números medidos y pendientes/riesgos honestos.
`

const TEXTO = BASE + `
TU PARTE: CIERRE DEL PRESUPUESTO DE TEXTO EN PANTALLA («mide bien el texto para que no cubra demasiado de la pantalla»).
Una pasada anterior de esta tarea hizo casi todo y se cortó por el límite de uso de la cuenta, justo al verificar su última corrida. NO rehagas lo hecho; revisalo, completalo y cerralo.

LO YA HECHO (está en el árbol, sin commit):
  - tools/arte-texto.cjs: la escena 10 (se invoca desde tools/arte-shots.cjs). Mide con getBoundingClientRect() y con los fillText del lienzo 2D del HUD cuánto tapa cada texto y cuánto cae en la «zona de juego»
    (rectángulo centrado del 56 % × 60 %), en 1280×720 y 844×390 con toque, y escribe texto.json + PNGs en <salida>/texto/. Presupuestos dentro del script (const PRES): permanente ≤ 3 % escritorio / 4 % teléfono, toast ≤ 1,8 % / 2,5 % a 2 líneas máximo y fuera de la zona, sello ≤ 6 %, fuente mínima 11 px.
  - Cambios en index.html (CSS de #toast, #stamp con animación que pega en el centro y planea a la banda de arriba, #table/#read con versión corta .s en body.compact, #notehead, título en teléfono acostado), src/hud.ts (avisos acortados con palabra clave coloreada por señal, sello, modo compacto),
    src/touch.ts y src/fullscreen.ts (retoques menores). Ver "git diff" de esos archivos.
  - Última corrida: /tmp/arte/texto-v4/texto.json (0 fallas, consola limpia); la anterior al cambio: /tmp/arte/texto-antes/texto.json (para el «antes»). Los PNG están en /tmp/arte/texto-v4/texto/.
LO QUE FALTA:
  1. Revisá a ojo (Read) una muestra amplia de los PNG de /tmp/arte/texto-v4/texto/ (teléfono y escritorio: combate, cada toast, los sellos —pico y reposo—, PARTIDA ANOTADA en sus lugares, sala limpia, muerte con análisis, pausa, título) y de 01/02/03/06/07/08 de /tmp/arte/texto-v4/. Buscá lo que sigue tapando, se corta, se solapa con botones táctiles o con las barras, o queda ilegible. Corregí lo que encuentres (CSS/hud.ts) y volvé a medir (podés correr solo parte con TEXTO_SOLO=<regex>).
  2. Corré una medición final completa de la escena 10 con el gris ("games/blunder/tools/arte.sh gris 5200 /tmp/arte/texto-final 10") y confirmá 0 fallas. Probá también "arte.sh pixel 5200 /tmp/arte/texto-pixel 10" (hoy ese estilo es el gris con otro id): sirve para comprobar que la auditoría funciona con un estilo cualquiera.
  3. Escribí docs/superpowers/arte/PRESUPUESTO-TEXTO.md: tabla de presupuestos (qué mide cada criterio y por qué), cómo correr la escena 10 contra un estilo y leer texto.json, las cifras del gris antes y después (copiadas de los JSON), y la lista de cambios hechos al HUD con una línea de por qué cada uno. Los estilos pueden cambiar tipografía, color y forma por su css pero no superar el presupuesto.
  4. Agregá a docs/superpowers/arte/BRIEF.md, en la sección 4, un párrafo corto: presupuesto de texto y cómo auditar un estilo con la escena 10 (remití a PRESUPUESTO-TEXTO.md). No cambies nada más del BRIEF.
  5. tsc sin errores y tests verdes. Devolvé el informe por el schema.
`

const TELEGRAFIA = BASE + `
TU PARTE: ANIMACIONES DE ANTICIPACIÓN QUE ACOMPAÑAN LA TELEGRAFÍA («acompaña la telegrafía de los ataques con animaciones acordes»).
Hoy, mientras una pieza avisa (f.st === 'wind') solo se llena el calco del piso, el material se enciende (emissive) y casi todas las piezas solo se aplastan un 12 %; unas pocas
(verdugo, brasero, carcelero, dama, tambor) mueven su pieza 'top'. Falta que el CUERPO cuente el ataque: que antes de que el calco termine de llenarse se lea, por la pose, qué va a pasar y cuándo.

Mirá drawFoe en src/render.ts (todo el modelo cuelga de v.g, cuyo +x local es hacia donde mira; rotation.z inclina hacia atrás/adelante en el marco local) y src/sim/foes.ts (KINDS: qué ataca cada una y cómo,
windF(c, f) = duración del aviso, estados spawn/move/wind/act/rec/open/roto…, f.wn = qué aviso va). Aplicá la receta de animación de la skill (references/animacion.md): ANTICIPACIÓN en sentido contrario al golpe y proporcional al peso,
tensión sostenida (temblor que crece), un golpe «snap» que llega de golpe con estirar/aplastar, follow-through, sostener el contacto y un recobro más lento en lo pesado. Todo derivado SOLO de f.st, el tiempo transcurrido en el estado (t - f.stT) y windF:
sin estado propio que se desincronice y sin tocar la sim. Escribilo como una función pura en un archivo nuevo src/anim.ts (por ejemplo animFoe(kind, st, k, el, wn, ...) → una pose {fwd, up, sx, sy, sz, lean, roll, spin, shake, top...}) y aplicala en drawFoe.
La pose desplaza el modelo a lo sumo ~0,45 m en visual: el calco del piso sigue en f.x/f.y y no se mueve (la hitbox es la de la sim).
Sugerencia de arquetipos (ajustala mirando las capturas):
  · golpe cuerpo a cuerpo (peón, escudero, fintero, carcelero, enjambre, ancla, verdugo): se enrosca hacia atrás (lean +) y se agacha; los livianos 1–2 «cuadros» de anticipación, los pesados (verdugo, ancla, dama) larga y con temblor; al act: snap hacia adelante con estirar (sx↑ sy↓), lean − y sostener; recobro lento.
  · embestida (sabueso, la Dama embistiendo): se agacha y retrocede, el frente baja, patea polvo y tiembla cada vez más; al act: se estira en la dirección de la carrera.
  · tiro/mortero (tirador, morterista): el tubo/arma apunta y sube, el cuerpo se aplasta por el retroceso; al disparar: patada hacia atrás y humo.
  · giro/barrido (flor, la Dama barriendo): toma vuelo girando cada vez más rápido y se infla; al act, giro a toda velocidad.
  · área/golpe al piso (ancla, brasero, tambor): se alza y baja de golpe (squash), el tambor late con el redoble (que se sincronice con el anillo que se llena).
  · caparazón: la cúpula vibra mientras avisa y salta al act; no rompas su lógica actual de abierto/cerrado.
  · fatuo: titila y se contrae antes del blink. Brote/erizo/colgada: solo lo que ya tienen.
Además, pequeños «tells» con partículas (reutilizá el pool de partículas de View, con tope y sin material nuevo por partícula): polvo que patea el sabueso al agacharse, chispa en el filo del hacha del verdugo, humo del tubo del morterista, brasas que suben más rápido en el brasero, etc. (≤ 2 por pieza por cuadro; colores NEUTROS o del propio material, nunca en el color exacto de una señal sobre el piso).
Los estilos agregan partes dentro de v.g con su hook modelo(): tienen que moverse con la pose sin código extra (todo el grupo se anima). Si una pieza necesita una sub-parte con nombre para animarla (brazo, arma), nombrala con userData (por ejemplo o.userData.rol = 'arma') en foeModel, y documentalo en BRIEF.md para que los estilos conserven esa marca al reemplazar geometrías.
Escena de revisión nueva "11" (telegrafía): una tira/grilla determinista — filas = las piezas que atacan, columnas = reposo, aviso 33 %, aviso 66 %, aviso 100 %, golpe (act), recobro —, dibujada con el drawFoe REAL (por ejemplo un método View.telegrafia() que arme Foes sintéticos, estilo View.elenco(), con el calco en el piso incluido) y con la cámara encuadrada para verse bien; además una tira del héroe si te alcanza.
Capturá la 11 en el gris, mirala fila por fila, y corregí hasta que cada fila lea «anticipa → golpea → recobra» y que el calco coincida con el momento del snap. Verificá además en las escenas 01/02/03 que nada se rompió y que se lee en el teléfono (08).
Documentá en docs/superpowers/arte/BRIEF.md (sección nueva corta) cómo está hecha la anticipación y qué marcas userData usar. Carpeta de capturas sugerida: /tmp/arte/telegrafia.
`

const IMPACTOS = BASE + `
TU PARTE: EFECTOS DE IMPACTO («más sazón» con la librería de efectos de la skill). Leé references/vfx-y-game-feel.md y references/animacion.md (peso de golpes). El efecto de hoy es View.burst() (cubitos que saltan), View.wave() (aros en el piso), shake y flash:
sirve pero es plano. Llevalo a la receta de la skill adaptada a Three.js y al presupuesto móvil, SOLO en src/render.ts (y un archivo nuevo src/fx3d.ts si conviene; nada de la sim):
  · TIPOS de partícula con forma y comportamiento propios sobre el mismo pool (tope ~160 vivas; geometrías y materiales compartidos, nada creado por partícula):
    chispa alargada en la dirección de su velocidad con punta clara; bocanada de polvo que se infla y se erosiona/encoge en vez de solo desvanecerse; escombro anguloso que rebota y se asienta; destello en estrella de 4 puntas de 0,15–0,25 s;
    brasa que sube; línea de velocidad para dash/embestida.
  · RECETAS por evento (los eventos están en el switch de View.sync/handle: hit, clang, parry, block, hurt, counter, diagCut, shove, interrupt, jaqueHit, kill, takedown, boom, cut, impact, slam, rip, land, jump, capture, promo, dead…) con tres pesos (liviano/medio/pesado) que escalen
    número de partículas, tamaño, sacudón y destello. Un golpe = estallido + estrella + anillo + chispas + brasas, todo en el MISMO cuadro. Un golpe pesado/aterrizaje de jefe deja grietas o una mancha oscura en el piso que se apaga (un calco muy tenue y de poca duración, que NO use colores de señal).
  · Destello de la víctima y sacudón con senos de distinta frecuencia por eje (no ruido aleatorio por cuadro, que tiembla en vez de sacudir); un breve «hitstop visual» (el sprite de la víctima y las partículas se congelan 2–5 cuadros en golpes pesados) SIN tocar el tiempo de la sim: puede ser solo del render, y nunca debe retrasar el aviso de nada.
  · Sombra de contacto blanda bajo cada pieza y el héroe (un calco oscuro muy tenue que se achica con la altura: ancla al personaje al piso y ayuda a leer salto/lanzado) — que no use colores de señal y que cuente en el tope de calcos.
  · Restricciones: los colores de señal (ver arriba) no se usan para decorar el piso; las partículas son del aire, chicas y de vida corta; en el teléfono bajá la cantidad (por ejemplo ×0,6 si innerWidth < 900 o por una variable en el View que los estilos puedan escalar). Nunca debe taparse un calco de aviso con partículas grandes.
Escena de revisión nueva "12" (impactos): una galería determinista de efectos (una grilla con cada receta disparada en su casilla, capturada en 3 instantes: nacimiento, pico, final), tipo FILO, con un método auxiliar en View (por ejemplo View.galeriaFx()).
Capturá, mirá, compará contra lo que describe la skill (formas dibujadas que aparecen de golpe y se erosionan, no brillos difusos) y corregí en tres vueltas. Verificá la escena 01/02/03/08 con consola limpia y mide el costo con la 09 (calls/ms: no debe pasar de +15 % sobre el gris previo: 92 llamadas y 9,9 ms en escritorio, 73 y 4,9 ms en el teléfono, medidos en /tmp/arte/gris/perf.json).
Documentá en BRIEF.md (sección nueva corta) los tipos de partícula y la variable de escala para los estilos. Carpeta de capturas sugerida: /tmp/arte/impactos.
`

phase('Texto')
const texto = await agent(TEXTO, { label: 'nucleo:texto', phase: 'Texto', schema: SCHEMA })
log('texto: ' + (texto ? texto.resumen.slice(0, 200) : 'sin resultado'))

phase('Telegrafía')
const tele = await agent(TELEGRAFIA, { label: 'nucleo:telegrafia', phase: 'Telegrafía', schema: SCHEMA })
log('telegrafía: ' + (tele ? tele.resumen.slice(0, 200) : 'sin resultado'))

phase('Impactos')
const imp = await agent(IMPACTOS, { label: 'nucleo:impactos', phase: 'Impactos', schema: SCHEMA })
log('impactos: ' + (imp ? imp.resumen.slice(0, 200) : 'sin resultado'))

return { texto, telegrafia: tele, impactos: imp }
