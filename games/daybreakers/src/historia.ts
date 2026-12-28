// La historia, entera y en un solo lugar: menús, HUD, presentaciones y resultados leen de acá. Un sistema nuevo se explica desde esta historia o no entra.
// Nombres propios en inglés y sin artículo de ningún idioma («Gatekeeper»); lo que se explica, en español.
//
// El canon. El pueblo le pidió un día más al sol y el castillo rezó por todos: con el martillo, con el viento, con la campana y con la vela. Rezó tanto que el sol bajó a escuchar, y ya no lo dejaron irse.
// Desde entonces siempre es mediodía. De tanto rezo a las cosas más grandes se les prendió un alma: son los jefes, y lo único que saben hacer es cuidarlo.
// Las criaturas que vivían de noche se quedaron sin noche. No duermen, no descansan y el sol se les fue metiendo adentro: por eso, al caer, lo devuelven.
// La luna quedó afuera, partida en dos. Cada tanto se va cerrando sobre el sol: ese eclipse es el reloj. Si se cierra sola, se vuelve a quebrar, sale el mediodía y el castillo cambia los cuartos de lugar.
// El mundo era un solo dibujo. El mediodía secó el papel y lo partió en reinos: cada uno lo sigue dibujando otra mano, con su línea, su color y sus reglas. Los portales son las rasgaduras. De ahí el nombre: DRAWN APART (la carpeta, la dirección y la llave de guardado siguen siendo `daybreakers`).
// Los cinco le habían dado algo al sol para que aguantara: filo, fuego, cuerda, hilo y sombra. Suben a quitárselo y a cerrarle la luna encima. En la punta está Everday: el sol, trabado entre las dos mitades.
import { NOMBRES_NUEVOS } from './sim/lotes/indice.ts';
import type { ClaseId } from './sim/clases.ts';
import type { LienzoId } from './sim/lienzos.ts';
import type { Clave } from './sim/enemigos.ts';

export const TITULO = 'DRAWN APART', LEMA = 'El mundo era un solo dibujo. Ahora cada puerta da a otra mano.', LEMA_FIN = 'Por fin anocheció.';
export const PROLOGO: string[] = [
  'El pueblo le pidió un día más al sol. Para la cosecha, para la fiesta, para no despedirse todavía.',
  'El castillo rezó por todos: con el martillo, con el viento, con la campana y con la vela. Rezó tanto que el sol bajó a escuchar, y ya no lo dejaron irse.',
  'Desde entonces siempre es mediodía. Nadie duerme, nadie se despide y la fiesta sigue aunque ya nadie quiera bailar.',
  'De tanto rezo se les prendió un alma a la espada, a la veleta y a la campana, y ahora cuidan al sol. Los que vivían de noche se quedaron sin noche: llevan tanto sin dormir que ya no se acuerdan de cómo se hace.',
  'El mundo era un solo dibujo, hecho por una sola mano. Con tanto sol el papel se secó y se partió en reinos. Cada pedazo lo siguió dibujando otro, a su manera: cruzás una puerta y cambian los colores, las líneas y las reglas.',
  'La luna quedó afuera, partida en dos. Cada tanto junta fuerzas y se va cerrando, pero sola no aguanta: se vuelve a quebrar y otra vez es mediodía.',
  'Alguien tiene que estar arriba para trabarla. Subí antes de que termine el eclipse y, esta vez, cerrásela.',
];
export interface Oficio { nombre: string; /** Cómo se lo nombra en una frase. */ el: string; /** Lo que le dio al sol y ahora le quita. */ puso: string; frase: string; historia: string; final: string }
export const OFICIO: Record<ClaseId, Oficio> = {
  cazador: { nombre: 'EDGEWISE', el: 'Edgewise', puso: 'EL FILO', frase: 'Les sacó filo a los rayos. Corta de cerca, desvía y se engancha.',
    historia: 'Le pidieron que el sol cortara la niebla y se pasó una semana con la piedra. Ahora la luz tiene canto y todo lo que toca queda marcado. Sube con el sable que usó de prueba.',
    final: 'Les pasó la piedra al revés hasta que los rayos dejaron de cortar. Después se sentó a mirar algo que casi no recordaba: una sombra larga.' },
  artillera: { nombre: 'FIREBRAND', el: 'Firebrand', puso: 'EL FUEGO', frase: 'Le dio leña al sol. Vuela con sus propias explosiones.',
    historia: 'Cuidaba el horno y, en las fiestas, tiraba los cohetes. Cuando el sol empezó a cansarse, lo alimentó. Como la fiesta no se acaba, los cohetes tampoco.',
    final: 'Cerró el tiro del horno y esperó. Las brasas tardaron en entender. Cuando se apagó la última, guardó un cohete para la próxima fiesta, una que sí se acabe.' },
  pendulo: { nombre: 'CLOCKWISE', el: 'Clockwise', puso: 'LA CUERDA', frase: 'Le dio cuerda al mediodía. Lanza la rueda, la hace rebotar y va tras ella.',
    historia: 'Preguntó dónde iba el tope de la cuerda y le dijeron que no llevaba. Sube con una rueda sacada de la máquina: sin ella, el mediodía ya atrasa un poco.',
    final: 'Le sacó la última rueda y contó los golpes en voz alta. Después del último no hubo otro. Nunca le había gustado tanto un silencio.' },
  hilandera: { nombre: 'LOOMINARY', el: 'Loominary', puso: 'EL HILO', frase: 'Amarró el sol al castillo con su propia luz. Tiende su camino y cose enemigos.',
    historia: 'Hiló un rayo, después otro, y con esos dos ató el sol a la torre. Es la única que sabe dónde quedó la punta del hilo.',
    final: 'Encontró la punta del hilo y jaló. El nudo se fue soltando, vuelta por vuelta, y con la hebra que sobró le cosió las dos mitades a la luna.' },
  veladora: { nombre: 'WICKED', el: 'Wicked', puso: 'LA SOMBRA', frase: 'Escondió la sombra del sol. Planta velas, cierra el círculo y cambia de lugar con ellas.',
    historia: 'Velaba a los muertos y le pidieron velar a la noche. Guardó la sombra del sol debajo del castillo, con tres velas encima, y prometió no contarlo. Desde entonces la oye rascar.',
    final: 'Apagó las velas con los dedos, una por una. En la última alguien sopló con ella. La sombra salió despacio, como quien estuvo mucho tiempo acostado, y le dio las gracias.' },
};
/** Se lee cuando los cinco terminaron su parte. */
export const FINAL = ['Sin filo, sin fuego, sin cuerda, sin hilo y con su sombra de vuelta, el sol se fue como se van los que se quedaron de más: pidiendo perdón y rápido.', 'Esa noche hubo grillos. A la mañana siguiente el pan estaba duro y alguien dijo «ayer». Hacía mucho que nadie usaba esa palabra.', 'El castillo no sabe hacer otra cosa que rezar, así que por si acaso los cinco siguen subiendo.'];


