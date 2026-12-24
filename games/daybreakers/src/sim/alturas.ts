// Las salas que se suben: se entra por el fondo y se sale por el techo. El centro es un pozo abierto; quien cae, cae de verdad, pero nunca pierde más que el camino.
import { cornisa, red, tiro, via } from './fuera.ts';
import { Obra } from './obra.ts';
import { v3 } from './vec.ts';

type P3 = [number, number, number];
/** Remata una torre: el techo con su boca y, encima, la azotea a cielo abierto. Se llega desde abajo y se sigue por el borde del `lado`. */
function coronar(o: Obra, w: number, l: number, y: number, boca: { x: number; z: number; s: number }, lado: 'n' | 'e' | 'o', c: number, alto = 15): Obra {
  const m = w / 2, h = boca.s / 2, a = boca.x - h, b = boca.x + h, p = boca.z - h, q = boca.z + h, I = m - 1;
  o.d.boca = { p: v3(boca.x, y, boca.z), s: boca.s }; o.volumen(-m, y, 0, m, y + alto, l).losa(0, y, (1 + p) / 2, 2 * I, p - 1).losa(0, y, (q + l - 1) / 2, 2 * I, l - 1 - q).losa((a - I) / 2, y, boca.z, a + I, boca.s).losa((b + I) / 2, y, boca.z, I - b, boca.s);
  for (const [x, z, sx, sz] of [[a - 0.35, boca.z, 0.7, boca.s + 1.4], [b + 0.35, boca.z, 0.7, boca.s + 1.4], [boca.x, p - 0.35, boca.s, 0.7], [boca.x, q + 0.35, boca.s, 0.7]]) o.caja(x, y, z, sx, 0.35, sz, 'pieza'); // el brocal
  const borde = (L: 'n' | 's' | 'e' | 'o'): void => { // almenas por fuera, y aire que no deja caer
    const largo = L === 'n' || L === 's' ? w : l, n = Math.round(largo / 4), pon = (u: number, su: number, y0: number, sy: number, g: number, mat: 'pieza' | 'invisible'): void => { if (L === 'n' || L === 's') o.caja(u, y0, L === 's' ? g / 2 : l - g / 2, su, sy, g, mat); else o.caja((L === 'e' ? 1 : -1) * (m - g / 2), y0, u, g, sy, su, mat); }, u0 = L === 'n' || L === 's' ? -m : 0;
    const libre = (u: number, s: number): boolean => L !== lado || Math.abs(u - c) > 3 + s / 2 + 0.05;
    if (L !== lado) { pon(u0 + largo / 2, largo, y, 1.1, 0.9, 'pieza'); pon(u0 + largo / 2, largo, y + 1.1, alto - 1.1, 0.5, 'invisible'); } else { const i = c - 3 - u0, d = u0 + largo - c - 3; pon(u0 + i / 2, i, y, 1.1, 0.9, 'pieza'); pon(c + 3 + d / 2, d, y, 1.1, 0.9, 'pieza'); pon(u0 + i / 2, i, y + 1.1, alto - 1.1, 0.5, 'invisible'); pon(c + 3 + d / 2, d, y + 1.1, alto - 1.1, 0.5, 'invisible'); pon(c, 6, y + 5.5, alto - 5.5, 0.5, 'invisible'); }
    for (let i = 0; i < n; i++) { const u = u0 + ((i + 0.5) * largo) / n; if (libre(u, 2)) pon(u, 2, y + 1.1, 1, 0.9, 'pieza'); }
  };
  for (const L of ['n', 's', 'e', 'o'] as const) borde(L); o.caja(0, y + alto - 0.3, l / 2, w, 0.3, l, 'invisible');
  for (const [i, k] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) o.prisma(i * (m - 2), y, k ? l - 2 : 2, 3.4, 3.4, 3, 3, 4.6, 'pieza').prisma(i * (m - 2), y + 4.6, k ? l - 2 : 2, 4, 4, 0.2, 0.2, 5.4, 'pieza');
  return lado === 'n' ? o.salida(c, y, l) : o.salida(lado === 'e' ? m : -m, y, c, lado === 'e' ? 1 : 3);
}

const G = Math.PI / 180, CARAS = 16, RADIO = 22;
/** Una torre redonda. Se empieza en el fondo del pozo y se sube en espiral pegado al muro: vuelta y media, un cruce colgado sobre el vacío y el tiro de la chimenea, que saca por el techo.
 *  Los ángulos se cuentan desde la puerta, en grados y hacia el oeste: 0 sur, 90 oeste, 180 norte, 270 este. */
