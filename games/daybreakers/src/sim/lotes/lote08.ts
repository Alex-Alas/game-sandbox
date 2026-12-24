import type { Ficha } from '../tramos.ts';
import { Obra } from '../obra.ts';
import { cuna, losa, recinto } from '../formas.ts';
import { borde, cornisa, rebote } from '../fuera.ts';

type P2 = [number, number]; type P3 = [number, number, number];
type Piedra = 'pieza' | 'viga' | 'piso' | 'muro';

/** Tronco de cono de `n` lados entre dos alturas: la pieza torneada de todo. */
const torno = (o: Obra, x: number, z: number, y0: number, r0: number, y1: number, r1: number, mat: Piedra = 'pieza', n = 10): void => {
  const ps: P3[] = [];
  for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * Math.PI * 2; ps.push([x + Math.sin(a) * r0, y0, z + Math.cos(a) * r0], [x + Math.sin(a) * r1, y1, z + Math.cos(a) * r1]); }
  o.casco(ps, mat);
};

/* ------------------------------------------------------------------ PAPER TRAIL */

/** Un tomo acostado: dos tapas que sobresalen, las hojas metidas hacia adentro, el lomo redondo y su nervio. `yaw` 0: lomo al oeste. */
function tomo(o: Obra, x: number, y: number, z: number, a: number, h: number, l: number, yaw: number): void {
  const c = Math.cos(yaw), s = Math.sin(yaw), en = (u: number, v: number, w: number): P3 => [x + u * c + w * s, v, z - u * s + w * c];
  for (const y0 of [y, y + h - 0.22]) { const [px, , pz] = en(0.2, 0, 0); o.girada(px, y0 + 0.11, pz, a - 0.4, 0.22, l, yaw, 0, 'viga'); }
  { const [px, , pz] = en(0.05, 0, 0); o.girada(px, y + h / 2, pz, a - 1.1, h - 0.44, l - 0.8, yaw, 0, 'pieza'); }
  const lomo = (r: number, w0: number, w1: number, mat: Piedra): void => { const q: P3[] = []; for (const w of [w0, w1]) for (let k = 0; k <= 4; k++) { const t = (k / 4) * Math.PI, v = y + h / 2 - Math.cos(t) * (h / 2 + r), u = -a / 2 + 0.42 - Math.sin(t) * (0.55 + r); q.push(en(u, v, w)); } o.casco(q, mat); };
  lomo(0, -l / 2, l / 2, 'viga'); lomo(0.07, -l * 0.27, -l * 0.27 + 0.3, 'pieza');
}

/** La cajonera contra un muro: cuerpo, zócalo, cornisa y los frentes cerrados. `s` 1 mira al oeste; -1, al este. */
function cajonera(o: Obra, s: number, abiertos: [number, number][]): void {
  o.caja(s * 27.5, 1, 38, 3, 10.4, 22, 'viga');
  o.caja(s * 27.3, 11.4, 38, 3.4, 0.6, 22.8, 'pieza');
  o.caja(s * 25.9, 1, 38, 0.2, 0.3, 22.4, 'pieza');
  for (const z of [27.15, 32.5, 37.5, 42.5, 48.85]) o.caja(s * 25.9, 1.3, z, 0.2, 10.1, 0.3, 'pieza');
  const filas = [[2.6, 4.6], [4.8, 6.8], [7, 9], [9.2, 11.2]];
  [30, 35, 40, 45].forEach((z, i) => filas.forEach(([a, b], k) => {
    if (abiertos.some(([ci, fi]) => ci === i && fi === k)) return;
    o.caja(s * 25.86, a, z, 0.28, b - a, 4.3, 'viga');
    o.caja(s * 25.6, (a + b) / 2 - 0.14, z, 0.24, 0.28, 1.5, 'pieza');
  }));
}

/** Un cajón sacado, abierto por arriba: se camina adentro. `y` es donde se pisa. */
function cajon(o: Obra, s: number, z: number, y: number): void {
  o.caja(s * 23.9, y - 0.45, z, 4.2, 0.45, 4.3, 'viga');
  for (const k of [-1, 1]) o.caja(s * 24.05, y, z + k * 2, 3.9, 0.45, 0.3, 'viga');
  o.caja(s * 21.65, y - 0.6, z, 0.34, 1.2, 4.6, 'viga');
  o.caja(s * 21.36, y - 0.14, z, 0.24, 0.3, 1.6, 'pieza');
  // la ménsula que lo aguanta contra el mueble
  o.casco([[s * 26, y - 1.9, z - 0.5], [s * 26, y - 1.9, z + 0.5], [s * 26, y - 0.45, z - 0.5], [s * 26, y - 0.45, z + 0.5], [s * 22.8, y - 0.45, z - 0.5], [s * 22.8, y - 0.45, z + 0.5]], 'pieza');
}

/** El atril con el libro mayor abierto: pie torneado, tablero en declive y las dos hojas combadas desde el lomo. */
function atril(o: Obra, x: number, z: number): void {
  torno(o, x, z, 1, 1.7, 1.45, 1.6, 'viga', 8); torno(o, x, z, 1.45, 0.65, 2.3, 0.4, 'pieza', 8); torno(o, x, z, 2.3, 0.4, 3.3, 0.7, 'pieza', 8);
  const y = (dz: number): number => 3.7 + dz * 0.42;
  const hoja = (x0: number, x1: number, a0: number, a1: number, g0: number, g1: number, dz: number, mat: Piedra): void => { const q: P3[] = []; for (const [u, a, g] of [[x0, a0, g0], [x1, a1, g1]]) for (const k of [-1, 1]) q.push([x + u, y(k * dz) + a, z + k * dz], [x + u, y(k * dz) + a + g, z + k * dz]); o.casco(q, mat); };
  hoja(-2.3, 2.3, -0.3, -0.3, 0.3, 0.3, 1.5, 'viga');
  o.caja(x, y(-1.5) - 0.3, z - 1.62, 4.6, 0.65, 0.24, 'viga');
  for (const s of [-1, 1]) { hoja(0, s * 0.55, 0, 0, 0.25, 0.62, 1.25, 'piso'); hoja(s * 0.55, s * 2.05, 0, 0, 0.62, 0.3, 1.25, 'piso'); for (let k = 0; k < 4; k++) { const dz = -0.8 + k * 0.5; o.caja(x + s * 1.25, y(dz) + 0.44, z + dz, 1.1, 0.12, 0.13, 'pieza'); } }
}

/** El estante de legajos contra un muro al sesgo del tronco: tres repisas que suben, con los libros parados atrás y lugar para pasar adelante. */
function estante(o: Obra, s: number): void {
  const L = Math.hypot(10, 14), tx = (10 * s) / L, tz = 14 / L, nx = (-14 * s) / L, nz = 10 / L, yaw = Math.atan2(10 * s, 14);
  const pon = (u: number, w: number, y: number, fondo: number, alto: number, largo: number, mat: Piedra): void => { o.girada(20 * s + tx * u + nx * w, y + alto / 2, 6 + tz * u + nz * w, fondo, alto, largo, yaw, 0, mat); };
  const tramos = [[1.4, 6.4, 3.6], [6.4, 11.2, 6.2], [11.2, 16, 9]];
  // el mueble entero, del piso a la cornisa: montantes, cuatro estantes llenos de legajos y, delante, las tres repisas que se pisan
  for (const u of [1.4, 6.4, 11.2, 16]) pon(u, 1.75, 1, 1.7, 10.2, 0.45, 'pieza');
  pon(8.7, 1.8, 11.2, 1.9, 0.5, 15.4, 'pieza');
  for (const [a, b, top] of tramos) {
    const u = (a + b) / 2;
    pon(u, 2.95, top - 0.35, 2.1, 0.35, b - a - 0.5, 'viga');
    for (let n = 0; n < 4; n++) {
      const base = 1 + n * 2.6;
      if (n) pon(u, 1.35, base - 0.25, 1, 0.25, b - a - 0.45, 'pieza');
      let v = a + 0.3, k = Math.round(a) + n * 3;
      while (v < b - 1.1) { const g = [1, 1.5, 1.15, 1.75][k % 4], h = [2.2, 1.8, 2.3, 2, 1.65][k % 5]; if (v + g > b - 0.2) break; if (k % 7 !== 3) pon(v + g / 2, 1.55, base, 1.3, h, g - 0.16, k % 5 === 1 ? 'piso' : 'viga'); v += g; k++; }
    }
  }
}

