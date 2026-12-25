// Lote 06: el faro, el arrecife, el puerto, el reloj de agua y la campana de buzo.
import { Obra } from '../obra.ts';
import type { Mat } from '../colision.ts';
import type { Ficha } from '../tramos.ts';
import { losa, recinto } from '../formas.ts';
import { v3 } from '../vec.ts';

type P2 = [number, number]; type P3 = [number, number, number];
const G = Math.PI / 180;

// ── Ayudas de tallado ──
/** Tronco de pirámide regular de n lados: radio r0 abajo (y0) y r1 arriba (y1). */
function cono(o: Obra, x: number, z: number, y0: number, y1: number, r0: number, r1: number, n: number, mat: Mat = 'pieza', giro = 0): void {
  const v: P3[] = []; for (let k = 0; k < n; k++) { const a = giro + ((k + 0.5) / n) * Math.PI * 2; v.push([x + Math.sin(a) * r0, y0, z + Math.cos(a) * r0], [x + Math.sin(a) * r1, y1, z + Math.cos(a) * r1]); } o.casco(v, mat);
}
/** Gajo de anillo entre dos ángulos (0 = +Z): radios de adentro y de afuera abajo, y después arriba. Con varios se arma algo hueco. */
function duela(o: Obra, x: number, z: number, a0: number, a1: number, y0: number, y1: number, i0: number, e0: number, i1: number, e1: number, mat: Mat = 'pieza'): void {
  const v: P3[] = []; for (const a of [a0, a1]) { const s = Math.sin(a), c = Math.cos(a); v.push([x + s * i0, y0, z + c * i0], [x + s * e0, y0, z + c * e0], [x + s * i1, y1, z + c * i1], [x + s * e1, y1, z + c * e1]); } o.casco(v, mat);
}
/** Anillo hueco de n duelas. `salta` deja huecos. */
function aro(o: Obra, x: number, z: number, y0: number, y1: number, i0: number, e0: number, i1: number, e1: number, n: number, mat: Mat = 'pieza', giro = 0, salta: number[] = []): void {
  for (let k = 0; k < n; k++) if (!salta.includes(k)) duela(o, x, z, giro + (k / n) * Math.PI * 2, giro + ((k + 1) / n) * Math.PI * 2, y0, y1, i0, e0, i1, e1, mat);
}
/** Viga de a hasta b: `an` de ancho y `al` de canto. */
function viga(o: Obra, a: P3, b: P3, an: number, al = an, mat: Mat = 'viga'): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = Math.hypot(dx, dz);
  o.girada((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, an, al, Math.hypot(h, dy), Math.atan2(dx, dz), Math.atan2(dy, h), mat);
}
/** Un tonel de duelas con sus dos cinchos. */
function tonel(o: Obra, x: number, y: number, z: number, r = 0.8, h = 1.8): void {
  cono(o, x, z, y, y + h / 2, r * 0.8, r, 10, 'viga'); cono(o, x, z, y + h / 2, y + h, r, r * 0.8, 10, 'viga');
  for (const k of [0.2, 0.74]) cono(o, x, z, y + h * k, y + h * k + 0.14, r * 1.03, r * 1.03, 10, 'pieza');
}

