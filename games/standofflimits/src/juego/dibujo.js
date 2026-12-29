// El dibujo barato. Un material para todo: la luz se calcula por vértice y se escalona en el píxel; sin texturas, sin postproceso.
// Niveles: 0 boceto (sin sombra de sol, menos papelitos), 1 libro (lo normal), 2 lujo (sombra de sol de verdad).
import * as THREE from 'three';
import { Obra, verdad } from '../libro/piezas.js';

export const NIVELES = [{ id: 'boceto', nombre: 'Boceto', dpr: 1, papel: 60, nubes: 5, aa: false }, { id: 'libro', nombre: 'Libro', dpr: 1.5, papel: 160, nubes: 9, aa: true }, { id: 'lujo', nombre: 'Lujo', dpr: 2, papel: 260, nubes: 14, aa: true, sombra: true }];
export const SOL = new THREE.Vector3(0.5, 0.78, 0.38).normalize();
export const luz = { uSol: { value: SOL }, uClaro: { value: new THREE.Color(1.06, 1.0, 0.92) }, uOscuro: { value: new THREE.Color(0.6, 0.52, 0.82) } };
let nivel = 1; export const ponNivel = (n) => { nivel = n; }; export const elNivel = () => nivel;

/** cuerpo: lleva piernas que caminan y destello de golpe (uniformes propios: uP = fase, amplitud, destello, encoge). */
export function pinta({ cuerpo = false, a = 0 } = {}) {
  const som = NIVELES[nivel].sombra && !a, m = new (som ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial)({ vertexColors: true, side: THREE.DoubleSide, transparent: !!a, opacity: a || 1, depthWrite: !a }), uP = { value: new THREE.Vector4() }; m.uP = uP;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, luz, { uR: verdad.uR, uC: verdad.uC, uP });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float aLuz; varying float vD; varying float vL; varying vec3 vW; uniform vec3 uSol; uniform vec4 uP;`).replace('#include <begin_vertex>', `#include <begin_vertex>
${cuerpo ? 'if (transformed.y < 0.55) { float lado = transformed.x > 0.0 ? 0.0 : 3.1416, k = (0.55 - transformed.y) / 0.55 * uP.y; transformed.z += sin(uP.x + lado) * k * 0.42; transformed.y += max(0.0, cos(uP.x + lado)) * k * 0.2; }' : ''}`).replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 q = vec4(transformed, 1.0); vec3 nn = normal;
#ifdef USE_INSTANCING
q = instanceMatrix * q; nn = mat3(instanceMatrix) * nn;
#endif
vW = (modelMatrix * q).xyz; nn = normalize(mat3(modelMatrix) * nn); vD = dot(nn, uSol) * 0.8 + nn.y * 0.2; vL = aLuz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>').replace('#include <common>', '#include <common>\nvarying float vD; varying float vL; varying vec3 vW; uniform float uR; uniform vec3 uC, uClaro, uOscuro; uniform vec4 uP;').replace('#include <opaque_fragment>', `
{ float d = vD${som ? ' * mix(0.0, 1.0, getShadowMask())' : ''}; float k = smoothstep(-0.02, 0.06, d) * 0.72 + smoothstep(0.48, 0.56, d) * 0.28;
vec3 c = diffuseColor.rgb; outgoingLight = mix(c * mix(uOscuro, uClaro, k), c * 1.06, vL); outgoingLight = mix(outgoingLight, vec3(1.0, 0.95, 0.85), uP.z);
float g = smoothstep(uR - 0.25, uR + 0.25, length(vW.xz - uC.xz) + sin(vW.x * 2.1 + vW.z * 1.7) * 0.35); outgoingLight = mix(outgoingLight, vec3(0.1 + dot(outgoingLight, vec3(0.3, 0.59, 0.11)) * 0.62), g); }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `sol${cuerpo ? 1 : 0}${som ? 1 : 0}`; return m;
}
const comunes = new Map(); export const comun = (a = 0) => { const k = nivel + ':' + a; if (!comunes.has(k)) comunes.set(k, pinta({ a })); return comunes.get(k); };