/** PAPER TRAIL: tres naves de archivo que se juntan bajo un sello colosal, colgado sobre el pliego que acaba de lacrar. */
export function archivo(): Obra {
  const o = new Obra('archivo', 'sala'), H = 30, ps: P2[] = [[-7, 0], [7, 0], [20, 6], [30, 20], [30, 50], [24, 56], [15, 56], [14, 30], [9, 25], [9, 62], [-9, 62], [-9, 25], [-14, 30], [-15, 56], [-24, 56], [-30, 50], [-30, 20], [-20, 6]];
  recinto(o, ps, 0, H, [[0, 1, 6.5], [9, 13, 18.5], [15, 12, 19, 9]]);
  o.d.entradas[0].p.y = 1; o.d.quiebra = true; o.salida(0, 13, 62);

  // piso y techo por pedazos: el tronco, las tres naves y las cuñas entre ellas
  const paño = (pts: P2[], y: number): void => cuna(o, pts.map(([x, z]): P3 => [x, y, z]), 1);
  for (const y of [1, H]) {
    paño([[-7, 0], [7, 0], [20, 6], [30, 20], [30, 26], [-30, 26], [-30, 20], [-20, 6]], y);
    paño([[-9, 26], [9, 26], [9, 62], [-9, 62]], y);
    for (const s of [-1, 1]) paño([[9 * s, 26], [14 * s, 26], [14 * s, 30]], y);
  }
  for (const s of [-1, 1]) {
    paño([[14 * s, 26], [30 * s, 26], [30 * s, 50], [24 * s, 56], [15 * s, 56], [14 * s, 30]], 1);
    // las naves de los costados tienen claraboya
    paño([[14 * s, 26], [30 * s, 26], [30 * s, 33], [14.1 * s, 33]], H);
    paño([[14.6 * s, 47], [30 * s, 47], [30 * s, 50], [24 * s, 56], [15 * s, 56]], H);
    paño([[14.1 * s, 33], [18.5 * s, 33], [18.5 * s, 47], [14.6 * s, 47]], H);
    paño([[26 * s, 33], [30 * s, 33], [30 * s, 47], [26 * s, 47]], H);
    for (const z of [37.5, 42.5]) o.caja(s * 22.25, H - 0.9, z, 7.7, 0.7, 0.6, 'viga');
  }
  for (const [z, w] of [[8, 45], [24, 58]]) o.caja(0, H - 1.9, z, w, 0.9, 1, 'viga');

  // EL SELLO: matriz ancha, virola, mango abalaustrado y pomo, colgado de cuatro cadenas
  torno(o, 0, 15, 8, 3.5, 8.45, 3.7, 'pieza', 12);
  torno(o, 0, 15, 8.45, 3.7, 9.2, 3.7, 'pieza', 12);
  torno(o, 0, 15, 9.2, 2.3, 9.75, 1.9, 'viga', 12);
  torno(o, 0, 15, 9.75, 1.1, 11.2, 0.8, 'piso');
  torno(o, 0, 15, 11.2, 0.8, 12.5, 1.85, 'viga');
  torno(o, 0, 15, 12.5, 1.85, 13.9, 1.7, 'viga');
  torno(o, 0, 15, 13.9, 1.7, 14.7, 0.7, 'viga');
  torno(o, 0, 15, 14.7, 0.95, 15.15, 0.95, 'pieza');
  torno(o, 0, 15, 15.15, 0.7, 15.6, 0.25, 'pieza');
  for (const [x, z] of [[-2.5, 12.5], [2.5, 12.5], [-2.5, 17.5], [2.5, 17.5]]) { o.adorno('cadena', x, 9.2, z, 0, H - 10.2, 0); o.caja(x, 9.2, z, 0.5, 0.25, 0.5, 'viga'); }
  // el escudo en la cara de abajo: una estrella de ocho puntas en relieve
  for (let k = 0; k < 4; k++) o.girada(0, 7.86 - k * 0.012, 15, 0.55, 0.3, 5.4, (k * Math.PI) / 4, 0, 'viga');
  torno(o, 0, 15, 7.55, 0.9, 7.9, 1.1, 'pieza', 8);

  // el pliego en el piso, con sus renglones, las puntas enrolladas y el lacre todavía al rojo
  o.caja(0, 1, 15, 11, 0.16, 13, 'pieza');
  for (const z of [9.9, 11, 19, 20.1]) o.caja(z > 19.5 ? -1.6 : 0, 1.16, z, z > 19.5 ? 5.6 : 8.8, 0.04, 0.32, 'viga');
  for (const z of [8.1, 21.9]) { const l: P3[] = []; for (const x of [-5.9, 5.9]) for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; l.push([x, 1.62 + Math.sin(a) * 0.62, z + Math.cos(a) * 0.62]); } o.casco(l, 'pieza'); for (const s of [-1, 1]) o.caja(s * 6.15, 1.2, z, 0.5, 0.84, 0.84, 'viga'); }
  o.adorno('brasa', 0, 1.22, 15, 4.6, 0.1, 2.6, 0, 'horno').adorno('brasa', 0, 1.215, 15, 2.6, 0.1, 4.6, 0, 'horno').adorno('brasa', 0.2, 1.21, 15, 3.8, 0.1, 3.8, 0, 'horno');
  for (let k = 0; k < 4; k++) o.girada(0, 1.3 + k * 0.006, 15, 0.3, 0.06, 2.8, (k * Math.PI) / 4, 0, 'viga');

  // nave este: la cajonera con los cajones abiertos en escalera; nave oeste: otra, cerrada, detrás de las pilas de tomos
  cajonera(o, 1, [[3, 0], [2, 1], [1, 2], [0, 3]]);
  cajon(o, 1, 45, 3.2); cajon(o, 1, 40, 5.4); cajon(o, 1, 35, 7.6); cajon(o, 1, 30, 9.8);
  cajonera(o, -1, [[1, 3]]);
  cajon(o, -1, 35, 10);
  const pila = (x: number, z: number, alto: number, giro: number): void => {
    const n = Math.max(1, Math.round(alto / 1.4)), h = alto / n;
    for (let i = 0; i < n; i++) { const k = (i * 5 + Math.round(alto)) % 4; tomo(o, x + (k - 1.5) * 0.14, 1 + i * h, z + ((i % 3) - 1) * 0.12, i === n - 1 ? 5 : 5.4 - k * 0.2, h, i === n - 1 ? 4.4 : 4.6 + k * 0.12, giro + (i === n - 1 ? 0 : (k - 1.5) * 0.09)); }
  };
  pila(-19, 45, 2.2, Math.PI + 0.1); pila(-19.5, 39, 4.4, Math.PI - 0.12); pila(-19, 33, 6.6, Math.PI + 0.08); pila(-21, 29, 9, Math.PI - 0.06);

  for (const s of [-1, 1]) estante(o, s);

  // los descansos de arriba y la pasarela que cruza las tres naves
  for (const s of [-1, 1]) {
    o.caja(s * 26.5, 11.4, 23.7, 5, 0.6, 5.6, 'viga');
    o.casco([[s * 29, 8.2, 22.5], [s * 29, 8.2, 25.5], [s * 29, 11.4, 22.5], [s * 29, 11.4, 25.5], [s * 25, 11.4, 22.5], [s * 25, 11.4, 25.5]], 'pieza');
  }
  o.losa(0, 12, 22.8, 48, 3.4, 0.6, 'viga');
  for (const x of [-21, -13, -6, 6, 13, 21]) for (const z of [21.35, 24.25]) o.adorno('cadena', x, 12, z, 0, H - 13, 0);
  o.rampa(0, 12, 24.5, 0, 13, 52, 3.6, 0.6, 'viga');
  for (const z of [31, 40, 48]) for (const s of [-1, 1]) o.adorno('cadena', s * 1.6, 12 + (z - 24.5) / 27.5, z, 0, H - 14, 0);
  // la galería de salida, apoyada en dos pilares de legajos
  o.losa(0, 13, 56.5, 16, 9, 0.8, 'viga');
  for (const s of [-1, 1]) {
    o.caja(s * 6.4, 1, 54, 2.6, 10.6, 2.6, 'pieza');
    o.prisma(s * 6.4, 11.6, 54, 2.6, 2.6, 3.2, 3.6, 0.6, 'viga');
    for (const y of [1, 4.4, 7.8]) o.prisma(s * 6.4, y, 54, 3.1, 3.1, 2.7, 2.7, 0.5, 'viga');
    o.caja(s * 5, 13, 52.3, 6, 0.9, 0.35, 'pieza');
  }

  // en la nave del medio: el tintero con su pluma y la vela del archivista
  torno(o, -4.2, 38, 1, 2.3, 2.6, 2.5, 'pieza', 8); torno(o, -4.2, 38, 2.6, 2.5, 3.6, 1.2, 'pieza', 8); torno(o, -4.2, 38, 3.6, 1, 4.1, 1, 'viga', 8); torno(o, -4.2, 38, 4.1, 1.35, 4.5, 1.35, 'pieza', 8);
  { // la pluma: el cañón inclinado y las barbas a los dos lados, con sus muescas, angostándose hacia la punta
    const p = (t: number): P3 => [-4.2 - 0.3 * t, 3.9 + 0.9 * t, 38 + 0.32 * t];
    const paleta = (t0: number, t1: number, w0: number, w1: number, g: number, mat: Piedra, lado = 0): void => { const q: P3[] = []; for (const [t, w] of [[t0, w0], [t1, w1]]) { const [x, y, z] = p(t); for (const i of lado ? [0, lado] : [-1, 1]) for (const k of [-1, 1]) q.push([x + i * w, y + i * w * 0.34, z + k * g]); } o.casco(q, mat); };
    paleta(0, 7.4, 0.17, 0.05, 0.15, 'pieza');
    for (const l of [-1, 1]) { const c = l > 0 ? 0 : 0.35; paleta(2 + c, 3.7 + c, 0.55, 1.7, 0.07, 'viga', l); paleta(4 + c, 5.7 + c * 0.5, 1.15, 1.55, 0.07, 'viga', l); paleta(5.95 + c * 0.5, 7.9, 1.35, 0.06, 0.07, 'viga', l); }
  }
  atril(o, 4.6, 45);
  // azul para correr por dentro de la nave del medio, y el tiro al fondo de las naves laterales
  for (const s of [-1, 1]) o.correr(s * 7.75, 3.4, 40, 15, 4.6);
  o.viento(20.5, 1, 52, 4.4, 14, 4.4, 14).viento(-20.5, 1, 52, 4.4, 14, 4.4, 14);
  // y la ventana del oeste, con su cornisa y el tambor abajo
  { const b = borde(ps, 15, 0.5); cornisa(o, b.x, 12, b.z, b.n, 6); rebote(o, ps, 15, 0.5, 5, 'carta'); }

  o.riel('cadena', [[-19, 11.8, 20.2], [-12, 11.1, 18.6], [-7, 10, 16.5], [-3.2, 9.3, 15.6]]);
  o.puesto('suelo', [-10, 1, 12], [10, 1, 16], [0, 1, 32], [21, 1, 30], [-25, 1, 50], [0, 13, 57], [-20, 12, 22.8], [20, 12, 22.8])
    .puesto('percha', [26.5, 12, 36], [0, 9.2, 17.6], [-21, 10, 29])
    .puesto('aire', [-12, 17, 14], [20, 17, 40], [0, 19, 46])
    .ancla([0, 22, 30], [-6.5, 22, 38], [6.5, 22, 38]).disco('tiempo', [0, 10.6, 17.7], [-26.5, 13.2, 36]).disco('vida', [23, 2.2, 52]);
  return o.cierra().ruta([0, 1, 2], [6, 1, 7], [17, 1, 18], [20, 1, 30], [20, 1, 45], [23.5, 3.2, 45], [23.5, 5.4, 40], [23.5, 7.6, 35], [23.5, 9.8, 30], [27, 12, 28], [26, 12, 23], [14, 12, 22.8], [1, 12, 22.8], [0, 12.2, 29], [0, 12.6, 41], [0, 13, 53], [0, 13, 60]);
}