// ── El faro ──
/** Por dentro de un faro: tres anillos de doce lados que se cierran hacia arriba, la escalera de caracol pegada al muro, el contrapeso en el hueco y la linterna arriba. */
function faro(): Obra {
  const o = new Obra('faro', 'pozo'), C = 18, T = Math.tan(15 * G), K = Math.cos(15 * G), H = 42;
  o.volumen(-18, 0, 0, 18, H, 36); o.d.entradas[0].p = v3(0, 1, 0);
  o.d.planta = Array.from({ length: 12 }, (_, k) => { const a = (k * 30 - 15) * G; return v3(-Math.sin(a) * (18 / K), 0, C - Math.cos(a) * (18 / K)); });
  /** Punto a `u` grados (0 la entrada) y `r` metros del eje. */
  const P = (u: number, r: number, y = 0): P3 => [-Math.sin(u * G) * r, y, C - Math.cos(u * G) * r];
  /** Hasta dónde llega el muro de apotema `ap` mirando hacia `u`. */
  const muro = (u: number, ap: number): number => ap / Math.cos(((((u + 15) % 30) + 30) % 30 - 15) * G);
  /** Un paño del lado k: apotema de afuera `a`, con un hueco centrado de ancho w entre v0 y v1. */
  const pano = (k: number, a: number, y0: number, y1: number, hueco?: [number, number, number]): void => {
    const u = k * 30 * G, en = (s: number, ap: number, y: number): P3 => [-Math.sin(u) * ap + Math.cos(u) * s, y, C - Math.cos(u) * ap - Math.sin(u) * s];
    const trozo = (s0i: number, s1i: number, s0e: number, s1e: number, v0: number, v1: number): void => { if (v1 - v0 > 0.05) o.casco([v0, v1].flatMap((y) => [en(s0i, a - 1, y), en(s1i, a - 1, y), en(s0e, a, y), en(s1e, a, y)]), 'muro'); };
    const hi = (a - 1) * T, he = a * T; if (!hueco) { trozo(-hi, hi, -he, he, y0, y1); return; }
    const [w, v0, v1] = hueco, m = w / 2; trozo(-hi, -m, -he, -m, y0, y1); trozo(m, hi, m, he, y0, y1); trozo(-m, m, -m, m, y0, v0); trozo(-m, m, -m, m, v1, y1);
  };
  for (let k = 0; k < 12; k++) {
    pano(k, 18, 0, 15, k === 0 ? [6, 1, 6.5] : k % 3 === 0 ? [1.6, 8, 12.5] : undefined);
    pano(k, 15.5, 16, 28, k % 3 === 0 ? [1.6, 20.5, 25] : undefined);
    pano(k, 13.5, 29, 41, k === 6 ? [6, 29, 34.5] : k % 3 === 0 ? [2.2, 35.5, 38.8] : undefined);
  }
  // una pilastra en cada arista de cada anillo: le dan las nervaduras y tapan la junta de los paños
  for (let k = 0; k < 12; k++) for (const [a, y0, y1] of [[18, 0, 15], [15.5, 16, 28], [13.5, 29, 41]] as const) { const u = k * 30 + 15, i = (a - 1) / K - 0.3, e = a / K - 0.15; o.casco([y0, y1].flatMap((y): P3[] => [P(u - 2, i, y), P(u + 2, i, y), P(u - 2, e, y), P(u + 2, e, y)]), 'pieza'); }
  // las saeteras, con su vidrio al sol (solo en los cuatro rumbos) y el marco de piedra
  for (const [a, y0, y1, w, lados] of [[18, 8, 12.5, 1.6, [3, 6, 9]], [15.5, 20.5, 25, 1.6, [0, 3, 6, 9]], [13.5, 35.5, 38.8, 2.2, [0, 3, 9]]] as const) for (const k of lados) {
    const u = k * 30, [x, , z] = P(u, a - 0.3), deX = k % 6 === 0;
    o.adorno('ventana', x, (y0 + y1) / 2, z, deX ? w : 0.2, y1 - y0, deX ? 0.2 : w);
    const s = -u * G, [bx, , bz] = P(u, a - 0.07); o.girada(bx, (y0 + y1) / 2, bz, w + 0.3, y1 - y0 + 0.2, 0.14, s, 0, 'viga'); for (const y of [y0 - 0.3, y1 + 0.3]) { const [i, , j] = P(u, a - 1.1); o.girada(i, y, j, w + 1, 0.5, 0.5, s, 0, 'pieza'); }
    const [i, , j] = P(u, a - 0.9); o.girada(i, (y0 + y1) / 2, j, 0.22, y1 - y0, 0.22, s, 0, 'viga').girada(i, y0 + (y1 - y0) * 0.6, j, w, 0.22, 0.2, s, 0, 'viga');
  }
  cono(o, 0, C, 0, 1, 17 / K, 17 / K, 12, 'piso', 15 * G);
  // los escalones de anillo (una cornisa de piedra con sus canecillos) y el techo, que sale hacia afuera como la galería de todo faro
  const corona = (y: number, dentro: number, fuera: number): void => { for (let k = 0; k < 12; k++) { const u = k * 30; o.casco([y - 1, y].flatMap((h): P3[] => [P(u - 15, dentro / K, h), P(u + 15, dentro / K, h), P(u - 15, fuera / K, h), P(u + 15, fuera / K, h)]), 'pieza'); } };
  corona(16, 14.5, 18); corona(29, 12.5, 15.5);
  for (let k = 0; k < 12; k++) { const u = k * 30 + 15; for (const [y, a, s] of [[15, 17, 1.6], [28, 14.5, 1.3]]) { const r = a / K; o.casco([-2.2, 2.2].flatMap((d): P3[] => [P(u + d, r + 0.25, y), P(u + d, r - s, y), P(u + d, r + 0.25, y - 2.2)]), 'pieza'); } }
  for (let k = 0; k < 12; k++) { const u = k * 30; o.casco([41, 42].flatMap((h): P3[] => [P(u - 15, 0.5, h), P(u + 15, 0.5, h), P(u - 15, 18 / K, h), P(u + 15, 18 / K, h)]), 'muro'); }

  // ── la escalera de caracol ──
  const ruta: P3[] = [[0, 1, 2]];
  /** Peldaños macizos que suben de u0 a u1; `ap` es el muro donde se empotran y `r0` el borde que da al hueco. */
  const tiro = (u0: number, u1: number, y0: number, y1: number, ap: number, r0: number, maciza = false): void => {
    const n = Math.round((y1 - y0) / 0.4); for (let i = 0; i < n; i++) { const a = u0 + ((u1 - u0) * i) / n, b = u0 + ((u1 - u0) * (i + 1)) / n, y = y0 + ((y1 - y0) * (i + 1)) / n, v: P3[] = []; for (const u of [a, b]) v.push(P(u, r0, y), P(u, muro(u, ap), y), P(u, r0, maciza ? 1 : y - 0.75), P(u, muro(u, ap), maciza ? 1 : y - 1.7)); o.casco(v, 'piso'); }
    const m = Math.ceil((u1 - u0) / 18); for (let i = 1; i <= m; i++) ruta.push(P(u0 + ((u1 - u0) * i) / m, r0 + 1.9, y0 + ((y1 - y0) * i) / m));
  };
  /** Descanso o repisa: losa en el aire del muro, con su panza de ménsula. */
  const descanso = (u0: number, u1: number, y: number, ap: number, r0: number, apoyo = ap): void => {
    const n = Math.max(1, Math.round((u1 - u0) / 16)); for (let i = 0; i < n; i++) { const v: P3[] = []; for (const u of [u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n]) v.push(P(u, r0, y), P(u, muro(u, ap), y), P(u, r0, y - 0.7), P(u, muro(u, apoyo), y - 2.4), P(u, muro(u, apoyo), y - 1.1)); o.casco(v, 'piso'); }
    // un farol de poste en la punta de llegada, del lado del hueco
    { const [x, , z] = P(u0 + 1.2, r0 + 0.3); o.prisma(x, y, z, 0.3, 0.3, 0.3, 0.3, 1.15, 'viga').prisma(x, y + 1.15, z, 0.5, 0.5, 0.15, 0.15, 0.3, 'pieza'); }
  };
  tiro(45, 105, 1, 4.2, 17, 13.2, true); descanso(105, 130, 4.2, 17, 13.2); ruta.push(P(118, 15, 4.2));
  tiro(130, 185, 4.2, 7.4, 17, 13.2); descanso(185, 205, 7.4, 17, 13.2); ruta.push(P(195, 15, 7.4));
  tiro(205, 260, 7.4, 10.6, 17, 13.2); descanso(260, 284, 10.6, 17, 13.2); ruta.push(P(274, 15, 10.6));
  descanso(298, 316, 13.2, 17, 11.4); ruta.push(P(306, 13.6, 13.2));
  descanso(332, 362, 16, 14.5, 10.6, 17); ruta.push(P(343, 12.8, 16), P(360, 12.6, 16));
  tiro(362, 412, 16, 19.6, 14.5, 10.6); descanso(412, 430, 19.6, 14.5, 10.6); ruta.push(P(421, 12.6, 19.6));
  tiro(430, 480, 19.6, 23.2, 14.5, 10.6); descanso(480, 496, 23.2, 14.5, 10.6); ruta.push(P(490, 12.4, 23.2));
  descanso(506, 519, 26.2, 14.5, 9.8); ruta.push(P(513, 11.6, 26.2));
  // la galería de arriba, delante de la puerta, sigue un buen trecho alrededor de la linterna
  descanso(528, 560, 29, 12.5, 8.8, 14.5); descanso(560, 640, 29, 12.5, 8.8, 14.5); ruta.push(P(533, 10.6, 29));
  // la puerta de la galería da a un corredor corto de piedra
  o.caja(0, 28, 34.75, 7.4, 1, 2.5, 'piso'); for (const s of [-1, 1]) o.caja(s * 3.35, 29, 33.6, 0.7, 5.5, 4.8, 'pieza'); o.caja(0, 34.5, 33.6, 7.4, 0.8, 4.8, 'pieza'); o.salida(0, 29, 36);
  o.caja(0, 39.6, 35.8, 8, 1.4, 0.4, 'invisible'); for (const s of [-1, 1]) o.caja(s * 3.6, 39.6, 33.5, 0.4, 1.4, 5, 'invisible');
  ruta.push([0, 29, C + 11], [0, 29, C + 14], [0, 29, 35.2]);

  // ── el contrapeso, colgado en el hueco, y el brocal donde baja ──
  cono(o, 0, C, 9, 9.8, 1.5, 2.7, 8, 'viga'); cono(o, 0, C, 9.8, 13.2, 2.7, 2.7, 8, 'viga'); cono(o, 0, C, 13.2, 14, 2.7, 1.5, 8, 'viga'); for (const y of [10.2, 12.4]) cono(o, 0, C, y, y + 0.45, 2.9, 2.9, 8, 'pieza'); cono(o, 0, C, 8.3, 9, 0.5, 1.5, 8, 'pieza');
  for (const s of [-1, 1]) viga(o, [s * 1.1, 13.8, C], [s * 0.25, 15.4, C], 0.35); o.caja(0, 15.2, C, 0.9, 0.5, 0.4, 'viga');
  o.adorno('cadena', 0, 15.6, C, 0, 16, 0);
  aro(o, 0, C, 1, 1.7, 3.4, 4.3, 3.4, 4.1, 12, 'pieza', 15 * G); cono(o, 0, C, 1, 1.06, 3.4, 3.4, 12, 'viga', 15 * G);
  // ── el torno bajo la plataforma y la linterna encima ──
  for (const u of [45, 135, 225, 315]) viga(o, P(u, 3.6, 33), P(u, muro(u, 12.5) + 0.2, 33), 0.9, 0.9);
  cono(o, 0, C, 32.6, 33.9, 3.6, 4.8, 12, 'pieza', 15 * G);
  { const v: P3[] = []; for (const s of [-1.7, 1.7]) for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; v.push([s, 31.5 + Math.sin(a) * 0.85, C + Math.cos(a) * 0.85]); } o.casco(v, 'viga'); for (const s of [-1, 1]) { o.caja(s * 2, 30.9, C, 0.5, 1.9, 1.2, 'pieza'); } }
  cono(o, 0, C, 33.9, 34.7, 3.5, 3.2, 8, 'viga');
  o.adorno('ventana', 0, 36.9, C, 2.6, 3.6, 2.6).adorno('ventana', 0, 36.9, C, 3.4, 1.6, 1.8).adorno('ventana', 0, 36.9, C, 1.8, 1.6, 3.4);
  for (let k = 0; k < 8; k++) { const u = k * 45 + 22.5; viga(o, P(u, 2.9, 34.6), P(u, 3.1, 36.9), 0.22); viga(o, P(u, 3.1, 36.9), P(u, 2.6, 39.2), 0.22); }
  for (const [y, r] of [[35.6, 3.05], [38.2, 2.9]]) aro(o, 0, C, y, y + 0.2, r - 0.2, r + 0.05, r - 0.2, r + 0.05, 8, 'viga');
  for (const y of [36.2, 37.5]) aro(o, 0, C, y, y + 0.22, 1, 2.35, 1, 2.35, 8, 'pieza'); // los prismas de la lente, ensartados en su eje
  cono(o, 0, C, 34.7, 39.1, 1.1, 1.1, 8, 'viga');
  cono(o, 0, C, 39.1, 39.5, 3.4, 3.4, 8, 'viga'); cono(o, 0, C, 39.5, 40.6, 3.1, 0.6, 8, 'pieza'); cono(o, 0, C, 40.6, 41, 0.6, 0.6, 8, 'viga');

  // ── lo del farero: el aceite de la lámpara y la mesa de las mechas ──
  for (const [u, r] of [[288, 15.4], [296, 15.9], [303, 14.9]]) { const [x, , z] = P(u, r); tonel(o, x, 1, z, 0.95, 2.1); }
  { const [x, , z] = P(330, 15); o.girada(x, 2.05, z, 3.6, 0.3, 1.4, -30 * G, 0, 'viga'); for (const s of [-1.5, 1.5]) o.girada(x + Math.cos(30 * G) * s, 1.45, z + Math.sin(30 * G) * s, 0.3, 0.9, 1.1, -30 * G, 0, 'viga'); cono(o, x, z, 2.2, 2.5, 0.4, 0.55, 8, 'pieza'); cono(o, x, z, 2.5, 3, 0.55, 0.15, 8, 'pieza'); }

  // por fuera de los anillos altos no se ve nada: que tampoco se pueda salir de la mirada del faro
  aro(o, 0, C, 39.6, 41, 17 / K, 18 / K, 17 / K, 18 / K, 12, 'invisible', 15 * G);
  o.viento(...((): [number, number, number] => { const [x, , z] = P(330, 8); return [x, 1, z]; })(), 4, 17, 4, 15);
  o.riel('cadena', [P(196, 11.8, 7.9), P(215, 8.4, 9.4), P(250, 7.2, 12.4), P(290, 7.6, 14.6), P(330, 9.8, 16.6)]);
  o.barra(...P(610, 6.6, 31.9), 3.6, 30 * G);
  o.puesto('suelo', P(20, 8, 1), P(250, 8, 1), P(150, 9, 1), P(118, 15, 4.2), P(195, 15, 7.4), P(421, 12.6, 19.6), P(600, 10.6, 29)).puesto('percha', P(274, 15, 10.6), P(350, 12.6, 16), P(490, 12.4, 23.2)).puesto('aire', P(60, 6, 9), P(240, 7, 21), P(120, 7, 31));
  o.disco('tiempo', [0, 17.6, C]).disco('vida', P(352, 12, 2.2)).ancla(P(90, 7, 27), P(270, 6, 37), P(20, 7, 20));
  return o.ruta(...ruta);
}

