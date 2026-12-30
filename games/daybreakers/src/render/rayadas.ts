// Las armas de la resistencia, dos por personaje: herramientas robadas al régimen, repintadas y llenas de púas. La silueta es la de su icono.
// Mismos ejes que siempre: lo que se empuña pasa por HUECO a lo largo de Y; el filo mira a −Z; las de fuego se tallan con la boca hacia +Y.
import { cruz, mas, unidad, v3, type V3 } from '../sim/vec.ts';
import { ACERO, HUECO, LATON, METAL, filo, hebra } from './arsenal.ts';
import { TAU, cincho, en, eslabones, hoz, mt, pua, remaches, vuelta } from './forja.ts';
import { P } from './paleta.ts';
import type { Talla } from './talla.ts';

export const ROSA = 0xff2e88, SOL = 0xffd51f, VIOLA = 0x5b2bff, CIELO = 0x18d8f0, NARANJA = 0xff7a1a, HUESO = 0xf4efe2, TINTA = 0x1c1530, MORA = 0x3a2a78;
const Y = v3(0, 1), Z = v3(0, 0, 1);
/** Tacha: pirámide de cuatro caras. */
const tacha = (t: Talla, p: V3, n: V3, r: number, h = r * 1.5): Talla => pua(t, [mas(p, n, -r * 0.2), mas(p, n, h * 0.45), mas(p, n, h)], r, 4, { suave: false });
const estrella = (n: number, R: number, r: number): [number, number][] => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * TAU + Math.PI / 2, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
/** La equis a brocha, en el plano XY. */
const tachon = (t: Talla, r: number, c = ROSA): void => { t.tinte(c); for (const s of [-1, 1]) en(t, mt(0, 0, s * 0.0008, 0, 0, s * 0.74), () => t.placa(([[-0.94, -0.13], [-0.3, -0.17], [0.5, -0.11], [1.04, -0.14], [0.96, 0.15], [0.2, 0.13], [-1.05, 0.16]] as const).map(([a, b]) => [a * r, b * r] as [number, number]), 0.004, 0.001)); };
/** Empuñadura de tinta con dos cintas cruzadas. */
function cintas(t: Talla, y0: number, y1: number, c: number, n = 4): void {
  t.tinte(TINTA, 1.5).cuerpo([[y0, 0.0175, 0.0235], [y0 + (y1 - y0) * 0.5, 0.019, 0.025], [y1, 0.0175, 0.0235]], 2.4, 14); t.tinte(c);
  for (const s of [-1, 1]) { const ps = Array.from({ length: n * 8 + 1 }, (_, i) => { const a = (i / 8) * TAU * s; return v3(Math.sin(a) * 0.0195, y0 + 0.006 + (y1 - y0 - 0.012) * (i / (n * 8)), Math.cos(a) * 0.0255); }); t.tubo(ps, ps.map(() => [0.0022, 0.0062] as [number, number]), 5, { pasos: 1, arriba: Y }); }
}
/** Cinta suelta que cuelga y ondea. */
const lazo = (t: Talla, a: V3, l: number, s: number, c: number): void => { t.tinte(c).tubo([a, mas(a, v3(s * 0.12, -0.3, 0.1), l), mas(a, v3(s * 0.02, -0.65, 0.3), l), mas(a, v3(s * 0.26, -1, 0.24), l)], [[0.002, 0.008], [0.002, 0.012], [0.002, 0.013], [0.002, 0.004]], 5, { pasos: 4, arriba: Z }); };
/** Pintura fresca que chorrea por una hoja: `ys` es hasta dónde baja cada gota. */
const gotas = (t: Talla, c: number, y: number, zs: number[], ls: number[], x: number, r = 0.006): void => { t.tinte(c); zs.forEach((z, i) => { for (const s of [-1, 1]) t.tubo([v3(s * x, y, z), v3(s * x, y + ls[i] * 0.7, z), v3(s * x, y + ls[i], z)], [[0.0024, r], [0.0024, r * 0.75], [0.0035, r * 1.05]], 6, { pasos: 2, arriba: Z }); }); };