/* ------------------------------------------------------------------ SWING SHIFT */

/** Lugar contra el lado `i` de una planta: `u` metros desde su primera esquina y `w` hacia adentro. */
function junto(ps: P2[], i: number, u: number, w: number): { x: number; z: number; yaw: number } {
  const p = ps[i], q = ps[(i + 1) % ps.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / l, tz = (q[1] - p[1]) / l, n = borde(ps, i, 0.5).n;
  return { x: p[0] + tx * u - n[0] * w, z: p[1] + tz * u - n[1] * w, yaw: Math.atan2(tx, tz) };
}
/** Repisa de tablones sobre dos ménsulas de piedra, corrida a lo largo de un muro. */
function repisa(o: Obra, ps: P2[], i: number, u0: number, u1: number, y: number, ancho = 3.8): void {
  const c = junto(ps, i, (u0 + u1) / 2, 0.9 + ancho / 2);
  o.girada(c.x, y - 0.3, c.z, ancho, 0.6, u1 - u0, c.yaw, 0, 'viga');
  for (const u of [u0 + 0.8, u1 - 0.8]) {
    const q: P3[] = [];
    for (const d of [-0.35, 0.35]) for (const [w, h] of [[0.9, 0.6], [0.9, 3], [1.5, 2.6], [0.9 + ancho * 0.85, 0.95], [0.9 + ancho * 0.85, 0.6]]) { const a = junto(ps, i, u + d, w); q.push([a.x, y - h, a.z]); }
    o.casco(q, 'pieza');
  }
}

/** La esfera del reloj, de canto a la sala: disco, aro, las doce horas en las dos caras y las agujas marcando las diez y diez. */
function esfera(o: Obra, x: number, y: number, z: number, r: number): void {
  const gajo = (a0: number, a1: number, r0: number, r1: number, g: number, mat: Piedra): void => { const q: P3[] = []; for (const a of [a0, a1]) for (const d of [r0, r1]) for (const k of [-g, g]) q.push([x + Math.sin(a) * d, y + Math.cos(a) * d, z + k]); o.casco(q, mat); };
  const N = 16, T = (Math.PI * 2) / N;
  for (let k = 0; k < N; k++) { gajo(k * T, (k + 1) * T, 0.01, r, 0.55, 'piso'); gajo(k * T, (k + 1) * T, r - 0.05, r + 0.75, 0.95, 'viga'); gajo(k * T, (k + 1) * T, r * 0.56, r * 0.62, 0.66, 'pieza'); }
  /** Una barra en el plano de la esfera, del radio r0 al r1 en el ángulo `a`, corrida `lado` de su eje. */
  const barra = (a: number, r0: number, r1: number, w0: number, w1: number, lado: number, z0: number, z1: number, mat: Piedra): void => { const q: P3[] = [], sx = Math.sin(a), sy = Math.cos(a); for (const [d, w] of [[r0, w0], [r1, w1]]) for (const k of [-1, 1]) for (const h of [z0, z1]) q.push([x + sx * d + sy * (lado + k * w), y + sy * d - sx * (lado + k * w), z + h]); o.casco(q, mat); };
  for (let h = 0; h < 12; h++) for (const [z0, z1] of [[-0.78, -0.5], [0.5, 0.78]]) { const a = (h * Math.PI) / 6; for (const l of h % 3 ? [0] : [-0.34, 0.34]) barra(a, r * 0.68, r * 0.9, 0.17, 0.22, l, z0, z1, 'viga'); }
  for (const [z0, z1, z2] of [[-1.02, -0.72, -1.22], [1.02, 0.72, 1.22]]) {
    barra(-Math.PI / 3, -0.9, r * 0.45, 0.34, 0.22, 0, z0, z1, 'viga'); barra(-Math.PI / 3, r * 0.45, r * 0.56, 0.6, 0.02, 0, z0, z1, 'viga');
    barra(Math.PI / 3, -1.4, r * 0.74, 0.24, 0.13, 0, z0 * 1.12, z1 * 1.12, 'viga'); barra(Math.PI / 3, r * 0.74, r * 0.88, 0.45, 0.02, 0, z0 * 1.12, z1 * 1.12, 'viga');
    const q: P3[] = []; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; q.push([x + Math.sin(a) * 0.8, y + Math.cos(a) * 0.8, z + z1 * 0.5], [x + Math.sin(a) * 0.5, y + Math.cos(a) * 0.5, z + z2 * 1.12]); } o.casco(q, 'pieza');
  }
}

