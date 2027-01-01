// Dónde se para la cámara en cada fase de un definitivo, qué mira y con qué lente. Puro: no sabe de Three, así las pruebas revisan que nunca quede adentro de una pared ni pierda a quien actúa.
import type { Cine } from '../sim/cine.ts';
import { Pendulo } from '../sim/clases.ts';
import type { Partida } from '../sim/partida.ts';
import { copia, dist, lim, mas, mezcla, por, resta, suma, unidad, v3, type V3 } from '../sim/vec.ts';

export interface Plano { /** Dónde está y qué mira. */ p: V3; m: V3; /** Ángulo vertical, en grados, e inclinación. */ fov: number; roll: number }
/** Lo que pide una fase: blanco, rumbo y altura desde los que se lo mira, distancia y lente. `corte`: salta ahí en vez de viajar; cambia de número en cada corte. */
interface Pide { m: V3; az: number; el: number; d: number; fov: number; corte: string; /** Qué tan rápido lo sigue. */ va?: number; roll?: number; /** Lugar exacto, sin girar alrededor. */ en?: V3; /** Hasta dónde se va a alejar en la misma toma: el lugar se elige pensando en eso. */ hasta?: { el: number; d: number; az?: number } }
const suave = (x: number): number => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }, entre = (a: number, b: number, k: number): number => a + (b - a) * k, PI = Math.PI;
const desde = (az: number, el: number): V3 => v3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
/** Lo que se deja libre contra la piedra. */ const AIRE = 0.28;

/** Si un cuerpo de radio `r` en `e` se mete entre la cámara y lo que se filma. Quien está justo en el blanco no estorba: es parte de la toma. */
export function estorba(cam: V3, blanco: V3, e: V3, r: number): boolean { const u = resta(blanco, cam), l2 = u.x * u.x + u.y * u.y + u.z * u.z, w = resta(e, cam), t = lim((w.x * u.x + w.y * u.y + w.z * u.z) / Math.max(l2, 1e-6), 0, 1), L = Math.sqrt(l2); return (1 - t) * L > 0.5 && dist(e, mas(cam, u, t)) < r + 0.9 * Math.min(1, L / 3); }

