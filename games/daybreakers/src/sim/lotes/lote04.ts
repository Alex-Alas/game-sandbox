import type { Ficha } from '../tramos.ts';
import { Obra } from '../obra.ts';
import { losa, plano, polar, recinto } from '../formas.ts';
import { red } from '../fuera.ts';
import { v3 } from '../vec.ts';

type P2 = [number, number]; type P3 = [number, number, number];
type Mate = 'muro' | 'piso' | 'pieza' | 'viga';
const G = Math.PI / 180;

// ── Útiles de talla ──
/** Fuste de `n` caras entre dos puntos cualesquiera, con un radio en cada punta. */
function tubo(o: Obra, a: P3, b: P3, r0: number, r1: number, mat: Mate = 'pieza', n = 6): void {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]), e = d.map((x) => x / l);
  const ref: P3 = Math.abs(e[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let s: P3 = [e[1] * ref[2] - e[2] * ref[1], e[2] * ref[0] - e[0] * ref[2], e[0] * ref[1] - e[1] * ref[0]];
  const ls = Math.hypot(...s); s = [s[0] / ls, s[1] / ls, s[2] / ls];
  const t: P3 = [e[1] * s[2] - e[2] * s[1], e[2] * s[0] - e[0] * s[2], e[0] * s[1] - e[1] * s[0]];
  const ps: P3[] = [];
  for (let k = 0; k < n; k++) {
    const g = ((k + 0.5) / n) * Math.PI * 2, c = Math.cos(g), q = Math.sin(g);
    for (const [p, r] of [[a, r0], [b, r1]] as const) ps.push([p[0] + (s[0] * c + t[0] * q) * r, p[1] + (s[1] * c + t[1] * q) * r, p[2] + (s[2] * c + t[2] * q) * r]);
  }
  o.casco(ps, mat);
}
/** Tubo que sigue una línea quebrada, afinándose de `r0` a `r1`. */
function vara(o: Obra, ps: P3[], r0: number, r1: number, mat: Mate = 'pieza', n = 6): void {
  const m = ps.length - 1;
  for (let i = 0; i < m; i++) tubo(o, ps[i], ps[i + 1], r0 + ((r1 - r0) * i) / m, r0 + ((r1 - r0) * (i + 1)) / m, mat, n);
}
/** Prisma vertical con la planta dada. */
function bloque(o: Obra, ps: P2[], y0: number, y1: number, mat: Mate = 'pieza'): void {
  o.casco(ps.flatMap(([x, z]): P3[] => [[x, y0, z], [x, y1, z]]), mat);
}
/** Dovela de un cuerpo de revolución: entre dos ángulos, con radio interior y exterior en cada altura. */
function dovela(o: Obra, c: P2, u0: number, u1: number, abajo: [number, number, number], arriba: [number, number, number], mat: Mate = 'pieza'): void {
  const P = polar(c), ps: P3[] = [];
  for (const [y, ri, re] of [abajo, arriba]) for (const u of [u0, u1]) ps.push(P(u, ri, y), P(u, re, y));
  o.casco(ps, mat);
}
/** Anillo completo de `n` dovelas. */
function aro(o: Obra, c: P2, abajo: [number, number, number], arriba: [number, number, number], n = 8, mat: Mate = 'pieza', giro = 0): void {
  for (let k = 0; k < n; k++) dovela(o, c, giro + (k * 360) / n, giro + ((k + 1) * 360) / n, abajo, arriba, mat);
}

// ── INNER PEACE: el claustro ──
/** Un claustro de ocho lados: galería de arcos alrededor de un jardín hundido, con su aljibe coronado de hierro en el medio.
 *  Se pelea en el jardín (1), en la galería (4), sobre sus techos (10,5) y en los balcones de las ventanas (17). */
function claustro(): Obra {
  const o = new Obra('claustro', 'sala'), C: P2 = [0, 26], P = polar(C), K = Math.cos(22.5 * G), T = Math.tan(22.5 * G);
  const octo = (ap: number): P2[] => Array.from({ length: 8 }, (_, i) => plano(P(-22.5 + 45 * i, ap / K)));
  const ps = octo(26);
  recinto(o, ps, 0, 30, [[0, 4, 9.5], [4, 10.5, 16], [2, 17, 24, 7], [6, 17, 24, 7], [1, 14, 22, 4], [7, 14, 22, 4]]);
  o.d.entradas[0].p.y = 4; o.salida(0, 10.5, 52);
  losa(o, ps, C, 30, 1, 0.55);
  /** Punto de un paño: `f` es la cara (0 sur, 2 oeste, 4 norte, 6 este), `ap` la distancia al centro y `t` el corrimiento a lo largo. */
  const F = (f: number, ap: number, t: number, y = 0): P3 => { const u = 45 * f * G; return [C[0] - Math.sin(u) * ap + Math.cos(u) * t, y, C[1] - Math.cos(u) * ap - Math.sin(u) * t]; };
  const trapecio = (f: number, a0: number, a1: number, y0: number, y1: number, mat: Mate): void => { bloque(o, [plano(F(f, a0, -a0 * T)), plano(F(f, a0, a0 * T)), plano(F(f, a1, a1 * T)), plano(F(f, a1, -a1 * T))], y0, y1, mat); };
  bloque(o, octo(16), 0, 1, 'piso'); // el jardín
  for (let f = 0; f < 8; f++) {
    trapecio(f, 16, 25.6, 0, 3.5, 'muro'); trapecio(f, 15.85, 25.6, 3.5, 4, 'pieza'); // el andar de la galería, con su bocel
    const escalera = f === 3 || f === 5;
    trapecio(f, 15.7, escalera ? 18.6 : 25.6, 9.5, 10.5, 'pieza'); // los techos; sobre las escaleras queda abierto
    // la arquería: tres vanos apuntados por lado
    const A = 16.4, m = A * T, col = [-m, -m / 3, m / 3, m];
    for (let i = 0; i < 3; i++) {
      const [x, , z] = F(f, A, col[i]);
      tubo(o, [x, 4, z], [x, 4.45, z], 0.7, 0.62, 'pieza', 8); tubo(o, [x, 4.45, z], [x, 6.2, z], 0.4, 0.36, 'pieza', 8); tubo(o, [x, 6.2, z], [x, 6.7, z], 0.4, 0.74, 'pieza', 8);
    }
    for (let i = 0; i < 3; i++) {
      const a = col[i], b = col[i + 1];
      for (const [de, va] of [[a, b], [b, a]] as const) {
        const en = (k: number, y: number, fuera: number): P3 => F(f, A + fuera, de + (va - de) * k, y);
        for (const [k0, y0, k1, y1] of [[0, 6.7, 0.18, 8.2], [0.18, 8.2, 0.5, 9.05]]) o.casco([-0.42, 0.42].flatMap((g): P3[] => [en(k0, y0, g), en(k1, y1, g), en(k1, 9.5, g), en(k0, 9.5, g)]), 'pieza');
      }
    }
    // el pináculo de cada esquina, sobre el techo
    const [x, , z] = P(45 * f + 22.5, 16.45 / K);
    o.prisma(x, 10.5, z, 0.9, 0.9, 0.75, 0.75, 1.3, 'pieza').prisma(x, 11.8, z, 1.1, 1.1, 0.08, 0.08, 2, 'viga');
  }
  // cuatro bajadas al jardín, frente a cada galería de los puntos cardinales
  for (const f of [0, 2, 4, 6]) o.rampa(...F(f, 11.4, 0, 1), ...F(f, 16, 0, 4), 4.2, 0.6, 'piso');
  // dos escaleras a los techos, en las galerías del norte
  o.rampa(...F(5, 21.8, -7.6, 4), ...F(5, 21.8, 8.6, 10.5), 4.6, 0.7, 'pieza'); o.rampa(...F(3, 21.8, 7.6, 4), ...F(3, 21.8, -8.6, 10.5), 4.6, 0.7, 'pieza');

  // ── el aljibe: brocal hueco, cuatro pilares y una corona de hierro con su roldana y su balde ──
  aro(o, C, [1, 3.3, 4.2], [2.3, 3.3, 4.2], 8, 'pieza', 22.5); aro(o, C, [2.3, 3.1, 4.45], [2.75, 3.1, 4.45], 8, 'viga', 22.5);
  o.agua(C[0], 1, C[1], 5.8, 5.8, 1.6, 1.9);
  for (const u of [45, 135, 225, 315]) {
    const [x, , z] = P(u, 4.95);
    tubo(o, [x, 1, z], [x, 2, z], 0.85, 0.7, 'pieza', 8); tubo(o, [x, 2, z], [x, 8.4, z], 0.52, 0.42, 'pieza', 8); tubo(o, [x, 8.4, z], [x, 9.1, z], 0.45, 0.75, 'pieza', 8);
    vara(o, [[x, 9, z], P(u, 4.3, 10.9), P(u, 2.7, 12.2), P(u, 0.25, 12.8)], 0.3, 0.2, 'viga');
    o.prisma(x, 9.1, z, 0.7, 0.7, 0.05, 0.05, 1.5, 'viga');
  }
  tubo(o, [0, 12.4, 26], [0, 13.4, 26], 0.55, 0.45, 'viga', 8); tubo(o, [0, 13.4, 26], [0, 15.2, 26], 0.28, 0.04, 'viga', 8);
  // la roldana: una rueda de canto, con su eje y la horquilla que la sostiene
  {
    const cy = 10.4, R = 1.15;
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, b = ((k + 1) / 10) * Math.PI * 2; o.casco([-0.2, 0.2].flatMap((z): P3[] => [a, b].flatMap((g): P3[] => [[Math.cos(g) * R, cy + Math.sin(g) * R, 26 + z], [Math.cos(g) * (R - 0.3), cy + Math.sin(g) * (R - 0.3), 26 + z]])), 'viga'); }
    for (const a of [0, 60, 120]) tubo(o, [-Math.cos(a * G) * 0.95, cy - Math.sin(a * G) * 0.95, 26], [Math.cos(a * G) * 0.95, cy + Math.sin(a * G) * 0.95, 26], 0.09, 0.09, 'viga', 4);
    tubo(o, [0, cy, 25.5], [0, cy, 26.5], 0.2, 0.2, 'viga'); for (const z of [25.55, 26.45]) tubo(o, [0, cy, z], [0, 12.5, 26 + (z - 26) * 0.3], 0.13, 0.13, 'viga', 4);
  }
  o.adorno('cadena', 0, 5.9, 26, 0, 3.4, 0);
  // el balde: duelas, dos flejes y su asa
  aro(o, C, [3.3, 0.66, 0.84], [4.9, 0.84, 1.04], 8, 'pieza'); aro(o, C, [3.45, 0.83, 0.93], [3.7, 0.86, 0.97], 8, 'viga'); aro(o, C, [4.5, 0.93, 1.06], [4.75, 0.96, 1.09], 8, 'viga');
  bloque(o, Array.from({ length: 10 }, (_, k) => plano(P(k * 36, 0.75))), 3.3, 3.5);
  vara(o, [[-0.95, 4.8, 26], [-0.55, 5.65, 26], [0, 5.9, 26], [0.55, 5.65, 26], [0.95, 4.8, 26]], 0.09, 0.09, 'viga', 4);

  // ── el jardín: canteros en los cuatro cuartos, cipreses en sus macetas y dos bancos ──
  for (const u of [45, 135, 225, 315]) {
    for (const [a, b] of [[-24, 0], [0, 24]]) { dovela(o, C, u + a, u + b, [1, 7.2, 8.5], [1.55, 7.2, 8.5], 'pieza'); dovela(o, C, u + a * 0.9, u + b * 0.9, [1.55, 7.45, 8.25], [2, 7.6, 8.1], 'piso'); }
  }
  for (const u of [135, 225]) {
    const [x, , z] = P(u, 12.2);
    tubo(o, [x, 1, z], [x, 2.3, z], 0.85, 1.25, 'pieza', 8); tubo(o, [x, 2.3, z], [x, 2.6, z], 1.4, 1.4, 'viga', 8); tubo(o, [x, 2.6, z], [x, 3.3, z], 0.25, 0.25, 'viga');
    vara(o, [[x, 3.2, z], [x, 6, z], [x, 7.6, z]], 0.24, 0.12, 'viga', 5); penacho(o, x, 4.4, z, 2.1, 6, 0.8, u); penacho(o, x, 5.9, z, 1.6, 5, 0.65, u + 0.6); penacho(o, x, 7.4, z, 1.05, 5, -0.4, u);
    const [bx, , bz] = P(u - 26, 11.6), yaw = (u - 26) * G;
    o.girada(bx, 1.9, bz, 3, 0.3, 1, yaw, 0, 'pieza'); for (const s of [-1.1, 1.1]) o.girada(bx + Math.cos(yaw) * s, 1.375, bz - Math.sin(yaw) * s, 0.35, 0.75, 0.8, yaw, 0, 'pieza');
  }

  // ── la galería: un arco de refuerzo en cada esquina, faroles colgados y los sepulcros de los monjes contra el muro ──
  for (let f = 0; f < 8; f++) {
    const u = 45 * f + 22.5, R = (ap: number, y: number): P3 => P(u, ap / K, y), n: P2 = [Math.cos(u * G) * 0.35, -Math.sin(u * G) * 0.35];
    for (const [a0, y0, a1, y1] of [[16.5, 6.7, 17.8, 8.3], [17.8, 8.3, 20.6, 9.15], [20.6, 9.15, 23.4, 8.3], [23.4, 8.3, 25.1, 6.4]]) o.casco([-1, 1].flatMap((g): P3[] => [R(a0, y0), R(a1, y1), R(a1, 9.5), R(a0, 9.5)].map(([x, y, z]): P3 => [x + n[0] * g, y, z + n[1] * g])), 'pieza');
    o.casco([-0.45, 0.45].flatMap((g): P3[] => [R(25.3, 4.9), R(25.3, 6.4), R(24.6, 6.4)].map(([x, y, z]): P3 => [x + n[0] * g / 0.35, y, z + n[1] * g / 0.35])), 'pieza'); // su ménsula en el muro
  }
  for (const f of [0, 1, 2, 4, 6, 7]) { const [x, , z] = F(f, 20.6, f === 0 || f === 4 ? 5.4 : 0); o.adorno('cadena', x, 8.1, z, 0, 1.4, 0).adorno('brasa', x, 7.6, z, 0.3, 0.45, 0.3, 0, 'horno').prisma(x, 7.95, z, 0.75, 0.75, 0.1, 0.1, 0.4, 'viga').prisma(x, 7.05, z, 0.3, 0.3, 0.55, 0.55, 0.22, 'viga'); for (const [i, j] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) o.caja(x + i * 0.23, 7.2, z + j * 0.23, 0.06, 0.8, 0.06, 'viga'); }
  for (const [f, t] of [[1, 0], [7, 0], [2, 4.6], [6, -4.6]]) {
    const u = 45 * f * G, en = (ap: number, d: number, y: number): P3 => F(f, ap, t + d, y), caj = (a0: number, a1: number, l0: number, l1: number, y0: number, y1: number): void => { o.casco([en(a0, -l0, y0), en(a0, l0, y0), en(a1, -l0, y0), en(a1, l0, y0), en(a0 + (l0 - l1), -l1, y1), en(a0 + (l0 - l1), l1, y1), en(a1 - (l0 - l1), -l1, y1), en(a1 - (l0 - l1), l1, y1)], 'pieza'); };
    caj(22.7, 25.1, 1.85, 1.85, 4, 4.3); caj(22.95, 24.95, 1.6, 1.6, 4.3, 5.15); caj(22.8, 25.05, 1.75, 1.45, 5.15, 5.6);
    const [bx, , bz] = en(23.9, -0.2, 0), [cx, , cz] = en(23.9, 1.05, 0); o.girada(bx, 5.72, bz, 1.7, 0.3, 0.5, u, 0, 'viga').girada(cx, 5.78, cz, 0.45, 0.42, 0.45, u, 0, 'viga');
  }
  // ── lo alto: un balcón bajo cada ventana grande, sobre ménsulas ──
  for (const f of [2, 6]) {
    bloque(o, [plano(F(f, 21.6, -5)), plano(F(f, 21.6, 5)), plano(F(f, 25.6, 6)), plano(F(f, 25.6, -6))], 16.3, 17, 'piso');
    for (const t of [-3.8, 0, 3.8]) o.casco([-0.35, 0.35].flatMap((d): P3[] => [F(f, 25.4, t + d, 13.6), F(f, 25.4, t + d, 16.4), F(f, 22, t + d, 16.4), F(f, 22, t + d, 16)]), 'pieza');
    for (const t of [-4.5, -1.5, 1.5, 4.5]) { const [x, , z] = F(f, 21.9, t); o.prisma(x, 17, z, 0.28, 0.28, 0.28, 0.28, 0.8, 'viga'); }
    tubo(o, F(f, 21.9, -4.7, 17.85), F(f, 21.9, 4.7, 17.85), 0.14, 0.14, 'viga', 4);
  }
  // la corriente que sube del jardín a los techos, y la cadena que da la vuelta por encima
  for (const u of [45, 315]) { const [x, , z] = P(u, 12); o.viento(x, 1, z, 3.6, 13.5, 3.6, 14); }
  o.anillo('cadena', Array.from({ length: 8 }, (_, i): P3 => P(45 * i, 11.4, i % 2 ? 14.6 : 12.6)));
  o.ancla([-9, 21, 20], [9, 21, 20], [0, 22, 38]);
  o.puesto('suelo', [-9, 1, 19], [9, 1, 19], [0, 1, 36], [-20.5, 4, 26], [20.5, 4, 26], [0, 4, 46.5], [-9, 4, 5.5])
    .puesto('percha', [-20, 10.5, 24], [20, 10.5, 24], [-23.4, 17, 26], [23.4, 17, 26])
    .puesto('aire', [-10, 14, 34], [10, 14, 34], [0, 18, 18]);
  o.disco('tiempo', [23.2, 18.2, 29], [0, 11.8, 6]).disco('vida', [-23.2, 18.2, 29]);
  return o.cierra().ruta([0, 4, 2], [0, 4, 9], [0, 1, 14.4], [8, 1, 18], [11.6, 1, 26], [16.6, 4, 26], [20.6, 4, 30], F(5, 21.8, -7.6, 4), F(5, 21.8, 8.6, 10.5), [7, 10.5, 47.4], [0, 10.5, 50]);
}

