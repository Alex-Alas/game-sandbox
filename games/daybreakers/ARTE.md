# DRAWN APART — guía de arte y de tono

Versión alternativa de ASCENSO (`games/ascenso`, que queda intacto). El mismo esqueleto con otra cara: historieta punk, imprenta clandestina y reinos en colores fuertes.

## La idea

El mundo era un solo dibujo que hacían todos. HARDLINE, una pluma con corona, se tomó la tinta y trazó La Línea: lo partió en reinos, con un tirano y **un solo estilo legal** en cada uno. Cinco dibujados a mano se meten en el palacio a rayarlo todo. BACKTALK, una radio pirata, les mantiene abiertas las rasgaduras mientras le aguante la señal.

- **El reloj es la señal de BACKTALK:** una onda de radio que enmudece desde las puntas. En el cielo cuelga el escudo de HARDLINE, dibujado como se dibuja en ese reino, y la equis rosa que lo tacha se va borrando a la par. Pelear y moverse bien devuelven señal; con poca, aparecen las miras de los censores.
- **La subida:** EMBERHOLD (brasa, Hiltborn) → WINDWARD (viento, Vaneglory) → UNDERTOLL (agua, Belladonna) → DEADLINE (filo y tinta, Sundered) → HARDLINE.
- **Ganar es tachar el escudo.** Lo cuenta el mundo: sellos, estandartes, moldes y jaulas llevan la pluma con corona, y a buena parte ya le pasaron la equis.

## Reglas (cada una se revisa en una captura)

1. **Criaturas de cuento, reconocibles al toque.** Duendes, esqueletos, trolls, hechiceros: cabeza, brazos, arma y pose claros. La cara es la de la criatura clásica (cuencas, ojos encendidos, colmillos), nunca una expresión de caricatura. Si algo se siente «casi familiar», se rehace.
2. **Cada guardia fue dibujado para una sola cosa.** El giro de cada uno sale de su orden: el que corta, el que cobra el paso, el que no puede soltar el puesto. Las quince de siempre están en `bestiario.ts`, `bestias.ts` y `difuntos.ts`; las reliquias que había antes se ven con `?elenco=viejo`. Los jefes siguen siendo objetos con alma.
3. **Silueta primero.** En negro y a 48 px se sabe quién es y qué está por hacer. Pocas formas y gordas, de 5 a 8 lados.
4. **Textura en cuadros, imagen nítida.** 16 cuadros por metro en el mundo, vecino más cercano. Las criaturas nuevas llevan la piel pintada cuadro por cuadro (`src/render/pintor.ts`): rampas de 5 o 6 tonos con sombra violeta, y cada venda, costilla o ruedo puesto a mano. Nunca se baja la resolución ni se cambia el formato de la pantalla.
5. **La luz cuenta cosas:** el alma lleva el color de la región; el punto débil arde en oro; lo que va a pegar se pone al rojo de los pies a la cabeza, cuadro por cuadro.
6. **Un color dueño por región** en niebla y cielo: ciruela y brasa, azul celeste, turquesa, violeta. Lo lejano se tiñe de ese color; los jefes se tiñen mucho menos para leerse desde la otra punta.
7. **Los materiales tienen su color.** Cera crema, paño rojo, madera cálida, libros de colores. Solo la losa toma el tono de la región.
8. **Motivos propios:** la pluma con corona (`escudo`, del régimen), la equis chorreada (`equis`, de la resistencia), la lata, el pin y la radio. Nada de soles, lunas ni eclipses: eso era del juego anterior. Nada de ojos, cuernos ni pentagramas.
9. **Contorno:** crema en criaturas (`P.canto`), tinta en los cinco (`P.tinta`, nunca negro puro), más grueso en jefes.
10. **Las criaturas se mueven a 15 cuadros por segundo;** la cámara y los efectos, a todos. Todo apoya con su sombra de contacto.
11. **Destellos medidos y sin carteles que digan qué hacer.** El único blanco a pantalla completa es el velo de un golpe fuerte: translúcido, nunca más de dos por segundo, y se apaga con «Destellos» o movimiento reducido. Durante la partida solo hay nombres propios y números.

## Nombres

Los nombres propios van en inglés y **solos, sin determinante en ningún idioma**: «Gatekeeper», nunca «el Gatekeeper» ni «The Gatekeeper», tampoco dentro de una frase. Descripciones y mejoras, en español. **Todo lo que se elige en un menú va en español**: secciones, modos, dificultades, opciones y botones; el inglés queda para los nombres propios del mundo (personajes, criaturas, salas, regiones, jefes, juramentos). Juegos de palabras solo cuando salen naturales.

