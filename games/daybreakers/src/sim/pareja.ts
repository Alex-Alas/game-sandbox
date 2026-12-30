// Dos en el castillo. El anfitrión mueve a los enemigos; cada quien mueve a su personaje y decide si un golpe le entró.
// Los enemigos piensan mirando `g.jugador`: mientras actúa uno que persigue al compañero, ahí va el compañero.
import { copia, dist, type V3 } from './vec.ts';
import { Jugador } from './jugador.ts';
import { nuevaClase, type Clase, type ClaseId } from './clases.ts';
import { Patada } from './patada.ts';
import type { Enemigo } from './enemigos.ts';
import type { Partida } from './partida.ts';

/** Lo que cada quien cuenta de sí mismo, muchas veces por segundo. */
export interface Pose { p: V3; v: V3; yaw: number; pitch: number; suelo: boolean; slide: boolean; /** Qué está haciendo (`EST`), más `HERIDO` si le acaban de pegar. Quien juega con una versión anterior no lo manda. */ e?: number; /** Lo que tiene volando: qué es, cuál, dónde y hacia dónde. */ ts?: Tiro[] }
/** 0 cohete, 1 carga pegada, 2 rueda, 3 aguja, 4 polilla, 5 vela. */ export type Tiro = [number, number, number, number, number, number, number, number];
/** Lo que se sostiene y no es un suceso. `pared`: la piedra queda a su izquierda; `pared2`, a su derecha. */
export const EST = { nada: 0, pared: 1, pared2: 2, riel: 3, barra: 4, trepa: 5, pisoton: 6, voladora: 7, carga: 8 } as const, HERIDO = 16;
/** Un golpe que un enemigo le tiró al compañero: lo resuelve él, con su propia gracia y sus desvíos. */
export interface Aviso { d: number; desde: V3 | null; causa: string; aunque: boolean }
/** Cuánto más cerca tiene que estar el otro para que un enemigo cambie de blanco. Sin esto dudarían entre los dos. */
const TERCO = 0.75;

export class Socio {
  /** Qué está haciendo, de `EST`, y si le acaban de pegar. */ est = 0; herido = false;
  j: Jugador; clase: Clase; patada = new Patada(); caido = false; avisos: Aviso[] = []; /** Sus proyectiles, para dibujarlos: acá no pegan. */ tiros: { c: number; id: number; p: V3; v: V3 }[] = []; /** Último tramo que pisó. */ tramo = 0; private blancos = new Map<number, boolean>();
  constructor(clase: ClaseId, p: V3) { this.j = new Jugador(copia(p)); this.clase = nuevaClase(clase); }
  poner(q: Pose): void { const j = this.j; j.pos = copia(q.p); j.vel = copia(q.v); j.yaw = q.yaw; j.pitch = q.pitch; j.enSuelo = q.suelo; j.slide = q.slide; this.est = (q.e ?? 0) & 15; this.herido = !!((q.e ?? 0) & HERIDO); this.tiros = (q.ts ?? []).map(([c, id, x, y, z, a, b, d]) => ({ c, id: c * 1e6 + id, p: { x, y, z }, v: { x: a, y: b, z: d } })); }
  /** Si este enemigo va por el compañero. */
  persigue(g: Partida, e: Enemigo): boolean {
    if (this.caido) { this.blancos.delete(e.id); return false; }
    const era = this.blancos.get(e.id), yo = dist(e.pos, g.jugador.pos), el = dist(e.pos, this.j.pos), va = era === undefined ? el < yo : era ? !(yo < el * TERCO) : el < yo * TERCO;
    this.blancos.set(e.id, va); return va;
  }
  /** Deja pensar a un enemigo con el compañero delante, y devuelve todo a su lugar aunque algo falle. */
  delante(g: Partida, f: () => void): void {
    const { jugador, clase, patada } = g; g.jugador = this.j; g.clase = this.clase; g.patada = this.patada; g.ajeno = this;
    try { f(); } finally { g.jugador = jugador; g.clase = clase; g.patada = patada; g.ajeno = null; }
  }
  olvidar(vivos: Enemigo[]): void { if (this.blancos.size > vivos.length + 40) { const s = new Set(vivos.map((e) => e.id)); for (const id of this.blancos.keys()) if (!s.has(id)) this.blancos.delete(id); } }
}
