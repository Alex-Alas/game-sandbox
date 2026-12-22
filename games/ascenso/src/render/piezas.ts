// Los objetos de cada región: qué cuelga, qué se apoya y qué ocupa un muro entero. Cada pieza se talla una vez y se repite con instancias.
import type { Region } from '../sim/obra.ts';
import { v3, type V3 } from '../sim/vec.ts';
import { P } from './paleta.ts';
import type { Talla } from './talla.ts';

const HIERRO = 0x2c2e42, CLARO = 0x565b78, COBRE = 0x3f7f70, VIVO = 0x96562f, MADERA = 0x4d3b30, TAU = Math.PI * 2;
export type Sitio = 'muro' | 'pie' | 'techo' | 'gigante';
/** Dónde va, su bulto (ancho, alto, fondo) y cómo se talla. Muro y pie nacen contra la pared con +Z hacia la sala; techo cuelga hacia abajo. `m` elige el material (5 hoja, 6 ventana, 7 brasa, 8 metal). */
export interface Pieza { s: Sitio; b: [number, number, number]; f: (t: Talla, m: (k: number) => Talla) => void }

/** Rueda maciza de cara a la sala. */
const rueda = (t: Talla, y: number, z: number, r: number, g: number, n: number, dientes = 0): void => {
  const p = (i: number, s: number): V3 => { const a = (i / n) * TAU, k = r + (dientes && i % 2 ? dientes : 0); return v3(Math.sin(a) * k, y + Math.cos(a) * k, z + s * g); };
  for (let i = 0; i < n; i++) { t.cuad(p(i, 0), p(i, 1), p(i + 1, 1), p(i + 1, 0)); t.tri(v3(0, y, z + g), p(i + 1, 1), p(i, 1)); }
};
const aro = (t: Talla, y: number, z: number, r: number, g: number, n: number, rayos: number): void => {
  const p = (k: number): V3 => v3(Math.sin(k * TAU) * r, y + Math.cos(k * TAU) * r, z); for (let i = 0; i < n; i++) t.barra(p(i / n), p((i + 1) / n), g); for (let i = 0; i < rayos; i++) t.barra(v3(0, y, z), p(i / rayos), g * 0.8);
};
const cadena = (t: Talla, x: number, z: number, y0: number, y1: number): void => { t.tinte(HIERRO, 1.3); let k = 0; for (let y = y0; y < y1; y += 0.62) { k ^= 1; t.recta(x, y + 0.31, z, k ? 0.3 : 0.1, 0.7, k ? 0.1 : 0.3); } };
const cono = (t: Talla, y0: number, r0: number, y1: number, r1: number, n = 12): void => { const p = (i: number, y: number, r: number): V3 => v3(Math.sin((i / n) * TAU) * r, y, Math.cos((i / n) * TAU) * r); for (let i = 0; i < n; i++) t.cuad(p(i, y0, r0), p(i + 1, y0, r0), p(i + 1, y1, r1), p(i, y1, r1)); };
/** Hoja de espada vista de plano, con la punta al sesgo. */
const hoja = (t: Talla, x: number, y: number, z: number, w: number, l: number, abajo = false): void => {
  const s = abajo ? -1 : 1, a = w / 2; for (const d of [0.05, -0.05]) { const c = ([[-a, 0], [a, 0], [a, l - w * 1.6], [-a, l]] as const).map(([u, v]) => v3(x + u, y + v * s, z + d)); if (d * s > 0) t.cuad(c[0], c[1], c[2], c[3]); else t.cuad(c[1], c[0], c[3], c[2]); }
};

