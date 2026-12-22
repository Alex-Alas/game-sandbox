// Talla: arma mallas con caras planas y, en cada vértice, la medida de su cara. Con eso el shader dibuja el canto pulido
// de cada arista sin sumar triángulos. Todo el juego (castillo, enemigos, armas) sale de acá.
import { BufferAttribute, BufferGeometry, Color, Matrix4, Vector3 } from 'three';
import type { Casco } from '../sim/colision.ts';
import { cruz, largo, mas, punto, resta, unidad, v3, type V3 } from '../sim/vec.ts';

export class Talla {
  pos: number[] = []; nor: number[] = []; col: number[] = []; cara: number[] = []; dato: number[] = [];
  /** Datos libres por vértice (en el castillo: y inicial y final de la línea, y material). */
  extra: [number, number, number] = [0, 1, 0]; color = new Color(1, 1, 1); m: Matrix4 | null = null;
  private v = new Vector3(); private n = new Vector3();
  tinte(h: number | Color, k = 1): this { this.color = new Color(h as number).multiplyScalar(k); return this; }
  en(m: Matrix4 | null): this { this.m = m; return this; }
  /** Cuadrilátero a-b-c-d antihorario visto desde afuera. */
  cuad(a: V3, b: V3, c: V3, d: V3): void {
    const n = unidad(cruz(resta(b, a), resta(d, a))), w = (largo(resta(b, a)) + largo(resta(c, d))) / 2, h = (largo(resta(d, a)) + largo(resta(c, b))) / 2;
    for (const [p, u, v] of [[a, 0, 0], [b, w, 0], [c, w, h], [a, 0, 0], [c, w, h], [d, 0, h]] as [V3, number, number][]) this.vert(p, n, u, v, w, h);
  }
  tri(a: V3, b: V3, c: V3): void { const n = unidad(cruz(resta(b, a), resta(c, a))); for (const p of [a, b, c]) this.vert(p, n, 0, 0, 0, 0); }
  private vert(p: V3, n: V3, u: number, v: number, w: number, h: number): void {
    this.v.set(p.x, p.y, p.z); this.n.set(n.x, n.y, n.z); if (this.m) { this.v.applyMatrix4(this.m); this.n.transformDirection(this.m); }
    this.pos.push(this.v.x, this.v.y, this.v.z); this.nor.push(this.n.x, this.n.y, this.n.z); this.col.push(this.color.r, this.color.g, this.color.b); this.cara.push(u, v, w, h); this.dato.push(...this.extra);
  }
  /** Caja orientada. */
  caja(c: V3, ejes: V3[], h: V3): this {
    let [x, y, z] = ejes; if (punto(cruz(x, y), z) < 0) x = v3(-x.x, -x.y, -x.z);
    const p = (i: number, j: number, k: number): V3 => mas(mas(mas(c, x, h.x * i), y, h.y * j), z, h.z * k);
    this.cuad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)); this.cuad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1));
    this.cuad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1)); this.cuad(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1));
    this.cuad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)); this.cuad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)); return this;
  }
  recta(x: number, y: number, z: number, sx: number, sy: number, sz: number): this { return this.caja(v3(x, y, z), [v3(1), v3(0, 1), v3(0, 0, 1)], v3(sx / 2, sy / 2, sz / 2)); }
  /** Prisma truncado con la base centrada en (x,y,z). */
  prisma(x: number, y: number, z: number, bx: number, bz: number, tx: number, tz: number, alto: number, dx = 0, dz = 0): this {
    const b = (i: number, j: number): V3 => v3(x + (i * bx) / 2, y, z + (j * bz) / 2), t = (i: number, j: number): V3 => v3(x + dx + (i * tx) / 2, y + alto, z + dz + (j * tz) / 2);
    this.cuad(b(-1, 1), b(1, 1), t(1, 1), t(-1, 1)); this.cuad(b(1, -1), b(-1, -1), t(-1, -1), t(1, -1)); this.cuad(b(1, 1), b(1, -1), t(1, -1), t(1, 1)); this.cuad(b(-1, -1), b(-1, 1), t(-1, 1), t(-1, -1));
    this.cuad(t(-1, 1), t(1, 1), t(1, -1), t(-1, -1)); this.cuad(b(-1, -1), b(1, -1), b(1, 1), b(-1, 1)); return this;
  }
  casco(k: Casco): this {
    for (const f of k.pl) {
      const c = k.v.filter((p) => Math.abs(punto(f.n, p) - f.d) < 1e-3); let m = v3(); for (const p of c) m = mas(m, p, 1 / c.length); const e1 = unidad(resta(c[0], m)), e2 = cruz(f.n, e1);
      c.sort((a, b) => Math.atan2(punto(resta(a, m), e2), punto(resta(a, m), e1)) - Math.atan2(punto(resta(b, m), e2), punto(resta(b, m), e1)));
      if (c.length === 4) { const h = (i: number): number => Math.abs(resta(c[(i + 1) % 4], c[i]).y); const i = h(0) <= h(1) ? 0 : 1; this.cuad(c[i], c[(i + 1) % 4], c[(i + 2) % 4], c[(i + 3) % 4]); } else for (let i = 1; i + 1 < c.length; i++) this.tri(c[0], c[i], c[i + 1]);
    }
    return this;
  }
  /** Barra de sección cuadrada entre dos puntos. */
  barra(a: V3, b: V3, g: number, g2 = g): this { const f = unidad(resta(b, a)), s = unidad(cruz(Math.abs(f.y) > 0.95 ? v3(1) : v3(0, 1), f)), u = cruz(f, s); return this.caja(mas(a, resta(b, a), 0.5), [s, u, f], v3(g / 2, g2 / 2, largo(resta(b, a)) / 2)); }
  /** Disco facetado de eje Y con canto. */
  disco(x: number, y: number, z: number, r: number, alto: number, n: number, dientes = 0): this {
    const p = (i: number, s: number): V3 => { const a = (i / n) * Math.PI * 2, q = r + (dientes && i % 2 ? dientes : 0); return v3(x + Math.sin(a) * q, y + (s * alto) / 2, z + Math.cos(a) * q); };
    for (let i = 0; i < n; i++) { this.cuad(p(i, -1), p(i + 1, -1), p(i + 1, 1), p(i, 1)); this.tri(v3(x, y + alto / 2, z), p(i, 1), p(i + 1, 1)); this.tri(v3(x, y - alto / 2, z), p(i + 1, -1), p(i, -1)); } return this;
  }
  get vacia(): boolean { return !this.pos.length; }
  geometria(): BufferGeometry {
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nor), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('cara', new BufferAttribute(new Float32Array(this.cara), 4)); g.setAttribute('dato', new BufferAttribute(new Float32Array(this.dato), 3)); g.computeBoundingSphere(); return g;
  }
}
