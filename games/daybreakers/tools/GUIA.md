# Cómo se hace una sala

Cada sala es una función que devuelve una `Obra` (lápiz en `src/sim/obra.ts`, leelo entero) y una `Ficha` en su tanda (`src/sim/lotes/loteNN.ts`). Tomá de modelo `src/sim/formas.ts` (plantas libres: `trebol`, `panal`, `medialuna`, `quebrada`), `src/sim/alturas.ts` (torres) y `src/sim/salas.ts` (`crisol`: el horno con su arco). Metros. Se entra por (0, y, 0) mirando a +Z; `o.d.entradas[0].p = v3(0, 1, 0)` si el piso está en 1.

```ts
import type { Ficha } from '../tramos.ts'; import { Obra } from '../obra.ts'; import { v3 } from '../vec.ts';
import { cuna, losa, plano, polar, recinto } from '../formas.ts'; import { azul, borde, cornisa, percha, rebote, red, rodeo, tiro, via } from '../fuera.ts';
export const SALAS: Ficha[] = [{ id: 'bodega', regiones: ['fragua', 'temple'], hacer: bodega }]; export const NOMBRES = { bodega: 'LAST CALL' };
```

## El cuerpo
Salto 1,57 m de alto; doble 3,2; se trepa un borde a 1,55 sobre los pies. Corre a 9,6 m/s. **Ruta a pie: cada paso sube 3 m como mucho y cruza 6 m como mucho.** Gancho 42 m. Una persona mide 1,8 y ocupa 0,8. Puerta: 6 × 5,5.

## Lo que lleva cada sala
- **Planta irregular** con `recinto` (polígono; huecos `[lado, y0, y1, ancho]`; primero la entrada, `[k, 1, 6.5]`). Nunca una caja ni un cuadrado. El lado de la entrada va sobre z=0 y centrado en x=0; el de la salida, sobre el borde del volumen, mirando a +Z (`o.salida(x,y,z)`), a +X (`,1`) o a −X (`,3`). Lados de puerta: 7 m o más. Ninguna ventana en los últimos 3 m de arriba. Límite 78 × 48 × 78; lo normal, 45–65 de lado y 24–40 de alto.
- Piso y techo: `losa(o, ps, centro, y, grueso)`; con `k0` deja abierto el medio (por ahí entra el sol). Solo sirve si la planta se ve entera desde `centro`; si no, `cuna` por pedazos.
- **Tres alturas o más** para pelear y moverse, y la salida más alta que la entrada (entre +4 y +20; pozos hasta +35).
- Un objeto protagonista, reconocible de lejos, que dice qué es el lugar. Y cinco o más piezas propias alrededor, con razón de estar ahí.
- `ruta` (con el bot): puntos donde se pisa, uno por cada salto o giro. Rieles y barras son atajos: nunca el único camino.
- `puesto('suelo', …)` 4 o más (6 en una sala), `'percha'` 2+, `'aire'` 2+; `disco('tiempo'…)` y `disco('vida'…)`; `ancla` 1–4 en lo alto, al aire. Salas (`tipo 'sala'`) terminan en `.cierra()`; las demás, no.
- Movimiento: dos o más entre riel, pared azul (`correr`, o `girada(..., 'correr')`), corriente (`viento`), tambor, barra (`barra(x,y,z,largo,yaw)`: el caño a ~3,3 m sobre el piso del que se salta, 2,2 m libres adelante y atrás), prensas, cuchillas, `fragil`, agua, fundido.
- Una ventana ancha con algo afuera (`rodeo`, `azul`, `rebote`) si la planta lo permite. Si complica, sin exterior.
- `o.d.quiebra = true` si la planta no se ve entera desde un punto.

## Materiales
`muro` `piso` `pieza` (piedra tallada) `viga` (oscuro: hierro o madera) `correr` (azul) `invisible`. Formas: `caja`, `losa`, `rampa`, `girada`, `prisma` (truncado: sirve para columnas, conos, ménsulas), `casco` (cualquier convexo). Curvas: varios `casco` seguidos (barriles, arcos con dovelas, cúpulas). `adorno('brasa', x,y,z, ancho,alto,fondo)` es metal al rojo que alumbra; `adorno('cadena', x,y,z, 0,largo,0)` cuelga hacia arriba. Los estandartes, arcos y muebles de los muros los pone el juego solo.

## Lo que no se perdona (dicho por quien dirige)
- **Nada flota.** Toda losa se apoya en un muro, en una columna, en una ménsula (`prisma` angosto abajo y ancho arriba, tocando la losa y el muro) o cuelga de cadenas que llegan al techo.
- **Nada se atraviesa**: ni piezas metidas en otras de forma rara, ni caras en el mismo plano.
- **Todo tiene sentido en un castillo.** Una rampa lleva a algún lado. Una escalera se sube. Nada puesto al azar ni repetido en fila sin razón; lo simétrico, simétrico de verdad.
- **Nada que se parezca a otra cosa sin querer**: dos redondeles juntos son ojos, un tubo con anillos es un gusano.
- Un horno no es un cuadro de lava pegado: tiene boca, fondo, arco y brasas adentro. Igual con todo lo demás: hueco si es hueco, con espesor si es macizo.
- Sin espacios muertos: ningún rincón de más de 12 × 12 m sin nada. Tampoco amontonado: se tiene que poder correr.
- Nada de cajas sueltas haciendo de adorno.

## Revisar
```
node tools/verificar.mjs id        # ✗ hasta que no quede ningún ERROR; los AVISO se miran
node tools/fotos.mjs id            # hojas en tools/salida/id-1.jpg …: abrilas con Read y mirá las nueve fotos de cada una
```
Las fotos cubren más del 90 % de lo que se ve de la sala. Se corrige y se vuelve a sacar hasta que no haya nada que objetar.
