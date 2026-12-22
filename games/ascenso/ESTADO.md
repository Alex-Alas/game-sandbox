# ASCENSO — estado

Completo de punta a punta: título → clase, arma, modo y dificultad → castillo → ganar, morir o quedarse sin tiempo → resultados y desbloqueos → otra vez.

## Arquitectura

`src/sim/` es TypeScript puro a 120 Hz fijos (sin Three.js, DOM ni `Math.random`). `Partida.tick(entrada)` avanza un paso y `vaciar()` entrega los sucesos: es la única salida hacia render, HUD y sonido.

- `numeros.ts`: los números ajustables (`N`). F1 los edita en vivo y los copia como JSON. `DIFICULTADES` está en `partida.ts`.
- `colision.ts` (cápsula contra cajas y cascos convexos), `jugador.ts` (movimiento común), `clases.ts` (armas y habilidades).
- `obra.ts` y `tramos.ts`: piezas y tramos. `castillo.ts`: `generar(semilla)`, `infinito(semilla)`, `brotar`, `podar` y `levantar`.
- `enemigos.ts` (los cuatro básicos), `mentes.ts` (plomada, zarza, arpía y mortero), `jefes.ts` (Fraguador, Veleta, Sol Partido y el final), `zonas.ts` (ataques avisados), `director.ts`, `peligros.ts`.
- `mejoras.ts`: 47 mejoras, tres rarezas, ofertas y modificadores. `estilo.ts`: rango y pureza. `bot.ts`: el que juega solo.

`src/progreso.ts`: guardado versionado y desbloqueos. `src/entrada.ts`: teclado y ratón remapeables. `src/sonido.ts`: efectos y música por capas. `src/render/`: `moldes.ts` y `figuras.ts` (enemigos), `castillo3d.ts`, `efectos.ts`, `armas.ts`, `materiales.ts`, `escena.ts`. `src/ui/`: HUD, menús, mapa, iconos, lecciones y panel. `src/main.ts`: flujo y `window.__ascenso`.

Convenciones: metros, Y arriba, yaw 0 mira a +Z y la derecha es −X. En el infinito los arreglos del castillo quedan con huecos: recorrerlos con `forEach`/`filter`. Un tramo nuevo se escribe con `Obra` y se agrega a `TRAMOS`; las pruebas exigen que un bot lo recorra solo con correr, saltar y trepar. Una mejora nueva necesita su icono en `iconos.ts`.

## Medido con bots (16 castillos por clase, enemigos y reloj reales)

| | Cazador | Artillera | Péndulo |
|---|---|---|---|
| BRASA, victorias | 14/16 | 16/16 | 13/16 |
| ACERO, victorias | 15/16 | 10/16 | 12/16 |
| BRASA, duración media | 11,5 min | 11,1 min | 13,8 min |

Un bot que se queda sin hacer nada un tercio del tiempo gana 9 de 18 en BRASA y tarda de 14 a 19 min. Los 30 infinitos medidos terminaron, entre 1,8 y 11,6 min y entre 45 y 263 m.

## Fallas conocidas

- La meta de 25 a 35 minutos por victoria no está comprobada con una persona: los bots tardan menos porque no dudan ni se pierden.
- El equilibrio de tiempo y daño salió de bots. En ACERO la Artillera es la más floja; los puntos duros son el Fraguador y las zarzas del final.
- Caerse una y otra vez en el primer tramo de EL VIENTO puede gastar todo el reloj.
- Un enemigo puede quedar muy cerca de la cámara y taparla un instante.
- Menos del 10 % de las semillas da castillos que se alejan más de 700 m en horizontal.
- Sin gamepad ni controles táctiles.

## Depurar

`npm run dev` y abrir `/games/ascenso/` (`?semilla=42` fija el castillo). En la consola, `__ascenso`:

`jugar(clase, semilla, { dificultad, infinito, arma })`, `probar(tramo, clase, conEnemigos)`, `tramos`, `ir(índice o nombre)`, `mirar(x, y, z, yaw, pitch)`, `avanzar(segundos)`, `congelar(sí)`, `bot(sí)`, `estado()`, `partida`, `progreso`, `vista`, `N`.

Pruebas: `node --test "games/ascenso/tests/*.test.mjs"`.
