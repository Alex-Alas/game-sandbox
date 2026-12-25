// Rieles: cadenas, canaletas y filos por los que se corre de pie. Una curva partida en tramos cortos, con su largo acumulado.
// Los del castillo son fijos; los hilos de la Hilandera son lo mismo, pero duran poco y son suyos.
import { cruz, dist, largo, lim, mas, punto, resta, unidad, v3, type V3 } from './vec.ts';

export type ClaseRiel = 'cadena' | 'canaleta' | 'filo' | 'hilo';
/** Como se dibuja un riel en un tramo. `de` y `a`: hitos de la ruta que une, para quien quiera tomarlo de atajo. */
export interface RielDato { ps: V3[]; k: ClaseRiel; cerrado: boolean; /** Corre por fuera del muro: ahí no se crían rondanas. */ fuera?: boolean; de?: number; a?: number }
export interface Riel {
  id: number; tramo: number; k: ClaseRiel; ps: V3[]; /** Largo acumulado hasta cada punto. */ l: number[]; largo: number; cerrado: boolean; de?: number; a?: number; min: V3; max: V3;
  /** Quién lo hace vibrar: dónde (metros), a qué velocidad y a qué hora. */ vibra: { s: number; v: number; t: number };
  /** Hilo de la Hilandera: hora en que se corta. */ vence?: number; /** Lo tendió el compañero. */ ajeno?: boolean;
}
/** Curva suave por los puntos dados (Catmull-Rom), en pasos de más o menos `paso` metros. */
export function curvar(ps: V3[], cerrado: boolean, paso = 1.5): V3[] {
  const n = ps.length, en = (i: number): V3 => (cerrado ? ps[((i % n) + n) % n] : ps[lim(i, 0, n - 1)]), sal: V3[] = [];
  for (let i = 0; i < (cerrado ? n : n - 1); i++) {
    const a = en(i - 1), b = en(i), c = en(i + 1), d = en(i + 2), m = Math.max(1, Math.round(dist(b, c) / paso)), f = (k: 'x' | 'y' | 'z', t: number): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
    for (let j = 0; j < m; j++) sal.push(v3(f('x', j / m), f('y', j / m), f('z', j / m)));
  }
  sal.push(cerrado ? { ...sal[0] } : { ...ps[n - 1] }); return sal;
}
export function tender(id: number, tramo: number, d: RielDato): Riel {
  const l = [0], min = v3(1e9, 1e9, 1e9), max = v3(-1e9, -1e9, -1e9); d.ps.forEach((p, i) => { if (i) l.push(l[i - 1] + dist(p, d.ps[i - 1])); for (const k of ['x', 'y', 'z'] as const) { min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]); } });
  return { id, tramo, k: d.k, ps: d.ps, l, largo: l[l.length - 1], cerrado: d.cerrado, de: d.de, a: d.a, min, max, vibra: { s: 0, v: 0, t: -9 } };
}
/** Punto y tangente a s metros del comienzo. */
export function enRiel(r: Riel, s: number): { p: V3; t: V3 } {
  if (r.cerrado) s = ((s % r.largo) + r.largo) % r.largo; s = lim(s, 0, r.largo); let a = 0, b = r.l.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (r.l[m] <= s) a = m; else b = m; }
  const u = resta(r.ps[b], r.ps[a]), l = Math.max(1e-6, r.l[b] - r.l[a]); return { p: mas(r.ps[a], u, (s - r.l[a]) / l), t: unidad(u) };
}
/** Lo más cerca de p que pasa el riel. */
export function cercaDe(r: Riel, p: V3): { d: number; s: number; p: V3 } {
  let m = Infinity, s = 0, q = r.ps[0]; for (let i = 0; i + 1 < r.ps.length; i++) { const a = r.ps[i], u = resta(r.ps[i + 1], a), l = r.l[i + 1] - r.l[i], t = lim(punto(resta(p, a), u) / Math.max(1e-9, l * l), 0, 1), x = mas(a, u, t), d = dist(x, p); if (d < m) { m = d; s = r.l[i] + l * t; q = x; } } return { d: m, s, p: q };
}
/** ¿Está p a mano del riel, contando un margen? Descarta barato antes de medir. */
export const roza = (r: Riel, p: V3, m: number): boolean => p.x > r.min.x - m && p.x < r.max.x + m && p.y > r.min.y - m && p.y < r.max.y + m && p.z > r.min.z - m && p.z < r.max.z + m;
/** Distancia entre dos segmentos, para saber si alguien cruzó un hilo. */
export function entreSegmentos(a: V3, b: V3, c: V3, d: V3): number {
  const u = resta(b, a), v = resta(d, c), w = resta(a, c), n = cruz(u, v), uu = punto(u, u), vv = punto(v, v), uv = punto(u, v), uw = punto(u, w), vw = punto(v, w), k = punto(n, n);
  let s = k < 1e-9 ? 0 : lim((uv * vw - vv * uw) / k, 0, 1); const t = vv < 1e-9 ? 0 : lim((uv * s + vw) / vv, 0, 1); s = uu < 1e-9 ? 0 : lim((uv * t - uw) / uu, 0, 1); return largo(resta(mas(a, u, s), mas(c, v, t)));
}
