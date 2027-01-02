// El laboratorio: una sala grande sin reloj donde se prueba todo. Trae un ejemplo de cada cosa que ayuda a moverse y lugar de sobra para pelear.
import type { Castillo, Colocado } from './castillo.ts';
import { NEUTRO } from './objetos.ts';
import type { Clave } from './enemigos.ts';
import { VOLADOR } from './enemigos.ts';
import { Obra } from './obra.ts';
import type { Partida } from './partida.ts';
import { dist, v3, type V3 } from './vec.ts';

export const LARGO = 74;
export function laboratorio(): Obra {
  const o = new Obra('laboratorio', 'sala'); o.cascaron(66, -1, 26, LARGO, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 0 }], 'reja').salida(0, 0, LARGO).caja(0, 0, LARGO + 0.6, 7, 6, 0.4, 'invisible');
  // a la izquierda se corre por las paredes y se trepa; a la derecha se rebota; arriba, el riel da toda la vuelta
  o.correr(-32.2, 0.4, 22, 26, 7).correr(-24, 0.4, 30, 18, 6).losa(-28, 7, 46, 9, 9, 0.8).losa(-27, 12, 60, 11, 10, 0.8).tambor(20, 0.9, 16, 2.4, 19).tambor(27, 0.9, 34, 2.4, 22).losa(27, 9, 24, 9, 8, 0.8).losa(26, 14.4, 44, 10, 10, 0.8).losa(24, 5, 60, 12, 10, 0.8).viento(12, 0, 64, 5, 17, 5, 15);
  o.anillo('cadena', [[0, 8, 10], [16, 9, 13], [20.5, 11, 30], [18, 13.5, 50], [10, 12, 59], [-10, 12, 60], [-19.5, 10.5, 50], [-20, 9, 30], [-15, 8, 13]]).riel('cadena', [[-10, 1, 8], [-15, 3.4, 18], [-14.6, 6.6, 34], [-11, 7.6, 46]]).barra(0, 6.4, 50, 6).barra(0, 8.4, 57, 6);
  for (const s of [-1, 1]) o.prisma(s * 11, 0, 24, 3, 3, 2.2, 2.2, 5).caja(s * 7, 0, 46, 4, 1.2, 1.6, 'pieza');
  return o.puesto('suelo', [0, 0, 34], [-6, 0, 30], [6, 0, 30], [-8, 0, 40], [8, 0, 40], [0, 0, 44], [-4, 0, 38], [4, 0, 26], [-14, 0, 56], [14, 0, 50]).puesto('percha', [-28, 7, 46], [27, 9, 24], [24, 5, 60]).puesto('aire', [0, 11, 36], [-9, 12, 30], [9, 12, 42]).ancla([0, 21, 24], [0, 21, 46], [-18, 20, 60]).disco('tiempo', [26, 15.8, 44], [-27, 13.4, 60]).disco('vida', [24, 6.4, 60]).ruta([0, 0, 3], [0, 0, 16], [0, 0, 36], [0, 0, 60], [0, 0, LARGO - 2]);
}
/** El laboratorio solo, para entrar desde el museo o al cambiar de personaje. */
export function solo(): Castillo { const dato = laboratorio().d, c: Colocado = { i: 0, id: 'laboratorio', dato, region: 'fragua', paso: 0, rama: -1, o: v3(), q: 0, espejo: false, vols: dato.volumenes }; return { semilla: 5, tramos: [c], pasos: [[0]], subida: 0, huella: [] }; }
/** Pone un enemigo a la vista, en un lugar que le sirva. Devuelve si había lugar. */
export function invocar(g: Partida, k: Clave, tope = 12): boolean {
  if (NEUTRO.has(k) || g.rivales.length >= tope) return false; const va = k === 'rondana' ? 'riel' : VOLADOR.has(k) ? 'aire' : 'suelo', j = g.jugador.pos, l = (g.lev.puestos[g.tramo] ?? []).filter((p) => p.k === va && dist(p.p, j) > 7 && (va === 'riel' || g.rivales.every((e) => dist(e.pos, p.p) > 2))).sort((a, b) => dist(a.p, j) - dist(b.p, j)); if (!l.length) return false; g.nacer(k, { ...l[0].p }, g.tramo, 0, 1); return true;
}
/** ¿Está esperando en la puerta del fondo? Ahí se junta el grupo para salir. */
export const enPuerta = (g: Partida, p: V3): boolean => { const o = g.castillo.tramos[g.tramo].o; return p.z - o.z > LARGO - 9 && Math.abs(p.x - o.x) < 7 && p.y - o.y < 6; };
/** ¿Se está cruzando la puerta del fondo? */
export const alFondo = (g: Partida): boolean => { const c = g.castillo.tramos[g.tramo]; return c?.id === 'laboratorio' && g.jugador.pos.z - c.o.z > LARGO - 1.6 && Math.abs(g.jugador.pos.x - c.o.x) < 3.4; };
