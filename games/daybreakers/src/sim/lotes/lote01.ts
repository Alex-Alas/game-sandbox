// Primera tanda: cinco talleres de la fragua. Cada uno tiene un objeto grande que dice qué se hacía ahí.
import type { Ficha } from '../tramos.ts';
import { Obra } from '../obra.ts';
import { v3 } from '../vec.ts';
import { cuna, losa, recinto } from '../formas.ts';
import { borde, rebote, rodeo } from '../fuera.ts';

type P2 = [number, number];
type P3 = [number, number, number];
type Mat = 'muro' | 'piso' | 'pieza' | 'viga';
const G = Math.PI / 180;

// ── Ayudas ──
/** Tronco de pirámide de `n` lados, parado: radio `r0` abajo y `r1` arriba. */
const poli = (o: Obra, x: number, z: number, y0: number, y1: number, r0: number, r1: number, n: number, mat: Mat = 'pieza', giro = 0.5): void => {
  const v: P3[] = [];
  for (let k = 0; k < n; k++) { const a = ((k + giro) / n) * Math.PI * 2; v.push([x + Math.sin(a) * r0, y0, z + Math.cos(a) * r0], [x + Math.sin(a) * r1, y1, z + Math.cos(a) * r1]); }
  o.casco(v, mat);
};
/** Lo mismo acostado sobre Z: boquillas, ejes, ruedas. */
const tubo = (o: Obra, x: number, y: number, z0: number, z1: number, r0: number, r1: number, n: number, mat: Mat = 'viga'): void => {
  const v: P3[] = [];
  for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * Math.PI * 2; v.push([x + Math.sin(a) * r0, y + Math.cos(a) * r0, z0], [x + Math.sin(a) * r1, y + Math.cos(a) * r1, z1]); }
  o.casco(v, mat);
};
/** Galería pegada a un lado de la planta, con sus ménsulas. `f0`..`f1` es el tramo del lado y las dos alturas la hacen rampa. */
const galeria = (o: Obra, ps: P2[], i: number, f0: number, f1: number, y0: number, y1 = y0, vuelo = 4, mensulas = 2): void => {
  const en = (f: number, d: number): P2 => { const b = borde(ps, i, f); return [b.x - b.n[0] * d, b.z - b.n[1] * d]; };
  const alt = (f: number): number => y0 + ((y1 - y0) * (f - f0)) / (f1 - f0 || 1);
  cuna(o, [[f0, 0.5], [f0, vuelo], [f1, 0.5], [f1, vuelo]].map(([f, d]): P3 => { const [x, z] = en(f, d); return [x, alt(f), z]; }), 0.8);
  const l = Math.hypot(ps[(i + 1) % ps.length][0] - ps[i][0], ps[(i + 1) % ps.length][1] - ps[i][1]), a = 0.45 / l;
  for (let k = 0; k < mensulas; k++) {
    const f = f0 + ((f1 - f0) * (k + 0.5)) / mensulas, y = alt(f) - 0.7;
    o.casco([f - a, f + a].flatMap((q): P3[] => { const [x0, z0] = en(q, 0.6), [x1, z1] = en(q, vuelo * 0.8); return [[x0, y, z0], [x1, y, z1], [x0, y - 2.4, z0]]; }), 'viga');
  }
};

// ── BELLOWS: el fuelle del herrero ──
const ZC = 17, ZB = 38, K = 9.6 / 29.5;
/** Cara de arriba de la tapa del fuelle: baja hacia la bisagra. */
const tapa = (z: number): number => 5.4 + (ZB - z) * K;
/** La gota de las tablas: redonda atrás y en punta hacia la boquilla. */
const gota = (r: number, punta = 1.4): P2[] => {
  const l: P2[] = [];
  for (let k = 0; k <= 12; k++) { const a = (-112 + (k * 224) / 12) * G; l.push([Math.sin(a) * r, ZC - Math.cos(a) * r]); }
  l.push([punta, ZB], [-punta, ZB]);
  return l;
};

/** Fleje de hierro que cubre el canto de una tabla: un bloque por cada lado de la gota. */
const cerco = (o: Obra, l: P2[], alto: (z: number) => number, g: number): void => {
  l.forEach((a, i) => {
    const b = l[(i + 1) % l.length];
    const hacia = ([x, z]: P2, k: number): P2 => { const d = Math.hypot(x, z - 21) || 1; return [x + (x / d) * k, z + ((z - 21) / d) * k]; };
    o.casco([hacia(a, 0.16), hacia(a, -0.7), hacia(b, 0.16), hacia(b, -0.7)].flatMap(([x, z]): P3[] => [[x, alto(z) + 0.14, z], [x, alto(z) - g - 0.1, z]]), 'viga');
  });
};

