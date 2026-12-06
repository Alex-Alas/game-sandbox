export const meta = {
  name: 'blunder-estilos',
  description: 'BLUNDER!: dibujar estilos visuales (pixel, maqueta, pintado, tinta) en un árbol aparte, con capturas y ficha cada uno',
  phases: [{ title: 'Estilos', detail: 'un agente por estilo, cada uno edita solo su archivo' }],
}

// args: lista de ids a correr (por ejemplo ['pixel', 'maqueta'])
const IDS = Array.isArray(args) && args.length ? args : ['pixel', 'maqueta', 'pintado', 'tinta']

const FICHA = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    nombre: { type: 'string' },
    pitch: { type: 'string' },
    paleta: { type: 'array', items: { type: 'object', properties: { rol: { type: 'string' }, hex: { type: 'string' }, uso: { type: 'string' } }, required: ['rol', 'hex'] } },
    tecnica: { type: 'string' },
    costo: { type: 'string' },
    legibilidad: { type: 'string' },
    texto_auditoria: { type: 'string' },
    actos: { type: 'array', items: { type: 'string' } },
    logo_hud: { type: 'string' },
    fortalezas: { type: 'array', items: { type: 'string' } },
    debilidades: { type: 'array', items: { type: 'string' } },
    riesgos: { type: 'array', items: { type: 'string' } },
    ganchos_nuevos: { type: 'array', items: { type: 'string' } },
    archivos: { type: 'array', items: { type: 'string' } },
    capturas: { type: 'array', items: { type: 'string' } },
  },
  required: ['id', 'nombre', 'pitch', 'paleta', 'tecnica', 'costo', 'legibilidad', 'actos', 'fortalezas', 'debilidades', 'archivos', 'capturas'],
}

