// La historia, entera y en un solo lugar: menús, HUD, presentaciones y resultados leen de acá. Un sistema nuevo se explica desde esta historia o no entra.
// Nombres propios en inglés y sin artículo de ningún idioma («Gatekeeper»); lo que se explica, en español.
//
// El canon. EVERDAY, el sol, prohibió la noche: si nadie duerme, nadie sueña, y si nadie sueña a nadie se le ocurre otra cosa. Desde ese decreto siempre es mediodía.
// El mundo era un solo dibujo que hacían entre todos. Para que nadie volviera a juntarse lo rompió en reinos, puso un tirano en cada uno y dejó un solo estilo legal por reino: una línea, unos colores, unas reglas. DRAWN APART es eso, dividir para gobernar (la carpeta, la dirección y la llave de guardado siguen siendo `daybreakers`).
// La gente que no encaja en el estilo de su reino termina en una jaula. Los portales son las rasgaduras que abrió la resistencia: cruzar es delito y mezclar estilos, peor. Cuando alguien trae encima la línea de otro reino, el dibujo falla: eso es el glitch, y es la única arma que el régimen no sabe dibujar.
// La luna está afuera, partida en dos: es el apagón. Cada tanto se va cerrando sobre el sol y ese eclipse es el reloj. Si se cierra sola no aguanta, sale el mediodía y el castillo cambia los cuartos de lugar.
// Los cinco trabajaron para el sol: le dieron filo, fuego, cuerda, hilo y sombra. Ahora suben a quitárselo, abren las jaulas de paso y le cierran la luna encima.
import { NOMBRES_NUEVOS } from './sim/lotes/indice.ts';
import type { ClaseId } from './sim/clases.ts';
import type { LienzoId } from './sim/lienzos.ts';
import type { Clave } from './sim/enemigos.ts';

export const TITULO = 'DRAWN APART', LEMA = 'Nos dibujaron separados. Vamos a rayar todo.', LEMA_FIN = 'Se cayó el sol. La noche es de todos.';
export const PROLOGO: string[] = [
  'EVERDAY prohibió la noche. Si nadie duerme, nadie sueña, y si nadie sueña a nadie se le ocurre otra cosa.',
  'El mundo era un solo dibujo y lo hacíamos entre todos. Lo rompió en reinos para que no volviéramos a juntarnos.',
  'En cada reino puso un tirano y dejó un solo estilo legal: una línea, unos colores, unas reglas. Quien se sale del contorno va a la jaula.',
  'Vos trabajaste para él. Los cinco. Le diste lo que le faltaba para brillar así, y lo sabés.',
  'La resistencia abrió rasgaduras entre los reinos. Cruzarlas es delito. Mezclar estilos, peor: el dibujo falla, y lo que falla no se puede mandar.',
  'La luna está afuera, partida en dos. Es el apagón. Cada tanto se va cerrando, pero sola no aguanta.',
  'Subí. Abrí las jaulas. Rompé los carteles. Y cuando llegues arriba, apagale la luz.',
];
export interface Oficio { nombre: string; /** Cómo se lo nombra en una frase. */ el: string; /** Lo que le dio al sol y ahora le quita. */ puso: string; frase: string; historia: string; final: string }
export const OFICIO: Record<ClaseId, Oficio> = {
  cazador: { nombre: 'EDGEWISE', el: 'Edgewise', puso: 'EL FILO', frase: 'Afiló los rayos del régimen. Ahora corta de cerca, desvía y se engancha.',
    historia: 'Le encargaron sacarle filo a la luz y nunca preguntó para qué. Después vio las marcas en la gente. Se llevó el sable de prueba y dejó la renuncia clavada en la puerta.',
    final: 'Les pasó la piedra al revés hasta que los rayos dejaron de cortar. Alguien le pidió un discurso. Dijo «permiso» y se fue a mirar una sombra larga.' },
  artillera: { nombre: 'FIREBRAND', el: 'Firebrand', puso: 'EL FUEGO', frase: 'Alimentaba el horno del sol. Vuela con sus propias explosiones.',
    historia: 'Cuidaba el horno y hacía los fuegos de los desfiles. Un día entendió quién pagaba la leña. Se fue con todos los cohetes y sin pedir permiso.',
    final: 'Cerró el tiro del horno y esperó sentada encima. Cuando se apagó la última brasa, guardó un cohete para la primera fiesta sin desfile.' },
  pendulo: { nombre: 'CLOCKWISE', el: 'Clockwise', puso: 'LA CUERDA', frase: 'Le dio cuerda al mediodía. Lanza la rueda, la hace rebotar y va tras ella.',
    historia: 'Preguntó dónde iba el tope de la cuerda y le dijeron que eso no se pregunta. Se robó una rueda de la máquina. Desde ese día el régimen llega tarde a todo.',
    final: 'Le sacó la última rueda y contó los golpes en voz alta, con todo el pueblo. Después del último no hubo otro. Nunca le había gustado tanto un silencio.' },
  hilandera: { nombre: 'LOOMINARY', el: 'Loominary', puso: 'EL HILO', frase: 'Cosió las fronteras. Tiende su camino y cose enemigos.',
    historia: 'Las costuras entre los reinos son suyas. Le dijeron que era para que no se cayera el cielo. Es la única que sabe dónde quedó la punta del hilo.',
    final: 'Encontró la punta y jaló. Las fronteras se soltaron una por una, y con la hebra que sobró le cosió las dos mitades a la luna.' },
  veladora: { nombre: 'WICKED', el: 'Wicked', puso: 'LA SOMBRA', frase: 'Escondió la sombra del sol. Planta velas, cierra el círculo y cambia de lugar con ellas.',
    historia: 'Un sol sin sombra no tiene nada que esconder: eso decían los carteles. La sombra la guardó Wicked debajo del castillo, con tres velas encima. Desde entonces la oye rascar.',
    final: 'Apagó las velas con los dedos, una por una. La sombra salió despacio, miró al sol de arriba abajo y no tuvo que decir nada.' },
};
/** Se lee cuando los cinco terminaron su parte. */
export const FINAL = ['Sin filo, sin fuego, sin cuerda, sin hilo y con su sombra de vuelta, el sol se fue como se van los tiranos: diciendo que era idea suya.', 'Esa noche hubo grillos. Alguien dibujó un perro con la línea de un reino y los colores de otro, y no pasó nada. Entonces dibujaron todos.', 'Siempre hay uno que quiere volver a colgar el retrato. Por si acaso, los cinco siguen subiendo.'];


