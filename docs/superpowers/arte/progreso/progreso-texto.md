# Progreso: cierre del presupuesto de texto (parte «texto»)
Worktree: /home/alx/game-sandbox-arte (rama claude/blunder-arte), games/blunder. Sin git add/commit.

## Hecho en la pasada anterior (en el árbol): tools/arte-texto.cjs (escena 10), index.html (toast/sello/mesa corta/notehead/título tel), hud.ts, touch.ts, fullscreen.ts. Última medición: /tmp/arte/texto-v4/texto.json (0 fallas). «Antes»: /tmp/arte/texto-antes/texto.json (106 fallas).

## Vuelta 1 (esta pasada): revisión a ojo de texto-v4 (tel y esc)
Defectos hallados:
- tel: el subtítulo del sello (golpe al 22 % de alto) pisaba la cabeza del héroe. -> hud.ts stampPos(): golpe al 15 % en body.compact.
- sello en reposo pisa la barra del blunder (#blunderbar aparece junto con el sello y empuja topc). -> hud.ts: stampPos() se vuelve a medir cada cuadro mientras el sello está visible; reposo = bottom de #topc + 9.
- flotantes (ARRANCADA, DADO VUELTA...) de piezas pegadas al borde de arriba pisan la mesa. -> hud.ts draw(): clamp bajo #topc.
- auditoría: no medía nada de eso. -> arte-texto.cjs: flag flot, T.fijos(), fallas «flot_sobre_hud», «sello en reposo pisa lo fijo»; sellos blunder ahora ponen s.dir.blunder.
Pendiente de esta vuelta: correr TEXTO_SOLO y mirar.

## Falta
2. medición final completa gris (/tmp/arte/texto-final) y pixel (/tmp/arte/texto-pixel)
3. docs/superpowers/arte/PRESUPUESTO-TEXTO.md
4. párrafo en BRIEF.md sección 4
5. tsc + node --test + informe

## Vuelta 2-4 (esta pasada) HECHO en código
- hud.ts: stampPos() (golpe al 15 % en compact, reposo = bottom de #topc + 9, se re-mide cada cuadro mientras el sello está visible: la barra del blunder lo empuja); floats: dy al salir (se corren hacia arriba hasta no pisarse) + clamp bajo #topc con apilado hacia abajo (tope 14 iteraciones).
- arte-texto.cjs: flag flot / T.fijos(), fallas «número flotante sobre lo fijo del HUD» y «sello en reposo pisa lo fijo del HUD», métrica flot_pisados (informativa), tolerancia 0.1 % del área para el roce con la zona, sellos blunder con s.dir.blunder.
- Verificado a ojo: /tmp/arte/texto-v8/texto/{tel,esc}-combate-alfil-flotantes.png (14 flotantes legibles, bajo la mesa), tel-sello-blunder-corona(-reposo).png (v6).
- OJO: arte.sh falló dos veces con «clock.pauseAt: Cannot fast-forward to the past» (intermitente); basta reintentar.
## En curso: corrida completa gris -> /tmp/arte/texto-final (log texto-final.log), luego pixel -> /tmp/arte/texto-pixel. NO editar src/* ni index.html mientras corren.
## Falta: doc PRESUPUESTO-TEXTO.md, párrafo BRIEF sec. 4, tsc + node --test, informe.

## CERRADO (2026-12-05)
- gris final: /tmp/arte/texto-final (copia en /home/alx/blunder-arte-out/texto/gris): 0 fallas, consola limpia. pixel: 0 fallas. autoprueba: 4 fallas (esperado).
- docs/superpowers/arte/PRESUPUESTO-TEXTO.md escrito; párrafo agregado a BRIEF.md sec. 4.
- tsc 0 errores; node --test games/blunder/tests/*.test.mjs: 74/74.
- arte-shots.cjs: open() reintenta pauseAt «past» (3 veces); escena 10 devuelve código 3 con fallas.
