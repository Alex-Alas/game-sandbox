# BLUNDER! — documento de diseño (GDD)

> Roguelite isométrico de oleadas con clases por estilo de juego, diseñado **reto primero**: cada enemigo es una pregunta
> y cada clase es una forma de responder. Pitch aprobado por el usuario el 2026-12-04 (con cambios: nombre, remontada y
> partida anotada configurable). Todo lo numérico está **sin calibrar**: vive en `RANGES` (`src/sim/params.ts`) y se
> ajusta jugando.

## 0. En una frase

**Le jugás una partida a un ser que mueve piezas en un tablero hundido:** él gasta *material* para armar oleadas que
le preguntan cosas a tu estilo; vos contestás con los verbos de tu clase, y la respuesta correcta es siempre la jugada
más vistosa. Él anota tu partida, busca tu botón favorito y te lo cobra. Cuando vas perdiendo, se confía y comete un
**BLUNDER**: castigarlo es tu remontada.

### Pilares

1. **Cada enemigo es una pregunta.** Ninguna pieza existe solo para tener vida: niega un verbo o exige otro. Si una
   pieza no le pregunta nada a ninguna clase, se borra.
2. **Tu estilo es la respuesta.** Cuatro clases = cuatro verbos centrales; los botones son su vocabulario y la interfaz
   cambia con la clase.
3. **La jugada vistosa es la solución.** Parry perfecto, derribo, puñalada al paso, mazazo cargado: leer bien la pelea
   se paga en espectáculo.
4. **No se gana con un solo botón.** Lo vigila el Contrincante en el juego (la partida anotada) y el bot de un solo
   botón en las pruebas.
5. **Los números suman, los ejes multiplican.** La dificultad crece abriendo ejes nuevos, no solo inflando vida.
6. **La remontada se gana.** Nada de piedad pasiva: cuando vas perdiendo aparecen oportunidades más seguido, pero cuestan
   esfuerzo y algo de suerte, y pagan en proporción (como la urna, el jefe intermedio o los campamentos difíciles de Deadlock).

## 1. Decisiones

