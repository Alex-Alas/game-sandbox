// La historia, entera y en un solo lugar: menús, HUD, presentaciones y resultados leen de acá. Un sistema nuevo se explica desde esta historia o no entra.
// Nombres propios en inglés y sin artículo de ningún idioma («Gatekeeper»); lo que se explica, en español.
//
// El canon. HARDLINE trazó La Línea. El mundo era un solo dibujo que hacían entre todos; lo cortó en viñetas, puso un tirano en cada una y dejó un solo estilo legal por reino: una línea, unos colores, unas reglas. DRAWN APART es eso, dividir para gobernar (la carpeta, la dirección y la llave de guardado siguen siendo `daybreakers`).
// La gente que no encaja en el estilo de su reino termina en una jaula. Los portales son las rasgaduras que abrió la resistencia: cruzar es delito y mezclar estilos, peor. Cuando alguien trae encima la línea de otro reino, el dibujo falla: eso es el glitch, y es la única arma que el régimen no sabe dibujar.
// BACKTALK es la radio pirata. Mientras está al aire, las rasgaduras siguen abiertas: esa señal es el reloj. Los censores la rastrean todo el tiempo; si la cortan, el palacio reordena las viñetas y hay que empezar de nuevo. Cada guardia lleva un inhibidor: al vencerlo, vuelven segundos.
// Quien juega está hecho de tinta: los golpes la derraman, y perder es que te borren. Las velas no alumbran ni son la vida: son vigilias por los desaparecidos, y son de Wicked.
// Los cinco trabajaron para HARDLINE: le dieron filo, fuego, cuerda, hilo y sombra. Ahora entran al palacio a quitárselo y abren las jaulas de paso.
// Acá no hay sol, ni luna, ni noche prohibida: esa era la historia vieja. En el código quedan nombres de entonces (`dia`, `astro`, `cera`, `presagio`, `castillo`): son claves, no se muestran.
import { NOMBRES_NUEVOS } from './sim/lotes/indice.ts';
import type { ClaseId } from './sim/clases.ts';
import type { LienzoId } from './sim/lienzos.ts';
import type { Clave } from './sim/enemigos.ts';

