// La gira: salas cortas donde cada una pide un solo gesto y no deja seguir sin hacerlo; la última es el laboratorio, y de ahí nadie saca a nadie.
// Puro: el curso, los pasos y cuándo se da cada uno por sabido. Es el único lugar donde el juego le habla de «tú» a quien juega.
import { aConector, aDir, aMundo, type Castillo, type Colocado } from './castillo.ts';
import { PATEA, type ClaseId } from './clases.ts';
import { laboratorio } from './laboratorio.ts';
import type { Clave } from './enemigos.ts';
import { Obra, type Region, type TramoDato } from './obra.ts';
import type { Partida, Sucedido } from './partida.ts';
import { dist, resta, v3, type V3 } from './vec.ts';

/** Mover y saltar: un escalón que un solo salto no alcanza. */
function salto(): Obra { return new Obra('gira-salto', 'pasillo').cascaron(16, -1, 13, 30, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 4.9 }], 'reja').caja(0, 0, 23, 14, 4.9, 12, 'piso').salida(0, 4.9, 30).ruta([0, 0, 2], [0, 0, 13], [0, 4.9, 20], [0, 4.9, 29]); }
/** Un muro con una rendija: de pie no se pasa. */
function rendija(): Obra { return new Obra('gira-slide', 'pasillo').cascaron(16, -1, 11, 28, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 0 }], 'reja').caja(0, 1.3, 14.5, 14, 8.7, 3).salida(0, 0, 28).ruta([0, 0, 2], [0, 0, 11], [0, 0, 18], [0, 0, 27]); }
/** Un hueco que se cruza de un salto con impulso. */
function hueco(): Obra { return new Obra('gira-impulso', 'pasillo').cascaron(16, -15, 12, 36, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 0 }], 'reja', false).caja(0, -15, 6, 14, 15, 10, 'piso').caja(0, -15, 28.5, 14, 15, 13, 'piso').vacio(0, -10, 16.5, 14, 11).salida(0, 0, 36).ruta([0, 0, 2], [0, 0, 10], [0, 0, 23], [0, 0, 35]); }
/** Un hueco largo con una placa azul a cada lado. */
function pared(): Obra { return new Obra('gira-pared', 'pasillo').cascaron(14, -15, 13, 48, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 0 }], 'reja', false).caja(0, -15, 6, 12, 15, 10, 'piso').caja(0, -15, 41, 12, 15, 12, 'piso').correr(5.75, 0.3, 22, 27, 6).correr(-5.75, 0.3, 22, 27, 6).vacio(0, -10, 23, 12, 24).salida(0, 0, 48).ruta([0, 0, 2], [0, 0, 10], [5, 1, 23], [0, 0, 36], [0, 0, 47]); }
/** Un riel sobre un hueco largo y, del otro lado, una plataforma de salto hacia una cornisa. */
function rieles(): Obra { return new Obra('gira-riel', 'pasillo').cascaron(18, -15, 20, 60, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 7.4 }], 'reja', false).caja(0, -15, 6, 16, 15, 10, 'piso').caja(0, -15, 42, 16, 15, 18, 'piso').caja(0, -15, 55, 16, 22.4, 8, 'piso').vacio(0, -10, 22, 16, 22).riel('cadena', [[0, 0.9, 8.5], [0, 2.4, 16], [0, 2.6, 26], [0, 1.2, 36]]).tambor(0, 0.9, 45.5, 2.4, 19).salida(0, 7.4, 60).ruta([0, 0, 2], [0, 0, 9], [0, 0, 38], [0, 7.4, 53], [0, 7.4, 59]); }
/** La plataforma va a un costado: en el medio tapaba la puerta y su señal. */
function plaza(id: string): Obra { return new Obra(id, 'pasillo').cascaron(32, -1, 16, 36, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 0 }], 'reja').losa(11, 6.6, 21, 9, 13, 0.8).ancla([4.5, 10, 21]).salida(0, 0, 36).puesto('suelo', [-9, 0, 24], [9, 0, 24], [0, 0, 27], [-11, 0, 15], [11, 0, 15], [-5, 0, 30], [5, 0, 30]).ruta([0, 0, 2], [0, 0, 12], [0, 0, 24], [0, 0, 34]); }

