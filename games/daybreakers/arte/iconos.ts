// Dibuja los iconos como fotos recortadas de una revista y pasadas por la fotocopiadora: luz de estudio, mugre, trama de puntos, y un filo de papel roto. Gris, con a lo sumo una mancha de color. No se publica.
// Las mallas vienen de iconos.py en `window.mallas`; `window.hoja(claves, col, lado)` las dibuja sin fondo. Lo maneja arte/iconos.mjs.
import { BufferAttribute, BufferGeometry, GLSL3, HalfFloatType, Mesh, NearestFilter, NoToneMapping, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer, WebGLRenderTarget } from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Malla = Record<string, [number, number, number][]>; declare global { interface Window { mallas: Record<string, Malla>; hoja: (ks: string[], col: number, lado: number) => void; lista: boolean } }
/** Cuánto gris es cada material, cuánto metal (0 a 1) y de qué tinta sale: 0 gris de fotocopia, 1 rojo, 2 verde ácido, 3 blanco quemado. Un icono es una foto en blanco y negro con, a lo sumo, una mancha de color. */
const TINTAS: Record<string, [number, number, number]> = {
  laton: [0.62, 0.9, 0], cobre: [0.42, 0.8, 0], acero: [0.72, 1, 0], hierro: [0.34, 0.85, 0], negro: [0.13, 0.55, 0], hueso: [0.8, 0.12, 0], cera: [0.84, 0.1, 0], papel: [0.88, 0, 0], cuero: [0.27, 0.2, 0], madera: [0.36, 0.05, 0], piedra: [0.5, 0, 0],
  rojo: [0.5, 0.3, 1], violeta: [0.24, 0.3, 0], mora: [0.44, 0.4, 1], azul: [0.3, 0.5, 0], noche: [0.17, 0.4, 0], verde: [0.6, 0.25, 2], fuego: [0.62, 0, 1], luz: [1, 0, 3],
};
const NOMBRES = Object.keys(TINTAS), LADO = 768;
const G = (k: string): ShaderMaterial => { const [gris, metal, tinta] = TINTAS[k]; return new ShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: { gris: { value: gris }, metal: { value: metal }, tinta: { value: tinta }, marca: { value: k === 'piedra' ? 1 : k === 'madera' ? 2 : k === 'papel' ? 3 : 0 }, id: { value: (NOMBRES.indexOf(k) + 1) / 32 } },
  vertexShader: 'out vec3 n; out float z; out vec3 p; void main(){ n = normalMatrix*normal; p = position; vec4 v = modelViewMatrix*vec4(position,1.); z = -v.z; gl_Position = projectionMatrix*v; }',
  fragmentShader: `precision highp float; in vec3 n; in vec3 p; in float z; layout(location=0) out vec4 a; layout(location=1) out vec4 b; uniform float gris, metal, tinta, id; uniform int marca;
    float h(vec2 q){ return fract(sin(dot(q, vec2(12.98,78.23)))*43758.5); } float ru(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float mu(vec2 q){ return ru(q)*.5 + ru(q*2.1+7.)*.27 + ru(q*4.3+3.)*.15 + ru(q*9.+1.)*.08; }
    void main(){ vec3 m = normalize(n); if (!gl_FrontFacing) m = -m; vec3 L = normalize(vec3(-.55,.7,.55)); vec2 q = abs(m.y) > .75 ? p.xz : abs(m.x) > .75 ? p.zy : p.xy;
      float mugre = mu(q*3.4+id*90.), fino = ru(q*vec2(46.,9.)); // desgaste y rayones: lo que delata una foto
      vec3 t = normalize(m + (mugre-.5)*.16); float d = max(0., dot(t,L)), relleno = .5+.5*t.y, canto = pow(1.-max(0.,t.z), 3.);
      float mate = pow(gris,.72)*(.2 + 1.0*d + .2*relleno + .12*dot(p.xy, vec2(-.4,.6))) * (.72 + .56*mugre);
      float y = t.y*.85 + t.x*-.3 + dot(p.xy, vec2(-.2,.34)) + .12 + (fino-.5)*.07, espejo = smoothstep(-.05,.1,y)*(1.-.62*smoothstep(.2,.62,y)) + .95*smoothstep(.7,.86,y) + .38*smoothstep(-.35,-.8,y); // horizonte de estudio reflejado
      float brillo = pow(max(0., dot(t, normalize(L+vec3(0,0,1)))), 46.);
      float l = mix(mate, pow(gris,.7)*(.2+1.12*espejo)*(.7+.5*mugre) + d*.12, metal) + brillo*(.25+.75*metal) + canto*.2*(1.-d);
      if (tinta > 2.5) l = .95 + .1*t.z - .25*(1.-t.z); else if (metal == 0. && tinta == 1. && gris > .6) l = .2 + .32*t.z + .1*mugre;
      if (marca == 1) { float f = floor(q.y/.26), v = fract(q.y/.26)*.26, x = fract(q.x/.44 + .5*mod(f,2.))*.44; if (min(v, x) < .022) l *= .35; l *= .8+.4*h(vec2(f, floor(q.x/.44+.5*mod(f,2.)))); }
      if (marca == 2) { float w = q.y + .07*sin(q.x*4.) + .04*mugre; l *= .62 + .6*smoothstep(.0,.5,abs(fract(w/.11)-.5)*2.) * (.7+.6*ru(vec2(q.x*2.,w*30.))); }
      if (marca == 3) l *= .9 + .16*ru(q*22.);
      a = vec4(l, tinta, 0., 1.); b = vec4(m.xy, id, z); }` }); };