/** LINECUTTER: un cúter de mesa de dibujo, del largo de un brazo. La hoja viene marcada para quebrarla y la punta ya se quebró. */
export function sable(t: Talla): void {
  t.extra = [0, 0, 0]; const L = 0.9, sesgo = 0.055, g = 0.0085, borde = (k: number): [[number, number], [number, number]] => { const w = 1 + 0.22 * k; return [[0.17 + L * k - sesgo * w, 0.05 * w], [0.17 + L * k + sesgo * w, -0.072 * w]]; };
  filo(t, 28, g, borde); t.tinte(TINTA, 1.2); for (let i = 2; i < 8; i++) { const [l, f] = borde(i / 8), q = (s: number, x: number): V3 => v3(x, f[0] + (l[0] - f[0]) * s, f[1] + (l[1] - f[1]) * s); for (const s of [-1, 1]) t.tubo([q(0.99, s * g * 0.6), q(0.62, s * (g + 0.0006)), q(0.1, s * g * 0.24)], [[0.0014, 0.0042], [0.0014, 0.0036], [0.0008, 0.0018]], 5, { pasos: 2, arriba: v3(1) }); }
  en(t, mt(0, 0, 0, 0, Math.PI / 2, 0), () => { // la funda: X local es −Z
    t.tinte(ROSA).placa([[-0.068, 0.1], [0.06, 0.1], [0.108, 0.17], [0.094, 0.395], [-0.066, 0.29]], 0.046, 0.009); for (const s of [-1, 1]) { t.tinte(TINTA, 1.2).placa([[-0.036, 0.15], [0.03, 0.165], [0.03, 0.29], [-0.036, 0.255]], 0.006, 0.002, s * 0.0225); en(t, mt(0.066, 0.21, s * 0.0245, 0, s < 0 ? Math.PI : 0, 0), () => tachon(t, 0.026, HUESO)); }
    t.tinte(SOL).placa([[-0.094, 0.175], [-0.06, 0.165], [-0.06, 0.255], [-0.094, 0.24]], 0.034, 0.006); t.tinte(TINTA, 1.3); for (let i = 0; i < 4; i++) t.recta(-0.0945, 0.185 + i * 0.0145, 0, 0.006, 0.005, 0.03); // el botón que empuja la hoja
  });
  gotas(t, ROSA, 0.32, [0.03, 0.006, -0.02, -0.05], [0.1, 0.045, 0.15, 0.075], 0.0082);
  t.tinte(LATON).rosca(v3(0, 0.098, 0), v3(1), Z, 0.05, 0.0125, 20, 7, 1.15); vuelta(8, (a) => tacha(t.tinte(HUESO), v3(Math.sin(a) * 0.06, 0.098, Math.cos(a) * 0.062), v3(Math.sin(a), 0, Math.cos(a)), 0.011, 0.026));
  cintas(t, -0.165, 0.092, ROSA, 5); t.tinte(LATON).cuerpo([[-0.192, 0.014, 0.018], [-0.186, 0.025, 0.031], [-0.168, 0.025, 0.031], [-0.162, 0.018, 0.024]], 3, 12, { suave: false, cantos: true }); tacha(t.tinte(HUESO), v3(0, -0.19, 0), v3(0, -1), 0.016, 0.034);
  lazo(t, v3(0, -0.17, 0.028), 0.2, 1, ROSA); lazo(t, v3(0, -0.17, 0.028), 0.15, -1, SOL);
}
/** HALF SHEAR: media tijera de censura. El ojo se quedó de guarda y pega como un puño de hierro. */
export function mediaTijera(t: Talla): void {
  t.extra = [0, 0, 0]; const L = 1.02, g = 0.0105, borde = (k: number): [[number, number], [number, number]] => { const w = 0.15 * Math.pow(1 - k, 0.72) + 0.003; return [[0.19 + L * k - 0.03 * (1 - k), -0.07 + w], [0.19 + L * k, -0.07 + 0.028 * k]]; };
  filo(t, 26, g, borde); t.tinte(CIELO); for (const s of [-1, 1]) t.tubo([0.04, 0.3, 0.6, 0.88].map((k) => { const [l] = borde(k); return v3(s * 0.0055, l[0], l[1] - 0.006); }), [[0.0045, 0.015], [0.0045, 0.013], [0.004, 0.009], [0.002, 0.003]], 6, { pasos: 4, arriba: Z }); // lomo esmaltado
  t.tinte(MORA, 1.5).tubo([v3(0, 0.29, 0.012), v3(0, 0.22, 0.008), v3(0, 0.14, 0), v3(0, 0.085, -0.004)], [[0.012, 0.062], [0.021, 0.072], [0.021, 0.05], [0.02, 0.03]], 10, { pasos: 2, arriba: Z, e: 3.4 }); gotas(t, MORA, 0.27, [0.05, 0.02, -0.012, -0.04], [0.07, 0.13, 0.05, 0.1], 0.0098, 0.009);
  en(t, mt(0, 0.215, 0.006, 0, 0, -Math.PI / 2), () => { t.tinte(LATON).torno([[0.036, -0.028], [0.042, -0.022], [0.042, 0.022], [0.036, 0.028], [0.001, 0.029]], 12, { suave: false, cantos: true }); t.tinte(TINTA); for (const s of [-1, 1]) t.recta(0, s * 0.028, 0, 0.064, 0.005, 0.013).recta(0, s * 0.028, 0, 0.013, 0.005, 0.064); }); // el tornillo, con cruz: una ranura sola parecía un ojo
  const n = 28, ojo = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU; return v3(0, -0.035 + Math.cos(a) * 0.158, -0.045 - Math.sin(a) * 0.082); }); t.tinte(LATON).tubo(ojo, ojo.map(() => [0.0165, 0.0135] as [number, number]), 8, { pasos: 1, arriba: v3(1) });
  for (const a of [0.9, 1.25, 1.57, 1.89, 2.24]) tacha(t.tinte(HUESO), v3(0, -0.035 + Math.cos(a) * 0.17, -0.045 - Math.sin(a) * 0.094), unidad(v3(0, Math.cos(a), -Math.sin(a))), 0.0135, 0.036);
  cintas(t, -0.175, 0.095, SOL, 5); eslabones(t.tinte(ACERO), v3(0, -0.205, -0.03), v3(0.02, -0.285, -0.01), 0.011, 0.0032, 9, 5); en(t, mt(0.022, -0.315, -0.008, 0, 0.5, 0.2), () => t.tinte(ROSA).placa(estrella(5, 0.034, 0.015), 0.009, 0.003));
}

