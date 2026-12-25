// Lo que se ve en las manos: el arma de cada oficio (arsenal.ts), la escopeta, la puntadora y la lanzadera, y cómo se mueven. Escena aparte, para que nunca se meta en una pared.
import { AdditiveBlending, Color, DoubleSide, Group, Mesh, PerspectiveCamera, RingGeometry, Scene, ShaderMaterial, Vector3 } from 'three';
import { Artillera, Cazador, Pendulo } from '../sim/clases.ts';
import type { ClaseId } from '../sim/clases.ts';
import { Hilandera } from '../sim/hilandera.ts';
import { Veladora } from '../sim/veladora.ts';
import { farol, incensario, vela } from './vigilia.ts';
import { N } from '../sim/numeros.ts';
import type { Partida, Sucedido } from '../sim/partida.ts';
import { v3, type V3 } from '../sim/vec.ts';
import { CUERO, HUECO, LATON, MADERA, METAL, NEGRO, TELA, agujon, bastidor, crisol, hebra, mango, mediaTijera, rueda, ruedaMayor, sable, tobera } from './arsenal.ts';
import { MARFIL, cincho, en, hoz, mt, vuelta } from './forja.ts';
import { matArma } from './materiales.ts';
import { BISAGRA, barrilito, engrudo, fuelleBase, fuelleCuero, fuelleTapa } from './zurda.ts';
import { Garra, antebrazo, mano } from './manos.ts';
import { P } from './paleta.ts';
import { Talla } from './talla.ts';

type Pose = [number, number, number, number, number, number]; // x y z y giros x y z
const entre = (a: Pose, b: Pose, k: number): Pose => a.map((v, i) => v + (b[i] - v) * k) as Pose;
const sale = (k: number): number => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

