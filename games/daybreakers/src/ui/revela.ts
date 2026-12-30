// Las cartas se dan vuelta de a una. Un clic apurado no elige: primero termina de mostrarlas, y recién después de un respiro se puede tomar una. Puro: solo sabe de horas.
export const PASO = 0.8, /** Lo que venía en camino de la pelea no cuenta para nada. */ SORDO = 0.35, /** Quietud que hace falta después de un clic para que el próximo elija. */ RESPIRO = 0.5;
export class Revela {
  private t0: number; private fin: number; private ultimo = -9; readonly n: number;
  /** `ya`: estas cartas se vieron antes, o quien juega pidió menos movimiento. */
  constructor(n: number, t: number, ya = false) { this.n = n; this.t0 = t; this.fin = ya ? t : t + SORDO + n * PASO; if (ya) this.ultimo = t; }
  /** Cuántas cartas están dadas vuelta. */ vistas(t: number): number { return t >= this.fin ? this.n : Math.max(0, Math.min(this.n, Math.floor((t - this.t0 - SORDO) / PASO + 1))); }
  /** Ya se puede elegir. */ lista(t: number): boolean { return t >= this.fin && t - this.ultimo >= RESPIRO; }
  /** Un clic o una tecla: nada, saltar la animación, o elegir. Uno que llega antes de tiempo vuelve a contar el respiro. */
  toque(t: number): 'nada' | 'salta' | 'elige' { if (t < this.t0 + SORDO) return 'nada'; if (t < this.fin) { this.fin = t; this.ultimo = t; return 'salta'; } if (this.lista(t)) return 'elige'; this.ultimo = t; return 'nada'; }
}