/** Aletas de cohete alrededor del eje Y. */
const aletas = (d: Talla, n: number, r: number, y: number, k: number, c: number): void => vuelta(n, (a) => en(d, mt(0, y, 0, 0, a, 0), () => d.tinte(c).placa([[r, 0.09 * k], [r + 0.052 * k, 0.03 * k], [r + 0.066 * k, -0.075 * k], [r + 0.03 * k, -0.045 * k], [r, -0.05 * k]], 0.013, 0.004)), Math.PI / 4);
/** BELLOWBLAST: el altavoz de una patrulla con fuelle propio. Grita cohetes; atrás le quedó el parlante. */
export function tobera(d: Talla): void {
  d.extra = [0, 0, 0]; d.tinte(MORA, 1.35).cuerpo([[-0.275, 0.06, 0.06], [-0.26, 0.076, 0.076], [-0.03, 0.08, 0.08], [-0.012, 0.062, 0.062]], 4.4, 20, { cantos: [1, 2] }); d.tinte(LATON); for (const y of [-0.262, -0.05]) d.cuerpo([[y, 0.076, 0.076], [y + 0.004, 0.083, 0.083], [y + 0.018, 0.083, 0.083], [y + 0.022, 0.077, 0.077]], 4.4, 20, { cantos: [1, 2], tapas: false });
  d.tinte(LATON).torno([[0.044, -0.272], [0.05, -0.286], [0.058, -0.282], [0.058, -0.27]], 18, { cantos: true, tapas: false }); d.tinte(TINTA, 1.5).torno([[0.046, -0.284], [0.022, -0.274], [0.001, -0.274]], 16, { suave: false }); en(d, mt(0, -0.287, 0, Math.PI / 2), () => tachon(d, 0.046, ROSA)); // parlante, lo que se ve al empuñarla
  for (const s of [-1, 1]) en(d, mt(s * 0.079, -0.15, 0, 0, s * (Math.PI / 2), 0), () => { d.tinte(TINTA, 1.4).recta(0, 0, 0.001, 0.104, 0.128, 0.006); tachon(d, 0.044, SOL); });
  d.tinte(TINTA, 1.4).recta(0, -0.15, 0.084, 0.118, 0.168, 0.014); d.extra = [2, 0, 0]; ([[-0.044, 0.05, 0x37f58a], [-0.022, 0.096, 0x37f58a], [0, 0.128, SOL], [0.022, 0.074, SOL], [0.044, 0.104, ROSA]] as const).forEach(([x, h, c]) => d.tinte(c, 0.86).recta(x, -0.222 + h / 2, 0.0945, 0.0165, h, 0.012)); d.extra = [0, 0, 0]; // vúmetro
  const pl: [number, number][] = []; for (let i = 0; i < 5; i++) pl.push([0.052, -0.004 + i * 0.048], [0.088, 0.02 + i * 0.048]); pl.push([0.052, 0.236]); for (let i = 0; i < 10; i++) d.tinte(i % 4 < 2 ? ROSA : TINTA, i % 4 < 2 ? 0.95 : 1.6).torno([pl[i], pl[i + 1]], 14, { suave: false, tapas: false }); // fuelle
  d.tinte(SOL).torno([[0.06, 0.236], [0.07, 0.25], [0.066, 0.36], [0.076, 0.45], [0.102, 0.55], [0.15, 0.64], [0.16, 0.662]], 22, { cantos: [1], tapas: false }); d.tinte(TINTA, 1.5).torno([[0.156, 0.65], [0.172, 0.658], [0.172, 0.684], [0.156, 0.69], [0.142, 0.676]], 22, { cantos: true, tapas: false }); d.tinte(ROSA, 0.6).torno([[0.145, 0.68], [0.1, 0.57], [0.066, 0.46], [0.001, 0.43]], 20, { tapas: false });
  d.tinte(TINTA, 1.5); cincho(d, 0.254, 0.066, 0.026, 0.009, 18); cincho(d, 0.4, 0.068, 0.022, 0.01, 18); vuelta(10, (a) => tacha(d.tinte(HUESO), v3(Math.sin(a) * 0.17, 0.671, Math.cos(a) * 0.17), v3(Math.sin(a), 0, Math.cos(a)), 0.0125, 0.03)); en(d, mt(0, 0.525, 0.103, -0.42), () => tachon(d, 0.04, ROSA));
  d.tinte(HUESO).torno([[0.038, 0.44], [0.044, 0.5], [0.044, 0.585]], 14, { tapas: false }); d.tinte(ROSA).torno([[0.05, 0.585], [0.05, 0.6], [0.043, 0.64], [0.026, 0.69], [0.001, 0.725]], 14, { cantos: [0, 1] }); // el cohete que espera adentro
  aletas(d, 4, 0.066, -0.2, 1.05, NARANJA); d.tinte(ROSA).tubo([v3(-0.05, -0.05, 0.088), v3(-0.044, -0.03, 0.128), v3(0.044, -0.03, 0.128), v3(0.05, -0.05, 0.088)], [0.0085, 0.0085, 0.0085, 0.0085], 7, { pasos: 4 });
}
/** MELTDOWN: la olla popular, al rojo, en la punta de un caño a rayas. */
export function crisol(d: Talla): void {
  d.extra = [0, 0, 0]; for (let i = 0; i < 8; i++) d.tinte(i % 2 ? TINTA : SOL, i % 2 ? 1.6 : 1).tubo([v3(0, -0.3 + i * 0.062, -0.008), v3(0, -0.238 + i * 0.062, -0.008)], [0.03, 0.03], 10, { pasos: 1, tapas: i === 0 }); d.tinte(LATON).torno([[0.03, -0.325], [0.042, -0.318], [0.042, -0.292], [0.032, -0.286]], 12, { suave: false, cantos: true }, 0, 0, -0.008); tacha(d.tinte(HUESO), v3(0, -0.322, -0.008), v3(0, -1), 0.022, 0.05);
  d.tinte(MORA, 1.5).tubo([v3(0, 0.18, -0.01), v3(0, 0.24, -0.03), v3(0, 0.29, -0.06)], [0.034, 0.037, 0.028], 8, { pasos: 2, suave: false, cantos: true }); for (const s of [-1, 1]) d.tinte(MORA, 1.5).tubo([v3(0, 0.27, -0.05), v3(s * 0.09, 0.28, -0.045), v3(s * 0.156, 0.35, -0.01), v3(s * 0.166, 0.43, 0.012)], [[0.022, 0.015], [0.021, 0.014], [0.019, 0.013], [0.017, 0.015]], 8, { pasos: 4, arriba: Z });
  en(d, mt(0, 0.43, 0.012, 1.86, 0, 0, 1.12), () => { // volcada hacia arriba, para que se vea lo que hierve
    d.tinte(TINTA, 1.7).torno([[0.04, -0.15], [0.086, -0.138], [0.122, -0.085], [0.134, -0.01], [0.122, 0.06], [0.104, 0.092]], 20, { cantos: [1] }); d.tinte(LATON).torno([[0.104, 0.088], [0.128, 0.094], [0.136, 0.106], [0.128, 0.122], [0.106, 0.122], [0.1, 0.098]], 20, { cantos: [1, 3], tapas: false });
    vuelta(3, (a) => d.tinte(TINTA, 1.7).tubo([v3(Math.sin(a) * 0.076, -0.12, Math.cos(a) * 0.076), v3(Math.sin(a) * 0.094, -0.19, Math.cos(a) * 0.094)], [0.02, 0.013], 7, { pasos: 1, cantos: true })); d.tinte(LATON); for (const s of [-1, 1]) en(d, mt(s * 0.14, 0.005, 0, 0, 0, -s * Math.PI / 2), () => d.torno([[0.032, -0.008], [0.032, 0.014], [0.018, 0.028], [0.001, 0.03]], 8, { suave: false, cantos: true }));
    vuelta(12, (a) => { if (Math.abs(Math.sin(a)) < 0.9) tacha(d.tinte(HUESO), v3(Math.sin(a) * 0.132, 0.005, Math.cos(a) * 0.132), v3(Math.sin(a), 0, Math.cos(a)), 0.013, 0.03); });
    d.extra = [2, 0, 0]; d.tinte(NARANJA).torno([[0.104, 0.108], [0.08, 0.118], [0.03, 0.124], [0.001, 0.125]], 18, { tapas: false }); d.tinte(SOL).torno([[0.062, 0.121], [0.03, 0.128], [0.001, 0.13]], 7, { tapas: false }, 0.02, 0, 0.018).torno([[0.02, 0.122], [0.012, 0.13], [0.001, 0.132]], 6, { tapas: false }, -0.058, 0, -0.03);
    d.tinte(NARANJA).tubo([v3(-0.02, 0.12, 0.01), v3(-0.026, 0.16, 0.012), v3(-0.004, 0.205, 0.002), v3(-0.016, 0.262, 0.006)], [0.036, 0.04, 0.022, 0.001], 6, { pasos: 3 }); d.tinte(SOL).tubo([v3(-0.012, 0.13, 0.03), v3(-0.012, 0.16, 0.036), v3(0, 0.205, 0.022)], [0.02, 0.022, 0.001], 6, { pasos: 3 });
    d.tinte(NARANJA); for (const [a, l] of [[-2.7, 0.1], [2.5, 0.15], [3.05, 0.07], [-0.5, 0.09]] as const) { const q = (r: number, y: number): V3 => v3(Math.sin(a) * r, y, Math.cos(a) * r); d.tubo([q(0.098, 0.118), q(0.13, 0.13), q(0.144, 0.1), q(0.144, 0.1 - l * 0.6), q(0.146, 0.1 - l)], [0.012, 0.014, 0.012, 0.0095, 0.0135], 7, { pasos: 3 }); } d.extra = [0, 0, 0]; // lo que rebalsa
  });
}