const MAT = Object.fromEntries(NOMBRES.map((k) => [k, G(k)])), ALTO = 2;
const figura = (m: Malla): Scene => {
  const s = new Scene(), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const k in m) for (const p of m[k]) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], p[i]); b[i] = Math.max(b[i], p[i]); }
  const e = ALTO / Math.max(b[0] - a[0], b[1] - a[1]); for (const k in m) { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(m[k].flatMap((p) => p.map((v, i) => (v - (a[i] + b[i]) / 2) * e))), 3)); s.add(new Mesh(toCreasedNormals(g, 0.9), MAT[k])); } return s;
};
const r = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: false }); r.setPixelRatio(1); r.toneMapping = NoToneMapping; r.autoClear = false; document.body.append(r.domElement);
const T = new WebGLRenderTarget(LADO, LADO, { type: HalfFloatType, count: 2, minFilter: NearestFilter, magFilter: NearestFilter }), fin = new Scene(), uSem = { value: 0 };
fin.add(new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthTest: false, glslVersion: GLSL3, uniforms: { ta: { value: T.textures[0] }, tb: { value: T.textures[1] }, px: { value: new Vector2(1 / LADO, 1 / LADO) }, uSem }, vertexShader: 'out vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }',
  fragmentShader: `precision highp float; in vec2 u; out vec4 o; uniform sampler2D ta, tb; uniform vec2 px; uniform float uSem;
    float hay(vec2 d){ return texture(ta, u + d*px).a; }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.98,78.23)) + uSem)*43758.5); } float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec2 q = floor(u/px/4.8)*4.8 + 2.4; float roto = ru(q/17.)*.6 + ru(q/7.)*.4; vec4 c = texture(ta,u), g = texture(tb,u); float negro = 0., blanco = 0.;
      // recorte a mano: una franja negra y, afuera, el papel roto; fina y despareja
      for (int i = 0; i < 24; i++) { float a = float(i)*.2618; vec2 d = vec2(cos(a),sin(a)) + (q-u/px)*0.; for (int k = 1; k <= 3; k++) { negro = max(negro, texture(ta, (q + d*(3.+9.*roto)*float(k)/3.)*px).a); blanco = max(blanco, texture(ta, (q + d*(15.+15.*roto)*float(k)/3.)*px).a); } }
      float l = 0.; vec3 k = vec3(.05,.045,.055);
      if (c.a > .5) {
        float oc = 0., borde = 0.; for (int i = 0; i < 16; i++) { float a = float(i)*.3927 + h(u*99.)*.39; for (int j = 1; j <= 3; j++) { vec2 d = vec2(cos(a),sin(a))*float(j)*float(j)*4.5; vec4 v = texture(tb, u+d*px); if (hay(d) > .5) oc += smoothstep(.015,.12,g.w-v.w)*(1.-smoothstep(.5,1.1,g.w-v.w)); } }
        for (int i = 0; i < 8; i++) { vec2 d = vec2(cos(float(i)*.785),sin(float(i)*.785))*3.; vec4 v = texture(tb, u+d*px); if (hay(d) > .5 && (abs(v.w-g.w) > .1 || abs(v.z-g.z) > .01)) borde = 1.; }
        l = c.r * (1. - .85*min(1., oc/22.)); l = mix(l, l*.3, borde*.8);
        l = clamp((l-.05)*1.42, 0., 1.); l = mix(l, l*l*(3.-2.*l), .75); // contraste de fotocopiadora
        l += (h(q)-.5)*.13;
        vec2 r = mat2(.7071,-.7071,.7071,.7071)*(u/px)/19.; float p = length(fract(r)-.5), punto = smoothstep(.06,-.06, p - .72*sqrt(clamp(1.-l,0.,1.))); // trama a 45 grados: punto grande en la sombra
        float medio = smoothstep(.04,.2,l)*(1.-smoothstep(.62,.86,l)); l = mix(l, mix(l*1.35+.08, l*.42, punto), .72*medio);
        l = clamp(l,0.,1.); vec3 gr = mix(vec3(.045,.042,.055), vec3(.93,.93,.9), l);
        vec3 ro = l < .5 ? mix(vec3(.16,.01,.04), vec3(.82,.05,.12), min(1.,l*2.3)) : mix(vec3(.74,.05,.12), vec3(1.,.78,.74), l*2.-1.), ve = l < .5 ? mix(vec3(.06,.08,.02), vec3(.62,.72,.1), l*2.) : mix(vec3(.62,.72,.1), vec3(.97,1.,.82), l*2.-1.);
        k = c.g > 2.5 ? gr : c.g > 1.5 ? ve : c.g > .5 ? ro : gr; }
      float dentro = max(c.a, negro); vec3 pa = vec3(.93,.92,.89)*(.86+.14*h(q)); o = vec4(dentro > .5 ? k : pa, max(dentro, blanco)); }` })));
/** Un cuadro de 768 por icono; quien lo pide lo achica, y de ahí sale el suavizado. */
window.hoja = (ks, col, lado): void => {
  const W = col * lado, H = Math.ceil(ks.length / col) * lado, c = new PerspectiveCamera(18, 1, 0.1, 100), d = (ALTO * 1.1) / 2 / Math.tan(Math.PI / 20); c.position.set(0, 0, d + 0.4); r.setSize(W, H); r.setClearColor(0, 0); r.setRenderTarget(null); r.clear();
  ks.forEach((k, i) => { uSem.value = i * 1.7; r.setRenderTarget(T); r.clear(); r.render(figura(window.mallas[k]), c); r.setRenderTarget(null); r.setViewport((i % col) * lado, H - (Math.floor(i / col) + 1) * lado, lado, lado); r.render(fin, new OrthographicCamera(-1, 1, 1, -1, 0, 1)); }); r.setViewport(0, 0, W, H);
};
window.lista = true;
