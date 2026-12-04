// Entrada de PC y mando (lo táctil está en touch.ts) → la Input de la sim, con el joystick ya girado al mundo.
// Los cuatro botones son ranuras (el verbo lo pone la clase): J o Z = GOLPE/ZARPAZO, K o X = GUARDIA/DESGARRO,
// espacio, L o Shift = DESPEJE/SALTO, E o C = JAQUE/FRENESÍ; WASD/flechas mueven; Esc pausa. Ratón: el cursor apunta
// (también el SALTO y el lanzamiento); clic izquierdo = la primera ranura, derecho = la segunda (mantenido). Mando
// estándar: stick izquierdo mueve, derecho apunta; X, LB/RB/LT, A y B son las cuatro ranuras; Start = pausa.
// Los aprietes quedan anotados hasta que la sim los lee: un toque más corto que un cuadro no se pierde.
import { NO_INPUT, BTNS, type Input, type Btn, type Cls } from './sim/state.ts';
import * as touch from './touch.ts';

const KEYS: Record<Btn, string[]> = {
  atk: ['KeyJ', 'KeyZ'], guard: ['KeyK', 'KeyX'], dodge: ['Space', 'KeyL', 'ShiftLeft', 'ShiftRight'], take: ['KeyE', 'KeyC'],
};
const PAD: Record<Btn, number[]> = { atk: [2], guard: [4, 5, 6], dodge: [0], take: [1] };
export const KEY_HELPS: Record<Cls, string> = {
  alfil: 'WASD mover · J golpe (sobre lo ROTO, derribo) · K guardia (mantener = tiempo lento; soltar justo antes del golpe = parry) · ESPACIO despeje · E jaque · tras el parry: J clavada, K desvío, ESPACIO diagonal · ratón: apuntar, clic izq. golpe, der. guardia',
  caballo: 'WASD mover · J zarpazo · K desgarro (mantener levanta, soltar lanza) · ESPACIO salto · E frenesí · ratón: apuntar (también el salto), clic izq. zarpazo, der. desgarro',
};
export const PAD_HELPS: Record<Cls, string> = {
  alfil: 'Mando: stick izq. mueve, der. apunta; X golpe, LB/RB guardia, A despeje, B jaque; tras el parry: X clavada, LB/RB desvío, A diagonal.',
  caballo: 'Mando: stick izq. mueve, der. apunta; X zarpazo, LB/RB desgarro, A salto, B frenesí.',
};

type View = { stickToWorld(sx: number, sy: number): [number, number], groundAt(px: number, py: number): [number, number] | null };

export class Controls {
  keys = new Set<string>();
  mouse = { x: 0, y: 0, l: false, r: false, used: false };
  tapped: Record<Btn, boolean> = { atk: false, guard: false, dodge: false, take: false };
  padPrev: boolean[] = [];
  startPrev = false;
  ptrFocus: Element | null = null; // el botón que tomó el foco con un clic: sobre él Espacio sigue siendo la tercera ranura
  onPause: () => void = () => {};

  constructor(cv: HTMLElement) {
    addEventListener('keydown', e => {
      const t = e.target as HTMLElement;
      if (e.repeat || t.closest?.('input, #menu')) return;
      // Espacio y Enter sobre un botón con foco lo activan (no son DESPEJE/SALTO), salvo que el foco haya llegado con un
      // clic: así Tab, lectores de pantalla y otras ayudas lo usan, y quien pliega el panel con el ratón no lo pierde.
      // (:focus-visible no sirve acá: la tecla misma lo enciende antes de que llegue el keydown)
      const btn = t.closest?.('button');
      if ((e.code === 'Space' || e.code === 'Enter') && btn && btn !== this.ptrFocus) return;
      if (e.code === 'Escape' || e.code === 'KeyP') { this.onPause(); return; }
      this.keys.add(e.code);
      for (const b of BTNS) if (KEYS[b].includes(e.code)) this.tapped[b] = true, e.preventDefault();
      if (e.code.startsWith('Arrow')) e.preventDefault();
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('pointerdown', e => { this.ptrFocus = (e.target as Element).closest?.('button') ?? null; }, true);
    addEventListener('focusin', e => { if (e.target !== this.ptrFocus) this.ptrFocus = null; });
    addEventListener('blur', () => { this.keys.clear(); this.mouse.l = this.mouse.r = false; touch.clear(); });
    cv.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      this.mouse.used = true;
      if (e.button === 0) this.mouse.l = true, this.tapped.atk = true;
      if (e.button === 2) this.mouse.r = true, this.tapped.guard = true;
    });
    addEventListener('pointerup', e => { if (e.pointerType === 'mouse') { if (e.button === 0) this.mouse.l = false; if (e.button === 2) this.mouse.r = false; } });
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') this.mouse.x = e.clientX, this.mouse.y = e.clientY, this.mouse.used = true; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    touch.bind(cv);
  }

