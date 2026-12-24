// Sombra de contacto: una mancha a cuadros bajo cada cuerpo. Dice dónde pisa quien camina y sobre qué punto está quien vuela.
import { Color, DynamicDrawUsage, InstancedMesh, Matrix4, PlaneGeometry, Quaternion, ShaderMaterial, Vector3 } from 'three';
import type { Enemigo } from '../sim/enemigos.ts';
import type { Partida } from '../sim/partida.ts';
import { v3, type V3 } from '../sim/vec.ts';
import { rgb, U } from './materiales.ts';
import { P } from './paleta.ts';

/** Una sola lámina para todas las partidas. */ const LAMINA = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
const MAX = 32, ARRIBA = new Vector3(0, 1, 0), HASTA = 16;
export class Sombras {
  o: InstancedMesh; private m = new Matrix4(); private q = new Quaternion(); private s = new Vector3(); private p = new Vector3(); private n = new Vector3(); private c = new Color(); private pisos = new Map<number, { p: V3; n: V3; t: number } | null>(); private vez = 0;
  constructor() {
    this.o = new InstancedMesh(LAMINA, new ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { uNiebla: U.uNiebla }, vertexShader: 'varying vec2 u; varying vec3 k; void main(){ u = uv*2.-1.; k = instanceColor; gl_Position = projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 uNiebla; varying vec2 u; varying vec3 k; void main(){ vec2 g = (floor(u*k.y*10.)+.5)/(k.y*10.); float d = length(g), a = d < .55 ? .74 : d < .78 ? .5 : d < .98 ? .24 : 0.; if (a*k.x < .02) discard; gl_FragColor = vec4(mix(vec3(${rgb(P.tinta)})*.35, uNiebla*.12, .4), a*k.x); }` }), MAX);
    this.o.instanceMatrix.setUsage(DynamicDrawUsage); for (let i = 0; i < MAX; i++) this.o.setColorAt(i, this.c.setRGB(0, 0, 0)); this.o.frustumCulled = false; this.o.renderOrder = 1; this.o.count = 0;
  }
  actualizar(g: Partida, crece: (e: Enemigo) => number): void {
    let i = 0; this.vez++; const vivos = new Set<number>();
    for (const e of g.enemigos) { if (i >= MAX || e.vida <= 0) continue; vivos.add(e.id); const quieto = e.enSuelo && e.lanzado <= 0;
      if (!this.pisos.has(e.id) || (this.vez + e.id) % (quieto ? 9 : 3) === 0) { const r = g.mundo.rayo(v3(e.pos.x, e.pos.y + 0.6, e.pos.z), v3(0, -1, 0), HASTA); this.pisos.set(e.id, r ? { p: r.p, n: r.n, t: r.t } : null); }
      const s = this.pisos.get(e.id); if (!s) continue; const alto = Math.max(0, e.pos.y - s.p.y), k = (1 - alto / HASTA) * crece(e), r = e.radio * (e.jefe ? 1.5 : 1.9) * (1 + alto * 0.03); if (k < 0.05) continue;
      this.n.set(s.n.x, s.n.y, s.n.z); this.q.setFromUnitVectors(ARRIBA, this.n); const y = s.p.y - ((e.pos.x - s.p.x) * s.n.x + (e.pos.z - s.p.z) * s.n.z) / Math.max(0.3, s.n.y); this.m.compose(this.p.set(e.pos.x + s.n.x * 0.03, y + 0.03, e.pos.z + s.n.z * 0.03), this.q, this.s.set(r, 1, r)); this.o.setMatrixAt(i, this.m); this.o.setColorAt(i, this.c.setRGB(k, r, 0)); i++; }
    for (const id of this.pisos.keys()) if (!vivos.has(id)) this.pisos.delete(id); this.o.count = i; this.o.instanceMatrix.needsUpdate = true; this.o.instanceColor!.needsUpdate = true;
  }
}