| # | Tema | Quedó | Quién | Alternativas descartadas |
| --- | --- | --- | --- | --- |
| DD-01 | Fantasía de reto | **Puzzle de combate con presión constante y maestría por estilo** (combat chess). Partidas de teléfono acostado, salas de 60–120 s, run de ~25 min | usuario (pitch) | supervivencia pura, party |
| DD-02 | Nombre | **BLUNDER!** (las regadas del ajedrez: avisa de entrada que es retador) | usuario | JAQUE, CONTRA, RÉPLICA |
| DD-03 | Tema | **Ajedrez como sistema, no como disfraz**: el Contrincante, las piezas, el *material* como banco de puntos, la partida anotada, gambitos. El arte es mazmorra, no tablero | usuario | mazmorra sin ajedrez |
| DD-04 | Arte | **3D pixelado isométrico** con el pipeline de GRISÚ (contorno de 1 px, LUT de paleta, faroles en escalones), cámara ortográfica fija; salas como maquetas flotando en negro | usuario | 3D toon liso a lo Death's Door (más caro en el teléfono) |
| DD-05 | Controles | **Teléfono acostado: joystick fijo a la izquierda y hasta 4 botones a la derecha**, repartidos distinto por clase. Teclado, ratón y mando también | usuario | gestos puros (eso es GRISÚ) |
| DD-06 | Primera clase | **El Alfil** (paciencia y precisión): la que más depende del idioma de los avisos, que sirve a todas | usuario | las otras tres |
| DD-07 | Banco de encuentros | **Material**: cada sala tiene *reserva* (todo lo que juega) y *mesa* (lo máximo a la vez); repone por debajo de un umbral, no en cero; tira **jugadas** (composiciones), no piezas sueltas | usuario + yo | oleadas fijas, aparición por tiempo |
| DD-08 | Ir rápido | **Fiado**: si limpiás por encima del ritmo, el Contrincante juega material por encima de la reserva (tope `FIADO`) y lo fiado paga intereses (oro ×2) | usuario + yo | — |
| DD-09 | Ir mal | **Sin piedad pasiva** (el «se toma su tiempo para reponer» del pitch se descartó). En su lugar, **blunders**: oportunidades de remontada que se ganan (§6) | usuario | reponer más lento, bajar el daño |
| DD-10 | Partida anotada | **Existe y es visible por defecto**, con notación de ajedrez (`!`, `!!`, `?`, `??`). **Configurable**: visibilidad (siempre, solo la última jugada, solo entre salas, oculta), lado, tamaño, y se pliega con un toque | usuario | oculta, sin opción |
| DD-11 | Lectura del Contrincante | Sesga la elección de jugadas hacia el contra de tu estilo dominante, **con tope de 1/3 del material de la sala**, siempre anunciada y siempre con respuesta en otro verbo de tu clase | yo (pitch aprobado) | adaptación oculta |
| DD-12 | Idioma de los avisos | **BLANCO** se para o se bloquea; **ROJO** solo se esquiva (el Alfil, desde DD-28: salir caminando o cortar el aviso con el DESPEJE); **MORADO** es un agarre que rompe la guardia (desde el nivel 1). Igual para todas las clases | yo | colores por enemigo |
| DD-13 | Barra de evaluación | La barra de los motores de ajedrez (±, blancas/negras) resume quién va ganando la sala; es lo que decide los blunders. Visible y configurable como la partida anotada | yo | medidor oculto |
| DD-14 | Disfraz del Peón | El «coronar» del pitch pasa a llamarse **DISFRAZ**: *coronar* y *promoción* quedan para la remontada de la Corona (§6.2) | yo | — |
| DD-15 | Muerte | La pantalla de fin es el **análisis de la partida**: tu peor blunder (el `??` que más vida costó) con la respuesta que pedía. Enseña el idioma del juego | yo | pantalla de puntaje |
| DD-16 | Prueba en gris (F1) | **Three.js con cámara ortográfica y primitivas grises** (sin el pipeline de píxel todavía), sim pura en TypeScript a 60 Hz, una sala con salas sucesivas para probar el escalado | yo | Canvas 2D isométrico (habría que rehacer el render para el 3D) |
| DD-17 | Cura entre salas (provisoria) | Hasta las puertas de F3, al pasar de sala se recupera `REST_HEAL` = 25 % de la vida (la vida se arrastra). Sin eso, la prueba en gris no pasa de la sala 3 | yo | vida llena por sala (no prueba el desgaste) |
| DD-18 | **Cerrada por DD-28** (el PASO ya no existe): el PASO domina | `simrun` (2026-12-04, 6 semillas): el bot `paso` (GOLPE + PASO, sin guardia) limpiaba la sala 3 el 83 % y la 4 el 67 %; con el fiado corregido (la última baja cuenta para el ritmo y fía antes de cerrar la sala) baja a 33 % y 50 % (sala 5: 17 %), todavía por encima de la regla de §11 (> 30 % = dominante). Propuesta: **fatiga del paso** (cada PASO dentro de 1,5 s del anterior suma 0,25 s de recarga; la esquiva perfecta la borra), así la esquiva buena sigue pagando y el spam no. Se decide después de que Alex lo juegue: el paso también es lo que se siente bien. **Datos de F2** (`simrun --clase alfil`, 8 semillas, 2026-12-04): la fatiga está en `DODGE_FATIGUE` (0 = apagada) y casi no mueve nada (con 0,1–0,3 s el bot `paso` pasa de limpiar la sala 3 el 88 % a 75–88 %): **no es la palanca**. Lo que sí lo frena son las contras: el Fintero (DD-26) en la sala 4 (el bot `paso` muerde 3–4 amagos por sala y limpia el 25 %) y el Erizo desde la sala 5 (8 %, 12–17 pinchazos por sala). Opción para cuando Alex lo juegue: adelantar el Fintero a la sala 3 | — | pieza de nivel 1 que castigue la esquiva (llega más tarde) |
| DD-19 | Los verbos del Caballo (F2) | Mismas cuatro ranuras que el Alfil. **ZARPAZO**: combo de 4 rápido (el cuarto rastrilla). **SALTO**: solo cae sobre una presa a `JUMP_R` (pasa por encima de las demás, invulnerable en el vuelo); caer sobre un aviso BLANCO lo **corta** (la pieza queda ROTA), sobre uno ROJO no (superarmadura: el golpe te encuentra al caer; el pisotón le saca vida y postura pero no lo rompe mientras avisa o golpea). El aviso del Morterista también es ROJO (como se dibuja): no se corta. **DESGARRO**: agarra lo de adelante; lo liviano se levanta y se lanza al soltar (o solo a los `HOLD_T` s) contra el resto; lo pesado se desgarra en el lugar; al Caparazón lo da vuelta (abierto); lo ROTO, la pieza colgada y el Brote se ejecutan. **FRENESÍ**: con la carga llena (sube con cada golpe), un rugido que empuja y `FRENZY_T` s sin Hambre, comiendo el doble y saltando sin recarga | yo (para que Alex lo confirme) | SALTO libre a cualquier punto (sería la esquiva que el Caballo no tiene) |
| DD-20 | Hambre | La vida se consume `HUNGER`/s mientras haya piezas (o cruces) en la sala, salvo en FRENESÍ; cada golpe la devuelve: `FEED` el zarpazo, `FEED_BIG` el pisotón, el lanzamiento y el desgarro (× 1,5 el corte y la ejecución). Bajados de 1,4 / 6 a **0,6 / 3,5**: con los primeros, el bot `desgarro` se curaba más de lo que perdía | yo | vida por proximidad sin golpe (Ultrakill) |
| DD-21 | Lo que ataca no se levanta | Una pieza en aviso o golpe se **zafa** del DESGARRO (se anota `?` con la respuesta: cortarla con el SALTO o esperar la recuperación). Y lo lanzado cae caminando, sin aturdir. Sin las dos, levantar-lanzar encadenaba piezas que nunca contestaban y el bot de un solo verbo `desgarro` limpiaba la sala 3 | yo | aturdir al caer |
| DD-22 | Contras del Caballo (§4.3) | **Erizo**: de frente (±70°) pinchan GOLPE, ZARPAZO, SALTO (cuenta desde dónde saltaste) y DESGARRO: `THORN` de daño y le entra ×0,25; de espaldas ×1,5; roto no pincha; gira despacio hacia vos (2,4 rad/s), así hay que rodearlo. **Fuego Fatuo**: si lo perseguís (saltarle, o golpe o agarre hacia él; con el Alfil de antes, también el PASO) mientras no se comprometió a atacar, se teletransporta a 5–8,5 m (cada `BLINK_CD` s) y el salto cae al vacío (aterrizaje largo, anotado `?`); quieto en su aviso, se lo salta. **Ancla**: campo de `ANCHOR_R` m; adentro no se salta, no se salta hacia lo que está adentro y el Alfil no hace la DIAGONAL (antes de DD-28: no esquivaba); golpe BLANCO en 360°; se desgarra en el lugar y rota apaga el campo | yo (de §4.3) | — |
| DD-23 | Un solo Contrincante para las dos clases | Las contras entran con jugadas **de presentación** (`intro`): la primera vez que una pieza aparece, aparece sola (×40; las combinaciones que la traerían antes, ×0,01). Después, las contras de tu clase pesan ×1,5 y las de la otra ×0,7, y estas salen **una sala después** (`fromOf`; DD-27). La lectura (§5.1) y la evaluación (§6.1) miran el recurso de la clase; las notas y el análisis hablan con sus verbos | yo | un director por clase |
| DD-24 | Elegir clase | Dos botones en el título; se recuerda en `blunder.cls` (y `?clase=`). La clase viaja con la run: elegir otra empieza una nueva | yo | elegir al entrar a cada sala |
| DD-25 | **Abierta**: el techo del Caballo | `simrun --clase caballo` (12 semillas, 2026-12-04): el bot `full` limpia las salas 1–6 el 100 % perdiendo 2–5 % de la vida en las 1–5; nunca va abajo (0 blunders). Con las contras del Alfil (DD-26, DD-27) baja a 92 % en las salas 5 y 6, perdiendo 10–13 % (con el bot que ya no levanta piezas que atacan ni se clava espinas por el imán del golpe; antes, 67 % y 48 % en la 6). Por §11 (menos del 10 % = faltan preguntas simultáneas) el Caballo pide más presión en las salas de nivel 0, que se diseñaron para el Alfil. Pero el bot corta cada aviso BLANCO en el cuadro justo, cosa que una persona no hace: **se decide después de que Alex lo juegue**. Palancas en orden: `JUMP_R` (7 → 6), más Hambre, que el SALTO no sea invulnerable al aterrizar. **F3**: Alex bajó `C_HP` a 65 jugando (DD-35) y con el nivel 1 la sala 6 ya le cuesta (§11.2) | — | — |
| DD-26 | Contras del Alfil (§4.3) | **Verdugo** (contra la GUARDIA): hachazo ROJO de 2,4 m y, si seguís al alcance, otro (aviso más corto); recuperación larga para castigarlo. **Fintero** (contra la reacción ansiosa): su primer aviso es un **amago** que no pega (se lo ve igual: es mentira a propósito), da un saltito de costado y **entra** con el golpe de verdad (a 16 m/s, solo mientras dura el aviso: el golpe sale cuando el aviso se llena), con un aviso corto (0,28 s) y fuerte (22, un contragolpe). Reaccionar al amago se anota `?` (soltaste la guardia y la ventana del parry se gastó, o el DESPEJE quedó recargando; DD-34). **Enjambre** (contra el parry): bichitos de 1 de material que vienen de a 4 y te rodean; el parry perfecto solo los aparta (sin contra y con el 15 % de la Calma), el GOLPE los mata. Al Caballo le preguntan otra cosa: el Verdugo no se corta (ROJO) y es pesado; el Fintero se corta igual en el amago; el Enjambre es comida | yo (de §4.3) | Fintero que amague al azar (no se aprende) |
| DD-27 | Primero tus preguntas | Las contras de la otra clase salen una sala después que las tuyas: la sala 4 presenta las dos contras de tu clase, la 5 la tercera y dos de la otra. Sin esto el Alfil veía en la sala 4 el Erizo, el Fuego Fatuo, el Verdugo y el Fintero juntos, y el `full` perdía 55–71 % de la vida en las salas 4–6 (ahora 25–47 %) | yo | bajar el peso de la otra clase (×0,4 casi no cambiaba nada) |
| DD-28 | El Alfil sin esquiva (rediseño pedido por Alex el 2026-12-04) | El PASO se va: un dash que entra y sale de la pelea con tanta facilidad (y que se recarga tan rápido) es una carta demasiado cómoda. El Alfil es **lento a propósito** (`RUN` 4) y espera que la pelea venga a él: el GOLPE **se fija solo** en una pieza a `LOCK_R` (torcido hacia donde apuntás; la fijada de antes pesa menos, así no salta de una a otra) y apenas se acerca; sobre lo ROTO, el GOLPE es el DERRIBO. Las cuatro ranuras quedan GOLPE, GUARDIA, DESPEJE y JAQUE (DD-29 a DD-33) | usuario (pedido) + yo (los detalles, para que Alex los confirme) | fatiga del paso y adelantar el Fintero (DD-18) |
| DD-29 | Tiempo lento y parry al soltar | GUARDIA sostenida: bloqueo frontal (`BLOCK_CHIP`) y, pasados `BT_DELAY` s y con Calma, **tiempo lento**: el mundo a `BT_SCALE` (×0,3) gastando `BT_DRAIN` de Calma por segundo real; sin Calma, tiempo normal. **Soltarla** abre la ventana del parry (`PARRY_WIN` s, 360°, a lo Dead Cells): lo BLANCO que pegue adentro se para y los tiros vuelven. Soltarla sin parar nada deja `PARRY_LAG` sin guardia («al aire»). En guardia la Calma no vuelve sola: con 0 de Calma, regenerar encendía el tiempo lento cuadro por medio. El cliente multiplica el paso real por `s.scale` | usuario (idea) + yo (números) | parry al apretar (el de antes), tiempo lento en un botón propio |
| DD-30 | La contra elegida | Un parry cuerpo a cuerpo deja el mundo casi quieto (`QTE_SCALE` ×0,1) durante `QTE_T` s reales y tres botones cambian de nombre (a lo Sifu): **CLAVADA** (GOLPE: `CLAVADA_DMG` y `CLAVADA_POST`, rompe casi todo), **DESVÍO** (GUARDIA: la pieza sale despedida a `DESVIO_V` contra la más cercana a `DESVIO_R` y les pega a las dos; lo pesado no vuela: pierde `DESVIO_POST` de postura) y **DIAGONAL** (DESPEJE: se desliza a su espalda pasándola por `DIAG_D` y la corta; es el único reposicionamiento del Alfil). Si no elegís, una contra floja (`COUNTER_DMG`, `COUNTER_POST`). En el campo del Ancla no hay DIAGONAL | usuario (idea) + yo | contra automática (la de antes) |
| DD-31 | DESPEJE | Barrido de 360° a `DESPEJE_R`: aparta todo (`DESPEJE_V` ÷ masa), quita `DESPEJE_POST`, **corta los avisos** que estén cargando (BLANCO y ROJO: la pieza pierde el golpe y queda recuperándose; también la embestida en curso) y rompe los tiros que no son tuyos. Recarga `DESPEJE_CD` (6 s): es la herramienta para abrir espacio y la respuesta a lo ROJO que antes daba el PASO. El amago del Fintero lo engaña (DD-34) | usuario («algún recurso para apartar») + yo | empujón frontal, empujón sin cortar avisos |
| DD-32 | JAQUE (la ulti) | Con la Calma llena: salta de pieza en pieza (hasta `JAQUE_N` = 5, cada salto a `JAQUE_R`, invulnerable), `JAQUE_DMG` a cada una; lo que ya estaba ROTO cae, lo demás queda ROTO (cadena de DERRIBOS servida) y la pieza colgada queda capturada. Gasta toda la Calma | usuario («un movimiento especial flashy») + yo | derribos libres con la Calma llena (lo de antes) |
| DD-33 | La Calma, recurso principal | Empieza la sala en `CALMA_START` (0,3) o en la que traías, si era más. Sube con el parry (`CALMA_PARRY`), la contra elegida (`CALMA_COUNTER`) y el DERRIBO (`CALMA_TAKE`); baja al recibir (`CALMA_HURT`), al pegar al aire (`CALMA_WHIFF`), en tiempo lento y con el JAQUE; vuelve sola (`CALMA_REGEN`) hasta `CALMA_REGEN_MAX` si no estás en guardia y no te pegaron hace 2 s. Se gasta en dos cosas que compiten: tiempo lento ahora o JAQUE cuando esté llena | usuario (idea) + yo | — |
| DD-34 | Las contras con el Alfil nuevo | El **Fintero** engaña también al DESPEJE (no lo corta: lo esquiva y lo deja recargando) y a la guardia soltada durante el amago, en sus últimos 0,35 s (aunque la ventana ya se haya cerrado: te lo comiste); una guardia soltada antes de que empiece el aviso no cuenta. El **Ancla** apaga la DIAGONAL, no el parry. El **Enjambre** sigue igual: el parry solo los aparta, sin contra elegida. La **pieza colgada** huye a 0,85 × la velocidad del Alfil (si no, no se la alcanzaba). La lectura nueva (§5.1): guardias soltadas al aire, tiempo lento y despejes a ciegas | yo | — |
| DD-35 | El Brote y la Flor (lo que Alex dijo el 2026-12-04: «el enemigo más difícil»: no se llega a los Brotes a tiempo y la Flor no se esquiva) | Los valores de Alex quedan por defecto: `RUN` 4,5 (el Alfil llega a los Brotes), `C_HP` 65 (el Caballo más frágil, más motivo para cazar), `TAKE_RANGE` 3,6 y la partida anotada en 4 líneas, 70 % y 60 % de ancho. Además: el Brote **se arranca de un golpe** (cualquier golpe con daño) y el GOLPE lo prefiere al fijarse (su distancia cuenta ×0,7 en `lockTarget`); la Flor recién nacida tarda 2 s en atacar; su barrido ROJO avisa más (0,9 → 1,1 s), alcanza menos (2,6 → 2,4 m) y descansa más (1,2 → 1,6 s): con `RUN` 4,5 el aviso alcanza para salir caminando (test: aviso × `RUN` > alcance + radio). En pantalla, el Brote lleva un anillo que se achica y los segundos que le quedan | usuario (valores) + yo (lo demás) | bajar `BLOOM_T`; sacar la Flor del nivel 0 |
| DD-36 | La run (§9) | Un acto = `ACT_ROOMS` (6) salas + la Dama. Al limpiar una sala se cobra su premio y se eligen **puertas que muestran el suyo**: dos de sala (TUERCA ×3, GAMBITO ×1,4 si quedan, TABLAS 1 + 4·(0,7 − vida) y ORO ×1, sin repetir) y a veces una tercera (contrajuego o enroque, DD-41); tras la sala 6, solo la del jefe. Premios: TUERCA = elegís una de tres; GAMBITO = uno de dos o ninguno; TABLAS = cura `TABLAS_HEAL` (35 %); ORO = `ORO_GOLD` (30). **El oro** sale también de cada pieza (su material, lo fiado otra vez), de la colgada (+10) y de la Dama (+50), y compra TABLAS entre salas (`BUY_COST` 40 → cura `BUY_HEAL` 25 %, no con la vida llena). Al pasar de sala, `REST_HEAL` (10 %). Primero se elige el premio y después la puerta (el botón SIGUIENTE ya no existe). Ganar el acto: vida llena y una Tuerca; el acto 2 es la misma escalera con élites (provisorio). La Apuesta queda para después | yo | puertas a ciegas; mapa a lo Slay the Spire |
| DD-37 | Tuercas y tipos de daño (§8) | Cuatro tipos (`dmg.ts`): CORTE, IMPACTO, FUEGO y SOMBRA; cada golpe tuyo y de cada pieza tiene uno. Tuercas (se apilan, ×`TUERCA_K`): vida (+12 % y te cura eso), paso (+6 % de velocidad), Filo y Contrapeso (+15 % de daño de CORTE / IMPACTO; el texto dice qué verbos de tu clase lo hacen), Cota y Coraza (−12 % del daño de CORTE / IMPACTO que recibís), Ceniza y Vela (−15 % de FUEGO / SOMBRA), y una por clase: Calma (+0,1 al empezar y de la que vuelve sola) y Buche (−12 % de Hambre). Cada resistencia dice qué piezas pegan así | yo | +daño plano |
| DD-38 | Gambitos (§8) | Side-grades, uno de cada por run. Alfil: **Voto de silencio** (contras y tiros devueltos ×2; el GOLPE ya no pega, solo DERRIBA) y **Fianchetto** (JAQUE con media Calma; la GUARDIA no pone el tiempo lento). Caballo: **Sin correa** (SALTO sin recarga, Hambre ×2) y **Estampida** (FRENESÍ el doble de largo; el ZARPAZO no da de comer). Para todos: **Peón envenenado** (±35 % de daño dado y recibido) y **Sacrificio** (−30 % de vida máxima; el Contrincante se confía el doble de seguido). *Préstamo* queda para F4 (con más clases) | yo (del §8) | — |
| DD-39 | Élites (§7) | Más vida (`ELITE_HP` ×2,2), postura ×1,5, un poco más grandes, el doble de material y un afijo: **Blindado** (le entra ×0,6 salvo ROTO), **Veloz** (×1,35 de velocidad, aviso ×0,8), **Rencoroso** (al morir deja un círculo ROJO de SOMBRA) y **Vínculo** (mientras su pareja viva, le entra ×0,4: la línea los une). El Contrincante los juega en la pieza más cara de la primera jugada y desde la mitad de la reserva: 2 en el contrajuego, 1 en el enroque y, desde el acto 2, uno por acto en cada sala (hasta 2) | yo (de §7) | élites al azar en el acto 1 |
| DD-40 | La Dama de las Criptas (el jefe del acto 1) | Toma examen de los tres colores en tres fases por vida (66 % y 33 %). APERTURA: barrido BLANCO de cerca y **embestida ROJA en línea** desde lejos (se sale de costado; el DESPEJE la corta si la agarra cerca). MEDIO JUEGO: la embestida **rebota** (otra, con aviso corto) y el Contrincante juega piezas del acto. FINAL: suma el **agarre MORADO** (pegale mientras avisa) y más piezas, con las contras de tu clase. Al cambiar de fase **enroca** (quieta e invulnerable 1,5 s). `BOSS_HP` 1000 y postura 160 (×1,5 y ×1,25 por cada acto ganado); ROTA, el DERRIBO o el DESGARRO le sacan `BOSS_TAKE` (8 %) de la vida sin el ×1,3 de lo ROTO; el SALTO del Caballo sobre el barrido BLANCO lo corta y le saca 45 de postura (no la rompe de una). Cuando cae, sus piezas se rinden: ¡JAQUE MATE! Barra arriba al centro con la fase | yo | tres jefes por acto (los demás actos, después) |
| DD-41 | Contrajuego y enroque (§6.3) | **Contrajuego**: con la vida por debajo de `CONTRA_HP` (50 %), una tercera puerta, más seguido cuanto peor vas; la sala trae ×`CONTRA_BANK` (1,4) de material y 2 élites; premio: cura `CONTRA_HEAL` (50 %) y un Gambito. **Enroque**: una vez por acto, desde la sala 3 (seguro en la última oportunidad), una puerta cuya sala tiene un élite **Blindado** marcado ♜ que guarda la ficha; matarlo la da. Con la ficha, al morir saltás a la esquina más lejos de las piezas con `ENROQUE_HP` (50 %) de la vida e invulnerable 2 s; se gasta | yo (de §6.3) | enroque como jefe intermedio fijo |
| DD-42 | Identidad visual (F5; Alex el 2026-12-06: «implementa el estilo de pixel en el juego de un sólo», tras comparar tres estilos con capturas: `docs/superpowers/arte/`) | **TEMPLO PIXEL** (`src/estilos/pixel/`): confirma DD-04. Templo azul-violeta casi negro con luz cálida focal (candeleros ámbar, la linterna del héroe, el relieve de bronce con el alfil), dibujado a ~315 px de alto y ampliado a factor entero con vecino más cercano; contorno de 1 px, rampas toon de 4 tonos, paleta cerrada en OKLab con tramado Bayer. Los colores de señal son entradas exactas de la paleta y **solo los alcanzan los avisos**: el escenario, las piezas apagadas y el héroe se cuantizan con una paleta sin señales, y lo que un aviso enciende se pinta solo con la rampa de su señal, tramada según cuánto (el alfa de la escena dice la clase de cada píxel). Los efectos del aire van tramados encima de los avisos del piso, con una paleta sin BLANCO, ROJO, MORADO ni AZUL. Es el estilo por defecto; el gris queda de respaldo (si pixel no carga) y para depurar con `?estilo=gris`. Solo están las Criptas: la paleta de los otros actos se hace con ellos | usuario (elección) + yo (la paleta sin señales, las rampas por señal, el aire aparte y el respaldo de 8 bits; sangre, brasa y redoble del Tambor movidos lejos de las señales, la corona de la Dama sin brillo) | MAQUETA (sanatorio low-poly: el más barato y legible, pero sombrío y sin carácter), PINTADO (mazmorra pintada: quedó incompleto), TINTA (solo esbozado) |

