// Tanda 10: la puerta fortificada, la mina, los tejados, el alambique y el costillar.
import type { Ficha } from '../tramos.ts';
import { Obra } from '../obra.ts';
import type { Mat } from '../colision.ts';
import { cruz, mas, resta, unidad, v3, type V3 } from '../vec.ts';
import { cuna, losa, recinto } from '../formas.ts';
import { borde } from '../fuera.ts';

type P2 = [number, number]; type P3 = [number, number, number];

// ── Ayudas de dibujo ──
/** Caja dada por sus seis caras. */
const bloque = (o: Obra, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: Mat = 'pieza'): Obra => o.caja((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mat);
/** Tronco de `n` lados, de radio r0 abajo y r1 arriba, con una cara mirando a la entrada. */
const cil = (o: Obra, x: number, y: number, z: number, r0: number, r1: number, h: number, n = 8, mat: Mat = 'pieza'): void => {
  const v: P3[] = [];
  for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * Math.PI * 2; v.push([x + Math.sin(a) * r0, y, z + Math.cos(a) * r0], [x + Math.sin(a) * r1, y + h, z + Math.cos(a) * r1]); }
  o.casco(v, mat);
};
/** Caño o tronco que sigue unos puntos; las juntas se cortan a inglete, así no se pisan ni dejan hueco. */
const tubo = (o: Obra, pts: P3[], radio: number | number[], n = 6, mat: Mat = 'pieza'): void => {
  const p = pts.map((q) => v3(...q)), aros: P3[][] = [];
  let u: V3 | null = null;
  p.forEach((q, i) => {
    const a = i > 0 ? unidad(resta(q, p[i - 1])) : null, b = i + 1 < p.length ? unidad(resta(p[i + 1], q)) : null, t = unidad(a && b ? mas(a, b, 1) : (a ?? b)!);
    if (!u) u = unidad(cruz(Math.abs(t.y) > 0.9 ? v3(1) : v3(0, 1, 0), t));
    else { const k: number = u.x * t.x + u.y * t.y + u.z * t.z; u = unidad(mas(u, t, -k)); }
    const w = cruz(t, u), r = Array.isArray(radio) ? radio[i] : radio, uu: V3 = u;
    aros.push(Array.from({ length: n }, (_, k): P3 => { const g = ((k + 0.5) / n) * Math.PI * 2, x = mas(mas(q, uu, Math.cos(g) * r), w, Math.sin(g) * r); return [x.x, x.y, x.z]; }));
  });
  for (let i = 0; i + 1 < aros.length; i++) o.casco([...aros[i], ...aros[i + 1]], mat);
};
/** Viga de sección ancho × alto de un punto a otro, en cualquier dirección. */
const viga = (o: Obra, a: P3, b: P3, ancho: number, alto = ancho, mat: Mat = 'viga'): void => {
  const p = v3(...a), d = resta(v3(...b), p), l = Math.hypot(d.x, d.y, d.z), f = unidad(d), s = unidad(cruz(Math.abs(f.y) > 0.99 ? v3(0, 0, 1) : v3(0, 1, 0), f)), n = cruz(f, s);
  o.d.solidos.push({ c: mas(p, d, 0.5), ejes: [s, n, f], h: v3(ancho / 2, alto / 2, l / 2), mat });
};
/** Cadena tensa en cualquier dirección: eslabones de hierro, uno de canto y el otro de plano. */
const cadena = (o: Obra, a: P3, b: P3, paso = 0.8): void => {
  const p = v3(...a), d = resta(v3(...b), p), n = Math.max(1, Math.round(Math.hypot(d.x, d.y, d.z) / paso)), f = unidad(d);
  for (let i = 0; i < n; i++) {
    const de = mas(p, d, i / n), al = mas(mas(p, d, (i + 1) / n), f, 0.12);
    viga(o, [de.x, de.y, de.z], [al.x, al.y, al.z], i % 2 ? 0.34 : 0.13, i % 2 ? 0.13 : 0.34);
  }
};

