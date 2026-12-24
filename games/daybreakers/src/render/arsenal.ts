// Las armas de los cuatro oficios, dos por cada uno. Son herramientas del taller donde se hizo el Día: primero se entiende qué herramienta es y después que pega.
// Todo lo que se empuña pasa por HUECO a lo largo de Y. Cada oficio tiene su color: madera y latón, terracota, latón y azul, y laca negra.
import { v3, type V3 } from '../sim/vec.ts';
import { BARRO, COBALTO, MARFIL, TAU, cincho, en, hoz, mt, remaches, vuelta } from './forja.ts';
import { P } from './paleta.ts';
import type { Talla } from './talla.ts';

export const CUERO = 0x1b1c2a, METAL = 0x3a3d52, TELA = 0x3d3a5e, NEGRO = 0x23222f, MADERA = 0x7a4a34, ACERO = 0xaab3c4, /** Latón viejo, tirando a ámbar. */ LATON = 0xf0a434;
/** Centro del hueco que deja el puño: todo lo que se empuña pasa por acá, a lo largo de Y. */
export const HUECO = -0.027;
/** Mango forrado que atraviesa el puño, de y0 a y1, con su pomo. */
export function mango(t: Talla, x: number, z: number, y0: number, y1: number): void {
  t.extra = [0, 0, 0]; t.tinte(CUERO, 1.3).tubo([v3(x, y0, z), v3(x, y1, z)], [0.0165, 0.0165], 12, { pasos: 1 }); const n = Math.floor((y1 - y0) / 0.017);
  for (let k = 0; k < n; k++) t.tinte(k % 4 === 3 ? METAL : TELA, k % 4 === 3 ? 1.6 : 1.1).tubo([v3(x, y0 + 0.004 + k * 0.017, z), v3(x, y0 + 0.017 + k * 0.017, z)], [0.0198, 0.0198], 12, { pasos: 1, tapas: false });
  t.tinte(LATON, 0.8); for (const [y, h] of [[y0 - 0.016, 0.018], [y1 - 0.004, 0.014]]) t.tubo([v3(x, y, z), v3(x, y + h, z)], [0.0245, 0.0245], 12, { pasos: 1, cantos: true });
}
/** Cachas de madera torneada para dos manos, con anillos de latón. */
function cachas(t: Talla, y0: number, y1: number): void {
  const q = (k: number): number => y0 + (y1 - y0) * k; t.tinte(MADERA, 1.35).cuerpo([[q(0), 0.0175, 0.0225], [q(0.12), 0.0205, 0.0265], [q(0.32), 0.0165, 0.0225], [q(0.5), 0.0195, 0.0255], [q(0.7), 0.0165, 0.0225], [q(0.92), 0.0195, 0.026], [q(1), 0.018, 0.024]], 2.4, 16);
  t.tinte(LATON, 0.8); for (const k of [0.02, 0.5, 0.97]) t.cuerpo([[q(k) - 0.004, 0.018, 0.024], [q(k) - 0.0025, 0.0215, 0.0275], [q(k) + 0.0025, 0.0215, 0.0275], [q(k) + 0.004, 0.018, 0.024]], 2.4, 16, { tapas: false });
}
/** Hoja en el plano YZ, con el filo hacia −Z. `borde(k)` da [y, z] del lomo y del filo; la Línea de Temple corre de la base a la punta. */
function filo(t: Talla, n: number, g: number, borde: (k: number) => [[number, number], [number, number]]): void {
  t.tinte(0xffffff); const P1 = (k: number, s: number, x: number): V3 => { const [l, f] = borde(k); return v3(x, f[0] + (l[0] - f[0]) * s, f[1] + (l[1] - f[1]) * s); }, fino = (k: number): number => Math.min(1, (1 - k) / 0.1);
  for (let i = 0; i < n; i++) for (const l of [-1, 1]) for (const [s0, g0, s1, g1] of [[1, g * 0.55, 0.62, g], [0.62, g, 0, 0.0002]]) {
    const a = i / n, b = (i + 1) / n, q: [V3, number, number][] = [[P1(a, s0, g0 * l * fino(a)), a, 1 - s0], [P1(a, s1, g1 * l * fino(a)), a, 1 - s1], [P1(b, s1, g1 * l * fino(b)), b, 1 - s1], [P1(b, s0, g0 * l * fino(b)), b, 1 - s0]], ini = t.dato.length;
    if (l > 0) t.cuad(q[0][0], q[1][0], q[2][0], q[3][0]); else t.cuad(q[3][0], q[2][0], q[1][0], q[0][0]); (l > 0 ? [0, 1, 2, 0, 2, 3] : [3, 2, 1, 3, 1, 0]).forEach((v, m) => { t.dato[ini + m * 3] = 1; t.dato[ini + m * 3 + 1] = q[v][1]; t.dato[ini + m * 3 + 2] = q[v][2]; });
  }
  t.extra = [0, 0, 0];
}

