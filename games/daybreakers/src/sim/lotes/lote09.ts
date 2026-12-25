// Tanda 9: el teatro, el laberinto de setos, el establo, la cripta y la tesorería.
import type { Ficha } from '../tramos.ts';
import { Obra } from '../obra.ts';
import { losa, recinto } from '../formas.ts';
import { borde, cornisa } from '../fuera.ts';
import type { Mat } from '../colision.ts';

type P2 = [number, number]; type P3 = [number, number, number];
const G = Math.PI / 180;

// ── herramientas de la tanda ──
/** Prisma recto de planta convexa entre dos alturas. */
const placa = (o: Obra, ps: P2[], y0: number, y1: number, mat: Mat = 'pieza'): void => { o.casco(ps.flatMap(([x, z]): P3[] => [[x, y0, z], [x, y1, z]]), mat); };
/** Perfil convexo en el plano x-y (de frente), con espesor de z0 a z1. */
const deFrente = (o: Obra, ps: P2[], z0: number, z1: number, mat: Mat = 'pieza'): void => { o.casco(ps.flatMap(([x, y]): P3[] => [[x, y, z0], [x, y, z1]]), mat); };
/** Perfil convexo en el plano z-y (de costado), con espesor de x0 a x1. */
const deCostado = (o: Obra, ps: P2[], x0: number, x1: number, mat: Mat = 'pieza'): void => { o.casco(ps.flatMap(([z, y]): P3[] => [[x0, y, z], [x1, y, z]]), mat); };
/** Tronco de `n` caras entre dos puntos cualesquiera, con un radio en cada punta. */
function tronco(o: Obra, a: P3, b: P3, ra: number, rb: number, n = 6, mat: Mat = 'pieza'): void {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]), f = [d[0] / l, d[1] / l, d[2] / l];
  const k = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s0 = [k[1] * f[2] - k[2] * f[1], k[2] * f[0] - k[0] * f[2], k[0] * f[1] - k[1] * f[0]], ls = Math.hypot(s0[0], s0[1], s0[2]), s = s0.map((v) => v / ls), t = [f[1] * s[2] - f[2] * s[1], f[2] * s[0] - f[0] * s[2], f[0] * s[1] - f[1] * s[0]];
  const ps: P3[] = []; for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * Math.PI * 2, c = Math.cos(u), q = Math.sin(u); for (const [p, r] of [[a, ra], [b, rb]] as [P3, number][]) ps.push([p[0] + (s[0] * c + t[0] * q) * r, p[1] + (s[1] * c + t[1] * q) * r, p[2] + (s[2] * c + t[2] * q) * r]); }
  o.casco(ps, mat);
}
/** Disco o columna vertical de `n` lados. */
const tambor = (o: Obra, x: number, z: number, y0: number, y1: number, r: number, n = 10, mat: Mat = 'pieza', r1 = r, giro = 0): void => { const ps: P3[] = []; for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * Math.PI * 2 + giro; ps.push([x + Math.sin(u) * r, y0, z + Math.cos(u) * r], [x + Math.sin(u) * r1, y1, z + Math.cos(u) * r1]); } o.casco(ps, mat); };

