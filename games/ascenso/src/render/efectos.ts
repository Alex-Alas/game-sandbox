// Efectos del mundo: astillas, explosiones, ondas, rayos, proyectiles, estelas y cuerpos partidos. Formas planas y filosas:
// lo que se devuelve es un disco, lo que no se devuelve es un hilo.
import { AdditiveBlending, BoxGeometry, type BufferGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, Quaternion, RingGeometry, ShaderMaterial, Vector3, type Object3D } from 'three';
import { Artillera, Cazador, Pendulo } from '../sim/clases.ts';
import { Hilandera } from '../sim/hilandera.ts';
import { N } from '../sim/numeros.ts';
import type { Riel } from '../sim/rieles.ts';
import type { Partida, Sucedido } from '../sim/partida.ts';
import { copia, mas, por, unidad, v3, type V3 } from '../sim/vec.ts';
import type { Clave } from '../sim/enemigos.ts';
import { encendida, type Zona } from '../sim/zonas.ts';
import { ALTO, Figura } from './figuras.ts';
import { tallarRiel } from './castillo3d.ts';
import { agujon, petardo, rueda, ruedaMayor } from './arsenal.ts';
import { matEnemigo, matHaz, RUIDO, U, matLuz, matRiel, rgb } from './materiales.ts';
import { P } from './paleta.ts';
import { Talla } from './talla.ts';

interface Astilla { p: Vector3; v: Vector3; t: number; dura: number; s: number; q: Quaternion; w: Vector3; g: number; /** Altura en la que rebota. */ y: number }
interface Fugaz { o: Object3D; t: number; dura: number; f: (k: number, dt: number) => void }
const MAX = 520, uno = new Vector3(0, 0, 1);

