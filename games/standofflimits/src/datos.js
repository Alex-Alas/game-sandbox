// STAND-OFF-LIMITS: el inventario entero, solo datos. Lo leen la simulación, las pruebas, el libro y los documentos generados.
// Un pretexto no sabe en qué modo está: solo cambia números de los cuatro verbos y del cuerpo (`suma` y `mult` sobre BASE).

export const VERBOS = {
  habladora: { nombre: 'La Habladora', boton: 'Disparar', que: 'Revólver de seis chispas que viajan por el aire. Empuja todo lo que toca.' },
  soga: { nombre: 'La Soga', boton: 'Lazar', que: 'Jala rivales, sombreros, sacos, carretas. Si el blanco pesa más que vos, el jalado sos vos.' },
  mentira: { nombre: '¡MENTIRA!', boton: 'Negar', que: 'Gritarlo a tiempo le devuelve la bala, la bomba o el tomate a quien lo mandó.' },
  botas: { nombre: 'Las Botas', boton: 'Saltar y rodar', que: 'Salto y voltereta. Rodar esquiva todo menos el piso.' },
};

export const BASE = {
  dano: 20, cad: 0.34, balas: 6, recarga: 1.1, nbal: 1, disp: 0.03, vel: 26, tam: 0.22, empuje: 4, ultima: 1,
  persigue: 0, explota: 0, rebota: 0, atraviesa: 0, veneno: 0, hielo: 0, robavida: 0,
  lazoL: 10, lazoF: 13, lazoCd: 3, lazoN: 1, lazoDano: 0, lazoAtonta: 0.25, lazoRoba: 0,
  menT: 0.34, menCd: 3, menN: 1, menCura: 0, menOnda: 0, menR: 0, menCarga: 1, menEscudo: 0,
  mov: 6, salto: 7.6, saltos: 1, rodCd: 1.6, rodDano: 0, rodNube: 0, rodDoble: 0, susto: 0,
  vida: 100, radio: 0.5, regen: 0, escudo: 0, terquedad: 0, espinas: 0, firme: 1, acarreo: 1, fuerza: 1,
  gallina: 0, nopal: 0, rescate: 0, desvia: 0, banda: 0, postumo: 0, chisme: 0,
};

export const FAMILIAS = {
  habladora: { nombre: 'Fue la pistola', verbo: 'habladora', color: '#f0452f', palo: 'bala' },
  botas: { nombre: 'Fueron las botas', verbo: 'botas', color: '#ffb52e', palo: 'espuela' },
  soga: { nombre: 'Fue la soga', verbo: 'soga', color: '#19a7a0', palo: 'nudo' },
  mentira: { nombre: 'Fue calumnia', verbo: 'mentira', color: '#ff3f93', palo: 'boca' },
  pellejo: { nombre: 'Fue la salud', verbo: 'botas', color: '#8a4fd3', palo: 'costilla' },
  compadres: { nombre: 'Fue mi compadre', verbo: 'habladora', color: '#3f7be0', palo: 'pata' },
};

