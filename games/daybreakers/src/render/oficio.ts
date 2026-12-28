// Lo que comparten todas las criaturas: los pocos materiales de los que están hechas y los gestos para armarlas. Metros, frente hacia +Z.
// Dato 1: punto débil. Dato 2: lo que daña. Dato 3: siempre encendido, con su propio color. Dato 4: alma (magia que sube; toma el color del lugar).
import { type BufferGeometry, Color, type Mesh } from 'three';
import type { Enemigo } from '../sim/enemigos.ts';
import { v3, type V3 } from '../sim/vec.ts';
import { bloque, en, mt } from './forja.ts';
import type { Piel } from './pintor.ts';
import { Talla } from './talla.ts';

export type Partes = Record<string, BufferGeometry>;
export type Piezas = Record<string, Mesh>;
export interface Criatura { partes: () => Partes; /** Con qué se la pinta. Sin esto usa el color de cada pieza. */ piel?: Piel; pares?: string[]; /** Pieza → de cuál cuelga. */ cuelga?: Record<string, string>; mueve: (p: Piezas, e: Enemigo, reloj: number, paso: number) => void }
/** Reliquias: hueso, piedra, hierro, oro, madera y tela. Lo que salió de la noche: índigo y luna. */
export const HUESO = 0xe0c794, PIEDRA = 0x9a8f86, ROCA = 0x675f68, SOMBRA = 0x2a1f38, ORO = 0xe8a530, ACERO = 0xa3b2c4, HIERRO = 0x6e7596, MADERA = 0x9c4f2c, TELA = 0x2f6ab8, MUSGO = 0x66982f, LUZ = 0xffffff, ROSA = 0xb8325e, NOCHE = 0x4a4796, LUNAR = 0x9298c4, LUNA = 0xfff0c0;
export const F = { suave: false } as const, MAL = (e: Enemigo): number => (e.estado === 'aturdido' || e.rendido > 0 ? 1 : 0);
export const t = (f: (x: Talla) => void, dato = 0): BufferGeometry => { const x = new Talla(); x.extra = [dato, 0, 0]; x.bisel = 0.04; x.tinte(HUESO); f(x); return x.geometria(); };
/** Torno de `n` lados con una cara plana al frente. */
export const oc = (x: Talla, p: [number, number][], n = 8, X = 0, Y = 0, Z = 0): Talla => en(x, mt(X, Y, Z, 0, Math.PI / n, 0), () => x.torno(p, n, F));
export const aZ = (x: Talla, X: number, Y: number, Z: number, f: () => void): Talla => en(x, mt(X, Y, Z, Math.PI / 2), f);
/** Gema de ocho caras: la forma de todas las almas. */
export const gema = (x: Talla, r: number, h: number, X = 0, Y = 0, Z = 0, n = 6): Talla => oc(x, [[0.01, -h], [r, 0], [0.01, h]], n, X, Y, Z);
export const suave = (a: number): number => a * a * (3 - 2 * a);
export const pol = (a: number, r: number, y: number): V3 => v3(Math.sin(a) * r, y, Math.cos(a) * r);
/** Contorno [x, y] espejado, para las chapas del otro lado. */
export const lado = (s: number, c: [number, number][]): [number, number][] => (s > 0 ? c : [...c].reverse().map(([a, b]) => [-a, b] as [number, number]));
/** Placa que mira de costado: x local va hacia +Z y el frente mira a −X. */
export const aX = (x: Talla, X: number, Y: number, Z: number, f: () => void): Talla => en(x, mt(X, Y, Z, 0, -Math.PI / 2, 0), f);
/** El escudo de HARDLINE: la pluma que trazó La Línea, con corona. Mide 2r de alto y mira a +Z; toma el color que tenga la talla. */
export const escudo = (x: Talla, r: number, X = 0, Y = 0, Z = 0, g = r * 0.22): Talla => en(x, mt(X, Y, Z), () => { const c = x.color.clone(), k = (l: number[][]): [number, number][] => l.map(([a, b]) => [a * r, b * r]), m = r * 0.05;
  for (const s of [-1, 1]) { const l = k([[s * 0.025, -1], [s * 0.13, -0.6], [s * 0.4, -0.14], [s * 0.31, 0.18], [s * 0.025, 0.18]]); x.placa(s > 0 ? l : l.reverse(), g, m, g / 2); } // las dos puntas, con el corte en el medio
  x.placa(k([[-0.37, 0.24], [0.37, 0.24], [0.56, 0.8], [0.23, 0.52], [0, 0.94], [-0.23, 0.52], [-0.56, 0.8]]), g, m, g / 2); x.recta(0, r * 0.22, g * 0.55, r * 0.86, r * 0.12, g * 1.5); x.color = new Color(SOMBRA); aZ(x, 0, r * -0.06, g * 0.8, () => { oc(x, [[r * 0.1, 0], [r * 0.1, g * 0.3]], 8); }); x.color = c;
});
/** La equis de la resistencia, a brocha y chorreada. */
export const equis = (x: Talla, r: number, X = 0, Y = 0, Z = 0): Talla => en(x, mt(X, Y, Z), () => { x.tinte(0xff2e88); for (const s of [-1, 1]) { const l: [number, number][] = [[-0.94, -0.12], [-0.3, -0.15], [0.5, -0.1], [1.02, -0.13], [1.06, 0.04], [0.98, 0.14], [0.2, 0.12], [-0.98, 0.15], [-1.05, 0]].map(([a, b]) => [a * r, b * r]); en(x, mt(0, 0, s * r * 0.012, 0, 0, s * 0.72), () => x.placa(l, r * 0.05, r * 0.012)); } for (const [a, b, h] of [[-0.5, -0.42, 0.34], [0.34, -0.28, 0.5], [0.62, 0.42, 0.3]]) x.recta(a * r, (b - h / 2) * r, 0, r * 0.07, h * r, r * 0.045); });
/** Musgo: almohadilla de caras planas. */
export const musgo = (x: Talla, X: number, Y: number, Z: number, r: number, h = r * 0.5): Talla => bloque(x.tinte(MUSGO), [[Y, r, r, X, Z], [Y + h * 0.6, r * 0.8, r * 0.8, X, Z], [Y + h, r * 0.35, r * 0.35, X, Z]], 6, 2.3);
export const rapidez = (e: Enemigo): number => Math.hypot(e.vel.x, e.vel.z);
