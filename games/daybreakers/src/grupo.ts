// Quiénes están: hasta cuatro. Quien abre la sala tiene un hilo con cada persona y le pasa a las demás lo que cada una hace; entre invitados no hay hilo directo.
// Acá solo se atan los hilos, se reparten los mensajes y se vuelve a atar lo que se corta. Qué significan lo sabe quien lo usa.
import { Hilo, type Canal } from './red.ts';
import { codigo, Sala, type Fallo } from './sala.ts';
import type { ClaseId } from './sim/clases.ts';

/** Cambia cuando dos versiones ya no se entienden. */ export const HABLA = 2;
export const CUPO = 4, REMIENDA = 25000, MUDO = 20000;
/** Lo que un invitado cuenta de sí mismo y les sirve a todos. */
const SOCIAL: ReadonlySet<string> = new Set(['pose', 'hace', 'hilo', 'senal', 'saludo', 'carta', 'mote', 'soy']);
export type Atado = Pick<Hilo, 'manda' | 'cierra' | 'vivo' | 'invita' | 'contesta' | 'acepta' | 'oye' | 'cae' | 'lista'>;
type Q = { q?: unknown };
const clave = (m: unknown): string => String((m as Q | null)?.q);
export class Grupo {
  readonly manda: boolean; /** 0 es quien abrió la sala. */ yo = 0; codigo = ''; /** Los demás. */ gente = new Map<number, ClaseId>(); private hilos = new Map<number, Atado>(); private oido = new Map<number, number>(); private sala: Sala | null = null; private nuevo: () => Atado; private cerrado = false; private pulso: ReturnType<typeof setInterval>; private plazo: ReturnType<typeof setTimeout> | null = null;
  /** Un mensaje, y de quién. */ alOir: (m: unknown, de: number) => void = () => {}; /** Se ató el hilo con alguien. */ alAtar: (id: number) => void = () => {}; alSalir: (id: number) => void = () => {}; /** Invitado: se perdió la señal y se está buscando. */ alCortar: () => void = () => {}; /** No hay más grupo. */ alFallar: (f: Fallo | 'mudo') => void = () => {}; /** La sala ya tiene código, o vacío si el servidor no contesta. */ alCodigo: (c: string) => void = () => {};
  constructor(manda: boolean, nuevo: () => Atado = () => new Hilo()) { this.manda = manda; this.nuevo = nuevo; this.pulso = setInterval(() => { this.late(); }, 1000); }
  get atado(): boolean { return [...this.hilos.values()].some((h) => h.vivo); }
  // ── Atar ──
  abrir(): void { const s = this.sala = new Sala(codigo(), true); s.lista = () => { this.codigo = s.codigo; this.alCodigo(s.codigo); }; s.falla = () => { this.sala = null; this.codigo = ''; if (!this.cerrado) this.alCodigo(''); }; s.llega = (id) => { void this.tender(id); }; s.oye = (m, id) => { if (m.k === 'cabo') void this.hilos.get(id)?.acepta(m.c); else if (m.k === 'volvi') void this.tender(id); /* de este lado el hilo viejo puede parecer vivo unos segundos más */ }; s.abre(); }
  entrar(c: string): void { const s = this.sala = new Sala(c, false); this.codigo = c; s.falla = (f) => { this.sala = null; if (!this.atado) this.fallo(f); }; s.oye = (m) => { if (m.k !== 'punta') return; const h = this.atar(0); void h.contesta(m.c).then((r) => { if (r && this.hilos.get(0) === h) s.manda('cabo', r); }); }; s.abre(); this.espera(20000); }
  private async tender(id: number): Promise<void> { const h = this.atar(id), c = await h.invita().catch(() => null); if (c && this.hilos.get(id) === h) this.sala?.manda('punta', c, id); }
  /** Sin servidor de salas: un enlace de ida y un código de vuelta, para una sola persona. */
  async enlazar(): Promise<{ punta: string; acepta: (r: string) => Promise<boolean> } | null> { const h = this.atar(1), punta = await h.invita().catch(() => null); return punta ? { punta, acepta: (r) => h.acepta(r) } : null; }
  contestar(punta: string): Promise<string | null> { return this.atar(0).contesta(punta); }
  private atar(id: number): Atado {
    const v = this.hilos.get(id); if (v) { v.cae = () => {}; v.cierra(); } const h = this.nuevo(); this.hilos.set(id, h); h.oye = (m) => { this.recibe(m, id); };
    h.lista = () => { if (this.cerrado) return; if (this.plazo) { clearTimeout(this.plazo); this.plazo = null; } this.oido.set(id, performance.now()); this.alAtar(id); }; h.cae = () => { if (this.hilos.get(id) === h) this.cayo(id); }; return h;
  }
  private espera(ms: number): void { if (this.plazo) clearTimeout(this.plazo); this.plazo = setTimeout(() => { this.plazo = null; if (!this.atado) this.fallo('mudo'); }, ms); }
  private fallo(f: Fallo | 'mudo'): void { if (this.cerrado) return; this.cierra(); this.alFallar(f); }
  private cayo(id: number): void {
    this.hilos.delete(id); this.oido.delete(id); if (this.cerrado) return; if (this.manda) { this.fuera(id); return; }
    if (!this.sala) { this.fallo('host'); return; } this.alCortar(); this.sala.manda('volvi', ''); this.espera(REMIENDA);
  }
  /** Alguien se fue: se les avisa a los demás. Si vuelve, entra como la primera vez. */
  private fuera(id: number): void { if (!this.gente.delete(id)) return; for (const h of this.hilos.values()) h.manda('fijo', { de: id, m: { q: 'sale' } }); this.alSalir(id); }
  // ── Repartir ──
  /** Quien abrió la sala le habla a todos o a uno; un invitado, a quien abrió la sala o a uno. */
  dile(c: Canal, m: unknown, a?: number): void { if (!this.manda) { this.hilos.get(0)?.manda(c, a === undefined ? { m } : { a, m }); return; } const e = { de: 0, m }; if (a !== undefined) this.hilos.get(a)?.manda(c, e); else for (const h of this.hilos.values()) h.manda(c, e); }
  private recibe(x: unknown, id: number): void {
    this.oido.set(id, performance.now()); if (typeof x !== 'object' || x === null) return; const { a, de, m } = x as { a?: unknown; de?: unknown; m?: unknown }, q = clave(m); if (q === 'late') return;
    if (!this.manda) { const d = de === undefined ? 0 : de; if (!Number.isInteger(d) || (d as number) < 0 || d === this.yo && this.yo) return; if (q === 'sale') { if (this.gente.delete(d as number)) this.alSalir(d as number); return; } if (q === 'adios' && d === 0) { this.fallo('host'); return; } this.alOir(m, d as number); return; }
    if (q === 'adios') { const h = this.hilos.get(id); this.hilos.delete(id); this.sala?.libera(id); h?.cierra(); this.fuera(id); return; }
    if (a !== undefined && a !== 0) { if (q === 'empujon') this.hilos.get(a as number)?.manda('fijo', { de: id, m }); return; }
    this.alOir(m, id); if (SOCIAL.has(q)) for (const [k, h] of this.hilos) if (k !== id) h.manda(q === 'pose' ? 'ya' : 'fijo', { de: id, m });
  }
  /** Un latido por segundo: una pestaña cerrada deja de latir mucho antes de que el navegador dé el hilo por perdido. */
  private late(): void { const t = performance.now(); for (const [id, h] of this.hilos) { if (!h.vivo) continue; h.manda('fijo', this.manda ? { de: 0, m: { q: 'late' } } : { m: { q: 'late' } }); if (t - (this.oido.get(id) ?? t) > MUDO) h.cierra(); } }
  cierra(): void { if (this.cerrado) return; this.dile('fijo', { q: 'adios' }); this.cerrado = true; clearInterval(this.pulso); if (this.plazo) clearTimeout(this.plazo); this.sala?.cierra(); this.sala = null; const l = [...this.hilos.values()]; this.hilos.clear(); setTimeout(() => { for (const h of l) h.cierra(); }, 150); /* que el adiós alcance a salir */ }
  /** Solo para probar: corta los hilos como si se cayera la red. */ corta(): void { for (const h of [...this.hilos.values()]) h.cierra(); }
}
