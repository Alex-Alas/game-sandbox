// Lo que se ve en las manos: sable, lanzacohetes con escopeta, disco y las agujas con su carrete. Escena aparte, para que nunca se meta en una pared.
import { AdditiveBlending, Color, DoubleSide, Group, Mesh, PerspectiveCamera, RingGeometry, Scene, ShaderMaterial, Vector3 } from 'three';
import { Artillera, Cazador, Pendulo } from '../sim/clases.ts';
import type { ClaseId } from '../sim/clases.ts';
import { Hilandera } from '../sim/hilandera.ts';
import { N } from '../sim/numeros.ts';
import type { Partida, Sucedido } from '../sim/partida.ts';
import { v3, type V3 } from '../sim/vec.ts';
import { MARFIL, TAU, cincho, en, hoz, mt, remaches, vuelta } from './forja.ts';
import { matArma } from './materiales.ts';
import { P } from './paleta.ts';
import { Talla } from './talla.ts';

const CUERO = 0x1b1c2a, METAL = 0x3a3d52, TELA = 0x3d3a5e;
type Pose = [number, number, number, number, number, number]; // x y z y giros x y z
const entre = (a: Pose, b: Pose, k: number): Pose => a.map((v, i) => v + (b[i] - v) * k) as Pose;
const sale = (k: number): number => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