// [id, familia, nombre, pretexto (lo que se dice al perder), efecto, cambios, se ve, suena, contras]
const P = [
  ['olfato', 'habladora', 'Balas con Olfato', 'Es que mis balas no conocen este pueblo.', 'Las chispas doblan hacia el rival más cercano.', { suma: { persigue: 3.8 }, mult: { vel: 0.92, dano: 0.95 } }, 'Balas con nariz que dejan un rastro en zigzag', 'olfateo corto', ['descaro', 'eco', 'herradura']],
  ['trio', 'habladora', 'Tres por el Precio de Una', 'Me vendieron las balas de a una, qué robo.', 'Tres chispas por disparo, en abanico.', { suma: { nbal: 2, disp: 0.1 }, mult: { dano: 0.5 } }, 'Le salen dos cañones más al revólver', 'tres platillos', ['reloj', 'coartada', 'grito']],
  ['obesa', 'habladora', 'Bala Bien Comida', 'Esa bala venía en ayunas.', 'Chispa enorme y lenta que empuja como mula.', { mult: { tam: 2.5, vel: 0.72, dano: 1.2, empuje: 2 } }, 'Una bala redonda con servilleta al cuello', 'tuba', ['descaro', 'chaparro', 'ancla']],
  ['confeti', 'habladora', 'Pólvora de Quinceañera', 'La pólvora era de fiesta.', 'Las chispas revientan en confeti y dañan alrededor.', { suma: { explota: 2.3 }, mult: { dano: 0.85, cad: 1.12 } }, 'Explosión de papel picado', 'piñata que se rompe', ['prisa', 'impuntual', 'coartada']],
  ['billar', 'habladora', 'Rebote de Billar', 'Le apunté a la pared, y la pared se quitó.', 'Rebotan en paredes y en gente: carambola al rival de al lado.', { suma: { rebota: 2 }, mult: { vel: 1.1 } }, 'Bolas de billar numeradas', 'clac de marfil', ['ancla', 'reloj', 'larga']],
  ['permiso', 'habladora', 'Con Permiso', 'Había una casa en medio.', 'Las chispas atraviesan paredes y hasta al primer rival. Tocan la puerta primero.', { suma: { atraviesa: 1 }, mult: { dano: 0.92 } }, 'Una puertita que se abre en cada muro', 'toc toc', ['impuntual', 'doble', 'murcielago']],
  ['nervioso', 'habladora', 'Dedo Nervioso', 'Me tomé el café muy cargado.', 'Dispara al doble de ritmo, pega menos.', { suma: { balas: 5 }, mult: { cad: 0.52, dano: 0.62 } }, 'El revólver tiembla y suda', 'máquina de coser', ['reloj', 'tragon', 'cactus']],
  ['despedida', 'habladora', 'La Última y nos Vamos', 'Me guardé la buena para el final.', 'La última chispa del tambor pega más del doble.', { suma: { ultima: 1.7 }, mult: { recarga: 0.85 } }, 'La sexta chispa brilla y lleva moño', 'campana de cantina', ['prisa', 'labia', 'segunda']],

  ['impuntual', 'botas', 'Espuelas Impuntuales', 'Llegué tarde a mi propio duelo.', 'Corrés un tercio más rápido.', { mult: { mov: 1.32 } }, 'Espuelas que giran como ventilador', 'tictac acelerado', ['larga', 'helado', 'olfato']],
  ['nubero', 'botas', 'Peldaño de Aire', 'El piso estaba muy abajo.', 'Un salto más en pleno aire.', { suma: { saltos: 1 }, mult: { salto: 1.08 } }, 'Aparece un escalón de madera bajo la bota', 'crujido de tabla', ['olfato', 'larga', 'confeti']],
  ['dolo', 'botas', 'Voltereta con Dolo', 'Me tropecé con intención.', 'Rodar golpea y manda a volar.', { suma: { rodDano: 26 }, mult: { rodCd: 0.85 } }, 'Rodás hecho una bola de estambre con púas', 'boliche', ['cactus', 'ancla', 'grito']],
  ['polvareda', 'botas', 'Polvareda Conveniente', 'Se me metió polvo en el ojo.', 'Al rodar, y cuando te pegan, soltás una nube que frena a quien la cruza.', { suma: { rodNube: 2.6 } }, 'Nube de cartón con cara de malhumor', 'tos seca', ['nubero', 'permiso', 'chismoso']],
  ['prisa', 'botas', 'Tengo Leche en la Lumbre', 'Me tenía que ir.', 'Rodás el doble de seguido.', { mult: { rodCd: 0.45, mov: 1.05 } }, 'Humo de cocina en los talones', 'leche que hierve', ['larga', 'electrica', 'trio']],
  ['susto', 'botas', 'Susto Supersónico', 'Yo no corrí: me asustaron.', 'Cada golpe recibido te acelera un momento.', { suma: { susto: 0.6 } }, 'El sombrero se queda atrás y te alcanza', 'silbato de tren', ['despedida', 'helado', 'electrica']],
  ['ancla', 'botas', 'Botas de Plomo', 'Me empujaron, todos vieron.', 'Casi nadie te mueve, y empujás más fuerte.', { suma: { fuerza: 0.35 }, mult: { firme: 0.3, mov: 0.95, vida: 1.1 } }, 'Botas de yunque que dejan huella', 'yunque', ['vibora', 'impuntual', 'permiso']],
  ['doble', 'botas', 'Me Confundís con Otro', 'Ese no era yo.', 'Al rodar dejás un doble de cartón que recibe los tiros.', { suma: { rodDoble: 1 } }, 'Un recorte de cartón con tu misma sonrisa', 'cartón que se despliega', ['confeti', 'chismoso', 'obesa']],

  ['larga', 'soga', 'Soga de Siete Leguas', 'No alcancé, por un pelito.', 'La soga llega casi al doble.', { mult: { lazoL: 1.75, lazoCd: 0.85 } }, 'Rollo de soga que no cabe en la pantalla', 'silbido largo', ['prisa', 'labia', 'ancla']],
  ['domador', 'soga', 'Brazo de Domador', 'Estaba calentando.', 'Jalás con más fuerza y el jalón lastima.', { suma: { lazoDano: 16, fuerza: 0.15 }, mult: { lazoF: 1.45 } }, 'Un brazo de feria, enorme y tatuado', 'mugido', ['ancla', 'gigante', 'cactus']],
  ['gemela', 'soga', 'Soga con Hermana', 'Eran dos contra uno.', 'Lazás dos blancos a la vez.', { suma: { lazoN: 1, lazoDano: 4 }, mult: { lazoCd: 0.85 } }, 'Dos sogas que discuten entre ellas', 'dos chicotes', ['prisa', 'doble', 'grito']],
  ['electrica', 'soga', 'Soga con Corriente', 'Se fue la luz.', 'Lo que lazás queda tieso casi un segundo. Los objetivos también: solo tu bando los mueve.', { suma: { lazoAtonta: 0.6, lazoDano: 4 } }, 'La soga es un cable con focos de feria', 'chispazo', ['prisa', 'terco', 'larga']],
  ['carterista', 'soga', 'Mano Larga', 'Se me cayó la vida del bolsillo.', 'Cada lazada le roba salud al otro. A la misma persona, una vez cada tres segundos.', { suma: { lazoRoba: 17 }, mult: { lazoCd: 0.9 } }, 'Un guante blanco en la punta de la soga', 'monedas', ['reloj', 'cactus', 'prisa']],
  ['elevador', 'soga', 'Soga Impaciente', 'La soga estaba en su hora de almuerzo.', 'Se recarga en menos de la mitad del tiempo.', { mult: { lazoCd: 0.42 } }, 'La soga fuma y mira el reloj', 'resorte', ['ancla', 'cactus', 'labia']],
  ['mula', 'soga', 'Lomo de Mula', 'Venía cargado.', 'Cargar cosas ya no te frena: te apura.', { mult: { acarreo: 1.6, mov: 1.08, vida: 1.1 } }, 'Alforjas con patitas propias', 'rebuzno', ['larga', 'gemela', 'polvareda']],
  ['remolque', 'soga', 'Remolque de Suegra', 'Pesaba más de lo que dijeron.', 'Empujás y jalás objetivos con mucha más fuerza.', { suma: { fuerza: 0.5 }, mult: { empuje: 1.7, lazoF: 1.15 } }, 'Una suegra de cartón empuja con vos', 'motor de vapor', ['ancla', 'grito', 'obesa']],

  ['descaro', 'mentira', 'Descaro', 'Eso no me pegó.', 'La ventana para negar dura casi el doble.', { mult: { menT: 1.9 } }, 'El globo de «¡MENTIRA!» ocupa media pantalla', 'grito con eco', ['trio', 'vibora', 'domador']],
  ['eco', 'mentira', 'Eco del Cañón', 'Lo dije, pero no me oyeron.', 'Lo que devolvés vuelve triplicado.', { suma: { menN: 2 }, mult: { menT: 1.1 } }, 'La palabra se repite cada vez más chiquita', 'eco de tres', ['electrica', 'dolo', 'confeti']],
  ['tragon', 'mentira', 'Me las Como', 'Tenía hambre.', 'Negar una chispa te cura.', { suma: { menCura: 26 }, mult: { menCd: 0.9 } }, 'Le das un mordisco a la bala', 'crunch', ['despedida', 'electrica', 'vibora']],
  ['grito', 'mentira', 'Grito de Mariachi', 'No había buena acústica.', 'Al negar empujás a todos los que tengás cerca.', { suma: { menOnda: 5 }, mult: { menCd: 0.85 } }, 'Ondas de papel crepé', 'ay ay ay', ['larga', 'ancla', 'olfato']],
  ['labia', 'mentira', 'Labia Veloz', 'No me dejaron terminar.', 'Podés negar casi el doble de seguido.', { mult: { menCd: 0.5 } }, 'La boca del pañuelo no para de moverse', 'subasta', ['trio', 'nervioso', 'domador']],
  ['coartada', 'mentira', 'Coartada para Dos', 'Mi compadre es testigo.', 'Tu negación también cubre a los que tengás al lado.', { suma: { menR: 4 }, mult: { menT: 1.25, vida: 1.05 } }, 'Un paraguas de papel sobre el grupo', 'dos voces a coro', ['confeti', 'vibora', 'gemela']],
  ['indignado', 'mentira', 'Indignación', 'Esto es una falta de respeto.', 'Tras negar algo, tu próximo tiro pega más del doble.', { suma: { menCarga: 1.4 }, mult: { menCd: 0.85 } }, 'Te sale humo de las orejas', 'olla a presión', ['doble', 'reloj', 'prisa']],
  ['juramento', 'mentira', 'Lo Juro por mi Abuela', 'Preguntale a mi abuela.', 'Negar algo te deja un escudo.', { suma: { menEscudo: 34 }, mult: { menT: 1.1 } }, 'El retrato de la abuela te cubre', 'bastonazo', ['vibora', 'domador', 'electrica']],

  ['segunda', 'pellejo', 'Todavía No Me Muero', 'Me faltaba una cosita por hacer.', 'Tras el golpe fatal seguís en pie tres segundos y medio. Del vacío también te regresa una vez. De fantasma no cargás ni puntuás.', { suma: { terquedad: 3.5 }, mult: { vida: 1.05 } }, 'Tu fantasma te sostiene de los hombros', 'campanada floja', ['impuntual', 'prisa', 'grito']],
  ['reloj', 'pellejo', 'Reloj en el Bolsillo', 'Me dieron justo donde no tenía reloj.', 'Un escudo que vuelve en cada vida.', { suma: { escudo: 34 } }, 'Un reloj abollado sobre el pecho', 'cuerda de reloj', ['nervioso', 'vibora', 'gallina']],
  ['gigante', 'pellejo', 'Soy de Familia Grande', 'Me vieron muy flaco.', 'Más grande, más vida, más estorbo.', { suma: { fuerza: 0.15 }, mult: { vida: 1.35, radio: 1.25 } }, 'Dos cabezas más alto, el sombrero igual', 'pasos de elefante', ['obesa', 'vibora', 'olfato']],
  ['chaparro', 'pellejo', 'Me Agaché Justo', 'Me vieron porque soy muy alto.', 'Te encogés: cuesta pegarte.', { mult: { radio: 0.72, vida: 0.88, mov: 1.04 } }, 'Casi todo sombrero', 'pitido de ratón', ['confeti', 'olfato', 'trio']],
  ['cactus', 'pellejo', 'Abrazo de Nopal', 'Yo solo quería un abrazo.', 'Quien te lastima se espina.', { suma: { espinas: 0.42 } }, 'Te brotan espinas y una flor', 'globo que se poncha', ['vibora', 'nopal', 'murcielago']],
  ['vibora', 'pellejo', 'Tequila de Víbora', 'Algo me cayó mal.', 'Tus chispas envenenan.', { suma: { veneno: 11 }, mult: { dano: 0.92 } }, 'Gotas verdes con colmillos', 'cascabel', ['terco', 'tragon', 'murcielago']],
  ['helado', 'pellejo', 'Aliento de Febrero', 'Me resfrié.', 'Tus chispas enfrían y frenan.', { suma: { hielo: 0.4 } }, 'Escarcha y mocos de cartón', 'estornudo', ['susto', 'larga', 'nubero']],
  ['terco', 'pellejo', 'Más Terco que Herido', 'No era para tanto.', 'Te curás solo, todo el tiempo.', { suma: { regen: 4.5 } }, 'Curitas con forma de estrella', 'tarareo', ['despedida', 'obesa', 'indignado']],

  ['gallina', 'compadres', 'Gallina Pistolera', 'La gallina estaba distraída.', 'Una gallina te sigue y dispara por su cuenta.', { suma: { gallina: 1 } }, 'Gallina con cartuchera', 'cacareo y tiro', ['reloj', 'eco', 'confeti']],
  ['nopal', 'compadres', 'Nopal Guardaespaldas', 'Me dejaron solo.', 'Cada tanto plantás un nopal que escupe espinas.', { suma: { nopal: 1 } }, 'Nopal con lentes oscuros', 'maceta', ['permiso', 'confeti', 'larga']],
  ['murcielago', 'compadres', 'Murciélago Cobrador', 'Me deben sangre.', 'Un tercio del daño que hacés te cura.', { suma: { robavida: 0.38 } }, 'Un murciélago con libreta de deudas', 'caja registradora', ['reloj', 'labia', 'doble']],
  ['zopilote', 'compadres', 'Zopilote Rescatista', 'Me caí, pero para arriba.', 'Al caerte, un zopilote te devuelve al borde. También revivís antes.', { suma: { rescate: 1 }, mult: { salto: 1.08, mov: 1.06, vida: 1.08 } }, 'Zopilote con casco de bombero', 'sirena desafinada', ['olfato', 'electrica', 'ancla']],
  ['herradura', 'compadres', 'Herradura Imantada', 'Traía la mala suerte puesta.', 'Las chispas ajenas se desvían un poco.', { suma: { desvia: 0.55 } }, 'Una herradura que orbita y guiña', 'zumbido', ['dolo', 'domador', 'vibora']],
  ['mariachi', 'compadres', 'Mariachi de Bolsillo', 'Faltaba ambiente.', 'Vos y los tuyos cercanos disparan y corren más rápido.', { suma: { banda: 0.2 } }, 'Tres músicos del tamaño de una bota', 'trompeta', ['confeti', 'grito', 'electrica']],
  ['enterrador', 'compadres', 'Enterrador Optimista', 'Ya tenía el cajón pagado.', 'Al caer, tu ataúd revienta en flores y golpea fuerte.', { suma: { postumo: 5 }, mult: { vida: 1.12 } }, 'Ataúd sorpresa con resorte', 'órgano y corcho', ['larga', 'impuntual', 'olfato']],
  ['chismoso', 'compadres', 'Chisme Volador', 'Nadie me avisó.', 'Ves a los rivales tras las paredes y pegás más a quien no te está mirando de frente.', { suma: { chisme: 0.35 } }, 'Una urraca que señala con el ala', 'psst psst', ['descaro', 'prisa', 'doble']],
];
export const PRETEXTOS = P.map(([id, familia, nombre, pretexto, efecto, c, ve, suena, contras]) => ({ id, familia, nombre, pretexto, efecto, cambios: { suma: c.suma ?? {}, mult: c.mult ?? {} }, ve, suena, contras }));

