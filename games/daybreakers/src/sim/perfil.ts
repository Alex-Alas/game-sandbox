// El perímetro de las salas: a cada cascarón cuadrado se le cortan las esquinas en diagonal y se le asoman salientes de tres caras.
// Todo va por dentro y solo donde no estorba: ni la ruta, ni los puestos, ni los peligros, ni las puertas y ventanas se tocan. Es determinista: la misma sala sale siempre igual.
import type { SolidoDato, TramoDato } from './obra.ts';
import { v3, type V3 } from './vec.ts';

type P2 = [number, number];
const azar = (s: string, n: number): number => { let h = 2166136261 ^ n; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const signo = (q: P2[]): number => { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1]; } return s > 0 ? 1 : -1; };
/** ¿Está el punto a más de `r` del polígono convexo de giro `area`? Adentro nunca. Se pregunta cientos de miles de veces al armar un palacio: sin listas ni raíces. */
const afuera = (px: number, pz: number, q: P2[], area: number, r: number, igual: boolean): boolean => { let d = 1e18, dentro = true; for (let i = 0, n = q.length; i < n; i++) { const a = q[i], b = q[i + 1 === n ? 0 : i + 1], x = b[0] - a[0], z = b[1] - a[1], u = px - a[0], w = pz - a[1], t = Math.min(1, Math.max(0, (u * x + w * z) / (x * x + z * z))), e = u - x * t, f = w - z * t; d = Math.min(d, e * e + f * f); if ((x * w - z * u) * area < 0) dentro = false; } return !dentro && (igual ? d >= r * r : d > r * r); };

