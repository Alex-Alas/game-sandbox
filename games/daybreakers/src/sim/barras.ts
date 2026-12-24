// Barras colgadas: se agarran al pasar, uno se balancea y las suelta cuando quiere. El balanceo guarda la carrera con la que se llegó.
import type { Mundo } from './colision.ts';
import { mas, punto, resta, v3, type V3 } from './vec.ts';

/** Como se dibuja en un tramo: el centro, hacia dónde va el caño (radianes) y su largo. */
export interface BarraDato { p: V3; yaw: number; largo: number; /** Clavada al muro, del lado de afuera: `p` queda a medio caño y la raíz va hacia −eje. */ fuera?: boolean }
/** De dónde se salta, qué barras se toman (por su orden) y dónde se cae. */
export interface Columpio { de: V3; por: number[]; a: V3 }
export interface Barra { id: number; tramo: number; p: V3; /** Eje del caño. */ u: V3; /** Hacia dónde se balancea. */ n: V3; largo: number; /** Hasta dónde llegan las manos de cada lado. */ s0: number; s1: number; fuera: boolean; /** Cuándo la tocaron, dónde y con cuánta fuerza. */ toca: { t: number; s: number; v: number } }
export const colgarBarra = (id: number, tramo: number, d: BarraDato): Barra => { const u = v3(Math.sin(d.yaw), 0, Math.cos(d.yaw)); return { id, tramo, p: d.p, u, n: v3(u.z, 0, -u.x), largo: d.largo, s0: -d.largo / 2 + (d.fuera ? 0.75 : 0.35), s1: d.largo / 2 - 0.35, fuera: !!d.fuera, toca: { t: -9, s: 0, v: 0 } }; };
/** Punto del caño a `s` metros del centro. */
export const enBarra = (b: Barra, s: number): V3 => mas(b.p, b.u, s);
/** Las manos respecto del caño: a lo largo, de frente y en altura. */
export const respecto = (b: Barra, p: V3): { s: number; f: number; y: number } => { const d = resta(p, b.p); return { s: punto(d, b.u), f: punto(d, b.n), y: d.y }; };
/** Los pies de quien cuelga a `s` del centro con un ángulo `a`. */
export const colgado = (b: Barra, s: number, a: number, brazo: number, mano: number): V3 => { const q = enBarra(b, s); return v3(q.x + b.n.x * Math.sin(a) * brazo, q.y - Math.cos(a) * brazo - (mano - brazo), q.z + b.n.z * Math.sin(a) * brazo); };
/** De qué cuelga: las dos puntas de arriba de sus cadenas, o la raíz en el muro y el pie del puntal. Null si quedaría flotando. */
export function sosten(m: Mundo, b: Barra): { a: V3; b: V3 }[] | null {
  const piedra = (o: V3, d: V3, tope: number): V3 | null => { let p = o, l = tope; for (let i = 0; i < 6 && l > 0; i++) { const h = m.rayo(p, d, l); if (!h) return null; if (h.s.mat !== 'invisible' && !h.s.movil) return h.p; p = mas(h.p, d, 0.7); l -= h.t + 0.7; } return null; };
  if (!b.fuera) { const l: { a: V3; b: V3 }[] = []; for (const s of [-1, 1]) { const a = enBarra(b, s * (b.largo / 2 - 0.12)), t = piedra(a, v3(0, 1, 0), 60); if (!t) return null; l.push({ a, b: t }); } return l; }
  const A = v3(-b.u.x, 0, -b.u.z), raiz = piedra(enBarra(b, -b.largo / 2 + 0.6), A, 1.6), baja = mas(b.p, b.u, -b.largo / 2 + 0.6), pie = piedra(v3(baja.x, baja.y - 1.5, baja.z), A, 1.6); return raiz && pie ? [{ a: raiz, b: enBarra(b, b.largo / 2) }, { a: enBarra(b, b.largo * 0.02), b: pie }] : null;
}