## 2. Mundo y tono

El Tablero es un mundo hundido de salas sueltas que flotan en la oscuridad, cada una una maqueta iluminada. Lo juega
desde siempre el **Contrincante**: nunca se lo ve entero (una mano, una capucha, una voz que anota). Sus piezas son
muertos, bestias y autómatas. Cuatro piezas se le rebelaron: las clases.

Actos (cada uno con una paleta de las referencias del usuario): **Criptas** (antorchas azules), **Pantano** (musgo verde
ácido), **Sanatorio** (cian con charcos rojos), **Ciudad quemada** (negro y amarillo). Final: la mesa del Contrincante.

## 3. Las clases

Cada clase es un verbo central, un recurso propio y una interfaz con truco. Joystick fijo + hasta 4 botones.

### 3.1 El Alfil — RESPONDER (F1; rediseñado en F2, DD-28 a DD-34)

Lento a propósito: no va a la pelea, la espera y la desarma de a una pieza. Pega poco si ataca primero; su daño de
verdad sale de contestar.

| Botón | Qué hace |
| --- | --- |
| GOLPE | Combo de 3 (el tercero más pesado) que **se fija solo** en una pieza a `LOCK_R` (torcido hacia donde apuntás) y apenas se acerca. Sobre una pieza **ROTA** a `TAKE_RANGE` es el **DERRIBO** (ejecución invulnerable). Golpear al aire con piezas cerca baja la Calma |
| GUARDIA | Mantener: bloqueo frontal (pasa `BLOCK_CHIP` del daño) y, con Calma, **tiempo lento** (el mundo a `BT_SCALE`, gasta `BT_DRAIN` de Calma por segundo real). **Soltar** abre la ventana del parry (`PARRY_WIN`, 360°): lo BLANCO se para y los tiros vuelven. Lo ROJO no se para. Soltarla sin parar nada deja `PARRY_LAG` sin guardia |
| DESPEJE | Barrido de 360° a `DESPEJE_R`: aparta todo (÷ masa), quita postura, **corta los avisos** (también los ROJOS) y rompe los tiros. Recarga `DESPEJE_CD` |
| JAQUE | Con la Calma llena: salta de pieza en pieza (hasta `JAQUE_N`), invulnerable; lo ROTO cae y lo demás queda ROTO. Gasta toda la Calma |