// ── GATE CRASHER ──
/** La puerta fortificada: dos torres ochavadas, el arco con su rastrillo, los matacanes encima y el puente levadizo a medio bajar sobre el foso. */
function rastrillo(): Obra {
  const o = new Obra('rastrillo', 'pasillo');
  const ps: P2[] = [[-5, 0], [5, 0], [13, 4], [18, 13], [17, 22], [11, 29], [11, 40], [17, 46], [19, 56], [8, 66], [-8, 66], [-19, 56], [-17, 46], [-11, 40], [-11, 29], [-17, 22], [-18, 12], [-11, 3]];
  recinto(o, ps, -4, 30, [[0, 1, 6.5], [9, 12, 17.5], [3, 16, 23, 5], [15, 18, 25, 5], [7, 17, 24, 6], [11, 17, 24, 6]]);
  o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 12, 66);
  losa(o, ps, [0, 34], 30, 1, 0.55);
  for (const s of [-1, 1]) for (const z of [29, 40]) cil(o, s * 10.6, -4, z, 1.25, 1.25, 33.5, 8, 'muro'); // las pilastras del talle
  // los pisos, con el foso en medio
  const piso = (l: P2[], y: number, g: number): void => cuna(o, l.map(([x, z]): P3 => [x, y, z]), g);
  piso([[-5, 0], [5, 0], [13, 4], [18, 13], [17, 22], [13.6, 26], [-13.6, 26], [-17, 22], [-18, 12], [-11, 3]], 1, 5);
  piso([[-11, 30], [11, 30], [11, 40], [-11, 40]], 1, 5);
  piso([[-11, 40], [11, 40], [17, 46], [19, 56], [8, 66], [-8, 66], [-19, 56], [-17, 46]], 1, 5);
  piso([[-13.6, 26], [13.6, 26], [11, 29], [11, 30], [-11, 30], [-11, 29]], -3, 1);
  o.fundido(0, -1.8, 28, 26, 4);
  for (const z of [25.75, 30.25]) bloque(o, -10.8, 10.8, 1, 1.25, z - 0.25, z + 0.25, 'pieza'); // el labio de piedra del foso

  // las dos torres de la puerta
  for (const s of [-1, 1]) {
    const x = s * 7, z = 33.5;
    cil(o, x, 1, z, 3.55, 3.1, 1.6); cil(o, x, 2.6, z, 3.1, 3.1, 12.4, 8, 'muro'); cil(o, x, 15, z, 3.3, 3.3, 1);
    cil(o, x, 16, z, 3.1, 3.1, 2.4, 8, 'muro'); cil(o, x, 18.4, z, 3.1, 3.9, 1.4); cil(o, x, 19.8, z, 3.75, 3.75, 1.3, 8, 'muro'); cil(o, x, 21.1, z, 4.2, 4.2, 0.4);
    cil(o, x, 21.5, z, 3.95, 0.2, 5.6, 8, 'viga'); viga(o, [x, 27, z], [x, 28.6, z], 0.16); bloque(o, x - 0.04, x + 0.04, 27.7, 28.5, z - 1.5, z - 0.08, 'piso'); // el chapitel y su banderín
    for (const y of [6.4, 11]) { bloque(o, x - 0.13, x + 0.13, y, y + 2, z - 2.98, z - 2.84, 'viga'); bloque(o, x - 0.5, x + 0.5, y + 1.15, y + 1.4, z - 2.97, z - 2.84, 'viga'); } // aspilleras en cruz
    bloque(o, s > 0 ? 9.5 : -10.6, s > 0 ? 10.6 : -9.5, 1, 15, 34, 37.5, 'muro');
    bloque(o, s > 0 ? 3.4 : -4.6, s > 0 ? 4.6 : -3.4, 3, 15, 34, 37.5, 'muro');
  }
  // el umbral, el arco apuntado y sus dovelas
  bloque(o, -4.2, 4.2, 1, 3, 31.4, 40, 'piso'); bloque(o, -3, 3, 1, 2, 40, 41.4, 'pieza');
  { const c = 0.894, R = 4.294, alto = (x: number): number => 8.2 + Math.sqrt(R * R - (Math.abs(x) + c) ** 2), xs = [-3.4, -2.9, -2.2, -1.5, -0.75, 0, 0.75, 1.5, 2.2, 2.9, 3.4];
    for (let i = 0; i + 1 < xs.length; i++) { const a = xs[i], b = xs[i + 1]; o.casco([34, 37.5].flatMap((z): P3[] => [[a, alto(a), z], [b, alto(b), z], [a, 15, z], [b, 15, z]]), 'muro'); }
    const caras: P2[] = [[33.75, 34], [37.5, 37.8]];
    for (const s of [-1, 1]) {
      const t0 = Math.acos((3.4 + c) / R), t1 = Math.acos(c / R);
      for (const [z0, z1] of caras) {
        for (let k = 0; k < 6; k++) { const p = (f: number, r: number): P2 => { const t = t0 + (t1 - t0) * f; return [s * (Math.cos(t) * r - c), 8.2 + Math.sin(t) * r]; };
          o.casco([z0, z1].flatMap((z): P3[] => [p(k / 6 + 0.012, R), p((k + 1) / 6 - 0.012, R), p(k / 6 + 0.012, R + 0.75), p((k + 1) / 6 - 0.012, R + 0.75)].map(([x, y]): P3 => [x, y, z])), 'pieza'); }
        for (let k = 0; k < 4; k++) bloque(o, s > 0 ? 3.4 : -4.15, s > 0 ? 4.15 : -3.4, 3 + k * 1.3 + 0.04, 4.3 + k * 1.3 - 0.04, z0, z1, 'pieza');
      }
    }
  }
  // los matacanes: el adarve vuela por los dos lados sobre ménsulas, con parapeto y almenas
  bloque(o, -4.6, 4.6, 15, 16, 32, 39.6, 'pieza');
  for (const x of [-3, -1, 1, 3]) for (const [za, zb] of [[32.15, 34], [39.45, 37.5]]) o.casco([-0.35, 0.35].flatMap((d): P3[] => [[x + d, 15, za], [x + d, 15, zb], [x + d, 13.3, zb], [x + d, 14.5, za]]), 'pieza');
  for (const z of [32.3, 39.3]) { bloque(o, -4.2, 4.2, 16, 16.5, z - 0.3, z + 0.3, 'muro'); for (const x of [-3.5, -1.75, 0, 1.75, 3.5]) bloque(o, x - 0.45, x + 0.45, 16.5, 17.4, z - 0.3, z + 0.3, 'muro'); }
  // el caldero de aceite en el adarve
  cil(o, 2.4, 16, 35.8, 0.55, 1, 0.8, 8, 'viga'); cil(o, 2.4, 16.8, 35.8, 1.1, 1.1, 0.2, 8, 'viga'); o.adorno('brasa', 2.4, 17.02, 35.8, 1.2, 0.08, 1.2);
  // el rastrillo, levantado entre sus guías
  for (const s of [-1, 1]) bloque(o, s > 0 ? 3.55 : -4.05, s > 0 ? 4.05 : -3.55, 3, 15, 33.15, 34, 'viga');
  for (let i = -3; i <= 3; i++) { const x = i * 1.02; bloque(o, x - 0.13, x + 0.13, 8.6, 13.2, 33.3, 33.56, 'viga'); o.casco([[x - 0.2, 8.6, 33.25], [x + 0.2, 8.6, 33.25], [x + 0.2, 8.6, 33.61], [x - 0.2, 8.6, 33.61], [x, 7.9, 33.43]], 'pieza'); }
  for (const y of [9.1, 10.5, 11.9, 13]) bloque(o, -3.55, 3.55, y, y + 0.24, 33.24, 33.62, 'viga');
  for (const x of [-2, 2]) o.adorno('cadena', x, 13.2, 33.43, 0, 2.2, 0);
  // el puente levadizo: tablones, herrajes, gozne y sus dos cadenas
  { const za = 22, ya = 7.5, zb = 31.4, yb = 3, y = (z: number): number => ya + ((yb - ya) * (z - za)) / (zb - za);
    o.rampa(0, ya, za, 0, yb, zb, 6.2, 0.5, 'viga');
    for (const x of [-3.3, 3.3]) o.rampa(x, ya + 0.2, za, x, yb + 0.2, zb, 0.4, 0.8, 'pieza');
    for (const z of [22.7, 25, 27.5, 30]) viga(o, [-3.08, y(z) + 0.02, z], [3.08, y(z) + 0.02, z], 0.4, 0.14, 'pieza');
    tubo(o, [[-4.14, 2.75, 31.55], [4.14, 2.75, 31.55]], 0.3, 8, 'pieza');
    for (const s of [-1, 1]) { cadena(o, [s * 3.3, 7.8, 22.35], [s * 3, 14.25, 32.5]); bloque(o, s * 3 - 0.4, s * 3 + 0.4, 13.85, 14.65, 32.05, 32.5, 'viga'); } }
  // detrás de la puerta: el torno y los contrapesos
  tubo(o, [[-10.6, 13.6, 39.4], [10.6, 13.6, 39.4]], 0.45, 8, 'viga');
  for (const s of [-1, 1]) {
    for (const x of [4.3, 7.1]) tubo(o, [[s * x - 0.16, 13.6, 39.4], [s * x + 0.16, 13.6, 39.4]], 0.95, 8, 'pieza');
    o.casco([-1, 1].flatMap((i): P3[] => [[s * 5.7 + i * 1.35, 5.2, 38.3], [s * 5.7 + i * 1.35, 5.2, 40.5], [s * 5.7 + i * 0.85, 9.4, 38.7], [s * 5.7 + i * 0.85, 9.4, 40.1]]), 'pieza');
    for (const [y, m, f] of [[6, 1.32, 1.1], [7.8, 1.13, 0.94]]) bloque(o, s * 5.7 - m, s * 5.7 + m, y, y + 0.26, 39.4 - f, 39.4 + f, 'viga');
    o.adorno('cadena', s * 5.7, 9.4, 39.4, 0, 4.2, 0);
  }

  // primera sala: la barbacana que llega a la punta del puente y su escalera; va de un lado, para que desde la entrada se vea la puerta
  bloque(o, 1.6, 16.4, 6.8, 7.5, 17.5, 22, 'piso');
  for (const x of [4.6, 10]) { cil(o, x, 1, 19.6, 0.95, 0.65, 4.4); cil(o, x, 5.4, 19.6, 0.65, 1.3, 1.4); }
  for (const x of [2.2, 4.8, 7.4]) bloque(o, x - 0.6, x + 0.6, 7.5, 8.3, 17.5, 18, 'muro');
  o.rampa(12, 1, 7.4, 13.4, 7.5, 17.5, 3.6, 0.8, 'piso');
  o.casco([[10.6, 1, 14], [14.4, 1, 14], [10.9, 1, 17.5], [14.9, 1, 17.5], [10.6, 4.3, 14], [14.4, 4.3, 14], [11.6, 6.3, 17.5], [15.1, 6.3, 17.5]], 'muro');
  // el ariete, colgado bajo su tejadillo
  { const x = -11;
    for (const i of [-2.4, 2.4]) { for (const z of [10, 17]) bloque(o, x + i - 0.25, x + i + 0.25, 1.5, 5.2, z - 0.25, z + 0.25, 'viga'); bloque(o, x + i - 0.35, x + i + 0.35, 1, 1.5, 8.6, 18.4, 'viga'); viga(o, [x + i, 5.2, 8.6], [x + i, 5.2, 18.4], 0.4, 0.4); }
    for (const i of [-1, 1]) o.casco([8.4, 18.6].flatMap((z): P3[] => [[x + i * 3, 5.15, z], [x + i * 3, 5.45, z], [x, 7.2, z], [x, 6.8, z]]), 'pieza');
    viga(o, [x, 6.75, 8.4], [x, 6.75, 18.6], 0.45, 0.45); for (const z of [10, 17]) viga(o, [x - 2.4, 5.2, z], [x + 2.4, 5.2, z], 0.3, 0.3);
    tubo(o, [[x, 3, 8], [x, 3, 19]], 0.75, 8, 'viga');
    tubo(o, [[x, 3, 19], [x, 3, 19.6], [x, 3, 21]], [0.95, 0.95, 0.12], 8, 'pieza');
    for (const z of [9, 13.5, 18]) tubo(o, [[x, 3, z - 0.2], [x, 3, z + 0.2]], 0.86, 8, 'pieza');
    for (const z of [10.5, 16.5]) o.adorno('cadena', x, 3.7, z, 0, 3.1, 0);
  }
  // el cadalso de madera del muro oeste, con su corriente
  bloque(o, -16.8, -12.4, 12, 12.5, 11.5, 21, 'viga');
  for (const z of [12.2, 16.25, 20.3]) { viga(o, [-15.9, 8.2, z], [-12.9, 12.1, z], 0.4, 0.4); bloque(o, -16.9, -15.6, 7.6, 12, z - 0.3, z + 0.3, 'viga'); }
  for (const z of [11.8, 14.9, 18, 20.7]) bloque(o, -12.7, -12.4, 12.5, 13.6, z - 0.15, z + 0.15, 'viga');
  viga(o, [-12.55, 13.65, 11.6], [-12.55, 13.65, 17.4], 0.22, 0.2);
  o.viento(-11.6, 1, 23.6, 3, 16, 3, 14);

  // segunda sala: la subida, el descanso y la salida
  o.rampa(12, 1, 43.6, 13.4, 7, 54, 3.8, 0.8, 'piso');
  o.casco([[10.6, 1, 49], [15, 1, 49], [11.5, 1, 54], [15.6, 1, 54], [10.6, 3.2, 49], [15, 3.2, 49], [11.5, 6.2, 54], [15.4, 6.2, 54]], 'muro');
  cuna(o, [[9.4, 7, 54], [17.4, 7, 54], [17.8, 7, 56], [13.4, 7, 61], [9.4, 7, 60]], 0.8);
  for (const [x, z] of [[11, 58.5], [15.4, 55.6]]) { cil(o, x, 1, z, 1.1, 0.75, 4.4); cil(o, x, 5.4, z, 0.75, 1.5, 0.8); }
  o.rampa(12, 7, 55.6, 6.6, 12, 62, 3.4, 0.7, 'piso');
  bloque(o, -7, 7, 11, 12, 59.5, 65.4, 'piso');
  for (const x of [-5.6, 5.6]) { cil(o, x, 1, 61, 1.2, 0.85, 8.2); cil(o, x, 9.2, 61, 0.85, 1.8, 1.8); }
  for (const x of [-6, -3.6, 3.6]) bloque(o, x - 0.55, x + 0.55, 12, 12.9, 59.5, 60, 'muro');
  // el caldero grande, sobre su hornalla
  { const x = -12, z = 52;
    cil(o, x, 1, z, 2.3, 2, 0.5, 8, 'muro'); o.adorno('brasa', x, 1.6, z, 2.2, 0.2, 2.2, 0, 'horno');
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.4; viga(o, [x + Math.sin(a) * 2.6, 1, z + Math.cos(a) * 2.6], [x + Math.sin(a) * 0.3, 6.6, z + Math.cos(a) * 0.3], 0.3); }
    cil(o, x, 2.5, z, 0.8, 1.5, 0.7, 10, 'viga'); cil(o, x, 3.2, z, 1.5, 1.35, 1, 10, 'viga'); cil(o, x, 4.2, z, 1.55, 1.55, 0.22, 10, 'pieza'); o.adorno('cadena', x, 4.4, z, 0, 2, 0);
  }
  // el armero de lanzas y los toneles de brea
  for (const z of [44.5, 48]) bloque(o, -14.6, -14.2, 1, 3.4, z - 0.2, z + 0.2, 'viga');
  for (const y of [1.9, 3.2]) bloque(o, -14.62, -14.18, y, y + 0.2, 44.3, 48.2, 'viga');
  for (let i = 0; i < 5; i++) { const z = 45 + i * 0.66; viga(o, [-13.6, 1, z], [-14.15, 5.2, z], 0.12); o.casco([[-14.2, 5.15, z - 0.14], [-14.1, 5.15, z], [-14.2, 5.15, z + 0.14], [-14.3, 5.15, z], [-14.27, 5.95, z]], 'pieza'); }
  for (const [x, z] of [[-13.4, 58.6], [-11.4, 60.2], [-14.4, 56.4]]) { cil(o, x, 1, z, 0.75, 0.98, 0.8, 8, 'viga'); cil(o, x, 1.8, z, 0.98, 0.75, 0.8, 8, 'viga'); cil(o, x, 1.62, z, 1.02, 1.02, 0.3, 8, 'pieza'); }
  o.correr(-15.6, 9, 50.6, 9, 4.4);

  o.riel('cadena', [[-11.6, 13.2, 19.4], [-9.6, 16.6, 25], [-3.4, 18.6, 30.6], [-1, 18, 34.4]]);
  o.viento(7.4, 1, 43, 3.2, 20, 3.2, 14);
  o.puesto('suelo', [0, 1, 10], [6, 1, 14], [-6, 1, 22], [-7, 1, 46], [6, 1, 50], [-2.4, 16, 35.6], [0, 12, 62])
    .puesto('percha', [9, 7.5, 19.6], [-14.4, 12.5, 16], [13, 7, 58])
    .puesto('aire', [0, 13, 14], [0, 22, 46], [-8, 12, 50]);
  o.disco('tiempo', [0, 17.2, 35.8]).disco('vida', [-14.4, 13.7, 13.4]).ancla([0, 24, 17], [0, 24, 50]);
  return o.ruta([0, 1, 2], [7, 1, 4.6], [11.9, 1, 7], [13.4, 7.5, 17.6], [9, 7.5, 20], [1, 7.5, 21], [0, 7.3, 22.4], [0, 5.25, 26.7], [0, 3, 31.6], [0, 3, 36], [0, 3, 39.4], [0, 1, 43], [9, 1, 42.4], [11.9, 1, 43.6], [13.4, 7, 54], [12, 7, 55.6], [6.6, 12, 62], [1, 12, 63], [0, 12, 64.4]);
}

