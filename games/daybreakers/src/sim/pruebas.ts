// Las tres salas selladas. En las de moverse no hay camino seguro: rombos de luz que se cruzan en orden, cada uno con sus segundos, y un golpe o una caída apaga una vela.
import { Obra } from './obra.ts';

const altar = (o: Obra, y: number, z: number): Obra => { for (const s of [-1, 1]) o.prisma(s * 4.6, y, z + 2, 1.5, 1.5, 0.5, 0.5, 6.5); return o.adorno('brasa', 0, y + 0.1, z + 3.4, 5, 0.2, 0.5); };
/** De pared en pared sobre la lava: dos losas que se quiebran, tres muros para correr, otra losa y una hoja que guarda la llegada. */
export function selloAire(): Obra {
  const o = new Obra('selloAire', 'sala');
  o.cascaron(26, -2, 30, 104, [], 'reja').fundido(0, 0.4, 52, 24, 102).losa(0, 6, 4.6, 14, 7.2, 1.2);
  o.fragil(-4, 7, 15.5, 3.4, 3.4).fragil(3.5, 8.6, 23, 3.4, 3.4);
  o.correr(11.6, 7, 34, 18, 7).correr(0, 9.5, 51, 14, 8).correr(11.6, 11, 66, 16, 8).fragil(3, 14.5, 79, 3.6, 3.6);
  o.cuchilla(0, 23.5, 85.5, 'z', 7.6, 2.1, 0, 1.05).losa(0, 15, 95, 16, 12, 1.4);
  return altar(o, 15, 97).rombo([3.5, 10, 23, 3.2], [10.7, 11.5, 36, 2.4], [0.9, 14, 51, 2.2], [10.7, 15.5, 66, 2.1], [3, 16, 79, 2.7], [0, 16.4, 96, 2.7]).ruta([0, 6, 4], [0, 6, 7.6], [-4, 7, 15.5], [3.5, 8.6, 23], [3, 14.5, 79], [0, 15, 90], [0, 15, 97]);
}
/** Cuatro rieles que se cortan antes de llegar: hay que saltar del uno al otro, cruzar un vacío a toda carrera y pasar entre dos hojas. */
export function selloRiel(): Obra {
  const o = new Obra('selloRiel', 'sala');
  o.cascaron(30, -2, 34, 126, [], 'reja').fundido(0, 0.4, 63, 28, 124).losa(0, 6, 4.6, 14, 7.2, 1.2);
  o.riel('cadena', [[0, 6.4, 7.6], [-0.4, 6.9, 13], [-3.6, 7.7, 20], [-5.5, 8, 27], [-5.5, 8.2, 35]]).riel('canaleta', [[0.5, 8.6, 27], [0.5, 9, 38], [0.5, 9.4, 51]]).riel('cadena', [[6.5, 9.8, 43], [6.8, 10.2, 54], [4, 10.6, 62], [1.5, 10.8, 68]]).riel('filo', [[0, 10.4, 78], [-1.5, 11, 86], [-6, 12.4, 94], [-6.5, 14, 101], [-2, 15.6, 107], [1, 16.4, 111]]);
  for (const [x, z] of [[-10, 24], [10, 34], [-9, 50], [11, 70], [9, 92]]) o.prisma(x, -2, z, 3.4, 3.4, 1.4, 1.4, 24);
  o.cuchilla(-2, 21.6, 88, 'z', 9.4, 2.3, 0, 1.1).cuchilla(-5.6, 25, 103, 'z', 9.6, 2.3, 1.9, 1.1);
  return altar(o.losa(0, 16, 117.5, 16, 12, 1.4), 16, 119).rombo([-5.5, 9.4, 25, 2.4], [0.5, 10.4, 42, 1.8], [6.6, 11.4, 56, 1.5], [0.4, 13, 74.5, 1.7], [-6.3, 14, 96, 2.2], [0, 17.4, 118, 3.2]).ruta([0, 6, 4], [0, 6, 7], [0, 16, 113], [0, 16, 119]);
}
/** Un ruedo con pilares y repechos: entran de a cuatro, y cada vez hay que llegar antes al que sigue. */
export function selloCadena(): Obra {
  const o = new Obra('selloCadena', 'sala');
  o.cascaron(44, -1, 20, 48, [], 'reja'); for (const s of [-1, 1]) { o.prisma(s * 9, 0, 17, 3.4, 3.4, 2, 2, 12).prisma(s * 9, 0, 33, 3.4, 3.4, 2, 2, 12).losa(s * 17.5, 5, 25, 7, 20, 0.9).rampa(s * 17.5, 0, 6, s * 17.5, 5, 15.2, 5).correr(s * 20.6, 6.5, 25, 20, 5); o.puesto('suelo', [s * 14, 0, 38], [s * 5, 0, 41], [s * 4, 0, 27], [s * 14, 0, 26]); }
  return o.adorno('brasa', 0, 0.1, 45.4, 10, 0.2, 0.6).ruta([0, 0, 4.5], [0, 0, 12], [0, 0, 25], [0, 0, 38]);
}
