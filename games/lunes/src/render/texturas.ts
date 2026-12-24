// Las dos texturas del juego, calculadas al abrir: piedra labrada y metal martillado. Se repiten sin costura.
// Rojo y verde: hacia dónde se inclina la superficie; azul: relieve (hondo, oscuro); alfa: desgaste (rayas, picaduras y cantos comidos).
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RepeatWrapping } from 'three';

const T = 512, azar = (x: number, y: number, s: number): number => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Ruido de valor que cierra cada `n` celdas. */
function nube(u: number, v: number, n: number, s: number): number { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const p = (a: number, b: number): number => azar((i + a) % n, (j + b) % n, s); return (p(0, 0) * (1 - f) + p(1, 0) * f) * (1 - g) + (p(0, 1) * (1 - f) + p(1, 1) * f) * g; }
const capas = (u: number, v: number, n: number, s: number): number => nube(u, v, n, s) * 0.5 + nube(u, v, n * 2, s + 1) * 0.27 + nube(u, v, n * 4, s + 2) * 0.15 + nube(u, v, n * 8, s + 3) * 0.08;
/** Distancias a los dos puntos más cercanos y el azar del primero. */
function celdas(u: number, v: number, n: number, s: number): [number, number, number, number, number] { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0, dx = 0, dy = 0; for (let q = -1; q < 2; q++) for (let w = -1; w < 2; w++) { const X = (i + q + n) % n, Y = (j + w + n) % n, ex = i + q + azar(X, Y, s) - x, ey = j + w + azar(X, Y, s + 9) - y, d = ex * ex + ey * ey; if (d < a) { b = a; a = d; id = azar(X, Y, s + 5); dx = ex; dy = ey; } else if (d < b) b = d; } return [Math.sqrt(a), Math.sqrt(b), id, dx, dy]; }
const paso = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function hornear(f: (u: number, v: number) => [number, number], fuerza: number, extra?: (alto: Float32Array, uso: Float32Array) => void): DataTexture {
  const alto = new Float32Array(T * T), uso = new Float32Array(T * T), d = new Uint8Array(T * T * 4); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const [h, w] = f(x / T, y / T); alto[y * T + x] = h; uso[y * T + x] = w; } extra?.(alto, uso);
  const b = (v: number): number => Math.max(0, Math.min(255, Math.round(v * 255))), at = (x: number, y: number): number => alto[((y + T) % T) * T + ((x + T) % T)];
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const i = (y * T + x) * 4; d[i] = b(0.5 + (at(x - 1, y) - at(x + 1, y)) * fuerza); d[i + 1] = b(0.5 + (at(x, y - 1) - at(x, y + 1)) * fuerza); d[i + 2] = b(at(x, y)); d[i + 3] = b(uso[y * T + x]); }
  const t = new DataTexture(d, T, T, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
}
/** Piedra a golpe de cincel: planos quebrados, grietas y poros. */
export const piedra = (): DataTexture => hornear((u, v) => {
  const m = capas(u, v, 5, 3), w = (m - 0.5) * 0.1, [a, , id, dx, dy] = celdas(u + w + 1, v + w + 1, 9, 11), [p, q] = celdas(u + w * 1.6 + 1, v - w * 1.6 + 1, 4, 23), poro = celdas(u, v, 46, 31);
  const plano = 0.5 + (dx * (id - 0.5) + dy * (azar(Math.floor(id * 997), 1, 7) - 0.5)) * 0.62, grieta = (1 - paso(0.0, 0.035, q - p)) * paso(0.42, 0.62, nube(u, v, 6, 41)), hoyo = (1 - paso(0.1, 0.3, poro[0])) * (poro[2] > 0.84 ? 0.7 : 0);
  return [0.18 + plano * 0.42 + m * 0.42 + nube(u, v, 64, 5) * 0.07 - grieta * 0.3 - hoyo * 0.16 - a * 0.04, Math.min(1, grieta + hoyo * 0.6 + paso(0.55, 0.8, m) * 0.35)];
}, 3.2);
/** Metal de yunque: cazoletas de martillo, grano y rayas sueltas. */
export const metal = (): DataTexture => hornear((u, v) => { const m = capas(u, v, 4, 61), w = (m - 0.5) * 0.05, [a, , id] = celdas(u + w + 1, v + w + 1, 13, 71); return [0.42 + a * a * 0.42 + (id - 0.5) * 0.1 + (m - 0.5) * 0.24 + nube(u, v, 90, 81) * 0.05, paso(0.56, 0.78, capas(u, v, 7, 91)) * 0.5]; }, 2.6,
  (alto, uso) => { for (let k = 0; k < 130; k++) { let x = azar(k, 1, 5) * T, y = azar(k, 2, 5) * T; const an = (azar(k, 3, 5) - 0.5) * 1.1 + (k % 3 ? 0 : 1.4), n = 20 + azar(k, 4, 5) * 110, cx = Math.cos(an), cy = Math.sin(an), h = 0.05 + azar(k, 5, 5) * 0.09; for (let i = 0; i < n; i++) { const q = ((Math.floor(y) + T * 4) % T) * T + ((Math.floor(x) + T * 4) % T), f = Math.sin((i / n) * Math.PI); alto[q] -= h * f; uso[q] = Math.min(1, uso[q] + f * 0.75); x += cx; y += cy; } } });
