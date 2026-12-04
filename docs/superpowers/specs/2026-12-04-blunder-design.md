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
| DD-12 | Idioma de los avisos | **BLANCO** se para o se bloquea; **ROJO** solo se esquiva; **MORADO** es un agarre que rompe la guardia (desde el nivel 1). Igual para todas las clases | yo | colores por enemigo |
| DD-13 | Barra de evaluación | La barra de los motores de ajedrez (±, blancas/negras) resume quién va ganando la sala; es lo que decide los blunders. Visible y configurable como la partida anotada | yo | medidor oculto |
| DD-14 | Disfraz del Peón | El «coronar» del pitch pasa a llamarse **DISFRAZ**: *coronar* y *promoción* quedan para la remontada de la Corona (§6.2) | yo | — |
| DD-15 | Muerte | La pantalla de fin es el **análisis de la partida**: tu peor blunder (el `??` que más vida costó) con la respuesta que pedía. Enseña el idioma del juego | yo | pantalla de puntaje |
| DD-16 | Prueba en gris (F1) | **Three.js con cámara ortográfica y primitivas grises** (sin el pipeline de píxel todavía), sim pura en TypeScript a 60 Hz, una sala con salas sucesivas para probar el escalado | yo | Canvas 2D isométrico (habría que rehacer el render para el 3D) |
| DD-17 | Cura entre salas (provisoria) | Hasta las puertas de F3, al pasar de sala se recupera `REST_HEAL` = 25 % de la vida (la vida se arrastra). Sin eso, la prueba en gris no pasa de la sala 3 | yo | vida llena por sala (no prueba el desgaste) |
| DD-18 | **Abierta**: el PASO domina | `simrun` (2026-12-04, 6 semillas): el bot `paso` (GOLPE + PASO, sin guardia) limpiaba la sala 3 el 83 % y la 4 el 67 %; con el fiado corregido (la última baja cuenta para el ritmo y fía antes de cerrar la sala) baja a 33 % y 50 % (sala 5: 17 %), todavía por encima de la regla de §11 (> 30 % = dominante). Propuesta: **fatiga del paso** (cada PASO dentro de 1,5 s del anterior suma 0,25 s de recarga; la esquiva perfecta la borra), así la esquiva buena sigue pagando y el spam no. Se decide después de que Alex lo juegue: el paso también es lo que se siente bien | — | pieza de nivel 1 que castigue la esquiva (llega más tarde) |

## 2. Mundo y tono

El Tablero es un mundo hundido de salas sueltas que flotan en la oscuridad, cada una una maqueta iluminada. Lo juega
desde siempre el **Contrincante**: nunca se lo ve entero (una mano, una capucha, una voz que anota). Sus piezas son
muertos, bestias y autómatas. Cuatro piezas se le rebelaron: las clases.

Actos (cada uno con una paleta de las referencias del usuario): **Criptas** (antorchas azules), **Pantano** (musgo verde
ácido), **Sanatorio** (cian con charcos rojos), **Ciudad quemada** (negro y amarillo). Final: la mesa del Contrincante.

## 3. Las clases

Cada clase es un verbo central, un recurso propio y una interfaz con truco. Joystick fijo + hasta 4 botones.

### 3.1 El Alfil — RESPONDER (F1)

Pega poco y mal si ataca primero; su daño de verdad sale de contestar.

| Botón | Qué hace |
| --- | --- |
| GOLPE | Combo de 3 (el tercero más pesado), con imán suave hacia la pieza más cercana en la dirección del joystick. Golpear al aire con piezas cerca baja la Calma |
| GUARDIA | Mantener. En los primeros `PARRY_PERFECT` s es **parry perfecto** (360°): contraataque automático e invulnerable (`COUNTER_DMG`, `COUNTER_POST`) y los proyectiles vuelven. Después, guardia frontal que deja pasar `BLOCK_CHIP` del daño. Lo ROJO no se para. Soltarla sin haber parado nada deja `PARRY_LAG` sin poder volver a guardia (contra el machaque) |
| PASO | Esquiva corta (`DODGE_D` en `DODGE_T`), invulnerable `DODGE_INV`, atraviesa piezas. Si un ataque la habría alcanzado en los primeros `DODGE_PERFECT` s: **esquiva perfecta** (cámara lenta y Calma) |
| DERRIBO | Solo aparece con una pieza **rota** (postura en cero) a `TAKE_RANGE`: ejecución invulnerable. Con **derribos libres** (Calma llena) funciona sobre cualquier pieza: las chicas mueren y las pesadas quedan rotas |