// ── GREEN ROOM: el invernadero ──
/** Una hoja ancha y en punta: nace en (x,y,z), sale hacia `a` (radianes) y la punta cae `baja` metros (negativo: sube).
 *  Con poca pendiente toda la cara de arriba sale verde. */
function hoja(o: Obra, x: number, y: number, z: number, a: number, l: number, w: number, baja: number, g = 0.34): void {
  const ps: P3[] = [];
  for (const [f, k, d] of [[0.04, 0.14, 0], [0.42, 0.5, 0.18], [0.7, 0.34, 0.55], [1, 0, 1]] as const) for (const s of k ? [-1, 1] : [0]) { const px = x + Math.sin(a) * l * f + Math.cos(a) * w * k * s, pz = z + Math.cos(a) * l * f - Math.sin(a) * w * k * s; ps.push([px, y - baja * d, pz], [px, y - baja * d - g * (1 - f * 0.6), pz]); }
  o.casco(ps, 'piso');
}
/** Un penacho de hojas anchas alrededor de un punto. Cada una sale un poco distinta. */
function penacho(o: Obra, x: number, y: number, z: number, r: number, n = 7, baja = r * 0.28, giro = 0): void {
  tubo(o, [x, y - 0.55, z], [x, y + 0.3, z], 0.16, 0.3, 'viga', 5); // el cogollo del que salen
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + giro + ((i * 7) % 3) * 0.16; hoja(o, x, y + (i % 2) * 0.22, z, a, r * (i % 3 === 1 ? 0.82 : 1), r * 0.62, baja * (i % 2 ? 1.25 : 0.8)); }
}
/** Una copa: dos ruedas de hojas y un cogollo que apunta arriba. */
function copa(o: Obra, x: number, y: number, z: number, r: number, giro = 0): void {
  tubo(o, [x, y - 0.3, z], [x, y + r * 0.3, z], 0.3, 0.2, 'viga', 5); penacho(o, x, y, z, r, 6, r * 0.34, giro); penacho(o, x, y + r * 0.3, z, r * 0.66, 4, r * 0.2, giro + 0.6);
}
/** Una rama que se pisa: plana arriba, panzona abajo, de `a` a `b` (la altura de cada punta es la de su lomo). */
function rama(o: Obra, a: P3, b: P3, w0: number, w1: number, g0 = 1.5, g1 = 0.7, mat: Mate = 'viga'): void {
  const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), nx = dz / l, nz = -dx / l, ps: P3[] = [];
  for (const [p, w, g] of [[a, w0, g0], [b, w1, g1]] as const) for (const [k, y] of [[0.5, 0], [-0.5, 0], [0.44, -g * 0.55], [-0.44, -g * 0.55], [0.16, -g], [-0.16, -g]] as const) ps.push([p[0] + nx * w * k, p[1] + y, p[2] + nz * w * k]);
  o.casco(ps, mat);
}
/** Macetón de ocho lados con su bocel y la tierra adentro, al ras. Se pisa. */
function macetonDe(o: Obra, x: number, z: number, r: number, alto: number, mata = 0): void {
  const c: P2 = [x, z], n = 8;
  bloque(o, Array.from({ length: n }, (_, k) => plano(polar(c)(k * 45 + 22.5, r * 0.84))), 1, 1.5);
  const ps: P3[] = []; for (let k = 0; k < n; k++) { ps.push(polar(c)(k * 45 + 22.5, r * 0.8, 1.5), polar(c)(k * 45 + 22.5, r * 0.97, alto - 0.55)); } o.casco(ps, 'pieza');
  bloque(o, Array.from({ length: n }, (_, k) => plano(polar(c)(k * 45 + 22.5, r * 1.08))), alto - 0.55, alto - 0.15, 'viga');
  bloque(o, Array.from({ length: n }, (_, k) => plano(polar(c)(k * 45 + 22.5, r * 0.94))), alto - 0.15, alto, 'piso');
  if (mata) penacho(o, x + Math.sin(mata) * r * 0.68, alto + 0.3, z + Math.cos(mata) * r * 0.68, 1.2, 4, -0.45, mata);
}
/** Un invernadero ovalado y largo: un roble de piedra y madera en el medio, macetones que suben, pasarelas de hierro y las costillas del techo abiertas al cielo. */
function invernadero(): Obra {
  const o = new Obra('invernadero', 'pasillo');
  const ps: P2[] = [[4.5, 0], [-4.5, 0], [-12, 4], [-17, 12], [-20, 24], [-20, 42], [-17, 54], [-12, 62], [-4.5, 66], [4.5, 66], [12, 62], [17, 54], [20, 42], [20, 24], [17, 12], [12, 4]];
  recinto(o, ps, 0, 31, [[0, 1, 6.5], [8, 11, 16.5], [3, 13, 23, 6], [4, 15, 25, 9], [5, 13, 23, 6], [11, 13, 23, 6], [12, 15, 25, 9], [13, 13, 23, 6]]);
  o.d.entradas[0].p.y = 1; o.salida(0, 11, 66);
  bloque(o, ps, 0, 1, 'piso');
  // el sendero de lajas que serpentea entre los canteros
  for (const [x, z, a] of [[0, 4, 0], [-0.8, 7.6, -14], [-2.6, 11, -30], [-4.8, 14.2, -32], [-6.2, 18, -12], [-7, 22, -8], [3, 11, 34], [5.2, 14.2, 30], [6.6, 18, 10]]) o.girada(x, 1.03, z, 3, 0.1, 2.8, a * G, 0, 'pieza');

  // ── el roble: raíces, fuste, ramas que se pisan y la copa ──
  const T: P2 = [0, 34];
  const fuste: [number, number, number, number][] = [[0, 1, 34, 3.5], [0.1, 3, 34, 2.5], [0.3, 8, 34.1, 2.1], [-0.2, 13, 34.4, 1.75], [0.2, 18, 34, 1.4], [0, 23, 34, 0.8]];
  for (let i = 0; i + 1 < fuste.length; i++) { const a = fuste[i], b = fuste[i + 1]; tubo(o, [a[0], a[1], a[2]], [b[0], b[1], b[2]], a[3], b[3], 'pieza', 9); }
  for (const [u, r] of [[20, 7], [95, 6], [150, 7.4], [215, 6.2], [300, 6.8]]) vara(o, [polar(T)(u, 1.6, 3.6), polar(T)(u + 8, 3.6, 1.9), polar(T)(u - 6, r, 0.85)], 1.15, 0.3, 'pieza', 6);
  // las cinco ramas grandes
  rama(o, [1.2, 5.6, 33], [9.6, 5.8, 25.4], 3.4, 2.8); rama(o, [1.4, 8.4, 35], [11.6, 8.4, 38.6], 3.4, 2.8); rama(o, [-1, 11, 35], [-9, 11, 41.5], 3.2, 2.8); rama(o, [-9, 11, 41.5], [-16.6, 11, 42.5], 2.8, 2.4, 0.7, 0.6);
  rama(o, [0.2, 13.8, 35], [6, 14.2, 45.5], 3, 2.4); rama(o, [-0.8, 16.8, 33], [-8.4, 17, 26], 3, 2.4);
  // los brotes que les nacen en la punta, y la copa
  for (const [x, y, z, r] of [[10.6, 4.6, 24, 2.3], [13, 7.3, 39, 2.5], [7, 12.9, 47.4, 2.2], [-9.8, 15.6, 24.4, 2.6]]) penacho(o, x, y, z, r, 7, r * 0.3, x);
  for (const [a, b] of [[[9, 5.3, 25.9], [10.6, 4.4, 24]], [[11, 7.9, 38.4], [13, 7.2, 39]], [[5.6, 13.6, 45], [7, 12.8, 47.4]], [[-8, 16.4, 26.4], [-9.8, 15.6, 24.4]]] as [P3, P3][]) tubo(o, a, b, 0.45, 0.3, 'viga');
  for (const [a, b] of [[[0.2, 19, 34], [-6, 22.4, 37]], [[0, 20, 34], [6.4, 22.6, 30]], [[0, 18.6, 34], [3.6, 21.6, 40.6]], [[0, 20.4, 34], [-4, 23, 28.6]]] as [P3, P3][]) tubo(o, a, b, 0.75, 0.3, 'viga');
  for (const [x, y, z, r] of [[0, 23.4, 34, 6], [-6.2, 22.4, 37.2, 4.6], [6.6, 22.6, 29.8, 4.8], [3.8, 21.6, 40.8, 4], [-4.2, 23, 28.4, 3.8]]) copa(o, x, y, z, r, x + z);

  // ── los dos árboles chicos, cada uno en su alcorque ──
  for (const [x, z, s] of [[11.6, 13.6, 1], [-10.4, 51.4, -1]]) {
    aro(o, [x, z], [1, 2.1, 2.8], [1.8, 2.1, 2.8], 8, 'pieza');
    vara(o, [[x, 1, z], [x + 0.3 * s, 4, z], [x - 0.2 * s, 7.6, z + 0.3], [x + 0.1, 10, z]], 0.85, 0.35, 'pieza', 7);
    for (const [h, dx, dz, r] of [[5.6, -2.6 * s, 1.2, 1.7], [7, 2.4 * s, -1.6, 1.9]]) { vara(o, [[x, h - 0.8, z], [x + dx * 0.6, h + 0.6, z + dz * 0.6], [x + dx, h + 0.9, z + dz]], 0.35, 0.18, 'viga', 5); penacho(o, x + dx, h + 1, z + dz, r * 1.5, 6, r * 0.4, h); }
    copa(o, x, 10.2, z, 3.4, s);
  }

  // ── macetones que suben: tres al oeste, dos al este, y el que ayuda a la rama del sur ──
  macetonDe(o, -9, 17, 2.7, 3.4, 4.2); macetonDe(o, -13.4, 23.6, 2.9, 5.8, 4.6); macetonDe(o, -14.8, 31, 2.9, 8.4, 5.2);
  macetonDe(o, 9, 19, 2.7, 3.4, 1.8); macetonDe(o, 14.6, 37.6, 2.8, 8.4); macetonDe(o, 13.6, 30, 2.4, 5.6, 1.6);

  // ── los canteros largos al pie del muro, con sus helechos ──
  for (const [i, f0, f1, n] of [[1, 0.12, 0.9, 2], [15, 0.1, 0.88, 2], [2, 0.15, 0.85, 2], [14, 0.15, 0.85, 2], [4, 0.25, 0.75, 2], [11, 0.25, 0.75, 2]]) {
    const [ax, az] = ps[i], [bx, bz] = ps[(i + 1) % 16], l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, sg = (0 - (ax + bx) / 2) * -dz + (33 - (az + bz) / 2) * dx > 0 ? 1 : -1, nx = -dz * sg, nz = dx * sg;
    const en = (f: number, d: number): P2 => [ax + dx * l * f + nx * d, az + dz * l * f + nz * d];
    bloque(o, [en(f0, 0.9), en(f1, 0.9), en(f1, 3), en(f0, 3)], 1, 1.7, 'pieza'); bloque(o, [en(f0, 1.1), en(f1, 1.1), en(f1, 2.8), en(f0, 2.8)], 1.7, 1.85, 'viga');
    for (let k = 0; k < n; k++) { const [x, z] = en(f0 + ((f1 - f0) * (k + 0.5)) / n, 1.95); penacho(o, x, 2.3, z, 1.6 + (k % 2) * 0.4, 5, -0.55 - (k % 2) * 0.5, i + k * 2); }
  }

  // ── las pasarelas de hierro, sobre ménsulas, y el rellano de la salida ──
  const pasarela = (pts: P2[]): void => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az);
      o.girada((ax + bx) / 2, 10.8, (az + bz) / 2, 3.4, 0.4, l + 0.5, yaw, 0, 'viga');
    }
    for (const [x, z] of pts) { const s = Math.sign(x), m = 19.4 - Math.max(0, Math.abs(z - 33) - 9) * 0.3; tubo(o, [s * m, 7, z], [x, 10.7, z], 0.3, 0.3, 'viga', 4); tubo(o, [x + s * 1.4, 11, z], [x + s * 1.4, 10.4, z], 0.01, 0.2, 'viga', 4); }
  };
  pasarela([[-17.2, 33.6], [-17.2, 43], [-14.4, 53], [-10.6, 58.4]]); pasarela([[17.2, 34], [17.2, 43], [14.4, 53], [10.6, 58.4]]);
  bloque(o, [[-12.4, 56.6], [12.4, 56.6], [11.4, 61.6], [4.5, 65.4], [-4.5, 65.4], [-11.4, 61.6]], 10, 11, 'pieza');
  bloque(o, [[-12.6, 56.3], [12.6, 56.3], [12.6, 56.9], [-12.6, 56.9]], 9.6, 10.95, 'viga');
  for (const x of [-10, -3.6, 3.6, 10]) { tubo(o, [x, 1, 58], [x, 1.6, 58], 0.8, 0.65, 'pieza', 8); tubo(o, [x, 1.6, 58], [x, 9, 58], 0.45, 0.4, 'pieza', 8); tubo(o, [x, 9, 58], [x, 10, 58], 0.45, 0.85, 'pieza', 8); }
  // la mesa del jardinero bajo el rellano, con sus tiestos, y la carretilla
  o.caja(0, 2.2, 63.4, 5.6, 0.3, 1.6, 'viga'); for (const x of [-2.5, 2.5]) for (const z of [62.9, 63.9]) o.caja(x, 1, z, 0.25, 1.2, 0.25, 'viga');
  for (const [x, r] of [[-2, 0.42], [-0.9, 0.3], [1.7, 0.5]]) { tubo(o, [x, 2.5, 63.4], [x, 3.2, 63.4], r * 0.7, r, 'pieza', 7); if (x > -1.5) penacho(o, x, 3.35, 63.4, r * 2, 6, -r, x); }
  {
    const x = 6, z = 47;
    o.casco([[-0.9, 1.9, -0.7], [0.9, 1.9, -0.7], [0.9, 1.9, 0.7], [-0.9, 1.9, 0.7], [-1.3, 2.8, -1], [1.3, 2.8, -1], [1.3, 2.8, 1], [-1.3, 2.8, 1]].map(([a, b, c]): P3 => [x + a, b, z + c]), 'viga');
    penacho(o, x, 2.8, z, 1.4, 7, 0.3, 1); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, b = ((k + 1) / 8) * Math.PI * 2; o.casco([-0.15, 0.15].flatMap((d): P3[] => [a, b].flatMap((g): P3[] => [[x + 1.5 + Math.cos(g) * 0.7, 1.7 + Math.sin(g) * 0.7, z + d], [x + 1.5 + Math.cos(g) * 0.45, 1.7 + Math.sin(g) * 0.45, z + d]])), 'pieza'); }
    for (const d of [-0.6, 0.6]) { tubo(o, [x + 1.5, 1.7, z + d * 0.2], [x - 0.4, 2.2, z + d], 0.1, 0.1, 'viga', 4); tubo(o, [x - 0.4, 2.2, z + d], [x - 2.5, 2.7, z + d], 0.1, 0.1, 'viga', 4); tubo(o, [x - 0.8, 1, z + d], [x - 0.6, 2.2, z + d], 0.12, 0.12, 'viga', 4); }
    for (const d of [-0.6, 0.6]) tubo(o, [x + 1.5, 1.7, z], [x + 1.5, 1.7, z + d * 0.25], 0.12, 0.12, 'viga', 4);
    for (const a of [0, 90]) tubo(o, [x + 1.5 - Math.cos(a * G) * 0.5, 1.7 - Math.sin(a * G) * 0.5, z], [x + 1.5 + Math.cos(a * G) * 0.5, 1.7 + Math.sin(a * G) * 0.5, z], 0.07, 0.07, 'viga', 4);
  }

  // ── las costillas de hierro del techo, la cumbrera y las canastas que cuelgan ──
  const medio = (z: number): number => { for (let i = 10; i < 16; i++) { const [ax, az] = ps[i], [bx, bz] = ps[(i + 1) % 16]; if ((z - az) * (z - bz) <= 0 && az !== bz) return ax + ((bx - ax) * (z - az)) / (bz - az); } return 12; };
  for (const z of [9, 21, 33, 45, 57]) for (const s of [-1, 1]) {
    const m = medio(z) - 0.8;
    vara(o, [[s * m, 13, z], [s * (m - 0.2), 21, z], [s * m * 0.74, 25.4, z], [s * m * 0.4, 27.9, z], [0, 29, z]], 0.5, 0.3, 'viga', 4);
    o.prisma(s * (m + 0.3), 12, z, 0.3, 0.6, 1, 0.9, 1.1, 'pieza');
  }
  o.caja(0, 28.7, 33, 0.7, 0.7, 50, 'viga');
  for (const s of [-1, 1]) for (const [z0, z1] of [[9, 21], [21, 33], [33, 45], [45, 57]]) tubo(o, [s * (medio(z0) - 0.8) * 0.74, 25.4, z0], [s * (medio(z1) - 0.8) * 0.74, 25.4, z1], 0.16, 0.16, 'viga', 4);
  for (const [x, y, z] of [[-8, 17.6, 9], [9, 19.4, 21], [-10, 20, 45], [8, 17, 57]]) {
    o.adorno('cadena', x, y + 1.3, z, 0, 28 - y - (Math.abs(x) > 9 ? 2.2 : 1.2), 0);
    tubo(o, [x, y, z], [x, y + 1, z], 0.6, 1.2, 'viga', 8); penacho(o, x, y + 1.25, z, 1.9, 7, 0.55, z); vara(o, [[x + 0.9, y + 0.9, z], [x + 1.5, y + 0.5, z + 0.2], [x + 1.55, y - 0.9, z + 0.3]], 0.14, 0.04, 'piso', 4);
    tubo(o, [x - 1.15, y + 1, z], [x + 1.15, y + 1, z], 0.08, 0.08, 'viga', 4);
  }

  // corrientes de las rejillas calientes, y la cadena que baja de la copa a la salida
  o.viento(6.6, 1, 46.6 - 8, 3.4, 12, 3.4, 14).viento(-5.6, 1, 47, 3.6, 14.5, 3.6, 14);
  o.riel('cadena', [[14.4, 12.6, 40], [9, 13, 31], [8, 14, 23], [1, 14.4, 19], [-8, 13.8, 18.5], [-13.5, 13.6, 27], [-12.5, 13.6, 38], [-9, 13.4, 50], [-4, 12.2, 57]]);
  o.ancla([-9, 20, 18], [10, 20, 44], [0, 19, 54]);
  o.puesto('suelo', [3, 1, 15], [-5, 1, 40], [6, 1, 52], [-14.8, 8.4, 31], [14.6, 8.4, 37.6], [0, 11, 60], [-6, 1, 27])
    .puesto('percha', [-17.2, 11, 40], [17.2, 11, 40], [8, 8.4, 37.4])
    .puesto('aire', [-10, 14, 18], [10, 15, 50], [0, 19, 18]);
  o.disco('tiempo', [-8.4, 18.2, 26], [17.2, 12.2, 46]).disco('vida', [6, 15.4, 45.4]);
  return o.ruta([0, 1, 2], [-1.2, 1, 8], [-5, 1, 13], [-9, 3.4, 17], [-13.4, 5.8, 23.6], [-14.8, 8.4, 31], [-17.2, 11, 34.4], [-17.2, 11, 43], [-14.4, 11, 53], [-8, 11, 59], [0, 11, 64]);
}