// ── DIG DEEP ──
/** Un peñasco: aros de siete puntas, cada uno corrido y de otro grueso, hasta donde diga el último. */
const roca = (o: Obra, x: number, z: number, aros: [number, number][], semilla: number): void => {
  const az = (i: number): number => { const q = Math.sin(i * 91.7 + semilla * 13.1) * 43758.5; return q - Math.floor(q); };
  const ring = ([y, r]: [number, number], j: number): P3[] => Array.from({ length: 7 }, (_, k): P3 => { const a = (k / 7) * Math.PI * 2 + az(j) * 0.5, f = r * (0.82 + 0.36 * az(k + j * 7)); return [x + Math.sin(a) * f, y, z + Math.cos(a) * f]; });
  for (let j = 0; j + 1 < aros.length; j++) o.casco([...ring(aros[j], j), ...ring(aros[j + 1], j + 1)], 'muro');
};
/** Veta de oro: un filón quebrado y continuo, con sus racimos. `u` es hacia dónde corre sobre la planta. */
const veta = (o: Obra, x: number, y: number, z: number, u: P2, n = 9): void => {
  for (let i = 0; i < n; i++) {
    const d = i * 0.27, sube = i * 0.34 + [0, 0.22, 0.12, -0.14][i % 4], g = 0.3 + ((i * 5) % 4) * 0.07;
    o.adorno('ventana', x + u[0] * d, y + sube, z + u[1] * d, g, g * 1.5, g);
    if (i % 4 === 2) o.adorno('ventana', x + u[0] * (d + 0.3), y + sube - 0.32, z + u[1] * (d + 0.3), g * 0.8, g * 0.8, g * 0.8);
  }
};
/** La mina de oro bajo el castillo: el castillete del elevador sobre el pique, con su roldana, y los andamios que suben pegados a la roca. */
function mina(): Obra {
  const o = new Obra('mina', 'pozo');
  const ps: P2[] = [[-8, 0], [8, 0], [20, 10], [22, 26], [16, 39], [7, 45], [-7, 45], [-19, 36], [-21, 17]];
  recinto(o, ps, -5, 42, [[0, 1, 6.5], [5, 24, 29.5], [2, 30, 37, 5], [7, 28, 36, 5]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 24, 45);
  losa(o, ps, [0, 24], 42, 1, 0.5);
  const piso = (l: P2[]): void => cuna(o, l.map(([x, z]): P3 => [x, 1, z]), 6);
  piso([[-8, 0], [8, 0], [20, 10], [21.2, 19.6], [-20.7, 19.6], [-21, 17]]);
  piso([[4.6, 19.6], [21.2, 19.6], [22, 26], [20, 30.4], [4.6, 30.4]]);
  piso([[-20.7, 19.6], [-4.6, 19.6], [-4.6, 30.4], [-19.6, 30.4]]);
  piso([[-19.6, 30.4], [20, 30.4], [16, 39], [7, 45], [-7, 45], [-19, 36]]);
  bloque(o, -4.6, 4.6, -5, -4, 19.6, 30.4, 'muro'); o.fundido(0, -2.6, 25, 9.2, 10.8);
  for (const x of [-4.95, 4.95]) bloque(o, x - 0.35, x + 0.35, 1, 1.5, 19.25, 30.75, 'viga'); // el brocal de tirantes
  for (const z of [19.6, 30.4]) bloque(o, -4.6, 4.6, 1, 1.45, z - 0.35, z + 0.35, 'viga');

  // el castillete: cuatro patas que se cierran, riostras en cruz y la roldana arriba
  const pata = (y: number): [number, number] => [5.6 - ((y - 1) / 31) * 2.4, 6 - ((y - 1) / 31) * 2.6]; // medio ancho en x y en z a cada altura
  const P = (sx: number, sz: number, y: number): P3 => [sx * pata(y)[0], y, 25 + sz * pata(y)[1]];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { viga(o, P(sx, sz, 1), P(sx, sz, 32), 0.75, 0.75); const [x, , z] = P(sx, sz, 1); cil(o, x, 1, z, 0.95, 0.75, 1, 4, 'muro'); }
  for (const y of [11, 21, 32]) { for (const sz of [-1, 1]) viga(o, P(-1, sz, y), P(1, sz, y), 0.45, 0.5); for (const sx of [-1, 1]) viga(o, P(sx, -1, y), P(sx, 1, y), 0.45, 0.5); }
  for (const sx of [-1, 1]) for (const [a, b] of [[11, 21], [21, 32]]) { viga(o, P(sx, -1, a), P(sx, 1, b), 0.28, 0.28); viga(o, P(sx, 1, a), P(sx, -1, b), 0.22, 0.22); }
  for (const x of [0, 3]) viga(o, [x, 32, 25 - pata(32)[1]], [x, 32, 25 + pata(32)[1]], 0.5, 0.5);
  for (const z of [23.2, 26.8]) for (const x0 of [0, 3.2]) viga(o, [x0, 32, z], [3, 36.4, z - Math.sign(z - 25) * 0.9], 0.45, 0.45);
  tubo(o, [[3, 36.4, 23.6], [3, 36.4, 26.4]], 0.4, 8, 'pieza'); // el eje
  { const R = 3, n = 14, q = (k: number, r: number): P3 => { const a = (k / n) * Math.PI * 2; return [3 + Math.sin(a) * r, 36.4 + Math.cos(a) * r, 25]; };
    for (let k = 0; k < n; k++) { o.casco([24.55, 25.45].flatMap((z): P3[] => [q(k, R - 0.45), q(k + 1, R - 0.45), q(k, R), q(k + 1, R)].map(([x, y]): P3 => [x, y, z])), 'pieza'); }
    for (let k = 0; k < 6; k++) viga(o, q((k * n) / 6, 0.3), q((k * n) / 6, R - 0.35), 0.24, 0.24); }
  // el cajón del elevador, colgado de la roldana
  bloque(o, -2.1, 2.1, 12.4, 13, 22.9, 27.1, 'pieza');
  for (const x of [-1.9, 1.9]) for (const z of [23.1, 26.9]) bloque(o, x - 0.18, x + 0.18, 13, 16.4, z - 0.18, z + 0.18, 'viga');
  for (const x of [-1.9, 1.9]) viga(o, [x, 14.2, 23.1], [x, 14.2, 26.9], 0.18, 0.16);
  o.casco([[-2.3, 16.4, 22.7], [2.3, 16.4, 22.7], [2.3, 16.4, 27.3], [-2.3, 16.4, 27.3], [-0.5, 17.5, 24.2], [0.5, 17.5, 24.2], [0.5, 17.5, 25.8], [-0.5, 17.5, 25.8]], 'viga');
  o.adorno('cadena', 0, 17.5, 25, 0, 19, 0);
  // del otro lado de la roldana la cadena baja al torno
  o.adorno('cadena', 6, 3.4, 25, 0, 33, 0);
  for (const z of [23.2, 26.8]) { viga(o, [5.3, 1, z], [6, 3, z], 0.35); viga(o, [6.9, 1, z], [6, 3, z], 0.35); }
  tubo(o, [[6, 3, 22.7], [6, 3, 27.3]], 0.25, 6, 'viga'); tubo(o, [[6, 3, 23.6], [6, 3, 26.4]], 0.8, 10, 'pieza');
  viga(o, [6, 3, 27.2], [6, 4.2, 27.2], 0.2); viga(o, [6, 4.2, 27.2], [6, 4.2, 28], 0.2);

  // los andamios: tablones sobre puntales, con riostras, subiendo en redondo
  const andamio = (x0: number, x1: number, z0: number, z1: number, y: number, puntales: P2[]): void => {
    bloque(o, x0, x1, y - 0.5, y, z0, z1, 'pieza');
    for (const [x, z] of puntales) { bloque(o, x - 0.28, x + 0.28, 1, y - 0.5, z - 0.28, z + 0.28, 'viga'); }
  };
  const riostra = (a: P2, b: P2, y0: number, y1: number): void => viga(o, [a[0], y0, a[1]], [b[0], y1, b[1]], 0.2, 0.3);
  andamio(13, 19.4, 16, 27, 6, [[13.4, 16.6], [13.4, 21.6], [13.4, 26.4]]); riostra([13.4, 16.8], [13.4, 21.4], 1.2, 5.4); riostra([13.4, 26.2], [13.4, 21.8], 1.2, 5.4);
  andamio(-4, 11, 3.2, 9, 11, [[-3.4, 8.4], [3.6, 8.4], [10.4, 8.4]]); riostra([10.4, 8.4], [3.8, 8.4], 4, 10.4); riostra([-3.4, 8.4], [3.4, 8.4], 4, 10.4);
  andamio(-18.6, -12.6, 14, 28, 16, [[-13, 14.6], [-13, 21], [-13, 27.4]]); riostra([-13, 14.8], [-13, 20.8], 8, 15.4); riostra([-13, 27.2], [-13, 21.2], 8, 15.4); riostra([-13, 14.8], [-13, 20.8], 1.2, 8); riostra([-13, 27.2], [-13, 21.2], 1.2, 8);
  andamio(-14.6, -8, 34.4, 39.6, 20.5, [[-8.5, 35], [-14, 35], [-8.5, 39]]); riostra([-14, 35], [-8.6, 35], 12, 19.9); riostra([-8.6, 35], [-14, 35], 4, 12);
  andamio(-5, 7.4, 39.4, 44.6, 24, [[-4.4, 40], [6.8, 40]]); riostra([-4.4, 40], [0.6, 40], 16, 23.4); riostra([6.8, 40], [1.8, 40], 16, 23.4); bloque(o, -4.6, 7, 23, 23.5, 39.8, 40.2, 'viga');
  const tablon = (a: P3, b: P3, w = 3.2): void => { o.rampa(...a, ...b, w, 0.45, 'pieza'); for (const d of [-w / 2 + 0.2, w / 2 - 0.2]) { const u = unidad(v3(b[2] - a[2], 0, a[0] - b[0])); viga(o, [a[0] + u.x * d, a[1] - 0.62, a[2] + u.z * d], [b[0] + u.x * d, b[1] - 0.62, b[2] + u.z * d], 0.3, 0.4); } };
  tablon([11, 1, 7.6], [15.6, 6, 16]);
  tablon([13.4, 6, 20], [8, 11, 8.8], 3);
  tablon([-4, 11, 6.2], [-14.6, 16, 14]);
  tablon([-15.8, 16, 28], [-12.6, 20.5, 35.2]);
  tablon([-9, 20.5, 37.4], [-4, 24, 42]);
  for (const [x, z, y] of [[9.2, 11.2, 9.6], [-9.3, 10.1, 13.5], [-14.2, 31.6, 18.2]]) bloque(o, x - 0.25, x + 0.25, 1, y - 1.1, z - 0.25, z + 0.25, 'viga'); // puntales bajo las rampas
  // barandas del lado de la roca
  const baranda = (a: P3, b: P3, n: number): void => { for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[2] + ((b[2] - a[2]) * i) / n; bloque(o, x - 0.12, x + 0.12, a[1], a[1] + 1.1, z - 0.12, z + 0.12, 'viga'); } viga(o, [a[0], a[1] + 1.1, a[2]], [b[0], b[1] + 1.1, b[2]], 0.2, 0.18); };
  baranda([19.1, 6, 17], [19.1, 6, 26.6], 3); baranda([-18.3, 16, 15], [-18.3, 16, 27.4], 4); baranda([-3.6, 11, 3.5], [10.6, 11, 3.5], 4);

  // la roca asoma en las esquinas y los filos del oro
  roca(o, 19, 10.6, [[1, 3], [4, 2.4], [9, 2.8], [15, 1.4], [18, 0.4]], 1);
  roca(o, 20, 27.8, [[1, 2.2], [5.4, 1.7]], 2);
  roca(o, 16, 37, [[1, 4.2], [8, 3.4], [14, 3.8], [22, 2.2], [31, 2.6], [36, 0.6]], 3);
  roca(o, 9.6, 42, [[1, 3], [6, 2], [11, 2.4], [15, 0.5]], 4);
  roca(o, -17.6, 34.4, [[1, 3.2], [7, 2.4], [11.6, 2.8], [14.4, 0.6]], 5);
  roca(o, -19, 17.6, [[1, 2.4], [6, 1.6], [10, 2], [13, 0.4]], 6);
  roca(o, -16, 8.6, [[1, 3.4], [9, 2.4], [19, 3], [27, 1.6], [33, 0.3]], 7);
  /** Un punto del muro: lado, fracción del lado y cuánto entra en la sala desde el trazo. */
  const muro = (i: number, f: number, m: number): P2 => { const b = borde(ps, i, f); return [b.x - b.n[0] * m, b.z - b.n[1] * m]; };
  const filon = (i: number, f: number, y: number, n = 10): void => { const a = muro(i, f, 1.05), b = muro(i, f + 0.1, 1.05), l = Math.hypot(b[0] - a[0], b[1] - a[1]); veta(o, a[0], y, a[1], [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n); };
  filon(1, 0.55, 3); filon(2, 0.62, 9, 12); filon(3, 0.3, 17, 11); filon(8, 0.25, 4); filon(7, 0.3, 4, 8); filon(6, 0.3, 4); filon(7, 0.72, 23, 11); filon(4, 0.3, 30); filon(8, 0.55, 30, 12); filon(1, 0.2, 27, 9);
  // salientes de roca en lo alto: la mina se abrió a pico, no quedó nada liso
  const saliente = (i: number, f: number, y: number, r: number, semilla: number): void => { const [x, z] = muro(i, f, 0.9); roca(o, x, z, [[y - r * 1.9, r * 0.25], [y - r * 0.5, r * 0.85], [y, r], [y + r * 0.6, r * 0.45]], semilla); };
  saliente(1, 0.7, 22, 3, 11); saliente(2, 0.25, 15, 2.6, 12); saliente(2, 0.82, 23, 3, 13); saliente(3, 0.6, 12, 3, 14); saliente(3, 0.75, 27, 3.4, 15); saliente(4, 0.6, 17, 2.4, 16);
  saliente(6, 0.55, 12, 2.6, 17); saliente(6, 0.4, 32, 3.4, 18); saliente(7, 0.85, 12, 2.4, 19); saliente(7, 0.14, 27, 2.6, 20); saliente(8, 0.45, 25, 3.2, 21); saliente(8, 0.8, 35, 2.8, 22); saliente(0, 0.5, 30, 3, 23);

  // las vías y las vagonetas
  const via2 = (a: P2, b: P2): void => { const u = unidad(v3(b[1] - a[1], 0, a[0] - b[0])), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 1.3); for (const d of [-0.6, 0.6]) viga(o, [a[0] + u.x * d, 1.17, a[1] + u.z * d], [b[0] + u.x * d, 1.17, b[1] + u.z * d], 0.14, 0.14, 'viga'); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f; viga(o, [x - u.x, 1.05, z - u.z], [x + u.x, 1.05, z + u.z], 0.35, 0.1, 'pieza'); } };
  const vagoneta = (x: number, z: number): void => {
    for (const sz of [-0.75, 0.75]) for (const sx of [-0.62, 0.62]) tubo(o, [[x + sx - 0.1, 1.55, z + sz], [x + sx + 0.1, 1.55, z + sz]], 0.34, 8, 'viga');
    bloque(o, x - 0.8, x + 0.8, 1.75, 2.05, z - 1.15, z + 1.15, 'viga');
    for (const s of [-1, 1]) { o.casco([-1.15, 1.15].flatMap((d): P3[] => [[x + s * 0.8, 2.05, z + d], [x + s * 0.62, 2.05, z + d], [x + s * 1.15, 3.3, z + d * 1.25], [x + s * 0.97, 3.3, z + d * 1.25]]), 'pieza');
      o.casco([-0.8, 0.8].flatMap((d): P3[] => [[x + d, 2.05, z + s * 1.15], [x + d, 2.05, z + s * 0.97], [x + d * 1.3, 3.3, z + s * 1.44], [x + d * 1.3, 3.3, z + s * 1.26]]), 'pieza'); }
    for (const [dx, dz, h] of [[-0.3, -0.5, 1.5], [0.35, 0.15, 1.7], [-0.2, 0.7, 1.35]]) { o.casco([[x + dx - 0.55, 2.05, z + dz - 0.4], [x + dx + 0.5, 2.05, z + dz - 0.3], [x + dx + 0.1, 2.05, z + dz + 0.5], [x + dx, 2.05 + h, z + dz]], 'muro'); o.adorno('ventana', x + dx, 2 + h, z + dz, 0.16, 0.3, 0.16); }
  };
  via2([-9, 4], [-9, 31]); via2([-9, 31], [-3, 39]); vagoneta(-9, 17); vagoneta(-5.4, 35.8);
  for (const [x, z] of [[9, 33], [-9, 2.8]]) { cil(o, x, 1, z, 0.7, 0.5, 1.2, 6, 'viga'); cil(o, x, 2.2, z, 0.75, 1, 0.5, 6, 'viga'); o.adorno('brasa', x, 2.74, z, 1, 0.1, 1); }

  o.riel('canaleta', [[-13.6, 16.4, 24], [-8, 14.4, 15], [1, 12.6, 13], [9, 10, 16], [13.8, 7, 20]]);
  o.viento(0, -2, 29.2, 3.4, 16, 2.2, 14).viento(17, 6.4, 30, 3, 20, 3, 14);
  o.puesto('suelo', [-13, 1, 12], [11, 1, 26], [-15, 1, 25], [6, 1, 37], [2, 11, 6], [-15.6, 16, 21], [1, 24, 42.6])
    .puesto('percha', [16, 6, 24], [-11.4, 20.5, 37.6], [0, 13, 24])
    .puesto('aire', [0, 22, 14], [-7, 28, 30], [9, 18, 34]);
  o.disco('tiempo', [0, 14.4, 25]).disco('vida', [-16.4, 17.2, 15.6]).ancla([0, 30, 12], [-8, 33, 36]);
  return o.ruta([0, 1, 2], [6, 1, 4], [11, 1, 7.6], [15.6, 6, 16.4], [15.4, 6, 20], [13.2, 6, 20.2], [8, 11, 8.6], [6, 11, 6.2], [-3, 11, 6.2], [-14.6, 16, 14.4], [-15.6, 16, 21], [-15.8, 16, 27.6], [-12.6, 20.5, 35.4], [-11, 20.5, 37.4], [-8.6, 20.5, 37.6], [-4, 24, 42], [0, 24, 43.6]);
}

