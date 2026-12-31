// El dibujo: cartel del Oeste entintado. Un material para todo. Lo caro se calcula una vez al armar el lugar (sombra del sol y rincones oscuros)
// y después solo se consulta. Niveles: 0 boceto, 1 libro (lo normal), 2 lujo (sombras que se mueven más finas, resplandor y viñeta).
import * as THREE from 'three';
import { Obra, verdad } from '../libro/piezas.js';

export const NIVELES = [
  { id: 'boceto', nombre: 'Boceto', dpr: 1, papel: 60, chispas: 90, nubes: 5, aa: false, sombra: 1024, tomas: 1, viva: 0, tinta: false },
  { id: 'libro', nombre: 'Libro', dpr: 1.5, papel: 160, chispas: 220, nubes: 9, aa: true, sombra: 2048, tomas: 4, viva: 768, tinta: true },
  { id: 'lujo', nombre: 'Lujo', dpr: 2, papel: 260, chispas: 320, nubes: 14, aa: true, sombra: 2048, tomas: 4, viva: 1024, tinta: true, revelado: true },
];
export const SOL = new THREE.Vector3(0.5, 0.78, 0.38).normalize(), TINTA = '#1d0d28';
let nivel = 1; export const ponNivel = (n) => { nivel = n; }; export const elNivel = () => nivel;
export const deNoche = (l) => { const n = parseInt(l[0].slice(1), 16); return (n >> 16) + (n >> 8 & 255) + (n & 255) < 200; };

/** Trama de imprenta que se repite: R manchas de pincel, G achurado, B veta de madera. */
let trama = null; function laTrama() {
  if (trama) return trama; const n = 256, d = new Uint8Array(n * n * 4), az = (s) => { let r = s; return () => (r = (r * 16807) % 2147483647) / 2147483647; }, ruido = (c, s) => { const q = az(s), g = Float32Array.from({ length: c * c }, q); return (x, y) => { x = x / n * c; y = y / n * c; const i = Math.floor(x), k = Math.floor(y), f = (t) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - k), v = (p, q) => g[((q % c) + c) % c * c + ((p % c) + c) % c]; return (v(i, k) * (1 - a) + v(i + 1, k) * a) * (1 - b) + (v(i, k + 1) * (1 - a) + v(i + 1, k + 1) * a) * b; }; };
  const a = ruido(4, 11), b = ruido(11, 23), c = ruido(32, 37), e = ruido(90, 51), ve = ruido(8, 71);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, m = a(x, y) * 0.42 + b(x, y) * 0.3 + c(x, y) * 0.17 + e(x, y) * 0.11, borde = Math.max(0, Math.min(1, (m - 0.5) * 3.4 + 0.5)); d[i] = (m * 0.45 + borde * 0.55) * 255; const l = ((x + y + (b(x, y) - 0.5) * 7) / 16 % 1 + 1) % 1, g = 0.2 + c(x, y) * 0.22; d[i + 1] = Math.max(0, Math.min(1, (g - Math.abs(l - 0.5)) * 9)) * 255; const w = (x + ve(x, y * 0.25) * 26) % 16 / 16, v = Math.abs(w - 0.5) < 0.09 + e(x, y * 0.12) * 0.1 ? 1 : 0; d[i + 2] = (v * 0.6 + e(x * 1, (y * 0.1)) * 0.4) * 255; d[i + 3] = 255; }
  trama = new THREE.DataTexture(d, n, n); trama.wrapS = trama.wrapT = THREE.RepeatWrapping; trama.magFilter = THREE.LinearFilter; trama.minFilter = THREE.LinearMipmapLinearFilter; trama.generateMipmaps = true; trama.anisotropy = 4; trama.needsUpdate = true; return trama;
}
const vacia = null, llano = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); llano.needsUpdate = true;
export const luz = { uT: { value: 0 }, uSol: { value: SOL }, uClaro: { value: new THREE.Color(1.06, 1, 0.92) }, uOscuro: { value: new THREE.Color(0.6, 0.52, 0.82) }, uBorde: { value: new THREE.Color('#ffd9a0') }, uBajo: { value: new THREE.Color('#fff') }, uRes: { value: new THREE.Vector2(1280, 720) }, uTrama: { get value() { return laTrama(); } }, uSF: { value: vacia }, uMF: { value: new THREE.Matrix4() }, uSV: { value: vacia }, uMV: { value: new THREE.Matrix4() }, uHay: { value: new THREE.Vector2() }, uAlt: { value: llano }, uExt: { value: 30 } };

