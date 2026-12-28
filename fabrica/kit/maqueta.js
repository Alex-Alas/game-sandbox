// Constructor de salas: todo se funde en UNA malla con color, material, identidad (para la tinta) y brillo por vértice.
import * as T from 'three';
import { MAT } from './motor.js';
import { azar } from './azar.js';

const V = T.Vector3, hex = (c) => typeof c === 'number' ? [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255] : c;

export function ojiva(w, h, x = 0, y = 0, esc = 0) { // arco apuntado; esc achica por igual hacia adentro
  const a = w / 2 - esc, H = h - esc * 1.5, r = H - a * 1.45, s = new T.Shape();
  s.moveTo(x - a, y + esc); s.lineTo(x + a, y + esc); s.lineTo(x + a, y + r); s.quadraticCurveTo(x + a * .92, y + r + a * .95, x, y + H); s.quadraticCurveTo(x - a * .92, y + r + a * .95, x - a, y + r); s.closePath(); return s;
}
const aro = (r0, r1, x, y, n = 18) => { const s = new T.Shape(); s.absarc(x, y, r1, 0, Math.PI * 2, false); const h = new T.Path(); h.absarc(x, y, r0, 0, Math.PI * 2, true); s.holes.push(h); s.curveN = n; return s; };

/** Tapa que solo ve el sol, encima del muro x = 0: así la luz entra por los vitrales y no por arriba. y = altura desde donde tapa. */
export function tapaSol(motor, y, z0, z1) { const m = new T.Mesh(new T.BoxGeometry(.5, 16, z1 - z0), new T.MeshBasicMaterial()); m.position.set(-.6, y + 8, (z0 + z1) / 2); m.layers.set(1); motor.escena.add(m); }

