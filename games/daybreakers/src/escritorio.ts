// El lado del juego de la versión de escritorio (escritorio/). En el navegador `ESCRITORIO` es null y nada de esto corre.
import { VERSION, leer, type Progreso } from './progreso.ts';
import { unir } from './union.ts';

export interface Vuelta { estado: 'bien' | 'choque' | 'fuera' | 'sin-compra' | 'falla'; datos?: unknown; rev?: number }
export interface Puente { version: string; web: string; guardado: string | null; nube: boolean; dentro: boolean; guardar(t: string): void; listo(): void; salir(): void; pantalla(): void; entra(): Promise<boolean>; olvida(): Promise<void>; trae(): Promise<Vuelta>; lleva(t: string, rev: number): Promise<Vuelta>; alActualizar(f: (v: string) => void): void }
export const ESCRITORIO: Puente | null = (globalThis as { escritorio?: Puente }).escritorio ?? null;
/** De dónde lee y escribe el progreso. */
export const disco = (e: Puente | null = ESCRITORIO): Pick<Storage, 'getItem' | 'setItem'> => (e ? { getItem: () => e.guardado, setItem: (_k, t) => { e.guardar(t); } } : localStorage);
/** La dirección que se comparte: en el escritorio, la de la web, que es la que cualquiera puede abrir. */
export const direccion = (): string => ESCRITORIO?.web || `${location.origin}${location.pathname}`;

export type EstadoNube = 'fuera' | 'yendo' | 'al-dia' | 'sin-compra' | 'sin-red' | 'vieja';
export const DICE: Record<EstadoNube, string> = { fuera: 'CONECTAR LA NUBE', yendo: 'CONECTANDO…', 'al-dia': 'NUBE AL DÍA', 'sin-compra': 'ESA CUENTA NO TIENE EL JUEGO', 'sin-red': 'NUBE SIN SEÑAL', vieja: 'HACE FALTA ACTUALIZAR EL JUEGO PARA USAR LA NUBE' };
/** Lo mismo escrito siempre igual: el orden de las listas de nombres y de las llaves depende de qué equipo unió primero. */
const parejo = (_k: string, x: unknown): unknown => (Array.isArray(x) ? (x.every((y) => typeof y === 'string') ? [...(x as string[])].sort((a, b) => (a < b ? -1 : 1)) : x) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x);
/** Lo que cambió de verdad: ni la hora ni las opciones de cada equipo cuentan. */
const sello = (p: Progreso): string => JSON.stringify({ ...p, cuando: 0, opciones: 0, teclas: 0 }, parejo);
/** Mantiene iguales este equipo y la nube. Nunca pisa: une y reintenta. */
export class Copia {
  estado: EstadoNube; alCambiar: () => void = () => {}; private e: Pick<Puente, 'trae' | 'lleva' | 'dentro'>; private p: Progreso; private guardar: () => void; private puede: () => boolean; private va: Promise<void> | null = null;
  /** `puede` dice si es buen momento para cambiar el progreso (nunca jugando). */
  constructor(e: Pick<Puente, 'trae' | 'lleva' | 'dentro'>, p: Progreso, guardar: () => void, puede: () => boolean) { this.e = e; this.p = p; this.guardar = guardar; this.puede = puede; this.estado = e.dentro ? 'yendo' : 'fuera'; }
  private pone(s: EstadoNube): void { if (this.estado !== s) { this.estado = s; this.alCambiar(); } }
  sincroniza(): Promise<void> { return (this.va ??= this.corre().catch(() => { this.pone('sin-red'); }).finally(() => { this.va = null; })); }
  private async corre(): Promise<void> {
    let v = await this.e.trae();
    for (let i = 0; i < 4; i++) {
      if (v.estado !== 'bien' && v.estado !== 'choque') { this.pone(v.estado === 'falla' ? 'sin-red' : v.estado); return; }
      const d = v.datos as { v?: number } | null | undefined; if (d && Number(d.v) > VERSION) { this.pone('vieja'); return; } // la escribió una versión más nueva: no se toca
      if (!this.puede()) return; const n = d ? leer(JSON.stringify(d)) : null; if (n) { const u = unir(this.p, n); if (JSON.stringify(u) !== JSON.stringify(this.p)) { Object.assign(this.p, u); this.guardar(); } if (sello(this.p) === sello(n)) { this.pone('al-dia'); return; } }
      v = await this.e.lleva(JSON.stringify(this.p), v.rev ?? 0); if (v.estado === 'bien') { this.pone('al-dia'); return; }
    }
    this.pone('sin-red');
  }
}
