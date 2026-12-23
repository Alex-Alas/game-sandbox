// La música: cueros, hierro, cuerda grave y gargantas. Un solo motivo, la canción de cuna que nadie terminó de cantar, que vuelve en cada región y en cada jefe.
import type { Mesa, Lecho } from './mesa.ts';
import type { Region } from '../sim/obra.ts';

interface Tono { raiz: number; bpm: number; modo: number[]; bajos: number[]; cuero: string; chico: string; hierro: string }
/** Cada región tiene su modo, su pulso y su manera de golpear. */
export const TONO: Record<Region, Tono> = {
  fragua: { raiz: 38, bpm: 116, modo: [0, 1, 3, 5, 7, 8, 10], bajos: [0, 0, 1, 0, 0, 5, 1, 0], cuero: 'x..x..x...x.x...', chico: '..x..xx.x..x..xx', hierro: '....x.......x..x' },
  viento: { raiz: 41, bpm: 124, modo: [0, 2, 3, 5, 7, 8, 10], bajos: [0, 5, 3, 4, 0, 5, 1, 4], cuero: 'x.....x.x.....x.', chico: 'x.xx.x.xx.xx.x.x', hierro: '......x.......x.' },
  temple: { raiz: 36, bpm: 98, modo: [0, 1, 3, 6, 7, 8, 11], bajos: [0, 0, 3, 1, 0, 0, 5, 6], cuero: 'x.......x..x....', chico: '...x..x....x..x.', hierro: '........x.......' },
  filo: { raiz: 40, bpm: 132, modo: [0, 1, 3, 4, 6, 7, 9], bajos: [0, 4, 0, 1, 0, 4, 6, 5], cuero: 'x..x.x..x..x.x.x', chico: '.xx.x.xx.xx.x.xx', hierro: '..x...x...x.x...' },
};
/** La canción de cuna, en grados del modo. -1 es silencio. */
export const CUNA = [4, -1, 2, 1, 2, -1, -1, -1, 4, 5, 4, 2, 1, -1, 0, -1];
export const nota = (T: Tono, g: number): number => T.raiz + T.modo[((g % 7) + 7) % 7] + 12 * Math.floor(g / 7);
export interface Animo { pelea: number; rango: number; jefe: number; /** 0..1: lo que falta para que se acabe la luz. */ apuro: number; region: Region }
export class Musica {
  private m: Mesa; private capas: GainNode[] = []; private bordon: Lecho[]; private n = 0; private sig = 0; private fuerza = 0; private T = TONO.fragua;
  constructor(m: Mesa) { this.m = m; for (let i = 0; i < 6; i++) { const g = m.c.createGain(); g.gain.value = 0; g.connect(m.musica); this.capas.push(g); } this.bordon = [m.lecho('m-bordon', 0, -0.5, this.capas[0]), m.lecho('m-bordon', 1, 0.5, this.capas[0])]; }
  /** En menús queda solo el fondo. */
  descansa(): void { const t = this.m.c.currentTime; this.capas.forEach((g, i) => { g.gain.setTargetAtTime(i ? 0 : 0.34, t, 0.5); }); for (const b of this.bordon) this.m.pon(b, 0.34, 2 ** ((TONO.fragua.raiz - 33) / 12), 900, 0.5); }
  actualizar(a: Animo, dt: number): void {
    const t = this.m.c.currentTime, meta = Math.min(1, a.pelea * 0.5 + a.rango * 0.13 + a.jefe * 0.6), T = (this.T = TONO[a.region]); this.fuerza += (meta - this.fuerza) * Math.min(1, dt * (meta > this.fuerza ? 2.4 : 0.55)); const f = this.fuerza, en = (x: number, y: number): number => Math.max(0, Math.min(1, (f - x) / (y - x)));
    const v = [0.46 - 0.12 * f, 0.85 * (1 - en(0.2, 0.5)) + 0.25 * a.jefe, 1.15 * en(0.06, 0.24), 0.9 * en(0.22, 0.45), 0.78 * en(0.42, 0.75), 0.8 * a.jefe]; this.capas.forEach((g, i) => { g.gain.setTargetAtTime(v[i], t, i ? 0.25 : 0.9); });
    const baja = -0.8 * a.apuro ** 2; for (const b of this.bordon) this.m.pon(b, 0.2 + 0.1 * f, 2 ** ((T.raiz - 33 + baja) / 12), 420 + 2600 * f + 500 * Math.sin(t * 0.21), 0.7); this.m.brillo.frequency.setTargetAtTime(2400 + 13000 * f, t, 0.5);
    const apura = f < 0.16 ? 0.7 : 0.84 + 0.26 * f + 0.06 * a.jefe, paso = 60 / (T.bpm * apura) / 4; if (this.sig < t - 0.3) this.sig = t + 0.05; while (this.sig < t + 0.15) { this.compas(this.n++, this.sig - t, a, paso, baja); this.sig += paso; }
  }
  private toca(capa: number, k: string, en: number, v: number, semis = 0, o: { pan?: number; eco?: number; corta?: number; lp?: number } = {}): void { if (this.capas[capa].gain.value < 0.02) return; this.m.toca(k, { v: v * (0.86 + Math.random() * 0.24), en: en + Math.random() * 0.007, r: 2 ** (semis / 12), bus: this.capas[capa], eco: 0, ...o }); }
  /** Un dieciseisavo. */
  private compas(n: number, en: number, a: Animo, paso: number, baja: number): void {
    const T = this.T, k = n % 16, b = Math.floor(n / 16) % 8, base = T.bajos[b], da = (p: string, i = k): boolean => p[i] === 'x', fin = b % 4 === 3 && k > 11;
    // 1 · Calma: la cajita tropieza con la cuna, y una garganta sostiene por detrás
    const lento = n % 2 === 0 ? CUNA[(n / 2) % 16] : -1; if (lento >= 0 && b < 6) this.toca(1, 'm-caja', en, 0.3, nota(T, lento + 7) + 24 - 81 + baja * 2, { pan: Math.sin(n * 1.7) * 0.5, eco: 0.35 }); if (n % 32 === 0) for (const [i, g] of [0, 4].entries()) this.toca(1, 'm-coro', en, 0.26, nota(T, base + g) + 12 - 57 + baja, { pan: i ? 0.5 : -0.5, eco: 0.3 });
    // 2 · Pulso
    if (da(T.cuero) || (fin && k % 2 === 1)) this.toca(2, 'm-cuero', en, k ? 0.62 : 0.85, (k % 3) - 1, { eco: 0.12 }); if ([0, 3, 6, 10, 14].includes(k) || (a.jefe && k === 12)) this.toca(2, 'm-cuerda', en, k ? 0.5 : 0.66, nota(T, base + (k === 6 ? 4 : k === 14 ? 2 : 0)) - 33 + baja, { corta: paso * 5 });
    // 3 · Empuje
    if (da(T.chico)) this.toca(3, 'm-cuerito', en, k % 4 === 2 ? 0.5 : 0.3, ((k * 5) % 4) - 1, { pan: k % 2 ? 0.35 : -0.3, eco: 0.08 }); if (da(T.hierro)) this.toca(3, 'm-hierro', en, 0.42, k > 10 ? -3 : 0, { pan: 0.25, eco: 0.3 }); if (k % 2 === 0) this.toca(3, 'm-roza', en, k % 4 ? 0.2 : 0.12, 0, { pan: -0.4 });
    // 4 · Furia: arcos que muerden y la cuna gritada
    if (k % 2 === 0) this.toca(4, 'm-arco', en, k % 8 ? 0.34 : 0.5, nota(T, base + [0, 0, 1, 0, 4, 0, 2, 1][k / 2]) + 12 - 45 + baja, { corta: paso * 1.8, pan: 0.2 }); if (n % 32 === 0 || n % 32 === 20) this.toca(4, 'm-grito', en, 0.3, nota(T, base + (n % 32 ? 5 : 4)) + 12 - 57, { eco: 0.35 });
    // 5 · Jefe: la cuna entera, a coro y despacio, sobre campanas
    if (k % 4 === 0) { const g = CUNA[Math.floor(n / 4) % 16]; if (g >= 0) for (const [i, o] of [0, -12, 7].entries()) this.toca(5, 'm-grito', en, i ? 0.22 : 0.36, nota(T, g) + 12 + o - 57, { pan: (i - 1) * 0.4, eco: 0.4 }); } if (n % 64 === 0) this.toca(5, 'campana', en, 0.5, nota(T, 0) - 45, { eco: 0.3 });
  }
}