// ── CLIFFHANGER: el acantilado ──
/** Marca como «no llana» la última pieza de pasto: así el decorado no le clava a cada cornisa sus pendones y tirantes.
 *  Se cambian de orden los ejes y sus medidas juntos, así la caja sigue siendo la misma. */
function silvestre(o: Obra): void { const q = o.d.solidos[o.d.solidos.length - 1], [x, y, z] = q.ejes; q.ejes = [x, z, y]; q.h = v3(q.h.x, q.h.z, q.h.y); }
/** Un peñasco: anillos irregulares [y, radio] alrededor de un eje, con pasto arriba si se pisa. */
function penasco(o: Obra, x: number, z: number, perfil: [number, number][], n = 7, giro = 0, tapa = true): void {
  const anillo = (y: number, r: number, k: number): P3[] => Array.from({ length: n }, (_, i): P3 => { const a = (i / n) * Math.PI * 2 + giro, q = r * (1 + 0.16 * Math.sin(i * 2.7 + k * 1.9)); return [x + Math.sin(a) * q, y, z + Math.cos(a) * q]; });
  for (let k = 0; k + 1 < perfil.length; k++) o.casco([...anillo(perfil[k][0], perfil[k][1], k), ...anillo(perfil[k + 1][0], perfil[k + 1][1], k + 1)], 'muro');
  if (tapa) { const [y, r] = perfil[perfil.length - 1]; o.casco([...anillo(y, r * 1.06, perfil.length - 1), ...anillo(y + 0.4, r * 1.02, perfil.length - 1)], 'piso'); silvestre(o); }
}
/** Una pared escalonada en L, con la caída al este: cornisas en la roca, un puente de piedra que salta hasta un peñón,
 *  agujas para cruzar, contrafuertes, una grúa de sillería y, arriba de todo, las almenas. */
