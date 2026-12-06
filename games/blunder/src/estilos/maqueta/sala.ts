// La sala de «maqueta»: un cuarto de sanatorio como diorama low-poly flotando en el vacío. Losas teal apagadas en damero
// con cruces pintadas, un charco de sangre carmesí apagado, muros de atrás altos con ventanales (por ahí entra la luz
// fría), muros de adelante cortados, utilería de facetas lisas pegada a los muros de atrás y pilares bajos.
// 4 mallas en total: piso (textura), estática (muros + utilería + losa, colores por cara), brillos (ventanas) y pilares.
// REGLA DE LEGIBILIDAD: ninguna pieza de utilería está delante del piso jugable (el muro de adelante es bajo y la utilería
// vive solo en los muros N y O, de espaldas a la cámara), así no tapa avisos; el piso es de valores muy parecidos entre sí
// y mucho más oscuros que los calcos de señal.
import * as THREE from 'three';
import { W, H, PILLARS } from '../../sim/arena.ts';
import type { View } from '../../render.ts';
import { Fusion, hsl, type RGB } from './geo.ts';

// Paleta con roles (hsl en grados / 0–1): PIEDRA (losas y muros), LUZ (borde y ventanas), SANGRE, UTILERÍA
export const PAL = {
  vacio: 0x02080a,
  losaA: 'hsl(177 34% 18%)', losaB: 'hsl(176 30% 23.5%)', junta: 'hsl(182 38% 10.5%)', cruz: 'hsl(186 50% 5.5%)',
  luzPiso: 'hsla(178 55% 72% / 0.11)',
  sangre: ['hsl(346 42% 20%)', 'hsl(346 40% 16%)', 'hsl(349 36% 23%)'],
};
const C = {
  muroAlto: hsl(189, 0.3, 0.3), panel: hsl(186, 0.32, 0.25), moldura: hsl(182, 0.28, 0.45), zocalo: hsl(192, 0.3, 0.12), cima: hsl(180, 0.3, 0.5),
  frente: hsl(189, 0.3, 0.16), frenteCima: hsl(182, 0.26, 0.36),
  losaBorde: hsl(182, 0.16, 0.36), losaMedia: hsl(190, 0.26, 0.16), losaFondo: hsl(192, 0.3, 0.07),
  armario: hsl(180, 0.24, 0.34), puerta: hsl(178, 0.22, 0.4), vidrio: hsl(198, 0.4, 0.13), tirador: hsl(180, 0.14, 0.62),
  acero: hsl(190, 0.1, 0.4), colchon: hsl(206, 0.26, 0.4), almohada: hsl(186, 0.12, 0.62), sabana: hsl(192, 0.2, 0.5),
  silla: hsl(186, 0.16, 0.36), cubo: hsl(190, 0.12, 0.32), carrito: hsl(180, 0.14, 0.5),
  marco: hsl(190, 0.3, 0.1), ventana: hsl(176, 0.34, 0.5), lampara: hsl(172, 0.3, 0.66), rejilla: hsl(190, 0.16, 0.2),
  pilar: hsl(190, 0.22, 0.21), pilarBase: hsl(190, 0.24, 0.14), pilarCima: hsl(182, 0.24, 0.33), emblema: hsl(180, 0.3, 0.34), led: hsl(176, 0.5, 0.5),
};

