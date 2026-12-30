// Los reinos: lugares que no son salas del castillo. Aldeas, monumentos, cuevas e islas, a cielo abierto o adentro de la roca.
// Coordenadas locales como en `tramos.ts`: se entra por el origen mirando a +Z. El paisaje (árboles, ventanas, velas…) son adornos que dibuja `render/paisaje.ts`.
import type { Mat } from './colision.ts';
import { v3 } from './vec.ts';
import { Obra, PUERTA, type Adorno, type Paisaje } from './obra.ts';
import type { Ficha } from './tramos.ts';
import type { Region } from './obra.ts';

type P3 = [number, number, number];
const T: Region[] = ['fragua', 'viento', 'temple', 'filo'], TAU = Math.PI * 2;
/** Azar fijo para que cada roca sea distinta pero siempre la misma. */
const bamboleo = (n: number): number => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const lugar = (id: string, tipo: 'pozo' | 'pasillo' | 'sala' | 'puente', paisaje: Paisaje, fuera = true): Obra => { const o = new Obra(id, tipo, fuera); o.d.paisaje = paisaje; return o; };
/** Aro irregular de `n` puntas. */
const aro = (x: number, y: number, z: number, r: number, n: number, s: number, tiembla = 0.14): P3[] => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * TAU, q = r * (1 - tiembla * bamboleo(s + k * 3.7)); return [x + Math.sin(a) * q, y, z + Math.cos(a) * q]; });
/** Isla: un piso de pasto o losa y, abajo, la raíz de roca que cuelga. */
function isla(o: Obra, x: number, y: number, z: number, r: number, alto: number, s: number): void {
  o.casco([...aro(x, y, z, r, 10, s), ...aro(x, y - 1.3, z, r * 0.97, 10, s)], 'piso').casco([...aro(x, y - 1.3, z, r * 0.94, 9, s + 5), ...aro(x, y - alto * 0.5, z, r * 0.62, 9, s + 9)], 'pieza');
  o.casco([...aro(x + 0.3, y - alto * 0.5, z, r * 0.6, 7, s + 11), [x + (bamboleo(s) - 0.5) * r * 0.5, y - alto, z + (bamboleo(s + 1) - 0.5) * r * 0.5]], 'pieza');
}
/** Peñasco. */
const roca = (o: Obra, x: number, y: number, z: number, r: number, h: number, s: number, punta = 0.45): void => { o.casco([...aro(x, y, z, r, 7, s, 0.3), ...aro(x + (bamboleo(s) - 0.5) * r * 0.4, y + h * 0.6, z, r * 0.8, 6, s + 2, 0.3), ...aro(x, y + h, z, r * punta, 5, s + 4, 0.3)], 'pieza'); };
/** Colmillo de roca que cuelga o crece. */
const colmillo = (o: Obra, x: number, y: number, z: number, r: number, h: number, s: number): void => { o.casco([...aro(x, y, z, r, 6, s, 0.25), [x + (bamboleo(s) - 0.5) * r, y + h, z + (bamboleo(s + 8) - 0.5) * r]], 'pieza'); };
const pon = (o: Obra, t: Adorno['t'], d: string, x: number, y: number, z: number, e: P3 = [1, 1, 1], yaw = 0): void => { o.adorno(t, x, y, z, e[0], e[1], e[2], yaw, d); };
/** Casa que se puede trepar: el cuerpo, el techo a dos aguas y, para el dibujo, hacia dónde da la puerta. `w` es el frente. */
function casa(o: Obra, x: number, y: number, z: number, w: number, f: number, h: number, yaw: number, techo = 3.4): void {
  const gira = Math.abs(Math.sin(yaw)) > 0.5, sx = gira ? f : w, sz = gira ? w : f; o.caja(x, y, z, sx, h, sz, 'muro'); const a = sx / 2 + 0.7, b = sz / 2 + 0.7, t = y + h;
  o.casco(gira ? [[x - a, t, z - b], [x + a, t, z - b], [x - a, t, z + b], [x + a, t, z + b], [x, t + techo, z - b], [x, t + techo, z + b]].map((p) => p as P3) : [[x - a, t, z - b], [x - a, t, z + b], [x + a, t, z - b], [x + a, t, z + b], [x - a, t + techo, z], [x + a, t + techo, z]], 'pieza');
  pon(o, 'casa', '', x, y, z, [w, h, f], yaw);
}
/** El arco por donde se sale, y sobre él un muro invisible: la pelea no se saltea por arriba. */
function porton(o: Obra, y: number, z: number, ancho: number, alto = 9): void {
  const m = PUERTA.w / 2; for (const s of [-1, 1]) { o.caja(s * (m + 1.1), y, z, 2.2, PUERTA.h + 1.6, 1.4, 'muro'); const l = ancho / 2 - m - 2.2; if (l > 0.1) o.caja(s * (m + 2.2 + l / 2), y, z, l, alto + PUERTA.h, 0.4, 'invisible'); }
  o.caja(0, y + PUERTA.h, z, PUERTA.w, 1.6, 1.4, 'muro').caja(0, y + PUERTA.h + 1.6, z, PUERTA.w + 4.4, alto, 0.4, 'invisible');
}
/** Camino en espiral alrededor de (x, z), de `a0` a `a1` en vueltas. */
function espiral(o: Obra, x: number, z: number, r0: number, r1: number, y0: number, y1: number, a0: number, a1: number, g = 1): P3[] {
  const n = Math.ceil(Math.abs(a1 - a0) * 20), en = (k: number, r: number): P3 => { const a = (a0 + ((a1 - a0) * k) / n) * TAU; return [x + Math.sin(a) * r, y0 + ((y1 - y0) * k) / n, z + Math.cos(a) * r]; }, ruta: P3[] = [];
  for (let k = 0; k < n; k++) { const ps = [en(k, r0), en(k, r1), en(k + 1, r1), en(k + 1, r0)]; o.casco(ps.flatMap(([a, y, c]): P3[] => [[a, y, c], [a, y - g, c]]), 'piso'); if (k % 2) ruta.push(en(k, (r0 + r1) / 2)); }
  return ruta;
}
const tablon = (o: Obra, a: P3, b: P3, ancho = 3.6): void => { o.rampa(...a, ...b, ancho, 0.45, 'piso'); pon(o, 'soga', '', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, [ancho, b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2])], Math.atan2(b[0] - a[0], b[2] - a[2])); };