**La contra elegida** (DD-30): un parry cuerpo a cuerpo deja el mundo casi quieto (`QTE_SCALE`) durante `QTE_T` s
reales y GOLPE, GUARDIA y DESPEJE pasan a ser **CLAVADA** (mucho daño y postura), **DESVÍO** (la pieza sale despedida
contra otra) y **DIAGONAL** (se desliza a su espalda cortándola). Si no elegís, una contra floja.

**Calma** (0–1, DD-33): empieza en `CALMA_START` o en la que traías; sube con el parry, la contra elegida y el DERRIBO;
baja al recibir, al pegar al aire, en tiempo lento y con el JAQUE; vuelve sola hasta `CALMA_REGEN_MAX` fuera de la
guardia. Se gasta en tiempo lento ahora o en el JAQUE cuando esté llena.

Interfaz: el triángulo sobre la pieza fijada, el anillo del parry que se cierra al soltar, la viñeta fría del tiempo
lento, las tres contras alrededor del héroe (y en los botones táctiles, celestes), GOLPE que dice DERRIBO en dorado y
JAQUE con el arco de la Calma (dorado cuando está lleno).

Bucle buscado: **esperar → leer en tiempo lento → soltar a tiempo → elegir la contra → derribar → JAQUE.**

### 3.2 El Caballo — EMBESTIR (F2)

El opuesto del Alfil: no espera ni para, se defiende atacando. Lo que el Alfil para, el Caballo lo **corta** desde
arriba. Decisiones en DD-19 a DD-21; código en `src/sim/caballo.ts`.

| Botón (ranura) | Qué hace |
| --- | --- |
| ZARPAZO (GOLPE) | Combo de 4 rápido (3 cuadros de arranque, encadena desde el 6), con avance; el cuarto rastrilla (×1,8 daño, ×2,2 postura). Come `FEED` por golpe que entra |
| DESGARRO (GUARDIA) | Agarra lo que está adelante a `GRAB_R`. Liviano y quieto: lo **levanta** (mantener) y lo **lanza** al soltar (o solo a los `HOLD_T` s) hacia la mira a `THROW_V`: choca con la primera pieza (`THROW_DMG` a las dos). Pesado: lo desgarra en el lugar (postura). Caparazón cerrado: lo da vuelta (abierto 1,5 veces más). ROTO, pieza colgada o Brote: **ejecución** (cadena si van seguidas). Lo que está atacando se zafa (DD-21); el Erizo de frente pincha |
| SALTO (DESPEJE) | Solo hacia una **presa**: la pieza más cercana hacia la mira a `JUMP_R` con la recta libre (pasa por encima de las demás); sin presa no salta. Invulnerable en el vuelo (`JUMP_T`), pisotón al caer (`JUMP_DMG`, ×1,4 sobre lo que se recupera o está abierto). Sobre un aviso **BLANCO** lo **corta**: la pieza queda ROTA (lista para el DESGARRO) y cámara lenta. Sobre **ROJO** no corta. Recarga `JUMP_CD`, aterrizaje `JUMP_LAG` |
| FRENESÍ (JAQUE) | Con la carga llena (`FRENZY_GAIN` por golpe): rugido invulnerable que empuja, y `FRENZY_T` s sin Hambre, con el pisotón ×1,4, comiendo el doble y saltando sin recarga |

