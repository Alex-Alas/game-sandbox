// Los tramos de EL TEMPLE: canales, cisternas y esclusas. La marea sube y baja sola; abajo hay túneles con premio, arriba se llega a balcones y rieles.
// Ninguno exige esperar el agua ni tomar un riel: la ruta común siempre está seca o se camina con el agua a la cintura.
import { Obra } from './obra.ts';

type P3 = [number, number, number];
/** Un canal largo con corriente entre dos veredas rotas. */
export function acequia(): Obra {
  const o = new Obra('acequia', 'pasillo');
  o.cascaron(18, -7, 15, 80, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 2 }, { lado: 'e', c: 24, y: 5, w: 14, h: 6 }, { lado: 'o', c: 54, y: 5, w: 14, h: 6 }], 'reja', false).salida(0, 2, 80);
  o.caja(0, -7, 5.5, 16, 7, 9, 'piso').caja(0, -7, 39, 8.4, 2, 58).rampa(0, -5, 57, 0, 0, 68.4, 8, 1).caja(0, -7, 71.5, 16, 7, 7, 'piso').rampa(0, 0, 71, 0, 2, 75, 16, 2).caja(0, -7, 77, 16, 9, 4, 'piso');
  for (const [s, a, b] of [[-1, 10, 26], [-1, 31.5, 46], [-1, 51, 68], [1, 10, 20], [1, 25, 38], [1, 43, 68]]) o.caja(s * 6.1, -7, (a + b) / 2, 3.8, 7, b - a, 'piso');
  o.agua(0, -7, 39, 16, 58, -3.7, -0.35, 15).losa(0, -1.7, 34, 8.4, 5, 0.7).losa(0, -1.7, 50, 8.4, 5, 0.7);
  o.vapor(-6.1, -4, 28.8, 1.8, 11, 3.6, 0, 13).vapor(6.1, -4, 40.5, 1.8, 11, 3.6, 0.5, 13);
  o.losa(-6.8, 6, 40, 2.4, 14, 0.6, 'viga').losa(6.8, 7, 56, 2.4, 14, 0.6, 'viga').correr(8.25, 1, 32, 16, 4.4).correr(-8.25, 1, 60, 14, 4.4);
  o.puesto('suelo', [-6, 0, 20], [6, 0, 33], [-6, 0, 58], [6, 0, 62], [0, 0, 70]).puesto('percha', [-6.8, 6, 40], [6.8, 7, 56]).puesto('aire', [0, 8, 44]).puesto('agua', [0, -4.4, 24], [0, -4.4, 44]);
  o.riel('cadena', [[3.4, 1.2, 9], [3.2, 2.8, 17], [1, 4.8, 28], [-2, 5.6, 40], [0, 5, 52], [2, 3.8, 62], [1, 3.4, 70]], 1, 11);
  return o.disco('tiempo', [0, -4, 34], [-6.8, 7.2, 40]).disco('vida', [0, -4, 50]).ruta([0, 0, 2], [-3, 0, 8.6], [-6.1, 0, 14], [-6.1, 0, 25], [-6.1, 0, 32.6], [-6.1, 0, 45], [-6.1, 0, 52], [-6.1, 0, 60], [-6.1, 0, 67], [-3, 0, 70], [0, 1, 73], [0, 2, 76.5], [0, 2, 79]);
}
/** La cisterna: con la marea alta toda la sala es una pileta; con la baja, un pozo con balsas en el fondo. */
export function cisterna(l = false): Obra {
  const o = new Obra('cisterna', 'sala');
  o.cascaron(60, -9, 28, 60, [{ lado: 's', c: 0, y: 0 }, l ? { lado: 'o', c: 54, y: 8 } : { lado: 'n', c: 0, y: 8 }, { lado: 'e', c: 30, y: 13, w: 24, h: 9 }], 'reja', false); if (l) o.salida(-30, 8, 54, 3); else o.salida(0, 8, 60);
  o.caja(0, -9, 5.5, 58, 9, 9, 'piso').caja(0, -9, 30, 38, 1.5, 40).rampa(0, -1.5, 14, 0, 0, 10, 58, 1).caja(0, -9, 12, 58, 7.4, 4).caja(0, -9, 54.5, 58, 7.5, 9, 'piso'); for (const s of [-1, 1]) o.caja(s * 24, -9, 32, 10, 7.5, 36, 'piso');
  o.agua(0, -9, 34.5, 58, 49, -6.6, -0.45);
  o.prisma(0, -7.5, 30, 7, 7, 10, 10, 10.5).prisma(0, 3, 30, 3, 3, 2, 2, 14).losa(0, 10, 30, 7, 7, 0.8);
  for (const s of [-1, 1]) {
    o.flota(s * 12, -6.5, 22, 5, 5, 6.15).flota(s * 12, -6.5, 40, 5, 5, 6.15).rampa(s * 25, -1.5, 17, s * 25, 3.5, 29, 7).losa(s * 25, 3.5, 34, 8, 11).rampa(s * 25, 3.5, 39, s * 25, 8, 50, 7).prisma(s * 16, -1.5, 52, 3, 3, 2, 2, 7);
    o.losa(s * 26, 14, 30, 5, 10, 0.8).vapor(s * 25, 3.5, 34, 1.8, 12, 4, s > 0 ? 0 : 0.5, 16).puesto('suelo', [s * 24, -1.5, 16], [s * 25, 3.5, 34], [s * 10, 0, 7], [s * 14, 8, 55]).puesto('percha', [s * 26, 14, 30], [s * 3, 3, 27]).puesto('aire', [s * 12, 12, 38]).puesto('agua', [s * 13, -7, 30]);
    o.riel('cadena', [[s * 9, 1.3, 8], [s * 11, 2.6, 16], [s * 12, 5.4, 26], [s * 11, 8.4, 36], [s * 7, 10.4, 45], [s * 3, 10, 52]], s < 0 && !l ? 1 : undefined, 8);
  }
  o.losa(0, 8, 54.6, 58, 9).ancla([0, 23, 20], [0, 23, 42]).anillo('canaleta', [[0, 11.4, 22], [6, 11.4, 24], [8, 11.6, 30], [6, 11.8, 36], [0, 11.8, 38], [-6, 11.8, 36], [-8, 11.6, 30], [-6, 11.4, 24]]);
  return o.disco('tiempo', [0, 11.2, 27.6], [0, -6.4, 44]).disco('vida', [0, -6.4, 16]).cierra().ruta([0, 0, 2], [-9, 0, 7.4], [-20, 0, 8], [-25, -1, 13], [-25, -1.5, 16.4], [-25, 3.5, 30], [-25, 3.5, 38], [-25, 8, 51.4], ...(l ? [[-29, 8, 54]] : [[-14, 8, 55], [0, 8, 55], [0, 8, 59]]) as P3[]);
}
/** Sala de válvulas: chorros de vapor que suben a los balcones y canales cruzados. */
export function valvulas(): Obra {
  const o = new Obra('valvulas', 'sala');
  o.cascaron(48, -5, 30, 52, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 12 }, { lado: 'o', c: 26, y: 15, w: 22, h: 9 }], 'reja', false).salida(0, 12, 52);
  o.caja(0, -5, 6.5, 46, 5, 11, 'piso').caja(0, -5, 45.5, 46, 5, 11, 'piso').caja(0, -5, 26, 46, 2, 28); for (const [x, w] of [[-19.5, 7], [0, 16], [19.5, 7]]) o.caja(x, -5, 26, w, 5, 28, 'piso');
  for (const s of [-1, 1]) {
    o.agua(s * 12, -5, 26, 8, 28, -2.6, -0.35, 13, s).vapor(s * 19.5, 0, 26, 2, 14, 3.4, s > 0 ? 0 : 0.5, 17).rampa(s * 19.5, 0, 34, s * 19.5, 6, 46, 6).losa(s * 19.5, 6, 48.5, 7, 5, 0.9);
    o.losa(s * 20, 11.6, 20, 6, 9, 0.8).losa(s * 12, 6, 18, 6, 6, 0.8).prisma(s * 5, 0, 26, 2.4, 2.4, 1.6, 1.6, 9).puesto('suelo', [s * 14, 0, 8], [s * 19.5, 0, 16], [s * 10, 0, 45], [s * 5, 0, 32]).puesto('percha', [s * 20, 11.6, 20], [s * 12, 6, 18]).puesto('agua', [s * 12, -2.8, 30]).puesto('aire', [s * 10, 13, 30]);
    o.riel('canaleta', [[s * 5, 1.2, 10], [s * 7, 2.8, 16], [s * 8.4, 6, 25], [s * 8, 9.6, 34], [s * 5.4, 13.4, 42], [s * 3, 13.8, 47]], s < 0 ? 1 : undefined, 10);
  }
  o.vapor(0, 0, 26, 2.4, 16, 4.2, 0.25, 19).losa(0, 9, 33, 8, 5, 0.8).losa(-10, 9, 48.5, 13, 5, 0.9).losa(0, 12, 47.4, 12, 8).losa(10, 9, 48.5, 13, 5, 0.9).ancla([0, 25, 18]);
  return o.disco('tiempo', [0, 10.4, 33], [12, -2.2, 22]).disco('vida', [20, 13, 20]).cierra().ruta([0, 0, 2], [-3, 0, 8], [-16, 0, 9], [-19.5, 0, 14], [-21.4, 0, 26], [-19.5, 0, 33], [-19.5, 6, 47.4], [-14.6, 9, 48.6], [-7.6, 9, 48.6], [-3, 12, 48], [0, 12, 49], [0, 12, 51]);
}
/** Esclusas: un pozo que se llena. Se trepa por los descansos, o se espera el agua y se sube nadando. */
export function esclusas(): Obra {
  const o = new Obra('esclusas', 'pozo');
  o.cascaron(26, 0, 42, 26, [{ lado: 's', c: 0, y: 1 }, { lado: 'e', c: 13, y: 28 }, { lado: 'n', c: 0, y: 17, w: 12, h: 8 }], 'reja').salida(13, 28, 13, 1); o.d.entradas[0].p.y = 1;
  o.agua(0, 0, 13, 24, 24, 1.05, 12.4).flota(0, 1.6, 13, 8, 8, 11);
  const L: P3[] = [[-9.4, 4, 6], [-9.4, 7, 13], [-9.4, 10, 20], [0, 13, 21.4], [9.4, 16, 20], [9.4, 19, 13], [9.4, 22, 5.6], [0, 25, 4.6], [-9.4, 28, 6]];
  for (const [x, y, z] of L) { o.losa(x, y, z, 5.4, 5.8, 0.8); o.prisma(x + Math.sign(x) * 1.6, y - 2.6, z, 0.5, 2, 1.8, 4, 1.8, 'viga'); }
  o.losa(-2, 28, 13, 20, 6, 0.9).losa(10, 28, 13, 5, 6, 0.9).vapor(-9.4, 10, 20, 1.8, 13, 3.8, 0.4, 16);
  o.riel('cadena', [[-4.6, 14.2, 19], [-6.4, 15.6, 14], [-5, 17.6, 9], [1, 20, 8.4], [5.6, 22, 12], [3.6, 24, 18.4], [-2, 26.4, 20.6], [-6, 29.4, 17.4]], 5, 10);
  o.puesto('suelo', [-9.4, 10, 20], [9.4, 16, 20], [9.4, 22, 5.6]).puesto('percha', [0, 25, 4.6], [-9.4, 28, 6]).puesto('aire', [2, 21, 13]).puesto('agua', [6, 1.2, 7]);
  return o.disco('tiempo', [9.4, 2.2, 21], [-9.4, 21, 13]).ancla([0, 37, 9]).ruta([0, 1, 2], [-5, 1, 3], ...L, [-6, 28, 13], [4, 28, 13], [12, 28, 13]);
}
/** El acueducto roto: canales en el aire. La corriente lanza por encima de cada hueco. */
export function acueducto(): Obra {
  const o = new Obra('acueducto', 'puente', true);
  o.volumen(-16, -28, 0, 16, 24, 90).salida(0, -2, 90).vacio(0, -23, 45, 32, 90);
  const cauce = (y: number, a: number, b: number): void => { const z = (a + b) / 2, n = b - a; o.caja(0, y - 2.4, z, 9, 1.2, n, 'piso'); for (const s of [-1, 1]) o.caja(s * 4, y - 1.2, z, 1.4, 1.5, n, 'muro'); o.agua(0, y - 1.3, z, 6.6, n, y - 0.35, y - 0.35, 17); for (const q of [a + 3, b - 3]) o.prisma(0, y - 24, q, 5, 2.4, 7, 2.2, 21.6, 'pieza'); };
  o.losa(0, 0, 4, 12, 8, 1.4); cauce(0, 8, 32); cauce(-2, 41, 61); o.losa(0, -2, 80, 13, 20, 1.4).prisma(0, -26, 80, 6, 6, 11, 16, 22.6);
  o.losa(-6.2, 0, 34, 4, 4, 0.8).prisma(-6.2, -9, 34, 0.6, 0.6, 3, 3, 8.2, 'viga').losa(0, -1.6, 37.4, 4.6, 3.6, 0.8).prisma(0, -11, 37.4, 0.6, 0.6, 3.6, 3, 8.6, 'viga').losa(3.4, -1.4, 65.6, 6, 5.4, 0.8).prisma(4, -11, 65.6, 0.6, 0.6, 3.6, 3.6, 8.8, 'viga');
  for (const [z, y] of [[14, 0], [27, 0], [46, -2], [57, -2]]) { for (const s of [-1, 1]) o.prisma(s * 5.6, y - 2, z, 1.6, 2, 1, 1.4, 12, 'pieza'); o.caja(0, y + 9.4, z, 12.4, 1.1, 1.6, 'viga'); }
  o.vapor(5, -1.4, 65.6, 1.2, 12, 3.6, 0, 16).losa(11, 7, 62, 6, 7, 0.9).prisma(11, -6, 62, 0.8, 0.8, 5, 5, 12.1, 'viga').ancla([0, 13, 36], [0, 12, 66]);
  o.puesto('suelo', [-2, 0, 6], [0, -2, 74], [4, -2, 82], [-4, -2, 84]).puesto('percha', [10, 7, 62], [0, 10.5, 27], [0, 8.5, 46]).puesto('aire', [-9, 9, 36], [9, 10, 48]).puesto('agua', [0, -1, 24], [0, -3, 50]);
  o.riel('filo', [[5, 1.3, 6], [8.6, 3, 15], [9.4, 5.4, 27], [8.6, 6.4, 39], [8, 4.6, 50], [7.4, 3.6, 57], [4.6, 1.8, 65], [2.6, 0, 74]], 0, 11);
  return o.disco('tiempo', [0, 11.8, 27], [10, 8.4, 62]).ruta([0, 0, 2], [0, 0, 7], [0, -0.8, 14], [0, -0.8, 24], [0, -0.8, 31], [0, -1.6, 37.4], [0, -2.8, 43], [0, -2.8, 52], [1, -2.8, 59], [2, -1.4, 65.2], [1, -2, 71.6], [0, -2, 80], [0, -2, 89]);
}
/** Sumidero: un caño que traga. Se baja deslizando sobre el agua. */
export function sumidero(): Obra {
  const o = new Obra('sumidero', 'ducto');
  o.volumen(-5, -20, 0, 5, 8, 58).salida(0, -14, 58).caja(-4.5, -20, 29, 1, 28, 58).caja(4.5, -20, 29, 1, 28, 58);
  for (const [z0, y0, z1, y1] of [[0, 0, 7, 0], [7, 0, 21, -8], [21, -8, 34, -8], [34, -8, 45, -14], [45, -14, 58, -14]]) { o.rampa(0, y0, z0, 0, y1, z1, 8); o.rampa(0, y0 + 7, z0, 0, y1 + 7, z1, 8, 0.8, 'muro'); }
  o.caja(0, 5.5, 0.5, 8, 2.5, 1).caja(0, -8.5, 57.5, 8, 3, 1).agua(0, -8, 27.5, 8, 14, -7.6, -6.9, 18).agua(0, -14, 50, 8, 11, -13.6, -12.9, 16);
  o.vapor(-2, -8, 30, 1.4, 5, 3, 0, 9).vapor(2, -14, 49, 1.4, 5, 3, 0.5, 9); for (const z of [14, 28, 50]) o.adorno('ventana', 3.95, z < 20 ? 1 : z < 40 ? -4 : -10, z, 0.12, 2, 1);
  o.puesto('suelo', [2, -8, 31], [0, -14, 47]).puesto('agua', [0, -7.9, 25]);
  return o.disco('tiempo', [0, -9.8, 40]).ruta([0, 0, 2], [0, 0, 7], [0, -8, 22], [1.6, -8, 30], [0, -8, 33.6], [0, -14, 46], [-1.6, -14, 50], [0, -14, 57]);
}
/** El rebosadero: piletas que se vuelcan una en la otra, hacia abajo y por fuera del castillo. */
export function rebosadero(): Obra {
  const o = new Obra('rebosadero', 'caida', true);
  o.volumen(-15, -52, 0, 15, 20, 88).salida(0, -34, 88).vacio(0, -47, 44, 30, 88);
  const pileta = (x: number, y: number, a: number, b: number, w: number): void => { const z = (a + b) / 2; o.caja(x, y - 2.6, z, w, 1.6, b - a, 'piso'); for (const s of [-1, 1]) o.caja(x + s * (w / 2 - 0.4), y - 1, z, 0.8, 1.5, b - a, 'muro'); o.agua(x, y - 1.2, z, w - 1.6, b - a, y - 0.2, y - 0.2, 17); o.prisma(x, y - 14.6, z, 2, 2, w * 0.8, (b - a) * 0.8, 12); };
  o.losa(0, 0, 5, 12, 10, 1.4).prisma(0, -13, 5, 2, 2, 9, 8, 11.6).rampa(0, 0, 9.6, 0, -8, 24, 9); pileta(0, -8, 23.6, 37, 11); pileta(-3, -17, 41, 55, 11); pileta(3, -26, 59, 71, 11); o.losa(0, -34, 81, 13, 14, 1.4).prisma(0, -48, 81, 3, 3, 10, 11, 12.6);
  for (const s of [-1, 1]) o.prisma(s * 11, -52, 30, 4, 5, 0.6, 0.8, 58).prisma(s * 11.6, -52, 66, 4, 5, 0.6, 0.8, 34);
  o.losa(8.6, -12, 48, 5, 6, 0.9).prisma(8.6, -24, 48, 0.6, 0.6, 4, 5, 11.1, 'viga').ancla([0, 4, 40], [0, -10, 58]);
  o.puesto('suelo', [3, 0, 7], [-4, -34, 78], [4, -34, 84]).puesto('percha', [8.6, -12, 48]).puesto('aire', [8, 0, 32], [-9, -12, 60]).puesto('agua', [0, -8.8, 32], [-3, -17.8, 50]);
  o.riel('filo', [[4.4, 1.2, 7], [6.6, -2, 17], [7, -6.4, 28], [5.6, -10.6, 40], [4.6, -15, 51], [7, -21, 62], [9.8, -27, 71], [5, -32, 79]], 1, 11);
  return o.disco('tiempo', [0, -4, 18], [8.6, -10.8, 48]).ruta([0, 0, 2], [0, 0, 9], [0, -8, 23.4], [0, -9, 28], [0, -9, 36.4], [-3, -18, 43], [-3, -18, 54.4], [2, -27, 61.4], [3, -27, 70.4], [0, -34, 76.4], [0, -34, 82], [0, -34, 87]);
}
