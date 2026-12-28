# ASCENSO

Código en `games/ascenso/`. Las reglas comunes están en el `CLAUDE.md` de la raíz.

Movement shooter en primera persona (teclado y ratón) sobre un castillo flotante procedural: cuatro clases, 61 mejoras, cuatro jefes, rieles, agua con marea, juramentos, castillo del día, el Día (un ojo que no aprendió a cerrarse) como final y modo infinito donde el tiempo es la vida. Plan y decisiones en `PLAN.md` y `ACTUALIZACION.md`, referencias en `INVESTIGACION.md`, arquitectura y fallas conocidas en `ESTADO.md` (en la carpeta del juego).

- `src/sim/` es pura (120 Hz fijos, Node la corre sin compilar, imports con `.ts`, sintaxis borrable; una prueba verifica que no use DOM, Three ni `Math.random`): `Partida.tick(entrada)` avanza y `vaciar()` entrega los sucesos, única salida hacia `src/render/`, `src/ui/` y `src/sonido.ts`. Los números están en `numeros.ts` (F1 los edita en vivo).
- Convenciones: metros, Y arriba, yaw 0 mira a +Z y la derecha es −X. En el infinito el castillo se poda: `tramos`, `pasos`, `rutas` y `porTramo` quedan con huecos, así que se recorren con `forEach`/`filter`, no con `for…of`.
- Los efectos crean mallas todo el tiempo: su geometría sale de `unica()` (`efectos.ts`); una nueva por efecto se acumula en la GPU.
- Imagen: `revelado.ts` dibuja a un lienzo HDR con resplandor propio (sin EffectComposer); la piedra pasa antes por un pase de solo profundidad. El decorado (`decorado.ts`, piezas en `piezas.ts`) va por reglas y con instancias; sus geometrías llevan `userData.compartida` y no se liberan con la partida.
- Historia: textos y canon en `historia.ts`; los nombres visibles de las clases (Afilador, Fogonera, Relojero, Hilandera) no son los internos (`cazador`, `artillera`, `pendulo`, `hilandera`).
- Guardado en localStorage `ascenso` (`progreso.ts`, versión con migraciones; `leer` tolera cualquier basura).
- `window.__ascenso`: `jugar(clase, semilla, { dificultad, infinito, arma })`, `probar(tramo, clase, conEnemigos)`, `bot(sí)`, `avanzar(seg)`, `congelar(sí)`, `estado()`, `partida`, `vista`, `progreso`.
