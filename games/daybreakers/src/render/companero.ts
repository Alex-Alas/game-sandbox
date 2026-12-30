// El compañero en el castillo, de cuerpo entero. Se adivina a través de los muros para no perderlo.
import { AdditiveBlending, DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry, type Scene, type ShaderMaterial } from 'three';
import type { Socio } from '../sim/pareja.ts';
import type { ClaseId } from '../sim/clases.ts';
import { matContorno, suavizar } from './figuras.ts';
import { P } from './paleta.ts';
import { HEROES, aprontar, pielDe } from './heroes.ts';
import { matEnemigo } from './materiales.ts';

if (typeof window !== 'undefined') setTimeout(aprontar, 14000); // en los ratos libres, y después de los fondos de la selección para no demorarlos
/** Un Daybreaker armado: cuerpo, lo que cuelga y lo que brilla. */
export class Heroico {
  raiz = new Group(); cuerpo = new Group(); private cola: Mesh; private alma: Mesh; mat: ShaderMaterial; private linea: ShaderMaterial; private t = 0; private lento = 0;
  constructor(clase: ClaseId) { const h = HEROES[clase], piel = pielDe(clase); this.mat = matEnemigo(1.9, piel); this.linea = matContorno(P.tinta, piel); const a = new Mesh(h.cuerpo(), this.mat); this.cola = new Mesh(h.cola(), this.mat); this.cola.position.y = h.cuello; this.alma = new Mesh(h.alma(), this.mat); a.castShadow = this.cola.castShadow = true; for (const m of [a, this.cola]) m.add(new Mesh(suavizar(m.geometry), this.linea)); this.cuerpo.add(a, this.cola, this.alma); this.raiz.add(this.cuerpo); }
  /** `v`: rapidez, `suelo`: pisa, `baja`: se desliza. */
  mover(dt: number, v: number, suelo: boolean, baja: boolean, y: number): void {
    const k = 1 - Math.exp(-dt * 20); this.t += dt; this.lento += (Math.min(1, v / 14) - this.lento) * (1 - Math.exp(-dt * 6)); this.cuerpo.rotation.x += ((baja ? -0.9 : Math.min(0.32, v * 0.022)) - this.cuerpo.rotation.x) * k; const paso = suelo && v > 1; this.cuerpo.position.y = paso ? Math.abs(Math.sin(this.t * 9)) * 0.09 : 0; this.cuerpo.rotation.z = paso ? Math.sin(this.t * 9) * 0.05 : 0; const q = 1 + (paso ? 0 : 0.012 * Math.sin(this.t * 2.2)); this.cuerpo.scale.set(1, q, 1);
    this.cola.rotation.set(0.05 + this.lento * 1.1 + 0.07 * Math.sin(this.t * (3 + this.lento * 9)), 0.06 * Math.sin(this.t * 1.7), 0); this.mat.uniforms.uY.value = y;
  }
  soltar(): void { this.raiz.removeFromParent(); this.raiz.traverse((x) => { if (x instanceof Mesh) x.geometry.dispose(); }); this.mat.dispose(); this.linea.dispose(); }
}
export class Companero {
  private h: Heroico; private s: Socio; private luz: MeshBasicMaterial; private arco: Mesh; private tArco = 9; private lado = 1; private tGesto = 9; private pose: 'golpe' | 'pie' | 'tiro' | 'giro' = 'tiro';
  constructor(s: Socio, clase: ClaseId, escena: Scene) {
    this.s = s; this.h = new Heroico(clase); this.luz = new MeshBasicMaterial({ color: HEROES[clase].color, transparent: true, opacity: 0.14, depthTest: false, depthWrite: false, blending: AdditiveBlending }); const m = new Mesh((this.h.cuerpo.children[0] as Mesh).geometry, this.luz); m.renderOrder = 8; this.h.cuerpo.add(m); this.arco = new Mesh(new RingGeometry(1.15, 1.75, 18, 1, -0.95, 1.9), new MeshBasicMaterial({ color: 0xfff3cf, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false, blending: AdditiveBlending })); this.arco.position.set(0, 1.15, 0.15); this.arco.visible = false; this.h.raiz.add(this.arco); escena.add(this.h.raiz); const p = s.j.pos; this.h.raiz.position.set(p.x, p.y, p.z);
  }
  /** Lo que acaba de hacer, en el cuerpo: se dobla con el tajo, se tira con la patada, recula con el disparo. */
  gesto(t: string): void {
    const q = t === 'corte' || t === 'tajo' || t === 'embiste' ? 'golpe' : t === 'patea' || t === 'suelta-pie' || t === 'patada' ? 'pie' : t === 'saludo' ? 'giro' : ['cohete', 'escopeta', 'fuelle', 'pegote', 'disco', 'aguja', 'polilla', 'vela', 'contra', 'salva'].includes(t) ? 'tiro' : null; if (!q) return;
    this.pose = q; this.tGesto = 0; if (q === 'golpe') { this.tArco = 0; this.lado *= -1; }
  }
  /** Dónde está ahora, ya suavizado. */ get lugar(): { x: number; y: number; z: number } { return this.h.raiz.position; }
  actualizar(dt: number, ojo?: { x: number; y: number; z: number }): void {
    const j = this.s.j, R = this.h.raiz, k = 1 - Math.exp(-dt * 20), r = R.position, d = Math.hypot(j.pos.x - r.x, j.pos.y - r.y, j.pos.z - r.z); if (d > 9) r.set(j.pos.x, j.pos.y, j.pos.z); else r.set(r.x + (j.pos.x - r.x) * k, r.y + (j.pos.y - r.y) * k, r.z + (j.pos.z - r.z) * k);
    const a = Math.atan2(Math.sin(j.yaw - R.rotation.y), Math.cos(j.yaw - R.rotation.y)); R.rotation.y += a * k; this.h.mover(dt, Math.hypot(j.vel.x, j.vel.z), j.enSuelo, j.slide, r.y);
    this.tGesto += dt; this.tArco += dt; const c = this.h.cuerpo, w = Math.max(0, 1 - this.tGesto / (this.pose === 'giro' ? 0.7 : this.pose === 'pie' ? 0.45 : 0.24)); c.rotation.y = 0; c.position.z = 0; if (w > 0) { if (this.pose === 'golpe') { c.rotation.y = this.lado * 1.1 * w * w; c.position.z = 0.35 * w; } else if (this.pose === 'pie') { c.rotation.x = -1.05 * Math.sin(Math.PI * Math.min(1, w * 1.1)); c.position.z = 0.5 * w; } else if (this.pose === 'tiro') { c.position.z = -0.22 * w; c.rotation.x -= 0.16 * w; } else { c.rotation.y = (1 - w) * Math.PI * 2; c.position.y += Math.sin(Math.PI * w) * 0.8; } }
    const A = this.arco, u = this.tArco / 0.2; A.visible = u < 1; if (u < 1) { A.rotation.set(-Math.PI / 2 + 0.35 * this.lado, 0, Math.PI / 2 + this.lado * (1.3 - 2.6 * u), 'YXZ'); (A.material as MeshBasicMaterial).opacity = 0.75 * (1 - u); }
    if (ojo) { const cerca = Math.hypot(ojo.x - r.x, ojo.z - r.z) < 1.25 && ojo.y > r.y - 0.6 && ojo.y < r.y + 3; R.visible = !cerca; } // pegado a la cámara no se dibuja: por dentro es una pared de tela
  }
  soltar(): void { this.h.soltar(); this.luz.dispose(); this.arco.geometry.dispose(); (this.arco.material as MeshBasicMaterial).dispose(); }
}