/** Guantelete cerrado sobre un mango vertical: cuatro dedos articulados con sus placas, pulgar, dorso y puño. */
function mano(t: Talla, x: number, y: number, z: number, lado: number): void {
  t.extra = [0, 0, 0]; const p = (a: number, b: number, c: number): V3 => v3(x + lado * a, y + b, z + c), Y = v3(0, 1);
  t.tinte(CUERO, 1.4).tubo([p(0.004, -0.004, 0.085), p(0.012, 0, 0.05), p(0.022, 0, 0.012), p(0.02, 0, -0.018)], [[0.031, 0.036], [0.03, 0.04], [0.025, 0.045], [0.014, 0.043]], 12, { arriba: Y, e: 2.6 });
  for (let i = 0; i < 4; i++) {
    const h = 0.032 - i * 0.0215, k = i === 0 || i === 3 ? 0.93 : 1.03, g = 0.0112; t.tinte(CUERO, 1.7).tubo([p(0.026, h, 0.002), p(0.031 * k, h, -0.024), p(0.016, h, -0.052 * k), p(-0.018, h, -0.054 * k), p(-0.038, h, -0.032), p(-0.03, h, -0.008)], [g, g * 1.05, g, g * 0.95, g * 0.9, g * 0.7], 8, { arriba: Y, pasos: 3 });
    t.tinte(METAL, 1.5).tubo([p(0.031, h, 0.012), p(0.0375 * k, h, -0.01), p(0.034 * k, h, -0.03)], [[0.006, 0.0095], [0.0075, 0.0108], [0.005, 0.0095]], 7, { arriba: Y, pasos: 2, cantos: [0] }); t.tinte(METAL, 1.25).tubo([p(0.026, h, -0.044 * k), p(0.004, h, -0.064 * k), p(-0.016, h, -0.0635 * k)], [[0.005, 0.009], [0.0068, 0.0103], [0.004, 0.008]], 7, { arriba: Y, pasos: 2 });
    t.tinte(P.paja, 0.8).remache(p(0.0445 * k, h, -0.009), v3(lado), 0.0042);
  }
  t.tinte(CUERO, 1.7).tubo([p(-0.004, 0.026, 0.045), p(-0.026, 0.04, 0.02), p(-0.034, 0.043, -0.012), p(-0.022, 0.041, -0.036)], [0.0135, 0.0135, 0.0115, 0.008], 8, { arriba: Y, pasos: 3 }); t.tinte(METAL, 1.4).tubo([p(-0.03, 0.044, 0.018), p(-0.0405, 0.0475, -0.004)], [[0.0085, 0.0105], [0.006, 0.0095]], 7, { arriba: Y, pasos: 1 });
  en(t, mt(x + lado * 0.043, y, z + 0.036, 0, lado * (Math.PI / 2 + 0.16), 0), () => { t.tinte(METAL, 1.5).placa([[-0.034, -0.03], [0.02, -0.04], [0.036, 0], [0.02, 0.04], [-0.034, 0.03]], 0.009, 0.0045); t.tinte(P.paja, 0.75).placa([[-0.018, -0.006], [0.004, -0.017], [0.02, 0], [0.004, 0.017], [-0.018, 0.006]], 0.005, 0.002, 0.0055); });
  t.tinte(METAL, 1.2).tubo([p(0.004, -0.004, 0.052), p(0.002, -0.004, 0.064), p(0, -0.005, 0.082), p(-0.001, -0.005, 0.096), p(-0.002, -0.006, 0.104)], [[0.032, 0.038], [0.037, 0.043], [0.036, 0.041], [0.025, 0.029], [0.006, 0.007]], 14, { arriba: Y, pasos: 2 }); t.tinte(P.paja, 0.8).tubo([p(0.002, -0.004, 0.06), p(0.002, -0.004, 0.068)], [[0.0385, 0.0445], [0.0385, 0.0445]], 14, { arriba: Y, pasos: 1, cantos: true, tapas: false });
}
/** Centro del hueco que deja el puño: todo lo que se empuña pasa por acá, a lo largo de Y. */
const HUECO = -0.027;
/** Mango forrado que atraviesa el puño, de y0 a y1, con su pomo. */
function mango(t: Talla, x: number, z: number, y0: number, y1: number): void {
  t.extra = [0, 0, 0]; t.tinte(CUERO, 1.3).tubo([v3(x, y0, z), v3(x, y1, z)], [0.0165, 0.0165], 12, { pasos: 1 }); const n = Math.floor((y1 - y0) / 0.017);
  for (let k = 0; k < n; k++) t.tinte(k % 4 === 3 ? METAL : TELA, k % 4 === 3 ? 1.6 : 1.1).tubo([v3(x, y0 + 0.004 + k * 0.017, z), v3(x, y0 + 0.017 + k * 0.017, z)], [0.0198, 0.0198], 12, { pasos: 1, tapas: false });
  t.tinte(P.paja, 0.8); for (const [y, h] of [[y0 - 0.016, 0.018], [y1 - 0.004, 0.014]]) t.tubo([v3(x, y, z), v3(x, y + h, z)], [0.0245, 0.0245], 12, { pasos: 1, cantos: true });
}
/** Antebrazo a lo largo de +Z: nace en la muñeca y se orienta cada cuadro hacia el hombro, así ningún gesto lo despega. */
function antebrazo(): Talla {
  const t = new Talla(); t.extra = [0, 0, 0]; t.tinte(TELA, 1.3).torno([[0.04, 0], [0.052, 0.05], [0.06, 0.3], [0.076, 0.33], [0.07, 0.37], [0.086, 0.42], [0.079, 0.47], [0.1, 0.54], [0.092, 0.6], [0.115, 0.7], [0.11, 0.82]], 14, { sombra: [1, 1, 0.5, 1.1, 0.6, 1.1, 0.6, 1.1, 0.6, 1, 1] });
  t.tinte(METAL, 1.5).cuerpo([[0.05, 0.057, 0.054], [0.064, 0.063, 0.06], [0.17, 0.07, 0.066], [0.28, 0.077, 0.073], [0.3, 0.071, 0.067]], 2.5, 18, { cantos: [1, 3], tapas: false }); t.tinte(CUERO, 1.7); for (const y of [0.11, 0.235]) t.cuerpo([[y - 0.011, 0.066 + y * 0.04, 0.062 + y * 0.04], [y - 0.008, 0.07 + y * 0.04, 0.066 + y * 0.04], [y + 0.008, 0.071 + y * 0.04, 0.067 + y * 0.04], [y + 0.011, 0.066 + y * 0.04, 0.062 + y * 0.04]], 2.5, 16, { tapas: false });
  for (const a of [0, Math.PI]) en(t, mt(0, 0, 0, 0, a, 0), () => t.tinte(MARFIL, 0.8).placa([[-0.012, 0.07], [0.012, 0.07], [0.02, 0.2], [0.03, 0.29], [0, 0.325], [-0.03, 0.29], [-0.02, 0.2]], 0.012, 0.004, 0.073));
  t.tinte(P.paja, 0.75).torno([[0.055, 0.012], [0.062, 0.018], [0.062, 0.034], [0.055, 0.04]], 16, { cantos: [1, 2], tapas: false }).torno([[0.072, 0.306], [0.079, 0.31], [0.079, 0.326], [0.072, 0.33]], 16, { cantos: [1, 2], tapas: false });
  return t;
}
function katana(): Talla {
  const t = new Talla(), n = 26, L = 0.98, eje = (k: number, s: number): V3 => { const c = 0.022 * k * k, w = (0.047 - 0.012 * k) * (k > 0.93 ? (1 - k) / 0.07 : 1); return v3(0, 0.12 + L * k, -c + (s - 0.5) * w * 2 + (k > 0.93 ? 0.02 * (k - 0.93) / 0.07 : 0)); };
  t.tinte(0xffffff); const franjas: [number, number, number, number][] = [[1, 0.0032, 0.68, 0.0062], [0.68, 0.0062, 0, 0.0002]]; // lomo a nervio y nervio a filo: [s, grosor] en cada borde
  for (let i = 0; i < n; i++) for (const l of [-1, 1]) for (const [s0, g0, s1, g1] of franjas) { const a = i / n, b = (i + 1) / n, P1 = (k: number, s: number, g: number): V3 => { const p = eje(k, s); return v3(p.x + g * l * (k > 0.93 ? (1 - k) / 0.07 : 1), p.y, p.z); }, q: [V3, number, number][] = [[P1(a, s0, g0), a, 1 - s0], [P1(a, s1, g1), a, 1 - s1], [P1(b, s1, g1), b, 1 - s1], [P1(b, s0, g0), b, 1 - s0]], ini = t.dato.length; if (l > 0) t.cuad(q[0][0], q[1][0], q[2][0], q[3][0]); else t.cuad(q[3][0], q[2][0], q[1][0], q[0][0]); (l > 0 ? [0, 1, 2, 0, 2, 3] : [3, 2, 1, 3, 1, 0]).forEach((v, m) => { t.dato[ini + m * 3] = 1; t.dato[ini + m * 3 + 1] = q[v][1]; t.dato[ini + m * 3 + 2] = q[v][2]; }); }
  t.extra = [0, 0, 0]; t.tinte(P.paja, 0.9).cuerpo([[0.112, 0.0085, 0.036], [0.15, 0.0078, 0.0355], [0.156, 0.006, 0.034]], 5, 14, { cantos: [1] }); // habaki
  en(t, mt(0, 0.104, 0, 0, Math.PI / 2, 0), () => { t.tinte(METAL, 1.5).placa([[-0.034, -0.012], [0.034, -0.012], [0.06, 0.004], [0.112, 0.05], [0.07, 0.036], [0.034, 0.014], [-0.034, 0.014], [-0.052, 0.006], [-0.074, -0.03], [-0.05, -0.02]], 0.03, 0.007); t.tinte(P.paja, 0.8).placa([[-0.02, -0.007], [0.026, -0.007], [0.034, 0.002], [0.02, 0.009], [-0.02, 0.009]], 0.037, 0.003); }); // guarda recta: un ala sube y la otra baja
  t.tinte(P.paja, 0.8).cuerpo([[0.082, 0.02, 0.028], [0.085, 0.0225, 0.031], [0.096, 0.0225, 0.031], [0.098, 0.02, 0.028]], 2.4, 16, { cantos: [1, 2] }); t.tinte(CUERO, 1.2).cuerpo([[-0.158, 0.0165, 0.0235], [-0.1, 0.0155, 0.022], [-0.02, 0.0158, 0.0225], [0.086, 0.018, 0.026]], 2.4, 16);
  for (let i = 0; i < 13; i++) { const y = 0.074 - i * 0.018, r = 1 + 0.1 * Math.abs(i / 13 - 0.55); en(t, mt(0, y, 0, 0.16), () => t.tinte(i % 4 === 3 ? METAL : TELA, i % 4 === 3 ? 1.6 : 1).cuerpo([[-0.0085, 0.0165 * r, 0.0235 * r], [-0.004, 0.0205 * r, 0.0275 * r], [0.004, 0.0205 * r, 0.0275 * r], [0.0085, 0.0165 * r, 0.0235 * r]], 2.4, 14, { tapas: false })); }
  t.tinte(P.paja, 0.75).cuerpo([[-0.176, 0.012, 0.018], [-0.172, 0.0205, 0.029], [-0.156, 0.0215, 0.03], [-0.152, 0.019, 0.027]], 2.4, 16, { cantos: [1, 2] }); return t;
}
/** Lanzacohetes tallado con la boca hacia +Y (después se acuesta) y la mira hacia +Z. */
function lanza(d: Talla): void {
  d.tinte(METAL, 1.35).torno([[0.03, -0.24], [0.058, -0.22], [0.066, -0.16], [0.05, -0.1], [0.064, -0.05], [0.068, 0.06], [0.072, 0.3], [0.075, 0.46], [0.088, 0.54], [0.108, 0.61], [0.112, 0.635], [0.104, 0.65], [0.088, 0.645], [0.07, 0.56], [0.066, 0.3], [0.001, 0.28]], 24, { cantos: [1, 2, 3, 10, 11, 12], sombra: [1, 1, 1, 0.7, 1, 1, 1, 1, 1, 1, 1, 1, 0.8, 0.35, 0.2, 0.15], tapas: false });
  d.tinte(P.paja, 0.8); for (const [y, r] of [[-0.06, 0.0635], [0.1, 0.069], [0.44, 0.075]]) cincho(d, y, r, 0.026, 0.0065, 24); d.tinte(METAL, 1.6); remaches(d, 10, 0.076, 0.485, 0.006);
  d.tinte(0x24243a, 1.6); for (const s of [-1, 1]) { d.tubo([v3(s * 0.05, -0.12, 0.045), v3(s * 0.082, -0.04, 0.05), v3(s * 0.086, 0.2, 0.046), v3(s * 0.074, 0.4, 0.04)], [0.013, 0.0145, 0.0145, 0.011], 9, { pasos: 4 }); d.tinte(P.paja, 0.7).tubo([v3(s * 0.0855, 0.05, 0.049), v3(s * 0.0865, 0.075, 0.049)], [0.018, 0.018], 9, { pasos: 1, cantos: true }).tinte(0x24243a, 1.6); }
  for (let i = 0; i < 4; i++) en(d, mt(0, 0.585, 0, 0, Math.PI / 4 + (i / 4) * TAU, 0), () => { d.tinte(METAL, 1.6); en(d, mt(0, 0, 0.096, 0, Math.PI / 2, 0), () => hoz(d, [[0.02, -0.12], [-0.004, -0.04], [-0.022, 0.03], [-0.03, 0.09]], [0.012, 0.034, 0.03, 0], 0.012, 0.008)); });
  d.tinte(CUERO, 1.6).cuerpo([[0.13, 0.017, 0.012, 0, 0.084], [0.15, 0.021, 0.02, 0, 0.088], [0.33, 0.021, 0.02, 0, 0.091], [0.36, 0.012, 0.01, 0, 0.088]], 4, 12); d.tinte(P.paja, 0.9); en(d, mt(0, 0.34, 0.112), () => d.rosca(v3(), v3(1), v3(0, 0, 1), 0.017, 0.0032, 16, 5)); d.tubo([v3(0, 0.52, 0.09), v3(0, 0.52, 0.128)], [0.004, 0.003], 6, { pasos: 1 });
  d.extra = [2, 0, 0]; d.tinte(P.peligro); for (let i = 0; i < 6; i++) d.tubo([v3(-0.013, 0.165 + i * 0.029, 0.109), v3(0.013, 0.165 + i * 0.029, 0.109)], [[0.005, 0.0035], [0.005, 0.0035]], 5, { pasos: 1 }); d.torno([[0.058, 0.4], [0.045, 0.46], [0.02, 0.51], [0.001, 0.53]], 14, { tapas: false }); d.extra = [0, 0, 0];
}
/** Escopeta de dos caños para la otra mano, apuntando a −Z. */
function dosCanos(i: Talla): void {
  for (const s of [-1, 1]) en(i, mt(s * 0.0245, 0.026, 0, -Math.PI / 2), () => { i.tinte(METAL, 1.4).torno([[0.019, 0], [0.0225, 0.02], [0.0225, 0.1], [0.0195, 0.12], [0.018, 0.36], [0.021, 0.38], [0.0225, 0.405], [0.0175, 0.41], [0.0145, 0.39], [0.001, 0.36]], 14, { cantos: [2, 6, 7], sombra: [1, 1, 1, 1, 1, 1, 1, 0.8, 0.3, 0.15], tapas: false }); i.tinte(P.paja, 0.8); for (const y of [0.125, 0.25, 0.352]) cincho(i, y, 0.0186, 0.014, 0.0035, 14); });
  i.tinte(METAL, 1.2).tubo([v3(0, 0.024, 0.07), v3(0, 0.022, 0.0), v3(0, 0.022, -0.1)], [[0.026, 0.024], [0.041, 0.031], [0.043, 0.027]], 14, { e: 3.4, pasos: 2, arriba: v3(0, 1) }); i.tinte(P.paja, 0.8); for (const s of [-1, 1]) { en(i, mt(s * 0.042, 0.022, -0.04, 0, s * (Math.PI / 2), 0), () => hoz(i, [[-s * 0.05, 0.004], [0, 0.012], [s * 0.045, -0.006]], [0, 0.018, 0], 0.006, 0.004)); i.tubo([v3(s * 0.018, 0.045, 0.045), v3(s * 0.02, 0.068, 0.056), v3(s * 0.02, 0.076, 0.078)], [0.006, 0.0055, 0.003], 6, { pasos: 3 }); }
  i.tinte(0x5a3b2a, 1.1).tubo([v3(0, 0.016, 0.05), v3(0, -0.015, 0.045), v3(0, -0.07, 0.015), v3(0, -0.115, 0.012)], [[0.02, 0.026], [0.018, 0.024], [0.017, 0.022], [0.021, 0.027]], 10, { pasos: 3, arriba: v3(0, 0, 1) }).tubo([v3(0, 0.002, -0.12), v3(0, -0.004, -0.2), v3(0, 0.004, -0.27)], [[0.03, 0.014], [0.034, 0.019], [0.026, 0.01]], 10, { pasos: 3 });
}
/** Disco dentado con rayos curvos y una gema al centro; eje Y. */
function disco(d: Talla): void {
  d.tinte(METAL, 1.3).torno([[0.094, -0.008], [0.118, -0.0125], [0.136, -0.009], [0.146, 0], [0.136, 0.009], [0.118, 0.0125], [0.094, 0.008], [0.094, -0.008]], 40, { cantos: [1, 2, 3, 4, 5, 6], tapas: false }); d.tinte(P.paja, 0.8); for (const s of [-1, 1]) d.rosca(v3(0, s * 0.011, 0), v3(1), v3(0, 0, 1), 0.107, 0.0036, 36, 5);
  vuelta(16, (a) => en(d, mt(Math.sin(a) * 0.137, 0, Math.cos(a) * 0.137, -Math.PI / 2, 0, a), () => { d.tinte(0xaab3c4); hoz(d, [[0, 0.008], [0.004, -0.018], [0.022, -0.044]], [0.044, 0.032, 0], 0.012, 0.009, 0, 3); }));
  vuelta(6, (a) => { d.tinte(METAL, 1.6).tubo([v3(Math.sin(a) * 0.036, 0, Math.cos(a) * 0.036), v3(Math.sin(a + 0.3) * 0.068, 0, Math.cos(a + 0.3) * 0.068), v3(Math.sin(a + 0.36) * 0.098, 0, Math.cos(a + 0.36) * 0.098)], [[0.011, 0.012], [0.006, 0.009], [0.011, 0.0085]], 7, { pasos: 4 }); for (const s of [-1, 1]) d.tinte(P.paja, 0.8).remache(v3(Math.sin(a) * 0.124, s * 0.0115, Math.cos(a) * 0.124), v3(0, s, 0), 0.005); });
  d.tinte(CUERO, 1.6).torno([[0.03, -0.02], [0.044, -0.015], [0.047, 0], [0.044, 0.015], [0.03, 0.02]], 20, { cantos: [1, 3] }); d.tinte(P.paja, 0.85); for (const s of [-1, 1]) d.rosca(v3(0, s * 0.018, 0), v3(1), v3(0, 0, 1), 0.031, 0.0042, 22, 6);
  d.extra = [2, 0, 0]; d.tinte(P.impulsoF); for (const s of [-1, 1]) { const an = ([[0.027, 0.018], [0.02, 0.027], [0.001, 0.03]] as const).map(([r, y]) => Array.from({ length: 8 }, (_, j) => { const b = s * (j / 8) * TAU; return v3(Math.sin(b) * r, s * y, Math.cos(b) * r); })); d.anillos(an, { suave: false, cantos: true, tapas: false }); } d.extra = [0, 0, 0];
}
/** Carrete de acero con su hilo vivo; eje Y. */
function carrete(c: Talla): void {
  c.extra = [0, 0, 0]; for (const s of [-1, 1]) { c.tinte(METAL, 1.4).torno([[0.03, -0.01], [0.074, -0.009], [0.084, -0.003], [0.084, 0.003], [0.074, 0.009], [0.03, 0.01]], 26, { cantos: [1, 2, 3, 4] }, 0, s * 0.077, 0); c.tinte(P.paja, 0.8).rosca(v3(0, s * 0.0865, 0), v3(1), v3(0, 0, 1), 0.06, 0.0034, 26, 5); vuelta(6, (a) => c.tubo([v3(Math.sin(a) * 0.026, s * 0.0875, Math.cos(a) * 0.026), v3(Math.sin(a + 0.35) * 0.044, s * 0.0885, Math.cos(a + 0.35) * 0.044), v3(Math.sin(a + 0.3) * 0.06, s * 0.0865, Math.cos(a + 0.3) * 0.06)], [0.0035, 0.0045, 0.0025], 5, { pasos: 2 })); }
  c.tinte(P.paja, 0.85).torno([[0.026, 0.085], [0.028, 0.098], [0.016, 0.106], [0.012, 0.116], [0.018, 0.124], [0.001, 0.134]], 14, { cantos: [1] }); for (let k = 0; k < 11; k++) { const y = -0.061 + k * 0.0122, viva = k % 4 === 1; c.extra = [viva ? 2 : 0, 0, 0]; c.tinte(viva ? P.cobre : 0xb9c4c8, viva ? 0.85 : 0.8).rosca(v3(0, y, 0), v3(1), v3(0, 0, 1), 0.05 - Math.abs(k - 5) * 0.0012, 0.0074, 24, 6); } c.extra = [0, 0, 0];
}
export class Arma {
  escena = new Scene(); camara = new PerspectiveCamera(58, 1, 0.01, 10); private mat = matArma(); private brazo = new Group(); private izq = new Group(); private id: ClaseId; private balanceo = 0; private vaiven = v3(); private empuje = v3(); private golpe = 0; private retro = 0; private retro2 = 0; private atrapa = 0; private pose: Pose = [0.27, -0.6, -0.5, -0.62, -0.32, 0.32]; private arco: Mesh; private arcoT = 9; private mov = 0; private sacudon = 0; private brazos: { m: Mesh; en: Vector3; de: Group; hombro: Vector3 }[] = [];
  constructor(id: ClaseId) {
    this.id = id; this.escena.add(this.brazo, this.izq); const d = new Talla(), i = new Talla(); d.extra = i.extra = [0, 0, 0];
    if (id === 'cazador') { const k = katana(); mano(k, 0.012, 0.045, 0.012, 1); mano(k, -0.01, -0.1, 0.02, -1); this.brazo.add(new Mesh(k.geometria(), this.mat)); mano(i, 0, 0, 0, -1); }
    else if (id === 'artillera') {
      lanza(d);
      const g = new Mesh(d.geometria().rotateX(-Math.PI / 2), this.mat), h = new Talla(); mano(h, 0, -0.125, 0.02, 1); mango(h, 0, 0.02 + HUECO, -0.2, -0.055); this.brazo.add(g, new Mesh(h.geometria(), this.mat));
      dosCanos(i); mano(i, 0, -0.068, 0.045, -1);
    } else if (id === 'hilandera') { // tres agujas que nacen de un mismo mango; en la otra mano, el carrete montado en el suyo
      mano(d, 0, 0, 0, 1); mango(d, 0, HUECO, -0.082, 0.07); d.tinte(METAL, 1.5).tubo([v3(-0.036, 0.083, HUECO), v3(0, 0.078, HUECO), v3(0.036, 0.083, HUECO)], [0.0125, 0.0165, 0.0125], 10, { pasos: 2 });
      for (const [a, l] of [[-0.2, 0.5], [0, 0.6], [0.2, 0.5]]) {
        const b = v3(a * 0.15, 0.078, HUECO), f = v3(a * 0.15 + Math.sin(a) * l, 0.078 + Math.cos(a) * l, HUECO - 0.03), q = (k: number): V3 => v3(b.x + (f.x - b.x) * k, b.y + (f.y - b.y) * k, b.z + (f.z - b.z) * k);
        d.tinte(0xb4bccb).tubo([b, q(0.5), f], [0.0068, 0.0058, 0.0004], 8, { pasos: 1 }); d.tinte(P.paja, 0.85); for (const k of [0.03, 0.3]) d.tubo([q(k), q(k + 0.022)], [0.0112, 0.0112], 8, { pasos: 1, cantos: true }); d.extra = [2, 0, 0]; d.tinte(P.cobre); for (let e = 0; e < 7; e++) d.tubo([q(0.062 + e * 0.033), q(0.081 + e * 0.033)], [0.0098, 0.0092], 7, { pasos: 1 }); d.extra = [0, 0, 0];
      }
      this.brazo.add(new Mesh(d.geometria(), this.mat)); const c = new Talla(); carrete(c); mano(i, 0, 0, 0, -1); mango(i, 0, HUECO, -0.082, 0.074); this.izq.add(new Mesh(c.geometria(), this.mat)); this.izq.children[0].position.set(0, 0.142, HUECO); this.izq.children[0].scale.setScalar(0.68);
    } else { const h = new Talla(); mano(h, 0, 0, 0, 1); mango(h, 0, HUECO, -0.082, 0.082); disco(d); this.brazo.add(new Mesh(h.geometria(), this.mat), new Mesh(d.geometria(), this.mat)); this.brazo.children[1].position.set(0, 0.106, HUECO); mano(i, 0, 0, 0, -1); }
    this.izq.add(new Mesh(i.geometria(), this.mat)); const ga = antebrazo().geometria().rotateX(Math.PI / 2), pon = (de: Group, x: number, y: number, z: number, lado: number): void => { const m = new Mesh(ga, this.mat); this.escena.add(m); this.brazos.push({ m, en: new Vector3(x, y, z), de, hombro: new Vector3(lado * 0.42, -0.62, 0.12) }); };
    if (id === 'cazador') { pon(this.brazo, 0.012, 0.045, 0.05, 1); pon(this.brazo, -0.01, -0.1, 0.05, -1); } else pon(this.brazo, 0, id === 'artillera' ? -0.125 : 0, id === 'artillera' ? 0.07 : 0.05, 1); pon(this.izq, 0, id === 'artillera' ? -0.068 : 0, id === 'artillera' ? 0.095 : 0.05, -1);
    this.arco = new Mesh(new RingGeometry(0.62, 1.2, 48, 1, -0.95, 1.9), new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: new Color(P.hilo) } }, vertexShader: 'varying vec2 q; void main(){ q = vec2(atan(position.y,position.x), length(position.xy)); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float k; uniform vec3 c; varying vec2 q; void main(){ float a = (q.x+.95)/1.9, e = smoothstep(0.,.08,k*1.5-a)*smoothstep(-.15,.75,a-k*1.5+.62), w = sin(a*3.1416); float b = smoothstep(1.2-.5*w, 1.2, q.y)*step(q.y,1.19); float f = smoothstep(.93,1.17,q.y); gl_FragColor = vec4(c*(.5+2.4*f)*b*e*(1.-k), b*e); }' }));
    this.arco.visible = false; this.escena.add(this.arco);
  }
  /** En el menú: el arma sostenida en el aire, girando apenas para que se vea entera. */
  exhibir(dt: number, sol: Vector3, quieta: boolean): void {
    this.muestra += dt; const t = quieta ? 0 : this.muestra, e = quieta ? 1 : sale(this.muestra / 0.55), a = Math.sin(t * 0.7) * 0.22, b = Math.sin(t * 1.1) * 0.008 - (1 - e) * 0.5, u = this.mat.uniforms; u.uSol.value.copy(sol); u.uFrac.value = 0.3 + 0.12 * Math.sin(t * 0.5); u.uBrillo.value = quieta ? 0 : Math.max(0, 0.8 - this.muestra * 1.2);
    const P1: Record<ClaseId, Pose> = { cazador: [0.17, -0.36, -0.98, -0.12, 0.35, 0.36], artillera: [0.2, -0.27, -1, 0.3, 0.5, 0], pendulo: [0.05, -0.12, -0.72, 1, 0.1, 0], hilandera: [0.17, -0.3, -0.9, -0.25, 0.1, -0.15] }, P2: Pose = this.id === 'artillera' ? [-0.21, -0.27, -0.94, 0.3, -0.4, 0] : [-0.17, -0.3, -0.84, 0.1, 0.3, 0.12];
    for (const [o, p, s] of [[this.brazo, P1[this.id], 1], [this.izq, P2, -1]] as const) { o.position.set(p[0], p[1] + b, p[2]); o.rotation.set(p[3], p[4] + a * s, p[5] + a * 0.2); } this.izq.visible = this.id === 'artillera' || this.id === 'hilandera'; if (this.id === 'pendulo') this.brazo.children[1].rotation.y = t * 1.4; if (this.id === 'hilandera') this.izq.children[0].rotation.y = t * 0.8; this.asir(false);
  }
  private muestra = 0;
  /** Orienta cada antebrazo desde su muñeca hacia el hombro. */
  private asir(cuerda: boolean): void { this.brazos.forEach((b, n) => { b.m.visible = n < this.brazos.length - 1 ? !(cuerda && n === 1) : this.izq.visible; b.de.updateMatrix(); b.m.position.copy(b.en).applyMatrix4(b.de.matrix); b.m.lookAt(b.hombro); }); }
  liberar(): void { this.escena.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); }); this.mat.dispose(); (this.arco.material as ShaderMaterial).dispose(); }
  suceso(s: Sucedido): void {
    if (s.t === 'corte') { this.arcoT = 0; const n = s.d.n as number; const a = n === 1 ? -0.7 : n === 2 ? -1.4 : 0.06; this.arco.rotation.z = a; this.arco.scale.y = n === 2 ? 1 : -1; this.arco.position.set(-Math.cos(a) * 0.95, -Math.sin(a) * 0.95 - 0.06, -0.95); }
    else if (s.t === 'cohete') this.retro = 1; else if (s.t === 'escopeta') this.retro2 = 1; else if (s.t === 'atrapa') this.atrapa = 1; else if (s.t === 'disco' || s.t === 'aguja') this.golpe = 1; else if (s.t === 'hilo' || s.t === 'jala' || s.t === 'cierre' || s.t === 'honda') this.retro2 = 1; else if (s.t === 'aterriza') { this.sacudon = Math.min(1, s.d.v / 24); this.empuje.y -= Math.min(14, s.d.v * 0.45); } else if (s.t === 'parry' && s.d.perfecto) this.mat.uniforms.uBrillo.value = 1;
  }
  /** Punto del mundo que en pantalla cae justo sobre la mano izquierda: de ahí sale la cuerda. */
  mano(cam: PerspectiveCamera): { x: number; y: number; z: number } { const p = this.izq.position.clone().project(this.camara); p.z = 0.5; p.unproject(cam).sub(cam.position).normalize().add(cam.position); return v3(p.x, p.y, p.z); }
  actualizar(g: Partida, dt: number, frac: number, sol: Vector3, dyaw: number, dpitch: number, roll: number): void {
    const j = g.jugador, u = this.mat.uniforms, v = j.rapidez; u.uSol.value.copy(sol); u.uFrac.value = frac; u.uBrillo.value = Math.max(0, u.uBrillo.value - dt * 3); for (const k of ['golpe', 'retro', 'retro2', 'atrapa', 'sacudon'] as const) this[k] = Math.max(0, this[k] - dt * (k === 'retro' ? 3.2 : k === 'sacudon' ? 4 : 5));
    this.balanceo += dt * (j.enSuelo && !j.slide && !j.riel ? v * 0.95 : 1.2); this.mov += ((j.enSuelo && !j.slide ? Math.min(1, v / 9) : 0.12) - this.mov) * Math.min(1, dt * 9); const pesa = this.id === 'artillera' ? 0.75 : 1, h = Math.min(dt, 0.033), V = this.vaiven, E = this.empuje; for (const [k, m] of [['x', Math.max(-1, Math.min(1, dyaw * 9))], ['y', Math.max(-1, Math.min(1, dpitch * 9 + j.vel.y * 0.022))]] as const) { E[k] += ((m - V[k]) * 170 * pesa - E[k] * 15) * h; V[k] += E[k] * h; } // el arma cuelga de un resorte: llega tarde y se pasa apenas
    const bx = Math.sin(this.balanceo) * 0.014 * this.mov, by = -Math.abs(Math.cos(this.balanceo)) * 0.018 * this.mov - this.sacudon * 0.07; let p: Pose, q: Pose | null = [-0.34, -0.5, -0.5, 0.3, 0, 0]; let rap = 16; const cl = g.clase;
    if (cl instanceof Cazador) {
      p = [0.27, -0.27, -0.5, -0.62, -0.32, 0.32]; if (j.slide) p = [0.24, -0.2, -0.46, -0.25, -0.5, 0.95]; if (j.pared) p = [0.24, -0.24, -0.48, -0.9, -0.4, 0.2 + j.pared.lado * 0.5]; if (cl.gancho) q = [-0.24, -0.16, -0.62, 1.0, 0.15, 0.1]; if (cl.embiste) { p = [0.06, -0.2, -0.62, -1.45, 0.05, 0.1]; rap = 40; } if (cl.tajo) p = [0.33, -0.12, -0.36, 0.35, -0.9, 1.1];
      if (cl.corte) { const k = cl.corte.t / N.katana.corte, a = sale(k / 0.42); rap = 90; const D: [Pose, Pose][] = [[[0.34, 0.02, -0.5, -0.2, -0.2, -0.5], [-0.26, -0.3, -0.5, -1.35, 0.7, 1.35]], [[-0.24, -0.2, -0.5, -0.8, 0.6, 1.5], [0.38, -0.02, -0.48, -1.0, -0.5, -0.9]], [[0.12, 0.12, -0.42, 0.55, -0.1, 0.05], [0.08, -0.42, -0.55, -2.1, 0, 0.05]]]; const [x, y] = D[cl.corte.n - 1]; p = entre(x, y, a); }
      else if (cl.tDesvio < N.desvio.ventana) { p = [0.2, -0.14, -0.5, -0.12, 0.25, 1.35]; rap = 50; }
    } else if (cl instanceof Artillera) { p = [0.4, -0.37 - this.retro * 0.03, -0.62 + this.retro * 0.16, this.retro * 0.35, 0.1, 0]; q = [-0.4, -0.38, -0.6 + this.retro2 * 0.17, this.retro2 * 0.55, -0.1, 0]; if (cl.planea) { p = [0.46, -0.32, -0.62, 0.25, -0.2, -0.35]; q = [-0.46, -0.32, -0.62, 0.25, 0.2, 0.35]; } if (j.slide) p[5] = 0.35; }
    else if (cl instanceof Hilandera) { const r = this.golpe, t = this.retro2; p = [0.27 + 0.03 * r, -0.25 + 0.03 * r, -0.52 - 0.1 * r, -0.72 - 0.45 * r, -0.2, 0.3]; q = [-0.29, -0.29, -0.52, -0.2, 0.25, -0.14]; rap = r > 0 ? 45 : 16; if (cl.marca) q = [-0.2, -0.17, -0.66, 0.9, 0.1, 0.1]; if (t > 0) { q = [-0.38 + 0.12 * t, -0.3 + 0.12 * t, -0.42 - 0.2 * t, 0.2 + 0.9 * t, 0.3, 0.5 * t]; rap = 40; } if (cl.cierre) { p = [0.12, -0.2, -0.55, -0.35, 0.2, 0.6]; q = [-0.12, -0.22, -0.55, -0.35, -0.2, -0.5]; rap = 40; } if (cl.tension > 0) p = [0.3, -0.2 - 0.05 * cl.tension, -0.42, -0.4, -0.3, 0.75]; this.izq.children[0].rotation.y += dt * (t * 30 + 0.4); }
    else { const pd = cl as Pendulo, m = pd.disco.modo === 'mano'; p = m ? [0.29, -0.27, -0.52, -0.72, -0.25, 0.3] : [0.27, -0.24, -0.52, -0.5, -0.1, 0.15]; if (this.golpe > 0) { const k = 1 - this.golpe; p = entre([0.42, -0.12, -0.38, -0.3, -0.7, 0.2], [0.08, -0.2, -0.66, -1.3, 0.4, 0.2], sale(k * 1.6)); rap = 60; } if (this.atrapa > 0) p = [0.29, -0.24, -0.52 + this.atrapa * 0.1, -0.5, -0.25, 0.3]; if (pd.lance) p = [0.15, -0.16, -0.6, -0.9, 0, 0.1]; this.brazo.children[1].visible = m; this.brazo.children[1].rotation.y += dt * (m ? 2 : 0); }
    this.pose = entre(this.pose, p, Math.min(1, dt * rap)); const s = this.vaiven, pon = (o: Group, a: Pose, k: number): void => { o.position.set(a[0] + bx * k + s.x * 0.03, a[1] + by + s.y * 0.025, a[2] - 0.1); o.rotation.set(a[3] + s.y * 0.1, a[4] + s.x * 0.14, a[5] + roll * 0.7 + s.x * 0.08); };
    pon(this.brazo, this.pose, 1); this.izq.visible = this.id !== 'cazador' || (cl instanceof Cazador && !!cl.gancho); if (q) pon(this.izq, q, -1); const cuerda = this.id === 'cazador' && this.izq.visible; this.asir(cuerda);
    this.arcoT += dt; const k = this.arcoT / 0.2; this.arco.visible = k < 1; (this.arco.material as ShaderMaterial).uniforms.k.value = k;
  }
}
