# Progreso estilo «pintado» (Mazmorra pintada)
Árbol: /home/alx/game-sandbox-arte-estilos, solo games/blunder/src/estilos/pintado.ts y estilos/pintado/*.
Salida capturas: /home/alx/blunder-arte-out/pintado/ ; comando: games/blunder/tools/arte.sh pintado 5201 /home/alx/blunder-arte-out/pintado <escenas>
Reglas: 2 vueltas captura->critica->correccion; corrida completa 01-10 una sola vez al final; mirar cada PNG con Read.

## Plan / decisiones
- Archivos: util.ts, malla.ts (bloques redondeados fusionados con AO en color de vertice), tex.ts (Canvas: piso Voronoi, atlas piedra, overlay piso, props, pigmento, llama),
  mat.ts (MeshToon + rampa suave + rim), sala.ts (sala+luces), modelos.ts (mat+modelo: redondea cajas/cilindros, AO, ojos, contorno heroe), post.ts (viñeta+grano multiplicativos), css.ts.
- Luz: hemisferica fria + sol frio (unica sombra) + 3 antorchas PointLight ambar sin sombra pegadas a paredes. Charcos = luces reales con falloff corto.
- Piso: bajo contraste, desaturado; musgo/grietas solo cerca de paredes (overlay); centro aplanado.

## Hecho
(nada aun)

## Falta
todo
