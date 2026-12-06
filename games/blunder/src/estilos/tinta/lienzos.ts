// «Tinta»: las texturas se pintan a mano en Canvas 2D (sin archivos): piso de losas, muro de bloques de gouache, estratos de
// la losa, fondo de papel oscuro, tela de los estandartes y papel del velo. Todo con una semilla fija: la misma imagen siempre.
import * as THREE from 'three';

export function rng(seed: number) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
type R = () => number;
const lienzo = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w, c.height = h; return c; };
const rgb = (r: number, g: number, b: number, a = 1) => `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;
const clamp = (v: number, a = 0, b = 255) => Math.max(a, Math.min(b, v));
// '#rrggbb' → [r, g, b]
const hex = (h: number): [number, number, number] => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const jit = (c: [number, number, number], R: R, k: number): [number, number, number] => { const d = (R() - 0.5) * 2 * k; return [clamp(c[0] + d), clamp(c[1] + d * 0.9), clamp(c[2] + d * 1.1)]; };

// Una línea a pulso: segmentos cortos con ancho que cambia y un temblor perpendicular (se afina en las puntas)
function trazo(x: CanvasRenderingContext2D, R: R, x0: number, y0: number, x1: number, y1: number, ancho: number, color: string, tiembla = 0.9, afinar = true) {
  const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 14)), dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, px = -dy / l, py = dx / l;
  x.strokeStyle = color, x.lineCap = 'round';
  let ax = x0, ay = y0;
  for (let i = 1; i <= n; i++) {
    const t = i / n, o = i === n ? 0 : (R() - 0.5) * 2 * tiembla;
    const bx = x0 + dx * t + px * o, by = y0 + dy * t + py * o;
    x.lineWidth = ancho * (afinar ? 0.55 + 0.9 * Math.sin(Math.PI * t) * (0.7 + 0.3 * R()) : 1);
    x.beginPath(), x.moveTo(ax, ay), x.lineTo(bx, by), x.stroke();
    ax = bx, ay = by;
  }
}

// ---------------------------------------------------------------------------------------------------------- piso
// La sala entera (24 × 16 m) en un lienzo: losas de 2 m alternando de valor, pinceladas secas, junta de tinta a pulso con un
// bisel claro, grietas y polvo. Valores CALMOS (el piso lleva los avisos): casi sin contraste interno, la junta lo ordena.
export function pisoCanvas(esc = 1): HTMLCanvasElement {
  const cw = Math.round(1152 * esc), ch = Math.round(768 * esc), pm = cw / 24, T = 2 * pm;
  const c = lienzo(cw, ch), x = c.getContext('2d')!, R = rng(7);
  const A = hex(0x5d587c), B = hex(0x544f75);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) {
    const base = jit((i + j) % 2 ? B : A, R, 5), x0 = i * T, y0 = j * T;
    x.fillStyle = rgb(...base), x.fillRect(x0, y0, T, T);
    // pinceladas secas (diagonales cortas, apenas más claras o más oscuras)
    for (let k = 0; k < 34; k++) {
      const px = x0 + R() * T, py = y0 + R() * T, a = -0.7 + R() * 0.5, l = (8 + R() * 30) * esc, cl = R() < 0.5 ? [255, 240, 225] : [12, 8, 40];
      trazo(x, R, px, py, px + Math.cos(a) * l, py + Math.sin(a) * l, (2 + R() * 6) * esc, rgb(cl[0], cl[1], cl[2], 0.035 + R() * 0.06), 0.6);
    }
    // desgaste: un charco de luz mate en algunas losas
    if (R() < 0.3) { const g = x.createRadialGradient(x0 + T * (0.3 + R() * 0.4), y0 + T * (0.3 + R() * 0.4), 0, x0 + T / 2, y0 + T / 2, T * 0.55); g.addColorStop(0, 'rgba(255,238,220,.07)'), g.addColorStop(1, 'rgba(255,238,220,0)'); x.fillStyle = g, x.fillRect(x0, y0, T, T); }
    // polvo
    for (let k = 0; k < 26; k++) { x.fillStyle = R() < 0.5 ? 'rgba(255,240,230,.10)' : 'rgba(10,6,36,.13)'; const s = (1 + R() * 1.8) * esc; x.fillRect(x0 + R() * T, y0 + R() * T, s, s); }
    // grieta
    if (R() < 0.16) {
      let gx = x0 + R() * T, gy = y0 + (R() < 0.5 ? 0 : T), a = gy === y0 ? Math.PI / 2 : -Math.PI / 2;
      for (let s = 0; s < 4; s++) { const l = (10 + R() * 16) * esc, nx = gx + Math.cos(a) * l, ny = gy + Math.sin(a) * l; trazo(x, R, gx, gy, nx, ny, 1.5 * esc, 'rgba(20,12,44,.7)', 1.2, false); gx = nx, gy = ny, a += (R() - 0.5) * 1.3; }
    }
  }
  // juntas: tinta a pulso + bisel claro corrido
  const ink = 'rgba(22,14,46,.88)', bis = 'rgba(214,200,236,.20)';
  for (let i = 0; i <= 12; i++) for (let j = 0; j < 8; j++) {
    trazo(x, R, i * T, j * T, i * T, (j + 1) * T, 3.4 * esc, ink, 1.1 * esc, false);
    trazo(x, R, i * T + 2.4 * esc, j * T + 2, i * T + 2.4 * esc, (j + 1) * T - 2, 1.4 * esc, bis, 0.5 * esc, false);
  }
  for (let j = 0; j <= 8; j++) for (let i = 0; i < 12; i++) {
    trazo(x, R, i * T, j * T, (i + 1) * T, j * T, 3.4 * esc, ink, 1.1 * esc, false);
    trazo(x, R, i * T + 2, j * T + 2.4 * esc, (i + 1) * T - 2, j * T + 2.4 * esc, 1.4 * esc, bis, 0.5 * esc, false);
  }
  return c;
}

// ---------------------------------------------------------------------------------------------------------- muro
// 3 × 3 m que repite (4 hileras de bloques a soga y tizón): cada bloque, un gouache: valor propio, pinceladas, luz cálida en
// el canto de arriba, sombra abajo, mellas, musgo en las hileras de abajo, y la junta de tinta
export function muroCanvas(tam = 512): HTMLCanvasElement {
  const c = lienzo(tam, tam), x = c.getContext('2d')!, R = rng(11), hh = tam / 4;
  const pal = [hex(0x76709a), hex(0x6c668f), hex(0x827a9c), hex(0x625c86)];
  x.fillStyle = rgb(30, 22, 58), x.fillRect(0, 0, tam, tam);
  const bloque = (x0: number, y0: number, w: number, h: number) => {
    const col = jit(pal[Math.floor(R() * pal.length)], R, 7), ins = 4;
    x.save(), x.beginPath(), x.roundRect(x0 + ins, y0 + ins, w - ins * 2, h - ins * 2, 9), x.clip();
    x.fillStyle = rgb(...col), x.fillRect(x0, y0, w, h);
    for (let k = 0; k < 34; k++) { // pinceladas casi horizontales
      const px = x0 + R() * w, py = y0 + R() * h, l = 16 + R() * 54, cl = R() < 0.5 ? [255, 236, 214] : [14, 8, 44];
      trazo(x, R, px, py, px + l, py + (R() - 0.5) * 8, 2 + R() * 6, rgb(cl[0], cl[1], cl[2], 0.04 + R() * 0.07), 0.8);
    }
    const g = x.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(255,226,190,.20)'), g.addColorStop(0.18, 'rgba(255,226,190,0)'), g.addColorStop(0.8, 'rgba(10,6,40,0)'), g.addColorStop(1, 'rgba(10,6,40,.34)');
    x.fillStyle = g, x.fillRect(x0, y0, w, h);
    if (y0 > tam * 0.4 && R() < 0.55) { const mg = x.createRadialGradient(x0 + R() * w, y0 + h * 0.95, 0, x0 + w / 2, y0 + h, w * 0.4); mg.addColorStop(0, 'rgba(110,150,86,.55)'), mg.addColorStop(1, 'rgba(110,150,86,0)'); x.fillStyle = mg, x.fillRect(x0, y0, w, h); } // musgo
    for (let k = 0; k < 14; k++) { x.fillStyle = R() < 0.5 ? 'rgba(255,240,226,.12)' : 'rgba(10,6,36,.16)'; const s = 1 + R() * 2.2; x.fillRect(x0 + R() * w, y0 + R() * h, s, s); }
    x.restore();
    // luz en el canto y tinta de junta
    trazo(x, R, x0 + 12, y0 + ins + 2, x0 + w - 14, y0 + ins + 2, 2.4, 'rgba(255,226,186,.34)', 0.6);
    for (const [ax, ay, bx, by] of [[x0, y0, x0 + w, y0], [x0, y0 + h, x0 + w, y0 + h], [x0, y0, x0, y0 + h], [x0 + w, y0, x0 + w, y0 + h]]) trazo(x, R, ax, ay, bx, by, 5, 'rgba(20,12,44,.92)', 1.3, false);
    if (R() < 0.35) { const cx = x0 + R() * w, cy = y0 + R() * h; trazo(x, R, cx, cy, cx + (R() - 0.5) * 36, cy + 12 + R() * 14, 1.6, 'rgba(18,10,40,.65)', 1.2); } // mella
  };
  for (let r = 0; r < 4; r++) {
    const off = (r * 83 + (R() * 40)) % (tam / 3), w = tam / 3;
    for (let k = -1; k < 4; k++) { const x0 = off + k * w; bloque(x0, r * hh, w, hh); if (x0 < 0) bloque(x0 + tam, r * hh, w, hh); else if (x0 + w > tam) bloque(x0 - tam, r * hh, w, hh); }
  }
  return c;
}

// ---------------------------------------------------------------------------------------------------------- fondo
// Lo que rodea a la maqueta: papel negro-violeta con un resplandor frío en el centro, pinceladas secas y polvo de tinta
export function fondoCanvas(): HTMLCanvasElement {
  const w = 768, h = 512, c = lienzo(w, h), x = c.getContext('2d')!, R = rng(23);
  const g = x.createRadialGradient(w * 0.5, h * 0.46, 0, w * 0.5, h * 0.5, w * 0.62);
  g.addColorStop(0, '#2a2050'), g.addColorStop(0.45, '#150f33'), g.addColorStop(1, '#07040f');
  x.fillStyle = g, x.fillRect(0, 0, w, h);
  for (let k = 0; k < 200; k++) {
    const px = R() * w, py = R() * h, a = (R() - 0.5) * 0.5, l = 30 + R() * 130, cl = R() < 0.6 ? [150, 130, 230] : [255, 190, 140];
    trazo(x, R, px, py, px + Math.cos(a) * l, py + Math.sin(a) * l * 0.4, 3 + R() * 10, rgb(cl[0], cl[1], cl[2], 0.012 + R() * 0.025), 2);
  }
  for (let k = 0; k < 320; k++) { x.fillStyle = rgb(210, 190, 255, 0.04 + R() * 0.12); const s = 0.8 + R() * 1.8; x.fillRect(R() * w, R() * h, s, s); }
  return c;
}

// El papel del velo (multiply): fibras, manchas y una tintura cálida; casi blanco para no ensuciar los avisos
export function papelUrl(): string {
  const n = 256, c = lienzo(n, n), x = c.getContext('2d')!, R = rng(5);
  x.fillStyle = 'rgb(247,242,232)', x.fillRect(0, 0, n, n);
  for (let k = 0; k < 160; k++) { const px = R() * n, py = R() * n, a = R() * Math.PI, l = 6 + R() * 26; trazo(x, R, px, py, px + Math.cos(a) * l, py + Math.sin(a) * l, 0.7, rgb(80, 60, 50, 0.05 + R() * 0.06), 0.8, false); }
  for (let k = 0; k < 18; k++) { const g = x.createRadialGradient(R() * n, R() * n, 0, R() * n, R() * n, 30 + R() * 50); const px = R() * n, py = R() * n; const gg = x.createRadialGradient(px, py, 0, px, py, 30 + R() * 50); gg.addColorStop(0, 'rgba(120,96,72,.05)'), gg.addColorStop(1, 'rgba(120,96,72,0)'); void g; x.fillStyle = gg, x.fillRect(0, 0, n, n); }
  for (let k = 0; k < 520; k++) { x.fillStyle = rgb(60, 40, 40, 0.05 + R() * 0.1); x.fillRect(R() * n, R() * n, 1, 1); }
  return c.toDataURL('image/png');
}

// Ruido de papel (R: manchas gruesas, G: fibra fina) para romper los trazos y ensuciar el color plano
export function ruidoTex(): THREE.DataTexture {
  const n = 128, d = new Uint8Array(n * n * 4), R = rng(99), g1 = new Float32Array(n * n), g2 = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) g1[i] = R(), g2[i] = R();
  const blur = (a: Float32Array, r: number) => { const o = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let xx = 0; xx < n; xx++) { let s = 0, k = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) s += a[((y + dy + n) % n) * n + ((xx + dx + n) % n)], k++; o[y * n + xx] = s / k; } return o; };
  const b1 = blur(blur(g1, 3), 2), b2 = blur(g2, 1);
  const norm = (a: Float32Array) => { let lo = 1, hi = 0; for (const v of a) lo = Math.min(lo, v), hi = Math.max(hi, v); return a.map(v => (v - lo) / (hi - lo || 1)); };
  const n1 = norm(b1), n2 = norm(b2);
  for (let i = 0; i < n * n; i++) d[i * 4] = Math.round(n1[i] * 255), d[i * 4 + 1] = Math.round(n2[i] * 255), d[i * 4 + 2] = Math.round(g2[i] * 255), d[i * 4 + 3] = 255;
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping, t.magFilter = t.minFilter = THREE.LinearFilter, t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------------------------------------- decoración
// Atlas 256×256: a la izquierda el estandarte (paño violeta con el peón de ajedrez en hueso, ruedo en V), a la derecha el
// relieve de piedra de la pieza (el ajedrez asoma en un detalle: DD-03)
export function atlasDeco(): THREE.CanvasTexture {
  const c = lienzo(256, 256), x = c.getContext('2d')!, R = rng(31);
  // estandarte (0..120 × 0..256)
  x.save(), x.beginPath(), x.moveTo(6, 4), x.lineTo(114, 4), x.lineTo(114, 232), x.lineTo(60, 252), x.lineTo(6, 232), x.closePath(), x.clip();
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#3d2a64'), g.addColorStop(1, '#2a1b4a');
  x.fillStyle = g, x.fillRect(0, 0, 128, 256);
  for (let k = 0; k < 60; k++) { const px = R() * 128, py = R() * 256; trazo(x, R, px, py, px + (R() - 0.5) * 8, py + 20 + R() * 40, 2 + R() * 3, rgb(255, 220, 255, 0.03 + R() * 0.04), 0.6); }
  x.restore();
  x.strokeStyle = '#150c24', x.lineWidth = 5, x.beginPath(), x.moveTo(6, 4), x.lineTo(114, 4), x.lineTo(114, 232), x.lineTo(60, 252), x.lineTo(6, 232), x.closePath(), x.stroke();
  x.strokeStyle = 'rgba(224,200,160,.7)', x.lineWidth = 2.5, x.beginPath(), x.moveTo(16, 16), x.lineTo(104, 16), x.lineTo(104, 220), x.lineTo(60, 236), x.lineTo(16, 220), x.closePath(), x.stroke();
  const peon = (cx: number, cy: number, s: number, fill: string, lw: number) => {
    x.fillStyle = fill, x.strokeStyle = '#150c24', x.lineWidth = lw;
    x.beginPath(), x.arc(cx, cy - 26 * s, 13 * s, 0, 6.3), x.fill(), x.stroke();
    x.beginPath(), x.moveTo(cx - 9 * s, cy - 14 * s), x.quadraticCurveTo(cx - 6 * s, cy + 8 * s, cx - 26 * s, cy + 30 * s), x.lineTo(cx + 26 * s, cy + 30 * s), x.quadraticCurveTo(cx + 6 * s, cy + 8 * s, cx + 9 * s, cy - 14 * s), x.closePath(), x.fill(), x.stroke();
    x.beginPath(), x.roundRect(cx - 24 * s, cy + 30 * s, 48 * s, 10 * s, 4), x.fill(), x.stroke();
  };
  peon(60, 112, 1.35, '#e2d4b2', 3.2);
  // relieve (128..256 × 0..256): losa de piedra con la silueta del caballo tallada, sombra hacia abajo-derecha
  x.save(), x.translate(128, 0);
  x.fillStyle = '#6a6489', x.fillRect(8, 40, 112, 176);
  for (let k = 0; k < 70; k++) { const px = 8 + R() * 112, py = 40 + R() * 176; trazo(x, R, px, py, px + 10 + R() * 30, py + (R() - 0.5) * 6, 2 + R() * 5, rgb(...(R() < 0.5 ? [255, 236, 214] : [14, 8, 44]) as [number, number, number], 0.05 + R() * 0.07), 0.6); }
  x.strokeStyle = '#150c24', x.lineWidth = 6, x.strokeRect(8, 40, 112, 176);
  const cab = (dx: number, dy: number, fill: string) => { x.fillStyle = fill, x.beginPath(), x.moveTo(40 + dx, 190 + dy), x.quadraticCurveTo(46 + dx, 140 + dy, 58 + dx, 112 + dy), x.quadraticCurveTo(50 + dx, 96 + dy, 62 + dx, 78 + dy), x.lineTo(66 + dx, 66 + dy), x.lineTo(74 + dx, 76 + dy), x.quadraticCurveTo(96 + dx, 84 + dy, 98 + dx, 112 + dy), x.lineTo(84 + dx, 118 + dy), x.quadraticCurveTo(82 + dx, 108 + dy, 74 + dx, 108 + dy), x.quadraticCurveTo(80 + dx, 140 + dy, 90 + dx, 190 + dy), x.closePath(), x.fill(); };
  cab(4, 4, 'rgba(12,8,36,.55)'), cab(0, 0, '#4e4870');
  x.strokeStyle = 'rgba(224,206,170,.55)', x.lineWidth = 2, x.beginPath(), x.moveTo(62, 80), x.lineTo(66, 68), x.stroke();
  x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace, t.anisotropy = 4;
  return t;
}

// Halo de las antorchas: un resplandor ámbar que se apaga en escalones suaves (se suma encima de la escena)
export function haloTex(): THREE.CanvasTexture {
  const c = lienzo(128, 128), x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,214,150,1)'), g.addColorStop(0.18, 'rgba(255,168,84,.62)'), g.addColorStop(0.5, 'rgba(255,120,50,.16)'), g.addColorStop(1, 'rgba(255,100,40,0)');
  x.fillStyle = g, x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Bruma bajo la maqueta: una mancha ovalada de niebla fría con pinceladas; el borde se desvanece
export function brumaTex(): THREE.CanvasTexture {
  const c = lienzo(256, 256), x = c.getContext('2d')!, R = rng(41);
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(118,104,196,.9)'), g.addColorStop(0.55, 'rgba(78,64,150,.45)'), g.addColorStop(1, 'rgba(50,40,110,0)');
  x.fillStyle = g, x.fillRect(0, 0, 256, 256);
  x.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < 46; k++) { const px = R() * 256, py = R() * 256, a = R() * 6.3, l = 20 + R() * 60; trazo(x, R, px, py, px + Math.cos(a) * l, py + Math.sin(a) * l * 0.5, 6 + R() * 16, rgb(0, 0, 0, 0.1 + R() * 0.16), 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
