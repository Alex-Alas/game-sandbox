# Pendientes de DRAWN APART

Lo que salió de las pruebas con gente y lo que se pidió después. `[x]` hecho y probado · `[~]` a medias · `[ ]` falta.

## De las pruebas

- [x] **Enemigos que no se tiran solos.** Miran dónde caen, saltan de piso en piso hacia quien juega; uno de cada tantos calcula mal. Los de cerca que quedan a otra altura bajan a los 3,5 s: antes podían trabar la sala.
- [x] **Textos claros e impersonales.** Mejoras reescritas («+30 % de daño a…»); menús, historia y reinos sin «vos». El tutorial habla de «tú». Lo cuida `tests/voz.test.mjs`.
- [x] **Final del tutorial sin corte.** Un laboratorio para probar enemigos, personajes, mejoras y útiles, con botón para terminar cuando se quiera.
- [x] El laboratorio se abre también desde el museo, por un portal. Se suelta de memoria lo que ya no se usa.
- [x] **Personajes:** una oración clara, descripción de cada arma y habilidad, y estilo de juego sugerido.
- [x] **Selección como cómic:** cae sobre la mesa, el personaje en la portada, y se abre en viñetas animadas. Lugar para videos grabados. Cerrado deja ver el fondo, los ya vistos quedan apilados y abierto tiene dos páginas iguales.
- [x] Guion para grabar esos videos: `arte/GUION.md`. Falta grabarlos (Alex).
- [x] **Homenaje a byRoxter** en el museo: interactivo y escondido detrás de movimiento avanzado.
- [x] **Mejoras con pausa:** se revelan de a una (hasta 1 s cada una) con su rareza; un clic salta la animación y no elige hasta 0,5 s después.
- [x] **Flecha a la salida** al terminar la sala, más insistente cuando queda poco tiempo. Al pasar se cobra tiempo (chiste del juego de mesa).
- [x] No confundir la salida con el portal de atrás.
- [x] **El enlace se llama drawn-apart**; el viejo redirige.
- [x] **Tutorial del tiempo:** una sección con reloj: es la vida, cómo se gana, cómo se pierde, mejoras, objetos y tope.
- [x] En el tutorial la plataforma tapaba la señal de la puerta y la flecha de salida no aparecía nunca; ahora se ven las dos. Un paso nuevo explica cómo se ganan las mejoras.
- [x] Tutorial de los reinos: cada uno cambia reglas y presta un útil.
- [x] Tutorial de pisotón, dropkick, rieles, plataformas de salto, ir por afuera y combinar movimiento.
- [x] Tutorial corto de cada personaje.
- [x] **Manual** de técnicas avanzadas con animaciones y para qué sirven.

- [x] **Tapas de verdad** para los cinco cómics: escena propia, villano, logo tapado por la figura, globo, estallido y código de barras.
- [x] **Cartas de mejora por capas:** icono, nombre, cifra y papel se mueven distinto según el cursor.
- [x] **Escopeta:** más recarga (0,62 → 0,8 s), el clic a destiempo no queda guardado (cola de 0,15 s), más golpe, y se ve cuándo recarga.

## Jefes por etapas

- [x] Cinco salas: horda y etapa 1 → subida → etapa 2 → subida → etapa 3.
- [x] Cuatro subidas distintas (andamio, azoteas, islas en espiral, chimenea con tiro), con horda, relojes y el jefe tirando cosas.
- [x] Cebos y amagues: farmear parry tiene riesgo.
- [x] Castigos que no son daño: mancha, controles al revés, bajo llave, pies de plomo, hipo, pasmo.
- [x] Cuatro enemigos nuevos que los usan: SMEAR CAMPAIGN, MIXED SIGNALS, DEAD BOLT y FAKE NEWS.
- [x] La tinta sube en la pelea final. Apagada en cooperativo y en OMEN.
- [x] Más herramientas para quien juega durante la pelea: cada escape da una mejora y tiempo, hay relojes en las subidas y la tercera etapa empieza con el definitivo cargado.
- [x] Panel de novedades con todo esto.

## Movimiento

- [x] **Barras y bordes más generosos:** se agarran de más lejos y más de costado, se alcanza un canto a 1,8 m de los pies (antes 1,55), y subirlo no quita velocidad ni el salto.
- [x] **Pisotón + dropkick:** la velocidad que se traía hacia abajo pasa a la dirección en que manda la dropkick (enemigo, piso, pared o disparo).

## Definitivos