function acantilado(): Obra {
  const o = new Obra('acantilado', 'puente', true);
  o.volumen(-22, -16, 0, 36, 32, 70).salida(36, 14, 52, 1).vacio(8, -12, 36, 54, 68);
  // ── la pared del oeste: tres bandas que se van retirando; el tope de cada una es una cornisa ──
  /** Paño de roca: de z0 a z1, con la cara (algo torcida) en f0→f1. */
  const oeste = (z0: number, z1: number, f0: number, f1: number, y0: number, y1: number, pasto = true): void => {
    bloque(o, [[-21, z0], [f0, z0], [f1, z1], [-21, z1]], y0, pasto ? y1 - 0.4 : y1, 'muro');
    if (pasto) { bloque(o, [[-21, z0], [f0 + 0.25, z0], [f1 + 0.25, z1], [-21, z1]], y1 - 0.4, y1, 'piso'); silvestre(o); }
  };
  // banda baja
  oeste(0, 10, -6.4, -6.8, -16, 0); oeste(10, 15.5, -8, -7, -16, 1.6); oeste(15.5, 25, -6.6, -7.6, -16, 4); oeste(25, 33, -12.4, -12.8, -16, -4); oeste(33, 40, -12.6, -11.4, -16, -1); oeste(40, 49, -7, -8, -16, 7.6); oeste(49, 58.6, -9, -7.6, -16, 8.8);
  // banda media: se retira y deja la cornisa
  oeste(0, 10, -12, -11, 0, 11); oeste(10, 20, -11.4, -12.6, 1.6, 13); oeste(20, 29, -13, -12.4, 4, 12); oeste(29, 40, -14.6, -14, -4, 16, false); oeste(40, 49, -12.6, -13.4, 7.6, 15); oeste(49, 58.6, -13, -12, 8.8, 17);
  // banda alta, hasta las almenas
  for (const [z0, z1, f, y0, y1] of [[0, 12, -15.4, 11, 20], [12, 24, -16.6, 13, 24], [24, 34, -15.6, 12, 22], [34, 46, -17, 16, 26], [46, 58.6, -15.8, 15, 23]]) {
    oeste(z0, z1, f, f - 0.6, y0, y1, false);
    bloque(o, [[-21, z0], [f + 0.5, z0], [f - 0.1, z1], [-21, z1]], y1, y1 + 0.6, 'pieza');
    for (let z = z0 + 0.8; z < z1 - 1.2; z += 2.4) { const x = f + 0.3 - (0.6 * (z - z0)) / (z1 - z0); o.caja(x - 0.35, y1 + 0.6, z + 0.5, 0.6, 1.1, 1.3, 'muro').caja(x - 0.35, y1 + 1.7, z + 0.5, 0.75, 0.18, 1.45, 'pieza'); }
  }
  // ── la pared del norte, el otro brazo de la L ──
  const norte = (x0: number, x1: number, f0: number, f1: number, y0: number, y1: number, pasto = true): void => {
    bloque(o, [[x0, f0], [x1, f1], [x1, 69.5], [x0, 69.5]], y0, pasto ? y1 - 0.4 : y1, 'muro');
    if (pasto) { bloque(o, [[x0, f0 - 0.25], [x1, f1 - 0.25], [x1, 69.5], [x0, 69.5]], y1 - 0.4, y1, 'piso'); silvestre(o); }
  };
  norte(-21, -8, 58.6, 59, -16, 10); norte(-8, 3, 57, 56, -16, 10); norte(3, 13, 57.6, 58.4, -16, 10); norte(13, 24, 57, 56.6, -16, 11.6); norte(24, 36, 59, 58.4, -16, 14);
  norte(-21, -8, 61, 61.4, 10, 19); norte(-8, 3, 61.4, 60.8, 10, 17.6); norte(3, 13, 61, 62, 10, 20); norte(13, 24, 62, 61.4, 11.6, 19); norte(24, 36, 61.4, 62.4, 14, 23, false);
  for (const [x0, x1, f, y0, y1] of [[-21, -6, 63.4, 19, 24], [-6, 9, 64.4, 17.6, 23], [9, 22, 63.6, 20, 27], [22, 36, 64.6, 19, 25]]) {
    norte(x0, x1, f, f + 0.4, y0, y1, false);
    bloque(o, [[x0, f - 0.5], [x1, f - 0.1], [x1, 69.5], [x0, 69.5]], y1, y1 + 0.6, 'pieza');
    for (let x = x0 + 0.8; x < x1 - 1.2; x += 2.4) { const z = f - 0.3 + (0.4 * (x - x0)) / (x1 - x0); o.caja(x + 0.5, y1 + 0.6, z + 0.35, 1.3, 1.1, 0.6, 'muro').caja(x + 0.5, y1 + 1.7, z + 0.35, 1.45, 0.18, 0.75, 'pieza'); }
  }
  // los estratos: vetas de roca que sobresalen de la cara, a distintas alturas
  for (const [z, y, x, l] of [[5, -9, -6.6, 8], [20, -13, -7.1, 9], [36, -10, -12, 7], [50, -6, -8.2, 10], [13, -12, -7.6, 9], [44, -11, -7.6, 8], [31, 7, -14.2, 6], [6, 6, -11.4, 7]]) penasco(o, x - 0.2, z, [[y - 2.4, 0.3], [y, l * 0.19], [y + 0.9, l * 0.16]], 6, z, false);
  for (const [x, y, z] of [[-2, -10, 56.6], [9, -4, 58], [19, -10, 57], [30, -5, 58.8], [-13, -8, 58.8]]) penasco(o, x, z, [[y - 3, 0.4], [y, 2], [y + 1, 1.7]], 6, x, false);

  // ── el peñón y el puente natural que lo une a la pared ──
  penasco(o, 12, 31, [[-16, 6.4], [-11, 3.6], [-8, 4.4], [-2, 3.2], [3.2, 4.2], [5.6, 5.4]], 8, 0.3);
  {
    const A = [-7.2, 4, 21], B = [8, 6, 29.6], N = 8, dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz), nx = dz / l, nz = -dx / l;
    const corte = (t: number): P3[] => { const y = A[1] + (B[1] - A[1]) * t + Math.sin(t * Math.PI) * 1.4, e = Math.pow(Math.abs(2 * t - 1), 2.4), g = 1 + 5.4 * e, w = 2.1 + e * 1.3 + Math.sin(t * 19) * 0.2, x = A[0] + dx * t, z = A[2] + dz * t;
      return [[x + nx * w, y, z + nz * w], [x - nx * w, y, z - nz * w], [x + nx * w * 0.8, y - g * 0.65, z + nz * w * 0.8], [x - nx * w * 0.8, y - g * 0.65, z - nz * w * 0.8], [x + nx * w * 0.3, y - g - Math.sin(t * 23) * 0.3, z + nz * w * 0.3], [x - nx * w * 0.3, y - g, z - nz * w * 0.3]]; };
    for (let i = 0; i < N; i++) {
      const a = corte(i / N), b = corte((i + 1) / N); o.casco([...a, ...b], 'muro');
      o.casco([a[0], a[1], b[0], b[1]].flatMap(([x, y, z]): P3[] => [[x, y - 0.02, z], [x, y + 0.14, z]]), 'piso'); silvestre(o);
    }
  }
  // en el peñón, lo que queda de una atalaya: dos jambas, medio arco y el tambor caído
  for (const s of [-1, 1]) { const x = 14.6, z = 31 + s * 2.4; o.prisma(x, 6, z, 1.5, 1.5, 1.2, 1.2, s > 0 ? 5 : 6.4, 'pieza'); if (s < 0) o.prisma(x, 12.4, z, 1.6, 1.6, 1.6, 1.6, 0.6, 'viga'); }
  for (const [z0, y0, z1, y1] of [[28.6, 12.6, 29.6, 14.4], [29.6, 14.4, 31, 15.2], [31, 15.2, 32.4, 14.9]]) o.casco([14, 15.2].flatMap((x): P3[] => [[x, y0, z0], [x, y1, z1], [x, y0 + 1.1, z0], [x, y1 + 0.9, z1]]), 'pieza');
  tubo(o, [10, 6.6, 33.4], [11.8, 6.6, 34.2], 0.65, 0.65, 'pieza', 9);

  // ── las agujas: dos peñascos más para llegar al otro brazo ──
  penasco(o, 14.6, 42, [[-16, 4.4], [-10, 2.2], [0, 2.9], [5, 2.1], [7.6, 3]], 7, 1.1);
  penasco(o, 8.6, 50.4, [[-16, 3.8], [-9, 1.8], [2, 2.6], [6.6, 1.7], [9.1, 2.6]], 7, 2.3);
  penasco(o, 27, 27, [[-16, 4], [-12, 2.4], [-6, 3], [0, 1.4], [3, 2.4]], 6, 0.5);
  penasco(o, 25.4, 9, [[-16, 2.8], [-13, 1.6], [-9, 2.2], [-6, 0.5]], 6, 1.7, false);

  // ── contrafuertes de sillería contra el brazo norte ──
  for (const [x, alto, sale] of [[3, 12.4, 51], [21, 13, 50.6]]) {
    for (const [y0, y1, w, z] of [[-16, -6, 4.2, sale - 1.6], [-6, 4, 3.6, sale - 0.6], [4, alto, 3, sale + 0.6]]) { bloque(o, [[x - w / 2, z], [x + w / 2, z], [x + w / 2, 59], [x - w / 2, 59]], y0, y1 - 0.5, 'pieza'); o.casco([[x - w / 2 - 0.25, y1 - 0.5, z - 0.25], [x + w / 2 + 0.25, y1 - 0.5, z - 0.25], [x - w / 2 - 0.25, y1 - 0.5, 59], [x + w / 2 + 0.25, y1 - 0.5, 59], [x - w / 2, y1, z], [x + w / 2, y1, z], [x - w / 2, y1, 59], [x + w / 2, y1, 59]], 'viga'); }
    for (const s of [-1, 1]) o.prisma(x + s * 0.9, alto, 57.8, 0.8, 0.8, 0.7, 0.7, 2, 'pieza').prisma(x + s * 0.9, alto + 2, 57.8, 1, 1, 0.08, 0.08, 1.8, 'viga');
  }
  // ── el rellano de la salida, sobre sus ménsulas, con el portal ──
  bloque(o, [[25.6, 47], [36, 46], [36, 59.2], [25.6, 59.2]], 12.8, 14, 'pieza');
  for (const x of [28, 33.6]) o.casco([-0.9, 0.9].flatMap((d): P3[] => [[x + d, 12.8, 47.6], [x + d, 12.8, 59], [x + d, 4, 59], [x + d, 7, 57]]), 'pieza');
  for (const z of [48.4, 55.6]) { o.prisma(34.8, 14, z, 1.6, 1.6, 1.3, 1.3, 6, 'pieza').prisma(34.8, 20, z, 1.7, 1.7, 1.7, 1.7, 0.5, 'viga').prisma(34.8, 20.5, z, 1.3, 1.3, 0.08, 0.08, 2.4, 'viga'); }
  // el arranque: dos pilones en la puerta
  for (const x of [-4.6, 4.6]) o.prisma(x, 0, 1.4, 1.8, 1.8, 1.4, 1.4, 6.4, 'pieza').prisma(x, 6.4, 1.4, 1.9, 1.9, 1.9, 1.9, 0.5, 'viga').prisma(x, 6.9, 1.4, 1.5, 1.5, 0.08, 0.08, 2.6, 'viga');
  o.casco([[-4.6, -5, 9.6], [-6.8, -5, 6], [-6.8, -5, 9.6], [4.8, -0.02, 0], [4.8, -0.02, 8.8], [-6.8, -0.02, 0], [-6.8, -0.02, 10], [3, -1.8, 0.2], [3, -1.8, 7.4]], 'muro');
  bloque(o, [[-6.5, 0], [4.9, 0], [5.4, 4], [3.8, 8.8], [-2, 9.6], [-6.5, 10]], -0.02, 0.4, 'piso');

  // ── la torre de la esquina, en el codo de la L ──
  penasco(o, -13, 59.5, [[11, 0.6], [15, 3.4], [16, 4]], 8, 0.4, false);
  tubo(o, [-13, 16, 59.5], [-13, 23.6, 59.5], 3.8, 3.5, 'muro', 8); tubo(o, [-13, 23.6, 59.5], [-13, 24.8, 59.5], 4.3, 4.3, 'pieza', 8); tubo(o, [-13, 24.8, 59.5], [-13, 30, 59.5], 3.9, 0.1, 'viga', 8); tubo(o, [-13, 29.8, 59.5], [-13, 31.6, 59.5], 0.12, 0.05, 'viga', 4);
  for (const [a, y] of [[2.4, 18.6], [2.4, 21.6], [1.55, 20]]) o.girada(-13 + Math.sin(a) * 3.55, y, 59.5 + Math.cos(a) * 3.55, 0.6, 1.8, 0.5, a, 0, 'viga');

  // ── la grúa de cantero: mástil en la cornisa alta del norte, pluma sobre el vacío y su plataforma colgada ──
  const gx = 16.5;
  tubo(o, [gx, 19, 62.6], [gx, 27.4, 62.6], 0.55, 0.45, 'viga', 4); tubo(o, [gx, 26.6, 63.4], [gx, 26, 45], 0.42, 0.32, 'viga', 4); tubo(o, [gx, 20.4, 62.4], [gx, 26.2, 54], 0.26, 0.26, 'viga', 4);
  tubo(o, [gx - 2.4, 19.5, 63], [gx, 25, 62.6], 0.22, 0.22, 'viga', 4); tubo(o, [gx + 2.4, 19.5, 63], [gx, 25, 62.6], 0.22, 0.22, 'viga', 4);
  o.adorno('cadena', gx, 17.5, 45.8, 0, 8.4, 0); tubo(o, [gx, 17, 45.8], [gx, 17.9, 45.8], 0.3, 0.1, 'viga', 6);
  for (const [dx, dz] of [[-1.7, -1.7], [1.7, -1.7], [1.7, 1.7], [-1.7, 1.7]]) tubo(o, [gx + dx, 11.8, 45.8 + dz], [gx, 17.2, 45.8], 0.07, 0.07, 'viga', 4);
  o.caja(gx, 11.3, 45.8, 4.2, 0.5, 4.2, 'viga');
  { const cy = 26.6, cz = 45.4; for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2, b = ((k + 1) / 9) * Math.PI * 2; o.casco([-0.55, 0.55].flatMap((d): P3[] => [a, b].flatMap((g): P3[] => [[gx + d * 0.5, cy + Math.sin(g) * 0.9, cz + Math.cos(g) * 0.9], [gx + d * 0.5, cy + Math.sin(g) * 0.55, cz + Math.cos(g) * 0.55]])), 'pieza'); } tubo(o, [gx - 0.6, cy, cz], [gx + 0.6, cy, cz], 0.6, 0.6, 'viga', 6); }

  // ── cómo se mueve uno ──
  o.girada(-13.7, 4.4, 33, 0.5, 6.4, 13, 0, 0, 'correr');
  o.viento(22, -14, 43, 4.6, 16, 4.6, 15);
  red(o, -12.8, -5, 29, [1, 0], 5.4);
  o.riel('cadena', [[-9.6, 6, 8], [-4, 9.4, 15], [4, 11, 19.4], [18, 11, 26], [21, 12.4, 38], [24, 14.6, 45], [28.4, 15.2, 50]]);
  o.ancla([2, 18, 28], [18, 20, 36], [4, 18, 50]);
  o.puesto('suelo', [0, 0.4, 6], [10, 6, 29], [14.6, 8, 42], [-6, 10, 57.6], [30, 14, 52], [-9.6, 8.8, 53], [-9.5, 4, 19])
    .puesto('percha', [16.5, 11.8, 45.8], [3, 12.4, 54], [21, 13, 54])
    .puesto('aire', [4, 14, 18], [22, 16, 36], [0, 16, 46]);
  o.disco('tiempo', [22, 13, 43], [16.5, 13, 45.8]).disco('vida', [27, 5, 27]);
  return o.ruta([0, 0.4, 2], [-4, 0.4, 7.6], [-9.4, 1.6, 12.6], [-9.4, 4, 18.4], [-6.4, 4.4, 21.4], [-1.4, 6.2, 24.4], [3.4, 6.6, 27], [9.6, 6, 30.4], [13.2, 8, 40], [14.2, 8, 42.4], [9, 9.5, 49.6], [6, 10, 57.6], [10, 10, 57.8], [18, 11.6, 58], [26.6, 14, 56], [33, 14, 52]);
}

