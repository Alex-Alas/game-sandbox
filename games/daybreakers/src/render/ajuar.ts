// El ajuar: para qué usa cada sala la gente de la Vigilia. Cada una tiene un oficio (capilla, calabozo, archivo o cripta), un mueble principal
// en su muro más grande y lo que lo acompaña. Mismo molde que piezas.ts: se talla una vez y se repite con instancias.
import { v3 } from '../sim/vec.ts';
import { P } from './paleta.ts';
import { TAU, en, eslabones, mt } from './forja.ts';
import { ojiva, type Pieza } from './piezas.ts';
import type { Talla } from './talla.ts';

type M = (k: number) => Talla;
const HIERRO = 0x2c2e42, CLARO = 0x565b78, MADERA = 0x7a4526, SEBO = 0xf2dca0, LOSA = 0x7d7788, PANO = 0xb02a48, HUESO = 0xe6d6a4, LUNA = 0xc4d4f4, LOMOS = [0xb8323e, 0x2f56b4, 0x3f8f4a, 0xc88a2a, 0x7a3eb0, 0x1f8a94];
/** Material: 3 piedra, paño o cera, 8 hierro, 9 llama. */
const vela = (t: Talla, m: M, x: number, y: number, z: number, r: number, h: number): void => {
  m(3).tinte(SEBO).torno([[r * 1.7, 0], [r * 1.25, h * 0.06], [r, h * 0.3], [r * 0.95, h * 0.95], [r * 0.5, h]], 8, { suave: true }, x, y, z);
  m(9).tinte(P.solInicio).torno([[r * 0.1, h + r * 0.25], [r * 0.42, h + r * 0.85], [r * 0.3, h + r * 1.6], [0.003, h + r * 2.7]], 7, { tapas: false, suave: true }, x, y, z);
};
/** Media luna de radio `r`: contorno para placa. */
const media = (r: number, k = 0.42): [number, number][] => { const a = Math.acos(k), d = r * k * 1.06, q = Math.hypot(r * k - d, r * Math.sin(a)), f = Math.atan2(r * Math.sin(a), r * k - d); return [...Array.from({ length: 17 }, (_, i) => { const w = a + (i / 16) * (TAU - 2 * a); return [Math.cos(w) * r, Math.sin(w) * r] as [number, number]; }), ...Array.from({ length: 11 }, (_, i) => { const w = -f - ((i + 1) / 12) * (TAU - 2 * f); return [d + Math.cos(w) * q, Math.sin(w) * q] as [number, number]; })]; };
/** El sello del castillo: el sol, y encima la luna quebrada que ya no lo tapa. Mira hacia +Z. */
const sello = (t: Talla, m: M, y: number, z: number, r: number): void => {
  const disco = (x: number, h: number, d: number, q: number, g: number): Talla => en(t, mt(x, h, d, Math.PI / 2), () => t.torno([[q, 0], [q, g * 0.7], [q * 0.92, g], [0.01, g * 1.05]], 28, { cantos: [1, 2], tapas: false }));
  m(8).tinte(P.paja, 0.7).rosca(v3(0, y, z), v3(1), v3(0, 1), r, r * 0.075, 32, 6); t.tinte(P.paja, 0.95); disco(0, y, z - 0.02, r * 0.68, r * 0.07); const X = r * 0.2, Y = y + r * 0.15, Z = z + r * 0.05; t.tinte(HIERRO, 1.5); disco(X, Y, Z, r * 0.6, r * 0.1);
  t.tinte(P.paja, 0.9).tubo([[-0.2, 0.56], [0.06, 0.24], [-0.1, 0.02], [0.14, -0.22], [0.02, -0.58]].map(([a, b]) => v3(X + a * r, Y + b * r, Z + r * 0.11)), [0.01, r * 0.03, r * 0.035, r * 0.03, 0.01], 5, { pasos: 1 });
};
/** Cuerpo de piedra con basa y tapa, contra la pared. */
const zocalo = (t: Talla, m: M, w: number, y: number, h: number, d: number, c = LOSA): void => { m(3).tinte(c, 0.8).recta(0, y + 0.12, d / 2, w + 0.24, 0.24, d); t.tinte(c).recta(0, y + h / 2, d / 2 - 0.06, w, h - 0.36, d - 0.12); t.tinte(c, 1.15).recta(0, y + h - 0.1, d / 2, w + 0.2, 0.2, d); };