- [x] Los cinco en tercera persona, con preparación, franjas negras, cuadros de impacto y golpe detenido.
- [x] FIREBRAND sale volando detrás de sus cohetes, dobla con la mira y rebota al chocar.
- [x] WICKED marca en el piso hasta dónde llega, antes y durante. Su alcance pasó de 42 a 32 m para que el borde se vea.
- [x] De a dos, un cuadro de cómic avisa el definitivo de la otra persona y el juego no se detiene.
- [x] De a dos, los marcados quedan casi quietos y nadie más los lastima hasta que pega el definitivo.
- [x] LOOMINARY sin burbuja negra ni hilos de colores: abanico de agujas, toma desde arriba y el puño.
- [ ] Que Alex los juegue con placa de video y diga si alguna escena cansa al repetirse (duran entre 3,5 y 5 s).

## Después

- [ ] Que una persona juegue los jefes por etapas y diga si la corrida quedó larga (pasó de unos 41 a unos 54 pasos).
- [x] SIN FIN con los jefes en cinco salas, los ocho antes de repetir. Falta que alguien lo juegue y diga si aprieta bien.
- [x] BORRADOR lleva un sello de «experimental».
- [x] De a dos, cuerpo con articulaciones: corre, salta, patea, se cuelga, recarga, saluda y se aburre, distinto en cada personaje.
- [ ] Preguntarle a byRoxter si le gusta el homenaje (la figura es original, no usa su imagen).
- [ ] Co-op para hasta 4 personas: conexión, sala de espera, dificultad y salas según cuántos sean.
- [ ] Recompilar la app de escritorio y la demo.
- [ ] Portada y capturas para itch.io.

## Dificultad, jefes y mejoras

Metas en MOTÍN (la tercera) para alguien con experiencia: pasa el primer jefe el 75 % de las veces, el segundo el 50 %, el tercero el 25 % y HARDLINE entre el 10 y el 15 %. REVUELTA tiene que ser mucho más difícil.

- [x] **HARDLINE más difícil:** era la pelea más corta del juego.
- [x] **Jefes en una sola sala gigante** con varios niveles muy altos que se abren a medida que avanza la pelea, en vez de una sala detrás de otra.
- [x] **Mejoras menos frecuentes**, y menos todavía cuanto mayor la dificultad.
- [x] **Otro sistema de mejoras**, necesario para las dificultades altas.
- [x] **SIN FIN con renacimiento:** volver a empezar sin mejoras a cambio de atributos del personaje.
- [x] **Tres mejoras nuevas o más por personaje**, que armen sinergias con su equipo inicial.
- [x] Panel de novedades al día y un historial de actualizaciones.
- [x] El cómic cae desde arriba sobre la mesa, golpea y la pila muestra tres como mucho.
- [~] **La segunda mitad de la partida se trababa** aun con los gráficos al mínimo y una RTX. Se soltó lo que se acumulaba sala tras sala y se dibuja menos. Falta que Alex lo juegue y confirme los fps, y qué placa usa su navegador (`chrome://gpu`).

## Mejoras, la tragamonedas

- [x] Sin confeti redondo: luces, rayos, astillas y cuadros de impacto (referencias: Megabonk, CloverPit, Vampire Survivors, Balatro). Palanca dibujada en serio.
- [x] Más liviana: las luces van en tres lienzos (`src/ui/luces.ts`), las cartas ya no se clonan al elegir y el juego no baja la resolución por lo que tarde el menú.
- [ ] **Traba al elegir desde la segunda oferta:** sin placa de video quedan pausas de 300 a 500 ms en el «commit» del navegador durante 1 a 2 s. Pasa igual con cartas comunes, y ya pasaba antes. Falta saber la causa y si en una placa de verdad se nota. Para medirlo: dos ofertas seguidas y una traza de Chrome al elegir.
- [ ] Escuchar la mezcla con la música encima y grabar otro video con sonido.

## En grupo

- [x] De dos a cuatro, con el laboratorio como sala de espera, reloj propio, levantar a quien cae y una mejora al azar sin pausa.
- [ ] Jugarlo entre máquinas distintas y con redes distintas: acá se probó con cuatro navegadores en una sola. No hay servidor de paso (TURN), así que algunas redes no dejan conectar.
- [ ] Ajustar jugando: vida de enemigos y jefes por persona (`N.duo.vida`, `jefe`, `gente`), y si una sola mejora al azar alcanza en MOTÍN y REVUELTA.
