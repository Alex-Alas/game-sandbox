// Lo que la Artillera lleva en la zurda cuando no es la escopeta: el mortero de engrudo, con su barrilito de abrojos, y el fuelle de fragua.
// Se empuñan igual que la escopeta: la mano por debajo, la boca hacia −Z.
import { mas, v3, type V3 } from '../sim/vec.ts';
import { CUERO, LATON, MADERA, METAL } from './arsenal.ts';
import { BARRO, MARFIL, TAU, cincho, en, mt, pua, vuelta } from './forja.ts';
import { P } from './paleta.ts';
import type { Talla } from './talla.ts';

/** Culata corta de madera, debajo del arma. */
function puno(t: Talla, z: number, y: number): void {
  t.tinte(MADERA, 1.25).tubo([v3(0, y, z), v3(0, y - 0.035, z - 0.004), v3(0, -0.075, 0.017), v3(0, -0.122, 0.012)], [[0.021, 0.027], [0.018, 0.024], [0.017, 0.022], [0.022, 0.028]], 10, { pasos: 3, arriba: v3(0, 0, 1) });
  t.tinte(LATON, 0.8).tubo([v3(0, -0.12, 0.012), v3(0, -0.134, 0.0115)], [[0.024, 0.03], [0.022, 0.028]], 10, { pasos: 1, arriba: v3(0, 0, 1), cantos: true });
}
/** EL ABROJO: bola de hierro con púas de latón y una mecha al rojo en la cintura. Se clava donde caiga. Centro en el origen, radio `r`. */
export function abrojo(t: Talla, r: number, puas = 8): void {
  t.extra = [0, 0, 0]; t.tinte(METAL, 0.85).torno([[0.001, -r], [r * 0.55, -r * 0.84], [r * 0.9, -r * 0.44], [r, -r * 0.14]], 14, { tapas: false }).torno([[r, r * 0.14], [r * 0.9, r * 0.44], [r * 0.55, r * 0.84], [0.001, r]], 14, { tapas: false });
  t.extra = [2, 0, 0]; t.tinte(P.peligro, 1.1).torno([[r * 0.97, -r * 0.14], [r * 0.97, r * 0.14]], 14, { tapas: false }); t.extra = [0, 0, 0];
  const dirs: V3[] = [v3(0, 1), v3(0, -1)]; for (let i = 0; i < puas - 2; i++) { const a = (i / (puas - 2)) * TAU, y = i % 2 ? 0.55 : -0.55, c = Math.sqrt(1 - y * y); dirs.push(v3(Math.sin(a) * c, y, Math.cos(a) * c)); }
  t.tinte(LATON, 0.95); for (const d of dirs) pua(t, [mas(v3(), d, r * 0.9), mas(v3(), d, r * 1.2), mas(v3(), d, r * 1.62)], r * 0.24, 6);
}
/** EL MORTERO DE ENGRUDO: boca ancha de barro cocido, un barrilito que gira con seis abrojos y la brea que chorrea del labio. */
export function engrudo(t: Talla): void {
  puno(t, 0.03, 0.012); t.tinte(LATON, 0.8).tubo([v3(0, -0.006, -0.012), v3(0, -0.044, -0.022), v3(0, -0.052, 0.002), v3(0, -0.04, 0.02)], [0.005, 0.0055, 0.0055, 0.004], 7, { pasos: 4 });
  en(t, mt(0, 0.05, 0, -Math.PI / 2), () => { // boca hacia +Y y arriba hacia +Z
    t.tinte(METAL, 1.3).cuerpo([[-0.066, 0.018, 0.02], [-0.056, 0.034, 0.036, 0, -0.004], [-0.012, 0.038, 0.04, 0, -0.004], [-0.004, 0.032, 0.034, 0, -0.004]], 3.4, 16, { cantos: [1, 2] }); // recámara
    t.tinte(BARRO, 0.85).torno([[0.036, 0.1], [0.05, 0.112], [0.046, 0.15], [0.041, 0.2], [0.045, 0.25], [0.064, 0.285], [0.07, 0.3], [0.067, 0.31], [0.055, 0.302], [0.043, 0.25], [0.036, 0.18], [0.001, 0.17]], 24, { cantos: [1, 6, 7], sombra: [0.8, 1, 1, 1, 1, 1, 1.05, 1, 0.5, 0.3, 0.15, 0.1], tapas: false });
    t.tinte(LATON, 0.85); cincho(t, 0.114, 0.0485, 0.016, 0.006, 24); cincho(t, 0.205, 0.0405, 0.014, 0.005, 24);
    t.tinte(METAL, 1.6).tubo([v3(0, -0.03, 0.036), v3(0, 0.02, 0.081), v3(0, 0.08, 0.081), v3(0, 0.118, 0.054)], [[0.011, 0.005], [0.011, 0.006], [0.011, 0.006], [0.009, 0.005]], 8, { pasos: 4, arriba: v3(0, 0, 1) }); // puente que sujeta el barrilito por arriba
    { const n = 40, borde = (a: number): number => 0.284 - 0.05 * Math.pow(Math.max(0, Math.sin(a * 2 + 0.6)), 2.2) - 0.022 * Math.pow(Math.max(0, Math.sin(a * 5 + 1)), 3), pared = (y: number): number => (y > 0.285 ? 0.064 + (y - 0.285) * 0.4 : 0.045 + Math.max(0, y - 0.25) * 0.54), aro = (f: (a: number) => [number, number]): V3[] => Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU, [r, y] = f(a); return v3(Math.sin(a) * r, y, Math.cos(a) * r); });
      t.tinte(0x3b2418, 1.25).anillos([aro(() => [0.05, 0.3]), aro(() => [0.06, 0.313]), aro(() => [0.072, 0.311]), aro(() => [0.0735, 0.298]), aro((a) => { const y = borde(a) + 0.01; return [pared(y) + 0.0055, y]; }), aro((a) => [pared(borde(a)) - 0.001, borde(a)])], { tapas: false }); } // brea que chorrea del labio
    en(t, mt(0, 0.302, 0), () => abrojo(t, 0.033));
  });
}
/** El barrilito del mortero, aparte porque gira. Eje Z, centrado en el origen. */
export function barrilito(t: Talla): void {
  en(t, mt(0, 0, 0, -Math.PI / 2), () => {
    for (let i = 0; i < 12; i++) en(t, mt(0, 0, 0, 0, (i / 12) * TAU, 0), () => { t.tinte(MADERA, i % 2 ? 1.5 : 1.15).tubo([v3(0, -0.047, 0.054), v3(0, 0, 0.061), v3(0, 0.047, 0.054)], [[0.0152, 0.007], [0.017, 0.007], [0.0152, 0.007]], 6, { e: 5, pasos: 3, arriba: v3(0, 0, 1) }); }); // duelas
    t.tinte(METAL, 1.1).torno([[0.052, -0.041], [0.001, -0.041]], 18, { tapas: false }).torno([[0.001, 0.041], [0.052, 0.041]], 18, { tapas: false });
    t.tinte(LATON, 0.85); for (const y of [-0.045, 0.033]) cincho(t, y, 0.0585, 0.012, 0.0055, 24);
    vuelta(6, (a) => en(t, mt(Math.sin(a) * 0.033, -0.043, Math.cos(a) * 0.033), () => { t.tinte(METAL, 0.8).torno([[0.001, -0.013], [0.0085, -0.0105], [0.0128, -0.003], [0.0128, 0.002]], 10, { tapas: false }); t.extra = [2, 0, 0]; t.tinte(P.peligro).torno([[0.0137, -0.0005], [0.0137, 0.0035]], 10, { tapas: false }); t.extra = [0, 0, 0]; t.tinte(LATON, 0.95); pua(t, [v3(0, -0.011, 0), v3(0, -0.017, 0), v3(0, -0.026, 0)], 0.004, 5); }));
    t.tinte(LATON, 0.9).torno([[0.001, -0.056], [0.007, -0.054], [0.009, -0.047], [0.009, -0.041]], 10, { tapas: false });
  });
}

