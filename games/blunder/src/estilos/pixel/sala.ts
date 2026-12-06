// La sala del Templo pixel: la misma maqueta de 24 × 16 m (muros de atrás altos, de adelante bajos, cuatro pilares) vestida de
// templo oscuro: losas con textura fina de píxeles, muros de bloques, repisas y cimas con vasijas y calaveras de relleno,
// candeleros de pared que dibujan charcos cálidos, un relieve de bronce con una silueta de alfil (DD-03: el ajedrez asoma,
// no disfraza). NADA va sobre el piso jugable: un objeto ahí taparía los calcos de aviso (los props viven en los muros).
import * as THREE from 'three';
import type { View } from '../../render.ts';
import { W, H, PILLARS } from '../../sim/arena.ts';
import { toon, lienzo, azar } from './materiales.ts';

const MUROS = 2.4, BAJO = 0.35, GROSOR = 0.5;
const CANDELEROS: [number, number, number, number][] = [[4, 0.3, 0, 1], [W - 4, 0.3, 0, 1], [0.3, H / 2, 1, 0]];   // x, z, hacia dónde mira (normal en x, en z)

// Lo que comparten luces(), sala() y el cuadro: luces vivas y llamas
export const E = { braseros: [] as THREE.PointLight[], heroe: null as THREE.PointLight | null, llamas: [] as THREE.Object3D[], t: 0 };

export function luces(v: View) {
  const s = v.scene;
  s.add(new THREE.HemisphereLight(0x5c66bc, 0x1c1030, 1.9));            // el cielo frío: azul-violeta
  v.sun.color.set(0x8890ff), v.sun.intensity = 1.5, v.sun.castShadow = false; // la luna, sin sombras (barato)
  v.renderer.shadowMap.enabled = false;
  E.braseros = CANDELEROS.map(([x, z, nx, nz]) => {
    const l = new THREE.PointLight(0xff8a3c, 60, 10, 1.7);
    l.position.set(x + nx * 0.7, 1.9, z + nz * 0.7);
    s.add(l);
    return l;
  });
  const h = E.heroe = new THREE.PointLight(0xffb070, 34, 8, 1.8);     // la linterna del héroe: su charco de luz
  h.position.set(W / 2, 3.3, H / 2);
  s.add(h);
}

// ---- Texturas (Canvas 2D, a 32 texeles por metro ≈ 1 píxel interno)
const TX = 32;
const pix = (x: CanvasRenderingContext2D, c: string, px: number, py: number, w = 1, h = 1) => { x.fillStyle = c, x.fillRect(px, py, w, h); };
function elipse(x: CanvasRenderingContext2D, c: string, cx: number, cy: number, rx: number, ry: number) {
  x.fillStyle = c;
  for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - (j / ry) ** 2)); x.fillRect(cx - w, cy + j, w * 2, 1); }
}
const mezcla = (a: number[], b: number[], k: number) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const rgb = (c: number[]) => `rgb(${c[0]},${c[1]},${c[2]})`;

// El piso entero en una textura (24 × 16 m → 768 × 512): dos tonos de losa a damero, juntas, biseles, grietas y salpicado
function texPiso() {
  const r = azar(11);
  return lienzo(W * TX, H * TX, x => {
    const A = [82, 80, 110], B = [70, 68, 100], JUNTA = '#1a1830', CLARO = [100, 98, 130], OSC = [42, 40, 66];
    for (let j = 0; j < H / 2; j++) for (let i = 0; i < W / 2; i++) {
      const base = mezcla((i + j) % 2 ? A : B, [78, 76, 104], r() * 0.3), X = i * 64, Y = j * 64;
      pix(x, rgb(base), X, Y, 64, 64);
      for (let n = 0; n < 46; n++) pix(x, rgb(mezcla(base, r() < 0.5 ? CLARO : OSC, 0.22 + r() * 0.18)), X + 2 + (r() * 60 | 0), Y + 2 + (r() * 60 | 0));
      for (let n = 0; n < 4; n++) { const bx = X + 3 + (r() * 52 | 0), by = Y + 3 + (r() * 52 | 0); pix(x, rgb(mezcla(base, OSC, 0.3)), bx, by, 2 + (r() * 4 | 0), 1 + (r() * 2 | 0)); }
      if (r() < 0.45) { let cx = X + 6 + (r() * 52 | 0), cy = Y + 6 + (r() * 52 | 0); const L = 8 + (r() * 14 | 0); for (let n = 0; n < L; n++) { pix(x, rgb(mezcla(base, OSC, 0.55)), cx, cy); cx += r() < 0.5 ? 1 : 0, cy += r() < 0.5 ? 1 : (r() < 0.5 ? -1 : 0); } }
      pix(x, rgb(mezcla(base, CLARO, 0.45)), X + 1, Y + 1, 62, 1), pix(x, rgb(mezcla(base, CLARO, 0.45)), X + 1, Y + 1, 1, 62);    // bisel de luz arriba-izquierda
      pix(x, rgb(mezcla(base, OSC, 0.5)), X + 2, Y + 62, 61, 1), pix(x, rgb(mezcla(base, OSC, 0.5)), X + 62, Y + 2, 1, 61);        // y de sombra abajo-derecha
      pix(x, JUNTA, X, Y, 64, 1), pix(x, JUNTA, X, Y, 1, 64);
    }
    for (let n = 0; n < 40; n++) { const bx = r() * W * TX | 0, by = r() * H * TX | 0; for (let q = 0; q < 6; q++) pix(x, rgb(mezcla(A, OSC, 0.5)), bx + (r() * 5 | 0), by + (r() * 4 | 0)); }   // escombro suelto
  }, false);
}

