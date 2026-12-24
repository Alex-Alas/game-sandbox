// Tanda 02: la bodega, la tahona, el calabozo, la armería y la gruta.
import type { Ficha } from '../tramos.ts';
import { Obra } from '../obra.ts';
import { cuna, losa, recinto } from '../formas.ts';
import type { Mat } from '../colision.ts';

type P2 = [number, number];
type P3 = [number, number, number];
const PI = Math.PI;

// ── Geometría común ──
const sum = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const uni = (a: P3): P3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cruz = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Dos ejes perpendiculares a `u`: el primero, lo más horizontal posible. */
const base = (u: P3): [P3, P3] => { const e1 = uni(cruz(Math.abs(u[1]) < 0.99 ? [0, 1, 0] : [0, 0, 1], u)); return [e1, cruz(u, e1)]; };
/** Polígono de `n` lados alrededor de `c`, perpendicular a `u`. */
const aro = (c: P3, u: P3, r: number, n: number, giro = 0.5): P3[] => { const [e1, e2] = base(uni(u)); return Array.from({ length: n }, (_, k) => { const t = ((k + giro) / n) * PI * 2; return sum(sum(c, e1, Math.cos(t) * r), e2, Math.sin(t) * r); }); };
/** Tronco de cono entre dos puntos. Con un radio 0, termina en punta. */
const cil = (o: Obra, a: P3, b: P3, r0: number, r1: number, n = 8, mat: Mat = 'pieza', giro = 0.5): void => { const u = sum(b, a, -1); o.casco([...(r0 > 0 ? aro(a, u, r0, n, giro) : [a]), ...(r1 > 0 ? aro(b, u, r1, n, giro) : [b])], mat); };
/** Sector de anillo grueso en el plano (e1, e2), de ángulo t0 a t1, con `largo` a lo largo de `u`. */
const dovela = (o: Obra, c: P3, e1: P3, e2: P3, u: P3, r0: number, r1: number, t0: number, t1: number, largo: number, mat: Mat): void => {
  const v: P3[] = [];
  for (const t of [t0, t1]) for (const r of [r0, r1]) for (const k of [-0.5, 0.5]) v.push(sum(sum(sum(c, e1, Math.cos(t) * r), e2, Math.sin(t) * r), u, k * largo));
  o.casco(v, mat);
};
/** Anillo entero alrededor de `u`. */
const zuncho = (o: Obra, c: P3, u: P3, r0: number, r1: number, largo: number, n: number, mat: Mat): void => {
  const [e1, e2] = base(uni(u));
  for (let k = 0; k < n; k++) dovela(o, c, e1, e2, uni(u), r0, r1, (k / n) * PI * 2, ((k + 1) / n) * PI * 2, largo, mat);
};

// ── Toneles ──
/** Radio de la panza a `s` (−1 a 1) del centro. */
const panza = (r: number, s: number): number => r * (1 - 0.13 * s * s);
/** Silla de caballete: la viga curva que abraza la panza, dos patas y la solera. */
const caballete = (o: Obra, c: P3, u: P3, r: number, piso: number): void => {
  const [e] = base(u), en = (x: number, y: number, k: number): P3 => sum([c[0] + e[0] * x, y, c[2] + e[2] * x], u, k);
  const g = 0.55, A = r * 0.74, fondo = (x: number): number => c[1] - Math.sqrt(r * r - x * x) - 0.02;
  for (let i = 0; i < 3; i++) {
    const a = -A + (i * 2 * A) / 3, b = a + (2 * A) / 3, v: P3[] = [];
    for (const k of [-g, g]) v.push(en(a, fondo(a), k), en(b, fondo(b), k), en(a, fondo(a) - 0.6, k), en(b, fondo(b) - 0.6, k));
    o.casco(v, 'viga');
  }
  for (const s of [-1, 1]) {
    const x = s * A * 0.82, alto = fondo(x) - 0.45, v: P3[] = [];
    for (const k of [-0.45, 0.45]) for (const d of [-0.36, 0.36]) v.push(en(x + s * 0.35 + d, piso, k), en(x + d, alto, k));
    o.casco(v, 'viga');
  }
  const v: P3[] = [];
  for (const k of [-0.4, 0.4]) for (const s of [-1, 1]) v.push(en(s * (A + 0.45), piso, k), en(s * (A + 0.45), piso + 0.35, k));
  o.casco(v, 'viga');
};
/** Tonel cerrado, acostado: duelas en cuatro tramos, aros, tapa hundida con su travesaño y la canilla. */
const tonel = (o: Obra, x: number, z: number, yaw: number, r: number, largo: number, piso: number, canilla: 1 | -1 = -1): void => {
  const u: P3 = [Math.sin(yaw), 0, Math.cos(yaw)], c: P3 = [x, piso + 0.75 + r, z], en = (s: number): P3 => sum(c, u, (s * largo) / 2);
  const S = [-1, -0.42, 0.42, 1];
  for (let i = 0; i < 3; i++) cil(o, en(S[i]), en(S[i + 1]), panza(r, S[i]), panza(r, S[i + 1]), 10, 'piso', 0);
  for (const s of [-0.62, -0.22, 0.22, 0.62]) cil(o, en(s - 0.035), en(s + 0.035), panza(r, s) + 0.14, panza(r, s) + 0.14, 10, 'viga', 0);
  for (const s of [-1, 1]) {
    zuncho(o, sum(c, u, s * (largo / 2 + 0.08)), u, panza(r, 1) - 0.34, panza(r, 1) + 0.12, 0.4, 10, 'viga');
    const t = sum(c, u, s * (largo / 2 + 0.07)), [e] = base(u), w = panza(r, 1) - 0.3, v: P3[] = [];
    for (const a of [-1, 1]) for (const b of [-0.2, 0.2]) for (const d of [-0.07, 0.07]) v.push(sum(sum([t[0], t[1] + b + r * 0.18, t[2]], e, a * w * 0.97), u, d));
    o.casco(v, 'viga');
  }
  const k = sum([c[0], c[1] - r * 0.5, c[2]], u, canilla * (largo / 2)), m = sum(k, u, canilla * 0.65);
  cil(o, k, sum(k, u, canilla * 0.9), 0.2, 0.16, 8, 'viga'); cil(o, m, sum(m, [0, 1, 0], 0.55), 0.09, 0.09, 6, 'viga'); cil(o, sum(m, [0, 1, 0], 0.5), sum(m, [0, 1, 0], 0.68), 0.28, 0.28, 6, 'pieza');
  for (const s of [-0.55, 0.55]) caballete(o, en(s), u, panza(r, s), piso);
};
/** Tonel parado: panza, aros y tapa. */
const barril = (o: Obra, x: number, y: number, z: number, r: number, h: number): void => {
  const R = (f: number): number => panza(r, f * 2 - 1), en = (f: number): P3 => [x, y + h * f, z];
  for (let i = 0; i < 3; i++) cil(o, en(i / 3), en((i + 1) / 3), R(i / 3), R((i + 1) / 3), 12, 'piso');
  for (const f of [0.07, 0.3, 0.7, 0.93]) cil(o, en(f - 0.03), en(f + 0.03), R(f) + 0.09, R(f) + 0.09, 12, 'viga');
};

