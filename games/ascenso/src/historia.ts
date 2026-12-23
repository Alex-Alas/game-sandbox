// La historia, entera y en un solo lugar: menús, HUD, presentaciones y resultados leen de acá. Un sistema nuevo se explica desde esta historia o no entra.
//
// El canon. El pueblo pidió un día más largo y el castillo, que era un taller, lo hizo. Quedó tan bien que no sabe acabarse: siempre es hoy.
// Cada tarde el Día baja a la punta del castillo a que lo forjen de nuevo; el reloj es esa luz. Si se acaba, vuelve a salir el mismo y el castillo cambia los cuartos.
// Para que cupiera hubo que sacar la noche, y la Veladora la enterró bajo el castillo. Como nadie duerme, los sueños se quedaron sin dueño y se echaron a perder: esos son los monstruos.
// Los cinco suben a quitarle lo que le puso cada uno: filo, fuego, cuerda, hilo y sombra. Los enemigos son sus herramientas, que siguen trabajando solas.
// El Día es un ojo que nunca aprendió a cerrarse. El Sol Partido, el primer intento, sí dormía.
import type { ClaseId } from './sim/clases.ts';
import type { Clave } from './sim/enemigos.ts';

export const LEMA = 'Siempre es hoy.', LEMA_FIN = 'Por fin es mañana.';
export const PROLOGO: string[] = [
  'El pueblo pidió un día más largo. Para terminar la cosecha, para la fiesta, para no despedirse todavía.',
  'El castillo era un taller. La fogonera fundió el Día, la hilandera le hiló la luz, el relojero le dio cuerda y el afilador le sacó filo.',
  'Quedó tan bien hecho que no supo acabarse. Desde entonces nadie duerme, nadie se despide y la fiesta sigue aunque ya nadie quiera bailar.',
  'Para que cupiera hubo que sacar la noche. La veladora la enterró bajo el castillo, con tres velas encima, y los sueños que nadie durmió se echaron a perder ahí abajo. Ya empezaron a subir.',
  'Cada tarde el Día baja a la punta del castillo a que lo forjen de nuevo. Es el único rato en que se lo puede alcanzar.',
  'Las herramientas siguen trabajando solas y no te van a dejar pasar. Subí antes de que se vaya la luz y cerrale los ojos.',
];
export interface Oficio { nombre: string; /** Cómo se lo nombra en una frase. */ el: string; /** Lo que le puso al Día y ahora le quita. */ puso: string; frase: string; historia: string; final: string }
export const OFICIO: Record<ClaseId, Oficio> = {
  cazador: { nombre: 'AFILADOR', el: 'el afilador', puso: 'EL FILO', frase: 'Le sacó filo al Día. Corta de cerca, desvía y se engancha.',
    historia: 'Le pidieron un día que cortara derecho y se pasó una semana con la piedra. Ahora la luz tiene canto y todo lo que toca queda marcado. Sube con el sable que usó de prueba.',
    final: 'Le pasó la piedra al revés hasta que la luz dejó de cortar. Después se sentó a mirar algo que casi no recordaba: una sombra larga.' },
  artillera: { nombre: 'FOGONERA', el: 'la fogonera', puso: 'EL FUEGO', frase: 'Prendió el horno del Día. Vuela con sus propias explosiones.',
    historia: 'Cuidaba el horno y, en las fiestas, tiraba los cohetes. Fundió el Día en una sola colada. Como la fiesta no se acaba, los cohetes tampoco.',
    final: 'Cerró el tiro del horno y esperó. Las brasas tardaron en entender. Cuando se apagó la última, guardó un cohete para la próxima fiesta, una que sí se acabe.' },
  pendulo: { nombre: 'RELOJERO', el: 'el relojero', puso: 'LA CUERDA', frase: 'Le dio cuerda al Día. Lanza la rueda, la hace rebotar y va tras ella.',
    historia: 'Preguntó dónde iba el tope de la cuerda y le dijeron que no llevaba. Sube con una rueda sacada de la máquina: sin ella, el Día ya atrasa un poco.',
    final: 'Le sacó la última rueda y contó los golpes en voz alta. Después del último no hubo otro. Nunca le había gustado tanto un silencio.' },
  hilandera: { nombre: 'HILANDERA', el: 'la hilandera', puso: 'EL HILO', frase: 'Hiló la luz del Día. Tiende su camino y cose enemigos.',
    historia: 'Hiló la luz de la mañana y, cuando se le acabó, usó de la misma para la tarde. Es la única que sabe dónde quedó la punta del hilo.',
    final: 'Encontró la punta del hilo y jaló. El Día se fue destejiendo, vuelta por vuelta, y con la hebra que sobró cosió el borde de la noche.' },
  veladora: { nombre: 'VELADORA', el: 'la veladora', puso: 'LA SOMBRA', frase: 'Enterró la noche. Planta velas, cierra el círculo y cambia de lugar con ellas.',
    historia: 'Velaba a los muertos y le pidieron velar a la noche. La enterró bajo el castillo, le puso tres velas y prometió no contarlo. Desde entonces la oye rascar. Sube con el farol, a desenterrarla.',
    final: 'Apagó las velas con los dedos, una por una. En la última alguien sopló con ella. La oscuridad salió despacio, como quien estuvo mucho tiempo acostado, y le dio las gracias.' },
};
/** Se lee cuando los cinco terminaron su parte. */
export const FINAL = ['Sin filo, sin fuego, sin cuerda, sin hilo y con su sombra de vuelta, el Día se acabó como se acaban los días: sin que nadie se diera cuenta.', 'A la mañana siguiente el pan estaba duro, los gallos desafinaron y alguien dijo «ayer». Hacía mucho que nadie usaba esa palabra.', 'El castillo no sabe hacer otra cosa y sigue probando días nuevos. Por si acaso, los cinco siguen subiendo.'];


