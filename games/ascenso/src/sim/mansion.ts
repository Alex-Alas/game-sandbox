// La parte habitada del castillo: dos entradas más y cinco piezas de casa grande. Piso para pelear abajo, galerías y cadenas para quien sepa subir.
import { Obra } from './obra.ts';

/** Doble escalera hacia el balcón, con un brasero en el medio. */
export function zaguan(): Obra {
  const o = new Obra('zaguan', 'pasillo');
  o.cascaron(40, 0, 26, 62, [{ lado: 's', c: 0, y: 1 }, { lado: 'n', c: 0, y: 9 }], 'reja').salida(0, 9, 62); o.d.entradas[0].p.y = 1;
  o.prisma(0, 1, 26, 6, 6, 4, 4, 3).adorno('brasa', 0, 4.1, 26, 1.8, 1, 1.8).losa(0, 9, 50.5, 38, 21);
  for (const s of [-1, 1]) o.rampa(s * 13, 1, 20, s * 13, 9, 40, 7).correr(s * 18.7, 3, 13, 14, 5).prisma(s * 6, 1, 42, 2.6, 2.6, 2.2, 2.2, 7).adorno('cadena', s * 5, 13, 32, 0, 12, 0).puesto('suelo', [s * 7, 1, 32], [s * 8, 9, 50]);
  o.riel('cadena', [[0, 5.6, 28.5], [0, 8.6, 34], [0, 11.6, 41], [0, 10.4, 47]]);
  return o.puesto('suelo', [0, 9, 55]).ancla([0, 20, 34]).disco('tiempo', [-15, 10.4, 57]).ruta([0, 1, 2], [13, 1, 10], [13, 1, 18.6], [13, 9, 41.5], [6, 9, 50], [0, 9, 61]);
}
/** La cocina de abajo: una mesa por la que se corre, el horno prendido y las repisas. */
export function cocina(): Obra {
  const o = new Obra('cocina', 'pasillo');
  o.cascaron(30, 0, 17, 58, [{ lado: 's', c: 0, y: 1 }, { lado: 'n', c: 0, y: 5 }], 'reja').salida(0, 5, 58); o.d.entradas[0].p.y = 1;
  o.caja(0, 1, 24, 7, 2.2, 20, 'pieza').prisma(-10.5, 1, 40, 7, 8, 5, 6, 9).adorno('brasa', -6.7, 1.6, 40, 0.8, 1.8, 3).rampa(9, 1, 37, 9, 5, 48, 8).losa(0, 5, 52.5, 28, 9);
  o.correr(-13.7, 2.6, 21, 18, 5).losa(11.8, 7.4, 21, 4, 12, 0.7, 'viga').adorno('cadena', -5, 8, 14, 0, 8, 0).adorno('cadena', 5, 9, 31, 0, 7, 0);
  o.riel('cadena', [[0, 4.6, 31], [0, 7, 37], [0, 9, 43], [0, 6.8, 50]]);
  return o.puesto('suelo', [-7, 1, 15], [7, 1, 28], [-7, 1, 31], [4, 5, 52]).puesto('percha', [11.8, 7.4, 21]).disco('tiempo', [11.8, 8.6, 25]).ruta([0, 1, 2], [9, 1, 9], [9, 1, 35.6], [9, 5, 49.4], [0, 5, 53], [0, 5, 57]);
}
/** El comedor: la mesa larga, dos arañas de hierro y las galerías desde donde miraban los criados. */
export function comedor(): Obra {
  const o = new Obra('comedor', 'sala');
  o.cascaron(44, 0, 27, 66, [{ lado: 's', c: 0, y: 1 }, { lado: 'n', c: 0, y: 9 }], 'reja').salida(0, 9, 66); o.d.entradas[0].p.y = 1;
  o.caja(0, 1, 31, 9, 2, 34, 'pieza').losa(0, 9, 60.5, 42, 9);
  for (const s of [-1, 1]) {
    o.rampa(s * 17.4, 1, 8, s * 17.4, 9, 28, 7).losa(s * 17.4, 9, 42, 7, 28); for (const z of [18, 34, 50]) o.prisma(s * 11, 1, z, 2.6, 2.6, 2, 2, 7);
    o.puesto('suelo', [s * 8, 1, 12], [s * 8, 1, 42], [s * 17.4, 9, 38], [s * 10, 9, 60]).puesto('percha', [s * 17.4, 9, 48]).adorno('brasa', s * 20.4, 1.6, 48, 0.8, 2.2, 4);
  }
  for (const z of [22, 40]) o.losa(0, 11.6, z, 6, 6, 0.8).adorno('cadena', 0, 11.6, z, 0, 14, 0).puesto('percha', [0, 11.6, z]);
  o.riel('cadena', [[0, 4.4, 45], [0, 8, 50], [0, 11.4, 55], [0, 10.4, 60]]).anillo('cadena', Array.from({ length: 10 }, (_, i): [number, number, number] => { const a = (i / 10) * Math.PI * 2; return [Math.sin(a) * 8.4, 13 + Math.sin(a * 2), 31 - Math.cos(a) * 16]; }));
  return o.puesto('aire', [-8, 16, 30], [8, 16, 30], [0, 18, 50]).ancla([0, 21, 31], [0, 21, 54]).disco('vida', [0, 12.8, 22]).disco('tiempo', [-17.4, 10.4, 54]).cierra()
    .ruta([0, 1, 2], [17.4, 1, 6.4], [17.4, 9, 29.4], [17.4, 9, 54], [8, 9, 60.5], [0, 9, 65]);
}
/** Tejados con chimeneas sobre el abismo: se cruza a saltos o por el tendedero. */
export function azotea(): Obra {
  const o = new Obra('azotea', 'puente', true);
  o.volumen(-13, -16, 0, 13, 24, 66).salida(0, 8, 66);
  o.losa(0, 0, 5.5, 12, 11, 1.2).rampa(0, 0, 13.4, 0, 4, 23, 13).losa(0, 4, 28, 13, 10, 1.2).rampa(0, 4, 36, 0, 8, 46, 13).losa(0, 8, 56, 13, 20, 1.2);
  for (const [z, y] of [[5.5, -1.2], [28, 2.8], [56, 6.8]] as const) o.prisma(0, y - 11, z, 3, 3, 10, 8, 11, 'muro');
  for (const s of [-1, 1]) o.prisma(s * 4.6, 4, 29, 2.2, 2.2, 1.7, 1.7, 4.4).prisma(s * 4.8, 8, 53, 2.2, 2.2, 1.7, 1.7, 5).puesto('suelo', [s * 3, 4, 25.5], [s * 3, 8, 50], [s * 3, 8, 60]).puesto('percha', [s * 4.6, 8.4, 29]);
  o.correr(9.4, 2.6, 30, 24, 5).riel('cadena', [[-5, 1.4, 9], [-8, 4.6, 17], [-9, 8, 28], [-8, 11, 39], [-4, 10, 49]]).vacio(0, -11, 33, 26, 66).viento(-9.4, -8, 34, 5, 13, 6, 14);
  return o.puesto('aire', [9, 9, 20], [-9, 13, 42]).ancla([0, 17, 33]).disco('tiempo', [4.8, 14.2, 53]).ruta([0, 0, 2], [0, 0, 10], [0, 0.4, 14.6], [0, 4, 24], [0, 4, 32], [0, 4.5, 37.4], [0, 8, 47.4], [0, 8, 65]);
}
/** Los baños: una pileta honda, dos islas y el vapor subiendo a los balcones. */
export function banos(): Obra {
  const o = new Obra('banos', 'sala');
  o.cascaron(48, -5, 25, 60, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 10 }], 'reja', false).salida(0, 10, 60);
  o.caja(0, -5, 6, 46, 5, 10, 'piso').caja(0, -5, 53, 46, 5, 12, 'piso').caja(0, -5, 29, 24, 1.4, 36, 'piso').agua(0, -3.6, 29, 24, 36, -1.7, -0.6).rampa(0, -3.6, 39, 0, 0, 47, 8).prisma(0, -3.6, 19, 6.4, 6.4, 5.4, 5.4, 4.6).prisma(0, -3.6, 32, 6.4, 6.4, 5.4, 5.4, 7.4).losa(0, 10, 53, 46, 12);
  for (const s of [-1, 1]) {
    o.caja(s * 17.5, -5, 29, 11, 5, 36, 'piso').rampa(s * 19, 0, 18, s * 19, 10, 42, 7).losa(s * 19, 10, 44.5, 7, 5).vapor(s * 7.5, -3.4, 26, 2, 15, 5, s > 0 ? 0 : 0.5, 13);
    o.prisma(s * 13.4, 0, 14, 2.4, 2.4, 2, 2, 8).prisma(s * 10, 0, 49, 2.4, 2.4, 2, 2, 9).puesto('suelo', [s * 8, 0, 6], [s * 14.4, 0, 34], [s * 9, 10, 53], [s * 18, 0, 53]).puesto('percha', [s * 19, 10, 44]);
  }
  return o.puesto('percha', [0, 3.8, 32]).puesto('aire', [-9, 12, 20], [9, 12, 20], [0, 16, 40]).ancla([0, 19, 26], [0, 20, 46]).riel('cadena', [[0, 5.2, 33.5], [0, 8.6, 38], [0, 12.4, 44], [0, 11.4, 50]]).disco('tiempo', [0, 2.4, 19]).disco('vida', [-19, 11.4, 54]).cierra()
    .ruta([0, 0, 2], [10, 0, 6], [19, 0, 9], [19, 0, 16.6], [19, 10, 43], [17, 10, 50], [2, 10, 53], [0, 10, 59]);
}
/** La biblioteca: estantes altos con el lomo para correr, tablones arriba y dos escaleras contra los muros. */
export function biblioteca(): Obra {
  const o = new Obra('biblioteca', 'sala');
  o.cascaron(46, 0, 31, 62, [{ lado: 's', c: 0, y: 1 }, { lado: 'n', c: 0, y: 13 }], 'reja').salida(0, 13, 62); o.d.entradas[0].p.y = 1;
  o.losa(0, 13, 54.5, 44, 13).losa(0, 10.8, 18, 13, 3.6, 0.6, 'viga').losa(0, 10.8, 36, 13, 3.6, 0.6, 'viga');
  for (const s of [-1, 1]) {
    for (const z of [18, 36]) o.caja(s * 8, 1, z, 2, 9.2, 11, 'pieza').correr(s * 6.7, 2.6, z, 10, 5); o.caja(s * 13, 1, 27, 2, 6, 8, 'pieza');
    o.rampa(s * 19, 1, 8, s * 19, 7, 23, 6).losa(s * 19, 7, 28, 6, 10).rampa(s * 19, 7, 33, s * 19, 13, 48, 6);
    o.puesto('suelo', [s * 4, 1, 27], [s * 12, 1, 14], [s * 12, 1, 42], [s * 19, 7, 28], [s * 9, 13, 54]).puesto('percha', [s * 8, 10.2, 21], [s * 8, 10.2, 39]).adorno('cadena', s * 3.6, 14, 27, 0, 16, 0);
  }
  return o.puesto('aire', [0, 17, 27], [-12, 16, 36], [12, 16, 36]).ancla([0, 25, 27], [0, 26, 46]).riel('cadena', [[0, 12.2, 38], [0, 14.6, 42], [0, 16.4, 47], [0, 14.6, 52]]).disco('tiempo', [0, 12.2, 18]).disco('vida', [-13, 8.4, 27]).cierra()
    .ruta([0, 1, 2], [19, 1, 5.4], [19, 7, 24.4], [19, 7, 31.6], [19, 13, 49.4], [8, 13, 54], [0, 13, 61]);
}
/** La escalinata de honor: un tramo ancho, un descanso y dos brazos. Sale en cualquier región. */
export function escalinata(): Obra {
  const o = new Obra('escalinata', 'pasillo');
  o.cascaron(28, 0, 31, 56, [{ lado: 's', c: 0, y: 1 }, { lado: 'n', c: 0, y: 15 }], 'reja').salida(0, 15, 56); o.d.entradas[0].p.y = 1;
  o.rampa(0, 1, 7, 0, 6, 19, 11).losa(0, 6, 23.5, 26, 9).losa(0, 15, 51, 26, 8).prisma(0, 6, 26, 3, 3, 2, 2, 3);
  for (const s of [-1, 1]) o.rampa(s * 9, 6, 28, s * 9, 15, 47, 7).correr(s * 12.7, 2, 13, 11, 4).puesto('suelo', [s * 8, 6, 23], [s * 8, 15, 51]).adorno('cadena', s * 3, 17, 38, 0, 13, 0);
  o.riel('cadena', [[0, 10.2, 27], [0, 12.4, 33], [0, 16, 41], [0, 16.6, 48]]);
  return o.puesto('aire', [0, 19, 36]).ancla([0, 25, 36]).disco('tiempo', [0, 10.4, 25.6]).ruta([0, 1, 2], [0, 6, 20.4], [9, 6, 25], [9, 15, 48.4], [2, 15, 51], [0, 15, 55]);
}
