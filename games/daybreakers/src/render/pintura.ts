// Texturas pintadas a cuadros: 64 × 64, 16 cuadros por metro. Cada una es una función que pinta con pocos tonos: contorno, sombra, base, luz y brillo.
// Van todas en un arreglo de capas (una sola textura para todo el castillo). La fila 0 es la de abajo.
import { DataArrayTexture, LinearMipmapLinearFilter, NearestFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace, UnsignedByteType } from 'three';

export const LADO = 64, CUADROS = 16;
type Tono = readonly string[];
/** Azar repetible de dos enteros. */
const az = (x: number, y: number, s = 0): number => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Mancha suave que empalma en los bordes: `p` cuadros por celda. */
const mancha = (x: number, y: number, p: number, s = 0): number => { const n = LADO / p, i = Math.floor(x / p), j = Math.floor(y / p), f = (x / p) % 1, g = (y / p) % 1, a = (u: number, v: number): number => az((u + n) % n, (v + n) % n, s), q = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g); return (a(i, j) * (1 - q) + a(i + 1, j) * q) * (1 - w) + (a(i, j + 1) * (1 - q) + a(i + 1, j + 1) * q) * w; };

class Lienzo {
  d = new Uint8Array(LADO * LADO * 4);
  p(x: number, y: number, c: string): void { x = ((x % LADO) + LADO) % LADO; y = ((y % LADO) + LADO) % LADO; const i = (y * LADO + x) * 4, n = parseInt(c.slice(1), 16); this.d[i] = n >> 16; this.d[i + 1] = (n >> 8) & 255; this.d[i + 2] = n & 255; this.d[i + 3] = 255; }
  llena(f: (x: number, y: number) => string): this { for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) this.p(x, y, f(x, y)); return this; }
  r(x: number, y: number, w: number, h: number, c: string): this { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, c); return this; }
  /** Bloque con canto: luz arriba y a la izquierda, sombra abajo y a la derecha, y el interior a pinceladas. Tonos: junta, sombra, base, luz, brillo. */
  bloque(x: number, y: number, w: number, h: number, t: Tono, s = 0): this {
    this.r(x, y, w, h, t[0]); for (let j = 1; j < h; j++) for (let i = 0; i < w - 1; i++) { const m = mancha(x + i, y + j, 8, s) * 0.6 + az((x + i) >> 1, (y + j) >> 1, s + 3) * 0.4, borde = j === h - 1 || i === 0, bajo = j === 1 || i === w - 2; this.p(x + i, y + j, borde ? (j === h - 1 && i < w * 0.6 && t[4] ? t[4] : t[3]) : bajo ? t[1] : m > 0.68 ? t[3] : m < 0.3 ? t[1] : t[2]); }
    return this;
  }
  /** Dibujo a mano: filas de arriba abajo; el punto no pinta. */
  dibuja(x: number, y: number, filas: readonly string[], c: Record<string, string>): this { filas.forEach((f, j) => { for (let i = 0; i < f.length; i++) if (f[i] !== '.' && c[f[i]]) this.p(x + i, y + filas.length - 1 - j, c[f[i]]); }); return this; }
}
const pinta = (f: (l: Lienzo) => void): Uint8Array => { const l = new Lienzo(); f(l); return l.d; };