/** Casi todos son herramientas del taller. Los últimos tres antes de los jefes no los hizo nadie: son sueños sin dueño. */
export const HERRAMIENTAS: { k: Clave; nombre: string; texto: string; jefe?: boolean }[] = [
  { k: 'enjambre', nombre: 'TIJERA', texto: 'Recortaba las horas que sobraban. Ahora no sobra ninguna y recorta lo que encuentra.' },
  { k: 'tirador', nombre: 'FUELLE', texto: 'Soplaba la fragua. Se quedó sin fogonera que le dijera basta.' },
  { k: 'guardian', nombre: 'PORTÓN', texto: 'Cerraba el taller al terminar el día. Sigue esperando poder cerrarlo.' },
  { k: 'vigia', nombre: 'BALANZA', texto: 'Pesaba la luz, pizca por pizca. Cuando se nivela, dispara lo que sobra.' },
  { k: 'plomada', nombre: 'PLOMADA', texto: 'Decía qué estaba derecho. Lo que no, lo corta a su altura.' },
  { k: 'zarza', nombre: 'REJA', texto: 'Adornaba el jardín. Como nunca es de noche, no para de crecer.' },
  { k: 'arpia', nombre: 'COMPÁS', texto: 'Trazaba en el aire el arco del sol. Lo repite aunque estés en el medio.' },
  { k: 'mortero', nombre: 'ALMIREZ', texto: 'Molía los colores del atardecer. Hace mucho que no le piden ninguno.' },
  { k: 'anguila', nombre: 'LANZADERA', texto: 'Cruzaba las cisternas llevando el hilo de la hilandera. Perdió el hilo, no la costumbre.' },
  { k: 'rondana', nombre: 'POLEA', texto: 'Subía el Día por los rieles, parte por parte. Todavía hace el recorrido.' },
  { k: 'muela', nombre: 'MUELA', texto: 'La piedra del afilador. Se soltó del eje buscando algo que no tuviera filo.' },
  { k: 'devana', nombre: 'DEVANADERA', texto: 'Ovillaba la tarde para la hilandera. Ahora ata a los demás para que nadie se le vuelva a ir.' },
  { k: 'desvelado', nombre: 'DESVELADO', texto: 'El sueño de alguien que nunca se acostó. No soporta que lo miren y tampoco que dejen de mirarlo.' },
  { k: 'coro', nombre: 'EL CORO', texto: 'Siestas de un mismo domingo, derretidas en un solo cuerpo. Respiran juntas. A veces cantan.' },
  { k: 'nodriza', nombre: 'NODRIZA', texto: 'La cuna donde iban a dormir a todos. Se cansó de esperar y salió a buscarlos.' },
  { k: 'fraguador', nombre: 'EL FRAGUADOR', jefe: true, texto: 'La primera hoja del Día. La dejaron clavada en el yunque y aprendió a forjarse sola.' },
  { k: 'veleta', nombre: 'LA VELETA', jefe: true, texto: 'Señalaba por dónde se iba el sol. Desde que no se va, gira buscándolo.' },
  { k: 'campana', nombre: 'LA CAMPANA', jefe: true, texto: 'Tocaba la hora de irse a casa. La hundieron en la cisterna para no oírla.' },
  { k: 'astro', nombre: 'EL SOL PARTIDO', jefe: true, texto: 'El primer intento. Se rajó al enfriarse y lo escondieron cerca de la punta. Sus pedazos son los discos de tiempo. Dormía.' },
  { k: 'nucleo', nombre: 'LAS PESAS', jefe: true, texto: 'Las tres pesas que mantienen al Día arriba y andando. Las colgó el relojero.' },
  { k: 'dia', nombre: 'EL DÍA', jefe: true, texto: 'Fuego, filo, cuerda e hilo. Le enseñaron todo menos a cerrar los ojos.' },
];
/** Hojas que los cinco dejaron en las salas selladas. Se encuentran en orden, una por prueba. */
export const HOJAS: { de: string; texto: string }[] = [
  { de: 'El encargo', texto: '«Un (1) día. Largo. Que alcance para la cosecha y para la fiesta.» Abajo, con otra letra: «¿Qué tan largo?» Y más abajo: «Que sobre.»' },
  { de: 'La fogonera', texto: 'La primera colada se rajó al enfriar. La tapamos con una manta y la subimos por la escalera de atrás. Duerme. No le digan a nadie que funcionaba.' },
  { de: 'El relojero', texto: 'Pregunté dónde va el tope de la cuerda. Dicen que no lleva. Lo anoto acá por si alguien lo lee. Lo anoto acá por si alguien lo lee.' },
  { de: 'La hilandera', texto: 'Para la mañana usé hilo crudo. Para la tarde se me acabó y puse del mismo. Por eso el mediodía dura tanto.' },
  { de: 'El afilador', texto: 'Me dijeron que un día con filo pasa más rápido. Lleva una semana pasando.' },
  { de: 'Sin firma', texto: 'La campana tocó la hora de irse. Nadie se fue. A la tercera vez la mandaron al fondo de la cisterna.' },
  { de: 'Sin firma', texto: 'Hoy las tijeras abrieron solas el taller. Creímos que era una broma. Hoy también. Hoy también.' },
  { de: 'Con tu letra', texto: 'Si encontrás esto, ya subiste antes. No te acordás porque fue hoy. Entrá por donde puedas y cerrale los ojos: es lo único que no le enseñamos.' },
];
/** Por qué el juego funciona como funciona: [icono, nombre, explicación]. */
export const REGLAS: [string, string, string][] = [
  ['reloj', 'El reloj', 'Es la luz que queda. Cada herramienta guarda un poco de Día adentro: al romperla, lo recuperás.'],
  ['castillo', 'El castillo', 'Cuando el Día vuelve a salir, cambia los cuartos de lugar para que nadie se aprenda el camino.'],
  ['nivel', 'Las mejoras', 'Tu arma llega al rojo y la volvés a templar: en bruto, templada o de luz.'],
  ['altar', 'Los altares', 'Fraguas de paso que siguen prendidas. Cobran en luz.'],
  ['impulso', 'El flujo', 'El ritmo del taller: quien no repite el gesto trabaja mejor y más rápido.'],
  ['mediodia', 'La hora dorada', 'A veces el trabajo sale tan bien que el Día se queda mirando. Mientras mira, no avanza.'],
  ['derrumbe', 'Las obras maestras', 'Dos mejoras que encajan. Cada oficio exigía una antes de dar el título.'],
  ['caldero', 'Los calderos', 'Colada que nadie llegó a verter. Sigue hirviendo: no hay noche que la enfríe.'],
  ['tiempo', 'Las tinajas', 'Al final de cada jornada guardaban la luz que sobraba. Alguien pensaba usarla.'],
  ['escudo', 'Los gongs', 'Marcaban el descanso. Las herramientas todavía obedecen, aunque sea un momento.'],
  ['patada', 'La patada', 'Lo primero que se aprende en un taller: si la herramienta se traba, una patada.'],
  ['riel', 'Los rieles', 'Por ahí subían el Día en partes. Aguantan tu peso.'],
  ['marea', 'La marea', 'En El Temple enfriaban el Día. Lo que está al rojo y toca el agua se quiebra.'],
  ['sello', 'Las salas selladas', 'Donde cada uno rindió su examen de oficio. En cada una quedó una hoja del cuaderno.'],
  ['cristal', 'Los juramentos', 'Reglas del oficio que uno se pone antes de subir.'],
  ['infinito', 'El infinito', 'Dicen que la torre no tiene punta. Mientras haya luz, crece.'],
];