/** cuerpo: piernas que caminan, capa que ondea y destello (uP = fase, amplitud, destello, velocidad). tinta: el mismo cuerpo, inflado y de espaldas: el contorno. */
export function pinta({ cuerpo = false, a = 0, tinta = false, uP = { value: new THREE.Vector4() }, veta = false } = {}) {
  const N = NIVELES[nivel], m = new THREE.MeshBasicMaterial({ vertexColors: !tinta, color: tinta ? TINTA : '#fff', side: tinta ? THREE.BackSide : THREE.DoubleSide, transparent: !!a, opacity: a || 1, depthWrite: !a }); m.uP = uP;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, luz, { uR: verdad.uR, uC: verdad.uC, uP });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float aLuz, aViento, aTela; ${tinta ? 'attribute vec4 aGru; uniform vec2 uRes;' : 'varying float vT; varying vec2 vU; varying vec3 vN, vP;'} varying float vL; varying vec3 vW; uniform vec4 uP; uniform float uT;`).replace('#include <begin_vertex>', `#include <begin_vertex>
${cuerpo ? `if (aTela < 7.5) { if (transformed.y < 0.55) { float lado = transformed.x > 0.0 ? 0.0 : 3.1416, k = (0.55 - transformed.y) / 0.55 * uP.y; transformed.z += sin(uP.x + lado) * k * 0.42; transformed.y += max(0.0, cos(uP.x + lado)) * k * 0.2; }
if (position.z < -0.08 && position.y < 1.35 && position.y > 0.12) { float k = (1.35 - position.y) * smoothstep(0.08, 0.4, -position.z); transformed.z -= k * (uP.w * 0.42 + sin(uT * 7.0 + position.x * 4.0 + position.y * 3.0) * 0.05 * (0.4 + uP.w)); transformed.x += sin(uT * 5.0 + position.y * 5.0) * k * 0.05 * (0.3 + uP.w); } }` : ''}`).replace('#include <project_vertex>', `
vec4 q = vec4(transformed, 1.0); vec3 nn = ${tinta ? 'aGru.xyz' : 'normal'};
#ifdef USE_INSTANCING
q = instanceMatrix * q; nn = mat3(instanceMatrix) * nn;
#endif
q = modelMatrix * q; nn = normalize(mat3(modelMatrix) * nn + 1e-5); if (aViento > 0.0) { float w = sin(uT * 2.3 + q.x * 0.7 + q.z * 0.5) + 0.5 * sin(uT * 4.1 + q.x * 1.9); q.xyz += vec3(0.16, 0.05, 0.2) * w * aViento; }
vW = q.xyz; vL = aLuz; vec4 mvPosition = viewMatrix * q; gl_Position = projectionMatrix * mvPosition;
${tinta ? `vec4 pn = projectionMatrix * viewMatrix * vec4(nn, 0.0); float gr = clamp(11.0 / gl_Position.w, 0.22, 1.5) * uRes.y / 420.0; gl_Position.xy += normalize(pn.xy + 1e-6) * gr * 2.0 / uRes * gl_Position.w * smoothstep(0.05, 0.6, gl_Position.w); gl_Position.z += 0.00004 * gl_Position.w; if (aGru.w < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`
    : `vT = aTela > 7.5 ? aTela - 8.0 : aTela; vP = position; vN = nn; vec3 an = abs(nn); ${cuerpo ? 'vU = vec2(position.x + position.z * 0.8, position.y) * 0.9;' : 'vU = an.y > 0.6 ? vW.xz * 0.17 : an.x > an.z ? vec2(vW.z, vW.y) * 0.34 : vec2(vW.x, vW.y) * 0.34;'}`}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vL; varying vec3 vW; uniform float uR; uniform vec3 uC, uBajo; uniform vec4 uP; ${tinta ? '' : `varying vec2 vU; varying vec3 vN, vP; varying float vT; uniform vec3 uSol, uClaro, uOscuro, uBorde; uniform sampler2D uTrama, uAlt; uniform highp sampler2DShadow uSF, uSV; uniform mat4 uMF, uMV; uniform vec2 uHay; uniform float uExt;
// línea de gubia: u en líneas por metro, a ancho 0..1. El paso se ajusta solo para que siempre queden a unos ocho puntos de pantalla.
float gubia(float u, float a) { float f = max(fwidth(u), 1e-5), e = log2(0.13 / f), l = floor(e), b = e - l; u *= exp2(l); f *= exp2(l); float i = floor(u), d = abs(fract(u) - 0.5) * 2.0, w = a * mix(1.0, mod(i, 2.0) < 0.5 ? 1.0 : 0.0, 1.0 - b); w = mix(w, a, step(4.0, l) * 0.0); return a <= 0.01 ? 0.0 : (1.0 - smoothstep(w - f * 1.6, w + f * 1.6, d)) * step(0.02, w); }
float mira(highp sampler2DShadow m, vec3 q, float b) { return texture(m, vec3(q.xy, q.z - b)); }
float solea(vec3 w) { float r = 1.0; if (uHay.x > 0.5) { vec3 q = (uMF * vec4(w, 1.0)).xyz * 0.5 + 0.5; if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) { ${N.tomas > 1 ? `float e = 1.1 / ${N.sombra}.0; r = (mira(uSF, q + vec3(e, e * 0.4, 0.0), 0.0011) + mira(uSF, q + vec3(-e, -e * 0.4, 0.0), 0.0011) + mira(uSF, q + vec3(e * 0.4, -e, 0.0), 0.0011) + mira(uSF, q + vec3(-e * 0.4, e, 0.0), 0.0011)) * 0.25;` : 'r = mira(uSF, q, 0.0014);'} } }
${N.viva ? `if (uHay.y > 0.5 && r > 0.0) { vec3 q = (uMV * vec4(w, 1.0)).xyz * 0.5 + 0.5; if (q.x > 0.01 && q.x < 0.99 && q.y > 0.01 && q.y < 0.99) r = min(r, mira(uSV, q, ${cuerpo ? '0.006' : '0.002'})); }` : ''} return r; }`}`).replace('#include <opaque_fragment>', tinta ? `
outgoingLight = mix(diffuseColor.rgb, uBajo, smoothstep(-3.0, -26.0, vW.y));
#include <opaque_fragment>` : `
{ vec3 n = normalize(vN), c = diffuseColor.rgb; ${cuerpo ? "if (!gl_FrontFacing) { n = -n; c *= 0.5; }" : ""} vec3 tr = texture2D(uTrama, vU).rgb; float d = dot(n, uSol) * 0.8 + n.y * 0.2; float s = d > -0.05 ? solea(vW + n * 0.09) : 0.0;
float k = smoothstep(0.0, 0.1, d) * s; float al = texture2D(uAlt, vW.xz / (uExt * 2.0) + 0.5).r * 32.0 - 8.0; float ao = clamp((al - vW.y - 0.1) * 0.3, 0.0, 1.0) * ${cuerpo ? '0.35' : '0.62'};
float man = tr.r - 0.5; ${cuerpo ? '' : 'if (n.y > 0.6) { float g1 = texture2D(uTrama, vW.xz * 0.037 + vW.zx * 0.011).r, g2 = texture2D(uTrama, vW.zx * 0.071).r; c = mix(c, c * vec3(0.88, 0.7, 0.66), smoothstep(0.56, 0.6, g1) * 0.55); c = mix(c, c * vec3(1.08, 1.06, 0.94), smoothstep(0.6, 0.63, g2) * 0.7); }'} c *= 1.0 + man * (${cuerpo ? '0.16' : 'n.y > 0.6 ? 0.3 : 0.2'}); ${cuerpo ? '' : 'if (n.y < 0.6) c *= 1.0 - tr.b * 0.13;'}
${cuerpo ? `
if (vT > 0.5) { vec3 vi = normalize(cameraPosition - vW); float de = 1.0 - smoothstep(9.0, 20.0, length(cameraPosition - vW));
if (vT < 1.5) c *= 1.0 + (tr.r - 0.5) * 0.14 - tr.g * 0.03 * de; // paño
else if (vT < 2.5) { c *= 0.9 + tr.r * 0.26; c = mix(c, c * 1.35 + 0.03, smoothstep(0.66, 0.74, texture2D(uTrama, vU * 2.7).r) * 0.55 * de); } // cuero gastado
else if (vT < 3.5) { float m = reflect(-vi, n).y + (tr.r - 0.5) * 0.22; c = mix(c * vec3(0.56, 0.48, 0.6), c * 1.12, smoothstep(-0.12, -0.04, m)); c = mix(c, c * 0.5 + 0.55, smoothstep(0.5, 0.56, m) * (1.0 - smoothstep(0.74, 0.8, m))); } // metal
else if (vT < 4.5) { float h = texture2D(uTrama, vec2((vP.x + vP.z) * 1.7, vP.y * 0.32)).r; c *= 0.72 + smoothstep(0.35, 0.65, h) * 0.42; } // pelo y pluma
else if (vT < 5.5) { vec2 e = vec2((vP.x + vP.z) * 13.0, vP.y * 15.0); e.x += mod(floor(e.y), 2.0) * 0.5; e = fract(e) - vec2(0.5, 0.9); c *= mix(1.0, 0.72 + 0.4 * smoothstep(0.62, 0.5, length(e)), de); } // escama
else if (vT < 6.5) c *= 1.08 - texture2D(uTrama, vec2((vP.x + vP.z) * 2.2, vP.y * 0.9)).b * 0.42; // madera
else { c *= 0.75 + 0.4 * abs(n.y); c += smoothstep(0.88, 0.9, dot(n, normalize(vi + uSol + vec3(0.0, 0.35, 0.0)))) * 0.7; } } // vidrio y glaseado
float som = max(1.0 - k, ao), pen = (1.0 - smoothstep(0.0, 0.62, d)) * step(0.0, d); vec3 cl = c * uClaro * (1.0 + 0.1 * smoothstep(0.55, 0.62, d) * s), os = c * uOscuro * mix(0.74, 0.6, ao);
float u = abs(n.y) > 0.8 ? length(vP.xz) : vP.y + n.x * n.x * 0.12 + (tr.r - 0.5) * 0.028; // las líneas envuelven la forma
float cn = gubia(u, pen * 0.62 * s), cb = gubia(u + 0.013, 0.34 * smoothstep(-0.75, -0.05, d) * (1.0 - k)); vec3 o = mix(cl, os, max(smoothstep(0.0, 1.0, som), cn * 0.85)); o = mix(o, mix(c * uClaro, uBorde * c, 0.35) * 0.92, cb * 0.62 * som); vec3 li = o / max(c, vec3(0.001));` : `
float som = max(1.0 - k, ao); vec3 li = mix(uClaro, uOscuro, smoothstep(0.0, 1.0, som)) * (1.0 - ao * 0.42) * (1.0 + 0.12 * smoothstep(0.55, 0.62, d) * s); vec3 o = c * li;
float ds = length(vW - cameraPosition), ce = smoothstep(46.0, 16.0, ds), u = n.y > 0.6 ? dot(vW.xz, vec2(0.8, 0.6)) : vW.y * 0.72 + (vW.x + vW.z) * 0.4, an = smoothstep(0.3, 0.95, som) * (0.3 + tr.r * 0.34); u += man * 0.09;
o = mix(o, o * vec3(0.5, 0.38, 0.64), gubia(u, an) * 0.62 * ce); // sombra tallada
float lej = smoothstep(80.0, 30.0, ds), br = smoothstep(0.42, 0.62, texture2D(uTrama, vU * 0.9 + 0.3).r); // vetas que no llenan: el buril entra y sale
if (n.y > 0.6) { float w = smoothstep(0.52, 0.66, texture2D(uTrama, vW.xz * 0.043 + 0.4).r); float r = vW.z * 0.9 + sin(vW.x * 0.55) * 0.5 + man * 0.35; o = mix(o, o * vec3(0.8, 0.62, 0.66), gubia(r, 0.17 * w * br) * k * lej * 0.75); o = mix(o, o * 1.12 + 0.03, gubia(r + 0.09, 0.12 * w * br) * k * lej * 0.6); }
else { float tono = 1.0 - smoothstep(-0.1, 0.62, d); o = mix(o, o * vec3(0.56, 0.42, 0.66), gubia(u, (0.12 + tono * 0.34) * (0.35 + br * 0.65)) * k * lej * 0.55); o = mix(o, c * uClaro * 0.86, gubia(u + 0.11, 0.24 * br * (1.0 - k)) * (1.0 - ao) * lej * 0.4); }`}
${cuerpo ? 'float ri = pow(1.0 - max(0.0, dot(n, normalize(cameraPosition - vW))), 3.0); o += uBorde * smoothstep(0.35, 0.6, ri) * (0.16 + 0.34 * k);' : ''}
outgoingLight = mix(o, c * 1.12, vL); outgoingLight = mix(outgoingLight, vec3(1.0, 0.95, 0.85), uP.z); outgoingLight = mix(outgoingLight, uBajo, smoothstep(-3.0, -26.0, vW.y) * 0.9);
float g = smoothstep(uR - 0.25, uR + 0.25, length(vW.xz - uC.xz) + sin(vW.x * 2.1 + vW.z * 1.7) * 0.35); outgoingLight = mix(outgoingLight, vec3(0.1 + dot(outgoingLight, vec3(0.3, 0.59, 0.11)) * 0.62), g); }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `cartel${cuerpo ? 1 : 0}${tinta ? 1 : 0}${nivel}`; if (!tinta && !a) m.contorno = () => m.cont ??= pinta({ cuerpo, tinta: true, uP }); return m;
}
const comunes = new Map(); export const comun = (a = 0) => { const k = nivel + ':' + a; if (!comunes.has(k)) comunes.set(k, pinta({ a })); return comunes.get(k); };
/** Cuerpo compartido para quien solo adorna: vecinos y Don Nadie. */
export const comunCuerpo = () => { const k = 'c' + nivel; if (!comunes.has(k)) comunes.set(k, pinta({ cuerpo: true })); return comunes.get(k); };