/** Contorno de lágrima del fuelle, visto desde arriba: [x, z], con la punta en la bisagra (z negativa). */
const lagrima = (k: number, n = 26): [number, number][] => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, z = Math.cos(a), w = 0.086 * Math.pow((1 + z) / 2, 0.62) + 0.017; return [Math.sin(a) * w * k * (0.86 + 0.14 * Math.abs(Math.sin(a))), -0.045 + z * 0.125 * (0.94 + 0.06 * k)]; });
/** Dónde está la bisagra y cuánto se abre. */ export const BISAGRA = { y: 0.028, z: -0.17, abre: 0.34 };
/** EL FUELLE DE FRAGUA, parte de abajo: la tabla, la tobera de latón y el puño. */
export function fuelleBase(t: Talla): void {
  puno(t, 0.03, 0.004); en(t, mt(0, 0.018, 0, Math.PI / 2), () => t.tinte(MADERA, 1.2).placa(lagrima(1).map(([x, z]): [number, number] => [x, z]), 0.018, 0.005));
  en(t, mt(0, 0.028, -0.14, -Math.PI / 2), () => { // cuello y tobera
    t.tinte(METAL, 1.45).cuerpo([[-0.012, 0.03, 0.017], [0.004, 0.036, 0.024], [0.044, 0.032, 0.024], [0.052, 0.024, 0.02]], 3.2, 16, { cantos: [1, 2] });
    t.tinte(LATON, 0.9).torno([[0.021, 0.046], [0.023, 0.06], [0.0165, 0.085], [0.0145, 0.15], [0.02, 0.185], [0.029, 0.206], [0.0305, 0.213], [0.026, 0.215], [0.016, 0.19], [0.001, 0.15]], 18, { cantos: [1, 6, 7], sombra: [1, 1, 1, 1, 1, 1, 1, 0.8, 0.35, 0.15], tapas: false }); t.tinte(BARRO, 0.9); cincho(t, 0.098, 0.0158, 0.02, 0.005, 16);
  });
}
/** El cuero plegado: nace en la bisagra (origen) y se abre hacia atrás. Alto 1 a la distancia 1: la escala en Y lo abre y lo cierra. */
export function fuelleCuero(t: Talla): void {
  const n = 9; t.extra = [0, 0, 0]; t.tinte(0xa8402f, 1.15).anillos(Array.from({ length: n }, (_, i) => { const f = i / (n - 1), k = i % 2 ? 0.98 : 0.8; return lagrima(k).map(([x, z]) => v3(x, Math.max(0.004, z - BISAGRA.z) * f, z - BISAGRA.z)); }), { cantos: true, tapas: false, sombra: Array.from({ length: n }, (_, i) => (i % 2 ? 1.2 : 0.5)) });
}
/** La tabla de arriba, con sus clavos, el rombo de latón y la oreja de donde se empuja. Origen en la bisagra. */
export function fuelleTapa(t: Talla): void {
  t.extra = [0, 0, 0]; const L = lagrima(1); en(t, mt(0, 0.009, 0, Math.PI / 2), () => t.tinte(MADERA, 1.45).placa(L.map(([x, z]): [number, number] => [x, z - BISAGRA.z]), 0.018, 0.005));
  t.tinte(LATON, 0.9); lagrima(0.86, 16).forEach(([x, z]) => t.remache(v3(x, 0.018, z - BISAGRA.z - (z > 0.04 ? 0.012 : 0)), v3(0, 1), 0.0052));
  en(t, mt(0, 0.0195, 0.14, Math.PI / 2), () => { t.tinte(LATON, 0.85).placa([[0, -0.062], [0.034, 0], [0, 0.05], [-0.034, 0]], 0.006, 0.0025); t.tinte(BARRO, 1).placa([[0, -0.034], [0.018, 0], [0, 0.028], [-0.018, 0]], 0.006, 0.002, -0.003); });
  t.tinte(MADERA, 1.2).tubo([v3(0, 0.01, 0.235), v3(0, 0.012, 0.27), v3(0, 0.02, 0.3)], [[0.026, 0.009], [0.015, 0.009], [0.019, 0.011]], 10, { pasos: 3, arriba: v3(0, 1) }); t.tinte(LATON, 0.85).tubo([v3(0, 0.02, 0.298), v3(0, 0.022, 0.308)], [[0.021, 0.013], [0.019, 0.011]], 10, { pasos: 1, arriba: v3(0, 1), cantos: true });
  t.tinte(CUERO, 1.7).tubo([v3(-0.032, 0.006, 0.006), v3(0, 0.014, 0.002), v3(0.032, 0.006, 0.006)], [[0.012, 0.005], [0.013, 0.006], [0.012, 0.005]], 8, { pasos: 3, arriba: v3(0, 0, 1) });
}