// ── El arrecife ──
/** Un dedo de coral: dos tramos que se tuercen y una punta redondeada. */
function dedo(o: Obra, x: number, y: number, z: number, alto: number, a: number, abre: number, g: number): void {
  const m: P3 = [x + Math.sin(a) * abre * 0.7, y + alto * 0.55, z + Math.cos(a) * abre * 0.7], f: P3 = [x + Math.sin(a) * abre, y + alto, z + Math.cos(a) * abre];
  viga(o, [x, y, z], m, g, g, 'viga');
  o.casco(([[m, 0.55], [f, 0.3]] as const).flatMap(([p, k]): P3[] => [0, 1, 2, 3, 4, 5].map((i): P3 => [p[0] + Math.sin((i * Math.PI) / 3) * g * k, p[1], p[2] + Math.cos((i * Math.PI) / 3) * g * k])), 'viga');
}
/** Coral de láminas: un pie de piedra del que salen platos festoneados, escalonados en espiral. */
function mata(o: Obra, x: number, z: number, alto: number, giro: number): void {
  cono(o, x, z, 1, 1 + alto * 0.14, alto * 0.3, alto * 0.18, 7, 'pieza', giro); cono(o, x, z, 1 + alto * 0.1, 1 + alto * 0.84, alto * 0.22, alto * 0.11, 7, 'viga', giro);
  for (let k = 0; k < 6; k++) {
    const a = giro + k * 2.4, y = 1 + alto * (0.26 + k * 0.118), r = alto * (0.42 - k * 0.033), cx = x + Math.sin(a) * r * 0.62, cz = z + Math.cos(a) * r * 0.62, v: P3[] = [[x, y - alto * 0.17, z]];
    for (let i = 0; i < 9; i++) { const b = (i / 9) * Math.PI * 2, q = r * (i % 2 ? 0.8 : 1.08), px = cx + Math.sin(b) * q, pz = cz + Math.cos(b) * q, sube = ((px - x) * Math.sin(a) + (pz - z) * Math.cos(a)) * 0.2; v.push([px, y + sube, pz], [px, y + sube - 0.3, pz]); }
    o.casco(v, k % 2 ? 'piso' : 'viga');
  }
}
/** Coral abanico: una red de ramas planas en un mismo plano, mirando hacia `cara`. */
function abanico(o: Obra, x: number, z: number, alto: number, cara: number): void {
  const lx = Math.cos(cara), lz = -Math.sin(cara), en = (s: number, y: number): P3 => [x + lx * s * alto, 1 + y * alto, z + lz * s * alto];
  cono(o, x, z, 1, 1 + alto * 0.12, alto * 0.14, alto * 0.08, 7, 'pieza');
  const puntas: [number, number][] = [[-0.62, 0.46], [-0.5, 0.76], [-0.24, 0.95], [0.06, 1], [0.34, 0.9], [0.56, 0.68], [0.64, 0.4]];
  for (const [s, y] of puntas) { viga(o, en(0, 0.1), en(s * 0.55, y * 0.55), alto * 0.05, alto * 0.07, 'viga'); viga(o, en(s * 0.55, y * 0.55), en(s, y), alto * 0.035, alto * 0.05, 'viga'); }
  for (let i = 0; i + 1 < puntas.length; i++) for (const k of [0.74]) viga(o, en(puntas[i][0] * k, puntas[i][1] * k), en(puntas[i + 1][0] * k, puntas[i + 1][1] * k), alto * 0.025, alto * 0.035, 'viga');
}
/** Coral de mesa: pie torcido, láminas a los costados y una tapa ancha y festoneada donde se pisa (a la altura y). */
function mesa(o: Obra, x: number, z: number, y: number, r: number, giro: number): void {
  const n = 9, lado = (k: number): number => r * (k % 2 ? 0.82 : 1.1), dx = Math.sin(giro) * 0.8, dz = Math.cos(giro) * 0.8, h = y - 1;
  const tronco = (ya: number, yb: number, xa: number, za: number, xb: number, zb: number, ra: number, rb: number): void => { const v: P3[] = []; for (let k = 0; k < 7; k++) { const a = giro + (k / 7) * Math.PI * 2; v.push([xa + Math.sin(a) * ra, ya, za + Math.cos(a) * ra], [xb + Math.sin(a) * rb, yb, zb + Math.cos(a) * rb]); } o.casco(v, 'viga'); };
  tronco(1, 1 + h * 0.45, x, z, x + dx, z + dz, 1.45, 0.7); tronco(1 + h * 0.45, y - 1.1, x + dx, z + dz, x, z, 0.7, 0.85);
  cono(o, x, z, y - 1.25, y - 0.55, 0.8, r * 0.86, n, 'viga', giro);
  const borde: P3[] = []; for (let k = 0; k < n; k++) { const a = giro + (k / n) * Math.PI * 2; borde.push([x + Math.sin(a) * lado(k), y, z + Math.cos(a) * lado(k)], [x + Math.sin(a) * lado(k) * 0.9, y - 0.6, z + Math.cos(a) * lado(k) * 0.9]); }
  for (let k = 0; k < n; k++) o.casco([borde[k * 2], borde[k * 2 + 1], borde[((k + 1) % n) * 2], borde[((k + 1) % n) * 2 + 1], [x, y, z], [x, y - 0.6, z]], 'piso');
  // una lámina más chica que sale del pie
  if (h > 4) cono(o, x + dx * 2.2, z + dz * 2.2, 1 + h * 0.45 - 0.5, 1 + h * 0.45, 0.4, 1.5, 7, 'viga', giro);
}
/** Un charco redondo con su brocal de piedra. */
function charco(o: Obra, x: number, z: number): void {
  aro(o, x, z, 1, 1.5, 3.5, 5.3, 3.7, 4.9, 11, 'muro'); o.agua(x, 1, z, 7.2, 7.2, 1.32, 1.32);
}

/** La gruta del arrecife: corales que se pisan, charcos y, en el medio, una almeja gigante abierta con su perla. */
function arrecife(): Obra {
  const o = new Obra('arrecife', 'sala'), C: P2 = [0, 30], ps: P2[] = [[-6, 0], [6, 0], [20, 6], [28, 18], [24, 31], [30, 45], [10, 61], [-10, 61], [-25, 50], [-23, 32], [-29, 17], [-18, 5]];
  recinto(o, ps, 0, 30, [[0, 1, 6.5], [6, 12, 17.5]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 12, 61);
  losa(o, ps, C, 1, 1); losa(o, ps, C, 30, 1, 0.5);

  // ── la almeja: la bisagra al norte y la boca hacia la puerta ──
  const Z = 40, N = 11, A = 100 * G, paso = (2 * A) / N;
  /** Punto de la valva de abajo: `u` es el ángulo desde el eje (hacia el sur) y r la distancia a la bisagra. */
  const V = (u: number, r: number, y: number): P3 => [Math.sin(u) * r, y, Z - Math.cos(u) * r];
  for (let k = 0; k < N; k++) {
    const u0 = -A + k * paso, u1 = u0 + paso, um = u0 + paso / 2, m: Mat = k % 2 ? 'viga' : 'pieza', R = k % 2 ? 9 : 9.6, alto = k % 2 ? 2.6 : 2.95;
    // el fondo, la costilla que se levanta y la panza por fuera
    o.casco([V(u0, 0.5, 1.7), V(u1, 0.5, 1.7), V(u0, 6.4, 1.5), V(u1, 6.4, 1.5), V(u0, 0.5, 1), V(u1, 0.5, 1), V(u0, 6.4, 1), V(u1, 6.4, 1)], 'piso');
    o.casco([V(u0, 6.4, 1.5), V(u1, 6.4, 1.5), V(u0, 6.4, 1), V(u1, 6.4, 1), V(u0, 7.6, 1), V(u1, 7.6, 1), V(um, R, alto), V(u0, R - 0.8, alto - 0.6), V(u1, R - 0.8, alto - 0.6), V(um, R - 1.2, alto)], m);
  }
  /** Punto de la valva levantada: r desde la bisagra, `u` en abanico; `b` la saca hacia atrás (la comba). */
  const W = (u: number, r: number, b: number): P3 => { const ab = 1.79, s = r * Math.cos(u); return [Math.sin(u) * r, 2 + s * Math.sin(ab) + b * -Math.cos(ab), Z + 0.3 - s * Math.cos(ab) + b * Math.sin(ab)]; };
  for (let k = 0; k < N; k++) {
    const u0 = -A * 0.92 + (k * 2 * A * 0.92) / N, u1 = u0 + (2 * A * 0.92) / N, um = (u0 + u1) / 2, m: Mat = k % 2 ? 'viga' : 'piso', R = k % 2 ? 9 : 10.4, lomo = k % 2 ? 0.3 : 0.85;
    o.casco([W(u0, 0.6, 0.3), W(u1, 0.6, 0.3), W(u0, 0.6, 1), W(u1, 0.6, 1), W(u0, 5.6, 1.6), W(u1, 5.6, 1.6), W(um, 5.6, 2.1 + lomo), W(u0, 5.6, 2.3), W(u1, 5.6, 2.3)], m);
    o.casco([W(u0, 5.6, 1.6), W(u1, 5.6, 1.6), W(um, 5.6, 2.1 + lomo), W(u0, 5.6, 2.3), W(u1, 5.6, 2.3), W(u0, R - 0.7, 0.1), W(u1, R - 0.7, 0.1), W(um, R, lomo), W(u0, R - 0.7, 0.8), W(u1, R - 0.7, 0.8)], m);
  }
  { const v: P3[] = []; for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; v.push([s * 4.2, 1.9 + Math.sin(a) * 0.9, Z + 0.3 + Math.cos(a) * 0.9]); } o.casco(v, 'viga'); } // la charnela
  // la perla en su cuna, al fondo de la valva: una bola de luz hecha rodaja por rodaja
  { const z = Z - 2.8, y = 1.6, R = 1.8, m = 9; cono(o, 0, z, y, y + 0.55, 2.4, 1.9, 12, 'viga'); cono(o, 0, z, y + 0.55, y + 0.85, 1.5, 1.2, 12, 'piso');
    for (let i = 0; i < m; i++) { const h = (2 * R) / m, yy = -R + h * (i + 0.5), r = Math.sqrt(R * R - yy * yy) + 0.08, cy = y + 0.7 + R + yy; o.adorno('ventana', 0, cy, z, r * 1.84, h + 0.01, r * 0.8).adorno('ventana', 0, cy, z, r * 0.8, h, r * 1.84).adorno('ventana', 0, cy, z, r * 1.42, h - 0.01, r * 1.42); }
    o.caja(0, y + 0.85, z, 2.4, 3.2, 2.4, 'invisible'); }

  // ── los corales de mesa: una escalera por cada lado ──
  const oeste: P3[] = [[-15, 3.5, 14], [-17.5, 6, 23], [-14.5, 8.5, 32], [-16.5, 10, 41.5], [-11.5, 11.2, 50]];
  const este: P3[] = [[16, 3.8, 15], [18.5, 6.4, 26], [16.5, 8.8, 37], [15, 11, 48]];
  [...oeste, ...este].forEach(([x, y, z], i) => mesa(o, x, z, y, i % 3 === 0 ? 3.4 : 3, i * 1.3));
  // ── el balcón de la salida, sostenido por dos corales gruesos ──
  o.casco([[-9.6, 12, 60.2], [9.6, 12, 60.2], [-7.5, 12, 53.5], [7.5, 12, 53.5], [-9.6, 10, 60.2], [9.6, 10, 60.2], [-6.5, 11.2, 54.5], [6.5, 11.2, 54.5]], 'piso');
  for (const x of [-5.6, 5.6]) { const e = Math.sign(x); cono(o, x, 57, 1, 4.5, 2.3, 1.1, 8, 'pieza'); cono(o, x, 57, 4.5, 8.2, 1.1, 1.2, 8, 'pieza', 0.4); cono(o, x, 57, 8.2, 10.6, 1.2, 2.6, 8, 'viga'); for (const [y, a, l] of [[2.8, -1.2, 3.6], [5, 1.3, 2.4]] as const) dedo(o, x + e, y, 56.4, l, a * e + Math.PI, 2.1, 0.62); }
  // ── los corales altos en los rincones, los charcos y el géiser ──
  mata(o, -21.5, 9.5, 7, 0.4); mata(o, 20.5, 52, 8, 2.1); mata(o, -19, 52.5, 7, 1.1); mata(o, 23.5, 20, 5, 3); mata(o, 11, 6.5, 3.4, 5);
  abanico(o, -23, 28, 7, 80 * G); abanico(o, 24, 40, 8, -75 * G); abanico(o, 17, 57, 7, -20 * G);
  charco(o, 8, 17); charco(o, -8, 26); charco(o, 11, 48);
  o.viento(12.5, 1, 31, 4, 11, 4, 15);
  o.riel('cadena', [[-14.5, 11.4, 41], [-9, 13.2, 39], [0, 14.2, 37], [9, 13.4, 36], [15, 10.4, 37]]);
  o.barra(0, 14.6, 51, 4);
  o.adorno('cadena', -2, 14.6, 51, 0, 14.5, 0).adorno('cadena', 2, 14.6, 51, 0, 14.5, 0);
  o.puesto('suelo', [-6, 1, 14], [13, 1, 8], [-16, 1, 36], [20, 1, 38], [-5, 1.6, 36.5], [-4, 12, 57]).puesto('percha', [-17.5, 6, 23], [18.5, 6.4, 26], [-11.5, 11.2, 50]).puesto('aire', [-6, 9, 20], [7, 12, 30], [0, 16, 45]);
  o.disco('tiempo', [0, 6.6, 37.4]).disco('vida', [8, 2.4, 17]).ancla([0, 22, 30], [-12, 19, 46], [13, 19, 42]);
  return o.cierra().ruta([0, 1, 2], [-9, 1, 9], [-15, 3.5, 14], [-17.5, 6, 23], [-14.5, 8.5, 32], [-16.5, 10, 41.5], [-11.5, 11.2, 50], [-5, 12, 56], [0, 12, 59]);
}

