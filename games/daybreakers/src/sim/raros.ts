// Lo raro que a veces hay en una sala y no pelea: el ratero que se lleva los segundos de otros y el gato, lo único del castillo que sigue dormido.
import type { Azar } from './azar.ts';
import type { Clave, Enemigo } from './enemigos.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { copia, dist, distH, lim, mas, resta, unidadH, v3, type V3 } from './vec.ts';

/** Una sala cerrada distinta: muchos flojos, dos élites solas, el piso lleno de calderos, casi sin peso, bajas que pagan doble o las cortinas corridas. */
export type Evento = 'horda' | 'duelo' | 'polvorin' | 'nube' | 'feliz' | 'noche' | 'capo';
export const EVENTOS: readonly Evento[] = ['horda', 'duelo', 'polvorin', 'nube', 'feliz', 'noche', 'capo'];
export const NOMBRE_EVENTO: Record<Evento, string> = { horda: 'FULL HOUSE', duelo: 'DOUBLE DATE', polvorin: 'POWDER ROOM', nube: 'CLOUD NINE', feliz: 'HAPPY HOUR', noche: 'BLACKOUT', capo: '' };
/** Los que se quedaron despiertos tanto tiempo que siguieron creciendo. Cada uno con su nombre. */
export const CAPOS: Partial<Record<Clave, string>> = { enjambre: 'BIG MISTAKE', tirador: 'SPELLCHECK', guardian: 'KNIGHT SHIFT', mortero: 'TROLLEY PROBLEM', zarza: 'ROSE TO POWER', plomada: 'DEADLINE', muela: 'BULLDOZER', desvelado: 'ROCK BOTTOM' };

/** Qué le toca a este tramo. Usa su propio azar: así no cambia ninguna otra cosa de la semilla. */
/** Con la puerta abierta, las visitas vienen el doble. */
const visitas = (g: Partida): number => (g.jugador.mods.feria ? 2.2 : 1);
export function toca(g: Partida, az: Azar, i: number): 'ratero' | 'gato' | null {
  const c = g.castillo.tramos[i], R = N.ratero, G = N.gato, a = az.sig(), b = az.sig(); if (c.id === 'cima' || c.id.startsWith('arena')) return null;
  if (c.paso >= G.desde && c.paso >= g.proximoGato && b < G.prob * visitas(g)) { g.proximoGato = c.paso + G.cada; return 'gato'; }
  if (c.paso >= R.desde && c.paso >= g.proximoRatero && a < R.prob * visitas(g)) { g.proximoRatero = c.paso + R.cada; return 'ratero'; } return null;
}
/** El ratero espera lejos y a la vista. */
export function soltarRatero(g: Partida, az: Azar, i: number): Enemigo | null {
  const j = g.jugador, l = az.baraja(g.lev.puestos[i].filter((p) => (p.k === 'suelo' || p.k === 'percha') && !p.acto && dist(p.p, j.pos) > 12)).sort((a, b) => Math.abs(dist(a.p, j.pos) - 20) - Math.abs(dist(b.p, j.pos) - 20)); if (!l.length) return null;
  const e = g.nacer('ratero', v3(l[0].p.x, l[0].p.y + 0.05, l[0].p.z), i, 0, 1), d = resta(j.pos, e.pos); e.yaw = Math.atan2(d.x, d.z); return e;
}
const libre = (g: Partida, a: V3, b: V3): boolean => { const m = v3((a.x + b.x) / 2, Math.max(a.y, b.y) + 1.9, (a.z + b.z) / 2); return g.mundo.libre(v3(a.x, a.y + 1, a.z), m) && g.mundo.libre(m, v3(b.x, b.y + 1, b.z)); };
/** Mira de lejos, se burla, y cuando se le acercan salta a otro lado. Si nadie lo agarra a tiempo, se va con todo. */
export function huir(e: Enemigo, g: Partida, dt: number): void {
  const R = N.ratero, j = g.jugador, d = resta(j.pos, e.pos), D = dist(j.pos, e.pos); e.aviso = 0; if (!e.harto && D < R.ve && g.mundo.libre(e.centro, j.centro)) { e.harto = 0.01; g.ev('ratero', { p: e.centro, q: 've' }); }
  if (e.harto) e.harto += dt; if (e.enSuelo && e.estado !== 'salta') { e.frena(dt, 9); e.girar(d, 9, dt); } e.cuerpo(g, dt);
  if (e.harto > R.dura && e.enSuelo) { e.vida = 0; g.ev('ratero', { p: e.centro, q: 'huye' }); return; }
  if (!e.harto || !e.enSuelo || e.tSalto > 0 || D > R.cerca) return;
  const l = g.lev.puestos[e.tramo].filter((p) => (p.k === 'suelo' || p.k === 'percha') && !p.acto && distH(p.p, e.pos) > 5 && dist(p.p, e.pos) < 24 && Math.abs(p.p.y - e.pos.y) < 6).map((p) => ({ p: p.p, n: Math.min(dist(p.p, j.pos), 22) + g.azRaro.sig() * 7 })).sort((a, b) => b.n - a.n);
  for (const q of l.slice(0, 7)) if (q.n > D && libre(g, e.pos, q.p) && e.saltarA(q.p, R.salto)) { e.tSalto = R.descansa; g.ev('ratero', { p: e.centro, q: 'salta' }); return; }
  const u = e.rumbo(g, v3(-d.x, 0, -d.z)); if (u) { e.vel.x = u.x * R.corre; e.vel.z = u.z * R.corre; e.yaw = Math.atan2(u.x, u.z); } // acorralado: corre
}
/** Cada golpe le hace soltar segundos; el último, la bolsa entera. */
export function sacudir(g: Partida, e: Enemigo): void {
  const R = N.ratero; if (e.golpeado < R.respiro) return; e.golpeado = 0; e.harto ||= 0.01; e.tSalto = 0; e.vida--; const p = e.centro;
  if (e.vida > 0) { g.pagar(R.paga, 'ratero'); g.estilo.sumar(g, 'ratero', 40); g.ev('ratero', { p, q: 'suelta' }); const j = g.jugador, u = unidadH(resta(e.pos, j.pos)); if (e.lanzado <= 0) e.vel = mas(e.vel, v3(u.x, 0.7, u.z), 5); return; }
  g.pagar(R.premio, 'ratero'); g.curar(R.cura); g.estilo.sumar(g, 'ratero', 160); g.congelar(N.peso.parry); g.ev('ratero', { p, q: 'cae' });
}
/** El gato: quien se queda quieto al lado un momento lo oye ronronear. No se lo puede lastimar. */
export function dormir(e: Enemigo, g: Partida, dt: number): void {
  const G = N.gato, j = g.jugador; e.aviso = 0; e.frena(dt, 9); e.cuerpo(g, dt); if (e.rindio) return;
  e.harto = dist(j.pos, e.pos) < G.cerca && j.rapidez < G.quieto ? e.harto + dt : Math.max(0, e.harto - dt); if (e.harto < G.espera) return;
  e.rindio = true; e.abierto = 0; g.pagar(G.paga, 'gato'); g.curar(G.cura); g.ev('gato', { p: copia(e.pos), q: 'ronronea' });
}
export function maullar(g: Partida, e: Enemigo): void { if (e.golpeado < 1.2) return; e.golpeado = 0; g.ev('gato', { p: copia(e.pos), q: 'maulla' }); }
/** Cuánto pesa todo en esta sala. */
export const peso = (g: Partida): number => (g.rareza === 'nube' ? lim(N.evento.nube, 0.1, 1) : 1);
