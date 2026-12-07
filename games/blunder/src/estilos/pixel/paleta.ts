// Paleta del Templo pixel. Todo lo que sale a pantalla pasa por esta lista (LUT 3D en OKLab): azul-violeta casi negro de
// entorno, luz cálida focal y los ocho colores de señal como entradas EXACTAS (si no, la cuantización los volvería otro tono).
// Roles: piedra (el entorno frío), luz (la rampa cálida de los braseros), héroe (marfil lila: lo más claro de la escena),
// materia (hueso, hierro, musgo, ciruela: las piezas) y señal (los avisos: reservados, nada del escenario se les parece).
import * as THREE from 'three';

// Señal: los colores del idioma del juego (están en render.ts y hud.ts; aquí son entradas exactas de la paleta)
export const SENAL = {
  blanco: '#f4f1e8', rojo: '#ff3b30', morado: '#b06aff', dorado: '#f2c14e', roto: '#ffd23f', celeste: '#7fd8ff', naranja: '#ff7a1c', azul: '#6f8cff',
} as const;
// Rampa de cada señal: [oscuro, medio, la señal]. Lo que un aviso enciende (una pieza en su aviso, ROTA o colgada; el héroe en un
// estado) se pinta SOLO con la rampa de su señal (tubo.ts), así no puede caer en el color de otra (el ROJO en el rosa del Brote, el
// MORADO en el lila, el ROJO a la luz ámbar en el NARANJA). Los medios de ROTO son oliva y los de DORADO, marrón: no se cruzan
export const RAMPA = {
  blanco: ['#8a8a82', '#c8c4b8', SENAL.blanco], rojo: ['#6a1d2c', '#b02a30', SENAL.rojo], morado: ['#4a2c7a', '#7c47c0', SENAL.morado],
  dorado: ['#7a5a22', '#c79a2e', SENAL.dorado], roto: ['#787a20', '#d0b828', SENAL.roto], celeste: ['#2a5a80', '#4a98c0', SENAL.celeste],
  naranja: ['#703018', '#b85418', SENAL.naranja], azul: ['#2c3a80', '#4a5fc0', SENAL.azul],
} as const;
// El orden de las señales en la clase del píxel (materiales.ts → tubo.ts)
export const ORDEN = ['blanco', 'rojo', 'morado', 'dorado', 'roto', 'celeste', 'naranja', 'azul'] as const;
// Otros colores de render.ts y hud.ts que van exactos en el piso (calcos) o en el aire: la marca de aparición, el FRENESÍ, el
// redoble del Tambor, el Fatuo, el amago, los anillos del Brote, el gris de lo que no pasó
const EXTRAS = ['#9fb4ff', '#ff8a3c', '#88c860', '#8a8f99', '#bfffd0', '#ff6fa8', '#d07aa6', '#d6c8ff', '#c8ccd4'];
// Lo emisivo sólido (MeshBasic: llamas de los candeleros, ojos): amarillo pálido y ámbar. Solo en la paleta completa: una pared a
// la luz de un brasero nunca llega a estos tonos (estaban a 0,05 del ROTO y el DORADO)
const LLAMA = ['#fff0b0', '#ffe9b0', '#e8a04a'];
// El aire (fx3d: chispas, polvo, sangre, brasas, anillos; los fantasmas del héroe): sus colores propios, la sangre y la brasa lejos
// del ROJO y del NARANJA, y de las señales solo las de los efectos que las nombran (DORADO del JAQUE y del DERRIBO, CELESTE del
// parry, ROTO, el NARANJA del fuego); nada de BLANCO, ROJO, MORADO ni AZUL: una chispa no es un aviso
const SANGRE = ['#b03040', '#6a1d2c'], BRASA = ['#b87040'];

export const FONDO = '#0d0b18';   // lo que rodea a la maqueta
export const TINTA = '#0a0813';   // contorno más oscuro