// ── SHOW STOPPER ──
function teatro(): Obra {
  const o = new Obra('teatro', 'sala'), T: P2[] = [[-6, 0], [6, 0], [17, 3.5], [26, 12], [19, 52], [11, 60], [-11, 60], [-19, 52], [-26, 12], [-17, 3.5]];
  /** Dónde va el trazo del muro de costado a esa altura de z (la cara de adentro está un metro más acá). */
  const X = (z: number): number => 26 - 0.175 * (z - 12);
  recinto(o, T, -4, 25, [[0, 1, 6.5], [5, 11, 16.5], [3, 14.4, 20, 7], [7, 14.4, 20, 7]]); o.d.entradas[0].p.y = 1; o.salida(0, 11, 60);
  losa(o, T, [0, 30], 25, 1, 0.5);
  // platea, foso y escenario
  placa(o, [T[0], T[1], T[2], T[3], [X(33), 33], [-X(33), 33], T[8], T[9]], -4, 1, 'piso');
  placa(o, [[-X(33), 33], [X(33), 33], [X(39), 39], [-X(39), 39]], -4, -2, 'muro');
  placa(o, [[-X(39), 39], [X(39), 39], T[4], T[5], T[6], T[7]], -4, 3, 'piso');
  placa(o, [[-13, 39], [-7, 37], [7, 37], [13, 39]], -2, 3, 'piso');
  // la concha del apuntador: una venera gigante con sus costillas, sus dos orejas y la charnela, de espaldas a la platea
  { const hz = 39.4, hy = 3, R = [1.4, 4.5, 7.1], Z = [39.5, 37.8, 38.9];
    for (let i = 0; i < 9; i++) { const a0 = (-80 + i * (160 / 9)) * G, a1 = a0 + (160 / 9) * G, am = (a0 + a1) / 2;
      const p = (a: number, r: number, z: number): P3 => [Math.sin(a) * r, hy + 0.45 + Math.cos(a) * r, z];
      for (let k = 0; k < 2; k++) { const r0 = R[k], r1 = R[k + 1], z0 = Z[k], z1 = Z[k + 1], lomo = (j: number): number => (j === 0 ? -0.15 : -0.75); o.casco([p(a0, r0, z0), p(am, r0, z0 + lomo(k)), p(a1, r0, z0), p(a0, r1, z1), p(am, r1 + (k ? 0.45 : 0), z1 + lomo(k + 1)), p(a1, r1, z1), p(a0, r0, z0 + 0.9), p(a1, r0, z0 + 0.9), p(a0, r1, z1 + 0.9), p(a1, r1, z1 + 0.9)], i % 2 ? 'pieza' : 'viga'); }
      // la capota que cubre al apuntador, un paño por costilla
      o.casco([p(a0, 7.1, 39.8), p(a1, 7.1, 39.8), p(a0, 6.5, 39.8), p(a1, 6.5, 39.8), p(a0, 6.2, 41.2), p(a1, 6.2, 41.2), p(a0, 5.8, 41.2), p(a1, 5.8, 41.2)], 'pieza'); }
    for (const s of [-1, 1]) deFrente(o, [[s * 0.9, hy], [s * 4.8, hy], [s * 4.4, hy + 1.6], [s * 0.9, hy + 1.9]], hz - 1.0, hz - 0.2, 'pieza');
    deFrente(o, [[-1.7, hy], [1.7, hy], [1.3, hy + 1.4], [-1.3, hy + 1.4]], hz - 1.5, hz - 0.2, 'viga'); }
  // adentro de la concha: el banquito y el atril con el libreto abierto
  o.caja(0, 3, 41.6, 1.4, 0.7, 0.9, 'viga').caja(0, 3, 43, 0.25, 1.3, 0.25, 'viga'); deCostado(o, [[42.6, 4.55], [43.35, 4.2], [43.45, 4.35], [42.7, 4.7]], -0.8, 0.8, 'pieza');
  for (const s of [-1, 1]) for (const x of [8.4, 10, 11.6]) o.caja(s * x, 3, 39.55, 0.5, 0.35, 0.5, 'viga').adorno('brasa', s * x, 3.35, 39.55, 0.3, 0.3, 0.3); // las candilejas
  // la embocadura: dos pilares, el arco por dovelas y el escudo de la casa
  for (const s of [-1, 1]) { o.prisma(s * 14.3, 3, 41, 3.6, 3.4, 3, 2.8, 1, 'viga').prisma(s * 14.3, 4, 41, 2.6, 2.4, 2.4, 2.2, 11.2, 'pieza').prisma(s * 14.3, 15.2, 41, 2.4, 2.2, 3.4, 2.8, 1.2, 'viga'); }
  const arcoY = (x: number): number => 16.4 + 5 * Math.sqrt(Math.max(0, 1 - (x / 15.6) ** 2));
  { const xs = [-15.6, -15, -13.5, -11.2, -8.4, -5.4, -1.8, 1.8, 5.4, 8.4, 11.2, 13.5, 15, 15.6]; for (let i = 0; i + 1 < xs.length; i++) { const a = xs[i], b = xs[i + 1], clave = i === 6; deFrente(o, [[a, arcoY(a)], [b, arcoY(b)], [b, arcoY(b) + (clave ? 2.3 : 1.6)], [a, arcoY(a) + (clave ? 2.3 : 1.6)]], clave ? 39.6 : 39.9, clave ? 42.4 : 42.1, i % 2 ? 'pieza' : 'viga'); } }
  deFrente(o, [[-1.4, 22.6], [1.4, 22.6], [1.4, 23.6], [0, 24.3], [-1.4, 23.6]], 39.3, 39.9, 'viga'); deFrente(o, [[-0.9, 21.5], [0.9, 21.5], [1.4, 22.6], [-1.4, 22.6]], 39.3, 39.9, 'pieza');
  // el telón: bambalina en ondas bajo el arco y las dos caídas recogidas con su alzapaño
  for (let x = -10.5; x < 10.4; x += 3) { const y = (u: number): number => arcoY(u) + 0.1; deFrente(o, [[x, y(x)], [x + 3, y(x + 3)], [x + 2.7, y(x + 3) - 1.5], [x + 1.5, y(x + 1.5) - 2.6], [x + 0.3, y(x) - 1.5]], 40.3, 40.9, Math.round((x + 10.5) / 3) % 2 ? 'piso' : 'viga'); }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) { const arr = 12.8 - i * 1.2, medio = 13.1 - i * 0.55, abajo = 12.9 - i * 0.95, z = 40.55 + (i % 2) * 0.4, an = 0.85, pliegue = (x: number, y: number, a: number): P3[] => [[s * (x - a), y, z], [s * x, y, z - 0.45], [s * (x + a), y, z], [s * x, y, z + 0.45]];
      o.casco([...pliegue(medio, 8.8, 0.42), ...pliegue(arr, arcoY(arr) + 0.2, an)], i % 2 ? 'piso' : 'viga').casco([...pliegue(abajo, 3, an * 0.85), ...pliegue(medio, 8.8, 0.42)], i % 2 ? 'piso' : 'viga'); }
    deFrente(o, [[s * 9.9, 8.3], [s * 13.5, 8.9], [s * 13.5, 9.7], [s * 9.9, 9.1]], 39.45, 40.1, 'viga');
  }
  // la tramoya: vigas de muro a muro, la pasarela colgada, contrapesos y decorados
  for (const z of [46.6, 49.4]) o.caja(0, 21.2, z, 2 * X(z) - 1, 0.8, 0.7, 'viga');
  o.caja(0, 21.2, 54, 33, 0.8, 0.7, 'viga');
  o.losa(0, 12, 48, 36.6, 3.2, 0.5, 'piso'); for (const x of [-12, -4, 4, 12]) for (const z of [46.6, 49.4]) o.adorno('cadena', x, 12, z, 0, 9.3, 0);
  for (const x of [-18, -10, -3, 3, 10, 18]) o.caja(x, 11.1, 48, 0.4, 0.45, 3.6, 'viga');
  const bolsa = (x: number, y: number, z: number): void => { o.prisma(x, y, z, 0.9, 0.9, 1.5, 1.5, 0.7, 'piso').prisma(x, y + 0.7, z, 1.5, 1.5, 0.45, 0.45, 1.3, 'piso').caja(x, y + 2, z, 0.65, 0.25, 0.65, 'viga').adorno('cadena', x, y + 2.2, z, 0, 21.3 - y - 2.2, 0); };
  bolsa(-8, 15.6, 54); bolsa(7.6, 17, 54); bolsa(10.4, 14.4, 54);
  for (const s of [-1, 1]) { // el contrapeso de hierro, en su guía contra el costado
    const x = s * (X(52) - 1.9); o.caja(x, 3, 51.4, 0.35, 18.6, 0.35, 'viga').caja(x, 3, 53.2, 0.35, 18.6, 0.35, 'viga').caja(x, 21.2, 52.3, 1, 0.6, 2.4, 'viga');
    for (let k = 0; k < 4; k++) o.caja(x, 6.5 + k * 0.75 + (s > 0 ? 3 : 0), 52.3, 1.1, 0.62, 2.15, 'pieza'); }
  // la luna de utilería, colgada
  { const cx = -4.6, cy = 16.6, R = 2.8, r = 2.4, n = 11, p = (i: number): [P2, P2] => { const t = i / n, a = (65 + 230 * t) * G, gordo = Math.sin(Math.PI * t); return [[cx + Math.cos(a) * R, cy + Math.sin(a) * R], [cx + Math.cos(a) * (R - gordo * r * 0.66 - 0.04), cy + Math.sin(a) * (R - gordo * r * 0.66 - 0.04)]]; };
    for (let i = 0; i < n; i++) { const [a, b] = p(i), [c, d] = p(i + 1); deFrente(o, [a, c, d, b], 53.8, 54.3, 'viga'); }
    for (const i of [1, 3]) { const [a] = p(i); o.adorno('cadena', a[0], a[1] - 0.3, 54, 0, 21.4 - a[1], 0); } }
  // dos torres pintadas, de tablas: son el decorado y el peldaño a la galería
  for (const s of [-1, 1]) { const x = s * 9.5;
    o.prisma(x, 3, 53.4, 4.4, 2.6, 3.8, 2.4, 6.2, 'pieza').caja(x, 9.2, 53.4, 4.6, 0.8, 3, 'piso');
    for (const k of [-1.8, 0, 1.8]) o.caja(x + k, 10, 52.2, 0.8, 0.8, 0.5, 'pieza');
    deFrente(o, [[x - 0.7, 3], [x + 0.7, 3], [x + 0.7, 5], [x, 5.8], [x - 0.7, 5]], 51.8, 52.3, 'viga'); deFrente(o, [[x - 0.35, 6.6], [x + 0.35, 6.6], [x + 0.35, 7.8], [x, 8.3], [x - 0.35, 7.8]], 51.9, 52.35, 'viga'); }
  // la galería del pintor, al fondo, con sus ménsulas y la puerta de salida
  o.losa(0, 11, 57.6, 23, 4.8, 0.7, 'piso'); for (const x of [-9, -4, 4, 9]) deCostado(o, [[59.2, 7.6], [59.2, 10.3], [55.6, 10.3], [55.6, 9.8]], x - 0.35, x + 0.35, 'viga');
  // los palcos: tres alturas en cada costado, con ménsulas, antepecho y dosel
  for (const s of [-1, 1]) {
    for (const [z0, z1, y] of [[15.5, 22, 5], [23.5, 29.5, 8], [31, 37, 11]] as const) {
      const zm = (z0 + z1) / 2, x = (z: number, d: number): number => s * (X(z) - d);
      placa(o, [[x(z0, 0.4), z0], [x(z1, 0.4), z1], [x(z1, 5.4), z1], [x(zm, 6.4), zm], [x(z0, 5.4), z0]], y - 0.6, y, 'piso');
      placa(o, [[x(z0, 0.4), z0 + 0.3], [x(z1, 0.4), z1 - 0.3], [x(z1, 4.6), z1 - 0.3], [x(z0, 4.6), z0 + 0.3]], y - 1, y - 0.6, 'viga');
      for (const z of [z0 + 1, z1 - 1]) o.casco([[x(z, 0.6), y - 1, z - 0.35], [x(z, 0.6), y - 1, z + 0.35], [x(z, 4), y - 1, z - 0.35], [x(z, 4), y - 1, z + 0.35], [x(z, 0.6), y - 3.4, z - 0.35], [x(z, 0.6), y - 3.4, z + 0.35], [x(z, 1.6), y - 3, z - 0.35], [x(z, 1.6), y - 3, z + 0.35]], 'viga');
      // el faldón dorado del frente, por debajo del piso, con su medallón
      for (const [a, da, b, db] of [[z0, 5.4, zm, 6.4], [zm, 6.4, z1, 5.4]] as const) placa(o, [[x(a, da), a], [x(b, db), b], [x(b, db - 0.35), b], [x(a, da - 0.35), a]], y - 1.35, y - 0.6, 'viga');
      o.casco([[x(zm, 6.3), y - 0.45, zm - 0.5], [x(zm, 6.3), y - 0.45, zm + 0.5], [x(zm, 6.3), y - 1.7, zm], [x(zm, 6.65), y - 0.55, zm - 0.35], [x(zm, 6.65), y - 0.55, zm + 0.35], [x(zm, 6.65), y - 1.5, zm]], 'pieza');
      // antepecho: solo en las puntas, sin tapar el frente, para saltar desde el palco
      for (const [a, b] of [[z0 + 0.05, z0 + 1.6], [z1 - 1.6, z1 - 0.05]] as const) { placa(o, [[x(a, 5.05), a], [x(b, 5.05), b], [x(b, 5.4), b], [x(a, 5.4), a]], y, y + 0.75, 'pieza'); placa(o, [[x(a, 4.95), a], [x(b, 4.95), b], [x(b, 5.5), b], [x(a, 5.5), a]], y + 0.75, y + 0.98, 'viga'); }
      // el dosel con sus caídas
      { const a = z0 + 1.2, b = z1 - 1.2; o.casco([[x(a, 0.4), y + 4.9, a], [x(b, 0.4), y + 4.9, b], [x(a, 0.4), y + 4.3, a], [x(b, 0.4), y + 4.3, b], [x(a, 3.2), y + 4.3, a], [x(b, 3.2), y + 4.3, b], [x(a, 3.2), y + 4.55, a], [x(b, 3.2), y + 4.55, b]], 'viga');
        for (let k = 0; k < 3; k++) { const c = a + ((b - a) * k) / 3, d = a + ((b - a) * (k + 1)) / 3, m = (c + d) / 2; o.casco([[x(c, 2.85), y + 4.35, c], [x(d, 2.85), y + 4.35, d], [x(m, 2.85), y + 3.55, m], [x(c, 3.15), y + 4.35, c], [x(d, 3.15), y + 4.35, d], [x(m, 3.15), y + 3.55, m]], 'viga'); }
        for (const c of [a, b]) o.casco([[x(c, 0.6), y + 4.35, c - 0.3], [x(c, 1.9), y + 4.35, c - 0.3], [x(c, 0.6), y + 1.2, c - 0.2], [x(c, 1), y + 1.2, c - 0.2], [x(c, 0.6), y + 4.35, c + 0.3], [x(c, 1.9), y + 4.35, c + 0.3], [x(c, 0.6), y + 1.2, c + 0.2], [x(c, 1), y + 1.2, c + 0.2]], 'viga'); }
    }
    // la escalera al primer palco
    o.rampa(s * 19.6, 1, 8.6, s * 21.7, 5, 16, 3.4, 0.7, 'piso').prisma(s * 20.8, 1, 13.2, 1.4, 1.4, 1, 1, 1.5, 'viga');
    // el puente de luces: del último palco a la pasarela, por el muro
    placa(o, [[s * (X(37) - 0.4), 37], [s * (X(46.4) - 0.4), 46.4], [s * (X(46.4) - 4), 46.4], [s * (X(37) - 4), 37]], 11.5, 12, 'piso');
    for (const z of [39.5, 44]) deFrente(o, [[s * (X(z) - 0.6), 8.6], [s * (X(z) - 0.6), 11.5], [s * (X(z) - 3.8), 11.5]], z - 0.3, z + 0.3, 'viga');
    // los tablones azules: bastidores para correr, bajo el puente
    o.girada(s * (X(45) - 1.25), 6.2, 45, 0.4, 4.4, 9, -s * 9.9 * G, 0, 'correr');
    // en el último palco, la ventana con su cornisa afuera
    { const b = borde(T, s > 0 ? 3 : 7, s > 0 ? 0.55 : 0.45); cornisa(o, b.x, 14.4, b.z, b.n, 4.4, 3); o.disco(s > 0 ? 'vida' : 'tiempo', [b.x + b.n[0] * 1.8, 16.2, b.z + b.n[1] * 1.8]); }
  }
  // las butacas: filas curvas mirando a la escena, con el pasillo al medio
  for (const z0 of [13.5, 19.5, 25.5, 31]) for (const s of [-1, 1]) {
    const zf = (x: number): number => z0 - x * x * 0.012, n = z0 === 13.5 ? 4 : 5;
    for (let k = 0; k <= n; k++) { const x = s * (2.8 + k * 2.1), z = zf(x); deCostado(o, [[z - 0.85, 1], [z + 0.7, 1], [z + 0.7, 2.05], [z - 0.3, 2.15], [z - 0.85, 2.9]], x - 0.16, x + 0.16, 'viga'); }
    for (let k = 0; k < n; k++) { const x0 = s * (2.8 + k * 2.1 + 0.16), x1 = s * (2.8 + (k + 1) * 2.1 - 0.16), za = zf(x0), zb = zf(x1), xm = (x0 + x1) / 2, zm = (za + zb) / 2;
      o.casco([[x0, 1.45, za - 0.6], [x1, 1.45, zb - 0.6], [x0, 1.45, za + 0.6], [x1, 1.45, zb + 0.6], [x0, 1.8, za - 0.6], [x1, 1.8, zb - 0.6], [x0, 1.8, za + 0.45], [x1, 1.8, zb + 0.45]], 'piso');
      o.casco([[x0, 1.8, za - 0.45], [x1, 1.8, zb - 0.45], [x0, 1.8, za - 0.75], [x1, 1.8, zb - 0.75], [x0, 2.75, za - 0.75], [x1, 2.75, zb - 0.75], [x0, 2.75, za - 1], [x1, 2.75, zb - 1], [xm, 3.15, zm - 0.82], [xm, 3.15, zm - 1.05]], 'piso'); }
  }
  // el foso de los músicos: el pretil, las escaleritas, los atriles, los timbales que devuelven, el arpa y el clave
  for (const s of [-1, 1]) { o.caja(s * 11.5, 1, 33.25, 17, 0.55, 0.5, 'viga');
    o.rampa(s * 4.2, -2, 35.6, s * 4.2, 1, 32.6, 2.6, 0.5, 'pieza');
    for (const [x, z] of [[2, 35.2], [7.4, 35.8], [9, 34.2]] as const) { o.caja(s * x, -2, z, 0.16, 1.35, 0.16, 'viga').caja(s * x, -2, z, 0.8, 0.14, 0.8, 'viga'); deCostado(o, [[z - 0.3, -0.75], [z + 0.3, -0.25], [z + 0.2, -0.15], [z - 0.4, -0.65]], s * x - 0.5, s * x + 0.5, 'pieza'); }
    o.tambor(s * 12.6, -0.5, 36, 1.9); tambor(o, s * 12.6, 36, -1.75, -0.5, 1.45, 10, 'pieza', 1.95); tambor(o, s * 12.6, 36, -0.5, -0.36, 2.02, 10, 'viga'); for (const [i, j] of [[-1, 0], [0.5, 0.87], [0.5, -0.87]] as const) tronco(o, [s * 12.6 + i * 1.7, -2, 36 + j * 1.7], [s * 12.6 + i * 1.1, -1.3, 36 + j * 1.1], 0.16, 0.16, 4, 'viga');
  }
  { const x = -18, z = 35.6; o.caja(x, -2, z, 1.3, 0.4, 3, 'viga'); tronco(o, [x, -1.7, z - 1.2], [x, 3.6, z - 1.2], 0.3, 0.26, 6, 'viga'); tronco(o, [x, 3.5, z - 1.2], [x, 3.0, z - 0.1], 0.24, 0.24, 6, 'viga'); tronco(o, [x, 3.0, z - 0.1], [x, 3.55, z + 1.3], 0.24, 0.2, 6, 'viga'); tronco(o, [x, -1.7, z - 0.9], [x, 3.4, z + 1.25], 0.34, 0.24, 6, 'pieza');
    for (let k = 0; k < 6; k++) { const q = z - 0.75 + k * 0.33, y0 = -1.55 + ((q - (z - 0.9)) / 2.15) * 5.1; o.caja(x, y0, q, 0.07, 3.1 - y0 + (k > 3 ? 0.2 : 0), 0.07, 'pieza'); } }
  { const x = 18, z = 35.8; for (const [i, j] of [[-0.8, -1.4], [0.8, -1.4], [0, 1.5]] as const) o.caja(x + i, -2, z + j, 0.2, 1, 0.2, 'viga'); placa(o, [[x - 1.1, z - 1.6], [x + 1.1, z - 1.6], [x + 1.1, z - 0.2], [x + 0.2, z + 1.9], [x - 0.3, z + 1.9], [x - 1.1, z + 0.4]], -1, -0.3, 'pieza'); o.caja(x, -0.3, z - 1.75, 2.1, 0.12, 0.5, 'viga'); deCostado(o, [[z - 0.3, -0.3], [z + 1.2, -0.3], [z + 1.6, 1.1], [z + 1.45, 1.15]], x - 0.6, x - 0.45, 'viga'); }
  // la araña de la sala
  o.caja(0, 21.2, 23, 2 * X(23) - 1, 0.8, 0.8, 'viga');
  { const n = 8, y = 16.4, p = (i: number, r: number): P2 => [Math.sin((i / n) * Math.PI * 2) * r, 23 + Math.cos((i / n) * Math.PI * 2) * r];
    for (let i = 0; i < n; i++) { placa(o, [p(i, 3.6), p(i + 1, 3.6), p(i + 1, 3), p(i, 3)], y, y + 0.45, 'viga'); const [x, z] = p(i, 3.3); o.caja(x, y + 0.45, z, 0.5, 0.2, 0.5, 'pieza').caja(x, y + 0.65, z, 0.18, 0.7, 0.18, 'pieza').adorno('brasa', x, y + 1.35, z, 0.16, 0.3, 0.16); const [a, b] = p(i, 3.05); tronco(o, [a, y + 0.25, b], [0, y - 1, 23], 0.12, 0.16, 4, 'viga'); }
    tambor(o, 0, 23, y - 2.2, y - 0.9, 0.2, 8, 'pieza', 1); tambor(o, 0, 23, y - 0.9, y + 0.3, 1, 8, 'pieza', 0.4); o.adorno('cadena', 0, y + 0.3, 23, 0, 21.3 - y - 0.3, 0); for (const i of [0, 2, 4, 6]) { const [a, b] = p(i, 3.3); o.adorno('cadena', a, y + 0.4, b, 0, 21.3 - y - 0.4, 0); } }
  o.riel('cadena', [[-16.6, 11.2, 34], [-10, 12.6, 30], [-2, 12, 29.5], [7, 9.6, 26], [13, 7, 21], [16.6, 5.2, 19]]);
  o.puesto('suelo', [0, 1, 7], [0, 1, 22], [-12, 1, 8], [0, 3, 50], [-5, 3, 45], [6, 3, 57], [-6.4, -2, 34.4], [21.6, 5, 19]).puesto('percha', [-20, 8, 26.5], [18.8, 11, 34], [-10, 12, 48], [0, 11, 57]).puesto('aire', [0, 13, 15], [-6, 17, 33], [6, 16, 44]);
  o.ancla([0, 20, 32], [-8, 18, 44], [12, 20, 20]).disco('tiempo', [0, 14, 48], [0, 2.4, 22]).disco('vida', [0, -0.6, 35]);
  return o.cierra().ruta([0, 1, 2], [0, 1, 6.5], [10, 1, 7], [19, 1, 7.6], [21.6, 5, 16.6], [21.2, 5, 21], [20, 8, 25], [19.9, 8, 28], [18.7, 11, 32.5], [18.4, 11, 36], [17.8, 12, 40], [17, 12, 46], [13, 12, 48], [10, 10, 53], [7.6, 11, 57], [0, 11, 58]);
}

/** Puntos en el sistema de una pieza puesta en (x,z) y girada `yaw` (0 mira a +Z). */
const local = (x: number, z: number, yaw: number) => (lx: number, y: number, lz: number): P3 => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), y, z - lx * Math.sin(yaw) + lz * Math.cos(yaw)];