export const PIEZAS: Record<Region, Pieza[]> = {
  fragua: [
    { s: 'pie', b: [3.8, 7.4, 0.55], f: (t, m) => { // boca de horno
      m(8).tinte(HIERRO); for (const x of [-1, 1]) t.prisma(x * 1.5, 0, 0.25, 0.9, 0.54, 0.6, 0.46, 3); t.prisma(0, 3, 0.25, 3.8, 0.54, 3, 0.46, 0.7).tinte(CLARO, 0.8).prisma(0, 3.7, 0.2, 2.2, 0.4, 1.3, 0.34, 3.7);
      m(7).recta(0, 1.5, 0.06, 2.4, 3, 0.08); m(8).tinte(HIERRO, 0.7); for (const x of [-0.8, -0.27, 0.27, 0.8]) t.recta(x, 1.5, 0.28, 0.12, 3, 0.12); t.recta(0, 1.1, 0.3, 2.5, 0.14, 0.14).tinte(P.paja, 0.6).recta(0, 3.35, 0.54, 1, 0.16, 0.05); } },
    { s: 'muro', b: [4, 4.8, 0.35], f: (t, m) => { // moldes: dos coladas al rojo y una fría
      m(8).tinte(HIERRO).recta(0, 2.4, 0.1, 4, 4.8, 0.2).tinte(P.paja, 0.5); for (const y of [0.25, 4.55]) t.recta(0, y, 0.22, 3.8, 0.12, 0.06);
      for (const [x, k] of [[-1.25, 7], [0, 7], [1.25, 8]]) { m(k).tinte(0x14151f).recta(x, 2.75, 0.22, 0.36, 3.1, 0.05).recta(x, 0.8, 0.22, 0.16, 0.7, 0.05); m(8).tinte(CLARO).recta(x, 1.2, 0.24, 0.9, 0.12, 0.08); } } },
    { s: 'muro', b: [2.2, 5.6, 0.45], f: (t, m) => { // tenazas de gigante
      m(8).tinte(CLARO); for (const [s, z] of [[1, 0.2], [-1, 0.3]]) t.barra(v3(-0.75 * s, 0, z), v3(0.22 * s, 3.6, z), 0.24).barra(v3(0.22 * s, 3.6, z), v3(0.6 * s, 4.5, z), 0.3).barra(v3(0.6 * s, 4.5, z), v3(0.05 * s, 5.4, z), 0.26); t.tinte(P.paja, 0.6); rueda(t, 2.8, 0.3, 0.34, 0.12, 10); } },
    { s: 'techo', b: [3.6, 9.4, 1.8], f: (t, m) => { // martillo colgado
      m(8); for (const s of [-1, 1]) cadena(t, s * 0.9, 0, -4.4, 0); t.tinte(MADERA, 1.2).recta(0, -4.6, 0, 2.6, 0.4, 0.5).recta(0, -6.3, 0, 0.5, 3.2, 0.5).tinte(CLARO, 0.9).recta(0, -8.5, 0, 2.2, 1.6, 1.5).tinte(HIERRO); for (const s of [-1, 1]) t.recta(s * 1.4, -8.5, 0, 0.7, 1.8, 1.7); t.tinte(P.paja, 0.6).recta(0, -7.6, 0, 0.8, 0.2, 0.8); } },
    { s: 'techo', b: [2.6, 7.4, 2.6], f: (t, m) => { // crisol lleno
      m(8); for (const s of [-1, 1]) cadena(t, s, 0, -5, 0); t.tinte(HIERRO); cono(t, -7.2, 0.7, -5.2, 1.25); cono(t, -5.2, 1.25, -5, 1.35); t.tinte(P.paja, 0.55); cono(t, -6, 1.08, -5.8, 1.12); m(7); const p = (i: number): V3 => v3(Math.sin((i / 12) * TAU) * 1.2, -5.15, Math.cos((i / 12) * TAU) * 1.2); for (let i = 0; i < 12; i++) t.tri(v3(0, -5.15, 0), p(i), p(i + 1)); t.recta(0.95, -5.9, 0.82, 0.12, 1.5, 0.12); } },
    { s: 'gigante', b: [12, 5.4, 0.8], f: (t, m) => { // mazo que ocupa el muro
      m(8).tinte(MADERA, 1.3).barra(v3(-5.4, 1, 0.4), v3(2.8, 2.9, 0.4), 0.62).tinte(P.paja, 0.5).barra(v3(-3.4, 1.46, 0.4), v3(-2.9, 1.58, 0.4), 0.76).barra(v3(0.4, 2.34, 0.4), v3(0.9, 2.46, 0.4), 0.76).tinte(CLARO, 0.8).prisma(3.6, 0.6, 0.4, 2.4, 0.8, 2.4, 0.8, 4.4).tinte(HIERRO).prisma(3.6, 0, 0.4, 3, 0.8, 2.6, 0.8, 0.8).prisma(3.6, 4.6, 0.4, 2.6, 0.8, 3, 0.8, 0.8); for (const x of [-4, 1.4]) t.recta(x, x < 0 ? 0.9 : 2.1, 0.3, 0.3, 0.9, 0.7); } },
  ],
  viento: [
    { s: 'muro', b: [3.6, 7, 0.3], f: (t, m) => { // ventanas de aguja
      for (const [x, h] of [[-1.15, 5], [0, 6.6], [1.15, 5]]) { m(6).recta(x, h / 2 + 0.2, 0.04, 0.66, h, 0.06); m(8).tinte(CLARO, 1.1); for (const s of [-1, 1]) t.recta(x + s * 0.42, h / 2 + 0.2, 0.12, 0.18, h, 0.24); t.prisma(x, h + 0.2, 0.12, 1, 0.24, 0.1, 0.24, 0.6).recta(x, 0.12, 0.16, 1.05, 0.24, 0.32); } } },
    { s: 'muro', b: [4.4, 4.6, 0.4], f: (t, m) => { // rosa de los vientos
      m(8).tinte(CLARO); aro(t, 2.3, 0.15, 1.55, 0.13, 16, 0); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, l = i % 2 ? 1.5 : 2.25, g = i % 2 ? 0.16 : 0.3, S = Math.sin(a), C = Math.cos(a); t.tinte(i % 2 ? CLARO : P.paja, i % 2 ? 1 : 0.62); t.tri(v3(S * l, 2.3 + C * l, 0.2), v3(-C * g, 2.3 + S * g, 0.2), v3(0, 2.3, 0.42)); t.tri(v3(S * l, 2.3 + C * l, 0.2), v3(0, 2.3, 0.42), v3(C * g, 2.3 - S * g, 0.2)); } t.tinte(HIERRO); rueda(t, 2.3, 0.3, 0.26, 0.14, 8); } },
    { s: 'techo', b: [2.4, 6.6, 2.4], f: (t, m) => { // llamador de tubos
      m(8); cadena(t, 0, 0, -1.8, 0); t.tinte(MADERA, 1.3).disco(0, -1.9, 0, 1.05, 0.2, 14); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, l = 2.2 + ((i * 3) % 7) * 0.38; t.tinte(i % 2 ? CLARO : 0x8d95a6).recta(Math.sin(a) * 0.82, -2.2 - l / 2, Math.cos(a) * 0.82, 0.17, l, 0.17); } t.tinte(P.paja, 0.7).recta(0, -3.6, 0, 0.05, 3.2, 0.05).disco(0, -5.2, 0, 0.42, 0.08, 10); } },
    { s: 'gigante', b: [9.4, 9.4, 0.9], f: (t, m) => { // aspas
      m(8).tinte(HIERRO, 1.2); aro(t, 4.7, 0.2, 4.5, 0.26, 24, 0); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, S = Math.sin(a), C = Math.cos(a), en = (r: number, w: number, z: number): V3 => v3(S * r + C * w, 4.7 + C * r - S * w, z); t.tinte(i % 3 ? 0x6a7090 : P.paja, i % 3 ? 0.9 : 0.55); t.cuad(en(0.7, -0.25, 0.3), en(0.7, 0.25, 0.7), en(4.1, 0.9, 0.65), en(4.1, -0.9, 0.25)); } t.tinte(CLARO); rueda(t, 4.7, 0.2, 0.85, 0.65, 14); } },
  ],
  temple: [
    { s: 'muro', b: [3, 6.4, 1], f: (t, m) => { // caño con volante
      m(8).tinte(COBRE).recta(0, 3.2, 0.24, 0.5, 6.4, 0.42).tinte(VIVO); for (const y of [0.5, 3, 5.9]) t.recta(0, y, 0.26, 0.76, 0.26, 0.5); t.tinte(HIERRO, 1.2).recta(0, 3, 0.62, 0.18, 0.18, 0.5).tinte(CLARO); aro(t, 3, 0.86, 1.3, 0.16, 14, 5); } },
    { s: 'pie', b: [5, 8.6, 0.6], f: (t, m) => { // compuerta con su escala de agua
      m(8).tinte(HIERRO, 1.1); for (const s of [-1, 1]) t.recta(s * 2.15, 3.4, 0.28, 0.5, 6.8, 0.52); t.recta(0, 6.7, 0.28, 4.9, 0.6, 0.56).tinte(COBRE, 0.9).recta(0, 2.6, 0.14, 3.8, 4.4, 0.16).tinte(COBRE, 1.25); for (const y of [0.9, 2.1, 3.3, 4.5]) t.recta(0, y, 0.27, 3.8, 0.2, 0.12); t.tinte(CLARO).recta(0, 6.4, 0.3, 0.2, 4, 0.2).tinte(P.paja, 0.7); aro(t, 7.9, 0.4, 0.62, 0.11, 10, 4); for (let k = 0; k < 6; k++) t.recta(-1.72 + (k % 2) * 0.1, 0.7 + k * 0.75, 0.26, k % 2 ? 0.5 : 0.3, 0.07, 0.06); } },
    { s: 'muro', b: [3.4, 5.6, 0.6], f: (t, m) => { // manojo de caños
      m(8); for (const [x, h, c] of [[-1.1, 5.6, COBRE], [-0.3, 4.2, VIVO], [0.6, 5.6, COBRE]]) t.tinte(c).recta(x, 5.6 - h / 2, 0.24, 0.36, h, 0.34); t.tinte(VIVO).recta(0.35, 1.4, 0.24, 1.66, 0.36, 0.34).recta(1.35, 1, 0.3, 0.36, 1.1, 0.44).tinte(HIERRO, 1.3); for (const y of [2.6, 4.9]) t.recta(-0.25, y, 0.24, 2.4, 0.22, 0.46); } },
    { s: 'techo', b: [2.4, 6, 2.4], f: (t, m) => { // campana chica
      m(8); cadena(t, 0, 0, -3, 0); t.tinte(VIVO, 1.1); cono(t, -5.6, 1.15, -5.3, 1.02); cono(t, -5.3, 1.02, -4.1, 0.72); cono(t, -4.1, 0.72, -3.4, 0.5); cono(t, -3.4, 0.5, -3.1, 0.12); t.tinte(COBRE); cono(t, -4.7, 0.9, -4.55, 0.86); t.tinte(HIERRO).recta(0, -5.7, 0, 0.3, 0.5, 0.3); } },
    { s: 'techo', b: [4.2, 6.6, 0.8], f: (t, m) => { // hojas que esperan el baño
      m(8); for (const s of [-1, 1]) cadena(t, s * 1.6, 0, -2, 0); t.tinte(MADERA).recta(0, -2.2, 0, 4.2, 0.36, 0.4); for (let i = 0; i < 5; i++) { const x = -1.6 + i * 0.8; m(8).tinte(P.paja, 0.6).recta(x, -2.6, 0, 0.14, 0.5, 0.14); m(5).tinte(0xffffff); hoja(t, x, -2.8, 0, 0.36, 2.6 + (i % 2) * 0.7, true); } } },
    { s: 'gigante', b: [9.6, 9.6, 0.9], f: (t, m) => { // rueda maestra de las esclusas
      m(8).tinte(COBRE, 0.8); rueda(t, 4.8, 0.1, 4.2, 0.4, 36, 0.45); t.tinte(HIERRO); rueda(t, 4.8, 0.5, 3.4, 0.08, 24); t.tinte(VIVO, 0.9); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; t.barra(v3(Math.sin(a) * 0.6, 4.8 + Math.cos(a) * 0.6, 0.62), v3(Math.sin(a) * 3.6, 4.8 + Math.cos(a) * 3.6, 0.62), 0.5, 0.24); } t.tinte(P.paja, 0.6); rueda(t, 4.8, 0.55, 0.95, 0.35, 12); } },
  ],
  filo: [
    { s: 'pie', b: [4.4, 6.2, 0.5], f: (t, m) => { // astillero: tres hojas pulidas y una en bruto
      m(8).tinte(MADERA, 1.1); for (const y of [0.7, 3.4]) t.recta(0, y, 0.2, 4.4, 0.3, 0.4); for (const s of [-1, 1]) t.recta(s * 2.1, 1.9, 0.16, 0.24, 3.8, 0.3); for (let i = 0; i < 4; i++) { m(i === 3 ? 8 : 5).tinte(i === 3 ? 0x1b1c28 : 0xffffff); hoja(t, -1.45 + i * 0.96, 0.4, 0.44, 0.46, 5.7 - i * 0.55); } } },
    { s: 'muro', b: [4, 4, 0.6], f: (t, m) => { // muela de afilar
      m(8).tinte(0x6f6a78); rueda(t, 2, 0.1, 1.75, 0.42, 22); t.tinte(0x57525f); rueda(t, 2, 0.5, 1.25, 0.04, 22); t.tinte(HIERRO); rueda(t, 2, 0.5, 0.4, 0.12, 8); t.barra(v3(-1.9, 0.2, 0.34), v3(1.9, 0.2, 0.34), 0.3).tinte(P.paja, 0.7).recta(0, 2, 0.6, 0.24, 0.24, 0.06); } },
    { s: 'muro', b: [3.8, 4.6, 0.4], f: (t, m) => { // vainas
      m(8); [0x5a1f2a, 0x1f2036, 0x3b2350].forEach((h, i) => { const y = i * 0.95; t.tinte(h, 1.2).barra(v3(-1.7, 0.4 + y, 0.2), v3(1.5, 2.1 + y, 0.2), 0.32, 0.2).tinte(P.paja, 0.8).barra(v3(-0.5, 1.04 + y, 0.2), v3(-0.3, 1.14 + y, 0.2), 0.42, 0.28).tinte(CLARO).barra(v3(1.5, 2.1 + y, 0.2), v3(1.9, 2.32 + y, 0.2), 0.24, 0.2); }); } },
    { s: 'techo', b: [4, 8.4, 0.9], f: (t, m) => { // puntas
      m(8).tinte(HIERRO).recta(0, -0.4, 0, 4, 0.8, 0.8).tinte(P.paja, 0.5).recta(0, -0.9, 0, 3.8, 0.16, 0.6); m(5).tinte(0xffffff); for (const [x, l] of [[-1.35, 5], [0, 7.4], [1.35, 4.2]]) hoja(t, x, -0.9, 0, 0.95, l, true); } },
    { s: 'gigante', b: [15, 3.4, 0.7], f: (t, m) => { // hoja colosal, a medio pulir
      const n = 6, y = (k: number): number => 0.7 + 1.5 * k * k + (k > 0.95 ? 0.6 : 0), x = (k: number): number => -3.6 + 11 * k, w = (k: number): number => (k > 0.95 ? 0.02 : 1.05); m(5).tinte(0xffffff); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; t.cuad(v3(x(a), y(a) + w(a), 0.4), v3(x(a), y(a), 0.4), v3(x(b), y(b), 0.4), v3(x(b), y(b) + w(b), 0.4)); }
      m(8).tinte(0x1b1c28).recta(-5.4, 1.2, 0.36, 3.6, 0.7, 0.2).tinte(P.paja, 0.7).recta(-3.6, 1.2, 0.4, 0.4, 1.5, 0.5).tinte(HIERRO); for (const k of [-5.6, -0.4, 4.6]) { const h = k < -3 ? 0.7 : y((k + 3.6) / 11); t.recta(k, h - 0.15, 0.3, 0.5, 0.4, 0.6).recta(k, h + 0.6, 0.12, 0.36, 2, 0.22); } } },
  ],
};
