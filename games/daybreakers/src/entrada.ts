// Teclado y ratón a la Entrada que entiende la simulación. Las teclas las pone el progreso y se cambian desde las opciones.
import { TECLAS, type Accion } from './progreso.ts';
import { N } from './sim/numeros.ts';
import { quieto, type Entrada } from './sim/jugador.ts';

/** Segundas teclas que siempre valen, mientras nadie las haya usado para otra cosa. */
const TAMBIEN: Record<string, Accion> = { ArrowUp: 'adelante', ArrowDown: 'atras', ArrowLeft: 'izquierda', ArrowRight: 'derecha', KeyC: 'slide', ShiftLeft: 'slide', ControlRight: 'slide', Mouse1: 'patada', Mouse3: 'impulso', Mouse4: 'patada' };
const NOMBRES: Record<string, string> = { Space: '⎵', ShiftLeft: '⇧', ShiftRight: '⇧', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', Mouse0: 'M1', Mouse2: 'M2', Mouse1: 'M3', Mouse3: 'M4', Mouse4: 'M5', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', AltLeft: 'Alt', CapsLock: '⇪', Enter: '⏎' };
export const nombreTecla = (c: string): string => NOMBRES[c] ?? c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'N');
export class Mando {
  yaw = 0; pitch = 0; activo = false; /** Se está escribiendo: el ratón sigue anclado, pero ni él ni las teclas mueven nada. */ mudo = false; /** Pantalla completa y teclado capturado, para que Ctrl+W no cierre la pestaña. */ bloqueo = true; private ancla = false; sensibilidad = 1; invertir = false; teclas: Record<Accion, string> = { ...TECLAS }; private mapa = new Map<string, Accion>(); private abajo = new Set<Accion>(); private tocado = new Set<Accion>(); private el: HTMLElement; alSoltar: () => void = () => {};
  /** Con el ratón tomado y un menú abierto, el movimiento va acá en vez de a la cámara. */ alMover: ((dx: number, dy: number) => void) | null = null;
  constructor(el: HTMLElement) {
    this.el = el; this.poner(this.teclas); const da = (a: Accion): void => { this.abajo.add(a); this.tocado.add(a); };
    addEventListener('keydown', (e) => { const a = this.mapa.get(e.code); if ((this.activo || (this.bloqueo && e.code === 'KeyW')) && (e.ctrlKey || e.metaKey)) e.preventDefault(); /* recargar, guardar, buscar, marcadores: jugando no existen */ if (!this.activo || this.mudo || this.alMover || !a) return; e.preventDefault(); if (!e.repeat) da(a); }); addEventListener('keyup', (e) => { const a = this.mapa.get(e.code); if (a) this.abajo.delete(a); });
    addEventListener('mousedown', (e) => { const a = this.mapa.get(`Mouse${e.button}`); if (this.activo && !this.mudo && !this.alMover && a) { e.preventDefault(); da(a); } }); addEventListener('mouseup', (e) => { const a = this.mapa.get(`Mouse${e.button}`); if (a) this.abajo.delete(a); }); addEventListener('contextmenu', (e) => { e.preventDefault(); });
    addEventListener('mousemove', (e) => { if (!this.activo || this.mudo || document.pointerLockElement !== el || Math.abs(e.movementX) > 500 || Math.abs(e.movementY) > 500) return; const m = Math.hypot(e.movementX, e.movementY), brinco = m > 90 && m > this.ritmo * 7 + 60 && !this.brinco; this.brinco = brinco; if (brinco) return; this.ritmo += (Math.min(m, 220) - this.ritmo) * 0.25; if (this.alMover) { this.alMover(e.movementX, e.movementY); return; } const s = N.camara.sensibilidad * this.sensibilidad; this.yaw -= e.movementX * s; this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch - e.movementY * s * (this.invertir ? -1 : 1))); });
    addEventListener('wheel', (e) => { if (this.activo && e.ctrlKey) e.preventDefault(); }, { passive: false });
    addEventListener('blur', () => { this.abajo.clear(); }); document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) return; if (this.ancla) { this.ancla = false; if (this.activo) this.pedir(); return; } if (this.activo) this.alSoltar(); });
    document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) this.capturar(); if (this.activo && this.tomado) setTimeout(() => { if (this.activo && this.tomado) { this.ancla = true; document.exitPointerLock(); } }, 120); }); // al cambiar de tamaño, el navegador deja el ratón anclado a la ventana vieja y se escapa al otro monitor: se vuelve a anclar
  }
  poner(t: Record<Accion, string>): void { this.teclas = t; this.mapa = new Map(Object.entries(TAMBIEN)); for (const [a, c] of Object.entries(t)) this.mapa.set(c, a as Accion); }
  get tomado(): boolean { return document.pointerLockElement === this.el; }
  /** Si se está apretando Ctrl para jugar. */ get conCtrl(): boolean { return this.abajo.has('slide') && Object.entries(this.teclas).some(([a, c]) => a === 'slide' && c.startsWith('Control')); }
  /** Para escribir: el ratón no se suelta, así no se escapa a otro monitor. */
  callar(): void { this.limpiar(); this.mudo = true; }
  limpiar(): void { this.abajo.clear(); this.tocado.clear(); }
  tomar(): void { this.activo = true; this.mudo = false; this.alMover = null; this.limpiar(); if (!this.tomado) this.pedir(); this.cuidar(); /* el ratón primero: la pantalla completa gasta el permiso del clic */ }
  /** Ctrl+W cierra la pestaña y la página no puede impedirlo, salvo en pantalla completa y con el teclado capturado. Con Escape también capturado, pausar no saca de la pantalla completa. */
  cuidar(): void { if (!this.bloqueo || !document.fullscreenEnabled) return; if (document.fullscreenElement) this.capturar(); else void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); }
  /** Deja de cuidar el atajo: el teclado y la ventana vuelven a ser del navegador. */
  descuidar(): void { this.teclado?.unlock?.(); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); }
  private get teclado(): { lock?: (c: string[]) => Promise<void>; unlock?: () => void } | undefined { return (navigator as { keyboard?: { lock?: (c: string[]) => Promise<void>; unlock?: () => void } }).keyboard; }
  /** Alt, Tab y la tecla de Windows quedan libres: siempre se puede salir del juego. */
  private capturar(): void { void this.teclado?.lock?.(['Escape', 'Space', 'ShiftLeft', 'ControlLeft', 'ControlRight', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((c) => `Key${c}`), ...'0123456789'.split('').map((c) => `Digit${c}`)]).catch(() => {}); }
  /** Sin la aceleración del sistema el ratón no pega saltos; si el navegador no sabe, se pide como siempre. */
  private pedir(): void { const comun = (): void => { void Promise.resolve(this.el.requestPointerLock()).catch(() => {}); }; try { const r = this.el.requestPointerLock({ unadjustedMovement: true }) as Promise<void> | undefined; if (r) r.catch((e: DOMException) => { if (e.name === 'NotSupportedError') comun(); }); } catch { comun(); } }
  /** Cuánto viene moviéndose el ratón por suceso: un salto suelto, muy por encima, es del navegador y no de la mano. */ private ritmo = 0; private brinco = false;
  soltar(): void { this.activo = false; this.mudo = false; this.alMover = null; this.abajo.clear(); if (document.pointerLockElement) document.exitPointerLock(); }
  /** La entrada de este paso. Un toque más corto que un cuadro igual cuenta una vez. */
  leer(): Entrada { const e = quieto(), on = (k: Accion): boolean => this.abajo.has(k) || this.tocado.has(k); e.mz = Number(on('adelante')) - Number(on('atras')); e.mx = Number(on('derecha')) - Number(on('izquierda')); for (const b of ['salto', 'slide', 'fuego', 'alt', 'especial', 'impulso', 'patada', 'final', 'prestado'] as const) e[b] = on(b); e.yaw = this.yaw; e.pitch = this.pitch; this.tocado.clear(); return e; }
}
