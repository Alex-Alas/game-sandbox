# Progreso: estilo «tinta» (BLUNDER!)
Árbol: /home/alx/game-sandbox-arte-estilos (no es git). Archivos míos: games/blunder/src/estilos/tinta.ts y tinta/*.ts
Salida de capturas: /home/alx/blunder-arte-out/tinta/   (arte.sh tinta 5201 <salida> [escenas])

## Decisiones (diseño)
- Sin render target: material toon propio (MeshToon + onBeforeCompile: 3 bandas con giro de tono, rayado por trazos relativo al objeto,
  contraluz frío fino, textura gouache triplanar), contorno = casco invertido (1 malla fusionada por modelo, grosor en px constante,
  más grueso del lado de la sombra, temblor a ~12 fps solo en el casco), velo DOM (viñeta + papel, multiply) bajo el HUD.
- Sol desde la izquierda-adelante (cara izquierda iluminada, derecha en sombra); antorchas ámbar (charcos planos).
- Modo barato (teléfono): sin rayado, sin temblor, sin bruma ni halos; ?tinta=barato.
- Floor: poco rayado, valores calmos. Señales: medir en la captura final.

## Estado
(ver abajo, se actualiza tras cada vuelta)
- [ ] vuelta 0: escribir código (lienzos, material, sala, modelos, css)
