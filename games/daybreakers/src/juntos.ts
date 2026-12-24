// Junta una partida con la del compañero por un cable: qué se manda, cuándo, y qué se hace con lo que llega.
import { Socio, type Pose } from './sim/pareja.ts';
import { acatar, ECOS, fotografiar, leerPose, posar, Replica, type Suelto } from './sim/replica.ts';
import { TALLA, type Clave, type Enemigo } from './sim/enemigos.ts';
import type { ClaseId } from './sim/clases.ts';
import { VALOR, type Partida } from './sim/partida.ts';
import type { V3 } from './sim/vec.ts';
import { tramoEn } from './sim/castillo.ts';
import type { Canal } from './red.ts';
interface Hebra { manda(c: Canal, m: unknown): void }
/** Pasos de 120 por segundo entre una foto y otra. */
const CADA = 4, JEFES: ReadonlySet<string> = new Set(['fraguador', 'veleta', 'campana', 'astro']);
export class Juntos {
  private g: Partida; private hilo: Hebra; readonly anfitrion: boolean; private n = 0; private replica = new Replica(Object.keys(TALLA)); private pose = -1; private puertas = ''; private fin = false; private tFoto = -1; private llamado = -999; private vistas = new Set<object>();
  constructor(g: Partida, hilo: Hebra, anfitrion: boolean, clase: ClaseId) {
    this.g = g; this.hilo = hilo; this.anfitrion = anfitrion; g.socio = new Socio(clase, g.jugador.pos);
    if (!anfitrion) { g.enemigos = []; g.director.encuentro = null; g.eco = { mover: (p, dt) => this.replica.mover(p, dt), golpe: (e: Enemigo, d: number, tipo: string, dir: V3) => this.di({ q: 'golpe', id: e.id, d, tipo, dir }) }; }
  }
  private di(m: Suelto): void { this.hilo.manda('fijo', m); }
  /** Después de cada paso de la simulación, y antes de vaciar los sucesos. */
  despues(sucesos: readonly { t: string; d: Record<string, unknown> }[]): void {
    const g = this.g; this.n++; const toca = g.t - this.tFoto >= CADA / 120 || g.t < this.tFoto; if (toca) this.tFoto = g.t;
    if (!this.anfitrion) { for (const e of g.enemigos) if (e.lanzado > 0 || Math.hypot(e.vel.x, e.vel.y, e.vel.z) > 1) { this.di({ q: 'empuja', id: e.id, v: { ...e.vel }, lanza: e.lanzado > 0 }); e.vel = { x: 0, y: 0, z: 0 }; e.lanzado = 0; } for (const s of sucesos) if (s.t === 'tiempo' && typeof s.d.s === 'number' && Math.abs(s.d.s) > 0.01) this.di({ q: 'reloj', s: Math.max(-120, Math.min(60, s.d.s)) }); if (toca) this.hilo.manda('ya', { q: 'pose', n: this.n, yo: posar(g) }); return; }
    for (const s of sucesos) { if (s.t === 'muerte') this.di({ q: 'muere', id: s.d.id as number, tipo: s.d.tipo as string, dir: s.d.dir as V3, v: VALOR[s.d.k as Clave] ?? 0, k: s.d.k as string, p: s.d.p as V3, yaw: s.d.yaw as number, elite: s.d.elite as number, jefe: JEFES.has(s.d.k as string) }); else if (ECOS.has(s.t)) this.di({ q: 'suceso', t: s.t, d: s.d }); else if (s.t === 'acto') this.di({ q: 'acto', tramo: g.director.encuentro?.tramo ?? g.tramo, n: s.d.n as number }); }
    const hay = new Set<object>(); for (const z of g.zonas) { hay.add(z); if (!this.vistas.has(z)) { const { id: _i, t: _t, dio: _d, ...q } = z; this.di({ q: 'zona', z: q }); } } for (const o of g.ondas) { hay.add(o); if (!this.vistas.has(o)) this.di({ q: 'onda', o: { ...o, dio: false } }); }
    for (const b of g.bolas) { hay.add(b); if (!this.vistas.has(b) && b.de === 'enemigo') this.di({ q: 'bola', b: { pos: b.pos, vel: b.vel, dano: b.dano, filo: b.filo, r: b.r, sigue: b.sigue, gira: b.gira } }); } this.vistas = hay;
    for (const a of g.socio!.avisos.splice(0)) this.di({ q: 'aviso', a }); g.socio!.olvidar(g.enemigos);
    const on = g.lev.puertas.flatMap((p, i) => (p.solido.on ? [i] : [])), k = on.join(); if (k !== this.puertas) { this.puertas = k; this.di({ q: 'puertas', on }); }
    if (toca) this.hilo.manda('ya', fotografiar(g, this.n));
  }
  /** Mira en qué sala anda el invitado: si va adelante arrastra el camino, y si la sala se cerró sin él, entra. */
  private seguir(s: Socio): void {
    const g = this.g, i = tramoEn(g.castillo, { x: s.j.pos.x, y: s.j.pos.y + 0.9, z: s.j.pos.z }, s.tramo); if (i >= 0) s.tramo = i; if (i >= 0 && g.castillo.tramos[i].paso === g.paso + 1) g.avanzar(i); if (g.fin && !this.fin) { this.fin = true; this.di({ q: 'fin', f: g.fin }); }
    const q = g.director.encuentro, sala = q?.cierre ? q.tramo : g.final ? g.final.tramo : -1; if (sala >= 0 && s.tramo !== sala && g.t - this.llamado > 1) { this.llamado = g.t; this.di({ q: 'ven', tramo: sala }); }
  }
  /** Un mensaje del otro lado. */
  oye(m: unknown): boolean {
    if (typeof m !== 'object' || m === null) return false; const q = (m as { q?: unknown }).q;
    if (q === 'foto') return !this.anfitrion && this.replica.revelar(this.g, m);
    if (q === 'pose') { const { n, yo } = m as { n: number; yo: Pose }, p = this.anfitrion && typeof n === 'number' && n > this.pose ? leerPose(yo) : null; if (!p) return false; this.pose = n; const s = this.g.socio!; s.poner(p); this.seguir(s); return true; }
    return acatar(this.g, m, this.anfitrion);
  }
}