const PIEDRA = ['#0f0d22', '#171533', '#201e44', '#2b2956', '#383568', '#4a4680', '#615c9a', '#7e79b4', '#a29cc8'];     // entorno frío
const LUZ = ['#2a1d33', '#3d2838', '#523339', '#6a4038', '#855237', '#a8683a', '#b08040', '#b89060'];            // charcos de los braseros: del malva oscuro al ámbar apagado (≥ 0,12 de DORADO, NARANJA y ROTO)
const CREMA = ['#4a3f4a', '#7a6a62', '#a8957a', '#cdb896', '#e6d6b0'];                                                // el héroe a la luz cálida: hueso/marfil (no el BLANCO de los avisos)
const HEROE = ['#2a2445', '#4a4370', '#776e9c', '#a49cbf', '#cdc6d8', '#e0dae6'];                    // marfil lila
const HUESO = ['#3b3445', '#5e5048', '#8a7a68', '#b3a28a', '#d6c9ae'];
const HIERRO = ['#222740', '#343c5e', '#4e5a80', '#7381a6', '#9eacc8', '#c6d0e2'];
const MUSGO = ['#1b3234', '#2c5042', '#47774a', '#74a158', '#a6c97a'];
const MENTA = ['#5fae98', '#8fd9b4', '#b0f0c8'];                                                        // el Fatuo: el claro es su brillo en reposo (antes caía en el BLANCO)
const CIRUELA = ['#2a1730', '#583357', '#d49abf'];
const BRONCE = ['#5e4a2a', '#8a6a38', '#b88c44'];                                                     // el altar: oro viejo, más apagado que el DORADO

// Lo que no es aviso (el escenario, las piezas y el héroe sin encender) se cuantiza con PALETA_S, que NO tiene las señales ni sus
// rampas: así nada del decorado cae por tramado o por luz en un color reservado. PALETA (completa) es para los calcos y lo emisivo
// sólido; PALETA_A, para el aire (tubo.ts)
export const PALETA_S: string[] = [...new Set([TINTA, FONDO, ...PIEDRA, ...LUZ, ...HEROE, ...CREMA, ...HUESO, ...HIERRO, ...MUSGO, ...MENTA, ...CIRUELA, ...BRONCE])];
export const PALETA: string[] = [...new Set([...PALETA_S.slice(0, 2), ...Object.values(SENAL), ...Object.values(RAMPA).flat(), ...EXTRAS, ...LLAMA, ...SANGRE, ...BRASA, ...PALETA_S.slice(2)])];
export const PALETA_A: string[] = [...new Set([...PALETA_S, LLAMA[0], ...RAMPA.dorado, ...RAMPA.celeste, SENAL.roto, SENAL.naranja, '#ff8a3c', '#88c860', '#bfffd0', '#d6c8ff', ...SANGRE, ...BRASA])];

const srgb = (c: string): [number, number, number] => { const n = parseInt(c.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const aLin = (u: number) => u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4);
function oklab(r: number, g: number, b: number): [number, number, number] {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

// LUT de N³ (entrada en sRGB → entrada de `lista` más cercana en OKLab, la luz pesa un poco más que el matiz)
export function construirLut(lista: string[] = PALETA, N = 32): THREE.Data3DTexture {
  const pal = lista.map(c => { const k = srgb(c); return { rgb: k, lab: oklab(aLin(k[0]), aLin(k[1]), aLin(k[2])) }; });
  const data = new Uint8Array(N * N * N * 4);
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
    const L = oklab(aLin(r / (N - 1)), aLin(g / (N - 1)), aLin(b / (N - 1)));
    let best = 0, bd = Infinity;
    for (let i = 0; i < pal.length; i++) {
      const p = pal[i].lab, dl = (p[0] - L[0]) * 1.25, da = p[1] - L[1], db = p[2] - L[2], d = dl * dl + da * da + db * db;
      if (d < bd) { bd = d; best = i; }
    }
    const o = ((b * N + g) * N + r) * 4, c = pal[best].rgb;
    data[o] = Math.round(c[0] * 255), data[o + 1] = Math.round(c[1] * 255), data[o + 2] = Math.round(c[2] * 255), data[o + 3] = 255;
  }
  const t = new THREE.Data3DTexture(data, N, N, N);
  t.format = THREE.RGBAFormat, t.type = THREE.UnsignedByteType;
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.wrapR = t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.unpackAlignment = 1, t.needsUpdate = true;
  return t;
}

// Para medir (herramientas): la paleta como conjunto de enteros 0xRRGGBB
export const PALETA_RGB = new Set(PALETA.map(c => parseInt(c.slice(1), 16)));