/** EL SABLE: con él se probó el filo del Día. Hoja ancha de segar, doce remaches en el lomo (uno por hora), guardamano y la piedra de afilar por pomo. */
export function sable(t: Talla): void {
  const L = 0.9, curva = (k: number): number => 0.012 + 0.1 * k * k, ancho = (k: number): number => 0.05 + 0.034 * Math.sin(Math.min(1, k / 0.8) * 1.5);
  const borde = (k: number): [[number, number], [number, number]] => { const c = curva(k), w = ancho(k), p = Math.max(0, (k - 0.78) / 0.22); return [[0.125 + L * k, c + w * 0.42 - w * 0.5 * p * p], [0.125 + L * k + 0.03 * p, c - w * 0.58 + w * 0.5 * p * p]]; };
  filo(t, 28, 0.0062, borde);
  for (let i = 0; i < 12; i++) { const [l] = borde(0.07 + i * 0.058); for (const s of [-1, 1]) t.tinte(LATON, 0.95).remache(v3(s * 0.0042, l[0], l[1] - 0.011), v3(s), i % 3 ? 0.0038 : 0.006); }
  t.tinte(LATON, 0.85).cuerpo([[0.108, 0.011, 0.034], [0.15, 0.0095, 0.033], [0.166, 0.0075, 0.026]], 4, 14, { cantos: [1] });
  en(t, mt(0, 0.102, 0, 0, Math.PI / 2, 0), () => { t.tinte(LATON, 0.8).placa([[-0.05, -0.024], [0.034, -0.03], [0.074, -0.014], [0.082, 0], [0.074, 0.014], [0.034, 0.03], [-0.05, 0.024], [-0.07, 0]], 0.012, 0.004); });
  t.tinte(LATON, 0.8).tubo([v3(0, 0.1, -0.07), v3(0, 0.085, -0.096), v3(0, 0.03, -0.108), v3(0, -0.06, -0.106), v3(0, -0.135, -0.086), v3(0, -0.168, -0.028)], [[0.005, 0.014], [0.005, 0.021], [0.005, 0.026], [0.005, 0.023], [0.005, 0.016], [0.005, 0.011]], 10, { pasos: 4, arriba: v3(1) }); // guardamano ancho, como el de una guadaña
  t.tinte(METAL, 1.8); for (const y of [0.045, -0.02, -0.085]) t.remache(v3(0, y, -0.1125), v3(0, 0, -1), 0.0065);
  cachas(t, -0.155, 0.096); t.tinte(LATON, 0.8).cuerpo([[-0.178, 0.018, 0.024], [-0.172, 0.024, 0.031], [-0.158, 0.024, 0.031], [-0.153, 0.019, 0.025]], 3, 16, { cantos: [1, 2] });
  t.tinte(0x8d8a94, 0.95).cuerpo([[-0.25, 0.012, 0.018], [-0.243, 0.0165, 0.024], [-0.21, 0.0155, 0.022], [-0.176, 0.0175, 0.025]], 4, 12, { cantos: [1] }); t.tinte(MARFIL, 1.1).cuerpo([[-0.216, 0.0185, 0.0265], [-0.206, 0.0185, 0.0265]], 4, 12, { cantos: true }); // la piedra, gastada al medio
}
/** LA MEDIA TIJERA: media tijera de cortar horas, con su tornillo suelto y el ojo del mango por pomo. */
export function mediaTijera(t: Talla): void {
  const L = 1.12, borde = (k: number): [[number, number], [number, number]] => { const w = 0.108 * Math.pow(1 - k, 0.62) + 0.004; return [[0.15 + L * k, -0.052 + w + 0.014 * Math.sin(k * 3)], [0.15 + L * k, -0.052]]; };
  filo(t, 26, 0.0095, borde); t.tinte(METAL, 1.6); for (const s of [-1, 1]) t.tubo([v3(s * 0.008, 0.26, 0.012), v3(s * 0.0095, 0.55, 0.004), v3(s * 0.007, 0.9, -0.018)], [[0.0012, 0.006], [0.0012, 0.0055], [0.0008, 0.002]], 6, { pasos: 3, arriba: v3(0, 0, 1) }); // canal
  t.tinte(METAL, 1.55).tubo([v3(0, 0.27, 0.004), v3(0, 0.2, 0.004), v3(0, 0.13, 0.002), v3(0, 0.08, 0)], [[0.011, 0.05], [0.0135, 0.062], [0.013, 0.046], [0.015, 0.024]], 14, { pasos: 3, arriba: v3(0, 0, 1), e: 3 });
  en(t, mt(0, 0.198, 0.004, 0, 0, -Math.PI / 2), () => { t.tinte(LATON, 0.85).torno([[0.036, -0.02], [0.04, -0.016], [0.04, 0.016], [0.036, 0.02], [0.02, 0.023], [0.001, 0.0235]], 22, { cantos: [1, 2, 3] }); t.tinte(CUERO, 1).recta(0, 0.0235, 0, 0.05, 0.003, 0.0085).recta(0, -0.0205, 0, 0.05, 0.003, 0.0085); }); // el tornillo que juntaba las dos mitades
  cachas(t, -0.155, 0.092); t.tinte(LATON, 0.8).cuerpo([[-0.172, 0.017, 0.023], [-0.166, 0.023, 0.03], [-0.154, 0.023, 0.03], [-0.15, 0.018, 0.024]], 3, 16, { cantos: [1, 2] });
  t.tinte(METAL, 1.6).tubo(Array.from({ length: 19 }, (_, i) => { const a = (i / 18) * TAU; return v3(0, -0.246 + Math.cos(a) * 0.076, 0.012 - Math.sin(a) * 0.058); }), Array.from({ length: 19 }, (_, i) => [0.0125, 0.0115 + 0.004 * Math.cos((i / 18) * TAU)] as [number, number]), 10, { pasos: 1, arriba: v3(1) }); // ojo para los dedos
  t.tinte(LATON, 0.8).tubo([v3(0, -0.312, 0.034), v3(0, -0.33, 0.012), v3(0, -0.312, -0.012)], [0.0155, 0.017, 0.0155], 10, { pasos: 3, cantos: true });
}