/** Primero las criaturas de la noche y al final los que guardan la subida. */
export const HERRAMIENTAS: { k: Clave; nombre: string; texto: string; jefe?: boolean }[] = [
  { k: 'enjambre', nombre: 'SHEARLING', texto: 'Un duende de los que salían de noche. Se quedó sin noche, así que anda tapado del sol y con media tijera de podar en cada mano.' },
  { k: 'tirador', nombre: 'HOCUS FOCUS', texto: 'Un hechicero que junta el mediodía con una lupa hasta que quema. Con el sol siempre arriba, nunca se queda sin hechizos.' },
  { k: 'guardian', nombre: 'GATEKEEPER', texto: 'El caballero que cuidaba la puerta. Sin noche no hay descanso, ni para los huesos: se la llevó puesta y pega con la llave. De espaldas se le ve la cerradura.' },
  { k: 'vigia', nombre: 'BLIND SPOT', texto: 'Un murciélago que se quedó ciego de tanto mediodía. Se vendó los ojos y busca a gritos. Cuando te encuentra, el grito quema.' },
  { k: 'plomada', nombre: 'DEAD LEVEL', texto: 'Venía de noche a medirle la hora a cada quien. Como la noche no llega, mide alturas. La tuya ya la tiene.' },
  { k: 'zarza', nombre: 'THORNADO', texto: 'Se acostó a descansar en el claustro y el rosal le creció encima. Ya no se sabe cuál de los dos camina.' },
  { k: 'arpia', nombre: 'HARPOON', texto: 'Dormía en la torre más alta y cazaba al caer la tarde. La tarde no cae, así que cae ella, con las garras por delante.' },
  { k: 'mortero', nombre: 'TROLL TOLL', texto: 'Cobraba el paso en el puente. El sol lo agarró a medio camino de ser piedra, y ahora cobra con lo que tiene a mano.' },
  { k: 'anguila', nombre: 'EEL OMEN', texto: 'Nada por las cisternas, donde todavía queda algo de oscuro. Verla es de mala suerte: quiere decir que ya te vio.' },
  { k: 'rondana', nombre: 'RAILBITER', texto: 'Con la luna entera volvía a ser persona. La luna está partida en dos. Mientras tanto corre por los rieles y muerde a quien se los pise.' },
  { k: 'muela', nombre: 'BULL RUSH', texto: 'Vivía en un laberinto a oscuras y se sabía cada vuelta. Con tanta luz se le olvidó doblar.' },
  { k: 'devana', nombre: 'HIGHSTRUNG', texto: 'Vive colgada de un hilo y con los nervios de punta. Cose a los demás para que nadie se los toque.' },
  { k: 'alfil', nombre: 'CROSSED BISHOP', texto: 'Solo sabe caminar en diagonal, y no por gusto: así lo dibujaron. Si ves la línea en el piso, no te quedes a leerla.' },
  { k: 'tintero', nombre: 'INK TANK', texto: 'Un tintero que se cansó de mojar plumas. Lo que tira no se borra, y si lo rompés se derrama en tres.' },
  { k: 'gota', nombre: 'BLOT', texto: 'Una mancha que no se quiso secar.' },
  { k: 'estatica', nombre: 'BAD RECEPTION', texto: 'Vive en un aparato viejo y nunca está donde lo ves. Un segundo antes, la nieve avisa dónde va a salir.' },
  { k: 'sahumador', nombre: 'SECONDHAND SMOKE', texto: 'Seguía una procesión y la procesión se fue. Gira el incensario para que nadie se le acerque; nunca pensó que le fueran a caer de arriba.' },
  { k: 'rezagado', nombre: 'LAGGARD', texto: 'Hace todo lo que hacés, un rato después. No es rápido. No le hace falta: alguna vez vas a frenar.' },
  { k: 'seta', nombre: 'SPORE LOSER', texto: 'Perdió una carrera hace años y desde entonces tose encima de los que corren. El sombrero, eso sí, es de los mejores para saltar.' },
  { k: 'armazon', nombre: 'KNOCK KNOCK', texto: 'El muñeco de madera con el que alguien aprendió a dibujar gente. Se cae a pedazos enseguida y se vuelve a armar si lo dejás solo.' },
  { k: 'guiverno', nombre: 'WYRM WELCOME', texto: 'Dormía en la pared del norte, donde nunca daba el sol. Ahora da en todas. Duerme poco, y al que se asoma por la ventana lo recibe calentito.' },
  { k: 'desvelado', nombre: 'STANDSTILL', texto: 'De día era piedra y de noche volaba. Ahora siempre es de día. Mientras la mirás, es piedra; cuando no, se acuerda.' },
  { k: 'coro', nombre: 'UNSUNG', texto: 'Tres fantasmas y un solo cancionero. Llevan una eternidad con la misma canción de cuna y nadie se duerme. Su voz corre a ras del piso.' },
  { k: 'ratero', nombre: 'SECOND HAND', texto: 'Los segundos que perdés no se pierden: los junta él. Duerme con el gorro puesto por si acaso, y con un ojo en la bolsa.' },
  { k: 'gato', nombre: 'CATNAP', texto: 'Nadie en el castillo logró dormirse desde que el sol se detuvo. A nadie se le ocurrió avisarle al gato.' },
  { k: 'nodriza', nombre: 'CRADLEGRAVE', texto: 'Acostaba a los muertos y les apagaba la luz. Esta no la puede apagar, así que los está levantando a todos.' },
  { k: 'fraguador', nombre: 'HILTBORN', jefe: true, texto: 'La espada que nadie pudo sacar del yunque. Le rezaron tanto que se hizo dos puños y un martillo, y ahora es ella la que elige.' },
  { k: 'veleta', nombre: 'VANEGLORY', jefe: true, texto: 'La veleta de la torre alta. Como el sol no se mueve, no tiene a dónde mirar. Se mira a sí misma.' },
  { k: 'campana', nombre: 'BELLADONNA', jefe: true, texto: 'La campana que tocaba la hora de dormir. La hundieron para no oírla y abajo, a oscuras, floreció.' },
  { k: 'astro', nombre: 'SUNDERED', jefe: true, texto: 'El primer sol que atraparon. No aguantó: se partió al enfriarse. Los pedazos que juntás son suyos.' },
  { k: 'nucleo', nombre: 'PACEMAKERS', jefe: true, texto: 'Las tres pesas que mantienen abierta a la luna. Laten para que no pase el tiempo.' },
  { k: 'dia', nombre: 'EVERDAY', jefe: true, texto: 'El sol, trabado entre las dos mitades de la luna. Tampoco él se acuerda de quién no lo deja irse.' },
];
/** Hojas que los cinco dejaron en las salas selladas. Se encuentran en orden, una por prueba. */
export const HOJAS: { de: string; texto: string }[] = [
  { de: 'Encargo', texto: '«Un (1) día más. Que alcance para la cosecha y para la fiesta.» Abajo, con otra letra: «¿Cuánto más?» Y más abajo: «Que sobre.»' },
  { de: 'Firebrand', texto: 'El primero se nos rajó al enfriar. Lo tapamos con una manta y lo subimos por la escalera de atrás. No le digan a nadie que ya lo habíamos intentado.' },
  { de: 'Clockwise', texto: 'Pregunté dónde va el tope de la cuerda. Dicen que no lleva. Lo anoto acá por si alguien lo lee. Lo anoto acá por si alguien lo lee.' },
  { de: 'Loominary', texto: 'Dos nudos: uno en la torre, otro en él. Tiró fuerte la primera tarde. La segunda, menos. Ya no hubo tercera tarde.' },
  { de: 'Edgewise', texto: 'Me dijeron que un día con filo pasa más rápido. Lleva una semana pasando.' },
  { de: 'Sin firma', texto: 'La campana tocó la hora de dormir. Nadie se fue. A la tercera vez la mandaron al fondo de la cisterna. Hoy volvió a tocar, pero desde abajo.' },
  { de: 'Sin firma', texto: 'La puerta del patio se paró y se fue a dar una vuelta. Creímos que era una broma. Hoy también. Hoy también.' },
  { de: 'Con tu letra', texto: 'Si encontrás esto, ya subiste antes. No te acordás porque fue hoy. Entrá por donde puedas y cerrale la luna: es lo único que no probamos.' },
];
/** Por qué el juego funciona como funciona: [icono, nombre, explicación]. */
export const REGLAS: [string, string, string][] = [
  ['reloj', 'Countdown', 'Es la luz que la luna todavía no tapó. A cada criatura se le metió un poco de sol adentro: al vencerla, lo recuperás.'],
  ['castillo', 'Shuffle', 'Cuando vuelve el mediodía, el castillo cambia los cuartos de lugar para que nadie se aprenda el camino.'],
  ['nivel', 'Level Ups', 'Cuanto mejor peleás, más se calienta tu arma. Al rojo, la volvés a templar: en bruto, templada o de luz.'],
  ['altar', 'Shrines', 'Altares que siguen prendidos aunque ya nadie les pida nada. Cobran en luz.'],
  ['impulso', 'Flow', 'Quien no repite el gesto pelea mejor y más rápido.'],
  ['mediodia', 'Golden Hour', 'A veces la pelea sale tan bien que el sol se queda mirando. Mientras mira, la luna no avanza.'],
  ['derrumbe', 'Masterpieces', 'Dos mejoras que encajan. Cada oficio exigía una antes de dar el título.'],
  ['caldero', 'Hotpot', 'Colada que nadie llegó a verter. Sigue hirviendo: no hay noche que la enfríe. Pateásela a otro.'],
  ['e-tinaja', 'Sunjar', 'Tinajas donde guardaban la luz que sobraba. Alguien pensaba usarla.'],
  ['e-gong', 'Ceasefire', 'El gong del descanso. Es lo más parecido a dormir que les queda: se quedan quietas, aunque sea un momento.'],
  ['e-guardian', 'Overgrown', 'Algunos llevan tanto sin dormir que siguieron creciendo. Se ganaron un nombre propio. Si los acostás, dejan una mejora.'],
  ['castillo', 'Room Service', 'A veces el castillo cambia más que los cuartos: les quita el peso, les apaga la luz o los llena de invitados.'],
  ['don', 'Doorstep', 'El pueblo no se anima a subir, pero siempre hay algo en la puerta para quien sí. Se lleva uno solo.'],
  ['patada', 'Kickstart', 'Lo primero que se aprende en un taller: si algo se traba, una patada.'],
  ['riel', 'Railways', 'Por ahí subían la leña del sol. Aguantan tu peso.'],
  ['marea', 'High Tide', 'En Undertoll todo está al rojo hasta que sube el agua. Lo que arde y se moja, se quiebra.'],
  ['sello', 'Trials', 'Salas selladas donde cada uno rindió su examen. En cada una quedó una hoja del cuaderno.'],
  ['cristal', 'Juramentos', 'Promesas que uno se hace antes de subir. Cuestan, pero cuentan.'],
  ['infinito', 'Sin fin', 'Dicen que hay una torre sin punta. Mientras haya luz, crece.'],
];

