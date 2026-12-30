// El catálogo de tramos del castillo. Cada función dibuja una pieza en coordenadas locales: se entra por el origen
// mirando a +Z y se sale por su conector. Los pasos de la ruta común caben en un salto doble (hasta 3 m de alto y 6 m de largo).
import { callejon, torreon } from './alturas.ts';
import { azotea, banos, biblioteca, cocina, comedor, escalinata, zaguan } from './mansion.ts';
import { correrHitos, descalzar, quebrar } from './retos.ts';
import { selloAire, selloCadena, selloRiel } from './pruebas.ts';
import { ensanchar, Obra, type Region, type TramoDato } from './obra.ts';
import { acequia, acueducto, cisterna, esclusas, rebosadero, sumidero, valvulas } from './temple.ts';
import { crisol, noria, organo, telar } from './salas.ts';
import { caracol, estrella, medialuna, panal, quebrada, trebol } from './formas.ts';
import { NUEVAS } from './lotes/indice.ts';
import { REINOS } from './reinos.ts';
import { torreFilo, torreFragua, torreTemple, torreViento } from './torres.ts';
import { SUBIDAS } from './subidas.ts';
import { trapecios } from './trapecios.ts';
import { asomar, colgar, limpiar } from './fuera.ts';
import { perfilar } from './perfil.ts';
import { v3 } from './vec.ts';

const PI = Math.PI;
/** `gira`: además de seguir de frente, el tramo sabe salir por un costado (variante `id/l`). */
export interface Ficha { id: string; regiones: Region[]; hacer: (l: boolean) => Obra; gira?: boolean; /** Un reino: aldea, monumento, cueva, isla… El generador pone varios por región. */ reino?: boolean; /** Cuánto se estira la planta (x, z) una vez dibujada: donde se sube mucho hace falta lugar para pelear. */ ancho?: [number, number] }

// ── Inicio ──
function raiz(): Obra {
  const o = new Obra('raiz', 'pasillo');
  o.cascaron(24, -4, 16, 62, [{ lado: 'n', c: 0, y: 0 }, { lado: 'o', c: 28, y: 5, w: 18, h: 6 }], 'reja', false).salida(0, 0, 62);
  o.caja(0, -4, 8.5, 22, 4, 15, 'piso').caja(0, -4, 18.5, 22, 2.6, 5, 'piso').caja(0, -4, 26, 22, 4, 10, 'piso');
  o.rampa(0, 0, 31, 0, 3.4, 38, 12).caja(0, -4, 40.5, 22, 7.4, 5, 'piso').rampa(0, 3.4, 43, 0, 0, 52, 22).caja(0, -4, 47, 22, 3.2, 8).caja(0, -4, 56, 22, 4, 10, 'piso');
  o.caja(-9, -4, 34.5, 4, 4, 7, 'piso').caja(9, -4, 34.5, 4, 4, 7, 'piso').caja(0, -4, 34.5, 14, 3.1, 7);
  o.correr(10.75, 0.6, 21, 20, 5).losa(8.5, 6, 37, 5, 8, 0.7).losa(-8.5, 5, 21, 5, 10, 0.7);
  o.prisma(0, 0, 26, 3, 3, 1.4, 1.4, 11).adorno('brasa', 0, 11.2, 26, 1.6, 1.2, 1.6).adorno('cadena', -7, 6, 40, 0, 9, 0).adorno('cadena', 7, 7, 14, 0, 8, 0);
  o.puesto('suelo', [-6, 0, 28], [6, 0, 28], [-5, 3.4, 40], [5, 3.4, 40], [0, 0, 57]).puesto('percha', [-8.5, 5, 21]);
  o.riel('cadena', [[5, 1.3, 24], [5.2, 3.2, 31], [4, 5.4, 39], [2, 4.4, 46], [0.4, 2.4, 52]], 3, 6);
  return o.disco('tiempo', [8.5, 7, 37]).ruta([0, 0, 2], [0, 0, 14], [-3, -1.4, 18.5], [-4, 0, 23], [-4, 0, 30], [0, 3.4, 40.5], [0, 0, 54], [0, 0, 61]);
}