// ── RING LEADER: el carillón ──
/** Una campana de verdad, hueca: el labio abierto, la cintura, los hombros, la corona con sus asas y el badajo.
 *  `y` es la boca; `n`, los lados. Devuelve la altura de donde se cuelga. */
function campana(o: Obra, x: number, y: number, z: number, R: number, H: number, n = 10): number {
  const c: P2 = [x, z], t = R * 0.13 + 0.08, perfil: [number, number][] = R > 2 ? [[0, 1], [0.14, 0.83], [0.42, 0.65], [0.82, 0.56], [1, 0.3]] : [[0, 1], [0.18, 0.77], [0.8, 0.57], [1, 0.3]];
  for (let i = 0; i + 1 < perfil.length; i++) { const [f0, r0] = perfil[i], [f1, r1] = perfil[i + 1]; aro(o, c, [y + f0 * H, r0 * R - t, r0 * R], [y + f1 * H, Math.max(0.05, r1 * R - t), r1 * R], n, 'viga'); }
  aro(o, c, [y - 0.04, R - t, R * 1.05], [y + H * 0.06, R * 0.92 - t, R * 0.97], n, 'viga'); if (R > 4) aro(o, c, [y + H * 0.7, R * 0.52, R * 0.64], [y + H * 0.75, R * 0.5, R * 0.63], n, 'pieza');
  bloque(o, Array.from({ length: n }, (_, k) => plano(polar(c)((k * 360) / n, R * 0.34))), y + H - 0.3, y + H + 0.02, 'viga');
  const a = R * 0.2, alto = y + H + R * 0.42;
  for (const s of [-1, 1]) vara(o, [[x + s * a, y + H - 0.1, z], [x + s * a * 1.1, alto - R * 0.16, z], [x + s * a * 0.3, alto, z]], R * 0.07, R * 0.07, 'viga', 4);
  tubo(o, [x - a * 0.5, alto, z], [x + a * 0.5, alto, z], R * 0.08, R * 0.08, 'viga', 4);
  tubo(o, [x, y + H - 0.2, z], [x, y + H * 0.14, z], R * 0.05 + 0.03, R * 0.04 + 0.03, 'viga', 4); tubo(o, [x, y + H * 0.14, z], [x, y - H * 0.02, z], R * 0.17, R * 0.12, 'viga', 8);
  return alto;
}
/** Rueda de campanero: aro de madera de canto, con sus rayos. El eje corre según `yaw`. */
function rueda(o: Obra, x: number, y: number, z: number, R: number, yaw: number, n = 10): void {
  const ex = Math.sin(yaw), ez = Math.cos(yaw), lx = Math.cos(yaw), lz = -Math.sin(yaw), g = 0.13 + R * 0.03, P = (a: number, r: number, d: number): P3 => [x + lx * Math.cos(a) * r + ex * d, y + Math.sin(a) * r, z + lz * Math.cos(a) * r + ez * d];
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, b = ((k + 1) / n) * Math.PI * 2; o.casco([-g, g].flatMap((d): P3[] => [P(a, R, d), P(a, R * 0.8, d), P(b, R, d), P(b, R * 0.8, d)]), 'viga'); }
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI + 0.3; tubo(o, P(a, R * 0.85, 0), P(a + Math.PI, R * 0.85, 0), R * 0.05, R * 0.05, 'viga', 4); }
}
/** Un campanario en pozo, de planta de estrella de ocho puntas: la campana mayor en el medio y seis menores colgando de vigas
 *  que van de punta a punta. Se sube de balcón en balcón pegado al muro y se cruza arriba, sobre el yugo de la grande. */
