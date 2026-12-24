// La marea de EL TEMPLE y lo que se mueve con ella: agua, corrientes, balsas y chorros de vapor. El agua no mata: cambia los caminos.
import type { Peligro } from './castillo.ts';
import { N } from './numeros.ts';
import type { V3 } from './vec.ts';

export type Agua = Extract<Peligro, { t: 'agua' }>;
const suave = (x: number): number => x * x * (3 - 2 * x);
/** Nivel de la marea, 0 baja y 1 alta: espera abajo, sube, espera arriba y baja. Función pura de su propio reloj. */
export function mareaEn(t: number): number {
  const M = N.marea, f = ((t % M.periodo) + M.periodo) % M.periodo, a = M.baja, b = a + M.cambia, c = b + M.alta; return f < a ? 0 : f < b ? suave((f - a) / M.cambia) : f < c ? 1 : suave(1 - Math.min(1, (f - c) / M.cambia));
}
/** Chorro de vapor: calla, silba y revienta. */
export function vaporEn(t: number, periodo: number, fase: number): { on: boolean; avisa: number } { const f = (((t / periodo + fase) % 1) + 1) % 1; return { on: f > 0.7, avisa: f < 0.45 || f > 0.7 ? 0 : (f - 0.45) / 0.25 }; }
/** El agua que toca a un cuerpo con los pies en p, contando un margen por encima de la superficie. */
export function enAgua(as: Agua[], p: V3, m = 0): Agua | null {
  let q: Agua | null = null; for (const a of as) { const b = a.caja; if (p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z && p.y < a.y + m && p.y > b.min.y - 0.4 && (!q || a.y > q.y)) q = a; } return q;
}
