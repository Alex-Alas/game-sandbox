// Paleta común, los doce gestos y cómo se pintan ojos, bocas y manos.
import * as THREE from 'three';
import { bloque, miembro } from './kit.js';
// ── paleta corta
export const C = { piel: ['#8a3f35', '#b5573f', '#d97c50', '#eb9a62', '#f8ba7c'], pelo: ['#1f1230', '#2f1b42', '#472a58', '#63396c'], som: ['#5c1440', '#8a1d4e', '#b92c58', '#dc4560', '#f26d6c'], saco: ['#8f4a1c', '#bd6a1f', '#e2922a', '#f5b53c', '#ffd763'], cam: ['#8a7f96', '#b9adb0', '#e2d6c2', '#f7eed6'], paño: ['#0c5a6b', '#108291', '#1fb0ad', '#58d6c0'], pant: ['#1f1b4a', '#2d2a6b', '#40408c', '#5a5cae'], bota: ['#4a1c2c', '#6f2b32', '#97403a', '#bd5b43'], suela: ['#b77b4a', '#e0ab68', '#f5d08c'], guante: ['#a57a68', '#d3ab86', '#f0d7ab', '#fff2cf'], oro: ['#b06a10', '#f2b21c', '#ffe56b'] };
const T = '#1f1230', BL = '#fffaf0', BOCA = '#5a1233', LEN = '#f0637a';
// ── caras: todo se dibuja en píxeles sobre la textura de la cabeza
export const ARCO = { normal: [0, 0, 0, 0], enojo: [4, 0, 3, -1], triste: [-3, 1, -3, 1], arriba: [-3, -3, -3, -3], una: [2, 0, -4, -2], picaro: [3, 0, -1, -3] };
export const CARAS = {
  confiado: { ceja: 'una', ojo: 'medio', mira: [1, 0], boca: 'lado' }, carcajada: { ceja: 'arriba', ojo: 'feliz', boca: 'grande', lagrima: 1 }, mentira: { ceja: 'triste', ojo: 'abierto', mira: [3, -1], boca: 'dientes', sudor: 1 }, enojado: { ceja: 'enojo', ojo: 'filo', boca: 'gruñe', rojo: 1 },
  asustado: { ceja: 'triste', ojo: 'susto', boca: 'onda', azul: 1, sudor: 1 }, triste: { ceja: 'triste', ojo: 'agua', mira: [0, 1], boca: 'puchero' }, guiño: { ceja: 'una', ojo: ['feliz', 'abierto'], boca: 'lengua' }, sorpresa: { ceja: 'arriba', ojo: 'susto', boca: 'o' },
  asco: { ceja: 'picaro', ojo: 'medio', mira: [-2, 1], boca: 'asco', verde: 1 }, codicia: { ceja: 'arriba', ojo: 'estrella', boca: 'grande' }, dormido: { ceja: 'normal', ojo: 'cerrado', boca: 'baba' }, noqueado: { ceja: 'triste', ojo: 'cruz', boca: 'lengua2' }, parpadeo: { ceja: 'normal', ojo: 'cerrado', boca: 'lado' },
};
export function ojo(h, x, y, s, tipo, [mx, my] = [0, 0], P = C.piel) {
  const blanco = (rx, ry) => { h.ov(x, y, rx + 1, ry + 1, T); h.ov(x, y, rx, ry, BL); h.ov(x, y + ry * .55, rx * .9, ry * .45, '#e9dfe6', (X, Y) => Y > y + ry * .45); }, pup = (w, t) => { const X = Math.round(x - w / 2 + mx * .8 + s * -.6), Y = Math.round(y - t / 2 + my + .2); h.caja(X, Y, w, t, T); h.caja(X, Y, Math.max(1, w - 2), Math.max(1, t >> 1) - 1 || 1, BL); };
  const lin = (Q) => h.raya(Q, 2, T);
  if (tipo === 'abierto') { blanco(4.5, 5); pup(4, 6); }
  if (tipo === 'medio') { blanco(4.5, 5); pup(4, 5); h.caja(x - 6, y - 7, 12, 6, P[2]); h.caja(x - 5, y - 2, 11, 2, T); h.caja(x - 4, y - 4, 9, 1, P[1]); }
  if (tipo === 'filo') { blanco(4.5, 4.5); pup(3, 4); h.poli([[x - s * 7, y - 7], [x + s * 7, y - 7], [x + s * 7, y - 4], [x - s * 7, y + 1]], P[2]); h.raya([[x - s * 5, y], [x + s * 5, y - 4]], 1, T); }
  if (tipo === 'susto') { blanco(5, 6); h.caja(x - 1 + mx, y - 1 + my, 2, 3, T); }
  if (tipo === 'agua') { blanco(5, 5.5); h.ov(x, y + .5, 4, 4.5, T); h.caja(x - 3, y - 3, 3, 3, BL); h.caja(x + 1, y + 2, 2, 2, BL); h.caja(x - 3, y + 4, 6, 1, '#8fd9ff'); h.caja(x + s * 3, y + 6, 2, 3, '#8fd9ff'); }
  if (tipo === 'feliz') lin([[x - 5, y + 2], [x - 2, y - 2], [x + 2, y - 2], [x + 5, y + 2]]);
  if (tipo === 'cerrado') { lin([[x - 5, y], [x - 2, y + 2], [x + 2, y + 2], [x + 5, y]]); h.p(x + s * 5, y + 3, T); }
  if (tipo === 'cruz') { lin([[x - 4, y - 4], [x + 4, y + 4]]); lin([[x + 4, y - 4], [x - 4, y + 4]]); }
  if (tipo === 'estrella') { h.ov(x, y, 6.5, 6.5, T); h.dib(Math.round(x) - 5, Math.round(y) - 5, ['....aa....', '....aa....', '...abba...', 'aaabbbbaaa', '.aabbbbaa.', '..abbbba..', '..aabbaa..', '.aaa..aaa.', '.aa....aa.'], { a: C.oro[1], b: C.oro[2] }); }
}
export function boca(h, x, y, t) {
  const di = (X, Y, w, a = 2) => { h.caja(X, Y, w, a, BL); h.p(x, Y + a - 1, BOCA); };  // dientes con la paleta separada
  if (t === 'lado') { h.raya([[x - 5, y + 1], [x, y + 2], [x + 5, y + 1], [x + 7, y], [x + 7, y - 1], [x + 9, y - 1], [x + 9, y - 3]], 1, T); h.caja(x + 2, y + 2, 4, 2, T); h.caja(x + 2, y + 2, 4, 1, BL); h.raya([[x + 10, y - 5], [x + 10, y - 2]], 1, C.piel[0]); }
  if (t === 'grande') { h.poli([[x - 10, y - 3], [x + 10, y - 3], [x + 8, y + 4], [x + 4, y + 7], [x - 4, y + 7], [x - 8, y + 4]], T); h.poli([[x - 9, y - 2], [x + 9, y - 2], [x + 7, y + 3], [x + 4, y + 6], [x - 4, y + 6], [x - 7, y + 3]], BOCA); h.caja(x - 8, y - 2, 16, 3, BL); h.caja(x - 1, y - 2, 1, 3, T); h.ov(x, y + 5, 5, 2, LEN); }
  if (t === 'dientes') { h.caja(x - 9, y - 1, 18, 6, T); h.caja(x - 8, y, 16, 4, BL); for (let i = -5; i < 8; i += 3) h.caja(x + i, y, 1, 4, '#cdbfca'); h.caja(x - 8, y + 2, 16, 1, '#a58fa3'); }
  if (t === 'gruñe') { h.poli([[x - 6, y - 1], [x + 6, y - 1], [x + 9, y + 5], [x - 9, y + 5]], T); h.poli([[x - 5, y], [x + 5, y], [x + 7, y + 4], [x - 7, y + 4]], BL); for (let i = -4; i < 6; i += 3) h.caja(x + i, y, 1, 4, '#a58fa3'); h.caja(x - 7, y + 2, 14, 1, T); }
  if (t === 'onda') { { const Q = [[x - 9, y + 2], [x - 6, y], [x - 3, y + 2], [x, y], [x + 3, y + 2], [x + 6, y], [x + 9, y + 2]]; h.raya(Q, 5, T); h.raya(Q, 3, BL); for (let k = -6; k < 8; k += 4) h.caja(x + k, y - 1, 1, 4, '#a58fa3'); } }
  if (t === 'puchero') { h.raya([[x - 6, y + 4], [x - 3, y + 1], [x + 3, y + 1], [x + 6, y + 4]], 2, T); h.caja(x - 2, y + 4, 4, 1, C.piel[1]); }
  if (t === 'o') { h.ov(x, y + 2, 4.5, 5.5, T); h.ov(x, y + 2, 3.5, 4.5, BOCA); h.ov(x, y + 5, 2.5, 1.8, LEN); }
  if (t === 'asco') { h.raya([[x - 7, y + 3], [x - 2, y], [x + 3, y + 1], [x + 7, y + 4]], 2, T); h.caja(x + 1, y + 3, 5, 4, LEN); h.caja(x + 3, y + 3, 1, 3, '#b93a5c'); }
  if (t === 'lengua') { h.poli([[x - 8, y - 2], [x + 9, y - 3], [x + 5, y + 4], [x - 4, y + 4]], T); di(x - 5, y - 1, 11); h.caja(x - 1, y + 2, 6, 5, LEN); h.caja(x + 2, y + 2, 1, 4, '#b93a5c'); }
  if (t === 'lengua2') { h.raya([[x - 7, y], [x - 2, y + 2], [x + 3, y], [x + 7, y + 2]], 2, T); h.caja(x + 2, y + 3, 5, 5, LEN); h.caja(x + 4, y + 3, 1, 4, '#b93a5c'); }
  if (t === 'baba') { h.ov(x - 2, y + 2, 3, 3, T); h.ov(x - 2, y + 2, 2, 2, BOCA); h.caja(x + 1, y + 4, 2, 4, '#8fd9ff'); }
}
export function cara(h, { frente: x, alto }, e) {
  const P = C.piel, n = Math.round(x), yo = 14, yb = 21;
  h.caja(0, 0, h.w, 4, C.pelo[1]); h.caja(0, alto + 1, h.w, h.h - alto - 1, C.pelo[1]); for (let i = 0; i < 32; i++) h.caja(n - 16 + i, 4, 1, [1, 2, 1, 0][(i >> 1) % 4], C.pelo[1]); h.caja(n - 13, 5, 26, 1, P[1]);        // sombra del sombrero
  if (e.rojo) { h.ov(n, yo + 1, 14, 9, '#e0603f'); h.caja(n - 13, 6, 26, 4, '#c94a38'); } if (e.azul) { h.caja(n - 14, 4, 28, 6, '#a58fb5'); for (let i = -13; i < 14; i += 3) h.caja(n + i, 10, 1, 3, '#a58fb5'); } if (e.verde) { h.ov(n, yb, 13, 5, '#b9a84e'); }
  for (const s of [-1, 1]) { h.ov(n + s * 11.5, yb - 2, 3.5, 2, '#e8694f'); h.p(n + s * 10, yb - 4, P[1]); h.p(n + s * 13, yb - 4, P[1]); h.p(n + s * 12, yb - 2, P[1]); }
  const o = Array.isArray(e.ojo) ? e.ojo : [e.ojo, e.ojo]; ojo(h, n - 8, yo, -1, o[0], e.mira); ojo(h, n + 8, yo, 1, o[1], e.mira);
  const [a, b, c, d] = ARCO[e.ceja].map((v) => Math.max(-2, v)); h.raya([[n - 4, 7 + a], [n - 9, 6 + (a + b) / 2], [n - 12, 7 + b]], 2, T); h.raya([[n + 4, 7 + c], [n + 9, 6 + (c + d) / 2], [n + 12, 7 + d]], 2, T);
  boca(h, n, yb + 1, e.boca); h.caja(n - 2, yo + 5, 5, 1, P[1]);
  if (e.sudor) h.dib(n + 13, 7, ['.a.', '.a.', 'aba', 'aaa'], { a: '#8fd9ff', b: BL }); if (e.lagrima) for (const s of [-1, 1]) h.dib(n + s * 13 - 1, yo + 2, ['.a', 'ab', 'aa'], { a: '#8fd9ff', b: BL });
}
// ── manos: palma, tres dedos gordos y pulgar
const MANO = { abierta: [[0, 0], [0, 0], [0, 0], .9], puno: [[1.5, 1.6], [1.5, 1.6], [1.5, 1.6], -.2], apunta: [[0, 0], [1.5, 1.6], [1.5, 1.6], -.1], pulgar: [[1.5, 1.6], [1.5, 1.6], [1.5, 1.6], 1.5], pistola: [[0, 0], [1.5, 1.6], [1.5, 1.6], 1.45], floja: [[.35, .4], [.45, .5], [.55, .6], .5] };
export function mano(s, tipo, r = C.guante, puño = C.som[2]) {
  const g = new THREE.Group(), M = MANO[tipo], P = (...a) => new THREE.Vector3(...a);
  g.add(bloque({ anillos: [[3.4, 4.6, 4.2, 1.4], [0, 4.5, 3.6, 1.2], [-2.5, 5.5, 3, .9], [-7.6, 5.7, 2.7, .5], [-8.4, 5.4, 2.2, .4]], rampa: r, detalle: (h, i) => { if (puño) h.caja(0, 3, i.ancho, 1, puño); const x = Math.round(i.fi[5]); for (const k of [2, 5, 8]) h.caja(x + k, 7, 1, 3, r[1]); } }));
  // cada dedo es un tubo que nace dentro de la palma; juntos miden lo mismo que ella
  M.slice(0, 3).forEach(([a, b], k) => { const ab = a > 1 ? 0 : s * (k - 1) * (a ? .05 : .14), x = s * (k - 1) * 3.7, D = (q) => P(Math.sin(ab) * Math.cos(q), -Math.cos(q), -Math.sin(q)).normalize(), n = P(x, -5.5, 0), c0 = P(x, -7.6, 0), c1 = c0.clone().addScaledVector(D(a), 3.5), c2 = c1.clone().addScaledVector(D(a + b), 2.6), c3 = c2.clone().addScaledVector(D(a + b * 1.3), 1.3); g.add(miembro({ camino: [n, c0, c1, c2, c3], anillos: [[1.85, 2, .2], [1.9, 2.2, .25], [1.9, 2.1, .35], [1.8, 1.9, .5], [1.1, 1.2, .4]], rampa: r, luz: -.03 * k, detalle: (h, i) => { h.caja(i.fi[3], 2, i.fi[4] - i.fi[3], i.alto, r[1]); } })); });
  const q = M[3], p = q < 0 ? [[-3, -2.6, 0], [-5.6, -4, -2], [-4.4, -7, -4.4], [-1.5, -7.8, -4.8], [0, -8, -4.7]] : [[-2.6, -2.2, 0], [-5, -3.6, -.4], [-5 - Math.sin(q) * 3.6, -3.6 - Math.cos(q) * 3.6, -.8], [-5 - Math.sin(q) * 5.8, -3.6 - Math.cos(q) * 5.8, -.8], [-5 - Math.sin(q) * 6.8, -3.6 - Math.cos(q) * 6.8, -.8]];
  g.add(miembro({ camino: p.map(([x, y, z]) => P(s * x, y, z)), anillos: [[2, 2.2, .5], [2.2, 2.2, .5], [2, 2.1, .5], [1.8, 1.9, .5], [1.1, 1.2, .4]], rampa: r })); return g;
}
