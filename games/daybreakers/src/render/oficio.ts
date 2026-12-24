// Lo que comparten todas las criaturas: los pocos materiales de los que están hechas y los gestos para armarlas. Metros, frente hacia +Z.
// Dato 1: punto débil. Dato 2: lo que daña. Dato 3: siempre encendido, con su propio color. Dato 4: alma (magia que sube; toma el color del lugar).
import type { BufferGeometry, Mesh } from 'three';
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
/** El sol grabado del castillo: disco y ocho rayos, uno largo y uno corto. Mira a +Z. */
export const solcito = (x: Talla, r: number, X = 0, Y = 0, Z = 0): Talla => en(x, mt(X, Y, Z), () => { aZ(x, 0, 0, 0, () => { oc(x, [[r, 0], [r, r * 0.25], [r * 0.6, r * 0.5], [0.01, r * 0.55]], 8); }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; en(x, mt(Math.sin(a) * r * 1.05, Math.cos(a) * r * 1.05, r * 0.1, 0, 0, -a), () => x.placa([[-r * 0.3, 0], [r * 0.3, 0], [0, i % 2 ? r * 0.5 : r * 0.95]], r * 0.2, r * 0.05)); } });
/** Musgo: almohadilla de caras planas. */
export const musgo = (x: Talla, X: number, Y: number, Z: number, r: number, h = r * 0.5): Talla => bloque(x.tinte(MUSGO), [[Y, r, r, X, Z], [Y + h * 0.6, r * 0.8, r * 0.8, X, Z], [Y + h, r * 0.35, r * 0.35, X, Z]], 6, 2.3);
export const rapidez = (e: Enemigo): number => Math.hypot(e.vel.x, e.vel.z);