/** Plato de disco de vinilo: surcos en dos tonos, etiqueta y eje. */
function vinilo(d: Talla, R: number, h: number, base: number, etiqueta: number, centro: number): void {
  const n = 5, r0 = R * 0.46; for (const s of [-1, 1]) { for (let i = 0; i < n; i++) { const a = r0 + ((R - r0) * i) / n, b = r0 + ((R - r0) * (i + 1)) / n, l: [number, number][] = [[a, s * h * 0.62], [b - 0.002, s * h * 0.62], [b, s * h * 0.4]]; d.tinte(base, i % 2 ? 1.75 : 1.25).torno(s > 0 ? l.reverse() : l, 28, { suave: false, tapas: false }); }
    d.tinte(etiqueta).torno(s > 0 ? [[r0, h * 0.62], [r0 * 0.96, h], [0.001, h]] : [[0.001, -h], [r0 * 0.96, -h], [r0, -h * 0.62]], 24, { cantos: true }); d.tinte(TINTA, 1.4); vuelta(12, (a, i) => { const c = Math.cos(a), q = Math.sin(a), k = i % 3 ? 0.86 : 0.8; d.tubo([v3(q * r0 * k, s * (h + 0.0008), c * r0 * k), v3(q * r0 * 0.95, s * (h + 0.0008), c * r0 * 0.95)], [[0.0012, i % 3 ? 0.0016 : 0.0034], [0.0012, i % 3 ? 0.0016 : 0.0034]], 4, { pasos: 1, arriba: Y }); });
    d.tinte(LATON).rosca(v3(0, s * h * 0.75, 0), v3(1), Z, r0 * 1.03, 0.0055, 26, 6); d.tinte(centro).torno(s > 0 ? [[r0 * 0.4, h], [r0 * 0.4, h * 2], [r0 * 0.26, h * 2.8], [0.001, h * 2.9]] : [[0.001, -h * 2.9], [r0 * 0.26, -h * 2.8], [r0 * 0.4, -h * 2], [r0 * 0.4, -h]], 8, { suave: false, cantos: true }); }
}
/** SPARE TIME: el engranaje que le falta al toque de queda, prensado como disco. Eje Y. */
export function rueda(d: Talla): void {
  d.extra = [0, 0, 0]; vinilo(d, 0.116, 0.011, MORA, ROSA, NARANJA); d.tinte(ACERO).torno([[0.112, -0.011], [0.134, -0.013], [0.138, 0], [0.134, 0.013], [0.112, 0.011]], 30, { suave: false, cantos: true, tapas: false });
  vuelta(11, (a, i) => en(d, mt(Math.sin(a) * 0.13, 0, Math.cos(a) * 0.13, -Math.PI / 2, 0, a), () => d.tinte(i === 4 ? ROSA : ACERO, 1.05).placa([[-0.027, 0.008], [-0.023, -0.032], [-0.012, -0.044], [0.016, -0.044], [0.022, -0.028], [0.027, 0.008]], 0.026, 0.006))); // un diente, pintado: por ahí se cuenta la vuelta
  remaches(d.tinte(CIELO), 11, 0.137, 0, 0.0058);
}
/** OVERTIME: el doble de peso y dientes de sierra, con la cadena de la bici de alguien. */
export function ruedaMayor(d: Talla): void {
  d.extra = [0, 0, 0]; vinilo(d, 0.142, 0.014, TINTA, SOL, ROSA); d.tinte(MORA, 1.5).torno([[0.138, -0.014], [0.164, -0.017], [0.17, 0], [0.164, 0.017], [0.138, 0.014]], 36, { suave: false, cantos: true, tapas: false });
  vuelta(14, (a, i) => en(d, mt(Math.sin(a) * 0.16, 0, Math.cos(a) * 0.16, -Math.PI / 2, 0, a), () => { d.tinte(i % 7 === 3 ? ROSA : ACERO, 1.05); hoz(d, [[0.004, 0.012], [0.004, -0.022], [0.018, -0.046], [0.05, -0.066]], [0.06, 0.05, 0.034, 0], 0.024, 0.012, 0, 3); }));
  d.tinte(LATON); for (const s of [-1, 1]) vuelta(22, (a, i) => { const p = v3(Math.sin(a) * 0.15, s * 0.0175, Math.cos(a) * 0.15), f = v3(Math.cos(a), 0, -Math.sin(a)); d.rosca(p, f, i % 2 ? Y : unidad(cruz(f, Y)), 0.0125, 0.0034, 9, 5, 1.5); });
}

