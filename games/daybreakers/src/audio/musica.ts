// La música: cueros, hierro, cuerda grave y gargantas. Un solo motivo, la canción de cuna que nadie terminó de cantar, que vuelve en cada región y en cada jefe.
import type { Mesa, Lecho } from './mesa.ts';
import type { LienzoId } from '../sim/lienzos.ts';
import type { Region } from '../sim/obra.ts';

interface Tono { raiz: number; bpm: number; modo: number[]; bajos: number[]; cuero: string; chico: string; hierro: string }
/** Cada región tiene su modo, su pulso y su manera de golpear. */
export const TONO: Record<Region, Tono> = {
  fragua: { raiz: 38, bpm: 116, modo: [0, 1, 3, 5, 7, 8, 10], bajos: [0, 0, 1, 0, 0, 5, 1, 0], cuero: 'x..x..x...x.x...', chico: '..x..xx.x..x..xx', hierro: '....x.......x..x' },
  viento: { raiz: 41, bpm: 124, modo: [0, 2, 3, 5, 7, 8, 10], bajos: [0, 5, 3, 4, 0, 5, 1, 4], cuero: 'x.....x.x.....x.', chico: 'x.xx.x.xx.xx.x.x', hierro: '......x.......x.' },
  temple: { raiz: 36, bpm: 98, modo: [0, 1, 3, 6, 7, 8, 11], bajos: [0, 0, 3, 1, 0, 0, 5, 6], cuero: 'x.......x..x....', chico: '...x..x....x..x.', hierro: '........x.......' },
  filo: { raiz: 40, bpm: 132, modo: [0, 1, 3, 4, 6, 7, 9], bajos: [0, 4, 0, 1, 0, 4, 6, 5], cuero: 'x..x.x..x..x.x.x', chico: '.xx.x.xx.xx.x.xx', hierro: '..x...x...x.x...' },
};
/** Cada mundo toca la misma cuna en otra tierra: modo, pulso y golpe propios. */
export const TONO_MUNDO: Record<Exclude<LienzoId, 'alba'>, Tono> = {
  maqueta: { raiz: 43, bpm: 104, modo: [0, 2, 4, 5, 7, 8, 10], bajos: [0, 3, 0, 4, 0, 3, 5, 4], cuero: 'x.....x...x.....', chico: '..x.x...x.x...x.', hierro: '....x.x.....x.x.' },
  tinta: { raiz: 40, bpm: 138, modo: [0, 2, 3, 5, 7, 9, 10], bajos: [0, 0, 3, 0, 0, 4, 3, 1], cuero: 'x..x..x.x..x..x.', chico: '....x..x....x.xx', hierro: 'x.x.x.x.x.x.x.x.' },
  ps1: { raiz: 34, bpm: 84, modo: [0, 1, 3, 6, 7, 8, 11], bajos: [0, 0, 0, 1, 0, 0, 3, 1], cuero: 'x.......x.......', chico: '..........x...x.', hierro: '.......x........' },
  roja: { raiz: 36, bpm: 144, modo: [0, 1, 4, 5, 7, 8, 11], bajos: [0, 1, 0, 5, 0, 1, 6, 5], cuero: 'x.x.x.x.x.x.x.xx', chico: '..x...x...x...xx', hierro: '....x.......x...' },
  medianoche: { raiz: 38, bpm: 96, modo: [0, 2, 3, 5, 7, 8, 10], bajos: [0, 5, 2, 6, 0, 5, 3, 4], cuero: 'x.......x.x.....', chico: '....x.......x..x', hierro: '..x...x...x...x.' },
  damero: { raiz: 42, bpm: 122, modo: [0, 2, 4, 6, 8, 9, 10], bajos: [0, 2, 4, 2, 0, 3, 5, 1], cuero: 'x...x...x...x...', chico: '.x.x..x..x.x..x.', hierro: 'x..x..x..x..x...' },
  cuento: { raiz: 45, bpm: 92, modo: [0, 2, 4, 5, 7, 9, 11], bajos: [0, 3, 4, 0, 5, 3, 1, 4], cuero: 'x.....x.........', chico: '....x.....x...x.', hierro: '............x...' },
  crepusculo: { raiz: 41, bpm: 80, modo: [0, 2, 4, 6, 7, 9, 11], bajos: [0, 4, 5, 3, 0, 4, 1, 3], cuero: 'x...........x...', chico: '......x.......x.', hierro: '........x.......' },
  verde: { raiz: 35, bpm: 108, modo: [0, 1, 3, 4, 6, 8, 10], bajos: [0, 1, 0, 1, 0, 3, 2, 1], cuero: 'x.x...x.x.x...x.', chico: '...x...x...x..xx', hierro: '.....x.......x..' },
  sol: { raiz: 43, bpm: 148, modo: [0, 2, 4, 5, 7, 9, 10], bajos: [0, 3, 4, 3, 0, 3, 1, 4], cuero: 'x..x..x.x..x..x.', chico: '..xx..x...xx..x.', hierro: 'x.xxx.xxx.xxx.xx' },
  taller: { raiz: 39, bpm: 112, modo: [0, 2, 3, 5, 7, 8, 11], bajos: [0, 0, 5, 4, 0, 0, 3, 4], cuero: 'x...x..x..x.x...', chico: '..x...x.x...x.x.', hierro: 'x...x...x...x...' },
};
/** La canción de cuna, en grados del modo. -1 es silencio. */
export const CUNA = [4, -1, 2, 1, 2, -1, -1, -1, 4, 5, 4, 2, 1, -1, 0, -1];
export const nota = (T: Tono, g: number): number => T.raiz + T.modo[((g % 7) + 7) % 7] + 12 * Math.floor(g / 7);
export interface Animo { pelea: number; rango: number; jefe: number; /** 0..1: lo que falta para que se acabe la luz. */ apuro: number; region: Region; mundo?: LienzoId }
export class Musica {
  private m: Mesa; private capas: GainNode[] = []; private bordon: Lecho[]; private n = 0; private sig = 0; private fuerza = 0; private T = TONO.fragua;
  constructor(m: Mesa) { this.m = m; for (let i = 0; i < 8; i++) { const g = m.c.createGain(); g.gain.value = 0; if (i === 6) { const w = m.c.createWaveShaper(), n = 257; w.curve = Float32Array.from({ length: n }, (_, k) => Math.tanh(((k / (n - 1)) * 2 - 1) * 5) * 0.55); g.connect(w).connect(m.musica); } else g.connect(m.musica); this.capas.push(g); } /* la 6 pasa por un hierro que la rompe */ this.bordon = [m.lecho('m-bordon', 0, -0.5, this.capas[0]), m.lecho('m-bordon', 1, 0.5, this.capas[0])]; }
  /** El volumen pedido a cada capa. Se decide con este y no con `gain.value`: un volumen sin notas no avanza, y una capa callada no volvía a sonar nunca. */
  private pide = [0, 0, 0, 0, 0, 0, 0, 0]; private racha = 0; private tRacha = 9; private cola: { k: 'baja' | 'ola' | 'limpia' | 'parry' | 'rango'; n: number }[] = [];
  /** Lo que hace el jugador entra a compás: la próxima corchea lo toca. Las bajas seguidas suben por la escala. */
  responde(k: 'baja' | 'ola' | 'limpia' | 'parry' | 'rango'): void { if (k === 'baja') { this.racha = this.tRacha < 3.2 ? this.racha + 1 : 0; this.tRacha = 0; } if (this.cola.length < 3) this.cola.push({ k, n: this.racha }); }
  /** En menús queda solo el fondo. */
  descansa(): void { const t = this.m.c.currentTime; this.capas.forEach((g, i) => { this.pide[i] = i ? 0 : 0.34; g.gain.setTargetAtTime(this.pide[i], t, 0.5); }); for (const b of this.bordon) this.m.pon(b, 0.34, 2 ** ((TONO.fragua.raiz - 33) / 12), 900, 0.5); }
  actualizar(a: Animo, dt: number): void {
    const t = this.m.c.currentTime, meta = Math.min(1, (a.pelea ? 0.36 + a.pelea * 0.32 : 0) + a.rango * 0.1 + a.jefe * 0.4 + a.apuro * 0.3), T = (this.T = a.mundo && a.mundo !== 'alba' ? TONO_MUNDO[a.mundo] : TONO[a.region]); this.fuerza += (meta - this.fuerza) * Math.min(1, dt * (meta > this.fuerza ? 5 : 0.5)); this.tRacha += dt; const f = this.fuerza, en = (x: number, y: number): number => Math.max(0, Math.min(1, (f - x) / (y - x)));
    const v = [0.46 - 0.12 * f, 0.85 * (1 - en(0.2, 0.5)) + 0.25 * a.jefe, 1.15 * en(0.06, 0.24), 0.9 * en(0.22, 0.45), 0.78 * en(0.42, 0.75), 0.8 * a.jefe, 0.8 * en(0.5, 0.85) * (a.pelea || a.jefe ? 1 : 0), 0.8 * Math.min(1, a.apuro * 1.5)]; this.capas.forEach((g, i) => { this.pide[i] = v[i]; g.gain.setTargetAtTime(v[i], t, i ? 0.25 : 0.9); });
    const baja = 1.6 * a.apuro ** 2; /* con la luz por acabarse todo se tensa hacia arriba */ for (const b of this.bordon) this.m.pon(b, 0.2 + 0.1 * f, 2 ** ((T.raiz - 33 + baja) / 12), 420 + 2600 * f + 500 * Math.sin(t * 0.21), 0.7); this.m.brillo.frequency.setTargetAtTime(2400 + 13000 * f, t, 0.5);
    const apura = f < 0.16 ? 0.7 : 0.9 + 0.3 * f + 0.06 * a.jefe + 0.16 * a.apuro, paso = 60 / (T.bpm * apura) / 4; if (this.sig < t - 0.3) this.sig = t + 0.05; while (this.sig < t + 0.15) { this.compas(this.n++, this.sig - t, a, paso, baja); this.sig += paso; }
  }
  private toca(capa: number, k: string, en: number, v: number, semis = 0, o: { pan?: number; eco?: number; corta?: number; lp?: number } = {}): void { if (this.pide[capa] < 0.02) return; this.m.toca(k, { v: v * (0.86 + Math.random() * 0.24), en: en + Math.random() * 0.007, r: 2 ** (semis / 12), bus: this.capas[capa], eco: 0, ...o }); }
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
    // 6 · Máquina: bombo a tierra, contragolpe y un bajo roto en semicorcheas que no afloja
    if (k % 4 === 0 || (k % 4 === 3 && b % 2 === 1)) this.toca(6, 'm-cuero', en, k % 4 ? 0.45 : 0.8, -4); if (k === 4 || k === 12) { this.toca(3, 'm-cuerito', en, 0.95, -5, { eco: 0.2 }); this.toca(3, 'm-hierro', en, 0.5, 5, { eco: 0.2 }); } if (fin) this.toca(3, 'm-cuerito', en, 0.4 + (k - 12) * 0.14, (k - 12) * 2);
    this.toca(6, 'm-cuerda', en, k % 4 ? 0.3 : 0.5, nota(T, base + [0, 0, 7, 0, 0, 3, 0, 7, 0, 0, 7, 0, 4, 0, 3, 1][k]) - 33 + baja, { corta: paso * 0.95 });
    // 7 · Crisis: el corazón, el segundero y un arco que sube y nunca llega
    if (a.apuro > 0.02) { if (k % 8 === 0 || k % 8 === 2) this.toca(7, 'm-cuero', en, k % 8 ? 0.6 : 1, -9); if (k % (a.apuro > 0.6 ? 2 : 4) === 0) this.toca(7, 'm-hierro', en, k % 8 ? 0.2 : 0.32, 17 + (k % 8 ? 0 : 3), { corta: 0.07, pan: k % 4 ? 0.3 : -0.3 }); const e = Math.floor(n / 2) % 16; if (k % 2 === 0) for (const [i, o] of [0, 1].entries()) this.toca(7, 'm-arco', en, 0.16 + 0.02 * e, nota(T, 0) + 12 + e * 0.75 + o - 45, { corta: paso * 1.6, pan: i ? 0.6 : -0.6 }); if (a.apuro > 0.55 && n % 32 === 0) this.toca(7, 'm-grito', en, 0.34, nota(T, 1) + 12 - 57, { eco: 0.4 }); }
    // Respuestas a lo que acaba de pasar
    if (k % 2 === 0 && this.cola.length) { const q = this.cola.shift()!, c = this.pide[2] > 0.3 ? 2 : 1, h = (g: number, v: number, m = 'm-arco', d = 0): void => { this.toca(c, m, en + d, v, nota(T, g) + 12 - (m === 'm-grito' ? 57 : 45) + baja, { corta: m === 'm-arco' ? paso * 3 : undefined, eco: 0.25 }); };
      if (q.k === 'baja') { const g = Math.min(14, q.n) + 4; h(g, 0.5); h(g + 2, 0.36); if (q.n > 2) this.toca(c, 'm-hierro', en, 0.45, Math.min(12, q.n), { eco: 0.3 }); } else if (q.k === 'parry') { this.toca(c, 'm-hierro', en, 0.7, 7, { eco: 0.4 }); h(7, 0.45); } else if (q.k === 'rango') { h(4, 0.4); h(7, 0.4, 'm-arco', paso * 2); }
      else if (q.k === 'ola') { for (let i = 0; i < 4; i++) this.toca(c, 'm-cuero', en + i * paso, 0.6 + i * 0.12, i * 2 - 4); h(0, 0.45, 'm-grito', paso * 4); } else { this.toca(c, 'm-cuero', en, 1, -5, { eco: 0.4 }); for (const g of [0, 4, 7]) h(g, 0.34, 'm-grito'); } }
    // 5 · Jefe: la cuna entera, a coro y despacio, sobre campanas
    if (k % 4 === 0) { const g = CUNA[Math.floor(n / 4) % 16]; if (g >= 0) for (const [i, o] of [0, -12, 7].entries()) this.toca(5, 'm-grito', en, i ? 0.22 : 0.36, nota(T, g) + 12 + o - 57, { pan: (i - 1) * 0.4, eco: 0.4 }); } if (n % 64 === 0) this.toca(5, 'campana', en, 0.5, nota(T, 0) - 45, { eco: 0.3 });
  }
}
