// Los guanteletes: el puño de todas las armas, la mano abierta que se apoya en un borde y la que se cuelga de una barra.
// Las dos últimas se clavan a un punto del mundo: mientras agarran, la que se mueve es la cámara.
import { Group, Matrix4, Mesh, Quaternion, Vector3, type Material, type PerspectiveCamera } from 'three';
import { N } from '../sim/numeros.ts';
import type { Barra } from '../sim/barras.ts';
import type { Jugador } from '../sim/jugador.ts';
import { cruz, lim, largo, v3, type V3 } from '../sim/vec.ts';
import { CUERO, HUECO, LATON, METAL, TELA } from './arsenal.ts';
import { en, mt } from './forja.ts';
import { Talla } from './talla.ts';

/** Guantelete cerrado sobre un mango vertical: cuatro dedos articulados con sus placas, pulgar, dorso y puño. */
export function mano(t: Talla, x: number, y: number, z: number, lado: number): void {
  t.extra = [0, 0, 0]; const p = (a: number, b: number, c: number): V3 => v3(x + lado * a, y + b, z + c), Y = v3(0, 1);
  t.tinte(CUERO, 1.4).tubo([p(0.004, -0.004, 0.085), p(0.012, 0, 0.05), p(0.022, 0, 0.012), p(0.02, 0, -0.018)], [[0.031, 0.036], [0.03, 0.04], [0.025, 0.045], [0.014, 0.043]], 12, { arriba: Y, e: 2.6 });
  for (let i = 0; i < 4; i++) {
    const h = 0.032 - i * 0.0215, k = i === 0 || i === 3 ? 0.93 : 1.03, g = 0.0112; t.tinte(CUERO, 1.7).tubo([p(0.026, h, 0.002), p(0.031 * k, h, -0.024), p(0.016, h, -0.052 * k), p(-0.018, h, -0.054 * k), p(-0.038, h, -0.032), p(-0.03, h, -0.008)], [g, g * 1.05, g, g * 0.95, g * 0.9, g * 0.7], 8, { arriba: Y, pasos: 3 });
    t.tinte(METAL, 1.5).tubo([p(0.031, h, 0.012), p(0.0375 * k, h, -0.01), p(0.034 * k, h, -0.03)], [[0.006, 0.0095], [0.0075, 0.0108], [0.005, 0.0095]], 7, { arriba: Y, pasos: 2, cantos: [0] }); t.tinte(METAL, 1.25).tubo([p(0.026, h, -0.044 * k), p(0.004, h, -0.064 * k), p(-0.016, h, -0.0635 * k)], [[0.005, 0.009], [0.0068, 0.0103], [0.004, 0.008]], 7, { arriba: Y, pasos: 2 });
    t.tinte(LATON, 0.8).remache(p(0.0445 * k, h, -0.009), v3(lado), 0.0042);
  }
  t.tinte(CUERO, 1.7).tubo([p(-0.004, 0.026, 0.045), p(-0.026, 0.04, 0.02), p(-0.034, 0.043, -0.012), p(-0.022, 0.041, -0.036)], [0.0135, 0.0135, 0.0115, 0.008], 8, { arriba: Y, pasos: 3 }); t.tinte(METAL, 1.4).tubo([p(-0.03, 0.044, 0.018), p(-0.0405, 0.0475, -0.004)], [[0.0085, 0.0105], [0.006, 0.0095]], 7, { arriba: Y, pasos: 1 });
  en(t, mt(x + lado * 0.043, y, z + 0.036, 0, lado * (Math.PI / 2 + 0.16), 0), () => { t.tinte(METAL, 1.5).placa([[-0.034, -0.03], [0.02, -0.04], [0.036, 0], [0.02, 0.04], [-0.034, 0.03]], 0.009, 0.0045); t.tinte(LATON, 0.75).placa([[-0.018, -0.006], [0.004, -0.017], [0.02, 0], [0.004, 0.017], [-0.018, 0.006]], 0.005, 0.002, 0.0055); });
  t.tinte(METAL, 1.2).tubo([p(0.004, -0.004, 0.052), p(0.002, -0.004, 0.064), p(0, -0.005, 0.082), p(-0.001, -0.005, 0.096), p(-0.002, -0.006, 0.104)], [[0.032, 0.038], [0.037, 0.043], [0.036, 0.041], [0.025, 0.029], [0.006, 0.007]], 14, { arriba: Y, pasos: 2 }); t.tinte(LATON, 0.8).tubo([p(0.002, -0.004, 0.06), p(0.002, -0.004, 0.068)], [[0.0385, 0.0445], [0.0385, 0.0445]], 14, { arriba: Y, pasos: 1, cantos: true, tapas: false });
}
/** Antebrazo a lo largo de +Z: nace en la muñeca y se orienta cada cuadro hacia el hombro, así ningún gesto lo despega. */
export function antebrazo(): Talla {
  const t = new Talla(); t.extra = [0, 0, 0]; t.tinte(TELA, 1.3).torno([[0.04, 0], [0.052, 0.05], [0.06, 0.3], [0.076, 0.33], [0.07, 0.37], [0.086, 0.42], [0.079, 0.47], [0.1, 0.54], [0.092, 0.6], [0.115, 0.7], [0.11, 0.82]], 14, { sombra: [1, 1, 0.5, 1.1, 0.6, 1.1, 0.6, 1.1, 0.6, 1, 1] });
  t.tinte(METAL, 1.5).cuerpo([[0.05, 0.057, 0.054], [0.064, 0.063, 0.06], [0.17, 0.07, 0.066], [0.28, 0.077, 0.073], [0.3, 0.071, 0.067]], 2.5, 18, { cantos: [1, 3], tapas: false }); t.tinte(CUERO, 1.7); for (const y of [0.11, 0.235]) t.cuerpo([[y - 0.011, 0.066 + y * 0.04, 0.062 + y * 0.04], [y - 0.008, 0.07 + y * 0.04, 0.066 + y * 0.04], [y + 0.008, 0.071 + y * 0.04, 0.067 + y * 0.04], [y + 0.011, 0.066 + y * 0.04, 0.062 + y * 0.04]], 2.5, 16, { tapas: false });
  for (const a of [0, Math.PI]) en(t, mt(0, 0, 0, 0, a, 0), () => t.tinte(0xffd51f, 0.95).placa([[-0.012, 0.07], [0.012, 0.07], [0.02, 0.2], [0.03, 0.29], [0, 0.325], [-0.03, 0.29], [-0.02, 0.2]], 0.012, 0.004, 0.073));
  t.tinte(0xf4efe2); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2, n = v3(Math.sin(a), Math.cos(a)); t.tubo([v3(n.x * 0.07, n.y * 0.066, 0), v3(n.x * 0.095, n.y * 0.091, 0)].map((p) => v3(p.x, 0.265, p.y)), [0.0125, 0.0004], 4, { pasos: 1, suave: false }); } // muñequera de púas
  t.tinte(LATON, 0.75).torno([[0.055, 0.012], [0.062, 0.018], [0.062, 0.034], [0.055, 0.04]], 16, { cantos: [1, 2], tapas: false }).torno([[0.072, 0.306], [0.079, 0.31], [0.079, 0.326], [0.072, 0.33]], 16, { cantos: [1, 2], tapas: false });
  return t;
}
/** Mano abierta, palma abajo: el origen es donde apoya, los dedos van hacia −Z y se doblan apenas sobre la piedra. La muñeca sale alta, hacia +Z. */
export function palma(t: Talla, lado: number): void {
  t.extra = [0, 0, 0]; const p = (a: number, b: number, c: number): V3 => v3(lado * a, b, c), Y = v3(0, 1);
  t.tinte(CUERO, 1.4).tubo([p(0.002, 0.052, 0.088), p(0, 0.034, 0.05), p(0, 0.022, 0.012), p(0, 0.02, -0.028), p(0, 0.018, -0.044)], [[0.034, 0.028], [0.041, 0.025], [0.046, 0.021], [0.046, 0.018], [0.041, 0.013]], 12, { arriba: Y, e: 2.6 });
  for (let i = 0; i < 4; i++) { // índice adentro, meñique afuera
    const x = -0.034 + i * 0.0225, l = [0.066, 0.076, 0.07, 0.054][i], ab = (i - 1.4) * 0.1, g = 0.0112, q = (k: number, y: number): V3 => p(x + ab * l * k, y, -0.038 - l * k);
    t.tinte(CUERO, 1.7).tubo([q(0, 0.02), q(0.36, 0.027), q(0.72, 0.019), q(1, 0.009)], [g, g * 1.02, g * 0.95, g * 0.72], 8, { arriba: Y, pasos: 3 });
    t.tinte(METAL, 1.5).tubo([q(-0.06, 0.03), q(0.17, 0.037), q(0.36, 0.036)], [[0.0095, 0.006], [0.0108, 0.0068], [0.009, 0.005]], 7, { arriba: Y, pasos: 2, cantos: [0] }); t.tinte(METAL, 1.25).tubo([q(0.44, 0.034), q(0.6, 0.0305), q(0.78, 0.0245)], [[0.009, 0.005], [0.0098, 0.006], [0.008, 0.004]], 7, { arriba: Y, pasos: 2 });
    t.tinte(LATON, 0.8).remache(q(0.02, 0.0425), Y, 0.0042);
  }
  t.tinte(CUERO, 1.7).tubo([p(-0.03, 0.026, 0.04), p(-0.056, 0.022, 0.014), p(-0.07, 0.016, -0.014), p(-0.073, 0.01, -0.036)], [0.0145, 0.0135, 0.0115, 0.008], 8, { arriba: Y, pasos: 3 }); t.tinte(METAL, 1.4).tubo([p(-0.055, 0.033, 0.018), p(-0.07, 0.0275, -0.008)], [[0.0105, 0.0065], [0.0095, 0.005]], 7, { arriba: Y, pasos: 1 });
  en(t, mt(0, 0.0435, 0.014, -Math.PI / 2 + 0.2), () => { t.tinte(METAL, 1.5).placa([[-0.036, -0.036], [0.036, -0.036], [0.044, 0.018], [0, 0.036], [-0.044, 0.018]], 0.009, 0.0045); t.tinte(LATON, 0.75).placa([[-0.006, -0.02], [0.006, -0.02], [0.016, 0.004], [0, 0.022], [-0.016, 0.004]], 0.005, 0.002, 0.0055); });
  t.tinte(METAL, 1.2).tubo([p(0, 0.035, 0.05), p(0, 0.041, 0.063), p(0, 0.05, 0.082), p(0, 0.057, 0.097), p(0, 0.061, 0.106)], [[0.042, 0.03], [0.047, 0.037], [0.044, 0.037], [0.031, 0.027], [0.007, 0.006]], 14, { arriba: Y, pasos: 2 }); t.tinte(LATON, 0.8).tubo([p(0, 0.0405, 0.061), p(0, 0.0435, 0.069)], [[0.0485, 0.0385], [0.0485, 0.0385]], 14, { arriba: Y, pasos: 1, cantos: true, tapas: false });
}
const Yo = new Vector3(0, 1, 0), suave = (k: number): number => { const x = lim(k, 0, 1); return x * x * (3 - 2 * x); };
/** El brazo izquierdo libre. Vive en la escena del arma, pero su lugar sale de un punto del castillo visto por la cámara de verdad. */
export class Garra {
  /** Cuánto ocupa el brazo, de 0 a 1: el arma de esa mano le deja lugar. */ k = 0;
  private abierta: Mesh; private puno: Mesh; private manga: Mesh; private hombro = new Vector3(-0.42, -0.62, 0.12); private pos = new Vector3(-0.4, -0.7, -0.3); private giro = new Quaternion(); private inv = new Quaternion(); private o = new Vector3(); private X = new Vector3(); private Y = new Vector3(); private Z = new Vector3(); private m4 = new Matrix4(); private asa = 0; private asaMeta = 0; private de: Barra | null = null; private t = 9; private suelta = true; private canto: { p: V3; n: V3; t: number } | null = null; private abre = false;
  constructor(escena: Group['parent'] & object, mat: Material) {
    const a = new Talla(), b = new Talla(); palma(a, -1); mano(b, 0, 0, 0, -1); this.abierta = new Mesh(a.geometria(), mat); this.puno = new Mesh(b.geometria().translate(0, 0, -HUECO), mat); this.manga = new Mesh(antebrazo().geometria().rotateX(Math.PI / 2), mat); this.puno.scale.setScalar(1.22); this.abierta.scale.setScalar(1.12);
    for (const m of [this.abierta, this.puno, this.manga]) { m.visible = false; escena.add(m); }
  }
  /** Un borde: la mano va al canto, un poco a la izquierda. */
  apoyar(p: V3, n: V3): void { this.canto = { p, n, t: 0 }; }
  /** Un punto del mundo, en la escena del arma: mismo lugar en pantalla que en el castillo aunque cambie el campo de visión. */
  private ver(p: V3, cam: PerspectiveCamera, brazo: PerspectiveCamera): Vector3 { this.o.set(p.x, p.y, p.z).applyMatrix4(cam.matrixWorldInverse); this.o.z *= Math.tan((cam.fov * Math.PI) / 360) / Math.tan((brazo.fov * Math.PI) / 360); return this.o; }
  private dir(v: V3, a: Vector3): Vector3 { return a.set(v.x, v.y, v.z).applyQuaternion(this.inv); }
  actualizar(j: Jugador, dt: number, cam: PerspectiveCamera, brazo: PerspectiveCamera): void {
    this.inv.copy(cam.quaternion).invert(); const der = this.X.set(1, 0, 0).applyQuaternion(cam.quaternion), R = v3(der.x, der.y, der.z); let meta: Vector3 | null = null, fuerza = 0, abre = false; const q = j.barra;
    const cerca = q ? q.r : !j.enSuelo && !j.riel && !j.trepa ? this.proxima(j) : null;
    if (cerca) { // colgado, o por colgarse: el puño va al caño
      const b = cerca, M = v3(j.pos.x, j.pos.y + N.barra.mano, j.pos.z), s = q ? q.s : lim((M.x - b.p.x) * b.u.x + (M.z - b.p.z) * b.u.z, b.s0, b.s1), lado = R.x * b.u.x + R.z * b.u.z; this.asaMeta = lim(s - 0.2 * lado, -b.largo / 2 + 0.1, b.largo / 2 - 0.1);
      if (this.de !== b) { this.de = b; this.asa = this.asaMeta; this.suelta = false; } if (Math.abs(this.asaMeta - this.asa) > 0.34) this.suelta = true; if (this.suelta) { this.asa += (this.asaMeta - this.asa) * Math.min(1, dt * 22); if (Math.abs(this.asaMeta - this.asa) < 0.02) this.suelta = false; } // cambia el agarre de a pasos: la mano no patina
      const p = v3(b.p.x + b.u.x * this.asa, b.p.y, b.p.z + b.u.z * this.asa); meta = this.ver(p, cam, brazo); fuerza = q ? 1 : lim(1.5 - largo(v3(M.x - p.x, M.y - p.y, M.z - p.z)) / 1.9, 0, 1); const sg = lado < 0 ? -1 : 1; this.dir(v3(b.u.x * sg, 0, b.u.z * sg), this.Y).normalize();
      this.Z.copy(this.hombro).sub(meta).normalize(); this.Z.addScaledVector(this.Y, -this.Z.dot(this.Y)).normalize(); this.X.crossVectors(this.Y, this.Z); this.m4.makeBasis(this.X, this.Y, this.Z); this.canto = null;
    } else this.de = null;
    const c = this.canto; if (!cerca && c) { // apoyado: queda clavado al canto hasta que el cuerpo lo deja atrás
      c.t += dt; const l = cruz(v3(0, 1, 0), c.n), sg = l.x * R.x + l.z * R.z < 0 ? -1 : 1, p = v3(c.p.x + l.x * sg * -0.24 - c.n.x * 0.09, c.p.y + 0.005, c.p.z + l.z * sg * -0.24 - c.n.z * 0.09); meta = this.ver(p, cam, brazo); if (c.t > 0.36) { this.canto = null; meta = null; } else { // un canto bajo queda fuera de cuadro: la mano se apoya más adentro, donde se ve, y al empujar se va hacia abajo
        meta.z = Math.min(meta.z, -0.62); const baja = -0.4 - 1.15 * suave((c.t - 0.12) / 0.2); meta.y = Math.max(meta.y, baja * -meta.z); meta.x = lim(meta.x, 0.5 * meta.z, 0.26 * meta.z);
        fuerza = 1; abre = true; this.dir(c.n, this.Z); this.dir(v3(0, 1, 0), this.Y); this.X.copy(this.hombro).sub(meta); this.X.addScaledVector(this.Y, -this.X.dot(this.Y)).normalize(); this.Z.multiplyScalar(0.45).add(this.X).normalize(); // la muñeca no se quiebra: los dedos siguen al brazo
        this.X.crossVectors(this.Y, this.Z); this.m4.makeBasis(this.X, this.Y, this.Z); }
    }
    if (meta) { // el brazo no se estira: sobre la misma línea de vista, la mano se acerca hasta donde llega
      const H = this.hombro, L = 0.86, aa = meta.lengthSq(), ah = meta.dot(H), D = ah * ah - aa * (H.lengthSq() - L * L), f = D > 0 ? (ah + Math.sqrt(D)) / aa : ah / aa; if (f < 1) meta.multiplyScalar(f); if (meta.length() < 0.5) meta.setLength(0.5);
      if (!abre) { const alto = suave((Math.atan2(meta.y, Math.max(0.01, -meta.z)) - 0.42) / 0.4); meta.lerp(ARRIBA, meta.z > -0.05 ? 1 : alto); } } // lo que queda sobre la cabeza no se ve: el brazo sube por el costado
    if (meta) { if (this.k < 0.05) { this.pos.set(-0.34, -0.62, -0.42); this.giro.setFromRotationMatrix(this.m4); this.t = 0; } this.abre = abre; }
    this.t += dt; this.k += ((meta ? fuerza : 0) - this.k) * Math.min(1, dt * (meta ? 34 : 13)); if (!meta && this.k < 0.02) this.k = 0;
    if (meta) { const v = fuerza >= 1 && this.t > 0.09 && this.k > 0.9 ? 1 : Math.min(1, dt * 34); this.pos.lerp(meta, v * suave(0.35 + fuerza)); this.giro.slerp(QT.setFromRotationMatrix(this.m4), Math.min(1, dt * 40)); } else if (this.k) { this.pos.x += (-0.6 - this.pos.x) * Math.min(1, dt * 14); this.pos.y -= dt * 2.8; this.pos.z += (-0.4 - this.pos.z) * Math.min(1, dt * 14); }
    const ve = this.k > 0.03; this.abierta.visible = ve && this.abre; this.puno.visible = ve && !this.abre; this.manga.visible = ve; if (!ve) return; const h = this.abre ? this.abierta : this.puno; h.position.copy(this.pos); h.quaternion.copy(this.giro);
    this.manga.position.set(0, this.abre ? 0.062 : 0, this.abre ? 0.085 : 0.05 - HUECO).multiplyScalar(h.scale.x).applyQuaternion(this.giro).add(this.pos); this.manga.up.copy(Yo); this.manga.lookAt(this.hombro);
  }
  /** La barra que está por alcanzar: el brazo ya va subiendo. */
  private proxima(j: Jugador): Barra | null {
    if (j.vel.y > N.barra.sube) return null; for (const b of j.barras) { const x = b.p.x - j.pos.x, y = b.p.y - j.pos.y - N.barra.mano, z = b.p.z - j.pos.z, f = x * b.n.x + z * b.n.z, s = x * b.u.x + z * b.u.z, v = j.vel.x * b.n.x + j.vel.z * b.n.z; if (Math.abs(s) < b.largo / 2 + 0.2 && f * v > 0 && Math.abs(f) < 2.6 && Math.abs(y) < 1.3) return b; } return null;
  }
  soltar(): void { for (const m of [this.abierta, this.puno, this.manga]) m.geometry.dispose(); }
}
const QT = new Quaternion(), ARRIBA = new Vector3(-0.4, 0.5, -0.44);