/** Una rueda dentada de pie contra un muro que mira a +Z: llanta, rayos, maza y dientes. */
function engranaje(o: Obra, x: number, y: number, z: number, r: number, plano: 'muro' | 'piso' = 'muro'): void {
  const en = (a: number, d: number, k: number): P3 => (plano === 'muro' ? [x + Math.sin(a) * d, y + Math.cos(a) * d, z + k] : [x + Math.sin(a) * d, y + k, z + Math.cos(a) * d]);
  const gajo = (a0: number, a1: number, r0: number, r1: number, k0: number, k1: number, mat: Piedra): void => { const q: P3[] = []; for (const a of [a0, a1]) for (const d of [r0, r1]) for (const k of [k0, k1]) q.push(en(a, d, k)); o.casco(q, mat); };
  const T = (Math.PI * 2) / 12;
  for (let k = 0; k < 12; k++) { gajo(k * T, (k + 1) * T, r * 0.7, r, 0, 0.8, 'viga'); gajo(k * T + T * 0.22, k * T + T * 0.78, r - 0.05, r * 1.2, 0.08, 0.72, 'viga'); gajo(k * T, (k + 1) * T, 0.01, r * 0.24, 0, 1.1, 'pieza'); }
  for (let k = 0; k < 6; k++) { const a = k * T * 2 + T / 2, d = 0.3 / r; gajo(a - d * 3, a + d * 3, r * 0.2, r * 0.22, 0.12, 0.66, 'viga'); const q: P3[] = []; for (const [rr, w] of [[r * 0.2, 0.34], [r * 0.72, 0.26]]) for (const s of [-1, 1]) for (const h of [0.14, 0.64]) q.push(en(a + Math.atan2(s * w, rr), Math.hypot(rr, w), h)); o.casco(q, 'viga'); }
}

/** Una pesa de reloj colgada de su cadena: caño largo y liso, dos virolas, punta abajo y la tapa donde se pisa. */
function pesa(o: Obra, x: number, z: number, top: number, r: number, H: number, largo = 6): void {
  const y = top - largo;
  torno(o, x, z, top - 0.45, r, top, r, 'viga');
  torno(o, x, z, top - 1, r * 0.66, top - 0.45, r * 0.8, 'viga');
  torno(o, x, z, y + 1, r * 0.66, top - 1, r * 0.66, 'pieza');
  torno(o, x, z, y + 0.55, r * 0.8, y + 1, r * 0.8, 'viga');
  torno(o, x, z, y, r * 0.2, y + 0.55, r * 0.7, 'pieza');
  o.caja(x, top, z, 0.7, 0.3, 0.7, 'viga').adorno('cadena', x, top + 0.2, z, 0, H - 1 - top, 0);
}

/** SWING SHIFT: el pozo del reloj de la torre. Se sube por repisas pegadas al rombo hasta la viga de donde cuelga la esfera, y se cruza por encima. */
export function pendulos(): Obra {
  const o = new Obra('pendulos', 'pozo'), H = 45, ps: P2[] = [[-5, 0], [5, 0], [24, 22], [24, 30], [5, 52], [-5, 52], [-24, 30], [-24, 22]], C: P2 = [0, 26];
  recinto(o, ps, 0, H, [[0, 1, 6.5], [4, 32, 37.5], [2, 33, 41, 4], [6, 16, 23, 5]]);
  o.d.entradas[0].p.y = 1; o.salida(0, 32, 52);
  losa(o, ps, C, 1, 1); losa(o, ps, C, H, 1, 0.45);

  // el reloj: la viga maestra, la esfera colgada de ella y su péndulo
  o.caja(0, 31, 30, 46.4, 1, 2.4, 'viga');
  for (const s of [-1, 1]) { o.casco([[s * 23.2, 26.5, 29], [s * 23.2, 26.5, 31], [s * 23.2, 31, 29], [s * 23.2, 31, 31], [s * 18.5, 31, 29], [s * 18.5, 31, 31]], 'pieza'); o.caja(s * 5.4, 28.4, 30, 0.7, 2.7, 2.1, 'viga'); }
  esfera(o, 0, 24, 30, 6.2);
  o.caja(0, 16.6, 29.2, 1.2, 1.4, 1.4, 'viga').cuchilla(0, 16.9, 28, 'z', 9.6, 1.25, 0, 0.75);
  o.caja(0, 16.4, 28.4, 0.6, 1, 1.2, 'pieza');
  // otros dos péndulos, cada uno de su viga
  o.caja(0, 18.6, 44, 23.6, 0.9, 1.2, 'viga').cuchilla(0, 18.4, 44, 'z', 8.6, 1.5, 0.45, 0.8);
  o.caja(0, 42.4, 39, 33, 1, 1.4, 'viga').cuchilla(0, 42.2, 39, 'z', 9.2, 1.1, 0.2, 0.6);

  // la subida: por el este, vuelta por el norte y hasta la viga por el oeste
  const E: [number, number, number, number][] = [[1, 8, 13, 3.6], [1, 15.5, 20.5, 6.2], [1, 23, 28.6, 8.8], [2, 0.4, 7.6, 11.4], [3, 3, 9, 14], [3, 11.5, 17, 16.6], [3, 19.5, 26.5, 19.2], [4, 1.2, 8.8, 20.4], [5, 2.5, 9, 22], [5, 11.5, 17.5, 24.5], [5, 20, 27, 27.1], [6, 1.8, 7.6, 29.6]];
  for (const [i, a, b, y] of E) repisa(o, ps, i, a, b, y, i === 4 ? 3 : 3.8);
  // y otra entrada por el oeste, hasta media altura
  for (const [i, a, b, y] of [[7, 16, 21, 3.6], [7, 8.5, 13.5, 6.2], [7, 0.8, 6, 8.8], [6, 1, 7.6, 11.4]]) repisa(o, ps, i, a, b, y);

  // arriba: el puente desde la viga y la galería de salida
  o.losa(0, 32, 38.6, 3, 14.8, 0.6, 'viga'); for (const z of [34, 42.6]) for (const s of [-1, 1]) o.adorno('cadena', s * 1.3, 32, z, 0, H - 33, 0);
  o.losa(0, 32, 48.8, 14, 5.6, 0.8, 'viga');
  for (const s of [-1, 1]) o.casco([[s * 4.6, 27.5, 51.2], [s * 5.8, 27.5, 51.2], [s * 4.6, 31.2, 51.2], [s * 5.8, 31.2, 51.2], [s * 4.6, 31.2, 46.6], [s * 5.8, 31.2, 46.6]], 'pieza');

  // las pesas
  pesa(o, -10, 35, 8, 2.1, H); pesa(o, -14, 40, 10.6, 1.9, H); pesa(o, 11, 36, 6.4, 2.2, H, 4.6); pesa(o, -13, 17, 14.5, 1.9, H, 8);
  // abajo: la rueda caída, el tambor de la cuerda con su manivela, y la rueda grande sobre la puerta
  engranaje(o, -11, 1, 24, 4.2, 'piso');
  for (const z of [19.6, 28.4]) o.caja(13, 1, z, 3, 2.6, 0.8, 'viga');
  { const rollo = (z0: number, z1: number, r: number, mat: Piedra): void => { const q: P3[] = []; for (const z of [z0, z1]) for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; q.push([13 + Math.sin(a) * r, 3.1 + Math.cos(a) * r, z]); } o.casco(q, mat); }; rollo(20, 28, 1.3, 'pieza'); for (const z of [20.4, 27]) rollo(z, z + 0.6, 1.75, 'viga'); rollo(18.6, 29.4, 0.3, 'viga'); }
  o.caja(13, 2.9, 18.3, 0.35, 2.3, 0.35, 'viga').caja(13, 4.9, 17.6, 0.35, 0.35, 1.4, 'pieza').adorno('cadena', 13, 4.4, 24, 0, H - 5.4, 0);
  engranaje(o, 0, 13, 0.9, 3.6);

  o.barra(-6, 15, 13, 4).barra(8, 22.6, 36, 4, 0);
  o.viento(0, 1, 47, 4.4, 17, 4.4, 14);
  o.riel('filo', [[7, 19.4, 43], [10.5, 22.5, 39], [10, 26.5, 35], [7, 31.4, 33.8], [3.4, 32.4, 31.4]]);
  const en = (i: number, u: number, y: number, w = 3): P3 => { const c = junto(ps, i, u, w); return [c.x, y, c.z]; };
  o.puesto('suelo', [-6, 1, 14], [6, 1, 18], [-6, 1, 40], [7, 1, 42], en(3, 6, 14), [0, 32, 49])
    .puesto('percha', en(2, 4, 11.4), en(5, 14, 24.5), [-11.9, 14.5, 17.4], [12.4, 6.4, 36.4])
    .puesto('aire', [-10, 14, 30], [10, 22, 18], [0, 36, 20])
    .ancla([-9, 36, 22], [10, 28, 22], [8, 37, 44]).disco('tiempo', [0, 33.2, 30], [-12.8, 11.8, 40.6]).disco('vida', en(2, 4, 12.6));
  return o.ruta([0, 1, 2], [4, 1, 7], en(1, 10.5, 3.6), en(1, 18, 6.2), en(1, 26, 8.8), en(2, 4, 11.4), en(3, 6, 14), en(3, 14, 16.6), en(3, 23, 19.2), en(4, 5, 20.4, 2.4), en(5, 5.5, 22), en(5, 14.5, 24.5), en(5, 23.5, 27.1), en(6, 4.5, 29.6), [-20, 32, 30], [-9, 32, 30], [0, 32, 31], [0, 32, 39], [0, 32, 48], [0, 32, 50.4]);
}