/** Junta una o más obras en una geometría compacta. Con `vuelta`, repite cada una girada media vuelta (el otro lado de la calle). */
export function funde(obras) {
  let n = 0; const l = obras.flatMap(([o, v]) => [[o.s, 0, v], [o.l, 1, v]]).filter(([b]) => b.p.length); for (const [b] of l) n += b.p.length / 3;
  const P = new Float32Array(n * 3), N = new Int8Array(n * 3), C = new Uint16Array(n * 3), L = new Uint8Array(n); let i = 0;
  for (const [b, lu, v] of l) { const s = v ? -1 : 1; for (let k = 0; k < b.p.length; k += 3, i++) { P[i * 3] = b.p[k] * s; P[i * 3 + 1] = b.p[k + 1]; P[i * 3 + 2] = b.p[k + 2] * s; N[i * 3] = b.n[k] * s * 127; N[i * 3 + 1] = b.n[k + 1] * 127; N[i * 3 + 2] = b.n[k + 2] * s * 127; for (let q = 0; q < 3; q++) C[i * 3 + q] = Math.min(1, b.c[k + q]) * 65535; L[i] = lu * 255; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); g.setAttribute('aLuz', new THREE.BufferAttribute(L, 1, true)); return g;
}
export function malla(obras, mat = comun(), sombra = true) { const m = new THREE.Mesh(funde(Array.isArray(obras) ? obras : [[obras, false]]), mat); m.castShadow = m.receiveShadow = sombra; return m; }
export function conFabrica(mat, f) { const antes = Obra.fabrica; Obra.fabrica = (o, sombra) => malla(o, mat ?? comun(), sombra); try { return f(); } finally { Obra.fabrica = antes; } }

export const deNoche = (l) => { const n = parseInt(l[0].slice(1), 16); return (n >> 16) + (n >> 8 & 255) + (n & 255) < 200; };
/** Cielo de papel: cinco colores, sol y estrellas si es de noche. Una esfera, un solo dibujo. */
export function cielo() {
  const u = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, d: { value: new THREE.Color() }, n: { value: 0 }, g: { value: 0 }, s: { value: SOL } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 14), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 v; void main(){ v = position / 300.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform vec3 a, b, c, d, s; uniform float n, g; varying vec3 v;
void main(){ float h = v.y + sin(v.x * 9.0 + v.z * 5.0) * 0.006; float q = floor(clamp(h * 1.25 + 0.1, 0.0, 1.0) * 9.0) / 9.0; vec3 k = mix(d, c, smoothstep(0.0, 0.12, q)); k = mix(k, b, smoothstep(0.12, 0.4, q)); k = mix(k, a, smoothstep(0.4, 0.95, q)); k = mix(k, mix(d, a, 0.35), smoothstep(-0.02, -0.5, h));
float e = dot(normalize(v), s); k = mix(k, vec3(1.0, 0.96, 0.8), step(0.991, e)); k += step(0.984, e) * 0.08;
vec3 p = floor(normalize(v) * 210.0); float r = fract(sin(dot(p, vec3(12.98, 78.23, 37.7))) * 43758.5); k += n * step(0.9992, r) * step(0.05, v.y); k = mix(k, vec3(dot(k, vec3(0.3, 0.59, 0.11))), g); gl_FragColor = vec4(k, 1.0); #include <colorspace_fragment>
}`.replace('; #include', ';\n#include') })); m.frustumCulled = false; m.renderOrder = -10; m.pon = (l) => { u.a.value.set(l[0]); u.b.value.set(l[1]); u.c.value.set(l[2]); u.d.value.set(l[3]); u.n.value = deNoche(l) ? 0.9 : 0; }; m.gris = (x) => { u.g.value = x; }; return m;
}