/** Primero las criaturas de la noche y al final los que guardan la subida. */
export const HERRAMIENTAS: { k: Clave; nombre: string; texto: string; jefe?: boolean }[] = [
  { k: 'enjambre', nombre: 'SHEARLING', texto: 'Poda lo que se sale del contorno: setos, mangas, dedos. Le pagan por recorte. Anda con media tijera en cada mano y la otra mitad de la culpa.' },
  { k: 'tirador', nombre: 'HOCUS FOCUS', texto: 'Censor de primera línea. Junta el mediodía con una lupa hasta que quema, sobre todo si es papel escrito.' },
  { k: 'guardian', nombre: 'GATEKEEPER', texto: 'Cerró una puerta para que nadie saliera y se la llevó puesta. Pega con la llave. De espaldas se le ve la cerradura.' },
  { k: 'vigia', nombre: 'BLIND SPOT', texto: 'Vigila a gritos porque le vendaron los ojos: así no puede contar lo que ve. Cuando te encuentra, el grito quema.' },
  { k: 'plomada', nombre: 'DEAD LEVEL', texto: 'Mide a cada quien contra la altura permitida. La tuya ya la tiene, y no le gustó.' },
  { k: 'zarza', nombre: 'THORNADO', texto: 'Era jardinero en huelga. Lo dejaron plantado y el rosal le creció encima. Ya no se sabe cuál de los dos obedece.' },
  { k: 'arpia', nombre: 'HARPOON', texto: 'Antidisturbios de altura. Cae sobre los grupos de más de dos, con las garras por delante.' },
  { k: 'mortero', nombre: 'TROLL TOLL', texto: 'Cobra peaje por cruzar de un reino a otro. Si no tenés cambio, te tira el suyo.' },
  { k: 'anguila', nombre: 'EEL OMEN', texto: 'Escucha lo que se dice cerca del agua y lo cuenta río arriba. Verla es de mala suerte: quiere decir que ya te vio.' },
  { k: 'rondana', nombre: 'RAILBITER', texto: 'Corre los rieles para que los trenes lleguen a horario. Nadie se acuerda de quién iba adentro.' },
  { k: 'muela', nombre: 'BULL RUSH', texto: 'Le mostraron un color prohibido y le dijeron que embistiera. Todavía no preguntó cuál era.' },
  { k: 'devana', nombre: 'HIGHSTRUNG', texto: 'Tiene un hilo atado a cada vecino. Cose a los demás para que nadie se mueva sin que ella lo sienta.' },
  { k: 'alfil', nombre: 'CROSSED BISHOP', texto: 'Bendice los decretos y siempre se corre en diagonal. Si ves la línea en el piso, no te quedes a leerla.' },
  { k: 'tintero', nombre: 'INK TANK', texto: 'Tacha nombres por litro. Lo que tira no se borra, y si lo rompés se derrama en tres.' },
  { k: 'gota', nombre: 'BLOT', texto: 'Un nombre tachado que no se quiso secar.' },
  { k: 'estatica', nombre: 'BAD RECEPTION', texto: 'Pasa el discurso las veinticuatro horas y no se puede apagar. Un segundo antes, la nieve avisa dónde va a salir.' },
  { k: 'sahumador', nombre: 'SECONDHAND SMOKE', texto: 'Echa humo para que no se vea lo que pasa. Gira tanto que nunca pensó que le fueran a caer de arriba.' },
  { k: 'rezagado', nombre: 'LAGGARD', texto: 'Tu sombra oficial: hace todo lo que hacés, un rato después, y lo anota. No le hace falta correr. Alguna vez vas a frenar.' },
  { k: 'seta', nombre: 'SPORE LOSER', texto: 'Lo pusieron a toser encima de las filas para que nadie se junte. El sombrero, eso sí, es de los mejores para saltar.' },
  { k: 'armazon', nombre: 'KNOCK KNOCK', texto: 'El cuerpo modelo del reglamento de dibujo. Se cae a pedazos enseguida y se vuelve a armar si lo dejás solo.' },
  { k: 'guiverno', nombre: 'WYRM WELCOME', texto: 'Escolta de los desfiles. Al que se asoma por la ventana sin banderita, lo recibe calentito.' },
  { k: 'desvelado', nombre: 'STANDSTILL', texto: 'Fue estatua de un héroe que ya no se puede nombrar. Mientras la mirás es piedra; cuando no, cumple órdenes.' },
  { k: 'coro', nombre: 'UNSUNG', texto: 'Tres fantasmas cantando el himno. Nadie se sabe la segunda estrofa, así que repiten la primera. La voz corre a ras del piso.' },
  { k: 'ratero', nombre: 'SECOND HAND', texto: 'Recauda. Los segundos que perdés los junta él, con recibo y todo.' },
  { k: 'gato', nombre: 'CATNAP', texto: 'No está con el régimen ni con la resistencia. Está durmiendo. Es lo más ilegal que hay en el castillo.' },
  { k: 'nodriza', nombre: 'CRADLEGRAVE', texto: 'Dice que es por tu bien. Levanta a los caídos para que cumplan otro turno.' },
  { k: 'fraguador', nombre: 'HILTBORN', jefe: true, texto: 'La espada en la piedra que elegía reyes. Se cansó de elegir mal, se hizo dos puños y un martillo, y ahora manda ella.' },
  { k: 'veleta', nombre: 'VANEGLORY', jefe: true, texto: 'Ministra de Propaganda. Apunta siempre para donde sopla el sol y jura que el viento es suyo.' },
  { k: 'campana', nombre: 'BELLADONNA', jefe: true, texto: 'Tocaba la hora de dormir. La hundieron por eso. Volvió del fondo tocando el himno.' },
  { k: 'astro', nombre: 'SUNDERED', jefe: true, texto: 'El sol anterior. Prometió una sola noche de elecciones y se partió al anunciarla. Los pedazos que juntás son suyos.' },
  { k: 'nucleo', nombre: 'PACEMAKERS', jefe: true, texto: 'Las tres pesas que mantienen abierta a la luna. Laten para que no pase el tiempo ni nadie más.' },
  { k: 'dia', nombre: 'EVERDAY', jefe: true, texto: 'El sol. Presidente, juez, reloj y lámpara. Trabado entre las dos mitades de la luna, sigue dando el mismo discurso.' },
];
/** Hojas del fanzine clandestino que quedaron en las salas selladas. Se encuentran en orden, una por prueba. */
export const HOJAS: { de: string; texto: string }[] = [
  { de: 'Decreto 1', texto: '«Queda abolida la noche por ruidosa.» Abajo, a mano: «Ruidosos nosotros.» Y más abajo, con otra letra: «PRESENTE.»' },
  { de: 'Firebrand', texto: 'Hubo otro sol antes. Dijo la palabra «elecciones» y se rajó esa misma tarde. Lo bajamos por la escalera de atrás. No le digan a nadie que se puede.' },
  { de: 'Clockwise', texto: 'Pregunté dónde va el tope de la cuerda. Dicen que no lleva. Lo anoto acá por si alguien lo lee. Lo anoto acá por si alguien lo lee.' },
  { de: 'Loominary', texto: 'Las fronteras son una costura mía. Punto flojo cada once puntadas, por si algún día. Hoy es algún día.' },
  { de: 'Edgewise', texto: 'Me pidieron una línea que separara a la gente. La hice tan fina que pasa una mano.' },
  { de: 'Sin firma', texto: 'La campana tocó la hora de dormir y tres calles se acostaron a la vez. Fue la huelga más corta y la más linda. La mandaron al fondo de la cisterna.' },
  { de: 'Sin firma', texto: 'Mi hija pintó un árbol azul. Vinieron por el árbol. Hoy hay cien árboles azules en la pared del cuartel y nadie vio nada.' },
  { de: 'Con tu letra', texto: 'Si encontrás esto, ya subiste antes. No te acordás porque fue hoy. No subas sin gente: abrí las jaulas. Es lo único que no probamos.' },
];
/** Por qué el juego funciona como funciona: [icono, nombre, explicación]. */
export const REGLAS: [string, string, string][] = [
  ['reloj', 'Countdown', 'Es lo que falta para que se corte el apagón. A cada guardia le dieron un poco de sol: al vencerlo, lo recuperás.'],
  ['preso', 'Cellmates', 'La gente que no encaja en el estilo de su reino termina en una jaula. Rompela: salen con ganas de tirar cosas.'],
  ['grito', 'Uprising', 'Si abrís todas las jaulas de una sala, se arma. Aturden a todos y te cargan el útil del reino.'],
  ['glitch', 'Glitch', 'Cada portal te deja encima la línea de otro reino, y eso no se puede. Cuando el dibujo falla, estás ganando.'],
  ['castillo', 'Shuffle', 'Cuando vuelve el mediodía, el castillo cambia los cuartos de lugar para que nadie se aprenda el camino.'],
  ['nivel', 'Level Ups', 'Cuanto mejor peleás, más se calienta tu arma. Al rojo, la volvés a templar: en bruto, templada o de luz.'],
  ['altar', 'Shrines', 'Altares al sol que ya nadie visita. Cobran en luz.'],
  ['impulso', 'Flow', 'Quien no repite el gesto es más difícil de vigilar. Pelea mejor y más rápido.'],
  ['mediodia', 'Golden Hour', 'A veces la pelea sale tan bien que el sol se queda mirando. Mientras mira, la luna no avanza.'],
  ['derrumbe', 'Masterpieces', 'Dos mejoras que encajan. El reglamento prohíbe juntarlas.'],
  ['caldero', 'Hotpot', 'Colada de las estatuas del régimen. Pateásela a otro.'],
  ['e-tinaja', 'Sunjar', 'Tinajas con la luz que le descontaban a la gente. Rompelas y repartí.'],
  ['e-gong', 'Ceasefire', 'El gong del descanso, el único que respetan. Se quedan quietos, aunque sea un momento.'],
  ['e-guardian', 'Overlords', 'Cada reino tiene su tirano. Baja a pelear cuando la sala se le va de las manos. Si lo tumbás, deja una mejora.'],
  ['castillo', 'Room Service', 'A veces el castillo cambia más que los cuartos: les quita el peso, les apaga la luz o los llena de invitados.'],
  ['don', 'Doorstep', 'La gente deja algo en la puerta para quien sube. Se lleva uno solo.'],
  ['patada', 'Kickstart', 'Lo primero que se aprende en la calle: si algo se traba, una patada.'],
  ['riel', 'Railways', 'Por ahí subían la leña del sol. Aguantan tu peso.'],
  ['marea', 'High Tide', 'En Undertoll todo está al rojo hasta que sube el agua. Lo que arde y se moja, se quiebra.'],
  ['sello', 'Trials', 'Salas clausuradas donde se imprimía el fanzine. En cada una quedó una hoja.'],
  ['cristal', 'Juramentos', 'Promesas que uno se hace antes de subir. Cuestan, pero cuentan.'],
  ['infinito', 'Sin fin', 'Dicen que hay una torre sin punta. Mientras haya luz, crece.'],
];

