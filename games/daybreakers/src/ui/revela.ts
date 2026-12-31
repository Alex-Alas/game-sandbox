// Las mejoras salen de una tragamonedas: los rodillos arrancan juntos y se clavan de a uno. El que trae algo raro tarda más, y esa espera es la mitad del premio.
// Un clic apurado no elige: primero termina de mostrarlas, y recién después de un respiro se puede tomar una. Puro: solo sabe de horas.
/** Segundos que gira cada rodillo desde que se clavó el anterior, según la rareza de lo que trae. */ export const ESPERA = [0.55, 0.7, 1.35, 2.1] as const;
/** Las ofertas fijas (grabados, reimpresión) no son al azar: se dan vuelta y ya. */ export const FIJA = 0.16;
/** Lo que venía en camino de la pelea no cuenta para nada. */ export const SORDO = 0.35, /** Quietud que hace falta después de un clic para que el próximo elija. */ RESPIRO = 0.5, /** Lo que se mira la última antes de poder elegir. */ REMATE = 0.35;
/** Iconos que pasan por segundo a toda marcha. */ const MARCHA = 17;
export class Revela {
  private t0: number; private fin: number; private ultimo = -9; private paro: number[] = []; readonly n: number; readonly rarezas: readonly number[];
  /** `ya`: estas cartas se vieron antes, o quien juega pidió menos movimiento. `fija`: sin rodillos. */
  constructor(rarezas: readonly number[], t: number, ya = false, fija = false) { this.rarezas = rarezas; this.n = rarezas.length; this.t0 = t; let q = t + SORDO; for (const r of rarezas) this.paro.push((q += fija ? FIJA : ESPERA[r] ?? ESPERA[0])); this.fin = ya ? t : q + REMATE; if (ya) this.ultimo = t; }
  /** Cuántas cartas están dadas vuelta. */ vistas(t: number): number { return t >= this.fin ? this.n : this.paro.filter((p) => t >= p).length; }
  /** Ya se puede elegir. */ lista(t: number): boolean { return t >= this.fin && t - this.ultimo >= RESPIRO; }
  /** Cuántos iconos entran en el rodillo `i`: los que alcanza a mostrar antes de clavarse. */ largo(i: number): number { return Math.max(6, Math.round((this.paro[i] - this.t0 - SORDO) * MARCHA * 0.62) + 4); }
  /** Cuántos iconos le faltan al rodillo `i` para el suyo: 0 es clavado. Primero se tensa un poco para atrás, después corre y frena; cuanto más raro, más se arrastra al final. */
  falta(i: number, t: number): number {
    const L = this.largo(i) - 2, a = this.t0 + SORDO, d = this.paro[i] - a; if (t >= this.paro[i] || t >= this.fin) return 0; if (t < a) return L + 0.45 * Math.sin((Math.max(0, t - this.t0) / SORDO) * Math.PI * 0.5);
    const u = (t - a) / d; return L * (1 - u) ** (this.rarezas[i] > 1 ? 2.1 : 1.45) + 0.45 * Math.max(0, 1 - u * 12);
  }
  /** El rodillo que está por clavarse y cuánto lleva de su espera, de 0 a 1. */ turno(t: number): { i: number; k: number } | null { if (t >= this.fin || t < this.t0 + SORDO) return null; const i = this.vistas(t); if (i >= this.n) return null; const de = i ? this.paro[i - 1] : this.t0 + SORDO; return { i, k: (t - de) / (this.paro[i] - de) }; }
  /** Un clic o una tecla: nada, saltar la animación, o elegir. Uno que llega antes de tiempo vuelve a contar el respiro. */
  toque(t: number): 'nada' | 'salta' | 'elige' { if (t < this.t0 + SORDO) return 'nada'; if (t < this.fin) { this.fin = t; this.ultimo = t; return 'salta'; } if (this.lista(t)) return 'elige'; this.ultimo = t; return 'nada'; }
}