// ── Pequeñas ciudades ──
/** La aldea: una plaza con su fuente, casas para trepar y el barrio alto detrás de la escalinata. */
export function aldea(): Obra {
  const o = lugar('aldea', 'sala', 'pueblo'); o.volumen(-33, -16, 0, 33, 32, 84).salida(0, 6, 84);
  o.losa(0, 0, 30, 60, 60, 1.6).losa(0, 6, 72, 60, 24, 7.6).prisma(0, -15, 42, 26, 40, 58, 82, 13.4, 'pieza'); o.rampa(0, 0, 49, 0, 6, 60.4, 10); for (const s of [-1, 1]) o.caja(s * 5.6, 0, 55, 1.2, 6.6, 10, 'muro');
  for (const [k, [x, z, w, f, h]] of ([[-17, 11, 10, 10, 6.4], [17.5, 12, 11, 9, 8], [-18, 28, 10, 9, 8.6], [18, 29, 10, 10, 6], [-17, 45, 11, 10, 6.6], [17.5, 46, 10, 9, 9]] as const).entries()) casa(o, x, 0, z, w, f, h, k % 2 ? -Math.PI / 2 : Math.PI / 2);
  casa(o, -17, 6, 74, 12, 10, 7, Math.PI); casa(o, 18, 6, 73, 10, 10, 5.6, Math.PI); o.caja(9.4, 6, 79, 4.6, 15, 4.6, 'muro').prisma(9.4, 21, 79, 5.8, 5.8, 0.4, 0.4, 6); pon(o, 'reloj', '', 9.4, 17.6, 79, [4.6, 1, 4.6]);
  o.casco([...aro(0, 0, 29, 4.2, 8, 1, 0), ...aro(0, 1, 29, 4, 8, 1, 0)], 'pieza').prisma(0, 1, 29, 1.6, 1.6, 0.9, 0.9, 4.2); pon(o, 'fuente', '', 0, 1, 29, [4, 4.2, 4]);
  for (const [x, z] of [[-7, 19], [7, 19], [-7, 40], [7, 40]]) pon(o, 'farol', '', x, 0, z, [1, 4.4, 1]); for (const [x, z, h] of [[-27, 20, 8], [27, 37, 9], [-27.5, 53, 7], [27, 4, 7]] as const) pon(o, 'arbol', '', x, 0, z, [3.4, h, 3.4]); for (const [x, z] of [[-10, 36], [11, 21]]) { o.caja(x, 0, z, 3.6, 1.1, 1.8, 'pieza'); pon(o, 'toldo', '', x, 1.1, z, [4, 2.8, 3]); }
  pon(o, 'banderines', '', 0, 9, 20, [24, 1, 1]); pon(o, 'banderines', '', 0, 9.4, 38, [24, 1, 1]); porton(o, 6, 83.4, 60); o.correr(-12.6, 2.4, 45, 9, 4);
  o.riel('cadena', [[-16, 11.4, 14], [-6, 10.4, 21], [5, 11.4, 30], [11, 13, 38], [15, 14.8, 45]]).vacio(0, -14, 42, 66, 84).puesto('suelo', [-8, 0, 24], [8, 0, 24], [-9, 0, 45], [9, 0, 38], [-6, 6, 70], [7, 6, 68]).puesto('percha', [-18, 12.2, 28], [18, 9.6, 29], [-17, 16.6, 74]).puesto('aire', [-9, 12, 34], [10, 13, 24], [0, 15, 58]);
  return o.ancla([0, 17, 30], [0, 19, 58]).disco('tiempo', [-18, 13.6, 28], [18, 16.6, 73]).disco('vida', [25, 1.4, 21]).cierra().ruta([0, 0, 2], [0, 0, 14], [6.5, 0, 24], [6.5, 0, 34], [0, 0, 45], [0, 0, 48], [0, 6, 62], [0, 6, 83]);
}
/** El mercado: una calle en escalones entre casas altas, con puentes de lado a lado y toldos para rebotar. */
export function mercado(): Obra {
  const o = lugar('mercado', 'pasillo', 'pueblo'); o.volumen(-20, -9, 0, 20, 34, 88).salida(0, 12, 88);
  for (let k = 0; k < 4; k++) { const y = k * 4, z = k * 22; o.caja(0, y - 5, z + 11, 22, 5, 22, 'piso'); if (k < 3) { const s = k % 2 ? -1 : 1; o.rampa(s * 6, y, z + 12, s * 6, y + 4, z + 22.4, 7); }
    for (const s of [-1, 1]) { casa(o, s * 15.4, y - 4, z + 5.6, 9.6, 8, 12 + ((k + (s > 0 ? 1 : 0)) % 2) * 3, s > 0 ? -Math.PI / 2 : Math.PI / 2); casa(o, s * 15.6, y - 4, z + 16.4, 10, 8.4, 14 - ((k + (s > 0 ? 1 : 0)) % 2) * 3, s > 0 ? -Math.PI / 2 : Math.PI / 2); }
    const s = k % 2 ? 1 : -1; o.caja(s * 7.8, y, z + 15, 2.4, 1.1, 4, 'pieza'); pon(o, 'toldo', '', s * 7.8, y + 1.1, z + 15, [4.4, 2.6, 3], (-s * Math.PI) / 2); pon(o, 'farol', '', -s * 9.6, y, z + 3.4, [1, 4.4, 1]); pon(o, 'banderines', '', 0, y + 8.6, z + 9, [21, 1, 1]); }
  for (const [y, z] of [[9.4, 33], [15, 60]]) o.losa(0, y, z, 22, 3, 0.8);
  o.correr(10.9, 2.2, 31, 12, 4).correr(-10.9, 6.4, 53, 12, 4).riel('cadena', [[-6, 7, 20], [-3, 11.4, 34], [4, 14.4, 48], [5, 18, 62], [1, 18.6, 74]]).puesto('suelo', [-4, 0, 9], [4, 4, 28], [-5, 8, 50], [4, 12, 72]).puesto('percha', [0, 9.4, 33], [0, 15, 60]).puesto('aire', [0, 11, 24], [0, 19, 66]);
  return o.ancla([0, 17, 40]).disco('tiempo', [0, 10.8, 33], [0, 16.4, 60]).ruta([0, 0, 2], [6, 0, 10], [6, 4, 23.4], [0, 4, 28], [-6, 4, 32.4], [-6, 8, 45.4], [0, 8, 50], [6, 8, 54.4], [6, 12, 67.4], [0, 12, 78], [0, 12, 87]);
}

