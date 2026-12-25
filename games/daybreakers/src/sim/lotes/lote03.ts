// Tanda 03: el molino, el barco encallado, el palomar, el tendedero y las veletas.
import { cuna, losa, plano, polar, recinto } from '../formas.ts';
import { Obra } from '../obra.ts';
import type { Ficha } from '../tramos.ts';
import { v3 } from '../vec.ts';

type P2 = [number, number]; type P3 = [number, number, number];
type Mat = 'muro' | 'piso' | 'pieza' | 'viga';
const G = Math.PI / 180;

/** Viga entre dos puntos cualesquiera (también parada), de `an` de ancho y `al` de canto. */
function palo(o: Obra, a: P3, b: P3, an: number, al = an, mat: Mat = 'viga'): void {
  const f = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(f[0], f[1], f[2]), h = Math.hypot(f[0], f[2]);
  const s = h < 1e-6 ? [1, 0, 0] : [f[2] / h, 0, -f[0] / h], n = [(f[1] * s[2] - f[2] * s[1]) / l, (f[2] * s[0] - f[0] * s[2]) / l, (f[0] * s[1] - f[1] * s[0]) / l];
  o.casco([a, b].flatMap((p) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]): P3 => [p[0] + (s[0] * i * an) / 2 + (n[0] * j * al) / 2, p[1] + (s[1] * i * an) / 2 + (n[1] * j * al) / 2, p[2] + (s[2] * i * an) / 2 + (n[2] * j * al) / 2])), mat);
}
/** Vértices de un polígono regular acostado. */
const rueda = (x: number, y: number, z: number, r: number, n: number, giro = 0.5): P3[] => Array.from({ length: n }, (_, k): P3 => { const a = ((k + giro) / n) * Math.PI * 2; return [x + Math.sin(a) * r, y, z + Math.cos(a) * r]; });
/** Tronco de pirámide de `n` lados: columnas, barriles, muelas, discos. */
const tronco = (o: Obra, x: number, y0: number, z: number, r0: number, r1: number, h: number, n: number, mat: Mat = 'pieza', giro = 0.5): void => { o.casco([...rueda(x, y0, z, r0, n, giro), ...rueda(x, y0 + h, z, r1, n, giro)], mat); };
/** Un saco parado y lleno: fondo plano, panza, los hombros caídos y la boca atada con su cordel. */
function saco(o: Obra, x: number, y: number, z: number, k = 1, giro = 0): void {
  const ocho = (r: number, v: number, chato = 0.74): P3[] => Array.from({ length: 8 }, (_, i): P3 => { const a = ((i + 0.5) / 8) * Math.PI * 2, u = Math.sin(a) * r * k, w = Math.cos(a) * r * k * chato; return [x + u * Math.cos(giro) + w * Math.sin(giro), y + v * k, z + w * Math.cos(giro) - u * Math.sin(giro)]; });
  o.casco([...ocho(0.55, 0), ...ocho(0.74, 0.45), ...ocho(0.6, 1.05), ...ocho(0.26, 1.34)], 'viga'); o.casco([...ocho(0.24, 1.3, 1), ...ocho(0.24, 1.46, 1)], 'pieza'); o.casco([...ocho(0.19, 1.44), ...ocho(0.38, 1.68, 0.55)], 'viga');
}

// ── MILL ABOUT ── el molino: el árbol en el medio, las muelas abajo, la rueda grande a media altura y el rotor arriba.
function molino(): Obra {
  const o = new Obra('molino', 'pozo'), R = 22, A = R * Math.cos(15 * G), H = 40, C: P2 = [0, A], P = polar(C);
  const ps = Array.from({ length: 12 }, (_, k) => plano(P(-15 + k * 30, R)));
  recinto(o, ps, 0, H, [[0, 1, 6.5], [3, 14, 20, 5], [9, 29, 35, 5], [6, 27, 32.5, 6]]);
  o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 27, 2 * A);
  losa(o, ps, C, 1, 1); losa(o, ps, C, H, 1, 0.55);
  /** Radio donde el piso toca el muro, a `u` grados. */
  const rw = (u: number): number => (A - 0.8) / Math.cos(((((u + 15) % 30) + 30) % 30 - 15) * G);
  /** Balcón de tablas contra el muro, cortado por paños para que siga las esquinas. */
  const balcon = (u0: number, u1: number, y: number, r0 = 14.5, g = 0.7): void => {
    const cortes = [u0]; for (let c = -345; c < 720; c += 30) if (c > u0 + 2 && c < u1 - 2) cortes.push(c); cortes.push(u1);
    for (let i = 0; i + 1 < cortes.length; i++) { const a = cortes[i], b = cortes[i + 1]; o.casco([P(a, r0, y), P(a, rw(a), y), P(b, r0, y), P(b, rw(b), y)].flatMap(([x, yy, z]): P3[] => [[x, yy, z], [x, yy - g, z]]), 'viga'); }
    // canto de madera y, por debajo, pies de amigo que van al muro
    for (let i = 0; i + 1 < cortes.length; i++) palo(o, P(cortes[i], r0 - 0.1, y - g - 0.2), P(cortes[i + 1], r0 - 0.1, y - g - 0.2), 0.45, 0.45);
    const n = Math.max(2, Math.round((u1 - u0) / 16)); for (let i = 0; i < n; i++) { const u = u0 + ((u1 - u0) * (i + 0.5)) / n; palo(o, P(u, r0 - 0.1, y - g - 0.2), P(u, rw(u), y - g - 0.2), 0.45, 0.4); palo(o, P(u, r0 + 1.4, y - g - 0.2), P(u, rw(u) + 0.1, y - g - 3), 0.4, 0.5); }
  };

  // el árbol: de la solera a la viga de arriba, con sus zunchos
  tronco(o, 0, 1, C[1], 1.05, 0.9, 30.3, 8, 'viga');
  for (const y of [6.8, 16, 22, 26]) tronco(o, 0, y, C[1], 1.2, 1.2, 0.4, 8, 'pieza');

  // las muelas: la solera, la volandera con sus rayones y el guardapolvo de tablas por detrás
  tronco(o, 0, 1, C[1], 5.9, 5.8, 1.4, 16, 'pieza'); tronco(o, 0, 2.4, C[1], 4.9, 4.7, 1.6, 16, 'pieza');
  for (let k = 0; k < 10; k++) { const u = k * 36 + 8; palo(o, P(u, 1.7, 4.02), P(u + 17, 4.45, 4.02), 0.22, 0.1); }
  for (const u of [45, 135]) palo(o, P(u, 1.7, 4.12), P(u + 180, 1.7, 4.12), 0.4, 0.28);
  // las duelas del guardapolvo, una por una, con su aro
  for (let u = 135; u < 225; u += 9) palo(o, P(u + 4.5, 5.45, 2.3), P(u + 4.5, 5.45, u % 2 ? 3.9 : 3.7), 0.72, 0.3); for (let u = 135; u < 225; u += 15) palo(o, P(u, 5.66, 3.1), P(u + 15, 5.66, 3.1), 0.2, 0.3, 'pieza');

  // la tolva, sobre su castillete: cuatro tablas en embudo, el grano adentro y la canaleja que baja al ojo de la muela
  const [hx, , hz] = P(62, 3.1);
  const tabla = (dx: number, dz: number): void => { const l = (k: number, y: number, e: number): P3[] => (dx ? [[hx + dx * (k - e), y, hz - k], [hx + dx * (k - e), y, hz + k], [hx + dx * k, y, hz - k], [hx + dx * k, y, hz + k]] : [[hx - k, y, hz + dz * (k - e)], [hx + k, y, hz + dz * (k - e)], [hx - k, y, hz + dz * k], [hx + k, y, hz + dz * k]]); o.casco([...l(0.65, 5.8, 0.2), ...l(2, 8.4, 0.25)], 'viga'); };
  tabla(1, 0); tabla(-1, 0); tabla(0, 1); tabla(0, -1); for (const d of [-1.9, 1.9]) { o.caja(hx + d, 8.3, hz, 0.35, 0.3, 4.15, 'pieza').caja(hx, 8.3, hz + d, 3.45, 0.3, 0.35, 'pieza'); }
  o.caja(hx, 7.3, hz, 2.7, 0.2, 2.7, 'pieza').caja(hx, 5.7, hz, 1.2, 0.2, 1.2, 'viga');
  for (const u of [40, 84]) { const [x, , z] = P(u, 7); palo(o, [x, 1, z], [x, 7.6, z], 0.55, 0.55); palo(o, [x, 7.2, z], [hx, 7.2, hz], 0.35, 0.4); palo(o, [x, 3.6, z], [(x + hx) / 2, 7, (z + hz) / 2], 0.3, 0.3); }
  { const [x, , z] = P(40, 7), [a, , b] = P(84, 7); palo(o, [x, 6.2, z], [a, 6.2, b], 0.3, 0.3); }
  { const [x, , z] = P(62, 1.9); palo(o, [hx, 5.8, hz], [x, 4.5, z], 0.75, 0.2, 'viga'); }

  // la rueda grande: corona, seis brazos y veinticuatro dientes; se camina por encima
  for (let k = 0; k < 24; k++) { const u = k * 15; o.casco([P(u, 4.6, 12), P(u, 7.2, 12), P(u + 15, 4.6, 12), P(u + 15, 7.2, 12)].flatMap(([x, y, z]): P3[] => [[x, y, z], [x, y - 1, z]]), 'viga'); }
  for (let k = 0; k < 24; k++) { const u = k * 15 + 5; palo(o, P(u, 7.1, 11.5), P(u, 7.95, 11.5), 0.62, 0.7, 'pieza'); }
  tronco(o, 0, 10.6, C[1], 1.9, 1.9, 1.7, 12, 'pieza');
  for (let k = 0; k < 6; k++) { const u = k * 60 + 30; palo(o, P(u, 1.6, 11.5), P(u, 4.8, 11.5), 0.9, 0.7, 'pieza'); palo(o, P(u, 0.9, 8.3), P(u, 4.9, 10.9), 0.45, 0.45); }

  // la linterna que engrana con la rueda: dos platos, ocho husos y su propio eje
  const [lx, , lz] = P(215, 9.9);
  tronco(o, lx, 1, lz, 0.6, 0.6, 13.6, 8, 'viga'); tronco(o, lx, 10, lz, 2.5, 2.5, 0.7, 12, 'viga'); tronco(o, lx, 13.2, lz, 2.6, 2.6, 0.8, 12, 'viga');
  for (let k = 0; k < 8; k++) { const a = (215 + 22.5 + k * 45) * G, x = lx + Math.sin(a) * 2, z = lz + Math.cos(a) * 2; tronco(o, x, 10.7, z, 0.24, 0.24, 2.5, 6, 'pieza'); }
  tronco(o, lx, 1, lz, 1.3, 0.9, 0.8, 8, 'pieza');

  // arriba: la linterna del árbol, la rueda parada que la mueve y el eje de las aspas, que entra por el muro del sur
  tronco(o, 0, 28.4, C[1], 2.4, 2.4, 0.5, 12, 'viga'); tronco(o, 0, 29.8, C[1], 2.4, 2.4, 0.45, 12, 'viga');
  for (let k = 0; k < 8; k++) { const [x, , z] = P(k * 45 + 22, 1.95); tronco(o, x, 28.9, z, 0.22, 0.22, 0.9, 6, 'pieza'); }
  o.caja(0, 31.2, C[1], 41.6, 0.9, 1.1, 'viga');
  const zr = C[1] - 3.6, V = (a: number, r: number, z: number): P3 => [Math.sin(a * G) * r, 34.2 + Math.cos(a * G) * r, z];
  for (let k = 0; k < 16; k++) { const a = k * 22.5; o.casco([zr - 0.35, zr + 0.35].flatMap((z) => [V(a, 3.2, z), V(a, 4.2, z), V(a + 22.5, 3.2, z), V(a + 22.5, 4.2, z)]), 'viga'); palo(o, V(a + 11.25, 3.7, zr + 0.3), V(a + 11.25, 3.7, zr + 1.05), 0.45, 0.45, 'pieza'); }
  for (const a of [45, 135]) palo(o, V(a, 3.4, zr), V(a + 180, 3.4, zr), 0.6, 0.6, 'pieza');
  palo(o, [0, 34.2, 0.6], [0, 34.2, C[1] + 4.6], 1.2, 1.2); o.caja(0, 33.4, zr, 1.9, 1.6, 1.1, 'pieza');
  o.caja(0, 32.6, C[1] + 4.2, 41, 0.8, 0.9, 'viga').caja(0, 33.3, C[1] + 4.2, 1.8, 0.5, 1.2, 'pieza');

  // la vuelta de subida: balcón por balcón alrededor del árbol
  balcon(38, 64, 3.2); balcon(73, 101, 5.4); balcon(109, 136, 7.6); balcon(144, 172, 9.8);
  { const a = P(158, 14.7, 9.8), b = P(158, 6.8, 12.05); o.rampa(...a, ...b, 2.8, 0.45, 'viga'); }
  balcon(205, 236, 16.2); balcon(244, 268, 18.2);
  balcon(354, 382, 22.6); balcon(34, 61, 24.6); balcon(74, 101, 26.6);

  // el piso de los sacos, con sus dos pies derechos, y el desván de la salida
  balcon(278, 341, 20.4, 7.5, 0.8);
  for (const u of [292, 326]) { const [x, , z] = P(u, 9); tronco(o, x, 1, z, 0.6, 0.45, 19, 8, 'viga'); tronco(o, x, 18.4, z, 0.5, 1.2, 1.3, 8, 'viga'); }
  balcon(112, 202, 27, 9, 0.9);
  for (const u of [130, 158]) { const [x, , z] = P(u, 10.2); palo(o, [x, 26, z], P(u, rw(u), 19.5), 0.55, 0.55); }
  for (const [u, r, k, gi] of [[334, 18.2, 1.2, 0.1], [329, 18.6, 1, 0.7], [339, 17.2, 0.95, 1.3], [283, 18, 1.1, 0.4]] as const) { const [x, , z] = P(u, r); saco(o, x, 20.4, z, k, gi); }
  for (const [u, r, k, gi] of [[150, 17.6, 1.3, 0.2], [155, 18.5, 1.05, 1], [146, 18.6, 0.9, 0.5], [20, 18, 1.2, 0.9], [26, 18.6, 0.95, 0.3]] as const) { const [x, , z] = P(u, r); saco(o, x, 1, z, k, gi); }
  // la manga que baja la harina del piso de sacos a un arcón abierto
  { const a = P(310, 17, 19.7), b = P(310, 17, 4.6); palo(o, a, b, 0.8, 0.8, 'pieza'); const [x, , z] = b; o.caja(x, 1, z, 3.6, 0.5, 3.6, 'viga'); for (const s of [-1, 1]) { o.caja(x + s * 1.65, 1.5, z, 0.3, 1.8, 3.6, 'viga').caja(x, 1.5, z + s * 1.65, 3, 1.8, 0.3, 'viga'); } tronco(o, x, 1.5, z, 1.9, 0.3, 1.5, 8, 'pieza'); }
  // la grúa de las muelas y una muela de repuesto apoyada en el muro
  { const [x, , z] = P(285, 10.5), j = P(285, 6.6, 9.2); tronco(o, x, 1, z, 0.55, 0.4, 9, 8, 'viga'); palo(o, [x, 9.4, z], j, 0.55, 0.55); palo(o, [x, 5.4, z], P(285, 8.2, 9.2), 0.4, 0.4); o.adorno('cadena', j[0], 6.6, j[2], 0, 2.8, 0); o.caja(j[0], 6.1, j[2], 2.6, 0.5, 0.5, 'viga'); for (const s of [-1, 1]) o.caja(j[0] + s * 1.3, 4.8, j[2], 0.35, 1.8, 0.5, 'viga'); }
  { const u = 252, t: P2 = [Math.cos(u * G), -Math.sin(u * G)], M = (a: number, r: number, d: number): P3 => { const [x, , z] = P(u, rw(u) - d); return [x + t[0] * Math.sin(a * G) * r, 3.6 + Math.cos(a * G) * r, z + t[1] * Math.sin(a * G) * r]; }; for (let k = 0; k < 12; k++) o.casco([0.15, 0.95].flatMap((d) => [M(k * 30, 0.6, d), M(k * 30, 2.65, d), M(k * 30 + 30, 0.6, d), M(k * 30 + 30, 2.65, d)]), 'pieza'); }
  // por este costado sube el aire que aventaba el grano
  { const [x, , z] = P(260, 11.4); o.viento(x, 1, z, 4.2, 22, 4.2, 14); for (const d of [-1.5, -0.5, 0.5, 1.5]) o.caja(x + d, 0.96, z, 0.35, 0.1, 4.2, 'viga'); }

  o.riel('cadena', [P(16, 13, 3), P(45, 13, 5.4), P(75, 12.4, 8.2), P(105, 12.4, 10.6), P(130, 12.4, 12.6)]);
  o.puesto('suelo', P(20, 15, 1), P(120, 12, 1), P(240, 16, 1), P(345, 13, 1), P(300, 12, 20.4), P(130, 14, 27), P(185, 14, 27))
    .puesto('percha', P(87, 17, 5.4), P(222, 17, 16.2), P(8, 17, 22.6), P(316, 16, 20.4))
    .puesto('aire', P(90, 10, 17), P(300, 11, 26), P(20, 12, 14)).ancla(P(60, 9, 20), P(250, 9, 28), P(150, 8, 34))
    .disco('tiempo', P(180, 6, 13.2), P(260, 11.4, 23)).disco('vida', P(0, 12, 2.2));
  return o.ruta([0, 1, 2], P(22, 17, 1), P(51, 17, 3.2), P(87, 17, 5.4), P(122, 17, 7.6), P(152, 17, 9.8), P(158, 15, 9.8), P(159, 6.2, 12), P(188, 6, 12), P(208, 6.2, 12), P(212, 8.4, 14), P(222, 11.4, 14), P(224, 16.4, 16.2), P(254, 17, 18.2), P(283, 15, 20.4), P(315, 13, 20.4), P(337, 15, 20.4), P(2, 17, 22.6), P(20, 17, 22.6), P(46, 17, 24.6), P(86, 17, 26.6), P(120, 16, 27), P(150, 14, 27), [0, 27, 2 * A - 1.4]);
}

