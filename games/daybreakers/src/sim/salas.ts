// Cuatro salas de taller, una por oficio: el crisol de la fogonera, el órgano del relojero, la noria del temple y el telar de la hilandera.
// Se pelean en vertical: el piso siempre alcanza, pero lo bueno está en los rieles y los balcones.
import { Obra } from './obra.ts';

/** Un crisol enorme colgado sobre su pozo de colada. Dos rampas lo rodean y un riel sin fin le da la vuelta. */
export function crisol(): Obra {
  const o = new Obra('crisol', 'sala');
  o.cascaron(56, -4, 34, 58, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 12 }], 'reja', false).salida(0, 12, 58);
  o.caja(0, -4, 10, 54, 4, 18, 'piso').caja(0, -4, 46, 54, 4, 22, 'piso').caja(-18, -4, 27, 18, 4, 16, 'piso').caja(18, -4, 27, 18, 4, 16, 'piso').caja(0, -4, 27, 18, 1.4, 16).fundido(0, -1.1, 27, 18, 16);
  o.prisma(0, 7, 27, 5, 5, 11, 11, 5).prisma(0, 12, 27, 11, 11, 9.5, 9.5, 4).adorno('brasa', 0, 16.2, 27, 4, 1, 4); // la panza y la boca del crisol
  for (const [x, z] of [[-4.4, 22.6], [4.4, 22.6], [-4.4, 31.4], [4.4, 31.4]] as const) o.adorno('cadena', x, 15.4, z, 0, 17.6, 0);
  for (const s of [-1, 1]) {
    o.rampa(s * 22.5, 0, 9, s * 22.5, 6, 25, 8).losa(s * 22.5, 6, 34, 8, 18).rampa(s * 22.5, 6, 42.6, s * 22.5, 12, 53, 8).losa(s * 17, 12, 53.2, 19, 7);
    o.losa(s * 12.5, 8.4, 27, 4.6, 7, 0.8).adorno('cadena', s * 12.5, 8.4, 27, 0, 24, 0).prisma(s * 11, 0, 42, 3.4, 3.4, 2.4, 2.4, 7).prisma(s * 13, 0, 13, 3, 3, 2, 2, 5);
    o.losa(s * 24.5, 18, 27, 5, 12, 0.8).viento(s * 15, 0.5, 47.5, 4.4, 17, 4.4, 14);
    o.puesto('suelo', [s * 9, 0, 14], [s * 16, 0, 37], [s * 22.5, 6, 33], [s * 7, 0, 47], [s * 12, 12, 53]).puesto('percha', [s * 24.5, 18, 27], [s * 12.5, 8.4, 27], [s * 22.5, 6, 38]);
  }
  // debajo del balcón, donde se cuela: el horno contra el muro con su tiro, los moldes todavía al rojo y un tambor que llega a la cadena
  for (const s of [-1, 1]) o.caja(s * 4, 0, 54.9, 3, 5.6, 4.2, 'pieza').prisma(s * 3.35, 0, 52.6, 1.5, 1, 1.2, 0.8, 2.2, 'viga'); // las jambas, con sus basas
  o.caja(0, 4.5, 54.9, 5, 1.1, 4.2, 'pieza').caja(0, 0, 54.6, 5, 0.7, 3.6, 'pieza').caja(0, 0, 56.7, 5, 4.5, 0.6, 'viga').caja(0, 5.6, 54.7, 12, 0.6, 4.8, 'viga').prisma(0, 6.2, 54.9, 9, 4.2, 3.6, 2.8, 4.9, 'pieza'); // dintel, solera, fondo tiznado, repisa y campana
  for (let i = 0; i < 9; i++) { const c = (r: number, k: number, z: number): [number, number, number] => { const a = -Math.PI / 2 + (k / 9) * Math.PI; return [Math.sin(a) * r, 2.2 + Math.cos(a) * r, z]; }, R = i === 4 ? 3.7 : 3.35; o.casco([52.35, 53.4].flatMap((z) => [c(2.3, i + 0.03, z), c(2.3, i + 0.97, z), c(R, i + 0.03, z), c(R, i + 0.97, z)]), 'viga'); } // el arco, dovela por dovela, con su clave
  o.adorno('brasa', 0, 0.72, 54.9, 4.7, 0.16, 2.9, 0, 'horno'); for (const [x, z, k] of [[-1.5, 54.4, 0.8], [-0.4, 55.3, 1.15], [0.8, 54.5, 0.9], [1.6, 55.4, 0.7], [0.2, 53.9, 0.55]]) o.prisma(x, 0.7, z, k * 1.1, k, k * 0.5, k * 0.45, k * 0.75, 'viga'); // la cama de brasas y el carbón
  o.prisma(0, 0, 49.6, 1.5, 1.1, 1, 0.8, 0.8, 'viga').prisma(0, 0.8, 49.6, 1.1, 0.8, 2.4, 0.95, 0.5, 'viga').tambor(0, 1.4, 42.4); // el yunque
  for (const s of [-1, 1]) o.prisma(s * 9.4, 0, 50.9, 2.8, 2.8, 2.1, 2.1, 10.1).prisma(s * 9.4, 10.1, 50.9, 2.1, 2.1, 3.8, 3.4, 0.9).caja(s * 3.4, 0, 48.4, 3.4, 0.9, 1.7, 'pieza').adorno('brasa', s * 3.4, 0.93, 48.4, 2.6, 0.1, 1);
  o.losa(0, 12, 53.2, 16, 7).anillo('cadena', Array.from({ length: 12 }, (_, i): [number, number, number] => { const a = (i / 12) * Math.PI * 2; return [Math.sin(a) * 9.4, 10.2 + Math.sin(a * 2) * 1.2, 27 - Math.cos(a) * 10.4]; }));
  return o.puesto('aire', [-12, 15, 18], [12, 15, 18], [0, 19, 42]).ancla([0, 26, 14], [0, 26, 42]).disco('tiempo', [24.5, 19.2, 27]).disco('vida', [-24.5, 19.2, 27]).cierra()
    .ruta([0, 0, 2], [10, 0, 6], [22.5, 0, 7], [22.5, 6, 26.5], [22.5, 6, 41], [22.5, 12, 53.4], [2, 12, 53.4], [0, 12, 57]);
}