// ── La Fragua ──
function chimenea(): Obra {
  const o = new Obra('chimenea', 'pozo');
  o.cascaron(22, 0, 40, 22, [{ lado: 's', c: 0, y: 1 }, { lado: 'o', c: 11, y: 31 }], 'reja').salida(-11, 31, 11, 3);
  o.d.entradas[0].p = v3(0, 1, 0);
  const L: [number, number][] = [[-7.5, 3.8], [-7.5, 11], [-7.5, 18.2], [0, 18.2], [7.5, 18.2], [7.5, 11], [7.5, 3.8], [0, 3.8], [-7.5, 3.8], [-7.5, 11]];
  L.forEach(([x, z], i) => { const y = 4 + i * 3; o.losa(x, y, z, 5, 5.2, 0.8); o.prisma(x + Math.sign(x) * 1.5, y - 2.6, z, 0.5, 2, 2, 4, 1.8, 'viga'); });
  o.prisma(0, 1, 11, 4.4, 4.4, 2.6, 2.6, 25).caja(0, 26, 11, 5, 1.2, 5, 'viga').fundido(0, 1.25, 11, 9, 9);
  o.viento(0, 6, 11, 8.6, 27, 8.6, 13.5).prensa(0, 13, 18.2, 4.6, 4.6, 3.6, 3.4, 0, 1.4).prensa(7.5, 19, 11, 4.6, 4.6, 3.6, 3.4, 0.5, 1.4);
  o.adorno('cadena', -3.4, 14, 7.6, 0, 24, 0).adorno('cadena', 3.4, 9, 14.4, 0, 29, 0).adorno('brasa', 0, 27.6, 11, 3, 1.6, 3);
  o.puesto('suelo', [-7.5, 10, 18.2], [7.5, 16, 18.2], [7.5, 22, 3.8]).puesto('percha', [7.5, 16, 18.2], [0, 25, 3.8], [0, 27.2, 11]).puesto('aire', [4, 20, 8]);
  return o.disco('tiempo', [0, 28.4, 11]).ancla([0, 34, 11]).ruta([0, 1, 2], [-4.4, 1, 3.6], ...L.map(([x, z], i): [number, number, number] => [x, 4 + i * 3, z]), [-10, 31, 11]);
}
function cuba(): Obra {
  const o = new Obra('cuba', 'pozo');
  o.cascaron(30, 0, 38, 30, [{ lado: 's', c: 0, y: 1 }, { lado: 'n', c: 0, y: 25 }, { lado: 'e', c: 15, y: 14, w: 12, h: 9 }], 'reja').salida(0, 25, 30);
  o.d.entradas[0].p = v3(0, 1, 0);
  o.prisma(0, 1, 15, 9, 9, 12, 12, 21).fundido(0, 22.4, 15, 9, 9);
  for (const s of [-1, 1]) o.caja(0, 22, 15 + s * 5.6, 12, 0.8, 0.8, 'viga').caja(s * 5.6, 22, 15, 0.8, 0.8, 10.4, 'viga');
  o.fundido(0, 1.3, 15, 15, 14);
  const r = 11.5; // rampas en caracol alrededor de la cuba
  o.rampa(-r, 1, 7, -r, 7, 22, 5).losa(-r, 7, 25.5, 5, 7).rampa(-9, 7, 26.5, 7, 13, 26.5, 4.6).losa(r, 13, 25.5, 5, 7).rampa(r, 13, 22, r, 19, 7, 5).losa(r, 19, 4.5, 5, 7).rampa(9, 19, 3.6, -7, 25, 3.6, 4.6).losa(-r, 25, 5, 5, 8);
  o.losa(-r, 25, 11, 5, 4).losa(-r, 25, 23, 5, 10).losa(-3, 25, 26, 12, 6).correr(-13.75, 25, 15.5, 12, 5).ancla([0, 34, 15]);
  o.prensa(-r, 7, 25.5, 4.6, 5, 4.4, 3.2).prensa(r, 19, 4.5, 4.6, 5, 4.4, 3.2, 0.5).viento(7.4, 2, 15, 2.8, 24, 8, 13);
  o.adorno('cadena', 0, 24, 15, 0, 13, 0).adorno('brasa', 0, 22.2, 15, 8, 0.6, 8);
  o.puesto('suelo', [-11.5, 25, 12], [r, 13, 25], [-3, 25, 26], [-r, 25, 23]).puesto('percha', [r, 13, 26], [-r, 25, 23]).puesto('aire', [0, 29, 15], [0, 28, 20]);
  return o.disco('tiempo', [7.4, 24, 15]).ruta([0, 1, 2], [-r, 1, 5], [-r, 7, 23, 'espera'], [-8, 7, 26.5], [8, 13, 26.5], [r, 13, 23], [r, 19, 7, 'espera'], [8.4, 19, 3.6], [-8, 25, 3.6], [-r, 25, 11.4], [-r, 25, 21], [-3, 25, 26], [0, 25, 29]);
}
function sangradera(): Obra {
  const o = new Obra('sangradera', 'ducto');
  o.volumen(-4.5, -17, 0, 4.5, 8, 54).salida(0, -14, 54);
  o.caja(-4, -17, 27, 1, 25, 54).caja(4, -17, 27, 1, 25, 54);
  const piso: [number, number, number, number][] = [[0, 0, 7, 0], [7, 0, 24, -9], [24, -9, 32, -9], [32, -9, 41, -14], [41, -14, 54, -14]];
  for (const [z0, y0, z1, y1] of piso) { o.rampa(0, y0, z0, 0, y1, z1, 7); o.rampa(0, y0 + 6.6, z0, 0, y1 + 6.6, z1, 7, 0.8, 'muro'); }
  o.caja(0, 5.5, 0.5, 7, 2.5, 1).caja(0, -8.5, 53.5, 7, 3, 1);
  o.prensa(0, -9, 28, 7, 2.6, 3.2, 2.6).fundido(-2.8, -13.75, 47.5, 1.4, 11).fundido(2.8, -13.75, 47.5, 1.4, 11);
  for (const z of [13, 19, 37]) o.adorno('ventana', 3.45, z < 24 ? 3 - (z - 7) * 0.53 : -8, z, 0.12, 2.2, 1, 0);
  o.puesto('suelo', [0, -9, 30], [0, -14, 46]);
  return o.disco('tiempo', [0, -12, 38]).ruta([0, 0, 2], [0, 0, 7], [0, -9, 25, 'espera'], [0, -9, 31.5], [0, -14, 42], [0, -14, 53]);
}
function fundicion(l = false): Obra {
  const o = new Obra('fundicion', 'sala');
  o.cascaron(58, -4, 32, 58, [{ lado: 's', c: 0, y: 0 }, l ? { lado: 'o', c: 52.5, y: 10 } : { lado: 'n', c: 0, y: 10 }, { lado: 'e', c: 30, y: 14, w: 22, h: 10 }], 'reja', false);
  if (l) o.salida(-29, 10, 52.5, 3); else o.salida(0, 10, 58);
  o.caja(0, -4, 8.5, 56, 4, 15, 'piso').caja(0, -4, 48.5, 56, 4, 17, 'piso').caja(-21.5, -4, 28, 13, 4, 24, 'piso').caja(21.5, -4, 28, 13, 4, 24, 'piso').caja(0, -4, 28, 30, 1.4, 24);
  o.fundido(0, -1.1, 28, 30, 24).prisma(0, -2.6, 28, 8, 8, 14, 14, 12.6).prisma(0, 10, 28, 3, 3, 1.6, 1.6, 12).adorno('brasa', 0, 22, 28, 3, 2, 3);
  for (const s of [-1, 1]) {
    o.rampa(s * 23.5, 0, 5, s * 23.5, 5, 15, 8).losa(s * 23.5, 5, 27, 9, 24).rampa(s * 23.5, 5, 38.5, s * 23.5, 10, 48.5, 8).losa(s * 23.5, 10, 52.8, 9, 8.6).caja(s * 23.5, 0, 27, 3, 4, 3, 'pieza');
    o.losa(s * 14.5, 7.5, 28, 4.5, 6, 0.8).adorno('cadena', s * 14.5, 7.5, 28, 0, 23, 0).losa(s * 25, 16, 53, 6, 7, 0.8).viento(s * 11.5, 1, 20, 5, 15, 5, 14);
    o.puesto('suelo', [s * 12, 0, 9], [s * 20, 0, 48], [s * 23, 5, 27], [s * 8, 0, 45]).puesto('percha', [s * 25, 16, 53], [s * 14.5, 7.5, 28], [s * 23.5, 10, 53]).prisma(s * 13, 0, 46, 3, 3, 2, 2, 6);
  }
  o.losa(0, 10, 52.5, 38, 9).losa(0, 10, 41.5, 5, 5, 0.8).prensa(-9, 10, 52.5, 4, 8.6, 4.6, 2.8).prensa(9, 10, 52.5, 4, 8.6, 4.6, 2.8, 0.5);
  o.puesto('aire', [-10, 15, 34], [10, 15, 34], [0, 17, 40]).puesto('suelo', [0, 10, 24]).ancla([0, 26, 18], [0, 26, 40]);
  o.riel('canaleta', [[9, 1.2, 13], [9.4, 3.5, 20], [9.5, 6.5, 28], [8.5, 9.5, 36], [6, 11.6, 43], [3, 11.4, 49.5]], 0, l ? undefined : 7);
  return o.disco('tiempo', [0, 11, 31], [25, 17, 53]).disco('vida', [-25, 17, 53]).cierra().ruta([0, 0, 2], [-14, 0, 5], [-23.5, 0, 4.4], [-23.5, 5, 16], [-23.5, 5, 38], [-23.5, 10, 49.5], ...(l ? [[-28, 10, 52.5]] : [[-13, 10, 53, 'espera'], [-4, 10, 53], [0, 10, 57]]) as [number, number, number][]);
}
function martillos(): Obra {
  const o = new Obra('martillos', 'pasillo');
  o.cascaron(14, -5, 13, 78, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 3 }, { lado: 'e', c: 21, y: 5, w: 14, h: 5 }, { lado: 'e', c: 55, y: 6, w: 14, h: 5 }], 'reja').salida(0, 3, 78);
  o.fundido(0, -2.4, 39, 12, 76);
  for (const [a, b, y] of [[1, 11, 0], [17, 26, 0], [33, 44, 0], [52, 58, 3], [65, 77, 3]]) o.caja(0, -4, (a + b) / 2, 12, 4 + y, b - a, 'piso');
  o.rampa(0, 0, 43.8, 0, 3, 52.4, 12).caja(0, -4, 48, 11, 3.2, 8);
  o.prensa(0, 0, 21.5, 12, 3.4, 5, 2.8).prensa(-3, 0, 36, 6, 3, 5, 2.4).prensa(3, 0, 40.5, 6, 3, 5, 2.4, 0.5).prensa(0, 3, 70, 12, 3.4, 5, 2.8, 0.3);
  o.correr(-5.75, 0.6, 14, 12, 4.5).correr(5.75, 0.6, 29.5, 13, 4.5).correr(-5.75, 3.6, 61.5, 13, 4.5).losa(5, 6.4, 39, 2, 16, 0.6, 'viga').losa(-5, 8, 21, 2, 12, 0.6, 'viga');
  o.puesto('suelo', [2, 0, 24.6], [0, 0, 43], [0, 3, 55], [3, 3, 74]).puesto('percha', [5, 6.4, 42], [-5, 8, 22]).puesto('aire', [0, 9, 60]);
  return o.disco('tiempo', [5, 7.4, 34]).ruta([0, 0, 2], [0, 0, 10], [0, 0, 18.4, 'espera'], [3, 0, 25.4], [3, 0, 34], [3, 0, 37.8, 'espera'], [0, 0, 43.4], [0, 3, 57], [0, 3, 66.6, 'espera'], [0, 3, 77]);
}
function cornisa(): Obra {
  const o = new Obra('cornisa', 'puente');
  o.cascaron(28, -22, 26, 66, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 8 }, { lado: 'e', c: 33, y: 6, w: 20, h: 9 }], 'reja', false).salida(0, 8, 66).vacio(0, -17, 33, 26, 64);
  o.caja(-11, -22, 33, 6, 40, 66); // el flanco del pilar
  for (const [z, w] of [[8, 3], [27, 4], [47, 4], [62, 3]]) o.prisma(-7, -22, z, 4, w + 1, 2, w, 44, 'pieza').prisma(-7.5, 22, z, 2, 2, 0.2, 0.2, 4, 'viga');
  o.losa(0, 0, 5, 12, 10, 1.4).correr(-7.75, 0.4, 17.4, 14, 6).losa(-3.5, 2, 24.5, 9, 9, 1.4).losa(3, 3, 17.4, 4, 4, 0.8);
  o.rampa(-3, 2, 29, -3, 5, 38, 6).losa(-2.5, 5, 42, 11, 8, 1.4).viento(2, 0, 50, 6, 11, 5, 13).losa(-4, 6.8, 50.4, 5, 5, 0.8).losa(0, 8, 60.4, 13, 11.2, 1.4);
  for (const [x, y, z] of [[0, -1.4, 5], [-2.5, 0.6, 24.5], [-2, 3.6, 42], [0, 6.6, 60.4]]) o.prisma(x, y - 9, z, 1, 1, 8, 7, 9, 'viga');
  o.ancla([5, 15, 17], [5, 17, 50]).losa(9, 7, 33, 5, 6, 0.8).prisma(9, -4, 33, 0.6, 0.6, 4, 5, 10.2, 'viga');
  o.puesto('suelo', [-3, 2, 25], [-2, 5, 42], [2, 8, 62]).puesto('percha', [9, 7, 33], [-4, 6.8, 50.4]).puesto('aire', [8, 9, 24], [10, 12, 48]);
  o.riel('cadena', [[4.8, 1.2, 8], [7.2, 2.6, 16], [6, 5.5, 25], [4.2, 7.2, 33], [4.4, 8.6, 42], [4, 9.6, 50], [3.4, 9.4, 57]], 1, 9);
  return o.disco('tiempo', [9, 8.2, 33]).disco('vida', [3, 4.2, 17.4]).ruta([0, 0, 2], [1.6, 0, 9.2], [3, 3, 17.4], [-2, 2, 22], [-3, 2, 28.4], [-3, 5, 39], [-2.5, 5, 45], [-4, 6.8, 50], [-2.5, 8, 57], [0, 8, 65]);
}

