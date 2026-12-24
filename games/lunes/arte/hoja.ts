// Vitrina de taller: a todo el elenco en una hoja, para revisarlo de un vistazo. No se publica.
// ?k=enjambre,tirador (o todo) &aviso=0.8 &estado=golpe &yaw=0.5 &t=1.2 &vel=4 &abierto=1 &rendido=1 &elite=1 &col=6
import { Color, HalfFloatType, Mesh, NoToneMapping, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer, WebGLRenderTarget } from 'three';
import { REVELA } from '../src/render/revelado.ts';
import { Enemigo, type Clave, type Estado } from '../src/sim/enemigos.ts';
import { v3 } from '../src/sim/vec.ts';
import { ALTO, CONTORNO, Figura } from '../src/render/figuras.ts';
import { U } from '../src/render/materiales.ts';
import { AIRE } from '../src/render/paleta.ts';

const q = new URLSearchParams(location.search), num = (k: string, d: number): number => Number(q.get(k) ?? d), W = num('w', 1600), H = num('h', 1000), pide = q.get('k') ?? 'todo', JEFES = ['fraguador', 'veleta', 'campana', 'astro', 'nucleo', 'dia'], ks = (pide === 'todo' ? Object.keys(ALTO).filter((k) => !JEFES.includes(k)) : pide === 'jefes' ? JEFES : pide.split(',')) as Clave[], col = num('col', Math.ceil(Math.sqrt(ks.length * 1.5))), fil = Math.ceil(ks.length / col);
const r = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.setPixelRatio(1); r.toneMapping = NoToneMapping; r.autoClear = false; const T = new WebGLRenderTarget(W, H, { type: HalfFloatType, samples: 4 }), fin = new Scene(), ojo = new OrthographicCamera(-1, 1, 1, -1, 0, 1); T.scissorTest = true; fin.add(new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthTest: false, uniforms: { t: { value: T.texture } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }', fragmentShader: `uniform sampler2D t; varying vec2 u; ${REVELA} void main(){ gl_FragColor = vec4(acaba(revela(texture2D(t,u).rgb)),1.); }` }))); document.body.append(r.domElement);
const w = Math.floor(W / col), h = Math.floor(H / fil), regiones = Object.values(AIRE); CONTORNO.uPx.value.set(1 / w, 1 / h); U.uSol.value.set(-0.45, 0.7, 0.55).normalize(); U.uRango.value.set(200, 900, 0.5);
const CENTRO: Partial<Record<Clave, [number, number]>> = { vigia: [2.6, 0.35], plomada: [3, 0.7], arpia: [2.4, 0.55], anguila: [2.2, 0.55], veleta: [7.2, 1.9], astro: [7.6, 2.2], dia: [11.5, 2.9], campana: [8.4, 3], fraguador: [9.2, 3.4], nucleo: [3.6, 1.1] };
const cosas = ks.map((k, i) => {
  const A = regiones[i % regiones.length], s = new Scene(), f = new Figura(k, num('elite', 0)), e = new Enemigo(i, k, v3(), 0), [alto, cy] = CENTRO[k] ?? [ALTO[k] * 1.35, ALTO[k] * 0.48], c = new PerspectiveCamera(26, w / h, 0.1, 200), d = alto / 2 / Math.tan((13 * Math.PI) / 180), y = num('yaw', 0.45);
  e.estado = (q.get('estado') ?? 'sigue') as Estado; e.t = num('t', 1); e.enSuelo = !q.has('aire'); e.aviso = num('aviso', 0); e.vel = v3(0, 0, num('vel', 0)); e.abierto = num('abierto', 0); e.rendido = num('rendido', 0); if (q.has('golpeado')) e.golpeado = 0.05; f.hecha = true; f.raiz.traverse((o) => { o.frustumCulled = false; }); s.add(f.raiz); c.position.set(Math.sin(y) * d, cy + d * 0.16, Math.cos(y) * d); c.lookAt(0, cy, 0);
  return { A, s, f, e, c, i };
});
let t = 0; const cuadro = (dt: number): void => { t += dt; U.uT.value = t; for (const { A, s, f, e, c, i } of cosas) { U.uNiebla.value.set(A.niebla); U.uCenit.value.set(A.cenit); U.uAlma.value.set(A.alma); f.actualizar(e, dt); const x = (i % col) * w, y = H - (Math.floor(i / col) + 1) * h; T.viewport.set(x, y, w, h); T.scissor.set(x, y, w, h); r.setRenderTarget(T); r.setClearColor(new Color(A.niebla)); r.clear(); r.render(s, c); } r.setRenderTarget(null); r.clear(); r.render(fin, ojo); };
for (let i = 0; i < 40; i++) cuadro(1 / 15); (window as unknown as { lista: boolean; cuadro: typeof cuadro }).lista = true; (window as unknown as { cuadro: typeof cuadro }).cuadro = cuadro; if (q.has('vivo')) { let a = performance.now(); const g = (n: number): void => { cuadro(Math.min(0.05, (n - a) / 1000)); a = n; requestAnimationFrame(g); }; requestAnimationFrame(g); }