/** Dónde se pelea, dónde se aprende el reloj, cuál es de otro reino y cuál es el laboratorio. */ export const PELEA = 5, RELOJ = 6, REINO = 7, LAB = 8;
/** Las salas en fila. Se levanta como el castillo sin fin: cada una con su reja de atrás, para soltar las que ya no se usan. */
export function curso(): Castillo {
  const reloj = plaza('gira-reloj').disco('tiempo', [-7, 1.3, 18], [7, 1.3, 18], [0, 1.3, 22]), l: [TramoDato, Region][] = [[salto().cierra().d, 'fragua'], [rendija().cierra().d, 'viento'], [hueco().cierra().d, 'temple'], [pared().cierra().d, 'filo'], [rieles().cierra().d, 'viento'], [plaza('gira-pelea').cierra().d, 'fragua'], [reloj.cierra().d, 'filo'], [plaza('gira-reino').cierra().d, 'viento'], [laboratorio().d, 'fragua']], tramos: Colocado[] = [];
  l.forEach(([dato, region], i) => {
    const c: Colocado = { i, id: dato.id, dato, region, paso: i, rama: -1, o: v3(), q: 0, espejo: false, vols: [], lienzo: i === REINO ? 'damero' : i === LAB ? 'taller' : 'alba' };
    if (i) { const k = aConector(tramos[i - 1], tramos[i - 1].dato.salidas[0]); c.o = resta(k.p, aDir(c, dato.entradas[0].p)); } c.vols = dato.volumenes.map((b) => ({ min: aMundo(c, b.min), max: aMundo(c, b.max) })); tramos.push(c);
  });
  return { semilla: 5, tramos, pasos: tramos.map((c) => [c.i]), subida: 0, huella: [], brote: { sal: { p: v3(), q: 0 }, n: 0, region: 'filo' } };
}

export type Tecla = 'adelante' | 'izquierda' | 'atras' | 'derecha' | 'salto' | 'slide' | 'impulso' | 'fuego' | 'alt' | 'patada' | 'especial' | 'final' | 'prestado' | 'raton' | 'tab';
export interface Paso { id: string; sala: number; icono: string; teclas: Tecla[]; /** La orden, en pocas palabras. */ que: string; /** Para qué sirve y cuándo. */ para: string; /** Cuántas veces hace falta, si se cuenta. */ veces?: number; /** Cuántas van. */ van: (G: Gira) => number; /** Quiénes tienen que estar en pie mientras tanto. */ con?: [Clave, number]; entra?: (g: Partida) => void; sigue?: (g: Partida) => void; /** Lección del juego que ya no hace falta repetir. */ sabe?: string; /** Solo se lee: se sigue con un clic. */ lee?: boolean }

