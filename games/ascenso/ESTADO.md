# ASCENSO — estado

Completo de punta a punta: título → clase, arma, modo, dificultad y juramentos (o el castillo del día) → castillo de cuatro regiones → ganar, morir o quedarse sin tiempo → resultados y desbloqueos → otra vez.

## Arquitectura

`src/sim/` es TypeScript puro a 120 Hz fijos (sin Three.js, DOM ni `Math.random`). `Partida.tick(entrada)` avanza un paso y `vaciar()` entrega los sucesos: es la única salida hacia render, HUD y sonido.

- `numeros.ts`: los números ajustables (`N`). F1 los edita en vivo y los copia como JSON. `DIFICULTADES` está en `partida.ts`.
- `colision.ts` (cápsula contra cajas y cascos convexos), `jugador.ts` (movimiento común), `clases.ts` (armas y habilidades) e `hilandera.ts` (la cuarta clase). `rieles.ts` y `agua.ts`: geometría y consultas de rieles, marea y corrientes.
- `obra.ts`, `tramos.ts`, `temple.ts` y `pruebas.ts`: piezas, tramos, los de EL TEMPLE y las salas selladas. `castillo.ts`: `generar(semilla)`, `infinito(semilla)`, `brotar`, `podar` y `levantar`.
- `enemigos.ts` (los cuatro básicos), `mentes.ts` (plomada, zarza, arpía, mortero, anguila y rondana), `jefes.ts` (Fraguador, Veleta, Campana, Sol Partido y el final), `zonas.ts` (ataques avisados), `director.ts`, `peligros.ts`.
- `juramentos.ts`: las siete reglas y `diario(fecha)`. `sellos.ts`: puertas selladas y sus pruebas.
- `mejoras.ts`: 64 mejoras en tres rarezas, ocho obras maestras (`OBRAS`: aparecen al tener las dos que juntan), ofertas y modificadores. `estilo.ts`: rango, pureza, flujo (sube con `MOVIMIENTOS` distintos; da daño, velocidad y sostiene el rango) y combos (baja justo después de un movimiento). `bot.ts`: el que juega solo.

`src/progreso.ts`: guardado versionado (v3), desbloqueos y racha del día. `src/entrada.ts`: teclado y ratón remapeables. `src/sonido.ts`: director del sonido; los sonidos se fabrican en `src/audio/`. `src/render/`: `moldes.ts` y `figuras.ts` (enemigos), `castillo3d.ts`, `efectos.ts`, `armas.ts` y `arsenal.ts`, `muestra.ts`, `materiales.ts`, `escena.ts`, `revelado.ts`, `decorado.ts`, `piezas.ts` y `aire.ts`. `src/ui/`: HUD, menús, mapa, iconos, lecciones y panel. `src/main.ts`: flujo y `window.__ascenso`.

Convenciones: metros, Y arriba, yaw 0 mira a +Z y la derecha es −X. En el infinito los arreglos del castillo quedan con huecos: recorrerlos con `forEach`/`filter`. Un tramo nuevo se escribe con `Obra` y se agrega a `TRAMOS`; las pruebas exigen que un bot lo recorra solo con correr, saltar y trepar. Una mejora nueva necesita su icono en `iconos.ts`. Al levantar una sala, `despejar` y `subida` recortan cuchillas y prensas a lo que la piedra deja libre; `recorridos.test.mjs` lo comprueba en todas las salas.

## Patada, pisotón, calderos y hora dorada

- `patada.ts`: golpea, interrumpe (cuenta como parada), devuelve disparos y remata a los `rendido`. Lo despedido usa `lanzado` y `rodar`: se estampa (`estampa`), voltea a otros (`bolos`) o cae en el metal. El portón se abre, no vuela, y no dos veces en `firme` segundos.
- Pisotón: agacharse en el aire con altura. Saltar justo al caer rebota.
- `objetos.ts`: caldero (explota), tinaja (se rompe al pasar corriendo; da tiempo y aguante) y gong (aturde a la sala, baja a los que vuelan y descansa unos segundos). Los reparte `sembrar`. Cada uno es un `Enemigo` con `neutro`: para contar o apuntar a los que pelean, usar `g.rivales`, no `g.enemigos`.
- Hora dorada (`g.dorada`): al llegar a S el reloj se detiene unos segundos. Salas cerradas con `evento`: horda, duelo o polvorín.

