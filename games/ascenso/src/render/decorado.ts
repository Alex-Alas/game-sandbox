// Decorado: lo que hace que una sala sea de alguien. Pilastras, frisos y nervios dan estructura; cada región cuelga y apoya sus propios objetos.
// Se pone por reglas (vano por vano, sin tapar la ruta, los rieles ni las puertas) y no toca la simulación.
import { type BufferGeometry, type Group, InstancedMesh, type Material, Matrix4, Mesh, Vector3 } from 'three';
import { Azar } from '../sim/azar.ts';
import { aConector, seTocan, type Colocado } from '../sim/castillo.ts';
import type { Caja3, Region } from '../sim/obra.ts';
import type { Partida } from '../sim/partida.ts';
import { enRiel } from '../sim/rieles.ts';
import { dist, mas, mezcla, v3, type V3 } from '../sim/vec.ts';
import { geoTela, matHaz, matTela, tallarHaces } from './aire.ts';
import { DE_REGION } from './materiales.ts';
import { AIRE, P } from './paleta.ts';
import { PIEZAS, type Pieza, type Sitio } from './piezas.ts';
import { Talla } from './talla.ts';

const GEO = new Map<Pieza, BufferGeometry>(), telas = new Map<Region, Material>(); let tela: BufferGeometry | null = null, haz: Material | null = null;
/** Lo que se talla una vez y comparten todos los castillos lleva esta marca: no se suelta con la partida. */
const comparte = (g: BufferGeometry): BufferGeometry => { g.userData.compartida = true; return g; };
const geo = (p: Pieza, r: Region): BufferGeometry => { let g = GEO.get(p); if (!g) { const t = new Talla(); p.f(t, (k) => { t.extra = [-9999, -9998, k + DE_REGION[r]]; return t; }); GEO.set(p, (g = comparte(t.geometria()))); } return g; };

/** Una cara interior de muro: normal hacia la sala, derecha, centro del largo sobre el plano y alturas. */
interface Cara { n: V3; r: V3; c: V3; l: number; y0: number; y1: number }
const Y = v3(0, 1), caja = (p: V3, x: number, y: number, z: number): Caja3 => ({ min: v3(p.x - x, p.y - y, p.z - z), max: v3(p.x + x, p.y + y, p.z + z) });

/** Suma la estructura de un tramo a su talla y deja lo suelto en `gr`. */
export function decorar(g: Partida, c: Colocado, t: Talla, yy: [number, number], gr: Group, mat: Material): void { new Decorado(g, c, t, yy, gr, mat).hacer(); }

