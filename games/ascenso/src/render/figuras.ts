// Enemigos como hojas de hierro: prismas negros con canto claro. Cada uno se reconoce por su silueta en gris.
import { Color, Group, Mesh, Vector4, type ShaderMaterial } from 'three';
import type { Clave, Enemigo } from '../sim/enemigos.ts';
import { v3 } from '../sim/vec.ts';
import { matEnemigo } from './materiales.ts';
import { animar, nuevos, PARES, t, type Nueva, type Partes } from './moldes.ts';
import { P } from './paleta.ts';

let molde: Record<Clave, Partes> | null = null;
/** Medidas en metros, frente hacia +Z. Dato 1: carne paja (punto débil); dato 2: lo que daña. */
const moldes = (): Record<Clave, Partes> => (molde ??= {
  ...nuevos(),
  enjambre: { // una coma con hoz
    pierna: t((x) => x.prisma(0, -0.62, 0, 0.12, 0.16, 0.24, 0.26, 0.64)),
    cuerpo: t((x) => x.prisma(0, 0.55, -0.06, 0.34, 0.26, 0.56, 0.4, 0.5).prisma(0, 1.02, -0.12, 0.62, 0.42, 0.34, 0.5, 0.42, 0, 0.12).prisma(0, 1.4, 0.06, 0.36, 0.5, 0.12, 0.16, 0.36, 0, 0.2)),
    brazo: t((x) => x.barra(v3(0, 0, 0), v3(0.1, -0.42, 0.3), 0.13)),
    filo: t((x) => x.barra(v3(0.1, -0.42, 0.3), v3(0.02, -0.18, 0.98), 0.2, 0.05).barra(v3(0.02, -0.18, 0.98), v3(-0.26, -0.5, 1.28), 0.14, 0.04), 2),
  },
  tirador: { // un fuelle triangular con cresta
    pie: t((x) => x.prisma(0, 0, 0, 1.15, 1.15, 0.95, 0.95, 0.26)),
    fuelle: t((x) => x.prisma(0, 0, 0, 0.92, 0.92, 0.6, 0.64, 0.4).prisma(0, 0.42, 0, 0.82, 0.82, 0.5, 0.54, 0.36).prisma(0, 0.8, 0, 0.7, 0.7, 0.42, 0.46, 0.34)),
    cabeza: t((x) => x.prisma(0, 0, -0.1, 0.34, 0.66, 0.2, 0.3, 0.42, 0, -0.1).prisma(0, 0.3, -0.16, 0.12, 0.7, 0.05, 0.2, 0.62, 0, -0.25)),
    boca: t((x) => x.barra(v3(0, 0.16, 0.1), v3(0, 0.16, 0.72), 0.34).barra(v3(0, 0.16, 0.72), v3(0, 0.16, 0.8), 0.22), 2),
  },
  guardian: { // una T con la espalda abierta
    zocalo: t((x) => x.prisma(0, 0, 0, 1.3, 1.45, 0.9, 1, 0.5)), torso: t((x) => x.prisma(0, 0, 0, 0.85, 0.8, 1.05, 0.95, 1.2).prisma(0, 1.2, 0, 1.9, 0.9, 2.1, 1.1, 0.55).prisma(0, 1.75, 0.12, 0.6, 0.6, 0.36, 0.4, 0.42)),
    espalda: t((x) => x.recta(0, 0.75, -0.5, 0.2, 1.25, 0.06), 1),
    escudo: t((x) => { for (const s of [-1, 0, 1]) x.prisma(s * 0.74, 0, 1.15 - Math.abs(s) * 0.14, 0.66, 0.26, 0.6, 0.2, 2.3, 0, 0.04); }), brazo: t((x) => x.barra(v3(0, 0, 0), v3(0, -0.5, 0.95), 0.36)),
  },
  vigia: { // una balanza que se nivela para matar
    poste: t((x) => x.prisma(0, -0.1, 0, 0.12, 0.12, 0.34, 0.34, 0.75).prisma(0, 0.65, 0, 0.34, 0.34, 0.04, 0.04, 0.6)), viga: t((x) => { x.recta(0, 0, 0, 2.3, 0.16, 0.24); for (const s of [-1, 1]) x.prisma(s * 1.05, -0.62, 0, 0.16, 0.16, 0.5, 0.42, 0.56); }), ojo: t((x) => x.barra(v3(0, 0.6, 0.1), v3(0, 0.6, 0.5), 0.42).barra(v3(0, 0.6, 0.5), v3(0, 0.6, 0.6), 0.2), 2),
  },
});
export const ALTO: Record<Clave, number> = { enjambre: 1.85, tirador: 2.2, guardian: 2.75, vigia: 1.5, plomada: 1.8, zarza: 2, arpia: 1.1, mortero: 2, anguila: 1, rondana: 1.7, campana: 6, fraguador: 7.4, veleta: 3.8, astro: 5.2, nucleo: 2.3, dia: 9 };
/** Color del canto de cada élite: ígneo, veloz, acorazado. */
const ELITE = [P.canto, P.peligro, P.correr, P.tiempo];
const CLASICOS = new Set<Clave>(['enjambre', 'tirador', 'guardian', 'vigia']);