/** Nube de cuadros con panza: círculos fundidos, luz arriba y sombra violeta abajo. */
function nube(l: Lienzo, cx: number, cy: number, bs: [number, number, number][], t: Tono): void {
  const dentro = (x: number, y: number): boolean => y >= cy - 1 && bs.some(([a, b, r]) => (x - cx - a) ** 2 + (y - cy - b) ** 2 <= r * r); for (let y = cy - 4; y < cy + 16; y++) for (let x = cx - 24; x < cx + 24; x++) if (dentro(x, y)) l.p(x, y, !dentro(x, y - 1) || !dentro(x, y - 2) ? t[0] : !dentro(x, y - 4) ? t[1] : !dentro(x, y + 1) ? t[3] : t[2]);
}
/** Mezcla dos colores: 0 el primero, 1 el segundo. */
const mez = (a: string, b: string, k: number): string => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), c = (d: number): number => Math.round(((x >> d) & 255) * (1 - k) + ((y >> d) & 255) * k); return `#${((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, '0')}`; };
const FRIO = '#120a2c', CALIDO = '#ffe2a0';
/** Una familia de tonos que no se separa mucho: junta, sombra, base, luz, brillo. El fondo susurra; hablan las criaturas. */
const gama = (b: string): Tono => [mez(b, FRIO, 0.42), mez(b, FRIO, 0.13), b, mez(b, CALIDO, 0.09), mez(b, CALIDO, 0.24)];
/** Pincelada: manchas anchas y ladeadas, como de brocha seca. */
const brocha = (x: number, y: number, s: number): number => mancha(x + (y >> 1), y, 16, s) * 0.6 + mancha(x + LADO - (y >> 2), y, 8, s + 1) * 0.28 + az(x >> 1, y >> 1, s + 2) * 0.12;
const tono = (t: Tono, v: number): string => (v > 0.64 ? t[3] : v < 0.4 ? t[1] : t[2]);
interface Sillar { musgo?: string; grieta?: number; hiladas?: number[]; corre?: boolean }
/** Muro de sillares: hiladas de alto distinto, juntas apenas más oscuras, una que otra piedra cambiada, grietas y musgo que chorrea. */
const sillares = (b: string, w: number, s: number, o: Sillar = {}): Uint8Array => pinta((l) => {
  const t = gama(b), H = o.hiladas ?? [16, 16, 16, 16]; let y = 0; H.forEach((h, f) => { const n = LADO / w; for (let c = 0; c < n; c++) { const x0 = c * w + (o.corre === false ? 0 : (f % 2) * (w >> 1)), k = az(c, f, s), q = gama(k > 0.78 ? mez(b, CALIDO, 0.07) : k < 0.2 ? mez(b, FRIO, 0.1) : b); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x0 + i, Y = y + j, mella = az(X >> 1, Y >> 1, s + 9) > 0.9, junta = j === 0 || i === w - 1 || ((j === 1 || i === w - 2 || j === h - 1 || i === 0) && mella); l.p(X, Y, junta ? t[0] : j === h - 1 && az(X >> 2, Y, s) > 0.35 ? q[4] : j === 1 ? q[1] : tono(q, brocha(X & 63, Y & 63, s + c + f * 3))); } } y += h; });
  for (let g = 0; g < (o.grieta ?? 0); g++) { let x = Math.floor(az(g, 1, s) * 60), y1 = 10 + Math.floor(az(g, 2, s) * 48); for (let i = 0; i < 13; i++) { l.p(x, y1, t[0]); if (i % 3 === 0) l.p(x + 1, y1, t[1]); y1--; x += az(g, i, s + 4) > 0.62 ? 1 : az(g, i, s + 4) < 0.32 ? -1 : 0; } }
  if (o.musgo) { const m = gama(o.musgo); for (let x = 0; x < LADO; x++) { const cae = Math.floor(mancha(x, 0, 8, s + 20) * 26 - 7 + az(x >> 1, 3, s) * 5); for (let j = 0; j < cae; j++) l.p(x, LADO - 1 - j, j === cae - 1 ? m[0] : tono(m, brocha(x, j, s + 6))); } }
});
/** Losas grandes y gastadas, o tierra y pasto sin juntas. */
const losas = (b: string, w: number, s: number, o: { mota?: string } = {}): Uint8Array => pinta((l) => { const t = gama(b); l.llena((x, y) => { const i = x % w, j = y % w, k = az(Math.floor(x / w), Math.floor(y / w), s), q = k > 0.7 ? gama(mez(b, CALIDO, 0.05)) : k < 0.3 ? gama(mez(b, FRIO, 0.07)) : t; return (i === 0 || j === 0) && az(x >> 1, y >> 1, s) > 0.16 ? mez(b, FRIO, 0.28) : tono(q, brocha(x, y, s)); }); if (o.mota) for (let k = 0; k < 9; k++) { const x = Math.floor(az(k, 2, s) * 60), y = Math.floor(az(k, 5, s) * 60); l.p(x, y, o.mota); l.p(x + 1, y, mez(o.mota, b, 0.5)); } });
const pasto = (b: string, s: number, flor?: string): Uint8Array => pinta((l) => { const t = gama(b); l.llena((x, y) => tono(t, brocha(x, y, s))); for (let k = 0; k < 34; k++) { const x = Math.floor(az(k, 2, s) * 62), y = Math.floor(az(k, 5, s) * 61); l.p(x, y, t[1]); l.p(x, y + 1, t[3]); l.p(x + 1, y + 2, t[4]); } if (flor) for (let k = 0; k < 5; k++) { const x = Math.floor(az(k, 9, s) * 60), y = Math.floor(az(k, 7, s) * 60); l.p(x, y, flor); l.p(x + 1, y, mez(flor, b, 0.4)); } });
const tablones = (b: string, h: number, s: number): Uint8Array => pinta((l) => { const t = gama(b); for (let y = 0; y < LADO; y += h) { const c = Math.floor(az(y, 1, s) * 4) * 16; for (let x = 0; x < LADO; x++) for (let j = 0; j < h; j++) { const u = (x - c + LADO) % LADO, veta = mancha(x, y + j * 4, 16, s + y) * 0.7 + az(x >> 3, y + j, s) * 0.3; l.p(x, y + j, j === 0 || u === 0 ? t[0] : j === h - 1 ? t[3] : tono(t, veta)); } for (const u of [3, 60]) l.p(c + u, y + (h >> 1), t[0]); } });
const metal = (b: string, s: number): Uint8Array => pinta((l) => { const t = gama(b); l.llena((x, y) => (y % 16 === 0 ? t[0] : y % 16 === 15 ? t[4] : tono(t, brocha(x, y, s)))); for (let x = 7; x < LADO; x += 16) for (let y = 8; y < LADO; y += 16) { l.r(x, y, 2, 2, t[4]).p(x + 1, y, t[0]); } });
const CIELO: Tono = ['#1f6fb8', '#2c86cc', '#3f9fdc', '#5cb6e8', '#86cef2'], NUBE: Tono = ['#6f8fc8', '#a9c4ea', '#dcebf8', '#ffffff'];