// ── ROOF RACK ──
/** Un tejado a dos aguas sobre su casa, que nace bien abajo. La cumbrera corre por `eje`, entre `a0` y `a1`; `c` es su línea y `m` el medio ancho. */
const casa = (o: Obra, eje: 'x' | 'z', c: number, a0: number, a1: number, m: number, alero: number, cima: number, teja: Mat = 'pieza', fondo = -30): void => {
  const P = (u: number, y: number, a: number): P3 => (eje === 'z' ? [c + u, y, a] : [a, y, c + u]);
  for (const s of [-1, 1]) {
    o.casco([a0, a1].flatMap((a): P3[] => [P(s * m, alero, a), P(0, cima, a), P(0, cima - 0.6, a), P(s * m, alero - 0.5, a)]), teja);
    for (const f of [0.22, 0.44, 0.66]) { const u = s * m * (1 - f), y = alero + (cima - alero) * f + 0.04; viga(o, P(u, y, a0 - 0.06), P(u, y, a1 + 0.06), 0.3, 0.14, teja === 'viga' ? 'pieza' : 'viga'); } // las hiladas
    viga(o, P(s * (m - 0.05), alero - 0.32, a0 - 0.1), P(s * (m - 0.05), alero - 0.32, a1 + 0.1), 0.4, 0.45);
    for (const a of [a0 + 0.1, a1 - 0.1]) viga(o, P(s * m, alero - 0.1, a), P(0, cima - 0.08, a), 0.35, 0.45); // los cabios del piñón
  }
  viga(o, P(0, cima, a0 - 0.2), P(0, cima, a1 + 0.2), 0.95, 0.24, 'viga'); // el caballete
  const v = m - 0.7, w = (a: number): P3[] => [P(-v, alero - 0.3, a), P(v, alero - 0.3, a), P(0, cima - 0.55, a)];
  o.casco([...w(a0 + 0.45), ...w(a0 + 1)], 'muro'); o.casco([...w(a1 - 1), ...w(a1 - 0.45)], 'muro');
  const x0 = eje === 'z' ? c - v : a0 + 0.45, x1 = eje === 'z' ? c + v : a1 - 0.45, z0 = eje === 'z' ? a0 + 0.45 : c - v, z1 = eje === 'z' ? a1 - 0.45 : c + v;
  bloque(o, x0, x1, fondo, alero - 0.3, z0, z1, 'muro');
  bloque(o, x0 - 0.25, x1 + 0.25, alero - 3.6, alero - 3.2, z0 - 0.25, z1 + 0.25, 'pieza'); // el cordón de piedra
};
/** Chimenea de ladrillo: fuste, sombrerete y sus dos caños de barro, uno más alto. */
const chimenea = (o: Obra, x: number, z: number, y0: number, y1: number, l = 1.7): void => {
  bloque(o, x - l / 2, x + l / 2, y0, y1 - 0.4, z - l / 2, z + l / 2, 'muro'); bloque(o, x - l / 2 - 0.25, x + l / 2 + 0.25, y1 - 0.4, y1, z - l / 2 - 0.25, z + l / 2 + 0.25, 'pieza');
  cil(o, x - l * 0.22, y1, z - l * 0.18, 0.32, 0.25, 0.9, 6, 'viga'); cil(o, x + l * 0.22, y1, z + l * 0.2, 0.3, 0.22, 0.55, 6, 'viga');
};
/** La veleta: un gallo de hierro de perfil sobre la cruz de los vientos. Mira hacia +X. */
const gallo = (o: Obra, x: number, y: number, z: number): void => {
  const placa = (ps: P2[], g = 0.16): void => { o.casco(ps.flatMap(([u, v]): P3[] => [[x + u, y + v, z - g / 2], [x + u, y + v, z + g / 2]]), 'viga'); };
  viga(o, [x, y - 2.6, z], [x, y + 0.4, z], 0.22); viga(o, [x - 1.7, y - 1.2, z], [x + 1.7, y - 1.2, z], 0.14); viga(o, [x, y - 1.2, z - 1.7], [x, y - 1.2, z + 1.7], 0.14);
  placa([[1.7, -1.55], [2.5, -1.2], [1.7, -0.85]]); placa([[-1.7, -1.2], [-2.5, -0.75], [-2.3, -1.2], [-2.5, -1.65]]); // punta y cola de la flecha
  placa([[-0.9, 0.35], [-0.4, 0.3], [0.9, 0.7], [1.0, 1.5], [0.2, 1.7], [-0.9, 1.3]], 0.3); // el cuerpo
  placa([[0.55, 1.1], [1.15, 1.1], [1.5, 2.5], [0.85, 2.6]], 0.26); placa([[0.85, 2.45], [1.55, 2.4], [1.7, 2.95], [1.1, 3.05]], 0.3); // cuello y cabeza
  placa([[1.6, 2.55], [2.15, 2.55], [1.65, 2.85]]); placa([[1.55, 2.4], [1.75, 2.0], [1.4, 2.2]]); // pico y barbilla
  placa([[1.05, 3.0], [1.2, 3.55], [1.38, 3.1]]); placa([[1.36, 3.02], [1.62, 3.5], [1.7, 2.93]]); // la cresta
  placa([[-0.8, 1.2], [-1.5, 2.3], [-2.2, 2.7], [-1.6, 2.1], [-1.0, 0.9]]); placa([[-0.9, 0.9], [-2.0, 1.9], [-2.9, 1.9], [-1.9, 1.35], [-1.0, 0.55]]); placa([[-0.9, 0.6], [-2.0, 1.0], [-2.7, 0.6], [-1.6, 0.6], [-0.85, 0.35]]); // tres plumas
  for (const u of [-0.15, 0.4]) placa([[u, 0.45], [u + 0.18, 0.45], [u + 0.1, 0.1], [u - 0.02, 0.1]]);
};
/** Los tejados del castillo: se corre por cumbreras y faldones de cuatro casas, se cruza una buhardilla por dentro y se sale por la torre; la aguja con su veleta manda. */
function tejados(): Obra {
  const o = new Obra('tejados', 'puente', true);
  o.volumen(-23, -14, 0, 23, 34, 72).vacio(0, -11, 36, 46, 72); o.salida(0, 12, 72);
  // la azotea de entrada, sobre su torreón
  bloque(o, -6, 6, -1, 0, 0, 8.6, 'piso'); bloque(o, -5.4, 5.4, -30, -1, 0.3, 8.2, 'muro');
  for (const x of [-5.4, 5.4]) o.casco([-0.55, 0.55].flatMap((d): P3[] => [[x + d, -1, 0.4], [x + d, -1, 8.2], [x * 0.95 + d, -3, 0.4], [x * 0.95 + d, -3, 8.2]]), 'pieza');
  for (const x of [-5.6, 5.6]) { bloque(o, x - 0.4, x + 0.4, 0, 0.6, 0, 8.6, 'muro'); for (const z of [1, 3.3, 5.6, 7.9]) bloque(o, x - 0.4, x + 0.4, 0.6, 1.5, z - 0.6, z + 0.6, 'muro'); }
  // la nave larga, el crucero y el ala de la buhardilla
  casa(o, 'z', -1, 9, 29.4, 7, 0.5, 5);
  casa(o, 'x', 35, -17, 9, 5.6, 3.6, 8, 'viga');
  casa(o, 'z', 8, 41, 57, 7.6, 1.5, 6.4);
  // la buhardilla: se entra por una punta y se sale por la otra
  { const y = 6.4;
    bloque(o, 4.2, 11.8, y - 0.5, y, 43.6, 53.4, 'pieza');
    for (const s of [-1, 1]) { const x = 8 + s * 3.45; bloque(o, x - 0.35, x + 0.35, y, y + 3.4, 44, 46.6, 'muro'); bloque(o, x - 0.35, x + 0.35, y, y + 3.4, 50.4, 53, 'muro'); bloque(o, x - 0.35, x + 0.35, y, y + 1, 46.6, 50.4, 'muro'); bloque(o, x - 0.35, x + 0.35, y + 2.9, y + 3.4, 46.6, 50.4, 'muro'); viga(o, [x, y + 1, 48.5], [x, y + 2.9, 48.5], 0.18);
      o.casco([44, 53].flatMap((z): P3[] => [[8 + s * 4.4, y + 3.1, z - 0.6 * (z < 48 ? 1 : -1)], [8, y + 6.4, z - 0.6 * (z < 48 ? 1 : -1)], [8, y + 6, z - 0.6 * (z < 48 ? 1 : -1)], [8 + s * 4.4, y + 2.75, z - 0.6 * (z < 48 ? 1 : -1)]]), 'pieza');
      for (const z of [44.2, 52.8]) { bloque(o, 8 + s * 2.6 - 0.5, 8 + s * 2.6 + 0.5, y, y + 3.4, z - 0.25, z + 0.25, 'viga'); }
    }
    for (const z of [44.2, 52.8]) { bloque(o, 4.6, 11.4, y + 3.4, y + 3.8, z - 0.3, z + 0.3, 'viga'); o.casco([-0.2, 0.2].flatMap((d): P3[] => [[4.7, y + 3.8, z + d], [11.3, y + 3.8, z + d], [8, y + 6.1, z + d]]), 'muro'); }
    viga(o, [8, y + 6.45, 43.2], [8, y + 6.45, 53.8], 0.7, 0.3);
    o.adorno('ventana', 11.2, y + 2, 45.4, 0.12, 1.2, 0.7).adorno('ventana', 4.8, y + 2, 51.6, 0.12, 1.2, 0.7);
    bloque(o, 9.6, 10.9, y, y + 1, 50.8, 52.6, 'viga'); bloque(o, 9.5, 11, y + 1, y + 1.2, 50.7, 52.7, 'pieza'); // el arcón del desván
  }
  // la torre de la aguja, con su veleta
  { const x = -14, z = 51;
    cil(o, x, -30, z, 4.4, 4.4, 42, 8, 'muro');
    for (const y of [-1, 9.4]) cil(o, x, y, z, 4.75, 4.75, 0.6);
    cil(o, x, 12, z, 4.4, 5.3, 1.2); cil(o, x, 13.2, z, 5.3, 5.3, 0.4);
    cil(o, x, 13.6, z, 5, 2.6, 4.4, 8, 'viga'); cil(o, x, 18, z, 2.6, 0.9, 4.6, 8, 'viga'); cil(o, x, 22.6, z, 0.9, 0.25, 2.2, 8, 'viga');
    cil(o, x, 17.8, z, 2.85, 2.85, 0.4); cil(o, x, 22.4, z, 1.15, 1.15, 0.4);
    for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; viga(o, [x + Math.sin(a) * 4.55, 13.6, z + Math.cos(a) * 4.55], [x + Math.sin(a) * 4.55, 16, z + Math.cos(a) * 4.55], 0.22); }
    gallo(o, x, 27.2, z);
    for (const y of [2, 5.6]) { o.adorno('ventana', x, y, z - 4.1, 0.7, 1.8, 0.14); o.adorno('ventana', x + 4.1, y - 1, z, 0.14, 1.8, 0.7); }
    // el balcón de la torre, adonde llega el tendedero
    for (let k = 0; k < 3; k++) o.casco([[x + 4, 7.4, z - 3 + k * 3 - 0.3], [x + 4, 7.4, z - 3 + k * 3 + 0.3], [x + 4, 9.4, z - 3 + k * 3 - 0.3], [x + 4, 9.4, z - 3 + k * 3 + 0.3], [x + 6.6, 9.4, z - 3 + k * 3 - 0.3], [x + 6.6, 9.4, z - 3 + k * 3 + 0.3]], 'pieza');
    bloque(o, x + 3.9, x + 7, 9.4, 10, z - 3.6, z + 3.6, 'piso');
  }
  // el faldón que sube a la puerta de salida
  { const c0 = 5, c1 = 0, y0 = 6.4, y1 = 12, z0 = 55.2, z1 = 64.6, m = 4.2;
    o.rampa(c0, y0, z0, c1, y1, z1, 2.6, 0.5, 'viga');
    for (const s of [-1, 1]) o.casco([[c0 + s * 1.3, y0 - 0.02, z0], [c0 + s * m, y0 - 2.6, z0], [c0 + s * m, y0 - 3.1, z0], [c0 + s * 1.3, y0 - 0.5, z0], [c1 + s * 1.3, y1 - 0.02, z1], [c1 + s * m, y1 - 2.6, z1], [c1 + s * m, y1 - 3.1, z1], [c1 + s * 1.3, y1 - 0.5, z1]], 'pieza');
    o.casco([[c0 - 3.4, -30, z0 + 1], [c0 + 3.4, -30, z0 + 1], [c1 + 3.4, -30, z1], [c1 - 3.4, -30, z1], [c0 - 3.4, y0 - 2.8, z0 + 1], [c0 + 3.4, y0 - 2.8, z0 + 1], [c1 + 3.4, y1 - 2.8, z1], [c1 - 3.4, y1 - 2.8, z1], [c0, y0 - 0.55, z0 + 1], [c1, y1 - 0.55, z1]], 'muro'); }
  // la puerta del final, entre dos garitas
  bloque(o, -6.4, 6.4, 11, 12, 64.4, 72, 'piso'); bloque(o, -5.6, 5.6, -30, 11, 64.9, 71.7, 'muro');
  for (const x of [-4.8, 4.8]) { cil(o, x, 12, 70.4, 1.5, 1.5, 6.4, 8, 'muro'); cil(o, x, 18.4, 70.4, 1.9, 1.9, 0.5); cil(o, x, 18.9, 70.4, 1.8, 0.1, 3.6, 8, 'viga'); }
  bloque(o, -3.4, 3.4, 17.6, 18.4, 69.9, 70.9, 'pieza'); for (const x of [-2.2, 0, 2.2]) bloque(o, x - 0.5, x + 0.5, 18.4, 19.3, 70, 70.8, 'muro');
  for (const x of [-6, 6]) for (const z of [65.4, 67.8]) bloque(o, x - 0.4, x + 0.4, 12, 13.1, z - 0.6, z + 0.6, 'muro');

  // chimeneas, cada una en su faldón
  chimenea(o, 3.6, 13.5, 1, 6.6); chimenea(o, -5.4, 22.5, 1, 6.8); chimenea(o, -11, 37.4, 4, 10.4, 2); chimenea(o, 4.4, 32.2, 3.6, 9.4); chimenea(o, 13.4, 47, 0.8, 8.6, 2.2); chimenea(o, 2.4, 55.2, 1, 8.4, 1.5);
  // ventanas encendidas en las fachadas
  for (const z of [13, 19, 25]) for (const x of [-7.3, 5.3]) o.adorno('ventana', x, -5.4, z, 0.14, 2.2, 1);
  for (const x of [-13, -6, 1]) o.adorno('ventana', x, -2.4, 30.1, 1, 2.2, 0.14);
  for (const z of [45, 50]) o.adorno('ventana', 15, -4.4, z, 0.14, 2.2, 1);
  // el tendedero: de la chimenea grande del crucero al balcón de la torre; y el humo que levanta
  o.riel('cadena', [[-10, 11.2, 37], [-9, 11.8, 41], [-8.6, 10.6, 45.6], [-8.6, 10.2, 49]]);
  o.riel('cadena', [[0.6, 6, 24], [3.6, 9.6, 30], [8.4, 10.8, 37], [9, 8.2, 43]]);
  o.vapor(13.4, 9.8, 47, 1.4, 10, 3.4, 0, 16).viento(-16, 8.4, 36, 3.6, 24, 3.6, 14).vapor(-11, 11.4, 37.4, 1.3, 9, 3, 0.5, 16);
  o.puesto('suelo', [0, 0, 6], [-1, 5.15, 16], [-1, 5.15, 26], [-5, 8.15, 35], [8, 6.4, 48], [-7.8, 10, 51], [0, 12, 68])
    .puesto('percha', [8, 13.05, 48.5], [-1, 5.15, 10.6], [-9, 10, 49])
    .puesto('aire', [-2, 11, 20], [9, 13, 33], [-9, 17, 44]);
  o.disco('tiempo', [8, 7.6, 49.6]).disco('vida', [-8, 11.2, 53.4]).ancla([-14, 24, 43], [6, 20, 24], [2, 20, 58]);
  return o.ruta([0, 0, 2], [0, 0, 7], [-1, 1, 10], [-1, 5.12, 13], [-1, 5.12, 19], [-1, 5.12, 25], [-1, 5.12, 29], [-1, 5.8, 31.6], [0, 8.1, 35], [6, 8.1, 35], [8, 7, 38], [8, 6.4, 43.9], [8, 6.4, 48.5], [8, 6.4, 53], [5, 6.4, 55.4], [3.3, 8.2, 58.2], [0.3, 11.6, 63.8], [0, 12, 68], [0, 12, 70.6]);
}