/* ------------------------------------------------------------------ NEEDLE POINT */

/** Una torre gótica que nace del abismo: fuste con lancetas, ménsulas, galería almenada donde se pelea y aguja con nervios y pináculos. */
function torreGotica(o: Obra, x: number, z: number, h: number, r: number, R: number, aguja: number, libres: [number, number][], campanario = false): void {
  const N = 8, A = (Math.PI * 2) / N, y0 = -22;
  torno(o, x, z, y0, r * 1.5, y0 + 9, r * 1.06, 'muro', N);
  torno(o, x, z, y0 + 9, r, h - 3.2, r * 0.92, 'muro', N);
  for (const y of [y0 + 9, h - 9.5]) torno(o, x, z, y, r * 1.14, y + 0.8, r * 1.14, 'pieza', N);
  torno(o, x, z, h - 3.2, r * 0.92, h - 0.6, R - 0.5, 'pieza', N);
  torno(o, x, z, h - 0.6, R, h, R, 'piso', N);
  // lancetas en cuatro caras: el vano hundido en sombra y su arco apuntado
  for (let k = 0; k < N; k += 2) {
    const a = k * A, n: P2 = [Math.sin(a), Math.cos(a)], t: P2 = [Math.cos(a), -Math.sin(a)], d = r * 0.94 * Math.cos(A / 2);
    const en = (u: number, y: number, w: number): P3 => [x + n[0] * (d + w) + t[0] * u, y, z + n[1] * (d + w) + t[1] * u];
    const placa = (ps: [number, number][], w0: number, w1: number, mat: Piedra): void => { o.casco(ps.flatMap(([u, y]): P3[] => [en(u, y, w0), en(u, y, w1)]), mat); };
    { const top = h - 4.6;
      placa([[-0.55, top - 3.6], [0.55, top - 3.6], [0.55, top - 1.1], [0, top], [-0.55, top - 1.1]], -0.3, 0.14, 'viga');
      for (const s of [-1, 1]) { placa([[s * 0.55, top - 3.6], [s * 0.85, top - 3.6], [s * 0.85, top - 1], [s * 0.55, top - 1.1]], -0.3, 0.42, 'pieza'); placa([[s * 0.55, top - 1.1], [s * 0.85, top - 1], [0, top + 0.5], [0, top]], -0.3, 0.42, 'pieza'); }
      placa([[-1, top - 4], [1, top - 4], [1, top - 3.6], [-1, top - 3.6]], -0.3, 0.6, 'pieza');
    }
  }
  // el parapeto: almenas en los lados por donde nadie pasa
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2 + A / 4;
    if (libres.some(([dx, dz]) => Math.cos(a - Math.atan2(dx, dz)) > 0.82)) continue;
    o.girada(x + Math.sin(a) * (R - 0.75), h + 0.45, z + Math.cos(a) * (R - 0.75), 1.1, 0.9, 0.55, a, 0, 'pieza');
  }
  // el cuerpo de arriba y la aguja
  const rr = R * 0.34;
  let base = h;
  if (campanario) {
    for (let k = 0; k < 4; k++) { const a = k * A * 2 + A; o.girada(x + Math.sin(a) * rr * 1.1, h + 2.4, z + Math.cos(a) * rr * 1.1, 0.8, 4.8, 0.8, a, 0, 'pieza'); }
    torno(o, x, z, h + 4.8, rr * 1.7, h + 5.5, rr * 1.7, 'pieza', N);
    o.caja(x, h + 4.4, z, rr * 2, 0.4, 0.4, 'viga');
    torno(o, x, z, h + 1.9, rr * 0.75, h + 3.3, rr * 0.5, 'viga', N); torno(o, x, z, h + 3.3, rr * 0.5, h + 4, rr * 0.28, 'viga', N); torno(o, x, z, h + 4, rr * 0.16, h + 4.6, rr * 0.16, 'pieza', 6);
    base = h + 5.5;
  } else {
    torno(o, x, z, h, rr * 1.2, h + 2.6, rr * 1.1, 'muro', N); torno(o, x, z, h + 2.6, rr * 1.45, h + 3.1, rr * 1.45, 'pieza', N);
    base = h + 3.1;
  }
  const top = base + aguja;
  torno(o, x, z, base, rr * 1.3, top, 0.12, 'viga', N);
  for (let k = 0; k < 4; k++) { const a = k * A * 2, px = x + Math.sin(a) * rr * 1.25, pz = z + Math.cos(a) * rr * 1.25; o.prisma(px, base - 0.1, pz, 0.6, 0.6, 0.5, 0.5, 1.3, 'pieza').prisma(px, base + 1.2, pz, 0.75, 0.75, 0.05, 0.05, 1.9, 'viga'); }
  for (const f of [0.28, 0.52]) torno(o, x, z, base + aguja * f, rr * 1.3 * (1 - f) + 0.22, base + aguja * f + 0.3, rr * 1.3 * (1 - f) + 0.16, 'pieza', N);
  torno(o, x, z, top - 0.5, 0.14, top, 0.45, 'pieza', 6); torno(o, x, z, top, 0.45, top + 0.6, 0.08, 'pieza', 6);
  o.caja(x, top + 0.5, z, 0.14, 1.4, 0.14, 'viga').caja(x, top + 1.3, z, 0.9, 0.16, 0.14, 'viga');
}

/** Una gárgola que sale del borde de la galería: lomo plano para pisar, alas recogidas a los lados, cabeza con cuernos y fauces abiertas. */
function gargola(o: Obra, x: number, y: number, z: number, dx: number, dz: number): void {
  const l = Math.hypot(dx, dz), f: P2 = [dx / l, dz / l], t: P2 = [f[1], -f[0]];
  const en = (u: number, v: number, w: number): P3 => [x + f[0] * w + t[0] * u, y + v, z + f[1] * w + t[1] * u];
  const bloque = (secc: [number, number, number, number][], mat: Piedra = 'pieza'): void => { o.casco(secc.flatMap(([w, a, v0, v1]): P3[] => [en(-a, v0, w), en(a, v0, w), en(-a, v1, w), en(a, v1, w)]), mat); };
  bloque([[-0.6, 1.1, -1.5, 0], [1.6, 1, -1.2, 0], [3.6, 0.75, -0.8, 0]]); // lomo
  bloque([[3.5, 0.5, -0.75, -0.1], [4.5, 0.38, -0.3, 0.45]]); // cuello
  bloque([[4.3, 0.55, -0.05, 0.85], [5.1, 0.48, 0.05, 0.75], [5.9, 0.2, 0.15, 0.5]]); // cráneo y hocico
  bloque([[4.4, 0.4, -0.55, -0.25], [5.6, 0.16, -0.65, -0.45]], 'viga'); // la quijada abierta
  for (const s of [-1, 1]) {
    o.casco([en(s * 0.25, 0.75, 4.4), en(s * 0.55, 0.75, 4.4), en(s * 0.4, 0.75, 4.75), en(s * 0.65, 1.75, 3.8), en(s * 0.55, 1.75, 3.8)], 'viga'); // cuerno
    // el ala: una sola membrana que nace en el lomo y se levanta hacia atrás, con el hueso del borde
    o.casco([en(s * 0.85, -0.55, 0.5), en(s * 0.85, -0.55, 3), en(s * 1.05, -0.55, 0.5), en(s * 2.5, 2.1, -0.4), en(s * 2.35, 2.1, -0.4), en(s * 1.05, -0.55, 3)], 'muro');
    o.casco([en(s * 0.95, -0.55, 2.7), en(s * 0.95, -0.55, 3.25), en(s * 1.25, -0.55, 3), en(s * 2.6, 2.35, -0.45), en(s * 2.35, 2.35, -0.55)], 'pieza');
    // la garra que se aferra bajo el pecho
    o.casco([en(s * 0.45, -1.15, 2.2), en(s * 0.95, -1.15, 2.2), en(s * 0.45, -1.1, 2.9), en(s * 0.95, -1.1, 2.9), en(s * 0.55, -2.3, 3), en(s * 0.85, -2.3, 3), en(s * 0.55, -2.3, 3.5), en(s * 0.85, -2.3, 3.5)], 'pieza');
  }
  o.casco([en(-0.5, -3.6, -0.6), en(0.5, -3.6, -0.6), en(-0.6, -1.4, -0.6), en(0.6, -1.4, -0.6), en(-0.5, -1.25, 1.6), en(0.5, -1.25, 1.6)], 'muro'); // ménsula
}

