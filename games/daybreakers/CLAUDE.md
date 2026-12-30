# DRAWN APART

Antes se llamaba DAYBREAKERS; la carpeta, `window.__daybreakers` y la llave de guardado conservan el nombre viejo a propósito. La página pública es `games/drawn-apart/index.html`, que carga este mismo código; `games/daybreakers/index.html` desvía ahí (los enlaces viejos siguen sirviendo) y es la que usa el escritorio. Las dos tienen que ser iguales: lo cuida `tests/enlace.test.mjs`.

Lo que se pidió y lo que falta está en `PENDIENTES.md`: leelo al empezar y tachalo al terminar.

Código en `games/daybreakers/`. Las reglas comunes están en el `CLAUDE.md` de la raíz.

Versión alternativa de ASCENSO, copiada de él y con vida propia: un arreglo en uno no pasa solo al otro. La simulación es la misma (valen las notas de ASCENSO sobre `src/sim/`, convenciones, infinito y `unica()`); cambian la historia, los nombres, el arte y la interfaz.

- La guía de arte y de nombres es `ARTE.md`: nada tiene cara, y los nombres propios van en inglés y sin determinante en ningún idioma, tampoco dentro de una frase.
- Los nombres visibles no son los internos (`guardian` es Gatekeeper, `hilandera` es Loominary, `fragua` es EMBERHOLD); mandan `src/historia.ts` y `src/sim/jefes.ts`.
- Criaturas en `src/render/bestiario.ts`, `bestias.ts` y `difuntos.ts` (piel pintada con `pellejos.ts` y `pintor.ts`); jefes y objetos en `criaturas.ts`, `reliquias.ts`, `nocturnas.ts` y `colosos.ts`. Ayudantes en `oficio.ts`. El tercer valor que decide cómo se pinta una pieza es `dato`: 1 punto débil, 2 lo que daña, 3 encendido, 4 alma.
- **Jefes:** ocho para cuatro torres. En cada vuelta salen dos de siempre (`src/sim/jefes.ts`) y dos ministros (`src/sim/ministros.ts`); lo decide `quienEspera` con la semilla. Las piezas de los ataques (`pensar`, `abanico`, `columna`) están en `ataques.ts`. Una zona puede ser una franja o media sala (`corte`) o viento (`tira`); viajan al invitado y `replica.ts` las mide. `new Partida({ jefe })` fuerza a uno.
- **Torres de jefe** (`src/sim/torres.ts` las arma, `src/sim/asalto.ts` las juega): una sola sala de tres pisos (`PISOS`, `ALTO`), con id `arenaAlta<Región>`. Al perder un tercio el jefe se escapa (`escapar`), se abre la `compuerta` y hay que treparla; en la subida se asoma (`Enemigo.asoma`: no cuenta como rival y nada lo hiere). `Partida.torre` dice en qué piso va. Una sala suelta sin torre se pelea entera en un piso. Las cuatro subidas de antes (`subidas.ts`) son salas comunes. En SIN FIN las regiones salen de una bolsa (`regionDe`): los ocho jefes antes de repetir.
- **HARDLINE** (`src/sim/hardline.ts`): la `cima` tiene tres pisos; en cada uno hay sellos (`nucleo`) que romper para poder herirlo. Suelta `sube-final` al cambiar de piso, y la tinta sube atrás.
- **Economía por dificultad:** `DIFICULTADES` (`partida.ts`): `forja` es lo que cuesta subir de nivel, `furia` y `cuesta`, el lacre y cuánto se endurece con cada jefe.
- **Grabados** (`src/sim/grabados.ts`): el segundo sistema de mejoras. En MOTÍN y REVUELTA los enemigos traen capas de lacre (`lacre`) que se rompen con grabados, pagados con planchas que se ganan recibiendo pocos golpes. En SIN FIN, cada dos jefes, `reimprimir` cambia todas las cartas por un atributo permanente. Esas dos ofertas se pueden rechazar con `elegir(-1)`.
- **Sinergias** (`src/sim/sinergias.ts`): dieciséis cartas y cinco obras que juntan el equipo inicial de cada personaje.
- **Medir la dificultad:** `node tests/piloto-dificultad.mjs 2`. Metas en MOTÍN: 75/50/25 % por jefe y 10 a 15 % de victorias. **Medir el rendimiento:** `tools/rendimiento.mjs`.
- **Historial de actualizaciones:** `src/versiones.ts`. La primera es el panel del título; al publicar algo se agrega ahí y se sube `NOVEDADES`.
- **Castigos que no son daño** (`src/sim/males.ts`): cada uno se contagia por la causa del golpe (`DEJA`) o por `Bola.mal`; `enredar` pasa la entrada por ellos. Las bolas `falsa` son cebos: devolverlas pasma. Los enemigos que los traen están en `bromistas.ts`.
- **Nadie se tira solo:** `src/sim/pisada.ts`. Todo enemigo que camina frena en el borde (`alBorde`) y salta con `brincar`, que solo elige pisos firmes; lo que empuja quien juega sigue cayéndose. `node tests/piloto-caidas.mjs [sala]` mide cuántos se mueren solos.
- **La escopeta** (`N.escopeta`): un toque a media recarga se pierde (`seco`) y solo queda en cola si falta menos de `cola`. `Artillera.cargada` va de 0 a 1 y de ahí salen la animación (`Arma.recargar`), la mira y los sonidos (`quiebra`, `cierra-canos`).
- **Pisotón + dropkick:** `Jugador.caudal` guarda lo que se cayó y `Patada.envion` lo suma al lanzamiento.
- **La voz:** todo en impersonal, salvo el tutorial (`sim/gira.ts`), que habla de «tú». Lo revisa `tests/voz.test.mjs`. El texto de una mejora dice de qué es cada porcentaje.
- Vitrinas: `arte/hoja.html` (criaturas; con `?revisa=1` busca piezas sueltas y ojos tapados) y `arte/muebles.html` (muebles); no entran en el build.
- Guardado en localStorage `daybreakers`; depuración en `window.__daybreakers`, con las mismas funciones que `__ascenso`.

