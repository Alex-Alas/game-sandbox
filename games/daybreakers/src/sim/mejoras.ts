// Mejoras: cada nivel ofrece tres. Se acumulan y solo tocan números de `Mods`; quien los usa es el jugador, su clase o la partida.
import { APODO } from './apodos.ts';
import type { Azar } from './azar.ts';
import { PATEA, type ClaseId } from './clases.ts';
import { modsBase, type Mods } from './jugador.ts';

export type Rareza = 0 | 1 | 2 | 3; // común, rara, épica, obra maestra
export interface Mejora { id: string; r: Rareza; max: number; texto: string; clase?: ClaseId; /** Hay que ganársela: ver progreso. */ candado?: boolean; /** Un trato: lo que cuesta llevarla. */ contra?: string; /** Nombre propio. */ nombre: string; /** Solo las obras maestras: las dos mejoras que junta. */ de?: [string, string]; pon: (m: Mods, n: number) => void }
const m = (id: string, r: Rareza, max: number, texto: string, pon: Mejora['pon'], clase?: ClaseId, candado = false): Mejora => ({ id, nombre: APODO[id], r, max, texto, pon, clase, candado });
const trato = (id: string, max: number, texto: string, contra: string, pon: Mejora['pon']): Mejora => ({ id, nombre: APODO[id], r: 1, max, texto, contra, pon });
/** Una sinergia: prende su campo y se cuenta. */
const si = (id: string, r: Rareza, max: number, texto: string, campo: keyof Mods, clase: ClaseId): Mejora => m(id, r, max, texto, (q, n) => { q[campo] += n; q.sinergia += n; }, clase);

