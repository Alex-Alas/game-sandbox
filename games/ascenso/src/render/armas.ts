// Lo que se ve en las manos: katana, lanzacohetes con escopeta y disco. Escena aparte, para que nunca se meta en una pared.
import { AdditiveBlending, Color, DoubleSide, Group, Mesh, PerspectiveCamera, RingGeometry, Scene, ShaderMaterial, Vector3 } from 'three';
import { Artillera, Cazador, Pendulo } from '../sim/clases.ts';
import type { ClaseId } from '../sim/clases.ts';
import { N } from '../sim/numeros.ts';
import type { Partida, Sucedido } from '../sim/partida.ts';
import { mezcla, v3 } from '../sim/vec.ts';
import { matArma } from './materiales.ts';
import { P } from './paleta.ts';
import { Talla } from './talla.ts';

const CUERO = 0x1b1c2a, METAL = 0x3a3d52, TELA = 0x3d3a5e;
type Pose = [number, number, number, number, number, number]; // x y z y giros x y z
const entre = (a: Pose, b: Pose, k: number): Pose => a.map((v, i) => v + (b[i] - v) * k) as Pose;
const sale = (k: number): number => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

function mano(t: Talla, x: number, y: number, z: number, lado: number): void { // guante de placas
  t.extra = [0, 0, 0]; t.tinte(CUERO).recta(x, y, z, 0.085, 0.075, 0.1).tinte(METAL).prisma(x, y + 0.036, z + 0.01, 0.08, 0.09, 0.05, 0.05, 0.02);
  for (let i = 0; i < 4; i++) t.tinte(CUERO, 1.25).recta(x - lado * 0.045, y + 0.028 - i * 0.02, z - 0.012, 0.03, 0.017, 0.07);
}
/** Antebrazo a lo largo de +Z: nace en la muñeca y se orienta cada cuadro hacia el hombro, así ningún gesto lo despega. */
function antebrazo(): Talla { const t = new Talla(); t.extra = [0, 0, 0]; t.tinte(TELA).prisma(0, 0, 0, 0.062, 0.058, 0.11, 0.1, 0.8).tinte(METAL).prisma(0, 0.09, 0.028, 0.05, 0.03, 0.074, 0.036, 0.26).tinte(P.paja, 0.75).prisma(0, 0.03, 0, 0.074, 0.07, 0.076, 0.072, 0.026); return t; }
function katana(): Talla {
  const t = new Talla(), n = 22, L = 0.98, en = (k: number, s: number) => { const c = 0.075 * k * k, w = 0.036 * (k > 0.93 ? (1 - k) / 0.07 : 1); return v3(0, 0.12 + L * k, -c + (s - 0.5) * w * 2 + (k > 0.93 ? 0.02 * (k - 0.93) / 0.07 : 0)); };
  t.tinte(0xffffff); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = i / n, b = (i + 1) / n, g = 0.005 * s, lomo = (k: number) => { const p = en(k, 1); return v3(p.x + g, p.y, p.z); }, filo = (k: number) => en(k, 0); const q: [ReturnType<typeof lomo>, number, number][] = [[lomo(a), a, 0], [filo(a), a, 1], [filo(b), b, 1], [lomo(b), b, 0]]; const ini = t.dato.length; if (s > 0) t.cuad(q[0][0], q[1][0], q[2][0], q[3][0]); else t.cuad(q[3][0], q[2][0], q[1][0], q[0][0]); const o = s > 0 ? [0, 1, 2, 0, 2, 3] : [3, 2, 1, 3, 1, 0]; o.forEach((v, m) => { t.dato[ini + m * 3] = 1; t.dato[ini + m * 3 + 1] = q[v][1]; t.dato[ini + m * 3 + 2] = q[v][2]; }); }
  t.extra = [0, 0, 0]; t.tinte(METAL, 0.8).disco(0, 0.11, 0, 0.055, 0.012, 6, 0.012).tinte(P.paja).recta(0, 0.125, 0, 0.02, 0.025, 0.05); for (let i = 0; i < 8; i++) t.tinte(i % 2 ? CUERO : TELA, i % 2 ? 1 : 0.7).recta(0, 0.088 - i * 0.032, 0, 0.034, 0.031, 0.046); t.tinte(P.paja, 0.7).recta(0, -0.17, 0, 0.036, 0.018, 0.05); return t;
}
export class Arma {
  escena = new Scene(); camara = new PerspectiveCamera(58, 1, 0.01, 10); private mat = matArma(); private brazo = new Group(); private izq = new Group(); private id: ClaseId; private balanceo = 0; private vaiven = v3(); private golpe = 0; private retro = 0; private retro2 = 0; private atrapa = 0; private pose: Pose = [0.27, -0.6, -0.5, -0.62, -0.32, 0.32]; private arco: Mesh; private arcoT = 9; private mov = 0; private sacudon = 0; private brazos: { m: Mesh; en: Vector3; de: Group; hombro: Vector3 }[] = [];
  constructor(id: ClaseId) {
    this.id = id; this.escena.add(this.brazo, this.izq); const d = new Talla(), i = new Talla(); d.extra = i.extra = [0, 0, 0];
    if (id === 'cazador') { const k = katana(); mano(k, 0.012, 0.045, 0.012, 1); mano(k, -0.01, -0.1, 0.02, -1); this.brazo.add(new Mesh(k.geometria(), this.mat)); mano(i, 0, 0, 0, -1); }
    else if (id === 'artillera') {
      d.tinte(METAL).prisma(0, 0, 0, 0.13, 0.13, 0.15, 0.15, 0.5).tinte(0x24243a).prisma(0, 0.5, 0, 0.17, 0.17, 0.2, 0.2, 0.12).tinte(CUERO).prisma(0, -0.2, 0, 0.09, 0.09, 0.13, 0.13, 0.2).tinte(P.paja, 0.8).prisma(0, 0.44, 0, 0.16, 0.16, 0.16, 0.16, 0.03).tinte(0x24243a).recta(0, 0.2, 0.1, 0.05, 0.26, 0.05); d.extra = [2, 0, 0]; d.tinte(P.peligro).recta(0, 0.18, 0.128, 0.02, 0.2, 0.004).recta(0, 0.621, 0, 0.11, 0.002, 0.11); d.extra = [0, 0, 0];
      const g = new Mesh(d.geometria().rotateX(-Math.PI / 2), this.mat), h = new Talla(); mano(h, 0, -0.1, 0.02, 1); this.brazo.add(g, new Mesh(h.geometria(), this.mat));
      for (const s of [-1, 1]) i.tinte(METAL).recta(s * 0.024, 0.02, -0.2, 0.04, 0.045, 0.42); i.tinte(P.paja, 0.75).recta(0, 0.02, -0.38, 0.1, 0.055, 0.03).tinte(CUERO).recta(0, -0.015, -0.02, 0.07, 0.06, 0.16); mano(i, 0, -0.06, 0.02, -1);
    } else { const h = new Talla(); mano(h, 0, -0.02, 0.06, 1); d.tinte(0x8d95a6).disco(0, 0, 0, 0.142, 0.012, 32, 0.026).tinte(METAL, 0.9).disco(0, 0, 0, 0.128, 0.022, 24).tinte(P.paja, 0.8).disco(0, 0, 0, 0.078, 0.03, 16).tinte(CUERO).disco(0, 0, 0, 0.07, 0.036, 12); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; d.tinte(CUERO).barra(v3(Math.sin(a) * 0.07, 0, Math.cos(a) * 0.07), v3(Math.sin(a + 0.35) * 0.125, 0, Math.cos(a + 0.35) * 0.125), 0.016, 0.027); } d.extra = [2, 0, 0]; d.tinte(P.impulsoF).disco(0, 0, 0, 0.035, 0.046, 8); this.brazo.add(new Mesh(h.geometria(), this.mat), new Mesh(d.geometria(), this.mat)); this.brazo.children[1].position.set(-0.05, 0.035, -0.13); mano(i, 0, 0, 0, -1); }
    this.izq.add(new Mesh(i.geometria(), this.mat)); const ga = antebrazo().geometria().rotateX(Math.PI / 2), pon = (de: Group, x: number, y: number, z: number, lado: number): void => { const m = new Mesh(ga, this.mat); this.escena.add(m); this.brazos.push({ m, en: new Vector3(x, y, z), de, hombro: new Vector3(lado * 0.42, -0.62, 0.12) }); };
    if (id === 'cazador') { pon(this.brazo, 0.012, 0.045, 0.05, 1); pon(this.brazo, -0.01, -0.1, 0.05, -1); } else pon(this.brazo, 0, id === 'artillera' ? -0.1 : -0.02, id === 'artillera' ? 0.06 : 0.1, 1); pon(this.izq, 0, id === 'artillera' ? -0.06 : 0, 0.05, -1);
    this.arco = new Mesh(new RingGeometry(0.62, 1.2, 48, 1, -0.95, 1.9), new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: new Color(P.hilo) } }, vertexShader: 'varying vec2 q; void main(){ q = vec2(atan(position.y,position.x), length(position.xy)); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float k; uniform vec3 c; varying vec2 q; void main(){ float a = (q.x+.95)/1.9, e = smoothstep(0.,.08,k*1.5-a)*smoothstep(-.15,.75,a-k*1.5+.62), w = sin(a*3.1416); float b = smoothstep(1.2-.5*w, 1.2, q.y)*step(q.y,1.19); float f = smoothstep(.93,1.17,q.y); gl_FragColor = vec4(c*(.5+2.4*f)*b*e*(1.-k), b*e); }' }));
    this.arco.visible = false; this.escena.add(this.arco);
  }
  suceso(s: Sucedido): void {
    if (s.t === 'corte') { this.arcoT = 0; const n = s.d.n as number; const a = n === 1 ? -0.7 : n === 2 ? -1.4 : 0.06; this.arco.rotation.z = a; this.arco.scale.y = n === 2 ? 1 : -1; this.arco.position.set(-Math.cos(a) * 0.95, -Math.sin(a) * 0.95 - 0.06, -0.95); }
    else if (s.t === 'cohete') this.retro = 1; else if (s.t === 'escopeta') this.retro2 = 1; else if (s.t === 'atrapa') this.atrapa = 1; else if (s.t === 'disco') this.golpe = 1; else if (s.t === 'aterriza') this.sacudon = Math.min(1, s.d.v / 24); else if (s.t === 'parry' && s.d.perfecto) this.mat.uniforms.uBrillo.value = 1;
  }
  /** Punto del mundo que en pantalla cae justo sobre la mano izquierda: de ahí sale la cuerda. */
  mano(cam: PerspectiveCamera): { x: number; y: number; z: number } { const p = this.izq.position.clone().project(this.camara); p.z = 0.5; p.unproject(cam).sub(cam.position).normalize().add(cam.position); return v3(p.x, p.y, p.z); }
  actualizar(g: Partida, dt: number, frac: number, sol: Vector3, dyaw: number, dpitch: number, roll: number): void {
    const j = g.jugador, u = this.mat.uniforms, v = j.rapidez; u.uSol.value.copy(sol); u.uFrac.value = frac; u.uBrillo.value = Math.max(0, u.uBrillo.value - dt * 3); for (const k of ['golpe', 'retro', 'retro2', 'atrapa', 'sacudon'] as const) this[k] = Math.max(0, this[k] - dt * (k === 'retro' ? 3.2 : k === 'sacudon' ? 4 : 5));
    this.balanceo += dt * (j.enSuelo && !j.slide && !j.riel ? v * 0.95 : 1.2); this.mov += ((j.enSuelo && !j.slide ? Math.min(1, v / 9) : 0.12) - this.mov) * Math.min(1, dt * 9); this.vaiven = mezcla(this.vaiven, v3(Math.max(-1, Math.min(1, dyaw * 9)), Math.max(-1, Math.min(1, dpitch * 9 + j.vel.y * 0.02)), 0), Math.min(1, dt * 10));
    const bx = Math.sin(this.balanceo) * 0.014 * this.mov, by = -Math.abs(Math.cos(this.balanceo)) * 0.018 * this.mov - this.sacudon * 0.07; let p: Pose, q: Pose | null = [-0.34, -0.5, -0.5, 0.3, 0, 0]; let rap = 16; const cl = g.clase;
    if (cl instanceof Cazador) {
      p = [0.27, -0.27, -0.5, -0.62, -0.32, 0.32]; if (j.slide) p = [0.24, -0.2, -0.46, -0.25, -0.5, 0.95]; if (j.pared) p = [0.24, -0.24, -0.48, -0.9, -0.4, 0.2 + j.pared.lado * 0.5]; if (cl.gancho) q = [-0.24, -0.16, -0.62, 1.0, 0.15, 0.1]; if (cl.embiste) { p = [0.06, -0.2, -0.62, -1.45, 0.05, 0.1]; rap = 40; } if (cl.tajo) p = [0.33, -0.12, -0.36, 0.35, -0.9, 1.1];
      if (cl.corte) { const k = cl.corte.t / N.katana.corte, a = sale(k / 0.42); rap = 90; const D: [Pose, Pose][] = [[[0.34, 0.02, -0.5, -0.2, -0.2, -0.5], [-0.26, -0.3, -0.5, -1.35, 0.7, 1.35]], [[-0.24, -0.2, -0.5, -0.8, 0.6, 1.5], [0.38, -0.02, -0.48, -1.0, -0.5, -0.9]], [[0.12, 0.12, -0.42, 0.55, -0.1, 0.05], [0.08, -0.42, -0.55, -2.1, 0, 0.05]]]; const [x, y] = D[cl.corte.n - 1]; p = entre(x, y, a); }
      else if (cl.tDesvio < N.desvio.ventana) { p = [0.2, -0.14, -0.5, -0.12, 0.25, 1.35]; rap = 50; }
    } else if (cl instanceof Artillera) { p = [0.4, -0.37 - this.retro * 0.03, -0.62 + this.retro * 0.16, this.retro * 0.35, 0.1, 0]; q = [-0.4, -0.38, -0.6 + this.retro2 * 0.17, this.retro2 * 0.55, -0.1, 0]; if (cl.planea) { p = [0.46, -0.32, -0.62, 0.25, -0.2, -0.35]; q = [-0.46, -0.32, -0.62, 0.25, 0.2, 0.35]; } if (j.slide) p[5] = 0.35; }
    else { const pd = cl as Pendulo, m = pd.disco.modo === 'mano'; p = m ? [0.27, -0.23, -0.46, 0.35, -0.1, 0.25] : [0.25, -0.17, -0.52, 0.75, 0, 0]; if (this.golpe > 0) { const k = 1 - this.golpe; p = entre([0.42, -0.1, -0.35, 0.2, -0.7, 0.4], [0.05, -0.18, -0.66, 0.5, 0.5, 0], sale(k * 1.6)); rap = 60; } if (this.atrapa > 0) p = [0.27, -0.2, -0.46 + this.atrapa * 0.1, 0.35, -0.1, 0.25]; if (pd.lance) p = [0.13, -0.09, -0.62, 0.9, 0, 0]; this.brazo.children[1].visible = m; this.brazo.children[1].rotation.y += dt * (m ? 2 : 0); }
    this.pose = entre(this.pose, p, Math.min(1, dt * rap)); const s = this.vaiven, pon = (o: Group, a: Pose, k: number): void => { o.position.set(a[0] + bx * k + s.x * 0.03, a[1] + by + s.y * 0.025, a[2] - 0.1); o.rotation.set(a[3] + s.y * 0.1, a[4] + s.x * 0.14, a[5] + roll * 0.7 + s.x * 0.08); };
    pon(this.brazo, this.pose, 1); this.izq.visible = this.id !== 'cazador' || (cl instanceof Cazador && !!cl.gancho); if (q) pon(this.izq, q, -1); const cuerda = this.id === 'cazador' && this.izq.visible; this.brazos.forEach((b, n) => { b.m.visible = n < this.brazos.length - 1 ? !(cuerda && n === 1) : this.izq.visible; b.de.updateMatrix(); b.m.position.copy(b.en).applyMatrix4(b.de.matrix); b.m.lookAt(b.hombro); });
    this.arcoT += dt; const k = this.arcoT / 0.2; this.arco.visible = k < 1; (this.arco.material as ShaderMaterial).uniforms.k.value = k;
  }
}
