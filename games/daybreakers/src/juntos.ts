// Junta una partida con las de los demás: qué se manda, cuándo, y qué se hace con lo que llega.
import { Socio, type Pose } from './sim/pareja.ts';
import { acatar, ECOS, fotografiar, GESTOS, leerPose, limpio, posar, punto3, Replica, texto, type Suelto } from './sim/replica.ts';
import { reservar } from './sim/cine.ts';
import { cortarAjenos } from './sim/hilandera.ts';
import { N } from './sim/numeros.ts';
import { mote } from './sim/motes.ts';
import { MEJORA_IDS } from './sim/mejoras.ts';
import { TALLA, type Clave, type Enemigo } from './sim/enemigos.ts';
import type { ClaseId } from './sim/clases.ts';
import { NOMBRES } from './sim/jefes.ts';
import { VALOR, type Partida } from './sim/partida.ts';
import { copia, largo, mas, mirada, punto, resta, unidad, unidadH, v3, type V3 } from './sim/vec.ts';
import { tramoEn } from './sim/castillo.ts';
import type { Canal } from './red.ts';
/** Lo que hizo otra persona y hay que mostrar de este lado. */
export interface Oidos { hace(t: string, d: Record<string, unknown>, de: number): void; senal(p: V3, k: string, de: number): void; saludo(de: number): void; carta(id: string, de: number): void; mote(id: string, de: number): void }
const SORDO: Oidos = { hace: () => {}, senal: () => {}, saludo: () => {}, carta: () => {}, mote: () => {} };
/** Sin `a`, a todos los que corresponda. */ interface Hebra { manda(c: Canal, m: unknown, a?: number): void }
export interface Reunion { /** 0 es quien manda. */ yo: number; /** Los que ya están; los demás aparecen con su primera pose. */ gente: readonly (readonly [number, ClaseId])[]; /** De qué sala o subida es: lo que llega de otra no vale. */ tanda?: number; /** Ponerlos uno al lado del otro. */ fila?: boolean; /** Qué personaje es alguien que recién aparece. */ clase?: (id: number) => ClaseId | undefined }
/** Pasos de 120 por segundo entre una foto y otra. */
const CADA = 4, JEFES: ReadonlySet<string> = new Set(Object.keys(NOMBRES));
/** Número de cada mensaje: no vuelve a cero aunque se arme otra partida, así nada viejo parece nuevo. */ let cuenta = 0;
export class Juntos {
  private g: Partida; private hilo: Hebra; readonly anfitrion: boolean; private R: Reunion; private tanda: number; private replica = new Replica(Object.keys(TALLA)); private pasos = 0; private poses = new Map<number, number>(); private puertas = ''; private fin = false; private tFoto = -1; private llamados = new Map<number, number>(); private vistas = new Set<object>(); oidos: Oidos = SORDO; /** El reparto final: bajas de cada quien y las que fueron entre varios. Lo cuenta el anfitrión. */ cuentas: { de: [number, number][]; duos: number } | null = null; motes = new Map<number, string>();
  constructor(g: Partida, hilo: Hebra, R: Reunion) {
    this.g = g; this.hilo = hilo; this.R = R; this.anfitrion = R.yo === 0; g.yo = R.yo; this.tanda = R.tanda ?? 0; g.socios = R.gente.map(([id, c]) => new Socio(c, g.jugador.pos, id));
    if (R.fila !== false) this.formar(); if (!this.anfitrion) { g.enemigos = []; g.director.encuentro = null; g.eco = { mover: (p, dt) => this.replica.mover(p, dt), golpe: (e: Enemigo, d: number, tipo: string, dir: V3) => this.di({ q: 'golpe', id: e.id, d: Math.min(d, 5000), tipo, dir }) }; }
  }
  /** Uno al lado del otro, no uno adentro del otro: de costado a la marcha o, si hay un muro pegado, un poco girados. Sale igual en todas las computadoras. */
  private formar(): void {
    const g = this.g, j = g.jugador, l = [this.R.yo, ...g.socios.map((s) => s.id)].sort((a, b) => a - b), a = j.centro, de = copia(j.pos), k = (id: number): number => (l.indexOf(id) - (l.length - 1) / 2) * (l.length > 2 ? 1.7 : 2), lejos = k(l[l.length - 1]) + 0.7;
    const d = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2].map((q) => v3(-Math.cos(j.yaw + q), 0, Math.sin(j.yaw + q))).find((u) => [1, -1].every((s) => g.mundo.libre(a, mas(a, u, s * lejos)))) ?? v3(-Math.cos(j.yaw), 0, Math.sin(j.yaw)), corto = Math.min(1, ...[1, -1].map((s) => { let m = lejos; while (m > 0.8 && !g.mundo.libre(a, mas(a, d, s * m))) m -= 0.2; return m / lejos; }));
    for (const s of g.socios) s.j.pos = mas(de, d, k(s.id) * corto); j.pos = mas(de, d, k(this.R.yo) * corto);
  }
  /** Cuando termina, cada quien les cuenta a los demás cómo le dicen. */ contarMote(id: string): void { this.di({ q: 'mote', id }); }
  sale(id: number): void { this.g.socios = this.g.socios.filter((s) => s.id !== id); if (this.anfitrion) reservar(this.g, [], id + 1); /* lo que tenía marcado queda suelto */ }
  /** Alguien llegó o volvió: se le cuenta lo que está en curso. */
  private alDia(id: number): void { for (const x of this.vistas) if (this.g.zonas.includes(x as never)) this.zona(x as Partida['zonas'][number], id); if (this.puertas) this.di({ q: 'puertas', on: this.puertas.split(',').map(Number) }, id); }
  private zona(z: Partida['zonas'][number], a?: number): void { const { id: _i, t: _t, dio: _d, ...q } = z; this.di({ q: 'zona', z: q }, a); }
  private di(m: Suelto, a?: number): void { this.hilo.manda('fijo', m, a); }
  /** Después de cada paso de la simulación, y antes de vaciar los sucesos. */
  despues(sucesos: readonly { t: string; d: Record<string, unknown> }[]): void {
    const g = this.g; const n = ++cuenta; this.gestos(sucesos); if (++this.pasos % 30 === 0) cortarAjenos(g); const toca = g.t - this.tFoto >= CADA / 120 || g.t < this.tFoto; if (toca) this.tFoto = g.t;
    if (!this.anfitrion) { for (const e of g.enemigos) if (e.lanzado > 0 || Math.hypot(e.vel.x, e.vel.y, e.vel.z) > 1) { this.di({ q: 'empuja', id: e.id, v: { ...e.vel }, lanza: e.lanzado > 0 }); e.vel = { x: 0, y: 0, z: 0 }; e.lanzado = 0; } if (toca) this.hilo.manda('ya', { q: 'pose', n, s: this.tanda, yo: posar(g) }); return; }
    for (const s of sucesos) { if (s.t === 'muerte') this.di({ q: 'muere', id: s.d.id as number, tipo: s.d.tipo as string, dir: s.d.dir as V3, v: VALOR[s.d.k as Clave] ?? 0, k: s.d.k as string, p: s.d.p as V3, yaw: s.d.yaw as number, elite: s.d.elite as number, jefe: JEFES.has(s.d.k as string) }); else if (ECOS.has(s.t)) this.di({ q: 'suceso', t: s.t, d: s.d }); else if (s.t === 'reparte') this.di({ q: 'paga', s: Math.min(120, s.d.s as number), de: s.d.de as string }); else if (s.t === 'acto') this.di({ q: 'acto', tramo: g.director.encuentro?.tramo ?? g.tramo, n: s.d.n as number }); }
    const hay = new Set<object>(); for (const z of g.zonas) { hay.add(z); if (!this.vistas.has(z)) this.zona(z); } for (const o of g.ondas) { hay.add(o); if (!this.vistas.has(o)) this.di({ q: 'onda', o: { ...o, dio: false } }); }
    for (const b of g.bolas) { hay.add(b); if (!this.vistas.has(b) && b.de === 'enemigo') this.di({ q: 'bola', b: { pos: b.pos, vel: b.vel, dano: b.dano, filo: b.filo, r: b.r, sigue: b.sigue, gira: b.gira, mal: b.mal, falsa: b.falsa } }); } this.vistas = hay;
    for (const s of g.socios) for (const a of s.avisos.splice(0)) this.di({ q: 'aviso', a }, s.id);
    const on = g.lev.puertas.flatMap((p, i) => (p.solido.on ? [i] : [])), k = on.join(); if (k !== this.puertas) { this.puertas = k; this.di({ q: 'puertas', on }); }
    if (g.fin && !this.fin) { this.fin = true; this.cuentas = { de: [[0, g.bajas - g.ajenas], ...g.socios.map((s): [number, number] => [s.id, s.bajas])], duos: g.duos }; this.di({ q: 'cuentas', ...this.cuentas }); this.di({ q: 'fin', f: g.fin }); }
    if (toca) this.hilo.manda('ya', { ...fotografiar(g, n), s: this.tanda });
  }
  /** Cuenta lo que se acaba de hacer. Lo que ya vino del otro lado no se devuelve. */
  private gestos(sucesos: readonly { t: string; d: Record<string, unknown> }[]): void {
    const g = this.g, j = g.jugador, dir = mirada(j.yaw, j.pitch), D = N.duo; for (const { t, d = {} } of sucesos) { if (d.eco) continue;
      if (GESTOS.has(t) && !(this.anfitrion && ECOS.has(t))) this.di({ q: 'hace', t, d: limpio(d) }); if (t === 'reserva' && !this.anfitrion) this.di({ q: 'reserva', ids: d.ids as number[] }); if (t === 'hilo') this.di({ q: 'hilo', a: d.a as V3, b: d.b as V3 }); if (t === 'mejora') this.di({ q: 'carta', id: d.id as string });
      const [s, alza] = t === 'patea' || t === 'escopeta' ? D.patada : t === 'voladora' && d.que === 'nada' ? D.voladora : [0, 0]; if (!s) continue; for (const c of g.socios) { const u = resta(c.j.centro, j.ojo), l = largo(u); // a los demás no se los lastima, pero salen volando igual
      if (l < D.alcance && (l < 0.8 || punto(unidad(u), dir) > 0.55)) { const h = unidadH(dir), k = Math.max(0.35, Math.hypot(dir.x, dir.z)); this.di({ q: 'empujon', v: v3(h.x * s * k, alza + Math.max(0, dir.y) * s * 0.6, h.z * s * k) }, c.id); g.ev('patada', { p: c.j.centro, dir, k: 'socio' }); } }
    }
  }
  /** Marca lo que se está mirando para que el otro lo vea; si se lo mira a él, lo saluda. */
  senalar(): { p: V3; k: string } | 'saludo' | null {
    const g = this.g, j = g.jugador, o = j.ojo, dir = mirada(j.yaw, j.pitch); if (g.socios.some((s) => { const u = resta(s.j.centro, o); return largo(u) < 16 && punto(unidad(u), dir) > 0.96; })) { this.di({ q: 'saludo' }); return 'saludo'; }
    const e = g.objetivo(o, dir, 80, 0.09), h = e ? null : g.mundo.rayo(o, dir, 120); if (!e && !h) return null; const s = { p: e ? e.centro : mas(h!.p, h!.n, 0.25), k: e ? (e.k as string) : 'punto' }; this.di({ q: 'senal', ...s }); return s;
  }
  /** Mira en qué sala anda cada invitado: si va adelante arrastra el camino, y si la sala se cerró sin él, entra. */
  private seguir(s: Socio): void {
    const g = this.g, i = tramoEn(g.castillo, { x: s.j.pos.x, y: s.j.pos.y + 0.9, z: s.j.pos.z }, s.tramo); if (i >= 0) s.tramo = i; if (i >= 0 && g.castillo.tramos[i].paso === g.paso + 1) g.avanzar(i);
    const q = g.director.encuentro, sala = q?.cierre ? q.tramo : g.final ? g.final.tramo : -1; if (sala >= 0 && s.tramo !== sala && g.t - (this.llamados.get(s.id) ?? -9) > 1) { this.llamados.set(s.id, g.t); this.di({ q: 'ven', tramo: sala }, s.id); }
  }
  /** La persona `id`; si recién aparece, entra. */
  private quien(id: number, p: V3): Socio | null { const g = this.g; let s = g.socios.find((x) => x.id === id); if (s) return s; const c = this.R.clase?.(id); if (!c) return null; s = new Socio(c, p, id); g.socios = [...g.socios, s]; if (this.anfitrion) this.alDia(id); return s; }
  /** Un mensaje del otro lado. */
  oye(m: unknown, de = this.anfitrion ? 1 : 0): boolean {
    if (typeof m !== 'object' || m === null) return false; const q = (m as { q?: unknown }).q;
    if (q === 'foto') return !this.anfitrion && de === 0 && ((m as { s?: number }).s ?? 0) === this.tanda && !!this.quien(0, this.g.jugador.pos) && this.replica.revelar(this.g, m);
    if (q === 'pose') {
      const { n, yo, s: t = 0 } = m as { n: number; yo: Pose; s?: number }, g = this.g, p = t === this.tanda && typeof n === 'number' && n > (this.poses.get(de) ?? -1) ? leerPose(yo) : null; if (!p) return false; this.poses.set(de, n);
      const s = this.quien(de, p.p); if (!s) return false; s.poner(p); if (this.anfitrion) this.seguir(s); return true;
    }
    try { const s = m as Suelto; switch (s.q) {
      case 'hace': if (!GESTOS.has(s.t)) return false; this.oidos.hace(s.t, limpio(s.d ?? {}) as Record<string, unknown>, de); return true;
      case 'senal': this.oidos.senal(punto3(s.p), texto(s.k), de); return true; case 'saludo': this.oidos.saludo(de); return true;
      case 'carta': if (!MEJORA_IDS.has(s.id)) return false; this.oidos.carta(s.id, de); return true;
      case 'mote': if (!mote(s.id)) return false; this.motes.set(de, s.id); this.oidos.mote(s.id, de); return true;
      case 'cuentas': { const mal = (x: unknown): boolean => !Number.isInteger(x) || (x as number) < 0 || (x as number) > 1e6; if (this.anfitrion || de || !Array.isArray(s.de) || s.de.length > 8 || mal(s.duos) || s.de.some((x) => !Array.isArray(x) || x.length !== 2 || x.some(mal))) return false; this.cuentas = { de: s.de, duos: s.duos }; return true; }
    } } catch { return false; }
    if (!this.anfitrion && de && q !== 'empujon' && q !== 'hilo') return false; return acatar(this.g, m, this.anfitrion, de);
  }
}