// ── LAST CALL: la bodega ──
function bodega(): Obra {
  const o = new Obra('bodega', 'pasillo');
  // el eje dobla en ese; las paredes se abomban entre pilastra y pilastra
  const Z = [0, 5, 11, 17, 22, 27, 33, 39, 44, 49, 55, 61, 66], C = [0, 0.2, 0.8, 2, 3.5, 5, 7, 8.6, 10, 10.6, 11, 10.6, 10], H = [7, 12, 13.6, 12, 9, 13, 15, 13, 9, 12.5, 14, 12, 8];
  const n = Z.length, der = Z.map((z, i): P2 => [C[i] + H[i], z]), izq = Z.map((z, i): P2 => [C[i] - H[i], z]);
  const ps: P2[] = [izq[0], ...der, ...izq.slice(1).reverse()], Y = 24;
  o.d.quiebra = true;
  recinto(o, ps, 0, Y, [[0, 1, 6.5], [n, 11, 16.5]]);
  o.d.entradas[0].p.y = 1; o.salida(10, 11, 66);
  const tira = (i: number, a: P2, b: P2, c: P2, d: P2, y: number, g: number, mat: 'piso' | 'muro'): void => { cuna(o, [[a[0], y, Z[i]], [b[0], y, Z[i]], [c[0], y, Z[i + 1]], [d[0], y, Z[i + 1]]], g, mat); };
  const medio = (i: number, d: number): P2 => [C[i] + d, Z[i]];
  for (let i = 0; i + 1 < n; i++) {
    tira(i, izq[i], der[i], der[i + 1], izq[i + 1], 1, 1, 'piso');
    // techo con lucarnas entre arco y arco
    if (i % 2 === 0 && i > 0) { tira(i, izq[i], medio(i, -3.4), medio(i + 1, -3.4), izq[i + 1], Y, 1, 'muro'); tira(i, medio(i, 3.4), der[i], der[i + 1], medio(i + 1, 3.4), Y, 1, 'muro'); }
    else tira(i, izq[i], der[i], der[i + 1], izq[i + 1], Y, 1, 'muro');
  }
  // las bóvedas: arcos fajones en cada estrechura y en cada panza, sobre sus ménsulas
  for (const i of [2, 4, 6, 8, 10]) {
    const z = Z[i], c = C[i], a = H[i] - 0.7, y0 = 13, b = Y - 1 - y0;
    const P = (t: number, r: number, dz: number): P3 => [c + Math.cos(t) * (a - r), y0 + Math.sin(t) * (b - r * 0.9), z + dz];
    for (let k = 0; k < 10; k++) { const t0 = (k / 10) * PI, t1 = ((k + 1) / 10) * PI; o.casco([-0.8, 0.8].flatMap((dz) => [P(t0, 0, dz), P(t1, 0, dz), P(t0, 1.1, dz), P(t1, 1.1, dz)]), 'pieza'); }
    o.caja(c, Y - 2.6, z, 1.5, 1.7, 2, 'pieza');
    for (const s of [-1, 1]) o.prisma(c + s * (a - 0.15), y0 - 2, z, 0.5, 1.2, 1.9, 2.2, 2, 'pieza', -s * 0.55);
  }

  // el tonel de la casa: abierto por las dos tapas, se pasa por adentro
  const u = uni([3.6, 0, 11]), M: P3 = [6.8, 6.1, 32], R = 4.4, L = 11, [e] = base(u);
  const En = (s: number, lado = 0, y = M[1]): P3 => sum(sum([M[0], y, M[2]], u, (s * L) / 2), e, lado);
  for (let i = 0; i < 3; i++) {
    const s0 = -1 + (i * 2) / 3, s1 = s0 + 2 / 3;
    for (let k = 0; k < 18; k++) {
      const v: P3[] = [];
      for (const s of [s0, s1]) for (const t of [k, k + 1]) for (const d of [0, 0.45]) { const a = (t / 18) * PI * 2, r = panza(R, s) - d; v.push(sum(En(s, 0, M[1] - Math.cos(a) * r), e, Math.sin(a) * r)); }
      o.casco(v, 'piso');
    }
  }
  for (const s of [-0.97, -0.56, 0.56, 0.97]) zuncho(o, En(s), u, panza(R, s) - 0.05, panza(R, s) + 0.2, 0.55, 18, 'viga');
  // el entablado de adentro, las dos planchadas y la pasarela de arriba
  const tablon = (a: P3, b: P3, ancho: number, g = 0.35): void => { o.rampa(...a, ...b, ancho, g, 'viga'); };
  tablon(En(-1.02, 0, 2.95), En(1.02, 0, 2.95), 3.2);
  tablon(En(-2.05, 0, 1), En(-1.02, 0, 2.95), 3.2); tablon(En(1.02, 0, 2.95), En(2.05, 0, 1), 3.2);
  const arriba = M[1] + R + 0.5; tablon(En(-0.94, 0, arriba), En(0.94, 0, arriba), 2.8, 0.45);
  for (const s of [-0.55, 0.55]) caballete(o, En(s), u, panza(R, s) + 0.02, 1);

  // los demás toneles, en las panzas de la pared: el yaw sigue a la pared
  tonel(o, -8.2, 11, 0.04, 2.7, 6.6, 1);
  tonel(o, 9.6, 13.6, 0.14, 3.2, 7.6, 1);
  tonel(o, -2.6, 32, 0.26, 2.65, 6.6, 1);
  tonel(o, 17.4, 30.4, 0.3, 3, 7, 1, 1);
  tonel(o, 1.9, 52.2, 0.06, 2.8, 6.8, 1);
  tonel(o, 18.3, 52, -0.04, 2.8, 6.8, 1, 1);
  // pasarelas sobre los tres por donde se camina
  const paso = (x: number, z: number, yaw: number, y: number, largo: number): void => { o.girada(x, y - 0.3, z, 2.8, 0.6, largo, yaw, 0, 'viga'); };
  paso(-2.6, 32, 0.26, 7.35, 6.4); paso(1.9, 52.2, 0.06, 7.65, 6.6); paso(18.3, 52, -0.04, 7.65, 6.6);
  // oeste: planchada al tonel, del tonel al lomo del grande; del grande, el riel a la galería
  tablon([-1.4, 1, 20.4], [-3.2, 7.35, 29], 2.8);
  tablon([-1.8, 7.35, 32.5], [5.6, arriba, 33], 2.6);
  // este: planchada al tonel del fondo y de ahí a la galería; al oeste, lo mismo, pero se sube rebotando
  tablon([13.8, 1, 39.6], [18, 7.65, 49], 2.8);
  tablon([18.2, 7.65, 54.6], [15.2, 11, 59.4], 2.8);
  tablon([2.2, 7.65, 55], [5, 11, 59.4], 2.8);
  barril(o, 7.4, 1, 46, 1.7, 1.5); o.tambor(7.4, 2.56, 46, 1.6);
  // los puntales de las planchadas largas, con su zapata y su cabezal
  for (const [x, z, y] of [[-2.3, 24.7, 3.75], [15.9, 44.3, 3.9], [16.7, 57, 8.85], [3.6, 57.2, 8.85], [1.3, 32.7, 8.2]] as const) o.prisma(x, 1, z, 1.3, 1.3, 0.8, 0.8, 0.4, 'viga').prisma(x, 1.4, z, 0.5, 0.5, 0.45, 0.45, y - 2, 'viga').prisma(x, y - 0.6, z, 0.5, 0.5, 2, 0.8, 0.6, 'viga');

  // la galería de carga sobre la puerta, en sus pilares y ménsulas
  o.losa(10.2, 11, 62.1, 14.6, 6, 0.8, 'piso').caja(10.2, 9.4, 59.6, 14.6, 0.8, 0.9, 'viga');
  for (const x of [4.2, 16]) o.prisma(x, 1, 59.6, 2.2, 1.8, 1.7, 1.3, 7.4, 'pieza').prisma(x, 8.4, 59.6, 1.7, 1.3, 3, 1.9, 1, 'pieza');
  for (const [x, s] of [[3.3, 1], [17, -1]] as const) o.prisma(x - s * 0.2, 8.2, 63.6, 0.6, 1.4, 1.8, 2.6, 2, 'viga', s * 0.5);
  o.caja(8.7, 11.9, 59.3, 3.8, 0.2, 0.25, 'viga'); for (let x = 6.9; x <= 10.6; x += 1.75) o.caja(x, 11, 59.3, 0.22, 0.9, 0.22, 'viga');
  // debajo, lo que espera: tres barriles parados y uno encima
  barril(o, 8, 1, 62.6, 1.35, 2.7); barril(o, 11.2, 1, 63, 1.2, 2.4); barril(o, 13.9, 1, 62.4, 1.1, 2.2); barril(o, 9.5, 3.7, 62.8, 0.95, 1.9);

  // la tina donde fermenta: larga aliento
  zuncho(o, [8.6, 2.1, 54], [0, 1, 0], 2, 2.4, 2.2, 10, 'piso');
  for (const y of [1.45, 2.8]) zuncho(o, [8.6, y, 54], [0, 1, 0], 2.38, 2.56, 0.26, 10, 'viga');
  o.vapor(8.6, 1.2, 54, 1.9, 9, 4, 0, 13);

  // la roldana que sube barriles a la galería: viga de muro a arco, cadena y su carga
  o.caja(10.2, 19.6, 60.3, 0.9, 0.9, 10, 'viga').adorno('cadena', 10.2, 15.9, 56, 0, 3.8, 0);
  cil(o, [9, 14.8, 56], [11.4, 14.8, 56], 1.15, 1.15, 12, 'piso'); for (const x of [9.35, 11.05]) cil(o, [x - 0.12, 14.8, 56], [x + 0.12, 14.8, 56], 1.26, 1.26, 12, 'viga');

  o.riel('cadena', [[8.6, arriba + 0.4, 37.4], [11.6, 12.6, 42], [13, 13.4, 49], [12.4, 12.4, 55], [11.6, 11.3, 59.6]], undefined, undefined);
  o.puesto('suelo', [0, 1, 9], [2, 1, 17], [9, 1, 22], [2, 1, 41], [13, 1, 45], [10, 11, 62.5]);
  o.puesto('percha', [-2.6, 7.35, 31], [6.8, arriba, 32], [18.3, 7.65, 52]);
  o.puesto('aire', [1, 14, 20], [12, 15, 44], [4, 14, 50]);
  o.disco('tiempo', [6.8, arriba + 1.2, 32], [18.3, 8.9, 51]).disco('vida', [-2.6, 8.5, 32]);
  o.ancla([2, 20, 27], [13, 20, 47]);
  return o.ruta([0, 1, 2], [0, 1, 12], [3.2, 1, 20.6], En(-1.02, 0, 2.95), En(0, 0, 2.95), En(1.02, 0, 2.95), En(2.05, 0, 1), [12.4, 1, 40], [13.8, 1, 40], [18, 7.65, 49.2], [18.2, 7.65, 54.4], [15.2, 11, 59.8], [10, 11, 63]);
}

