// Reparte las copias de una pieza por zonas de la sala. Una malla de copias se dibuja entera o no se dibuja: si sus copias están
// desparramadas por toda la sala, la cámara no puede descartarla nunca. Agrupadas por cercanía, lo que queda atrás o en otro piso no cuesta nada.
import type { Matrix4 } from 'three';
import { dist, type V3 } from '../sim/vec.ts';

/** Lado de una zona, en metros: media torre de alto, un tercio de sala de ancho. */ const LADO = 24;
/** Triángulos que justifican una malla aparte: con menos, sale más caro pedir el dibujo que dibujar de más. */ const VALE = 5000;
/** Los índices de `ms`, en grupos cercanos de `tope` copias como mucho. `caras`: triángulos de una copia. */
export function repartir(ms: readonly Matrix4[], caras: number, tope = 700): number[][] {
  const zonas = new Map<string, number[]>(), minimo = Math.ceil(VALE / Math.max(1, caras)); ms.forEach((m, i) => { const e = m.elements, k = [e[13], e[12], e[14]].map((x) => Math.floor(x / LADO)).join(); const l = zonas.get(k); if (l) l.push(i); else zonas.set(k, [i]); });
  const orden = [...zonas].map(([k, l]) => ({ k: k.split(',').map(Number), l })).sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || (a.k[1] % 2 ? b.k[2] - a.k[2] : a.k[2] - b.k[2])), sale: number[][] = []; let va: number[] = [], piso = NaN; // en zigzag: las zonas seguidas se tocan
  const corta = (): void => { for (let i = 0; i < va.length; i += tope) sale.push(va.slice(i, i + tope)); va = []; };
  for (const { k, l } of orden) { if (va.length && (va.length >= minimo || va.length + l.length > tope || (k[0] !== piso && va.length * 3 >= minimo))) corta(); va.push(...l); piso = k[0]; } corta(); return sale;
}
/** Los `n` más cercanos a `o` y a menos de `hasta`, del más cercano al más lejano. Se llama en cada cuadro: no ordena ni copia la lista. */
export function cercanos<T extends { p: V3 }>(l: readonly T[], o: V3, hasta: number, n: number): { q: T; l: number }[] {
  const sale: { q: T; l: number }[] = []; for (const q of l) { const d = dist(q.p, o); if (d >= hasta || (sale.length === n && d >= sale[n - 1].l)) continue; let i = sale.length; while (i && sale[i - 1].l > d) i--; sale.splice(i, 0, { q, l: d }); if (sale.length > n) sale.pop(); } return sale;
}
