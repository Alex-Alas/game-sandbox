// Por dónde se sale. Con la sala vencida, el próximo punto del camino que se ve desde donde se está, y cuánto apura.
import { aConector } from './castillo.ts';
import type { Partida } from './partida.ts';
import { ALTO } from './torres.ts';
import { dist, lim, v3, type V3 } from './vec.ts';

export interface Rumbo { /** Hacia dónde mirar ahora: la puerta o, si no se ve, el tramo de camino que lleva. */ p: V3; /** Ya es la puerta. */ puerta: boolean; /** Metros hasta la puerta. */ lejos: number; /** 0 tranquilo, 1 urgente. */ apura: number }
/** Segundos de reloj desde los que la flecha se pone pesada. */ const APURO = 50;
/** Una flecha por cada salida, o ninguna si hay que pelear, si es la última sala o si no hay a dónde ir. */
export function rumbos(g: Partida, desde: number): Rumbo[] {
  const c = g.castillo.tramos[g.tramo]; if (c && g.torre?.sube && !g.rescate && !g.fin) return trepada(g); if (!c || g.fin || g.rescate || g.prueba || g.jefe || g.final || (g.o.paseo && !g.guiada) || c.id === 'cima') return []; const q = g.director.encuentro; if (q && q.tramo === g.tramo && (q.cierre || g.rivales.some((e) => e.tramo === g.tramo && dist(e.pos, g.jugador.pos) < 30))) return [];
  if (g.guiada && g.lev.puertas.some((p) => !p.atras && p.tramo === g.tramo && p.solido.on)) return []; /* en el tutorial, recién cuando la puerta se abre */ if (!g.castillo.pasos[c.paso + 1]) return []; const o = g.jugador.ojo, apura = Math.max(g.conReloj ? lim(1 - g.reloj / APURO, 0, 1) : 0, lim((desde - 12) / 25, 0, 0.7));
  return c.dato.salidas.map((s, n) => {
    const p0 = aConector(c, s).p, p = v3(p0.x, p0.y + 2.4, p0.z), lejos = dist(p, o); if (g.mundo.libre(o, p)) return { p, puerta: true, lejos, apura };
    const l = (g.lev.rutas[g.tramo][n] ?? g.lev.rutas[g.tramo][0]).map((h) => v3(h.p.x, h.p.y + 1.5, h.p.z)); let k = 0; l.forEach((h, i) => { if (dist(h, o) < dist(l[k], o)) k = i; }); let m = Math.min(l.length - 1, k + 1); for (let i = l.length - 1; i > k; i--) if (g.mundo.libre(o, l[i])) { m = i; break; } return { p: l[m] ?? p, puerta: false, lejos, apura };
  });
}
/** Trepando una torre: la próxima cornisa que se ve, con la compuerta como puerta. */
function trepada(g: Partida): Rumbo[] {
  const T = g.torre!, o = g.jugador.ojo, y = g.castillo.tramos[T.tramo].o.y + (T.piso + 1) * ALTO, l = g.lev.rutas[T.tramo][0].map((h) => h.p).filter((p) => p.y > y - ALTO + 10 && p.y < y + 0.5); if (!l.length) return []; let k = 0; l.forEach((p, i) => { if (dist(p, g.jugador.pos) < dist(l[k], g.jugador.pos)) k = i; });
  let m = Math.min(l.length - 1, k + 1); for (let i = Math.min(l.length - 1, k + 3); i > k; i--) if (g.mundo.libre(o, v3(l[i].x, l[i].y + 1.5, l[i].z))) { m = i; break; } const p = l[m]; return [{ p: v3(p.x, p.y + 1.5, p.z), puerta: m === l.length - 1, lejos: Math.max(1, y - g.jugador.pos.y), apura: 0.7 }];
}
/** ¿Se está frente a la puerta por la que se entró? Para no confundirla con la que sigue. */
export function atras(g: Partida): boolean { const c = g.castillo.tramos[g.tramo], j = g.jugador; if (!c || !c.paso) return false; return c.dato.entradas.some((s) => { const p = aConector(c, s).p, x = p.x - j.pos.x, z = p.z - j.pos.z, d = Math.hypot(x, z); return d < 13 && d > 0.5 && Math.abs(p.y - j.pos.y) < 5 && (Math.sin(j.yaw) * x + Math.cos(j.yaw) * z) / d > 0.8; }); }
