# CHISPAZO · Sistema de diseño

> Estilo elegido por Alex el 2026-11-28 entre tres propuestas (neumórfico, cómic y mezcla): **neumórfico**, «la vibra
> original de Neuron Activation». El cómic quedó descartado: no combina con el dorado y su tipografía es demasiado
> genérica. Se pidió algo **sutil, delgado y elegante**. Este documento es la referencia para todo lo que se agregue.

## 1. La idea

Una **máquina de control de lujo** en la oscuridad: paneles de grafito con relieve suave, controles finos dibujados con
líneas blancas y una sola luz que dice «esto está vivo»: el **dorado**. Cuando la máquina habla, habla en **neón rojo**,
como un letrero de advertencia («¡GIRA!», «TE DIJE»). La interfaz no adorna el juego: **es** el juego.

Referencias: el concept art de Alex (paneles grafito anidados, botones dorados con un marco fino alrededor, iconos de
línea, filas de círculos huecos, «Do not trust HIM.» en neón rojo) y el género de *Neuron Activation* (multitarea con
paneles) más el ritmo de *WarioWare* (órdenes de una palabra, cada vez más rápido). Es un juego original: no copia
nombres, arte ni niveles de ninguno.

**No es:** cómic, contornos negros gruesos, colores saturados por panel, tipografía pesada o redondeada de caricatura,
cajas con sombra dura, emojis.

## 2. Principios

1. **La interfaz es el juego.** Cada control se tiene que sentir como un objeto: tiene relieve, peso, detentes y sonido.
2. **Luz, no tinta.** Toda la retroalimentación es luz: brillos, chispas, anillos finos y texto que se enciende. Nada se
   «pega» encima.
3. **Un color, un significado.** Dorado = vivo, bien, energía. Rojo = orden, peligro, fallo. Blanco fino = estructura.
   No se usa un color para decorar.
4. **Cada toque responde en el mismo cuadro:** movimiento + sonido + vibración (donde hay vibración).
5. **Todo cabe.** Nada hace scroll, en vertical ni en horizontal; la pantalla completa está siempre a un toque.
6. **60 cuadros en el teléfono.** Lo que se mueve va por `transform` y `opacity`; ver §8.

## 3. Tokens (en `src/style.css`, `:root`)

### Color

| Token | Valor | Uso |
| --- | --- | --- |
| `--bg` | `#232428` | fondo; el `body` lleva un degradado radial de `#2c2e33` arriba a `#1d1e21` abajo |
| `--panel` | `#27292d` | superficie; los paneles usan `linear-gradient(150deg, #2b2d32, #25272b)` |
| `--well` | `#1e1f22` | lo hundido (pistas, zócalos, teclas) |
| `--knob` | `linear-gradient(145deg, #2f3136, #25272b)` | lo que sobresale (perillas, palancas, botones chicos) |
| `--ink` | `#ecebe6` | texto principal |
| `--dim` | `#85878e` | etiquetas, texto secundario |
| `--faint` | `#4a4c52` | números de panel en reposo, marcas apagadas |
| `--line` / `--line-dim` | `rgba(236,235,230,.85)` / `.2` | líneas finas de los controles |
| `--gold` / `--gold-2` | `#f6c04a` / `#ffdf91` | vivo, acierto, energía; `--gold-2` es el centro caliente de un brillo |
| `--gold-a` / `--gold-b` | dorado al 40 % / 14 % | resplandores y rellenos tenues |
| `--gold-ink` | `#2a1d03` | texto sobre dorado |
| `--red` / `--red-2` / `--red-a` | `#ff3148` / `#ffd3d8` / rojo al 45 % | órdenes, apuro, fallo; `--red-2` es el centro del neón |
| `--k1` `--k2` `--k3` | dorado, blanco, rojo | los tres cables (los únicos «colores» de juego) |

### Superficies (sombras neumórficas, luz desde arriba a la izquierda)