// ── HEDGE FUND ──
/** Un caballero de piedra sobre su pedestal, con las dos manos en la espada clavada. */
function caballero(o: Obra, x: number, z: number, yaw: number, base = 1): void {
  const k = 1.3, q0 = local(x, z, yaw), q = (lx: number, y: number, lz: number): P3 => q0(lx * k, base + (y - base) * k, lz * k), bloque = (b: [number, number, number, number, number], a: [number, number, number, number, number], mat: Mat = 'pieza'): void => { o.casco([b, a].flatMap(([y, cx, cz, hx, hz]): P3[] => [q(cx - hx, base + y, cz - hz), q(cx + hx, base + y, cz - hz), q(cx + hx, base + y, cz + hz), q(cx - hx, base + y, cz + hz)]), mat); };
  bloque([0, 0, 0, 1.5, 1.5], [0.45, 0, 0, 1.4, 1.4], 'muro'); bloque([0.45, 0, 0, 1.15, 1.15], [1.9, 0, 0, 1.05, 1.05]); bloque([1.9, 0, 0, 1.3, 1.3], [2.3, 0, 0, 1.45, 1.45], 'muro');
  for (const s of [-1, 1]) { bloque([2.3, s * 0.48, 0.12, 0.34, 0.48], [2.55, s * 0.48, 0, 0.28, 0.34]); bloque([2.55, s * 0.46, 0, 0.26, 0.28], [4.2, s * 0.4, 0, 0.36, 0.36]); }
  bloque([3.8, 0, 0, 0.95, 0.55], [4.6, 0, 0, 0.62, 0.42]); bloque([4.6, 0, 0, 0.66, 0.46], [4.9, 0, 0, 0.66, 0.46], 'viga'); bloque([4.9, 0, 0, 0.62, 0.42], [6.25, 0, 0, 1.0, 0.55]); bloque([6.25, 0, 0, 1.0, 0.55], [6.55, 0, 0, 0.55, 0.4]);
  for (const s of [-1, 1]) { bloque([5.9, s * 1.18, 0, 0.42, 0.55], [6.65, s * 1.02, 0, 0.3, 0.38]); tronco(o, q(s * 1.15, base + 6.1, 0), q(s * 0.95, base + 5.0, 0.35), 0.39, 0.31, 5); tronco(o, q(s * 0.95, base + 5.0, 0.35), q(s * 0.22, base + 5.15, 0.95), 0.33, 0.29, 5); }
  bloque([4.95, 0, 0.98, 0.34, 0.26], [5.45, 0, 0.98, 0.34, 0.26]); // los guanteletes, uno sobre otro
  bloque([2.3, 0, 1.0, 0.03, 0.05], [2.8, 0, 1.0, 0.17, 0.08], 'viga'); bloque([2.8, 0, 1.0, 0.17, 0.08], [4.7, 0, 1.0, 0.2, 0.09], 'viga'); bloque([4.7, 0, 1.0, 0.8, 0.13], [4.95, 0, 1.0, 0.8, 0.13], 'viga'); bloque([5.45, 0, 0.98, 0.1, 0.1], [5.8, 0, 0.98, 0.1, 0.1], 'viga'); bloque([5.8, 0, 0.98, 0.24, 0.16], [6.05, 0, 0.98, 0.1, 0.1], 'viga');
  bloque([6.55, 0, 0, 0.4, 0.4], [6.8, 0, 0, 0.55, 0.55]); bloque([6.8, 0, 0, 0.55, 0.55], [7.5, 0, 0, 0.55, 0.55]); bloque([7.5, 0, 0, 0.55, 0.55], [7.95, 0, 0, 0.24, 0.3]); bloque([7.12, 0, 0.55, 0.45, 0.06], [7.26, 0, 0.55, 0.45, 0.06], 'viga'); // el yelmo, con una sola ranura
  o.casco([q(-0.1, base + 7.9, 0.3), q(0.1, base + 7.9, 0.3), q(-0.1, base + 7.9, -0.4), q(0.1, base + 7.9, -0.4), q(-0.06, base + 8.35, 0), q(0.06, base + 8.35, 0), q(-0.06, base + 8.3, -0.55), q(0.06, base + 8.3, -0.55)], 'muro'); // la cimera
  o.casco([q(-0.85, base + 6.3, -0.5), q(0.85, base + 6.3, -0.5), q(-0.85, base + 6.3, -0.75), q(0.85, base + 6.3, -0.75), q(-1.25, base + 2.3, -0.8), q(1.25, base + 2.3, -0.8), q(-1.25, base + 2.3, -1.15), q(1.25, base + 2.3, -1.15)], 'muro'); // la capa
}

function laberinto(): Obra {
  const o = new Obra('laberinto', 'sala'), T: P2[] = [[-7.5, 0], [7.5, 0], [20, 3], [27, 13], [30, 31], [26, 48], [12, 58], [-5, 58], [-21, 52], [-28, 37], [-27, 16], [-18, 4]], C: P2 = [1, 30];
  recinto(o, T, -1, 24, [[0, 1, 6.5], [6, 6, 11.5], [3, 7, 13, 7], [9, 7, 13, 7]]); o.d.entradas[0].p.y = 1; o.salida(3.5, 6, 58);
  placa(o, T, -1, 1, 'muro'); losa(o, T, C, 24, 1, 0.55);
  const P = (u: number, r: number, y = 0): P3 => [C[0] - Math.sin(u * G) * r, y, C[1] - Math.cos(u * G) * r];
  /** Tramo de seto en arco: el cuerpo, los dos faldones recortados y el copete, que es donde se pisa. */
  const seto = (u0: number, u1: number, r0: number, r1: number, top: number, y0 = 1): void => {
    const n = Math.max(1, Math.ceil((u1 - u0) / 22)), pisos = Math.max(1, Math.round((top - y0) / 0.68)), h = (top - y0) / pisos;
    for (let i = 0; i < n; i++) {
      const a = u0 + ((u1 - u0) * i) / n, b = u0 + ((u1 - u0) * (i + 1)) / n;
      // las puntas del arco también van en bisel: ni una cara parada queda de piedra
      const fa = i === 0 ? 1 : 0, fb = i === n - 1 ? 1 : 0, rm = ((r0 + r1) / 2) * G;
      for (let k = 0; k < pisos; k++) o.casco(([[y0 + k * h, -0.4], [y0 + (k + 1) * h, 0.42]] as P2[]).flatMap(([y, q]): P3[] => [a + (fa * q) / rm, b - (fb * q) / rm].flatMap((u): P3[] => [P(u, r0 + q, y), P(u, r1 - q, y)])), 'piso');
    }
  };
  // el anillo de adentro, con cuatro bocas
  seto(32, 74, 9.2, 11.4, 4.4); seto(108, 160, 9.2, 11.4, 4.4); seto(200, 252, 9.2, 11.4, 4.4); seto(286, 328, 9.2, 11.4, 4.4);
  // el de afuera: por el oeste se camina por adentro, por el este y el norte por arriba
  seto(22, 62, 16.8, 19.8, 4.6); seto(134, 164, 16.8, 19.8, 6.4); seto(196, 250, 16.8, 19.8, 4.6); seto(263, 338, 16.8, 19.8, 4.6);
  // la galería verde: dos paredes y un techo, con un respiradero a la mitad
  seto(68, 122, 15.8, 16.8, 4.4); seto(68, 89, 20.3, 21.3, 4.4); seto(101, 122, 20.3, 21.3, 4.4);
  for (let u = 68; u < 122; u += 9) o.casco([u, u + 9].flatMap((v): P3[] => [P(v, 15.9, 4.4), P(v, 21.2, 4.4), P(v, 16.7, 4.95), P(v, 20.4, 4.95)]), 'piso');
  // radios que arman el laberinto
  const tabique = (u: number, ra: number, rb: number, top: number): void => { const v = (r: number, l: number, y: number): P3 => { const p = P(u, r, y); return [p[0] + Math.cos(u * G) * l, y, p[2] - Math.sin(u * G) * l]; }, pisos = Math.round((top - 1) / 0.68), h = (top - 1) / pisos;
    for (let k = 0; k < pisos; k++) o.casco([...[ra - 0.3, rb + 0.3].flatMap((r): P3[] => [v(r, -1.2, 1 + k * h), v(r, 1.2, 1 + k * h)]), ...[ra + 0.45, rb - 0.45].flatMap((r): P3[] => [v(r, -0.45, 1 + (k + 1) * h), v(r, 0.45, 1 + (k + 1) * h)])], 'piso'); };
  tabique(48, 11.9, 16.3, 3.4); tabique(146, 11.9, 16.3, 3.4); tabique(226, 11.9, 16.3, 3.4); tabique(307, 20.3, 25.4, 3.2); tabique(52, 20.3, 26, 3.2);
  // la glorieta: tarima, ocho columnas, anillo, la cúpula de nervios y la fuente de viento
  { const [cx, cz] = C, oct = (k: number, r: number, y: number): P3 => [cx + Math.sin((k / 8) * Math.PI * 2 + Math.PI / 8) * r, y, cz + Math.cos((k / 8) * Math.PI * 2 + Math.PI / 8) * r];
    tambor(o, cx, cz, 1, 1.35, 7, 8, 'muro', 7, 0); tambor(o, cx, cz, 1.35, 1.7, 6.3, 8);
    for (let k = 0; k < 8; k++) { const [x, , z] = oct(k, 5.1, 0); o.prisma(x, 1.7, z, 1.3, 1.3, 1, 1, 0.5, 'muro'); tambor(o, x, z, 2.2, 7.4, 0.46, 8, 'pieza', 0.36); o.prisma(x, 7.4, z, 0.8, 0.8, 1.4, 1.4, 0.6, 'muro');
      o.casco([k, k + 1].flatMap((j): P3[] => [oct(j, 4.2, 8), oct(j, 6, 8), oct(j, 4.2, 9), oct(j, 6, 9)]), 'pieza');
      o.casco([k, k + 1].flatMap((j): P3[] => [oct(j, 6, 8.55), oct(j, 6.45, 8.75), oct(j, 6, 9), oct(j, 6.45, 9)]), 'muro');
      // el nervio de la cúpula, en tres tiros
      const perfil: P2[] = [[5.5, 9], [5.0, 11.4], [3.3, 13.4], [0.5, 14.6]]; for (let i = 0; i < 3; i++) { const [ra, ya] = perfil[i], [rb, yb] = perfil[i + 1]; tronco(o, oct(k, ra, ya), oct(k, rb, yb), 0.3, 0.27, 4, 'viga'); }
      o.casco([oct(k, 3.3, 13.4), oct(k + 1, 3.3, 13.4), oct(k, 0.5, 14.6), oct(k + 1, 0.5, 14.6), oct(k, 3.2, 13.6), oct(k + 1, 3.2, 13.6), oct(k, 0.45, 14.85), oct(k + 1, 0.45, 14.85)], 'piso'); }
    tambor(o, cx, cz, 14.5, 15.3, 0.9, 8, 'viga', 0.6); tambor(o, cx, cz, 15.3, 17.4, 0.35, 6, 'viga', 0.05);
    for (let k = 0; k < 8; k++) o.casco([oct(k - 0.5, 2.6, 1.7), oct(k + 0.5, 2.6, 1.7), oct(k - 0.5, 2.1, 1.7), oct(k + 0.5, 2.1, 1.7), oct(k - 0.5, 2.6, 2.35), oct(k + 0.5, 2.6, 2.35), oct(k - 0.5, 2.1, 2.35), oct(k + 0.5, 2.1, 2.35)], 'muro');
    o.viento(cx, 1.7, cz, 3.4, 10.6, 3.4, 14); tambor(o, cx, cz, 1.7, 2.1, 0.7, 8, 'viga', 0.4); }
  // caballeros en las cuatro esquinas, mirando a la glorieta
  for (const [x, z] of [[-18, 14.5], [19, 13.5], [-17.5, 45.5], [20, 44.5]] as const) { const yaw = Math.atan2(C[0] - x, C[1] - z), q = local(x, z, yaw); caballero(o, x, z, yaw);
    // detrás de cada uno, su hornacina de seto: el verde que hace ver la piedra
    for (let k = 0; k < 10; k++) { const y = 1 + k * 0.85, w = k === 9 ? 1.5 : k === 8 ? 2.4 : 3.3; o.casco([q(-w - 0.3, y, -3.45), q(w + 0.3, y, -3.45), q(-w - 0.3, y, -1.8), q(w + 0.3, y, -1.8), q(-w + 0.55, y + 0.85, -2.8), q(w - 0.55, y + 0.85, -2.8), q(-w + 0.55, y + 0.85, -2.55), q(w - 0.55, y + 0.85, -2.55)], 'piso'); } }
  // abetos recortados, en tres pisos
  const abeto = (x: number, z: number, k = 1): void => { tambor(o, x, z, 1, 1 + 0.95 * k, 0.35 * k, 6, 'viga'); for (const [y, r] of [[1.9, 1.7], [2.9, 1.35], [3.9, 1]] as const) tambor(o, x, z, 1 + (y - 1) * k, 1 + (y + 1.15 - 1) * k, r * k, 8, 'piso', 0.12 * k); };
  for (const [x, z, k] of [[-12, 4.5, 1], [13, 4, 1], [26, 24, 1.3], [26, 38, 1], [-24, 26, 1.3], [-24, 40, 1], [-11, 52.5, 1.1], [17.5, 52, 1.1]] as const) abeto(x, z, k);
  // bancos de piedra con respaldo, y macizos bajos en los rincones
  for (const [x, z, yaw] of [[-23, 19, 90], [25.5, 18, -90], [-15, 49, 150], [8.5, 4.5, 0]] as const) { const q = local(x, z, yaw * G); for (const s of [-1, 1]) o.casco([q(s * 1.5, 1, -0.5), q(s * 1.1, 1, -0.5), q(s * 1.5, 1, 0.5), q(s * 1.1, 1, 0.5), q(s * 1.5, 1.6, -0.5), q(s * 1.1, 1.6, -0.5), q(s * 1.5, 1.6, 0.5), q(s * 1.1, 1.6, 0.5)], 'muro'); o.casco([-1.8, 1.8].flatMap((l): P3[] => [q(l, 1.6, -0.6), q(l, 1.6, 0.65), q(l, 1.9, -0.6), q(l, 1.9, 0.65)]), 'pieza'); o.casco([-1.8, 1.8].flatMap((l): P3[] => [q(l, 1.9, -0.6), q(l, 1.9, -0.3), q(l * 0.85, 2.9, -0.75), q(l * 0.85, 2.9, -0.55)]), 'pieza'); }
  // el peldaño recortado del arranque y la escalera al balcón de salida
  o.prisma(-12.5, 1, 15.2, 3, 3, 2.6, 2.6, 1.8, 'piso');
  o.losa(3.5, 6, 54.8, 17, 5.4, 0.7, 'piso'); for (const x of [-3.5, 0, 7, 10.5]) deCostado(o, [[57.3, 3], [57.3, 5.3], [52.6, 5.3], [52.6, 4.9]], x - 0.35, x + 0.35, 'muro');
  for (const x of [-4.6, 11.6]) { o.caja(x, 6, 53, 0.6, 1.2, 0.6, 'muro').prisma(x, 7.2, 53, 0.9, 0.9, 0.2, 0.2, 0.8, 'piso'); }
  // ventanas con cornisa y premio afuera
  { const a = borde(T, 3, 0.5), b = borde(T, 9, 0.5); cornisa(o, a.x, 7, a.z, a.n, 4.4, 3); cornisa(o, b.x, 7, b.z, b.n, 4.4, 3); o.disco('tiempo', [a.x + a.n[0] * 1.8, 8.6, a.z + a.n[1] * 1.8]).disco('vida', [b.x + b.n[0] * 1.8, 8.6, b.z + b.n[1] * 1.8]); }
  o.riel('cadena', [P(150, 18.3, 6.6), P(130, 14, 8), P(100, 13, 7.4), P(70, 13.6, 6), P(45, 18.3, 4.9)]);
  o.puesto('suelo', [0, 1, 8], P(0, 14, 1), P(180, 14, 1), P(270, 24, 1), P(90, 13.8, 1), P(230, 18.3, 4.6), [3, 6, 55]).puesto('percha', P(150, 18.3, 6.4), P(300, 18.3, 4.6), [8, 6, 54]).puesto('aire', [1, 13, 14], [-14, 11, 36], [16, 11, 40]);
  o.ancla([1, 20, 17], [-14, 18, 40], [16, 18, 40]).disco('tiempo', [1, 10.6, 30], P(95, 18.5, 2.6)).disco('vida', P(150, 18.3, 7.8));
  return o.cierra().ruta([0, 1, 2], [-4, 1, 8], [-9, 1, 12.5], [-12.5, 2.8, 15.2], P(46, 18.3, 4.6), P(26, 18.3, 4.6), P(8, 18.3, 1), P(345, 18.3, 1), P(332, 18.3, 4.6), P(300, 18.3, 4.6), P(266, 18.3, 4.6), P(246, 18.3, 4.6), P(220, 18.3, 4.6), P(200, 18.3, 4.6), [8, 6, 53.6], [3.5, 6, 56.8]);
}

