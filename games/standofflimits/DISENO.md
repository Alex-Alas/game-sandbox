# STAND-OFF-LIMITS: diseño

> En el Territorio de la Exageración, lo que se dice con suficiente descaro se vuelve cierto.

El inventario completo vive en `src/datos.js` y es la única fuente: lo leen la simulación, las pruebas y el libro. Aquí van las reglas y las decisiones.

## Una partida

1. **Capítulo.** Don Nadie elige lugar y forma de ganar (12). Dura entre 10 y 60 segundos.
2. **Interrupción.** A veces grita una palabra (16). De 3 a 6 segundos, misma arena, mismos botones. Quien cumple se cura 25 y recarga. Nadie muere mientras habla.
3. **Pretexto.** El bando que pierde elige una de tres cartas (48). El que gana no recibe nada, salvo que alguien haya cobrado su cartel de «Se busca»: a esa persona le toca una carta extra.
4. **Rumor.** Desde el cuarto capítulo, a veces una regla del mundo cambia (10).
5. **La Mera Verdad.** Pasado el 70 % del tiempo, el color se borra desde las orillas y quema.
6. **Cinco capítulos ganados** y tu versión queda impresa.

## La regla que evita el Frankenstein

**Un pretexto no sabe en qué modo está. Un modo no sabe qué pretexto traés.**

- Un pretexto solo cambia números de los cuatro verbos o del cuerpo (`suma` y `mult` sobre `BASE`).
- Un objetivo es un cuerpo del mundo: recibe tiros, jalones y gritos como una persona.
- Una interrupción solo mira cuerpos y sucesos.
- La historia explica la regla: es excusa, versión, narrador que se mete o rumor. Si algo no cabe en una de esas cuatro, no entra.

## Decisiones

| # | Tema | Quedó | Por qué |
|---|---|---|---|
| DD-00 | Nombre | STAND-OFF-LIMITS, elegido por Alex (2026-12-29); antes se llamó Puro Cuento | *Standoff* y *off limits* comparten el OFF: duelo sin límites. Libre en Steam ese día |
| DD-01 | Cámara | Tercera persona | El chiste es verte a vos convertido en un disparate. Cuatro distancias; «desde arriba» apunta casi sola |
| DD-12 | Entrada | Un pueblo jugable, no un menú | Se aprende y se tontea desde el primer minuto; cada puerta es una función |
| DD-13 | Primera vez | Calibrar, cuatro verbos y perder a propósito | La única regla rara es que perder da algo: hay que sentirla. No se cuenta qué más hay |
| DD-14 | Mesas | Hasta 4: 1 contra 1 (solo con 1 o 2 personas), 2 contra 2 o todos contra todos de 4; los bots completan. Nunca 3 | Alex: enfocarse en mesas chicas. Medido: todos contra todos con 3, quien nace solo en su lado gana casi siempre |
| DD-15 | Dibujo | Una malla por lugar, luz por vértice, sin texturas ni postproceso | Teléfonos y gráficos integrados primero. Lujo suma sombras; lo demás vendrá encima, no en lugar de esto |
| DD-16 | Duelo y mina | Dos caídas de tres, las cuenta el anfitrión | La simulación sigue siendo de una caída: la medición no cambia |
| DD-17 | Notas | Se clavan donde se te ocurren, con el contexto pegado | Una nota sin saber dónde ni con qué no sirve para arreglar nada |
| DD-18 | Dibujo | Cartel entintado: contorno, achurado en la sombra, sol horneado y lugares llenos de utilería | La primera versión se veía a medio hacer; hornear lo fijo deja el gasto donde se nota |
| DD-19 | Cámara | La pone el modo, igual para todos; primera persona en el duelo y el escondite | Elegir cámara en partida daba ventaja |
| DD-20 | Interfaz | Papel, madera y brochazos; cada pretexto es un naipe de lotería con su escena | Referencias del tablero de Alex; los iconos planos no pertenecían a este mundo |
| DD-21 | Identidad | Píxel pintado sobre bloques de pocas caras, sin contorno, en personajes, ropa y mundo | Alex lo marcó en su tablero después de rechazar plastilina, gouache, Blender con cara pintada y low poly facetado. Rojo: expresiones; amarillo: detalle y textura; azul: malla de pocos polígonos |
| DD-23 | Personajes | Tres cabezas de alto, una malla con huesos y doce gestos; Lalo Patraña entra como octavo cuentero | Proporción pedida por Alex. Una malla por personaje deja el pueblo en un tercio de los triángulos de antes |
| DD-25 | Fantasía | Runas, cristales, lunas y conjuros, en serio y en las orillas | Alex casi no veía lo místico y no quiere más humor absurdo |
| DD-26 | Armas y magia | En espera | Alex está definiendo un sistema de hechizos que reemplazan verbos; las armas saldrán de ahí |
| DD-24 | «Se busca» | Quien pierde queda con un cartel contra el rival que más lo tumbó; cobrarlo da una carta extra, nunca páginas; la deuda crece si vuelve a perder | Rivalidad dentro del grupo, como objetivo secundario (pedido de Alex). Medido con 240 cuentos de bots (`tools/carteles.mjs`): gana quien más cobró 52 % en bandos (al azar 50) y 18 % en todos contra todos (al azar 25) |
| DD-22 | Ropero | 74 prendas en siete partes, solo apariencia; la mayoría abiertas y unas pocas se ganan | La ropa no puede dar ventaja ni esconder a nadie; los premios celebran ganar sin castigar a quien llega |
| DD-27 | Texturas | Un dibujo por material, en el mundo y en la interfaz | El píxel al azar no se parecía a nada; pedido de Alex |
| DD-02 | Botones | Cuatro verbos para todo | Aprender una vez, jugar doce |
| DD-03 | Personajes | Sin ventajas | El poder sale de los pretextos; así cada quien elige por gusto |
| DD-04 | Tira y afloja, carreta | Todo golpe al objetivo cuenta para tu bando | Medido: dispararle al rival te hacía perder el nudo |
| DD-05 | Nudo | Pesa más cerca de ganar y el ronquido lo devuelve al centro | Medido: cualquier ventaja chica ganaba siempre |
| DD-06 | Sombrero | Quien lo lleva no se cura y es más fácil de pegar | Medido: aguantar era ganar |
| DD-07 | Fantasma (*Todavía No Me Muero*) | Pelea, pero no carga ni puntúa | Medido: ganaba 93 % en la cima |
| DD-08 | Eco | Una bala hace eco una vez y se niega tres como mucho | Medido: dos ecos llenaban la memoria |
| DD-09 | ¡QUIETOS! | Cuenta lo que hacés, no lo que te empujan | Medido: en la mina era imposible |
| DD-11 | *Mano Larga* | A la misma persona, un robo cada 3 s | Medido: con *Soga Impaciente* ganaba el 100 % en la cima |
| DD-10 | Con Permiso, Billar | También funcionan contra cuerpos | Medido: sin paredes no hacían nada |