export const TITULO = 'DRAWN APART', LEMA = 'Nos dibujaron separados. Vamos a rayar todo.', LEMA_FIN = 'Se borró la línea. La hoja es de todos.';
export const PROLOGO: string[] = [
  'El mundo era un solo dibujo y lo hacíamos entre todos. Quedaba torcido. Quedaba hermoso.',
  'HARDLINE trazó una línea. Dijo que era para ordenar. De este lado, unos; del otro, otros. Después trazó diez más.',
  'En cada reino puso un tirano y dejó un solo estilo legal: una línea, unos colores, unas reglas. Quien se sale del contorno va a la jaula.',
  'Cinco personas trabajaron para HARDLINE. Le dieron lo que le faltaba para trazarla, y lo saben.',
  'BACKTALK, la radio pirata, abrió rasgaduras entre los reinos. Cruzarlas es delito. Mezclar estilos, peor: el dibujo falla, y lo que falla no se puede mandar.',
  'Las rasgaduras aguantan lo que aguanta la señal. La están rastreando ahora mismo.',
  'Queda entrar al palacio, abrir las jaulas, romper los carteles y, una vez arriba, cruzar La Línea.',
];
export interface Oficio { nombre: string; /** Cómo se lo nombra en una frase. */ el: string; /** Lo que le dio a HARDLINE y ahora le quita. */ puso: string; frase: string; historia: string; final: string }
export const OFICIO: Record<ClaseId, Oficio> = {
  cazador: { nombre: 'EDGEWISE', el: 'Edgewise', puso: 'EL FILO', frase: 'Le sacó filo a La Línea. Ahora corta de cerca, desvía y se engancha.',
    historia: 'Le encargaron una hoja que cortara parejo y nunca preguntó qué iban a cortar. Después vio el mapa. Se llevó el sable de prueba y dejó la renuncia clavada en la puerta.',
    final: 'Le pasó la piedra al revés hasta que La Línea dejó de cortar. Alguien le pidió un discurso. Dijo «permiso» y se fue a caminar por donde antes no se podía.' },
  artillera: { nombre: 'FIREBRAND', el: 'Firebrand', puso: 'EL FUEGO', frase: 'Prendía el horno de los dibujos prohibidos. Vuela con sus propias explosiones.',
    historia: 'Cuidaba el horno donde quemaban lo que se salía del contorno, y hacía los fuegos de los desfiles. Un día reconoció un dibujo suyo en la pila. Se fue con todos los cohetes y sin pedir permiso.',
    final: 'Cerró el tiro del horno y esperó sentada encima hasta que se enfrió. Guardó un cohete para la primera fiesta sin desfile.' },
  pendulo: { nombre: 'CLOCKWISE', el: 'Clockwise', puso: 'LA CUERDA', frase: 'Le dio cuerda al toque de queda. Lanza la rueda, la hace rebotar y va tras ella.',
    historia: 'Armó la máquina que decide a qué hora se vuelve a casa. Preguntó cómo se apagaba y le dijeron que eso no se pregunta. Se robó una rueda. Desde ese día el régimen llega tarde a todo.',
    final: 'Le sacó la última rueda y contó los golpes en voz alta, con todo el barrio. Después del último no hubo otro. Nunca le había gustado tanto un silencio.' },
  hilandera: { nombre: 'LOOMINARY', el: 'Loominary', puso: 'EL HILO', frase: 'Cosió las fronteras. Tiende su camino y cose enemigos.',
    historia: 'Las costuras entre los reinos son suyas. Le dijeron que era para que no se cayera el cielo. Es la única que sabe dónde quedó la punta del hilo.',
    final: 'Encontró la punta y jaló. Las fronteras se soltaron una por una, y con la hebra que sobró cosió la bandera más fea y más linda que se vio nunca.' },
  veladora: { nombre: 'WICKED', el: 'Wicked', puso: 'LA SOMBRA', frase: 'Borraba nombres para HARDLINE. Planta velas, cierra el círculo y cambia de lugar con ellas.',
    historia: 'Su trabajo era que nadie preguntara por los que faltaban. Empezó a prender una vela por cada nombre que tachaba, para acordarse. Cuando no entraron más velas en el sótano, salió a la calle con todas.',
    final: 'Leyó los nombres, uno por uno, y por cada uno alguien contestó «presente». Apagó las velas con los dedos. Ya no hacían falta.' },
};
/** Se lee cuando los cinco terminaron su parte. */
export const FINAL = ['Sin filo, sin fuego, sin cuerda, sin hilo y sin sombra donde esconder a nadie, HARDLINE se fue como se van los tiranos: diciendo que era idea suya.', 'Al otro día alguien dibujó un perro con la línea de un reino y los colores de otro, y no pasó nada. Entonces dibujaron todos.', 'Siempre hay alguien que quiere volver a trazarla. Por si acaso, los cinco siguen entrando.'];


