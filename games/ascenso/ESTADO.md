# ASCENSO — estado de la primera mitad

Se juega de punta a punta: título → clase → castillo → ganar, morir o quedarse sin tiempo → resultados → otra vez.

## Arquitectura

`src/sim/` es TypeScript puro a 120 Hz fijos (sin Three.js, DOM ni `Math.random`). `Partida.tick(entrada)` avanza un paso y `vaciar()` entrega los sucesos: es la única salida hacia render, HUD y sonido.

- `numeros.ts`: todos los números ajustables (`N`). F1 los edita en vivo y los copia como JSON.
- `colision.ts`: cápsula contra cajas orientadas y cascos convexos, rejilla y rayo. `jugador.ts`: movimiento común.
- `obra.ts`: piezas para armar un tramo. `tramos.ts`: 18 tramos sueltos, 4 ramas y los fijos. `castillo.ts`: generador con semilla y `levantar()`.
- `clases.ts`, `enemigos.ts`, `director.ts`, `peligros.ts`, `estilo.ts`, `partida.ts`, `bot.ts`.

`src/render/`: `materiales.ts` (Línea de Temple y demás shaders), `castillo3d.ts`, `figuras.ts`, `armas.ts`, `efectos.ts`, `escena.ts` (cámara, sol, posproceso, resolución dinámica). `src/ui/`: HUD, menús, mapa y panel. `src/main.ts`: flujo y `window.__ascenso`.

Convenciones: metros, Y arriba, yaw 0 mira a +Z y la derecha es −X. Un tramo nuevo se escribe con `Obra`, se agrega a `TRAMOS` y las pruebas exigen que un bot lo recorra solo con correr, saltar y trepar.

## Dónde se enchufa lo que falta

- **Jefes:** registrar en `JEFES[idDeArena]` (`partida.ts`) una función que devuelva un `Jefe` con `tick`. Hoy el registro está vacío y las arenas son tres oleadas.
- **Mejoras:** `jugador.mods` (`modsBase()`). **Experiencia:** `partida.xp` y el suceso `muerte`; todavía no hay niveles.
- **Sonido:** sumar una función a `oyentes` (`main.ts`). **Menús:** `Menus.alElegir`. **Teclas:** `TECLAS` (`entrada.ts`).
- **Dificultad y modo infinito:** opción `dificultad` y `castillo` de `Partida`. **Progreso:** `partida.resumen()` al terminar.

## Falta

Jefes, niveles y mejoras, modo infinito, guardado, sonido y música, menú de opciones, remapeo y gamepad.

## Fallas conocidas

- El equilibrio de tiempo y daño salió de bots; falta ajustarlo con una persona. Con muchas bajas el reloj se pega al tope de 180 s.
- Un enemigo puede nacer o quedar muy cerca de la cámara y taparla un instante.
- Menos del 10 % de las semillas da castillos que se alejan más de 700 m en horizontal.
- El bot esquiva mal las cuchillas giratorias horizontales, así que muere con frecuencia.

## Depurar

`npm run dev` y abrir `/games/ascenso/` (`?semilla=42` fija el castillo). En la consola, `__ascenso`:

`jugar(clase, semilla)`, `probar(tramo, clase, conEnemigos)`, `tramos`, `ir(índice o nombre)`, `mirar(x, y, z, yaw, pitch)`, `avanzar(segundos)`, `congelar(sí)`, `bot(sí)`, `estado()`, `partida`, `N`.

Pruebas: `node --test "games/ascenso/tests/*.test.mjs"`.
