// Cómo se ve cada mundo. Son datos: el mismo castillo se repinta entero al cruzar una puerta y no se recarga nada.
// Los parámetros del revelado salen de los estilos de la fábrica (fabrica/kit/variantes.js); la obra, la luz y el cielo se pensaron para este castillo.
import { Color, NoColorSpace, Vector2, Vector3 } from 'three';
// @ts-ignore: el kit es JS puro a propósito
import { VARIANTES } from '../../../../fabrica/kit/variantes.js';
import type { LienzoId } from '../sim/lienzos.ts';

type Terna = readonly [number, number, number];
export interface Estampa {
  /** Obra de muros y pisos: el número que entiende `obra()` en el sombreador. */ motivo: number;
  /** Sombra, medio y luz de los muros, y de los pisos. */ roca: Terna; piso: Terna; /** Cuánto se repinta: 0 deja el castillo de siempre. */ tono: number;
  cenit: number; niebla: number; ambiente: number; rebote: number; alma: number; sol: number; /** Fuerza del ambiente y del sol. */ fuerza: number; solK: number;
  /** Niebla: dónde empieza, dónde se cierra, cuánto tapa, y cuánto separa los planos el aire. */ lejos: Terna; aire: number;
  /** 0 el de siempre, 1 noche con luna, 2 día, 3 remolino, 4 estudio, 5 ocaso, 6 vitral de sangre. */ cielo: number; nebulosa: number;
  /** Dos tonos secos (0 no), brillo de plástico, caras planas y temblor de vértices. */ bandas: number; lustre: number; facetas: number; tiembla: number;
  /** Alto de la imagen interna; 0 usa la de la pantalla. */ lineas: number;
  tinta: Terna; grosor: number; sat: number; contraste: number; expo: number; vineta: number; niveles: number; grano: number; oleo: number; pez: number; crt: number; trama: number;
  duo: readonly [Terna, Terna, Terna, number] | null; paleta: readonly number[];
  /** Cuadros por segundo de los enemigos: lo escalonado también es estilo. */ paso: number;
  /** Los dos colores del portal que lleva hacia acá y el del destello al cruzar. */ portal: Terna;
}
type Propio = Omit<Estampa, 'tinta' | 'grosor' | 'sat' | 'contraste' | 'expo' | 'vineta' | 'niveles' | 'grano' | 'oleo' | 'pez' | 'crt' | 'trama' | 'duo' | 'paleta'> & Partial<Estampa>;
const de = (id: LienzoId, p: Propio): Estampa => { const v = VARIANTES[id]; return { tinta: v.tinta, grosor: v.grosor, sat: v.sat, contraste: v.contraste, expo: v.expo, vineta: v.vineta, niveles: v.niveles, grano: v.grano, oleo: v.oleo, pez: v.pez * 0.45, crt: v.crt, trama: v.trama, duo: v.duo, paleta: v.paleta, ...p }; };
const LISO = { bandas: 0, lustre: 0, facetas: 0, tiembla: 0, lineas: 0, nebulosa: 0 };
export const ESTAMPA: Record<LienzoId, Estampa> = {
  alba: { ...LISO, motivo: 0, roca: [0, 0, 0], piso: [0, 0, 0], tono: 0, cenit: 0, niebla: 0, ambiente: 0, rebote: 0, alma: 0, sol: 0, fuerza: 1, solK: 1, lejos: [22, 190, 0.9], aire: 1, cielo: 0, tinta: [0, 0, 0], grosor: 0, sat: 1, contraste: 1, expo: 1, vineta: 0, niveles: 0, grano: 0, oleo: 0, pez: 0, crt: 0, trama: 0, duo: null, paleta: [], paso: 15, portal: [0xffd64a, 0xff5a3c, 0xfff6dc] },
  maqueta: de('maqueta', { ...LISO, motivo: 1, roca: [0x1c1230, 0x4b2f66, 0x9a6a96], piso: [0x2a1410, 0x7a4326, 0xc98a4e], tono: 0.95, cenit: 0x6f78c8, niebla: 0x2a2450, ambiente: 0x8f88d8, rebote: 0x5a2f3a, alma: 0xffb24a, sol: 0xffe2a8, fuerza: 1.25, solK: 1.25, lejos: [30, 150, 0.9], aire: 0.55, cielo: 4, expo: 1.4, paso: 12, portal: [0x7a4326, 0xffc46a, 0xffe9b8] }),
  tinta: de('tinta', { ...LISO, motivo: 2, roca: [0x14303a, 0x4f9a9c, 0xe8f0dc], piso: [0x101c26, 0x2f5f6c, 0xb8d4c4], tono: 1, cenit: 0xc8ecdc, niebla: 0x5fb0ae, ambiente: 0xa8d8d8, rebote: 0x2f5f6c, alma: 0xff3b30, sol: 0xfff8e0, fuerza: 1, solK: 1.2, lejos: [40, 220, 0.8], aire: 0.5, cielo: 4, bandas: 1, paso: 10, portal: [0x0b1a20, 0x7fe0d0, 0xff3b30] }),
  ps1: de('ps1', { ...LISO, motivo: 3, roca: [0x1a0f24, 0x4a2f5a, 0x9a7a6a], piso: [0x120c18, 0x3a2838, 0x7a5f58], tono: 0.9, cenit: 0x6a34a0, niebla: 0x43256e, ambiente: 0x7a5ab8, rebote: 0x3a1f3a, alma: 0xc8ff3a, sol: 0xd8a8ff, fuerza: 1.5, solK: 1.1, lejos: [10, 78, 0.95], aire: 1.0, cielo: 4, tiembla: 1, lineas: 300, grosor: 0, expo: 1.55, paso: 8, portal: [0x1e0f38, 0xc8ff3a, 0xe8ffb0] }),
  roja: de('roja', { ...LISO, motivo: 4, roca: [0x120410, 0x4a0f22, 0xc85a4a], piso: [0x0c030c, 0x3a0a1c, 0xa83a34], tono: 1, cenit: 0xe8303a, niebla: 0x8e0d1c, ambiente: 0xa04068, rebote: 0x4a0a18, alma: 0xffe0a0, sol: 0xff7a5a, fuerza: 1.3, solK: 1.5, lejos: [26, 170, 0.92], aire: 0.9, cielo: 6, expo: 1.5, vineta: 0.8, paso: 12, portal: [0x2a0208, 0xff2a2a, 0xffd0a0] }),
  medianoche: de('medianoche', { ...LISO, motivo: 5, roca: [0x1c1a3c, 0x646c9c, 0xd0d8e8], piso: [0x16183a, 0x4a5490, 0xb0bce0], sat: 1.12, tono: 0.95, cenit: 0x2a0f6a, niebla: 0x3a168a, ambiente: 0x7a8cf0, rebote: 0x4a1f8a, alma: 0xffb040, sol: 0xc8d8ff, fuerza: 1.1, solK: 1.15, lejos: [30, 200, 0.85], aire: 0.7, cielo: 1, nebulosa: 0x8a1fc0, lustre: 0.9, expo: 1.12, paso: 15, portal: [0x2a0f6a, 0x9ab0ff, 0xfff2d0] }),
  damero: de('damero', { ...LISO, motivo: 6, roca: [0x2a1470, 0x6a48c8, 0xe0c8ff], piso: [0x24106a, 0x7a50d8, 0xf6ecff], tono: 1, cenit: 0xa040e0, niebla: 0x5a28c0, ambiente: 0xa898ff, rebote: 0x7a30b0, alma: 0xffe04a, sol: 0xfff0ff, fuerza: 1, solK: 1.1, lejos: [34, 210, 0.85], aire: 0.6, cielo: 3, nebulosa: 0xf048d8, lustre: 1.2, lineas: 540, crt: 0.32, expo: 1.05, paso: 12, portal: [0x3a18a0, 0xff6ae0, 0xffffff] }),
  cuento: de('cuento', { ...LISO, motivo: 7, roca: [0x1e2a30, 0x8a6e58, 0xecd2a0], piso: [0x16382c, 0x4f8a48, 0xd2dc84], tono: 0.95, cenit: 0xc0ecc8, niebla: 0x7cc0ae, ambiente: 0x9ad8cc, rebote: 0x2a5a5a, alma: 0xff9a4a, sol: 0xfff0b8, fuerza: 1.25, solK: 1.3, lejos: [18, 170, 0.92], aire: 1.15, cielo: 2, nebulosa: 0xe8f4d0, expo: 1.22, paso: 10, portal: [0x1a4a48, 0xb8e08a, 0xfff6c0] }),
  crepusculo: de('crepusculo', { ...LISO, motivo: 8, roca: [0x3d3a5a, 0x8580ab, 0xe0c4d6], piso: [0x33443f, 0x6f8a66, 0xc8c89a], tono: 1, cenit: 0xeecad6, niebla: 0xa29ec6, ambiente: 0xc0b8e0, rebote: 0x7a7098, alma: 0xf0c27a, sol: 0xffd8c0, fuerza: 1.1, solK: 1.05, lejos: [22, 170, 0.95], aire: 1.05, cielo: 5, nebulosa: 0xf0c27a, lineas: 360, paso: 10, portal: [0x514c73, 0xf0c27a, 0xf6ecdf] }),
  verde: de('verde', { ...LISO, motivo: 9, roca: [0x141a08, 0x5a6a28, 0xd0d890], piso: [0x10140a, 0x48522a, 0xb0b078], tono: 1, cenit: 0x56682a, niebla: 0x46561c, ambiente: 0xb0c070, rebote: 0x3a4418, alma: 0xff5a7a, sol: 0xf0ffb8, fuerza: 1.45, solK: 1, lejos: [18, 120, 0.93], aire: 0.8, cielo: 4, tiembla: 0.6, lineas: 400, grosor: 0, expo: 1.3, vineta: 0.8, paso: 8, grano: 0.05, portal: [0x1a240c, 0xc8f04a, 0xf0ffb8] }),
  sol: de('sol', { ...LISO, motivo: 10, roca: [0xb05a4a, 0xf2a878, 0xfff0d8], piso: [0x4a7a9a, 0xb8c4c8, 0xf4ecdc], tono: 1, cenit: 0x2a90f0, niebla: 0xb8e4fa, ambiente: 0xb8d8f4, rebote: 0x6aa8b8, alma: 0xff4a8a, sol: 0xfff0c8, fuerza: 1.15, solK: 1.35, lejos: [50, 320, 0.8], aire: 0.45, cielo: 2, nebulosa: 0xffffff, bandas: 1, paso: 15, portal: [0x2a90f0, 0xffe04a, 0xffffff] }),
  taller: de('taller', { ...LISO, motivo: 11, roca: [0x3a3640, 0x8a8078, 0xe8dcc8], piso: [0x2c2a34, 0x5a5660, 0xb0a8a8], tono: 1, cenit: 0xc8c4c0, niebla: 0x4a4a50, ambiente: 0xc8c8d8, rebote: 0x6a5a58, alma: 0xff7a3a, sol: 0xffecd0, fuerza: 1.15, solK: 1.35, lejos: [34, 170, 0.9], aire: 0.6, cielo: 4, facetas: 1, expo: 1.12, paso: 12, portal: [0x4a4a50, 0xff7a3a, 0xfff0d8] }),
};

