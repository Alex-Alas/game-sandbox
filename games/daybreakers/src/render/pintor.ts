// El pintor: le da piel pintada a una criatura. Cada cara recibe su pedazo de textura a tantos cuadros por metro, y cada cuadro se pinta una sola vez:
// primero la luz de arriba y los bordes, después la mano de cada pieza (una correa, unas costillas, un ruedo roto) y al final la rampa de su material.
import { BufferAttribute, type BufferGeometry, Color, DataTexture, NearestFilter, RGBAFormat, SRGBColorSpace, UnsignedByteType } from 'three';
import type { Talla } from './talla.ts';

/** Material pintado: tonos de oscuro a claro, cuánto se mancha y para dónde corre la mancha (más grande = más estirada). */
export interface Rampa { tonos: readonly number[]; mancha?: number; corre?: [number, number, number]; /** Cuánto se marca el canto de cada cara: 1 en piedra y metal, casi nada en tela. */ canto?: number }
/** Un cuadro por pintar, en metros de su pieza. `l` es la luz de 0 a 1; `m`, el material; `a` en 0 lo recorta. */
export interface Cuadro { x: number; y: number; z: number; nx: number; ny: number; nz: number; l: number; m: string; a: number; /** Color directo, sin rampa. */ c: number | null; k: number }
export type Mano = (q: Cuadro) => void;
export interface Piel { k: number; rampas: Record<string, Rampa>; mano?: Record<string, Mano> }

const h3 = (x: number, y: number, z: number): number => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** Ruido suave en tres ejes: manchas con forma, no arena. */
export function mancha(x: number, y: number, z: number): number {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = (t: number): number => t * t * (3 - 2 * t), a = s(x - X), b = s(y - Y), c = s(z - Z); let o = 0;
  for (let i = 0; i < 8; i++) o += h3(X + (i & 1), Y + ((i >> 1) & 1), Z + (i >> 2)) * (i & 1 ? a : 1 - a) * (i & 2 ? b : 1 - b) * (i & 4 ? c : 1 - c); return o;
}
/** Elige material para lo que se talle desde acá. Los nombres se reparten en orden y viajan en el segundo dato del vértice. */
const NOMBRES: string[] = [];
export const de = (x: Talla, m: string): Talla => { let i = NOMBRES.indexOf(m); if (i < 0) i = NOMBRES.push(m) - 1; x.extra = [x.extra[0], i, 0]; return x; };
/** Dibujo de letras puesto de frente (o de costado, o de atrás): devuelve la letra que cae en este cuadro, o un espacio. */
export function calco(q: Cuadro, filas: readonly string[], cx: number, cy: number, vista: 'z' | '-z' | 'x' | '-x' = 'z', k = q.k): string {
  const n = vista === 'z' ? q.nz : vista === '-z' ? -q.nz : vista === 'x' ? q.nx : -q.nx; if (n < 0.3) return ' ';
  const u = vista === 'z' ? q.x : vista === '-z' ? -q.x : vista === 'x' ? -q.z : q.z, w = filas[0].length, i = Math.floor((u - cx) * k + w / 2), j = Math.floor((cy - q.y) * k + filas.length / 2); return filas[j]?.[i] ?? ' ';
}
/** Borde roto en dientes: cuánto sube el ruedo en este lugar. */
export const ruedo = (u: number, k: number, alto: number, ancho = 3): number => { const i = Math.floor((u * k) / ancho); return alto * (0.25 + 0.75 * h3(i, 7, 3)) * (Math.abs(((((u * k) / ancho) % 1) + 1) % 1 - 0.5) * 1.2 + 0.4); };

