// Materiales del Templo pixel: MeshToonMaterial con una rampa dura de 4 tonos (la luz se escalona por el ángulo; la paleta del
// tubo termina de cuantizar). El alfa del color es la CLASE del píxel para el compuesto (tubo.ts), en pasos de 1/255 (así también
// sobrevive a un búfer de 8 bits): 0 superficie, 1 héroe, +2 si un aviso la enciende (emisivo); MeshBasic y partículas escriben ≥ 4.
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
// cálida). `clase` 1 = el héroe (el compuesto le pone su contorno claro); 0 = cualquier otra superficie. Con el emisivo encendido (un
// aviso, ROTO, el destello de un golpe, la corona) suma 2: el compuesto lo deja llegar a los colores de señal
export const CLASE = { superficie: 0, heroe: 1, encendido: 2 } as const;
const parche = (glow: number, clase: number, tope = 0) => (shader: { fragmentShader: string }) => {
  // tope > 0: el color de salida nunca pasa de ese valor lineal en su canal más alto (el piso no llega al naranja de los charcos de los muros:
  // así NARANJA/DORADO/ROJO de los avisos no se le parecen ni en el centro de un charco)
  const cap = tope > 0 ? `{ float mx = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b); outgoingLight *= min(1.0, ${tope.toFixed(3)} / max(mx, 0.0001)); }` : '';
  const enc = `float encendido = step(0.02, max(max(totalEmissiveRadiance.r, totalEmissiveRadiance.g), totalEmissiveRadiance.b));`;
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `${cap} ${enc} gl_FragColor = vec4( outgoingLight + diffuseColor.rgb * ${glow.toFixed(3)}, (${clase.toFixed(1)} + ${CLASE.encendido.toFixed(1)} * encendido) / 255.0 );`);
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
  m.onBeforeCompile = parche(g, CLASE.superficie, t);
  m.customProgramCacheKey = () => 'pixel-toon-' + g + '-' + t;
  return m;
}

// El material de un cuerpo (hook `mat` del estilo): las piezas se levantan un poco para que no se pierdan en el azul-violeta
const K_ROL: Record<Rol, number> = { pieza: 1.7, heroe: 1.0, muro: 1, piso: 1, prop: 1.15, oro: 1 };
export function matCuerpo(color: number, rol: Rol): MatEm {
  if (rol === 'heroe') {
    const x = new THREE.MeshToonMaterial({ color, gradientMap: rampaHeroe() });
    x.color.multiplyScalar(K_ROL.heroe);
    x.onBeforeCompile = parche(0.34, CLASE.heroe);
    x.customProgramCacheKey = () => 'pixel-toon-heroe';
    return x as unknown as MatEm;
  }
  return toon({ color, k: K_ROL[rol], glow: rol === 'pieza' ? 0.16 : 0 }) as unknown as MatEm;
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