// ── El puerto ──
/** Rueda en un plano vertical con el eje a lo largo de X o de Z: n dovelas entre los radios i y e, de espesor g. */
function rueda(o: Obra, x: number, y: number, z: number, eje: 'x' | 'z', i: number, e: number, g: number, n: number, mat: Mat = 'viga'): void {
  const en = (a: number, r: number, s: number): P3 => (eje === 'x' ? [x + s, y + Math.cos(a) * r, z + Math.sin(a) * r] : [x + Math.sin(a) * r, y + Math.cos(a) * r, z + s]);
  if (!i) { const v: P3[] = []; for (let k = 0; k < n; k++) for (const s of [-g / 2, g / 2]) v.push(en(((k + 0.5) / n) * Math.PI * 2, e, s)); o.casco(v, mat); return; }
  for (let k = 0; k < n; k++) { const v: P3[] = []; for (const a of [k - 0.5, k + 0.5]) for (const r of [i, e]) for (const s of [-g / 2, g / 2]) v.push(en((a / n) * Math.PI * 2, r, s)); o.casco(v, mat); }
}
/** Muelle de tablones sobre pilotes que asoman por los bordes. `y` es donde se pisa. */
function muelle(o: Obra, x0: number, x1: number, z0: number, z1: number, y: number, fondo: number, pilotes: P2[]): void {
  const n = Math.round((z1 - z0) / 1.7), p = (z1 - z0) / n; for (let k = 0; k < n; k++) o.caja((x0 + x1) / 2, y - 0.3, z0 + (k + 0.5) * p, x1 - x0 - (k % 3 === 1 ? 0.3 : 0), 0.3, p - 0.07, 'piso');
  for (const x of [x0 + 0.7, x1 - 0.7]) o.caja(x, y - 0.8, (z0 + z1) / 2, 0.45, 0.5, z1 - z0 - 0.3, 'viga');
  for (const [x, z] of pilotes) { cono(o, x, z, fondo, y + 0.7, 0.48, 0.4, 7, 'viga'); cono(o, x, z, y + 0.7, y + 0.95, 0.4, 0.12, 7, 'viga'); }
}
/** Bolardo de hierro: pie, cuello y sombrero. */
function bolardo(o: Obra, x: number, y: number, z: number): void { cono(o, x, z, y, y + 0.2, 0.55, 0.5, 8, 'viga'); cono(o, x, z, y + 0.2, y + 0.75, 0.32, 0.28, 8, 'viga'); cono(o, x, z, y + 0.75, y + 1, 0.5, 0.42, 8, 'viga'); }
/** Casco de barco: estaciones [a lo largo, media manga, borda]. Quilla en y0, cubierta en `cub`; hueco por encima de la cubierta. */
function nave(o: Obra, en: (s: number, w: number, y: number) => P3, est: P3[], y0: number, cub: number, g: number): void {
  for (let i = 0; i + 1 < est.length; i++) {
    const par = [est[i], est[i + 1]], h = cub - y0;
    o.casco(par.flatMap(([s, b]): P3[] => [-1, 1].flatMap((k): P3[] => [en(s * 0.93, k * b * 0.22, y0), en(s * 0.98, k * b * 0.78, y0 + h * 0.5), en(s, k * b * 0.95, cub)])), 'viga');
    for (const k of [-1, 1]) o.casco(par.flatMap(([s, b, yb]): P3[] => [en(s, k * b * 0.95, cub - 0.1), en(s, k * Math.max(0, b * 0.95 - g), cub - 0.1), en(s, k * b * 1.04, yb), en(s, k * Math.max(0, b * 1.04 - g), yb)]), 'viga');
    // el cintón claro que recorre la borda
    for (const k of [-1, 1]) o.casco(par.flatMap(([s, b, yb]): P3[] => [en(s, k * (b * 1.04 + 0.12), yb), en(s, k * Math.max(0, b * 1.04 - g - 0.08), yb), en(s, k * (b * 1.04 + 0.12), yb + 0.18), en(s, k * Math.max(0, b * 1.04 - g - 0.08), yb + 0.18)]), 'pieza');
  }
}
/** La dársena del castillo: muelles a tres alturas, una coca amarrada bajo la grúa de rueda y la compuerta por donde entra el mar. */
function puerto(): Obra {
  const o = new Obra('puerto', 'pasillo'), C: P2 = [8, 38], F = -2.2, ps: P2[] = [[-5, 0], [5, 0], [14, 6], [15, 25], [32, 26], [50, 34], [50, 46], [36, 55], [8, 56], [-12, 52], [-17, 36], [-14, 8]]; o.d.quiebra = true;
  recinto(o, ps, F - 1, 26, [[0, 1, 6.5], [5, 8.4, 13.9]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(50, 8.4, 40, 1);
  losa(o, ps, C, F, 1); losa(o, ps, C, 26, 1, 0.5);
  o.agua(-1, F, 18, 31, 18, -0.7, -0.7).agua(16.5, F, 42.3, 67, 30.6, -0.7, -0.7);
  o.caja(-3.6, F, 27, 25.2, F * -1 - 0.25, 1.7, 'pieza'); // el espigón que separa la dársena de los botes
  const piedra = (v: P2[], y: number, y0 = F - 0.2): void => { o.casco(v.flatMap(([x, z]): P3[] => [[x, y, z], [x, y0, z]]), 'piso'); };
  // ── el muelle de piedra: la explanada de la puerta y el andén que dobla la esquina ──
  piedra([[-4.8, 0.4], [4.8, 0.4], [13.6, 6.3], [13.6, 9.5], [-13.6, 9.5], [-13.6, 8.2]], 1);
  piedra([[8.6, 9.5], [13.9, 9.5], [14.4, 25.9], [8.6, 26]], 1);
  piedra([[8.6, 26], [14.5, 25.6], [32, 26.8], [37, 29.2], [37, 32], [8.6, 31]], 0.3);
  for (let i = 0; i < 3; i++) o.caja(-10.9, F, 10.1 + i * 1.2, 4.4, 2.4 - i * 0.8, 1.2, 'pieza'); // los escalones que bajan al agua
  // ── los muelles de madera ──
  muelle(o, -7, -1, 9.5, 24, 1, F, [[-7, 12.5], [-1, 12.5], [-7, 18], [-1, 18], [-7, 23.6], [-1, 23.6]]);
  o.rampa(-5, 1, 23.9, -5, 3.6, 29.2, 3.4, 0.35);
  muelle(o, -12.4, -1, 29, 46, 3.6, F, [[-12.2, 29.6], [-1, 29.6], [-12.4, 37.5], [-1, 37.5], [-1, 45.6], [-11, 45.6]]);
  muelle(o, 1.5, 21.5, 45, 53.6, 6, F, [[1.6, 45.2], [8, 45], [14.8, 45], [21.4, 45.2], [1.8, 53], [21.4, 53.2]]);
  o.casco([[1.5, 6, 53.6], [21.5, 6, 53.6], [21.5, 6, 54.7], [8, 6, 55.2], [1.5, 6, 53.9], [1.5, 5.6, 53.6], [21.5, 5.6, 53.6], [21.5, 5.6, 54.7], [8, 5.6, 55.2], [1.5, 5.6, 53.9]], 'viga');
  // ── la compuerta: dos machones, el paso de ronda encima y el rastrillo al fondo ──
  for (const x of [25.6, 33.4]) { o.caja(x, F, 51.8, 2, 8.2, 6.2, 'pieza'); o.prisma(x, F, 48.4, 1.6, 1.4, 1.1, 0.3, 5, 'pieza', 0, 0.4); }
  o.caja(29.5, 6, 51.7, 9.8, 1.2, 6.8, 'piso');
  for (let k = 0; k < 6; k++) { const a = (q: number, r: number): P3 => [29.5 + Math.cos((q / 6) * Math.PI) * r, 3 + Math.sin((q / 6) * Math.PI) * r * 0.98, 0], v: P3[] = []; for (const z of [48.9, 50]) for (const q of [k, k + 1]) for (const r of [2.85, 3.05]) { const p = a(q, r); v.push([p[0], r > 3 ? 6 : p[1], z]); } o.casco(v, 'pieza'); }
  o.caja(29.5, F, 54.1, 5.8, 8.2, 0.5, 'viga');
  for (let i = 0; i < 5; i++) o.caja(27.3 + i * 1.1, F + 0.3, 53.4, 0.22, 7.9, 0.22, 'viga'); for (const y of [0.4, 2, 3.6, 5.2]) o.caja(29.5, y, 53.4, 5.8, 0.2, 0.34, 'pieza');
  // el torno del rastrillo
  for (const x of [27.6, 31.4]) o.prisma(x, 7.2, 53.6, 0.5, 1.2, 0.5, 0.6, 1.7, 'viga'); rueda(o, 29.5, 8.4, 53.6, 'x', 0, 0.5, 4.2, 8, 'pieza'); for (const a of [0, Math.PI / 2]) viga(o, [31.75, 8.4 - Math.cos(a) * 1, 53.6 - Math.sin(a) * 1], [31.75, 8.4 + Math.cos(a) * 1, 53.6 + Math.sin(a) * 1], 0.16);
  // ── el bastión de la salida, sobre su arcada ──
  o.casco(([[37.6, 30], [49.7, 34.6], [49.7, 45.4], [37.6, 53]] as P2[]).flatMap(([x, z]): P3[] => [[x, 8.4, z], [x, 7.2, z]]), 'piso');
  for (const z of [31.4, 38.3, 45.2, 52]) o.caja(38.7, F, z, 1.8, z === 52 ? 9.4 : 9.4, z === 52 ? 1.6 : 1.9, 'pieza');
  for (const zc of [34.85, 41.75, 48.6]) for (let k = 0; k < 6; k++) { const v: P3[] = []; for (const x of [38, 39.4]) for (const q of [k, k + 1]) { const c = Math.cos((q / 6) * Math.PI) * 2.6, s = Math.sin((q / 6) * Math.PI) * 2.6; v.push([x, 4 + s, zc + c], [x, 7.2, zc + c]); } o.casco(v, 'pieza'); }
  for (const z of [32, 36, 44, 48, 52]) o.prisma(37.95, 8.4, z, 0.6, 1.4, 0.45, 1.2, 0.9, 'pieza'); // el pretil, partido

  // ── la coca: castillo a popa, palo con la vela cargada y bauprés ──
  const X = 23, Zb = 37.5, B = (s: number, w: number, y: number): P3 => [X + s, y, Zb + w];
  nave(o, B, [[-8.6, 1.9, 2.4], [-5.4, 2.8, 2.2], [-1.6, 3.1, 2.1], [2.4, 3, 2.2], [6, 2.1, 2.6], [9.4, 0.25, 3.5]], F, 1.2, 0.22);
  o.casco(([[-8.9, 2], [-5.2, 2.9]] as P2[]).flatMap(([s, w]) => [-1, 1].flatMap((k) => [B(s, k * w, 3.4), B(s, k * w, 3.1)])), 'piso'); // la toldilla
  o.casco([-1.6, 1.6].flatMap((w) => [B(-8.55, w, 1.1), B(-8.35, w, 1.1), B(-8.75, w * 1.1, 3.1), B(-8.45, w * 1.1, 3.1)]), 'viga'); for (const w of [-2.5, 2.5]) o.caja(X - 5.5, 1.2, Zb + w, 0.35, 1.9, 0.35, 'viga'); for (const w of [-1.7, 1.7]) o.caja(X - 8.5, 3.4, Zb + w, 0.24, 0.9, 0.24, 'pieza'); for (const w of [-2.5, 2.5]) { o.caja(X - 5.5, 3.4, Zb + w, 0.24, 0.9, 0.24, 'pieza'); viga(o, B(-8.5, Math.sign(w) * 1.7, 4.2), B(-5.5, w, 4.2), 0.18); } viga(o, B(-8.5, -1.7, 4.2), B(-8.5, 1.7, 4.2), 0.18);
  o.caja(X - 9.2, F + 0.3, Zb, 0.7, 4.8, 0.25, 'viga'); // el timón
  o.prisma(X + 1.4, 1.2, Zb, 1.1, 1.1, 0.8, 0.8, 0.5, 'pieza'); cono(o, X + 1.4, Zb, 1.2, 17, 0.36, 0.22, 8, 'viga'); cono(o, X + 1.4, Zb, 14.4, 15.5, 0.55, 1.05, 8, 'pieza'); // el palo y la cofa
  viga(o, B(1.05, -4.8, 12.6), B(1.05, 4.8, 12.6), 0.3); // la verga, y la vela aferrada en bolsas
  for (let k = 0; k < 4; k++) { const v: P3[] = []; for (const [w, r] of [[k * 2.25 - 4.45, 0.22], [k * 2.25 - 3.375, 0.62], [k * 2.25 - 2.3, 0.22]] as const) for (let j = 0; j < 6; j++) { const a = (j / 6) * Math.PI * 2; v.push(B(1.05 + Math.sin(a) * r, w, 12.1 + Math.cos(a) * r)); } o.casco(v, 'pieza'); }
  for (const w of [-2.9, 2.9]) for (const s of [0.4, 2.6]) viga(o, B(s, w, 2.1), B(1.4, Math.sign(w) * 0.3, 14.5), 0.1); viga(o, B(9.2, 0, 3.5), B(1.5, 0, 16.4), 0.1);
  viga(o, B(7.6, 0, 2.9), B(12.6, 0, 5.2), 0.32); // el bauprés
  o.caja(X - 2.6, 1.2, Zb, 2.8, 0.35, 2.8, 'pieza').caja(X - 2.6, 1.55, Zb, 2.4, 0.08, 2.4, 'viga'); // la escotilla

  // ── la grúa de rueda: poste, pescante sobre la escotilla y la jaula donde caminan los que tiran ──
  o.prisma(15.4, 6, 49.6, 2, 2, 1.5, 1.5, 0.6, 'pieza').caja(15.4, 6.6, 49.6, 0.95, 8.2, 0.95, 'viga'); for (const [x, z] of [[1.7, 0], [-1.7, 0], [0, 1.7]]) viga(o, [15.4 + x, 6.1, 49.6 + z], [15.4 + x * 0.2, 9, 49.6 + z * 0.2], 0.35);
  const punta: P3 = [20.2, 16.6, 38.4]; viga(o, [15, 11.6, 50.4], punta, 0.6, 0.7); viga(o, [15.5, 8.9, 49.4], [17.4, 13.7, 44.9], 0.42); viga(o, [15.4, 14.6, 49.7], punta, 0.14); viga(o, [15.4, 14.6, 49.7], [11.2, 12.6, 51.6], 0.14);
  rueda(o, punta[0], punta[1] - 0.3, punta[2], 'x', 0, 0.55, 0.35, 8, 'pieza');
  { const [x, , z] = punta; o.adorno('cadena', x, 8.2, z, 0, 8, 0); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) viga(o, [x + i * 0.95, 6.9, z + j * 0.95], [x, 8.3, z], 0.1); o.caja(x, 5.2, z, 2, 1.7, 2, 'pieza'); for (const y of [5.4, 6.4]) o.caja(x, y, z, 2.14, 0.22, 2.14, 'viga'); }
  rueda(o, 10.6, 9.6, 51.7, 'x', 2.75, 3.05, 1.7, 14, 'piso'); for (const s of [-0.95, 0.95]) for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI + 0.2; viga(o, [10.6 + s, 9.6 - Math.cos(a) * 2.95, 51.7 - Math.sin(a) * 2.95], [10.6 + s, 9.6 + Math.cos(a) * 2.95, 51.7 + Math.sin(a) * 2.95], 0.2, 0.26); }
  viga(o, [8.8, 9.6, 51.7], [15.4, 9.6, 50.0], 0.42); for (const x of [9, 12.2]) for (const s of [-1, 1]) viga(o, [x, 6, 51.7 + s * 1.9], [x, 9.9, 51.7], 0.34);

  // ── lo de siempre en un muelle: amarras, un bote en sus calzos, el ancla, barriles y las redes al aire ──
  for (const p of [[-1.7, 3.6, 33.5], [12.4, 0.3, 30.2], [31, 0.3, 30.7], [-1.8, 1, 21], [19, 6, 45.9], [6, 1, 8.7]] as P3[]) bolardo(o, ...p);
  viga(o, [-1.7, 4.2, 33.5], B(-8.6, -1.7, 2.6), 0.12); viga(o, [31, 0.9, 30.7], B(6.2, -2.1, 2.7), 0.12); viga(o, [12.4, 0.9, 30.2], B(-5.4, -2.85, 2.3), 0.12);
  { const bx = 11.6, bz = 17.6, E = (s: number, w: number, y: number): P3 => [bx + w, y, bz + s]; for (const s of [-1.6, 1.5]) o.prisma(bx, 1, bz + s, 2, 0.4, 1.2, 0.4, 0.5, 'pieza'); nave(o, E, [[-2.9, 0.75, 2.45], [-1, 1.15, 2.3], [1.2, 1.05, 2.35], [3.2, 0.1, 2.75]], 1.45, 1.8, 0.14); for (const s of [-1.5, 0.4]) o.caja(bx, 2.1, bz + s, 2, 0.12, 0.45, 'piso'); }
  { const x = -9.6, z = 5.4, y = 1; o.girada(x, y + 1.9, z, 0.35, 3.6, 0.35, 0.86, 0.22, 'viga'); const L = (s: number, h: number, k = 0): P3 => [x + Math.cos(0.86) * s - Math.sin(0.86) * k, y + h, z - Math.sin(0.86) * s - Math.cos(0.86) * k]; viga(o, L(0, 0.25, -0.35), L(1.4, 1, -0.2), 0.32); viga(o, L(0, 0.25, -0.35), L(-1.4, 1, -0.2), 0.32); for (const s of [-1, 1]) viga(o, L(s * 1.75, 0.85, -0.2), L(s * 1.25, 1.5, -0.1), 0.26); viga(o, L(-1.1, 3.2, 0.35), L(1.1, 3.2, 0.35), 0.28); }
  for (const [x, y, z] of [[9, 1, 5.2], [10.8, 1, 6], [-10.8, 3.6, 43.6], [-9, 3.6, 44.4], [46.6, 8.4, 45.4], [18.8, 0.3, 27.9]]) tonel(o, x, y, z);
  for (const x of [22, 27]) { o.caja(x, 0.3, 28.7, 0.25, 3, 0.25, 'viga'); } o.caja(24.5, 3.1, 28.7, 5.6, 0.2, 0.2, 'viga'); for (let k = 0; k < 5; k++) viga(o, [22.4 + k * 0.9, 3.15, 28.7], [22.9 + k * 0.9, 1.1, 28.7], 0.07); for (let k = 0; k < 5; k++) viga(o, [22.9 + k * 0.9, 3.15, 28.72], [22.4 + k * 0.9, 1.1, 28.72], 0.07); for (const y of [1.1, 2.1]) o.caja(24.5, y, 28.7, 4.9, 0.08, 0.08, 'viga');

  // ── moverse ──
  o.girada(-14.05, 4, 19.4, 0.5, 4.8, 15, Math.atan2(-3, 28), 0, 'correr').viento(34.6, 0.4, 30.3, 3, 10, 2.6, 14);
  o.riel('cadena', [[0.6, 4.6, 31], [9, 7, 30], [21, 8.6, 30.2], [30, 9.4, 32.4], [37, 9.4, 38]]).ancla([0, 19, 24], [14, 20, 34], [38, 19, 42], [-6, 18, 42]);
  o.puesto('suelo', [2, 1, 6], [-4, 1, 17], [-7, 3.6, 35], [5, 6, 47.5], [44, 8.4, 40], [17, 0.3, 29]).puesto('percha', [16, 3.4, 37.5], [29.5, 7.2, 50.4], [-8, 3.6, 41]).puesto('aire', [4, 9, 20], [31, 14, 42], [-5, 12, 36]);
  o.disco('tiempo', [28, 2.6, 37.5], [21, 10, 30.2]).disco('vida', [29.5, 0.6, 51]);
  return o.ruta([0, 1, 2], [-4, 1, 8], [-5, 1, 16], [-5, 1, 23], [-5, 3.6, 30.4], [-4, 3.6, 38], [-2.4, 3.6, 43.6], [4, 6, 47], [12, 6, 46.6], [17, 6, 46.9], [20.6, 6, 47.6], [26.6, 7.2, 50.6], [32.8, 7.2, 50.6], [40.4, 8.4, 46], [44, 8.4, 41], [48.5, 8.4, 40]);
}