## Los reinos

- Un «lienzo» (`src/sim/lienzos.ts`) es el mundo de una sala: sus reglas (`REGLA`) son simulación, y cómo se dibuja (`src/render/estampa.ts`) es solo vista. `Partida.pintar()` lo cambia al cruzar y suelta el suceso `portal`. `alba` es el castillo de siempre, sin útil ni reglas.
- **Útiles prestados:** `src/sim/prestadas.ts`, uno por reino, tecla `prestado`. Se cargan con las bajas (`CARGA`). El daño va con tipo `p-<reino>` y lo que le hace al cuerpo está en `sacudir`, que también corre el anfitrión para los golpes del invitado. Lo que se ve está en `src/render/utiles.ts` (calcomanías del atlas de iconos).
- **La ficha** (`src/ui/reino.ts`): la primera vez que se entra a un reino el juego se detiene y cuenta su regla y su útil; sigue con clic o Espacio. Al cruzar de nuevo solo sale el nombre, y el resto se relee en la pausa. Los reinos vistos se guardan en `visitados`. Nada que haya que leer va flotando en medio de una pelea.
- **Lugares que no son salas:** `src/sim/reinos.ts` (aldeas, monumentos, cuevas, islas). `src/sim/retos.ts` le pone a cada sala su prueba de movimiento, y las pruebas verifican que se pueda llegar a la salida.
- **Lo que se ve, choca:** `src/sim/cuerpos.ts` le da cuerpo (material `bulto`, que no se dibuja) a cada adorno grande con las medidas con que lo talla `paisaje.ts`, y ubica los muebles del castillo, que `decorado.ts` solo dibuja. Un adorno grande nuevo lleva su línea en `CUERPO`; lo que rebota (hongos y toldos), en `REBOTA`, con el aro claro de «saltá acá». Lo que se dibuja sin cuerpo (roca, listones) no asoma más que el radio de quien juega. Nada mueve un cuerpo de un salto: `llevarA`. La entrada de la primera sala se tapia en `alzar`; en el castillo sin fin baja una reja (`atras`). Lo cuida `tests/colisiones.test.mjs`.
- Criaturas de un solo reino: mentes en `src/sim/foraneos.ts`. Follaje en `src/render/follaje.ts`: hojas recortadas, nunca esferas.
- **Interfaz: cómic-punk.** Tres hojas en orden: `estilo.css` (dónde va cada cosa), `fotocopia.css` (papel negro roto y letras de nota de rescate, `recortes.ts`) y `punk.css` (tintas de color, paneles torcidos, estallidos, globos y falla; manda sobre las otras). Los papeles los hace `arte/papeles.py`; el afiche del título (paneles a dos tintas y la banda recortada), `arte/portada.py`, con `hoja.html?k=heroe-cazador,…&col=5&sinfondo=1`.
- **Iconos:** calcomanías de cómic: tintas planas de color, trama, contorno de pincel y borde crema a tijera. La vista gira la pieza 48°: lo que tiene frente va dentro de `mira(…)`. La calavera (`craneo`) y la bota (`borcego`) son un solo modelo que se estampa en todos los iconos que las usan. Se modelan en `arte/iconos.py`, `arte/mejoras.py` y `arte/resistencia.py`, los entinta `arte/iconos.ts`, los retratos salen de `arte/retratos.py` y todo se pega con `arte/agrega.py`; `src/ui/atlas.ts` es generado, no se toca a mano. `iconos.webp` es la hoja maestra y el juego no la carga: usa `src/ui/iconos/<fila>.webp`, que `recorte.py` escribe a la vez (descomprimir la hoja entera trababa 0,8 s).

