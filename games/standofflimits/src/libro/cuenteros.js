// Los siete cuenteros y Don Nadie. El cuerpo se modela en Blender y la cara es una ilustración; acá se visten: un esqueleto común dice dónde van sombrero, rostro, pies, hombros y espalda.
// Medidas: alto ~2, miran a +z, la derecha del cuerpo es −x. Debajo de y = 0.55 las piernas caminan por shader.
import * as THREE from 'three';
import { Obra, T, gris } from './piezas.js';
import { vierte, uvDe, CARAS } from './modelos.js';
import { SOMBREROS, BOTAS, ARMAS, ROSTROS, ESPALDAS, rollo, tinte, estrella, ala, cinta, PANO, CUERO, METAL, PELO, ESCAMA, PALO, VIDRIO } from './ropero.js';
const p = { tela: PANO }, cu = { tela: CUERO }, me = { tela: METAL }, pe = { tela: PELO }, es = { tela: ESCAMA }, piel = { tela: 10 }, pa = { tela: PALO }, vi = { tela: VIDRIO }, luz = { luz: 1 }, plano = { sinTinta: true };

/** Mano: palma y cuatro dedos con pulgar. `puno` agarra algo a lo largo de z; `abierta` se abre hacia arriba. */
function mano(o, c, { x = 0, y = 0, z = 0, s = 1, k = 1, modo = 'puno', rz = 0, rx = 0, g = cu, garra = null } = {}) {
  return o.en({ x, y, z, k, rz, rx }, (o) => {
    if (modo === 'puno') { o.bola(0, 0, 0, 0.1, c, { sx: 0.82, sy: 1.05, ...g }); for (let i = 0; i < 4; i++) { const v = 0.07 - i * 0.047; o.tubo([[s * 0.06, v, 0.05, 0.03], [s * 0.01, v, 0.115, 0.032], [-s * 0.075, v, 0.07, 0.027]], c, { n: 6, m: 4, ...g }); } o.tubo([[-s * 0.05, 0.06, 0.02, 0.036], [-s * 0.05, 0.12, 0.08, 0.032], [0, 0.125, 0.13, 0.025]], c, { n: 6, m: 4, ...g }); return; }
    o.bola(0, 0, 0, 0.11, c, { sz: 0.62, ...g }); for (let i = 0; i < 4; i++) { const a = 1.57 + (i - 1.5) * 0.36, l = 0.2 - Math.abs(i - 1.4) * 0.025; o.tubo([[Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0, 0.037], [Math.cos(a) * (0.08 + l * 0.6), Math.sin(a) * (0.08 + l * 0.6), 0.02, 0.034], [Math.cos(a) * (0.08 + l), Math.sin(a) * (0.08 + l), 0.055, garra ? 0.008 : 0.028]], c, { n: 6, m: 4, ...g }); } o.tubo([[s * 0.07, -0.02, 0.01, 0.04], [s * 0.17, 0.02, 0.05, 0.036], [s * 0.21, 0.09, 0.08, 0.026]], c, { n: 6, m: 4, ...g });
  });
}
const manga = (o, pts, c, puno, g = p) => { o.tubo(pts, c, { n: 11, ...g }); const a = pts.at(-1), b = pts.at(-2), d = new THREE.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize(); o.tubo([[a[0] - d.x * 0.05, a[1] - d.y * 0.05, a[2] - d.z * 0.05, a[3] * 1.22], [a[0] + d.x * 0.035, a[1] + d.y * 0.035, a[2] + d.z * 0.035, a[3] * 1.26]], puno, { n: 11, m: 2, ...cu }); };
const suelta = (q) => { for (const b of [q.s, q.l]) b.m = b.m.map(v => v % 16 + 16); return q.malla(false); };

