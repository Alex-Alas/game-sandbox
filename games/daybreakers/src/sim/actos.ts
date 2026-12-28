// La pelea de una sala cerrada va en tres actos y sube: el primero en el piso, el segundo a media altura y el último arriba de todo.
// Para eso la sala trae andamios colgados del techo que bajan cuando les toca, cada uno con su columna de aire para llegar.
import { type Colocado, type Levantado, type Peligro } from './castillo.ts';
import { cabe as entra } from './colision.ts';
import type { Clave } from './enemigos.ts';
import { dentro } from './peligros.ts';
import { dist, distH, mas, v3, type V3 } from './vec.ts';

export const ACTOS = 3; /** Medio lado de un andamio: grande donde entra, y si no el chico. */ export const MEDIOS = [4.8, 4, 3.3];
/** Cuánto baja un andamio: cae rápido, se pasa un poco y se asienta. */
export const bajada = (k: number): number => { const x = Math.min(1, k); return x < 0.72 ? 1 - (x / 0.72) ** 2 : 0.035 * Math.sin(((x - 0.72) / 0.28) * Math.PI); };
/** Lo que pesa cada acto en el presupuesto de la sala. */
export const PARTE = [0.27, 0.33, 0.4];
/** Las piezas que pueden encabezar el último acto, de más a menos vistosa. */
export const PIEZA: Clave[] = ['guardian', 'mortero', 'muela', 'plomada', 'devana', 'vigia', 'zarza', 'coro', 'nodriza', 'alfil', 'sahumador'];

