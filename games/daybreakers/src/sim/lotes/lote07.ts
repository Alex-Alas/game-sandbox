// Tanda 7: la sala de armas, el cadalso, el ajedrez gigante, el observatorio y la galería de los espejos.
import type { Ficha } from '../tramos.ts';
import { Obra } from '../obra.ts';
import type { Mat } from '../colision.ts';
import { cruz, mas, por, resta, unidad, v3, type V3 } from '../vec.ts';
import { cuna, losa, recinto } from '../formas.ts';

type P2 = [number, number];
type P3 = [number, number, number];
const G = Math.PI / 180;

// ── Lápices propios ──
const de = (p: P3): V3 => v3(...p);
const a3 = (p: V3): P3 => [p.x, p.y, p.z];
/** Dos perpendiculares a un eje; la primera mira lo más arriba que se pueda. */
function base(d: V3): [V3, V3] {
  const arriba = Math.abs(d.y) > 0.95 ? v3(1) : v3(0, 1, 0), s = unidad(cruz(arriba, d));
  return [unidad(cruz(d, s)), s];
}
/** Torno: perfil de [distancia, radio] sobre un eje cualquiera. Con eje acostado queda una cara plana arriba. */
function torno(o: Obra, desde: P3, dir: P3, perfil: P2[], n = 8, mat: Mat = 'pieza'): void {
  const d = unidad(de(dir)), [u, s] = base(d), o0 = de(desde);
  for (let i = 0; i + 1 < perfil.length; i++) {
    const ps: P3[] = [];
    for (const [h, r] of [perfil[i], perfil[i + 1]]) for (let k = 0; k < n; k++) {
      const a = ((k + 0.5) / n) * Math.PI * 2;
      ps.push(a3(mas(mas(mas(o0, d, h), u, Math.cos(a) * r), s, Math.sin(a) * r)));
    }
    o.casco(ps, mat);
  }
}
/** Viga entre dos puntos: `an` es el ancho de costado y `al` el espesor; se puede afinar hacia el final. */
function palo(o: Obra, a: P3, b: P3, an: number, al: number, mat: Mat = 'viga', an2 = an, al2 = al): void {
  const d = unidad(resta(de(b), de(a))), [u, s] = base(d), ps: P3[] = [];
  for (const [p, w, h] of [[de(a), an, al], [de(b), an2, al2]] as const) for (const i of [-1, 1]) for (const j of [-1, 1]) ps.push(a3(mas(mas(p, s, (i * w) / 2), u, (j * h) / 2)));
  o.casco(ps, mat);
}
/** Aro de dovelas en el plano de los ejes `u` y `v`: ancho hacia el centro y grueso de costado. */
function aro(o: Obra, c: P3, u: P3, v: P3, r: number, ancho: number, grueso: number, n: number, mat: Mat = 'pieza', de0 = 0, hasta = 360): void {
  const C = de(c), U = unidad(de(u)), Vv = unidad(de(v)), W = unidad(cruz(U, Vv));
  for (let k = 0; k < n; k++) {
    const ps: P3[] = [];
    for (const f of [k, k + 1]) {
      const a = (de0 + ((hasta - de0) * f) / n) * G;
      for (const q of [r - ancho / 2, r + ancho / 2]) for (const w of [-grueso / 2, grueso / 2]) ps.push(a3(mas(mas(mas(C, U, Math.cos(a) * q), Vv, Math.sin(a) * q), W, w)));
    }
    o.casco(ps, mat);
  }
}
/** El borde de una planta en tiras a lo largo de Z: x de un lado a la altura z. */
function enZ(linea: P2[], z: number): number {
  for (let i = 0; i + 1 < linea.length; i++) {
    const [x0, z0] = linea[i], [x1, z1] = linea[i + 1];
    if (z1 > z0 && z >= z0 && z <= z1) return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0);
  }
  return linea[linea.length - 1][0];
}
/** Piso (o alero) de un corredor quebrado: `f` recorta desde cada muro hacia adentro (1: entero). */
function tiras(o: Obra, izq: P2[], der: P2[], y: number, g: number, f = 1): void {
  const zs = [...new Set([...izq, ...der].map((p) => p[1]))].sort((a, b) => a - b);
  for (let i = 0; i + 1 < zs.length; i++) {
    const a = zs[i] + 0.001, b = zs[i + 1] - 0.001, la = enZ(izq, a), ra = enZ(der, a), lb = enZ(izq, b), rb = enZ(der, b);
    if (f >= 1) cuna(o, [[la, y, zs[i]], [ra, y, zs[i]], [lb, y, zs[i + 1]], [rb, y, zs[i + 1]]], g);
    else for (const [p, q, r, s] of [[la, ra, lb, rb], [ra, la, rb, lb]]) cuna(o, [[p, y, zs[i]], [p + (q - p) * f, y, zs[i]], [r, y, zs[i + 1]], [r + (s - r) * f, y, zs[i + 1]]], g);
  }
}

// ── La sala de armas ──
/** Un sable de esgrima colosal, del pomo a la punta: empuñadura, cazoleta, guardamanos y hoja curva. */
function sable(o: Obra, pomo: P3, punta: P3): void {
  const P = de(pomo), d = unidad(resta(de(punta), P)), L = Math.hypot(punta[0] - pomo[0], punta[1] - pomo[1], punta[2] - pomo[2]);
  // `l` es el filo: queda del lado de abajo del sable, en su mismo plano
  let l = unidad(cruz(d, v3(0, 0, 1))); if (l.y > 0) l = por(l, -1);
  const en = (h: number, c = 0): P3 => a3(mas(mas(P, d, h), l, c));
  torno(o, pomo, a3(d), [[0, 0.35], [0.45, 0.85], [1, 0.8], [1.3, 0.45]], 8, 'viga');
  torno(o, en(1.3), a3(d), [[0, 0.46], [2.9, 0.54]], 8, 'muro');
  for (const h of [1.75, 2.5, 3.25, 4]) torno(o, en(h), a3(d), [[0, 0.6], [0.22, 0.6]], 8, 'viga');
  torno(o, en(4.35), a3(d), [[0, 2.4], [0.2, 2.45]], 14, 'viga');
  torno(o, en(4.55), a3(d), [[0, 2.3], [0.4, 2], [0.8, 1.35], [1, 0.55]], 14, 'pieza');
  const arco: P2[] = [[4.3, 2.1], [3.3, 2.5], [2.1, 2.45], [1, 1.8], [0.55, 0.7]];
  for (let i = 0; i + 1 < arco.length; i++) palo(o, en(...arco[i]), en(...arco[i + 1]), 0.7, 0.32, 'viga');
  const n = 7, curva = (t: number): number => -1.5 * t * t, h0 = 5.4;
  for (let i = 0; i < n; i++) {
    const t = i / n, s = (i + 1) / n, ha = h0 + (L - h0) * t, hb = h0 + (L - h0) * s, w = (q: number): number => (q > 0.99 ? 0.12 : 1.5 - q * 0.8);
    // en el plano del sable el ancho va por `l`, y el espesor es el otro eje
    const ps: P3[] = [];
    for (const [h, q] of [[ha, t], [hb, s]]) for (const c of [-w(q) / 2, w(q) / 2]) for (const z of [-0.17, 0.17]) { const p = en(h, curva(q) + c); ps.push([p[0], p[1], p[2] + z]); }
    o.casco(ps, 'pieza');
    // la canaleta de la hoja, por las dos caras
    if (i < n - 1) for (const z of [-0.2, 0.2]) { const p = en(ha, curva(t)), q = en(hb, curva(s)); palo(o, [p[0], p[1], p[2] + z], [q[0], q[1], q[2] + z], 0.08, 0.2, 'viga'); }
  }
}

