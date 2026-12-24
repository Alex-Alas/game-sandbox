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

export const SALAS: Ficha[] = [{ id: 'faro', regiones: ['temple', 'viento'], hacer: faro }, { id: 'arrecife', regiones: ['temple'], hacer: arrecife }];
export const NOMBRES: Record<string, string> = { faro: 'GUIDING LIGHT', arrecife: 'REEF KNOT' };