**Hambre** (DD-20): la vida baja `HUNGER`/s mientras haya piezas en la sala; cada golpe la devuelve. El Caballo no puede
esperar: si no pega, se consume (se anota `?`). Interfaz: el anillo de la presa bajo la pieza a tiro (dorado si se la
puede cortar), SALTO celeste con presa y dorado si corta, la barra de FRENESÍ y la vida que late con hambre.

Bucle buscado: **saltar al aviso → cortar → desgarrar → saltar a la próxima.**

### 3.3 El Peón — ENGAÑAR (F4)

Atención por pieza (tranquila, sospecha, alerta) y luz real del mapa (antorchas = visión, sombras = escondite). VELO
(invisible en la sombra mientras no ataque), SEÑUELO (doble que atrae; tocarlo otra vez cambia de lugar), TRAMPA, AL
PASO (puñalada desde fuera de la vista: crítico o ejecución). **DISFRAZ**: al matar un élite se pone su máscara y camina
entre las piezas hasta que alguien lo note. Botones que cambian con el contexto.

### 3.4 La Torre — AGUANTAR (F4)

Lenta, gira despacio: su reto es la orientación. ESCUDO (mantener: bloqueo frontal y empuje), MAZAZO (carga en 3
niveles, onda por el piso), EMBESTIDA (arranca lento, arrastra), TEMBLOR (derriba alrededor). **Resonancia**: lo que
absorbe el escudo carga el mazo.

## 4. Las piezas

Cada pieza tiene `material` (lo que le cuesta al Contrincante), vida y **postura** (en cero queda rota). Telegrafía con
el idioma de DD-12: el cuerpo brilla del color del aviso y el piso muestra el área, que se llena hasta el golpe. La
dirección del ataque sigue al héroe el 60 % del aviso y después se traba (así el timing de la esquiva importa).

### 4.1 Nivel 0: contra la pereza (F1, para todas las clases)

| Pieza | Material | Pregunta (castiga…) | Respuesta del Alfil |
| --- | --- | --- | --- |
| Peón de barro | 1 | nada: enseña el idioma (golpe BLANCO de frente) | parar → derribar |
| Sabueso | 2 | **huir en círculos**: corre más que vos y embiste (BLANCO, 4 m) | parar la embestida o cortarla con el DESPEJE |
| Morterista | 3 | **quedarse quieto**: tira círculos ROJOS donde estás parado; sus morteros también lastiman a las piezas | salir del círculo caminando (el Alfil es lento: leerlo temprano), usarlo de cebo |
| Brote | 1 (+2 de interés) | **ignorar enemigos**: si no lo matás en `BLOOM_T` s florece en una Flor (golpe ROJO en área) | priorizarlo: un golpe lo arranca y el GOLPE lo prefiere (DD-35) |
| Caparazón | 3 | **dejar pasar ventanas**: blindado (×0,15) salvo `OPEN_T` s después de atacar; si en la apertura no le hacés daño, se endurece | parar su golpe (abre más tiempo) y castigar |
| Tirador | 2 | **correr en línea recta**: apunta a donde vas a estar (BLANCO) | cambiar de dirección o parar el tiro (vuelve) |

### 4.2 Nivel 1: contra la comodidad (F3)

Una pieza nueva por sala, con su jugada de presentación (sola la primera vez):

| Pieza | Sala | Material | Pregunta (castiga…) | Respuesta |
| --- | --- | --- | --- | --- |
| Escudero | 2 | 2 | **pegarle a lo que tenés enfrente**: se pone entre vos y la pieza que protege; de frente el escudo para todo (de espaldas le entra); su empujón es BLANCO | rodearlo o ir a lo que protege; la DIAGONAL te deja en su espalda; el Caballo salta por encima |
| Brasero | 3 | 2 | **pelear siempre en el mismo lugar**: tira brasas que dejan el piso en llamas `FIRE_T` s (`FIRE_DPS`, FUEGO; quita espacio, no aturde); se queda lejos | sacar la pelea del fuego; matarlo apaga su fuego |
| Tambor | 4 | 3 | **pelear con lo que tenés cerca**: se esconde detrás de la masa y redobla: las piezas a `DRUM_R` van ×`DRUM_K` más rápido, pegan más y avisan más corto durante `DRUM_T` s | cruzar la pelea y matarlo primero |
| Carcelero | 5 | 3 | **la guardia como respuesta a todo**: agarre MORADO (ni la guardia ni el parry lo paran; con la guardia puesta, ×1,5 y `??`): te deja quieto `GRAB_STUN` s | pegarle mientras avisa (lo corta) o salir |

MORADO, para todos (DD-12): un agarre que la guardia no para; pegarle durante el aviso lo corta. Los bots lo cortan
con el GOLPE o el ZARPAZO si llegan antes de que se llene, y si no, salen.

### 4.3 Nivel 2: contra tu clase (F2–F4)

| Clase | Contras |
| --- | --- |
| Alfil | Verdugo (golpes ROJOS), Enjambre (cien golpecitos: el parry rinde poco), Fintero (amaga: castiga soltar la guardia o despejar antes de tiempo) |
| Caballo | Erizo (pegarle de frente lastima), Fuego Fatuo (se teletransporta al saltarlo), Ancla (campo que cancela saltos) |
| Peón | Farolero (lleva luz), Perro de rastro (ignora señuelos), Centinela (espalda blindada) |
| Torre | Arponero (te saca de tu lugar), Rodeadores (atacan por la espalda), Ácido (corroe el escudo) |

Aparecen para todas las clases; el Contrincante las pondera según quién sos y cómo jugás (DD-23) y te presenta primero
las tuyas (DD-27). En F2 están las del Caballo (DD-22) y las del Alfil (DD-26):

| Pieza | Material | Pregunta (castiga…) | Respuesta del Caballo | Respuesta del Alfil |
| --- | --- | --- | --- | --- |
| Erizo | 3 | **pegarle de frente** (ZARPAZO, SALTO y DESGARRO pinchan) | rodearlo y saltar desde su espalda o zarpazo por detrás; cortarle el aviso no vale (de frente pincha igual) | parar su golpe (la contra no pincha) y derribarlo; rodearlo |
| Fuego Fatuo | 2 | **saltar sin leer / perseguir** (se teletransporta) | quedarse quieto, que venga, y saltarle cuando avisa (ahí no se mueve) | dejar que ataque y parar; no perseguirlo |
| Ancla | 4 | **vivir en el aire** (campo sin SALTO ni DIAGONAL; golpe BLANCO en 360°) | salir del campo o pelear adentro a ZARPAZO y desgarrarla (rota se apaga) | pelear adentro con la guardia y la CLAVADA o el DESVÍO; romperla |
| Verdugo | 4 | **pararlo todo** (hachazos ROJOS, dos seguidos si seguís al alcance) | no se corta: saltar a otra presa y volver cuando se recupera; es pesado (se desgarra en el lugar) | cortarle el hachazo con el DESPEJE (o salir del alcance tras el primero) y castigarlo en la recuperación larga |
| Fintero | 3 | **reaccionar al primer aviso** (amaga y después entra) | saltarle en el amago: lo corta igual | no soltar la guardia en el amago: esperar el segundo aviso, más corto, y soltarla ahí |
| Enjambre | 1 c/u | **depender del parry** (de a 4, te rodean; el parry solo los aparta) | comida: ZARPAZO o tirarle uno contra los otros | barrerlos con el GOLPE, apartarlos con el DESPEJE |

### 4.4 Matriz verbo × contra

**Alfil**

| Verbo | Lo que resuelve | Su costo | Lo que lo niega |
| --- | --- | --- | --- |
| GOLPE | rematar, castigar ventanas, el DERRIBO | Calma al aire, daño bajo, poco alcance (es lento) | Caparazón cerrado, Erizo de frente, Fuego Fatuo (se va) |
| GUARDIA | todo lo BLANCO y los tiros (parry al soltar, tiempo lento, contra elegida) | `PARRY_LAG` al aire, gasta Calma, no sirve contra ROJO | Morterista, Flor, Verdugo (ROJO), Fintero (el amago gasta la ventana), Enjambre (el parry solo aparta), Ancla (sin DIAGONAL) |
| DESPEJE | lo ROJO, abrir espacio, cortar embestidas y tiros | recarga larga, no hace daño | Fintero (el amago lo gasta), Morterista (sus círculos no son avisos de una pieza al lado), lo que viene de lejos |
| JAQUE | limpiar un cerco, cadenas de DERRIBOS, capturar la colgada | toda la Calma | que la Calma se te vaya en tiempo lento o en golpes recibidos |