/** Junta una o más obras en una geometría compacta. Con `vuelta`, repite cada una girada media vuelta. `gru`: agrega normales suaves para el contorno. */
export function funde(obras, gru = false) {
  let n = 0; const l = obras.flatMap(([o, v]) => [[o.s, 0, v], [o.l, 1, v]]).filter(([b]) => b.p.length); for (const [b] of l) n += b.p.length / 3;
  const P = new Float32Array(n * 3), N = new Int8Array(n * 3), C = new Uint16Array(n * 3), L = new Uint8Array(n), W = new Uint8Array(n), Te = new Uint8Array(n), G = gru ? new Int8Array(n * 4) : null, S = gru ? new Map() : null; let i = 0;
  for (const [b, lu, v] of l) { const s = v ? -1 : 1; for (let k = 0; k < b.p.length; k += 3, i++) { const x = P[i * 3] = b.p[k] * s, y = P[i * 3 + 1] = b.p[k + 1], z = P[i * 3 + 2] = b.p[k + 2] * s, a = b.n[k] * s, e = b.n[k + 1], f = b.n[k + 2] * s; N[i * 3] = a * 127; N[i * 3 + 1] = e * 127; N[i * 3 + 2] = f * 127; for (let q = 0; q < 3; q++) C[i * 3 + q] = Math.min(1, b.c[k + q]) * 65535; L[i] = lu * 255; W[i] = (b.v[k / 3] ?? 0) * 255; Te[i] = b.m[k / 3] ?? 0; if (gru) { G[i * 4 + 3] = b.t[k / 3] && !lu ? 127 : 0; const h = Math.round(x * 500) * 73856093 ^ Math.round(y * 500) * 19349663 ^ Math.round(z * 500) * 83492791; let q = S.get(h); if (!q) S.set(h, q = [0, 0, 0, []]); q[0] += a; q[1] += e; q[2] += f; q[3].push(i); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); g.setAttribute('aLuz', new THREE.BufferAttribute(L, 1, true)); g.setAttribute('aViento', new THREE.BufferAttribute(W, 1, true)); g.setAttribute('aTela', new THREE.BufferAttribute(Te, 1));
  if (gru) { for (const [x, y, z, l] of S.values()) { const d = Math.hypot(x, y, z) || 1; for (const i of l) { G[i * 4] = x / d * 127; G[i * 4 + 1] = y / d * 127; G[i * 4 + 2] = z / d * 127; } } g.setAttribute('aGru', new THREE.BufferAttribute(G, 4, true)); } return g;
}
export function malla(obras, mat = comun(), { fija = false } = {}) {
  const l = Array.isArray(obras) ? obras : [[obras, false]], n = l.reduce((a, [o]) => a + o.s.p.length / 3, 0), con = !!mat.contorno && (fija ? NIVELES[nivel].tinta : n > 200), m = new THREE.Mesh(funde(l, con), mat); if (con) { const t = new THREE.Mesh(m.geometry, mat.contorno()); t.esTinta = true; m.add(t); } return m;
}
export function conFabrica(mat, f) { const antes = Obra.fabrica, fino = Obra.fino; Obra.fabrica = (o) => malla(o, mat ?? comun()); Obra.fino = mat ? [1.25, 1.7, 2][nivel] : 1; try { return f(); } finally { Obra.fabrica = antes; Obra.fino = fino; } }

/** Hornea el lugar: profundidad vista desde el sol y altura vista desde arriba (difuminada: de ahí salen los rincones oscuros). */
export function creaHorno(r) {
  const N = NIVELES[nivel], blanco = (n) => { const t = new THREE.WebGLRenderTarget(n, n, { depthTexture: new THREE.DepthTexture(n, n, THREE.UnsignedIntType) }); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.LinearFilter; return t; }, fijo = blanco(N.sombra), viva = N.viva ? blanco(N.viva) : null, arriba = new THREE.WebGLRenderTarget(256, 256), cF = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200), cV = new THREE.OrthographicCamera(-13, 13, 13, -13, 1, 90), cA = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 80), solo = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }), alto = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float y; void main(){ vec4 q = modelMatrix * vec4(position, 1.0); y = q.y; gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: 'varying float y; void main(){ gl_FragColor = vec4(vec3((y + 8.0) / 32.0), 1.0); }' }); let alt = null; cV.layers.set(1);
  const pinta = (t, o, c) => { const a = r.getRenderTarget(); r.setRenderTarget(t); r.clear(); r.render(o, c); r.setRenderTarget(a); };
  return {
    fija(m, ext) {
      luz.uExt.value = ext; const t = m.children.filter(q => q.esTinta), ma = m.material; for (const q of t) q.visible = false; m.material = solo; Object.assign(cF, { left: -ext, right: ext, top: ext, bottom: -ext, far: ext * 2 + 90 }); cF.position.copy(SOL).multiplyScalar(ext + 40); cF.lookAt(0, 0, 0); cF.updateProjectionMatrix(); cF.updateMatrixWorld(); pinta(fijo, m, cF); luz.uSF.value = fijo.depthTexture; luz.uMF.value.multiplyMatrices(cF.projectionMatrix, cF.matrixWorldInverse); luz.uHay.value.x = 1;
      m.material = alto; Object.assign(cA, { left: -ext, right: ext, top: ext, bottom: -ext }); cA.position.set(0, 40, 0); cA.up.set(0, 0, -1); cA.lookAt(0, 0, 0); cA.updateProjectionMatrix(); cA.updateMatrixWorld(); const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(); r.setClearColor(0, 1); pinta(arriba, m, cA); r.setClearColor(cc, ca); m.material = ma; for (const q of t) q.visible = true;
      const n = 256, px = new Uint8Array(n * n * 4); r.readRenderTargetPixels(arriba, 0, 0, n, n, px); let a = new Float32Array(n * n), b = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) a[(n - 1 - y) * n + x] = px[(y * n + x) * 4]; const R = Math.max(1, Math.round(1.1 / (ext * 2 / n))); for (let v = 0; v < 2; v++) for (const [dx, dy] of [[1, 0], [0, 1]]) { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let q = 0; for (let k = -R; k <= R; k++) q += a[Math.max(0, Math.min(n - 1, y + dy * k)) * n + Math.max(0, Math.min(n - 1, x + dx * k))]; b[y * n + x] = q / (2 * R + 1); } [a, b] = [b, a]; }
      alt?.dispose(); alt = new THREE.DataTexture(Uint8Array.from(a), n, n, THREE.RedFormat); alt.magFilter = alt.minFilter = THREE.LinearFilter; alt.needsUpdate = true; luz.uAlt.value = alt;
    },
    viva(es, p) { if (!viva) return; cV.position.copy(SOL).multiplyScalar(40).add(p); cV.lookAt(p.x, p.y, p.z); cV.updateMatrixWorld(); const h = luz.uHay.value.y; luz.uHay.value.y = 0; es.overrideMaterial = solo; const f = es.fog; es.fog = null; luz.uSV.value = vacia; pinta(viva, es, cV); es.fog = f; es.overrideMaterial = null; luz.uSV.value = viva.depthTexture; luz.uMV.value.multiplyMatrices(cV.projectionMatrix, cV.matrixWorldInverse); luz.uHay.value.y = 1; return h; },
    tira() { fijo.dispose(); viva?.dispose(); arriba.dispose(); alt?.dispose(); luz.uSF.value = luz.uSV.value = vacia; luz.uAlt.value = llano; luz.uHay.value.set(0, 0); },
  };
}