| Qué | Interno → nombre |
|---|---|
| Regiones | fragua EMBERHOLD · viento WINDWARD · temple UNDERTOLL · filo DEADLINE |
| Los cinco | cazador EDGEWISE · artillera FIREBRAND · pendulo CLOCKWISE · hilandera LOOMINARY · veladora WICKED |
| Criaturas | enjambre SHEARLING · tirador HOCUS FOCUS · guardian GATEKEEPER · vigia BLIND SPOT · plomada DEAD LEVEL · zarza THORNADO · arpia HARPOON · mortero TROLL TOLL · anguila EEL OMEN · rondana RAILBITER · muela BULL RUSH · devana HIGHSTRUNG · desvelado STANDSTILL · coro UNSUNG · nodriza CRADLEGRAVE |
| Jefes | fraguador HILTBORN · veleta VANEGLORY · campana BELLADONNA · astro SUNDERED · tipografa TYPECAST · aerostato HOT AIR · ancla ANCHORMAN · juez OVERRULED · nucleo PACEMAKERS · dia HARDLINE |

Mandan `src/historia.ts` (historia y nombres) y `src/sim/jefes.ts`.

## Dónde está cada cosa

| Archivo | Qué tiene |
|---|---|
| `src/render/oficio.ts` | Paleta de criaturas y ayudantes de tallado (`t`, `oc`, `gema`, `musgo`…) |
| `src/render/bestiario.ts`, `bestias.ts`, `difuntos.ts` | Las quince criaturas: `partes`, `pares`, `cuelga`, `piel`, `mueve` |
| `src/render/pellejos.ts`, `pintor.ts` | Rampas de color, telas, costillas, miembros y el pintor de la piel |
| `src/render/criaturas.ts`, `reliquias.ts`, `nocturnas.ts`, `colosos.ts` | Jefes, objetos y el elenco viejo |
| `src/render/ministros.ts` | Los cuatro jefes del gabinete |
| `src/render/bromistas.ts` | Los cuatro que estorban: calamar, semáforo, candado y esgrimista de diario |
| `src/render/homenaje.ts` | El muñeco con monitor del museo |
| `src/render/vestuario.ts` | Los cinco de cuerpo entero: qué se ponen y cómo se pinta cada prenda (Cuaderno, afiche y partida de a dos) |
| `src/render/maniqui.ts` | Talla las prendas, las pinta con `pintor.ts` y las funde en una malla con una sola piel |
| `src/render/sastre.ts` | Botas, puños y púas que comparten los cinco |
| `src/render/heroes.ts` | Los viste una sola vez, de a ratos, y los guarda |
| `src/render/ajuar.ts`, `piezas.ts`, `decorado.ts` | Muebles, objetos de región y las reglas con las que se reparten |
| `src/render/aire.ts` | Estandartes, polvo y haces de luz |
| `src/render/materiales.ts`, `paleta.ts` | Pintura de castillo, criaturas y vacío; colores por región |
| `arte/` | Vitrinas y hornos de iconos |

Dato de cada pieza: 1 punto débil, 2 lo que daña, 3 siempre encendido, 4 alma.

## Cómo se revisa

Con el servidor de desarrollo abierto:

- `arte/hoja.html?k=guardian,enjambre&yaw=0.4&aviso=1` muestra criaturas; `k=todo` y `k=jefes`, los grupos.
- `arte/hoja.html?revisa=1&k=…` dibuja cada criatura en 13 poses desde 8 lados y deja en `window.informe` lo que esté suelto o los ojos que no se vean de frente. Tiene que dar cero antes de mirar nada más.
- `arte/muebles.html` muestra altares, nichos y murales.
- `__daybreakers.probar('comedor', 'hilandera', true)` abre una sala suelta; `mirar(x, y, z, yaw, pitch)` pone la cámara.

Cada cambio se mira en la vitrina y **dentro del juego**, de cerca y a 20 metros.

**Forma de las salas.** Ninguna es una caja: `src/sim/perfil.ts` corta esquinas y asoma salientes donde no estorban, y las torres (`src/sim/alturas.ts`) se suben desde el fondo y salen por el techo. Las plantas dibujadas a mano (trébol, estrella, caracol, quebrada, medialuna, panal) están en `src/sim/formas.ts`. **Las ventanas se usan:** `src/sim/fuera.ts` cuelga cornisas y corrientes por fuera del muro, de una ventana a otra; cada desvío lo recorre el bot en `tests/fuera.test.mjs`. Afuera tiene que valer la pena: el reloj corre a la mitad, ahí están las cartas de mejora y hay atajos; el riesgo es la caída y el guiverno (`src/sim/intemperie.ts`). Los tambores dorados atajan al que falla. Donde el castillo no deja lugar, la sala se arma sin exterior (sufijo `/i`). **Portada:** todo en rojo, eclipse imponente, nada de nubes redondas ni de bruma sobre el castillo.

**Muros.** Cada pared se compone como una fachada (`vestir` en `src/render/decorado.ts`): vanos simétricos desde el eje, las mismas alturas en toda la sala, una sola clase de nicho. Lo que no entra de un lado no va del otro, y nada se cuelga detrás de una plataforma.

