// La gente enjaulada. Cada reino encierra a quien no encaja en su estilo: las jaulas se rompen a golpes, y el que sale grita y deja quietos a los guardias.
// Vaciar una sala de jaulas es un levantamiento. Son cosas del castillo: de a dos las decide el anfitrión y el invitado las ve por los sucesos.
import type { Enemigo } from './enemigos.ts';
import { N } from './numeros.ts';
import { sembrar } from './objetos.ts';
import { clavado } from './patada.ts';
import type { Partida } from './partida.ts';
import { dist } from './vec.ts';

/** Cuántas jaulas hay en una sala: dos o tres donde se pelea y, a veces, una en los pasillos. */
export function encerrar(g: Partida, tramo: number, cierre: boolean): void { const c = g.castillo.tramos[tramo], a = g.azPreso.sig(); if (c.id === 'cima' || c.id.startsWith('arena') || (!cierre && c.paso === 0)) return; sembrar(g, tramo, cierre ? (a < 0.45 ? 3 : 2) : a < 0.55 ? 1 : 0, 'preso', g.azPreso); }
const quedan = (g: Partida, tramo: number): Enemigo[] => g.enemigos.filter((e) => e.k === 'preso' && e.vida > 0 && e.tramo === tramo);
const callar = (g: Partida, e: Enemigo, r: number, s: number): void => { for (const o of g.enemigos) if (o.vida > 0 && !o.neutro && !clavado(o) && o.estado !== 'nace' && o.lanzado <= 0 && o.rendido <= 0 && dist(o.centro, e.centro) < r) { o.aturdir(); o.t = 1.1 - s; } };
/** Un golpe a la jaula. La patada y las explosiones la abren de una. */
export function forzar(g: Partida, e: Enemigo, tipo: string): void {
  if (e.vida <= 0 || (e.golpeado < N.preso.respiro && e.vida < e.vidaMax)) return; e.golpeado = 0; e.vida -= tipo === 'patada' || tipo === 'explosion' || tipo === 'voladora' || tipo === 'caldero' ? e.vida : 1;
  if (e.vida > 0) { g.ev('jaula', { p: e.centro, id: e.id }); return; } soltar(g, e, true);
}
/** Sale uno. Si era el último y había más de uno, se levanta la sala entera. */
function soltar(g: Partida, e: Enemigo, alza: boolean): void {
  const P = N.preso, m = g.mundoDe(e.tramo), van = quedan(g, e.tramo).length, eran = (g.jaulas.get(e.tramo) ?? 0) + 1; e.vida = 0; g.jaulas.set(e.tramo, eran); g.gente[m] = (g.gente[m] ?? 0) + 1;
  g.pagar(P.paga, 'preso'); g.curar(P.cura); g.estilo.sumar(g, 'libera', P.estilo); callar(g, e, P.grita, P.aturde); g.ev('libera', { p: { ...e.pos }, id: e.id, yaw: e.yaw, mundo: m, quedan: van });
  if (!alza || van || eran < 2) return; const A = P.alza; g.alzadas++; callar(g, e, 60, A.aturde); g.pagar(A.paga, 'preso'); g.estilo.sumar(g, 'alza', A.estilo); g.presta.carga = Math.min(g.presta.tope, g.presta.carga + 1); g.ev('alza', { p: { ...e.pos }, mundo: m });
}
/** Cayó el tirano del reino: se abren todas las jaulas que quedaban en la sala. */
export function derrocar(g: Partida, en: Enemigo): void { const m = g.mundoDe(en.tramo); if (m === 'alba') return; g.caidos.add(m); g.ev('derroca', { p: en.centro, mundo: m }); for (const e of quedan(g, en.tramo)) soltar(g, e, false); }
