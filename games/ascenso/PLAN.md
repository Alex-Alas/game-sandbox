# ASCENSO web: plan de la versión completa

Decidido por Alex el 2026-12-21. Se deja s&box y el juego sigue aquí, en el navegador.
**Fuente:** `D:\Proyectitos\ascenso`, rama `hito-04-visual`, commit `f064f29` (privado). Es referencia; no se traduce línea por línea.

## Lo que pidió Alex

- Nada de entregas por fases ni de un minuto de gameplay por iteración. **La primera versión que juegue es una partida completa:** empezar, aprender, subir de nivel, progresar, ganar o perder y volver a entrar con algo nuevo.
- Ambición: sistemas completos, personajes y clases.
- Base de movimiento: Team Fortress 2 y Deadlock. También Risk of Rain 2, ULTRAKILL, Boomerang X, Titanfall 2, Dimenshot y juegos con buen gancho.
- Investigar primero las opciones de movimiento y después el ciclo de juego.
- Las salas de s&box se sentían planas, sin variedad ni identidad. Quiere altos, bajos, rampas, picos, caídas, estructuras y peligros del ambiente que den jugadas con estilo.
- Transmitir por efectos e iconos visuales, con el mínimo de texto.

## Partida completa (propuesta)

Título → elegir clase → tres mundos de la torre → jefe por mundo → final «matar el día» → resultados y desbloqueos → otra partida. Meta: 25 a 35 minutos al ganar.

- **Cada mundo:** 3 o 4 salas elegidas de un grupo, un recorrido vertical, un altar o tienda y un jefe. La ruta se escoge entre puertas con icono de recompensa.
- **Subir de nivel:** matar con estilo da experiencia; cada nivel ofrece 1 de 3 mejoras. Se acumulan y se combinan, como en Risk of Rain 2, y varias cambian el movimiento.
- **Reloj:** baja siempre; el estilo y los objetivos lo suben. Es la presión y se lee en la Línea de Temple.
- **Progreso permanente:** clases, armas alternas, mejoras nuevas en el grupo, dificultades y récords. Desbloquea opciones, no poder obligatorio.
- **Aprender jugando:** la primera sala enseña con geometría e iconos.

## Modo infinito

Pedido por Alex el 2026-12-21: jugar por el mayor puntaje antes de morir o de que se acabe el tiempo. Entra en la primera versión. El detalle es propuesta:

- **El tiempo es la vida.** No hay barra de vida: cada golpe quita segundos y en cero termina. Matar con estilo, los parry y limpiar salas devuelven tiempo.
- La torre no termina: salas de los tres mundos en orden variable, con jefe cada cinco.
- Suben la cantidad de enemigos, los élites y los peligros, y cada muerte devuelve menos tiempo. Así toda partida termina.
- Puntaje = estilo × altura alcanzada. El multiplicador baja al recibir daño.
- Mismas clases, niveles y mejoras que la partida normal.
- Récord por clase guardado en el navegador, con altura, mejor rango y mejoras usadas. Durante la partida se ve la marca del récord en la torre.
- Disponible desde el principio, sin tener que ganar antes.
- Pruebas: el bot termina partidas infinitas, el tiempo nunca crece sin límite y el récord sobrevive al recargar.
## El castillo

Pedido por Alex el 2026-12-22. La torre es **un castillo con forma de árbol**, como el de Drácula en Castlevania: abajo un solo pilar, y de ahí hacia arriba ductos, canales, pasillos y salas enormes que se extienden hacia arriba y a los lados, se ensanchan y se angostan. No es una subida recta.

- **Un solo castillo continuo**, no niveles sueltos. Desde afuera se ve lo que falta y lo que ya se subió.
- **Tipos de tramo:** pozo de subida, pasillo largo para correr, sala enorme, ducto angosto, puente o cornisa exterior y caída controlada. Nunca dos seguidos del mismo tipo, y cada región usa al menos cuatro.
- **Contraste:** después de un ducto angosto, una sala que se abre de golpe. Cada región tiene un tramo exterior donde se ve el castillo entero.
- **Dirección:** la ruta avanza hacia los lados y también baja. Al menos un tercio del recorrido no es subida.
- **Ramas:** en cada bifurcación el jugador elige rama por icono; las ramas se vuelven a unir antes del jefe.
- **Mapa:** la silueta del castillo-árbol, con la ruta hecha y las ramas posibles. Es también la pantalla de resultados.
- **Infinito:** el castillo sigue brotando ramas nuevas.

| Región | Lugar en el castillo | Forma |
|---|---|---|
| La Fragua | Raíz y pilar | Angosto, vertical, pozos y ductos con acero fundido |
| El Viento | Ramas | Salas colgantes, puentes, pasillos largos hacia los lados |
| El Filo | Copa | Salas enormes, agujas, mecanismos y el sol partido |

La identidad es propia: se toma la estructura, no diseños, nombres ni arte de Castlevania.
## Clases (propuesta)