/** NEEDLEPOINT: la máquina de coser de la cooperativa, recortada. Empuñadura en Y, dispara hacia −Z. */
export function puntadora(t: Talla): void {
  const H = 0.122; t.extra = [0, 0, 0]; en(t, mt(0, 0, HUECO), () => cintas(t, -0.095, 0.05, SOL, 3)); t.tinte(LATON).tubo([v3(0, -0.092, HUECO), v3(0, -0.112, HUECO)], [0.026, 0.026], 8, { pasos: 1, suave: false, cantos: true });
  t.tinte(TINTA, 1.6).tubo([v3(0, 0.045, HUECO), v3(0, 0.072, HUECO + 0.004), v3(0, 0.1, HUECO + 0.012)], [[0.021, 0.026], [0.026, 0.038], [0.034, 0.056]], 10, { arriba: Z, pasos: 2 }).tubo([v3(0, 0.082, -0.05), v3(0, 0.03, -0.092), v3(0, 0.01, -0.068), v3(0, 0.012, -0.046)], [0.0075, 0.0075, 0.0075, 0.006], 7, { pasos: 4 });
  en(t, mt(0, H, 0, -Math.PI / 2), () => { t.tinte(ROSA).cuerpo([[-0.1, 0.03, 0.034], [-0.086, 0.043, 0.047], [-0.01, 0.046, 0.051], [0.03, 0.04, 0.045], [0.06, 0.028, 0.033], [0.1, 0.028, 0.033], [0.122, 0.042, 0.048], [0.182, 0.042, 0.048], [0.194, 0.032, 0.038]], 3.2, 18, { cantos: [1, 6, 7] }); t.tinte(TINTA, 1.6); for (const [y, a, b] of [[-0.06, 0.0475, 0.052], [0.128, 0.0445, 0.0505], [0.172, 0.0445, 0.0505]]) t.cuerpo([[y - 0.007, a - 0.003, b - 0.003], [y - 0.004, a, b], [y + 0.004, a, b], [y + 0.007, a - 0.003, b - 0.003]], 3.2, 18, { tapas: false }); });
  for (const s of [-1, 1]) { en(t, mt(s * 0.044, H + 0.002, -0.15, 0, s * Math.PI / 2, 0), () => tachon(t, 0.022, SOL)); tacha(t.tinte(HUESO), v3(s * 0.044, H - 0.004, 0.066), v3(s), 0.011, 0.026); }
  en(t, mt(0, H, 0.099), () => { t.tinte(SOL).placa(estrella(7, 0.034, 0.018), 0.012, 0.003); t.tinte(ROSA).remache(v3(0, 0, 0.006), Z, 0.011); }); t.tinte(LATON).tubo([v3(-0.03, H, 0.026), v3(-0.052, H, 0.026)], [0.014, 0.014], 8, { pasos: 1, cantos: true });
  en(t, mt(0.004, 0.166, 0.03, 0, 0, 0, 1.3), () => { t.tinte(LATON).torno([[0.026, 0], [0.029, 0.004], [0.025, 0.009], [0.006, 0.01]], 12, { cantos: true, suave: false }).torno([[0.01, 0.062], [0.014, 0.068], [0.01, 0.078], [0.001, 0.08]], 8, { suave: false, cantos: true }); for (let k = 0; k < 6; k++) t.tinte(ROSA, k % 2 ? 0.72 : 1.05).rosca(v3(0, 0.0145 + k * 0.0088, 0), v3(1), Z, 0.0185 - k * 0.0017, 0.0062, 12, 6); }); // cono de hilo
  hebra(t, [v3(0.004, 0.268, 0.03), v3(0.002, 0.222, -0.02), v3(0, 0.186, -0.07), v3(0, 0.184, -0.148), v3(0, 0.16, -0.2), v3(0, H + 0.007, -0.24)], 0.0034); t.tinte(LATON); for (const [y, z] of [[0.183, -0.07], [0.183, -0.15]]) t.rosca(v3(0, y, z), v3(1), Y, 0.0095, 0.003, 10, 5);
  t.tinte(ACERO); for (const s of [-1, 1]) t.tubo([v3(s * 0.018, H - 0.03, -0.18), v3(s * 0.024, H - 0.026, -0.225), v3(s * 0.023, H - 0.004, -0.268), v3(s * 0.014, H + 0.006, -0.32)], [[0.0085, 0.006], [0.009, 0.0055], [0.008, 0.005], [0.002, 0.001]], 6, { pasos: 3, arriba: Y }); // prensatelas, como mandíbula
}
/** HOOPSHOT: un bastidor de bordar tensado como ballesta. La aguja pasa por el medio. */
export function bastidor(t: Talla): void {
  const H = 0.122, zA = -0.12, A = (a: number, r: number, z = zA): V3 => v3(Math.cos(a) * r, H + Math.sin(a) * r, z); t.extra = [0, 0, 0]; en(t, mt(0, 0, HUECO), () => cintas(t, -0.095, 0.05, ROSA, 3)); t.tinte(LATON).tubo([v3(0, -0.092, HUECO), v3(0, -0.112, HUECO)], [0.026, 0.026], 8, { pasos: 1, suave: false, cantos: true });
  t.tinte(TINTA, 1.6).tubo([v3(0, 0.045, HUECO), v3(0, 0.075, HUECO + 0.004), v3(0, 0.1, HUECO + 0.01)], [[0.021, 0.026], [0.025, 0.036], [0.03, 0.054]], 10, { arriba: Z, pasos: 2 }).tubo([v3(0, 0.082, -0.05), v3(0, 0.03, -0.092), v3(0, 0.01, -0.068), v3(0, 0.012, -0.046)], [0.0075, 0.0075, 0.0075, 0.006], 7, { pasos: 4 });
  t.tinte(MORA, 1.5).tubo([v3(0, H - 0.024, 0.12), v3(0, H - 0.02, 0.03), v3(0, H - 0.024, -0.1), v3(0, H - 0.026, -0.25)], [[0.042, 0.034], [0.03, 0.024], [0.025, 0.018], [0.014, 0.01]], 8, { arriba: Y, pasos: 2, e: 3.4 }); for (let i = 0; i < 4; i++) t.tinte(SOL).tubo([v3(0, H - 0.023, 0.07 - i * 0.075), v3(0, H - 0.0235, 0.052 - i * 0.075)], [[0.038 - i * 0.004, 0.032 - i * 0.004], [0.0375 - i * 0.004, 0.0315 - i * 0.004]], 8, { pasos: 1, cantos: true, e: 3.4, arriba: Y });
  t.tinte(NARANJA).rosca(v3(0, H, zA), v3(1), Y, 0.137, 0.0145, 30, 7, 1.3); t.tinte(LATON).rosca(v3(0, H, zA + 0.006), v3(1), Y, 0.114, 0.0085, 30, 7, 1.3); t.tinte(TINTA, 1.6).recta(0, H + 0.158, zA, 0.03, 0.038, 0.034); t.tinte(LATON).tubo([v3(-0.036, H + 0.161, zA), v3(0.036, H + 0.161, zA)], [0.0065, 0.0065], 7, { pasos: 1 }); en(t, mt(0.042, H + 0.161, zA), () => t.placa([[-0.004, -0.018], [0.016, -0.024], [0.02, 0], [0.016, 0.024], [-0.004, 0.018]], 0.008, 0.002));
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.13, b = a + TAU * (4 / 9); hebra(t, [A(a, 0.114), A(b, 0.114)], 0.0024); } vuelta(9, (a) => { const n = v3(Math.cos(a + 0.13), Math.sin(a + 0.13)); if (n.y < 0.85) tacha(t.tinte(HUESO), A(a + 0.13, 0.15), n, 0.0115, 0.03); });
  t.tinte(LATON).tubo([v3(-0.018, H, 0.026), v3(-0.052, H, 0.026)], [0.014, 0.014], 8, { pasos: 1, cantos: true });
}

