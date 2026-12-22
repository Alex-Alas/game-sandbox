// Teclado y ratón a la Entrada que entiende la simulación. El mapa de teclas es un dato, listo para un menú de controles.
import { N } from './sim/numeros.ts';
import { quieto, type Boton, type Entrada } from './sim/jugador.ts';

/** Se evita Ctrl a propósito: Ctrl+W cierra la pestaña. */
export const TECLAS: Record<string, Boton | 'adelante' | 'atras' | 'izquierda' | 'derecha'> = { KeyW: 'adelante', KeyS: 'atras', KeyA: 'izquierda', KeyD: 'derecha', ArrowUp: 'adelante', ArrowDown: 'atras', ArrowLeft: 'izquierda', ArrowRight: 'derecha', Space: 'salto', ShiftLeft: 'slide', KeyC: 'slide', KeyQ: 'impulso', KeyE: 'especial', KeyF: 'final', Mouse0: 'fuego', Mouse2: 'alt', Mouse3: 'impulso', Mouse4: 'impulso' };
export class Mando {
  yaw = 0; pitch = 0; activo = false; private abajo = new Set<string>(); private tocado = new Set<string>(); private el: HTMLElement; alSoltar: () => void = () => {};
  constructor(el: HTMLElement) {
    this.el = el; const da = (k: string): void => { this.abajo.add(TECLAS[k]); this.tocado.add(TECLAS[k]); }, suelta = (k: string): void => { this.abajo.delete(TECLAS[k]); };
    addEventListener('keydown', (e) => { if (!this.activo || !TECLAS[e.code]) return; e.preventDefault(); if (!e.repeat) da(e.code); }); addEventListener('keyup', (e) => { if (TECLAS[e.code]) suelta(e.code); });
    addEventListener('mousedown', (e) => { const k = `Mouse${e.button}`; if (this.activo && TECLAS[k]) { e.preventDefault(); da(k); } }); addEventListener('mouseup', (e) => { const k = `Mouse${e.button}`; if (TECLAS[k]) suelta(k); }); addEventListener('contextmenu', (e) => { e.preventDefault(); });
    addEventListener('mousemove', (e) => { if (!this.activo || document.pointerLockElement !== el || Math.abs(e.movementX) > 500 || Math.abs(e.movementY) > 500) return; this.yaw -= e.movementX * N.camara.sensibilidad; this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch - e.movementY * N.camara.sensibilidad)); });
    addEventListener('blur', () => { this.abajo.clear(); }); document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && this.activo) this.alSoltar(); });
  }
  tomar(): void { this.activo = true; this.abajo.clear(); this.tocado.clear(); void Promise.resolve(this.el.requestPointerLock()).catch(() => {}); }
  soltar(): void { this.activo = false; this.abajo.clear(); if (document.pointerLockElement) document.exitPointerLock(); }
  /** La entrada de este paso. Un toque más corto que un cuadro igual cuenta una vez. */
  leer(): Entrada { const e = quieto(), on = (k: string): boolean => this.abajo.has(k) || this.tocado.has(k); e.mz = Number(on('adelante')) - Number(on('atras')); e.mx = Number(on('derecha')) - Number(on('izquierda')); for (const b of ['salto', 'slide', 'fuego', 'alt', 'especial', 'impulso', 'final'] as const) e[b] = on(b); e.yaw = this.yaw; e.pitch = this.pitch; this.tocado.clear(); return e; }
}
