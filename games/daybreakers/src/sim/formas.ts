// Salas sobre plantas dibujadas a mano: trébol, estrella, caracol y quebrada. `recinto` levanta los muros siguiendo cualquier polígono; pisos y techos se arman con cuñas.
import { Obra, PUERTA } from './obra.ts';
import { azul, borde, cornisa, rebote, rodeo, tiro, via } from './fuera.ts';
import { v3 } from './vec.ts';

type P2 = [number, number]; type P3 = [number, number, number];
const G = Math.PI / 180;
/** Punto a `u` grados y `r` metros de un centro: 0 sur (la entrada), 90 oeste, 180 norte, 270 este. */
export const polar = (c: P2) => (u: number, r: number, y = 0): P3 => [c[0] - Math.sin(u * G) * r, y, c[1] - Math.cos(u * G) * r];
export const plano = (p: P3): P2 => [p[0], p[2]];
/** Prisma recto con la planta dada, entre dos alturas de cara superior por punto. */
export const cuna = (o: Obra, ps: P3[], g: number, mat: 'piso' | 'pieza' | 'muro' = 'piso'): void => { o.casco(ps.flatMap(([x, y, z]): P3[] => [[x, y, z], [x, y - g, z]]), mat); };

/** Muros sobre un polígono, con huecos centrados en sus lados: [lado, desde, hasta, ancho]. Suma el volumen y una tapa de aire. */
export function recinto(o: Obra, ps: P2[], y0: number, y1: number, huecos: [number, number, number, number?][], tapa = true): void {
  const xs = ps.map((p) => p[0]), zs = ps.map((p) => p[1]), a: P2 = [Math.min(...xs), Math.min(...zs)], b: P2 = [Math.max(...xs), Math.max(...zs)], area = ps.reduce((s, p, i) => { const q = ps[(i + 1) % ps.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sg = area > 0 ? 1 : -1;
  // la puerta tiene que quedar en el plano del volumen: los muros van hacia adentro del trazo
  o.volumen(a[0], y0, a[1], b[0], y1, b[1]); o.d.planta = ps.map(([x, z]) => v3(x, 0, z));
  ps.forEach((p, i) => {
    const q = ps[(i + 1) % ps.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), n = v3((-dz / l) * sg, 0, (dx / l) * sg), s = v3(n.z, 0, -n.x), m = v3((p[0] + q[0]) / 2 + n.x * 0.5, 0, (p[1] + q[1]) / 2 + n.z * 0.5);
    const pano = (c: number, w: number, v0: number, v1: number): void => { if (w > 0.05 && v1 - v0 > 0.05) o.d.solidos.push({ c: v3(m.x + s.x * c, (v0 + v1) / 2, m.z + s.z * c), ejes: [s, v3(0, 1, 0), n], h: v3(w / 2, (v1 - v0) / 2, 0.5), mat: 'muro' }); };
    const h = huecos.filter((k) => k[0] === i).sort((x, y) => x[1] - y[1]), L = l + 0.5; if (!h.length) { pano(0, L, y0, y1); return; }
    const w = Math.min(l - 0.6, Math.max(...h.map((k) => k[3] ?? PUERTA.w))), r = (L - w) / 2; for (const k of [-1, 1]) pano(k * (w / 2 + r / 2), r, y0, y1); let y = y0; for (const [, v0, v1] of h) { pano(0, w, y, v0); y = v1; } pano(0, w, y, y1);
  });
  if (tapa) o.caja((a[0] + b[0]) / 2, y1 - 0.3, (a[1] + b[1]) / 2, b[0] - a[0], 0.3, b[1] - a[1], 'invisible');
}
/** Piso o techo de una planta que se ve entera desde `c`; con `k0` queda abierto el centro. */
export const losa = (o: Obra, ps: P2[], c: P2, y: number, g: number, k0 = 0): void => { ps.forEach((p, i) => { const q = ps[(i + 1) % ps.length], en = (k: number, r: P2): P3 => [c[0] + (r[0] - c[0]) * k, y, c[1] + (r[1] - c[1]) * k]; cuna(o, k0 ? [en(k0, p), en(k0, q), en(0.985, q), en(0.985, p)] : [en(0, p), en(0.985, q), en(0.985, p)], g); }); };

/** Un trébol de cuatro hojas. Se pelea en el medio y se sale subiendo de hoja en hoja: oeste, norte, este. */
export function trebol(): Obra {
  const o = new Obra('trebol', 'sala'), C: P2 = [0, 32], P = polar(C), ps: P2[] = [];
  for (const A of [0, 90, 180, 270]) for (const [d, r] of [[-37, 23], [-27, 30], [-13, 32 / Math.cos(13 * G)], [13, 32 / Math.cos(13 * G)], [27, 30], [37, 23], [45, 17.5]]) ps.push(plano(P(A + d, r)));
  // cada hoja son siete lados; el tercero mira de frente
  recinto(o, ps, 0, 34, [[2, 1, 6.5], [2, 14, 22, 9], [9, 5.8, 14.5, 9], [16, 10.8, 19.5, 10], [22, 15.8, 22, 5], [23, 15, 20.5]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(32, 15, 32, 1);
  losa(o, ps, C, 1, 1); losa(o, ps, C, 34, 1, 0.52);
  const hoja = (A: number, y: number): void => { o.casco([-13, 13].flatMap((d) => [P(A + d, 31.6, y), P(A + d, 31.6, 1)]).concat([-26, 26].flatMap((d) => [P(A + d, 29, y), P(A + d, 29, 1)]), [-30, 30].flatMap((d) => [P(A + d, 21, y), P(A + d, 21, 1)])), 'piso'); };
  hoja(90, 5); hoja(180, 10); hoja(270, 15);
  o.rampa(-5, 1, 25, -18.6, 5, 30, 5).rampa(-17, 5, 35.6, -4.6, 10, 50.4, 4.6).rampa(4.6, 10, 50.4, 17, 15, 35.6, 4.6);
  o.prisma(0, 1, 32, 7, 7, 4.4, 4.4, 3).adorno('altar', 0, 4, 32, 1.4, 6, 0.6); for (const s of [-1, 1]) o.prisma(s * 9, 1, 40, 2.6, 2.6, 1.8, 1.8, 5).prisma(s * 10, 1, 20.5, 2.4, 2.4, 1.8, 1.8, 3.4);
  o.anillo('cadena', [[0, 13, 21.6], [-8, 14.4, 24], [-10.6, 16, 32], [-8, 17, 40], [0, 17.6, 42.6], [8, 17, 40], [10.6, 16, 32], [8, 14.4, 24]]).ancla([0, 25, 32], [-14, 22, 32], [0, 22, 50]);
  o.puesto('suelo', [0, 1, 9], [9, 1, 28], [-9, 1, 33], [-26, 5, 32], [0, 10, 58], [25, 15, 27], [3, 1, 41]).puesto('percha', [-25, 5, 38], [6, 10, 56]).puesto('aire', [0, 12, 32], [-9, 17, 22], [9, 20, 44]);
  o.disco('tiempo', [0, 18.8, 42.6], [0, 6, 7]).disco('vida', [-28, 6.2, 27]);
  rodeo(o, ps, 4, 7, [[9, 0.7, 5.8], [10, 0.6, 6.6], [11, 0.5, 7.5], [12, 0.4, 8.4], [13, 0.6, 9.2], [14, 0.5, 9.9], [15, 0.5, 10.5], [16, 0.3, 10.8]], [[-26, 5, 33]], [[-1, 10, 60]]); rodeo(o, ps, 7, 10, [[16, 0.7, 10.8], [17, 0.6, 11.7], [18, 0.5, 12.6], [19, 0.4, 13.5], [20, 0.6, 14.3], [21, 0.5, 15.1, 3.2], [22, 0.45, 15.8, 3.2]], [[2, 10, 60]], [[27, 15, 38]]);
  azul(o, ps, 11, 9.6); azul(o, ps, 18, 14.4); rebote(o, ps, 11, 0.5, 1.6, 'carta'); rebote(o, ps, 18, 0.5, 6.4, 'tiempo'); { const q = (i: number, f: number, y: number, s: number): P3 => { const b = borde(ps, i, f); return [b.x + b.n[0] * s, y, b.z + b.n[1] * s]; }; via(o, 'canaleta', [q(9, 0.9, 7.4, 3), q(10, 0.8, 9, 5), q(12, 0.2, 10.4, 4.5), q(13, 0.8, 11.4, 4.5), q(15, 0.4, 12.4, 5), q(16, 0.1, 12.4, 3)]); }
  return o.cierra().ruta([0, 1, 2], [-3, 1, 21], [-6, 1, 25.4], [-20, 5, 30.6], [-20, 5, 35], [-16.4, 5.2, 36.2], [-4, 10, 52], [3.6, 10, 52], [5, 10.2, 50], [18.6, 15, 34.4], [30, 15, 32]);
}

/** Una estrella con el centro en llamas: cuatro brazos y cuatro puntas. Se rodea el fuego de repisa en repisa. */
export function estrella(): Obra {
  const o = new Obra('estrella', 'sala'), C: P2 = [0, 34], P = polar(C), ps: P2[] = [], F = 34 / Math.cos(8.5 * G);
  for (const A of [0, 90, 180, 270]) for (const [d, r] of [[-8.5, F], [8.5, F], [22, 20], [45, 32], [68, 20]]) ps.push(plano(P(A + d, r)));
  recinto(o, ps, 0, 36, [[0, 1, 6.5], [0, 15, 23, 8], [2, 7.4, 14, 5], [7, 13, 20, 5], [5, 9, 18, 8], [10, 14, 19.5], [15, 9, 18, 8]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 14, 68);
  losa(o, ps, C, 1, 1); losa(o, ps, C, 36, 1, 0.5); o.fundido(0, 1.35, 34, 17, 17);
  const gajo = (u0: number, u1: number, y: number, r0 = 10.5, r1 = 18.6, g = 1): void => { cuna(o, [P(u0, r0, y), P(u1, r0, y), P((u0 + u1) / 2, r1 + 0.6, y), P(u0, r1, y), P(u1, r1, y)], g); };
  // por el oeste, repisas; por el este, lo mismo con huecos más largos y azul para correr
  gajo(26, 50, 3.6); gajo(62, 88, 6.2); gajo(101, 126, 8.8); gajo(138, 162, 11.4); gajo(-52, -30, 4.4); gajo(-106, -84, 8); gajo(-160, -138, 11.6);
  cuna(o, [P(171.5, 18, 14), P(188.5, 18, 14), P(188.5, 33.6, 14), P(171.5, 33.6, 14)], 13);
  for (const [u, y] of [[-68, 6], [-122, 10]]) { const [x, , z] = P(u, 19.2), a = u > -90 ? -1 : 1; o.girada(x, y + 1.6, z, 9, 4.6, 0.5, (-u + a * 41) * G, 0, 'correr'); }
  for (const u of [45, 135, 225, 315]) { const [x, , z] = P(u, 26); o.prisma(x, 1, z, 4.6, 4.6, 3, 3, u === 45 ? 6 : u === 135 ? 12 : u === 225 ? 10 : 15); } // en cada punta, un pilar para mirar desde arriba
  o.prisma(0, 1, 34, 6, 6, 2.4, 2.4, 6).adorno('brasa', 0, 7.2, 34, 2, 1, 2); for (const u of [0, 90, 180, 270]) { const [x, , z] = P(u + 45, 5); o.adorno('cadena', x, 16, z, 0, 19, 0); } o.casco([0, 60, 120, 180, 240, 300].flatMap((u) => [P(u, 7.6, 16), P(u, 6, 15)]), 'pieza');
  o.riel('filo', [P(-14, 15, 2.6), P(-40, 12, 6), P(-75, 9, 10), P(-115, 9, 13.4), P(-150, 12, 15.6), P(-176, 19, 15.4)], 1, 10).ancla([0, 27, 34], [-12, 22, 34], [12, 22, 34]);
  o.puesto('suelo', [4, 1, 10], P(82, 24, 1), P(-82, 24, 1), P(75, 14, 6.2), P(-95, 14, 8), [0, 14, 60]).puesto('percha', P(150, 14, 11.4), P(-41, 14, 4.4), [0, 16, 31]).puesto('aire', P(20, 9, 12), P(200, 9, 22), P(290, 10, 14));
  o.disco('tiempo', [0, 17.4, 34], P(-122, 16, 13)).disco('vida', P(45, 26, 8.4));
  rodeo(o, ps, 2, 5, [[2, 0.5, 7.4], [2, 1, 8.2, 4.6], [3, 0.4, 9], [3, 0.8, 9.8], [4, 0.6, 10.6], [5, 0.35, 11.1], [5, 1, 11.6, 4.4], [6, 0.45, 12.2], [6, 0.85, 12.7], [7, 0.5, 13]], [P(45, 26, 7)], [P(135, 26, 13)]);
  azul(o, ps, 3, 12, 0.6); azul(o, ps, 6, 14.6, 0.6); rebote(o, ps, 4, 0.2, 4, 'carta'); rebote(o, ps, 6, 0.6, 6);
  return o.cierra().ruta([0, 1, 2], P(8, 19, 1), P(36, 14.5, 3.6), P(76, 14.5, 6.2), P(114, 14.5, 8.8), P(150, 14.5, 11.4), P(178, 21, 14), [0, 14, 66.6]);
}

/** Un caracol: dos escaleras enroscadas a un pilar. Una es rampa entera; la otra, repisas sueltas media vuelta más arriba. Caerse de una es aterrizar en la otra. Se sale caminando por el techo. */
export function caracol(): Obra {
  const R = 18, H = 42, C: P2 = [0, R], P = polar(C), N = 16, o = new Obra('caracol', 'pozo'), ps = Array.from({ length: N }, (_, k) => plano(P(-11.25 + k * 22.5, R / Math.cos(11.25 * G)))), D = 0.0528, r0 = 6.4, r1 = 17.2;
  recinto(o, ps, 0, H, [[0, 1, 6.5], ...([2, 4, 6, 8, 10, 12, 14] as const).flatMap((k): [number, number, number, number][] => { const y = 1 + ((k * 22.5 + 320) % 360) * 0.0528 + 0.7; return [[k, y, y + 6, 4.6], [k, y + 19, Math.min(y + 25, H - 2.5), 4.6]]; })], false); o.d.entradas[0].p = v3(0, 1, 0);
  const arco = (u0: number, u1: number, y0: number, y1: number, a = r0, b = r1, g = 1): void => { const n = Math.max(1, Math.ceil((u1 - u0) / 15)); for (let k = 0; k < n; k++) { const f = (q: number): [number, number] => [u0 + ((u1 - u0) * q) / n, y0 + ((y1 - y0) * q) / n], [ua, ya] = f(k), [ub, yb] = f(k + 1); cuna(o, [P(ua, a, ya), P(ua, b, ya), P(ub, a, yb), P(ub, b, yb)], g); } };
  losa(o, ps, C, 1, 1); { const l: P3[] = []; for (let k = 0; k < 12; k++) l.push(P(k * 30, 6.6, 0), P(k * 30, 6.6, H + 4)); o.casco(l, 'pieza'); }
  const ini = 40, fin = ini + (H - 1) / D; arco(ini, fin, 1, H); const alt = (u: number): number => 1 + (u - ini) * D;
  for (let u = ini + 214; u < fin - 190; u += 37) arco(u, u + 21, alt(u) + 9.4, alt(u) + 9.4, 9.6, r1);
  for (const [u, f] of [[270, 0], [450, 0.5], [630, 0.2]] as const) { const [x, , z] = P(u, 12); o.cuchilla(x, alt(u) + 7.4, z, 'z', 5.8, 1.6, f, 0.8); }
  // por la ventana del oeste sale un tiro que ahorra una vuelta entera, y por la del este, el siguiente
  for (const [k, u] of [[4, 90], [12, 270 + 360]] as const) { const b = borde(ps, k, 0.5), y = alt(u) + 0.7, s = b.n; cornisa(o, b.x, y, b.z, s, 4.2, 1.6); cornisa(o, b.x, y + 19, b.z, s, 4.2, 1.6); tiro(o, b.x + s[0] * 4, b.z + s[1] * 4, y - 1, y + 20.6); o.disco(k === 4 ? 'tiempo' : 'carta', [b.x + s[0] * 4, y + 11, b.z + s[1] * 4]); }
  // el techo tapa todo menos el último pedazo de rampa
  const boca = 62; arco(fin, fin + 360 - boca, H, H, 6.2, r1 + 0.3); const medio = fin - boca / 2; o.d.boca = { p: v3(...P(medio, 12, H)), s: 9 };
  o.volumen(-R, H, 0, R, H + 14, 2 * R); for (let k = 0; k < N; k++) { const u = k * 22.5, w = 2 * R * Math.tan(11.25 * G), pone = (c: number, l: number, y0: number, y1: number, g: number, mat: 'pieza' | 'invisible'): void => { const s = (180 - u) * G, [x, , z] = P(u, R - g / 2); o.girada(x + Math.cos(s) * c, (y0 + y1) / 2, z - Math.sin(s) * c, l, y1 - y0, g, s, 0, mat); }; if (k === 8) { pone(0, 6, H + 5.5, H + 14, 0.5, 'invisible'); for (const s of [-1, 1]) pone(s * (3 + (w - 6) / 4), (w - 6) / 2, H, H + 14, 0.5, 'invisible'); } else { pone(0, w, H, H + 1.1, 0.8, 'pieza'); pone(0, 2.4, H + 1.1, H + 2, 0.8, 'pieza'); pone(0, w, H + 1.1, H + 14, 0.5, 'invisible'); } }
  o.caja(0, H + 13.7, R, 2 * R, 0.3, 2 * R, 'invisible').prisma(0, H + 4, R, 9, 9, 0.3, 0.3, 8, 'pieza').salida(0, H, 2 * R);
  const q = (u: number, r = 12): P3 => P(u, r, alt(u)); o.puesto('suelo', q(170), q(360), q(540), P(700, 12, alt(700) + 0.5), P(fin + 60, 12, H), P(fin + 200, 12, H)).puesto('percha', P(ini + 224, 13.4, alt(ini + 214) + 9.4), P(ini + 372, 13.4, alt(ini + 362) + 9.4)).puesto('aire', P(120, 12, 12), P(300, 12, 19), P(90, 12, H + 6));
  o.disco('tiempo', P(ini + 261, 13.4, alt(ini + 251) + 10.6), P(ini + 409, 13.4, alt(ini + 399) + 10.6)).disco('vida', P(20, 13, 2.2)).ancla(P(200, 12, 15.4), P(20, 12, 24.6));
  const ruta: P3[] = [[0, 1, 2], P(24, 12, 1)]; for (let u = ini; u < fin; u += 24) ruta.push(q(u)); ruta.push(P(fin + 5, 12, H)); let v = (fin + 5) % 360; const meta = v > 180 ? 540 : 180; for (v += 26; v < meta - 12; v += 26) ruta.push(P(v, 12.4, H)); return o.ruta(...ruta, [0, H, 2 * R - 1.6]);
}

/** Una quebrada: el castillo se rajó y el pasillo quedó torcido. Nada va derecho, el piso falta en dos lados y el fondo devuelve con una corriente. */
export function quebrada(): Obra {
  const o = new Obra('quebrada', 'pasillo'), E: [number, number, number, number][] = [[0, 0, 7, 7], [9, 0, 7, 8], [21, -9, 7, 6], [33, 5, 8, 7], [45, -7, 6, 8], [58, 4, 7, 7], [70, 0, 7, 7]]; // z, centro, medio ancho a cada lado
  const I = E.map(([z, x, a]): P2 => [x - a, z]), J = E.map(([z, x, , b]): P2 => [x + b, z]), ps = [...I, ...J.slice().reverse()], n = E.length; o.d.quiebra = true;
  recinto(o, ps, -8, 24, [[n * 2 - 1, 1, 6.5], [n - 1, 11, 16.5], [1, 9, 17, 8], [n + 3, 10, 18, 7], [n + 1, 14, 21, 7]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 11, 70);
  const tira = (i: number, f0: number, f1: number, y0: number, y1: number, g = 1.4): void => { const en = (l: P2[], f: number, y: number): P3 => [l[i][0] + (l[i + 1][0] - l[i][0]) * f, y, l[i][1] + (l[i + 1][1] - l[i][1]) * f]; cuna(o, [en(I, f0, y0), en(J, f0, y0), en(I, f1, y1), en(J, f1, y1)], g); };
  for (let i = 0; i + 1 < n; i++) { tira(i, 0, 1, -7, -7, 1); for (const [a, b] of [[0, 0.32], [0.68, 1]]) tira(i, a, b, 24, 24, 1); }
  tira(0, 0, 1, 1, 1); tira(1, 0, 0.4, 1, 2.4); tira(2, 0.1, 1, 3.6, 5.4); tira(3, 0, 0.18, 5.4, 5.4); tira(4, 0, 1, 7.6, 9.4); tira(5, 0, 0.3, 9.4, 11); tira(5, 0.3, 1, 11, 11);
  const azul = (l: P2[], i: number, y: number, h: number, sg: number): void => { const a = l[i], b = l[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = Math.atan2(b[0] - a[0], b[1] - a[1]); o.girada((a[0] + b[0]) / 2 + Math.cos(u) * sg * 1.25, y + h / 2, (a[1] + b[1]) / 2 - Math.sin(u) * sg * 1.25, 0.5, h, L * 0.8, u, 0, 'correr'); };
  azul(I, 1, 3.6, 4.6, 1); azul(J, 3, 7.4, 4.6, -1);
  o.fragil(-1.6, 6.4, 39.6, 4.4, 4).viento(-6.4, -6.6, 17.6, 5, 5.4, 4.4, 14).viento(2.6, -6.6, 40.6, 4.4, 9, 4, 14); o.cuchilla(-1.4, 14.6, 27, 'z', 8.4, 1.5, 0, 0.6);
  o.prisma(-4, -7, 26, 3, 3, 2, 2, 5).girada(-2, -5.4, 35, 1.2, 1.2, 12, 0.6, 0.2, 'viga').ancla([-7, 14, 18.6], [0, 17, 40]);
  o.puesto('suelo', [0, 1, 6.5], [-1, 4.6, 28], [-3, 8.6, 49], [1, 11, 64]).puesto('percha', [4, 5.4, 33], [-7, 7.8, 46]).puesto('aire', [-4, 11, 22], [-5, 15, 45]);
  o.disco('tiempo', [-1.6, 8.4, 39.6]).disco('vida', [0, -5.6, 30]);
  return o.ruta([0, 1, 2], [0, 1, 9], [-3.4, 2.2, 13], [-7.8, 3.8, 23], [3.6, 5.2, 32], [3.4, 5.4, 34.6], [-1.6, 6.4, 39.6], [-6, 7.8, 46], [2, 9.2, 57], [0, 11, 63], [0, 11, 68.6]);
}

/** Una medialuna: el corredor dobla entero hacia el este. El piso se corta en gajos y la pared de afuera, en azul, es el atajo. */
export function medialuna(): Obra {
  const o = new Obra('medialuna', 'pasillo'), K = 34, r0 = 24, r1 = 44, P = (u: number, r: number, y = 0): P3 => [K - Math.cos(u * G) * r, y, Math.sin(u * G) * r], us = [0, 15, 30, 45, 60, 75, 90], ps = [...us.map((u) => plano(P(u, r0))), ...us.slice().reverse().map((u) => plano(P(u, r1)))]; o.d.quiebra = true;
  recinto(o, ps, -9, 22, [[13, 1, 6.5], [6, 6, 11.5], [2, 8, 16, 4], [4, 9, 17, 4], [8, 6.6, 14, 8], [10, 4.2, 12, 8]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(34, 6, 34, 1);
  const gajo = (u0: number, u1: number, a: number, b: number, y0: number, y1 = y0, g = 1.2): void => { const n = Math.max(1, Math.round((u1 - u0) / 8)); for (let k = 0; k < n; k++) { const f = (q: number): [number, number] => [u0 + ((u1 - u0) * q) / n, y0 + ((y1 - y0) * q) / n], [ua, ya] = f(k), [ub, yb] = f(k + 1); cuna(o, [P(ua, a, ya), P(ua, b, ya), P(ub, a, yb), P(ub, b, yb)], g); } };
  gajo(0, 90, 24.2, 43.8, -8, -8, 1); gajo(0, 13, 24.2, 43.8, 1, 1, 2.4); gajo(20, 31, 25, 33, 2.4); gajo(36, 47, 34.6, 43, 3.6); gajo(53, 63, 25, 33, 4.8); gajo(69, 90, 24.2, 43.8, 6, 6, 2.4);
  for (const [a, b] of [[0, 14], [25, 40], [52, 66], [78, 90]]) gajo(a, b, 24.2, 43.8, 22, 22, 1); for (const u of [25.5, 58]) { const [x, , z] = P(u, 34); o.prisma(x, -8, z, 3, 3, 2, 2, 9); }
  for (const [u, y] of [[22.5, 4.4], [52.5, 6.6]]) { const [x, , z] = P(u, 42.55); o.girada(x, y + 1, z, 0.5, 4.6, 10.4, u * G, 0, 'correr'); }
  for (const u of [16.5, 50, 66]) { const [x, , z] = P(u, 34); o.viento(x, -7.6, z, 4.6, 4.6, 4, 15); } { const [x, , z] = P(41.5, 38.8); o.cuchilla(x, 11.4, z, 'z', 6.6, 1.5, 0.3, 0.7); }
  o.riel('canaleta', [P(26, 27.4, 3.2), P(36, 28.6, 6.4), P(48, 29.6, 7.8), P(60, 30.6, 7.8), P(73, 32, 7)], 2, 8).ancla(P(33, 34, 15), P(60, 34, 16));
  o.puesto('suelo', P(8, 34, 1), P(26, 30, 2.4), P(43, 40, 3.6), P(80, 38, 6), P(80, 29, 6)).puesto('percha', P(58, 27, 4.8), P(40, 41, 3.6)).puesto('aire', P(30, 36, 12), P(64, 36, 13)); o.disco('tiempo', P(52.5, 40, 9.4)).disco('vida', P(45, 28, -6.7));
  rodeo(o, ps, 4, 8, [[10, 0.25, 4.2], [9, 0.8, 5], [9, 0.3, 5.8], [8, 0.75, 6.6]], [], [P(73, 40, 6)]);
  azul(o, ps, 9, 7.6); rebote(o, ps, 9, 0.5, -1, 'carta');
  return o.ruta([0, 1, 2], P(10, 32, 1), P(25, 30, 2.4), P(30, 31.6, 2.4), P(38, 37, 3.6), P(45, 36.4, 3.6), P(55, 31, 4.8), P(62, 31.4, 4.8), P(73, 34, 6), P(88, 34, 6));
}

/** Un panal: tres celdas de seis lados que se tocan en un solo pilar. Se sube por columnas de piedra, cada una más alta que la anterior. */
export function panal(): Obra {
  const o = new Obra('panal', 'sala'), ps: P2[] = [[-6.93, 0], [6.93, 0], [13.86, 12], [27.7, 12], [34.64, 24], [27.7, 36], [13.86, 36], [6.93, 48], [-6.93, 48], [-13.86, 36], [-6.93, 24], [-13.86, 12]], C: P2 = [6.93, 24];
  recinto(o, ps, 0, 34, [[0, 1, 6.5], [7, 16, 21.5], [3, 18, 26, 6], [4, 11.4, 19, 6], [6, 16.4, 22.5, 5], [9, 20, 28, 6], [11, 11, 19, 6]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 16, 48);
  losa(o, ps, C, 1, 1); losa(o, ps, C, 34, 1, 0.5); const col = (x: number, z: number, r: number, y: number, y0 = 0.5, mat: 'pieza' | 'piso' = 'pieza'): void => { o.casco([0, 60, 120, 180, 240, 300].flatMap((u): P3[] => [[x + Math.cos(u * G) * r, y, z + Math.sin(u * G) * r], [x + Math.cos(u * G) * r, y0, z + Math.sin(u * G) * r]]), mat); };
  col(6.93, 24, 1.7, 30); for (const [x, z, r, y] of [[7, 14, 3.1, 3.5], [14.4, 18.4, 3.1, 6], [22, 17.6, 3.3, 8.4], [27.8, 24, 3.4, 10.8], [21.4, 30, 3.2, 13], [13.6, 29.6, 2.9, 14.8]]) col(x, z, r, y);
  cuna(o, [[-6.6, 16, 47.6], [6.6, 16, 47.6], [10.6, 16, 40.6], [6, 16, 35.6], [-6, 16, 35.6], [-11.6, 16, 38.8]], 15); for (const [x, z, y] of [[-7.6, 15, 2.2], [-5.4, 19.4, 4.4], [24, 27.2, 3], [-3.4, 28.6, 5.2], [2, 30.6, 7.8]]) col(x, z, 1.9, y);
  for (const [x, z, y] of [[0, 9, 24], [18, 24, 26], [-4, 33, 27], [23, 21, 28]]) { col(x, z, 2.2, y + 1.4, y); o.adorno('cadena', x, y + 1.4, z, 0, 33 - y - 1.4, 0); }
  o.cuchilla(24.9, 17.4, 20.8, 'x', 6.6, 1.5, 0.2, 0.7).viento(-1.6, 1, 24, 4, 4, 4, 17).ancla([3, 21, 14], [20, 22, 24], [2, 25, 36]); o.riel('cadena', [[20.4, 13.9, 28.4], [15, 16.6, 25.4], [9, 18.4, 30], [3, 17.6, 37]], 6, 8);
  o.puesto('suelo', [0, 1, 12], [20, 1, 24], [28, 1, 18], [0, 16, 44], [-5, 16, 40], [-2, 1, 32]).puesto('percha', [27.8, 10.8, 25], [21.4, 13, 31]).puesto('aire', [0, 12, 13], [17, 17, 25], [0, 22, 38]); o.disco('tiempo', [2, 9.2, 30.6], [18, 28.8, 24]).disco('vida', [17.5, 2.2, 24.5]);
  rodeo(o, ps, 5, 9, [[4, 0.5, 11.4], [5, 0.15, 12.7], [5, 0.65, 14.1], [6, 0.12, 15.3], [6, 0.5, 16.4]], [], [[7.4, 16, 41]]);
  azul(o, ps, 5, 16); rebote(o, ps, 5, 0.4, 7.4, 'carta');
  return o.cierra().ruta([0, 1, 2], [3, 1, 8.6], [7, 3.5, 14], [14.4, 6, 18.4], [22, 8.4, 17.6], [27.8, 10.8, 24], [21.4, 13, 30], [13.6, 14.8, 29.6], [5, 16, 37.4], [0, 16, 46.6]);
}
