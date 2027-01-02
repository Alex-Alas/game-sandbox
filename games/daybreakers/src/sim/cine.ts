// La cinemática de un definitivo, contada por la simulación: en qué fase va, cuánto falta y dónde está el golpe. No sabe de cámaras: eso lo lee `render/cinema.ts`.
// A solas el mundo casi se detiene (`escala`) y el golpe lo congela. De a dos el juego no para nunca: solo se detiene quien actúa, que mientras tanto es intocable.
import type { ClaseId } from './clases.ts';
import type { Enemigo } from './enemigos.ts';
import { BOTONES } from './jugador.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { copia, dist, v3, type V3 } from './vec.ts';

/** Las fases de cada uno, en orden. `golpe` no es una fase: es el instante entre dos. */
export const FASES = {
  cazador: ['prepara', 'corta', 'guarda', 'sale'], artillera: ['prepara', 'suelta', 'enciende', 'vuela', 'rebota'], pendulo: ['prepara', 'lanza', 'caza', 'vuelve', 'sale'],
  hilandera: ['prepara', 'cierra', 'quieto', 'sale'], veladora: ['prepara', 'ronda', 'quieto', 'sale'],
} as const satisfies Record<ClaseId, readonly string[]>;
export type Fase = (typeof FASES)[ClaseId][number];
export interface Cine {
  c: ClaseId; f: Fase; /** Segundos reales en la fase y cuánto dura. */ t: number; T: number; /** Desde que empezó. */ total: number;
  /** Dónde estaba parado y hacia dónde miraba al empezar: el centro de todo. */ p: V3; yaw: number; /** Hacia dónde va el cuerpo ahora. */ dir: V3;
  /** La pasada en curso: de dónde a dónde. */ de: V3; a: V3; /** A quiénes apunta. */ ens: Enemigo[]; /** Cuántas pasadas lleva, y cuántas son. */ i: number; n: number;
  /** Hasta dónde llega. */ r: number; /** Segundos de golpe detenido que le quedan a quien actúa, de a dos. */ pausa: number; /** Ya pegó, y hace cuánto. */ pego: boolean;
}
const suelta = (g: Partida): void => { const j = g.jugador; for (const b of BOTONES) j.pulso[b] = false; j.tBuffer = 9; g.patada.olvidar(); };
/** Cuánto corre el mundo mientras tanto. De a dos, siempre entero. */
const ritmo = (g: Partida, k: number): void => { g.escala = g.socio ? 1 : k; };

/** Sube el telón: quien juega suelta lo que tenía entre manos y nada lo toca. */
export function empezar(g: Partida, c: ClaseId, ens: Enemigo[], r = 0, n = 0): Cine {
  const j = g.jugador; if (j.riel) j.soltarRiel('cae', v3(), g.ev); if (j.barra) j.soltarBarra('cae', v3(), g.ev); j.pared = null; j.impulso = null; j.trepa = null; j.pisoton = null; j.slide = false; j.vel = v3(); j.gracia = 9; suelta(g); g.estilo.carga = 0;
  const q: Cine = { c, f: FASES[c][0], t: 0, T: 1, total: 0, p: copia(j.pos), yaw: j.yaw, dir: v3(Math.sin(j.yaw), 0, Math.cos(j.yaw)), de: copia(j.pos), a: copia(j.pos), ens, i: 0, n, r, pausa: 0, pego: false };
  g.cine = q; marcar(g, ens); pasar(g, 'prepara', N.cine[c].prepara); return q;
}
/** Cambia de fase y lo cuenta: con eso la otra persona dibuja lo mismo de su lado. */
export function pasar(g: Partida, f: Fase, T: number, escala: number = N.cine.lento): void { const q = g.cine!; q.f = f; q.t = 0; q.T = T; ritmo(g, escala); g.ev('ulti', { c: q.c, f, s: T, p: copia(q.p), r: q.r, n: q.n, yaw: q.yaw, ps: q.ens.slice(0, 14).map((e) => copia(e.centro)) }); }
/** Un paso del reloj de la escena, en segundos reales. Falso si está detenida en un golpe. */
export function correr(g: Partida): boolean { const q = g.cine!, dt = g.dtReal; suelta(g); g.jugador.gracia = 9; if (q.pausa > 0) { q.pausa -= dt; return false; } q.t += dt; q.total += dt; return true; }
/** Terminó la fase. */
export const acabo = (g: Partida): boolean => g.cine!.t >= g.cine!.T;
/** El golpe. `k`: 1 es el final, con cuadros de impacto; menos es una pasada. A solas se congela todo; de a dos, solo la escena. */
export function pegar(g: Partida, p: V3, k: number, s: number): void { const q = g.cine!; if (k >= 1) { q.pego = true; marcar(g, []); } if (g.socio) q.pausa = Math.max(q.pausa, s); else g.congelar(s); g.ev('ulti-golpe', { c: q.c, p: copia(p), k, i: q.i, n: q.n, r: q.r }); }
/** Baja el telón y devuelve el control. */
export function terminar(g: Partida): void { const q = g.cine; if (!q) return; if (!q.pego) marcar(g, []); g.cine = null; g.escala = 1; g.jugador.gracia = N.cine.gracia; suelta(g); g.ev('ulti', { c: q.c, f: 'fin', s: 0, p: copia(g.jugador.pos) }); }
/** Algo la cortó por la mitad (una caída, el final, otra sala): se suelta todo sin pegar. */
export function cortar(g: Partida): void { if (!g.cine) return; g.clase.interrumpe?.(); terminar(g); }