function fuelle(): Obra {
  const o = new Obra('fuelle', 'pozo'), H = 34;
  const ps: P2[] = [[-6, 0], [6, 0], [16, 5], [22, 15], [22, 24], [16, 36], [10, 44], [9, 52], [-9, 52], [-10, 44], [-16, 36], [-22, 24], [-22, 15], [-16, 5]];
  recinto(o, ps, 0, H, [[0, 1, 6.5], [7, 19, 24.5], [3, 20, 28, 6], [11, 23, 29, 6]]);
  o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 19, 52);
  losa(o, ps, [0, 26], 1, 1); losa(o, ps, [0, 26], H, 1, 0.55);

  // los dos caballetes de piedra y la tabla de abajo, que se pisa a 4
  for (const s of [-1, 1]) { o.prisma(s * 5.6, 1, 13, 3, 3, 2.2, 2.2, 1.3).prisma(s * 3.4, 1, 27, 2.6, 2.6, 2, 2, 1.3); }
  o.prisma(0, 1, 36.5, 4, 3, 3, 2.4, 1.3);
  o.casco(gota(10.8, 2).flatMap(([x, z]): P3[] => [[x, 2.2, z], [x, 4, z]]), 'pieza');
  // el cuero: cuatro pliegues entre las tablas, que se juntan en la bisagra
  const N = 4;
  for (let i = 0; i < N; i++) {
    const hoja = (f: number, r: number): P3[] => gota(r, 1.3 + (r - 7.6) * 0.3).map(([x, z]): P3 => [x, 4 + f * (tapa(z) - 0.8 - 4), z]);
    o.casco([...hoja(i / N, 7.6), ...hoja((i + 0.5) / N, 9.3)], 'viga');
    o.casco([...hoja((i + 0.5) / N, 9.3), ...hoja((i + 1) / N, 7.6)], 'viga');
  }
  // la tapa: tabla inclinada, con su cerco de hierro y la nervadura del medio
  o.casco(gota(9.4, 1.8).flatMap(([x, z]): P3[] => [[x, tapa(z), z], [x, tapa(z) - 0.8, z]]), 'pieza');
  o.casco([-0.7, 0.7].flatMap((x): P3[] => [[x, tapa(9) + 0.3, 9], [x, tapa(9) - 0.2, 9], [x, tapa(37) + 0.3, 37], [x, tapa(37) - 0.2, 37]]), 'viga');
  cerco(o, gota(9.4, 1.8), tapa, 0.8);
  for (const z of [25, 28.4]) o.caja(16.3, 2.45, z, 5.2, 0.14, 0.34, 'viga').caja(13.5, 2.42, z, 1.1, 0.2, 0.22, 'pieza'); // hojas recién templadas, atravesadas en la pila cerco(o, gota(10.8, 2), () => 4, 1.8);
  // travesaños de la tapa
  for (const [z, x] of [[15, 8.6], [23, 6.6], [31, 4.2]]) o.casco([-x, x].flatMap((q): P3[] => [z - 0.5, z + 0.5].flatMap((w): P3[] => [[q, tapa(w) + 0.16, w], [q, tapa(w) - 0.3, w]])), 'viga');
  // el asa y la cadena que tira de ella desde la viga
  o.casco([-0.6, 0.6].flatMap((x): P3[] => [[x, tapa(9) - 0.1, 9.4], [x, tapa(9) - 0.7, 9.4], [x * 0.7, 16.4, 4.6], [x * 0.7, 15.8, 4.6]]), 'viga');
  o.casco([-1.8, 1.8].flatMap((x): P3[] => [[x, 16.6, 4.2], [x, 15.8, 4.2], [x, 16.6, 5], [x, 15.8, 5]]), 'viga');
  o.caja(0, 30.5, 4.6, 34, 1.2, 1.2, 'viga');
  for (const x of [-1.3, 1.3]) o.adorno('cadena', x, 16.5, 4.6, 0, 14.2, 0);
  // los pliegues que sobresalen atrás: se sube de uno al otro, en zigzag
  for (const [y, s] of [[6.2, -1], [8.4, 1], [10.6, -1], [12.8, 1]]) {
    for (let k = 0; k < 4; k++) {
      const u = (a: number, r: number): P2 => [s * Math.sin(a * G) * r, ZC - Math.cos(a * G) * r];
      const a = 5 + k * 16;
      o.casco([u(a, 7.4), u(a + 16, 7.4), u(a, 10.9), u(a + 16, 10.9)].flatMap(([x, z]): P3[] => [[x, y, z], [x, y - 0.55, z]]), 'piso');
    }
  }
  // la bisagra, la boquilla de hierro y el aire que sale
  o.caja(0, 2.2, ZB, 6, 3.6, 1.2, 'viga');
  tubo(o, 0, 4, 38.4, 41, 1.7, 1.25, 8); tubo(o, 0, 4, 40.8, 43.6, 1.05, 0.7, 8); tubo(o, 0, 4, 40.8, 41.4, 1.5, 1.5, 8, 'pieza');
  o.viento(0, 2.6, 45.2, 2.6, 5.4, 3, 9, v3(0, 0, 1));

  // la fragua que el fuelle alimenta, contra el fondo, con su campana
  o.caja(0, 1, 49, 13, 1.6, 4.4, 'pieza');
  for (const s of [-1, 1]) o.caja(s * 5.2, 2.5, 49.2, 2.2, 4.2, 4, 'pieza');
  o.caja(0, 6.6, 49, 13.4, 1, 4.6, 'viga').prisma(0, 7.5, 49.4, 12, 4, 5, 2.4, 5.5, 'pieza', 0, 0.8).caja(0, 12.9, 50.6, 5.4, 5.4, 2.2, 'pieza');
  o.adorno('brasa', 0, 2.75, 48.8, 7.6, 0.3, 3, 0, 'horno');
  for (const [x, z, k] of [[-2.8, 48.6, 0.9], [-0.9, 49.8, 1.2], [1.4, 48.4, 1], [3, 49.6, 0.8]]) poli(o, x, z, 2.6, 2.6 + k * 0.7, k * 0.7, k * 0.25, 5, 'viga', k);

  // galería del oeste: sube pegada al muro hasta la salida
  galeria(o, ps, 12, 0.1, 1, 15.2, 16);
  galeria(o, ps, 11, 0, 1, 16, 16.9);
  galeria(o, ps, 10, 0, 1, 16.9, 17.9);
  galeria(o, ps, 9, 0, 1, 17.9, 19, 4.4, 1);
  // la pasarela del fuellero: de la galería al lomo de la tapa, con su jabalcón
  cuna(o, [[-19.2, 15.6, 9.6], [-18.6, 15.6, 14.4], [-10.6, 15.4, 11], [-10.6, 15.4, 14]], 0.5, 'piso');
  o.casco([11.9, 13.1].flatMap((z): P3[] => [[-19.6, 10.2, z], [-19.6, 9.2, z], [-11.4, 15, z], [-12.6, 15, z]]), 'viga');
  // el andén de la salida, sobre la campana
  cuna(o, [[-9.6, 19, 43.4], [9.6, 19, 43.4], [-8.6, 19, 51.4], [8.6, 19, 51.4]], 1.1, 'piso');
  for (const s of [-1, 1]) o.casco([s * 7.2, s * 8.6].flatMap((x): P3[] => [[x, 18, 51.2], [x, 18, 45], [x, 13.5, 51.2]]), 'viga');
  // galería del este: la repisa del carbón, más baja
  galeria(o, ps, 2, 0.2, 1, 7.4, 7.4, 4.6);
  galeria(o, ps, 3, 0, 1, 7.4, 7.4, 4.6, 2);
  galeria(o, ps, 4, 0, 0.7, 10, 12.4, 4);
  // carbón en la repisa
  for (const [x, z, r, h] of [[18.6, 16.6, 1.9, 1.6], [19.4, 19, 1.4, 1.1], [17.8, 18.4, 1.1, 0.7]]) poli(o, x, z, 7.35, 7.4 + h, r, r * 0.25, 6, 'viga', r);
  // abajo, al este: la pila de agua para templar; al oeste: el yunque sobre su tronco y el perchero de tenazas
  for (const [x, z, sx, sz] of [[14.5, 27, 0.7, 8], [18.1, 27, 0.7, 8], [16.3, 23.35, 3, 0.7], [16.3, 30.65, 3, 0.7]]) o.caja(x, 1, z, sx, 1.5, sz, 'viga');
  o.agua(16.3, 1, 27, 2.9, 6.6, 2.1, 2.2);
  poli(o, -15, 27, 1, 2.6, 1.7, 1.4, 8, 'pieza');
  o.prisma(-15, 2.55, 27, 2, 2.4, 1.1, 1.5, 0.7, 'viga').prisma(-15, 3.2, 27, 1.1, 1.5, 1.7, 3, 0.9, 'viga');
  o.casco([-0.75, 0.75].flatMap((x): P3[] => [[-15 + x, 4.1, 28.4], [-15 + x, 3.45, 28.4], [-15, 4, 30.8]]), 'viga');

  // el perchero de las tenazas, en la pared del oeste, y el banco donde se cortan los flejes
  o.caja(-20.8, 4.6, 20, 0.6, 0.4, 7, 'viga');
  for (const [z, l] of [[17.6, 2.6], [19.2, 2], [20.8, 2.6], [22.4, 2]]) for (const d of [-0.22, 0.22]) o.casco([-20.75, -20.45].flatMap((x): P3[] => [[x, 4.65, z + d * 0.3 - 0.1], [x, 4.65, z + d * 0.3 + 0.1], [x, 4.6 - l, z + d * 1.6 - 0.1], [x, 4.6 - l, z + d * 1.6 + 0.1]]), 'viga');
  o.caja(-19.6, 2, 20, 2, 0.45, 6, 'piso');
  for (const z of [17.6, 22.4]) o.caja(-19.6, 1, z, 1.6, 1.1, 0.6, 'viga');
  o.viento(-13, 1, 39, 3.6, 19, 3.6, 14).viento(12.6, 7.6, 10.4, 3.6, 17, 3.6, 13);
  o.riel('cadena', [[12.4, 16.4, 12], [13.6, 16, 22], [11, 17.6, 33], [6, 19.2, 43.6]]);
  o.puesto('suelo', [9, 1, 34], [-15, 1, 18], [13, 1, 17], [19.5, 7.4, 22], [-19, 16.45, 20], [-6, 19, 46], [3, tapa(20), 20]);
  o.puesto('percha', [-4.5, tapa(16), 16], [6, 19, 45], [18.4, 7.4, 12]).puesto('aire', [12, 16, 22], [-8, 22, 30], [0, 24, 14]);
  o.disco('tiempo', [0, 6, 45.4], [12.6, 16, 10.4]).disco('vida', [19, 8.4, 24]).ancla([0, 28, 24], [-12, 27, 40], [12, 27, 14]);
  return o.ruta([0, 1, 2], [3, 1, 4.6], [4.2, 4, 7.4], [-4.3, 6.2, 7.6], [4.3, 8.4, 7.6], [-4.3, 10.6, 7.6], [4.3, 12.8, 7.6], [2.5, tapa(10.5), 10.5], [-7, tapa(12.5), 12.5], [-12, 15.4, 12.5], [-17, 15.6, 12.5], [-19.4, 16.2, 18], [-19.4, 17, 25], [-15, 17.6, 34], [-10, 18.7, 41], [-4, 19, 46], [0, 19, 50.6]);
}

