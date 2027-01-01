// Bloques de pocas caras con textura de píxel pintada a mano. 1 unidad = 1 píxel de textura.
import * as THREE from 'three';
const L = new THREE.Vector3(-.45, .75, .6).normalize();
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const azar = (a, b, s) => { const t = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return t - Math.floor(t); };
export class Hoja {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
  p(x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4; if (c === null) { this.d[i + 3] = 0; return; } const [r, g, b] = hex(c); this.d.set([r, g, b, 255], i); }
  caja(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, c); }
  poli(P, c) { const ys = P.map((p) => p[1]), xs = P.map((p) => p[0]); for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) { let d = false; const X = x + .5, Y = y + .5; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > Y) !== (P[j][1] > Y) && X < (P[j][0] - P[i][0]) * (Y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; if (d) this.p(x, y, c); } }
  ov(cx, cy, rx, ry, c, si) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const a = (x + .5 - cx) / rx, b = (y + .5 - cy) / ry; if (a * a + b * b <= 1 && (!si || si(x, y))) this.p(x, y, c); } }
  raya(P, g, c) { for (let k = 0; k < P.length - 1; k++) { const [a, b] = P[k], [x, y] = P[k + 1], n = Math.ceil(Math.hypot(x - a, y - b) * 2) + 1; for (let i = 0; i <= n; i++) { const X = a + (x - a) * i / n, Y = b + (y - b) * i / n; this.caja(Math.round(X - g / 2), Math.round(Y - g / 2), g, g, c); } } }
  dib(x, y, filas, pal) { filas.forEach((f, j) => [...f].forEach((k, i) => { if (pal[k]) this.p(x + i, y + j, pal[k]); })); }
  textura() { const t = new THREE.DataTexture(new Uint8Array(this.d.buffer), this.w, this.h); t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
}
/** Prisma por anillos [y, medioAncho, medioFondo, chaflán, x, z], de arriba abajo. `detalle(hoja, {frente, alto, cols})` pinta encima. */
export function bloque({ anillos, rampa, detalle, sem = 1, luz = 0, grumo = 1, tapas = true, marcos }) {
  const pts = anillos.map(([y, w, d, c = 0, x = 0, z = 0]) => [[-w + c, d], [w - c, d], [w, d - c], [w, -d + c], [w - c, -d], [-w + c, -d], [-w, -d + c], [-w, d - c]].map(([a, b]) => new THREE.Vector3(a + x, y, b + z)));
  const pp = marcos ? pts.map((r, i) => r.map((p) => new THREE.Vector3(p.x, 0, p.z).applyMatrix4(marcos[i]))) : pts;  // la pintura se calcula recta; la malla va doblada
  const cols = [7, 0, 1, 2, 3, 4, 5, 6], an = cols.map((k) => Math.round(Math.max(...pts.map((r) => r[k].distanceTo(r[(k + 1) % 8]))))), fi = [0]; an.reduce((s, w) => (fi.push(s + w), s + w), 0);
  const al = [0]; for (let i = 0; i < anillos.length - 1; i++) al.push(al[i] + Math.max(1, Math.round(Math.hypot(anillos[i][0] - anillos[i + 1][0], Math.max(Math.abs(anillos[i][1] - anillos[i + 1][1]), Math.abs(anillos[i][2] - anillos[i + 1][2])) * .8))));
  const W = fi[8], H = al[al.length - 1], t0 = anillos[0], t1 = anillos[anillos.length - 1], cw = Math.ceil(Math.max(t0[1], t1[1]) * 2), cd0 = Math.ceil(t0[2] * 2), cd1 = Math.ceil(t1[2] * 2), h = new Hoja(Math.max(W, cw) + 2, H + cd0 + cd1 + 4);
  const tono = (n, x, y, ex = 0) => { const g = azar(Math.floor((x + (Math.floor(y / 2) % 2) * 2) / 4), Math.floor(y / 2), sem), v = .46 + n.dot(L) * .4 + luz + ex + (g > .8 ? .13 : g < .2 ? -.13 : 0) * grumo; return rampa[Math.max(0, Math.min(rampa.length - 1, Math.floor(v * rampa.length)))]; };
  const pos = [], uv = [], n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), tri = (...v) => v.forEach(([p, s, t]) => { pos.push(p.x, p.y, p.z); uv.push(s / h.w, t / h.h); });
  for (let f = 0; f < anillos.length - 1; f++) cols.forEach((k, c) => {
    if (!an[c]) return; const A = pts[f][k], B = pts[f][(k + 1) % 8], C = pts[f + 1][k], D = pts[f + 1][(k + 1) % 8]; n.crossVectors(a.subVectors(D, C).add(b.subVectors(B, A)), a.clone().set(A.x + B.x - C.x - D.x, A.y + B.y - C.y - D.y, A.z + B.z - C.z - D.z)).normalize();
    for (let y = al[f]; y < al[f + 1]; y++) for (let x = fi[c]; x < fi[c + 1]; x++) h.p(x, y, tono(n, x, y, .1 - .22 * y / H + (x === fi[c] && n.dot(L) > .2 ? .12 : 0)));
    const e = .02, u0 = fi[c] + e, u1 = fi[c + 1] - e, v0 = al[f] + e, v1 = al[f + 1] - e; { const A = pp[f][k], B = pp[f][(k + 1) % 8], C = pp[f + 1][k], D = pp[f + 1][(k + 1) % 8]; tri([C, u0, v1], [D, u1, v1], [B, u1, v0], [C, u0, v1], [B, u1, v0], [A, u0, v0]); }
  });
  if (tapas) for (const [r, y0, s] of [[0, H + 1, 1], [anillos.length - 1, H + cd0 + 2, -1]]) { const [, w, d, , x, z] = [...anillos[r], 0, 0], X = anillos[r][4] || 0, Z = anillos[r][5] || 0; n.set(0, s, 0); for (let j = 0; j < Math.ceil(d * 2); j++) for (let i = 0; i < Math.ceil(w * 2); i++) h.p(i, y0 + j, tono(n, i, j)); const q = pts[r].map((p, i) => [pp[r][i], Math.min(w * 2 - .02, Math.max(.02, p.x - X + w)), y0 + Math.min(d * 2 - .02, Math.max(.02, p.z - Z + d))]); for (let i = 1; i < 7; i++) s > 0 ? tri(q[0], q[i], q[i + 1]) : tri(q[0], q[i + 1], q[i]); }
  const info = { frente: (fi[1] + fi[2]) / 2, alto: H, ancho: W, fi, al, tapa: [H + 1, cw, cd0] }; if (detalle) detalle(h, info);
  return malla(pos, uv, h, info);
}
export function malla(pos, uv, h, info = {}, doble = false) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: h.textura(), alphaTest: .5, side: doble ? THREE.DoubleSide : THREE.FrontSide })); m.info = info; m.hoja = h; return m; }
/** Tira de tela con el borde recortado en píxeles. filas: [[izq, der], …] de arriba abajo */
export function tira(filas, w, h, pinta) { const H = new Hoja(w, h); pinta(H); const pos = [], uv = []; filas.slice(0, -1).forEach((f, i) => { const g = filas[i + 1], v0 = i / (filas.length - 1), v1 = (i + 1) / (filas.length - 1); for (const [p, u, v] of [[g[0], 0, v1], [g[1], 1, v1], [f[1], 1, v0], [g[0], 0, v1], [f[1], 1, v0], [f[0], 0, v0]]) { pos.push(...p); uv.push(u * .999, v * .999); } }); return malla(pos, uv, H, {}, true); }
/** Miembro de una pieza: recorre `camino` y gira cada anillo a la mitad del doblez, así no se abre ningún hueco.
 *  anillos: [medioAncho, medioFondo, chaflán] por punto. Equivale a una malla con piel: cada anillo sigue a su hueso. */
