// Los anuncios de la demo. Solo entre una subida y la siguiente, nunca jugando, y apagados mientras no se compile con un proveedor (ANUNCIOS=h5:ca-pub-…).
// Si el anuncio no llega, tarda o lo bloquean, el juego sigue: nadie espera por él.
import { DEMO } from './edicion.ts';

declare const __ANUNCIOS__: string | undefined;
export interface Proveedor { /** Pide un corte. Llama a `abre` si de verdad muestra algo y a `fin` cuando terminó o no había nada. */ corte(abre: () => void, fin: () => void): void }
export const PACIENCIA = 1500, CADA = 180000;
export class Anuncios {
  private p: Proveedor | null; private ultimo: number; private reloj: () => number; private ocupado = false;
  /** El primer corte también espera: quien recién llega juega sin interrupciones. */
  constructor(p: Proveedor | null, reloj: () => number = () => performance.now()) { this.p = p; this.reloj = reloj; this.ultimo = reloj(); }
  /** Si ahora tocaría uno. */ get toca(): boolean { return !!this.p && !this.ocupado && this.reloj() - this.ultimo >= CADA; }
  /** Se resuelve siempre, haya anuncio o no. */
  entre(): Promise<void> {
    if (!this.toca) return Promise.resolve(); this.ocupado = true;
    return new Promise((listo) => {
      let ya = false; const fin = (): void => { if (ya) return; ya = true; clearTimeout(t); this.ocupado = false; listo(); }, t = setTimeout(fin, PACIENCIA);
      try { this.p!.corte(() => { clearTimeout(t); this.ultimo = this.reloj(); }, fin); } catch { fin(); }
    });
  }
}
/** Google H5 Games Ads. Falta probarlo con una cuenta aprobada. */
function h5(cliente: string): Proveedor {
  const w = window as unknown as { adsbygoogle?: unknown[] }, cola = (w.adsbygoogle ??= []), s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${cliente}`; document.head.append(s); cola.push({ preloadAdBreaks: 'on', sound: 'on' });
  return { corte: (abre, fin) => { cola.push({ type: 'next', name: 'entre-subidas', beforeAd: abre, adBreakDone: fin }); } };
}
export function anunciante(demo = DEMO, clave = typeof __ANUNCIOS__ === 'undefined' ? '' : __ANUNCIOS__): Proveedor | null { const m = /^h5:(ca-pub-\d{10,20})$/.exec(clave); return demo && m ? h5(m[1]) : null; }
