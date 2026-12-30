// Colisión propia: cápsula y rayos contra cajas orientadas y cascos convexos, con rejilla espacial.
// Todo se resuelve por distancia mínima segmento-sólido; el que mueve subdivide el paso para no atravesar nada.
import { cruz, largo, lim, mas, por, punto, resta, unidad, v3, type V3 } from './vec.ts';

export type Mat = 'muro' | 'piso' | 'pieza' | 'viga' | 'reja' | 'correr' | 'fragil' | 'prensa' | 'puerta' | 'invisible' | /** El cuerpo de un adorno o un mueble: lo dibuja quien lo viste. */ 'bulto';
export interface Casco { v: V3[]; tri: [number, number, number][]; pl: { n: V3; d: number }[] }
export interface Solido {
  id: number; mat: Mat; tramo: number; on: boolean;
  /** Centro, ejes y medias medidas de la caja orientada. */
  c: V3; ejes: [V3, V3, V3]; h: V3;
  casco?: Casco;
  /** Caja envolvente fija, incluido todo el recorrido si se mueve. */
  min: V3; max: V3;
  vel: V3; movil: boolean; sello: number;
}
export interface Contacto { n: V3; d: number; s: Solido; p: V3 }
export interface Golpe { t: number; n: V3; s: Solido; p: V3 }

/** Arma un casco convexo desde sus vértices: prueba cada terna y se queda con las caras de afuera. */
export function hacerCasco(v: V3[]): Casco {
  const c = por(v.reduce((a, b) => mas(a, b, 1), v3()), 1 / v.length), tri: Casco['tri'] = [], pl: Casco['pl'] = [];
  const N = v.length; // con números sueltos y no con vectores: son miles de ternas por pieza y esto corre al cargar y al brotar el castillo sin fin
  for (let i = 0; i < N; i++) { const a = v[i]; for (let j = i + 1; j < N; j++) { const b = v[j], ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z; terna: for (let k = j + 1; k < N; k++) {
    const e = v[k], wx = e.x - a.x, wy = e.y - a.y, wz = e.z - a.z; let x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; const l = Math.sqrt(x * x + y * y + z * z); if (l < 1e-7) continue;
    x /= l; y /= l; z /= l; let d = x * a.x + y * a.y + z * a.z; if (x * c.x + y * c.y + z * c.z > d) { x = -x; y = -y; z = -z; d = -d; }
    for (let q = 0; q < N; q++) { const p = v[q]; if (x * p.x + y * p.y + z * p.z > d + 1e-5) continue terna; }
    for (const q of pl) if (q.n.x * x + q.n.y * y + q.n.z * z > 0.99999 && Math.abs(q.d - d) < 1e-4) continue terna;
    pl.push({ n: v3(x, y, z), d });
  } } }
  for (const q of pl) { // abanico ordenado por cara
    const cara = v.map((p, i) => ({ p, i })).filter((o) => Math.abs(punto(q.n, o.p) - q.d) < 1e-4);
    const m = por(cara.reduce((a, b) => mas(a, b.p, 1), v3()), 1 / cara.length), e1 = unidad(resta(cara[0].p, m)), e2 = cruz(q.n, e1);
    const ang = (p: V3): number => Math.atan2(punto(resta(p, m), e2), punto(resta(p, m), e1));
    cara.sort((a, b) => ang(a.p) - ang(b.p));
    for (let i = 1; i + 1 < cara.length; i++) tri.push([cara[0].i, cara[i].i, cara[i + 1].i]);
  }
  return { v, tri, pl };
}