**Lo que se agarra.** Cada región usa barras que ya tenían un motivo para estar ahí (`src/render/barras3d.ts`): percha de herrero, verga de barco, cañería, alabarda; por fuera, brazo de farol, asta, desagüe y lanza. Lo que se repite es el agarre: cuero con cordón cruzado entre dos anillos de latón. Nada segmentado: parece un gusano. Las piezas redondas con centro oscuro van de a una por sala (`sola`): de a dos parecen ojos. Las manos (`src/render/manos.ts`) se clavan a un punto del mundo: al agarrar se mueve la cámara, no la mano.

**Viento.** Hebras claras y una rejilla de latón en el piso: una corriente que empuja tiene que verse antes de pisarla.

Lo que más se nota cuando falla:

- **Manos.** Lo que se agarra pasa por dentro del puño: `agarra` monta la mano sobre el asta y lleva el brazo hasta la muñeca. Los dedos tienen nudillos, largos y curvas distintas; cuatro aros iguales parecen una tuerca.
- **Ojos.** Una luz chica dentro de una cuenca oscura. Si la llena, parecen anteojos.
- **Garras.** Nudillo y uña que se curva (`garfio`), nunca un cono recto.
- **Adornos.** Una argolla sale de las fosas; un collar rodea el cuello. Cada cosa nace de donde nacería de verdad.

## Referencias (qué se toma de cada una)

Megabonk: contorno, texturas en cuadros, color sin miedo. Mario 64 y sus herederos: mundo de juguete y volumen claro. ULTRAKILL: el estilo como espectáculo. Hades: tinta y paleta con giro de tono. Tapas de historieta de superhéroes, de los 90 a hoy: la figura en diagonal que tapa el logo, el villano enorme atrás a pocas tintas, la franja, el recuadro de la esquina, el globo, el estallido y el código de barras. Solo se toman principios: ningún personaje, dibujo ni nombre ajeno.

## Interfaz: cómic-punk

**Un afiche de la resistencia pegado encima del reglamento.** El papel negro y roto es del fanzine; el color entra a los gritos, siempre plano y siempre impreso.

- **Tintas:** rosa `#ff2e88`, amarillo `#ffd51f`, violeta `#5b2bff`, verde tóxico `#37f58a`, celeste `#18d8f0`, sobre negro `#0c0a10` y blanco sucio `#f4efe2`. Dos por pantalla. Amarillo es lo que sigue; rosa, lo elegido; verde, lo que ganás.
- **Paneles:** torcidos (`skewX`), con marco negro grueso, filo claro y sombra dura. Nada redondeado, nada con brillo ni degradé suave: la sombra es trama de puntos.
- **Títulos:** nota de rescate (`recortes.ts`): letras de distintas fuentes, tamaños y papeles. No se cambian por una sola fuente.
- **Estallidos** para los premios y la letra de estilo; **globos** para lo que dice la gente; **sello** torcido para lo que cayó.
- **La falla** (tajadas corridas, planchas fuera de registro, recortes a dos tintas) aparece cuando se mezclan estilos o alguien se rebela, dura menos de un segundo y salta a doce cuadros por segundo. No es decoración: si pasa siempre, no significa nada.
- **El título** es una página de historieta con un panel por reino a dos tintas y la banda recortada adelante, como afiche de concierto (`arte/portada.py`).
- **Personaje:** cada uno espera en su reino (`CASA` en `main.ts`) y al cambiar se rasga la imagen con el borde del portal nuevo.

## Iconos

Son **calcomanías de cómic**: cada material tiene sombra, color propio, luz y metal; la sombra entra con trama de puntos y rayado, el contorno es de pincel, hay un filo cian de rebote y un borde crema cortado a tijera. Blender solo modela. Las formas van en planos y con exageración: zapatones de punta enorme y suela por bloques, calaveras largas de consola vieja (cuencas casi cuadradas, nariz de dos tajos, dientes marcados con cortes de tinta sobre una sola masa, nunca cajitas sueltas). Una pieza que se repite se modela sola, se revisa de frente, de perfil y en tres cuartos, y recién entonces se estampa.

1. `arte/iconos.py` (piezas y objetos) y `arte/mejoras.py` (mejoras) sueltan las mallas, de curvas limpias y cantos vivos: `BLENDER_USER_RESOURCES=<carpeta vacía> uv run --with bpy python arte/iconos.py mallas.json [clave…]`.
2. Con el servidor de desarrollo andando, `node arte/iconos.mjs mallas.json carpeta http://localhost:5173` las entinta con `arte/iconos.ts`. Los colores de cada material están en `TINTAS`.
3. `python arte/agrega.py carpeta [clave,…]` los mete en `src/ui/iconos.webp` y `src/ui/atlas.ts`.

Un icono nuevo se aprueba a 22 px sobre papel y sobre violeta, no en grande.

Los retratos de enemigos salen de `arte/hoja.html?sinfondo=1&retrato=1&col=5&w=3000&h=<600 por fila>&k=…` y entran con `arte/retratos.py`, que los aplana y les hace el mismo recorte (`arte/recorte.py`).
