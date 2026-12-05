# Progreso: estilo «pixel» (Templo pixel) — árbol /home/alx/game-sandbox-arte-estilos
Archivos: games/blunder/src/estilos/pixel.ts + pixel/{paleta,materiales,tubo,sala,modelos,logo,css}.ts. Salida: /home/alx/blunder-arte-out/pixel/.
## Hecho (2026-12-05) — TERMINADO, solo falta devolver la ficha
- Estilo completo, enchufado, consola limpia. Vuelta 1 y 2 + corrida completa 01–11 (exit 3 por 6 fallas de texto), arreglo y rerun 07,08,10 -> texto.json 0 fallas, consola limpia.
- Arreglo del texto: el h1 del logo tenía font-size 0 (la auditoría medía 0 px); ahora 28 px transparentes (el texto sigue en el DOM) + em del título y #dead h1 en transparente.
- perf.json: escritorio 6,6 ms / 84 calls / 8586 tris; teléfono 6,2 ms / 64 calls / 7098 tris (gris: 9,9/92/3,8k y 4,9/73/1,7k).
- tsc una vez: 0 errores.
- Señales: las 8 son entradas exactas (píxeles exactos en 01, 02, 03b, 05, 08 y 11a..f). Piso del centro ΔE>=22; en el charco ámbar ROJO/NARANJA solo ΔE 16–17 (1,3–1,7:1): se apoyan en el borde de tinta y el tramado.
- Riesgo anotado: el contorno claro del héroe cuantiza a BLANCO exacto (147 px en 06).