| Token | Para |
| --- | --- |
| `--raise` | paneles, perillas, botones grandes: sombra oscura abajo a la derecha + luz arriba a la izquierda + filo interior |
| `--raise-sm` | controles chicos |
| `--sink` / `--sink-xs` | pistas, zócalos, teclas, LEDs apagados |

Regla: **nada se anima con `box-shadow`**. Los relieves son estáticos; los brillos que aparecen y desaparecen son capas
aparte (`.panel::after`, `.face > .ga`) que solo cambian de opacidad.

### Tipografía

- **Jost** (200–600, con itálica real): todo el texto. Fina y geométrica.
- **Doto** (matriz de puntos): solo números «de máquina», chicos: el número del panel, el multiplicador `×2`, la lectura
  del deslizador, el contador del botón y los `+210` que vuelan. Nunca para el puntaje grande ni para texto.

| Rol | Estilo |
| --- | --- |
| Logo | Jost 300 itálica, 40–64 px, espaciado .1em; «PA» en neón dorado |
| Orden («¡GIRA!») | Jost 500 itálica, 22–60 px según el panel; neón rojo |
| Letrero de acierto | Jost 500 itálica, 22 px, espaciado .16em, sin signos («PERFECTO», «AL PELO»); brillo dorado |
| Letrero de fallo | igual, en neón rojo («TARDE», «ESA NO», «TE DIJE») |
| Puntaje | Jost 300, 24–32 px, cifras tabulares |
| Etiquetas (PUNTOS, nombre del panel) | Jost 500, 8.5–10 px, MAYÚSCULAS, espaciado .24–.3em, `--dim` |
| Botón grande | Jost 500, 15–18 px, espaciado .42em, sobre dorado |
| Texto corrido | Jost 400, 14 px, `--dim` |

### Forma y espacio

- Radios: panel 20 px, tarjeta 24 px, botón grande 16 px, botón de icono 12 px.
- Separación del tablero: `clamp(8px, 2.1vmin, 14px)`.
- Líneas: 1–1.6 px. Los controles se dibujan con líneas, no con rellenos.
- Áreas táctiles de 40 px como mínimo (botones de icono); los controles de los paneles crecen con el panel (`cq` units).

## 4. Componentes

### Panel (`.panel > .face`)

Cabecera de 28 px: número en Doto, nombre en etiqueta y un LED; debajo, el cuerpo (`.pb`, un *container* de tamaño:
los controles se miden en `cqw/cqh/cqmin` y se acuestan o paran solos según la forma del panel).

| Estado | Cómo se ve |
| --- | --- |
| reposo | grafito, control en su posición de descanso, LED hundido |
| **vivo** (`.active`) | contorno dorado tenue + resplandor (`::after`), la **mecha** encima, LED dorado que parpadea, número dorado |
| apurado (`.hurry`, último segundo) | mecha, contorno y LED en rojo; el panel tiembla ±0.45° |
| resuelto (`.cleared`) | control al 14 %, **sello** dorado (aro + palomita que se dibujan), LED dorado fijo |
| enfriándose (`.cool`, tras un fallo) | control al 35 % durante 1.2 s, después vuelve a reposo |
| enfocado (`.focused`, ronda de a uno) | el panel vuela al centro y crece hasta 2.7×; los demás bajan al 20 % |

### Mecha (`.timer`)

El tiempo del panel es su propio borde: una línea dorada de 2 px con un halo de 7 px que se consume **desde arriba al
centro en el sentido del reloj**, con una chispa blanca en la punta. Rojo en el último segundo, con tic cada 0.2 s.

### HUD

Puntaje (izquierda), multiplicador `×N` en un pozo con filo dorado, combo en itálica dorada (solo desde ×2), pausa y
pantalla completa a la derecha. Debajo, el rayo, la barra de energía (pozo de 10 px, relleno dorado; la parte perdida
queda en rojo y se va con retraso) y **seis luces** (círculos huecos que se encienden con cada panel resuelto).

### Botones

