// La historia, entera y en un solo lugar: menús, HUD, presentaciones y resultados leen de acá. Un sistema nuevo se explica desde esta historia o no entra.
// Nombres propios en inglés con artículo en español («el Gatekeeper»); lo que se explica, en español.
//
// El canon. El pueblo le pidió un día más al sol y el castillo rezó por todos: con el martillo, con el viento, con la campana y con la vela. Rezó tanto que el sol bajó a escuchar, y ya no lo dejaron irse.
// Desde entonces siempre es mediodía. De tanto rezo a las cosas se les prendió un alma: son las reliquias, y lo único que saben hacer es cuidarlo.
// La luna quedó afuera, partida en dos. Cada tanto se va cerrando sobre el sol: ese eclipse es el reloj. Si se cierra sola, se vuelve a quebrar, sale el mediodía y el castillo cambia los cuartos de lugar.
// Lo que soñaba la noche se metió por las grietas: esas son las criaturas de luna. No defienden a nadie; buscan dónde dormir.
// Los cinco le habían dado algo al sol para que aguantara: filo, fuego, cuerda, hilo y sombra. Suben a quitárselo y a cerrarle la luna encima. En la punta está el Everday: el sol, trabado entre las dos mitades.
import type { ClaseId } from './sim/clases.ts';
import type { Clave } from './sim/enemigos.ts';

export const TITULO = 'DAYBREAKERS', LEMA = 'Siempre es mediodía.', LEMA_FIN = 'Por fin anocheció.';
export const PROLOGO: string[] = [
  'El pueblo le pidió un día más al sol. Para la cosecha, para la fiesta, para no despedirse todavía.',
  'El castillo rezó por todos: con el martillo, con el viento, con la campana y con la vela. Rezó tanto que el sol bajó a escuchar, y ya no lo dejaron irse.',
  'Desde entonces siempre es mediodía. Nadie duerme, nadie se despide y la fiesta sigue aunque ya nadie quiera bailar.',
  'De tanto rezo se les prendió un alma a las cosas: a las puertas, a las campanas, a las tijeras. Lo único que saben hacer es cuidar al sol.',
  'La luna quedó afuera, partida en dos. Cada tanto junta fuerzas y se va cerrando, pero sola no aguanta: se vuelve a quebrar y otra vez es mediodía.',
  'Alguien tiene que estar arriba para trabarla. Subí antes de que termine el eclipse y, esta vez, cerrásela.',
];
export interface Oficio { nombre: string; /** Cómo se lo nombra en una frase. */ el: string; /** Lo que le dio al sol y ahora le quita. */ puso: string; frase: string; historia: string; final: string }
export const OFICIO: Record<ClaseId, Oficio> = {
  cazador: { nombre: 'EL EDGEWISE', el: 'el Edgewise', puso: 'EL FILO', frase: 'Les sacó filo a los rayos. Corta de cerca, desvía y se engancha.',
    historia: 'Le pidieron que el sol cortara la niebla y se pasó una semana con la piedra. Ahora la luz tiene canto y todo lo que toca queda marcado. Sube con el sable que usó de prueba.',
    final: 'Les pasó la piedra al revés hasta que los rayos dejaron de cortar. Después se sentó a mirar algo que casi no recordaba: una sombra larga.' },
  artillera: { nombre: 'LA FIREBRAND', el: 'la Firebrand', puso: 'EL FUEGO', frase: 'Le dio leña al sol. Vuela con sus propias explosiones.',
    historia: 'Cuidaba el horno y, en las fiestas, tiraba los cohetes. Cuando el sol empezó a cansarse, lo alimentó. Como la fiesta no se acaba, los cohetes tampoco.',
    final: 'Cerró el tiro del horno y esperó. Las brasas tardaron en entender. Cuando se apagó la última, guardó un cohete para la próxima fiesta, una que sí se acabe.' },
  pendulo: { nombre: 'EL CLOCKWISE', el: 'el Clockwise', puso: 'LA CUERDA', frase: 'Le dio cuerda al mediodía. Lanza la rueda, la hace rebotar y va tras ella.',
    historia: 'Preguntó dónde iba el tope de la cuerda y le dijeron que no llevaba. Sube con una rueda sacada de la máquina: sin ella, el mediodía ya atrasa un poco.',
    final: 'Le sacó la última rueda y contó los golpes en voz alta. Después del último no hubo otro. Nunca le había gustado tanto un silencio.' },
  hilandera: { nombre: 'LA LOOMINARY', el: 'la Loominary', puso: 'EL HILO', frase: 'Amarró el sol al castillo con su propia luz. Tiende su camino y cose enemigos.',
    historia: 'Hiló un rayo, después otro, y con esos dos ató el sol a la torre. Es la única que sabe dónde quedó la punta del hilo.',
    final: 'Encontró la punta del hilo y jaló. El nudo se fue soltando, vuelta por vuelta, y con la hebra que sobró le cosió las dos mitades a la luna.' },
  veladora: { nombre: 'LA WICKED', el: 'la Wicked', puso: 'LA SOMBRA', frase: 'Escondió la sombra del sol. Planta velas, cierra el círculo y cambia de lugar con ellas.',
    historia: 'Velaba a los muertos y le pidieron velar a la noche. Guardó la sombra del sol debajo del castillo, con tres velas encima, y prometió no contarlo. Desde entonces la oye rascar.',
    final: 'Apagó las velas con los dedos, una por una. En la última alguien sopló con ella. La sombra salió despacio, como quien estuvo mucho tiempo acostado, y le dio las gracias.' },
};
/** Se lee cuando los cinco terminaron su parte. */
export const FINAL = ['Sin filo, sin fuego, sin cuerda, sin hilo y con su sombra de vuelta, el sol se fue como se van los que se quedaron de más: pidiendo perdón y rápido.', 'Esa noche hubo grillos. A la mañana siguiente el pan estaba duro y alguien dijo «ayer». Hacía mucho que nadie usaba esa palabra.', 'El castillo no sabe hacer otra cosa que rezar, así que por si acaso los cinco siguen subiendo.'];


