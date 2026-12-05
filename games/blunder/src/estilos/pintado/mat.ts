// Materiales del estilo «pintado»: MeshToon con rampa SUAVE (cuatro bandas blandas, no escalones duros), pigmento pintado que se
// multiplica con el color, oclusión ambiental horneada en el color de vértice y un borde de tinta «gratis» por el ángulo de la normal
// contra la cámara (la ortográfica mira siempre en −z de vista: normal.z ≈ 0 es el contorno). Sin texturas de normales, sin luces
// con sombra salvo el sol.
import * as THREE from 'three';
import type { MatEm, Rol } from '../tipos.ts';
import { clamp } from './util.ts';
import { texPigmento } from './tex.ts';

// Rampa de iluminación: 64 texeles, tres bandas pintadas con transición blanda (lo que hace «de cuento» al volumen)
let RAMPA: THREE.CanvasTexture | null = null;
export function rampa(): THREE.CanvasTexture {
  if (RAMPA) return RAMPA;
  const cv = document.createElement('canvas'); cv.width = 64, cv.height = 1;
  const x = cv.getContext('2d')!, img = x.createImageData(64, 1);
  const sm = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  for (let i = 0; i < 64; i++) {
    const t = (i + 0.5) / 64 * 2 - 1; // dot(N, L) de −1 a 1
    const r = 0.30 * sm(-0.25, 0.05, t) + 0.34 * sm(0.12, 0.42, t) + 0.36 * sm(0.5, 0.82, t);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = Math.round(r * 255), img.data[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.minFilter = t.magFilter = THREE.LinearFilter, t.generateMipmaps = false;
  return RAMPA = t;
}

// De los colores grises de render.ts a los pintados: más saturados y claros, sin pisar el hueco de las señales (rojo, naranja,
// dorado, morado y celeste quedan reservadas al piso: las piezas se pintan en tierras, verdes apagados y ciruela suave)
function pintada(c: THREE.Color): THREE.Color {
  const o = { h: 0, s: 0, l: 0 };
  c.getHSL(o, THREE.SRGBColorSpace);
  let { h, s } = o;
  if (s < 0.1) h = h < 0.45 || h > 0.9 ? 0.09 : 0.57; // los grises neutros: arcilla o acero
  if (h > 0.955 || h < 0.04) h = 0.075, s = Math.min(s + 0.12, 0.34); // el gris rojizo (Verdugo) no se pinta de rojo: arcilla oscura
  s = clamp(0.24 + s * 1.6, 0.24, 0.55);
  if (h > 0.5 && h < 0.68) h = 0.47, s = Math.min(s, 0.3);   // el acero azulado se vuelve verdín: nunca el AZUL ni el CELESTE de las señales
  if (h > 0.68 && h < 0.84) h = 0.78, s = Math.min(s, 0.24); // violetas: lavanda apagada, nunca el morado vivo del agarre
  const l = clamp(0.3 + o.l * 0.62, 0.32, 0.66);
  return new THREE.Color().setHSL(h, s, l, THREE.SRGBColorSpace);
}

export const HEROE_CLARO = new THREE.Color('#f7ecca'), HEROE_OSCURO = new THREE.Color('#3b3d66');

// Cuerpo de pieza, héroe u oro. Los de sala (muro, piso, prop) los arma sala.ts con sus propios materiales.
export function crearMat(color: number, rol: Rol): MatEm {
  let c = new THREE.Color(color);
  if (rol === 'heroe') c = c.getHSL({ h: 0, s: 0, l: 0 }).l > 0.5 ? HEROE_CLARO.clone() : HEROE_OSCURO.clone();
  else if (rol === 'oro') c = new THREE.Color('#e6b85c');
  else c = pintada(c);
  const pintado = rol === 'pieza' || rol === 'heroe';
  const m = new THREE.MeshToonMaterial({ color: c, gradientMap: rampa(), map: pintado ? texPigmento() : null, vertexColors: pintado });
  const heroe = rol === 'heroe';
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {
        // borde de tinta: donde la normal mira de canto a la cámara el cuerpo se oscurece hacia un azul casi negro
        float rimT = smoothstep(${heroe ? '0.5' : '0.55'}, 0.1, normal.z);
        vec3 tinta = vec3(0.025, 0.035, 0.09);
        reflectedLight.directDiffuse *= 1.0 - rimT;
        reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, tinta, rimT * 0.8);
      }`);
    if (heroe) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.13, 0.085, 0.035);');
  };
  m.customProgramCacheKey = () => 'pintado-cuerpo' + (heroe ? '-h' : '');
  return m as unknown as MatEm;
}

// Contorno de casco invertido (barato: las mismas geometrías, cara de atrás, empujadas por la normal). Solo el héroe y la Dama.
let TINTA: THREE.MeshBasicMaterial | null = null;
export function matContorno(): THREE.MeshBasicMaterial {
  if (TINTA) return TINTA;
  const m = new THREE.MeshBasicMaterial({ color: 0x0b0e24, side: THREE.BackSide });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(normal) * 0.045;'); };
  m.customProgramCacheKey = () => 'pintado-contorno';
  return TINTA = m;
}
