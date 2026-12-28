// Pellejos: los colores y las mañas de pincel que comparten las criaturas del bestiario.
import { v3, type V3 } from '../sim/vec.ts';
import { F } from './oficio.ts';
import { mancha, type Cuadro, type Mano, type Rampa } from './pintor.ts';
import type { Talla } from './talla.ts';

/** Rampas: la sombra tira al violeta y la luz al amarillo. */
export const DUENDE: Rampa = { tonos: [0x152038, 0x1a3f50, 0x27644f, 0x44884a, 0x74aa48, 0xb4ca5a], mancha: 0.26 }, CARNE: Rampa = { tonos: [0x241a38, 0x463048, 0x6c4a54, 0x967060, 0xc4a07c] };
export const CAPA: Rampa = { tonos: [0x14131e, 0x23222f, 0x383743, 0x55525c, 0x7a7478, 0xa89c94], mancha: 0.2, corre: [0.8, 2.6, 0.8] };
export const VENDA: Rampa = { tonos: [0x4c3448, 0x86645a, 0xb8946c, 0xe0c690, 0xf8eabc], mancha: 0.25 }, CUERO: Rampa = { tonos: [0x23142a, 0x46222e, 0x743c2e, 0xa4623a, 0xd2965a], mancha: 0.5 };
export const GRANATE: Rampa = { tonos: [0x2c1030, 0x5a1a3c, 0x962846, 0xcc4450, 0xec8060], mancha: 0.2, corre: [0.8, 2.2, 0.8] };
export const OSEO: Rampa = { tonos: [0x3a2a4c, 0x6e5a72, 0xa8927e, 0xd8c49a, 0xf4e8c0, 0xfffbe8], mancha: 0.2 }, AZUL: Rampa = { tonos: [0x1a1a48, 0x24388a, 0x2f62c8, 0x4c98ec, 0x9cd4ff], mancha: 0.18 }, TABLA: Rampa = { tonos: [0x2c1630, 0x5a2a30, 0x8c4430, 0xb86a38, 0xe09a4e], mancha: 0.3, corre: [0.6, 5, 0.6] };
export const TOGA: Rampa = { tonos: [0x1c1038, 0x34185c, 0x562484, 0x7e3aac, 0xb062d0, 0xe0a0f0], mancha: 0.12, corre: [0.8, 3, 0.8], canto: 0.12 }, HUECO: Rampa = { tonos: [0x0c0818, 0x140c26, 0x221438, 0x34205a], mancha: 0.2 };
export const FIERRO: Rampa = { tonos: [0x232448, 0x3d4672, 0x6478a2, 0x98aecb, 0xd0e2ee, 0xffffff], mancha: 0.16, corre: [1, 0.7, 2.6] }, DORADO: Rampa = { tonos: [0x5a2426, 0x9a501e, 0xd48c22, 0xf8c444, 0xfff09a], mancha: 0.2 }, DIENTE: Rampa = { tonos: [0x6a4a58, 0xa88a78, 0xdcc498, 0xf8ecc4], mancha: 0.2 };

/** El escudo del régimen, bordado: la pluma con corona, de nueve por nueve. */
export const PLUMA9 = ['#...#...#', '##.###.##', '.#######.', '.........', '..#####..', '..##o##..', '...#o#...', '....o....', '....o....'];
/** Hueso largo con sus dos nudos, de `a` a `b`. */
export const canilla = (x: Talla, a: V3, b: V3, r: number): void => { const q = (k: number): V3 => v3(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k); x.tubo([a, q(0.16), q(0.5), q(0.84), b], [r * 1.5, r * 1.15, r * 0.85, r * 1.15, r * 1.55], 6, { ...F, pasos: 1 }); };
/** Resto que nunca es negativo. */
export const mod = (a: number, b: number): number => ((Math.floor(a) % b) + b) % b;
/** Paño de una sola cara: `f` da el punto para u (ancho) y v (de arriba abajo), de 0 a 1. */
export const pano = (x: Talla, nu: number, nv: number, f: (u: number, v: number) => V3): void => { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) x.cuad(f(i / nu, (j + 1) / nv), f((i + 1) / nu, (j + 1) / nv), f((i + 1) / nu, j / nv), f(i / nu, j / nv)); };
/** Vendas: una vuelta clara y su sombra, cada `paso` cuadros. */
export const vendas = (q: Cuadro, paso = 4, tuerce = 0.5): void => { const f = Math.floor(q.y * q.k + (q.x + q.z) * q.k * tuerce); q.m = 'venda'; q.l += (((f % paso) + paso) % paso) === 0 ? -0.36 : (((f % paso) + paso) % paso) === paso - 1 ? 0.12 : 0; };

