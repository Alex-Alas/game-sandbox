# ABISMO

Código en `games/abismo/`. Las reglas comunes están en el `CLAUDE.md` de la raíz.

Roguelite dentro de roguelite, survivor vertical para teléfono. Tres sistemas acoplados: **dash con
marca** (i-frames; atravesar enemigos los marca y la marca sube el daño 65 %; el Bruto y el Verdugo
solo se abren así), **arena del reloj** (los dashes perfectos y las marcas cargan arena; gastarla
dilata el tiempo: la tinta va al 32 %, el peregrino al 88 %) y el **Guardián** por patrones
(rayo que cortan los pilares, barrido en cono, nova, invocación) con ventana de **núcleo expuesto**
que recibe el doble. Arte ocultista pulp procedural, audio Web Audio.

- `src/sim.js` pura (Node): `createSim`/`step(s, {x,y,slow}, dt)`, `requestDash(s, dir)`,
  `damageFoe`, `estimateDps`. `attachHelpers` cuelga `nearest`/`kthNearest`/`shoot` del estado para
  que las armas de `data.js` disparen sin importar la sim. Los enemigos aparecen **alrededor del
  jugador** (210-340 u) y tienen comportamiento propio por `kind` (`walk`, `lunge`, `shoot`, `bomb`,
  `armored`, `shield`). El jefe rota `BOSS_ROT` (no repite) y su vida es
  `(BOSS_HP + estimateDps * BOSS_SECS) * (1 + ngp*0.35)`, así la pelea dura parecido con cualquier
  build; `BOSS_AT = 120`.
- `src/data.js`: 6 armas (una es aura orbital), 9 pasivas, 16 reliquias (NG+), 6 enemigos, 4 pilares
  y las constantes del jefe/dash (`DASH`: cargas, i-frames, ventana de perfecto, dilación).
- `src/render.js`: alto contraste tinta/pergamino; piso **cacheado** en un canvas aparte (papel,
  manchas, velas, huesos, sello y runas dibujadas) porque redibujarlo cada cuadro costaba 30 fps en
  un teléfono sin GPU; backdrop de catedral solo si el círculo no tapa la pantalla; viñeta y luz del
  peregrino como sprites cacheados; telegrafías (embestida, mira, haz, cono, nova) y velo de dilación.
  DPR limitado a 1.5.
- `src/main.js`: joystick flotante + botón **DASH** y botón **TIEMPO** (mantener), teclado
  WASD/flechas, ESPACIO dash, SHIFT dilatar; hit-stop y sacudón por evento. `window.__abismo`:
  `start()`, `advance(seg, bot)`, `dash(dir)`, `input(v)` (grabación), `state()`, `sim()`, `save`,
  `showcase()`.
- Tests: `node --test games/abismo/tests/*.test.mjs` — cubren dash/marca, perfecto, dilación,
  armadura del Bruto, patrones y fases del jefe, calibración por DPS, reliquias, determinismo y
  serialización.
