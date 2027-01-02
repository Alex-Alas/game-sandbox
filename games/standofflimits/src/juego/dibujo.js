// El dibujo: píxel pintado. Las sombras van en la pintura, con pocos tonos, y no hay contorno. Los cuenteros traen su textura; lo demás se pinta solo, en cuadritos pegados a cada cara.
// Lo caro se calcula una vez al armar el lugar (sombra del sol y rincones oscuros) y después solo se consulta. Niveles: 0 boceto, 1 libro (lo normal), 2 lujo.
import * as THREE from 'three';
import { Obra, verdad } from '../libro/piezas.js';
import { CIELOS } from '../libro/partida.js';
import { materiales } from './texturas.js';
import { TROZO, PONE, CUADRITOS, PRENDA } from '../pixel/modelo.js';

export const NIVELES = [
  { id: 'boceto', nombre: 'Boceto', dpr: 1, papel: 60, chispas: 90, nubes: 5, aa: false, sombra: 1024, tomas: 1, viva: 0 },
  { id: 'libro', nombre: 'Libro', dpr: 1.5, papel: 160, chispas: 220, nubes: 9, aa: true, sombra: 2048, tomas: 4, viva: 768 },
  { id: 'lujo', nombre: 'Lujo', dpr: 2, papel: 260, chispas: 320, nubes: 14, aa: true, sombra: 2048, tomas: 4, viva: 1024, revelado: true },
];
export const SOL = new THREE.Vector3(0.5, 0.78, 0.38).normalize();
let nivel = 1; export const ponNivel = (n) => { nivel = n; }; export const elNivel = () => nivel;
export const deNoche = (l) => { const n = Number.parseInt(l[0].slice(1), 16); return (n >> 16) + (n >> 8 & 255) + (n & 255) < 200; };

/** Trama de imprenta que se repite: R manchas de pincel, G achurado, B veta de madera. */
let trama = null; function laTrama() {
  if (trama) return trama; const n = 256, d = new Uint8Array(n * n * 4), az = (s) => { let r = s; return () => (r = (r * 16807) % 2147483647) / 2147483647; }, ruido = (c, s) => { const q = az(s), g = Float32Array.from({ length: c * c }, q); return (x, y) => { x = x / n * c; y = y / n * c; const i = Math.floor(x), k = Math.floor(y), f = (t) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - k), v = (p, q) => g[((q % c) + c) % c * c + ((p % c) + c) % c]; return (v(i, k) * (1 - a) + v(i + 1, k) * a) * (1 - b) + (v(i, k + 1) * (1 - a) + v(i + 1, k + 1) * a) * b; }; };
  const a = ruido(4, 11), b = ruido(11, 23), c = ruido(32, 37), e = ruido(90, 51), ve = ruido(8, 71);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, m = a(x, y) * 0.42 + b(x, y) * 0.3 + c(x, y) * 0.17 + e(x, y) * 0.11, borde = Math.max(0, Math.min(1, (m - 0.5) * 3.4 + 0.5)); d[i] = (m * 0.45 + borde * 0.55) * 255; const l = ((x + y + (b(x, y) - 0.5) * 7) / 16 % 1 + 1) % 1, g = 0.2 + c(x, y) * 0.22; d[i + 1] = Math.max(0, Math.min(1, (g - Math.abs(l - 0.5)) * 9)) * 255; const w = (x + ve(x, y * 0.25) * 26) % 16 / 16, v = Math.abs(w - 0.5) < 0.09 + e(x, y * 0.12) * 0.1 ? 1 : 0; d[i + 2] = (v * 0.6 + e(x * 1, (y * 0.1)) * 0.4) * 255; d[i + 3] = 255; }
  trama = new THREE.DataTexture(d, n, n); trama.wrapS = trama.wrapT = THREE.RepeatWrapping; trama.magFilter = THREE.LinearFilter; trama.minFilter = THREE.LinearMipmapLinearFilter; trama.generateMipmaps = true; trama.anisotropy = 4; trama.needsUpdate = true; return trama;
}
const vacia = null, blanca = (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })(), llano = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); llano.needsUpdate = true;
export const luz = { uT: { value: 0 }, uLate: { value: 1 }, uSol: { value: SOL }, uClaro: { value: new THREE.Color(1.06, 1, 0.92) }, uOscuro: { value: new THREE.Color(0.6, 0.52, 0.82) }, uBorde: { value: new THREE.Color('#ffd9a0') }, uBajo: { value: new THREE.Color('#fff') }, uRes: { value: new THREE.Vector2(1280, 720) }, uTrama: { get value() { return laTrama(); } }, uMat: { get value() { return materiales(); } }, uSF: { value: vacia }, uMF: { value: new THREE.Matrix4() }, uSV: { value: vacia }, uMV: { value: new THREE.Matrix4() }, uHay: { value: new THREE.Vector2() }, uAlt: { value: llano }, uExt: { value: 30 } };