/** Una vela que ya ardió bastante, sobre su platito. */
export const cabo = (t: Talla, x: number, y: number, z: number, r: number, h: number): void => { t.tinte(HUESO).torno([[r * 1.35, 0], [r * 1.1, h * 0.14], [r, h * 0.9], [r * 0.7, h], [0.001, h * 0.94]], 9, { suave: false }, x, y, z); t.extra = [2, 0, 0]; t.tinte(NARANJA).tubo([v3(x, y + h * 0.96, z), v3(x + r * 0.15, y + h + r * 1.1, z), v3(x - r * 0.1, y + h + r * 3.1, z)], [r * 0.5, r * 0.75, 0.0006], 6, { pasos: 3 }); t.tinte(SOL).tubo([v3(x, y + h, z + r * 0.35), v3(x, y + h + r * 0.9, z + r * 0.5), v3(x, y + h + r * 1.9, z + r * 0.2)], [r * 0.3, r * 0.42, 0.0006], 5, { pasos: 2 }); t.extra = [0, 0, 0]; };
/** La que lleva Wicked en la otra mano, con platito de latón. */
export const vela = (t: Talla): void => { t.extra = [0, 0, 0]; t.tinte(MORA, 1.5).tubo([v3(0, -0.085, HUECO), v3(0, 0.05, HUECO)], [0.019, 0.019], 8, { pasos: 1, cantos: true }); t.tinte(LATON).torno([[0.02, 0.046], [0.052, 0.056], [0.06, 0.07], [0.052, 0.072], [0.001, 0.062]], 10, { suave: false, cantos: true }, 0, 0, HUECO); cabo(t, 0, 0.062, HUECO, 0.03, 0.1); t.tinte(HUESO); for (const [a, l] of [[0.4, 0.06], [1.6, 0.035], [2.9, 0.075], [4.4, 0.05]]) { const x = Math.sin(a) * 0.032, z = HUECO + Math.cos(a) * 0.032; t.tubo([v3(x * 0.8, 0.16, HUECO + (z - HUECO) * 0.8), v3(x, 0.155, z), v3(x, 0.155 - l, z)], [0.008, 0.009, 0.011], 6, { pasos: 2 }); } };
/** MOTHLIGHT: el farol del sereno, abierto. Las polillas salen por −Z. */
export function farol(t: Talla): void {
  const Y0 = 0.085, H = 0.17, W = -0.085, R = 0.074; t.extra = [0, 0, 0]; en(t, mt(0, 0, HUECO), () => cintas(t, -0.095, 0.05, ROSA, 3)); t.tinte(LATON).tubo([v3(0, -0.092, HUECO), v3(0, -0.112, HUECO)], [0.026, 0.026], 8, { pasos: 1, suave: false, cantos: true });
  t.tinte(MORA, 1.5).tubo([v3(0, 0.045, HUECO), v3(0, 0.07, -0.048), v3(0, Y0, W)], [0.02, 0.019, 0.032], 8, { pasos: 3 }); t.tinte(LATON).torno([[R * 0.6, Y0 - 0.008], [R * 1.22, Y0], [R * 1.28, Y0 + 0.02], [R * 1.05, Y0 + 0.028], [0.001, Y0 + 0.026]], 10, { suave: false, cantos: true }, 0, 0, W); t.tinte(HUESO).torno([[R * 1.02, Y0 + 0.027], [0.001, Y0 + 0.03]], 10, { suave: false }, 0, 0, W);
  for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * TAU, s = Math.sin(a) * R, c = Math.cos(a) * R; if (c < -R * 0.9) continue; t.tinte(LATON).tubo([v3(s, Y0 + 0.02, W + c), v3(s * 1.12, Y0 + H * 0.5, W + c * 1.12), v3(s, Y0 + H + 0.004, W + c)], [0.0075, 0.006, 0.0075], 6, { pasos: 3 }); }
  t.tinte(ROSA).torno([[R * 1.36, Y0 + H], [R * 1.4, Y0 + H + 0.012], [R * 1.02, Y0 + H + 0.052], [R * 0.5, Y0 + H + 0.082], [R * 0.24, Y0 + H + 0.096]], 10, { suave: false, cantos: true }, 0, 0, W); t.tinte(TINTA, 1.6).torno([[R * 1.3, Y0 + H - 0.01], [R * 1.42, Y0 + H - 0.006], [R * 1.42, Y0 + H + 0.008], [R * 1.3, Y0 + H + 0.01]], 10, { suave: false, cantos: true, tapas: false }, 0, 0, W);
  vuelta(10, (a) => tacha(t.tinte(HUESO), v3(Math.sin(a) * R * 1.38, Y0 + H + 0.001, W + Math.cos(a) * R * 1.38), v3(Math.sin(a), 0, Math.cos(a)), 0.0105, 0.026), 0.31); t.tinte(LATON).torno([[R * 0.3, Y0 + H + 0.094], [R * 0.3, Y0 + H + 0.108], [0.001, Y0 + H + 0.112]], 8, { suave: false, cantos: true }, 0, 0, W).rosca(v3(0, Y0 + H + 0.134, W), v3(1), Y, 0.022, 0.0068, 14, 6);
  cabo(t, 0, Y0 + 0.028, W, 0.028, 0.058); en(t, mt(R * 0.86, Y0 + H + 0.05, W + R * 0.86, -0.55, 0.785, 0.25), () => { t.tinte(CIELO); for (const s of [-1, 1]) t.placa(([[0, -0.004], [0.026, -0.026], [0.03, -0.008], [0.046, 0.026], [0.02, 0.022], [0, 0.008]] as [number, number][]).map(([x, y]) => [x * s, y] as [number, number]), 0.006, 0.0015); t.tinte(TINTA, 1.5).tubo([v3(0, -0.024, 0.004), v3(0, 0, 0.006), v3(0, 0.022, 0.004)], [0.003, 0.007, 0.004], 6, { pasos: 2 }); }); // la polilla, prendida como pin
}
/** HOLY SMOKE: un incensario robado de la capilla del palacio. Pesa, humea y vuelve. */
export function incensario(t: Talla): void {
  const W = -0.15, H = 0.035; t.extra = [0, 0, 0]; en(t, mt(0, 0, HUECO), () => cintas(t, -0.095, 0.055, SOL, 3)); t.tinte(LATON).tubo([v3(0, -0.092, HUECO), v3(0, -0.112, HUECO)], [0.026, 0.026], 8, { pasos: 1, suave: false, cantos: true });
  t.tinte(MORA, 1.5).tubo([v3(0, 0.05, HUECO), v3(0, 0.2, -0.026), v3(0, 0.292, -0.066), v3(0, 0.316, W + 0.01)], [0.021, 0.016, 0.013, 0.01], 8, { pasos: 4 }); t.tinte(LATON).rosca(v3(0, 0.298, W), v3(1), Y, 0.018, 0.006, 12, 6);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; eslabones(t.tinte(ACERO), v3(0, 0.285, W), v3(Math.sin(a) * 0.088, H + 0.085, W + Math.cos(a) * 0.088), 0.0125, 0.0038, 9, 5); }
  t.tinte(NARANJA).torno([[0.03, H - 0.066], [0.05, H - 0.058], [0.034, H - 0.036], [0.074, H + 0.004], [0.092, H + 0.044], [0.09, H + 0.064]], 14, { suave: false, cantos: [0, 1, 2] }, 0, 0, W); t.tinte(LATON).torno([[0.09, H + 0.056], [0.102, H + 0.062], [0.102, H + 0.082], [0.088, H + 0.088]], 14, { suave: false, cantos: true, tapas: false }, 0, 0, W);
  t.tinte(MORA, 1.5).torno([[0.088, H + 0.086], [0.078, H + 0.106], [0.044, H + 0.124], [0.014, H + 0.13]], 14, { suave: false, cantos: true }, 0, 0, W); tacha(t.tinte(LATON), v3(0, H + 0.128, W), Y, 0.014, 0.03); vuelta(9, (a) => tacha(t.tinte(HUESO), v3(Math.sin(a) * 0.1, H + 0.072, W + Math.cos(a) * 0.1), v3(Math.sin(a), 0, Math.cos(a)), 0.0125, 0.032));
  t.extra = [2, 0, 0]; t.tinte(SOL); vuelta(7, (a) => { const n = v3(Math.sin(a), 0, Math.cos(a)); en(t, mt(n.x * 0.075, H + 0.017, W + n.z * 0.075, 0, a, 0), () => t.placa([[-0.011, -0.012], [0.011, -0.012], [0.014, 0.008], [0, 0.022], [-0.014, 0.008]], 0.012, 0.002, 0.004)); }, 0.2); t.extra = [0, 0, 0];
}

