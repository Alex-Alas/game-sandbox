// El criterio de toda sala: nadie sale caminando. Desde la entrada se inunda el lugar con lo único que saben hacer los pies (avanzar, subir un escalón, bajar
// una rampa, dejarse caer) y se mira si el agua llega a la puerta. Perdona de más a propósito: cree que el cuerpo no tiene ancho. Si aun así no llega, nadie llega.
import { aConector, type Colocado } from './castillo.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { v3, type V3 } from './vec.ts';

const PASO = 0.35, DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Hasta dónde se llega caminando en el tramo `c`: si alcanza alguna salida, y el punto más cercano a la que falta. */
export function caminando(g: Partida, c: Colocado): { sale: boolean; cerca: V3; falta: number; casillas: number } {
  const m = g.mundo, alto = N.cuerpo.escalon + 0.03, ini = g.lev.rutas[c.i][0][0].p, fin = c.dato.salidas.map((s) => aConector(c, s).p), visto = new Set<number>(), cola: V3[] = [], malos = g.lev.porTramo[c.i].flatMap((q) => (q.t === 'fundido' || q.t === 'vacio' ? [q.caja] : []));
  const clave = (p: V3): number => (Math.round((p.x - ini.x) / PASO) + 2048) * 4096 * 1024 + (Math.round((p.z - ini.z) / PASO) + 2048) * 1024 + Math.round(p.y - ini.y + 200), suma = (p: V3): void => { const k = clave(p); if (!visto.has(k)) { visto.add(k); cola.push(p); } };
  let cerca = ini, falta = 1e9; const s0 = m.rayo(v3(ini.x, ini.y + 1, ini.z), v3(0, -1), 6); suma(v3(ini.x, s0 ? ini.y + 1 - s0.t : ini.y, ini.z));
  for (let i = 0; i < cola.length; i++) {
    const p = cola[i]; for (const f of fin) { const d = Math.hypot(f.x - p.x, f.z - p.z) + Math.abs(f.y - p.y) * 2; if (d < falta) { falta = d; cerca = p; } } if (falta < 1.6) return { sale: true, cerca, falta, casillas: i };
    for (const [dx, dz] of DIRS) {
      const d = v3(dx, 0, dz), q = v3(p.x + dx * PASO, p.y, p.z + dz * PASO); if (m.rayo(v3(p.x, p.y + alto, p.z), d, PASO) || m.rayo(v3(p.x, p.y + 1.5, p.z), d, PASO)) continue;
      const s = m.rayo(v3(q.x, p.y + alto, q.z), v3(0, -1), 60); if (!s || s.n.y < N.cuerpo.pisoMinY) continue; q.y = p.y + alto - s.t; if (malos.some((b) => q.x > b.min.x && q.x < b.max.x && q.z > b.min.z && q.z < b.max.z && q.y < b.max.y)) continue; suma(q);
    }
  }
  return { sale: false, cerca, falta, casillas: cola.length };
}
