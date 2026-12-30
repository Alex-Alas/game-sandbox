// Lo que cada mundo pone en los huecos del camino (`retos.ts`): en uno se rebota, en otro se quiebra el piso, en otro hay que esperar el péndulo.
import type { Peligro } from './castillo.ts';
import type { Mundo } from './colision.ts';
import type { LienzoId } from './lienzos.ts';
import type { Reto } from './obra.ts';
import { mas, resta, v3, type V3 } from './vec.ts';

const X = v3(1), Y = v3(0, 1), Z = v3(0, 0, 1), G = 22;
/** `r` viene en coordenadas del castillo. Devuelve los peligros del hueco y suma sus sólidos al mundo. */
export function rellenar(m: Mundo, tramo: number, r: Reto, id: LienzoId): Peligro[] {
  const d = resta(r.b, r.a), g = Math.hypot(d.x, d.z) || 1, u = v3(d.x / g, 0, d.z / g), lado = v3(u.z, 0, -u.x), medio = mas(r.a, d, 0.5), sube = d.y, piso = m.rayo(v3(medio.x, Math.min(r.a.y, r.b.y) - 0.1, medio.z), v3(0, -1, 0), 14), hondo = piso && piso.n.y > 0.99 && piso.s.mat === 'piso' ? r.a.y - piso.p.y : 0, base = piso ? piso.p.y : 0, w = r.w;
  const caja = (c: V3, a: number, b: number, y0: number, y1: number): { min: V3; max: V3 } => { const hx = Math.abs(lado.x) * a + Math.abs(u.x) * b, hz = Math.abs(lado.z) * a + Math.abs(u.z) * b; return { min: v3(c.x - hx, y0, c.z - hz), max: v3(c.x + hx, y1, c.z + hz) }; };
  const loseta = (): Peligro[] => { if (sube < 1.15 || g < 2.4) return []; const c = v3(medio.x, r.a.y + sube * 0.5 - 0.25, medio.z), h = v3(0.85, 0.25, 0.85); return [{ t: 'fragil', tramo, c, h, pisada: 0, rota: 0, solido: m.agregar({ c: { ...c }, ejes: [X, Y, Z], h, mat: 'fragil', tramo }) }]; };
  switch (id) {
    case 'medianoche': case 'damero': return loseta();
    case 'cuento': { if (hondo < 1.4) return []; const R = Math.min(1.7, g * 0.42), c = v3(medio.x, base + 0.7, medio.z), al = Math.max(3, r.b.y - base + 1.6); m.agregar({ c: v3(c.x, base + 0.32, c.z), ejes: [X, Y, Z], h: v3(R, 0.32, R), mat: 'invisible', tramo }); return [{ t: 'tambor', tramo, c, r: R, vel: Math.sqrt(2 * G * al), toca: 9, forma: 'hongo', tam: v3(R / 0.86, 0.7 / 1.02, R / 0.86), yaw: 0 }]; }
    case 'crepusculo': return [{ t: 'viento', tramo, caja: caja(medio, w * 0.4, g * 0.34, (hondo ? base : r.a.y - 6) + 0.2, r.b.y + 1.4), dir: Y, vel: 12 }];
    case 'sol': { const s = r.baja ? -1 : 1, p = r.baja ? r.b : r.a; return [{ t: 'viento', tramo, caja: caja(mas(p, u, -1.6 * s), w * 0.36, 1.6, p.y - 1.6, p.y + 1.8), dir: v3(u.x * s, 0, u.z * s), vel: 17 }]; }
    case 'tinta': case 'roja': return hondo > 1.2 ? [{ t: 'fundido', tramo, caja: caja(medio, w / 2, g * 0.42, base - 0.6, base + 0.14) }] : [];
    case 'verde': return hondo > 1.2 ? [{ t: 'vapor', tramo, c: v3(medio.x, base + 0.05, medio.z), r: Math.min(1.5, g * 0.38), alto: r.b.y - base + 1.2, periodo: 2.6, fase: (tramo * 0.37 + r.a.z * 0.11) % 1, vel: 15, on: false, avisa: 0 }] : [];
    case 'ps1': { const L = 4.2, c = v3(medio.x, r.b.y + 1 + L, medio.z); if (m.rayo(medio, Y, L + sube + 2)) return []; return [{ t: 'cuchilla', tramo, c, u: lado, w: v3(0, -1, 0), largo: L, vel: 2, fase: r.a.x, vaiven: 1.05, punta: v3() }]; }
    case 'maqueta': case 'taller': if (sube < 1.15 || g < 2.4) return []; m.agregar({ c: v3(medio.x + lado.x * w * 0.2, r.a.y + sube * 0.5 - 0.6, medio.z + lado.z * w * 0.2), ejes: [lado, Y, u], h: v3(0.75, 0.6, 0.65), mat: 'pieza', tramo }); return [];
    default: return [];
  }
}
