// Talla: arma mallas con caras planas y, en cada vértice, la medida de su cara. Con eso el shader dibuja el canto pulido
// de cada arista sin sumar triángulos. Todo el juego (castillo, enemigos, armas) sale de acá.
import { BufferAttribute, BufferGeometry, Color, Matrix4, ShapeUtils, Vector2, Vector3 } from 'three';
import type { Casco } from '../sim/colision.ts';
import { cruz, largo, mas, punto, resta, unidad, v3, type V3 } from '../sim/vec.ts';

/** `suave`: redondea a lo ancho (si no, facetas). `cantos`: anillos con arista viva (true = todos). `tapas`: cierra las puntas. `sombra`: oscurecido por anillo, para las hendiduras. */
export interface Vuelta { suave?: boolean; cantos?: number[] | boolean; tapas?: boolean; sombra?: number[]; abierto?: boolean }
const nula = (v: V3): boolean => v.x * v.x + v.y * v.y + v.z * v.z < 1e-12;
/** Curva Catmull-Rom por los puntos dados, con `k` pasos entre cada par. */
export function curva(ps: V3[], k = 4): V3[] {
  const o: V3[] = [], en = (i: number): V3 => ps[Math.min(ps.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < ps.length; i++) for (let q = 0; q < k; q++) { const t = q / k, [a, b, c, d] = [en(i - 1), en(i), en(i + 1), en(i + 2)], f = (e: 'x' | 'y' | 'z'): number => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t); o.push(v3(f('x'), f('y'), f('z'))); }
  o.push(ps[ps.length - 1]); return o;
}

