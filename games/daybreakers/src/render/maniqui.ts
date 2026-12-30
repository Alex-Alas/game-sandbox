// El maniquí: arma a uno de los cinco con prendas sueltas, las pinta cuadro por cuadro igual que a las criaturas (`pintor.ts`) y las cose en tres mallas con una sola textura.
// Lo que no nombra su material se pinta con una rampa sacada de su propio color: así las armas de `rayadas.ts` entran sin tocarlas.
import { BufferAttribute, BufferGeometry, Color, DataTexture, Matrix4, NearestFilter, RGBAFormat, SRGBColorSpace, UnsignedByteType, Vector3 } from 'three';
import { de, pintando, type Cuadro, type Mano, type Rampa } from './pintor.ts';
import { LUZ } from './oficio.ts';
import { Talla } from './talla.ts';

/** Una prenda: cómo se talla, dónde va y qué mano la pinta. La mano trabaja en las medidas de la prenda, antes de ponerla en su lugar. */
export interface Prenda { g: (x: Talla) => void; m?: Matrix4; mano?: Mano; /** `cola` cuelga y llega tarde; `alma` brilla. */ va?: 'cuerpo' | 'cola' | 'alma'; dato?: number; /** Hecha de muchas caras chicas (armas, puños): cada cara lleva un solo tono de su color, sin pintarla cuadro por cuadro. */ llana?: boolean }
export interface Ropa { k: number; rampas: Record<string, Rampa>; prendas: Record<string, Prenda> }
export interface Vestido { cuerpo: BufferGeometry; cola: BufferGeometry; alma: BufferGeometry; piel: DataTexture }

const mezcla = (a: number, b: number, k: number): number => { const f = (s: number): number => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k); return (f(16) << 16) | (f(8) << 8) | f(0); };
const sube = (c: number, k: number, a: number, m: number): number => mezcla([16, 8, 0].reduce((s, b) => s | (Math.min(255, Math.round(((c >> b) & 255) * k)) << b), 0), a, m);
/** Seis tonos de un color: la sombra tira al violeta y la luz, al amarillo. */
export const rampa = (c: number, mancha = 0.2, o: Partial<Rampa> = {}): Rampa => ({ tonos: [mezcla(c, 0x140a2c, 0.8), mezcla(c, 0x2a1050, 0.55), mezcla(c, 0x3a1468, 0.26), c, sube(c, 1.3, 0xffe890, 0.14), sube(c, 1.6, 0xfffbe0, 0.3)], mancha, ...o });
const indice = (m: string): number => { const x = { extra: [0, 0, 0] } as unknown as Talla; de(x, m); return x.extra[1]; };
const NUMERO = ['position', 'normal', 'color', 'cara', 'dato', 'uv'] as const;

/** Prenda llana: guarda en `uv.x` qué tinta y qué tono le toca a cada cara, según cuánto mira hacia la luz. */
function lisa(g0: BufferGeometry, tintas: Map<number, number>): BufferGeometry {
  const g = g0.toNonIndexed(), N = g.getAttribute('normal').array, C = g.getAttribute('color').array, P = g.getAttribute('position').array, uv = new Float32Array((P.length / 3) * 2), c = new Color();
  for (let i = 0; i < P.length; i += 9) {
    const h = c.setRGB(Math.min(1, C[i]), Math.min(1, C[i + 1]), Math.min(1, C[i + 2])).getHex(), n = (k: number): number => (N[i + k] + N[i + 3 + k] + N[i + 6 + k]) / 3, l = 0.46 + 0.44 * (n(0) * 0.16 + n(1) * 0.78 + n(2) * 0.34) + Math.max(-0.12, Math.min(0.08, (P[i + 1] - 1.05) * 0.16));
    let t = tintas.get(h); if (t === undefined) tintas.set(h, (t = tintas.size)); const q = t * 6 + Math.min(5, Math.max(0, Math.floor(l * 6))); for (let j = 0; j < 3; j++) uv[(i / 3 + j) * 2] = q;
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2)); return g;
}