/** Cielo de cartel: rayos de sol, nubes a pincel, mesetas a lo lejos y, de noche, luna y estrellas. Una esfera, un solo dibujo. */
export function cielo() {
  const u = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, d: { value: new THREE.Color() }, f: { value: new THREE.Color() }, n: { value: 0 }, g: { value: 0 }, s: { value: SOL }, t: luz.uT, m: luz.uTrama };
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 14), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, vertexShader: 'varying vec3 v; void main(){ v = position / 300.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform vec3 a, b, c, d, f, s; uniform float n, g, t; uniform sampler2D m; varying vec3 v;
float mesa(float x, float k){ float r = 0.0; for (int i = 0; i < 2; i++) { float q = float(i), u = x * k * (1.0 + q * 0.6) + q * 3.7, c = floor(u), f = abs(fract(u) - 0.5), h = fract(sin((mod(c, 97.0) + q * 7.0) * 12.98) * 4375.5), w = 0.16 + fract(h * 7.3) * 0.2; r = max(r, step(0.35, h) * h * (0.62 * smoothstep(w + 0.035, w, f) + 0.34 * smoothstep(w + 0.24, w, f))); } return r + texture2D(m, vec2(x * 9.0, 0.3)).r * 0.05; }
void main(){ vec3 w = normalize(v); float an = atan(w.z, w.x) / 6.2832, h = w.y; vec2 uv = vec2(an * 6.0, h * 2.2); float br = texture2D(m, uv + vec2(t * 0.0016, 0.0)).r;
float q = h + (br - 0.5) * 0.07; vec3 k = mix(d, c, smoothstep(0.0, 0.13, q)); k = mix(k, b, smoothstep(0.1, 0.42, q)); k = mix(k, a, smoothstep(0.38, 0.95, q));
vec3 ls = normalize(vec3(s.x, 0.34, s.z)), lx = normalize(cross(ls, vec3(0.0, 1.0, 0.0))), ly = cross(lx, ls); float e = dot(w, ls); vec2 p = vec2(dot(w, lx), dot(w, ly)); float ra = atan(p.y, p.x); float rayo = smoothstep(0.42, 0.58, abs(fract(ra * 2.8648 + t * 0.006) - 0.5) * 2.0);
k = mix(k, mix(k, d, 0.62), rayo * smoothstep(0.05, 0.9, e) * (1.0 - n * 0.75) * smoothstep(-0.05, 0.1, h)); float dis = acos(clamp(e, -1.0, 1.0)); vec3 so = mix(vec3(1.0, 0.95, 0.72), vec3(0.93, 0.95, 1.0), n); k += so * 0.3 * exp(-dis * 5.0); k = mix(k, so, smoothstep(0.128, 0.122, dis)); k = mix(k, so * 0.86, n * smoothstep(0.03, 0.026, length(p - vec2(0.045, 0.02)))); k = mix(k, f, smoothstep(0.006, 0.003, abs(dis - 0.142)) * 0.5);
float nu = texture2D(m, vec2(an * 5.0 + t * 0.0009, h * 3.4 + 0.2)).r * 0.65 + texture2D(m, vec2(an * 11.0 - t * 0.0012, h * 7.0)).r * 0.35, fr = smoothstep(0.02, 0.12, h) * smoothstep(0.62, 0.2, h); float cu = smoothstep(0.56, 0.6, nu) * fr; k = mix(k, mix(d, vec3(1.0), 0.35 * (1.0 - n)), cu * 0.8); float bj = texture2D(m, vec2(an * 5.0 + t * 0.0009, h * 3.4 + 0.17)).r, ln = h * 105.0 + sin(an * 60.0) * 0.5 + br * 2.0, lw = clamp((bj - 0.5) * 2.6, 0.0, 0.8); k = mix(k, mix(c, f, 0.42), cu * (1.0 - smoothstep(lw - 0.12, lw + 0.12, abs(fract(ln) - 0.5) * 2.0)) * step(0.03, lw) * 0.6); // nubes talladas
for (int i = 0; i < 2; i++) { float j = float(i), al = 0.015 + (1.0 - j) * 0.055 + mesa(an + 0.5 + j * 0.31, 9.0 + j * 7.0) * (0.17 - j * 0.07); k = mix(k, mix(mix(c, f, 0.42 + j * 0.25), d, smoothstep(al, -0.06, h) * 0.85), smoothstep(al + 0.002, al - 0.002, h)); }
k = mix(k, mix(d, vec3(1.0), 0.15), smoothstep(0.02, -0.05, h)); k = mix(k, mix(d, f, 0.3), smoothstep(-0.15, -0.8, h));
vec3 z = floor(w * 190.0); float r = fract(sin(dot(z, vec3(12.98, 78.23, 37.7))) * 43758.5); k += n * step(0.9985, r) * step(0.1, h) * (0.6 + 0.4 * sin(t * 2.0 + r * 900.0)); k = mix(k, vec3(dot(k, vec3(0.3, 0.59, 0.11))), g); gl_FragColor = vec4(k, 1.0);
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = -10; m.pon = (l) => { u.a.value.set(l[0]); u.b.value.set(l[1]); u.c.value.set(l[2]); u.d.value.set(l[3]); u.f.value.set(l[4]); u.n.value = deNoche(l) ? 1 : 0; }; m.gris = (x) => { u.g.value = x; }; return m;
}