type Propio = { icono: string; que: string; para: string; ev: string[]; con: [Clave, number]; veces?: number };
/** Lo que cambia de un personaje a otro: ataque, secundario, especial, definitivo y la jugada que lo vuelve suyo. */
const DE: Record<ClaseId, { arma: string; ataque: string; alt: Propio; especial: Propio; final: Propio; jugada: { icono: string; que: string; para: string; teclas: Tecla[]; veces: number; van: (G: Gira) => number } }> = {
  cazador: { arma: 'katana', ataque: 'Corta lo que tienes enfrente. El tercer corte seguido pega más.', alt: { icono: 'desvio', que: 'DEVUELVE EL DISPARO', para: 'Toca justo antes de que te pegue. También frena golpes, y te da tiempo.', ev: ['parry'], con: ['tirador', 1] }, especial: { icono: 'gancho', que: 'ENGÁNCHATE A LO ALTO', para: 'Mira una pared o el anillo del techo. Sirve para subir y para salir de un apuro.', ev: ['gancho'], con: ['enjambre', 1] }, final: { icono: 'tajo', que: 'USA EL DEFINITIVO', para: 'Corta a todos los que veas. Se carga peleando con estilo: guárdalo para cuando te rodeen.', ev: ['tajo'], con: ['enjambre', 5] },
    jugada: { icono: 'katana', que: 'CORTA SIN TOCAR EL PISO', para: 'Cada corte en el aire te sostiene arriba: salta, corta y no bajes.', teclas: ['salto', 'fuego'], veces: 3, van: (G) => G.cuenta['corte-aire'] ?? 0 } },
  artillera: { arma: 'cohete', ataque: 'Cohetes que explotan: apunta al piso, cerca de los enemigos.', alt: { icono: 'escopeta', que: 'TIRA DE CERCA', para: 'Pega fuerte de cerca, y apuntando al piso te despega.', ev: ['escopeta'], con: ['enjambre', 2] }, especial: { icono: 'planeo', que: 'SALTA Y SOSTÉN', para: 'En el aire, sostener el salto te deja planear.', ev: ['planea'], con: ['enjambre', 1] }, final: { icono: 'salva', que: 'USA EL DEFINITIVO', para: 'Una lluvia de cohetes, y tú sales detrás hacia donde apuntes. Se carga peleando con estilo: guárdalo para cuando te rodeen.', ev: ['salva'], con: ['enjambre', 5] },
    jugada: { icono: 'cohete', que: 'VUELA CON TU COHETE', para: 'Mira al piso, salta y dispara: la explosión te lanza hacia arriba.', teclas: ['salto', 'fuego'], veces: 2, van: (G) => G.cuenta['cohete-salto'] ?? 0 } },
  pendulo: { arma: 'disco', ataque: 'Lanza la rueda: golpea al ir y al volver.', alt: { icono: 'lance', que: 'LÁNZATE', para: 'Te lleva de golpe hacia donde miras: para entrar y para salir.', ev: ['lance'], con: ['enjambre', 2] }, especial: { icono: 'clava', que: 'TIRA LA RUEDA Y CLÁVALA', para: 'Con la rueda en vuelo: se queda girando ahí y nadie pasa.', ev: ['clava'], con: ['enjambre', 2] }, final: { icono: 'caza', que: 'USA EL DEFINITIVO', para: 'La rueda persigue a todos. Se carga peleando con estilo: guárdalo para cuando te rodeen.', ev: ['caza'], con: ['enjambre', 5] },
    jugada: { icono: 'lance', que: 'LÁNZATE TRES VECES', para: 'Cada enemigo que tocas te devuelve el lance: ve de uno a otro sin parar.', teclas: ['alt'], veces: 3, van: (G) => G.cuenta.lance ?? 0 } },
  hilandera: { arma: 'aguja', ataque: 'Agujas rápidas, de lejos. Cada una deja una hebra cosida.', alt: { icono: 'hilo', que: 'TIENDE UN HILO', para: 'Mira una pared: el hilo es un riel por el que puedes correr.', ev: ['hilo'], con: ['enjambre', 1] }, especial: { icono: 'jala', que: 'COSE A DOS Y JALA', para: 'Pégales con agujas a dos y después jala: chocan entre sí.', ev: ['jala'], con: ['enjambre', 3] }, final: { icono: 'cierre', que: 'USA EL DEFINITIVO', para: 'Cose la sala entera y la cierra. Se carga peleando con estilo: guárdalo para cuando te rodeen.', ev: ['cierre'], con: ['enjambre', 5] },
    jugada: { icono: 'riel', que: 'CORRE POR TU HILO', para: 'Tiende uno y salta encima: así cruzas la sala por el aire.', teclas: ['alt', 'salto'], veces: 1, van: (G) => G.cuenta.riel ?? 0 } },
  veladora: { arma: 'farol', ataque: 'Polillas que buscan solas al enemigo.', alt: { icono: 'vela', que: 'PLANTA UNA VELA', para: 'Las velas pelean por ti: déjalas donde vayan a pasar.', ev: ['vela'], con: ['enjambre', 1] }, especial: { icono: 'trueque', que: 'CAMBIA DE LUGAR CON ELLA', para: 'Planta una vela, aléjate, mírala y vuelve al instante.', ev: ['trueque'], con: ['enjambre', 1] }, final: { icono: 'misa', que: 'USA EL DEFINITIVO', para: 'El aro del piso muestra hasta dónde llega. Se carga peleando con estilo: guárdalo para cuando te rodeen.', ev: ['misa'], con: ['enjambre', 5] },
    jugada: { icono: 'vela', que: 'CIERRA EL CÍRCULO', para: 'Con tres velas plantadas se cierra un círculo que quema a quien quede adentro.', teclas: ['alt'], veces: 3, van: (G) => Math.max(G.cuenta.circulo ? 3 : 0, Math.min(3, (G.g.clase as { velas?: unknown[] }).velas?.length ?? 0)) } },
};
const cuenta = (...k: string[]) => (G: Gira): number => k.reduce((s, x) => s + (G.cuenta[x] ?? 0), 0);
/** Pelear con un personaje: igual en la gira que en el laboratorio. */
function pelea(c: ClaseId, sala: number): Paso[] {
  const D = DE[c], propio = (id: string, tecla: Tecla[], P: Propio): Paso => ({ id, sala, icono: P.icono, teclas: tecla, que: P.que, para: P.para, veces: P.veces, van: cuenta(...P.ev), con: P.con, sabe: `${id}-${c}` });
  return [
    { id: 'fuego', sala, icono: D.arma, teclas: ['fuego'], que: 'TUMBA A DOS', para: D.ataque, veces: 2, van: cuenta('muerte'), con: ['enjambre', 2], sabe: `fuego-${c}` },
    propio('alt', ['alt'], D.alt),
    ...(PATEA[c] ? [{ id: 'patada', sala, icono: 'patada', teclas: ['patada'] as Tecla[], que: 'PATEA A UNO', para: 'De cerca: corta su golpe y lo manda contra los demás.', van: cuenta('patada', 'ejecuta', 'voladora'), con: ['enjambre', 2] as [Clave, number], sabe: 'patada' }] : []),
    propio('especial', [c === 'artillera' ? 'salto' : 'especial'], D.especial),
    { ...propio('final', ['final'], D.final), sigue: (g) => { g.estilo.carga = 1; } },
  ];
}
/** La práctica de un personaje, en el laboratorio: lo básico y su jugada. */
export const practica = (c: ClaseId, sala = 0): Paso[] => [...pelea(c, sala), { id: 'jugada', sala, icono: DE[c].jugada.icono, teclas: DE[c].jugada.teclas, que: DE[c].jugada.que, para: DE[c].jugada.para, veces: DE[c].jugada.veces, van: DE[c].jugada.van, con: ['enjambre', 2] }];
const lee = (id: string, sala: number, icono: string, que: string, para: string, mas: Partial<Paso> = {}): Paso => ({ id, sala, icono, teclas: ['fuego'], que, para, lee: true, van: (G) => (G.t > 0.8 && G.cuenta.sigue ? 1 : 0), ...mas });
/** Mientras se lee, el reloj se ve correr pero nadie se queda sin tiempo. */ const calma = (g: Partida): void => { g.reloj = Math.max(g.reloj, 25); };