// [id, nombre, inspirado en, lugar, consigna, cómo se gana, verbo que brilla, cuento (por qué pasa en este mundo), ambiente, elemento vivo de la arena, equipos, orden de La Verdad]
const M = [
  ['duelo', 'Duelo al Mediodía', 'ROUNDS, Straftat', 'Calle Mayor de Dicen-Que', '¡DESENFUNDEN!', 'Último en pie. Dos caídas de tres.', 'habladora', 'Todo cuento del Oeste termina en la calle principal. Este también empieza ahí.', 'Fachadas chuecas de colores, sol clavado y vecinos que apuestan desde los balcones', 'Carretas que se vuelcan y sirven de cobertura', 'todos', 'La calle pierde color desde las esquinas'],
  ['colina', 'La Mesa Que Presume', 'Rey de la colina', 'Mesa Presumida', '¡ARRIBA!', 'Quince segundos solo en la cima.', 'botas', 'Una mesa que jura ser la montaña más alta. Con público, crece.', 'Roca coral con un arco de piedra, sombras violetas y viento que se lleva sombreros', 'La cima sube un escalón cada vez que cambia de dueño', 'todos', 'La mesa admite su altura real y se encoge'],
  ['nubes', 'Ranchos del Cielo', 'Sky Wars', 'Ranchos del Cielo', '¡NO MIREN ABAJO!', 'Cinco derribos. Caerse cuenta.', 'mentira', 'Les vendieron un terreno «con altura». Nadie leyó la letra chica.', 'Islas con pasto encima y raíces al aire, vacas en paracaídas, cascadas que caen a ninguna parte', 'Los puentes de soga se cortan a tiros', 'todos', 'Las islas de afuera se despegan de la página'],
  ['soga', 'La Siesta del Gigante', 'Tira y afloja', 'Cañón del Bostezo', '¡JALEN!', 'Arrastrar el nudo a tu lado.', 'soga', 'El gigante duerme con la soga amarrada al dedo gordo. El que la gane, lo despierta para su bando.', 'Noche turquesa, rayos de luz verde entre torres viejas y ronquidos que mueven la neblina', 'Cada ronquido jala a todos, y al nudo, hacia el centro', 'equipos', 'El gigante bosteza y la soga se deshilacha'],
  ['carreta', 'La Carreta del Boticario', 'Empujar la carga', 'Camino Real', '¡EMPUJEN!', 'Llegar al pueblo o impedirlo.', 'soga', 'El jarabe de Remedios cura todo, menos los baches.', 'Cañón rosado, dos caballos de caldera con brasas en la cabeza y bandidos en dragón', 'La carga derrama jarabe: el que lo pisa, resbala', 'equipos', 'El camino se borra detrás de la carreta'],
  ['bandera', 'Los Calzones del Sheriff', 'Capturar la bandera', 'Galeones del Tendedero', '¡RÓBENLOS!', 'Dos calzones ajenos izados en tu mástil.', 'botas', 'Quien iza los calzones del sheriff, tiene la ley. Por eso van de vela.', 'Dos carretas de la pradera convertidas en barcos voladores, con sábanas de velamen', 'Las sábanas tapan la vista y se mueven con cada tiro', 'equipos', 'La ropa se destiñe y los barcos también'],
  ['escondite', 'Yo Siempre Fui un Barril', 'Prop hunt', 'Saloon La Última Palabra', '¡DISIMULEN!', 'Que quede un mueble vivo al final, o encontrarlos a todos.', 'mentira', 'Medio pueblo le debe plata al cantinero. Hoy vino a cobrar.', 'Tres pisos rojos y torcidos, lámparas, piano que toca solo y barriles que sudan', 'El piano desafina cuando hay un mueble falso cerca', 'equipos', 'Los muebles de verdad se vuelven grises; los falsos no'],
  ['robo', 'El Expreso de las Doce y Pico', 'Atraco, botín', 'Expreso de las Doce y Pico', '¡AGARREN!', 'Más sacos en tu vagón al llegar.', 'soga', 'El tren lleva el oro de un banco que no existe. El oro sí.', 'Tren que vuela de isla en isla y va poniendo su propia vía, noche violeta y chispas', 'Túneles: el que está de pie en el techo, vuela', 'equipos', 'El tren se queda sin vía dibujada'],
  ['dinamita', 'Dinamita Cariñosa', 'Papa caliente', 'Plaza del Fandango', '¡PÁSENLA!', 'Que no te explote. Último bando en pie.', 'botas', 'Esta dinamita se encariña con el que la carga. Pegale a otro y se cambia de amor.', 'Barrio colgante de noche, cien faroles rojos y una mecha que canta', 'La música se acelera con la mecha', 'todos', 'Los faroles se apagan de afuera hacia adentro'],
  ['sombrero', 'El Sombrero Más Grande', 'La corona, juggernaut', 'Feria de las Exageraciones', '¡PÓNGANSELO!', 'Veinte segundos con el sombrero puesto.', 'habladora', 'En la feria gana el más grande. No dice el más grande qué.', 'Una feria apilada hasta las nubes, rueda de la fortuna y un jurado de tres cuervos', 'El sombrero crece: te da aguante y te hace más blanco', 'todos', 'Los cuervos bajan la nota y la carpa se encoge'],
  ['rodeo', 'Rodeo de Armadillo', 'Fútbol', 'Ruedo Redondo', '¡GOL!', 'Tres goles, con armadillo vivo.', 'habladora', 'El toro renunció. El armadillo pidió aumento.', 'Ruedo de arena naranja sobre un plato de piedra, gradas de colores y banda de pueblo', 'El armadillo se enoja si lo patean mucho y embiste', 'equipos', 'Las porterías se borran y queda una sola'],
  ['mina', 'La Mina con Hambre', 'Piso que cae, Move or Die', 'Mina Tragona', '¡NO SE PAREN!', 'Último en pie sobre las tablas. Dos caídas de tres.', 'botas', 'La mina no se derrumba: mastica.', 'La panza hueca de una isla, cristales magenta y una garganta al fondo', 'Las tablas se caen donde alguien se queda parado', 'todos', 'La mina cierra la boca'],
];
export const MODOS = M.map(([id, nombre, raiz, lugar, consigna, gana, verbo, cuento, ambiente, vivo, equipos, verdad]) => ({ id, nombre, raiz, lugar, consigna, gana, verbo, cuento, ambiente, vivo, equipos, verdad }));

