export const meta = {
  name: 'blunder-impactos',
  description: 'BLUNDER!: efectos de impacto con la receta de la skill (núcleo común), retomando un trabajo cortado',
  phases: [{ title: 'Impactos', detail: 'partículas con forma, recetas por evento, sombras de contacto, galería' }],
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
- MIRÁ cada PNG que generes con la herramienta Read y sé crítico: compará, anotá defectos concretos, corregí y volvé a capturar (dos vueltas). No informes algo que no te convenza.
- Antes de informar: "npx tsc --noEmit -p tsconfig.json" (en la raíz del worktree, sin errores), "node --test games/blunder/tests/*.test.mjs" (verde) y las escenas que correspondan con consola limpia.
- PROGRESO: mantené al día un archivo /tmp/arte/progreso-<tu-parte>.md (hecho / falta / decisiones) tras cada vuelta: la cuenta puede cortarte por límite de uso y quien retome tiene que poder seguir sin rehacer.
- Tu informe final es el valor devuelto (JSON por el schema): resumen concreto (qué cambió y por qué), archivos tocados, rutas absolutas de las capturas clave, números medidos y pendientes/riesgos honestos.
`

const IMPACTOS = BASE + `
CONTINUACIÓN: una pasada anterior de esta tarea se cortó por el límite de uso de la cuenta. En el árbol quedó src/fx3d.ts (unas 400 líneas, escrito pero SIN conectar a render.ts) y tus notas en /tmp/arte/progreso-impactos.md. Revisalos y continuá desde ahí: no rehagas lo que sirve.
El resto del núcleo ya está hecho en el árbol: el presupuesto de texto (hud.ts/index.html) y las animaciones de anticipación (src/anim.ts, drawFoe con pose, tells con partículas por emit()/stepParts, escena 11, View.telegrafia): NO los toques ni los dupliques; tus efectos tienen que convivir con ese pool de partículas (cuidá el tope total). Leé la sección «Anticipación» del BRIEF.
EFICIENCIA: la cuenta tiene un tope de uso y Alex pidió acortar: dos vueltas de captura, subconjuntos de escenas al iterar, corrida completa una sola vez al final.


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
Capturá, mirá, compará contra lo que describe la skill (formas dibujadas que aparecen de golpe y se erosionan, no brillos difusos) y corregí en dos vueltas. Verificá la escena 01/02/03/08 con consola limpia y mide el costo con la 09 (calls/ms: no debe pasar de +15 % sobre el gris previo: 92 llamadas y 9,9 ms en escritorio, 73 y 4,9 ms en el teléfono, medidos en /tmp/arte/gris/perf.json).
Documentá en BRIEF.md (sección nueva corta) los tipos de partícula y la variable de escala para los estilos. Carpeta de capturas sugerida: /tmp/arte/impactos.
`


phase('Impactos')
const imp = await agent(IMPACTOS, { label: 'nucleo:impactos', phase: 'Impactos', schema: SCHEMA })
log('impactos: ' + (imp ? imp.resumen.slice(0, 200) : 'sin resultado'))
return imp