// ── HOLD YOUR HORSES ──
/** El caballo de madera, sobre su tablado con ruedas. Mira hacia `yaw`; el lomo queda a 11,6. */
function potro(o: Obra, x: number, z: number, yaw: number): void {
  const q = local(x, z, yaw), c = (ps: P3[], mat: Mat = 'viga'): void => { o.casco(ps.map(([lx, y, lz]) => q(lx, y, lz)), mat); };
  const caja = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: Mat = 'viga'): void => c([x0, x1].flatMap((a): P3[] => [[a, y0, z0], [a, y1, z0], [a, y0, z1], [a, y1, z1]]), mat);
  // el tablado, sus ejes y las cuatro ruedas de rayos
  caja(-2.9, 2.9, 1.9, 2.6, -5.6, 5.6, 'pieza'); caja(-2.4, 2.4, 1.6, 1.9, -5, 5);
  for (const lz of [-4, 4]) { caja(-3.3, 3.3, 2.3, 2.7 - 0.11, lz - 0.2, lz + 0.2);
    for (const s of [-1, 1]) { const p = (i: number, r: number): [number, number] => [2.5 + Math.cos((i / 10) * Math.PI * 2) * r, lz + Math.sin((i / 10) * Math.PI * 2) * r];
      for (let i = 0; i < 10; i++) c([s * 3.0, s * 3.45].flatMap((lx): P3[] => [p(i, 1.5), p(i + 1, 1.5), p(i + 1, 1.12), p(i, 1.12)].map(([y, w]): P3 => [lx, y, w])), 'muro');
      for (const i of [0, 5]) for (const k of [i, i + 2.5]) c([s * 3.05, s * 3.35].flatMap((lx): P3[] => [p(k + 0.35, 0.2), p(k - 0.35, 0.2), p(k + 0.12, 1.2), p(k - 0.12, 1.2)].map(([y, w]): P3 => [lx, y, w])), 'viga');
      caja(s * 2.95, s * 3.6, 2.15, 2.85, lz - 0.35, lz + 0.35, 'muro'); } }
  // el cuerpo, por cuadernas: [z, medio ancho, panza, lomo]
  const corte: [number, number, number, number][] = [[-5.2, 1.0, 8.8, 11.0], [-4.3, 2.1, 7.6, 11.8], [-2.6, 2.3, 7.3, 11.7], [0, 2.0, 7.4, 11.35], [2.6, 2.2, 7.1, 11.6], [4.2, 1.9, 7.5, 11.6], [5.2, 1.1, 8.5, 10.8]];
  const anillo = ([lz, w, a, b]: [number, number, number, number]): P3[] => [[-w, a + 1, lz], [w, a + 1, lz], [-w * 0.6, a, lz], [w * 0.6, a, lz], [-w, b - 0.9, lz], [w, b - 0.9, lz], [-w * 0.6, b, lz], [w * 0.6, b, lz]];
  for (let i = 0; i + 1 < corte.length; i++) c([...anillo(corte[i]), ...anillo(corte[i + 1])]);
  // el cuello, la cabeza de perfil, las orejas y el flequillo
  const tabla = (w0: number, a0: [number, number], b0: [number, number], w1: number, a1: [number, number], b1: [number, number], mat: Mat = 'viga'): void => c([[-w0, a0[0], a0[1]], [w0, a0[0], a0[1]], [-w0, b0[0], b0[1]], [w0, b0[0], b0[1]], [-w1, a1[0], a1[1]], [w1, a1[0], a1[1]], [-w1, b1[0], b1[1]], [w1, b1[0], b1[1]]], mat);
  tabla(1.25, [11.4, 2.6], [9.2, 5.1], 0.9, [13.8, 4.9], [12.2, 6.4]); tabla(0.9, [13.8, 4.9], [12.2, 6.4], 0.72, [15.8, 6.3], [14.0, 7.3]);
  tabla(0.85, [15.8, 6.3], [13.9, 7.0], 0.75, [14.6, 8.7], [13.0, 8.3]); tabla(0.75, [14.6, 8.7], [13.0, 8.3], 0.5, [12.9, 10.3], [12.1, 9.7]); tabla(0.55, [12.95, 10.25], [12.1, 9.7], 0.45, [12.45, 10.75], [12.0, 10.45], 'pieza'); // testuz, caña de la nariz y belfo
  tabla(0.6, [13.9, 7.0], [13.1, 7.3], 0.45, [13.0, 8.3], [12.3, 8.5]); // la quijada
  for (const s of [-1, 1]) c([[s * 0.25, 15.55, 6.2], [s * 0.78, 15.55, 6.2], [s * 0.3, 15.4, 6.9], [s * 0.72, 15.4, 6.9], [s * 0.66, 17.1, 6.15], [s * 0.45, 17.1, 6.15]], 'viga');
  // la cabezada: muserola, carrillera y frontalera
  tabla(0.84, [14.25, 8.75], [12.85, 8.35], 0.76, [13.85, 9.25], [12.55, 8.9], 'muro'); for (const s of [-1, 1]) c([[s * 0.72, 15.3, 6.6], [s * 0.95, 15.3, 6.6], [s * 0.72, 15.0, 7.0], [s * 0.95, 15.0, 7.0], [s * 0.7, 13.5, 8.6], [s * 0.88, 13.5, 8.6], [s * 0.7, 13.9, 8.8], [s * 0.88, 13.9, 8.8]], 'muro');
  // la crin, mechón sobre mechón, y el flequillo
  const nuca = (t: number): [number, number] => (t < 0.5 ? [11.4 + 4.8 * t, 2.6 + 4.6 * t] : [13.8 + 4 * (t - 0.5), 4.9 + 2.8 * (t - 0.5)]);
  for (let i = 0; i < 7; i++) { const [ya, za] = nuca(i / 7), [yb, zb] = nuca((i + 1) / 7); c([[-0.22, ya, za + 0.25], [0.22, ya, za + 0.25], [-0.22, yb, zb + 0.25], [0.22, yb, zb + 0.25], [-0.16, yb + 0.35, zb - 0.55], [0.16, yb + 0.35, zb - 0.55], [-0.1, ya - 0.55, za - 0.75], [0.1, ya - 0.55, za - 0.75]], 'pieza'); }
  c([[-0.22, 15.9, 6.3], [0.22, 15.9, 6.3], [-0.2, 15.5, 7.2], [0.2, 15.5, 7.2], [-0.12, 14.6, 8.2], [0.12, 14.6, 8.2], [-0.1, 15.0, 8.3], [0.1, 15.0, 8.3]], 'pieza');
  // la cola
  tabla(0.45, [11.1, -4.8], [10.3, -5.0], 0.6, [10.6, -6.5], [9.4, -6.0], 'pieza'); tabla(0.6, [10.6, -6.5], [9.4, -6.0], 0.9, [7.2, -7.3], [7.2, -6.0], 'pieza'); tabla(0.9, [7.2, -7.3], [7.2, -6.0], 0.2, [4.0, -6.7], [4.2, -6.2], 'pieza'); for (const s of [-1, 1]) tabla(0.3, [8, -7.3 + s * 0.1], [8, -6.8], 0.08, [4.9 + s * 0.5, -7.6 - s * 0.2], [5.1 + s * 0.5, -7.3], 'pieza');
  // la manta, la silla y los estribos
  caja(-2.45, 2.45, 10.2, 11.75, -1.3, 1.5, 'muro'); caja(-1.3, 1.3, 11.75, 11.95, -1.1, 1.2, 'pieza'); c([[-1, 11.9, 1.1], [1, 11.9, 1.1], [-1, 11.9, 1.6], [1, 11.9, 1.6], [-0.5, 12.6, 1.5], [0.5, 12.6, 1.5]], 'pieza');
  for (const s of [-1, 1]) { caja(s * 2.3, s * 2.55, 7.7, 10.3, -0.15, 0.25, 'pieza'); caja(s * 2.25, s * 2.75, 7.45, 7.7, -0.45, 0.55, 'muro'); }
  // las patas: atrás con su corvejón, adelante una apoyada y la otra levantada
  const pata = (ps: P3[], r: number[]): void => { for (let i = 0; i + 1 < ps.length; i++) tronco(o, q(...ps[i]), q(...ps[i + 1]), r[i], r[i + 1], 6, 'viga'); };
  const casco = (lx: number, y: number, lz: number): void => { tronco(o, q(lx, y, lz), q(lx, y + 0.85, lz - 0.1), 0.78, 0.52, 7, 'pieza'); };
  for (const s of [-1, 1]) { pata([[s * 1.4, 9.4, -3.5], [s * 1.55, 6.3, -3.0], [s * 1.55, 4.9, -4.3], [s * 1.55, 3.2, -3.8]], [1.25, 0.6, 0.55, 0.45]); casco(s * 1.55, 2.6, -3.65); }
  pata([[-1.35, 8.6, 3.5], [-1.45, 5.4, 3.6], [-1.45, 3.2, 3.55]], [1.0, 0.55, 0.45]); casco(-1.45, 2.6, 3.7);
  pata([[1.35, 8.6, 3.6], [1.5, 6.6, 5.5], [1.5, 4.5, 4.9]], [1.0, 0.6, 0.42]); tronco(o, q(1.5, 4.7, 4.9), q(1.5, 3.6, 4.5), 0.5, 0.75, 7, 'pieza');
}

