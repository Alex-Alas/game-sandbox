// La sala del estilo «pintado»: una maqueta de piedra GORDA flotando en el azul marino. Todo lo estático se funde en pocas mallas
// (losa + muros + cornisas en una, pilares en otra, puertas y estandartes en otra) con la oclusión ambiental horneada en el color
// de vértice; el piso es UNA malla con dos capas pintadas (losas de bajo contraste + una capa de musgo, sombras y grietas pegadas
// a las paredes). Las antorchas son 3 luces ámbar SIN sombra en las paredes de atrás (los charcos) más llamas de sprite.
import * as THREE from 'three';
import { W, H, PILLARS } from '../../sim/arena.ts';
import type { View } from '../../render.ts';
import { Malla, bloque, type FnColor, type Rect } from './malla.ts';
import { texPiso, texPiedra, texPiso2, texProps, texLlama, celdaRect, CELDAS_LISAS, CELDAS_MUSGO_BAJO, CELDA_MUSGO_ALTO, CELDA_OSCURA, CELDAS_CORNISA, PROP, propRect } from './tex.ts';
import { rampa } from './mat.ts';
import { rng, smooth, esBarato, type Rgb } from './util.ts';

// Las tres antorchas (las únicas luces puntuales): contra las paredes de atrás, nunca en el centro de la sala
export const ANTORCHAS = [
  { x: 4, z: 0.12, lado: 'n' }, { x: 20, z: 0.12, lado: 'n' }, { x: 0.12, z: 8, lado: 'o' },
] as const;
export let LUCES: THREE.PointLight[] = [];
export const setLuces = (l: THREE.PointLight[]) => { LUCES = l; };

// Oclusión horneada de la piedra de la sala: más oscura al pie, bajo las cornisas y en los rincones, con corrimiento frío
const aoSala: FnColor = (x, y, z, _nx, ny) => {
  let a = (0.64 + 0.36 * smooth(0, 1.15, y)) * (0.84 + 0.16 * smooth(-1, 0.4, ny));
  a *= 1 - 0.16 * smooth(2.05, 1.7, y) * (y < 2.05 ? 1 : 0);                       // bajo la cornisa
  const rin = Math.min(Math.max(x, 0), Math.max(z, 0));                            // el rincón del fondo (norte-oeste)
  if (x < 2 && z < 2) a *= 0.86 + 0.14 * smooth(0, 1.6, rin);
  return [a * 0.97, a * 0.985, Math.min(1, a * 1.045)];
};
// Los pilares: igual, pero cada hilada se oscurece un poco al pie (resalta el apilado) y toda la piedra sube desde el suelo
const aoPilar: FnColor = (x, y, z, nx, ny, nz) => { const c = aoSala(x + 5, y, z + 5, nx, ny, nz), k = 0.9 + 0.1 * smooth(0, 0.6, y % 0.66); return [c[0] * k, c[1] * k, c[2] * k]; };

const unif = (R: () => number, a: number, b: number) => a + (b - a) * R();

// Una hilera de bloques gordos a lo largo de un muro (`a` = eje del muro). Las caras escondidas de la cámara no se generan.
function hilera(M: Malla, R: () => number, a: 'x' | 'z', s0: number, s1: number, c0: number, grosor: number, y0: number, alto: number, tipo: 'pie' | 'cuerpo' | 'cornisa', vuelo = 0, rad = 0.2) {
  let s = s0;
  while (s < s1 - 0.01) {
    let e = s + unif(R, 1.2, 2.0);
    if (s1 - e < 0.8) e = s1;
    const len = e - s;
    const r = R();
    const celda = tipo === 'cornisa' ? CELDAS_CORNISA[R() * 2 | 0]
      : tipo === 'pie' ? (r < 0.28 ? CELDA_OSCURA : r < 0.5 ? CELDAS_MUSGO_BAJO[R() * 2 | 0] : CELDAS_LISAS[R() * CELDAS_LISAS.length | 0])
      : (r < 0.07 ? CELDA_MUSGO_ALTO : CELDAS_LISAS[R() * CELDAS_LISAS.length | 0]);
    const d = grosor + vuelo, cc = c0 + vuelo / 2;
    const base = { y: y0 + alto / 2, h: alto, r: Math.min(rad, alto * 0.4), k: 1, uv: celdaRect(celda), flipU: R() < 0.5, color: aoSala, caras: 'XYZ' };
    if (a === 'x') bloque(M, { ...base, x: (s + e) / 2, z: cc, w: len, d });
    else bloque(M, { ...base, z: (s + e) / 2, x: cc, d: len, w: d });
    s = e;
  }
}

