// Junta una partida con la del compañero por un cable: qué se manda, cuándo, y qué se hace con lo que llega.
import { Socio, type Pose } from './sim/pareja.ts';
import { acatar, ECOS, fotografiar, GESTOS, leerPose, limpio, posar, punto3, Replica, texto, type Suelto } from './sim/replica.ts';
import { cortarAjenos } from './sim/hilandera.ts';
import { N } from './sim/numeros.ts';
import { mote } from './sim/motes.ts';
import { MEJORA_IDS } from './sim/mejoras.ts';
import { TALLA, type Clave, type Enemigo } from './sim/enemigos.ts';
import type { ClaseId } from './sim/clases.ts';
import { NOMBRES } from './sim/jefes.ts';
import { VALOR, type Partida } from './sim/partida.ts';
import { largo, mas, mirada, punto, resta, unidad, unidadH, v3, type V3 } from './sim/vec.ts';
import { tramoEn } from './sim/castillo.ts';
import type { Canal } from './red.ts';
/** Lo que el otro hizo y hay que mostrar de este lado. */
export interface Oidos { hace(t: string, d: Record<string, unknown>): void; senal(p: V3, k: string): void; saludo(): void; carta(id: string): void; mote(id: string): void }
const SORDO: Oidos = { hace: () => {}, senal: () => {}, saludo: () => {}, carta: () => {}, mote: () => {} };
interface Hebra { manda(c: Canal, m: unknown): void }
/** Pasos de 120 por segundo entre una foto y otra. */
const CADA = 4, JEFES: ReadonlySet<string> = new Set(Object.keys(NOMBRES));
export class Juntos {
  private g: Partida; private hilo: Hebra; readonly anfitrion: boolean; private n = 0; private replica = new Replica(Object.keys(TALLA)); private pose = -1; private puertas = ''; private fin = false; private tFoto = -1; private llamado = -999; private vistas = new Set<object>(); oidos: Oidos = SORDO; /** El reparto final: lo cuenta el anfitrión. */ cuentas: { mias: number; suyas: number; duos: number } | null = null;
  constructor(g: Partida, hilo: Hebra, anfitrion: boolean, clase: ClaseId) {
    this.g = g; this.hilo = hilo; this.anfitrion = anfitrion; g.socio = new Socio(clase, g.jugador.pos);
    { const j = g.jugador, lado = anfitrion ? -1 : 1, a = j.centro, d = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2].map((q) => v3(-Math.cos(j.yaw + q), 0, Math.sin(j.yaw + q))).find((u) => [1, -1].every((s) => g.mundo.libre(a, mas(a, u, s * 1.7)))); /* de costado a la marcha o, si hay un muro pegado, un poco girados */ if (d) { g.socio.j.pos = mas(j.pos, d, -lado); j.pos = mas(j.pos, d, lado); } } // uno al lado del otro, no uno adentro del otro
    if (!anfitrion) { g.enemigos = []; g.director.encuentro = null; g.eco = { mover: (p, dt) => this.replica.mover(p, dt), golpe: (e: Enemigo, d: number, tipo: string, dir: V3) => this.di({ q: 'golpe', id: e.id, d: Math.min(d, 5000), tipo, dir }) }; }
  }
  /** Cuando termina, cada uno le cuenta al otro cómo le dicen. */ suMote = ''; contarMote(id: string): void { this.di({ q: 'mote', id }); }
  /** El hilo se ató de nuevo: se vuelve a contar lo que está en curso, por si algo se perdió en el corte. */
  reanuda(): void { this.vistas.clear(); this.puertas = ''; }
  private di(m: Suelto): void { this.hilo.manda('fijo', m); }
  /** Después de cada paso de la simulación, y antes de vaciar los sucesos. */
  despues(sucesos: readonly { t: string; d: Record<string, unknown> }[]): void {
    const g = this.g; this.n++; this.gestos(sucesos); if (this.n % 30 === 0) cortarAjenos(g); const toca = g.t - this.tFoto >= CADA / 120 || g.t < this.tFoto; if (toca) this.tFoto = g.t;
    if (!this.anfitrion) { for (const e of g.enemigos) if (e.lanzado > 0 || Math.hypot(e.vel.x, e.vel.y, e.vel.z) > 1) { this.di({ q: 'empuja', id: e.id, v: { ...e.vel }, lanza: e.lanzado > 0 }); e.vel = { x: 0, y: 0, z: 0 }; e.lanzado = 0; } for (const s of sucesos) if (s.t === 'tiempo' && typeof s.d.s === 'number' && Math.abs(s.d.s) > 0.01) this.di({ q: 'reloj', s: Math.max(-120, Math.min(60, s.d.s)) }); if (toca) this.hilo.manda('ya', { q: 'pose', n: this.n, yo: posar(g) }); return; }
    for (const s of sucesos) { if (s.t === 'muerte') this.di({ q: 'muere', id: s.d.id as number, tipo: s.d.tipo as string, dir: s.d.dir as V3, v: VALOR[s.d.k as Clave] ?? 0, k: s.d.k as string, p: s.d.p as V3, yaw: s.d.yaw as number, elite: s.d.elite as number, jefe: JEFES.has(s.d.k as string) }); else if (ECOS.has(s.t)) this.di({ q: 'suceso', t: s.t, d: s.d }); else if (s.t === 'acto') this.di({ q: 'acto', tramo: g.director.encuentro?.tramo ?? g.tramo, n: s.d.n as number }); }
    const hay = new Set<object>(); for (const z of g.zonas) { hay.add(z); if (!this.vistas.has(z)) { const { id: _i, t: _t, dio: _d, ...q } = z; this.di({ q: 'zona', z: q }); } } for (const o of g.ondas) { hay.add(o); if (!this.vistas.has(o)) this.di({ q: 'onda', o: { ...o, dio: false } }); }
    for (const b of g.bolas) { hay.add(b); if (!this.vistas.has(b) && b.de === 'enemigo') this.di({ q: 'bola', b: { pos: b.pos, vel: b.vel, dano: b.dano, filo: b.filo, r: b.r, sigue: b.sigue, gira: b.gira, mal: b.mal, falsa: b.falsa } }); } this.vistas = hay;
    for (const a of g.socio!.avisos.splice(0)) this.di({ q: 'aviso', a }); g.socio!.olvidar(g.enemigos);
    const on = g.lev.puertas.flatMap((p, i) => (p.solido.on ? [i] : [])), k = on.join(); if (k !== this.puertas) { this.puertas = k; this.di({ q: 'puertas', on }); }
    if (toca) this.hilo.manda('ya', fotografiar(g, this.n));
  }
  /** Cuenta lo que se acaba de hacer. Lo que ya vino del otro lado no se devuelve. */
  private gestos(sucesos: readonly { t: string; d: Record<string, unknown> }[]): void {
    const g = this.g, j = g.jugador, dir = mirada(j.yaw, j.pitch), D = N.duo; for (const { t, d = {} } of sucesos) { if (d.eco) continue;
      if (GESTOS.has(t) && !(this.anfitrion && ECOS.has(t))) this.di({ q: 'hace', t, d: limpio(d) }); if (t === 'reserva' && !this.anfitrion) this.di({ q: 'reserva', ids: d.ids as number[] }); if (t === 'hilo') this.di({ q: 'hilo', a: d.a as V3, b: d.b as V3 }); if (t === 'mejora') this.di({ q: 'carta', id: d.id as string });
      const [s, alza] = t === 'patea' || t === 'escopeta' ? D.patada : t === 'voladora' && d.que === 'nada' ? D.voladora : [0, 0]; if (!s) continue; const u = resta(g.socio!.j.centro, j.ojo), l = largo(u); // al compañero no se lo lastima, pero sale volando igual
      if (l < D.alcance && (l < 0.8 || punto(unidad(u), dir) > 0.55)) { const h = unidadH(dir), k = Math.max(0.35, Math.hypot(dir.x, dir.z)); this.di({ q: 'empujon', v: v3(h.x * s * k, alza + Math.max(0, dir.y) * s * 0.6, h.z * s * k) }); g.ev('patada', { p: g.socio!.j.centro, dir, k: 'socio' }); }
    }
  }
  /** Marca lo que se está mirando para que el otro lo vea; si se lo mira a él, lo saluda. */
  senalar(): { p: V3; k: string } | 'saludo' | null {
    const g = this.g, j = g.jugador, o = j.ojo, dir = mirada(j.yaw, j.pitch), u = resta(g.socio!.j.centro, o); if (largo(u) < 16 && punto(unidad(u), dir) > 0.96) { this.di({ q: 'saludo' }); return 'saludo'; }
    const e = g.objetivo(o, dir, 80, 0.09), h = e ? null : g.mundo.rayo(o, dir, 120); if (!e && !h) return null; const s = { p: e ? e.centro : mas(h!.p, h!.n, 0.25), k: e ? (e.k as string) : 'punto' }; this.di({ q: 'senal', ...s }); return s;
  }
  /** Mira en qué sala anda el invitado: si va adelante arrastra el camino, y si la sala se cerró sin él, entra. */
  private seguir(s: Socio): void {
    const g = this.g, i = tramoEn(g.castillo, { x: s.j.pos.x, y: s.j.pos.y + 0.9, z: s.j.pos.z }, s.tramo); if (i >= 0) s.tramo = i; if (i >= 0 && g.castillo.tramos[i].paso === g.paso + 1) g.avanzar(i); if (g.fin && !this.fin) { this.fin = true; this.cuentas = { mias: g.bajas - g.ajenas, suyas: g.ajenas, duos: g.duos }; this.di({ q: 'cuentas', mias: g.ajenas, suyas: g.bajas - g.ajenas, duos: g.duos }); this.di({ q: 'fin', f: g.fin }); }
    const q = g.director.encuentro, sala = q?.cierre ? q.tramo : g.final ? g.final.tramo : -1; if (sala >= 0 && s.tramo !== sala && g.t - this.llamado > 1) { this.llamado = g.t; this.di({ q: 'ven', tramo: sala }); }
  }
  /** Un mensaje del otro lado. */
  oye(m: unknown): boolean {
    if (typeof m !== 'object' || m === null) return false; const q = (m as { q?: unknown }).q;
    if (q === 'foto') return !this.anfitrion && this.replica.revelar(this.g, m);
    if (q === 'pose') { const { n, yo } = m as { n: number; yo: Pose }, p = this.anfitrion && typeof n === 'number' && n > this.pose ? leerPose(yo) : null; if (!p) return false; this.pose = n; const s = this.g.socio!; s.poner(p); this.seguir(s); return true; }
    try { const s = m as Suelto; switch (s.q) {
      case 'hace': if (!GESTOS.has(s.t)) return false; this.oidos.hace(s.t, limpio(s.d ?? {}) as Record<string, unknown>); return true;
      case 'senal': this.oidos.senal(punto3(s.p), texto(s.k)); return true; case 'saludo': this.oidos.saludo(); return true;
      case 'carta': if (!MEJORA_IDS.has(s.id)) return false; this.oidos.carta(s.id); return true;
      case 'mote': if (!mote(s.id)) return false; this.suMote = s.id; this.oidos.mote(s.id); return true;
      case 'cuentas': if (this.anfitrion || [s.mias, s.suyas, s.duos].some((x) => !Number.isInteger(x) || x < 0 || x > 1e6)) return false; this.cuentas = { mias: s.mias, suyas: s.suyas, duos: s.duos }; return true;
    } } catch { return false; }
    return acatar(this.g, m, this.anfitrion);
  }
}
