// El rival de un duelo: una vela que sube sola, con su cola de chispas. Se ve un poco a través de los muros para poder perseguirla.
import { AdditiveBlending, Group, Mesh, MeshBasicMaterial, type Scene } from 'three';
import { donde, type Duelo } from '../duelo.ts';
import { Talla } from './talla.ts';
const pieza = (f: (t: Talla) => void, color: number, opacity: number, muro = false): Mesh => { const t = new Talla(); f(t); const m = new Mesh(t.geometria(), new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, depthTest: !muro, blending: muro ? AdditiveBlending : 1 })); m.renderOrder = muro ? 8 : 7; return m; };
const COLA = 7;
export class Fantasma {
  private raiz = new Group(); private cola: Mesh[] = []; private llama: Mesh; private d: Duelo;
  constructor(d: Duelo, escena: Scene) {
    this.d = d; const cera = (t: Talla): void => { t.prisma(0, 0, 0, 0.62, 0.62, 0.54, 0.54, 1.25); }, fuego = (t: Talla): void => { t.prisma(0, 1.35, 0, 0.12, 0.12, 0.46, 0.46, 0.26).prisma(0, 1.61, 0, 0.46, 0.46, 0.03, 0.03, 0.62); };
    this.llama = pieza(fuego, 0x7fe8ff, 0.95); this.raiz.add(pieza(cera, 0xd6f4ff, 0.6), this.llama, pieza((t) => { cera(t); fuego(t); }, 0x2f7f9c, 0.3, true)); for (let i = 0; i < COLA; i++) { const m = pieza((t) => { t.prisma(0, -0.2, 0, 0.02, 0.02, 0.3, 0.3, 0.2).prisma(0, 0, 0, 0.3, 0.3, 0.02, 0.02, 0.2); }, 0x7fe8ff, 0.5 * (1 - i / COLA)); this.cola.push(m); escena.add(m); } escena.add(this.raiz);
  }
  actualizar(t: number, ojo: { x: number; y: number; z: number }): void {
    const p = donde(this.d, t), cerca = Math.hypot(p.x - ojo.x, p.y - ojo.y, p.z - ojo.z) < 2.2; this.raiz.visible = !cerca && !(p.fin && !this.d.gano && t > this.d.t + 2); this.raiz.position.set(p.x, p.y + Math.sin(t * 5) * 0.06, p.z); this.raiz.rotation.y = t * 1.4; this.llama.scale.y = 1 + 0.12 * Math.sin(t * 19);
    this.cola.forEach((m, i) => { const q = donde(this.d, t - (i + 1) * 0.16); m.visible = this.raiz.visible && !p.fin; m.position.set(q.x, q.y + 0.9, q.z); m.scale.setScalar(1 - i / (COLA + 2)); });
  }
  soltar(): void { for (const o of [this.raiz, ...this.cola]) { o.removeFromParent(); o.traverse((x) => { if (x instanceof Mesh) { x.geometry.dispose(); (x.material as MeshBasicMaterial).dispose(); } }); } }
}