**Calma** (0–1): sube con parry perfecto, esquiva perfecta y derribo; baja al recibir daño y al golpear al aire. Llena,
da `FREE_TAKES` derribos libres: la cadena de contras de las películas.

Bucle buscado: **leer → parar → romper → derribar.**

### 3.2 El Caballo — EMBESTIR (F2)

Sin esquiva. SALTO solo cae sobre una pieza (pasa por encima de las demás). ZARPAZO (combo rápido), DESGARRO (agarra y
lanza contra el resto), FRENESÍ (ulti). **Hambre**: la vida se consume sola y cada golpe la devuelve. La interfaz marca
las presas en el borde y el SALTO late cuando hay una a tiro.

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
| Sabueso | 2 | **huir en círculos**: corre más que vos y embiste (BLANCO, 4 m) | parar la embestida o esquivarla de costado |
| Morterista | 3 | **quedarse quieto**: tira círculos ROJOS donde estás parado; sus morteros también lastiman a las piezas | moverse (PASO), usarlo de cebo |
| Brote | 1 (+2 de interés) | **ignorar enemigos**: si no lo matás en `BLOOM_T` s florece en una Flor (golpe ROJO en área) | priorizarlo |
| Caparazón | 3 | **dejar pasar ventanas**: blindado (×0,15) salvo `OPEN_T` s después de atacar; si en la apertura no le hacés daño, se endurece | parar su golpe (abre más tiempo) y castigar |
| Tirador | 2 | **correr en línea recta**: apunta a donde vas a estar (BLANCO) | cambiar de dirección o parar el tiro (vuelve) |

### 4.2 Nivel 1: contra la comodidad (F3)

Brasero (pisos en llamas: quita espacio, no vida), Escudero (guardia frontal: flanquear), Tambor (potencia a todos y se
esconde detrás de la masa: cruzar la pelea), y el primer agarre MORADO.

### 4.3 Nivel 2: contra tu clase (F2–F4)

| Clase | Contras |
| --- | --- |
| Alfil | Verdugo (golpes ROJOS), Enjambre (cien golpecitos: el parry rinde poco), Fintero (amaga: castiga la guardia ansiosa) |
| Caballo | Erizo (pegarle de frente lastima), Fuego Fatuo (se teletransporta al saltarlo), Ancla (campo que cancela saltos) |
| Peón | Farolero (lleva luz), Perro de rastro (ignora señuelos), Centinela (espalda blindada) |
| Torre | Arponero (te saca de tu lugar), Rodeadores (atacan por la espalda), Ácido (corroe el escudo) |

Aparecen para todas las clases; el Contrincante las pondera según quién sos y cómo jugás.

### 4.4 Matriz verbo × contra (Alfil)

| Verbo | Lo que resuelve | Su costo | Lo que lo niega |
| --- | --- | --- | --- |
| GOLPE | rematar, castigar ventanas | Calma al aire, daño bajo | Caparazón cerrado, (Erizo) |
| GUARDIA | todo lo BLANCO, proyectiles | `PARRY_LAG`, no sirve contra ROJO | Morterista, Flor, (Verdugo, Fintero, Enjambre) |
| PASO | lo ROJO, reposicionarse | recarga, no hace daño | Sabueso (te alcanza), Tirador (te lee) |
| DERRIBO | rematar lo roto, cadenas | necesita postura en cero o Calma llena | piezas que no se rompen fácil (élites) |

### 4.5 Curva de introducción (Kishōtenketsu)

Por pieza: **aparece sola** con aviso claro → **se combina** con una conocida → **se tuerce** (más rápida, de a varias,
en el rol contrario, con afijo) → **examen** del jefe del acto. En F1, las salas sucesivas abren las piezas de a poco:
sala 1 Peón, Brote y Sabueso; sala 2 + Caparazón y Tirador; sala 3 + Morterista y todas las jugadas.

