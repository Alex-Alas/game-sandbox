// El revelado: mundo y arma a un lienzo de alto rango, un resplandor corto a un cuarto de tamaño y el paso final a pantalla.
// Reemplaza la cadena de pases genérica para no copiar la imagen entera más veces de las necesarias.
import { R } from './estampa.ts';
import { BufferAttribute, BufferGeometry, DepthTexture, Mesh, MeshBasicMaterial, NoBlending, type Object3D, OrthographicCamera, type PerspectiveCamera, RGBFormat, Scene, ShaderMaterial, type Texture, UnsignedInt101111Type, UnsignedIntType, Vector2, Vector3, type WebGLRenderer, WebGLRenderTarget } from 'three';

const PLANO = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }';
const pase = (uniforms: Record<string, { value: unknown }>, fragmentShader: string): ShaderMaterial => new ShaderMaterial({ uniforms, vertexShader: PLANO, fragmentShader, depthTest: false, depthWrite: false, blending: NoBlending });
/** Del color de trabajo al de pantalla. Lo usa también la hoja de revisión: si no, se calibra a ciegas. */
export const REVELA = /* glsl */ `vec3 revela(vec3 c){ c = max(c,0.)*1.12; float p = max(c.r,max(c.g,c.b)); if (p > .72) { float n = 1.-.0784/(p-.72+.28); c *= n/p; c = mix(c, vec3(n,n*.96,n*.84), (1.-1./(.16*(p-n)+1.))); } return mix(c*12.92, 1.055*pow(max(c,vec3(.0031)),vec3(1./2.4))-.055, step(vec3(.0031),c)); }
  vec3 acaba(vec3 c){ float g0 = dot(c,vec3(.3,.55,.15)); c = max(mix(vec3(g0),c,1.16),0.); return mix(c, c*c*(3.-2.*c), .34); }`;
/** La imagen final: viñeta, estelas de velocidad, avisos en los bordes, bandas de presentación y el azul de estar bajo el agua. */
const ESTILO = /* glsl */ `
  uniform sampler2D tHondo,tPrevia; uniform vec2 uTam,uCam; uniform float uGro,uSat,uCon,uExp,uVin,uNiv,uGra,uOle,uCrt,uTra,uDuo,uEs,uFunde; uniform vec3 uTin,uDA,uDB,uDC,uPal[16],uBorde; uniform int uNP;
  float h2(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  // Inversa de la distancia, que en una cara plana cambia en línea recta: lo que se quiebra es un canto. Lo que está en la mano vive en el primer 2 % de la profundidad.
  float inv(vec2 u){ float d = texture2D(tHondo,u).r; if (d < .02) return 30.; d = (d-.02)/.98; return 1./uCam.x-d*(1./uCam.x-1./uCam.y); }
  float canto(vec2 u, float g){ vec2 e = g/uTam; float m = inv(u); if (m > 29.) { float o = min(min(inv(u+vec2(e.x,0.)),inv(u-vec2(e.x,0.))),min(inv(u+vec2(0.,e.y)),inv(u-vec2(0.,e.y)))); return o < 29. ? 1. : 0.; }
    float a = inv(u+vec2(e.x,0.)), b = inv(u-vec2(e.x,0.)), c = inv(u+vec2(0.,e.y)), d = inv(u-vec2(0.,e.y)); if (max(max(a,b),max(c,d)) > 29.) return 0.; float k = max(abs(a+b-2.*m),abs(c+d-2.*m))/max(m,.002), z = 1./max(m,.0001); return smoothstep(.035,.09,k)*(1.-smoothstep(45.,130.,z)); }
  // Lo muy saturado (paneles para correr, peligros, rieles) se salva del teñido: son señales y tienen que leerse igual en todos los mundos.
  vec3 tine(vec3 k, vec2 u){ vec2 p = floor(gl_FragCoord.xy); vec2 g = mod(p,4.), m = mod(g,2.), n = floor(g*.5); float tr = (4.*(2.*mod(m.x+m.y,2.)+m.y)+2.*mod(n.x+n.y,2.)+n.y+.5)/16.; if (uTra > .5) { vec2 t = mat2(.707,.707,-.707,.707)*p/5.; tr = clamp(length(fract(t)-.5)*1.5,0.,1.); }
    k *= uExp; float mx = max(k.r,max(k.g,k.b)), mn = min(k.r,min(k.g,k.b)), viva = smoothstep(.55,.85,(mx-mn)/max(mx,.05))*smoothstep(.30,.6,mx);
    if (uDuo > 0.) { float l = dot(k,vec3(.3,.55,.15)); vec3 t = l < .4 ? mix(uDA,uDB,l/.4) : mix(uDB,uDC,min(1.,(l-.4)/.6)); k = mix(k,t,uDuo*(1.-.8*viva)); }
    k = max(mix(vec3(dot(k,vec3(.3,.59,.11))),k,uSat),0.); k = mix(k,k*k*(3.-2.*k),uCon-1.); float vi = dot(vUv-.5,vUv-.5); k *= 1.-vi*uVin*.45;
    k += (h2(p+floor(uT*12.)*7.)-.5)*uGra; if (uNiv > 0.) k = floor(k*uNiv+tr)/uNiv;
    if (uNP > 0) { vec3 q = k+(tr-.5)*.075, b = uPal[0]; float d = 9.; for (int i = 0; i < uNP; i++) { vec3 e = (uPal[i]-q)*vec3(.9,1.2,.75); float w = dot(e,e); if (w < d) { d = w; b = uPal[i]; } } k = mix(b,k,.12+.6*viva); }
    if (uCrt > 0.) { k *= 1.-uCrt*.5*mod(p.y,2.); float t = mod(p.x,3.); k *= mix(vec3(1.),vec3(step(t,.5),step(abs(t-1.),.5),step(1.5,t))*.9+.72,uCrt*.5); } return k; }`;