// Interrupciones: Don Nadie se mete en su propio cuento. Una palabra, pocos segundos, misma arena, mismos verbos.
const I = [
  ['quietos', '¡QUIETOS!', 'No moverse', 'botas', 'Pasa una víbora del tamaño de un tren.', 3], ['corran', '¡CORRAN!', 'No parar de moverse', 'botas', 'El piso está recién pintado.', 4],
  ['salten', '¡SALTEN!', 'Estar en el aire cuando truene', 'botas', 'Tiembla: el gigante se dio vuelta.', 3], ['rueden', '¡AL SUELO!', 'Rodar justo a tiempo', 'botas', 'Vuela bajo una bandada de sartenes.', 3],
  ['nieguen', '¡NIÉGUENLO!', 'Negar el tomate', 'mentira', 'El público no está conforme.', 4], ['callen', '¡CÁLLENSE!', 'No disparar ni gritar', 'mentira', 'El bebé del sheriff se acaba de dormir.', 4],
  ['disparen', '¡LA URRACA!', 'Darle a la urraca', 'habladora', 'Se está robando la letra Q de la página.', 5], ['sombreros', '¡SOMBREROS!', 'Volarle el sombrero a alguien', 'habladora', 'Se declaró el Día de la Calvicie.', 5],
  ['lacen', '¡LA GALLINA!', 'Lazar la gallina', 'soga', 'Se escapó con el oro en el buche.', 5], ['jalen', '¡JÁLENLO!', 'Lazar a un rival', 'soga', 'Hacen falta parejas para el baile.', 5],
  ['juntos', '¡JÚNTENSE!', 'Terminar cerca de alguien', 'botas', 'Foto para el periódico.', 4], ['lejos', '¡SEPÁRENSE!', 'Terminar lejos de todos', 'botas', 'Alguien comió frijoles.', 4],
  ['marca', '¡A LA EQUIS!', 'Pisar la equis', 'botas', 'Aquí mismo enterraron algo.', 5], ['sombra', '¡A LA SOMBRA!', 'Meterse en la sombra de la nube', 'botas', 'El sol se acercó a oír mejor.', 5],
  ['contrario', '¡AL REVÉS!', 'Caminar con los controles invertidos hasta la equis', 'botas', 'Don Nadie está contando el cuento de espaldas.', 6], ['mira', '¡MÍRENLO!', 'Apuntarle al que va ganando', 'habladora', 'Se cree mucho, ese.', 4],
];
export const INTERRUPCIONES = I.map(([id, consigna, hacer, verbo, cuento, seg]) => ({ id, consigna, hacer, verbo, cuento, seg }));