/** Un cohete de fiesta: papel a rayas, punta y varilla. Eje Y. */
export function petardo(t: Talla, x: number, y: number, z: number, h: number, r: number, color: number): void {
  for (let i = 0; i < 5; i++) t.tinte(i % 2 ? MARFIL : color, i % 2 ? 0.95 : 1.25).torno([[r, y + (h * i) / 5], [r, y + (h * (i + 1)) / 5]], 10, { tapas: i === 0 }, x, 0, z);
  t.tinte(LATON, 0.85).torno([[r * 1.35, y + h], [r * 0.7, y + h + r * 1.9], [r * 0.05, y + h + r * 3.4]], 10, {}, x, 0, z); t.tinte(MADERA, 1.7).tubo([v3(x + r * 0.7, y - h * 1.1, z + r * 0.9), v3(x + r * 0.7, y + h * 0.7, z + r * 0.9)], [r * 0.2, r * 0.2], 5, { pasos: 1 });
}
/** LA TOBERA: la boca del horno con su fuelle, vuelta lanzacohetes. Boca hacia +Y (después se acuesta) y arriba hacia +Z. */
export function tobera(d: Talla): void {
  d.tinte(METAL, 1.35).cuerpo([[-0.27, 0.045, 0.045], [-0.255, 0.066, 0.066], [-0.03, 0.074, 0.074], [-0.01, 0.06, 0.06]], 4.2, 24, { cantos: [1, 2] }); // caja de fuego con su reja a los lados
  for (const s of [-1, 1]) en(d, mt(s * 0.073, -0.14, 0, 0, s * (Math.PI / 2), 0), () => { d.extra = [2, 0, 0]; d.tinte(P.peligro, 0.95).recta(0, 0, 0, 0.074, 0.13, 0.004); d.extra = [0, 0, 0]; d.tinte(METAL, 1.7); for (let i = 0; i < 4; i++) d.tubo([v3(-0.027 + i * 0.018, -0.07, 0.003), v3(-0.027 + i * 0.018, 0, 0.008), v3(-0.027 + i * 0.018, 0.07, 0.003)], [0.0042, 0.0052, 0.0042], 6, { pasos: 2 }); d.tinte(LATON, 0.8); for (const y of [-0.07, 0.07]) d.recta(0, y, 0.002, 0.092, 0.011, 0.012); });
  const pl: [number, number][] = []; for (let i = 0; i < 6; i++) pl.push([0.05, -0.006 + i * 0.04], [0.077, 0.014 + i * 0.04]); pl.push([0.05, 0.234]); d.tinte(0x5a3b2a, 1.25).torno(pl, 22, { suave: false, sombra: pl.map((_, i) => (i % 2 ? 1.15 : 0.5)), tapas: false }); // fuelle
  d.tinte(LATON, 0.8); for (const y of [-0.012, 0.222]) cincho(d, y, 0.058, 0.022, 0.012, 24);
  d.tinte(BARRO, 0.8).torno([[0.062, 0.24], [0.09, 0.27], [0.084, 0.34], [0.064, 0.44], [0.058, 0.5], [0.066, 0.56], [0.09, 0.61], [0.12, 0.645], [0.124, 0.665], [0.114, 0.675], [0.094, 0.655], [0.06, 0.58], [0.05, 0.44], [0.001, 0.42]], 26, { cantos: [1, 7, 8, 9], sombra: [0.8, 1, 1, 1, 1, 1, 1, 1, 1, 0.9, 0.5, 0.3, 0.2, 0.15], tapas: false });
  d.tinte(LATON, 0.85); cincho(d, 0.27, 0.088, 0.02, 0.006, 26); cincho(d, 0.488, 0.058, 0.026, 0.008, 26); d.tinte(METAL, 1.7); remaches(d, 10, 0.095, 0.29, 0.006);
  for (const s of [-1, 1]) d.tinte(METAL, 1.5).tubo([v3(s * 0.05, -0.02, -0.055), v3(s * 0.088, 0.06, -0.05), v3(s * 0.092, 0.2, -0.045), v3(s * 0.066, 0.3, -0.05)], [0.01, 0.011, 0.011, 0.009], 8, { pasos: 4 });
  d.extra = [2, 0, 0]; d.tinte(P.peligro).torno([[0.05, 0.5], [0.036, 0.56], [0.012, 0.6], [0.001, 0.605]], 14, { tapas: false }); d.extra = [0, 0, 0];
  d.tinte(CUERO, 1.5).cuerpo([[0.02, 0.062, 0.008, 0, 0.078], [0.03, 0.066, 0.012, 0, 0.08], [0.19, 0.066, 0.012, 0, 0.08], [0.2, 0.062, 0.008, 0, 0.078]], 4, 16); ([[-0.042, 0x86557f], [0, 0x9a4a35], [0.042, 0x4e689c]] as const).forEach(([x, c], i) => petardo(d, x, 0.03 + (i % 2) * 0.022, 0.108, 0.14, 0.0185, c)); // los que sobraron de la fiesta
  d.tinte(LATON, 0.8).tubo([v3(-0.068, 0.12, 0.086), v3(-0.045, 0.12, 0.131), v3(0, 0.12, 0.135), v3(0.045, 0.12, 0.131), v3(0.068, 0.12, 0.086)], [[0.009, 0.003], [0.009, 0.003], [0.009, 0.003], [0.009, 0.003], [0.009, 0.003]], 6, { pasos: 3, arriba: v3(0, 1) });
}
/** EL CRISOL: el cucharón de colada, que tira el metal derretido por arriba. Mismos ejes que la tobera. */
export function crisol(d: Talla): void {
  d.tinte(MADERA, 1.3).tubo([v3(0, -0.3, -0.01), v3(0, -0.05, -0.006), v3(0, 0.2, -0.01)], [0.026, 0.031, 0.027], 12, { pasos: 3 }); d.tinte(LATON, 0.8); for (const y of [-0.31, -0.13, 0.03, 0.17]) d.tubo([v3(0, y, -0.008), v3(0, y + 0.024, -0.008)], [0.0355, 0.0355], 14, { pasos: 1, cantos: true });
  d.tinte(METAL, 1.6).tubo([v3(0, 0.19, -0.01), v3(0, 0.24, -0.03), v3(0, 0.29, -0.06)], [0.026, 0.028, 0.022], 10, { pasos: 3 }); for (const s of [-1, 1]) d.tinte(METAL, 1.55).tubo([v3(0, 0.27, -0.05), v3(s * 0.08, 0.28, -0.045), v3(s * 0.138, 0.35, -0.01), v3(s * 0.146, 0.42, 0.01), v3(s * 0.125, 0.43, 0.012)], [[0.018, 0.011], [0.016, 0.01], [0.015, 0.01], [0.014, 0.012], 0.012], 9, { pasos: 4, arriba: v3(0, 0, 1) }); // horquilla
  en(d, mt(0, 0.43, 0.012, 1.86), () => { // la olla, volcada hacia arriba para que se vea lo que lleva
    d.tinte(BARRO, 0.78).torno([[0.03, -0.15], [0.07, -0.14], [0.096, -0.1], [0.112, -0.03], [0.116, 0.05], [0.112, 0.085], [0.13, 0.1], [0.132, 0.12], [0.118, 0.126], [0.102, 0.1], [0.1, 0.05]], 26, { cantos: [1, 6, 7, 8], sombra: [0.7, 0.8, 1, 1, 1, 0.8, 1, 1, 1, 0.5, 0.3], tapas: false });
    d.tinte(METAL, 1.6); cincho(d, -0.012, 0.112, 0.034, 0.008, 26); remaches(d, 12, 0.121, 0.005, 0.0065); d.tinte(LATON, 0.8); for (const s of [-1, 1]) en(d, mt(s * 0.118, 0.005, 0, 0, 0, -s * Math.PI / 2), () => d.torno([[0.022, 0], [0.022, 0.012], [0.012, 0.022], [0.001, 0.023]], 14, { cantos: [1] }));
    d.tinte(BARRO, 0.9); en(d, mt(0, 0.1, -0.112, -0.75), () => d.placa([[-0.045, -0.03], [0.045, -0.03], [0.02, 0.05], [-0.02, 0.05]], 0.02, 0.006)); // pico
    d.extra = [2, 0, 0]; d.tinte(P.peligro, 1.05).torno([[0.104, 0.1], [0.085, 0.112], [0.06, 0.118], [0.03, 0.121], [0.001, 0.122]], 22, { tapas: false }); d.tinte(LATON, 1.2).torno([[0.058, 0.119], [0.03, 0.125], [0.001, 0.127]], 9, { tapas: false }, 0.012, 0, 0.014); d.extra = [0, 0, 0];
  });
  d.tinte(METAL, 1.4).tubo([v3(0, 0.1, 0.02), v3(0, 0.13, 0.075), v3(0, 0.06, 0.1), v3(0, -0.02, 0.098)], [[0.009, 0.007], [0.01, 0.006], [0.011, 0.006], [0.007, 0.005]], 8, { pasos: 4 }); // palanca de volcado
}