function esgrima(): Obra {
  const o = new Obra('esgrima', 'sala'), ps: P2[] = [[-9, 0], [9, 0], [24, 30], [9, 60], [-9, 60], [-24, 30]], C: P2 = [0, 30], H = 30;
  recinto(o, ps, 0, H, [[0, 1, 6.5], [3, 13, 18.5, 7], [1, 13, 22, 8], [2, 13, 22, 8], [4, 13, 22, 8], [5, 13, 22, 8]]);
  o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 13, 60);
  losa(o, ps, C, 1, 1); losa(o, ps, C, H, 1, 0.55);
  // las vigas de donde cuelgan los sables
  for (const z of [28.6, 31.4]) o.caja(0, 28.2, z, 45.4, 0.8, 1, 'viga');
  sable(o, [-13, 13.6, 28.6], [10.5, 24.6, 28.6]);
  sable(o, [13, 13.6, 31.4], [-10.5, 24.6, 31.4]);
  // cada cadena baja hasta el lomo de su sable
  for (const [x, y, z] of [[-8.6, 16.2, 28.6], [4, 21.5, 28.6], [8.6, 16.2, 31.4], [-4, 21.5, 31.4]] as P3[]) o.adorno('cadena', x, y, z, 0, 28.2 - y, 0);

  // tres pistas a tres alturas, cada una sobre sus caballetes
  const columna = (x: number, z: number, y: number): void => { o.prisma(x, 1, z, 1.9, 1.9, 1.5, 1.5, 0.6, 'viga').prisma(x, 1.6, z, 1, 1, 1, 1, y - 3, 'pieza').prisma(x, y - 1.4, z, 1, 1, 2.6, 2, 0.8, 'pieza'); };
  const linea = (x: number, y: number, z: number, sx: number, sz: number): void => { o.caja(x, y, z, sx, 0.06, sz, 'viga'); };
  const pista = (x: number, y: number, z0: number, z1: number): void => {
    const z = (z0 + z1) / 2, l = z1 - z0;
    o.losa(x, y, z, 4.4, l, 0.6);
    for (const s of [-1, 1]) o.caja(x + s * 2.35, y - 0.75, z, 0.3, 0.85, l, 'viga'); // los largueros
    for (const d of [-l / 2 + 1.2, -2.2, 0, 2.2, l / 2 - 1.2]) linea(x, y, z + d, 4.2, d === 0 ? 0.35 : 0.2);
    for (const q of [z0 + 1.6, z, z1 - 1.6]) columna(x, q, y);
  };
  pista(-10, 4, 16, 40); pista(10, 7, 22, 40);
  o.rampa(-10, 1, 9, -10, 4, 16, 3.6, 0.5);
  o.rampa(10, 7, 40, 10, 10, 47, 4.4, 0.6);
  // el estrado del juez, en el medio: se sube por él de la pista baja a la del este
  o.prisma(0, 1, 34, 6, 6, 3.4, 3.4, 1.2, 'viga').prisma(0, 2.2, 34, 2.4, 2.4, 2.4, 2.4, 2.1, 'pieza').prisma(0, 4.3, 34, 2.4, 2.4, 5.2, 5.2, 0.7, 'pieza').losa(0, 5.5, 34, 5.2, 5.2, 0.5);
  for (const x of [-2.4, 2.4]) { o.caja(x, 5.5, 36.4, 0.3, 1.5, 0.3, 'viga'); } o.caja(0, 6.6, 36.4, 4.5, 0.3, 0.3, 'viga');
  // la pista del fondo, atravesada, y la galería de salida con su escalera
  o.losa(0, 10, 49.2, 26, 4.4, 0.6); for (const s of [-1, 1]) o.caja(0, 9.25, 49.2 + s * 2.35, 26, 0.85, 0.3, 'viga');
  for (const x of [-10, -3.6, 3.6, 10]) columna(x, 49.2, 10);
  for (const d of [-11.8, -2.2, 0, 2.2, 6.4]) linea(d, 10, 49.2, d === 0 ? 0.35 : 0.2, 4.2);
  o.caja(0, 9.4, 52.1, 5.4, 1.6, 1.4, 'pieza').caja(0, 10.2, 53.5, 5.4, 1.8, 1.4, 'pieza').caja(0, 11.2, 56.6, 18, 1.8, 4.8, 'piso');
  o.caja(0, 9.4, 54.4, 5.4, 1.8, 0.4, 'viga');
  for (const x of [-7.4, 7.4]) columna(x, 56.4, 12.4);
  for (const s of [-1, 1]) { for (const z of [54.5, 56.6, 58.6]) o.caja(s * 8.7, 13, z, 0.3, 1.1, 0.3, 'viga'); o.caja(s * 8.7, 14.1, 56.6, 0.4, 0.25, 4.6, 'viga'); }

  // las gradas, en los dos codos anchos: tres escalones contra cada muro
  const muro = (i: number, f: number, d: number, y: number): P3 => {
    const p = ps[i], q = ps[(i + 1) % ps.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz);
    return [p[0] + dx * f - (dz / L) * d, y, p[1] + dz * f + (dx / L) * d];
  };
  for (const [i, f0, f1] of [[1, 0.56, 0.93], [2, 0.07, 0.44], [4, 0.56, 0.93], [5, 0.07, 0.44]]) {
    for (let k = 0; k < 3; k++) {
      const y = 1 + 1.2 * (k + 1), d0 = 1 + (2 - k) * 1.3, d1 = d0 + 1.3;
      o.casco([f0, f1].flatMap((f): P3[] => [muro(i, f, d0, 1), muro(i, f, d0, y), muro(i, f, d1, 1), muro(i, f, d1, y)]), k % 2 ? 'piso' : 'pieza');
      o.casco([f0, f1].flatMap((f): P3[] => [muro(i, f, d1 - 0.35, y), muro(i, f, d1 - 0.35, y + 0.14), muro(i, f, d1 + 0.1, y), muro(i, f, d1 + 0.1, y + 0.14)]), 'viga');
    }
  }
  // dos estafermos para practicar: poste, brazo giratorio, escudo y saco
  const estafermo = (x: number, z: number, a: number): void => {
    const c = Math.cos(a), s = Math.sin(a), en = (k: number, y: number): P3 => [x + c * k, y, z + s * k];
    torno(o, [x, 1, z], [0, 1, 0], [[0, 1.3], [0.5, 1.1], [0.5, 0.35], [4.4, 0.3], [4.7, 0.5], [5.2, 0.1]], 8, 'viga');
    palo(o, en(-2.3, 5), en(2.3, 5), 0.35, 0.35, 'viga');
    const es = (k: number, y: number, g: number): P3 => [x + c * k - s * g, y, z + s * k + c * g];
    o.casco([-0.24, 0.24].flatMap((g): P3[] => [es(1.2, 6.2, g), es(3.4, 6.2, g), es(1.2, 4.7, g), es(3.4, 4.7, g), es(2.3, 3.2, g)]), 'pieza');
    o.casco([-0.36, 0.36].flatMap((g): P3[] => [es(1.95, 5.6, g), es(2.65, 5.6, g), es(1.95, 4.8, g), es(2.65, 4.8, g)]), 'viga');
    o.adorno('cadena', ...en(-2.2, 3.4), 0, 1.6, 0);
    torno(o, en(-2.2, 1.6), [0, 1, 0], [[0, 0.45], [0.45, 0.95], [1.35, 0.8], [1.85, 0.2]], 8, 'muro');
    torno(o, en(-2.2, 3.05), [0, 1, 0], [[0, 0.5], [0.25, 0.5]], 8, 'viga');
  };
  estafermo(1.5, 17, 0.5); estafermo(-1.5, 45, -0.35);
  // panoplias contra los muros: dos espadas cruzadas detrás de un escudo
  const panoplia = (cx: number, cy: number, cz: number, nx: number, nz: number, k = 1): void => {
    // (nx, nz) sale del muro; (ux, uz) corre a lo largo de él
    const ux = nz, uz = -nx, en = (u: number, y: number, f: number): P3 => [cx + ux * u * k + nx * f, cy + y * k, cz + uz * u * k + nz * f];
    for (const s of [-1, 1]) {
      const f = 0.14 + (s + 1) * 0.09;
      palo(o, en(-s * 1.7, -1.7, f), en(s * 2.1, 2.1, f), 0.36 * k, 0.14, 'pieza', 0.08, 0.1); // la hoja
      palo(o, en(-s * 2.05, -0.95, f), en(-s * 0.95, -2.05, f), 0.24 * k, 0.2, 'viga'); // los gavilanes
      palo(o, en(-s * 1.7, -1.7, f), en(-s * 2.35, -2.35, f), 0.3 * k, 0.24, 'viga'); // el puño
    }
    o.casco([0.36, 0.62].flatMap((f): P3[] => [en(-1.25, 1.3, f), en(1.25, 1.3, f), en(-1.25, 0.1, f), en(1.25, 0.1, f), en(0, -1.6, f)]), 'viga');
    o.casco([0.62, 0.78].flatMap((f): P3[] => [en(-0.85, 0.95, f), en(0.85, 0.95, f), en(-0.85, 0.15, f), en(0.85, 0.15, f), en(0, -1.1, f)]), 'muro');
  };
  for (const s of [-1, 1]) panoplia(s * 6, 5.2, 59, 0, -1, 1.15);
  for (const i of [1, 2, 4, 5]) {
    const p = muro(i, i === 1 || i === 4 ? 0.25 : 0.75, 1, 0), q = muro(i, i === 1 || i === 4 ? 0.25 : 0.75, 2, 0);
    panoplia(p[0], 5.6, p[2], q[0] - p[0], q[2] - p[2], 1.25);
  }
  o.riel('filo', [[5.4, 1.2, 8], [6.4, 3.4, 13], [8.6, 5.8, 18], [10, 7.25, 23]]);
  o.riel('filo', [[-10, 4.25, 38], [-12, 6.8, 41], [-12.8, 9.4, 44], [-12.4, 10.5, 47], [-9.5, 10.25, 48.6]]);
  o.puesto('suelo', [0, 1, 10], [-10, 4, 24], [10, 7, 30], [0, 10, 49.2], [-6, 13, 57], [0, 1, 28], [-10, 4, 36]).puesto('percha', [0, 5.5, 34], [-19.2, 4.6, 24], [19.2, 4.6, 36]).puesto('aire', [-6, 14, 18], [6, 15, 40], [0, 18, 48]);
  o.disco('tiempo', [0, 7.5, 34], [15, 8, 30]).disco('vida', [-15, 8, 30]).ancla([0, 26, 18], [0, 26, 44]);
  return o.cierra().ruta([0, 1, 2], [-7, 1, 6], [-10, 1, 8.6], [-10, 4, 17], [-10, 4, 33.6], [-8.4, 4, 34], [-1.6, 5.5, 34], [1.6, 5.5, 34], [8.6, 7, 34], [10, 7, 39.4], [10, 10, 48], [2, 10, 49.6], [0, 11, 52], [0, 12, 53.6], [0, 13, 55.4], [0, 13, 58.6]);
}


// ── El cadalso ──
/** Escalera de madera que sube hacia +Z, con sus dos zancas debajo. */
function escalera(o: Obra, x: number, y0: number, z0: number, y1: number, z1: number, ancho: number, n: number): void {
  const h = (y1 - y0) / n, l = (z1 - z0) / n;
  for (let i = 0; i < n; i++) o.caja(x, y0 + h * (i + 1) - h - 0.12, z0 + l * (i + 0.5), ancho, h + 0.12, l, i % 2 ? 'piso' : 'pieza');
  for (const s of [-1, 1]) {
    palo(o, [x + s * (ancho / 2 + 0.12), y0 + 0.1, z0 - 0.1], [x + s * (ancho / 2 + 0.12), y1 - 0.15, z1], 0.26, 0.55, 'viga');
    palo(o, [x + s * (ancho / 2 + 0.12), y0, z1 - l], [x + s * (ancho / 2 + 0.12), y1 - h - 0.2, z1 - l], 0.3, 0.3, 'viga');
  }
}

