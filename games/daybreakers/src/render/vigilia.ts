// Lo que trae la Veladora: el farol, el incensario, la vela que lleva en la otra mano, las polillas y el círculo de tiza.
import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, Color, type Material } from 'three';
import { HUECO, LATON, mango, METAL, NEGRO } from './arsenal.ts';
import { P } from './paleta.ts';
import { matEnemigo } from './materiales.ts';
import { Talla } from './talla.ts';
import { Azar } from '../sim/azar.ts';
import type { Partida } from '../sim/partida.ts';
import { v3, type V3 } from '../sim/vec.ts';
import type { Veladora } from '../sim/veladora.ts';

const SEBO = 0xe6d9b4, CARDENILLO = 0x5f8f7c, POLVO = 0xb9a98c, TAU = Math.PI * 2;
const llama = (t: Talla, x: number, y: number, z: number, k: number): void => { t.extra = [2, 0, 0]; t.tinte(P.solInicio, 1).torno([[0.001, 0], [0.011 * k, 0.012 * k], [0.009 * k, 0.026 * k], [0.001, 0.056 * k]], 9, { tapas: false }, x, y, z); t.extra = [0, 0, 0]; };
/** Una vela gastada: el sebo chorreó y se quedó así. */
export function vela(t: Talla, x: number, y: number, z: number, r: number, h: number, k = 1): void {
  t.extra = [0, 0, 0]; t.tinte(SEBO, 0.95).torno([[r * 1.25, 0], [r * 1.05, h * 0.12], [r, h * 0.5], [r * 0.94, h * 0.94], [r * 0.6, h], [r * 0.2, h * 0.93]], 13, {}, x, y, z);
  for (let i = 0; i < 6; i++) { const a = i * 2.4, l = h * (0.3 + 0.55 * Math.abs(Math.sin(i * 5.1))), s = Math.sin(a) * r, c = Math.cos(a) * r; t.tubo([v3(x + s * 0.9, y + h * 0.97, z + c * 0.9), v3(x + s * 1.06, y + h - l * 0.5, z + c * 1.06), v3(x + s * 1.1, y + h - l, z + c * 1.1)], [r * 0.16, r * 0.17, r * 0.27], 6, { pasos: 3 }); }
  t.tinte(NEGRO).tubo([v3(x, y + h * 0.92, z), v3(x + r * 0.12, y + h + r * 0.5, z)], [r * 0.09, r * 0.07], 5, { pasos: 1 }); llama(t, x, y + h + r * 0.35, z, k);
}
/** EL FAROL: jaula de sereno con la portezuela abierta hacia −Z, por donde salen las polillas. */
export function farol(t: Talla): void {
  const Y0 = 0.075, H = 0.15, Z = -0.075, R = 0.058; mango(t, 0, HUECO, -0.085, 0.05); t.extra = [0, 0, 0];
  t.tinte(NEGRO, 1.5).tubo([v3(0, 0.045, HUECO), v3(0, 0.066, -0.045), v3(0, Y0, Z)], [0.013, 0.012, 0.018], 10, { pasos: 4 });
  t.tinte(METAL, 1.5).torno([[R * 1.12, Y0], [R * 1.2, Y0 + 0.008], [R, Y0 + 0.018], [0.02, Y0 + 0.02]], 8, { suave: false }, 0, 0, Z).torno([[R * 1.2, Y0 + H], [R * 1.05, Y0 + H + 0.014], [R * 0.45, Y0 + H + 0.05], [R * 0.5, Y0 + H + 0.058], [0.004, Y0 + H + 0.072]], 8, { suave: false }, 0, 0, Z);
  t.tinte(CARDENILLO, 0.9); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU, s = Math.sin(a) * R, c = Math.cos(a) * R; if (c < -R * 0.8) continue; t.tubo([v3(s, Y0 + 0.012, Z + c), v3(s * 1.13, Y0 + H * 0.5, Z + c * 1.13), v3(s, Y0 + H + 0.004, Z + c)], [0.0042, 0.0034, 0.0042], 6, { pasos: 4 }); }
  t.tinte(LATON, 0.85).rosca(v3(0, Y0 + H * 0.5, Z), v3(1), v3(0, 0, 1), R * 1.12, 0.0028, 26, 5).rosca(v3(0, Y0 + H + 0.086, Z), v3(1), v3(0, 1), 0.015, 0.0034, 16, 6);
  vela(t, 0, Y0 + 0.018, Z, 0.021, 0.056, 0.9);
}
/** EL INCENSARIO: copa pesada colgada de tres cadenas. */
export function incensario(t: Talla): void {
  const Z = -0.1, Y = 0.045; mango(t, 0, HUECO, -0.085, 0.06); t.extra = [0, 0, 0]; t.tinte(NEGRO, 1.5).tubo([v3(0, 0.06, HUECO), v3(0, 0.17, -0.05), v3(0, 0.205, Z)], [0.013, 0.01, 0.008], 9, { pasos: 5 });
  t.tinte(LATON, 0.8); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; for (let k = 0; k < 7; k++) { const q = k / 6, r = 0.004 + 0.056 * q; t.rosca(v3(Math.sin(a) * r, 0.2 - 0.09 * q, Z + Math.cos(a) * r), k % 2 ? v3(1) : v3(0, 0, 1), v3(0, 1), 0.0074, 0.0021, 9, 5); } }
  t.tinte(CARDENILLO, 0.95).torno([[0.012, Y - 0.03], [0.03, Y - 0.026], [0.012, Y - 0.014], [0.05, Y + 0.012], [0.066, Y + 0.044], [0.062, Y + 0.056]], 14, {}, 0, 0, Z); t.tinte(METAL, 1.6).torno([[0.064, Y + 0.056], [0.052, Y + 0.08], [0.02, Y + 0.1], [0.004, Y + 0.116]], 14, {}, 0, 0, Z);
  t.extra = [2, 0, 0]; t.tinte(P.solCima, 1); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; t.recta(Math.sin(a) * 0.0605, Y + 0.066, Z + Math.cos(a) * 0.0605, 0.009, 0.012, 0.009); } t.extra = [0, 0, 0];
}
const ala = (s: number): BufferGeometry => { const t = new Talla(); t.tinte(POLVO).tri(v3(0, 0, -0.12), v3(s * 0.42, 0.02, -0.3), v3(s * 0.34, 0, 0.06)); t.tinte(POLVO, 0.7).tri(v3(0, 0, 0), v3(s * 0.34, 0, 0.06), v3(s * 0.2, -0.02, 0.32)); t.tinte(NEGRO).tri(v3(s * 0.2, 0.012, -0.14), v3(s * 0.29, 0.022, -0.17), v3(s * 0.24, 0.012, -0.06)); return t.geometria(); };
export class Vigilia {
  raiz = new Group(); private polillas = new Map<number, Group>(); private velas = new Map<number, Group>(); private gA = [ala(-1), ala(1)]; private gCuerpo: BufferGeometry; private gVela: BufferGeometry; private circulo: Mesh; private pos = new BufferAttribute(new Float32Array(3 * 6 * 3 * 3), 3);
  private luz = new MeshBasicMaterial({ color: new Color(P.solInicio).multiplyScalar(1.5) }); private alas = new MeshBasicMaterial({ color: new Color(POLVO).multiplyScalar(1.25), side: DoubleSide });
  private mat: Material;
  constructor(mat: Material) {
    this.mat = mat;    const c = new Talla(); c.torno([[0.004, -0.2], [0.035, -0.08], [0.045, 0.06], [0.004, 0.2]], 7); this.gCuerpo = c.geometria().rotateX(-Math.PI / 2); const v = new Talla(); vela(v, 0, 0, 0, 0.13, 0.5, 5.5); for (let k = 0; k < v.dato.length; k += 3) if (v.dato[k] > 1.5) v.dato[k] = 3; this.gVela = v.geometria();
    const g = new BufferGeometry(); g.setAttribute('position', this.pos); this.circulo = new Mesh(g, new MeshBasicMaterial({ color: new Color(P.solInicio).multiplyScalar(1.1), transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false, side: DoubleSide })); this.circulo.frustumCulled = false; this.raiz.add(this.circulo);
  }
  private al<T extends { id: number }>(m: Map<number, Group>, l: T[], crea: () => Group, pon: (o: Group, d: T) => void): void { const vivos = new Set(l.map((d) => d.id)); for (const [id, o] of m) if (!vivos.has(id)) { this.raiz.remove(o); m.delete(id); } for (const d of l) { let o = m.get(d.id); if (!o) { o = crea(); m.set(d.id, o); this.raiz.add(o); } pon(o, d); } }
  actualizar(k: Veladora | null, t: number): void {
    this.al(this.polillas, k?.polillas ?? [], () => { const o = new Group(); o.add(new Mesh(this.gA[0], this.alas), new Mesh(this.gA[1], this.alas), new Mesh(this.gCuerpo, this.luz)); return o; }, (o, d) => { const s = d.id * 1.7; o.position.set(d.pos.x + Math.sin(t * 19 + s) * 0.09, d.pos.y + Math.sin(t * 27 + s) * 0.12, d.pos.z + Math.cos(t * 23 + s) * 0.09); o.lookAt(o.position.x - d.vel.x, o.position.y - d.vel.y, o.position.z - d.vel.z); const a = Math.sin(t * 46 + s) * 1.05; o.children[0].rotation.z = -a; o.children[1].rotation.z = a; });
    this.al(this.velas, k?.velas ?? [], () => { const o = new Group(); o.add(new Mesh(this.gVela, this.mat)); return o; }, (o, d) => { const e = Math.min(1, d.t * 7), b = 1 + 0.25 * Math.max(0, 1 - d.t * 4); o.position.set(d.p.x + (d.n.y < 0.5 ? d.n.x * 0.16 : 0), d.p.y - (d.n.y < -0.5 ? 0.62 : 0), d.p.z + (d.n.y < 0.5 ? d.n.z * 0.16 : 0)); o.scale.set(e * b, e, e * b); });
    this.circulo.visible = !!k?.cerrado; if (k?.cerrado) this.tiza(k.velas.map((v) => v.p), t);
  }
  /** Tres trazos de tiza que no terminan de quedarse quietos. */
  private tiza(p: V3[], t: number): void {
    const a = this.pos.array as Float32Array; let i = 0; const pon = (x: number, y: number, z: number): void => { a[i++] = x; a[i++] = y; a[i++] = z; };
    for (let l = 0; l < 3; l++) for (let s = 0; s < 3; s++) { const m = p[l], n = p[(l + 1) % 3], f = (q: number): V3 => v3(m.x + (n.x - m.x) * q, m.y + (n.y - m.y) * q + 0.12 + 0.05 * Math.sin(q * 9 + t * 5 + l), m.z + (n.z - m.z) * q), A = f(s / 3), B = f((s + 1) / 3), w = 0.05 + 0.025 * Math.sin(t * 7 + s + l * 2); pon(A.x, A.y - w, A.z); pon(B.x, B.y - w, B.z); pon(B.x, B.y + w, B.z); pon(A.x, A.y - w, A.z); pon(B.x, B.y + w, B.z); pon(A.x, A.y + w, A.z); }
    this.pos.needsUpdate = true;
  }
}
// ── Lo que alguien dibujó en el piso ──
/** Círculos de tiza con una corona tachada adentro y velas en el borde. Uno a tres por sala, donde el piso está libre. */
export function ritos(g: Partida, i: number, gr: Group): void {
  const az = new Azar(g.semilla * 911 + i * 53 + 3), pisos = g.mundo.solidos.filter((s) => s.tramo === i && s.on && !s.casco && s.mat !== 'invisible' && s.mat !== 'correr' && s.ejes[1].y > 0.99 && s.h.x > 2.6 && s.h.z > 2.6 && s.max.y - s.min.y < s.h.y * 2 + 0.1 && s.max.x - s.min.x < (s.h.x + s.h.z) * 2.1), tiza: number[] = [], t = new Talla(); let hechos = 0;
  for (const s of az.baraja(pisos)) for (let intento = 0; intento < 4 && hechos < 3; intento++) {
    const R = Math.min(az.entre(1.9, 3.6), s.h.x - 0.5, s.h.z - 0.5), dx = az.entre(-1, 1) * (s.h.x - R - 0.3), dz = az.entre(-1, 1) * (s.h.z - R - 0.3), c = v3(s.c.x + s.ejes[0].x * dx + s.ejes[2].x * dz, s.c.y + s.h.y, s.c.z + s.ejes[0].z * dx + s.ejes[2].z * dz), giro = az.entre(0, TAU);
    if ([0, 1, 2, 3, 4, 5, 6].some((k) => { const r = k ? R * 0.95 : 0, a = k * 1.047; return !!g.mundo.rayo(v3(c.x + Math.sin(a) * r, c.y + 0.12, c.z + Math.cos(a) * r), v3(0, 1, 0), 2.4); })) continue;
    if (g.lev.porTramo[i].some((p) => 'c' in p && Math.hypot(p.c.x - c.x, p.c.z - c.z) < R + 1.2)) continue;
    const pt = (a: number, r: number): [number, number] => [c.x + Math.sin(a + giro) * r, c.z + Math.cos(a + giro) * r], raya = (l: [number, number][], w: number): void => { for (let k = 1; k < l.length; k++) { if (az.sig() < 0.05) continue; const [ax, az0] = l[k - 1], [bx, bz] = l[k], d = Math.hypot(bx - ax, bz - az0) || 1, q = w * az.entre(0.6, 1.25), nx = (-(bz - az0) / d) * q, nz = ((bx - ax) / d) * q, y = c.y + 0.02; tiza.push(ax - nx, y, az0 - nz, bx - nx, y, bz - nz, bx + nx, y, bz + nz, ax - nx, y, az0 - nz, bx + nx, y, bz + nz, ax + nx, y, az0 + nz); } }, aro = (r: number, w: number): void => raya(Array.from({ length: 49 }, (_, k) => pt((k / 48) * TAU, r * (1 + 0.006 * Math.sin(k * 2.3)))), w), xy = (x: number, z: number): [number, number] => pt(Math.atan2(x, z), Math.hypot(x, z) * R);
    aro(R, 0.05); aro(R * 0.86, 0.028); for (let k = 0; k < 3; k++) raya(Array.from({ length: 9 }, (_, m) => { const a = pt((k / 3) * TAU, R * 0.86), b = pt(((k + 1) / 3) * TAU, R * 0.86); return [a[0] + ((b[0] - a[0]) * m) / 8, a[1] + ((b[1] - a[1]) * m) / 8] as [number, number]; }), 0.034);
    const tira = (l: number[][], w: number): void => { for (let k = 1; k < l.length; k++) raya(Array.from({ length: 5 }, (_, q) => xy((l[k - 1][0] + ((l[k][0] - l[k - 1][0]) * q) / 4) * 0.4, (l[k - 1][1] + ((l[k][1] - l[k - 1][1]) * q) / 4) * 0.4)), w); }; tira([[-0.72, -0.5], [0.72, -0.5], [1, 0.62], [0.4, 0.08], [0, 0.9], [-0.4, 0.08], [-1, 0.62], [-0.72, -0.5]], 0.034); tira([[-1.05, 0.85], [1, -0.85]], 0.075); tira([[1.05, 0.9], [-1, -0.8]], 0.075); // una corona tachada
    for (let k = 0; k < 24; k++) if (k % 2 || az.sig() < 0.5) raya([pt((k / 24) * TAU, R * 0.885), pt((k / 24) * TAU + az.entre(-0.05, 0.05), R * 0.965)], 0.022);
    for (let k = 0; k < 3; k++) for (let m = 0; m < 1 + az.entero(3); m++) { const [x, z] = pt((k / 3) * TAU + m * 0.09 - 0.05, R * (1.03 + 0.05 * (m % 2))); vela(t, x, c.y, z, az.entre(0.05, 0.085), az.entre(0.12, 0.42), 3.4); } hechos++; break;
  }
  if (!hechos) return; for (let k = 0; k < t.dato.length; k += 3) if (t.dato[k] > 1.5) t.dato[k] = 3; const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(tiza), 3));
  gr.add(new Mesh(geo, TIZA), new Mesh(t.geometria(), (cera ??= matEnemigo(1))));
}
const TIZA = new MeshBasicMaterial({ color: new Color(0xcfc6ae).multiplyScalar(0.8), transparent: true, opacity: 0.6, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); let cera: Material | null = null;