export const CUEROGRO: Rampa = { tonos: [0x2a1a3c, 0x5a2c48, 0x8e4844, 0xbc6e48, 0xdc9c5c, 0xf4cc88], mancha: 0.3, canto: 0.4 }, PELO: Rampa = { tonos: [0x17141f, 0x2b2836, 0x474250, 0x6c6670, 0x9a948e], mancha: 0.5, corre: [0.5, 2.4, 0.5], canto: 0 };
export const costillas: Mano = (q) => { if (Math.abs(q.ny) > 0.85) { q.a = 0; return; } q.l = 0.5 + (q.l - 0.5) * 0.5; const f = mod(q.y * q.k + Math.abs(q.x) * q.k * 0.3, 7), medio = Math.abs(q.x) < 0.06; if (q.nz < 0.05) { if (f < 2) { q.m = 'hueco'; q.l = 0.3; } else q.l -= 0.12; return; } if (!medio && f < 2) { q.a = 0; return; } q.l += f === 6 ? 0.24 : f === 2 ? -0.26 : 0.1; if (medio && f === 0) q.l -= 0.3; };
/** Más rampas: piedra viva, musgo, trol, toro, pluma, lobo, escama, araña, hoja, sábana, luto y murciélago. */
export const LAJA: Rampa = { tonos: [0x2a2438, 0x4a4458, 0x6f6878, 0x99928e, 0xc8c0aa], mancha: 0.36 }, VERDIN: Rampa = { tonos: [0x1c2c30, 0x2c5030, 0x4c8030, 0x84b03c, 0xc8dc5c], mancha: 0.4, canto: 0.2 }, TROL: Rampa = { tonos: [0x1a2140, 0x2c4260, 0x466a80, 0x6a989a, 0xa0c8b4, 0xdcecc8], mancha: 0.24, canto: 0.5 };
export const TORO: Rampa = { tonos: [0x24142c, 0x4a2030, 0x7a3430, 0xa8543a, 0xd0844e, 0xf0bc7c], mancha: 0.3, corre: [0.7, 1.8, 0.7], canto: 0.4 }, PLUMA: Rampa = { tonos: [0x301438, 0x6a1c48, 0xb03444, 0xe4603c, 0xf8a848, 0xffe48c], mancha: 0.2, canto: 0.2 }, LOBO: Rampa = { tonos: [0x1a1c34, 0x2f3a5c, 0x506488, 0x8094ac, 0xb8c8d0, 0xf0f4ec], mancha: 0.34, corre: [0.7, 1.8, 0.7], canto: 0.3 };
export const ESCAMA: Rampa = { tonos: [0x201244, 0x4c1c6c, 0x8c2c88, 0xcc4c90, 0xf88c88, 0xffd49c], mancha: 0.18, canto: 0.3 }, ARANA: Rampa = { tonos: [0x180c20, 0x34142e, 0x641c3c, 0x9c2c44, 0xd85048, 0xf89868], mancha: 0.22, canto: 0.4 }, HOJA: Rampa = { tonos: [0x14283c, 0x1c4a48, 0x2f7444, 0x64a03c, 0xb4c848, 0xf4ec80], mancha: 0.3, canto: 0.1 };
export const SABANA: Rampa = { tonos: [0x4a4a86, 0x7c84bc, 0xb0bee0, 0xdce6f4, 0xffffff], mancha: 0.12, corre: [0.8, 3, 0.8], canto: 0.1 }, LUTO: Rampa = { tonos: [0x0e0c1c, 0x1a1830, 0x2c2a4c, 0x46466e, 0x6c7096, 0x9ca4c0], mancha: 0.16, corre: [0.8, 3, 0.8], canto: 0.12 }, VELLO: Rampa = { tonos: [0x20122e, 0x3e2046, 0x68345c, 0x985068, 0xcc7c74, 0xf0b890], mancha: 0.4, corre: [0.7, 1.7, 0.7], canto: 0.2 };
/** Miembro de caras planas por unos puntos. */
export const miembro = (x: Talla, ps: [number, number, number][], rs: (number | [number, number])[], n = 7): Talla => x.tubo(ps.map((p) => v3(...p)), rs, n, { ...F, pasos: 1 });
/** Pincelada de pelo: mechas a lo largo de Y. */
export const mechas = (q: Cuadro, k = 0.7): void => { q.l += (mancha(q.x * 15 + 7, q.y * 5, q.z * 15) - 0.5) * k; };
/** Escamas o plumas en hileras corridas, con el borde de abajo oscuro. */
export const hileras = (q: Cuadro, u: number, v: number, w: number, h: number, k = 1): void => { const f = Math.floor(v / h), a = (((u / w + (f % 2 ? 0.5 : 0)) % 1) + 1) % 1 - 0.5, b = v / h - f; q.l += (b < 0.2 + 1.6 * a * a ? -0.26 : b > 0.75 ? 0.12 : 0.02) * k; };
/** Grietas de piedra. */
export const grietas = (q: Cuadro, k = 5): boolean => Math.abs(mancha(q.x * k + 11, q.y * k + 3, q.z * k + 5) - 0.5) < 0.022;
