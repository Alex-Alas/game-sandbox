# STAND-OFF-LIMITS

Código en `games/standofflimits/`. Las reglas comunes están en el `CLAUDE.md` de la raíz. Party game de duelos: quien pierde pone un pretexto y se vuelve verdad. Diseño y decisiones en `DISENO.md`, brief en `BRIEF.md`, referencias en `INVESTIGACION.md`.

**Estado: F0.** Hay inventario, simulación con bots y el libro (`index.html`), que es la página de presentación con las arenas vivas y jugables. No hay online ni cámara de juego, y por eso no está en la portada.

- `src/datos.js`: todo el inventario, solo datos. `arma(pretextos, rumores)` da los números finales.
- `src/sim.js` pura, 30 Hz, azar por semilla; `crea(opciones)`, `paso(s, entradas)` y `juega(opciones)`. Sin entrada para alguien, lo maneja `bot.js`. Sucesos en `s.ev`, que se vacía en cada paso. `src/arenas.js` son cajas grises; `muro: true` se dibuja como decorado.
- **Un modo nunca pregunta por un pretexto ni al revés.** Número nuevo en `BASE` = usarlo en la sim y anotarlo con `usa(j, 'clave')`: sin eso el medidor lo da por muerto.
- Las formas de los objetos de la sim son fijas (se declaran completas al crearse): si no, V8 va tres veces más lento.
- Tras tocar `datos.js`, `sim.js`, `bot.js` o `arenas.js`: `node games/standofflimits/tools/integra.mjs 160 --escribe` (unos 4 min) regenera `src/integracion.js`. Con 32 por celda sirve para explorar, pero el ruido es de ±9 puntos. Las pruebas exigen 90 % por elemento y por modo.
- `src/libro/`: `piezas.js` (la clase `Obra` junta formas en una malla con color por vértice; personajes en `F`), `partida.js` (dibuja una partida; decorado por modo en `VISTE`), `escena.js` (libro, cielo, cámara), `iconos.js` (un SVG por pretexto), `main.js` (páginas, capítulos y mandos). La Mera Verdad es el uniforme `verdad.uR`.
- El lienzo termina donde empieza la barra de abajo: con una barra opaca encima, Chromium sin GPU deja una franja vacía.
- `window.__standofflimits`: `manual = true` y `avanza(seg)` para capturas, `ve(página)`, `toma(sí)`, `C` (el cuento), `E` (la escena).
- `node games/standofflimits/tools/artefacto.mjs <carpeta>` junta el libro para publicarlo como artefacto.