const BASE = `
CONTEXTO. BLUNDER! es un roguelite isométrico por oleadas (Three.js, cámara ortográfica fija, sala = maqueta de 24×16 m flotando en la oscuridad) hoy en primitivas grises.
Alex, el dueño del juego, pidió trabajar su IDENTIDAD VISUAL: probar al menos 3 estilos distintos dentro del juego real y mostrar imágenes para compararlos. Vos dibujás UNO de los estilos, completo y con convicción,
para que la comparación sea honesta: que se vea lo mejor que ese estilo puede dar en este juego. También pidió «más sazón» con la skill arte-2d-gran-produccion y que el texto no cubra demasiado de la pantalla.

TU ÁRBOL DE TRABAJO: /home/alx/game-sandbox-arte-estilos (copia suelta, NO es un repo git; NO existe el otro árbol /home/alx/game-sandbox-arte para vos). Carpeta del juego: games/blunder. El servidor de desarrollo ya corre en el puerto 5201.
Otros agentes dibujan los otros estilos al mismo tiempo en este mismo árbol, cada uno solo en su archivo.

LEÉ PRIMERO, en este orden: docs/superpowers/arte/BRIEF.md (completo: el sistema de estilos, los ganchos, las reglas, la legibilidad y las escenas),
docs/superpowers/arte/PRESUPUESTO-TEXTO.md (presupuesto de texto en pantalla), games/blunder/src/estilos/tipos.ts y gris.ts, y de games/blunder/src/render.ts lo que te toque (buildRoom, foeModel, View.sync, drawFoe, View.elenco).
Las referencias visuales están en docs/superpowers/arte/refs/ (ref-1-sanatorio-maqueta.jpg, ref-2-mazmorra-pintada.jpg, ref-3-templo-pixel.jpg): mirálas con Read. La skill (técnicas de gran producción) está en
/home/alx/.claude/skills/synced/a621accc-09b5-4783-9934-23e340e9a3eb_153901e5-e70f-432f-902b-777fb9dc0fc4/arte-2d-gran-produccion/ (SKILL.md y references/*.md; el kit en assets/kit/ es 2D y sirve de referencia de técnicas, no se copia tal cual).
Leé de la skill lo que le sirva a TU estilo (direccion-de-arte.md siempre; postproceso.md, personajes-entintado.md, escenarios.md, vfx-y-game-feel.md según el caso).

NOTA SOBRE EL NÚCLEO. Tu árbol YA incluye, para TODOS los estilos y sin que vos hagas nada, las animaciones de anticipación por pieza (el cuerpo se enrosca/agacha mientras avisa; leé la sección «Anticipación» del BRIEF y mirá la escena 11) y el presupuesto de texto. Falta integrar después los efectos de impacto
(chispas, polvo, destellos, sombras de contacto, partículas), que se construyen en otro árbol. No reimplementes nada de eso. Verificá que tu estilo no rompa la anticipación: corré UNA vez la escena "11a" con tu estilo y mirala (los modelos de las piezas tienen marcas userData.rol que no debés perder si reemplazás geometrías; lo que cuelgues dentro del grupo se mueve solo). Lo que sí te toca: que tu estilo no los estorbe (las piezas son grupos de mallas que se mueven y deforman un poco: agregá detalles DENTRO del grupo con tu hook modelo(), nunca fuera de él).

REGLAS DURAS
- Editás solamente games/blunder/src/estilos/<tu-id>.ts y, si querés partirlo, archivos nuevos en games/blunder/src/estilos/<tu-id>/. No toques render.ts, main.ts, hud.ts, index.html, tipos.ts, index.ts, la sim ni el CSS global. Si algo no se puede con los ganchos, usá los campos públicos de View desde listo/cuadro/dibujar,
  y si de verdad hace falta un gancho nuevo, anotalo en «ganchos_nuevos» de tu ficha en vez de hackearlo.
- Tu archivo exporta (con nombre o por defecto) un objeto Estilo con TU id. El registro es perezoso: solo se importa el del estilo activo; si tu archivo no compila, el juego cae al gris y la consola lo dice.
- TypeScript de sintaxis borrable (sin enum/namespace), imports con extensión .ts, comentarios en español. Sin assets binarios nuevos: texturas por Canvas 2D, shaders y geometría (un estilo que dependa de arte hecho a mano lo dice en su ficha: es parte de su costo).
- LEGIBILIDAD ES EL CRITERIO Nº 1. Los avisos son calcos en el piso (MeshBasicMaterial transparente, renderOrder 2): BLANCO #f4f1e8 se para o se corta, ROJO #ff3b30 se evita, MORADO #b06aff agarra, DORADO #f2c14e oportunidad (ROTO #ffd23f), CELESTE #7fd8ff Calma/parry,
  NARANJA #ff7a1c fuego, AZUL #6f8cff campo del Ancla. Esos colores están RESERVADOS: el escenario no usa ese tono con saturación parecida cerca de donde van los avisos (el piso es lo más delicado). Con post-proceso (paleta, cuantización, bloom, tonemapping) tienen que
  sobrevivir reconocibles y distinguirse entre sí (ROJO/NARANJA/MORADO; BLANCO/CELESTE). MEDÍ de verdad cómo salen en pantalla (por ejemplo leyendo píxeles de la captura con un canvas en una página de Playwright, o comparando el calco con su fondo) y reportá el resultado en «legibilidad».
  El héroe destaca siempre de lo que lo rodea; las piezas se distinguen por silueta aun en miniatura; todo se lee en 844×390.
- PRESUPUESTO DE TEXTO: la escena 10 audita tu estilo (texto.json con fallas). Si tu css cambia tipografías, colores, cajas o fondos del HUD, tiene que dar 0 fallas. Corrélo al final: "games/blunder/tools/arte.sh <tu-id> 5201 /home/alx/blunder-arte-out/<tu-id> 10".
- PRESUPUESTO MÓVIL (teléfono medio): pocas llamadas de dibujo, nada de decenas de luces ni de luces con sombra, post-proceso barato (pocas pasadas a resolución interna ≤ pantalla), texturas chicas. La escena 09 mide costo relativo bajo SwiftShader (perf.json): el gris da 92 llamadas, 3,8k triángulos y 9,9 ms en escritorio; 73, 1,7k y 4,9 ms en el teléfono. Anotá lo tuyo en «costo» y proponé el modo barato para teléfono si tu estilo es caro.
- HERRAMIENTAS DE CAPTURA: SOLO "games/blunder/tools/arte.sh <tu-id> 5201 /home/alx/blunder-arte-out/<tu-id> [escenas]" desde la raíz de tu árbol (escenas: 01 lucha Alfil, 02 lucha Caballo, 03 la Dama, 04 elenco con 04a/b/c por fila, 05 sala entera, 06 sala limpia con premios y puertas, 07 título, 08 teléfono 844×390, 09 costo, 10 texto).
  Hay UN solo Chromium para toda la máquina (flock: puede hacerte esperar turno): NO abras otro Chromium ni otro vite, y no uses el navegador de otras herramientas. Poca RAM: NO corras tsc más de una vez ni sin candado: "flock /tmp/tsc.lock npx tsc --noEmit -p tsconfig.json" (mirá solo los errores de tus archivos; vite compila por archivo y no hace falta tsc para iterar).
  Mientras tu captura corre no edites tu archivo (recarga la página que se captura).
- RITMO (Alex pidió que esto sea más corto): DOS vueltas de captura→crítica→corrección, no tres. Iterá con subconjuntos (por ejemplo "01,04a,05,08") y hacé la corrida completa (01–10) UNA sola vez al final. Mirá CADA PNG con la herramienta Read, sé crítico, compará con las referencias y no entregues capturas que no te convenzan.
  La consola debe dar «consola limpia».
- PROGRESO: mantené al día /tmp/arte/progreso-estilo-<tu-id>.md (hecho / falta / decisiones) tras cada vuelta: la cuenta puede cortarte por límite de uso y quien retome tiene que poder seguir sin rehacer.
- CONTINUACIÓN: una pasada anterior de tu tarea se cortó por el límite de uso de la cuenta (no por un error tuyo). Puede haber archivos tuyos a medio escribir en games/blunder/src/estilos/<tu-id>/ y notas en /tmp/arte/progreso-estilo-<tu-id>.md. LEÉ ambos y CONTINUÁ desde ahí: no rehagas lo que sirve, completá lo que falta y corregí lo que no compile
  (por ejemplo, tsc rechaza las propiedades de parámetro del constructor por erasableSyntaxOnly: escribí los campos a mano; hoy falla estilos/maqueta/geo.ts línea 17). Si tu archivo principal games/blunder/src/estilos/<tu-id>.ts sigue siendo el esqueleto de 6 líneas, el estilo todavía no está enchufado: enchufalo temprano para poder capturar.
- EFICIENCIA (la cuenta tiene un tope de uso y Alex pidió acortar): no releas archivos grandes sin necesidad, no repitas capturas sin haber cambiado nada, mirá con Read solo los PNG que hagan falta para decidir y apuntá a terminar en pocas horas, no en muchas.
- Un estilo es una IDENTIDAD, no solo un filtro: definí en el código la paleta con roles (piedra, luz, acento, señal), el logo BLUNDER! y el HUD con su css (cuidando el presupuesto de texto), y en la ficha una línea por cada acto (Criptas = el que se juega hoy con antorchas azules; Pantano = musgo verde ácido; Sanatorio = cian con charcos rojos; Ciudad quemada = negro y amarillo) con cómo cambiaría la paleta (no hace falta implementarlo).
- Tu informe final es el valor devuelto (JSON por el schema FICHA): concreto, honesto (debilidades y riesgos de verdad), con rutas ABSOLUTAS de las capturas finales en /home/alx/blunder-arte-out/<tu-id>/.
`

