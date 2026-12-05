# Progreso: efectos de impacto (parte «impactos»; src/fx3d.ts + src/render.ts + escena 12)
Worktree /home/alx/game-sandbox-arte (rama claude/blunder-arte), games/blunder. Sin git add/commit. Salida de capturas: /tmp/arte/impactos/.
Baseline de costo (gris previo): escritorio 92 llamadas / 9,9 ms; teléfono 73 / 4,9 ms (+15 % tope: 105 llamadas, 11,4 ms / 5,6 ms).
Copia de render.ts ANTES de mis cambios: /tmp/arte/render.ts.antes-impactos (por si hay que comparar o revertir).

## Decisiones de diseño
- Partículas del aire: UN InstancedMesh (ShaderMaterial, 1 llamada) con tope 160 vivas; tipos por shader: chispa(0) polvo(1) escombro(2) estrella(3) brasa(4) línea(5) aro de frente(6) onda en el piso(7). Mezcla premultiplicada (aditivo = alfa 0). Erosión por ruido en el fragment (no baja el alfa).
- Piso: otro InstancedMesh (tope 40, renderOrder 1, DEBAJO de los calcos de aviso): sombras de contacto blandas + manchas oscuras + grietas. Sombra reemplaza el decal de sombra del salto del Caballo.
- Sacudón con senos por eje (83/51 Hz x; 71/39 Hz y) trasladando cámara+mira (View.camara()). `view.shake` sigue siendo la amplitud (main.ts lo apaga con ui.SHAKE); metros de imagen = shake*0,5.
- Hitstop visual: View.hsT (s) congela partículas; FoeView.hs congela la pose de la víctima (drawFoe, `frozen`); el destello y el sacudón siguen; los calcos del piso NO se congelan. Sim intacta.
- Escala: `view.fxEscala` (cantidad) × 0,6 si innerWidth < 900.
- `view.parts` queda como compat (getter sobre el pool); `waves` ahora es Fx.onda (no gasta calcos).
- Tres pesos en fx3d.ts PESOS; recetas por evento en View.onEvents (pega()); galería = View.galeriaFx(t) con View.GALERIA (35 casillas).
- No se toca main.ts, tipos.ts ni la sim. Dos líneas de tells (verdugo, brasero) pasan TIPO.CHISPA/BRASA a emit().

## Hecho
- vuelta 0: fx3d.ts completo (+golpe(), +emitir()), render.ts conectado (onEvents con recetas, sombras héroe/piezas, sacudón, hitstop, aplastamiento, líneas de embestida, galería).
- vuelta 1 (mirada 12a/12b/12c + 01/02/03/08): DoubleSide (los calcos horizontales se culleaban), aro/onda más finos y con ancho en metros, polvo/escombro menos macizos, pool rotatorio (RESERVA 1600 en galería), sacudón con senos.
- vuelta 2: estrella/aro más grandes en juego, tamaños ×1,2 en teléfono, hitstop máx 5 cuadros. Mirados 12b, 12d (parry real, escritorio) y 12e (DESGARRO real, teléfono): se leen, el aviso queda entero.
- tests: games/blunder/tests/fx3d.test.mjs (11: tope, rotación, determinismo, fin de vida y sin NaN, rebote del escombro, escala/teléfono, pesos crecientes, topes de piso, galería, emitir). Total 92 verdes. tsc limpio.
- costo (09, A/B alternado, mejor de 3): llamadas 76 / 68 (+2 de las dos mallas fx3d) vs 92 / 73 de base; ms dentro del ruido de SwiftShader (escritorio 3,1–4,3 con fx vs 4,4–5,0 sin; teléfono 4,0–5,0 vs 4,0–4,5; pool lleno 160 vivas: 2,5 / 2,9 ms). Las medidas bajo carga de la máquina dieron 6–10 ms: no son concluyentes.
- escena 09 ahora mide también el peor caso (pool lleno con 14 golpes pesados): perf.json trae *_pool_lleno y *_pool_lleno_sin_fx.

## Falta
- corrida final completa 01–09, 11, 12 (log /tmp/arte/impactos/log-final.txt): consola limpia, mirar 01/02/03b/08 y 11.
- BRIEF.md: ajustar números si cambian; informe.