const altar: Pieza = { s: 'pie', b: [6.4, 7.6, 1.7], f: (t, m) => {
  zocalo(t, m, 6, 0, 0.5, 1.7); zocalo(t, m, 4.2, 0.5, 1.15, 1.15); m(3).tinte(PANO).recta(0, 1.69, 0.6, 2.3, 0.06, 1.24); t.placa([[-1.15, 0.72], [-0.78, 0.92], [-0.39, 0.72], [0, 0.94], [0.39, 0.72], [0.78, 0.92], [1.15, 0.72], [1.15, 1.7], [-1.15, 1.7]], 0.05, 0.015, 1.2); m(8).tinte(P.paja, 0.7).recta(0, 1.62, 1.23, 2.3, 0.07, 0.05);
  m(3).tinte(LOSA, 0.55).placa([[-1.75, 1.7], [1.75, 1.7], [1.75, 4.9], [1.1, 6.3], [0, 7.2], [-1.1, 6.3], [-1.75, 4.9]], 0.16, 0.04, 0.02); m(3).tinte(LOSA, 1.15); ojiva(t, 0, 4.6, 0.2, 1.85, 2.8, 0.22, 0.24); for (const s of [-1, 1]) t.torno([[0.32, 1.7], [0.32, 1.95], [0.2, 2.1], [0.18, 4.3], [0.3, 4.5], [0.3, 4.72]], 10, { cantos: [1, 5] }, s * 1.86, 0, 0.32);
  sello(t, m, 4.35, 0.32, 1.25); m(8).tinte(P.paja, 0.6); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, l = i % 2 ? 1.62 : 1.85; t.tubo([v3(Math.sin(a) * 1.34, 4.35 + Math.cos(a) * 1.34, 0.28), v3(Math.sin(a) * l, 4.35 + Math.cos(a) * l, 0.24)], [0.07, 0.012], 5, { pasos: 1 }); }
  for (const [x, h, z] of [[-1.7, 0.62, 0.55], [-1.42, 0.4, 0.8], [1.7, 0.54, 0.55], [1.44, 0.7, 0.42], [-0.7, 0.3, 0.5], [0.66, 0.36, 0.5]] as const) vela(t, m, x, 1.66, z, 0.1, h); for (const [x, h, z] of [[-2.6, 0.5, 1.2], [-2.36, 0.3, 1.42], [-2.78, 0.26, 0.86], [2.58, 0.42, 1.25], [2.8, 0.6, 0.9]] as const) vela(t, m, x, 0.5, z, 0.11, h);
} };
const celda: Pieza = { s: 'pie', b: [4.6, 5.4, 0.9], f: (t, m) => {
  m(3).tinte(0x0c0b12).placa([[-1.7, 0.05], [1.7, 0.05], [1.7, 3.2], [1.05, 4.2], [0, 4.7], [-1.05, 4.2], [-1.7, 3.2]], 0.04, 0.01, 0.02); m(3).tinte(LOSA, 0.95); for (const s of [-1, 1]) { t.recta(s * 2, 1.6, 0.34, 0.56, 3.2, 0.68); t.tinte(LOSA, 1.2).recta(s * 2, 0.22, 0.4, 0.74, 0.44, 0.8).recta(s * 2, 3.24, 0.38, 0.72, 0.2, 0.76).tinte(LOSA, 0.95); } ojiva(t, 0, 3.25, 0.32, 1.98, 1.95, 0.5, 0.6);
  m(8).tinte(HIERRO, 1.7); for (let i = -3; i <= 3; i++) { const x = i * 0.46, alto = 4.55 - Math.abs(x) * 0.62; if (i === 1) t.tubo([v3(x, 0.06, 0.42), v3(x + 0.05, 1.1, 0.5), v3(x + 0.26, 1.9, 0.62), v3(x + 0.04, 2.8, 0.48), v3(x, alto, 0.42)], [0.055, 0.055, 0.05, 0.055, 0.055], 6, { pasos: 3 }); else t.tubo([v3(x, 0.06, 0.42), v3(x, alto, 0.42)], [0.055, 0.055], 6, { pasos: 1 }); }
  t.tinte(CLARO, 0.8); for (const y of [0.9, 2.9]) t.recta(0, y, 0.42, 3.4, 0.15, 0.09); t.recta(-1.02, 1.8, 0.5, 0.5, 0.56, 0.16).tinte(P.paja, 0.6).remache(v3(-1.02, 1.86, 0.58), v3(0, 0, 1), 0.08); t.tinte(HIERRO, 1.5); eslabones(t, v3(1.2, 0.95, 0.56), v3(1.32, 2.8, 0.5), 0.17, 0.042, 8, 5);
  m(3).tinte(HUESO, 0.8); for (let g = 0; g < 3; g++) for (let i = 0; i < 4; i++) t.recta(-1.92 + i * 0.09 + (g % 2) * 0.03, 1.5 + g * 0.42, 0.69, 0.028, 0.26, 0.012); // alguien contó los días en la jamba
  vela(t, m, 1.55, 0, 0.72, 0.09, 0.3); vela(t, m, 1.78, 0, 0.8, 0.07, 0.17);
} };
const estante: Pieza = { s: 'pie', b: [4.4, 6.4, 0.95], f: (t, m) => {
  m(3).tinte(MADERA, 0.55).recta(0, 3, 0.05, 4, 6, 0.06); m(3).tinte(MADERA, 1.25); for (const s of [-1, 1]) t.recta(s * 2.06, 3.05, 0.4, 0.2, 6.1, 0.8); for (const y of [0.2, 1.55, 2.8, 4, 5.1, 6.1]) t.recta(0, y, 0.4, 4.1, 0.13, 0.8); t.tinte(MADERA, 1.5).placa([[-2.2, 6.15], [2.2, 6.15], [1.7, 6.5], [0.5, 6.62], [0, 6.95], [-0.5, 6.62], [-1.7, 6.5]], 0.12, 0.04, 0.6);
  let k = 0; for (const [y, h] of [[0.27, 1], [1.62, 0.95], [2.87, 0.9], [4.07, 0.82], [5.17, 0.74]] as const) { let x = -1.9; while (x < 1.75) { k++; const q = (k * 37) % 11; if (q === 0) { x += 0.36; continue; } if (q === 5) { m(3).tinte(HUESO, 0.95); for (const [dx, dy] of [[0.1, 0.09], [0.3, 0.09], [0.2, 0.26]]) en(t, mt(x + dx, y + dy, 0.45, Math.PI / 2), () => t.torno([[0.085, -0.28], [0.085, 0.28]], 8, { cantos: true })); x += 0.44; continue; } const w = 0.12 + (q % 4) * 0.035, a = h * (0.72 + ((k * 13) % 7) * 0.04), cae = q === 7 ? 0.16 : 0; m(3).tinte(LOMOS[(k * 5) % 6], 1.25); en(t, mt(x + w / 2 + cae * 0.4, y, 0.42, 0, 0, -cae), () => { t.recta(0, a / 2, 0, w, a, 0.52); m(8).tinte(P.paja, 0.6); for (const f of [0.2, 0.8]) t.recta(0, a * f, 0.265, w * 0.9, 0.03, 0.012); }); x += w + 0.025 + cae * 0.6; } }
  vela(t, m, 1.85, 2.86, 0.62, 0.07, 0.3); vela(t, m, -1.8, 5.16, 0.62, 0.07, 0.22);
} };
const sarcofago: Pieza = { s: 'pie', b: [3, 6.2, 1.1], f: (t, m) => {
  zocalo(t, m, 2.6, 0, 0.6, 1.1); const f = (k: number): [number, number][] => [[-0.62 * k, 0.6], [0.62 * k, 0.6], [1.12 * k, 3.9], [0.78 * k, 5.4], [0, 5.9], [-0.78 * k, 5.4], [-1.12 * k, 3.9]]; m(3).tinte(LOSA, 0.75).placa(f(1.08), 0.5, 0.08, 0.05); t.tinte(LOSA, 1.05).placa(f(0.92), 0.24, 0.1, 0.5);
  sello(t, m, 4.55, 0.78, 0.52); m(3).tinte(LOSA, 1.25); for (const s of [-1, 1]) t.tubo([v3(s * 0.85, 3.7, 0.72), v3(s * 0.62, 3.1, 0.82), v3(-s * 0.3, 2.9, 0.84)], [[0.15, 0.1], [0.14, 0.1], [0.09, 0.07]], 8, { pasos: 3 }); // los brazos cruzados
  m(8).tinte(HIERRO, 1.6); eslabones(t, v3(-1.05, 2.4, 0.86), v3(1.05, 1.7, 0.86), 0.2, 0.05, 8, 5); eslabones(t, v3(1.05, 2.4, 0.9), v3(-1.05, 1.7, 0.9), 0.2, 0.05, 8, 5); for (const [x, h] of [[-1.1, 0.3], [-0.9, 0.18], [1.08, 0.36]] as const) vela(t, m, x, 0.6, 0.86, 0.085, h);
} };
const nichos: Pieza = { s: 'muro', b: [4.2, 3.4, 0.6], f: (t, m) => {
  for (const x of [-1.35, 0, 1.35]) { const h = x ? 0 : 0.35; m(3).tinte(0x15131c).placa([[x - 0.48, 0.3], [x + 0.48, 0.3], [x + 0.48, 1.9 + h], [x, 2.6 + h], [x - 0.48, 1.9 + h]], 0.05, 0.01, 0.02); m(3).tinte(LOSA, 1.15); ojiva(t, x, 1.85 + h, 0.12, 0.56, 0.95, 0.15, 0.2); for (const s of [-1, 1]) t.recta(x + s * 0.56, 1.08 + h / 2, 0.12, 0.15, 1.6 + h, 0.22);
    if (x) { vela(t, m, x - 0.16, 0.3, 0.3, 0.08, 0.5); vela(t, m, x + 0.17, 0.3, 0.28, 0.07, 0.3); } else { // un pedazo de luna, guardado como reliquia
      m(8).tinte(P.paja, 0.6).torno([[0.26, 0.3], [0.24, 0.38], [0.09, 0.46], [0.07, 0.72], [0.16, 0.82]], 10, { cantos: [1, 4] }, 0, 0, 0.28); m(8).tinte(LUNA); en(t, mt(0.02, 1.26, 0.28, 0, 0.25, 0.5), () => t.placa(media(0.5, 0.25), 0.18, 0.05)); en(t, mt(0.36, 0.38, 0.36, 0.2, 0.3, 1.2), () => t.placa([[-0.16, -0.06], [0.13, -0.1], [0.18, 0.04], [-0.02, 0.11]], 0.12, 0.03)); } }
  m(3).tinte(LOSA, 0.95).recta(0, 0.18, 0.26, 4.1, 0.24, 0.52).tinte(LOSA, 0.75).recta(0, 0.02, 0.18, 3.8, 0.14, 0.34);
} };
const jaula: Pieza = { s: 'techo', b: [2.6, 8.6, 2.6], f: (t, m) => {
  m(8).tinte(HIERRO, 1.5); eslabones(t, v3(0, -4.6, 0), v3(0, 0, 0), 0.24, 0.062, 9, 5); t.tinte(CLARO, 0.85).torno([[0.06, -4.6], [0.3, -4.8], [1.1, -5.5], [1.18, -5.64], [1.1, -5.72], [0.96, -5.64]], 14, { cantos: [2, 3, 4], tapas: false }).torno([[0.02, -8.2], [1.12, -8.16], [1.2, -8.04], [1.12, -7.92], [0.02, -7.9]], 14, { cantos: [1, 2, 3], tapas: false });
  t.tinte(HIERRO, 1.7); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, s = Math.sin(a), c = Math.cos(a); if (i === 3) continue; t.tubo([v3(s * 1.1, -7.95, c * 1.1), v3(s * 1.22, -6.8, c * 1.22), v3(s * 1.06, -5.62, c * 1.06)], [0.045, 0.045, 0.045], 5, { pasos: 2 }); } t.rosca(v3(0, -6.8, 0), v3(1), v3(0, 0, 1), 1.22, 0.04, 24, 5);
  for (const [x, z, h] of [[0.2, 0.1, 0.5], [-0.3, 0.25, 0.32], [-0.05, -0.36, 0.62], [0.45, -0.25, 0.24]] as const) vela(t, m, x, -7.9, z, 0.1, h);
} };
const corona: Pieza = { s: 'techo', b: [4.2, 5.8, 4.2], f: (t, m) => {
  m(8).tinte(HIERRO, 1.5); eslabones(t, v3(0, -2.9, 0), v3(0, 0, 0), 0.24, 0.062, 9, 5); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; eslabones(t, v3(Math.sin(a) * 1.9, -4.9, Math.cos(a) * 1.9), v3(0, -2.9, 0), 0.18, 0.045, 7, 4); } t.tinte(CLARO, 0.85).torno([[1.78, -5.1], [2.0, -5.12], [2.06, -5.0], [2.0, -4.86], [1.78, -4.88]], 28, { cantos: true, tapas: false }); t.tinte(P.paja, 0.6).rosca(v3(0, -5, 0), v3(1), v3(0, 0, 1), 2.08, 0.045, 32, 5);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU, s = Math.sin(a) * 1.9, c = Math.cos(a) * 1.9; m(8).tinte(HIERRO, 1.6).torno([[0.05, -4.9], [0.2, -4.78], [0.22, -4.72]], 8, { tapas: false }, s, 0, c); vela(t, m, s, -4.76, c, 0.085, 0.26 + 0.16 * ((i * 5) % 3)); }
} };
/** De pie y suelto: va flanqueando muebles y marcando el camino. */
export const CANDELABRO: Pieza = { s: 'pie', b: [1.7, 3.1, 1.2], f: (t, m) => {
  const Z = 0.6; m(8).tinte(HIERRO, 1.6); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; t.tubo([v3(0, 0.62, Z), v3(Math.sin(a) * 0.26, 0.3, Z + Math.cos(a) * 0.26), v3(Math.sin(a) * 0.5, 0.03, Z + Math.cos(a) * 0.5)], [0.06, 0.05, 0.07], 6, { pasos: 3 }); } t.torno([[0.05, 0.5], [0.12, 0.62], [0.05, 0.74], [0.045, 1.5], [0.11, 1.58], [0.045, 1.66], [0.04, 2.3]], 8, { cantos: [1, 4] }, 0, 0, Z);
  for (const [x, y] of [[-0.68, 2.2], [-0.35, 2.36], [0, 2.52], [0.35, 2.36], [0.68, 2.2]]) { m(8).tinte(HIERRO, 1.6); if (x) t.tubo([v3(0, 1.62, Z), v3(x * 0.7, 1.72, Z), v3(x, y - 0.06, Z)], [0.035, 0.032, 0.03], 5, { pasos: 4 }); t.tinte(P.paja, 0.6).torno([[0.03, y - 0.1], [0.14, y - 0.02], [0.15, y + 0.03]], 8, { tapas: false }, x, 0, Z); vela(t, m, x, y, Z, 0.062, 0.2 + 0.1 * Math.abs(Math.sin(x * 9))); }
} };
export const CIRIOS: Pieza = { s: 'pie', b: [1.3, 0.8, 1.2], f: (t, m) => { m(3).tinte(SEBO, 0.8).torno([[0.62, 0], [0.55, 0.035], [0.3, 0.06], [0.01, 0.065]], 13, { tapas: false }, 0, 0, 0.6); for (const [x, z, r, h] of [[0, 0.6, 0.12, 0.62], [0.27, 0.72, 0.1, 0.36], [-0.24, 0.8, 0.09, 0.26], [-0.2, 0.4, 0.1, 0.46], [0.2, 0.36, 0.08, 0.18], [0.42, 0.46, 0.06, 0.1]] as const) vela(t, m, x, 0.02, z, r, h); } };

