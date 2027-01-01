// De a dos: dónde anda el otro y qué está señalando. Vive encima del HUD y no sabe nada de la red.
import type { ClaseId } from '../sim/clases.ts';
import type { V3 } from '../sim/vec.ts';
import { OFICIO } from '../historia.ts';
import { hayIcono, icono } from './iconos.ts';

type Ve = (p: V3) => { x: number; y: number; z: number };
interface Marca { el: HTMLElement; p: V3; t: number }
const DURA = 6;
const FOTO = Object.fromEntries(Object.entries(import.meta.glob<string>('./portada/banda-*.webp', { eager: true, import: 'default', query: '?url' })).map(([k, v]) => [k.slice(16, -5), v]));
/** Cuánto dura el cuadro que avisa el definitivo de la otra persona: lo mismo que la animación `corte-va` de punk.css. */ export const CUADRO = 1500;
export class PanelPareja {
  private raiz = document.createElement('div'); private el: HTMLElement | null = null; private marcas: Marca[] = []; private grita = 9;
  constructor(hud: HTMLElement) { this.raiz.id = 'pareja'; hud.append(this.raiz); }
  empezar(clase: ClaseId): void { this.quitar(); this.foto = new Image(); this.foto.src = FOTO[clase]; void this.foto.decode().catch(() => {}); this.el = this.nuevo('el', `${icono(`k-${clase}`)}<b></b>`); }
  /** El cuadro de cómic que cruza la pantalla cuando la otra persona usa su definitivo. El juego sigue: no tapa la mira ni recibe clics. */
  private cuadro: HTMLElement | null = null; private reloj = 0;
  corte(clase: ClaseId): void { clearTimeout(this.reloj); this.cuadro?.remove(); const e = document.createElement('div'); e.className = `corte-de c-${clase}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = `<i class="sombra"></i><i class="papel"><u class="rayas"></u><img src="${FOTO[clase]}" alt=""></i><b>${OFICIO[clase].nombre}</b>`; document.querySelector('#hud')!.append(e); this.cuadro = e; this.reloj = window.setTimeout(() => { e.remove(); if (this.cuadro === e) this.cuadro = null; }, CUADRO); }
  /** La foto se descomprime antes de hacer falta. */ private foto: HTMLImageElement | null = null;
  quitar(): void { clearTimeout(this.reloj); this.cuadro?.remove(); this.cuadro = null; this.raiz.innerHTML = ''; this.el = null; this.marcas = []; }
  private nuevo(cls: string, html: string): HTMLElement { const e = document.createElement('div'); e.className = cls; e.innerHTML = `<i></i>${html}`; this.raiz.append(e); return e; }
  /** `mia`: la puse yo. Una marca nueva de alguien borra la anterior suya. */
  senal(p: V3, k: string, clase: ClaseId, mia: boolean): void { const c = mia ? 'senal mia' : 'senal'; for (const m of this.marcas) if (m.el.className === c) m.t = DURA; const caza = hayIcono(`e-${k}`); this.marcas.push({ el: this.nuevo(c, icono(caza ? `e-${k}` : `k-${clase}`)), p, t: 0 }); }
  saludo(): void { this.grita = 0; }
  actualizar(dt: number, ojo: V3, el: V3, ve: Ve): void {
    if (!this.el) return; this.grita += dt; const d = Math.hypot(el.x - ojo.x, el.y - ojo.y, el.z - ojo.z), dentro = this.poner(this.el, { x: el.x, y: el.y + 2.35, z: el.z }, ve), k = this.grita < 1.6 ? 1.3 + 0.25 * Math.abs(Math.sin(this.grita * 9)) : 1;
    this.el.querySelector('b')!.textContent = d > 12 ? `${Math.round(d)} m` : ''; this.el.style.opacity = String(dentro && d < 9 && this.grita > 1.6 ? 0 : dentro ? 0.8 : 1); this.el.style.setProperty('--e', k.toFixed(2)); this.el.classList.toggle('grita', this.grita < 1.6);
    this.marcas = this.marcas.filter((m) => { m.t += dt; if (m.t >= DURA) { m.el.remove(); return false; } this.poner(m.el, m.p, ve); m.el.style.opacity = String(Math.min(1, (DURA - m.t) * 2)); m.el.style.setProperty('--e', (1 + 0.9 * Math.max(0, 1 - m.t * 4)).toFixed(2)); return true; });
  }
  /** Lo pone sobre su punto, o contra el borde con una flecha si no se ve. Devuelve si quedó a la vista. */
  private poner(e: HTMLElement, p: V3, ve: Ve): boolean {
    const v = ve(p), atras = v.z > 1; let x = atras ? -v.x : v.x, y = atras ? -v.y : v.y; const dentro = !atras && Math.abs(x) < 0.9 && y < 0.6 && y > -0.62; if (!dentro) { const q = 1 / Math.max(Math.abs(x) / 0.9, Math.abs(y) / (y > 0 ? 0.56 : 0.62), 1e-3); x *= q; y *= q; }
    e.style.left = `${((x + 1) * 50).toFixed(2)}%`; e.style.top = `${((1 - y) * 50).toFixed(2)}%`; e.classList.toggle('fuera', !dentro); if (!dentro) e.style.setProperty('--a', `${Math.atan2(-y, x)}rad`); return dentro;
  }
}