// Cada uno: puntos de apoyo (los mismos de arte/cuenteros.py), su sombrero propio y lo que se le mueve alrededor. El cuerpo y la cara vienen de Blender.
// cabeza [y, z, radio], gorro [y, escala], pies [x, escala], hombro [x, y], brazo [manga, puño, mano], espalda [y, z, escala], cadera: dónde cuelga la soga.
const C = {
  chepito: { // capote morado, un solo ojo y la mano siempre abierta
    cabeza: [1.15, 0.03, 0.37], gorro: [1.34, 0.92], pies: [0.24, 1.35], hombro: [0.36, 0.92], brazo: ['#6a2fb8', '#4a1f8f', '#2a2333'], espalda: [0.86, -0.4, 0.78], tope: -0.22, cadera: [0.5, 0.5, -0.08], bota: ['#2a2333', '#6d5a78'],
    som(o, q) { const c = q('#7a3fd0'), h = q('#4a1f8f'); ala(o, 0.46, 1.1, c, { lado: 0.06, cae: 0.16, onda: 0.05, canto: h }); o.tubo([[0, 0.2, 0, 0.47], [0, 0.36, -0.02, 0.42], [0.06, 0.62, -0.08, 0.31], [0.32, 0.9, -0.13, 0.2], [0.66, 0.92, -0.14, 0.13], [0.9, 0.72, -0.12, 0.08], [1.0, 0.8, -0.1, 0.015]], c, { n: 15, ...p }); cinta(o, 0.48, 0.0, 0.13, h, 0.98); for (const [x, y, r, z] of [[0.02, 0.4, 0.41, 0.1], [0.12, 0.7, 0.3, 0.5], [0.44, 0.95, 0.18, 1.2]]) o.aro(x, y, -0.07, r, 0.026, h, { rx: 1.5708, ry: 0, rz: -z * 0.4, n: 20, ...plano }); o.caja(-0.24, 0.24, 0.38, 0.2, 0.18, 0.03, q('#b06bff'), { ry: -0.5, rx: -0.12, ...p }); for (const s of [-1, 1]) o.caja(-0.24 + s * 0.09, 0.3, 0.41, 0.05, 0.014, 0.02, T.hueso, { ry: -0.5, ...plano }); },
  },
  casimira: { // bruja tiradora: no ve nada y le da igual
    cabeza: [1.53, 0.03, 0.27], gorro: [1.75, 0.78], pies: [0.17, 1.05], hombro: [0.34, 1.14], brazo: ['#d9512f', T.sol, '#efb389'], espalda: [1.18, -0.36], cadera: [0.42, 0.8, 0.04], bota: ['#8a2a2a', T.sol],
    som(o, q) { SOMBREROS.bruja(o, q('#1f5f5a'), T.sol); estrella(o, 0.02, 0.44, 0.4, 0.2, T.sol, { rx: -0.2 }); o.tubo([[-0.46, 0.06, 0.1, 0.022], [-0.58, -0.2, 0.2, 0.026], [-0.5, -0.36, 0.24, 0.022]], T.sol, { ...p }); o.bola(-0.5, -0.42, 0.24, 0.055, T.sol, pe); },
    extra(g) { g.orbita = [0, 1].map(() => { const q = new Obra(); q.en({ k: 0.72 }, o => ARMAS[g.arma ?? 'clasica'](o)); estrella(q, 0.05, 0.02, -0.04, 0.1, '#ffe26b', luz); return suelta(q); }); g.pistolas = true; },
  },
  remedios: { // lagarta boticaria: la capa es la vitrina
    cabeza: [1.55, 0.16, 0.26], gorro: [1.85, 0.74], nariz: [1.47, 0.72], pies: [0.2, 1.1], hombro: [0.34, 1.08], brazo: ['#2f4f9a', T.sol, '#5f9a4c'], espalda: [1.12, -0.42], cadera: [-0.4, 0.5, 0.2], bota: null,
    som(o, q) { SOMBREROS.vaquero(o, q('#1f8f92')); for (let i = 0; i < 3; i++) { const a = 1.72 + i * 0.27, x = Math.cos(a) * 0.6, z = Math.sin(a) * 0.63; o.cil(x, 0.05, z, 0.035, 0.15, ['#ff4f9a', '#a7f06a', '#c07bff'][i], { n: 8, ...vi }).cil(x, 0.2, z, 0.025, 0.05, T.madera, { n: 6 }); } },
    pie(o, s) { const v = '#6fae5a'; o.tubo([[0, 0.05, -0.04, 0.1], [0, 0.22, -0.03, 0.085], [0, 0.42, -0.02, 0.1]], v, { n: 9, ...es }); for (const a of [-0.42, 0, 0.42]) { o.tubo([[Math.sin(a) * 0.04, 0.07, 0.02, 0.07], [Math.sin(a) * 0.2, 0.06, 0.06 + Math.cos(a) * 0.17, 0.052]], v, { n: 8, m: 3, ...es }); o.tubo([[Math.sin(a) * 0.22, 0.06, 0.07 + Math.cos(a) * 0.2, 0.032], [Math.sin(a) * 0.28, 0.02, 0.08 + Math.cos(a) * 0.29, 0.006]], T.hueso, { n: 5, m: 2 }); } },
    izq(o, q) { const n = q('#3f3a62'); manga(o, [[0.3, 1.1, 0, 0.11], [0.62, 1.2, 0.0, 0.11], [0.9, 1.4, 0.08, 0.1]], q('#2f4f9a'), T.sol); mano(o, '#6fae5a', { x: 0.98, y: 1.48, z: 0.1, s: -1, k: 1.05, g: es }); const F = [[0.12, 1.3], [0.55, 1.36], [1.0, 1.52], [1.02, 1.0], [0.95, 0.62], [1.08, 0.24], [0.9, 0.36], [0.8, 0.1], [0.64, 0.3], [0.5, 0.08], [0.36, 0.26], [0.14, 0.14]]; o.en({ z: -0.02, ry: -0.16 }, (o) => { o.figura(0, 0, -0.03, F, 0.03, n, p); o.figura(0, 0, 0.004, F.map(([x, y]) => [0.1 + (x - 0.1) * 0.93, 0.75 + (y - 0.75) * 0.93]), 0.012, q('#5a4a8a'), p); const l = ['#ff4f9a', '#59e1ff', '#a7f06a', '#ffc62e', '#c07bff', '#ff8a4a']; l.forEach((c, i) => { const x = 0.5 + (i % 2) * 0.3, y = 0.46 + (i / 2 | 0) * 0.3; frasco(o, x, y, 0.08, c, i % 3 === 1 ? 1.15 : 0.95, i % 3); o.caja(x, y + 0.03, 0.12, 0.2, 0.028, 0.02, '#8a5a34', cu); }); }); },
    extra(g) { g.orbita = ['#59e1ff', '#a7f06a'].map(c => { const q = new Obra(); frasco(q, 0, -0.08, 0, c, 1.1); return suelta(q); }); },
  },
  dolores: { // maga de brazos prestados, chal de flecos y trenzas blancas
    cabeza: [1.5, 0.03, 0.25], gorro: [1.74, 0.76], pies: [0.17, 1.05], hombro: [0.34, 1.06], brazo: ['#8a2a58', T.rosa, '#d9b0a4'], espalda: [1.12, -0.42], cadera: [0.44, 0.68, 0.0], bota: ['#2c1a48', T.rosa],
    som(o, q) { SOMBREROS.bruja(o, q('#3a2260'), T.rosa); for (let i = 0; i < 5; i++) { const a = 0.9 + i * 0.35; o.bola(Math.cos(a) * 0.5, 0.16, Math.sin(a) * 0.48, 0.075, [T.rosa, '#ff9ac4', T.magia][i % 3], { sy: 0.8, ...p }).bola(Math.cos(a) * 0.55, 0.17, Math.sin(a) * 0.53, 0.028, T.sol, plano); } },
    extra(g) { const br = (s) => { const q = new Obra(), c = '#59e1ff', d = '#8ff0ff'; q.tubo([[-s * 0.12, -0.18, 0, 0.03], [0, 0.0, 0, 0.09], [0, 0.4, 0, 0.17], [0, 0.56, 0, 0.13]], c, { n: 9, ...luz }); q.en({ y: 0.74, k: 2.1 }, (o) => { o.bola(0, 0, 0, 0.11, d, { sz: 0.62, ...luz }); for (let i = 0; i < 4; i++) { const a = 1.57 + (i - 1.5) * 0.36; o.tubo([[Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0, 0.037], [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.02, 0.034], [Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0.07, 0.02]], d, { n: 6, m: 4, ...luz }); } o.tubo([[-s * 0.07, -0.02, 0.01, 0.04], [-s * 0.17, 0.02, 0.05, 0.036], [-s * 0.21, 0.1, 0.08, 0.024]], d, { n: 6, m: 4, ...luz }); }); q.aro(0, 0.5, 0, 0.17, 0.028, '#ffffff', { rx: 1.5708, n: 16, ...luz }); return suelta(q); }; g.brazos = [br(1), br(-1)]; },
  },
  huesos: { // calaca de sarape y chistera, con lumbre en la nuca
    cabeza: [1.62, 0.02, 0.265], gorro: [1.84, 0.76], pies: [0.17, 1.05], hombro: [0.34, 1.12], brazo: ['#23b8c4', '#1a7f8a', '#fff0d6'], espalda: [1.12, -0.42], cadera: [0.46, 0.66, 0.0], bota: ['#4a2030', '#ffc62e'],
    som(o, q) { const c = q('#6b2a3a'); ala(o, 0.46, 0.96, c, { lado: 0.22, cae: 0.1, onda: 0.04 }); o.manto(0, 0, 0, [[0.46, 0], [0.4, 0.34], [0.42, 0.8], [0.48, 1.12], [0.44, 1.16], [0.01, 1.08]], c, { n: 28, base: 1, sz: 0.92, dy: (a, r, t) => t > 0.5 ? 0.1 * Math.cos(a + 0.5) : 0, rad: (a, t) => 1 + 0.03 * Math.sin(a * 3 + t * 8), ...p }); cinta(o, 0.465, 0.02, 0.19, q('#23a6a6'), 0.94); for (let i = 0; i < 7; i++) { const a = 0.5 + i * 0.36; o.cil(Math.cos(a) * 0.49, 0.03, Math.sin(a) * 0.46, 0.03, 0.15, T.sol, { n: 7, r2: 0.022, ...me }); } o.tubo([[0.3, 0.46, 0.3, 0.018], [0.1, 0.62, 0.4, 0.018], [0.26, 0.74, 0.32, 0.018]], T.hueso, { n: 4, ...plano }); },
    extra(g) { g.fuego = [0, 1, 2, 3, 4].map(i => { const q = new Obra(), r = 0.17 - i * 0.02; q.tubo([[0, 0, 0, r * 0.7], [0.02, 0.16, 0, r], [-0.03, 0.36, 0, r * 0.5], [0.03, 0.54, 0, 0.005]], i % 2 ? '#ffc62e' : '#ff6a3c', { n: 8, ...luz }); return suelta(q); }); },
  },
  eusebio: { // duende notario: orejas por fuera del ala y maletín
    cabeza: [1.4, 0.04, 0.33], gorro: [1.64, 0.72], nariz: [1.35, 0.57], pies: [0.21, 1.15], hombro: [0.37, 1.0], brazo: ['#2c3a66', '#e0302f', '#6fa838'], espalda: [1.04, -0.4], cadera: [0.44, 0.5, -0.14], bota: ['#5a2f22', T.sol],
    som(o, q) { SOMBREROS.bombin(o, q('#2c3a66')); ala(o, 0.5, 0.98, q('#2c3a66'), { lado: 0.2, cae: 0.08 }); cinta(o, 0.52, 0.03, 0.13, q('#e0302f'), 0.95); o.caja(-0.32, 0.12, 0.4, 0.2, 0.26, 0.015, T.hueso, { ry: -0.6, rz: 0.2, ...p }); },
  },
  malaquias: { // cuervo de chaqueta: picos, parches y cadena
    cabeza: [1.62, 0.04, 0.24], gorro: [1.83, 0.68], nariz: [1.55, 0.66], pies: [0.16, 1.1], hombro: [0.36, 1.18], brazo: ['#2f2747', '#dfe5f2', '#171026'], espalda: [1.2, -0.32], cadera: [0.42, 0.68, -0.02], bota: ['#241a30', '#dfe5f2'],
    som(o, q) { SOMBREROS.vaquero(o, q('#d8322f')); },
  },
  nadie: { // un sombrero enorme, dos ojos y nadie adentro
    cabeza: [1.8, 0.02, 0.26], gorro: [1.93, 1.0], pies: [0.17, 1.1], hombro: [0.4, 1.36], brazo: ['#d98a6a', '#8a2540', '#140a22'], espalda: [1.4, -0.36], cadera: null, bota: ['#c99a3c', '#5a1f5c'], sinArma: true,
    som(o, q) { const c = '#c8644a'; ala(o, 0.44, 1.16, c, { lado: 0.18, cae: 0.12, onda: 0.05, canto: '#8a3a30' }); o.manto(0, 0, 0, [[0.45, 0], [0.42, 0.3], [0.32, 0.56], [0.14, 0.6], [0.01, 0.52]], c, { n: 26, base: 1, rad: (a, t) => 1 - 0.12 * t * Math.abs(Math.cos(a * 1.5)), ...p }); cinta(o, 0.46, 0.02, 0.15, '#5a1f5c', 0.95); estrella(o, 0, 0.1, 0.44, 0.1, '#8ff0ff', luz); o.caja(0.3, 0.3, 0.3, 0.18, 0.15, 0.03, '#d98a6a', { ry: 0.7, rx: -0.2, ...p }); },
    extra(g) { g.llama = (() => { const q = new Obra(); q.tubo([[0, 0, 0, 0.05], [0.01, 0.1, 0, 0.09], [-0.01, 0.22, 0, 0.05], [0.02, 0.36, 0, 0.004]], '#ffc62e', luz).tubo([[0, 0.02, 0.03, 0.03], [0, 0.1, 0.05, 0.045], [0, 0.2, 0.03, 0.004]], '#fff6c9', luz); return suelta(q); })(); },
  },
};
function frasco(o, x, y, z, c, k = 1, f = 0) { o.en({ x, y, z, k }, (o) => { if (f === 1) o.tubo([[0, 0, 0, 0.045], [0, 0.16, 0, 0.045]], c, { n: 9, m: 2, ...vi }); else o.manto(0, 0, 0, [[0.01, 0], [0.085, 0.01], [0.095, 0.07], [0.04, 0.13], [0.035, 0.18]], c, { n: 14, base: 1, ...vi }); o.cil(0, 0.175, 0, 0.03, 0.05, '#a8702f', { n: 7 }).caja(0, 0.05, 0.088, 0.09, 0.05, 0.01, T.hueso, plano); }); }

