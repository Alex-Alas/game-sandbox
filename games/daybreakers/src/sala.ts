// La sala de cuatro letras, para hasta cuatro personas: solo presenta a los navegadores. Lleva la invitación y la respuesta del hilo (red.ts), y si el hilo se corta en plena subida, vuelve a atarlo.
// El juego nunca pasa por acá. Es el servidor de salas de DOWNCASTLE (games/downcastle/server/); si no contesta, queda la invitación por enlace.
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', ENV = (import.meta as unknown as { env?: { DEV?: boolean; BASE_URL?: string } }).env;
export const codigo = (): string => Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
export const sirve = (c: string): boolean => c.length === 4 && [...c].every((x) => LETRAS.includes(x));
/** Lo que alguien escribe a mano: minúsculas, espacios, y las dos letras que no existen. */
export const limpia = (t: string): string => [...t.toUpperCase()].filter((x) => LETRAS.includes(x)).join('').slice(0, 4);
const servidor = (): string => { const q = new URLSearchParams(location.search).get('ws'); return q ?? (ENV?.DEV ? `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}${ENV.BASE_URL ?? '/'}downcastle-ws` : 'wss://downcastle.libre-flow.workers.dev/ws'); };
export type Fallo = 'red' | 'noroom' | 'full' | 'exists' | 'host';
export class Sala {
  readonly codigo: string; readonly crea: boolean; private ws: WebSocket | null = null; private pid = Math.random().toString(36).slice(2) + Date.now().toString(36); private dentro = false; private cerrada = false; private intentos = 0; private motivo: Fallo | '' = '';
  /** Entró en la sala. */ lista: () => void = () => {}; /** Llegó el otro (o volvió). */ llega: (id: number) => void = () => {}; oye: (m: { k: string; c: string }, de: number) => void = () => {}; falla: (f: Fallo) => void = () => {};
  constructor(cod: string, crea: boolean) { this.codigo = cod; this.crea = crea; }
  get viva(): boolean { return this.dentro && this.ws?.readyState === 1; }
  abre(): void {
    const q = `sala=${this.codigo}&pid=${this.pid}${this.crea && !this.dentro ? '&create=1&max=4' : ''}`; let w: WebSocket; try { w = this.ws = new WebSocket(`${servidor()}?${q}`); } catch { this.falla('red'); return; }
    const tarda = setTimeout(() => { if (!this.dentro) w.close(); }, 6000);
    w.onmessage = (e) => { let m: Record<string, unknown>; try { m = JSON.parse(String(e.data)); } catch { return; } if (!m || typeof m !== 'object') return;
      if (m.t === 'welcome') { const ya = this.dentro; this.dentro = true; this.intentos = 0; if (!ya) this.lista(); return; } if (m.t === 'err' || m.t === 'end') { this.motivo = m.t === 'end' ? 'host' : ['noroom', 'full', 'exists'].includes(String(m.err)) ? (m.err as Fallo) : 'red'; return; }
      if (m.t === 'peer') { if (m.on) this.llega(Number(m.id)); return; } const d = (m.t === 'from' ? m.m : m) as { k?: unknown; c?: unknown } | null; if (d && typeof d.k === 'string' && typeof d.c === 'string' && d.c.length < 16000) this.oye({ k: d.k, c: d.c }, m.t === 'from' ? Number(m.id) : 0); };
    w.onclose = () => { clearTimeout(tarda); if (this.cerrada || this.ws !== w) return; if (this.dentro && !this.crea && !this.motivo && ++this.intentos < 12) { setTimeout(() => { if (!this.cerrada) this.abre(); }, 1200); return; } this.cerrada = true; this.falla(this.motivo || 'red'); };
  }
  manda(k: string, c: string, a = 0): void { if (this.viva) this.ws!.send(JSON.stringify(this.crea ? { to: a, m: { k, c } } : { k, c })); }
  /** Libera el lugar de quien se fue. */ libera(id: number): void { if (this.viva && this.crea) this.ws!.send(JSON.stringify({ t: 'drop', id })); }
  cierra(): void { this.cerrada = true; try { this.ws?.close(1000); } catch { /* ya estaba */ } }
}