  private pad(): Gamepad | null {
    for (const g of navigator.getGamepads?.() ?? []) if (g && g.mapping === 'standard') return g;
    return null;
  }

  // Start del mando: cada cuadro del cliente, también en pausa (si no, Start pausa pero no reanuda)
  pollPause() {
    const on = !!this.pad()?.buttons[9]?.pressed;
    if (on && !this.startPrev) this.onPause();
    this.startPrev = on;
  }
  // Al volver a jugar: lo apretado en los menús no cuenta, y lo que sigue apretado en el mando no es un apretón nuevo
  reset() {
    for (const b of BTNS) this.tapped[b] = touch.tapped[b] = false;
    this.padPrev = this.pad()?.buttons.map(b => b.pressed) ?? [];
  }

  // Una lectura por paso de la sim
  read(view: View, hero: { x: number, y: number }): Input {
    const k = this.keys, inp: Input = { ...NO_INPUT };
    let sx = (+k.has('KeyD') + +k.has('ArrowRight')) - (+k.has('KeyA') + +k.has('ArrowLeft'));
    let sy = (+k.has('KeyW') + +k.has('ArrowUp')) - (+k.has('KeyS') + +k.has('ArrowDown'));
    const [tx, ty] = touch.stick();
    if (tx || ty) sx = tx, sy = ty;
    const g = this.pad();
    let padAim: [number, number] | null = null;
    if (g) {
      const dz = (v: number) => Math.abs(v) < 0.18 ? 0 : v;
      const lx = dz(g.axes[0]), ly = dz(g.axes[1]), rx = dz(g.axes[2] ?? 0), ry = dz(g.axes[3] ?? 0);
      if (lx || ly) sx = lx, sy = -ly;
      if (rx || ry) padAim = view.stickToWorld(rx, -ry);
      const btn = (i: number) => !!g.buttons[i]?.pressed;
      for (const b of BTNS) {
        const on = PAD[b].some(btn), was = PAD[b].some(i => this.padPrev[i]);
        if (on && !was) this.tapped[b] = true;
      }
      this.padPrev = g.buttons.map(b => b.pressed);
      if (lx || ly || rx || ry) this.mouse.used = false;
    }
    if (sx || sy) [inp.mx, inp.my] = view.stickToWorld(sx, sy);
    if (padAim) [inp.ax, inp.ay] = padAim;
    else if (this.mouse.used && !touch.visible()) {
      const q = view.groundAt(this.mouse.x, this.mouse.y);
      if (q) [inp.ax, inp.ay] = [q[0] - hero.x, q[1] - hero.y];
    }
    for (const b of BTNS) {
      const lvl = KEYS[b].some(c => k.has(c)) || touch.held(b) || (b === 'atk' && this.mouse.l) || (b === 'guard' && this.mouse.r)
        || (!!g && PAD[b].some(i => !!g.buttons[i]?.pressed));
      inp[b] = lvl || this.tapped[b] || touch.tapped[b];
      this.tapped[b] = touch.tapped[b] = false;
    }
    return inp;
  }
}