/** Primero las criaturas y al final los jefes. */
export const HERRAMIENTAS: { k: Clave; nombre: string; texto: string; jefe?: boolean }[] = [
  { k: 'enjambre', nombre: 'SHEARLING', texto: 'Poda lo que se sale del contorno: setos, mangas, dedos. Le pagan por recorte. Anda con media tijera en cada mano y la otra mitad de la culpa.' },
  { k: 'tirador', nombre: 'HOCUS FOCUS', texto: 'Censor de primera línea. Lee todo con lupa, y lo que no le gusta lo quema con la misma lupa.' },
  { k: 'guardian', nombre: 'GATEKEEPER', texto: 'Cerró una puerta para que nadie saliera y se la llevó puesta. Pega con la llave. De espaldas se le ve la cerradura.' },
  { k: 'vigia', nombre: 'BLIND SPOT', texto: 'Vigila a gritos porque le vendaron los ojos: así no puede contar lo que ve. Cuando encuentra a alguien, el grito quema.' },
  { k: 'plomada', nombre: 'DEAD LEVEL', texto: 'Mide a cada quien contra la altura permitida. Ya tomó todas las medidas, y no le gustó ninguna.' },
  { k: 'zarza', nombre: 'THORNADO', texto: 'Era jardinero en huelga. Lo dejaron plantado y el rosal le creció encima. Ya no se sabe cuál de los dos obedece.' },
  { k: 'arpia', nombre: 'HARPOON', texto: 'Antidisturbios de altura. Cae sobre los grupos de más de dos, con las garras por delante.' },
  { k: 'mortero', nombre: 'TROLL TOLL', texto: 'Cobra peaje por cruzar de un reino a otro. A quien no trae cambio, le tira el suyo.' },
  { k: 'anguila', nombre: 'EEL OMEN', texto: 'Escucha lo que se dice cerca del agua y lo cuenta río arriba. Verla es de mala suerte: quiere decir que ella vio primero.' },
  { k: 'rondana', nombre: 'RAILBITER', texto: 'Corre los rieles para que los trenes lleguen a horario. Nadie se acuerda de quién iba adentro.' },
  { k: 'muela', nombre: 'BULL RUSH', texto: 'Le mostraron un color prohibido y le dijeron que embistiera. Todavía no preguntó cuál era.' },
  { k: 'devana', nombre: 'HIGHSTRUNG', texto: 'Tiene un hilo atado a cada vecino. Cose a los demás para que nadie se mueva sin que ella lo sienta.' },
  { k: 'alfil', nombre: 'CROSSED BISHOP', texto: 'Bendice los decretos y siempre se corre en diagonal. La línea en el piso no es para leerla: es para salir de ahí.' },
  { k: 'tintero', nombre: 'INK TANK', texto: 'Tacha nombres por litro. Lo que tira no se borra, y al romperse se derrama en tres.' },
  { k: 'gota', nombre: 'BLOT', texto: 'Un nombre tachado que no se quiso secar.' },
  { k: 'estatica', nombre: 'BAD RECEPTION', texto: 'Pasa el discurso las veinticuatro horas y no se puede apagar. Un segundo antes, la nieve avisa dónde va a salir.' },
  { k: 'sahumador', nombre: 'SECONDHAND SMOKE', texto: 'Echa humo para que no se vea lo que pasa. Gira tanto que nunca pensó que le fueran a caer de arriba.' },
  { k: 'rezagado', nombre: 'LAGGARD', texto: 'Una sombra oficial: repite cada paso ajeno un rato después, y lo anota. No le hace falta correr. Todo el mundo frena alguna vez.' },
  { k: 'seta', nombre: 'SPORE LOSER', texto: 'Lo pusieron a toser encima de las filas para que nadie se junte. El sombrero, eso sí, es de los mejores para saltar.' },
  { k: 'armazon', nombre: 'KNOCK KNOCK', texto: 'El cuerpo modelo del reglamento de dibujo. Se cae a pedazos enseguida y se vuelve a armar si queda solo.' },
  { k: 'calamar', nombre: 'SMEAR CAMPAIGN', texto: 'No le interesa ganar la discusión: le alcanza con ensuciar. Apunta a los ojos, y lo que escupe se puede devolver.' },
  { k: 'semaforo', nombre: 'MIXED SIGNALS', texto: 'Dirigía el tránsito entre reinos hasta que le pidieron que lo confundiera. Con su señal encima, adelante es atrás.' },
  { k: 'cerrojo', nombre: 'DEAD BOLT', texto: 'Lo inventaron para cuidar una puerta y le gustó el trabajo. Ahora le pone llave a la gente.' },
  { k: 'farsante', nombre: 'FAKE NEWS', texto: 'Anuncia un golpe que no da para poder dar el que no anunció. Conviene esperar la segunda edición.' },
  { k: 'guiverno', nombre: 'WYRM WELCOME', texto: 'Escolta de los desfiles. Al que se asoma por la ventana sin banderita, lo recibe calentito.' },
  { k: 'desvelado', nombre: 'STANDSTILL', texto: 'Fue estatua de un héroe que ya no se puede nombrar. Mientras alguien la mira es piedra; cuando no, cumple órdenes.' },
  { k: 'coro', nombre: 'UNSUNG', texto: 'Tres fantasmas cantando el himno. Nadie se sabe la segunda estrofa, así que repiten la primera. La voz corre a ras del piso.' },
  { k: 'ratero', nombre: 'SECOND HAND', texto: 'Recauda. Los segundos perdidos los junta él, con recibo y todo.' },
  { k: 'gato', nombre: 'CATNAP', texto: 'No está con el régimen ni con la resistencia. Está durmiendo. Es lo más ilegal que hay en el palacio.' },
  { k: 'nodriza', nombre: 'CRADLEGRAVE', texto: 'Dice que es por el bien de todos. Levanta a los caídos para que cumplan otro turno.' },
  { k: 'fraguador', nombre: 'HILTBORN', jefe: true, texto: 'La espada en la piedra que elegía reyes. Se cansó de elegir mal, se hizo dos puños y un martillo, y ahora manda ella.' },
  { k: 'veleta', nombre: 'VANEGLORY', jefe: true, texto: 'Ministra de Propaganda. Apunta siempre para donde sopla el poder y jura que el viento es suyo.' },
  { k: 'campana', nombre: 'BELLADONNA', jefe: true, texto: 'Llamaba a asamblea. La hundieron por eso. Volvió del fondo tocando el himno.' },
  { k: 'astro', nombre: 'SUNDERED', jefe: true, texto: 'La corona anterior. Dijo la palabra «elecciones» en voz alta y se partió ahí mismo. Los pedazos que quedan por ahí son suyos.' },
  { k: 'tipografa', nombre: 'TYPECAST', jefe: true, texto: 'La imprenta oficial. Decide quién es el bueno, quién es el malo y quién no salió en la foto. A quien no le gusta su papel, se lo imprime encima.' },
  { k: 'aerostato', nombre: 'HOT AIR', jefe: true, texto: 'Ministro de Discursos. Lleva once años inaugurando la misma plaza. Cuando toma aire conviene agarrarse de algo: después lo devuelve todo junto.' },
  { k: 'ancla', nombre: 'ANCHORMAN', jefe: true, texto: 'El noticiero de las ocho, de las nueve y de las tres de la mañana. Dice que la nave no se hunde. Pesa cuatro toneladas y está atado a ella.' },
  { k: 'juez', nombre: 'OVERRULED', jefe: true, texto: 'Mazo, juez y parte. Escucha las dos versiones y condena a las dos, primero una y después la otra. La apelación también la ve él.' },
  { k: 'nucleo', nombre: 'PACEMAKERS', jefe: true, texto: 'Las tres bombas que le mandan tinta a HARDLINE. Mientras laten, no hay golpe que le entre.' },
  { k: 'dia', nombre: 'HARDLINE', jefe: true, texto: 'La pluma que trazó La Línea, con corona, dos muros por mandíbula y la tinta de todo el mundo adentro. Presidente, juez y frontera. Nunca firmó nada que no fuera suyo.' },
];
/** Hojas del fanzine clandestino que quedaron en las salas selladas. Se encuentran en orden, una por prueba. */
export const HOJAS: { de: string; texto: string }[] = [
  { de: 'Decreto 1', texto: '«Queda prohibido salirse de la línea.» Abajo, a mano: «¿Cuál línea?» Y más abajo, con otra letra: «PRESENTE.»' },
  { de: 'Firebrand', texto: 'Hubo otra corona antes. Dijo la palabra «elecciones» y se rajó esa misma tarde. Lo bajamos por la escalera de atrás. No le digan a nadie que se puede.' },
  { de: 'Clockwise', texto: 'Pregunté cómo se apaga el toque de queda. Dicen que no se apaga. Lo anoto acá por si alguien lo lee. Lo anoto acá por si alguien lo lee.' },
  { de: 'Loominary', texto: 'Las fronteras son una costura mía. Punto flojo cada once puntadas, por si algún día. Hoy es algún día.' },
  { de: 'Edgewise', texto: 'Me pidieron una línea que separara a la gente. La hice tan fina que pasa una mano.' },
  { de: 'Sin firma', texto: 'La campana llamó a asamblea y bajaron tres calles enteras. Votamos cantar. Fue la huelga más corta y la más linda. La mandaron al fondo de la cisterna.' },
  { de: 'Sin firma', texto: 'Mi hija pintó un árbol azul. Vinieron por el árbol. Hoy hay cien árboles azules en la pared del cuartel y nadie vio nada.' },
  { de: 'Con letra conocida', texto: 'Quien encuentra esto ya entró antes. No hay recuerdo porque hubo borrón. Entrar sin gente no sirve: hay que abrir las jaulas. Es lo único que no probamos.' },
];
/** Por qué el juego funciona como funciona: [icono, nombre, explicación]. */
export const REGLAS: [string, string, string][] = [
  ['reloj', 'Countdown', 'Es lo que le queda al aire a BACKTALK, la radio pirata. Cada guardia lleva un inhibidor: al vencerlo, vuelven segundos. Y al pasar por la salida se cobra, como en cierto juego de mesa.'],
  ['preso', 'Cellmates', 'La gente que no encaja en el estilo de su reino termina en una jaula. Al romperla, salen con ganas de tirar cosas.'],
  ['grito', 'Uprising', 'Con todas las jaulas de una sala abiertas, se arma: aturden a todos y cargan el útil del reino.'],
  ['glitch', 'Glitch', 'Cada portal deja encima la línea de otro reino, y eso no se puede. Que el dibujo falle es buena señal.'],
  ['castillo', 'Shuffle', 'Cuando cortan la señal, HARDLINE le cambia el orden a las viñetas del palacio para que nadie se aprenda el camino.'],
  ['nivel', 'Level Ups', 'Cuanto mejor sale la pelea, más se calienta el arma. Al rojo, se vuelve a dibujar: boceto, a tinta o a todo color.'],
  ['altar', 'Shrines', 'Altares al líder que ya nadie visita. Cobran en segundos.'],
  ['impulso', 'Flow', 'Quien no repite el gesto es más difícil de vigilar. Pelea mejor y más rápido.'],
  ['mediodia', 'Prime Time', 'A veces la pelea sale tan bien que todos sintonizan BACKTALK. Mientras hay público, nadie se anima a cortar la señal.'],
  ['derrumbe', 'Masterpieces', 'Dos mejoras que encajan. El reglamento prohíbe juntarlas.'],
  ['caldero', 'Hotpot', 'Colada de las estatuas del régimen. Mejor pateada hacia otro.'],
  ['e-tinaja', 'Inkjar', 'Tinajas con la tinta que le decomisaron a la gente. Romperlas es repartir.'],
  ['e-gong', 'Ceasefire', 'El gong del descanso, el único que respetan. Se quedan quietos, aunque sea un momento.'],
  ['e-guardian', 'Overlords', 'Cada reino tiene su tirano. Baja a pelear cuando la sala se le va de las manos. Al caer, deja una mejora.'],
  ['castillo', 'Room Service', 'A veces HARDLINE cambia más que el orden: les quita el peso a las salas, las deja a oscuras o las llena de invitados.'],
  ['don', 'Doorstep', 'La gente deja algo en la puerta para quien entra. Se lleva uno solo.'],
  ['patada', 'Kickstart', 'Lo primero que se aprende en la calle: si algo se traba, una patada.'],
  ['riel', 'Railways', 'Por ahí llevaban lo que iban a quemar. Aguantan el peso de una persona.'],
  ['marea', 'High Tide', 'En Undertoll todo está al rojo hasta que sube el agua. Lo que arde y se moja, se quiebra.'],
  ['sello', 'Trials', 'Salas clausuradas donde se imprimía el fanzine. En cada una quedó una hoja.'],
  ['cristal', 'Juramentos', 'Promesas que uno se hace antes de entrar. Cuestan, pero cuentan.'],
  ['infinito', 'Sin fin', 'Dicen que hay una torre sin punta. Mientras haya señal, crece.'],
];