export function pasos(c: ClaseId): Paso[] {
  const llega = (sala: number, z: number, y = -9) => (G: Gira): number => { const p = G.aca(sala); return p.z > z && p.y > y && G.g.jugador.enSuelo ? 1 : 0; }, cruza = (id: string, sala: number, que: string, para: string): Paso => ({ id, sala, icono: 'mapa', teclas: ['adelante'], que, para, van: (G) => (G.g.tramo > sala && G.aca(sala + 1).z > 3 ? 1 : 0) });
  return [
    { id: 'mirar', sala: 0, icono: 'ojo', teclas: ['raton'], que: 'MIRA ALREDEDOR', para: 'Mueves la cabeza con el ratón.', van: (G) => (G.giro > 1.6 ? 1 : 0) },
    { id: 'mover', sala: 0, icono: 'mover', teclas: ['adelante', 'izquierda', 'atras', 'derecha'], que: 'CORRE', para: 'Si te quedas quieto te pegan. En este juego siempre estás en movimiento.', van: (G) => (G.anduvo > 9 ? 1 : 0), sabe: 'mover' },
    { id: 'salto', sala: 0, icono: 'salto', teclas: ['salto', 'salto'], que: 'SALTA, Y OTRA VEZ EN EL AIRE', para: 'El segundo salto te sube a lo que el primero no alcanza.', van: llega(0, 17, 4.6), sabe: 'salto' },
    { id: 'slide', sala: 1, icono: 'slide', teclas: ['slide'], que: 'CORRE Y DESLÍZATE', para: 'Pasas por abajo, esquivas y tomas velocidad. Sostén la tecla.', van: llega(1, 16.6), sabe: 'slide' },
    { id: 'impulso', sala: 2, icono: 'impulso', teclas: ['salto', 'impulso'], que: 'SALTA E IMPÚLSATE', para: 'Un envión hacia donde te mueves. Mientras dura no te pegan.', van: (G) => (cuenta('impulso', 'embiste')(G) && llega(2, 21.6)(G) ? 1 : 0), sabe: 'impulso' },
    { id: 'pared', sala: 3, icono: 'pared', teclas: ['salto', 'adelante'], que: 'SALTA A LA PARED Y CORRE', para: 'Pégate al azul sin soltar adelante, y salta para despegarte.', van: llega(3, 34.6), sabe: 'pared' },
    { id: 'riel', sala: 4, icono: 'riel', teclas: ['salto', 'adelante'], que: 'SÚBETE AL RIEL', para: 'Salta encima y te lleva solo. Se puede pelear arriba, y saltar para soltarte.', van: (G) => (cuenta('riel')(G) && llega(4, 32.6)(G) ? 1 : 0), sabe: 'riel' },
    { id: 'tambor', sala: 4, icono: 'resorte', teclas: ['adelante'], que: 'CAE EN LA PLATAFORMA', para: 'El aro claro siempre rebota: cuanto lo pisas, te lanza hacia arriba.', van: llega(4, 51, 6.8) },
    ...pelea(c, PELEA),
    { id: 'pisoton', sala: PELEA, icono: 'suela', teclas: ['salto', 'salto', 'slide'], que: 'SALTA ALTO Y CAE DE GOLPE', para: 'En el aire, la tecla de deslizarse te clava en el piso y levanta a los de abajo.', van: cuenta('pisoton'), con: ['enjambre', 2] },
    ...(PATEA[c] ? [{ id: 'dropkick', sala: PELEA, icono: 'puntera', teclas: ['patada'] as Tecla[], que: 'CARGA LA PATADA Y SUÉLTALA', para: 'Con los dos pies: contra un enemigo, el piso o una pared sales disparado hacia el lado contrario.', van: cuenta('dropkick'), con: ['enjambre', 2] as [Clave, number] }] : []),
    cruza('cruzar', PELEA, 'CRUZA LA PUERTA', 'Con la sala vacía, una flecha marca la salida. Síguela.'),
    lee('tiempo', RELOJ, 'reloj', 'EL TIEMPO ES TU VIDA', 'Ese reloj de arriba es lo único que te mantiene en pie. No hay barra de vida: si llega a cero, se terminó.', { entra: (g) => { g.conReloj = true; g.reloj = 60; g.o.paseo = true; }, sigue: calma }),
    { id: 'gana', sala: RELOJ, icono: 'bajas', teclas: ['fuego'], que: 'TUMBA A TRES', para: 'Cada baja te devuelve segundos. Cuanto más cerca estás, más ganas.', veces: 3, van: cuenta('muerte'), sigue: calma, con: ['enjambre', 3] },
    lee('pierde', RELOJ, 'tinta', 'ASÍ SE PIERDE', 'Eso fue un golpe: te quita segundos y, por un momento, el reloj corre más rápido. Caer al vacío también cuesta.', { entra: (g) => { g.reloj = Math.max(12, g.reloj - 9); g.heridas = 2; g.herida = 6; g.ev('tiempo', { s: -9 }); }, sigue: calma }),
    { id: 'objeto', sala: RELOJ, icono: 'arena', teclas: ['adelante'], que: 'TOMA UN RELOJ', para: 'Los relojes sueltos, las tinajas rotas, los desvíos justos y las jaulas abiertas también suman.', van: cuenta('disco-tomado'), sigue: calma },
    lee('tope', RELOJ, 'usura', 'HAY UN TOPE: 2:30', 'Cuanto más lleno está, menos entra. Algunas reglas lo bajan, y ciertos reinos lo gastan más rápido o más lento.', { sigue: calma }),
    { id: 'nivel', sala: RELOJ, icono: 'floritura', teclas: ['fuego'], que: 'LLENA LA BARRA', para: 'Pelear con estilo llena la barra de abajo. Cada vez que se completa, subes de nivel y ganas una mejora.', van: cuenta('nivel'), entra: (g) => { g.nivel = 1; g.xp = g.pide * 0.6; }, sigue: calma, con: ['enjambre', 3] },
    lee('premio', RELOJ, 'nivel', 'GANASTE UNA MEJORA', 'Dura toda la partida y se suma a las demás. El juego te espera mientras lees. Los jefes y los altares también dan.', { sigue: calma }), /* antes de las cartas: mientras se elige, el cartel no se ve */
    { id: 'mejora', sala: RELOJ, icono: 'nivel', teclas: [], que: 'ELIGE UNA MEJORA', para: 'Lee las tres y quédate con una.', entra: (g) => { g.oferta = { motivo: 'nivel', ops: ['arena', 'temple', 'sangria'].map((id) => ({ id, costo: 0 })) }; g.ev('oferta', { motivo: 'nivel' }); }, van: (G) => (G.t > 0.2 && !G.g.oferta ? 1 : 0), sigue: calma },
    { ...cruza('cruzar-salida', RELOJ, 'PASA POR LA SALIDA', 'Como en cierto juego de mesa: quien pasa por la salida, cobra. Cada sala nueva te da segundos.'), sigue: calma },
    lee('regla', REINO, 'glitch', 'CADA REINO CAMBIA LAS REGLAS', 'Aquí casi no pesas. En otros corres más, ves menos o pegas distinto. La primera vez que entras a uno, el juego se detiene y te lo cuenta.', { entra: (g) => { g.conReloj = false; } }),
    { id: 'util', sala: REINO, icono: 'p-damero', teclas: ['prestado'], que: 'USA EL ÚTIL DEL REINO', para: 'Cada reino te presta el suyo mientras estás adentro. Se recarga con las bajas.', van: cuenta('presta'), con: ['enjambre', 2], sigue: (g) => { g.presta.carga = Math.max(1, g.presta.carga); } },
    { id: 'combina', sala: REINO, icono: 'floritura', teclas: ['salto', 'slide', 'impulso'], que: 'ENCADENA TRES MOVIMIENTOS', para: 'Salta, impúlsate, deslízate, corre por la pared: sin repetir vas más rápido y pegas más.', veces: 3, van: (G) => G.distintos.size },
    { id: 'mapa', sala: REINO, icono: 'mapa', teclas: ['tab'], que: 'MIRA EL MAPA', para: 'Muestra dónde estás y para dónde sigue. Sostén la tecla.', van: cuenta('mapa'), sabe: 'mapa' },
    cruza('cruzar-lab', REINO, 'ENTRA AL LABORATORIO', 'Lo que sigue es tuyo: sin reloj, sin apuro y con todo para probar.'),
  ];
}