## 5. El Contrincante (director de encuentros)

- **Reserva** `BANK × BANK_G^n` y **mesa** `TABLE + TABLE_G·n` en la sala n. Abre con una jugada que llena la mesa.
- Cuando el material en mesa (piezas vivas + las que están por aparecer) baja de `REFILL_AT` × mesa, y pasaron
  `REFILL_GAP` s desde la última jugada, repone hasta llenarla. Nunca espera a cero.
- **Jugadas** (`JUGADAS` en `director.ts`): Avanzada, Jauría, Pareja, Semillero, Batería, Pinza (por los flancos),
  Parapeto, Yunque, Muralla, Asedio. Peso: cubrir arquetipos que no están en la mesa, no repetir la última, ajustarse a
  lo que cabe y el contra de la lectura (×3).
- **Cruces en el piso**: avisan `MARK_T` s antes dónde cae cada pieza; nunca a menos de `SPAWN_MIN` m del héroe ni
  cerca de su espalda.
- **Ritmo** = material eliminado por segundo en los últimos 20 s. Por encima de `PACE` × 1,25 el Contrincante repone
  antes (umbral × 1,25) y **fía** cuando se le acaba la reserva.
- La vida de las piezas crece `HP_G^n` y su daño un 4 % por sala.

### 5.1 La partida anotada

Notación de ajedrez: las jugadas del Contrincante numeradas (`7. Pinza (5)`), las tuyas con su anotación:
`!` parry perfecto, esquiva perfecta, derribo, reflejo, castigo en ventana; `!!` cadena de derribos, reflejo que mata,
mortero que mata a una pieza, captura, promoción; `?` golpe BLANCO recibido (se podía parar), mortero recibido, tiro
recibido; `??` parar algo ROJO, dejar florecer un Brote, dejar endurecer un Caparazón.

**Lectura** (`reading` en `director.ts`), con lo acumulado en la run: más del 65 % del daño con GOLPE → Caparazón; más
del 60 % con la guardia → Morterista; quieto más del 35 % del tiempo → Morterista; huyendo más del 20 % → Sabueso; en
recta más del 30 % → Tirador; 2 ventanas perdidas → Caparazón; un Brote florecido → Brote. Cuando cambia, se anota
(«Lectura: abusás del GOLPE → Caparazón») y sale un aviso.

## 6. La remontada (blunders)

Inspiración: en Deadlock la urna, el jefe intermedio, los campamentos difíciles y las emboscadas ofrecen al que va
perdiendo una forma de volver, pero cuestan coordinación, riesgo y un cambio de plan. Acá: **la oportunidad aparece más
fácil, pero hay que ir a buscarla, cuesta más que pelear normal y paga en proporción.**

### 6.1 La evaluación

Cada ¼ s: `6·(vida − 0,6) + 2,5·(0,6 − mesa llena) + 1,5·ritmo relativo − 4·(daño de los últimos 10 s) + 0,6·Calma +
0,4·derribos libres`, suavizada y en ±9,9. Se muestra como la barra de los motores de ajedrez.

### 6.2 El Contrincante se confía

Si la evaluación está por debajo de `BEHIND_E` durante `BEHIND_T` s y pasaron `BLUNDER_CD` s desde el último, cada
jugada nueva (o cada 4 s) tira la suerte: probabilidad `BLUNDER_P + 0,1·(desventaja)`, tope 0,85. Si sale, **BLUNDER??**
y una de dos oportunidades (la desventaja también agranda la escolta: más esfuerzo, más premio):

- **Pieza colgada** (la emboscada): aparece lejos una pieza con corona que **huye** y se escapa a los `HANG_T` s,
  escoltada por 1–4 Peones (y un Caparazón si vas muy mal). Hay que cruzar la pelea para alcanzarla. Capturarla cura
  `REWARD_HEAL + REWARD_K·desventaja` (tope 50 %), media Calma y oro.
