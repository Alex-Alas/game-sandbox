// El revelado: mundo y arma a un lienzo de alto rango, un resplandor corto a un cuarto de tamaño y el paso final a pantalla.
// Reemplaza la cadena de pases genérica para no copiar la imagen entera más veces de las necesarias.
import { BufferAttribute, BufferGeometry, Mesh, NoBlending, OrthographicCamera, type PerspectiveCamera, RGBFormat, Scene, ShaderMaterial, type Texture, UnsignedInt101111Type, Vector2, type WebGLRenderer, WebGLRenderTarget } from 'three';

const PLANO = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }';
const pase = (uniforms: Record<string, { value: unknown }>, fragmentShader: string): ShaderMaterial => new ShaderMaterial({ uniforms, vertexShader: PLANO, fragmentShader, depthTest: false, depthWrite: false, blending: NoBlending });
/** La imagen final: viñeta, estelas de velocidad, avisos en los bordes, bandas de presentación y el azul de estar bajo el agua. */
const FINAL = /* glsl */ `
  uniform sampler2D tMundo,tLuz,tLuz2; uniform float uT,uVel,uHerido,uAb,uAsp,uLento,uNoche,uAvisa,uHondo,uBandas,uBrillo; varying vec2 vUv; float h(float n){ return fract(sin(n*127.1)*43758.5); }
  // Hombro suave por el canal mayor (conserva el tono y quema hacia el blanco cálido, nunca al rosa) y paso a sRGB. Sin pie: las sombras frías no se ensucian.
  vec3 revela(vec3 c){ c = max(c,0.)*1.12; float p = max(c.r,max(c.g,c.b)); if (p > .72) { float n = 1.-.0784/(p-.72+.28); c *= n/p; c = mix(c, vec3(n,n*.96,n*.84), (1.-1./(.16*(p-n)+1.))); } return mix(c*12.92, 1.055*pow(max(c,vec3(.0031)),vec3(1./2.4))-.055, step(vec3(.0031),c)); }
  void main(){ vec2 u = vUv, q = vUv-.5; if (uHondo > 0.) u += vec2(sin(vUv.y*22.+uT*2.6),cos(vUv.x*18.+uT*2.1))*.0035*uHondo; float r = length(q*vec2(uAsp,1.)); vec2 d = q*r*uAb; vec3 c = uAb > .001 ? vec3(texture2D(tMundo,u-d).r, texture2D(tMundo,u).g, texture2D(tMundo,u+d).b) : texture2D(tMundo,u).rgb;
    c += (texture2D(tLuz,u).rgb*.6 + texture2D(tLuz2,u).rgb*.7)*uBrillo; c = mix(c, c*vec3(.35,.8,.95)+vec3(.004,.04,.055), uHondo); c = revela(c);
    if (uVel > .01) { float a = atan(q.y,q.x*uAsp)*22., i = floor(a), f = fract(a)-.5, k = h(i+floor(uT*11.)*17.); float l = step(1.-uVel*.42,k)*smoothstep(.42,0.,abs(f)*(.7+k))*smoothstep(.36+.3*h(i),1.02,r); c += vec3(.93,.9,.82)*l*.5*uVel; }
    c = mix(c, vec3(dot(c,vec3(.3,.55,.15)))*vec3(.72,.78,1.15), uLento*.55); float v = smoothstep(.45,1.15,r); c *= 1.-v*(.42+.3*uLento+.25*uNoche+.3*uHondo); c = mix(c, vec3(.55,.03,.06), smoothstep(.35,1.05,r)*uHerido*.75); c += vec3(1.,.38,.04)*smoothstep(.55,1.1,r)*uAvisa*.5; c *= step(uBandas*.11, min(vUv.y,1.-vUv.y)); gl_FragColor = vec4(c,1.); }`;

