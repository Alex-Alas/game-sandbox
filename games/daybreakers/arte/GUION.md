# Guion para grabar las viñetas del cómic

Cada personaje tiene seis viñetas. Hoy las llenan animaciones dibujadas; una toma grabada con el nombre correcto las reemplaza sola, sin tocar código.

## Cómo grabar

1. Entrar al **laboratorio** (Opciones → LABORATORIO). Ahí se elige personaje, enemigos y reino, y nada interrumpe.
2. Opciones: campo de visión 100°, sacudida 50 %, contorno enemigo SÍ, calidad ALTA. Que se vea limpio.
3. Grabar a 1920×1080 y 60 cuadros, sin micrófono.
4. **Cada toma dura de 3 a 4 segundos** y se repite en bucle: empezar y terminar mirando más o menos lo mismo.
5. Una sola idea por toma. La acción importante, en el segundo 1; el resultado, en el 2.
6. Lo que importa va **en el centro**: la viñeta es casi cuadrada y recorta los costados.

Para convertir (sin sonido, 480 px de alto, liviano):

```bash
ffmpeg -i toma.mp4 -an -vf "crop=ih*1.2:ih,scale=-2:480,fps=30" -c:v libvpx-vp9 -crf 38 -b:v 0 cazador-gancho.webm
```

Guardarla en `src/ui/tomas/` como `<personaje>-<habilidad>.webm`. Conviene que cada una pese menos de 400 KB.

## Tomas

### EDGEWISE · `cazador`

| Archivo | Enemigos | Reino | Qué hacer |
|---|---|---|---|
| `cazador-katana` | 3 SHEARLING | WORKSHOP | Entrar corriendo y dar los tres cortes seguidos; el tercero, al que queda en pie |
| `cazador-desvio` | 1 HOCUS FOCUS | CHECKMATE | Quieto, de frente. Esperar el disparo y devolverlo: que se vea cómo lo tumba |
| `cazador-dash` | 2 SHEARLING lejos | HIGH NOON | Embestir a uno y, sin frenar, al otro |
| `cazador-patada` | 2 SHEARLING en fila | DOLLHOUSE | Cargar la dropkick y mandar al primero contra el segundo |
| `cazador-gancho` | 1 HOCUS FOCUS en el balcón | STORYBOOK | Gancho al anillo del techo, soltar arriba y caerle encima |
| `cazador-cruza` | 4 SHEARLING | BLOOD MASS | Tajo de paso cruzando a los cuatro |
| `cazador-tajo` | 5 SHEARLING | INKWELL | Definitivo con todos a la vista |

### FIREBRAND · `artillera`

| Archivo | Enemigos | Reino | Qué hacer |
|---|---|---|---|
| `artillera-cohete` | 3 SHEARLING juntos | WORKSHOP | Un cohete al piso, en el medio de los tres |
| `artillera-escopeta` | 1 GATEKEEPER | DOLLHOUSE | Pegarse y disparar; después, tiro al piso para despegar |
| `artillera-pegote` | 2 SHEARLING | INKWELL | Pegar dos bombas y explotarlas |
| `artillera-fuelle` | 1 HOCUS FOCUS | HIGH NOON | Soplar el disparo de vuelta |
| `artillera-impulso` | — | CHECKMATE | Impulso de costado esquivando |
| `artillera-planeo` | — | LAST LIGHT | Cohete a los pies y planear hasta el balcón |
| `artillera-caldera` | 2 SHEARLING | SICK DAY | Salto de vapor con los dos justo abajo |
| `artillera-sifon` | 4 SHEARLING separados | WORKSHOP | Juntarlos en un montón y tirar un cohete |
| `artillera-salva` | 5 SHEARLING | BLOOD MASS | Definitivo desde el aire |

### CLOCKWISE · `pendulo`

| Archivo | Enemigos | Reino | Qué hacer |
|---|---|---|---|
| `pendulo-disco` | 3 SHEARLING en fila | WORKSHOP | Lanzar la rueda: que pegue a la ida y a la vuelta |
| `pendulo-lance` | 2 HARPOON | HIGH NOON | Lanzarse a una y rebotar hacia la otra |
| `pendulo-impulso` | — | CHECKMATE | Impulso en el aire sobre un hueco |
| `pendulo-patada` | 1 SHEARLING | DOLLHOUSE | Pisotón y dropkick encadenados: salir disparado |
| `pendulo-clava` | 3 SHEARLING | INKWELL | Clavar la rueda delante de ellos y dejar que entren |
| `pendulo-estallido` | 3 SHEARLING | SICK DAY | Rueda en el medio y explotarla |
| `pendulo-caza` | 5 SHEARLING | BLOOD MASS | Definitivo |

### LOOMINARY · `hilandera`

| Archivo | Enemigos | Reino | Qué hacer |
|---|---|---|---|
| `hilandera-aguja` | 1 HOCUS FOCUS lejos | WORKSHOP | Ráfaga hasta tumbarlo |
| `hilandera-hilo` | — | STORYBOOK | Tender el hilo a la pared de enfrente y correr por él |
| `hilandera-impulso` | — | CHECKMATE | Impulso para subirse al hilo |
| `hilandera-patada` | 2 SHEARLING | DOLLHOUSE | Patada que manda a uno contra el otro |
| `hilandera-jala` | 3 SHEARLING | INKWELL | Coser a los tres y jalar: que choquen |
| `hilandera-lanzar` | 2 SHEARLING | HIGH NOON | Coser y aventar hacia arriba |
| `hilandera-cierre` | 5 SHEARLING | BLOOD MASS | Definitivo |

### WICKED · `veladora`

| Archivo | Enemigos | Reino | Qué hacer |
|---|---|---|---|
| `veladora-farol` | 2 HARPOON | MIDNIGHT 98 | Soltar polillas y mirar cómo los buscan |
| `veladora-vela` | 2 SHEARLING | STORYBOOK | Plantar una vela y alejarse mientras pelea sola |
| `veladora-impulso` | — | CHECKMATE | Impulso entre dos velas |
| `veladora-patada` | 1 SHEARLING | DOLLHOUSE | Patear a uno hacia adentro del círculo |
| `veladora-trueque` | 3 SHEARLING encima | INKWELL | Dejarse rodear y cambiar de lugar |
| `veladora-candela` | 3 SHEARLING | SICK DAY | Tres velas y explotarlas a la vez |
| `veladora-misa` | 5 SHEARLING | BLOOD MASS | Definitivo con el círculo cerrado |

## Manual de técnicas

Mismo formato, con el nombre `tecnica-<id>`: `salto-slide`, `salto-impulso`, `pared-pared`, `riel-salto`, `rebote`, `dropkick`, `trasvase`, `afuera`, `barra`, `cadena`. Conviene grabarlas con CLOCKWISE en el laboratorio, salvo `afuera`, que se graba en el museo entrando a WATCHTOWER.