/** cuerpo: lo que lleva un cuentero (textura propia, huesos y destello; uP.z = destello). Lo demás es mundo: el color de cada pieza, hecho cuadritos. */
export function pinta({ cuerpo = false, a = 0 } = {}) {
  const N = NIVELES[nivel], m = new THREE.MeshBasicMaterial({ vertexColors: true, side: cuerpo ? THREE.FrontSide : THREE.DoubleSide, transparent: !!a, opacity: a || 1, depthWrite: !a }); m.uP = { value: new THREE.Vector4() }; if (cuerpo) { m.uMapa = { value: blanca }; m.uGe = { value: 0 }; }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, luz, { uR: verdad.uR, uC: verdad.uC, uP: m.uP, ...(cuerpo && { uMapa: m.uMapa, uGe: m.uGe }) });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float aLuz, aViento, aTela; varying vec3 vN, vW, vP, vO; varying float vL, vT, vEs; uniform float uT; uniform vec2 uRes; ${cuerpo ? TROZO : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
vP = position; vO = normal; vec3 nl = normal; ${cuerpo ? PONE : ''}
#ifdef USE_SKINNING
nl = objectNormal;
#endif`).replace('#include <project_vertex>', `
vec4 q = vec4(transformed, 1.0); vec3 nn = nl;
#ifdef USE_INSTANCING
q = instanceMatrix * q; nn = mat3(instanceMatrix) * nn;
#endif
q = modelMatrix * q; nn = normalize(mat3(modelMatrix) * nn + 1e-5); if (aViento > 0.0) { float w = sin(uT * 2.3 + q.x * 0.7 + q.z * 0.5) + 0.5 * sin(uT * 4.1 + q.x * 1.9); q.xyz += vec3(0.16, 0.05, 0.2) * w * aViento; }
vW = q.xyz; vN = nn; vL = aLuz; vT = aTela; vEs = projectionMatrix[1][1] * uRes.y * 0.5; vec4 mvPosition = viewMatrix * q; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vN, vW, vP, vO; varying float vL, vT, vEs; uniform float uR, uExt, uT, uLate; uniform vec3 uC, uBajo, uSol, uClaro, uOscuro; uniform vec4 uP; uniform sampler2D uTrama, uAlt; uniform highp sampler2DArray uMat; uniform highp sampler2DShadow uSF, uSV; uniform mat4 uMF, uMV; uniform vec2 uHay; ${cuerpo ? 'varying vec2 vC; varying vec4 vX; uniform sampler2D uMapa;' : ''}
float mira(highp sampler2DShadow m, vec3 q, float b) { return texture(m, vec3(q.xy, q.z - b)); }
float solea(vec3 w) { float r = 1.0; if (uHay.x > 0.5) { vec3 q = (uMF * vec4(w, 1.0)).xyz * 0.5 + 0.5; if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) r = mira(uSF, q, 0.0013); }
${N.viva ? `if (uHay.y > 0.5 && r > 0.0) { vec3 q = (uMV * vec4(w, 1.0)).xyz * 0.5 + 0.5; if (q.x > 0.01 && q.x < 0.99 && q.y > 0.01 && q.y < 0.99) r = min(r, mira(uSV, q, ${cuerpo ? '0.008' : '0.002'})); }` : ''} return r; }
${CUADRITOS}`).replace('#include <opaque_fragment>', `
{ vec3 n = normalize(vN), c = diffuseColor.rgb, o; float enc = vL; ${cuerpo ? `
enc = vX.y; if (vX.w < 128.0) { vec4 q = texture2D(uMapa, vC); if (q.a < 0.5) discard; c *= q.rgb; } else if (enc < 128.0) { // ropa y utilería: se pinta pegada al cuerpo, con el mismo cuadrito
${PRENDA} }
enc = step(128.0, enc); float s = solea(vW + n * 0.1) * smoothstep(-0.35, -0.1, dot(n, uSol)); o = c * mix(uOscuro * 1.12, uClaro * 1.04, step(0.5, s));` : `
float ds = length(vW - cameraPosition), arriba = step(0.62, abs(n.y)), ve = max(0.3, abs(dot(n, (cameraPosition - vW) / ds))), base = 0.036, tam = base * exp2(ceil(max(0.0, log2(1.3 * ds / (base * vEs * mix(1.0, ve, arriba)))))); // el cuadrito de la sombra; la textura se desvanece sola con la distancia
bool lx = abs(n.x) > abs(n.z); vec2 p2 = arriba > 0.5 ? vW.xz : lx ? vW.zy : vW.xy, e = floor(p2 / tam), ce = (e + 0.5) * tam; vec3 w = arriba > 0.5 ? vec3(ce.x, vW.y, ce.y) : lx ? vec3(vW.x, ce.y, ce.x) : vec3(ce.x, ce.y, vW.z);
float d = dot(n, uSol), t = 0.52 + d * 0.33, mt = vT > 39.5 ? floor(vT - 39.5) : vT > 5.5 && vT < 6.5 ? 1.0 : 0.0; // de qué está hecho: texturas.js
if (arriba > 0.5 && n.y > 0.0 && (mt == 3.0 || mt == 20.0)) mt = c.g > c.r * 1.04 && c.g > c.b * 1.35 ? 5.0 : c.b > c.g * 1.3 || c.b > c.r * 1.3 ? 11.0 : 4.0; if (mt == 20.0) mt = 3.0; // arriba de la roca hay arena, pasto o losas
vec2 uv = vec2(p2.x, arriba > 0.5 ? p2.y : -p2.y) / 2.304; vec2 te = texture(uMat, vec3(uv, mt)).rg; if (arriba > 0.5 && mt > 3.5 && mt < 5.5) { float z = texture2D(uTrama, p2 * 0.031).r; vec2 t2 = texture(uMat, vec3(uv.yx * vec2(-1.0, 1.0) + 0.37, mt)).rg; if (z > 0.52) te = t2; c *= mix(vec3(0.9, 0.86, 0.9), vec3(1.07, 1.04, 0.98), smoothstep(0.3, 0.7, texture2D(uTrama, p2.yx * 0.017 + 0.3).r)); } // dos vueltas del mismo dibujo, para que no se note que se repite
float tono = (te.r * 255.0 - 128.0) / 48.0, ace = te.g;
float al = texture2D(uAlt, w.xz / (uExt * 2.0) + 0.5).r * 32.0 - 8.0, ao = clamp((al - w.y - 0.1) * 0.3, 0.0, 1.0), s = d > -0.05 ? solea(w + n * (0.09 + tam * 0.5)) : 0.0; bool sol = s > 0.5; t -= ao * 0.3 * (sol ? 0.4 : 1.0);
if (mt == 5.0) c = mix(c, azar(floor(p2 * 1.4)) > 0.5 ? vec3(1.0, 0.72, 0.16) : vec3(1.0, 0.5, 0.7), ace); else if (mt == 4.0) c = mix(c, vec3(0.42, 0.3, 0.46), ace); else c = mix(c, c * 0.5 + vec3(0.03, 0.02, 0.02), ace);
float ni = clamp(floor(t * 5.0), 0.0, 4.0), x = clamp(ni + tono * (ni < 1.5 ? 0.6 : 1.0), 0.0, 4.0), x0 = floor(x);
o = mix(rampa(c, (x0 + 0.5) * 0.2), rampa(c, (min(x0 + 1.0, 4.0) + 0.5) * 0.2), x - x0) * (sol ? uClaro : mix(uOscuro, vec3(dot(uOscuro, vec3(0.333))), 0.25) * 0.98);`}
${cuerpo ? '' : 'if (vT > 7.5 && vT < 8.5) c *= 0.95 + 0.4 * sin(uT * 1.5 + floor(vW.x * 0.6 + vW.z * 0.8) * 1.7) * uLate; '}outgoingLight = mix(o, c * 1.16, enc); outgoingLight = mix(outgoingLight, vec3(1.0, 0.95, 0.85), uP.z); outgoingLight = mix(outgoingLight, uBajo, smoothstep(-3.0, -26.0, vW.y) * 0.9);
float gv = smoothstep(uR - 0.25, uR + 0.25, length(vW.xz - uC.xz) + sin(vW.x * 2.1 + vW.z * 1.7) * 0.35); outgoingLight = mix(outgoingLight, vec3(0.1 + dot(outgoingLight, vec3(0.3, 0.59, 0.11)) * 0.62), gv); }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `pixel${cuerpo ? 1 : 0}${nivel}`; return m;
}
const comunes = new Map(); export const comun = (a = 0) => { const k = nivel + ':' + a; if (!comunes.has(k)) comunes.set(k, pinta({ a })); return comunes.get(k); };

