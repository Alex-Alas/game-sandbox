// El detalle de los reinos: lo que se ve de cerca. Recorre cada piedra que se pisa o se toca y la viste según qué es: sendero por donde va el camino, borde que
// se desarma, escalones sobre las rampas, tejas en los techos, estratos y raíces en la roca. Lo chico va instanciado y no choca con nadie.
import { type BufferGeometry, type Group, InstancedMesh, type Material, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { Azar } from '../sim/azar.ts';
import type { Colocado } from '../sim/castillo.ts';
import type { Solido } from '../sim/colision.ts';
import type { LienzoId } from '../sim/lienzos.ts';
import type { Partida } from '../sim/partida.ts';
import { cruz, largo, mas, punto, resta, unidad, v3, type V3 } from '../sim/vec.ts';
import { DE_REGION } from './materiales.ts';
import type { Ropa } from './paisaje.ts';
import { Talla } from './talla.ts';

export type Brote = 'pasto' | 'flor' | 'piedrita' | 'hoja' | 'hueso' | 'papel' | 'cubo' | 'lapiz' | 'vela' | 'copo' | 'ficha' | 'honguito' | 'frasco' | 'caracola' | 'viruta' | 'baldosa' | 'cascote' | 'gota';
/** Qué crece o quedó tirado en cada mundo; lo primero es lo que más hay. `borde`: cómo termina un piso. */
const SUELO: Record<LienzoId, { hay: Brote[]; borde: 'fleco' | 'canto'; denso: number }> = {
  alba: { hay: ['cascote', 'hoja', 'vela', 'pasto'], borde: 'canto', denso: 0.3 }, maqueta: { hay: ['cubo', 'pasto', 'lapiz', 'hoja'], borde: 'canto', denso: 0.26 }, tinta: { hay: ['pasto', 'gota', 'papel', 'cascote'], borde: 'fleco', denso: 0.42 },
  ps1: { hay: ['cascote', 'hueso', 'papel', 'vela'], borde: 'canto', denso: 0.34 }, roja: { hay: ['vela', 'cascote', 'hueso', 'vela'], borde: 'canto', denso: 0.32 }, medianoche: { hay: ['copo', 'pasto', 'piedrita', 'copo'], borde: 'fleco', denso: 0.34 },
  damero: { hay: ['ficha', 'baldosa', 'cubo', 'ficha'], borde: 'canto', denso: 0.13 }, cuento: { hay: ['pasto', 'flor', 'honguito', 'pasto'], borde: 'fleco', denso: 0.95 }, crepusculo: { hay: ['pasto', 'flor', 'hoja', 'piedrita'], borde: 'fleco', denso: 0.7 },
  verde: { hay: ['baldosa', 'frasco', 'papel', 'pasto'], borde: 'canto', denso: 0.3 }, sol: { hay: ['pasto', 'flor', 'caracola', 'piedrita'], borde: 'fleco', denso: 0.42 }, taller: { hay: ['viruta', 'lapiz', 'papel', 'cubo'], borde: 'canto', denso: 0.28 },
};
type Molde = (t: Talla, R: Ropa, v: number) => void;
const MOLDE: Record<string, Molde> = {
  pasto: (t, R, v) => { for (let i = 0; i < 7; i++) { const a = i * 0.9 + v, q = 0.08 + (i % 3) * 0.07, H = 0.34 + ((i * 37 + v * 11) % 7) * 0.05, d = 0.16 + (i % 2) * 0.12, X = Math.sin(a) * q, Z = Math.cos(a) * q; t.tinte(R.hojas[i % 3 ? 0 : 1], 0.85 + i * 0.05).tubo([v3(X, -0.03, Z), v3(X + Math.sin(a) * d * 0.4, H * 0.6, Z + Math.cos(a) * d * 0.4), v3(X + Math.sin(a) * d, H, Z + Math.cos(a) * d)], [[0.05, 0.02], [0.038, 0.015], 0.004], 3, { pasos: 1 }); } },
  flor: (t, R, v) => { for (let i = 0; i < 3; i++) { const a = i * 2.1 + v, X = Math.sin(a) * 0.2, Z = Math.cos(a) * 0.2, H = 0.36 + i * 0.12; t.tinte(R.hojas[0]).tubo([v3(X, 0, Z), v3(X * 1.4, H, Z * 1.4)], [0.022, 0.016], 4); for (let k = 0; k < 5; k++) { const b = k * 1.257; t.tinte(R.tela[(v + i) % 3 | 0]).tubo([v3(X * 1.4, H, Z * 1.4), v3(X * 1.4 + Math.sin(b) * 0.09, H + 0.05, Z * 1.4 + Math.cos(b) * 0.09), v3(X * 1.4 + Math.sin(b) * 0.16, H + 0.02, Z * 1.4 + Math.cos(b) * 0.16)], [0.02, [0.055, 0.015], 0.012], 4, { pasos: 1 }); } t.tinte(R.luz).torno([[0.01, -0.02], [0.045, 0.02], [0.01, 0.06]], 6, {}, X * 1.4, H, Z * 1.4); } },
  piedrita: (t, _R, v) => { for (let i = 0; i < 4; i++) { const r = 0.11 + ((i * 7 + v) % 4) * 0.05, a = i * 1.7 + v; t.tinte(0x8a8894).torno([[r * 0.7, -0.05], [r, r * 0.35], [r * 0.6, r * 0.8], [0.01, r * 0.9]], 6, {}, Math.sin(a) * 0.26, 0, Math.cos(a) * 0.26); } },
  cascote: (t, _R, v) => { for (let i = 0; i < 5; i++) { const s = 0.12 + ((i * 5 + v * 3) % 5) * 0.045, a = i * 1.4 + v; t.tinte(0x77727e).caja(v3(Math.sin(a) * 0.32, s * 0.4, Math.cos(a) * 0.32), [unidad(v3(1, 0.3 * Math.sin(a), a % 1)), unidad(v3(-0.3 * Math.sin(a), 1, 0)), unidad(v3(-(a % 1), 0, 1))], v3(s, s * 0.6, s * 0.8)); } },
  hoja: (t, R, v) => { for (let i = 0; i < 6; i++) { const a = i * 1.1 + v * 2, q = 0.14 + i * 0.07; t.tinte(R.hojas[i % 2], 1.05).tubo([v3(Math.sin(a) * q, 0.03, Math.cos(a) * q), v3(Math.sin(a) * (q + 0.1), 0.06, Math.cos(a) * (q + 0.1)), v3(Math.sin(a) * (q + 0.22), 0.02, Math.cos(a) * (q + 0.22))], [0.01, [0.07, 0.012], 0.01], 4, { pasos: 1 }); } },
  hueso: (t, _R, v) => { for (let i = 0; i < 3; i++) { const a = i * 2 + v, d = v3(Math.sin(a), 0, Math.cos(a)), c = v3(Math.cos(a * 3) * 0.2, 0.07, Math.sin(a * 2) * 0.2); t.tinte(0xe2d4b0).tubo([mas(c, d, -0.24), mas(c, d, 0.24)], [0.04, 0.034], 5); for (const s of [-1, 1]) for (const k of [-1, 1]) t.torno([[0.01, -0.05], [0.06, 0], [0.01, 0.05]], 5, {}, c.x + d.x * 0.25 * s + d.z * 0.045 * k, 0.07, c.z + d.z * 0.25 * s - d.x * 0.045 * k); } },
  papel: (t, _R, v) => { for (let i = 0; i < 3; i++) { const a = i * 2.3 + v, x = Math.sin(a) * 0.24, z = Math.cos(a) * 0.24, u = v3(Math.cos(a * 2), 0.12, Math.sin(a * 2)), w = v3(-Math.sin(a * 2), 0.04, Math.cos(a * 2)); t.tinte(0xefe6cc).caja(v3(x, 0.05 + i * 0.02, z), [unidad(u), v3(0, 1), unidad(w)], v3(0.17, 0.008, 0.23)); t.tinte(0x5a5264); for (let k = -2; k < 3; k++) t.caja(v3(x + w.x * k * 0.07, 0.068 + i * 0.02, z + w.z * k * 0.07), [unidad(u), v3(0, 1), unidad(w)], v3(0.12, 0.004, 0.009)); } },
  cubo: (t, R, v) => { for (let i = 0; i < 3; i++) { const a = i * 1.9 + v, s = 0.14 + i * 0.03, u = unidad(v3(Math.cos(a), 0, Math.sin(a))); t.tinte(R.tela[i % 3]).caja(v3(Math.sin(a) * 0.26 * (i < 2 ? 1 : 0), i < 2 ? s : 0.46, Math.cos(a) * 0.26 * (i < 2 ? 1 : 0)), [u, v3(0, 1), v3(-u.z, 0, u.x)], v3(s, s, s)); } },
  lapiz: (t, R, v) => { const u = v3(Math.sin(v), 0, Math.cos(v)); t.tinte(R.tela[v % 3 | 0]).tubo([mas(v3(0, 0.06), u, -0.5), mas(v3(0, 0.06), u, 0.36)], [0.055, 0.055], 6, { suave: false }).tinte(0xe8c898).tubo([mas(v3(0, 0.06), u, 0.36), mas(v3(0, 0.06), u, 0.52)], [0.055, 0.016], 6).tinte(0x1c1822).tubo([mas(v3(0, 0.06), u, 0.5), mas(v3(0, 0.06), u, 0.56)], [0.018, 0.003], 5); },
  vela: (t, _R, v) => { for (let i = 0; i < 4; i++) { const a = i * 1.6 + v, q = i ? 0.22 : 0, H = 0.5 - i * 0.09; t.tinte(0xf0dcae).torno([[0.13, 0], [0.09, 0.05], [0.075, H], [0.03, H + 0.01]], 7, { cantos: [2] }, Math.sin(a) * q, 0, Math.cos(a) * q).tinte(0xffb52e, 1.6).torno([[0.012, 0.03], [0.034, 0.08], [0.004, 0.2]], 5, {}, Math.sin(a) * q, H, Math.cos(a) * q); } },
  copo: (t, _R, v) => { t.tinte(0xeef4ff).torno([[0.6, -0.04], [0.5, 0.07], [0.26, 0.16], [0.01, 0.19]], 9, {}, 0, 0, 0).torno([[0.3, -0.04], [0.24, 0.09], [0.01, 0.15]], 7, {}, Math.sin(v) * 0.5, 0, Math.cos(v) * 0.5); },
  ficha: (t, R, v) => { const k = v % 3 | 0; t.tinte(v % 2 > 1 ? R.tela[0] : R.tela[1]).torno(k ? [[0.24, 0], [0.24, 0.07], [0.15, 0.14], [0.08, 0.3], [0.09, 0.44], [0.14, 0.47], [0.06, 0.5], [0.13, 0.6], [0.09, 0.72], [0.01, 0.76]] : [[0.26, 0], [0.26, 0.08], [0.16, 0.16], [0.12, 0.42], [0.2, 0.5], [0.2, 0.68], [0.12, 0.68], [0.1, 0.6]], 12, { cantos: [1, 5] }); },
  honguito: (t, R, v) => { for (let i = 0; i < 4; i++) { const a = i * 1.7 + v, q = i ? 0.22 : 0, e = 1 - i * 0.18, x = Math.sin(a) * q, z = Math.cos(a) * q; t.tinte(R.tela[1]).torno([[0.05 * e, 0], [0.04 * e, 0.24 * e]], 6, {}, x, 0, z).tinte(R.tela[0]).torno([[0.04 * e, 0.22 * e], [0.18 * e, 0.2 * e], [0.13 * e, 0.31 * e], [0.01, 0.36 * e]], 8, { cantos: [1] }, x, 0, z); } },
  frasco: (t, R, v) => { for (let i = 0; i < 3; i++) { const a = i * 2.1 + v, x = Math.sin(a) * 0.2, z = Math.cos(a) * 0.2, H = 0.26 + i * 0.07; t.tinte([0x8ac83a, 0xd8e0b0, 0xc85a3a][i]).torno([[0.09, 0], [0.1, H * 0.6], [0.045, H * 0.8], [0.045, H]], 8, { cantos: [1] }, x, 0, z).tinte(R.madera).torno([[0.052, H], [0.052, H + 0.05]], 7, {}, x, 0, z); } },
  caracola: (t, R, v) => { const p: V3[] = [], r: number[] = []; for (let i = 0; i < 14; i++) { const a = i * 0.62 + v, q = 0.24 * (1 - i / 14); p.push(v3(Math.sin(a) * q, 0.08 + i * 0.016, Math.cos(a) * q)); r.push(0.11 * (1 - i / 15)); } t.tinte(R.tela[1]).tubo(p, r, 6, { pasos: 1 }); },
  viruta: (t, R, v) => { for (let i = 0; i < 4; i++) { const a = i * 1.6 + v, s = 0.1 + i * 0.03; t.tinte(R.hojas[i % 2]).torno([[s * 0.5, 0], [s, s * 0.6], [s * 0.5, s * 1.3], [0.01, s * 1.4]], 5, { suave: false }, Math.sin(a) * 0.24, 0, Math.cos(a) * 0.24); } },
  baldosa: (t, _R, v) => { for (let i = 0; i < 4; i++) { const a = i * 1.5 + v, s = 0.17 + (i % 2) * 0.06, u = unidad(v3(Math.cos(a), 0.14 * (i - 1.5), Math.sin(a))); t.tinte(i % 2 ? 0xe4e8dc : 0x9aa89a).caja(v3(Math.sin(a) * 0.3, 0.05, Math.cos(a) * 0.3), [u, v3(0, 1), unidad(v3(-u.z, 0, u.x))], v3(s, 0.025, s * 0.7)); } },
  gota: (t, _R, v) => { t.tinte(0x0c1a22).torno([[0.42, 0], [0.36, 0.03], [0.01, 0.045]], 11, {}, 0, 0, 0); for (let i = 0; i < 4; i++) { const a = i * 1.7 + v; t.torno([[0.12, 0], [0.09, 0.03], [0.01, 0.04]], 7, {}, Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62); } },
  // ── lo que hace cada superficie ──
  laja: (t, _R, v) => { const n = 6; t.tinte(0x8c8896); const an = (r: number, y: number): V3[] => Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2 + 0.3, q = r * (0.8 + ((k * 7 + v * 5) % 5) * 0.09); return v3(Math.sin(a) * q, y, Math.cos(a) * q * 0.8); }); t.anillos([an(0.64, -0.06), an(0.64, 0.05), an(0.56, 0.09)], { suave: false, cantos: true }); },
  canto: (t, _R, v) => { t.tinte(0x827e8c).caja(v3(0, 0.02, -0.2), [v3(1), v3(0, 1), v3(0, 0, 1)], v3(0.5 + (v % 3) * 0.04, 0.14 + (v % 2) * 0.03, 0.24)); },
  fleco: (t, R, v) => { for (let i = 0; i < 9; i++) { const x = (i / 8 - 0.5) * 1.1, L = 0.35 + ((i * 5 + v * 7) % 6) * 0.13; t.tinte(R.hojas[(i + v) % 3 ? 0 : 1], 0.82 + (i % 3) * 0.1).tubo([v3(x, 0.02, -0.25), v3(x, 0.1, 0.04), v3(x + 0.03, -L * 0.5, 0.17), v3(x, -L, 0.1)], [[0.06, 0.03], [0.1, 0.04], [0.075, 0.03], 0.006], 4, { pasos: 1 }); } },
  estrato: (t, _R, v) => { const an = (r: number, z: number): V3[] => Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * Math.PI * 2, q = r * (0.76 + ((k * 5 + v * 3) % 5) * 0.09); return v3(-Math.sin(a) * q * 1.5, Math.cos(a) * q * 0.62, z); }); t.tinte(0x74707e).anillos([an(0.9, -0.4), an(0.84, 0.2), an(0.5, 0.52)], { suave: false, cantos: true }); },
  raiz: (t, R, v) => { for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.24, L = 1.2 + ((i * 3 + v * 2) % 5) * 0.55; t.tinte(R.madera, 1.1).tubo([v3(x, 0.2, -0.1), v3(x + 0.1, -L * 0.3, 0.24), v3(x - 0.16, -L * 0.65, 0.14), v3(x + 0.08, -L, 0.24)], [0.1, 0.075, 0.045, 0.01], 5, { pasos: 2 }); } },
  hiedra: (t, R, v) => { for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.42, L = 1.6 + ((i * 2 + v) % 4) * 0.7, p = [v3(x, 0.1, 0.03), v3(x + 0.13, -L * 0.33, 0.06), v3(x - 0.1, -L * 0.66, 0.06), v3(x + 0.06, -L, 0.05)]; t.tinte(R.madera, 0.9).tubo(p, [0.035, 0.03, 0.022, 0.008], 4, { pasos: 1 }); for (let k = 0; k < 11; k++) { const q = k / 11, y = -L * q, o = x + Math.sin(q * 5 + i) * 0.12, s = k % 2 ? 1 : -1; t.tinte(R.hojas[k % 3 ? 0 : 1], 0.85 + (k % 4) * 0.07).tubo([v3(o, y, 0.05), v3(o + s * 0.12, y - 0.05, 0.12), v3(o + s * 0.23, y - 0.15, 0.09)], [0.015, [0.085, 0.02], 0.006], 4, { pasos: 1 }); } } },
  teja: (t, R, v) => { t.tinte(R.tela[0], 0.72 + (v % 4) * 0.07).anillos([-1, -0.5, 0, 0.5, 1].map((k) => { const x = k * 0.34, y = 0.09 * (1 - k * k); return [v3(x, y, -0.4), v3(x, y + 0.05, 0.42), v3(x, y - 0.035, 0.42), v3(x, y - 0.05, -0.4)]; }), { suave: false, cantos: true }); },
  ladrillo: (t, _R, v) => { t.tinte(0x86808e, 0.86 + (v % 3) * 0.1).caja(v3(0, 0, 0.03), [v3(1), v3(0, 1), v3(0, 0, 1)], v3(0.34 + (v % 2) * 0.1, 0.17, 0.08)); },
};
const GEO = new Map<string, BufferGeometry>(), VAR = 3;
/** Junta miles de copias de los moldes y las suelta de a una malla por molde. */
export class Siembra {
  private l = new Map<string, Matrix4[]>(); private R: Ropa; private mundo: LienzoId; private reg: number;
  constructor(mundo: LienzoId, R: Ropa, reg: number) { this.mundo = mundo; this.R = R; this.reg = reg; }
  /** `n` es hacia arriba del molde y `f` hacia adelante. */
  pon(k: string, v: number, p: V3, n: V3, f: V3, e: number | [number, number, number] = 1): void {
    const y = unidad(n); let z = mas(f, y, -punto(f, y)); z = largo(z) < 1e-3 ? unidad(cruz(y, v3(1, 0, 0.01))) : unidad(z); const x = cruz(y, z), m = new Matrix4().set(x.x, y.x, z.x, 0, x.y, y.y, z.y, 0, x.z, y.z, z.z, 0, 0, 0, 0, 1), q = new Quaternion().setFromRotationMatrix(m), s = typeof e === 'number' ? new Vector3(e, e, e) : new Vector3(...e), id = `${k}|${Math.floor(v) % VAR}`; let l = this.l.get(id); if (!l) this.l.set(id, (l = [])); l.push(new Matrix4().compose(new Vector3(p.x, p.y, p.z), q, s));
  }
  *suelta(gr: Group, mat: Material): Generator<void, void> {
    for (const [id, ms] of this.l) { const c = `${id}|${this.mundo}|${this.reg}`; let g = GEO.get(c); if (!g) { const [k, v] = id.split('|'), t = new Talla(); t.extra = [9999, 9998, 3 + this.reg]; t.bisel = k === 'canto' || k === 'ladrillo' ? 0.04 : 0; MOLDE[k](t, this.R, Number(v) * 1.37 + 0.2); g = t.geometria(); g.userData.compartida = true; GEO.set(c, g); }
      for (let i = 0; i < ms.length; i += 700) { const l = ms.slice(i, i + 700), o = new InstancedMesh(g, mat, l.length); l.forEach((m, j) => { o.setMatrixAt(j, m); }); o.receiveShadow = true; o.castShadow = /laja|canto|estrato|teja|raiz/.test(id) === false && l.length < 260; o.computeBoundingSphere(); gr.add(o); yield; } }
  }
}
/** Las caras de un sólido, como polígonos ordenados con su normal. */
function caras(s: Solido): { n: V3; ps: V3[]; c: V3 }[] {
  const o: { n: V3; ps: V3[]; c: V3 }[] = [];
  if (s.casco) for (const f of s.casco.pl) { const ps = s.casco.v.filter((p) => Math.abs(punto(f.n, p) - f.d) < 2e-2); if (ps.length < 3) continue; let c = v3(); for (const p of ps) c = mas(c, p, 1 / ps.length); const a = unidad(resta(ps[0], c)), b = cruz(f.n, a); ps.sort((p, q) => Math.atan2(punto(resta(p, c), b), punto(resta(p, c), a)) - Math.atan2(punto(resta(q, c), b), punto(resta(q, c), a))); o.push({ n: f.n, ps, c }); }
  else for (const k of [0, 1, 2]) for (const g of [1, -1]) { const h = [s.h.x, s.h.y, s.h.z], u = s.ejes[k], a = s.ejes[(k + 1) % 3], b = s.ejes[(k + 2) % 3], c = mas(s.c, u, g * h[k]), A = h[(k + 1) % 3], B = h[(k + 2) % 3]; o.push({ n: v3(u.x * g, u.y * g, u.z * g), c, ps: ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).map(([i, j]) => mas(mas(c, a, i * A), b, j * B)) }); }
  return o;
}
const area = (f: { ps: V3[]; c: V3 }): number => f.ps.reduce((s, p, i) => s + largo(cruz(resta(p, f.c), resta(f.ps[(i + 1) % f.ps.length], f.c))) / 2, 0);
/** Un punto al azar, parejo, dentro de una cara. */
function alAzar(f: { ps: V3[]; c: V3 }, az: Azar): V3 { const n = f.ps.length, T = f.ps.map((p, i) => largo(cruz(resta(p, f.c), resta(f.ps[(i + 1) % n], f.c)))); let q = az.sig() * T.reduce((a, b) => a + b, 0), i = 0; while (i < n - 1 && (q -= T[i]) > 0) i++; let a = az.sig(), b = az.sig(); if (a + b > 1) { a = 1 - a; b = 1 - b; } return mas(mas(f.c, resta(f.ps[i], f.c), a), resta(f.ps[(i + 1) % n], f.c), b); }