function establo(): Obra {
  const o = new Obra('establo', 'pasillo'), E: P2[] = [[10, 4], [10, 8], [18, 8], [18, 17], [10, 17], [10, 19], [18, 19], [18, 28], [10, 28], [10, 30], [19, 30], [19, 52], [10, 52], [10, 54], [18, 54], [18, 63], [10, 63], [10, 68], [6, 72]];
  const T: P2[] = [[-7, 0], [7, 0], ...E, ...E.slice().reverse().map(([x, z]): P2 => [-x, z])], n = T.length; o.d.quiebra = true;
  const lado = (a: P2, b: P2): number => T.findIndex((p, i) => p[0] === a[0] && p[1] === a[1] && T[(i + 1) % n][0] === b[0] && T[(i + 1) % n][1] === b[1]);
  const vent: [number, number, number, number][] = [[lado([18, 8], [18, 17]), 9, 15, 5], [lado([-18, 28], [-18, 19]), 9, 15, 5], [lado([19, 30], [19, 52]), 12, 17, 12]];
  recinto(o, T, -1, 22, [[0, 1, 6.5], [lado([6, 72], [-6, 72]), 9, 14.5], ...vent]); o.d.entradas[0].p.y = 1; o.salida(0, 9, 72);
  // pilastras en cada esquina del peine: cierran el muro donde dobla
  for (const [x, z] of T) o.caja(x, -1, z, 2.1, 23, 2.1, 'muro');
  // piso y techo por paños
  for (const [y0, y1, mat] of [[-1, 1, 'piso'], [21, 22, 'muro']] as const) {
    placa(o, [[-7, 0], [7, 0], [10, 4], [-10, 4]], y0, y1, mat); placa(o, [[-10, 4], [10, 4], [10, 30], [-10, 30]], y0, y1, mat); placa(o, [[-19, 30], [19, 30], [19, 52], [-19, 52]], y0, y1, mat); placa(o, [[-10, 52], [10, 52], [10, 68], [6, 72], [-6, 72], [-10, 68]], y0, y1, mat);
    for (const s of [-1, 1]) for (const [a, b] of [[8, 17], [19, 28], [54, 63]] as const) placa(o, [[s * 10, a], [s * 18, a], [s * 18, b], [s * 10, b]], y0, y1, mat); }
  // la armadura del techo: tirantes, pendolón y tornapuntas
  for (const z of [6, 18, 29, 53, 65]) { o.caja(0, 17.6, z, 18.6, 0.8, 0.8, 'viga').caja(0, 18.4, z, 0.6, 2.6, 0.6, 'viga'); for (const s of [-1, 1]) { tronco(o, [s * 9.2, 14.6, z], [s * 5.4, 17.8, z], 0.35, 0.35, 4, 'viga'); tronco(o, [0, 18.6, z], [s * 6, 21.2, z], 0.3, 0.3, 4, 'viga'); } }
  o.caja(0, 19.4, 41, 36.6, 0.9, 0.9, 'viga'); for (const x of [-12, -4, 4, 12]) o.caja(x, 20.3, 41, 0.6, 0.8, 0.6, 'viga');
  // los altillos: oeste a 6, este a 9, sobre postes y vigas
  const altillo = (s: number, y: number, z0: number, z1: number, xi = 7.4, xf = 17.4): void => { o.losa((s * (xi + xf)) / 2, y, (z0 + z1) / 2, xf - xi, z1 - z0, 0.5, 'piso'); o.caja(s * (xi + 0.35), y - 1.1, (z0 + z1) / 2, 0.5, 0.6, z1 - z0, 'viga'); };
  altillo(-1, 6, 8, 29); altillo(1, 7.5, 8, 28); altillo(1, 9, 54, 66); altillo(-1, 6, 54, 63);
  for (const [s, y, zs] of [[-1, 6, [8.6, 18, 28.4, 54.6, 62.4]], [1, 7.5, [8.6, 18, 27.4]], [1, 9, [54.6, 63.4]]] as const) for (const z of zs) { o.prisma(s * 7.75, 1, z, 1, 1, 0.7, 0.7, 0.5, 'muro').caja(s * 7.75, 1.5, z, 0.55, y - 2.6, 0.55, 'viga'); tronco(o, [s * 7.9, y - 2.6, z], [s * 9.6, y - 0.8, z], 0.2, 0.2, 4, 'viga'); }
  // los boxes: tabique de tablas, media puerta abierta, pesebre con pasto y rastrillo
  const pesebre = (s: number, zm: number): void => { const x = (d: number): number => s * (17 - d);
    o.casco([zm - 2.6, zm + 2.6].flatMap((z): P3[] => [[x(0.1), 2.2, z], [x(1.2), 2.2, z], [x(0.1), 3.1, z], [x(1.9), 3.1, z]]), 'viga'); for (const dz of [-2.2, 2.2]) o.caja(x(0.65), 1, zm + dz, 0.7, 1.2, 0.35, 'viga');
    for (const [dz, k] of [[-1.7, 0.9], [-0.4, 1.15], [1, 0.8], [2, 0.6]] as const) o.casco([[x(0.15), 3.1, zm + dz - k], [x(1.7), 3.1, zm + dz - k * 0.6], [x(0.15), 3.1, zm + dz + k], [x(1.7), 3.1, zm + dz + k * 0.6], [x(0.3), 3.1 + k * 0.7, zm + dz - 0.2], [x(1), 3.1 + k * 0.5, zm + dz + 0.3]], 'piso');
    for (let k = -3; k <= 3; k++) tronco(o, [x(0.15), 3.9, zm + k * 0.75], [x(1.3), 5.3, zm + k * 0.75], 0.08, 0.08, 4, 'pieza'); o.caja(x(1.3), 5.2, zm, 0.16, 0.16, 5, 'viga'); };
  for (const s of [-1, 1]) for (const [a, b] of [[8, 17], [19, 28], [54, 63]] as const) { const zm = (a + b) / 2; pesebre(s, zm);
    for (const z of [a + 1.15, b - 1.15]) { o.caja(s * 13.7, 1, z, 6.6, 2.1, 0.3, 'viga').caja(s * 13.7, 3.1, z, 6.8, 0.25, 0.45, 'pieza').caja(s * 10.25, 1, z, 0.55, 3, 0.55, 'pieza').prisma(s * 10.25, 4, z, 0.55, 0.55, 0.15, 0.15, 0.6, 'pieza'); }
    o.girada(s * 9.55, 2.1, a + 2.4, 0.2, 2, 2.3, s * 35 * G, 0, 'viga'); }
  // herraduras en los pilares de entre boxes, monturas en su caballete y baldes
  const herradura = (x: number, y: number, z: number, s: number): void => { for (const [dz, dy, lz, ly] of [[-0.45, 0, 0.22, 0.9], [0.45, 0, 0.22, 0.9], [0, 0.8, 0.7, 0.24]] as const) o.caja(x - s * 0.08, y + dy, z + dz, 0.16, ly, lz, 'viga'); };
  for (const s of [-1, 1]) for (const z of [18, 29, 53]) herradura(s * 9, 3.2, z, s);
  const caballete = (x: number, z: number): void => { for (const dz of [-0.8, 0.8]) for (const k of [-1, 1]) tronco(o, [x + k * 0.6, 1, z + dz], [x, 2.2, z + dz], 0.13, 0.13, 4, 'viga'); o.caja(x, 2.1, z, 0.3, 0.3, 2.2, 'viga'); o.casco([z - 0.7, z + 0.7].flatMap((v, i): P3[] => [[x - 0.75, 1.9, v], [x + 0.75, 1.9, v], [x - 0.3, 2.65 + i * 0.25, v], [x + 0.3, 2.65 + i * 0.25, v]]), 'pieza'); };
  caballete(-12.8, 12.5); caballete(12.8, 58.5); caballete(-5.6, 27);
  const balde = (x: number, z: number): void => { tambor(o, x, z, 1, 2, 0.45, 8, 'viga', 0.62); tambor(o, x, z, 1.55, 1.75, 0.6, 8, 'muro', 0.63); };
  balde(11.4, 11); balde(-11.4, 25); balde(11.5, 57); balde(-8.3, 45);
  // el carro de pasto a la entrada
  { const q = local(3.4, 19, 25 * G); o.casco([q(-1.2, 2.2, -2.2), q(1.2, 2.2, -2.2), q(-1.2, 2.2, 2.2), q(1.2, 2.2, 2.2), q(-1.9, 3.4, -2.7), q(1.9, 3.4, -2.7), q(-1.9, 3.4, 2.7), q(1.9, 3.4, 2.7)], 'viga');
    o.casco([q(-1.7, 3.4, -2.4), q(1.7, 3.4, -2.4), q(-1.7, 3.4, 2.4), q(1.7, 3.4, 2.4), q(-0.6, 4.7, -0.9), q(0.7, 4.5, 0.6), q(0, 4.3, 1.4)], 'piso');
    for (const s of [-1, 1]) { for (let i = 0; i < 10; i++) { const p = (k: number, r: number): P2 => [2.15 + Math.cos((k / 10) * Math.PI * 2) * r, Math.sin((k / 10) * Math.PI * 2) * r]; o.casco([s * 1.75, s * 2.05].flatMap((lx) => [p(i, 1.15), p(i + 1, 1.15), p(i + 1, 0.85), p(i, 0.85)].map(([y, w]) => q(lx, y, w))), 'muro'); }
      o.casco([1.7, 2.1].flatMap((a) => [q(s * a, 2.0, -0.95), q(s * a, 2.3, -0.95), q(s * a, 2.0, 0.95), q(s * a, 2.3, 0.95)]), 'viga'); tronco(o, q(s * 0.9, 2.5, 2.5), q(s * 0.7, 1.15, 5.2), 0.15, 0.15, 5, 'viga'); }
    o.casco([q(-1.95, 2.0, -0.15), q(1.95, 2.0, -0.15), q(-1.95, 2.0, 0.15), q(1.95, 2.0, 0.15), q(-1.95, 2.3, -0.15), q(1.95, 2.3, -0.15), q(-1.95, 2.3, 0.15), q(1.95, 2.3, 0.15)], 'viga'); }
  // la herrería del fondo: fragua con campana, yunque y pileta
  { const x = -6.2, z = 68.3; o.caja(x, 1, z, 3.6, 1.6, 2.2, 'muro').caja(x, 2.6, z + 0.8, 3.6, 1.6, 0.6, 'muro').adorno('brasa', x, 2.6, z - 0.2, 2.2, 0.25, 1.1, 0, 'horno').prisma(x, 4.2, z + 0.1, 3.8, 2.6, 1.4, 1.2, 2.4, 'pieza', 0, 0.5).caja(x, 6.6, z + 0.6, 1.2, 12, 1.2, 'muro');
    o.prisma(-1.9, 1, 66, 1.3, 1, 0.9, 0.7, 0.8, 'viga').prisma(-1.9, 1.8, 66, 0.9, 0.6, 2.2, 0.8, 0.5, 'viga').casco([[-3, 2.3, 65.6], [-3, 2.3, 66.4], [-4.1, 2.15, 66], [-3, 1.95, 66]], 'viga');
    o.caja(6.3, 1, 68.2, 3.6, 1.3, 1.6, 'viga').caja(6.3, 2.3, 68.2, 3.8, 0.2, 1.8, 'pieza'); }
  // el coloso
  potro(o, 0, 41, Math.PI + 0.9);
  // los montones de pasto en los altillos y los rollos en el piso
  const monton = (x: number, y: number, z: number, r: number): void => { tambor(o, x, z, y, y + r * 0.55, r, 9, 'piso', r * 0.75); tambor(o, x, z, y + r * 0.55, y + r, r * 0.75, 9, 'piso', r * 0.2, 0.35); };
  monton(-15, 6, 11, 1.8); monton(-13.8, 6, 24.5, 1.4); monton(15, 7.5, 24, 1.9); monton(-15, 6, 60, 1.6); monton(15.3, 9, 61, 1.5);
  const rollo = (x: number, y: number, z: number, yaw: number, r = 1.15): void => { const q = local(x, z, yaw), aro = (lx: number, k: number): P3[] => Array.from({ length: 10 }, (_, i) => q(lx, y + r + Math.cos(((i + 0.5) / 10) * Math.PI * 2) * r * k, Math.sin(((i + 0.5) / 10) * Math.PI * 2) * r * k)); for (const [a, b, k0, k1] of [[-1.1, -0.8, 0.82, 1], [-0.8, 0.8, 1, 1], [0.8, 1.1, 1, 0.82]] as const) o.casco([...aro(a, k0), ...aro(b, k1)], 'piso'); };
  rollo(-3.4, 1, 54.5, 0.3); rollo(-4.6, 1, 57, 0.1, 1); rollo(14.5, 1, 33.5, 1.3, 1.3); rollo(14.8, 1, 50, 0.2);
  // el andamio del carpintero a los dos lados del caballo
  const poste = (x: number, z: number, y: number): void => { o.caja(x, 1, z, 0.45, y - 1.45, 0.45, 'viga'); };
  o.losa(-12.8, 8.5, 34, 10.4, 6, 0.45, 'piso'); o.losa(-13.6, 11, 45, 9.2, 10, 0.45, 'piso');
  for (const [x, z, y] of [[-8, 31.6, 8.5], [-8, 36.4, 8.5], [-9.8, 40.4, 11], [-9.8, 49.6, 11], [-16.5, 49.6, 11]] as const) poste(x, z, y);
  o.rampa(-10.4, 11, 45.6, -1.4, 11.8, 41.8, 2.4, 0.4, 'piso'); o.rampa(1.4, 11.8, 40.4, 11.4, 9, 43, 2.4, 0.4, 'piso');
  o.losa(12.8, 9, 47, 10.4, 14, 0.45, 'piso'); for (const [x, z] of [[11.1, 40.5], [11.1, 46], [8, 51.2]] as const) poste(x, z, 9);
  // el balcón de salida
  o.losa(0, 9, 68.6, 18.6, 5.4, 0.7, 'piso'); for (const x of [-8, -3, 3, 8]) deCostado(o, [[71.2, 6], [71.2, 8.3], [66.4, 8.3], [66.4, 7.9]], x - 0.3, x + 0.3, 'viga');
  // las escaleras de mano
  const escalera = (x: number, y0: number, z0: number, y1: number, z1: number): void => { o.rampa(x, y0, z0, x, y1, z1, 2.2, 0.35, 'piso'); for (const s of [-1, 1]) tronco(o, [x + s * 1.2, y0 + 0.15, z0], [x + s * 1.2, y1 + 0.15, z1], 0.16, 0.16, 4, 'viga'); };
  escalera(-6.2, 1, 9.5, 6, 18); escalera(6.2, 1, 9.5, 7.5, 21); escalera(6.2, 1, 52.5, 9, 63);
  // las ventanas tienen su cornisa del lado de afuera
  for (const [i, y] of [[lado([18, 8], [18, 17]), 9], [lado([-18, 28], [-18, 19]), 9]] as const) { const b = borde(T, i, 0.5); cornisa(o, b.x, y, b.z, b.n, 4, 3); o.disco(b.x > 0 ? 'tiempo' : 'vida', [b.x + b.n[0] * 1.8, y + 1.6, b.z + b.n[1] * 1.8]); }
  o.viento(-6, 1, 50, 3.6, 12.6, 3.6, 14);
  o.riel('cadena', [[8.6, 7.7, 24], [6.8, 9.4, 30], [11, 11.2, 37], [15, 9.2, 43]]);
  o.puesto('suelo', [0, 1, 8], [-5, 1, 24], [-13, 1, 40], [12, 1, 45], [0, 1, 60], [-13, 6, 21], [13, 7.5, 14], [14, 9, 50]).puesto('percha', [0, 11.95, 41], [-13, 11, 47], [-12.5, 6, 57]).puesto('aire', [0, 15, 14], [-6, 15, 56], [12, 15, 36]);
  o.ancla([0, 17, 12], [10, 17, 34], [-6, 17, 58]).disco('tiempo', [-6, 12.6, 50], [0, 13.6, 41]).disco('vida', [-15.5, 2, 47]);
  return o.ruta([0, 1, 2], [-3, 1, 6], [-6.2, 1, 9.5], [-6.2, 6, 17.8], [-9, 6, 20], [-8.2, 6, 27.5], [-9.4, 8.5, 32.4], [-13, 8.5, 36], [-13, 11, 42], [-10, 11, 45.6], [-1, 11.95, 41.6], [2, 11.8, 40.5], [11.6, 9, 43], [13.5, 9, 50], [9, 9, 55], [8.6, 9, 64], [3, 9, 68], [0, 9, 70.8]);
}