function guillotina(): Obra {
  const o = new Obra('guillotina', 'pasillo');
  const izq: P2[] = [[-7, 0], [-13, 10], [-9, 10], [-16, 30], [-10, 30], [-17, 54], [-11, 54], [-15, 66], [-8, 72]];
  const der: P2[] = [[7, 0], [14, 18], [9, 18], [16, 42], [10, 42], [17, 66], [8, 72]];
  const ps: P2[] = [[-7, 0], ...der, ...izq.slice(1).reverse()], H = 36;
  recinto(o, ps, 0, H, [[0, 1, 6.5], [7, 14, 19.5, 7], [1, 15, 26, 7], [3, 17, 28, 8], [5, 19, 30, 8], [10, 19, 30, 7], [12, 17, 28, 8], [14, 13, 24, 7]]);
  o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 14, 72); o.d.quiebra = true;
  tiras(o, izq, der, 1, 1); tiras(o, izq, der, H, 1, 0.24);
  for (const z of [14, 36, 62]) o.caja((enZ(izq, z) + enZ(der, z)) / 2, H - 1.9, z, enZ(der, z) - enZ(izq, z) - 1.4, 0.9, 1, 'viga');

  /** Tablado sobre postes, con cruces de San Andrés en los costados. */
  const tablado = (x0: number, x1: number, z0: number, z1: number, y: number): void => {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    o.losa(x, y, z, x1 - x0, z1 - z0, 0.5);
    for (const px of [x0 + 0.5, x1 - 0.5]) {
      for (const pz of [z0 + 0.5, z, z1 - 0.5]) o.caja(px, 1, pz, 0.6, y - 1.5, 0.6, 'viga');
      o.caja(px, y - 0.95, z, 0.34, 0.45, z1 - z0 - 1, 'viga');
      for (const [a, b] of [[z0 + 0.6, z - 0.1], [z + 0.1, z1 - 0.6]]) { palo(o, [px, 1.1, a], [px, y - 0.7, b], 0.2, 0.3, 'pieza'); palo(o, [px + 0.05, 1.1, b], [px + 0.05, y - 0.7, a], 0.2, 0.3, 'pieza'); }
    }
  };
  /** La guillotina: dos montantes acanalados, travesaño, roldana y el cepo. La cuchilla es la prensa. */
  const maquina = (y: number, z: number, rec: number, fase: number, h: number): void => {
    for (const s of [-1, 1]) {
      o.caja(s * 3.15, y, z, 0.8, h, 1, 'viga').caja(s * 2.72, y, z - 0.42, 0.08, h - 0.3, 0.16, 'pieza').caja(s * 2.72, y, z + 0.42, 0.08, h - 0.3, 0.16, 'pieza');
      for (const k of [-1, 1]) palo(o, [s * 3.15, y + 3.2, z + k * 0.4], [s * 3.15, y + 0.1, z + k * 2.6], 0.4, 0.4, 'viga');
      for (const q of [0.28, 0.52, 0.76]) o.caja(s * 3.15, y + h * q, z, 0.92, 0.22, 1.12, 'pieza');
    }
    o.caja(0, y + h, z, 8.6, 1.1, 1.3, 'viga');
    o.casco([-0.45, 0.45].flatMap((d): P3[] => [[-4, y + h + 1.1, z + d], [4, y + h + 1.1, z + d], [0, y + h + 2.9, z + d]]), 'pieza');
    torno(o, [0, y + h + 2.6, z], [0, 1, 0], [[0, 0.3], [0.5, 0.55], [1.1, 0.08]], 8, 'viga');
    aro(o, [0, y + h + 0.55, z - 0.85], [1, 0, 0], [0, 1, 0], 0.62, 0.3, 0.3, 8, 'pieza');
    torno(o, [0, y + h + 0.55, z - 1.05], [0, 0, 1], [[0, 0.18], [0.45, 0.18]], 8, 'muro');
    o.adorno('cadena', -3.95, y + 1.2, z, 0, h - 1.2, 0).caja(-3.75, y + 1, z, 0.42, 0.25, 0.3, 'pieza');
    o.prensa(0, y, z, 5, 1.4, rec, 3.6, fase, 2.4);
    // el cepo: tabla con la media luna para el cuello
    o.caja(0, y, z - 1.35, 4.8, 0.5, 0.45, 'pieza');
    for (const s of [-1, 1]) { o.caja(s * 1.55, y + 0.5, z - 1.35, 1.7, 0.55, 0.45, 'pieza'); palo(o, [s * 0.72, y + 0.5, z - 1.35], [s * 0.55, y + 0.82, z - 1.35], 0.45, 0.2, 'pieza'); }
  };
  /** Canasto de mimbre vacío, hueco de verdad. */
  const canasto = (x: number, y: number, z: number, k = 1): void => {
    torno(o, [x, y, z], [0, 1, 0], [[0, 0.8 * k], [0.14, 0.82 * k]], 8, 'viga');
    aro(o, [x, y + 0.6 * k, z], [1, 0, 0], [0, 0, 1], 0.86 * k, 0.18, 0.95 * k, 8, 'muro');
    aro(o, [x, y + 1.13 * k, z], [1, 0, 0], [0, 0, 1], 0.92 * k, 0.24, 0.16, 8, 'viga');
  };
  tablado(-7.4, 7.4, 15, 26, 4); tablado(-7.4, 7.6, 32, 44, 7.5); tablado(-7, 7, 49, 58, 11);
  maquina(4, 20, 4.6, 0, 16.6); maquina(7.5, 38, 6, 0.33, 17.4); maquina(11, 53.5, 7.4, 0.66, 18.2);
  canasto(1, 4, 16.8); canasto(-0.8, 7.5, 34.6, 1.1); canasto(1.2, 11, 50.4);
  escalera(o, -4.8, 1, 9.4, 4, 15, 3.4, 8); escalera(o, 5, 4, 26, 7.5, 32, 3.4, 10); escalera(o, -4.8, 7.5, 44, 11, 49, 3.4, 10); escalera(o, 0, 11, 58, 14, 64, 5, 8);
  // la galería de la salida, sobre ménsulas y dos pilares, con baranda para los que miran
  o.losa(0, 14, 67.5, 17, 7, 0.8);
  for (const x of [-6.6, -3.6, 3.6, 6.6]) o.casco([-0.45, 0.45].flatMap((d): P3[] => [[x + d, 13.2, 71.1], [x + d, 13.2, 66], [x + d, 9.6, 71.1]]), 'pieza');
  for (const x of [-5.4, 5.4]) o.prisma(x, 1, 64.8, 1.7, 1.7, 1.3, 1.3, 11.4, 'pieza').prisma(x, 12.4, 64.8, 1.3, 1.3, 2.4, 2, 0.8, 'pieza');
  for (const s of [-1, 1]) { for (const x of [3, 5.4, 7.8]) o.caja(s * x, 14, 64.2, 0.26, 1.05, 0.26, 'viga'); o.caja(s * 5.4, 15.05, 64.2, 5.2, 0.24, 0.4, 'viga'); }

  // la carreta de los condenados, con las varas apoyadas en el piso
  const carreta = (x: number, z: number): void => {
    o.caja(x, 2.3, z, 2.8, 0.3, 4.4, 'viga');
    for (const s of [-1, 1]) {
      for (const k of [-2, -0.7, 0.7, 2]) o.caja(x + s * 1.3, 2.6, z + k, 0.18, 1.3, 0.18, 'pieza');
      o.caja(x + s * 1.3, 3.9, z, 0.24, 0.2, 4.4, 'viga');
      aro(o, [x + s * 1.75, 2.45, z + 0.3], [0, 0, 1], [0, 1, 0], 1.3, 0.3, 0.3, 8, 'viga');
      for (const a of [0, 60, 120]) palo(o, [x + s * 1.75, 2.45 - Math.sin(a * G) * 1.25, z + 0.3 - Math.cos(a * G) * 1.25], [x + s * 1.75, 2.45 + Math.sin(a * G) * 1.25, z + 0.3 + Math.cos(a * G) * 1.25], 0.14, 0.18, 'pieza');
      palo(o, [x + s * 0.9, 2.45, z - 2.1], [x + s * 0.9, 1.15, z - 4.6], 0.24, 0.24, 'viga');
    }
    palo(o, [x - 1.8, 2.45, z + 0.3], [x + 1.8, 2.45, z + 0.3], 0.3, 0.3, 'pieza');
  };
  carreta(7.6, 13.6);
  // el tajo y el hacha clavada
  const tajo = (x: number, z: number): void => {
    torno(o, [x, 1, z], [0, 1, 0], [[0, 1.25], [0.25, 1.05], [1.3, 0.95]], 9, 'viga');
    palo(o, [x, 2.55, z], [x + 2.1, 3.7, z], 0.24, 0.24, 'pieza');
    o.casco([-0.12, 0.12].flatMap((d): P3[] => [[x - 0.1, 2.15, z + d * 0.2], [x - 0.75, 2.5, z + d * 0.2], [x + 0.25, 2.9, z + d], [x + 0.55, 2.35, z + d]]), 'muro');
  };
  tajo(11, 36); tajo(-10, 23); tajo(10, 57);
  // una jaula de escarmiento, colgada bajo la galería
  const jaula = (x: number, y: number, z: number, hasta: number): void => {
    torno(o, [x, y, z], [0, 1, 0], [[0, 1.2], [0.3, 1.45]], 8, 'viga');
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; o.caja(x + Math.sin(a) * 1.25, y + 0.3, z + Math.cos(a) * 1.25, 0.14, 3, 0.14, 'pieza'); }
    torno(o, [x, y + 3.3, z], [0, 1, 0], [[0, 1.5], [0.25, 1.4], [1.2, 0.2]], 8, 'viga');
    o.adorno('cadena', x, y + 4.4, z, 0, hasta - y - 4.4, 0);
  };
  jaula(-1.6, 4.2, 66.5, 13.2);
  // una pared azul en el diente largo de cada lado
  o.girada(11.3, 11, 30.35, 0.5, 4.4, 14, Math.atan2(7, 24), 0, 'correr').girada(-12.3, 13, 42.35, 0.5, 4.4, 14, Math.atan2(-7, 24), 0, 'correr');
  o.riel('cadena', [[-6.2, 4.4, 24.5], [-8, 7.6, 30], [-8.4, 10.6, 39], [-8.2, 12.4, 47], [-6.2, 11.25, 52]]);
  o.puesto('suelo', [0, 1, 12], [-5, 4, 22], [5, 7.5, 34], [-5, 11, 56], [0, 14, 67], [9, 1, 40]).puesto('percha', [-6, 14, 69], [5.5, 4, 17]).puesto('aire', [0, 16, 29], [0, 20, 47]);
  o.disco('tiempo', [6, 9.2, 40], [0, 15.4, 68]).disco('vida', [-9, 2.6, 40]).ancla([0, 28, 29], [0, 30, 46]);
  return o.ruta([0, 1, 2], [-3.6, 1, 6.4], [-4.8, 1, 8.8], [-4.8, 4, 15.6], [-5.4, 4, 23], [0, 4, 24], [5, 4, 25], [5, 7.5, 32.8], [5.6, 7.5, 40], [3, 7.5, 42.6], [-4.8, 7.5, 43.2], [-4.8, 11, 49.6], [-5.2, 11, 56], [0, 11, 57.4], [0, 14, 64.8], [0, 14, 70.4]);
}