/** Arbotante: el camino en declive de una galería a otra, con el medio arco que lo carga y los montantes calados. */
function arbotante(o: Obra, a: P3, b: P3, ancho = 2.6): void {
  const [ax, ay, az] = a, [bx, by, bz] = b, L = Math.hypot(bx - ax, bz - az), f: P2 = [(bx - ax) / L, (bz - az) / L], t: P2 = [f[1], -f[0]];
  o.rampa(ax, ay, az, bx, by, bz, ancho, 0.55, 'piso');
  const sube = by >= ay, en = (k: number, y: number, u: number): P3 => { const d = sube ? k : 1 - k; return [ax + (bx - ax) * d + t[0] * u, y, az + (bz - az) * d + t[1] * u]; };
  const bajo = Math.min(ay, by), alto = Math.max(ay, by), lomo = (k: number): number => bajo + (alto - bajo) * k - 0.5, arco = (k: number): number => bajo - 7 + (lomo(k) - 0.55 - (bajo - 7)) * Math.sin((k * Math.PI) / 2) ** 0.8;
  const N = 9;
  for (let i = 0; i < N; i++) {
    const k0 = i / N, k1 = (i + 1) / N, q: P3[] = [];
    for (const k of [k0, k1]) for (const u of [-0.55, 0.55]) q.push(en(k, arco(k), u), en(k, arco(k) - 0.95, u));
    o.casco(q, 'muro');
  }
  for (const k of [0.18, 0.4, 0.62]) { const q: P3[] = []; for (const kk of [k - 0.035, k + 0.035]) for (const u of [-0.35, 0.35]) q.push(en(kk, arco(kk) - 0.2, u), en(kk, lomo(kk), u)); o.casco(q, 'pieza'); }
  for (const u of [-1, 1]) for (const k of [0.3, 0.7]) { const [x, , z] = en(k, 0, u * (ancho / 2 - 0.15)); o.prisma(x, lomo(k) + 0.3, z, 0.35, 0.35, 0.3, 0.3, 0.7, 'pieza').prisma(x, lomo(k) + 1, z, 0.5, 0.5, 0.04, 0.04, 0.9, 'viga'); }
}

/** NEEDLE POINT: cinco torres góticas sobre el vacío. Se cruza por los arbotantes, las gárgolas y la punta del pináculo del medio. */
export function aguijon(): Obra {
  const o = new Obra('aguijon', 'puente', true);
  o.volumen(-30, -22, 0, 30, 26, 78).salida(0, 8, 78).vacio(0, -17, 39, 60, 78);
  type T = { x: number; z: number; h: number; r: number; R: number };
  const T1: T = { x: 0, z: 15, h: 0, r: 4.2, R: 6.2 }, T2: T = { x: -17, z: 29, h: 3, r: 3.8, R: 6 }, T3: T = { x: 15, z: 39, h: 5, r: 4.4, R: 6.4 }, T4: T = { x: -9, z: 56, h: 7, r: 4, R: 6 }, T5: T = { x: 10, z: 67, h: 8, r: 3.8, R: 5.8 };
  const hacia = (a: T, b: T): P2 => { const l = Math.hypot(b.x - a.x, b.z - a.z); return [(b.x - a.x) / l, (b.z - a.z) / l]; };
  /** Punto del borde de la galería de `a` mirando hacia `b`, `d` metros hacia adentro. */
  const orilla = (a: T, b: T, d = 0.9): P3 => { const [x, z] = hacia(a, b); return [a.x + x * (a.R - d), a.h, a.z + z * (a.R - d)]; };
  torreGotica(o, T1.x, T1.z, T1.h, T1.r, T1.R, 11, [[0, -1], hacia(T1, T2), hacia(T1, T3)]);
  torreGotica(o, T2.x, T2.z, T2.h, T2.r, T2.R, 15, [hacia(T2, T1), hacia(T2, T3), hacia(T2, T4)]);
  torreGotica(o, T3.x, T3.z, T3.h, T3.r, T3.R, 8, [hacia(T3, T2), hacia(T3, T4), hacia(T3, T1)], true);
  torreGotica(o, T4.x, T4.z, T4.h, T4.r, T4.R, 13, [hacia(T4, T3), hacia(T4, T5), hacia(T4, T2)]);
  torreGotica(o, T5.x, T5.z, T5.h, T5.r, T5.R, 10, [hacia(T5, T4), [-10, 9]]);

  // la llegada y la partida
  o.losa(0, 0, 5, 6.4, 10, 0.8);
  o.casco([[-1.4, -0.8, 0.2], [1.4, -0.8, 0.2], [-1.4, -0.8, 9.6], [1.4, -0.8, 9.6], [-1.2, -6, 9.8], [1.2, -6, 9.8], [-1.2, -6, 11.4], [1.2, -6, 11.4]], 'muro');
  arbotante(o, [T5.x - 3.9, 8, T5.z + 2.8], [0, 8, 75.4], 3);
  o.losa(0, 8, 76, 6.4, 4, 0.8).prisma(0, -22, 76.4, 3, 2.4, 3.4, 2.8, 29.2, 'muro');
  for (const s of [-1, 1]) o.caja(s * 3.7, 8, 77, 1, 6, 1.4, 'pieza').prisma(s * 3.7, 14, 77, 1.3, 1.7, 0.05, 0.05, 2.6, 'viga');

  // los arbotantes: el camino principal y el que corta camino
  arbotante(o, orilla(T1, T2), orilla(T2, T1));
  arbotante(o, orilla(T3, T4), orilla(T4, T3));
  arbotante(o, orilla(T4, T5), orilla(T5, T4));
  arbotante(o, orilla(T2, T4), orilla(T4, T2), 2.2);

  // entre la segunda y la tercera: gárgola, pináculo suelto y gárgola
  const g2 = orilla(T2, T3, 0.2), g3 = orilla(T3, T2, 0.2), d23 = hacia(T2, T3);
  gargola(o, g2[0], 3, g2[2], d23[0], d23[1]); gargola(o, g3[0], 5, g3[2], -d23[0], -d23[1]);
  const mx = (g2[0] + g3[0]) / 2, mz = (g2[2] + g3[2]) / 2;
  torno(o, mx, mz, -22, 3, -10, 1.5, 'muro', 8); torno(o, mx, mz, -10, 1.3, 2.6, 1.1, 'muro', 8); torno(o, mx, mz, 2.6, 1.1, 3.6, 2.3, 'pieza', 8); torno(o, mx, mz, 3.6, 2.3, 4.2, 2.3, 'piso', 8);
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.3; o.prisma(mx + Math.sin(a) * 1.35, -1.4, mz + Math.cos(a) * 1.35, 0.5, 0.5, 0.45, 0.45, 2.6, 'pieza').prisma(mx + Math.sin(a) * 1.35, 1.2, mz + Math.cos(a) * 1.35, 0.6, 0.6, 0.04, 0.04, 1.6, 'viga'); }
  // y otras gárgolas asomadas al vacío, para colgarse o mirar
  for (const [T, dx, dz] of [[T1, 1, -0.25], [T3, 1, -0.2], [T4, -1, 0.2], [T5, 1, 0.3]] as [T, number, number][]) { const l = Math.hypot(dx, dz); gargola(o, T.x + (dx / l) * (T.R - 0.3), T.h - 0.02, T.z + (dz / l) * (T.R - 0.3), dx, dz); }

  o.viento(20, -12, 56, 5, 12, 5, 15).viento(-22, -12, 45, 5, 8, 5, 15);
  o.riel('filo', [[4.4, 1.2, 18.6], [11, 3, 22], [20.5, 6, 28], [23, 7.4, 37], [19.6, 6.3, 43.4]]);
  o.riel('filo', [[-20.6, 4.2, 32], [-24, 6, 42], [-20, 8.4, 52], [-13.4, 8.2, 58]]);
  o.puesto('suelo', [-3.6, 0, 13], [3.6, 0, 18], [-17, 3, 33], [15, 5, 44], [-9, 7, 60], [10, 8, 63])
    .puesto('percha', [mx, 4.2, mz], [-20, 3, 27], [18.6, 5, 38]).puesto('aire', [0, 9, 30], [6, 14, 52], [-22, 12, 46])
    .ancla([-8, 15, 26], [4, 17, 46], [1, 18, 66]).disco('tiempo', [20, 14, 56], [mx, 5.6, mz]).disco('vida', [-22, 10, 45]);
  return o.ruta([0, 0, 2], [0, 0, 9.6], [-3.6, 0, 16.6], orilla(T1, T2), orilla(T2, T1), [T2.x + 3, 3, T2.z + 1.4], [g2[0] + d23[0] * 3, 3, g2[2] + d23[1] * 3], [mx, 4.2, mz], [g3[0] - d23[0] * 3, 5, g3[2] - d23[1] * 3], [T3.x - 3.6, 5, T3.z], orilla(T3, T4), orilla(T4, T3), [T4.x + 2.6, 7, T4.z - 3], orilla(T4, T5), orilla(T5, T4), [T5.x - 1, 8, T5.z + 3.8], [T5.x - 4, 8, T5.z + 2.9], [0, 8, 74.6], [0, 8, 77.4]);
}