/** La cabeza va aparte: es la única pieza con ilustración. En el juego usa el material del cuerpo; en el libro, uno propio. */
function rostro(o, id) {
  const m = o.malla(), uv = new THREE.BufferAttribute(uvDe(id), 2); if (m.isMesh) { m.geometry.setAttribute('uv', uv); if (m.material.uCara && CARAS[id]) m.material.uCara.value = CARAS[id]; return m; }
  const k = m.children[0]; k.geometry.setAttribute('uv', uv); if (CARAS[id]) { const t = CARAS[id].clone(); t.repeat.set(1, 0.5); t.offset.set(0, 0.5); k.material = gris(new THREE.MeshToonMaterial({ map: t, side: 2 })); } return m;
}
/** Cuánto hay que echar atrás una carga para que descanse sobre el lomo (pelo, capote, cola) en vez de hundirse. */
function apoya(cuerpo, carga, hunde) {
  const N = 0.09, m = new Map(), K = (x, y) => Math.round(x / N) * 1000 + Math.round(y / N), cada = (P, f) => { for (let i = 0; i < P.length; i += 9) { const v = [0, 3, 6].map(k => [P[i + k], P[i + k + 1], P[i + k + 2]]); for (const [a, b, c] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.34, 0.33, 0.33], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6]]) f(v[0][0] * a + v[1][0] * b + v[2][0] * c, v[0][1] * a + v[1][1] * b + v[2][1] * c, v[0][2] * a + v[1][2] * b + v[2][2] * c); } };
  cada(cuerpo, (x, y, z) => { const k = K(x, y); if (z < (m.get(k) ?? 0)) m.set(k, z); }); let e = 0; cada(carga, (x, y, z) => { const b = m.get(K(x, y)); if (b != null && z < 0.05) e = Math.max(e, z - b); }); return Math.max(0, Math.min(0.62, e - hunde));
}
export const cuerpos = Object.keys(C);
/** Brazos en primera persona: arma con su mano y su manga, y la otra mano con la soga. Miran a −z. `eq` es el color del bando, en el puño. */
export function brazosDe(id, ropa = {}, eq = T.sol) {
  const d = C[id] ?? C.chepito, [ma, pu, ma2] = d.brazo, q = tinte(ropa.tinte), g = id === 'remedios' ? es : cu, a = new Obra(), b = new Obra(); Obra.quieto = true;
  a.en({ ry: Math.PI, k: 1.5 }, (o) => { (ARMAS[ropa.arma] ?? ARMAS.clasica)(o); if (ropa.arma !== 'dedo') mano(o, ma2, { x: 0, y: -0.06, z: -0.05, s: -1, k: 0.95, g }); manga(o, [[-0.1, -0.52, -0.62, 0.13], [-0.05, -0.32, -0.34, 0.12], [-0.01, -0.13, -0.15, 0.085]], q(ma), eq); });
  b.en({ ry: Math.PI, k: 1.5 }, (o) => { o.en({ y: 0.05, z: 0.04, ry: 0.3, rx: -0.4 }, (o) => rollo(o, ropa.soga, 0.15, 0.017)); mano(o, ma2, { x: 0, y: -0.06, z: 0, s: 1, k: 1.05, g }); manga(o, [[0.12, -0.5, -0.5, 0.13], [0.06, -0.3, -0.26, 0.12], [0.01, -0.14, -0.1, 0.09]], q(ma), eq); }); Obra.quieto = false; return [a, b];
}
/** Un cuentero vestido. `ropa`: piezas de src/ropa.js. `arma`: con brazo derecho móvil (g.brazo) y soga en la cadera; así va en el juego. */
export function personaje(id, ropa = {}, { arma = true, partes = false } = {}) {
  const d = C[id] ?? C.chepito, q = tinte(ropa.tinte), o = new Obra(), extra = { arma: ropa.arma ?? 'clasica' }, g = new THREE.Group(), [cy, cz, cr] = d.cabeza; vierte(o, id, 'cuerpo', q); d.extra?.(extra); const lomo = [...o.s.p], tramos = {}, tramo = (n, f) => { const a = o.s.p.length, b = o.l.p.length; f(); if (o.s.p.length > a || o.l.p.length > b) tramos[n] = [...o.s.p.slice(a), ...o.l.p.slice(b)]; }; tramo('izq', () => { vierte(o, id, 'izq', q, true); d.izq?.(o, q); });
  const [gy, gk] = d.gorro, som = SOMBREROS[ropa.sombrero]; tramo('sombrero', () => o.en({ y: gy, z: 0, k: gk * (som ? 0.95 : 1), rx: -0.06 }, (o) => som ? som(o) : d.som(o, q)));
  const [px, pk] = d.pies, bo = BOTAS[ropa.botas]; for (const s of [-1, 1]) o.en({ x: s * px, k: pk, ry: s * 0.14 }, (o) => bo ? bo(o, s) : d.pie ? d.pie(o, s) : BOTAS.bota(o, s, ...d.bota));
  if (ropa.rostro === 'nariz' && d.nariz) o.bola(0, d.nariz[0], d.nariz[1], 0.095, '#f0323a', vi); else if (ROSTROS[ropa.rostro]) o.en({ y: cy, z: cz, k: cr * 0.98 }, ROSTROS[ropa.rostro]); if (ESPALDAS[ropa.espalda]) { Obra.quieto = ropa.espalda !== 'capa'; const e = new Obra(); e.en({ y: d.espalda[0], z: d.espalda[1] + 0.12, k: d.espalda[2] ?? 0.95 }, ESPALDAS[ropa.espalda]); Obra.quieto = false; const z = apoya(lomo, [...e.s.p, ...e.l.p], ropa.espalda === 'cuerda' ? 0.16 : 0.05); tramo('espalda', () => { for (const [a, b] of [[o.s, e.s], [o.l, e.l]]) for (const k in b) for (let i = 0; i < b[k].length; i++) a[k].push(k === 'p' && i % 3 === 2 ? b[k][i] - z : b[k][i]); }); } if (d.cadera && arma) o.en({ x: d.cadera[0], y: d.cadera[1], z: d.cadera[2], ry: d.cadera[0] > 0 ? 1.2 : -1.2, k: 0.82 }, (o) => rollo(o, ropa.soga));
  const cuerpo = o.malla(), ca = new Obra(); vierte(ca, id, 'cabeza', q); g.add(cuerpo); if (ca.s.p.length) cuerpo.add(rostro(ca, id)); g.cuerpo = cuerpo; g.tope = d.tope ?? -0.75; if (partes) { g.tramos = tramos; g.sueltos = extra; }
  if (arma && !d.sinArma) { Obra.quieto = true; const b = new Obra(), gr = g.brazo = new THREE.Group(); vierte(b, id, 'brazo', q, true); b.en({ x: -0.16, y: -0.12, z: 0.42, k: 1.12 }, (o) => (ARMAS[ropa.arma] ?? ARMAS.clasica)(o)); Obra.quieto = false; gr.add(b.malla()); gr.position.set(-d.hombro[0], d.hombro[1], 0.04); g.add(gr); }
  if (['ataud', 'caparazon'].includes(ropa.espalda)) extra.fuego = null; // la carga le apaga la nuca
  const pon = (a) => a && a.forEach(m => g.add(m)); pon(extra.orbita); pon(extra.brazos); pon(extra.fuego); if (extra.llama) { g.add(extra.llama); extra.llama.position.set(1.24, 1.56, 0.66); }
  g.anima = (t, v = 0, piso = true) => {
    const an = Math.min(1, v / 5); cuerpo.position.y = piso ? Math.abs(Math.sin(t * 11)) * 0.1 * an + Math.sin(t * 2.3) * 0.015 : 0.05; cuerpo.rotation.z = Math.sin(t * 11) * 0.08 * an; cuerpo.rotation.x = Math.min(0.26, v * 0.03); if (g.brazo) { g.brazo.position.y = d.hombro[1] + cuerpo.position.y; g.brazo.position.x = -d.hombro[0] - cuerpo.rotation.z * d.hombro[1]; g.brazo.position.z = 0.04 + cuerpo.rotation.x * d.hombro[1]; }
    extra.orbita?.forEach((m, i) => { if (extra.pistolas) { const s = i ? 1 : -1; m.position.set(s * 1.0, 1.08 + Math.sin(t * 1.9 + i * 2) * 0.07, 0.0); m.rotation.set(Math.sin(t * 1.3 + i) * 0.12, s * 0.12, 0); } else m.position.set(-1.0 - i * 0.12, 1.18 - i * 0.42 + Math.sin(t * 1.6 + i * 2) * 0.06, -0.02 + i * 0.1); });
    extra.brazos?.forEach((m, i) => { const s = i ? -1 : 1; m.position.set(s * 0.96, 1.08 + Math.sin(t * 2 + i) * 0.06, -0.2); m.rotation.z = -s * (0.75 + Math.sin(t * 1.7 + i * 2) * 0.18); });
    extra.fuego?.forEach((m, i) => { const a = (i - 2) * 0.62; m.position.set(Math.sin(a) * 0.3, 1.3, -0.04 - Math.cos(a) * 0.3); m.rotation.x = -0.5 * Math.cos(a); m.rotation.z = -Math.sin(a) * 0.5; m.scale.setScalar(0.5 + Math.sin(t * 13 + i * 3) * 0.07); });
    if (extra.llama) extra.llama.scale.set(1, 1 + Math.sin(t * 12) * 0.2, 1);
  }; g.anima(0); return g;
}