/** Junta una o más obras en una geometría compacta. Con `vuelta`, repite cada una girada media vuelta. */
export function funde(obras) {
  let n = 0; const l = obras.flatMap(([o, v]) => [[o.s, 0, v], [o.l, 1, v]]).filter(([b]) => b.p.length); for (const [b] of l) n += b.p.length / 3;
  const P = new Float32Array(n * 3), N = new Int8Array(n * 3), C = new Uint16Array(n * 3), L = new Uint8Array(n), W = new Uint8Array(n), Te = new Uint8Array(n); let i = 0;
  for (const [b, lu, v] of l) { const s = v ? -1 : 1; for (let k = 0; k < b.p.length; k += 3, i++) { P[i * 3] = b.p[k] * s; P[i * 3 + 1] = b.p[k + 1]; P[i * 3 + 2] = b.p[k + 2] * s; N[i * 3] = b.n[k] * s * 127; N[i * 3 + 1] = b.n[k + 1] * 127; N[i * 3 + 2] = b.n[k + 2] * s * 127; for (let q = 0; q < 3; q++) C[i * 3 + q] = Math.min(1, b.c[k + q]) * 65535; L[i] = lu * 255; W[i] = (b.v[k / 3] ?? 0) * 255; Te[i] = b.m[k / 3] ?? 0; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); g.setAttribute('aLuz', new THREE.BufferAttribute(L, 1, true)); g.setAttribute('aViento', new THREE.BufferAttribute(W, 1, true)); g.setAttribute('aTela', new THREE.BufferAttribute(Te, 1)); return g;
}
export const malla = (obras, mat = comun()) => new THREE.Mesh(funde(Array.isArray(obras) ? obras : [[obras, false]]), mat);
/** Lo que se arme dentro de `f` sale con el dibujo del juego. Con `mat`, los cuenteros usan ese material: uno por actor, para que cada quien tenga su cara y su destello. */
export function conFabrica(mat, f) { const antes = Obra.fabrica, piel = Obra.piel; Obra.fabrica = (o) => malla(o); Obra.piel = (t) => { const m = mat ?? pinta({ cuerpo: true }); m.uMapa.value = t; return m; }; try { return f(); } finally { Obra.fabrica = antes; Obra.piel = piel; } }

/** Hornea el lugar: profundidad vista desde el sol y altura vista desde arriba (difuminada: de ahí salen los rincones oscuros). */
export function creaHorno(r) {
  const N = NIVELES[nivel], blanco = (n) => { const t = new THREE.WebGLRenderTarget(n, n, { depthTexture: new THREE.DepthTexture(n, n, THREE.UnsignedIntType) }); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.LinearFilter; return t; }, fijo = blanco(N.sombra), viva = N.viva ? blanco(N.viva) : null, arriba = new THREE.WebGLRenderTarget(256, 256), cF = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200), cV = new THREE.OrthographicCamera(-13, 13, 13, -13, 1, 90), cA = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 80), solo = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }), alto = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float y; void main(){ vec4 q = modelMatrix * vec4(position, 1.0); y = q.y; gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: 'varying float y; void main(){ gl_FragColor = vec4(vec3((y + 8.0) / 32.0), 1.0); }' }); let alt = null; cV.layers.set(1);
  const pinta = (t, o, c) => { const a = r.getRenderTarget(); r.setRenderTarget(t); r.clear(); r.render(o, c); r.setRenderTarget(a); };
  return {
    fija(m, ext) {
      luz.uExt.value = ext; const ma = m.material; m.material = solo; Object.assign(cF, { left: -ext, right: ext, top: ext, bottom: -ext, far: ext * 2 + 90 }); cF.position.copy(SOL).multiplyScalar(ext + 40); cF.lookAt(0, 0, 0); cF.updateProjectionMatrix(); cF.updateMatrixWorld(); pinta(fijo, m, cF); luz.uSF.value = fijo.depthTexture; luz.uMF.value.multiplyMatrices(cF.projectionMatrix, cF.matrixWorldInverse); luz.uHay.value.x = 1;
      m.material = alto; Object.assign(cA, { left: -ext, right: ext, top: ext, bottom: -ext }); cA.position.set(0, 40, 0); cA.up.set(0, 0, -1); cA.lookAt(0, 0, 0); cA.updateProjectionMatrix(); cA.updateMatrixWorld(); const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(); r.setClearColor(0, 1); pinta(arriba, m, cA); r.setClearColor(cc, ca); m.material = ma;
      const n = 256, px = new Uint8Array(n * n * 4); r.readRenderTargetPixels(arriba, 0, 0, n, n, px); let a = new Float32Array(n * n), b = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) a[(n - 1 - y) * n + x] = px[(y * n + x) * 4]; const R = Math.max(1, Math.round(1.1 / (ext * 2 / n))); for (let v = 0; v < 2; v++) for (const [dx, dy] of [[1, 0], [0, 1]]) { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let q = 0; for (let k = -R; k <= R; k++) q += a[Math.max(0, Math.min(n - 1, y + dy * k)) * n + Math.max(0, Math.min(n - 1, x + dx * k))]; b[y * n + x] = q / (2 * R + 1); } [a, b] = [b, a]; }
      alt?.dispose(); alt = new THREE.DataTexture(Uint8Array.from(a), n, n, THREE.RedFormat); alt.magFilter = alt.minFilter = THREE.LinearFilter; alt.needsUpdate = true; luz.uAlt.value = alt;
    },
    viva(es, p) { if (!viva) return; cV.position.copy(SOL).multiplyScalar(40).add(p); cV.lookAt(p.x, p.y, p.z); cV.updateMatrixWorld(); const h = luz.uHay.value.y; luz.uHay.value.y = 0; es.overrideMaterial = solo; const f = es.fog; es.fog = null; luz.uSV.value = vacia; pinta(viva, es, cV); es.fog = f; es.overrideMaterial = null; luz.uSV.value = viva.depthTexture; luz.uMV.value.multiplyMatrices(cV.projectionMatrix, cV.matrixWorldInverse); luz.uHay.value.y = 1; return h; },
    tira() { fijo.dispose(); viva?.dispose(); arriba.dispose(); alt?.dispose(); luz.uSF.value = luz.uSV.value = vacia; luz.uAlt.value = llano; luz.uHay.value.set(0, 0); },
  };
}