**Caballo**

| Verbo | Lo que resuelve | Su costo | Lo que lo niega |
| --- | --- | --- | --- |
| ZARPAZO | daño seguido, comer poco a poco, el Ancla adentro de su campo | hay que estar al lado (lo BLANCO y lo ROJO te encuentran) | Erizo de frente, Caparazón cerrado, Fatuo (se va si lo perseguís) |
| SALTO | cerrar distancia, cortar lo BLANCO, salir de un cerco | solo hacia una presa, recarga, aterrizaje | Ancla (campo), Fatuo (se va), Erizo (pincha), ROJO: Verdugo y Flor (no se cortan), Morterista (caés en su círculo) |
| DESGARRO | ejecutar lo roto, lanzar contra el resto, abrir el Caparazón | lo que ataca se zafa, el pesado no se levanta | Erizo de frente, Verdugo (pesado), piezas que no paran de atacar (Jauría) |
| FRENESÍ | remontar con el Hambre apretando | se carga pegando | — (es el premio) |

### 4.5 Curva de introducción (Kishōtenketsu)

Por pieza: **aparece sola** con aviso claro → **se combina** con una conocida → **se tuerce** (más rápida, de a varias,
en el rol contrario, con afijo) → **examen** del jefe del acto. En F1, las salas sucesivas abren las piezas de a poco:
sala 1 Peón, Brote y Sabueso; sala 2 + Caparazón y Tirador; sala 3 + Morterista y todas las jugadas. Las contras (F2),
con su presentación sola primero (DD-23: una contra que todavía no se vio no sale en una jugada mixta) y las de tu
clase antes (DD-27):

| Sala | Alfil | Caballo |
| --- | --- | --- |
| 4 | Verdugo y Fintero (Verdugo suelto, Fintero; después Patíbulo y Amagos) | Erizo y Fuego Fatuo (Erizo suelto, Fuego fatuo; después Espinas y Fuegos fatuos) |
| 5 | + Enjambre (Plaga, Cadalso, Finta y tiro) + Erizo y Fuego Fatuo | + Ancla (Fondeo, Zarza, Fuego cruzado) + Verdugo y Fintero |
| 6 | + Nube, Juicio, Emboscada + Ancla y las del Caballo | + Grillete, Cerco de espinas, Luz mala + Enjambre y las del Alfil |

## 5. El Contrincante (director de encuentros)

- **Reserva** `BANK × BANK_G^n` y **mesa** `TABLE + TABLE_G·n` en la sala n. Abre con una jugada que llena la mesa.
- Cuando el material en mesa (piezas vivas + las que están por aparecer) baja de `REFILL_AT` × mesa, y pasaron
  `REFILL_GAP` s desde la última jugada, repone hasta llenarla. Nunca espera a cero.
- **Jugadas** (`JUGADAS` en `director.ts`): Avanzada, Jauría, Pareja, Semillero, Batería, Pinza (por los flancos),
  Parapeto, Yunque, Muralla, Asedio; desde F2 también las de las contras (Erizo suelto, Fuego fatuo, Espinas, Fuegos
  fatuos, Ancla echada, Fondeo, Zarza, Fuego cruzado, Grillete, Cerco de espinas, Luz mala; Verdugo suelto, Fintero,
  Patíbulo, Amagos, Enjambre, Plaga, Cadalso, Finta y tiro, Nube, Juicio, Emboscada). Peso: cubrir arquetipos que no
  están en la mesa, no repetir la última, ajustarse a lo que cabe, la presentación (una pieza nueva sale sola: ×40), las
  contras de tu clase ×1,5 y las de la otra ×0,7 y una sala después (`CONTRAS` y `fromOf` en `director.ts`), y el
  contra de la lectura (×3).
- **Cruces en el piso**: avisan `MARK_T` s antes dónde cae cada pieza; nunca a menos de `SPAWN_MIN` m del héroe ni
  cerca de su espalda.
- **Ritmo** = material eliminado por segundo en los últimos 20 s. Por encima de `PACE` × 1,25 el Contrincante repone
  antes (umbral × 1,25) y **fía** cuando se le acaba la reserva.
- La vida de las piezas crece `HP_G^n` y su daño un 4 % por sala.

### 5.1 La partida anotada

Notación de ajedrez: las jugadas del Contrincante numeradas (`7. Pinza (5)`), las tuyas con su anotación:
`!` parry, contra elegida (CLAVADA, DESVÍO, DIAGONAL), DESPEJE que corta avisos, derribo, reflejo, castigo en ventana;
`!!` cadena de derribos, JAQUE, reflejo que mata, mortero que mata a una pieza, captura, promoción; `?` golpe BLANCO recibido (se podía parar), mortero recibido, tiro
recibido; `??` parar algo ROJO, dejar florecer un Brote, dejar endurecer un Caparazón.

**Lectura** (`reading` en `director.ts`), con lo acumulado en la run. Primero lo de tu clase:

- Alfil (DD-34): más del 65 % del daño con GOLPE → Erizo o Caparazón; más del 60 % con la guardia (contras y
  reflejos) → Verdugo, Enjambre o Morterista; más de 6 guardias por minuto soltadas al aire → Fintero; más del 30 %
  del tiempo en tiempo lento → Morterista o Enjambre; más de 6 DESPEJES por minuto que casi nunca cortan nada →
  Fintero; más del 35 % de golpes al aire → Fuego Fatuo.
- Caballo: más del 65 % del daño con ZARPAZO → Erizo o Caparazón; más de 22 saltos por minuto → Ancla; más del 60 %
  de saltos a lo que no es BLANCO (sin cortar) → Fuego Fatuo; más del 50 % con DESGARRO y lanzamientos → Erizo; más
  de la mitad de los saltos cortan → Verdugo (lo ROJO no se corta).

Después lo de todos: quieto más del 35 % del tiempo → Morterista; huyendo más del 20 % → Sabueso; en recta más del
30 % → Tirador; 2 ventanas perdidas → Caparazón; un Brote florecido → Brote. La lectura da una lista y el Contrincante
juega la primera que ya tiene en esa sala (`counterOf`). Cuando cambia, se anota («Lectura: vivís en el aire → Ancla»)
y sale un aviso. Notas del Caballo: `!` corte, ejecución, Caparazón dado vuelta, FRENESÍ; `!!` cadena de ejecuciones,
lanzamiento que mata; `?` espinas, Fuego Fatuo perdido, pieza que se zafó, Hambre, golpes recibidos (con la respuesta del Caballo);
`??` saltar sobre algo ROJO. Apretar SALTO o elegir la DIAGONAL en el campo del Ancla no se anota: lo avisa un cartel.

## 6. La remontada (blunders)

Inspiración: en Deadlock la urna, el jefe intermedio, los campamentos difíciles y las emboscadas ofrecen al que va
perdiendo una forma de volver, pero cuestan coordinación, riesgo y un cambio de plan. Acá: **la oportunidad aparece más
fácil, pero hay que ir a buscarla, cuesta más que pelear normal y paga en proporción.**

### 6.1 La evaluación

Cada ¼ s: `6·(vida − 0,6) + 2,5·(0,6 − mesa llena) + 1,5·ritmo relativo − 4·(daño de los últimos 10 s) + 0,8·Calma`,
suavizada y en ±9,9 (con el Caballo, el último término es `0,6·carga de FRENESÍ + 1,2` si está en FRENESÍ). Se muestra como la barra de los motores de ajedrez.

### 6.2 El Contrincante se confía

Si la evaluación está por debajo de `BEHIND_E` durante `BEHIND_T` s y pasaron `BLUNDER_CD` s desde el último, cada
jugada nueva (o cada 4 s) tira la suerte: probabilidad `BLUNDER_P + 0,1·(desventaja)`, tope 0,85. Si sale, **BLUNDER??**
y una de dos oportunidades (la desventaja también agranda la escolta: más esfuerzo, más premio):

