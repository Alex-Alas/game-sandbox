// La gira: seis salas cortas donde cada una pide un solo gesto y no deja seguir sin hacerlo. Puro: el curso, los pasos y cuándo se da cada uno por sabido.
import { aConector, aDir, aMundo, type Castillo, type Colocado } from './castillo.ts';
import { PATEA, type ClaseId } from './clases.ts';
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
function plaza(id: string): Obra { return new Obra(id, 'pasillo').cascaron(32, -1, 16, 36, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 0 }], 'reja').losa(0, 6.6, 30.5, 14, 7, 0.8).ancla([0, 10, 27]).salida(0, 0, 36).puesto('suelo', [-9, 0, 24], [9, 0, 24], [0, 0, 27], [-11, 0, 15], [11, 0, 15], [-5, 0, 30], [5, 0, 30]).ruta([0, 0, 2], [0, 0, 12], [0, 0, 24], [0, 0, 34]); }

/** Las salas en fila. La última es de otro reino: cruzar es parte de lo que se aprende. */
export function curso(): Castillo {
  const l: [TramoDato, Region][] = [[salto().cierra().d, 'fragua'], [rendija().cierra().d, 'viento'], [hueco().cierra().d, 'temple'], [pared().cierra().d, 'filo'], [plaza('gira-pelea').cierra().d, 'fragua'], [plaza('gira-reino').cierra().d, 'viento']], tramos: Colocado[] = [];
  l.forEach(([dato, region], i) => {
    const c: Colocado = { i, id: dato.id, dato, region, paso: i, rama: -1, o: v3(), q: 0, espejo: false, vols: [], lienzo: i === l.length - 1 ? 'damero' : 'alba' };
    if (i) { const k = aConector(tramos[i - 1], tramos[i - 1].dato.salidas[0]); c.o = resta(k.p, aDir(c, dato.entradas[0].p)); } c.vols = dato.volumenes.map((b) => ({ min: aMundo(c, b.min), max: aMundo(c, b.max) })); tramos.push(c);
  });
  return { semilla: 5, tramos, pasos: tramos.map((c) => [c.i]), subida: 0, huella: [] };
}

export type Tecla = 'adelante' | 'izquierda' | 'atras' | 'derecha' | 'salto' | 'slide' | 'impulso' | 'fuego' | 'alt' | 'patada' | 'especial' | 'final' | 'raton' | 'tab';
export interface Paso { id: string; sala: number; icono: string; teclas: Tecla[]; /** La orden, en pocas palabras. */ que: string; /** Para qué sirve y cuándo. */ para: string; /** Cuántas veces hace falta, si se cuenta. */ veces?: number; /** Cuántas van. */ van: (G: Gira) => number; /** Quiénes tienen que estar en pie mientras tanto. */ con?: [Clave, number]; entra?: (g: Partida) => void; sigue?: (g: Partida) => void; /** Lección del juego que ya no hace falta repetir. */ sabe?: string }

type Propio = { icono: string; que: string; para: string; ev: string[]; con: [Clave, number]; veces?: number };
/** Lo que cambia de un personaje a otro: secundario, especial y definitivo. */
const DE: Record<ClaseId, { arma: string; alt: Propio; especial: Propio; final: Propio }> = {
  cazador: { arma: 'katana', alt: { icono: 'desvio', que: 'DEVOLVÉ EL DISPARO', para: 'Tocá justo antes de que te pegue. También frena golpes y te da tiempo.', ev: ['parry'], con: ['tirador', 1] }, especial: { icono: 'gancho', que: 'ENGANCHATE A LO ALTO', para: 'Mirá una pared o el anillo del techo. Sirve para subir y para salir de un apuro.', ev: ['gancho'], con: ['enjambre', 1] }, final: { icono: 'tajo', que: 'SOLTÁ EL DEFINITIVO', para: 'Se carga peleando con estilo. Guardalo para cuando te rodeen.', ev: ['tajo'], con: ['enjambre', 5] } },
  artillera: { arma: 'cohete', alt: { icono: 'escopeta', que: 'TIRÁ DE CERCA', para: 'Pega fuerte de cerca, y apuntando al piso te despega.', ev: ['escopeta'], con: ['enjambre', 2] }, especial: { icono: 'planeo', que: 'SALTÁ Y SOSTENÉ', para: 'En el aire, sostener el salto te deja planear.', ev: ['planea'], con: ['enjambre', 1] }, final: { icono: 'salva', que: 'SOLTÁ EL DEFINITIVO', para: 'Se carga peleando con estilo. Guardalo para cuando te rodeen.', ev: ['salva'], con: ['enjambre', 5] } },
  pendulo: { arma: 'disco', alt: { icono: 'lance', que: 'LANZATE', para: 'Te lleva de golpe hacia donde mirás: para entrar y para salir.', ev: ['lance'], con: ['enjambre', 2] }, especial: { icono: 'clava', que: 'TIRÁ LA RUEDA Y CLAVALA', para: 'Con la rueda en vuelo: se queda girando ahí y nadie pasa.', ev: ['clava'], con: ['enjambre', 2] }, final: { icono: 'caza', que: 'SOLTÁ EL DEFINITIVO', para: 'Se carga peleando con estilo. Guardalo para cuando te rodeen.', ev: ['caza'], con: ['enjambre', 5] } },
  hilandera: { arma: 'aguja', alt: { icono: 'hilo', que: 'TENDÉ UN HILO', para: 'Mirá una pared: el hilo es un riel por el que se corre.', ev: ['hilo'], con: ['enjambre', 1] }, especial: { icono: 'jala', que: 'COSÉ A DOS Y JALÁ', para: 'Pegales con agujas a dos y después jalá: chocan entre sí.', ev: ['jala'], con: ['enjambre', 3] }, final: { icono: 'cierre', que: 'SOLTÁ EL DEFINITIVO', para: 'Se carga peleando con estilo. Guardalo para cuando te rodeen.', ev: ['cierre'], con: ['enjambre', 5] } },
  veladora: { arma: 'farol', alt: { icono: 'vela', que: 'PLANTÁ UNA VELA', para: 'Las velas pelean por vos: dejalas donde vayan a pasar.', ev: ['vela'], con: ['enjambre', 1] }, especial: { icono: 'trueque', que: 'CAMBIÁ DE LUGAR CON ELLA', para: 'Plantá una vela, alejate, mirala y volvé al instante.', ev: ['trueque'], con: ['enjambre', 1] }, final: { icono: 'misa', que: 'SOLTÁ EL DEFINITIVO', para: 'Se carga peleando con estilo. Guardalo para cuando te rodeen.', ev: ['misa'], con: ['enjambre', 5] } },
};