// Muro de bloques (4 × 2 m → 128 × 64): hiladas de 0,5 m con bloques de 1 m a tresbolillo
function texMuro(tono = 1) {
  const r = azar(23);
  return lienzo(4 * TX, 2 * TX, x => {
    const TONOS = [[120, 115, 134], [112, 108, 128], [128, 123, 142], [106, 102, 122]].map(c => c.map(v => v * tono)), MORT = '#34303f';
    for (let h = 0; h < 4; h++) for (let b = 0; b < 5; b++) {
      const X = b * 32 - (h % 2 ? 16 : 0), Y = h * 16, base = TONOS[(r() * TONOS.length) | 0];
      pix(x, rgb(base), X, Y, 32, 16);
      for (let n = 0; n < 22; n++) pix(x, rgb(mezcla(base, r() < 0.5 ? [160, 155, 172] : [70, 66, 88], 0.3)), X + 2 + (r() * 28 | 0), Y + 2 + (r() * 12 | 0));
      pix(x, rgb(mezcla(base, [170, 165, 184], 0.5)), X + 1, Y + 1, 30, 1), pix(x, rgb(mezcla(base, [40, 36, 58], 0.55)), X + 1, Y + 14, 30, 1);
      pix(x, MORT, X, Y, 32, 1), pix(x, MORT, X, Y, 1, 16);
      if (r() < 0.2) pix(x, rgb(mezcla(base, [60, 56, 80], 0.5)), X + 5 + (r() * 20 | 0), Y + 4 + (r() * 8 | 0), 3, 2);
    }
  });
}

// El relieve de bronce de la pared de atrás: marco, campo oscuro y la silueta de un alfil en bajorrelieve
function texAltar() {
  return lienzo(96, 64, x => {
    pix(x, '#3a2c20', 0, 0, 96, 64);
    pix(x, '#8a6a38', 1, 1, 94, 62), pix(x, '#5e4a2a', 3, 3, 90, 58), pix(x, '#2e2418', 5, 5, 86, 54);
    pix(x, '#b88c44', 1, 1, 94, 1), pix(x, '#b88c44', 1, 1, 1, 62);
    const cx = 48, c1 = '#b88c44', c2 = '#8a6a38';
    elipse(x, c2, cx + 1, 30, 9, 17), elipse(x, c1, cx, 29, 8, 16);                 // el cuerpo
    pix(x, c1, cx - 14, 50, 28, 4), pix(x, c2, cx - 14, 54, 28, 1), pix(x, c1, cx - 9, 44, 18, 6);  // la base
    pix(x, '#2e2418', cx - 1, 14, 2, 10), pix(x, '#2e2418', cx - 5, 17, 10, 2);     // la cruz de la mitra
    pix(x, c1, cx - 2, 8, 4, 5), pix(x, c2, cx - 3, 12, 6, 1);                      // el pomo
  }, false);
}
function texDamero() {
  return lienzo(16, 16, x => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) pix(x, (i + j) % 2 ? '#8e89a2' : '#5c5874', i * 4, j * 4, 4, 4); });
}

// Caja con UV en metros (la textura es de `tm` × `tv` m): los muros largos repiten el bloque en vez de estirarlo
function caja(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: THREE.Material, tm = 4, tv = 2, off = 0) {
  const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0, g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv as THREE.BufferAttribute;
  const cara = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i;
    uv.setXY(k, uv.getX(k) * cara[f][0] / tm + off, uv.getY(k) * cara[f][1] / tv);
  }
  const o = new THREE.Mesh(g, mat);
  o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return o;
}

