// El revelado: mundo y arma a un lienzo de alto rango, un resplandor corto a un cuarto de tamaño y el paso final a pantalla.
// Reemplaza la cadena de pases genérica para no copiar la imagen entera más veces de las necesarias.
import { BufferAttribute, BufferGeometry, Mesh, NoBlending, OrthographicCamera, type PerspectiveCamera, RGBFormat, Scene, ShaderMaterial, type Texture, UnsignedInt101111Type, Vector2, type WebGLRenderer, WebGLRenderTarget } from 'three';

const PLANO = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }';
const pase = (uniforms: Record<string, { value: unknown }>, fragmentShader: string): ShaderMaterial => new ShaderMaterial({ uniforms, vertexShader: PLANO, fragmentShader, depthTest: false, depthWrite: false, blending: NoBlending });
/** Del color de trabajo al de pantalla. Lo usa también la hoja de revisión: si no, se calibra a ciegas. */
export const REVELA = /* glsl */ `vec3 revela(vec3 c){ c = max(c,0.)*1.12; float p = max(c.r,max(c.g,c.b)); if (p > .72) { float n = 1.-.0784/(p-.72+.28); c *= n/p; c = mix(c, vec3(n,n*.96,n*.84), (1.-1./(.16*(p-n)+1.))); } return mix(c*12.92, 1.055*pow(max(c,vec3(.0031)),vec3(1./2.4))-.055, step(vec3(.0031),c)); }
  vec3 acaba(vec3 c){ float g0 = dot(c,vec3(.3,.55,.15)); c = max(mix(vec3(g0),c,1.16),0.); return mix(c, c*c*(3.-2.*c), .34); }`;
