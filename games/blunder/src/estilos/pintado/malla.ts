// Constructor de mallas fusionadas del estilo «pintado»: bloques de piedra GORDOS (cajas con bisel y normales suaves, para
// que la luz los redondee como si fueran pufosos), con la oclusión ambiental horneada en el color de vértice. Todo lo
// estático de la sala se funde por material en una sola malla: pocas llamadas de dibujo.
import * as THREE from 'three';
import type { Rgb } from './util.ts';

// Color de vértice a partir de la posición del mundo y la normal (la oclusión ambiental horneada)
export type FnColor = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => Rgb;
export type Rect = [number, number, number, number]; // celda del atlas: u0, v0, u1, v1 (v hacia arriba, como en three)

export class Malla {
  p: number[] = []; n: number[] = []; uv: number[] = []; c: number[] = []; i: number[] = [];
  get tris() { return this.i.length / 3; }

  // Agrega una geometría de three (cilindro, cono…) ya movida por `m4`, con su color de vértice
  geo(g: THREE.BufferGeometry, m4: THREE.Matrix4, color: FnColor, rect: Rect = [0, 0, 1, 1]) {
    const base = this.p.length / 3, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    const nm = new THREE.Matrix3().getNormalMatrix(m4), v = new THREE.Vector3(), n = new THREE.Vector3();
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k).applyMatrix4(m4);
      n.fromBufferAttribute(nor, k).applyMatrix3(nm).normalize();
      this.p.push(v.x, v.y, v.z), this.n.push(n.x, n.y, n.z);
      const u = uv ? uv.getX(k) : 0, w = uv ? uv.getY(k) : 0;
      this.uv.push(rect[0] + (rect[2] - rect[0]) * u, rect[1] + (rect[3] - rect[1]) * w);
      this.c.push(...color(v.x, v.y, v.z, n.x, n.y, n.z));
    }
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(base + g.index.getX(k));
    else for (let k = 0; k < pos.count; k++) this.i.push(base + k);
  }

  // Un rectángulo plano (cartel, puerta, ventana pintada) de w × h, centrado en (x, y, z), mirando hacia (sin rot, cos rot)
  quad(x: number, y: number, z: number, w: number, h: number, rot: number, rect: Rect, color: Rgb = [1, 1, 1]) {
    const base = this.p.length / 3, cs = Math.cos(rot), sn = Math.sin(rot), nx = sn, nz = cs;
    for (const [a, b, u, v] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]] as const) {
      const lx = a * w / 2;
      this.p.push(x + lx * cs, y + b * h / 2, z - lx * sn), this.n.push(nx, 0, nz);
      this.uv.push(rect[0] + (rect[2] - rect[0]) * u, rect[1] + (rect[3] - rect[1]) * v), this.c.push(...color);
    }
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  geometria(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(), g.computeBoundingBox();
    return g;
  }
}

export interface Bloque {
  x: number, y: number, z: number;     // centro
  w: number, h: number, d: number;     // tamaño total en x, y, z
  r?: number;                          // radio del bisel (por defecto el 28 % de la menor dimensión)
  k?: number;                          // segmentos del bisel (1 = chaflán suave, 2 = más redondo)
  caras?: string;                      // 'xXyYzZ': minúscula = cara −, mayúscula = cara +; por defecto las seis
  rot?: number;                        // giro sobre Y (rad)
  uv?: Rect;                           // celda del atlas
  flipU?: boolean, flipV?: boolean;
  color?: FnColor;
}

const BLANCO: FnColor = () => [1, 1, 1];

// Caja de bisel redondeado: la caja se subdivide con líneas en ±(h − r) y los vértices se proyectan sobre el bisel
// (un punto sobre el eje más cercano + r en la dirección de la normal), así las normales ya salen suaves.
export function bloque(m: Malla, o: Bloque) {
  const H = [o.w / 2, o.h / 2, o.d / 2];
  const r = Math.min(o.r ?? Math.min(o.w, o.h, o.d) * 0.28, H[0] * 0.95, H[1] * 0.95, H[2] * 0.95);
  const k = o.k ?? 1, rot = o.rot ?? 0, cs = Math.cos(rot), sn = Math.sin(rot);
  const ticks = H.map(h => { const a: number[] = []; for (let j = 0; j <= k; j++) a.push(-h + r * j / k); return [...a, ...a.map(v => -v).reverse()]; });
  const caras = o.caras ?? 'xXyYzZ', rect = o.uv ?? [0, 0, 1, 1], color = o.color ?? BLANCO;
  for (let a = 0; a < 3; a++) for (const sg of [-1, 1]) {
    if (!caras.includes(sg > 0 ? 'XYZ'[a] : 'xyz'[a])) continue;
    const b = (a + 1) % 3, c = (a + 2) % 3, nb = ticks[b].length, nc = ticks[c].length, base = m.p.length / 3;
    for (let ib = 0; ib < nb; ib++) for (let ic = 0; ic < nc; ic++) {
      const p = [0, 0, 0]; p[a] = sg * H[a], p[b] = ticks[b][ib], p[c] = ticks[c][ic];
      const inn = p.map((v, j) => Math.max(-(H[j] - r), Math.min(H[j] - r, v)));
      const d = p.map((v, j) => v - inn[j]), len = Math.hypot(d[0], d[1], d[2]) || 1;
      const n = d.map(v => v / len), q = inn.map((v, j) => v + n[j] * r);
      // al mundo (giro sobre Y)
      const wx = o.x + q[0] * cs + q[2] * sn, wy = o.y + q[1], wz = o.z - q[0] * sn + q[2] * cs;
      const nx = n[0] * cs + n[2] * sn, nz = -n[0] * sn + n[2] * cs;
      let u = (p[b] + H[b]) / (2 * H[b]), v = (p[c] + H[c]) / (2 * H[c]);
      if (a === 0) { const t = u; u = v, v = t; }        // cara ±x: u a lo largo de z, v hacia arriba (y)
      else if (a === 1) { const t = u; u = v, v = t; }   // cara ±y: u a lo largo de x, v a lo largo de z
      if (o.flipU) u = 1 - u;
      if (o.flipV) v = 1 - v;
      m.p.push(wx, wy, wz), m.n.push(nx, n[1], nz);
      m.uv.push(rect[0] + (rect[2] - rect[0]) * u, rect[1] + (rect[3] - rect[1]) * v);
      m.c.push(...color(wx, wy, wz, nx, n[1], nz));
    }
    // (b, c, a) es una permutación cíclica de (x, y, z): con sg > 0 el orden (ib, ic) ya mira hacia afuera
    for (let ib = 0; ib < nb - 1; ib++) for (let ic = 0; ic < nc - 1; ic++) {
      const i0 = base + ib * nc + ic, i1 = i0 + 1, i2 = i0 + nc, i3 = i2 + 1;
      if (sg > 0) m.i.push(i0, i2, i1, i1, i2, i3);
      else m.i.push(i0, i1, i2, i1, i3, i2);
    }
  }
}