export type Fin = 'gano' | 'murio' | 'tiempo';
const CAIDAS = ['Te levantás al pie del castillo. Sigue siendo mediodía.', 'No pasa nada: mañana también es hoy.', 'Cuando abrís los ojos, el castillo ya cambió los cuartos de lugar.'];
export const TITULO_FIN: Record<Fin, string> = { gano: 'ANOCHECIÓ', murio: 'CAÍSTE', tiempo: 'VOLVIÓ EL MEDIODÍA' };
/** Qué pasó, contado. `n` hace rotar las frases de una caída. */
export const cierre = (fin: Fin, clase: ClaseId, infinito: boolean, n = 0): string => (fin === 'gano' ? OFICIO[clase].final : infinito ? 'Se acabó la luz. La torre sigue subiendo sin vos.' : fin === 'tiempo' ? 'La luna se cerró sola, no aguantó y se volvió a quebrar.' : CAIDAS[n % CAIDAS.length]);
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
/** Los mundos: nombre, qué se siente adentro, la regla en pocas palabras (se ve antes de cruzar) y la ayuda, que se cuenta la primera vez. */
export const MUNDO: Record<LienzoId, { nombre: string; animo: string; regla: string; ayuda: string }> = {
  alba: { nombre: 'DAYBREAK', animo: 'mediodía', regla: 'El castillo de siempre', ayuda: 'Acá las cosas pesan lo que pesan. Aprovechá.' },
  maqueta: { nombre: 'DOLLHOUSE', animo: 'curiosidad', regla: 'Tinajas por todos lados · curar rinde menos', ayuda: 'Rompé lo que encuentres: cada tinaja devuelve impulso. Alguien ordenó esta casa y se va a enojar.' },
  tinta: { nombre: 'INKWELL', animo: 'rabia', regla: 'Cada baja salpica a los de al lado · todos van más rápido', ayuda: 'Juntalos y matá al del medio: la tinta hace el resto.' },
  ps1: { nombre: 'SAVE ROOM', animo: 'miedo', regla: 'No se ve lejos · pegan más fuerte · curar rinde más', ayuda: 'Se mueven lento, pero salen de la niebla. Escuchalos antes de verlos y quedate cerca de la luz.' },
  roja: { nombre: 'BLOOD MASS', animo: 'furor', regla: 'Pegás más y te pegan más · las bajas dan tiempo', ayuda: 'Retroceder es peor. Cada baja cierra lo que te abrió la anterior.' },
  medianoche: { nombre: 'MIDNIGHT 98', animo: 'melancolía', regla: 'Los enemigos van lento · pegás un poco menos', ayuda: 'Hay tiempo para leer cada golpe: es la sala para devolverlos justo a tiempo.' },
  damero: { nombre: 'CHECKMATE', animo: 'vértigo', regla: 'Casi no pesás · el estilo vale más', ayuda: 'Un salto dura el doble y te ven venir. Cambiá de rumbo en el aire con el impulso.' },
  cuento: { nombre: 'STORYBOOK', animo: 'calma', regla: 'Curar rinde mucho más · pegás un poco menos', ayuda: 'Es el lugar para recuperar tiempo. Los hongos te lanzan: pisalos.' },
  crepusculo: { nombre: 'LAST LIGHT', animo: 'nostalgia', regla: 'El reloj corre a la mitad · curar rinde menos', ayuda: 'Por una vez no hay apuro. Buscá el camino alto y el sello que nadie busca.' },
  verde: { nombre: 'SICK DAY', animo: 'asco', regla: 'Cada baja contagia · el reloj corre más rápido', ayuda: 'El que muere enferma a los que tiene cerca. Empezá por los débiles.' },
  sol: { nombre: 'HIGH NOON', animo: 'euforia', regla: 'Todos van más rápido, vos también', ayuda: 'No frenes nunca. La velocidad es daño, estilo y distancia.' },
  taller: { nombre: 'WORKSHOP', animo: 'foco', regla: 'Golpes críticos sin mejora · te pegan un poco más', ayuda: 'Uno de cada cinco golpes entra de lleno. Elegí bien a quién.' },
};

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