/** El órgano que daba la hora: tubos de piedra que todavía soplan. Cada columna de aire deja en un balcón distinto. */
export function organo(): Obra {
  const o = new Obra('organo', 'sala');
  o.cascaron(56, 0, 40, 62, [{ lado: 's', c: 0, y: 1 }, { lado: 'n', c: 0, y: 14 }], 'reja').salida(0, 14, 62); o.d.entradas[0].p.y = 1;
  o.caja(0, 1, 36, 24, 2.2, 9, 'pieza').rampa(0, 1, 23, 0, 3.2, 31.8, 12);
  for (const [x, h] of [[-10, 9], [-6, 13], [-2, 17], [2, 17], [6, 13], [10, 9]] as const) o.prisma(x, 1, 43.6, 3.2, 3.2, 3, 3, h).prisma(x, 1 + h, 43.6, 3, 3, 4, 4, 1.2, 'viga');
  for (const s of [-1, 1]) {
    o.rampa(s * 22.5, 1, 8, s * 22.5, 7.5, 24, 8).losa(s * 22.5, 7.5, 32, 8, 16.6).rampa(s * 22.5, 7.5, 40, s * 22.5, 14, 54.4, 8);
    o.viento(s * 8, 3.2, 36, 4, 13, 4, 15).viento(s * 14.6, 1, 47, 4.4, 20, 4.4, 15).losa(s * 14.6, 21, 40, 7, 7, 0.8).adorno('cadena', s * 14.6, 21, 40, 0, 18, 0).losa(s * 12.4, 10.6, 26, 5, 8, 0.8).adorno('cadena', s * 12.4, 10.6, 26, 0, 28, 0);
    o.riel('cadena', [[s * 19, 9, 27], [s * 13, 12.6, 31], [s * 7.4, 14.4, 35], [s * 5.2, 15.4, 42], [s * 5, 15.8, 50], [s * 5, 15.2, 55]], undefined, undefined);
    o.puesto('suelo', [s * 12, 1, 14], [s * 16, 1, 30], [s * 22.5, 7.5, 30], [s * 7, 3.2, 36], [s * 12, 14, 57]).puesto('percha', [s * 14.6, 21, 40], [s * 12.4, 10.6, 26], [s * 22.5, 7.5, 36]).prisma(s * 13, 1, 20, 2.6, 2.6, 1.8, 1.8, 5);
  }
  o.losa(0, 14, 57.2, 54, 7.6);
  return o.puesto('aire', [-9, 16, 28], [9, 16, 28], [0, 22, 36]).ancla([0, 30, 22], [0, 32, 46]).disco('tiempo', [14.6, 22.2, 40]).disco('vida', [-14.6, 22.2, 40]).cierra()
    .ruta([0, 1, 2], [12, 1, 5], [22.5, 1, 6], [22.5, 7.5, 26], [22.5, 7.5, 39], [22.5, 14, 56.4], [2, 14, 57.2], [0, 14, 61]);
}

