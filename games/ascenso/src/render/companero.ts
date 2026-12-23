// El compañero en el castillo: capa del color de su oficio y una vela por cabeza. Se adivina a través de los muros para no perderlo.
import { AdditiveBlending, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, type Scene } from 'three';
import type { Socio } from '../sim/pareja.ts';
import type { ClaseId } from '../sim/clases.ts';
import { Talla } from './talla.ts';
const CAPA: Record<ClaseId, number> = { cazador: 0xe8642c, artillera: 0x3f9b57, pendulo: 0x3f74d6, hilandera: 0xb23f9c, veladora: 0xf2c23e } as Record<ClaseId, number>;
export class Companero {
  private raiz = new Group(); private cuerpo = new Group(); private llama: Mesh; private s: Socio; private t = 0;
  constructor(s: Socio, clase: ClaseId, escena: Scene) {
    this.s = s; const c = CAPA[clase] ?? 0xe8642c, pieza = (f: (t: Talla) => void, m: MeshBasicMaterial | MeshLambertMaterial): Mesh => { const t = new Talla(); f(t); return new Mesh(t.geometria(), m); };
    const capa = (t: Talla): void => { t.tinte(c, 0.45).prisma(0, 0, 0, 1.12, 0.96, 1.02, 0.87, 0.16).tinte(c).prisma(0, 0.16, 0, 1.02, 0.87, 0.7, 0.56, 0.62).tinte(0xf9d545).prisma(0, 0.74, 0, 0.74, 0.6, 0.74, 0.6, 0.1).tinte(c, 0.85).prisma(0, 0.84, 0, 0.66, 0.52, 0.86, 0.6, 0.34).tinte(0x2a2145).prisma(0, 1.18, 0, 0.92, 0.66, 0.5, 0.46, 0.2); for (const l of [-1, 1]) t.tinte(c, 0.7).prisma(l * 0.52, 0.5, 0.12, 0.2, 0.24, 0.26, 0.3, 0.62, 0, -0.1).tinte(0xfff3cf).prisma(l * 0.52, 0.38, 0.12, 0.17, 0.2, 0.17, 0.2, 0.14); };
    const cera = (t: Talla): void => { t.tinte(0xfff3cf).prisma(0, 1.34, 0, 0.44, 0.44, 0.38, 0.38, 0.46).tinte(0xe9cf96).prisma(0.12, 1.58, 0.17, 0.09, 0.08, 0.12, 0.1, 0.24); }, fuego = (t: Talla): void => { t.prisma(0, 0, 0, 0.1, 0.1, 0.34, 0.34, 0.2).prisma(0, 0.2, 0, 0.34, 0.34, 0.03, 0.03, 0.46); };
    this.llama = pieza(fuego, new MeshBasicMaterial({ color: 0xffd66b })); this.llama.position.y = 1.84; const alma = pieza((t) => { capa(t); cera(t); }, new MeshBasicMaterial({ color: c, transparent: true, opacity: 0.12, depthTest: false, depthWrite: false, blending: AdditiveBlending })); alma.renderOrder = 8;
    this.cuerpo.add(pieza((t) => { capa(t); cera(t); }, new MeshLambertMaterial({ vertexColors: true, emissive: 0x1a1230 })), pieza((t) => { t.prisma(-0.09, 1.5, 0.19, 0.07, 0.04, 0.07, 0.04, 0.15).prisma(0.09, 1.5, 0.19, 0.07, 0.04, 0.07, 0.04, 0.15); }, new MeshBasicMaterial({ color: 0x11121f })), this.llama, alma); this.raiz.add(this.cuerpo); escena.add(this.raiz); const p = s.j.pos; this.raiz.position.set(p.x, p.y, p.z);
  }
  actualizar(dt: number): void {
    const j = this.s.j, k = 1 - Math.exp(-dt * 20), r = this.raiz.position, d = Math.hypot(j.pos.x - r.x, j.pos.y - r.y, j.pos.z - r.z); this.t += dt; if (d > 9) r.set(j.pos.x, j.pos.y, j.pos.z); else r.set(r.x + (j.pos.x - r.x) * k, r.y + (j.pos.y - r.y) * k, r.z + (j.pos.z - r.z) * k);
    const v = Math.hypot(j.vel.x, j.vel.z), a = Math.atan2(Math.sin(j.yaw - this.raiz.rotation.y), Math.cos(j.yaw - this.raiz.rotation.y)); this.raiz.rotation.y += a * k; this.cuerpo.rotation.x += ((j.slide ? -0.9 : Math.min(0.32, v * 0.022)) - this.cuerpo.rotation.x) * k; this.cuerpo.position.y = j.enSuelo && v > 1 ? Math.abs(Math.sin(this.t * 9)) * 0.09 : 0; this.llama.scale.y = 1 + 0.14 * Math.sin(this.t * 19);
  }
  soltar(): void { this.raiz.removeFromParent(); this.raiz.traverse((x) => { if (x instanceof Mesh) { x.geometry.dispose(); (x.material as MeshBasicMaterial).dispose(); } }); }
}