// Rumores: cambian el capítulo entero. Uno desde el cuarto capítulo, dos en el final.
const R = [
  ['luna', 'Dicen que la luna pesaba menos', 'Gravedad a la mitad', { mult: {} , mundo: { g: 0.55 } }, 'La luna baja hasta tocar los sombreros'],
  ['cabezones', 'Dicen que eran todos cabezones', 'Cuerpos más grandes', { mult: { radio: 1.35 } }, 'Cabezas del doble'],
  ['prisa', 'Dicen que fue rapidísimo', 'Todo corre un cuarto más', { mult: { mov: 1.25, vel: 1.25, cad: 0.8 } }, 'Líneas de velocidad dibujadas a mano'],
  ['fuertes', 'Dicen que pegaban como mula', 'El doble de empujón', { mult: { empuje: 2.2, lazoF: 1.3 } }, 'Estrellas y platillos en cada golpe'],
  ['balas', 'Dicen que sobraban balas', 'Sin recarga', { mult: { recarga: 0.15 } }, 'Llueven casquillos'],
  ['delicados', 'Dicen que eran delicaditos', 'Mitad de vida', { mult: { vida: 0.55 } }, 'Grietas de porcelana'],
  ['resbaloso', 'Dicen que había jabón', 'El piso resbala', { mult: {}, mundo: { roce: 0.25 } }, 'Burbujas y reflejos'],
  ['mudos', 'Dicen que nadie habló', 'Solo se lazan y se empujan: los tiros no lastiman', { mult: { dano: 0.65, empuje: 2.4, lazoCd: 0.5 } }, 'Carteles de cine mudo'],
  ['canon', 'Dicen que todo rebotaba', 'Las chispas rebotan', { suma: { rebota: 2 }, mult: {} }, 'Paredes de goma'],
  ['calor', 'Dicen que hacía un calor', 'Todos se curan a la sombra de los muros', { suma: { regen: 3 }, mult: {} }, 'El papel se ondula'],
];
export const RUMORES = R.map(([id, nombre, efecto, c, ve]) => ({ id, nombre, efecto, cambios: { suma: c.suma ?? {}, mult: c.mult ?? {} }, mundo: c.mundo ?? {}, ve }));