## La resistencia

- La historia (`src/historia.ts`): HARDLINE, una pluma con corona, partió el mundo en reinos con un tirano, un decreto y un solo estilo legal cada uno (`MUNDO`: `tirano`, `decreto`, `libre`). Mezclar estilos hace fallar el dibujo. El tiempo es la señal de BACKTALK, la radio pirata; la vida es tinta y la moneda, pines. Las claves de adentro conservan los nombres viejos (`dia`, `astro`, `cera`, `presagio`, `castillo`, `uDia`): no se muestran.
- **El escudo y la equis:** en GLSL, `ESCUDO` (`materiales.ts`) para cielos y estandartes; en malla, `escudo` y `equis` (`oficio.ts`). La equis del cielo se borra con `uDia`.
- **El telón** (`#telon` en `index.html`, estilos al final de `punk.css`): tapa la carga y los finales; solo se anima con `transform` y `opacity` porque el hilo principal está ocupado.
- **Jaulas** (`src/sim/presos.ts`, modelo en `src/render/presos.ts`): tres golpes o una patada. Vaciar una sala con dos o más es un levantamiento (`alza`). El capo de un reino que no es `alba` es su tirano: baja más seguido mientras siga en pie y al caer abre lo que quede (`derroca`). La gente y los tiranos se guardan en `libres` y `tiranos`.
- **La falla:** en pantalla es `uGlitch` (`revelado.ts`), que se pide con `fallar(cuánto, segundos)` en `escena.ts`; en los cuerpos, `uFalla` (`materiales.ts`); en la interfaz, `corre-tinta` y `fallaA/B`. Siempre a doce por segundo, corta, y apagada con menos movimiento o con Destellos en 0.
- **Gritos** (`src/render/gritos.ts`): las onomatopeyas; `GRITO` dice qué suceso grita qué. Escriben profundidad para que el entintado no las raye.

## La primera visita