// ── El ajedrez ──
/** Peón: basa, cintura, gorguera y bola. */
function peon(o: Obra, x: number, y: number, z: number, mat: Mat): void {
  torno(o, [x, y, z], [0, 1, 0], [[0, 2], [0.6, 2], [1.1, 1.5], [1.6, 1], [3.1, 0.7], [3.4, 1.4], [3.8, 1.4], [3.95, 0.6], [4.4, 1.05], [5.1, 1.15], [5.8, 0.85], [6.2, 0.3]], 10, mat);
}
/** Caballo: la cabeza de perfil, de cara a `s` (+1 mira al este), con quijada, hocico, orejas y crines. */
function caballo(o: Obra, x: number, y: number, z: number, s: number, mat: Mat, crin: Mat): void {
  torno(o, [x, y, z], [0, 1, 0], [[0, 2.4], [0.7, 2.4], [1.2, 1.8], [2, 1.7], [2.3, 2.1], [2.7, 2]], 10, mat);
  const perfil = (ps: P2[], g: number, m: Mat = mat): void => { o.casco([-g, g].flatMap((d): P3[] => ps.map(([u, h]): P3 => [x + s * u, y + h, z + d])), m); };
  perfil([[-1.7, 2.7], [1.4, 2.7], [1.1, 4.6], [-1.6, 4.9]], 1); // el pecho
  perfil([[-1.6, 4.9], [1.1, 4.6], [0.5, 6.6], [-1.5, 6.9]], 0.85);
  perfil([[-1.5, 6.9], [0.5, 6.6], [1, 8.3], [-0.9, 8.7]], 0.8); // el cuello y la testa
  perfil([[0.4, 6.7], [3.1, 5.9], [3.4, 6.9], [1, 8.3]], 0.62); // la cara hasta el hocico
  perfil([[3, 5.8], [3.6, 6], [3.8, 6.8], [3.3, 7]], 0.74);
  for (const d of [-0.5, 0.5]) o.casco([-0.18, 0.18].flatMap((g): P3[] => [[x - s * 0.8, y + 8.55, z + d + g], [x + s * 0.2, y + 8.4, z + d + g], [x - s * 0.55, y + 10, z + d + g * 0.3]]), mat);
  for (const [u, h] of [[-1.85, 3.4], [-1.85, 4.6], [-1.75, 5.8], [-1.55, 7], [-1.15, 8]] as P2[]) perfil([[u - 0.35, h], [u + 0.35, h + 0.1], [u + 0.55, h + 1.1], [u - 0.45, h + 0.75]], 0.28, crin);
}

function ajedrez(): Obra {
  const o = new Obra('ajedrez', 'sala'), ps: P2[] = [[-10, 0], [10, 0], [28, 14], [28, 44], [14, 60], [-10, 60], [-26, 46], [-26, 14]], H = 34;
  recinto(o, ps, 0, H, [[0, 1, 6.5], [4, 12, 17.5, 7], [1, 14, 24, 8], [2, 12, 22, 10], [3, 14, 24, 8], [5, 14, 24, 8], [6, 12, 22, 10], [7, 14, 24, 8]]);
  o.d.entradas[0].p = v3(0, 1, 0); o.salida(2, 12, 60);
  losa(o, ps, [1, 30], 1, 1); losa(o, ps, [1, 30], H, 1, 0.55);

  // el tablero: casillas de dos colores, y las que se levantaron, con su canto
  const alzadas: Record<string, number> = { '5,1': 2, '6,1': 4, '3,2': 2, '1,2': 4.5, '0,3': 7, '7,4': 3, '7,5': 5.8, '7,6': 8.6, '1,0': 2.2, '6,6': 2.5 };
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const x = -17.5 + 5 * i, z = 12.5 + 5 * j, h = alzadas[`${i},${j}`], color: Mat = (i + j) % 2 ? 'viga' : 'piso';
    if (h) o.caja(x, 1, z, 5, h - 0.25, 5, 'pieza').caja(x, h + 0.75, z, 4.9, 0.25, 4.9, color);
    else if ((i + j) % 2) o.caja(x, 1, z, 4.96, 0.07, 4.96, 'viga');
  }
  for (const s of [-1, 1]) o.caja(s * 20.35, 1, 30, 0.7, 0.3, 41.4, 'pieza').caja(0, 1, 30 + s * 20.35, 40, 0.3, 0.7, 'pieza');

  // la torre, que se trepa: desde las casillas alzadas se llega a sus almenas
  torno(o, [-12.5, 1, 32.5], [0, 1, 0], [[0, 3.6], [0.8, 3.6], [1.4, 2.9], [2, 2.6], [7, 2.2], [7.6, 2.3], [8.2, 3.2], [9, 3.2]], 12, 'pieza');
  for (let k = 0; k < 6; k++) aro(o, [-12.5, 10.6, 32.5], [1, 0, 0], [0, 0, 1], 2.75, 0.9, 1.2, 1, 'pieza', k * 60 + 12, k * 60 + 48);
  // el alfil, con el tajo de su mitra
  torno(o, [12.5, 1, 37.5], [0, 1, 0], [[0, 3.2], [0.8, 3.2], [1.4, 2.3], [3, 1.5], [7.8, 1.1], [8, 2.9], [8.6, 2.9], [8.8, 1.3], [9.6, 1.2], [11.2, 2.3], [13, 2.1], [14.8, 1.1], [15.6, 0.3], [16, 0.7], [16.6, 0.7], [17, 0.15]], 10, 'pieza');
  const tajo: P3[] = [[-0.9, 11.6, 1.62], [-0.3, 12.8, 2.14], [0.3, 14, 2], [0.85, 15.1, 1.05]];
  for (const s of [-1, 1]) for (let i = 0; i + 1 < tajo.length; i++) { const [a, b] = [tajo[i], tajo[i + 1]]; palo(o, [12.5 + a[0], a[1], 37.5 + s * a[2]], [12.5 + b[0], b[1], 37.5 + s * b[2]], 0.5, 0.3, 'viga'); }
  // la dama, en su esquina, con la corona en puntas
  torno(o, [-12.5, 1, 45.5], [0, 1, 0], [[0, 3], [0.8, 3], [1.4, 2.2], [3, 1.5], [9.4, 0.95], [9.8, 2.1], [10.4, 2.1], [10.8, 1.1], [13.6, 2.3], [14, 2.3]], 10, 'viga');
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); palo(o, [-12.5 + c * 1.9, 15, 45.5 + s * 1.9], [-12.5 + c * 2.5, 17, 45.5 + s * 2.5], 0.7, 0.4, 'viga', 0.15, 0.15); }
  torno(o, [-12.5, 15, 45.5], [0, 1, 0], [[0, 1.6], [0.9, 1.1], [1.6, 0.4], [1.9, 0.75], [2.5, 0.75], [3, 0.15]], 10, 'viga');
  caballo(o, -2.5, 1, 32.5, 1, 'pieza', 'viga');
  peon(o, -17.5, 1, 17.5, 'viga'); peon(o, 17.5, 1, 22.5, 'pieza'); peon(o, -2.5, 1, 47, 'viga');

  // el rey caído: de la basa, en el piso, a la corona, apoyada en la galería. Es el camino.
  const A: P3 = [10, 3.55, 24], B: P3 = [0, 14.2, 52], d = resta(de(B), de(A)), L = Math.hypot(d.x, d.y, d.z), plano = Math.hypot(d.x, d.z);
  const perfil: P2[] = [[0, 2.9], [1.1, 2.9], [1.5, 2.3], [2.6, 2.5], [3.2, 2], [19, 1.55], [19.4, 1.9], [20.2, 1.9], [20.6, 1.5], [25.6, 2.1], [26, 2.4], [26.8, 2.4], [27.2, 2], [29.4, 2.3], [29.8, 1], [L, 0.8]];
  torno(o, A, a3(d), perfil, 10, 'viga');
  for (const k of [3.6, 18.2]) torno(o, a3(mas(de(A), unidad(d), k)), a3(d), [[0, k < 9 ? 2.2 : 1.78], [0.45, k < 9 ? 2.2 : 1.78]], 10, 'pieza');
  const punta = (k: number): V3 => mas(de(B), unidad(d), k), lado = unidad(cruz(unidad(d), v3(0, 1, 0))), medio = punta(1.5);
  palo(o, B, a3(punta(3)), 0.75, 0.75, 'viga'); palo(o, a3(mas(medio, lado, -1.4)), a3(mas(medio, lado, 1.4)), 0.75, 0.75, 'viga');
  const lomo = (s: number): P3 => {
    let r = 0.8; for (let i = 0; i + 1 < perfil.length; i++) { const [a, ra] = perfil[i], [b, rb] = perfil[i + 1]; if (s >= a && s <= b) r = ra + ((rb - ra) * (s - a)) / (b - a); }
    return [A[0] + (d.x * s) / L, A[1] + (d.y * s) / L + (r * 0.95 * L) / plano, A[2] + (d.z * s) / L];
  };

  // la galería de la salida, sobre cuatro columnas, con su antepecho
  o.losa(3, 12, 55, 22, 9, 1);
  for (const x of [-6.6, 12.6]) for (const z of [51.6, 57.4]) o.prisma(x, 1, z, 2, 2, 1.5, 1.5, 0.7, 'viga').prisma(x, 1.7, z, 1.1, 1.1, 1.1, 1.1, 8.3, 'pieza').prisma(x, 10, z, 1.1, 1.1, 2.4, 2.4, 1, 'pieza');
  for (const x of [-7.8, -4.8, 8.4, 11.2, 13.8]) o.caja(x, 12, 50.7, 0.3, 1.1, 0.3, 'viga');
  o.caja(-6.3, 13.1, 50.7, 3.3, 0.25, 0.4, 'viga').caja(11.1, 13.1, 50.7, 5.7, 0.25, 0.4, 'viga');
  // los palcos de los que miraban la partida, a cada costado, sobre ménsulas
  for (const [x, w, s] of [[-22.9, 4.4, -1], [24.9, 4.4, 1]] as const) {
    o.losa(x, 7, 30, w, 22, 0.7);
    for (const z of [20, 26.6, 33.4, 40]) o.casco([-0.5, 0.5].flatMap((k): P3[] => [[x + s * 2.4, 6.3, z + k], [x - s * 1.8, 6.3, z + k], [x + s * 2.4, 2.6, z + k]]), 'pieza');
    for (const z of [19.3, 23.4, 36.6, 40.7]) o.caja(x - s * 2, 7, z, 0.26, 1, 0.26, 'viga');
    for (const z of [21.35, 38.65]) o.caja(x - s * 2, 8, z, 0.36, 0.22, 4.5, 'viga');
  }
  o.viento(-20, 1, 41, 4, 13, 4, 14).viento(19, 1, 47, 4, 14, 4, 14);
  o.riel('filo', [[-15.8, 10.3, 34.6], [-17.8, 11.8, 40], [-17.5, 13.4, 47], [-12, 13.6, 51.6], [-6.4, 12.25, 54]]);
  o.puesto('suelo', [0, 1, 14], [-7.5, 1, 22.5], [2.5, 1, 37.5], [7.5, 1, 45], [-22.9, 7, 30], [24.9, 7, 30], [4, 12, 56]).puesto('percha', [-12.5, 10, 32.5], [-17.5, 8, 27.5], [17.5, 9.6, 42.5]).puesto('aire', [0, 12, 26], [-8, 16, 40], [10, 17, 44]);
  o.disco('tiempo', [-12.5, 11.4, 32.5], [-20, 12, 41]).disco('vida', [17.5, 10.8, 42.5]).ancla([0, 26, 20], [0, 26, 42]);
  return o.cierra().ruta([0, 1, 2], [3, 1, 8], [7.5, 1.07, 12.5], [7.5, 3, 17.4], [12.4, 5, 18], lomo(0.6), lomo(4), lomo(9), lomo(14), lomo(19.8), lomo(23), lomo(27), [5.6, 12, 52], [2, 12, 58.4]);
}

