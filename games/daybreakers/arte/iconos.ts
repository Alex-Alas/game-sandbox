// Dibuja los iconos como recortes de papel entintados: tres tonos planos por material, línea en los cantos, trama en la sombra y un borde de papel cortado a tijera. No se publica.
// Las mallas vienen de iconos.py en `window.mallas`; `window.hoja(claves, col, lado)` las dibuja sin fondo. Lo maneja arte/iconos.mjs.
import { BufferAttribute, BufferGeometry, Color, GLSL3, HalfFloatType, Mesh, NearestFilter, NoToneMapping, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Malla = Record<string, [number, number, number][]>; declare global { interface Window { mallas: Record<string, Malla>; hoja: (ks: string[], col: number, lado: number) => void; lista: boolean } }
/** Sombra, base, luz y brillo de cada material. La sombra gira al violeta y la luz al amarillo; `gema` es cuánto brilla: 0 mate, 1 metal, 2 fuego (los tonos salen del centro al borde). */
const TINTAS: Record<string, [number, number, number, number, number]> = {
  laton: [0xb4502c, 0xf2a22e, 0xffd95a, 0xfffbe0, 1], cobre: [0x8c2c3c, 0xe06a38, 0xffa860, 0xfff0d0, 1], acero: [0x5a68a8, 0xa9c4e4, 0xe2f2fa, 0xffffff, 1], hierro: [0x343a78, 0x6678b4, 0xa4bce0, 0xf0f8ff, 1], negro: [0x1c1838, 0x3a3668, 0x6a6ca8, 0xc8d4ff, 1],
  hueso: [0xb08a8c, 0xf2e2c0, 0xfffaea, 0xffffff, 0], cera: [0xd09a80, 0xffe8bc, 0xfffbe8, 0xffffff, 0], papel: [0xc48e70, 0xf6dcaa, 0xfff6dc, 0xffffff, 0], cuero: [0x5a2440, 0xa04a38, 0xd87c4c, 0xffd8a0, 0], madera: [0x642c40, 0xb0603a, 0xe89a54, 0xffe0a0, 0], piedra: [0x5c5488, 0x9c98bc, 0xd4d2e4, 0xffffff, 0],
  rojo: [0x8c1840, 0xe8303c, 0xff7050, 0xffe8d0, 0], violeta: [0x44209c, 0x8c48e8, 0xc890ff, 0xfff0ff, 0], mora: [0x9028c0, 0xd860f8, 0xf8b0ff, 0xffffff, 0], azul: [0x2430a0, 0x2f78ee, 0x70c0ff, 0xf0ffff, 0], noche: [0x1c1458, 0x3c30a0, 0x7468e0, 0xe0e0ff, 0], verde: [0x14605c, 0x34b05c, 0xa4e860, 0xfcffd0, 0], fuego: [0xe82c28, 0xff7a20, 0xffc838, 0xfff6a0, 2], luz: [0xffa820, 0xffd840, 0xfff28a, 0xffffe4, 2],
};
const NOMBRES = Object.keys(TINTAS), LADO = 768;
const G = (k: string): ShaderMaterial => { const [a, b, c, d, gema] = TINTAS[k]; return new ShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: { cs: { value: [a, b, c, d].map((x) => { const q = new Color(); q.setHex(x, 'srgb-linear'); return new Vector3(q.r, q.g, q.b); }) }, gema: { value: gema }, marca: { value: k === 'piedra' ? 1 : k === 'madera' ? 2 : 0 }, id: { value: (NOMBRES.indexOf(k) + 1) / 32 } },
  vertexShader: 'out vec3 n; out float z; out vec3 p; void main(){ n = normalMatrix*normal; p = position; vec4 v = modelViewMatrix*vec4(position,1.); z = -v.z; gl_Position = projectionMatrix*v; }',
  fragmentShader: `precision highp float; in vec3 n; in vec3 p; in float z; layout(location=0) out vec4 a; layout(location=1) out vec4 b; uniform vec3 cs[4]; uniform float gema, id; uniform int marca;
    float h(vec2 q){ return fract(sin(dot(q, vec2(12.98,78.23)))*43758.5); } float ru(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec3 m = normalize(n); if (!gl_FrontFacing) m = -m; float l = dot(m, normalize(vec3(-.5,.72,.62))); vec3 c; float som = 0.; l += .17*dot(p.xy, vec2(-.65,.76)); // un corte de luz cruza las caras grandes
      if (gema > 1.5) c = m.z > .9 ? cs[3] : m.z > .68 ? cs[2] : m.z > .36 ? cs[1] : cs[0];
      else { c = l > .74 ? cs[2] : l > .2 ? cs[1] : cs[0]; som = l > .2 ? 0. : 1.; float h = dot(m, normalize(vec3(-.36,.5,1.)));
        if (h > (gema > .5 ? .985 : .994)) c = cs[3]; if (gema > .5 && m.x > .55 && m.z < .75 && l <= .2 && l > -.12) { c = mix(cs[0], cs[2], .55); som = 0.; } } // el metal recoge luz también del lado de la sombra
      if (marca > 0) { vec2 q = abs(m.y) > .75 ? p.xz : abs(m.x) > .75 ? p.zy : p.xy; float t = 0.; // marcas a pluma, sueltas: ladrillos a medio dibujar y vetas cortadas
        if (marca == 1) { float f = floor(q.y/.26), y = fract(q.y/.26)*.26, x = fract(q.x/.44 + .5*mod(f,2.))*.44; if (ru(q*3.1 + 7.) > .52 && min(y, x) < .02) t = 1.; }
        else { float w = q.y + .05*sin(q.x*5.) , x = fract(w/.15); if (ru(vec2(q.x*1.6, floor(w/.15)*5.3)) > .5 && x < .13) t = 1.; }
        c = mix(c, vec3(.094,.063,.165), t*.62); }
      a = vec4(c, 1.); b = vec4(m.xy, id + som, z); }` }); };