// ── La clepsidra ──
/** Vaso de piedra de ocho lados con su agua: `a` es la apotema de adentro. El borde es ancho y se pisa. */
function vaso(o: Obra, x: number, z: number, y0: number, y1: number, a: number, giro = Math.PI / 8): void {
  const K = 1.0824, e = a * 1.46 * K; cono(o, x, z, y0, y0 + 0.9, e * 0.62, e * 0.9, 8, 'pieza'); aro(o, x, z, y0 + 0.9, y1 - 0.4, a * K, e * 0.9, a * K, e * 0.97, 8, 'pieza', giro); aro(o, x, z, y1 - 0.4, y1, a * K, e * 1.04, a * K, e * 1.04, 8, 'piso', giro);
  o.agua(x, y0 + 0.9, z, a * 2, a * 2, y1 - 0.6, y1 - 0.6);
}
/** Caño de piedra abierto que sale hacia el sur, con una cadena de lluvia desde su punta hasta `cae`. */
function cano(o: Obra, z0: number, z1: number, y: number, cae: number): void {
  const m = (z0 + z1) / 2, l = z0 - z1; o.caja(0, y - 0.35, m, 1.3, 0.35, l, 'pieza'); for (const s of [-1, 1]) o.caja(s * 0.53, y, m, 0.24, 0.4, l, 'pieza'); o.agua(0, y - 0.1, m, 0.82, l, y + 0.2, y + 0.2);
  o.adorno('cadena', 0, cae - 0.3, z1 - 0.12, 0, y + 0.3 - cae, 0); // por la cadena de lluvia baja el agua sin salpicar
}
/** Rueda dentada de eje Z: llanta, rayos, cubo y dientes. */
function engranaje(o: Obra, x: number, y: number, z: number, r: number, g: number, dientes: number, fase = 0): void {
  rueda(o, x, y, z, 'z', r * 0.76, r, g, 12, 'pieza'); rueda(o, x, y, z, 'z', 0, r * 0.2, g * 1.5, 8, 'viga');
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI + 0.3; viga(o, [x - Math.sin(a) * r * 0.8, y - Math.cos(a) * r * 0.8, z], [x + Math.sin(a) * r * 0.8, y + Math.cos(a) * r * 0.8, z], g * 0.6, r * 0.13); }
  for (let k = 0; k < dientes; k++) { const a = ((k + fase) / dientes) * Math.PI * 2, d = (r * 1.15) / dientes, en = (q: number, s: number): [number, number] => [x + Math.sin(a) * q + Math.cos(a) * s, y + Math.cos(a) * q - Math.sin(a) * s]; o.casco([-g / 2, g / 2].flatMap((h): P3[] => [[r * 0.96, d * 1.25], [r * 0.96, -d * 1.25], [r + d * 1.7, d * 0.75], [r + d * 1.7, -d * 0.75]].map(([q, s]): P3 => { const [u, v] = en(q, s); return [u, v, z + h]; })), 'pieza'); }
}
/** Un reloj de agua del tamaño de una casa. La planta es un reloj de arena: arriba, al norte, los vasos que se vacían uno en otro; abajo, al sur, la torre del flotador, que sube y mueve la aguja. */
function clepsidra(): Obra {
  const o = new Obra('clepsidra', 'sala'), C: P2 = [0, 31], H = 30, ps: P2[] = [[-6, 0], [6, 0], [20, 8], [23, 20], [7.8, 31], [21, 42], [24, 54], [10, 64], [-10, 64], [-24, 54], [-21, 42], [-7.8, 31], [-23, 20], [-20, 8]];
  recinto(o, ps, 0, H, [[0, 1, 6.5], [7, 12, 17.5]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 12, 64); losa(o, ps, C, H, 1, 0.5);
  const placa = (v: P2[], y: number, y0: number, mat: Mat = 'piso'): void => { o.casco(v.flatMap(([x, z]): P3[] => [[x, y, z], [x, y0, z]]), mat); };
  const esp = (v: P2[]): P2[] => v.map(([x, z]): P2 => [-x, z]);
  placa([[-5.8, 0.3], [5.8, 0.3], [19.6, 8.3], [22.5, 19.8], [7.4, 30.8], [-7.4, 30.8], [-22.5, 19.8], [-19.6, 8.3]], 1, 0);
  placa([[-7.4, 30.8], [7.4, 30.8], [20.6, 42.2], [23.5, 53.8], [9.8, 63.6], [-9.8, 63.6], [-23.5, 53.8], [-20.6, 42.2]], 4, 0);
  for (let i = 0; i < 6; i++) { const z0 = 25.4 + i * 0.95, w = (z: number): number => 7.4 + (30.8 - Math.min(z, 30.8)) * 1.37; placa([[-w(z0), z0], [w(z0), z0], [w(30.8), 30.8], [-w(30.8), 30.8]], 1.5 + i * 0.5, 0.9 + i * 0.5); }

  // ── la cascada: el canal que entra por el muro, y tres vasos escalonados ──
  const vasos: [number, number, number, number][] = [[49, 11.4, 14.6, 2.4], [39.6, 8, 11.2, 2.1], [30.2, 5, 7.8, 1.75]];
  for (const [z, y0, y1, a] of vasos) { const s = z > 31 ? 4 : 3.4; vaso(o, 0, z, y0, y1, a); cono(o, 0, z, s, s + 0.8, a * 1.15, a * 1.05, 8, 'viga'); cono(o, 0, z, s + 0.8, y0, a * 0.72, a * 0.85, 8, 'pieza'); }
  cano(o, 45.7, 41.2, 13.7, 10.6); cano(o, 36.7, 31.6, 10.3, 7.2); cano(o, 27.7, 22.8, 6.9, 3.6); cano(o, 63.2, 50.4, 17.6, 14);
  for (const s of [-1, 1]) { o.prisma(s * 3.4, 12, 57.6, 1.3, 1.3, 0.9, 0.9, 0.5, 'viga').caja(s * 3.4, 12.5, 57.6, 0.85, 3.9, 0.85, 'pieza'); } o.caja(0, 16.4, 57.6, 8.2, 0.85, 1.1, 'pieza'); // el pórtico que sostiene el canal

  // ── la torre: el depósito, el flotador con su cremallera, y la esfera que mira a la puerta ──
  const Zt = 19, A = 3.7; vaso(o, 0, Zt, 1, 4.3, A); for (const x of [-5.9, 5.9]) for (const z of [Zt - 5.9, Zt + 5.9]) { o.prisma(x, 1, z, 1.9, 1.9, 1.3, 1.3, 0.8, 'pieza').caja(x, 1.8, z, 0.95, 14, 0.95, 'viga'); o.prisma(x, 17, z, 1.1, 1.1, 0.7, 0.7, 1, 'pieza').prisma(x, 18, z, 0.9, 0.9, 0.1, 0.1, 1.3, 'viga'); }
  for (const s of [-1, 1]) { o.caja(0, 15.4, Zt + s * 5.9, 10.85, 0.85, 0.8, 'viga').caja(s * 5.9, 15.4, Zt, 0.8, 0.85, 10.85, 'viga'); for (const q of [-1, 1]) viga(o, [s * 5.9, 13, Zt + q * 5.6], [s * 5.9, 15.5, Zt + q * 3.2], 0.4); }
  o.caja(0, 16.25, Zt, 13.4, 0.75, 13.4, 'piso');
  const xf = -1.75; cono(o, xf, Zt, 3.3, 4.2, 1.6, 1.75, 10, 'viga'); cono(o, xf, Zt, 4.2, 4.6, 1.2, 0.5, 10, 'pieza'); o.caja(xf, 4.5, Zt, 0.36, 11.8, 0.36, 'viga'); for (let k = 0; k < 11; k++) o.prisma(xf + 0.3, 6.6 + k * 0.74, Zt, 0.36, 0.36, 0.2, 0.36, 0.34, 'pieza');
  engranaje(o, 0.1, 11.3, Zt, 1.2, 0.5, 10); viga(o, [0.1, 11.3, Zt - 5.6], [0.1, 11.3, Zt + 5.9], 0.32); o.caja(0, 10.9, Zt + 5.9, 10.85, 0.7, 0.6, 'viga');
  // la aguja del nivel y su regla de piedra, con las horas talladas
  o.caja(-4.15, 7.1, Zt, 4.7, 0.24, 0.24, 'viga').casco([[-6.4, 6.85, Zt - 0.1], [-6.4, 7.6, Zt - 0.1], [-7.35, 7.22, Zt], [-6.4, 6.85, Zt + 0.1], [-6.4, 7.6, Zt + 0.1]], 'pieza');
  o.prisma(-8.3, 1, Zt, 2.4, 2.8, 1.8, 2.2, 0.7, 'viga').caja(-8.3, 1.7, Zt, 1.2, 11.2, 1.6, 'pieza').prisma(-8.3, 12.9, Zt, 1.6, 2, 0.2, 0.2, 1.6, 'viga'); for (let k = 0; k < 11; k++) o.caja(-8.3, 2.7 + k * 0.92, Zt, k % 3 ? 1.36 : 1.5, 0.16, k % 3 ? 1.76 : 1.95, 'viga');
  // la esfera: disco, aro, doce marcas y una sola aguja
  { const y = 11.3, z = Zt - 5.9; rueda(o, 0, y, z, 'z', 0, 3.75, 0.5, 24, 'piso'); rueda(o, 0, y, z, 'z', 3.7, 4.15, 0.8, 24, 'viga'); o.caja(0, 6.6, z, 10.85, 0.6, 0.6, 'viga');
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, r0 = k % 3 ? 2.95 : 2.55; viga(o, [Math.sin(a) * r0, y + Math.cos(a) * r0, z - 0.3], [Math.sin(a) * 3.4, y + Math.cos(a) * 3.4, z - 0.3], 0.14, k % 3 ? 0.2 : 0.36); }
    for (const [i, j] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) o.adorno('ventana', i * 3, y + j * 3, z - 0.42, i ? 0.8 : 0.3, i ? 0.3 : 0.8, 0.08); // los cuartos brillan
    const a = 0.9, n: P2 = [Math.sin(a), Math.cos(a)], t: P2 = [n[1], -n[0]]; o.casco([-0.52, -0.36].flatMap((q): P3[] => [[-0.9, 0.12], [-0.9, -0.12], [0.6, 0.34], [0.6, -0.34], [3.1, 0]].map(([r, s]): P3 => [n[0] * r + t[0] * s, y + n[1] * r + t[1] * s, z + q])), 'viga'); rueda(o, 0, y, z - 0.44, 'z', 0, 0.42, 0.4, 8, 'viga'); }

  // ── las galerías del norte, iguales de los dos lados, y el balcón de la salida ──
  for (const s of [1, -1]) {
    const m = (v: P2[]): P2[] => (s > 0 ? v : esp(v)), P = (p: P3): P3 => [p[0] * s, p[1], p[2]];
    placa(m([[14, 42.6], [20.7, 42.6], [22.4, 49.4], [15, 49.4]]), 7, 6.2); placa(m([[15.4, 52.4], [23, 52.4], [23.2, 53.6], [18.4, 57.3], [13.2, 56.6]]), 9.6, 8.8);
    for (const [x, z, y, dx, dz] of [[20.4, 44.2, 6.2, -4.6, 0], [21.2, 47.8, 6.2, -4.6, 0], [21.6, 54, 8.8, -3.8, -0.6], [18.2, 56.6, 8.8, -3, -2]]) o.casco([-0.45, 0.45].flatMap((q): P3[] => [P([x, y, z + q]), P([x + dx, y, z + dz + q]), P([x, y - 3, z + q]), P([x + 0.8, y - 3, z + q]), P([x + 0.8, y, z + q])]), 'pieza');
    cono(o, s * 8.6, 57.6, 4, 4.7, 1.3, 1.1, 8, 'viga'); cono(o, s * 8.6, 57.6, 4.7, 10, 0.85, 0.7, 8, 'pieza'); cono(o, s * 8.6, 57.6, 10, 11.2, 0.7, 1.5, 8, 'pieza');
    cono(o, s * 3.6, 57.6, 4, 4.7, 1.3, 1.1, 8, 'viga'); cono(o, s * 3.6, 57.6, 4.7, 10, 0.85, 0.7, 8, 'pieza'); cono(o, s * 3.6, 57.6, 10, 11.2, 0.7, 1.5, 8, 'pieza');
  }
  placa([[-10.4, 56.4], [10.4, 56.4], [13.3, 60.8], [9.6, 63.5], [-9.6, 63.5], [-13.3, 60.8]], 12, 11.2);
  // debajo del balcón, la válvula mayor: un volante de hierro en su caja de piedra
  o.caja(0, 4, 61.8, 5, 4.6, 3, 'pieza').prisma(0, 8.6, 61.8, 5.6, 3.4, 4.2, 2.6, 0.7, 'viga'); rueda(o, 0, 6.3, 59.7, 'z', 1.25, 1.55, 0.3, 10, 'viga'); for (const a of [0.4, 0.4 + Math.PI / 2]) viga(o, [-Math.sin(a) * 1.4, 6.3 - Math.cos(a) * 1.4, 59.7], [Math.sin(a) * 1.4, 6.3 + Math.cos(a) * 1.4, 59.7], 0.2); viga(o, [0, 6.3, 59.4], [0, 6.3, 60.6], 0.4);

  // ── el sur: el tren de engranajes que da cuerda, y la terraza de las tinajas que miden el agua ──
  engranaje(o, 15, 5.4, 15.5, 3.3, 0.7, 16); engranaje(o, 10.65, 3.15, 15.5, 1.35, 0.7, 7, 0.35);
  for (const [x, y] of [[15, 5.4], [10.65, 3.15]]) { viga(o, [x, y, 14.1], [x, y, 16.9], 0.4); for (const z of [14.2, 16.8]) o.prisma(x, 1, z, 1.9, 0.6, 0.8, 0.5, y - 0.6, 'viga'); }
  placa([[-14.6, 9.6], [-19, 9.2], [-21.6, 19.6], [-15.6, 19.6]], 3.8, 0.9); for (let i = 0; i < 6; i++) placa([[-15.6 + i * 0.05, 19.5], [-20.8, 19.5], [-20.4 + i * 0.3, 23 - i * 0.55], [-15.6, 23 - i * 0.55]], 1.45 + i * 0.45, 0.9);
  for (const [x, z, k] of [[-17.8, 11, 1.15], [-18.4, 13.6, 1], [-19, 16, 0.85]]) { cono(o, x, z, 3.8, 3.8 + 1.1 * k, 0.45 * k, 1 * k, 10, 'pieza'); cono(o, x, z, 3.8 + 1.1 * k, 3.8 + 2 * k, 1 * k, 0.45 * k, 10, 'pieza'); aro(o, x, z, 3.8 + 2 * k, 3.8 + 2.4 * k, 0.32 * k, 0.45 * k, 0.45 * k, 0.65 * k, 8, 'viga'); }
  o.tambor(-11, 2.4, 9.2, 2.2).viento(12.5, 1.1, 22, 3.6, 13, 3.4, 15);
  o.riel('cadena', [[-15.4, 5.2, 20.8], [-10, 8, 25.6], [-5, 9.6, 31.2], [-8, 11.4, 40], [-11, 12.8, 50], [-9, 12.8, 57.6]]);
  o.ancla([0, 23, 31], [-9.5, 20, 35], [9.5, 20, 35], [12, 20, 14]);
  o.puesto('suelo', [4, 1, 6], [-12, 1, 15], [10.5, 1, 20], [-11, 4, 38], [11, 4, 38], [6, 4, 54], [0, 12, 61], [-17, 3.8, 18]).puesto('percha', [18, 7, 46], [-18, 7, 46], [2, 17, 19]).puesto('aire', [0, 9, 5], [9, 12, 43], [-10, 17, 52]);
  o.disco('tiempo', [0, 18.4, 21], [-19, 10.9, 54.4]).disco('vida', [19, 10.9, 54.4]);
  return o.cierra().ruta([0, 1, 2], [9.4, 1, 8], [8.6, 1, 21], [5.4, 3, 28.6], [5.4, 4, 32.4], [10, 4, 40.4], [16.8, 7, 44.6], [17.8, 7, 48.6], [17.4, 9.6, 54.4], [9.6, 12, 58.8], [2, 12, 60], [0, 12, 62.6]);
}