/** Orden: por región [muro, zócalo, piso, techo, pieza, viga], y después las de todos. */
const capas = (): Uint8Array[] => [
  // LA FRAGUA: ladrillo tostado, hollín y hierro
  sillares('#8a5344', 32, 11, { grieta: 2 }), sillares('#5c3a42', 32, 21, { hiladas: [32, 32] }), losas('#75503f', 32, 31), tablones('#4e3036', 16, 41), sillares('#96623f', 32, 51), metal('#6b5560', 61),
  // EL VIENTO: piedra azulada con hiedra, y pasto
  sillares('#5f7f96', 32, 71, { musgo: '#3f7a3a', grieta: 1 }), sillares('#48647c', 32, 81, { hiladas: [32, 32], musgo: '#38703a' }), pasto('#4c7c36', 91), tablones('#4a5a74', 16, 95), sillares('#8b7b6c', 16, 101, { hiladas: [8, 8, 8, 8, 8, 8, 8, 8] }), tablones('#7a5138', 16, 111),
  // EL TEMPLE: loza verdeazul, húmeda
  sillares('#35807e', 16, 121, { corre: false, grieta: 1 }), sillares('#27566c', 32, 131, { hiladas: [32, 32] }), losas('#4f8c88', 16, 141), sillares('#2b6470', 32, 145), sillares('#6b9294', 32, 151, { musgo: '#2f8a6a' }), metal('#a07048', 161),
  // EL FILO: piedra violeta de observatorio, alfombra y oro viejo
  sillares('#594684', 32, 171, { hiladas: [16, 24, 24], grieta: 1 }), sillares('#392a5c', 32, 181, { hiladas: [32, 32] }), losas('#5e3a70', 32, 191, { mota: '#c99a4a' }), sillares('#43346c', 32, 195), sillares('#75639a', 32, 201), metal('#a8803c', 211),
  // PARA TODOS: 24 pared para correr, 25 filo, 26 ventana, 27 superficie lisa que toma el color de la pieza
  pinta((l) => { const t = gama('#2f62c8'); l.llena((x, y) => (y < 3 || y > 60 ? '#e8f2ff' : tono(t, brocha(x, y, 14)))); const S = ['..w...', '.www..', 'wwwww.', 'ww.ww.', 'w...w.']; for (const [x, y] of [[5, 12], [21, 34], [37, 12], [53, 34]]) l.dibuja(x, y, S, { w: '#9cc4ff' }); }),
  pinta((l) => { const t = gama('#9aa9c0'); l.llena((x, y) => ((x + y * 2) % 64 < 4 ? '#e8f0fa' : tono(t, brocha(x, y, 15)))); }),
  pinta((l) => { l.llena((x, y) => CIELO[Math.min(4, Math.floor(y / 14))]); nube(l, 22, 24, [[-8, 0, 5], [0, 3, 8], [9, 0, 6]], NUBE); for (const k of [0, 32]) l.r(k, 0, 3, 64, '#54433f').r(0, k, 64, 3, '#54433f').r(k + 3, 0, 1, 64, '#2c2234').r(0, k + 3, 64, 1, '#2c2234'); }),
  pinta((l) => l.llena((x, y) => { const v = brocha(x, y, 16); return v > 0.64 ? '#ffffff' : v > 0.4 ? '#ececec' : '#cfcfdc'; })),
  // Variantes que rompen la repetición: 28 a 31 muros, 32 a 35 pisos
  sillares('#845042', 32, 13, { grieta: 4 }), sillares('#5f7f96', 32, 73, { musgo: '#457f38', grieta: 3 }), sillares('#357c7c', 16, 123, { corre: false, musgo: '#2b7a5c' }), sillares('#554380', 32, 173, { hiladas: [16, 24, 24], grieta: 3 }), losas('#704c3d', 32, 37), pasto('#487634', 97, '#e8d45a'), losas('#4b8784', 16, 147), losas('#5a376c', 32, 197, { mota: '#c99a4a' }),
];
let hecha: DataArrayTexture | null = null;
export function pinturas(): DataArrayTexture {
  if (hecha) return hecha; const c = capas(), d = new Uint8Array(LADO * LADO * 4 * c.length); c.forEach((x, i) => d.set(x, i * LADO * LADO * 4)); const t = new DataArrayTexture(d, LADO, LADO, c.length);
  t.format = RGBAFormat; t.type = UnsignedByteType; t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = NearestFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return (hecha = t);
}
/** Una capa como lienzo, para usarla de fondo en los menús. */
export function capaEnLienzo(i: number): HTMLCanvasElement { const t = pinturas(), c = document.createElement('canvas'); c.width = c.height = LADO; const x = c.getContext('2d')!, m = x.createImageData(LADO, LADO), d = t.image.data as Uint8Array; for (let y = 0; y < LADO; y++) m.data.set(d.subarray((i * LADO + LADO - 1 - y) * LADO * 4, (i * LADO + LADO - y) * LADO * 4), y * LADO * 4); x.putImageData(m, 0, 0); return c; }