// ── COAL COMFORT: la carbonera ──
/** Tolva hueca sobre cuatro patas: paredes en embudo, pasarela en el borde, carbón adentro y boca abajo. */
const tolva = (o: Obra, x: number, z: number, yb: number, yt: number, hb: number, ht: number, andar = 1.2): void => {
  const lado = (k: number, u: number, d: number): P2 => { const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k]; return [x + c * d - s * u, z + s * d + c * u]; };
  const media = (y: number): number => hb + ((ht - hb) * (y - yb)) / (yt - yb);
  for (let k = 0; k < 4; k++) {
    const pared: P3[] = [];
    for (const [y, m] of [[yb, hb], [yt, ht]]) for (const d of [m, m - 0.45]) for (const u of [-d, d]) { const [a, b] = lado(k, u, d); pared.push([a, y, b]); }
    o.casco(pared, 'viga');
    // nervio de hierro por el medio de cada cara y el labio
    const n: P3[] = []; for (const [y, m] of [[yb, hb], [yt - 0.4, media(yt - 0.4)]]) for (const d of [m + 0.22, m - 0.1]) for (const u of [-0.35, 0.35]) { const [a, b] = lado(k, u, d); n.push([a, y, b]); } o.casco(n, 'pieza');
    const borde: P3[] = []; for (const [d, w] of [[ht - 0.3, ht - 0.3], [ht + andar, ht + andar]]) for (const u of [-w, w]) { const [a, b] = lado(k, u, d); borde.push([a, yt + 0.12, b], [a, yt - 0.45, b]); } o.casco(borde, 'piso');
    const [px, pz] = lado(k, hb + 0.25, hb + 0.25);
    o.prisma((px - x) * 1.45 + x, 1, (pz - z) * 1.45 + z, 1.1, 1.1, 0.8, 0.8, yb + 0.6 - 1, 'viga', (x - px) * 0.45, (z - pz) * 0.45);
    const [ax, az] = lado(k, -hb - 0.3, hb + 0.3), [bx, bz] = lado(k, hb + 0.3, hb + 0.3); o.girada((ax + bx) / 2, yb + 0.15, (az + bz) / 2, 0.5, 0.6, Math.hypot(bx - ax, bz - az) + 0.6, Math.atan2(bx - ax, bz - az), 0, 'viga');
  }
  // el carbón, que asoma, y la boca de abajo con su compuerta
  const y0 = yt - 1.9, y1 = yt - 0.9, c = (y: number, m: number): P3[] => [[x - m, y, z - m], [x + m, y, z - m], [x + m, y, z + m], [x - m, y, z + m]];
  o.casco([...c(y0, media(y0) - 0.4), ...c(y1, media(y1) - 0.4)], 'viga');
  poli(o, x - ht * 0.1, z, y1 - 0.1, yt + 0.9, ht * 0.55, ht * 0.14, 7, 'viga', 0.3);
  for (let q = 0; q < 22; q++) { const a = q * 2.4, d = ht * 0.78 * Math.sqrt((q + 1) / 22); terron(o, x + Math.sin(a) * d, y1 + 0.25 + Math.max(0, 1 - d / (ht * 0.55)) * 1.2, z + Math.cos(a) * d, ht * (0.09 + 0.07 * dado(q + x)), q * 5 + x); }
  o.casco([...c(yb - 0.9, hb * 0.55), ...c(yb + 0.3, hb)], 'viga');
  o.caja(x, yb - 0.75, z + hb * 0.55 + 0.2, hb * 1.5, 0.45, 0.4, 'pieza');
};
/** Vagoneta de mina sobre el riel: artesa hueca, cuatro ruedas y, si va cargada, su copete. `yaw` es para dónde rueda. */
const vagoneta = (o: Obra, x: number, z: number, yaw: number, carga = 0): void => {
  const c = Math.cos(yaw), s = Math.sin(yaw), p = (a: number, y: number, b: number): P3 => [x + a * c + b * s, y, z - a * s + b * c];
  o.casco([-1, 1].flatMap((i) => [-1.3, 1.3].flatMap((b): P3[] => [p(i, 1.85, b), p(i, 2.1, b)])), 'viga');
  for (const k of [-1, 1]) {
    o.casco([p(k * 1, 2, -1.3), p(k * 1, 2, 1.3), p(k * 1.6, 3.5, -1.8), p(k * 1.6, 3.5, 1.8), p(k * 0.75, 2, -1.3), p(k * 0.75, 2, 1.3), p(k * 1.35, 3.5, -1.8), p(k * 1.35, 3.5, 1.8)], 'pieza');
    o.casco([p(-1, 2, k * 1.3), p(1, 2, k * 1.3), p(-1.6, 3.5, k * 1.8), p(1.6, 3.5, k * 1.8), p(-1, 2, k * 1.05), p(1, 2, k * 1.05), p(-1.6, 3.5, k * 1.55), p(1.6, 3.5, k * 1.55)], 'pieza');
    for (const b of [-0.85, 0.85]) { const r: P3[] = []; for (let q = 0; q < 8; q++) { const a = ((q + 0.5) / 8) * Math.PI * 2; r.push(p(k * 1.05, 1.75 + Math.cos(a) * 0.6, b + Math.sin(a) * 0.6), p(k * 1.3, 1.75 + Math.cos(a) * 0.6, b + Math.sin(a) * 0.6)); } o.casco(r, 'viga'); }
  }
  if (carga) o.casco([p(-1.2, 2.9, -1.4), p(1.2, 2.9, -1.4), p(-1.2, 2.9, 1.4), p(1.2, 2.9, 1.4), p(-0.4, 3.5 + carga, -0.4), p(0.35, 3.3 + carga, 0.6), p(0.5, 3.4 + carga, -0.2)], 'viga');
};
/** Un número de 0 a 1 que sale siempre igual: para que el carbón no se vea torneado. */
const dado = (n: number): number => { const q = Math.sin(n * 127.1) * 43758.5453; return q - Math.floor(q); };
/** Un terrón: poliedro torcido de aristas vivas. */
const terron = (o: Obra, x: number, y: number, z: number, r: number, n: number): void => {
  const v: P3[] = [];
  for (let k = 0; k < 4; k++) { const a = k * 1.57 + dado(n + k) * 1.1; v.push([x + Math.sin(a) * r, y + r * (0.1 + 0.5 * dado(n + k + 7)), z + Math.cos(a) * r]); }
  v.push([x + (dado(n + 11) - 0.5) * r, y - r * 0.6, z + (dado(n + 12) - 0.5) * r], [x + (dado(n + 13) - 0.5) * r, y + r * (0.8 + 0.4 * dado(n + 14)), z + (dado(n + 15) - 0.5) * r]);
  o.casco(v, 'viga');
};
/** Montón de carbón en dos o tres tandas quebradas, con la cima casi chata para treparse y terrones desparramados. */
const monton = (o: Obra, x: number, z: number, r: number, ...alturas: number[]): void => {
  let y = 1;
  alturas.forEach((h, i) => {
    const k = r * (1 - i * 0.32), cx = x + i * 0.3, cz = z + i * 0.2, v: P3[] = [];
    for (let q = 0; q < 9; q++) {
      const a = ((q + dado(r + q + i) * 0.6) / 9) * Math.PI * 2, b = k * (0.86 + 0.3 * dado(r * 3 + q * 5 + i)), t = k * (0.6 + 0.2 * dado(r * 7 + q + i));
      v.push([cx + Math.sin(a) * b, y - 0.15, cz + Math.cos(a) * b], [cx + Math.sin(a) * t, h - 0.3 * dado(q + i + r * 2), cz + Math.cos(a) * t]);
    }
    v.push([cx, h, cz]); o.casco(v, 'viga');
    for (let q = 0; q < 5; q++) { const a = (q / 5) * Math.PI * 2 + i + r, d = k * 0.8; terron(o, cx + Math.sin(a) * d, y + (h - y) * 0.45, cz + Math.cos(a) * d, 0.34 + 0.22 * dado(q + r + i * 9), q * 17 + i * 31 + r); }
    y = h;
  });
  for (let q = 0; q < 6; q++) { const a = q * 1.05 + r, d = r * (1.02 + 0.22 * dado(q + r)); terron(o, x + Math.sin(a) * d, 1.12, z + Math.cos(a) * d, 0.28 + 0.3 * dado(q * 3 + r), q * 13 + r); }
};

