// Retrata los iconos con el pintor, el material y la línea de las criaturas: un objeto del menú y un enemigo salen de la misma mano. No se publica.
// Las mallas vienen de iconos.py en `window.mallas`; `window.hoja(claves, col, lado)` las dibuja sin fondo. Lo maneja arte/iconos.mjs.
import { HalfFloatType, Mesh, NoToneMapping, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer, WebGLRenderTarget, type BufferGeometry } from 'three';
import { v3 } from '../src/sim/vec.ts';
import { CONTORNO, matContorno, suavizar } from '../src/render/figuras.ts';
import { matEnemigo, U } from '../src/render/materiales.ts';
import { AIRE, P } from '../src/render/paleta.ts';
import { AZUL, CUERO, DORADO, FIERRO, GRANATE, LAJA, OSEO, VENDA, mod } from '../src/render/pellejos.ts';
import { de, mancha, pintar, type Mano, type Rampa } from '../src/render/pintor.ts';
import { REVELA } from '../src/render/revelado.ts';
import { Talla } from '../src/render/talla.ts';

type Malla = Record<string, [number, number, number][]>; declare global { interface Window { mallas: Record<string, Malla>; hoja: (ks: string[], col: number, lado: number) => void; lista: boolean } }
const de5 = (...tonos: number[]): Rampa => ({ tonos, mancha: 0.22, canto: 0.7 }), LUZ = de5(0xffa838, 0xffd858, 0xfff09a, 0xffffe8), FUEGO = de5(0xd83020, 0xff5c20, 0xff9a28, 0xffd850, 0xfffab8);
const RAMPAS: Record<string, Rampa> = {
  laton: { ...DORADO, canto: 1 }, hierro: de5(0x1c1c3c, 0x363c64, 0x5a6890, 0x8c9cc0, 0xccdcf0), negro: de5(0x0c0a1a, 0x1c1a34, 0x34345a, 0x585c8c, 0x98a4d0), acero: { ...FIERRO, canto: 1 }, hueso: { ...OSEO, canto: 0.7 }, cera: { ...VENDA, canto: 0.5 }, cuero: { ...CUERO, canto: 0.8 },
  madera: { tonos: [0x2c1630, 0x5a2a30, 0x8c4a30, 0xbc7a40, 0xe8b468], mancha: 0.55, corre: [0.8, 3.4, 0.8], canto: 0.8 }, cobre: { ...de5(0x3c1430, 0x7c2c30, 0xb85030, 0xe88448, 0xffc890), canto: 1 }, rojo: { ...GRANATE, tonos: [0x34102c, 0x701c34, 0xb42c34, 0xe8503c, 0xff9c64], canto: 0.6 }, violeta: de5(0x1c1040, 0x3c2078, 0x6438ac, 0x9860d8, 0xd4a8f8),
  azul: { ...AZUL, canto: 0.8 }, verde: de5(0x10283c, 0x1c5444, 0x30884c, 0x6cbc54, 0xc8ec78), piedra: { ...LAJA, canto: 1 }, papel: { tonos: [0x6a4a50, 0xa88468, 0xd8b888, 0xf0dcac, 0xfff6d8], mancha: 0.24, canto: 0.6 }, noche: de5(0x100c28, 0x201a48, 0x38307a, 0x5c54ac, 0x9890e0), fuego: FUEGO, luz: LUZ, mora: de5(0x3c1468, 0x7028b0, 0xa850e8, 0xd890ff, 0xf8d8ff),
};
/** La mano de cada material: vetas, remaches, raspones, renglones. Es lo que separa un objeto pintado de una forma con color. */
const mano: Mano = (q) => {
  const k = q.k, a = (q.x + q.z) * k, y = q.y * k, r = mancha(q.x * 6 + 3, q.y * 6 + 5, q.z * 6 + 1);
  if (q.m === 'madera') { if (mod(a + (r - 0.5) * 5, 5) === 0) q.l -= 0.2; else if (mod(a + (r - 0.5) * 5, 5) === 1) q.l += 0.1; }
  else if (q.m === 'piedra') { if (Math.abs(mancha(q.x * 4 + 11, q.y * 4 + 3, q.z * 4 + 5) - 0.5) < 0.025) q.l -= 0.3; }
  else if (q.m === 'papel') { if (r > 0.66) q.l -= 0.12; }
  else if (q.m === 'acero' || q.m === 'hierro') { if (Math.abs(mancha(q.x * 3 + 2, q.y * 9 + 8, q.z * 3) - 0.5) < 0.03) q.l += 0.24; if (r > 0.7) q.l -= 0.1; }
  else if (q.m === 'laton' || q.m === 'cobre') { if (r > 0.68) q.l -= 0.16; else if (r < 0.27) q.l += 0.16; }
  else if (q.m === 'cuero') { if (mod(a + y, 4) === 0 && mod(a - y, 4) < 2) q.l -= 0.14; }
  else if (q.m === 'rojo' || q.m === 'violeta' || q.m === 'noche') { if (mod(a, 2) === mod(y, 2)) q.l -= 0.035; if (r > 0.7) q.l += 0.1; }
  else if (q.m === 'fuego') q.l = 0.98 - 0.5 * r - 0.42 * Math.min(1, Math.max(0, Math.sin(q.y * 4.2 + r * 3)));
  else if (q.m === 'luz') q.l += r > 0.6 ? -0.24 : 0.12;
  else if (q.m === 'hueso' || q.m === 'cera') { if (r > 0.7) q.l -= 0.14; }
};
const r = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: false }); r.setPixelRatio(1); r.toneMapping = NoToneMapping; r.autoClear = false; document.body.append(r.domElement);
/** Junta todo a escala: el lado más largo mide lo mismo que un enemigo mediano, para que los cuadros de pintura salgan del mismo tamaño. */ const ALTO = 2.3;
const figura = (m: Malla): Scene => {
  const s = new Scene(), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const k in m) for (const p of m[k]) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], p[i]); b[i] = Math.max(b[i], p[i]); }
  const e = ALTO / Math.max(b[0] - a[0], b[1] - a[1]), c = [0, 1, 2].map((i) => (a[i] + b[i]) / 2), pt = (p: number[]): ReturnType<typeof v3> => v3((p[0] - c[0]) * e, (p[1] - c[1]) * e + ALTO / 2, (p[2] - c[2]) * e), partes: Record<string, BufferGeometry> = {};
  const x = new Talla(); x.extra = [0, 0, 0]; for (const k in m) { de(x, k); for (let i = 0; i < m[k].length; i += 3) x.tri(pt(m[k][i]), pt(m[k][i + 1]), pt(m[k][i + 2])); } partes.cuerpo = x.geometria();
  const piel = pintar(partes, { k: 30, rampas: RAMPAS, mano: { '*': mano } }), mat = matEnemigo(ALTO, piel), li = matContorno(P.tinta, piel); li.uniforms.uGrosor.value = 2.4; for (const n in partes) { suavizar(partes[n]); const y = new Mesh(partes[n], mat), l = new Mesh(partes[n], li); l.frustumCulled = y.frustumCulled = false; s.add(l, y); } return s;
};
window.hoja = (ks, col, lado): void => {
  const W = col * lado, H = Math.ceil(ks.length / col) * lado, T = new WebGLRenderTarget(W, H, { type: HalfFloatType, samples: 4 }), fin = new Scene(), c = new PerspectiveCamera(20, 1, 0.1, 100), A = AIRE.fragua, d = (ALTO * 1.12) / 2 / Math.tan(Math.PI / 18); r.setSize(W, H); T.scissorTest = true; c.position.set(0, ALTO / 2, d + 0.6); c.lookAt(0, ALTO / 2, 0);
  fin.add(new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthTest: false, uniforms: { t: { value: T.texture } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }', fragmentShader: `uniform sampler2D t; varying vec2 u; ${REVELA} void main(){ vec4 c = texture2D(t,u); gl_FragColor = vec4(acaba(revela(c.rgb)),c.a); }` })));
  CONTORNO.uPx.value.set(1 / lado, 1 / lado); U.uSol.value.set(-0.45, 0.7, 0.55).normalize(); U.uRango.value.set(200, 900, 0.5); U.uNiebla.value.set(A.niebla); U.uCenit.value.set(A.cenit); U.uAlma.value.set(A.alma); U.uT.value = 0.4;
  r.setRenderTarget(T); r.setClearColor(0x1d1030, 0); ks.forEach((k, i) => { const x = (i % col) * lado, y = H - (Math.floor(i / col) + 1) * lado; T.viewport.set(x, y, lado, lado); T.scissor.set(x, y, lado, lado); r.setRenderTarget(T); r.clear(); r.render(figura(window.mallas[k]), c); });
  r.setRenderTarget(null); r.setClearColor(0, 0); r.clear(); r.render(fin, new OrthographicCamera(-1, 1, 1, -1, 0, 1));
};
window.lista = true;