- **Grande** (JUGAR, SEGUIR, OTRA): dorado con degradado, marco fino dorado a 6 px alrededor (como el concept), texto
  oscuro espaciado.
- **Secundario**: relieve chico, texto en etiqueta.
- **Icono**: 40 × 40, relieve chico, icono de línea de 1.6 px.
- **Pantalla completa**: fijo arriba a la derecha, sobre todas las pantallas (z-index 60).

### Controles de los paneles

| Panel | Orden | Control |
| --- | --- | --- |
| PALANCAS | ¡IGUALA! | 4 pistas hundidas con perilla que salta con resorte; arriba, aros huecos (dorados = encender) |
| PERILLA | ¡GIRA! | perilla en relieve con aro fino interior e indicador hueco; 36 marcas, arco dorado + punto de luz como meta |
| DESLIZADOR | ¡AJUSTA! | ranura hundida, perilla rectangular con lectura en Doto; la meta es una franja entre dos líneas doradas |
| BOTÓN | ¡MACHACA! | disco en reposo → disco dorado brillante con cuenta regresiva; aro de progreso fino |
| CABLES | ¡CONECTA! | enchufes en relieve con núcleo de color, zócalos hundidos con aro; cable con comba de resorte. Se agarra el enchufe más cercano al dedo y el cable entra solo al pasar cerca de su zócalo |
| TECLADO | ¡REPITE! | 3 × 3 teclas hundidas con un cuadradito que se enciende en dorado |
| GIROSCOPIO | ¡CENTRA! | pozo redondo con cruz fina, aro de meta punteado y una perla blanca. En multitarea es **¡EMBOCA!**: hoyo en el borde y flecha; basta inclinar hacia ese lado (sin viento ni sostener) |
| BOTÓN ROJO | ¡NO TOQUES! | disco en relieve con aro de neón rojo que tienta («PULSA», «VAMOS», «¿NO?») |
| ORIENTACIÓN | ¡VOLTEA! | teléfono de línea fina que gira, arco punteado con flecha |

## 5. Movimiento

Los resortes son físicos (rigidez *k*, amortiguación *c*), se simulan una vez y se pasan a curvas `linear()` para
WAAPI y transiciones CSS (`src/motion.js`; sin soporte de `linear()` caen a una `cubic-bezier` con rebote).

| Resorte | k / c | Para |
| --- | --- | --- |
| `snap` | 520 / 34 | la cámara que vuela al panel (llega rápido, sin rebote visible) |
| `pop` | 420 / 17 | botones, sellos, letreros, palancas |
| `wob` | 320 / 11 | aplastar al tocar, el `×N` que aparece |
| `soft` | 170 / 21 | el reacomodo del tablero al girar la pantalla |

Curvas fijas: `out` = `cubic-bezier(.16,1,.3,1)` para salidas de luz; `in` = `cubic-bezier(.7,0,.84,0)` para lo que se
va. Los parpadeos de neón usan `steps()`, nunca un fundido suave.

### Coreografías

- **Panel que se enciende (de a uno):** la cámara vuela (`snap`, ~0.4 s) mientras suena un *whoosh*; la orden se
  enciende letra por letra como un tubo (26 ms por letra, con un parpadeo) y se va hacia arriba a los 0.56 s. La mecha
  empieza a correr después de 0.4 s de gracia.
- **Acierto:** chispas doradas desde el dedo, anillo fino, destello dorado dentro del panel (capa `.ga`), sello que se
  dibuja (aro 360 ms, palomita 300 ms), letrero que entra cerrando el espaciado de letras, `+N` que vuela en arco al
  puntaje (que salta al llegar), barra de energía que destella; la cámara vuelve a los 0.43 s.
- **Fallo:** el panel se corta en franjas (*glitch* de 320 ms en 8 pasos), destello rojo interior, letrero rojo, un trozo
  rojo de energía se desprende y cae, la pantalla tiembla y se tiñe de rojo al 14 %.
