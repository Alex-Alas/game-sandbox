// Personajes por poses horneadas, con animación de stop motion: cada clave se DUPLICA (la pose se sostiene) y la
// siguiente se coloca separada (el salto dura un pedacito). Sin eso, la interpolación deja todo flotando.
import * as T from 'three';
const b64 = (s, C) => { const a = atob(s), u = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); return new C(u.buffer); };
const rgb = (x) => { if (x.length === 4) x = '#' + [...x.slice(1)].map(q => q + q).join(''); return [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255); };

/** Cómo se mueve todo lo animado. sosten: parte de cada clave que la pose queda quieta (0 = suave, 1 = salto seco).
 *  fps: 0 = respeta las claves del clip; si no, muestrea a esos cuadros por segundo. raiz: cuadros por segundo del giro y, en los enemigos, del desplazamiento. */
export const MOV = { sosten: .72, fps: 0, raiz: 12 };

const pinta = (m, colores) => {
  const vp = m.vp, n = vp.length, cl = new Float32Array(n * 3), cd = new Float32Array(n * 3), pal = m.partes.map(p => (colores[p] || ['#888888', '#333333']).map(rgb));
  for (let i = 0; i < n; i++) { cl.set(pal[vp[i]][0], i * 3); cd.set(pal[vp[i]][1], i * 3); }
  return { ...m, cl: new T.BufferAttribute(cl, 3), cd: new T.BufferAttribute(cd, 3) };
};
/** m: modelo exportado { vp, tri, partes, clips, poses }. colores: { parte: [luz, sombra] } */
export function preparaModelo(m, colores) {
  const vp = b64(m.vp, Uint8Array), indice = new T.BufferAttribute(b64(m.tri, Uint16Array), 1), id = new T.BufferAttribute(Float32Array.from(vp, x => x + 1), 1);
  const poses = m.poses.map(p => { const g = new T.BufferGeometry(); g.setIndex(indice); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(b64(p, Int16Array), x => x / 4096), 3)); g.computeVertexNormals(); g.computeBoundingBox(); return { p: g.attributes.position, n: g.attributes.normal, min: g.boundingBox.min.y, max: g.boundingBox.max.y }; });
  const clip = Object.fromEntries(m.clips.map(c => [c.nombre, c.claves.map(([a, d]) => [a, d])]));
  return pinta({ id: m.id, nombre: m.nombre, alto: m.alto, partes: m.partes, clips: m.clips, clip, vp, indice, pid: id, poses }, colores);
}
/** El mismo modelo con otros colores: comparte las poses, así un enemigo nuevo no pesa nada. */
export const conColores = (modelo, colores) => pinta(modelo, colores);

/** Qué pose va en el segundo t de un clip [[pose, cuadros a 24/s], …] → { a, b, k, i }: de a hacia b, k de 0 a 1; i = clave. */
export function muestra(claves, t, { repite = false, dur = 0, sosten = MOV.sosten, fps = MOV.fps } = {}) {
  const L = claves.reduce((s, k) => s + k[1], 0); let c = dur ? t / dur * L : t * 24; if (fps) c = Math.floor(c * fps / 24) * 24 / fps + .001;
  if (repite) c = ((c % L) + L) % L;
  for (let i = 0; i < claves.length; i++) { const [a, d] = claves[i]; if (c < d) { const q = claves[i + 1] ?? (repite ? claves[0] : claves[i]), u = c / d; return { a, b: q[0], k: u <= sosten ? 0 : (u - sosten) / (1 - sosten), i }; } c -= d; }
  const a = claves[claves.length - 1][0]; return { a, b: a, k: 0, i: claves.length };
}

export class Actor {
  constructor(motor, modelo, { escala = 1, piedra = false, tapado = false, apoya = false, raiz = false } = {}) {
    this.u = { uGolpe: { value: 0 }, uPiedra: { value: +piedra }, uTapado: { value: 0 }, uVelo: { value: 0 }, uMez: { value: 0 } }; Object.assign(this, { modelo, escala, apoya, raiz, ult: 0, clip: null, desde: 0, fijo: null });
    this.geo = new T.BufferGeometry(); this.viste(modelo); this.pose(0, 0, 0);
    this.malla = new T.Mesh(this.geo, motor.material(this.u, true)); this.malla.scale.setScalar(escala); this.malla.frustumCulled = false; this.malla.rotation.order = 'YXZ'; this.malla.renderOrder = tapado ? 10 : 0; motor.escena.add(this.malla);
    if (tapado) { const m = motor.material({ ...this.u, uTapado: { value: 1 } }, true); m.depthFunc = T.GreaterDepth; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetUnits = -190000; /* solo si lo que tapa está a más de ~1 m */ this.eco = new T.Mesh(this.geo, m); this.eco.renderOrder = 9; this.eco.frustumCulled = false; this.eco.userData.sinSombra = true; motor.escena.add(this.eco); } // silueta cuando algo lo tapa
  }
  viste(modelo) { this.modelo = modelo; this.geo.setIndex(modelo.indice); for (const k of ['cl', 'cd', 'pid']) this.geo.setAttribute(k, modelo[k]); }
  pose(a, b, k) { const P = this.modelo.poses; this.min = P[a].min + (P[b].min - P[a].min) * k; if (k > .5) [a, b, k] = [b, a, 1 - k]; const g = this.geo; g.setAttribute('position', P[a].p); g.setAttribute('normal', P[a].n); g.setAttribute('posB', P[b].p); g.setAttribute('norB', P[b].n); this.u.uMez.value = k; }
  /** Avanza el clip y devuelve la clave en curso. t: segundos desde que empezó. El cambio de clip también salta desde la pose que se veía. */
  anima(claves, t, o = {}) {
    const q = muestra(claves, t, o), s = o.sosten ?? MOV.sosten; if (claves !== this.clip || t < this.antes) { this.clip = claves; this.desde = this.ult; this.nuevo = t; } this.antes = t;
    const e = t - this.nuevo, d = .07 * (1 - s) + .012; if (e < d && this.desde !== q.a) this.pose(this.desde, q.a, e / d); else { this.pose(q.a, q.b, q.k); this.ult = q.a; } return q;
  }
  /** Ubica al personaje. reloj: segundos de juego; con él, giro, estirón y (si raiz) lugar cambian a MOV.raiz cuadros por segundo. o: { est, golpe, ladeo, hunde } */
  pon(x, y, z, giro, { est = 1, golpe = 0, ladeo = 0, hunde = 0, reloj = null, corta = false } = {}) {
    const P = Math.PI / 12, tic = reloj == null || !MOV.raiz ? null : Math.floor(reloj * MOV.raiz); if (tic === null || corta || !this.fijo || tic !== this.fijo.tic) this.fijo = { tic, x, y, z, giro: tic === null ? giro : Math.round(giro / P) * P, est, ladeo, hunde }; const f = this.fijo; if (!this.raiz) { f.x = x; f.y = y; f.z = z; }
    const s = this.escala, m = this.malla; m.position.set(f.x, f.y - f.hunde, f.z); m.rotation.set(f.ladeo, f.giro, 0); m.scale.set(s / Math.sqrt(f.est), s * f.est, s / Math.sqrt(f.est)); this.u.uGolpe.value = golpe; if (this.apoya) m.position.y -= this.min * s * f.est;
    if (this.eco) { this.eco.position.copy(m.position); this.eco.rotation.copy(m.rotation); this.eco.scale.copy(m.scale); this.eco.visible = m.visible; }
  }
}
