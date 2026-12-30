// Obra: el lápiz con el que se dibuja un tramo. Produce datos locales (entrada en el origen, mirando a +Z);
// el castillo después los espeja, gira y coloca. Sumar un tramo es escribir una función en tramos.ts.
import type { Desvio } from './fuera.ts';
import { cruz, mas, resta, unidad, v3, type V3 } from './vec.ts';
import type { Mat } from './colision.ts';
import type { BarraDato } from './barras.ts';
import type { Columpio } from './barras.ts';
import { curvar, type ClaseRiel, type RielDato } from './rieles.ts';

export type Region = 'fragua' | 'viento' | 'temple' | 'filo';
export type Tipo = 'pozo' | 'pasillo' | 'sala' | 'ducto' | 'puente' | 'caida';
export interface Conector { p: V3; q: number } // q: cuartos de vuelta; 0 mira a +Z, 1 a +X
export interface Caja3 { min: V3; max: V3 }
export interface SolidoDato { c: V3; ejes: [V3, V3, V3]; h: V3; mat: Mat; casco?: V3[]; /** Rampa que se deja sana. */ entera?: boolean; /** Pedazo de una rampa partida. */ roto?: boolean }
/** Un hueco en el camino: desde dónde se salta, a dónde se llega y qué ancho tiene. */
export interface Reto { a: V3; b: V3; w: number; /** El camino lo cruza de arriba para abajo. */ baja?: boolean }
export type PeligroDato =
  | { t: 'fundido' | 'vacio'; caja: Caja3 }
  | { t: 'viento'; caja: Caja3; dir: V3; vel: number; /** No sopla hasta ese acto. */ acto?: number }
  | { t: 'prensa'; c: V3; h: V3; recorrido: number; periodo: number; fase: number }
  | { t: 'cuchilla'; c: V3; eje: 'x' | 'y' | 'z'; largo: number; vel: number; fase: number; vaiven: number }
  | { t: 'fragil'; c: V3; h: V3 }
  /** Agua: el techo de la caja es la marea alta y `baja` la baja. Con `vel` empuja hacia `dir`. */
  | { t: 'agua'; caja: Caja3; baja: number; dir: V3; vel: number }
  | /** Tambor tenso: el que cae encima sale para arriba. */ { t: 'tambor'; c: V3; r: number; vel: number }
  | { t: 'vapor'; c: V3; r: number; alto: number; periodo: number; fase: number; vel: number }
  /** Balsa: un sólido que sube `rec` con la marea. */
  | { t: 'flota'; c: V3; h: V3; rec: number }
  /** Tapa del hueco entre dos pisos de una torre: la abre el jefe al escaparse. */
  | { t: 'compuerta'; piso: number; c: V3; h: V3 };
export interface Puesto { k: 'suelo' | 'percha' | 'aire' | 'agua' | 'riel'; p: V3; /** Desde qué acto existe: está sobre un andamio. */ acto?: number; /** En una torre, de qué piso es; con medio, de las cornisas que suben al siguiente. */ piso?: number }
export interface Hito { p: V3; a?: 'espera' }
/** Qué clase de reino es un tramo que no es sala del castillo. */
export type Paisaje = 'pueblo' | 'monumento' | 'cueva' | 'islas' | 'barco';
/** Lo que viste a un reino. `e` va en su propio frente: ancho, alto y fondo. */
export type Vestido = 'casa' | 'arbol' | 'farol' | 'fuente' | 'toldo' | 'banderines' | 'reloj' | 'soga' | 'anillo' | 'runas' | 'sol' | 'fuego' | 'cristal' | 'hongo' | 'cascada' | 'molino' | 'trigo' | 'cerca' | 'canon' | 'vela' | 'mascaron' | 'faro';
export interface Adorno { t: 'cadena' | 'aguja' | 'brasa' | 'ventana' | 'hoja' | 'marca' | 'altar' | Vestido; p: V3; e: V3; yaw?: number; d?: string }
/** Un rombo de luz que hay que cruzar, en orden, y los segundos que hay para llegar desde el anterior. */ export interface Rombo { p: V3; s: number }
export interface Disco { t: 'tiempo' | 'vida' | /** Una mejora a elegir: solo afuera. */ 'carta'; p: V3 }
export interface TramoDato {
  id: string; tipo: Tipo; exterior: boolean; /** Torre de jefe: cuántos pisos tiene. */ pisos?: number;
  volumenes: Caja3[]; entradas: Conector[]; salidas: Conector[];
  solidos: SolidoDato[]; peligros: PeligroDato[]; puestos: Puesto[]; adornos: Adorno[]; discos: Disco[]; anclas: V3[]; rieles: RielDato[]; barras: BarraDato[]; /** Pasos de barra en barra, con dónde empiezan y dónde terminan. */ columpios: Columpio[];
  /** Un camino hecho con el kit común, por cada par entrada/salida (casi siempre uno). */
  rutas: Hito[][]; /** Los rombos de una sala sellada; el último queda sobre el altar. */ rombos?: Rombo[];
  /** Un reino: lo viste `render/paisaje.ts` y no el decorado del castillo. */ paisaje?: Paisaje; /** Los huecos del camino, que cada mundo llena a su manera. */ retos?: Reto[];
  cierre: boolean; premio?: string; /** Por dónde se sale al techo: centro y lado del hueco. Por ahí entra la luz. */ boca?: { p: V3; s: number }; /** Torre redonda: por fuera se viste distinto. */ redondo?: boolean; /** Planta dibujada a mano: los muros siguen este polígono y miran hacia adentro. */ planta?: V3[]; /** Planta torcida, sin un centro desde donde se vea todo. */ quiebra?: boolean; /** Puertas y ventanas del cascarón, para no taparlas. */ huecos: { lado: Hueco['lado']; c: number; w: number; y: number; h: number }[]; /** Caminos por fuera del muro, de ventana a ventana. */ desvios: Desvio[]; /** Se armó sin exterior: no había lugar. */ encerrada?: boolean;
}
export interface Hueco { lado: 'n' | 's' | 'e' | 'o'; c: number; y: number; w?: number; h?: number }