class Decorado {
  private ss: { mat: string; h: V3; c: V3; llano: boolean; b: Caja3 }[]; /** Donde no va nada. */ private veda: Caja3[] = []; /** De esas, las que tampoco dejan pasar una pilastra. */ private fijas = 0; /** Por dónde pasa el jugador. */ private paso: V3[] = [];
  private puestas = new Map<Pieza, Matrix4[]>(); private telaM: Matrix4[] = []; private total = 0; private az: Azar; private R: Region; private piedra: number; /** Las salas altas llevan piezas más grandes. */ private e = 1;
  private g: Partida; private c: Colocado; private t: Talla; private yy: [number, number]; private gr: Group; private mat: Material;
  constructor(g: Partida, c: Colocado, t: Talla, yy: [number, number], gr: Group, mat: Material) {
    this.g = g; this.c = c; this.t = t; this.yy = yy; this.gr = gr; this.mat = mat; const v = c.vols[0]; this.e = Math.min(1.75, Math.max(1, Math.min(v.max.y - v.min.y, v.max.x - v.min.x, v.max.z - v.min.z) / 21)); this.R = c.region; this.piedra = AIRE[c.region].piedra; this.az = new Azar(g.semilla * 733 + c.i * 97 + 5); const lev = g.lev, veda = this.veda, paso = this.paso, i = c.i;
    this.ss = g.mundo.solidos.filter((s) => s.tramo === i).map((s) => { const e = (k: 'x' | 'y' | 'z'): number => Math.abs(s.ejes[0][k]) * s.h.x + Math.abs(s.ejes[1][k]) * s.h.y + Math.abs(s.ejes[2][k]) * s.h.z, h = v3(e('x'), e('y'), e('z')); return { mat: s.mat, h, c: s.c, llano: s.ejes[1].y > 0.99, b: caja(s.c, h.x, h.y, h.z) }; });
    for (const k of [...c.dato.entradas, ...c.dato.salidas]) veda.push(caja(mas(aConector(c, k).p, Y, 3), 4.4, 3.8, 4.4)); for (const s of lev.sellos) if (s.tramo === i) veda.push(caja(mas(s.p, Y, 3.2), 3.2, 3.6, 3.2));
    for (const { a, tramo } of lev.adornos) if (tramo === i) { const al = a.t === 'cadena' ? a.e.y / 2 : 0; veda.push(caja(mas(a.p, Y, al), Math.max(1, a.e.x), al || Math.max(1, a.e.y), Math.max(1, a.e.z))); }
    for (const s of this.ss) if (s.mat === 'correr') veda.push(caja(s.c, s.h.x + 0.6, s.h.y + 0.6, s.h.z + 0.6)); this.fijas = veda.length;
    for (const p of lev.porTramo[i]) {
      if (p.t === 'viento') veda.push(p.caja); else if (p.t === 'prensa') veda.push(caja(mas(p.c, Y, p.recorrido / 2), p.h.x + 0.4, p.h.y + p.recorrido / 2, p.h.z + 0.4)); else if (p.t === 'cuchilla') veda.push(caja(p.c, p.largo + 0.4, p.largo + 0.4, p.largo + 0.4));
      else if (p.t === 'vapor') veda.push(caja(mas(p.c, Y, p.alto / 2), p.r + 0.6, p.alto / 2, p.r + 0.6)); else if (p.t === 'flota') veda.push(caja(mas(p.c, Y, p.rec / 2), p.h.x, p.h.y + p.rec / 2 + 2, p.h.z)); else if (p.t === 'fragil') veda.push(caja(mas(p.c, Y, 1.4), p.h.x, 1.6, p.h.z));
    }
    for (const r of lev.rutas[i]) for (let q = 1; q < r.length; q++) { const n = Math.max(1, Math.ceil(dist(r[q - 1].p, r[q].p))); for (let k = 0; k <= n; k++) paso.push(mas(mezcla(r[q - 1].p, r[q].p, k / n), Y, 1.4)); }
    for (const r of lev.rieles) if (r.tramo === i) for (let s = 0; s <= r.largo; s++) paso.push(mas(enRiel(r, s).p, Y, 1.2)); for (const p of lev.puestos[i]) paso.push(mas(p.p, Y, 1.2)); for (const d of lev.discos) if (d.tramo === i) paso.push(d.p); for (const a of lev.anclas) if (a.tramo === i) paso.push(a.p);
  }
  /** ¿Tapa el camino, un riel, una puerta u otro sólido? `m`: aire que se le deja al que pasa. */
  private choca(b: Caja3, m: number, solidos = true): boolean { return this.veda.some((v) => seTocan(b, v)) || (solidos && this.ss.some((s) => s.mat !== 'invisible' && seTocan(b, s.b, 0.04))) || this.paso.some((p) => p.x > b.min.x - m && p.x < b.max.x + m && p.z > b.min.z - m && p.z < b.max.z + m && p.y > b.min.y - 1.4 && p.y < b.max.y + 1.4); }
  private limpio(b: Caja3): boolean { for (let i = 0; i < this.fijas; i++) if (seTocan(b, this.veda[i])) return false; return true; }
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