## Imagen PSX (prueba de concepto)

- `render/psx.ts`, en Opciones → Imagen retro → PSX. Resolución completa: lo pixelado es la textura, no la imagen. Los vértices caen en una cuadrícula de 640 líneas y la textura se tuerce sin corregir la perspectiva.
- Se compila como variante aparte (`customProgramCacheKey`); con el modo apagado los sombreadores no cambian.

## Tres actos

- `sim/actos.ts`. Toda sala cerrada que no sea arena se pelea en tres actos con el 27, 33 y 40 % del presupuesto. `andamiar` cuelga hasta dos andamios por altura (43 y 66 % del alto) al levantar la sala: busca lugar libre por rayos y descarta rieles, cadenas, cuchillas, viento y la ruta. No usa azar.
- `montar` abre el acto: baja los andamios, prende sus columnas de aire y hace entrar a todos desde arriba (`Enemigo.cae`, solo visual). El último acto espera a que la sala quede vacía y lo encabeza una pieza grande sobre el andamio alto.
- Quien cae sobre un andamio lo defiende 9 s (`guarda`, se revisa en `saltarA`). El último golpe deja 0,75 s de cámara lenta (`Partida.remate`).
- La horqueta y el nudo crecieron 14 m de alto.
- Balance con 30 castillos por clase en ACERO: Cazador 20, Péndulo 16. La sala limpia da 16 s (antes 12) porque ahora hay que trepar.
- Cartas de mejora: `ui/cartas.ts` (placa, remate por rareza, inclinación y caída al elegir).

## El taller

- Salas nuevas en `salas.ts`: crisol, órgano, noria y telar. Las cuatro se cruzan corriendo y saltando; rieles, viento y balcones son la ruta buena.
- Muela: embiste derecho, rebota dos veces buscándote y queda tumbada. No se tira al vacío. Devanadera: ata hasta tres con hilo (`hilado`: reciben un 35 % del daño) y al romperla quedan todos aturdidos.
- Mejoras `alfarero` y `badajo`.
- Las mallas de `Talla.geometria` van indexadas: un tercio menos de vértices. Una pasada previa de profundidad se probó y no ayudó (casi no hay sobredibujo): el costo está en el sombreador del castillo.

## Mostrar, no contar

En la partida solo se escriben nombres propios (regiones y jefes) y números. Nada de carteles que digan qué hacer ni frases que lo expliquen: eso lo muestra el castillo. Ejemplos: unos cables tensos unen al Día con las pesas que le sostienen los párpados, y bajan un tercio con cada una; las pruebas usan el dibujo tallado en su puerta; la hora dorada cambia la luz. La historia se lee en el cuaderno, y las teclas se enseñan una vez, con icono, cuando hacen falta.

## Historia

`src/historia.ts` tiene todos los textos y el canon; los sistemas nuevos se explican desde ahí o no entran. En corto: el castillo era un taller y fabricó un día más largo que no sabe acabarse. Cada tarde el Día baja a que lo forjen de nuevo (el reloj es esa luz) y, si no llegás, vuelve a salir el mismo. Los cuatro que lo hicieron le quitan lo que le pusieron: filo, fuego, cuerda e hilo. Los enemigos son sus herramientas.

- Los nombres visibles cambiaron y los internos no: `cazador` es el Afilador, `artillera` la Fogonera, `pendulo` el Relojero. Armas: `nodachi` media tijera, `cohete` tobera, `mortero` crisol, `disco` rueda, `sierra` rueda mayor, `punzon` bastidor.
- El cuaderno guarda en `Progreso.cuaderno` las claves de `APUNTES`: enemigos vencidos (suceso `muerte`), una hoja por sala sellada (`sello-abre`) y `prologo`. Con el bot no se anota nada.
- `Muestra` (`render/muestra.ts`) pone un enemigo entero sobre el menú; `Vista.mostrar(k)` la abre y la cierra.
- La letra rúnica dibuja la coma casi como un punto: evitarla en los títulos.

## Imagen y sonido

Todo sale de los sucesos `{t, d}` y del estado de `Partida`; nada de esto cambia la simulación.