// Textura del piso: 1 m por losa, 32 px por metro (768 × 512). Origen (0,0) de la imagen = esquina norte-oeste.
function pintarPiso(): THREE.CanvasTexture {
  const PX = 32, cv = document.createElement('canvas');
  cv.width = W * PX, cv.height = H * PX;
  const x = cv.getContext('2d')!;
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const par = (i + j) % 2;
    x.fillStyle = (par ? PAL.losaA : PAL.losaB).replace(/hsl\((\d+) ([\d.]+)% ([\d.]+)%\)/, (_, h, s, l) => `hsl(${+h + (rnd() - 0.5) * 4} ${s}% ${+l + (rnd() - 0.5) * 1.1}%)`);
    x.fillRect(i * PX, j * PX, PX, PX);
  }
  x.strokeStyle = PAL.junta, x.lineWidth = 1.5;
  x.beginPath();
  for (let i = 0; i <= W; i++) x.moveTo(i * PX, 0), x.lineTo(i * PX, H * PX);
  for (let j = 0; j <= H; j++) x.moveTo(0, j * PX), x.lineTo(W * PX, j * PX);
  x.stroke();
  // La luz fría que entra por los ventanales del muro oeste: un paralelogramo tenue sobre las losas (el piso casi no cambia de valor)
  for (const zc of VENT_Z) {
    const g = x.createLinearGradient(0.15 * PX, 0, 3.8 * PX, 0);
    g.addColorStop(0, PAL.luzPiso), g.addColorStop(1, 'hsla(178 45% 72% / 0)');
    x.fillStyle = g, x.beginPath();
    x.moveTo(0.15 * PX, (zc - 0.85) * PX), x.lineTo(0.15 * PX, (zc + 0.85) * PX), x.lineTo(3.8 * PX, (zc + 0.85 - 1.5) * PX), x.lineTo(3.8 * PX, (zc - 0.85 - 1.5) * PX);
    x.closePath(), x.fill();
  }
  // Cruces pintadas (más oscuras que las losas, nunca claras: no se confunden con un calco BLANCO)
  x.fillStyle = PAL.cruz;
  for (let j = 2; j < H; j += 4) for (let i = 2; i < W; i += 4) {
    if (PILLARS.some(b => i > b.x0 - 0.4 && i < b.x1 + 0.4 && j > b.y0 - 0.4 && j < b.y1 + 0.4)) continue;
    x.fillRect(i * PX - 9, j * PX - 1.5, 18, 3), x.fillRect(i * PX - 1.5, j * PX - 9, 3, 18);
  }
  // Charco de sangre: facetas (triángulos con dos o tres tonos) y salpicaduras; carmesí oscuro y apagado, lejos del ROJO de señal
  const blood = (cx: number, cy: number, R: number) => {
    const n = 13, pts: [number, number][] = [];
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, r = R * (0.55 + rnd() * 0.6); pts.push([cx + Math.cos(a) * r * 1.15, cy + Math.sin(a) * r * 0.9]); }
    for (let k = 0; k < n; k++) {
      const a = pts[k], b = pts[(k + 1) % n];
      x.fillStyle = PAL.sangre[(k + (rnd() * 2 | 0)) % 3], x.beginPath(), x.moveTo(cx, cy), x.lineTo(a[0], a[1]), x.lineTo(b[0], b[1]), x.closePath(), x.fill();
    }
    for (let k = 0; k < 9; k++) { // gotas
      const a = rnd() * Math.PI * 2, d = R * (1.1 + rnd() * 1.5), r = 2 + rnd() * 4;
      x.fillStyle = PAL.sangre[k % 3], x.beginPath();
      for (let q = 0; q < 4; q++) { const t = q / 4 * Math.PI * 2 + rnd(); x.lineTo(cx + Math.cos(a) * d + Math.cos(t) * r, cy + Math.sin(a) * d * 0.8 + Math.sin(t) * r); }
      x.closePath(), x.fill();
    }
  };
  blood(21.3 * PX, 12.6 * PX, 1.15 * PX);
  blood(20.4 * PX, 14.5 * PX, 0.4 * PX);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace, t.anisotropy = 4;
  return t;
}
const VENT_Z = [4.4, 9.6, 14.2]; // centros (z) de los ventanales del muro oeste

// ---- Utilería (marco local: x a lo largo del muro, z hacia adentro del cuarto, origen en el muro) ----
function armario(f: Fusion, x: number, ancho = 1.3, alto = 2.2) {
  const p = 0.5;
  f.caja(x, 0, p / 2, ancho, alto, p, C.armario, 1.5);
  const w2 = ancho / 2 - 0.06;
  for (const s of [-1, 1]) {
    f.caja(x + s * w2 / 2 * 1.02, 0.12, p + 0.015, w2 - 0.03, alto - 0.28, 0.03, C.puerta, 1.3);
    f.caja(x + s * w2 / 2 * 1.02, alto * 0.52, p + 0.032, w2 - 0.22, alto * 0.38, 0.012, C.vidrio, 1);
    f.caja(x - s * 0.06, alto * 0.45, p + 0.04, 0.04, 0.3, 0.03, C.tirador, 1);
  }
}
function camilla(f: Fusion, x: number) {
  const L = 1.9, D = 0.58;
  for (const s of [-1, 1]) f.caja(x + s * (L / 2 - 0.1), 0, D / 2, 0.07, 0.3, D - 0.06, C.acero, 1.4); // patas en H
  f.caja(x, 0.28, D / 2, L, 0.06, D, C.acero, 1.4);
  f.caja(x, 0.34, D / 2, L - 0.08, 0.14, D - 0.08, C.colchon, 1.5);
  f.caja(x - L / 2 + 0.38, 0.48, D / 2, 0.5, 0.1, D - 0.18, C.almohada, 1.5);
  f.caja(x + 0.28, 0.48, D / 2, L - 0.95, 0.06, D - 0.1, C.sabana, 1.5);
  f.caja(x, 0.5, D - 0.04, L - 0.5, 0.05, 0.04, C.acero, 1.5); // barandilla (la que mira a la cámara)
  for (const s of [-1, 1]) f.caja(x + s * (L / 2 - 0.4), 0.48, D - 0.04, 0.04, 0.25, 0.04, C.acero, 1.2);
}
function silla(f: Fusion, x: number) {
  f.caja(x, 0.42, 0.3, 0.46, 0.06, 0.46, C.silla, 1.5);
  f.caja(x, 0.48, 0.07, 0.46, 0.5, 0.05, C.silla, 1.3);
  for (const sx of [-1, 1]) for (const sz of [0.1, 0.5]) f.caja(x + sx * 0.19, 0, sz, 0.05, 0.42, 0.05, C.acero, 1);
}
function cubo(f: Fusion, x: number, z = 0.3) { f.prisma(x, 0, z, 0.2, 0.46, 7, C.cubo, 1.6); }
function carrito(f: Fusion, x: number) {
  f.caja(x, 0.76, 0.3, 0.9, 0.05, 0.5, C.carrito, 1.5);
  f.caja(x, 0.28, 0.3, 0.9, 0.04, 0.5, C.acero, 1.5);
  for (const sx of [-1, 1]) for (const sz of [0.08, 0.52]) f.caja(x + sx * 0.4, 0, sz, 0.04, 0.78, 0.04, C.acero, 1);
  f.caja(x - 0.2, 0.81, 0.3, 0.26, 0.14, 0.22, C.puerta, 1.5);
}
function gotero(f: Fusion, x: number) {
  f.prisma(x, 0, 0.35, 0.025, 1.9, 4, C.acero, 1);
  f.prisma(x, 0, 0.35, 0.22, 0.05, 5, C.acero, 1.2);
  f.caja(x + 0.12, 1.45, 0.35, 0.14, 0.26, 0.08, C.almohada, 1.5);
}