export class Revelado {
  /** Lo que la escena escribe en cada cuadro. */
  u = { uT: { value: 0 }, uVel: { value: 0 }, uHerido: { value: 0 }, uAb: { value: 0 }, uAsp: { value: 1 }, uLento: { value: 0 }, uNoche: { value: 0 }, uAvisa: { value: 0 }, uHondo: { value: 0 }, uBandas: { value: 0 }, uBrillo: { value: 1 } };
  resplandor = true; private r: WebGLRenderer; private mundo: WebGLRenderTarget; private luz: WebGLRenderTarget[]; private cam = new OrthographicCamera(); private tri: Mesh; private escena = new Scene(); private final: ShaderMaterial;
  private criba = pase({ t: { value: null }, p: { value: new Vector2() } }, 'uniform sampler2D t; uniform vec2 p; varying vec2 vUv; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec3 s = texture2D(t, vUv + (vec2(float(i/2),mod(float(i),2.))-.5)*2.*p).rgb; float l = max(s.r,max(s.g,s.b)); c += min(s*smoothstep(.95,1.25,l), 4.); } gl_FragColor = vec4(c*.25,1.); }');
  private funde = pase({ t: { value: null }, p: { value: new Vector2() } }, 'uniform sampler2D t; uniform vec2 p; varying vec2 vUv; void main(){ vec3 c = texture2D(t,vUv).rgb*.227; c += (texture2D(t,vUv+p*1.385).rgb+texture2D(t,vUv-p*1.385).rgb)*.316; c += (texture2D(t,vUv+p*3.231).rgb+texture2D(t,vUv-p*3.231).rgb)*.0702; gl_FragColor = vec4(c,1.); }');
  constructor(r: WebGLRenderer) {
    this.r = r; const f = { format: RGBFormat, type: UnsignedInt101111Type } as const; this.mundo = new WebGLRenderTarget(1, 1, { ...f, samples: 4 }); this.luz = [0, 1, 2, 3].map(() => new WebGLRenderTarget(1, 1, { ...f, depthBuffer: false }));
    this.final = pase({ ...this.u, tMundo: { value: this.mundo.texture }, tLuz: { value: this.luz[0].texture }, tLuz2: { value: this.luz[2].texture } }, FINAL);
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2)); this.tri = new Mesh(g, this.final); this.tri.frustumCulled = false; this.escena.add(this.tri);
  }
  /** Tamaño en píxeles reales. */
  medir(w: number, h: number): void { w = Math.max(1, Math.floor(w)); h = Math.max(1, Math.floor(h)); this.mundo.setSize(w, h); this.luz.forEach((l, i) => { l.setSize(Math.max(1, w >> (i < 2 ? 2 : 4)), Math.max(1, h >> (i < 2 ? 2 : 4))); }); }
  private pinta(m: ShaderMaterial, a: WebGLRenderTarget | null, t?: Texture, x = 0, y = 0): void { if (t) { m.uniforms.t.value = t; (m.uniforms.p.value as Vector2).set(x, y); } this.tri.material = m; this.r.setRenderTarget(a); this.r.render(this.escena, this.cam); }
  /** Compila de antemano todo lo que hay en una escena, para que nada tironee al aparecer. */
  compilar(escena: Scene, cam: PerspectiveCamera): void { this.r.setRenderTarget(this.mundo); this.r.compile(escena, cam); this.r.setRenderTarget(null); }
  dibujar(escena: Scene, cam: PerspectiveCamera, arma: { escena: Scene; camara: PerspectiveCamera } | null): void {
    const r = this.r, [a, b, c, d] = this.luz; r.autoClear = false; r.setRenderTarget(this.mundo); r.clear(); r.render(escena, cam); if (arma) { r.clearDepth(); r.render(arma.escena, arma.camara); }
    if (this.resplandor) {
      const auto = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; this.pinta(this.criba, a, this.mundo.texture, 1 / this.mundo.width, 1 / this.mundo.height); this.pinta(this.funde, b, a.texture, 1 / a.width, 0); this.pinta(this.funde, a, b.texture, 0, 1 / a.height); this.pinta(this.funde, c, a.texture, 1.5 / a.width, 0); this.pinta(this.funde, d, c.texture, 0, 1 / c.height); this.pinta(this.funde, c, d.texture, 1.6 / c.width, 0); r.shadowMap.needsUpdate = auto;
    } else for (const l of [a, c]) { r.setRenderTarget(l); r.clear(); }
    this.pinta(this.final, null);
  }
}
