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
const CHILE = ['....gg..', '...g....', '..ggg...', '..rrr...', '..rlr...', '..rrrr..', '...rlr..', '...rrr..', '....rrr.', '.....rr.'], HUEVO = ['...www....', '.wwwwwww..', 'wwwyyywww.', 'wwyyLyyww.', 'wwyyyyyww.', '.wwyyywwww', '..wwwwwww.', '....www...'];
const PATO = ['...yyy....', '..ykyyy...', 'oooyyyy...', '..yyyy...y', '..yyyyyyyy', '.yyyyyyyyy', '.yysssyyy.', '..yyyyyy..'], SOLITO = ['....o....', '.o..o..o.', '..ooooo..', '..okoko..', 'ooooooooo', '..okkko..', '..ooooo..', '.o..o..o.', '....o....'];
const FLOR = ['.w.', 'wyw', '.w.'];

/** Muro de azulejos grandes, con o sin dibujos sueltos. */
const azulejos = (t: Tono, w: number, h: number, s: number, extra?: (l: Lienzo) => void): Uint8Array => pinta((l) => { for (let y = 0; y < LADO; y += h) for (let x = 0; x < LADO; x += w) l.bloque(x, y, w, h, t, s + ((x * 7 + y * 13) % 5)); extra?.(l); });
const ladrillos = (t: Tono, w: number, h: number, s: number): Uint8Array => pinta((l) => { for (let y = 0; y < LADO; y += h) for (let x = 0; x < LADO; x += w) l.bloque(x + ((y / h) % 2) * (w / 2), y, w, h, t, s + ((x * 3 + y) % 7)); });
const damero = (a: Tono, b: Tono, w: number, s: number, extra?: (l: Lienzo) => void): Uint8Array => pinta((l) => { for (let y = 0; y < LADO; y += w) for (let x = 0; x < LADO; x += w) l.bloque(x, y, w, w, ((x + y) / w) % 2 ? b : a, s + x + y); extra?.(l); });
const tablas = (t: Tono, h: number, s: number): Uint8Array => pinta((l) => { for (let y = 0; y < LADO; y += h) { const c = Math.floor(az(y, 1, s) * 4) * 16; for (let x = 0; x < LADO; x++) for (let j = 0; j < h; j++) { const v = mancha(x, y + j * 3, 16, s + y) + az(x >> 3, y + j, s) * 0.35, u = (x - c + LADO) % LADO; l.p(x, y + j, j === 0 || u === 0 ? t[0] : j === h - 1 ? t[4] : j === 1 ? t[1] : v > 0.86 ? t[3] : v < 0.42 ? t[1] : t[2]); } for (const u of [3, 60]) l.p(c + u, y + (h >> 1), t[0]); } });

const CREMA: Tono = ['#c98235', '#f0c078', '#ffe3a3', '#fff0c4', '#fffbe6'], ROJO: Tono = ['#8e1f36', '#c8343f', '#ee5144', '#ff7a55', '#ffb07c'], BLANCO: Tono = ['#c9a48c', '#ead2b4', '#fff3da', '#ffffff', '#ffffff'], MADERA: Tono = ['#5e2a26', '#8f4527', '#b9642f', '#d9853d', '#f2ad5a'];
const CIELO: Tono = ['#3f9be8', '#55b3f7', '#6cc8ff', '#8ad8ff', '#a9e6ff'], NUBE: Tono = ['#a9b7f2', '#d3e2ff', '#ffffff', '#ffffff'], PASTO: Tono = ['#1f7a45', '#2f9c48', '#4fbf4a', '#7fd94f', '#b8ef62'], PASTO2: Tono = ['#1f7a45', '#3aab49', '#66cc4b', '#94e354', '#c9f56e'], TEJA: Tono = ['#7a2b3c', '#b8483a', '#e0703a', '#f79349', '#ffbe6b'];
const AQUA: Tono = ['#e9fff7', '#4fc3bd', '#72dccd', '#9beedd', '#d6fff2'], ROSA: Tono = ['#fff0f4', '#e8629b', '#ff86b4', '#ffabc8', '#ffd6e4'], AZUL: Tono = ['#1d3f8f', '#2b5cc4', '#3f7de6', '#64a2ff', '#a5cdff'], LOZA: Tono = ['#8fb6d9', '#cfe4f2', '#f4fbff', '#ffffff', '#ffffff'];
const UVA: Tono = ['#3f1f73', '#6a36a8', '#7f45c2', '#975cd8', '#b981ee'], CAOBA: Tono = ['#3d1230', '#702338', '#96363c', '#b9513f', '#dd7a4c'], CARTON: Tono = ['#7d4a2c', '#b87b45', '#d99c5b', '#efb974', '#ffd896'], PANEL: Tono = ['#a08fc9', '#cfc2e8', '#e9e0f7', '#f7f2ff', '#ffffff'];

