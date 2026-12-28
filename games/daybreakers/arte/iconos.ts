// Dibuja los iconos como calcomanías de historieta: tres cuartos, contorno a pincel, tintas planas por material, sombra en negro con trama, brillo duro y rebote celeste. No se publica.
// Las mallas vienen de iconos.py en `window.mallas`; `window.hoja(claves, col, lado)` las dibuja sin fondo. Lo maneja arte/iconos.mjs.
import { BufferAttribute, BufferGeometry, Euler, GLSL3, HalfFloatType, Matrix4, Mesh, NearestFilter, NoToneMapping, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Malla = Record<string, [number, number, number][]>; declare global { interface Window { mallas: Record<string, Malla>; hoja: (ks: string[], col: number, lado: number) => void; lista: boolean } }
/** Las tres tintas planas de cada material (sombra, propio, luz), cuánto brilla (0 mate, 1 metal) y qué textura lleva: 1 piedra, 2 madera, 3 papel, 4 cuero. */
const TINTAS: Record<string, [string, string, string, number, number?]> = {
  laton: ['c2410c', 'ffc21a', 'fff08a', 1], cobre: ['8f1d4f', 'ff7a18', 'ffc06b', 1], acero: ['5b6ad8', 'cfe4ff', 'ffffff', 1], hierro: ['1d1746', '5a55a8', 'a9b4ff', 0.8], negro: ['0c0a10', '2b2350', '6b5cc8', 0.4],
  hueso: ['b77fd6', 'f8efdc', 'ffffff', 0], cera: ['e08a5c', 'fdeed0', 'ffffff', 0.1], papel: ['a79ae0', 'f4efe2', 'ffffff', 0, 3], cuero: ['2a0f6e', '6a35ff', 'a98bff', 0.15, 4], madera: ['5c1548', 'c4532a', 'ff9a4d', 0, 2], piedra: ['3c3480', '8f8bd0', 'd6d6ff', 0, 1],
  rojo: ['7a0a52', 'ff2e88', 'ff9ac4', 0.25], violeta: ['24107a', '6a35ff', 'b79dff', 0.2], mora: ['4a0a68', 'c026d3', 'ff8af2', 0.5], azul: ['10359c', '18b8f0', '9ff0ff', 0.4], noche: ['0c0a2a', '2c2690', '6f7cff', 0.2], verde: ['066a5c', '37f58a', 'c8ffd0', 0.2], fuego: ['ff2e5a', 'ff8a12', 'ffe14a', 0], luz: ['ffb21a', 'fff3a0', 'ffffff', 0],
};
const NOMBRES = Object.keys(TINTAS), LADO = 768;
const G = (k: string): ShaderMaterial => { const [, , , metal, marca = 0] = TINTAS[k]; return new ShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: { metal: { value: metal }, solo: { value: k === 'luz' || k === 'fuego' ? 1 : 0 }, marca: { value: marca }, id: { value: NOMBRES.indexOf(k) } },
  vertexShader: 'out vec3 n; out float z; out vec3 p; void main(){ n = normalMatrix*normal; p = position; vec4 v = modelViewMatrix*vec4(position,1.); z = -v.z; gl_Position = projectionMatrix*v; }',
  fragmentShader: `precision highp float; in vec3 n; in vec3 p; in float z; layout(location=0) out vec4 a; layout(location=1) out vec4 b; uniform float metal, solo, id; uniform int marca;
    float h(vec2 q){ return fract(sin(dot(q, vec2(12.98,78.23)))*43758.5); } float ru(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec3 m = normalize(n); if (!gl_FrontFacing) m = -m; vec2 q = abs(m.y) > .75 ? p.xz : abs(m.x) > .75 ? p.zy : p.xy; float w = ru(p.xy*3.+p.z*2.), raya = 0.;
      vec3 t = normalize(m + (w-.5)*.22); float d = dot(t, normalize(vec3(-.42,.6,.68)));
      float l = d*.6 + .27 + dot(p.xy, vec2(-.07,.1)) + (w-.5)*.14; if (solo > .5) l = .42 + .5*t.z + .1*p.y; // la llama se alumbra sola
      float br = 0.; if (metal > .3) { float y = t.y*.8 - t.x*.45 + p.y*.16 + (w-.5)*.1; br = max(step(.52,y)*step(y,.74), step(.82,y)*step(y,.89)); l = mix(l, l + .06 - .3*smoothstep(-.1,-.75,y), metal); } // reflejo de historieta: una franja gorda y una fina
      else br = step(.955 - metal*.1, dot(t, normalize(vec3(-.42,.52,.75))))*step(solo, .5)*step(.1, metal);
      if (marca == 1) { float f = floor(q.y/.26), v = fract(q.y/.26)*.26, x = fract(q.x/.44 + .5*mod(f,2.))*.44; raya = step(min(v,x), .02); l += .16*(h(vec2(f, floor(q.x/.44+.5*mod(f,2.))))-.5); }
      if (marca == 2) { float v = fract((q.y + .05*sin(q.x*5.) + .05*w)/.15); raya = step(v, .09 + .1*ru(q*vec2(4.,20.)))*step(.4, ru(q*vec2(3.,9.)+4.)); }
      if (marca == 4) raya = step(.9, ru(q*vec2(17.,6.)))*step(l, .7);
      a = vec4(l, br*(metal > .3 ? 1. : .8), raya, 1.); b = vec4(m.xy, id, z); }` }); };
