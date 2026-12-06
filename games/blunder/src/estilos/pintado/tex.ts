// Texturas «pintadas a mano» del estilo pintado, todas por Canvas 2D (sin archivos): piso de losas de piedra, atlas de
// piedra para los muros, capa de musgo y sombras del piso, atlas de puertas/ventanas/estandartes, pigmento de las piezas
// y el sprite de llama. Chicas (≤ 512 px por tile) y compartidas: un atlas por material.
import * as THREE from 'three';
import { W, H, PILLARS } from '../../sim/arena.ts';
import { rng, clamp, smooth, hexRgb, rgba, mezcla, escala, type Rgb } from './util.ts';
import type { Rect } from './malla.ts';

type Ctx = CanvasRenderingContext2D;
const lienzo = (w: number, h: number): [HTMLCanvasElement, Ctx] => {
  const c = document.createElement('canvas'); c.width = w, c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })!];
};
const comoTex = (c: HTMLCanvasElement, repetir = false, mip = true) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = mip, t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, t.anisotropy = 2;
  return t;
};

// Mancha suave (degradé radial)
function mancha(x: Ctx, cx: number, cy: number, r: number, color: Rgb, a: number) {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, rgba(color, a)), g.addColorStop(1, rgba(color, 0));
  x.fillStyle = g, x.fillRect(cx - r, cy - r, r * 2, r * 2);
}
// Pinceladas cortas y suaves (el «pintado»): n trazos de largo [l0, l1] y grosor [g0, g1]; con `torus` se repiten del otro
// lado del borde para que el tile cierre sin costura
function pinceladas(x: Ctx, S: number, n: number, R: () => number, claro: Rgb, oscuro: Rgb, aMax: number, l: [number, number], g: [number, number], torus = false, ang = 0.5) {
  x.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    const cx = R() * S, cy = R() * S, a = (R() < 0.7 ? (R() - 0.5) * ang : Math.PI / 2 + (R() - 0.5) * ang), len = l[0] + R() * (l[1] - l[0]);
    x.strokeStyle = rgba(R() < 0.5 ? claro : oscuro, aMax * (0.4 + R() * 0.6)), x.lineWidth = g[0] + R() * (g[1] - g[0]);
    const dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2;
    for (const ox of torus ? [-S, 0, S] : [0]) for (const oy of torus ? [-S, 0, S] : [0]) {
      if (torus && (ox && Math.abs(cx - (ox < 0 ? 0 : S)) > len) || torus && (oy && Math.abs(cy - (oy < 0 ? 0 : S)) > len)) continue;
      x.beginPath(), x.moveTo(cx - dx + ox, cy - dy + oy), x.lineTo(cx + dx + ox, cy + dy + oy), x.stroke();
    }
  }
}