export function miembro({ camino, anillos, largos, z = [0, 0, 1], ...o }) {
  const d = camino.slice(1).map((p, i) => new THREE.Vector3().subVectors(p, camino[i]).normalize()), Z = new THREE.Vector3(...z); let y = 0, antes = null;
  const rec = [], marcos = camino.map((p, i) => { const t = (i === 0 ? d[0].clone() : i === camino.length - 1 ? d[i - 1].clone() : d[i - 1].clone().add(d[i])).normalize(); if (antes) Z.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(antes, t)); antes = t.clone(); const Y = t.clone().negate(); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); if (i) y -= largos ? largos[i - 1] : p.distanceTo(camino[i - 1]); rec.push([y, ...anillos[i]]); return new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(Y, Z), Y, Z).setPosition(p); });
  return bloque({ anillos: rec, marcos, ...o });
}
/** Reparte un doblez fuerte en tres anillos. */
export const dobla = (a, m, b, r) => [m.clone().addScaledVector(new THREE.Vector3().subVectors(a, m).normalize(), r), m.clone().addScaledVector(new THREE.Vector3().subVectors(a, m).normalize().add(new THREE.Vector3().subVectors(b, m).normalize()), r * .3), m.clone().addScaledVector(new THREE.Vector3().subVectors(b, m).normalize(), r)];
/** Dónde queda el codo o la rodilla, y la punta. */
export function hueso(p0, p1, la, lb, polo) { const d = new THREE.Vector3().subVectors(p1, p0), D = Math.min(d.length(), (la + lb) * .995); d.normalize(); const x = (la * la - lb * lb + D * D) / (2 * D), y = Math.sqrt(Math.max(0, la * la - x * x)), q = polo.clone().addScaledVector(d, -polo.dot(d)).normalize(); return [p0.clone().addScaledVector(d, x).addScaledVector(q, y), p0.clone().addScaledVector(d, D)]; }
/** Dos huesos: pone `a` y `b` (miran a -Y desde su origen) de p0 a p1 doblando hacia `polo`. Devuelve dónde acabó. */
export function codo(a, b, p0, p1, la, lb, polo) {
  const d = new THREE.Vector3().subVectors(p1, p0), D = Math.min(d.length(), (la + lb) * .995); d.normalize(); const x = (la * la - lb * lb + D * D) / (2 * D), y = Math.sqrt(Math.max(0, la * la - x * x)), q = polo.clone().addScaledVector(d, -polo.dot(d)).normalize(), m = p0.clone().addScaledVector(d, x).addScaledVector(q, y), f = p0.clone().addScaledVector(d, D);
  const pon = (o, s, e) => { const Y = new THREE.Vector3().subVectors(s, e).normalize(), Z = new THREE.Vector3(0, 0, 1); Z.addScaledVector(Y, -Z.dot(Y)); if (Z.length() < .15) Z.set(0, 1, 0).addScaledVector(Y, -Y.y); Z.normalize(); o.position.copy(s); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(Y, Z), Y, Z)); };
  pon(a, p0, m); pon(b, m, f); return f;
}