- **¡CHISPAZO!:** ola de luz por los seis paneles (65 ms entre cada uno), destello dorado de pantalla, 60 chispas y dos
  anillos desde el centro, «CHISPAZO» gigante en neón dorado con el nuevo `×N` en Doto, sacudón; después el tablero
  **gira en ola** (cada panel rota 90° y vuelve con otro microjuego).
- **Girar el teléfono:** la grilla pasa de 2 × 3 a 3 × 2 y cada panel viaja de su lugar viejo al nuevo (FLIP con `soft`,
  25 ms entre paneles). Si había un panel enfocado, se recentra.

## 6. Retroalimentación por evento

| Evento | Vista | Sonido | Vibración |
| --- | --- | --- | --- |
| tocar un control | aplaste + chispa chica | clic con tono | 8 ms |
| detente (perilla, deslizador) | marca que se enciende | clic seco | 3–4 ms |
| orden | neón rojo | golpe grave | 12 ms |
| acierto | ver §5 | arpegio que sube con el combo | 18 ms |
| fallo | ver §5 | zumbido | 40-30-70 ms |
| último segundo | rojo + temblor | tic cada 0.2 s | — |
| energía baja (< 25 %) | barra roja que late | latido | — |
| chispazo | ver §5 | subida + acorde + golpe | 30-40-90 ms |
| sin energía | paneles que se apagan en ola | caída | 80-60-140 ms |

## 7. Layout

- **Vertical:** HUD (42 px) · energía · tablero 2 × 3. **Horizontal:** tablero 3 × 2; con menos de 600 px de alto (el
  teléfono acostado) el HUD pasa a una columna de 88 px a la izquierda (puntos, multiplicador, combo, energía vertical
  que se llena desde abajo, puntitos de abajo hacia arriba, pausa y pantalla completa) y el tablero se queda con todo el
  alto: con el HUD arriba perdía ~80 de 390 px y los retos quedaban chicos. `syncBar()` (main.js) mide si la barra está
  parada y cambia `scaleX` por `scaleY`.
- El reto ORIENTACIÓN **no espera a que rote la pantalla** (rotar reacomoda todo el tablero en plena partida): gana
  cuando la gravedad dice que el teléfono quedó de costado (o parado, si empezó de costado), `tilt.roll`/`tilt.mag` de
  `sensors.js`; mientras corre traba la orientación donde se pueda (Android en pantalla completa) y la suelta 1,6 s
  después. Sin sensor, se gira el dibujo con el dedo o la pantalla de verdad.
- Si igual se gira la pantalla a mitad de partida: los paneles se reacomodan con FLIP, CABLES vuelve
  a anclar sus cables (`resize`) y GIROSCOPIO toma de nuevo la referencia. La inclinación sale de la gravedad en el
  marco del teléfono (`sensors.js`), no de beta/gamma sueltos: acostado y medio parado, gamma llega a ±90 y salta.
- Márgenes con `env(safe-area-inset-*)` en los cuatro lados; el `#app` es `position: fixed; inset: 0` y el tablero toma
  todo lo que sobra (`minmax(0, 1fr)`): **nunca hay scroll**.
- Las tarjetas (título, pausa, fin) caben en un teléfono acostado: con poco alto pasan a dos columnas.
- El panel enfocado crece hasta llenar el tablero (97 % del ancho o 95 % del alto, tope 2.7×) sin tapar el HUD.

## 8. Rendimiento

Reglas:

1. Animar solo `transform` y `opacity`. **Nunca** `filter`, `box-shadow`, `width` ni `letter-spacing` en algo que dure
   (los letreros sí cierran el espaciado al entrar: son nodos sueltos y duran 0.4 s).
