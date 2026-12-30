// El cuerpo de lo que se ve: todo lo grande que viste una sala también choca. Los adornos llevan el bulto con que los talla `render/paisaje.ts`, y los muebles
// del castillo se ubican acá para que la vista (`render/decorado.ts`) los dibuje donde de verdad están. Lo chico (pasto, cirios, cascotes) y lo blando (hojas, telas, cadenas) se atraviesa.
import { Azar } from './azar.ts';
import { enBarra } from './barras.ts';
import { aConector, seTocan, type Colocado, type Levantado } from './castillo.ts';
import type { Mundo } from './colision.ts';
import type { Adorno, Caja3, Region } from './obra.ts';
import { enRiel } from './rieles.ts';
import { dist, mas, mezcla, v3, type V3 } from './vec.ts';

const TAU = Math.PI * 2, Y = v3(0, 1);
type Bulto = (ps: V3[]) => void;
/** Tronco de `n` lados entre dos alturas, en el frente propio de la pieza. */
const tronco = (r0: number, y0: number, r1: number, y1: number, n = 6, x = 0, z = 0): V3[] => [[r0, y0], [r1, y1]].flatMap(([r, y]) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * TAU; return v3(x + Math.sin(a) * r, y, z + Math.cos(a) * r); }));
/** Caja: centro en planta, base y medidas enteras. */
const caja = (x: number, y: number, z: number, sx: number, sy: number, sz: number): V3[] => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => v3(x + (i & 1 ? 0.5 : -0.5) * sx, y + (i & 2 ? sy : 0), z + (i & 4 ? 0.5 : -0.5) * sz));

/** Qué ocupa cada adorno, con sus medidas: ancho, alto y fondo. */
const CUERPO: Partial<Record<Adorno['t'], (b: Bulto, w: number, h: number, f: number, d: string) => void>> = {
  arbol: (b, w, h) => { b(tronco(w * 0.15, -0.1, w * 0.1, h * 0.45)); },
  farol: (b, _w, h) => { b(tronco(0.2, 0, 0.16, h * 0.82)); b(caja(0, h * 0.82, 0, 0.7, h * 0.24, 0.7)); },
  hongo: (b, w, h) => { b(tronco(w * 0.24, -0.1, w * 0.2, h * 0.64)); b([...tronco(w * 0.9, h * 0.64, w * 0.78, h * 0.86, 8), ...tronco(w * 0.4, h * 1.02, w * 0.4, h * 1.03, 8).slice(8)]); },
  cristal: (b, w, h, _f, d) => { if (d === 'muro') b([...caja(0, -w * 0.45, 0, w * 0.9, w * 0.9, 0.1), ...caja(0, -w * 0.14, h * 0.72, w * 0.28, w * 0.28, 0.1)]); else b(tronco(w * 0.5, -0.1, w * 0.22, h * 0.8)); },
  fuente: (b, w, h) => { b(tronco(w * 0.3, h * 0.66, w * 0.46, h * 0.78, 8)); },
  toldo: (b, w, h, f) => { for (const s of [-1, 1]) for (const z of [-1, 1]) b(caja(s * w * 0.46, -1.1, z * f * 0.42, 0.16, h + 1.1, 0.16)); b([[-1, h + 0.64, -0.5], [1, h + 0.64, -0.5], [-1, h + 0.04, 0.62], [1, h + 0.04, 0.62]].flatMap(([x, y, z]) => [v3((x * w) / 2, y, z * f), v3((x * w) / 2, y - 0.14, z * f)])); },
  canon: (b, _w, _h, f) => { b(caja(0, 0, f * 0.16, 0.9, 0.6, f * 1.12)); },
  cerca: (b, w) => { for (const s of [-1, 1]) b(caja(s * (3.6 + w / 4), 0, 0, w / 2, 1.3, 0.22)); },
  fuego: (b, w, h) => { b(tronco(w * 0.28, -h * 0.8, w * 0.66, 0.2)); },
  faro: (b, w, h) => { b(tronco(w * 0.38, 0, w * 0.38, h * 0.74, 8)); },
  casa: (b, w, h, f) => { b(caja(w * 0.27, h + 0.9, -f * 0.18, 1.1, 3.55, 1.1)); }, // el tiro de la chimenea; las paredes y el techo ya son piedra
};
/** Lo que rebota: a qué altura está la piel, de qué ancho es y hasta cuántos metros manda. */
const REBOTA: Partial<Record<Adorno['t'], (w: number, h: number, f: number) => { y: number; r: number; alza: number }>> = {
  hongo: (w, h) => ({ y: h * 1.02, r: w * 0.86, alza: 5 }), toldo: (w, h, f) => ({ y: h + 0.32, r: Math.min(w, f * 1.1) * 0.55, alza: 4.2 }),
};
/** Con cuánta fuerza se sale para subir `alza` metros. */ const fuerza = (alza: number): number => Math.sqrt(2 * 22 * alza);

