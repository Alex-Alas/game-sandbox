// Junta una partida con la del compañero por un cable: qué se manda, cuándo, y qué se hace con lo que llega.
import { Socio, type Pose } from './sim/pareja.ts';
import { acatar, fotografiar, leerPose, posar, Replica, type Suelto } from './sim/replica.ts';
import { TALLA, type Enemigo } from './sim/enemigos.ts';
import type { ClaseId } from './sim/clases.ts';
import type { Partida } from './sim/partida.ts';
import type { V3 } from './sim/vec.ts';
import type { Canal } from './red.ts';
interface Hebra { manda(c: Canal, m: unknown): void }
/** Pasos de 120 por segundo entre una foto y otra. */
const CADA = 4;
export class Juntos {
  private g: Partida; private hilo: Hebra; readonly anfitrion: boolean; private n = 0; private replica = new Replica(Object.keys(TALLA)); private pose = -1; private puertas = ''; private vistas = new Set<object>(); private reloj = 0;
  constructor(g: Partida, hilo: Hebra, anfitrion: boolean, clase: ClaseId) {
    this.g = g; this.hilo = hilo; this.anfitrion = anfitrion; g.socio = new Socio(clase, g.jugador.pos); this.reloj = g.reloj;
    if (!anfitrion) { g.enemigos = []; g.director.encuentro = null; g.eco = { mover: (p, dt) => this.replica.mover(p, dt), golpe: (e: Enemigo, d: number, tipo: string, dir: V3) => this.di({ q: 'golpe', id: e.id, d, tipo, dir }) }; }
  }
  private di(m: Suelto): void { this.hilo.manda('fijo', m); }
  /** Antes del paso: el invitado recuerda su reloj, para contarle al otro lo que perdió. */
  antes(): void { this.reloj = this.g.reloj; }
  /** Después de cada paso de la simulación, y antes de vaciar los sucesos. */
  despues(sucesos: readonly { t: string; d: Record<string, unknown> }[]): void {
    const g = this.g; this.n++;
    if (!this.anfitrion) { for (const s of sucesos) if (s.t === 'herido' && typeof s.d.s === 'number' && s.d.s > 0) this.di({ q: 'reloj', s: -s.d.s }); if (this.n % CADA === 0) this.hilo.manda('ya', { q: 'pose', n: this.n, yo: posar(g) }); return; }
    for (const s of sucesos) { if (s.t === 'muerte') this.di({ q: 'muere', id: s.d.id as number, tipo: s.d.tipo as string, dir: s.d.dir as V3 }); else if (s.t === 'acto') this.di({ q: 'acto', tramo: g.director.encuentro?.tramo ?? g.tramo, n: s.d.n as number }); }
    const hay = new Set<object>(); for (const z of g.zonas) { hay.add(z); if (!this.vistas.has(z)) { const { id: _i, t: _t, dio: _d, ...q } = z; this.di({ q: 'zona', z: q }); } } for (const o of g.ondas) { hay.add(o); if (!this.vistas.has(o)) this.di({ q: 'onda', o: { ...o, dio: false } }); }
    for (const b of g.bolas) { hay.add(b); if (!this.vistas.has(b) && b.de === 'enemigo') this.di({ q: 'bola', b: { pos: b.pos, vel: b.vel, dano: b.dano, filo: b.filo } }); } this.vistas = hay;
    for (const a of g.socio!.avisos.splice(0)) this.di({ q: 'aviso', a }); g.socio!.olvidar(g.enemigos);
    const on = g.lev.puertas.flatMap((p, i) => (p.solido.on ? [i] : [])), k = on.join(); if (k !== this.puertas) { this.puertas = k; this.di({ q: 'puertas', on }); }
    if (this.n % CADA === 0) this.hilo.manda('ya', fotografiar(g, this.n));
  }
  /** Un mensaje del otro lado. */
  oye(m: unknown): boolean {
    if (typeof m !== 'object' || m === null) return false; const q = (m as { q?: unknown }).q;
    if (q === 'foto') return !this.anfitrion && this.replica.revelar(this.g, m);
    if (q === 'pose') { const { n, yo } = m as { n: number; yo: Pose }, p = this.anfitrion && typeof n === 'number' && n > this.pose ? leerPose(yo) : null; if (!p) return false; this.pose = n; this.g.socio!.poner(p); return true; }
    return acatar(this.g, m, this.anfitrion);
  }
}