// ── UPPER CRUST: la tahona ──
/** Caja torcida: el rectángulo de `lat` × `fondo` medido desde (cx, cz) mirando hacia `d`, entre dos alturas. */
const bloque = (o: Obra, cx: number, cz: number, d: P2, lat: [number, number], fondo: [number, number], y0: number, y1: number, mat: Mat): void => {
  o.casco(lat.flatMap((a) => fondo.flatMap((f): P3[] => { const x = cx + d[1] * a + d[0] * f, z = cz - d[0] * a + d[1] * f; return [[x, y0, z], [x, y1, z]]; })), mat);
};
/** Horno de pan: zócalo, cúpula de ladrillo con su plato arriba y la boca hacia `d`, con jambas, arco de dovelas, fondo tiznado, leña y brasas. */
const horno = (o: Obra, x: number, z: number, R: number, hogar: number, cima: number, d: P2, w: number, jamba: number): void => {
  const disco = (y0: number, y1: number, r0: number, r1: number, mat: Mat): void => cil(o, [x, y0, z], [x, y1, z], r0, r1, 16, mat);
  disco(1, hogar, R + 0.15, R + 0.15, 'pieza'); disco(hogar - 0.05, hogar + 0.4, R + 0.45, R + 0.45, 'pieza');
  const tope = R * 0.52, F = Math.acos(tope / R), y = (k: number): number => hogar + 0.4 + (cima - 0.35 - hogar - 0.4) * (Math.sin(F * k) / Math.sin(F));
  for (let i = 0; i < 3; i++) disco(y(i / 3), y((i + 1) / 3), R * Math.cos((F * i) / 3), R * Math.cos((F * (i + 1)) / 3), 'muro');
  disco(cima - 0.35, cima, tope + 0.3, tope + 0.3, 'pieza');
  const e: P3 = [d[1], 0, -d[0]], f: P3 = [d[0], 0, d[1]], yc = hogar + jamba;
  bloque(o, x, z, d, [-w - 1, w + 1], [R * 0.6, R + 1.7], 1, hogar, 'pieza');
  for (const s of [-1, 1]) bloque(o, x, z, d, [s * w, s * (w + 0.85)], [R * 0.7, R + 1.45], hogar, yc, 'pieza');
  const C: P3 = [x + d[0] * ((R * 0.7 + R + 1.45) / 2), yc, z + d[1] * ((R * 0.7 + R + 1.45) / 2)], largo = R + 1.45 - R * 0.7;
  for (let i = 0; i < 9; i++) dovela(o, C, e, [0, 1, 0], f, w, w + (i === 4 ? 1.25 : 0.85), (i / 9) * PI + 0.012, ((i + 1) / 9) * PI - 0.012, largo + (i === 4 ? 0.35 : 0), i % 2 ? 'pieza' : 'viga');
  // el fondo tiznado, con la forma del arco
  o.casco([R + 0.02, R + 0.3].flatMap((k) => Array.from({ length: 9 }, (_, i): P3 => { const t = (i / 8) * PI, a = Math.cos(t) * w; return [x + e[0] * a + d[0] * k, yc + Math.sin(t) * w, z + e[2] * a + d[1] * k]; }).concat([1, -1].map((s): P3 => [x + e[0] * w * s + d[0] * k, hogar, z + e[2] * w * s + d[1] * k]))), 'viga');
  const bx = x + d[0] * (R + 0.85), bz = z + d[1] * (R + 0.85);
  o.adorno('brasa', bx, hogar + 0.08, bz, Math.min(w, 1.6), 0.16, Math.min(w, 1.6), 0, 'horno');
  for (const [a, k] of [[-0.55, 0.3], [0.5, -0.25], [0.05, 0.1]]) { const px = bx + e[0] * a * w, pz = bz + e[2] * a * w; cil(o, [px - d[0] * 0.5 + e[0] * k, hogar + 0.3, pz - d[1] * 0.5 + e[2] * k], [px + d[0] * 0.5 - e[0] * k, hogar + 0.3, pz + d[1] * 0.5 - e[2] * k], 0.2, 0.2, 6, 'viga'); }
  // el tiro, atrás
  const tx = x - d[0] * R * 0.72, tz = z - d[1] * R * 0.72, alto = cima + 1.6, ancho = R * 0.28;
  if (R < 7) o.prisma(tx, hogar + 0.4, tz, ancho + 0.3, ancho + 0.3, ancho, ancho, alto - hogar - 0.4, 'muro').prisma(tx, alto, tz, ancho + 0.55, ancho + 0.55, ancho + 0.55, ancho + 0.55, 0.3, 'pieza').prisma(tx, alto + 0.3, tz, ancho + 0.2, ancho + 0.2, 0.2, 0.2, 0.8, 'viga');
};
/** Pala de panadero tendida de `a` a `b`: mango con su perilla y la hoja ancha, de punta redondeada, del lado de `b`. */
const pala = (o: Obra, a: P3, b: P3, mango = 1.3): void => {
  const u = uni(sum(b, a, -1)), [e] = base(u), n = uni(cruz(u, e)), arriba: P3 = n[1] < 0 ? [-n[0], -n[1], -n[2]] : n, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), hoja = Math.min(7, L * 0.45);
  const q = (s: number, lado: number, k = 0): P3 => sum(sum(sum(a, u, s), e, lado), arriba, k);
  o.rampa(...a, ...q(L - hoja, 0), mango, 0.45, 'piso');
  const planta: [number, number][] = [[L - hoja - 1.1, mango / 2], [L - hoja + 0.2, 2.2], [L - 1.6, 2.2], [L - 0.5, 1.65], [L, 0.7]];
  o.casco([...planta, ...planta.slice().reverse().map(([s, l]): [number, number] => [s, -l])].flatMap(([s, l]) => [q(s, l, 0.05), q(s, l, -0.3)]), 'viga');
  // el canto de madera clara y el enchufe del mango
  for (const k of [-1, 1]) o.casco([L - hoja + 0.2, L - 1.6].flatMap((s) => [1.85, 2.3].flatMap((d) => [q(s, d * k, 0.09), q(s, d * k, -0.34)])), 'piso');
  o.casco([L - hoja - 1.6, L - hoja + 0.9].flatMap((s, i) => [-1, 1].flatMap((k) => [q(s, k * (i ? 0.25 : mango / 2 + 0.06), 0.1), q(s, k * (i ? 0.25 : mango / 2 + 0.06), -0.5)])), 'piso');
  cil(o, q(-0.5, 0, -0.22), q(0.15, 0, -0.22), 0.55, 0.55, 8, 'pieza');
};
/** Pan largo, de puntas afinadas. */
const hogaza = (o: Obra, x: number, y: number, z: number, yaw: number, l = 1.5): void => {
  const u: P3 = [Math.sin(yaw), 0, Math.cos(yaw)], en = (k: number, h: number): P3 => sum([x, y + h, z], u, k * l);
  cil(o, en(-0.5, 0.2), en(-0.22, 0.27), 0.14, 0.3, 8, 'pieza'); cil(o, en(-0.22, 0.27), en(0.22, 0.27), 0.3, 0.3, 8, 'piso'); cil(o, en(0.22, 0.27), en(0.5, 0.2), 0.3, 0.14, 8, 'pieza');
};
/** Bolsa de harina: panzona abajo, atada arriba. */
const bolsa = (o: Obra, x: number, z: number, r: number, y = 1): void => {
  cil(o, [x, y, z], [x, y + r * 0.9, z], r * 0.85, r, 9, 'pieza'); cil(o, [x, y + r * 0.9, z], [x, y + r * 1.75, z], r, r * 0.34, 9, 'pieza');
  cil(o, [x, y + r * 1.75, z], [x, y + r * 1.9, z], r * 0.4, r * 0.4, 9, 'viga'); cil(o, [x, y + r * 1.9, z], [x + 0.1, y + r * 2.3, z], r * 0.3, r * 0.55, 7, 'pieza');
};