// ── El observatorio ──
function observatorio(): Obra {
  const o = new Obra('observatorio', 'pozo'), H = 42, C: P2 = [0, 22], R = 22 / Math.cos((180 / 14) * G);
  const P = (u: number, r: number, y = 0): P3 => [-Math.sin(u * G) * r, y, C[1] - Math.cos(u * G) * r];
  const ps: P2[] = Array.from({ length: 14 }, (_, i): P2 => { const p = P(-180 / 14 + (i * 360) / 14, R); return [p[0], Math.abs(p[2]) < 0.01 ? 0 : Math.abs(p[2] - 44) < 0.01 ? 44 : p[2]]; });
  recinto(o, ps, 0, H, [[0, 1, 6.5], [7, 26, 31.5, 6], [2, 13, 22, 5], [11, 8, 17, 5], [5, 27, 33, 5], [9, 27, 33, 5], [12, 27, 32, 5], [3, 1.8, 9, 5]]);
  o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 26, 44);
  losa(o, ps, C, 1, 1);

  // el paseo de la biblioteca: sube pegado al muro, da la vuelta entera y termina en la puerta norte
  const tabla: P2[] = [[30, 1], [120, 11], [135, 11], [215, 21], [240, 21], [540, 26]];
  const alto = (u: number): number => { for (let i = 0; i + 1 < tabla.length; i++) if (u <= tabla[i + 1][0]) return tabla[i][1] + ((tabla[i + 1][1] - tabla[i][1]) * (u - tabla[i][0])) / (tabla[i + 1][0] - tabla[i][0]); return 26; };
  const paseo = (u0: number, u1: number, r0 = 16.4, g = 0.8): void => {
    const n = Math.max(1, Math.ceil((u1 - u0) / 15));
    for (let k = 0; k < n; k++) {
      const a = u0 + ((u1 - u0) * k) / n, b = u0 + ((u1 - u0) * (k + 1)) / n, v: P3[] = [];
      for (const u of [a, b]) for (const r of [r0, 21.25]) v.push(P(u, r, alto(u)), P(u, r, alto(u) - g));
      o.casco(v, k % 2 ? 'pieza' : 'piso');
    }
  };
  for (let i = 0; i + 1 < tabla.length; i++) if (i !== 3) paseo(tabla[i][0], tabla[i + 1][0]);
  paseo(215, 240, 13.4, 1);
  // cada tramo descansa en ménsulas clavadas al muro
  for (let u = 44; u < 540; u += 24) {
    const y = alto(u) - 0.75;
    if (y < 5) { o.casco([-1.2, 1.2].flatMap((d): P3[] => [P(u + d * 2, 19.6, 1), P(u + d * 2, 21, 1), P(u + d * 2, 19.6, y - 0.2), P(u + d * 2, 21, y - 0.2)]), 'pieza'); continue; }
    o.casco([-1.3, 1.3].flatMap((d): P3[] => [P(u + d, 21.3, y), P(u + d, 17.4, y), P(u + d, 21.3, y - 3.2)]), 'pieza');
  }
  for (const u of [219, 236]) o.casco([-1.3, 1.3].flatMap((d): P3[] => [P(u + d, 21.3, 20.2), P(u + d, 14, 20.2), P(u + d, 21.3, 14.5)]), 'viga');

  // estanterías de la biblioteca: montantes, baldas y los lomos de distinto alto
  const estante = (u: number, y: number, alturas = 3): void => {
    const en = (s: number, h: number, r: number): P3 => { const p = P(u, r, y + h); return [p[0] - Math.cos(u * G) * s, p[1], p[2] + Math.sin(u * G) * s]; };
    const pieza = (s0: number, s1: number, h0: number, h1: number, r0: number, r1: number, m: Mat): void => { o.casco([s0, s1].flatMap((s): P3[] => [en(s, h0, r0), en(s, h1, r0), en(s, h0, r1), en(s, h1, r1)]), m); };
    for (const s of [-2.3, 2.3]) pieza(s - 0.15, s + 0.15, 0, alturas * 1.35 + 0.2, 19.9, 21.2, 'pieza');
    for (let k = 0; k <= alturas; k++) pieza(-2.15, 2.15, k * 1.35, k * 1.35 + 0.18, 20, 21.2, 'pieza');
    const lomos: Mat[] = ['viga', 'muro', 'viga'];
    for (let k = 0; k < alturas; k++) { let s = -2.1; for (const [i, w] of [[0, 2.2], [1, 1.8]] as const) { pieza(s, s + w, k * 1.35 + 0.18, k * 1.35 + 0.92 + ((k * 2 + i + Math.round(u / 10)) % 3) * 0.16, 20.25 + ((i + k) % 2) * 0.12, 21.2, lomos[(i + k) % 3]); s += w + 0.12; } }
  };
  for (const u of [72, 303, 455]) estante(u, alto(u), 3);
  estante(270, 1, 4); estante(322, 1, 4);
  // las escaleras de biblioteca, arrimadas a los estantes del piso
  for (const u of [270, 322]) {
    const lado = (s: number, h: number, r: number): P3 => { const p = P(u, r, h); return [p[0] - Math.cos(u * G) * s, p[1], p[2] + Math.sin(u * G) * s]; };
    for (const s of [0.6, 1.9]) palo(o, lado(s, 1, 17.4), lado(s, 6.9, 19.7), 0.18, 0.3, 'pieza');
    for (let k = 1; k < 7; k++) palo(o, lado(0.6, 1 + k * 0.85, 17.4 + k * 0.335), lado(1.9, 1 + k * 0.85, 17.4 + k * 0.335), 0.16, 0.16, 'viga');
  }

  // el gran telescopio: ocular abajo, tubo de latón que se ensancha, boca hueca y la lente al fondo
  const A: P3 = [-8, 3.4, 11], B: P3 = [8.3, 17.2, 29.1], d = resta(de(B), de(A)), L = Math.hypot(d.x, d.y, d.z), eje = a3(unidad(d)), en = (s: number): P3 => a3(mas(de(A), unidad(d), s));
  torno(o, A, eje, [[0, 0.75], [0.6, 0.55], [2.2, 0.55], [2.4, 0.95], [3.2, 0.95]], 10, 'pieza');
  torno(o, A, eje, [[3.2, 1.45], [12, 1.6]], 10, 'viga'); torno(o, A, eje, [[12, 1.85], [22, 2.05]], 10, 'viga'); torno(o, A, eje, [[22, 2.3], [L - 2.4, 2.45]], 10, 'viga');
  for (const [s, r] of [[3.2, 1.75], [11.6, 2.1], [21.6, 2.55], [L - 2.9, 2.8]]) torno(o, en(s), eje, [[0, r], [0.7, r]], 10, 'pieza');
  torno(o, en(L - 2.2), eje, [[0, 2.3], [0.25, 2.3]], 10, 'muro');
  { const [u1, u2] = base(unidad(d)); aro(o, en(L - 1.1), a3(u1), a3(u2), 2.55, 0.5, 2.4, 10, 'viga'); aro(o, en(L + 0.2), a3(u1), a3(u2), 2.65, 0.75, 0.35, 10, 'pieza'); }
  // la montura: pilar, horquilla y muñones; y el contrapeso colgando del tubo
  const M = en(15.5), lat = unidad(cruz(v3(0, 1, 0), unidad(d)));
  torno(o, [M[0], 1, M[2]], [0, 1, 0], [[0, 3.2], [0.9, 3.2], [1.5, 2.2], [5, 1.7], [5.6, 2.6], [6, 2.6]], 8, 'pieza');
  for (const s of [-1, 1]) {
    const q = a3(mas(de(M), lat, s * 2.35));
    palo(o, [M[0] + lat.x * s * 1.6, 6.8, M[2] + lat.z * s * 1.6], q, 0.9, 0.7, 'pieza', 0.8, 0.6);
    torno(o, a3(mas(de(M), lat, s * 1.7)), a3(por(lat, s)), [[0, 0.5], [1.1, 0.5], [1.15, 0.85], [1.45, 0.85]], 8, 'viga');
  }
  const Q = en(8);
  o.caja(Q[0], Q[1] - 4.2, Q[2], 0.3, 2.8, 0.3, 'pieza'); torno(o, [Q[0], Q[1] - 5.4, Q[2]], [0, 1, 0], [[0, 0.7], [0.3, 1.1], [1.1, 1.1], [1.4, 0.6]], 8, 'viga');
  // la gradilla del observador, hasta el ocular
  for (let k = 0; k < 4; k++) o.caja(-11.8 + k * 0.9, 1, 10.4, 0.9, 0.55 * (k + 1), 2.6, k % 2 ? 'pieza' : 'viga');

  // la esfera armilar: anillos cruzados sobre su pie, un solo mundo al centro y el aro del horizonte, que es riel
  const E: P3 = [-6.6, 9, 29];
  torno(o, [E[0], 1, E[2]], [0, 1, 0], [[0, 2.4], [0.5, 2.4], [1, 1], [2.6, 0.7], [3.2, 1.3]], 8, 'pieza');
  aro(o, E, [1, 0, 0], [0, 1, 0], 4.9, 0.5, 0.4, 14, 'viga');
  aro(o, E, [1, 0, 0], [0, 0.45, 0.9], 4.5, 0.45, 0.35, 14, 'pieza');
  aro(o, E, [0.8, 0.6, 0], [0, 0.1, 1], 4.1, 0.4, 0.3, 14, 'viga');
  palo(o, [E[0] - 2.4, E[1] - 4.15, E[2]], [E[0] + 2.4, E[1] + 4.15, E[2]], 0.28, 0.28, 'pieza');
  torno(o, [E[0], E[1] - 1.5, E[2]], [0, 1, 0], [[0, 0.5], [0.45, 1.25], [1.05, 1.55], [1.95, 1.55], [2.55, 1.25], [3, 0.5]], 10, 'muro');
  aro(o, E, [1, 0, 0], [0, 0, 1], 6.1, 0.8, 0.35, 16, 'viga');
  for (const k of [45, 135, 225, 315]) { const x = E[0] + Math.cos(k * G) * 6.1, z = E[2] + Math.sin(k * G) * 6.1; torno(o, [x, 1, z], [0, 1, 0], [[0, 0.8], [0.4, 0.8], [0.8, 0.35], [7.4, 0.3], [7.85, 0.6]], 8, 'pieza'); }
  o.anillo('cadena', Array.from({ length: 12 }, (_, i): P3 => [E[0] + Math.sin((i / 12) * Math.PI * 2) * 6.1, 9.25, E[2] + Math.cos((i / 12) * Math.PI * 2) * 6.1]));

  // la cúpula: costillas desde el muro, la linterna arriba y las compuertas; la rendija queda donde apunta el tubo
  const domo = (u: number, k: number): P3 => P(u, 7 + 14.4 * Math.cos(k * 90 * G), 33 + 7.6 * Math.sin(k * 90 * G));
  for (let i = 0; i < 14; i += 2) { const u = 180 / 14 + (i * 360) / 14; for (let k = 0; k < 3; k++) palo(o, domo(u, k / 3), domo(u, (k + 1) / 3), 0.7, 0.7, 'viga'); }
  aro(o, [0, 40.6, C[1]], [1, 0, 0], [0, 0, 1], 7.2, 0.9, 0.8, 14, 'viga');
  for (let i = 0; i < 14; i++) {
    const u0 = -180 / 14 + (i * 360) / 14 + 0.6, u1 = u0 + 360 / 14 - 1.2, m = (u0 + u1) / 2;
    if (m > 190 && m < 265) continue;
    for (let k = 0; k < 3; k++) o.casco([u0, u1].flatMap((u): P3[] => [k / 3, (k + 1) / 3].flatMap((q): P3[] => { const p = domo(u, q); return [[p[0], p[1] + 0.3, p[2]], [p[0], p[1] + 0.55, p[2]]]; })), 'pieza');
  }
  o.caja(0, H - 0.3, C[1], 44, 0.3, 44, 'invisible');
  o.viento(12, 1, 25, 4.4, 23, 4.4, 15);
  o.puesto('suelo', [4, 1, 12], [6, 1, 24], [-12, 1, 22], [0, 1, 34], P(303, 18.4, alto(303)), P(226, 16, 21)).puesto('percha', P(128, 18.5, 11), P(345, 18.2, alto(345)), P(450, 18.2, alto(450))).puesto('aire', [6, 12, 14], [-2, 22, 26], [2, 30, 20]);
  o.disco('tiempo', [12, 14, 25], P(228, 15, 22.4), P(400, 18.6, alto(400) + 1.4)).disco('vida', [-12, 2.4, 24]).ancla([0, 32, 22], [-9, 20, 14]);
  const ruta: P3[] = [[0, 1, 2], P(16, 17.6, 1), P(27, 18.6, 1)];
  for (let u = 40; u < 536; u += 17) ruta.push(P(u, 18.7, alto(u)));
  return o.ruta(...ruta, P(538, 18.8, 26), [0, 26, 42.4]);
}

