// El hilo entre dos navegadores: WebRTC directo, sin servidor del juego. Uno invita con un enlace y el otro contesta con un código.
// Dos canales: `ya` pierde mensajes viejos (posiciones) y `fijo` los entrega todos y en orden (golpes, muertes, salas).
import { cifrarTexto, descifrarTexto } from './duelo.ts';

export type Canal = 'ya' | 'fijo';
export interface Cable { manda(c: Canal, m: unknown): void; oye: (m: unknown) => void; cae: () => void; cierra(): void; readonly vivo: boolean }
/** Solo para que cada navegador averigüe su propia dirección. No ve el juego. */
const HIELO: RTCConfiguration = { iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] };
const TOPE = 64 * 1024, ESPERA = 4000;

/** Espera las direcciones de red para mandar todo en un solo código. */
const reunir = (pc: RTCPeerConnection): Promise<void> => new Promise((ok) => {
  if (pc.iceGatheringState === 'complete') return ok(); const fin = (): void => { clearTimeout(r); pc.removeEventListener('icegatheringstatechange', ve); ok(); }, ve = (): void => { if (pc.iceGatheringState === 'complete') fin(); }, r = setTimeout(fin, ESPERA); pc.addEventListener('icegatheringstatechange', ve);
});
export class Hilo implements Cable {
  oye: (m: unknown) => void = () => {}; cae: () => void = () => {}; lista: () => void = () => {}; private pc = new RTCPeerConnection(HIELO); private ya?: RTCDataChannel; private fijo?: RTCDataChannel; private cerrado = false;
  constructor() { this.pc.addEventListener('connectionstatechange', () => { if (this.pc.connectionState === 'failed' || this.pc.connectionState === 'closed') this.corta(); }); }
  get vivo(): boolean { return !this.cerrado && this.ya?.readyState === 'open' && this.fijo?.readyState === 'open'; }
  private usa(c: RTCDataChannel): void {
    if (c.label === 'ya') this.ya = c; else if (c.label === 'fijo') this.fijo = c; else return c.close();
    c.addEventListener('open', () => { if (this.vivo) this.lista(); }); c.addEventListener('close', () => this.corta());
    c.addEventListener('message', (e) => { if (typeof e.data !== 'string' || e.data.length > TOPE) return; let m: unknown; try { m = JSON.parse(e.data); } catch { return; } this.oye(m); });
  }
  private corta(): void { if (this.cerrado) return; this.cerrado = true; this.pc.close(); this.cae(); }
  /** El que invita. Devuelve el código que va en el enlace. */
  async invita(): Promise<string> { this.usa(this.pc.createDataChannel('ya', { ordered: false, maxRetransmits: 0 })); this.usa(this.pc.createDataChannel('fijo')); await this.pc.setLocalDescription(await this.pc.createOffer()); await reunir(this.pc); return cifrarTexto(this.pc.localDescription!.sdp); }
  /** El invitado: lee la invitación y devuelve el código de respuesta, o null si está rota. */
  async contesta(codigo: string): Promise<string | null> {
    const sdp = await descifrarTexto(codigo); if (!sdp) return null; this.pc.addEventListener('datachannel', (e) => { this.usa(e.channel); if (this.vivo) this.lista(); });
    try { await this.pc.setRemoteDescription({ type: 'offer', sdp }); await this.pc.setLocalDescription(await this.pc.createAnswer()); } catch { return null; } await reunir(this.pc); return cifrarTexto(this.pc.localDescription!.sdp);
  }
  /** El que invitó pega la respuesta. */
  async acepta(codigo: string): Promise<boolean> { const sdp = await descifrarTexto(codigo); if (!sdp) return false; try { await this.pc.setRemoteDescription({ type: 'answer', sdp }); return true; } catch { return false; } }
  manda(c: Canal, m: unknown): void { const k = c === 'ya' ? this.ya : this.fijo; if (k?.readyState === 'open' && (c === 'fijo' || k.bufferedAmount < TOPE)) k.send(JSON.stringify(m)); }
  cierra(): void { this.corta(); }
}
