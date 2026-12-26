// Personajes por poses horneadas: animación «trabada». Cada pose se sostiene y salta a la siguiente, sin intermedios.
import * as T from 'three';
const b64 = (s, C) => { const a = atob(s), u = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); return new C(u.buffer); };
const rgb = (x) => { if (x.length === 4) x = '#' + [...x.slice(1)].map(q => q + q).join(''); return [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255); };

/** m: modelo exportado { vp, tri, partes, poses }. colores: { parte: [luz, sombra] } */
export function preparaModelo(m, colores) {
  const vp = b64(m.vp, Uint8Array), n = vp.length, cl = new Float32Array(n * 3), cd = new Float32Array(n * 3), id = new Float32Array(n), pal = m.partes.map(p => (colores[p] || ['#888888', '#333333']).map(rgb));
  for (let i = 0; i < n; i++) { cl.set(pal[vp[i]][0], i * 3); cd.set(pal[vp[i]][1], i * 3); id[i] = vp[i] + 1; }
  const base = new T.BufferGeometry(); base.setIndex(new T.BufferAttribute(b64(m.tri, Uint16Array), 1)); base.setAttribute('cl', new T.BufferAttribute(cl, 3)); base.setAttribute('cd', new T.BufferAttribute(cd, 3)); base.setAttribute('pid', new T.BufferAttribute(id, 1));
  const poses = m.poses.map(p => { const g = new T.BufferGeometry(); g.setIndex(base.index); for (const k of ['cl', 'cd', 'pid']) g.setAttribute(k, base.attributes[k]); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(b64(p, Int16Array), x => x / 4096), 3)); g.computeVertexNormals(); g.computeBoundingBox(); return g; });
  return { ...m, geos: poses, poses: null };
}

export class Actor {
  constructor(motor, modelo, { escala = 1, piedra = false, tapado = false, apoya = false } = {}) {
    this.u = { uGolpe: { value: 0 }, uPiedra: { value: +piedra }, uTapado: { value: 0 } }; this.apoya = apoya; this.modelo = modelo; this.malla = new T.Mesh(modelo.geos[0], motor.material(this.u, true)); this.malla.scale.setScalar(escala); this.malla.frustumCulled = false; this.escala = escala; this.malla.rotation.order = 'YXZ'; this.malla.renderOrder = tapado ? 10 : 0; motor.escena.add(this.malla);
    if (tapado) { const m = motor.material({ ...this.u, uTapado: { value: 1 } }, true); m.depthFunc = T.GreaterDepth; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetUnits = -190000; /* solo si lo que tapa está a más de ~1 m */ this.eco = new T.Mesh(modelo.geos[0], m); this.eco.renderOrder = 9; this.eco.frustumCulled = false; this.eco.userData.sinSombra = true; motor.escena.add(this.eco); } // silueta cuando algo lo tapa
  }
  /** giro en 24 pasos: la rotación también va trabada. est = [ancho, alto] para estirar en el cuadro del golpe; ladeo y hunde = inclinar y bajar el cuerpo */
  pon(pose, x, y, z, giro, est = 1, golpe = 0, ladeo = 0, hunde = 0) { const P = Math.PI / 12; this.malla.geometry = this.modelo.geos[pose]; this.malla.position.set(x, y, z); this.malla.rotation.set(ladeo, Math.round(giro / P) * P, 0); this.malla.position.y -= hunde; const s = this.escala; this.malla.scale.set(s / Math.sqrt(est), s * est, s / Math.sqrt(est)); this.u.uGolpe.value = golpe; if (this.apoya) this.malla.position.y -= this.modelo.geos[pose].boundingBox.min.y * s * est; if (this.eco) { this.eco.geometry = this.malla.geometry; this.eco.position.copy(this.malla.position); this.eco.rotation.copy(this.malla.rotation); this.eco.scale.copy(this.malla.scale); this.eco.visible = this.malla.visible; } }
}
/** Pose de una lista de claves [[pose, cuadros], …] en el cuadro c (24 por segundo). */
export function poseEn(claves, c, repite = false) { const L = claves.reduce((a, k) => a + k[1], 0); if (repite) c = ((c % L) + L) % L; for (const k of claves) { if (c < k[1]) return k[0]; c -= k[1]; } return claves[claves.length - 1][0]; }