function carillon(): Obra {
  const o = new Obra('carillon', 'pozo'), cz = 23 * Math.cos(11 * G), C: P2 = [0, cz], P = polar(C), ps: P2[] = [];
  for (let k = 0; k < 8; k++) { const A = 45 * k; ps.push(plano(P(A - 11, 23)), plano(P(A + 11, 23)), plano(P(A + 22.5, 18))); }
  const huecos: [number, number, number, number?][] = [[0, 1, 6.5], [12, 29, 34.5]];
  for (const k of [1, 2, 3, 5, 6, 7]) huecos.push([k * 3, 32, 40, 4.4]);
  recinto(o, ps, 0, 46, huecos);
  o.d.entradas[0].p.y = 1; o.salida(0, 29, 2 * cz);
  bloque(o, ps, 0, 1, 'pieza'); losa(o, ps, C, 46, 1, 0.55);
  // las persianas de piedra de las ventanas del campanario
  for (const k of [1, 2, 3, 5, 6, 7]) { const [x, , z] = P(45 * k, 23 * Math.cos(11 * G) - 0.5), yaw = 45 * k * G; for (let i = 0; i < 4; i++) o.girada(x, 33 + i * 2, z, 4.7, 0.25, 1.4, yaw, 0, 'viga'); }

  // ── la campana mayor, su yugo (la viga por la que se cruza) y su rueda ──
  const cuelgue = campana(o, 0, 12.6, cz, 4.8, 9.2, 11);
  o.caja(0, 25.4, cz, 43.6, 1.4, 2.4, 'viga');
  for (const s of [-1, 1]) { o.caja(s * 0.95, cuelgue - 0.3, cz, 0.4, 25.5 - cuelgue + 0.3, 0.7, 'pieza'); o.casco([-0.8, 0.8].flatMap((d): P3[] => [[s * 21.8, 21.4, cz + d], [s * 21.8, 25.4, cz + d], [s * 17.6, 25.4, cz + d]]), 'pieza'); }
  o.caja(0, cuelgue - 0.35, cz, 2.3, 0.5, 0.8, 'viga');
  rueda(o, 6.2, 23.4, cz, 3, Math.PI / 2, 10); tubo(o, [0.9, 23.4, cz], [6.4, 23.4, cz], 0.24, 0.24, 'viga');

  // ── las seis menores, cada una de su viga, de punta a punta: [ángulo medio, altura de la viga, boca, radio, alto] ──
  for (const [m, yb, y, R, H, soga] of [[22.5, 20, 12.8, 2.5, 4.6, 1], [157.5, 16.2, 10.6, 1.7, 3.4, 1], [247.5, 11.6, 4.4, 2.8, 4.8, 0], [337.5, 31.6, 27.4, 1.4, 2.7, 1], [112.5, 36.4, 29.6, 2.3, 4.6, 1], [292.5, 39.4, 35.2, 1.5, 2.6, 0]]) {
    const a = P(m - 67.5, 22.2), b = P(m + 67.5, 22.2), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), [x, , z] = P(m, 23 * Math.cos(67.5 * G));
    o.girada((a[0] + b[0]) / 2, yb - 0.5, (a[2] + b[2]) / 2, 1.3, 1, Math.hypot(b[0] - a[0], b[2] - a[2]), yaw, 0, 'viga');
    const alto = campana(o, x, y, z, R, H, R > 2 ? 9 : 7);
    o.girada(x, (alto + yb - 0.9) / 2, z, 0.5, yb - 0.9 - alto + 0.2, 0.9, yaw, 0, 'pieza');
    // la rueda va al lado, sobre el mismo eje, y de ella baja la soga hasta el piso del campanario
    const dx = Math.sin(yaw), dz = Math.cos(yaw), wx = x + dx * (R + 0.5), wz = z + dz * (R + 0.5), wy = alto + 0.05, Rr = R * 0.6;
    rueda(o, wx, wy, wz, Rr, yaw, 7); tubo(o, [x, wy, z], [wx + dx * 0.2, wy, wz + dz * 0.2], 0.14, 0.14, 'viga', 4);
    if (soga) { const sx = wx + Math.cos(yaw) * Rr * 0.9, sz = wz - Math.sin(yaw) * Rr * 0.9; tubo(o, [sx, wy, sz], [sx, 2.6, sz], 0.07, 0.07, 'viga', 4); tubo(o, [sx, 2.6, sz], [sx, 4.2, sz], 0.2, 0.2, 'pieza', 6); tubo(o, [sx, 1, sz], [sx, 1.25, sz], 0.6, 0.6, 'pieza', 8); tubo(o, [sx, 1.2, sz], [sx, 2.7, sz], 0.05, 0.05, 'viga', 4); }
  }

  // ── la subida: balcones de piedra en las puntas y tablados de madera en los rincones ──
  const paso = (i: number): P3 => P(22.5 * i, i % 2 ? 14.8 : 18.4, 1 + 2.15 * i);
  for (let i = 1; i <= 11; i++) {
    const u = 22.5 * i, y = 1 + 2.15 * i, punta = i % 2 === 0, r0 = punta ? 16.2 : 12.8, r1 = punta ? 22 : 17.4, w = punta ? 2.9 : 2.2;
    const n: P2 = [Math.cos(u * G), -Math.sin(u * G)], en = (r: number, t: number, h: number): P3 => { const [x, , z] = P(u, r); return [x + n[0] * t, h, z + n[1] * t]; };
    if (punta) o.casco([-w, w].flatMap((t): P3[] => [en(r0, t * 0.82, y), en(r0, t * 0.82, y - 0.55), en(r1, t, y), en(r1, t, y - 0.55)]), 'pieza');
    else o.casco([y, y - 0.55].flatMap((h): P3[] => [en(r0, -w * 0.82, h), en(r0, w * 0.82, h), en(17.3, 0, h), en(19, -w, h), en(19, w, h)]), 'viga'); // en el rincón, el tablado sigue el quiebre del muro
    for (const t of [-w * 0.55, w * 0.55]) {
      if (punta) o.casco([-0.35, 0.35].flatMap((d): P3[] => [en(r1, t + d, y - 3.4), en(r1, t + d, y - 0.5), en(r0 + 1, t + d, y - 0.5)]), 'pieza');
      else { const f = 17 + Math.abs(t); tubo(o, en(f, t, y - 3), en(r0 + 1, t, y - 0.45), 0.24, 0.2, 'viga', 4); tubo(o, en(f, t, y - 3.3), en(f, t, y - 0.4), 0.2, 0.2, 'viga', 4); }
    }
    if (punta) for (const t of [-w + 0.4, w - 0.4]) { const [x, , z] = en(r1 - 1, t, 0); o.prisma(x, y, z, 0.6, 0.6, 0.4, 0.4, 1.5, 'pieza').prisma(x, y + 1.5, z, 0.75, 0.75, 0.05, 0.05, 0.7, 'viga'); }
  }
  // arriba: del yugo a la salida por una pasarela empinada, y el balcón de la puerta
  o.rampa(0, 26.8, cz + 1, 0, 29, cz + 12, 3.2, 0.5, 'viga');
  bloque(o, [[-3.4, cz + 11.9], [3.4, cz + 11.9], [5, 2 * cz - 0.8], [-5, 2 * cz - 0.8]], 28.2, 29, 'pieza');
  for (const s of [-1, 1]) o.casco([-0.45, 0.45].flatMap((d): P3[] => [[s * 3 + d, 23, 2 * cz - 1], [s * 3 + d, 28.2, 2 * cz - 1], [s * 2.4 + d, 28.2, cz + 12.6]]), 'pieza');

  // ── abajo: el cuarto de los campaneros, con el tambor bajo la grande ──
  o.tambor(0, 2.2, cz, 2.6, 19); aro(o, C, [1, 2.2, 3.4], [1.7, 2.2, 3.1], 12, 'pieza'); aro(o, C, [1.7, 2.35, 2.9], [2.3, 2.45, 2.75], 12, 'viga');
  for (const u of [67.5, 292.5]) { const [x, , z] = P(u, 14.6), yaw = u * G; o.girada(x, 1.9, z, 4.4, 0.3, 1.1, yaw, 0, 'viga'); for (const s of [-1.7, 1.7]) o.girada(x + Math.cos(yaw) * s, 1.375, z - Math.sin(yaw) * s, 0.4, 0.75, 0.9, yaw, 0, 'pieza'); }

  // ── cómo se mueve uno ──
  for (const u of [33.75, 326.25]) { const [x, , z] = P(u, 12.5); o.viento(x, 1, z, 3.6, 16, 3.6, 15); }
  for (const u of [303.75, 258.75]) { const [x, , z] = P(u, 19); o.girada(x, u > 280 ? 12 : 19, z, 7.5, 5.5, 0.5, u * G + Math.PI, 0, 'correr'); }
  o.riel('filo', [P(292, 13.5, 26.6), P(330, 13, 22.4), P(20, 12.5, 18), P(60, 14, 14), P(95, 12.5, 12)]);
  o.ancla([0, 37, cz - 8], [-9, 33, cz + 4], [9, 24, cz - 9]);
  o.puesto('suelo', P(20, 8, 1), P(160, 11, 1), P(300, 9, 1), P(90, 19, 9.6), P(180, 19, 18.2), [0, 29, cz + 17], P(270, 13, 26.8))
    .puesto('percha', P(45, 19, 5.3), P(225, 19, 22.5), [-8, 26.8, cz])
    .puesto('aire', [0, 8, cz - 8], [8, 20, cz + 6], [-6, 33, cz - 4]);
  o.disco('tiempo', [0, 8, cz], [-10, 28.2, cz]).disco('vida', P(180, 19, 19.4));
  const ruta: P3[] = [[0, 1, 2]]; for (let i = 1; i <= 11; i++) ruta.push(paso(i));
  return o.ruta(...ruta, P(270, 16, 26.8), [0, 26.8, cz], [0, 29, cz + 13], [0, 29, 2 * cz - 1.6]);
}