/** Viste todas las superficies de un reino. */
export function* detallar(g: Partida, c: Colocado, gr: Group, mat: Material, R: Ropa): Generator<void, void> {
  const mundo = g.mundoDe(c.i), S = SUELO[mundo], az = new Azar(g.semilla * 419 + c.i * 53 + 3), si = new Siembra(mundo, R, DE_REGION[c.region]), t = new Talla(), cueva = c.dato.paisaje === 'cueva', barco = c.dato.paisaje === 'barco', Y = v3(0, 1), sol = g.mundo.solidos.filter((s) => s.tramo === c.i && s.mat !== 'invisible' && s.mat !== 'correr' && s.mat !== 'puerta');
  t.extra = [9999, 9998, 3 + DE_REGION[c.region]]; t.bisel = 0.03; const ruta = g.lev.rutas[c.i].flat().map((h) => h.p), azul = g.mundo.solidos.filter((s) => s.tramo === c.i && s.mat === 'correr');
  const lejosDeRuta = (p: V3): number => { let m = 99; for (let i = 1; i < ruta.length; i++) { const a = ruta[i - 1], d = resta(ruta[i], a), q = Math.max(0, Math.min(1, punto(resta(p, a), d) / Math.max(0.01, punto(d, d)))); m = Math.min(m, largo(resta(p, mas(a, d, q)))); } return m; };
  const tapado = (p: V3, yo: Solido): boolean => sol.some((s) => { if (s === yo) return false; if (s.casco) return s.casco.pl.every((f) => punto(f.n, p) - f.d < -0.02); const d = resta(p, s.c); return Math.abs(punto(d, s.ejes[0])) < s.h.x && Math.abs(punto(d, s.ejes[1])) < s.h.y && Math.abs(punto(d, s.ejes[2])) < s.h.z; }), junto = (p: V3): boolean => azul.some((s) => largo(resta(p, s.c)) < s.h.y + s.h.x + 1);
  for (const s of sol) {
    yield; for (const f of caras(s)) {
      const A = area(f), arriba = f.n.y > 0.99, rampa = f.n.y > 0.6 && !arriba, pared = Math.abs(f.n.y) < 0.55;
      if (s.mat === 'piso' && arriba && A > 5) {
        // siembra: menos sobre el camino, y agrupada como crece de verdad
        const n = Math.min(900, Math.round(A * S.denso * (barco ? 0.18 : 1))); for (let i = 0; i < n; i++) { const p = alAzar(f, az), q = lejosDeRuta(p), m = 0.5 + 0.5 * Math.sin(p.x * 0.7 + Math.sin(p.z * 0.4) * 2) * Math.sin(p.z * 0.6 + 1); if ((q < 1.7 && az.sig() < 0.8) || m < az.sig() * 0.8 || tapado(mas(p, Y, 0.08), s)) continue; const k = S.hay[az.sig() < 0.55 ? 0 : 1 + az.entero(3)]; si.pon(k, az.entero(3), p, Y, v3(az.sig() - 0.5, 0, az.sig() - 0.5), 0.75 + az.sig() * 0.7); }
        // el borde se desarma: pasto que cuelga o cordón de piedra
        for (let i = 0; i < f.ps.length; i++) { const a = f.ps[i], b = f.ps[(i + 1) % f.ps.length], d = resta(b, a), l = largo(d), u = unidad(d), m = mas(a, d, 0.5); let h = cruz(u, Y); if (punto(h, resta(m, f.c)) < 0) h = v3(-h.x, 0, -h.z); const N = Math.floor(l / (S.borde === 'fleco' ? 1.05 : 1.12)); for (let k = 0; k < N; k++) { const p = mas(a, d, (k + 0.5) / N), libre = mas(mas(p, h, 0.3), Y, 0.1); if (tapado(libre, s) || tapado(mas(mas(p, h, 0.3), Y, -0.25), s) || g.mundo.rayo(mas(libre, Y, 0.3), v3(0, -1), 0.9)) continue; if (S.borde === 'canto' && az.sig() < 0.1) continue; si.pon(barco ? 'canto' : S.borde, az.entero(3), p, Y, h, [1, 1 + az.sig() * 0.2, 1]); } }
      } else if (s.mat === 'piso' && rampa && A > 6 && !s.casco) {
        // escalones sobre la rampa: la pendiente se pisa igual, pero se ve tallada
        const [x, y, z] = s.ejes, alto = Math.abs(z.y) * s.h.z * 2, n = Math.max(3, Math.round(alto / 0.3)), F = unidad(v3(z.x, 0, z.z)), sube = z.y > 0 ? 1 : -1; if (s.h.y * 2 > 0.6) for (let i = 0; i < n; i++) { const q = ((i + 0.5) / n) * 2 - 1, p = mas(mas(s.c, y, s.h.y), z, q * s.h.z * sube), an = (Math.hypot(z.x, z.z) * s.h.z * 2) / n; t.tinte(0x8c8896, 0.9 + ((i * 7) % 3) * 0.06).caja(mas(p, Y, -0.1), [x, Y, v3(F.x, 0, F.z)], v3(s.h.x - 0.02, 0.17, an / 2)); }
        for (const k of [-1, 1]) t.tinte(R.madera, 1.1).barra(mas(mas(mas(s.c, x, k * (s.h.x + 0.12)), y, s.h.y + 0.05), z, -s.h.z), mas(mas(mas(s.c, x, k * (s.h.x + 0.12)), y, s.h.y + 0.05), z, s.h.z), 0.3, 0.5);
      } else if (s.mat === 'pieza' && pared && A > 9) {
        // roca: estratos que asoman, raíces y algo que crece
        const m = Math.min(46, Math.round(A * (cueva ? 0.13 : 0.16))); for (let i = 0; i < m; i++) { const p = alAzar(f, az); if (tapado(mas(p, f.n, 0.5), s)) continue; const e = 0.6 + az.sig() * 1.1; si.pon('estrato', az.entero(3), p, mas(Y, f.n, -f.n.y), f.n, [e, e * 0.9, e * 0.8]); }
        if (!cueva && !barco) for (let i = 0; i < Math.min(9, A / 14); i++) { const p = alAzar(f, az); if (!tapado(mas(p, f.n, 0.5), s) && f.n.y < 0.2) si.pon('raiz', az.entero(3), p, Y, f.n, 0.8 + az.sig() * 0.8); }
      } else if (s.mat === 'muro' && pared && A > 12) {
        for (let i = 0; i < Math.min(26, A * 0.16); i++) { const p = alAzar(f, az); if (!tapado(mas(p, f.n, 0.3), s) && !junto(p)) si.pon('ladrillo', az.entero(3), p, Y, f.n, 0.8 + az.sig() * 0.5); }
        const top = Math.max(...f.ps.map((p) => p.y)), bajo = Math.min(...f.ps.map((p) => p.y)); if (top - bajo > 3 && !barco) { const l = f.ps.filter((p) => p.y > top - 0.3); if (l.length > 1) for (let i = 0; i < 3; i++) { const p = mas(l[0], resta(l[1], l[0]), 0.08 + az.sig() * 0.84); if (az.sig() < 0.6 && !tapado(mas(p, f.n, 0.3), s) && !junto(p)) si.pon('hiedra', az.entero(3), v3(p.x, top - 0.1, p.z), Y, f.n, 1 + az.sig() * 0.9); } }
      } else if (s.mat === 'pieza' && f.n.y > 0.3 && rampa && A > 14 && s.casco && c.dato.paisaje !== 'cueva' && g.lev.adornos.some((q) => q.tramo === c.i && q.a.t === 'casa' && Math.hypot(q.a.p.x - s.c.x, q.a.p.z - s.c.z) < 1.2)) {
        // techos: tejas por hileras, cada una montada sobre la de abajo
        const alto = f.ps.reduce((a, p) => (p.y > a.y ? p : a)), bajan = unidad(mas(v3(0, -1), f.n, f.n.y)), lado = cruz(f.n, bajan), P = f.ps.map((p) => ({ a: punto(resta(p, alto), bajan), b: punto(resta(p, alto), lado) })), L = Math.max(...P.map((p) => p.a)), b0 = Math.min(...P.map((p) => p.b)), b1 = Math.max(...P.map((p) => p.b)), nf = Math.floor(L / 0.62), nc = Math.floor((b1 - b0) / 0.7); for (let i = 0; i <= nf; i++) for (let k = 0; k < nc; k++) { if (az.sig() < 0.035) continue; si.pon('teja', az.entero(3), mas(mas(mas(alto, bajan, Math.min(L - 0.16, i * 0.62 + 0.3)), lado, b0 + 0.35 + k * ((b1 - b0) / nc)), f.n, 0.07 + az.sig() * 0.03), f.n, bajan, [(b1 - b0) / nc / 0.68, 1, 1]); }
      }
    }
  }
  // el sendero: lajas por donde se camina, que se abren y se cierran como una huella vieja
  if (!barco) for (let i = 1; i < ruta.length; i++) { const a = ruta[i - 1], d = resta(ruta[i], a), l = Math.hypot(d.x, d.z), u = v3(d.x / (l || 1), 0, d.z / (l || 1)); for (let q = 0; q < l; q += 1.15) for (const k of [-1, 0, 1]) { if (az.sig() < 0.3) continue; const p = mas(mas(a, d, q / l), v3(u.z, 0, -u.x), k * 1.15 + (az.sig() - 0.5) * 0.5), r = g.mundo.rayo(mas(p, Y, 1), v3(0, -1), 1.8); if (r && r.s.mat === 'piso' && r.n.y > 0.99) si.pon('laja', az.entero(3), v3(p.x, p.y + 1 - r.t, p.z), Y, v3(az.sig() - 0.5, 0, az.sig() - 0.5), 0.8 + az.sig() * 0.35); } }
  yield; if (!t.vacia) { const m = new Mesh(t.suelta(), mat); m.receiveShadow = true; m.castShadow = true; m.matrixAutoUpdate = false; gr.add(m); } yield* si.suelta(gr, mat);
}
