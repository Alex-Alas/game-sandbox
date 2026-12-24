// Las caras: una lámina delante de cada cuerpo donde el sombreador pinta, cuadro por cuadro, ojos que te siguen, párpados, cejas y boca.
import { type BufferGeometry, Color, DataTexture, Mesh, NearestFilter, PlaneGeometry, RGBAFormat, ShaderMaterial, SRGBColorSpace, UnsignedByteType, Vector2, type IUniform } from 'three';
import type { Enemigo } from '../sim/enemigos.ts';
import { U, rgb } from './materiales.ts';
import { P } from './paleta.ts';

/** Dónde va una cara y cómo es. Medidas del rostro en cuadros; las de la lámina, en metros. */
export interface Rasgos {
  /** Pieza de la que cuelga. */ en: string; x?: number; y: number; z: number; ancho: number; alto?: number; rx?: number; ry?: number; /** Cuánto se dobla hacia atrás en los costados. */ curva?: number; /** Cuadros a lo ancho. */ celdas?: number;
  sep: number; ojo: [number, number]; oy: number; pupila?: number; /** Color del párpado. */ tono: number; /** Altura y tamaño de la boca; sin esto, la boca es una pieza del cuerpo. */ boca?: [number, number]; cejas?: boolean; /** Un solo ojo, al centro. */ uno?: boolean; ojeras?: boolean;
  /** Gesto de cuando no pasa nada: boca y cuánto abre los ojos. */ reposo?: Boca; abre?: number;
}
const DIBUJOS = {
  recta: ['', '', '', '..kkkkkkkkkkkk..'],
  sonrisa: ['', '', '.k............k.', '.kk..........kk.', '..kkkkkkkkkkkk..', '....kkkkkkkk....'],
  triste: ['', '', '....kkkkkkkk....', '..kkkkkkkkkkkk..', '.kk..........kk.', '.k............k.'],
  dientes: ['..kkkkkkkkkkkk..', '.kwwkwwkwwkwwwk.', '.kwwkwwkwwkwwwk.', '.kkkkkkkkkkkkkk.', '.kwwkwwkwwkwwwk.', '.kwwkwwkwwkwwwk.', '..kkkkkkkkkkkk..'],
  grito: ['..kkkkkkkkkkkk..', '.kwwwwwwwwwwwwk.', '.kddddddddddddk.', '.kddddddddddddk.', '.kddppppppppddk.', '.kdppppppppppdk.', '..kppppppppppk..', '...kkkkkkkkkk...'],
  ay: ['.....kkkkkk.....', '....kddddddk....', '....kddddddk....', '....kddppddk....', '....kdppppdk....', '.....kkkkkk.....'],
  ondas: ['', '', '...kk......kk...', '..k..k....k..k..', '.k....k..k....k.', '.......kk.......'],
  lengua: ['.kkkkkkkkkkkkkk.', '..kddddddddddk..', '...kkkkkkkkkk...', '......kppdk.....', '......kpppk.....', '......kpppk.....', '.......kkk......'],
  colmillos: ['k..............k', 'kkkkkkkkkkkkkkkk', '.kwkddddddddkwk.', '.kwwkddddddkwwk.', '..kkddddddddkk..', '...kkddddddkk...', '.....kkkkkk.....'],
  bla: ['', '....kkkkkkkk....', '...kwwwwwwwwk...', '...kddddddddk...', '...kdppppppdk...', '....kkkkkkkk....'],
  ladina: ['', '', '.............kk.', '............kk..', '..kkkkkkkkkkk...', '.kk.............'],
  bostezo: ['.....kkkkkk.....', '...kkwwwwwwkk...', '...kddddddddk...', '...kddddddddk...', '...kddddddddk...', '...kdppppppdk...', '...kkppppppkk...', '.....kkkkkk.....'],
} as const satisfies Record<string, readonly string[]>;
export type Boca = keyof typeof DIBUJOS;
export const BOCAS = Object.keys(DIBUJOS) as Boca[];
const TINTAS: Record<string, [number, number, number]> = { k: [29, 16, 48], w: [255, 250, 236], d: [110, 18, 52], p: [255, 110, 140] };
let hoja: DataTexture | null = null;
/** Todas las bocas en una textura de 16 × 8 cuadros cada una, la primera fila arriba. */
function bocas(): DataTexture {
  if (hoja) return hoja; const d = new Uint8Array(16 * 8 * BOCAS.length * 4); BOCAS.forEach((b, i) => { (DIBUJOS[b] as readonly string[]).forEach((f, y) => { for (let x = 0; x < f.length; x++) { const c = TINTAS[f[x]]; if (c) d.set([...c, 255], ((i * 8 + y) * 16 + x) * 4); } }); });
  hoja = new DataTexture(d, 16, 8 * BOCAS.length, RGBAFormat, UnsignedByteType); hoja.colorSpace = SRGBColorSpace; hoja.magFilter = hoja.minFilter = NearestFilter; hoja.needsUpdate = true; return hoja;
}
/** Ojos: 0 abiertos, 1 apretados de dolor, 2 en equis, 3 mareados, 4 contentos. */
export type Modo = 0 | 1 | 2 | 3 | 4;
export interface Gesto { boca: Boca; abre: number; enojo: number; modo: Modo; tiembla?: number }

