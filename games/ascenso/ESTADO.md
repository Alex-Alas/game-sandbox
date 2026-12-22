# ASCENSO — estado

Completo de punta a punta: título → clase, arma, modo, dificultad y juramentos (o el castillo del día) → castillo de cuatro regiones → ganar, morir o quedarse sin tiempo → resultados y desbloqueos → otra vez.

## Arquitectura

`src/sim/` es TypeScript puro a 120 Hz fijos (sin Three.js, DOM ni `Math.random`). `Partida.tick(entrada)` avanza un paso y `vaciar()` entrega los sucesos: es la única salida hacia render, HUD y sonido.

- `numeros.ts`: los números ajustables (`N`). F1 los edita en vivo y los copia como JSON. `DIFICULTADES` está en `partida.ts`.
- `colision.ts` (cápsula contra cajas y cascos convexos), `jugador.ts` (movimiento común), `clases.ts` (armas y habilidades) e `hilandera.ts` (la cuarta clase). `rieles.ts` y `agua.ts`: geometría y consultas de rieles, marea y corrientes.
- `obra.ts`, `tramos.ts`, `temple.ts` y `pruebas.ts`: piezas, tramos, los de EL TEMPLE y las salas selladas. `castillo.ts`: `generar(semilla)`, `infinito(semilla)`, `brotar`, `podar` y `levantar`.
- `enemigos.ts` (los cuatro básicos), `mentes.ts` (plomada, zarza, arpía, mortero, anguila y rondana), `jefes.ts` (Fraguador, Veleta, Campana, Sol Partido y el final), `zonas.ts` (ataques avisados), `director.ts`, `peligros.ts`.
- `juramentos.ts`: las siete reglas y `diario(fecha)`. `sellos.ts`: puertas selladas y sus pruebas.
- `mejoras.ts`: 61 mejoras, tres rarezas, ofertas y modificadores. `estilo.ts`: rango y pureza. `bot.ts`: el que juega solo.

`src/progreso.ts`: guardado versionado (v3), desbloqueos y racha del día. `src/entrada.ts`: teclado y ratón remapeables. `src/sonido.ts`: efectos y música por capas. `src/render/`: `moldes.ts` y `figuras.ts` (enemigos), `castillo3d.ts`, `efectos.ts`, `armas.ts`, `materiales.ts`, `escena.ts`. `src/ui/`: HUD, menús, mapa, iconos, lecciones y panel. `src/main.ts`: flujo y `window.__ascenso`.

Convenciones: metros, Y arriba, yaw 0 mira a +Z y la derecha es −X. En el infinito los arreglos del castillo quedan con huecos: recorrerlos con `forEach`/`filter`. Un tramo nuevo se escribe con `Obra` y se agrega a `TRAMOS`; las pruebas exigen que un bot lo recorra solo con correr, saltar y trepar. Una mejora nueva necesita su icono en `iconos.ts`.

## Ganchos para la tanda B (luz, agua, decorado, sonido y música)

Todo sale como suceso `{t, d}` por `Partida.vaciar()`; las posiciones son de mundo. El sonido y los efectos de hoy son mínimos, para reemplazar.

- **Marea:** `partida.marea` (0 baja, 1 alta), `mareaFija`, `mareaRitmo`; suceso `marea {sube, n, cerca}`. Cada agua viva es un peligro `t: 'agua'` en `lev.porTramo[i]` con `caja`, `baja`, `dir`, `vel` y su altura actual `y`. El vapor es `t: 'vapor'` con `on` y `avisa`; las balsas, `t: 'flota'`.
- **Rieles:** `lev.rieles` y `partida.tejido` (los hilos) son `Riel`: `k` cadena, canaleta, filo o hilo; `ps`, `largo`, `vibra {s, v, t}` (dónde, con qué velocidad y cuándo lo pisaron) y `vence` en los hilos. `enRiel(r, s)` da punto y tangente. `jugador.riel` dice en cuál va. Sucesos `riel {p, id, dir, v}` y `riel-fin {p, id, m, v, como}`.
- **Agua y choque térmico:** `salpica {p, v}`, `surca {p, v}`, `corriente-lanza {p, v}`, `vapor-lanza {p}`, `quiebre {p, id, k}`. En los enemigos, `rojo` y `quiebre` (segundos).
- **LA CAMPANA:** `campana {p, r}` en cada toque, `campana-arde {p}` al encenderse; `jefe.ataque` y `jefe.fase`.
- **Hilandera:** `aguja`, `aguja-clava {p, n, dir}`, `hilo {a, b, id}`, `hilo-falla`, `hilo-corta {p}`, `hilo-fin {id}`, `jala {p, de, n}`, `hebra-choca {p}`, `honda {p, dir, k}`, `cierre {lineas, dura}`, `cierre-fin {p, n}`. En la clase: `tension`, `cosidos`, `marca`.
- **Salas selladas y juramentos:** `sello-entra {k, regla}`, `sello-va`, `sello-falla`, `sello-abre {p, k}`, `sello-sale`; `partida.prueba` y `partida.brasero` (0 a 1).
- **Aspecto que quedó correcto y sin pulir:** `matAgua`, `matVapor`, `matRiel`, `AIRE.temple` en la paleta, moldes `anguila`, `rondana` y `campana`, arco de las puertas en `castillo3d.ts`. La música solo cambia de raíz en EL TEMPLE.

## Medido con bots (16 castillos por clase, enemigos y reloj reales)

| | Cazador | Artillera | Péndulo | Hilandera |
|---|---|---|---|---|
| BRASA, victorias | 15/16 | 14/16 | 14/16 | 15/16 |
| ACERO, victorias | 11/16 | 11/16 | 12/16 | 15/16 |
| BRASA, duración media de las ganadas | 15,8 min | 13,5 min | 16,5 min | 12,1 min |
| ACERO, duración media de las ganadas | 16,3 min | 14,9 min | 16,5 min | 12,5 min |

Hilandera con punzón en BRASA: 7/8. El bot no usa la honda a propósito ni entra a las salas selladas.

## Fallas conocidas

- La duración por victoria no está comprobada con una persona: los bots tardan menos porque no dudan ni se pierden.
- El equilibrio salió de bots. La Hilandera es la más fuerte en sus manos; en ACERO lo más duro es el Fraguador, las cuchillas de la vaina y la cima.
- Los juramentos y el castillo del día están probados por reglas, no con partidas enteras de bots.
- La racha usa el reloj del equipo: cambiar la fecha la altera.
- Sin gamepad ni controles táctiles.

## Depurar

`npm run dev` y abrir `/games/ascenso/` (`?semilla=42` fija el castillo). En la consola, `__ascenso`:

`jugar(clase, semilla, { dificultad, infinito, arma, juramentos })`, `probar(tramo, clase, conEnemigos)`, `tramos`, `ir(índice o nombre)`, `mirar(x, y, z, yaw, pitch)`, `avanzar(segundos)`, `congelar(sí)`, `bot(sí)`, `estado()`, `partida`, `progreso`, `vista`, `N`.

Pruebas: `node --test "games/ascenso/tests/*.test.mjs"`.