// ── La campana de buzo ──
/** El pozo de los buzos: la campana de hierro cuelga de un trípode de cuatro patas y se le da la vuelta por una pasarela. */
function campanaBuzo(): Obra {
  const o = new Obra('campanaBuzo', 'sala'), C = 25, RX = 30, RZ = 25, N = 16, K = Math.cos(11.25 * G), H = 28;
  /** Sobre la elipse de los muros (f = 1) y sobre círculos alrededor del pozo. */
  const E = (u: number, f: number, y = 0): P3 => [-Math.sin(u * G) * RX * f, y, C - Math.cos(u * G) * RZ * f], P = (u: number, r: number, y = 0): P3 => [-Math.sin(u * G) * r, y, C - Math.cos(u * G) * r];
  const ps = Array.from({ length: N }, (_, k): P2 => { const [x, , z] = E(k * 22.5 - 11.25, 1 / K); return [x, z]; });
  recinto(o, ps, -5, H, [[0, 1, 6.5], [8, 11.4, 16.9]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 11.4, 50); losa(o, ps, [0, C], H, 1, 0.5);
  // ── el pozo, con un escalón por dentro para salir, y su brocal ──
  for (let k = 0; k < N; k++) { const a = k * 22.5 - 11.25, b = a + 22.5; o.casco([1, -5].flatMap((y) => [P(a, 9, y), P(b, 9, y), E(a, 0.99 / K, y), E(b, 0.99 / K, y)]), 'piso'); o.casco([-1.6, -5].flatMap((y) => [P(a, 7.3, y), P(b, 7.3, y), P(a, 9.05, y), P(b, 9.05, y)]), 'pieza'); }
  cono(o, 0, C, -5, -4, 7.4, 7.4, 16, 'piso'); o.agua(0, -4, C, 18, 18, 0.2, 0.2); aro(o, 0, C, 1, 1.6, 8.7, 9.7, 8.8, 9.5, 16, 'pieza', 11.25 * G);

  // ── la campana: labio, cuerpo de chapas con cuatro ventanillas, cúpula y argolla ──
  const g = -15 * G, y0 = 3.6; aro(o, 0, C, y0, y0 + 0.6, 4.2, 5, 4.1, 4.7, 12, 'pieza', g); aro(o, 0, C, y0 + 0.6, y0 + 1.8, 4.1, 4.5, 4.05, 4.4, 12, 'viga', g); aro(o, 0, C, y0 + 1.8, y0 + 3.8, 4.05, 4.4, 3.9, 4.25, 12, 'viga', g, [0, 6]); aro(o, 0, C, y0 + 3.8, y0 + 4.3, 3.8, 4.45, 3.75, 4.4, 12, 'pieza', g); aro(o, 0, C, y0 + 4.3, y0 + 5.9, 3.75, 4.2, 3.2, 3.65, 12, 'viga', g); cono(o, 0, C, y0 + 5.9, y0 + 7.2, 3.65, 2.35, 12, 'viga'); cono(o, 0, C, y0 + 7.2, y0 + 7.9, 2.35, 1, 12, 'viga'); cono(o, 0, C, y0 + 7.9, y0 + 8.3, 1.2, 1, 8, 'pieza');
  rueda(o, 0, y0 + 8.95, C, 'x', 0.45, 0.8, 0.4, 8, 'viga'); o.adorno('cadena', 0, y0 + 9.5, C, 0, 7.2, 0);
  for (const k of [0, 1]) { // dos ventanillas redondas, una de cada lado para que nunca se vean juntas: marco, vidrio y cruceta
    const a = k * Math.PI, y = y0 + 2.8, en = (s: number, h: number, r: number): P3 => [Math.sin(a) * r + Math.cos(a) * s, y + h, C + Math.cos(a) * r - Math.sin(a) * s];
    for (let i = 0; i < 8; i++) { const v: P3[] = []; for (const q of [i - 0.5, i + 0.5]) for (const w of [0.72, 1.42]) for (const r of [3.8, 4.36]) v.push(en(Math.sin((q / 8) * Math.PI * 2) * w, Math.cos((q / 8) * Math.PI * 2) * w, r)); o.casco(v, 'pieza'); }
    viga(o, en(0, -0.8, 4.12), en(0, 0.8, 4.12), 0.12, 0.2); viga(o, en(-0.8, 0, 4.12), en(0.8, 0, 4.12), 0.2, 0.12);
    const [x, , z] = en(0, 0, 4); o.adorno('ventana', x, y, z, 1.4, 1.4, 0.1);
  }
  for (const s of [-1, 1]) { // y a los costados, las escotillas con sus bisagras y su volante
    const y = y0 + 1.5; o.caja(s * 4.2, y, C, 0.5, 2.7, 1.9, 'pieza').caja(s * 4.4, y + 0.2, C, 0.3, 2.3, 1.5, 'viga'); for (const h of [0.5, 1.9]) o.caja(s * 4.52, y + h, C - 0.35, 0.2, 0.24, 1.5, 'pieza');
    rueda(o, s * 4.72, y + 1.32, C + 0.1, 'x', 0.26, 0.4, 0.12, 6, 'pieza'); o.caja(s * 4.64, y + 1.26, C + 0.1, 0.3, 0.12, 0.7, 'viga').caja(s * 4.64, y + 0.97, C + 0.1, 0.3, 0.7, 0.12, 'viga');
  }
  for (let k = 0; k < 6; k++) viga(o, P(k * 60 + 30, 4.6, y0 + 0.5), P(k * 60 + 30, 4.36, y0 + 4), 0.24, 0.2, 'pieza'); // los nervios
  // la plataforma de los buzos, colgada del labio
  cono(o, 0, C, 0.5, 0.9, 2.9, 3.1, 12, 'piso'); for (const u of [45, 135, 225, 315]) viga(o, P(u, 2.8, 0.6), P(u, 4.4, y0 + 0.2), 0.16);

  // ── el castillete: cuatro patas que se juntan arriba, la polea y la línea que baja al torno ──
  for (const u of [45, 135, 225, 315]) { const [x, , z] = P(u, 17.2); o.prisma(x, 1, z, 2.6, 2.6, 1.8, 1.8, 0.9, 'pieza'); viga(o, P(u, 17.2, 1.6), P(u, 1.6, 21), 0.8, 0.8); }
  cono(o, 0, C, 20, 21.4, 2.4, 2.8, 8, 'pieza'); cono(o, 0, C, 21.4, 22.4, 2.4, 0.4, 8, 'viga'); for (const s of [-0.5, 0.5]) o.caja(s, 18.2, C, 0.2, 1.9, 1, 'viga'); rueda(o, 0, 19, C, 'x', 0, 0.95, 0.6, 10, 'viga');
  viga(o, [0, 19, C + 0.8], [0, 3.4, C + 13.6], 0.16);
  { const z = C + 14; for (const s of [-1.9, 1.9]) o.prisma(s, 1, z, 0.5, 2.6, 0.5, 0.9, 2.2, 'viga'); rueda(o, 0, 2.7, z, 'x', 0, 0.75, 3.4, 10, 'pieza'); viga(o, [-2.9, 2.7, z], [2.9, 2.7, z], 0.3); for (const s of [-1, 1]) for (const a of [0.3, 0.3 + Math.PI / 2]) viga(o, [s * 2.75, 2.7 - Math.cos(a) * 1.3, z - Math.sin(a) * 1.3], [s * 2.75, 2.7 + Math.cos(a) * 1.3, z + Math.sin(a) * 1.3], 0.2); }

  // ── las bombas de aire, una a cada lado del torno, con su manguera hasta la campana ──
  for (const s of [-1, 1]) {
    const x = s * 9.6, z = C + 14.4; o.caja(x, 1, z, 4.6, 0.5, 2.6, 'pieza'); for (const d of [-1.2, 1.2]) { cono(o, x + d, z, 1.5, 3.3, 0.62, 0.62, 10, 'viga'); cono(o, x + d, z, 3.3, 3.55, 0.75, 0.75, 10, 'pieza'); }
    o.caja(x, 1.5, z, 0.45, 3.5, 0.7, 'viga'); viga(o, [x - 2.5, 5.35, z], [x + 2.5, 4.55, z], 0.32, 0.36); o.caja(x - 1.2, 3.5, z, 0.14, 1.55, 0.14, 'pieza').caja(x + 1.2, 3.5, z, 0.14, 1.2, 0.14, 'pieza'); for (const [d, y] of [[-2.5, 5.35], [2.5, 4.55]]) viga(o, [x + d, y, z - 1.1], [x + d, y, z + 1.1], 0.18);
    const h: P3[] = [[x - s * 0.62 - s * 1.2, 2, z], [x - s * 3.2, 1.25, z - 1.4], [s * 6, 1.25, C + 10.6], [s * 4.8, 2.2, C + 9.2], [s * 2.6, 9.6, C + 1.2]]; for (let i = 0; i + 1 < h.length; i++) viga(o, h[i], h[i + 1], 0.2, 0.2);
  }

  // ── la pasarela de media vuelta y sus dos puentes ──
  for (let k = 0; k < 16; k++) { const a = -104 + k * 13; o.casco([6.4, 6].flatMap((y) => [P(a, 9.7, y), P(a + 13, 9.7, y), P(a, 12.3, y), P(a + 13, 12.3, y)]), 'piso'); }
  for (const u of [-91, -65, -26, 26, 65, 91]) { const [x, , z] = P(u, 11); cono(o, x, z, 1, 1.4, 0.75, 0.6, 8, 'pieza'); cono(o, x, z, 1.4, 5.3, 0.36, 0.32, 8, 'viga'); cono(o, x, z, 5.3, 6, 0.32, 1.1, 8, 'viga'); }
  o.rampa(-22.6, 5.4, C, -12, 6.4, C, 3.2, 0.4).rampa(12, 6.4, C, 22.6, 8.4, C, 3.2, 0.4);
  // ── la escalera del oeste, los descansos y las repisas del este, y el balcón ──
  const gajo = (u0: number, u1: number, y: number, g: number, f0 = 0.75): void => { const n = Math.max(1, Math.round((u1 - u0) / 14)); for (let k = 0; k < n; k++) { const a = u0 + ((u1 - u0) * k) / n, b = u0 + ((u1 - u0) * (k + 1)) / n; o.casco([y, y - g].flatMap((h) => [E(a, f0, h), E(b, f0, h), E(a, 0.985, h), E(b, 0.985, h)]), 'piso'); } };
  for (let i = 0; i < 11; i++) gajo(34 + i * 3.8, 34 + (i + 1) * 3.8, 1.4 + i * 0.4, 0.5 + i * 0.4, 0.78);
  gajo(75.8, 104, 5.4, 0.8); gajo(-104, -76, 8.4, 0.8); gajo(240, 250, 9.6, 0.8, 0.8); gajo(217, 231, 10.6, 0.8, 0.8); gajo(152, 208, 11.4, 0.9, 0.76);
  const pilar = (u: number, f: number, y: number): void => { const [x, , z] = E(u, f); cono(o, x, z, 1, 1.7, 1.05, 0.9, 8, 'viga'); cono(o, x, z, 1.7, y - 1, 0.68, 0.58, 8, 'pieza'); cono(o, x, z, y - 1, y, 0.58, 1.2, 8, 'pieza'); };
  for (const u of [80, 101]) pilar(u, 0.79, 4.6); for (const u of [-80, -101]) pilar(u, 0.79, 7.6); for (const u of [156, 171, 189, 204]) pilar(u, 0.8, 10.5);
  for (const [u, y] of [[242.5, 8.8], [247.5, 8.8], [220.5, 9.8], [227.5, 9.8]]) o.casco([-1, 1].flatMap((d): P3[] => [E(u + d, 0.84, y), E(u + d, 0.975, y), E(u + d, 0.975, y - 2.8), E(u + d, 0.945, y - 2.8)]), 'pieza');

  // ── lo que se usa abajo: los lastres en su burro, la soga adujada y los barriles de aire ──
  { const [x, , z] = E(-38, 0.76); for (const d of [-2.4, 2.4]) o.prisma(x + d, 1, z, 0.4, 2, 0.4, 0.5, 2.6, 'viga'); o.caja(x, 3.3, z, 5.6, 0.3, 0.3, 'viga'); for (const d of [-1.5, 0, 1.5]) { o.caja(x + d, 2.7, z, 0.12, 0.7, 0.12, 'viga'); cono(o, x + d, z, 1.5, 2.5, 0.52, 0.4, 8, 'pieza'); cono(o, x + d, z, 2.5, 2.8, 0.4, 0.12, 8, 'pieza'); } }
  { const [x, , z] = E(27, 0.78); aro(o, x, z, 1, 1.45, 0.7, 1.6, 0.7, 1.6, 12, 'viga'); aro(o, x, z, 1.45, 1.85, 0.75, 1.45, 0.75, 1.45, 12, 'pieza'); }
  for (const [u, f] of [[-88, 0.9], [-94, 0.9], [-91, 0.83], [86, 0.9], [93, 0.9]]) { const [x, , z] = E(u, f); tonel(o, x, 1, z); }
  o.viento(...((): [number, number, number] => { const [x, , z] = E(-60, 0.82); return [x, 1.1, z]; })(), 3.6, 11, 3.6, 14.5);
  o.riel('cadena', [E(106, 0.68, 7), P(118, 15.4, 9), P(140, 15.6, 11.4), P(160, 16.4, 12.8), P(174, 19.6, 12.6)]);
  o.ancla(E(60, 0.6, 19), E(-60, 0.6, 19), E(150, 0.6, 20));
  o.puesto('suelo', [5, 1, 7], [-14, 1, 12], [16, 1, 14], [-19, 1, 36], [19, 1, 36], E(90, 0.86, 5.4), E(-90, 0.86, 8.4), [-6, 11.4, 46]).puesto('percha', P(0, 11, 6.4), E(245, 0.9, 9.6), E(224, 0.9, 10.6)).puesto('aire', P(70, 14, 12), P(-60, 14, 13), P(165, 12, 15));
  o.disco('tiempo', [0, 5.6, C], P(-40, 11, 7.8)).disco('vida', [0, -2.8, C + 5]);
  const r: P3[] = [[0, 1, 2], E(20, 0.72, 1), E(31, 0.86, 1)]; for (let i = 1; i < 11; i += 3) r.push(E(35.9 + i * 3.8, 0.87, 1.4 + i * 0.4)); r.push(E(88, 0.84, 5.4), [-21, 5.6, C], [-11, 6.4, C]); for (const u of [68, 45, 22, 0, -22, -45, -68]) r.push(P(u, 11, 6.4)); r.push([11, 6.4, C], [22, 8.3, C], E(-100, 0.86, 8.4), E(245, 0.88, 9.6), E(224, 0.88, 10.6), E(204, 0.86, 11.4), E(190, 0.88, 11.4), [0, 11.4, 48.5]);
  return o.cierra().ruta(...r);
}

export const SALAS: Ficha[] = [{ id: 'faro', regiones: ['temple', 'viento'], hacer: faro }, { id: 'arrecife', regiones: ['temple'], hacer: arrecife }, { id: 'puerto', regiones: ['temple'], hacer: puerto }, { id: 'clepsidra', regiones: ['temple', 'filo'], hacer: clepsidra }, { id: 'campanaBuzo', regiones: ['temple'], hacer: campanaBuzo }];
export const NOMBRES: Record<string, string> = { faro: 'GUIDING LIGHT', arrecife: 'REEF KNOT', puerto: 'SAFE HARBOR', clepsidra: 'BORROWED TIME', campanaBuzo: 'DIVING BELL' };
