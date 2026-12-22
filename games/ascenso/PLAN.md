# ASCENSO web: plan de migración

Decidido por Alex el 2026-12-21: se deja s&box y el juego sigue en el navegador, dentro de este repo.
**Motivo:** el gameplay y los gráficos no dieron el feel que buscaba; quiere más flexibilidad y probar más rápido.
**Fuente:** `D:\Proyectitos\ascenso`, rama `hito-04-visual`, commit `f064f29` (repo privado). Queda de referencia; no se borra.

## Regla principal

No se traduce el C# línea por línea: copiaría un feel que no convenció. Se conservan las ideas y los números sirven de punto de partida. **Primero el feel, después el contenido.** Ninguna fase avanza sin que Alex la juegue.

## Técnica

- TypeScript + Three.js, en `games/ascenso/`. Las dos ya son dependencias del repo.
- Colisión propia: cápsula contra cajas orientadas (el nivel son cajas y rampas). Sin Rapier: el control del movimiento tiene que ser total. FLECHAZO ya usa Three.js con colisión propia; revisar qué se puede reutilizar.
- Simulación a 120 Hz fijos, separada del render e interpolada. La lógica no importa Three.js, así se prueba con `node --test`.
- Unidades en metros: valor de s&box × 0,0254. Z arriba pasa a Y arriba.
- Audio procedural con Web Audio. En s&box nunca hubo una dirección de sonido y es parte del peso del golpe.
- Ratón y teclado primero. Táctil y mando, después de la fase 3.
- Objetivo: 60 fps en la laptop de Alex, calidad ajustable y carga menor a 5 s. Son metas, no mediciones.

## Qué se rescata

| Parte | Destino |
|---|---|
| Slide, wallrun, wall jump, doble salto, gancho y dash dirigido | Se rehacen, ajustados en vivo |
| Katana, combo de 3, imán, desvío y parry perfecto | Se rehacen con más peso, sonido e impacto |
| Tajo final, estilo que da tiempo, reloj, nueve mejoras | Se portan las reglas, luego se balancean |
| Enjambre, tirador, guardián, vigía | Se portan las ideas; se rehace la IA |
| Línea de Temple, paleta, sol cortado, muerte por corte limpio | Se conserva la identidad; shaders nuevos en GLSL |
| Salas armadas con cajas | No se portan: se diseñan para el movimiento nuevo |
| Editor, escenas, HUD Razor, shaders de s&box | Se descartan |

## Números de partida (unidades de s&box)

- **Salto:** 1 aéreo de 340; salto de pared 340 afuera y 360 arriba.
- **Slide:** entra a 240, impulso 180, tope 720, fricción 230.
- **Wallrun:** 480 u/s, 1,75 s, gravedad 0,12.
- **Gancho:** alcance 1600, recogida 1000, péndulo hasta 1200, 3 s.
- **Dash:** alcance 900, velocidad 2400, salida 520 + 160 arriba, espera 0,35 s.
- **Katana:** alcance 120, corte 0,28 s, encadena al 60 %, imán 260, desvío 0,3 s, perfecto 0,12 s, hitstop 0,06 / 0,11 / 0,10 s.
- **Tajo:** 8 objetivos, marca 0,45 s, paso 0,08 s, tiempo a 0,1.
- **Reloj:** empieza en 100 s, máximo 180, muerte +1,5 s, sala +8 s, caída -4 s.

## Fases

**1. Feel.** Una sala de prueba con todo el movimiento, la katana, enjambre y tirador. Incluye desde el primer día la cámara (FOV, inclinación, sacudida), hitstop, sonido y panel F1 para cambiar cada número jugando y copiar los valores.
*Pasa si* Alex quiere seguir moviéndose aunque no haya objetivo.

**2. Una sala excelente.** Oleadas, reloj, estilo, muerte y reintento instantáneo, los cuatro enemigos y la Línea de Temple terminada en esa sala.
*Pasa si* Alex la repite sin que se lo pidan.

**3. La torre.** Salas grandes unidas por recorridos, altares de mejoras, Tajo final, jefe y final «matar el día». Menú, ajustes, récords y guardado.

**4. Profundidad.** Salas en orden variable, más mejoras que cambian la forma de jugar, modificadores, desafío diario con semilla y fantasma del mejor tiempo. Humo y sigilo se prueban aquí.

**5. Pulido.** Rendimiento, accesibilidad (sacudida, destellos, FOV, teclas), táctil y mando, video y ficha definitiva de la portada.

## Primera tanda

1. Registrar `games/ascenso/` en `vite.config.js`, `tsconfig` y `npm test`.
2. `sim/`: colisión y movimiento, con pruebas de no atravesar paredes, rampas, salto de pared, péndulo y resultado igual a 30, 60 y 144 fps.
3. `render/`: cámara, sala, katana y primer shader de la línea.
4. `combate/`: corte, desvío, parry, enjambre y tirador.
5. `audio/` y panel F1.
6. `npm run build`, `npm test`, `npm run typecheck` y prueba real en el navegador.
7. Ficha «En construcción» en la portada y publicación en Pages.

Un solo agente hace la fase 1, porque el feel depende de que todo encaje; lo mecánico va a Sonnet. Sin swarms hasta la fase 3.

## Atención

- Este repo es **público** y el de Ascenso es privado: al publicar, el código web y este plan quedan a la vista.
- Publicar en `master` afecta el sitio donde están los demás juegos: se compila y se prueba antes.

## Pendiente de Alex

Qué falló en el feel: velocidad, control, peso de los golpes, cámara, enemigos u otra cosa. No frena la fase 1; decide qué se ajusta primero.