export const MEJORAS: Mejora[] = [
  // ── Comunes a todas las clases ──
  m('filo', 0, 6, '+15 % de daño con todo', (q, n) => { q.dano += 0.15 * n; }),
  m('pulso', 0, 5, '+12 % de velocidad de ataque', (q, n) => { q.cadencia += 0.12 * n; }),
  m('zancada', 0, 5, '+8 % de velocidad al correr', (q, n) => { q.velocidad += 0.08 * n; }),
  m('resorte', 0, 4, '+10 % de altura de salto', (q, n) => { q.salto += 0.1 * n; }),
  m('pluma', 0, 3, '−12 % de gravedad: saltos más largos', (q, n) => { q.gravedad *= 0.88 ** n; }),
  m('temple', 0, 9, 'Cada golpe recibido quita menos tiempo', (q, n) => { q.vidaMax += 25 * n; }),
  m('sangria', 0, 4, 'Cada baja devuelve un poco de tiempo extra', (q, n) => { q.curaBaja += 3 * n; }),
  m('arena', 0, 4, '+15 % a todo el tiempo que se gana', (q, n) => { q.reloj += 0.15 * n; }),
  m('floritura', 0, 4, '+20 % de estilo y experiencia', (q, n) => { q.estilo += 0.2 * n; }),
  m('alcance', 0, 4, '+15 % de alcance en ataques y explosiones', (q, n) => { q.radio += 0.15 * n; }),
  m('aliento', 0, 3, 'El impulso se recarga más rápido en el aire', (q, n) => { q.aguanteAire += 0.7 * n; }),
  m('patines', 0, 3, 'Deslizarse casi no frena', (q, n) => { q.slide += n; }),
  m('trepamuros', 0, 3, 'Se corre más rápido y por más tiempo en las paredes', (q, n) => { q.pared += n; }),
  m('critico', 0, 5, '+9 % de probabilidad de golpe crítico (daño ×2,5)', (q, n) => { q.critico += 0.09 * n; }),
  m('verdugo', 0, 4, '+30 % de daño a enemigos con poca vida (menos de un tercio)', (q, n) => { q.verdugo += 0.3 * n; }),
  m('carga', 1, 3, '+1 impulso antes de tener que recargar', (q, n) => { q.cargas += n; }),
  m('alas', 1, 2, '+1 salto en el aire', (q, n) => { q.saltosAereos += n; }),
  m('meteoro', 1, 3, 'Caer con fuerza daña a los enemigos cercanos', (q, n) => { q.meteoro += n; }),
  m('estela', 1, 3, 'El impulso daña a los enemigos que atraviesa', (q, n) => { q.estela += n; }),
  m('rayo', 1, 4, 'Cada baja lanza un rayo a otro enemigo cercano', (q, n) => { q.rayo += n; }),
  m('brasa', 1, 4, 'Los golpes prenden fuego: daño durante 3 s', (q, n) => { q.brasa += n; }),
  m('altura', 1, 4, '+20 % de daño mientras se está en el aire', (q, n) => { q.altura += 0.2 * n; }),
  m('vertigo', 1, 4, 'Moverse rápido pega más: hasta +30 % de daño', (q, n) => { q.vertigo += 0.3 * n; }),
  m('frenesi', 1, 3, 'Cada baja da +15 % de velocidad por 3 s', (q, n) => { q.frenesi += 0.15 * n; }),
  m('escudo', 1, 3, 'Bloquea un golpe por completo cada 13 s', (q, n) => { q.escudo += n; }),
  m('ladron', 1, 3, 'Élites, jefes y discos dan más tiempo', (q, n) => { q.ladron += n; }, undefined, true),
  m('detona', 2, 2, 'Los enemigos en llamas explotan al morir', (q, n) => { q.detona += n; }),
  m('alba', 2, 1, 'Al quedarse sin tiempo, se revive una vez', (q, n) => { q.vidas += n; }),
  m('eclipse', 2, 1, '+80 % de daño, pero los golpes recibidos duelen el doble', (q) => { q.dano += 0.8; q.vidaMax -= 45; }, undefined, true),
  // ── Patada y pisotón ──
  m('puntera', 0, 4, 'La patada pega más fuerte y lanza más lejos', (q, n) => { q.patada += n; }),
  m('alfarero', 0, 2, 'Las tinajas rotas dan más tiempo', (q, n) => { q.alfarero += n; }),
  m('badajo', 1, 2, 'El gong también daña y suena más seguido', (q, n) => { q.badajo += n; }),
  m('suela', 0, 3, 'El pisotón abarca más y pega más fuerte', (q, n) => { q.suela += n; }),
  m('bolos', 1, 3, 'Un enemigo pateado contra algo explota y daña a los demás', (q, n) => { q.bolos += n; }),
  // ── El útil que presta cada reino ──
  m('prestamo', 0, 3, 'Cada baja recarga más el útil del reino', (q, n) => { q.credito += 0.35 * n; }),
  m('mano-ajena', 0, 4, '+40 % de daño con el útil del reino', (q, n) => { q.util += n; }),
  m('bolsillo', 1, 2, '+1 uso guardado del útil del reino', (q, n) => { q.bolsillo += n; }),
  m('recien-llegado', 1, 3, '+25 % de daño los primeros 14 s en cada reino', (q, n) => { q.recien += n; }),
  m('recuerdo', 2, 1, 'El útil del reino dispara también el del reino anterior', (q) => { q.recuerdo = 1; }),
  // ── Rieles, agua y lo que pasa cuando se juntan ──
  m('engrase', 0, 3, 'Se va más rápido sobre los rieles', (q, n) => { q.riel += n; }),
  m('aletas', 0, 3, 'El agua empuja más rápido', (q, n) => { q.agua += n; }),
  m('chispero', 1, 3, '+30 % de daño mientras se va en un riel', (q, n) => { q.chispero += 0.3 * n; }),
  m('descarrile', 1, 3, 'Saltar de un riel daña a los enemigos cercanos', (q, n) => { q.descarrile += n; }),
  m('temple-frio', 1, 3, 'Los enemigos quebrados por el agua reciben más daño', (q, n) => { q.quiebre += 0.35 * n; }),
  m('olla', 2, 1, 'Los enemigos que se quiebran en el agua explotan', (q, n) => { q.olla += n; }),
  m('pleamar', 2, 2, 'Con la marea alta: más daño y más tiempo por curación', (q, n) => { q.pleamar += n; }),
  // ── Cazador ──
  m('cadena', 0, 3, 'El gancho llega más lejos y jala más fuerte', (q, n) => { q.gancho += 0.25 * n; }, 'cazador'),
  m('muneca', 0, 3, 'Más margen para devolver disparos y golpes a tiempo', (q, n) => { q.desvio += 0.35 * n; }, 'cazador'),
  m('latigazo', 1, 3, 'Soltar el gancho daña a los enemigos cercanos', (q, n) => { q.latigazo += n; }, 'cazador'),
  m('halcon', 1, 3, 'La embestida pega más y se recarga antes', (q, n) => { q.embiste += n; }, 'cazador'),
  m('espejo', 1, 3, 'Un desvío perfecto dispara hojas a los enemigos', (q, n) => { q.espejo += n; }, 'cazador'),
  m('media-luna', 2, 2, 'El tercer corte seguido sale volando', (q, n) => { q.onda += n; }, 'cazador'),
  si('soga', 0, 3, '+60 % de daño en el corte que sigue al gancho', 'soga', 'cazador'),
  si('contragolpe', 1, 3, '+40 % de daño en los tres golpes que siguen a un parry', 'contragolpe', 'cazador'),
  si('estocada', 1, 2, 'El tercer corte recarga la mitad de la embestida', 'estocada', 'cazador'),
  si('sin-suelo', 1, 3, 'Cada corte sin tocar el piso suma +7 % de daño (hasta seis)', 'sinSuelo', 'cazador'),
  // ── Artillera ──
  m('polvora', 0, 3, 'El cohete propio lanza más lejos', (q, n) => { q.empuje += 0.18 * n; }, 'artillera'),
  m('turbina', 0, 3, 'El planeo dura más y va más rápido', (q, n) => { q.planeo += 0.6 * n; }, 'artillera'),
  m('culata', 0, 3, 'Escopeta: más daño y más retroceso para volar', (q, n) => { q.culata += n; }, 'artillera'),
  m('contrafuego', 1, 2, 'Tras un desvío con la escopeta, +1 disparo potenciado', (q, n) => { q.contrafuego += n; }, 'artillera'),
  m('colchon', 1, 1, 'Los cohetes propios no quitan tiempo y recargan impulso', (q, n) => { q.colchon += n; }, 'artillera'),
  m('guia', 1, 2, 'Los cohetes persiguen a los enemigos', (q, n) => { q.guia += n; }, 'artillera'),
  m('racimo', 2, 2, 'Cada explosión provoca otras más chicas', (q, n) => { q.racimo += n; }, 'artillera'),
  si('metralla', 1, 3, '+40 % de daño de los cohetes a lo que tocó la escopeta (3 s)', 'metralla', 'artillera'),
  si('sobrecarga', 0, 3, '+22 % de daño con cohetes disparados en el aire', 'sobrecarga', 'artillera'),
  si('recambio', 1, 3, 'Acertar un cohete adelanta la recarga de la escopeta', 'recambio', 'artillera'),
  // ── Péndulo ──
  m('dentado', 0, 3, 'La rueda es más ancha y alcanza a más enemigos', (q, n) => { q.disco += 0.3 * n; }, 'pendulo'),
  m('nudillo', 1, 3, 'La rueda rebota de un enemigo a otro', (q, n) => { q.rebotes += 2 * n; }, 'pendulo'),
  m('choque', 1, 3, 'El lance explota al llegar', (q, n) => { q.pinball += n; }, 'pendulo'),
  m('eslabon', 1, 3, 'Cada lance sin tocar el suelo suma +12 % de daño', (q, n) => { q.eslabon += 0.12 * n; }, 'pendulo'),
  m('remolino', 1, 2, 'La rueda clavada atrae enemigos y dura más', (q, n) => { q.remolino += n; }, 'pendulo'),
  m('orbita', 2, 3, 'Una hoja gira alrededor y daña a quien se acerca', (q, n) => { q.orbita += n; }, 'pendulo'),
  si('cuerda', 0, 3, 'Atajar la rueda da +9 % de daño por 5 s (hasta cuatro veces)', 'cuerda', 'pendulo'),
  si('campanada', 1, 3, 'Cada ocho golpes de rueda suena una campanada que daña alrededor', 'campanada', 'pendulo'),
  si('contrapeso', 1, 2, '+45 % de daño en el tiro de rueda que sigue a un lance', 'contrapeso', 'pendulo'),
  // ── Veladora ──
  m('cera', 0, 3, 'Las velas duran más', (q, n) => { q.cera += n; }, 'veladora'),
  m('tiza', 0, 3, 'El círculo de tres velas quema más', (q, n) => { q.circulo += n; }, 'veladora'),
  m('despedida', 1, 3, 'Cambiar de lugar con una vela explota más fuerte', (q, n) => { q.trueque += n; }, 'veladora'),
  m('responso', 1, 3, 'El definitivo pega más por cada vela encendida', (q, n) => { q.responso += n; }, 'veladora'),
  m('nube', 2, 2, '+1 polilla en cada ataque', (q, n) => { q.nube += n; }, 'veladora'),
  si('procesion', 0, 3, '+8 % de daño por cada vela encendida', 'procesion', 'veladora'),
  si('mecha-doble', 1, 2, 'Cambiar de lugar prende fuego, y lo que arde recibe +25 % de daño', 'mechaDoble', 'veladora'),
  si('sonambula', 1, 3, 'Las polillas que aciertan alargan las velas', 'sonambula', 'veladora'),
  // ── Hilandera ──
  m('ojal', 0, 3, 'Jalar las hebras pega más fuerte', (q, n) => { q.hebra += n; }, 'hilandera'),
  m('bobina', 0, 3, 'Los hilos llegan más lejos y duran más', (q, n) => { q.hilo += n; }, 'hilandera'),
  m('filigrana', 1, 3, 'Los hilos tendidos hacen más daño', (q, n) => { q.corte += n; }, 'hilandera'),
  m('honda', 1, 3, 'Salir lanzado de un hilo daña y cose a los enemigos', (q, n) => { q.honda += n; }, 'hilandera'),
  m('nudo-ciego', 1, 3, 'Los enemigos cosidos explotan al chocar entre sí', (q, n) => { q.nudo += n; }, 'hilandera'),
  m('telar', 1, 2, '+1 hilo tendido a la vez', (q, n) => { q.telar += n; }, 'hilandera'),
  m('puntada', 2, 2, 'La aguja rebota y cose a otro enemigo', (q, n) => { q.puntada += n; }, 'hilandera'),
  si('red', 0, 3, '+12 % de daño por cada hilo tendido', 'red', 'hilandera'),
  si('alfiler', 1, 3, '+30 % de daño a los enemigos con cuatro hebras o más', 'alfiler', 'hilandera'),
  si('lanzadera', 1, 2, 'Correr por un hilo tira agujas solas y recarga el jalón', 'lanzadera', 'hilandera'),
  // ── Tratos: dan mucho y cobran siempre. Uno de los tres lugares casi siempre es para ellos ──
  trato('vidrio', 2, '+40 % de daño con todo', 'Los golpes recibidos quitan 30 % más tiempo', (q, n) => { q.dano += 0.4 * n; q.fragil *= 1.3 ** n; }),
  trato('plomo', 2, 'Los golpes recibidos quitan 30 % menos tiempo', '−12 % de velocidad y −8 % de salto', (q, n) => { q.fragil *= 0.7 ** n; q.velocidad -= 0.12 * n; q.salto -= 0.08 * n; }),
  trato('usura', 2, '+50 % a todo el tiempo que se gana', 'El reloj corre 20 % más rápido', (q, n) => { q.reloj += 0.5 * n; q.gasto += 0.2 * n; }),
  trato('apuesta', 1, '+70 % de daño con menos de 30 s en el reloj', '−20 % de daño con más de 80 s en el reloj', (q) => { q.apuesta = 1; }),
  trato('hambre', 2, 'Cada baja suma +8 % de daño por 5 s', '−15 % de daño si pasan 5 s sin bajas', (q, n) => { q.hambre += n; }),
  trato('reliquia', 1, '+5 % de daño por cada sala vencida', 'Empieza con −15 % de daño', (q) => { q.reliquia = 1; }),
  trato('coleccion', 1, '+2,5 % de daño por cada mejora que se lleve', 'Los golpes recibidos quitan 20 % más tiempo', (q) => { q.coleccion = 1; q.fragil *= 1.2; }),
  trato('mazo', 2, '+45 % de daño con todo', '−20 % de velocidad de ataque', (q, n) => { q.dano += 0.45 * n; q.cadencia -= 0.2 * n; }),
  trato('aguijon', 2, '+35 % de velocidad de ataque', '−18 % de daño con todo', (q, n) => { q.cadencia += 0.35 * n; q.dano -= 0.18 * n; }),
  trato('una-carga', 1, 'El impulso hace mucho daño a lo que atraviesa', '−1 impulso', (q) => { q.estela += 3; q.cargas -= 1; }),
  trato('sonambulo', 1, '−25 % de gravedad y +1 salto en el aire', '−25 % de daño con los pies en el piso', (q) => { q.gravedad *= 0.75; q.saltosAereos += 1; q.sonambulo = 1; }),
  trato('sin-devolver', 1, 'En cada reino, el útil llega con tres usos', 'No se recarga hasta la próxima puerta', (q) => { q.sinCarga = 1; }),
  trato('sanguijuela', 1, 'Cada baja devuelve mucho más tiempo', 'Terminar una sala ya no da tiempo', (q) => { q.curaBaja += 10; q.sinSala = 1; }),
];
/** Mejoras que solo tocan una habilidad: [0 secundaria o 1 especial, cuál]. Con otra puesta no harían nada, así que no salen. */
export const USA: Record<string, [0 | 1, number]> = { soga: [1, 0], lanzadera: [1, 0], 'mecha-doble': [1, 0], cadena: [1, 0], latigazo: [1, 0], culata: [0, 0], contrafuego: [0, 0], remolino: [1, 0], ojal: [1, 0], 'nudo-ciego': [1, 0] };
/** Mejoras que no hacen nada sin otra que las encienda. */
export const PIDE: Record<string, string> = { detona: 'brasa' };
/** Obras maestras: aparecen al tener las dos mejoras que juntan, y cambian la forma de jugar. */
const obra = (id: string, de: [string, string], texto: string, pon: (m: Mods) => void, clase?: ClaseId): Mejora => ({ id, r: 3, max: 1, texto, pon, clase, nombre: APODO[id], de });
export const OBRAS: Mejora[] = [
  obra('tormenta', ['rayo', 'brasa'], 'Cada baja lanza rayos a dos enemigos más y los prende', (q) => { q.tormenta = 1; }),
  obra('cometa', ['meteoro', 'suela'], 'Pisotón: doble daño, recarga el impulso y rebota más alto', (q) => { q.cometa = 1; }),
  obra('derrumbe', ['bolos', 'puntera'], 'Un enemigo pateado contra algo explota como un caldero', (q) => { q.derrumbe = 1; }),
  obra('mediodia', ['vertigo', 'frenesi'], 'La hora dorada llega antes (con rango A) y dura más', (q) => { q.dorada = 1; }),
  obra('guadana', ['media-luna', 'pulso'], 'Todos los cortes salen volando, no solo el tercero', (q) => { q.guadana = 1; }, 'cazador'),
  obra('avispero', ['racimo', 'guia'], 'Las explosiones extra de cada cohete persiguen enemigos', (q) => { q.avispero = 1; }, 'artillera'),
  obra('avalancha', ['bolos', 'culata'], 'Un enemigo lanzado contra algo explota como un caldero', (q) => { q.derrumbe = 1; }, 'artillera'),
  obra('planetario', ['orbita', 'nudillo'], '+2 hojas alrededor, más lejos y con más daño', (q) => { q.planetario = 1; }, 'pendulo'),
  obra('velorio', ['tiza', 'nube'], '+2 polillas por ataque, y el círculo quema el doble', (q) => { q.nube += 2; q.circulo = q.circulo * 2 + 1; }, 'veladora'),
  obra('filo-eterno', ['contragolpe', 'soga'], 'Lo cargado por un parry o por el gancho no se vence hasta usarlo', (q) => { q.filoEterno = 1; }, 'cazador'),
  obra('infierno', ['metralla', 'sobrecarga'], 'Lo marcado por la escopeta explota al morir por un cohete', (q) => { q.infierno = 1; }, 'artillera'),
  obra('medianoche', ['cuerda', 'campanada'], 'La campanada suena cada cinco golpes y llega más lejos', (q) => { q.medianoche = 1; }, 'pendulo'),
  obra('aquelarre', ['procesion', 'mecha-doble'], 'Las velas suman el doble, y plantar una recarga el cambio de lugar', (q) => { q.aquelarre = 1; }, 'veladora'),
  obra('tapiz', ['red', 'alfiler'], 'Los hilos tendidos también cosen a quien los cruza', (q) => { q.tapiz = 1; }, 'hilandera'),
  obra('mortaja', ['puntada', 'nudo-ciego'], 'La aguja cose a dos enemigos más y el choque explota el doble', (q) => { q.puntada += 2; q.nudo *= 2; }, 'hilandera'),
];
/** Lo que alguien del pueblo deja en la puerta antes de subir. Se elige uno al empezar y manda sobre toda la subida; varios no tocan números sino la partida: ver `regalar`. */
const don = (id: string, texto: string, pon: Mejora['pon'] = () => {}, contra?: string): Mejora => ({ id, nombre: APODO[id], r: 2, max: 1, texto, contra, pon });
export const DONES: Mejora[] = [
  don('adelanto', '+45 segundos en el reloj', (q) => { q.reloj -= 0.1; }, 'Todo el tiempo que se gane después rinde 10 % menos'),
  don('repetir', 'Dos mejoras comunes al azar, ya puestas'),
  don('letra-chica', 'Una mejora épica al azar, ya puesta', undefined, 'Se empieza con 30 segundos menos'),
  don('siete', 'Al quedarse sin tiempo por primera vez, se revive', (q) => { q.vidas += 1; }),
  don('liviana', '+20 % de velocidad y +1 salto en el aire', (q) => { q.velocidad += 0.2; q.saltosAereos += 1; q.fragil *= 1.4; }, 'Los golpes recibidos quitan 40 % más tiempo'),
  don('feria', 'Casi todas las salas traen un evento especial', (q) => { q.feria = 1; }),
  don('mecha', 'El doble de calderos explosivos en las salas', (q) => { q.mecha = 1; }),
  don('botas', 'La patada hace el doble de daño', (q) => { q.patada += 4; q.dano -= 0.15; }, '−15 % de daño con el arma'),
  don('caceria', 'Más capos, y cada uno deja +20 segundos', (q) => { q.caceria = 1; }),
];
/** Los grabados de MOTÍN y REVUELTA, y los atributos de SIN FIN: ver grabados.ts. No salen nunca en una oferta común. */
const fijo = (id: string, max: number, texto: string, pon: Mejora['pon']): Mejora => ({ id, nombre: APODO[id], r: 2, max, texto, pon });
export const FIJAS: Mejora[] = [
  fijo('g-filo', 4, 'Rompe una capa de lacre y suma +10 % de daño', (q, n) => { q.dano += 0.1 * n; }),
  fijo('g-cuero', 4, 'Aguanta una capa de lacre: los golpes quitan 8 % menos', (q, n) => { q.fragil *= 0.92 ** n; }),
  fijo('g-senal', 4, '+12 % a todo el tiempo que se gana', (q, n) => { q.reloj += 0.12 * n; }),
  fijo('g-pulso', 4, '+7 % de velocidad de ataque y +4 % al correr', (q, n) => { q.cadencia += 0.07 * n; q.velocidad += 0.04 * n; }),
  fijo('r-fuerza', 99, '+30 % de daño, para siempre', (q, n) => { q.dano += 0.3 * n; }),
  fijo('r-tinta', 99, 'Los golpes quitan 14 % menos tiempo, para siempre', (q, n) => { q.fragil *= 0.86 ** n; }),
  fijo('r-senal', 99, '+18 % a todo el tiempo que se gane, para siempre', (q, n) => { q.reloj += 0.18 * n; }),
  fijo('r-memoria', 99, 'Se vuelve a empezar con mejoras raras ya elegidas y +8 % de velocidad de ataque', (q, n) => { q.cadencia += 0.08 * n; }),
];
/** De a dos, las salas las arma el anfitrión: estos no le servirían de nada al invitado. */
export const DEL_CASTILLO: ReadonlySet<string> = new Set(['feria', 'mecha', 'caceria', 'siete', 'adelanto', 'letra-chica']);
const TODAS = [...MEJORAS, ...OBRAS, ...DONES, ...FIJAS];
export const MEJORA_IDS: ReadonlySet<string> = new Set(TODAS.map((x) => x.id));
export const mejora = (id: string): Mejora => TODAS.find((x) => x.id === id)!;
export type Motivo = 'nivel' | 'altar' | 'jefe' | 'rama' | 'sello' | 'don' | 'grabado' | 'reimpresion';
export interface Oferta { motivo: Motivo; ops: { id: string; costo: number }[] }
/** Segundos que pide el altar según la rareza. */
export const PRECIO: Record<Rareza, number> = { 0: 8, 1: 15, 2: 26, 3: 30 };
const PESO: Record<Motivo, [number, number, number]> = { nivel: [50, 38, 12], rama: [0, 82, 18], jefe: [0, 55, 45], altar: [45, 40, 15], sello: [0, 0, 100], don: [0, 0, 100], grabado: [0, 0, 100], reimpresion: [0, 0, 100] };

