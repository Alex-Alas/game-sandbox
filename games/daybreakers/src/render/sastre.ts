// Lo que los cinco tienen en común: botas, puños, púas y el marco de cada mano. Frente a +Z, la derecha de quien viste es −X.
import { Matrix4, Vector3 } from 'three';
import { cruz, mas, resta, unidad, v3, type V3 } from '../sim/vec.ts';
import { HUECO } from './arsenal.ts';
import { en, viga } from './forja.ts';
import { SOL, TINTA } from './rayadas.ts';
import type { Talla } from './talla.ts';

/** Pincho de cuatro caras. */
export const pincho = (x: Talla, p: V3, n: V3, r: number, h: number): void => { const s = unidad(cruz(Math.abs(n.y) > 0.9 ? v3(1) : v3(0, 1), n)), u = cruz(n, s), b = [mas(p, s, r), mas(p, u, r), mas(p, s, -r), mas(p, u, -r)], q = mas(p, n, h); for (let i = 0; i < 4; i++) x.tri(b[i], b[(i + 1) % 4], q); };
/** Botín de pelea: suela en dos tacos, puntera, caña con vuelta, cordones y correa con hebilla. */
export const botin = (x: Talla, X: number, Z: number, yaw: number, s: number, c: { cuero: number; suela: number; punta: number; hilo: number }, alto = 0.3): void => { en(x, new Matrix4().makeRotationY(yaw).scale(new Vector3(s, s, s)).setPosition(X, 0, Z), () => {
  const F = { suave: false, cantos: true } as const; x.tinte(c.suela).cuerpo([[0, 0.075, 0.06, 0, -0.06], [0.05, 0.078, 0.064, 0, -0.06]], 4, 8, F).cuerpo([[0, 0.088, 0.09, 0, 0.12], [0.045, 0.092, 0.096, 0, 0.12]], 3.4, 8, F);
  x.tinte(c.cuero).cuerpo([[0.045, 0.082, 0.155, 0, 0.055], [0.1, 0.082, 0.14, 0, 0.04], [0.16, 0.068, 0.085, 0, -0.02], [0.21, 0.066, 0.07, 0, -0.045], [alto, 0.082, 0.084, 0, -0.045]], 3, 8, F);
  x.tinte(c.punta).cuerpo([[0.046, 0.093, 0.07, 0, 0.155], [0.095, 0.09, 0.066, 0, 0.148], [0.13, 0.055, 0.042, 0, 0.125]], 2.8, 8, F).cuerpo([[alto - 0.05, 0.08, 0.082, 0, -0.045], [alto - 0.04, 0.098, 0.1, 0, -0.045], [alto + 0.02, 0.102, 0.104, 0, -0.045], [alto + 0.03, 0.08, 0.082, 0, -0.045]], 3, 8, F);
  x.tinte(c.hilo); for (let i = 0; i < 3; i++) x.recta(0, 0.135 + i * 0.03, 0.093 - i * 0.032, 0.085, 0.014, 0.016); x.cuerpo([[0.19, 0.066, 0.07, 0, -0.045], [0.196, 0.076, 0.08, 0, -0.045], [0.224, 0.078, 0.082, 0, -0.045], [0.23, 0.066, 0.07, 0, -0.045]], 3, 8, { ...F, tapas: false });
}); };
/** Puño cerrado sobre un mango que va por Y y pasa por HUECO, en los ejes de las armas: la muñeca queda hacia +Z. `l`: 1 la derecha. */
export const puño = (x: Talla, l: 1 | -1, cuero = TINTA, k = 2.1): void => {
  const p = (a: number, b: number, c: number): V3 => v3(l * a, b, c), Y = v3(0, 1); x.tinte(cuero, k); viga(x, [p(0.006, -0.004, 0.09), p(0.016, 0, 0.045), p(0.024, 0, -0.012)], [[0.032, 0.036], [0.031, 0.044], [0.018, 0.045]], 6, Y);
  for (let i = 0; i < 4; i++) { const h = 0.033 - i * 0.022, q = i === 0 || i === 3 ? 0.94 : 1.04; x.tinte(cuero, k * (i % 2 ? 1.12 : 1)); viga(x, [p(0.032, h, 0.002), p(0.034 * q, h, -0.034), p(0.008, h, -0.059 * q), p(-0.03, h, -0.046)], [[0.0125, 0.0115], [0.0135, 0.0115], [0.0125, 0.011], [0.01, 0.01]], 4, Y); }
  viga(x.tinte(cuero, k * 1.1), [p(-0.006, 0.026, 0.045), p(-0.034, 0.042, 0.01), p(-0.024, 0.044, -0.032)], [0.015, 0.0145, 0.01], 4, Y);
  x.tinte(SOL); for (const h of [0.022, -0.022]) pincho(x, p(0.043, h, -0.018), v3(l), 0.0115, 0.02);
};
/** Marco para una mano suelta: dónde está, hacia dónde le queda el codo y por dónde pasa lo que agarra. */
export const marco = (p: V3, codo: V3, eje: V3, s = 1.4): Matrix4 => { const z = unidad(resta(codo, p)), X = unidad(cruz(eje, z)), y = cruz(z, X), V = (v: V3): Vector3 => new Vector3(v.x, v.y, v.z).multiplyScalar(s); return new Matrix4().makeBasis(V(X), V(y), V(z)).setPosition(p.x, p.y, p.z); };
export const lleva = (m: Matrix4, x = 0, y = 0, z = 0): V3 => { const q = new Vector3(x, y, z).applyMatrix4(m); return v3(q.x, q.y, q.z); };
export { HUECO };