  hacer(): void {
    if (this.c.dato.exterior) this.afuera(); else { const alta = Math.max(...this.c.vols.map((v) => v.max.y)); let gigante = false, vuelta = this.az.entero(7); for (const k of this.caras()) { this.estructura(k, alta); if (this.total <= 22) gigante = this.vestir(k, vuelta, gigante); vuelta++; } this.techo(vuelta); }
    for (const [p, ms] of this.puestas) { const o = new InstancedMesh(geo(p, this.R), this.mat, ms.length); ms.forEach((m, i) => { o.setMatrixAt(i, m); }); o.castShadow = p.s !== 'muro'; o.receiveShadow = true; o.computeBoundingSphere(); this.gr.add(o); }
    if (this.telaM.length) { let m = telas.get(this.R); if (!m) telas.set(this.R, (m = matTela(this.R))); const o = new InstancedMesh((tela ??= comparte(geoTela())), m, this.telaM.length); this.telaM.forEach((x, i) => { o.setMatrixAt(i, x); }); o.computeBoundingSphere(); o.boundingSphere!.radius += 2; this.gr.add(o); }
  }
  /** Las paredes de la sala, de la más grande a la más chica. */
  private caras(): Cara[] {
    const l: Cara[] = []; for (const s of this.ss) { if (s.mat !== 'muro' || s.h.y < 2.2) continue; for (const v of this.c.vols) for (const k of ['x', 'z'] as const) { if (s.h[k] > 0.61) continue; const o = k === 'x' ? 'z' : 'x'; for (const [lado, sg] of [['min', 1], ['max', -1]] as const) if (s.h[o] >= 2 && Math.abs(s.b[lado][k] - v[lado][k]) < 0.05) { const n = k === 'x' ? v3(sg) : v3(0, 0, sg), p = v3(s.c.x, 0, s.c.z); p[k] = s.c[k] + sg * s.h[k]; l.push({ n, r: v3(n.z, 0, -n.x), c: p, l: s.h[o] * 2, y0: s.b.min.y, y1: s.b.max.y }); } } }
    return l.sort((a, b) => b.l * (b.y1 - b.y0) - a.l * (a.y1 - a.y0));
  }
  /** Pilastras con ménsula, cornisa y friso. */
  private estructura(k: Cara, alta: number): void {
    const t = this.piedraDe(0.72), H = k.y1 - k.y0, n = Math.max(1, Math.round(k.l / 8.4)), ancho = k.l / n, ejes = [k.r, Y, k.n], arriba = k.y1 > alta - 2.5, en = (x: number, y: number, z: number): V3 => this.en(k, x, y, z);
    const barra = (x: number, y: number, w: number, h: number, d: number): void => { if (this.limpio(this.bulto(k, x, y - h / 2, w, h, d))) t.caja(en(x, y, d / 2), ejes, v3(w / 2, h / 2, d / 2)); };
    for (let i = 0; i <= n; i++) {
      const x = -k.l / 2 + i * ancho + (i === 0 ? 0.5 : i === n ? -0.5 : 0), y = k.y1 - 2.5; if (!this.limpio(this.bulto(k, x, k.y0, 1.1, H, 0.3))) continue; t.caja(en(x, k.y0 + H / 2, 0.11), ejes, v3(0.46, H / 2, 0.11)); if (!arriba) continue;
      t.caja(en(x, y - 0.2, 0.2), ejes, v3(0.6, 0.16, 0.2)); t.cuad(en(x - 0.6, y, 0.4), en(x + 0.6, y, 0.4), en(x + 0.6, k.y1 - 1, 1.3), en(x - 0.6, k.y1 - 1, 1.3)); // ménsula
      for (const s of [-1, 1]) { const q = [en(x + s * 0.6, y, 0), en(x + s * 0.6, y, 0.4), en(x + s * 0.6, k.y1 - 1, 1.3), en(x + s * 0.6, k.y1 - 1, 0)]; if (s < 0) t.cuad(q[0], q[1], q[2], q[3]); else t.cuad(q[1], q[0], q[3], q[2]); }
    }
    for (let i = 0; i < n; i++) { const x = -k.l / 2 + (i + 0.5) * ancho; if (arriba) barra(x, k.y1 - 0.75, ancho, 0.5, 0.34); if (H > 13) barra(x, k.y0 + Math.min(H * 0.55, 11), ancho - 1, 0.3, 0.16); }
  }
  /** Un vano, un objeto al pie; si queda muro arriba, otro más liviano. Una sola pieza gigante por sala. */
  private vestir(k: Cara, vuelta: number, gigante: boolean): boolean {
    const H = k.y1 - k.y0, n = Math.max(1, Math.round(k.l / 8.4)), ancho = k.l / n, pies = this.piezas('pie'), muros = this.piezas('muro'), E = Math.min(this.e, ancho / 5.4), gig = this.piezas('gigante')[0], sale = (x: number, y: number, e = 1): Matrix4 => this.marco(k.r, Y, k.n, this.en(k, x, y, 0), e);
    if (!gigante && gig && k.l > gig.b[0] + 1.5 && H > gig.b[1] + 7) for (const f of [0.52, 0.66, 0.4]) { const y = k.y0 + (H - gig.b[1]) * f, b = this.bulto(k, 0, y, ...gig.b); if (this.choca(b, 1)) continue; this.pon(gig, sale(0, y), b); gigante = true; break; }
    for (let i = 0; i < n; i++) {
      const x = -k.l / 2 + (i + 0.5) * ancho, o = this.en(k, x, 0, 0.7), q = pies.length ? pies[(vuelta + i) % pies.length] : null; let puso = false;
      if (q && ancho > q.b[0] + 0.8 && (i + vuelta) % 2 === 0) for (const h of [k.y0 + 1.5, ...this.paso.filter((p) => Math.hypot(p.x - o.x, p.z - o.z) < 9).slice(0, 3).map((p) => p.y + 1)]) { const s = this.g.mundo.rayo(v3(o.x, h, o.z), v3(0, -1, 0), 4); if (!s || s.n.y < 0.95 || s.s.movil) continue; const y = s.p.y + 0.01, b = this.bulto(k, x, y + 0.05, ...q.b); if (y + q.b[1] > k.y1 || this.choca(b, 0.75)) continue; this.pon(q, sale(x, y), b); puso = true; break; }
      let arriba = 0; for (let y = k.y0 + (puso ? 9.5 : 4.6); y < k.y1 - 4 && arriba < 2; y += 3.1) {
        if ((vuelta + i + arriba) % 3 === 2 || (this.R === 'viento' && (vuelta + i) % 2 === 0)) { const h = Math.min((this.R === 'viento' ? 8.5 : 6) * this.e, k.y1 - y - 1.6); if (h > 3.4 && ancho > 3 && this.estandarte(k, x, y + h, (this.R === 'viento' ? 2.3 : 1.9) * Math.min(this.e, h / 5), h)) { arriba++; y += h; } continue; }
        const m = muros[(vuelta + i + arriba * 2) % muros.length], e = Math.max(1, E), b = this.bulto(k, x, y, m.b[0] * e, m.b[1] * e, m.b[2] * e); if (ancho < m.b[0] * e + 0.6 || y + m.b[1] * e > k.y1 - 1.2 || this.choca(b, 0.9)) continue; this.pon(m, sale(x, y, e), b); arriba++; y += m.b[1] * e;
      }
    }
    return gigante;
  }
  /** Lo que cuelga, los haces que entran por la reja y, donde el techo es macizo, sus nervios. */
  private techo(vuelta: number): void {
    const v = this.c.vols[0], w = v.max.x - v.min.x, l = v.max.z - v.min.z, col = this.piezas('techo'), reja = this.ss.some((s) => s.mat === 'invisible' && s.b.max.y > v.max.y - 0.6); let n = 0;
    if (Math.min(w, l) >= 12) for (const [fx, fz] of [[0.5, 0.5], [0.28, 0.3], [0.72, 0.7], [0.72, 0.3], [0.28, 0.7], [0.5, 0.2], [0.5, 0.8]]) {
      if (n >= 4) break; const p = v3(v.min.x + w * fx, v.max.y - 1, v.min.z + l * fz), q = col[(vuelta + n) % col.length], a = this.az.sig() < 0.5 ? 0 : Math.PI / 2, e = this.e, m = (Math.max(q.b[0], q.b[2]) * e) / 2, b: Caja3 = { min: v3(p.x - m, p.y - q.b[1] * e, p.z - m), max: v3(p.x + m, p.y - 0.7, p.z + m) };
      if (this.g.mundo.rayo(v3(p.x, b.min.y, p.z), v3(0, -1, 0), 5) || this.choca(b, 1.6)) continue; this.pon(q, this.marco(v3(Math.cos(a), 0, -Math.sin(a)), Y, v3(Math.sin(a), 0, Math.cos(a)), p, e), b); n++;
    }
    if (reja) {
      const z = l >= w, L = (z ? l : w) * 0.62, an = (z ? w : l) * 0.5, m = Math.min(3, Math.max(1, Math.round(L / 13))), hs = Array.from({ length: m }, (_, i) => { const f = -L / 2 + ((i + 0.5) * L) / m, g = (L / m) * 0.6; return { p: v3((v.min.x + v.max.x) / 2 + (z ? 0 : f), v.max.y - 1.7, (v.min.z + v.max.z) / 2 + (z ? f : 0)), ax: z ? an : g, az: z ? g : an, alto: Math.min(34, v.max.y - v.min.y - 1) }; });
      const o = new Mesh(tallarHaces(hs), (haz ??= matHaz())); o.renderOrder = 6; this.gr.add(o); return;
    }
    for (const u of this.c.vols) { const t = this.piedraDe(0.5), lz = u.max.z - u.min.z, lx = u.max.x - u.min.x, z = lz >= lx, L = z ? lz : lx, m = Math.floor(L / 7); for (let i = 1; i < m; i++) { const f = (i / m) * L, b: Caja3 = z ? { min: v3(u.min.x + 1, u.max.y - 1.6, u.min.z + f - 0.4), max: v3(u.max.x - 1, u.max.y - 1, u.min.z + f + 0.4) } : { min: v3(u.min.x + f - 0.4, u.max.y - 1.6, u.min.z + 1), max: v3(u.min.x + f + 0.4, u.max.y - 1, u.max.z - 1) }; if (this.choca(b, 0.3, false)) continue; const o = mezcla(b.min, b.max, 0.5); t.recta(o.x, o.y, o.z, b.max.x - b.min.x, 0.6, b.max.z - b.min.z); } }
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