/** La noria que subía el agua a las cisternas. La rueda no para nunca; se pasa por los costados, por arriba o entre las palas. */
export function noria(): Obra {
  const o = new Obra('noria', 'pasillo');
  o.cascaron(30, -7, 24, 58, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 5 }], 'reja', false).salida(0, 5, 58);
  o.caja(0, -7, 5, 28, 7, 8, 'piso').caja(0, -7, 53, 28, 12, 8, 'piso').caja(0, -7, 29, 12, 2, 40);
  for (const s of [-1, 1]) { o.caja(s * 10, -7, 29, 8, 7, 40, 'piso').rampa(s * 10, 0, 34, s * 10, 5, 49.4, 7).puesto('suelo', [s * 10, 0, 16], [s * 10, 0, 28], [s * 8, 5, 52.6]).puesto('percha', [s * 12.4, 9, 22]).losa(s * 12.4, 9, 22, 3.2, 12, 0.7, 'viga').correr(s * 14.2, 2, 26, 22, 5); }
  o.agua(0, -7, 29, 12, 40, -4.4, -0.5, 9).losa(0, -0.2, 20, 5, 6, 0.8).losa(0, -0.2, 39, 5, 6, 0.8);
  o.prisma(0, 3.6, 29.5, 1.6, 1.6, 1.6, 1.6, 1.6, 'viga').cuchilla(0, 4.4, 29.5, 'x', 5.4, 0.7).cuchilla(0, 4.4, 29.5, 'x', 5.4, 0.7, Math.PI / 3).cuchilla(0, 4.4, 29.5, 'x', 5.4, 0.7, (Math.PI * 2) / 3);
  o.riel('cadena', [[4.6, 1.4, 10], [4.4, 5, 16], [3.6, 10, 23], [2.4, 12.6, 30], [1.4, 11, 38], [0.6, 8, 46], [0, 6.4, 52]], undefined, undefined);
  return o.puesto('agua', [0, -4.6, 15], [0, -4.6, 44]).puesto('aire', [0, 14, 20]).ancla([0, 20, 29]).disco('tiempo', [2.4, 14, 30]).disco('vida', [-12.4, 10.2, 22]).ruta([0, 0, 2], [9.6, 0, 7], [10, 0, 33], [10, 5, 51], [1, 5, 54], [0, 5, 57]);
}

/** El telar donde se tejió la tarde: ocho urdimbres tensas de pared a pared y una lanzadera de acero que las cruza. */
export function telar(): Obra {
  const o = new Obra('telar', 'sala');
  o.cascaron(60, 0, 34, 62, [{ lado: 's', c: 0, y: 1 }, { lado: 'n', c: 0, y: 11 }], 'reja').salida(0, 11, 62); o.d.entradas[0].p.y = 1;
  for (const s of [-1, 1]) {
    o.rampa(s * 25, 1, 16, s * 25, 11, 40, 8).losa(s * 25, 11, 46.6, 8, 14).losa(s * 14.6, 11, 56.4, 28.8, 9);
    for (const [x, a, b] of [[4, 2.4, 12.6], [10, 5.4, 14.4], [16, 8.4, 13.2]] as const) o.riel('cadena', [[s * x, a, 9], [s * x, a + 1.6, 20], [s * x, (a + b) / 2 + 1.2, 32], [s * x, b, 44], [s * x, b, 55]], undefined, undefined);
    o.caja(s * 13, 1, 24, 9, 3.2, 1.4, 'pieza').caja(s * 13, 1, 38, 9, 3.2, 1.4, 'pieza').prisma(s * 19.4, 1, 31, 2.4, 2.4, 2, 2, 30, 'viga').losa(s * 26.6, 19, 28, 5, 10, 0.8).viento(s * 26.4, 11.2, 46, 4.4, 20, 4.4, 14);
    o.puesto('suelo', [s * 9, 1, 14], [s * 9, 1, 31], [s * 14, 1, 46], [s * 25, 11, 46], [s * 12, 11, 57]).puesto('percha', [s * 26.6, 19, 28], [s * 25, 11, 50]);
  }
  o.caja(0, 30, 31, 42, 1.4, 1.4, 'viga').cuchilla(0, 1.9, 31, 'y', 7, 1.1).losa(0, 6.4, 46, 7, 7, 0.8).adorno('cadena', 0, 6.4, 46, 0, 26, 0);
  return o.puesto('aire', [-12, 18, 26], [12, 18, 26], [0, 20, 44]).puesto('percha', [0, 6.4, 46]).ancla([0, 26, 20], [0, 26, 42]).disco('tiempo', [26.6, 20.2, 28]).disco('vida', [-26.6, 20.2, 28]).cierra()
    .ruta([0, 1, 2], [14, 1, 8], [25, 1, 14], [25, 11, 42], [25, 11, 52], [14, 11, 56.6], [0, 11, 57], [0, 11, 61]);
}
