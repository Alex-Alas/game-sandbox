// Las rutas de afuera: se sale por una ventana, se sigue por cornisas colgadas del muro y se vuelve a entrar más adelante. Debajo no hay nada.
import { type Obra, type TramoDato } from './obra.ts';
import { dist, v3, type V3 } from './vec.ts';

type P2 = [number, number]; type P3 = [number, number, number];
/** Lo que se puede pisar afuera sin que cuente como estar perdido. Si ya cae dentro de la sala, no hace falta. */
const marco = (d: TramoDato, x: number, y: number, z: number, r: number, y1 = y + 5.5): void => { const v = d.volumenes[0]; if (x > v.min.x && x < v.max.x && z > v.min.z && z < v.max.z) return; d.volumenes.push({ min: v3(x - r, y - 1.4, z - r), max: v3(x + r, y1, z + r) }); };
/** Cornisa con su ménsula. `n` apunta hacia afuera y (x,z) es donde toca el muro. */
export function cornisa(o: Obra, x: number, y: number, z: number, n: P2, ancho = 3.6, vuelo = 3.4): P3 {
  const yaw = Math.atan2(n[0], n[1]), en = (k: number): P2 => [x + n[0] * k, z + n[1] * k], [a, b] = en(vuelo / 2 - 0.1), [c, e] = en(vuelo * 0.28);
  o.girada(a, y - 0.3, b, ancho, 0.6, vuelo + 0.2, yaw, 0, 'piso').girada(c, y - 1.05, e, ancho * 0.5, 0.9, vuelo * 0.56, yaw); marco(o.d, a, y, b, Math.max(ancho, vuelo) * 0.62); return [a, y, b];
}
/** Corriente que sube por fuera del muro. */
export function tiro(o: Obra, x: number, z: number, y0: number, y1: number, lado = 4.4, vel = 14): void { o.viento(x, y0, z, lado, y1, lado, vel); marco(o.d, x, y0, z, lado / 2 + 0.5, y1 + 6); }
/** Punto sobre un lado de una planta, con su normal hacia afuera. */
export function borde(ps: P2[], i: number, f: number): { x: number; z: number; n: P2 } { if (f === 1) { const a = borde(ps, i, 0.5).n, b = borde(ps, (i + 1) % ps.length, 0.5).n, l = Math.hypot(a[0] + b[0], a[1] + b[1]), [x, z] = ps[(i + 1) % ps.length]; return { x, z, n: [(a[0] + b[0]) / l, (a[1] + b[1]) / l] }; } /* en la esquina, en diagonal */ const area = ps.reduce((s, p, k) => { const q = ps[(k + 1) % ps.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sg = area > 0 ? 1 : -1, p = ps[i], q = ps[(i + 1) % ps.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); return { x: p[0] + dx * f, z: p[1] + dz * f, n: [(dz / l) * sg, (-dx / l) * sg] }; }
/** Cadena de cornisas alrededor de una planta: [lado, dónde, altura, ancho]. Anota el desvío entre dos hitos de la ruta. */
export function rodeo(o: Obra, ps: P2[], de: number, a: number, pasos: [number, number, number, number?][], antes: P3[] = [], luego: P3[] = []): void { o.d.desvios.push({ de, a, ps: [...antes, ...pasos.map(([i, f, y, w]) => { const b = borde(ps, i, f); return cornisa(o, b.x, y, b.z, b.n, w); }), ...luego].map((p) => v3(...p)) }); }

/** Las salas rectangulares: cada ventana ancha de un costado lleva su balcón partido, y más allá del marco una cornisa con premio. */
export function asomar(o: { d: TramoDato } & Obra): void {
  const d = o.d, v = d.volumenes[0]; if (d.exterior || d.redondo || d.planta || /* las dos ramas van pegadas */ d.id.startsWith('rama')) return; const puertas = [...d.entradas, ...d.salidas].map((q) => q.p); let n = 0;
  for (const h of d.huecos) {
    if ((h.lado !== 'e' && h.lado !== 'o') || h.w < 9) continue; const s = h.lado === 'e' ? 1 : -1, x = s > 0 ? v.max.x : v.min.x; if (puertas.some((p) => Math.abs(p.x - x) < 1 && dist(p, v3(x, h.y, h.c)) < 12)) continue;
    const y = h.y, m = h.w / 2, en = (z: number, alto: number, w = 4): P3 | null => (z - w / 2 < v.min.z + 1 || z + w / 2 > v.max.z - 1 ? null : cornisa(o, x, alto, z, [s, 0], w));
    en(h.c - m + 2.2, y); if (h.w > 9.5) en(h.c + m - 2.2, y); if (h.w > 15) en(h.c, y + 1.1, 3.4);
    const punta = n++ % 2 ? -1 : 1, z = h.c + punta * (m + 4.6), q = en(z, y + 1.5, 3.4) ?? en(h.c - punta * (m + 4.6), y + 1.5, 3.4); if (q && n === 1) o.disco('tiempo', [q[0], q[1] + 1.2, q[2]]);
  }
}
export interface Desvio { /** Hito donde se deja la ruta y hito donde se retoma. */ de: number; a: number; ps: V3[] }