/** Lo que comparten el castillo, los enemigos y el arma. */
/** El agua de cada mundo: fondo, reflejo y espuma. */
const AGUA: Record<LienzoId, [number, number, number]> = { alba: [0x0c80b8, 0x9efff2, 0xffffff], medianoche: [0x20249a, 0x6a86ff, 0xdcd8ff], cuento: [0x188a8e, 0x9af4cc, 0xf6ffe6], sol: [0x1678e4, 0x74e4ff, 0xffffff], tinta: [0x0b3d4a, 0x36a8a8, 0xe6fff6], crepusculo: [0x5c5a9c, 0xd0a0c4, 0xffeadc], roja: [0x34061a, 0x96183a, 0xffcbb8], verde: [0x2c5210, 0xa4d440, 0xeeffb8], ps1: [0x203c58, 0x5c90a8, 0xc0d0c8], maqueta: [0x1f88a4, 0x98e6dc, 0xfff8e8], damero: [0x5614b4, 0xff60d4, 0xfff0ff], taller: [0x143c58, 0x3c9cb4, 0xf4ecdc] };
export const L = {
  /** Agua del mundo: fondo, reflejo y espuma. */ uAgua: { value: [new Color(), new Color(), new Color()] },
  uMotivo: { value: 0 }, uTono: { value: 0 }, uRoca: { value: [new Color(), new Color(), new Color()] }, uPiso: { value: [new Color(), new Color(), new Color()] },
  uBan: { value: 0 }, uLustre: { value: 0 }, uFac: { value: 0 }, uTiembla: { value: new Vector2() }, uCie: { value: 0 }, uNeb: { value: new Color() }, uPuntos: { value: 6 },
};
/** Lo que toca al revelado. */
export const R = {
  uGro: { value: 0 }, uTin: { value: new Vector3() }, uSat: { value: 1 }, uCon: { value: 1 }, uExp: { value: 1 }, uVin: { value: 0 }, uNiv: { value: 0 }, uGra: { value: 0 }, uOle: { value: 0 }, uPez: { value: 0 }, uCrt: { value: 0 }, uTra: { value: 0 }, uDuo: { value: 0 }, uDA: { value: new Vector3() }, uDB: { value: new Vector3() }, uDC: { value: new Vector3() }, uNP: { value: 0 }, uPal: { value: Array.from({ length: 16 }, () => new Vector3()) }, uEs: { value: 0 },
};
export let actual: LienzoId = 'alba';
/** Deja puesto un mundo. Lo que depende de la hora (luz, niebla, cielo) lo sigue llevando la escena. */
export function vestir(id: LienzoId): Estampa {
  const e = ESTAMPA[id]; actual = id; AGUA[id].forEach((h, i) => L.uAgua.value[i].setHex(h, NoColorSpace)); L.uMotivo.value = e.motivo; L.uTono.value = e.tono; e.roca.forEach((h, i) => L.uRoca.value[i].set(h)); e.piso.forEach((h, i) => L.uPiso.value[i].set(h));
  L.uBan.value = e.bandas; L.uLustre.value = e.lustre; L.uFac.value = e.facetas; L.uTiembla.value.set(e.tiembla ? 210 / e.tiembla : 0, e.tiembla ? 130 / e.tiembla : 0); L.uCie.value = e.cielo; L.uNeb.value.set(e.nebulosa);
  R.uEs.value = id === 'alba' ? 0 : 1; R.uGro.value = e.grosor; R.uTin.value.set(...e.tinta); R.uSat.value = e.sat; R.uCon.value = e.contraste; R.uExp.value = e.expo; R.uVin.value = e.vineta; R.uNiv.value = e.niveles; R.uGra.value = e.grano; R.uOle.value = e.oleo; R.uPez.value = e.pez; R.uCrt.value = e.crt; R.uTra.value = e.trama; R.uDuo.value = e.duo ? e.duo[3] : 0; if (e.duo) { R.uDA.value.set(...e.duo[0]); R.uDB.value.set(...e.duo[1]); R.uDC.value.set(...e.duo[2]); }
  R.uNP.value = e.paleta.length; e.paleta.forEach((h, i) => R.uPal.value[i].set(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255)); return e;
}

