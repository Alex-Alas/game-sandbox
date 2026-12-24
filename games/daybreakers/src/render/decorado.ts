// Decorado: lo que hace que una sala sea de alguien. Pilastras, frisos y nervios dan estructura; cada región cuelga y apoya sus propios objetos.
// Se pone por reglas (vano por vano, sin tapar la ruta, los rieles ni las puertas) y no toca la simulación.
import { type BufferGeometry, type Group, InstancedMesh, type Material, Matrix4, Mesh, Vector3 } from 'three';
import { Azar } from '../sim/azar.ts';
import { aConector, aMundo, seTocan, type Colocado } from '../sim/castillo.ts';
import type { Caja3, Region } from '../sim/obra.ts';
import type { Partida } from '../sim/partida.ts';
import { enBarra } from '../sim/barras.ts';
import { enRiel } from '../sim/rieles.ts';
import { dist, mas, mezcla, v3, type V3 } from '../sim/vec.ts';
import { CANDELABRO, CIRIOS, oficio, type Oficio } from './ajuar.ts';
import { geoTela, matHaz, matTela, tallarHaces } from './aire.ts';
import { DE_REGION } from './materiales.ts';
import { AIRE, P } from './paleta.ts';
import { en, hoz, mt } from './forja.ts';
import { PIEZAS, ojiva, type Pieza, type Sitio } from './piezas.ts';
import { Talla } from './talla.ts';

const GEO = new Map<Pieza, BufferGeometry>(), telas = new Map<Region, Material>(); let tela: BufferGeometry | null = null, haz: Material | null = null;
/** Lo que se talla una vez y comparten todos los castillos lleva esta marca: no se suelta con la partida. */
const comparte = (g: BufferGeometry): BufferGeometry => { g.userData.compartida = true; return g; };
const geo = (p: Pieza, r: Region): BufferGeometry => { let g = GEO.get(p); if (!g) { const t = new Talla(); t.bisel = 0.05; p.f(t, (k) => { t.extra = k === 3 ? [9999, 9998, 3 + DE_REGION[r]] : [-9999, -9998, k + DE_REGION[r]]; return t; }); /* la Línea no quema la cera, el paño ni la madera */ GEO.set(p, (g = comparte(t.geometria()))); } return g; };

/** Una cara interior de muro: normal hacia la sala, derecha, centro del largo sobre el plano y alturas. */
interface Cara { n: V3; r: V3; c: V3; l: number; y0: number; y1: number }
const Y = v3(0, 1), caja = (p: V3, x: number, y: number, z: number): Caja3 => ({ min: v3(p.x - x, p.y - y, p.z - z), max: v3(p.x + x, p.y + y, p.z + z) });

/** Suma la estructura de un tramo a su talla y deja lo suelto en `gr`. */
export function decorar(g: Partida, c: Colocado, t: Talla, yy: [number, number], gr: Group, mat: Material): V3[] { const f = decorarPor(g, c, t, yy, gr, mat); for (;;) { const r = f.next(); if (r.done) return r.value; } }
/** Lo mismo, cediendo el paso entre pieza y pieza. */
export function* decorarPor(g: Partida, c: Colocado, t: Talla, yy: [number, number], gr: Group, mat: Material): Generator<void, V3[]> { const d = new Decorado(g, c, t, yy, gr, mat); yield; yield* d.hacer(); return d.luces; }