/** Le da cuerpo a los adornos de un tramo recién levantado. Va en el mismo marco que la vista: gira con la sala y, en una sala espejada, el adorno se da vuelta pero no se espeja. */
export function encarnar(L: Levantado, c: Colocado, M: (p: V3) => V3): void {
  for (const a of c.dato.adornos) {
    const f = CUERPO[a.t]; if (!f) continue; const o = M(a.p), g = (c.espejo ? -(a.yaw ?? 0) : a.yaw ?? 0) + (c.q * Math.PI) / 2, s = Math.sin(g), k = Math.cos(g), en = (p: V3): V3 => v3(o.x + p.x * k + p.z * s, o.y + p.y, o.z - p.x * s + p.z * k);
    f((ps) => { bulto(L.mundo, c.i, ps.map(en)); }, a.e.x, a.e.y, a.e.z, a.d ?? '');
    const q = REBOTA[a.t]?.(a.e.x, a.e.y, a.e.z); if (q) L.porTramo[c.i].push({ t: 'tambor', tramo: c.i, c: en(v3(0, q.y)), r: q.r, vel: fuerza(q.alza), toca: 9, forma: a.t as 'hongo' | 'toldo', tam: { ...a.e }, yaw: g });
  }
}
function bulto(m: Mundo, tramo: number, ps: V3[]): void { const a = v3(1e9, 1e9, 1e9), b = v3(-1e9, -1e9, -1e9); for (const p of ps) for (const k of ['x', 'y', 'z'] as const) { a[k] = Math.min(a[k], p[k]); b[k] = Math.max(b[k], p[k]); } m.agregar({ c: mezcla(a, b, 0.5), ejes: [v3(1), Y, v3(0, 0, 1)], h: v3((b.x - a.x) / 2, (b.y - a.y) / 2, (b.z - a.z) / 2), mat: 'bulto', tramo, casco: ps }); }

// ── Los muebles del castillo ──
export type MuebleId = 'altar' | 'celda' | 'estante' | 'sarcofago' | 'candelabro' | 'cirios' | 'horno' | 'compuerta' | 'astillero';
/** Ancho, alto y fondo de cada mueble; nace contra la pared y sale hacia la sala. */
export const MEDIDA: Record<MuebleId, [number, number, number]> = { altar: [6.4, 7.6, 1.7], celda: [4.6, 5.4, 0.9], estante: [4.4, 6.4, 0.95], sarcofago: [3, 6.2, 1.1], candelabro: [1.7, 3.1, 1.2], cirios: [1.3, 0.8, 1.2], horno: [3.8, 7.4, 0.55], compuerta: [5, 8.6, 0.6], astillero: [4.4, 6.2, 0.5] };
/** Lo que se toca de cada uno: [x, y, z, ancho, alto, fondo], con z desde el muro. Los cirios son velas en el piso: no chocan. */
const TOCA: Record<MuebleId, [number, number, number, number, number, number][]> = {
  altar: [[0, 0, 0.85, 6.1, 0.5, 1.7], [0, 0.5, 0.58, 4.3, 1.2, 1.16], [0, 1.7, 0.2, 3.9, 4.4, 0.4]], celda: [[0, 0, 0.32, 4.5, 4.4, 0.64]], estante: [[0, 0, 0.4, 4.3, 6.2, 0.8]], sarcofago: [[0, 0, 0.55, 2.7, 0.6, 1.1], [0, 0.6, 0.38, 2.2, 5.1, 0.76]],
  candelabro: [[0, 0, 0.6, 0.44, 2.4, 0.44]], cirios: [], horno: [[0, 0, 0.25, 3.7, 3.7, 0.5]], compuerta: [[0, 0, 0.28, 4.9, 7, 0.56]], astillero: [[0, 0, 0.24, 4.3, 6, 0.48]],
};
export interface Mueble { k: MuebleId; tramo: number; /** Dónde se apoya, y hacia dónde mira. */ p: V3; n: V3; b: Caja3; /** Lleva luz de verdad, en este punto. */ luz?: V3 }
interface Ajuar { foco: MuebleId; pie: MuebleId }
const CAPILLA: Ajuar = { foco: 'altar', pie: 'sarcofago' }, CALABOZO: Ajuar = { foco: 'celda', pie: 'celda' }, ARCHIVO: Ajuar = { foco: 'altar', pie: 'estante' };
/** Para qué usa cada sala la gente de adentro. `cripta` se amuebla como una capilla y se distingue por lo que cuelga. */
export const OFICIO: Record<string, 'capilla' | 'calabozo' | 'archivo' | 'cripta'> = {
  zaguan: 'capilla', comedor: 'capilla', biblioteca: 'capilla', escalinata: 'capilla', cocina: 'calabozo', raiz: 'capilla', fundicion: 'capilla', crisol: 'capilla', organo: 'capilla', nudo: 'capilla', arenaFragua: 'capilla', arenaAltaFragua: 'capilla', arenaAltaFilo: 'capilla', arenaAltaViento: 'archivo', arenaAltaTemple: 'cripta', arenaFilo: 'capilla', chimenea: 'calabozo', martillos: 'calabozo', salonColgante: 'calabozo', valvulas: 'calabozo', esclusas: 'calabozo', vaina: 'calabozo', ramaPozo: 'calabozo', ramaPasillo: 'calabozo', caida: 'calabozo',
  galeria: 'archivo', campanario: 'archivo', telar: 'archivo', reloj: 'archivo', arenaViento: 'archivo', ramaPuente: 'archivo', cuba: 'cripta', cisterna: 'cripta', acequia: 'cripta', noria: 'cripta', hojas: 'cripta', horqueta: 'cripta', arenaTemple: 'cripta',
};
const AJUAR = { capilla: CAPILLA, calabozo: CALABOZO, archivo: ARCHIVO, cripta: CAPILLA }, PIES: Record<Region, MuebleId[]> = { fragua: ['horno'], viento: [], temple: ['compuerta'], filo: ['astillero'] };