// ── CAGE FIGHT: la pajarera ──
/** Una pluma caída: el cañón y, a cada lado, las barbas en tres tramos que se afinan. Apoyada en el piso, a lo largo de `a` (radianes). */
function pluma(o: Obra, x: number, y: number, z: number, a: number, l: number): void {
  const dx = Math.sin(a), dz = Math.cos(a), P = (f: number, k: number, h: number): P3 => [x + dx * (f - 0.5) * l + dz * k, y + h, z + dz * (f - 0.5) * l - dx * k];
  tubo(o, P(-0.16, 0, 0.14), P(0.7, 0, 0.3), 0.14, 0.11, 'viga', 5); tubo(o, P(0.7, 0, 0.3), P(1, 0, 0.55), 0.11, 0.03, 'viga', 5);
  for (const s of [-1, 1]) for (const [f0, w0, f1, w1] of [[0.05, 0.35, 0.3, 1], [0.33, 1.05, 0.62, 0.9], [0.64, 0.95, 0.99, 0.04]]) o.casco([0, 0.16].flatMap((h): P3[] => [P(f0, 0, h), P(f1, 0, h), P(f0 + 0.09, s * w0 * l * 0.13, h + 0.04), P(f1 + 0.07, s * w1 * l * 0.13, h + 0.1)]), 'pieza');
}
/** Una pajarera de gigantes en una sala redonda: la jaula con sus barrotes, aros y cúpula, la puerta abierta, la escalerita,
 *  las perchas, el columpio, el comedero, el bebedero y el nido arriba. Lo que comía ahí no está. */