- **Luz:** `Vista.mundo()` calcula `dia` (1 con reloj, 0 en cero) y de ahí salen la altura del sol, los tintes, la niebla y `U.uDia`. `U.uEstilo` y `U.uPaso` mueven los pulsos de la Línea de Temple.
- **`revelado.ts`:** lienzo HDR con 4 muestras, resplandor a un cuarto de tamaño y paso final (viñeta, velocidad, avisos, franjas de cine y agua sobre la cámara).
- **`materiales.ts`:** `dato.z = material + 10 × región`. Materiales: 0 muro, 1 piso, 2 pieza, 3 hierro con línea, 4 pared para correr, 5 hoja, 6 ventana, 7 brasa, 8 metal liso. `matAgua` recibe su cuenca (bordes, techo, línea y hasta 8 sólidos con espuma); las ondas van en `U.uOndas`.
- **`decorado.ts` y `piezas.ts`:** pilastras, cornisas, nervios y objetos por región, vano por vano, sin tocar rutas, rieles, puertas, puestos ni peligros. Una pieza nueva es una entrada en `PIEZAS`. **`aire.ts`:** haces, polvo y estandartes.
- **Modelos (`talla.ts`, `forja.ts`):** tornos, tubos, secciones, placas biseladas y hojas curvas. Cada enemigo sale de una herramienta (tijera, fuelle, portón, balanza, plomada, almirez, lanzadera…) con su esmalte (`ESMALTES`) sobre mecánica oscura. Reglas: silueta propia primero; nada de cuernos ni armadura samurái; lo que daña es acero revenido (`dato.x = 2`, de paja a azul) y solo se enciende al avisar.
- **Texturas (`texturas.ts`):** piedra y metal de 512², hechas por código: RG pendiente, B relieve, A desgaste. El adorno fino va en una malla aparte (`fino`), solo en salas cercanas y sin sombra.
- **Visibilidad:** el viento y los rayos se deshacen cerca de la cámara (`matViento`, `matHaz`) y el destello de golpe es menor en jefes.
- **Interfaz tallada:** `iconos.ts` guarda trazos y los talla como surcos en V. `runa.woff2` es letra propia, generada con `tools/ascenso-runa.py`: latín con reglas de runa, para títulos, cifras y botones. El texto corrido va en letra de libro: tallado no se lee.
- **Imagen retro (opción `retro`):** SUAVE, de unas 540 líneas y por defecto, o FUERTE, de 360 (`LINEAS`), ampliadas en cuadros enteros, color de 15 bits con tramado 4×4 en el paso final y grano de piedra a cuadros (`uRetro`). La interfaz queda nítida a propósito, para que se lea.
- **La Hilandera** hiló la luz del día y sube a descoserla. La puntadora es el cabezal de una máquina de coser vuelto pistola (volante, cono de hilo, prensatelas y una barra que clava en cada disparo); la lanzadera, la barca del telar que lleva el hilo de lado a lado. Su hilo es luz cálida; el que queda tendido se ve celeste como todo riel, porque ese color dice «por acá se corre».
- **Manos (`armas.ts`):** el puño deja un hueco a lo largo de Y en `HUECO`; todo lo que se empuña pasa por ahí con `mango`. Un arma nueva se modela hacia +Y desde el mango y se inclina con la pose, nunca flotando delante del puño.
- **`arsenal.ts`:** los ocho modelos, dos por oficio, cada oficio con su color. El orden de los hijos de `brazo` importa (ver `Arma`). Los proyectiles del mundo usan esos mismos modelos.
- **El Día** es un ojo que sigue a quien sube (`arriba` guarda cuánto baja la vista) y los párpados se le cierran con la vida.
- **`efectos.ts`:** las mitades caen, rebotan o silban en el agua (`alCaer` avisa al sonido). `ensayar()` compila los efectos antes de jugar.
- **Presentación de jefe:** `Vista.presentar(jefe)`, una vez por jefe y por visita, con la simulación quieta; se salta con clic, Espacio o Enter y no existe con movimiento reducido ni con el bot.
- **Sonido:** `continuo()` lleva los bucles de riel, agua e hilo; la sexta capa de música es la de EL TEMPLE; el rango abre el filtro de la música.
- **Novedades del título:** subir `NOVEDADES` en `progreso.ts` y cambiar el texto en `Menus.novedades()`.

## Medido con bots (16 castillos por clase, enemigos y reloj reales)