// ── MOONSHINE ──
/** Un cuerpo torneado: un tronco entre cada par de [altura, radio]. */
const torno = (o: Obra, x: number, z: number, perfil: P2[], n = 12, mat: Mat = 'piso'): void => { for (let i = 0; i + 1 < perfil.length; i++) cil(o, x, perfil[i][0], z, perfil[i][1], perfil[i + 1][1], perfil[i + 1][0] - perfil[i][0], n, mat); };
/** Un tonel parado: panza, tapas y sus tres aros. */
const tonel = (o: Obra, x: number, y: number, z: number, r = 0.9, h = 2): void => {
  torno(o, x, z, [[y, r * 0.8], [y + h / 2, r], [y + h, r * 0.8]], 8, 'pieza');
  for (const [f, k] of [[0.08, 0.87], [0.5, 1.05], [0.86, 0.87]]) cil(o, x, y + h * f, z, r * k, r * k, 0.14, 8, 'viga');
};
/** Un anillo plano por tramos, entre dos radios y dos ángulos; 0 mira a la entrada y 90 a +X. */
const gajos = (o: Obra, x: number, z: number, r0: number, r1: number, u0: number, u1: number, y0: number, y1: number, g: number, mat: Mat, paso = 15): void => {
  const n = Math.max(1, Math.round((u1 - u0) / paso));
  for (let k = 0; k < n; k++) o.casco([k, k + 1].flatMap((i): P3[] => { const a = ((u0 + ((u1 - u0) * i) / n) * Math.PI) / 180, y = y0 + ((y1 - y0) * i) / n; return [r0, r1].flatMap((r): P3[] => [[x + Math.sin(a) * r, y, z - Math.cos(a) * r], [x + Math.sin(a) * r, y - g, z - Math.cos(a) * r]]); }), mat);
};
const enAro = (x: number, z: number, u: number, r: number, y: number): P3 => [x + Math.sin((u * Math.PI) / 180) * r, y, z - Math.cos((u * Math.PI) / 180) * r];
/** La destilería clandestina: el alambique de cobre sobre su horno, el cuello de cisne y el serpentín que se sube en caracol alrededor de la tina. */
function alambique(): Obra {
  const o = new Obra('alambique', 'pozo');
  const ps: P2[] = [[-7, 0], [7, 0], [11, 10], [19, 19], [24, 31], [21, 42], [10, 49], [-10, 49], [-21, 42], [-24, 31], [-19, 19], [-11, 10]];
  recinto(o, ps, 0, 40, [[0, 1, 6.5], [6, 24, 29.5], [3, 27, 34, 6], [9, 27, 34, 6]]); o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 24, 49);
  losa(o, ps, [0, 28], 1, 1); losa(o, ps, [0, 28], 40, 1, 0.55);
  const X = 2, Z = 31; // el eje del alambique

  // el horno: siete paños de ladrillo y, al frente, la boca con su arco
  for (let k = 1; k < 8; k++) { const u = k * 45; o.casco([u - 22.5, u + 22.5].flatMap((a): P3[] => [enAro(X, Z, a, 4.8, 1), enAro(X, Z, a, 7, 1), enAro(X, Z, a, 4.8, 5.2), enAro(X, Z, a, 7, 5.2)]), 'muro'); }
  { const zf = Z - 7 * Math.cos(Math.PI / 8), zb = Z - 4.8 * Math.cos(Math.PI / 8);
    for (const s of [-1, 1]) o.casco([1, 5.2].flatMap((y): P3[] => [[X + s * 2.68, y, zf], [X + s * 1.5, y, zf], [X + s * 1.84, y, zb], [X + s * 1.5, y, zb]]), 'muro');
    bloque(o, X - 1.5, X + 1.5, 4.5, 5.2, zf, zb, 'muro');
    for (let i = 0; i < 7; i++) { const q = (k: number, r: number): P2 => { const a = -Math.PI / 2 + (k / 7) * Math.PI; return [X + Math.sin(a) * r, 2.6 + Math.cos(a) * r]; }; o.casco([zf - 0.28, zf].flatMap((z): P3[] => [q(i + 0.04, 1.5), q(i + 0.96, 1.5), q(i + 0.04, 2.15), q(i + 0.96, 2.15)].map(([x, y]): P3 => [x, y, z])), 'pieza'); }
    for (const s of [-1, 1]) bloque(o, X + s * 1.83 - 0.33, X + s * 1.83 + 0.33, 1, 2.6, zf - 0.28, zf, 'pieza'); }
  o.adorno('brasa', X, 1.12, Z - 4.3, 2.9, 0.2, 3.6, 0, 'horno');
  for (const [x, z, k] of [[-0.8, -5, 0.8], [0.3, -4.1, 1], [0.9, -5.5, 0.6], [-0.4, -3.4, 0.7]]) o.prisma(X + x, 1.1, Z + z, k * 1.1, k, k * 0.45, k * 0.4, k * 0.7, 'viga');
  for (let k = -1; k <= 1; k++) bloque(o, X + k * 0.8 - 0.09, X + k * 0.8 + 0.09, 1, 2, Z - 6.75, Z - 6.6, 'viga');
  cil(o, X, 5.2, Z, 7.4, 7.4, 0.8, 8, 'pieza');
  // la caldera, la cabeza y sus cinchos remachados
  torno(o, X, Z, [[6, 5.4], [7.6, 6.9], [10, 7.2], [12, 6.3], [13.6, 4.7], [14.6, 3.2]], 12, 'viga');
  for (const [y, r] of [[7.5, 7.05], [9.9, 7.35], [12, 6.45]]) cil(o, X, y, Z, r, r, 0.3, 12, 'pieza');
  cil(o, X, 14.6, Z, 3.45, 3.45, 0.8, 12, 'pieza'); torno(o, X, Z, [[15.4, 2.9], [17.2, 4], [19, 3.7], [20.8, 2.4], [22.4, 1.5]], 12, 'viga');
  cil(o, X, 17.1, Z, 4.12, 4.12, 0.3, 12, 'pieza'); cil(o, X, 22.4, Z, 1.8, 1.8, 0.5, 8, 'pieza');
  // la mirilla con su tapa y el grifo de la caldera
  tubo(o, [[X, 10.5, Z - 6.9], [X, 10.5, Z - 7.6]], 1.1, 8, 'viga'); viga(o, [X - 0.9, 10.5, Z - 7.66], [X + 0.9, 10.5, Z - 7.66], 0.14); viga(o, [X, 9.6, Z - 7.66], [X, 11.4, Z - 7.66], 0.14);
  // el cuello de cisne
  const VX = -15, VZ = 31;
  tubo(o, [[X, 22.8, Z], [X, 25.6, Z], [X - 2, 28, Z], [X - 5.5, 29, Z], [X - 9.5, 28, Z], [X - 13.5, 25.5, Z], [VX, 22.4, Z], [VX, 19.4, Z]], [1.5, 1.4, 1.3, 1.15, 1.05, 0.95, 0.85, 0.85], 8, 'viga');
  for (const [x, y] of [[X, 25.6], [VX, 22.4]]) cil(o, x, y - 0.2, Z, x === X ? 1.62 : 1.05, x === X ? 1.62 : 1.05, 0.4, 8, 'pieza');

  // la tina de enfriar, de duelas, y el serpentín que la rodea: se sube por él
  torno(o, VX, VZ, [[1, 3.6], [9, 3.9], [19, 3.5]], 12, 'pieza');
  for (const [y, r] of [[2, 3.75], [8.8, 4.05], [17.6, 3.7]]) cil(o, VX, y, VZ, r, r, 0.4, 12, 'viga');
  cil(o, VX, 19, VZ, 3.8, 3.8, 0.4, 12, 'viga');
  gajos(o, VX, VZ, 3.5, 6.4, 0, 450, 1.05, 15, 0.5, 'piso');
  { const coil: P3[] = []; for (let k = 0; k <= 30; k++) { const u = k * 15; coil.push(enAro(VX, VZ, u, 6.75, 1.05 + (13.95 * u) / 450 + 0.05)); } tubo(o, coil, 0.42, 6, 'viga');
    for (let u = 45; u <= 435; u += 45) { const y = 1.05 + (13.95 * u) / 450; viga(o, enAro(VX, VZ, u, 3.6, y - 2.4), enAro(VX, VZ, u, 6, y - 0.6), 0.3, 0.4); } }
  // la canilla y la tinaja donde gotea lo que no se cuenta
  tubo(o, [enAro(VX, VZ, 40 - 80, 3.6, 3.4), enAro(VX, VZ, -40, 7.4, 3.4), enAro(VX, VZ, -40, 7.4, 2.9)], 0.22, 6, 'viga');
  { const [x, , z] = enAro(VX, VZ, -40, 7.4, 0); torno(o, x, z, [[1, 0.6], [1.7, 1], [2.3, 0.85], [2.6, 0.4], [2.9, 0.55]], 8, 'viga'); for (const [dx, dz] of [[1.7, -0.4], [0.9, -1.7]]) torno(o, x + dx, z + dz, [[1, 0.4], [1.45, 0.65], [1.9, 0.3], [2.15, 0.36]], 8, 'pieza'); }

  // el andén alrededor de la cabeza, con su baranda, y la pasarela que llega del serpentín
  gajos(o, X, Z, 3.2, 6.4, 0, 360, 15, 15, 0.5, 'pieza', 30);
  for (let k = 0; k < 8; k++) { const u = k * 45 + 22.5; viga(o, enAro(X, Z, u, 4.2, 12.9), enAro(X, Z, u, 6, 14.6), 0.35, 0.4); if (u > 255 && u < 300) continue; if (u > 0 && u < 45) continue; const [x, , z] = enAro(X, Z, u, 6.2, 15); bloque(o, x - 0.14, x + 0.14, 15, 16.1, z - 0.14, z + 0.14, 'viga'); }
  o.rampa(VX + 4.8, 15, VZ, X - 6, 15, Z, 2.6, 0.5, 'pieza'); for (const d of [-1.15, 1.15]) viga(o, [VX + 3.6, 14.2, VZ + d], [X - 4.4, 14.2, Z + d], 0.3, 0.4);

  // la galería de los toneles, atrás, y el descanso de la salida
  o.rampa(5.4, 15, 35.4, 13, 19.5, 39, 3, 0.5, 'pieza');
  bloque(o, 10, 19.4, 19, 19.5, 38.4, 43.4, 'pieza');
  for (const [x, z] of [[18.4, 39], [18.4, 42.6], [11, 42.6]]) bloque(o, x - 0.4, x + 0.4, 1, 19, z - 0.4, z + 0.4, 'viga');
  o.rampa(11, 19.5, 42, 4.6, 24, 46, 3, 0.5, 'pieza');
  bloque(o, -6, 6, 23, 24, 43.6, 48.4, 'piso'); for (const x of [-5.2, 5.2]) { cil(o, x, 1, 45.4, 1.2, 0.8, 20); cil(o, x, 21, 45.4, 0.8, 1.7, 2); }
  for (const x of [-4.6, -2.4]) tonel(o, x, 24, 47, 0.8, 1.6);
  tonel(o, 17, 19.5, 42, 0.95, 2.1); tonel(o, 15.2, 19.5, 42.4, 0.8, 1.7);
  // el entrepiso del este, con la bodega
  bloque(o, 14, 22, 7.5, 8, 24, 37, 'pieza');
  for (const z of [24.6, 30.5, 36.4]) { bloque(o, 14.2, 14.9, 1, 7.5, z - 0.35, z + 0.35, 'viga'); viga(o, [14.6, 5.2, z], [17, 7.4, z], 0.3, 0.35); }
  for (const [x, z] of [[20.2, 27], [20.6, 29.2], [20.4, 33.6], [19.6, 35.6], [18.6, 34.2]]) tonel(o, x, 8, z);
  tonel(o, 20.4, 10, 28.1, 0.75, 1.5);
  for (const [x, z] of [[19.6, 26.4], [20.6, 28.8], [20.4, 31.4], [19.2, 33.4], [18.4, 35.6], [-9, 44.5], [-11, 43.6], [-9.6, 42.4]]) tonel(o, x, 1, z, 1.1, 2.4);
  // la tina del mosto: se le cae encima y devuelve
  for (let k = 0; k < 10; k++) { const u = k * 36; o.casco([u, u + 36].flatMap((a): P3[] => [enAro(14, 16, a, 2.3, 1), enAro(14, 16, a, 2.8, 1), enAro(14, 16, a, 2.5, 3), enAro(14, 16, a, 3, 3)]), 'pieza'); }
  for (const y of [1.3, 2.5]) for (let k = 0; k < 10; k++) { const u = k * 36, r = y > 2 ? 3 : 2.85; viga(o, enAro(14, 16, u, r, y), enAro(14, 16, u + 36, r, y), 0.16, 0.3); }
  o.tambor(14, 3, 16, 2.3, 17); o.adorno('brasa', 14, 2.6, 16, 3, 0.1, 3);
  // el molino del grano: la muela de canto rueda sobre la solera, tirada por su eje
  cil(o, -12, 1, 15, 2.3, 2.3, 0.7, 10, 'muro'); cil(o, -12, 1.7, 15, 2, 2, 0.25, 10, 'pieza'); cil(o, -12, 1.95, 15, 0.35, 0.3, 2.2, 6, 'viga');
  tubo(o, [[-11.2, 3.2, 15], [-10.6, 3.2, 15]], 1.25, 10, 'pieza'); tubo(o, [[-10.62, 3.2, 15], [-10.45, 3.2, 15]], 0.35, 8, 'viga');
  viga(o, [-12, 3.2, 15], [-8.8, 3.2, 15], 0.22); viga(o, [-12, 3.9, 15], [-11.3, 3.3, 15], 0.18);
  for (const [x, z] of [[-14.6, 17.4], [-15.4, 15.4], [-13.8, 18.8]]) torno(o, x, z, [[1, 0.75], [1.7, 0.9], [2.3, 0.5], [2.6, 0.62]], 7, 'muro');

  o.viento(12.5, 1, 45, 3.6, 24, 3.6, 14).viento(-6.6, 1, 40, 3, 18, 3, 14);
  o.vapor(X + 4, 15, Z - 3, 1, 8, 3.4, 0.4, 16);
  o.riel('cadena', [[-4.6, 24.6, 44.4], [-10, 22, 39], [-11, 18.6, 34], [-10.4, 16, 31.4]]);
  o.puesto('suelo', [0, 1, 10], [-10, 1, 20], [9, 1, 20], [11.6, 1, 30], [X, 15, Z - 5.2], [16, 8, 31], [0, 24, 46])
    .puesto('percha', [VX, 19.4, VZ - 2.4], [15, 19.5, 40], [15.4, 8, 26])
    .puesto('aire', [0, 14, 12], [-6, 24, 20], [12, 26, 30]);
  o.disco('tiempo', [16, 9.4, 33]).disco('vida', [VX, 20.6, VZ - 1.6]).ancla([0, 34, 20], [-8, 34, 42], [14, 30, 30]);
  const sube: P3[] = []; for (let u = 0; u <= 450; u += 30) sube.push(enAro(VX, VZ, u, 5, 1.05 + (13.95 * u) / 450));
  return o.ruta([0, 1, 2], [-5, 1, 14], [-10, 1, 22], ...sube, [VX + 7, 15, VZ], [X - 5, 15, Z], enAro(X, Z, 315, 5, 15), enAro(X, Z, 0, 5.2, 15), enAro(X, Z, 45, 5, 15), [5.6, 15, 35.6], [13, 19.5, 39], [11.4, 19.5, 41.8], [4.6, 24, 46], [0, 24, 47.4]);
}