## Se consideró y quedó fuera

Carreras (sobran tres verbos), pintar territorio (los pretextos de un solo blanco no aportan), estampida de vacas (demasiados cuerpos para el teléfono; quedó la gallina como interrupción), jefe cooperativo (rompe «el que pierde mejora»; La Mera Verdad ocupa ese papel).

## Cómo se valida

**1. Integración medida** (`tools/integra.mjs`): bots, 2 contra 2, con lados y papeles cambiados. Una persona trae la carta y las otras tres nada. Una celda pasa si la partida termina sana, la carta trabaja al menos 0,5 veces por partida y su bando gana entre 40 y 88 %. Hay 160 partidas por pretexto y lugar. Las interrupciones pasan si se pueden cumplir en ese lugar; los rumores, si no rompen el ritmo.

**2. Cobertura de mundo** (`src/cobertura.js`): cada elemento necesita verbo, historia, imagen, sonido, lugar, respuesta y combo, según su tipo, con referencias que existan y textos que no se repitan.

Las pruebas exigen 95 % global y 90 % por elemento y por modo. Los resultados al día están en `src/integracion.js` y en la página «¿Es cierto?» del libro.

**Lo que esto no prueba.** Que sea divertido, que se entienda ni que se sienta bien en las manos. Los bots no se confunden ni se ríen. La cobertura de mundo revisa que las piezas existan y se conecten, no que estén bien escritas. Eso pide una noche con gente.

## Qué sigue

1. **Noche con gente.** Lo que ningún bot dice: si da risa, si se entiende y qué pretexto nadie elige. Las notas del correo son la entrada.
2. **Teléfonos de verdad.** Pulgares, calor y batería en uno barato; ajustar qué elige «Que elija solo».
3. **Edición de lujo.** Reflejos, luz de faroles sobre las cosas y agua, como nivel aparte.
