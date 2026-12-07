// Materiales del Templo pixel: MeshToonMaterial con una rampa dura de 4 tonos (la luz se escalona por el ángulo; la paleta del
// tubo termina de cuantizar). El alfa del color es la CLASE del píxel para el compuesto (tubo.ts), en pasos de 1/255 (así también
// sobrevive a un búfer de 8 bits; ver CLASE).
import * as THREE from 'three';
import type { MatEm, Rol } from '../tipos.ts';

// 8 texeles para N·L de −1 a 1: los cuatro de abajo (sin luz) valen 0; los cuatro de arriba, la rampa de 4 tonos
let GM: THREE.DataTexture | null = null;
export function rampa(): THREE.DataTexture {
  if (GM) return GM;
  const v = [0, 0, 0, 0, 0.4, 0.62, 0.84, 1.0], d = new Uint8Array(8 * 4);
  v.forEach((x, i) => { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.round(x * 255), d[i * 4 + 3] = 255; });
  GM = new THREE.DataTexture(d, 8, 1, THREE.RGBAFormat);
  GM.minFilter = GM.magFilter = THREE.NearestFilter, GM.generateMipmaps = false, GM.needsUpdate = true;
  return GM;
}

// `glow`: cuánto del color propio se suma sin luz (las piezas y el héroe conservan su identidad aunque la luz del lugar sea fría o
// cálida). La CLASE del píxel (alfa × 255) le dice al compuesto qué hacer con él:
//   0 superficie · 1 el héroe (contorno claro) · 32 + 16·señal + 8·héroe + nivel: encendido por un aviso (señal en el orden de
//   paleta.ts → ORDEN; nivel 0–7 = cuánto, se vuelve tramado) · ≥ 160 lo emisivo sólido (MeshBasic).
// «Encendido» = el emisivo es uno de los colores de señal de render.ts (aviso BLANCO/ROJO/MORADO, ROTO, la colgada y su corona,
// los estados del héroe, el destello del golpe). Otro emisivo (el menta del Fatuo en reposo) no enciende: se suma a la luz y se
// cuantiza con la paleta sin señales. Lo encendido escribe su color SIN el emisivo: el tubo lo pinta con la rampa de su señal
export const CLASE = { superficie: 0, heroe: 1, encendido: 32, emisivo: 160 } as const;
// Emisivos de render.ts → señal (ORDEN): BLANCO, ROJO, MORADO, DORADO, ROTO, CELESTE, el FRENESÍ y el fuego → NARANJA, la marca y el ancla → AZUL
const EMISIVOS: [number, number][] = [[0xf4f1e8, 0], [0xff3b30, 1], [0xb06aff, 2], [0xf2c14e, 3], [0xffd23f, 4], [0x7fd8ff, 5], [0xff8a3c, 6], [0xff7a1c, 6], [0x9fb4ff, 7], [0x6f8cff, 7]];
const GLSL_EM = (() => {
  const n = EMISIVOS.length, v: string[] = [], m: string[] = [], i: string[] = [];
  for (const [hex, sig] of EMISIVOS) {
    const c = new THREE.Color(hex), mx = Math.max(c.r, c.g, c.b);   // lineal (como el uniforme `emissive`)
    v.push(`vec3(${(c.r / mx).toFixed(4)}, ${(c.g / mx).toFixed(4)}, ${(c.b / mx).toFixed(4)})`), m.push(mx.toFixed(4)), i.push(String(sig));
  }
  return `const vec3 EM_N[${n}] = vec3[${n}](${v.join(', ')}); const float EM_M[${n}] = float[${n}](${m.join(', ')}); const int EM_S[${n}] = int[${n}](${i.join(', ')});`;
})();
// `k`: cuánto pesa la intensidad del emisivo (el héroe brilla a 0,4–0,6 en render.ts: ×1,75 para que su estado se lea lleno)
const parche = (glow: number, heroe: boolean, tope = 0, k = 1) => (shader: { fragmentShader: string }) => {
  // tope > 0: el color de salida nunca pasa de ese valor lineal en su canal más alto (el piso no llega al naranja de los charcos de los muros:
  // así NARANJA/DORADO/ROJO de los avisos no se le parecen ni en el centro de un charco)
  const cap = tope > 0 ? `{ float mx = max(max(base.r, base.g), base.b); base *= min(1.0, ${tope.toFixed(3)} / max(mx, 0.0001)); }` : '';
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${GLSL_EM}\nvoid main() {`).replace('#include <opaque_fragment>', `
    float emx = max(max(emissive.r, emissive.g), emissive.b), cls = ${heroe ? '1.0' : '0.0'};
    vec3 base = outgoingLight;
    if (emx > 0.02) {
      vec3 n = emissive / emx; float bd = 1e9; int bi = 0;
      for (int i = 0; i < ${EMISIVOS.length}; i++) { vec3 d = n - EM_N[i]; float dd = dot(d, d); if (dd < bd) { bd = dd; bi = i; } }
      if (bd < 0.004) {
        float lvl = clamp(ceil(emx / EM_M[bi] * ${k.toFixed(2)} * 8.0) - 1.0, 0.0, 7.0);
        cls = ${CLASE.encendido.toFixed(1)} + 16.0 * float(EM_S[bi]) + ${heroe ? '8.0' : '0.0'} + lvl;
        base -= totalEmissiveRadiance;
      }
    }
    ${cap}
    gl_FragColor = vec4(base + diffuseColor.rgb * ${glow.toFixed(3)}, cls / 255.0);`);
};
// Rampa del héroe: nunca negra (el lado sin luz sigue leyéndose marfil), cuatro tonos
let GH: THREE.DataTexture | null = null;
function rampaHeroe(): THREE.DataTexture {
  if (GH) return GH;
  const v = [0.2, 0.2, 0.2, 0.2, 0.45, 0.68, 0.88, 1.0], d = new Uint8Array(8 * 4);
  v.forEach((x, i) => { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.round(x * 255), d[i * 4 + 3] = 255; });
  GH = new THREE.DataTexture(d, 8, 1, THREE.RGBAFormat);
  GH.minFilter = GH.magFilter = THREE.NearestFilter, GH.generateMipmaps = false, GH.needsUpdate = true;
  return GH;
}

export type OpcToon = { color?: THREE.ColorRepresentation, map?: THREE.Texture | null, k?: number, side?: THREE.Side, glow?: number, tope?: number };
export function toon(o: OpcToon = {}): THREE.MeshToonMaterial {
  const m = new THREE.MeshToonMaterial({ color: o.color ?? 0xffffff, map: o.map ?? null, gradientMap: rampa(), side: o.side ?? THREE.FrontSide });
  if (o.k && o.k !== 1) m.color.multiplyScalar(o.k);
  const g = o.glow ?? 0;
  const t = o.tope ?? 0;
  m.onBeforeCompile = parche(g, false, t);
  m.customProgramCacheKey = () => 'pixel-toon-' + g + '-' + t;
  return m;
}

// El material de un cuerpo (hook `mat` del estilo): las piezas se levantan un poco para que no se pierdan en el azul-violeta
const K_ROL: Record<Rol, number> = { pieza: 1.7, heroe: 1.0, muro: 1, piso: 1, prop: 1.15, oro: 1 };
export function matCuerpo(color: number, rol: Rol): MatEm {
  if (rol === 'heroe') {
    const x = new THREE.MeshToonMaterial({ color, gradientMap: rampaHeroe() });
    x.color.multiplyScalar(K_ROL.heroe);
    x.onBeforeCompile = parche(0.34, true, 0, 1.75);
    x.customProgramCacheKey = () => 'pixel-toon-heroe';
    return x as unknown as MatEm;
  }
  // Las piezas, con tope de luz: junto a un brasero no llegan al crema casi blanco (se confundían con un aviso BLANCO)
  return toon({ color, k: K_ROL[rol], glow: rol === 'pieza' ? 0.16 : 0, tope: rol === 'pieza' ? 0.5 : 0 }) as unknown as MatEm;
}

// Textura de Canvas 2D sin suavizado (vecino más cercano), con repetición
export function lienzo(w: number, h: number, pinta: (x: CanvasRenderingContext2D) => void, repetir = true): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = w, cv.height = h;
  const x = cv.getContext('2d')!;
  x.imageSmoothingEnabled = false;
  pinta(x);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace, t.magFilter = t.minFilter = THREE.NearestFilter, t.generateMipmaps = false;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Azar con semilla (las texturas son iguales en cada carga)
export function azar(seed: number) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