/** LA RUEDA: la rueda de escape que le sacó al Día. Quince dientes torcidos hacia un mismo lado y rayos calados; eje Y. */
export function rueda(d: Talla): void {
  d.tinte(LATON, 0.72).torno([[0.098, -0.007], [0.12, -0.009], [0.13, -0.005], [0.13, 0.005], [0.12, 0.009], [0.098, 0.007], [0.098, -0.007]], 45, { cantos: [1, 2, 3, 4, 5], tapas: false }); d.tinte(COBALTO, 0.8); for (const s of [-1, 1]) d.rosca(v3(0, s * 0.0085, 0), v3(1), v3(0, 0, 1), 0.11, 0.003, 40, 5);
  vuelta(15, (a) => en(d, mt(Math.sin(a) * 0.124, 0, Math.cos(a) * 0.124, -Math.PI / 2, 0, a), () => { d.tinte(ACERO); hoz(d, [[0.004, 0.008], [0.004, -0.014], [0.014, -0.034], [0.036, -0.054]], [0.034, 0.024, 0.017, 0], 0.011, 0.007, 0, 3); }));
  vuelta(5, (a) => { const q = (w: number, r: number): V3 => v3(Math.sin(a + w) * r, 0, Math.cos(a + w) * r); d.tinte(LATON, 0.72); for (const w of [-1, 1]) d.tubo([q(0, 0.036), q(w * 0.1, 0.07), q(w * 0.3, 0.1)], [[0.007, 0.008], [0.0045, 0.006], [0.006, 0.006]], 7, { pasos: 4 }); for (const s of [-1, 1]) d.tinte(COBALTO, 1.1).remache(v3(Math.sin(a) * 0.108, s * 0.009, Math.cos(a) * 0.108), v3(0, s, 0), 0.0075); });
  cubo(d, 0.044);
}
/** Cubo con un rubí de reloj a cada lado. */
function cubo(d: Talla, r: number): void {
  d.tinte(COBALTO, 0.75).torno([[r * 0.7, -0.021], [r, -0.015], [r * 1.06, 0], [r, 0.015], [r * 0.7, 0.021]], 20, { cantos: [1, 3] }); d.tinte(LATON, 0.85); for (const s of [-1, 1]) d.rosca(v3(0, s * 0.019, 0), v3(1), v3(0, 0, 1), r * 0.7, 0.0042, 22, 6);
  d.extra = [2, 0, 0]; d.tinte(P.impulsoF); for (const s of [-1, 1]) d.anillos(([[0.6, 0.019], [0.44, 0.028], [0.02, 0.031]] as const).map(([k, y]) => Array.from({ length: 8 }, (_, j) => { const b = s * (j / 8) * TAU; return v3(Math.sin(b) * r * k, s * y, Math.cos(b) * r * k); })), { suave: false, cantos: true, tapas: false }); d.extra = [0, 0, 0];
}
/** LA RUEDA MAYOR: la del barrilete, ancha y de dientes cuadrados, con la cuerda enrollada a la vista. */
export function ruedaMayor(d: Talla): void {
  d.tinte(COBALTO, 0.72).torno([[0.136, -0.012], [0.166, -0.015], [0.176, -0.01], [0.176, 0.01], [0.166, 0.015], [0.136, 0.012], [0.136, -0.012]], 48, { cantos: [1, 2, 3, 4, 5], tapas: false }); d.tinte(LATON, 0.8); for (const s of [-1, 1]) for (const r of [0.142, 0.164]) d.rosca(v3(0, s * 0.0145, 0), v3(1), v3(0, 0, 1), r, 0.0028, 44, 5);
  vuelta(24, (a, i) => { en(d, mt(Math.sin(a) * 0.172, 0, Math.cos(a) * 0.172, -Math.PI / 2, 0, a), () => d.tinte(ACERO, 0.95).placa([[-0.0145, 0.006], [-0.0105, -0.026], [-0.004, -0.034], [0.004, -0.034], [0.0105, -0.026], [0.0145, 0.006]], 0.02, 0.004, -0.01)); if (i % 2) for (const s of [-1, 1]) d.tinte(LATON, 0.8).remache(v3(Math.sin(a) * 0.153, s * 0.0145, Math.cos(a) * 0.153), v3(0, s, 0), 0.0055); });
  const n = 64, esp = Array.from({ length: n }, (_, i) => { const a = (i / (n - 1)) * TAU * 3.4, r = 0.046 + 0.088 * Math.pow(i / (n - 1), 0.85); return v3(Math.sin(a) * r, 0, Math.cos(a) * r); }); d.tinte(ACERO, 0.8).tubo(esp, esp.map(() => [0.0022, 0.0095] as [number, number]), 6, { pasos: 1, arriba: v3(0, 1) }); // la cuerda
  vuelta(3, (a) => { const q = (r: number): V3 => v3(Math.sin(a) * r, 0, Math.cos(a) * r); for (const s of [-1, 1]) d.tinte(LATON, 0.72).tubo([mas3(q(0.03), s * 0.013), mas3(q(0.09), s * 0.0125), mas3(q(0.142), s * 0.012)], [[0.011, 0.003], [0.0065, 0.003], [0.012, 0.003]], 6, { pasos: 3, arriba: v3(0, 1) }); });
  cubo(d, 0.047);
}
const mas3 = (p: V3, y: number): V3 => v3(p.x, y, p.z);