// ───────── PISO: losas irregulares de piedra, de bajo contraste (Voronoi con bisel pintado) ─────────
export function texPiso(): THREE.CanvasTexture {
  const S = 512, R = rng(11), [cv, x] = lienzo(S, S), N = 4;
  const bases = ['#5f6571', '#5c656f', '#626572', '#5b6470'].map(hexRgb);
  const pts = [] as { x: number, y: number, c: Rgb }[];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pts.push({ x: (i + 0.5 + (R() - 0.5) * 0.8) * S / N, y: (j + 0.5 + (R() - 0.5) * 0.8) * S / N, c: escala(bases[R() * bases.length | 0], 0.94 + R() * 0.12) });
  const alt = new Float32Array(S * S), id = new Uint8Array(S * S), jn = new Float32Array(S * S), tt = new Float32Array(S * S);
  const T = Math.PI * 2 / S;
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
    // la costura se deforma con senos de período entero: el tile sigue cerrando
    const wx = ((px + 7 * Math.sin(py * T * 3 + 1.7) + 4 * Math.sin((py * 5 + px * 2) * T) + S) % S), wy = ((py + 7 * Math.sin(px * T * 3 + 0.4) + 4 * Math.sin((px * 5 - py * 2) * T) + S) % S);
    let d1 = 1e9, d2 = 1e9, k1 = 0;
    for (let k = 0; k < pts.length; k++) {
      let dx = Math.abs(wx - pts[k].x), dy = Math.abs(wy - pts[k].y);
      if (dx > S / 2) dx = S - dx;
      if (dy > S / 2) dy = S - dy;
      const d = dx * dx + dy * dy;
      if (d < d1) d2 = d1, d1 = d, k1 = k; else if (d < d2) d2 = d;
    }
    const e = Math.sqrt(d2) - Math.sqrt(d1), o = py * S + px;
    alt[o] = smooth(0, 17, e), jn[o] = smooth(0, 4.5, e), id[o] = k1;
    tt[o] = ((pts[k1].x - wx) + (pts[k1].y - wy)) / 90; // lado de la losa: la parte de arriba a la izquierda más clara
  }
  const img = x.createImageData(S, S), d = img.data, L = [-0.55, -0.6, 0.58], ll = Math.hypot(L[0], L[1], L[2]);
  const A = (px: number, py: number) => alt[((py + S) % S) * S + (px + S) % S];
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
    const o = py * S + px, gx = (A(px + 1, py) - A(px - 1, py)) * 22, gy = (A(px, py + 1) - A(px, py - 1)) * 22, nl = Math.hypot(gx, gy, 1);
    const sh = (-gx * L[0] / ll - gy * L[1] / ll + L[2] / ll) / nl;
    const ck = ((px >> 8) + (py >> 8)) & 1 ? 1.028 : 0.972; // el damero de losas grandes: apenas
    const f = (0.72 + 0.46 * sh + 0.04 * tt[o]) * (0.64 + 0.36 * jn[o]) * ck, c = pts[id[o]].c;
    d[o * 4] = clamp(c[0] * f, 0, 255), d[o * 4 + 1] = clamp(c[1] * f, 0, 255), d[o * 4 + 2] = clamp(c[2] * f * 1.01, 0, 255), d[o * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  pinceladas(x, S, 520, R, [150, 165, 190], [18, 22, 40], 0.07, [14, 46], [2, 6], true);
  for (let k = 0; k < 2600; k++) { x.fillStyle = rgba(R() < 0.5 ? [200, 210, 230] : [14, 18, 34], 0.07 + R() * 0.07), x.fillRect(R() * S, R() * S, 1 + (R() < 0.2 ? 1 : 0), 1); }
  return comoTex(cv, true);
}

// ───────── PIEDRA: atlas 4×4 de celdas de 128 px para los muros, pilares y bordes (cada bloque toma una celda) ─────────
const PIEDRAS = [
  { b: '#68748d', m: 0 }, { b: '#5e6a81', m: 0 }, { b: '#6c7792', m: 0 }, { b: '#5b657a', m: 0 },
  { b: '#64708a', m: 1 }, { b: '#606c82', m: 1 }, { b: '#69758c', m: 2 }, { b: '#5d687e', m: 0 },
  { b: '#706e82', m: 0 }, { b: '#626d84', m: 3 }, { b: '#5f6b82', m: 3 }, { b: '#6b768e', m: 0 },
  { b: '#4a546a', m: 0 }, { b: '#5a657c', m: 0 }, { b: '#7c8299', m: 0 }, { b: '#727c94', m: 0 },
];
export const CELDA_OSCURA = 12, CELDAS_MUSGO_BAJO = [4, 5], CELDA_MUSGO_ALTO = 6, CELDAS_LISAS = [0, 1, 2, 3, 7, 8, 9, 10, 11, 13], CELDAS_CORNISA = [14, 15];
export const celdaRect = (n: number, pad = 0.012): Rect => { const c = n % 4, f = n >> 2; return [c / 4 + pad, 1 - (f + 1) / 4 + pad, (c + 1) / 4 - pad, 1 - f / 4 - pad]; };

