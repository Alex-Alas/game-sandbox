// Geometría facetada de la maqueta: se acumulan caras de color plano (sin índice, una por cara, con una pequeña variación
// de valor al azar) y se funden en UNA malla por material. Es lo que hace barato este estilo: la sala entera son 4 mallas.
import * as THREE from 'three';

export type RGB = [number, number, number];
// Los colores se escriben en sRGB (como en CSS) y se guardan en el espacio de trabajo de Three (lineal)
export const hex = (s: string): RGB => { const c = new THREE.Color(s); return [c.r, c.g, c.b]; };
export const hsl = (h: number, s: number, l: number): RGB => { const c = new THREE.Color().setHSL(h / 360, s, l, THREE.SRGBColorSpace); return [c.r, c.g, c.b]; };
export const mul = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

export class Fusion {
  private p: number[] = [];
  private c: number[] = [];
  // Transformación local → mundo (giro en Y alrededor del origen local): en() la anida
  private ox = 0; private oz = 0; private a = 0;
  private seed: number;
  jit: number;
  constructor(jit = 0.05, seed = 1) { this.jit = jit; this.seed = seed; }
  private rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  get tris() { return this.p.length / 9; }

  // Dibuja `f` en un marco local: origen (x, z) y giro `ry` (rad) respecto del marco actual
  en(x: number, z: number, ry: number, f: () => void) {
    const o = [this.ox, this.oz, this.a] as const;
    const [wx, wz] = this.w(x, 0, z);
    this.ox = wx, this.oz = wz, this.a = o[2] + ry;
    f();
    this.ox = o[0], this.oz = o[1], this.a = o[2];
  }
  // Un punto local (lx, ly, lz) → mundo
  private w(lx: number, ly: number, lz: number): [number, number, number] {
    const c = Math.cos(this.a), s = Math.sin(this.a);
    return [this.ox + lx * c + lz * s, ly, this.oz - lx * s + lz * c];
  }
  private tri(a: number[], b: number[], c: number[], col: RGB, k: number) {
    for (const q of [a, b, c]) { const [x, y, z] = this.w(q[0], q[1], q[2]); this.p.push(x, y, z); this.c.push(col[0] * k, col[1] * k, col[2] * k); }
  }
  // Un cuadrilátero a-b-c-d (antihorario visto desde afuera) con un color plano y su pequeña variación de valor
  quad(a: number[], b: number[], c: number[], d: number[], col: RGB, jit = this.jit) {
    const k = 1 + (this.rnd() - 0.5) * 2 * jit;
    this.tri(a, b, c, col, k), this.tri(a, c, d, col, k);
  }
  // Caja con la base centrada en (x, y, z) de w × h × d (en el marco local). `top` aclara la tapa (luz de borde)
  caja(x: number, y: number, z: number, w: number, h: number, d: number, col: RGB, top = 1, faces = 0b11111) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y0 = y, y1 = y + h;
    if (faces & 1) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], mul(col, top)); // +y
    if (faces & 2) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col);           // +z
    if (faces & 4) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col);           // −z
    if (faces & 8) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col);           // +x
    if (faces & 16) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col);          // −x
  }
  // Caja por esquinas (x0,y0,z0)–(x1,y1,z1)
  bloque(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: RGB, top = 1, faces = 0b11111) {
    this.caja((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, col, top, faces);
  }
  // Prisma de n lados (cubo, poste, columna delgada)
  prisma(x: number, y: number, z: number, r: number, h: number, n: number, col: RGB, top = 1) {
    const pt = (k: number, yy: number) => { const t = Math.PI / n + k / n * Math.PI * 2; return [x + Math.sin(t) * r, yy, z + Math.cos(t) * r]; };
    for (let k = 0; k < n; k++) {
      this.quad(pt(k, y), pt(k + 1, y), pt(k + 1, y + h), pt(k, y + h), col);
      const a = pt(k, y + h), b = pt(k + 1, y + h), t = mul(col, top);
      const kk = 1 + (this.rnd() - 0.5) * 2 * this.jit;
      this.tri([x, y + h, z], a, b, t, kk);
    }
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return g;
  }
}