export function sala(v: View) {
  const root = v.root;
  // Piso
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), toon({ map: texPiso(), tope: 0.27 }));
  piso.position.set(W / 2, 0, H / 2);
  root.add(piso);
  // La losa de abajo: dos pisos de bloques, el de abajo más oscuro y más angosto (la maqueta se hunde en el negro)
  const tm = texMuro(1), tm2 = texMuro(0.7);
  root.add(caja(-0.5, -0.7, -0.5, W + 0.5, -0.04, H + 0.5, toon({ map: tm, color: 0x9a96b0 }), 4, 2, 0.3));
  root.add(caja(-0.2, -1.4, -0.2, W + 0.2, -0.7, H + 0.2, toon({ map: tm2, color: 0x6a6684 }), 4, 2, 0.1));
  // Muros: atrás (norte y oeste) altos; adelante (sur y este) bajos, cortados para ver adentro
  const mm = toon({ map: tm });
  root.add(caja(-0.5, 0, -0.5, W + 0.5, MUROS, 0, mm), caja(-0.5, 0, 0, 0, MUROS, H + 0.5, mm, 4, 2, 0.5));
  root.add(caja(0, 0, H, W + 0.5, BAJO, H + 0.5, mm, 4, 2, 0.2), caja(W, 0, 0, W + 0.5, BAJO, H, mm, 4, 2, 0.4));
  // Cornisa de damero arriba de cada muro de atrás (el ajedrez asoma en las losas, no en el escenario entero)
  const dam = texDamero();
  root.add(caja(-0.5, MUROS, -0.5, W + 0.5, MUROS + 0.12, 0.0, toon({ map: dam, color: 0xc0bcd0 }), 0.8, 0.8), caja(-0.5, MUROS, 0, 0, MUROS + 0.12, H + 0.5, toon({ map: dam, color: 0xc0bcd0 }), 0.8, 0.8));
  // Pilares (marcados para la vitrina del elenco)
  const mp = toon({ map: tm, color: 0xd0ccdc }), dc = toon({ map: dam, color: 0x9a96b0 });
  for (const b of PILLARS) {
    const col = caja(b.x0, 0, b.y0, b.x1, 2.6, b.y1, mp, 4, 2, b.x0 * 0.37);
    const cap = caja(b.x0 - 0.15, 2.6, b.y0 - 0.15, b.x1 + 0.15, 2.85, b.y1 + 0.15, dc, 0.8, 0.8);
    const base = caja(b.x0 - 0.1, 0, b.y0 - 0.1, b.x1 + 0.1, 0.3, b.y1 + 0.1, mp, 4, 2);
    for (const o of [col, cap, base]) o.userData.pilar = true, root.add(o);
  }
  // Candeleros de pared: ménsula, cuenco y llama (la luz es la PointLight de luces())
  const piedra = toon({ color: 0x4a4658 }), hierro = toon({ color: 0x2c2a3a });
  E.llamas = [];
  for (const [x, z, nx, nz] of CANDELEROS) {
    const g = new THREE.Group();
    g.position.set(x + nx * 0.25, 1.55, z + nz * 0.25);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.3).translate(-nx * 0.14, -0.1, -nz * 0.14), piedra));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.16, 0.26, 8), hierro).translateY(0.2));
    const ext = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 5), new THREE.MeshBasicMaterial({ color: 0xe8a04a })), nuc = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 5), new THREE.MeshBasicMaterial({ color: 0xfff0b0 }));
    ext.position.y = 0.62, nuc.position.y = 0.55;
    g.add(ext, nuc);
    E.llamas.push(ext, nuc);
    root.add(g);
  }
  // El relieve de bronce con el alfil, en la pared de atrás
  const altar = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), toon({ map: texAltar() }));
  altar.position.set(W / 2, 1.3, 0.04);
  root.add(altar);
  const marco = caja(W / 2 - 1.6, 0.2, 0, W / 2 + 1.6, 0.34, 0.5, toon({ color: 0x8a6a38 }));  // el altar: una repisa de bronce
  root.add(marco);
  // Vasijas, calaveras y almenas de relleno, solo en las cimas y repisas de los muros
  rellenar(v, root);
  return {
    update(t: number) {
      const k = Math.floor(t / 6);   // t viene en cuadros de 60 Hz: el parpadeo cambia ~10 veces por segundo, a saltos
      E.llamas.forEach((m, i) => { const h = Math.sin(k * 12.9898 + i * 78.233 + Math.floor(i / 2) * 3.1) * 43758.5453; m.scale.set(1, 0.85 + 0.3 * (h - Math.floor(h)), 1); });
      E.braseros.forEach((l, i) => { const h = Math.sin(k * 4.1 + i * 9.7) * 43758.5453; l.intensity = 60 * (0.9 + 0.2 * (h - Math.floor(h))); });
    },
  };
}

