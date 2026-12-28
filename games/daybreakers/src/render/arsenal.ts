// Lo que comparten las armas (rayadas.ts), los guantes y lo que se lanza: colores, el mango, la hoja, el hilo y el cohete.
// Todo lo que se empuña pasa por HUECO a lo largo de Y.
import { v3, type V3 } from '../sim/vec.ts';
import { MARFIL } from './forja.ts';
import type { Talla } from './talla.ts';

export const CUERO = 0x1f1634, METAL = 0x4634a0, TELA = 0xb81f66, NEGRO = 0x1c1530, MADERA = 0xe02a7c, ACERO = 0xb4c2e4, /** Dorado de imprenta. */ LATON = 0xffc022;
/** Centro del hueco que deja el puño: todo lo que se empuña pasa por acá, a lo largo de Y. */
export const HUECO = -0.027;
/** Mango forrado que atraviesa el puño, de y0 a y1, con su pomo. */
export function mango(t: Talla, x: number, z: number, y0: number, y1: number): void {
  t.extra = [0, 0, 0]; t.tinte(CUERO, 1.3).tubo([v3(x, y0, z), v3(x, y1, z)], [0.0165, 0.0165], 12, { pasos: 1 }); const n = Math.floor((y1 - y0) / 0.017);
  for (let k = 0; k < n; k++) t.tinte(k % 4 === 3 ? METAL : TELA, k % 4 === 3 ? 1.6 : 1.1).tubo([v3(x, y0 + 0.004 + k * 0.017, z), v3(x, y0 + 0.017 + k * 0.017, z)], [0.0198, 0.0198], 12, { pasos: 1, tapas: false });
  t.tinte(LATON, 0.8); for (const [y, h] of [[y0 - 0.016, 0.018], [y1 - 0.004, 0.014]]) t.tubo([v3(x, y, z), v3(x, y + h, z)], [0.0245, 0.0245], 12, { pasos: 1, cantos: true });
}
/** Hoja en el plano YZ, con el filo hacia −Z. `borde(k)` da [y, z] del lomo y del filo; la Línea de Temple corre de la base a la punta. */
export function filo(t: Talla, n: number, g: number, borde: (k: number) => [[number, number], [number, number]]): void {
  t.tinte(0xffffff); const P1 = (k: number, s: number, x: number): V3 => { const [l, f] = borde(k); return v3(x, f[0] + (l[0] - f[0]) * s, f[1] + (l[1] - f[1]) * s); }, fino = (k: number): number => Math.min(1, (1 - k) / 0.1);
  for (let i = 0; i < n; i++) for (const l of [-1, 1]) for (const [s0, g0, s1, g1] of [[1, g * 0.55, 0.62, g], [0.62, g, 0, 0.0002]]) {
    const a = i / n, b = (i + 1) / n, q: [V3, number, number][] = [[P1(a, s0, g0 * l * fino(a)), a, 1 - s0], [P1(a, s1, g1 * l * fino(a)), a, 1 - s1], [P1(b, s1, g1 * l * fino(b)), b, 1 - s1], [P1(b, s0, g0 * l * fino(b)), b, 1 - s0]], ini = t.dato.length;
    if (l > 0) t.cuad(q[0][0], q[1][0], q[2][0], q[3][0]); else t.cuad(q[3][0], q[2][0], q[1][0], q[0][0]); (l > 0 ? [0, 1, 2, 0, 2, 3] : [3, 2, 1, 3, 1, 0]).forEach((v, m) => { t.dato[ini + m * 3] = 1; t.dato[ini + m * 3 + 1] = q[v][1]; t.dato[ini + m * 3 + 2] = q[v][2]; });
  }
  t.extra = [0, 0, 0];
}

/** Un cohete de fiesta: papel a rayas, punta y varilla. Eje Y. */
export function petardo(t: Talla, x: number, y: number, z: number, h: number, r: number, color: number): void {
  for (let i = 0; i < 5; i++) t.tinte(i % 2 ? MARFIL : color, i % 2 ? 0.95 : 1.25).torno([[r, y + (h * i) / 5], [r, y + (h * (i + 1)) / 5]], 10, { tapas: i === 0 }, x, 0, z);
  t.tinte(LATON, 0.85).torno([[r * 1.35, y + h], [r * 0.7, y + h + r * 1.9], [r * 0.05, y + h + r * 3.4]], 10, {}, x, 0, z); t.tinte(MADERA, 1.7).tubo([v3(x + r * 0.7, y - h * 1.1, z + r * 0.9), v3(x + r * 0.7, y + h * 0.7, z + r * 0.9)], [r * 0.2, r * 0.2], 5, { pasos: 1 });
}
/** El hilo de Loominary: rosa y siempre encendido. */
export const hebra = (t: Talla, ps: V3[], r = 0.0022): void => { t.extra = [2, 0, 0]; t.tinte(0xff2e88, 0.86).tubo(ps, ps.map(() => r), 5, { pasos: 4 }); t.extra = [0, 0, 0]; };
/** La aguja de colchonero: larga, con el ojo atrás. */
export function agujon(t: Talla): void {
  t.extra = [0, 0, 0]; t.tinte(0xc8d0de).tubo([v3(0, 0, -0.03), v3(0, 0, -0.2), v3(0, 0, -0.4), v3(0, 0, -0.5)], [0.0072, 0.0068, 0.0052, 0.0003], 9, { pasos: 1 }).rosca(v3(0, 0, -0.012), v3(1), v3(0, 0, 1), 0.011, 0.004, 14, 6, 1.7); t.tinte(LATON, 0.9).tubo([v3(0, 0, -0.05), v3(0, 0, -0.066)], [0.0105, 0.0105], 10, { pasos: 1, cantos: true });
  hebra(t, [v3(0, 0, -0.012), v3(0.012, 0.012, 0.02), v3(-0.01, 0.02, 0.05), v3(0.004, 0.004, 0.085)], 0.0022); hebra(t, [v3(0, 0.0075, -0.07), v3(0.0075, 0, -0.12), v3(0, -0.0075, -0.17), v3(-0.0075, 0, -0.22), v3(0, 0.0065, -0.27)], 0.0017);
}