// ── Monumentos ──
/** Los huesos de la mano: por dónde va cada dedo y qué tan gordo es. */
export const DEDOS: [P3[], number[]][] = [...([[-14.4, 0.8], [-7.4, 1.05], [7.4, 1], [14.4, 0.86]] as const).map(([x, l]): [P3[], number[]] => [[[x, 6, 68], [x * 1.05, 10 * l + 4, 77], [x * 1.05, 21 * l + 2, 78], [x, 27 * l + 1, 71]], [2.9, 2.7, 2.4, 1.7]]), [[[15, 5.4, 53], [22, 9, 57], [24.4, 15, 62], [21, 20, 64]], [3.1, 2.9, 2.4, 1.7]]];
/** La mano: una mano de piedra del tamaño de una plaza, con la palma hacia arriba. Se sube por la muñeca y se sale entre los dedos. */
export function mano(): Obra {
  const o = lugar('mano', 'sala', 'monumento'); o.volumen(-32, -20, 0, 32, 34, 90).salida(0, 8, 90); isla(o, 0, 0, 13, 15, 15, 3);
  // el antebrazo, partido en tres: se sube de pulsera en pulsera
  const brazo = (z0: number, z1: number): void => { const f = (z: number, y: number): P3[] => { const k = (z - 24) / 20, w = 6.5 + k * 2.5; return [[-w, k * 8 + y, z], [w, k * 8 + y, z]]; }; o.casco([...f(z0, 0), ...f(z1, 0), ...f(z0, -3.4), ...f(z1, -3.4)], 'piso'); }; brazo(24, 29.4); brazo(33.4, 37.4); brazo(41, 44.2); o.d.retos = [{ a: v3(0, 2.16, 29.4), b: v3(0, 3.76, 33.4), w: 13 }, { a: v3(0, 5.36, 37.4), b: v3(0, 6.8, 41), w: 14 }, { a: v3(0, 8, 70), b: v3(0, 8, 75), w: 7.4 }];
  o.casco([[-9, 8, 43.6], [9, 8, 43.6], [-17, 8, 52], [17, 8, 52], [-17.5, 8, 70], [17.5, 8, 70], [-7, 2, 45], [7, 2, 45], [-14, 2, 54], [14, 2, 54], [-15, 3, 69], [15, 3, 69]], 'piso').losa(0, 8, 82.5, 7.4, 15, 1.4);
  const dedo = (ps: P3[], rs: number[]): void => { /* el casco de cada falange lleva catorce puntas: por eso el dibujo las reconoce */ for (let i = 0; i + 1 < ps.length; i++) { const [a, b] = [ps[i], ps[i + 1]], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), f = d.map((q) => q / l), lx = Math.hypot(f[1], f[2]) || 1, v: P3[] = []; for (const [q, r] of [[a, rs[i]], [b, rs[i + 1]]] as const) for (let k = 0; k < 7; k++) { const g = (k / 7) * TAU, c = Math.cos(g) * r, s = Math.sin(g) * r; v.push([q[0] + c, q[1] + (s * f[2]) / lx, q[2] - (s * f[1]) / lx]); } o.casco(v, 'pieza'); } };
  for (const [ps, rs] of DEDOS) dedo(ps, rs); isla(o, -23, 5, 44, 5, 8, 21); isla(o, 25, 3, 34, 5.4, 9, 31);
  for (const [x, y, z, h] of [[-9, 0, 9, 7], [9, 0, 13, 8], [-23, 5, 45, 6], [26, 3, 35, 6]] as const) pon(o, 'arbol', '', x, y, z, [3, h, 3]); pon(o, 'anillo', '', 7.8, 15, 77.6, [3.4, 1, 3.4]); porton(o, 8, 89.4, 7.6, 4);
  o.riel('cadena', [[-15, 9.4, 48], [-20, 13, 58], [-13, 18, 66], [0, 21, 70], [13, 18, 66]]).vacio(0, -17, 45, 64, 90).viento(-23, 6, 52, 5, 18, 5, 15).puesto('suelo', [-7, 8, 52], [7, 8, 52], [-10, 8, 63], [10, 8, 62], [0, 8, 66]).puesto('percha', [-23, 5, 43]).puesto('aire', [-9, 18, 56], [10, 19, 58], [0, 22, 66]);
  return o.ancla([0, 20, 46], [0, 23, 62]).disco('tiempo', [-23, 6.6, 42], [25, 4.6, 32]).disco('vida', [0, 9.4, 58]).cierra().ruta([0, 0, 2], [0, 0, 22], [0, 1.4, 28], [0, 4.2, 35], [0, 7.4, 43], [0, 8, 50], [0, 8, 68], [0, 8, 89]);
}
/** El zigurat: cuatro escalones de gigante, una escalera recta y, arriba, el aro que enmarca el escudo de HARDLINE, tachado. */
export function zigurat(): Obra {
  const o = lugar('zigurat', 'sala', 'monumento'); o.volumen(-32, -14, 0, 32, 38, 80).salida(0, 12, 80); o.losa(0, 0, 31, 62, 62, 1.6).prisma(0, -13, 31, 30, 30, 58, 58, 11.4, 'pieza');
  for (let k = 0; k < 4; k++) { const l = 42 - k * 9; o.caja(0, k * 3, 36, l, 3, l, k % 2 ? 'muro' : 'piso'); } o.rampa(0, 0, 8.4, 0, 12, 28.6, 7, 1); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) o.caja(s * 4.4, 0, 12 + k * 4.8, 1.6, 3.2 * (k + 1), 4.6, 'pieza');
  o.losa(0, 12, 60.6, 6.6, 38, 1.2); for (const s of [-1, 1]) for (const z of [6, 56]) { o.prisma(s * 26, 0, z, 4, 4, 2.4, 2.4, 15, 'muro').prisma(s * 26, 15, z, 2.4, 2.4, 0.1, 0.1, 2.6); pon(o, 'runas', '', s * 26, 0, z, [4, 15, 4]); }
  for (let k = 0; k < 14; k++) { if (k === 7 || k === 6) continue; const a = ((k + 0.5) / 14) * TAU, b = ((k + 1.5) / 14) * TAU, p = (g: number, r: number): [number, number] => [Math.sin(g) * r, 21.5 + Math.cos(g) * r]; o.casco([p(a, 6.4), p(a, 8.6), p(b, 6.4), p(b, 8.6)].flatMap(([x, y]): P3[] => [[x, y, 41], [x, y, 43]]), 'pieza'); }
  pon(o, 'sol', '', 0, 21.5, 42, [5, 5, 1]); for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) pon(o, 'fuego', '', s * 4.4, 3.2 * (k + 1) + 1.5, 12 + k * 4.8, [1.3, 2, 1.3]); pon(o, 'arbol', '', s * 27, 0, 30, [3.2, 8, 3.2]); } porton(o, 12, 79.4, 6.8, 4);
  o.correr(-21.3, 0.4, 36, 24, 2.4).riel('cadena', [[-24, 2, 12], [-27, 6, 28], [-24, 11, 44], [-12, 16, 54], [0, 18, 60]]).vacio(0, -12, 40, 64, 80).puesto('suelo', [-13, 0, 10], [13, 0, 10], [-19, 3, 30], [19, 3, 42], [-14, 6, 44], [14, 6, 28], [4, 12, 34]).puesto('percha', [-10, 9, 27], [10, 9, 45]).puesto('aire', [-14, 14, 22], [15, 16, 36], [0, 19, 52]);
  return o.ancla([0, 24, 24], [0, 19, 58]).disco('tiempo', [-26, 1.4, 50], [26, 1.4, 14]).disco('vida', [0, 13.4, 38]).cierra().ruta([0, 0, 2], [0, 0, 8], [0, 12, 30], [0, 12, 42], [0, 12, 62], [0, 12, 79]);
}