const GEO = new Map<string, BufferGeometry>();
/** Los efectos nacen y mueren todo el tiempo: cada forma se crea una sola vez y se comparte. */
const unica = (k: string, f: () => BufferGeometry): BufferGeometry => { let g = GEO.get(k); if (!g) GEO.set(k, (g = f())); return g; };
export class Efectos {
  raiz = new Group(); figuras = new Map<number, Figura>(); private ast: Astilla[] = []; private inst: InstancedMesh; private fug: Fugaz[] = []; private bolas = new Map<number, Group>(); private cohetes = new Map<number, Group>(); private rayos = new Map<number, Group>(); private ondas: Mesh[] = []; private zonas = new Map<number, Group>(); private hojas: Object3D[] = [];
  private luces: PointLight[] = []; private il = 0; private piso = -1e9; private tPiso = 0; private io = 0; private tOnda = 0; /** Avisa al sonido: una mitad al rojo tocó el agua, o un cuerpo el suelo. */ alCaer: (p: V3, agua: boolean) => void = () => {}; private m = new Matrix4(); private v = new Vector3(); private q = new Quaternion(); disco: Group; private cuerda: Mesh; private marcas: Mesh[] = [];
  private hilos = new Map<number, { o: Mesh; m: ShaderMaterial; r: Riel }>(); private agujas = new Map<number, Group>(); private hebras = new Map<number, Group>(); private guia: Mesh; private marca: Mesh; private gAguja: Group; private gHebra: Group; private tirantes = new Map<number, Group>(); private tenso = 0; private larga = false;
  private gBola: Group; private gCohete: Group; private gGota: Group; private gAgujon: Group;
  constructor() {
    this.inst = new InstancedMesh(unica('Box0.05,0.02,1', () => new BoxGeometry(0.05, 0.02, 1)), new MeshBasicMaterial({ color: 0xffffff }), MAX); this.inst.instanceMatrix.setUsage(DynamicDrawUsage); this.inst.frustumCulled = false; for (let i = 0; i < MAX; i++) { this.inst.setMatrixAt(i, new Matrix4().makeScale(0, 0, 0)); this.inst.setColorAt(i, new Color()); } this.raiz.add(this.inst);
    for (let i = 0; i < 2; i++) { const l = new PointLight(0xffffff, 0, 26, 1.7); this.luces.push(l); this.raiz.add(l); }
    const negro = new MeshBasicMaterial({ color: P.hierro }); this.gBola = new Group(); const a = new Mesh(new Talla().disco(0, 0, 0, 0.42, 0.1, 20, 0.16).geometria(), matLuz(P.peligro, 2.4)), b = new Mesh(new Talla().disco(0, 0, 0, 0.32, 0.18, 16).geometria(), negro); this.gBola.add(a, b);
    const metal = matEnemigo(1), de = (f: (t: Talla) => void): Talla => { const t = new Talla(); t.extra = [0, 0, 0]; f(t); for (let i = 0; i < t.dato.length; i += 3) if (t.dato[i] > 1.5) t.dato[i] = 1; return t; }; // el arsenal, visto desde afuera
    this.gCohete = new Group(); this.gCohete.add(new Mesh(de((t) => petardo(t, 0, 0, 0, 0.5, 0.12, 0x9a4a35)).geometria().rotateX(Math.PI / 2), metal), new Mesh(new Talla().prisma(0, -0.7, 0, 0.02, 0.02, 0.2, 0.2, 0.7).geometria().rotateX(Math.PI / 2), matLuz(P.peligro, 3)));
    this.disco = new Group(); this.disco.add(new Mesh(new Talla().rosca(v3(), v3(1), v3(0, 0, 1), 0.5, 0.035, 30, 5).geometria(), matLuz(P.impulsoF, 1.3)), new Mesh(de(rueda).geometria().scale(4.5, 4.5, 4.5), metal), new Mesh(de(ruedaMayor).geometria().scale(5.2, 5.2, 5.2), metal)); this.disco.children[2].visible = false; this.disco.visible = false; this.raiz.add(this.disco);
    this.cuerda = new Mesh(unica('Box1,1,1', () => new BoxGeometry(1, 1, 1)), matLuz(P.gancho, 1.6)); this.cuerda.visible = false; this.cuerda.frustumCulled = false; this.raiz.add(this.cuerda);
    // la Hilandera: aguja, hebra que cuelga de un cosido, y la guía de un hilo a medio tender
    const caja = unica('Box1,1,1', () => new BoxGeometry(1, 1, 1)), luzHilo = matLuz(P.hilo, 1.7); this.gAguja = new Group(); this.gAguja.add(new Mesh(new Talla().prisma(0, -0.5, 0, 0.01, 0.01, 0.05, 0.05, 0.55).prisma(0, 0.05, 0, 0.05, 0.05, 0.004, 0.004, 0.5).geometria().rotateX(Math.PI / 2), luzHilo), new Mesh(unica('Box0.012,0.012,2.4', () => new BoxGeometry(0.012, 0.012, 2.4).translate(0, 0, -1.6)), matLuz(P.cobre, 0.9)));
    this.gAgujon = new Group(); this.gAgujon.add(new Mesh(de(agujon).geometria().rotateY(Math.PI).scale(3.4, 3.4, 3.4), luzHilo), new Mesh(unica('Box0.012,0.012,2.4', () => new BoxGeometry(0.012, 0.012, 2.4).translate(0, 0, -1.6)), matLuz(P.cobre, 0.9)));
    this.gGota = new Group(); this.gGota.add(new Mesh(new Talla().torno([[0.01, -0.62], [0.09, -0.36], [0.21, -0.1], [0.25, 0.08], [0.17, 0.24], [0.01, 0.31]], 9, { suave: false, tapas: false }).geometria().rotateX(Math.PI / 2), matLuz(P.peligro, 2.1)), new Mesh(new Talla().torno([[0.03, -0.3], [0.13, -0.02], [0.14, 0.12], [0.01, 0.36]], 7, { suave: false, tapas: false }).geometria().rotateX(Math.PI / 2), matLuz(P.peligroF, 1.9))); // colada: gota al rojo
    this.gHebra = new Group(); this.gHebra.add(new Mesh(caja, new MeshBasicMaterial({ color: P.cobre, transparent: true, opacity: 0.55, depthWrite: false })), new Mesh(new Talla().prisma(0, -0.35, 0, 0.02, 0.02, 0.09, 0.09, 0.3).prisma(0, -0.05, 0, 0.09, 0.09, 0.02, 0.02, 0.4).geometria(), luzHilo)); for (const c of [...this.gAguja.children, ...this.gAgujon.children, ...this.gHebra.children]) c.frustumCulled = false;
    this.guia = new Mesh(caja, new MeshBasicMaterial({ color: P.gancho, transparent: true, opacity: 0.5, depthWrite: false })); this.guia.visible = false; this.guia.frustumCulled = false; this.marca = new Mesh(unica('Ring0.9,1,36', () => new RingGeometry(0.9, 1, 36)), new MeshBasicMaterial({ color: P.gancho, side: DoubleSide, depthTest: false, transparent: true })); this.marca.scale.setScalar(0.35); this.marca.visible = false; this.raiz.add(this.guia, this.marca);
    for (let i = 0; i < 8; i++) { const m = new Mesh(unica('Plane0.09,2.6', () => new PlaneGeometry(0.09, 2.6)), new MeshBasicMaterial({ color: P.gancho, side: DoubleSide, depthTest: false, transparent: true })); m.visible = false; m.renderOrder = 9; this.marcas.push(m); this.raiz.add(m); }
  }
  /** Esquirlas planas: salen de p hacia dir, con abanico. */
  chispas(p: V3, dir: V3, n: number, h: number, vel = 9, abre = 0.7, s = 0.5, k = 1.6, g = 14, dura = 0.35): void {
    for (let i = 0; i < n; i++) { const r = (): number => Math.random() - 0.5, d = unidad(v3(dir.x + r() * 2 * abre, dir.y + r() * 2 * abre, dir.z + r() * 2 * abre)), e = vel * (0.4 + Math.random()), j = this.ast.length < MAX ? this.ast.push(null as never) - 1 : Math.floor(Math.random() * MAX); this.ast[j] = { p: new Vector3(p.x, p.y, p.z), v: new Vector3(d.x * e, d.y * e, d.z * e), t: 0, dura: dura * (0.6 + Math.random() * 0.8), s: s * (0.5 + Math.random()), q: new Quaternion(), w: new Vector3(r(), r(), r()).multiplyScalar(12), g, y: this.piso }; this.inst.setColorAt(j, new Color(h).multiplyScalar(k)); } this.inst.instanceColor!.needsUpdate = true;
  }
  /** Pone lejos, por un instante, un ejemplar de cada efecto con sombreador propio: así se compilan antes de jugar. */
  ensayar(): void { const p = v3(0, -4000, 0); this.explosion(p, 0.1); this.bocanada(p, 0.1, P.vapor); this.anillo(p, 0.1, P.paja, 0.2); const z = this.nuevaZona(), f = new Figura('enjambre', 0).raiz; for (const o of [z, f]) { o.position.y = -4000; this.fugaz(o, 0.2, () => {}); } }
  /** Una onda en el agua, que crece sola en el sombreador. */
  onda(p: V3, k: number): void { U.uOndas.value[this.io++ % 6].set(p.x, p.z, U.uT.value, k); }
  /** Bocanada de vapor o de polvo: crece, sube y se deshace a jirones recortados. */
  private bocanada(p: V3, r: number, h: number, dura = 0.7, sube = 1.6, chata = 1): void {
    const mat = new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, c: { value: new Color(h) }, uDia: U.uDia, uT: U.uT }, vertexShader: 'varying vec3 vN,vW; void main(){ vN = position; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: `uniform float k,uDia,uT; uniform vec3 c; varying vec3 vN,vW; ${RUIDO} void main(){ float n = ruido(vN.xy*3.+vN.z*2.+uT*.6)*.65+ruido(vN.zy*7.-uT)*.35; if (n < .25+k*.72) discard; gl_FragColor = vec4(c*(.3+.5*uDia)*(.72+.5*max(vN.y,0.)+.3*n), .8*(1.-k*.6)*smoothstep(.8,3.,distance(vW,cameraPosition))); }` });
    const m = new Mesh(unica('Icosahedron1,3', () => new IcosahedronGeometry(1, 3)), mat); m.renderOrder = 4; this.fugaz(m, dura, (k) => { const e = r * (0.3 + 0.7 * Math.sqrt(k)); m.position.set(p.x, p.y + sube * k, p.z); m.scale.set(e, e * chata, e); mat.uniforms.k.value = k; });
  }
  destello(p: V3, h: number, k: number): void { const l = this.luces[this.il++ % 2]; l.position.set(p.x, p.y, p.z); l.color.set(h); l.intensity = k; }
  fugaz(o: Object3D, dura: number, f: Fugaz['f']): void { this.raiz.add(o); this.fug.push({ o, t: 0, dura, f }); f(0.01, 0); }
  private hilo(a: V3, b: V3, g: number, h: number, k: number, dura: number): void { const o = new Mesh(unica('Box1,1,1', () => new BoxGeometry(1, 1, 1)), new MeshBasicMaterial({ color: new Color(h).multiplyScalar(k), transparent: true, blending: AdditiveBlending, depthWrite: false })); this.entre(o, a, b, g); this.fugaz(o, dura, (q) => { this.entre(o, a, b, g * (1 - q)); }); }
  private entre(o: Object3D, a: V3, b: V3, g: number): void { const d = new Vector3(b.x - a.x, b.y - a.y, b.z - a.z), l = d.length(); o.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); o.scale.set(g, g, Math.max(l, 0.01)); if (l > 0.01) o.quaternion.setFromUnitVectors(uno, d.multiplyScalar(1 / l)); }

  suceso(s: Sucedido, g: Partida): void {
    const d = s.d;
    switch (s.t) {
      case 'golpe': this.chispas(d.p, d.dir, 7, P.hilo, 9, 0.8, 0.45); if (d.tipo !== 'peligro') this.destello(d.p, P.hilo, 40); break;
      case 'escudo': { if (g.final?.dia?.id === d.id) this.tenso = 1; const u = unidad(v3(g.jugador.pos.x - d.p.x, 0.4, g.jugador.pos.z - d.p.z)); this.chispas(d.p, u, 16, P.canto, 13, 0.6, 0.7); this.destello(d.p, P.canto, 90); break; }
      case 'muerte': this.morir(d, g); break;
      case 'explosion': this.explosion(d.p, d.r); break;
      case 'choca': this.chispas(d.p, d.n, 8, P.peligro, 7, 0.8, 0.4, 2); break;
      case 'parry': this.chispas(d.p, v3(0, 0.3, 0), d.perfecto ? 26 : 12, d.perfecto ? P.solCima : P.canto, d.perfecto ? 15 : 9, 1.2, 0.8, 2.4); this.destello(d.p, d.perfecto ? P.solCima : P.canto, d.perfecto ? 260 : 100); if (d.perfecto) this.aro(d.p, 0.3, 3.2, P.hilo, 0.22); break;
      case 'desvia': this.chispas(d.p, v3(0, 0, 0), 8, P.canto, 8, 1, 0.5); break;
      case 'aparece': { const m = new Mesh(unica('Box0.07,3.4,0.07', () => new BoxGeometry(0.07, 3.4, 0.07)), matLuz(P.canto, 2.2)); m.position.set(d.p.x, d.p.y + 1.3, d.p.z); this.fugaz(m, 0.9, (k) => { m.scale.set(1 + k * 3 * (1 - k), Math.min(1, k * 4) * (1 - Math.max(0, k - 0.8) * 5), 1); }); break; }
      case 'riel': this.chispas(d.p, v3(0, 0.8, 0), 10, P.riel, 8, 0.9, 0.5, 2); break;
      case 'salto-aire': this.anillo(d.p, 1.5, P.canto, 0.28); break;
      case 'salto-pared': this.chispas(mas(d.p, v3(0, 0.8, 0), 1), d.n, 8, P.correrF, 7, 0.7, 0.4); break;
      case 'impulso': this.hilo(mas(d.p, v3(0, 0.9, 0), 1), mas(mas(d.p, v3(0, 0.9, 0), 1), d.dir, 4), 0.12, P.impulsoF, 1.6, 0.22); break;
      case 'aterriza': if (d.v > 15) { this.anillo(d.p, Math.min(4, d.v / 8), P.paja, 0.35); this.chispas(d.p, v3(0, 0.7, 0), 10, P.paja, 6, 1.2, 0.4, 1); if (d.v > 20) this.bocanada(mas(d.p, v3(0, 0.1, 0), 1), Math.min(3.4, d.v / 9), P.canto, 0.5, 0.3, 0.22); } break;
      case 'patada': this.aro(d.p, 0.2, 1.5, P.hilo, 0.16); this.chispas(d.p, d.dir, 12, P.canto, 15, 0.6, 0.6, 1.8); this.destello(d.p, P.canto, 90); break;
      case 'estampa': { const q = Math.min(1.6, d.v / 16), m = new Mesh(unica('Ring0.55,1,9', () => new RingGeometry(0.55, 1, 9)), new MeshBasicMaterial({ color: P.paja, transparent: true, side: DoubleSide, depthWrite: false })); m.position.set(d.p.x - d.n.x * 0.05, d.p.y, d.p.z - d.n.z * 0.05); m.quaternion.setFromUnitVectors(uno, this.v.set(d.n.x, d.n.y, d.n.z)); this.fugaz(m, 0.4, (k) => { m.scale.setScalar(0.5 + 2.2 * q * Math.sqrt(k)); (m.material as MeshBasicMaterial).opacity = 0.9 * (1 - k); }); this.bocanada(mas(d.p, d.n, 0.4), 1.2 * q, P.canto, 0.5, 0.5); this.chispas(d.p, d.n, Math.round(20 * q), P.paja, 14, 1.1, 0.6, 1.4); this.destello(d.p, P.paja, 160); break; }
      case 'bolos': this.aro(d.p, 0.3, 2.2, P.impulsoF, 0.2); this.chispas(d.p, v3(0, 0.4, 0), 16, P.hilo, 14, 1.3, 0.6, 2); break;
      case 'rinde': this.aro(d.p, 1.8, 0.5, P.solCima, 0.35); this.chispas(d.p, v3(0, 1, 0), 8, P.solCima, 6, 0.7, 0.4, 2); break;
      case 'ejecuta': this.aro(d.p, 0.4, 4.2, P.solCima, 0.3); this.chispas(d.p, d.dir, 34, P.solCima, 20, 0.8, 0.9, 2.4); this.hilo(d.p, mas(d.p, d.dir, 7), 0.22, P.solCima, 3, 0.25); this.destello(d.p, P.solCima, 380); break;
      case 'pisa': this.hilo(d.p, mas(d.p, v3(0, 1, 0), 5), 0.1, P.impulsoF, 1.8, 0.25); break;
      case 'pisoton': this.anillo(d.p, d.r, P.hilo, 0.4); this.anillo(d.p, d.r * 0.6, P.paja, 0.3); this.bocanada(mas(d.p, v3(0, 0.1, 0), 1), d.r * 0.75, P.canto, 0.55, 0.3, 0.25); this.chispas(d.p, v3(0, 1, 0), 26, P.paja, 13, 1.2, 0.7, 1.5); this.destello(d.p, P.hilo, 200); break;
      case 'bota': this.anillo(d.p, 2.4, P.impulsoF, 0.3); this.chispas(d.p, v3(0, 1, 0), 12, P.impulsoF, 12, 0.5, 0.7, 2); break;
      case 'caldero': this.chispas(d.p, v3(0, 1, 0), 34, P.peligro, 17, 1.1, 1, 2.6, 26, 0.9); this.anillo(d.p, 5.4, P.peligro, 0.35); break;
      case 'dorada': this.aro(d.p, 1, 24, P.solCima, 0.7); this.chispas(d.p, v3(0, 1, 0), 40, P.solCima, 16, 1.4, 0.9, 2.2); break;
      case 'yunque': this.anillo(d.p, 3, P.aviso, 0.4); break;
      case 'onda': this.chispas(d.p, v3(0, 0.6, 0), 24, P.peligro, 12, 1.4, 0.8, 2); this.destello(d.p, P.peligro, 300); break;
      case 'quema': this.chispas(d.p, v3(0, 1, 0), 18, P.peligro, 10, 0.7, 0.6, 2.6, 18, 0.6); this.destello(d.p, P.peligro, 160); break;
      case 'escopeta': for (const q of d.trazos as V3[]) { this.hilo(mas(g.jugador.ojo, v3(0, -0.28, 0), 1), q, 0.035, P.hilo, 1.8, 0.1); this.chispas(q, v3(0, 0.4, 0), 2, P.paja, 5, 0.9, 0.25); } this.destello(g.jugador.ojo, P.solCima, 120); break;
      case 'tajo-paso': this.hilo(mas(d.p, v3(-2.6, 0.1 + (d.i % 3), -1.6), 1), mas(d.p, v3(2.6, 1.9 - (d.i % 3) * 0.7, 1.6), 1), 0.13, P.hilo, 3, 0.5); break;
      case 'disco-tomado': this.aro(d.p, 0.4, 2.2, d.t === 'tiempo' ? P.tiempo : P.vida, 0.3); this.chispas(d.p, v3(0, 0.5, 0), 10, d.t === 'tiempo' ? P.tiempo : P.vida, 6, 1, 0.4); break;
      case 'rebote': case 'clava': this.aro(d.p, 0.3, 1.8, P.impulsoF, 0.25); this.chispas(d.p, v3(0, 0, 0), 8, P.canto, 8, 1, 0.4); break;
      case 'salta': this.hilo(d.a, d.b, 0.16, P.gancho, 3, 0.25); this.chispas(d.b, v3(0, 0.3, 0), 8, P.gancho, 9, 1, 0.4, 2); break;
      case 'revienta': { const h = d.tipo === 'alba' ? P.hilo : d.tipo === 'detona' || d.tipo === 'brasa' ? P.peligro : P.impulsoF; this.anillo(d.p, d.r, h, 0.35); this.aro(mas(d.p, v3(0, 0.5, 0), 1), 0.4, d.r, h, 0.25); this.chispas(d.p, v3(0, 0.6, 0), 18, h, 13, 1.3, 0.6, 2); this.destello(d.p, h, 260); break; }
      case 'critico': this.aro(d.p, 0.2, 1.7, P.aviso, 0.18); this.chispas(d.p, v3(0, 0.3, 0), 9, P.aviso, 14, 1.2, 0.7, 2.4); break;
      case 'absorbe': this.aro(d.p, 0.6, 2.4, P.gancho, 0.35); break;
      case 'mortero': { const m = this.gBola.clone(), a = d.p as V3, b = d.a as V3; this.fugaz(m, d.t, (k) => { m.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + 34 * k * (1 - k), a.z + (b.z - a.z) * k); m.rotation.x = k * 14; }); this.chispas(a, v3(0, 1, 0), 12, P.peligro, 12, 0.4, 0.6, 2); break; }
      case 'zona': if (d.r < 12) { this.anillo(d.p, d.r, P.peligro, 0.3); this.chispas(d.p, v3(0, 1, 0), 16, P.peligro, 13, 0.6, 0.8, 2.2); this.destello(d.p, P.peligro, 220); } break;
      case 'picada': case 'fase': case 'dia-cae': this.aro(d.p, 0.8, s.t === 'picada' ? 3 : 16, P.hilo, s.t === 'picada' ? 0.25 : 0.8); break;
      case 'jefe-muere': this.aro(d.p, 1, 26, P.hilo, 1.1); this.chispas(d.p, v3(0, 0.5, 0), 90, P.paja, 26, 1.6, 1.6, 2.4, 9, 1.1); this.destello(d.p, P.solCima, 1600); break;
      case 'salpica': { const k = Math.min(1.6, d.v / 12); this.onda(d.p, 0.5 + 0.5 * k); if (k > 0.7) this.bocanada(mas(d.p, v3(0, 0.3, 0), 1), 0.7 + k, P.vapor, 0.5, 1.4); this.chispas(d.p, v3(0, 1, 0), 6 + Math.round(k * 14), P.vapor, 5 + k * 6, 0.7, 0.5, 1.1, 16, 0.5); break; }
      case 'surca': this.onda(d.p, 0.9); this.chispas(d.p, v3(0, 0.8, 0), 12, P.vapor, 7, 1, 0.5, 1, 14, 0.4); break;
      case 'corriente-lanza': case 'vapor-lanza': this.anillo(d.p, 2.6, P.vapor, 0.35); this.chispas(d.p, v3(0, 1, 0), 18, P.vapor, 12, 0.5, 0.7, 1.2, 6, 0.6); break;
      case 'quiebre': this.bocanada(d.p, d.k === 'campana' ? 9 : 2.1, P.vapor, d.k === 'campana' ? 1.5 : 0.85, d.k === 'campana' ? 5 : 1.8); this.onda(d.p, 1.4); this.aro(d.p, 0.4, d.k === 'campana' ? 12 : 2.6, P.cobre, 0.35); this.chispas(d.p, v3(0, 0.9, 0), d.k === 'campana' ? 70 : 20, P.vapor, d.k === 'campana' ? 18 : 9, 1.1, 0.8, 1.2, -3, 0.7); this.chispas(d.p, v3(0, 0.3, 0), 10, P.hilo, 13, 1.3, 0.6, 2.2); this.destello(d.p, P.cobre, 200); break;
      case 'campana': this.onda(d.p, 1.6); this.aro(d.p, 2, 16, P.hilo, 0.6); this.destello(d.p, P.peligro, 500); break;
      case 'campana-arde': this.aro(d.p, 7, 2.6, P.peligro, 0.7); this.destello(d.p, P.peligro, 900); break;
      case 'aguja-clava': { const m = (this.larga ? this.gAgujon : this.gAguja).children[0].clone(); m.position.set(d.p.x, d.p.y, d.p.z); m.quaternion.setFromUnitVectors(uno, this.v.set(d.dir.x, d.dir.y, d.dir.z)); this.fugaz(m, 1.6, (k) => { m.scale.setScalar(k > 0.8 ? (1 - k) * 5 : 1); }); this.chispas(d.p, d.n, 3, P.hilo, 6, 0.8, 0.25); break; }
      case 'hilo': this.chispas(d.b, v3(0, 0.3, 0), 8, P.hilo, 8, 1, 0.4, 2); this.hilo(d.a, d.b, 0.14, P.hilo, 2.4, 0.22); break;
      case 'hilo-corta': this.chispas(d.p, v3(0, 0.2, 0), 9, P.hilo, 12, 1.2, 0.6, 2.2); break;
      case 'hilo-fin': { const h = this.hilos.get(d.id); if (h) for (let i = 1; i < h.r.ps.length; i++) this.chispas(h.r.ps[i], v3(0, -0.4, 0), 1, P.hilo, 2.5, 1, 0.5, 1.4, 8, 0.6); break; }
      case 'jala': for (const o of d.de as V3[]) this.hilo(o, d.p, 0.07, P.cobre, 2.6, 0.3); this.aro(d.p, 2.6, 0.3, P.cobre, 0.28); break;
      case 'hebra-choca': this.aro(d.p, 0.3, 2.2, P.cobre, 0.22); this.chispas(d.p, v3(0, 0.4, 0), 14, P.paja, 12, 1.3, 0.6, 1.6); this.destello(d.p, P.cobre, 120); break;
      case 'honda': this.aro(d.p, 0.4, 2 + 2 * d.k, P.hilo, 0.28); this.chispas(d.p, por(d.dir, -1), 10 + Math.round(16 * d.k), P.hilo, 14, 0.7, 0.8, 1.8); break;
      case 'cierre': for (const [a, b] of d.lineas as [V3, V3][]) { const o = new Mesh(unica('Box1,1,1', () => new BoxGeometry(1, 1, 1)), new MeshBasicMaterial({ color: new Color(P.hilo).multiplyScalar(1.8), transparent: true, blending: AdditiveBlending, depthWrite: false })), c = copia(g.jugador.centro), m = v3((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); this.fugaz(o, d.dura + 0.12, (k) => { const q = Math.min(1, k * 1.35) ** 3, x = mas(m, v3(c.x - m.x, c.y - m.y, c.z - m.z), q * 0.7); this.entre(o, mas(a, v3(x.x - a.x, x.y - a.y, x.z - a.z), q * 0.4), mas(b, v3(x.x - b.x, x.y - b.y, x.z - b.z), q * 0.4), 0.05 + 0.05 * q); (o.material as MeshBasicMaterial).opacity = k > 0.8 ? (1 - k) * 5 : 0.4 + 0.6 * q; }); } break;
      case 'cierre-fin': this.aro(d.p, 14, 1, P.hilo, 0.3); this.chispas(d.p, v3(0, 0.5, 0), 40, P.hilo, 24, 1.6, 1.2, 2.2); this.destello(d.p, P.hilo, 700); break;
      case 'cruje': this.chispas(d.p, v3(0, -1, 0), 8, P.paja, 3, 0.8, 0.4, 0.8); break;
    }
  }
  /** Una zona avisada: contorno rayado que se llena; al encenderse arde entero. */
  private nuevaZona(): Group {
    const m = new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { k: { value: 0 }, on: { value: 0 }, r: { value: 1 }, uT: U.uT }, vertexShader: 'varying vec3 q,w; void main(){ q = position; vec4 m = modelMatrix*vec4(position,1.); w = m.xyz; gl_Position = projectionMatrix*viewMatrix*m; }', fragmentShader: `uniform float k,on,r,uT; varying vec3 q,w; ${RUIDO} void main(){
      float d = length(q.xz), raya = step(.55,fract((w.x+w.z)*.3+w.y*.45-uT*.7)), canto = smoothstep(1.-min(.4,.22/r),1.,d), cerca = smoothstep(1.,9.,distance(w,cameraPosition)); float lleno = step(d,k)*.16;
      float a = .07+raya*.13+lleno+canto*(.35+.4*k)*step(d,1.001); vec3 c = mix(vec3(${rgb(P.peligro)})*1.3, vec3(${rgb(P.aviso)}), k*k*.7);
      if (on > 0.) { float n = ruido(w.xz*.5+vec2(0.,-w.y*.6-uT*3.)); c = mix(vec3(1.7,.45,.07), vec3(2.,1.35,.6), n); a = (.14+.3*n)*on; } gl_FragColor = vec4(c, a*(.08+.92*cerca)); }` });
    const o = new Group(), tubo = new Mesh(unica('Cylinder1,1,1,48,1,true.translate0,0.5,0', () => new CylinderGeometry(1, 1, 1, 48, 1, true).translate(0, 0.5, 0)), m), tapa = unica('Circle1,48.rotateX-PI2', () => new CircleGeometry(1, 48).rotateX(-Math.PI / 2)), a = new Mesh(tapa, m), b = new Mesh(tapa, m); b.position.y = 1; const brazos = new Group(); for (let i = 0; i < 3; i++) { const x = new Mesh(unica('Box1,1,1.translate0,0.5,0.5', () => new BoxGeometry(1, 1, 1).translate(0, 0.5, 0.5)), m); brazos.add(x); } o.add(tubo, a, b, brazos); o.traverse((x) => { x.frustumCulled = false; x.renderOrder = 3; }); o.userData.m = m; return o;
  }
  private ponerZona(o: Group, z: Zona): void {
    const u = (o.userData.m as ShaderMaterial).uniforms, on = encendida(z); o.position.set(z.c.x, z.c.y + 0.05, z.c.z); u.k.value = Math.min(1, z.t / z.aviso); u.on.value = on ? Math.min(1, (z.aviso + z.dura - z.t) / 0.25) : 0; u.r.value = z.r;
    const [tubo, a, b, br] = o.children; tubo.visible = a.visible = b.visible = !z.barra; br.visible = !!z.barra; tubo.scale.set(z.r, z.alto, z.r); a.scale.set(z.r, 1, z.r); b.scale.copy(a.scale); b.position.y = z.alto;
    if (z.barra) br.children.forEach((x, i) => { x.visible = i < z.barra!.brazos; x.scale.set(1.5, z.alto, z.r); x.rotation.y = z.barra!.a + (i * Math.PI * 2) / z.barra!.brazos; });
  }
  private anillo(p: V3, r: number, h: number, dura: number): void { const m = new Mesh(unica('Ring0.9,1,40.rotateX-PI2', () => new RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2)), new MeshBasicMaterial({ color: h, transparent: true, side: DoubleSide, depthWrite: false })); m.position.set(p.x, p.y + 0.06, p.z); this.fugaz(m, dura, (k) => { m.scale.setScalar(0.3 + r * Math.sqrt(k)); (m.material as MeshBasicMaterial).opacity = 1 - k; }); }
  private aro(p: V3, a: number, b: number, h: number, dura: number): void { const m = new Mesh(unica('Ring0.9,1,36', () => new RingGeometry(0.9, 1, 36)), new MeshBasicMaterial({ color: new Color(h).multiplyScalar(2), transparent: true, side: DoubleSide, depthWrite: false })); m.position.set(p.x, p.y, p.z); m.userData.mira = true; this.fugaz(m, dura, (k) => { m.scale.setScalar(a + (b - a) * Math.sqrt(k)); (m.material as MeshBasicMaterial).opacity = 1 - k; }); }
  private explosion(p: V3, r: number): void {
    const mat = new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { k: { value: 0 }, uT: U.uT }, vertexShader: 'varying vec3 vN; void main(){ vN = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform float k,uT; varying vec3 vN; ${RUIDO} void main(){ float n = ruido(vN.xy*4.+vN.z*3.)*.6+ruido(vN.zy*9.)*.4; if (n < k*1.05) discard; vec3 c = mix(vec3(2.1,1.6,.9), vec3(1.6,.36,.05), smoothstep(0.,.5,k)); c = mix(c, vec3(.05,.05,.09), smoothstep(.45,.9,k)); gl_FragColor = vec4(c,1.); }` });
    const m = new Mesh(unica('Icosahedron1,3', () => new IcosahedronGeometry(1, 3)), mat); m.position.set(p.x, p.y, p.z); this.fugaz(m, 0.38, (k) => { m.scale.setScalar(r * (0.25 + 0.62 * Math.pow(k, 0.35))); mat.uniforms.k.value = k; }); this.aro(p, 0.5, r * 1.15, P.solCima, 0.25); this.chispas(p, v3(0, 0.4, 0), 26, P.peligro, 20, 1.5, 0.9, 2.4, 20, 0.5); this.destello(p, P.peligro, 700);
  }
  /** Muerte: corte limpio, dos mitades que se separan con el canto al rojo y se enfrían mientras caen. */
  private morir(d: any, g: Partida): void {
    const f = this.figuras.get(d.id); if (!f) return; this.figuras.delete(d.id); const c = v3(d.p.x, d.p.y + (d.k === 'vigia' ? 0.6 : ALTO[d.k as Clave] * 0.5), d.p.z), dir = unidad(d.dir as V3), lado = v3(Math.cos(d.yaw), 0, -Math.sin(d.yaw)); let n = unidad(v3(dir.y * lado.z - dir.z * lado.y + 0.001, Math.abs(dir.x * lado.z - dir.z * lado.x) + 0.35, dir.x * lado.y - dir.y * lado.x)); if (d.tipo === 'remate') n = lado; const o = f.partir(n, c);
    this.chispas(c, n, 14, P.paja, 8, 1.1, 0.6, 1.3); this.chispas(c, v3(0, 0.4, 0), 8, P.hilo, 12, 1.2, 0.7, 2.2); this.destello(c, P.paja, 90); this.hilo(mas(c, unidad(v3(-n.y, n.x, 0.3)), -1.8), mas(c, unidad(v3(-n.y, n.x, 0.3)), 1.8), 0.07, P.hilo, 3, 0.2); const explota = d.tipo === 'ejecuta' ? 3 : d.tipo === 'explosion' || d.tipo === 'peligro' || d.tipo === 'estampa' ? 2.4 : 1;
    // cada mitad cae de verdad: gira sobre su centro, rebota una vez en el piso o silba al tocar el agua
    const suelo = g.mundo.rayo(c, v3(0, -1, 0), 40)?.p.y ?? c.y - 60, charco = g.jugador.aguas.find((a) => c.x > a.caja.min.x && c.x < a.caja.max.x && c.z > a.caja.min.z && c.z < a.caja.max.z && a.y > suelo), eje = new Vector3(n.z, 0.2, -n.x).normalize();
    for (const [x, s] of [[f, -1], [o, 1]] as const) {
      const q0 = x.raiz.quaternion.clone(), c0 = new Vector3(c.x, c.y, c.z).sub(x.raiz.position), nn = new Vector3(n.x * -s, n.y * -s, n.z * -s), p = new Vector3(c.x, c.y, c.z), u = x.mat.uniforms, dq = new Quaternion(), w = new Vector3(), vel = new Vector3(n.x * s * 2.4 * explota + dir.x * 2.4, n.y * s * 1.8 + 2.2 * explota, n.z * s * 2.4 * explota + dir.z * 2.4); let gira = s * 1.7, ang = 0, frio = 1, toco = false;
      this.fugaz(x.raiz, 1.35, (k, dt) => {
        vel.y -= 15 * dt; p.addScaledVector(vel, dt); ang += gira * dt; const y = v3(p.x, 0, p.z);
        if (charco && !toco && p.y < charco.y) { toco = true; frio = 5; y.y = charco.y; this.onda(y, 1); this.bocanada(y, 1.1, P.vapor, 0.8, 2.2); this.chispas(y, v3(0, 1, 0), 8, P.vapor, 7, 0.6, 0.4, 1, 14, 0.4); this.alCaer(y, true); } if (toco && charco) { vel.multiplyScalar(Math.exp(-dt * 6)); vel.y = Math.min(vel.y, -0.6); }
        else if (p.y < suelo + 0.3 && vel.y < 0) { p.y = suelo + 0.3; if (vel.y < -3 && s > 0) { y.y = suelo; this.alCaer(y, false); } vel.set(vel.x * 0.45, -vel.y * 0.28, vel.z * 0.45); gira *= 0.35; }
        u.uCalor.value = Math.max(0, 1 - k * 1.25 * frio); dq.setFromAxisAngle(eje, ang); x.raiz.quaternion.copy(dq).multiply(q0); const e = k > 0.8 ? Math.max(0.001, 1 - (k - 0.8) * 5) : 1; x.raiz.scale.setScalar(1.08 * e); x.raiz.position.copy(p).sub(w.copy(c0).multiplyScalar(e).applyQuaternion(dq)); w.copy(nn).applyQuaternion(dq); u.uPlano.value.set(w.x, w.y, w.z, w.dot(p));
      });
    }
  }

  actualizar(g: Partida, dt: number, cam: Object3D, mano: V3): void {
    const j = g.jugador; // figuras; ninguna se dibuja cuando la cámara queda adentro: el golpe y el sonido ya dicen que está encima
    for (const e of g.enemigos) { let f = this.figuras.get(e.id); if (!f) { f = new Figura(e.k, e.elite); this.figuras.set(e.id, f); this.raiz.add(f.raiz); } f.actualizar(e, dt); const c = cam.position, R = e.radio + 0.55; f.raiz.visible = Math.hypot(c.x - e.pos.x, c.z - e.pos.z) > R || c.y < e.pos.y - 0.4 || c.y > e.pos.y + e.alto + 0.4; } if (this.figuras.size > g.enemigos.length) { const v = new Set(g.enemigos.map((e) => e.id)); for (const [id, f] of this.figuras) if (!v.has(id)) { this.raiz.remove(f.raiz); this.figuras.delete(id); } }
    this.sincro(this.bolas, g.bolas, () => this.gBola.clone(), (o, b) => { o.position.set(b.pos.x, b.pos.y, b.pos.z); o.quaternion.copy(cam.quaternion); o.rotateX(Math.PI / 2); o.children[0].rotation.y = g.t * 9; const mia = b.de === 'jugador'; o.scale.set(b.filo ? 3.4 : 1, 1, b.filo ? 0.7 : 1); (o.children[0] as Mesh).material = mia ? this.claro : (this.gBola.children[0] as Mesh).material; if (Math.random() < dt * 60) this.chispas(b.pos, por(unidad(b.vel), -1), 1, mia ? P.canto : P.peligro, 3, 0.4, 0.5, 1.8, 0, 0.25); });
    const cl = g.clase; this.sincro(this.cohetes, cl instanceof Artillera ? cl.cohetes : [], () => (cl?.arma.id === 'mortero' ? this.gGota : this.gCohete).clone(), (o, c) => { o.position.set(c.pos.x, c.pos.y, c.pos.z); o.quaternion.setFromUnitVectors(uno, this.v.set(c.vel.x, c.vel.y, c.vel.z).normalize()); if (Math.random() < dt * 120) this.chispas(c.pos, por(unidad(c.vel), -1), 2, P.peligro, 5, 0.3, 0.5, 2, 2, 0.3); });
    this.sincro(this.rayos, g.enemigos.filter((e) => e.rayo).map((e) => ({ id: e.id, e })), () => { const o = new Group(); o.add(new Mesh(unica('Box1,1,1', () => new BoxGeometry(1, 1, 1)), matHaz(P.peligroF, 1.5)), new Mesh(unica('Box1,1,1', () => new BoxGeometry(1, 1, 1)), matHaz(P.peligro, 0.2))); for (const c of o.children) c.frustumCulled = false; return o; }, (o, x) => { const r = x.e.rayo!, a = x.e.centro, k = r.quema ? 0.16 : 0.035; this.entre(o.children[0], a, r.hasta, k * (1 + 0.08 * Math.sin(g.t * 40))); this.entre(o.children[1], a, r.hasta, r.quema ? N.vigia.radio * 1.7 : 0.09); if (r.quema && Math.random() < dt * 70) this.chispas(r.hasta, v3(0, 0.6, 0), 2, P.peligro, 7, 1, 0.4, 2.4); });
    while (this.ondas.length < g.ondas.length) { const m = new Mesh(unica('Ring0.955,1,64,1.rotateX-PI2', () => new RingGeometry(0.955, 1, 64, 1).rotateX(-Math.PI / 2)), matLuz(P.peligro, 2.4)); const b = new Mesh(unica('Cylinder1,1,1,64,1,true.translate0,0.5,0', () => new CylinderGeometry(1, 1, 1, 64, 1, true).translate(0, 0.5, 0)), new MeshBasicMaterial({ color: P.peligro, transparent: true, opacity: 0.4, side: DoubleSide, depthWrite: false, blending: AdditiveBlending })); m.add(b); (m.material as ShaderMaterial).side = DoubleSide; m.frustumCulled = false; this.ondas.push(m); this.raiz.add(m); }
    this.ondas.forEach((m, i) => { const o = g.ondas[i]; m.visible = !!o; if (o) { m.position.set(o.c.x, o.c.y + 0.12, o.c.z); m.scale.set(o.r, 1, o.r); m.children[0].scale.y = N.guardian.ondaAlto; } });
    this.sincro(this.zonas, g.zonas, () => this.nuevaZona(), (o, z) => { this.ponerZona(o, z); });
    const hj = cl instanceof Pendulo ? cl.hojas : []; while (this.hojas.length < hj.length) { const m = this.disco.clone(); m.scale.setScalar(0.62); this.hojas.push(m); this.raiz.add(m); } this.hojas.forEach((m, i) => { const h = hj[i]; m.visible = !!h; if (h) { m.position.set(h.x, h.y, h.z); m.rotation.y = g.t * 24; } });
    for (const e of g.enemigos) if (e.arde > 0 && Math.random() < dt * 22) this.chispas(mas(e.pos, v3(0, 1, 0), Math.random() * e.alto), v3(0, 1, 0), 1, P.peligro, 3, 0.5, 0.45, 2.2, -4, 0.5);
    for (const e of g.enemigos) if (e.rendido > 0 && Math.random() < dt * 14) this.chispas(mas(e.pos, v3(0, 1, 0), e.alto * (0.6 + 0.5 * Math.random())), v3(0, 1, 0), 1, P.solCima, 2.5, 0.8, 0.35, 2.2, -3, 0.5); else if (e.lanzado > 0 && Math.random() < dt * 70) this.chispas(e.centro, por(unidad(e.vel), -1), 1, e.neutro ? P.peligro : P.canto, 4, 0.5, 0.6, 1.6, 0, 0.3); else if (e.neutro && Math.random() < dt * 2.5) this.chispas(mas(e.pos, v3(0, 1, 0), 1.05), v3(0, 1, 0), 1, P.peligro, 3, 0.6, 0.2, 2.2, 5, 0.5);
    // las pesas tiran de los párpados del Día: el cable va del ojo a cada una y brilla cuando le pegan al ojo sin haberlas soltado
    const ojo = g.final?.fase === 1 ? g.final.dia : null; this.tenso = Math.max(0, this.tenso - dt * 1.6); this.sincro(this.tirantes, ojo ? g.enemigos.filter((e) => e.k === 'nucleo' && e.vida > 0) : [], () => { const o = new Group(); o.add(new Mesh(unica('Box1,1,1', () => new BoxGeometry(1, 1, 1)), matLuz(P.hilo, 1.5))); return o; }, (o, e) => { const a = ojo!.centro, b = e.centro, u = unidad(v3(b.x - a.x, b.y - a.y, b.z - a.z)); this.entre(o, mas(a, u, ojo!.radio), mas(b, u, -e.radio), 0.09 + 0.05 * Math.sin(g.t * 5 + e.id) ** 2 + 0.22 * this.tenso); });
    // hilos, agujas y hebras de la Hilandera
    for (const r of g.tejido) if (!this.hilos.has(r.id)) { const m = matRiel(P.hilo), o = new Mesh(tallarRiel(r), m); this.raiz.add(o); this.hilos.set(r.id, { o, m, r }); }
    for (const [id, h] of this.hilos) if (g.tejido.includes(h.r)) { const f = h.r.vence! - g.t; h.m.uniforms.uVibra.value.set(h.r.vibra.s, h.r.vibra.v, g.t - h.r.vibra.t, f < 1.5 ? 0.6 + 0.5 * Math.sin(g.t * 26) : 0.95); } else { this.raiz.remove(h.o); h.o.geometry.dispose(); h.m.dispose(); this.hilos.delete(id); }
    const hi = cl instanceof Hilandera ? cl : null; this.larga = hi?.arma.id === 'punzon'; this.sincro(this.agujas, hi?.agujas ?? [], () => (this.larga ? this.gAgujon : this.gAguja).clone(), (o, a) => { o.position.set(a.pos.x, a.pos.y - 0.12 * Math.max(0, 1 - a.t * 8), a.pos.z); o.quaternion.setFromUnitVectors(uno, this.v.set(a.vel.x, a.vel.y, a.vel.z).normalize()); });
    this.sincro(this.hebras, hi ? [...hi.cosidos.values()].map((c) => ({ id: c.en.id, c })) : [], () => { const o = new Group(); o.add(this.gHebra.children[0].clone()); for (let i = 0; i < N.hebra.max; i++) o.add(this.gHebra.children[1].clone()); return o; }, (o, { c }) => { const p = c.en.centro, R = c.en.radio * 0.9; this.entre(o.children[0], mano, p, 0.008 + 0.003 * c.n); for (let i = 0; i < N.hebra.max; i++) { const k = o.children[i + 1], a = i * 2.4 + c.en.yaw; k.visible = i < c.n; k.position.set(p.x + Math.sin(a) * R, p.y + 0.25 * Math.sin(i * 1.7), p.z + Math.cos(a) * R); k.rotation.set(1.2 * Math.cos(a), 0, -1.2 * Math.sin(a)); } });
    this.marca.visible = this.guia.visible = !!hi?.marca; if (hi?.marca) { const m = hi.marca; this.marca.position.set(m.p.x, m.p.y, m.p.z); this.marca.quaternion.copy(cam.quaternion); const f = m.t > N.hilo.sostiene ? hi.apunta(g, v3(Math.sin(j.yaw) * Math.cos(j.pitch), Math.sin(j.pitch), Math.cos(j.yaw) * Math.cos(j.pitch))) : j.pos; if (f) this.entre(this.guia, f, m.p, 0.03); else this.guia.visible = false; }
    // disco del Péndulo y cuerda del Cazador
    const pd = cl instanceof Pendulo ? cl : null; if (pd) { const s = pd.arma.id === 'sierra'; this.disco.children[1].visible = !s; this.disco.children[2].visible = s; } this.disco.visible = !!pd && pd.disco.modo !== 'mano' && Math.hypot(pd.disco.pos.x - cam.position.x, pd.disco.pos.y - cam.position.y, pd.disco.pos.z - cam.position.z) > 2.2; if (pd && this.disco.visible) { const k = pd.disco; this.disco.position.set(k.pos.x, k.pos.y, k.pos.z); this.disco.rotation.set(0.15 * Math.sin(g.t * 9), g.t * 26, 0.1); if (Math.random() < dt * 90) this.chispas(k.pos, v3(0, 0, 0), 1, P.impulsoF, 2.5, 1, 0.55, 1.5, 0, 0.3); } if (pd?.lance && Math.random() < dt * 150) this.chispas(mas(j.centro, pd.lance.dir, 4), por(pd.lance.dir, -1), 2, P.impulsoF, 20, 0.25, 1.6, 1.4, 0, 0.18);
    const cz = cl instanceof Cazador ? cl : null; this.cuerda.visible = !!cz?.gancho; if (cz?.gancho) this.entre(this.cuerda, mano, cz.gancho.p, 0.035);
    this.marcas.forEach((m, i) => { const e = cz?.tajo?.ens[i], on = !!e && e.vida > 0 && cz!.tajo!.t * 14 + (cz!.tajo!.fase === 'corta' ? 99 : 0) > i; m.visible = on; if (on) { m.position.set(e!.centro.x, e!.centro.y, e!.centro.z); m.quaternion.copy(cam.quaternion); m.rotateZ(0.7 + i * 1.3); } });
    if (j.surca && Math.random() < dt * 90) this.chispas(mas(j.pos, unidad(j.vel), 0.4), v3(-j.vel.x * 0.04, 0.9, -j.vel.z * 0.04), 2, P.vapor, 4.5, 0.6, 0.35, 1, 14, 0.4);
    if (j.riel && (this.tPiso -= dt) < 0) { this.tPiso = 0.12; this.piso = g.mundo.rayo(j.pos, v3(0, -1, 0), 14)?.p.y ?? -1e9; } if (!j.riel) this.piso = -1e9;
    const moja = j.surca || (j.hondo > 0.1 && j.rapidez > 1.5), es = U.uEstela.value, vh = Math.hypot(j.vel.x, j.vel.z); es.z += ((j.surca ? 1 : 0) - es.z) * Math.min(1, dt * 7); if (vh > 2) { es.x = j.vel.x / vh; es.y = j.vel.z / vh; } if (moja && !j.surca && (this.tOnda -= dt) < 0) { this.tOnda = 0.4; this.onda(j.pos, 0.45); }
    if (j.riel && Math.random() < dt * j.riel.v * 4) this.chispas(mas(j.pos, unidad(j.vel), -0.2), por(unidad(j.vel), -1), 1, Math.random() < 0.4 ? P.peligro : P.riel, j.riel.v * 0.5, 0.35, 0.5, 2.2, 16, 0.4);
    // vida corta
    for (const l of this.luces) l.intensity *= Math.exp(-dt * 14);
    this.fug = this.fug.filter((f) => { f.t += dt; if (f.o.userData.mira) f.o.quaternion.copy(cam.quaternion); if (f.t >= f.dura) { this.raiz.remove(f.o); return false; } f.f(f.t / f.dura, dt); return true; });
    for (let i = 0; i < this.ast.length; i++) { const a = this.ast[i]; if (a.t > a.dura + 0.1) continue; a.t += dt; const k = Math.max(0, 1 - a.t / a.dura); a.v.y -= a.g * dt; a.v.multiplyScalar(Math.exp(-dt * 2.2)); a.p.addScaledVector(a.v, dt); if (a.p.y < a.y + 0.03 && a.v.y < 0) { a.p.y = a.y + 0.03; a.v.y *= -0.45; a.v.x *= 0.7; a.v.z *= 0.7; } const s = a.v.length(); if (s > 0.2) this.q.setFromUnitVectors(uno, this.v.copy(a.v).multiplyScalar(1 / s)); this.m.compose(a.p, this.q, this.v.set(k + 0.2, 1, a.s * k * Math.min(1.6, 0.4 + s * 0.08))); if (k <= 0) this.m.makeScale(0, 0, 0); this.inst.setMatrixAt(i, this.m); } this.inst.instanceMatrix.needsUpdate = true; this.inst.count = Math.max(1, this.ast.length);
  }
  private claro = matLuz(P.canto, 2.4);
  private sincro<T extends { id: number }>(m: Map<number, Group>, l: T[], nuevo: () => Group, f: (o: Group, x: T) => void): void { const v = new Set<number>(); for (const x of l) { v.add(x.id); let o = m.get(x.id); if (!o) { o = nuevo(); m.set(x.id, o); this.raiz.add(o); } f(o, x); } for (const [id, o] of m) if (!v.has(id)) { this.raiz.remove(o); m.delete(id); } }
}