export function pasos(c: ClaseId): Paso[] {
  const D = DE[c], cuenta = (...k: string[]) => (G: Gira): number => k.reduce((s, x) => s + (G.cuenta[x] ?? 0), 0), llega = (sala: number, z: number, y = -9) => (G: Gira): number => { const p = G.aca(sala); return p.z > z && p.y > y && G.g.jugador.enSuelo ? 1 : 0; }, propio = (id: string, tecla: Tecla[], P: Propio): Paso => ({ id, sala: 4, icono: P.icono, teclas: tecla, que: P.que, para: P.para, veces: P.veces, van: cuenta(...P.ev), con: P.con, sabe: `${id}-${c}` });
  return [
    { id: 'mirar', sala: 0, icono: 'ojo', teclas: ['raton'], que: 'MIRÁ ALREDEDOR', para: 'Movés la cabeza con el ratón.', van: (G) => (G.giro > 1.6 ? 1 : 0) },
    { id: 'mover', sala: 0, icono: 'mover', teclas: ['adelante', 'izquierda', 'atras', 'derecha'], que: 'CORRÉ', para: 'Quieto te pegan. En este juego se está siempre en movimiento.', van: (G) => (G.anduvo > 9 ? 1 : 0), sabe: 'mover' },
    { id: 'salto', sala: 0, icono: 'salto', teclas: ['salto', 'salto'], que: 'SALTÁ, Y OTRA VEZ EN EL AIRE', para: 'El segundo salto te sube a lo que el primero no alcanza.', van: llega(0, 17, 4.6), sabe: 'salto' },
    { id: 'slide', sala: 1, icono: 'slide', teclas: ['slide'], que: 'CORRÉ Y DESLIZATE', para: 'Pasa por abajo, esquiva y toma velocidad. Sostenela.', van: llega(1, 16.6), sabe: 'slide' },
    { id: 'impulso', sala: 2, icono: 'impulso', teclas: ['salto', 'impulso'], que: 'SALTÁ E IMPULSATE', para: 'Un envión para donde te movés. Mientras dura no te pegan.', van: (G) => (cuenta('impulso', 'embiste')(G) && llega(2, 21.6)(G) ? 1 : 0), sabe: 'impulso' },
    { id: 'pared', sala: 3, icono: 'pared', teclas: ['salto', 'adelante'], que: 'SALTÁ A LA PARED Y CORRÉ', para: 'Pegate al azul sin soltar adelante, y saltá para despegarte.', van: llega(3, 34.6), sabe: 'pared' },
    { id: 'fuego', sala: 4, icono: D.arma, teclas: ['fuego'], que: 'TUMBÁ A DOS', para: 'Tu ataque de siempre. Cada baja devuelve tiempo.', veces: 2, van: cuenta('muerte'), con: ['enjambre', 2], sabe: `fuego-${c}` },
    propio('alt', ['alt'], D.alt),
    ...(PATEA[c] ? [{ id: 'patada', sala: 4, icono: 'patada', teclas: ['patada'] as Tecla[], que: 'PATEÁ A UNO', para: 'De cerca: corta su golpe y lo manda contra los demás.', van: cuenta('patada', 'ejecuta', 'voladora'), con: ['enjambre', 2] as [Clave, number], sabe: 'patada' }] : []),
    propio('especial', [c === 'artillera' ? 'salto' : 'especial'], D.especial),
    { ...propio('final', ['final'], D.final), sigue: (g) => { g.estilo.carga = 1; } },
    { id: 'cruzar', sala: 4, icono: 'mapa', teclas: ['adelante'], que: 'CRUZÁ LA PUERTA', para: 'Del otro lado hay otro reino, con otro dibujo y sus propias reglas.', van: (G) => (G.g.tramo > 4 && G.aca(5).z > 3 ? 1 : 0) },
    { id: 'mejora', sala: 5, icono: 'nivel', teclas: [], que: 'ELEGÍ UNA MEJORA', para: 'Al subir de nivel el juego espera y el ratón se suelta.', entra: (g) => { g.ofrecer('nivel'); }, van: (G) => (G.t > 0.2 && !G.g.oferta && !G.g.debe ? 1 : 0) },
    { id: 'mapa', sala: 5, icono: 'mapa', teclas: ['tab'], que: 'MIRÁ EL MAPA', para: 'Muestra dónde estás y para dónde sigue. Sostenela.', van: cuenta('mapa'), sabe: 'mapa' },
    { id: 'reloj', sala: 5, icono: 'reloj', teclas: ['fuego'], que: 'LA RADIO ES TU VIDA', para: 'Arriba corre el tiempo: los golpes lo gastan y las bajas lo devuelven. Tumbá a tres.', veces: 3, entra: (g) => { g.conReloj = true; g.reloj = 60; }, sigue: (g) => { g.reloj = Math.max(g.reloj, 12); }, van: cuenta('muerte'), con: ['enjambre', 3] },
  ];
}