- **Pieza colgada** (la emboscada): aparece lejos una pieza con corona que **huye** (del Alfil, a 0,85 × su velocidad)
  y se escapa a los `HANG_T` s, escoltada por 1–4 Peones (y un Caparazón si vas muy mal). Hay que cruzar la pelea para
  alcanzarla: el DERRIBO, el DESGARRO o un JAQUE que la alcance la capturan. Capturarla cura
  `REWARD_HEAL + REWARD_K·desventaja` (tope 50 %), media Calma y oro.
- **La Corona** (la urna): cae una corona en un extremo y se marca la casilla de promoción del otro lado. Llevarla te
  deja sin GOLPE ni JAQUE y al 80 % de velocidad (GUARDIA y DESPEJE sí; el Caballo solo puede saltar, y su pisotón no
  pega); si te pegan se te cae. Tiene `CROWN_T` s.
  **¡PROMOCIÓN!**: cura más que la pieza colgada, el Contrincante pierde el 35 % de la reserva que le queda (sala más
  corta) y una onda rompe la postura de todas las piezas a 7 m (cadena de derribos servida).

Escaparse o perder la corona se anota con `?`. No hay ninguna ayuda que llegue sola.

### 6.3 A nivel de run (F3, hecho: DD-41)

- **Sala de contrajuego** (los campamentos difíciles): con poca vida al elegir puerta, una puerta ofrece una sala con
  más material y élites cuyo premio es curación grande + un Gambito extra. Aparece más seguido cuanto peor vas.
- **Enroque** (el jefe intermedio): un élite opcional por acto que, derrotado, da una ficha de enroque: al morir,
  saltás a una esquina segura con media vida e invulnerable 2 s (una vez).

## 7. Escalado

Números semi-exponenciales que se persiguen: reserva ×`BANK_G` por sala, vida de las piezas ×`HP_G`, tus Tuercas parecido.
La dificultad de verdad crece por **ejes**, uno nuevo por acto, porque duplicar piezas deja de duplicar la dificultad
(tu daño en área crece con ellas) pero dos preguntas a la vez con respuestas contradictorias sí la multiplican:

1. Acto 1 — **piezas** de nivel 0, de a una.
2. Acto 2 — **jugadas**: composiciones que se cubren; la lectura empieza a mirar.
3. Acto 3 — **élites** con afijos (Blindado, Veloz, Rencoroso, Vínculo).
4. Acto 4 — **terreno**: oscuridad, pisos que se apagan, mesa que se encoge; la lectura a pleno.
5. Tras ganar — **hándicaps** opcionales (le regalás piezas al Contrincante a cambio de botín).

## 8. Tuercas y gambitos (F3: DD-37 y DD-38)

- **Tuercas**: +vida, +velocidad, resistencia a un tipo de daño (CORTE, IMPACTO, FUEGO, SOMBRA), +daño de un tipo.
- **Gambitos** (side-grades): Alfil *Voto de silencio* (parry ×2, sin GOLPE), Caballo *Sin correa* (SALTO sin recarga,
  Hambre ×2), Peón *Mil caras* (señuelos que explotan, sin intercambio), Torre *Campana* (escudo de 360°, quieta
  mientras lo sostiene), *Préstamo* (un verbo de otra clase con un costo para la tuya).

## 9. La run (F3)

4 actos de 5–6 salas + élite + jefe; puertas que muestran su premio (Tuerca, Gambito, oro, Apuesta, Contrajuego). Cada
jefe toma examen de su acto. Final: la mesa del Contrincante, que juega con tu verbo favorito.

En F3 (DD-36, DD-40, DD-41): el acto 1 entero (6 salas, puertas con premio, oro y TABLAS, contrajuego, enroque y la
Dama de las Criptas). Después de la Dama la run sigue en el acto 2 con la misma escalera y élites (provisorio: los
ejes de §7 y los otros jefes son de las fases siguientes). Pantalla de sala limpia: lo que traés (vida, oro, ficha,
Tuercas, Gambitos), el premio para elegir, la tienda y las puertas; las estadísticas y la partida anotada quedan
plegadas. La pausa y la pantalla de muerte muestran la run («llegaste a: Acto 1 · sala 5»).

## 10. Técnica

- `games/blunder/`, TypeScript con sintaxis borrable, Three.js. `src/sim/` es pura (Node la corre sin compilar):
  `step(s, c, input)` a 60 Hz, estado plano que va y viene por JSON, azar con semilla en el estado, eventos `{ k, … }`.
  La sim trabaja en el plano (x, y) en metros; el render pone y como z de Three.
- El joystick llega a la sim ya girado al mundo (la sim no sabe de la cámara).
- Render: `OrthographicCamera` isométrica (azimut 45°, elevación `CAM_ELEV`), avisos en el piso, barras y números en un
  lienzo 2D encima. La identidad visual (DD-42) es un `Estilo` (`src/estilos/`): el Templo pixel con su tubo de 3D pixelado
  (`pixel/tubo.ts`: escena a baja resolución en HalfFloat, calcos aparte con la misma profundidad, compuesto con contorno, tramado
  y dos LUT de paleta, ampliación a factor entero; en 8 bits si el aparato no tiene búferes HalfFloat). El gris de F1–F3 queda
  detrás de `?estilo=gris`.
- `tools/simrun.mjs`: bots por política y por clase (`--clase alfil`: `full`, `golpe`, `guardia`, `despeje`; `--clase
  caballo`: `full`, `zarpazo`, `salto`, `desgarro`) por varias semillas y salas; `--set CLAVE=v` prueba valores sin
  tocar `params.ts`. Columnas de las contras: pinchazos (esp), saltos al vacío (vac), botones apretados en el campo del
  Ancla (anc) y, con el Caballo, cortes (cor) y muertes de Hambre (ham); con el Alfil, amagos que se comió (ama) y
  una segunda línea con el tiempo lento, las contras elegidas, los DESPEJES (y cuántos avisos cortaron), los JAQUES,
  las guardias al aire y qué piezas le pegan más.

## 11. Pruebas y métricas (plan de playtest)

Por sala: tiempo, daño recibido, reparto de daño por verbo, `!`/`?`, muertes, blunders ofrecidos y cobrados.

**Regla del bot de un botón**: ningún bot de un solo verbo debe limpiar de forma confiable la sala 3 en adelante. Trigger:
si `golpe`, `guardia` o `despeje` (el Alfil) limpian la sala 3 en más del 30 % de las semillas, ese verbo es dominante → pieza nueva o
costo nuevo (volver a §4.4) y se anota como decisión.

**Techo de habilidad**: el bot `full` (timing perfecto) debería limpiar las salas 1–5 recibiendo menos del 40 % de la
vida por sala; si recibe menos del 10 %, faltan preguntas simultáneas.

Triggers de remontada: si los blunders se cobran más del 70 % de las veces, son gratis (subir escolta o bajar `HANG_T`);
menos del 20 %, son imposibles.

### 11.1 Datos de F2 (2026-12-04, `simrun`, 12 semillas, cada sala por separado con la vida llena; con los arreglos de la revisión del PR #55)

Porcentaje de semillas en que el bot limpia la sala y, para el `full`, vida perdida:

| Bot | Sala 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- |
| Caballo `full` | 100 % · 1 % | 100 % · 3 % | 100 % · 2 % | 100 % · 4 % | 92 % · 13 % | 92 % · 10 % |
| Caballo `zarpazo` | 75 % | 17 % | 8 % | 0 % | 0 % | 0 % |
| Caballo `salto` | 0 % | 8 % | 8 % | 0 % | 0 % | 0 % |
| Caballo `desgarro` | 33 % | 33 % | **33 %** | 0 % | 0 % | 0 % |
| Alfil `full` (DD-28) | 100 % · 12 % | 100 % · 18 % | 83 % · 46 % | 100 % · 14 % | 100 % · 41 % | 92 % · 33 % |
| Alfil `golpe` (DD-28) | 67 % | 8 % | 0 % | 0 % | 0 % | 0 % |
| Alfil `guardia` (DD-28) | 67 % | 42 % | 25 % | 0 % | 0 % | 0 % |
| Alfil `despeje` (DD-28) | 83 % | 8 % | 0 % | 0 % | 0 % | 0 % |

Antes del rediseño (con el PASO): `full` 100 % · 15 %, 100 % · 21 %, 92 % · 39 %, 100 % · 25 %, 83 % · 40 %, 92 % · 47 %;
`golpe` 100/42/17/0/0/0 %; `guardia` 17/8/8/0/0/0 %; `paso` 100/83/**92**/25/8/0 %.

