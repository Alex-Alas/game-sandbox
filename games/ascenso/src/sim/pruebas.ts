// Las tres salas selladas: lava abajo y dos caminos arriba, tres rieles contra el reloj, y un ruedo para matar sin pausa.
import { Obra } from './obra.ts';

const altar = (o: Obra, y: number, z: number): Obra => { for (const s of [-1, 1]) o.prisma(s * 4.6, y, z + 2, 1.5, 1.5, 0.5, 0.5, 6.5); return o.adorno('brasa', 0, y + 0.1, z + 3.4, 5, 0.2, 0.5); };
/** Losas que se quiebran al pisarlas; quien sabe, va por la pared y el riel sin tocarlas. */
export function selloAire(): Obra {
  const o = new Obra('selloAire', 'sala');
  o.cascaron(26, -2, 24, 66, [], 'reja').fundido(0, 0.4, 33, 24, 64).losa(0, 6, 4.6, 14, 7.2, 1.2);
  for (const [x, y, z] of [[-3.4, 6.6, 13.6], [3, 7.2, 20.8], [-3, 7.9, 28.2], [2.8, 8.6, 35.8], [-2.4, 9.3, 43.4]]) o.fragil(x, y, z, 4.4, 4.4);
  o.correr(11.6, 5.5, 22, 22, 6).correr(-11.6, 7, 40, 18, 6).riel('cadena', [[8, 8.4, 33], [9.4, 9, 39], [7, 9.6, 46], [3, 10.4, 51]]).losa(0, 10, 56, 16, 14, 1.4).adorno('ventana', 0, 17, 64.6, 8, 6, 0.3);
  return altar(o, 10, 58).disco('tiempo', [-9.5, 11, 40]).ruta([0, 6, 4], [0, 6, 7.6], [-3.4, 6.6, 13.6], [3, 7.2, 20.8], [-3, 7.9, 28.2], [2.8, 8.6, 35.8], [-2.4, 9.3, 43.4], [0, 10, 51], [0, 10, 58]);
}
/** Tres rieles con dos descansos. La hoja no espera. */
export function selloRiel(): Obra {
  const o = new Obra('selloRiel', 'sala');
  o.cascaron(30, -2, 26, 98, [], 'reja').fundido(0, 0.4, 49, 28, 96).losa(0, 6, 4.6, 14, 7.2, 1.2).losa(-4, 8, 38, 6, 6, 1).losa(4, 10, 67, 6, 6, 1);
  o.riel('cadena', [[0, 6.4, 7.4], [4, 7.4, 14], [6.4, 8.6, 22], [1, 8.8, 30], [-4, 8.4, 35.6]], 1, 2).riel('canaleta', [[-4, 8.4, 40.4], [-9, 9.4, 47], [-7, 10.6, 55], [0, 10.8, 61], [4, 10.4, 64.6]], 2, 3).riel('filo', [[4, 10.4, 69.4], [9, 11.4, 74], [5, 12.4, 80], [0, 12.2, 85]], 3, 4);
  for (const [x, z] of [[-9, 20], [9, 34], [9, 52], [-9, 66], [-8, 82]]) o.prisma(x, -2, z, 3.4, 3.4, 1.4, 1.4, 21);
  return altar(o.losa(0, 11, 89, 16, 12, 1.4).adorno('ventana', 0, 18, 96.6, 8, 6, 0.3), 11, 90).ruta([0, 6, 4], [0, 6, 7], [-4, 8, 38], [4, 10, 67], [0, 11, 85], [0, 11, 90]);
}
/** Un ruedo con pilares y repechos: entran de a cuatro. */
export function selloCadena(): Obra {
  const o = new Obra('selloCadena', 'sala');
  o.cascaron(44, -1, 20, 48, [], 'reja'); for (const s of [-1, 1]) { o.prisma(s * 9, 0, 17, 3.4, 3.4, 2, 2, 12).prisma(s * 9, 0, 33, 3.4, 3.4, 2, 2, 12).losa(s * 17.5, 5, 25, 7, 20, 0.9).rampa(s * 17.5, 0, 6, s * 17.5, 5, 15.2, 5).correr(s * 20.6, 6.5, 25, 20, 5); o.puesto('suelo', [s * 14, 0, 38], [s * 5, 0, 41], [s * 4, 0, 27], [s * 14, 0, 26]); }
  return o.adorno('ventana', 0, 12, 46.6, 10, 5, 0.3).adorno('brasa', 0, 0.1, 45.4, 10, 0.2, 0.6).disco('vida', [0, 1.2, 40]).ruta([0, 0, 4.5], [0, 0, 12], [0, 0, 25], [0, 0, 38]);
}
