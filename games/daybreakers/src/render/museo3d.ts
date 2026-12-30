// Las maquetas del museo: cada sala reducida, abierta como casa de muñecas. Las caras que dan afuera no se tallan y las de adentro solo se ven de frente,
// así que siempre se mira hacia adentro desde cualquier lado. Lo que importa para jugar va marcado con luz: riel, anclas, tiempo, enemigos y peligros.
import { CanvasTexture, DoubleSide, FrontSide, Group, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, SRGBColorSpace } from 'three';
import { NOMBRE_REGION, NOMBRE_SALA } from '../historia.ts';
import { levantar, type Castillo } from '../sim/castillo.ts';
import { MESA, PASO_LAB, puestas, sola, type Puesta } from '../sim/museo.ts';
import type { Caja3, Region } from '../sim/obra.ts';
import { enRiel } from '../sim/rieles.ts';
import { cruz, mas, punto, resta, unidad, v3, type V3 } from '../sim/vec.ts';
import { U } from './materiales.ts';
import { Homenaje3D } from './homenaje.ts';
import { matPortal } from './portal.ts';
import { AIRE, P } from './paleta.ts';
import { Talla } from './talla.ts';

const X = v3(1), Y = v3(0, 1), Z = v3(0, 0, 1);
/** Pintura de maqueta: color por vértice con mancha de cuadros, luz en tres tonos y lo encendido (dato 3) siempre vivo. */
const matMaqueta = (): ShaderMaterial => new ShaderMaterial({ side: FrontSide, vertexColors: true, uniforms: { uSol: U.uSol, uT: U.uT }, vertexShader: 'attribute vec3 dato; varying vec3 vC,vN,vM,vD; void main(){ vC = color; vD = dato; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vM = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: `uniform vec3 uSol; uniform float uT; varying vec3 vC,vN,vM,vD; float h3(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55); }
  void main(){ if (distance(vM,cameraPosition) < .25) discard; vec3 q = floor(vM*24.+vN*.02); float m = h3(floor(q*.5))*.6+h3(q)*.4, nl = dot(vN,uSol), luz = vN.y > .7 ? 1.3 : nl > .2 ? 1.12 : nl > -.25 ? .86 : .66; vec3 c = vC*(m > .8 ? 1.14 : m < .24 ? .84 : 1.)*mix(vec3(.62,.5,.95),vec3(1.),min(luz,1.))*luz*(.62+.5*vD.y); if (vD.x > 2.5) c = vC*(1.15+.2*sin(uT*3.+vM.x*2.)); gl_FragColor = vec4(c,1.); }` });

/** Talla una sala en su tamaño real, abierta hacia afuera. Devuelve la malla y su caja. */
function maqueta(id: string, region?: Region): { t: Talla; b: Caja3 } {
  const k = sola(id, region), c = k.tramos[0], L = levantar(k), A = AIRE[c.region], t = new Talla(), b: Caja3 = { min: v3(1e9, 1e9, 1e9), max: v3(-1e9, -1e9, -1e9) }; for (const v of c.vols) for (const e of ['x', 'y', 'z'] as const) { b.min[e] = Math.min(b.min[e], v.min[e]); b.max[e] = Math.max(b.max[e], v.max[e]); }
  const afuera = (p: V3): boolean => !c.vols.some((v) => p.x > v.min.x + 0.05 && p.x < v.max.x - 0.05 && p.y > v.min.y + 0.05 && p.y < v.max.y - 0.05 && p.z > v.min.z + 0.05 && p.z < v.max.z - 0.05), alto = (y: number): number => (y - b.min.y) / Math.max(1, b.max.y - b.min.y), piso = (y: number, d = 0): void => { t.extra = [d, alto(y), 0]; };
  const COLOR: Record<string, [number, number]> = { muro: [A.piedra, 1.25], piso: [A.piso, 1.75], pieza: [0x7a74a0, 1], viga: [0x6a4630, 1.2], correr: [0x3f8cff, 1.15], fragil: [0xe0a05a, 1.1], prensa: [0xe0503c, 1.1] };
  for (const s of L.mundo.solidos) {
    const q = COLOR[s.mat]; if (!q) continue; t.tinte(q[0], q[1]); piso(s.c.y, s.mat === 'correr' || s.mat === 'prensa' ? 3 : 0); if (s.casco) { t.casco(s.casco); continue; }
    for (const [e, u, w] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]] as const) for (const g of [1, -1]) {
      const H = [s.h.x, s.h.y, s.h.z], n = mas(v3(), s.ejes[e], g), m = mas(s.c, n, H[e]); if (!c.dato.exterior && afuera(mas(m, n, 0.7))) continue; // da a la calle: por acá se mira
      let a = mas(v3(), s.ejes[u], H[u]), d = mas(v3(), s.ejes[w], H[w]); if (punto(cruz(a, d), n) < 0) [a, d] = [d, a]; const p = (i: number, j: number): V3 => mas(mas(m, a, i), d, j); t.cuad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1));
    }
  }
  const plano = (q: Caja3, y: number, h: number, kk = 1): void => { t.tinte(h, kk); t.cuad(v3(q.min.x, y, q.max.z), v3(q.max.x, y, q.max.z), v3(q.max.x, y, q.min.z), v3(q.min.x, y, q.min.z)); }, bulto = (p: V3, r: number, h = r): void => { t.caja(p, [X, Y, Z], v3(r, h, r)); };
  for (const p of L.porTramo[0]) {
    piso(b.min.y, 3); if (p.t === 'fundido') plano(p.caja, p.caja.max.y, 0xff7a1e); else if (p.t === 'agua') plano(p.caja, (p.caja.max.y + p.baja) / 2, 0x35b8e8); else if (p.t === 'vacio') plano(p.caja, p.caja.max.y, 0x7a3fd0);
    else if (p.t === 'cuchilla') { t.tinte(P.peligro); t.barra(p.c, mas(p.c, p.vaiven ? p.w : p.u, p.largo), 0.7, 0.7); if (!p.vaiven) t.barra(p.c, mas(p.c, p.u, -p.largo), 0.7, 0.7); } else if (p.t === 'tambor') { t.tinte(0xf0a030); bulto(p.c, p.r * 0.8); } else if (p.t === 'vapor') { t.tinte(0xf4f0ff); bulto(mas(p.c, Y, 0.3), p.r * 0.7, 0.3); }
    else if (p.t === 'viento') { t.tinte(0xb8f4ff); const q = p.caja, o = v3((q.min.x + q.max.x) / 2, (q.min.y + q.max.y) / 2, (q.min.z + q.max.z) / 2), l = Math.min(10, 0.3 * (Math.abs(p.dir.x) * (q.max.x - q.min.x) + Math.abs(p.dir.y) * (q.max.y - q.min.y) + Math.abs(p.dir.z) * (q.max.z - q.min.z))), f = unidad(p.dir), r = Math.abs(f.y) > 0.5 ? X : Y; t.barra(mas(o, f, -l), mas(o, f, l), 0.45); for (const g of [-1, 1]) t.barra(mas(o, f, l), mas(mas(o, f, l - 2), r, g * 1.6), 0.45); }
  }
  for (const r of L.rieles) { t.tinte(0xffd23c); piso(b.max.y, 3); const n = Math.max(4, Math.ceil(r.largo / 3)); for (let i = 0; i < n; i++) t.barra(enRiel(r, (i / n) * r.largo).p, enRiel(r, ((i + 1) / n) * r.largo).p, 0.55, 0.55); }
  piso(b.max.y, 3); t.tinte(0xffffff); for (const a of L.anclas) bulto(a.p, 0.75); for (const d of L.discos) { t.tinte(d.t === 'tiempo' ? P.tiempo : P.vida, 1.2); bulto(d.p, 0.8); } t.tinte(0xff5a5a); for (const p of L.puestos[0]) if (p.k !== 'riel') t.prisma(p.p.x, p.p.y, p.p.z, 1.1, 1.1, 0.1, 0.1, 2.1);
  t.tinte(0xfff2cc); for (const r of L.rutas[0]) for (let i = 1; i < r.length; i++) { const a = r[i - 1].p, d = resta(r[i].p, a), l = Math.hypot(d.x, d.y, d.z), n = Math.floor(l / 3.2); for (let q = 0; q < n; q++) bulto(mas(mas(a, d, (q + 0.5) / n), Y, 0.4), 0.3, 0.16); }
  const flecha = (p: V3, q: number, h: number): void => { t.tinte(h, 1.25); const f = v3(Math.sin((q * Math.PI) / 2), 0, Math.cos((q * Math.PI) / 2)), r = v3(f.z, 0, -f.x), o = mas(p, Y, 1.6), a = mas(o, f, 2.6); t.barra(mas(o, f, -2), a, 0.8); for (const g of [-1, 1]) t.barra(a, mas(mas(a, f, -2), r, g * 1.8), 0.8); }; for (const e of c.dato.entradas) flecha(e.p, e.q, 0x6df29a); for (const e of c.dato.salidas) flecha(e.p, e.q, 0xffb04a);
  return { t, b };
}
const PLACA = { x: 5.4, y: 0.46, w: 1024, h: 88 };
/** Una hoja con todas las placas: así son una sola textura. */
function placas(l: string[]): CanvasTexture {
  const c = document.createElement('canvas'); c.width = PLACA.w * 2; c.height = PLACA.h * Math.ceil(l.length / 2); const g = c.getContext('2d')!; g.textBaseline = 'middle';
  l.forEach((s, i) => { const x = (i % 2) * PLACA.w, y = Math.floor(i / 2) * PLACA.h, [a, b] = s.split('|'); g.fillStyle = '#2a1f38'; g.fillRect(x, y, PLACA.w, PLACA.h); g.fillStyle = '#e8a530'; g.fillRect(x, y, PLACA.w, 6); g.fillRect(x, y + PLACA.h - 6, PLACA.w, 6); g.font = '60px Runa, Georgia, serif'; if (b) { const wa = g.measureText(a).width, x0 = x + (PLACA.w - wa - 34 - g.measureText(b).width) / 2; g.textAlign = 'left'; g.fillStyle = '#ffc53d'; g.fillText(a, x0, y + PLACA.h / 2 + 4); g.fillStyle = '#fff3cf'; g.fillText(b, x0 + wa + 34, y + PLACA.h / 2 + 4); } else { g.fillStyle = '#fff3cf'; g.textAlign = 'center'; g.fillText(a, x + PLACA.w / 2, y + PLACA.h / 2 + 4); } });
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.generateMipmaps = false; return t;
}
export class Museo3D {
  readonly homenaje = new Homenaje3D(); raiz = new Group(); readonly lugares: Puesta[]; private mat = matMaqueta(); private faltan: Puesta[]; private hoja: CanvasTexture; private chapa: MeshBasicMaterial;
  constructor(k: Castillo) {
    this.lugares = puestas(k); this.faltan = [...this.lugares]; const nombres = [...this.lugares.map((q) => `${q.sala.codigo}|${NOMBRE_SALA[q.sala.id]}`), ...Object.values(NOMBRE_REGION), 'LABORATORIO']; this.hoja = placas(nombres); this.chapa = new MeshBasicMaterial({ map: this.hoja, side: DoubleSide }); const filas = Math.ceil(nombres.length / 2);
    const cartel = (i: number, p: V3, yaw: number, w: number, cab = 0): void => { const g = new PlaneGeometry(w, (w * PLACA.h) / PLACA.w), uv = g.getAttribute('uv'); for (let n = 0; n < uv.count; n++) uv.setXY(n, ((i % 2) + uv.getX(n)) / 2, 1 - (Math.floor(i / 2) + 1 - uv.getY(n)) / filas); const m = new Mesh(g, this.chapa); m.rotation.order = 'YXZ'; m.rotation.set(-cab, yaw, 0); m.position.set(p.x, p.y, p.z); this.raiz.add(m); };
    this.lugares.forEach((q, i) => { const f = v3(Math.sin(q.yaw), 0, Math.cos(q.yaw)); cartel(i, mas(v3(q.p.x, 0.34, q.p.z), f, MESA.x / 2 + 0.03), q.yaw, PLACA.x); }); // en el costado de la mesa que da al pasillo
    k.tramos.slice(1).forEach((c, n) => { const e = k.tramos[0].dato.salidas[n], f = v3(-Math.sin((e.q * Math.PI) / 2), 0, -Math.cos((e.q * Math.PI) / 2)); cartel(this.lugares.length + n, mas(mas(e.p, f, 1.3), Y, n ? 10.6 : 6.6), Math.atan2(f.x, f.z), n ? 12 : 8); });
    { const p = new Mesh(new PlaneGeometry(5.2, 5), matPortal('taller', 'alba', 5.2, 5)); p.position.set(PASO_LAB.x, 2.5, PASO_LAB.z); this.raiz.add(p); cartel(nombres.length - 1, v3(PASO_LAB.x, 5.7, PASO_LAB.z), 0, 8); this.raiz.add(this.homenaje.raiz); }
  }
  /** Talla las que falten durante unos milisegundos, primero las más cercanas. */
  labra(ojo: V3, ms = 6): void {
    if (!this.faltan.length) return; const t0 = performance.now(); this.faltan.sort((a, b) => Math.hypot(b.p.x - ojo.x, b.p.z - ojo.z) - Math.hypot(a.p.x - ojo.x, a.p.z - ojo.z));
    do { const q = this.faltan.pop()!, { t, b } = maqueta(q.sala.id, q.sala.ala ? undefined : 'viento'), w = b.max.x - b.min.x, l = b.max.z - b.min.z, h = b.max.y - b.min.y, tumba = w > l * 1.05, k = Math.min(MESA.ancho / (tumba ? l : w), MESA.fondo / (tumba ? w : l), MESA.alto / h), m = new Mesh(t.geometria(), this.mat), g = new Group(); m.scale.setScalar(k); m.position.set((-(b.min.x + b.max.x) / 2) * k, -b.min.y * k + 0.02, (-(b.min.z + b.max.z) / 2) * k); g.add(m); g.rotation.y = (q.q * Math.PI) / 2 + (tumba ? Math.PI / 2 : 0); g.position.set(q.p.x, q.p.y, q.p.z); this.raiz.add(g); } while (this.faltan.length && performance.now() - t0 < ms);
  }
  get listo(): boolean { return !this.faltan.length; }
  liberar(): void { this.raiz.removeFromParent(); this.raiz.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); }); this.mat.dispose(); this.hoja.dispose(); this.chapa.dispose(); }
}