- Orden: título → «A TU MEDIDA» (`verMedida`; `src/ui/medida.ts` pasa la sensibilidad de otros juegos y `src/ui/probador.ts` es el campo de tiro) → gira → prólogo → clase. Solo para guardados sin `prologo` en el cuaderno ni `gira` en lo aprendido; después está en Opciones. `__daybreakers.girar()` la abre.
- La gira: `src/sim/gira.ts` es pura (salas, pasos y cuándo se cumple cada uno) y `src/gira.ts` es el cartel. A los 14 s sin lograr un paso se puede saltear con Enter.
- La gira termina en el **laboratorio** (`src/laboratorio.ts`, sala en `sim/laboratorio.ts`): no hay pantalla de fin. Las salas ya jugadas se sueltan con `Partida.soltarAntes`. También se entra por el portal del museo, desde el cómic y desde Opciones; al revés, su puerta del fondo da al museo. `Enter` abre el panel.
- **El cómic de la selección y el manual** son viñetas de recortes animados (`src/ui/vinetas.ts`, textos en `fichas.ts`, estilos en `comic.css`). El cómic cae cerrado a la derecha, sobre la pila de los ya vistos (`Menus.pila`), y se abre con un clic: un rectángulo áureo de dos páginas iguales. Todas sus medidas salen de `--u` (un centésimo del alto), así que lo que entra en una pantalla entra en todas: no usar `px` ni `vw` adentro. La tapa son tres dibujos (reino, villano y figura, `portada/tapa-*.webp`) que hace `arte/tapas.py` con los modelos del juego; el logo va entre el villano y la figura, y cada capa se corre según el cursor (`--mx`, `--my`). Lo que grita cada una está en `TAPA` (`fichas.ts`). Un video en `src/ui/tomas/` con el nombre correcto reemplaza a la viñeta (`arte/GUION.md`).
- **Las mejoras** se dan vuelta de a una (`src/ui/revela.ts`): el primer clic salta la animación y no se puede elegir hasta medio segundo después del último. Se mueven por capas con `--ax` y `--ay` (`inclinar` en `cartas.ts`, distancias al final de `punk.css`).
- **La flecha de la salida** (`src/sim/salida.ts`, `Hud.guiar`) apunta al último punto del camino que se ve; crece con poco reloj.
- El homenaje a byRoxter está en el vestíbulo del museo (`src/render/homenaje.ts`, reglas en `museo.ts`).
- Mientras se juega la gira se prepara lo de los otros reinos (`luego` en `escena.ts`), de a una cosa.
- **El ratón:** no se juega sin tenerlo fijo. Se suelta en la pausa y en las mejoras; el mapa no lo suelta. Si el navegador lo niega, se pide de nuevo con un clic.

## De a dos

- `src/red.ts` es el hilo directo entre navegadores (WebRTC); `src/sala.ts` solo los presenta con un código de cuatro letras, por el servidor de salas de DOWNCASTLE. Ese servidor tiene que estar desplegado para que el código sirva fuera del desarrollo; si no contesta, la pantalla ofrece la invitación por enlace.
- Si el hilo se corta y la sala sigue viva, `cortado()` en `main.ts` ata otro durante 25 s con el juego en espera. `__daybreakers.cortar()` lo provoca.
- **El cuerpo de la otra persona:** una malla con esqueleto. `src/render/huesos.ts` dice dónde se dobla cada uno y qué hueso lleva cada prenda (una prenda nueva se anota ahí; las pruebas la reclaman); `ademanes.ts` decide la pose: postura según lo que hace, gestos encima y mirada, con el aire de cada personaje en `GARBO`. Todo suceso de `GESTOS` tiene su gesto o está en `SIN_GESTO`. Lo que se sostiene (muro, riel, barra…) viaja en `Pose.e` (`EST`). `__daybreakers.espejo(5)` pone un doble que repite lo que se hace; `hoja.html?k=heroe-cazador&gesto=corte&u=0.3` (o `&va=12`, `&est=4&aire=1`) muestra una pose.
- El reloj es uno para los dos y manda el del anfitrión. Al llegar a cero quedan nueve segundos (`N.duo.rescoldo`) para juntarse y quedarse juntos segundo y medio; cada vez devuelve menos y a la cuarta se termina.

## Demo, escritorio y nube

- **Edición** (`src/edicion.ts`): `EDICION=demo` al compilar deja dos personajes (`DE_DEMO`) y hasta GRITO. Sin la variable es el juego completo, también en GitHub Pages. `TIENDA` enciende los botones de compra y `ANUNCIOS` el proveedor (`src/anuncios.ts`, solo entre partidas). Los precios no se escriben en el código.
- **Escritorio** (`escritorio/`, Electron, con su propio `package.json`): `npm run start` lo abre, `npm run arma` deja la aplicación en `sale/<canal>/`, `npm run demo` la demo suelta. `--prueba` abre, espera el título y sale; `DRAWN_APART_DATOS` cambia la carpeta de datos. Vender y publicar: `escritorio/PUBLICAR.md`.
- El juego le habla solo por `src/escritorio.ts` (`ESCRITORIO` es null en el navegador). El origen `app://juego` no se cambia nunca.
- **Actualizaciones:** la app de itch.io (`--itch`) o, para el zip, paquetes `.asar` firmados (`src/paquetes.cjs`); uno que falla dos veces antes del título se descarta. Lo que cambia en `escritorio/src/` no viaja en un paquete: hay que subir `cascaron`.
- **Nube** (`nube/`, sin desplegar): une con `src/union.ts`, nunca pisa. Un campo nuevo de `Progreso` se agrega también ahí.
- `.github/workflows/escritorio.yml` arma y abre las tres en cada PR que toque `escritorio/`; a itch.io sube solo a mano.

