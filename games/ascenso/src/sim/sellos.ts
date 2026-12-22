// Salas selladas: una puerta de más en cada bifurcación. Adentro, una prueba corta; afuera, la vida sigue si no querés entrar.
// La sala no existe hasta que se cruza la puerta: se levanta lejos, debajo del castillo, y se borra al salir. El reloj no espera.
import { aMundo, alzar, type Colocado } from './castillo.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { tramo } from './tramos.ts';
import { copia, dist, largoH, mas, v3, type V3 } from './vec.ts';

export type ClasePrueba = 'aire' | 'riel' | 'cadena';
export interface Sello { tramo: number; p: V3; yaw: number; k: ClasePrueba; usado: boolean; /** La que lleva de vuelta, dentro de la sala. */ vuelta: boolean }
export interface Prueba { sala: number; k: ClasePrueba; sello: Sello; fase: 'lista' | 'va' | 'hecha'; /** Segundos que quedan, si hay reloj. */ queda: number; limite: number; n: number; meta: number; t: number; ini: V3; altar: V3; volver: { p: V3; yaw: number; tramo: number } }
const DATO: Record<ClasePrueba, string> = { aire: 'selloAire', riel: 'selloRiel', cadena: 'selloCadena' };
export const REGLA: Record<ClasePrueba, string> = { aire: 'SIN TOCAR EL SUELO', riel: 'CONTRARRELOJ', cadena: 'EN CADENA' };

/** Mira si se cruzó una puerta sellada. Solo con la sala en paz. */
export function buscarSello(g: Partida): void {
  const j = g.jugador; if (g.clase.ocupa || g.final || g.jefe || g.director.encuentro?.cierre) return; const s = g.lev.sellos.find((x) => x.tramo === g.tramo && !x.usado && !x.vuelta && dist(x.p, j.pos) < N.prueba.cruza); if (s && g.conEnemigos) entrar(g, s);
}
function entrar(g: Partida, s: Sello): void {
  const k = g.castillo, h = k.tramos[s.tramo], j = g.jugador, dato = tramo(DATO[s.k]), base = Math.min(...k.tramos.filter(Boolean).flatMap((c) => c.vols.map((v) => v.min.y))), r = largoH(h.o), f = r < 110 ? 110 / Math.max(r, 1) : 1, o = v3(r < 1 ? 110 : h.o.x * f, base - 90, h.o.z * f), i = k.tramos.length;
  const c: Colocado = { i, id: DATO[s.k], dato, region: h.region, paso: h.paso, rama: -1, o, q: 0, espejo: false, vols: [] }; c.vols = dato.volumenes.map((v) => ({ min: mas(v.min, o, 1), max: mas(v.max, o, 1) })); k.tramos.push(c); alzar(g.lev, c);
  const ruta = dato.rutas[0], ini = aMundo(c, ruta[0].p), P = N.prueba, u = v3(Math.sin(s.yaw), 0, Math.cos(s.yaw));
  g.prueba = { sala: i, k: s.k, sello: s, fase: 'lista', queda: 0, limite: s.k === 'riel' ? P.reloj : s.k === 'cadena' ? P.eslabon : 0, n: 0, meta: s.k === 'cadena' ? P.presas : 1, t: 0, ini, altar: aMundo(c, ruta[ruta.length - 1].p), volver: { p: mas(s.p, u, 2.6), yaw: s.yaw, tramo: s.tramo } };
  g.lev.sellos.push({ tramo: i, p: mas(ini, v3(0, 0, -2.6), 1), yaw: 0, k: s.k, usado: false, vuelta: true }); g.ev('brota', { tramos: [i] }); llevar(g, ini, 0, i); g.ev('sello-entra', { k: s.k, yaw: 0, regla: REGLA[s.k] }); j.gracia = 1;
}
function llevar(g: Partida, p: V3, yaw: number, i: number): void { const j = g.jugador; g.bolas = []; g.tejido = []; j.lanzar(v3()); j.pos = v3(p.x, p.y + 0.05, p.z); j.yaw = yaw; j.pitch = 0; g.pasarA(i, { p: copia(p), yaw }); }
function salir(g: Partida): void {
  const q = g.prueba!, fuera = new Set([q.sala]); g.prueba = null; q.sello.usado = q.fase === 'hecha'; g.enemigos = g.enemigos.filter((e) => e.tramo !== q.sala); llevar(g, q.volver.p, q.volver.yaw, q.volver.tramo); g.castillo.tramos.length = q.sala;
  const L = g.lev, queda = (x: { tramo: number }): boolean => x.tramo !== q.sala; L.mundo.podar(fuera); L.discos = L.discos.filter(queda); L.rieles = L.rieles.filter(queda); L.adornos = L.adornos.filter(queda); L.sellos = L.sellos.filter(queda); L.porTramo.length = L.puestos.length = L.rutas.length = q.sala; g.cerca(); g.ev('poda', { tramos: [q.sala] }); g.ev('sello-sale', { yaw: q.volver.yaw });
}
/** Vuelve al comienzo de la sala. Se puede intentar las veces que el reloj aguante. */
function fallar(g: Partida): void { const q = g.prueba!; q.fase = 'lista'; q.n = 0; q.t = 0; q.queda = 0; g.enemigos = g.enemigos.filter((e) => e.tramo !== q.sala); llevar(g, q.ini, 0, q.sala); g.ev('sello-falla', { k: q.k, yaw: 0 }); }
/** Un paso de la prueba. */
export function probar(g: Partida, dt: number): void {
  const q = g.prueba!, j = g.jugador, P = N.prueba; q.t += dt;
  if (q.fase === 'hecha') { if (!g.oferta && !g.debe && q.t > 0.5) salir(g); return; }
  const puerta = g.lev.sellos.find((s) => s.vuelta && s.tramo === q.sala)!; if (q.t > 0.6 && dist(puerta.p, j.pos) < P.cruza) { salir(g); return; }
  if (q.k !== 'cadena' && j.pos.y < q.ini.y - P.piso) { fallar(g); return; }
  if (q.fase === 'lista') { if (dist(j.pos, q.ini) > P.larga) { q.fase = 'va'; q.queda = q.limite; if (q.k === 'cadena') { q.queda = q.limite * 2; brotar(g, 5); } g.ev('sello-va', { k: q.k }); } return; }
  if (q.limite) { q.queda -= dt; if (q.queda <= 0) { fallar(g); return; } }
  if (q.k === 'cadena') { const vivos = g.enemigos.filter((e) => e.tramo === q.sala).length, faltan = q.meta - q.n; if (vivos < Math.min(4, faltan)) brotar(g, Math.min(4, faltan) - vivos); if (q.n >= q.meta) lograr(g); } else if (dist(j.pos, q.altar) < 3) lograr(g);
}
function brotar(g: Partida, n: number): void { const q = g.prueba!, l = g.lev.puestos[q.sala].slice().sort((a, b) => dist(b.p, g.jugador.pos) - dist(a.p, g.jugador.pos)); for (let i = 0; i < n; i++) g.nacer('enjambre', l[(q.n + i) % Math.min(5, l.length)].p, q.sala); }
function lograr(g: Partida): void { const q = g.prueba!; q.fase = 'hecha'; q.t = 0; for (const e of g.enemigos) if (e.tramo === q.sala) e.vida = 0; g.jugador.gracia = 2; g.ofrecer('sello'); g.ev('sello-abre', { p: copia(g.jugador.pos), k: q.k }); }