// ── Adentro de la roca ──
/** La caverna: un lago quieto, cornisas y colmillos por todos lados. La luz sale de los cristales. */
export function caverna(): Obra {
  const o = lugar('caverna', 'sala', 'cueva', false); o.cascaron(56, -6, 26, 74, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 6 }], 'cerrado', false).salida(0, 6, 74); o.caja(0, -6, 37, 54, 1.4, 72, 'piso');
  o.caja(0, -5, 8, 54, 5, 14, 'piso').agua(0, -4.6, 34, 54, 38, -2.4, -1.4).caja(0, -5, 63, 54, 5, 20, 'piso').rampa(0, 0, 54, 0, 6, 64.6, 9).rampa(22, -4.6, 41, 22, 0, 53.6, 6).rampa(-22, -4.6, 27, -22, 0, 14.4, 6).caja(0, 0, 68.6, 30, 6, 9, 'piso');
  for (const [x, z, r, s] of [[-3, 19.5, 4.4, 2], [3.4, 28, 4.4, 5], [-4, 36.5, 4.6, 8], [2, 46.6, 4.8, 12], [-15, 27, 4.6, 15], [15, 38, 4.8, 18]]) o.casco([...aro(x, 0, z, r, 8, s), ...aro(x, -5, z, r * 1.25, 8, s + 1)], 'piso');
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { const q = k * 7.3 + (s > 0 ? 40 : 0), z = 5 + k * 8; o.casco([...aro(s * 29, -6, z, 7.4, 7, q, 0.34).map((p): P3 => [Math.max(-27.6, Math.min(27.6, p[0])), p[1], p[2]]), ...aro(s * 29, 8 + bamboleo(q) * 6, z, 5.6, 7, q + 3, 0.34).map((p): P3 => [Math.max(-27.6, Math.min(27.6, p[0])), p[1], p[2]]), ...aro(s * 30, 25.4, z, 10, 7, q + 6, 0.3).map((p): P3 => [Math.max(-27.6, Math.min(27.6, p[0])), p[1], p[2]])], 'pieza'); }
  for (let k = 0; k < 16; k++) { const x = -19 + bamboleo(k + 0.4) * 38, z = 10 + bamboleo(k + 60) * 54; colmillo(o, x, 25.2, z, 1.5 + bamboleo(k + 9) * 2, -4 - bamboleo(k + 20) * 7, k); } for (const [x, z, h] of [[-18, 9, 5], [18, 10, 7], [-19, 57, 6], [18, 58, 8]] as const) colmillo(o, x, 0, z, 2.2, h, x + z);
  for (const [x, y, z, r] of [[-20, 0, 13, 2.4], [20, 0, 4.5, 2], [-15, 0, 27, 1.5], [16.5, 0, 39, 1.8], [-20, 0, 64, 2.6], [12, 6, 70, 2], [-12, 6, 71, 1.7], [21, -4.6, 24, 3]]) pon(o, 'cristal', '', x, y, z, [r, r * 1.9, r]); for (const [x, y, z] of [[-12, 0, 6], [11, 0, 12], [12.4, 0, 37], [-8, 0, 58], [21, 0, 66]]) pon(o, 'hongo', '', x, y, z, [1.4, 2.2, 1.4]);
  roca(o, -11, 0, 11, 2.4, 3, 77); roca(o, 11, 0, 56, 2.6, 3.4, 81); o.caja(0, 6 + PUERTA.h, 72.6, 12, 1.4, 1, 'pieza');
  o.riel('cadena', [[-18, 3, 10], [-16, 8, 24], [-6, 12, 36], [8, 12, 46], [12, 11, 58]]).puesto('suelo', [-7, 0, 9], [7, 0, 9], [-15, 0, 26], [15, 0, 37], [-10, 0, 63], [10, 0, 60], [6, 6, 68]).puesto('aire', [-10, 10, 28], [11, 11, 40], [0, 14, 54]).puesto('percha', [-9, 6, 68]).ancla([0, 15, 26], [0, 16, 44]).disco('tiempo', [-15, 1.4, 28.6], [15, 1.4, 40]).disco('vida', [22, 1.4, 62]).cierra();
  return o.ruta([0, 0, 2], [0, 0, 12], [-3, 0, 19.5], [3.4, 0, 28], [-4, 0, 36.5], [2, 0, 46.6], [1, 0, 54], [0, 6, 66], [0, 6, 73]);
}
/** La geoda: un pozo tapizado de cristal con el camino enroscado y una corriente que sube por el centro. */
export function geoda(): Obra {
  const o = lugar('geoda', 'pozo', 'cueva', false); o.cascaron(42, -3, 38, 42, [{ lado: 's', c: 0, y: 0 }, { lado: 'n', c: 0, y: 22 }], 'cerrado', false).salida(0, 22, 42); o.caja(0, -3, 21, 40, 3, 40, 'piso');
  const ruta = espiral(o, 0, 21, 9.6, 15.6, 0, 22, 0.42, -1, 1.4); o.losa(0, 22, 37.4, 9, 7.4, 1.4); for (const [x, z] of [[-19, 2], [19, 2], [-19, 40], [19, 40]]) for (let k = 0; k < 3; k++) colmillo(o, x * (1 - k * 0.06), -3 + k * 13, z, 4.4, 16, x + k * 5);
  for (let k = 0; k < 15; k++) { const a = bamboleo(k * 2.3) * TAU, y = 2 + bamboleo(k + 3) * 30, c = Math.cos(a), s = Math.sin(a), m = 19.6 / Math.max(Math.abs(s), Math.abs(c)); if (c > 0.6 && y > 15 && y < 32) continue; if (c < -0.6 && y < 9) continue; pon(o, 'cristal', 'muro', s * m, y, 21 + c * m, [1.7, 4.2, 1.7], a + Math.PI); }
  for (const [x, z, r] of [[-3.4, 23, 2.4], [4, 18, 2], [2.4, 25.4, 1.4]]) pon(o, 'cristal', '', x, 0, z, [r, r * 2.6, r]);
  o.viento(0, 0, 21, 8, 24, 8, 17).puesto('suelo', [-6, 0, 12], [7, 0, 30], [3, 22, 37]).puesto('aire', [0, 12, 21], [-4, 24, 20]).ancla([0, 30, 21]).disco('tiempo', [0, 17, 21], [0, 1.4, 34]); return o.ruta([0, 0, 2], [5, 0, 8.4], ...ruta, [0, 22, 36], [0, 22, 41]);
}

