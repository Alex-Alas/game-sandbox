# DRAWN APART

Antes se llamaba DAYBREAKERS; la carpeta, la dirección, `window.__daybreakers` y la llave de guardado conservan el nombre viejo a propósito (los enlaces y las partidas guardadas siguen sirviendo).

Código en `games/daybreakers/`. Las reglas comunes están en el `CLAUDE.md` de la raíz.

Versión alternativa de ASCENSO, copiada de él y con vida propia: un arreglo en uno no pasa solo al otro. La simulación es la misma (valen las notas de ASCENSO sobre `src/sim/`, convenciones, infinito y `unica()`); cambian la historia, los nombres, el arte y la interfaz.

- La guía de arte y de nombres es `ARTE.md`: nada tiene cara, y los nombres propios van en inglés y sin determinante en ningún idioma, tampoco dentro de una frase.
- Los nombres visibles no son los internos (`guardian` es Gatekeeper, `hilandera` es Loominary, `fragua` es EMBERHOLD); mandan `src/historia.ts` y `src/sim/jefes.ts`.
- Criaturas en `src/render/bestiario.ts`, `bestias.ts` y `difuntos.ts` (piel pintada con `pellejos.ts` y `pintor.ts`); jefes y objetos en `criaturas.ts`, `reliquias.ts`, `nocturnas.ts` y `colosos.ts`. Ayudantes en `oficio.ts`. El tercer valor que decide cómo se pinta una pieza es `dato`: 1 punto débil, 2 lo que daña, 3 encendido, 4 alma.
- Vitrinas: `arte/hoja.html` (criaturas; con `?revisa=1` busca piezas sueltas y ojos tapados) y `arte/muebles.html` (muebles); no entran en el build.
- Guardado en localStorage `daybreakers`; depuración en `window.__daybreakers`, con las mismas funciones que `__ascenso`.