// ── El Viento ──
function puenteRoto(): Obra {
  const o = new Obra('puenteRoto', 'puente');
  o.cascaron(32, -30, 24, 88, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 4 }, { lado: 'e', c: 22, y: 5, w: 14, h: 9 }, { lado: 'o', c: 34, y: 5, w: 14, h: 9 }], 'reja', false).salida(0, 4, 88).vacio(0, -25, 44, 30, 86);
  const isla = (x: number, y: number, z: number, w: number, l: number): void => { o.losa(x, y, z, w, l, 1.4); o.prisma(x, y - 12, z, w * 0.2, l * 0.2, w * 0.86, l * 0.86, 10.6); };
  isla(0, 0, 6, 12, 12); isla(-5, 1, 21, 8, 8); isla(4, 2.6, 33, 9, 8); isla(0, 3, 46, 14, 11); isla(0, 3, 70, 11, 9); isla(0, 4, 83, 13, 10);
  for (const s of [-1, 1]) { o.prisma(s * 5.8, 3, 46, 2.4, 4, 1.8, 3, 13, 'pieza'); for (const z of [2, 10]) o.prisma(s * 5.2, 0, z, 1, 1, 0.5, 0.5, 3.4, 'viga'); }
  o.caja(0, 16, 46, 13.6, 1.6, 3, 'viga').ancla([0, 14, 46], [6, 14, 27], [-6, 13, 60]);
  o.fragil(0, 3, 54.6, 4.4, 4.4).fragil(0, 3, 60.6, 4.4, 4.4).correr(-8, 1.5, 58.5, 16, 6).prisma(-8.8, -20, 51, 1, 1, 1, 1, 30, 'viga').prisma(-8.8, -20, 66, 1, 1, 1, 1, 30, 'viga');
  o.viento(3, 1, 58, 12, 11, 12, 7, v3(1)).rampa(4, 2.6, 25, 4, 2.6, 29.4, 3, 0.5).losa(11, 8, 40, 6, 6, 0.9).prisma(11, -6, 40, 0.8, 0.8, 5, 5, 13.1, 'viga').viento(11, -4, 30, 5, 10, 5, 13);
  o.puesto('suelo', [4, 2.6, 33], [0, 3, 46], [-3, 3, 48], [0, 3, 70], [0, 4, 84]).puesto('percha', [11, 8, 40], [0, 17.6, 46], [0, 3, 71]).puesto('aire', [-8, 10, 34], [9, 11, 62]);
  o.riel('cadena', [[4, 1.2, 10], [6.5, 3, 18], [7.4, 4.6, 27], [6, 5, 36], [2.6, 4.4, 44]], 1, 7).riel('cadena', [[-4, 4.2, 50], [-5.5, 5.2, 58], [-3.6, 4.4, 68]], 7, 11);
  return o.disco('tiempo', [11, 9.4, 40], [0, 18.6, 46]).ruta([0, 0, 2], [-1, 0, 11.2], [-4.6, 1, 21], [-3, 1.0, 24.4], [2, 2.6, 30.6], [2, 2.6, 36.4], [0, 3, 42.4], [0, 3, 51], [0, 3, 54.6], [0, 3, 60.4], [0, 3, 67.6], [0, 3, 74], [0, 4, 80], [0, 4, 87]);
}
function galeria(): Obra {
  const o = new Obra('galeria', 'pasillo');
  const v = [0, 1, 2, 3, 4].map((i) => 12 + i * 16.5);
  o.cascaron(18, -8, 15, 92, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: -3 }, ...v.flatMap((c) => [{ lado: 'e' as const, c, y: 2.4, w: 10, h: 9 }, { lado: 'o' as const, c, y: 2.4, w: 10, h: 9 }])], 'cerrado', false).salida(0, -3, 92);
  o.caja(0, -8, 5.5, 16, 8, 9, 'piso').rampa(0, 0, 9.8, 0, 4.5, 19.6, 16).caja(0, -8, 21.5, 16, 12.5, 4.2, 'piso').rampa(0, 4.5, 23.4, 0, -2, 38, 16).caja(0, -8, 14.6, 16, 7, 10).caja(0, -8, 28, 16, 5, 9);
  o.caja(0, -8, 42.5, 16, 6, 9.4, 'piso').rampa(0, -2, 46.6, 0, 1.4, 54, 16).caja(0, -8, 51, 16, 6, 8).vacio(0, -6.5, 58, 16, 8).rampa(0, 0.6, 62, 0, -3, 72, 16).caja(0, -8, 67, 16, 3.6, 9.4).caja(0, -8, 81.4, 16, 5, 19.2, 'piso');
  o.caja(0, -8, 54.4, 16, 9, 0.8).caja(0, -8, 62, 16, 8, 0.8);
  o.viento(0, 1, 46, 16, 13, 88, 15, v3(0, 0, 1));
  for (const s of [-1, 1]) for (const z of [20.25, 36.75, 53.25, 69.75]) o.prisma(s * 6.6, -8, z, 2.6, 2.6, 1.4, 1.4, 22);
  for (const [z, y] of [[21, 10], [58, 7], [70, 5]]) o.caja(0, y, z, 13, 0.7, 2.4, 'viga');
  o.prisma(0, -2, 42.5, 4, 2, 1, 0.6, 7).puesto('suelo', [-4, -2, 41], [4, -2, 41], [0, 4.5, 21.5], [-3, -3, 78], [3, -3, 82]).puesto('percha', [0, 10.7, 21], [0, 5.7, 70]).puesto('aire', [0, 9, 34], [0, 8, 64]);
  o.riel('canaleta', [[-3.6, 5.7, 21.5], [-4.2, 3.6, 30], [-4.2, 1.6, 38], [-4, 2.6, 48], [-3.6, 3.4, 57], [-3.6, 0.8, 66], [-3, -1.6, 75]], 2, 7);
  return o.disco('tiempo', [0, 9, 58]).ancla([0, 13.4, 42]).ruta([0, 0, 2], [0, 0, 9], [0, 4.5, 21.5], [3.4, -2, 39], [4, -2, 45.5], [0, 1.4, 53.4], [0, 0.4, 63], [0, -3, 74], [0, -3, 91]);
}
function campanario(): Obra {
  const o = new Obra('campanario', 'pozo');
  o.cascaron(24, 0, 50, 24, [{ lado: 's', c: 0, y: 1 }, { lado: 'e', c: 17, y: 39 }, { lado: 'o', c: 12, y: 16, w: 12, h: 8 }, { lado: 'n', c: 0, y: 29, w: 14, h: 8 }], 'reja').salida(12, 39, 17, 1);
  o.d.entradas[0].p = v3(0, 1, 0);
  o.viento(-7, 1, 7, 6, 15.5, 6, 14).losa(0, 13, 17, 22, 12).viento(7, 13, 19, 6, 28, 6, 14).losa(0, 26, 6.5, 22, 11).losa(-4, 26, 16, 14, 8, 1).viento(-7, 26, 6, 6, 41.5, 6, 14).losa(0, 39, 17, 22, 12);
  o.prisma(5, 29, 8, 9, 9, 4, 4, 8).adorno('cadena', 5, 37, 8, 0, 12, 0).caja(7.4, 4, 6, 7, 0.8, 7, 'viga').caja(0, 7.6, 12.6, 6, 0.8, 4, 'viga').losa(9, 19.6, 8, 4, 6, 0.8).losa(9, 33, 18, 4, 5, 0.8);
  o.cuchilla(0, 14.2, 17, 'y', 7, 1.7).prisma(0, 13, 17, 1.4, 1.4, 0.9, 0.9, 3).correr(-10.75, 14, 18, 9, 5);
  o.puesto('suelo', [-8, 13, 14], [8, 13, 14], [0, 26, 4], [-6, 26, 15], [0, 39, 20]).puesto('percha', [9, 19.6, 8], [9, 33, 18], [7.4, 4.8, 6]).puesto('aire', [4, 20, 6], [-3, 34, 14]);
  return o.disco('tiempo', [0, 9.4, 12.6]).disco('vida', [9, 34, 18]).ancla([0, 47, 12]).ruta([0, 1, 2], [-7, 1, 6], [-7, 13, 13.4], [-4.5, 13, 21.4], [6.6, 13, 19], [1, 26, 16], [-2.6, 26, 9.6], [-7, 26, 6], [-7, 39, 13.4], [0, 39, 17], [11, 39, 17]);
}
function caida(): Obra {
  const o = new Obra('caida', 'caida');
  o.cascaron(24, -50, 9, 24, [{ lado: 's', c: 0, y: 0 }, { lado: 'e', c: 12, y: -46 }, { lado: 'n', c: 0, y: -14, w: 14, h: 10 }, { lado: 'o', c: 12, y: -34, w: 12, h: 9 }], 'reja', false).salida(12, -46, 12, 1);
  o.caja(0, -50, 12, 22, 4, 22, 'piso').losa(0, 0, 4, 10, 6).prisma(0, -46, 13, 4, 4, 1, 1, 46).losa(-6, -11, 15, 10, 12).losa(6, -21, 8, 10, 11).losa(-6, -31, 15, 10, 12).losa(6, -38, 17, 8, 8);
  o.viento(0, -45.5, 6, 20, -35, 9, -10).correr(10.75, -18, 12, 14, 10).correr(-10.75, -28, 8, 12, 10).cuchilla(0, -26, 13, 'y', 9, 1.3).cuchilla(0, -8, 13, 'y', 9, -1.1);
  o.puesto('suelo', [-7, -11, 17], [7, -21, 7], [-7, -31, 17], [-5, -46, 16], [5, -46, 18]).puesto('percha', [6, -38, 18], [-7, -31, 18]).puesto('aire', [5, -14, 16], [-4, -24, 7]);
  return o.disco('tiempo', [6.5, -19.6, 5], [-6.5, -29.6, 19]).ancla([0, 4, 16]).ruta([0, 0, 2], [-3, 0, 6.4], [-6.5, -11, 12], [-3, -11, 10], [5, -21, 8], [3, -21, 12], [-5, -31, 14], [-3, -31, 10], [3, -46, 7], [11, -46, 12]);
}
function salonColgante(): Obra {
  const o = new Obra('salonColgante', 'sala');
  o.cascaron(66, -20, 28, 66, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 6 }, { lado: 'e', c: 33, y: 5, w: 20, h: 11 }, { lado: 'o', c: 33, y: 5, w: 20, h: 11 }], 'reja', false).salida(0, 6, 66).vacio(0, -16, 33, 64, 64);
  const cuelga = (x: number, y: number, z: number, w: number, l: number): void => { o.losa(x, y, z, w, l, 1.2); o.prisma(x, y - 8, z, w * 0.25, l * 0.25, w * 0.9, l * 0.9, 6.8); for (const i of [-1, 1]) o.adorno('cadena', x + i * (w / 2 - 0.6), y, z + i * (l / 2 - 0.6), 0, 27 - y, 0); };
  o.losa(0, 0, 6.5, 32, 11, 1.4); cuelga(0, 1, 32, 21, 19); o.prisma(0, 1, 32, 3, 3, 5, 5, 26); cuelga(18, 3, 20, 12, 12); cuelga(-18, 3, 20, 12, 12); cuelga(18, 6, 45, 12, 12); cuelga(-18, 6, 45, 12, 12);
  o.fragil(0, 0.6, 17.4, 9, 6).rampa(0, 1, 41, 0, 6, 54, 9).losa(0, 6, 59, 34, 12, 1.4).rampa(18, 3, 25.6, 18, 6, 39.4, 5).rampa(-18, 3, 25.6, -18, 6, 39.4, 5).losa(12, 2.4, 26, 5, 6, 0.8).losa(-12, 2.4, 26, 5, 6, 0.8);
  for (const s of [-1, 1]) { o.losa(s * 29, 13, 33, 5, 30, 0.8).viento(s * 27.4, 0, 14, 6, 16, 6, 14).correr(s * 31.75, 5, 53, 14, 6).puesto('percha', [s * 29, 13, 24], [s * 29, 13, 42]).puesto('suelo', [s * 18, 3, 20], [s * 18, 6, 45], [s * 10, 6, 59], [s * 6, 1, 32]); }
  o.puesto('aire', [-10, 13, 40], [10, 13, 40], [0, 14, 20]).ancla([0, 22, 18], [16, 20, 33], [-16, 20, 33], [0, 22, 48]).cuchilla(0, 2.2, 32, 'y', 7.6, 1.2);
  for (const s of [-1, 1]) o.riel('cadena', [[s * 9, 1.3, 10], [s * 8.6, 3.4, 17], [s * 9.4, 6, 26], [s * 9.4, 8.2, 36], [s * 7.6, 8.4, 46], [s * 5, 7.6, 56]], s > 0 ? 1 : undefined, 6);
  return o.disco('tiempo', [29, 14.2, 33]).disco('vida', [-29, 14.2, 33]).cierra().ruta([0, 0, 2], [0, 0, 11.2], [0, 0.6, 17.6], [4.4, 1, 25.4], [5.6, 1, 33], [1, 1, 39.4], [0, 6, 55], [0, 6, 65]);
}
function cano(): Obra {
  const o = new Obra('cano', 'ducto');
  o.volumen(-4.5, -3, 0, 4.5, 21, 62).salida(0, 11, 62).caja(-4, -3, 31, 1, 24, 62).caja(4, -3, 31, 1, 24, 62);
  for (const [z0, y0, z1, y1] of [[0, 0, 10, 0], [10, 0, 26, 6], [26, 6, 34, 6], [34, 6, 48, 11], [48, 11, 62, 11]]) { o.rampa(0, y0, z0, 0, y1, z1, 7); o.rampa(0, y0 + 7, z0, 0, y1 + 7, z1, 7, 0.8, 'muro'); }
  o.caja(0, 5.5, 0.5, 7, 3, 1).caja(0, 16.5, 61.5, 7, 3, 1).viento(0, 0, 32, 7, 18, 60, 24, v3(0, 0.3, 0.95));
  o.caja(0, 8.6, 30, 7, 0.8, 1, 'viga').cuchilla(0, 14.6, 53, 'z', 3.4, 2.2);
  for (const z of [6, 18, 42, 57]) o.adorno('ventana', -3.45, z < 10 ? 3 : z < 26 ? 6 : 12, z, 0.12, 2, 1.6);
  return o.puesto('suelo', [0, 6, 30], [0, 11, 56]).disco('tiempo', [0, 10, 40]).ruta([0, 0, 2], [0, 0, 9], [0, 6, 27], [0, 6, 33], [0, 11, 49], [2.4, 11, 52], [2.4, 11, 55], [0, 11, 61]);
}