/** La imagen final: viñeta, estelas de velocidad, avisos en los bordes, bandas de presentación y el azul de estar bajo el agua. */
const FINAL = /* glsl */ `
  uniform sampler2D tMundo,tLuz,tLuz2; uniform float uT,uVel,uHerido,uAb,uAsp,uLento,uNoche,uAvisa,uHondo,uBandas,uBrillo,uDora; uniform vec2 uPx; uniform float uRetro,uTinta,uVelo,uVela; uniform vec2 uTajo; varying vec2 vUv; float h(float n){ return fract(sin(n*127.1)*43758.5); }
  // Hombro suave por el canal mayor (conserva el tono y quema hacia el blanco cálido, nunca al rosa) y paso a sRGB. Sin pie: las sombras frías no se ensucian.
  ${REVELA}
  // Suaviza bordes mezclando a lo largo del contraste. Solo cuando no hay muestras múltiples (uPx = 0 lo apaga).
  float lu(vec3 c){ return sqrt(min(dot(c,vec3(.3,.59,.11)),1.5)); }
  vec3 bordes(vec2 u){
    vec3 m = texture2D(tMundo,u).rgb; if (uPx.x <= 0.) return m;
    float a = lu(texture2D(tMundo,u+vec2(-1.,-1.)*uPx).rgb), b = lu(texture2D(tMundo,u+vec2(1.,-1.)*uPx).rgb), e = lu(texture2D(tMundo,u+vec2(-1.,1.)*uPx).rgb), f = lu(texture2D(tMundo,u+uPx).rgb), l = lu(m);
    float lo = min(l,min(min(a,b),min(e,f))), hi = max(l,max(max(a,b),max(e,f))); if (hi-lo < max(.03,hi*.1)) return m;
    vec2 d = vec2((e+f)-(a+b), (a+e)-(b+f)); d = clamp(d/(min(abs(d.x),abs(d.y))+max((a+b+e+f)*.03,.008)), -8., 8.)*uPx;
    vec3 x = .5*(texture2D(tMundo,u-d/6.).rgb+texture2D(tMundo,u+d/6.).rgb), y = x*.5+.25*(texture2D(tMundo,u-d*.5).rgb+texture2D(tMundo,u+d*.5).rgb); float ly = lu(y); return ly < lo || ly > hi ? x : y;
  }
  void main(){ vec2 u = vUv, q = vUv-.5; if (uHondo > 0.) u += vec2(sin(vUv.y*22.+uT*2.6),cos(vUv.x*18.+uT*2.1))*.0035*uHondo; float r = length(q*vec2(uAsp,1.)); vec2 d = q*r*uAb*(1.-.5*uRetro); vec3 c = uAb > .001 ? vec3(texture2D(tMundo,u-d).r, texture2D(tMundo,u).g, texture2D(tMundo,u+d).b) : bordes(u);
    c += (texture2D(tLuz,u).rgb*.35 + texture2D(tLuz2,u).rgb*.35)*uBrillo; c = mix(c, c*vec3(.35,.8,.95)+vec3(.004,.04,.055), uHondo); c = acaba(revela(c)); // color de juguete: más saturado, con un poco más de contraste
    if (uVel > .01) { float a = atan(q.y,q.x*uAsp)*22., i = floor(a), f = fract(a)-.5, k = h(i+floor(uT*11.)*17.); float l = step(1.-uVel*.42,k)*smoothstep(.42,0.,abs(f)*(.7+k))*smoothstep(.36+.3*h(i),1.02,r); c += vec3(.93,.9,.82)*l*.5*uVel; }
    if (uDora > .01) { c = mix(c, c*vec3(1.2,1.03,.74)+vec3(.035,.02,0.), uDora); c += vec3(1.,.72,.24)*smoothstep(.62,1.15,r)*uDora*(.3+.05*sin(uT*3.)); }
    c = mix(c, vec3(dot(c,vec3(.3,.55,.15)))*vec3(.72,.78,1.15), uLento*.55); float v = smoothstep(.45,1.15,r); c *= 1.-v*(.42+.3*uLento+.25*uNoche+.3*uHondo); c = mix(c, vec3(.55,.03,.06), smoothstep(.35,1.05,r)*uHerido*.75); c += vec3(1.,.38,.04)*smoothstep(.55,1.1,r)*uAvisa*.5; c *= step(uBandas*.11, min(vUv.y,1.-vUv.y));
    if (uVela > .01) { float ba = step(.5,fract(vUv.y*90.+uT*9.)); c = mix(c, vec3(dot(c,vec3(.3,.55,.15)))*vec3(.74,.62,1.05)*(.82+.18*ba), uVela*.85); c *= 1.-uVela*.35*smoothstep(.2,1.,r); }
    if (uVelo > .005) c = mix(c, vec3(1.), uVelo); // velo blanco: el mundo se aclara un instante y se sigue viendo
    if (uTinta > .01) { // viñeta de manga: papel blanco, tinta, trama de puntos en el medio tono y rayas que salen del centro
      vec2 e = max(uPx, vec2(.0006)); float L = lu(texture2D(tMundo,vUv).rgb), gx = lu(texture2D(tMundo,vUv+vec2(e.x*1.6,0.)).rgb)-L, gy = lu(texture2D(tMundo,vUv+vec2(0.,e.y*1.6)).rgb)-L; float a2 = atan(q.y,q.x*uAsp), ray = h(floor(a2*34.)+floor(uT*8.)), li = step(.72,ray)*smoothstep(.3,.85,r+ray*.12);
      float to = smoothstep(.25,.30,L+.03*h(floor(vUv.y*220.))) ; vec3 pa = vec3(.97,.975,1.), ti = vec3(.045,.04,.085), k = mix(ti, pa, to); vec2 tr = mat2(.707,.707,-.707,.707)*(vUv*vec2(uAsp,1.)*92.); float pu = length(fract(tr)-.5), me = smoothstep(.13,.25,L)*(1.-to); k = mix(k, pa, me*step(pu, .20+.34*me)); k = mix(k, to > .5 ? ti : pa, smoothstep(.085,.17,abs(gx)+abs(gy))*.92); k = mix(k, ti, li*.85);
      float d2 = abs(dot(q*vec2(uAsp,1.), vec2(-sin(uTajo.x),cos(uTajo.x)))), lar = abs(dot(q*vec2(uAsp,1.), vec2(cos(uTajo.x),sin(uTajo.x)))); k = mix(k, vec3(1.), uTajo.y*smoothstep(.016*uTajo.y*(1.1-lar)+.0015, .0, d2)); c = mix(c, k, uTinta); }
    if (uRetro > .5) { // color de 15 bits con tramado ordenado de 4×4, como las consolas de los noventa
      vec2 g = mod(floor(gl_FragCoord.xy),4.), m = mod(g,2.), n = floor(g*.5); float t = (4.*(2.*mod(m.x+m.y,2.)+m.y) + 2.*mod(n.x+n.y,2.)+n.y + .5)/16.; c = floor(clamp(c,0.,1.)*31. + t)/31.; }
    gl_FragColor = vec4(c,1.); }`;