const MAT = Object.fromEntries(NOMBRES.map((k) => [k, G(k)])), ALTO = 2;
const figura = (m: Malla): Scene => {
  const s = new Scene(), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const k in m) for (const p of m[k]) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], p[i]); b[i] = Math.max(b[i], p[i]); }
  const e = ALTO / Math.max(b[0] - a[0], b[1] - a[1]); for (const k in m) { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(m[k].flatMap((p) => p.map((v, i) => (v - (a[i] + b[i]) / 2) * e))), 3)); s.add(new Mesh(toCreasedNormals(g, 0.72), MAT[k])); } return s;
};
const r = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: false }); r.setPixelRatio(1); r.toneMapping = NoToneMapping; r.autoClear = false; document.body.append(r.domElement);
const T = new WebGLRenderTarget(LADO, LADO, { type: HalfFloatType, count: 2, minFilter: NearestFilter, magFilter: NearestFilter }), fin = new Scene(), uSem = { value: 0 };
fin.add(new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthTest: false, glslVersion: GLSL3, uniforms: { ta: { value: T.textures[0] }, tb: { value: T.textures[1] }, px: { value: new Vector2(1 / LADO, 1 / LADO) }, uSem }, vertexShader: 'out vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }',
  fragmentShader: `precision highp float; in vec2 u; out vec4 o; uniform sampler2D ta, tb; uniform vec2 px; uniform float uSem;
    float hay(vec2 d){ return texture(ta, u + d*px).a; }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.98,78.23)) + uSem)*43758.5); } float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec2 q = u/px; float pulso = ru(q/52.), tinta = 0., papel = 0., canto = 0., luz = 0.; vec4 c = texture(ta,u), g = texture(tb,u); vec3 m = vec3(g.xy, sqrt(max(0.,1.-dot(g.xy,g.xy)))); float id = fract(g.z);
      for (int i = 0; i < 24; i++) { float a = float(i)*.2618; vec2 d = vec2(cos(a),sin(a)); for (int k = 1; k <= 3; k++) tinta = max(tinta, hay(d*(8.+4.*pulso)*float(k)/3. + vec2(-3.5,4.))); }
      // tijera: ocho lados, no un redondeo
      for (int i = 0; i < 8; i++) { float a = (float(i)+.5)*.7854; vec2 e = vec2(cos(a),sin(a)), f = vec2(-e.y,e.x); for (int k = -2; k <= 2; k++) for (int j = 1; j <= 3; j++) papel = max(papel, hay((e + f*float(k)*.207)*(31.+7.*pulso)*float(j)/3.)); }
      if (c.a > .5) { float w = 3.2 + 2.6*pulso; for (int i = 0; i < 12; i++) { float a = float(i)*.5236; vec2 d = vec2(cos(a),sin(a)); vec4 v = texture(tb, u + d*w*px); if (hay(d*w) < .5) continue; vec3 s = vec3(v.xy, sqrt(max(0.,1.-dot(v.xy,v.xy)))); if (dot(s,m) < .66 || abs(fract(v.z)-id) > .01 || abs(v.w-g.w) > .14) canto = 1.;
          v = texture(tb, u + d*(w+7.)*px); if (hay(d*(w+7.)) > .5) { s = vec3(v.xy, sqrt(max(0.,1.-dot(v.xy,v.xy)))); if (dot(s,m) < .5 && abs(fract(v.z)-id) < .01 && abs(v.w-g.w) < .3) luz = 1.; } } }
      vec3 ink = vec3(.094,.063,.165), k = c.rgb; if (c.a > .5) { if (g.z > 1.) { float tr = fract((q.x + q.y + 6.*ru(q/20.))/25.); if (tr < .34) k = mix(k, ink, .42); } else if (luz > .5 && g.w > 0.) k = mix(k, vec3(1.,.98,.88), .5); k = mix(k, ink, canto); }
      else k = ink; float fib = h(floor(q/3.))*.05; vec3 pa = vec3(.985,.945,.86) - fib; float dentro = max(c.a, tinta); k = dentro > .5 ? k : pa; o = vec4(k, max(dentro, papel)); }` })));
/** Un cuadro de 768 por icono; quien lo pide lo achica, y de ahí sale el suavizado. */
window.hoja = (ks, col, lado): void => {
  const W = col * lado, H = Math.ceil(ks.length / col) * lado, c = new PerspectiveCamera(18, 1, 0.1, 100), d = (ALTO * 1.17) / 2 / Math.tan(Math.PI / 20); c.position.set(0, 0, d + 0.4); r.setSize(W, H); r.setClearColor(0, 0); r.setRenderTarget(null); r.clear();
  ks.forEach((k, i) => { uSem.value = i * 1.7; r.setRenderTarget(T); r.clear(); r.render(figura(window.mallas[k]), c); r.setRenderTarget(null); r.setViewport((i % col) * lado, H - (Math.floor(i / col) + 1) * lado, lado, lado); r.render(fin, new OrthographicCamera(-1, 1, 1, -1, 0, 1)); }); r.setViewport(0, 0, W, H);
};
window.lista = true;
