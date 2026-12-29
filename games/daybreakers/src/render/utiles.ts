// Cómo se ve lo que presta cada mundo: el útil aparece en grande, recortado en papel como su icono, y hace lo suyo; el resto son marcas de tinta sobre la sala.
import { AdditiveBlending, BoxGeometry, CanvasTexture, CatmullRomCurve3, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry, ShaderMaterial, Shape, ShapeGeometry, SRGBColorSpace, type Texture, TubeGeometry, Vector3 } from 'three';
import { UTIL, type MundoConUtil } from '../sim/prestadas.ts';
import type { Partida } from '../sim/partida.ts';
import { copia, dist, mas, por, resta, unidad, v3, type V3 } from '../sim/vec.ts';
import { ATLAS, COLUMNAS } from '../ui/atlas.ts';
import { tira } from '../ui/iconos.ts';
import type { Efectos } from './efectos.ts';

const COLOR: Record<MundoConUtil, number> = { maqueta: 0xffe9b8, tinta: 0x7fe0d0, ps1: 0xc8ff3a, roja: 0xff2a2a, medianoche: 0x8fb4ff, damero: 0xc890ff, cuento: 0xff9ac0, crepusculo: 0xffb46a, verde: 0xa8f03a, sol: 0xffd84a, taller: 0xf8a0ff };
const TINTA = 0x14101f, PAPEL = 0xf6ecd4;
/** Una calcomanía sobre el piso o el aire: pincelada (0) o tablero que se rompe desde el centro (1). Se borra a mordiscos, sin transparencia pareja. */
const calco = (modo: number, a: number, b: number): ShaderMaterial => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { k: { value: 0 }, a: { value: new Color(a) }, b: { value: new Color(b) }, m: { value: modo }, z: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float k,m,z; uniform vec3 a,b; varying vec2 u; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float r(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ if (m < .5) { float y = abs(u.y-.5)*2., cerda = r(vec2(u.x*z*.5,u.y*34.)), borde = .62+.34*r(vec2(u.x*z*1.1,floor(u.y*2.)*9.)); float llega = step(u.x, k*22.); float seco = step(k*1.15 + .32*smoothstep(.55,1.,u.x), cerda*.75+.3); if (y > borde || llega*seco < .5) discard; gl_FragColor = vec4(mix(a,b,step(.8,cerda)*.8+step(borde-.13,y)), 1.); }
      else { vec2 q = (u-.5)*2.; float d = length(q), frente = min(1.,.35+k*7.), g = r(q*5.); if (d > frente*(.86+.14*g) || d < (k-.28)*1.5+.2*g) discard; vec2 c = floor(q*4.); float t = mod(c.x+c.y,2.); gl_FragColor = vec4(d > frente*(.86+.14*g)-.05 ? b : mix(a,b,t), 1.); } }` });
const CHAPITA = new PlaneGeometry(0.1, 0.1);
/** Bajan de a doce por segundo, como todo lo recortado. */
const pasos = (k: number, dura: number): number => Math.floor(k * dura * 12) / (dura * 12);

/** Los iconos de los útiles, recortados del atlas en una hoja chica: el atlas entero (2400 × 6000) frenaba casi un segundo al subirlo, para usar once. */ let hoja: Texture | null = null; const MIOS = ATLAS.flatMap((n, i) => (n.startsWith('p-') ? [i] : [])), ANCHO = 4, ALTO = Math.ceil(MIOS.length / ANCHO), CELDA = 240;
const cargar = (sube?: (t: Texture) => void): Texture => {
  const c = document.createElement('canvas'); c.width = ANCHO * CELDA; c.height = ALTO * CELDA; const g = c.getContext('2d', { willReadFrequently: true })!, x = new CanvasTexture(c); x.colorSpace = SRGBColorSpace;
  const filas = [...new Set(MIOS.map((i) => Math.floor(i / COLUMNAS)))]; void Promise.all(filas.map((y) => fetch(tira(y)).then((r) => r.blob()).then((r) => createImageBitmap(r)).then((f) => { /* se descomprime en otro hilo */ const w = f.width / COLUMNAS; MIOS.forEach((i, n) => { if (Math.floor(i / COLUMNAS) === y) g.drawImage(f, (i % COLUMNAS) * w, 0, w, f.height, (n % ANCHO) * CELDA, Math.floor(n / ANCHO) * CELDA, CELDA, CELDA); }); f.close(); }))).then(() => { x.needsUpdate = true; sube?.(x); }, () => {}); return x;
};

export class Utiles {
  private E: Efectos; private ficha: Group | null = null; private haz: Mesh | null = null; private punto: Mesh | null = null; private charco: Group | null = null; private pica = 0;
  constructor(E: Efectos) { this.E = E; }
  /** Un ejemplar de cada material de acá. No se tiran nunca: al tirar el último, su programa se pierde y el próximo uso lo compila de nuevo. */
  ensayar(sube: (t: Texture) => void): Mesh[] { hoja ??= cargar(sube); return [this.pegatina('ps1', 0.1), new Mesh(CHAPITA, calco(0, TINTA, PAPEL)), new Mesh(CHAPITA, new MeshBasicMaterial({ side: DoubleSide }))]; }
  /** El icono del útil, en grande. */
  private pegatina(k: string, lado: number): Mesh {
    const t = (hoja ??= cargar()), i = MIOS.indexOf(ATLAS.indexOf(`p-${k}`)), g = new PlaneGeometry(lado, lado), uv = g.attributes.uv, c = i % ANCHO, f = Math.floor(i / ANCHO);
    for (let n = 0; n < uv.count; n++) uv.setXY(n, (c + 0.01 + uv.getX(n) * 0.98) / ANCHO, 1 - (f + 0.99 - uv.getY(n) * 0.98) / ALTO); const m = new Mesh(g, new MeshBasicMaterial({ map: t, alphaTest: 0.5, side: DoubleSide })); m.frustumCulled = false; return m;
  }
  /** Sale en `p`, mira a la cámara y hace su gesto. */
  private asoma(k: string, p: V3, lado: number, dura: number, gesto: (m: Mesh, k: number) => void): void { const c = new Group(), m = this.pegatina(k, lado); c.add(m); c.userData.propio = true; c.position.set(p.x, p.y, p.z); this.E.fugaz(c, dura, (q) => { if (this.ojo) c.quaternion.copy(this.ojo.quaternion); gesto(m, pasos(q, dura)); if (q > 0.98) m.visible = false; }); }
  private ojo: Object3D | null = null;
  private piso(modo: number, a: number, b: number, c: V3, w: number, l: number, giro: number, dura: number, alza = 0.12): void { const m = new Mesh(new PlaneGeometry(w, l).rotateX(-Math.PI / 2), calco(modo, a, b)); m.position.set(c.x, c.y + alza, c.z); m.rotation.y = giro; m.renderOrder = 3; m.frustumCulled = false; m.userData.propio = true; const u = (m.material as ShaderMaterial).uniforms; u.z.value = w; this.E.fugaz(m, dura, (k) => { u.k.value = pasos(k, dura); }); }
  suceso(t: string, d: Record<string, any>, g: Partida): void {
    const E = this.E, k = d.k as MundoConUtil, h = COLOR[k] ?? 0xffffff, p = d.p as V3;
    if (t === 'presta-falla') return;
    if (t === 'presta-giro') { E.chispas(p, por(d.dir, -1), 14, COLOR.damero, 14, 0.5, 0.7, 1.4); return; }
    if (t === 'presta-carga') { for (const q of [d.a, d.b] as V3[]) { E.aro(mas(q, v3(0, 1, 0), 1), 0.4, UTIL.ps1.r, COLOR.ps1, 0.35); this.piso(1, TINTA, COLOR.ps1, q, UTIL.ps1.r * 2, UTIL.ps1.r * 2, 0, 0.7); E.chispas(mas(q, v3(0, 1, 0), 1), v3(0, 1, 0), 26, COLOR.ps1, 11, 1.4, 0.8, 1.6); } E.destello(d.b, COLOR.ps1, 260); return; }
    if (t === 'presta-frasco') { E.chispas(p, v3(0, 1, 0), 24, COLOR.verde, 10, 1.1, 0.7, 1.5); E.chispas(p, v3(0, 1, 0), 9, PAPEL, 8, 1, 0.6, 1); E.destello(p, COLOR.verde, 200); return; }
    if (t === 'presta-fin') {
      if (k === 'tinta') { const a = d.a as V3, u = resta(p, a), l = Math.max(1, dist(a, p)); this.piso(0, TINTA, COLOR.tinta, mas(a, u, 0.5), l + 2, 3.4, Math.atan2(-u.z, u.x), 2.4, 0.16); E.chispas(p, unidad(u), 18, TINTA, 12, 0.6, 0.9, 1); }
      else { this.piso(1, TINTA, PAPEL, p, d.r * 2.1, d.r * 2.1, 0.4, 1.1); E.anillo(p, d.r, COLOR.damero, 0.4); E.chispas(p, v3(0, 1, 0), 26, PAPEL, 13, 1.3, 0.8, 1.2); E.destello(mas(p, v3(0, 1, 0), 2), COLOR.damero, 300); this.asoma('damero', mas(mas(p, v3(0, 1, 0), 2.4), v3(Math.sin(g.jugador.yaw), 0, Math.cos(g.jugador.yaw)), 5), 3.4, 0.5, (m, q) => { m.position.y = Math.max(0, 1 - q * 4) * 3; m.scale.set(q < 0.4 ? 1.25 : 1, q < 0.4 ? 0.7 : 1, 1); }); } return;
    }
    const dir = d.dir as V3, o = d.o as V3, delante = mas(o, dir, 3.4), lado = unidad(v3(dir.z, 0, -dir.x)); E.destello(mas(delante, v3(0, 1, 0), 2), h, 34);
    switch (k) {
      case 'maqueta': this.asoma(k, delante, 2.6, 0.42, (m, q) => { m.rotation.z = 0.5 - q * 1.2; m.scale.set(q > 0.3 && q < 0.7 ? 0.62 : 1, 1.05, 1); }); for (const s of [-1, 1]) E.hilo(mas(mas(o, dir, 5), lado, -5.5), mas(mas(o, dir, 5 + s), lado, 5.5), 0.1, PAPEL, 1.3, 0.3); E.chispas(delante, dir, 34, PAPEL, 15, 0.9, 0.9, 0.95, 10, 0.8); break;
      case 'tinta': E.chispas(delante, dir, 16, TINTA, 10, 0.8, 1, 1); this.asoma(k, mas(delante, lado, 1.1), 2.2, 0.36, (m, q) => { m.rotation.z = 0.9 - q * 2; m.position.x = -q * 1.6; }); break;
      case 'ps1': E.anillo(p, 1.6, h, 0.6); E.aro(mas(p, v3(0, 1, 0), 1), 2.2, 0.3, h, 0.3); break;
      case 'roja': this.asoma(k, mas(delante, v3(0, 1, 0), 0.4), 2.3, 0.7, (m, q) => { m.position.y = q < 0.4 ? q * 1.6 : 0.64; m.rotation.z = q > 0.5 ? 0.16 : 0; }); E.aro(p, d.r, 0.5, h, 0.45); E.aro(p, d.r * 0.7, 0.5, h, 0.3); for (const e of g.enemigos) if (e.vida > 0 && dist(e.centro, p) < d.r) E.hilo(e.centro, p, 0.09, h, 2.2, 0.35); break;
      case 'medianoche': this.asoma(k, mas(mas(o, dir, 6), v3(0, 1, 0), 2), 3.6, 1.5, (m, q) => { m.position.y = Math.min(1, q * 5) * 1.2 - 1.2; m.rotation.z = Math.sin(q * 9) * 0.07; }); for (let i = 0; i < 3; i++) E.anillo(mas(p, v3(0, 1, 0), -0.8 + i * 0.05), d.r * (0.4 + i * 0.3), h, 0.6 + i * 0.25); E.chispas(p, v3(0, 1, 0), 40, 0xe8eeff, 16, 1.6, 0.45, 1.8, 1, 1.4); break;
      case 'damero': E.chispas(mas(p, v3(0, -1, 0), 0.8), v3(0, -1, 0), 14, PAPEL, 8, 1, 0.7, 1.1); E.anillo(mas(p, v3(0, -1, 0), 0.8), 2.2, h, 0.35); break;
      case 'cuento': this.tallo(p); E.chispas(p, v3(0, 1, 0), 26, h, 11, 1.2, 0.8, 1.3, 7, 0.9); E.anillo(p, d.r, 0x9af07a, 0.45); break;
      case 'crepusculo': this.asoma(k, mas(delante, lado, -1.2), 2.4, 0.6, (m, q) => { m.scale.x = Math.cos(q * 22) > 0 ? 1 : -1; }); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.5 + (i % 4) * 0.75, q = mas(mas(o, lado, Math.cos(a) * r), v3(0, 1, 0), Math.sin(a) * r); E.hilo(mas(q, dir, 1.5 + (i % 3)), mas(q, dir, 9 + (i % 5)), 0.06, i % 3 ? PAPEL : h, 1.2, 0.35 + (i % 3) * 0.08); } E.chispas(delante, dir, 26, h, 26, 0.35, 0.7, 1.4, 3, 0.6); break;
      case 'verde': { const m = this.pegatina(k, 0.9); m.userData.propio = true; const l = dist(o, p), de = mas(mas(o, dir, Math.min(1.6, l * 0.5)), lado, 0.5); this.E.fugaz(m, l / 40, (q) => { const x = mas(de, resta(p, de), q); m.position.set(x.x, x.y + Math.sin(q * Math.PI) * l * 0.06 - 0.3 * (1 - q), x.z); if (this.ojo) m.quaternion.copy(this.ojo.quaternion); m.rotateZ(Math.floor(q * l * 0.5) * 1.1); }); break; }
      case 'sol': this.asoma(k, mas(mas(o, dir, 2.2), lado, -0.9), 1.3, 0.3, (m, q) => { m.scale.setScalar(1.3 - q); }); break;
      case 'taller': this.asoma(k, delante, 2.5, 0.5, (m, q) => { m.position.x = [-1.4, 1.2, -0.8, 1.5, 0.4, 0][Math.min(5, Math.floor(q * 6))]; m.rotation.z = q % 0.34 > 0.17 ? 0.2 : -0.2; }); E.aro(p, 0.6, d.r, PAPEL, 0.4); E.anillo(mas(p, v3(0, 1, 0), -0.8), d.r * 0.6, h, 0.4); E.chispas(p, dir, 34, h, 12, 1.4, 0.7, 1.1, 12, 0.8); break;
    }
  }
  /** Un tallo que crece de golpe desde el piso, con la flor arriba. */
  private tallo(p: V3): void {
    const c = new Group(), verde = new MeshBasicMaterial({ color: 0x34b05c, side: DoubleSide }), oscuro = new MeshBasicMaterial({ color: 0x14605c, side: DoubleSide }), f = this.pegatina('cuento', 2.6), y = 6.4, curva = new CatmullRomCurve3([0, 1, 2, 3, 4, 5, 6].map((i) => new Vector3(Math.sin(i * 1.5) * 0.42 * (i ? 1 : 0), (i * y) / 6, Math.cos(i * 1.9) * 0.34 * (i ? 1 : 0)))); c.add(new Mesh(new TubeGeometry(curva, 40, 0.17, 7), verde)); const sombra = new Mesh(new TubeGeometry(curva, 40, 0.18, 7, false), oscuro); sombra.position.set(0.07, -0.02, 0.07); c.add(sombra);
    const hoja = new Shape(); hoja.moveTo(0, 0); hoja.bezierCurveTo(0.35, 0.55, 1.0, 0.5, 1.5, 0.05); hoja.bezierCurveTo(1.0, -0.3, 0.4, -0.32, 0, 0); for (let i = 0; i < 7; i++) { const q = curva.getPoint(0.12 + i * 0.12), m = new Mesh(new ShapeGeometry(hoja, 10), i % 2 ? verde : oscuro); m.position.copy(q); m.rotation.set(-0.5, i * 2.3, 0.35); m.scale.setScalar(1.15 - i * 0.07); c.add(m); }
    f.position.y = y + 0.3; c.add(f); c.position.set(p.x, p.y, p.z); c.userData.propio = true;
    this.E.fugaz(c, 1.3, (q) => { const k = pasos(q, 1.3), s = k < 0.2 ? 0.25 + k * 4 : k > 0.75 ? Math.max(0.01, 1 - (k - 0.75) * 4) : 1; c.scale.set(k < 0.2 ? 1.2 : 1, s, k < 0.2 ? 1.2 : 1); if (this.ojo) f.quaternion.copy(this.ojo.quaternion); });
  }
  /** Lo que dura más que un instante: la ficha guardada, el haz de la lupa y el charco del frasco. */
  actualizar(g: Partida, dt: number, cam: Object3D, mano: V3): void {
    this.ojo = cam; const q = g.presta, raiz = (this.E as unknown as { raiz: Group }).raiz;
    if (q.ficha) { if (!this.ficha) { this.ficha = new Group(); const m = this.pegatina('ps1', 1.5); m.position.y = 1.5; this.ficha.add(m); raiz.add(this.ficha); } const f = this.ficha, m = f.children[0]; f.visible = dist(q.ficha.p, g.jugador.pos) > 1.6; f.position.set(q.ficha.p.x, q.ficha.p.y, q.ficha.p.z); m.position.y = 1.5 + Math.floor(Math.sin(g.t * 3) * 3) * 0.06; m.rotation.y = Math.floor(g.t * 10) * 0.32; if ((this.pica -= dt) < 0) { this.pica = 0.5; this.E.anillo(q.ficha.p, 1.1, COLOR.ps1, 0.5); } } else if (this.ficha) { this.ficha.removeFromParent(); this.ficha = null; }
    if (q.foco) {
      if (!this.haz) { const de = (k: number, h: number): Mesh => { const m = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: new Color(h).multiplyScalar(k), transparent: true, blending: AdditiveBlending, depthWrite: false })); m.frustumCulled = false; raiz.add(m); return m; }; this.haz = de(2.6, 0xfff2b0); this.punto = de(1.1, 0xff9a2a); }
      const late = Math.floor(g.t * 24) % 2 ? 1 : 0.7; this.E.entre(this.haz, mano, q.foco, 0.09 * late); this.E.entre(this.punto!, mano, q.foco, 0.26 * late); this.haz.rotateZ(g.t * 9); this.E.chispas(q.foco, unidad(resta(mano, q.foco)), 3, COLOR.sol, 9, 0.9, 0.6, 2.2); this.E.destello(q.foco, COLOR.sol, 160);
    } else if (this.haz) { this.haz.removeFromParent(); this.punto!.removeFromParent(); this.haz = this.punto = null; }
    const c = q.curso; if (c?.k === 'verde') { if (!this.charco) { this.charco = this.E.nuevaZona(); raiz.add(this.charco); } this.E.ponerZona(this.charco, { id: 0, c: copia(c.c), r: UTIL.verde.r, alto: 2.4, aviso: 0.01, dura: UTIL.verde.dura, dano: 0, causa: 'esporas', t: 0.02 + c.t, dio: 0 }); if ((this.pica -= dt) < 0) { this.pica = 0.12; this.E.chispas(mas(c.c, new Vector3(Math.random() - 0.5, 0.05, Math.random() - 0.5) as unknown as V3, 6), v3(0, 1, 0), 1, COLOR.verde, 3, 0.3, 0.7, 1.4, -3, 0.9); } } else if (this.charco) { this.charco.removeFromParent(); this.charco = null; }
  }
}
