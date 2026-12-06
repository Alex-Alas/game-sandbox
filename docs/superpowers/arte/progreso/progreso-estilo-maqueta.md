# Progreso: estilo «maqueta» (Sanatorio low-poly) — HECHO (solo falta devolver la ficha)
Archivos: games/blunder/src/estilos/maqueta.ts + games/blunder/src/estilos/maqueta/{geo,sala,modelos,css}.ts (árbol /home/alx/game-sandbox-arte-estilos)
Salida final: /home/alx/blunder-arte-out/maqueta/ (01–08, 11a–f, texto.json, perf.json). Herramientas: /tmp/arte/maqueta-leg.cjs y maqueta-leg2.cjs (legibilidad calculada), /tmp/arte/px.cjs (píxeles).
## Resultado
- texto.json: 0 fallas (mismos máximos que el gris). Consola limpia. tsc sin errores en maqueta. Escena 11 (anticipación) verificada.
- perf: escritorio 55 llamadas / 5,1k tri / 4–7 ms (gris 86–92 / 3,7k / 10–16); teléfono 33 / 4,2k / 4,3–5,7 ms (gris 73–80 / 1,8k / 4,9–5,6), con modo barato (sin viñeta, sombra 512).
## Decisiones
- Piso hsl(177 34% 18%) / hsl(176 30% 23.5%): lejos del CELESTE (197°). LED al pie de los muros de atrás, ventanales, parpadeo de fluorescentes. Pilares con cruz de clínica.
- Piezas: modelo() baja resolución y funde lo no marcado en 1 malla (color horneado); detalles: viseras, cintos, cruz del escudo, ojos del fatuo.
- Viñeta = 1 quad en dibujar(); solo escritorio.