/** Una cara interior de muro: normal hacia la sala, derecha, centro del largo sobre el plano y alturas. */
export interface Cara { n: V3; r: V3; c: V3; l: number; y0: number; y1: number }
export const cubo = (p: V3, x: number, y: number, z: number): Caja3 => ({ min: v3(p.x - x, p.y - y, p.z - z), max: v3(p.x + x, p.y + y, p.z + z) });
export const enCara = (k: Cara, x: number, y: number, z: number): V3 => { const p = mas(mas(k.c, k.r, x), k.n, z); return v3(p.x, y, p.z); };
export const bultoEn = (k: Cara, x: number, y: number, w: number, h: number, d: number): Caja3 => { const a = enCara(k, x - w / 2, y, 0.02), b = enCara(k, x + w / 2, y, d); return { min: v3(Math.min(a.x, b.x), y, Math.min(a.z, b.z)), max: v3(Math.max(a.x, b.x), y + h, Math.max(a.z, b.z)) }; };
export interface Piedra { mat: string; h: V3; c: V3; llano: boolean; b: Caja3 }
/** Los sólidos de un tramo con su caja recta: lo que ya ocupa lugar. */
export const piedras = (m: Mundo, i: number): Piedra[] => m.solidos.filter((s) => s.tramo === i && s.mat !== 'bulto').map((s) => { const e = (k: 'x' | 'y' | 'z'): number => Math.abs(s.ejes[0][k]) * s.h.x + Math.abs(s.ejes[1][k]) * s.h.y + Math.abs(s.ejes[2][k]) * s.h.z, h = v3(e('x'), e('y'), e('z')); return { mat: s.mat, h, c: s.c, llano: s.ejes[1].y > 0.99, b: cubo(s.c, h.x, h.y, h.z) }; });
/** Las paredes de la sala, de la más grande a la más chica. */
export function caras(m: Mundo, c: Colocado, ss: Piedra[]): Cara[] {
  const l: Cara[] = [], V = c.vols[0], cx = (V.min.x + V.max.x) / 2, cz = (V.min.z + V.max.z) / 2; // los paños en diagonal y los de una torre redonda miran hacia el centro
  for (const s of m.solidos) { if (s.tramo !== c.i || s.mat !== 'muro' || s.casco || Math.abs(s.h.z - 0.5) > 0.01 || s.h.x < 2 || s.h.y < 2.2) continue; const e = s.ejes[2], recto = Math.abs(e.x) < 0.01 || Math.abs(e.z) < 0.01, orilla = Math.min(s.c.x - V.min.x, V.max.x - s.c.x, s.c.z - V.min.z, V.max.z - s.c.z) < 0.9; if (recto && orilla) continue; const sg = (cx - s.c.x) * e.x + (cz - s.c.z) * e.z > 0 ? 1 : -1, n = v3(e.x * sg, 0, e.z * sg); l.push({ n, r: v3(n.z, 0, -n.x), c: v3(s.c.x + n.x * 0.5, 0, s.c.z + n.z * 0.5), l: s.h.x * 2 - 0.5, y0: s.c.y - s.h.y, y1: s.c.y + s.h.y }); }
  for (const s of ss) { if (s.mat !== 'muro' || s.h.y < 2.2) continue; const ya = new Set<string>(); /* dos volúmenes pegados comparten plano: el mismo muro no se viste dos veces */ for (const v of c.vols) for (const k of ['x', 'z'] as const) { if (s.h[k] > 0.85) continue; const o = k === 'x' ? 'z' : 'x'; for (const [lado, sg] of [['min', 1], ['max', -1]] as const) if (s.h[o] >= 2 && Math.abs(s.b[lado][k] - v[lado][k]) < 0.05 && !ya.has(k + lado)) { ya.add(k + lado); const n = k === 'x' ? v3(sg) : v3(0, 0, sg), p = v3(s.c.x, 0, s.c.z); p[k] = s.c[k] + sg * s.h[k]; l.push({ n, r: v3(n.z, 0, -n.x), c: p, l: s.h[o] * 2, y0: s.b.min.y, y1: s.b.max.y }); } } }
  return l.sort((a, b) => b.l * (b.y1 - b.y0) - a.l * (a.y1 - a.y0));
}
/** Dónde no va nada y por dónde pasa quien juega. `fijas`: cuántas de las vedas tampoco dejan pasar una pilastra. */
export interface Vedado { veda: Caja3[]; paso: V3[]; fijas: number }
export function vedar(lev: Levantado, c: Colocado, ss: Piedra[]): Vedado {
  const veda: Caja3[] = [], paso: V3[] = [], i = c.i;
  for (const k of [...c.dato.entradas, ...c.dato.salidas]) veda.push(cubo(mas(aConector(c, k).p, Y, 3), 4.4, 3.8, 4.4)); for (const s of lev.sellos) if (s.tramo === i) veda.push(cubo(mas(s.p, Y, 3.2), 3.2, 3.6, 3.2));
  for (const { a, tramo } of lev.adornos) if (tramo === i) { const al = a.t === 'cadena' ? a.e.y / 2 : 0; veda.push(cubo(mas(a.p, Y, al), Math.max(1, a.e.x), al || Math.max(1, a.e.y), Math.max(1, a.e.z))); }
  for (const s of ss) if (s.mat === 'correr') veda.push(cubo(s.c, s.h.x + 0.6, s.h.y + 0.6, s.h.z + 0.6)); const fijas = veda.length;
  for (const p of lev.porTramo[i]) {
    if (p.t === 'andamio') veda.push(cubo(mas(p.c, Y, p.rec / 2), p.h.x + 0.5, p.h.y + p.rec / 2 + 1, p.h.z + 0.5)); else if (p.t === 'viento') veda.push(p.caja); else if (p.t === 'prensa') veda.push(cubo(mas(p.c, Y, p.recorrido / 2), p.h.x + 0.4, p.h.y + p.recorrido / 2, p.h.z + 0.4)); else if (p.t === 'cuchilla') veda.push(cubo(p.c, p.largo + 0.4, p.largo + 0.4, p.largo + 0.4));
    else if (p.t === 'tambor') continue; else if (p.t === 'vapor') veda.push(cubo(mas(p.c, Y, p.alto / 2), p.r + 0.6, p.alto / 2, p.r + 0.6)); else if (p.t === 'flota') veda.push(cubo(mas(p.c, Y, p.rec / 2), p.h.x, p.h.y + p.rec / 2 + 2, p.h.z)); else if (p.t === 'fragil') veda.push(cubo(mas(p.c, Y, 1.4), p.h.x, 1.6, p.h.z));
  }
  for (const r of lev.rutas[i]) for (let q = 1; q < r.length; q++) { const n = Math.max(1, Math.ceil(dist(r[q - 1].p, r[q].p))); for (let k = 0; k <= n; k++) paso.push(mas(mezcla(r[q - 1].p, r[q].p, k / n), Y, 1.4)); }
  for (const r of lev.rieles) if (r.tramo === i) for (let s = 0; s <= r.largo; s++) paso.push(mas(enRiel(r, s).p, Y, 1.2)); for (const b of lev.barras) if (b.tramo === i) for (let s = -b.largo / 2; s <= b.largo / 2; s++) for (const f of [-2, 0, 2]) paso.push(mas(mas(enBarra(b, s), b.n, f), Y, -1.2)); for (const p of lev.puestos[i]) paso.push(mas(p.p, Y, 1.2)); for (const d of lev.discos) if (d.tramo === i) paso.push(d.p); for (const a of lev.anclas) if (a.tramo === i) paso.push(a.p);
  return { veda, paso, fijas };
}
/** ¿Tapa el camino, un riel, una puerta u otro sólido? `m`: aire que se le deja al que pasa. */
export const choca = (V: Vedado, ss: Piedra[] | null, b: Caja3, m: number): boolean => V.veda.some((v) => seTocan(b, v)) || (!!ss && ss.some((s) => s.mat !== 'invisible' && seTocan(b, s.b, 0.04))) || V.paso.some((p) => p.x > b.min.x - m && p.x < b.max.x + m && p.z > b.min.z - m && p.z < b.max.z + m && p.y > b.min.y - 1.4 && p.y < b.max.y + 1.4);