const VERTICE = /* glsl */ `varying vec2 vUv, vMira; varying vec3 vMundo; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vMundo = w.xyz; vec3 c = (inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; vMira = clamp(c.xy/max(length(c),.001)*1.7, -1., 1.); gl_Position = projectionMatrix*viewMatrix*w; }`;
const PINTOR = /* glsl */ `
  uniform sampler2D tBoca; uniform vec2 uCeldas,uOjo,uBocaP; uniform vec3 uTono,uNiebla,uRango; uniform vec4 uPlano; uniform float uSep,uOy,uPup,uAbre,uEnojo,uCeja,uUno,uOjera,uTiembla,uT,uAviso; uniform int uModo,uBoca; varying vec2 vUv,vMira; varying vec3 vMundo;
  void main(){ if (dot(uPlano.xyz,vMundo)-uPlano.w > 0.) discard; vec2 p = floor(vUv*uCeldas) - floor(uCeldas*.5) + .5; p.x += (step(.5,fract(uT*19.))*2.-1.)*floor(uTiembla+.5); vec3 tin = vec3(${rgb(P.tinta)}), bla = vec3(${rgb(P.hilo)}), c = vec3(0.); float hay = 0.;
    float s = uUno > .5 ? 1. : p.x < 0. ? -1. : 1.; vec2 k = p - vec2(uUno > .5 ? 0. : s*uSep, uOy); float x = uUno > .5 ? abs(k.x)-uOjo.x*.4 : k.x*s, r = length(k/uOjo), bor = 1.-1.25/min(uOjo.x,uOjo.y);
    if (uOjera > .5) { vec2 q = k + vec2(0.,uOjo.y*.42); float o = length(q/uOjo); if (o < 1.06 && q.y < 0. && r > 1.) { c = o > .84 ? vec3(.30,.10,.36) : vec3(.62,.34,.62); hay = 1.; } }
    if (uModo == 0 && r < 1.) { float tapa = uOjo.y*(uAbre*2.1-1.) + x*uEnojo*.55; vec2 q = k - vMira*max(uOjo-uPup-1.,0.); hay = 1.; c = r > bor ? tin : k.y > tapa ? (k.y < tapa+1.3 ? tin : mix(uTono, vec3(.95,.10,.06), uAviso*.7)) : length(q) < uPup ? (length(q-vec2(-.34,.36)*uPup) < uPup*.36 ? bla : tin) : k.y > tapa-1.4 ? vec3(.78,.70,.92) : bla; }
    if (uModo == 1) { float a = x + uOjo.x*.55; if (a > 0. && a < uOjo.x*1.25 && abs(abs(k.y)-a*.62) < 1.15) { c = tin; hay = 1.; } }
    if (uModo == 2 && max(abs(k.x),abs(k.y)) < uOjo.x*.85 && min(abs(k.x+k.y),abs(k.x-k.y)) < 1.7) { c = tin; hay = 1.; }
    if (uModo == 3 && r < 1.) { hay = 1.; c = r > bor || fract(length(k)/3.6 - atan(k.y,k.x)/6.2832 + uT*1.6) < .42 ? tin : bla; }
    if (uModo == 4 && abs(k.x) < uOjo.x*.9 && abs(k.y - uOjo.y*.35 + k.x*k.x/uOjo.x*.8) < 1.2) { c = tin; hay = 1.; }
    if (uCeja > .5 && uModo == 0) { float b = k.y - uOjo.y - 2.4 - x*uEnojo*.5 + max(uEnojo,0.)*2.2; if (abs(b) < 1.35 && abs(k.x) < uOjo.x+.6) { c = tin; hay = 1.; } }
    if (uBoca >= 0) { vec2 m = floor((p-vec2(0.,uBocaP.x))/uBocaP.y + vec2(8.,4.)); if (m.x >= 0. && m.x < 16. && m.y >= 0. && m.y < 8.) { vec4 q = texelFetch(tBoca, ivec2(int(m.x), uBoca*8+7-int(m.y)), 0); if (q.a > .5) { c = q.rgb; hay = 1.; } } }
    if (hay < .5) discard; gl_FragColor = vec4(mix(c, uNiebla, smoothstep(uRango.x,uRango.y,distance(vMundo,cameraPosition))*uRango.z*.8), 1.); }`;

