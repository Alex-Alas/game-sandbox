// El compañero en el castillo, de cuerpo entero. Se adivina a través de los muros para no perderlo.
// El cuerpo es una sola malla con esqueleto (`huesos.ts`); qué pose lleva lo decide `ademanes.ts`. Las poses saltan de dibujo en dibujo como las criaturas; el lugar se desliza.
import { AdditiveBlending, type BufferGeometry, DoubleSide, GreaterDepth, Group, type Material, Mesh, MeshBasicMaterial, RingGeometry, type Scene, type ShaderMaterial, SkinnedMesh, Sphere, Vector3 } from 'three';
import type { Socio } from '../sim/pareja.ts';
import type { ClaseId } from '../sim/clases.ts';
import type { Fase } from '../sim/cine.ts';
import { actuar, planta } from './actuacion.ts';
import { Ademanes, QUIETO, type Andar } from './ademanes.ts';
import { Figura, matContorno, suavizar } from './figuras.ts';
import { P } from './paleta.ts';
import { HEROES, aprontar, pielDe } from './heroes.ts';
import { Esqueleto, type Postura } from './huesos.ts';
import { matEnemigo } from './materiales.ts';

if (typeof window !== 'undefined') setTimeout(aprontar, 14000); // en los ratos libres, y después de los fondos de la selección para no demorarlos
/** Un Daybreaker armado: cuerpo, lo que cuelga y lo que brilla. */
export class Heroico {
  raiz = new Group(); cuerpo = new Group(); huesos: Esqueleto; ademanes: Ademanes; mat: ShaderMaterial; private cola: Mesh; private linea: ShaderMaterial; private t = 0; private falta = 0; private vuela = 0; private corre = 0; private ladea = 0;
  constructor(clase: ClaseId) {
    const h = HEROES[clase], piel = pielDe(clase); this.huesos = new Esqueleto(clase); this.ademanes = new Ademanes(clase); this.mat = matEnemigo(1.9, piel); this.linea = matContorno(P.tinta, piel); this.cuerpo.add(this.huesos.b.cadera); this.raiz.add(this.cuerpo);
    const a = this.malla(h.cuerpo(), this.mat); a.castShadow = true; this.malla(suavizar(h.cuerpo()), this.linea); this.malla(h.alma(), this.mat);
    this.cola = new Mesh(h.cola(), this.mat); this.cola.castShadow = true; this.cola.add(new Mesh(suavizar(this.cola.geometry), this.linea)); const c = this.huesos.b.torso; this.cola.position.set(0, h.cuello - (c.position.y + this.huesos.b.cadera.position.y), 0); c.add(this.cola); this.raiz.traverse((x) => { x.renderOrder = 3; });
  }
  /** Otra malla con el mismo cuerpo y los mismos huesos. */
  malla(g: BufferGeometry, m: Material): SkinnedMesh { const s = new SkinnedMesh(g, m); s.bind(this.huesos.esqueleto, s.matrixWorld.clone().identity()); s.boundingSphere = new Sphere(new Vector3(0, 1.1, 0), 3); /* medir la malla posada punto por punto frenaría la página */ this.cuerpo.add(s); return s; }
  /** Quieto como se lo talló: para iconos, tapas y afiches. */
  posar(p: Postura = {}, planta = 0): void { this.huesos.poner(p, planta); this.cola.rotation.set(0.05, 0, 0); this.mat.uniforms.uY.value = 0; }
  mover(dt: number, a: Andar = QUIETO, y = 0, ya = false): void {
    this.t += dt; this.falta -= dt; const A = this.ademanes; this.junta += dt; this.mat.uniforms.uY.value = y; if (!ya && this.falta > 0) return; const d = this.junta; this.junta = 0; this.falta = Figura.dibujo; const p = A.paso(d, a); this.huesos.poner(p, A.planta);
    const k = 1 - Math.exp(-d * 9), v = Math.max(-0.4, Math.min(1, a.va / 14)); this.corre += (v - this.corre) * k; this.vuela += (Math.max(-0.5, Math.min(1, -a.vy / 18)) - this.vuela) * k; this.ladea += (Math.max(-0.7, Math.min(0.7, a.lado * 0.05)) - this.ladea) * k; const echado = Math.max(-1.3, Math.min(1.3, (p.cadera?.[0] ?? 0) % (Math.PI * 2) + (p.torso?.[0] ?? 0))) * 0.7, r = Math.min(1, Math.abs(this.corre));
    this.cola.rotation.set(Math.max(-0.1, 0.05 + this.corre * 1.1 + this.vuela * 1.7 - echado + 0.09 * Math.sin(this.t * (3 + r * 9))), 0.08 * Math.sin(this.t * 1.7), -this.ladea + 0.07 * r * Math.sin(this.t * 11)); // la tela llega tarde: atrás al correr, arriba al caer
  }
  private junta = 0;
  /** Una pose de un definitivo (`actuacion.ts`), dicha de afuera. */
  actua(p: Postura, pisa: number, y = 0): void { this.t += 1 / 15; this.mat.uniforms.uY.value = y; this.huesos.poner(p, pisa); const e = Math.max(-1.3, Math.min(1.3, (p.cadera?.[0] ?? 0) % (Math.PI * 2) + (p.torso?.[0] ?? 0))) * 0.7; this.cola.rotation.set(Math.max(-0.1, 0.35 - e + 0.16 * Math.sin(this.t * 9)), 0.12 * Math.sin(this.t * 4), 0.1 * Math.sin(this.t * 7)); this.falta = 0; }
  soltar(): void { this.raiz.removeFromParent(); this.raiz.traverse((x) => { if (x instanceof Mesh) x.geometry.dispose(); }); this.huesos.esqueleto.dispose(); this.mat.dispose(); this.linea.dispose(); }
}
const TAJOS = new Set(['corte', 'tajo', 'embiste', 'tajo-paso']);
export class Companero {
  private h: Heroico; private s: Socio; private luz: MeshBasicMaterial; private arco: Mesh; private tArco = 9; private lado = 1; private ya = false; private herido = false; private c: ClaseId; /** Su definitivo: en qué fase va, hace cuánto y cuánto dura. */ private acto: { f: Fase; t: number; T: number; total: number; n: number } | null = null;
  constructor(s: Socio, clase: ClaseId, escena: Scene) {
    this.s = s; this.c = clase; this.h = new Heroico(clase); this.luz = new MeshBasicMaterial({ color: HEROES[clase].color, opacity: 0.2, depthFunc: GreaterDepth, depthWrite: false, blending: AdditiveBlending }); this.h.malla(HEROES[clase].cuerpo(), this.luz).renderOrder = 2; /* solo donde algo lo tapa: se pinta después del mundo y antes que el cuerpo, que si no se taparía a sí mismo */ this.arco = new Mesh(new RingGeometry(1.15, 1.75, 18, 1, -0.95, 1.9), new MeshBasicMaterial({ color: 0xfff3cf, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false, blending: AdditiveBlending })); this.arco.position.set(0, 1.15, 0.15); this.arco.visible = false; this.h.raiz.add(this.arco); escena.add(this.h.raiz); const p = s.j.pos; this.h.raiz.position.set(p.x, p.y, p.z);
  }
  /** Lo que acaba de hacer, en el cuerpo. Se dibuja en el mismo cuadro, sin esperar el dibujo que sigue. */
  gesto(t: string, d: Record<string, unknown> = {}): void {
    if (t === 'ulti') { const f = d.f as Fase, T = typeof d.s === 'number' && d.s > 0 ? Math.min(3, d.s) : 1; this.acto = (d.f as string) === 'fin' || d.c !== this.c || !actuar(this.c, f, 0) ? null : { f, t: 0, T, total: this.acto?.total ?? 0, n: f === this.acto?.f ? this.acto.n + 1 : 0 }; }
    if (!this.h.ademanes.gesto(t, t === 'aterriza' && typeof d.v === 'number' ? Math.min(1, d.v / 22) : 1)) return; this.ya = true; if (TAJOS.has(t)) { this.tArco = 0; this.lado *= -1; }
  }
  /** Dónde está ahora, ya suavizado. */ get lugar(): { x: number; y: number; z: number } { return this.h.raiz.position; }
  actualizar(dt: number, ojo?: { x: number; y: number; z: number }): void {
    const s = this.s, j = s.j, R = this.h.raiz, k = 1 - Math.exp(-dt * 20), r = R.position, d = Math.hypot(j.pos.x - r.x, j.pos.y - r.y, j.pos.z - r.z); if (d > 9) r.set(j.pos.x, j.pos.y, j.pos.z); else r.set(r.x + (j.pos.x - r.x) * k, r.y + (j.pos.y - r.y) * k, r.z + (j.pos.z - r.z) * k);
    const a = Math.atan2(Math.sin(j.yaw - R.rotation.y), Math.cos(j.yaw - R.rotation.y)); R.rotation.y += a * k; if (s.herido && !this.herido) this.gesto('dolor'); this.herido = s.herido;
    const A0 = this.acto; if (A0 && dt > 0) { A0.t += dt; A0.total += dt; if (A0.t > A0.T + 1.5) this.acto = null; /* se perdió el aviso del final */ } const y = R.rotation.y, S = Math.sin(y), C = Math.cos(y); if (this.acto) { const q = this.acto, v = q.f === 'vuela'; this.tPose -= dt; R.rotation.x = v ? -j.pitch : 0; R.rotation.order = 'YXZ'; if (this.tPose <= 0) { this.tPose = Figura.dibujo; this.h.actua(actuar(this.c, q.f, q.t / q.T, q.total, q.n)!, planta(this.c, q.f), r.y); } } else { R.rotation.x = 0; this.h.mover(dt, { va: j.vel.x * S + j.vel.z * C, lado: j.vel.x * C - j.vel.z * S, vy: j.vel.y, suelo: j.enSuelo, slide: j.slide, est: s.est, pitch: j.pitch }, r.y, this.ya); } this.ya = false;
    this.tArco += dt; const A = this.arco, u = this.tArco / 0.2; A.visible = u < 1; if (u < 1) { A.rotation.set(-Math.PI / 2 + 0.35 * this.lado, 0, Math.PI / 2 + this.lado * (1.3 - 2.6 * u), 'YXZ'); (A.material as MeshBasicMaterial).opacity = 0.75 * (1 - u); }
    if (ojo) { const cerca = Math.hypot(ojo.x - r.x, ojo.z - r.z) < 1.25 && ojo.y > r.y - 0.6 && ojo.y < r.y + 3; R.visible = !cerca; } // pegado a la cámara no se dibuja: por dentro es una pared de tela
  }
  private tPose = 0;
  soltar(): void { this.h.soltar(); this.luz.dispose(); this.arco.geometry.dispose(); (this.arco.material as MeshBasicMaterial).dispose(); }
}