const MAT = Object.fromEntries(NOMBRES.map((k) => [k, G(k)])), ALTO = 2, paleta = NOMBRES.flatMap((k) => TINTAS[k].slice(0, 3).map((c) => { const n = parseInt(c as string, 16); return new Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); }));
const figura = (m: Malla): Scene => {
  const s = new Scene(), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const k in m) for (const p of m[k]) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], p[i]); b[i] = Math.max(b[i], p[i]); }
  const gira = new Matrix4().makeRotationFromEuler(new Euler(0.2, -0.42, 0)); for (const k in m) for (const p of m[k]) { const v = new Vector3(...p).applyMatrix4(gira); p[0] = v.x; p[1] = v.y; p[2] = v.z; }
  a.fill(1e9); b.fill(-1e9); for (const k in m) for (const p of m[k]) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], p[i]); b[i] = Math.max(b[i], p[i]); }
  const e = ALTO / Math.max(b[0] - a[0], b[1] - a[1]); for (const k in m) { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(m[k].flatMap((p) => p.map((v, i) => (v - (a[i] + b[i]) / 2) * e))), 3)); s.add(new Mesh(toCreasedNormals(g, 0.9), MAT[k])); } return s;
};
const r = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: false }); r.setPixelRatio(1); r.toneMapping = NoToneMapping; r.autoClear = false; document.body.append(r.domElement);
const T = new WebGLRenderTarget(LADO, LADO, { type: HalfFloatType, count: 2, minFilter: NearestFilter, magFilter: NearestFilter }), fin = new Scene(), uSem = { value: 0 };
fin.add(new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthTest: false, glslVersion: GLSL3, uniforms: { ta: { value: T.textures[0] }, tb: { value: T.textures[1] }, px: { value: new Vector2(1 / LADO, 1 / LADO) }, uSem, tin: { value: paleta } }, vertexShader: 'out vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }',
  fragmentShader: `precision highp float; in vec2 u; out vec4 o; uniform sampler2D ta, tb; uniform vec2 px; uniform float uSem; uniform vec3 tin[57];
    float hay(vec2 d){ return texture(ta, u + d*px).a; }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.98,78.23)) + uSem)*43758.5); } float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec2 q = u/px; const vec3 N = vec3(.047,.039,.063); float mano = ru(q/60.)*.65 + ru(q/22.)*.35, negro = 0., papel = 0.;
      // contorno a pincel: más gordo abajo a la derecha, del lado de la sombra; afuera, el borde de la calcomanía cortado a tijera
      for (int i = 0; i < 48; i++) { float a = float(i)*.1309; vec2 d = vec2(cos(a),sin(a)); float g = 7. + 9.*mano + 9.*max(0., dot(d, vec2(-.7,.7))), t = 27. + 7.*step(.5, ru(q/90.+9.)) + 5.*mano; negro = max(negro, max(hay(d*g), hay(d*g*.5))); for (int k = 1; k <= 4; k++) papel = max(papel, hay(d*t*float(k)*.25)); }
      vec4 c = texture(ta,u), g = texture(tb,u); vec3 k = N;
      if (c.a > .5) {
        // líneas de adentro: salto de profundidad, cambio de material y pliegue; el grosor respira
        vec2 cae = g.xy/max(.25, sqrt(max(0., 1.-dot(g.xy,g.xy))))*.00323; // cuánto se aleja el propio plano por punto: eso no es un hueco
        float raya = 0., pliegue = 0., r = 3.4 + 3.6*mano; for (int i = 0; i < 12; i++) { vec2 e = vec2(cos(float(i)*.5236),sin(float(i)*.5236)), d = e*r; if (hay(d) < .5) continue; vec4 v = texture(tb, u+d*px), f = texture(tb, u+d*.45*px); if (abs(v.w-g.w-dot(cae,d)) > .085 || v.z != g.z) raya = 1.; if (dot(f.xy-g.xy, f.xy-g.xy) > .3) pliegue = 1.; }
        float oc = 0.; for (int i = 0; i < 16; i++) { float a = float(i)*.3927; for (int j = 1; j <= 3; j++) { vec2 d = vec2(cos(a),sin(a))*float(j)*float(j)*5.; if (hay(d) > .5) { float w = g.w + dot(cae,d) - texture(tb, u+d*px).w; oc += smoothstep(.02,.12,w)*(1.-smoothstep(.5,1.1,w)); } } }
        int m = int(g.z + .5)*3; float l = c.r - .5*min(1., oc/18.); vec3 so = tin[m], pr = tin[m+1], lu = tin[m+2];
        vec2 R = mat2(.7071,-.7071,.7071,.7071)*q/21.; float p = length(fract(R)-.5); // trama a 45 grados
        k = l > .74 ? lu : pr; float medio = clamp((.5-l)/.2, 0., 1.); k = mix(k, so, smoothstep(.05,-.05, p - .74*sqrt(medio))); if (l < .3) k = so; // de la tinta propia a la sombra, por puntos
        if (l > .66 && l < .74) k = mix(pr, lu, smoothstep(.05,-.05, p - .74*sqrt((l-.66)/.08)));
        float ray = abs(fract((q.x*.8 + q.y*.6)/13. + mano*.8)-.5)*2.; if (l < .17) k = mix(k, N, step(1.-clamp((.17-l)/.16,0.,1.)*.95, ray + .02)); if (l < .0) k = N; // sombra honda: rayado que se cierra en negro
        vec3 nn = vec3(g.xy, sqrt(max(0., 1.-dot(g.xy,g.xy)))); if (nn.z < .52 && nn.x > .2 && nn.y < .55 && l < .5) k = vec3(.1,.85,.95); // rebote celeste en el canto oscuro
        if (c.g > .5 && l > .22) k = c.g > .9 ? vec3(1.) : mix(k, vec3(1.), .9);
        k = mix(k, k*vec3(.3,.22,.42), c.b); k = mix(k, N, max(raya, pliegue*.9)); }
      float dentro = max(c.a, negro); vec3 pa = vec3(.957,.937,.886); o = vec4(dentro > .5 ? k : pa, max(dentro, papel)); }` })));
/** Un cuadro de 768 por icono; quien lo pide lo achica, y de ahí sale el suavizado. */
window.hoja = (ks, col, lado): void => {
  const W = col * lado, H = Math.ceil(ks.length / col) * lado, c = new PerspectiveCamera(18, 1, 0.1, 100), d = (ALTO * 1.24) / 2 / Math.tan(Math.PI / 20); c.position.set(0, 0, d + 0.4); r.setSize(W, H); r.setClearColor(0, 0); r.setRenderTarget(null); r.clear();
  ks.forEach((k, i) => { uSem.value = i * 1.7; r.setRenderTarget(T); r.clear(); r.render(figura(window.mallas[k]), c); r.setRenderTarget(null); r.setViewport((i % col) * lado, H - (Math.floor(i / col) + 1) * lado, lado, lado); r.render(fin, new OrthographicCamera(-1, 1, 1, -1, 0, 1)); }); r.setViewport(0, 0, W, H);
};
window.lista = true;
