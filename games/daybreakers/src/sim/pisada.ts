// Dónde se puede poner el pie. Ningún enemigo camina hacia un hueco por su cuenta: frena en el borde, busca dónde caer y salta de piso en piso hacia quien juega.
// Lo que manda a volar quien juega sigue siendo mortal: el freno se suelta un rato después de cada golpe.
import { VOLADOR, type Enemigo } from './enemigos.ts';
import { arriesga } from './instinto.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { copia, dist, distH, largo, lim, mas, por, resta, unidadH, v3, type V3 } from './vec.ts';

const ABAJO = v3(0, -1);
/** Peligros que matan o queman por pisarlos; los que van y vienen los esquiva el instinto. */
const quema = (g: Partida, tramo: number, p: V3): boolean => (g.lev.porTramo[tramo] ?? []).some((q) => (q.t === 'fundido' || q.t === 'vacio') && p.x > q.caja.min.x && p.x < q.caja.max.x && p.z > q.caja.min.z && p.z < q.caja.max.z && p.y < q.caja.max.y + 0.2 && p.y > q.caja.min.y - 1);
/** El piso firme debajo de un punto, o null si ahí se cae o se quema. */
export function suelo(g: Partida, tramo: number, p: V3, hondo = 3.2): V3 | null { const h = g.mundo.rayo(v3(p.x, p.y + 0.9, p.z), ABAJO, hondo + 0.9); return h && h.n.y > 0.6 && !quema(g, tramo, h.p) ? h.p : null; }
/** Como `suelo`, pero con lugar para el cuerpo entero y no solo el centro. */
function firme(g: Partida, e: Enemigo, p: V3, hondo = 4): V3 | null {
  const q = suelo(g, e.tramo, p, hondo); if (!q || arriesga(g, e.tramo, q, 0.3)) return null; const m = e.radio + 0.35; let n = 0;
  for (const [x, z] of [[m, 0], [-m, 0], [0, m], [0, -m]]) if (suelo(g, e.tramo, v3(q.x + x, q.y, q.z + z), 1.2)) n++; return n >= 3 ? q : null;
}
/** Con qué velocidad sale el salto que cae en `q`, o null si no le dan las piernas. */
function tiro(e: Enemigo, q: V3, tope: number): { v: V3; T: number } | null {
  const G = N.aire.gravedad, dy = q.y - e.pos.y, vy = Math.sqrt(2 * G * (Math.max(dy, 0) + 1.4)); if (vy > tope + 6) return null;
  const T = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * G * dy))) / G, vh = distH(q, e.pos) / Math.max(T, 0.1); if (vh > tope + 5) return null; const u = unidadH(resta(q, e.pos)); return { v: v3(u.x * vh, vy, u.z * vh), T };
}
/** ¿La parábola pasa sin darse contra una pared ni un techo antes de llegar? */
function pasa(g: Partida, e: Enemigo, v: V3, T: number): boolean {
  let a = v3(e.pos.x, e.pos.y + 0.9, e.pos.z); const n = 7; for (let i = 1; i <= n; i++) { const t = (T * i * 0.94) / n, b = v3(e.pos.x + v.x * t, e.pos.y + 0.9 + v.y * t - 0.5 * N.aire.gravedad * t * t, e.pos.z + v.z * t), u = resta(b, a), l = largo(u); if (g.mundo.rayo(a, por(u, 1 / l), l, Math.min(0.35, e.radio))) return false; a = b; } return true;
}
/** El primer punto de la lista donde se puede caer parado. */
function llega(g: Partida, e: Enemigo, l: V3[], tope: number): V3 | null { let n = 0; for (const p of l) { if (!tiro(e, p, tope)) continue; if (++n > 9) break; const q = firme(g, e, p), s = q && distH(q, e.pos) > 0.8 && tiro(e, q, tope); if (q && s && pasa(g, e, s.v, s.T)) return q; } return null; }
/** Salta hacia quien juega. Si no llega de una, va al piso más cercano en el camino. Devuelve si saltó. */
export function brincar(g: Partida, e: Enemigo, tope: number, lejos = 2.6): boolean {
  if (g.mundo.rayo(v3(e.pos.x, e.pos.y + e.alto * 0.9, e.pos.z), v3(0, 1), 1.6)) return false; const j = g.jugador, d = resta(j.pos, e.pos), u = unidadH(d), dh = distH(j.pos, e.pos);
  let q = llega(g, e, [mas(j.pos, u, -lejos), mas(j.pos, v3(u.z, 0, -u.x), lejos * e.lado), mas(j.pos, v3(u.z, 0, -u.x), -lejos * e.lado), mas(j.pos, u, lejos)], tope);
  if (!q) { const mio = dist(e.pos, j.pos), pasos = [...(g.lev.puestos[e.tramo] ?? []).filter((p) => (p.k === 'suelo' || p.k === 'percha') && p.acto === undefined).map((p) => p.p), ...[4, 6.5, 9, 12].filter((k) => k < dh).map((k) => v3(e.pos.x + u.x * k, e.pos.y + lim(d.y, -3, 3), e.pos.z + u.z * k))].filter((p) => dist(p, j.pos) < mio - 1.5 && dist(p, e.pos) < 20).sort((a, b) => dist(a, j.pos) - dist(b, j.pos)); q = llega(g, e, pasos, tope); }
  if (!q) { // el camino de la sala, en orden: a veces para llegar hay que alejarse primero
    const r = (g.lev.rutas[e.tramo] ?? [])[0]?.map((h) => h.p) ?? [], cual = (p: V3): number => r.reduce((m, h, i) => (dist(h, p) < dist(r[m], p) ? i : m), 0); if (r.length) { const a = cual(e.pos), b = cual(j.pos), s = Math.sign(b - a), l: V3[] = []; for (let i = b; s && i !== a; i -= s) { l.push(r[i]); l.push(mas(r[i], resta(r[i - s], r[i]), 0.5)); } q = llega(g, e, l.filter((p) => distH(p, e.pos) > 2.5), tope); } }
  if (!q || !e.saltarA(q, tope)) return false;
  // uno de cada tantos calcula mal, una sola vez y nunca si es el último: que alguno se caiga tiene gracia
  if (e.id % N.pisada.torpe === 0 && !e.tropezo && g.rivales.length > 2 && !suelo(g, e.tramo, mas(e.pos, resta(q, e.pos), 0.5), 8)) { e.tropezo = true; e.vel.x *= 0.6; e.vel.z *= 0.6; g.ev('tropieza', { p: e.centro, id: e.id }); } return true;
}
/** Los que pelean de lejos: la altura es su lugar. */
const DE_LEJOS = new Set(['tirador', 'mortero', 'calamar', 'plomada', 'rondana']);
/** Nadie se queda dando vueltas en una cornisa con la sala cerrada: pasado un rato a otra altura, salta a buscar a quien juega. */
export function bajar(g: Partida, e: Enemigo, dt: number): void {
  if (e.neutro || e.jefe || e.lanzado > 0 || e.estado !== 'sigue' || !e.enSuelo || VOLADOR.has(e.k) || DE_LEJOS.has(e.k)) return;
  const j = g.jugador; if (Math.abs(j.pos.y - e.pos.y) < 3) { e.lejos = 0; return; } e.lejos += dt; if (e.lejos < N.pisada.paciencia) return; e.lejos = brincar(g, e, 14) ? 0 : N.pisada.paciencia - 0.8;
}
/** Después de moverse: si se quedó sin piso y nadie lo empujó, vuelve al último lugar firme y frena. */
export function alBorde(g: Partida, e: Enemigo): void {
  if (e.neutro || e.jefe || e.lanzado > 0 || VOLADOR.has(e.k) || e.k === 'anguila' || e.estado === 'salta' || e.estado === 'nace') { if (e.lanzado > 0 || e.estado === 'salta') e.pie = null; return; }
  if (e.golpeado < N.pisada.suelta) { e.pie = null; return; } if (e.pie && distH(e.pie, e.pos) < 0.03 && Math.abs(e.pie.y - e.pos.y) < 0.03) return;
  if (suelo(g, e.tramo, e.pos)) { if (e.enSuelo) e.pie = copia(e.pos); return; } if (!e.pie) return;
  if (distH(e.pie, e.pos) > 0.6 || Math.abs(e.pie.y - e.pos.y) > 1) { const p = e.pie; e.pie = null; if (e.pos.y > p.y - 4) e.saltarA(p, 14); return; } // ya se fue de largo: un manotazo para volver
  e.pos.x = e.pie.x; e.pos.z = e.pie.z; if (e.pos.y < e.pie.y) e.pos.y = e.pie.y; e.vel.x = e.vel.z = 0; e.vel.y = Math.min(0, e.vel.y);
}
/** Un lugar con piso para nacer: el pedido o, si da al vacío, el puesto firme más cercano. */
export function dondeNace(g: Partida, tramo: number, p: V3): V3 { if (suelo(g, tramo, p)) return p; const l = (g.lev.puestos[tramo] ?? []).filter((q) => (q.k === 'suelo' || q.k === 'percha') && dist(q.p, p) < 16).sort((a, b) => dist(a.p, p) - dist(b.p, p))[0]; return l ? v3(l.p.x, l.p.y + 0.05, l.p.z) : p; }