2. Lo que cambia en cada cuadro vive en su capa: la mecha del panel vivo (`will-change` solo mientras corre) y la
   energía (`scaleX`). Pero **sin capas permanentes de más**: cada capa se paga en cada cuadro (en la traza, *Commit* y
   *Layerize* eran lo más caro; quitar las capas fijas del `#app` y de las mechas apagadas bajó *Commit* un 10 %).
   Las animaciones con `fill` que quedan vivas también promueven capas para siempre: el sello de los paneles resueltos
   se suelta al terminar (`stamp`). Con tres paneles resueltos había 50 capas; hoy 22.
   Lo que se toca muchas veces por segundo (MACHACA) tiene su capa solo mientras corre (`.panel.active …`), reinicia la
   misma animación en cada toque (no las apila) y no lleva transiciones que repinten en cada cuadro.
   DESLIZADOR mueve la perilla y el relleno con `transform` (riel `.frun`, `scaleX`), mide la pista una vez al agarrar
   y aplica el último `pointermove` una vez por cuadro. Al cambiar de reto, el resto del tablero se apaga con una sola
   capa encima (`#board::before`), no bajando la opacidad de cinco paneles, y la orden (`shout`) es una sola capa (antes,
   una por letra). La LED del panel vivo parpadea solo en el apuro: con 3 paneles resueltos, de 23 a 17 capas.
3. El DOM solo se toca si el valor cambió (puntaje, energía, aro de espera).
4. El canvas de chispas no se toca si no hay chispas, va a lo sumo a 1.5× de densidad y tiene tope de 220 partículas.
5. Nada de `setTimeout` en el juego: el reloj propio (`after`, `sleep`) avanza con el bucle (y así la grabación de la
   portada es determinista).
6. **Calidad liviana automática:** si dos ventanas seguidas de 2 s promedian más de 24 ms por cuadro, `html.lite` baja
   los brillos de texto y las sombras, y las chispas van a la mitad y sin halo. `?lite=1` la fuerza; `?hd=1` la impide.

Medido el 2026-11-28 con `tools/bench.mjs` (Chromium sin GPU, teléfono emulado de 390 × 780 a 2.5×, CPU frenada ×4,
la misma partida guionada de 22 s). Es una emulación, no un teléfono real:

| | primera demo (3 estilos) | este estilo optimizado (dos corridas) |
| --- | --- | --- |
| hilo principal ocupado | 815 ms por segundo | 465–496 ms por segundo |
| script / estilo / layout | 69 / 107 / 31 ms/s | 31–34 / 55–62 / 21 ms/s |
| cuadros por segundo | 54.5 | 58.8–59.3 |
| cuadro p95 | 33.3 ms | 16.8 ms |
| cuadros de más de 33 ms | 1.6–2.3 % | 0.2–0.6 % |

Lo que más pesaba en la primera demo: el canvas de chispas se borraba en cada cuadro aunque estuviera vacío, el puntaje y
la barra de energía forzaban layout en cada cuadro, había `filter: brightness()` animado sobre paneles con sombras y la
mecha tenía `drop-shadow` mientras se redibujaba. Hoy la variación entre corridas es de ±5 %.

## 9. Agregar un panel nuevo

Un microjuego es un módulo en `src/micro/` registrado en `src/micro/index.js`:

```js
export default {
  id, name: 'NOMBRE', verb: '¡ORDEN!', dur: 4.5 /* o (ronda) => s */,
  build(pb) { /* dibuja el reposo dentro de .pb */ },
  start(pb, ctx) { /* arma la partida */ return { update(dt) {}, auto(dt, dedo) {}, stop() {} }; },
  winOnTimeout?: true, winMsg?: 'TEXTO',
};
```

- `ctx` da `level`, `multi`, `S` (sonidos), `haptic(ms)`, `spark(x, y, n)`, `win(x, y)` y `fail(x, y, texto)`.
- El control se dibuja con los tokens de §3 y unidades `cq*`; tiene que funcionar acostado y parado.
- Cada interacción tiene su sonido, su vibración y su movimiento (§6).
- `auto` es el piloto automático: mueve el dedo fantasma y juega como una persona (lo usan las pruebas y la portada).
- Orden de una palabra con ¡!; nombre del panel en MAYÚSCULAS; texto de la interfaz tuteando.