interface Carta { tris: number[]; n: [number, number, number]; u: [number, number, number]; v: [number, number, number]; d: number; x0: number; y0: number; w: number; h: number; X: number; Y: number; m: number; g: number; parte: string }
type T3 = [number, number, number];
const pto = (a: T3, b: T3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crz = (a: T3, b: T3): T3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uni = (a: T3): T3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Reparte las caras en una hoja, la pinta y le deja a cada geometría sus coordenadas. Cambia `partes` por copias sin índice. */
export function pintar(partes: Record<string, BufferGeometry>, piel: Piel): DataTexture { const g = pintando(partes, piel); for (;;) { const r = g.next(); if (r.done) return r.value; } }
/** Lo mismo, de a ratos. */
export function* pintando(partes: Record<string, BufferGeometry>, piel: Piel): Generator<void, DataTexture> {
  let hechos = 0;
  const { k } = piel, cartas: Carta[] = [], P: Record<string, Float32Array> = {};
  for (const parte of Object.keys(partes)) {
    const g = partes[parte].toNonIndexed(), p = g.getAttribute('position').array as Float32Array, dato = g.getAttribute('dato').array as Float32Array, nt = p.length / 9; partes[parte] = g; P[parte] = p; yield; const pt = (i: number): T3 => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], planos = new Map<string, Carta>();
    const igual = (a: number, b: number): boolean => Math.abs(p[a * 3] - p[b * 3]) + Math.abs(p[a * 3 + 1] - p[b * 3 + 1]) + Math.abs(p[a * 3 + 2] - p[b * 3 + 2]) < 1e-6;
    const nor = (t: number): T3 => { const a = pt(t * 3), b = pt(t * 3 + 1), c = pt(t * 3 + 2); return crz([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]); };
    for (let t = 0; t < nt; t++) {
      const m = dato[t * 9 + 1], tris = [t]; let n = nor(t); if (Math.hypot(...n) < 1e-10) { n = [0, 0, 1]; }
      if (t + 1 < nt && igual(t * 3, t * 3 + 3) && igual(t * 3 + 2, t * 3 + 4)) { const o = nor(t + 1); if (pto(uni(n), uni(o)) > 0.6) { n = [n[0] + o[0], n[1] + o[1], n[2] + o[2]]; tris.push(++t); } }
      n = uni(n); const d = pto(n, pt(tris[0] * 3)); if (tris.length === 1) { const c = `${n.map((e) => Math.round(e * 50)).join()},${Math.round(d * 200)},${m}`, ya = planos.get(c); if (ya) { ya.tris.push(t); continue; } }
      const u = Math.abs(n[1]) > 0.92 ? uni(crz([0, 0, n[1] > 0 ? -1 : 1], n)) : uni(crz([0, 1, 0], n)), carta: Carta = { tris, n, u, v: crz(n, u), d, x0: 0, y0: 0, w: 0, h: 0, X: 0, Y: 0, m, g: cartas.length, parte }; cartas.push(carta);
      if (tris.length === 1) planos.set(`${n.map((e) => Math.round(e * 50)).join()},${Math.round(d * 200)},${m}`, carta);
    }
  }
  for (const c of cartas) { let a = 1e9, b = 1e9, e = -1e9, f = -1e9; const p = P[c.parte]; for (const t of c.tris) for (let i = t * 3; i < t * 3 + 3; i++) { const q: T3 = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], x = pto(q, c.u) * k, y = pto(q, c.v) * k; a = Math.min(a, x); b = Math.min(b, y); e = Math.max(e, x); f = Math.max(f, y); } c.x0 = Math.floor(a + 1e-4); c.y0 = Math.floor(b + 1e-4); c.w = Math.max(1, Math.ceil(e - 1e-4) - c.x0); c.h = Math.max(1, Math.ceil(f - 1e-4) - c.y0); }
  // la hoja se llena por estantes, de la carta más alta a la más baja, con un cuadro de margen
  const orden = [...cartas].sort((a, b) => b.h - a.h); let S = 64; for (;; S *= 2) { let x = 0, y = 0, fila = 0, cabe = true; for (const c of orden) { if (x + c.w + 2 > S) { x = 0; y += fila; fila = 0; } if (c.w + 2 > S || y + c.h + 2 > S) { cabe = false; break; } c.X = x + 1; c.Y = y + 1; x += c.w + 2; fila = Math.max(fila, c.h + 2); } if (cabe || S > 4096) break; }
  const px = new Uint8Array(S * S * 4), col = new Color(), tonos = new Map<string, [number, number, number][]>(); const srgb = (h: number): [number, number, number] => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  for (const m in piel.rampas) tonos.set(m, piel.rampas[m].tonos.map(srgb)); void col;
  yield;
  for (const c of cartas) {
    if ((hechos += (c.w + 2) * (c.h + 2)) > 3000) { hechos = 0; yield; }
    const p = P[c.parte], mano = piel.mano?.[c.parte] ?? piel.mano?.['*'], veces = new Map<string, [number, number, number, number]>(), kk = (x: number, y: number): string => `${Math.round(x * 20)},${Math.round(y * 20)}`;
    for (const t of c.tris) { const q = [0, 1, 2].map((i) => { const o: T3 = [p[(t * 3 + i) * 3], p[(t * 3 + i) * 3 + 1], p[(t * 3 + i) * 3 + 2]]; return [pto(o, c.u) * k - c.x0, pto(o, c.v) * k - c.y0] as const; }); for (let i = 0; i < 3; i++) { const a = q[i], b = q[(i + 1) % 3], A = kk(...a), B = kk(...b), v = `${B}>${A}`; if (veces.has(v)) veces.delete(v); else veces.set(`${A}>${B}`, [a[0], a[1], b[0], b[1]]); } }
    const orillas = [...veces.values()].filter(([a, b, e, f]) => Math.hypot(e - a, f - b) > 1.4), grande = c.w > 3 && c.h > 3, m0 = NOMBRES[c.m] ?? 'nada';
    for (let j = -1; j <= c.h; j++) for (let i = -1; i <= c.w; i++) {
      const ii = Math.min(c.w - 1, Math.max(0, i)), jj = Math.min(c.h - 1, Math.max(0, j)), U = (c.x0 + ii + 0.5) / k, V = (c.y0 + jj + 0.5) / k, x = c.u[0] * U + c.v[0] * V + c.n[0] * c.d, y = c.u[1] * U + c.v[1] * V + c.n[1] * c.d, z = c.u[2] * U + c.v[2] * V + c.n[2] * c.d, r = piel.rampas[m0], cr = r?.corre ?? [1, 1, 1];
      let l = 0.42 + 0.44 * (c.n[0] * 0.16 + c.n[1] * 0.78 + c.n[2] * 0.34) + ((mancha((x * k) / (3.2 * cr[0]) + 40, (y * k) / (3.2 * cr[1]) + 40, (z * k) / (3.2 * cr[2]) + 40) - 0.5) * 0.7 + (mancha((x * k) / (1.5 * cr[0]) + 9, (y * k) / (1.5 * cr[1]) + 9, (z * k) / (1.5 * cr[2]) + 9) - 0.5) * 0.3) * (r?.mancha ?? 0.4);
      if (grande) for (const [a, b, e, f] of orillas) { const L = Math.hypot(e - a, f - b), nx = (f - b) / L, ny = -(e - a) / L, dd = Math.abs((ii + 0.5 - a) * nx + (jj + 0.5 - b) * ny), al = ((ii + 0.5 - a) * (e - a) + (jj + 0.5 - b) * (f - b)) / (L * L); if (dd < 1 && al > -0.05 && al < 1.05) l += (ny > 0.3 ? 0.17 : ny < -0.3 ? -0.13 : 0) * (r?.canto ?? 1); } // canto de arriba con luz, canto de abajo con sombra
      const q: Cuadro = { x, y, z, nx: c.n[0], ny: c.n[1], nz: c.n[2], l, m: m0, a: 1, c: null, k }; mano?.(q); const T = tonos.get(q.m) ?? [[255, 0, 255]], o = q.c !== null ? srgb(q.c) : T[Math.min(T.length - 1, Math.max(0, Math.floor(q.l * T.length)))], w = ((c.Y + j) * S + c.X + i) * 4; px[w] = o[0]; px[w + 1] = o[1]; px[w + 2] = o[2]; px[w + 3] = q.a > 0.5 ? 255 : 0;
    }
  }
  for (const parte of Object.keys(partes)) { const uv = new Float32Array((P[parte].length / 3) * 2); for (const c of cartas) if (c.parte === parte) for (const t of c.tris) for (let i = t * 3; i < t * 3 + 3; i++) { const q: T3 = [P[parte][i * 3], P[parte][i * 3 + 1], P[parte][i * 3 + 2]]; uv[i * 2] = (c.X + pto(q, c.u) * k - c.x0) / S; uv[i * 2 + 1] = (c.Y + pto(q, c.v) * k - c.y0) / S; } partes[parte].setAttribute('uv', new BufferAttribute(uv, 2)); }
  const tx = new DataTexture(px, S, S, RGBAFormat, UnsignedByteType); tx.colorSpace = SRGBColorSpace; tx.magFilter = tx.minFilter = NearestFilter; tx.generateMipmaps = false; tx.needsUpdate = true; return tx;
}