// Cuentos famosos: combinaciones con nombre propio. Se anuncian la primera vez que alguien las arma.
const L = [
  ['enjambre', 'El Enjambre de Dicen-Que', ['trio', 'olfato'], 'Tres balas, tres narices, un solo culpable.'],
  ['fiesta', 'La Quinceañera Interminable', ['confeti', 'billar'], 'La fiesta rebota de casa en casa.'],
  ['vecino', 'El Vecino Metiche', ['permiso', 'chismoso'], 'Sabe dónde estás y no le importa la pared.'],
  ['sandia', 'La Sandía Maldita', ['obesa', 'vibora'], 'Lenta, enorme y pasada de fecha.'],
  ['subasta', 'La Subasta', ['labia', 'eco'], 'Todo lo que le digan vuelve al triple.'],
  ['abuela', 'La Abuela Presente', ['juramento', 'reloj'], 'Dos generaciones de blindaje.'],
  ['bolos', 'Noche de Boliche', ['dolo', 'prisa'], 'No camina: rueda.'],
  ['ferrocarril', 'El Hombre Ferrocarril', ['gigante', 'ancla'], 'No esquiva porque no le hace falta.'],
  ['pulga', 'La Pulga del Diablo', ['chaparro', 'impuntual'], 'Se sabe que pasó porque falta algo.'],
  ['corral', 'Corral Ajeno', ['gemela', 'electrica'], 'Entran dos, no sale ninguno.'],
  ['mudanza', 'Mudanzas Sin Preguntar', ['mula', 'remolque'], 'Se lleva la carreta, el camino y al dueño.'],
  ['ruina', 'Cobro a Domicilio', ['murcielago', 'nervioso'], 'Muchas deudas chiquitas.'],
  ['velorio', 'El Velorio Más Corto', ['segunda', 'enterrador'], 'Se muere dos veces y las dos hace ruido.'],
  ['granja', 'La Granja Armada', ['gallina', 'nopal'], 'Él no hizo nada. Fueron ellos.'],
  ['invierno', 'Febrero Eterno', ['helado', 'polvareda'], 'Nadie llegó a tiempo a ninguna parte.'],
  ['banco', 'El Banco Ambulante', ['carterista', 'elevador'], 'Abre a toda hora y solo recibe.'],
  ['bombero', 'El Bombero Voluntario', ['zopilote', 'nubero'], 'Se cae a propósito para que lo rescaten.'],
  ['serenata', 'La Serenata Violenta', ['mariachi', 'grito'], 'Pidieron otra. Fue un error.'],
];
export const FAMOSOS = L.map(([id, nombre, de, cuento]) => ({ id, nombre, de, cuento }));