/** Dos caños recortados para la otra mano, apuntando a −Z. Se quiebran por `GOZNE`: van aparte de la empuñadura. */
export const GOZNE = v3(0, 0.004, -0.105);
export function dosCanos(i: Talla): void {
  i.extra = [0, 0, 0]; for (const s of [-1, 1]) en(i, mt(s * 0.0275, 0.028, 0, -Math.PI / 2), () => { i.tinte(METAL, 1.5).torno([[0.02, 0], [0.026, 0.02], [0.026, 0.11], [0.022, 0.125], [0.0205, 0.35], [0.018, 0.36], [0.001, 0.35]], 12, { cantos: [2], sombra: [1, 1, 1, 1, 1, 0.3, 0.15], tapas: false }); i.tinte(LATON).torno([[0.02, 0.345], [0.03, 0.352], [0.031, 0.392], [0.026, 0.402], [0.018, 0.39], [0.017, 0.35]], 12, { suave: false, cantos: true, tapas: false }); cincho(i, 0.13, 0.021, 0.02, 0.006, 12); });
  i.tinte(ROSA).tubo([v3(0, 0.002, -0.12), v3(0, -0.006, -0.2), v3(0, 0.004, -0.28)], [[0.036, 0.018], [0.042, 0.024], [0.032, 0.013]], 8, { pasos: 2, suave: false, cantos: true }); i.tinte(TINTA, 1.5); for (let k = 0; k < 3; k++) i.recta(0, -0.012, -0.17 - k * 0.032, 0.088, 0.034, 0.009);
}
/** Un cartucho, con la base hacia +Z. */
export function cartucho(t: Talla): void { t.extra = [0, 0, 0]; en(t, mt(0, 0, 0, -Math.PI / 2), () => { t.tinte(ROSA, 1.15).torno([[0.001, 0.05], [0.0175, 0.048], [0.0185, 0.04], [0.0185, -0.022]], 10, { cantos: [1, 2] }); t.tinte(SOL).torno([[0.0195, -0.02], [0.0205, -0.034], [0.024, -0.036], [0.024, -0.043], [0.001, -0.043]], 10, { cantos: true }); }); }
/** El fogonazo de cada boca: dos estrellas cruzadas, encendidas. */
export function fogonazo(t: Talla): void { t.extra = [3, 0, 0]; t.tinte(SOL, 1.6).placa(estrella(9, 0.2, 0.075), 0.004, 0.001); en(t, mt(0, 0, 0.012), () => t.tinte(0xffffff, 1.8).placa(estrella(7, 0.11, 0.045), 0.004, 0.001)); }
/** La empuñadura, con los gatillos. */
export function culataCanos(i: Talla): void {
  i.extra = [0, 0, 0]; i.tinte(TINTA, 1.6).tubo([v3(0, 0.026, 0.075), v3(0, 0.022, 0.0), v3(0, 0.022, -0.11)], [[0.03, 0.028], [0.05, 0.036], [0.05, 0.03]], 8, { e: 3.6, pasos: 2, arriba: Y }); for (const s of [-1, 1]) { en(i, mt(s * 0.05, 0.02, -0.045, 0, s * Math.PI / 2, 0), () => i.tinte(SOL).placa(estrella(6, 0.027, 0.013), 0.007, 0.002)); i.tinte(LATON).tubo([v3(s * 0.02, 0.05, 0.045), v3(s * 0.023, 0.078, 0.056), v3(s * 0.023, 0.09, 0.082)], [0.0085, 0.008, 0.004], 6, { pasos: 3 }); }
  i.tinte(ROSA).tubo([v3(0, 0.016, 0.05), v3(0, -0.015, 0.045), v3(0, -0.07, 0.015), v3(0, -0.125, 0.012)], [[0.024, 0.03], [0.02, 0.026], [0.0185, 0.024], [0.026, 0.034]], 8, { pasos: 3, arriba: Z });
}
/** La mitad de adelante de los dos caños, encendida: una vaina apenas más ancha que el hierro. */
export function alRojo(t: Talla): void { t.extra = [2, 0, 0]; for (const s of [-1, 1]) en(t, mt(s * 0.0275, 0.028, 0, -Math.PI / 2), () => { t.tinte(P.peligro, 1.15).torno([[0.0228, 0.24], [0.0216, 0.346]], 12, { tapas: false }).torno([[0.0312, 0.351], [0.0322, 0.393], [0.0268, 0.4035], [0.0186, 0.391]], 12, { suave: false, tapas: false }); }); }

