// Lote 05: cinco salas de EL TEMPLE. El muelle del ancla, la fuente de los deseos, el dique seco, el desagüe y el lavadero.
import type { Ficha } from '../tramos.ts';
import { Obra } from '../obra.ts';
import { v3 } from '../vec.ts';
import { cuna, losa, plano, polar, recinto } from '../formas.ts';
import { azul, rebote } from '../fuera.ts';

type P2 = [number, number]; type P3 = [number, number, number];
type Mat = 'muro' | 'piso' | 'pieza' | 'viga';
const G = Math.PI / 180;
/** Azar fijo: la sala sale siempre igual. */
const az = (i: number): number => { const s = Math.sin(i * 91.71 + 12.3) * 43758.55; return s - Math.floor(s); };

// ── El taller de formas ──
/** Cuerpo de revolución de n lados: perfil de [radio, altura], un bloque por tramo. */
function torno(o: Obra, x: number, z: number, perfil: P2[], n: number, mat: Mat = 'pieza', giro = 0): void {
  for (let i = 0; i + 1 < perfil.length; i++) o.casco([perfil[i], perfil[i + 1]].flatMap(([r, y]) => Array.from({ length: n }, (_, k): P3 => { const a = (k / n) * Math.PI * 2 + giro * G; return [x + Math.sin(a) * r, y, z + Math.cos(a) * r]; })), mat);
}
/** Anillo hueco de piezas rectas, entre dos radios y dos alturas; 0° mira a +Z y 90° a +X. */
function aro(o: Obra, x: number, z: number, r0: number, r1: number, y0: number, y1: number, n: number, mat: Mat = 'pieza', de = 0, a = 360): void {
  for (let k = 0; k < n; k++) { const v: P3[] = []; for (const u of [de + (a * k) / n, de + (a * (k + 1)) / n]) for (const r of [r0, r1]) for (const y of [y0, y1]) v.push([x + Math.sin(u * G) * r, y, z + Math.cos(u * G) * r]); o.casco(v, mat); }
}
/** Un palo redondo (o caño, o hierro) de a hasta b. */
function palo(o: Obra, a: P3, b: P3, ra: number, rb = ra, mat: Mat = 'viga', n = 6): void {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]), e = d.map((q) => q / l);
  const s = Math.abs(e[1]) > 0.98 ? [1, 0, 0] : [e[2], 0, -e[0]], ls = Math.hypot(s[0], s[1], s[2]), u = s.map((q) => q / ls), w = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
  const cara = (p: P3, r: number): P3[] => Array.from({ length: n }, (_, k): P3 => { const t = ((k + 0.5) / n) * Math.PI * 2, c = Math.cos(t) * r, q = Math.sin(t) * r; return [p[0] + u[0] * c + w[0] * q, p[1] + u[1] * c + w[1] * q, p[2] + u[2] * c + w[2] * q]; });
  o.casco([...cara(a, ra), ...cara(b, rb)], mat);
}
/** Varios palos seguidos: una pieza curva. */
function curva(o: Obra, ps: P3[], ra: number, rb = ra, mat: Mat = 'viga', n = 6): void {
  for (let i = 0; i + 1 < ps.length; i++) palo(o, ps[i], ps[i + 1], ra + ((rb - ra) * i) / (ps.length - 1), ra + ((rb - ra) * (i + 1)) / (ps.length - 1), mat, n);
}
/** El agua pinta espuma según la caja que envuelve a cada pieza: en lo redondo o torcido sale un manchón blanco, así que esas piezas no la piden. */
const sinEspuma = (o: Obra): void => { o.d.solidos[o.d.solidos.length - 1].ejes = [v3(1), v3(0, 0.9, 0.436), v3(0, 0, 1)]; };
/** El alma maciza de una pieza grande, escondida adentro: ahí sí se calcula la espuma, y queda tapada. */
const alma = (o: Obra, x: number, z: number, sx: number, sz: number, y1: number): void => { o.caja(x, -4.6, z, sx, y1 + 4.6, sz, 'pieza'); };
/** Peñasco con la cara de arriba plana en `y1`: la falda quebrada y bloques que se le fueron desprendiendo. */
function penasco(o: Obra, x: number, z: number, r: number, y1: number, y0: number, semilla: number): void {
  const v: P3[] = [], n = 7;
  for (const [y, k, giro, j] of [[y1, 0.98, 0, 0.1], [y1 - 0.5, 1.08, 4, 0.1], [y1 - 2.4, 0.96, 24, 0.2], [y0 + 2, 1.14, 8, 0.2], [y0, 1.3, 0, 0.15]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (giro + semilla * 17) * G, q = r * k * (1 + (az(semilla + i + y) - 0.5) * 2 * j); v.push([x + Math.sin(a) * q, Math.min(y1, y + (y < y1 - 1 ? (az(semilla + i * 3 + y) - 0.5) * 1.4 : 0)), z + Math.cos(a) * q]); }
  o.casco(v, 'pieza'); sinEspuma(o);
  for (let i = 0; i < 4; i++) { // los bloques desprendidos, cada uno con sus caras torcidas
    const u = (i * 95 + semilla * 41) * G, cx = x + Math.sin(u) * r * 0.98, cz = z + Math.cos(u) * r * 0.98, alto = i % 2 ? y1 - 1.6 - az(semilla + i) * 1.6 : -2.6 + az(semilla + i) * 1.8, t = r * (0.26 + az(semilla + i + 9) * 0.16);
    o.casco(Array.from({ length: 12 }, (_, k): P3 => { const a = (k % 6) * 60 * G + az(semilla + i + k) * 0.7, q = t * (k < 6 ? 0.5 + az(semilla + k + i) * 0.45 : 1.25); return [cx + Math.sin(a) * q, k < 6 ? alto + (az(semilla + k * 5) - 0.5) * 0.9 : y0 + 0.2, cz + Math.cos(a) * q]; }), 'muro'); sinEspuma(o);
  }
}
/** Repisa de algas sobre la falda de un peñasco, mirando a `u` grados: un escalón con sus mechones colgando. */
function alga(o: Obra, x: number, z: number, r: number, y: number, u: number, semilla: number): void {
  const s = Math.sin(u * G), c = Math.cos(u * G), P = (d: number, l: number, h: number): P3 => [x + s * d + c * l, h, z + c * d - s * l];
  o.casco([P(r - 0.8, -2, y), P(r - 0.8, 2, y), P(r + 1.5, -1.4, y), P(r + 1.5, 1.4, y), P(r + 0.4, -2, y - 0.5), P(r + 0.4, 2, y - 0.5), P(r - 0.8, -1.4, y - 1.4), P(r - 0.8, 1.4, y - 1.4)], 'piso');
  for (let i = 0; i < 5; i++) { const l = -1.25 + i * 0.62 + (az(semilla + i) - 0.5) * 0.2, largo = 0.9 + az(semilla + i + 7) * 1.7, w = 0.2 + az(semilla + i + 3) * 0.1, d = r + 1.42 - Math.abs(l) * 0.2; o.casco([P(d, l - w, y - 0.06), P(d, l + w, y - 0.06), P(d - 0.35, l - w, y - 0.06), P(d - 0.35, l + w, y - 0.06), P(d + 0.15, l + w * 0.3, y - largo), P(d, l - w * 0.1, y - largo)], 'viga'); }
}

// ── LOW TIDE ──
/** El muelle viejo: la marea sube y baja alrededor del ancla que quedó clavada en la roca. */
function bajamar(): Obra {
  const o = new Obra('bajamar', 'sala'), C: P2 = [6, 28];
  const ps: P2[] = [[-5, 0], [5, 0], [18, 3], [27, 11], [31, 23], [30, 36], [24, 48], [14, 55], [7, 57], [-7, 57], [-19, 52], [-25, 43], [-17, 33], [-17, 27], [-25, 17], [-19, 6]];
  recinto(o, ps, -6, 34, [[0, 1, 6.5], [8, 12, 17.5], [4, 9, 16, 9], [10, 17, 24, 8], [2, 17, 24, 6]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 12, 57); o.d.quiebra = true;
  losa(o, ps, C, -5, 1); losa(o, ps, C, 34, 1, 0.55);
  for (const z of [27, 33]) { torno(o, -16.6, z, [[1.2, -5], [1.2, 33]], 8, 'muro', 22.5); sinEspuma(o); } // las pilastras del codo
  o.agua(3, -5, 28.5, 56, 57, -3.4, -0.8);

  // ── la dársena de entrada, con su escalera de desembarco
  cuna(o, [[-5.4, 1, 0.2], [5.4, 1, 0.2], [14.6, 1, 3.8], [16.5, 1, 9], [-16.5, 1, 9], [-13.8, 1, 5]], 6, 'piso'); sinEspuma(o); alma(o, -5, 5.6, 14, 4.6, 0.4); alma(o, 7, 6, 10, 4.2, 0.2);
  o.caja(-10.5, -5, 9.8, 7, 4.8, 1.6, 'pieza').caja(-10.5, -5, 11.3, 7, 3.3, 1.4, 'pieza').caja(-10.5, -5, 12.6, 7, 1.9, 1.2, 'pieza');
  for (const x of [-15, -6, 6, 15]) torno(o, x, 8.1, [[0.45, 1], [0.34, 1.6], [0.62, 1.85], [0.5, 2.15]], 8, 'viga'); // bolardos

  // ── el muelle roto: tablones sobre dos largueros y pilotes hasta el fondo
  for (const s of [-1, 1]) { o.caja(s * 1.7, 0.2, 14, 0.5, 0.45, 10, 'viga'); for (const z of [11.5, 15, 18.4]) palo(o, [s * 2.25, -5, z], [s * 2.25, 1.55, z], 0.45, 0.36, 'viga', 8); }
  for (let i = 0; i < 9; i++) o.caja((az(i) - 0.5) * 0.3, 0.65, 9.6 + i * 1.1, 4.1 - (i === 8 ? 1 : 0), 0.35, 0.95, i % 3 === 1 ? 'pieza' : 'piso');
  o.girada(-1.2, 0.1, 19.9, 1, 0.3, 3, 0.12, -0.42, 'piso').girada(0.6, 0.35, 19.6, 1, 0.3, 2.4, -0.2, -0.22, 'piso'); // los que se partieron
  for (const [x, z, h, dx] of [[2.6, 21.3, 0.2, 0.5], [-2.8, 22.6, -0.9, -0.6], [-1.6, 24.6, -2.2, 0.3]] as const) palo(o, [x, -5, z], [x + dx, h, z + 0.3], 0.42, 0.3, 'viga', 8);

  // ── el ancla, clavada de costado en su roca
  penasco(o, 2, 31, 7.6, 1, -5, 3);
  {
    const A = 9 * G, ox = 2, oy = 1.5, Z = 31, R = (u: number, v: number, dz = 0): P3 => [ox + u * Math.cos(A) - v * Math.sin(A), oy + u * Math.sin(A) + v * Math.cos(A), Z + dz];
    palo(o, R(0, -0.8), R(0, 1.9), 1.75, 1.45, 'viga', 8); // la cruz
    palo(o, R(0, 1.6), R(0, 17.2), 1.15, 0.8, 'viga', 8); // la caña
    for (const s of [-1, 1]) {
      curva(o, [R(0, 0.5), R(s * 2.8, 0.25), R(s * 5.3, 1.2), R(s * 7.1, 3.1), R(s * 8, 5.4)], 1.15, 0.75, 'viga', 8); // los brazos
      const una = [R(s * 6.1, 4.4), R(s * 10.4, 4.2), R(s * 8.1, 10)]; o.casco(una.flatMap(([x, y, z]): P3[] => [[x, y, z - 0.5], [x, y, z + 0.5]]), 'viga'); // la uña, ancha y en punta
      palo(o, R(s * 6.1, 4.4), R(s * 8.1, 10), 0.36, 0.2, 'pieza'); palo(o, R(s * 10.4, 4.2), R(s * 8.1, 10), 0.36, 0.2, 'pieza');
    }
    palo(o, R(0, 13.4, -5.6), R(0, 13.4, 5.6), 0.62, 0.62, 'piso', 4); // el cepo, de madera
    for (const s of [-1, 1]) { palo(o, R(0, 13.4, s * 5.5), R(0, 13.4, s * 6.5), 0.85, 0.85, 'viga', 8); palo(o, R(0, 13.4, s * 1.15), R(0, 13.4, s * 1.75), 0.95, 0.95, 'viga', 8); palo(o, R(0, 13.4, s * 3.4), R(0, 13.4, s * 3.8), 0.82, 0.82, 'viga', 8); }
    palo(o, R(0, 16.6), R(0, 17.8), 1.1, 1.1, 'pieza', 8);
    const aroA: P3[] = []; for (let i = 0; i <= 14; i++) { const t = (i / 14) * Math.PI * 2; aroA.push(R(Math.sin(t) * 2.3, 19.9 - Math.cos(t) * 2.3)); } curva(o, aroA, 0.42, 0.42, 'pieza', 6); // el arganeo
    const [ax, ay, za] = R(0, 22.2); o.adorno('cadena', ax, ay - 0.3, za, 0, 29.6 - ay + 0.3, 0);
    o.caja(6.3, 29.6, Z, 47.6, 1, 1.1, 'viga'); for (const s of [-1, 1]) o.caja(ax + s * 0.9, 28.6, Z, 0.3, 1, 1.5, 'viga'); aro(o, ax, Z, 0.5, 0.8, 28.7, 29.05, 8, 'pieza'); // el pescante que la iza
  }

  // ── las rocas del este, con escalones de algas
  alma(o, 2, 31, 9.6, 6, -0.2); alma(o, 2, 31, 6, 9.6, -0.1); alma(o, 15, 19.5, 5, 5, 1.8); alma(o, 22, 30, 5, 5, 4); alma(o, 21.5, 40.5, 5.4, 4.2, 6.4); alma(o, 21.5, 40.5, 4.2, 5.4, 6.5);
  penasco(o, 15, 19.5, 4.6, 3, -5, 11); penasco(o, 22, 30, 4.5, 5.5, -5, 23); penasco(o, 21.5, 40.5, 4.4, 8, -5, 37);
  alga(o, 15, 19.5, 4.6, 1.1, 250, 1); alga(o, 22, 30, 4.5, 3.6, 270, 15); alga(o, 22, 30, 4.5, 1.2, 225, 29); alga(o, 21.5, 40.5, 4.4, 5.6, 280, 41); alga(o, 21.5, 40.5, 4.4, 2.4, 245, 55);

  // ── el malecón de arriba, sobre tres pilas, y la rampa que llega desde las rocas
  cuna(o, [[-13, 12, 48.6], [11, 12, 48.6], [12.6, 12, 52], [6.8, 12, 56.2], [6.8, 12, 57], [-6.8, 12, 57], [-7.4, 12, 56.2], [-15, 12, 52]], 1.2, 'piso');
  for (const [x, z] of [[-9, 51.5], [7.5, 51.5], [-1, 50.5]] as const) { torno(o, x, z, [[2.3, -5], [1.6, -2]], 8, 'pieza', 22.5); sinEspuma(o); torno(o, x, z, [[1.6, -2], [1.4, 8.6], [2.4, 10.8]], 8, 'pieza', 22.5); o.d.solidos.slice(-2).forEach((q) => { q.ejes = [v3(1), v3(0, 0.9, 0.436), v3(0, 0, 1)]; }); }
  o.rampa(19.2, 8, 43.4, 10.2, 12, 50.6, 4.2, 0.8, 'piso');
  torno(o, 14.8, 47, [[2, -5], [1.1, -2], [1, 7.6], [1.8, 9.3]], 8, 'pieza', 22.5); o.d.solidos.slice(-3).forEach((q) => { q.ejes = [v3(1), v3(0, 0.9, 0.436), v3(0, 0, 1)]; });
  // el cabrestante del práctico, con sus barras
  torno(o, -9, 52.6, [[1.5, 12], [1.5, 12.4], [0.85, 12.6], [0.75, 13.8], [1.15, 14.1], [1.15, 14.5]], 10, 'viga');
  for (let k = 0; k < 6; k++) { const a = k * 60 * G; palo(o, [-9 + Math.sin(a) * 0.9, 14.15, 52.6 + Math.cos(a) * 0.9], [-9 + Math.sin(a) * 2.7, 14.15, 52.6 + Math.cos(a) * 2.7], 0.16, 0.13, 'piso'); }

  // ── el paseo de la pared del oeste, colgado de sus ménsulas, y el farol
  penasco(o, -14, 17.5, 3.4, 3.4, -5, 61); alga(o, -14, 17.5, 3.4, 1, 80, 67);
  penasco(o, -12, 26, 3, 5.6, -5, 71);
  cuna(o, [[-16.2, 8, 27], [-12.4, 8, 29], [-16.2, 8, 34], [-12.4, 8, 34]], 0.8, 'piso'); cuna(o, [[-16.2, 8, 34], [-12.4, 8, 34], [-20.8, 8, 40.6], [-17, 8, 41.6]], 0.8, 'piso');
  for (const [z, ax] of [[29.5, -16.2], [33, -16.2], [39, -20.2]] as const) o.casco([[ax - 0.4, 7.2, z - 0.4], [ax - 0.4, 7.2, z + 0.4], [ax + 2.8, 7.2, z - 0.4], [ax + 2.8, 7.2, z + 0.4], [ax - 0.4, 4.4, z - 0.4], [ax - 0.4, 4.4, z + 0.4]], 'viga');
  // el farol: torre de piedra con su galería y la linterna encendida
  torno(o, -12, 44, [[3.6, -5], [2.6, -2.5], [2, 7.4], [3.5, 8.4], [3.5, 9]], 10, 'pieza'); o.d.solidos.slice(-4).forEach((q) => { q.ejes = [v3(1), v3(0, 0.9, 0.436), v3(0, 0, 1)]; });
  for (let k = 0; k < 4; k++) { const a = (45 + k * 90) * G; palo(o, [-12 + Math.sin(a) * 1.25, 9, 44 + Math.cos(a) * 1.25], [-12 + Math.sin(a) * 1.25, 12.4, 44 + Math.cos(a) * 1.25], 0.17, 0.17, 'viga'); }
  torno(o, -12, 44, [[1.75, 12.4], [1.75, 12.7], [0.25, 14.8], [0.4, 15.2], [0.12, 16]], 8, 'viga'); torno(o, -12, 44, [[0.8, 9], [0.55, 9.9]], 8, 'viga'); o.adorno('brasa', -12, 10.55, 44, 1, 1.3, 1);

  // ── lo que se mueve: balsas, cadena, pared azul
  o.flota(-6.5, -3, 23.5, 4.4, 4.4, 2.6).flota(-6.5, -3, 39, 5, 5, 2.6).flota(12, -3, 34, 4.6, 4.6, 2.6).flota(9, -3, 43.5, 4.4, 4.4, 2.6);
  o.riel('cadena', [[-4.5, 13.2, 49], [-7.6, 12, 41], [-11, 9.6, 33], [-10.4, 6.6, 24], [-6.5, 3.6, 16], [-4.6, 2.2, 8]]);
  o.girada(29.4, 12, 29.5, 0.5, 5, 9, -4.4 * G, 0, 'correr');
  azul(o, ps, 4, 11); rebote(o, ps, 4, 0.5, 3, 'carta');
  o.viento(8, -4.8, 18, 4, 9, 4, 14);

  o.puesto('suelo', [9, 1, 6], [-9, 1, 7], [-3, 1, 27], [7, 1, 34], [22.5, 5.5, 29], [8, 12, 51.5], [-4, 12, 53], [-14.4, 8, 34]).puesto('percha', [15, 3, 18], [-12, 9, 41.4], [21.5, 8, 41.5]).puesto('aire', [-6, 14, 24], [12, 15, 36], [0, 20, 44]).puesto('agua', [-9, -2.8, 31]);
  o.disco('tiempo', [2 - 14.9 * Math.sin(9 * G), 17.6, 35], [-6.5, 1.2, 39]).disco('vida', [-12, 10.4, 46.6]).ancla([-3, 25, 22], [10, 24, 40]);
  return o.cierra().ruta([0, 1, 2], [0, 1, 8.4], [0, 1, 17.6], [1.2, 1, 25], [7, 1, 25.4], [12.8, 3, 21], [16.6, 3, 22.6], [20.6, 5.5, 28], [22.4, 5.5, 32.4], [21.6, 8, 38.6], [19.6, 8, 43], [10, 12, 50.8], [2, 12, 52], [0, 12, 55.6]);
}

// ── WISHING WELL ──
/** En las salas con agua, lo redondo y lo torcido no piden espuma. */
const secar = (o: Obra): void => { for (const s of o.d.solidos) if (s.casco) s.ejes = [v3(1), v3(0, 0.9, 0.436), v3(0, 0, 1)]; };
/** La fuente de los deseos: cuatro tazas, cada una más chica y más alta, y arriba la que vuelca el cántaro. Se sube por las repisas de la pared. */
function fuente(): Obra {
  const o = new Obra('fuente', 'pozo'), Z = 22, C: P2 = [0, Z], P = polar(C), ps = Array.from({ length: 16 }, (_, k) => plano(P(-11.25 + k * 22.5, Z / Math.cos(11.25 * G))));
  recinto(o, ps, -1, 40, [[0, 1, 6.5], [8, 28, 33.5], [4, 12, 19, 5], [12, 20, 27, 5], [6, 29, 35, 5], [10, 6, 13, 5]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 28, 44);
  losa(o, ps, C, 1, 2); losa(o, ps, C, 40, 1, 0.5);

  /** Una taza: la panza que se abre desde el fuste, el labio ancho por donde se camina y el agua adentro. El labio tapa las puntas del agua. */
  const taza = (y: number, dentro: number, r: number, pie: number, hondo: number, labio: number): void => {
    if (hondo) torno(o, 0, Z, [[pie, y - hondo], [r * 0.62, y - hondo * 0.62], [r * 0.93, y - hondo * 0.22], [r, y]], 16, 'pieza', 11.25);
    aro(o, 0, Z, dentro, r, y, y + labio - 0.3, 16, 'pieza', 11.25); aro(o, 0, Z, dentro - 0.15, r + 0.25, y + labio - 0.3, y + labio, 16, 'piso', 11.25);
    o.agua(0, y, Z, 2 * dentro, 2 * dentro, y + labio - 0.55, y + labio - 0.55);
  };
  taza(1, 7.2, 10.5, 0, 0, 1.4); taza(9, 5.3, 7.8, 2.3, 2.6, 1.2); taza(16, 4, 5.9, 1.7, 2.4, 1.2); taza(22.4, 2.85, 4.2, 1.4, 2, 1.2);
  torno(o, 0, Z, [[3.2, 1], [3, 1.8], [1.7, 2.6], [1.5, 4.2], [2.3, 5.6], [2.3, 6.4]], 8, 'pieza', 22.5);
  torno(o, 0, Z, [[2.2, 9], [1.3, 10], [1.1, 11.6], [1.8, 12.8], [1.7, 13.6]], 8, 'pieza', 22.5);
  torno(o, 0, Z, [[1.7, 16], [0.95, 17], [0.85, 18.6], [1.45, 19.6], [1.4, 20.4]], 8, 'pieza', 22.5);

  // ── la estatua: una doncella de piedra que vuelca su cántaro, sostenido contra la cintura
  torno(o, 0, Z, [[2.1, 22.4], [2.1, 23.2], [1.5, 23.5], [1.5, 24.7], [1.95, 25]], 8, 'pieza', 22.5);
  torno(o, 0, Z, [[1.75, 25], [1.55, 26.2], [0.95, 28.2], [0.72, 29.5], [0.8, 29.9]], 12, 'piso'); // la falda
  torno(o, 0, Z, [[0.8, 29.9], [1.05, 31.2], [1, 31.6], [0.34, 31.95]], 10, 'piso'); // el torso
  torno(o, 0, Z, [[0.27, 31.9], [0.27, 32.35]], 8, 'piso');
  torno(o, 0, Z - 0.05, [[0.4, 32.3], [0.62, 32.75], [0.64, 33.25], [0.45, 33.65], [0.12, 33.8]], 10, 'piso'); // la cabeza, sin cara
  o.casco([[-0.7, 33.4, Z + 0.3], [0.7, 33.4, Z + 0.3], [-0.6, 33.5, Z + 0.95], [0.6, 33.5, Z + 0.95], [-0.95, 30.6, Z + 1], [0.95, 30.6, Z + 1], [-0.8, 30.6, Z + 0.55], [0.8, 30.6, Z + 0.55]], 'pieza'); // el pelo, que le cae por la espalda
  aro(o, 0, Z - 0.05, 0.42, 0.68, 33.45, 33.7, 10, 'viga');
  for (const s of [-1, 1]) curva(o, [[s * 1, 31.35, Z], [s * 1.95, 29.9, Z - 0.35], [s * 1.25, s > 0 ? 30 : 29.3, Z - 1.7]], 0.36, 0.22, 'piso'); // los brazos, abiertos en los codos
  { const J = (t: number): P3 => [0.9 - 1.9 * t, 30.9 - 2.9 * t, Z - 1.25 - 1.5 * t]; const perfil: [number, number][] = [[0, 0.4], [0.1, 0.85], [0.3, 1.1], [0.52, 0.95], [0.68, 0.42], [0.86, 0.34], [0.94, 0.66], [1, 0.7]]; for (let i = 0; i + 1 < perfil.length; i++) palo(o, J(perfil[i][0]), J(perfil[i + 1][0]), perfil[i][1], perfil[i + 1][1], 'pieza', 10);
    curva(o, [J(0.72), [0.35, 29.9, Z - 2.45], [0.95, 30.6, Z - 2], J(0.28)], 0.16, 0.16, 'viga'); }

  // ── el agua: chorros que levantan de un labio a la taza de arriba
  o.viento(0, 2.4, Z - 9.3, 2, 12.5, 2, 13).viento(6.7, 10.2, Z, 1.6, 19.5, 1.6, 13).viento(0, 17.2, Z + 4.95, 1.4, 26, 1.4, 13);

  // ── las repisas de la pared, cada una más alta, sobre sus ménsulas
  const arco = (u0: number, u1: number, y: number, r0 = 17.2, r1 = 21.3, g = 0.9): void => { const n = Math.ceil((u1 - u0) / 11); for (let k = 0; k < n; k++) { const a = u0 + ((u1 - u0) * k) / n, b = u0 + ((u1 - u0) * (k + 1)) / n; o.casco([P(a, r0, y), P(a, r1, y), P(b, r0, y), P(b, r1, y), P(a, r0, y - g), P(a, r1, y - g), P(b, r0, y - g), P(b, r1, y - g)], 'piso'); } };
  const mensula = (u: number, y: number, r0 = 18): void => { const w = (0.7 / 20) / G; o.casco([u - w, u + w].flatMap((a): P3[] => [P(a, r0, y - 0.85), P(a, 21.4, y - 0.85), P(a, 21.4, y - 3.2), P(a, 20.6, y - 3.2), P(a, 19.6, y - 1.7)]), 'pieza'); };
  const Y = (k: number): number => 1 + 1.3 * (k + 1);
  for (let k = 0; k < 20; k++) { const u = 40 + k * 24; arco(u, u + 20, Y(k)); mensula(u + 4, Y(k)); mensula(u + 16, Y(k)); }
  arco(520, 562, 28, 16, 21.3, 1); for (const u of [526, 540, 554]) mensula(u, 27.9, 17); o.caja(0, 27, 43.4, 6.6, 1, 1.2, 'piso');

  // ── los tres acueductos que van de la pared a cada taza, sobre su pilar
  for (const [u, y0, r, y1] of [[194, Y(6), 8, 10.2], [314, Y(11), 6.1, 17.2], [434, Y(16), 4.4, 23.6]] as const) {
    const s = Math.sin(u * G), c = Math.cos(u * G), q = (d: number, l: number, y: number): P3 => [-s * d + c * l, y, Z - c * d - s * l];
    o.casco([-1.4, 1.4].flatMap((l): P3[] => [q(r, l, y1), q(17.3, l, y0), q(r, l, y1 - 0.6), q(17.3, l, y0 - 0.6)]), 'piso');
    for (const l of [-1.25, 1.25]) o.casco([l - 0.18, l + 0.18].flatMap((m): P3[] => [q(r + 0.4, m, y1 + 0.34), q(17.1, m, y0 + 0.34), q(r + 0.4, m, y1), q(17.1, m, y0)]), 'pieza'); // los bordes del canal
    const h = y1 + ((y0 - y1) * (13 - r)) / (17.3 - r) - 0.6, [x, , z] = q(13, 0, 0);
    torno(o, x, z, [[1.5, 1], [1.4, 1.9], [0.85, 2.3], [0.8, h - 1.4], [1.45, h - 0.2], [1.45, h + 0.05]], 8, 'pieza', 22.5);
  }

  // ── abajo: el pozo del balde, donde se piden los deseos, y los cántaros
  { const [x, , z] = P(318, 15.6);
    aro(o, x, z, 1.5, 2.3, 1, 2.3, 8, 'muro', 22.5); for (const s of [-1, 1]) palo(o, [x + s * 1.9, 2.2, z], [x + s * 1.9, 4.3, z], 0.24, 0.24, 'viga', 6);
    palo(o, [x - 2.3, 4.2, z], [x + 2.3, 4.2, z], 0.24, 0.24, 'viga', 8); for (const s of [-1, 1]) o.casco([-2.5, 2.5].flatMap((l): P3[] => [[x + l, 5.7, z], [x + l, 4.6, z + s * 1.8], [x + l, 4.35, z + s * 1.8], [x + l, 4.35, z]]), 'viga');
    o.adorno('cadena', x, 2.9, z, 0, 1.2, 0); torno(o, x, z, [[0.45, 2.1], [0.6, 2.9]], 8, 'viga'); }
  for (const [u, r, k] of [[44, 14.4, 1], [52, 16, 0.72], [130, 15.4, 0.9]] as const) { const [x, , z] = P(u, r); torno(o, x, z, [[0.55 * k, 1], [1.25 * k, 1 + 1.1 * k], [1.15 * k, 1 + 2 * k], [0.45 * k, 1 + 2.7 * k], [0.45 * k, 1 + 3.2 * k], [0.7 * k, 1 + 3.45 * k]], 10, 'pieza'); }
  azul(o, ps, 4, 13); azul(o, ps, 12, 21); rebote(o, ps, 4, 0.5, 6, 'carta');
  secar(o);

  o.puesto('suelo', [-6, 1, 8], [13, 1, 30], P(80, 19, Y(1)) as P3, P(200, 19.4, Y(6)) as P3, P(440, 19.4, Y(16)) as P3, [0, 10.2, Z - 6.6]).puesto('percha', P(320, 19.4, Y(11)) as P3, [-5, 17.2, Z], P(536, 18, 28) as P3).puesto('aire', [10, 15, Z - 6], [-9, 21, Z + 4], [5, 30, Z - 7]).puesto('agua', [5, 1.4, Z - 4]);
  o.disco('tiempo', [0, 11.4, Z - 9.3], [6.7, 18.4, Z], [0, 25, Z + 4.95]).disco('vida', [-14.5, 2.6, Z + 5]).ancla([-10, 33, Z - 4], [10, 27, Z + 6]);
  const L: P3[] = [[0, 1, 2], P(20, 18, 1), P(32, 19.2, 1)];
  for (let k = 0; k < 20; k++) L.push(P(50 + k * 24, 19.2, Y(k)));
  return o.ruta(...L, P(530, 19, 28), P(540, 18.6, 28), [0, 28, 42.6]);
}

// ── DRY DOCK ──
/** El dique seco: un barco a medio armar sobre sus picaderos, con su grúa de rueda y los andamios alrededor. */
function astillero(): Obra {
  const o = new Obra('astillero', 'sala');
  const ps: P2[] = [[-17, 0], [17, 0], [22, 8], [22, 30], [19, 42], [13, 52], [5, 62], [-5, 62], [-13, 52], [-19, 42], [-22, 30], [-22, 8]], C: P2 = [0, 30];
  recinto(o, ps, -4, 34, [[0, 1, 6.5], [6, 13, 18.5, 7], [2, 11, 19, 8], [10, 13, 21, 8], [4, 20, 27, 5], [8, 20, 27, 5]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 13, 62);
  losa(o, ps, C, -3, 1); losa(o, ps, C, 34, 1, 0.55);

  // ── el muelle de entrada, sobre la compuerta por donde un día va a salir el barco
  cuna(o, [[-16.6, 1, 0.3], [16.6, 1, 0.3], [-21.4, 1, 8], [21.4, 1, 8]], 1.2, 'piso');
  for (const x of [-14, -5, 5, 14]) o.prisma(x, -3, 7, 2, 2, 2, 2.4, 2.8, 'pieza');
  o.agua(0, -3, 11, 13, 6, -2.55, -2.55); for (const s of [-1, 1]) o.caja(s * 6.9, -3, 11, 0.8, 0.9, 6, 'pieza'); for (const z of [7.85, 14.15]) o.caja(0, -3, z, 13, 0.7, 0.3, 'pieza');
  for (const s of [-1, 1]) o.rampa(s * 2.1, -1.5, 16, s * 2.1, -2.6, 8, 0.9, 0.5, 'viga'); // las anguilas de la grada, engrasadas

  // ── el barco: picaderos, quilla, roda, codaste y cuadernas
  const manga = (z: number): number => (z < 30 ? 6.8 - ((30 - z) / 14) ** 2 * 2.4 : 6.8 - ((z - 30) / 14.5) ** 2 * 5);
  const borda = (z: number): number => 5 + ((z - 30) / 14) ** 2 * 2;
  const perfil = (z: number, s: number): P3[] => { const w = manga(z), h = borda(z); return [[0, -0.9, z], [s * w * 0.56, -0.5, z], [s * w * 0.86, 0.8, z], [s * w * 0.98, 2.8, z], [s * w * 0.95, h, z]]; };
  for (const z of [17.5, 21.5, 25.5, 29.5, 33.5, 37.5, 41.5]) { o.caja(0, -3, z, 2.6, 0.5, 1, 'viga').caja(0, -2.5, z, 1, 0.45, 2.4, 'viga').caja(0, -2.05, z, 1.8, 0.45, 0.9, 'viga'); }
  o.caja(0, -1.6, 30, 1.2, 1.1, 30, 'viga'); // la quilla
  curva(o, [[0, -1.1, 44.4], [0, 0.2, 46], [0, 2.6, 47.2], [0, 5.6, 47.7], [0, 8.4, 47.3], [0, 9.6, 46.1]], 0.62, 0.34, 'viga', 4); // la roda
  curva(o, [[0, -1.1, 15.6], [0, 3, 14.8], [0, 7.6, 14.2]], 0.55, 0.4, 'viga', 4); // el codaste
  const Z = Array.from({ length: 9 }, (_, i) => 18 + i * 3);
  for (const z of Z) for (const s of [-1, 1]) { curva(o, perfil(z, s), 0.36, 0.24, 'viga', 4); }
  for (const s of [-1, 1]) for (const k of [2, 4]) curva(o, [[s * 0.5, k === 4 ? borda(15) : 0.9, 14.9] as P3, ...Z.map((z) => perfil(z, s)[k]), [s * 0.2, k === 4 ? 7.6 : 1.4, 46.6] as P3], 0.22, 0.22, 'viga', 4); // las cintas que atan las cuadernas
  // el forro: entero hasta media altura a babor, apenas empezado a estribor
  const tabla = (s: number, k: number, i: number): void => { const v: P3[] = []; for (const z of [Z[i], Z[i + 1]]) { const p = perfil(z, s), a = p[k], b = p[k + 1], f = 0.07, en = (t: number, fuera: number): P3 => [a[0] + (b[0] - a[0]) * t + s * fuera, a[1] + (b[1] - a[1]) * t - fuera * 0.5, z]; v.push(en(f, 0.18), en(1 - f, 0.18), en(f, 0.42), en(1 - f, 0.42)); } o.casco(v, 'viga'); };
  for (let i = 0; i < 8; i++) { tabla(-1, 0, i); tabla(-1, 1, i); if (i < 6) tabla(-1, 2, i); }
  for (let i = 0; i < 4; i++) tabla(1, 0, i); for (let i = 0; i < 2; i++) tabla(1, 1, i);
  // el espejo de popa y las dos cubiertas que ya tiene
  for (let i = 0; i < 4; i++) { const y = 1.2 + i * 1.15, w = manga(18) - 1.3 + i * 0.35; o.casco([[-w, y, 16.9], [w, y, 16.9], [-w - 0.2, y + 1, 16.9], [w + 0.2, y + 1, 16.9], [-w, y, 17.4], [w, y, 17.4], [-w - 0.2, y + 1, 17.4], [w + 0.2, y + 1, 17.4]], 'viga'); }
  const cubierta = (a: number, b: number): void => { for (let z = a; z < b - 0.1; z += 1.5) { const w = manga(z + 0.7) * 0.97; o.caja(0, 4.25, z + 0.72, 2 * w, 0.35, 1.38, 'viga'); } for (const z of [a + 0.6, b - 0.6]) o.caja(0, 3.7, z, 2 * manga(z) * 0.99, 0.55, 0.5, 'viga'); };
  cubierta(17.4, 24.9); cubierta(36.4, 40.9);
  // el palo mayor con su cofa y su verga
  palo(o, [0, -0.6, 31.5], [0, 19, 31.5], 0.75, 0.42, 'viga', 8); torno(o, 0, 31.5, [[0.7, 9.6], [2.5, 10.6], [2.5, 11]], 8, 'viga', 22.5); aro(o, 0, 31.5, 2.25, 2.5, 11, 11.35, 8, 'pieza', 22.5);
  palo(o, [-9, 16.4, 31.5], [0, 16.4, 31.5], 0.18, 0.34, 'viga', 6); palo(o, [0, 16.4, 31.5], [9, 16.4, 31.5], 0.34, 0.18, 'viga', 6); for (const s of [-1, 1]) palo(o, [s * 6.5, 16.4, 31.5], [s * 0.4, 18.8, 31.5], 0.08, 0.08, 'viga', 4);
  o.adorno('cadena', 0, 19, 31.5, 0, 14, 0);

  // ── los andamios: pies, travesaños y tablones
  const andamio = (s: number, z0: number, z1: number, y: number): void => {
    const x = s * 10, n = Math.round((z1 - z0) / 6);
    for (let i = 0; i <= n; i++) { const z = z0 + ((z1 - z0) * i) / n; for (const dx of [-1.25, 1.25]) palo(o, [x + dx, -3, z], [x + dx, y + 1.3, z], 0.22, 0.18, 'viga', 6); palo(o, [x - 1.25, y - 0.6, z], [x + 1.25, y - 0.6, z], 0.18, 0.18, 'viga', 4); if (i < n) palo(o, [x + 1.25, -3, z], [x + 1.25, y - 0.6, z + (z1 - z0) / n], 0.14, 0.14, 'viga', 4); }
    for (const dx of [-0.72, 0, 0.72]) o.caja(x + dx, y - 0.45, (z0 + z1) / 2, 0.66, 0.4, z1 - z0 + 0.8, 'viga');
  };
  andamio(1, 19, 37, 4.6); andamio(-1, 19, 31, 1.2);
  o.rampa(10, -3, 9.6, 10, 4.6, 19, 2.2, 0.35, 'piso'); // la planchada que sube al andamio

  // ── las galerías de la pared, sobre sus canes, y las rampas que las unen
  o.caja(-18.6, 6.2, 31, 5.4, 0.8, 22, 'piso').caja(18.6, 4.2, 27, 5.4, 0.8, 22, 'piso');
  for (const z of [22, 28, 34, 40]) o.casco([[-21.4, 6.2, z - 0.4], [-21.4, 6.2, z + 0.4], [-16.4, 6.2, z - 0.4], [-16.4, 6.2, z + 0.4], [-21.4, 2.8, z - 0.4], [-21.4, 2.8, z + 0.4]], 'pieza');
  for (const z of [18, 24, 30, 36]) o.casco([[21.4, 4.2, z - 0.4], [21.4, 4.2, z + 0.4], [16.4, 4.2, z - 0.4], [16.4, 4.2, z + 0.4], [21.4, 0.8, z - 0.4], [21.4, 0.8, z + 0.4]], 'pieza');
  o.rampa(-18.6, 1, 7.6, -18.6, 7, 20.2, 4.4, 0.7, 'piso').rampa(18.6, 1, 7.6, 18.6, 5, 16.2, 4.4, 0.7, 'piso');
  o.rampa(-16.8, 7, 41.6, -8.4, 13, 52.4, 3.8, 0.8, 'piso').rampa(17.6, 5, 37.6, 8.4, 13, 52.4, 4.2, 0.8, 'piso');
  cuna(o, [[-11.6, 13, 50], [11.6, 13, 50], [-4.6, 13, 62], [4.6, 13, 62]], 1.1, 'piso');
  for (const s of [-1, 1]) { torno(o, s * 7.4, 54.5, [[1.7, -3], [1.2, -1], [1.05, 10], [2, 11.9]], 8, 'pieza', 22.5); }

  // ── la grúa de rueda: el mástil, la pluma sobre el barco y la carga colgando
  { const x = -13, z = 38; torno(o, x, z, [[1.5, -3], [1.3, -2], [0.7, -1.6]], 8, 'pieza', 22.5); palo(o, [x, -2, z], [x, 17.6, z], 0.7, 0.5, 'viga', 8);
    palo(o, [x, 13.4, z], [-3.2, 22.4, 36.4], 0.45, 0.3, 'viga', 6); palo(o, [x, 17.6, z], [-3.2, 22.4, 36.4], 0.14, 0.14, 'pieza', 4); palo(o, [x, 9.6, z], [-8.4, 17.6, 37.3], 0.3, 0.3, 'viga', 4);
    o.adorno('cadena', -3.4, 9.4, 36.4, 0, 12.8, 0); o.caja(-3.4, 8.9, 36.4, 0.4, 0.5, 0.4, 'viga'); for (const dz of [-0.9, 0, 0.9]) palo(o, [-6, 8.4 + (dz ? 0 : 0.45), 36.4 + dz * 0.55], [-0.8, 8.4 + (dz ? 0 : 0.45), 36.4 + dz * 0.55], 0.48, 0.48, 'viga', 6); // un haz de troncos
    const R = 2.9, cy = 0.1, cz = 34.2; const llanta = (xr: number): void => curva(o, Array.from({ length: 13 }, (_, i): P3 => [xr, cy - Math.cos((i / 12) * Math.PI * 2) * R, cz + Math.sin((i / 12) * Math.PI * 2) * R]), 0.22, 0.22, 'viga', 4);
    for (const dx of [-0.8, 0.8]) { llanta(x + dx); for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; palo(o, [x + dx, cy, cz], [x + dx, cy - Math.cos(t) * R, cz + Math.sin(t) * R], 0.14, 0.14, 'viga', 4); } }
    for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; palo(o, [x - 0.8, cy - Math.cos(t) * R, cz + Math.sin(t) * R], [x + 0.8, cy - Math.cos(t) * R, cz + Math.sin(t) * R], 0.12, 0.12, 'piso', 4); }
    palo(o, [x - 1.1, cy, cz], [x + 1.1, cy, cz], 0.35, 0.35, 'pieza', 8); palo(o, [x, cy, cz], [x, cy, z], 0.3, 0.3, 'viga', 6);
  }

  // ── el taller: la brea al fuego, los troncos por serrar y la sierra
  torno(o, 14.5, 45, [[1.5, -3], [1.2, -2.4]], 8, 'pieza', 22.5); torno(o, 14.5, 45, [[1.1, -2.4], [1.8, -1.2], [1.65, -0.2], [1.85, 0.1]], 10, 'viga'); o.adorno('brasa', 14.5, 0.15, 45, 2, 0.1, 2);
  for (const [dx, dy] of [[-1.1, 0], [0, 0], [1.1, 0], [-0.55, 0.95], [0.55, 0.95]] as const) palo(o, [13.6 + dx, -2.45 + dy, 11], [13.6 + dx, -2.45 + dy, 16.4], 0.55, 0.55, 'viga', 8);
  { const x = -15.6, z = 14; for (const dz of [-2, 2]) for (const dx of [-0.8, 0.8]) palo(o, [x + dx, -3, z + dz], [x, -1.3, z + dz], 0.18, 0.18, 'viga', 4); palo(o, [x, -0.85, z - 3.2], [x, -0.85, z + 3.2], 0.55, 0.55, 'viga', 8); o.casco([[x - 0.06, -0.3, z - 0.9], [x + 0.06, -0.3, z - 0.9], [x - 0.06, 1.3, z - 0.4], [x + 0.06, 1.3, z - 0.4], [x - 0.06, -0.3, z + 0.9], [x + 0.06, -0.3, z + 0.9], [x - 0.06, 1.3, z + 0.4], [x + 0.06, 1.3, z + 0.4]], 'pieza'); }

  o.viento(13.6, -2.8, 29, 2.6, 13, 2.6, 14).viento(-14.2, -2.8, 24, 2.8, 8.4, 2.8, 13);
  o.riel('cadena', [[5, 14.4, 51], [8.6, 13.4, 42], [7.6, 10, 30], [6, 7, 19], [5, 2.6, 7]]);
  o.girada(-21, 10, 16, 0.5, 4.6, 8, 0, 0, 'correr');
  azul(o, ps, 2, 13); rebote(o, ps, 2, 0.5, 4, 'carta');
  secar(o);

  o.puesto('suelo', [-9, 1, 5], [9, 1, 5], [-9, -3, 17], [6, -3, 38], [18.6, 5, 30], [-18.6, 7, 30], [0, 13, 56]).puesto('percha', [0, 4.6, 21], [1, 11.05, 30.4], [10, 4.6, 34]).puesto('aire', [-7, 12, 22], [8, 16, 36], [0, 22, 46]);
  o.disco('tiempo', [0, 12.2, 29.8], [3.4, 7, 27.6]).disco('vida', [-4, -2, 45]).ancla([0, 27, 22], [-8, 24, 46], [10, 24, 28]);
  return o.cierra().ruta([0, 1, 2], [-10, 1, 5], [-18.6, 1, 7.4], [-18.6, 4, 13.8], [-18.6, 7, 20.4], [-18.6, 7, 27], [-18.6, 7, 34], [-17, 7, 41], [-12.6, 10, 47], [-8.4, 13, 52.4], [-3, 13, 55], [0, 13, 60.6]);
}

// ── DOWN THE DRAIN ──
/** El desagüe grande: un túnel de seis lados en S que se trepa contra la corriente, con la boca del caño mayor en el primer codo. */
function alcantarilla(): Obra {
  const o = new Obra('alcantarilla', 'ducto');
  const EZ = [0, 8, 19, 29, 39, 50, 60, 70], EX = [0, 0, 8, 10, 5, -4, -6, -6], H = [0, 0, 1.5, 3, 4.5, 6, 6];
  /** Cuánto se ensancha en x cada corte, para que el túnel mida lo mismo de través aunque vaya en diagonal. */
  const K = EZ.map((_, j) => { const m = (i: number): number => (i < 0 || i >= 7 ? 0 : Math.atan((EX[i + 1] - EX[i]) / (EZ[i + 1] - EZ[i]))); return 1 / Math.cos((m(j - 1) + m(j)) / 2); });
  const ps: P2[] = [...EZ.map((z, j): P2 => [EX[j] + 8 * K[j], z]), ...EZ.map((z, j): P2 => [EX[j] - 8 * K[j], z]).reverse()];
  recinto(o, ps, -3, 22, [[14 + 1, 1, 6.5], [7, 7, 12.5]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(-6, 7, 70); o.d.quiebra = true;
  /** Punto del túnel: en el tramo `i`, a la fracción `f`, `off` metros al costado del eje. */
  const T = (i: number, f: number, off: number, y: number): P3 => [EX[i] + (EX[i + 1] - EX[i]) * f + off * (K[i] + (K[i + 1] - K[i]) * f), y, EZ[i] + (EZ[i + 1] - EZ[i]) * f];
  /** Un pedazo de túnel de sección constante: el contorno (costado, altura) estirado de un corte al otro. */
  const tramo = (i: number, c: P2[], mat: Mat, f0 = 0, f1 = 1): void => { o.casco([f0, f1].flatMap((f) => c.map(([off, y]) => T(i, f, off, y))), mat); };
  for (let i = 0; i < 7; i++) {
    const h = H[i], w = h + 1, medio = i === 0 || i === 6;
    if (medio) { const [f0, f1] = i === 0 ? [0, 0.86] : [0.14, 1]; tramo(i, [[-7.4, -3], [7.4, -3], [7.4, w], [-7.4, w]], 'piso', f0, f1); const [g0, g1] = i === 0 ? [0.86, 1] : [0, 0.14]; tramo(i, [[-2.3, -3], [2.3, -3], [2.3, h - 0.8], [-2.3, h - 0.8]], 'viga', g0, g1); for (const s of [-1, 1]) tramo(i, [[s * 2.3, -3], [s * 7.4, -3], [s * 7.4, w], [s * 2.3, w]], 'piso', g0, g1); }
    else { tramo(i, [[-2.3, -3], [2.3, -3], [2.3, h - 0.8], [-2.3, h - 0.8]], 'viga'); for (const s of [-1, 1]) { tramo(i, [[s * 2.3, -3], [s * 7.4, -3], [s * 7.4, w], [s * 2.3, w]], 'piso'); tramo(i, [[s * 2.3, w], [s * 2.75, w], [s * 2.3, w + 0.25], [s * 2.75, w + 0.25]], 'pieza'); } }
    const a = T(i, 0, 0, 0), b = T(i, 1, 0, 0), x0 = Math.min(a[0], b[0]) - 2.3 * K[i], x1 = Math.max(a[0], b[0]) + 2.3 * K[i + 1], z0 = i === 0 ? 6.9 : EZ[i], z1 = i === 6 ? 61.4 : EZ[i + 1];
    o.agua((x0 + x1) / 2, h - 0.8, (z0 + z1) / 2, x1 - x0, z1 - z0, h + 0.35, h + 0.35, 9, -1);
    for (const s of [-1, 1]) {
      tramo(i, [[s * 5.3, w], [s * 7.4, w], [s * 7.4, h + 4.8]], 'pieza'); // el chaflán de abajo
      tramo(i, [[s * 7.4, h + 8.8], [s * 7.4, h + 14], [s * 3.9, h + 14], [s * 3.9, h + 13.2]], 'muro'); // el de arriba
      tramo(i, [[s * 1.3, h + 13.2], [s * 3.9, h + 13.2], [s * 1.3, h + 14], [s * 3.9, h + 14]], 'muro'); // el techo, con su tragaluz al medio
    }
    tramo(i, [[-1.3, h + 13.7], [1.3, h + 13.7], [-1.3, h + 14], [1.3, h + 14]], 'muro'); // el fondo del tragaluz
    { const [x, , z] = T(i, 0.5, 0, 0); o.adorno('ventana', x, h + 13.6, z, 1.7, 0.1, Math.min(5, (EZ[i + 1] - EZ[i]) * 0.55)); }
    for (let k = 1; k < 4; k++) palo(o, T(i, k / 4, -1.6, h + 13.5), T(i, k / 4, 1.6, h + 13.5), 0.16, 0.16, 'viga', 4); // la reja del tragaluz
  }
  // los arcos de seis lados que atan el túnel en cada quiebre
  for (let j = 1; j < 7; j++) { const lo = Math.min(H[j - 1], H[j]), h = Math.max(H[j - 1], H[j]), c: P2[] = [[-5.2, lo + 0.9], [-7.1, h + 4.8], [-7.1, h + 8.8], [-3.8, h + 13.1], [3.8, h + 13.1], [7.1, h + 8.8], [7.1, h + 4.8], [5.2, lo + 0.9]]; for (let k = 0; k + 1 < c.length; k++) palo(o, T(j, 0, c[k][0], c[k][1]), T(j, 0, c[k + 1][0], c[k + 1][1]), 0.55, 0.55, 'pieza', 4); palo(o, T(j, 0, -3.8, h + 13.6), T(j, 0, 3.8, h + 13.6), 0.6, 0.6, 'pieza', 4);
    if (H[j] !== H[j - 1]) for (const s of [-1, 1]) o.casco([-0.07, -0.001].flatMap((f): P3[] => [2.75, 5.2].flatMap((off): P3[] => [T(j - 1, 1 + f, s * off, lo + 1), T(j - 1, 1 + f, s * off, lo + 1.75)])), 'piso'); } // el escalón de cada salto de agua

  /** La boca de un caño: un anillo hueco que sale de la pared. `c` es el centro de la boca, `n` hacia dónde mira. */
  const boca = (c: P3, n: [number, number], r: number, hondo: number, lados: number, fondo = hondo * 0.45): void => {
    const u: [number, number] = [n[1], -n[0]], p = (t: number, q: number, d: number): P3 => [c[0] + u[0] * Math.cos(t) * q - n[0] * d, c[1] + Math.sin(t) * q, c[2] + u[1] * Math.cos(t) * q - n[1] * d];
    const corona = (r0: number, r1: number, d0: number, d1: number, mat: Mat): void => { for (let k = 0; k < lados; k++) o.casco([k, k + 1].flatMap((q): P3[] => { const t = (q / lados) * Math.PI * 2; return [p(t, r0, d0), p(t, r1, d0), p(t, r0, d1), p(t, r1, d1)]; }), mat); };
    corona(r * 0.86, r, 0, hondo, 'pieza'); corona(r * 0.76, r * 0.86, 0.2, fondo, 'muro'); corona(r * 0.82, r * 1.18, -0.35, 0.3, 'pieza'); // el tubo, su forro y el labio
    o.casco([fondo, fondo + 0.4].flatMap((d): P3[] => Array.from({ length: lados }, (_, k) => p((k / lados) * Math.PI * 2, r * 0.8, d))), 'muro');
  };
  // el caño mayor, en la pared del primer codo, con su reja a medio levantar y el vertedero que cae al canal
  { const l = Math.hypot(8, 11), n: [number, number] = [11 / l, -8 / l], u: [number, number] = [n[1], -n[0]], m = T(1, 0.6, -3.8, 8.2), R = 3.7;
    boca(m, n, R, 4.4, 14, 2);
    const q = (lado: number, y: number, d: number): P3 => [m[0] + u[0] * lado + n[0] * d, y, m[2] + u[1] * lado + n[1] * d];
    for (let k = -3; k <= 3; k++) { const x = k * 0.95, alto = Math.sqrt(R * R * 1.1 - x * x); palo(o, q(x, m[1] - 0.6, 0.55), q(x, m[1] + alto, 0.55), 0.16, 0.16, 'viga', 4); }
    for (const dy of [0.3, 2.3]) palo(o, q(-3.9, m[1] + dy, 0.55), q(3.9, m[1] + dy, 0.55), 0.2, 0.2, 'viga', 4);
    o.casco([-1.9, 1.9].flatMap((lado): P3[] => [q(lado, m[1] - R * 0.83, -0.2), q(lado, m[1] - R * 0.83 - 0.5, -0.2), q(lado * 0.7, 3.6, 3.4), q(lado * 0.7, 3.1, 3.4)]), 'pieza');
    for (const lado of [-1.75, 1.75]) palo(o, q(lado, m[1] - R * 0.83 + 0.3, -0.2), q(lado * 0.7, 3.95, 3.4), 0.3, 0.3, 'viga', 4);
  }
  // los caños chicos, cada uno a su altura
  for (const [i, f, s, y, r] of [[2, 0.55, 1, 8.6, 1.5], [3, 0.5, -1, 9.4, 1.9], [4, 0.45, 1, 11, 1.3], [4, 0.75, -1, 9, 1.1], [5, 0.5, 1, 12.6, 1.7]] as const) {
    const dx = EX[i + 1] - EX[i], dz = EZ[i + 1] - EZ[i], l = Math.hypot(dx, dz), n: [number, number] = [(-s * dz) / l, (s * dx) / l]; boca(T(i, f, s * 4.4, y), n, r, 3.8, 8, 1.3);
  }
  // las rejas levadizas sobre el canal, a medio subir
  for (const j of [3, 5]) { const h = H[j]; for (let k = -3; k <= 3; k++) palo(o, T(j, 0, k * 0.7, h + 6.4 - (k % 2 ? 0.4 : 0)), T(j, 0, k * 0.7, h + 9), 0.13, 0.13, 'viga', 4); for (const y of [6.7, 8.8]) palo(o, T(j, 0, -2.4, h + y), T(j, 0, 2.4, h + y), 0.2, 0.2, 'viga', 4); for (const x of [-1.8, 1.8]) { const [a, , c] = T(j, 0, x, 0); o.adorno('cadena', a, h + 8.8, c, 0, 4.6, 0); } }
  // las pasarelas altas sobre sus canes
  for (const [i, s] of [[2, -1], [3, 1], [5, -1]] as const) { const y = H[i] + 5; tramo(i, [[s * 4.4, y - 0.45], [s * 7.4, y - 0.45], [s * 4.4, y], [s * 7.4, y]], 'viga', 0.08, 0.92); for (const f of [0.2, 0.8]) o.casco([f - 0.03, f + 0.03].flatMap((g): P3[] => [T(i, g, s * 7.4, y - 0.4), T(i, g, s * 4.8, y - 0.4), T(i, g, s * 7.4, y - 2.6)]), 'pieza'); }
  // la llave de paso: un volante sobre su caño
  { const [x, y, z] = T(5, 0.3, 4.6, 7); palo(o, [x, y - 0.1, z], [x, y + 1.5, z], 0.35, 0.28, 'pieza', 8); const r: P3[] = Array.from({ length: 11 }, (_, i): P3 => [x + Math.sin((i / 10) * Math.PI * 2) * 1.1, y + 1.55, z + Math.cos((i / 10) * Math.PI * 2) * 1.1]); curva(o, r, 0.16, 0.16, 'viga', 4); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; palo(o, [x, y + 1.55, z], [x + Math.sin(a) * 1.1, y + 1.55, z + Math.cos(a) * 1.1], 0.09, 0.09, 'viga', 4); } }

  o.viento(T(3, 0.75, -4.2, 0)[0], 4, T(3, 0.75, -4.2, 0)[2], 2, 11.5, 2, 13).vapor(T(5, 0.75, -4.4, 0)[0], 7, T(5, 0.75, -4.4, 0)[2], 1.3, 8, 3.6, 0, 13);
  o.riel('cadena', ([[0, 0.5, 3.6], [1, 0.3, 4.6], [1, 1, 5.4], [2, 0.5, 6], [3, 0.2, 7.2], [3, 1, 8.4], [4, 0.5, 9], [5, 0.3, 10], [6, 0.4, 9.4]] as const).map(([i, f, y]) => T(i, f, 1, y)));
  secar(o);

  o.puesto('suelo', T(1, 0.3, 3.8, 1), T(2, 0.5, -4, 2.5), T(3, 0.5, 4, 4), T(4, 0.6, -4, 5.5), T(5, 0.5, 4, 7), T(6, 0.6, -3, 7)).puesto('percha', T(2, 0.6, -5.8, H[2] + 5), T(3, 0.4, 5.8, H[3] + 5), T(5, 0.5, -5.8, H[5] + 5)).puesto('aire', T(1, 0.8, 0, 8), T(3, 0.5, 0, 11.5), T(5, 0.2, 0, 13));
  o.disco('tiempo', T(3, 0.75, -4.2, 12.4), T(1, 0.9, 0, 6.6)).disco('vida', T(5, 0.5, -5.6, 12.4)).ancla(T(2, 0.2, 1, 12.5), T(5, 0.1, 0, 15.6));
  return o.ruta([0, 1, 2], T(0, 0.6, 3.8, 1), T(1, 0.5, 3.8, 1), T(1, 0.92, 3.9, 1), T(2, 0.15, 3.9, 2.5), T(2, 0.9, 3.9, 2.5), T(3, 0.12, 3.9, 4), T(3, 0.9, 3.9, 4), T(4, 0.12, 3.9, 5.5), T(4, 0.9, 3.9, 5.5), T(5, 0.12, 3.9, 7), T(5, 0.9, 3.9, 7), T(6, 0.4, 2, 7), [-6, 7, 68.6]);
}

// ── WASHED UP ──
/** La planta del lavadero: los dos costados dentados, del portón al fondo. */
const L_ESTE: P2[] = [[6, 0], [15, 7], [12, 12], [19, 20], [16, 25], [21, 33], [18, 38], [22, 46], [19, 51], [23, 58], [23, 72]];
const L_OESTE: P2[] = [[-6, 0], [-14, 9], [-11, 18], [-17, 22], [-14, 32], [-19, 36], [-15, 46], [-21, 50], [-17, 60], [-22, 64], [-18, 72]];
/** El costado de la planta a la altura `z`. */
const costado = (l: P2[], z: number): number => { for (let i = 0; i + 1 < l.length; i++) if (z <= l[i + 1][1]) return l[i][0] + ((l[i + 1][0] - l[i][0]) * (z - l[i][1])) / (l[i + 1][1] - l[i][1]); return l[l.length - 1][0]; };
/** Una franja del piso de pared a pared, maciza hasta abajo. */
function franja(o: Obra, z0: number, z1: number, y1: number, y0: number, mat: Mat = 'piso'): void {
  const zs = [z0, ...[...L_ESTE, ...L_OESTE].map((p) => p[1]).filter((z) => z > z0 && z < z1), z1].sort((a, b) => a - b);
  for (let i = 0; i + 1 < zs.length; i++) { const a = zs[i], b = zs[i + 1]; if (b - a < 0.05) continue; o.casco([y0, y1].flatMap((y): P3[] => [[costado(L_OESTE, a) + 0.4, y, a], [costado(L_ESTE, a) - 0.4, y, a], [costado(L_OESTE, b) + 0.4, y, b], [costado(L_ESTE, b) - 0.4, y, b]]), mat); }
}
/** Una pileta de piedra con su brocal y el agua adentro; `boca` y `entra` son las x donde se abre para volcar (adelante) y recibir (atrás). */
function pileta(o: Obra, x0: number, x1: number, z0: number, z1: number, y: number, boca?: number, entra?: number): void {
  const g = 0.9, muro = (a: number, b: number, c: number, d: number): void => { if (b - a < 0.2 || d - c < 0.2) return; o.caja((a + b) / 2, y, (c + d) / 2, b - a, 0.85, d - c, 'pieza').caja((a + b) / 2, y + 0.85, (c + d) / 2, b - a + (b - a < 1 ? 0.24 : 0), 0.25, d - c + (d - c < 1 ? 0.24 : 0), 'viga'); };
  for (const [z, hueco] of [[z0 + g / 2, boca], [z1 - g / 2, entra]] as const) { if (hueco === undefined) muro(x0, x1, z - g / 2, z + g / 2); else { muro(x0, hueco - 1.2, z - g / 2, z + g / 2); muro(hueco + 1.2, x1, z - g / 2, z + g / 2); } }
  muro(x0, x0 + g, z0 + g, z1 - g); muro(x1 - g, x1, z0 + g, z1 - g);
  o.agua((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0 - 2 * g, z1 - z0 - 2 * g, y + 0.8, y + 0.8);
}
/** El derrame de una pileta en la de abajo: un canal que sale de la de arriba hasta el filo `zf` del escalón y, desde ahí, el agua que baja
 * peldaño a peldaño (cinco saltos entre dos mejillas) hasta quedar a ras de la pileta de abajo. `y` es el piso de arriba. */
function vertedero(o: Obra, x: number, zf: number, za: number, y: number): void {
  const z = (za + zf) / 2, l = za - zf;
  o.caja(x, y, z, 1.7, 0.6, l, 'pieza'); for (const s of [-1, 1]) o.caja(x + s * 1.025, y, z, 0.35, 1.15, l, 'viga');
  o.agua(x, y + 0.6, z, 1.7, l, y + 0.8, y + 0.8, 7, -1);
  for (let i = 0; i < 5; i++) { const alto = y - 0.6 * i, zc = zf - 0.7 * i - 0.35; o.caja(x, y - 3, zc, 1.7, alto - y + 3, 0.7, 'pieza'); o.agua(x, alto, zc, 1.7, 0.7, alto + 0.2, alto + 0.2, 5, -1); }
  for (const s of [-1, 1]) o.casco([0.85, 1.2].flatMap((d): P3[] => [[x + s * d, y - 3, zf], [x + s * d, y + 1.1, zf], [x + s * d, y - 3, zf - 3.6], [x + s * d, y - 1.95, zf - 3.6]]), 'viga');
}
/** La tabla de lavar gigante, que sirve de rampa: dos largueros de madera, los lomos redondos seguidos y, arriba, a un costado (`s`),
 * el cabecero macizo con su pan de jabón. Los largueros asoman por debajo del último lomo como las patas de la tabla. */
function tablaDeLavar(o: Obra, x: number, z0: number, y0: number, z1: number, y1: number, s: number): void {
  const a = Math.atan2(y1 - y0, z1 - z0), l = Math.hypot(y1 - y0, z1 - z0), c = Math.cos(a), se = Math.sin(a), baja = 0.12 / c;
  o.rampa(x, y0 - baja, z0, x, y1 - baja, z1, 3.6, 0.45, 'viga');
  for (const k of [-1, 1]) o.rampa(x + k * 2.05, y0 + 0.45, z0, x + k * 2.05, y1 + 0.45, z1, 0.5, 0.95, 'viga');
  /** Punto del fondo de la tabla a `d` metros de la pata, `h` por encima. */
  const P = (d: number, h: number, u: number): P3 => [x + u, y0 - baja + se * d + c * h, z0 + c * d - se * h];
  for (let d = 1.15; d < l - 0.15; d += 0.45) o.casco([-1.8, 1.8].flatMap((u): P3[] => [P(d - 0.17, 0, u), P(d + 0.17, 0, u), P(d - 0.12, 0.13, u), P(d + 0.12, 0.13, u), P(d, 0.18, u)]), 'viga');
  // el cabecero macizo, de un solo lado para no tapar el paso, con su canto y el pan de jabón encima
  const cx = x + s * 1.2;
  o.caja(cx, y1, z1 + 0.45, 2.2, 1.3, 0.8, 'viga').caja(cx, y1 + 1.3, z1 + 0.45, 2.6, 0.22, 1.15, 'viga');
  jabon(o, cx, y1 + 1.52, z1 + 0.45, 2, 0.75, 1);
}
/** Un pan de jabón, con los cantos de arriba biselados. */
function jabon(o: Obra, x: number, y: number, z: number, sx: number, sy: number, sz: number): void {
  const v: P3[] = []; for (const i of [-1, 1]) for (const k of [-1, 1]) v.push([x + (i * sx) / 2, y, z + (k * sz) / 2], [x + (i * sx) / 2, y + sy * 0.65, z + (k * sz) / 2], [x + i * (sx / 2 - 0.22), y + sy, z + k * (sz / 2 - 0.22)]);
  o.casco(v, 'pieza');
}
/** Una bomba de mano de hierro, `k` veces su tamaño: el cuerpo zunchado, la copa ancha, el pico que sale derecho hacia `d` y dobla
 * para abrirse en campana, y del otro lado la palanca levantada, con el travesaño de madera a la altura `punta`. */
function bomba(o: Obra, x: number, z: number, y: number, k: number, d: [number, number], punta: number): void {
  const l = Math.hypot(d[0], d[1]), dx = d[0] / l, dz = d[1] / l;
  /** Punto en el perfil de la bomba: `a` hacia el pico, `h` de alto, `c` al costado. */
  const P = (a: number, h: number, c = 0): P3 => [x + dx * a * k - dz * c * k, y + h * k, z + dz * a * k + dx * c * k];
  const T = (perfil: P2[], n: number, mat: Mat): void => torno(o, x, z, perfil.map(([r, h]): P2 => [r * k, y + h * k]), n, mat, 180 / n);
  T([[3, 0], [3, 0.6]], 8, 'pieza'); T([[2.4, 0.6], [2.4, 1.4]], 8, 'pieza'); // el pedestal, en dos gradas
  T([[2.1, 1.4], [2, 1.9], [1.35, 2.7], [1.3, 9.4], [2.5, 11], [2.5, 12.9]], 12, 'viga'); // el pie, el cuerpo y la copa
  for (const h of [3.6, 6, 8.4]) T([[1.62, h], [1.62, h + 0.45]], 12, 'pieza'); // los flejes
  T([[2.75, 12.9], [2.75, 13.5]], 12, 'pieza'); T([[2.2, 13.5], [1.2, 14.3]], 12, 'viga');
  // el pico
  curva(o, [P(2, 11.6), P(6.1, 11.6), P(7.05, 11.2), P(7.4, 10.3), P(7.4, 9.6)], 0.9 * k, 0.9 * k, 'viga', 8);
  for (let i = 0; i < 8; i++) { const v: P3[] = []; for (const q of [i, i + 1]) { const u = (q / 8) * Math.PI * 2; for (const [r, h] of [[0.66, 9.8], [0.96, 9.8], [0.9, 9], [1.2, 9]]) v.push(P(7.4 + Math.cos(u) * r, h, Math.sin(u) * r)); } o.casco(v, 'viga'); } // la campana, hueca
  // el vástago, la horquilla, el perno y la palanca
  palo(o, P(0, 14.2), P(0, 17.3), 0.32 * k, 0.32 * k, 'pieza', 8);
  for (const c of [-0.6, 0.6]) palo(o, P(-1.9, 13.4, c), P(-3, 16.6, c), 0.34 * k, 0.28 * k, 'viga', 4);
  palo(o, P(-3, 16.55, -1.05), P(-3, 16.55, 1.05), 0.3 * k, 0.3 * k, 'pieza', 8);
  curva(o, [P(0.6, 17.2), P(-3, 16.7), P(-9, punta)], 0.45 * k, 0.35 * k, 'viga', 6);
  palo(o, P(-9, punta, -1.2), P(-9, punta, 1.2), 0.3 * k, 0.3 * k, 'piso', 8);
}
/** Una tina de duelas, con el fleje de abajo y el aro de arriba; `llena`, con su agua. */
function tina(o: Obra, x: number, z: number, y: number, r: number, h: number, llena = false): void {
  torno(o, x, z, [[r * 0.9, y], [r * 0.93, y + h * 0.35]], 8, 'viga');
  aro(o, x, z, r * 0.74, r, y + h * 0.35, y + h, 8, 'viga'); aro(o, x, z, r * 0.98, r * 1.09, y + h * 0.72, y + h * 0.86, 8, 'pieza');
  if (llena) o.agua(x, y + h * 0.35, z, r, r, y + h * 0.8, y + h * 0.8);
}
/** El lavadero: cuatro piletas en escalera que se vuelcan una en otra, y las bombas de mano que las llenan. Se sube por las tablas de lavar, de un lado y del otro. */
function lavadero(): Obra {
  const o = new Obra('lavadero', 'pasillo'), ps: P2[] = [...L_ESTE, ...L_OESTE.slice().reverse()];
  // el lado 21 es el del portón de entrada y el 9 el de la salida; los otros tres son ventanas
  recinto(o, ps, -2, 32, [[21, 1, 6.5], [9, 10, 15.5, 7], [5, 9, 16, 6], [15, 13, 20, 7], [3, 8, 14, 6]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(23, 10, 65, 1); o.d.quiebra = true;
  // los cuatro escalones del piso
  franja(o, 0.4, 18, 1, -2); franja(o, 18, 34, 4, -2); franja(o, 34, 50, 7, -2); franja(o, 50, 71.6, 10, -2);
  // el techo, con el lucernario en el medio
  for (const [a, b] of [[0.4, 14], [62, 71.6]] as const) franja(o, a, b, 32, 31, 'muro');
  { const zs = [14, ...[...L_ESTE, ...L_OESTE].map((p) => p[1]).filter((z) => z > 14 && z < 62), 62].sort((a, b) => a - b);
    for (let i = 0; i + 1 < zs.length; i++) { const a = zs[i], b = zs[i + 1]; if (b - a < 0.05) continue; for (const [l, s] of [[L_ESTE, 1], [L_OESTE, -1]] as const) o.casco([31, 32].flatMap((y): P3[] => [[s * 8, y, a], [costado(l, a) - s * 0.4, y, a], [s * 8, y, b], [costado(l, b) - s * 0.4, y, b]]), 'muro'); }
    for (const z of [26, 38, 50]) o.caja(0, 31.1, z, 16, 0.9, 0.8, 'viga'); }

  // ── las piletas y los derrames, de abajo hacia arriba
  pileta(o, -5.5, 5.5, 8, 16.5, 1, undefined, -1);
  pileta(o, -6, 7.5, 22, 33, 4, -1, 1);
  pileta(o, -4, 8.5, 38, 49, 7, 1, -2);
  pileta(o, -10, 0, 54, 67, 10, -2);
  vertedero(o, -1, 18, 22.9, 4); vertedero(o, 1, 34, 38.9, 7); vertedero(o, -2, 50, 54.9, 10);

  // ── las bombas: una vuelca en la segunda pileta, a la vista del portón; la mayor, en la de arriba
  bomba(o, 11.5, 28, 4, 1, [-0.853, -0.522], 18.5);
  bomba(o, 5, 65.6, 10, 1.2, [-1, -0.28], 17);

  // ── las tablas de lavar, por donde se sube
  tablaDeLavar(o, 10, 10.5, 1, 18, 4, 1);
  tablaDeLavar(o, -9.5, 26.5, 4, 34, 7, -1);
  tablaDeLavar(o, 13, 42.5, 7, 50, 10, 1);

  // ── la lejía al fuego: el caldero sobre sus tres piedras, con la leña debajo y la pala de revolver
  { const x = -11.5, z = 41; for (let i = 0; i < 3; i++) { const u = (i * 120 + 60) * G; o.prisma(x + Math.sin(u) * 1.7, 7, z + Math.cos(u) * 1.7, 1.1, 1.1, 0.8, 0.8, 1.1, 'pieza'); }
    for (let i = 0; i < 4; i++) { const u = (i * 90 + 15) * G; o.girada(x + Math.sin(u) * 0.95, 7.15 + (i % 2) * 0.02, z + Math.cos(u) * 0.95, 0.3, 0.3, 1.6, u, 0, 'viga'); }
    torno(o, x, z, [[1.3, 8.1], [2.3, 9], [2.4, 10], [2, 10.8]], 12, 'viga'); aro(o, x, z, 1.85, 2.3, 10.8, 11.2, 12, 'viga'); o.adorno('brasa', x, 7.06, z, 2.4, 0.1, 2.4); o.agua(x, 10.4, z, 2.5, 2.5, 10.95, 10.95);
    palo(o, [x - 0.6, 10.6, z + 0.3], [x + 1.9, 13.4, z - 0.4], 0.22, 0.22, 'piso', 6); palo(o, [x + 1.8, 13.3, z - 0.37], [x + 2.6, 14.2, z - 0.6], 0.42, 0.36, 'piso', 4); }
  tina(o, -13.2, 45.6, 7, 1.3, 1.5, true); tina(o, -8, 45.8, 7, 1.2, 1.3);

  // ── el puesto de enjuague: la batea larga, el caño que la alimenta desde el pie de la bomba y la tarima para alcanzar arriba
  for (const x of [16.3, 18.7]) o.caja(x, 10, 56, 0.4, 1.1, 7, 'pieza'); for (const z of [52.7, 59.3]) o.caja(17.5, 10, z, 2, 1.1, 0.4, 'pieza'); o.agua(17.5, 10, 56, 2, 6.2, 10.85, 10.85);
  curva(o, [[8, 10.25, 65.6], [17.5, 10.25, 65.6], [17.5, 10.25, 59.9]], 0.24, 0.24, 'viga', 6); curva(o, [[17.5, 10.1, 59.9], [17.5, 11.45, 59.9], [17.5, 11.45, 58.6]], 0.22, 0.22, 'viga', 6);
  o.caja(8, 12.15, 59, 6, 0.35, 4, 'piso'); for (const x of [5.4, 10.6]) for (const z of [57.4, 60.6]) o.caja(x, 10, z, 0.45, 2.15, 0.45, 'viga');
  o.caja(4.1, 11, 59, 1.8, 0.3, 3, 'piso'); for (const z of [57.8, 60.2]) o.caja(4.1, 10, z, 1.4, 1, 0.4, 'viga');
  tina(o, 20.2, 55.3, 10, 1.2, 1.4, true); tina(o, 20.8, 58.7, 10, 1.2, 1.3);
  // del otro lado, el poyo donde se secan los panes de jabón
  o.caja(-14, 10.7, 62, 2.2, 0.35, 8, 'pieza'); for (const z of [58.6, 65.4]) o.caja(-14, 10, z, 1.8, 0.7, 0.8, 'pieza');
  for (let i = 0; i < 4; i++) jabon(o, -14 + (i % 2) * 0.15, 11.05, 59.2 + i * 1.85, 1.6, 0.6, 1.1);

  // ── lo alto: las galerías sobre sus canes y el puente roto
  const can = (x: number, y: number, z: number, s: number): void => { o.casco([-0.35, 0.35].flatMap((d): P3[] => [[x, y - 0.5, z + d], [x - s * 3.2, y - 0.5, z + d], [x, y - 3, z + d]]), 'viga'); };
  const galeria = (z0: number, z1: number, y: number, s: number, ancho: number): void => {
    const l = s > 0 ? L_ESTE : L_OESTE, x = (z: number): number => costado(l, z) - s * 0.6;
    o.casco([y - 0.5, y].flatMap((h): P3[] => [[x(z0), h, z0], [x(z0) - s * ancho, h, z0], [x(z1), h, z1], [x(z1) - s * ancho, h, z1]]), 'viga');
    for (const t of [0.15, 0.85]) { const z = z0 + (z1 - z0) * t; can(x(z) + s * 0.3, y, z, s); }
  };
  galeria(23, 31, 10, -1, 3.6); galeria(39, 45.5, 13, 1, 3.8); galeria(56, 62, 15, -1, 3.6);
  // el puente: queda el tramo del oeste, con su ménsula en el muro y colgado de una cadena
  { const x0 = costado(L_OESTE, 35.6) + 0.4; for (const d of [-1.05, 1.05]) o.caja((x0 - 4) / 2, 11.7, 35.6 + d, -4 - x0, 0.6, 0.5, 'viga');
    for (let i = 0; i < 5; i++) o.caja(-16.4 + i * 2.9, 12.3, 35.6 + (i % 2) * 0.12, 2.6, 0.3, 2.9, 'piso');
    can(x0 - 0.2, 12.2, 35.6, -1); o.adorno('cadena', -10.6, 12.6, 36.5, 0, 18.5, 0); }

  o.viento(-12.4, 4, 24.5, 2.6, 11.6, 2.6, 13).viento(14.4, 7, 37.6, 2.6, 15, 2.6, 13);
  o.riel('canaleta', [[-13, 16.4, 57], [-12, 15, 46], [-11.6, 14.4, 36], [-12.8, 11.6, 29], [-13, 10.4, 25]]);
  azul(o, ps, 5, 10); rebote(o, ps, 5, 0.5, 4, 'carta');
  secar(o);

  o.puesto('suelo', [9, 1, 5], [-13, 4, 28], [10, 4, 20.5], [13, 7, 37], [-6.5, 7, 38], [12, 10, 62], [6, 10, 53]).puesto('percha', [-13, 10, 27], [17.4, 13, 42], [-8.4, 13, 35.6]).puesto('aire', [0, 11, 20], [3, 15, 43], [-4, 19, 56]);
  o.disco('tiempo', [-12.4, 14.6, 24.5], [-5.5, 14.2, 35.6]).disco('vida', [-14.5, 16.4, 59]).ancla([0, 24, 30], [-2, 25, 52], [16, 22, 60]);
  return o.ruta([0, 1, 2], [8.9, 1, 6], [8.9, 1, 10], [8.9, 4, 18.8], [8.9, 4, 20.8], [-8.4, 4, 20.8], [-8.4, 4, 25.6], [-8.4, 7, 34.8], [-8, 7, 36], [11.9, 7, 36], [11.9, 7, 41.6], [11.9, 10, 50.8], [11.2, 10, 53], [15, 10, 62], [21.4, 10, 65]);
}

export const SALAS: Ficha[] = [{ id: 'bajamar', regiones: ['temple'], hacer: bajamar }, { id: 'fuente', regiones: ['temple'], hacer: fuente }, { id: 'astillero', regiones: ['temple'], hacer: astillero }, { id: 'alcantarilla', regiones: ['temple'], hacer: alcantarilla }, { id: 'lavadero', regiones: ['temple'], hacer: lavadero }];
export const NOMBRES: Record<string, string> = { bajamar: 'LOW TIDE', fuente: 'WISHING WELL', astillero: 'DRY DOCK', alcantarilla: 'DOWN THE DRAIN', lavadero: 'WASHED UP' };