// Cuenteros: identidad y chiste, sin ventaja. El poder sale de los pretextos.
const C = [
  ['remedios', 'Remedios Santos', 'Lagarta y boticaria. Inventa la cura y después la enfermedad.', 'Vende el mismo frasco para la tos, el amor y los techos con goteras.', 'carreta', '#23a6a6', 'Capucha, cola y una capa que abre como vitrina: adentro está la botica'],
  ['casimira', 'Casimira Buenavista', 'La mejor tiradora del Oeste, según ella. No ve nada.', 'Sus revólveres flotan y apuntan solos. Cree que es talento.', 'duelo', '#ffb52e', 'Sombrero de bruja con placa de sheriff y dos pistolas en el aire'],
  ['dolores', 'Dolores Fuertes', 'Viuda de siete maridos. Los siete le siguen echando una mano.', 'Se viste de luto por si acaso.', 'bandera', '#59d8ff', 'Sombrero puntudo, poncho de flecos y dos brazos fantasma del tamaño de una puerta'],
  ['huesos', 'Baltasar Huesos', 'Jura que no está muerto, solo delgado.', 'Le molesta que le pregunten por su dieta.', 'mina', '#f0452f', 'Calavera en llamas, chistera altísima, sarape de rayas y un brazo turquesa prestado'],
  ['eusebio', 'Licenciado Eusebio', 'Duende y abogado. Defiende a los dos lados.', 'Nunca perdió un juicio porque nunca terminó uno.', 'escondite', '#7fc93f', 'Orejas por fuera del sombrero, pañuelo rojo y maletín vacío'],
  ['chepito', 'Chepito Fieltro', 'Un sombrero, un ojo y dos manos abiertas. El resto es rumor.', 'Dice que abajo es guapísimo.', 'sombrero', '#a45be8', 'Sombrero blando morado, hebilla enorme y un ojo amarillo que no parpadea'],
  ['malaquias', 'Malaquías Graznido', 'Cuervo y cobrador. Cobra deudas que todavía no existen.', 'Dos de los tres jueces de la Feria son primos suyos. El otro le debe.', 'nubes', '#5a5fd0', 'Chaqueta con picos y parches, cadena y plumas despeinadas'],
  ['lalo', 'Lalo Patraña', 'Jura que todo es cierto. Lo jura con las dos manos.', 'Cada vez cuenta distinto quién le mordió el sombrero.', 'colina', '#ffc23e', 'Sombrero mordido con un as de espadas, curita en la nariz y chaqueta de flecos'],
];
export const CUENTEROS = C.map(([id, nombre, quien, chisme, casa, color, ve]) => ({ id, nombre, quien, chisme, casa, color, ve }));