// ── El Filo ──
function reloj(l = false): Obra {
  const o = new Obra('reloj', 'sala');
  o.cascaron(64, 0, 40, 64, [{ lado: 's', c: 0, y: 1 }, l ? { lado: 'o', c: 57, y: 13 } : { lado: 'n', c: 0, y: 13 }, { lado: 'e', c: 32, y: 17, w: 18, h: 12 }, { lado: 'o', c: 32, y: 17, w: 18, h: 12 }], 'reja');
  if (l) o.salida(-32, 13, 57, 3); else o.salida(0, 13, 64);
  o.d.entradas[0].p = v3(0, 1, 0);
  for (const a of [0, PI / 4]) o.girada(0, 3, 30, 22, 4, 22, a, 0, 'pieza').girada(0, 6.5, 30, 14, 3, 14, a + PI / 8, 0, 'pieza'); // engranajes apilados
  o.prisma(0, 8, 30, 4, 4, 0.6, 0.6, 27, 'viga').cuchilla(0, 9.4, 30, 'y', 15, 0.9).cuchilla(0, 2.6, 30, 'y', 20, -0.7);
  for (const s of [-1, 1]) {
    o.rampa(s * 26, 1, 8, s * 26, 7, 22, 8).losa(s * 26, 7, 30, 9, 16).rampa(s * 26, 7, 37.6, s * 26, 13, 51, 8).losa(s * 24, 13, 57, 13, 12).prisma(s * 26, 1, 30, 4, 4, 6, 6, 5);
    o.losa(s * 16.5, 7.4, 30, 5, 5, 0.8).girada(s * 14, 6, 50, 1.2, 14, 9, s * 0.5, 0.35).losa(s * 28, 20, 57, 6, 8, 0.8).viento(s * 28.6, 14, 50, 5, 22.5, 4, 14);
    o.puesto('suelo', [s * 14, 1, 10], [s * 16, 1, 42], [s * 26, 7, 30], [s * 22, 13, 57], [s * 6, 8, 30]).puesto('percha', [s * 28, 20, 57], [s * 16.5, 7.4, 30], [s * 26, 7, 33]);
  }
  o.losa(0, 13, 57, 36, 12).losa(0, 10.6, 44, 5, 6, 0.8).puesto('aire', [-13, 17, 40], [13, 17, 40], [0, 18, 46]).ancla([0, 34, 20], [0, 32, 42], [18, 28, 30], [-18, 28, 30]);
  o.riel('filo', [[12, 2.2, 7], [20.1, 5, 16], [20.1, 9, 28], [18, 13.2, 38], [9, 15.4, 46], [4, 14.6, 53]], 0, l ? undefined : 7);
  return o.disco('tiempo', [0, 11.8, 44], [28, 21.4, 57]).disco('vida', [-28, 21.4, 57]).cierra().ruta([0, 1, 2], [-20, 1, 5], [-26, 1, 7], [-26, 7, 23], [-26, 7, 37], [-26, 13, 52], ...(l ? [[-31, 13, 57]] : [[-18, 13, 57], [0, 13, 59], [0, 13, 63]]) as [number, number, number][]);
}
function agujas(): Obra {
  const o = new Obra('agujas', 'puente');
  o.cascaron(36, -36, 26, 84, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 9 }, { lado: 'e', c: 42, y: 8, w: 18, h: 11 }, { lado: 'o', c: 46, y: 8, w: 18, h: 11 }], 'reja', false).salida(0, 9, 84).vacio(0, -31, 42, 34, 82);
  const puntas: [number, number, number, number][] = [[-4, 1, 17, 6], [3, 2.4, 26, 5.4], [-3, 4.4, 35, 5.4], [5, 5.4, 45, 9], [-2, 6.6, 55, 5.4], [4, 8, 64, 5.4]];
  o.losa(0, 0, 5.5, 12, 11, 1.4).prisma(0, -30, 5.5, 3, 3, 10, 9, 28.6);
  for (const [x, y, z, w] of puntas) o.prisma(x, -36, z, w * 1.5, w * 1.5, w * 0.8, w * 0.8, 35.2 + y).losa(x, y, z, w, w, 0.8);
  o.losa(0, 9, 77, 14, 14, 1.4).prisma(0, -30, 77, 3, 3, 12, 12, 37.6);
  for (const [x, y, z] of [[-13, 18, 28], [13, 22, 38], [-13, 24, 60], [13, 15, 72]]) o.prisma(x, -36, z, 5, 5, 0.3, 0.3, 36 + y);
  o.cuchilla(0, 14, 30.5, 'z', 9.5, 1.5, 0, 0.9).cuchilla(1.5, 17, 50, 'z', 9.6, 1.4, 0.4, 0.9).losa(12, 11, 53, 5, 5, 0.8).prisma(12, -20, 53, 1, 1, 4, 4, 30.2, 'viga').viento(12, 2, 46, 5, 13, 4, 13);
  o.puesto('suelo', [5, 5.4, 45], [0, 9, 76], [-4, 9, 80], [4, 9, 80]).puesto('percha', [12, 11, 53], [4, 8, 64]).puesto('aire', [-9, 9, 34], [10, 14, 62]).ancla([-3, 17, 27], [4, 20, 46], [0, 21, 60]);
  o.riel('filo', [[3.5, 1.2, 9], [8, 3.2, 18], [9.6, 5.2, 28], [9.4, 6.2, 38], [8.8, 6.9, 45], [8.8, 7.5, 50], [7.2, 9, 57], [4.6, 10.8, 65], [2.6, 10.4, 72]], 1, 8);
  return o.disco('tiempo', [12, 12.4, 53]).disco('vida', [-9, 12, 47]).ruta([0, 0, 2], [-1.6, 0, 10], ...puntas.map(([x, y, z]): [number, number, number] => [x, y, z]), [1, 9, 72], [0, 9, 83]);
}
function hojas(): Obra {
  const o = new Obra('hojas', 'pasillo');
  o.cascaron(16, -10, 16, 82, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 4 }, { lado: 'o', c: 28, y: 4, w: 16, h: 8 }, { lado: 'o', c: 60, y: 6, w: 16, h: 8 }], 'reja', false).salida(0, 4, 82).vacio(0, -5, 41, 14, 80);
  for (const [a, b, y] of [[1, 14, 0], [20, 34, 0], [40, 46, 1.5], [52, 64, 3], [70, 81, 4]]) { o.caja(0, y - 1.4, (a + b) / 2, 14, 1.4, b - a, 'piso'); o.prisma(0, y - 6, (a + b) / 2, 6, (b - a) * 0.5, 13, (b - a) * 0.95, 4.6); }
  for (const [z, y, f] of [[10, 12, 0], [24, 12, 0.9], [30, 12, 2.2], [57, 14, 0.4], [75, 15, 1.4]]) o.cuchilla(0, y, z, 'z', 10.6, 1.9, f, 1.15);
  o.correr(6.75, 0.6, 17, 14, 5).correr(-6.75, 1.4, 43, 20, 5).correr(6.75, 3.4, 67, 14, 5).losa(5.6, 7, 27, 2.4, 14, 0.6, 'viga').girada(-5.4, 2.6, 60, 0.8, 7, 5, 0.3, 0.2).girada(5.2, 2.6, 55, 0.8, 7, 5, -0.4, -0.2);
  o.puesto('suelo', [-3, 0, 27], [3, 0, 32], [0, 1.5, 43], [0, 3, 61], [0, 4, 78]).puesto('percha', [5.6, 7, 31], [0, 1.5, 44]).puesto('aire', [0, 9, 48], [0, 10, 66]);
  o.riel('filo', [[-4.6, 1.3, 32], [-5.2, 3.4, 38], [-5.2, 4.8, 46], [-4.4, 4.7, 53.5]], 5, 8);
  return o.disco('tiempo', [5.6, 8.2, 22]).ancla([0, 14.4, 17], [0, 14.4, 49]).ruta([0, 0, 2], [5.4, 0, 8, 'espera'], [5, 0, 13.4], [5, 0, 21, 'espera'], [4, 0, 27, 'espera'], [3, 0, 33.4], [0, 1.5, 41], [0, 1.5, 45.4], [2, 3, 53, 'espera'], [0, 3, 63.4], [0, 4, 71, 'espera'], [0, 4, 81]);
}
function vaina(): Obra {
  const o = new Obra('vaina', 'pozo');
  o.cascaron(18, 0, 46, 26, [{ lado: 's', c: 0, y: 1 }, { lado: 'n', c: 0, y: 34 }, { lado: 'e', c: 13, y: 12, w: 8, h: 14 }, { lado: 'o', c: 13, y: 26, w: 8, h: 12 }], 'reja').salida(0, 34, 26);
  o.d.entradas[0].p = v3(0, 1, 0);
  const pasos: [number, number, number][] = [];
  for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, y = 4 + i * 3, z = 13 + ((i % 4) - 1.5) * 2; o.losa(s * 5.2, y, z, 5.8, 7, 0.7); o.prisma(s * 7, y - 2.4, z, 0.6, 2, 3, 6, 1.7, 'viga'); pasos.push([s * 4.6, y, z]); }
  o.girada(0, 23, 5.4, 0.8, 32, 6, 0.2).girada(0, 20, 23, 0.8, 26, 5, -0.2, 0.05).losa(0, 34, 22, 12, 7).correr(-8.75, 3, 5, 6, 30).correr(8.75, 3, 5, 6, 30);
  o.cuchilla(0, 14.6, 13, 'y', 3.6, 1.5).cuchilla(0, 26.6, 13, 'y', 3.6, -1.7);
  o.puesto('suelo', [-6, 16, 14], [6, 25, 15], [0, 34, 22]).puesto('percha', [6, 13, 15], [-6, 28, 14]).puesto('aire', [0, 22, 14], [0, 38, 12]);
  return o.disco('tiempo', [0, 37, 14]).ancla([0, 43, 13]).ruta([0, 1, 2], [2.5, 1, 9], ...pasos, [0, 34, 21], [0, 34, 25]);
}
function rendija(): Obra {
  const o = new Obra('rendija', 'ducto');
  o.volumen(-4, -4, 0, 4, 18, 50).salida(0, 6, 50).caja(-3.5, -4, 25, 1, 22, 50).caja(3.5, -4, 25, 1, 22, 50);
  for (const [z0, y0, z1, y1] of [[0, 0, 14, 0], [14, 0, 24, -3], [24, -3, 30, -3], [30, -3, 42, 6], [42, 6, 50, 6]]) { o.rampa(0, y0, z0, 0, y1, z1, 6); o.rampa(0, y0 + 7.2, z0, 0, y1 + 7.2, z1, 6, 0.8, 'muro'); }
  o.caja(0, 5.5, 0.5, 6, 2.6, 1).caja(0, 11.5, 49.5, 6, 2.6, 1).caja(0, 1.25, 10, 6, 0.8, 0.6, 'viga').caja(0, -1.7, 27, 6, 0.8, 0.6, 'viga').cuchilla(0, 11.6, 45, 'z', 5, 2, 0, 1.1);
  for (const z of [6, 18, 27, 38]) o.adorno('ventana', 2.95, z < 14 ? 4 : z < 30 ? 0.4 : 5, z, 0.12, 3, 0.5);
  return o.puesto('suelo', [0, -3, 28.6], [0, 6, 48]).disco('tiempo', [0, -2.4, 26]).ruta([0, 0, 2], [0, 0, 8.6], [0, 0, 13], [0, -3, 25], [0, -3, 29.4], [0, 6, 42.6, 'espera'], [0, 6, 49]);
}
function granTajo(): Obra {
  const o = new Obra('granTajo', 'caida', true);
  o.volumen(-16, -52, 0, 16, 14, 84).salida(0, -40, 84).vacio(0, -48, 40, 32, 80);
  o.losa(0, 0, 5, 14, 10, 1.4).rampa(0, 0, 9.8, 0, -18, 38, 24, 1.6).rampa(0, -20, 43, 0, -36, 68, 24, 1.6).losa(0, -40, 77, 20, 14, 1.4).prisma(0, -52, 77, 6, 6, 18, 12, 10.6);
  for (const s of [-1, 1]) { o.girada(s * 12.6, -8, 24, 1.2, 10, 32, 0, -0.56, 'viga').girada(s * 12.6, -27, 55.5, 1.2, 10, 30, 0, -0.57, 'viga').correr(s * 5, -22, 40.5, 8, 5); }
  o.prisma(0, -17, 27, 2, 6, 0.3, 3, 12).prisma(-6, -33, 52, 1.6, 5, 0.3, 2, 12).prisma(6, -36, 58, 1.6, 5, 0.3, 2, 13);
  o.cuchilla(0, -3, 33, 'z', 11, 1.5, 0, 1).cuchilla(0, -21, 62, 'z', 11, 1.6, 0.8, 1).losa(9, -8, 40, 5, 6, 0.8).prisma(9, -30, 40, 1, 1, 4, 5, 21.2, 'viga');
  o.puesto('suelo', [-6, -7.6, 22], [6, -25, 51], [-5, -40, 78], [5, -40, 78]).puesto('percha', [9, -8, 40]).puesto('aire', [-8, -6, 40], [8, -22, 66]).ancla([0, -2, 40]);
  o.riel('filo', [[-4, 1.2, 8], [-8.4, -4.4, 20], [-9.9, -12.6, 33], [-9.9, -17.8, 41], [-9.7, -25, 53], [-9.6, -31, 62.5], [-5, -37, 71]], 1, 7);
  return o.disco('tiempo', [0, -14, 40], [0, -26, 56]).disco('vida', [9, -6.6, 40]).ruta([0, 0, 2], [0, 0, 9], [5, -9, 24.2], [5, -17, 36.4], [4, -21.4, 45.4], [0, -30, 58.6], [0, -35.6, 67], [0, -40, 73], [0, -40, 83]);
}

