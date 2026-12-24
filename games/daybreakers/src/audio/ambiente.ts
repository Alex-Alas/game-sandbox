// Lo que suena aunque no pase nada: el aire de cada región, cosas lejos, y lo que se mueve cuando no lo estás mirando.
import type { Lecho, Lugar, Mesa } from './mesa.ts';
import type { Region } from '../sim/obra.ts';
import type { Partida } from '../sim/partida.ts';
import { dist, type V3 } from '../sim/vec.ts';

const REGIONES: Region[] = ['fragua', 'viento', 'temple', 'filo'];
/** Qué se oye a lo lejos en cada región: sonido, cada cuántos segundos, fuerza. */
const LEJOS: Record<Region, [string, number, number][]> = {
  fragua: [['martillo', 11, 0.4], ['brasas', 5, 0.3], ['cadenas', 14, 0.26], ['crujeviga', 12, 0.34], ['llamarada', 17, 0.24]],
  viento: [['rafaga', 6, 0.42], ['lona', 5, 0.28], ['crujeviga', 11, 0.34], ['campanita', 23, 0.16], ['cadenas', 13, 0.2]],
  temple: [['gota', 0.9, 0.3], ['gemido', 15, 0.26], ['salpica', 13, 0.16], ['crujeviga', 16, 0.26], ['campana', 41, 0.14]],
  filo: [['filos', 7, 0.26], ['gemido', 17, 0.22], ['susurro', 8, 0.24], ['cadenas', 15, 0.2], ['lona', 13, 0.16]],
};
export class Ambiente {
  private m: Mesa; private aires: Lecho[][]; private viento: Lecho; private relojes = new Map<string, number>(); private pasos = new Map<number, number>(); private corazon = 0; private calma = 0;
  constructor(m: Mesa) { this.m = m; this.aires = REGIONES.map((r) => [m.lecho(`lecho-${r}`, 0, -0.75), m.lecho(`lecho-${r}`, 1, 0.75)]); this.viento = m.lecho('lecho-aire', 0, 0, m.efectos); }
  descansa(): void { this.aires.forEach((l, i) => { for (const a of l) this.m.pon(a, i === 0 ? 0.16 : i === 1 ? 0.12 : 0, 1, 1400, 0.5); }); this.m.pon(this.viento, 0, 1, 900, 0.1); }
  /** Verdadero cuando pasó el tiempo; el siguiente cae entre la mitad y el doble. */
  private toca(k: string, cada: number, dt: number): boolean { const q = (this.relojes.get(k) ?? Math.random() * cada) - dt; if (q > 0) { this.relojes.set(k, q); return false; } this.relojes.set(k, cada * (0.5 + Math.random())); return true; }
  actualizar(g: Partida, dt: number, lugar: (p: V3) => Lugar): void {
    const m = this.m, j = g.jugador, c = g.castillo.tramos[g.tramo], r = c.region, v = j.rapidez, fuera = c.dato.exterior, hondo = j.hondo > j.alto * 0.85, vivos = g.rivales.filter((e) => e.vida > 0 && e.estado !== 'nace'); this.calma = vivos.length || g.jefe ? 0 : this.calma + dt;
    this.aires.forEach((l, i) => { const k = REGIONES[i] === r ? 0.17 : 0, w = REGIONES[i] === 'viento' && fuera ? 0.26 : 0; for (const a of l) m.pon(a, Math.max(k, w), 1, hondo ? 300 : 9000, 0.9); });
    const s = Math.max(0, Math.min(1, (v - 9) / 24)); m.pon(this.viento, s ** 1.5 * (j.enSuelo ? 0.34 : 0.52), 0.75 + s * 0.75, 700 + 6500 * s, 0.09);
    for (const [k, cada, f] of LEJOS[r]) if (this.toca(r + k, cada, dt)) m.toca(k, { v: f, r: 0.8 + Math.random() * 0.35, pan: Math.random() * 1.8 - 0.9, lp: 1500 + Math.random() * 2600, eco: 0.75, bus: m.ambiente });
    // En la calma, los sueños se acercan a hablar
    if (this.calma > 6 && this.toca('susurro', 13, dt)) { const l = Math.random() < 0.5 ? -1 : 1; m.toca('susurro', { v: 0.2, r: 0.75 + Math.random() * 0.3, pan: l * 0.9, eco: 0.3, lp: 5000, bus: m.ambiente }); if (Math.random() < 0.4) m.toca('susurro', { v: 0.13, en: 0.7, r: 0.7, pan: -l * 0.9, eco: 0.6, lp: 2600, bus: m.ambiente }); }
    // Lo que tiene cerca: manos que se apoyan, muchas bocas respirando, una cuna
    for (const e of vivos) { const d = dist(e.pos, j.pos); if (d > 38) continue; if (e.k === 'desvelado') { const w = Math.hypot(e.vel.x, e.vel.z); if (w > 1.5 && e.enSuelo) { const q = (this.pasos.get(e.id) ?? 0) + w * dt; if (q > 1.15) { m.toca('mano', { v: 0.5 }, lugar(e.pos)); this.pasos.set(e.id, 0); } else this.pasos.set(e.id, q); } } else if (e.k === 'coro' && e.estado === 'sigue' && this.toca(`c${e.id}`, 3.2, dt)) m.toca('voz-coro', { v: 0.16, r: 0.72 }, lugar(e.pos)); else if (e.k === 'nodriza' && e.estado === 'sigue' && this.toca(`n${e.id}`, 6, dt)) m.toca('voz-nodriza', { v: 0.2, r: 0.75 }, lugar(e.pos)); }
    if (this.pasos.size > 40) this.pasos.clear();
    // El cuerpo propio, cuando le queda poco
    const mal = Math.max(0, 1 - j.vida / 35), poco = g.conReloj ? Math.max(0, 1 - g.reloj / 15) : 0, k = Math.max(mal, poco * 0.8); this.corazon -= dt; if (k > 0 && this.corazon <= 0) { this.corazon = 1.05 - 0.5 * k; m.toca('latido', { v: 0.3 + 0.45 * k, r: 1, eco: 0, pan: 0 }); if (poco > 0) m.toca('tic', { v: 0.2 + 0.2 * poco, r: 1 + 0.12 * poco, eco: 0.25, pan: 0, en: 0.02 }); }
  }
}