export type Fin = 'gano' | 'murio' | 'tiempo';
const CAIDAS = ['Te levantás al pie del castillo. Sigue siendo hoy.', 'No pasa nada: mañana también es hoy.', 'Cuando abrís los ojos, el castillo ya cambió los cuartos de lugar.'];
export const TITULO_FIN: Record<Fin, string> = { gano: 'LLEGÓ LA NOCHE', murio: 'CAÍSTE', tiempo: 'VOLVIÓ A SER HOY' };
/** Qué pasó, contado. `n` hace rotar las frases de una caída. */
export const cierre = (fin: Fin, clase: ClaseId, infinito: boolean, n = 0): string => (fin === 'gano' ? OFICIO[clase].final : infinito ? 'Se acabó la luz. La torre sigue subiendo sin vos.' : fin === 'tiempo' ? 'Terminaron de forjar el Día y salió otra vez, igualito.' : CAIDAS[n % CAIDAS.length]);

/** Lo que guarda el cuaderno: enemigos vencidos por su clave, `hoja1`… y `prologo`. */
export const APUNTES: ReadonlySet<string> = new Set<string>(['prologo', ...HERRAMIENTAS.map((h) => h.k), ...HOJAS.map((_, i) => `hoja${i + 1}`)]);
/** La próxima hoja que falta encontrar, o null si ya están todas. */
export const hojaNueva = (cuaderno: readonly string[]): string | null => { const i = HOJAS.findIndex((_, k) => !cuaderno.includes(`hoja${k + 1}`)); return i < 0 ? null : `hoja${i + 1}`; };