// ── Bifurcación, ramas y nudo ──
/** Las dos ramas salen a ±x de la horqueta y todas ganan lo mismo: por eso siempre se vuelven a unir. */
export const RAMA = { x: 18, y: 6, largo: 62 };
function horqueta(): Obra {
  const o = new Obra('horqueta', 'sala');
  o.cascaron(70, -3, 38, 40, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: -18, y: 3 }, { lado: 'n', c: 18, y: 3 }, { lado: 'n', c: 0, y: 8, w: 14, h: 12 }], 'reja', false);
  o.d.salidas = [{ p: v3(-18, 3, 40), q: 0 }, { p: v3(18, 3, 40), q: 0 }]; o.d.rutas = [[], []];
  o.caja(0, -3, 20, 68, 3, 38, 'piso').prisma(0, 0, 30, 14, 14, 5, 5, 15); // el tronco que se parte: se sube por sus nudos y cada rama es una rampa que llega a su balcón
  for (const [x, y, z] of [[-4.6, 3, 23.4], [0.4, 6, 23.6], [4.6, 9, 25], [0, 12, 25.6]]) o.losa(x, y, z, 4.6, 3.8, 0.9).prisma(x, y - 2.6, z + 1.2, 1.4, 1, 3.4, 2, 1.7);
  for (const s of [-1, 1]) {
    o.rampa(s * 18, 0, 20, s * 18, 3, 29, 10).losa(s * 18, 3, 34, 16, 10).caja(s * 18, 0, 34, 14, 2.2, 9).losa(s * 29, 8, 20, 9, 14, 1).losa(s * 29, 5.5, 31, 6, 5, 0.8);
    o.rampa(s * 1.4, 15, 30, s * 14.6, 20, 31.6, 4.4, 1.6).losa(s * 18, 20, 32, 7.4, 7, 1.2).prisma(s * 18, 15.4, 33.6, 1.2, 1.2, 5, 4.6, 3.4).disco(s > 0 ? 'vida' : 'tiempo', [s * 18.6, 21.2, 32]).puesto('percha', [s * 17, 20, 31]);
    o.prisma(s * 13, 0, 9, 3, 3, 1.4, 1.4, 14).puesto('suelo', [s * 10, 0, 18], [s * 20, 0, 12], [s * 18, 3, 34]).puesto('percha', [s * 29, 8, 18]);
    const r = o.d.rutas[s < 0 ? 0 : 1]; for (const p of [[0, 0, 2], [s * 8, 0, 12], [s * 18, 0, 19], [s * 18, 3, 30], [s * 18, 3, 39]]) r.push({ p: v3(p[0], p[1], p[2]) });
  }
  return o.puesto('aire', [0, 12, 18]).disco('tiempo', [29, 9.2, 20]).disco('vida', [-29, 9.2, 20]).ancla([0, 20, 14]).cierra();
}
function ramaPuente(): Obra {
  const o = new Obra('ramaPuente', 'puente'); o.d.premio = 'tiempo';
  o.cascaron(34, -24, 26, 62, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 6 }, { lado: 'o', c: 20, y: 8, w: 14, h: 9 }], 'reja', false).salida(0, 6, 62).vacio(0, -19, 31, 32, 60);
  const f = (x: number, y: number, z: number, w: number, l: number): void => { o.losa(x, y, z, w, l, 1.2); o.prisma(x, y - 10, z, 1, 1, w * 0.8, l * 0.8, 8.8); };
  f(0, 0, 4, 10, 8); f(-6, 1.6, 15, 6, 6); f(-8, 3.6, 25, 7, 7); f(1, 4, 30, 6, 6); f(7, 5, 40, 7, 7); f(0, 6, 56, 12, 12); o.fragil(4, 5.6, 48, 4, 4);
  o.correr(11, 3, 28, 22, 6).prisma(12, -20, 18, 1, 1, 1, 1, 32, 'viga').prisma(12, -20, 38, 1, 1, 1, 1, 32, 'viga').viento(8, -2, 14, 6, 11, 6, 13).prisma(-13, -24, 34, 6, 6, 0.4, 0.4, 44);
  o.puesto('suelo', [-8, 3.6, 25], [7, 5, 40], [0, 6, 57]).puesto('percha', [7, 5, 41]).puesto('aire', [0, 12, 34]).ancla([0, 15, 20], [0, 17, 44]).disco('tiempo', [8, 9, 14], [9.6, 9.6, 28], [0, 9, 35]);
  return o.ruta([0, 0, 2], [-2, 0, 7.2], [-6, 1.6, 15], [-8, 3.6, 24], [1, 4, 30], [6, 5, 38.6], [4, 5.6, 48], [0, 6, 54], [0, 6, 61]);
}
function ramaPozo(): Obra {
  const o = new Obra('ramaPozo', 'pozo'); o.d.premio = 'vida';
  o.cascaron(28, -20, 22, 62, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 6 }, { lado: 'e', c: 31, y: 2, w: 20, h: 12 }], 'reja').salida(0, 6, 62);
  o.losa(0, 0, 6, 26, 10).losa(-8, -8, 18, 10, 12).losa(4, -14, 28, 14, 10).caja(8, -19, 24, 10, 3, 10, 'pieza').prisma(0, -19, 40, 12, 10, 6, 6, 18).fundido(0, -18.6, 46, 26, 14).viento(-8, -19, 48, 9, 9, 8, 14.5).viento(9, -19, 48, 7, 7, 8, 14.5);
  o.losa(-9, -12, 38, 8, 8).losa(9, -10, 38, 8, 8).losa(0, 6, 57, 26, 9).losa(0, 0, 40, 9, 6);
  o.puesto('suelo', [-8, -8, 18], [4, -14, 28], [5, 6, 57], [-5, 6, 57]).puesto('percha', [0, 0, 40], [9, -10, 38]).puesto('aire', [0, 8, 32]).disco('vida', [8, -12.6, 30], [0, 1.4, 40]).disco('tiempo', [9, -8.6, 38]).ancla([0, 17, 24], [0, 17, 46]);
  return o.ruta([0, 0, 2], [-6, 0, 10], [-8, -8, 18], [-4, -8, 23], [2, -14, 28], [-6, -12, 36], [-8.6, -12, 40], [-8, 6, 53.4], [0, 6, 57], [0, 6, 61]);
}
function ramaPasillo(): Obra {
  const o = new Obra('ramaPasillo', 'pasillo'); o.d.premio = 'filo';
  o.cascaron(20, -4, 20, 62, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 6 }, { lado: 'o', c: 30, y: 7, w: 24, h: 8 }], 'reja').salida(0, 6, 62);
  o.caja(0, -3, 10, 18, 3, 18, 'piso').rampa(0, 0, 18.6, 0, 3, 28, 18).caja(0, -3, 35, 18, 6, 14.4, 'piso').rampa(-5, 3, 41.8, -5, 6, 50, 8).caja(0, -3, 55.6, 18, 9, 11, 'piso').caja(5, -3, 46, 8, 1, 8, 'muro').fundido(4.6, -1, 46, 9, 8);
  for (const s of [-1, 1]) for (const z of [12, 30, 40]) o.prisma(s * 6.4, z < 20 ? 0 : 3, z, 2.2, 2.2, 1.2, 1.2, z < 20 ? 15 : 12);
  o.losa(7.4, 7.4, 34, 3.2, 14, 0.7, 'viga').correr(8.75, 3.6, 46, 12, 5).prensa(-5, 6, 53, 7, 3, 5, 3);
  o.puesto('suelo', [-4, 3, 33], [4, 3, 33], [0, 3, 38], [0, 0, 14], [3, 6, 57]).puesto('percha', [7.4, 7.4, 37]).puesto('aire', [0, 13, 44]).disco('tiempo', [7.4, 8.6, 35]);
  return o.ruta([0, 0, 2], [0, 0, 18], [0, 3, 29], [-3, 3, 41], [-5, 6, 50.4, 'espera'], [-3, 6, 56], [0, 6, 61]);
}
function ramaDucto(): Obra {
  const o = new Obra('ramaDucto', 'ducto'); o.d.premio = 'tiempo';
  o.volumen(-5, -13, 0, 5, 15, 62).salida(0, 6, 62).caja(-4.5, -13, 31, 1, 28, 62).caja(4.5, -13, 31, 1, 28, 62);
  for (const [z0, y0, z1, y1] of [[0, 0, 6, 0], [6, 0, 22, -9], [22, -9, 32, -9], [32, -9, 40, -5], [48, 1, 56, 6], [56, 6, 62, 6]]) o.rampa(0, y0, z0, 0, y1, z1, 8);
  for (const [z0, y0, z1, y1] of [[0, 0, 6, 0], [6, 0, 22, -9], [22, -9, 32, -9], [32, -9, 44, 6], [44, 6, 62, 6]]) o.rampa(0, y0 + 8, z0, 0, y1 + 8, z1, 8, 0.8, 'muro');
  o.caja(0, 5.5, 0.5, 8, 3, 1).caja(0, 11.5, 61.5, 8, 3.2, 1).viento(0, -12, 44, 8, 4.5, 8, 14).caja(0, -13, 44, 8, 1, 9).cuchilla(0, -8.2, 27, 'y', 3.4, 2);
  for (const z of [10, 27, 52]) o.adorno('ventana', 3.95, z < 20 ? 2 : z < 40 ? -5 : 7, z, 0.12, 2, 1.4);
  return o.puesto('suelo', [0, -9, 30], [0, 6, 58]).disco('tiempo', [0, -4, 16], [0, 0, 44], [3, -8, 27]).ruta([0, 0, 2], [0, 0, 6], [0, -9, 22.4], [3.4, -9, 27], [0, -9, 32], [0, -5, 39.4], [0, 1, 48.8], [0, 6, 57], [0, 6, 61]);
}
function nudo(l = false): Obra {
  const o = new Obra('nudo', 'sala');
  o.cascaron(70, -3, 40, 44, [{ lado: 's', c: -18, y: 0 }, { lado: 's', c: 18, y: 0 }, l ? { lado: 'o', c: 34, y: 5 } : { lado: 'n', c: 0, y: 5 }, { lado: 's', c: 0, y: 7, w: 14, h: 12 }], 'reja', false);
  if (l) o.salida(-35, 5, 34, 3); else o.salida(0, 5, 44);
  o.d.entradas = [{ p: v3(-18, 0, 0), q: 0 }, { p: v3(18, 0, 0), q: 0 }]; o.d.rutas = [[], []];
  o.caja(0, -3, 22, 68, 3, 42, 'piso').rampa(0, 0, 21, 0, 5, 32, 12).losa(0, 5, 37.5, 30, 11).caja(0, 0, 37.5, 26, 4, 9);
  o.girada(-6, 9, 18, 3.4, 3.4, 30, 0.95, 0.3).girada(6, 9, 18, 3.4, 3.4, 30, -0.95, 0.3).girada(0, 15, 24, 3, 3, 26, PI / 2, 0.12); // las ramas que se vuelven a trenzar
  for (const s of [-1, 1]) {
    o.losa(s * 28.4, 5, 34, 13, 12).rampa(s * 27, 0, 16, s * 27, 5, 28.4, 8).losa(s * 28, 10.6, 14, 10, 12).losa(s * 18.6, 5, 35, 6, 5, 0.8).losa(s * 21, 7.8, 24, 5, 4, 0.8).prisma(s * 12, 0, 8, 3, 3, 1.6, 1.6, 12);
    o.puesto('suelo', [s * 12, 0, 16], [s * 20, 0, 22], [s * 27, 5, 34], [s * 8, 5, 38]).puesto('percha', [s * 28, 10.6, 14]);
    const r = o.d.rutas[s < 0 ? 0 : 1]; for (const p of l ? [[s * 18, 0, 2], [s * 8, 0, 14], ...(s > 0 ? [[-8, 0, 13]] : []), [-27, 0, 14.6], [-27, 5, 30], [-34, 5, 34]] : [[s * 18, 0, 2], [s * 8, 0, 14], [0, 0, 20], [0, 5, 33], [0, 5, 43]]) r.push({ p: v3(p[0], p[1], p[2]) });
  }
  return o.puesto('aire', [0, 14, 30], [0, 18, 14]).disco('tiempo', [28, 12, 14]).disco('vida', [-28, 12, 14]).ancla([0, 22, 20]).cierra();
}