export function perfilar(d: TramoDato): void {
  if (d.exterior || d.redondo || d.planta || !d.huecos.length) return; const v = d.volumenes[0], X0 = v.min.x + 1, X1 = v.max.x - 1, Z0 = v.min.z + 1, Z1 = v.max.z - 1, W = X1 - X0, L = Z1 - Z0, y0 = v.min.y, y1 = v.max.y, menor = Math.min(W, L); if (menor < 15) return;
  const libres: { p: P2; r: number }[] = [], pon = (p: V3, r: number): void => { libres.push({ p: [p.x, p.z], r }); };
  for (const r of d.rutas) for (let i = 1; i < r.length; i++) { const a = r[i - 1].p, b = r[i].p, n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z))); for (let k = 0; k <= n; k++) pon(v3(a.x + ((b.x - a.x) * k) / n, 0, a.z + ((b.z - a.z) * k) / n), 2.4); }
  for (const p of d.puestos) pon(p.p, 1.9); for (const p of d.discos) pon(p.p, 1.4); for (const p of d.anclas) pon(p, 1.4); for (const r of d.rieles) for (const p of r.ps) pon(p, 1.9); for (const a of d.adornos) pon(a.p, Math.max(1, a.e.x / 2, a.e.z / 2)); for (const c of [...d.entradas, ...d.salidas]) pon(c.p, 7);
  if (d.id === 'horqueta') for (const s of [-1, 1]) pon(v3(s * 32.6, 0, 7.5), 7); // ahí van las puertas selladas
  const cajas: [number, number, number, number][] = []; for (const p of d.peligros) { if (p.t === 'agua' || p.t === 'fundido' || p.t === 'vacio') continue; if ('caja' in p) cajas.push([p.caja.min.x, p.caja.min.z, p.caja.max.x, p.caja.max.z]); else { const x = 'h' in p ? p.h.x : p.t === 'vapor' || p.t === 'tambor' ? p.r : p.largo, z = 'h' in p ? p.h.z : x; cajas.push([p.c.x - x, p.c.z - z, p.c.x + x, p.c.z + z]); } }
  const casi = (s: SolidoDato, a: number, b: number): boolean => Math.abs(a - b) < 0.6 && s.mat === 'muro';
  for (const s of d.solidos) { if (s.mat === 'invisible' || casi(s, s.c.x - s.h.x, v.min.x) || casi(s, s.c.x + s.h.x, v.max.x) || casi(s, s.c.z - s.h.z, v.min.z) || casi(s, s.c.z + s.h.z, v.max.z)) continue; if (s.h.x > W * 0.3 && s.h.z > L * 0.3) continue; const ex = (k: 'x' | 'z'): number => (s.casco ? s.h[k] : Math.abs(s.ejes[0][k]) * s.h.x + Math.abs(s.ejes[1][k]) * s.h.y + Math.abs(s.ejes[2][k]) * s.h.z), hx = ex('x'), hz = ex('z'), m = s.mat === 'correr' ? 1 : 0.55; cajas.push([s.c.x - hx * m, s.c.z - hz * m, s.c.x + hx * m, s.c.z + hz * m]); }
  /** ¿El hueco del muro queda dentro del pedazo que se va a tapar? */
  const tapaHueco = (lado: 'n' | 's' | 'e' | 'o', a: number, b: number): boolean => d.huecos.some((h) => h.lado === lado && h.c + h.w / 2 + 0.7 > Math.min(a, b) && h.c - h.w / 2 - 0.7 < Math.max(a, b));
  const cabe = (q: P2[]): boolean => { const g = signo(q); return libres.every((o) => afuera(o.p[0], o.p[1], q, g, o.r, false)) && cajas.every(([a, b, c, e]) => { const nx = Math.max(1, Math.ceil(c - a)), nz = Math.max(1, Math.ceil(e - b)); for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) if (!afuera(a + ((c - a) * i) / nx, b + ((e - b) * k) / nz, q, g, 0.3, true)) return false; return true; }); };
  /** Un paño de muro entre dos puntos de la planta, con la cara hacia `n`. */
  const pano = (a: P2, b: P2, n: P2): void => { const x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z), f = v3(n[0], 0, n[1]), s = v3(f.z, 0, -f.x); d.solidos.push({ c: v3((a[0] + b[0]) / 2 - f.x * 0.5, (y0 + y1) / 2, (a[1] + b[1]) / 2 - f.z * 0.5), ejes: [s, v3(0, 1, 0), f], h: v3(l / 2 + 0.4, (y1 - y0) / 2, 0.5), mat: 'muro' }); };
  let n = 0; const tapado: Record<string, P2[]> = { n: [], s: [], e: [], o: [] };
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as P2[]) {
    const x = sx < 0 ? X0 : X1, z = sz < 0 ? Z0 : Z1, r = azar(d.id, ++n), gorda = 0.55 + 0.45 * r, alarga = 0.72 + 0.56 * azar(d.id, n + 40);
    for (let k = 1; k > 0.2; k -= 0.09) { const a = Math.min(W * 0.36, menor * 0.36 * gorda * k * alarga), b = Math.min(L * 0.36, (menor * 0.36 * gorda * k) / alarga); if (a < 2.6 || b < 2.6) break; const A: P2 = [x - sx * a, z], B: P2 = [x, z - sz * b];
      if (tapaHueco(sz < 0 ? 's' : 'n', x, A[0]) || tapaHueco(sx < 0 ? 'o' : 'e', z, B[1]) || !cabe([[x, z], A, B])) continue; const l = Math.hypot(a, b); pano(A, B, [(-sx * b) / l, (-sz * a) / l]); tapado[sz < 0 ? 's' : 'n'].push([Math.min(x, A[0]), Math.max(x, A[0])]); tapado[sx < 0 ? 'o' : 'e'].push([Math.min(z, B[1]), Math.max(z, B[1])]); break; }
  }
  // salientes: tres paños que se asoman a la sala, en los tramos largos que quedaron lisos
  for (const lado of ['o', 'e', 's', 'n'] as const) {
    const enX = lado === 'n' || lado === 's', m = lado === 'n' ? Z1 : lado === 's' ? Z0 : lado === 'e' ? X1 : X0, h = lado === 'n' || lado === 'e' ? -1 : 1, a0 = enX ? X0 : Z0, a1 = enX ? X1 : Z1, P = (u: number, f: number): P2 => (enX ? [u, m + h * f] : [m + h * f, u]);
    for (let u = a0 + 5 + 6 * azar(d.id + lado, 1); u < a1 - 5; ) { let puso = 0;
      for (const [w, f] of [[11, 3.2], [8.4, 2.6], [6.4, 1.9], [6, 1.3]]) { const g = f * (0.8 + 0.4 * azar(d.id + lado, Math.round(u * 7))), p = u - w / 2, q = u + w / 2, b = Math.min(w * 0.26, 2.4); if (p < a0 + 1 || q > a1 - 1 || w > (a1 - a0) * 0.4 || tapado[lado].some(([s, t]) => q > s - 1 && p < t + 1) || tapaHueco(lado, p, q) || !cabe([P(p, 0), P(p + b, g), P(q - b, g), P(q, 0)])) continue;
        const l = Math.hypot(b, g), dir = (du: number, df: number): P2 => (enX ? [du, h * df] : [h * df, du]); pano(P(p, 0), P(p + b, g), dir(-g / l, b / l)); pano(P(p + b, g), P(q - b, g), dir(0, 1)); pano(P(q - b, g), P(q, 0), dir(g / l, b / l)); puso = w; break; }
      u += puso ? puso + 7 + 7 * azar(d.id + lado, Math.round(u * 3)) : 2.5; }
  }
}
