// Los retos: ninguna subida viene entera. Donde el camino trepaba por una rampa queda un hueco que pide salto, y qué hay en ese hueco lo decide el mundo de la sala.
// La prueba de que alcanza está en `andar.ts`: si se puede salir caminando, la sala está mal.
import type { Reto, SolidoDato, TramoDato } from './obra.ts';
import { PASOS } from './trapecios.ts';
import { mas, resta, v3, type V3 } from './vec.ts';

/** Lo que se salva de un salto doble con margen, a lo largo y a lo alto. */
const SALTO = { largo: 4.4, alto: 2.3 };
/** Cuánto sube un camino enroscado antes de que le falte un pedazo. */
const CADA = 4.6;
/** Tramo de un camino en curva: una cuña de ocho puntas con el techo en pendiente. Da su borde de abajo y el de arriba. */
function cuna(s: SolidoDato): Reto | null {
  if (!s.casco || s.casco.length !== 8 || (s.mat !== 'piso' && s.mat !== 'pieza')) return null; const v = [...s.casco].sort((p, q) => q.y - p.y), alto = v[0].y - v[7].y, col = s.casco.filter((p) => s.casco!.some((q) => q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 0.01 && q.y < p.y)).sort((p, q) => p.y - q.y);
  if (col.length !== 4) return null; const [p, q, r, t] = col, sube = (r.y + t.y - p.y - q.y) / 2, W = Math.hypot(q.x - p.x, q.z - p.z), a = mas(p, resta(q, p), 0.5), b = mas(r, resta(t, r), 0.5), L = Math.hypot(b.x - a.x, b.z - a.z);
  return sube > 0.4 && sube < 2.2 && q.y - p.y < 0.05 && t.y - r.y < 0.05 && W > 2.4 && L > 1.8 && L < 7 && alto < sube + 2.2 ? { a, b, w: W } : null;
}
/** Parte en dos cada rampa que se pisa. */
export function quebrar(d: TramoDato): void {
  const quedan: SolidoDato[] = [], retos: Reto[] = []; let subio = 0;
  for (const s of d.solidos) {
    const c = d.id === 'torreon' || (PASOS[d.id] ?? []).some(([de, , a]) => [de, a].some((p) => Math.hypot(p[0] - s.c.x, p[2] - s.c.z) < 5 && Math.abs(p[1] - s.c.y) < 3)) ? null : cuna(s); /* ni donde se salta a una barra; */ /* el torreón ya venía roto */ if (c) { subio += c.b.y - c.a.y; if (subio > CADA) { subio = 0; retos.push(c); continue; } }
    const [x, y, z] = s.ejes, F = s.h.z * 2, R = Math.abs(z.y) * F, H = Math.hypot(z.x, z.z) * F; if (!(s.mat === 'piso' || ((s.mat === 'pieza' || s.mat === 'viga' || s.mat === 'invisible') && R > 3 && s.h.x > 0.9)) || s.casco || s.entera || (d.id === 'horqueta' && s.c.y > 10) || /* al tronco ya se sube trepando */ y.y > 0.995 || y.y < 0.69 || Math.abs(x.y) > 0.01 || R < 0.9 || H < 2.2) { quedan.push(s); continue; }
    const k = z.y > 0 ? 1 : -1, en = (q: number): V3 => mas(s.c, z, (q - 0.5) * F * k), g = Math.min(SALTO.largo, Math.max(2.6, H * 0.36), (SALTO.alto * H) / R) / H; let a: number, b: number;
    if (H < 7) { a = Math.max(0.12, 1 - (SALTO.alto * 0.95) / R); b = 1; } else { b = Math.min(0.86, 0.56 + g / 2); a = b - g; }
    if (H > 18) { // las largas se parten dos veces
      const w = s.h.x * 2, cara = (q: number): V3 => mas(en(q), y, s.h.y); for (const [p, q] of [[0, 0.3 - g / 2], [0.3 + g / 2, 0.72 - g / 2], [0.72 + g / 2, 1]]) quedan.push({ ...s, c: en((p + q) / 2), h: v3(s.h.x, s.h.y, s.h.z * (q - p)), roto: true }); for (const q of [0.3, 0.72]) retos.push({ a: cara(q - g / 2), b: cara(q + g / 2), w }); continue;
    }
    const trozo = (p: number, q: number): void => { if (q - p > 0.02) quedan.push({ ...s, c: en((p + q) / 2), h: v3(s.h.x, s.h.y, (s.h.z * (q - p))), roto: true }); }; trozo(0, a); trozo(b, 1);
    retos.push({ a: mas(en(a), y, s.h.y), b: mas(en(b), y, s.h.y), w: s.h.x * 2 });
  }
  d.solidos = quedan; d.retos = [...(d.retos ?? []), ...retos];
}
/** Escaleras de peldaños sueltos: qué peldaños se cayeron. Una franja: x, de z a z, de y a y. */
const CAIDOS: Record<string, [number, number, number, number, number][]> = {
  guillotina: [[-3.2, 11.6, 14.4, 2, 3.7], [-3.9, 45.2, 48, 8.4, 10.6], [-0.7, 60.6, 63.4, 12.4, 13.8]], bodega: [[16.4, 43, 46.4, 3.6, 5.9], [15.4, 56, 58.4, 9, 10.7]], cripta: [[1.1, 47, 51.9, 1.1, 2.45]],
  costillar: [[0.7, 16, 19.4, 6.8, 8.8], [0.7, 56, 59.4, 10.4, 11.9]],
};
/** El camino no puede tener un hito en el aire: los que caían en un hueco pasan al borde al que se salta. */
export function correrHitos(d: TramoDato): void {
  for (const r of d.retos ?? []) { const u = rumbo(r), m = mas(r.a, resta(r.b, r.a), 0.5); let cerca = 9; for (const ruta of d.rutas) for (let i = 1; i < ruta.length; i++) { const a = ruta[i - 1].p, s = resta(ruta[i].p, a), k = Math.max(0, Math.min(1, ((m.x - a.x) * s.x + (m.z - a.z) * s.z) / Math.max(0.01, s.x * s.x + s.z * s.z))), l = Math.hypot(m.x - a.x - s.x * k, m.z - a.z - s.z * k) + Math.abs(m.y - a.y - s.y * k); if (l < cerca) { cerca = l; r.baja = s.x * u.x + s.z * u.z < 0; } } }
  for (const r of d.retos ?? []) { const u = rumbo(r), L = Math.hypot(r.b.x - r.a.x, r.b.z - r.a.z), p0 = (r.b.y - r.a.y) / (L || 1); for (const ruta of d.rutas) ruta.forEach((h, i) => { const q = resta(h.p, r.a), t = q.x * u.x + q.z * u.z, l = Math.abs(q.x * u.z - q.z * u.x); if (t < -0.5 || t > L + 0.7 || l > r.w / 2 + 0.6 || h.p.y < r.a.y - 1.2 || h.p.y > r.b.y + 1.2) return; const s = ruta[i + 1]?.p ?? h.p, baja = s.y < h.p.y - 0.4 || (i > 0 && ruta[i - 1].p.y > h.p.y + 0.4), e = baja ? mas(r.a, u, -1) : mas(r.b, u, 1); h.p = v3(h.p.x - u.x * (t - (baja ? -1 : L + 1)), e.y + (baja ? -p0 : p0) + 0.05, h.p.z - u.z * (t - (baja ? -1 : L + 1))); }); }
  // en las subidas largas, un hito más de cada lado del hueco: así el que se cae sabe a dónde volver
  for (const r of d.retos ?? []) { const u = rumbo(r), L = Math.hypot(r.b.x - r.a.x, r.b.z - r.a.z); for (const ruta of d.rutas) for (let i = 0; i + 1 < ruta.length; i++) {
    const p = ruta[i].p, q = ruta[i + 1].p, t = (x: V3): number => (x.x - r.a.x) * u.x + (x.z - r.a.z) * u.z, l = (x: V3): number => Math.abs((x.x - r.a.x) * u.z - (x.z - r.a.z) * u.x); if (t(p) > -1 || t(q) < L + 2 || Math.max(l(p), l(q)) > r.w / 2 + 0.6 || p.y > r.a.y + 1 || q.y < r.b.y - 0.5 || t(q) - t(p) < 12) continue;
    const en = (k: number, y: number): V3 => v3(p.x + u.x * (k - t(p)), y, p.z + u.z * (k - t(p))), m = (r.b.y - r.a.y) / L; ruta.splice(i + 1, 0, { p: en(-1.4, r.a.y - 1.4 * m + 0.05) }, { p: en(L + 1, r.b.y + m + 0.05) });
    if (ruta === d.rutas[0]) for (const z of d.rieles) { if (z.de !== undefined && z.de > i) z.de += 2; if (z.a !== undefined && z.a > i) z.a += 2; } if (ruta === d.rutas[0]) for (const z of d.desvios) { if (z.de > i) z.de += 2; if (z.a > i) z.a += 2; } break;
  } }
}
export function descalzar(d: TramoDato): void {
  for (const [x, z0, z1, y0, y1] of CAIDOS[d.id] ?? []) { let w = 0; d.solidos = d.solidos.filter((s) => { const t = s.c.y + s.h.y, cae = s.c.z > z0 && s.c.z < z1 && Math.abs(s.c.x - x) < s.h.x + 0.3 && t > y0 - 0.1 && t < y1 + 0.1 && s.h.z < 2.6; if (cae) w = Math.max(w, s.h.x * 2); return !cae; }); const sube = d.id === 'costillar' && z0 > 40 ? -1 : 1; if (w) (d.retos ??= []).push(sube > 0 ? { a: v3(x, y0, z0), b: v3(x, y1, z1), w } : { a: v3(x, y0, z1), b: v3(x, y1, z0), w }); }
  if (d.id === 'establo') d.solidos = d.solidos.filter((s) => !(s.mat === 'viga' && s.casco && Math.abs(s.c.x - 7.4) < 0.2 && Math.abs(s.c.z - 57.8) < 1)); // el larguero de la escalera rota
}
/** Hacia dónde se cruza un reto, en planta. */
export const rumbo = (r: Reto): V3 => { const u = resta(r.b, r.a), l = Math.hypot(u.x, u.z) || 1; return v3(u.x / l, 0, u.z / l); };
