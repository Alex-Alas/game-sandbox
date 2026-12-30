// Las subidas: lo que hay entre una pelea y la siguiente con el mismo jefe. Cuatro maneras de trepar, y ninguna es una escalera:
// un andamio que zigzaguea, un barrio de azoteas, islas sueltas en espiral y una chimenea con tiro. El jefe va adelante, tirando cosas (asalto.ts).
import { Obra } from './obra.ts';
import type { Ficha } from './tramos.ts';
import type { Region } from './obra.ts';
import { v3 } from './vec.ts';

type P3 = [number, number, number];
const T: Region[] = ['fragua', 'viento', 'temple', 'filo'], TAU = Math.PI * 2;
/** Un camino de plataformas: cada hueco pide salto doble con margen (menos de 4 m de borde a borde y hasta 2,2 de alto). */
function camino(o: Obra, ps: P3[], medio: number): void { for (let i = 1; i < ps.length; i++) { const [a, b] = [ps[i - 1], ps[i]], l = Math.hypot(b[0] - a[0], b[2] - a[2]), u = [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; if (i % 3 === 1 && l - 2 * medio > 2) (o.d.retos ??= []).push({ a: v3(a[0] + u[0] * medio, a[1], a[2] + u[1] * medio), b: v3(b[0] - u[0] * medio, b[1], b[2] - u[1] * medio), w: medio * 1.4 }); } }
const cerco = (o: Obra, y: number, z: number, w: number): void => { for (const s of [-1, 1]) o.caja(s * 4.2, y, z, 2.4, 7.2, 1.2, 'muro').caja(s * (w / 4 + 2.7), y, z, w / 2 - 5.4, 16, 0.4, 'invisible'); o.caja(0, y + 5.5, z, 6, 1.7, 1.2, 'muro').caja(0, y + 7.2, z, 10.8, 9, 0.4, 'invisible'); };

/** El andamio de los carteles: tablones de lado a lado, caños y lonas tensas donde se rebota. */
export function andamio(): Obra {
  const o = new Obra('andamio', 'puente', true); o.volumen(-20, -24, 0, 20, 46, 84).salida(0, 22, 84).losa(0, 0, 6, 18, 12, 1.4).vacio(0, -20, 42, 40, 84); const ps: P3[] = [];
  for (let k = 0; k < 9; k++) { const s = k % 2 ? 1 : -1, z = 17 + k * 6, y = 2.2 * (k + 1); ps.push([s * 6, y, z]); o.losa(s * 6, y, z, 9, 8, 0.5); for (const x of [-1, 1]) for (const w of [-1, 1]) o.prisma(s * 6 + x * 4.2, -20, z + w * 3.7, 0.5, 0.5, 0.4, 0.4, 20 + y + (k % 3 ? 0 : 5), 'viga'); o.caja(s * 6, y - 3.4, z - 3.8, 9, 0.35, 0.35, 'viga').puesto(k % 3 === 2 ? 'percha' : 'suelo', [s * 7.5, y, z + 1.5]); }
  o.losa(0, 22, 77, 20, 14, 1.4).caja(0, -20, 78, 8, 40.6, 8, 'pieza'); camino(o, [[0, 0, 8], ...ps, [0, 22, 74]], 4.2); cerco(o, 22, 83.4, 34);
  o.correr(-14.6, 5, 38, 16, 6).correr(14.6, 11, 52, 16, 6).tambor(9, 1.2, 9.4, 1.9, 17).riel('cadena', [[-12, 8, 33], [-14, 13, 44], [-12.6, 18.6, 56], [-11.6, 23.4, 66]]).puesto('suelo', [5, 22, 76], [-5, 22, 77]).puesto('aire', [0, 14, 34], [0, 21, 54], [10, 27, 68]);
  return o.ancla([0, 19, 38], [0, 27, 62]).disco('tiempo', [-6, 7.8, 29], [6, 18.8, 59], [0, 23.4, 74]).disco('vida', [6, 14.4, 47], [-6, 21, 65]).ruta([0, 0, 2], [0, 0, 9], ...ps, [0, 22, 74], [0, 22, 83]);
}
/** El barrio colgado: azoteas a distinta altura, tanques de agua y toldos. */
export function barriada(): Obra {
  const o = new Obra('barriada', 'pasillo', true); o.d.paisaje = 'pueblo'; o.volumen(-24, -24, 0, 24, 48, 90).salida(0, 22, 90).losa(0, 0, 7, 20, 14, 1.4).vacio(0, -20, 45, 48, 90); const ps: P3[] = [], X = [7, 0, -8, -3, 6, 8, -1, -8];
  X.forEach((x, k) => { const y = 2.2 * (k + 1), z = 21 + k * 7.6; ps.push([x, y, z]); o.caja(x, y - 14, z, 9.4, 14, 7, 'muro').caja(x, y - 0.35, z, 10, 0.35, 7.5, 'piso'); if (k % 2) o.caja(x + 3, y, z + 1.8, 1.8, 1.3, 1.8, 'pieza'); else o.adorno('farol', x - 3.8, y, z - 2, 1, 3.4, 1); if (k % 3 === 0) o.adorno('banderines', x, y + 6, z, 14, 1, 1); o.puesto(k % 3 === 1 ? 'percha' : 'suelo', [x - 1.5, y, z + 1]); });
  for (const [x, y, z, h] of [[-17, 1, 24, 18], [18, 6, 38, 20], [-18, 10, 56, 22], [17, 14, 70, 24]] as const) { o.caja(x, y - 18, z, 9, h + 6, 10, 'muro'); o.casco([[x - 5.2, y + h - 12, z - 5.6], [x + 5.2, y + h - 12, z - 5.6], [x - 5.2, y + h - 12, z + 5.6], [x + 5.2, y + h - 12, z + 5.6], [x, y + h - 8, z - 5.6], [x, y + h - 8, z + 5.6]], 'pieza'); }
  o.losa(0, 19.8, 81.6, 22, 11, 1.4).rampa(0, 19.8, 82, 0, 22, 88, 9).losa(0, 22, 88.8, 10, 2.4, 1.4); camino(o, [[0, 0, 10], ...ps, [0, 19.8, 79]], 3.9); cerco(o, 22, 89.4, 40);
  o.correr(12.6, 8, 48, 14, 5).riel('cadena', [[1.4, 9.6, 41], [1, 15, 51], [0, 19.6, 63], [0, 23.4, 76]]).puesto('suelo', [5, 19.8, 80], [-5, 19.8, 81]).puesto('aire', [0, 12, 32], [2, 19, 52], [-4, 26, 70]);
  return o.ancla([0, 17, 38], [0, 26, 62]).disco('tiempo', [0, 5.8, 28.6], [8, 14.6, 59], [0, 21.2, 80]).disco('vida', [-8, 8, 36.2], [-8, 19, 74.2]).ruta([0, 0, 2], [0, 0, 11], ...ps, [0, 19.8, 78.6], [0, 21.4, 86], [0, 22, 89.4]);
}
/** Islas en espiral alrededor de una columna partida: siempre se ve hacia dónde se sube. */
export function remolino(): Obra {
  const o = new Obra('remolino', 'pozo', true); o.d.paisaje = 'islas'; o.volumen(-24, -26, 0, 24, 48, 56).salida(0, 22.4, 56).losa(0, 0, 4.5, 11, 9, 1.4).vacio(0, -22, 28, 48, 56); const ps: P3[] = [], N = 14;
  const isla = (x: number, y: number, z: number, r: number): void => { const aro = (R: number, h: number): P3[] => Array.from({ length: 8 }, (_, k): P3 => { const a = ((k + 0.5) / 8) * TAU; return [x + Math.sin(a) * R, h, z + Math.cos(a) * R]; }); o.casco([...aro(r, y), ...aro(r * 0.95, y - 1.1)], 'piso').casco([...aro(r * 0.86, y - 1.1), [x, y - 6, z]], 'pieza'); };
  for (let k = 0; k < N; k++) { const a = Math.PI + 0.62 + k * 0.65, y = 1.6 * (k + 1), x = Math.sin(a) * 15.6, z = 27 + Math.cos(a) * 15.6; ps.push([x, y, z]); isla(x, y, z, 3.7); o.puesto(k % 3 === 1 ? 'percha' : 'suelo', [x, y, z]); if (k % 4 === 2) o.adorno('arbol', x + 1.6, y, z + 1.2, 2, 5, 2); }
  o.prisma(0, -22, 28, 6, 6, 4.4, 4.4, 30, 'pieza').prisma(0, 13, 28, 4, 4, 5.6, 5.6, 14, 'pieza'); o.losa(0, 22.4, 51.4, 9, 9, 1.4); camino(o, [[0, 0, 6], ...ps], 3.4); cerco(o, 22.4, 55.4, 40);
  o.viento(0, -14, 18, 5, 12, 5, 15).riel('cadena', [[9.4, 9, 24], [9, 14, 33], [0, 18, 37], [-8.6, 22, 32], [-7, 25, 43]]).puesto('suelo', [0, 22.4, 51]).puesto('aire', [8, 12, 28], [-9, 20, 28], [0, 30, 40]);
  return o.ancla([0, 30, 30], [10, 20, 18]).disco('tiempo', [ps[2][0], ps[2][1] + 1.2, ps[2][2]], [ps[8][0], ps[8][1] + 1.2, ps[8][2]], [0, 23.6, 51]).disco('vida', [ps[5][0], ps[5][1] + 1.2, ps[5][2]]).ruta([0, 0, 1], [0, 0, 7], ...ps, [0, 22.4, 50], [0, 22.4, 55.4]);
}
/** La chimenea del palacio: cornisas pegadas al muro y, por el medio, el tiro que empuja para arriba. */
export function tiraje(): Obra {
  const o = new Obra('tiraje', 'pozo'); o.cascaron(40, -2, 46, 40, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 24 }], 'reja', false).salida(0, 24, 40).caja(0, -2, 20, 38, 2, 38, 'piso'); const ps: P3[] = [], N = 11;
  for (let k = 0; k < N; k++) { const a = Math.PI + 0.6 + k * 0.6, m = 13.4 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), y = 2.1 * (k + 1), x = Math.sin(a) * Math.min(m, 15.4), z = 20 + Math.cos(a) * Math.min(m, 15.4); ps.push([x, y, z]); o.losa(x, y, z, 6.4, 6.4, 0.8).adorno('cadena', x, y, z, 0, 44 - y, 0).puesto(k % 3 === 2 ? 'percha' : 'suelo', [x, y, z]); }
  o.losa(0, 24, 35.4, 14, 7.2, 1); camino(o, [[0, 0, 5], ...ps, [0, 24, 34]], 3.2);
  o.viento(0, 0.2, 20, 6, 15, 6, 16).viento(0, 15.2, 20, 5, 26, 5, 11).vapor(-9, 0, 20, 2, 9, 4, 0, 16).vapor(9, 0, 20, 2, 9, 4, 0.5, 16).puesto('suelo', [-8, 0, 28], [8, 0, 28], [0, 0, 31], [4, 24, 35]).puesto('aire', [-6, 12, 20], [6, 20, 20], [0, 28, 24]);
  return o.ancla([0, 34, 20], [0, 18, 12]).disco('tiempo', [ps[3][0], ps[3][1] + 1.2, ps[3][2]], [ps[8][0], ps[8][1] + 1.2, ps[8][2]], [0, 25.4, 34]).disco('vida', [ps[6][0], ps[6][1] + 1.2, ps[6][2]], [0, 1.4, 34]).ruta([0, 0, 2], [0, 0, 6], ...ps, [0, 24, 34], [0, 24, 39]);
}
export const SUBIDAS: Ficha[] = [{ id: 'andamio', regiones: T, hacer: andamio }, { id: 'barriada', regiones: T, hacer: barriada }, { id: 'remolino', regiones: T, hacer: remolino }, { id: 'tiraje', regiones: T, hacer: tiraje }];
