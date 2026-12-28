// Efectos con las mismas reglas que el resto: formas planas con tinta, pocas y grandes, en cuadros sostenidos (12 por segundo).
import * as T from 'three';
const N = 160;
const atributos = (g, m = 0, e = 0) => { const n = g.attributes.position.count, c = new Float32Array(n * 3).fill(1), d = new Float32Array(n * 4); for (let i = 0; i < n; i++) d.set([m, 290 + (m ? 1 : 0), e, 0], i * 4); g.setAttribute('col', new T.BufferAttribute(c, 3)); g.setAttribute('dat', new T.BufferAttribute(d, 4)); return g; };
export class Efectos {
  constructor(motor) {
    const mk = (geo, e, n = N, mat = 0) => { const m = new T.InstancedMesh(atributos(geo.index ? geo.toNonIndexed() : geo, mat, e), motor.material(), n); m.geometry.computeVertexNormals(); m.setColorAt(0, new T.Color()); m.count = 0; m.frustumCulled = false; m.userData.sinSombra = true; motor.escena.add(m); return m; };
    const luna = new T.Shape(); luna.absarc(0, 0, 1, -1.25, 1.25, false); luna.absarc(-.42, 0, .95, 1.02, -1.02, true); luna.closePath();
    const star = new T.Shape(); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = i % 2 ? .38 : [1, .72, .86][(i / 2) % 3]; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } star.closePath();
    const aro = new T.RingGeometry(.95, 1, 40); aro.rotateX(-Math.PI / 2); const disco = new T.CircleGeometry(1, 24); disco.rotateX(-Math.PI / 2);
    this.m = { cubo: mk(new T.BoxGeometry(1, 1, 1), 0), luz: mk(new T.BoxGeometry(1, 1, 1), .6), luna: mk(new T.ShapeGeometry(luna, 14), .5, 8), estrella: mk(new T.ShapeGeometry(star), .5, 12), aro: mk(aro, .4, 12), disco: mk(disco, .15, 24, 10), corona: mk(new T.RingGeometry(.43, 1, 48).rotateX(-Math.PI / 2), .15, 6, 10), franja: mk(new T.PlaneGeometry(2, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), .15, 16, 10), una: mk(new T.ConeGeometry(.16, .9, 5).rotateX(Math.PI / 2), .35, 24) };
    this.p = []; this.c = new T.Color(); this.o = new T.Object3D(); this.ojo = motor.U.uOjo.value;
  }
  /** f: forma; vida en segundos; s0→s1 tamaño; v velocidad; g gravedad; q giro; mira = de cara a la cámara; cada(q) corre en cada paso (para seguir a alguien) */
  pon(f, x, y, z, o = {}) { if (this.p.length < 320) this.p.push({ f, x, y, z, t: 0, vida: .4, s0: 1, s1: 1, vx: 0, vy: 0, vz: 0, g: 0, piso: null, c: [1, 1, 1], ry: 0, rx: 0, rz: 0, w: 0, ...o }); }
  estalla(x, y, z, n, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = (o.v ?? 4) * (.4 + Math.random() * .8), s = (o.s ?? .12) * (.5 + Math.random()); this.pon(o.f ?? 'cubo', x, y, z, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (o.vy ?? 3.5) * (.4 + Math.random()), g: o.g ?? 13, s0: s, s1: s * (o.k ?? .3), vida: (o.vida ?? .6) * (.6 + Math.random() * .8), c: o.c ?? [1, 1, 1], piso: o.piso ?? 0, w: 9, ry: a, ...o.x }); } }
  polvo(x, y, z, n = 5, r = .5) { for (let i = 0; i < n; i++) { const a = i / n * 6.3 + Math.random(); this.pon('cubo', x + Math.cos(a) * r * .4, y + .1, z + Math.sin(a) * r * .4, { vx: Math.cos(a) * 1.6 * r, vz: Math.sin(a) * 1.6 * r, vy: .7, s0: .30 * r + .08, s1: .02, vida: .45, c: [.62, .60, .76], ry: a }); } }
  paso(dt) { const n = {}; for (const k in this.m) n[k] = 0;
    for (const q of this.p) { q.t += dt; q.cada?.(q); if (q.t < 0) continue; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.piso != null && q.y < q.piso + .05) { q.y = q.piso + .05; q.vy *= -.35; q.vx *= .6; q.vz *= .6; q.w *= .5; } q.rx += q.w * dt; }
    this.p = this.p.filter(q => q.t < q.vida);
    for (const q of this.p) { if (q.t < 0) continue; const M = this.m[q.f]; if (n[q.f] >= M.instanceMatrix.count) continue; const t = Math.floor(q.t * 12) / 12, k = Math.min(1, t / q.vida), s = q.s0 + (q.s1 - q.s0) * (1 - (1 - k) ** 2); this.o.position.set(q.x, q.y, q.z); this.o.scale.set(s * (q.ex ?? 1), s, s * (q.ez ?? 1)); if (q.mira) { this.o.lookAt(q.x + this.ojo.x, q.y + this.ojo.y, q.z + this.ojo.z); this.o.rotateZ(q.rz); } else this.o.rotation.set(q.rx, q.ry, q.rz, 'YXZ'); this.o.updateMatrix(); M.setMatrixAt(n[q.f], this.o.matrix); M.setColorAt(n[q.f]++, this.c.setRGB(...q.c)); }
    for (const k in this.m) { this.m[k].count = n[k]; this.m[k].instanceMatrix.needsUpdate = true; this.m[k].instanceColor.needsUpdate = true; } }
}