const Y = v3(0, 1), ABAJO = v3(0, -1), LADOS = [v3(1), v3(-1), v3(0, 0, 1), v3(0, 0, -1)];
const alTramo = (p: V3, a: V3, b: V3): number => { const x = b.x - a.x, z = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / Math.max(1e-6, x * x + z * z))); return Math.hypot(p.x - a.x - x * t, p.z - a.z - z * t); };
/** Cuelga hasta dos andamios por altura donde la sala deja lugar de verdad. No usa azar: la misma sala los lleva siempre en el mismo sitio. */
export function andamiar(L: Levantado, c: Colocado): void {
  const v = c.vols[0], m = L.mundo, suelo = L.puestos[c.i].filter((p) => p.k === 'suelo').map((p) => p.p.y); if (!suelo.length) return; const base = Math.min(...suelo), alto = v.max.y - 2 - base, puestos: { p: V3; acto: number }[] = [], medio = v3((v.min.x + v.max.x) / 2, 0, (v.min.z + v.max.z) / 2);
  const hondo = L.porTramo[c.i].filter((q) => q.t === 'fundido' || q.t === 'vacio' || q.t === 'agua') as Extract<Peligro, { caja: unknown }>[], filos = L.porTramo[c.i].filter((q) => q.t === 'cuchilla') as Extract<Peligro, { t: 'cuchilla' }>[], otros = L.porTramo[c.i].filter((q) => q.t === 'viento' || q.t === 'vapor' || q.t === 'flota' || q.t === 'prensa');
  const rieles = L.rieles.filter((r) => r.tramo === c.i).flatMap((r) => r.ps), cuelga = L.adornos.filter((a) => a.tramo === c.i && a.a.t === 'cadena').map((a) => a.a.p), anclas = L.anclas.filter((a) => a.tramo === c.i).map((a) => a.p), rutas = L.rutas[c.i];
  const barras = L.barras.filter((b) => b.tramo === c.i); const ocupa = (p: V3, r: number, y0: number): boolean => barras.some((b) => b.p.y > y0 - 3 && distH(b.p, p) < r + b.largo / 2 + 2.6) || rieles.some((q) => q.y > y0 - 2 && distH(q, p) < r + 1.4) || cuelga.some((q) => distH(q, p) < r + 0.6) || anclas.some((q) => q.y > y0 - 3 && distH(q, p) < r + 2) || filos.some((f) => distH(f.c, p) < r + f.largo + 0.6 && Math.abs(f.c.y - p.y) < f.largo + 4) || otros.some((q) => ('caja' in q ? dentro(q.caja, v3(p.x, (q.caja.min.y + q.caja.max.y) / 2, p.z), r + 0.6) : distH(q.c, p) < r + 4));
  const cabe = (p: V3, MEDIO: number): number => { let t = 99; for (const x of [0, -1, 1, -0.5, 0.5]) for (const z of [0, -1, 1, -0.5, 0.5]) { const o = v3(p.x + x * MEDIO, p.y - 2.6, p.z + z * MEDIO), h = m.rayo(o, Y, 60); t = Math.min(t, (h ? h.t : 0) - 2.6); if (t < 6) return 0; } return t; };
  const tiro = (p: V3, MEDIO: number): { p: V3; y: number } | null => {
    for (const d of LADOS) {
      const q = mas(p, d, MEDIO + 1.7), h = m.rayo(q, ABAJO, 60); if (!h || h.n.y < 0.95 || h.s.movil || h.s.mat === 'fragil' || hondo.some((k) => 'caja' in k && dentro(k.caja, v3(q.x, h.p.y + 0.3, q.z), 1.6) || 'caja' in k && k.t === 'agua' && dentro(k.caja, v3(q.x, h.p.y - 0.5, q.z), 1.6))) continue;
      const pie = v3(q.x, h.p.y + 0.4, q.z); if ([[0, 0], [1.3, 1.3], [-1.3, 1.3], [1.3, -1.3], [-1.3, -1.3]].some(([x, z]) => m.rayo(v3(pie.x + x, pie.y, pie.z + z), Y, p.y + 3 - pie.y)) || ocupa(pie, 1.6, h.p.y) || rutas.some((r) => r.some((n, i) => i > 0 && alTramo(pie, r[i - 1].p, n.p) < 3.2 && Math.abs(n.p.y - pie.y) < 8))) continue;
      let pasa = true; for (let y = h.p.y + 0.1; pasa && y < p.y + 1.2; y += 0.8) pasa = entra(m, v3(q.x, y, q.z), 0.55, 1.8); if (!pasa) continue; /* los rayos pasan entre dos barrotes; un cuerpo, no */
      return { p: q, y: h.p.y };
    } return null;
  };
  for (const [acto, y] of [[2, base + alto * 0.43], [3, base + alto * 0.66]] as const) {
    const ops: { p: V3; n: number; libre: number }[] = [];
    for (let x = v.min.x + 6; x <= v.max.x - 6; x += 4) for (let z = v.min.z + 6; z <= v.max.z - 6; z += 4) { const p = v3(x, y, z), d = distH(p, medio); if (d > 24 || puestos.some((q) => distH(q.p, p) < 9.5) || rutas.some((r) => r.some((h) => distH(h.p, p) < 4.8 && Math.abs(h.p.y - y) < 3.5)) || ocupa(p, MEDIOS[2], y)) continue; ops.push({ p, n: Math.abs(d - 11), libre: 0 }); }
    ops.sort((a, b) => a.n - b.n); let n = 0;
    for (const o of ops) {
      if (n >= 2) break; if (puestos.some((q) => distH(q.p, o.p) < 9.5) || (n && distH(o.p, puestos[puestos.length - 1].p) < 14)) continue; let MEDIO = 0, libre = 0, a: { p: V3; y: number } | null = null; for (const w of MEDIOS) { if (o.p.x - w < v.min.x + 1.4 || o.p.x + w > v.max.x - 1.4 || o.p.z - w < v.min.z + 1.4 || o.p.z + w > v.max.z - 1.4 || ocupa(o.p, w, y) || puestos.some((q) => distH(q.p, o.p) < w * 2 + 2.9) || !(libre = cabe(o.p, w)) || !(a = tiro(o.p, w))) continue; MEDIO = w; break; } if (!MEDIO || !a) continue; n++;
      const h = v3(MEDIO, 0.3, MEDIO), cc = v3(o.p.x, y - 0.3, o.p.z), rec = libre - 0.4;
      L.porTramo[c.i].push({ t: 'andamio', tramo: c.i, c: cc, h, rec, y: rec, k: 0, on: false, acto, solido: m.agregar({ c: { ...cc, y: cc.y }, ejes: [v3(1), Y, v3(0, 0, 1)], h, mat: 'prensa', tramo: c.i, recorrido: v3(0, rec) }) });
      const s = L.porTramo[c.i].at(-1)!.solido!; s.c.y = cc.y + rec;
      L.porTramo[c.i].push({ t: 'viento', tramo: c.i, caja: { min: v3(a.p.x - 1.6, a.y, a.p.z - 1.6), max: v3(a.p.x + 1.6, y + 1.8, a.p.z + 1.6) }, dir: Y, vel: 14, acto, quieto: true });
      puestos.push({ p: v3(o.p.x, y, o.p.z), acto });
    }
  }
  for (const q of puestos) L.puestos[c.i].push({ k: 'percha', p: q.p, acto: q.acto }, { k: 'aire', p: mas(q.p, Y, [5, 4.4, 3.8, 3.2, 2.6].find((h) => entra(m, mas(q.p, Y, h), 0.6, 2)) ?? 2), acto: q.acto });
}
/** Lo que falta bajar para este acto. Devuelve los centros de lo que se movió. */
export function abrirActo(ps: Peligro[], acto: number): V3[] { const l: V3[] = []; for (const p of ps) if (p.t === 'andamio' && !p.on && p.acto <= acto) { p.on = true; l.push(v3(p.c.x, p.c.y, p.c.z)); } else if (p.t === 'viento' && p.quieto && p.acto! <= acto) p.quieto = false; return l; }
/** Qué tan bien queda un lugar para entrar en escena: a la altura del acto, delante del jugador y ni encima ni lejos. */
export const lucir = (p: V3, ojo: V3, yaw: number, meta: number): number => { const x = p.x - ojo.x, z = p.z - ojo.z, l = Math.max(0.1, Math.hypot(x, z)), de = (x * Math.sin(yaw) + z * Math.cos(yaw)) / l; return Math.abs(dist(p, ojo) - 19) * 0.8 + Math.abs(p.y - meta) * 1.5 + (de < 0.3 ? 9 : de < 0.7 ? 3 : 0); };