/** Después de estos segundos en un mismo paso se ofrece saltearlo. */ export const PACIENCIA = 14;
export class Gira {
  g: Partida; readonly pasos: Paso[]; i = 0; /** Segundos en este paso. */ t = 0; cuenta: Record<string, number> = {}; giro = 0; anduvo = 0; private yaw: number; private en: V3; private llama = 0; /** Terminó un paso; con -1 se acabó la gira. */ alPasar: (hecho: Paso, sigue: number) => void = () => {};
  constructor(g: Partida) { this.g = g; this.pasos = pasos(g.clase.id); this.yaw = g.jugador.yaw; this.en = { ...g.jugador.pos }; for (const p of g.lev.puertas) p.solido.on = true; this.pasos[0].entra?.(g); }
  get paso(): Paso | null { return this.pasos[this.i] ?? null; }
  get van(): number { const p = this.paso; return p ? Math.min(p.veces ?? 1, p.van(this)) : 0; }
  /** Dónde está el jugador, en coordenadas de una sala. */ aca(sala: number): V3 { return resta(this.g.jugador.pos, this.g.castillo.tramos[sala].o); }
  vio(k: string): void { this.cuenta[k] = (this.cuenta[k] ?? 0) + 1; }
  suceso(s: Sucedido): void { this.vio(s.t); }
  tick(dt: number): void {
    const g = this.g, p = this.paso; if (!p) return; const j = g.jugador; g.xp = 0; this.t += dt; this.giro += Math.abs(Math.atan2(Math.sin(j.yaw - this.yaw), Math.cos(j.yaw - this.yaw))); this.yaw = j.yaw; this.anduvo += Math.min(1, dist(j.pos, this.en)); this.en = { ...j.pos };
    if ((g.clase as { planea?: boolean }).planea) this.vio('planea'); p.sigue?.(g); if (p.con && g.tramo === p.sala) this.poblar(p.con, dt); if (this.van >= (p.veces ?? 1)) this.seguir();
  }
  /** Siempre hay con quién practicar: si faltan, llegan de a uno y lejos. */
  private poblar([k, n]: [Clave, number], dt: number): void { this.llama -= dt; const g = this.g; if (this.llama > 0 || g.rivales.filter((e) => e.k === k && e.vida > 0).length >= n) return; this.llama = 0.5; const l = g.lev.puestos[g.tramo].filter((q) => dist(q.p, g.jugador.pos) > 8 && g.rivales.every((e) => dist(e.pos, q.p) > 2)); if (l.length) g.nacer(k, { ...l[(g.bajas + g.rivales.length) % l.length].p }, g.tramo, 0); }
  /** Da el paso por hecho, a mano o porque salió, y abre la puerta si era el último de su sala. */
  seguir(): void {
    const g = this.g, p = this.paso; if (!p) return; this.i++; this.t = 0; this.cuenta = {}; this.llama = 0.4; const q = this.paso; if (!q || q.sala > p.sala || q.id === 'cruzar') { for (const d of g.lev.puertas) if (d.tramo <= p.sala && d.tramo < g.castillo.tramos.length - 1) d.solido.on = false; for (const e of g.rivales) if (e.tramo <= p.sala) g.golpear(e, 1e6, 'gira', v3(0, 1, 0)); }
    if (q?.sala !== undefined && q.id !== 'cruzar') q.entra?.(g); this.cuenta = {}; this.alPasar(p, q ? this.i : -1);
  }
}