export function salaMaqueta(v: View): { update?(t: number, dt: number): void } {
  const mLamb = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const root = v.root;

  // --- Piso ---
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: pintarPiso() }));
  piso.position.set(W / 2, 0, H / 2), piso.receiveShadow = true;
  root.add(piso);

  // --- Estática: losa, muros, utilería ---
  const f = new Fusion(0.05, 11);
  const HM = 2.7, T = 0.5;
  // La losa: borde claro (luz de borde) y degradé hacia el negro: la maqueta flota
  f.bloque(-T, -0.19, -T, W + T, -0.02, H + T, C.losaBorde, 1.2);
  f.bloque(-T, -0.62, -T, W + T, -0.19, H + T, C.losaMedia, 1.2);
  f.bloque(-T, -1.4, -T, W + T, -0.62, H + T, C.losaFondo, 1.2);
  // Muros de atrás (norte y oeste), altos: zócalo oscuro, panel, moldura clara, pared, cima clara
  const muroN = (x0: number, x1: number) => {
    f.bloque(x0, 0, -T, x1, 0.14, 0.06, C.zocalo, 1);
    f.bloque(x0, 0.14, -T, x1, 1.05, 0.03, C.panel, 1);
    f.bloque(x0, 1.05, -T, x1, 1.13, 0.06, C.moldura, 1.3);
    f.bloque(x0, 1.13, -T, x1, HM, 0, C.muroAlto, 1);
    f.bloque(x0, HM, -T - 0.04, x1, HM + 0.1, 0.04, C.cima, 1.2);
  };
  muroN(-T, W + T);
  const muroO = (z0: number, z1: number) => {
    f.bloque(-T, 0, z0, 0.06, 0.14, z1, C.zocalo, 1);
    f.bloque(-T, 0.14, z0, 0.03, 1.05, z1, C.panel, 1);
    f.bloque(-T, 1.05, z0, 0.06, 1.13, z1, C.moldura, 1.3);
    f.bloque(-T, 1.13, z0, 0, HM, z1, C.muroAlto, 1);
    f.bloque(-T - 0.04, HM, z0, 0.04, HM + 0.1, z1, C.cima, 1.2);
  };
  muroO(0, H + T);
  // Muros de adelante (sur y este): cortados, bajos, con la cara de la sección bien clara
  f.bloque(-T, 0, H, W + T, 0.34, H + T, C.frente, 1), f.bloque(-T, 0.34, H, W + T, 0.42, H + T, C.frenteCima, 1.25);
  f.bloque(W, 0, 0, W + T, 0.34, H, C.frente, 1), f.bloque(W, 0.34, 0, W + T, 0.42, H, C.frenteCima, 1.25);
  // Marcos de los ventanales (O) y detalles del muro N
  for (const zc of VENT_Z) {
    f.bloque(0, 1.3, zc - 0.85, 0.06, 1.38, zc + 0.85, C.marco, 1), f.bloque(0, 2.32, zc - 0.85, 0.06, 2.4, zc + 0.85, C.marco, 1);
    f.bloque(0, 1.38, zc - 0.85, 0.06, 2.32, zc - 0.77, C.marco, 1), f.bloque(0, 1.38, zc + 0.77, 0.06, 2.32, zc + 0.85, C.marco, 1);
    f.bloque(0, 1.38, zc - 0.04, 0.06, 2.32, zc + 0.04, C.marco, 1);
  }
  f.prisma(11.6, 1.45, 0.02, 0.4, 0.05, 8, C.rejilla, 1);        // rejilla de ventilación (N)
  for (const dx of [-0.2, -0.07, 0.07, 0.2]) f.caja(11.6 + dx, 1.12, 0.07, 0.03, 0.66, 0.05, C.marco, 1);
  // Utilería: solo pegada a los muros de atrás. Norte (marco local = mundo, z hacia adentro)
  f.en(0, 0, 0, () => {
    armario(f, 2.5), silla(f, 4.3), camilla(f, 7.3), cubo(f, 9.6), gotero(f, 10.3), camilla(f, 14.9), armario(f, 19.7, 1.3, 2.2), carrito(f, 22.4);
  });
  // Oeste: el marco local gira π/2 (x local → norte, z local → este); origen en (0, z)
  f.en(0, 0, Math.PI / 2, () => {
    // en este marco, la posición local x equivale a «−z mundo»: se invierte para pensar en z
    const z = (zz: number) => -zz;
    armario(f, z(2.4)), camilla(f, z(6.6)), silla(f, z(9.1)), camilla(f, z(12.0)), cubo(f, z(14.1)), cubo(f, z(15.1), 0.55);
  });
  const estatica = new THREE.Mesh(f.build(), mLamb);
  estatica.castShadow = estatica.receiveShadow = true;
  root.add(estatica);

  // --- Brillos: los ventanales (de ahí viene la luz fría) y las lámparas del muro N; sin luz de verdad ---
  const g = new Fusion(0.04, 23), mBasic = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const zc of VENT_Z) g.quad([0.012, 1.38, zc + 0.77], [0.012, 1.38, zc - 0.77], [0.012, 2.32, zc - 0.77], [0.012, 2.32, zc + 0.77], C.ventana, 0.03);
  for (const x0 of [4.6, 15.8]) g.caja(x0, 2.35, 0.1, 2.0, 0.07, 0.1, C.lampara, 1);
  g.bloque(0.06, 0.145, 0.06, W, 0.2, 0.085, C.led, 1, 0b00011); // tira de LED al pie del muro N (cara +z)
  g.bloque(0.06, 0.145, 0.06, 0.085, 0.2, H, C.led, 1, 0b01001); // ... y del muro O (cara +x)
  root.add(new THREE.Mesh(g.build(), mBasic));

  // --- Pilares (colisión de la sim): columnas bajas y anchas con zócalo y capitel, un solo mesh marcado como pilar ---
  const p = new Fusion(0.05, 31);
  for (const b of PILLARS) {
    p.bloque(b.x0 - 0.07, 0, b.y0 - 0.07, b.x1 + 0.07, 0.16, b.y1 + 0.07, C.pilarBase, 1.2);
    p.bloque(b.x0, 0.16, b.y0, b.x1, 1.36, b.y1, C.pilar, 1);
    p.bloque(b.x0 - 0.05, 1.36, b.y0 - 0.05, b.x1 + 0.05, 1.5, b.y1 + 0.05, C.pilarCima, 1.35);
    // Cruz de clínica sobre las dos caras que miran a la cámara (+z y +x), en relieve bajo
    const cx = (b.x0 + b.x1) / 2, cz = (b.y0 + b.y1) / 2;
    p.caja(cx, 0.52, b.y1 + 0.008, 0.14, 0.62, 0.016, C.emblema, 1), p.caja(cx, 0.75, b.y1 + 0.008, 0.52, 0.16, 0.016, C.emblema, 1);
    p.caja(b.x1 + 0.008, 0.52, cz, 0.016, 0.62, 0.14, C.emblema, 1), p.caja(b.x1 + 0.008, 0.75, cz, 0.016, 0.16, 0.52, C.emblema, 1);
  }
  const pilares = new THREE.Mesh(p.build(), mLamb);
  pilares.castShadow = pilares.receiveShadow = true, pilares.userData.pilar = true;
  root.add(pilares);
  // Lo único que se anima: los fluorescentes y los LED parpadean cada tanto (un doble parpadeo); sale gratis (solo cambia un color)
  let ult = -1;
  return {
    update(t: number) {
      const sec = t / 60, c = sec % 9.3;
      const k = (c < 0.06 ? 0.4 : c < 0.12 ? 1 : c < 0.19 ? 0.55 : 1) * (0.96 + 0.04 * Math.sin(sec * 1.7));
      if (Math.abs(k - ult) > 0.004) mBasic.color.setScalar(k), ult = k;
    },
  };
}