- **La Corona** (la urna): cae una corona en un extremo y se marca la casilla de promoción del otro lado. Llevarla te
  deja sin GOLPE ni DERRIBO y al 80 % de velocidad (guardia y paso sí); si te pegan se te cae. Tiene `CROWN_T` s.
  **¡PROMOCIÓN!**: cura más que la pieza colgada, el Contrincante pierde el 35 % de la reserva que le queda (sala más
  corta) y una onda rompe la postura de todas las piezas a 7 m (cadena de derribos servida).

Escaparse o perder la corona se anota con `?`. No hay ninguna ayuda que llegue sola.

### 6.3 A nivel de run (F3)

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

## 8. Tuercas y gambitos

- **Tuercas**: +vida, +velocidad, resistencia a un tipo de daño (CORTE, IMPACTO, FUEGO, SOMBRA), +daño de un tipo.
- **Gambitos** (side-grades): Alfil *Voto de silencio* (parry ×2, sin GOLPE), Caballo *Sin correa* (SALTO sin recarga,
  Hambre ×2), Peón *Mil caras* (señuelos que explotan, sin intercambio), Torre *Campana* (escudo de 360°, quieta
  mientras lo sostiene), *Préstamo* (un verbo de otra clase con un costo para la tuya).

## 9. La run (F3)

4 actos de 5–6 salas + élite + jefe; puertas que muestran su premio (Tuerca, Gambito, oro, Apuesta, Contrajuego). Cada
jefe toma examen de su acto. Final: la mesa del Contrincante, que juega con tu verbo favorito.

## 10. Técnica

- `games/blunder/`, TypeScript con sintaxis borrable, Three.js. `src/sim/` es pura (Node la corre sin compilar):
  `step(s, c, input)` a 60 Hz, estado plano que va y viene por JSON, azar con semilla en el estado, eventos `{ k, … }`.
  La sim trabaja en el plano (x, y) en metros; el render pone y como z de Three.
- El joystick llega a la sim ya girado al mundo (la sim no sabe de la cámara).
- Render de F1: `OrthographicCamera` isométrica (azimut 45°, elevación `CAM_ELEV`), primitivas grises, avisos en el piso,
  barras y números en un lienzo 2D encima. El pipeline de píxel de GRISÚ entra en F5.
- `tools/simrun.mjs`: bots por política (`full`, `golpe`, `guardia`, `paso`) por varias semillas y salas.

## 11. Pruebas y métricas (plan de playtest)

Por sala: tiempo, daño recibido, reparto de daño por verbo, `!`/`?`, muertes, blunders ofrecidos y cobrados.

**Regla del bot de un botón**: ningún bot de un solo verbo debe limpiar de forma confiable la sala 3 en adelante. Trigger:
si `golpe`, `guardia` o `paso` limpian la sala 3 en más del 30 % de las semillas, ese verbo es dominante → pieza nueva o
costo nuevo (volver a §4.4) y se anota como decisión.

**Techo de habilidad**: el bot `full` (timing perfecto) debería limpiar las salas 1–5 recibiendo menos del 40 % de la
vida por sala; si recibe menos del 10 %, faltan preguntas simultáneas.

Triggers de remontada: si los blunders se cobran más del 70 % de las veces, son gratis (subir escolta o bajar `HANG_T`);
menos del 20 %, son imposibles.

## 12. Plan y estado

| Fase | Contenido | Estado |
| --- | --- | --- |
| F0 | Este documento | hecho |
| F1 | Prueba en gris: una sala (con salas sucesivas para el escalado), El Alfil, las 6 piezas de nivel 0, el Contrincante (reserva, mesa, jugadas, fiado, lectura), la partida anotada configurable, la evaluación, los blunders (pieza colgada y corona), el análisis al morir, táctil + teclado + mando, bots y simrun | jugable, sin calibrar (falta que Alex la juegue; DD-18 abierta) |
| F2 | El Caballo (el opuesto) y sus contras: probar que el mismo Contrincante sirve a los dos | — |
| F3 | La run: puertas, Tuercas, Gambitos, nivel 1, un jefe, contrajuego y enroque | — |
| F4 | El Peón (con luz real) y La Torre | — |
| F5 | Arte 3D pixelado (pipeline de GRISÚ), sonido, portada | — |