// ── Arenas de cada región (donde entran los jefes) y la cima ──
function arena(id: string, l: boolean, centro: (o: Obra) => void): Obra {
  const o = new Obra(id, 'sala');
  o.cascaron(76, -8, 40, 76, [{ lado: 's', c: 0, y: 0 }, l ? { lado: 'o', c: 66, y: 12 } : { lado: 'n', c: 0, y: 12 }, { lado: 'e', c: 36, y: 19, w: 24, h: 12 }, { lado: 'o', c: 36, y: 19, w: 24, h: 12 }], 'reja', false);
  if (l) o.salida(-38, 12, 66, 3); else o.salida(0, 12, 76);
  o.caja(0, -8, 8, 74, 8, 14, 'piso').caja(0, -8, 66, 74, 8, 18, 'piso').caja(-29, -8, 36, 16, 8, 42, 'piso').caja(29, -8, 36, 16, 8, 42, 'piso').caja(0, -8, 36, 42, 1.4, 42);
  for (const s of [-1, 1]) {
    o.rampa(s * 32, 0, 18, s * 32, 6, 32, 8).losa(s * 32, 6, 38, 9, 13).rampa(s * 32, 6, 44, s * 32, 12, 58, 8).losa(s * 28, 12, 66, 17, 16).losa(s * 33, 20, 38, 7, 12, 0.8).viento(s * 25.2, 0.4, 38, 4.4, 23, 7, 14).correr(s * 36.75, 7, 20, 18, 7);
    o.losa(s * 20, 7, 38, 5, 6, 0.8).prisma(s * 16, 0, 59, 4, 4, 3, 3, 10).puesto('suelo', [s * 14, 0, 9], [s * 25.5, 0, 24], [s * 10, 0, 59], [s * 32, 6, 38], [s * 26, 12, 66], [s * 6, 12, 68]).puesto('percha', [s * 33, 20, 38], [s * 24, 12, 62], [s * 20, 7, 38]).puesto('aire', [s * 16, 17, 48], [s * 12, 18, 24]);
  }
  o.losa(0, 12, 69, 42, 12).ancla([0, 32, 22], [0, 32, 52], [22, 30, 38], [-22, 30, 38]).disco('tiempo', [33, 21.4, 38], [0, 14, 66]).disco('vida', [-33, 21.4, 38]);
  o.anillo('cadena', [[0, 1.3, 17.5], [8.6, 2.2, 19.5], [12.6, 5.6, 28], [12.8, 6.4, 38], [12.6, 5.9, 48], [8.6, 2.4, 56.5], [0, 1.3, 58.5], [-8.6, 2.4, 56.5], [-12.6, 5.9, 48], [-12.8, 6.4, 38], [-12.6, 5.6, 28], [-8.6, 2.2, 19.5]]);
  centro(o); return o.cierra().ruta([0, 0, 3], [-22, 0, 9], [-32, 0, 16], [-32, 6, 34], [-32, 6, 43], [-32, 12, 59], ...(l ? [[-37, 12, 66]] : [[-24, 12, 68], [0, 12, 70], [0, 12, 75]]) as [number, number, number][]);
}
const arenaFragua = (l = false): Obra => arena('arenaFragua', l, (o) => { // el yunque en su lago de acero
  o.fundido(0, -2.6, 36, 42, 42).prisma(0, -6.6, 36, 10, 14, 8, 11, 6.6).prisma(0, 0, 36, 8, 11, 18, 24, 4).adorno('brasa', 0, 4.1, 36, 6, 0.4, 10);
  for (const [x, z] of [[-14, 24], [14, 24], [-14, 48], [14, 48]]) o.prisma(x, -6.6, z, 5, 5, 4, 4, 8.6, 'muro');
  o.losa(0, 7.5, 53, 6, 6, 0.8).prensa(0, 4.02, 36, 7, 7, 8, 4.2, 0, 3).puesto('suelo', [-6, 4, 28], [6, 4, 44]);
});
const arenaViento = (l = false): Obra => arena('arenaViento', l, (o) => { // discos flotantes sobre un ojo de viento
  o.vacio(0, -5.4, 36, 42, 42).viento(0, -5, 36, 12, 24, 12, 13).losa(0, 6, 22, 8, 7, 0.9).losa(0, 9, 50, 8, 7, 0.9);
  for (const [x, y, z] of [[-13, 2, 28], [13, 2, 28], [-13, 4.6, 46], [13, 4.6, 46]]) { o.fragil(x, y, z, 7, 7); o.adorno('cadena', x, y, z, 0, 36 - y, 0); }
  o.prisma(0, 26, 36, 16, 16, 6, 6, 12).puesto('suelo', [0, 6, 22], [0, 9, 50]);
});
const arenaFilo = (l = false): Obra => arena('arenaFilo', l, (o) => { // la gran aguja y sus manecillas
  o.vacio(0, -5.4, 36, 42, 42); for (const a of [0, PI / 4]) o.girada(0, 1, 36, 22, 4, 22, a, 0);
  o.prisma(0, -6.6, 36, 10, 10, 18, 18, 5.6).prisma(0, 3, 36, 4, 4, 0.5, 0.5, 34, 'viga');
  o.cuchilla(0, 4.3, 36, 'y', 17, 0.8).cuchilla(0, 10, 36, 'y', 17, -0.6).girada(-17, 6, 24, 1.2, 14, 9, 0.6, 0.3).girada(17, 6, 48, 1.2, 14, 9, 0.6, -0.3).puesto('suelo', [-7, 3, 36], [7, 3, 36]);
});
const arenaTemple = (l = false): Obra => arena('arenaTemple', l, (o) => { // la cisterna de la campana: la marea la vuelve pileta o pozo
  o.agua(0, -8, 38, 74, 74, -5.6, 0.75).losa(0, 7.5, 53, 7, 6, 0.8).losa(0, 7.5, 19, 7, 6, 0.8);
  for (const [x, z] of [[-14, 22], [14, 22], [-14, 50], [14, 50]]) o.flota(x, -5.5, z, 5.5, 5.5, 6.4); for (const s of [-1, 1]) o.vapor(s * 17, -6.6, 36, 2, 24, 4.4, s > 0 ? 0 : 0.5, 19).puesto('agua', [s * 9, -6, 26], [s * 9, -6, 46]);
});
type Trio = [number, number, number];
/** La cima: se sube hasta la primera hoja y ahí espera HARDLINE. Encima cuelgan otras dos; cada vez que pierde un tercio, la tinta se come la de abajo (hardline.ts). */
function cima(): Obra {
  const o = new Obra('cima', 'puente', true), Z = 70; o.volumen(-40, -26, 0, 40, 96, 108).salida(0, 12, 108).losa(0, 0, 8, 26, 16, 2).prisma(0, -26, 8, 6, 4, 22, 12, 24);
  o.rampa(0, 0, 15.6, 0, 6, 28, 12).losa(0, 6, 34, 30, 13, 2).prisma(0, -26, 34, 8, 5, 26, 11, 30).rampa(-9, 6, 40, -9, 12, 51, 9).rampa(9, 6, 40, 9, 12, 51, 9).losa(0, 12, 72, 62, 44, 2.4).prisma(0, -26, 72, 10, 8, 54, 36, 35.6).vacio(0, -21, 54, 80, 108);
  const ps: Trio[] = [[-9, 12, 54], [0, 12, 64]], trepa = (y0: number, r0: number, r1: number, a0: number, n: number): Trio[] => Array.from({ length: n }, (_, k): Trio => { const a = a0 + k * 0.44, r = r0 + ((r1 - r0) * k) / n; return [Math.sin(a) * r, y0 + 2.2 * (k + 1), Z + Math.cos(a) * r]; });
  for (const s of [-1, 1]) o.prisma(s * 15, 6, 34, 3, 3, 0.4, 0.4, 20).prisma(s * 35, -26, 24, 7, 7, 0.4, 0.4, 52).prisma(s * 24, 12, 80, 3.4, 3.4, 2.6, 2.6, 4.4).prisma(s * 11, 12, 86, 3.4, 3.4, 2.6, 2.6, 3).puesto('suelo', [s * 8, 6, 34], [s * 16, 12, 64], [s * 22, 12, 72]).puesto('percha', [s * 18, 12, 88]).puesto('aire', [s * 14, 20, 60]);
  // segunda hoja: un anillo de losas con el centro partido; tercera: la más chica, sin nada donde esconderse
  const hoja = (y: number, r: number, n: number, w: number, giro: number): void => { for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2 + giro; o.girada(Math.sin(a) * r, y - 0.6, Z + Math.cos(a) * r, w, 1.2, 9.4, a, 0, 'piso'); } };
  const uno = trepa(12, 31, 29, 2.3, 8), dos = trepa(32, 27, 21.5, 0.4, 8); for (const [x, y, z] of [...uno, ...dos]) o.losa(x, y, z, 6, 6, 0.7);
  hoja(32, 19.5, 10, 13.4, 0); o.losa(0, 32, Z, 20, 20, 1.4); for (const [x, z] of [[14.5, 0], [-14.5, 0], [0, 14.5], [0, -14.5]]) o.losa(x, 32, Z + z, x ? 11 : 6, x ? 6 : 11, 1.2);
  hoja(52, 13.5, 8, 12.4, 0.39); o.losa(0, 52, Z, 21, 21, 1.4); for (const s of [-1, 1]) o.prisma(s * 9, 52, Z - 9, 1.6, 1.6, 1.2, 1.2, 2.4).prisma(s * 9, 52, Z + 9, 1.6, 1.6, 1.2, 1.2, 2.4);
  // dos chorros de aire por piso, que recién soplan cuando toca subir
  for (const s of [-1, 1]) o.viento(s * 27.5, 12.2, 58, 4, 35.5, 4, 15).viento(s * 22.6, 32.2, Z - 12, 3.6, 55.5, 3.6, 15);
  const V = o.d.peligros.filter((q) => q.t === 'viento') as { acto?: number }[]; V.forEach((q, i) => { q.acto = i % 4 === 0 || i % 4 === 2 ? 1 : 2; });
  ps.push([24, 12, 56], ...uno, [0, 32, Z - 19], [0, 32, Z], [0, 32, Z + 18], ...dos, [0, 52, Z - 13], [0, 52, Z]);
  o.prisma(0, 12, 90, 9, 5, 6, 3.4, 1).adorno('altar', 0, 13, 90, 1.6, 7, 0.5).ancla([0, 24, 30], [0, 26, 52], [-20, 44, Z], [20, 44, Z], [0, 62, Z]).disco('vida', [0, 7.2, 34], [0, 33.2, Z + 18]).disco('tiempo', [0, 53.2, Z - 13]);
  return o.ruta([0, 0, 2], [0, 0, 15], [0, 6, 29], [-9, 6, 39], ...ps);
}

