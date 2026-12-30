// El esqueleto de los cinco de cuerpo entero: dónde se dobla cada uno y qué hueso lleva cada prenda. En reposo no mueve nada: el cuerpo es el mismo que se talló.
// Frente a +Z, la mano derecha es la de −X. Girar en X hacia adelante baja la cabeza y echa las piernas para atrás.
import { Bone, Matrix4, Quaternion, Skeleton, Vector3, Euler } from 'three';
import type { ClaseId } from '../sim/clases.ts';

export const HUESOS = ['cadera', 'torso', 'cabeza', 'brazoD', 'anteD', 'manoD', 'brazoI', 'anteI', 'manoI', 'musloD', 'canillaD', 'pieD', 'musloI', 'canillaI', 'pieI'] as const;
export type Hueso = (typeof HUESOS)[number];
export type N3 = [number, number, number];
const PADRE: Record<Hueso, Hueso | null> = { cadera: null, torso: 'cadera', cabeza: 'torso', brazoD: 'torso', anteD: 'brazoD', manoD: 'anteD', brazoI: 'torso', anteI: 'brazoI', manoI: 'anteI', musloD: 'cadera', canillaD: 'musloD', pieD: 'canillaD', musloI: 'cadera', canillaI: 'musloI', pieI: 'canillaI' };
const Q = Object.fromEntries(HUESOS.map((h, i) => [h, i])) as Record<Hueso, number>;
/** Dónde está cada articulación, en metros. Salen de las medidas de `vestuario.ts`: si allá se muda un codo, acá también. */
const arma = (cuello: number, d: [N3, N3, N3], i: [N3, N3, N3], pd: [N3, N3, N3], pi: [N3, N3, N3]): Record<Hueso, N3> => ({ cadera: [0, 0.88, 0], torso: [0, 0.96, 0], cabeza: [0, cuello, 0], brazoD: d[0], anteD: d[1], manoD: d[2], brazoI: i[0], anteI: i[1], manoI: i[2], musloD: pd[0], canillaD: pd[1], pieD: pd[2], musloI: pi[0], canillaI: pi[1], pieI: pi[2] });
export const JUNTAS: Record<ClaseId, Record<Hueso, N3>> = {
  cazador: arma(1.42, [[-0.32, 1.28, 0], [-0.56, 0.98, -0.1], [-0.6, 1, 0.22]], [[0.32, 1.28, 0], [0.68, 1.16, 0.06], [0.52, 1.52, 0.24]], [[-0.13, 0.82, 0], [-0.25, 0.52, 0.15], [-0.27, 0.18, 0.08]], [[0.13, 0.82, 0], [0.28, 0.52, 0.02], [0.32, 0.18, -0.14]]),
  artillera: arma(1.36, [[-0.46, 1.2, 0], [-0.66, 0.92, -0.1], [-0.56, 0.84, 0.2]], [[0.46, 1.2, 0], [0.78, 1, -0.06], [0.7, 1.24, 0.28]], [[-0.2, 0.7, 0], [-0.28, 0.44, 0.1], [-0.29, 0.18, 0.06]], [[0.2, 0.7, 0], [0.28, 0.44, 0.06], [0.32, 0.18, -0.08]]),
  pendulo: arma(1.48, [[-0.31, 1.36, 0], [-0.62, 1.05, 0.02], [-0.62, 1.22, 0.28]], [[0.31, 1.36, 0], [0.64, 1.13, -0.13], [0.38, 1, 0.1]], [[-0.1, 0.92, 0], [-0.17, 0.56, 0.09], [-0.18, 0.18, 0]], [[0.1, 0.92, 0], [0.2, 0.55, 0.08], [0.25, 0.18, 0.06]]),
  hilandera: arma(1.4, [[-0.34, 1.22, 0], [-0.6, 0.98, 0], [-0.6, 1.1, 0.26]], [[0.34, 1.22, 0], [0.64, 1.05, 0.06], [0.64, 1.32, 0.22]], [[-0.12, 0.84, 0.04], [-0.15, 0.5, 0.18], [-0.17, 0.18, 0.26]], [[0.12, 0.84, 0.04], [0.17, 0.5, 0.14], [0.2, 0.18, 0.18]]),
  veladora: arma(1.4, [[-0.31, 1.24, 0], [-0.62, 1, 0], [-0.64, 1.16, 0.28]], [[0.31, 1.24, 0], [0.62, 0.98, 0], [0.6, 1.01, 0.28]], [[-0.12, 0.84, 0.04], [-0.16, 0.5, 0.18], [-0.18, 0.18, 0.26]], [[0.12, 0.84, 0.04], [0.17, 0.5, 0.14], [0.2, 0.18, 0.16]]),
};