| | Cazador | Artillera | Péndulo | Hilandera |
|---|---|---|---|---|
| BRASA, victorias | 12/16 | 16/16 | 14/16 | 16/16 |
| ACERO, victorias | 20/32 | 20/32 | 12/16 | 14/16 |
| BRASA, duración media de las ganadas | 15,4 min | 13,8 min | 16,5 min | 12,0 min |
| ACERO, duración media de las ganadas | 16,4 min | 14,7 min | 16,5 min | 13,1 min |

Con 16 castillos, dos o tres victorias de diferencia son ruido. En el infinito cada brote sube al menos 14 m (`SUBE_MIN`). El bot no usa la honda a propósito ni entra a las salas selladas.

## Fallas conocidas

- La duración por victoria no está comprobada con una persona: los bots tardan menos porque no dudan ni se pierden.
- El equilibrio salió de bots. Última medición en ACERO: Cazador 17/24, Hilandera 18/24, Artillera 15/24, Péndulo 23/60 (16/60 antes de subirle el daño del disco). El Péndulo sigue siendo la clase más débil y EL FRAGUADOR corta un tercio de sus partidas. Con 24 partidas el azar mueve varias victorias: para decidir un ajuste hacen falta 60. El Cazador sigue cayendo cerca de una vez por partida en el salón colgante. Castillo del día: 2/7.
- En gráfica integrada (Intel UHD) a 1280×720, con el bot: 57 a 60 cuadros por segundo, al 100 % de resolución en salas y al 88 % en la arena de EL TEMPLE. Hay cuadros sueltos de 50 a 150 ms. El MSAA ×4 costaba un tercio del cuadro: si el equipo no llega, `adaptar` lo cambia primero por el suavizado del paso final (`Revelado.muestras`) y recién después baja la resolución. La primera carga toma de 7 a 8 s.
- Con 60 castillos por clase en ACERO: Cazador 46, Artillera 58, Péndulo 32, Hilandera 51. La Artillera quedó algo holgada.
- `ir()` seguido de `bot()` no sirve para juzgar un tramo: el bot arranca apuntando al principio del castillo y empuja la pared.
- Juramentos y castillo del día: las partidas enteras de bots terminaron sin trabarse.
- La racha usa el reloj del equipo: cambiar la fecha la altera.
- Sin gamepad ni controles táctiles.

## Depurar

`npm run dev` y abrir `/games/ascenso/` (`?semilla=42` fija el castillo). En la consola, `__ascenso`:

`jugar(clase, semilla, { dificultad, infinito, arma, juramentos })`, `probar(tramo, clase, conEnemigos)`, `tramos`, `ir(índice o nombre)`, `mirar(x, y, z, yaw, pitch)`, `avanzar(segundos)`, `congelar(sí)`, `bot(sí)`, `estado()`, `partida`, `progreso`, `vista`, `N`.

Pruebas: `node --test "games/ascenso/tests/*.test.mjs"`.

## La Vigilia (última actualización)

- Historia: para que el Día cupiera, la Veladora enterró la noche debajo del castillo. Los sueños que nadie durmió se pudrieron: son los monstruos.
- `sim/veladora.ts`: polillas que buscan (`farol`, `incensario`), hasta tres velas; con tres se cierra el círculo y daña adentro. `trocar` cambia de lugar con la vela que se mira. La misa pega más por vela encendida y no se carga a sí misma (`N.vela.carga`).
- Monstruos en `mentes.ts`: Desvelado (avanza solo si no lo miran), Coro (canta anillos que se saltan) y Nodriza (pare desvelados chicos, con tope).
- `render/vigilia.ts`: farol, velas, polillas y `ritos` (círculos de tiza con velas en los pisos).
- Balance en ACERO con el bot: Veladora 27 de 36, Cazador 16 de 20, Péndulo 9 de 20.

## Pulido después de jugarla

- Jefes: entran primero, a los 2,1 s se plantan y sale el título; la barra aparece al terminar la cinemática. Cada fase los deja intocables 1,5 s y ningún golpe se salta una (`N.jefe.muda`, `golpear`).
- Mejoras: `paraNivel` pide más, `Dificultad.forja` lo estira (BRASA 0,85 a ECLIPSE 1,6) y el juramento `forja-lenta` lo duplica. Cada nivel suma 8,5 % de daño para compensar. En ACERO el bot recibe una cada 31 a 45 s (antes 21 a 26).
- Salas altas más anchas: `Ficha.ancho` en `tramos.ts` con `ensanchar` de `obra.ts`.
- Enemigos: contorno (`CONTORNO` en `figuras.ts`, se apaga en opciones) y flechas siempre activas, hasta seis.
- `render/ajuar.ts`: cada sala tiene un oficio (capilla, calabozo, archivo, cripta) con su mueble principal, y velas junto al recorrido. No tiene choque.
- Balance en ACERO con el bot, 24 partidas: Fogonera 21, Hilandera 15, Veladora 14, Afilador 14, Relojero 12.

