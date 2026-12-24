// El compañero en el castillo, de cuerpo entero. Se adivina a través de los muros para no perderlo.
import { AdditiveBlending, Group, Mesh, MeshBasicMaterial, type Scene, type ShaderMaterial } from 'three';
import type { Socio } from '../sim/pareja.ts';
import type { ClaseId } from '../sim/clases.ts';
import { matContorno, suavizar } from './figuras.ts';
import { P } from './paleta.ts';
import { HEROES } from './heroes.ts';
import { matEnemigo } from './materiales.ts';

/** Un Daybreaker armado: cuerpo, lo que cuelga y lo que brilla. */
export class Heroico {
  raiz = new Group(); cuerpo = new Group(); private cola: Mesh; private alma: Mesh; mat: ShaderMaterial = matEnemigo(1.9); private linea = matContorno(P.tinta); private t = 0; private lento = 0;
  constructor(clase: ClaseId) { const h = HEROES[clase], a = new Mesh(h.cuerpo(), this.mat); this.cola = new Mesh(h.cola(), this.mat); this.cola.position.y = h.cuello; this.alma = new Mesh(h.alma(), this.mat); a.castShadow = this.cola.castShadow = true; for (const m of [a, this.cola]) m.add(new Mesh(suavizar(m.geometry), this.linea)); this.cuerpo.add(a, this.cola, this.alma); this.raiz.add(this.cuerpo); }
  /** `v`: rapidez, `suelo`: pisa, `baja`: se desliza. */
  mover(dt: number, v: number, suelo: boolean, baja: boolean, y: number): void {
    const k = 1 - Math.exp(-dt * 20); this.t += dt; this.lento += (Math.min(1, v / 14) - this.lento) * (1 - Math.exp(-dt * 6)); this.cuerpo.rotation.x += ((baja ? -0.9 : Math.min(0.32, v * 0.022)) - this.cuerpo.rotation.x) * k; const paso = suelo && v > 1; this.cuerpo.position.y = paso ? Math.abs(Math.sin(this.t * 9)) * 0.09 : 0; this.cuerpo.rotation.z = paso ? Math.sin(this.t * 9) * 0.05 : 0; const q = 1 + (paso ? 0 : 0.012 * Math.sin(this.t * 2.2)); this.cuerpo.scale.set(1, q, 1);
    this.cola.rotation.set(0.05 + this.lento * 1.1 + 0.07 * Math.sin(this.t * (3 + this.lento * 9)), 0.06 * Math.sin(this.t * 1.7), 0); this.mat.uniforms.uY.value = y;
  }
  soltar(): void { this.raiz.removeFromParent(); this.raiz.traverse((x) => { if (x instanceof Mesh) x.geometry.dispose(); }); this.mat.dispose(); this.linea.dispose(); }
}
export class Companero {
  private h: Heroico; private s: Socio; private luz: MeshBasicMaterial;
  constructor(s: Socio, clase: ClaseId, escena: Scene) {
    this.s = s; this.h = new Heroico(clase); this.luz = new MeshBasicMaterial({ color: HEROES[clase].color, transparent: true, opacity: 0.14, depthTest: false, depthWrite: false, blending: AdditiveBlending }); const m = new Mesh((this.h.cuerpo.children[0] as Mesh).geometry, this.luz); m.renderOrder = 8; this.h.cuerpo.add(m); escena.add(this.h.raiz); const p = s.j.pos; this.h.raiz.position.set(p.x, p.y, p.z);
  }
  actualizar(dt: number): void {
    const j = this.s.j, R = this.h.raiz, k = 1 - Math.exp(-dt * 20), r = R.position, d = Math.hypot(j.pos.x - r.x, j.pos.y - r.y, j.pos.z - r.z); if (d > 9) r.set(j.pos.x, j.pos.y, j.pos.z); else r.set(r.x + (j.pos.x - r.x) * k, r.y + (j.pos.y - r.y) * k, r.z + (j.pos.z - r.z) * k);
    const a = Math.atan2(Math.sin(j.yaw - R.rotation.y), Math.cos(j.yaw - R.rotation.y)); R.rotation.y += a * k; this.h.mover(dt, Math.hypot(j.vel.x, j.vel.z), j.enSuelo, j.slide, r.y);
  }
  soltar(): void { this.h.soltar(); this.luz.dispose(); }
}