// Una columna apilada de bloques (pilar): ocupa EXACTAMENTE la caja de colisión; solo la cornisa de arriba sobresale
function pilar(M: Malla, R: () => number, b: { x0: number, y0: number, x1: number, y1: number }) {
  const cx = (b.x0 + b.x1) / 2, cz = (b.y0 + b.y1) / 2, w = b.x1 - b.x0, d = b.y1 - b.y0;
  const mk = (y0: number, alto: number, vuelo: number, celda: number, r: number) =>
    bloque(M, { x: cx, z: cz, w: w + vuelo, d: d + vuelo, y: y0 + alto / 2, h: alto, r, k: 1, uv: celdaRect(celda), flipU: R() < 0.5, color: aoPilar, caras: 'XYZ' });
  mk(0, 0.5, 0, CELDA_OSCURA, 0.2);                        // zócalo oscuro
  let y = 0.5;
  for (let i = 0; i < 3; i++) { mk(y, 0.66, 0, CELDAS_LISAS[R() * CELDAS_LISAS.length | 0], 0.17); y += 0.66; }
  mk(y, 0.3, 0.26, CELDAS_CORNISA[R() * 2 | 0], 0.12);    // capitel
}

export function salaPintada(v: View): { update(t: number, dt: number): void } {
  const R = rng(7), movil = esBarato();
  const piedraTex = texPiedra(), propsTex = texProps(), llamaTex = texLlama(), ramp = rampa();

  // ───── Piso: una malla, dos capas pintadas ─────
  const pisoTex = texPiso(); pisoTex.repeat.set(W / 4, H / 4);
  const piso2 = texPiso2();
  const pisoMat = new THREE.MeshToonMaterial({ map: pisoTex, gradientMap: ramp });
  // Los charcos de luz pintados: cinco elipses (x, z, rx, rz) pegadas a las paredes del fondo y a las velas; suman un tono ámbar
  // apagado con borde blando. Así el charco se ve aunque la luz real (que ilumina muros y piezas) quede corta en el piso.
  const pozos = [
    ...ANTORCHAS.map(t => t.lado === 'n' ? new THREE.Vector4(t.x, 1.0, 3.3, 2.5) : new THREE.Vector4(1.0, t.z, 2.5, 3.3)),
    new THREE.Vector4(22.6, 1.4, 1.5, 1.2), new THREE.Vector4(1.4, 14.5, 1.2, 1.5),
  ];
  pisoMat.onBeforeCompile = sh => {
    sh.uniforms.capa = { value: piso2 }, sh.uniforms.pozos = { value: pozos };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCapa;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vCapa = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCapa;\nuniform sampler2D capa;\nuniform vec4 pozos[5];')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec4 c2 = texture2D(capa, vCapa); diffuseColor.rgb = mix(diffuseColor.rgb, c2.rgb, c2.a);
        float pk = 0.0;
        { vec2 wp = vec2(vCapa.x * ${W}.0, (1.0 - vCapa.y) * ${H}.0);
          for (int i = 0; i < 5; i++) { vec2 d = (wp - pozos[i].xy) / pozos[i].zw; float q = clamp(1.0 - dot(d, d), 0.0, 1.0); pk += q * q * (1.5 - 0.5 * q); } }
        pk = min(pk, 1.0);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, 0.62, 0.3) * 0.2 * pk;');
  };
  pisoMat.customProgramCacheKey = () => 'pintado-piso';
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), pisoMat);
  piso.position.set(W / 2, 0, H / 2), piso.receiveShadow = true;
  v.root.add(piso);

  // ───── Piedra: losa + muros + cornisas (una sola malla) ─────
  const M = new Malla();
  // La losa de abajo: dos hiladas oscuras (solo las caras que mira la cámara: sur y este), tope a −0,02 para no pelearse con el piso
  hilera(M, R, 'x', -0.5, W + 0.5, H, 1.0, -1.42, 0.7, 'pie', 0, 0.26);
  hilera(M, R, 'x', -0.5, W + 0.5, H, 1.0, -0.72, 0.7, 'cuerpo', 0, 0.26);
  hilera(M, R, 'z', -0.5, H, W, 1.0, -1.42, 0.7, 'pie', 0, 0.26);
  hilera(M, R, 'z', -0.5, H, W, 1.0, -0.72, 0.7, 'cuerpo', 0, 0.26);
  // Atrás (norte y oeste): altos; 3 hiladas + cornisa; el zócalo sobresale un poco hacia adentro (como un escalón)
  for (const [i, y0] of [0, 0.72, 1.44].entries()) {
    hilera(M, R, 'x', -0.5, W + 0.5, -0.25, 0.5, y0, 0.72, i === 0 ? 'pie' : 'cuerpo');
    hilera(M, R, 'z', 0, H, -0.25, 0.5, y0, 0.72, i === 0 ? 'pie' : 'cuerpo');
  }
  hilera(M, R, 'x', -0.5, W + 0.5, -0.25, 0.5, 2.16, 0.34, 'cornisa', 0.16, 0.14);
  hilera(M, R, 'z', 0, H, -0.25, 0.5, 2.16, 0.34, 'cornisa', 0.16, 0.14);
  // Adelante (sur y este): bajos y gordos (parapeto de 0,42 m: no tapan la sala)
  hilera(M, R, 'x', 0, W + 0.5, H + 0.25, 0.5, 0, 0.42, 'cuerpo', 0, 0.17);
  hilera(M, R, 'z', 0, H, W + 0.25, 0.5, 0, 0.42, 'cuerpo', 0, 0.17);
  // el zócalo de los muros del fondo: una piedra baja y ancha pegada al pie
  hilera(M, R, 'x', 0.3, W - 0.2, 0.12, 0.24, 0, 0.18, 'pie', 0, 0.09);
  hilera(M, R, 'z', 0.5, H - 0.3, 0.12, 0.24, 0, 0.18, 'pie', 0, 0.09);

  const matPiedra = new THREE.MeshToonMaterial({ map: piedraTex, gradientMap: ramp, vertexColors: true });

  // ───── Pilares (aparte: la vitrina del elenco los esconde con userData.pilar) ─────
  const P = new Malla();
  for (const b of PILLARS) pilar(P, R, b);
  const pilares = new THREE.Mesh(P.geometria(), matPiedra);
  pilares.castShadow = pilares.receiveShadow = true, pilares.userData.pilar = true;
  v.root.add(pilares);

  // ───── Puertas, estandartes, placa, cajas y soportes de antorcha (atlas de props, con luz) y ventanas (sin luz: brillan solas) ─────
  const Q = new Malla(), G = new Malla();
  const BL: Rgb = [1, 1, 1], tint = (k: number): Rgb => [k, k * 0.99, k * 1.03];
  // N: pared de arriba a la izquierda (mira +z, rot = 0). O: la de la izquierda (mira +x, rot = π/2)
  const N = (m: Malla, x: number, y: number, w: number, h: number, r: readonly number[], c = BL) => m.quad(x, y, 0.035, w, h, 0, propRect(r), c);
  const O = (m: Malla, z: number, y: number, w: number, h: number, r: readonly number[], c = BL) => m.quad(0.035, y, z, w, h, Math.PI / 2, propRect(r), c);
  // la puerta con su marco de piedra gorda
  {
    const dx = 12, dw = 1.5, dh = 2.0;
    N(Q, dx, dh / 2, dw, dh, PROP.puerta, tint(0.9));
    const f = (x: number, y: number, w: number, h: number, c: number) => bloque(M, { x, y, z: 0.16, w, h, d: 0.3, r: 0.1, k: 1, uv: celdaRect(c), color: aoSala, caras: 'XYZ' });
    f(dx - dw / 2 - 0.2, 1.1, 0.4, 2.2, 14), f(dx + dw / 2 + 0.2, 1.1, 0.4, 2.2, 15), f(dx, 2.34, dw + 1.0, 0.42, 14);
  }
  N(Q, 7.2, 1.55, 0.9, 1.3, PROP.estandarte, tint(0.95)); N(Q, 16.8, 1.55, 0.9, 1.3, PROP.estandarte, tint(0.95));
  N(G, 9.6, 1.45, 0.8, 1.14, PROP.ventana); N(G, 14.4, 1.45, 0.8, 1.14, PROP.ventana);
  O(G, 3.6, 1.45, 0.8, 1.14, PROP.ventana); O(G, 12.4, 1.45, 0.8, 1.14, PROP.ventana);
  O(Q, 5.7, 1.35, 0.95, 0.95, PROP.placa, tint(0.95));
  O(Q, 10.5, 1.55, 0.8, 1.6, PROP.estandarte, tint(0.95));
  // marcos de las ventanas (cuatro piedras redondeadas por ventana)
  const marco = (x: number, z: number, lado: 'n' | 'o') => {
    for (const [ox, oy, w, h] of [[-0.5, 1.45, 0.16, 1.3], [0.5, 1.45, 0.16, 1.3], [0, 2.14, 1.2, 0.2], [0, 0.8, 1.1, 0.16]] as const) {
      if (lado === 'n') bloque(M, { x: x + ox, y: oy, z: 0.07, w, h, d: 0.14, r: 0.06, k: 1, uv: celdaRect(15), color: aoSala, caras: 'XYZ' });
      else bloque(M, { x: 0.07, y: oy, z: z - ox, w: 0.14, h, d: w, r: 0.06, k: 1, uv: celdaRect(15), color: aoSala, caras: 'XYZ' });
    }
  };
  marco(9.6, 0, 'n'), marco(14.4, 0, 'n'), marco(0, 3.6, 'o'), marco(0, 12.4, 'o');
  // (la malla de piedra se cierra acá: ya tiene los muros, la losa y los marcos)
  const piedra = new THREE.Mesh(M.geometria(), matPiedra);
  piedra.castShadow = piedra.receiveShadow = true;
  v.root.add(piedra);
  // soportes de antorcha: una pletina de hierro, el cuenco y la cera
  for (const t of ANTORCHAS) {
    const o = t.lado === 'n', cx = o ? t.x : 0.16, cz = o ? 0.16 : t.z;
    bloque(Q, { x: cx, y: 1.7, z: cz, w: 0.1, h: 0.6, d: 0.1, r: 0.04, k: 1, uv: propRect(PROP.hierro), color: aoSala, caras: 'xXyYzZ' });
    bloque(Q, { x: cx + (o ? 0 : 0.04), y: 2.02, z: cz + (o ? 0.04 : 0), w: 0.22, h: 0.13, d: 0.22, r: 0.05, k: 1, uv: propRect(PROP.hierro), color: aoSala, caras: 'xXyYzZ' });
    bloque(Q, { x: cx + (o ? 0 : 0.04), y: 2.2, z: cz + (o ? 0.04 : 0), w: 0.09, h: 0.24, d: 0.09, r: 0.035, k: 1, uv: propRect(PROP.cera), color: () => [1.15, 1.1, 1.0] as Rgb, caras: 'xXyYzZ' });
  }
  // cajas de madera arrimadas a las paredes del fondo (no invaden el espacio de juego: 0,5 m de fondo como mucho)
  const caja = (x: number, z: number, w: number, h: number, d: number, rot = 0) =>
    bloque(Q, { x, y: h / 2, z, w, h, d, r: 0.07, k: 1, rot, uv: propRect(PROP.caja), color: aoSala, caras: 'xXyYzZ' });
  caja(22.9, 0.48, 0.9, 0.78, 0.84, 0.05), caja(22.3, 0.9, 0.62, 0.56, 0.6, -0.12);
  bloque(Q, { x: 22.85, y: 0.78 + 0.2, z: 0.5, w: 0.55, h: 0.4, d: 0.5, r: 0.07, k: 1, rot: 0.3, uv: propRect(PROP.caja), color: aoSala, caras: 'xXyYzZ' });
  caja(0.5, 14.8, 0.84, 0.7, 0.9, 0.08), caja(0.45, 13.9, 0.58, 0.5, 0.56, -0.1);
  caja(1.5, 0.45, 0.7, 0.6, 0.64, -0.06);
  // el cuenco de cera de las velas de las cajas
  const vela = (x: number, y: number, z: number) => bloque(Q, { x, y, z, w: 0.08, h: 0.2, d: 0.08, r: 0.03, k: 1, uv: propRect(PROP.cera), color: () => [1.15, 1.1, 1.0] as Rgb, caras: 'xXyYzZ' });
  vela(22.9, 1.0, 0.45), vela(0.5, 0.8, 14.8);
  // las puertas y estandartes llevan recorte por alfa
  const propsMat = new THREE.MeshToonMaterial({ map: propsTex, gradientMap: ramp, vertexColors: true, alphaTest: 0.5 });
  const props = new THREE.Mesh(Q.geometria(), propsMat);
  props.castShadow = false, props.receiveShadow = true;
  v.root.add(props);
  const glowMat = new THREE.MeshBasicMaterial({ map: propsTex, vertexColors: true, alphaTest: 0.5 });
  const glow = new THREE.Mesh(G.geometria(), glowMat);
  v.root.add(glow);

  // ───── Llamas de antorcha y de velas (sprites aditivos con el halo pintado) ─────
  const llamas: { s: THREE.Sprite, base: number, y: number, k: number }[] = [];
  const llama = (x: number, y: number, z: number, size: number, k: number) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: llamaTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.95 }));
    s.material.color.set('#ffc98f'), s.material.opacity = 0.9, s.position.set(x, y, z), s.scale.set(size, size, 1), s.renderOrder = 3;
    v.root.add(s), llamas.push({ s, base: size, y, k });
  };
  for (const t of ANTORCHAS) llama(t.lado === 'n' ? t.x : 0.2, 2.5, t.lado === 'n' ? 0.2 : t.z, 1.35, t.x + t.z);
  llama(22.9, 1.3, 0.45, 0.62, 5), llama(0.5, 1.1, 14.8, 0.62, 9);

  // Chispas de las antorchas: unas pocas motas que suben y se apagan (un solo Points)
  const N_MOTAS = movil ? 0 : 18;
  let motas: THREE.Points | null = null, mpos: Float32Array | null = null;
  const mfase: number[] = [];
  if (N_MOTAS) {
    mpos = new Float32Array(N_MOTAS * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(mpos, 3));
    motas = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffcf8c, size: 0.07, sizeAttenuation: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    motas.frustumCulled = false;
    for (let i = 0; i < N_MOTAS; i++) mfase.push(R());
    v.root.add(motas);
  }

  return {
    update(t: number, dt: number) {
      for (const l of llamas) {
        const f = 1 + 0.07 * Math.sin(t * 0.37 + l.k) + 0.05 * Math.sin(t * 0.91 + l.k * 2.1) + 0.03 * Math.sin(t * 1.7 + l.k * 3.3);
        l.s.scale.set(l.base * (0.96 + 0.06 * f), l.base * f, 1);
      }
      LUCES.forEach((p, i) => { p.intensity = (p.userData.i0 ?? p.intensity) * (1 + 0.06 * Math.sin(t * 0.37 + i * 3.1) + 0.04 * Math.sin(t * 0.83 + i)); });
      if (motas && mpos) {
        for (let i = 0; i < N_MOTAS; i++) {
          const T = ANTORCHAS[i % 3], ph = (mfase[i] + t * 0.004 * (0.6 + (i % 5) * 0.13)) % 1;
          const sx = T.lado === 'n' ? T.x : 0.2, sz = T.lado === 'n' ? 0.2 : T.z;
          mpos[i * 3] = sx + Math.sin(i * 12.7 + ph * 6) * 0.25 * ph + (T.lado === 'n' ? 0 : 0.25 * ph), mpos[i * 3 + 1] = 2.5 + ph * 1.1, mpos[i * 3 + 2] = sz + Math.cos(i * 8.3 + ph * 5) * 0.22 * ph + (T.lado === 'n' ? 0.25 * ph : 0);
        }
        (motas.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }
      void dt;
    },
  };
}