/** La obra de cada mundo sobre el mismo muro: papel tapiz, azulejo, arquería, damero… `v` es cuánto se nota de lejos: los dibujos finos se apagan solos y no parpadean. */
export const OBRA = /* glsl */ `
uniform int uMotivo; uniform vec3 uRoca[3], uPiso[3]; uniform float uTono, uBan, uLustre, uFac, uPuntos;
vec3 rampa(vec3 a, vec3 b, vec3 c, float l){ l = clamp(l,0.,1.); return l < .5 ? mix(a,b,l*2.) : mix(b,c,l*2.-1.); }
float ajedrez(vec2 p){ vec2 w = fwidth(p)+.001, i = 2.*(abs(fract((p-.5*w)*.5)-.5)-abs(fract((p+.5*w)*.5)-.5))/w; return .5-.5*i.x*i.y; }
float linea(float x, float w){ float f = fwidth(x)+.0001; return (1.-smoothstep(w-f*.5,w+f, .5-abs(fract(x)-.5)))*clamp(1.6-f*3.,0.,1.); }
float junta(vec2 p, vec2 w){ return max(linea(p.x,w.x),linea(p.y,w.y)); }
vec3 obra(vec3 base, vec2 s, float muro, float arriba, float bajo, float alto, vec3 p, inout float espejo){
  float l = clamp(sqrt(max(dot(base,vec3(.35,.5,.15)),0.))*1.25,0.,1.), v = clamp(1.4-fwidth(s.x)*9.-fwidth(s.y)*9.,0.,1.), n = ruido(s*.7), k = l; vec3 a = muro > .5 ? uRoca[0] : uPiso[0], b = muro > .5 ? uRoca[1] : uPiso[1], c = muro > .5 ? uRoca[2] : uPiso[2]; bool sala = muro > .5 && bajo > 3.; espejo = arriba;
  if (uMotivo == 1) { // casa de muñecas: zócalo de madera, papel a rayas con rombos y piso de tablas
    if (muro > .5) { if (sala && alto < 1.25) { vec2 q = vec2(s.x/.9,(alto-.12)/1.); float m = max(linea(q.x,.06), step(1.08,alto)*.0); k = .42+.16*l; k = mix(k,.18,m*v); float z = step(.17,abs(fract(q.x)-.5)*2.-.5+.0); vec2 f = abs(vec2(fract(q.x)-.5,q.y-.46)); float ma = max(f.x-.30,f.y-.30); k = mix(k,k*.72,smoothstep(.02,.0,abs(ma))*v); k = mix(k,.78,step(1.14,alto)); a = uPiso[0]; b = uPiso[1]; c = uPiso[2]; }
      else { float r = step(.5,fract(s.x*1.1)); vec2 g = vec2(s.x*1.1-.25, s.y*.9), i = floor(g*2.); vec2 q = abs(fract(vec2(s.x*2.2-.0,s.y*1.3+.5*mod(floor(s.x*2.2),2.)))-.5); float ro = step(q.x*1.15+q.y,.30)*step(.15,q.x*1.15+q.y); k = .40+.16*r+.10*(l-.5)+.24*ro*v; if (sala && alto < 1.34) k = .1; } }
    else if (arriba > .5) { float t = floor(s.x*2.6), y = s.y*.32+h21(vec2(t,3.)); k = .34+.30*h21(vec2(t,floor(y)))+.22*(ruido(vec2(s.x*14.,s.y*1.1+t*5.))-.5); k = mix(k,.06,max(linea(s.x*2.6,.05),linea(y,.012))*v); } }
  else if (uMotivo == 2) { // tinta: planos lisos, manchas grandes y rayado a pluma
    float m = ruido(s*.16+3.), ra = linea((s.x+s.y)*3.4+n*.5,.13)*smoothstep(.60,.70,ruido(s*.35+9.)); k = muro > .5 ? .55+.45*step(.42,m) : .40+.3*step(.5,m); k = mix(k,.0,ra*.9*v); if (muro > .5) { vec2 q = vec2(s.x*.5+.5*mod(floor(s.y),2.),s.y); float la = junta(q,vec2(.018,.036))*step(.55,h21(floor(q)+4.)); k = mix(k,.05,la*v); } else if (arriba > .5) k = mix(k,.05,junta(s*.4,vec2(.012))*v); }
  else if (uMotivo == 3) { vec2 q = floor(s*8.)/8.; float t = ruido(q*1.7)*.55+ruido(q*5.)*.3, h = ruido(vec2(q.x*2.4,q.y*.25))*.5; k = l*.55+t*.45; if (muro > .5) { vec2 g = vec2(q.x*.5+.5*mod(floor(q.y*.8),2.),q.y*.8); k = mix(k,.04,junta(g,vec2(.06,.10))); k *= 1.-.5*smoothstep(.4,.62,h); } else k = mix(k,.05,junta(q*.7,vec2(.06))); }
  else if (uMotivo == 4) { // arquería ciega: ojivas negras con el canto encendido; piso de losas en rombo
    if (muro > .5) { float P = 2.6, y = sala ? alto : mod(s.y,6.), H = sala ? min(bajo*.78,6.4) : 5.; vec2 q = vec2((fract(s.x/P)-.5)*P, y); float an = .86, t = max(q.y-(H-1.7),0.), w = an*(1.-pow(t/1.7,1.7)); float d = q.y > H ? 1. : abs(q.x)-w; d = max(d, .5-q.y); k = .34+.16*l; float in0 = smoothstep(.02,-.02,d); k = mix(k,.02+.10*smoothstep(H,0.,q.y),in0); k = mix(k,.92,smoothstep(.10,.03,abs(d-.06))*v); k = mix(k,.6,smoothstep(.07,.02,abs(d-.30))*v*.7); float ma = max(smoothstep(.05,.02,abs(q.x)), smoothstep(.05,.02,abs(q.y-H*.55))); k = mix(k,.42,ma*in0*v); k = mix(k,.55,linea(s.x/P,.05)*v); }
    else { vec2 q = mat2(.707,.707,-.707,.707)*s*.62; k = .22+.42*ajedrez(q)+.12*(l-.5); k = mix(k,.02,junta(q,vec2(.03))*v); } espejo = arriba*.7; }
  else if (uMotivo == 5) { // sillares grandes, abombados y mojados
    vec2 g = muro > .5 ? vec2(s.x/1.7+.5*mod(floor(s.y/.95),2.),s.y/.95) : vec2(s.x/1.25+.5*mod(floor(s.y/1.25),2.),s.y/1.25), f = abs(fract(g)-.5)*2.; float r = pow(max(f.x,f.y),5.); k = .52+.2*(h21(floor(g))-.5)+.24*(l-.5)+.16*(1.-r)*(fract(g.y)); k = mix(k,.03,smoothstep(.93,.99,max(f.x,f.y))*v); espejo = (1.-r)*(.35+.65*arriba)*(.6+.8*n); }
  else if (uMotivo == 6) { // damero y ondas de Op Art
    if (muro < .5) { float q = ajedrez(s*.5); k = q*.94+.03; espejo = 1.; } else { float o = s.y*1.15+sin(s.x*.9)*.55+sin(s.x*.35+1.)*.5; float w = fwidth(o); float t = smoothstep(.5-w,.5+w,abs(fract(o*.5)*2.-1.)); k = mix(.40,.16+.44*t,clamp(1.3-w*3.,0.,1.)); if (sala && alto < .9) k = ajedrez(vec2(s.x,alto)/.45)*.95; espejo = .5; } }
  else if (uMotivo == 7) { // pinceladas largas, hojas en los bordes de arriba y musgo
    float t = ruido(vec2(s.x*1.1+s.y*.6,s.y*3.2))*.6+ruido(s*4.)*.25; k = .18+.42*l+.38*(t-.35); if (muro > .5) { float h = ruido(vec2(s.x*2.4,4.))*1.1+.35+.3*ruido(vec2(s.x*7.,2.)); if (bajo-alto < h && bajo > .8) { a = uPiso[0]; b = uPiso[1]; c = uPiso[2]; k = .35+.5*step(.5,ruido(s*6.))-.25*smoothstep(h*.5,h,bajo-alto); } k *= sala ? .55+.45*smoothstep(0.,3.,alto) : 1.; } else k += .12*step(.6,ruido(s*2.6)); }
  else if (uMotivo == 8) { // ladrillo gastado y hiedra
    if (muro > .5) { vec2 g = vec2(s.x*1.25+.5*mod(floor(s.y*2.5),2.),s.y*2.5); k = .46+.22*(h21(floor(g))-.5)+.12*l; k = mix(k,.24,junta(g,vec2(.04,.08))*v); float h = 3.4*pow(ruido(vec2(s.x*.45,8.)),2.2)+.5*ruido(vec2(s.x*3.,1.)); if (bajo-alto < h && bajo > 1.) { a = uPiso[0]; b = uPiso[1]; c = uPiso[2]; k = .15+.6*ruido(floor(s*9.)*.7); } }
    else { k = .32+.3*l+.3*(ruido(s*1.6)-.4); k = mix(k,k*.6,junta(s*.55+.5*floor(s.y*.55),vec2(.03))*v*step(.35,n)); } }
  else if (uMotivo == 9) { // azulejo de baño con mugre que chorrea; linóleo
    if (muro > .5) { vec2 g = s*2.6; k = .74+.10*(h21(floor(g))-.5); if (sala && alto < 2.1) k = .52+.10*(h21(floor(g))-.5); float ro = step(.965,h21(floor(g)+8.)); k = mix(k,.16,ro); k = mix(k,.20,junta(g,vec2(.045))*v); float ch = ruido(vec2(s.x*3.,1.))*ruido(vec2(s.x*.6,5.)); k *= 1.-.75*smoothstep(.18,.5,ch)*smoothstep(0.,1.5,alto)*(.6+.4*ruido(s*vec2(5.,.7))); if (sala && abs(alto-2.18) < .08) k = .06; }
    else { k = .30+.34*ajedrez(s*1.25)+.14*(l-.5); k *= .7+.5*n; } espejo = .35; }
  else if (uMotivo == 10) { // estuco con zócalo de color y vereda
    if (muro > .5) { float m = ruido(s*.22+5.); k = .86+.14*step(.45,m); if (sala && alto < 1.3+.0) k = .02+.10*step(.45,m); if (sala && abs(alto-1.4) < .1) k = .5; float d = step(.80,ruido(s*.55+20.))*step(1.6,alto); if (d > .5) { vec2 g = vec2(s.x*1.6+.5*mod(floor(s.y*3.2),2.),s.y*3.2); k = mix(.34,.12,junta(g,vec2(.06,.1))*v); } }
    else { k = .72+.14*(h21(floor(s*.5))-.5); k = mix(k,.22,junta(s*.5,vec2(.02))*v); } }
  else if (uMotivo == 11) { // facetas: triángulos grandes, cada uno de un solo valor
    vec2 g = s/(muro > .5 ? 1.9 : 2.4); g += (vec2(ruido(floor(g)+.5),ruido(floor(g)+7.5))-.5)*.0; vec2 i = floor(g), f = fract(g); float di = mod(i.x+i.y,2.) > .5 ? step(f.x,f.y) : step(1.-f.x,f.y); k = (muro > .5 ? .50 : .42)+.34*(h21(i*2.+di*5.3)-.5); if (sala && alto < .35) k = .12; }
  vec3 r = rampa(a,b,c,k); return mix(base, r, uTono);
}`;
/** La luz de cada mundo sobre un color ya alumbrado: dos tonos secos con trama de imprenta en el medio, y brillo de plástico mojado. */
export const LUCES = /* glsl */ `
vec3 seca(vec3 c, vec3 color, float fuerte){ if (uBan < .5) return c; float B = max(dot(color,vec3(.3,.55,.15)),.004), q = dot(c,vec3(.3,.55,.15))/B; vec2 t = mat2(.707,.707,-.707,.707)*gl_FragCoord.xy/uPuntos; float pu = length(fract(t)-.5), e = smoothstep(.34,.72,q), m = e > .98 ? 1. : e < .02 ? 0. : step(pu, .66*e+.04); vec3 som = mix(vec3(.30,.42,.62),vec3(.42,.36,.62),step(9.5,float(uMotivo))); return color*mix(som,vec3(1.04),m)*fuerte; }`;