/* ------------------------------------------------------------------ ORDER IN COURT */

/** Una vara recta entre dos puntos, de sección cuadrada. */
function vara(o: Obra, a: P3, b: P3, g: number, mat: Piedra): void {
  const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), t: P2 = l > 0.01 ? [dz / l, -dx / l] : [1, 0], f: P2 = l > 0.01 ? [dx / l, dz / l] : [0, 1];
  o.casco([a, b].flatMap(([x, y, z]): P3[] => [[x + t[0] * g, y, z + t[1] * g], [x - t[0] * g, y, z - t[1] * g], [x + f[0] * g, y + g, z + f[1] * g], [x - f[0] * g, y - g, z - f[1] * g]]), mat);
}

/** La balanza de la sala: columna sobre gradas, cruz inclinada, fiel, y dos platillos colgados de tres varas cada uno. */
function balanza(o: Obra, x: number, z: number): void {
  torno(o, x, z, 1, 3.4, 1.8, 3.2, 'pieza', 8); torno(o, x, z, 1.8, 2.3, 2.7, 2, 'viga', 8); torno(o, x, z, 2.7, 1.5, 4.2, 0.8, 'pieza', 8);
  torno(o, x, z, 4.2, 0.8, 21.4, 0.55, 'viga', 8);
  for (const y of [8, 15]) torno(o, x, z, y, 1, y + 0.6, 1, 'pieza', 8);
  torno(o, x, z, 21.4, 1.1, 23.2, 1.1, 'pieza', 8); torno(o, x, z, 23.2, 0.5, 26.4, 0.35, 'viga', 8); torno(o, x, z, 26.4, 0.35, 27, 1, 'pieza', 8); torno(o, x, z, 27, 1, 28.4, 0.05, 'pieza', 8);
  const L = 14.5, y = 22.3, caida = 2.2;
  for (const s of [-1, 1]) {
    const tip: P3 = [x + s * L, y + s * caida, z], medio: P3 = [x + s * L * 0.5, y + s * caida * 0.5 + 0.35, z];
    vara(o, [x, y, z], medio, 0.5, 'viga'); vara(o, medio, tip, 0.34, 'viga');
    torno(o, tip[0], z, tip[1] - 0.75, 0.3, tip[1] - 0.2, 0.75, 'pieza', 8); torno(o, tip[0], z, tip[1] - 0.2, 0.75, tip[1] + 0.55, 0.3, 'pieza', 8);
    const py = s < 0 ? 7.8 : 11.6, px = x + s * L, R = 3.7;
    torno(o, px, z, py - 0.5, R, py, R + 0.25, 'viga', 12); torno(o, px, z, py - 1.3, R * 0.55, py - 0.5, R, 'pieza', 12); torno(o, px, z, py - 1.8, 0.3, py - 1.3, R * 0.55, 'pieza', 12);
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + (s > 0 ? 0 : Math.PI / 3); vara(o, [px + Math.sin(a) * (R - 0.2), py - 0.1, z + Math.cos(a) * (R - 0.2)], [px, tip[1] - 0.7, z], 0.13, 'pieza'); }
  }
}

/** El sitial del juez: asiento, brazos, respaldo alto con tablero hundido y remate apuntado entre dos pináculos. */
function sitial(o: Obra, z: number, y: number): void {
  o.caja(0, y, z, 4.4, 1.3, 2.4, 'viga');
  for (const s of [-1, 1]) { o.caja(s * 2.55, y, z - 0.1, 0.7, 2.4, 2.6, 'viga').caja(s * 2.55, y + 2.4, z - 0.25, 0.9, 0.35, 3, 'pieza'); o.caja(s * 2.35, y, z + 1.45, 0.8, 6.2, 0.6, 'viga').prisma(s * 2.35, y + 6.2, z + 1.45, 1, 0.8, 0.05, 0.05, 1.5, 'pieza'); }
  o.caja(0, y + 1.3, z + 1.5, 3.9, 3.9, 0.5, 'viga').caja(0, y + 1.8, z + 1.19, 2.6, 2.8, 0.12, 'pieza');
  o.casco([-1.95, 1.95].flatMap((x): P3[] => [[x, y + 5.2, z + 1.25], [x, y + 5.2, z + 1.75]]).concat([[0, y + 7.2, z + 1.25], [0, y + 7.2, z + 1.75]]), 'viga');
}