// ── SAIL AWAY ── un barco varado en el dique seco del castillo: casco roto por el medio, alcázar a popa, castillo a proa y dos palos.
function velero(): Obra {
  const o = new Obra('velero', 'sala'), H = 34, C: P2 = [0, 34];
  const ps: P2[] = [[-8, 0], [8, 0], [17, 9], [22, 24], [22, 42], [16, 56], [6.5, 68], [-6.5, 68], [-16, 56], [-22, 42], [-22, 24], [-17, 9]];
  recinto(o, ps, 0, H, [[0, 1, 6.5], [6, 13, 18.5], [3, 17, 25, 9], [9, 17, 25, 9]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 13, 68);
  losa(o, ps, C, 1, 1); losa(o, ps, C, H, 1, 0.55);

  // el casco, cuaderna por cuaderna
  const cuad = (z: number, b: number, alto: number): P3[] => [[-b * 0.3, 1, z], [-b * 0.8, 2.4, z], [-b, 4.6, z], [-b * 0.95, alto, z], [b * 0.95, alto, z], [b, 4.6, z], [b * 0.8, 2.4, z], [b * 0.3, 1, z]];
  const paño = (z0: number, b0: number, z1: number, b1: number, alto: number): void => {
    o.casco([...cuad(z0, b0, alto), ...cuad(z1, b1, alto)], 'viga');
    for (const s of [-1, 1]) { palo(o, [s * (b0 + 0.05), 4.6, z0], [s * (b1 + 0.05), 4.6, z1], 0.4, 0.4, 'pieza'); palo(o, [s * (b0 * 0.95 + 0.05), alto - 0.25, z0], [s * (b1 * 0.95 + 0.05), alto - 0.25, z1], 0.45, 0.45, 'pieza'); }
  };
  paño(13, 6.2, 18, 7.6, 10.4); paño(18, 7.6, 23, 8.8, 10.4); paño(23, 8.8, 30, 9.6, 6.4); paño(37, 9.4, 44, 8.4, 6.4); paño(44, 8.4, 50, 5.6, 8.8); paño(50, 5.6, 56, 0.7, 8.8);
  // el rumbo: ahí quedan la quilla, la cubierta y las costillas peladas; se atraviesa caminando
  o.casco([30, 37].flatMap((z): P3[] => [[-9.1, 6.4, z], [9.1, 6.4, z], [-9.1, 5.8, z], [9.1, 5.8, z]]), 'viga');
  o.caja(0, 1, 33.5, 1.1, 0.9, 7, 'viga');
  for (const z of [31, 32.7, 34.3, 36]) for (const s of [-1, 1]) { const l: P3[] = [[s * 0.4, 1.4, z], [s * 3.4, 1.3, z], [s * 7.5, 2.4, z], [s * 9.3, 4.4, z], [s * 8.9, 6, z]]; for (let i = 0; i + 1 < l.length; i++) palo(o, l[i], l[i + 1], 0.5, 0.45); }
  for (const [s, y, z0, z1] of [[1, 2.5, 30, 32.4], [1, 4.3, 37, 33], [-1, 4.4, 30, 31.8], [-1, 2.6, 37, 35], [1, 5.6, 30, 34]] as const) palo(o, [s * (y > 3 ? 9.35 : 7.8), y, z0], [s * (y > 3 ? 9.55 : 8.1), y - 0.25, z1], 0.2, 0.75);
  // las tablas astilladas que le quedan al boquete: cuelgan de la cubierta y asoman del piso, ninguna igual
  for (const s of [-1, 1]) for (const [z, w, h, abajo] of [[30.4, 0.9, 2.6, 0], [31.7, 0.7, 1.2, 0], [34.9, 0.8, 0.9, 0], [36.4, 1, 2.2, 0], [30.6, 1, 1.7, 1], [33.6, 0.7, 0.7, 1], [36.3, 1.2, 2.4, 1]] as const) { const x = s * (abajo ? 8.7 : 9.15), y0 = abajo ? 1 : 5.9, y1 = abajo ? 1 + h : 5.9 - h, xp = s * (abajo ? 9.3 : 9.25); o.casco([[x - 0.15, y0, z - w / 2], [x + 0.15, y0, z - w / 2], [x - 0.15, y0, z + w / 2], [x + 0.15, y0, z + w / 2], [xp - 0.12, y1, z + (s > 0 ? 0.2 : -0.2) * w], [xp + 0.12, y1, z + (s > 0 ? 0.2 : -0.2) * w]], 'viga'); }
  // codaste, timón y roda
  o.casco([[-0.3, 1, 11.4], [0.3, 1, 11.4], [-0.3, 7.6, 12.4], [0.3, 7.6, 12.4], [-0.3, 1, 13.1], [0.3, 1, 13.1], [-0.3, 7.6, 13.1], [0.3, 7.6, 13.1]], 'viga');
  palo(o, [0, 1.3, 55.2], [0, 9, 56.2], 0.8, 0.9, 'pieza');
  // el espejo de popa, con sus ventanas
  for (const y of [7.6, 9.6]) palo(o, [-6.1, y, 12.9], [6.1, y, 12.9], 0.3, 0.3, 'pieza'); for (const x of [-4.2, -1.5, 1.5, 4.2]) o.adorno('ventana', x, 8.6, 12.94, 1.1, 1.4, 0.12);

  // la cámara del capitán, sobre el alcázar, con sus dos faroles
  o.caja(0, 10.4, 15.2, 8, 2.6, 3.8, 'viga').caja(0, 13, 15.2, 9, 0.45, 4.8, 'viga');
  for (const x of [-2.6, 2.6]) o.adorno('ventana', x, 11.7, 17.14, 1.2, 1.2, 0.12); o.caja(0, 10.4, 17.15, 1.5, 2.1, 0.14, 'pieza');
  for (const s of [-1, 1]) { o.caja(s * 4.2, 13.45, 13.2, 0.25, 0.9, 0.25, 'viga').caja(s * 4.2, 14.25, 13.2, 0.8, 0.12, 0.8, 'viga').caja(s * 4.2 - 0.34, 14.3, 13.2, 0.1, 0.7, 0.1, 'viga').caja(s * 4.2 + 0.34, 14.3, 13.2, 0.1, 0.7, 0.1, 'viga').adorno('brasa', s * 4.2, 14.6, 13.2, 0.55, 0.7, 0.55).caja(s * 4.2, 14.95, 13.2, 0.8, 0.2, 0.8, 'viga'); }
  // la rueda del timón
  { const cy = 11.95, z = 20.4, M = (a: number, r: number, dz = 0): P3 => [Math.sin(a * G) * r, cy + Math.cos(a * G) * r, z + dz];
    o.prisma(0, 10.4, z + 0.45, 0.8, 0.6, 0.45, 0.35, 1.6, 'viga');
    for (let k = 0; k < 8; k++) { palo(o, M(k * 45, 1.05), M(k * 45 + 45, 1.05), 0.2, 0.2, 'pieza'); palo(o, M(k * 45, 0), M(k * 45, 1.45), 0.13, 0.13); } palo(o, M(0, 0, -0.2), M(0, 0, 0.45), 0.35); }
  // puerta del alcázar y la escalera a la cubierta
  o.caja(-1.6, 6.4, 23.07, 2, 2.9, 0.14, 'pieza'); for (const x of [-5.6, 1.6]) o.adorno('ventana', x, 8.4, 23.08, 1.2, 1.1, 0.12);
  o.rampa(5, 6.4, 28.4, 5, 10.4, 22.7, 2.8, 0.5, 'viga'); o.rampa(-4, 6.4, 39.6, -4, 8.8, 44.3, 2.8, 0.5, 'viga');

  // las bordas: candeleros y pasamanos, abiertos donde apoyan las planchas
  const borda = (s: number, z0: number, b0: number, z1: number, b1: number, y: number): void => { const n = Math.max(1, Math.round((z1 - z0) / 2.4)), en = (i: number, h: number): P3 => [s * ((b0 + ((b1 - b0) * i) / n) * 0.95 - 0.2), y + h, z0 + ((z1 - z0) * i) / n]; for (let i = 0; i <= n; i++) palo(o, en(i, -0.05), en(i, 1), 0.26, 0.26); palo(o, en(0, 1.05), en(n, 1.05), 0.3, 0.22); };
  for (const s of [-1, 1]) { borda(s, 13.4, 6.3, 23, 8.8, 10.4); borda(s, 25, 9.1, 33.2, 9.5, 6.4); borda(s, 37, 9.4, 43.8, 8.45, 6.4); borda(s, 44.6, 8.3, 50, 5.6, 8.8); borda(s, 50, 5.6, 55.4, 1.3, 8.8); }

  // palo mayor con su cofa, dos vergas y la vela rota
  tronco(o, 0, 1.8, 34, 0.75, 0.42, 29.4, 8, 'viga'); for (const y of [8.6, 13, 23.5]) tronco(o, 0, y, 34, 0.85, 0.82, 0.35, 8, 'pieza');
  tronco(o, 0, 16.9, 34, 2.7, 2.7, 0.55, 8, 'viga'); for (let k = 0; k < 4; k++) { const a = (k * 90 + 45) * G; palo(o, [Math.sin(a) * 0.55, 14.8, 34 + Math.cos(a) * 0.55], [Math.sin(a) * 2.2, 17, 34 + Math.cos(a) * 2.2], 0.3); }
  { const l = rueda(0, 17.45, 34, 2.5, 8); l.forEach((p, i) => { const q = l[(i + 1) % 8]; palo(o, p, [p[0], 18.45, p[2]], 0.18); if (i % 4 !== 1) palo(o, [p[0], 18.45, p[2]], [q[0], 18.45, q[2]], 0.2, 0.18); }); }
  const verga = (y: number, z: number, m: number, r: number): void => { for (const s of [-1, 1]) { o.casco([[0, r], [s * m, r * 0.45]].flatMap(([x, k]): P3[] => [[x, y - k, z - k], [x, y + k, z - k], [x, y - k, z + k], [x, y + k, z + k]]), 'viga'); palo(o, [s * m * 0.92, y, z], [s * 0.3, y + Math.min(3.4, m * 0.36), z], 0.1); } };
  verga(14.4, 34.75, 11, 0.36); verga(26, 34.65, 8, 0.3);
  // las velas aferradas: la lona recogida en bolsas bajo cada verga, atada entre una y otra
  const aferrada = (y: number, z: number, m: number, n: number): void => { for (let i = 0; i < n; i++) { const x0 = -m + (2 * m * i) / n + 0.14, x1 = -m + (2 * m * (i + 1)) / n - 0.14, xm = (x0 + x1) / 2, h = 0.85 + ((i * 7) % 3) * 0.22; o.casco([[x0, y, z - 0.2], [x1, y, z - 0.2], [x0, y, z + 0.3], [x1, y, z + 0.3], [x0 + 0.2, y - h * 0.6, z - 0.3], [x1 - 0.2, y - h * 0.6, z - 0.3], [x0 + 0.2, y - h * 0.6, z + 0.45], [x1 - 0.2, y - h * 0.6, z + 0.45], [xm, y - h, z + 0.05]], 'pieza'); } };
  aferrada(25.85, 34.65, 7.2, 8); aferrada(19.85, 49.1, 5.8, 7);
  // obenques con sus flechastes
  for (const s of [-1, 1]) { const a = (z: number, k: number): P3 => [s * (8.9 + (0.9 - 8.9) * k), 6.4 + (16.6 - 6.4) * k, z + (34 - z) * k]; for (const z of [29.6, 32]) palo(o, a(z, 0), a(z, 0.96), 0.16); for (let i = 1; i < 7; i++) palo(o, a(29.6, i / 7.6), a(32, i / 7.6), 0.1, 0.1, 'pieza'); }
  // trinquete
  tronco(o, 0, 8.8, 48.5, 0.55, 0.32, 16.4, 8, 'viga'); verga(20, 49.1, 6.6, 0.26); for (const y of [13.6, 18.6]) tronco(o, 0, y, 48.5, 0.68, 0.65, 0.3, 8, 'pieza');
  // el cabrestante
  tronco(o, 0, 6.4, 41.3, 0.9, 0.6, 1.1, 8, 'pieza'); tronco(o, 0, 7.5, 41.3, 0.85, 0.85, 0.4, 8, 'viga'); for (let k = 0; k < 4; k++) { const a = (k * 90 + 20) * G; palo(o, [0, 7.7, 41.3], [Math.sin(a) * 1.9, 7.7, 41.3 + Math.cos(a) * 1.9], 0.18); }

  // el bauprés llega hasta la galería de la salida, que descansa en los muros
  o.rampa(0, 8.8, 52.6, 0, 13, 62.2, 1.5, 0.8, 'viga'); palo(o, [0, 8.2, 55.6], [0, 11, 62.4], 0.7, 0.7, 'pieza');
  cuna(o, [[-4.6, 13, 62], [4.6, 13, 62], [-9, 13, 66.4], [9, 13, 66.4], [-6.4, 13, 67.6], [6.4, 13, 67.6]], 0.8, 'pieza'); for (const s of [-1, 1]) { palo(o, [s * 3.6, 12.4, 62.8], [s * 5.8, 7.5, 67.4], 0.6, 0.6, 'pieza'); palo(o, [s * 8, 12.4, 65.8], [s * 11, 8, 62], 0.6, 0.6, 'pieza'); }

  // las galerías del dique, con ménsulas, su escalera y la plancha hasta el barco
  for (const s of [-1, 1]) {
    cuna(o, [[s * 17.4, 8, 24], [s * 21.4, 8, 24], [s * 17.4, 8, 42], [s * 21.4, 8, 42]], 0.8, 'pieza');
    for (const z of [25.5, 30.5, 39.5]) o.casco([z - 0.45, z + 0.45].flatMap((zz): P3[] => [[s * 17.8, 7.2, zz], [s * 21.3, 7.2, zz], [s * 21.3, 4, zz]]), 'pieza');
    o.rampa(s * 14.8, 1, 13, s * 19.3, 8, 25, 3, 0.6, 'pieza');
    o.rampa(s * 17.6, 8, 35.1, s * 8.6, 6.4, 35.1, 2.2, 0.35, 'viga');
    // puntales que sostienen el casco
    for (const [z, b] of [[17, 7.3], [26.5, 9.2], [41, 8.9], [48, 6.6]] as const) { palo(o, [s * (b + 3.6), 1, z], [s * (b - 0.1), 4.4, z], 0.55, 0.55); o.caja(s * (b + 3.7), 1, z, 1.1, 0.45, 1.1, 'pieza'); }
  }
  // las rocas donde encalló
  for (const [x, z, r, h] of [[-6.5, 14.5, 2.2, 2], [6, 16.5, 1.8, 1.5], [-9.4, 22, 1.7, 2.6], [9.6, 44.5, 2, 2.4], [-7, 48, 2.3, 2.9], [4, 52.5, 2.6, 3.4], [-2.5, 55, 1.7, 2], [11.5, 40, 1.3, 1.2]] as const) o.casco([...rueda(x, 1, z, r, 6, x), ...rueda(x + 0.3, 1 + h * 0.7, z - 0.2, r * 0.7, 5, z), [x - 0.3, 1 + h, z + 0.2]], 'pieza');
  // el ancla grande, parada contra su bloque, y la cadena hasta la proa
  { const x = 13.5, z = 50; palo(o, [x, 1.5, z], [x, 6.6, z], 0.55, 0.55, 'pieza'); palo(o, [x - 1.7, 6, z], [x + 1.7, 6, z], 0.4, 0.4); for (let k = 0; k < 6; k++) { const a = (k * 60 + 30) * G, p: P3 = [x + Math.sin(a) * 0.55, 7.15 + Math.cos(a) * 0.55, z], b = a + 60 * G; palo(o, p, [x + Math.sin(b) * 0.55, 7.15 + Math.cos(b) * 0.55, z], 0.2, 0.2, 'pieza'); }
    for (const s of [-1, 1]) { const l: P3[] = [[x, 1.55, z], [x + s * 1.2, 1.9, z], [x + s * 2.1, 2.9, z]]; palo(o, l[0], l[1], 0.55, 0.55, 'pieza'); palo(o, l[1], l[2], 0.5, 0.5, 'pieza'); o.casco([z - 0.2, z + 0.2].flatMap((zz): P3[] => [[x + s * 1.55, 2.75, zz], [x + s * 2.6, 2.55, zz], [x + s * 2.35, 4.1, zz]]), 'pieza'); }
    for (let i = 0; i < 9; i++) o.caja(x - 0.9 - i * 0.92, 1, z + i * 0.12, 0.75, i % 2 ? 0.5 : 0.22, i % 2 ? 0.2 : 0.55, 'viga'); }
  // toneles que se salieron de la bodega
  const tonel = (x: number, y: number, z: number): void => { tronco(o, x, y, z, 0.62, 0.8, 0.75, 8, 'viga'); tronco(o, x, y + 0.75, z, 0.8, 0.62, 0.75, 8, 'viga'); for (const [h, r] of [[0.25, 0.72], [1.15, 0.73]] as const) tronco(o, x, y + h, z, r + 0.03, r + 0.03, 0.14, 8, 'pieza'); };
  for (const [x, z] of [[-14.6, 30], [-13, 31], [-14.4, 31.9], [13.4, 21], [14.8, 22]] as const) tonel(x, 1, z); tonel(-3, 1, 32.4); tonel(3.4, 1, 35);
  // la grúa del dique
  { palo(o, [18.5, 1, 47], [18.5, 16, 47], 0.8); palo(o, [18.8, 15.4, 47], [11.5, 16.4, 47], 0.6); palo(o, [18.5, 11, 47], [14.4, 15.8, 47], 0.45); o.adorno('cadena', 12, 11.4, 47, 0, 4.8, 0); tronco(o, 12, 9.9, 47, 0.7, 0.9, 0.75, 8, 'viga'); tronco(o, 12, 10.65, 47, 0.9, 0.7, 0.75, 8, 'viga'); }

  o.viento(-4.8, 6.4, 33.6, 3.4, 18.6, 3.4, 14).viento(-15.5, 1, 47, 4.2, 14, 4.2, 14); for (const d of [-1.4, -0.45, 0.5, 1.45]) o.caja(-15.5 + d, 0.96, 47, 0.35, 0.1, 4, 'viga');
  o.riel('cadena', [[3, 13.6, 17.5], [4.8, 15, 23], [4, 17, 29], [1.8, 17.7, 31.6]]);
  o.riel('cadena', [[2, 17.7, 36.5], [5.5, 17, 42], [6, 15.5, 50], [4, 14, 58], [2, 13.2, 63.5]]);
  o.puesto('suelo', [0, 1, 7], [-13, 1, 24], [13, 1, 33], [0, 10.4, 19], [-2.5, 6.4, 27], [4, 6.4, 38], [0, 8.8, 46], [-19.5, 8, 30], [19.5, 8, 39])
    .puesto('percha', [0, 13.45, 15.2], [1.7, 17.45, 34], [-19.5, 8, 26]).puesto('aire', [-12, 14, 20], [12, 15, 40], [0, 23, 46])
    .ancla([0, 30, 22], [-9, 24, 45], [9, 22, 27]).disco('tiempo', [-1.6, 18.6, 34], [0, 2.4, 33.5 + 1.6]).disco('vida', [2.5, 14.6, 14.4]).cierra();
  return o.ruta([0, 1, 2], [0, 1, 6.5], [-13, 1, 9.5], [-14.8, 1.2, 13.4], [-19.3, 8, 25.4], [-19.4, 8, 35.1], [-16.6, 8, 35.1], [-9, 6.5, 35.1], [-5, 6.4, 37.4], [-4, 6.6, 40], [-4, 8.8, 44.6], [-1.6, 8.8, 46.5], [-1.4, 8.8, 50.5], [0, 8.9, 52.9], [0, 13, 62.4], [0, 13, 66.6]);
}

/** Una paloma posada, de piedra gris: pecho, cabeza con pico y la cola en punta. Mira hacia `giro`. */
function paloma(o: Obra, x: number, y: number, z: number, giro: number, k = 1): void {
  const c = Math.cos(giro), s = Math.sin(giro), M = (u: number, v: number, w: number): P3 => [x + (u * c + w * s) * k, y + v * k, z + (w * c - u * s) * k];
  o.casco([M(-0.12, 0, 0), M(0.12, 0, 0), M(-0.34, 0.3, 0.1), M(0.34, 0.3, 0.1), M(-0.2, 0.62, 0.35), M(0.2, 0.62, 0.35), M(0, 0.3, 0.62), M(-0.2, 0.42, -0.45), M(0.2, 0.42, -0.45), M(0, 0.12, -0.3)], 'pieza');
  o.casco([M(-0.12, 0.55, 0.28), M(0.12, 0.55, 0.28), M(-0.14, 0.95, 0.42), M(0.14, 0.95, 0.42), M(-0.12, 0.6, 0.6), M(0.12, 0.6, 0.6), M(-0.1, 0.95, 0.68), M(0.1, 0.95, 0.68)], 'pieza');
  o.casco([M(-0.05, 0.8, 0.62), M(0.05, 0.8, 0.62), M(0, 0.72, 0.94), M(0, 0.7, 0.62)], 'viga');
  o.casco([M(-0.14, 0.45, -0.35), M(0.14, 0.45, -0.35), M(-0.34, 0.28, -0.95), M(0.34, 0.28, -0.95), M(-0.3, 0.18, -0.92), M(0.3, 0.18, -0.92), M(-0.14, 0.26, -0.3), M(0.14, 0.26, -0.3)], 'viga');
}

// ── PIGEONHOLE ── el palomar: la escalera giratoria en el medio, con sus brazos, y las paredes llenas de nichos; en los grandes se para uno.
function palomar(): Obra {
  const o = new Obra('palomar', 'pozo'), H = 42, C: P2 = [0, 19], P = polar(C);
  const ps: P2[] = [[-7, 0], [7, 0], [17, 19], [7, 38], [-7, 38], [-17, 19]];
  recinto(o, ps, 0, H, [[0, 1, 6.5], [3, 29, 34.5, 6]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 29, 38);
  losa(o, ps, C, 1, 1); losa(o, ps, C, H, 1, 0.55);
  /** Punto del lado `i`, a la fracción `f`, `d` metros hacia adentro de la línea del muro (la cara está a 1). */
  const M = (i: number, f: number, d: number, y: number): P3 => { const p = ps[i], q = ps[(i + 1) % ps.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t: P2 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [p[0] + t[0] * l * f - t[1] * d, y, p[1] + t[1] * l * f + t[0] * d]; };
  const largo = (i: number): number => Math.hypot(ps[(i + 1) % 6][0] - ps[i][0], ps[(i + 1) % 6][1] - ps[i][1]);
  /** Bloque pegado al muro: de `a` a `b` metros a lo largo del lado, de `d0` a `d1` hacia adentro. */
  const pegado = (i: number, a: number, b: number, d0: number, d1: number, y0: number, y1: number, mat: Mat): void => { const l = largo(i); o.casco([a / l, b / l].flatMap((f): P3[] => [M(i, f, d0, y0), M(i, f, d1, y0), M(i, f, d0, y1), M(i, f, d1, y1)]), mat); };
  /** Casillero de nichos: fondo de tabla, repisas y tabiques de piedra, y su alero en punta. */
  const casillero = (i: number, f: number, y: number, cols: number, filas: number): void => {
    const w = 1.45, h = 1.35, W = cols * w, a = largo(i) * f - W / 2;
    pegado(i, a, a + W, 0.95, 1.08, y, y + filas * h, 'viga');
    for (let j = 0; j <= filas; j++) pegado(i, a - 0.25, a + W + 0.25, 0.95, j ? 1.75 : 1.95, y + j * h - 0.12, y + j * h + 0.12, 'pieza');
    for (let k = 0; k <= cols; k++) pegado(i, a + k * w - 0.13, a + k * w + 0.13, 0.95, 1.6, y + 0.12, y + filas * h - 0.12, 'pieza');
    const Y = y + filas * h + 0.1, l = largo(i); o.casco([0.95, 1.7].flatMap((d): P3[] => [M(i, (a - 0.25) / l, d, Y), M(i, (a + W + 0.25) / l, d, Y), M(i, (a + W / 2) / l, d, Y + 1.1)]), 'viga');
  };
  /** Nicho grande, de pararse: repisa sobre dos ménsulas, jambas y tejadillo en punta. */
  const nicho = (i: number, f: number, y: number, W = 6): void => {
    const c = largo(i) * f, a = c - W / 2, b = c + W / 2, l = largo(i), en = (s: number, d: number, yy: number): P3 => M(i, s / l, d, yy);
    pegado(i, a, b, 0.9, 5, y - 0.7, y, 'viga'); pegado(i, a, b, 4.9, 5.2, y - 0.75, y - 0.15, 'pieza');
    for (const s of [a + 0.6, b - 0.6]) o.casco([s - 0.3, s + 0.3].flatMap((x): P3[] => [en(x, 0.95, y - 0.65), en(x, 4.4, y - 0.65), en(x, 0.95, y - 3.4)]), 'pieza');
    pegado(i, a, a + 0.45, 0.95, 2.6, y, y + 2.9, 'pieza'); pegado(i, b - 0.45, b, 0.95, 2.6, y, y + 2.9, 'pieza'); pegado(i, a, b, 0.92, 1.1, y, y + 2.9, 'viga');
    for (const [s0, s1] of [[a - 0.2, c], [b + 0.2, c]]) o.casco([0.95, 3].flatMap((d): P3[] => [en(s0, d, y + 2.8), en(s1, d, y + 4.4), en(s0, d, y + 3.2), en(s1, d, y + 4.8)]), 'viga');
  };

  // la escalera giratoria: el árbol, los peldaños en caracol y los brazos que salen de él
  tronco(o, 0, 1, C[1], 0.95, 0.75, 34.6, 8, 'viga'); tronco(o, 0, 1, C[1], 1.7, 1.2, 0.9, 8, 'pieza'); for (const y of [8, 15, 21, 27, 33]) tronco(o, 0, y, C[1], 1.05, 1.05, 0.35, 8, 'pieza');
  const peldaño = (u: number, y: number): void => { o.casco([P(u - 13, 0.6, y), P(u - 13, 4.3, y), P(u + 13, 0.6, y), P(u + 13, 4.3, y), P(u, 4.5, y)].flatMap(([x, yy, z]): P3[] => [[x, yy, z], [x, yy - 0.3, z]]), 'viga'); if (Math.round(y / 0.65) % 3 === 0) palo(o, P(u, 0.7, y - 1.5), P(u, 3, y - 0.25), 0.22, 0.22); };
  for (let k = 1; k <= 22; k++) peldaño(k * 22.5, 1 + k * 0.65);
  for (let k = 1; k <= 10; k++) peldaño(232 + k * 22.5, 20.9 + k * 0.65);
  // el pasamanos, de poste en poste, por el canto de la escalera
  for (const [u0, y0, n] of [[0, 1, 22], [232, 20.9, 10]] as const) for (let k = 2; k <= n; k += 2) { const u = u0 + k * 22.5, y = y0 + k * 0.65; palo(o, P(u, 4.1, y - 0.05), P(u, 4.1, y + 1), 0.16); if (k > 2) palo(o, P(u - 45, 4.1, y - 0.3), P(u, 4.1, y + 1), 0.14); }
  /** Brazo pasarela: tablón, baranda al costado y tornapunta al árbol. */
  const brazo = (u: number, y: number, r: number): void => { o.rampa(...P(u, 0.6, y), ...P(u, r, y), 2, 0.4, 'viga'); palo(o, P(u, 0.7, y - 3.4), P(u, r * 0.75, y - 0.35), 0.35); o.adorno('cadena', P(u, r - 0.5, y)[0], y, P(u, r - 0.5, y)[2], 0, H - 1 - y, 0); };
  brazo(132, 15.3, 8.8); brazo(232, 20.9, 8.8); brazo(108, 27.4, 9);
  // los brazos de la escala: arriba y abajo de la vuelta, cada uno con su escalera colgada junto a la pared
  const escala = (u: number, y: number, r: number, baja: number): void => { palo(o, P(u, 0.6, y), P(u, r + 0.3, y), 0.45, 0.45); palo(o, P(u, 0.7, y + 3), P(u, r * 0.7, y + 0.2), 0.2); const t: P2 = [Math.cos(u * G) * 0.6, -Math.sin(u * G) * 0.6], en = (s: number, yy: number): P3 => { const [x, , z] = P(u, r); return [x + t[0] * s, yy, z + t[1] * s]; }; for (const s of [-1, 1]) palo(o, en(s, y), en(s, y - baja), 0.16); for (let h = 0; h < baja; h += 1.1) palo(o, en(-1, y - h), en(1, y - h), 0.1); };
  escala(308, 13, 10.5, 8); escala(52, 25.5, 10.5, 7); escala(300, 33, 9, 6);

  // los nichos de pararse: los del camino y los que sirven de atalaya
  nicho(4, 0.34, 17, 7); nicho(2, 0.66, 19.6, 7); nicho(4, 0.34, 28, 7);
  nicho(5, 0.5, 7.4); nicho(1, 0.5, 11); nicho(5, 0.5, 23); nicho(1, 0.42, 25.5); nicho(2, 0.5, 8);
  // la galería del norte, a media altura, y la de la salida
  for (const [y, w] of [[19.2, 9], [29, 12]] as const) { cuna(o, [[-w / 2, y, 32.8], [w / 2, y, 32.8], [-w / 2, y, 37.2], [w / 2, y, 37.2]], 0.7, 'pieza'); for (const s of [-1, 1]) o.casco([-0.35, 0.35].flatMap((d): P3[] => [[s * (w / 2 - 0.9) + d, y - 0.6, 33.3], [s * (w / 2 - 0.9) + d, y - 0.6, 37.1], [s * (w / 2 - 0.9) + d, y - 3.6, 37.1]]), 'pieza'); }
  // los casilleros, pared por pared, entre nicho y nicho
  for (const [i, f, y, c, n] of [[1, 0.22, 3, 4, 4], [1, 0.76, 3, 5, 4], [1, 0.8, 14, 4, 4], [2, 0.25, 3, 5, 4], [2, 0.76, 11, 4, 4], [2, 0.3, 24, 5, 4], [4, 0.72, 3, 5, 4], [4, 0.26, 7, 4, 4], [4, 0.76, 13, 4, 4], [4, 0.75, 23, 4, 4], [5, 0.2, 14, 4, 4], [5, 0.24, 28, 5, 3], ] as const) casillero(i, f, y, c, n);
  casillero(3, 0.5, 9, 6, 4);
  // las palomas
  for (const [i, f, y] of [[5, 0.5, 7.4], [1, 0.5, 11], [1, 0.42, 25.5], [5, 0.5, 23], [2, 0.5, 8], [2, 0.66, 19.6]] as const) { const [x, , z] = M(i, f, 2.2, 0); paloma(o, x, y + 4.72, z, Math.atan2(C[0] - x, C[1] - z), 1.5); }
  for (const [i, f, y] of [[4, 0.34, 17], [2, 0.66, 19.6], [5, 0.5, 23]] as const) { const [x, , z] = M(i, f + 0.09, 2, y); paloma(o, x, y, z, Math.atan2(C[0] - x, C[1] - z) + 1.3, 1.3); }
  // el remate del árbol: la paloma grande, con las alas abiertas
  { const y = 35.6, z = C[1], V = (a: number, b: number, c: number): P3 => [a, y + b, z + c];
    o.casco([V(-0.4, 0, -0.3), V(0.4, 0, -0.3), V(-0.95, 0.9, -0.5), V(0.95, 0.9, -0.5), V(-0.6, 1.8, -0.7), V(0.6, 1.8, -0.7), V(0, 0.9, -1.9), V(-0.5, 1.2, 1.4), V(0.5, 1.2, 1.4), V(0, 0.2, 1)], 'pieza');
    o.casco([V(-0.35, 1.5, -1), V(0.35, 1.5, -1), V(-0.3, 2.9, -1.5), V(0.3, 2.9, -1.5), V(-0.35, 1.7, -1.9), V(0.35, 1.7, -1.9), V(-0.25, 2.8, -2.3), V(0.25, 2.8, -2.3)], 'pieza');
    o.casco([V(-0.14, 2.6, -2.2), V(0.14, 2.6, -2.2), V(0, 2.2, -3.1), V(0, 2.1, -2.2)], 'viga');
    o.casco([V(-0.4, 1.3, 1.1), V(0.4, 1.3, 1.1), V(-1.5, 1, 3.4), V(1.5, 1, 3.4), V(-1.4, 0.75, 3.3), V(1.4, 0.75, 3.3), V(-0.3, 0.8, 1), V(0.3, 0.8, 1)], 'viga');
    // las alas desplegadas, de frente, como en un escudo: tres paños que suben y las plumas largas colgando
    for (const s of [-1, 1]) { const ala = (l: [number, number][], e = 0.18, c = 0): void => { o.casco(l.flatMap(([x, yy]): P3[] => [V(s * x, yy, c - e), V(s * x, yy, c + e)]), 'pieza'); };
      ala([[0.55, 0.5], [0.55, 1.7], [2.5, 1.5], [2.5, 3.3]], 0.26); ala([[2.45, 1.5], [2.45, 3.3], [4.2, 2.6], [4.2, 4.7]], 0.2); ala([[4.15, 2.6], [4.15, 4.7], [5.7, 5.9], [5.2, 4]], 0.14);
      for (const [x, y0, l] of [[1.2, 0.8, 1], [2.2, 1.45, 1.35], [3.2, 2.05, 1.55], [4.2, 2.75, 1.6]] as const) ala([[x - 0.42, y0 - 0.15], [x + 0.42, y0 + 0.4], [x + 0.3, y0 - l]], 0.1); } }

  // el piso: el bebedero redondo, dos comederos largos y los sacos de grano
  for (let k = 0; k < 8; k++) { const q = (a: number, r: number, y: number): P3 => [8.6 + Math.sin(a * G) * r, y, 17 + Math.cos(a * G) * r]; o.casco([1, 1.9].flatMap((y): P3[] => [q(k * 45, 1.9, y), q(k * 45, 2.5, y), q(k * 45 + 45, 1.9, y), q(k * 45 + 45, 2.5, y)]), 'pieza'); }
  tronco(o, 8.6, 1, 17, 1.95, 1.95, 0.45, 8, 'viga'); tronco(o, 8.6, 1.4, 17, 0.45, 0.3, 1.5, 8, 'pieza'); tronco(o, 8.6, 2.9, 17, 0.4, 1, 0.45, 8, 'pieza'); paloma(o, 8.6 + 2.2, 1.9, 17, -1.6, 0.9);
  for (const [i, f] of [[5, 0.5], [4, 0.6]] as const) { const c = largo(i) * f; pegado(i, c - 2.8, c + 2.8, 2.6, 3.8, 1.5, 1.75, 'viga'); pegado(i, c - 2.8, c + 2.8, 2.5, 2.75, 1.75, 2.2, 'viga'); pegado(i, c - 2.8, c + 2.8, 3.65, 3.9, 1.75, 2.2, 'viga'); for (const s of [-2.3, 2.3]) pegado(i, c + s - 0.2, c + s + 0.2, 2.7, 3.7, 1, 1.55, 'viga'); }
  for (const [x, z, k, gi] of [[-4.6, 33.6, 1.1, 0.3], [-3.3, 34.6, 0.9, 1.2], [-5.4, 35, 0.85, 2], [6, 5.5, 1, 0.8]] as const) saco(o, x, 1, z, k, gi);

  o.viento(-9.5, 1, 19, 4, 14.5, 4, 14); for (const d of [-1.3, -0.45, 0.45, 1.3]) o.caja(-9.5 + d, 0.96, 19, 0.35, 0.1, 3.8, 'viga');
  o.riel('cadena', [[5.5, 8.4, 28], [-1, 9.6, 30], [-7.5, 11, 25], [-8.6, 13, 18], [-7, 15, 11], [0, 16.8, 8.6], [7, 18.4, 12]]);
  const enNicho = (i: number, f: number, y: number, d = 3.2): P3 => M(i, f, d, y);
  o.puesto('suelo', [0, 1, 6], [10, 1, 23], [-5, 1, 28], [0, 1, 31], [0, 29, 34.5], [0, 19.2, 34.5])
    .puesto('percha', enNicho(5, 0.5, 7.4), enNicho(1, 0.5, 11), enNicho(5, 0.5, 23), enNicho(2, 0.5, 8)).puesto('aire', [-9, 12, 14], [9, 22, 14], [0, 33, 29])
    .ancla([-8, 24, 14], [8, 30, 24], [0, 34, 10]).disco('tiempo', enNicho(1, 0.42, 26.6, 3.4), [-9.5, 14, 19]).disco('vida', enNicho(1, 0.5, 12, 3.4));
  const paso = (k: number): P3 => P(k * 22.5, 2.9, 1 + k * 0.65), paso2 = (k: number): P3 => P(232 + k * 22.5, 2.9, 20.9 + k * 0.65);
  return o.ruta([0, 1, 2], [0, 1, 11], P(0, 6, 1), ...Array.from({ length: 11 }, (_, i) => paso(2 * i + 1)), paso(22), P(132, 4, 15.3), P(132, 8.4, 15.3), enNicho(4, 0.34, 17), [-6, 19.2, 34.4], [0, 19.2, 34.6], [4.4, 19.2, 34.4], enNicho(2, 0.66, 19.6), P(232, 8.4, 20.9), P(232, 3.4, 20.9), ...[1, 3, 5, 7, 9, 10].map(paso2), P(108, 5, 27.4), P(108, 8.6, 27.4), enNicho(4, 0.34, 28), [-4.6, 29, 34.6], [0, 29, 36.4]);
}

// ── CROSSWIND ── las veletas: cuatro brazos en diagonal, un gallo de hierro colosal en el medio y un viento que da la vuelta de un brazo al otro.
/** Placa convexa parada: origen, hacia dónde corre `u` (acostado) y sus puntos [u, alto]. */
function lamina(o: Obra, c: P3, u: P2, pts: P2[], e = 0.3, mat: Mat = 'viga', corre = 0): void {
  o.casco(pts.flatMap(([a, v]): P3[] => [-1, 1].map((k): P3 => [c[0] + u[0] * a - u[1] * (corre + (k * e) / 2), c[1] + v, c[2] + u[1] * a + u[0] * (corre + (k * e) / 2)])), mat);
}
/** Una pluma o un cuerno: tramos encadenados, cada punto con su medio ancho. */
function cinta(o: Obra, c: P3, u: P2, l: [number, number, number][], e = 0.3, mat: Mat = 'viga'): void {
  const lado = l.map(([a, v, w], i): [P2, P2] => { const p = l[Math.max(0, i - 1)], q = l[Math.min(l.length - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy); return [[a - (dy / n) * w, v + (dx / n) * w], [a + (dy / n) * w, v - (dx / n) * w]]; });
  for (let i = 0; i + 1 < l.length; i++) lamina(o, c, u, [...lado[i], ...lado[i + 1]], e, mat);
}

function veletas(): Obra {
  const o = new Obra('veletas', 'sala'), H = 34, C: P2 = [0, 34], k7 = Math.SQRT1_2;
  const ps: P2[] = [[-6, 0], [6, 0], [6, 16.7], [21.2, 1.5], [32.5, 12.8], [11.3, 34], [32.5, 55.2], [21.2, 66.5], [6, 51.3], [6, 68], [-6, 68], [-6, 51.3], [-21.2, 66.5], [-32.5, 55.2], [-11.3, 34], [-32.5, 12.8], [-21.2, 1.5], [-6, 16.7]];
  recinto(o, ps, 0, H, [[0, 1, 6.5], [9, 14, 19.5], [3, 17, 27, 7], [6, 19, 29, 7], [12, 22, 30, 7], [15, 13, 23, 7]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 14, 68);
  losa(o, ps, C, 1, 1); losa(o, ps, C, H, 1, 0.5);
  // fuera de la planta, entre brazo y brazo: tapas que no se ven, para que los andamios de la pelea no se cuelguen detrás de los muros
  for (const t of [[[6.1, 0], [21.2, 1.4], [6.1, 16.6]], [[32.5, 13], [11.5, 34], [32.5, 55]], [[6.1, 68], [21.2, 66.6], [6.1, 51.4]]] as P2[][]) for (const lado of [1, -1]) for (const y of [13, 20]) o.casco(t.flatMap(([x, z]): P3[] => [[x * lado, y, z], [x * lado, y + 0.4, z]]), 'invisible');
  /** Los brazos: 0 sudeste, 1 noreste, 2 noroeste, 3 sudoeste. `s` sale del centro, `t` mira al brazo siguiente. */
  const EJE: P2[] = [[k7, -k7], [k7, k7], [-k7, k7], [-k7, -k7]];
  const A = (k: number, s: number, t: number, y = 1): P3 => { const [a, b] = EJE[k]; return [C[0] + a * s - b * t, y, C[1] + b * s + a * t]; };
  const tablado = (k: number, s0: number, s1: number, t0: number, t1: number, y: number, g = 0.7, mat: 'piso' | 'pieza' = 'piso'): void => cuna(o, [A(k, s0, t0, y), A(k, s0, t1, y), A(k, s1, t0, y), A(k, s1, t1, y)], g, mat);
  /** Ménsula en el muro de un brazo (`lado` ±1). */
  const mensula = (k: number, s: number, lado: number, y: number, sale = 3.2): void => { o.casco([s - 0.35, s + 0.35].flatMap((q): P3[] => [A(k, q, lado * 7.05, y), A(k, q, lado * (7.05 - sale), y), A(k, q, lado * 7.05, y - sale)]), 'pieza'); };
  /** Pilar de sillería: basa, fuste y capitel que recibe el tablado. */
  const pilar = (p: P3, y: number, r = 0.9): void => { const [x, , z] = p; tronco(o, x, 1, z, r * 1.5, r * 1.15, 0.8, 8); tronco(o, x, 1.8, z, r, r * 0.85, y - 3, 8); tronco(o, x, y - 1.2, z, r * 0.85, r * 1.9, 1.2, 8); };

  // ── el pedestal: dos gradas, la columna de piedra y el balcón redondo que la abraza ──
  tronco(o, 0, 1, C[1], 6.3, 6, 2.4, 8, 'pieza', 0); tronco(o, 0, 3.4, C[1], 4, 3.6, 2.6, 8, 'pieza', 0); tronco(o, 0, 6, C[1], 2, 1.5, 5.5, 8, 'pieza', 0);
  for (let i = 0; i < 8; i++) { const a = (i * 45) * G, b = (i * 45 + 45) * G, p = (u: number, r: number, y: number): P3 => [Math.sin(u) * r, y, C[1] + Math.cos(u) * r]; o.casco([p(a, 1.45, 11.5), p(b, 1.45, 11.5), p(a, 7.5, 11.5), p(b, 7.5, 11.5), p(a, 1.45, 10.9), p(b, 1.45, 10.9), p(a, 7.5, 10.9), p(b, 7.5, 10.9)], 'piso');
    palo(o, p(a, 1.7, 7.8), p(a, 6.4, 10.75), 0.5, 0.55, 'pieza'); }
  // ── el mástil de hierro y la rosa de los cuatro rumbos, con sus letras ──
  tronco(o, 0, 11.5, C[1], 1, 0.7, 1.2, 8); tronco(o, 0, 12.7, C[1], 0.55, 0.4, 10.6, 8, 'viga');
  for (const y of [15.6, 19.2]) tronco(o, 0, y, C[1], 0.95, 0.95, 0.4, 8);
  const LETRAS: Record<string, [number, number, number, number][]> = { N: [[-0.7, -1, -0.7, 1], [-0.7, 1, 0.7, -1], [0.7, -1, 0.7, 1]], S: [[0.7, 1, -0.7, 1], [-0.7, 1, -0.7, 0], [-0.7, 0, 0.7, 0], [0.7, 0, 0.7, -1], [0.7, -1, -0.7, -1]], E: [[-0.6, -1, -0.6, 1], [-0.6, 1, 0.7, 1], [-0.6, 0, 0.4, 0], [-0.6, -1, 0.7, -1]], W: [[-0.9, 1, -0.5, -1], [-0.5, -1, 0, 0.3], [0, 0.3, 0.5, -1], [0.5, -1, 0.9, 1]] };
  for (const [d, u, l] of [[[0, -1], [-1, 0], 'S'], [[0, 1], [1, 0], 'N'], [[1, 0], [0, -1], 'E'], [[-1, 0], [0, 1], 'W']] as [P2, P2, string][]) {
    const q = (r: number, y: number): P3 => [d[0] * r, y, C[1] + d[1] * r]; palo(o, q(0.3, 16.6), q(5.6, 16.6), 0.3); palo(o, q(0.4, 14.4), q(3.4, 16.5), 0.18);
    for (const [a, b, c, e] of LETRAS[l]) { const m = q(6.6, 17), P = (x: number, y: number): P3 => [m[0] + u[0] * x, m[1] + y, m[2] + u[1] * x]; palo(o, P(a, b), P(c, e), 0.28, 0.28, 'pieza'); }
    palo(o, q(5.5, 16.6), q(6.6, 15.9), 0.3); palo(o, [d[0] * 6.6 - u[0] * 1.1, 15.95, C[1] + d[1] * 6.6 - u[1] * 1.1], [d[0] * 6.6 + u[0] * 1.1, 15.95, C[1] + d[1] * 6.6 + u[1] * 1.1], 0.32);
  }
  // ── la flecha y el gallo ──
  { const c: P3 = [0, 21, C[1]], u: P2 = [1, 0];
    palo(o, [-6, 21, C[1]], [5.6, 21, C[1]], 0.4); lamina(o, c, u, [[5.2, -1.1], [5.2, 1.1], [7.8, 0]], 0.4, 'pieza');
    for (const s of [-1, 1]) lamina(o, c, u, [[-6.8, s * 1.4], [-5, s * 1.4], [-3.8, s * 0.1], [-5.6, s * 0.1]], 0.3, 'pieza');
    const g: P3 = [0, 22.6, C[1]], K = 1.35, V = (l: P2[]): P2[] => l.map(([a, b]) => [a * K, b * K]), W = (l: [number, number, number][]): [number, number, number][] => l.map(([a, b, w]) => [a * K, b * K, w * K]);
    lamina(o, g, u, V([[-0.6, -0.1], [1.1, -0.1], [0.7, 0.2], [-0.2, 0.2]]), 1, 'pieza'); // el asiento de las patas
    for (const s of [-0.2, 0.45]) lamina(o, g, u, V([[s, 0], [s + 0.3, 0], [s + 0.4, 1.7], [s, 1.7]]), 0.4, 'pieza');
    // la panza redonda, el cuello grueso y la cabeza bien alta
    lamina(o, g, u, V([[-1.9, 2.9], [-1.3, 1.8], [-0.2, 1.3], [1.1, 1.45], [2.1, 2.4], [2.2, 3.2], [0.8, 3.6], [-1, 3.5]]), 1);
    cinta(o, g, u, W([[1.25, 2.7, 0.95], [1.75, 3.9, 0.62], [1.9, 5.1, 0.45]]), 0.85);
    lamina(o, g, u, V([[1.4, 4.8], [2.45, 4.6], [2.85, 5.25], [2.4, 5.9], [1.6, 5.7]]), 0.95);
    lamina(o, g, u, V([[2.7, 5.45], [3.8, 5.1], [2.65, 4.9]]), 0.5, 'pieza');
    lamina(o, g, u, V([[2.2, 4.75], [2.8, 4.85], [2.95, 3.85], [2.45, 3.75]]), 0.55, 'pieza');
    lamina(o, g, u, V([[1.45, 5.55], [2.75, 5.55], [3, 6.35], [2.6, 6.05], [2.4, 6.75], [2, 6.2], [1.6, 6.65], [1.35, 6]]), 0.45, 'pieza'); // la cresta, de una pieza
    // la cola: un abanico macizo de hoces que caen hacia atrás, sin huecos entre pluma y pluma
    lamina(o, g, u, V([[-1.2, 2.4], [-1.2, 3.5], [-2.6, 5.4], [-4, 5.3], [-4.7, 3.9], [-4.5, 2.6], [-3.6, 2.1], [-2.4, 2]]), 0.4);
    cinta(o, g, u, W([[-1.6, 3.3, 0.7], [-2.4, 5.1, 0.75], [-3.5, 5.7, 0.7], [-4.5, 5.2, 0.45], [-4.9, 4.1, 0.08]]), 0.55);
    cinta(o, g, u, W([[-1.8, 2.9, 0.65], [-3.1, 4.1, 0.7], [-4.2, 4, 0.55], [-4.9, 3, 0.35], [-5, 1.9, 0.06]]), 0.6);
    cinta(o, g, u, W([[-1.6, 2.5, 0.55], [-2.9, 2.7, 0.55], [-3.8, 2.1, 0.35], [-4.1, 1.1, 0.06]]), 0.65);
    lamina(o, g, u, V([[-1.3, 2.5], [-0.4, 1.8], [1, 2], [1.4, 2.9], [0.2, 3.15]]), 1.4, 'pieza'); // el ala
  }

  // ── la rosa de los vientos, taraceada en el piso ──
  for (let i = 0; i < 8; i++) { const a = i * 45 * G, r = i % 2 ? 10.4 : 9.2, p = (u: number, q: number, y: number): P3 => [Math.sin(u) * q, y, C[1] + Math.cos(u) * q]; o.casco([0.99, 1.05].flatMap((y): P3[] => [p(a, r, y), p(a - 0.34, 6.2, y), p(a + 0.34, 6.2, y)]), i % 2 ? 'viga' : 'pieza'); }

  // ── los brazos sudeste y sudoeste: rampa de piedra al tablado de la punta ──
  for (const k of [0, 3]) {
    const t = k ? 4.5 : -4.5, y = k ? 7 : 5; o.rampa(...A(k, 22, t, 1), ...A(k, 31, t, y), 3.6, 0.6, 'pieza'); tablado(k, 31, 37.1, -7.05, 7.05, y);
    for (const q of [-4, 4]) pilar(A(k, 32.4, q), y - 0.7, 0.75); for (const q of [-1, 1]) mensula(k, 36, q, y - 0.7, 2.6);
  }
  // ── la galería que une los brazos del este ──
  tablado(0, 12.5, 31, 3.6, 7.1, 7); for (const s of [15, 21.5, 28]) mensula(0, s, 1, 6.3);
  for (const [k, t] of [[0, 1], [1, -1]] as const) { cuna(o, [[7.4, 8, C[1]], [10.2, 8, C[1]], A(k, 12.6, t * 3.6, 8), A(k, 12.6, t * 6.95, 8)], 0.7, 'pieza'); } pilar([8.8, 1, C[1]], 7.3, 0.85);
  tablado(1, 12.5, 31, -7.1, -3.6, 9); for (const s of [15, 21.5, 28]) mensula(1, s, -1, 8.3);
  tablado(1, 31, 37.1, -7.05, 7.05, 10); for (const q of [-4, 4]) pilar(A(1, 33.5, q), 9.3, 0.75);
  // el pilar suelto y el puente de madera hasta el balcón del mástil
  tablado(1, 22, 26, -2.6, 2.6, 10.5); pilar(A(1, 24, 0), 9.8, 1); o.rampa(...A(1, 22.2, 0, 10.5), ...A(1, 6.8, 0, 11.5), 2.8, 0.45, 'viga');
  for (const q of [-1.2, 1.2]) { palo(o, A(1, 23, q, 8), A(1, 16, q, 10.4), 0.3); for (const s of [10, 14.5, 19]) palo(o, A(1, s, q * 1.1, 10.6), A(1, s, q * 1.1, 12.4 + (22 - s) / 15), 0.2); palo(o, A(1, 19, q * 1.1, 12.5), A(1, 10, q * 1.1, 13.1), 0.18); }
  // ── el brazo noroeste: el paso alto, las velas azules y la punta, que se alcanza con el aire ──
  tablado(2, 12.5, 19.5, -5.5, 0.5, 13); pilar(A(2, 18.4, -2.5), 12.3, 0.85);
  tablado(2, 31, 37.1, -7.05, 7.05, 19); for (const q of [-4.5, 4.5]) pilar(A(2, 33.5, q), 18.3, 0.9); for (const q of [-1, 1]) mensula(2, 36, q, 18.3, 2.6);
  { const [x, , z] = A(2, 27.4, 0); o.viento(x, 1, z, 4, 21, 4, 14); for (let i = 0; i < 4; i++) palo(o, A(2, 26 + i * 0.9, -1.8, 1.02), A(2, 26 + i * 0.9, 1.8, 1.02), 0.3, 0.1); }
  { const u = EJE[2]; for (const [s, y] of [[17, 14], [26, 16]]) { { const [x, , z] = A(2, s, 6.7); o.girada(x, y + 2.4, z, 0.5, 4.4, 7.2, Math.atan2(u[0], u[1]), 0, 'correr'); } for (const q of [-3.8, 3.8]) palo(o, A(2, s + q, 6.7, y - 0.6), A(2, s + q, 6.7, y + 5.6), 0.3); for (const q of [-3.8, 3.8]) palo(o, A(2, s + q, 6.7, y + 2.4), A(2, s + q, 7.1, y + 2.4), 0.3); } }

  // ── el balcón de la salida, sobre la garganta del norte ──
  cuna(o, [[-5.05, 14, 51], [5.05, 14, 51], [-5.05, 14, 67.1], [5.05, 14, 67.1]], 0.8, 'pieza');
  for (const s of [-1, 1]) { for (const z of [53, 59, 65]) o.casco([z - 0.4, z + 0.4].flatMap((q): P3[] => [[s * 5.05, 13.2, q], [s * 2, 13.2, q], [s * 5.05, 9.6, q]]), 'pieza'); o.prisma(s * 4.2, 14, 51.8, 1, 1, 0.8, 0.8, 1.4); }

  // ── las cuatro veletas chicas, una en cada punta ──
  const poste = (k: number, y: number): { c: P3; u: P2 } => { const [x, , z] = A(k, 35.6, 0); tronco(o, x, y, z, 0.9, 0.6, 0.9, 8); tronco(o, x, y + 0.9, z, 0.24, 0.18, 4.4, 6, 'viga'); const u: P2 = [-EJE[k][1], EJE[k][0]]; palo(o, [x - u[0] * 2.6, y + 3.6, z - u[1] * 2.6], [x + u[0] * 2.6, y + 3.6, z + u[1] * 2.6], 0.16); for (const s of [-1, 1]) tronco(o, x + u[0] * 2.6 * s, y + 3.35, z + u[1] * 2.6 * s, 0.05, 0.28, 0.5, 4); return { c: [x, y + 5.3, z], u }; };
  { const { c, u } = poste(0, 5); // un pez
    lamina(o, c, u, [[-1.4, 0.6], [0, -0.15], [1.4, 0], [2.3, 0.75], [1.3, 1.6], [0, 1.75]], 0.3, 'pieza'); lamina(o, c, u, [[-1.3, 0.6], [-2.6, -0.3], [-2.1, 0.7]]); lamina(o, c, u, [[-1.3, 0.65], [-2.6, 1.7], [-2.1, 0.6]]); lamina(o, c, u, [[-0.4, 1.6], [0.8, 1.6], [-0.7, 2.5]]); lamina(o, c, u, [[-0.2, 0], [0.7, 0], [-0.4, -0.7]]); }
  { const { c, u } = poste(1, 10); // un barco
    lamina(o, c, u, [[-1.6, 0], [1.4, 0], [2.4, 0.9], [-2.2, 0.9]], 0.4, 'pieza'); palo(o, [c[0], c[1] + 0.8, c[2]], [c[0], c[1] + 4, c[2]], 0.18); lamina(o, c, u, [[0.2, 1.2], [2, 1.5], [0.2, 3.6]], 0.2); lamina(o, c, u, [[-0.2, 1.2], [-1.8, 1.4], [-0.2, 3]], 0.2); lamina(o, c, u, [[0.1, 4], [1.1, 3.8], [0.1, 3.55]], 0.18, 'pieza'); }
  { const { c, u } = poste(2, 19); // la luna y su estrella
    cinta(o, c, u, [[0.9, 0.1, 0.05], [-0.3, 0.2, 0.3], [-1.1, 1.2, 0.5], [-0.8, 2.4, 0.3], [0.4, 3, 0.05]], 0.3, 'pieza'); lamina(o, c, u, [[0.5, 1.2], [1.9, 1.2], [1.2, 2.5]], 0.2); lamina(o, c, u, [[0.5, 2.05], [1.9, 2.05], [1.2, 0.75]], 0.2); palo(o, [c[0] - u[0] * 0.6, c[1] + 1.6, c[2] - u[1] * 0.6], [c[0] + u[0] * 1, c[1] + 1.6, c[2] + u[1] * 1], 0.12); }
  { const { c, u } = poste(3, 7); // un banderín de dos colas
    lamina(o, c, u, [[0, -0.2], [0, 1.8], [1.6, 1.6], [1.6, 0]], 0.25, 'pieza'); lamina(o, c, u, [[1.6, 0.85], [1.6, 1.6], [3.4, 1.9]], 0.25, 'pieza'); lamina(o, c, u, [[1.6, 0], [1.6, 0.75], [3.4, -0.3]], 0.25, 'pieza'); lamina(o, c, u, [[-2.2, 0.8], [0, 0.55], [0, 1.05]], 0.3); }

  // ── la flecha vieja que espera arreglo, sobre sus caballetes (brazo noreste) ──
  { const u = EJE[1], c = A(1, 24.5, 4.2, 2.9); for (const s of [19.5, 29.5]) { for (const q of [-0.9, 0.9]) palo(o, A(1, s, 4.2 + q * 1.5, 1), A(1, s, 4.2 + q * 0.3, 2.7), 0.4); palo(o, A(1, s, 3.3, 2.7), A(1, s, 5.1, 2.7), 0.45); }
    palo(o, A(1, 18, 4.2, 3.15), A(1, 30.5, 4.2, 3.15), 0.5); lamina(o, c, u, [[5.6, -0.8], [5.6, 1.3], [8.2, 0.25]], 0.5, 'pieza'); for (const s of [-1, 1]) lamina(o, c, u, [[-7.4, 0.25 + s * 1.3], [-5.8, 0.25 + s * 1.3], [-4.6, 0.25 + s * 0.2], [-6.4, 0.25 + s * 0.2]], 0.35, 'pieza'); }
  // ── las columnas partidas del brazo noroeste: de una en otra se sube al paso alto ──
  for (const [s, t, y] of [[11, 4.6, 3.4], [17.5, 4.4, 6], [23.5, 4.2, 8.6]] as const) { const [x, , z] = A(2, s, t); tronco(o, x, 1, z, 1.7, 1.45, 0.7, 8); tronco(o, x, 1.7, z, 1.3, 1.2, y - 2.3, 8); tronco(o, x, y - 0.6, z, 1.75, 1.75, 0.6, 8, 'piso'); }
  // ── la mesa de piedra del brazo sudeste, donde se prueban las veletas ──
  { const [x, , z] = A(0, 27, 2.6); tronco(o, x, 1, z, 0.9, 0.6, 1.1, 8); tronco(o, x, 2.1, z, 2, 2, 0.35, 8); tronco(o, x, 2.45, z, 0.15, 0.12, 1.5, 6, 'viga'); palo(o, [x - 1.3, 3.5, z], [x + 1.3, 3.5, z], 0.18); lamina(o, [x, 3.5, z], [1, 0], [[1.1, -0.45], [1.1, 0.45], [1.9, 0]], 0.18, 'pieza'); lamina(o, [x, 3.5, z], [1, 0], [[-1.8, -0.5], [-1.8, 0.5], [-0.9, 0]], 0.18, 'pieza'); }
  // ── el brazo sudoeste, el taller: la fragua, el yunque y las flechas a medio montar ──
  { const [x, , z] = A(3, 19, -4.6); tronco(o, x, 1, z, 1.7, 1.5, 1.3, 8); o.adorno('brasa', x, 2.36, z, 1.8, 0.15, 1.8); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) palo(o, [x + a * 1.2, 2.2, z + b * 1.2], [x + a * 1.2, 4.6, z + b * 1.2], 0.2); o.prisma(x, 4.6, z, 3.2, 3.2, 1, 1, 1.8, 'viga').prisma(x, 6.4, z, 0.8, 0.8, 0.8, 0.8, 1.4, 'viga'); }
  { const [x, , z] = A(3, 25.5, -3.4); o.prisma(x, 1, z, 1.3, 1, 0.9, 0.7, 0.8, 'viga').prisma(x, 1.8, z, 1, 0.7, 2.2, 0.85, 0.45, 'viga'); }
  { const y = 3.1; for (const s of [17, 26]) palo(o, A(3, s, -6.5, 1), A(3, s, -6.5, y + 2), 0.35); for (const h of [y, y + 2]) palo(o, A(3, 17, -6.5, h), A(3, 26, -6.5, h), 0.2);
    for (const [s, h] of [[19, y], [23.6, y], [21.4, y + 2]]) { const c = A(3, s, -6.35, h), u = EJE[3]; palo(o, A(3, s - 1.5, -6.35, h), A(3, s + 1.3, -6.35, h), 0.16, 0.16, 'pieza'); lamina(o, c, u, [[1.2, -0.45], [1.2, 0.45], [2.1, 0]], 0.2, 'pieza'); lamina(o, c, u, [[-1.9, 0.55], [-1.2, 0.55], [-0.8, 0], [-1.2, -0.55], [-1.9, -0.55], [-1.5, 0]].slice(0, 5) as P2[], 0.15, 'pieza'); } }
  // ── la garganta de la entrada: dos hitos con su flechita ──
  for (const s of [-1, 1]) { o.prisma(s * 3.9, 1, 8, 1.6, 1.6, 1.1, 1.1, 2.6).prisma(s * 3.9, 3.6, 8, 1.4, 1.4, 1.4, 1.4, 0.3, 'viga'); tronco(o, s * 3.9, 3.9, 8, 0.12, 0.1, 1.3, 6, 'viga'); palo(o, [s * 3.9, 5, 7], [s * 3.9, 5, 9], 0.14); lamina(o, [s * 3.9, 5, 8], [0, 1], [[0.8, -0.4], [0.8, 0.4], [1.5, 0]], 0.15, 'pieza'); lamina(o, [s * 3.9, 5, 8], [0, 1], [[-1.4, -0.45], [-1.4, 0.45], [-0.7, 0]], 0.15, 'pieza'); }

  // ── el viento que gira: en la boca de cada brazo, a ras del piso, empuja al siguiente ──
  for (let k = 0; k < 4; k++) { const [x, , z] = A(k, 13.4, 0), [a, b] = EJE[k]; o.viento(x, 1, z, 5.6, 5.4, 5.6, 9, v3(-b, 0, a)); }

  o.riel('cadena', [A(0, 34, 5, 6.2), A(0, 27, 0, 9), A(0, 18, -1, 10.6), A(0, 9, 0, 12.6)]);
  o.riel('cadena', [A(2, 32, -4, 20), A(2, 26, -4.5, 18), A(2, 19, -1.5, 16.8), [-6.6, 16.2, 48.4], [-2, 15.4, 53]]);
  o.puesto('suelo', [0, 1, 13], A(0, 25, -0.8), A(1, 18, 2), A(2, 20, 2), A(3, 30, -2), [0, 1, 46], [0, 14, 62])
    .puesto('percha', A(0, 34, -4, 5), A(1, 34.5, 4, 10), A(3, 34, 3, 7), A(2, 34, 4, 19))
    .puesto('aire', A(0, 18, 0, 12), A(2, 24, 0, 22), [0, 27, 44]).ancla([-12, 27, 24], [12, 27, 44], [0, 30, 34])
    .disco('tiempo', A(2, 33, -3, 20.2), A(0, 20, 5.3, 8.2)).disco('vida', A(3, 34, -3, 8.2)).cierra();
  return o.ruta([0, 1, 2], [0, 1, 14], A(0, 14, 2), A(0, 21, -4.5), A(0, 31, -4.5, 5), A(0, 32, 2, 5), A(0, 29, 5, 7), A(0, 14, 5.3, 7), [9.2, 8, 34], A(1, 14, -5.3, 9), A(1, 29, -5.3, 9), A(1, 32.5, -2, 10), A(1, 24, 0, 10.5), A(1, 7, 0, 11.5), [0, 11.5, 39.5], A(2, 5, -2.5, 11.5), A(2, 14, -2.5, 13), A(2, 16.5, -4, 13), [-3.5, 14, 53], [0, 14, 66]);
}

// ── HIGH STRUNG ── el tendedero: la colada del castillo, secándose de torrecilla en torrecilla sobre el vacío.
/** Torrecilla suelta: fuste que sube del fondo, ménsulas en corona, terraza y almenas en las caras `almenas` (0 mira a +Z, 2 a +X). */
function torrecilla(o: Obra, x: number, y: number, z: number, r: number, almenas: number[]): void {
  tronco(o, x, -17, z, r * 0.7, r * 0.55, 17 + y - 3.4, 8, 'muro'); tronco(o, x, y - 3.4, z, r * 0.55, r * 0.98, 2.6, 8, 'muro');
  tronco(o, x, y - 0.8, z, r, r, 0.8, 8, 'piso'); tronco(o, x, y - 4, z, r * 0.62, r * 0.62, 0.6, 8, 'pieza');
  const ap = r * Math.cos(22.5 * G), medio = r * Math.sin(22.5 * G);
  for (const i of almenas) { const a = i * 45 * G, s = Math.sin(a), c = Math.cos(a); for (const t of [-medio * 0.55, medio * 0.55]) { const px = x + s * (ap - 0.4) + c * t, pz = z + c * (ap - 0.4) - s * t; o.girada(px, y + 0.55, pz, medio * 0.66, 1.1, 0.6, a, 0, 'muro').girada(px, y + 1.2, pz, medio * 0.66 + 0.2, 0.2, 0.8, a, 0, 'pieza'); } }
}
/** Tablado de madera sobre un pilar alto de piedra que nace del fondo, con sus cuatro tornapuntas. */
function andamio(o: Obra, x: number, y: number, z: number, w: number, l: number): void {
  o.caja(x, y - 0.5, z, w, 0.5, l, 'viga');
  tronco(o, x, -17, z, 1.3, 0.8, 17 + y - 1.1, 8, 'muro'); o.caja(x, y - 1.1, z, 1.9, 0.6, 1.9, 'pieza');
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) palo(o, [x + i * 0.45, y - 3.8, z + j * 0.45], [x + i * (w / 2 - 0.35), y - 0.45, z + j * (l / 2 - 0.35)], 0.35);
}
/** Techo en punta sobre cuatro postes, con su aguja. */
function cubierta(o: Obra, x: number, y: number, z: number, d: number, alto: number): void {
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) palo(o, [x + i * d, y, z + j * d], [x + i * d, y + alto, z + j * d], 0.4);
  tronco(o, x, y + alto - 0.25, z, d * 1.75, d * 1.75, 0.3, 8, 'pieza'); tronco(o, x, y + alto, z, d * 1.7, 0.15, d * 1.15, 8, 'viga'); tronco(o, x, y + alto + d * 1.1, z, 0.12, 0.05, 1.4, 4, 'pieza');
}
/** Un pie con su polea debajo de la cuerda: por `p` pasa el riel; `u` es hacia dónde corre y `lado` hacia dónde se aparta el poste. */
function polea(o: Obra, p: P3, base: number, u: P2, lado = 1): void {
  const l = Math.hypot(u[0], u[1]), a = u[0] / l, b = u[1] / l, n: P2 = [-b * lado, a * lado], x = p[0] + n[0] * 1.15, z = p[2] + n[1] * 1.15, c: P3 = [p[0], p[1] - 0.62, p[2]];
  palo(o, [x, base, z], [x, p[1] + 0.5, z], 0.4); palo(o, [x, p[1] - 0.62, z], c, 0.18, 0.18);
  const v = (k: number, r: number): P3 => { const g = k * 45 * G; return [c[0] + a * Math.sin(g) * r, c[1] + Math.cos(g) * r, c[2] + b * Math.sin(g) * r]; };
  for (let k = 0; k < 6; k++) palo(o, v(k * 4 / 3, 0.45), v((k + 1) * 4 / 3, 0.45), 0.18, 0.22, 'pieza');
}
/** Una broche de la ropa, de madera, mordiendo la cuerda en `p`. */
function broche(o: Obra, p: P3, u: P2, k = 1): void {
  for (const s of [-1, 1]) lamina(o, [p[0], p[1], p[2]], u, [[s * 0.06 * k, 0.75 * k], [s * 0.42 * k, 0.7 * k], [s * 0.24 * k, -0.9 * k], [s * 0.04 * k, -0.85 * k]], 0.5 * k, 'viga');
  lamina(o, p, u, [[-0.3 * k, -0.12 * k], [0.3 * k, -0.12 * k], [0.3 * k, 0.12 * k], [-0.3 * k, 0.12 * k]], 0.62 * k, 'pieza');
}
/** Un paño estirado, centrado en `c`: `u` es hacia dónde corre la cuerda y `gira` lo ladea dentro de su plano. */
function tela(o: Obra, c: P3, u: P2, ancho: number, alto: number, gira = 0, e = 0.3, mat: Mat | 'correr' = 'correr'): void {
  const k = Math.cos(gira), r = Math.sin(gira), x = v3(u[0] * k, r, u[1] * k), y = v3(-u[0] * r, k, -u[1] * r);
  o.d.solidos.push({ c: v3(...c), ejes: [x, y, v3(x.y * y.z - x.z * y.y, x.z * y.x - x.x * y.z, x.x * y.y - x.y * y.x)], h: v3(ancho / 2, alto / 2, e / 2), mat: mat as Mat });
}
/** Ropa tendida de `a` a `b`: la cuerda y lo que cuelga de ella (0 sábana, 1 camisa, 2 calzones largos). */
function tendal(o: Obra, a: P3, b: P3, ropa: [number, number, number][]): void {
  palo(o, a, b, 0.14, 0.14, 'viga');
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]), u: P2 = [(b[0] - a[0]) / l, (b[2] - a[2]) / l];
  for (const [f, tipo, k] of ropa) {
    const c: P3 = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - 0.05, a[2] + (b[2] - a[2]) * f];
    const en = (x: number, v: number): P3 => [c[0] + u[0] * x, c[1] + v, c[2] + u[1] * x];
    if (tipo === 0) tela(o, en(0, -1.55 * k), u, 3.2 * k, 2.8 * k, 0, 0.16);
    else if (tipo === 1) { tela(o, en(0, -1.3 * k), u, 1.5 * k, 2.3 * k, 0, 0.22); for (const s of [-1, 1]) tela(o, en(s * 1.2 * k, -0.85 * k), u, 0.6 * k, 1.6 * k, s * 0.65, 0.16); }
    else { tela(o, en(0, -0.5 * k), u, 1.7 * k, 0.8 * k, 0, 0.2, 'viga'); for (const s of [-1, 1]) tela(o, en(s * 0.52 * k, -1.8 * k), u, 0.65 * k, 2 * k, s * 0.08, 0.16, 'viga'); }
    for (const s of [-1, 1]) lamina(o, [c[0] + u[0] * s * 0.6 * k, c[1], c[2] + u[1] * s * 0.6 * k], u, [[-0.09, 0.3], [0.09, 0.3], [0.05, -0.3], [-0.05, -0.3]], 0.34, 'viga');
  }
}