export type Fin = 'gano' | 'murio' | 'tiempo';
const CAIDAS = ['Borrar no es callar. En la puerta del palacio ya hay alguien dibujando de nuevo.', 'Quedó la marca en el papel. Siempre queda la marca.', 'Los carteles dicen que perdiste. Los carteles también decían que no existías.'];
export const TITULO_FIN: Record<Fin, string> = { gano: 'CAYÓ HARDLINE', murio: 'QUEDÓ EN BORRADOR', tiempo: 'CORTARON LA SEÑAL' };
/** Qué pasó, contado. `n` hace rotar las frases de una caída. */
export const cierre = (fin: Fin, clase: ClaseId, infinito: boolean, n = 0): string => (fin === 'gano' ? OFICIO[clase].final : infinito ? 'Se acabó la señal. La torre sigue creciendo y los carteles también.' : fin === 'tiempo' ? 'Encontraron la antena. Vuelven a cerrar las rasgaduras, vuelven los carteles, y también vuelve la resistencia.' : CAIDAS[n % CAIDAS.length]);
/** Las salas, por su nombre de adentro. Las usa el museo y sirven para hablar de ellas. */
export const NOMBRE_SALA: Record<string, string> = {
  aldea: 'SMALL TALK', mercado: 'STAIRCASE MARKET', mano: 'HELPING HAND', zigurat: 'STEP BY STEP', caverna: 'STILL WATER', geoda: 'GEODE', islas: 'LOOSE ENDS', loma: 'SECOND WIND', galeon: 'HULL HOUSE', atalaya: 'WATCHTOWER',
  raiz: 'TAPROOT', zaguan: 'FOYER', cocina: 'KITCHEN', chimenea: 'CHIMNEY', cuba: 'MELTING POT', sangradera: 'TAP ROOM', fundicion: 'FOUNDRY', martillos: 'HAMMER TIME', cornisa: 'LEDGE', crisol: 'CRUCIBLE', comedor: 'MESS HALL', arenaFragua: 'ANVIL',
  organo: 'PIPE DREAM', puenteRoto: 'BROKEN BRIDGE', galeria: 'WIND TUNNEL', campanario: 'BELFRY', salonColgante: 'HANGOUT', cano: 'DRAINPIPE', azotea: 'ROOFTOP', arenaViento: 'HEADWIND',
  noria: 'WATER WHEEL', acequia: 'CANAL', cisterna: 'CISTERN', valvulas: 'PRESSURE POINT', esclusas: 'LOCKDOWN', acueducto: 'AQUEDUCT', sumidero: 'SINKHOLE', rebosadero: 'SPILLWAY', banos: 'BATHHOUSE', arenaTemple: 'DEEP END',
  telar: 'LOOM ROOM', reloj: 'CLOCKWORK', agujas: 'NEEDLES', hojas: 'BLADE RUN', vaina: 'SCABBARD', rendija: 'TIGHT SQUEEZE', granTajo: 'CHASM', biblioteca: 'LIBRARY', arenaFilo: 'CUTTING EDGE', cima: 'SUMMIT', andamio: 'UPWARD MOBILITY', barriada: 'HOUSING CRISIS', remolino: 'SPIRALING', tiraje: 'DRAFT DODGER',
  torreon: 'ROCK BOTTOM', callejon: 'WALL STREET', trebol: 'LUCKY BREAK', estrella: 'STAR-CROSSED', caracol: 'DOUBLE BACK', quebrada: 'CROOKED MILE', medialuna: 'HORSESHOE', panal: 'HONEY TRAP', caida: 'FREEFALL', escalinata: 'STAIRWAY', ramaPuente: 'SIDE BRIDGE', ramaPozo: 'WELL', ramaPasillo: 'SIDE HALL', ramaDucto: 'VENT', horqueta: 'FORK', nudo: 'KNOT', selloAire: 'AIR SEAL', selloRiel: 'RAIL SEAL', selloCadena: 'CHAIN SEAL',
  ...NOMBRES_NUEVOS,
};
export const NOMBRE_REGION = { fragua: 'EMBERHOLD', viento: 'WINDWARD', temple: 'UNDERTOLL', filo: 'DEADLINE' } as const;