/** Orden: por región [muro, zócalo, piso, techo, pieza, viga], y después las de todos. */
const capas = (): Uint8Array[] => [
  // LA COCINA
  azulejos(CREMA, 16, 16, 11, (l) => { l.dibuja(20, 35, CHILE, { g: '#3aa04a', r: '#e0383a', l: '#ff8a66' }).dibuja(51, 4, HUEVO, { w: '#ffffff', y: '#ffb01f', L: '#ffe27a' }); }),
  damero(ROJO, BLANCO, 8, 21), damero(ROJO, BLANCO, 32, 31), tablas(MADERA, 16, 41),
  pinta((l) => { for (const [x, y] of [[0, 0], [32, 0], [0, 32], [32, 32]]) { l.bloque(x, y, 32, 32, MADERA, x + y); for (let k = 0; k < 3; k++) l.bloque(x + 4, y + 4 + k * 8, 24, 8, [MADERA[0], MADERA[1], MADERA[3], MADERA[4], '#ffcf85'], k + x); for (const [a, b] of [[1, 1], [29, 1], [1, 29], [29, 29]]) l.p(x + a, y + b, '#ffe0a0'); } }),
  azulejos(['#0f5a63', '#1b8a86', '#2bb3a3', '#5fd6bd', '#a8f2da'], 32, 16, 51),
  // EL TRÁFICO
  pinta((l) => { l.llena((x, y) => CIELO[Math.min(4, Math.max(0, Math.floor(mancha(x, y, 16, 3) * 2.2 + 1.2)))]); nube(l, 18, 8, [[-9, 1, 5], [0, 3, 8], [9, 1, 6]], NUBE); nube(l, 48, 38, [[-7, 0, 4], [0, 2, 6], [8, 1, 5]], NUBE); }),
  pinta((l) => { l.llena((x, y) => { const m = mancha(x, y, 8, 5) * 0.55 + az(x >> 1, y >> 1, 9) * 0.45; return m > 0.72 ? PASTO[3] : m > 0.45 ? PASTO[2] : m > 0.26 ? PASTO[1] : PASTO[0]; }); for (const [x, y, c] of [[6, 7, '#ff7ab0'], [22, 18, '#ffe04f'], [38, 5, '#ffffff'], [52, 22, '#ff7ab0'], [14, 40, '#ffffff'], [30, 52, '#ff7ab0'], [48, 46, '#ffe04f'], [60, 58, '#ffffff']] as const) l.dibuja(x, y, FLOR, { w: c, y: '#ff9d2e' }); }),
  damero(PASTO, PASTO2, 32, 61, (l) => { for (let k = 0; k < 26; k++) { const x = Math.floor(az(k, 2, 7) * 60), y = Math.floor(az(k, 5, 7) * 60); l.p(x, y, PASTO[0]); l.p(x, y + 1, PASTO[4]); l.p(x + 2, y, PASTO[0]); l.p(x + 2, y + 1, PASTO[3]); } }),
  pinta((l) => { l.llena((x, y) => (mancha(x, y, 16, 8) > 0.5 ? '#3a86dd' : '#3277cf')); nube(l, 30, 24, [[-10, 0, 5], [0, 2, 9], [10, 0, 6]], ['#6fa0ee', '#a8cdfb', '#d3e8ff', '#eaf5ff']); }),
  ladrillos(TEJA, 16, 8, 71),
  pinta((l) => l.llena((x, y) => { const d = (x + y) % 32, b = y % 32 === 0 || y % 32 === 31; return b ? '#2a2038' : d < 16 ? (d === 0 ? '#ffe98a' : az(x >> 1, y >> 1, 4) > 0.8 ? '#f0ab1c' : '#ffc72e') : d === 16 ? '#5a4a6e' : '#3a2d4f'; })),
  // LOS BAÑOS
  azulejos(AQUA, 8, 8, 81, (l) => { l.dibuja(11, 27, PATO, { y: '#ffd32e', o: '#ff8a1f', k: '#1d1030', s: '#eda81d' }); }),
  azulejos(ROSA, 16, 16, 91), damero(LOZA, AZUL, 16, 101), pinta((l) => { l.llena((x, y) => (mancha(x, y, 16, 12) > 0.5 ? '#4fc7cc' : '#46b8c4')); for (const [x, y, r] of [[12, 12, 6], [40, 22, 9], [22, 46, 8], [54, 52, 5], [58, 8, 4]]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d <= r && d > r - 1.3) l.p(x + i, y + j, '#c6fff4'); else if (d < r - 2 && i < -r * 0.3 && j > r * 0.3) l.p(x + i, y + j, '#ffffff'); } }),
  pinta((l) => { for (let y = 0; y < LADO; y += 16) for (let x = 0; x < LADO; x += 32) l.bloque(x + ((y / 16) % 2) * 16, y, 32, 16, LOZA, x + y); }), azulejos(ROSA, 64, 16, 111),
  // LA OFICINA
  pinta((l) => { l.llena((x, y) => { const f = x % 16; return f === 0 ? UVA[1] : f < 8 ? (az(x >> 1, y >> 2, 3) > 0.85 ? UVA[3] : UVA[2]) : az(x >> 1, y >> 2, 5) > 0.85 ? UVA[2] : UVA[3]; }); for (const [x, y] of [[11, 11], [43, 43], [43, 11], [11, 43]]) l.dibuja(x, y, SOLITO, { o: '#ffc53d', k: UVA[0] }); }),
  pinta((l) => { for (let x = 0; x < LADO; x += 32) { l.bloque(x, 0, 32, 32, CAOBA, x).bloque(x, 32, 32, 32, CAOBA, x + 1); for (const y of [0, 32]) l.bloque(x + 5, y + 5, 22, 22, [CAOBA[4], CAOBA[1], CAOBA[2], CAOBA[3], CAOBA[0]], x + 4); } }),
  pinta((l) => l.llena((x, y) => { const u = Math.abs((x % 32) - 16) + Math.abs((y % 32) - 16), n = az(x, y, 6) > 0.72; return u < 4 ? '#ffd257' : u < 6 ? '#ff8f4d' : u === 14 || u === 15 ? '#ff8fc0' : u > 15 ? (n ? '#8e2a86' : '#7d2279') : n ? '#d83f8e' : '#c73383'; })),
  azulejos(PANEL, 32, 32, 121, (l) => { for (let k = 0; k < 90; k++) l.p(2 + Math.floor(az(k, 1, 8) * 60), 2 + Math.floor(az(k, 2, 8) * 60), PANEL[1]); }),
  pinta((l) => { for (const [x, y] of [[0, 0], [32, 0], [0, 32], [32, 32]]) { l.bloque(x, y, 32, 32, CARTON, x + y + 2).r(x + 13, y + 1, 6, 30, '#c98a4b').r(x + 13, y + 1, 1, 30, '#a5693a'); l.dibuja(x + 21, y + 4, ['.a.a.', 'aaaaa', '.a.a.', '.aaa.'], { a: '#7d4a2c' }); } }), azulejos(['#8a5216', '#d18a1d', '#f7bb2f', '#ffd95c', '#fff3ae'], 32, 16, 131),
  // PARA TODOS: 24 pared para correr, 25 filo, 26 ventana, 27 superficie lisa que toma el color de la pieza
  pinta((l) => { l.llena((x, y) => (y % 64 < 3 || y % 64 > 60 ? '#ffffff' : (x >> 4) % 2 ? '#2f6df0' : '#2860de')); const S = ['.www..', 'wwwww.', 'wwwww.', 'wwwww.', '.www..', '......', '.www..', '.www..']; for (const [x, y] of [[5, 12], [21, 32], [37, 12], [53, 32]]) l.dibuja(x, y, S, { w: '#d9ecff' }); }),
  pinta((l) => l.llena((x, y) => { const m = mancha(x, y, 8, 14); return (x + y * 2) % 64 < 5 ? '#ffffff' : m > 0.6 ? '#e4eef8' : '#cbd8ea'; })),
  pinta((l) => { l.llena((x, y) => CIELO[Math.min(4, Math.floor(y / 14))]); nube(l, 22, 24, [[-8, 0, 5], [0, 3, 8], [9, 0, 6]], NUBE); for (const k of [0, 32]) l.r(k, 0, 3, 64, '#fff3da').r(0, k, 64, 3, '#fff3da').r(k + 3, 0, 1, 64, '#8e5a8a').r(0, k + 3, 64, 1, '#8e5a8a'); }),
  pinta((l) => l.llena((x, y) => { const m = mancha(x, y, 8, 15) * 0.6 + az(x >> 1, y >> 1, 16) * 0.4; return m > 0.7 ? '#ffffff' : m > 0.4 ? '#eeeeee' : m > 0.24 ? '#dcdce6' : '#c6c6da'; })),
  // Variantes que rompen la repetición: 28 a 31 muros, 32 a 35 pisos
  azulejos(CREMA, 16, 16, 13), pinta((l) => { l.llena((x, y) => CIELO[Math.min(4, Math.max(0, Math.floor(mancha(x, y, 16, 23) * 2.2 + 1.2)))]); nube(l, 34, 24, [[-14, 0, 5], [-5, 3, 8], [6, 4, 9], [15, 0, 5]], NUBE); }), azulejos(AQUA, 8, 8, 83),
  pinta((l) => l.llena((x, y) => { const f = x % 16; return f === 0 ? UVA[1] : f < 8 ? (az(x >> 1, y >> 2, 13) > 0.85 ? UVA[3] : UVA[2]) : az(x >> 1, y >> 2, 15) > 0.85 ? UVA[2] : UVA[3]; })),
  damero(ROJO, BLANCO, 32, 37, (l) => { l.dibuja(40, 8, HUEVO, { w: '#ffffff', y: '#ffb01f', L: '#ffe27a' }); }), damero(PASTO, PASTO2, 32, 67, (l) => { for (const [x, y, c] of [[8, 9, '#ffffff'], [44, 20, '#ff7ab0'], [20, 48, '#ffe04f']] as const) l.dibuja(x, y, FLOR, { w: c, y: '#ff9d2e' }); }), damero(LOZA, AZUL, 16, 107),
  pinta((l) => l.llena((x, y) => { const u = Math.abs((x % 32) - 16) + Math.abs((y % 32) - 16), n = az(x, y, 9) > 0.72; return u < 6 ? '#ff8f4d' : u === 14 || u === 15 ? '#ff8fc0' : u > 15 ? (n ? '#8e2a86' : '#7d2279') : n ? '#d83f8e' : '#c73383'; })),
];
let hecha: DataArrayTexture | null = null;
export function pinturas(): DataArrayTexture {
  if (hecha) return hecha; const c = capas(), d = new Uint8Array(LADO * LADO * 4 * c.length); c.forEach((x, i) => d.set(x, i * LADO * LADO * 4)); const t = new DataArrayTexture(d, LADO, LADO, c.length);
  t.format = RGBAFormat; t.type = UnsignedByteType; t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = NearestFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return (hecha = t);
}
/** Una capa como lienzo, para usarla de fondo en los menús. */
export function capaEnLienzo(i: number): HTMLCanvasElement { const t = pinturas(), c = document.createElement('canvas'); c.width = c.height = LADO; const x = c.getContext('2d')!, m = x.createImageData(LADO, LADO), d = t.image.data as Uint8Array; for (let y = 0; y < LADO; y++) m.data.set(d.subarray((i * LADO + LADO - 1 - y) * LADO * 4, (i * LADO + LADO - y) * LADO * 4), y * LADO * 4); x.putImageData(m, 0, 0); return c; }