const X = v3(1), Y = v3(0, 1), Z = v3(0, 0, 1);
/** Ensancha un tramo ya dibujado: estira planta y contenido, y deja las alturas como están. Las rampas siguen siendo rampas. */
export function ensanchar(d: TramoDato, kx: number, kz: number): void {
  const p = (v: V3): V3 => v3(v.x * kx, v.y, v.z * kz), c = (b: Caja3): Caja3 => ({ min: p(b.min), max: p(b.max) }), m = Math.min(kx, kz), largo = (v: V3): number => Math.hypot(v.x, v.y, v.z);
  d.volumenes = d.volumenes.map(c); if (d.boca) { d.boca.p = p(d.boca.p); d.boca.s *= m; } for (const l of [d.entradas, d.salidas, d.puestos, d.adornos, d.discos, ...d.rutas] as { p: V3 }[][]) for (const q of l) q.p = p(q.p); for (const a of d.adornos) if (a.t !== 'cadena') a.e = p(a.e); d.anclas = d.anclas.map(p); for (const q of d.desvios) q.ps = q.ps.map(p); for (const h of d.huecos) { const k = h.lado === 'n' || h.lado === 's' ? kx : kz; h.c *= k; h.w *= k; } for (const r of d.rieles) r.ps = r.ps.map(p); for (const b of d.barras) b.p = p(b.p); for (const q of d.columpios) { q.de = p(q.de); q.a = p(q.a); }
  for (const s of d.solidos) { const [x, y, z] = s.ejes; s.c = p(s.c); if (s.casco) { s.casco = s.casco.map(p); s.h = p(s.h); } else { const a = p(x), b = p(z), f = unidad(b), l = unidad(a), recto = y.y > 0.999; s.h = v3(s.h.x * largo(a), s.h.y, s.h.z * largo(b)); s.ejes = [l, recto ? y : unidad(cruz(f, l)), f]; } }
  for (const q of d.peligros) { if ('caja' in q) q.caja = c(q.caja); else { q.c = p(q.c); if ('h' in q) q.h = p(q.h); else if (q.t === 'vapor' || q.t === 'tambor') q.r *= m; else if (q.t === 'cuchilla' && q.eje === 'y') q.largo *= m; } }
}
export const PUERTA = { w: 6, h: 5.5 };
export class Obra {
  d: TramoDato;
  constructor(id: string, tipo: Tipo, exterior = false) {
    this.d = { id, tipo, exterior, volumenes: [], entradas: [{ p: v3(), q: 0 }], salidas: [], solidos: [], peligros: [], puestos: [], adornos: [], discos: [], anclas: [], rieles: [], barras: [], columpios: [], rutas: [[]], cierre: false, huecos: [], desvios: [] };
  }
  volumen(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): this { this.d.volumenes.push({ min: v3(x0, y0, z0), max: v3(x1, y1, z1) }); return this; }
  salida(x: number, y: number, z: number, q = 0): this { this.d.salidas.push({ p: v3(x, y, z), q }); return this; }
  /** Caja recta: x,z al centro, y en la base. */
  caja(x: number, y: number, z: number, sx: number, sy: number, sz: number, mat: Mat = 'muro'): this {
    this.d.solidos.push({ c: v3(x, y + sy / 2, z), ejes: [X, Y, Z], h: v3(sx / 2, sy / 2, sz / 2), mat }); return this;
  }
  /** Losa: y es la cara de arriba, donde se pisa. */
  losa(x: number, y: number, z: number, sx: number, sz: number, g = 1, mat: Mat = 'piso'): this { return this.caja(x, y - g, z, sx, g, sz, mat); }
  /** Rampa: la cara de arriba va de a a b. */
  rampa(ax: number, ay: number, az: number, bx: number, by: number, bz: number, ancho: number, g = 0.8, mat: Mat = 'piso'): this {
    const a = v3(ax, ay, az), b = v3(bx, by, bz), u = resta(b, a), l = Math.hypot(u.x, u.y, u.z), f = unidad(u), s = unidad(cruz(Y, f)), n = cruz(f, s);
    this.d.solidos.push({ c: mas(mas(a, u, 0.5), n, -g / 2), ejes: [s, n, f], h: v3(ancho / 2, g / 2, l / 2), mat }); return this;
  }
  /** Caja girada: yaw alrededor de Y y después inclinada `cab` sobre su propio eje X. */
  girada(x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw: number, cab = 0, mat: Mat = 'pieza'): this {
    const s = v3(Math.cos(yaw), 0, -Math.sin(yaw)), f0 = v3(Math.sin(yaw), 0, Math.cos(yaw)), f = v3(f0.x * Math.cos(cab), Math.sin(cab), f0.z * Math.cos(cab)), n = cruz(f, s);
    this.d.solidos.push({ c: v3(x, y, z), ejes: [s, n, f], h: v3(sx / 2, sy / 2, sz / 2), mat }); return this;
  }
  /** Prisma truncado: base bx×bz en y, techo tx×tz a `alto`, corrido dx,dz. */
  prisma(x: number, y: number, z: number, bx: number, bz: number, tx: number, tz: number, alto: number, mat: Mat = 'pieza', dx = 0, dz = 0): this {
    const v: V3[] = [];
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) v.push(v3(x + (i * bx) / 2, y, z + (j * bz) / 2), v3(x + dx + (i * tx) / 2, y + alto, z + dz + (j * tz) / 2));
    this.d.solidos.push({ c: v3(x, y + alto / 2, z), ejes: [X, Y, Z], h: v3(Math.max(bx, tx) / 2, alto / 2, Math.max(bz, tz) / 2), mat, casco: v }); return this;
  }
  /** Bloque convexo cualquiera, dado por sus esquinas. */
  casco(ps: [number, number, number][], mat: Mat = 'pieza'): this { const v = ps.map((p) => v3(...p)), a = v3(1e9, 1e9, 1e9), b = v3(-1e9, -1e9, -1e9); for (const p of v) for (const k of ['x', 'y', 'z'] as const) { a[k] = Math.min(a[k], p[k]); b[k] = Math.max(b[k], p[k]); } this.d.solidos.push({ c: mas(a, resta(b, a), 0.5), ejes: [X, Y, Z], h: v3((b.x - a.x) / 2, (b.y - a.y) / 2, (b.z - a.z) / 2), mat, casco: v }); return this; }
  /** Placa vertical azul: pared para correr sin límite de tiempo. `lado` es el eje de su normal. */
  correr(x: number, y: number, z: number, largo: number, alto: number, lado: 'x' | 'z' = 'x'): this { return lado === 'x' ? this.caja(x, y, z, 0.5, alto, largo, 'correr') : this.caja(x, y, z, largo, alto, 0.5, 'correr'); }
  /** Muro en un plano, con huecos rectangulares restados. */
  private muro(eje: 'x' | 'z', pos: number, a: number, b: number, y0: number, y1: number, g: number, hs: { c: number; y: number; w: number; h: number }[]): void {
    const cs = [a, b]; for (const h of hs) cs.push(Math.max(a, h.c - h.w / 2), Math.min(b, h.c + h.w / 2));
    cs.sort((p, q) => p - q);
    const pon = (u0: number, u1: number, v0: number, v1: number): void => { if (u1 - u0 < 0.02 || v1 - v0 < 0.02) return; const c = (u0 + u1) / 2, w = u1 - u0; if (eje === 'x') this.caja(pos, v0, c, g, v1 - v0, w); else this.caja(c, v0, pos, w, v1 - v0, g); };
    let ini = cs[0], prev = '';
    const tiras = (c: number): [number, number][] => { let l: [number, number][] = [[y0, y1]]; for (const h of hs) if (c > h.c - h.w / 2 && c < h.c + h.w / 2) l = l.flatMap(([p, q]) => ([[p, Math.min(q, h.y)], [Math.max(p, h.y + h.h), q]] as [number, number][]).filter(([r, s]) => s - r > 0.02)); return l; };
    const saca = (hasta: number, k: string): void => { for (const [p, q] of JSON.parse(k) as [number, number][]) pon(ini, hasta, p, q); };
    for (let i = 0; i + 1 < cs.length; i++) { if (cs[i + 1] - cs[i] < 0.02) continue; const k = JSON.stringify(tiras((cs[i] + cs[i + 1]) / 2)); if (prev && k !== prev) { saca(cs[i], prev); ini = cs[i]; } prev = k; }
    saca(b, prev);
  }
  /** Cascarón de una sala con x en [-w/2,w/2], z en [0,l], alturas y0..y1. Suma el volumen. */
  cascaron(w: number, y0: number, y1: number, l: number, huecos: Hueco[], techo: 'cerrado' | 'reja' | 'abierto' | /** La boca la hace quien remata la torre. */ 'hueco' = 'cerrado', piso = true): this {
    const g = 1, m = w / 2, de = (s: Hueco['lado']) => huecos.filter((h) => h.lado === s).map((h) => ({ c: h.c, y: h.y, w: h.w ?? PUERTA.w, h: h.h ?? PUERTA.h }));
    this.volumen(-m, y0, 0, m, y1, l); this.d.huecos.push(...huecos.map((h) => ({ lado: h.lado, c: h.c, w: h.w ?? PUERTA.w, y: h.y, h: h.h ?? PUERTA.h })));
    this.muro('z', g / 2, -m, m, y0, y1, g, de('s')); this.muro('z', l - g / 2, -m, m, y0, y1, g, de('n'));
    this.muro('x', m - g / 2, g, l - g, y0, y1, g, de('e')); this.muro('x', -m + g / 2, g, l - g, y0, y1, g, de('o'));
    if (piso) this.caja(0, y0, l / 2, w - 2 * g, g, l - 2 * g, 'piso');
    if (techo === 'cerrado') this.caja(0, y1 - g, l / 2, w - 2 * g, g, l - 2 * g);
    else if (techo !== 'hueco') {
      this.caja(0, y1 - 0.3, l / 2, w - 2 * g, 0.3, l - 2 * g, 'invisible');
      if (techo === 'reja') { // borde macizo y vigas: por el medio entra el sol
        const bx = w * 0.17, bz = l * 0.17;
        for (const s of [-1, 1]) { this.caja(s * (m - g - bx / 2), y1 - g, l / 2, bx, g, l - 2 * g); this.caja(0, y1 - g, l / 2 + s * (l / 2 - g - bz / 2), w - 2 * g - 2 * bx, g, bz); }
        const n = Math.max(1, Math.round((l * 0.66) / 11)); for (let i = 1; i <= n; i++) this.caja(0, y1 - 1.6, l * 0.17 + (l * 0.66 * i) / (n + 1), w - 2 * g, 1.2, 0.8, 'viga');
      }
    }
    return this;
  }
  fundido(x: number, y: number, z: number, sx: number, sz: number): this { this.d.peligros.push({ t: 'fundido', caja: { min: v3(x - sx / 2, y - 1, z - sz / 2), max: v3(x + sx / 2, y, z + sz / 2) } }); return this; }
  vacio(x: number, y: number, z: number, sx: number, sz: number): this { this.d.peligros.push({ t: 'vacio', caja: { min: v3(x - sx / 2, y - 4, z - sz / 2), max: v3(x + sx / 2, y, z + sz / 2) } }); return this; }
  viento(x: number, y0: number, z: number, sx: number, y1: number, sz: number, vel: number, dir: V3 = Y): this { this.d.peligros.push({ t: 'viento', caja: { min: v3(x - sx / 2, y0, z - sz / 2), max: v3(x + sx / 2, y1, z + sz / 2) }, dir, vel }); return this; }
  /** Prensa: y es el piso donde golpea; sube `rec`. */
  prensa(x: number, y: number, z: number, sx: number, sz: number, rec = 4.5, periodo = 3, fase = 0, alto = 2.2): this { this.d.peligros.push({ t: 'prensa', c: v3(x, y + alto / 2 + 0.02, z), h: v3(sx / 2, alto / 2, sz / 2), recorrido: rec, periodo, fase }); return this; }
  /** Cuchilla: gira sin parar alrededor de su eje, o hace vaivén de ±vaiven si no es 0. */
  cuchilla(x: number, y: number, z: number, eje: 'x' | 'y' | 'z', largo: number, vel: number, fase = 0, vaiven = 0): this { this.d.peligros.push({ t: 'cuchilla', c: v3(x, y, z), eje, largo, vel, fase, vaiven }); return this; }
  fragil(x: number, y: number, z: number, sx: number, sz: number): this { this.d.peligros.push({ t: 'fragil', c: v3(x, y - 0.25, z), h: v3(sx / 2, 0.25, sz / 2) }); return this; }
  /** Agua desde el fondo y0, entre las alturas baja y alta. `vel` corre hacia +Z (`s` -1: hacia -Z). */
  agua(x: number, y0: number, z: number, sx: number, sz: number, baja: number, alta: number, vel = 0, s = 1): this { this.d.peligros.push({ t: 'agua', caja: { min: v3(x - sx / 2, y0, z - sz / 2), max: v3(x + sx / 2, alta, z + sz / 2) }, baja, dir: v3(0, 0, s), vel }); return this; }
  vapor(x: number, y: number, z: number, r: number, alto: number, periodo: number, fase: number, vel: number): this { this.d.peligros.push({ t: 'vapor', c: v3(x, y, z), r, alto, periodo, fase, vel }); return this; }
  /** Tambor: y es el parche. */
  tambor(x: number, y: number, z: number, r = 2.3, vel = 19): this { this.d.peligros.push({ t: 'tambor', c: v3(x, y, z), r, vel }); return this.casco([0, 1, 2, 3, 4, 5, 6, 7].flatMap((k): [number, number, number][] => { const a = ((k + 0.5) / 8) * Math.PI * 2; return [[x + Math.sin(a) * r, y - 0.06, z + Math.cos(a) * r], [x + Math.sin(a) * r * 0.8, y - 1.3, z + Math.cos(a) * r * 0.8]]; }), 'invisible'); }
  flota(x: number, y: number, z: number, sx: number, sz: number, rec: number): this { this.d.peligros.push({ t: 'flota', c: v3(x, y - 0.3, z), h: v3(sx / 2, 0.3, sz / 2), rec }); return this; }
  puesto(k: Puesto['k'], ...ps: [number, number, number][]): this { for (const p of ps) this.d.puestos.push({ k, p: v3(...p) }); return this; }
  ruta(...ps: ([number, number, number] | [number, number, number, 'espera'])[]): this { for (const p of ps) this.d.rutas[0].push({ p: v3(p[0], p[1], p[2]), a: p[3] }); return this; }
  adorno(t: Adorno['t'], x: number, y: number, z: number, ex: number, ey: number, ez: number, yaw = 0, d?: string): this { this.d.adornos.push({ t, p: v3(x, y, z), e: v3(ex, ey, ez), yaw, d }); return this; }
  disco(t: Disco['t'], ...ps: [number, number, number][]): this { for (const p of ps) this.d.discos.push({ t, p: v3(...p) }); return this; }
  ancla(...ps: [number, number, number][]): this { for (const p of ps) this.d.anclas.push(v3(...p)); return this; }
  /** Riel por los puntos dados, a la altura de los pies. `de` y `a` dicen qué hitos de la ruta une. */
  riel(k: ClaseRiel, ps: [number, number, number][], de?: number, a?: number): this { this.d.rieles.push({ ps: curvar(ps.map((p) => v3(...p)), false), k, cerrado: false, de, a }); return this; }
  /** Barra colgada: el centro del caño, su largo y hacia dónde apunta (0: a lo largo de Z). Se cuelga de lo que haya encima. */
  barra(x: number, y: number, z: number, largo = 4, yaw = Math.PI / 2): this { this.d.barras.push({ p: v3(x, y, z), yaw, largo }); return this; }
  /** Riel que se muerde la cola. */
  anillo(k: ClaseRiel, ps: [number, number, number][]): this { this.d.rieles.push({ ps: curvar(ps.map((p) => v3(...p)), true), k, cerrado: true }); return this; }
  /** Rombos de luz: x, y, z y los segundos que da para llegar. */ rombo(...l: [number, number, number, number][]): this { this.d.rombos = l.map(([x, y, z, s]) => ({ p: v3(x, y, z), s })); return this; }
  cierra(): this { this.d.cierre = true; return this; }
}