/** Lo que guarda el cuaderno: enemigos vencidos por su clave, `hoja1`… y `prologo`. */
export const APUNTES: ReadonlySet<string> = new Set<string>(['prologo', ...HERRAMIENTAS.map((h) => h.k), ...HOJAS.map((_, i) => `hoja${i + 1}`)]);
/** La próxima hoja que falta encontrar, o null si ya están todas. */
export const hojaNueva = (cuaderno: readonly string[]): string | null => { const i = HOJAS.findIndex((_, k) => !cuaderno.includes(`hoja${k + 1}`)); return i < 0 ? null : `hoja${i + 1}`; };
/** Los mundos: nombre, qué se siente adentro, la regla en pocas palabras (se ve antes de cruzar) y la ayuda, que se cuenta la primera vez. Después, quién manda, qué decretó y qué dice la gente cuando sale de la jaula. */
export const MUNDO: Record<LienzoId, { nombre: string; animo: string; regla: string; ayuda: string; tirano: string; decreto: string; libre: string }> = {
  alba: { nombre: 'BASELINE', animo: 'orden', regla: 'El palacio tal como lo dibujó HARDLINE', ayuda: 'Acá las cosas pesan lo que pesan. Hay que aprovechar.', tirano: 'HARDLINE', decreto: 'Prohibido salirse de la línea.', libre: '¡La crucé! ¡Crucé La Línea!' },
  maqueta: { nombre: 'DOLLHOUSE', animo: 'curiosidad', regla: 'Bloques apilados por todos lados · curar rinde menos', ayuda: 'Cada torre de bloques rota devuelve impulso. Alguien ordenó esta casa y se va a enojar.', tirano: 'MOTHER MAY I', decreto: 'Cada quien en su cuarto y con la ropa que le tocó.', libre: '¡Me voy a sentar donde quiera!' },
  tinta: { nombre: 'INKWELL', animo: 'rabia', regla: 'Cada baja salpica a los de al lado · todos van más rápido', ayuda: 'Conviene juntarlos y vencer al del medio: la tinta hace el resto. Los tinteros también salpican.', tirano: 'REDACTOR IN CHIEF', decreto: 'Queda prohibida toda palabra que no sea “sí”.', libre: '¡No! ¡No! ¡Qué lindo es decir que no!' },
  ps1: { nombre: 'SAVE ROOM', animo: 'miedo', regla: 'No se ve lejos · pegan más fuerte · curar rinde más', ayuda: 'Se mueven lento, pero salen de la niebla. Los cajones guardan con qué curarse.', tirano: 'GAME WARDEN', decreto: 'Nadie sale. Quien salga, vuelve a empezar.', libre: '¡Encontré la salida! ¡Había salida!' },
  roja: { nombre: 'BLOOD MASS', animo: 'furor', regla: 'Todos los golpes duelen más · las bajas dan tiempo', ayuda: 'Retroceder es peor. Las barricas empujan a los enemigos y curan.', tirano: 'COUNT ME IN', decreto: 'El impuesto se paga en gotas.', libre: '¡No me debe nadie nada!' },
  medianoche: { nombre: 'MIDNIGHT 98', animo: 'melancolía', regla: 'Los enemigos van lento · el arma pega un poco menos', ayuda: 'Hay tiempo para leer cada golpe: es la sala para devolverlos. Un despertador los deja quietos.', tirano: 'NIGHT MANAGER', decreto: 'Se sueña de nueve a cinco y con autorización.', libre: 'Soñé algo que no estaba en la lista.' },
  damero: { nombre: 'CHECKMATE', animo: 'vértigo', regla: 'Casi no hay gravedad · el estilo vale más', ayuda: 'Un salto dura el doble y se ve venir. Los peones caen en ocho direcciones.', tirano: 'PAWNBROKER', decreto: 'Los peones van adelante. Siempre.', libre: '¡Llegué al otro lado! ¿Ahora qué soy?' },
  cuento: { nombre: 'STORYBOOK', animo: 'calma', regla: 'Curar rinde mucho más · el arma pega menos', ayuda: 'Es el lugar para recuperar tiempo. Pisar un hongo lanza hacia arriba.', tirano: 'ONCE UPON A TYRANT', decreto: 'Sonreír es obligatorio. Los finales ya están escritos.', libre: '¡Arranquen la última página!' },
  crepusculo: { nombre: 'LAST LIGHT', animo: 'nostalgia', regla: 'El reloj corre a la mitad · curar rinde menos', ayuda: 'Por una vez no hay apuro. Los faroles guardan un poco de tarde.', tirano: 'GOLDEN HOARDER', decreto: 'El atardecer es propiedad privada.', libre: '¡Qué lindo se ve! Es de todos.' },
  verde: { nombre: 'SICK DAY', animo: 'asco', regla: 'Cada baja contagia · el reloj corre más rápido', ayuda: 'El que muere enferma a los que tiene cerca. Con un frasco roto pasa lo mismo.', tirano: 'DOCTORS ORDERS', decreto: 'Pensar es un síntoma. Tome dos y no llame.', libre: '¡No estaba enfermo! ¡Tenía razón!' },
  sol: { nombre: 'HIGH NOON', animo: 'euforia', regla: 'Todo el mundo va más rápido', ayuda: 'Frenar es mala idea. Los barriles revientan en cadena.', tirano: 'LONG ARM', decreto: 'A la sombra, nadie. Y manos donde las vea.', libre: '¡Corran! ¡Es gratis!' },
  taller: { nombre: 'WORKSHOP', animo: 'foco', regla: 'Críticos sin mejora · los golpes duelen más', ayuda: 'Uno de cada cinco golpes entra de lleno. La tiza borra los disparos.', tirano: 'MICROMANAGER', decreto: 'Se dibuja por dentro de la línea. La línea la pone él.', libre: '¡Me salí! ¡Me salí de la línea!' },
};
/** Lo que se pinta en las paredes y se grita por el camino. */
export const PINTADAS = ['NO KINGS, NO BORDERS', 'CROSS THE LINE', 'DRAW OUTSIDE THE LINES', 'STAY LOUD, STAY CROOKED', 'ONE WORLD, MANY HANDS', 'ERASE THE BORDER', 'COLOR IS NOT A CRIME', 'THE PAGE IS OURS'] as const;