## Sonido

- Nada de archivos: todo se sintetiza. `materia.ts` (cuerpos que vibran, aire, gargantas, cuerdas), `banco.ts` (98 recetas con variantes), `salas.ts` (respuesta de cada sala por región, tamaño y si es al aire libre), `taller.ts` (hilo aparte donde se fabrica), `mesa.ts` (mezcla, distancia, paredes, eco), `ambiente.ts` y `musica.ts`.
- Un sonido nuevo es una receta en `RECETAS` y un `case` en `Sonido.suceso`. `tests/sonido.test.mjs` revisa que suene, no sature y exista.
- Los convolvers se preparan en el menú (`Mesa.prepara`): cargarlos durante el juego traba unos 30 ms.
- Lo que pasa en un lugar del mundo va en `LEJOS`; sin eso suena encima del jugador.

## Demostración

- `__ascenso.bot(true, true)`: el bot juega, pero las cartas y la presentación de los jefes se muestran. `__ascenso.carta()` dice cuál tomaría.

## Presagio y vida unida al reloj

- La vida es el reloj (`N.vida`): un golpe quita `golpe` segundos por punto y abre hasta tres heridas que lo hacen correr más. Sin reloj (`conReloj = false`) vuelve a haber vida, para las pruebas.
- El tiempo que da una baja depende de la distancia (`N.reloj.pegado` y `lejos`) y las clases de tiro pegan menos (`N.deLejos`).
- `sim/instinto.ts`: lo que sabe todo enemigo. `arriesga` evita vacío, prensas y cuchillas; si lleva mucho sin alcanzarte usa su último recurso; si abusás de la patada se planta (`planta`) y te agarra el pie; si abusás del corte se aparta.
- Jefes: descansan entre ataques (`jadea`, `abierto`), se sacuden a quien les pega sin soltarlos (`acoso`) y cada fase tiene un tope de daño.
- `sim/presagio.ts`: modo PRESAGIO. Un golpe rebobina hasta la puerta (`despertar`, `rearmar`); la sala siempre se siembra igual; el estilo se junta aparte y se cobra al terminar (`cobrar`). El tiempo gastado no vuelve, salvo un mínimo al entrar en cada sala nueva. Dos de cinco partidas del bot con el reloj fijo lo terminan; las otras repiten la misma jugada, porque el bot es determinista.
- Caer al vacío (bruma con ojos) hiere y devuelve por el camino recorrido, sin salto instantáneo.
- Causa del daño: `herido` lleva `causa`, y el HUD muestra el retrato de quién fue (`culpar`).
- Los objetos neutros se duermen al asentarse (`Enemigo.apoyo`): si no, la gravedad y el piso se los disputan y tiemblan.
- Cuadros de impacto (`impacto`, `uTinta`): oscurecen, nunca blanquean, con medio segundo de espera, y se apagan con movimiento reducido o sin destellos.

## Iconos modelados

`arte/iconos.py` modela y retrata cada pieza en Blender; `arte/atlas.py` las junta en `src/ui/iconos.webp` y escribe `src/ui/atlas.ts`. `icono(n)` usa el retrato si existe y si no el glifo cincelado (las mejoras). `c-…` son causas de daño, `k-…` clases y `e-…` enemigos, sacados de los modelos del juego.

## Multijugador (preparación)

`Partida` supone un solo `jugador` (también `clase`, `estilo`, `mejoras` y `reloj`). Primer paso: separar un `Participante` con esas cuatro cosas y que los enemigos elijan blanco. La simulación ya es determinista y de paso fijo, así que alcanza con mandar entradas. El sitio es estático: hace falta WebRTC y algo que presente a los jugadores.

## La casa pintada