/** Primero las reliquias, después lo que salió de la noche y al final los que guardan la subida. */
export const HERRAMIENTAS: { k: Clave; nombre: string; texto: string; jefe?: boolean }[] = [
  { k: 'enjambre', nombre: 'EL SHEARLING', texto: 'Una tijera de podar que aprendió a caminar sobre sus propias hojas. Caza encorvada y en grupo.' },
  { k: 'tirador', nombre: 'EL WINDBAG', texto: 'Un fuelle con patas de gallo. Toma aire, abre las tapas y te escupe lo que tenga adentro. Nunca se calla.' },
  { k: 'guardian', nombre: 'EL GATEKEEPER', texto: 'Un pedazo de muralla que se levantó a cuidar su propia puerta. La carga a todos lados. De espaldas se le ve la cerradura.' },
  { k: 'vigia', nombre: 'EL TIPPING POINT', texto: 'La balanza donde el castillo pesaba las culpas. Mientras duda, se inclina. Cuando se nivela, ya decidió.' },
  { k: 'plomada', nombre: 'EL DEAD LEVEL', texto: 'Un plomo de albañil con corona. Decía qué estaba derecho; lo que no, lo empareja a su altura.' },
  { k: 'zarza', nombre: 'LA THORNADO', texto: 'El rosal del claustro. Con tanto sol no paró de crecer, y ahora las espinas le dan vueltas solas.' },
  { k: 'arpia', nombre: 'LA HARPOON', texto: 'Un arpón de la armería que quiso ver el cielo. Vuela bien. Aterrizar, solo contra algo.' },
  { k: 'mortero', nombre: 'EL MORTAR SIN', texto: 'La pila donde el pueblo dejaba sus pecados. Se llenó hace rato y los está devolviendo.' },
  { k: 'anguila', nombre: 'EL EEL OMEN', texto: 'Nada por las cisternas con una luz colgada delante. Verla es de mala suerte: quiere decir que ya te vio.' },
  { k: 'rondana', nombre: 'LA RAILBITER', texto: 'La garra que subía la leña por los rieles. Le quedó la costumbre de morder lo que encuentra en el camino.' },
  { k: 'muela', nombre: 'EL DAILY GRIND', texto: 'La piedra de afilar, siempre igual, todos los días, que además son el mismo. Embiste para variar.' },
  { k: 'devana', nombre: 'LA HIGHSTRUNG', texto: 'Una rueca hecha medusa. Ata a los demás con su hilo para que nadie se le vaya. Vive al borde.' },
  { k: 'desvelado', nombre: 'EL STANDSTILL', texto: 'La estatua de un santo que perdió la cabeza y se puso una luna. Mientras la mirás, es piedra.' },
  { k: 'coro', nombre: 'LOS UNSUNG', texto: 'Siete capuchas y nadie adentro. Cantan lo que la noche no llegó a cantar. Su voz corre a ras del piso.' },
  { k: 'nodriza', nombre: 'LA CRADLEGRAVE', texto: 'Una media luna en zancos que mece a los que no pueden dormir. Se despiertan todos.' },
  { k: 'fraguador', nombre: 'EL HILTBORN', jefe: true, texto: 'La espada que nadie pudo sacar del yunque. Le rezaron tanto que se hizo dos puños y un martillo, y ahora es ella la que elige.' },
  { k: 'veleta', nombre: 'LA VANEGLORY', jefe: true, texto: 'La veleta de la torre alta. Como el sol no se mueve, no tiene a dónde mirar. Se mira a sí misma.' },
  { k: 'campana', nombre: 'LA BELLADONNA', jefe: true, texto: 'La campana que tocaba la hora de dormir. La hundieron para no oírla y abajo, a oscuras, floreció.' },
  { k: 'astro', nombre: 'EL SUNDERED', jefe: true, texto: 'El primer sol que atraparon. No aguantó: se partió al enfriarse. Los pedazos que juntás son suyos.' },
  { k: 'nucleo', nombre: 'LOS PACEMAKERS', jefe: true, texto: 'Las tres pesas que mantienen abierta a la luna. Laten para que no pase el tiempo.' },
  { k: 'dia', nombre: 'EL EVERDAY', jefe: true, texto: 'El sol, trabado entre las dos mitades de la luna. Tampoco él se acuerda de quién no lo deja irse.' },
];
/** Hojas que los cinco dejaron en las salas selladas. Se encuentran en orden, una por prueba. */
export const HOJAS: { de: string; texto: string }[] = [
  { de: 'El encargo', texto: '«Un (1) día más. Que alcance para la cosecha y para la fiesta.» Abajo, con otra letra: «¿Cuánto más?» Y más abajo: «Que sobre.»' },
  { de: 'La Firebrand', texto: 'El primero se nos rajó al enfriar. Lo tapamos con una manta y lo subimos por la escalera de atrás. No le digan a nadie que ya lo habíamos intentado.' },
  { de: 'El Clockwise', texto: 'Pregunté dónde va el tope de la cuerda. Dicen que no lleva. Lo anoto acá por si alguien lo lee. Lo anoto acá por si alguien lo lee.' },
  { de: 'La Loominary', texto: 'Dos nudos: uno en la torre, otro en él. Tiró fuerte la primera tarde. La segunda, menos. Ya no hubo tercera tarde.' },
  { de: 'El Edgewise', texto: 'Me dijeron que un día con filo pasa más rápido. Lleva una semana pasando.' },
  { de: 'Sin firma', texto: 'La campana tocó la hora de dormir. Nadie se fue. A la tercera vez la mandaron al fondo de la cisterna. Hoy volvió a tocar, pero desde abajo.' },
  { de: 'Sin firma', texto: 'La puerta del patio se paró y se fue a dar una vuelta. Creímos que era una broma. Hoy también. Hoy también.' },
  { de: 'Con tu letra', texto: 'Si encontrás esto, ya subiste antes. No te acordás porque fue hoy. Entrá por donde puedas y cerrale la luna: es lo único que no probamos.' },
];
/** Por qué el juego funciona como funciona: [icono, nombre, explicación]. */
export const REGLAS: [string, string, string][] = [
  ['reloj', 'El Countdown', 'Es la luz que la luna todavía no tapó. Cada reliquia guarda un poco de sol adentro: al romperla, lo recuperás.'],
  ['castillo', 'El Shuffle', 'Cuando vuelve el mediodía, el castillo cambia los cuartos de lugar para que nadie se aprenda el camino.'],
  ['nivel', 'Los Level Ups', 'Cuanto mejor peleás, más se calienta tu arma. Al rojo, la volvés a templar: en bruto, templada o de luz.'],
  ['altar', 'Los Shrines', 'Altares que siguen prendidos aunque ya nadie les pida nada. Cobran en luz.'],
  ['impulso', 'El Flow', 'Quien no repite el gesto pelea mejor y más rápido.'],
  ['mediodia', 'La Golden Hour', 'A veces la pelea sale tan bien que el sol se queda mirando. Mientras mira, la luna no avanza.'],
  ['derrumbe', 'Las Masterpieces', 'Dos mejoras que encajan. Cada oficio exigía una antes de dar el título.'],
  ['caldero', 'El Hotpot', 'Colada que nadie llegó a verter. Sigue hirviendo: no hay noche que la enfríe. Pateásela a otro.'],
  ['tiempo', 'La Sunjar', 'Tinajas donde guardaban la luz que sobraba. Alguien pensaba usarla.'],
  ['escudo', 'El Ceasefire', 'El gong del descanso. Las reliquias todavía obedecen, aunque sea un momento.'],
  ['patada', 'El Kickstart', 'Lo primero que se aprende en un taller: si algo se traba, una patada.'],
  ['riel', 'Los Railways', 'Por ahí subían la leña del sol. Aguantan tu peso.'],
  ['marea', 'La High Tide', 'En el Undertoll todo está al rojo hasta que sube el agua. Lo que arde y se moja, se quiebra.'],
  ['sello', 'Los Trials', 'Salas selladas donde cada uno rindió su examen. En cada una quedó una hoja del cuaderno.'],
  ['cristal', 'Los Oaths', 'Promesas que uno se hace antes de subir. Cuestan, pero cuentan.'],
  ['infinito', 'El Endless', 'Dicen que hay una torre sin punta. Mientras haya luz, crece.'],
];