export class Maqueta {
  constructor(semilla = 1) { this.pos = []; this.nor = []; this.col = []; this.dat = []; this.g = azar(semilla); this.id = 1; this.luces = []; }
  az(a = 0, b = 1) { return a + this.g() * (b - a); }
  /** Suma una geometría. o: { c color, m material, e brillo, id, v variante, mx matriz, w(p) peso para la llama } */
  geo(geo, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo; if (o.mx) g.applyMatrix4(o.mx); if (!o.suave || !g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, c = hex(o.c ?? 0x8078a0), id = o.id ?? (this.id = this.id % 280 + 1), k = o.tono ?? 1;
    for (let i = 0; i < p.count; i++) { this.pos.push(p.getX(i), p.getY(i), p.getZ(i)); this.nor.push(n.getX(i), n.getY(i), n.getZ(i)); this.col.push(c[0] * k, c[1] * k, c[2] * k); this.dat.push(o.m ?? 0, id, o.e ?? 0, o.w ? o.w(p.getY(i)) : o.v ?? 0); }
    return this;
  }
  mx(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { return new T.Matrix4().compose(new V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new V(...s) : new V(s, s, s)); }
  /** Caja con la base en y; j = cuánto se corre cada esquina (nada queda a escuadra perfecta). */
  caja(x, y, z, w, h, d, o = {}) {
    const g = new T.BoxGeometry(w, h, d), p = g.attributes.position, j = o.j ?? .02, q = {};
    for (let i = 0; i < p.count; i++) { const a = [p.getX(i), p.getY(i), p.getZ(i)], k = a.map(Math.sign).join(); q[k] ??= [0, 0, 0].map(() => this.az(-j, j)); p.setXYZ(i, a[0] * (a[1] > 0 ? o.t ?? 1 : 1) + q[k][0], a[1] + q[k][1], a[2] * (a[1] > 0 ? o.t ?? 1 : 1) + q[k][2]); }
    return this.geo(g, { ...o, mx: this.mx(x, y + h / 2, z, o.ry, o.rx, o.rz) });
  }
  cil(x, y, z, r0, r1, h, o = {}) { const g = new T.CylinderGeometry(r1, r0, h, o.n ?? 10, 1, o.abierto); return this.geo(g, { ...o, mx: this.mx(x, y + h / 2, z, o.ry, o.rx, o.rz) }); }
  torno(x, y, z, perfil, o = {}) { return this.geo(new T.LatheGeometry(perfil.map(p => new T.Vector2(...p)), o.n ?? 10), { ...o, mx: this.mx(x, y, z, o.ry, o.rx, o.rz, o.s ?? 1) }); }
  /** Forma plana con espesor. eje 'x': la pared corre a lo largo de x mirando a +z; 'z': corre a lo largo de z mirando a +x. */
  plana(forma, eje, fondo, grosor, o = {}) {
    const g = new T.ExtrudeGeometry(forma, { depth: grosor, bevelEnabled: false, curveSegments: o.n ?? 7 });
    g.applyMatrix4(eje === 'x' ? new T.Matrix4().makeTranslation(0, 0, fondo) : new T.Matrix4().set(0, 0, 1, fondo, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); return this.geo(g, o);
  }
  /** Muro con huecos ojivales y remate roto. huecos: [{ x, y, w, h }] */
  muro(eje, largo, alto, grosor, huecos, o = {}) {
    const s = new T.Shape(); s.moveTo(-grosor, -.02); s.lineTo(largo, -.02); let x = largo, y = alto * (o.fin ?? .8); s.lineTo(x, y);
    while (x > 0) { const w = Math.min(x, this.az(.35, .95)); x -= w; s.lineTo(x, y); const k = x / largo, m = (o.perfil ? o.perfil(x) : alto) - .4 * Math.floor(this.az(0, 1.8)); if (x > 0) s.lineTo(x, y = m); else y = m; }
    s.lineTo(-grosor, y); s.closePath(); for (const h of huecos) s.holes.push(ojiva(h.w, h.h, h.x, h.y)); this.plana(s, eje, -grosor, grosor, { m: MAT.ladrillo, ...o }); return this;
  }
  vitral(eje, { x, y, w, h }, o = {}) { // marco, parteluces y rosetón; el vidrio va atrás y NO tapa el sol (malla aparte)
    const c = o.c ?? 0x4a4468, f = ojiva(w + .34, h + .3, x, y - .12); f.holes.push(ojiva(w, h, x, y)); this.plana(f, eje, -.04, .22, { c: o.marco ?? 0x8f88b4 });
    const r = w * .23, cy = y + h - w * .78, t = .055;
    const barra = (x0, y0, x1, y1, g = t) => { const s = new T.Shape(), dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l * g, ny = dx / l * g; s.moveTo(x0 + nx, y0 + ny); s.lineTo(x1 + nx, y1 + ny); s.lineTo(x1 - nx, y1 - ny); s.lineTo(x0 - nx, y0 - ny); s.closePath(); this.plana(s, eje, -.34, .16, { c }); };
    this.plana(aro(r - .05, r + .05, x, cy), eje, -.34, .16, { c }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .52; barra(x, cy, x + Math.cos(a) * r, cy + Math.sin(a) * r, .028); }
    barra(x, y, x, cy - r); for (const k of [-1, 1]) { const s = ojiva(w * .46, cy - r * .2 - y, x + k * w * .25, y); s.holes.push(ojiva(w * .46, cy - r * .2 - y, x + k * w * .25, y, .06)); this.plana(s, eje, -.34, .16, { c }); }
    for (const q of [.3, .58]) barra(x - w / 2, y + (cy - y) * q, x + w / 2, y + (cy - y) * q, .035);
    this.caja(...(eje === 'x' ? [x, y - .3, .06, w + .6, .2, .42] : [.06, y - .3, x, .42, .2, w + .6]), { c: 0x9a93bf }); return this;
  }
  /** Cristal del vitral: va en otra malla con userData.sinSombra para que el sol lo atraviese. */
  vidrio(eje, { x, y, w, h }, o = {}) { return this.plana(ojiva(w, h, x, y), eje, -.4, .02, { c: [.50, 1.18, 1.02], m: MAT.vidrio, e: .5, ...o }); }
  vela(x, y, z, s = 1, luz = 0) { const h = this.az(.14, .42) * s, r = .065 * s; this.cil(x, y, z, r * 1.1, r, h, { n: 7, c: 0xe9d9b4, e: .22 }); this.cil(x, y - .005, z, r * 2, r * 1.5, .03, { n: 7, c: 0xcdb88f });
    const a = h * .0 + .24 * s, y0 = y + h; this.geo(new T.ConeGeometry(.05 * s, a, 5), { c: [2.4, 1.35, .42], m: MAT.llama, e: 1, mx: this.mx(x, y0 + a / 2, z), w: q => Math.max(0, (q - y0) / a) }); if (luz) this.luces.push({ p: new V(x, y + h + .45, z), r: luz }); return this; }
  velas(x, y, z, n, radio, luz) { for (let i = 0; i < n; i++) { const a = i * 2.4, r = radio * Math.sqrt(i / n); this.vela(x + Math.cos(a) * r, y, z + Math.sin(a) * r, this.az(.8, 1.35), i ? 0 : luz); } return this; }
  cadena(a, b, cae = 0, o = {}) { const p = new V(...a), q = new V(...b), n = Math.max(2, Math.round((p.distanceTo(q) + cae) / (.17 * (o.s ?? 1)))), id = this.id = this.id % 280 + 1; let u = p.clone();
    for (let i = 1; i <= n; i++) { const k = i / n, w = p.clone().lerp(q, k); w.y -= cae * 4 * k * (1 - k); const d = w.clone().sub(u), m = new T.Matrix4().compose(u.clone().add(w).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.clone().normalize()).multiply(new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), i % 2 ? 0 : 1.57)), new V(1, 1.45, 1).multiplyScalar(o.s ?? 1));
      this.geo(new T.TorusGeometry(.066, .022, 4, 7), { c: o.c ?? 0x2b2a3e, m: MAT.metal, mx: m, id }); u = w; } return this; }
  jaula(x, y, z, r, h, o = {}) { const c = o.c ?? 0x35344c, k = { c, m: MAT.metal, id: this.id = this.id % 280 + 1 }, n = 8;
    for (const [q, f] of [[0, .82], [.36, 1], [.72, .92], [1, .55]]) this.geo(new T.TorusGeometry(r * f, .045, 4, n), { ...k, mx: this.mx(x, y + h * q, z, 0, Math.PI / 2) });
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, P = [[.82, 0], [1, .36], [.92, .72], [.55, 1], [.05, 1.18]].map(([f, q]) => new V(x + Math.cos(a) * r * f, y + h * q, z + Math.sin(a) * r * f)); this.geo(new T.TubeGeometry(new T.CatmullRomCurve3(P), 6, .028, 4), k); }
    this.cil(x, y - .06, z, r * .8, r * .85, .08, { n, c: 0x26253a, id: k.id }); this.geo(new T.OctahedronGeometry(.11), { ...k, mx: this.mx(x, y - .16, z) }); return this.cadena([x, y + h * 1.18, z], [x, o.techo ?? 12, z], 0, { s: 1.15 }); }
  candelabro(x, y, z, r, luz) { const k = { c: 0x4a4256, m: MAT.metal, id: this.id = this.id % 280 + 1 }; this.geo(new T.TorusGeometry(r, .07, 5, 12), { ...k, mx: this.mx(x, y, z, 0, Math.PI / 2) }); this.torno(x, y - .35, z, [[0, 0], [.1, .08], [.05, .2], [.16, .35], [.06, .55], [.05, 1.2], [0, 1.25]], { ...k, n: 7 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, q = [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; if (i % 2) this.geo(new T.ConeGeometry(.07, .34, 5), { ...k, mx: this.mx(q[0], y - .2, q[2], 0, Math.PI) }); else { this.cil(q[0], y + .04, q[2], .06, .13, .09, { ...k, n: 7 }); this.vela(q[0], y + .12, q[2], .85); this.geo(new T.TubeGeometry(new T.CatmullRomCurve3([new V(...q), new V(x + Math.cos(a) * r * .5, y + .35, z + Math.sin(a) * r * .5), new V(x, y + .75, z)]), 5, .03, 4), k); } }
    this.luces.push({ p: new V(x, y - .3, z), r: luz }); return this.cadena([x, y + .85, z], [x, 12, z], 0, { s: 1.15 }); }
  columna(x, z, h, r, o = {}) { const y = o.y ?? 0, c = o.c ?? 0x8d86b2; this.caja(x, y, z, r * 2.9, .22, r * 2.9, { c }); this.cil(x, y + .22, z, r * 1.35, r * 1.12, .2, { c, n: 12 });
    const s = new T.Shape(), n = 10; for (let i = 0; i <= n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, q = r * (i % 4 === 0 ? .86 : 1), f = i ? 'lineTo' : 'moveTo'; s[f](Math.cos(a) * q, Math.sin(a) * q); }
    const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, steps: 1 }); if (o.rota) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > h * .5) p.setZ(i, h + .34 * Math.sin(p.getX(i) * 9 + x) * Math.cos(p.getY(i) * 7) - .3 * (p.getX(i) + p.getY(i)) / r); }
    this.geo(g, { c, m: MAT.liso, mx: this.mx(x, y + .42, z, 0, -Math.PI / 2) }); if (!o.rota) { this.cil(x, y + h + .4, z, r * 1.05, r * 1.5, .3, { c, n: 8 }); this.caja(x, y + h + .7, z, r * 3.1, .24, r * 3.1, { c }); } return this; }
  jarron(x, y, z, s, o = {}) { return this.torno(x, y, z, [[0, 0], [.17, 0], [.2, .05], [.31, .24], [.30, .42], [.16, .56], [.14, .62], [.22, .70], [.19, .72], [.11, .62], [.1, .5], [0, .4]].map(p => p.map(q => q * s)), { c: 0x9b6a5c, n: 9, ...o }); }
  estandarte(eje, x, y, w, h, o = {}) { const s = new T.Shape(), n = 7; s.moveTo(x - w / 2, y); s.lineTo(x + w / 2, y); s.lineTo(x + w / 2, y - h * .78); for (let i = 0; i <= n; i++) s.lineTo(x + w / 2 - w * i / n, y - h * (.84 + (i % 2 ? .16 : 0) * this.az(.5, 1) + .06 * Math.sin(i))); s.closePath(); this.plana(s, eje, .16, .03, { c: o.c ?? 0xa81f38, m: MAT.tela });
    const m = new T.Shape(), q = w * .32; m.moveTo(x - q, y - .25); for (const [a, b] of [[1, 0], [1, .62], [0, .74], [-1, .62], [-1, 0]]) m.lineTo(x + q * a, y - .25 - h * b); m.closePath(); const p = new T.Path(), t = .05; p.moveTo(x - q + t, y - .25 - t); for (const [a, b] of [[-1, .61], [0, .72], [1, .61], [1, 0]]) p.lineTo(x + (q - t) * a, y - .25 - h * b + (b ? 0 : -t)); p.closePath(); m.holes.push(p); this.plana(m, eje, .195, .015, { c: o.c2 ?? 0xd9a860, m: MAT.tela }); if (o.emblema) o.emblema(this, eje, x, y - .25 - h * .34, q * .62);
    this.caja(...(eje === 'x' ? [x, y - .04, .18, w + .3, .09, .09] : [.18, y - .04, x, .09, .09, w + .3]), { c: 0x3a2a30 }); return this; }
  escombro(x, y, z, n, radio, o = {}) { for (let i = 0; i < n; i++) { const a = this.az(0, 6.3), r = radio * Math.sqrt(this.g()), s = this.az(.08, .34) * (o.s ?? 1); this.caja(x + Math.cos(a) * r, y - s * .15, z + Math.sin(a) * r, s * this.az(.8, 1.6), s, s * this.az(.8, 1.4), { c: o.c ?? 0x7d76a2, j: s * .22, ry: this.az(0, 3), rx: this.az(-.4, .4), tono: this.az(.75, 1.05) }); } return this; }
  malla(material) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3)); g.setAttribute('col', new T.Float32BufferAttribute(this.col, 3)); g.setAttribute('dat', new T.Float32BufferAttribute(this.dat, 4)); const m = new T.Mesh(g, material); m.frustumCulled = false; return m; }
}