/** Punto del triángulo más cercano a p (Ericson). */
function enTriangulo(p: V3, a: V3, b: V3, c: V3): V3 {
  const ab = resta(b, a), ac = resta(c, a), ap = resta(p, a), d1 = punto(ab, ap), d2 = punto(ac, ap);
  if (d1 <= 0 && d2 <= 0) return a;
  const bp = resta(p, b), d3 = punto(ab, bp), d4 = punto(ac, bp); if (d3 >= 0 && d4 <= d3) return b;
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return mas(a, ab, d1 / (d1 - d3));
  const cp = resta(p, c), d5 = punto(ab, cp), d6 = punto(ac, cp); if (d6 >= 0 && d5 <= d6) return c;
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return mas(a, ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return mas(b, resta(c, b), (d4 - d3) / (d4 - d3 + (d5 - d6)));
  const k = 1 / (va + vb + vc); return mas(mas(a, ab, vb * k), ac, vc * k);
}
/** Distancia de un punto a un casco: afuera, positiva con su punto más cercano; adentro, negativa. */
function puntoCasco(p: V3, k: Casco): { d: number; q: V3; n: V3 } {
  let dentro = -Infinity, np = k.pl[0].n;
  for (const f of k.pl) { const d = punto(f.n, p) - f.d; if (d > dentro) { dentro = d; np = f.n; } }
  if (dentro <= 0) return { d: dentro, q: mas(p, np, -dentro), n: np };
  let mejor = Infinity, q = p;
  for (const [i, j, l] of k.tri) { const t = enTriangulo(p, k.v[i], k.v[j], k.v[l]), r = resta(p, t), d = r.x * r.x + r.y * r.y + r.z * r.z; if (d < mejor) { mejor = d; q = t; } }
  const d = Math.sqrt(mejor); return { d, q, n: d > 1e-6 ? por(resta(p, q), 1 / d) : np };
}

const LX = [0, 0, 0], LD = [0, 0, 0];
/** Distancia mínima entre el segmento a-b y un sólido, con su normal hacia el segmento. */
export function segmentoSolido(a: V3, b: V3, s: Solido): Contacto {
  if (s.casco) { // la distancia a un convexo es convexa sobre el segmento: búsqueda ternaria
    let t0 = 0, t1 = 1; const en = (t: number) => puntoCasco(mas(a, resta(b, a), t), s.casco!);
    for (let i = 0; i < 22; i++) { const u = t0 + (t1 - t0) / 3, w = t1 - (t1 - t0) / 3; if (en(u).d <= en(w).d) t1 = w; else t0 = u; }
    const r = en((t0 + t1) / 2); return { n: r.n, d: r.d, s, p: r.q };
  }
  const o = resta(a, s.c), u = resta(b, a), hh = [s.h.x, s.h.y, s.h.z];
  for (let i = 0; i < 3; i++) { LX[i] = punto(o, s.ejes[i]); LD[i] = punto(u, s.ejes[i]); }
  // la derivada de la distancia al cuadrado es monótona: bisección
  const der = (t: number): number => { let g = 0; for (let i = 0; i < 3; i++) { const x = LX[i] + LD[i] * t, e = x > hh[i] ? x - hh[i] : x < -hh[i] ? x + hh[i] : 0; g += e * LD[i]; } return g; };
  let t = 0;
  if (der(0) < 0) { if (der(1) <= 0) t = 1; else { let p = 0, q = 1; for (let i = 0; i < 26; i++) { t = (p + q) / 2; if (der(t) < 0) p = t; else q = t; } } }
  let dx = 0, afuera = false; const q = [0, 0, 0], e = [0, 0, 0];
  for (let i = 0; i < 3; i++) { const x = LX[i] + LD[i] * t; q[i] = lim(x, -hh[i], hh[i]); e[i] = x - q[i]; dx += e[i] * e[i]; if (e[i]) afuera = true; }
  let n: V3, d: number;
  if (afuera && dx > 1e-14) { d = Math.sqrt(dx); n = v3(); for (let i = 0; i < 3; i++) n = mas(n, s.ejes[i], e[i] / d); }
  else { // el eje de la cápsula quedó adentro: salir por la cara que menos mueve a todo el segmento
    let m = Infinity, k = 0, sg = 1;
    for (let i = 0; i < 3; i++) for (const g of [1, -1]) { const r = hh[i] - Math.min(g * LX[i], g * (LX[i] + LD[i])); if (r < m) { m = r; k = i; sg = g; } }
    d = -m; n = por(s.ejes[k], sg);
  }
  let p = s.c; for (let i = 0; i < 3; i++) p = mas(p, s.ejes[i], q[i]);
  return { n, d, s, p };
}

const CELDA = 7, clave = (x: number, y: number, z: number): number => ((x + 65536) * 131072 + (y + 65536)) * 131072 + (z + 65536);
export class Mundo {
  solidos: Solido[] = [];
  private rejilla = new Map<number, Solido[]>();
  private sello = 0;
  agregar(d: { c: V3; ejes: [V3, V3, V3]; h: V3; mat: Mat; tramo: number; casco?: V3[]; recorrido?: V3 }): Solido {
    const min = v3(1e9, 1e9, 1e9), max = v3(-1e9, -1e9, -1e9), casco = d.casco && hacerCasco(d.casco);
    const toma = (p: V3): void => { min.x = Math.min(min.x, p.x); min.y = Math.min(min.y, p.y); min.z = Math.min(min.z, p.z); max.x = Math.max(max.x, p.x); max.y = Math.max(max.y, p.y); max.z = Math.max(max.z, p.z); };
    if (d.casco) d.casco.forEach(toma);
    else for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { const p = mas(mas(mas(d.c, d.ejes[0], d.h.x * i), d.ejes[1], d.h.y * j), d.ejes[2], d.h.z * k); toma(p); if (d.recorrido) toma(mas(p, d.recorrido, 1)); }
    const s: Solido = { id: this.solidos.length, mat: d.mat, tramo: d.tramo, on: true, c: { ...d.c }, ejes: d.ejes, h: d.h, casco, min, max, vel: v3(), movil: !!d.recorrido, sello: 0 };
    this.solidos.push(s);
    const g = 0.7, f = (x: number): number => Math.floor(x / CELDA);
    for (let x = f(min.x - g); x <= f(max.x + g); x++) for (let y = f(min.y - g); y <= f(max.y + g); y++) for (let z = f(min.z - g); z <= f(max.z + g); z++) { const k = clave(x, y, z), l = this.rejilla.get(k); if (l) l.push(s); else this.rejilla.set(k, [s]); }
    return s;
  }
  /** Suelta los sólidos de tramos que ya no existen: así el castillo infinito no crece en memoria. */
  podar(fuera: ReadonlySet<number>): void { this.solidos = this.solidos.filter((s) => !fuera.has(s.tramo)); for (const [k, l] of this.rejilla) { const q = l.filter((s) => !fuera.has(s.tramo)); if (!q.length) this.rejilla.delete(k); else if (q.length < l.length) this.rejilla.set(k, q); } }
  get celdas(): number { return this.rejilla.size; }
  /** Sólidos encendidos cuya envolvente toca la caja a-b. */
  cerca(a: V3, b: V3, sal: Solido[] = []): Solido[] {
    sal.length = 0; const m = ++this.sello, f = (x: number): number => Math.floor(x / CELDA);
    for (let x = f(a.x); x <= f(b.x); x++) for (let y = f(a.y); y <= f(b.y); y++) for (let z = f(a.z); z <= f(b.z); z++) {
      const l = this.rejilla.get(clave(x, y, z)); if (!l) continue;
      for (const s of l) { if (s.sello === m || !s.on) continue; s.sello = m; if (s.max.x >= a.x && s.min.x <= b.x && s.max.y >= a.y && s.min.y <= b.y && s.max.z >= a.z && s.min.z <= b.z) sal.push(s); }
    }
    return sal;
  }
  /** Primer golpe de un rayo (d unitario). `radio` engorda los sólidos, para barridos aproximados. */
  rayo(o: V3, d: V3, tope: number, radio = 0): Golpe | null {
    const m = ++this.sello; let mejor: Golpe | null = null, lim2 = tope;
    let cx = Math.floor(o.x / CELDA), cy = Math.floor(o.y / CELDA), cz = Math.floor(o.z / CELDA);
    const sx = d.x > 0 ? 1 : -1, sy = d.y > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1;
    const inv = (x: number): number => (Math.abs(x) < 1e-12 ? 1e12 : 1 / Math.abs(x)), dx = inv(d.x) * CELDA, dy = inv(d.y) * CELDA, dz = inv(d.z) * CELDA;
    const pri = (p: number, c: number, s: number, i: number): number => (s > 0 ? (c + 1) * CELDA - p : p - c * CELDA) * i;
    let tx = pri(o.x, cx, sx, inv(d.x)), ty = pri(o.y, cy, sy, inv(d.y)), tz = pri(o.z, cz, sz, inv(d.z)), t = 0;
    while (t <= lim2) {
      const l = this.rejilla.get(clave(cx, cy, cz));
      if (l) for (const s of l) { if (s.sello === m || !s.on) continue; s.sello = m; const g = rayoSolido(o, d, s, radio); if (g && g.t <= lim2) { mejor = g; lim2 = g.t; } }
      if (tx <= ty && tx <= tz) { t = tx; tx += dx; cx += sx; } else if (ty <= tz) { t = ty; ty += dy; cy += sy; } else { t = tz; tz += dz; cz += sz; }
    }
    return mejor;
  }
  /** ¿Se ven los dos puntos? */
  libre(a: V3, b: V3): boolean { const r = resta(b, a), l = largo(r); return l < 1e-4 || !this.rayo(a, por(r, 1 / l), l - 0.05); }
}

function rayoSolido(o: V3, d: V3, s: Solido, r: number): Golpe | null {
  let t0 = 0, t1 = Infinity, n: V3 | null = null;
  const plano = (nn: V3, dd: number): boolean => { // n·x <= dd
    const a = punto(nn, d), b = dd - punto(nn, o);
    if (Math.abs(a) < 1e-12) return b >= 0;
    const t = b / a; if (a < 0) { if (t > t0) { t0 = t; n = nn; } } else if (t < t1) t1 = t;
    return t0 <= t1;
  };
  if (s.casco) { for (const f of s.casco.pl) if (!plano(f.n, f.d + r)) return null; }
  else { const h = [s.h.x, s.h.y, s.h.z]; for (let i = 0; i < 3; i++) { const e = s.ejes[i], k = punto(e, s.c); if (!plano(e, k + h[i] + r) || !plano(por(e, -1), h[i] + r - k)) return null; } }
  if (!n) return null; // empezó adentro
  return { t: t0, n, s, p: mas(o, d, t0) };
}

const cerca: Solido[] = [];
export interface Capsula { pos: V3; vel: V3; radio: number; alto: number }
const PISO = 0.69;
/** Saca a la cápsula de todo lo que toca. Los pisos empujan en vertical, así nadie resbala parado en una rampa. */
export function despenetrar(m: Mundo, c: Capsula, sal: Contacto[], corrige: boolean): void {
  const r = c.radio, g = r + 0.05;
  m.cerca(v3(c.pos.x - g, c.pos.y - 0.05, c.pos.z - g), v3(c.pos.x + g, c.pos.y + c.alto + 0.05, c.pos.z + g), cerca);
  for (let k = 0; k < 5; k++) {
    let peor: Contacto | null = null;
    for (const s of cerca) {
      const q = segmentoSolido(v3(c.pos.x, c.pos.y + r, c.pos.z), v3(c.pos.x, c.pos.y + c.alto - r, c.pos.z), s);
      if (q.d < r - 1e-5 && (!peor || q.d < peor.d)) peor = q;
    }
    if (!peor) return;
    const h = r - peor.d;
    if (peor.s.movil && peor.d < 0) { const o = v3(c.pos.x, c.pos.y + c.alto / 2, c.pos.z), va = mas(o, peor.n, h); if (!m.libre(o, va)) { cerca.splice(cerca.indexOf(peor.s), 1); sal.push(peor); continue; } } // una prensa que cae encima no saca a nadie a través de un muro: de eso se ocupa el peligro
    if (peor.n.y > PISO && peor.d > 0) c.pos.y += h / peor.n.y; else c.pos = mas(c.pos, peor.n, h);
    if (corrige) { const vn = punto(c.vel, peor.n) - punto(peor.s.vel, peor.n); if (vn < 0) c.vel = mas(c.vel, peor.n, -vn); }
    sal.push(peor);
  }
}
/** Mueve la cápsula un paso completo, en trozos menores que medio radio: a ninguna velocidad atraviesa una pared. */
export function mover(m: Mundo, c: Capsula, dt: number, sal: Contacto[]): void {
  const n = Math.max(1, Math.ceil((largo(c.vel) * dt) / (c.radio * 0.5)));
  for (let i = 0; i < n; i++) { c.pos = mas(c.pos, c.vel, dt / n); despenetrar(m, c, sal, true); }
}
/** Lleva la cápsula hasta `a` en trozos chicos y chocando en el camino: para lo que mueve el cuerpo por su cuenta (rieles, barras, prensas), que si no aparecería del otro lado de un muro. */
export function llevarA(m: Mundo, c: Capsula, a: V3, sal: Contacto[]): void { const v = c.vel; c.vel = resta(a, c.pos); const n = Math.max(1, Math.ceil(largo(c.vel) / (c.radio * 0.5))); for (let i = 0; i < n; i++) { c.pos = mas(c.pos, c.vel, 1 / n); despenetrar(m, c, sal, true); } c.vel = v; }
/** ¿Cabe la cápsula ahí sin tocar nada? */
export function cabe(m: Mundo, pos: V3, radio: number, alto: number): boolean {
  m.cerca(v3(pos.x - radio, pos.y, pos.z - radio), v3(pos.x + radio, pos.y + alto, pos.z + radio), cerca);
  return !cerca.some((s) => segmentoSolido(v3(pos.x, pos.y + radio, pos.z), v3(pos.x, pos.y + alto - radio, pos.z), s).d < radio - 0.02);
}
