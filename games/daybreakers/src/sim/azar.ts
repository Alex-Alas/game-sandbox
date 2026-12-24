// Azar con semilla (mulberry32): la misma semilla da el mismo castillo y la misma pelea.
export class Azar {
  e: number;
  constructor(semilla: number) { this.e = semilla >>> 0; }
  sig(): number { let t = (this.e = (this.e + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  entre(a: number, b: number): number { return a + (b - a) * this.sig(); }
  entero(n: number): number { return Math.floor(this.sig() * n); }
  de<T>(l: readonly T[]): T { return l[this.entero(l.length)]; }
  baraja<T>(l: readonly T[]): T[] { const r = l.slice(); for (let i = r.length - 1; i > 0; i--) { const j = this.entero(i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; }
}
