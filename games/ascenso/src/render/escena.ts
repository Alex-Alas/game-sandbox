// La escena: cielo, sol con sombras, cámara con peso, efectos y posproceso. Lee la partida; nunca la cambia.
import { Color, DirectionalLight, HalfFloatType, HemisphereLight, Mesh, NoToneMapping, PCFShadowMap, PerspectiveCamera, PointLight, Quaternion, Scene, SphereGeometry, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { Cazador, Pendulo } from '../sim/clases.ts';
import { N } from '../sim/numeros.ts';
import type { Partida, Sucedido } from '../sim/partida.ts';
import { copia, difAng, dist, lim, mezcla, mirada, v3, type V3 } from '../sim/vec.ts';
import { toca } from '../sim/zonas.ts';
import { Arma } from './armas.ts';
import { Castillo3D } from './castillo3d.ts';
import { Efectos } from './efectos.ts';
import { U, matCielo } from './materiales.ts';
import { AIRE, P } from './paleta.ts';

/** Segundos de reloj a altura de la línea: 0 abajo, 1 toda la sala de noche. */
export function fraccion(s: number): number { const T = [[180, 0.04], [120, 0.15], [100, 0.22], [60, 0.42], [30, 0.66], [10, 0.9], [0, 1]]; for (let i = 1; i < T.length; i++) if (s >= T[i][0]) { const [a, b] = [T[i - 1], T[i]]; return a[1] + ((b[1] - a[1]) * (a[0] - Math.min(s, 180))) / (a[0] - b[0]); } return 1; }
const FINAL = { uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uVel: { value: 0 }, uHerido: { value: 0 }, uAb: { value: 0 }, uAsp: { value: 1 }, uLento: { value: 0 }, uNoche: { value: 0 }, uAvisa: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: /* glsl */ `
  uniform sampler2D tDiffuse; uniform float uT,uVel,uHerido,uAb,uAsp,uLento,uNoche,uAvisa; varying vec2 vUv; float h(float n){ return fract(sin(n*127.1)*43758.5); }
  // Hombro suave por el canal mayor (conserva el tono) y paso a sRGB. Sin pie: las sombras frías no se ensucian.
  vec3 revela(vec3 c){ c = max(c,0.)*1.12; float p = max(c.r,max(c.g,c.b)); if (p > .72) { float n = 1.-.0784/(p-.72+.28); c *= n/p; c = mix(c, vec3(n), (1.-1./(.16*(p-n)+1.))); } return mix(c*12.92, 1.055*pow(max(c,vec3(.0031)),vec3(1./2.4))-.055, step(vec3(.0031),c)); }
  void main(){ vec2 q = vUv-.5; float r = length(q*vec2(uAsp,1.)); vec2 d = q*r*uAb; vec3 c = revela(vec3(texture2D(tDiffuse,vUv-d).r, texture2D(tDiffuse,vUv).g, texture2D(tDiffuse,vUv+d).b));
    float a = atan(q.y,q.x*uAsp)*22., i = floor(a), f = fract(a)-.5, k = h(i+floor(uT*11.)*17.); float l = step(1.-uVel*.42,k)*smoothstep(.42,0.,abs(f)*(.7+k))*smoothstep(.36+.3*h(i),1.02,r); c += vec3(.93,.9,.82)*l*.5*uVel;
    c = mix(c, vec3(dot(c,vec3(.3,.55,.15)))*vec3(.72,.78,1.15), uLento*.55); float v = smoothstep(.45,1.15,r); c *= 1.-v*(.42+.3*uLento+.25*uNoche); c = mix(c, vec3(.55,.03,.06), smoothstep(.35,1.05,r)*uHerido*.75); c += vec3(1.,.38,.04)*smoothstep(.55,1.1,r)*uAvisa*.5; gl_FragColor = vec4(c,1.); }` };

/** Lo que el jugador elige en el menú de opciones y toca a la imagen. */
export interface Ajustes { fov: number; sacudida: number; destellos: number; calidad: number }
export class Vista {
  ajustes: Ajustes = { fov: 100, sacudida: 1, destellos: 1, calidad: 3 }; /** Quien pide menos movimiento no recibe sacudidas, inclinaciones ni golpes de campo de visión. */ calma = false; private ocaso = 0; private avisa = 0;
  r: WebGLRenderer; camara = new PerspectiveCamera(N.camara.fov, 1, 0.08, 1600); escena = new Scene(); private comp: EffectComposer; private final: ShaderPass; private paseArma: RenderPass; private bloom: UnrealBloomPass;
  private sol = new DirectionalLight(0xffffff, 3); private cielo: Mesh; private amb = new HemisphereLight(0xffffff, 0x000000, 1); private focos: PointLight[] = [];
  castillo: Castillo3D | null = null; efectos: Efectos | null = null; arma: Arma | null = null; private partida: Partida | null = null;
  private fov: number = N.camara.fov; private roll = 0; private temblor = 0; private patada = 0; private baja = 0; private herido = 0; private lento = 0; private vel = 0; private yaw = 0; private pitch = 0; private linea = 0.22; private gesto = 0; private moja = 0; private borde = 0.22; private aire = 'fragua' as keyof typeof AIRE; private previa: V3 = v3(); private ojoY = N.cuerpo.ojo;
  private calido = new Color(P.solInicio); escalaPix = 1; private lentos = 0; private rapidos = 0; ms = 8; private colores = { amb: new Color(), reb: new Color(), cen: new Color(), nie: new Color() };

  constructor(canvas: HTMLCanvasElement) {
    this.r = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap; this.r.toneMapping = NoToneMapping; this.r.info.autoReset = false;
    this.cielo = new Mesh(new SphereGeometry(700, 48, 32), matCielo()); this.cielo.frustumCulled = false; this.cielo.renderOrder = -1; this.escena.add(this.cielo, this.amb, this.sol, this.sol.target);
    const s = this.sol.shadow; this.sol.castShadow = true; s.mapSize.set(2048, 2048); Object.assign(s.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 1, far: 260 }); s.bias = -0.0004; s.normalBias = 0.06; for (let i = 0; i < 4; i++) { const l = new PointLight(P.peligro, 0, 42, 1.5); this.focos.push(l); this.escena.add(l); }
    const tam = new Vector2(canvas.clientWidth || 1280, canvas.clientHeight || 720); this.comp = new EffectComposer(this.r, new WebGLRenderTarget(tam.x, tam.y, { type: HalfFloatType, samples: 4 }));
    const vacia = new Scene(); this.paseArma = new RenderPass(vacia, new PerspectiveCamera()); this.paseArma.clear = false; this.paseArma.clearDepth = true; this.bloom = new UnrealBloomPass(new Vector2(tam.x / 2, tam.y / 2), 0.42, 0.55, 1.0); this.final = new ShaderPass(FINAL); this.comp.addPass(new RenderPass(this.escena, this.camara)); this.comp.addPass(this.paseArma); this.comp.addPass(this.bloom); this.comp.addPass(this.final); this.medir();
  }
  medir(): void { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(Math.min(devicePixelRatio, [0.6, 0.8, 1, 1.5][this.ajustes.calidad]) * this.escalaPix); this.r.setSize(w, h, false); this.comp.setPixelRatio(this.r.getPixelRatio()); this.comp.setSize(w, h); this.camara.aspect = w / h; this.camara.updateProjectionMatrix(); if (this.arma) { this.arma.camara.aspect = w / h; this.arma.camara.updateProjectionMatrix(); } this.final.uniforms.uAsp.value = w / h; }
  /** Aplica las opciones: resolución, sombras, resplandor y ángulo de visión. */
  ajustar(a: Ajustes): void { this.ajustes = a; const m = [512, 1024, 2048, 2048][a.calidad], s = this.sol.shadow; this.sol.castShadow = a.calidad > 0; if (s.mapSize.x !== m) { s.mapSize.set(m, m); s.map?.dispose(); s.map = null; } this.bloom.enabled = a.calidad > 0; this.bloom.strength = 0.42 * (0.4 + 0.6 * a.destellos); this.escalaPix = 1; this.medir(); }
  /** Prepara la vista de una partida nueva. Sin arma, sirve de fondo para el título. */
  empezar(g: Partida, conArma = true): void {
    if (this.castillo) { this.escena.remove(this.castillo.raiz); this.castillo.liberar(); } if (this.efectos) this.escena.remove(this.efectos.raiz);
    this.partida = g; this.castillo = new Castillo3D(g); this.efectos = new Efectos(); this.escena.add(this.castillo.raiz, this.efectos.raiz); this.arma = conArma ? new Arma(g.clase.id) : null; this.paseArma.enabled = conArma; if (this.arma) { this.paseArma.scene = this.arma.escena; this.paseArma.camera = this.arma.camara; }
    this.linea = this.borde = fraccion(g.reloj); this.aire = g.castillo.tramos[g.tramo].region; this.pintarAire(1); this.roll = this.herido = this.temblor = this.baja = this.ocaso = this.avisa = 0; this.previa = copia(g.jugador.pos); this.yaw = g.jugador.yaw; this.medir();
  }
  suceso(s: Sucedido): void {
    const g = this.partida!; this.efectos!.suceso(s, g); this.arma?.suceso(s); const d = s.d, S = (x: number): void => { this.temblor = Math.min(1.4, this.temblor + x * N.camara.sacude * (this.calma ? 0 : this.ajustes.sacudida)); };
    switch (s.t) {
      case 'herido': this.herido = 1; S(0.5); break; case 'golpe': S(0.09); break; case 'muerte': S(d.tipo === 'remate' ? 0.3 : 0.16); break; case 'aterriza': this.baja = Math.min(0.42, d.v * 0.016); if (d.v > 18) S(0.25); break; case 'riel': this.baja = 0.16; this.patada = Math.max(this.patada, 0.35); break; case 'riel-fin': if (d.como === 'salto') this.patada = 0.5; break; case 'impulso': case 'embiste': case 'lance': this.patada = 1; break; case 'lance-fin': this.patada = 0.6; break; case 'honda': this.patada = 0.7 + 0.5 * d.k; S(0.12 + 0.2 * d.k); break; case 'jala': S(0.2); break; case 'hebra-choca': S(0.22); break; case 'cierre-fin': S(0.8); this.patada = 1; break;
      case 'brota': this.castillo!.brota(d.tramos); break; case 'poda': this.castillo!.poda(d.tramos); break;
      case 'zona': S(d.r > 40 ? 0.45 : lim(1 - dist(d.p, g.jugador.pos) / 22, 0, 1) * 0.4); break; case 'revienta': S(0.22); break; case 'jefe': case 'fase': case 'dia-cae': S(0.8); break; case 'jefe-muere': S(1.2); this.patada = 1; break; case 'fin': if (d.f === 'gano') this.ocaso = 0.001; break;
      case 'explosion': S(lim(1 - dist(d.p, g.jugador.pos) / 24, 0, 1) * 0.55); break; case 'cohete': this.pitch += 0.012; break; case 'escopeta': S(0.2); this.patada = 0.4; break; case 'parry': S(d.perfecto ? 0.35 : 0.15); this.patada = d.perfecto ? 0.7 : 0.2; break; case 'onda': S(lim(1 - dist(d.p, g.jugador.pos) / 26, 0, 1) * 0.6); break; case 'tajo-paso': S(0.16); break; case 'tajo-fin': S(0.8); this.patada = 1; break;
      case 'tiempo': if (d.s > 0) { this.borde = Math.max(this.borde, this.linea); this.gesto = Math.min(0.3, this.gesto + 0.025 + d.s * 0.012); this.moja = 1; } break; case 'sello-entra': case 'sello-sale': this.previa = copia(g.jugador.pos); this.patada = 1; break; case 'sello-falla': case 'caida': this.previa = copia(g.jugador.pos); this.herido = 0.8; break;
    }
  }
  private pintarAire(k: number): void { const A = AIRE[this.aire], c = this.colores; for (const [a, h] of [[c.amb, A.ambiente], [c.reb, A.rebote], [c.cen, A.cenit], [c.nie, A.niebla]] as const) a.lerp(new Color(h), k); this.amb.color.copy(c.amb); this.amb.groundColor.copy(c.reb); this.amb.intensity += (A.fuerza * 4.2 - this.amb.intensity) * k; U.uCenit.value.copy(c.cen); U.uNiebla.value.copy(c.nie); }

  /** Dibuja un cuadro. `alfa` interpola entre el paso anterior y el actual; la mirada va directo del ratón. */
  dibujar(g: Partida, dt: number, alfa: number, antes: V3, yaw: number, pitch: number): void {
    const j = g.jugador, C = N.camara; U.uT.value += dt; const base = mezcla(antes, j.pos, alfa), agachado = j.alto < N.cuerpo.alto - 0.1; this.ojoY += ((agachado ? N.cuerpo.ojoSlide : N.cuerpo.ojo) - this.ojoY) * Math.min(1, dt * 14);
    this.previa = Math.hypot(base.x - this.previa.x, base.y - this.previa.y, base.z - this.previa.z) > 4 ? mezcla(this.previa, base, 0.5) : v3(base.x, this.previa.y + (base.y - this.previa.y) * Math.min(1, j.enSuelo ? dt * 32 : 1), base.z);
    if (this.calma) this.patada = this.baja = 0; const s = j.rapidez, exceso = this.calma ? 0 : lim((s - N.suelo.velocidad) / 14, 0, 1); this.vel += (lim((s - 12) / 15, 0, 1) - this.vel) * Math.min(1, dt * 7); this.patada = Math.max(0, this.patada - dt * 3.4); this.baja += (0 - this.baja) * Math.min(1, dt * 9); this.herido = Math.max(0, this.herido - dt * 1.9); this.temblor = Math.max(0, this.temblor - dt * 2.6);
    const enriel = j.riel ? 1 : 0, lateral = -(j.vel.x * -Math.cos(yaw) + j.vel.z * Math.sin(yaw)) * C.rollCorrer, meta = j.pared ? j.pared.lado * -C.rollPared : j.slide ? 0.05 + lateral : enriel ? lateral * 1.5 : lateral * 0.4; this.roll += ((this.calma ? 0 : lim(meta, -0.3, 0.3)) - this.roll) * Math.min(1, dt * C.suave); this.pitch *= Math.exp(-dt * 12);
    this.fov += (this.ajustes.fov + exceso * C.fovVel + this.patada * C.fovImpulso - this.fov) * Math.min(1, dt * 10); if (Math.abs(this.camara.fov - this.vfov()) > 0.01) { this.camara.fov = this.vfov(); this.camara.updateProjectionMatrix(); }
    const t = this.temblor * this.temblor, w = U.uT.value * 38, tx = Math.sin(w) * t * 0.03 + Math.sin(w * 2.3) * t * 0.014, ty = Math.cos(w * 1.3) * t * 0.03, d = mirada(yaw + tx, lim(pitch + ty + this.pitch, -1.55, 1.55)); this.camara.position.set(this.previa.x, this.previa.y + this.ojoY - this.baja, this.previa.z); this.camara.up.set(0, 1, 0); this.camara.lookAt(this.previa.x + d.x, this.previa.y + this.ojoY - this.baja + d.y, this.previa.z + d.z); this.camara.rotateZ(this.roll + tx * 0.6);
    this.camara.updateMatrixWorld(); this.mundo(g, dt, this.camara.position);
    if (this.arma) { this.arma.camara.updateMatrixWorld(); const so = U.uSol.value.clone().applyQuaternion(new Quaternion().copy(this.camara.quaternion).invert()); this.arma.actualizar(g, dt, U.uLinea.value.x, so, difAng(yaw, this.yaw), pitch - this.efPitch, this.roll); } this.yaw = yaw; this.efPitch = pitch;
    this.efectos!.actualizar(g, dt, this.camara, this.arma ? this.arma.mano(this.camara) : j.ojo);
    const f = this.final.uniforms, cl = g.clase, tajo = cl instanceof Cazador && cl.tajo ? 1 : 0; this.lento += (tajo - this.lento) * Math.min(1, dt * 14); f.uLento.value = this.lento; f.uT.value = U.uT.value; f.uVel.value = Math.max(this.vel, (cl instanceof Pendulo && cl.lance) || (cl instanceof Cazador && cl.embiste) || j.impulso ? 0.9 : 0); const zona = g.zonas.some((z) => !z.barra && toca(z, j.pos, j.alto)) ? 1 : 0; this.avisa += (zona - this.avisa) * Math.min(1, dt * 12); f.uAvisa.value = this.avisa * (0.7 + 0.3 * Math.sin(U.uT.value * 14)); f.uHerido.value = Math.max(this.herido * 0.8 * (0.35 + 0.65 * this.ajustes.destellos), (g.infinito ? g.reloj < 15 : j.vida < 30) ? 0.35 + 0.12 * Math.sin(U.uT.value * 5) : 0); f.uAb.value = this.vel * 0.006 + this.patada * 0.02 + this.herido * 0.016; f.uNoche.value = lim((U.uLinea.value.x - 0.7) / 0.3, 0, 1); this.render();
  }
  private efPitch = 0;
  private vfov(): number { return (2 * Math.atan(Math.tan((this.fov * Math.PI) / 360) / Math.max(1.2, this.camara.aspect)) * 180) / Math.PI; }
  /** Lo que comparten la partida y el título: aire, sol, línea y focos. */
  private mundo(g: Partida, dt: number, ojo: { x: number; y: number; z: number }): void {
    const c = g.castillo.tramos[g.tramo], avance = g.infinito ? 0.5 - 0.5 * Math.cos((c.paso / 30) * Math.PI) : c.paso / Math.max(1, g.castillo.pasos.length - 1); this.aire = c.region; this.pintarAire(Math.min(1, dt * 1.2));
    const el = ((54 - 32 * avance) * Math.PI) / 180, az = 0.7, sol = U.uSol.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), f = Math.max(fraccion(g.reloj), this.ocaso); if (this.ocaso) this.ocaso = Math.min(1, this.ocaso + dt * 0.7); U.uSolColor.value.set(P.solInicio).lerp(new Color(P.solCima), avance); this.sol.color.copy(U.uSolColor.value); this.sol.intensity = 3.6 * (1 - 0.5 * lim((f - 0.85) / 0.15, 0, 1)) * (1 - 0.9 * this.ocaso);
    const tx = 104 / 2048, x = Math.round(ojo.x / tx) * tx, y = Math.round(ojo.y / tx) * tx, z = Math.round(ojo.z / tx) * tx; this.sol.target.position.set(x, y, z); this.sol.position.set(x + sol.x * 130, y + sol.y * 130, z + sol.z * 130);
    this.linea += (f - this.linea) * Math.min(1, dt * 6); this.gesto = Math.max(0, this.gesto - dt * 0.13); this.moja = Math.max(0, this.moja - dt * 0.85); this.borde += (this.linea - this.borde) * Math.min(1, dt * 1.2); U.uLinea.value.set(Math.max(0.015, this.linea - this.gesto), this.borde, this.moja, g.reloj < 30 ? 2 : 1.15);
    this.castillo!.actualizar(dt, ojo); const fs = this.castillo!.focos.map((q) => ({ q, l: dist(q.p, ojo as V3) })).filter((q) => q.l < 90).sort((a, b) => a.l - b.l); this.focos.forEach((l, i) => { const q = fs[i]; l.intensity = q ? q.q.k * 0.42 * lim((90 - q.l) / 25, 0, 1) * (0.92 + 0.08 * Math.sin(U.uT.value * 7 + i * 2)) : 0; if (q) { l.position.set(q.q.p.x, q.q.p.y, q.q.p.z); l.color.set(q.q.h).lerp(this.calido, 0.38); } });
  }
  /** Fondo del título: el castillo-árbol entero, girando despacio. */
  orbitar(g: Partida, dt: number): void {
    U.uT.value += dt; const a = U.uT.value * 0.035 + 2.4, b = { min: v3(1e9, 1e9, 1e9), max: v3(-1e9, -1e9, -1e9) }; for (const c of g.castillo.tramos) for (const v of c.vols) for (const k of ['x', 'y', 'z'] as const) { b.min[k] = Math.min(b.min[k], v.min[k]); b.max[k] = Math.max(b.max[k], v.max[k]); } const m = mezcla(b.min, b.max, 0.5), r = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.62 + 60;
    this.camara.fov = 48; this.camara.updateProjectionMatrix(); this.camara.position.set(m.x + Math.sin(a) * r, m.y - 34, m.z + Math.cos(a) * r); this.camara.up.set(0, 1, 0); this.camara.lookAt(m.x, m.y + 14, m.z); this.mundo(g, dt, this.camara.position); U.uRango.value.set(140, 950, 0.8); this.efectos!.actualizar(g, dt, this.camara, g.jugador.pos); const f = this.final.uniforms; f.uAvisa.value = f.uVel.value = f.uHerido.value = f.uAb.value = f.uLento.value = f.uNoche.value = 0; this.render(); U.uRango.value.set(30, 420, 0.86);
  }
  private render(): void { this.r.info.reset(); this.comp.render(); }
  /** Baja o sube la resolución interna según lo que tarde el cuadro. */
  adaptar(ms: number): void { this.ms += (ms - this.ms) * 0.05; if (this.ms > 21) this.lentos++; else this.lentos = 0; if (this.ms < 11) this.rapidos++; else this.rapidos = 0; if (this.lentos > 90 && this.escalaPix > 0.6 && this.ajustes.calidad > 0) { this.escalaPix -= 0.12; this.lentos = 0; this.medir(); } else if (this.rapidos > 900 && this.escalaPix < 1) { this.escalaPix = Math.min(1, this.escalaPix + 0.12); this.rapidos = 0; this.medir(); } }
}
