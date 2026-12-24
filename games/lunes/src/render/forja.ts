// Gestos de herrero que comparten enemigos, armas y objetos: orientar una pieza, forjar hojas curvas, eslabones, púas y remaches en fila.
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { mas, resta, unidad, v3, type V3 } from '../sim/vec.ts';
import { curva, type Talla, type Vuelta } from './talla.ts';

export const TAU = Math.PI * 2;
/** Tintes de taller. */
export const HI = 0x4a4f66, AC = 0x8b94ae, BR = 0x97815a, CU = 0x57364a, NE = 0x2c2e40;
/** Esmaltes: el color propio de cada autómata. El sombreador los gasta hasta el acero en los cantos. */
export const MARFIL = 0xcfc9b8, COBALTO = 0x4e689c, VERDE = 0x64887c, CELESTE = 0x7c9cc4, LILA = 0x8f86ad, OLIVA = 0x7f875c, PETROLEO = 0x42707c, BARRO = 0xa4786a, PERLA = 0xa5bdba, CIRUELA = 0x86557f, PATINA = 0x628f86;
export const ESMALTES = new Set<number>([MARFIL, COBALTO, VERDE, CELESTE, LILA, OLIVA, PETROLEO, BARRO, PERLA, CIRUELA, PATINA]);
export const mt = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1): Matrix4 => new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(s, s, s));
/** Talla `f` dentro de un marco, encima del que ya hubiera. */
export const en = (t: Talla, m: Matrix4, f: () => void): Talla => { const a = t.m; t.m = a ? a.clone().multiply(m) : m; f(); t.m = a; return t; };
export const vuelta = (n: number, f: (a: number, i: number) => void, desde = 0): void => { for (let i = 0; i < n; i++) f(desde + (i / n) * TAU, i); };
/** Hoja curva en el plano XY: sigue los puntos con un ancho por punto (0 es punta). Mesa plana al centro y un filo a cada lado; la punta siempre cierra. */
export function hoz(t: Talla, ps: [number, number][], ws: number[], g: number, bisel = 0.03, z = 0, k = 4): void {
  const q = curva(ps.map(([x, y]) => v3(x, y)), k), L = q.length - 1, max = Math.max(...ws), sec = q.map((p, i) => {
    const d = unidad(resta(q[Math.min(L, i + 1)], q[Math.max(0, i - 1)])), s = (i / L) * (ws.length - 1), j = Math.floor(s), w = (ws[j] + ((ws[j + 1] ?? ws[j]) - ws[j]) * (s - j)) / 2, c = Math.max(0, w - Math.min(bisel, w * 0.55)), h = (g / 2) * Math.min(1, (w * 4) / max), P = (u: number, e: number): V3 => v3(p.x + d.y * u, p.y - d.x * u, z + e);
    return { a: P(w, 0), a1: P(c, h), a2: P(c, -h), b: P(-w, 0), b1: P(-c, h), b2: P(-c, -h) };
  });
  for (let i = 0; i < L; i++) { const A = sec[i], B = sec[i + 1]; t.cuad(A.a, B.a, B.a1, A.a1, true); t.cuad(B.b, A.b, A.b1, B.b1, true); t.cuad(A.a1, B.a1, B.b1, A.b1, true); t.cuad(B.a, A.a, A.a2, B.a2, true); t.cuad(A.b, B.b, B.b2, A.b2, true); t.cuad(B.a2, A.a2, A.b2, B.b2, true); }
  for (const [S, f] of [[sec[0], 1], [sec[L], -1]] as const) { const c = [S.a, S.a1, S.b1, S.b, S.b2, S.a2]; for (let i = 1; i < 5; i++) if (f > 0) t.tri(c[0], c[i], c[i + 1]); else t.tri(c[0], c[i + 1], c[i]); }
}
/** Púa o garra: tubo que se afina hasta la punta. */
export const pua = (t: Talla, ps: V3[], r: number, n = 6, o: Vuelta = {}): Talla => t.tubo(ps, [r, r * 0.72, r * 0.04], n, { pasos: 3, ...o });
/** Cadena de eslabones de verdad entre dos puntos. */
export function eslabones(t: Talla, a: V3, b: V3, R: number, r: number, n = 10, m = 5): void {
  const d = resta(b, a), l = Math.hypot(d.x, d.y, d.z), f = unidad(d), s = Math.abs(f.y) > 0.9 ? v3(1) : v3(0, 1), u = unidad(v3(f.y * s.z - f.z * s.y, f.z * s.x - f.x * s.z, f.x * s.y - f.y * s.x)), w = v3(f.y * u.z - f.z * u.y, f.z * u.x - f.x * u.z, f.x * u.y - f.y * u.x), paso = R * 2.5, k = Math.max(1, Math.round(l / paso));
  for (let i = 0; i < k; i++) t.rosca(mas(a, d, (i + 0.5) / k), i % 2 ? u : w, f, R * 0.72, r, n, m, 2);
}
/** Cincho: banda con cantos vivos alrededor de un torno. */
export const cincho = (t: Talla, y: number, r: number, alto: number, sale: number, n = 20, x = 0, z = 0): Talla => t.torno([[r, y], [r + sale, y + alto * 0.2], [r + sale, y + alto * 0.8], [r, y + alto]], n, { cantos: [1, 2], tapas: false }, x, 0, z);
export const remaches = (t: Talla, n: number, r: number, y: number, g: number): void => vuelta(n, (a) => t.remache(v3(Math.sin(a) * r, y, Math.cos(a) * r), v3(Math.sin(a), 0, Math.cos(a)), g), 0.13);
/** Miembro de caras planas entre puntos: la forma base de los autómatas. */
export const viga = (t: Talla, ps: V3[], rs: (number | [number, number])[], n = 6, arriba?: V3): Talla => t.tubo(ps, rs, n, { pasos: 1, suave: false, cantos: true, ...(arriba ? { arriba } : {}) });
/** Bloque de secciones con caras planas: [y, ancho/2, fondo/2, x, z]. */
export const bloque = (t: Talla, sec: [number, number, number, number?, number?][], n = 8, e = 2.6): Talla => t.cuerpo(sec, e, n, { suave: false, cantos: true });
export const espejo = (f: (s: 1 | -1) => void): void => { f(1); f(-1); };