export type Fin = 'gano' | 'murio' | 'tiempo';
const CAIDAS = ['Te bajaron, no te callaron. Al pie del castillo ya hay alguien esperándote con la puerta abierta.', 'Mañana también es hoy: volvé a subir.', 'Los carteles dicen que perdiste. Los carteles también decían que no existías.'];
export const TITULO_FIN: Record<Fin, string> = { gano: 'SE CAYÓ EL SOL', murio: 'TE BAJARON', tiempo: 'CORTARON EL APAGÓN' };
/** Qué pasó, contado. `n` hace rotar las frases de una caída. */
export const cierre = (fin: Fin, clase: ClaseId, infinito: boolean, n = 0): string => (fin === 'gano' ? OFICIO[clase].final : infinito ? 'Se acabó la luz. La torre sigue subiendo y los carteles también.' : fin === 'tiempo' ? 'La luna no aguantó sola. Vuelve el mediodía, vuelven los carteles y vos también.' : CAIDAS[n % CAIDAS.length]);
/** Las salas, por su nombre de adentro. Las usa el museo y sirven para hablar de ellas. */
export const NOMBRE_SALA: Record<string, string> = {
  aldea: 'SMALL HOURS', mercado: 'STAIRCASE MARKET', mano: 'HELPING HAND', zigurat: 'STEP BY STEP', caverna: 'STILL WATER', geoda: 'GEODE', islas: 'LOOSE ENDS', loma: 'SECOND WIND', galeon: 'HULL HOUSE', atalaya: 'LANTERN',
  raiz: 'TAPROOT', zaguan: 'FOYER', cocina: 'KITCHEN', chimenea: 'CHIMNEY', cuba: 'MELTING POT', sangradera: 'TAP ROOM', fundicion: 'FOUNDRY', martillos: 'HAMMER TIME', cornisa: 'LEDGE', crisol: 'CRUCIBLE', comedor: 'MESS HALL', arenaFragua: 'ANVIL',
  organo: 'PIPE DREAM', puenteRoto: 'BROKEN BRIDGE', galeria: 'WIND TUNNEL', campanario: 'BELFRY', salonColgante: 'HANGOUT', cano: 'DRAINPIPE', azotea: 'ROOFTOP', arenaViento: 'HEADWIND',
  noria: 'WATER WHEEL', acequia: 'CANAL', cisterna: 'CISTERN', valvulas: 'PRESSURE POINT', esclusas: 'LOCKDOWN', acueducto: 'AQUEDUCT', sumidero: 'SINKHOLE', rebosadero: 'SPILLWAY', banos: 'BATHHOUSE', arenaTemple: 'DEEP END',
  telar: 'LOOM ROOM', reloj: 'CLOCKWORK', agujas: 'NEEDLES', hojas: 'BLADE RUN', vaina: 'SCABBARD', rendija: 'TIGHT SQUEEZE', granTajo: 'CHASM', biblioteca: 'LIBRARY', arenaFilo: 'SUNDIAL', cima: 'SUMMIT',
  torreon: 'ROCK BOTTOM', callejon: 'WALL STREET', trebol: 'LUCKY BREAK', estrella: 'STAR-CROSSED', caracol: 'DOUBLE BACK', quebrada: 'CROOKED MILE', medialuna: 'HALF MOON', panal: 'HONEY TRAP', caida: 'FREEFALL', escalinata: 'STAIRWAY', ramaPuente: 'SIDE BRIDGE', ramaPozo: 'WELL', ramaPasillo: 'SIDE HALL', ramaDucto: 'VENT', horqueta: 'FORK', nudo: 'KNOT', selloAire: 'AIR SEAL', selloRiel: 'RAIL SEAL', selloCadena: 'CHAIN SEAL',
  ...NOMBRES_NUEVOS,
};
export const NOMBRE_REGION = { fragua: 'EMBERHOLD', viento: 'WINDWARD', temple: 'UNDERTOLL', filo: 'LASTLIGHT' } as const;