// ── GRAVE MISTAKE ──
/** Arcada: rellena entre el arco (elipse de a a b, con arranque y clave) y una tapa recta. `g` es el espesor. */
function arcada(o: Obra, a: P2, b: P2, arranque: number, clave: number, tapa: number, g: number, n = 6, mat: Mat = 'pieza'): void {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), m: P2 = [(-dz / l) * (g / 2), (dx / l) * (g / 2)];
  const p = (k: number): [number, number] => { const u = Math.PI * (k / n); return [(1 - Math.cos(u)) / 2, arranque + Math.sin(u) * (clave - arranque)]; };
  for (let k = 0; k < n; k++) o.casco([p(k), p(k + 1)].flatMap(([f, y]) => [-1, 1].flatMap((s): P3[] => [[a[0] + dx * f + m[0] * s, y, a[1] + dz * f + m[1] * s], [a[0] + dx * f + m[0] * s, tapa, a[1] + dz * f + m[1] * s]])), mat);
}
/** Sarcófago con planta de ataúd. Abierto: el hueco de verdad y la tapa corrida, apoyada contra el costado `s`. */
function sarcofago(o: Obra, x: number, y: number, z: number, yaw: number, abierto = false, s = 1): void {
  const q = local(x, z, yaw), hex = (k: number, e = 0): P2[] => [[-0.75 * k - e, -2.7 - e], [0.75 * k + e, -2.7 - e], [1.2 * k + e, 0.9], [0.8 * k + e, 2.7 + e], [-0.8 * k - e, 2.7 + e], [-1.2 * k - e, 0.9]];
  const capa = (a: P2[], ya: number, b: P2[], yb: number, mat: Mat): void => { o.casco([...a.map(([u, v]) => q(u, y + ya, v)), ...b.map(([u, v]) => q(u, y + yb, v))], mat); };
  capa(hex(1, 0.3), -0.05, hex(1, 0.2), 0.35, 'muro');
  if (!abierto) {
    capa(hex(0.92), 0.3, hex(1), 1.5, 'pieza'); capa(hex(1, 0.18), 1.5, hex(1, 0.18), 1.72, 'muro'); capa(hex(1, 0.05), 1.72, hex(0.6, -0.2), 2.05, 'pieza');
    capa([[-0.13, -2], [0.13, -2], [0.13, 2.1], [-0.13, 2.1]], 2, [[-0.1, -2], [0.1, -2], [0.1, 2.1], [-0.1, 2.1]], 2.13, 'viga'); capa([[-0.5, 0.75], [0.5, 0.75], [0.5, 1.05], [-0.5, 1.05]], 2, [[-0.5, 0.75], [0.5, 0.75], [0.5, 1.05], [-0.5, 1.05]], 2.11, 'viga');
  } else {
    const f = hex(1.25), d = hex(1, -0.02); capa(d, 0.3, d, 0.5, 'viga');
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, p: P2[] = [f[i], f[j], [d[j][0], d[j][1] * 0.94], [d[i][0], d[i][1] * 0.94]]; capa(p, 0.3, p, 1.75, 'pieza'); }
    // la tapa, de canto en el piso y recostada
    const t = (u: number, v: number, e: number): P3 => q(s * (3.5 - (u + 1.3) * 0.72 + e * 0.7), y - 0.02 + (u + 1.3) * 0.75 + e * 0.72, v + 0.5); o.casco(hex(1.05, 0.1).flatMap(([u, v]) => [t(u, v, 0), t(u, v, 0.3)]), 'muro'); o.casco(hex(0.65, 0).flatMap(([u, v]) => [t(u, v * 0.85, 0.28), t(u, v * 0.85, 0.45)]), 'pieza');
  }
}
/** El rey de piedra, acostado a lo largo de X con la cabeza al oeste. `y` es la cara de la tumba. */
function yacente(o: Obra, y: number, z: number): void {
  const c = (ps: P3[], mat: Mat = 'pieza'): void => { o.casco(ps.map(([a, b, d]): P3 => [a, y + b, z + d]), mat); };
  const corte = ([x, w, h, b]: number[]): P3[] => [-1, 1].flatMap((s): P3[] => [[x, b, s * w], [x, b + (h - b) * 0.5, s * w], [x, b + (h - b) * 0.84, s * w * 0.68], [x, h, s * w * 0.28]]);
  const piel = (l: number[][], mat: Mat = 'pieza'): void => { for (let i = 0; i + 1 < l.length; i++) c([...corte(l[i]), ...corte(l[i + 1])], mat); };
  // el almohadón, con sus borlas
  c([[-9.3, 0.35, -2.7], [-9.3, 0.35, 2.7], [-5.1, 0.35, -2.7], [-5.1, 0.35, 2.7], [-9, -0.05, -2.4], [-9, -0.05, 2.4], [-5.4, -0.05, -2.4], [-5.4, -0.05, 2.4], [-8.8, 0.9, -2.2], [-8.8, 0.9, 2.2], [-5.7, 0.75, -2.2], [-5.7, 0.75, 2.2]], 'piso');
  // cuerpo: hombros, pecho, cintura, rodillas y el ruedo de la túnica
  piel([[-4.9, 1.5, 1.9, -0.05], [-4.0, 2.75, 2.3, -0.05], [-2.0, 2.75, 2.95, -0.05], [0.6, 2.2, 2.35, -0.05], [2.4, 2.35, 2.3, -0.05], [4.8, 2.15, 2.55, -0.05], [7.6, 1.85, 1.75, -0.05]]);
  c([[7.4, -0.05, -2.1], [7.4, -0.05, 2.1], [7.9, -0.05, -2.1], [7.9, -0.05, 2.1], [7.4, 1.1, -2], [7.4, 1.1, 2], [7.9, 1.1, -2], [7.9, 1.1, 2], [7.4, 1.95, -0.9], [7.4, 1.95, 0.9], [7.9, 1.95, -0.9], [7.9, 1.95, 0.9]], 'muro');
  // el cinturón y los pliegues que caen
  piel([[0.35, 2.32, 2.5, -0.05], [0.95, 2.32, 2.48, -0.05]], 'viga');
  for (const s of [-1, 1]) for (const [d, h] of [[0.28, 1], [0.7, 0.86]] as const) c([[1, 2.2 * h, s * d * 2], [2.5, 2.42 * h, s * d * 2.35], [4.8, 2.72 * h, s * d * 2.15], [7.5, 1.9 * h, s * d * 1.9], [1, 1.9 * h, s * d * 2 - 0.16], [1, 1.9 * h, s * d * 2 + 0.16], [7.5, 1.5 * h, s * d * 1.9 - 0.22], [7.5, 1.5 * h, s * d * 1.9 + 0.22]]);
  // los pies, contra su zócalo
  for (const s of [-1, 1]) c([[7.8, -0.05, s * 0.25], [7.8, -0.05, s * 1.4], [9, -0.05, s * 0.3], [9, -0.05, s * 1.5], [7.8, 1.2, s * 0.35], [7.8, 1.2, s * 1.35], [8.6, 2.75, s * 0.55], [8.6, 2.75, s * 1.35], [9, 2.7, s * 0.55], [9, 2.7, s * 1.35]], 'viga');
  c([[8.95, -0.05, -2.3], [8.95, -0.05, 2.3], [9.65, -0.05, -2.3], [9.65, -0.05, 2.3], [8.95, 2.1, -2.3], [8.95, 2.1, 2.3], [9.65, 2.1, -2.3], [9.65, 2.1, 2.3], [8.95, 2.7, -1.2], [8.95, 2.7, 1.2], [9.65, 2.7, -1.2], [9.65, 2.7, 1.2]], 'muro');
  // cuello, cabeza de perfil: mentón, pómulos, frente; nariz, cejas y barba
  piel([[-5.7, 0.8, 2.2, 0.7], [-4.7, 1.2, 2.1, 0.3]]); piel([[-5.3, 0.62, 2.75, 1.2], [-5.9, 1.1, 3.15, 0.85], [-6.9, 1.25, 3.25, 0.75], [-7.8, 1.2, 3.05, 0.75], [-8.2, 0.95, 2.7, 0.9]]);
  c([[-5.95, 3.1, -0.3], [-5.95, 3.1, 0.3], [-6.0, 3.95, -0.15], [-6.0, 3.95, 0.15], [-6.85, 3.2, -0.14], [-6.85, 3.2, 0.14]]); c([[-6.8, 3.0, -0.8], [-6.8, 3.0, 0.8], [-7.1, 3.0, -0.8], [-7.1, 3.0, 0.8], [-6.85, 3.36, -0.5], [-6.85, 3.36, 0.5], [-7.1, 3.36, -0.5], [-7.1, 3.36, 0.5]]);
  c([[-5.75, 3.12, -0.62], [-5.75, 3.12, 0.62], [-5.6, 1.6, -0.95], [-5.6, 1.6, 0.95], [-4.4, 3.45, -0.55], [-4.4, 3.45, 0.55], [-4.4, 2.1, -0.8], [-4.4, 2.1, 0.8], [-3.0, 2.98, -0.12], [-3.0, 2.98, 0.12], [-3.2, 2.6, -0.2], [-3.2, 2.6, 0.2]], 'muro');
  // la corona
  const eje: P3 = [-7.6, y + 1.95, z]; tronco(o, eje, [-8.35, y + 1.95, z], 1.42, 1.5, 10, 'viga');
  for (let i = 0; i < 6; i++) { const u = (i / 6) * Math.PI * 2 + Math.PI / 2, a = (r: number, d: number, x: number): P3 => [x, 1.95 + Math.sin(u + d) * r, Math.cos(u + d) * r]; c([a(1.44, -0.34, -8.3), a(1.44, 0.34, -8.3), a(1.12, -0.34, -8.3), a(1.12, 0.34, -8.3), a(1.6, 0, -9.35), a(1.5, 0, -9.35)], 'viga'); }
  // brazos plegados y manos juntas
  for (const s of [-1, 1]) { const p = (x: number, b: number, d: number): P3 => [x, y + b, z + s * d]; tronco(o, p(-3.7, 1.35, 2.5), p(-0.2, 1.0, 2.85), 0.95, 0.72, 7); tronco(o, p(-0.3, 1.05, 2.8), p(-1.5, 3.35, 0.45), 0.85, 0.5, 7);
    c([[-1.1, 3.0, s * 0.02], [-1.1, 3.0, s * 0.5], [-1.9, 3.0, s * 0.02], [-1.9, 3.0, s * 0.5], [-1.35, 3.8, s * 0.02], [-1.35, 3.8, s * 0.55], [-2.3, 3.65, s * 0.02], [-2.3, 3.65, s * 0.55], [-2.1, 4.55, s * 0.02], [-2.1, 4.55, s * 0.3], [-2.65, 4.4, s * 0.02], [-2.65, 4.4, s * 0.3]], 'muro'); }
  // la espada, a su lado
  c([[-2.6, 0.1, -3.75], [-2.6, 0.1, -3.05], [-2.6, 0.3, -3.4], [-2.6, -0.04, -3.4], [6, 0.1, -3.7], [6, 0.1, -3.1], [6, 0.26, -3.4], [6, -0.04, -3.4], [7.4, 0.02, -3.4]], 'viga'); c([-3, -2.55].flatMap((x): P3[] => [[x, -0.04, -4.1], [x, 0.4, -4.1], [x, -0.04, -2.75], [x, 0.4, -2.75]]), 'muro'); tronco(o, [-4.4, y + 0.2, z - 3.4], [-2.9, y + 0.2, z - 3.4], 0.2, 0.2, 6, 'viga'); tronco(o, [-4.85, y + 0.25, z - 3.4], [-4.35, y + 0.25, z - 3.4], 0.2, 0.36, 6, 'muro');
}
/** La cripta real: la planta es un ataúd. La escalera se hunde hasta la tumba del rey, atravesada en la nave, y vuelve a subir hasta la puerta de la cabecera. */
function cripta(): Obra {
  const o = new Obra('cripta', 'sala'), T: P2[] = [[-8, 0], [8, 0], [25, 42], [11, 62], [-11, 62], [-25, 42]], H = 24, F = -5; o.d.entradas[0].p.y = 1; o.salida(0, 6, 62);
  recinto(o, T, -6, H, [[0, 1, 6.5], [3, 6, 11.5], [1, 11, 18, 7], [5, 11, 18, 7]]); losa(o, T, [0, 34], F, 1); losa(o, T, [0, 34], H, 1, 0.42);
  const w = (z: number): number => (z <= 42 ? 8 + (17 * z) / 42 : 25 - (14 * (z - 42)) / 20), en = (z: number): number => w(z) - 6.5;
  placa(o, [[-7.9, 0.1], [7.9, 0.1], [w(10), 10], [-w(10), 10]], F - 0.2, 1, 'piso');
  for (const s of [-1, 1]) { placa(o, [[s * en(10), 10], [s * w(10), 10], [s * 24.8, 42], [s * en(42), 42]], F - 0.2, 1, 'piso'); placa(o, [[s * en(42), 42], [s * 24.8, 42], [s * w(44), 44], [s * en(42), 44]], F - 0.2, 1, 'piso'); placa(o, [[s * 5, 44], [s * w(44), 44], [s * 11, 61.8], [s * 5, 61.8]], F - 0.2, 1, 'piso'); }
  // la escalera que baja y la que sube, peldaño por peldaño
  for (let k = 0; k < 14; k++) { const a = 10 + (k * 9.8) / 14, b = a + 0.7, y = 1 - ((k + 1) * 6) / 14; if (k < 13) placa(o, [[-en(a) - 0.05, a], [en(a) + 0.05, a], [en(b) + 0.05, b], [-en(b) - 0.05, b]], F - 0.1, y, 'pieza'); }
  o.casco([[10, 1], [19.8, F]].flatMap(([z, y]) => [-1, 1].flatMap((s): P3[] => [[s * en(z), y, z], [s * en(z), y - 0.4, z]])), 'invisible');
  for (let k = 0; k < 26; k++) { const l = 17.6 / 26, a = 40 + k * l, y = F + (k * 11) / 26; if (k) o.caja(0, k > 13 ? y - 2.4 : F - 0.1, a + l / 2, 10, k > 13 ? 2.4 : y - F + 0.1, l, 'pieza'); }
  o.caja(0, F - 0.1, 54, 9.9, 6.1, 15, 'muro'); o.rampa(0, F, 40, 0, 6, 57.6, 10, 0.4, 'invisible');
  // el rellano de la puerta y las dos galerías sobre arcos bajos
  placa(o, [[-14.1, 57.5], [14.1, 57.5], [11, 61.9], [-11, 61.9]], 5, 6, 'piso');
  for (const s of [-1, 1]) {
    placa(o, [[s * 24.8, 42], [s * 14, 57.5], [s * 7.4, 57.5], [s * 20.5, 38.9], [s * 23.6, 38.9]], 5.2, 6, 'piso');
    const p = (t: number): P2 => [s * (20.95 - 0.573 * t), 39.2 + 0.82 * t], yaw = Math.atan2(-s * 0.573, 0.82), ts = [0.4, 7.4, 14.4, 21.4];
    for (const t of ts) { const [x, z] = p(t); o.girada(x, 3.1, z, 1, 4.3, 1, yaw, 0, 'pieza').girada(x, 1.2, z, 1.4, 0.5, 1.4, yaw, 0, 'muro').girada(x, 3.1, z, 1.3, 0.3, 1.3, yaw, 0, 'muro'); }
    for (let i = 0; i < 3; i++) arcada(o, p(ts[i] + 0.4), p(ts[i + 1] - 0.4), 3.2, 4.8, 5.25, 0.8);
    // los nichos: un sarcófago por arco, contra el muro
    for (const t of [10.9, 17.9]) { const [x, z] = p(t); sarcofago(o, x + s * 2.0, 1, z + 1.4, yaw); }
    { const [x, z] = p(12); o.girada(x + s * 2.95, 9, z + 2.06, 0.5, 4, 11, yaw, 0, 'correr'); }
    // sarcófagos sobre ménsulas, cada vez más altos, en el muro largo
    const ym = Math.atan2(s * 0.375, 0.927); for (const [z, y] of [[15.8, 3.6], [25.2, 5.4]] as const) { const q = local(s * w(z), z, ym), r = (lx: number, b: number, lz: number): P3 => q(-s * lx, b, lz);
      o.casco([-3.4, 3.4].flatMap((v) => [r(0.9, y, v), r(4.9, y, v), r(0.9, y - 0.5, v), r(4.9, y - 0.5, v)]), 'piso'); for (const v of [-2.4, 2.4]) o.casco([-0.4, 0.4].flatMap((e) => [r(0.9, y - 0.45, v + e), r(4.6, y - 0.45, v + e), r(4.6, y - 0.75, v + e), r(0.9, y - 1.9, v + e)]), 'pieza');
      const [a, , b] = r(2.5, 0, 0); sarcofago(o, a, y, b, ym); }
    for (const z of [11, 31, 42]) o.girada(s * (w(z) - 1.3), (1 + 9.6) / 2, z, 1.6, 8.7, 1.6, 0, 0, 'muro').girada(s * (w(z) - 1.5), 9.5, z, 2.4, 0.7, 2, 0, 0, 'pieza');
    // braseros al pie de la subida
    o.prisma(s * 6.4, 1, 45.4, 1.2, 1.2, 0.7, 0.7, 1.3, 'viga').prisma(s * 6.4, 2.3, 45.4, 0.8, 0.8, 1.5, 1.5, 0.6, 'viga').adorno('brasa', s * 6.4, 2.9, 45.4, 1.1, 0.35, 1.1);
    const b = borde(T, s > 0 ? 1 : 5, 0.5); cornisa(o, b.x, 11, b.z, b.n, 5, 3.2); o.disco(s > 0 ? 'tiempo' : 'vida', [b.x + b.n[0] * 1.8, 12.4, b.z + b.n[1] * 1.8]);
  }
  for (const z of [11, 31, 42]) arcada(o, [-w(z) + 1.6, z], [w(z) - 1.6, z], 9.8, 19.2, 23.1, 1.4, 10);
  // el puente de arcos bajos: de nave a nave, por encima de la bajada
  placa(o, [[-en(22.2) - 0.1, 22.2], [en(22.2) + 0.1, 22.2], [en(24.8) + 0.1, 24.8], [-en(24.8) - 0.1, 24.8]], 0.2, 1, 'piso');
  for (const s of [-1, 1]) o.caja(s * 3.8, F - 0.05, 23.5, 1.2, 5.3, 2.4, 'pieza').caja(s * 3.8, F - 0.05, 23.5, 1.7, 0.5, 2.9, 'muro').caja(s * 3.8, -2.5, 23.5, 1.5, 0.35, 2.7, 'muro');
  for (const [a, b] of [[-10.9, -4.3], [-3.3, 3.3], [4.3, 10.9]]) arcada(o, [a, 23.5], [b, 23.5], -2.2, -0.35, 0.25, 2.3);
  // la tumba, con su arquería ciega, y el rey
  o.caja(0, F - 0.05, 32, 20.4, 0.75, 8.8, 'muro').caja(0, F + 0.7, 32, 19, 5.8, 7.6, 'muro').caja(0, 1.45, 32, 20, 0.55, 8.4, 'pieza');
  for (const s of [-1, 1]) { const z = 32 + s * 3.8; for (let i = 0; i <= 5; i++) o.caja(-9 + i * 3.6, F + 0.65, z + s * 0.1, 0.7, 5.85, 0.5, 'pieza');
    for (let i = 0; i < 5; i++) { const x = -7.2 + i * 3.6; deFrente(o, [[x - 1, -4], [x + 1, -4], [x + 1, -0.6], [x, 0.7], [x - 1, -0.6]], z - s * 0.1, z + s * 0.12, 'viga'); } }
  yacente(o, 2, 32);
  // la lámpara de velas, colgada del arco
  tambor(o, 0, 31, 12.4, 12.9, 2.6, 10, 'viga'); for (let i = 0; i < 6; i++) { const u = (i / 6) * Math.PI * 2, x = Math.sin(u) * 2.1, z = 31 + Math.cos(u) * 2.1; o.prisma(x, 12.85, z, 0.35, 0.35, 0.3, 0.3, 0.7, 'pieza').adorno('brasa', x, 13.55, z, 0.2, 0.25, 0.2); } for (const x of [-1.3, 1.3]) o.adorno('cadena', x, 12.9, 31, 0, 6.3, 0);
  // el que está abierto, atrás de la tumba: adentro queda algo
  sarcofago(o, -11, F, 40.4, 0.35, true, 1); o.disco('vida', [-11, F + 1.5, 40.6]);
  o.viento(11, F, 40.6, 4, 9, 4, 14).riel('cadena', [[14.6, 5.5, 28.6], [12.6, 7.4, 33], [6, 8.4, 37], [-6, 8.4, 37], [-14, 7.6, 40], [-17.4, 6.4, 45]]);
  o.puesto('suelo', [-5, 1, 7], [-14, 1, 27], [14, 1, 27], [0, F, 25.9], [4, F, 38.6], [0, 6, 59.4], [-9, 1, 49]).puesto('percha', [18, 6, 45], [-18, 6, 45], [0, 1, 23.5]).puesto('aire', [-8, 12, 24], [8, 12, 38], [0, 13, 50]);
  o.ancla([0, 11.6, 31], [-10, 17, 43.6], [10, 17, 43.6]).disco('tiempo', [2.4, 6, 32]);
  return o.cierra().ruta([0, 1, 2], [0, 1, 9.4], [0, F, 20.6], [0, F, 25.8], [9.4, F, 26], [12.2, F, 31], [10.4, F, 37.6], [1, F, 38.8], [0, 1, 49.6], [0, 6, 58.4], [0, 6, 60.6]);
}