/** Después de estos segundos en un mismo paso se ofrece saltearlo. */ export const PACIENCIA = 14;
/** Lo que cuenta como un movimiento distinto. */ const MOVES = new Set(['salto-aire', 'slide', 'impulso', 'embiste', 'pared', 'salto-pared', 'riel', 'gancho', 'lance', 'pisoton', 'tambor', 'trepa', 'cohete-salto', 'dropkick']);
export class Gira {
  g: Partida; readonly pasos: Paso[]; i = 0; /** Segundos en este paso. */ t = 0; cuenta: Record<string, number> = {}; giro = 0; anduvo = 0; private yaw: number; private en: V3; private llama = 0; /** Terminó un paso; con -1 se acabó la gira. */ alPasar: (hecho: Paso, sigue: number) => void = () => {};
  private donde = 0; /** Movimientos distintos en este paso. */ distintos = new Set<string>();
  constructor(g: Partida, l: Paso[] = pasos(g.clase.id)) { this.g = g; this.pasos = l; g.guiada = true; this.yaw = g.jugador.yaw; this.en = { ...g.jugador.pos }; for (const p of g.lev.puertas) if (!p.atras) p.solido.on = true; this.pasos[0].entra?.(g); }
  get paso(): Paso | null { return this.pasos[this.i] ?? null; }
  get van(): number { const p = this.paso; return p ? Math.min(p.veces ?? 1, p.van(this)) : 0; }
  /** Dónde está el jugador, en coordenadas de una sala. */ aca(sala: number): V3 { return resta(this.g.jugador.pos, this.g.castillo.tramos[sala].o); }
  vio(k: string): void { this.cuenta[k] = (this.cuenta[k] ?? 0) + 1; if (MOVES.has(k)) this.distintos.add(k); }
  suceso(s: Sucedido): void { this.vio(s.t); if (s.t === 'voladora' && s.d.que !== 'nada') this.vio('dropkick'); if (s.t === 'corte' && !this.g.jugador.enSuelo) this.vio('corte-aire'); }
  tick(dt: number): void {
    const g = this.g, p = this.paso; if (!p) return; const j = g.jugador; if (g.tramo !== this.donde) { this.donde = g.tramo; g.soltarAntes(g.castillo.tramos[g.tramo].paso - 1); } /* lo que ya se jugó sale de la memoria; la sala recién dejada, no: todavía se ve */ if (p.id !== 'nivel') g.xp = 0; g.recortar(0); this.t += dt; this.giro += Math.abs(Math.atan2(Math.sin(j.yaw - this.yaw), Math.cos(j.yaw - this.yaw))); this.yaw = j.yaw; this.anduvo += Math.min(1, dist(j.pos, this.en)); this.en = { ...j.pos };
    if ((g.clase as { planea?: boolean }).planea) this.vio('planea'); p.sigue?.(g); if (p.con && g.tramo === p.sala) this.poblar(p.con, dt); if (this.van >= (p.veces ?? 1)) this.seguir();
  }
  /** Siempre hay con quién practicar: si faltan, llegan de a uno y lejos. */
  private poblar([k, n]: [Clave, number], dt: number): void { this.llama -= dt; const g = this.g; if (this.llama > 0 || g.rivales.filter((e) => e.k === k && e.vida > 0).length >= n) return; this.llama = 0.5; const l = g.lev.puestos[g.tramo].filter((q) => dist(q.p, g.jugador.pos) > 8 && g.rivales.every((e) => dist(e.pos, q.p) > 2)); if (l.length) g.nacer(k, { ...l[(g.bajas + g.rivales.length) % l.length].p }, g.tramo, 0); }
  /** Da el paso por hecho, a mano o porque salió, y abre la puerta si era el último de su sala. */
  seguir(): void {
    const g = this.g, p = this.paso; if (!p) return; this.i++; this.t = 0; this.cuenta = {}; this.llama = 0.4; const q = this.paso; if (!q || q.sala > p.sala || q.id.startsWith('cruzar')) { for (const d of g.lev.puertas) if (!d.atras && d.tramo <= p.sala && d.tramo < g.castillo.tramos.length - 1) d.solido.on = false; for (const e of g.rivales) if (e.tramo <= p.sala) g.golpear(e, 1e6, 'gira', v3(0, 1, 0)); }
    if (q && !q.id.startsWith('cruzar')) q.entra?.(g); if (!q && p.sala === REINO) { g.conReloj = false; if (g.tramo !== LAB) g.traerA(LAB); g.soltarAntes(LAB); } /* solo queda el laboratorio */ this.cuenta = {}; this.distintos.clear(); this.alPasar(p, q ? this.i : -1);
  }
}