/** ORDER IN COURT: media luna de gradas que miran al estrado; el banquillo solo en el medio y la balanza entre el reo y el juez. */
export function tribunal(): Obra {
  const o = new Obra('tribunal', 'sala'), H = 34, C: P2 = [0, 34], arco: P2[] = [15, 30, 45, 60, 75, 90].map((a): P2 => [Math.round(Math.sin((a * Math.PI) / 180) * 340) / 10, Math.round((34 - Math.cos((a * Math.PI) / 180) * 34) * 10) / 10]);
  const ps: P2[] = [[-7, 0], [7, 0], ...arco, [34, 48], [-34, 48], ...arco.slice().reverse().map(([x, z]): P2 => [-x, z])];
  recinto(o, ps, 0, H, [[0, 1, 6.5], [8, 13, 18.5]]);
  o.d.entradas[0].p.y = 1; o.salida(0, 13, 48);
  losa(o, ps, [0, 26], 1, 1); losa(o, ps, [0, 26], H, 1, 0.42);
  for (const z of [14, 40]) o.caja(0, H - 1.9, z, z === 14 ? 56 : 66, 0.9, 1.2, 'viga');

  /** Un punto de la media luna: `a` grados desde el sur, a `r` del centro. `s` elige el lado. */
  const P = (s: number, a: number, r: number, y: number): P3 => [s * Math.sin((a * Math.PI) / 180) * r, y, C[1] - Math.cos((a * Math.PI) / 180) * r];
  const tramo = (s: number, a0: number, a1: number, r0: number, r1: number, y0: number, y1: number, mat: Piedra): void => { const n = Math.max(1, Math.ceil((a1 - a0) / 13)); for (let k = 0; k < n; k++) { const u = a0 + ((a1 - a0) * k) / n, v = a0 + ((a1 - a0) * (k + 1)) / n; o.casco([u, v].flatMap((a): P3[] => [P(s, a, r0, y0), P(s, a, r1, y0), P(s, a, r0, y1), P(s, a, r1, y1)]), mat); } };
  for (const s of [-1, 1]) {
    // tres gradas macizas; cada una con su frente de madera y su pasamanos, abierta en las escaleras
    for (const [a0, r0, r1, y] of [[21, 20, 24, 3.4], [18, 24, 28, 5.8], [15, 28, 32.6, 8.2]]) {
      tramo(s, a0, 90, r0, r1, 1, y - 0.35, 'muro'); tramo(s, a0, 90, r0 - 0.15, r1, y - 0.35, y, 'piso');
      for (const [u, v] of [[a0 + 1, 41], [52, 68], [79, 90]]) { if (v - u < 4) continue; tramo(s, u, v, r0 - 0.15, r0 + 0.2, y + 0.75, y + 1, 'viga'); const n = Math.ceil((v - u) / 6); for (let k = 0; k <= n; k++) { const [x, , z] = P(s, u + 0.6 + ((v - u - 1.2) * k) / n, r0 + 0.03, 0); o.caja(x, y, z, 0.28, 0.76, 0.28, 'viga'); } }
      // el banco corrido del público
      for (const [u, v] of [[a0 + 4, 39], [54, 66]]) { tramo(s, u, v, r0 + 2.1, r0 + 3, y, y + 0.55, 'viga'); tramo(s, u, v, r0 + 2.95, r0 + 3.2, y, y + 1.4, 'viga'); }
    }
    // del tercer escalón al ala del estrado
    o.rampa(s * 30, 8.2, 34, s * 30, 10.6, 41.2, 4.6, 0.6, 'piso');
    o.losa(s * 21.5, 10.6, 44, 23, 5.8, 0.8, 'viga');
    for (const x of [13, 22.5, 31]) { o.caja(s * x, 1, 42.4, 1.5, 8.4, 1.5, 'pieza'); o.prisma(s * x, 9.4, 42.4, 1.5, 1.5, 2.4, 2.4, 0.4, 'viga').prisma(s * x, 1, 42.4, 2.2, 2.2, 1.8, 1.8, 0.7, 'viga'); }
    for (const x of [12, 16.5, 21, 25.5]) o.caja(s * x, 10.6, 41.25, 0.3, 0.8, 0.3, 'viga'); o.caja(s * 18.75, 11.4, 41.25, 15, 0.25, 0.4, 'viga');
    // las escaleras del estrado desde el piso: dos peldaños anchos
    o.caja(s * 11.4, 1, 37.5, 4, 2.6, 4, 'pieza').caja(s * 11.4, 1, 43.7, 3.2, 5.2, 2, 'pieza');
  }
  // EL ESTRADO: macizo, con frente de tableros entre pilastras y el pupitre del juez asomado
  o.caja(0, 1, 43.7, 19.2, 8, 7.4, 'muro').caja(0, 8.6, 43.6, 19.8, 0.4, 8, 'piso').caja(0, 1, 39.8, 20, 0.6, 0.6, 'pieza');
  for (const x of [-9.2, -5.6, 5.6, 9.2]) o.caja(x, 1.6, 39.85, 0.8, 7, 0.4, 'pieza').prisma(x, 8, 39.7, 0.8, 0.5, 1.2, 1, 0.6, 'pieza');
  for (const x of [-7.4, 7.4]) o.caja(x, 2.4, 39.92, 2.4, 5.2, 0.18, 'viga');
  o.caja(0, 1, 39.6, 9.6, 8.8, 0.8, 'viga').caja(0, 9.8, 39.4, 10.4, 0.35, 1.7, 'pieza');
  for (const x of [-3.2, 0, 3.2]) { o.caja(x, 2.6, 39.14, 2.4, 5.4, 0.14, 'pieza'); o.casco([[x - 1.2, 8, 39.07], [x + 1.2, 8, 39.07], [x, 9.3, 39.07], [x - 1.2, 8, 39.3], [x + 1.2, 8, 39.3], [x, 9.3, 39.3]], 'pieza'); }
  // el mazo del juez sobre su taco
  torno(o, 3.6, 39.6, 10.15, 0.95, 10.45, 0.85, 'pieza', 10);
  { const rollo = (x0: number, x1: number, r: number, mat: Piedra): void => { const q: P3[] = []; for (const x of [x0, x1]) for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; q.push([x, 11.2 + Math.cos(a) * r, 39.6 + Math.sin(a) * r]); } o.casco(q, mat); }; rollo(2.5, 4.7, 0.62, 'viga'); for (const [a, b] of [[2.2, 2.5], [4.7, 5]]) rollo(a, b, 0.76, 'pieza'); vara(o, [2.5, 11.2, 39.6], [-1.4, 10.45, 39.4], 0.2, 'viga'); }
  sitial(o, 42.3, 9);
  o.losa(0, 13, 46.4, 15, 3.2, 0.7, 'viga'); for (const s of [-1, 1]) o.casco([[s * 6, 9.4, 47.2], [s * 7, 9.4, 47.2], [s * 6, 12.3, 47.2], [s * 7, 12.3, 47.2], [s * 6, 12.3, 44.9], [s * 7, 12.3, 44.9]], 'pieza');

  balanza(o, 0, 31);
  // el banquillo del acusado: tarima de ocho lados, barandal abierto hacia la puerta y el taburete
  torno(o, 0, 19, 1, 3.6, 1.5, 3.4, 'viga', 8);
  for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * Math.PI * 2; o.caja(Math.sin(a) * 3, 1.5, 19 + Math.cos(a) * 3, 0.36, 1.5, 0.36, 'viga').prisma(Math.sin(a) * 3, 3, 19 + Math.cos(a) * 3, 0.55, 0.55, 0.2, 0.2, 0.4, 'pieza'); }
  for (let k = 0; k < 8; k++) { if (k === 3 || k === 4) continue; const a = ((k + 0.5) / 8) * Math.PI * 2, b = ((k + 1.5) / 8) * Math.PI * 2; for (const y of [2.2, 2.85]) vara(o, [Math.sin(a) * 3, y, 19 + Math.cos(a) * 3], [Math.sin(b) * 3, y, 19 + Math.cos(b) * 3], 0.11, 'viga'); }
  torno(o, 0, 19, 1.5, 0.35, 2, 0.3, 'pieza', 6); torno(o, 0, 19, 2, 0.75, 2.25, 0.75, 'viga', 8);
  // bajo las alas del estrado, los dos palcos del jurado: tarima, dos bancos con respaldo y baranda
  for (const s of [-1, 1]) {
    o.caja(s * 27.2, 1, 44.2, 8.4, 0.9, 5, 'viga');
    for (const z of [43.2, 45.4]) o.caja(s * 27.2, 1.9, z, 7.6, 0.6, 0.9, 'viga').caja(s * 27.2, 1.9, z + 0.6, 7.6, 1.6, 0.25, 'viga');
    for (const x of [23.2, 26, 28.4, 31.2]) o.caja(s * x, 1.9, 41.85, 0.3, 0.9, 0.3, 'viga'); o.caja(s * 27.2, 2.8, 41.85, 8.4, 0.22, 0.4, 'pieza');
  }

  for (const s of [-1, 1]) { o.correr(s * 27.5, 12.4, 46.75, 11, 4.4, 'z'); }
  o.viento(19.5, 1, 39, 4.4, 14, 4.4, 14).viento(-19.5, 1, 39, 4.4, 14, 4.4, 14);
  o.riel('cadena', [[-21, 8.3, 12.2], [-13, 11, 17], [-9, 12, 26], [-13.6, 9.2, 30.4]]);
  o.riel('cadena', [[16.4, 11.8, 33.2], [18.8, 12.3, 36], [20.6, 12.4, 39.4]]);
  o.barra(0, 16.5, 39, 4, 0);
  o.puesto('suelo', [-10, 1, 22], [10, 1, 20], [0, 1, 26], P(1, 46, 26, 5.8), P(-1, 70, 22, 3.4), [-22, 10.6, 44], [22, 10.6, 44], [0, 13, 45])
    .puesto('percha', [-14.5, 7.8, 31], [14.5, 11.6, 31], [6, 9, 45]).puesto('aire', [-9, 14, 18], [9, 18, 20], [0, 22, 40])
    .ancla([-8, 27, 20], [8, 27, 20], [0, 30, 40]).disco('tiempo', [14.5, 13, 31], [0, 4, 19]).disco('vida', [-14.5, 9.2, 31]);
  const p = (a: number, r: number, y: number): P3 => P(1, a, r, y);
  return o.cierra().ruta([0, 1, 2], [3, 1, 10], p(32, 17, 1), p(32, 22, 3.4), p(46, 25.6, 5.8), p(46, 30.6, 8.2), p(62, 30.6, 8.2), p(75, 30.6, 8.2), [30, 8.2, 33.6], [30, 10.6, 41.6], [26, 10.6, 44], [12, 10.6, 44], [6, 13, 45], [0, 13, 45.6], [0, 13, 46.4]);
}

export const SALAS: Ficha[] = [{ id: 'archivo', regiones: ['filo'], hacer: archivo }, { id: 'pendulos', regiones: ['filo'], hacer: pendulos }, { id: 'aguijon', regiones: ['filo'], hacer: aguijon }, { id: 'tribunal', regiones: ['filo', 'fragua'], hacer: tribunal }];
export const NOMBRES: Record<string, string> = { archivo: 'PAPER TRAIL', pendulos: 'SWING SHIFT', aguijon: 'NEEDLE POINT', tribunal: 'ORDER IN COURT' };