// ── La galería de los espejos ──
/** Espejo de pared: luna azul, marco, repisa, copete y dos remates. (x,z) toca el muro y `yaw` mira hacia la sala. */
function espejo(o: Obra, x: number, z: number, yaw: number, w: number, y: number, h: number): void {
  const n: P2 = [Math.sin(yaw), Math.cos(yaw)], s: P2 = [n[1], -n[0]], en = (a: number, b: number, v: number): P3 => [x + s[0] * a + n[0] * b, v, z + s[1] * a + n[1] * b];
  const bloque = (a: number, b: number, v: number, sx: number, sy: number, sz: number, mat: Mat): void => { const p = en(a, b, v); o.girada(p[0], p[1], p[2], sx, sy, sz, yaw, 0, mat); };
  bloque(0, 0.25, y + h / 2 + 0.02, w, h + 0.04, 0.5, 'correr'); // la luna sobresale apenas, así nadie se traba al salir corriendo
  for (const k of [-1, 1]) {
    bloque(k * (w / 2 + 0.4), 0.22, y + h / 2, 0.8, h, 0.44, 'viga');
    bloque(k * (w / 2 - 0.4), 0.3, y - 0.95, 0.7, 0.8, 0.6, 'viga');
    const p = en(k * (w / 2 + 0.45), 0.4, y + h + 0.6); torno(o, p, [0, 1, 0], [[0, 0.34], [0.35, 0.42], [1.2, 0.06]], 6, 'pieza');
  }
  bloque(0, 0.45, y - 0.3, w + 2.2, 0.5, 0.9, 'pieza'); bloque(0, 0.4, y + h + 0.3, w + 2.2, 0.6, 0.8, 'pieza');
  const arco: P3[] = []; for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI; for (const b of [0.05, 0.6]) arco.push(en(Math.cos(a) * w * 0.32, b, y + h + 0.6 + Math.sin(a) * 1.5)); }
  o.casco(arco, 'viga'); torno(o, en(0, 0.55, y + h + 1.2), [n[0], 0, n[1]], [[0, 0.5], [0.22, 0.3]], 8, 'pieza');
}
/** Pebetero de tres patas, con su cama de brasas. */
function pebetero(o: Obra, x: number, y: number, z: number): void {
  for (const a of [0, 120, 240]) palo(o, [x + Math.sin(a * G) * 0.85, y, z + Math.cos(a * G) * 0.85], [x + Math.sin(a * G) * 0.3, y + 1.35, z + Math.cos(a * G) * 0.3], 0.2, 0.2, 'viga');
  torno(o, [x, y + 1.25, z], [0, 1, 0], [[0, 0.35], [0.5, 0.9], [0.68, 0.9]], 8, 'pieza'); o.adorno('brasa', x, y + 1.96, z, 1, 0.16, 1);
}

/** El juego enmarca cada pared azul según su media medida; a un vidrio sin forma de caja se le esconde ese marco dentro de `p`. */
function sinMarco(o: Obra, p: P3): void { const s = o.d.solidos[o.d.solidos.length - 1]; s.c = de(p); s.h = v3(0.01, 0.01, 0.01); }