/** Dibujos de estrellas: se pintan una vez, chiquitos, y el cielo los repite dos veces alrededor. */
let estre = null; function constela() {
  if (estre) return estre; const c = document.createElement('canvas'); c.width = 512; c.height = 150; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 150); x.strokeStyle = '#5a5a5a'; x.lineWidth = 1;
  for (const [ox, oy, k, P, L] of [[40, 30, 1, [[0, 50], [22, 40], [30, 8], [58, 8], [66, 40], [90, 50]], [0, 1, 2, 3, 4, 5, 0]], [180, 50, 1, [[0, 20], [18, 0], [40, 6], [46, 28], [26, 44], [6, 38], [70, 20], [84, 20]], [0, 1, 2, 3, 4, 5, 0]], [300, 26, 1, [[0, 60], [20, 44], [14, 24], [36, 12], [56, 26], [74, 8], [88, 14]], [0, 1, 2, 3, 4, 5, 6]], [414, 50, 1, [[0, 10], [60, 10], [60, 22], [30, 24], [26, 50], [12, 48], [14, 24]], [0, 1, 2, 3, 4, 5, 6, 0]]]) { x.beginPath(); L.forEach((i, n) => x[n ? 'lineTo' : 'moveTo'](ox + P[i][0] * k + .5, oy + P[i][1] * k + .5)); x.stroke(); x.fillStyle = '#fff'; P.forEach(([a, b], i) => { const r = i % 3 ? 2 : 3; x.fillRect(ox + a * k - 1, oy + b * k - 1, r, r); }); }
  estre = new THREE.CanvasTexture(c); estre.wrapS = THREE.RepeatWrapping; estre.flipY = true; estre.magFilter = THREE.NearestFilter; return estre;
}
const CUEVA = () => CIELOS.cueva;
/** Cielo de cartel: rayos de sol, nubes a pincel, mesetas a lo lejos y, de noche, luna y estrellas. Una esfera, un solo dibujo. */
export function cielo() {
  const u = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, d: { value: new THREE.Color() }, f: { value: new THREE.Color() }, n: { value: 0 }, g: { value: 0 }, s: { value: SOL }, t: luz.uT, m: luz.uTrama, e: { value: constela() }, lu: { value: 1 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 14), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, vertexShader: 'varying vec3 v; void main(){ v = position / 300.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform vec3 a, b, c, d, f, s; uniform float n, g, t, lu; uniform sampler2D m, e; varying vec3 v;
float mesa(float x, float k){ float r = 0.0; for (int i = 0; i < 2; i++) { float q = float(i), u = x * k * (1.0 + q * 0.6) + q * 3.7, c = floor(u), f = abs(fract(u) - 0.5), h = fract(sin((mod(c, 97.0) + q * 7.0) * 12.98) * 4375.5), w = 0.16 + fract(h * 7.3) * 0.2; r = max(r, step(0.35, h) * h * (0.62 * smoothstep(w + 0.035, w, f) + 0.34 * smoothstep(w + 0.24, w, f))); } return r + texture2D(m, vec2(x * 9.0, 0.3)).r * 0.05; }
void main(){ vec3 w = normalize(v); { float az = atan(w.z, w.x), al = asin(clamp(w.y, -1.0, 1.0)), pa = 0.0036; az = (floor(az / pa) + 0.5) * pa; al = (floor(al / pa) + 0.5) * pa; w = vec3(cos(az) * cos(al), sin(al), sin(az) * cos(al)); } float an = atan(w.z, w.x) / 6.2832, h = w.y; vec2 uv = vec2(an * 6.0, h * 2.2); float br = texture2D(m, uv + vec2(t * 0.0016, 0.0)).r;
float q = h + (br - 0.5) * 0.07; vec3 k = mix(d, c, smoothstep(0.0, 0.13, q)); k = mix(k, b, smoothstep(0.1, 0.42, q)); k = mix(k, a, smoothstep(0.38, 0.95, q));
vec3 ls = normalize(vec3(s.x, 0.34, s.z)), lx = normalize(cross(ls, vec3(0.0, 1.0, 0.0))), ly = cross(lx, ls); float es = dot(w, ls); vec2 p = vec2(dot(w, lx), dot(w, ly)); float ra = atan(p.y, p.x); float rayo = smoothstep(0.42, 0.58, abs(fract(ra * 2.8648 + t * 0.006) - 0.5) * 2.0);
k = mix(k, mix(k, d, 0.62), rayo * smoothstep(0.05, 0.9, es) * (1.0 - n * 0.75) * smoothstep(-0.05, 0.1, h)); float dis = acos(clamp(es, -1.0, 1.0)); vec3 so = mix(vec3(1.0, 0.95, 0.72), vec3(0.93, 0.95, 1.0), n); k += so * 0.3 * exp(-dis * 5.0); k = mix(k, so, smoothstep(0.128, 0.122, dis)); k = mix(k, so * 0.86, n * smoothstep(0.03, 0.026, length(p - vec2(0.045, 0.02)))); k = mix(k, f, smoothstep(0.006, 0.003, abs(dis - 0.142)) * 0.5);
{ vec2 ce = vec2(an * 2.0, (h - 0.14) / 0.66); if (ce.y > 0.0 && ce.y < 1.0) k += vec3(0.5, 0.9, 1.0) * texture2D(e, ce).r * (0.16 + n * 0.75) * lu; // constelaciones: el sombrero, la espuela, la víbora y el revólver
vec3 l1 = vec3(-0.5, 0.42, -0.76), l2 = vec3(-0.22, 0.6, -0.77); for (int i = 0; i < 2; i++) { vec3 q = normalize(i == 0 ? l1 : l2); float R = i == 0 ? 0.105 : 0.05, D = acos(clamp(dot(w, q), -1.0, 1.0)); vec3 lc = i == 0 ? vec3(0.93, 0.95, 1.0) : vec3(0.55, 0.93, 1.0); float som = smoothstep(0.0, 0.02, D - R * 0.35 + dot(w - q, vec3(0.9, -0.5, 0.0)) * 0.9), cr = step(0.62, texture2D(m, w.xy * 2.3).r); k = mix(k, mix(lc * (1.0 - cr * 0.16), mix(k, c, 0.35), som * 0.55), step(D, R) * (0.5 + n * 0.5) * lu); k += lc * 0.1 * exp(-max(0.0, D - R) * 16.0) * lu * (0.35 + n); } }
for (int i = 0; i < 3; i++) { float j = float(i), nn = 7.0 + j * 4.0, u = (an + 0.5) * nn + t * (0.006 + j * 0.003) + j * 0.37, cc = mod(floor(u), nn), h1 = fract(sin(cc * 12.98 + j * 37.7) * 4375.5), h2 = fract(h1 * 17.3), h3 = fract(h1 * 91.7); if (h3 < 0.25) continue; // cúmulos: panza plana, copos redondos, luz por arriba
float S = (0.1 - j * 0.022) * (0.7 + h2 * 0.6); vec2 q = vec2((fract(u) - 0.5) / nn * 6.2832 * sqrt(max(0.05, 1.0 - h * h)), h - (0.5 - j * 0.13 + h1 * 0.14)) / S; if (abs(q.x) > 2.2 || q.y < -0.3 || q.y > 1.6) continue; float de = 0.0, al = 0.0, bo = 0.0; for (int z = 0; z < 6; z++) { float e = float(z), r = 0.38 + 0.4 * fract(h1 * (7.0 + e * 5.3)) * (1.0 - abs(e - 2.5) * 0.2) + (e > 1.0 && e < 4.0 ? 0.18 : 0.0); vec2 ct = vec2((e - 2.5) * 0.56, r * 0.42); de = max(de, r - length(q - ct)); al = max(al, r - length(q - ct + vec2(-0.1, 0.17) * (s.x > 0.0 ? 1.0 : 1.0))); }
if (de > 0.0 && q.y > 0.0) { vec3 cu = mix(d, vec3(1.0), 0.4 - n * 0.3), som = mix(c, f, 0.3); k = mix(k, al > 0.0 ? (q.y < 0.24 ? som : mix(cu, som, 0.34)) : cu, 0.94 - j * 0.16); } }
for (int i = 0; i < 2; i++) { float j = float(i), al = 0.015 + (1.0 - j) * 0.055 + mesa(an + 0.5 + j * 0.31, 9.0 + j * 7.0) * (0.17 - j * 0.07); k = mix(k, mix(mix(c, f, 0.42 + j * 0.25), d, smoothstep(al, -0.06, h) * 0.85) * (1.0 - 0.07 * step(0.55, fract(h * 42.0 + sin(an * 60.0) * 0.25))), smoothstep(al + 0.002, al - 0.002, h)); }
k = mix(k, mix(d, vec3(1.0), 0.15), smoothstep(0.02, -0.05, h)); k = mix(k, mix(d, f, 0.3), smoothstep(-0.15, -0.8, h));
vec3 z = floor(w * 190.0); float r = fract(sin(dot(z, vec3(12.98, 78.23, 37.7))) * 43758.5); k += n * step(0.9985, r) * step(0.1, h) * (0.6 + 0.4 * sin(t * 2.0 + r * 900.0)); k = mix(k, vec3(dot(k, vec3(0.3, 0.59, 0.11))), g); gl_FragColor = vec4(k, 1.0);
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = -10; m.pon = (l) => { u.a.value.set(l[0]); u.b.value.set(l[1]); u.c.value.set(l[2]); u.d.value.set(l[3]); u.f.value.set(l[4]); u.n.value = deNoche(l) ? 1 : 0; u.lu.value = l === CUEVA() ? 0 : 1; }; m.gris = (x) => { u.g.value = x; }; return m;
}

/** Revelado de Lujo: resplandor, contraste, viñeta y grano. Tres pasadas chicas y una entera. */
export function creaRevelado(r) {
  const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))), cam = new THREE.Camera(), T = (s) => new THREE.WebGLRenderTarget(4, 4, { samples: s, type: THREE.HalfFloatType }), a = T(4), b = T(0), c = T(0), mat = (u, f) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `varying vec2 u; ${f}` }); tri.frustumCulled = false;
  const br = mat({ m: { value: null } }, 'uniform sampler2D m; void main(){ vec3 c = texture2D(m, u).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.0, 1.4, l), 1.0); }'), de = mat({ m: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D m; uniform vec2 d; void main(){ vec3 c = texture2D(m, u).rgb * 0.227; for (int i = 1; i < 5; i++) { float k = float(i); c += (texture2D(m, u + d * k * 1.4).rgb + texture2D(m, u - d * k * 1.4).rgb) * (0.21 - k * 0.04); } gl_FragColor = vec4(c, 1.0); }'), fi = mat({ m: { value: null }, b: { value: null }, t: luz.uT }, `uniform sampler2D m, b; uniform float t; void main(){ vec3 c = texture2D(m, u).rgb + texture2D(b, u).rgb * 0.4; float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.1); c = mix(c, c * c * (3.0 - 2.0 * min(c, 1.0)), 0.22); vec2 q = u - 0.5; c *= mix(vec3(1.0), vec3(0.55, 0.4, 0.62), smoothstep(0.32, 0.86, length(q)) * 0.75); c *= 1.0 + (fract(sin(dot(u + fract(t), vec2(12.98, 78.23))) * 43758.5) - 0.5) * 0.07; gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}`), pasa = (m, t) => { tri.material = m; r.setRenderTarget(t); r.render(tri, cam); };
  return { mide(w, h) { a.setSize(w, h); b.setSize(w >> 2, h >> 2); c.setSize(w >> 2, h >> 2); }, pinta(es, ca) { r.setRenderTarget(a); r.render(es, ca); br.uniforms.m.value = a.texture; pasa(br, b); for (let i = 0; i < 2; i++) { de.uniforms.m.value = b.texture; de.uniforms.d.value.set((1 + i) / b.width, 0); pasa(de, c); de.uniforms.m.value = c.texture; de.uniforms.d.value.set(0, (1 + i) / b.height); pasa(de, b); } fi.uniforms.m.value = a.texture; fi.uniforms.b.value = b.texture; pasa(fi, null); }, tira() { a.dispose(); b.dispose(); c.dispose(); } };
}