export class Mejoras {
  tiene = new Map<string, number>(); private clase: ClaseId; private abiertas: Set<string>; private kit: readonly number[]; private vedadas: ReadonlySet<string>;
  /** `vedadas`: las que un juramento deja sin efecto. */
  constructor(clase: ClaseId, abiertas: readonly string[] = [], kit: readonly number[] = [0, 0], vedadas: readonly string[] = []) { this.kit = kit; this.vedadas = new Set(vedadas); this.clase = clase; this.abiertas = new Set(abiertas); }
  n(id: string): number { return this.tiene.get(id) ?? 0; }
  get total(): number { let t = 0; for (const n of this.tiene.values()) t += n; return t; }
  /** Las que salieron de cartas: sin grabados ni atributos. */ get sueltas(): number { let t = 0; for (const [id, n] of this.tiene) if (!/^[gr]-/.test(id)) t += n; return t; }
  borrar(si: (id: string) => boolean): void { for (const id of [...this.tiene.keys()]) if (si(id)) this.tiene.delete(id); }
  sumar(id: string): void { this.tiene.set(id, this.n(id) + 1); }
  /** Las obras van al final: multiplican lo que ya hay. */ mods(): Mods { const q = modsBase(), l = [...this.tiene].map(([id, n]) => ({ x: mejora(id), n })).sort((a, b) => Number(a.x.r === 3) - Number(b.x.r === 3)); for (const { x, n } of l) x.pon(q, n); return q; }
  /** Las obras maestras que ya se pueden forjar. */
  get obras(): Mejora[] { return OBRAS.filter((o) => (!o.clase || o.clase === this.clase) && !this.n(o.id) && o.de!.every((id) => this.n(id) > 0)); }
  /** Si esta mejora le haría algo a quien juega ahora. */
  sirve(x: Mejora): boolean { const u = USA[x.id], p = PIDE[x.id]; return !this.vedadas.has(x.id) && (x.id !== 'puntera' || PATEA[this.clase]) && (!u || (this.kit[u[0]] ?? 0) === u[1]) && (!p || this.n(p) > 0); }
  /** Tres mejoras distintas que todavía entran. Las de tu clase salen el doble. */
  ofrecer(az: Azar, motivo: Motivo, invitado = false): Oferta {
    if (motivo === 'don') return { motivo, ops: az.baraja(DONES.filter((x) => !invitado || !DEL_CASTILLO.has(x.id))).slice(0, 3).map((x) => ({ id: x.id, costo: 0 })) };
    const pool = MEJORAS.filter((x) => !x.contra && this.sirve(x) && (!x.clase || x.clase === this.clase) && (!x.candado || this.abiertas.has(x.id)) && this.n(x.id) < x.max), ops: Oferta['ops'] = [], P = PESO[motivo];
    while (ops.length < 3 && pool.length) {
      const hay = ([0, 1, 2] as const).map((r) => (pool.some((x) => x.r === r) ? P[r] + 0.01 : 0)); let t = az.sig() * (hay[0] + hay[1] + hay[2]), r = 0; while (r < 2 && (t -= hay[r]) > 0) r++; while (!hay[r]) r = (r + 1) % 3;
      const l = pool.filter((x) => x.r === r).flatMap((x) => (x.clase ? [x, x] : [x])), e = az.de(l); pool.splice(pool.indexOf(e), 1); ops.push({ id: e.id, costo: motivo === 'altar' ? PRECIO[e.r] : 0 });
    }
    const tr = MEJORAS.filter((x) => x.contra && this.sirve(x) && this.n(x.id) < x.max); if (tr.length && ops.length === 3 && motivo !== 'sello' && az.sig() < (motivo === 'nivel' ? 0.7 : 0.45)) ops[2] = { id: az.de(tr).id, costo: motivo === 'altar' ? PRECIO[1] : 0 };
    const o = this.obras; if (o.length) ops[Math.min(1, ops.length)] = { id: az.de(o).id, costo: motivo === 'altar' ? PRECIO[3] : 0 }; // una obra lista siempre ocupa el centro
    return { motivo, ops };
  }
}
/** Estilo que pide cada nivel. */
export const paraNivel = (n: number): number => 240 + 330 * n + 32 * n * n;