const VACIA = new Float64Array(0);
export class Talla {
  /** Bisel de cajas y prismas: 0 los deja a escuadra. */
  bisel = 0;
  /** Vértices hechos hasta ahora y, corridos, sus dieciséis números: posición, normal, color, cara y dato. Van en tiras fijas que se duplican al llenarse: empujar de a uno era lo más caro de levantar una sala. */
  private hay = 0; private cabe = 0; private P = VACIA; private N = VACIA; private C = VACIA; private F = VACIA; private D = VACIA; private vista = -1; private vCara = VACIA; private vDato = VACIA;
  /** Lo escrito, para leerlo o retocarlo en el lugar. */
  get pos(): { length: number } { return { length: this.hay * 3 }; } get cara(): Float64Array { this.mira(); return this.vCara; } get dato(): Float64Array { this.mira(); return this.vDato; }
  private mira(): void { if (this.vista !== this.hay) { this.vista = this.hay; this.vCara = this.F.subarray(0, this.hay * 4); this.vDato = this.D.subarray(0, this.hay * 3); } }
  private agranda(): void { const n = (this.cabe = Math.max(64, this.cabe * 2)), mas = (v: Float64Array, k: number): Float64Array<ArrayBuffer> => { const o = new Float64Array(n * k); o.set(v); return o; }; this.P = mas(this.P, 3); this.N = mas(this.N, 3); this.C = mas(this.C, 3); this.F = mas(this.F, 4); this.D = mas(this.D, 3); this.vista = -1; }
  /** Datos libres por vértice (en el castillo: y inicial y final de la línea, y material). */
  extra: [number, number, number] = [0, 1, 0]; color = new Color(1, 1, 1); m: Matrix4 | null = null;
  private v = new Vector3(); private n = new Vector3();
  tinte(h: number | Color, k = 1): this { this.color = new Color(h as number).multiplyScalar(k); return this; }
  en(m: Matrix4 | null): this { this.m = m; return this; }
  /** Cuadrilátero a-b-c-d antihorario visto desde afuera. */
  /** `corrido`: el canto solo va a lo largo de a-b, para bordes hechos de muchos pedazos. */
  cuad(a: V3, b: V3, c: V3, d: V3, corrido = false): void {
    if (corrido && largo(resta(d, a)) + largo(resta(c, b)) < 1e-6) return;
    const x = cruz(resta(c, a), resta(d, b)), n = unidad(largo(x) > 1e-12 ? x : cruz(resta(b, a), resta(d, a))), w = (largo(resta(b, a)) + largo(resta(c, d))) / 2, h = (largo(resta(d, a)) + largo(resta(c, b))) / 2;
    if (corrido) { const g = h * 2; this.vert(a, n, h, 0, g, h); this.vert(b, n, h, 0, g, h); this.vert(c, n, h, h, g, h); this.vert(a, n, h, 0, g, h); this.vert(c, n, h, h, g, h); this.vert(d, n, h, h, g, h); }
    else { this.vert(a, n, 0, 0, w, h); this.vert(b, n, w, 0, w, h); this.vert(c, n, w, h, w, h); this.vert(a, n, 0, 0, w, h); this.vert(c, n, w, h, w, h); this.vert(d, n, 0, h, w, h); }
  }
  tri(a: V3, b: V3, c: V3): void { const n = unidad(cruz(resta(b, a), resta(c, a))); for (const p of [a, b, c]) this.vert(p, n, 0, 0, 0, 0); }
  /** Piel entre anillos de igual cantidad de puntos (antihorarios vistos desde la punta final). Las normales se reparten salvo en los cantos vivos. */
  anillos(r: V3[][], o: Vuelta = {}): this {
    const N = r.length, M = r[0].length, J = o.abierto ? M - 1 : M, vivo = (i: number): boolean => i === 0 || i === N - 1 || o.cantos === true || (Array.isArray(o.cantos) && o.cantos.includes(i)), tono = this.color, at = (i: number, j: number): V3 => r[i][o.abierto ? Math.min(M - 1, Math.max(0, j)) : (j + M) % M];
    const alto: number[] = [], total: number[] = []; let ini = 0, ac = 0; for (let i = 0; i + 1 < N; i++) { alto[i] = ac; let l = 0; for (let j = 0; j < M; j += Math.max(1, M >> 2)) l = Math.max(l, largo(resta(r[i + 1][j], r[i][j]))); ac += l; if (vivo(i + 1)) { for (let k = ini; k <= i; k++) total[k] = ac; ini = i + 1; ac = 0; } }
    const hay = o.cantos !== undefined && o.cantos !== false;
    const nor = (i: number, j: number, b: number, q: number): V3 => { // vértice i,j de la banda b y la faceta q
      const a = vivo(i) && i !== b ? i - 1 : i > 0 && !vivo(i) ? i - 1 : i, z = vivo(i) && i === b ? i + 1 : i < N - 1 && !vivo(i) ? i + 1 : i, dv = resta(at(z, j), at(a, j)); let du = o.suave === false ? resta(at(i, q + 1), at(i, q)) : resta(at(i, j + 1), at(i, j - 1));
      if (nula(du)) { const e = i === b ? b + 1 : b; du = o.suave === false ? resta(at(e, q + 1), at(e, q)) : resta(at(e, j + 1), at(e, j - 1)); } const n = cruz(du, dv); return nula(n) ? v3(0, 1) : unidad(n);
    };
    for (let i = 0; i + 1 < N; i++) for (let j = 0; j < J; j++) {
      const h = hay || o.suave === false ? total[i] : 0, w = o.suave === false ? Math.max(largo(resta(at(i, j + 1), at(i, j))), largo(resta(at(i + 1, j + 1), at(i + 1, j)))) : h * 2, m = o.suave === false ? 0 : h, v0 = alto[i], v1 = i + 2 < N && !vivo(i + 1) ? alto[i + 1] : total[i];
      const nn: (V3 | null)[] = [null, null, null, null], V = (a: number, b: number): void => { const c = (a - i) * 2 + b - j; /* cada quad repite dos esquinas: su normal se calcula una vez */ const s = o.sombra?.[a] ?? 1; this.color = s === 1 ? tono : tono.clone().multiplyScalar(s); this.vert(at(a, b), (nn[c] ??= nor(a, b, i, j)), o.suave === false ? (b === j ? 0 : w) : m, h ? (a === i ? v0 : v1) : 0, h ? w : 0, h); };
      if (!nula(resta(at(i, j), at(i, j + 1)))) { V(i, j); V(i, j + 1); V(i + 1, j + 1); } if (!nula(resta(at(i + 1, j), at(i + 1, j + 1)))) { V(i, j); V(i + 1, j + 1); V(i + 1, j); }
    }
    this.color = tono; if (o.tapas !== false && !o.abierto) for (const [k, s] of [[0, -1], [N - 1, 1]] as const) { let c = v3(); for (const p of r[k]) c = mas(c, p, 1 / M); if (largo(resta(r[k][0], c)) > 1e-4) for (let j = 0; j < M; j++) if (s > 0) this.tri(c, at(k, j), at(k, j + 1)); else this.tri(c, at(k, j + 1), at(k, j)); }
    return this;
  }
  /** Pieza de torno sobre el eje Y: perfil [radio, altura] de abajo hacia arriba. */
  torno(perfil: [number, number][], n = 16, o: Vuelta = {}, x = 0, y = 0, z = 0): this { return this.anillos(perfil.map(([r, h]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return v3(x + Math.sin(a) * r, y + h, z + Math.cos(a) * r); })), o); }
  /** Volumen de secciones [y, ancho/2, fondo/2, x, z]: `e` 2 es una elipse, 4 o más se cuadra. */
  cuerpo(sec: [number, number, number, number?, number?][], e = 3, n = 16, o: Vuelta = {}): this {
    const f = (c: number): number => Math.sign(c) * Math.pow(Math.abs(c), 2 / e); return this.anillos(sec.map(([y, a, b, dx = 0, dz = 0]) => Array.from({ length: n }, (_, i) => { const g = ((i + 0.5) / n) * Math.PI * 2; return v3(dx + f(Math.sin(g)) * a, y, dz + f(Math.cos(g)) * b); })), o);
  }
  /** Tubo a lo largo de unos puntos; cada radio puede ser [ancho, alto]. `arriba` orienta la sección. */
  tubo(ps: V3[], radios: (number | [number, number])[], n = 8, o: Vuelta & { arriba?: V3; e?: number; pasos?: number } = {}): this {
    const k = o.pasos ?? 4, q = ps.length > 2 && k > 1 ? curva(ps, k) : ps, L = q.length - 1, rad = (i: number): [number, number] => { const g = (i / L) * (radios.length - 1), a = Math.floor(g), f = g - a, A = radios[a], B = radios[Math.min(radios.length - 1, a + 1)], c = (v: number | [number, number], m: 0 | 1): number => (typeof v === 'number' ? v : v[m]); return [c(A, 0) + (c(B, 0) - c(A, 0)) * f, c(A, 1) + (c(B, 1) - c(A, 1)) * f]; };
    let up = o.arriba ?? v3(0, 1); const f0 = unidad(resta(q[1], q[0])); if (Math.abs(punto(up, f0)) > 0.94) up = v3(0, 0, 1); const ex = 2 / (o.e ?? 2), se = (c: number): number => Math.sign(c) * Math.pow(Math.abs(c), ex);
    return this.anillos(q.map((p, i) => { const f = unidad(resta(q[Math.min(L, i + 1)], q[Math.max(0, i - 1)])), s = unidad(cruz(up, f)), u = cruz(f, s); up = u; const [a, b] = rad(i); return Array.from({ length: n }, (_, j) => { const g = ((j + 0.5) / n) * Math.PI * 2; return mas(mas(p, s, se(Math.cos(g)) * a), u, se(Math.sin(g)) * b); }); }), o);
  }
  /** Chapa recortada: contorno [x, y] antihorario visto desde +Z, grosor y bisel. Con el bisel ancho se vuelve filo. */
  placa(c: [number, number][], g: number, bisel = g * 0.3, z = 0): this {
    const n = c.length, dent = c.map((p, i) => { const a = c[(i + n - 1) % n], b = c[(i + 1) % n], u = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, w = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1, nx = -(p[1] - a[1]) / u - (b[1] - p[1]) / w, ny = (p[0] - a[0]) / u + (b[0] - p[0]) / w, l = Math.max(0.7, nx * nx + ny * ny); return [p[0] + (nx / l) * 2 * bisel, p[1] + (ny / l) * 2 * bisel] as [number, number]; });
    const caras = ShapeUtils.triangulateShape(dent.map(([x, y]) => new Vector2(x, y)), []), h = g / 2, b = Math.min(h, bisel * 0.6);
    for (const [i, j, k] of caras) { const [A, B, C] = [dent[i], dent[j], dent[k]], dir = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0; for (const s of [1, -1]) { const q = [A, B, C].map((p) => v3(p[0], p[1], z + s * h)); if (dir === s > 0) this.tri(q[0], q[1], q[2]); else this.tri(q[0], q[2], q[1]); } }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, P = (p: [number, number], d: number): V3 => v3(p[0], p[1], z + d); this.cuad(P(c[i], h - b), P(c[j], h - b), P(dent[j], h), P(dent[i], h), true); this.cuad(P(dent[i], -h), P(dent[j], -h), P(c[j], b - h), P(c[i], b - h), true); if (h - b > 1e-3) this.cuad(P(c[i], b - h), P(c[j], b - h), P(c[j], h - b), P(c[i], h - b), true); }
    return this;
  }
  /** Rosca: aro redondo en el plano que forman `u` y `w`. Sirve de eslabón, asa o junta. */
  rosca(c: V3, u: V3, w: V3, R: number, r: number, n = 16, m = 6, est = 1): this {
    const f = unidad(cruz(u, w)), an: V3[][] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, C = Math.cos(a), S = Math.sin(a), d = unidad(mas(mas(v3(), u, C), w, S)), p = mas(mas(c, u, C * R), w, S * R * est); an.push(Array.from({ length: m }, (_, j) => { const g = -(j / m) * Math.PI * 2; return mas(mas(p, d, Math.cos(g) * r), f, Math.sin(g) * r); })); }
    return this.anillos(an, { tapas: false });
  }
  /** Cabeza de remache mirando hacia `n`. */
  remache(p: V3, n: V3, r: number): this { const s = unidad(cruz(Math.abs(n.y) > 0.9 ? v3(1) : v3(0, 1), n)), u = cruz(n, s), an = (k: number, h: number): V3[] => Array.from({ length: 5 }, (_, j) => { const g = (j / 5) * Math.PI * 2; return mas(mas(mas(p, n, h), s, Math.cos(g) * k), u, Math.sin(g) * k); }); return this.anillos([an(r, 0), an(r * 0.74, r * 0.5), an(0, r * 0.64)], { tapas: false }); }
  private vert(p: V3, n: V3, u: number, v: number, w: number, h: number): void {
    if (this.hay === this.cabe) this.agranda(); const i = this.hay++, a = i * 3, f = i * 4, { P, N, C, F, D, color: c, extra: e } = this;
    if (this.m) { const q = this.v.set(p.x, p.y, p.z).applyMatrix4(this.m), r = this.n.set(n.x, n.y, n.z).transformDirection(this.m); P[a] = q.x; P[a + 1] = q.y; P[a + 2] = q.z; N[a] = r.x; N[a + 1] = r.y; N[a + 2] = r.z; } else { P[a] = p.x; P[a + 1] = p.y; P[a + 2] = p.z; N[a] = n.x; N[a + 1] = n.y; N[a + 2] = n.z; }
    C[a] = c.r; C[a + 1] = c.g; C[a + 2] = c.b; F[f] = u; F[f + 1] = v; F[f + 2] = w; F[f + 3] = h; D[a] = e[0]; D[a + 1] = e[1]; D[a + 2] = e[2];
  }
  /** Caja orientada. */
  caja(c: V3, ejes: V3[], h: V3): this {
    let [x, y, z] = ejes; if (punto(cruz(x, y), z) < 0) x = v3(-x.x, -x.y, -x.z);
    const g = Math.min(this.bisel, h.x * 0.45, h.y * 0.45, h.z * 0.45);
    if (g > 0.004) { // las seis caras encogidas, doce chaflanes y ocho ochavas
      const q = (i: number, j: number, k: number, e: number): V3 => mas(mas(mas(c, x, i * (h.x - (e === 0 ? 0 : g))), y, j * (h.y - (e === 1 ? 0 : g))), z, k * (h.z - (e === 2 ? 0 : g)));
      for (const s of [1, -1]) { const o = (a: V3, b: V3, d: V3, f: V3): void => { if (s > 0) this.cuad(a, b, d, f); else this.cuad(b, a, f, d); }; o(q(-1, -1, s, 2), q(1, -1, s, 2), q(1, 1, s, 2), q(-1, 1, s, 2)); o(q(s, -1, 1, 0), q(s, -1, -1, 0), q(s, 1, -1, 0), q(s, 1, 1, 0)); o(q(-1, s, 1, 1), q(1, s, 1, 1), q(1, s, -1, 1), q(-1, s, -1, 1)); }
      const llano = (ps: V3[], n: V3): void => { const d = punto(cruz(resta(ps[1], ps[0]), resta(ps[2], ps[0])), n) > 0 ? ps : [...ps].reverse(); if (d.length > 3) { const u = unidad(cruz(resta(d[1], d[0]), resta(d[3], d[0]))); for (const i of [0, 1, 2, 0, 2, 3]) this.vert(d[i], u, 0, 0, 0, 0); } else this.tri(d[0], d[1], d[2]); }, dir = (i: number, j: number, k: number): V3 => mas(mas(mas(v3(), x, i), y, j), z, k);
      for (const a of [1, -1]) for (const b of [1, -1]) { llano([q(-1, a, b, 1), q(1, a, b, 1), q(1, a, b, 2), q(-1, a, b, 2)], dir(0, a, b)); llano([q(a, -1, b, 0), q(a, 1, b, 0), q(a, 1, b, 2), q(a, -1, b, 2)], dir(a, 0, b)); llano([q(a, b, -1, 0), q(a, b, 1, 0), q(a, b, 1, 1), q(a, b, -1, 1)], dir(a, b, 0)); for (const d of [1, -1]) llano([q(a, b, d, 0), q(a, b, d, 1), q(a, b, d, 2)], dir(a, b, d)); }
      return this;
    }
    const p = (i: number, j: number, k: number): V3 => mas(mas(mas(c, x, h.x * i), y, h.y * j), z, h.z * k);
    this.cuad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)); this.cuad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1));
    this.cuad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1)); this.cuad(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1));
    this.cuad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)); this.cuad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)); return this;
  }
  recta(x: number, y: number, z: number, sx: number, sy: number, sz: number): this { return this.caja(v3(x, y, z), [v3(1), v3(0, 1), v3(0, 0, 1)], v3(sx / 2, sy / 2, sz / 2)); }
  /** Prisma truncado con la base centrada en (x,y,z). */
  prisma(x: number, y: number, z: number, bx: number, bz: number, tx: number, tz: number, alto: number, dx = 0, dz = 0): this {
    const g = Math.min(this.bisel, Math.max(bx, tx) * 0.3, Math.max(bz, tz) * 0.3, alto * 0.3);
    if (g > 0.004) { // ocho lados, con las esquinas y las tapas matadas
      const an = (k: number, dentro: number): V3[] => { const a = Math.max(0.004, (bx + (tx - bx) * k) / 2 - dentro), b = Math.max(0.004, (bz + (tz - bz) * k) / 2 - dentro), c = Math.min(g, a * 0.6, b * 0.6), X = x + dx * k, Z = z + dz * k, Y = y + alto * k; return ([[-a + c, b], [a - c, b], [a, b - c], [a, -b + c], [a - c, -b], [-a + c, -b], [-a, -b + c], [-a, b - c]] as const).map(([p, q]) => v3(X + p, Y, Z + q)); }, e = g / alto; return this.anillos([an(0, g * 0.8), an(e, 0), an(1 - e, 0), an(1, g * 0.8)], { suave: false, cantos: true });
    }
    const b = (i: number, j: number): V3 => v3(x + (i * bx) / 2, y, z + (j * bz) / 2), t = (i: number, j: number): V3 => v3(x + dx + (i * tx) / 2, y + alto, z + dz + (j * tz) / 2);
    this.cuad(b(-1, 1), b(1, 1), t(1, 1), t(-1, 1)); this.cuad(b(1, -1), b(-1, -1), t(-1, -1), t(1, -1)); this.cuad(b(1, 1), b(1, -1), t(1, -1), t(1, 1)); this.cuad(b(-1, -1), b(-1, 1), t(-1, 1), t(-1, -1));
    this.cuad(t(-1, 1), t(1, 1), t(1, -1), t(-1, -1)); this.cuad(b(-1, -1), b(1, -1), b(1, 1), b(-1, 1)); return this;
  }
  casco(k: Casco): this {
    for (const f of k.pl) {
      const c = k.v.filter((p) => Math.abs(punto(f.n, p) - f.d) < 1e-3); let m = v3(); for (const p of c) m = mas(m, p, 1 / c.length); const e1 = unidad(resta(c[0], m)), e2 = cruz(f.n, e1);
      c.sort((a, b) => Math.atan2(punto(resta(a, m), e2), punto(resta(a, m), e1)) - Math.atan2(punto(resta(b, m), e2), punto(resta(b, m), e1)));
      if (c.length === 4) { const h = (i: number): number => Math.abs(resta(c[(i + 1) % 4], c[i]).y); const i = h(0) <= h(1) ? 0 : 1; this.cuad(c[i], c[(i + 1) % 4], c[(i + 2) % 4], c[(i + 3) % 4]); } else for (let i = 1; i + 1 < c.length; i++) this.tri(c[0], c[i], c[i + 1]);
    }
    return this;
  }
  /** Barra de sección cuadrada entre dos puntos. */
  barra(a: V3, b: V3, g: number, g2 = g): this { const f = unidad(resta(b, a)), s = unidad(cruz(Math.abs(f.y) > 0.95 ? v3(1) : v3(0, 1), f)), u = cruz(f, s); return this.caja(mas(a, resta(b, a), 0.5), [s, u, f], v3(g / 2, g2 / 2, largo(resta(b, a)) / 2)); }
  /** Disco facetado de eje Y con canto. */
  disco(x: number, y: number, z: number, r: number, alto: number, n: number, dientes = 0): this {
    const p = (i: number, s: number): V3 => { const a = (i / n) * Math.PI * 2, q = r + (dientes && i % 2 ? dientes : 0); return v3(x + Math.sin(a) * q, y + (s * alto) / 2, z + Math.cos(a) * q); };
    for (let i = 0; i < n; i++) { this.cuad(p(i, -1), p(i + 1, -1), p(i + 1, 1), p(i, 1)); this.tri(v3(x, y + alto / 2, z), p(i, 1), p(i + 1, 1)); this.tri(v3(x, y - alto / 2, z), p(i + 1, -1), p(i, -1)); } return this;
  }
  /** Entrega lo tallado hasta acá y queda en blanco para seguir. */
  suelta(): BufferGeometry { const g = this.geometria(); this.hay = 0; return g; }
  get vacia(): boolean { return !this.hay; }
  geometria(): BufferGeometry {
    // cada cuad llega como dos triángulos con dos vértices repetidos: se comparan con los últimos y se comparte el índice
    const { P: p, N: r, C: c, F: f, D: e } = this, L = [[p, 3], [r, 3], [c, 3], [f, 4], [e, 3]] as [Float64Array, number][], n = this.hay, idx = new Uint32Array(n), de: number[] = [];
    const igual = (a: number, b: number): boolean => { const x = a * 3, y = b * 3, s = a * 4, t = b * 4; return p[x] === p[y] && p[x + 1] === p[y + 1] && p[x + 2] === p[y + 2] && r[x] === r[y] && r[x + 1] === r[y + 1] && r[x + 2] === r[y + 2] && f[s] === f[t] && f[s + 1] === f[t + 1] && f[s + 2] === f[t + 2] && f[s + 3] === f[t + 3] && c[x] === c[y] && c[x + 1] === c[y + 1] && c[x + 2] === c[y + 2] && e[x] === e[y] && e[x + 1] === e[y + 1] && e[x + 2] === e[y + 2]; };
    for (let i = 0; i < n; i++) { let j = de.length - 1; const tope = Math.max(0, de.length - 5); while (j >= tope && !igual(de[j], i)) j--; if (j < tope) { j = de.length; de.push(i); } idx[i] = j; }
    const saca = ([v, k]: [Float64Array, number]): BufferAttribute => { const o = new Float32Array(de.length * k); for (let i = 0, w = 0; i < de.length; i++) for (let q = 0, d = de[i] * k; q < k; q++) o[w++] = v[d + q]; return new BufferAttribute(o, k); }, g = new BufferGeometry(); ['position', 'normal', 'color', 'cara', 'dato'].forEach((a, i) => { g.setAttribute(a, saca(L[i])); });
    g.setIndex(new BufferAttribute(de.length < 65536 ? new Uint16Array(idx) : idx, 1)); g.computeBoundingSphere(); return g;
  }
}