export function torreon(lado = false): Obra {
  const o = new Obra('torreon', 'pozo'), H = 46, C = 22, R0 = 13, R1 = 21.5; o.d.redondo = true; o.volumen(-RADIO, 0, 0, RADIO, H, 44); o.d.entradas[0].p = v3(0, 1, 0);
  const P = (u: number, y: number, r = 17): P3 => [-Math.sin(u * G) * r, y, C - Math.cos(u * G) * r];
  /** Tramo de anillo entre dos ángulos; con dos alturas, es rampa. */
  const arco = (u0: number, u1: number, y0: number, y1 = y0, r0 = R0, r1 = R1, g = 1.1, mat: 'piso' | 'pieza' = 'piso'): void => {
    const n = Math.max(1, Math.ceil((u1 - u0) / 12)); for (let k = 0; k < n; k++) { const v: P3[] = []; for (const f of [k / n, (k + 1) / n]) { const u = u0 + (u1 - u0) * f, y = y0 + (y1 - y0) * f; for (const r of [r0, r1]) v.push(P(u, y, r), P(u, y - g, r)); } o.casco(v, mat); }
  };
  /** Disco macizo de `n` lados. */
  const disco = (x: number, y: number, z: number, r: number, g: number, n: number, mat: 'piso' | 'pieza' = 'piso'): void => { const v: P3[] = []; for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * Math.PI * 2; v.push([x + Math.sin(a) * r, y, z + Math.cos(a) * r], [x + Math.sin(a) * r, y - g, z + Math.cos(a) * r]); } o.casco(v, mat); };
  // el muro: dieciséis paños, con la puerta y las ventanas abiertas en los suyos
  const ancho = 2 * RADIO * Math.tan(Math.PI / CARAS), ojo: Record<number, [number, number][]> = { 0: [[1, 6.5], [29, 37]], 3: [[33, 41]], 5: [[7.2, 15]], 8: [[16, 25]], 11: [[24, 33]], 13: [[6, 13]], 14: [[35.4, 42]] };
  const pano = (k: number, y0: number, y1: number, w: number, corre: number, g = 1, r = RADIO - g / 2, mat: 'muro' | 'pieza' | 'invisible' = 'muro'): void => { const u = (k * 360) / CARAS, [x, , z] = P(u, 0, r), a = (180 - u) * G + Math.PI, q = Math.cos(u * G), p = Math.sin(u * G); o.girada(x - q * corre, (y0 + y1) / 2, z + p * corre, w, y1 - y0, g, -a + Math.PI, 0, mat); };
  for (let k = 0; k < CARAS; k++) { const l = ojo[k]; if (!l) { pano(k, 0, H, ancho, 0); continue; } const m = (ancho - 6) / 2; for (const s of [-1, 1]) pano(k, 0, H, m, s * (3 + m / 2)); let y = 0; for (const [a, b] of [...l, [H, H]] as [number, number][]) { if (a > y) pano(k, y, a, 6, 0); y = b; } }
  disco(0, 1, C, R1, 1, CARAS);
  // primera vuelta: rampa, tablones, rampa con péndulo y repisas con prensa
  arco(48, 130, 1, 8); arco(130, 163, 8); arco(171, 186, 9); { const [x, y, z] = P(196.5, 10); o.fragil(x, y, z, 5, 5.4); } arco(207, 220, 11); arco(228, 246, 12); arco(246, 326, 12, 19); o.cuchilla(15.6, 23.6, C, 'z', 8.2, 1.5, 0, 0.7);
  arco(326, 341, 19); arco(347, 356, 20); { const [x, y, z] = P(366, 21); o.losa(x, y, z, 5.6, 6.4).prensa(x, y, z, 4.8, 5.6, 4.2, 3.2); } arco(376, 388, 22); arco(396, 412, 23);
  // media vuelta más y el cruce por el medio
  arco(412, 494, 23, 30); arco(494, 520, 30); { const a = P(512, 30, 13.4), b = P(512, 33, 4.4); o.rampa(...a, ...b, 3.8, 0.6); } disco(0, 33, C, 5.2, 1.2, 10); { const [x, y, z] = P(330, 34, 9.2); o.fragil(x, y, z, 3.8, 3.8); }
  // por fuera: de la ventana del primer piso a la del último, colgando del muro y sin red
  { const af: P3[] = []; for (let k = 0; k <= 13; k++) { if (k === 7) continue; const u = 112.5 + k * 15.6, y = 7.2 + k * 2.17, n = P(u, 0, 1), [x, , z] = P(u, 0, RADIO); af.push(cornisa(o, x, y, z, [n[0], n[2] - C], 3.8, 3.6)); } const s = (225 - 180) * G, [x, , z] = P(225, 0, RADIO + 0.25); o.girada(x, 23.6, z, 8, 5, 0.5, s, 0, 'correr').ancla(P(222, 31, 27)); for (const [k, u] of [[4, 168], [8, 232], [11, 290]]) { const n = P(u, 0, 1), [a, , b] = P(u, 0, RADIO), q = red(o, a, 7.2 + k * 2.17 - 6, b, [n[0], n[2] - C]); if (k === 8) o.disco('carta', [q[0], q[1] + 7, q[2]]); } via(o, 'cadena', [P(240, 28.4, 25.5), P(256, 31, 27.6), P(275, 33.6, 28), P(296, 36.4, 27.4), P(311, 37.4, 25.4)]); o.disco('vida', P(300, 34.6, 24)); o.d.desvios.push({ de: 2, a: 18, ps: [P(105, 5.9, 19), ...af, P(320, 35)].map((p) => v3(...p)) }); }
  // tres saltos altos y el andén bajo la boca
  arco(312, 340, 35); arco(348, 362, 38); arco(370, 394, 41); { const a = P(382, 41, 13.4), b = P(382, 41.2, 6.6); o.rampa(...a, ...b, 3.2, 0.6); } o.losa(0, 41.2, C, 5, 14, 1).viento(0, 41.4, 25.6, 4.6, 48, 5.4, 13.5);
  for (const x of [-2.2, 2.2]) for (const z of [16, 28]) o.adorno('cadena', x, 41.2, z, 0, 4, 0); for (const x of [-3.4, 3.4]) for (const z of [19, 25]) o.adorno('cadena', x, 33, z, 0, 12.2, 0);
  // atajos: la corriente que devuelve al primer piso, la cadena que cruza el pozo y presas para el gancho
  o.viento(7.4, 1.2, 28.8, 5, 14, 5, 15).riel('cadena', [P(238, 13, 12.2), [7, 14.4, 27.4], [0, 16.4, 30.4], [-7.4, 18.6, 26], [-8.6, 21, 18.4], P(401, 24, 12.4)], 6, 12).ancla([5, 28, 17], [-6, 20, 22], [7.6, 39.4, 26]);
  o.prisma(-8, 1, 25, 4.4, 4, 3, 2.4, 2).prisma(-4, 1, 29.6, 3.4, 3, 2, 2, 1.4).prisma(8.6, 1, 15, 4, 4.6, 2.6, 3, 1.8).girada(-2, 1.7, 14, 9, 0.7, 1, 0.4, 0, 'viga'); // lo que se fue cayendo
  o.puesto('suelo', [-5, 1, 21], [4, 1, 12], P(146, 8), P(237, 12), P(333, 19), P(404, 23), P(500, 30), P(320, 35), [-12, H, 30], [12, H, 30]).puesto('percha', P(214, 11), P(382, 22), [0, 33, 20], P(374, 41)).puesto('aire', [0, 15, 20], [-5, 26, 19], [6, 37, 28], [0, 53, 34]);
  o.disco('tiempo', [7.4, 12, 28.8], [0, 34.2, C], P(329, 20.2, 16)).disco('vida', P(498, 31.2));
  // el techo con su boca redonda, y la azotea: almenas, aire que no deja caer y la salida
  o.d.boca = { p: v3(0, H, C), s: 14 }; o.volumen(-RADIO, H, 0, RADIO, H + 15, 44); arco(0, 360, H, H, 7.4, R1, 1); arco(0, 360, H + 0.4, H + 0.4, 7, 7.7, 0.4, 'pieza'); const sale = lado ? 4 : 8;
  for (let k = 0; k < CARAS; k++) { const partes: [number, number][] = k === sale ? [[(ancho - 6) / 2, -(3 + (ancho - 6) / 4)], [(ancho - 6) / 2, 3 + (ancho - 6) / 4]] : [[ancho, 0]]; for (const [w, c] of partes) { pano(k, H, H + 1.1, w, c, 0.9, RADIO - 0.45, 'pieza'); pano(k, H + 1.1, H + 15, w, c, 0.5, RADIO - 0.25, 'invisible'); } if (k === sale) pano(k, H + 5.5, H + 15, 6, 0, 0.5, RADIO - 0.25, 'invisible'); else for (const c of [-2.2, 2.2]) pano(k, H + 1.1, H + 2.1, 2, c, 0.9, RADIO - 0.45, 'pieza'); }
  o.caja(0, H + 14.7, C, 44, 0.3, 44, 'invisible'); if (lado) o.salida(-RADIO, H, C, 3); else o.salida(0, H, 44);
  const L: P3[] = [[0, 1, 2], P(24, 1), P(48, 1), P(133, 8), P(178, 9), P(196.5, 10), P(213.5, 11), P(234, 12), P(330, 19), P(351.5, 20), P(366, 21), P(382, 22), P(403, 23), P(498, 30), P(512, 30, 14.4), [0, 33, C], P(330, 34, 9.2), P(328, 35), P(355, 38), P(380, 41), P(382, 41, 13), [0, 41.2, 18], [0, 41.2, 25.4], [0, H, 31.6]];
  return o.ruta(...L, ...(lado ? [[-9, H, 30], [-14, H, 24], [-20.6, H, C]] : [[0, H, 42.6]]) as P3[]);
}

