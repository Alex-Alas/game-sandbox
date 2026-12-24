// Las rutas de afuera: se sale por una ventana, se sigue por cornisas colgadas del muro y se vuelve a entrar más adelante. Debajo no hay nada.
import type { ClaseRiel } from './rieles.ts';
import { type Obra, type TramoDato } from './obra.ts';
import { dist, v3, type V3 } from './vec.ts';

type P2 = [number, number]; type P3 = [number, number, number];
/** Lo que se puede pisar afuera sin que cuente como estar perdido. Si ya cae dentro de la sala, no hace falta. */
const marco = (d: TramoDato, x: number, y: number, z: number, r: number, y1 = y + 5.5): void => { const v = d.volumenes[0]; if (x > v.min.x && x < v.max.x && z > v.min.z && z < v.max.z) return; d.volumenes.push({ min: v3(x - r, y - 1.4, z - r), max: v3(x + r, y1, z + r) }); };
/** Apagado, las salas se arman sin nada por fuera: para cuando el lugar de al lado ya está ocupado. */
let cuelga = true; export const colgar = (si: boolean): void => { cuelga = si; };
/** Saca lo que quedó flotando afuera de una sala armada sin exterior. */
export function limpiar(d: TramoDato): void { d.encerrada = true; const cabe = (p: V3): boolean => d.volumenes.some((v) => p.x > v.min.x && p.x < v.max.x && p.y > v.min.y && p.y < v.max.y && p.z > v.min.z && p.z < v.max.z); d.desvios = []; d.discos = d.discos.filter((q) => cabe(q.p) && q.t !== 'carta'); d.anclas = d.anclas.filter(cabe); d.rieles = d.rieles.filter((r) => !r.fuera); const quedan = d.barras.filter((b) => !b.fuera); d.columpios = d.columpios.filter((q) => q.por.every((i) => !d.barras[i].fuera)).map((q) => ({ ...q, por: q.por.map((i) => quedan.indexOf(d.barras[i])) })); d.barras = quedan; }
/** Cornisa con su ménsula. `n` apunta hacia afuera y (x,z) es donde toca el muro. */
export function cornisa(o: Obra, x: number, y: number, z: number, n: P2, ancho = 3.6, vuelo = 3.4): P3 {
  const yaw = Math.atan2(n[0], n[1]), en = (k: number): P2 => [x + n[0] * k, z + n[1] * k], [a, b] = en(vuelo / 2 - 0.1), [c, e] = en(vuelo * 0.28); if (!cuelga) return [a, y, b];
  o.girada(a, y - 0.3, b, ancho, 0.6, vuelo + 0.2, yaw, 0, 'piso').girada(c, y - 1.05, e, ancho * 0.5, 0.9, vuelo * 0.56, yaw); marco(o.d, a, y, b, Math.max(ancho, vuelo) * 0.62); return [a, y, b];
}
/** Corriente que sube por fuera del muro. */
export function tiro(o: Obra, x: number, z: number, y0: number, y1: number, lado = 4.4, vel = 14): void { if (!cuelga) return; o.viento(x, y0, z, lado, y1, lado, vel); marco(o.d, x, y0, z, lado / 2 + 0.5, y1 + 6); }
/** Punto sobre un lado de una planta, con su normal hacia afuera. */
export function borde(ps: P2[], i: number, f: number): { x: number; z: number; n: P2 } { if (f === 1) { const a = borde(ps, i, 0.5).n, b = borde(ps, (i + 1) % ps.length, 0.5).n, l = Math.hypot(a[0] + b[0], a[1] + b[1]), [x, z] = ps[(i + 1) % ps.length]; return { x, z, n: [(a[0] + b[0]) / l, (a[1] + b[1]) / l] }; } /* en la esquina, en diagonal */ const area = ps.reduce((s, p, k) => { const q = ps[(k + 1) % ps.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sg = area > 0 ? 1 : -1, p = ps[i], q = ps[(i + 1) % ps.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); return { x: p[0] + dx * f, z: p[1] + dz * f, n: [(dz / l) * sg, (-dx / l) * sg] }; }
/** Tambor colgado de un brazo, abajo del camino: ataja al que falla y lo devuelve. */
export function red(o: Obra, x: number, y: number, z: number, n: P2, sale = 5.4, vel = 19): P3 {
  const a = x + n[0] * sale, b = z + n[1] * sale; if (!cuelga) return [a, y, b]; o.tambor(a, y, b, 2.3, vel); for (const k of [-1, 1]) { const p: P2 = [x - n[1] * k * 3, z + n[0] * k * 3], q: P2 = [a - n[1] * k * 1.7, b + n[0] * k * 1.7]; o.girada((p[0] + q[0]) / 2, y - 1.1, (p[1] + q[1]) / 2, 0.45, 0.5, Math.hypot(q[0] - p[0], q[1] - p[1]), Math.atan2(q[0] - p[0], q[1] - p[1]), 0, 'viga'); } marco(o.d, a, y, b, 3, y + 10); return [a, y, b];
}
/** Riel por fuera del muro. */
export function via(o: Obra, k: ClaseRiel, ps: P3[]): void { if (!cuelga) return; o.riel(k, ps); o.d.rieles[o.d.rieles.length - 1].fuera = true; for (const [x, y, z] of ps) marco(o.d, x, y, z, 2); }
/** Caño clavado en el muro, hacia afuera: uno se balancea a lo largo de la pared. */
export function percha(o: Obra, x: number, y: number, z: number, n: P2, largo = 3.4): P3 { const a = x + n[0] * (largo / 2 - 0.1), b = z + n[1] * (largo / 2 - 0.1); if (!cuelga) return [a, y - 2.1, b]; o.d.barras.push({ p: v3(a, y, b), yaw: Math.atan2(n[0], n[1]), largo, fuera: true }); marco(o.d, a, y - 2.4, b, 3, y + 5); return [a, y - 2.1, b]; }
/** Pared azul sobre un lado de una planta. */
export function azul(o: Obra, ps: P2[], i: number, y: number, k = 0.7, alto = 4): void { if (!cuelga) return; const b = borde(ps, i, 0.5), q = ps[(i + 1) % ps.length], l = Math.hypot(q[0] - ps[i][0], q[1] - ps[i][1]) * k; o.girada(b.x + b.n[0] * 0.2, y + alto / 2, b.z + b.n[1] * 0.2, l, alto, 0.5, Math.atan2(b.n[0], b.n[1]), 0, 'correr'); }
/** Tambor bajo un punto de la planta, con su premio en el aire: solo se alcanza rebotando. */
export function rebote(o: Obra, ps: P2[], i: number, f: number, y: number, premio?: 'carta' | 'tiempo' | 'vida'): void { const b = borde(ps, i, f), [x, , z] = red(o, b.x, y, b.z, b.n); if (premio) o.disco(premio, [x, y + 6.6, z]); }
/** Cadena de cornisas alrededor de una planta: [lado, dónde, altura, ancho]. Anota el desvío entre dos hitos de la ruta. */
export function rodeo(o: Obra, ps: P2[], de: number, a: number, pasos: [number, number, number, number?][], antes: P3[] = [], luego: P3[] = []): void { o.d.desvios.push({ de, a, ps: [...antes, ...pasos.map(([i, f, y, w]) => { const b = borde(ps, i, f); return cornisa(o, b.x, y, b.z, b.n, w); }), ...luego].map((p) => v3(...p)) }); }

/** Las salas rectangulares: cada ventana ancha de un costado lleva su balcón partido, y más allá del marco una cornisa con premio. */
export function asomar(o: { d: TramoDato } & Obra): void {
  const d = o.d, v = d.volumenes[0]; if (!cuelga || d.exterior || d.redondo || d.planta || /* las dos ramas van pegadas */ d.id.startsWith('rama')) return; const puertas = [...d.entradas, ...d.salidas].map((q) => q.p); let n = 0;
  for (const h of d.huecos) {
    if ((h.lado !== 'e' && h.lado !== 'o') || h.w < 9) continue; const s = h.lado === 'e' ? 1 : -1, x = s > 0 ? v.max.x : v.min.x; if (puertas.some((p) => Math.abs(p.x - x) < 1 && dist(p, v3(x, h.y, h.c)) < 12)) continue;
    const y = h.y, m = h.w / 2, en = (z: number, alto: number, w = 4): P3 | null => (z - w / 2 < v.min.z + 1 || z + w / 2 > v.max.z - 1 ? null : cornisa(o, x, alto, z, [s, 0], w)), sube = v.max.z - 1 - h.c - m, baja = h.c - m - v.min.z - 1, dir = sube >= baja ? 1 : -1, resto = Math.max(sube, baja), t = (k: number): number => h.c + dir * (m + k), primera = !n++;
    en(h.c - m + 2.2, y); if (h.w > 9.5) en(h.c + m - 2.2, y); if (h.w > 15) en(h.c, y + 1.1, 3.4);
    if (resto > 15.5) { // pared azul más allá del marco, una cornisa sola al final y un riel que trae de vuelta
      o.caja(x + s * 0.2, y + 0.2, t(5.2), 0.5, 4.6, 8.8, 'correr'); en(t(13), y + 1.4, 4.4); via(o, 'canaleta', [[x + s * 2.4, y + 2.6, t(12)], [x + s * 6, y + 4.4, t(6)], [x + s * 6.4, y + 4.4, t(-m * 0.6)], [x + s * 4.4, y + 1.6, t(2.6 - 2 * m)]]); for (const k of [2, 6, 10]) marco(d, x + s * 3, y, t(k), 3, y + 7); if (primera) o.disco('carta', [x + s * 1.8, y + 2.6, t(13.6)]);
    } else if (resto > 7) { en(t(4.6), y + 1.5, 3.4); if (primera) o.disco('tiempo', [x + s * 1.8, y + 2.7, t(4.6)]); }
    { // del otro lado, perchas: uno se cuelga, se balancea a lo largo del muro y llega a la cornisa del fondo
      const otro = Math.min(sube, baja), r = (k: number): number => h.c - dir * (m + k); if (otro > 9.4 && y + 9 < v.max.y && !d.huecos.some((q) => q !== h && q.lado === h.lado && Math.min(Math.abs(q.c - r(0)), Math.abs(q.c - r(17)), Math.abs(q.c - r(8.5))) < q.w / 2 + 4)) { const n0 = d.barras.length, dos = otro > 17.4, fin = dos ? 15.2 : 7.6, z = en(r(fin), y + 1.2, 3.6); if (z) { percha(o, x, y + 3.3, r(3.6), [s, 0]); if (dos) percha(o, x, y + 3.9, r(10.4), [s, 0]); d.columpios.push({ de: v3(x + s * 1.8, y, r(-1.5)), por: dos ? [n0, n0 + 1] : [n0], a: v3(...z) }); o.disco(primera ? 'vida' : 'tiempo', [x + s * 1.8, y + 2.4, r(fin)]); } } }
    if (primera) { const [a, , b] = red(o, x, y - 6, h.c, [s, 0]); if (resto <= 15.5) o.disco('carta', [a, y + 1.6, b]); }
  }
}
export interface Desvio { /** Hito donde se deja la ruta y hito donde se retoma. */ de: number; a: number; ps: V3[] }