/** El pincel de óleo: de cuatro cuadrantes, el más parejo. Son 64 lecturas por punto, así que va en su propio lienzo, a 620 líneas: es lo que mide la pincelada. */
const OLEO = 'uniform sampler2D t; uniform vec2 p; varying vec2 vUv; void main(){ vec3 mj = vec3(0.); float v = 99.; for (int c = 0; c < 4; c++) { vec2 g = vec2(float(c&1)*2.-1.,float(c&2)-1.)*p; vec3 s = vec3(0.); float s2 = 0.; for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) { vec3 e = min(texture2D(t,vUv+g*vec2(float(x),float(y))).rgb,vec3(2.)); s += e; s2 += dot(e,e); } s /= 16.; float w = s2/16.-dot(s,s); if (w < v) { v = w; mj = s; } } gl_FragColor = vec4(mj,1.); }';
/** Lo que casi siempre está apagado. Con todo en reposo se usa un paso final sin nada de esto. */
const RAROS = { uApaga: 0.005, uHondo: 0, uDora: 0, uRetro: 0.5, uTinta: 0.01, uVelo: 0.005, uVela: 0.01, uGlitch: 0.01, uPez: 0 } as const;
const final = (quieto: boolean): string => /* glsl */ `
  ${quieto ? `const float uPasa = 1.,${Object.keys(RAROS).map((k) => `${k} = 0.`).join()};` : `uniform float uPasa,${Object.keys(RAROS).join()};`}
  uniform sampler2D tMundo,tLuz,tLuz2,tOleo; uniform float uT,uVel,uHerido,uAb,uAsp,uLento,uNoche,uAvisa,uBandas,uBrillo; uniform vec2 uPx; uniform vec2 uTajo; uniform float uInver; uniform vec3 uAcento; uniform float uImp; varying vec2 vUv; float h(float n){ return fract(sin(n*127.1)*43758.5); }
  ${ESTILO}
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
  void main(){ vec2 u = vUv, q = vUv-.5; if (uPez > 0.) { vec2 a = vec2(uAsp,1.)*1.; vec2 z = q*a; float rr = dot(z,z); u = .5+q*(1.+uPez*rr)/(1.+uPez*.25*(uAsp*uAsp+1.)); } if (uHondo > 0.) u += vec2(sin(vUv.y*22.+uT*2.6),cos(vUv.x*18.+uT*2.1))*.0035*uHondo; float r = length(q*vec2(uAsp,1.)); vec2 d = q*r*(uAb*(1.-.5*uRetro)+uImp*.0055);
    float gt = floor(uT*12.); if (uGlitch > .01) { float ba = floor(vUv.y*(7.+9.*h(gt))), b2 = floor(vUv.y*41.+h(gt+3.)*7.), s = h(ba+gt*13.), z = h(b2+gt*5.); u.x += (s-.5)*.16*uGlitch*step(1.-uGlitch*.5,h(ba*3.1+gt)) + (z-.5)*.05*uGlitch*step(.72,z); u = clamp(u,vec2(.001),vec2(.999)); float an = floor(h(gt+9.)*4.)*1.5708+.4; d += vec2(cos(an),sin(an)*.6)*.011*uGlitch; } // tajadas corridas y las planchas fuera de registro, a doce por segundo
    vec3 c = dot(d,d) > 1e-7 ? vec3(texture2D(tMundo,u-d).r, texture2D(tMundo,u).g, texture2D(tMundo,u+d).b) : uOle > .5 ? texture2D(tOleo,u).rgb : bordes(u);
    c += (texture2D(tLuz,u).rgb*.35 + texture2D(tLuz2,u).rgb*.35)*uBrillo; c = mix(c, c*vec3(.35,.8,.95)+vec3(.004,.04,.055), uHondo); float ca = uGro > 0. ? canto(u, max(1.,uGro*uTam.y/900.)) : 0.; c = acaba(revela(c)); if (ca > 0.) c = mix(c, uTin, ca*(.62+.38*step(1.5,uGro))); if (uEs > .5) c = tine(c,u); // color de juguete: más saturado, con un poco más de contraste
    if (uImp > .01) { // impreso barato: trama de puntos en las sombras, siempre quieta sobre el papel
      float L = dot(c,vec3(.3,.55,.15)); vec2 tp = fract(mat2(.707,.707,-.707,.707)*gl_FragCoord.xy*vec2(1.)/(uTam.y/150.))-.5; float so = smoothstep(.46,.06,L); c = mix(c, c*vec3(.40,.30,.62), uImp*.62*(1.-smoothstep(so*.56-.09,so*.56+.02,length(tp)))*step(.02,so)); }
    if (uGlitch > .01) for (int i = 0; i < 5; i++) { // recortes de otra revista: dos tintas planas y trama, pocos y chicos
      float k = float(i)*7.3+gt; vec2 o = vec2(h(k),h(k+1.3)), s = vec2(.03+.17*h(k+2.1),.008+.05*h(k+3.7)*h(k+4.4)*2.); vec2 e = abs(vUv-o); if (h(k+5.) < uGlitch*.85 && e.x < s.x && e.y < s.y+(e.x*.12)) { float L = dot(c,vec3(.3,.55,.15)), w = h(k+6.); vec2 tp = fract(mat2(.707,.707,-.707,.707)*gl_FragCoord.xy/(uTam.y/105.))-.5; float pu = step(length(tp), sqrt(L)*.66);
        c = w < .3 ? mix(vec3(.05,.03,.08),vec3(1.,.18,.53),pu) : w < .55 ? mix(vec3(1.,.18,.53),vec3(1.,.84,.12),pu) : w < .8 ? mix(vec3(.36,.17,1.),vec3(.1,.85,.95),pu) : mix(vec3(.05,.03,.08),vec3(.96,.94,.88),pu); } }
    if (uPasa < 1.) { // el mundo de atrás se rompe desde el centro: queda un aro de luz desparejo y del otro lado ya está el nuevo
      vec2 z = q*vec2(uAsp,1.); float an = atan(z.y,z.x), ro = length(z), f = .5+.5*sin(an*5.+uT*3.)*sin(an*3.-uT*2.), pu = an*.159155*26., dn = abs(fract(pu)-.5)*.3*(.35+.65*h(mod(floor(pu),26.)))+f*.08, R = uPasa*uPasa*(uAsp*.5+.75)*1.15; float e = ro+dn*smoothstep(0.,.4,uPasa)-R; vec3 vi = texture2D(tPrevia, .5+q*(1.-.22*uPasa)).rgb; if (uFunde > .5) c = mix(vi,c,smoothstep(0.,1.,uPasa)); else { c = mix(c,vi,step(0.,e)); c = mix(c, uBorde, smoothstep(.055,.0,abs(e))*(1.-uPasa*.6)); c += uBorde*exp(-abs(e)*14.)*.35*(1.-uPasa); } }
    if (uVel > .01) { float a = atan(q.y,q.x*uAsp)*22., i = floor(a), f = fract(a)-.5, k = h(i+floor(uT*11.)*17.); float l = step(1.-uVel*.42,k)*smoothstep(.42,0.,abs(f)*(.7+k))*smoothstep(.36+.3*h(i),1.02,r); c += vec3(.93,.9,.82)*l*.5*uVel; }
    if (uDora > .01) { c = mix(c, c*vec3(1.2,1.03,.74)+vec3(.035,.02,0.), uDora); c += vec3(1.,.72,.24)*smoothstep(.62,1.15,r)*uDora*(.3+.05*sin(uT*3.)); }
    c = mix(c, vec3(dot(c,vec3(.3,.55,.15)))*vec3(.72,.78,1.15), uLento*.55); float v = smoothstep(.45,1.15,r); c *= 1.-v*(mix(.26,.24*min(uVin,1.),uEs)+.3*uLento+.25*uNoche+.3*uHondo); c = mix(c, vec3(.55,.03,.06), smoothstep(.35,1.05,r)*uHerido*.75); c += vec3(1.,.38,.04)*smoothstep(.55,1.1,r)*uAvisa*.5; c *= step(uBandas*.11, min(vUv.y,1.-vUv.y));
    if (uApaga > .005) { float mx = max(c.r,max(c.g,c.b)); c *= 1.-uApaga*.86*(1.-smoothstep(.62,.98,mx)); } // la sala se apaga y lo encendido queda
    if (uVela > .01) { float ba = step(.5,fract(vUv.y*90.+uT*9.)); c = mix(c, vec3(dot(c,vec3(.3,.55,.15)))*vec3(.74,.62,1.05)*(.82+.18*ba), uVela*.85); c *= 1.-uVela*.35*smoothstep(.2,1.,r); }
    if (uVelo > .005) c = mix(c, vec3(1.), uVelo); // velo blanco: el mundo se aclara un instante y se sigue viendo
    if (uTinta > .01) { // viñeta de manga: papel blanco, tinta, trama de puntos en el medio tono y rayas que salen del centro
      vec2 e = max(uPx, vec2(.0006)); float L = lu(texture2D(tMundo,vUv).rgb), gx = lu(texture2D(tMundo,vUv+vec2(e.x*1.6,0.)).rgb)-L, gy = lu(texture2D(tMundo,vUv+vec2(0.,e.y*1.6)).rgb)-L; float a2 = atan(q.y,q.x*uAsp), ray = h(floor(a2*34.)+floor(uT*8.)), li = step(.72,ray)*smoothstep(.3,.85,r+ray*.12);
      float to = smoothstep(.25,.30,L+.03*h(floor(vUv.y*220.))) ; vec3 pa = mix(vec3(.97,.975,1.), vec3(.03,.02,.06), uInver), ti = mix(vec3(.045,.04,.085), mix(uAcento,vec3(1.),.25), uInver), k = mix(ti, pa, to); vec2 tr = mat2(.707,.707,-.707,.707)*(vUv*vec2(uAsp,1.)*92.); float pu = length(fract(tr)-.5), me = smoothstep(.13,.25,L)*(1.-to); k = mix(k, pa, me*step(pu, .20+.34*me)); k = mix(k, to > .5 ? ti : pa, smoothstep(.085,.17,abs(gx)+abs(gy))*.92); k = mix(k, ti, li*.85);
      float d2 = abs(dot(q*vec2(uAsp,1.), vec2(-sin(uTajo.x),cos(uTajo.x)))), lar = abs(dot(q*vec2(uAsp,1.), vec2(cos(uTajo.x),sin(uTajo.x)))); k = mix(k, vec3(1.), uTajo.y*smoothstep(.016*uTajo.y*(1.1-lar)+.0015, .0, d2)); c = mix(c, k, uTinta); }
    if (uRetro > .5) { // color de 15 bits con tramado ordenado de 4×4, como las consolas de los noventa
      vec2 g = mod(floor(gl_FragCoord.xy),4.), m = mod(g,2.), n = floor(g*.5); float t = (4.*(2.*mod(m.x+m.y,2.)+m.y) + 2.*mod(n.x+n.y,2.)+n.y + .5)/16.; c = floor(clamp(c,0.,1.)*31. + t)/31.; }
    gl_FragColor = vec4(c,1.); }`;