function rellenar(v: View, root: THREE.Object3D) {
  const r = azar(5);
  const pots: [number, number, number, number, number][] = [];   // x, y, z, escala, color
  const CLAY = [0x9a5a48, 0x7a4a44, 0xb0704c, 0x5a4a58, 0x6a6a7a, 0x8a6a52];
  const calaveras: [number, number, number][] = [];
  const merl: [number, number, number][] = [];
  // Cimas de los muros de atrás: almenas y vasijas, alternadas
  for (let x = 0.7, i = 0; x < W - 0.4; x += 1.1 + r() * 0.7, i++) { if (i % 2) pots.push([x, MUROS + 0.12, -0.25, 0.8 + r() * 0.5, (r() * CLAY.length) | 0]); else merl.push([x, MUROS + 0.12, -0.25]); }
  for (let z = 0.9, i = 0; z < H - 0.4; z += 1.1 + r() * 0.7, i++) { if (i % 2) pots.push([-0.25, MUROS + 0.12, z, 0.8 + r() * 0.5, (r() * CLAY.length) | 0]); else merl.push([-0.25, MUROS + 0.12, z]); }
  // Repisas en la cara de adentro de los muros de atrás, con su fila de vasijas y alguna calavera
  const rep = toon({ color: 0x5a566c });
  const repisas: [number, number, number, number, number][] = [[1.2, 1.25, 5.6, 0.28, 0], [18.4, 1.25, 22.8, 0.28, 0], [3, 1.95, 7, 0.28, 0], [16, 1.95, 21, 0.28, 0]];   // x0, y, x1, prof., (norte)
  for (const [a, y, b, d] of repisas) { root.add(caja(a, y - 0.07, 0, b, y, d, rep)); for (let x = a + 0.3; x < b - 0.2; x += 0.55 + r() * 0.5) { if (r() < 0.25) calaveras.push([x, y + 0.1, 0.14]); else pots.push([x, y, 0.15, 0.55 + r() * 0.35, (r() * CLAY.length) | 0]); } }
  const repW: [number, number, number][] = [[1.6, 1.25, 6.5], [9.5, 1.25, 14.2], [3.4, 1.95, 7.2]];                  // oeste: z0, y, z1
  for (const [a, y, b] of repW) { root.add(caja(0, y - 0.07, a, 0.28, y, b, rep)); for (let z = a + 0.3; z < b - 0.2; z += 0.55 + r() * 0.5) { if (r() < 0.25) calaveras.push([0.14, y + 0.1, z]); else pots.push([0.15, y, z, 0.55 + r() * 0.35, (r() * CLAY.length) | 0]); } }
  // Un racimo en el rincón de adelante (los muros bajos): solo tres, lejos del paso
  for (const [x, z] of [[W + 0.25, H + 0.25], [W + 0.25, H - 1.4], [W - 1.4, H + 0.25]]) pots.push([x, BAJO, z, 0.55 + r() * 0.2, (r() * CLAY.length) | 0]);

  const perfil = [[0.001, 0], [0.2, 0], [0.3, 0.14], [0.32, 0.28], [0.24, 0.43], [0.13, 0.5], [0.17, 0.6], [0.001, 0.6]].map(([a, b]) => new THREE.Vector2(a, b));
  const im = new THREE.InstancedMesh(new THREE.LatheGeometry(perfil, 8), toon({ color: 0xffffff, k: 1.2 }), pots.length), M = new THREE.Matrix4(), c = new THREE.Color();
  pots.forEach(([x, y, z, s, ci], i) => { M.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6, 0)), new THREE.Vector3(s, s * (0.9 + r() * 0.4), s)); im.setMatrixAt(i, M); im.setColorAt(i, c.set(CLAY[ci])); });
  root.add(im);
  const almena = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.42, 0.45), toon({ color: 0xa8a4bc, map: lienzo(8, 8, x => { pix(x, '#7a7590', 0, 0, 8, 8), pix(x, '#9a96ae', 0, 0, 8, 1), pix(x, '#4a4660', 0, 7, 8, 1); }) }), merl.length);
  merl.forEach(([x, y, z], i) => { M.compose(new THREE.Vector3(x, y + 0.21, z), new THREE.Quaternion(), new THREE.Vector3(1, 0.8 + r() * 0.5, 1)); almena.setMatrixAt(i, M); });
  root.add(almena);
  if (calaveras.length) {
    const cr = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 6, 5), toon({ color: 0xd6c9ae, k: 1.2 }), calaveras.length);
    calaveras.forEach(([x, y, z], i) => { M.compose(new THREE.Vector3(x, y + 0.1, z), new THREE.Quaternion(), new THREE.Vector3(1, 0.9, 1)); cr.setMatrixAt(i, M); });
    root.add(cr);
  }
}