Lectura de los datos:

- **Regla del bot de un botón** (> 30 % en la sala 3 = dominante): el Caballo la cumple salvo `desgarro`, justo en el
  borde (33 %, 4 de 12). El Alfil rediseñado la cumple: ninguno de sus bots de un verbo pasa del 25 % en la sala 3 (el
  de solo GUARDIA, que desvía todo lo que para), y desde la sala 4 ninguno limpia nada. El bot `despeje` es GOLPE +
  DESPEJE: casi no despeja (0,3–1,3 por sala) porque no lee los avisos, y por eso se parece al `golpe`. Los bots que pegan de frente se clavan las espinas del Erizo 10–40 veces por sala.
- **Techo**: el Caballo `full` pierde muy poco en todas las salas (1–13 %; DD-25, abierta): desde que el bot no
  levanta piezas que atacan ni se clava espinas por el imán del golpe, ni las contras del Alfil lo apuran. El Alfil
  `full` rediseñado pierde 12–18 % en las salas 1, 2 y 4, y 33–46 % en la 3 (morteros y tiros: el Alfil es lento y
  el bot no usa el tiempo lento) y en las 5–6 (el Verdugo es lo que más le pega). Con el PASO, 15–47 %. Por partida
  usa la contra elegida 7–11 veces (sobre todo DESVÍO y DIAGONAL), el DESPEJE 2–4 veces (corta 2,4–3,9 avisos: a
  veces más de uno por despeje) y el JAQUE 1,3–2,6 veces; el 40–62 % de su daño sigue siendo el GOLPE. El bot
  tiene timing perfecto y nunca entra en tiempo lento (0 s): cuánto tiempo lento usa una persona y cuánta Calma le
  queda para el JAQUE se mide jugando.
- **Amagos**: el bot `guardia`, que suelta la guardia en el primer aviso, se come 4–6 amagos por sala en las salas
  4–6 (el Fintero es lo que más le pega); el `full`, que espera el segundo, 0,5–0,8 (amagos que coinciden con parar
  a otra pieza). Con el PASO, los bots `guardia` y `paso` se comían 3–4. Antes de la revisión del PR el Fintero seguía persiguiendo
  con el aviso ya lleno (el golpe salía hasta 11 cuadros tarde); ahora entra a 16 m/s solo mientras dura el aviso y el
  golpe sale al llenarse. Con el golpe de verdad a 14 de daño el bot `paso` limpiaba la sala 4 el 67 %; a 18, el 42 %;
  a 22, el 33 % (el `full` casi no cambia: 27 → 30 %).
- **Hambre**: los bots de un verbo del Caballo mueren de Hambre en hasta un tercio de las salas; el `full`, nunca. Es la
  presión que se buscaba: pegar con un solo verbo no alcanza para comer.
- **Blunders**: el Caballo `full` casi nunca va abajo (0–0,4 ofrecidos por sala); el Alfil `full`, 0–0,1. Los triggers
  de remontada se miden en F3 con la vida arrastrada entre salas.

### 11.2 Datos de F3 (2026-12-04, `simrun`, bot `full`, con los valores de Alex de DD-35)

`--jefe` (la Dama con la vida llena, 30 semillas; gana · dura · vida que le queda al ganar):

| `BOSS_HP` | Alfil | Caballo |
| --- | --- | --- |
| 700 | 28/30 · 27 s · 62 % | 22/30 · 24 s · 55 % |
| **1000** (elegido) | 23/30 · 32 s · 53 % | 22/30 · 31 s · 60 % |
| 1200 | 26/30 · 36 s · 53 % | 16/30 · 31 s · 44 % |

`--run --actos 1` (el acto entero con las puertas: elige premio al azar, compra TABLAS por debajo del 60 % y prefiere
el jefe, las TABLAS con poca vida, las Tuercas y el enroque; 20 semillas):

| | gana el acto | llega a la Dama | muere en | enroques por run | Tuercas · Gambitos | la Dama dura | vida al ganar |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Alfil | 16/20 | 16/20 | 1-5 ×2, 1-6 ×2 | 0,65 | 4,8 · 0,5 | 30 s | 56 % |
| Caballo | 12/20 | 14/20 | 1-5 ×2, 1-6 ×4, la Dama ×2 | 0,70 | 4,5 · 0,5 | 36 s | 66 % |

Los bots de un verbo de las dos clases no ganan ninguna (0/20) y mueren en las salas 1–4.

Cada sala por separado con la vida llena (8 semillas, con el nivel 1): el Alfil `full` limpia la 3 el 88 %, la 4 el
88 %, la 5 el 75 % y la 6 el 100 %; el Caballo `full`, las 1–5 el 100 % y la **6 solo el 38 %** (muere el 63 %: lo
que más le pega son los peones con el redoble del Tambor, el Verdugo y los tiros; con el Tambor como prioridad del
bot las muertes bajaron de 7/16 a 5/16). Todos los bots de un verbo siguen en 0 % en la sala 3 (la regla de §11 se
cumple). Un paso de la sim cuesta ~0,03 ms.

Lectura:

- **La Dama** dura ~30 s con el bot perfecto y le saca 40–50 % de la vida: una persona va a tardar más. Es lo primero
  que hay que medir jugando (`BOSS_HP` y `BOSS_TAKE` están en AJUSTES → RUN; la embestida, en `DAMA` de `boss.ts`).
- **El enroque** aparece en casi todas las runs (la puerta es segura en la última oportunidad) y la ficha se usa
  0,65–0,7 veces por run: es casi una segunda vida. Si se siente regalado: que la puerta no sea segura, o que el
  élite sea más duro.
- **El Caballo con 65 de vida** (DD-35) deja atrás el techo de DD-25 al final del acto: muere 4 veces en la sala 6
  y 2 contra la Dama (el Alfil, 2 y 0). Antes de tocarlo, que Alex lo juegue: el bot no usa el FRENESÍ como una
  persona.
- **Blunders**: sin medir todavía con la vida arrastrada (pendiente para cuando se calibre la run).

## 12. Plan y estado

| Fase | Contenido | Estado |
| --- | --- | --- |
| F0 | Este documento | hecho |
| F1 | Prueba en gris: una sala (con salas sucesivas para el escalado), El Alfil, las 6 piezas de nivel 0, el Contrincante (reserva, mesa, jugadas, fiado, lectura), la partida anotada configurable, la evaluación, los blunders (pieza colgada y corona), el análisis al morir, táctil + teclado + mando, bots y simrun | jugable, sin calibrar (falta que Alex la juegue; DD-18 cerrada por el rediseño del Alfil, DD-28 a DD-34) |
| F2 | El Caballo (el opuesto) y sus contras: probar que el mismo Contrincante sirve a los dos | jugable, sin calibrar: El Caballo (4 verbos, Hambre, FRENESÍ), Erizo, Fuego Fatuo y Ancla, jugadas de presentación, lectura y evaluación por clase, elegir clase en el título, bots y simrun por clase (DD-19 a DD-24, DD-26 y DD-27 para que Alex las confirme; DD-25 abierta). También las contras del Alfil (Verdugo, Fintero, Enjambre; DD-26) y que cada clase vea primero las suyas (DD-27). El Alfil rediseñado sin PASO (tiempo lento, parry al soltar, contra elegida, DESPEJE, JAQUE; DD-28 a DD-34, para que Alex las confirme jugando) |
| F3 | La run: puertas, Tuercas, Gambitos, nivel 1, un jefe, contrajuego y enroque | jugable, sin calibrar: el acto 1 entero (6 salas + la Dama de las Criptas), puertas con premio, Tuercas y tipos de daño, Gambitos, oro y TABLAS, élites con afijos, contrajuego, enroque y las cuatro piezas de nivel 1 con el MORADO (DD-35 a DD-41, para que Alex las confirme). El acto 2 es una continuación provisoria; la Apuesta y el Préstamo, después |
| F4 | El Peón (con luz real) y La Torre | — |
| F5 | Arte 3D pixelado (pipeline de GRISÚ), sonido, portada | arte: hecho para las Criptas (el Templo pixel, DD-42; anticipación por pieza, efectos de impacto y presupuesto de texto del HUD). Falta: las paletas de los otros actos (con los actos), el sonido y la ficha de la portada |