export class Planos {
  private corte = ''; private giro = 0; private lado = 1; private q: Plano = { p: v3(), m: v3(), fov: 60, roll: 0 };
  /** Hasta dónde se puede alejar desde `m` hacia `u` sin atravesar nada. */
  private hueco(g: Partida, m: V3, u: V3, d: number): number { const h = g.mundo.rayo(m, u, d + AIRE, 0.12); return h ? Math.max(0.35, h.t - AIRE) : d; }
  /** El rumbo más cercano al pedido en el que entra la cámara. */
  private abre(g: Partida, m: V3, q: Pide): number { let mejor = 0, l = -1; const { el, d, az = q.az } = q.hasta ?? q; for (const a of [0, 0.35, -0.35, 0.7, -0.7, 1.15, -1.15, 1.7, -1.7]) { const h = Math.min(this.hueco(g, m, desde(az + a, el), d), this.hueco(g, m, desde((az + q.az) / 2 + a, el), d), (this.hueco(g, m, desde(q.az + a, q.el), q.d) * d) / q.d); if (h > d * 0.85) return a; if (h > l + 0.4) { l = h; mejor = a; } } return mejor; }
  private pide(g: Partida, c: Cine, o: V3): Pide {
    const u = lim(c.t / c.T, 0, 1), Y = Math.atan2(c.dir.x, c.dir.z), A = (y: number, k = 0): V3 => v3(o.x + c.dir.x * k, o.y + y + c.dir.y * k, o.z + c.dir.z * k), grande = Math.min(6, Math.max(0, ...c.ens.map((e) => (e.vida > 0 ? e.radio - 0.8 : 0)))), vivos = c.ens, medio = vivos.length ? por(vivos.reduce((s, e) => suma(s, e.centro), v3()), 1 / vivos.length) : A(1, 6);
    /** Todo lo que pasa en el golpe se ve desde el mismo lugar. */ const k = `${c.c}-${c.f}`;
    switch (c.c) {
      case 'cazador':
        if (c.f === 'prepara') return u < 0.6 ? { m: A(1.15), az: Y + 0.75 - 0.3 * u, el: -0.06, d: 2.9 - 0.8 * u, fov: 44, corte: `${k}1` } : { m: A(1.2, 3), az: Y + PI - 0.42, el: 0.14, d: 7.4 - 1.6 * u, fov: 60, corte: `${k}2` };
        if (c.f === 'corta') { const l = dist(c.de, c.a), lat = Y + (PI / 2) * this.lado; return { m: A(1.05), az: lat - 0.35 * this.lado, el: 0.15, d: 4.8 + Math.min(4, l * 0.14) + grande * 1.3, fov: 64, corte: k, va: 8, roll: 0.07 * (c.i % 2 ? 1 : -1) }; }
        if (c.f === 'guarda') return { m: A(1.2), az: Y + 0.4, el: -0.05, d: 3.5 - 0.7 * u, fov: 46, corte: k };
        return { m: mezcla(A(1.1), medio, 0.35), az: Y + 0.62, el: 0.16, d: 6.5 + grande * 1.4, fov: 58, corte: k };
      case 'artillera':
        if (c.f === 'prepara') return { m: A(1.15), az: Y + 0.6, el: -0.12, d: 3.6 - 1 * u, fov: 50, corte: k };
        if (c.f === 'suelta') return { m: A(2.3, 1.5), az: Y + PI + 0.5, el: -0.06, d: 5.4, fov: 72, corte: k };
        if (c.f === 'enciende') return { m: A(0.85), az: Y + 0.3, el: -0.04, d: 2.7 - 0.7 * u, fov: 42, corte: k };
        if (c.f === 'vuela') return { m: A(0.9, 3.5), az: 0, el: 0, d: 0, en: mas(mas(mas(A(1), c.dir, -4), v3(0, 1, 0), 1.3), v3(-Math.cos(Y), 0, Math.sin(Y)), 1.3), fov: 74, corte: k, va: 16 };
        return { m: A(0.9), az: Y + PI + 0.75, el: 0.14, d: 9.5, fov: 62, corte: k, va: 9 };
      case 'pendulo': {
        if (c.f === 'prepara') return { m: A(1.35), az: Y + entre(0.85, PI - 0.55, suave((u - 0.35) / 0.6)), el: 0.02 + 0.1 * u, d: 2.9 + 0.5 * u, fov: 48, corte: k, va: 12, hasta: { el: 0.1, d: 3.4, az: Y + PI - 0.55 } };
        if (c.f === 'lanza') return { m: A(1.4, 3), az: Y + PI - 0.4, el: 0.08, d: 5.6, fov: 62, corte: `${c.c}-prepara`, va: 14 };
        if (c.f === 'caza' || c.f === 'vuelve') { const s = g.clase instanceof Pendulo ? g.clase.disco : null; if (s && s.modo !== 'mano') { const w = unidad(s.vel); return { m: mas(s.pos, w, 3.5), az: 0, el: 0, d: 0, en: mas(mas(s.pos, w, -3.1), v3(0, 1, 0), 0.75), fov: 80, corte: `${c.c}-prepara`, va: 26 }; } }
        return { m: A(1.35), az: Y + PI + 0.5, el: -0.02, d: 3, fov: 50, corte: k };
      }
      case 'hilandera':
        if (c.f === 'prepara') return { m: A(1.75 - 0.15 * u), az: Y + 0.25 - 0.4 * u, el: 0.02, d: 2.3 + 0.7 * u, fov: 42, corte: k };
        if (c.f === 'cierra') return { m: A(2.1 + 0.7 * u), az: Y - 0.32 + 0.3 * u, el: -0.15, d: 4.7 + 1.5 * u, fov: 62, corte: k };
        if (c.f === 'quieto') return u < 0.68 ? { m: mas(medio, v3(0, 1, 0), 1.5), az: Y + PI + 0.5 - 0.35 * u, el: 0.92, d: 15 - 3.5 * u, fov: 56, corte: `${k}1` } : { m: A(2.5), az: Y + 0.42, el: -0.04, d: 2.7 - 1.2 * (u - 0.68), fov: 40, corte: `${k}2` }; // de arriba se ve a quién le toca; después, solo el puño
        return { m: mezcla(A(1.6), medio, 0.62), az: Y + PI - 0.62, el: 0.07, d: 10.5 + grande, fov: 60, corte: k };
      case 'veladora':
        if (c.f === 'prepara') return { m: A(1.35), az: Y + 0.55 - 0.2 * u, el: -0.06, d: 3.4 - 0.5 * u, fov: 44, corte: k };
        if (c.f === 'ronda') return { m: A(1, 1), az: Y + PI + 0.5 - 0.6 * u, el: entre(0.16, 0.8, suave(u * 1.25)), d: entre(6, 21, suave(u * 1.25)), fov: 62, corte: k, va: 9, hasta: { el: 0.8, d: 21 } };
        if (c.f === 'quieto') return { m: A(1.4), az: Y + 0.22, el: -0.05, d: 4.4 - 0.9 * u, fov: 46, corte: k };
        return { m: A(1, 4), az: Y + PI + 0.3, el: 0.42, d: 12, fov: 60, corte: k };
    }
  }
  /** Un cuadro. `o`: los pies de quien actúa, ya suavizados. */
  paso(g: Partida, c: Cine, o: V3, dt: number, ya = false): Plano {
    if (c.f === 'corta' && this.corte !== 'cazador-corta') { const s = (x: number): number => this.hueco(g, v3(o.x, o.y + 1.1, o.z), desde(Math.atan2(c.dir.x, c.dir.z) + (PI / 2) * x, 0.15), 7); this.lado = s(1) >= s(-1) ? 1 : -1; }
    else if (c.f === 'corta') { const Y = Math.atan2(c.dir.x, c.dir.z), r = resta(this.q.p, o); this.lado = r.x * Math.sin(Y + PI / 2) + r.z * Math.cos(Y + PI / 2) >= 0 ? 1 : -1; } // no cruza el eje de una pasada a otra
    const q = this.pide(g, c, o), nuevo = ya || q.corte !== this.corte, x = this.q; if (nuevo) { this.corte = q.corte; this.giro = q.en ? 0 : this.abre(g, q.m, q); }
    const cuerpo = v3(o.x, o.y + 1, o.z), ancla = q.en && c.c === 'pendulo' && g.clase instanceof Pendulo ? g.clase.disco.pos : cuerpo; let m = q.m; { const u = resta(m, ancla), l = Math.hypot(u.x, u.y, u.z); if (l > 0.05) m = mas(ancla, por(u, 1 / l), this.hueco(g, ancla, por(u, 1 / l), l)); } // lo que se mira tampoco queda del otro lado de un muro
    let p: V3; if (q.en) p = q.en; else { const w = desde(q.az + this.giro, q.el); p = mas(m, w, this.hueco(g, m, w, q.d)); }
    const k = nuevo ? 1 : 1 - Math.exp(-dt * (q.va ?? 10)); x.p = mezcla(x.p, p, k); x.m = mezcla(x.m, m, nuevo ? 1 : 1 - Math.exp(-dt * Math.min(16, (q.va ?? 10) * 1.6))); x.fov += (q.fov - x.fov) * k; x.roll += ((q.roll ?? 0) - x.roll) * (nuevo ? 1 : 1 - Math.exp(-dt * 9));
    { const a = q.en ? ancla : m, u = resta(x.p, a), l = Math.hypot(u.x, u.y, u.z); if (l > 0.05) { const h = this.hueco(g, a, por(u, 1 / l), l); if (h < l) x.p = mas(a, por(u, 1 / l), h); } } // y viajando tampoco se mete en la piedra
    return { p: copia(x.p), m: copia(x.m), fov: x.fov, roll: x.roll };
  }
  olvida(): void { this.corte = ''; }
}