Todas comparten correr, slide, salto con impulso conservado, control aéreo y wallrun. Cada una tiene su forma de volar.

| Clase | Combate | Movimiento propio |
|---|---|---|
| Cazador | Katana, desvío, parry, Tajo final | Gancho de péndulo y dash a objetivos |
| Artillera | Lanzacohetes y escopeta | Salto con explosión y planeo con control aéreo |
| Péndulo | Disco que va y vuelve | Se lanza hacia el disco en el aire y encadena |

## Mapas

Cada sala cumple todo esto, y se comprueba con una prueba automática cuando sea posible:

- Al menos tres alturas de combate y dos rutas entre ellas.
- Una estructura central que la identifique en silueta.
- Rampas que dan velocidad, una caída con recompensa y un punto alto disputado.
- Un peligro que también daña enemigos: prensas, cuchillas, vacío, corrientes de aire, acero fundido, plataformas que se rompen.
- Un circuito que se recorre sin tocar el suelo.

| Región | Identidad | Peligros |
|---|---|---|
| La Fragua | Fosos, cadenas, crisoles, luz de brasa | Acero fundido, prensas |
| El Viento | Puentes rotos y torres al vacío | Corrientes, derrumbes |
| El Filo | Hojas gigantes, mecanismos, sol partido | Cuchillas, gravedad inclinada |

## Enemigos

Los cuatro de s&box con IA nueva, cuatro más que castiguen quedarse en un solo plano, variantes élite y tres jefes que se pelean en movimiento y en vertical.

## Lenguaje visual

- Se conservan la Línea de Temple, la paleta, el sol cortado, el enemigo negro con canto claro y la muerte por corte limpio.
- Color + forma + movimiento por función. Iconos en puertas, mejoras, estados y peligros.
- La velocidad se ve y se oye: FOV, líneas, estelas, viento, inclinación y música por capas según el estilo.

## Técnica

- TypeScript + Three.js en `games/ascenso/`, con colisión propia de cápsula contra cajas orientadas y mallas convexas. Sin Rapier.
- Simulación a 120 Hz fijos sin importar Three.js, para probarla con `node --test`.
- Metros: valor de s&box × 0,0254; Y arriba.
- Salas como datos, construidas por módulos; así se agregan sin tocar el motor.
- Audio procedural. Guardado en `localStorage` con versión.
- Ratón y teclado; mando y táctil después de la primera versión.
## Números de partida (unidades de s&box)

- **Salto:** 1 aéreo de 340; salto de pared 340 afuera y 360 arriba.
- **Slide:** entra a 240, impulso 180, tope 720, fricción 230.
- **Wallrun:** 480 u/s, 1,75 s, gravedad 0,12.
- **Gancho:** alcance 1600, recogida 1000, péndulo hasta 1200, 3 s.
- **Dash:** alcance 900, velocidad 2400, salida 520 + 160 arriba, espera 0,35 s.
- **Katana:** alcance 120, corte 0,28 s, encadena al 60 %, imán 260, desvío 0,3 s, perfecto 0,12 s, hitstop 0,06 / 0,11 / 0,10 s.
- **Tajo:** 8 objetivos, marca 0,45 s, paso 0,08 s, tiempo a 0,1.
- **Reloj:** empieza en 100 s, máximo 180, muerte +1,5 s, sala +8 s, caída -4 s.

## Orden interno de construcción

No son entregas para Alex: son puntos de guardado, con commit y pruebas en cada uno.

1. **Investigación**, con fuentes, en `INVESTIGACION.md`: movimiento de los juegos de referencia, gancho, ciclo de partida, diseño de arenas. Termina en decisiones y números, y corrige las propuestas de este plan.
2. Motor de movimiento, colisión y pruebas; panel F1 para ajustar números jugando.
3. Combate y las tres clases.
4. Constructor de salas, peligros y los tres mundos.
5. Enemigos, élites y jefes.
6. Partida: rutas, experiencia, mejoras, reloj, estilo, progreso y guardado.
7. Gráficos, efectos, iconos, HUD, menús, sonido y música.
8. Un bot que completa partidas, pruebas, rendimiento y revisión en navegador real.
9. Registro en Vite, `tsconfig`, pruebas y portada; publicación en Pages.

**Lista para Alex cuando:** se puede ganar y perder una partida con cada clase, el modo infinito funciona de principio a récord, el progreso sobrevive al recargar, no hay errores en consola y se midió el rendimiento. El feel lo juzga Alex.

**Si la cuota no alcanza:** se recorta cantidad (salas, mejoras, enemigos), nunca el flujo completo. Un agente a la vez; Sonnet para lo mecánico.

## Atención

- Este repo es público: al publicar quedan a la vista el código web y este plan.
- Publicar en `master` afecta a los demás juegos: antes, `npm run build`, `npm test` y `npm run typecheck`.
- Lo investigado y lo que falta confirmar está en `INVESTIGACION.md`.