/** Amuebla una sala del castillo: el mueble que dice qué es, los que se repiten al pie de los muros y las velas a los lados del camino. */
export function amueblar(L: Levantado, c: Colocado, semilla: number): void {
  if (c.dato.exterior || c.dato.paisaje) return; const m = L.mundo, i = c.i, ss = piedras(m, i), cs = caras(m, c, ss), V = vedar(L, c, ss), az = new Azar(semilla * 733 + i * 97 + 5), vuelta = az.entero(7), l: Mueble[] = [], id = c.id.split('/')[0], de = OFICIO[id], of = de ? AJUAR[de] : null, fila = Math.min(...c.dato.entradas.map((q) => aConector(c, q).p.y));
  const pisoEn = (o: V3, hs: number[]): number | null => { for (const h of hs) { const s = m.rayo(v3(o.x, h, o.z), v3(0, -1, 0), 4); if (s && s.n.y > 0.95 && !s.s.movil && s.s.mat !== 'fragil' && s.s.mat !== 'bulto') return s.p.y + 0.01; } return null; };
  /** ¿Apoya entero? El mueble no puede quedar con una esquina en el aire. */
  const apoya = (k: Cara, x: number, y: number, w: number, d: number): boolean => [[-w / 2, 0.3], [w / 2, 0.3], [-w / 2, d], [w / 2, d]].every(([a, z]) => { const s = m.rayo(enCara(k, x + a * 0.92, y + 0.4, z), v3(0, -1, 0), 1); return !!s && Math.abs(s.p.y - y) < 0.12; }) && !L.porTramo[i].some((q) => (q.t === 'fundido' || q.t === 'agua' || q.t === 'vacio') && seTocan(bultoEn(k, x, y, w, 1, d), q.caja));
  const pon = (k: MuebleId, p: V3, n: V3, b: Caja3): Mueble => {
    const q: Mueble = { k, tramo: i, p, n, b }, r = v3(n.z, 0, -n.x); l.push(q); V.veda.push(b);
    for (const [x, y, z, w, h, d] of TOCA[k]) m.agregar({ c: mas(mas(mas(p, r, x), n, z), Y, y + h / 2), ejes: [r, Y, n], h: v3(w / 2, h / 2, d / 2), mat: 'bulto', tramo: i }); return q;
  };
  const cercanas = (o: V3, d: number, n: number): number[] => V.paso.filter((p) => Math.hypot(p.x - o.x, p.z - o.z) < d).slice(0, n).map((p) => p.y + 1);
  const contra = (k: Cara, q: MuebleId, x: number, aire: number): Mueble | null => {
    const M = MEDIDA[q], y = pisoEn(enCara(k, x, 0, M[2] * 0.6), [k.y0 + 1.5, ...cercanas(enCara(k, x, 0, 1), 14, 5)]); if (y === null || y + M[1] > k.y1 - 0.4 || Math.abs(x) + M[0] / 2 > k.l / 2 - 0.5 || !apoya(k, x, y, M[0], M[2])) return null;
    const b = bultoEn(k, x, y + 0.05, ...M); return choca(V, ss, b, aire) ? null : pon(q, enCara(k, x, y, 0), k.n, b);
  };
  // el principal: en el muro más ancho donde entre, al centro y con candelabros a los lados
  if (of) principal: for (const k of cs) for (const x of [0, k.l * 0.18, -k.l * 0.18, k.l * 0.32, -k.l * 0.32]) { const f = contra(k, of.foco, x, 0.9); if (!f) continue; const p = enCara(k, x, 0, 2.4); f.luz = v3(p.x, (pisoEn(p, [f.b.min.y + 1]) ?? 0) + 3, p.z); const w = MEDIDA[of.foco][0]; for (const s of [-1, 1]) if (contra(k, 'candelabro', x + s * (w / 2 + 1.2), 0.7)) contra(k, of.pie, x + s * (w / 2 + 2.6 + MEDIDA[of.pie][0] / 2), 0.8); break principal; }
  // al pie de los muros, vano por medio: donde cuelga un estandarte no va mueble
  const pies = of ? PIES[c.region].flatMap((p) => [of.pie, p]) : PIES[c.region], q = pies.length ? pies[vuelta % pies.length] : null;
  if (q) for (const k of cs) { if (l.length > 14) break; const giro = c.dato.redondo ? ((Math.round((Math.atan2(k.n.x, k.n.z) / Math.PI) * 8) % 4) + 4) % 4 : -1; if (giro >= 0 && (giro % 2 || k.l < 7)) continue;
    const n = Math.max(1, Math.round(k.l / 8.4)), ancho = k.l / n, M = MEDIDA[q]; if (ancho <= M[0] + 0.8) continue;
    for (let v = 0; v < Math.ceil(n / 2); v++) { if (ancho > 3 && (giro >= 0 ? giro === 2 : n === 1 ? vuelta % 2 === 0 : (Math.ceil(n / 2) - 1 - v) % 2 === 0)) continue;
      for (const e of v === n - 1 - v ? [v] : [v, n - 1 - v]) { const x = -k.l / 2 + (e + 0.5) * ancho, o = enCara(k, x, 0, 0.7); for (const h of [k.y0 + 1.5, ...cercanas(o, 9, 3)]) { const y = pisoEn(o, [h]); if (y === null || y + M[1] > Math.min(k.y1, fila + 5.8)) continue; const b = bultoEn(k, x, y + 0.05, ...M); if (!apoya(k, x, y, M[0], M[2]) || choca(V, ss, b, 0.75)) continue; pon(q, enCara(k, x, y, 0), k.n, b); break; } } }
  }
  // velas a los lados del recorrido: quien subió antes las dejó prendidas, y de paso dicen por dónde se sigue
  let n = 0, luces = 0; for (const r of L.rutas[i]) for (let s0 = 1; s0 < r.length && n < 9; s0++) {
    const a = r[s0 - 1].p, b = r[s0].p, g = Math.hypot(b.x - a.x, b.z - a.z); if (g < 3) continue; const d = v3((b.z - a.z) / g, 0, -(b.x - a.x) / g);
    for (let s = 2.5; s < g && n < 9; s += 11) { const p = mezcla(a, b, s / g), w = (n + s0) % 2 ? 1 : -1; for (const f of [2.9 * w, -2.9 * w, 3.8 * w, -3.8 * w]) {
      const o = mas(p, d, f), y = pisoEn(o, [p.y + 1.2]); if (y === null || Math.abs(y - p.y) > 1.6) continue; const alto = n % 3 === 1, k: MuebleId = alto ? 'candelabro' : 'cirios', e = alto ? 0.85 : 0.65, bb: Caja3 = { min: v3(o.x - e, y + 0.05, o.z - e), max: v3(o.x + e, y + MEDIDA[k][1], o.z + e) };
      if (choca(V, ss, bb, alto ? 2 : 1.1) || [[e, e], [-e, e], [e, -e], [-e, -e]].some(([x, z]) => { const h = m.rayo(v3(o.x + x, y + 0.4, o.z + z), v3(0, -1, 0), 1); return !h || Math.abs(h.p.y - y) > 0.12; })) continue;
      const sg = -Math.sign(f), v = v3(d.x * sg, 0, d.z * sg), u = pon(k, mas(v3(o.x, y, o.z), v, -0.6), v, bb); if (alto && luces++ < 2) u.luz = v3(o.x, y + 2.8, o.z); n++; break;
    } }
  }
  L.muebles.push(...l);
}