function musgo(x: Ctx, cx: number, cy: number, rx: number, ry: number, R: () => number, n: number, arriba = false) {
  const cols = ['#3f572b', '#52703a', '#667f40', '#7c9650'].map(hexRgb);
  for (let k = 0; k < n; k++) { // sombra oscura primero, después las bocanadas claras corridas hacia la luz
    const a = R() * Math.PI * 2, rr = Math.sqrt(R()), px = cx + Math.cos(a) * rx * rr, py = cy + Math.sin(a) * ry * rr, r = 3 + R() * Math.min(rx, ry) * 0.3;
    x.fillStyle = rgba(cols[0], 0.9), x.beginPath(), x.arc(px + 1, py + 2, r + 1.5, 0, 7), x.fill();
  }
  for (let k = 0; k < n; k++) {
    const a = R() * Math.PI * 2, rr = Math.sqrt(R()), px = cx + Math.cos(a) * rx * rr, py = cy + Math.sin(a) * ry * rr, r = 2.5 + R() * Math.min(rx, ry) * 0.28;
    x.fillStyle = rgba(cols[1 + (R() * 3 | 0)], 0.92), x.beginPath(), x.arc(px, py - 1, r, 0, 7), x.fill();
  }
  for (let k = 0; k < n * 1.5; k++) { // briznas
    const a = R() * Math.PI * 2, rr = Math.sqrt(R()), px = cx + Math.cos(a) * rx * rr, py = cy + Math.sin(a) * ry * rr;
    x.strokeStyle = rgba(cols[3], 0.8), x.lineWidth = 1.4, x.beginPath(), x.moveTo(px, py), x.lineTo(px + (R() - 0.5) * 4, py + (arriba ? 1 : -1) * (3 + R() * 4)), x.stroke();
  }
}

export function texPiedra(): THREE.CanvasTexture {
  const S = 128, [cv, x] = lienzo(S * 4, S * 4), R = rng(23);
  PIEDRAS.forEach((v, n) => {
    const ox = (n % 4) * S, oy = (n >> 2) * S, b0 = hexRgb(v.b), lu = 0.3 * b0[0] + 0.59 * b0[1] + 0.11 * b0[2], base = mezcla(b0, [lu, lu, lu], 0.3);
    x.save(), x.beginPath(), x.rect(ox, oy, S, S), x.clip(), x.translate(ox, oy);
    x.fillStyle = rgba(base), x.fillRect(0, 0, S, S);
    for (let k = 0; k < 26; k++) mancha(x, R() * S, R() * S, 10 + R() * 34, R() < 0.5 ? [230, 236, 255] : [10, 14, 30], 0.07 + R() * 0.07);
    pinceladas(x, S, 90, R, [200, 210, 235], [16, 20, 40], 0.1, [10, 38], [2, 6], false, 0.4);
    const g = x.createLinearGradient(0, 0, S, S); // volumen: luz arriba a la izquierda
    g.addColorStop(0, 'rgba(255,248,230,0.13)'), g.addColorStop(0.5, 'rgba(255,255,255,0)'), g.addColorStop(1, 'rgba(8,10,28,0.2)');
    x.fillStyle = g, x.fillRect(0, 0, S, S);
    if (v.m === 3) { x.strokeStyle = 'rgba(14,18,34,0.55)', x.lineWidth = 1.5, x.beginPath(); let px = R() * S, py = 0; x.moveTo(px, py); for (let j = 0; j < 7; j++) px += (R() - 0.5) * 22, py += 14 + R() * 8, x.lineTo(px, py); x.stroke(); }
    for (let k = 0; k < 260; k++) { x.fillStyle = rgba(R() < 0.5 ? [220, 228, 250] : [12, 16, 32], 0.1 + R() * 0.12), x.fillRect(R() * S, R() * S, 1 + (R() < 0.2 ? 1 : 0), 1); }
    if (n === 8) mancha(x, S / 2, S / 2, S * 0.7, [200, 150, 90], 0.12); // una piedra que recibe más luz de vela
    if (v.m === 1) musgo(x, S / 2, S - 8, S * 0.55, 14, R, 40);
    if (v.m === 2) musgo(x, S / 2, 8, S * 0.5, 12, R, 36, true);
    // borde interior oscuro suave: la piedra «se dobla» hacia los costados
    const e = x.createLinearGradient(0, 0, 0, S);
    e.addColorStop(0, 'rgba(8,10,28,0.22)'), e.addColorStop(0.12, 'rgba(8,10,28,0)'), e.addColorStop(0.88, 'rgba(8,10,28,0)'), e.addColorStop(1, 'rgba(8,10,28,0.3)');
    x.fillStyle = e, x.fillRect(0, 0, S, S);
    x.restore();
  });
  return comoTex(cv, false, false);
}