function tendedero(): Obra {
  const o = new Obra('tendedero', 'puente', true);
  o.volumen(-28, -17, 0, 28, 31, 76).salida(0, 10, 76).vacio(0, -12, 38, 56, 76);

  // ── las torrecillas, en línea quebrada ──
  torrecilla(o, 0, 0, 5.8, 6.28, [2, 6, 3]); torrecilla(o, -12, 3, 27, 5.8, [5, 6, 7]); torrecilla(o, 9, 6, 39, 6.8, [1, 3]); torrecilla(o, -10, 8, 55, 5.8, [5, 6, 7]); torrecilla(o, 0, 10, 70, 6.5, [2, 6]);
  o.losa(0, 0, 1.6, 8, 3.2, 0.8, 'piso').losa(0, 10, 74, 8, 4, 0.8, 'piso');
  // los tablados de en medio
  andamio(o, -6, 1.5, 16.8, 5, 4.6); andamio(o, -3.2, 4.5, 35, 5, 4.4); andamio(o, 1, 7, 47.4, 4.6, 4.6); andamio(o, -5.4, 9, 64.2, 4.4, 4);

  // ── los dos mástiles, la cuerda gorda y el camisón del gigante ──
  const M1: P3 = [-15, 23, 26], M2: P3 = [12.6, 23, 41];
  for (const [m, y] of [[M1, 3], [M2, 6]] as const) { tronco(o, m[0], y, m[2], 0.9, 0.8, 0.8, 8); tronco(o, m[0], y + 0.8, m[2], 0.5, 0.32, m[1] - y + 0.6, 8, 'viga'); tronco(o, m[0], m[1] + 1.4, m[2], 0.6, 0.05, 1.2, 4, 'pieza'); for (const s of [-1, 1]) palo(o, [m[0], y + 0.9, m[2] + s * 2.2], [m[0], y + 6, m[2]], 0.25); }
  { const d = [M2[0] - M1[0], M2[2] - M1[2]], l = Math.hypot(d[0], d[1]), u: P2 = [d[0] / l, d[1] / l], c: P3 = [(M1[0] + M2[0]) / 2, 22.55, (M1[2] + M2[2]) / 2];
    palo(o, M1, [c[0], 22.55, c[2]], 0.3); palo(o, [c[0], 22.55, c[2]], M2, 0.3);
    const en = (a: number, v: number): P3 => [c[0] + u[0] * a, c[1] + v, c[2] + u[1] * a];
    // el cuerpo, las dos mangas abiertas con sus puños y las broches que lo sostienen
    tela(o, en(0, -5.5), u, 6.6, 9.6, 0, 0.5);
    for (const s of [-1, 1]) {
      const g = s * 0.5, dir = (d: number): P3 => en(s * (3.5 + Math.sin(0.5) * d), -1.9 - Math.cos(0.5) * d);
      tela(o, dir(2.6), u, 2.1, 6.2, g, 0.4); tela(o, dir(6.1), u, 2.5, 0.9, g, 0.6, 'pieza');
      broche(o, en(s * 2.5, 0), u, 1.15);
    }
    // el escote en pico, el cuello, la tapeta con sus botones y un remiendo
    lamina(o, c, u, [[-1.3, -0.65], [1.3, -0.65], [0, -2.5]], 0.66, 'viga');
    for (const s of [-1, 1]) lamina(o, c, u, [[s * 1.25, -0.6], [s * 2.3, -0.75], [s * 1.5, -2.5], [0, -2.55]], 0.82, 'pieza');
    lamina(o, c, u, [[-0.35, -2.4], [0.35, -2.4], [0.35, -6.4], [-0.35, -6.4]], 0.66, 'pieza'); for (const v of [-3.2, -4.4, -5.6]) lamina(o, c, u, [[-0.2, v], [0, v + 0.2], [0.2, v], [0, v - 0.2]], 0.84, 'viga');
    tela(o, en(1.9, -8.1), u, 1.7, 1.5, 0.15, 0.68, 'viga');
  }

  // ── la gran rueda de izar: armazón, ocho rayos, manubrio y la soga que sube al mástil ──
  { const cx = 12.6, cy = 9.9, cz = 36, R = 3.1, v = (k: number, r: number, dx = 0): P3 => [cx + dx, cy + Math.cos(k * 30 * G) * r, cz + Math.sin(k * 30 * G) * r];
    for (let k = 0; k < 12; k++) { palo(o, v(k, R), v(k + 1, R), 0.6, 0.45, 'viga'); palo(o, v(k + 0.5, R * 0.98), v(k + 0.5, R + 0.75), 0.4, 0.4, 'pieza'); }
    for (let k = 0; k < 4; k++) palo(o, v(k * 1.5, R), v(k * 1.5 + 6, R), 0.3, 0.3); palo(o, v(0, 0, -1.3), v(0, 0, 1.3), 0.7, 0.7, 'pieza');
    for (const s of [-1, 1]) { for (const t of [-1, 1]) palo(o, [cx + s * 1.1, 6, cz + t * 2.4], [cx + s * 1.1, cy + 0.3, cz], 0.45); palo(o, [cx + s * 1.1, 7.6, cz - 1.6], [cx + s * 1.1, 7.6, cz + 1.6], 0.3); }
    palo(o, v(0, 0, -1.25), [cx - 1.25, cy - 1.1, cz], 0.22); palo(o, [cx - 1.25, cy - 1.1, cz], [cx - 2.1, cy - 1.1, cz], 0.2, 0.2, 'pieza');
    palo(o, v(0, R), [M2[0], 22.8, M2[2]], 0.14);
    tronco(o, cx - 3.2, 6, cz - 1.6, 0.8, 0.95, 1.1, 8, 'viga'); }

  // ── el nido del mástil, al que sube el aire ──
  for (const s of [-1, 1]) palo(o, [M2[0], 11.2, M2[2]], [M2[0] + s * 1.9, 13.3, M2[2]], 0.3);
  palo(o, [M2[0], 11.2, M2[2]], [M2[0], 13.3, M2[2] + 1.9], 0.3); palo(o, [M2[0], 11.2, M2[2]], [M2[0] - 1.9, 13.3, M2[2] - 1.2], 0.3);
  tronco(o, M2[0], 13.2, M2[2], 2.9, 2.9, 0.4, 8, 'piso'); o.viento(7.6, 6, 43.2, 2.8, 16, 2.8, 13); for (const d of [-0.9, 0, 0.9]) o.caja(7.6 + d, 5.98, 43.2, 0.35, 0.06, 2.8, 'viga');

  // ── el lavadero en la segunda torre: tina, tabla de fregar, leñera y techo ──
  { const x = -14, z = 29.4; tronco(o, x, 3, z, 1.5, 1.8, 1.3, 10, 'viga'); for (const y of [3.3, 3.95]) tronco(o, x, y, z, 1.62 + (y - 3) * 0.23, 1.64 + (y - 3) * 0.23, 0.14, 10, 'pieza'); tronco(o, x, 4.3, z, 1.55, 1.55, 0.06, 10, 'viga'); palo(o, [x + 0.3, 3.2, z - 2.5], [x + 0.2, 4.7, z - 1.3], 1, 0.16, 'pieza');
    cubierta(o, -13.2, 3, 29, 2.6, 6.4); }
  // ── el secadero de la cuarta: un segundo piso bajo techo, con sus cestos de escalón ──
  { const x = -12, z = 56; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) palo(o, [x + i * 2.2, 8, z + j * 2.2], [x + i * 2.2, 13.5, z + j * 2.2], 0.5);
    o.losa(x, 13.5, z, 5.6, 5.6, 0.5, 'viga'); cubierta(o, x, 13.5, z, 2.2, 5.2); }
  const cesto = (x: number, y: number, z: number, h: number, r: number): void => { tronco(o, x, y, z, r * 0.8, r, h - 0.16, 9, 'viga'); tronco(o, x, y + h - 0.16, z, r * 1.08, r * 1.08, 0.16, 9, 'pieza'); tronco(o, x, y + h * 0.45, z, r * 0.92, r * 0.94, 0.14, 9, 'pieza'); };
  cesto(-8.2, 8, 58.2, 2.8, 1.25); cesto(-13.6, 3, 23.4, 1.5, 0.9); cesto(3.2, 10, 72, 1.3, 0.85); cesto(-3.6, 0, 4, 1.2, 0.8);

  // ── los portales de la entrada y la salida: dos pilones y el dintel con su cuerda ──
  for (const [y, z] of [[0, 1], [10, 75]] as const) { for (const s of [-1, 1]) o.prisma(s * 3.6, y, z, 1.2, 1.4, 0.9, 1.1, 6, 'muro').prisma(s * 3.6, y + 6, z, 1.3, 1.5, 0.1, 0.1, 1.6, 'viga'); palo(o, [-3.2, y + 6, z], [3.2, y + 6, z], 0.14); }

  // ── la sábana azul tendida entre dos pies: se corre por ella de la tercera torre a la cuarta ──
  { const a: P3 = [2.4, 9, 52], b: P3 = [-3.4, 9.8, 63], l = Math.hypot(b[0] - a[0], b[2] - a[2]), u: P2 = [(b[0] - a[0]) / l, (b[2] - a[2]) / l];
    for (const p of [a, b]) { palo(o, [p[0] + 0.3, -17, p[2]], [p[0], p[1] + 5.6, p[2]], 0.6, 0.6, 'muro'); }
    palo(o, [a[0], a[1] + 5.3, a[2]], [b[0], b[1] + 5.1, b[2]], 0.18);
    o.girada((a[0] + b[0]) / 2, 11.7, (a[2] + b[2]) / 2, 0.3, 5, l - 1.2, Math.atan2(u[0], u[1]), 0, 'correr');
    for (const f of [0.14, 0.5, 0.86]) broche(o, [a[0] + (b[0] - a[0]) * f, a[1] + 5.3 - 0.2 * f, a[2] + (b[2] - a[2]) * f], u, 0.8); }

  // ── sábanas tensas sobre su pie: las que atajan al que cae ──
  for (const [x, y, z] of [[5.6, -3, 24], [-13.5, 0, 43]] as const) { o.tambor(x, y, z, 2.6, 20); tronco(o, x, -17, z, 0.9, 0.5, 17 + y - 4, 6, 'muro'); for (let k = 0; k < 4; k++) { const a = k * 90 * G; palo(o, [x, y - 4.4, z], [x + Math.sin(a) * 1.8, y - 1.1, z + Math.cos(a) * 1.8], 0.3); } }

  // ── el resto de la colada: tendales de torre a torre, por los costados ──
  for (const [x, y, z] of [[13, 6, 4], [-23, 9, 40], [21, 12, 55], [-22, 14, 69], [18, 11, 21]] as const) { palo(o, [x, -17, z], [x, y + 0.6, z], 0.7, 0.7, 'muro'); tronco(o, x, y + 0.6, z, 0.5, 0.05, 0.9, 4, 'pieza'); }
  tendal(o, [13, 6, 4], [18, 11, 21], [[0.3, 0, 1], [0.66, 2, 1.1]]);
  tendal(o, [18, 11, 21], [21, 12, 55], [[0.16, 1, 1.5], [0.34, 0, 1.3], [0.55, 2, 1.4], [0.8, 0, 1.1]]);
  tendal(o, [-23, 9, 40], [-22, 14, 69], [[0.2, 0, 1.3], [0.46, 1, 1.4], [0.72, 0, 1]]);
  tendal(o, [-12, -5, 27], [-3.4, -4, 35], [[0.3, 2, 0.9], [0.66, 1, 1]]);
  tendal(o, [1, -2, 47.4], [9, -1, 39], [[0.45, 0, 1]]);

  // ── las cuerdas por las que se corre ──
  const riel = (ps: P3[]): void => { o.riel('cadena', ps); for (const [i, j] of [[0, 1], [ps.length - 1, ps.length - 2]]) { const p = ps[i], q = ps[j]; polea(o, p, p[1] - 1.3, [q[0] - p[0], q[2] - p[2]], i ? -1 : 1); } };
  riel([[3.6, 1.4, 8.6], [8.6, 3, 18], [10, 5.4, 27], [8.6, 7.4, 33.6]]);
  riel([[10.8, 14.8, 42.8], [2, 15.2, 49], [-5, 15, 52.6], [-10, 14.8, 55.4]]);
  riel([[-11.4, 14.8, 57.8], [-7.4, 14, 64], [-3.4, 11.3, 68.6]]);

  o.ancla([M1[0], 24, M1[2]], [M2[0], 24, M2[2]], [0, 20, 56]);
  o.puesto('suelo', [2, 0, 8], [-10, 3, 25], [6, 6, 36], [-7, 8, 54], [-2, 10, 68], [4.4, 10, 68.4]).puesto('percha', [-12, 13.5, 55], [10.4, 13.6, 41], [-14, 3, 29.4 - 4.6])
    .puesto('aire', [4, 10, 22], [-8, 14, 43], [6, 17, 58]).disco('tiempo', [2, 16.6, 49], [5.6, 4, 24]).disco('vida', [-12, 14.7, 57]);
  return o.ruta([0, 0, 2], [-2.6, 0, 9.6], [-6, 1.5, 16.8], [-9.4, 3, 24], [-8.4, 3, 30.4], [-3.2, 4.5, 35], [4, 6, 37.6], [4.6, 6, 41.6], [1, 7, 47.4], [-7, 8, 53], [-7.4, 8, 56], [-5.4, 9, 64.2], [-2, 10, 68], [0, 10, 74]);
}

export const SALAS: Ficha[] = [{ id: 'molino', regiones: ['viento'], hacer: molino }, { id: 'velero', regiones: ['viento'], hacer: velero }, { id: 'palomar', regiones: ['viento'], hacer: palomar }, { id: 'tendedero', regiones: ['viento'], hacer: tendedero }, { id: 'veletas', regiones: ['viento'], hacer: veletas }];
export const NOMBRES: Record<string, string> = { molino: 'MILL ABOUT', velero: 'SAIL AWAY', palomar: 'PIGEONHOLE', tendedero: 'HIGH STRUNG', veletas: 'CROSSWIND' };