/** Lo que guarda el cuaderno: enemigos vencidos por su clave, `hoja1`… y `prologo`. */
export const APUNTES: ReadonlySet<string> = new Set<string>(['prologo', ...HERRAMIENTAS.map((h) => h.k), ...HOJAS.map((_, i) => `hoja${i + 1}`)]);
/** La próxima hoja que falta encontrar, o null si ya están todas. */
export const hojaNueva = (cuaderno: readonly string[]): string | null => { const i = HOJAS.findIndex((_, k) => !cuaderno.includes(`hoja${k + 1}`)); return i < 0 ? null : `hoja${i + 1}`; };
/** Los mundos: nombre, qué se siente adentro, la regla en pocas palabras (se ve antes de cruzar) y la ayuda, que se cuenta la primera vez. Después, quién manda, qué decretó y qué dice la gente cuando sale de la jaula. */
export const MUNDO: Record<LienzoId, { nombre: string; animo: string; regla: string; ayuda: string; tirano: string; decreto: string; libre: string }> = {
  alba: { nombre: 'DAYBREAK', animo: 'mediodía', regla: 'El castillo de siempre', ayuda: 'Acá las cosas pesan lo que pesan. Aprovechá.', tirano: 'EVERDAY', decreto: 'Prohibida la noche.', libre: 'Buenas noches. ¡Buenas noches!' },
  maqueta: { nombre: 'DOLLHOUSE', animo: 'curiosidad', regla: 'Bloques apilados por todos lados · curar rinde menos', ayuda: 'Rompé las torres de bloques: cada una devuelve impulso. Alguien ordenó esta casa y se va a enojar.', tirano: 'MOTHER MAY I', decreto: 'Cada quien en su cuarto y con la ropa que le tocó.', libre: '¡Me voy a sentar donde quiera!' },
  tinta: { nombre: 'INKWELL', animo: 'rabia', regla: 'Cada baja salpica a los de al lado · todos van más rápido', ayuda: 'Juntalos y matá al del medio: la tinta hace el resto. Los tinteros también salpican.', tirano: 'REDACTOR IN CHIEF', decreto: 'Queda prohibida toda palabra que no sea “sí”.', libre: '¡No! ¡No! ¡Qué lindo es decir que no!' },
  ps1: { nombre: 'SAVE ROOM', animo: 'miedo', regla: 'No se ve lejos · pegan más fuerte · curar rinde más', ayuda: 'Se mueven lento, pero salen de la niebla. Los cajones guardan con qué curarte.', tirano: 'GAME WARDEN', decreto: 'Nadie sale. Quien salga, vuelve a empezar.', libre: '¡Encontré la salida! ¡Había salida!' },
  roja: { nombre: 'BLOOD MASS', animo: 'furor', regla: 'Pegás más y te pegan más · las bajas dan tiempo', ayuda: 'Retroceder es peor. Las barricas los tiran para atrás y a vos te curan.', tirano: 'COUNT ME IN', decreto: 'El impuesto se paga en gotas.', libre: '¡No me debe nadie nada!' },
  medianoche: { nombre: 'MIDNIGHT 98', animo: 'melancolía', regla: 'Los enemigos van lento · pegás un poco menos', ayuda: 'Hay tiempo para leer cada golpe: es la sala para devolverlos. Un despertador los deja quietos.', tirano: 'NIGHT MANAGER', decreto: 'Se sueña de nueve a cinco y con autorización.', libre: 'Soñé algo que no estaba en la lista.' },
  damero: { nombre: 'CHECKMATE', animo: 'vértigo', regla: 'Casi no pesás · el estilo vale más', ayuda: 'Un salto dura el doble y te ven venir. Los peones caen en ocho direcciones.', tirano: 'PAWNBROKER', decreto: 'Los peones van adelante. Siempre.', libre: '¡Llegué al otro lado! ¿Ahora qué soy?' },
  cuento: { nombre: 'STORYBOOK', animo: 'calma', regla: 'Curar rinde mucho más · pegás un poco menos', ayuda: 'Es el lugar para recuperar tiempo. Los hongos te lanzan: pisalos.', tirano: 'ONCE UPON A TYRANT', decreto: 'Sonreír es obligatorio. Los finales ya están escritos.', libre: '¡Arranquen la última página!' },
  crepusculo: { nombre: 'LAST LIGHT', animo: 'nostalgia', regla: 'El reloj corre a la mitad · curar rinde menos', ayuda: 'Por una vez no hay apuro. Los faroles guardan un poco de tarde.', tirano: 'GOLDEN HOARDER', decreto: 'El atardecer es propiedad privada.', libre: 'Mirá. Mirá qué lindo. Es de todos.' },
  verde: { nombre: 'SICK DAY', animo: 'asco', regla: 'Cada baja contagia · el reloj corre más rápido', ayuda: 'El que muere enferma a los que tiene cerca. Rompé un frasco y pasa lo mismo.', tirano: 'DOCTORS ORDERS', decreto: 'Pensar es un síntoma. Tome dos y no llame.', libre: '¡No estaba enfermo! ¡Tenía razón!' },
  sol: { nombre: 'HIGH NOON', animo: 'euforia', regla: 'Todos van más rápido, vos también', ayuda: 'No frenes nunca. Los barriles revientan en cadena.', tirano: 'LONG ARM', decreto: 'A la sombra, nadie. Y manos donde las vea.', libre: '¡Corran! ¡Es gratis!' },
  taller: { nombre: 'WORKSHOP', animo: 'foco', regla: 'Golpes críticos sin mejora · te pegan un poco más', ayuda: 'Uno de cada cinco golpes entra de lleno. La tiza borra los disparos.', tirano: 'MICROMANAGER', decreto: 'Se dibuja por dentro de la línea. La línea la pone él.', libre: '¡Me salí! ¡Me salí de la línea!' },
};
/** Lo que se pinta en las paredes y se grita por el camino. */
export const PINTADAS = ['NO KINGS, NO NOON', 'LIGHTS OUT', 'DRAW OUTSIDE THE LINES', 'SLEEP IS RESISTANCE', 'ONE WORLD, MANY HANDS', 'ERASE THE BORDER', 'COLOR IS NOT A CRIME', 'NIGHT BELONGS TO US'] as const;