function pajarera(): Obra {
  const o = new Obra('pajarera', 'sala'), cz = 27, C: P2 = [0, cz], P = polar(C), K = Math.cos(11.25 * G);
  const ronda = (r: number): P2[] => Array.from({ length: 16 }, (_, k) => plano(P(-11.25 + 22.5 * k, r / K)));
  const ps = ronda(27);
  recinto(o, ps, 0, 44, [[0, 1, 6.5], [8, 16, 21.5], [2, 22, 34, 5], [4, 22, 34, 5], [6, 22, 34, 5], [10, 22, 34, 5], [12, 22, 34, 5], [14, 22, 34, 5]]);
  o.d.entradas[0].p.y = 1; o.salida(0, 16, 54);
  bloque(o, ps, 0, 1, 'pieza'); losa(o, ps, C, 44, 1, 0.5);
  o.caja(0, 42, cz, 53, 1.1, 1.6, 'viga'); // la viga de la que cuelga todo

  // ── la bandeja de la jaula ──
  const BAR = 16.4;
  bloque(o, ronda(17), 1, 3.4, 'pieza'); aro(o, C, [3.4, 14.4, 17.45], [4, 14.4, 17.45], 16, 'viga', -11.25); bloque(o, ronda(14.6), 3.4, 3.98, 'piso');
  o.rampa(0, 1, cz - 22.6, 0, 4, cz - 17.2, 5.2, 0.6, 'viga');

  // ── los barrotes, que se cierran en cúpula, y los aros que los atan ──
  for (let k = 0; k < 20; k++) {
    const u = 9 + 18 * k, puerta = u < 20 || u > 340 || Math.abs(u - 180) < 20;
    if (!puerta) tubo(o, P(u, BAR, 4), P(u, BAR, 22), 0.3, 0.3, 'viga', 6);
    else tubo(o, P(u, BAR, 19), P(u, BAR, 22), 0.3, 0.3, 'viga', 6);
    vara(o, [P(u, BAR, 22), P(u, 15, 27.4), P(u, 11.4, 31.6), P(u, 6.4, 34.6), P(u, 1.4, 36)], 0.3, 0.22, 'viga', 5);
  }
  for (const y of [19, 22]) aro(o, C, [y - 0.3, BAR - 0.45, BAR + 0.45], [y + 0.3, BAR - 0.45, BAR + 0.45], 20, 'viga', 9);
  aro(o, C, [31.3, 11.2, 11.9], [31.9, 11.2, 11.9], 20, 'viga', 9);
  tubo(o, [0, 35.4, cz], [0, 37.2, cz], 2, 1.5, 'viga', 12); tubo(o, [0, 37.2, cz], [0, 38, cz], 0.7, 0.5, 'viga', 8);
  { const y = 39.2, R = 1.6; for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, b = ((k + 1) / 10) * Math.PI * 2; o.casco([-0.25, 0.25].flatMap((d): P3[] => [a, b].flatMap((g): P3[] => [[Math.cos(g) * R, y + Math.sin(g) * R, cz + d], [Math.cos(g) * (R - 0.45), y + Math.sin(g) * (R - 0.45), cz + d]])), 'viga'); } }
  o.adorno('cadena', 0, 40.6, cz, 0, 1.6, 0);
  // el aro del medio, que se camina
  for (let k = 0; k < 16; k++) dovela(o, C, 22.5 * k - 11.25, 22.5 * k + 11.25, [9.4, 13.4, BAR], [10, 13.4, BAR], 'viga');
  for (let k = 0; k < 20; k++) { const u = 9 + 18 * k; if (u < 20 || u > 340 || Math.abs(u - 180) < 20) continue; o.casco([u - 0.9, u + 0.9].flatMap((v): P3[] => [P(v, BAR - 0.2, 7), P(v, BAR - 0.2, 9.5), P(v, 14.4, 9.5)]), 'viga'); }

  // ── la puerta de la jaula, abierta hacia afuera, con su candado ──
  {
    const bis = P(27, BAR, 0), fin = P(19, 23.4, 0), en = (f: number, y: number): P3 => [bis[0] + (fin[0] - bis[0]) * f, y, bis[2] + (fin[2] - bis[2]) * f];
    for (const f of [0.04, 0.36, 0.68, 1]) tubo(o, en(f, 4.3), en(f, 13), 0.24, 0.24, 'viga', 5);
    for (const y of [4.6, 9, 13]) tubo(o, en(0, y), en(1, y), 0.26, 0.26, 'viga', 5);
    const [x, , z] = en(1, 0); o.prisma(x, 7.8, z, 1.3, 1.3, 1.1, 1.1, 1.3, 'pieza'); vara(o, [[x - 0.4, 9, z], [x - 0.35, 9.9, z], [x + 0.35, 9.9, z], [x + 0.4, 9, z]], 0.13, 0.13, 'viga', 5);
  }

  // ── la escalerita, las perchas y el columpio ──
  {
    const a = P(34, 11.6, 4), b = P(80, 12.6, 10);
    o.rampa(...a, ...b, 3, 0.4, 'viga');
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), nx = dz / l, nz = -dx / l;
    for (let i = 1; i < 8; i++) { const f = i / 8, x = a[0] + dx * f, z = a[2] + dz * f, y = 4 + 6 * f; tubo(o, [x + nx * 1.6, y + 0.02, z + nz * 1.6], [x - nx * 1.6, y + 0.02, z - nz * 1.6], 0.13, 0.13, 'pieza', 4); }
  }
  /** Una percha: un tronco redondo de barrote a barrote. */
  const percha = (u0: number, u1: number, y: number, r: number): void => { tubo(o, P(u0, BAR, y - r), P(u1, BAR, y - r), r, r, 'viga', 8); };
  percha(117, 243, 14.8, 0.75); percha(81, 279, 7.4, 0.55); percha(99, 261, 25.6, 0.6);
  // el columpio: un tablón colgado de dos cadenas al travesaño de arriba
  tubo(o, P(99, 12.3, 30.6), P(261, 12.3, 30.6), 0.55, 0.55, 'viga', 8);
  o.caja(-7.8, 12.1, cz + 1.9, 6, 0.7, 2.6, 'viga');
  for (const x of [-10.4, -5.2]) { o.adorno('cadena', x, 12.8, cz + 1.9, 0, 17.4, 0); tubo(o, [x, 12.45, cz + 0.4], [x, 12.45, cz + 3.4], 0.28, 0.28, 'pieza', 6); }

  // ── el nido, sobre la percha del norte ──
  {
    const n: P2 = [0, cz + 9];
    bloque(o, Array.from({ length: 12 }, (_, k) => plano(polar(n)(30 * k, 3.4))), 14.8, 15.4, 'viga');
    for (let k = 0; k < 26; k++) {
      const u = k * 41, v = u + 62 + (k % 4) * 9, h = 14.5 + (k % 5) * 0.28, r = 3.5 + (k % 3) * 0.28;
      if (Math.abs(((u % 360) + 360) % 360 - 180) < 50 || Math.abs((v % 360) - 180) < 50 || Math.abs((u % 360) - 95) < 30) continue; // abierto hacia la pasarela y el columpio
      tubo(o, polar(n)(u, r, h), polar(n)(v, r + 0.25, h + 0.55 - (k % 2) * 0.5), 0.2, 0.1, k % 3 ? 'viga' : 'pieza', 4);
    }
    for (const [x, z, r, t] of [[1.7, -1.1, 0.75, 0.2], [0.5, -2.1, 0.68, -0.25], [1.9, 0.5, 0.6, 0.1]]) { const cx = n[0] + x, z0 = n[1] + z; tubo(o, [cx, 15.4, z0], [cx + t * 0.3, 15.4 + r * 0.6, z0], r * 0.55, r, 'pieza', 8); tubo(o, [cx + t * 0.3, 15.4 + r * 0.6, z0], [cx + t, 15.4 + r * 1.9, z0], r, r * 0.3, 'pieza', 8); }
  }
  // la pasarela del nido a la salida, el balcón de la puerta y sus ménsulas
  o.girada(0, 15.75, cz + 17.4, 3.4, 0.5, 11.4, 0, 0, 'viga');
  o.rampa(0, 15.4, cz + 10.8, 0, 16, cz + 12, 3.4, 0.4, 'viga');
  bloque(o, [[-3.6, cz + 22.6], [3.6, cz + 22.6], [5.2, 2 * cz - 0.8], [-5.2, 2 * cz - 0.8]], 15.2, 16, 'pieza');
  for (const x of [-3, 3]) o.casco([-0.45, 0.45].flatMap((d): P3[] => [[x + d, 10.4, 2 * cz - 1], [x + d, 15.2, 2 * cz - 1], [x + d, 15.2, cz + 23]]), 'pieza');

  // ── el comedero: una batea honda colgada de los barrotes del este, con su grano ──
  {
    const x0 = 11.4, x1 = 16.2, z0 = cz - 4.4, z1 = cz + 4.4, y = 4;
    o.caja((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, 0.3, z1 - z0, 'viga');
    for (const [x, s] of [[x0, -1], [x1, 1]]) o.casco([z0 - 0.3, z1 + 0.3].flatMap((z): P3[] => [[x, y, z], [x + s * 0.3, y, z], [x + s * 0.9, y + 1.4, z], [x + s * 0.55, y + 1.4, z]]), 'pieza');
    for (const z of [z0 - 0.15, z1 + 0.15]) o.casco([z - 0.15, z + 0.15].flatMap((w): P3[] => [[x0, y, w], [x1, y, w], [x0 - 0.75, y + 1.4, w], [x1 + 0.75, y + 1.4, w]]), 'pieza');
    for (let k = 0; k < 24; k++) { const x = x0 + 0.6 + ((k * 0.618) % 1) * (x1 - x0 - 1.2), z = z0 + 0.6 + ((k * 0.381) % 1) * (z1 - z0 - 1.2), a = k * 2.4; tubo(o, [x, y + 0.45, z], [x + Math.sin(a) * 0.55, y + 0.55, z + Math.cos(a) * 0.55], 0.24, 0.04, 'pieza', 5); tubo(o, [x, y + 0.45, z], [x - Math.sin(a) * 0.25, y + 0.4, z - Math.cos(a) * 0.25], 0.24, 0.1, 'pieza', 5); }
  }
  // ── el bebedero: un plato con agua en la bandeja, al oeste y al norte ──
  { const [x, , z] = P(128, 10.6); aro(o, [x, z], [3.95, 2.3, 2.8], [4.8, 2.6, 3.2], 12, 'pieza'); o.agua(x, 4, z, 3.6, 3.6, 4.35, 4.55); }

  // ── afuera de la jaula: las plumas, la llave colgada, las galerías del pajarero ──
  { const a = P(62, 21.6, 0), b = P(292, 21.4, 0); pluma(o, a[0], 1, a[2], 2.5, 8); pluma(o, b[0], 1, b[2], -0.5, 7); const c = P(238, 9, 0); pluma(o, c[0], 4, c[2], 0.9, 5); }
  {
    const u = 315, A = u * G, x0 = -Math.sin(A) * 25.6, z0 = cz - Math.cos(A) * 25.6, lx = Math.cos(A), lz = -Math.sin(A), Q = (t: number, y: number): P3 => [x0 + lx * t, y, z0 + lz * t];
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, b = ((k + 1) / 10) * Math.PI * 2; tubo(o, Q(Math.cos(a) * 1.6, 11 + Math.sin(a) * 1.6), Q(Math.cos(b) * 1.6, 11 + Math.sin(b) * 1.6), 0.34, 0.34, 'viga', 6); }
    tubo(o, Q(0, 9.5), Q(0, 3.6), 0.38, 0.38, 'viga', 8); for (const [y, l] of [[3.8, 1.7], [5.2, 1.2]]) tubo(o, Q(0, y), Q(l, y), 0.34, 0.34, 'viga', 4); tubo(o, Q(0, 8.6), Q(0, 9.1), 0.65, 0.65, 'pieza', 8);
    const nx = Math.sin(A), nz = Math.cos(A); tubo(o, [x0 - nx * 0.7, 12.6, z0 - nz * 0.7], [x0 + nx * 0.4, 12.6, z0 + nz * 0.4], 0.25, 0.25, 'pieza', 6);
  }
  for (const [u0, u1] of [[56, 124], [236, 304]]) {
    const n = 4; for (let k = 0; k < n; k++) dovela(o, C, u0 + ((u1 - u0) * k) / n, u0 + ((u1 - u0) * (k + 1)) / n, [9.3, 22.2, 26.4], [10, 22.2, 26.4], 'pieza');
    for (let k = 0; k <= n; k++) { const u = u0 + 3 + ((u1 - u0 - 6) * k) / n; o.casco([u - 0.7, u + 0.7].flatMap((v): P3[] => [P(v, 26.2, 5.6), P(v, 26.2, 9.4), P(v, 22.8, 9.4)]), 'pieza'); }
    for (let k = 0; k <= 6; k++) { const u = u0 + 2 + ((u1 - u0 - 4) * k) / 6, [x, , z] = P(u, 22.5); o.prisma(x, 10, z, 0.3, 0.3, 0.3, 0.3, 1, 'viga'); }
    for (let k = 0; k < 6; k++) tubo(o, P(u0 + 2 + ((u1 - u0 - 4) * k) / 6, 22.5, 11.1), P(u0 + 2 + ((u1 - u0 - 4) * (k + 1)) / 6, 22.5, 11.1), 0.16, 0.16, 'viga', 4);
  }

  // ── cómo se mueve uno ──
  for (const u of [132, 228]) { const [x, , z] = P(u, 21.6); o.viento(x, 1, z, 4, 13, 4, 15); }
  o.riel('cadena', [P(100, 24.5, 11.4), P(135, 21, 16), P(175, 21, 19), P(215, 20.6, 20), P(262, 19.6, 16), P(285, 20, 12.4)]);
  o.tambor(8, 2.4, cz + 20, 2.3, 19); bloque(o, Array.from({ length: 8 }, (_, k) => plano(polar([8, cz + 20])(45 * k, 1.6))), 1, 1.2, 'viga');
  o.ancla([0, 24, cz - 8], [8, 28, cz + 4], [-6, 20, cz + 14]);
  o.puesto('suelo', P(20, 22, 1), P(300, 20, 1), P(340, 9, 4), P(150, 8, 4), P(270, 24.5, 10), P(90, 15, 10), [0, 16, cz + 24.6])
    .puesto('percha', [-7.8, 12.8, cz + 1.9], P(90, 24.5, 10), [0, 15.4, cz + 8])
    .puesto('aire', [6, 12, cz - 6], [-6, 20, cz + 6], [9, 27, cz - 4]);
  o.disco('tiempo', [-7.8, 14.2, cz + 1.9], P(270, 24.6, 11.4)).disco('vida', [0, 27, cz]);
  return o.cierra().ruta([0, 1, 2], [0, 1, 4.2], [0, 4, cz - 15.6], P(22, 12.6, 4), P(34, 11.6, 4), P(80, 12.6, 10), P(90, 14.6, 10), [-9.6, 12.8, cz + 1.9], [-5.6, 12.8, cz + 2.6], [-1.6, 15.4, cz + 7.4], [0, 16, cz + 15], [0, 16, 2 * cz - 2]);
}

export const SALAS: Ficha[] = [{ id: 'claustro', regiones: ['viento', 'filo'], hacer: claustro }, { id: 'invernadero', regiones: ['viento', 'temple'], hacer: invernadero }, { id: 'acantilado', regiones: ['viento'], hacer: acantilado }, { id: 'carillon', regiones: ['viento', 'filo'], hacer: carillon }, { id: 'pajarera', regiones: ['viento'], hacer: pajarera }];
export const NOMBRES: Record<string, string> = { claustro: 'INNER PEACE', invernadero: 'GREEN ROOM', acantilado: 'CLIFFHANGER', carillon: 'RING LEADER', pajarera: 'CAGE FIGHT' };