const F: Region[] = ['fragua'], W: Region[] = ['viento'], A: Region[] = ['temple'], L: Region[] = ['filo'], T: Region[] = ['fragua', 'viento', 'temple', 'filo'];
/** Tramos sueltos: el generador elige entre estos. */
export const TRAMOS: Ficha[] = [
  { id: 'chimenea', regiones: F, hacer: chimenea, ancho: [1.4, 1.4] }, { id: 'cuba', regiones: F, hacer: cuba, ancho: [1.2, 1.2] }, { id: 'sangradera', regiones: F, hacer: sangradera },
  { id: 'fundicion', regiones: F, hacer: fundicion, gira: true }, { id: 'martillos', regiones: F, hacer: martillos, ancho: [1.4, 1] }, { id: 'cornisa', regiones: ['fragua', 'viento'], hacer: cornisa },
  { id: 'crisol', regiones: F, hacer: crisol }, { id: 'organo', regiones: W, hacer: organo }, { id: 'noria', regiones: A, hacer: noria }, { id: 'telar', regiones: L, hacer: telar },
  { id: 'puenteRoto', regiones: W, hacer: puenteRoto }, { id: 'galeria', regiones: W, hacer: galeria, ancho: [1.25, 1] }, { id: 'campanario', regiones: W, hacer: campanario, ancho: [1.35, 1.35] },
  { id: 'caida', regiones: T, hacer: caida, ancho: [1.3, 1.3] }, { id: 'salonColgante', regiones: W, hacer: salonColgante }, { id: 'cano', regiones: W, hacer: cano },
  { id: 'acequia', regiones: A, hacer: acequia, ancho: [1.3, 1] }, { id: 'cisterna', regiones: A, hacer: cisterna, gira: true }, { id: 'valvulas', regiones: A, hacer: valvulas }, { id: 'esclusas', regiones: A, hacer: esclusas, ancho: [1.15, 1.15] },
  { id: 'acueducto', regiones: A, hacer: acueducto }, { id: 'sumidero', regiones: A, hacer: sumidero }, { id: 'rebosadero', regiones: A, hacer: rebosadero },
  { id: 'reloj', regiones: L, hacer: reloj, gira: true }, { id: 'agujas', regiones: L, hacer: agujas }, { id: 'hojas', regiones: L, hacer: hojas, ancho: [1.4, 1] },
  { id: 'vaina', regiones: L, hacer: vaina, ancho: [1.4, 1.2] }, { id: 'rendija', regiones: L, hacer: rendija }, { id: 'granTajo', regiones: L, hacer: granTajo },
  { id: 'comedor', regiones: F, hacer: comedor }, { id: 'azotea', regiones: W, hacer: azotea }, { id: 'banos', regiones: A, hacer: banos }, { id: 'biblioteca', regiones: L, hacer: biblioteca }, { id: 'escalinata', regiones: T, hacer: escalinata },
  { id: 'torreon', regiones: T, hacer: torreon, gira: true }, { id: 'callejon', regiones: ['viento', 'filo'], hacer: callejon },
  { id: 'trebol', regiones: ['viento', 'temple'], hacer: trebol }, { id: 'estrella', regiones: ['fragua', 'filo'], hacer: estrella }, { id: 'caracol', regiones: ['temple', 'filo'], hacer: caracol }, { id: 'quebrada', regiones: ['fragua', 'viento', 'temple'], hacer: quebrada }, { id: 'medialuna', regiones: ['viento', 'temple'], hacer: medialuna }, { id: 'panal', regiones: ['fragua', 'filo'], hacer: panal },
  ...NUEVAS, ...REINOS,
  ...SUBIDAS, // las cuatro trepadas largas
];
export const RAMAS: Ficha[] = [
  { id: 'ramaPuente', regiones: T, hacer: ramaPuente }, { id: 'ramaPozo', regiones: T, hacer: ramaPozo },
  { id: 'ramaPasillo', regiones: T, hacer: ramaPasillo, ancho: [1.25, 1] }, { id: 'ramaDucto', regiones: T, hacer: ramaDucto },
];
export const FIJOS: Ficha[] = [
  { id: 'raiz', regiones: F, hacer: raiz }, { id: 'zaguan', regiones: F, hacer: zaguan }, { id: 'cocina', regiones: F, hacer: cocina }, { id: 'horqueta', regiones: T, hacer: horqueta }, { id: 'nudo', regiones: T, hacer: nudo, gira: true },
  { id: 'arenaFragua', regiones: F, hacer: arenaFragua, gira: true }, { id: 'arenaViento', regiones: W, hacer: arenaViento, gira: true }, { id: 'arenaTemple', regiones: A, hacer: arenaTemple, gira: true }, { id: 'arenaFilo', regiones: L, hacer: arenaFilo, gira: true },
  { id: 'arenaAltaFragua', regiones: F, hacer: torreFragua, gira: true }, { id: 'arenaAltaViento', regiones: W, hacer: torreViento, gira: true }, { id: 'arenaAltaTemple', regiones: A, hacer: torreTemple, gira: true }, { id: 'arenaAltaFilo', regiones: L, hacer: torreFilo, gira: true },
  { id: 'cima', regiones: L, hacer: cima },
];
/** Salas de las puertas selladas: el generador no las usa, se levantan al entrar. */
export const SELLADAS: Ficha[] = [{ id: 'selloAire', regiones: T, hacer: selloAire }, { id: 'selloRiel', regiones: T, hacer: selloRiel }, { id: 'selloCadena', regiones: T, hacer: selloCadena }];
/** Por dónde se puede entrar al castillo. */
export const INICIOS = ['raiz', 'zaguan', 'cocina'];
/** Donde el reto es otro: los jefes, la cima y las salas selladas. */
const SANAS = new Set(['arenaFragua', 'arenaViento', 'arenaTemple', 'arenaFilo', 'arenaAltaFragua', 'arenaAltaViento', 'arenaAltaTemple', 'arenaAltaFilo', 'cima', 'raiz', ...SUBIDAS.map((f) => f.id), 'selloAire', 'selloRiel', 'selloCadena']);
const hechos = new Map<string, TramoDato>();
/** Los datos de un tramo por su nombre, dibujados una sola vez. */
export function tramo(id: string): TramoDato {
  const ya = hechos.get(id); if (ya) return ya;
  const [base, lado] = id.split('/'), f = [...TRAMOS, ...RAMAS, ...FIJOS, ...SELLADAS].find((t) => t.id === base); if (!f || (lado === 'l' && !f.gira)) throw new Error(`No existe el tramo ${id}`);
  const entera = !lado?.includes('i'); colgar(entera); const o = f.hacer(!!lado?.includes('l')), d = o.d; if (f.ancho) ensanchar(d, ...f.ancho); if (!SANAS.has(base)) { quebrar(d); descalzar(d); correrHitos(d); } perfilar(d); if (!lado?.includes('l')) trapecios(d); asomar(o); colgar(true); if (!entera) limpiar(d); hechos.set(id, d); return d;
}
/** Dibuja todos los tramos, de a uno por vuelta: quien arranca el juego lo reparte para no frenar la página. */
export function* templar(): Generator<void, void> { for (const id of TODOS) if (!hechos.has(id)) { tramo(id); yield; } }
/** Las formas en que puede salir un tramo. */
export const formas = (id: string): string[] => ([...TRAMOS, ...FIJOS].find((f) => f.id === id)?.gira ? [id, `${id}/l`] : [id]);
export const TODOS = [...TRAMOS, ...RAMAS, ...FIJOS].flatMap((t) => formas(t.id));