/** Lo que presta cada reino mientras se está adentro. */
export const UTILES: Record<Exclude<LienzoId, 'alba'>, { nombre: string; texto: string }> = {
  maqueta: { nombre: 'SNIP', texto: 'Recorta lo que tenés enfrente, también los disparos.' },
  tinta: { nombre: 'BROAD STROKE', texto: 'Una pincelada con vos adentro: atraviesa enemigos sin que te toquen.' },
  ps1: { nombre: 'SAVE POINT', texto: 'Guardá el lugar. Usalo otra vez para volver: revientan los dos lados.' },
  roja: { nombre: 'LAST ROUND', texto: 'Llama a todos a tu lado. Cada uno que venga te devuelve un poco.' },
  medianoche: { nombre: 'NIGHTLIGHT', texto: 'Tres segundos de noche: todos van a paso de luna, vos no.' },
  damero: { nombre: 'KNIGHT MOVE', texto: 'Arriba y en diagonal: caés encima del que estés mirando.' },
  cuento: { nombre: 'GROWTH SPURT', texto: 'Una flor te sube de golpe y tira por el aire a los de al lado.' },
  crepusculo: { nombre: 'SECOND WIND', texto: 'Una ráfaga: los empuja a ellos para adelante y a vos para atrás.' },
  verde: { nombre: 'BAD MEDICINE', texto: 'Un frasco que se rompe donde mires y enferma el piso.' },
  sol: { nombre: 'BURNING QUESTION', texto: 'Una lupa: quema en línea recta mientras apuntes.' },
  taller: { nombre: 'RUBOUT', texto: 'Borra disparos, marcas y ondas. Lo borrado vuelve como tiempo.' },
};
