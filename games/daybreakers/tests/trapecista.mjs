// Alguien que solo sabe correr, saltar y colgarse: hace un paso de barra en barra y dice cómo le fue.
import { Partida } from '../src/sim/partida.ts';
import { quieto } from '../src/sim/jugador.ts';
import { distH, largoH, punto, resta, unidadH, v3 } from '../src/sim/vec.ts';

/** `barras`: ya en el mundo, en orden. Devuelve si llegó, cuántas agarró y el tiempo. */
export function cruzar(g, de, barras, a, tope = 12) {
  const j = g.jugador; j.lanzar(v3()); j.pos = v3(de.x, de.y + 0.05, de.z); const agarro = new Set(); let k = 0, previo = false, t = 0, quieta = 0, dobles = 0;
  for (; t < tope; t += 1 / 120) {
    const b = barras[k], meta = b ? b.p : a, d = unidadH(resta(meta, j.pos)), e = { ...quieto(), yaw: Math.atan2(d.x, d.z), mz: 1 }; let salta = false;
    if (j.barra) { const sig = barras[k + 1]?.p ?? a, u = unidadH(resta(sig, j.pos)), s = Math.sign(punto(u, j.barra.r.n)) || 1; e.yaw = Math.atan2(u.x, u.z); if (agarro.size < 0) return null; const i = barras.findIndex((x) => x.id === j.barra.r.id); if (i >= 0) { agarro.add(i); k = i; } salta = (j.barra.a * s > 0.42 && j.barra.w * s > 0) || j.barra.t > 3; if (salta && !previo) k++; }
    else if (j.enSuelo) { const l = distH(meta, j.pos), borde = g.mundo.rayo(v3(j.pos.x + d.x * 0.75, j.pos.y + 0.6, j.pos.z + d.z * 0.75), v3(0, -1, 0), 1.6); if (k >= barras.length && l < 2.2 && Math.abs(j.pos.y - a.y) < 1.2) return { llega: true, agarro: agarro.size, t, dobles }; quieta += largoH(j.vel) < 1 ? 1 / 120 : 0; if (!borde || quieta > 0.3 || (b && l < 4.4)) { salta = true; quieta = 0; } }
    else { const y = meta.y - (b ? 2.15 : 0), l = distH(meta, j.pos); if (j.vel.y < -1 && j.saltosAire < 1 && j.pos.y < y - (b ? 0.45 : 0.1) && l > 0.5) { salta = true; if (!previo) dobles++; } if (!b && l < 1) { e.mz = 0; } }
    e.salto = salta && !previo; previo = e.salto; const c = g.caidas; g.tick(e); g.vaciar(); if (g.caidas > c) return { llega: false, agarro: agarro.size, t, por: 'cayó' };
  } return { llega: false, agarro: agarro.size, t, por: 'tiempo' };
}
export const nueva = (castillo, clase = 'pendulo') => { const g = new Partida({ semilla: 1, clase, castillo, conEnemigos: false, dificultad: 0 }); g.conReloj = false; return g; };