const CABEZA = new Set(['cara', 'sombrero', 'ranura', 'casco', 'careta', 'visor', 'cresta', 'esfera', 'quepis', 'aureola', 'capucha', 'llama', 'ala', 'copa', 'cirios']);
const MANO: Record<string, Hueso> = { sable: 'manoD', palma: 'manoI', tobera: 'manoD', bengala: 'manoI', lanzadera: 'manoI' };
/** Lo que cuelga de la cintura: cuánto la arrastran las piernas al llegar abajo. */
const FALDA: Record<string, number> = { capote: 0.6, frac: 0.42, falda: 0.85, sobrefalda: 0.6, enagua: 0.85, tunica: 0.85, delantal: 0.8, carretel: 0.5 };
/** Prendas que van con el torso y nada más. Lo que no esté en ninguna lista es un olvido, y las pruebas lo cuentan. */
const TORSO = new Set(['bufanda', 'nudo', 'torso', 'mochila', 'cohete', 'cuello', 'moño', 'llave', 'corse', 'prendedor', 'bastidor', 'agujas', 'esclavina']);
const suave = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export type Peso = [Hueso, number][];
/** Qué huesos mueven un punto de una prenda, y cuánto. Null: nadie dijo quién lleva esa prenda. */
export function pesar(c: ClaseId, prenda: string, x: number, y: number, z: number): Peso | null {
  const J = JUNTAS[c], m = /^(\D+?)(-?\d|[DI])?$/.exec(prenda)!, n = m[1], fin = m[2], L = fin === 'D' || fin === '-1' ? 'D' : fin === 'I' || fin === '1' ? 'I' : null, dos = (a: Hueso, b: Hueso, k: number): Peso => (k <= 0.001 ? [[a, 1]] : k >= 0.999 ? [[b, 1]] : [[a, 1 - k], [b, k]]);
  if (prenda === 'agujas') return [[c === 'pendulo' ? 'cabeza' : 'torso', 1]]; if (CABEZA.has(prenda)) return [['cabeza', 1]]; if (MANO[prenda]) return [[MANO[prenda], 1]];
  if (prenda === 'luz') return z > 0.2 && y > 1.45 && Math.abs(x) < 0.13 ? [['cabeza', 1]] : z < -0.2 ? [['torso', 1]] : dos('manoD', 'manoI', suave(J.manoD[0], J.manoI[0], x)); // la costura de la cara, las cuerdas del bastidor y el hilo que une las dos manos
  if (L) switch (n) {
    case 'pierna': return dos(`canilla${L}`, `muslo${L}`, suave(-0.07, 0.07, y - J[`canilla${L}`][1])); case 'bota': return [[`pie${L}`, 1]]; case 'puño': return [[`mano${L}`, 1]];
    case 'manga': case 'ante': { const a = J[`brazo${L}`], b = J[`ante${L}`], w = J[`mano${L}`], da = Math.hypot(x - a[0], y - a[1], z - a[2]), dw = Math.hypot(x - w[0], y - w[1], z - w[2]), la = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), lw = Math.hypot(w[0] - b[0], w[1] - b[1], w[2] - b[2]), s = da / la - dw / lw; return dos(`brazo${L}`, `ante${L}`, suave(-0.3, 0.3, s)); }
    case 'hombro': case 'globo': case 'charretera': return dos('torso', `brazo${L}`, 0.55);
  }
  if (n === 'vuelo') return dos(fin === '0' ? 'brazoD' : 'brazoI', fin === '0' ? 'anteD' : 'anteI', 0.6); if (n === 'hombrera') return dos('torso', 'brazoI', 0.55);
  if (n in FALDA) { if (y > 0.86) return dos('cadera', 'torso', suave(0.84, 1, y)); const k = FALDA[n] * Math.min(1, (0.86 - y) / 0.62), s = suave(-0.24, 0.24, x); return [['cadera', 1 - k], ['musloD', k * (1 - s)], ['musloI', k * s]]; }
  return TORSO.has(n) ? dos('cadera', 'torso', suave(0.8, 0.96, y)) : null;
}
/** Los pesos de una prenda entera, listos para la malla. */
export function pesos(c: ClaseId, prenda: string, P: ArrayLike<number>): { i: Uint16Array; w: Float32Array } {
  const n = P.length / 3, i = new Uint16Array(n * 4), w = new Float32Array(n * 4);
  for (let k = 0; k < n; k++) (pesar(c, prenda, P[k * 3], P[k * 3 + 1], P[k * 3 + 2]) ?? [['torso', 1]] as Peso).forEach(([h, q], j) => { i[k * 4 + j] = Q[h]; w[k * 4 + j] = q; }); return { i, w };
}

