// Lo que hay que saber de cada personaje antes de elegirlo: una oración, cómo se juega y qué hace cada cosa que lleva. Directo y en impersonal.
import type { ClaseId } from '../sim/clases.ts';

export interface FichaClase { es: string; estilo: string; /** Prueba esto: una jugada para empezar, no la única. */ truco: string; /** 1 a 3. */ cuesta: 1 | 2 | 3; de: 'CERCA' | 'MEDIA' | 'LEJOS' }
export const FICHA: Record<ClaseId, FichaClase> = {
  cazador: { es: 'Pelea de cerca con un sable, devuelve golpes y se mueve con un gancho.', estilo: 'Entrar rápido, cortar y salir por el aire.', truco: 'Gancho al techo, embestida al grupo y cortes sin tocar el piso.', cuesta: 2, de: 'CERCA' },
  artillera: { es: 'Dispara cohetes y usa las explosiones para volar por la sala.', estilo: 'Estar siempre arriba y no dejar piso sano.', truco: 'Cohete a los pies, planear sobre el grupo y rematar con la escopeta.', cuesta: 1, de: 'MEDIA' },
  pendulo: { es: 'Lanza una rueda que rebota entre enemigos y se impulsa para alcanzarla.', estilo: 'Nunca quedarse en el mismo lugar que la rueda.', truco: 'Clavar la rueda en la puerta y lanzarse contra los que la esquivan.', cuesta: 3, de: 'MEDIA' },
  hilandera: { es: 'Dispara agujas de lejos, cose enemigos entre sí y tiende hilos para correr.', estilo: 'Armar el camino primero y pelear desde arriba.', truco: 'Coser a tres, jalar para que choquen y escapar por el hilo.', cuesta: 2, de: 'LEJOS' },
  veladora: { es: 'Planta velas que atacan solas y cambia de lugar con ellas.', estilo: 'Preparar la sala y dejar que las velas trabajen.', truco: 'Tres velas en triángulo: el círculo se cierra y quema a quien quede adentro.', cuesta: 1, de: 'LEJOS' },
};
/** Lo que grita cada tapa: el globo es de quien está atrás. */
export const TAPA: Record<ClaseId, { grito: string; globo: string }> = {
  cazador: { grito: '¡FUERA DE LÍNEA!', globo: '¡ORDEN EN LA SALA!' }, artillera: { grito: '¡VUELA TODO!', globo: '¡CON MI FRAGUA NO!' }, pendulo: { grito: '¡SIN HORARIO!', globo: '¡NO TOCAR ESE DIAL!' }, hilandera: { grito: '¡CABOS SUELTOS!', globo: '¡ESTA TELA TIENE DUEÑO!' }, veladora: { grito: '¡LUZ SIN PERMISO!', globo: '¡APAGUEN ESA VELA!' },
};
/** Las dos armas de cada quien, por su icono. */
export const ARMA_ES: Record<string, string> = {
  katana: 'Sable rápido. El tercer corte seguido pega más.', nodachi: 'Sable largo: más lento, con más alcance y más daño.', cohete: 'Cohete directo que explota al tocar.', mortero: 'Proyectil en arco: explota más grande.', disco: 'Rueda que va, golpea y vuelve sola.', sierra: 'Rueda ancha y lenta: golpea varias veces a lo que atraviesa.', aguja: 'Agujas muy rápidas, de a una.', punzon: 'Aguja gruesa: menos disparos y más daño.', farol: 'Polillas que persiguen al enemigo más cercano.', incensario: 'Polillas más lentas que pegan más fuerte.',
};
/** Qué hace cada habilidad y con qué jugada se la muestra. */
export const HABILIDAD: Record<string, [texto: string, jugada: string]> = {
  katana: ['Corta a los enemigos de enfrente.', 'corta'], cohete: ['Explota donde pega y daña a todos los cercanos.', 'explota'], disco: ['Golpea a la ida y a la vuelta.', 'tira'], aguja: ['Disparo veloz que deja hebras cosidas.', 'tira'], farol: ['Suelta polillas que buscan solas.', 'tira'],
  desvio: ['A tiempo, devuelve disparos y frena golpes.', 'devuelve'], escopeta: ['Mucho daño de cerca. Contra el piso, impulsa.', 'corta'], pegote: ['Bombas que se pegan. Otro toque las explota.', 'explota'], fuelle: ['Un soplido que empuja y devuelve disparos.', 'devuelve'], lance: ['Lleva de golpe hacia donde se apunta.', 'lanza'], hilo: ['Tiende un riel por el que se puede correr.', 'planea'], vela: ['Planta una vela que dispara sola.', 'planta'],
  dash: ['Embiste al enemigo apuntado.', 'lanza'], impulso: ['Un envión corto. Mientras dura no entra ningún golpe.', 'lanza'], patada: ['Empuja y corta ataques. Cargada, es una dropkick.', 'salta'], planeo: ['Sostener el salto en el aire para planear.', 'planea'],
  gancho: ['Jala hacia la pared o el techo apuntado.', 'engancha'], cruza: ['Cruza la sala cortando a todos.', 'lanza'], caldera: ['Salto de vapor que quema abajo.', 'vuela'], sifon: ['Junta a los enemigos en un montón.', 'junta'], clava: ['Deja la rueda girando en un lugar.', 'planta'], estallido: ['La rueda explota y vuelve.', 'explota'], jala: ['Hace chocar entre sí a los cosidos.', 'junta'], lanzar: ['Avienta a los cosidos hacia donde se apunta.', 'tira'], trueque: ['Cambia de lugar con una vela.', 'cambia'], candela: ['Todas las velas explotan a la vez.', 'todos'],
  tajo: ['Cruza a cada enemigo a la vista, y todos los cortes se abren juntos.', 'todos'], salva: ['Una lluvia de cohetes, y detrás sale volando quien los tiró. Rebota al chocar.', 'vuela'], caza: ['La rueda persigue a todos, uno por uno.', 'todos'], cierre: ['Cose la sala entera y la cierra de golpe.', 'todos'], misa: ['Enciende velas hasta donde alcanza y golpea a cada enemigo que quede adentro.', 'todos'],
};