// ───────── CAPA DEL PISO (768×512 = 32 px/m): sombras de contacto, musgo cerca de las paredes, grietas, calma al centro ─────────
export function texPiso2(): THREE.CanvasTexture {
  const PX = 32, [cv, x] = lienzo(W * PX, H * PX), R = rng(31);
  // sombra de contacto de los muros: la de atrás (norte y oeste) más larga
  const franja = (x0: number, y0: number, x1: number, y1: number, a: number) => {
    const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(10,14,32,${a})`), g.addColorStop(1, 'rgba(10,14,32,0)'); return g;
  };
  x.fillStyle = franja(0, 0, 0, 40, 0.5), x.fillRect(0, 0, W * PX, 40);
  x.fillStyle = franja(0, 0, 40, 0, 0.5), x.fillRect(0, 0, 40, H * PX);
  x.fillStyle = franja(0, H * PX, 0, H * PX - 20, 0.3), x.fillRect(0, H * PX - 20, W * PX, 20);
  x.fillStyle = franja(W * PX, 0, W * PX - 20, 0, 0.3), x.fillRect(W * PX - 20, 0, 20, H * PX);
  for (const b of PILLARS) { // el pie de cada pilar se asienta
    for (let k = 10; k >= 0; k--) {
      x.fillStyle = 'rgba(10,14,32,0.055)'; const m = k * 2.6;
      x.beginPath(), x.roundRect((b.x0 - 0.15) * PX - m, (b.y0 - 0.15) * PX - m, (b.x1 - b.x0 + 0.3) * PX + 2 * m, (b.y1 - b.y0 + 0.3) * PX + 2 * m, 10 + m), x.fill();
    }
  }
  // calma en el centro: un velo del color medio del piso aplana el contraste donde se juega
  x.save(), x.translate(W * PX / 2, H * PX / 2), x.scale(1, 0.74);
  const cg = x.createRadialGradient(0, 0, 20, 0, 0, W * PX * 0.5);
  cg.addColorStop(0, 'rgba(90,99,116,0.6)'), cg.addColorStop(0.4, 'rgba(90,99,116,0.5)'), cg.addColorStop(0.72, 'rgba(90,99,116,0.2)'), cg.addColorStop(1, 'rgba(90,99,116,0)');
  x.fillStyle = cg, x.fillRect(-W * PX / 2, -H * PX / 2 / 0.74, W * PX, H * PX / 0.74), x.restore();
  // musgo: solo pegado a paredes, esquinas y pies de pilar
  const M = (mx: number, mz: number, rx: number, rz: number, n = 40) => musgo(x, mx * PX, mz * PX, rx * PX, rz * PX, R, n);
  M(1.1, 1.2, 1.1, 0.7), M(7.6, 0.5, 1.3, 0.45, 34), M(14.6, 0.55, 1.5, 0.4, 34), M(22.6, 1.0, 1.1, 0.8), M(0.5, 4.5, 0.4, 1.3, 30), M(0.6, 11.2, 0.45, 1.5, 34), M(1.2, 14.8, 1.3, 0.7), M(11, 15.4, 2.1, 0.45, 38), M(23.4, 9.5, 0.45, 1.6, 34), M(22.3, 14.9, 1.3, 0.7);
  for (const b of PILLARS) M(b.x0 + (b.x1 - b.x0) * (R() < 0.5 ? 0.1 : 0.9), b.y1 + 0.3, 0.45, 0.26, 9);
  // grietas finas
  x.strokeStyle = 'rgba(14,18,34,0.5)', x.lineWidth = 1.2, x.lineCap = 'round';
  for (const [gx, gz, dx, dz] of [[3.5, 0.6, 1, 1.5], [18.2, 0.5, -1, 1.7], [0.7, 6.5, 1.4, 0.7], [20.5, 14.5, -1.2, -1], [5, 14.8, 1.5, -0.8], [11.5, 1.5, 0.8, 1.2]]) {
    x.beginPath(), x.moveTo(gx * PX, gz * PX); let px = gx * PX, pz = gz * PX;
    for (let j = 0; j < 6; j++) px += (dx * 9 + (R() - 0.5) * 10), pz += (dz * 9 + (R() - 0.5) * 10), x.lineTo(px, pz);
    x.stroke();
  }
  // manchas viejas bajas, cerca de los bordes
  for (let k = 0; k < 14; k++) { const t = R(), e = R() < 0.5; mancha(x, (e ? 1 + R() * 22 : 0.5 + R() * 1.4) * PX, (e ? 0.5 + R() * 1.4 : 1 + R() * 14) * PX, 14 + R() * 26, [10, 14, 30], 0.12 + t * 0.1); }
  return comoTex(cv, false, true);
}

// ───────── PROPS: puerta, ventana, estandarte y placa con relieve de pieza (atlas 512×512) ─────────
export const PROP = {
  puerta: [0, 0, 160, 224], ventana: [160, 0, 112, 160], estandarte: [272, 0, 112, 224], placa: [384, 0, 128, 128], caja: [384, 128, 128, 128], cera: [0, 288, 64, 64], hierro: [64, 288, 64, 64],
} as const;
export const propRect = (r: readonly number[]): Rect => [r[0] / 512, 1 - (r[1] + r[3]) / 512, (r[0] + r[2]) / 512, 1 - r[1] / 512];

// Siluetas de pieza de ajedrez (caja 100 × 100) para el estandarte y la placa: el ajedrez asoma en el detalle, no en el piso
function caballoSil(x: Ctx) {
  const p = new Path2D('M22 94 L22 82 Q24 64 34 52 Q28 42 36 31 L33 12 L44 21 L51 12 L55 28 Q71 32 79 49 L72 57 Q66 51 60 53 Q67 65 62 77 L71 82 L71 94 Z');
  return p;
}
function alfilSil() {
  return new Path2D('M30 94 L70 94 L70 86 L62 84 Q58 66 62 56 Q74 46 64 32 Q58 22 50 12 Q42 22 36 32 Q26 46 38 56 Q42 66 38 84 L30 86 Z M50 3 a5 5 0 1 0 0.01 0');
}
export function texProps(): THREE.CanvasTexture {
  const [cv, x] = lienzo(512, 512), R = rng(41);
  // — puerta de tablones con herrajes (arco de medio punto) —
  {
    const [ox, oy, w, h] = PROP.puerta; x.save(), x.translate(ox, oy);
    const arco = new Path2D(); arco.moveTo(4, h), arco.lineTo(4, w / 2 + 6), arco.arc(w / 2, w / 2 + 6, w / 2 - 4, Math.PI, 0), arco.lineTo(w - 4, h), arco.closePath();
    x.save(), x.clip(arco);
    const tabs = 6, tw = (w - 8) / tabs;
    for (let t = 0; t < tabs; t++) {
      const c = mezcla(hexRgb('#7a5233'), hexRgb('#946a3e'), R());
      x.fillStyle = rgba(c), x.fillRect(4 + t * tw, 0, tw, h);
      for (let k = 0; k < 14; k++) { x.strokeStyle = rgba(R() < 0.5 ? [40, 24, 12] : [190, 140, 80], 0.2), x.lineWidth = 1 + R() * 1.4, x.beginPath(); const gx = 4 + t * tw + R() * tw; x.moveTo(gx, R() * h), x.lineTo(gx + (R() - 0.5) * 3, R() * h), x.stroke(); }
      x.fillStyle = 'rgba(20,12,8,0.7)', x.fillRect(4 + t * tw, 0, 2, h);
    }
    mancha(x, w / 2, h * 0.5, w * 0.7, [255, 200, 120], 0.06);
    x.fillStyle = '#2b3040'; // herrajes
    for (const fy of [h * 0.3, h * 0.72]) { x.fillRect(4, fy, w - 8, 12); for (let k = 0; k < 7; k++) { x.fillStyle = '#6b7488', x.beginPath(), x.arc(14 + k * 22, fy + 6, 2.6, 0, 7), x.fill(); } x.fillStyle = '#2b3040'; }
    x.strokeStyle = '#a7afc0', x.lineWidth = 3, x.beginPath(), x.arc(w - 32, h * 0.55, 6.5, 0, 7), x.stroke();
    x.restore(), x.strokeStyle = 'rgba(14,16,30,0.8)', x.lineWidth = 4, x.stroke(arco), x.restore();
  }
  // — ventana de arco: vidrio azul noche y la luz de una vela adentro —
  {
    const [ox, oy, w, h] = PROP.ventana; x.save(), x.translate(ox, oy);
    const arco = new Path2D(); arco.moveTo(3, h - 3), arco.lineTo(3, w / 2 + 3), arco.arc(w / 2, w / 2 + 3, w / 2 - 3, Math.PI, 0), arco.lineTo(w - 3, h - 3), arco.closePath();
    x.save(), x.clip(arco);
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#141c3a'), g.addColorStop(0.7, '#24305a'), g.addColorStop(1, '#3b3f66');
    x.fillStyle = g, x.fillRect(0, 0, w, h);
    mancha(x, w / 2, h * 0.78, w * 0.7, [255, 190, 110], 0.55), mancha(x, w / 2, h * 0.8, w * 0.28, [255, 235, 190], 0.7);
    x.fillStyle = '#fff3d2', x.beginPath(), x.ellipse(w / 2, h * 0.76, 3, 6, 0, 0, 7), x.fill(); // la llama
    x.fillStyle = '#e8d6a8', x.fillRect(w / 2 - 3, h * 0.8, 6, 16);
    x.strokeStyle = 'rgba(12,14,28,0.85)', x.lineWidth = 3; // plomos
    x.beginPath(), x.moveTo(w / 2, 0), x.lineTo(w / 2, h), x.moveTo(0, h * 0.42), x.lineTo(w, h * 0.42), x.stroke();
    x.restore(), x.strokeStyle = 'rgba(12,14,28,0.9)', x.lineWidth = 3, x.stroke(arco), x.restore();
  }
  // — estandarte: tela azul con ribete de ocre y el caballo —
  {
    const [ox, oy, w, h] = PROP.estandarte; x.save(), x.translate(ox, oy);
    const t = new Path2D(); t.moveTo(4, 4), t.lineTo(w - 4, 4), t.lineTo(w - 4, h - 4), t.lineTo(w / 2, h - 34), t.lineTo(4, h - 4), t.closePath();
    x.save(), x.clip(t);
    const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#2c4a70'), g.addColorStop(0.5, '#3a5f8c'), g.addColorStop(1, '#27425f');
    x.fillStyle = g, x.fillRect(0, 0, w, h);
    pinceladas(x, 112, 90, R, [160, 190, 230], [10, 16, 40], 0.1, [10, 30], [2, 5]);
    x.fillStyle = 'rgba(8,10,26,0.25)', x.beginPath(), x.moveTo(w / 2 - 4, h - 34), x.lineTo(w - 4, h - 4), x.lineTo(w - 4, h), x.lineTo(0, h), x.fill();
    x.restore();
    x.strokeStyle = '#c9a35a', x.lineWidth = 5, x.stroke(t);
    x.save(), x.translate(w / 2 - 36, 36), x.scale(0.72, 0.72), x.fillStyle = '#d6b169', x.fill(caballoSil(x)), x.restore();
    x.fillStyle = '#c9a35a'; for (let k = 0; k < 3; k++) { x.beginPath(), x.arc(w / 2 + (k - 1) * 22, h - 62, 4, 0, 7), x.fill(); }
    x.restore();
  }
  // — placa de piedra con el alfil en relieve (mide 128): luz de arriba a la izquierda —
  {
    const [ox, oy, w] = PROP.placa; x.save(), x.translate(ox, oy);
    x.fillStyle = '#5f6b83', x.beginPath(), x.roundRect(4, 4, w - 8, w - 8, 16), x.fill();
    pinceladas(x, w, 60, R, [200, 210, 235], [16, 20, 40], 0.1, [10, 30], [2, 5]);
    x.strokeStyle = 'rgba(12,14,30,0.7)', x.lineWidth = 3, x.beginPath(), x.roundRect(4, 4, w - 8, w - 8, 16), x.stroke();
    x.save(), x.translate(24, 22), x.scale(0.8, 0.8);
    const s = alfilSil();
    x.translate(2, 2), x.fillStyle = 'rgba(8,10,28,0.55)', x.fill(s), x.translate(-3, -3), x.fillStyle = 'rgba(235,240,255,0.5)', x.fill(s), x.translate(1, 1), x.fillStyle = '#707c96', x.fill(s);
    x.restore(); musgo(x, 30, w - 12, 26, 7, R, 18); x.restore();
  }
  // — caja de madera: tablones horizontales, travesaños en cruz y clavos (se usa en las cuatro caras y la tapa) —
  {
    const [ox, oy, w] = PROP.caja; x.save(), x.translate(ox, oy);
    x.fillStyle = '#6f4a2c', x.fillRect(0, 0, w, w);
    const tw = w / 4;
    for (let t = 0; t < 4; t++) {
      x.fillStyle = rgba(mezcla(hexRgb('#82583a'), hexRgb('#9a7048'), R())), x.fillRect(0, t * tw + 1, w, tw - 2);
      for (let k = 0; k < 10; k++) { x.strokeStyle = rgba(R() < 0.5 ? [40, 24, 12] : [210, 160, 100], 0.22), x.lineWidth = 1 + R() * 1.3, x.beginPath(); const gy = t * tw + 3 + R() * (tw - 6); x.moveTo(R() * w * 0.4, gy), x.lineTo(w * (0.5 + R() * 0.5), gy + (R() - 0.5) * 3), x.stroke(); }
      x.fillStyle = 'rgba(20,12,8,0.75)', x.fillRect(0, t * tw, w, 2);
    }
    x.strokeStyle = '#3b2a1c', x.lineWidth = 9, x.strokeRect(5, 5, w - 10, w - 10);
    x.beginPath(), x.moveTo(8, 8), x.lineTo(w - 8, w - 8), x.moveTo(w - 8, 8), x.lineTo(8, w - 8), x.stroke();
    x.fillStyle = '#9aa0b0'; for (const [cx, cy] of [[10, 10], [w - 10, 10], [10, w - 10], [w - 10, w - 10], [w / 2, w / 2]]) { x.beginPath(), x.arc(cx, cy, 2.6, 0, 7), x.fill(); }
    x.restore();
  }
  // — cera (velas) y hierro (soportes de antorcha, herrajes): dos celdas casi lisas con un poco de pincel —
  {
    x.fillStyle = '#e8dbb2', x.fillRect(0, 288, 64, 64), x.fillStyle = '#3a4054', x.fillRect(64, 288, 64, 64);
    x.save(), x.beginPath(), x.rect(0, 288, 128, 64), x.clip(), x.translate(0, 288);
    pinceladas(x, 64, 40, R, [255, 250, 230], [120, 100, 70], 0.12, [6, 20], [2, 4]);
    x.restore(), x.save(), x.beginPath(), x.rect(64, 288, 64, 64), x.clip(), x.translate(64, 288);
    pinceladas(x, 64, 40, R, [150, 160, 190], [10, 12, 24], 0.2, [6, 20], [2, 4]);
    x.restore();
  }
  return comoTex(cv, false, true);
}

// ───────── PIGMENTO: grano pintado casi blanco que se multiplica con el color de cada pieza (tile 128, sin costura) ─────────
export function texPigmento(): THREE.CanvasTexture {
  const S = 128, [cv, x] = lienzo(S, S), R = rng(53);
  x.fillStyle = '#eceef2', x.fillRect(0, 0, S, S);
  pinceladas(x, S, 160, R, [255, 255, 255], [120, 128, 150], 0.16, [8, 26], [2, 5], true, 1);
  for (let k = 0; k < 600; k++) { x.fillStyle = rgba(R() < 0.5 ? [255, 255, 255] : [96, 104, 130], 0.1 + R() * 0.1), x.fillRect(R() * S, R() * S, 1, 1); }
  return comoTex(cv, true, true);
}

// ───────── LLAMA: halo cálido con la llama pintada adentro (sprite aditivo de las antorchas y velas) ─────────
export function texLlama(): THREE.CanvasTexture {
  const S = 128, [cv, x] = lienzo(S, S);
  mancha(x, S / 2, S * 0.52, S * 0.5, [255, 170, 84], 0.55);
  mancha(x, S / 2, S * 0.56, S * 0.26, [255, 214, 140], 0.7);
  const g = x.createLinearGradient(0, S * 0.3, 0, S * 0.75); g.addColorStop(0, '#fff2c8'), g.addColorStop(1, '#ffb255');
  x.fillStyle = g, x.beginPath(), x.moveTo(S / 2, S * 0.26), x.bezierCurveTo(S * 0.7, S * 0.5, S * 0.68, S * 0.68, S / 2, S * 0.72), x.bezierCurveTo(S * 0.32, S * 0.68, S * 0.3, S * 0.5, S / 2, S * 0.26), x.fill();
  x.fillStyle = '#fffaf0', x.beginPath(), x.ellipse(S / 2, S * 0.6, S * 0.05, S * 0.09, 0, 0, 7), x.fill();
  return comoTex(cv, false, false);
}