/** El zapatón: plataforma por bloques, punta enorme y hebilla. La pierna viene de +Z y pisa hacia −Z, con la punta arriba. */
export function bota(t: Talla): void {
    t.extra = [0, 0, 0]; en(t, mt(0, 0, 0, Math.PI / 2), () => { for (let i = 0; i < 6; i++) t.tinte(i % 2 ? ROSA : TINTA, i % 2 ? 0.9 : 1.6).torno([[0.09 + i * 0.006, 0.3 + i * 0.1], [0.096 + i * 0.006, 0.4 + i * 0.1]], 12, { tapas: false }); t.tinte(MORA, 1.5).torno([[0.06, -0.04], [0.082, 0.02], [0.088, 0.13], [0.1, 0.25], [0.116, 0.262], [0.118, 0.31], [0.104, 0.322], [0.088, 0.3]], 14, { cantos: [3, 4, 5], tapas: false }); t.tinte(SOL); for (const y of [0.085, 0.19]) t.torno([[0.084 + y * 0.05, y], [0.096 + y * 0.05, y + 0.005], [0.096 + y * 0.05, y + 0.03], [0.084 + y * 0.05, y + 0.035]], 14, { cantos: [1, 2], tapas: false }); });
    for (const z of [0.102, 0.207]) { t.tinte(LATON).recta(0, 0.102, z, 0.056, 0.014, 0.05); t.tinte(TINTA, 1.4).recta(0, 0.109, z, 0.032, 0.006, 0.028); }
    t.tinte(MORA, 1.5).tubo([v3(0, -0.055, -0.006), v3(0, 0.03, -0.022), v3(0, 0.11, -0.034), v3(0, 0.17, -0.044)], [[0.068, 0.062], [0.069, 0.066], [0.072, 0.052], [0.078, 0.046]], 12, { arriba: Z, pasos: 2 }); t.tinte(ROSA).tubo([v3(0, 0.13, -0.036), v3(0, 0.19, -0.036), v3(0, 0.262, -0.046), v3(0, 0.3, -0.066)], [[0.079, 0.052], [0.094, 0.062], [0.082, 0.05], [0.04, 0.02]], 12, { arriba: Z, pasos: 3, cantos: [0] });
    en(t, mt(0, 0.2, 0.028, -0.12, 0, 0.2), () => t.tinte(SOL).placa(estrella(6, 0.052, 0.025), 0.012, 0.004)); t.tinte(HUESO); for (let i = 0; i < 4; i++) t.tubo([v3(-0.036, 0.03 + i * 0.026, 0.036 - i * 0.012), v3(0.036, 0.042 + i * 0.026, 0.034 - i * 0.012)], [0.0062, 0.0062], 5, { pasos: 1 });
    const suela: [number, number][] = [[-0.062, -0.125], [0.062, -0.125], [0.072, 0.02], [0.1, 0.15], [0.092, 0.27], [0.046, 0.325], [-0.046, 0.325], [-0.092, 0.27], [-0.1, 0.15], [-0.072, 0.02]]; t.tinte(HUESO).placa(suela, 0.052, 0.008, -0.106); t.tinte(ROSA).placa(suela.map(([x, y]) => [x * 1.04, y * 1.02 - 0.001] as [number, number]), 0.012, 0.003, -0.106);
    t.tinte(TINTA, 1.6); for (const [y, h, w] of [[-0.085, 0.07, 0.13], [0.0, 0.05, 0.142], [0.085, 0.06, 0.176], [0.165, 0.055, 0.2], [0.24, 0.055, 0.186], [0.3, 0.036, 0.11]]) t.recta(0, y, -0.15, w, h, 0.042);
}
