// De dos a cuatro en el castillo. El anfitrión mueve a los enemigos; cada quien mueve a su personaje, lleva su propio reloj y decide si un golpe le entró.
// Los enemigos piensan mirando `g.jugador`: mientras actúa uno que persigue al compañero, ahí va el compañero.
import { copia, dist, type V3 } from './vec.ts';
import { Jugador } from './jugador.ts';
import { nuevaClase, type Clase, type ClaseId } from './clases.ts';
import { Patada } from './patada.ts';
import type { Enemigo } from './enemigos.ts';
import type { Partida } from './partida.ts';

/** Lo que cada quien cuenta de sí mismo, muchas veces por segundo. */
export interface Pose { p: V3; v: V3; yaw: number; pitch: number; suelo: boolean; slide: boolean; /** Qué está haciendo (`EST`), más `HERIDO` si le acaban de pegar. Quien juega con una versión anterior no lo manda. */ e?: number; /** Lo que tiene volando: qué es, cuál, dónde y hacia dónde. */ ts?: Tiro[]; /** Segundos que le quedan. */ r?: number }
/** 0 cohete, 1 carga pegada, 2 rueda, 3 aguja, 4 polilla, 5 vela. */ export type Tiro = [number, number, number, number, number, number, number, number];
/** Lo que se sostiene y no es un suceso. `pared`: la piedra queda a su izquierda; `pared2`, a su derecha. */
export const EST = { nada: 0, pared: 1, pared2: 2, riel: 3, barra: 4, trepa: 5, pisoton: 6, voladora: 7, carga: 8, caido: 9 } as const, HERIDO = 16;
/** Un golpe que un enemigo le tiró al compañero: lo resuelve él, con su propia gracia y sus desvíos. */
export interface Aviso { d: number; desde: V3 | null; causa: string; aunque: boolean }
/** Cuánto más cerca tiene que estar el otro para que un enemigo cambie de blanco. Sin esto dudarían entre los dos. */
const TERCO = 0.75;

export class Socio {
  /** Quién es: 0 es el anfitrión. */ readonly id: number; /** Segundos que le quedan. */ reloj = 0; /** Cuánto falta para que se levante, de 0 a 1, si quien juega acá está al lado. */ roce = 0; /** Bajas suyas. */ bajas = 0; /** Qué está haciendo, de `EST`, y si le acaban de pegar. */ est = 0; herido = false;
  j: Jugador; clase: Clase; patada = new Patada(); caido = false; avisos: Aviso[] = []; /** Sus proyectiles, para dibujarlos: acá no pegan. */ tiros: { c: number; id: number; p: V3; v: V3 }[] = []; /** Último tramo que pisó. */ tramo = 0;
  constructor(clase: ClaseId, p: V3, id = 1) { this.id = id; this.j = new Jugador(copia(p)); this.clase = nuevaClase(clase); }
  poner(q: Pose): void { const j = this.j; j.pos = copia(q.p); j.vel = copia(q.v); j.yaw = q.yaw; j.pitch = q.pitch; j.enSuelo = q.suelo; j.slide = q.slide; this.est = (q.e ?? 0) & 15; this.herido = !!((q.e ?? 0) & HERIDO); this.caido = this.est === EST.caido; this.reloj = q.r ?? 0; this.tiros = (q.ts ?? []).map(([c, id, x, y, z, a, b, d]) => ({ c, id: this.id * 1e8 + c * 1e6 + id, p: { x, y, z }, v: { x: a, y: b, z: d } })); }
  /** Deja pensar a un enemigo con el compañero delante, y devuelve todo a su lugar aunque algo falle. */
  delante(g: Partida, f: () => void): void {
    const { jugador, clase, patada } = g; g.jugador = this.j; g.clase = this.clase; g.patada = this.patada; g.ajeno = this;
    try { f(); } finally { g.jugador = jugador; g.clase = clase; g.patada = patada; g.ajeno = null; }
  }
}
/** Por quién va cada enemigo: el más cercano en pie, sin dudar entre dos. `null` es quien juega de este lado. */
export class Blancos {
  private de = new Map<number, number>();
  elige(g: Partida, e: Enemigo): Socio | null {
    let mejor: Socio | null = null, cerca = g.caido ? Infinity : dist(e.pos, g.jugador.pos), era: Socio | null | undefined, eraD = Infinity; const v = this.de.get(e.id); if (v === -1 && !g.caido) { era = null; eraD = cerca; }
    for (const s of g.socios) { if (s.caido) continue; const d = dist(e.pos, s.j.pos); if (s.id === v) { era = s; eraD = d; } if (d < cerca) { cerca = d; mejor = s; } }
    if (era !== undefined && !(cerca < eraD * TERCO)) mejor = era; this.de.set(e.id, mejor ? mejor.id : -1); if (this.de.size > g.enemigos.length + 40) { const l = new Set(g.enemigos.map((x) => x.id)); for (const id of this.de.keys()) if (!l.has(id)) this.de.delete(id); } return mejor;
  }
}