class Decorado {
  private ss: { mat: string; h: V3; c: V3; llano: boolean; b: Caja3 }[]; /** Donde no va nada. */ private veda: Caja3[] = []; /** De esas, las que tampoco dejan pasar una pilastra. */ private fijas = 0; /** Por dónde pasa el jugador. */ private paso: V3[] = [];
  private puestas = new Map<Pieza, Matrix4[]>(); private telaM: Matrix4[] = []; /** Alturas de cada muro donde ya hay arco o friso labrado: ahí no se cuelga nada. */ private labrado = new Map<Cara, [number, number][]>(); private total = 0; private az: Azar; private R: Region; private piedra: number; /** Las salas altas llevan piezas más grandes. */ private e = 1; /** El piso de la entrada: desde ahí se miden las líneas de los muros. */ private fila = 0; /** Para qué se usa la sala. */ private of: Oficio | null; /** Dónde quedaron velas que dan luz de verdad. */ luces: V3[] = [];
  private g: Partida; private c: Colocado; private t: Talla; private yy: [number, number]; private gr: Group; private mat: Material;
  constructor(g: Partida, c: Colocado, t: Talla, yy: [number, number], gr: Group, mat: Material) {
    this.g = g; this.c = c; this.t = t; this.yy = yy; this.gr = gr; this.mat = mat; const v = c.vols[0]; this.e = Math.min(1.75, Math.max(1, Math.min(v.max.y - v.min.y, v.max.x - v.min.x, v.max.z - v.min.z) / 21)); this.R = c.region; this.fila = Math.min(...c.dato.entradas.map((q) => aConector(c, q).p.y)); this.of = oficio(c.id); this.piedra = AIRE[c.region].piedra; this.az = new Azar(g.semilla * 733 + c.i * 97 + 5); const lev = g.lev, veda = this.veda, paso = this.paso, i = c.i;
    this.ss = g.mundo.solidos.filter((s) => s.tramo === i).map((s) => { const e = (k: 'x' | 'y' | 'z'): number => Math.abs(s.ejes[0][k]) * s.h.x + Math.abs(s.ejes[1][k]) * s.h.y + Math.abs(s.ejes[2][k]) * s.h.z, h = v3(e('x'), e('y'), e('z')); return { mat: s.mat, h, c: s.c, llano: s.ejes[1].y > 0.99, b: caja(s.c, h.x, h.y, h.z) }; });
    for (const k of [...c.dato.entradas, ...c.dato.salidas]) veda.push(caja(mas(aConector(c, k).p, Y, 3), 4.4, 3.8, 4.4)); for (const s of lev.sellos) if (s.tramo === i) veda.push(caja(mas(s.p, Y, 3.2), 3.2, 3.6, 3.2));
    for (const { a, tramo } of lev.adornos) if (tramo === i) { const al = a.t === 'cadena' ? a.e.y / 2 : 0; veda.push(caja(mas(a.p, Y, al), Math.max(1, a.e.x), al || Math.max(1, a.e.y), Math.max(1, a.e.z))); }
    for (const s of this.ss) if (s.mat === 'correr') veda.push(caja(s.c, s.h.x + 0.6, s.h.y + 0.6, s.h.z + 0.6)); this.fijas = veda.length;
    for (const p of lev.porTramo[i]) {
      if (p.t === 'andamio') veda.push(caja(mas(p.c, Y, p.rec / 2), p.h.x + 0.5, p.h.y + p.rec / 2 + 1, p.h.z + 0.5)); else if (p.t === 'viento') veda.push(p.caja); else if (p.t === 'prensa') veda.push(caja(mas(p.c, Y, p.recorrido / 2), p.h.x + 0.4, p.h.y + p.recorrido / 2, p.h.z + 0.4)); else if (p.t === 'cuchilla') veda.push(caja(p.c, p.largo + 0.4, p.largo + 0.4, p.largo + 0.4));
      else if (p.t === 'tambor') continue; else if (p.t === 'vapor') veda.push(caja(mas(p.c, Y, p.alto / 2), p.r + 0.6, p.alto / 2, p.r + 0.6)); else if (p.t === 'flota') veda.push(caja(mas(p.c, Y, p.rec / 2), p.h.x, p.h.y + p.rec / 2 + 2, p.h.z)); else if (p.t === 'fragil') veda.push(caja(mas(p.c, Y, 1.4), p.h.x, 1.6, p.h.z));
    }
    for (const r of lev.rutas[i]) for (let q = 1; q < r.length; q++) { const n = Math.max(1, Math.ceil(dist(r[q - 1].p, r[q].p))); for (let k = 0; k <= n; k++) paso.push(mas(mezcla(r[q - 1].p, r[q].p, k / n), Y, 1.4)); }
    for (const r of lev.rieles) if (r.tramo === i) for (let s = 0; s <= r.largo; s++) paso.push(mas(enRiel(r, s).p, Y, 1.2)); for (const b of lev.barras) if (b.tramo === i) for (let s = -b.largo / 2; s <= b.largo / 2; s++) for (const f of [-2, 0, 2]) paso.push(mas(mas(enBarra(b, s), b.n, f), Y, -1.2)); for (const p of lev.puestos[i]) paso.push(mas(p.p, Y, 1.2)); for (const d of lev.discos) if (d.tramo === i) paso.push(d.p); for (const a of lev.anclas) if (a.tramo === i) paso.push(a.p);
  }
  /** ¿Tapa el camino, un riel, una puerta u otro sólido? `m`: aire que se le deja al que pasa. */
  private choca(b: Caja3, m: number, solidos = true): boolean { return this.veda.some((v) => seTocan(b, v)) || (solidos && this.ss.some((s) => s.mat !== 'invisible' && seTocan(b, s.b, 0.04))) || this.paso.some((p) => p.x > b.min.x - m && p.x < b.max.x + m && p.z > b.min.z - m && p.z < b.max.z + m && p.y > b.min.y - 1.4 && p.y < b.max.y + 1.4); }
  private limpio(b: Caja3): boolean { for (let i = 0; i < this.fijas; i++) if (seTocan(b, this.veda[i])) return false; return true; }
  /** El oficio de la sala se intercala con lo propio de la región. */
  private mezcla(l: Pieza[], q?: Pieza): Pieza[] { return q ? l.flatMap((p) => [q, p]) : l; }
  private piezas(s: Sitio): Pieza[] { return PIEZAS[this.R].filter((p) => p.s === s); }
  /** Lo que lleva la Línea de Temple, o metal liso. */
  private piedraDe(k: number): Talla { this.t.extra = [this.yy[0], this.yy[1], 2 + DE_REGION[this.R]]; return this.t.tinte(this.piedra, k); }
  private metal(h: number, k = 1): Talla { this.t.extra = [-9999, -9998, 8 + DE_REGION[this.R]]; return this.t.tinte(h, k); }
  private marco(r: V3, u: V3, f: V3, p: V3, e = 1): Matrix4 { return new Matrix4().makeBasis(new Vector3(r.x, r.y, r.z), new Vector3(u.x, u.y, u.z), new Vector3(f.x, f.y, f.z)).scale(new Vector3(e, e, e)).setPosition(p.x, p.y, p.z); }
  private pon(p: Pieza, m: Matrix4, b: Caja3): void { const l = this.puestas.get(p); if (l) l.push(m); else this.puestas.set(p, [m]); this.veda.push(b); this.total++; }
  private en(k: Cara, x: number, y: number, z: number): V3 { const p = mas(mas(k.c, k.r, x), k.n, z); return v3(p.x, y, p.z); }
  private bulto(k: Cara, x: number, y: number, w: number, h: number, d: number): Caja3 { const a = this.en(k, x - w / 2, y, 0.02), b = this.en(k, x + w / 2, y, d); return { min: v3(Math.min(a.x, b.x), y, Math.min(a.z, b.z)), max: v3(Math.max(a.x, b.x), y + h, Math.max(a.z, b.z)) }; }
  /** Un estandarte colgado de su barra, con la punta de arriba en `y`. */
  private estandarte(k: Cara, x: number, y: number, w: number, h: number): boolean {
    const b = this.bulto(k, x, y - h, w, h, 0.5); if (this.choca(b, 1.7)) return false; const p = this.en(k, x, y, 0.32); this.telaM.push(this.marco(v3(k.r.x * w, 0, k.r.z * w), v3(0, h, 0), k.n, p)); this.metal(0x2c2e42).caja(p, [k.r, Y, k.n], v3(w / 2 + 0.3, 0.09, 0.09)); this.veda.push(b); return true;
  }