function tahona(): Obra {
  const o = new Obra('tahona', 'sala'), Y = 28;
  const ps: P2[] = [[-6, 0], [6, 0], [16, 4], [23, 11], [26, 20], [26, 32], [22, 42], [14, 49], [10, 49], [10, 54], [6, 58], [-6, 58], [-10, 54], [-10, 49], [-14, 49], [-22, 42], [-26, 32], [-26, 20], [-23, 11], [-16, 4]];
  recinto(o, ps, 0, Y, [[0, 1, 6.5], [4, 11, 16.5]]);
  o.d.entradas[0].p.y = 1; o.salida(26, 11, 26, 1);
  losa(o, ps, [0, 28], 1, 1); losa(o, ps, [0, 28], Y, 1, 0.52);

  // el horno grande, en el ábside: la boca se ve desde la puerta y el tiro sube hasta el techo
  horno(o, 0, 51, 8, 2.6, 10, [0, -1], 3.7, 1.5);
  for (const x of [-6.4, 6.4]) o.prisma(x, 1, 42.9, 1.9, 1.9, 1.5, 1.5, 5.2, 'pieza').prisma(x, 6.2, 42.9, 2.3, 2.3, 2.3, 2.3, 0.45, 'viga').adorno('brasa', x, 6.75, 42.9, 0.9, 0.35, 0.9, 0, 'horno');
  o.prisma(0, 7.2, 55, 6.2, 4, 4, 3.2, 6, 'pieza').prisma(0, 13.2, 55, 4.8, 4, 4.8, 4, 0.6, 'viga').prisma(0, 13.8, 55, 3.4, 2.8, 2.6, 2.4, Y - 14.8, 'pieza').prisma(0, 21, 55, 3.6, 3.2, 3.6, 3.2, 0.6, 'viga');
  // cuatro hornos chicos, cada uno a su altura y mirando a la mesa
  const hacia = (x: number, z: number): P2 => { const l = Math.hypot(x, 28 - z); return [-x / l, (28 - z) / l]; };
  horno(o, 17, 12, 4.2, 2, 4.6, hacia(17, 12), 1.3, 0.6);
  horno(o, -18.5, 14, 4.4, 2.2, 5.8, hacia(-18.5, 14), 1.4, 0.7);
  horno(o, -18.5, 36.5, 5.4, 2.2, 7, hacia(-18.5, 36.5), 1.6, 0.9);
  horno(o, 17, 39.5, 5.4, 2.4, 8.6, hacia(17, 39.5), 1.6, 1);

  // la mesa de amasar, sobre sus burros
  o.losa(0, 3.2, 24, 14, 4.4, 0.55, 'piso').caja(0, 2.3, 24, 13, 0.35, 3.4, 'viga');
  for (const x of [-5.6, 0, 5.6]) { for (const z of [22.5, 25.5]) o.prisma(x, 1, z, 0.7, 0.7, 0.5, 0.5, 1.65, 'viga', 0, z < 24 ? 0.25 : -0.25); o.caja(x, 1, 24, 0.5, 0.3, 3.6, 'viga'); }
  o.casco([[-4.6, 23], [-3.2, 22.4], [-1.6, 22.8], [-1, 23.9], [-1.8, 25.1], [-3.6, 25.4], [-4.9, 24.4]].flatMap(([x, z]): P3[] => [[x, 3.18, z], [-3 + (x + 3) * 0.6, 3.85, 24 + (z - 24) * 0.6]]), 'pieza');
  cil(o, [1, 3.62, 22.6], [3.6, 3.62, 25], 0.44, 0.44, 10, 'piso'); cil(o, [0.45, 3.62, 22.1], [1, 3.62, 22.6], 0.16, 0.16, 8, 'viga'); cil(o, [3.6, 3.62, 25], [4.15, 3.62, 25.5], 0.16, 0.16, 8, 'viga');
  hogaza(o, 5.6, 3.2, 22.8, 1.3); hogaza(o, 5.9, 3.2, 24, 1.75, 1.7);
  bolsa(o, -8.4, 22.4, 0.9); bolsa(o, -9.6, 24, 0.75); bolsa(o, -8.3, 25.5, 0.6); bolsa(o, 8.3, 25.4, 0.8);

  // el panadero tiende sus palas de horno a horno
  pala(o, [-5.6, 3.2, 25.6], [-17.8, 7.04, 34.6]);
  pala(o, [-17.6, 7.04, 38.4], [-2.6, 10.04, 48.4]);
  pala(o, [16, 8.64, 40.4], [2.8, 10.04, 48.6]);
  pala(o, [18.2, 8.64, 38], [22.8, 11.02, 27.6]);
  pala(o, [-18.8, 7.04, 33.6], [-18.6, 5.84, 15.6], 1.1);

  // el balcón de la salida, en sus ménsulas
  o.losa(22.6, 11, 26, 4.8, 9, 0.8, 'piso');
  for (const z of [22.6, 29.4]) o.prisma(24.6, 7.2, z, 0.8, 1.1, 4.2, 1.3, 3, 'pieza', -1.6);
  for (const z of [21.7, 30.3]) o.prisma(20.5, 11, z, 0.3, 0.3, 0.3, 0.3, 1, 'viga').caja(22.7, 12, z, 4.8, 0.2, 0.3, 'viga').prisma(24.5, 11, z, 0.3, 0.3, 0.3, 0.3, 1, 'viga');

  // la panera colgada de las vigas, lejos de los ratones
  for (const z of [29.4, 34.6]) o.caja(0, Y - 2, z, 2 * (ps[5][0] - 0.8), 1, 0.9, 'viga');
  for (const x of [-4.4, 4.4]) { o.caja(x, 13.4, 32, 0.45, 0.45, 6, 'viga'); for (const z of [29.4, 34.6]) o.adorno('cadena', x, 13.8, z, 0, Y - 15.6, 0); }
  for (let i = 0; i < 6; i++) o.caja(0, 13.85, 29.4 + i * 1.04, 10, 0.25, 0.8, 'piso');
  for (const [x, z, y] of [[-3, 30.5, 1.5], [-1.2, 33.6, 2], [3.2, 31.6, 0.3], [1.4, 30, 1.2]]) hogaza(o, x, 14.1, z, y, 1.8);

  // los estantes del pan, contra la pared
  const estante = (i: number, f: number): void => {
    const a = ps[i], b = ps[(i + 1) % ps.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: P2 = [-t[1], t[0]], cx = a[0] + (b[0] - a[0]) * f + n[0], cz = a[1] + (b[1] - a[1]) * f + n[1];
    for (const k of [-2.7, 0, 2.7]) bloque(o, cx, cz, n, [k - 0.14, k + 0.14], [-0.1, 0.5], 1, 5.9, 'viga');
    for (const y of [2.2, 3.6, 5]) { bloque(o, cx, cz, n, [-3, 3], [-0.1, 1.1], y, y + 0.22, 'piso'); for (const k of [-2.1, -0.95, 0.75, 1.9]) { const px = cx + n[1] * k + n[0] * 0.65, pz = cz - n[0] * k + n[1] * 0.65; hogaza(o, px, y + 0.2, pz, Math.atan2(t[0], t[1]), y === 3.6 ? 0.9 : 1.05); } }
  };
  estante(1, 0.55); estante(18, 0.45);

  // la leñera: troncos apilados que hacen de escalón
  for (const [x, y] of [[9.4, 1.6], [10.6, 1.6], [11.8, 1.6], [10, 2.6], [11.2, 2.6]]) { cil(o, [x, y, 8.4], [x, y, 13], 0.62, 0.62, 9, 'piso'); for (const z of [8.34, 13.06]) cil(o, [x, y, z - 0.05], [x, y, z + 0.05], 0.3, 0.3, 7, 'pieza'); }
  for (const x of [8.55, 12.65]) o.caja(x, 1, 10.7, 0.3, 2, 0.5, 'viga');
  // el cedazo grande: rebota
  zuncho(o, [-11, 1.55, 10.5], [0, 1, 0], 2.1, 2.55, 1.1, 14, 'piso'); o.tambor(-11, 2.14, 10.5, 2.1);

  o.riel('cadena', [[19, 12.4, 22.4], [13, 14.6, 17], [2, 16.4, 16], [-9, 14.4, 20], [-15, 10, 30], [-17.4, 8.2, 34.4]], undefined, undefined);
  o.puesto('suelo', [0, 1, 10], [-10, 1, 30], [10, 1, 22], [0, 1, 36], [8, 1, 30], [0, 3.2, 24], [22.5, 11, 27], [0, 10, 49]);
  o.puesto('percha', [-18.5, 7, 36.5], [17, 8.6, 39.5], [-3, 14.1, 31.5]);
  o.puesto('aire', [-10, 12, 24], [10, 13, 28], [0, 19, 40]);
  o.disco('tiempo', [0, 15.3, 32], [-18.5, 7.2, 14], [0, 11.2, 47.5]).disco('vida', [17, 5.8, 12]);
  o.ancla([-10, 21, 36], [10, 21, 20]);
  return o.cierra().ruta([0, 1, 2], [0, 1, 14], [0, 1, 20], [0, 3.2, 23.4], [-5.6, 3.2, 25.4], [-17.6, 7, 34.5], [-17.8, 7, 38], [-3, 10, 48], [0, 10, 47], [3, 10, 48.4], [15.8, 8.6, 40.6], [17.8, 8.6, 38.4], [22.6, 11, 28], [24.4, 11, 26]);
}

// ── CELLMATES: el calabozo ──
/** Jaula redonda colgada de su argolla: piso, barrotes, dos cinchos, cúpula de costillas y el perno. `puerta` deja barrotes sin poner. */
const jaula = (o: Obra, x: number, y: number, z: number, r: number, h: number, n: number, techo: number, puerta: number[] = []): void => {
  const disco = (y0: number, y1: number, rr: number, mat: Mat): void => cil(o, [x, y0, z], [x, y1, z], rr, rr, n, mat, 0);
  const en = (a: number, rr: number, yy: number): P3 => [x + Math.cos(a) * rr, yy, z + Math.sin(a) * rr];
  const de = (k: number): number => (k / n) * PI * 2;
  disco(y - 0.5, y, r + 0.2, 'viga'); disco(y - 0.9, y - 0.5, r * 0.62, 'viga');
  const g = 0.09 + r * 0.025, alto = y + h;
  for (let k = 0; k < n; k++) if (!puerta.includes(k)) cil(o, en(de(k), r, y - 0.05), en(de(k), r, alto), g, g, 6, 'viga');
  for (const yy of [y + h * 0.52, alto]) zuncho(o, [x, yy, z], [0, 1, 0], r - g - 0.03, r + g + 0.03, yy === alto ? 0.45 : 0.25, n, 'viga');
  // la cúpula
  const cima: P3 = [x, alto + techo, z];
  for (let k = 0; k < n; k += 2) {
    const a = de(k), m = en(a, r * 0.78, alto + techo * 0.62);
    cil(o, en(a, r, alto), m, g, g, 6, 'viga'); cil(o, m, cima, g, g, 6, 'viga');
  }
  cil(o, [x, cima[1] - 0.25, z], [x, cima[1] + 0.35, z], g * 4, g * 4, 8, 'viga'); zuncho(o, [x, cima[1] + 0.85, z], [0, 0, 1], 0.4, 0.65, 0.22, 10, 'viga');
};
/** Jaula chica que hace de plataforma: se pisa el techo de chapa y abajo cuelgan los barrotes. */
const jaulita = (o: Obra, x: number, y: number, z: number, r: number, alto: number, techo: number): void => {
  cil(o, [x, y - 0.45, z], [x, y, z], r, r, 10, 'viga', 0); zuncho(o, [x, y - 0.12, z], [0, 1, 0], r - 0.05, r + 0.18, 0.3, 10, 'pieza');
  for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2, px = x + Math.cos(a) * (r - 0.18), pz = z + Math.sin(a) * (r - 0.18); cil(o, [px, y - 0.4, pz], [px, y - 3.4, pz], 0.11, 0.11, 6, 'viga'); }
  cil(o, [x, y - 3.7, z], [x, y - 3.3, z], r, r, 10, 'viga', 0); cil(o, [x, y - 4.5, z], [x, y - 3.7, z], 0.2, r * 0.6, 10, 'viga', 0);
  o.adorno('cadena', x, y, z, 0, techo - y, 0);
};
/** Corre cada lado de un polígono convexo `d` metros hacia adentro y da las esquinas nuevas. */
const adentro = (ps: P2[], d: number): P2[] => {
  const n = ps.length, linea = (i: number): { p: P2; t: P2 } => { const a = ps[(i + n) % n], b = ps[(i + 1 + n) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { p: [a[0] - t[1] * d, a[1] + t[0] * d], t }; };
  return ps.map((_, i) => { const a = linea(i - 1), b = linea(i), k = ((b.p[0] - a.p[0]) * b.t[1] - (b.p[1] - a.p[1]) * b.t[0]) / (a.t[0] * b.t[1] - a.t[1] * b.t[0]); return [a.p[0] + a.t[0] * k, a.p[1] + a.t[1] * k]; });
};

function calabozo(): Obra {
  const o = new Obra('calabozo', 'pozo'), Y = 34;
  const ps: P2[] = [[-13, 0], [13, 0], [24, 27], [8, 46], [-20, 46]], fuera = adentro(ps, 0.9), borde = adentro(ps, 6.4), frente = adentro(ps, 3.6);
  recinto(o, ps, 0, Y, [[0, 1, 6.5], [3, 25, 30.5]]);
  o.d.entradas[0].p.y = 1; o.salida(-6, 25, 46);
  losa(o, ps, [0, 24], 1, 1); losa(o, ps, [0, 24], Y, 1, 0.6);
  /** Punto sobre el lado `i`, a `s` metros de su arranque y `d` hacia adentro. */
  const lado = (i: number): { l: number; t: P2; n: P2; en: (s: number, d: number) => P2 } => {
    const a = ps[i], b = ps[(i + 1) % ps.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: P2 = [-t[1], t[0]];
    return { l, t, n, en: (s, d) => [a[0] + t[0] * s + n[0] * d, a[1] + t[1] * s + n[1] * d] };
  };
  const tajada = (i: number, dentro: P2[], y: number, g: number, mat: 'piso' | 'pieza' = 'piso'): void => { const j = (i + 1) % ps.length; cuna(o, [fuera[i], fuera[j], dentro[j], dentro[i]].map(([x, z]): P3 => [x, y, z]), g, mat); };

  // las galerías: un anillo por piso sobre los tres lados de celdas y el del guardia
  for (const y of [7, 13, 19]) { for (const i of [1, 2, 4]) tajada(i, borde, y, 0.6); tajada(3, adentro(ps, 5.4), y, 0.6); }
  for (const i of [1, 2, 4]) tajada(i, frente, 25, 0.6, 'pieza');
  tajada(3, borde, 25, 0.8);

  // las celdas, apiladas: tabiques, reja, puerta (algunas quedaron abiertas), jergón y la ménsula de la galería
  const celdas: [number, number, number, number][] = [[1, 5.4, 25.4, 3], [2, 3.6, 21, 2], [4, 8, 44.6, 5]];
  let cual = 0;
  for (const [i, s0, s1, k] of celdas) {
    const q = lado(i), w = (s1 - s0) / k;
    const pieza = (s: number, d0: number, d1: number, ancho: number, y0: number, y1: number, mat: Mat): void => { const [cx, cz] = q.en(s, 0); bloque(o, cx, cz, q.n, [-ancho / 2, ancho / 2], [d0, d1], y0, y1, mat); };
    for (const [piso, y] of [1, 7, 13, 19].entries()) {
      const tope = y + 5.4;
      for (let j = 0; j <= k; j++) {
        const s = s0 + j * w;
        pieza(s, 0.9, 3.75, 0.7, y, tope, 'pieza');
        if (y > 1) { const [a, b] = q.en(s, 3.7), [c, e] = q.en(s, 6.1), tx = q.t[0] * 0.25, tz = q.t[1] * 0.25; o.casco([[a - tx, y - 0.6, b - tz], [a + tx, y - 0.6, b + tz], [c - tx, y - 0.6, e - tz], [c + tx, y - 0.6, e + tz], [a - tx, y - 2.6, b - tz], [a + tx, y - 2.6, b + tz]], 'viga'); }
      }
      for (let j = 0; j < k; j++) {
        const a = s0 + j * w + 0.35, b = s0 + (j + 1) * w - 0.35, abierta = cual++ % 4 === 1, hueco = a + (b - a) * ((j + piso) % 2 ? 0.3 : 0.7), media = 0.9;
        for (let x = a + 0.55; x < b - 0.3; x += 1.35) if (Math.abs(x - hueco) > media) pieza(x, 3.42, 3.62, 0.24, y, tope, 'viga');
        pieza((a + b) / 2, 3.36, 3.68, b - a, y + 3.5, y + 3.8, 'viga');
        for (const x of [hueco - media, hueco + media]) pieza(x, 3.38, 3.66, 0.28, y, y + 3.5, 'viga');
        if (abierta) { const [px, pz] = q.en(hueco - media, 3.6), g = 0.9, dx = q.t[0] * Math.cos(g) + q.n[0] * Math.sin(g), dz = q.t[1] * Math.cos(g) + q.n[1] * Math.sin(g), yaw = Math.atan2(dx, dz); for (const u of [0.55, 1.1, 1.65]) cil(o, [px + dx * u, y, pz + dz * u], [px + dx * u, y + 3.3, pz + dz * u], 0.09, 0.09, 6, 'viga'); for (const yy of [y + 0.35, y + 3.2]) o.girada(px + dx * 0.85, yy, pz + dz * 0.85, 0.16, 0.22, 1.75, yaw, 0, 'viga'); }
        else for (const x of [hueco - 0.3, hueco + 0.3]) pieza(x, 3.44, 3.6, 0.2, y, y + 3.5, 'viga');
        if (j % 2 === piso % 2) pieza((a + b) / 2, 1, 2.3, 2.6, y, y + 0.28, 'piso');
      }
    }
  }

  // la gran jaula, en el medio del pozo, colgada de las vigas
  const xOeste = (z: number): number => -13 - (7 * z) / 46, xEste = (z: number): number => (z <= 27 ? 13 + (11 * z) / 27 : 24 - (16 * (z - 27)) / 19);
  for (const z of [11, 20, 34]) { const a = xOeste(z) + 0.8, b = xEste(z) - 0.8; o.caja((a + b) / 2, Y - 2, z, b - a, 1, 1, 'viga'); }
  jaula(o, 0, 7.2, 20, 4.6, 7.2, 16, 3.6, [0, 1, 8, 9]);
  o.adorno('cadena', 0, 19.4, 20, 0, Y - 20.9, 0);
  for (const [x, z] of [[-4.6, 20], [4.6, 20]]) o.adorno('cadena', x, 14.4, z, 0, Y - 15.6, 0);
  // las chicas, cada una a su altura
  jaulita(o, 6, 10.4, 11, 2.2, 0, Y - 1); jaulita(o, -4.5, 16.6, 11, 2.3, 0, Y - 1); jaulita(o, 3.5, 23, 34, 2.4, 0, Y - 1);
  // y la que se cayó, todavía con su cadena
  { const c: P3 = [5, 1.9, 39], u = uni([0.9, 0.2, -0.4]), [e1, e2] = base(u); for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2, d = sum(sum([0, 0, 0], e1, Math.cos(a) * 1.7), e2, Math.sin(a) * 1.7); cil(o, sum(sum(c, d), u, -2), sum(sum(c, d), u, 1.8), 0.11, 0.11, 6, 'viga'); } for (const s of [-2, 1.8]) zuncho(o, sum(c, u, s), u, 1.55, 1.85, 0.3, 10, 'viga'); for (let k = 0; k < 10; k += 2) { const a = (k / 10) * PI * 2, d = sum(sum([0, 0, 0], e1, Math.cos(a) * 1.7), e2, Math.sin(a) * 1.7); cil(o, sum(sum(c, d), u, -2), sum(c, u, -3.2), 0.1, 0.1, 6, 'viga'); } cil(o, sum(c, u, -3.45), sum(c, u, -3), 0.35, 0.35, 8, 'viga'); }

  // el puente de guardia: losa sobre un arco de dovelas, con parapeto y su garita
  {
    const z = 31, a = xOeste(z) + 6.2, b = xEste(z) - 8.2, m = (a + b) / 2;
    o.losa(m, 13, z, b - a, 3.4, 0.9, 'piso');
    const x0 = xOeste(z) + 6.4, x1 = xEste(z) - 8.4, cx = (x0 + x1) / 2, rx = (x1 - x0) / 2, y0 = 6.6, sube = 5.6;
    const P = (t: number, g: number, dz: number): P3 => [cx + Math.cos(t) * (rx - g), y0 + Math.sin(t) * (sube - g), z + dz];
    for (let k = 0; k < 12; k++) { const t0 = (k / 12) * PI, t1 = ((k + 1) / 12) * PI; o.casco([-1.3, 1.3].flatMap((dz) => [P(t0, 0, dz), P(t1, 0, dz), P(t0, 1, dz), P(t1, 1, dz)]), k % 2 ? 'pieza' : 'muro'); }
    for (const k of [0.12, 0.3, 0.7, 0.88]) { const x = x0 + (x1 - x0) * k, y = y0 + Math.sin(Math.acos((x - cx) / rx)) * sube - 0.25; if (y < 11.9) o.caja(x, y, z, 1.1, 12.2 - y, 2.2, 'pieza'); }
    for (const x of [x0 + 0.5, x1 - 0.5]) o.prisma(x, 1, z, 2, 3, 1.6, 2.6, y0 - 0.6, 'pieza').prisma(x, y0 + 0.4, z, 1.6, 2.6, 2.2, 3, 0.6, 'pieza');
    for (const s of [-1.55, 1.55]) { o.caja(m, 13.9, z + s, b - a - 1.4, 0.22, 0.3, 'viga'); for (let x = a + 0.8; x <= b - 0.6; x += 2.4) o.caja(x, 13, z + s, 0.26, 0.9, 0.26, 'viga'); }
    // la garita, a un costado del paso: cuatro pies derechos, antepecho y techo a dos aguas
    o.losa(1, 13, z + 3, 4.4, 2.8, 0.9, 'pieza');
    for (const x of [-0.95, 2.95]) { for (const dz of [1.85, 4.15]) o.caja(x, 13, z + dz, 0.4, 3.2, 0.4, 'viga'); o.caja(x, 13, z + 3, 0.2, 1.2, 1.9, 'piso').prisma(x, 10.4, z + 2.4, 0.4, 0.4, 0.5, 2.6, 1.7, 'viga', 0, 0.5); }
    o.caja(1, 13, z + 4.2, 3.5, 1.2, 0.2, 'piso').caja(1, 16.2, z + 3, 4.8, 0.3, 3.2, 'viga').prisma(1, 16.5, z + 3, 4.8, 3.2, 4.8, 0.2, 1.4, 'pieza');
    o.adorno('brasa', 1, 15.4, z + 3.9, 0.5, 0.6, 0.3);
  }

  // las escaleras de guardia, adosadas al borde de las galerías
  const tramo = (i: number, s0: number, s1: number, y0: number, y1: number, d = 7.6): void => { const q = lado(i), [ax, az] = q.en(s0, d), [bx, bz] = q.en(s1, d); o.rampa(ax, y0, az, bx, y1, bz, 2.6, 0.55, 'piso'); };
  tramo(4, 38, 23, 1, 7); tramo(1, 5, 20, 7, 13); tramo(4, 28, 13, 13, 19); tramo(2, 6, 21.5, 19, 25);

  // abajo, el desagüe del pozo, con su reja
  zuncho(o, [-2, 1.14, 27], [0, 1, 0], 2.4, 3, 0.3, 12, 'pieza'); for (const x of [-3.5, -2.5, -1.5, -0.5]) o.caja(x, 1, 27, 0.24, 0.2, 4.4, 'viga');
  o.tambor(-3, 2.2, 38, 2.1); zuncho(o, [-3, 1.6, 38], [0, 1, 0], 2.1, 2.5, 1.2, 12, 'viga');

  o.riel('cadena', [[-8.6, 20.2, 14], [-4, 21, 17], [4, 19.6, 26], [8.8, 18, 30], [10.6, 14.6, 33]], undefined, undefined);
  const P = (i: number, s: number, d: number, y: number): P3 => { const [x, z] = lado(i).en(s, d); return [x, y, z]; };
  o.puesto('suelo', [0, 1, 10], [7, 1, 24], [-6, 1, 32], P(4, 16, 5, 7), P(1, 24, 5, 13), P(2, 12, 5, 13), [-6, 25, 42], P(3, 20, 4.4, 13));
  o.puesto('percha', [6, 10.4, 11], [-4.5, 16.6, 11], [3.5, 23, 34], [0, 13, 31]);
  o.puesto('aire', [-6, 17, 24], [8, 20, 17], [0, 27, 30]);
  o.disco('tiempo', [6, 11.6, 11], [3.5, 24.2, 34]).disco('vida', [0, 8.4, 20]);
  o.ancla([-7, 27, 22], [9, 27, 26]);
  return o.ruta([0, 1, 2], [-4, 1, 6], P(4, 38.6, 7.6, 1), P(4, 23, 7.6, 7), P(4, 20, 5, 7), P(4, 6, 5, 7), P(3, 22, 4, 7), P(3, 4, 3.6, 7), P(2, 16, 5, 7), P(2, 2, 5, 7), P(1, 24, 5, 7), P(1, 10, 5, 7), P(1, 4.6, 7.6, 7), P(1, 20, 7.6, 13), P(1, 22, 5, 13), [9.4, 13, 31], [-9.6, 13, 31], P(4, 17, 5, 13), P(4, 28, 7.6, 13), P(4, 13, 7.6, 19), P(4, 12, 5, 19), P(4, 5, 5, 19), P(3, 22, 4, 19), P(3, 4, 3.6, 19), P(2, 16, 5, 19), P(2, 6, 7.6, 19), P(2, 21.5, 7.6, 25), [-2, 25, 42], [-6, 25, 44.5]);
}

export const SALAS: Ficha[] = [
  { id: 'bodega', regiones: ['fragua', 'temple'], hacer: bodega },
  { id: 'tahona', regiones: ['fragua'], hacer: tahona },
  { id: 'calabozo', regiones: ['fragua', 'filo'], hacer: calabozo },
];
export const NOMBRES: Record<string, string> = { bodega: 'LAST CALL', tahona: 'UPPER CRUST', calabozo: 'CELLMATES' };