- Color por región en `materiales.ts`: `papel(reg, k)` (fondo, dibujo, zócalo, junta, moldura) y `losa(reg, k)`. Se dibuja a 16 cuadros por metro y se funde en su color medio con la distancia (`ve`), para que no titile. Sobre la línea el muro es de día; debajo, el mismo muro en añil.
- Jefes: `llamarJefe` anula `entrando` (si no, nace colgado hasta 16 m arriba y con retraso, y la escena, que detiene la simulación, filma el piso vacío). Siempre hay presentación; al repetir jefe va 1,7 veces más rápida. El nombre sale 0,26 s después de `PLANTA`; ruge en `RUGE`.
- `cuida` en `main.ts`: un oyente que falla se anota una vez y no corta el cuadro. Un error en una lección congelaba a la Veladora.
- Avisos de llegada: `Enemigo.saluda` (se dejan ver antes de moverse), `matSilueta` (se pinta solo donde algo los tapa) y `Hud.acechar` (retratos en el borde). En PRESAGIO duran más.
- `KIT` en `clases.ts`: habilidades intercambiables (secundaria y especial), guardadas en `progreso.kits`. Las nuevas usan retratos prestados (ver `iconos.ts`).
- Música: ocho capas en `musica.ts`. La 6 (bajo roto) entra con la pelea a fondo y la 7 (corazón, segundero y arco que sube) con `apuro`. `responde` encola bajas, desvíos, oleadas y rangos, y los toca en la próxima corchea.
- `#agonia` (HUD): bordes, ojos y cuenta atrás cuando queda poco. `ui/telon.ts`: carga, apertura en iris y cierre de partida con la vela; `cargar` espera antes de crear la partida para que el reloj no corra a escondidas.
- Tallado: al empezar se hacen todas las cáscaras y los interiores a menos de dos pasos (`acaba`); los demás son generadores que `labra` avanza de a pocos milisegundos. Empezar una partida pasó de unos 6 s a menos de 1. Al agregar algo pesado a un interior, ceder con `yield`.

## La casa recuerda (progreso, duelos y salas nuevas)

- `sim/casa.ts`: despensa (cera y cinco reservas) y `ayuda`, las velas prestadas tras perder seguido en BRASA. Entran por `Opciones.casa` y `Opciones.ayuda`; el castillo del día no las usa.
- Primer jefe en BRASA: `vidaJefe` más baja y `luzDeArena` asegura un mínimo de reloj. Con un bot torpe (250 ms tarde, pulsos perdidos) lo pasaba el 20 % y ahora el 60 %; con dos velas, el 85 %.
- `duelo.ts`: el enlace `#duelo=` lleva reglas y recorrido comprimidos. `descifrar` desconfía de todo: tamaño, rangos y nombres. Si cambia el generador de castillos, subir `VERSION` o los enlaces viejos mostrarán una vela que atraviesa muros.
- `sim/mansion.ts`: zaguán y cocina (entradas, ver `INICIOS`), comedor, azotea, baños, biblioteca y escalinata. La bifurcación cambia de lugar en cada región (`planear`).

## Cooperativo

- Una sola vela para los dos: no hay caer y revivir. El anfitrión manda sobre enemigos, reloj, puertas, jefes y final; cada quien simula a su personaje y resuelve los golpes que recibe.
- `sim/pareja.ts` (`Socio.delante`: el enemigo que persigue al compañero actúa con `g.jugador` cambiado), `sim/replica.ts` (fotos y avisos, todo medido al llegar), `juntos.ts` (qué se manda y cuándo), `red.ts` (WebRTC con código de ida y vuelta), `render/companero.ts`.
- `g.eco` marca al invitado: sin director ni enemigos propios. Una sala que se cierra trae al que quedó afuera (`traerA`). Elegir mejora o pausar detiene a los dos.
- Solo modo normal: sin infinito, presagio ni juramentos. Sin servidor TURN: algunas redes muy cerradas no van a conectar.
- Probado: dos bots con 5 % de mensajes perdidos terminan el castillo con las mismas bajas; dos navegadores hacen invitar, pausar, perder, otra vez y abandono.

## Cartas que sirven y movimiento del Afilador

- `USA` y `PIDE` en `sim/mejoras.ts`: una carta que depende de una habilidad solo sale si esa habilidad está puesta. Al sumar una mejora o una habilidad alternativa, revisar ahí.
- `cruza` (Tajo de paso) reemplaza al filo volador, que repetía a Media Luna. La embestida volvió a 0,45 s de espera y 30 m; el HUD muestra su recarga.
- Cooperativo: `empuja` manda al anfitrión los empujones del invitado.