function carbonera(): Obra {
  const o = new Obra('carbonera', 'pasillo'), H = 32;
  const ps: P2[] = [[-7, 0], [7, 0], [24, 20], [8, 42], [14, 64], [-2, 64], [-13, 42], [0, 20]]; o.d.quiebra = true;
  recinto(o, ps, 0, H, [[0, 1, 6.5], [4, 13, 18.5]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(6, 13, 64);
  for (const [a, b, c, d] of [[0, 1, 2, 7], [7, 2, 3, 6], [6, 3, 4, 5]]) { const q = (i: number, y: number): P3 => [ps[i][0], y, ps[i][1]]; cuna(o, [a, b, c, d].map((i) => q(i, 1)), 1); cuna(o, [a, b, c, d].map((i) => q(i, H)), 1); }
  // el riel del carbón: dos hierros sobre durmientes, de punta a punta
  const via: P2[] = [[2.5, 3.5], [10.5, 18.5], [6, 31], [-3, 41], [-6, 47], [3, 60]];
  for (let i = 0; i + 1 < via.length; i++) {
    const [ax, az] = via[i], [bx, bz] = via[i + 1], l = Math.hypot(bx - ax, bz - az), u = Math.atan2(bx - ax, bz - az), c = Math.cos(u), sn = Math.sin(u);
    for (const s of [-1.1, 1.1]) o.girada((ax + bx) / 2 + c * s, 1.14 + i * 0.002, (az + bz) / 2 - sn * s, 0.2, 0.24, l + 0.3, u, 0, 'viga');
    for (let d = 1; d < l; d += 2.4) o.girada(ax + sn * d, 1.04, az + c * d, 3.2, 0.1, 0.55, u, 0, 'pieza');
  }
  vagoneta(o, 6, 31, -0.73, 0.7); vagoneta(o, 8.1, 14, 0.49, 0.2); vagoneta(o, -4.6, 52, 0.6);
  // la tolva grande, con la boca de carga que entra por la pared del este
  tolva(o, 6, 31, 6, 13.4, 1.9, 4.6);
  o.casco([28.4, 33.6].flatMap((z): P3[] => [[16.6, 19, z], [16.6, 18.5, z], [9.4, 15.4, z], [9.4, 14.9, z]]), 'viga');
  for (const [a, b] of [[28.1, 28.6], [33.4, 33.9]]) o.casco([a, b].flatMap((w): P3[] => [[16.6, 20.3, w], [16.6, 18.6, w], [9.4, 16.3, w], [9.4, 14.9, w]]), 'pieza');
  o.caja(16.4, 18.8, 31, 1.2, 3.6, 5.4, 'viga');
  for (const z of [27.4, 34.6]) o.caja(15.6, 16.4, z, 2, 7, 1.4, 'pieza');
  o.caja(15.6, 23, 31, 2.4, 1.6, 8.8, 'pieza').casco([30.3, 31.7].flatMap((z): P3[] => [[16.4, 11, z], [16.4, 9.6, z], [12, 16.2, z], [13, 16.2, z]]), 'viga');
  for (let q = 0; q < 16; q++) { const f = q / 15, z = 29.2 + 3.6 * dado(q + 3); terron(o, 15.6 - f * 5.8, 19 - f * 3.3, z, 0.4 + 0.3 * dado(q), q * 7); }
  // la tolva chica, río arriba
  tolva(o, 0, 46.5, 5.4, 10.6, 1.5, 3.2, 1.1);
  // las pasarelas de los paleros: suben por la pared del oeste
  galeria(o, ps, 7, 0.02, 0.72, 8.2, 5.2, 3.8);
  galeria(o, ps, 6, 0.42, 1, 11, 8.2, 3.6);
  galeria(o, ps, 3, 0.25, 0.8, 11.8, 11.8, 4.4);
  // el andén de la salida sobre sus postes
  cuna(o, [[-4.7, 13, 57.6], [12, 13, 57.6], [13.6, 13, 63.4], [-1.7, 13, 63.4]], 1, 'piso');
  for (const [x, z] of [[-3, 58.6], [10.8, 58.6]]) { o.prisma(x, 1, z, 1.4, 1.4, 0.9, 0.9, 11.2, 'viga').prisma(x, 10.2, z, 0.9, 0.9, 2.8, 1.2, 1.9, 'viga'); }
  // montones: el primero es el escalón para subir
  monton(o, 1.4, 9.4, 3.2, 2.4, 4);
  monton(o, 16.4, 22, 3.8, 2.8, 4.4, 5.6); monton(o, 9.6, 39, 2.2, 2.4); monton(o, -7.8, 42, 2.4, 2.6, 3.8); monton(o, 8.4, 55, 2.6, 2.8, 4.2);
  // las palas, clavadas en el montón grande
  for (const [x, z, a] of [[14.6, 19.9, 0.5], [14.3, 24.6, -0.4]]) { o.casco([-0.1, 0.1].flatMap((d): P3[] => [[x + d, 2.2, z + d], [x + d, 2.2, z - d], [x - 1.4 + d, 4.8, z + a + d], [x - 1.4 + d, 4.8, z + a - d]]), 'pieza').girada(x, 2.1, z, 0.9, 0.14, 1.1, 1.57 + a, 1, 'viga'); }
  o.viento(14, 1, 36.4, 3, 17, 3, 13).riel('canaleta', [[6, 9.8, 17], [1, 14.6, 24.5], [-1.6, 16.4, 32], [-1, 15.4, 40], [3, 16, 47], [4.4, 14.4, 55], [4, 13.4, 59]]);
  o.puesto('suelo', [0, 1, 10 + 5], [-2, 1, 29], [13, 1, 28], [2, 1, 52], [6, 13, 60], [7, 1, 37]).puesto('percha', [-4.6, 11, 33], [8, 11.8, 52]).puesto('aire', [10, 14, 20], [-4, 17, 40], [6, 20, 50]);
  o.disco('tiempo', [19, 8, 36], [1, 17, 38]).disco('vida', [-6, 2.4, 36]).ancla([2, 24, 20], [6, 26, 38], [2, 24, 54]);
  return o.ruta([0, 1, 2], [1.3, 2.4, 7.8], [1.7, 4, 9.8], [-2.6, 5.6, 7], [-1.6, 6.8, 12], [1.4, 8, 18.6], [-0.6, 9.4, 25], [-3.6, 11, 31], [1.6, 13.5, 31], [1.4, 13.5, 36.2], [0, 10.7, 42.9], [3.8, 10.7, 46.5], [7.4, 11.8, 50], [7.4, 11.8, 54.6], [6, 13, 59], [6, 13, 62.6]);
}

// ── HORSEPLAY: el taller de herrar ──
/** Herradura de hierro acostada: el arco con sus dos talones y los siete clavos. `yaw` es hacia dónde queda abierta. */
const herradura = (o: Obra, x: number, y: number, z: number, R: number, w: number, yaw: number, techo: number): void => {
  const p = (a: number, r: number, h: number): P3 => [x + Math.sin(yaw + a * G) * r, h, z + Math.cos(yaw + a * G) * r];
  // de talón a talón, por detrás: 40..320 grados; la herradura se cierra un poco en las puntas
  const n = 14, fuera = (a: number): number => R * (1 - 0.14 * Math.max(0, (80 - Math.min(a, 360 - a)) / 45)), ancho = (a: number): number => w * (0.78 + 0.22 * Math.min(1, (Math.min(a, 360 - a) - 35) / 110));
  for (let k = 0; k < n; k++) {
    const a = 36 + (k * 288) / n, b = 36 + ((k + 1) * 288) / n;
    o.casco([a, b].flatMap((u): P3[] => [p(u, fuera(u), y), p(u, fuera(u) - ancho(u), y), p(u, fuera(u), y - 0.55), p(u, fuera(u) - ancho(u), y - 0.55)]), 'viga');
  }
  for (const [u, s] of [[40, 1], [320, -1]]) o.casco([u, u + s * 9].flatMap((q): P3[] => [p(q, fuera(q) + 0.12, y - 0.4), p(q, fuera(q) - ancho(q) - 0.1, y - 0.4), p(q, fuera(q) + 0.12, y - 1.1), p(q, fuera(q) - ancho(q) - 0.1, y - 1.1)]), 'viga');
  for (const u of [72, 106, 140, 220, 254, 288, 180]) { const r = fuera(u) - ancho(u) / 2; o.casco([u - 2.6, u + 2.6].flatMap((q): P3[] => [p(q, r - 0.2, y + 0.07), p(q, r + 0.2, y + 0.07), p(q, r - 0.2, y - 0.3), p(q, r + 0.2, y - 0.3)]), 'pieza'); }
  for (const u of [62, 180, 298]) { const [cx, , cz] = p(u, fuera(u) - ancho(u) / 2, 0); o.adorno('cadena', cx, y, cz, 0, techo - y, 0); }
};
/** Columna de roca quebrada, de `y0` a `y1`, con las caras torcidas. */
const roca = (o: Obra, x: number, z: number, y0: number, y1: number, r0: number, r1: number, n: number): void => {
  const v: P3[] = [];
  for (let k = 0; k < 9; k++) { const a = ((k + 0.6 * dado(k + n)) / 9) * Math.PI * 2, p = 0.84 + 0.3 * dado(k * 3 + n), q = 0.84 + 0.3 * dado(k * 5 + n); v.push([x + Math.sin(a) * r0 * p, y0, z + Math.cos(a) * r0 * p], [x + Math.sin(a) * r1 * q, y1, z + Math.cos(a) * r1 * q]); }
  o.casco(v, 'pieza');
};

function herrador(): Obra {
  const o = new Obra('herrador', 'sala'), H = 30;
  const ps: P2[] = [[-11, 0], [11, 0], [17, 8], [23, 0], [40, 0], [45, 14], [45, 36], [34, 52], [17, 58], [0, 52], [-11, 36]]; o.d.quiebra = true;
  recinto(o, ps, 0, H, [[0, 1, 6.5], [5, 11, 16.5]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(45, 11, 25, 1);
  for (const c of [[0, 1, 2, -1, 10], [2, 3, 4, 5, 6, -1], [10, 6, 7, 8, 9]]) { const q = (y: number): P3[] => c.map((i): P3 => (i < 0 ? [17, y, 36] : [ps[i][0], y, ps[i][1]])); cuna(o, q(1), 1); cuna(o, q(H), 1); }
  // el pilar de roca, con su espolón hasta el muro: de ahí que se dé la vuelta entera
  roca(o, 17, 24, 0.6, 9, 8, 6.8, 1); roca(o, 17.3, 24.3, 8.6, 19, 6.4, 5.6, 4); roca(o, 16.8, 23.8, 18.6, H - 0.6, 5.4, 8, 7);
  o.casco([[14.2, 1, 7], [19.8, 1, 7], [13, 1, 19], [21, 1, 19], [15.6, 15, 6.6], [18.6, 13, 6.6], [14.6, 17, 19], [19.6, 16, 19]], 'pieza');
  for (const [x, z, r, h] of [[10.6, 30, 2.4, 4.4], [23.4, 29.6, 2.2, 3.6], [22.6, 16.4, 2.6, 5.4], [11, 17.6, 1.6, 2.6]]) roca(o, x, z, 0.6, h, r, r * 0.55, x);
  // las dos fraguas metidas en la roca: jambas, arco, fondo y brasas
  for (const [x, z, u] of [[8.6, 24, -90], [17, 32.6, 0]]) {
    const c = Math.cos(u * G), sn = Math.sin(u * G), p = (a: number, y: number, d: number): P3 => [x + a * c + d * sn, y, z - a * sn + d * c];
    const bloque = (a0: number, a1: number, y0: number, y1: number, d0: number, d1: number, mat: Mat): void => { o.casco([a0, a1].flatMap((a) => [y0, y1].flatMap((y): P3[] => [p(a, y, d0), p(a, y, d1)])), mat); };
    bloque(-3, 3, 0.9, 2.2, -1.6, 1.2, 'pieza'); for (const k of [-1, 1]) bloque(k * 1.9, k * 3, 2.1, 4.6, -1.6, 1.1, 'pieza');
    bloque(-1.9, 1.9, 2.1, 4.6, -1.6, -1.1, 'viga'); bloque(-3.3, 3.3, 4.5, 5.5, -1.6, 1.4, 'viga');
    o.casco([p(-3, 5.4, -1.6), p(3, 5.4, -1.6), p(-3, 5.4, 1), p(3, 5.4, 1), p(-1.2, 8.6, -1.6), p(1.2, 8.6, -1.6), p(-1.2, 8.6, -0.4), p(1.2, 8.6, -0.4)], 'pieza');
    const [bx, by, bz] = p(0, 2.35, -0.1); o.adorno('brasa', bx, by, bz, u ? 2 : 3.4, 0.3, u ? 3.4 : 2, 0, 'horno');
    for (const [a, d, k] of [[-1, 0, 0.5], [0.3, -0.4, 0.7], [1.2, 0.2, 0.45]]) { const [tx, , tz] = p(a, 0, d); terron(o, tx, 2.5, tz, k, a * 9 + u); }
  }
  // el yunque del patrón, en el codo: peana, cintura, tabla y cuerno
  o.prisma(17, 1, 46, 8, 5.4, 6.4, 4.4, 1.2, 'viga').prisma(17, 2.1, 46, 6.4, 4.4, 3.4, 2.4, 1.2, 'viga').prisma(17, 3.2, 46, 3.4, 2.4, 3.2, 2.2, 1, 'viga').prisma(17, 4.1, 46, 3.4, 2.4, 7.4, 3.8, 0.9, 'viga').caja(17.2, 4.95, 46, 7.6, 1.05, 3.8, 'viga');
  o.casco([[13.5, 6, 44.2], [13.5, 6, 47.8], [13.5, 4.7, 44.8], [13.5, 4.7, 47.2], [8.4, 5.75, 45.85], [8.4, 5.75, 46.15], [8.4, 5.45, 46]], 'viga');
  o.caja(22, 5.1, 46, 2.1, 0.75, 3, 'viga');
  // el martillo, tumbado contra la peana
  o.casco([21.6, 23.8].flatMap((x): P3[] => [[x, 0.95, 41], [x, 2.6, 41], [x, 0.95, 43], [x, 2.6, 43]]), 'viga');
  o.casco([-0.28, 0.28].flatMap((d): P3[] => [[22.7 + d, 2.4, 42], [22.7 + d, 1.85, 42], [20.2 + d, 5.3, 45], [20.2 + d, 4.8, 45]]), 'pieza');
  // las herraduras colgadas: se sube de una a otra por encima del taller
  herradura(o, 0, 4.8, 20, 5, 2.6, 90 * G, H - 0.5);
  herradura(o, 0, 7, 32.4, 4.8, 2.5, 90 * G, H - 0.5);
  herradura(o, 5.6, 9, 43, 4.8, 2.5, 0, H - 0.5);
  herradura(o, 17, 10.4, 50, 4.6, 2.4, 0, H - 0.5);
  herradura(o, 27.4, 10.8, 45.6, 4.8, 2.5, 0, H - 0.5);
  // una más, enorme y de canto, clavada en la roca de cara a la entrada: el cartel del oficio
  for (let k = 0; k < 12; k++) {
    const u = (a: number, r: number): P2 => [17 + Math.sin(a * G) * r, 21 + Math.cos(a * G) * r * 1.12], a = -140 + (k * 280) / 12, b = a + 280 / 12;
    o.casco([u(a, 3.6), u(b, 3.6), u(a, 2.4), u(b, 2.4)].flatMap(([q, y]): P3[] => [[9.2, y, q], [10.4, y, q]]), 'viga');
  }
  o.caja(12.6, 23.6, 17, 5, 1, 1, 'viga');
  // la galería baja del oeste (bancos de limar) y la alta del este, que lleva a la salida
  galeria(o, ps, 10, 0.16, 0.66, 6.8, 6.8, 3.4, 3);
  galeria(o, ps, 6, 0, 1, 11, 11, 5);
  galeria(o, ps, 5, 0, 1, 11, 11, 5, 2);
  galeria(o, ps, 8, 0.1, 0.9, 15.4, 15.4, 3.4);
  // el potro de herrar: cuatro postes, travesaños y la cadena que sujeta la pata
  for (const x of [30.6, 36.4]) { for (const z of [10, 16]) o.prisma(x, 1, z, 1.1, 1.1, 0.8, 0.8, 5, 'viga'); o.caja(x, 5.6, 13, 0.9, 0.8, 7.4, 'viga').caja(x, 2.8, 13, 0.4, 0.4, 6.2, 'pieza'); }
  for (const z of [10, 16]) o.caja(33.5, 6.2, z, 6.8, 0.6, 0.7, 'viga');
  o.caja(33.5, 6.6, 13, 4, 0.3, 6.4, 'piso');
  // la pila de templar y el banco del limador
  for (const [x, z, sx, sz] of [[37.2, 31, 0.6, 6], [40.6, 31, 0.6, 6], [38.9, 28.3, 2.9, 0.6], [38.9, 33.7, 2.9, 0.6]]) o.caja(x, 1, z, sx, 1.4, sz, 'viga');
  o.agua(38.9, 1, 31, 2.8, 4.8, 1.8, 1.9).vapor(38.9, 1.9, 31, 1.5, 11, 4, 0, 16);
  o.caja(-7.6, 2.4, 11, 2.4, 0.5, 6, 'piso'); for (const z of [8.6, 13.4]) o.caja(-7.6, 1, z, 2, 1.5, 0.7, 'viga');
  // herraduras chicas, colgadas de sus clavos en el muro del este
  o.caja(43.6, 5.4, 25, 0.5, 0.35, 12, 'pieza');
  for (const z of [20.5, 23.5, 26.5, 29.5]) for (let k = 0; k < 7; k++) { const u = (a: number, r: number): P3 => [0, 4.55 + Math.cos(a * G) * r, z + Math.sin(a * G) * r], a = -135 + (k * 270) / 7; o.casco([u(a, 1.1), u(a + 39, 1.1), u(a, 0.7), u(a + 39, 0.7)].flatMap(([, y, w]): P3[] => [[43.5, y, w], [44.1, y, w]]), 'viga'); }
  o.viento(30, 1, 29, 3.6, 12, 3.6, 14).riel('cadena', [[40, 13.4, 36], [34, 13, 28], [31, 14.6, 17], [23, 17, 12], [28, 16.4, 5]]);
  o.barra(37.6, 14.6, 36, 3.6, Math.PI / 2);
  o.prisma(17, 0.6, 8.8, 2.6, 2.6, 2.2, 2.2, H - 0.9, 'pieza'); // la esquina de la roca, hasta el techo
  o.puesto('suelo', [-3, 1, 9], [-4, 1, 26], [6, 1, 42], [28, 1, 40], [31, 1, 22], [34, 1, 4], [43, 11, 34]);
  o.puesto('percha', [-8.4, 6.8, 20], [33.5, 6.9, 13], [9.2, 15.4, 52.8]).puesto('aire', [0, 13, 24], [30, 16, 24], [20, 15, 44]);
  o.disco('tiempo', [28, 16.4, 8], [30, 9, 29]).disco('vida', [33, 1.8, 3]).ancla([3, 22, 14], [32, 22, 24], [8, 22, 46]);
  return o.cierra().ruta([0, 1, 2], [-1, 1, 10], [0.4, 4.8, 16], [-3.4, 4.8, 20], [-0.4, 4.8, 23.6], [0, 7, 29], [-3.4, 7, 32.4], [0.4, 7, 35.8], [4.4, 9, 39.6], [8.8, 9, 44.6], [13.4, 10.4, 49.4], [17, 10.4, 46.4], [20.6, 10.4, 50], [24, 10.8, 47.4], [30.8, 10.8, 44], [36, 11, 41], [42, 11, 34], [42.4, 11, 26], [43.6, 11, 25]);
}

// ── SPARK PLUG: los pedernales ──
/** Un pedernal tallado a golpes: de `base` a `punta` por rebanadas quebradas. Devuelve dónde queda su eje y cuánto mide a cada altura. */
const pedernalon = (o: Obra, base: P2, punta: P2, alto: number, n: number): ((y: number) => { x: number; z: number; r: number }) => {
  // tres trozos grandes y muy torcidos: se ven los planos del golpe, no anillos
  const R: P2[] = [[0.6, 4.6], [8.4, 5.9], [16.4, 3.7], [alto, 0.2]];
  const en = (y: number): { x: number; z: number; r: number } => {
    let i = 0; while (i + 2 < R.length && y > R[i + 1][0]) i++;
    const f = (y - R[i][0]) / (R[i + 1][0] - R[i][0]), t = (y - 0.6) / (alto - 0.6);
    return { x: base[0] + (punta[0] - base[0]) * t, z: base[1] + (punta[1] - base[1]) * t, r: R[i][1] + (R[i + 1][1] - R[i][1]) * f };
  };
  const rebanada = (i: number): P3[] => Array.from({ length: 6 }, (_, k): P3 => {
    const y = R[i][0], c = en(y), a = ((k + 0.7 * dado(k + n) + 0.33 * i) / 6) * Math.PI * 2, m = c.r * (0.72 + 0.56 * dado(k * 7 + i * 3 + n));
    return [c.x + Math.sin(a) * m, y + (i && i < R.length - 1 ? (dado(k * 11 + i + n) - 0.5) * 4.2 : 0), c.z + Math.cos(a) * m * 0.74];
  });
  for (let i = 0; i + 1 < R.length; i++) o.casco([...rebanada(i), ...rebanada(i + 1)], 'viga');
  // astillas que se abrieron y quedaron pegadas al costado, en punta hacia arriba
  for (const [y, a, l] of [[2, 20, 7], [3, 160, 5.6], [8, 345, 6], [11, 190, 4.6]]) {
    const c = en(y), t = en(y + l), u: P2 = [Math.sin(a * G), Math.cos(a * G)], q = (d: number, w: number, h: number, e: { x: number; z: number; r: number }): P3 => [e.x + u[0] * e.r * d + u[1] * w, h, e.z + u[1] * e.r * d - u[0] * w];
    o.casco([q(0.4, -1.6, y, c), q(0.4, 1.6, y, c), q(1.12, 0.2, y + 0.6, c), q(0.2, 0, y - 1, c), q(1.05, -0.2, y + l, t)], 'viga');
  }
  return en;
};
/** Una lasca que sale del pedernal: cara de arriba plana para pisar, panza en cuña. `a` es hacia dónde sale. */
const lasca = (o: Obra, en: (y: number) => { x: number; z: number; r: number }, y: number, a: number, vuelo = 2.3): P3 => {
  const c = en(y), u: P2 = [Math.sin(a * G), Math.cos(a * G)], p = (d: number, l: number, h: number): P3 => [c.x + u[0] * d + u[1] * l, h, c.z + u[1] * d - u[0] * l];
  o.casco([p(0, -2, y), p(0, 2, y), p(c.r + vuelo, -0.9, y), p(c.r + vuelo, 1.4, y), p(c.r + vuelo + 0.5, 0.2, y - 0.08), p(0, -1.2, y - 2), p(0, 1.2, y - 2), p(c.r + vuelo - 0.1, 0.2, y - 0.45)], 'pieza');
  return p(c.r + vuelo - 0.9, 0.2, y);
};

function pedernal(): Obra {
  const o = new Obra('pedernal', 'sala'), H = 36;
  const ps: P2[] = [[-8, 0], [8, 0], [27, 16], [23, 42], [9, 56], [-9, 56], [-26, 30]];
  recinto(o, ps, 0, H, [[0, 1, 6.5], [4, 16, 21.5]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 16, 56);
  losa(o, ps, [0, 28], 1, 1); losa(o, ps, [0, 28], H, 1, 0.5);
  // los dos pedernales, apoyados uno contra el otro sin llegar a tocarse
  const izq = pedernalon(o, [-12.5, 29], [-1.3, 30], 23, 3), der = pedernalon(o, [12.5, 31.5], [1.3, 30.2], 23.6, 11);
  for (const [b, x, z] of [[0, -12.5, 29], [1, 12.5, 31.5]]) for (let q = 0; q < 9; q++) { const a = q * 0.7 + b; terron(o, x + Math.sin(a) * (4.6 + dado(q + b) * 1.2), 1.2, z + Math.cos(a) * (3.8 + dado(q) * 1.2), 0.5 + 0.7 * dado(q * 5 + b), q * 9 + b * 100); }
  // la chispa que salta entre las puntas
  const rayo: [number, number][] = [[-1.2, 23], [-0.5, 24], [-0.2, 22.9], [0.5, 24.1], [1.3, 23.6]];
  for (let i = 0; i + 1 < rayo.length; i++) for (let k = 0; k < 7; k++) { const f = k / 7; o.adorno('brasa', rayo[i][0] + (rayo[i + 1][0] - rayo[i][0]) * f, rayo[i][1] + (rayo[i + 1][1] - rayo[i][1]) * f, 30.1, 0.2, 0.2, 0.2); }
  for (const [x, y, z] of [[-0.2, 25.4, 30], [0.7, 21.8, 30.3], [-1.9, 24.6, 30.4], [2.1, 24.9, 29.7], [0.3, 26.6, 30.6], [-0.8, 21.2, 29.4]]) o.adorno('brasa', x, y, z, 0.18, 0.55, 0.18);
  // las lascas por donde se trepa: por la espalda del de la izquierda y por el frente del de la derecha
  const a = [3, 5.2, 7.4, 9.6, 11.8, 14, 16].map((y, i) => lasca(o, izq, y, i === 6 ? -12 : i % 2 ? 248 : 292, i === 6 ? 3 : 2.4));
  for (const [y, u] of [[3, 180], [5.2, 128], [7.4, 68], [9.6, 122], [11.8, 62], [14, 112]]) lasca(o, der, y, u);
  // la hoja: una punta de lanza enorme clavada en el muro del fondo, puente hasta la salida
  const tl = a[6];
  o.casco([[tl[0] + 0.6, 16, tl[2] + 0.8], [tl[0] - 1.2, 16, tl[2] + 4], [tl[0] + 3.2, 16, tl[2] + 4.6], [-4.4, 16, 51], [2.4, 16, 51], [tl[0] + 0.8, 15.2, tl[2] + 3.6], [-1, 14.8, 50.6]], 'pieza');
  cuna(o, [[-11.4, 16, 49.6], [10.4, 16, 49.6], [-8.8, 16, 55.4], [8.8, 16, 55.4]], 1.1, 'piso');
  for (const s of [-1, 1]) o.casco([s * 5.6, s * 7.2].flatMap((x): P3[] => [[x, 15.2, 55.4], [x, 15.2, 50.2], [x, 10.6, 55.4]]), 'viga');
  // galerías: la del este sube de la entrada hasta la salida; la del oeste, donde se talla
  galeria(o, ps, 1, 0.3, 1, 3.4, 6, 4, 3);
  galeria(o, ps, 2, 0, 1, 6, 9.6, 4, 3);
  galeria(o, ps, 3, 0, 0.95, 9.6, 16, 4, 2);
  galeria(o, ps, 5, 0.15, 1, 8.4, 8.4, 3.8, 3);
  // el eslabón colgado del muro del oeste: el hierro en D con el que se le saca fuego a la piedra
  { const b = borde(ps, 5, 0.55), t: P2 = [-b.n[1], b.n[0]], p = (l: number, y: number, d: number): P3 => [b.x + t[0] * l - b.n[0] * d, y, b.z + t[1] * l - b.n[1] * d];
    const trazo: P2[] = [[-4.6, 17], [-4.6, 19.6], [-3.4, 21.4], [-1.2, 22.2], [1.2, 22.2], [3.4, 21.4], [4.6, 19.6], [4.6, 17], [3, 15.8], [1.8, 16.6]];
    for (let i = 0; i + 1 < trazo.length; i++) o.casco([trazo[i], trazo[i + 1]].flatMap(([l, y]) => [-0.55, 0.55].flatMap((h): P3[] => [p(l, y + h, 0.8), p(l, y + h, 1.9)])), 'viga');
    o.casco([-4.6, 3.4].flatMap((l) => [16.4, 17.6].flatMap((y): P3[] => [p(l, y, 0.8), p(l, y, 2.1)])), 'pieza');
    for (const l of [-2.6, 2.6]) o.casco([l - 0.3, l + 0.3].flatMap((q) => [21.6, 22.4].flatMap((y): P3[] => [p(q, y, 0.5), p(q, y, 1.2)])), 'viga');
  }
  // los dos braseros que la chispa enciende, el tocón del tallador y las puntas recién hechas
  for (const [x, z] of [[-7.6, 44], [7.6, 44]]) { poli(o, x, z, 1, 2.6, 0.7, 0.5, 6, 'viga'); poli(o, x, z, 2.5, 3.5, 0.8, 1.7, 8, 'viga'); 
    for (let k = 0; k < 8; k++) { const p = (q: number, r: number, y: number): P3 => [x + Math.sin((q / 8) * Math.PI * 2) * r, y, z + Math.cos((q / 8) * Math.PI * 2) * r]; o.casco([k, k + 1].flatMap((q) => [p(q, 1.45, 3.4), p(q, 1.95, 3.4), p(q, 1.45, 4.1), p(q, 1.95, 4.1)]), 'viga'); }
    o.adorno('brasa', x, 3.62, z, 1.8, 0.16, 1.8);
    for (let q = 0; q < 7; q++) terron(o, x + Math.sin(q * 2.4) * q * 0.17, 3.8, z + Math.cos(q * 2.4) * q * 0.17, 0.4, q * 5 + x); }
  poli(o, -14.5, 14, 1, 2.3, 1.6, 1.4, 8, 'pieza'); terron(o, -14.5, 2.7, 14, 0.9, 5); o.caja(-12.6, 1, 14.6, 0.5, 2, 0.5, 'viga').caja(-12.6, 2.9, 14.6, 0.9, 0.7, 1.6, 'viga');
  for (const [x, z, h] of [[16.6, 46, 4.4], [18.2, 44.2, 3.4], [15, 47.6, 3]]) o.casco([[x - 0.9, 1, z - 0.3], [x + 0.9, 1, z + 0.3], [x - 0.3, 1, z + 0.5], [x + 0.3, 1, z - 0.5], [x - 0.7, 1 + h * 0.55, z - 0.2], [x + 0.7, 1 + h * 0.55, z + 0.2], [x + 0.2, 1 + h, z]], 'pieza');
  o.cuchilla(0, 9, 30.4, 'z', 6.4, 1.2, 0, 0.9).viento(0, 1, 30.4, 3.4, 15, 3.4, 13);
  o.barra(-10, 19.6, 45, 3.6, Math.PI / 2).riel('filo', [[14, 10, 16], [6, 13, 18], [-4, 15.4, 20], [-12, 17, 26], [-13, 17.6, 38], [-8, 17.6, 47], [-6, 16.2, 50.6]]);
  o.puesto('suelo', [-18, 1, 24], [16, 1, 22], [0, 1, 16], [0, 1, 44], [-6, 16, 52], [6, 16, 52]).puesto('percha', [-20.8, 8.4, 34], [23, 7.8, 28.7]).puesto('aire', [0, 20, 16], [-14, 22, 40], [14, 18, 40]);
  o.disco('tiempo', [0, 24.4, 27], [0, 12, 30.4]).disco('vida', [19, 2.2, 36]).ancla([0, 30, 30], [-14, 26, 20], [12, 26, 46]);
  return o.cierra().ruta([0, 1, 2], [-6, 1, 12], [-17, 1, 24], [a[0][0] - 1.6, 1, a[0][2]], ...a, [tl[0] + 0.8, 16, tl[2] + 4], [-2, 16, 44], [-1, 16, 50], [0, 16, 54.6]);
}

// ── GOLD STANDARD: la lingotera ──
/** Qué se ve de una barra: la cara de arriba y los costados que dan afuera. */
interface Ve { arriba?: boolean; oeste?: boolean; este?: boolean; sur?: boolean; norte?: boolean }
/** Una barra de oro: oscura de flanco y más ancha abajo, para que cada una se cuente; el oro es el filo de luz a lo largo
 *  del lomo y el canto de los costados que asoman. */
const lingote = (o: Obra, x: number, y: number, z: number, sx: number, sz: number, alto: number, ve: Ve): void => {
  o.prisma(x, y, z, sx - 0.12, sz - 0.12, sx - 0.5, sz - 0.5, alto, 'viga');
  if (ve.arriba) o.adorno('ventana', x, y + alto + 0.015, z, sx > sz ? sx - 0.8 : 0.28, 0.035, sx > sz ? 0.28 : sz - 0.8);
  const hx = (sx - 0.5) / 2 + 0.025, hz = (sz - 0.5) / 2 + 0.025, h = y + alto - 0.09;
  for (const [hay, k] of [[ve.oeste, -1], [ve.este, 1]] as const) if (hay) o.adorno('ventana', x + k * hx, h, z, 0.06, 0.11, sz - 0.6);
  for (const [hay, k] of [[ve.sur, -1], [ve.norte, 1]] as const) if (hay) o.adorno('ventana', x, h, z + k * hz, sx - 0.6, 0.11, 0.06);
};
/** Pirámide escalonada de lingotes sobre su tarima: cada grada es [ancho, hondo, hiladas], y las hiladas se cruzan. Lo que tapa la de arriba no se pone. */
const pila = (o: Obra, x: number, z: number, y: number, gradas: [number, number, number][]): void => {
  const [W, D] = gradas[0];
  for (const k of [-1, 0, 1]) o.caja(x + k * (W / 2 - 0.3), y, z, 1, 0.16, D + 0.5, 'viga'); // los durmientes
  o.caja(x, y + 0.16, z, W + 0.8, 0.14, D + 0.8, 'viga');
  const hiladas = gradas.flatMap(([w, d, n]) => Array.from({ length: n }, (): P2 => [w, d]));
  hiladas.forEach(([w, d], k) => {
    const enX = k % 2 === 0, nx = Math.max(1, Math.round(w / (enX ? 3.5 : 1.75))), nz = Math.max(1, Math.round(d / (enX ? 1.75 : 3.5))), a = w / nx, b = d / nz, sobre = hiladas[k + 1];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const u = -w / 2 + a * (i + 0.5), v = -d / 2 + b * (j + 0.5);
      if (sobre && Math.abs(u) + a / 2 < sobre[0] / 2 - 0.4 && Math.abs(v) + b / 2 < sobre[1] / 2 - 0.4) continue;
      const tapada = !!sobre && sobre[0] === w && sobre[1] === d;
      lingote(o, x + u, y + 0.3 + k * 0.75, z + v, a, b, 0.75, { arriba: !tapada, oeste: i === 0, este: i === nx - 1, sur: j === 0, norte: j === nz - 1 });
    }
  });
};
/** Pesa de balanza: zócalo, cuerpo ancho, hombro y asa de herradura. `h` es lo que mide el cuerpo y `yaw` hacia dónde se abre el asa. */
const pesa = (o: Obra, x: number, z: number, y: number, h: number, yaw = 0): void => {
  poli(o, x, z, y, y + h * 0.18, h * 0.74, h * 0.74, 10, 'viga'); poli(o, x, z, y + h * 0.18, y + h * 0.92, h * 0.66, h * 0.6, 10, 'viga'); poli(o, x, z, y + h * 0.92, y + h * 1.1, h * 0.6, h * 0.44, 10, 'viga');
  const c = Math.cos(yaw), sn = Math.sin(yaw);
  for (const k of [-1, 1]) o.girada(x + k * h * 0.32 * c, y + h * 1.34, z - k * h * 0.32 * sn, h * 0.16, h * 0.5, h * 0.18, yaw, 0, 'viga');
  o.girada(x, y + h * 1.66, z, h * 0.8, h * 0.16, h * 0.2, yaw, 0, 'viga');
};
/** Un plato de la balanza: se pisa en `y`. Cuatro cadenas lo llevan al yugo, y el yugo cuelga de la punta de la cruz. */
const plato = (o: Obra, x: number, z: number, y: number, punta: number): void => {
  poli(o, x, z, y - 1.5, y - 0.45, 2.4, 4.8, 12, 'viga'); poli(o, x, z, y - 0.45, y, 4.9, 5, 12, 'piso');
  const p = (k: number, r: number, h: number): P3 => [x + Math.sin((k / 12) * Math.PI * 2) * r, h, z + Math.cos((k / 12) * Math.PI * 2) * r];
  for (let k = 0; k < 12; k++) o.casco([k + 0.5, k + 1.5].flatMap((q) => [p(q, 4.6, y), p(q, 5.15, y), p(q, 4.75, y + 0.3), p(q, 5.3, y + 0.3)]), 'viga');
  const yy = y + 6.6;
  o.girada(x, yy + 0.25, z, 0.5, 0.5, 10, Math.PI / 4, 0, 'viga').girada(x, yy + 0.27, z, 0.5, 0.5, 10, -Math.PI / 4, 0, 'viga');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) o.adorno('cadena', x + sx * 3.36, y, z + sz * 3.36, 0, 6.7, 0);
  o.caja(x, yy + 0.4, z, 0.4, punta - yy - 0.4, 0.4, 'viga'); poli(o, x, z, yy, yy + 1, 0.8, 0.45, 8, 'pieza');
};

function lingotera(): Obra {
  const o = new Obra('lingotera', 'sala'), H = 31;
  const ps: P2[] = [[-9, 0], [9, 0], [18, 7], [27, 52], [19, 62], [-19, 62], [-27, 52], [-18, 7]];
  recinto(o, ps, 0, H, [[0, 1, 6.5], [4, 13, 18.5], [6, 8, 16, 8], [5, 11.6, 18, 7]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 13, 62);
  losa(o, ps, [0, 32], 1, 1); losa(o, ps, [0, 32], H, 1, 0.52);

  // la balanza del tesorero: peana de tres gradas, fuste, cruz torcida por el peso, fiel y arco graduado
  const Z = 30;
  poli(o, 0, Z, 1, 2.2, 4.4, 4.2, 8, 'pieza'); poli(o, 0, Z, 2.2, 3.4, 3.2, 3, 8, 'pieza'); poli(o, 0, Z, 3.4, 4.6, 2.3, 1.7, 8, 'viga');
  poli(o, 0, Z, 4.5, 15.2, 1.35, 0.85, 8, 'viga'); o.prisma(0, 15, Z, 1.8, 1.8, 3, 2.4, 1.4, 'pieza');
  const cruzY = (x: number): number => 17 + x * 0.24;
  for (const s of [-1, 1]) {
    o.casco([0, s * 12.9].flatMap((x): P3[] => { const h = x ? 0.45 : 0.95, d = x ? 0.4 : 0.8; return [[x, cruzY(x) - h, Z - d], [x, cruzY(x) + h, Z - d], [x, cruzY(x) - h, Z + d], [x, cruzY(x) + h, Z + d]]; }), 'viga');
    tubo(o, s * 12.7, cruzY(s * 12.7), Z - 0.55, Z + 0.55, 0.75, 0.75, 8, 'pieza');
  }
  tubo(o, 0, 17, Z - 1.15, Z + 1.15, 1.15, 1.15, 8, 'pieza');
  tubo(o, 0, 17, Z - 1.8, Z - 1.1, 0.5, 0.5, 8, 'viga'); // el eje, que sale del buje y lleva el fiel
  o.casco([-0.35, 0.35].flatMap((d): P3[] => [[d, 17.4 + d * 0.3, Z - 1.75], [d * 0.2 - 1.5, 23.2, Z - 1.75], [d, 17.4 + d * 0.3, Z - 1.45], [d * 0.2 - 1.5, 23.2, Z - 1.45]]), 'pieza');
  o.caja(0, 15.2, Z - 0.25, 3.2, 0.8, 2.3, 'pieza'); // el collar de donde nacen las patas del arco
  { const p = (a: number, r: number, z: number): P3 => [Math.sin(a * G) * r, 17 + Math.cos(a * G) * r, z];
    o.casco([-0.14, 0.14].flatMap((d) => [p(d * 10, 7, Z - 1.3), p(d * 3, 7.7, Z - 1.3), p(d * 10, 7, Z - 0.95), p(d * 3, 7.7, Z - 0.95)]), 'pieza'); // la marca del justo medio
    for (let k = 0; k < 10; k++) o.casco([-45 + k * 9, -45 + (k + 1) * 9].flatMap((a) => [p(a, 6, Z - 1.3), p(a, 7, Z - 1.3), p(a, 6, Z - 0.95), p(a, 7, Z - 0.95)]), k % 2 ? 'viga' : 'pieza');
    for (const a of [-42, 42]) o.casco([Z - 1.3, Z - 0.95].flatMap((z): P3[] => [[Math.sign(a) * 0.5, 15.6, z], [Math.sign(a) * 1.3, 15.9, z], p(a - 1.6, 6.3, z), p(a + 1.6, 6.3, z)]), 'viga'); }
  plato(o, -12.5, Z, 5.2, cruzY(-12.5));
  plato(o, 12.5, Z, 10.4, cruzY(12.5));
  // lo que se está pesando: lingotes en el plato que bajó, una pesa sola en el que subió
  for (const [x, y, z] of [[-15, 5.2, 28.6], [-15, 5.2, 30], [-15, 5.2, 31.4], [-15, 5.95, 29.3], [-15, 5.95, 30.7], [-15, 6.7, 30]]) lingote(o, x, y, z, 2.6, 1.35, 0.75, { arriba: true, oeste: true, este: true });
  pesa(o, 14.6, Z, 10.4, 1.7);
  // el pesero, contra el muro del este: las pesas guardadas de mayor a menor, cada una en su calce
  { const b = borde(ps, 2, 0.6), u = Math.atan2(9, 45), en = (l: number, d: number): P2 => [b.x + Math.sin(u) * l - b.n[0] * d, b.z + Math.cos(u) * l - b.n[1] * d];
    const tabla = (l: number, d: number, y: number, ancho: number, alto: number, largo: number): void => { const [x, z] = en(l, d); o.girada(x, y + alto / 2, z, ancho, alto, largo, u, 0, 'viga'); };
    tabla(0, 2.35, 1, 2.6, 0.6, 8.4);
    for (const d of [1.17, 3.53]) tabla(0, d, 1.6, 0.24, 0.26, 8.4);
    for (const l of [-4.08, -0.9, 1.75, 4.08]) tabla(l, 2.35, 1.6, 2.12, 0.26, 0.24);
    for (const [l, h] of [[-2.5, 1.9], [0.45, 1.45], [2.9, 1.05]]) { const [x, z] = en(l, 2.35); pesa(o, x, z, 1.6, h, u + Math.PI / 2); }
  }
  // el carro de moldes vacíos: cuatro cavidades huecas, camino de la prensa a la pila
  { const x = 13, z = 37.5;
    o.caja(x, 1.62, z, 4.4, 0.24, 2.2, 'pieza');
    for (const d of [-0.98, 0.98]) o.caja(x, 1.86, z + d, 4.4, 0.44, 0.24, 'viga');
    for (let i = 0; i <= 4; i++) o.caja(x - 2.08 + i * 1.04, 1.86, z, 0.24, 0.4, 1.72, 'viga');
    for (const sx of [-1.5, 1.5]) { tubo(o, x + sx, 1.55, z - 1.45, z - 1.12, 0.55, 0.55, 10, 'viga'); tubo(o, x + sx, 1.55, z + 1.12, z + 1.45, 0.55, 0.55, 10, 'viga'); o.caja(x + sx, 1.43, z, 0.26, 0.24, 2.4, 'viga'); }
    for (const d of [-0.8, 0.8]) o.caja(x - 3, 1.7, z + d, 1.8, 0.2, 0.2, 'viga'); o.caja(x - 3.85, 1.7, z, 0.2, 0.2, 1.8, 'viga');
  }

  // las pirámides de lingotes: tres tamaños
  pila(o, -11, 19.5, 1, [[12, 9, 1], [9.6, 6.6, 1], [7.2, 4.2, 1], [4.8, 1.8, 1]]);
  pila(o, -15, 42, 1, [[12.8, 11, 2], [10.2, 8.4, 2], [7.6, 5.8, 2], [5, 3.2, 2]]);
  pila(o, 12.5, 18.5, 1, [[9, 9, 1], [6.6, 6.6, 1], [4.2, 4.2, 1], [1.5, 3, 1]]);

  // la galería del oeste, por donde se sube; la del este, más larga, para bajar a tirarle al plato alto
  galeria(o, ps, 6, 0, 0.26, 11, 8.2, 4, 2);
  galeria(o, ps, 5, 0, 1, 13, 11, 4, 2);
  galeria(o, ps, 2, 0.2, 0.54, 5.2, 9.6, 4, 2);
  galeria(o, ps, 2, 0.54, 0.76, 9.6, 9.6, 4, 2);
  galeria(o, ps, 2, 0.76, 1, 9.6, 11.4, 4, 1);
  galeria(o, ps, 3, 0, 1, 11.4, 13, 4, 1);
  // el andén de la puerta, sobre dos pilares
  cuna(o, [[-19.4, 13, 53], [19.4, 13, 53], [-18.8, 13, 61.4], [18.8, 13, 61.4]], 1, 'piso');
  for (const s of [-1, 1]) { o.prisma(s * 7.6, 1, 54.4, 2.2, 2.2, 1.6, 1.6, 9.6, 'pieza').prisma(s * 7.6, 10.5, 54.4, 1.6, 1.6, 3.4, 2.6, 1.6, 'pieza'); o.prisma(s * 16.6, 1, 54.4, 2.2, 2.2, 1.6, 1.6, 9.6, 'pieza').prisma(s * 16.6, 10.5, 54.4, 1.6, 1.6, 3.4, 2.6, 1.6, 'pieza'); }

  // la colada: el crisol volcado en sus muñones, la canaleta y la lingotera con sus cinco moldes llenos
  { // hueco de verdad: doce duelas, el fondo, el labio y el oro quieto adentro (el líquido queda a nivel aunque el vaso esté volcado)
    const en = (y: number, z: number, r: number, k: number): P3 => { const a = (k / 12) * Math.PI * 2, u = Math.cos(a) * r; return [Math.sin(a) * r, y + u * 0.55, z + u * 0.83]; };
    const anillo = (a: [number, number, number], b: [number, number, number], g: number, mat: Mat): void => { for (let k = 0; k < 12; k++) o.casco([k, k + 1].flatMap((q) => [en(a[0], a[1], a[2], q), en(a[0], a[1], a[2] - g, q), en(b[0], b[1], b[2], q), en(b[0], b[1], b[2] - g, q)]), mat); };
    o.casco(Array.from({ length: 12 }, (_, k) => [en(3.6, 58.6, 1.7, k), en(4.1, 58.05, 2.05, k)]).flat(), 'viga');
    anillo([4.1, 58.05, 2.05], [6.2, 55.8, 2.55], 0.45, 'viga');
    anillo([6.1, 55.9, 2.78], [6.45, 55.5, 2.82], 0.75, 'pieza');
    o.adorno('brasa', 0, 4.95, 56.2, 2.5, 0.12, 2.4, 0, 'horno').adorno('brasa', 0, 4.92, 54.7, 1.1, 0.12, 0.9);
    for (const s of [-1, 1]) { o.prisma(s * 3.7, 1, 57, 2, 3.4, 1.3, 1.6, 4.4, 'pieza'); o.caja(s * 3, 4.7, 57, 2, 0.6, 0.6, 'viga'); }
    o.casco([-0.6, 0.6].flatMap((x): P3[] => [[x, 4.9, 54.4], [x, 5.3, 55], [x, 4.3, 54], [x, 4.6, 55]]), 'pieza'); }
  o.casco([-0.9, 0.9].flatMap((x): P3[] => [[x, 3.4, 54.4], [x, 3, 54.4], [x, 2.3, 48.7], [x, 1.9, 48.7]]), 'viga');
  for (const s of [-1, 1]) o.casco([s * 0.6, s * 0.9].flatMap((x): P3[] => [[x, 3.85, 54.4], [x, 3.3, 54.4], [x, 2.7, 48.7], [x, 2.2, 48.7]]), 'pieza');
  o.caja(0, 1, 52, 1.2, 1.6, 0.8, 'pieza');
  for (let k = 0; k < 14; k++) { const f = (k + 0.5) / 14; o.adorno('brasa', 0, 3.46 - f * 1.1, 54.4 - f * 5.7, 0.7, 0.12, 0.44); }
  for (let k = 0; k < 6; k++) o.adorno('brasa', 0, 4.8 - k * 0.25, 54.45 - k * 0.02, 0.35, 0.28, 0.25);
  o.caja(0, 1, 46.9, 12, 0.7, 3.8, 'pieza');
  for (const z of [45.25, 48.55]) o.caja(0, 1.7, z, 12, 0.5, 0.5, 'viga');
  for (let i = 0; i <= 5; i++) o.caja(-5.75 + i * 2.3, 1.7, 46.9, 0.5, 0.48, 2.8, 'viga');
  for (let i = 0; i < 5; i++) o.adorno('brasa', -4.6 + i * 2.3, 1.82, 46.9, 1.7, 0.16, 2.7, 0, 'horno');

  // el cuño: la prensa que le marca la corona a cada barra
  o.prisma(15, 1, 46, 4.6, 4.6, 3.8, 3.8, 1.2, 'pieza'); lingote(o, 15, 2.2, 46, 2.8, 1.5, 0.6, { arriba: true, sur: true, oeste: true, este: true });
  for (const s of [-1, 1]) o.prisma(15 + s * 2.9, 1, 46, 1.4, 2.4, 1, 2.2, 9, 'viga');
  for (const d of [-0.8, 0.8]) o.caja(15, 9.9, 46 + d, 7.6, 1.2, 0.5, 'viga'); // dos largueros: por el medio pasa el mástil
  o.prensa(15, 2.85, 46, 3, 2.4, 4, 3.4, 0, 1.8);
  // la guía del mástil: un brazo desde el muro del este, con su collar y su jabalcón
  for (const x of [14.3, 15.7]) o.caja(x, 20, 46, 0.24, 0.6, 1.4, 'viga');
  for (const z of [45.4, 46.6]) o.caja(15, 20, z, 1.16, 0.6, 0.2, 'viga');
  o.caja(20.6, 20, 46, 9.6, 0.6, 0.7, 'viga');
  o.casco([45.75, 46.25].flatMap((z): P3[] => [[25.4, 15.6, z], [25.4, 16.6, z], [19, 20.05, z], [20.2, 20.05, z]]), 'viga');

  // la carretilla a medio cargar
  { const x = 5.4, z = 12.5;
    o.caja(x, 1.75, z, 2.4, 0.25, 3.6, 'viga');
    for (const s of [-1, 1]) {
      for (let q = 0; q < 10; q++) { const p = (k: number, rr: number, d: number): P3 => [x + s * d, 1.8 + Math.cos((k / 10) * Math.PI * 2) * rr, z + 0.5 + Math.sin((k / 10) * Math.PI * 2) * rr]; o.casco([q, q + 1].flatMap((k) => [p(k, 0.62, 1.2), p(k, 0.85, 1.2), p(k, 0.62, 1.5), p(k, 0.85, 1.5)]), 'viga'); }
      o.caja(x + s * 1.33, 1.71, z + 0.5, 0.16, 0.18, 1.3, 'pieza').caja(x + s * 1.33, 1.15, z + 0.5, 0.14, 1.3, 0.18, 'pieza'); o.caja(x + s * 0.9, 1.8, z - 2.7, 0.22, 0.22, 2, 'viga'); }
    o.caja(x, 1, z - 1.3, 2, 0.8, 0.3, 'viga');
    for (const [dx, y, dz] of [[-0.55, 2, 0.2], [0.55, 2, 0.2], [0, 2.6, 0.2]]) lingote(o, x + dx, y, z + dz, 1.1, 2.6, 0.6, { arriba: true, sur: true }); }
  // los cucharones de colada colgados de su barral, en la pared del oeste
  { const q = (f: number, d: number, y: number): P3 => { const b = borde(ps, 6, f); return [b.x - b.n[0] * d, y, b.z - b.n[1] * d]; };
    o.casco([0.7, 0.93].flatMap((f) => [q(f, 0.4, 7), q(f, 1, 7), q(f, 0.4, 7.4), q(f, 1, 7.4)]), 'viga');
    for (const [f, l] of [[0.74, 3.6], [0.81, 4.4], [0.88, 3]]) { o.casco([f - 0.003, f + 0.003].flatMap((g) => [q(g, 0.85, 7.1), q(g, 1.15, 7.1), q(g, 0.85, 7 - l), q(g, 1.15, 7 - l)]), 'pieza'); const [x, , z] = q(f, 1.1, 0); poli(o, x, z, 6.2 - l, 7.05 - l, 0.45, 0.85, 8, 'viga'); } }

  o.viento(10.6, 1, 50.4, 3.4, 16, 3.4, 14).barra(-12, 10.4, 50.2, 3.6);
  o.riel('cadena', [[20.6, 12.2, 36], [17.6, 14.2, 42], [12.4, 15.3, 47], [9, 16.5, 53], [4.4, 15.6, 55.8]]);
  o.caja(20.6, 9.6, 36, 0.4, 2.55, 0.4, 'viga').caja(4.4, 13, 55.8, 0.4, 2.55, 0.4, 'viga'); // los dos postes que lo tienen
  // por fuera, al oeste: de la ventana a la de la galería por tres cornisas y la del alféizar; abajo, el tambor ataja
  rodeo(o, ps, 7, 12, [[6, 0.5, 8, 4.4], [6, 0.3, 10, 4.4], [6, 0.1, 12, 4.4], [5, 0.72, 11.8, 4.4]], [[-17, 5.2, 30], [-22, 8, 29.6]], [[-22.6, 12, 55.6]]);
  rebote(o, ps, 6, 0.21, 4, 'carta');
  o.puesto('suelo', [0, 1, 9], [18, 1, 38], [-6, 1, 51], [5, 1, 23], [10, 13, 57], [-10, 13, 57]).puesto('percha', [-10.5, 5.2, 32], [10.5, 10.4, 28], [-15, 7.3, 42]).puesto('aire', [0, 14, 17], [-12, 20, 44], [10, 19, 45]);
  o.disco('tiempo', [11, 11.8, 32], [10.6, 14, 50.4]).disco('vida', [-13, 2.2, 56]).ancla([0, 27, 30], [-14, 23, 46], [14, 24, 14]);
  return o.cierra().ruta([0, 1, 2], [-6, 1, 12], [-9.6, 2.05, 15.6], [-10.4, 2.8, 16.8], [-11, 3.55, 18], [-11.4, 4.3, 19.4], [-11.8, 5.2, 27], [-13, 5.2, 33], [-13.6, 5.8, 39.6], [-14.6, 7.3, 42], [-22.6, 8.65, 42.6], [-24.2, 11, 51], [-21.2, 12, 55.8], [-15, 13, 58], [-2, 13, 58], [0, 13, 60.8]);
}

export const SALAS: Ficha[] = [
  { id: 'fuelle', regiones: ['fragua'], hacer: fuelle },
  { id: 'carbonera', regiones: ['fragua'], hacer: carbonera },
  { id: 'herrador', regiones: ['fragua'], hacer: herrador },
  { id: 'pedernal', regiones: ['fragua', 'filo'], hacer: pedernal },
  { id: 'lingotera', regiones: ['fragua'], hacer: lingotera },
];
export const NOMBRES: Record<string, string> = { fuelle: 'BELLOWS', carbonera: 'COAL COMFORT', herrador: 'HORSEPLAY', pedernal: 'SPARK PLUG', lingotera: 'GOLD STANDARD' };