  *hacer(): Generator<void, void> {
    if (this.c.dato.exterior) this.afuera(); else { const alta = Math.max(...this.c.vols.map((v) => v.max.y)); let gigante = false, vuelta = this.az.entero(7); const cs = this.caras(); yield; if (this.of) this.principal(cs, this.of); for (const k of cs) { yield; this.estructura(k, alta); yield; if (this.total <= 34) gigante = this.vestir(k, vuelta, gigante); } /* el mismo programa en todos los muros */ yield; this.techo(vuelta); yield; this.bajos(); yield; this.camino(); }
    for (const [p, ms] of this.puestas) { yield; const o = new InstancedMesh(geo(p, this.R), this.mat, ms.length); ms.forEach((m, i) => { o.setMatrixAt(i, m); }); o.castShadow = p.s !== 'muro'; o.receiveShadow = true; o.computeBoundingSphere(); this.gr.add(o); }
    if (this.telaM.length) { let m = telas.get(this.R); if (!m) telas.set(this.R, (m = matTela(this.R))); const o = new InstancedMesh((tela ??= comparte(geoTela())), m, this.telaM.length); this.telaM.forEach((x, i) => { o.setMatrixAt(i, x); }); o.computeBoundingSphere(); o.boundingSphere!.radius += 2; this.gr.add(o); }
  }
  /** Las paredes de la sala, de la más grande a la más chica. */
  private caras(): Cara[] {
    const l: Cara[] = [], V = this.c.vols[0], cx = (V.min.x + V.max.x) / 2, cz = (V.min.z + V.max.z) / 2; // los paños en diagonal y los de una torre redonda miran hacia el centro
    for (const s of this.g.mundo.solidos) { if (s.tramo !== this.c.i || s.mat !== 'muro' || s.casco || Math.abs(s.h.z - 0.5) > 0.01 || s.h.x < 2 || s.h.y < 2.2) continue; const e = s.ejes[2], recto = Math.abs(e.x) < 0.01 || Math.abs(e.z) < 0.01, orilla = Math.min(s.c.x - V.min.x, V.max.x - s.c.x, s.c.z - V.min.z, V.max.z - s.c.z) < 0.9; if (recto && orilla) continue; const sg = (cx - s.c.x) * e.x + (cz - s.c.z) * e.z > 0 ? 1 : -1, n = v3(e.x * sg, 0, e.z * sg); l.push({ n, r: v3(n.z, 0, -n.x), c: v3(s.c.x + n.x * 0.5, 0, s.c.z + n.z * 0.5), l: s.h.x * 2 - 0.5, y0: s.c.y - s.h.y, y1: s.c.y + s.h.y }); }
    for (const s of this.ss) { if (s.mat !== 'muro' || s.h.y < 2.2) continue; const ya = new Set<string>(); /* dos volúmenes pegados comparten plano: el mismo muro no se viste dos veces */ for (const v of this.c.vols) for (const k of ['x', 'z'] as const) { if (s.h[k] > 0.85) continue; const o = k === 'x' ? 'z' : 'x'; for (const [lado, sg] of [['min', 1], ['max', -1]] as const) if (s.h[o] >= 2 && Math.abs(s.b[lado][k] - v[lado][k]) < 0.05 && !ya.has(k + lado)) { ya.add(k + lado); const n = k === 'x' ? v3(sg) : v3(0, 0, sg), p = v3(s.c.x, 0, s.c.z); p[k] = s.c[k] + sg * s.h[k]; l.push({ n, r: v3(n.z, 0, -n.x), c: p, l: s.h[o] * 2, y0: s.b.min.y, y1: s.b.max.y }); } } }
    return l.sort((a, b) => b.l * (b.y1 - b.y0) - a.l * (a.y1 - a.y0));
  }
  /** Medias columnas con basa y capitel, cornisa moldurada, friso y un arco apuntado por vano. Cada región las labra a su modo. */
  private estructura(k: Cara, alta: number): void {
    const n = Math.max(1, Math.round(k.l / 8.4)), ancho = k.l / n; let suelo = Infinity; // el muro sigue por debajo del piso: la obra nace donde se pisa
    for (let i = 0; i < n; i++) { const p = this.en(k, -k.l / 2 + (i + 0.5) * ancho, k.y1 - 1.5, 0.9), h = this.g.mundo.rayo(p, v3(0, -1, 0), k.y1 - k.y0); if (h) suelo = Math.min(suelo, h.p.y); }
    const t = this.piedraDe(1.02), y1 = k.y1, y0 = suelo < y1 - 4 ? Math.max(k.y0, suelo) : k.y0, H = y1 - y0, arriba = k.y1 > alta - 2.5, R = this.R, facetas = R === 'fragua' || R === 'filo', N = R === 'filo' ? 4 : R === 'fragua' ? 6 : 9;
    const media = (x: number, perfil: [number, number][], a = 1, b = 0.72, z = 0, m = N): void => { t.anillos(perfil.map(([r, y]) => Array.from({ length: m + 1 }, (_, i) => { const g = -Math.PI / 2 + (i / m) * Math.PI; return v3(x + Math.sin(g) * r * a, y, z + Math.cos(g) * r * b); })), { abierto: true, suave: !facetas, cantos: true }); };
    const moldura = (x0: number, x1: number, p: [number, number][]): void => { t.anillos([x0, x1].map((x) => p.map(([z, y]) => v3(x, y, z))), { abierto: true, suave: false, cantos: true }); };
    const lab: [number, number][] = []; this.labrado.set(k, lab);
    en(t, this.marco(k.r, Y, k.n, v3(k.c.x, 0, k.c.z)), () => {
      for (let i = 0; i <= n; i++) {
        const x = -k.l / 2 + i * ancho + (i === 0 ? 0.55 : i === n ? -0.55 : 0); if (!this.limpio(this.bulto(k, x, y0, 1.1, H, 0.3))) continue; const cap = arriba ? y1 - 2.6 : y1 - 0.9;
        media(x, [[0.62, y0], [0.62, y0 + 0.5], [0.54, y0 + 0.58], [0.6, y0 + 0.7], [0.56, y0 + 0.86], [0.42, y0 + 0.98]]); this.piedraDe(0.9);
        if (R === 'viento') for (const s of [-1, 0, 1]) media(x + s * 0.27, [[s ? 0.15 : 0.22, y0 + 0.9], [s ? 0.14 : 0.2, cap]], 1, 1, s ? 0 : 0.06, 6); else media(x, [[0.43, y0 + 0.96], [0.42, y0 + H * 0.35], [0.36, cap]]);
        this.piedraDe(1.3); for (let y = y0 + 5.2; y < cap - 2; y += 5.6) media(x, R === 'filo' ? [[0.4, y - 0.3], [0.56, y], [0.4, y + 0.3]] : [[0.42, y - 0.2], [0.5, y - 0.14], [0.52, y], [0.5, y + 0.14], [0.42, y + 0.2]]);
        media(x, [[0.36, cap - 0.1], [0.46, cap], [0.4, cap + 0.12], [0.44, cap + 0.4], [0.62, cap + 0.74], [0.66, cap + 0.78], [0.66, cap + 0.94], [0.01, cap + 0.94]]); for (const s of [-1, 0, 1]) hoz(t, [[x + s * 0.3, cap + 0.12], [x + s * 0.36, cap + 0.45], [x + s * 0.5, cap + 0.72]], [0.2, 0.24, 0], 0.09, 0.06, 0.36 - Math.abs(s) * 0.12, 2); this.piedraDe(1.02);
        if (arriba) en(t, mt(x, 0, 0, 0, -Math.PI / 2, 0), () => t.placa([[0, y1 - 1.66], [0.42, y1 - 1.66], [0.5, y1 - 1.5], [0.6, y1 - 1.1], [0.86, y1 - 0.78], [1.22, y1 - 0.62], [1.3, y1 - 0.5], [1.3, y1 - 0.3], [0, y1 - 0.3]], 0.62, 0.07)); // ménsula en curva
      }
      for (let i = 0; i < n; i++) {
        const x = -k.l / 2 + (i + 0.5) * ancho, a = ancho / 2; this.piedraDe(1.15);
        if (arriba && this.limpio(this.bulto(k, x, y1 - 1.1, ancho, 0.8, 0.4))) { moldura(x - a, x + a, [[0, y1 - 0.3], [0.5, y1 - 0.3], [0.5, y1 - 0.44], [0.42, y1 - 0.5], [0.34, y1 - 0.66], [0.2, y1 - 0.74], [0.2, y1 - 0.98], [0.1, y1 - 1.06], [0, y1 - 1.06]]); const d = Math.max(2, Math.round(ancho / 0.95)); for (let q = 0; q < d; q++) { const X = x - a + ((q + 0.5) / d) * ancho; if (R === 'filo') t.tri(v3(X - 0.26, y1 - 0.76, 0.24), v3(X, y1 - 1.3, 0.1), v3(X + 0.26, y1 - 0.76, 0.24)); else t.recta(X, y1 - 0.86, 0.26, 0.4, 0.2, 0.14); } }
        const yf = y0 + Math.min(H * 0.55, 11); if (H > 13 && this.limpio(this.bulto(k, x, yf - 0.3, ancho - 1, 0.6, 0.2)) && lab.push([yf - 0.5, yf + 0.5])) moldura(x - a + 0.4, x + a - 0.4, [[0, yf + 0.2], [0.16, yf + 0.16], [0.2, yf + 0.06], [0.1, yf - 0.02], [0.13, yf - 0.16], [0, yf - 0.26]]);
        const w = a - 0.75, h = Math.min(w * 1.15, 3.6), ya = H > 13 ? yf - h - 0.7 : y1 - (arriba ? 2 : 1) - h; if (w > 1.6 && w < 4.4 && ya > y0 + 3 && this.limpio(this.bulto(k, x, ya, w * 2, h, 0.25))) { lab.push([ya - 0.6, ya + h + 0.6]); this.piedraDe(1.35); ojiva(t, x, ya, 0.04, w, h, 0.17, 0.17); this.piedraDe(0.7); ojiva(t, x, ya, 0.02, w - 0.36, h - 0.46, 0.08, 0.13); this.piedraDe(1.3); for (const s of [-1, 1]) t.prisma(x + s * (w - 0.08), ya - 0.42, 0.12, 0.26, 0.2, 0.66, 0.38, 0.42); this.metal(P.paja, 0.5); en(t, mt(x, ya + h, 0.22), () => t.placa([[0, -0.46], [0.3, 0], [0, 0.5], [-0.3, 0]], 0.16, 0.1)); }
      }
    });
  }
  /** Altura del piso firme delante de un muro, probando donde se camina. */
  private pisoEn(o: V3, alturas: number[]): number | null { for (const h of alturas) { const s = this.g.mundo.rayo(v3(o.x, h, o.z), v3(0, -1, 0), 4); if (s && s.n.y > 0.95 && !s.s.movil && s.s.mat !== 'fragil') return s.p.y + 0.01; } return null; }
  /** ¿Apoya entero? El mueble no puede quedar con una esquina en el aire. */
  private apoya(k: Cara, x: number, y: number, w: number, d: number): boolean { return [[-w / 2, 0.3], [w / 2, 0.3], [-w / 2, d], [w / 2, d]].every(([a, z]) => { const p = this.en(k, x + a * 0.92, y + 0.4, z), s = this.g.mundo.rayo(p, v3(0, -1, 0), 1); return !!s && Math.abs(s.p.y - y) < 0.12; }) && !this.g.lev.porTramo[this.c.i].some((q) => (q.t === 'fundido' || q.t === 'agua' || q.t === 'vacio') && seTocan(this.bulto(k, x, y, w, 1, d), q.caja)); }
  /** Prueba un mueble contra el muro. Devuelve si entró. */
  private mueble(k: Cara, q: Pieza, x: number, aire: number): boolean {
    const y = this.pisoEn(this.en(k, x, 0, q.b[2] * 0.6), [k.y0 + 1.5, ...this.paso.filter((p) => { const o = this.en(k, x, 0, 1); return Math.hypot(p.x - o.x, p.z - o.z) < 14; }).slice(0, 5).map((p) => p.y + 1)]); if (y === null || y + q.b[1] > k.y1 - 0.4 || Math.abs(x) + q.b[0] / 2 > k.l / 2 - 0.5 || !this.apoya(k, x, y, q.b[0], q.b[2])) return false;
    const b = this.bulto(k, x, y + 0.05, ...q.b); if (this.choca(b, aire)) return false; this.pon(q, this.marco(k.r, Y, k.n, this.en(k, x, y, 0)), b); return true;
  }
  /** El mueble que dice qué es esta sala: en el muro más ancho donde entre, al centro y con candelabros a los lados. */
  private principal(cs: Cara[], o: Oficio): void {
    for (const k of cs) for (const x of [0, k.l * 0.18, -k.l * 0.18, k.l * 0.32, -k.l * 0.32]) { if (!this.mueble(k, o.foco, x, 0.9)) continue; const p = this.en(k, x, 0, 2.4), y = this.pisoEn(p, [this.veda[this.veda.length - 1].min.y + 1]) ?? 0; this.luces.push(v3(p.x, y + 3, p.z)); for (const s of [-1, 1]) if (this.mueble(k, CANDELABRO, x + s * (o.foco.b[0] / 2 + 1.2), 0.7)) for (const m of [1]) this.mueble(k, o.pie, x + s * (o.foco.b[0] / 2 + 2.4 + o.pie.b[0] / 2 + m * 0.2), 0.8); return; }
  }
  /** Velas a los lados del recorrido: quien subió antes las dejó prendidas, y de paso dicen por dónde se sigue. */
  private camino(): void {
    let n = 0; for (const r of this.g.lev.rutas[this.c.i]) for (let q = 1; q < r.length && n < 9; q++) {
      const a = r[q - 1].p, b = r[q].p, l = Math.hypot(b.x - a.x, b.z - a.z); if (l < 3) continue; const u = v3((b.x - a.x) / l, 0, (b.z - a.z) / l), d = v3(u.z, 0, -u.x);
      for (let s = 2.5; s < l && n < 9; s += 11) { const c = mezcla(a, b, s / l), w = (n + q) % 2 ? 1 : -1; for (const f of [2.9 * w, -2.9 * w, 3.8 * w, -3.8 * w]) { const o = mas(c, d, f), y = this.pisoEn(o, [c.y + 1.2]); if (y === null || Math.abs(y - c.y) > 1.6) continue; const alto = n % 3 === 1, pz = alto ? CANDELABRO : CIRIOS, m = alto ? 0.85 : 0.65, bb: Caja3 = { min: v3(o.x - m, y + 0.05, o.z - m), max: v3(o.x + m, y + pz.b[1], o.z + m) }; if (this.choca(bb, 1.1) || [[m, m], [-m, m], [m, -m], [-m, -m]].some(([x, z]) => { const h = this.g.mundo.rayo(v3(o.x + x, y + 0.4, o.z + z), v3(0, -1, 0), 1); return !h || Math.abs(h.p.y - y) > 0.12; })) continue; const g = v3(-d.x * Math.sign(f), 0, -d.z * Math.sign(f)); this.pon(pz, this.marco(v3(g.z, 0, -g.x), Y, g, mas(v3(o.x, y, o.z), g, -0.6)), bb); if (this.luces.length < 3 && alto) this.luces.push(v3(o.x, y + 2.8, o.z)); n++; break; } }
    }
  }
  /** ¿Se ve entero desde la sala? Nada de colgar algo detrás de una plataforma, una rampa o una columna. */
  private despejado(k: Cara, x: number, y: number, w: number, h: number): boolean { const a = this.en(k, x - w / 2, y, 0.06), b = this.en(k, x + w / 2, y, 1.3), c: Caja3 = { min: v3(Math.min(a.x, b.x), y, Math.min(a.z, b.z)), max: v3(Math.max(a.x, b.x), y + h, Math.max(a.z, b.z)) }; return !this.ss.some((s) => s.mat !== 'invisible' && s.mat !== 'muro' && seTocan(c, s.b, 0.04)); }
  /** Cada muro se compone como una fachada: vanos simétricos desde el eje, estandartes a la misma altura en unos y nichos iguales en los otros. Las líneas son las mismas en toda la sala. Lo que no entra de un lado tampoco va del otro. */
  private vestir(k: Cara, vuelta: number, gigante: boolean): boolean {
    // en una torre redonda cada paño es angosto: uno de cada cuatro lleva pieza, otro estandarte, y los de al lado descansan
    const giro = this.c.dato.redondo ? ((Math.round((Math.atan2(k.n.x, k.n.z) / Math.PI) * 8) % 4) + 4) % 4 : -1; if (giro >= 0 && (giro % 2 || k.l < 7)) return gigante;
    const lab = this.labrado.get(k) ?? [], libreDe = (a: number, b: number): boolean => !lab.some(([p, q]) => a < q && b > p);
    const H = k.y1 - k.y0, n = Math.max(1, Math.round(k.l / 8.4)), ancho = k.l / n, pies = this.mezcla(this.piezas('pie'), this.of?.pie), muros = this.mezcla(this.piezas('muro'), this.of?.muro), E = Math.max(1, Math.min(this.e, ancho / 5.4)), gig = this.piezas('gigante')[0], sale = (x: number, y: number, e = 1): Matrix4 => this.marco(k.r, Y, k.n, this.en(k, x, y, 0), e), eje = (i: number): number => -k.l / 2 + (i + 0.5) * ancho;
    if (!gigante && gig && n % 2 && giro < 0 && k.l > gig.b[0] + 1.5 && H > gig.b[1] + 7) for (const f of [0.52, 0.66, 0.4]) { const y = k.y0 + (H - gig.b[1]) * f, b = this.bulto(k, 0, y, ...gig.b); if (this.choca(b, 1) || !libreDe(y, y + gig.b[1]) || !this.despejado(k, 0, y, gig.b[0], gig.b[1])) continue; this.pon(gig, sale(0, y), b); gigante = true; break; }
    const q = pies.length ? pies[vuelta % pies.length] : null, F0 = this.fila + 5.4, paso = 1.6, /** Lo que ya ocupa cada par, para dejar aire entre fila y fila. */ pares = muros.filter((p) => !p.sola), singular = muros.find((p, i) => p.sola && (i + vuelta) % 2 === 0) ?? muros.find((p) => p.sola), telaE = Math.min(this.e, 1.35), telaW = (this.R === 'viento' ? 2.3 : 2) * telaE, telaH = (this.R === 'viento' ? 7.6 : 6.4) * telaE;
    for (let m = 0; m < Math.ceil(n / 2); m++) {
      const par = m === n - 1 - m ? [m] : [m, n - 1 - m], nicho = singular && par.length === 1 && (n > 1 || giro >= 0) && !this.puestas.has(singular) ? singular : (pares[vuelta % Math.max(1, pares.length)] ?? null), tela = ancho > 3 && (giro >= 0 ? giro === 2 : n === 1 ? vuelta % 2 === 0 : (Math.ceil(n / 2) - 1 - m) % 2 === 0);
      if (q && !tela && ancho > q.b[0] + 0.8) for (const i of par) { const x = eje(i), o = this.en(k, x, 0, 0.7); for (const h of [k.y0 + 1.5, ...this.paso.filter((p) => Math.hypot(p.x - o.x, p.z - o.z) < 9).slice(0, 3).map((p) => p.y + 1)]) { const s = this.g.mundo.rayo(v3(o.x, h, o.z), v3(0, -1, 0), 4); if (!s || s.n.y < 0.95 || s.s.movil) continue; const y = s.p.y + 0.01, b = this.bulto(k, x, y + 0.05, ...q.b); if (y + q.b[1] > k.y1 || y + q.b[1] > F0 + 0.4 || this.choca(b, 0.75)) continue; this.pon(q, sale(x, y), b); break; } }
      let puso = 0, libre = -1e9; for (let f = 0; f < 40 && puso < 1; f++) {
        const y = F0 + (giro === 2 ? 3.2 : 0) + f * paso; if (y < k.y0 + 0.6 || y < libre) continue;
        if (tela) { const alto = y + telaH; if (alto > k.y1 - 1.5) break; if (!libreDe(y, alto) || !par.every((i) => this.despejado(k, eje(i), y, telaW + 0.6, telaH) && !this.choca(this.bulto(k, eje(i), y, telaW, telaH, 0.5), 1.7))) continue; for (const i of par) this.estandarte(k, eje(i), alto, telaW, telaH); puso++; libre = alto + 3.2; }
        else if (nicho) { const e = Math.max(1, Math.min(E, (ancho - 1.8) / nicho.b[0])), [w, h, d] = nicho.b.map((v) => v * e); if (ancho < w + 1.7 || y + h > k.y1 - 1.2) break; if (!libreDe(y, y + h)) continue; const bs = par.map((i) => this.bulto(k, eje(i), y, w, h, d)); if (bs.some((b) => this.choca(b, 0.9)) || !par.every((i) => this.despejado(k, eje(i), y, w, h))) continue; par.forEach((i, j) => this.pon(nicho, sale(eje(i), y, e), bs[j])); puso++; libre = y + h + 4; }
      }
    }
    return gigante;
  }
  /** Lo que cuelga, los haces que entran por la reja y, donde el techo es macizo, sus nervios. */
  private techo(vuelta: number): void {
    const v = this.c.vols[0], w = v.max.x - v.min.x, l = v.max.z - v.min.z, col = this.mezcla(this.piezas('techo'), this.of?.techo), reja = this.ss.some((s) => s.mat === 'invisible' && s.b.max.y > v.max.y - 0.6); let n = 0;
    if (Math.min(w, l) >= 12) for (const [fx, fz] of [[0.5, 0.5], [0.28, 0.3], [0.72, 0.7], [0.72, 0.3], [0.28, 0.7], [0.5, 0.2], [0.5, 0.8]]) {
      if (n >= 4) break; const p = v3(v.min.x + w * fx, v.max.y - 1, v.min.z + l * fz), q = col[(vuelta + n) % col.length], a = this.az.sig() < 0.5 ? 0 : Math.PI / 2, e = this.e, m = (Math.max(q.b[0], q.b[2]) * e) / 2, b: Caja3 = { min: v3(p.x - m, p.y - q.b[1] * e, p.z - m), max: v3(p.x + m, p.y - 0.7, p.z + m) };
      if (this.g.mundo.rayo(v3(p.x, b.min.y, p.z), v3(0, -1, 0), 5) || this.choca(b, 1.6)) continue; this.pon(q, this.marco(v3(Math.cos(a), 0, -Math.sin(a)), Y, v3(Math.sin(a), 0, Math.cos(a)), p, e), b); n++;
    }
    const boca = this.c.dato.boca; if (boca) { const p = aMundo(this.c, boca.p), a = boca.s * 0.72, o = new Mesh(tallarHaces([{ p: v3(p.x, p.y - 1, p.z), ax: a, az: a, alto: Math.min(40, v.max.y - v.min.y - 2) }]), (haz ??= matHaz())); o.renderOrder = 6; this.gr.add(o); return; } // por la boca cae la luz: desde el fondo se ve adónde hay que llegar
    if (reja) {
      const z = l >= w, L = (z ? l : w) * 0.62, an = (z ? w : l) * 0.5, m = Math.min(3, Math.max(1, Math.round(L / 13))), hs = Array.from({ length: m }, (_, i) => { const f = -L / 2 + ((i + 0.5) * L) / m, g = (L / m) * 0.6; return { p: v3((v.min.x + v.max.x) / 2 + (z ? 0 : f), v.max.y - 1.7, (v.min.z + v.max.z) / 2 + (z ? f : 0)), ax: z ? an : g, az: z ? g : an, alto: Math.min(34, v.max.y - v.min.y - 1) }; });
      const o = new Mesh(tallarHaces(hs), (haz ??= matHaz())); o.renderOrder = 6; this.gr.add(o); return;
    }
    for (const u of this.c.vols) { const t = this.piedraDe(0.5), lz = u.max.z - u.min.z, lx = u.max.x - u.min.x, z = lz >= lx, L = z ? lz : lx, m = Math.floor(L / 7); for (let i = 1; i < m; i++) { const f = (i / m) * L, b: Caja3 = z ? { min: v3(u.min.x + 1, u.max.y - 1.6, u.min.z + f - 0.4), max: v3(u.max.x - 1, u.max.y - 1, u.min.z + f + 0.4) } : { min: v3(u.min.x + f - 0.4, u.max.y - 1.6, u.min.z + 1), max: v3(u.min.x + f + 0.4, u.max.y - 1, u.max.z - 1) }; if (this.choca(b, 0.3, false)) continue; const o = mezcla(b.min, b.max, 0.5); t.bisel = 0.14; t.recta(o.x, o.y, o.z, b.max.x - b.min.x, 0.6, b.max.z - b.min.z); t.bisel = 0; for (const s of [-1, 0, 1]) { const p = v3(o.x + (z ? (s * lx) / 3.2 : 0), b.min.y + 0.06, o.z + (z ? 0 : (s * lz) / 3.2)); t.torno([[0.02, -0.5], [0.2, -0.3], [0.42, -0.16], [0.5, 0], [0.5, 0.12]], 8, { suave: false, cantos: true, tapas: false }, p.x, p.y, p.z); } } }
  }
  /** Las losas y pasarelas que vuelan llevan por debajo su bastidor de vigas, y remaches en el canto. */
  private bajos(): void {
    for (const s of this.ss) { if ((s.mat !== 'piso' && s.mat !== 'pieza') || !s.llano || s.h.y > 0.6 || s.h.x * s.h.z < 1.2 || s.h.x * s.h.z > 90) continue; const b = s.b, y = b.min.y - 0.17, ax = s.h.x * 0.88, az = s.h.z * 0.88; if (this.choca(caja(v3(s.c.x, y - 0.05, s.c.z), ax, 0.1, az), 0.1)) continue; const t = this.metal(0x34374c), z = az > ax, L = z ? az : ax, n = Math.max(2, Math.round(L / 1.7)); t.bisel = 0.05; for (const q of [-1, 1]) if (z) t.recta(s.c.x + q * ax, y, s.c.z, 0.22, 0.34, az * 2); else t.recta(s.c.x, y, s.c.z + q * az, ax * 2, 0.34, 0.22); for (let i = 0; i <= n; i++) { const f = -L + (i / n) * 2 * L; if (z) t.recta(s.c.x, y + 0.03, s.c.z + f, ax * 2, 0.24, 0.18); else t.recta(s.c.x + f, y + 0.03, s.c.z, 0.18, 0.24, az * 2); } t.bisel = 0; }
  }
  /** Ménsulas bajo cada losa y mástiles con estandarte por fuera de las esquinas, donde nadie pisa. */
  private afuera(): void {
    for (const s of this.ss) {
      if (s.mat !== 'piso' || !s.llano || s.h.x * s.h.z < 7) continue; const b = s.b, o = s.c, t = this.piedraDe(0.55), z = s.h.z > s.h.x, L = z ? s.h.z : s.h.x, an = (z ? s.h.x : s.h.z) * 1.7, n = Math.max(1, Math.round(L / 4));
      for (let i = 0; i < n; i++) { const f = -L + ((i + 0.5) * 2 * L) / n, x = o.x + (z ? 0 : f), q = o.z + (z ? f : 0); if (!this.choca(caja(v3(x, b.min.y - 1.2, q), z ? an / 2 : 0.6, 1.1, z ? 0.6 : an / 2), 0.5)) t.prisma(x, b.min.y - 2.2, q, z ? an * 0.25 : 0.4, z ? 0.4 : an * 0.25, z ? an : 1, z ? 1 : an, 2.2); }
      let puso = 0; for (const [i, j] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) { if (puso > 1) break; const p = v3(o.x + i * (s.h.x + 0.22), b.max.y, o.z + j * (s.h.z - 0.5)), e = caja(mas(p, Y, 3.6), 0.4, 3.4, 0.4); if (this.choca(e, 1.1)) continue; this.metal(0x2c2e42, 1.2).recta(p.x, p.y + 2.7, p.z, 0.22, 7.4, 0.22).tinte(P.paja, 0.7).prisma(p.x, p.y + 6.4, p.z, 0.3, 0.3, 0.02, 0.02, 0.9); this.estandarte({ n: v3(i), r: v3(0, 0, -i), c: v3(p.x, 0, p.z), l: 2, y0: 0, y1: 0 }, 0, p.y + 6.2, 1.5, 4.4); this.veda.push(e); puso++; }
    }
  }
}