## Rendimiento: cruzar un portal no puede trabar

- **Armas:** los diez modelos, la bota y lo de la mano izquierda están en `src/render/rayadas.ts` (paleta rosa, amarillo, violeta, celeste y naranja, con púas, cintas y goteos); `arsenal.ts` guarda los materiales y `armas.ts` las poses. `vestuario.ts` pone esas mismas armas en la mano del cuerpo entero: se dibujan una sola vez.
- **Los cinco de cuerpo entero** se pintan como el bestiario (~200 ms cada uno): `aprontar()` los viste en los ratos libres desde los 14 s de abierta la página (antes demoraba los fondos de la selección), y se detiene con el ratón fijo. Cada `Prenda` de `vestuario.ts` nombra su material y su `mano`; lo que tiene miles de caras chicas (armas, puños) va `llana`: un tono por cara, sin pintar. Al cambiarlos, regenerá la banda del título: `hoja.html?k=heroe-cazador,heroe-artillera,heroe-pendulo,heroe-hilandera,heroe-veladora&col=5&w=5000&h=1000&alto=3.1&cy=1.25&sinfondo=1&yaw=-0.45,-0.8,-0.3,-0.3,-0.2` → `python arte/portada.py banda.png`, y poné en `BANDA` (`menus.ts`) los anchos que imprime.
- **Probá la versión compilada** (`npm run build` + `npx vite preview`), no solo el dev server: el minificador cambia los nombres de las funciones, así que ningún id puede salir de `fn.name` (`tests/compilado.test.mjs` lo cuida).
- **Nada se compila ni se sube al aparecer.** `Escena.tareas` prepara de a poco (varias por cuadro detrás del telón, una cada dos cuadros jugando): horizontes de los mundos del castillo, un ejemplar de cada enemigo y las formas de las salas vecinas (`Castillo3D.alTallar` → `calentar`). `Revelado.ensayar()` dibuja la variante del paso final que solo se usa al cruzar. Un material nuevo que aparezca a mitad de partida tiene que pasar por `calentar`.
- **Al abrir y detrás del telón también va todo de a ratos:** los sombreadores se piden por tandas (`pide`/`pidiendo`), nadie dibuja con uno a medias (`Revelado.listo`, `presto`) y las texturas de los gritos se suben de a una (`turno`). Preguntarle algo a un programa sin terminar frena la página entera.
- **Cambiar de personaje no rehace el reino:** los fondos de la selección quedan armados en `casas`.
- **Las salas se tallan antes de llegar** (`labra`, hasta 5 pasos adelante). `acaba(1)` solo termina de golpe la sala que se pisa.
- **Lo de adentro de una sala vecina de otro mundo no se dibuja** hasta estar a 9 m de su portal (`asoma`), salvo que las dos sean al aire libre. Por eso la membrana cuelga de la piedra y no del grupo de adentro.
- **`adaptar`** no juzga los cuadros de un cruce ni los tirones sueltos, y devuelve la resolución que quitó cuando la máquina va al ritmo del monitor.
- **Lo que aparece peleando se ensaya en `Efectos.ensayar`** (materiales de avisos, gritos y útiles; las texturas de los gritos se suben ahí) y en `Hud.ensayar` (lo que el navegador pinta por primera vez, detrás del telón). Un material de efecto nuevo va en `raros`.
- **La interfaz escribe solo lo que cambió.** Tocar un texto en cada cuadro, aunque sea con el mismo valor, rehace el estilo de toda la página por las reglas `body:has(…)`: eran 8 ms por cuadro con cincuenta enemigos encima. Tampoco se pregunta `clientWidth` por cuadro.
- **`#acecho` tiene capa propia** (`will-change`): sin ella, cada primer golpe recibido trababa 170 ms.
- `lineas` de `ESTAMPA` no baja de 400: con menos, en ventanas bajas los enemigos no se leen.