/** Talla, pinta y cose a uno entero, de a ratos. */
export function* vistiendo(r: Ropa, /** Qué huesos llevan cada punto de cada prenda. */ pesos?: (prenda: string, p: ArrayLike<number>) => { i: Uint16Array; w: Float32Array }): Generator<void, Vestido> {
  const partes: Record<string, BufferGeometry> = {}, llanas: Record<string, BufferGeometry> = {}, tintas = new Map<number, number>(), mano: Record<string, Mano> = {}, rampas = { ...r.rampas }, c = new Color();
  for (const [n, p] of Object.entries(r.prendas)) {
    yield;
    const x = new Talla(), m = p.m ?? new Matrix4(), i = m.clone().invert(), v = new Vector3(); x.extra = [p.dato ?? (p.va === 'alma' ? 4 : 0), -1, 0]; x.tinte(LUZ); x.en(p.m ?? null); p.g(x);
    if (p.llana) { llanas[n] = lisa(x.geometria(), tintas); continue; }
    const g = (partes[n] = x.geometria()), D = g.getAttribute('dato').array as Float32Array, C = g.getAttribute('color').array as Float32Array;
    for (let j = 0; j < D.length; j += 3) if (D[j + 1] < 0) { const h = c.setRGB(Math.min(1, C[j]), Math.min(1, C[j + 1]), Math.min(1, C[j + 2])).getHex(), k = `#${h.toString(16)}`; rampas[k] ??= rampa(h); D[j + 1] = indice(k); }
    mano[n] = (q: Cuadro): void => { // de pies a cabeza la luz sube, y la prenda se pinta en su propio marco
      if (p.va !== 'cola') q.l += Math.max(-0.12, Math.min(0.08, (q.y - 1.05) * 0.16)); if (!p.mano) return;
      if (p.m) { v.set(q.x, q.y, q.z).applyMatrix4(i); q.x = v.x; q.y = v.y; q.z = v.z; v.set(q.nx, q.ny, q.nz).transformDirection(i); q.nx = v.x; q.ny = v.y; q.nz = v.z; } p.mano(q);
    };
  }
  const hoja = yield* pintando(partes, { k: r.k, rampas, mano }), S = hoja.image.width, por = S / 2, alto = S + Math.ceil((tintas.size * 6) / por) * 2, px = new Uint8Array(S * alto * 4); px.set(hoja.image.data as Uint8Array); hoja.dispose();
  for (const [h, i] of tintas) rampa(h).tonos.forEach((t, j) => { const q = i * 6 + j, X = (q % por) * 2, Y = S + Math.floor(q / por) * 2; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) px.set([t >> 16, (t >> 8) & 255, t & 255, 255], ((Y + b) * S + X + a) * 4); }); // debajo de lo pintado, las tintas de lo liso
  for (const n in partes) { const u = partes[n].getAttribute('uv').array; for (let i = 1; i < u.length; i += 2) u[i] *= S / alto; }
  for (const n in llanas) { const u = llanas[n].getAttribute('uv').array; for (let i = 0; i < u.length; i += 2) { const q = u[i]; u[i] = ((q % por) * 2 + 1) / S; u[i + 1] = (S + Math.floor(q / por) * 2 + 1) / alto; } }
  const piel = new DataTexture(px, S, alto, RGBAFormat, UnsignedByteType); piel.colorSpace = SRGBColorSpace; piel.magFilter = piel.minFilter = NearestFilter; piel.needsUpdate = true;
  yield; const todas = { ...partes, ...llanas }, cose = (va: string): BufferGeometry => {
    const l = Object.keys(todas).filter((n) => (r.prendas[n].va ?? 'cuerpo') === va).map((n) => todas[n]), g = new BufferGeometry();
    for (const a of NUMERO) { const e = l[0].getAttribute(a).itemSize, o = new Float32Array(l.reduce((s, q) => s + q.getAttribute(a).count * e, 0)); let i = 0; for (const q of l) { const f = q.getAttribute(a).array; o.set(f, i); i += f.length; } g.setAttribute(a, new BufferAttribute(o, e)); }
    if (pesos) { const N = g.getAttribute('position').count * 4, I = new Uint16Array(N), W = new Float32Array(N); let i = 0; for (const n of Object.keys(todas)) if ((r.prendas[n].va ?? 'cuerpo') === va) { const q = pesos(n, todas[n].getAttribute('position').array); I.set(q.i, i); W.set(q.w, i); i += q.i.length; } g.setAttribute('skinIndex', new BufferAttribute(I, 4)); g.setAttribute('skinWeight', new BufferAttribute(W, 4)); } return g;
  };
  return { cuerpo: cose('cuerpo'), cola: cose('cola'), alma: cose('alma'), piel };
}
export const vestir = (r: Ropa): Vestido => { const g = vistiendo(r); for (;;) { const p = g.next(); if (p.done) return p.value; } };
