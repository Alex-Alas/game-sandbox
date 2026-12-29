// Cuentas de la calibración, sin página: pasar la sensibilidad de otro juego y decir si conviene tocarla.
import { N } from '../sim/numeros.ts';
import { RANGOS } from '../progreso.ts';

/** Grados que gira cada juego por cada paso del ratón, con su sensibilidad en 1. */
export const JUEGOS = { cs: ['CS2 · Apex', 0.022], valorant: ['VALORANT', 0.07], overwatch: ['Overwatch 2', 0.0066], fortnite: ['Fortnite (%)', 0.005555] } as const;
export type Juego = keyof typeof JUEGOS;
export const GRADOS = (N.camara.sensibilidad * 180) / Math.PI;
const ajusta = (s: number): number => { const [a, b] = RANGOS.sensibilidad; return Math.min(b, Math.max(a, Math.round(s * 100) / 100)); };
/** La sensibilidad de acá que gira lo mismo que la de allá. */
export const desde = (j: Juego, s: number): number | null => (Number.isFinite(s) && s > 0 ? ajusta((s * JUEGOS[j][1]) / GRADOS) : null);
/** Un punto de la rueda: siempre se nota lo mismo, sea alta o baja. */
export const girarRueda = (s: number, n: number): number => { const q = ajusta(s * (n > 0 ? 1.05 : 1 / 1.05)); return q === s ? ajusta(s + Math.sign(n) * 0.01) : q; };
/** Un blanco: cuánto se tardó y si la mira se pasó de largo. */
export interface Tiro { t: number; paso: boolean }
/** Qué hacer con la sensibilidad después de una ronda; null si está bien así. */
export function sugiere(l: Tiro[], s: number): number | null {
  if (!l.length) return null; const pasados = l.filter((x) => x.paso).length, t = l.reduce((q, x) => q + x.t, 0) / l.length, n = pasados > l.length / 2 ? ajusta(s * 0.85) : !pasados && t > 1.6 ? ajusta(s * 1.15) : s; return n === s ? null : n;
}
