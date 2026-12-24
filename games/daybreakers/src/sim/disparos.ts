// Cómo dispara cada quién: de a uno, en ráfaga, en abanico, en tijera o un sol gordo y lento que persigue. El tamaño avisa: lo chico es rápido y duele poco, lo grande es lento y pesa.
import type { Bola, Enemigo } from './enemigos.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { dist, largo, mas, por, punto, resta, unidad, v3, type V3 } from './vec.ts';

/** Gira un vector sobre la vertical. */
const girar = (u: V3, a: number): V3 => { const s = Math.sin(a), c = Math.cos(a); return v3(u.x * c + u.z * s, u.y, u.z * c - u.x * s); };
/** Lo que un disparo dobla en un paso: hacia quien juega, o solo. Deja de perseguir a los dos segundos y medio, para que siempre se pueda sacar de encima. */
export function encaminar(b: Bola, a: V3, dt: number): void {
  if (b.gira) b.vel = girar(b.vel, b.gira * dt);
  if (b.sigue && b.de === 'enemigo' && b.t < 2.5) { const s = largo(b.vel), u = por(b.vel, 1 / s), w = unidad(resta(a, b.pos)), c = Math.acos(Math.max(-1, Math.min(1, punto(u, w)))); if (c > 1e-4 && c < 1.5) b.vel = por(unidad(mas(u, w, Math.min(1, (b.sigue * dt) / c))), s); }
}
export type Conjuro = 'uno' | 'rafaga' | 'abanico' | 'sol';
const ORDEN: readonly Conjuro[] = ['uno', 'rafaga', 'abanico', 'sol'];
/** Qué le toca ahora: cada hechicero empieza por uno distinto y cambia cada dos tiros. En las primeras salas solo los dos fáciles. */
export const conjuro = (g: Partida, e: Enemigo): Conjuro => ORDEN[(e.id + (e.tiros >> 1)) % (g.paso < 2 ? 2 : 4)];
const apunta = (g: Partida, o: V3, vel: number, adelanta: number): V3 => { const j = g.jugador; return unidad(resta(mas(j.centro, j.vel, Math.min(dist(o, j.centro) / vel, 1) * adelanta), o)); };
/** El hechicero suelta lo que juntó en la lupa. */
export function conjurar(g: Partida, e: Enemigo): void {
  const E = N.tirador, k = conjuro(g, e), o = mas(e.centro, e.frente, 0.6), de = 'enemigo' as const;
  if (k === 'uno') g.disparar({ pos: o, vel: por(apunta(g, o, E.bola, E.adelanta), E.bola), de, dano: E.dano });
  else if (k === 'sol') { const v = E.bola * 0.52; g.disparar({ pos: mas(o, e.frente, 0.4), vel: por(apunta(g, o, v, 0.3), v), de, dano: E.dano * 1.3, r: 2.4, sigue: 0.55 }); }
  else if (k === 'abanico') { const n = e.elite ? 5 : 3, v = E.bola * 0.82, u = apunta(g, o, v, E.adelanta * 0.6); for (let i = 0; i < n; i++) g.disparar({ pos: o, vel: por(girar(u, (i - (n - 1) / 2) * 0.17), v), de, dano: E.dano * 0.65, r: 0.9 }); }
  else { const n = e.elite ? 5 : 3, v = E.bola * 1.15, tira = (): void => { const p = mas(e.centro, e.frente, 0.6); g.disparar({ pos: p, vel: por(apunta(g, p, v, E.adelanta), v), de, dano: E.dano * 0.45, r: 0.55 }); }; tira(); for (let i = 1; i < n; i++) g.luego.push({ t: 0.14 * i, f: () => { if (e.vida > 0 && e.rendido <= 0 && e.lanzado <= 0 && e.estado !== 'aturdido') tira(); } }); }
}
/** La polea tira dos ganchos que se abren y se cierran sobre vos. */
export function tijera(g: Partida, o: V3, u: V3, vel: number, dano: number): void { const T = Math.max(0.35, dist(o, g.jugador.centro) / vel); for (const s of [-1, 1]) g.disparar({ pos: { ...o }, vel: por(girar(u, s * 0.34), vel), de: 'enemigo', dano: dano * 0.75, r: 0.75, gira: (-s * 0.68) / T }); }