/** Revelado de Lujo: resplandor, contraste, viñeta y grano. Tres pasadas chicas y una entera. */
export function creaRevelado(r) {
  const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))), cam = new THREE.Camera(), T = (s) => new THREE.WebGLRenderTarget(4, 4, { samples: s, type: THREE.HalfFloatType }), a = T(4), b = T(0), c = T(0), mat = (u, f) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `varying vec2 u; ${f}` }); tri.frustumCulled = false;
  const br = mat({ m: { value: null } }, 'uniform sampler2D m; void main(){ vec3 c = texture2D(m, u).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.0, 1.4, l), 1.0); }'), de = mat({ m: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D m; uniform vec2 d; void main(){ vec3 c = texture2D(m, u).rgb * 0.227; for (int i = 1; i < 5; i++) { float k = float(i); c += (texture2D(m, u + d * k * 1.4).rgb + texture2D(m, u - d * k * 1.4).rgb) * (0.21 - k * 0.04); } gl_FragColor = vec4(c, 1.0); }'), fi = mat({ m: { value: null }, b: { value: null }, t: luz.uT }, `uniform sampler2D m, b; uniform float t; void main(){ vec3 c = texture2D(m, u).rgb + texture2D(b, u).rgb * 0.4; float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.1); c = mix(c, c * c * (3.0 - 2.0 * min(c, 1.0)), 0.22); vec2 q = u - 0.5; c *= mix(vec3(1.0), vec3(0.55, 0.4, 0.62), smoothstep(0.32, 0.86, length(q)) * 0.75); c *= 1.0 + (fract(sin(dot(u + fract(t), vec2(12.98, 78.23))) * 43758.5) - 0.5) * 0.07; gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}`), pasa = (m, t) => { tri.material = m; r.setRenderTarget(t); r.render(tri, cam); };
  return { mide(w, h) { a.setSize(w, h); b.setSize(w >> 2, h >> 2); c.setSize(w >> 2, h >> 2); }, pinta(es, ca) { r.setRenderTarget(a); r.render(es, ca); br.uniforms.m.value = a.texture; pasa(br, b); for (let i = 0; i < 2; i++) { de.uniforms.m.value = b.texture; de.uniforms.d.value.set((1 + i) / b.width, 0); pasa(de, c); de.uniforms.m.value = c.texture; de.uniforms.d.value.set(0, (1 + i) / b.height); pasa(de, b); } fi.uniforms.m.value = a.texture; fi.uniforms.b.value = b.texture; pasa(fi, null); }, tira() { a.dispose(); b.dispose(); c.dispose(); } };
}