const laminas = new Map<string, BufferGeometry>();
/** Lámina doblada hacia atrás para que asiente sobre un cuerpo redondo. */
function lamina(w: number, h: number, c: number): BufferGeometry {
  const k = `${w},${h},${c}`; let g = laminas.get(k); if (!g) { g = new PlaneGeometry(w, h, c ? 8 : 1, c ? 4 : 1); if (c) { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setZ(i, -c * (p.getX(i) ** 2 + p.getY(i) ** 2 * 0.6)); } laminas.set(k, g); } return g;
}
export class Cara {
  malla: Mesh; r: Rasgos; private u: Record<string, IUniform>;
  /** `plano` es el mismo uniforme del cuerpo: si lo parten, la cara se parte con él. */
  constructor(r: Rasgos, plano: IUniform) {
    const cx = r.celdas ?? 40, alto = r.alto ?? r.ancho, cy = Math.round((cx * alto) / r.ancho / 2) * 2; this.r = r;
    this.u = { tBoca: { value: bocas() }, uCeldas: { value: new Vector2(cx, cy) }, uOjo: { value: new Vector2(...r.ojo) }, uBocaP: { value: new Vector2(...(r.boca ?? [0, 1])) }, uTono: { value: new Color(r.tono) }, uNiebla: U.uNiebla, uRango: U.uRango, uT: U.uT, uPlano: plano, uSep: { value: r.sep }, uOy: { value: r.oy }, uPup: { value: r.pupila ?? Math.min(...r.ojo) * 0.46 }, uAbre: { value: r.abre ?? 0.8 }, uEnojo: { value: 0 }, uCeja: { value: r.cejas === false ? 0 : 1 }, uUno: { value: r.uno ? 1 : 0 }, uOjera: { value: r.ojeras ? 1 : 0 }, uTiembla: { value: 0 }, uAviso: { value: 0 }, uModo: { value: 0 }, uBoca: { value: r.boca ? BOCAS.indexOf(r.reposo ?? 'recta') : -1 } };
    this.malla = new Mesh(lamina(r.ancho, alto, r.curva ?? 0), new ShaderMaterial({ uniforms: this.u, vertexShader: VERTICE, fragmentShader: PINTOR, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); this.malla.position.set(r.x ?? 0, r.y, r.z); this.malla.rotation.set(r.rx ?? 0, r.ry ?? 0, 0, 'YXZ'); this.malla.renderOrder = 4;
  }
  pon(g: Gesto, aviso = 0): void { const u = this.u; u.uAbre.value = g.abre; u.uEnojo.value = g.enojo; u.uModo.value = g.modo; u.uTiembla.value = g.tiembla ?? 0; u.uAviso.value = aviso; if (this.r.boca) u.uBoca.value = BOCAS.indexOf(g.boca); }
  liberar(): void { (this.malla.material as ShaderMaterial).dispose(); }
}
/** Qué cara pone cada quien según lo que le pasa. */
export function gestoDe(e: Enemigo, r: Rasgos, reloj: number): Gesto {
  const abre = r.abre ?? 0.8, parpadea = (reloj * 0.31 + e.id * 0.37) % 1 < 0.035 ? 0 : 1;
  if (e.vida <= 0) return { boca: 'lengua', abre: 1, enojo: 0, modo: 2 };
  if (e.golpeado < 0.16) return { boca: 'ay', abre: 1, enojo: 0, modo: 1, tiembla: 1 };
  if (e.rendido > 0 || e.estado === 'aturdido' || e.lanzado > 0 || e.quiebre > 0) return { boca: 'ondas', abre: 1, enojo: 0, modo: 3 };
  if (e.abierto > 0) return { boca: 'lengua', abre: 0.42, enojo: -0.5, modo: 0 };
  if (e.estado === 'golpe') return { boca: 'grito', abre: 0.9, enojo: 1, modo: 0 };
  if (e.aviso > 0.05) return { boca: e.aviso > 0.7 ? 'colmillos' : 'dientes', abre: 0.95 - 0.3 * e.aviso, enojo: 0.5 + 0.5 * e.aviso, modo: 0, tiembla: e.aviso > 0.8 ? 1 : 0 };
  if (e.planta > 0) return { boca: 'dientes', abre: 0.55, enojo: 0.9, modo: 0 };
  if (e.huye) return { boca: 'ondas', abre: 1, enojo: -0.9, modo: 0 };
  if (e.estado === 'recupera') return { boca: 'bostezo', abre: 0.5, enojo: -0.3, modo: 0 };
  return { boca: r.reposo ?? 'recta', abre: abre * parpadea, enojo: 0.12, modo: 0 };
}
