// Duelos por enlace: el recorrido de una subida viaja entero en la dirección. No hay servidor, así que lo que llega se revisa como a un extraño.
import { CLASES, KIT, type ClaseId } from './sim/clases.ts';
import { ayudaDe, casaDe } from './sim/casa.ts';
import { jurar } from './sim/juramentos.ts';
import type { Opciones, Partida } from './sim/partida.ts';

const VERSION = 51, TOPE = 700, ESCALA = 4, LARGO = 24000;
export interface Duelo { reglas: Opciones; t: number; altura: number; puntos: number; gano: boolean; paso: number; /** Segundos entre muestras. */ dt: number; /** x, y, z seguidos. */ camino: number[]; /** Cuándo llegó por primera vez a cada paso; -1 si no llegó. */ hitos: number[] }
/** Va anotando por dónde se sube. Si la subida se alarga, guarda la mitad de las muestras y sigue más espaciado. */
export class Cinta {
  dt = 0.5; camino: number[] = []; hitos: number[] = []; private sig = 0;
  graba(g: Partida): void {
    if (this.hitos[g.paso] === undefined) { for (let i = this.hitos.length; i < g.paso; i++) this.hitos[i] = -1; this.hitos[g.paso] = g.t; } if (g.t < this.sig) return; const p = g.jugador.pos; this.camino.push(p.x, p.y, p.z); this.sig += this.dt;
    if (this.camino.length >= TOPE * 3) { this.camino = this.camino.filter((_, i) => Math.floor(i / 3) % 2 === 0); this.dt *= 2; this.sig = (this.camino.length / 3) * this.dt; }
  }
}
export function retar(g: Partida, c: Cinta): Duelo {
  const o = g.o, r = g.resumen(); return { reglas: { semilla: o.semilla, clase: o.clase, arma: o.arma, kit: o.kit, dificultad: o.dificultad, infinito: o.infinito, presagio: o.presagio, juramentos: o.juramentos, casa: o.casa, ayuda: o.ayuda }, t: r.t, altura: r.altura, puntos: r.puntaje, gano: r.fin === 'gano', paso: r.paso, dt: c.dt, camino: c.camino, hitos: c.hitos };
}
/** ¿Quién llegó más lejos? 1 si gana `a`. Ganar vale más que subir, y subir más que los puntos. */
export function compara(a: Pick<Duelo, 'gano' | 't' | 'paso' | 'puntos'>, b: Pick<Duelo, 'gano' | 't' | 'paso' | 'puntos'>): number { return Math.sign(a.gano !== b.gano ? Number(a.gano) - Number(b.gano) : a.gano ? b.t - a.t : a.paso !== b.paso ? a.paso - b.paso : a.puntos - b.puntos); }
async function pasa(b: Uint8Array<ArrayBuffer>, s: CompressionStream | DecompressionStream, tope = Infinity): Promise<Uint8Array> {
  const w = s.writable.getWriter(); w.write(b).catch(() => {}); w.close().catch(() => {}); const r = s.readable.getReader(), l: Uint8Array[] = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > tope) { void r.cancel(); throw new Error('demasiado grande'); } l.push(value); }
  const o = new Uint8Array(n); let i = 0; for (const x of l) { o.set(x, i); i += x.length; } return o;
}
/** Bytes a letras que caben en un enlace, y de vuelta con un tope al descomprimir. */
const apretar = async (u: Uint8Array<ArrayBuffer>): Promise<string> => { const z = await pasa(u, new CompressionStream('deflate-raw')); let s = ''; for (const x of z) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const soltar = (s: string) => pasa(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), new DecompressionStream('deflate-raw'), 65536);
export const cifrarTexto = (t: string): Promise<string> => apretar(new TextEncoder().encode(t));
export async function descifrarTexto(s: string): Promise<string | null> { try { s = s.trim(); return s.length > LARGO || !/^[\w-]+$/.test(s) ? null : new TextDecoder('utf-8', { fatal: true }).decode(await soltar(s)); } catch { return null; } }
export async function cifrar(d: Duelo): Promise<string> {
  const r = d.reglas, cab = new TextEncoder().encode(JSON.stringify([VERSION, r.semilla, CLASES.indexOf(r.clase), r.arma ?? 0, r.kit ?? [0, 0], r.dificultad ?? 1, r.infinito ? 1 : 0, r.presagio ? 1 : 0, r.juramentos ?? [], r.casa ?? [], r.ayuda ?? 0, +d.t.toFixed(2), +d.altura.toFixed(1), d.puntos, d.gano ? 1 : 0, d.paso, d.dt, d.hitos.map((h) => +h.toFixed(1))]));
  const n = d.camino.length / 3, v = new DataView(new ArrayBuffer(4 + cab.length + n * 6)), u = new Uint8Array(v.buffer); v.setUint16(0, cab.length, true); v.setUint16(2, n, true); u.set(cab, 4); const a = [0, 0, 0];
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const q = Math.round(d.camino[i * 3 + k] * ESCALA); v.setInt16(4 + cab.length + (k * n + i) * 2, q - a[k], true); a[k] = q; }
  return apretar(u);
}
/** Devuelve null ante cualquier cosa rara: nada de lo que trae un enlace se usa sin medirlo. */
export async function descifrar(s: string): Promise<Duelo | null> {
  try {
    if (s.length > LARGO || !/^[\w-]+$/.test(s)) return null; const u = await soltar(s), v = new DataView(u.buffer), l = v.getUint16(0, true), n = v.getUint16(2, true); if (n > TOPE || 4 + l + n * 6 !== u.length) return null;
    const c = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + l))); if (!Array.isArray(c) || c[0] !== VERSION) return null; const num = (x: unknown, a: number, b: number): number => { if (typeof x !== 'number' || !(x >= a && x <= b)) throw new Error('fuera de rango'); return x; }, ent = (x: unknown, a: number, b: number): number => Math.round(num(x, a, b));
    const clase = CLASES[ent(c[2], 0, CLASES.length - 1)] as ClaseId, k = Array.isArray(c[4]) ? c[4] : [0, 0], kit = [KIT[clase].alt[k[0]] ? k[0] : 0, KIT[clase].especial[k[1]] ? k[1] : 0], camino: number[] = Array(n * 3), hitos = (Array.isArray(c[17]) ? c[17] : []).slice(0, 2000).map((h: unknown) => num(h, -1, 1e5));
    for (let q = 0; q < 3; q++) { let a = 0; for (let i = 0; i < n; i++) { a += v.getInt16(4 + l + (q * n + i) * 2, true); camino[i * 3 + q] = a / ESCALA; } }
    return { reglas: { semilla: ent(c[1], 1, 1e9), clase, arma: ent(c[3], 0, 1), kit, dificultad: ent(c[5], 0, 3), infinito: c[6] === 1, presagio: c[7] === 1 && c[6] !== 1, juramentos: jurar((Array.isArray(c[8]) ? c[8] : []).filter((j: unknown) => typeof j === 'string')), casa: casaDe(c[9]), ayuda: ayudaDe(c[10]) }, t: num(c[11], 0, 1e5), altura: num(c[12], -1e3, 1e6), puntos: ent(c[13], 0, 1e12), gano: c[14] === 1, paso: ent(c[15], 0, 1e5), dt: num(c[16], 0.1, 600), camino, hitos };
  } catch { return null; }
}
/** Dónde estaba el rival en el segundo `t`; al terminar su cinta se queda quieto. */
export function donde(d: Duelo, t: number): { x: number; y: number; z: number; fin: boolean } {
  const n = d.camino.length / 3, q = Math.min(n - 1, Math.max(0, t / d.dt)), i = Math.floor(q), j = Math.min(n - 1, i + 1), f = q - i, e = (k: number): number => d.camino[i * 3 + k] + (d.camino[j * 3 + k] - d.camino[i * 3 + k]) * f; return { x: e(0), y: e(1), z: e(2), fin: t >= d.t };
}