export class Revelado {
  /** Lo que la escena escribe en cada cuadro. */
  u = { uT: { value: 0 }, uVel: { value: 0 }, uHerido: { value: 0 }, uAb: { value: 0 }, uAsp: { value: 1 }, uLento: { value: 0 }, uNoche: { value: 0 }, uAvisa: { value: 0 }, uHondo: { value: 0 }, uBandas: { value: 0 }, uDora: { value: 0 }, uBrillo: { value: 1 }, uPx: { value: new Vector2() }, uRetro: { value: 1 }, /** Cuadro de impacto: 0 nada, 1 pura tinta. */ uTinta: { value: 0 }, /** Velo blanco del impacto. */ uVelo: { value: 0 }, /** Ángulo del último tajo y cuánto le queda. */ uTajo: { value: new Vector2() }, /** Volviendo atrás. */ uVela: { value: 0 } };
  resplandor = true; private r: WebGLRenderer; private mundo: WebGLRenderTarget; private luz: WebGLRenderTarget[]; private cam = new OrthographicCamera(); private tri: Mesh; private escena = new Scene(); private final: ShaderMaterial;
  private criba = pase({ t: { value: null }, p: { value: new Vector2() } }, 'uniform sampler2D t; uniform vec2 p; varying vec2 vUv; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec3 s = texture2D(t, vUv + (vec2(float(i/2),mod(float(i),2.))-.5)*2.*p).rgb; float l = max(s.r,max(s.g,s.b)); c += min(s*smoothstep(.95,1.25,l), 4.); } gl_FragColor = vec4(c*.25,1.); }');
  private funde = pase({ t: { value: null }, p: { value: new Vector2() } }, 'uniform sampler2D t; uniform vec2 p; varying vec2 vUv; void main(){ vec3 c = texture2D(t,vUv).rgb*.227; c += (texture2D(t,vUv+p*1.385).rgb+texture2D(t,vUv-p*1.385).rgb)*.316; c += (texture2D(t,vUv+p*3.231).rgb+texture2D(t,vUv-p*3.231).rgb)*.0702; gl_FragColor = vec4(c,1.); }');
  constructor(r: WebGLRenderer) {
    this.r = r; const f = { format: RGBFormat, type: UnsignedInt101111Type } as const; this.mundo = new WebGLRenderTarget(1, 1, { ...f, samples: 4 }); this.luz = [0, 1, 2, 3].map(() => new WebGLRenderTarget(1, 1, { ...f, depthBuffer: false }));
    this.final = pase({ ...this.u, tMundo: { value: this.mundo.texture }, tLuz: { value: this.luz[0].texture }, tLuz2: { value: this.luz[2].texture } }, FINAL);
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2)); this.tri = new Mesh(g, this.final); this.tri.frustumCulled = false; this.escena.add(this.tri);
  }
  /** Muestras por píxel. Con 0, los bordes se suavizan en el paso final: cuesta un tercio menos de cuadro en gráficas integradas. */
  get muestras(): number { return this.mundo.samples; }
  set muestras(n: number) { if (n !== this.mundo.samples) { this.mundo.samples = n; this.mundo.dispose(); } if (this.u.uRetro.value) n = 4; this.u.uPx.value.set(n ? 0 : 1 / this.mundo.width, n ? 0 : 1 / this.mundo.height); }
  /** Tamaño en píxeles reales. */
  medir(w: number, h: number): void { w = Math.max(1, Math.floor(w)); h = Math.max(1, Math.floor(h)); this.mundo.setSize(w, h); this.muestras = this.mundo.samples; this.luz.forEach((l, i) => { l.setSize(Math.max(1, w >> (i < 2 ? 2 : 4)), Math.max(1, h >> (i < 2 ? 2 : 4))); }); }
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