/** El oficio de una sala: su mueble principal, lo que se repite al pie, lo que va en el muro y lo que cuelga. */
export interface Oficio { foco: Pieza; pie: Pieza; muro: Pieza; techo: Pieza }
const CAPILLA: Oficio = { foco: altar, pie: sarcofago, muro: nichos, techo: corona }, CALABOZO: Oficio = { foco: celda, pie: celda, muro: nichos, techo: jaula }, ARCHIVO: Oficio = { foco: altar, pie: estante, muro: nichos, techo: corona }, CRIPTA: Oficio = { foco: altar, pie: sarcofago, muro: nichos, techo: jaula };
const DE_SALA: Record<string, Oficio> = {
  zaguan: CAPILLA, comedor: CAPILLA, biblioteca: CAPILLA, escalinata: CAPILLA, cocina: CALABOZO, raiz: CAPILLA, fundicion: CAPILLA, crisol: CAPILLA, organo: CAPILLA, nudo: CAPILLA, arenaFragua: CAPILLA, arenaFilo: CAPILLA, chimenea: CALABOZO, martillos: CALABOZO, salonColgante: CALABOZO, valvulas: CALABOZO, esclusas: CALABOZO, vaina: CALABOZO, ramaPozo: CALABOZO, ramaPasillo: CALABOZO, caida: CALABOZO,
  galeria: ARCHIVO, campanario: ARCHIVO, telar: ARCHIVO, reloj: ARCHIVO, arenaViento: ARCHIVO, ramaPuente: ARCHIVO, cuba: CRIPTA, cisterna: CRIPTA, acequia: CRIPTA, noria: CRIPTA, hojas: CRIPTA, horqueta: CRIPTA, arenaTemple: CRIPTA,
};
export const oficio = (id: string): Oficio | null => DE_SALA[id.split('/')[0]] ?? null;

/** Para la vitrina de arte. */
export const OFICIOS_MUESTRA: Pieza[] = [altar, sarcofago, nichos];