export const MUNDO = {
  nombre: 'STAND-OFF-LIMITS', lema: 'El que pierde, inventa.', pueblo: 'Dicen-Que', territorio: 'Territorio de la Exageración', cielo: 'De tanto exagerar lo alto que vivían, un martes despegaron. Desde entonces el Territorio flota: cada isla es un cuento, y las carretas de la pradera navegan entre ellas.', saloon: 'La Última Palabra',
  ley: 'En este territorio, lo que se dice con suficiente descaro se vuelve cierto.',
  narrador: { nombre: 'Don Nadie', que: 'Un sombrero enorme, dos ojos encendidos y nadie adentro. Lleva el Libro en una mano y una llama en el dedo de la otra. «¿Quién te contó eso?» «Nadie.» Es él.' },
  enemigo: { nombre: 'La Mera Verdad', que: 'Una inspectora gris con goma de borrar. Donde pisa, las cosas son solo lo que son, y lo que flota se acuerda de que pesa. Llega cuando un cuento se alarga.' },
  premio: 'La Última Palabra: tu versión queda impresa y es la que se cuenta de ahora en adelante.',
};

/** Números finales de alguien con esos pretextos y rumores. Repetir un pretexto lo exagera (se aplica otra vez). */
export function arma(ids = [], rumores = []) {
  const s = { ...BASE }, aplica = (c) => { for (const k in c.suma) s[k] += c.suma[k]; for (const k in c.mult) s[k] *= c.mult[k]; };
  for (const id of ids) aplica(PRETEXTOS.find(p => p.id === id).cambios);
  for (const id of rumores) aplica(RUMORES.find(r => r.id === id).cambios);
  return s;
}