export type Fin = 'gano' | 'murio' | 'tiempo';
const CAIDAS = ['Te levantás al pie del castillo. Sigue siendo mediodía.', 'No pasa nada: mañana también es hoy.', 'Cuando abrís los ojos, el castillo ya cambió los cuartos de lugar.'];
export const TITULO_FIN: Record<Fin, string> = { gano: 'ANOCHECIÓ', murio: 'CAÍSTE', tiempo: 'VOLVIÓ EL MEDIODÍA' };
/** Qué pasó, contado. `n` hace rotar las frases de una caída. */
export const cierre = (fin: Fin, clase: ClaseId, infinito: boolean, n = 0): string => (fin === 'gano' ? OFICIO[clase].final : infinito ? 'Se acabó la luz. La torre sigue subiendo sin vos.' : fin === 'tiempo' ? 'La luna se cerró sola, no aguantó y se volvió a quebrar.' : CAIDAS[n % CAIDAS.length]);
export const NOMBRE_REGION = { fragua: 'LA EMBERHOLD', viento: 'EL WINDWARD', temple: 'EL UNDERTOLL', filo: 'EL LASTLIGHT' } as const;

/** Lo que guarda el cuaderno: enemigos vencidos por su clave, `hoja1`… y `prologo`. */
export const APUNTES: ReadonlySet<string> = new Set<string>(['prologo', ...HERRAMIENTAS.map((h) => h.k), ...HOJAS.map((_, i) => `hoja${i + 1}`)]);
/** La próxima hoja que falta encontrar, o null si ya están todas. */
export const hojaNueva = (cuaderno: readonly string[]): string | null => { const i = HOJAS.findIndex((_, k) => !cuaderno.includes(`hoja${k + 1}`)); return i < 0 ? null : `hoja${i + 1}`; };