// ── En el aire ──
/** El archipiélago: seis islas sueltas unidas por puentes de tablas, y corrientes para las que quedaron lejos. */
export function islas(): Obra {
  const o = lugar('islas', 'puente', 'islas'); o.volumen(-36, -24, 0, 36, 36, 92).salida(0, 12, 92); const L: [number, number, number, number, number][] = [[0, 0, 8, 9.6, 13], [13, 2.4, 27, 8.6, 12], [-6, 5, 44, 9.6, 14], [-17, 8.6, 63, 8.4, 12], [1, 12, 80, 12.4, 16]];
  for (const [k, [x, y, z, r, h]] of L.entries()) isla(o, x, y, z, r, h, k * 13 + 1); const de = (a: number, b: number): void => { const [p, q] = [L[a], L[b]], d = Math.hypot(q[0] - p[0], q[2] - p[2]), u = (q[0] - p[0]) / d, w = (q[2] - p[2]) / d; tablon(o, [p[0] + u * (p[3] - 1.9), p[1] + 0.02, p[2] + w * (p[3] - 1.9)], [q[0] - u * (q[3] - 1.9), q[1] + 0.02, q[2] - w * (q[3] - 1.9)]); }; for (const k of [0, 1, 2, 3]) de(k, k + 1);
  isla(o, -23, 4, 24, 5.6, 9, 71); isla(o, 23, 12, 52, 6, 10, 83); isla(o, 24, -3, 8, 4.4, 8, 91); o.viento(18, -14, 41, 6, 20, 6, 15).viento(-17, -14, 34, 5, 16, 5, 15);
  for (const [x, y, z, h] of [[-5, 0, 6, 8], [17, 2.4, 30, 7], [-11, 5, 47, 9], [-21, 8.6, 66, 7], [9, 12, 82, 9], [-8, 12, 84, 7], [24, 12, 54, 8], [-24, 4, 25, 6]] as const) pon(o, 'arbol', '', x, y, z, [3.4, h, 3.4]); for (const [x, y, z] of [[-4.6, 0, 11.6], [17.8, 2.4, 22.6], [1, 5, 45.6], [-11.4, 8.6, 63], [-7, 12, 77.5]]) pon(o, 'hongo', '', x, y, z, [1.2, 1.7, 1.2]); casa(o, 24, -3, 8, 3.6, 3.6, 3, Math.PI / 2, 1.8);
  pon(o, 'cascada', '', 4, 12, 69, [3, 15, 1], Math.PI); pon(o, 'cascada', '', 21.2, 2.4, 25, [2.4, 13, 1], Math.PI / 2); porton(o, 12, 91.4, 9, 4);
  o.riel('cadena', [[18, 3.8, 32], [20, 11, 40], [15, 15.4, 52], [11, 16, 66], [6, 15, 76]]).vacio(0, -21, 46, 72, 92).puesto('suelo', [3, 0, 12], [13, 2.4, 29], [-4, 5, 48], [-16, 8.6, 62], [0, 12, 82]).puesto('percha', [23, 12, 51]).puesto('aire', [4, 10, 34], [-16, 14, 46], [10, 18, 70]);
  return o.ancla([4, 15, 36], [-10, 19, 60]).disco('tiempo', [23, 13.4, 50], [-23, 5.4, 22]).disco('vida', [21, -1.6, 7]).ruta([0, 0, 2], [0, 0, 8], [13, 2.4, 27], [-6, 5, 44], [-17, 8.6, 63], [0, 12, 79], [0, 12, 91]);
}
/** El molino: una loma en terrazas que flota sola, y arriba las aspas, que no paran por nadie. */
export function loma(): Obra {
  const o = lugar('loma', 'sala', 'islas'); o.volumen(-32, -20, 0, 32, 36, 84).salida(0, 7, 84); isla(o, 0, 0, 30, 30, 18, 5); o.losa(0, 0, 4, 8, 8, 1.2); o.casco([...aro(1, 3.5, 36, 21, 11, 40, 0.08), ...aro(1, -0.4, 36, 21.6, 11, 40, 0.08)], 'piso').casco([...aro(0, 7, 43, 13.4, 10, 60, 0.06), ...aro(0, 3, 43, 14, 10, 60, 0.06)], 'piso');
  o.rampa(-8, 0, 7, -8, 3.5, 20, 6).rampa(7, 3.5, 20.6, 7, 7, 33.4, 6).losa(0, 7, 69.4, 7, 29, 1.2); o.casco([...aro(-10.4, 7, 47, 4.4, 8, 7, 0), ...aro(-10.4, 19, 47, 3, 8, 7, 0)], 'muro').casco([...aro(-10.4, 19, 47, 3.8, 8, 7, 0), [-10.4, 23, 47]], 'pieza'); pon(o, 'molino', '', -10.4, 7, 47, [4.4, 12, 4.4], Math.PI);
  o.cuchilla(-10.4, 17.6, 41.8, 'z', 8, 1.1).cuchilla(-10.4, 17.6, 41.8, 'z', 8, 1.1, Math.PI / 2).cuchilla(-10.4, 17.6, 41.8, 'z', 8, 1.1, Math.PI).cuchilla(-10.4, 17.6, 41.8, 'z', 8, 1.1, Math.PI * 1.5); casa(o, 18.6, 0, 14, 7, 7, 4.6, -Math.PI / 2, 2.8); casa(o, -21, 0, 24, 6.6, 7, 4.4, Math.PI / 2, 2.6);
  for (const [x, y, z, h] of [[-14, 0, 9.6, 8], [23.6, 0, 34, 9], [-22.6, 0, 40, 8], [15.4, 3.5, 44, 7], [9, 7, 50, 7]] as const) pon(o, 'arbol', '', x, y, z, [3.4, h, 3.4]); for (const [x, y, z, w] of [[8, 0, 9.4, 7], [16, 3.5, 30, 6], [-13, 3.5, 30, 6]] as const) pon(o, 'trigo', '', x, y, z, [w, 1.1, 5]); pon(o, 'cerca', '', 0, 7, 56.6, [10, 1, 1]); porton(o, 7, 83.4, 7.2, 4);
  o.riel('cadena', [[16.2, 8.8, 13.4], [20.4, 9.4, 28], [16, 12, 42], [6, 13, 52], [0, 11, 62]]).vacio(0, -17, 42, 64, 84).viento(26, -8, 24, 5, 16, 5, 15).puesto('suelo', [3, 0, 12], [-14, 0, 17], [13, 3.5, 26], [-15, 3.5, 34], [4, 7, 40], [2, 7, 51]).puesto('percha', [18.6, 7.4, 14]).puesto('aire', [10, 13, 24], [-6, 15, 30], [8, 17, 46]);
  return o.ancla([0, 19, 30], [0, 18, 60]).disco('tiempo', [-21, 9.2, 24], [21, 4.9, 37]).disco('vida', [4, 8.4, 47]).cierra().ruta([0, 0, 2], [-8, 0, 6.6], [-8, 3.5, 21.4], [0, 3.5, 21], [7, 3.5, 20.4], [7, 7, 34.6], [0, 7, 54], [0, 7, 83]);
}
/** El galeón: un barco anclado en el cielo. Se aborda por la tabla y se sale por el castillo de popa. */
export function galeon(): Obra {
  const o = lugar('galeon', 'sala', 'barco'); o.volumen(-26, -16, 0, 26, 42, 92).salida(0, 5, 92); isla(o, 0, 0, 5, 7, 10, 9); tablon(o, [0, 0.02, 9.6], [0, 1, 17.4], 4.4);
  o.casco([[0, 1, 14.4], [-4, 1, 16], [4, 1, 16], [-8.4, 1, 26], [8.4, 1, 26], [-9.4, 1, 44], [9.4, 1, 44], [-8.6, 1, 72], [8.6, 1, 72], [0, -1, 17], [-8.6, -0.4, 44], [8.6, -0.4, 44], [-8, -0.4, 72], [8, -0.4, 72]], 'piso').casco([[0, -1, 16.6], [-7.6, -0.4, 28], [7.6, -0.4, 28], [-8.6, -0.4, 46], [8.6, -0.4, 46], [-8, -0.4, 72], [8, -0.4, 72], [0, -8, 28], [-3, -9.6, 46], [3, -9.6, 46], [-2, -8, 71], [2, -8, 71]], 'muro');
  o.caja(0, 1, 66.6, 17, 4, 11, 'piso').rampa(-5.6, 1, 50, -5.6, 5, 61.6, 4.4).rampa(5.6, 1, 50, 5.6, 5, 61.6, 4.4).losa(0, 5, 81.6, 7, 21, 1); for (const s of [-1, 1]) { o.casco([[s * 8.8, 1, 27], [s * 9.4, 1, 44], [s * 8.7, 1, 61], [s * 8.2, 1, 27], [s * 8.8, 1, 44], [s * 8.1, 1, 61], [s * 8.8, 2.1, 27], [s * 9.4, 2.1, 44], [s * 8.7, 2.1, 61], [s * 8.2, 2.1, 27], [s * 8.8, 2.1, 44], [s * 8.1, 2.1, 61]], 'viga'); for (const z of [32, 41, 46]) { o.caja(s * 7, 1, z, 2.2, 1.2, 1.2, 'pieza'); pon(o, 'canon', '', s * 7, 2.2, z, [1, 1, 2.6], (s * Math.PI) / 2); } }
  for (const [z, h] of [[30, 27], [47, 32]] as const) { o.prisma(0, 1, z, 1.7, 1.7, 0.9, 0.9, h, 'viga').caja(0, h * 0.52, z, 15, 0.7, 0.7, 'viga').losa(0, h * 0.78, z, 4.4, 4.4, 0.5); pon(o, 'vela', '', 0, h * 0.52, z - 0.7, [14, h * 0.27, 1]); } pon(o, 'mascaron', '', 0, 1, 15, [1, 1, 5]); for (const s of [-1, 1]) for (const z of [29, 45]) pon(o, 'farol', '', s * 8.7, 2.1, z, [0.7, 2.2, 0.7]); pon(o, 'farol', '', -7.4, 5, 71, [1, 3.4, 1]); pon(o, 'farol', '', 7.4, 5, 71, [1, 3.4, 1]); isla(o, -19, 6, 38, 4.6, 8, 14); isla(o, 20, 12, 58, 4.8, 8, 19); pon(o, 'arbol', '', 20, 12, 59, [2.6, 6, 2.6]); porton(o, 5, 91.4, 7.2, 4);
  o.riel('cadena', [[-7, 3.4, 28], [-10, 9, 38], [-4, 15, 50], [6, 17, 60], [4, 12, 72]]).vacio(0, -14, 46, 52, 92).viento(-13.6, -10, 46, 5, 14, 6, 15).viento(14, -10, 52, 5, 18, 6, 15).puesto('suelo', [-4, 1, 27], [4, 1, 34], [-4, 1, 43], [0, 1, 55], [0, 5, 65]).puesto('percha', [1.4, 25, 47], [-19, 6, 38]).puesto('aire', [-9, 10, 34], [10, 13, 44], [0, 14, 60]);
  for (const s of [-1, 1]) for (const [x, z, k] of [[7.3, 24.6, 0.92], [7.4, 57, 1.24], [7.4, 58.4, 0.92], [6.1, 24.2, 1.07], [7.2, 37, 1.07]] as const) o.caja(s * x, 1, z, k, k, k, 'bulto'); o.caja(2.6, 5, 70.6, 2, 2.3, 0.4, 'bulto'); // la carga estibada y el timón, que dibuja `detalle.ts`
  return o.ancla([5, 17, 38], [0, 19, 62]).disco('tiempo', [-19, 7.4, 37], [20, 13.4, 56]).disco('vida', [0, 2.4, 57]).cierra().ruta([0, 0, 2], [0, 0, 8], [0, 1, 19], [3.4, 1, 28], [3.4, 1, 40], [5.6, 1, 49.4], [5.6, 5, 63], [0, 5, 70], [0, 5, 91]);
}
/** El faro: un peñasco solo, el camino que lo rodea y la luz arriba de todo. */
export function atalaya(): Obra {
  const o = lugar('atalaya', 'pozo', 'monumento'); o.volumen(-24, -20, 0, 24, 48, 48).salida(0, 20, 48); isla(o, 0, 0, 23, 22, 17, 25); o.losa(0, 0, 2.4, 8, 4.8, 1.2);
  const c = (x: number, y: number, z: number, r: number, s: number, h: number, m: Mat): Obra => o.casco([...aro(x, y, z, r, 10, 0, 0), ...aro(x, y + h, z, s, 10, 0, 0)], m); c(0, 0, 23, 7.2, 5.6, 26, 'muro'); c(0, 26, 23, 7.6, 7.6, 0.9, 'piso'); c(0, 33, 23, 5.4, 0.4, 4.4, 'pieza'); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; o.caja(Math.sin(a) * 4.6, 26.9, 23 + Math.cos(a) * 4.6, 0.5, 6.1, 0.5, 'viga'); }
  const ruta = espiral(o, 0, 23, 6.6, 12, 0, 20, 0.42, -1, 1.2); o.losa(0, 20, 39.4, 6.6, 17.4, 1.2); pon(o, 'faro', '', 0, 26.9, 23, [3, 6, 3]); casa(o, 15, 0, 14, 6, 6, 4.2, -Math.PI / 2, 2.6); for (const [x, z, h] of [[-15, 14, 7], [-16, 31, 8], [14, 33, 7]]) pon(o, 'arbol', '', x, 0, z, [3, h, 3]); porton(o, 20, 47.4, 6.8, 4);
  o.riel('cadena', [[14, 2, 24], [17, 8, 32], [11, 15.6, 39], [5, 21.4, 42.4], [-6, 23, 41], [-14, 25, 28], [-7, 28.6, 22]]).vacio(0, -17, 24, 48, 48).viento(-17, -10, 22, 5, 24, 5, 15).puesto('suelo', [-9, 0, 8], [15, 0, 24], [0, 20, 38]).puesto('percha', [-6.4, 26.9, 23]).puesto('aire', [17, 12, 24], [-16, 17, 30]);
  return o.ancla([0, 27, 41]).disco('tiempo', [-14.6, 1.4, 23], [6.4, 28.3, 23]).ruta([0, 0, 1], [6, 0, 5], ...ruta, [0, 20, 36], [0, 20, 47]);
}

/** Con la clave escrita: el nombre de una función cambia al compilar. */
export const REINOS: Ficha[] = Object.entries({ aldea, mercado, mano, zigurat, caverna, geoda, islas, loma, galeon, atalaya }).map(([id, hacer]) => ({ id, regiones: T, hacer, reino: true }));