export class Figura {
  raiz = new Group(); mat: ShaderMaterial; k: Clave; p: Record<string, Mesh> = {}; private fase = Math.random() * 6; private golpe = 0; private nace = 0; private talla: number; private elite: number;
  constructor(k: Clave, elite = 0) {
    this.elite = elite; this.talla = (k === 'vigia' ? 1.15 : CLASICOS.has(k) ? 1.08 : 1) * (elite ? 1.22 : 1);
    this.k = k; this.mat = matEnemigo(ALTO[k]); this.mat.uniforms.uCanto.value = new Color(ELITE[elite]).multiplyScalar(elite ? 1.9 : 1); const m = moldes()[k], mk = (n: string, g = n): Mesh => { const x = new Mesh(m[g], this.mat); x.castShadow = true; this.p[n] = x; this.raiz.add(x); return x; };
    if (k === 'enjambre') { mk('pi', 'pierna'); mk('pd', 'pierna'); mk('cuerpo'); mk('bi', 'brazo'); mk('fi', 'filo'); mk('bd', 'brazo'); mk('fd', 'filo'); }
    else if (k === 'guardian') { mk('zocalo'); mk('torso'); mk('espalda'); mk('escudo'); mk('bi', 'brazo'); mk('bd', 'brazo'); } else for (const n of Object.keys(m)) { mk(n); if (PARES[k as Nueva]?.includes(n)) mk(`${n}S`, n).scale.x = -1; }
    this.raiz.scale.setScalar(this.talla);
  }
  actualizar(e: Enemigo, dt: number): void {
    const p = this.p, u = this.mat.uniforms, v = Math.hypot(e.vel.x, e.vel.z), nace = e.estado === 'nace'; this.fase += dt * (4 + v * 1.7); this.nace = nace ? Math.min(1, e.t / 0.9) : 1; this.golpe = e.golpeado < 0.12 ? 1 - e.golpeado / 0.12 : 0;
    this.raiz.position.set(e.pos.x, e.pos.y, e.pos.z); this.raiz.rotation.y = e.yaw; const s = this.talla; this.raiz.scale.set(s * (nace ? 0.03 + 0.97 * this.nace * this.nace : 1), s, s); u.uNace.value = this.nace; u.uAviso.value = e.aviso; u.uGolpe.value = Math.max(this.golpe, e.abierto > 0 ? 0.3 + 0.18 * Math.sin(this.fase * 2) : 0, e.arde > 0 ? 0.18 : 0) * (e.jefe ? 0.35 : 1); u.uTemple.value += ((e.quiebre > 0 ? -1 : e.rojo ? 1 : 0) - u.uTemple.value) * Math.min(1, dt * (e.quiebre > 0 ? 14 : 3)); u.uY.value = e.pos.y - (e.k === 'vigia' ? 0.8 : 0);
    const a = e.aviso, atur = e.estado === 'aturdido' ? 1 : 0, aire = !e.enSuelo && e.k !== 'vigia' ? 1 : 0, golpe = e.estado === 'golpe' ? 1 : 0;
    if (!CLASICOS.has(e.k)) { animar(e.k as Nueva, p, e, this.fase / 4); return; }
    if (e.k === 'enjambre') {
      const c = Math.sin(this.fase) * Math.min(1, v / 5) * (1 - aire); p.pi.position.set(-0.16, 0.62, 0); p.pd.position.set(0.16, 0.62, 0); p.pi.rotation.x = c * 0.9 + aire * 0.9; p.pd.rotation.x = -c * 0.9 - aire * 0.4;
      const in_ = 0.12 + Math.min(0.3, v * 0.03) - a * 0.45 + golpe * 0.75 - atur * 0.6; p.cuerpo.rotation.x = in_; p.cuerpo.position.y = Math.abs(c) * 0.06 - a * 0.08;
      for (const [b, f, sg] of [['bi', 'fi', -1], ['bd', 'fd', 1]] as const) for (const n of [b, f]) { p[n].position.set(sg * 0.32, 1.25 - a * 0.1, 0.1 + Math.sin(in_) * 0.5); p[n].rotation.x = -a * 2 + golpe * 1 + c * 0.3 * sg - aire * 0.7 + atur * 0.8; p[n].scale.x = sg; }
    } else if (e.k === 'tirador') { const q = 1 - 0.3 * a + (e.estado === 'sigue' && e.t < 0.1 ? 0.14 : 0); p.fuelle.position.y = 0.26; p.fuelle.scale.set(1 + a * 0.12, q, 1 + a * 0.12); const y = 0.26 + 1.12 * q; p.cabeza.position.y = p.boca.position.y = y; p.cabeza.rotation.x = -a * 0.45 + atur * 0.7; p.boca.rotation.x = atur * 0.7; this.raiz.rotation.z = aire * 0.15; }
    else if (e.k === 'guardian') { const sube = a * 0.4, cae = e.estado === 'recupera' ? Math.max(0, 1 - e.t * 1.4) : 0, c = Math.sin(this.fase * 0.55) * Math.min(1, v / 3) * 0.05; p.torso.position.y = p.espalda.position.y = 0.5 + sube * 0.5 - cae * 0.18; p.torso.rotation.x = p.espalda.rotation.x = -a * 0.22 + cae * 0.3 + atur * 0.25; p.torso.rotation.z = c; p.escudo.position.set(0, 0.12 + sube * 1.5 - cae * 0.1, cae * 0.25); p.escudo.rotation.x = cae * 0.25 + atur * 0.8; for (const [n, sg] of [['bi', -1], ['bd', 1]] as const) { p[n].position.set(sg * 0.82, 1.75 + sube, 0.1); p[n].rotation.x = -sube * 1.6; } }
    else { const inc = e.estado === 'golpe' ? Math.sin(e.t * 50) * 0.02 : 0.45 * (1 - a) * (e.id % 2 ? 1 : -1); p.poste.position.y = 0; p.viga.position.y = 0.55; p.viga.rotation.z = inc; p.viga.rotation.x = atur * 0.6; p.ojo.scale.setScalar(1 + a * 0.35); }
  }
  /** Se parte en dos por el plano del tajo: esta figura queda como una mitad y devuelve la otra. */
  partir(n: { x: number; y: number; z: number }, c: { x: number; y: number; z: number }): Figura { const o = new Figura(this.k, this.elite); for (const k in this.p) { const a = this.p[k], b = o.p[k]; b.position.copy(a.position); b.rotation.copy(a.rotation); b.scale.copy(a.scale); } o.raiz.position.copy(this.raiz.position); o.raiz.rotation.copy(this.raiz.rotation); for (const [f, s] of [[this, 1], [o, -1]] as const) { f.mat.uniforms.uAviso.value = 0; f.mat.uniforms.uGolpe.value = 0; f.mat.uniforms.uPlano.value = new Vector4(n.x * s, n.y * s, n.z * s, (n.x * c.x + n.y * c.y + n.z * c.z) * s); } return o; }
}