/** La bota de taller: suela claveteada, puntera de acero y caña con canillera. La pierna viene de +Z y pisa hacia −Z, con la punta arriba. */
function bota(): Talla {
  const t = new Talla(); t.extra = [0, 0, 0]; en(t, mt(0, 0, 0, Math.PI / 2), () => {
    t.tinte(TELA, 1.35).torno([[0.05, 0.02], [0.066, 0.08], [0.07, 0.24], [0.094, 0.27], [0.088, 0.32], [0.106, 0.38], [0.1, 0.45], [0.122, 0.56], [0.13, 0.9]], 14, { sombra: [1, 1, 0.5, 1.1, 0.6, 1.1, 0.6, 1.1, 1] }); t.tinte(CUERO, 1.8).torno([[0.055, -0.03], [0.07, 0.03], [0.078, 0.13], [0.084, 0.235], [0.092, 0.24], [0.092, 0.262], [0.08, 0.265]], 16, { cantos: [3, 4, 5], tapas: false });
    t.tinte(LATON, 0.75); for (const y of [0.055, 0.165]) t.torno([[0.074 + y * 0.05, y], [0.084 + y * 0.05, y + 0.004], [0.084 + y * 0.05, y + 0.018], [0.074 + y * 0.05, y + 0.022]], 16, { cantos: [1, 2], tapas: false });
  });
  en(t, mt(0, 0.078, 0.15, -Math.PI / 2 + 0.06), () => { t.tinte(METAL, 1.6).placa([[-0.036, -0.12], [0.036, -0.12], [0.052, 0.05], [0, 0.11], [-0.052, 0.05]], 0.014, 0.006); t.tinte(MARFIL, 0.85).placa([[-0.012, -0.09], [0.012, -0.09], [0.02, 0.03], [0, 0.07], [-0.02, 0.03]], 0.008, 0.003, 0.01); }); // canillera
  t.tinte(CUERO, 1.7).tubo([v3(0, -0.045, -0.01), v3(0, 0.03, -0.03), v3(0, 0.11, -0.055), v3(0, 0.185, -0.075)], [[0.055, 0.05], [0.056, 0.052], [0.055, 0.04], [0.045, 0.026]], 14, { arriba: v3(0, 0, 1), pasos: 3 }); t.tinte(METAL, 1.7).tubo([v3(0, 0.135, -0.058), v3(0, 0.175, -0.066), v3(0, 0.212, -0.078)], [[0.056, 0.038], [0.053, 0.034], [0.03, 0.016]], 14, { arriba: v3(0, 0, 1), pasos: 3, cantos: [0] });
  t.tinte(NEGRO, 1.5).placa([[-0.046, -0.1], [0.046, -0.1], [0.05, 0.02], [0.062, 0.13], [0.046, 0.215], [0, 0.236], [-0.046, 0.215], [-0.062, 0.13], [-0.05, 0.02]], 0.03, 0.007, -0.105); t.tinte(LATON, 0.8); for (const y of [0.045, 0.085]) t.tubo([v3(-0.056, y, -0.03), v3(-0.03, y + 0.004, 0.012 - y * 0.25), v3(0.03, y + 0.004, 0.012 - y * 0.25), v3(0.056, y, -0.03)], [0.006, 0.006], 6, { pasos: 3 }); // cordones de latón
  return t;
}
/** Escopeta de dos caños para la otra mano, apuntando a −Z. */
function dosCanos(i: Talla): void {
  for (const s of [-1, 1]) en(i, mt(s * 0.0245, 0.026, 0, -Math.PI / 2), () => { i.tinte(METAL, 1.4).torno([[0.019, 0], [0.0225, 0.02], [0.0225, 0.1], [0.0195, 0.12], [0.018, 0.36], [0.021, 0.38], [0.0225, 0.405], [0.0175, 0.41], [0.0145, 0.39], [0.001, 0.36]], 14, { cantos: [2, 6, 7], sombra: [1, 1, 1, 1, 1, 1, 1, 0.8, 0.3, 0.15], tapas: false }); i.tinte(LATON, 0.8); for (const y of [0.125, 0.25, 0.352]) cincho(i, y, 0.0186, 0.014, 0.0035, 14); });
  i.tinte(METAL, 1.2).tubo([v3(0, 0.024, 0.07), v3(0, 0.022, 0.0), v3(0, 0.022, -0.1)], [[0.026, 0.024], [0.041, 0.031], [0.043, 0.027]], 14, { e: 3.4, pasos: 2, arriba: v3(0, 1) }); i.tinte(LATON, 0.8); for (const s of [-1, 1]) { en(i, mt(s * 0.042, 0.022, -0.04, 0, s * (Math.PI / 2), 0), () => hoz(i, [[-s * 0.05, 0.004], [0, 0.012], [s * 0.045, -0.006]], [0, 0.018, 0], 0.006, 0.004)); i.tubo([v3(s * 0.018, 0.045, 0.045), v3(s * 0.02, 0.068, 0.056), v3(s * 0.02, 0.076, 0.078)], [0.006, 0.0055, 0.003], 6, { pasos: 3 }); }
  i.tinte(0x5a3b2a, 1.1).tubo([v3(0, 0.016, 0.05), v3(0, -0.015, 0.045), v3(0, -0.07, 0.015), v3(0, -0.115, 0.012)], [[0.02, 0.026], [0.018, 0.024], [0.017, 0.022], [0.021, 0.027]], 10, { pasos: 3, arriba: v3(0, 0, 1) }).tubo([v3(0, 0.002, -0.12), v3(0, -0.004, -0.2), v3(0, 0.004, -0.27)], [[0.03, 0.014], [0.034, 0.019], [0.026, 0.01]], 10, { pasos: 3 });
}
/** La mitad de adelante de los dos caños, encendida: una vaina apenas más ancha que el hierro. */
function alRojo(t: Talla): void { t.extra = [2, 0, 0]; for (const s of [-1, 1]) en(t, mt(s * 0.0245, 0.026, 0, -Math.PI / 2), () => { t.tinte(P.peligro, 1.15).torno([[0.0196, 0.268], [0.0192, 0.349]], 14, { tapas: false }).torno([[0.0193, 0.369], [0.0222, 0.381], [0.0238, 0.406], [0.0186, 0.4115], [0.0156, 0.39], [0.001, 0.362]], 14, { tapas: false }); }); }
/** Una vuelta de hilo en una bobina: hebras mates con surcos y, cada tres, una encendida. */
const devana = (t: Talla, y: number, R: number, k: number): void => { const viva = k % 3 === 1; t.extra = [viva ? 2 : 0, 0, 0]; t.tinte(viva ? P.solInicio : k % 3 ? 0xc9933f : 0xe0b257, viva ? 0.85 : 1).rosca(v3(0, y, 0), v3(1), v3(0, 0, 1), R - (k % 2) * 0.0012, 0.0046, 16, 6); t.extra = [0, 0, 0]; };
/** LA PUNTADORA: el cabezal de una máquina de coser vuelto pistola. Empuñadura en Y, dispara hacia −Z. */
function puntadora(t: Talla): void {
  const Y = v3(0, 1), H = 0.122; mango(t, 0, HUECO, -0.085, 0.05); t.extra = [0, 0, 0];
  t.tinte(NEGRO, 1.5).tubo([v3(0, 0.05, HUECO), v3(0, 0.075, HUECO + 0.004), v3(0, 0.1, HUECO + 0.012)], [[0.02, 0.024], [0.022, 0.032], [0.03, 0.05]], 14, { arriba: v3(0, 0, 1), pasos: 2 });
  t.tubo([v3(0, 0.082, -0.05), v3(0, 0.03, -0.088), v3(0, 0.012, -0.066), v3(0, 0.012, -0.046)], [0.0055, 0.0055, 0.0055, 0.005], 7, { pasos: 4 }); // guardamonte
  en(t, mt(0, H, 0, -Math.PI / 2), () => { // cuerpo esmaltado: panza atrás, cintura y cabezal
    t.tinte(NEGRO, 1.5).cuerpo([[-0.082, 0.02, 0.022], [-0.072, 0.032, 0.036], [-0.02, 0.037, 0.043], [0.03, 0.033, 0.038], [0.065, 0.024, 0.028], [0.1, 0.024, 0.028], [0.118, 0.032, 0.037], [0.16, 0.032, 0.037], [0.168, 0.026, 0.03]], 2.7, 20, { cantos: [6, 7] });
    t.tinte(LATON, 0.85); for (const [y, a, b] of [[-0.066, 0.0345, 0.039], [0.112, 0.0325, 0.0375], [0.16, 0.034, 0.039]]) t.cuerpo([[y - 0.004, a - 0.004, b - 0.004], [y - 0.002, a, b], [y + 0.002, a, b], [y + 0.004, a - 0.004, b - 0.004]], 2.7, 20, { tapas: false });
  });
  t.tinte(LATON, 0.8); for (const s of [-1, 1]) { // filigrana dorada en los costados y sobre el lomo
    t.tubo([v3(s * 0.037, H + 0.012, 0.055), v3(s * 0.0395, H + 0.02, 0.03), v3(s * 0.0395, H - 0.004, 0.008), v3(s * 0.037, H - 0.012, -0.016), v3(s * 0.034, H + 0.006, -0.034), v3(s * 0.0285, H + 0.004, -0.055)], [0.001, 0.0026, 0.003, 0.003, 0.0024, 0.001], 5, { pasos: 4 });
    t.remache(v3(s * 0.0325, H + 0.012, -0.14), v3(s), 0.0055); t.remache(v3(s * 0.0325, H - 0.014, -0.14), v3(s), 0.0055);
  }
  en(t, mt(0, H, 0.083), () => { for (const s of [-1, 1]) t.placa(Array.from({ length: 9 }, (_, k): [number, number] => { const a = s * Math.PI / 2 + (k / 8) * Math.PI - 0.35; return [Math.cos(a) * 0.017 + Math.cos(s * Math.PI / 2 + Math.PI / 2 - 0.35) * 0.003, Math.sin(a) * 0.017 + Math.sin(s * Math.PI / 2 + Math.PI / 2 - 0.35) * 0.003]; }), 0.005, 0.0015); }); // el sol partido, en la tapa de atrás
  t.tinte(METAL, 1.7).tubo([v3(-0.03, H, 0.026), v3(-0.052, H, 0.026)], [0.011, 0.011], 10, { pasos: 1, cantos: true }); // eje del volante
  en(t, mt(0.004, 0.158, 0.03), () => { t.tinte(LATON, 0.85).torno([[0.024, 0], [0.026, 0.003], [0.024, 0.007], [0.006, 0.008]], 16, { cantos: [1, 2] }).torno([[0.007, 0.066], [0.009, 0.069], [0.0075, 0.078], [0.001, 0.081]], 10); t.tinte(CUERO, 1.2).torno([[0.02, 0.008], [0.009, 0.066]], 12); for (let k = 0; k < 7; k++) devana(t, 0.013 + k * 0.0083, 0.0185 - k * 0.0016, k); }); // cono de hilo
  t.tinte(METAL, 1.8); for (const [y, z] of [[0.166, -0.045], [0.17, -0.148]]) { t.tubo([v3(0, y - 0.02, z), v3(0, y - 0.005, z)], [0.0035, 0.0028], 6, { pasos: 1 }); t.rosca(v3(0, y, z), v3(1), Y, 0.006, 0.0018, 10, 5); } // guías
  hebra(t, [v3(0.004, 0.224, 0.03), v3(0.002, 0.19, -0.01), v3(0, 0.166, -0.045), v3(0, 0.172, -0.09)]); hebra(t, [v3(0, 0.172, -0.09), v3(0, 0.174, -0.12), v3(0, 0.17, -0.148), v3(0, 0.15, -0.19), v3(0, H + 0.006, -0.226)]);
  t.tinte(METAL, 2); for (const s of [-1, 1]) t.tubo([v3(s * 0.013, H - 0.026, -0.16), v3(s * 0.016, H - 0.022, -0.2), v3(s * 0.0165, H - 0.004, -0.236), v3(s * 0.013, H + 0.003, -0.27)], [[0.006, 0.0045], [0.0065, 0.004], [0.0065, 0.004], [0.003, 0.002]], 7, { pasos: 3, arriba: Y }); t.tubo([v3(-0.0165, H - 0.008, -0.23), v3(0.0165, H - 0.008, -0.23)], [0.004, 0.004], 6, { pasos: 1 }); // prensatelas
}
/** La barra que clava: entra y sale en cada disparo. */
function barra(t: Talla): void {
  t.extra = [0, 0, 0]; t.tinte(METAL, 2.1).tubo([v3(0, 0, -0.13), v3(0, 0, -0.216)], [0.0085, 0.0085], 10, { pasos: 1 }); t.tinte(LATON, 0.9).tubo([v3(0, 0, -0.206), v3(0, 0, -0.228)], [0.0125, 0.0125], 10, { pasos: 1, cantos: true }).tubo([v3(0.01, 0, -0.217), v3(0.024, 0, -0.217)], [0.004, 0.0055], 7, { pasos: 1 });
  t.tinte(0xc8d0de).tubo([v3(0, 0, -0.225), v3(0, 0, -0.3), v3(0, 0, -0.385)], [0.0058, 0.0048, 0.0004], 8, { pasos: 1 }); hebra(t, [v3(0, 0.0065, -0.228), v3(0.0055, 0.004, -0.27), v3(0, 0.0055, -0.31), v3(-0.004, 0.001, -0.345)], 0.0019);
}
/** Volante de fundición con manivela, eje X. */
function volante(t: Talla): void {
  t.extra = [0, 0, 0]; en(t, mt(0, 0, 0, 0, 0, Math.PI / 2), () => { t.tinte(NEGRO, 1.6).torno([[0.041, -0.006], [0.05, -0.0065], [0.0535, 0], [0.05, 0.0065], [0.041, 0.006], [0.041, -0.006]], 26, { cantos: [1, 3], tapas: false }); t.tinte(LATON, 0.85).rosca(v3(0, 0.0065, 0), v3(1), v3(0, 0, 1), 0.0455, 0.0022, 26, 5).torno([[0.014, -0.007], [0.014, 0.008], [0.009, 0.012], [0.001, 0.013]], 12, { cantos: [1] }); vuelta(5, (a) => t.tinte(NEGRO, 1.8).tubo([v3(Math.sin(a) * 0.01, 0, Math.cos(a) * 0.01), v3(Math.sin(a + 0.35) * 0.027, 0, Math.cos(a + 0.35) * 0.027), v3(Math.sin(a + 0.4) * 0.044, 0, Math.cos(a + 0.4) * 0.044)], [0.0055, 0.004, 0.005], 6, { pasos: 3 })); t.tinte(MADERA, 1.7).torno([[0.004, 0.006], [0.0075, 0.012], [0.0085, 0.022], [0.006, 0.03], [0.001, 0.032]], 9, {}, 0.044, 0, 0); });
}
/** LA LANZADERA: la barca del telar, que cruza llevando el hilo. Eje Y; la canilla gira en su ventana. */
function lanzadera(t: Talla): void {
  const z = HUECO, n = 22, m = 20, y0 = 0.03, L = 0.27, G = (k: number, a: number): V3 => { // casco de una sola pieza, con la ventana hundida en la cara que se ve
    const e = Math.pow(Math.sin(Math.PI * (0.1 + 0.8 * k)), 0.8), w = 0.041 * e, h = 0.023 * (0.55 + 0.45 * e), x = Math.sin(a), q = Math.cos(a), b = Math.pow(Math.abs(x), 0.8) * Math.sign(x), d = Math.pow(Math.abs(q), 0.8) * Math.sign(q); return v3(b * w, y0 + L * k, z + d * h); };
  const aro = (k: number, lado: number): V3[] => { const a0 = 0.62 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.14) / 0.72)))), 0.45); return Array.from({ length: m }, (_, i) => { const p = G(k, a0 + (i / (m - 1)) * (Math.PI - a0)); return v3(p.x * lado, p.y, p.z); }); };
  mango(t, 0, z, -0.082, 0.03); t.tinte(METAL, 2).tubo([v3(0, -0.094, z), v3(0, -0.12, z), v3(0, -0.158, z)], [0.02, 0.0125, 0.0006], 10, { pasos: 2 });
  for (const s of [1, -1]) for (let f = 0; f < n; f++) { const A = aro(f / n, s), B = aro((f + 1) / n, s); t.tinte(MADERA, 1.45); for (let i = 0; i < m - 1; i++) { const q = s > 0 ? [A[i], A[i + 1], B[i + 1], B[i]] : [B[i], B[i + 1], A[i + 1], A[i]]; t.tri(q[0], q[1], q[2]); t.tri(q[0], q[2], q[3]); } }
  t.tinte(CUERO, 0.8).cuerpo([[0.06, 0.012, 0.003, 0, z - 0.011], [0.1, 0.026, 0.004, 0, z - 0.013], [0.165, 0.031, 0.004, 0, z - 0.014], [0.23, 0.026, 0.004, 0, z - 0.013], [0.272, 0.012, 0.003, 0, z - 0.011]], 2.4, 14); // fondo de la ventana
  t.tinte(LATON, 0.85); for (const s of [-1, 1]) t.tubo(Array.from({ length: 13 }, (_, i) => { const k = 0.14 + (0.72 * i) / 12, p = aro(k, s)[0]; return v3(p.x, p.y, p.z + 0.001); }), Array.from({ length: 13 }, () => 0.0026), 6, { pasos: 1 }); // filete de latón
  t.cuerpo([[0.282, 0.018, 0.0165, 0, z], [0.286, 0.0225, 0.021, 0, z], [0.298, 0.021, 0.0195, 0, z], [0.302, 0.017, 0.0155, 0, z]], 2.3, 14, { cantos: [1, 2] }).cuerpo([[0.026, 0.02, 0.018, 0, z], [0.03, 0.0245, 0.0215, 0, z], [0.04, 0.0245, 0.0215, 0, z], [0.044, 0.02, 0.018, 0, z]], 2.3, 14, { cantos: [1, 2] });
  t.tinte(METAL, 2.1).tubo([v3(0, 0.298, z), v3(0, 0.322, z), v3(0, 0.37, z)], [0.0175, 0.011, 0.0006], 12, { pasos: 3 }); // puntera de acero
  t.tinte(LATON, 0.85).rosca(v3(0.041, 0.205, z + 0.012), v3(1), v3(0, 1), 0.0065, 0.0025, 12, 5); // ojal por donde sale
  hebra(t, [v3(0.01, 0.19, z + 0.016), v3(0.028, 0.203, z + 0.026), v3(0.042, 0.205, z + 0.016), v3(0.058, 0.165, z + 0.024), v3(0.05, 0.1, z + 0.034), v3(0.06, 0.045, z + 0.045)]);
}
/** La canilla cargada de luz; eje Y, centrada. */
function canilla(t: Talla): void {
  t.extra = [0, 0, 0]; t.tinte(LATON, 0.85).torno([[0.0045, -0.086], [0.0045, 0.086]], 8).torno([[0.012, -0.076], [0.014, -0.073], [0.012, -0.068]], 12).torno([[0.009, 0.07], [0.011, 0.073], [0.009, 0.077]], 12); t.tinte(CUERO, 1.2).torno([[0.008, -0.064], [0.014, -0.05], [0.014, 0.01], [0.005, 0.064]], 12); for (let k = 0; k < 14; k++) devana(t, -0.06 + k * 0.0092, 0.0165 - Math.max(0, k - 7) * 0.0014 - (k < 1 ? 0.003 : 0), k);
}
/** Acerico de costurera, atado a la muñeca. */
function acerico(t: Talla): void {
  t.extra = [0, 0, 0]; en(t, mt(0, 0.036, 0.078), () => { t.tinte(LATON, 0.8).torno([[0.028, 0], [0.031, 0.003], [0.028, 0.007]], 16, { cantos: [1] }); t.tinte(0x8a3a4a, 1.3).torno([[0.027, 0.005], [0.031, 0.014], [0.026, 0.026], [0.013, 0.033], [0.001, 0.034]], 14); for (const [x, z, h] of [[-0.012, 0.004, 0.03], [0.008, -0.01, 0.036], [0.013, 0.01, 0.026], [-0.003, 0.014, 0.032], [-0.008, -0.013, 0.027]]) { t.tinte(0xc8d0de).tubo([v3(x, 0.026, z), v3(x * 1.7, 0.03 + h, z * 1.7)], [0.0014, 0.0014], 5, { pasos: 1 }); t.tinte(LATON).remache(v3(x * 1.7, 0.03 + h, z * 1.7), v3(0, 1), 0.0045); } });
}
export class Arma {
  escena = new Scene(); camara = new PerspectiveCamera(58, 1, 0.01, 10); private mat = matArma(); private brazo = new Group(); private izq = new Group(); private id: ClaseId; private balanceo = 0; private vaiven = v3(); private empuje = v3(); private golpe = 0; private retro = 0; private retro2 = 0; private atrapa = 0; private pose: Pose = [0.27, -0.6, -0.5, -0.62, -0.32, 0.32]; private arco: Mesh; private arcoT = 9; private mov = 0; private sacudon = 0; private pierna = new Group(); private pierna2 = new Group(); private tPie = 9; private tVol = 9; private encoge = 0; private brazos: { m: Mesh; en: Vector3; de: Group; hombro: Vector3 }[] = [];
  /** La mano izquierda en el puño de la espada: se suelta para agarrarse. */ private segunda: Mesh | null = null; private garra: Garra; /** Lo que se mueve del arma zurda: el barrilito, o el cuero y la tapa del fuelle. */ private zurda: Mesh[] = []; private giro = 0; private abre = 1; /** Los caños al rojo, mientras queda el tiro del parry. */ private ascua: Mesh | null = null;
  /** `cual`: 0 la primera arma del oficio, 1 la segunda; `alt`: qué lleva en el secundario. */ constructor(id: ClaseId, cual = 0, alt = 0) {
    this.id = id; this.escena.add(this.brazo, this.izq); const d = new Talla(), i = new Talla(); d.extra = i.extra = [0, 0, 0];
    if (id === 'cazador') { const k = new Talla(); k.extra = [0, 0, 0]; (cual ? mediaTijera : sable)(k); const z = new Talla(); mano(k, 0.012, 0.045, 0.012, 1); mano(z, -0.01, -0.1, 0.02, -1); this.segunda = new Mesh(z.geometria(), this.mat); this.brazo.add(new Mesh(k.geometria(), this.mat), this.segunda); mano(i, 0, 0, 0, -1); }
    else if (id === 'artillera') {
      (cual ? crisol : tobera)(d);
      const g = new Mesh(d.geometria().rotateX(-Math.PI / 2), this.mat), h = new Talla(); mano(h, 0, -0.125, 0.02, 1); mango(h, 0, 0.02 + HUECO, -0.2, -0.055); this.brazo.add(g, new Mesh(h.geometria(), this.mat));
      (alt === 1 ? engrudo : alt === 2 ? fuelleBase : dosCanos)(i); mano(i, 0, -0.068, 0.045, -1); for (const f of alt === 1 ? [barrilito] : alt === 2 ? [fuelleCuero, fuelleTapa] : []) { const z = new Talla(); z.extra = [0, 0, 0]; f(z); const m = new Mesh(z.geometria(), this.mat); m.position.set(0, alt === 1 ? 0.05 : BISAGRA.y, alt === 1 ? -0.052 : BISAGRA.z); this.zurda.push(m); this.izq.add(m); } if (alt === 0) { const z = new Talla(); alRojo(z); this.ascua = new Mesh(z.geometria(), this.mat); this.ascua.visible = false; this.izq.add(this.ascua); }
    } else if (id === 'veladora') { // en una mano la luz que suelta, en la otra la que planta
      const f = new Talla(), v = new Talla(); mano(d, 0, 0, 0, 1); (cual ? incensario : farol)(f); this.brazo.add(new Mesh(d.geometria(), this.mat), new Mesh(f.geometria(), this.mat)); mano(i, 0, 0, 0, -1); vela(v, 0, 0.02, HUECO, 0.022, 0.13, 1); this.izq.add(new Mesh(v.geometria(), this.mat));
    } else if (id === 'hilandera') { // hiló la luz del día: cose con la puntadora y tiende caminos con la lanzadera
      const v = new Talla(), n = new Talla(), k = new Talla(), pieza = (t: Talla, x: number, y: number, z: number): Mesh => { const m = new Mesh(t.geometria(), this.mat); m.position.set(x, y, z); return m; };
      mano(d, 0, 0, 0, 1); (cual ? bastidor : puntadora)(d); volante(v); (cual ? agujon : barra)(n); this.brazo.add(pieza(d, 0, 0, 0), pieza(v, -0.058, 0.122, 0.026), pieza(n, 0, 0.122, 0));
      canilla(k); mano(i, 0, 0, 0, -1); lanzadera(i); acerico(i); this.izq.add(pieza(k, 0, 0.153, HUECO));
    } else { const h = new Talla(); mano(h, 0, 0, 0, 1); mango(h, 0, HUECO, -0.082, 0.082); (cual ? ruedaMayor : rueda)(d); this.brazo.add(new Mesh(h.geometria(), this.mat), new Mesh(d.geometria(), this.mat)); this.brazo.children[1].position.set(0, 0.106, HUECO); mano(i, 0, 0, 0, -1); }
    this.izq.add(new Mesh(i.geometria(), this.mat)); const ga = antebrazo().geometria().rotateX(Math.PI / 2), pon = (de: Group, x: number, y: number, z: number, lado: number): void => { const m = new Mesh(ga, this.mat); this.escena.add(m); this.brazos.push({ m, en: new Vector3(x, y, z), de, hombro: new Vector3(lado * 0.42, -0.62, 0.12) }); };
    if (id === 'cazador') { pon(this.brazo, 0.012, 0.045, 0.05, 1); pon(this.brazo, -0.01, -0.1, 0.05, -1); } else pon(this.brazo, 0, id === 'artillera' ? -0.125 : 0, id === 'artillera' ? 0.07 : 0.05, 1); pon(this.izq, 0, id === 'artillera' ? -0.068 : 0, id === 'artillera' ? 0.095 : 0.05, -1);
    this.garra = new Garra(this.escena, this.mat); this.arco = new Mesh(new RingGeometry(0.62, 1.2, 48, 1, -0.95, 1.9), new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: new Color(P.hilo) } }, vertexShader: 'varying vec2 q; void main(){ q = vec2(atan(position.y,position.x), length(position.xy)); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float k; uniform vec3 c; varying vec2 q; void main(){ float a = (q.x+.95)/1.9, e = smoothstep(0.,.08,k*1.5-a)*smoothstep(-.15,.75,a-k*1.5+.62), w = sin(a*3.1416); float b = smoothstep(1.2-.5*w, 1.2, q.y)*step(q.y,1.19); float f = smoothstep(.93,1.17,q.y); gl_FragColor = vec4(c*(.5+2.4*f)*b*e*(1.-k), b*e); }' }));
    this.arco.visible = false; this.escena.add(this.arco); this.pierna.add(new Mesh(bota().geometria(), this.mat)); this.pierna.visible = false; this.escena.add(this.pierna); this.pierna2.add(new Mesh((this.pierna.children[0] as Mesh).geometry, this.mat)); this.pierna2.visible = false; this.escena.add(this.pierna2);
  }
  /** En el menú: el arma sostenida en el aire, girando apenas para que se vea entera. */
  exhibir(dt: number, sol: Vector3, quieta: boolean): void {
    this.zurdear(dt); this.muestra += dt; const t = quieta ? 0 : this.muestra, e = quieta ? 1 : sale(this.muestra / 0.55), a = Math.sin(t * 0.7) * 0.22, b = Math.sin(t * 1.1) * 0.008 - (1 - e) * 0.5, u = this.mat.uniforms; u.uSol.value.copy(sol); u.uFrac.value = 0.3 + 0.12 * Math.sin(t * 0.5); u.uBrillo.value = quieta ? 0 : Math.max(0, 0.8 - this.muestra * 1.2);
    const P1: Record<ClaseId, Pose> = { cazador: [0.33, -0.3, -1.06, -0.1, 0.4, 0.9], artillera: [0.2, -0.27, -1, 0.3, 0.5, 0], pendulo: [0.05, -0.12, -0.72, 1, 0.1, 0], hilandera: [0.2, -0.27, -0.72, 0.12, 0.95, 0], veladora: [0.2, -0.27, -0.72, 0.12, 0.7, 0] }, P2: Pose = this.id === 'artillera' ? [-0.21, -0.27, -0.94, 0.3, -0.4, 0] : [-0.17, -0.3, -0.84, 0.1, 0.3, 0.12];
    for (const [o, p, s] of [[this.brazo, P1[this.id], 1], [this.izq, P2, -1]] as const) { o.position.set(p[0], p[1] + b, p[2]); o.rotation.set(p[3], p[4] + a * s, p[5] + a * 0.2); } this.izq.visible = this.id === 'artillera' || this.id === 'hilandera' || this.id === 'veladora'; if (this.id === 'pendulo') this.brazo.children[1].rotation.y = t * 1.4; if (this.id === 'hilandera') { this.izq.children[0].rotation.y = t * 0.8; this.brazo.children[1].rotation.x = -t * 1.2; } this.asir(false);
  }
  private muestra = 0;
  /** Orienta cada antebrazo desde su muñeca hacia el hombro. */
  private asir(cuerda: boolean): void { this.brazos.forEach((b, n) => { b.m.visible = n < this.brazos.length - 1 ? !(cuerda && n === 1) : this.izq.visible; b.de.updateMatrix(); b.m.position.copy(b.en).applyMatrix4(b.de.matrix); b.m.lookAt(b.hombro); }); }
  /** El barrilito avanza un abrojo por tiro; el fuelle se cierra de golpe y vuelve a llenarse. */
  private zurdear(dt: number): void {
    if (this.zurda.length === 1) { const z = this.zurda[0].rotation; z.z += (this.giro - z.z) * Math.min(1, dt * 14); } if (this.zurda.length < 2) return;
    this.abre = Math.min(1, this.abre + dt * 2.2); const k = this.abre, a = BISAGRA.abre * (0.12 + 0.88 * k * k * (3 - 2 * k)); this.zurda[0].scale.y = Math.tan(a); this.zurda[1].rotation.x = -a;
  }
  liberar(): void { this.escena.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); }); this.mat.dispose(); (this.arco.material as ShaderMaterial).dispose(); }
  suceso(s: Sucedido): void {
    if (s.t === 'corte') { this.arcoT = 0; const n = s.d.n as number; const a = n === 1 ? -0.7 : n === 2 ? -1.4 : 0.06; this.arco.rotation.z = a; this.arco.scale.y = n === 2 ? 1 : -1; this.arco.position.set(-Math.cos(a) * 0.95, -Math.sin(a) * 0.95 - 0.06, -0.95); }
    else if (s.t === 'patea') this.tPie = 0; else if (s.t === 'suelta-pie') { this.tVol = 0; this.tPie = 9; this.empuje.y -= 6; } else if (s.t === 'voladora') { if (s.d.que !== 'nada') { this.tVol = Math.min(this.tVol, 0.1); this.sacudon = 1; } } else if (s.t === 'trepa') { this.garra.apoyar(s.d.borde, s.d.n); this.empuje.y -= 5; } else if (s.t === 'barra') this.empuje.y += 7; else if (s.t === 'barra-fin') this.empuje.y -= 7; else if (s.t === 'pisoton') { this.sacudon = 1; this.empuje.y -= 14; }
    else if (s.t === 'cohete') this.retro = 1; else if (s.t === 'escopeta' || s.t === 'pegote') { this.retro2 = 1; if (s.t === 'pegote') this.giro += Math.PI / 3; } else if (s.t === 'fuelle') { this.retro2 = 1; this.abre = 0; } else if (s.t === 'contra') { this.sacudon = 0.6; this.mat.uniforms.uBrillo.value = 0.7; } else if (s.t === 'atrapa') this.atrapa = 1; else if (s.t === 'disco' || s.t === 'aguja' || s.t === 'polilla') this.golpe = 1; else if (s.t === 'hilo' || s.t === 'jala' || s.t === 'cierre' || s.t === 'honda' || s.t === 'vela' || s.t === 'trueque') this.retro2 = 1; else if (s.t === 'aterriza') { this.sacudon = Math.min(1, s.d.v / 24); this.empuje.y -= Math.min(14, s.d.v * 0.45); } else if (s.t === 'parry' && s.d.perfecto) this.mat.uniforms.uBrillo.value = 1;
  }
  /** Punto del mundo que en pantalla cae justo sobre la mano izquierda: de ahí sale la cuerda. */
  mano(cam: PerspectiveCamera): { x: number; y: number; z: number } { const p = this.izq.position.clone().project(this.camara); p.z = 0.5; p.unproject(cam).sub(cam.position).normalize().add(cam.position); return v3(p.x, p.y, p.z); }
  actualizar(g: Partida, dt: number, frac: number, sol: Vector3, dyaw: number, dpitch: number, roll: number, cam: PerspectiveCamera): void {
    const j = g.jugador, u = this.mat.uniforms, v = j.rapidez; u.uSol.value.copy(sol); u.uFrac.value = frac; u.uBrillo.value = Math.max(0, u.uBrillo.value - dt * 3); for (const k of ['golpe', 'retro', 'retro2', 'atrapa', 'sacudon'] as const) this[k] = Math.max(0, this[k] - dt * (k === 'retro' ? 3.2 : k === 'sacudon' ? 4 : 5));
    this.balanceo += dt * (j.enSuelo && !j.slide && !j.riel ? v * 0.95 : 1.2); this.mov += ((j.enSuelo && !j.slide ? Math.min(1, v / 9) : 0.12) - this.mov) * Math.min(1, dt * 9); const pesa = this.id === 'artillera' ? 0.75 : 1, h = Math.min(dt, 0.033), V = this.vaiven, E = this.empuje; for (const [k, m] of [['x', Math.max(-1, Math.min(1, dyaw * 9))], ['y', Math.max(-1, Math.min(1, dpitch * 9 + j.vel.y * 0.022))]] as const) { E[k] += ((m - V[k]) * 170 * pesa - E[k] * 15) * h; V[k] += E[k] * h; } // el arma cuelga de un resorte: llega tarde y se pasa apenas
    this.zurdear(dt); const bx = Math.sin(this.balanceo) * 0.014 * this.mov, by = -Math.abs(Math.cos(this.balanceo)) * 0.018 * this.mov - this.sacudon * 0.07; let p: Pose, q: Pose | null = [-0.34, -0.5, -0.5, 0.3, 0, 0]; let rap = 16; const cl = g.clase;
    if (cl instanceof Cazador) {
      p = [0.28, -0.27, -0.52, -0.5, -0.86, 0.46]; if (j.slide) p = [0.24, -0.2, -0.46, -0.25, -0.5, 0.95]; if (j.pared) p = [0.24, -0.24, -0.48, -0.9, -0.4, 0.2 + j.pared.lado * 0.5]; if (cl.gancho) q = [-0.24, -0.16, -0.62, 1.0, 0.15, 0.1]; if (cl.embiste || cl.cruce) { p = [0.06, -0.2, -0.62, -1.45, 0.05, 0.1]; rap = 40; } if (cl.tajo) p = [0.33, -0.12, -0.36, 0.35, -0.9, 1.1];
      if (cl.corte) { const k = cl.corte.t / N.katana.corte, a = sale(k / 0.42); rap = 90; const D: [Pose, Pose][] = [[[0.34, 0.02, -0.5, -0.2, -0.2, -0.5], [-0.26, -0.3, -0.5, -1.35, 0.7, 1.35]], [[-0.24, -0.2, -0.5, -0.8, 0.6, 1.5], [0.38, -0.02, -0.48, -1.0, -0.5, -0.9]], [[0.12, 0.12, -0.42, 0.55, -0.1, 0.05], [0.08, -0.42, -0.55, -2.1, 0, 0.05]]]; const [x, y] = D[cl.corte.n - 1]; p = entre(x, y, a); }
      else if (cl.tDesvio < N.desvio.ventana) { p = [0.2, -0.14, -0.5, -0.12, 0.25, 1.35]; rap = 50; }
    } else if (cl instanceof Artillera) { if (this.ascua) this.ascua.visible = cl.rojo > 0 && (cl.tRojo > 1.2 || Math.sin(performance.now() / 45) > -0.3); p = [0.4, -0.37 - this.retro * 0.03, -0.62 + this.retro * 0.16, this.retro * 0.35, 0.1, 0]; q = [-0.4, -0.38, -0.6 + this.retro2 * 0.17, this.retro2 * 0.55, -0.1, 0]; if (cl.planea) { p = [0.46, -0.32, -0.62, 0.25, -0.2, -0.35]; q = [-0.46, -0.32, -0.62, 0.25, 0.2, 0.35]; } if (j.slide) p[5] = 0.35; }
    else if (cl instanceof Veladora) { const r = this.golpe, t = this.retro2; p = [0.27, -0.3 + 0.012 * r, -0.52 - 0.05 * r, 0.05 - 0.12 * r, 0.2, 0.04]; q = [-0.3, -0.32 + 0.1 * t, -0.56 - 0.2 * t, -0.1 - 0.5 * t, 0.15, -0.1]; rap = r > 0 ? 40 : 14; if (cl.misa) { p = [0.12, -0.16, -0.5, 0.25, 0.3, 0.1]; q = [-0.12, -0.16, -0.5, 0.25, -0.3, -0.1]; rap = 30; } this.brazo.children[1].rotation.z = 0.09 * Math.sin(performance.now() / 420) + 0.12 * r; this.izq.children[this.izq.children.length - 1].visible = cl.tVela > 0.25; }
    else if (cl instanceof Hilandera) { const r = this.golpe, t = this.retro2; p = [0.24, -0.29 + 0.008 * r, -0.5 + 0.035 * r, 0.07 + 0.09 * r, 0.27, 0.05]; q = [-0.31, -0.33, -0.55, -0.16, 0.22, -0.16]; rap = r > 0 ? 45 : 16; if (cl.marca) q = [-0.2, -0.17, -0.66, 0.9, 0.1, 0.1]; if (t > 0) { q = [-0.38 + 0.12 * t, -0.3 + 0.12 * t, -0.42 - 0.2 * t, 0.2 + 0.9 * t, 0.3, 0.5 * t]; rap = 40; } if (cl.cierre) { p = [0.13, -0.24, -0.5, 0.45, 0.45, 0.3]; q = [-0.12, -0.22, -0.55, -0.35, -0.2, -0.5]; rap = 40; } if (cl.tension > 0) p = [0.3, -0.2 - 0.05 * cl.tension, -0.42, 0.2, 0.15, 0.4]; this.izq.children[0].rotation.y += dt * (t * 30 + 0.4); this.brazo.children[1].rotation.x -= dt * (r * 34 + 0.3); this.brazo.children[2].position.z = 0.055 * Math.sin(Math.min(1, r) * Math.PI); }
    else { const pd = cl as Pendulo, m = pd.disco.modo === 'mano'; p = m ? [0.29, -0.27, -0.52, -0.72, -0.25, 0.3] : [0.27, -0.24, -0.52, -0.5, -0.1, 0.15]; if (this.golpe > 0) { const k = 1 - this.golpe; p = entre([0.42, -0.12, -0.38, -0.3, -0.7, 0.2], [0.08, -0.2, -0.66, -1.3, 0.4, 0.2], sale(k * 1.6)); rap = 60; } if (this.atrapa > 0) p = [0.29, -0.24, -0.52 + this.atrapa * 0.1, -0.5, -0.25, 0.3]; if (pd.lance) p = [0.15, -0.16, -0.6, -0.9, 0, 0.1]; this.brazo.children[1].visible = m; this.brazo.children[1].rotation.y += dt * (m ? 2 : 0); }
    this.garra.actualizar(j, dt, cam, this.camara); const gk = this.garra.k; if (gk > 0 && !(cl instanceof Cazador && (cl.corte || cl.tajo))) { const c = j.barra ? j.barra.w / N.barra.gira : 0; p = [p[0] + 0.05 * gk, p[1] - 0.05 * gk + 0.03 * c, p[2] + 0.03 * gk, p[3] + (0.16 + 0.14 * c) * gk, p[4], p[5] - 0.2 * gk] as Pose; }
    this.pose = entre(this.pose, p, Math.min(1, dt * rap)); const s = this.vaiven, pon = (o: Group, a: Pose, k: number): void => { o.position.set(a[0] + bx * k + s.x * 0.03, a[1] + by + s.y * 0.025, a[2] - 0.1); o.rotation.set(a[3] + s.y * 0.1, a[4] + s.x * 0.14, a[5] + roll * 0.7 + s.x * 0.08); };
    pon(this.brazo, this.pose, 1); this.izq.visible = this.id !== 'cazador' || (cl instanceof Cazador && !!cl.gancho); if (q) { if (gk > 0) q = entre(q, [q[0] - 0.06, q[1] - 0.62, q[2] + 0.1, q[3] - 0.5, q[4], q[5]], Math.min(1, gk * 1.6)); pon(this.izq, q, -1); } if (this.id === 'cazador' && gk > 0.03) this.izq.visible = false; if (this.segunda) this.segunda.visible = gk <= 0.03 && !this.izq.visible; const cuerda = this.id === 'cazador' && (this.izq.visible || gk > 0.03); this.asir(cuerda);
    // la patada: la rodilla sube, el pie sale hasta el centro de la mira y vuelve; las manos se abren para dejarlo pasar
    this.tPie += dt; const tp = this.tPie, ida = sale(tp / 0.085), vuelve = Math.max(0, Math.min(1, (tp - 0.17) / 0.24)), pie = ida * (1 - vuelve * vuelve); this.pierna.visible = tp < 0.41; if (this.pierna.visible) { this.pierna.position.set(0.24 - 0.17 * pie, -0.85 + 0.6 * pie, -0.5 - 0.62 * pie); this.pierna.rotation.set(1.05 - 0.45 * pie, 0.2, -0.1 * pie); this.brazo.position.x += 0.1 * pie; this.brazo.position.y -= 0.1 * pie; this.izq.position.x -= 0.1 * pie; this.izq.position.y -= 0.08 * pie; this.asir(cuerda); }
    // la voladora: cargando, las rodillas se juntan contra el pecho y tiemblan al llegar al tope; al soltar salen los dos pies juntos y las manos se abren para equilibrar
    this.tVol += dt; const carga = g.patada.carga, tv = this.tVol; this.encoge += ((carga > 0 ? 0.55 + 0.45 * carga : 0) - this.encoge) * Math.min(1, dt * 16);
    if (g.patada.vuela && tv > 0.12) this.tVol = 0.12; const sal = sale(tv / 0.09), v2 = Math.max(0, Math.min(1, (tv - 0.24) / 0.26)), dos = tv < 0.5 ? sal * (1 - v2 * v2) : 0, enc = tv < 0.5 ? 0 : this.encoge;
    if (dos > 0 || enc > 0.05) { const tiembla = carga >= 1 ? Math.sin(performance.now() / 17) * 0.006 : 0, x = 0.2 * enc + 0.125 * dos, y = -0.86 + 0.32 * enc + 0.63 * dos + tiembla, zz = -0.56 - 0.62 * dos; this.pierna.visible = this.pierna2.visible = true;
      for (const [o, l] of [[this.pierna, 1], [this.pierna2, -1]] as const) { o.position.set(l * x + 0.02, y - (l < 0 ? 0.025 : 0), zz - (l < 0 ? 0.03 : 0)); o.rotation.set(1.05 + 0.3 * enc - 0.45 * dos, l * 0.12, -0.08 * l * dos); }
      const ab = 0.12 * enc + 0.17 * dos; this.brazo.position.x += ab; this.brazo.position.y -= 0.05 * enc + 0.06 * dos; this.brazo.rotation.z -= 0.35 * dos; this.izq.position.x -= ab; this.izq.position.y -= 0.05 * enc + 0.04 * dos; this.asir(cuerda); } else this.pierna2.visible = false;
    this.arcoT += dt; const k = this.arcoT / 0.2; this.arco.visible = k < 1; (this.arco.material as ShaderMaterial).uniforms.k.value = k;
  }
}