export class Revelado {
  /** Lo que la escena escribe en cada cuadro. */
  u = { uT: { value: 0 }, uVel: { value: 0 }, uHerido: { value: 0 }, uAb: { value: 0 }, uAsp: { value: 1 }, uLento: { value: 0 }, uNoche: { value: 0 }, uAvisa: { value: 0 }, uHondo: { value: 0 }, uBandas: { value: 0 }, uDora: { value: 0 }, uBrillo: { value: 1 }, uPx: { value: new Vector2() }, uRetro: { value: 1 }, /** Cuadro de impacto: 0 nada, 1 pura tinta. */ uTinta: { value: 0 }, /** Velo blanco del impacto. */ uVelo: { value: 0 }, /** Ángulo del último tajo y cuánto le queda. */ uTajo: { value: new Vector2() }, /** Cuánto falla la imagen, de 0 a 1. */ uGlitch: { value: 0 }, /** Cuánto se nota que está impresa: trama y registro. */ uImp: { value: 0 }, /** Volviendo atrás. */ uVela: { value: 0 }, /** Cuánto se apaga todo lo que no alumbra. */ uApaga: { value: 0 }, /** El cuadro de impacto en negativo, y con qué color. */ uInver: { value: 0 }, uAcento: { value: new Vector3(1, 1, 1) } };
  private previa = new WebGLRenderTarget(1, 1, { depthBuffer: false }); /** El cruce de un mundo a otro: 0 recién congelado, 1 terminado. */ cruce = { uPasa: { value: 1 }, uFunde: { value: 0 }, uBorde: { value: new Vector3(1, 1, 1) }, uTam: { value: new Vector2(1, 1) }, uCam: { value: new Vector2(0.08, 1600) } };
  private get enReposo(): boolean { const u = this.final.uniforms; return u.uPasa.value >= 1 && (Object.keys(RAROS) as (keyof typeof RAROS)[]).every((k) => u[k].value <= RAROS[k]); }
  resplandor = true; private r: WebGLRenderer; private mundo: WebGLRenderTarget; private luz: WebGLRenderTarget[]; private cam = new OrthographicCamera(); private tri: Mesh; private escena = new Scene(); private final: ShaderMaterial; private quieto: ShaderMaterial; private pincel = pase({ t: { value: null }, p: { value: new Vector2() } }, OLEO); private oleo = new WebGLRenderTarget(1, 1, { format: RGBFormat, type: UnsignedInt101111Type, depthBuffer: false });
  private criba = pase({ t: { value: null }, p: { value: new Vector2() } }, 'uniform sampler2D t; uniform vec2 p; varying vec2 vUv; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec3 s = texture2D(t, vUv + (vec2(float(i/2),mod(float(i),2.))-.5)*2.*p).rgb; float l = max(s.r,max(s.g,s.b)); c += min(s*smoothstep(.95,1.25,l), 4.); } gl_FragColor = vec4(c*.25,1.); }');
  private funde = pase({ t: { value: null }, p: { value: new Vector2() } }, 'uniform sampler2D t; uniform vec2 p; varying vec2 vUv; void main(){ vec3 c = texture2D(t,vUv).rgb*.227; c += (texture2D(t,vUv+p*1.385).rgb+texture2D(t,vUv-p*1.385).rgb)*.316; c += (texture2D(t,vUv+p*3.231).rgb+texture2D(t,vUv-p*3.231).rgb)*.0702; gl_FragColor = vec4(c,1.); }');
  constructor(r: WebGLRenderer) {
    this.r = r; r.debug.checkShaderErrors = import.meta.env.DEV; /* preguntar por errores hace esperar a la placa */ const f = { format: RGBFormat, type: UnsignedInt101111Type } as const; this.mundo = new WebGLRenderTarget(1, 1, { ...f, samples: 4, depthTexture: new DepthTexture(1, 1, UnsignedIntType) }); this.luz = [0, 1, 2, 3].map(() => new WebGLRenderTarget(1, 1, { ...f, depthBuffer: false }));
    const us = { ...this.u, ...R, ...this.cruce, tHondo: { value: this.mundo.depthTexture }, tPrevia: { value: this.previa.texture }, tMundo: { value: this.mundo.texture }, tLuz: { value: this.luz[0].texture }, tLuz2: { value: this.luz[2].texture }, tOleo: { value: this.oleo.texture } }; this.final = pase(us, final(false)); this.quieto = pase(us, final(true));
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2)); this.tri = new Mesh(g, this.final); this.tri.frustumCulled = false; this.escena.add(this.tri);
  }
  /** Muestras por píxel. Con 0, los bordes se suavizan en el paso final: cuesta un tercio menos de cuadro en gráficas integradas. */
  get muestras(): number { return this.mundo.samples; }
  set muestras(n: number) { if (n !== this.mundo.samples) { this.mundo.samples = n; this.mundo.dispose(); } if (this.u.uRetro.value) n = 4; this.u.uPx.value.set(n ? 0 : 1 / this.mundo.width, n ? 0 : 1 / this.mundo.height); }
  /** Tamaño en píxeles reales. */
  medir(w: number, h: number): void { w = Math.max(1, Math.floor(w)); h = Math.max(1, Math.floor(h)); this.mundo.setSize(w, h); this.cruce.uTam.value.set(w, h); const k = Math.min(1, 620 / h); this.oleo.setSize(Math.round(w * k), Math.round(h * k)); this.muestras = this.mundo.samples; this.luz.forEach((l, i) => { l.setSize(Math.max(1, w >> (i < 2 ? 2 : 4)), Math.max(1, h >> (i < 2 ? 2 : 4))); }); }
  private pinta(m: ShaderMaterial, a: WebGLRenderTarget | null, t?: Texture, x = 0, y = 0): void { if (t) { m.uniforms.t.value = t; (m.uniforms.p.value as Vector2).set(x, y); } this.tri.material = m; this.r.setRenderTarget(a); this.r.render(this.escena, this.cam); }
  /** Guarda la imagen como estaba: hay que llamarlo antes de vestir el mundo nuevo. */
  congela(borde: number, funde: boolean): void { if (!this.ya) return; const c = this.cruce; c.uPasa.value = 1; this.previa.setSize(this.mundo.width, this.mundo.height); const t = this.final.uniforms.tPrevia; t.value = null; this.pinta(this.final, this.previa); t.value = this.previa.texture; this.r.setRenderTarget(null); // no puede leerse a sí misma mientras se pinta
    c.uPasa.value = 0; c.uFunde.value = funde ? 1 : 0; c.uBorde.value.set(((borde >> 16) & 255) / 255, ((borde >> 8) & 255) / 255, (borde & 255) / 255); }
  /** Compila de antemano todo lo que hay en una escena, para que nada tironee al aparecer. */
  compilar(que: Object3D, cam: PerspectiveCamera, escena?: Scene): void { this.r.setRenderTarget(this.mundo); this.r.compile(que, cam, escena ?? null); this.r.setRenderTarget(null); }
  /** Lo mismo que `compilar`, en tandas: un pedido por cada material distinto (con su manera de dibujarse), para repartirlos entre cuadros. */
  pedidosDe(que: Object3D, cam: PerspectiveCamera, escena: Scene): (() => void)[] {
    const vistos = new Set<string>(), l: (() => void)[] = []; que.traverse((o) => { const m = o as Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean; instanceColor?: unknown }; if (!m.material) return; const ms = Array.isArray(m.material) ? m.material : [m.material], id = `${ms.map((x) => x.uuid).join()}|${m.isInstancedMesh}|${!!m.instanceColor}|${m.isSkinnedMesh}|${m.receiveShadow}|${Object.keys(m.geometry?.attributes ?? {}).join()}`; if (vistos.has(id)) return; vistos.add(id);
      const uno = { traverse: (f: (o: Object3D) => void) => { f(o); }, traverseVisible: () => {} } as unknown as Object3D; /* sin las luces de adentro: ya se cuentan con la escena */ l.push(() => { this.compilar(uno, cam, escena); }); }); return l;
  }
  /** Pide los programas de los pases, sin esperarlos. */
  private pases(): void { for (const [m, a] of [[this.criba, this.gota], [this.funde, this.gota], [this.pincel, this.oleo], [this.final, this.gota], [this.final, null], [this.quieto, null]] as const) { this.tri.material = m; this.r.setRenderTarget(a); this.r.compile(this.escena, this.cam); } this.r.setRenderTarget(null); }
  /** Si ya se puede subir geometría: el programa del molde es el primero que se pide, y usarlo antes de tiempo frena la página. */
  get presto(): boolean { if (!this.molde.parent) { this.bano.add(this.molde); this.r.setRenderTarget(this.gota); this.r.compile(this.bano, this.cam); this.r.setRenderTarget(null); } return this.moldeado ||= (this.r.properties.get(this.molde.material) as { currentProgram?: { isReady(): boolean } }).currentProgram?.isReady() ?? true; }
  private moldeado = false; private pedidos = false; /** Los pases ya se pudieron usar una vez. */ private ya = false;
  /** Los programas se compilan en otros hilos mientras nadie pregunte por ellos: dibujar con uno a medias frena la página entera hasta que esté. Esto pregunta sin frenar. */
  get listo(): boolean { if (!this.pedidos) { this.pedidos = true; this.pases(); } const si = (this.r.info.programs as unknown as { isReady(): boolean }[] | null)?.every((p) => p.isReady()) ?? true; this.ya ||= si; return si; }
  /** Dibuja una vez, en un solo píxel, la variante del paso final que solo se usa al cruzar: si no, se compila justo en el primer portal. */
  ensayar(): void { const t = this.final.uniforms.tPrevia, v = t.value as Texture; t.value = null; this.pinta(this.final, this.gota); t.value = v; this.r.setRenderTarget(null); }
  private gota = new WebGLRenderTarget(1, 1, { depthBuffer: false }); private bano = new Scene(); private molde = Object.assign(new Mesh(undefined, new MeshBasicMaterial({ colorWrite: false, depthTest: false, depthWrite: false })), { frustumCulled: false });
  /** Lleva una forma a la placa de video antes de que haga falta, para que no suban todas juntas al entrar a una sala. */
  sube(g: BufferGeometry): void { this.molde.geometry = g; const s = this.r.shadowMap.needsUpdate; this.r.shadowMap.needsUpdate = false; this.r.setRenderTarget(this.gota); this.r.render(this.bano, this.cam); this.r.setRenderTarget(null); this.r.shadowMap.needsUpdate = s; }
  dibujar(escena: Scene, cam: PerspectiveCamera, arma: { escena: Scene; camara: PerspectiveCamera } | null): void {
    const r = this.r, [a, b, c, d] = this.luz; r.autoClear = false; const gl = r.getContext(); this.cruce.uCam.value.set(cam.near, cam.far); r.setRenderTarget(this.mundo); r.clear(); gl.depthRange(0.02, 1); r.render(escena, cam); if (arma) { gl.depthRange(0, 0.02); r.render(arma.escena, arma.camara); } gl.depthRange(0, 1); // el arma va delante de todo sin borrar la profundidad: la tinta la necesita
   
    if (this.resplandor) {
      const auto = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; this.pinta(this.criba, a, this.mundo.texture, 1 / this.mundo.width, 1 / this.mundo.height); this.pinta(this.funde, b, a.texture, 1 / a.width, 0); this.pinta(this.funde, a, b.texture, 0, 1 / a.height); this.pinta(this.funde, c, a.texture, 1.5 / a.width, 0); this.pinta(this.funde, d, c.texture, 0, 1 / c.height); this.pinta(this.funde, c, d.texture, 1.6 / c.width, 0); r.shadowMap.needsUpdate = auto;
    } else for (const l of [a, c]) { r.setRenderTarget(l); r.clear(); }
    if (R.uOle.value > 0.5) this.pinta(this.pincel, this.oleo, this.mundo.texture, 1 / this.oleo.width, 1 / this.oleo.height);
    this.pinta(this.enReposo ? this.quieto : this.final, null);
  }
}