/** Una pose: cuánto gira cada hueso respecto del reposo, y cuánto se corre la cadera. */
export type Postura = Partial<Record<Hueso, N3>> & { /** Corrimiento de la cadera: arriba y adelante. */ y?: number; z?: number };
const orden = 'YXZ' as const;
/** Lleva un brazo a donde se diga, esté como esté en reposo: hacia dónde va del hombro al codo y del codo a la mano. */
export function brazo(c: ClaseId, l: 'D' | 'I', a: N3, b: N3 = a): Postura {
  const J = JUNTAS[c], V = (p: N3, q: N3): Vector3 => new Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(), qa = new Quaternion().setFromUnitVectors(V(J[`brazo${l}`], J[`ante${l}`]), new Vector3(...a).normalize());
  const qb = new Quaternion().setFromUnitVectors(V(J[`ante${l}`], J[`mano${l}`]).applyQuaternion(qa), new Vector3(...b).normalize()).multiply(qa), e = (q: Quaternion): N3 => { const r = new Euler().setFromQuaternion(q, orden); return [r.x, r.y, r.z]; };
  return { [`brazo${l}`]: e(qa), [`ante${l}`]: e(qa.clone().invert().multiply(qb)) };
}
/** Los huesos puestos en una escena. */
export class Esqueleto {
  readonly b: Record<Hueso, Bone>; readonly esqueleto: Skeleton; private J: Record<Hueso, N3>; private m = new Matrix4(); private p = new Vector3();
  constructor(c: ClaseId) {
    const J = (this.J = JUNTAS[c]), b = (this.b = Object.fromEntries(HUESOS.map((h) => [h, new Bone()])) as Record<Hueso, Bone>); for (const h of HUESOS) { const p = PADRE[h], o = p ? J[p] : [0, 0, 0]; b[h].name = h; b[h].rotation.order = orden; b[h].position.set(J[h][0] - o[0], J[h][1] - o[1], J[h][2] - o[2]); if (p) b[p].add(b[h]); }
    b.cadera.updateMatrixWorld(true); this.esqueleto = new Skeleton(HUESOS.map((h) => b[h]));
  }
  /** Altura del tobillo con la pose puesta, en el marco del cuerpo. */
  tobillo(l: 'D' | 'I'): number { const b = this.b, ch = [b.cadera, b[`muslo${l}`], b[`canilla${l}`]]; this.m.identity(); for (const x of ch) { x.updateMatrix(); this.m.multiply(x.matrix); } return this.p.copy(b[`pie${l}`].position).applyMatrix4(this.m).y; }
  /** Pone la pose. `planta`: los pies mandan, y la cadera sube o baja hasta que el de más abajo toca el piso. */
  poner(P: Postura, planta: number): void {
    const b = this.b, J = this.J; for (const h of HUESOS) { const r = P[h]; b[h].rotation.set(r?.[0] ?? 0, r?.[1] ?? 0, r?.[2] ?? 0); }
    b.cadera.position.set(0, J.cadera[1] + (P.y ?? 0), J.cadera[2] + (P.z ?? 0)); if (planta > 0) { const baja = Math.min(this.tobillo('D') - J.pieD[1], this.tobillo('I') - J.pieI[1]); b.cadera.position.y -= Math.max(-0.5, Math.min(0.75, baja)) * planta; }
  }
}