// ── En grupo: los marcados son de quien actúa ──
/** Con qué lastima cada definitivo. Es lo único que entra en un enemigo reservado. */ const FILO: Record<ClaseId, string> = { cazador: 'tajo', artillera: 'explosion', pendulo: 'caza', hilandera: 'cierre', veladora: 'misa' };
/** Quién juega acá: su número en el grupo más uno, porque 0 es nadie. */ export const lado = (g: Partida): number => g.yo + 1;
const claseDe = (g: Partida, l: number): ClaseId | undefined => (l === lado(g) ? g.clase.id : g.socios.find((s) => s.id === l - 1)?.clase.id);
/** Deja reservados para `l` exactamente a esos; los que ya tenía y no están, se sueltan. Lo decide el anfitrión; el invitado lo ve en la foto. */
export function reservar(g: Partida, ids: readonly number[], l: number): void {
  const s = new Set(ids); for (const e of g.enemigos) { if (s.has(e.id) && !e.neutro && e.vida > 0 && (!e.marca || e.marca === l)) { e.marca = l; e.tMarca = N.cine.suelta; } else if (e.marca === l) soltar(e); }
}
/** Se suelta, y entra lo que había quedado esperando. */ export function soltar(e: Enemigo): void { e.marca = 0; const l = e.espera; e.espera = []; for (const f of l) f(); }
/** Si a este enemigo ahora no lo puede lastimar eso. `l`: de quién es el golpe. */
export function ajeno(g: Partida, e: Enemigo, tipo: string, l: number): boolean { if (!e.marca) return false; const c = claseDe(g, l); return e.marca !== l || tipo !== (c && FILO[c]); }
/** Si es el golpe de otro definitivo: no se pierde, espera. */ export const espera = (g: Partida, e: Enemigo, tipo: string, l: number): boolean => { const c = claseDe(g, l); return e.marca !== l && !!c && tipo === FILO[c]; };
/** Cuenta a quiénes se reserva. */ export function marcar(g: Partida, ens: readonly Enemigo[]): void { if (!g.socio) return; const ids = ens.slice(0, 14).map((e) => e.id); if (!g.eco) reservar(g, ids, lado(g)); g.ev('reserva', { ids }); }

/** El orden de las pasadas: siempre el más cercano al último, y antes los que se ven desde ahí. Con pocos blancos se vuelve sobre los mismos hasta completar `minimo`. */
export function recorrido(g: Partida, desde: V3, ens: Enemigo[], minimo: number): Enemigo[] {
  const l: Enemigo[] = [], faltan = [...ens]; let o = desde;
  while (faltan.length) { const ve = new Map(faltan.map((e) => [e, g.mundo.libre(o, e.centro) ? 0 : 1e4])); faltan.sort((a, b) => dist(a.centro, o) + ve.get(a)! - dist(b.centro, o) - ve.get(b)!); const e = faltan.shift()!; l.push(e); o = e.centro; }
  for (let i = 0; l.length && l.length < minimo; i++) l.push(l[i % ens.length]); return l;
}