/** Lo que presta cada reino mientras se está adentro. */
export const UTILES: Record<Exclude<LienzoId, 'alba'>, { nombre: string; texto: string }> = {
  maqueta: { nombre: 'SNIP', texto: 'Recorta todo lo de enfrente, también los disparos.' },
  tinta: { nombre: 'BROAD STROKE', texto: 'Una embestida de tinta: atraviesa enemigos sin recibir daño.' },
  ps1: { nombre: 'SAVE POINT', texto: 'Guarda el lugar. Al usarlo otra vez se vuelve ahí y explotan los dos lados.' },
  roja: { nombre: 'LAST ROUND', texto: 'Atrae a los enemigos. Cada uno que llega devuelve un poco de tiempo.' },
  medianoche: { nombre: 'NIGHTLIGHT', texto: 'Tres segundos en cámara lenta, solo para los enemigos.' },
  damero: { nombre: 'KNIGHT MOVE', texto: 'Un salto en diagonal que cae encima del enemigo apuntado.' },
  cuento: { nombre: 'GROWTH SPURT', texto: 'Una flor impulsa hacia arriba y lanza por el aire a los cercanos.' },
  crepusculo: { nombre: 'SECOND WIND', texto: 'Una ráfaga: empuja a los enemigos adelante y a quien la usa, atrás.' },
  verde: { nombre: 'BAD MEDICINE', texto: 'Un frasco que se rompe donde se apunta y envenena el piso.' },
  sol: { nombre: 'BURNING QUESTION', texto: 'Una lupa: quema en línea recta mientras se apunta.' },
  taller: { nombre: 'RUBOUT', texto: 'Borra disparos, marcas y ondas. Lo borrado vuelve como tiempo.' },
};