// ── LOOSE CHANGE ──
/** Moneda suelta: centro, hacia dónde mira la cara, radio y canto. */
function moneda(o: Obra, c: P3, n: P3, r: number, g: number, relieve = true): void {
  const l = Math.hypot(...n), k = (d: number): P3 => [c[0] + (n[0] / l) * d, c[1] + (n[1] / l) * d, c[2] + (n[2] / l) * d]; tronco(o, k(-g / 2), k(g / 2), r, r, 12, 'viga'); if (relieve) tronco(o, k(-g / 2 - 0.07), k(g / 2 + 0.07), r * 0.34, r * 0.34, 4, 'pieza');
}
/** Pila de monedas gigantes, torcida: cada una corrida un poco de la de abajo. La última lleva su acuñación. */
function pila(o: Obra, x: number, z: number, y: number, r: number, semilla: number, y0 = 1): void {
  const n = Math.max(1, Math.round((y - y0) / 0.78)), g = (y - y0) / n, d = [0.2, -0.26, 0.1, 0.3, -0.14, -0.3, 0.24, -0.08, 0.16, -0.22, 0.05];
  // canto biselado: entre moneda y moneda queda la ranura
  const canto = (cx: number, cz: number, a: number, b: number, k: number, giro: number): void => { o.casco(([[a, 0.94], [a + 0.1, 1], [b - 0.1, 1], [b, 0.94]] as const).flatMap(([h, f]) => Array.from({ length: 12 }, (_, i): P3 => { const u = (i / 12) * Math.PI * 2 + giro; return [cx + Math.sin(u) * k * f, h, cz + Math.cos(u) * k * f]; })), 'viga'); };
  for (let i = 0; i < n; i++) { const f = i === n - 1 ? 0 : 1, a = d[(i + semilla) % 11] * 0.7 * f, b = d[(i * 3 + semilla * 2 + 4) % 11] * 0.7 * f; canto(x + a, z + b, y0 + i * g - 0.02, y0 + (i + 1) * g - (i === n - 1 ? 0.12 : 0), r + d[(i + semilla * 5) % 11] * 0.4 * f, i * 0.21); }
  tambor(o, x, z, y - 0.14, y, r * 0.74, 12, 'viga'); tambor(o, x, z, y - 0.1, y + 0.04, r * 0.32, 4, 'pieza');
}
/** El cofre abierto: caja hueca con flejes, tapa de medio cañón echada para atrás y el montón que rebalsa. */
function cofre(o: Obra, z0: number, z1: number, y: number): void {
  const W = 5.4, A = 4.4, D = z1 - z0;
  o.caja(0, y - 0.05, (z0 + z1) / 2, 2 * W, 0.6, D, 'viga').caja(0, y + 0.5, z0 + 0.35, 2 * W, A - 0.5, 0.7, 'muro').caja(0, y + 0.5, z1 - 0.35, 2 * W, A - 0.5, 0.7, 'muro'); for (const s of [-1, 1]) o.caja(s * (W - 0.35), y + 0.5, (z0 + z1) / 2, 0.7, A - 0.5, D - 1.4, 'muro');
  for (const x of [-W + 0.35, -1.95, 1.95, W - 0.35]) o.caja(x, y - 0.05, z0 - 0.02, 0.8, A + 0.12, 0.3, 'viga'); for (const s of [-1, 1]) for (const z of [z0 + 0.35, z1 - 0.35]) o.caja(s * (W + 0.02), y - 0.05, z, 0.3, A + 0.12, 0.8, 'viga');
  // la chapa de la cerradura y su aldaba
  deFrente(o, [[-1.05, y + A - 0.1], [1.05, y + A - 0.1], [1.05, y + A - 1.5], [0, y + A - 2.3], [-1.05, y + A - 1.5]], z0 - 0.3, z0 + 0.1, 'pieza'); o.caja(0, y + A - 1.5, z0 - 0.4, 0.34, 0.8, 0.2, 'viga');
  // la tapa, girada sobre la bisagra de atrás
  const t = 106 * G, gira = (a: number, b: number): P2 => [z1 - a * Math.cos(t) + b * Math.sin(t), y + A + a * Math.sin(t) + b * Math.cos(t)], arco = (k: number, r: number): P2 => { const u = Math.PI * (k / 6); return gira(D / 2 - Math.cos(u) * (D / 2) * r, Math.sin(u) * 2.4 * r); };
  for (let k = 0; k < 6; k++) { deCostado(o, [arco(k, 0.88), arco(k, 1), arco(k + 1, 1), arco(k + 1, 0.88)], -W, W, 'muro'); for (const x of [-W + 0.35, -1.95, 1.95, W - 0.35]) deCostado(o, [arco(k, 0.95), arco(k, 1.06), arco(k + 1, 1.06), arco(k + 1, 0.95)], x - 0.4, x + 0.4, 'viga'); }
  for (const s of [-1, 1]) deCostado(o, [0, 1, 2, 3, 4, 5, 6].map((k) => arco(k, 0.97)), s * (W - 0.5), s * (W - 0.05), 'muro'); for (const x of [-3.6, 3.6]) tronco(o, [x - 0.7, y + A, z1 + 0.1], [x + 0.7, y + A, z1 + 0.1], 0.35, 0.35, 8, 'viga');
  // el montón: un lecho y monedas tiradas encima, cada una para su lado
  const c = (z0 + z1) / 2; o.casco([[-4.75, y + 3.4, z0 + 0.65], [4.75, y + 3.4, z0 + 0.65], [-4.75, y + 3.4, z1 - 0.65], [4.75, y + 3.4, z1 - 0.65], [-4.75, y + 0.5, z0 + 0.65], [4.75, y + 0.5, z0 + 0.65], [-4.75, y + 0.5, z1 - 0.65], [4.75, y + 0.5, z1 - 0.65], [-2.4, y + 4.9, c + 0.2], [2.2, y + 5.1, c + 0.5], [0, y + 4.8, c - 0.8]], 'viga');
  for (const [dx, dy, dz, nx, nz, r] of [[-3.3, 4.35, -0.9, -0.35, -0.3, 1.15], [-1.2, 4.75, -1.2, -0.1, -0.45, 1.2], [1.3, 4.8, -1.1, 0.2, -0.4, 1.25], [3.4, 4.4, -0.6, 0.45, -0.2, 1.15], [-2.7, 4.85, 1, -0.3, 0.2, 1.2], [0.1, 5.15, 0.5, 0.05, 0.05, 1.35], [2.6, 5.0, 1.1, 0.25, 0.2, 1.2]]) moneda(o, [dx, y + dy, c + dz], [nx, 1, nz], r, 0.36);
}
/** La cámara del tesoro: un pozo redondo con contrafuertes. Se sube por las pilas de monedas hasta la puerta de bóveda, que alguien dejó abierta. */
function tesoreria(): Obra {
  const R = 19, H = 34, N = 16, Y = 16, o = new Obra('tesoreria', 'pozo'), P = (u: number, r: number, y = 0): P3 => [-Math.sin(u * G) * r, y, R - Math.cos(u * G) * r], T = Array.from({ length: N }, (_, k): P2 => { const [x, , z] = P(-11.25 + k * 22.5, R / Math.cos(11.25 * G)); return [x, z]; });
  o.d.entradas[0].p.y = 1; o.salida(0, Y, 2 * R); recinto(o, T, 0, H, [[0, 1, 6.5], [8, Y, Y + 5.5], ...[2, 5, 11, 14].map((k): [number, number, number, number] => [k, 20, 27.5, 4.4])]); losa(o, T, [0, R], 1, 1); losa(o, T, [0, R], H, 1, 0.52);
  // los contrafuertes, escalonados, con su remate en pendiente
  const pie = (u: number, r0: number, r1: number, m: number, y0: number, y1: number, y1b: number, mat: Mat): void => { const a = u * G, k = (r: number, e: number, y: number): P3 => { const p = P(u, r, y); return [p[0] + Math.cos(a) * e, y, p[2] - Math.sin(a) * e]; }; o.casco([-m, m].flatMap((e) => [k(r0, e, y0), k(r1, e, y0), k(r0, e, y1), k(r1, e, y1b)]), mat); };
  for (const u of [33.75, 78.75, 101.25, 146.25, 213.75, 258.75, 281.25, 326.25]) { pie(u, 15.7, 19, 1.15, 0.9, 1.9, 1.9, 'pieza'); pie(u, 16.1, 19, 0.9, 1.8, 11.6, 13, 'muro'); pie(u, 17.1, 19, 0.8, 11.5, 24.4, 25.6, 'muro'); pie(u, 17.8, 19, 0.7, 24, H - 0.9, H - 0.9, 'muro'); }
  cofre(o, 11, 17, 1);
  // la escalera de fortunas: por el este hasta la puerta; por el oeste, la otra mitad desde la galería
  const s1 = P(318, 13.2), s2 = P(293, 12.6), s3 = P(268, 12.6), s4 = P(244, 12.6), s5: P3 = [5.3, 0, 26.3], a1 = P(118, 11.2);
  pila(o, s1[0], s1[2], 3.4, 2.4, 1); pila(o, s2[0], s2[2], 6, 2.5, 4); pila(o, s3[0], s3[2], 8.6, 2.4, 7); pila(o, s4[0], s4[2], 11.1, 2.5, 2); pila(o, s5[0], s5[2], 13.6, 2.3, 5); pila(o, a1[0], a1[2], 10.4, 2.4, 8); pila(o, -5.3, 26.3, 13.3, 2.2, 3);
  // el vuelto: monedas caídas por el piso, un rollo que se desparramó y dos apoyadas contra los contrafuertes
  pila(o, -3.4, 8.6, 2.6, 1.5, 6); pila(o, 2.6, 8.9, 1.9, 1.4, 9); pila(o, 0.6, 25.8, 2.8, 1.6, 2); pila(o, 14.6, 28.6, 3.4, 1.4, 6);
  for (let i = 0; i < 7; i++) { const u = 22 - i * 1.2, f = (20 + i * 9.5) * G, [x, , z] = P(46 + i * 7.2 - u * 0.02, 12.4), r = 1.5, [nx, , nz] = [P(46 + i * 7.2 - 90, 1)[0], 0, P(46 + i * 7.2 - 90, 1)[2] - R]; moneda(o, [x, 1 + r * Math.cos(f) + 0.19 * Math.sin(f) - 0.03, z], [nx * Math.cos(f), Math.sin(f), nz * Math.cos(f)], r, 0.38); }
  for (const [u, r] of [[326.25, 2.1], [146.25, 2.4]] as const) { const p = P(u, 14.75), n = P(u, 1); moneda(o, [p[0], 0.98 + r * 0.97, p[2]], [-n[0] * 0.95, 0.24, -(n[2] - R) * 0.95], r, 0.45); }
  // la galería de las bolsas, sobre ménsulas entre contrafuertes, y el palco de la guardia arriba de la entrada
  const arco = (u0: number, u1: number, r0: number, r1: number, y: number, g: number, n: number): void => { for (let k = 0; k < n; k++) { const a = u0 + ((u1 - u0) * k) / n, b = u0 + ((u1 - u0) * (k + 1)) / n; o.casco([P(a, r0, y), P(a, r1, y), P(b, r0, y), P(b, r1, y), P(a, r0, y - g), P(a, r1, y - g), P(b, r0, y - g), P(b, r1, y - g)], 'piso'); } };
  const mensula = (u: number, r0: number, y: number, m = 0.45): void => { const a = u * G, k = (r: number, e: number, h: number): P3 => { const p = P(u, r, h); return [p[0] + Math.cos(a) * e, h, p[2] - Math.sin(a) * e]; }; o.casco([-m, m].flatMap((e) => [k(18.3, e, y), k(r0, e, y), k(r0, e, y - 0.5), k(18.3, e, y - 3)]), 'pieza'); };
  arco(56, 124, 13.3, 18.4, 7.6, 0.6, 5); for (const u of [58, 68, 90, 112, 122]) mensula(u, 13.8, 7.05); arco(-22, 22, 14.4, 18.4, 11, 0.6, 4); for (const u of [-20, 0, 20]) mensula(u, 14.8, 10.45);
  const bolsa = (u: number, r: number, y: number, k: number): void => { const [x, , z] = P(u, r); tambor(o, x, z, y - 0.03, y + 0.5 * k, 0.75 * k, 9, 'piso', k); tambor(o, x, z, y + 0.5 * k, y + 1.35 * k, k, 9, 'piso', 0.38 * k); tambor(o, x, z, y + 1.33 * k, y + 1.5 * k, 0.42 * k, 8, 'viga'); tambor(o, x, z, y + 1.48 * k, y + 1.85 * k, 0.3 * k, 8, 'piso', 0.62 * k); };
  bolsa(66, 17, 7.6, 1.1); bolsa(72, 17.1, 7.6, 0.8); bolsa(91, 17.1, 7.6, 1.25); bolsa(114, 17, 7.6, 1); bolsa(-14, 17, 11, 0.95); bolsa(15, 17, 11, 1.1);
  // la mesa del cambista, con su balanza
  { const q = local(-9.2, 11.2, 0.7), c = (a: P3, b: P3, mat: Mat): void => { o.casco([a[0], b[0]].flatMap((u) => [a[1], b[1]].flatMap((v) => [a[2], b[2]].map((e) => q(u, v, e)))), mat); };
    c([-1.9, 1.85, -1], [1.9, 2.05, 1], 'viga'); for (const s of [-1, 1]) { c([s * 1.6 - 0.15, 0.95, -0.8], [s * 1.6 + 0.15, 1.9, 0.8], 'viga'); tronco(o, q(s * 1.3, 2.62, 0), q(s * 1.3, 2.72, 0), 0.3, 0.55, 8, 'pieza'); const [a, , b] = q(s * 1.3, 0, 0); o.adorno('cadena', a, 2.7, b, 0, 1.05, 0); }
    c([-0.4, 2.0, -0.4], [0.4, 2.25, 0.4], 'pieza'); tronco(o, q(0, 2.2, 0), q(0, 4, 0), 0.13, 0.1, 6, 'pieza'); tronco(o, q(-1.45, 3.78, 0), q(1.45, 3.78, 0), 0.1, 0.1, 6, 'pieza'); }
  // el rellano de la bóveda, sobre tres ménsulas
  placa(o, [[-9.8, 30], [9.8, 30], [10.4, 34.6], [3.8, 37.6], [-3.8, 37.6], [-10.4, 34.6]], Y - 0.9, Y, 'piso'); for (const x of [-7, 0, 7]) deCostado(o, [[x ? 36.2 : 37.2, Y - 5], [x ? 36.2 : 37.2, Y - 0.85], [30.4, Y - 0.85], [30.4, Y - 1.5]], x - 0.6, x + 0.6, 'pieza');
  // el marco redondo, dovela por dovela, y la puerta de hierro abierta sobre su gozne
  const cy = Y + 2.65; for (let k = 0; k < 14; k++) { const p = (i: number, r: number): P2 => { const u = -52 * G + (i / 14) * 284 * G; return [Math.cos(u) * r, cy + Math.sin(u) * r]; }; deFrente(o, [p(k, 3.2), p(k + 1, 3.2), p(k + 1, 4.35), p(k, 4.35)], 35.9, 37.1, k % 2 ? 'viga' : 'pieza'); }
  { const hx = -4.75, hz = 35.5, dx = -0.62, dz = -0.785, cyp = Y + 3.2, k = (a: number, e: number, h: number): P3 => [hx + dx * a - dz * e, cyp + h, hz + dz * a + dx * e]; // a: a lo largo de la hoja; e: hacia la sala
    tronco(o, k(3.7, -0.5, 0), k(3.7, 0.45, 0), 3.1, 3.1, 16, 'viga'); tronco(o, k(3.7, 0.4, 0), k(3.7, 0.75, 0), 2.45, 2.3, 16, 'pieza'); tronco(o, k(3.7, 0.7, 0), k(3.7, 1.25, 0), 0.5, 0.4, 8, 'viga');
    for (let i = 0; i < 4; i++) { const u = (i / 4) * Math.PI + 0.39, a = Math.cos(u) * 1.55, h = Math.sin(u) * 1.55; tronco(o, k(3.7 - a, 1.05, -h), k(3.7 + a, 1.05, h), 0.14, 0.14, 6, 'viga'); }
    for (let i = 0; i < 8; i++) { const u = (i / 8) * Math.PI * 2 + 0.39; if (Math.sin(u) < -0.95) continue; tronco(o, k(3.7 + Math.cos(u) * 2.9, 0, Math.sin(u) * 2.9), k(3.7 + Math.cos(u) * 3.55, 0, Math.sin(u) * 3.55), 0.26, 0.26, 6, 'pieza'); }
    tronco(o, [hx, Y - 0.05, hz], [hx, Y + 6, hz], 0.4, 0.4, 8, 'pieza'); for (const h of [-1.5, 1.5]) tronco(o, k(0, 0, h), k(1.7, 0, h), 0.32, 0.32, 6, 'viga'); }
  // la bandeja del montacargas, colgada de su viga
  o.caja(0, H - 2.2, 13, 36.6, 1.2, 1, 'viga'); tambor(o, 0, 13, 18.6, 19.1, 2.7, 10, 'viga'); pila(o, 1.1, 13.7, 20.7, 0.95, 3, 19.1); for (const x of [-2.2, 2.2]) o.adorno('cadena', x, 19.1, 13, 0, H - 2.2 - 19.1, 0);
  { const [x, , z] = P(270, 17.65); o.girada(x, 13, z, 0.5, 4.4, 5.2, 0, 0, 'correr'); } for (const u of [225, 292.5]) { const [x, , z] = P(u, 17.75); o.girada(x, 15.5, z, 5.2, 4.4, 0.5, (u - 180) * G, 0, 'correr'); }
  for (const k of [5, 11]) { const b = borde(T, k, 0.5); cornisa(o, b.x, 20, b.z, b.n, 4.4, 3.2); o.disco(k === 5 ? 'tiempo' : 'vida', [b.x + b.n[0] * 1.8, 21.4, b.z + b.n[1] * 1.8]); }
  o.viento(-10.2, 1, 20, 3.6, 10, 3.6, 14).riel('cadena', [P(62, 14.4, 8.2), P(44, 12.6, 10.4), P(20, 13.2, 11.8), P(-20, 13.2, 12.4), P(-55, 12, 13.4), P(-90, 11, 15), P(-130, 9.4, 17), P(-150, 11.8, 16.6)]);
  const sobre = (p: P3, y: number): P3 => [p[0], y, p[2]];
  o.puesto('suelo', [-3, 1, 5], [7.5, 1, 20], [-7.4, 1, 16.5], [3, Y, 32.6], P(80, 14.4, 7.6), [-2.2, 1, 30]).puesto('percha', sobre(s2, 6), sobre(s4, 11.1), P(0, 15.6, 11), sobre(a1, 10.4)).puesto('aire', [0, 15, 24], [-8, 18, 10], [8, 18, 14]);
  o.ancla([0, 17.4, 13], [-9, 24, 24], [9, 24, 24]).disco('tiempo', [-1, 20.6, 12.4], [0, 7.8, 13]).disco('vida', [0, 2.4, 30.5]);
  return o.ruta([0, 1, 2], [5.6, 1, 6.6], sobre(s1, 3.4), sobre(s2, 6), sobre(s3, 8.6), sobre(s4, 11.1), sobre(s5, 13.6), [4.6, Y, 31.6], [0, Y, 34], [0, Y, 36.6]);
}

export const SALAS: Ficha[] = [{ id: 'teatro', regiones: ['filo', 'viento'], hacer: teatro }, { id: 'laberinto', regiones: ['viento', 'filo'], hacer: laberinto }, { id: 'establo', regiones: ['fragua', 'viento'], hacer: establo }, { id: 'cripta', regiones: ['fragua', 'filo'], hacer: cripta }, { id: 'tesoreria', regiones: ['filo'], hacer: tesoreria }];
export const NOMBRES: Record<string, string> = { teatro: 'SHOW STOPPER', laberinto: 'HEDGE FUND', establo: 'HOLD YOUR HORSES', cripta: 'GRAVE MISTAKE', tesoreria: 'LOOSE CHANGE' };