// ── RIB CAGE ──
/** Rampa de piedra maciza: la losa y, debajo, el muro que la carga. */
const rampaMaciza = (o: Obra, a: P3, b: P3, w: number): void => {
  o.rampa(...a, ...b, w, 0.7, 'piso');
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n: P2 = [(b[2] - a[2]) / l, -(b[0] - a[0]) / l], m = w / 2 - 0.25, v: P3[] = [];
  for (const f of [1.3 / (b[1] - a[1]), 0.995]) { const x = a[0] + (b[0] - a[0]) * f, z = a[2] + (b[2] - a[2]) * f, y = a[1] + (b[1] - a[1]) * f - 0.72; for (const s of [-m, m]) v.push([x + n[0] * s, a[1], z + n[1] * s], [x + n[0] * s, y, z + n[1] * s]); }
  o.casco(v, 'muro');
};
/** El castillo se levantó alrededor de una bestia muerta: se sube por la cola, se camina por el espinazo y se sale por la boca. Los herreros sierran sus huesos y los templan debajo del cráneo. */
function costillar(): Obra {
  const o = new Obra('costillar', 'pasillo');
  const ps: P2[] = [[-4, 0], [4, 0], [11, 9], [17, 23], [18.5, 37], [16.5, 51], [11, 64], [4.5, 74], [-4.5, 74], [-11, 64], [-16.5, 51], [-18.5, 37], [-17, 23], [-11, 9]];
  recinto(o, ps, 0, 30, [[0, 1, 6.5], [7, 10, 15.5], [3, 18, 25, 7], [11, 18, 25, 7], [5, 17, 24, 6], [9, 17, 24, 6]]);
  o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 10, 74);
  losa(o, ps, [0, 37], 1, 1); losa(o, ps, [0, 37], 30, 1, 0.5);
  for (const s of [-1, 1]) for (const [x, z] of [[10.2, 9.6], [16, 23.3], [17.4, 37], [15.5, 50.8]]) { cil(o, s * x, 1, z, 0.8, 0.8, 26.6, 8, 'muro'); cil(o, s * x, 27.6, z, 0.8, 1.4, 1.4); }
  for (const z of [33.7, 43.1]) bloque(o, -13, 13, 28, 29, z - 0.5, z + 0.5, 'viga'); // los tirantes de donde cuelga el espinazo

  // ── la bestia: el espinazo, de la punta de la cola a la nuca. Cada nudo: x, altura donde se pisa, z, medio ancho y grueso
  const N: [number, number, number, number, number][] = [
    [7, 1.05, 6, 0.8, 0.9], [6.4, 1.9, 8.4, 1, 1], [5.4, 3.1, 10.8, 1.15, 1.2], [4.1, 4.5, 13.1, 1.3, 1.4], [2.7, 6, 15.3, 1.45, 1.6], [1.3, 7.6, 17.5, 1.6, 1.7], [0.3, 9.2, 19.9, 1.7, 1.8],
    [0, 10.6, 22.5, 1.8, 1.9], [0, 11.7, 25.1, 1.8, 1.9], [0, 12.5, 28, 1.8, 1.9], [0, 13.1, 31.4, 1.8, 1.9], [0, 13.5, 34.8, 1.8, 1.9], [0, 13.7, 38.2, 1.8, 1.9], [0, 13.7, 41.6, 1.8, 1.9], [0, 13.5, 45, 1.8, 1.9], [0, 13.1, 48.4, 1.75, 1.8],
    [0, 12.7, 51.4, 1.6, 1.6], [0, 12.2, 54.4, 1.5, 1.5], [0, 11.6, 57.4, 1.45, 1.35], [0, 10.06, 60.8, 1.4, 1.2]];
  const lado = N.map((_, i): P2 => { const a = N[Math.max(0, i - 1)], b = N[Math.min(N.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [(b[2] - a[2]) / l, -(b[0] - a[0]) / l]; });
  /** Sección del hueso en la fracción f del tramo i: chata arriba, angosta abajo. */
  const seccion = (i: number, f: number, k: number, baja: number): P3[] => {
    const q = (j: number): number => N[i][j] + (N[i + 1][j] - N[i][j]) * f, nx = lado[i][0] + (lado[i + 1][0] - lado[i][0]) * f, nz = lado[i][1] + (lado[i + 1][1] - lado[i][1]) * f, w = q(3) * k, g = q(4), y = q(1) - baja, piso = q(2) > 57 ? 10 : 1;
    return ([[1, 0], [1.08, 0.4], [0.55, 1]] as P2[]).flatMap(([u, d]) => [-1, 1].map((s): P3 => [q(0) + nx * w * u * s, Math.max(piso, y - d * (g - baja)), q(2) + nz * w * u * s]));
  };
  for (let i = 0; i + 1 < N.length; i++) {
    o.casco([...seccion(i, 0.09, 1, 0), ...seccion(i, 0.91, 1, 0)], 'viga');
    if (i + 2 < N.length) o.casco([...seccion(i, 0.91, 0.86, 0.1), ...seccion(i + 1, 0.09, 0.86, 0.1)], 'pieza'); // el disco entre dos vértebras
    if (i < 1 || i > 16) continue;
    const c = seccion(i, 0.5, 1, 0), x = (c[0][0] + c[1][0]) / 2, y = c[0][1], z = c[0][2] / 2 + c[1][2] / 2, w = N[i][3], [nx, nz] = lado[i], alto = i < 6 ? 0.5 + i * 0.16 : i < 15 ? 2.1 : 1.3;
    for (const s of [-1, 1]) {
      const p = (u: number, v: number, t: number): P3 => [x + nx * u * s - nz * t, y + v, z + nz * u * s + nx * t];
      // la doble hilera de púas, que hace de baranda, y las aletas de los costados
      if (i !== 7) o.casco([p(w - 0.42, -0.1, -0.55), p(w - 0.42, -0.1, 0.55), p(w + 0.12, -0.3, 0.5), p(w + 0.12, -0.3, -0.5), p(w + 0.1 + alto * 0.3, alto, -0.75 - alto * 0.25), p(w + 0.25 + alto * 0.3, alto - 0.1, -0.5 - alto * 0.25)], 'viga');
      if (i < 6) o.casco([p(w * 0.9, -0.45, -0.7), p(w * 0.9, -0.45, 0.7), p(w * 0.9, -1, 0), p(w + 0.9, -0.75, -0.5), p(w + 0.9, -0.75, 0), p(w + 0.9, -0.95, -0.25)], 'viga');
    }
  }
  // las cunas de piedra que cargan la cola
  for (const i of [3, 5]) { const [x, y, z, , g] = N[i]; cil(o, x, 1, z, 1.35, 1, y - g - 1.3); cil(o, x, y - g - 0.3, z, 1, 1.5, 0.42); }

  // las costillas: arcos que salen del espinazo y se clavan en zapatas de piedra
  const A = [7.4, 9, 10, 10.4, 10.2, 9.4, 8.2];
  A.forEach((a, k) => {
    const y = N[9 + k][1], z = N[9 + k][2], P = (s: number): P3[] => [[s * 1.3, y - 0.95, z], [s * a * 0.5, y - 0.35, z - 0.2], [s * a * 0.84, y - 2.5, z - 0.6], [s * a, y - 6, z - 1.1], [s * a * 0.94, y - 9.2, z - 1.6], [s * a * 0.78, 1.3, z - 2]];
    for (const s of [-1, 1]) {
      const pts = P(s);
      if (s < 0 && k === 3) { tubo(o, [pts[0], pts[1], pts[2]], [0.62, 0.6, 0.55], 6, 'viga'); continue; } // la que ya serraron
      tubo(o, pts, [0.62, 0.62, 0.58, 0.52, 0.45, 0.36], 6, 'viga');
      cil(o, pts[5][0], 1, pts[5][2], 0.85, 0.62, 0.7, 6, 'muro');
    }
  });
  tubo(o, [[-7.4, 1.5, 35], [-5.2, 1.48, 36.8], [-4.2, 1.45, 39.2], [-4.5, 1.4, 41.8]], [0.5, 0.48, 0.42, 0.36], 6, 'viga'); // el pedazo caído
  // los collares de hierro y sus cadenas
  for (const [i, z] of [[10, 33.1], [13, 43.3]]) { const y = N[i][1] + (N[i + 1][1] - N[i][1]) * ((z - N[i][2]) / 3.4);
    bloque(o, -2.2, 2.2, y - 2.2, y - 1.88, z - 0.3, z + 0.3, 'pieza'); for (const s of [-1, 1]) { bloque(o, s > 0 ? 1.95 : -2.3, s > 0 ? 2.3 : -1.95, y - 2.2, y + 0.3, z - 0.3, z + 0.3, 'pieza'); o.adorno('cadena', s * 2.12, y + 0.3, z, 0, 27.7 - y, 0); } }

  for (const s of [-1, 1]) {
    // la cadera y la pata de atrás, encogida
    o.casco([[1.6, 10.2, 20.6], [1.6, 11, 24], [4.6, 13, 18.6], [5.7, 12.7, 22.4], [5, 12.2, 25.6]].flatMap(([x, y, z]): P3[] => [[s * x, y, z], [s * x, y - 0.55, z]]), 'viga');
    o.casco([[3.1, 11.2, 21], [3.1, 11.2, 23.4], [4.7, 12, 21], [4.7, 12, 23.4], [4.7, 7.3, 21.8], [4.7, 7.3, 23.2], [5.9, 7.3, 21.8], [5.9, 7.3, 23.2]].map(([x, y, z]): P3 => [s * x, y, z]), 'viga');
    tubo(o, [[s * 5.3, 7.9, 22.4], [s * 5.9, 7.4, 22.7], [s * 8.3, 5.3, 25.6], [s * 8.7, 4.9, 26.2]], [0.95, 0.7, 0.62, 1], 7, 'viga');
    tubo(o, [[s * 8.7, 4.9, 26.2], [s * 8.8, 4.4, 25.2], [s * 9, 2.6, 21.2], [s * 9, 2.1, 20.3]], [0.95, 0.6, 0.45, 0.72], 7, 'viga');
    for (const d of [-0.9, 0, 0.9]) tubo(o, [[s * 9 + d * 0.3, 1.9, 20.4], [s * 9 + d, 1.55, 22.6], [s * 9 + d * 1.2, 1.05, 24.4]], [0.44, 0.38, 0.08], 6, 'viga');
    // la paleta y el brazo, con la garra delante del taller
    o.casco([[s * 3.3, 14.4, 44], [s * 3.3, 14.1, 44], [s * 3.4, 14.3, 48.2], [s * 3.4, 14, 48.2], [s * 8.7, 9.6, 49.4], [s * 8.4, 9, 49.6], [s * 9, 8.8, 51.2], [s * 8.4, 8.6, 51.2]], 'viga');
    tubo(o, [[s * 8.8, 8.9, 50.6], [s * 9.1, 8.2, 50.1], [s * 9.9, 5.2, 47.3], [s * 10, 4.6, 46.8]], [0.95, 0.66, 0.56, 0.9], 7, 'viga');
    tubo(o, [[s * 10, 4.6, 46.8], [s * 9.8, 4.2, 47.7], [s * 8.5, 2.4, 52], [s * 8.3, 2, 53]], [0.85, 0.55, 0.42, 0.72], 7, 'viga');
    for (const d of [-1, 0, 1]) tubo(o, [[s * 8.3 + d * 0.4, 1.8, 53], [s * 8.2 + d * 0.95, 1.6, 54.9], [s * 8.2 + d * 1.05, 1.04, 56.5]], [0.44, 0.38, 0.08], 6, 'viga');
  }

  // ── el cráneo, sobre la terraza, mirando a la salida: se entra por la nuca y se sale entre los dientes
  const T = 10;
  for (const s of [-1, 1]) {
    // la quijada: dos ramas, partida en el mentón
    o.casco([[3.3, T, 59.2], [4.6, T, 59.2], [3.3, 12.6, 59], [4.7, 12.6, 59], [3.3, T, 64], [4.4, T, 64], [3.3, 11.7, 64], [4.3, 11.7, 64]].map(([x, y, z]): P3 => [s * x, y, z]), 'viga');
    o.casco([[3.3, T, 64], [4.4, T, 64], [3.3, 11.7, 64], [4.3, 11.7, 64], [2.7, T, 70.8], [3.5, T, 70.8], [2.7, 11, 71.2], [3.4, 11, 71.2]].map(([x, y, z]): P3 => [s * x, y, z]), 'viga');
    // la articulación, la nuca y el arco del pómulo
    o.casco([[3.4, 12.6, 59.2], [4.5, 12.6, 59.2], [3.4, 12.6, 60.8], [4.5, 12.6, 60.8], [3, 14.6, 59], [4.4, 14.6, 59], [3, 14.6, 61.6], [4.4, 14.6, 61.6]].map(([x, y, z]): P3 => [s * x, y, z]), 'viga');
    o.casco([[3, 14.2, 61.6], [4.4, 14.2, 61.6], [3, 15, 61.6], [4.3, 15, 61.6], [2.8, 14, 66], [3.8, 14, 66], [2.8, 14.8, 66], [3.7, 14.8, 66]].map(([x, y, z]): P3 => [s * x, y, z]), 'viga');
    o.casco([[2.6, 15, 61], [4.3, 15, 61], [2.6, 15, 62], [4.2, 15, 62], [2.6, 17.6, 60.6], [3.9, 17.6, 60.6], [2.6, 17.6, 61.8], [3.9, 17.6, 61.8]].map(([x, y, z]): P3 => [s * x, y, z]), 'viga');
    o.casco([[1.2, 17.5, 60.6], [4.1, 17.4, 60.6], [1.2, 17.2, 66], [3.5, 16.8, 66], [1.2, 18.4, 60.6], [3.4, 18.5, 60.6], [1.2, 17.8, 66], [3, 17.6, 65.6], [4.2, 17.8, 62.6]].map(([x, y, z]): P3 => [s * x, y, z]), 'viga'); // el arco de la ceja
    // el cuerno, con su base
    tubo(o, [[s * 2.6, 17.6, 60.6], [s * 3.7, 19, 59.8], [s * 5.6, 20.7, 57.8], [s * 7, 23.4, 54.8], [s * 6.2, 26, 52.8]], [1.1, 1, 0.82, 0.5, 0.06], 7, 'viga');
    // los dientes: conos que crecen hasta el colmillo
    for (const [z, l] of [[65.3, 0.9], [66.8, 1.1], [68.3, 1.3], [70, 2.1]]) { const x = s * (3.35 - (z - 65) * 0.17); o.casco([[x - 0.3, T + 4.05, z - 0.34], [x + 0.3, T + 4.05, z - 0.34], [x + 0.3, T + 4.05, z + 0.34], [x - 0.3, T + 4.05, z + 0.34], [x, T + 4 - l, z - 0.12]], 'viga'); }
    for (const [z, l] of [[66, 0.7], [67.5, 0.8], [69, 1], [70.5, 1.6]]) { const x = s * (3.75 - (z - 65) * 0.12), y = 11.6 - (z - 64) * 0.095; o.casco([[x - 0.28, y - 0.1, z - 0.3], [x + 0.28, y - 0.1, z - 0.3], [x + 0.28, y - 0.1, z + 0.3], [x - 0.28, y - 0.1, z + 0.3], [x, y + l, z - 0.1]], 'viga'); }
    o.casco([[0.35, 15.1, 71.62], [1.2, 15, 71.62], [1, 15.75, 71.55], [0.5, 15.8, 71.55], [0.35, 15.1, 71.2], [1.2, 15, 71.2], [1, 15.75, 71], [0.5, 15.8, 71]].map(([x, y, z]): P3 => [s * x, y, z]), 'pieza'); // la nariz
  }
  bloque(o, -1.9, 1.9, 14.3, 17.3, 61, 65.9, 'muro'); o.casco([-1.2, 1.2].flatMap((x): P3[] => [[x, 17.3, 60.9], [x, 17.3, 65.9], [x, 18.5, 60.9], [x * 0.9, 17.9, 65.9]]), 'viga'); // el fondo oscuro de las cuencas
  o.casco([-1, 1].flatMap((s): P3[] => [[s * 3, 14.6, 58.8], [s * 3, 14.2, 61], [s * 2.6, 17.4, 58.6], [s * 2.6, 17.6, 60.8], [s * 1.4, 19.2, 58.4], [s * 1.2, 18.6, 60.9]]), 'viga'); // la nuca y su cresta
  o.casco([-1, 1].flatMap((s): P3[] => [[s * 3.8, 14, 65.9], [s * 3, 17.4, 65.9], [s * 1.2, 17.9, 65.9], [s * 3, 14, 69], [s * 2.2, 16.3, 69], [s * 1, 16.7, 69]]), 'viga'); // el hocico, en dos tramos
  o.casco([-1, 1].flatMap((s): P3[] => [[s * 3, 14, 69], [s * 2.2, 16.3, 69], [s * 1, 16.7, 69], [s * 2.1, 14, 71.6], [s * 1.7, 15.6, 71.5], [s * 0.8, 16.1, 71.3]]), 'viga');
  for (const x of [-1.2, -0.4, 0.4, 1.2]) o.casco([[x - 0.26, 14.05, 71], [x + 0.26, 14.05, 71], [x + 0.26, 14.05, 71.5], [x - 0.26, 14.05, 71.5], [x, 13.2, 71.2]], 'viga');

  // ── la terraza que lo sostiene, con el taller debajo
  const F = 57.6;
  cuna(o, [[-13.2, T, F], [13.2, T, F], [10.4, T, 64], [4.2, T, 73.2], [-4.2, T, 73.2], [-10.4, T, 64]], 1.4);
  for (const s of [-1, 1]) {
    bloque(o, s > 0 ? 4 : -12.8, s > 0 ? 12.8 : -4, 1, 8.6, F, F + 1, 'muro');
    bloque(o, s > 0 ? 4 : -4.9, s > 0 ? 4.9 : -4, 1, 4, F - 0.35, F, 'pieza');
    cil(o, s * 5, 1, 66.5, 0.9, 0.7, 6.4); cil(o, s * 5, 7.4, 66.5, 0.7, 1.3, 1.2);
    for (const x of [6.4, 8.6]) bloque(o, s * x - 0.6, s * x + 0.6, T, T + 0.9, F, F + 0.5, 'muro');
  }
  for (let i = 0; i < 9; i++) { const q = (k: number, r: number): P2 => { const a = -Math.PI / 2 + (k / 9) * Math.PI; return [Math.sin(a) * r, 4 + Math.cos(a) * r]; }, R = i === 4 ? 5.2 : 4.9, a = q(i, 4), b = q(i + 1, 4);
    o.casco([F - 0.35, F].flatMap((z): P3[] => [q(i + 0.04, 4), q(i + 0.96, 4), q(i + 0.04, R), q(i + 0.96, R)].map(([x, y]): P3 => [x, y, z])), 'pieza');
    if (Math.abs(a[0] - b[0]) > 0.02) o.casco([F, F + 1].flatMap((z): P3[] => [[a[0], a[1], z], [b[0], b[1], z], [a[0], 8.6, z], [b[0], 8.6, z]]), 'muro'); }
  // el fogón, la pileta de templar, la muela y las hojas de hueso colgadas
  cil(o, 0, 1, 69, 1.7, 1.4, 1.1, 8, 'muro'); cil(o, 0, 2.1, 69, 1.4, 1.75, 0.4, 8); o.adorno('brasa', 0, 2.54, 69, 2.3, 0.12, 2.3, 0, 'horno');
  for (const [x, z] of [[-6.4, 62], [-6.4, 65]]) { bloque(o, x - 1, x + 1, 1, 2.1, z - 0.2, z + 0.2, 'pieza'); } bloque(o, -7.4, -7, 1, 2.1, 62.2, 64.8, 'pieza'); bloque(o, -5.8, -5.4, 1, 2.1, 62.2, 64.8, 'pieza'); bloque(o, -7, -5.8, 1, 1.75, 62.2, 64.8, 'viga');
  for (const x of [5.9, 6.9]) o.casco([[x - 0.12, 1, 61.8], [x + 0.12, 1, 61.8], [x - 0.12, 1, 63.4], [x + 0.12, 1, 63.4], [x - 0.12, 2.6, 62.4], [x + 0.12, 2.6, 62.4], [x - 0.12, 2.6, 62.8], [x + 0.12, 2.6, 62.8]], 'viga');
  tubo(o, [[5.7, 2.3, 62.6], [7.4, 2.3, 62.6]], 0.14, 6, 'viga'); tubo(o, [[6.2, 2.3, 62.6], [6.6, 2.3, 62.6]], 1, 10);

  // las subidas de los costados
  rampaMaciza(o, [15, 1, 40], [11, T, 57.7], 3);
  rampaMaciza(o, [-9.6, 1, 13.6], [-14.4, 7.5, 26.1], 3);
  // la galería del oeste, con la ballesta que la mató
  bloque(o, -17.6, -12.6, 6.8, 7.5, 26, 44, 'piso');
  for (const z of [27.4, 35, 42.6]) { cil(o, -13.4, 1, z, 0.8, 0.6, 4.6); cil(o, -13.4, 5.6, z, 0.6, 1.15, 1.2); }
  for (const z of [27, 43]) bloque(o, -13.1, -12.6, 7.5, 8.4, z - 0.6, z + 0.6, 'muro');
  { const z = 35, y = 9.3; bloque(o, -16, -13.6, 7.5, 7.8, z - 0.9, z + 0.9, 'viga'); for (const s of [-1, 1]) viga(o, [-14.8, 7.8, z + s * 0.7], [-14.8, y - 0.2, z], 0.3);
    viga(o, [-16.8, y, z], [-12.4, y, z], 0.55, 0.5); for (const s of [-1, 1]) { viga(o, [-12.9, y, z + s * 0.2], [-13.4, y, z + s * 1.8], 0.32, 0.4, 'pieza'); viga(o, [-13.4, y, z + s * 1.8], [-14.5, y, z + s * 2.9], 0.24, 0.32, 'pieza'); }
    tubo(o, [[-16, y + 0.4, z], [-11.6, y + 0.4, z]], 0.13, 6, 'viga'); tubo(o, [[-11.6, y + 0.4, z], [-11.4, y + 0.4, z], [-10.7, y + 0.4, z]], [0.13, 0.34, 0.04], 4);
  }
  // los arpones que acertaron
  for (const [a, b] of [[[-7.5, 10.4, 30.8], [-11.6, 14.4, 28.6]], [[-6.2, 11.8, 47.6], [-10, 17, 46]], [[8.6, 11, 41], [13, 15.6, 42.8]]] as [P3, P3][]) { tubo(o, [a, b], 0.16, 6, 'viga'); }
  // la espada del que la remató, clavada entre dos costillas
  { const z = 29.3, P = (t: number): P2 => [3.9 + t * 0.215, 1 + t], q = (t: number, w: number, g: number): P3[] => { const [x, y] = P(t); return [[x, y, z - w], [x, y, z + w], [x - g, y, z], [x + g, y, z]]; }, p3 = (t: number, d = 0): P3 => { const [x, y] = P(t); return [x, y, z + d]; };
    o.casco([...q(0, 0.6, 0.2), ...q(16.2, 0.85, 0.28)], 'pieza');
    for (const s of [-1, 1]) tubo(o, [p3(16.5), p3(16.5, s * 1.6), p3(17, s * 2.6)], [0.46, 0.38, 0.5], 6, 'viga');
    tubo(o, [p3(16.7), p3(20.4)], 0.3, 6, 'viga'); for (const t of [18, 19.4]) tubo(o, [p3(t - 0.12), p3(t + 0.12)], 0.38, 6); tubo(o, [p3(20.4), p3(20.9), p3(21.5)], [0.35, 0.72, 0.35], 6);
  }
  // el andamio alto del este, donde arman las poleas
  bloque(o, 13.4, 17.2, 15.5, 16, 24.2, 35, 'viga');
  for (const z of [25, 29.6, 34.2]) { bloque(o, 16.2, 17.2, 11, 15.5, z - 0.3, z + 0.3, 'viga'); viga(o, [16.4, 11.8, z], [13.8, 15.4, z], 0.35, 0.4); }
  for (const z of [24.5, 27.9, 31.3]) bloque(o, 13.45, 13.75, 16, 17.1, z - 0.15, z + 0.15, 'viga'); viga(o, [13.6, 17.15, 24.4], [13.6, 17.15, 31.4], 0.2, 0.18);
  // la mesa de serrar: un tramo de costilla a medio cortar, con la sierra puesta
  for (const z of [13.6, 16.4]) for (const s of [-1, 1]) viga(o, [10.4 + s * 0.8, 1, z], [10.4 - s * 0.45, 2.7, z], 0.22);
  tubo(o, [[10.4, 2.75, 12.4], [10.4, 2.6, 15], [10.4, 2.75, 17.6]], [0.42, 0.45, 0.4], 7, 'viga');
  bloque(o, 9, 11.8, 2.75, 3.5, 14.95, 15.05, 'piso'); for (const x of [8.95, 11.85]) bloque(o, x - 0.12, x + 0.12, 2.7, 4.1, 14.88, 15.12, 'viga');

  { const b = borde(ps, 10, 0.5); o.girada(b.x - b.n[0] * 1.27, 11, b.z - b.n[1] * 1.27, 7, 4.6, 0.5, Math.atan2(b.n[0], b.n[1]), 0, 'correr'); }
  o.viento(12.6, 1, 21.6, 3, 19, 3, 14).viento(-13, 1, 48.6, 3, 16, 3, 14);
  o.riel('cadena', [[14, 16.6, 34.4], [11.4, 17.6, 39], [4, 18.4, 45], [-5, 17.6, 50], [-9.4, 14, 55], [-8, 10.8, 60.4]]);
  o.puesto('suelo', [-3, 1, 13], [0, 1, 34], [12.8, 1, 32], [-3, 1, 47], [2.6, 1, 63], [7.6, 10, 62], [-7.4, 10, 62.6])
    .puesto('percha', [-15, 7.5, 30.6], [15.2, 16, 29], [0, 13.7, 39.9])
    .puesto('aire', [-4, 19, 22], [-10, 19, 38], [8, 21, 50]);
  o.disco('tiempo', [0, 15.2, 36.4], [15.2, 17.2, 33]).disco('vida', [-3, 2.2, 70]).ancla([0, 25, 20], [0, 25, 38], [0, 25, 54]);
  const sube = N.slice(1, 19).map(([x, y, z]): P3 => [x, y, z]);
  return o.ruta([0, 1, 2], [5.4, 1, 3.6], [7, 1.05, 6.2], ...sube, [0, 10.06, 61], [0, 10, 66], [0, 10, 72.6]);
}

export const SALAS: Ficha[] = [
  { id: 'rastrillo', regiones: ['fragua', 'viento'], hacer: rastrillo },
  { id: 'mina', regiones: ['fragua', 'temple'], hacer: mina },
  { id: 'tejados', regiones: ['viento', 'filo'], hacer: tejados },
  { id: 'alambique', regiones: ['temple', 'fragua'], hacer: alambique },
  { id: 'costillar', regiones: ['temple', 'filo'], hacer: costillar },
];
export const NOMBRES: Record<string, string> = { rastrillo: 'GATE CRASHER', mina: 'DIG DEEP', tejados: 'ROOF RACK', alambique: 'MOONSHINE', costillar: 'RIB CAGE' };