/** El hilo de la Hilandera es luz de día hilada: siempre encendido. */
export const hebra = (t: Talla, ps: V3[], r = 0.0022): void => { t.extra = [2, 0, 0]; t.tinte(P.solInicio, 0.85).tubo(ps, ps.map(() => r), 5, { pasos: 4 }); t.extra = [0, 0, 0]; };
/** EL BASTIDOR: aro de bordar tensado como una ballesta. La aguja de colchonero pasa por el medio y sale hacia −Z. */
export function bastidor(t: Talla): void {
  const H = 0.122, Y = v3(0, 1), zA = -0.12, A = (a: number, r: number, z = zA): V3 => v3(Math.cos(a) * r, H + Math.sin(a) * r, z); mango(t, 0, HUECO, -0.085, 0.05); t.extra = [0, 0, 0];
  t.tinte(NEGRO, 1.5).tubo([v3(0, 0.05, HUECO), v3(0, 0.075, HUECO + 0.004), v3(0, 0.098, HUECO + 0.01)], [[0.02, 0.024], [0.021, 0.032], [0.026, 0.05]], 14, { arriba: v3(0, 0, 1), pasos: 2 }).tubo([v3(0, 0.082, -0.05), v3(0, 0.03, -0.088), v3(0, 0.012, -0.066), v3(0, 0.012, -0.046)], [0.0055, 0.0055, 0.0055, 0.005], 7, { pasos: 4 });
  t.tinte(MADERA, 1.35).tubo([v3(0, H - 0.02, 0.1), v3(0, H - 0.018, 0.03), v3(0, H - 0.02, -0.06), v3(0, H - 0.024, -0.14), v3(0, H - 0.024, -0.23)], [[0.03, 0.026], [0.024, 0.019], [0.019, 0.015], [0.017, 0.012], [0.011, 0.008]], 14, { arriba: Y, pasos: 3, e: 2.8 }); // cureña
  t.tinte(LATON, 0.85); for (const z of [0.088, 0.0, -0.1, -0.215]) t.tubo([v3(0, H - 0.021, z), v3(0, H - 0.021, z - 0.012)], [[0.033 - (0.088 - z) * 0.052, 0.029 - (0.088 - z) * 0.052], [0.033 - (0.088 - z) * 0.052, 0.029 - (0.088 - z) * 0.052]], 14, { pasos: 1, cantos: true, e: 2.8, arriba: Y }); t.tinte(METAL, 1.8).tubo([v3(0, H - 0.003, 0.05), v3(0, H - 0.007, -0.22)], [[0.009, 0.004], [0.007, 0.004]], 8, { pasos: 1, arriba: Y }); // canal de la aguja
  t.tinte(MADERA, 1.7).rosca(v3(0, H, zA), v3(1), Y, 0.108, 0.0085, 44, 8); t.tinte(NEGRO, 1.7).rosca(v3(0, H, zA - 0.004), v3(1), Y, 0.0945, 0.0062, 44, 7); // dos aros, uno dentro del otro
  t.tinte(LATON, 0.9); for (const s of [-1, 1]) t.recta(s * 0.011, H + 0.124, zA, 0.008, 0.026, 0.02); t.tubo([v3(-0.026, H + 0.127, zA), v3(0.034, H + 0.127, zA)], [0.0042, 0.0042], 8, { pasos: 1 }); en(t, mt(0.036, H + 0.127, zA), () => t.placa([[-0.002, -0.013], [0.01, -0.016], [0.014, 0], [0.01, 0.016], [-0.002, 0.013]], 0.005, 0.0015)); // mordaza y mariposa
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.13, b = a + TAU * (5 / 12); hebra(t, [A(a, 0.094), A(b, 0.094)], 0.0014); } // doce hebras tirantes que dejan un hueco al medio
  t.tinte(LATON, 0.9); vuelta(12, (a) => t.remache(A(a + 0.13, 0.108, zA + 0.008), v3(0, 0, 1), 0.0046)); t.tinte(NEGRO, 1.5); for (const s of [-1, 1]) t.tubo([v3(s * 0.012, H - 0.024, -0.05), v3(s * 0.05, H - 0.05, -0.085), v3(s * 0.071, H - 0.078, zA)], [0.007, 0.006, 0.0075], 8, { pasos: 4 });
  t.tinte(METAL, 1.7).tubo([v3(-0.018, H, 0.026), v3(-0.052, H, 0.026)], [0.01, 0.01], 10, { pasos: 1, cantos: true });
}
/** La aguja de colchonero: larga, con el ojo atrás. */
export function agujon(t: Talla): void {
  t.extra = [0, 0, 0]; t.tinte(0xc8d0de).tubo([v3(0, 0, -0.03), v3(0, 0, -0.2), v3(0, 0, -0.4), v3(0, 0, -0.5)], [0.0072, 0.0068, 0.0052, 0.0003], 9, { pasos: 1 }).rosca(v3(0, 0, -0.012), v3(1), v3(0, 0, 1), 0.011, 0.004, 14, 6, 1.7); t.tinte(LATON, 0.9).tubo([v3(0, 0, -0.05), v3(0, 0, -0.066)], [0.0105, 0.0105], 10, { pasos: 1, cantos: true });
  hebra(t, [v3(0, 0, -0.012), v3(0.012, 0.012, 0.02), v3(-0.01, 0.02, 0.05), v3(0.004, 0.004, 0.085)], 0.0022); hebra(t, [v3(0, 0.0075, -0.07), v3(0.0075, 0, -0.12), v3(0, -0.0075, -0.17), v3(-0.0075, 0, -0.22), v3(0, 0.0065, -0.27)], 0.0017);
}