/** Un callejón parado de punta: dos paredes largas enfrentadas y seis cruces, uno encima del otro. Por las repisas se llega; por el azul se vuela. */
export function callejon(): Obra {
  const o = new Obra('callejon', 'pozo'), n = 6, alza = 6.6, A = 4, B = 26;
  o.cascaron(20, 0, 46, 30, [{ lado: 's', c: 0, y: 1 }, { lado: 'n', c: 0, y: 9.6, w: 9, h: 8 }, { lado: 's', c: 0, y: 16.4, w: 9, h: 8 }, { lado: 'n', c: 0, y: 23, w: 9, h: 8 }, { lado: 's', c: 0, y: 29.6, w: 9, h: 8 }], 'hueco'); o.d.entradas[0].p = v3(0, 1, 0);
  const ruta: P3[] = [[0, 1, 2]];
  for (let i = 0; i < n; i++) {
    const y = 1 + i * alza, va = i % 2 ? -1 : 1, de = va > 0 ? A : B, s = i % 4 < 2 ? 1 : -1; // de qué lado queda el azul
    o.correr(s * 8.75, y + 1.6, 15, 17, 5.4);
    for (const [k, d] of [[1, 6.2], [2, 11], [3, 15.8]] as const) { const z = de + va * d, x = -s * (k === 2 ? 1.6 : 4.4), Y = y + k * 1.65; if (k === 2 && i % 3 === 1) o.fragil(x, Y, z, 4.2, 3); else o.losa(x, Y, z, 4.4, 3.2, 0.7); ruta.push([x, Y, z]); }
    o.losa(0, y + alza, va > 0 ? 26.6 : 3.4, 18, 4.8, 1); ruta.push([-s * 3, y + alza, va > 0 ? 25.6 : 4.4], [s * 3, y + alza, va > 0 ? 25.8 : 4.2]);
  }
  for (const [y, f] of [[14.2, 0], [27.4, 0.5]]) o.cuchilla(0, y + 12.6, 15, 'x', 8, 1.5, f, 0.7);
  o.losa(0, 40.6, 9.4, 3.4, 7.4, 0.8).losa(0, 40.4, 15, 5, 5, 1).viento(0, 40.6, 15, 5, 48.2, 5, 13.5); for (const x of [-2, 2]) for (const z of [13, 17]) o.adorno('cadena', x, 40.4, z, 0, 5, 0);
  cornisa(o, 0, 9.6, 30, [0, 1], 9, 1.6); cornisa(o, 0, 23, 30, [0, 1], 9, 1.6); tiro(o, 0, 34, 8.6, 24.6, 5); o.disco('carta', [0, 18, 34]); // por la ventana del norte, un tiro que ahorra dos cruces
  o.viento(5.6, 1.4, 15, 4, 12.4, 4.4, 14).ancla([0, 19, 15], [0, 33, 15]);
  o.puesto('suelo', [0, 7.6, 27], [0, 14.2, 3], [0, 27.4, 3], [0, 34, 27], [-6, 46, 24], [6, 46, 6]).puesto('percha', [0, 20.8, 27], [0, 40.6, 3]).puesto('aire', [5.6, 9.4, 11], [-5.6, 24, 15], [5.6, 38, 19], [0, 52, 22]);
  o.disco('tiempo', [5.6, 11, 15], [6.6, 24.6, 15], [0, 43, 15]).disco('vida', [-7, 28.6, 3]);
  coronar(o, 20, 30, 46, { x: 0, z: 15, s: 9 }, 'e', 24); return o.ruta(...ruta, [0, 40.6, 9], [0, 40.4, 15], [0, 46, 23], [8.6, 46, 24]);
}