function espejos(): Obra {
  const o = new Obra('espejos', 'pasillo'), H = 34;
  // tres tramos que se doblan sobre sí mismos: al este, de vuelta al oeste y otra vez al este
  const der: P2[] = [[8, 0], [33, 22], [33, 31], [-7, 47], [8, 72]], izq: P2[] = [[-8, 0], [10, 22], [-33, 41], [-33, 50], [-8, 72]];
  const ps: P2[] = [izq[0], ...der, ...izq.slice(1).reverse()];
  recinto(o, ps, 0, H, [[0, 1, 6.5], [5, 14, 19.5], [1, 15, 24, 8], [9, 15, 24, 8], [3, 18.5, 28, 10], [8, 18.5, 28, 10], [4, 23.8, 30.6, 8], [6, 23.8, 30.6, 8], [7, 17, 26, 5]]);
  o.d.entradas[0].p = v3(0, 1, 0); o.salida(0, 14, 72); o.d.quiebra = true;
  tiras(o, izq, der, 1, 1); tiras(o, izq, der, H, 1, 0.24);
  /** El tramo del medio: `s` avanza hacia el oeste desde la esquina de adentro y `t` se aleja del muro sur. */
  const D: P2 = [-0.9147, 0.4042], N: P2 = [0.4042, 0.9147], M = (s: number, t: number, y: number): P3 => [10 + D[0] * s + N[0] * t, y, 22 + D[1] * s + N[1] * t], yS = Math.atan2(N[0], N[1]), yN = yS + Math.PI, yD = Math.atan2(D[0], D[1]);
  const macizo = (l: P2[], y: number): void => { const c: P2 = [l.reduce((q, p) => q + p[0], 0) / l.length, l.reduce((q, p) => q + p[1], 0) / l.length]; cuna(o, l.map(([x, z]): P3 => [c[0] + (x - c[0]) * 0.985, y, c[1] + (z - c[1]) * 0.985]), y - 1); };
  /** Escalinata en abanico entre dos muros que se abren. */
  const abanico = (a: [P2, P2], b: [P2, P2], f0: number, f1: number, y0: number, y1: number, n: number): void => {
    const en = (r: [P2, P2], f: number, y: number): P3 => [r[0][0] + (r[1][0] - r[0][0]) * f, y, r[0][1] + (r[1][1] - r[0][1]) * f];
    for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * (i + 1)) / n, p = f0 + ((f1 - f0) * i) / n, q = f0 + ((f1 - f0) * (i + 1)) / n; cuna(o, [en(a, p, y), en(b, p, y), en(a, q, y), en(b, q, y)], y - 1); }
  };
  const L1: [P2, P2] = [[-7.5, 0], [10, 21.4]], R1: [P2, P2] = [[7.5, 0], [19.7, 10.9]], L3: [P2, P2] = [[-19.5, 61.2], [-7.7, 71.6]], R3: [P2, P2] = [[-7, 47.6], [7.7, 71.6]];
  const medio = (a: [P2, P2], b: [P2, P2], f: number, y: number, k = 0.5): P3 => { const e = (r: [P2, P2], i: 0 | 1): number => r[0][i] + (r[1][i] - r[0][i]) * f; return [e(a, 0) * (1 - k) + e(b, 0) * k, y, e(a, 1) * (1 - k) + e(b, 1) * k]; };
  abanico(L1, R1, 0.58, 1, 1, 5, 8); macizo([[10, 22], [20, 10.7], [33, 22], [33, 31], [16.1, 37.9]], 5);
  macizo([[-7, 47], [-14.7, 32.9], [-33, 41], [-33, 50], [-19.8, 61.6]], 9); abanico(L3, R3, 0.06, 0.62, 9, 14, 10); { const f = 0.62; cuna(o, [medio(L3, R3, f, 14, 0), medio(L3, R3, f, 14, 1), medio(L3, R3, 1, 14, 0), medio(L3, R3, 1, 14, 1)], 13); }

  // ── El protagonista: un espejo de pie, enorme y roto, plantado de muro a muro. Se pasa por el agujero ──
  const isla = 7, ES = 13.5, ET = 8.25, F = (x: number, y: number, w = 0): P3 => M(ES + w, ET + x, isla + y);
  cuna(o, [M(10.5, 0.4, isla), M(10.5, 16.2, isla), M(17.5, 0.4, isla), M(17.5, 16, isla)], isla - 1);
  const alto = 5, R = 4.6, bl = (x: number, y: number, w: number, sx: number, sy: number, sz: number, mat: Mat): void => { const p = F(x, y, w); o.girada(p[0], p[1], p[2], sx, sy, sz, yD, 0, mat); };
  const eje: P3 = [N[0], 0, N[1]], c = F(0, alto);
  aro(o, c, eje, [0, 1, 0], R + 0.2, 0.4, 0.8, 12, 'pieza', 0, 180); aro(o, c, eje, [0, 1, 0], R + 1, 1.2, 1.3, 12, 'viga', 0, 180); aro(o, c, eje, [0, 1, 0], R + 1.75, 0.3, 0.8, 12, 'pieza', 0, 180);
  for (const k of [-1, 1]) {
    bl(k * (R + 0.2), alto / 2, 0, 0.4, alto, 0.8, 'pieza'); bl(k * (R + 1), alto / 2 + 0.6, 0, 1.2, alto - 1.2, 1.3, 'viga'); bl(k * (R + 1.75), alto / 2 + 0.6, 0, 0.3, alto - 1.2, 0.8, 'pieza');
    // la zapata, con garras adelante y atrás, y el tornapuntas que lo sostiene
    bl(k * (R + 1.05), 0.6, 0, 1.7, 1.2, 1.9, 'pieza');
    for (const w of [-1, 1]) for (const g of [-0.55, 0, 0.55]) o.casco([F(k * (R + 1.05) + g - 0.22, 0, w * 0.95), F(k * (R + 1.05) + g + 0.22, 0, w * 0.95), F(k * (R + 1.05) + g - 0.2, 0.75, w * 0.95), F(k * (R + 1.05) + g + 0.2, 0.75, w * 0.95), F(k * (R + 1.05) + g - 0.12, 0, w * 1.65), F(k * (R + 1.05) + g + 0.12, 0, w * 1.65)], 'viga');
    palo(o, F(k * (R + 1.05), 4.6, 0.5), F(k * (R + 1.05), 0, 2.7), 0.35, 0.4, 'viga');
    bl(k * (R + 1), alto, -0.72, 1.5, 0.7, 0.2, 'pieza');
    // las volutas que bajan de la corona
    o.casco([-0.35, 0.35].flatMap((w): P3[] => [F(k * 0.9, alto + R + 1.4, w), F(k * 0.9, alto + R + 2.8, w), F(k * 3.6, alto + 4.9, w), F(k * 3.3, alto + 6.1, w)]), 'viga');
  }
  bl(0, 0.1, 0, 2 * R, 0.2, 0.8, 'viga');
  for (const [a, h] of [[-46, 1.9], [-23, 2.6], [0, 3.3], [23, 2.6], [46, 1.9]]) { const q = (u: number, r: number, w: number): P3 => F(Math.sin(u * G) * r, alto + R + 1.7 + Math.cos(u * G) * r, w); o.casco([-0.45, 0.45].flatMap((w): P3[] => [q(a - 11, 0.5, w), q(a + 11, 0.5, w), q(a - 9, h * 0.8, w * 0.8), q(a + 9, h * 0.8, w * 0.8), q(a, h, w * 0.6)]), 'viga'); }
  // los vidrios que quedaron agarrados al marco: `u` recorre el borde de una zapata a la otra
  const largo = 2 * alto + Math.PI * R, bordeRoto = (u: number, r: number): P2 => { if (u < alto) return [-R + r, u]; if (u > largo - alto) return [R - r, largo - u]; const a = Math.PI - (u - alto) / R; return [Math.cos(a) * (R - r), alto + Math.sin(a) * (R - r)]; };
  { const cortes = [0.2, 1.5, 3.2, 4.4, 6.6, 8.2, 10.4, 11.8, 13.6, 15.4, 17, 19, 20.4, 21.9, 23.2, largo - 0.2], hondo = [1.5, 0.7, 1.9, 1, 2.3, 0.9, 1.5, 2.6, 0.9, 2, 1.1, 1.7, 0.7, 1.9, 1.1];
    hondo.forEach((h, i) => { const a = cortes[i], b = cortes[i + 1], pt = a + (b - a) * (i % 2 ? 0.25 : 0.7), l: P2[] = [bordeRoto(a, -0.2), bordeRoto(b, -0.2), bordeRoto((a + b) / 2, -0.2), bordeRoto(pt, h)]; o.casco([-0.14, 0.14].flatMap((w) => l.map(([x, y]) => F(x, y, w))), 'correr'); const [ex, ey] = bordeRoto(Math.min(largo - 0.9, Math.max(0.9, (a + b) / 2)), -0.8); sinMarco(o, F(ex, ey)); }); }
  /** Un pedazo de luna caído de punta. */
  const astilla = (s: number, t: number, y: number, h: number, an: number, giro: number): void => { const p = M(s, t, y), q = (a: number, v: number, b: number): P3 => [p[0] + Math.cos(giro) * a + Math.sin(giro) * b, y + v, p[2] - Math.sin(giro) * a + Math.cos(giro) * b]; o.casco([-0.13, 0.13].flatMap((b): P3[] => [q(-an * 0.35, 0, b), q(an * 0.4, 0, b), q(-an * 0.6, h * 0.55, b + 0.2), q(an * 0.55, h * 0.4, b + 0.15), q(an * 0.15, h, b + 0.45)]), 'correr'); sinMarco(o, [p[0], y - 0.5, p[2]]); };
  astilla(11.6, 13.7, isla, 1.9, 1.4, 0.7); astilla(11.4, 2.6, isla, 1.4, 1.2, 2.2); astilla(8.7, 7.6, 1, 2.6, 1.8, 0.3); astilla(18, 8.6, 1, 3, 2, 1.4); astilla(24.4, 9.4, 1, 1.8, 1.4, 2.6);

  // ── Los fosos: machones enfrentados con su espejo, para ir rebotando de luna en luna ──
  for (const [s, w, y0, fondo] of [[5.75, 8.4, 6.2, 16.2], [21.5, 7.8, 8.2, 15.7]] as const) for (const lado of [0, 1]) {
    const cara = lado ? 13 : 3.6, atras = lado ? fondo : 0.5, p = M(s, (cara + atras) / 2, 0), g = Math.abs(cara - atras), yaw = lado ? yN : yS, sale = lado ? -0.2 : 0.2;
    o.girada(p[0], (1 + y0 + 8.4) / 2, p[2], w, y0 + 7.4, g, yS, 0, 'muro').girada(p[0] + N[0] * sale, y0 + 8.75, p[2] + N[1] * sale, w + 0.6, 0.7, g + 0.4, yS, 0, 'pieza').girada(p[0] + N[0] * sale, 1.4, p[2] + N[1] * sale, w + 0.4, 0.8, g + 0.4, yS, 0, 'pieza');
    const q = M(s, cara, 0); espejo(o, q[0], q[2], yaw, w - 2.4, y0, 5.2);
  }
  // las mesas de azogar: un pie torneado y la luna redonda recién bañada encima
  const mesa = (s: number, t: number, y: number): void => { torno(o, M(s, t, 1), [0, 1, 0], [[0, 1.5], [0.5, 1.3], [0.9, 0.6], [(y - 1) * 0.5, 0.95], [y - 2.2, 0.5], [y - 1.6, 1.5]], 8, 'pieza'); torno(o, M(s, t, y - 0.6), [0, 1, 0], [[0, 2.05], [0.45, 2.05]], 12, 'viga'); torno(o, M(s, t, y - 0.15), [0, 1, 0], [[0, 1.8], [0.15, 1.75]], 12, 'correr'); sinMarco(o, M(s, t, y - 0.42)); };
  mesa(5.75, 10.5, 6); mesa(21.6, 6, 8);
  { const a = M(5.75, 6, 1), b = M(21.6, 10.6, 1); o.viento(a[0], 1.1, a[2], 3.4, 10.5, 3.4, 14).viento(b[0], 1.1, b[2], 3.4, 12.5, 3.4, 14); }
  o.riel('cadena', [M(-0.6, 5, 5.4), M(4.5, 7, 8.4), M(ES, ET, 9.6), M(22, 9.4, 11.4), M(29.5, 11.4, 9.4)]);

  // ── Las lunas de los otros dos tramos y la grande de la punta ──
  const enMuro = (a: P2, b: P2, f: number, w: number, y: number, h: number): void => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; espejo(o, a[0] + (b[0] - a[0]) * f + n[0], a[1] + (b[1] - a[1]) * f + n[1], Math.atan2(n[0], n[1]), w, y, h); };
  enMuro([10, 22], [-8, 0], 0.55, 8, 4, 5); enMuro([8, 0], [33, 22], 0.27, 7, 4, 5);
  enMuro([33, 22], [33, 31], 0.5, 4.8, 6.4, 8.4); enMuro([33, 31], [-7, 47], 0.22, 7.6, 6.4, 5.6);
  enMuro([-7, 47], [8, 72], 0.42, 8, 14.9, 4.8); enMuro([-8, 72], [-33, 50], 0.29, 8, 14.9, 4.8);

  // ── El taller: en una punta se pule y en la otra se guarda ──
  { const [x, y, z] = [25.6, 5, 21.4], a = 0.72, q = (u: number, v: number, w: number): P3 => [x + Math.cos(a) * u + Math.sin(a) * w, y + v, z - Math.sin(a) * u + Math.cos(a) * w], ej: P3 = [Math.cos(a), 0, -Math.sin(a)];
    torno(o, q(-0.45, 2, 0), ej, [[0, 1.75], [0.12, 1.9], [0.78, 1.9], [0.9, 1.75]], 12, 'pieza'); torno(o, q(-1.8, 2, 0), ej, [[0, 0.16], [3.6, 0.16]], 6, 'viga');
    for (const k of [-1, 1]) { for (const w of [-1, 1]) palo(o, q(k * 1.25, 0.2, w * 1.6), q(k * 1.25, 2.1, w * 0.12), 0.3, 0.36, 'viga'); palo(o, q(k * 1.25, 0.15, -2), q(k * 1.25, 0.15, 2), 0.4, 0.3, 'viga'); }
    palo(o, q(1.8, 1.9, 0), q(1.8, 2.9, 0.5), 0.2, 0.2, 'viga'); palo(o, q(1.7, 2.85, 0.48), q(2.5, 2.85, 0.48), 0.18, 0.18, 'pieza');
    palo(o, q(-1.4, 0.3, 1.7), q(1.4, 0.3, 1.7), 0.3, 0.3, 'viga'); }
  { const x = -29.7, z = 45.5; // el casillero: lunas sueltas paradas de canto, cada una en su ranura
    for (const k of [-1.6, 1.6]) o.caja(x + k, 9, z, 0.4, 0.4, 6, 'viga');
    for (let i = 0; i <= 5; i++) { const w = z - 2.75 + i * 1.1; o.caja(x - 1.6, 9.4, w, 0.3, 3.4, 0.3, 'viga').caja(x + 1.6, 9.4, w, 0.3, 1.3, 0.3, 'viga'); if (i < 5) o.caja(x, 9.4, w + 0.55, 3.3 - (i % 2) * 0.5, [3.6, 2.7, 4.1, 3.1, 3.7][i], 0.24, 'correr'); }
    o.caja(x - 1.6, 12.8, z, 0.4, 0.3, 6, 'viga'); }
  { // el biombo de tres lunas
    const l: P2[] = [[-24.2, 46.2], [-21.6, 44.2], [-19.4, 47], [-16.4, 46]].map(([a, b]): P2 => [a + 0.6, b + 5]);
    for (const [a, b] of l) o.caja(a, 9, b, 0.36, 4.7, 0.36, 'viga').prisma(a, 13.7, b, 0.5, 0.5, 0.1, 0.1, 0.6, 'pieza');
    for (let i = 0; i < 3; i++) { const [a, b] = l[i], [p, q] = l[i + 1], w = Math.hypot(p - a, q - b) - 0.36, u = Math.atan2(-(q - b), p - a), m: P2 = [(a + p) / 2, (b + q) / 2]; o.girada(m[0], 11.4, m[1], w, 3.8, 0.24, u, 0, 'correr').girada(m[0], 9.4, m[1], w, 0.2, 0.34, u, 0, 'viga').girada(m[0], 13.45, m[1], w, 0.3, 0.34, u, 0, 'viga'); } }
  for (const [f, y, a, b] of [[0.5, 1, L1, R1], [0.75, 14, L3, R3]] as const) for (const k of [0.17, 0.83]) { const p = medio(a, b, f, y, k); pebetero(o, p[0], y, p[2]); }

  // ── Las vigas del techo, de muro a muro, y las dos arañas ──
  const viga = (a: P2, b: P2): void => palo(o, [a[0], H - 1.6, a[1]], [b[0], H - 1.6, b[1]], 0.9, 1, 'viga');
  viga([3.5, 13.2], [16.4, 8.4]); viga([10.6, 22.4], [32.3, 26.6]); { const a = M(ES, 0.6, 0), b = M(ES, 15.8, 0); viga([a[0], a[2]], [b[0], b[2]]); } viga([-7.6, 47.2], [-32.3, 45.6]); viga([-15.4, 64.8], [0.4, 60]);
  const lampara = (x: number, z: number, y: number): void => {
    aro(o, [x, y, z], [1, 0, 0], [0, 0, 1], 2.5, 0.5, 0.4, 10, 'viga'); torno(o, [x, y - 0.9, z], [0, 1, 0], [[0, 0.1], [0.7, 0.6], [1.1, 0.6], [2.6, 0.2]], 8, 'pieza');
    for (const a of [0, 60, 120, 180, 240, 300]) { const p: P2 = [x + Math.sin(a * G) * 2.5, z + Math.cos(a * G) * 2.5]; torno(o, [p[0], y + 0.2, p[1]], [0, 1, 0], [[0, 0.2], [0.6, 0.16]], 6, 'pieza'); o.adorno('brasa', p[0], y + 0.82, p[1], 0.2, 0.3, 0.2); if (a % 120 === 0) palo(o, [x + Math.sin(a * G) * 0.4, y, z + Math.cos(a * G) * 0.4], [x + Math.sin(a * G) * 2.3, y, z + Math.cos(a * G) * 2.3], 0.2, 0.2, 'viga'); }
    o.adorno('cadena', x, y + 1.6, z, 0, H - 2.1 - y - 1.6, 0);
  };
  lampara(21.45, 24.5, 17); lampara(-20, 46.4, 21);

  o.puesto('suelo', [3, 1, 7.5], [23, 5, 28], [18, 5, 19], M(11.6, 5, isla), [-24, 9, 42.5], [-14, 9, 51], medio(L3, R3, 0.8, 14, 0.4)).puesto('percha', M(5.75, 2, 15.3), M(21, 14.4, 17.3)).puesto('aire', [14, 12, 22], M(19, 8, 18), [-10, 19, 56]);
  o.disco('tiempo', M(ES, ET, 12.4), M(21, 2, 18.5)).disco('vida', M(8.4, 5, 2.2), [-26, 10.2, 51]).ancla(M(5.75, ET, 23), M(21, ET, 25), [-5, 28, 60]);
  return o.ruta([0, 1, 2], medio(L1, R1, 0.5, 1), medio(L1, R1, 1.03, 5), M(-0.4, 9.6, 5), M(5.75, 10.5, 6), M(11.6, 8.3, isla), M(15.4, 8, isla), M(21.6, 6, 8), M(28.4, 7.4, 9), medio(L3, R3, 0, 9), medio(L3, R3, 0.68, 14), [0, 14, 70.4]);
}

export const SALAS: Ficha[] = [{ id: 'esgrima', regiones: ['filo'], hacer: esgrima }, { id: 'guillotina', regiones: ['filo'], hacer: guillotina }, { id: 'ajedrez', regiones: ['filo', 'viento'], hacer: ajedrez }, { id: 'observatorio', regiones: ['filo', 'viento'], hacer: observatorio }, { id: 'espejos', regiones: ['filo'], hacer: espejos }];
export const NOMBRES: Record<string, string> = { esgrima: 'FENCED IN', guillotina: 'HEADS UP', ajedrez: 'CHECKMATE', observatorio: 'STARGAZER', espejos: 'SMOKE AND MIRRORS' };
