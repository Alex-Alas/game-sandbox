// Utilidades chicas del estilo «pintado»: azar con semilla (para que todo salga igual en cada captura) y mezclas de color.
export const rng = (semilla: number) => () => {
  semilla |= 0; semilla = semilla + 0x6D2B79F5 | 0;
  let t = Math.imul(semilla ^ semilla >>> 15, 1 | semilla);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export type Rgb = [number, number, number];
export const hexRgb = (h: string): Rgb => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const rgba = (c: Rgb, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const mezcla = (a: Rgb, b: Rgb, k: number): Rgb => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const escala = (c: Rgb, k: number): Rgb => [clamp(c[0] * k, 0, 255), clamp(c[1] * k, 0, 255), clamp(c[2] * k, 0, 255)];

// El teléfono (pantalla chica o toque): modo barato (sombra más chica, sin grano, menos luces)
export const esBarato = () => {
  try { return Math.min(innerWidth, innerHeight) < 520 || matchMedia('(pointer: coarse)').matches; } catch { return false; }
};