const BRIEFS = {
  pixel: `
TU ESTILO: «pixel» — «Templo pixel». Referencia ref-3-templo-pixel.jpg y la decisión DD-04 del juego (3D pixelado con el pipeline de GRISÚ).
Idea: la escena 3D se dibuja a RESOLUCIÓN INTERNA BAJA (alto 270–360 px, el ancho sale de la pantalla; en 844×390 con factor entero), se amplía con vecino más cercano sin una sola medio-tinta, contorno de 1 px («selout»: tinta mezclada con el tono del material) por normal/profundidad,
paleta cuantizada (LUT en OKLab) con tramado Bayer en los degradés, rampas toon de 4–5 tonos por material, azul-violeta casi negro de entorno y luz cálida FOCAL (braseros que dibujan charcos, un altar dorado), losas con textura fina de píxeles, vasijas y utilería pequeña de relleno.
Ya existe una implementación probada en este repo (con perspectiva; BLUNDER es ortográfica): /home/alx/game-sandbox/games/grisu/src/render/{pixel.ts,palette.ts,toon.ts,camera.ts} y el GDD §13.3. Leelos y portá lo que sirva en una versión MÍNIMA y barata (con los ganchos dibujar/tamano/listo); no copies archivos enteros a ciegas.
Puntos críticos: (1) los 8 colores de señal tienen que ser entradas EXACTAS de la paleta (si no, la cuantización los vuelve otro tono) y los calcos transparentes no pueden pasar por el tramado de forma que se confundan; verificá ROJO/NARANJA/MORADO y BLANCO/CELESTE tras cuantizar. (2) La ampliación debe ser de factor entero y pixel-perfect: nada de borrosidad. (3) Con el movimiento de la cámara que sigue al héroe, evitá el «shimmer» (anclá la cámara a la grilla de píxeles y llevá la fracción al compuesto, como GRISÚ).
Éxito: se lee como pixel art nítido y deliberado, el calco del piso salta a la vista, el héroe destaca y el costo no pasa de ~1,5× el gris.
`,
  maqueta: `
TU ESTILO: «maqueta» — «Sanatorio low-poly». Referencia ref-1-sanatorio-maqueta.jpg.
Idea: diorama isométrico de FACETAS LISAS (flatShading o geometría desindexada con colores por cara con pequeñas variaciones de valor), vacío negro alrededor, losas teal/verde-azulado en damero con cruces pintadas en el piso (guiño al ajedrez y a la clínica) PERO más oscuras y desaturadas que el CELESTE #7fd8ff de la señal,
luz fría de borde que entra por el lado de la pared, paredes con la cara de adelante cortada, camas/camillas/armarios/sillas de facetas lisas como utilería decorativa (pegada a las paredes, fuera de los PILLARS y sin estorbar el espacio de juego), UN solo acento cálido (el héroe) y un charco oscuro de sangre en carmesí apagado y desaturado
(NUNCA el ROJO #ff3b30 ni uno parecido: ese es de las señales). Piezas con facetas claras, contraste de valor y silueta limpia.
Es el estilo más BARATO: apostá por la limpieza, el contraste de valor y la luz de borde; post-proceso mínimo o nulo (niebla negra, viñeta), sombras PCF suaves, pocas llamadas de dibujo (fusioná geometría estática de la sala por material).
Puntos críticos: (1) el damero teal no puede competir con CELESTE/AZUL ni con BLANCO de los calcos; (2) las facetas no deben producir ruido visual que oculte los avisos (valores del piso en un rango estrecho); (3) que el vacío negro y la luz de borde den el ambiente sin gastar luces.
Éxito: se parece a la referencia 1 a primera vista, es el más legible y el más barato de los cuatro.
`,
  pintado: `
TU ESTILO: «pintado» — «Mazmorra pintada». Referencia ref-2-mazmorra-pintada.jpg.
Idea: piedra GORDA y biselada (geometrías redondeadas: cajas con bisel, esquinas suaves, formas «pufosas»), texturas pintadas a mano generadas por Canvas 2D (pinceladas, ruido de valor, manchas, juntas de piedra, musgo; texturas chicas de 256–512 px y atlas compartidos), velas y antorchas con CHARCOS de luz anaranjada
contra piedra fría azul-gris, musgo verde (no uses el verde ácido del acto Pantano), cajas de madera, escalones, fondo azul marino. Materiales con rampa toon suave y oclusión ambiental horneada en colores de vértice; luces: hemisférica fría + 2–4 luces puntuales cálidas SIN sombra (que sean pocas) y la sombra solo del sol.
Piezas redondeadas y «dulces» con textura pintada pequeña; un borde pintado fino (casco invertido barato) solo si el costo lo permite. Post: viñeta sutil y grano, sin pasadas pesadas.
Puntos críticos: (1) los charcos de luz naranja NO pueden confundirse con el calco NARANJA #ff7a1c ni con el DORADO del piso: usá luz cálida desaturada/ámbar y que los charcos queden pegados a las paredes y antorchas, no sobre el centro de la sala; (2) la textura del piso tiene que ser de bajo contraste en el centro; (3) las piedras redondeadas no deben achicar el espacio visual de los pilares (son colisión).
Éxito: se siente cálido, artesanal y «de cuento», con el calco del piso siempre más fuerte que cualquier decoración.
`,
  tinta: `
TU ESTILO: «tinta» — «Tinta». Es la dirección de la skill arte-2d-gran-produccion (Hades / Silksong / Death's Door) llevada al 3D del juego; no está en las tres referencias: es la apuesta propia.
Idea: contorno de tinta GLOBAL grueso (casco invertido o post-proceso por normal/profundidad; más grueso del lado de la sombra), sombras planas y nítidas (rampa toon de 2–3 bandas, medialuna de sombra, nada de degradés), rayado de tinta que nace del borde oscuro (hatching por pantalla o por material),
paleta con giro de tono (sombras hacia violeta/azul frío, luces hacia naranja; autorá los oscuros OSCUROS y SATURADOS: los valores medios se ven grises), contraluz frío fino en el borde exterior de las siluetas, grano de papel y viñeta, «boil» (el contorno tiembla distinto cada 2 cuadros, ~12 fps; solo la línea, no la geometría)
y el escenario como pintura en capas (muros con textura de gouache, bruma). Siluetas exageradas por el hook modelo() (ojos, filos, capuchas, sin cambiar tamaño ni hitbox).
Puntos críticos: (1) la tinta y el rayado no pueden ensuciar los calcos del piso: el piso lleva menos rayado y valores calmos; (2) es el estilo MÁS CARO: mantenelo ≤ ~2× el gris y proponé el modo barato para teléfono (por ejemplo sin rayado, contorno por casco invertido); (3) los colores de señal sobreviven a la gradación (la gradación no puede virar el ROJO al NARANJA ni el BLANCO al CELESTE).
Éxito: se ve DIBUJADO y con peso, distinto de los otros tres, y el aviso del piso sigue saltando a la vista.
`,
}

phase('Estilos')
const resultados = await parallel(IDS.map(id => () => agent(BASE + (BRIEFS[id] || ''), { label: 'estilo:' + id, phase: 'Estilos', schema: FICHA })))
resultados.forEach((r, i) => log(IDS[i] + ': ' + (r ? r.pitch.slice(0, 160) : 'sin resultado')))
return IDS.map((id, i) => ({ id, ficha: resultados[i] }))
