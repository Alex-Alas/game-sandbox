// En grupo: dónde anda cada quien, cuánto tiempo le queda, a quién hay que levantar y qué están señalando. Vive encima del HUD y no sabe nada de la red.
import type { ClaseId } from '../sim/clases.ts';
import type { V3 } from '../sim/vec.ts';
import { OFICIO } from '../historia.ts';
import { hayIcono, icono } from './iconos.ts';

type Ve = (p: V3) => { x: number; y: number; z: number };
interface Marca { el: HTMLElement; p: V3; t: number }
/** Lo que hay que saber de cada persona para marcarla. */ export interface Alguien { id: number; clase: ClaseId; p: V3; reloj: number; caido: boolean; /** Cuánto falta para levantarla. */ roce: number }
const DURA = 6, minutos = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const escribe = (e: Element, t: string): void => { if (e.textContent !== t) e.textContent = t; };
const FOTO = Object.fromEntries(Object.entries(import.meta.glob<string>('./portada/banda-*.webp', { eager: true, import: 'default', query: '?url' })).map(([k, v]) => [k.slice(16, -5), v]));
/** Cuánto dura el cuadro que avisa el definitivo de la otra persona: lo mismo que la animación `corte-va` de punk.css. */ export const CUADRO = 1500;
export class PanelPareja {
  private raiz = document.createElement('div'); private lista = document.createElement('div'); private gente = new Map<number, { el: HTMLElement; fila: HTMLElement; clase: ClaseId; grita: number }>(); private marcas: Marca[] = [];
  constructor(hud: HTMLElement) { this.raiz.id = 'pareja'; this.lista.id = 'grupo'; hud.append(this.raiz, this.lista); }
  /** El cuadro de cómic que cruza la pantalla cuando otra persona usa su definitivo. El juego sigue: no tapa la mira ni recibe clics. */
  private cuadro: HTMLElement | null = null; private reloj = 0;
  corte(clase: ClaseId): void { clearTimeout(this.reloj); this.cuadro?.remove(); const e = document.createElement('div'); e.className = `corte-de c-${clase}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = `<i class="sombra"></i><i class="papel"><u class="rayas"></u><img src="${FOTO[clase]}" alt=""></i><b>${OFICIO[clase].nombre}</b>`; document.querySelector('#hud')!.append(e); this.cuadro = e; this.reloj = window.setTimeout(() => { e.remove(); if (this.cuadro === e) this.cuadro = null; }, CUADRO); }
  /** Las fotos se descomprimen antes de hacer falta. */ private fotos = new Map<ClaseId, HTMLImageElement>();
  private preparar(clase: ClaseId): void { if (this.fotos.has(clase)) return; const f = new Image(); f.src = FOTO[clase]; this.fotos.set(clase, f); void f.decode().catch(() => {}); }
  quitar(): void { clearTimeout(this.reloj); this.cuadro?.remove(); this.cuadro = null; this.raiz.innerHTML = this.lista.innerHTML = ''; this.gente.clear(); this.marcas = []; }
  private nuevo(cls: string, html: string): HTMLElement { const e = document.createElement('div'); e.className = cls; e.innerHTML = `<i></i>${html}`; this.raiz.append(e); return e; }
  /** `de`: quién la puso, -1 si fui yo. Una marca nueva de alguien borra la anterior suya. */
  senal(p: V3, k: string, clase: ClaseId, de: number): void { const c = de < 0 ? 'senal mia' : 'senal', d = String(de); for (const m of this.marcas) if (m.el.dataset.de === d) m.t = DURA; const caza = hayIcono(`e-${k}`), el = this.nuevo(c, icono(caza ? `e-${k}` : `k-${clase}`)); el.dataset.de = d; this.marcas.push({ el, p, t: 0 }); }
  saludo(de: number): void { const q = this.gente.get(de); if (q) q.grita = 0; }
  /** `relojes`: en el laboratorio nadie lleva la cuenta. */
  actualizar(dt: number, ojo: V3, gente: readonly Alguien[], ve: Ve, relojes = true): void {
    for (const [id, q] of this.gente) if (!gente.some((a) => a.id === id && a.clase === q.clase)) { q.el.remove(); q.fila.remove(); this.gente.delete(id); }
    for (const a of gente) {
      let q = this.gente.get(a.id); if (!q) { this.preparar(a.clase); const fila = document.createElement('div'); fila.innerHTML = `${icono(`k-${a.clase}`)}<b></b>`; this.lista.append(fila); q = { el: this.nuevo('el', `<svg class="aro" viewBox="-50 -50 100 100"><circle r="44"/><circle class="va" r="44" pathLength="1"/></svg>${icono(`k-${a.clase}`)}<b></b>`), fila, clase: a.clase, grita: 9 }; this.gente.set(a.id, q); }
      q.grita += dt; const d = Math.hypot(a.p.x - ojo.x, a.p.y - ojo.y, a.p.z - ojo.z), dentro = this.poner(q.el, { x: a.p.x, y: a.p.y + (a.caido ? 1.5 : 2.35), z: a.p.z }, ve), late = q.grita < 1.6, e = a.caido ? 1.15 : late ? 1.3 + 0.25 * Math.abs(Math.sin(q.grita * 9)) : 1;
      escribe(q.el.querySelector('b')!, a.caido ? (a.roce > 0 ? 'LEVANTANDO…' : `LEVANTAR · ${Math.round(d)} m`) : d > 12 ? `${Math.round(d)} m` : ''); const o = a.caido || late || !dentro ? '1' : d < 9 ? '0' : '.8'; if (q.el.style.opacity !== o) q.el.style.opacity = o; q.el.style.setProperty('--e', e.toFixed(2)); q.el.style.setProperty('--roce', a.roce.toFixed(2)); q.el.classList.toggle('grita', late); q.el.classList.toggle('caido', a.caido);
      escribe(q.fila.querySelector('b')!, a.caido ? 'EN EL PISO' : relojes ? minutos(a.reloj) : ''); q.fila.classList.toggle('caido', a.caido); q.fila.classList.toggle('poco', relojes && !a.caido && a.reloj < 15);
    }
    this.marcas = this.marcas.filter((m) => { m.t += dt; if (m.t >= DURA) { m.el.remove(); return false; } this.poner(m.el, m.p, ve); m.el.style.opacity = String(Math.min(1, (DURA - m.t) * 2)); m.el.style.setProperty('--e', (1 + 0.9 * Math.max(0, 1 - m.t * 4)).toFixed(2)); return true; });
  }
  /** Lo pone sobre su punto, o contra el borde con una flecha si no se ve. Devuelve si quedó a la vista. */
  private poner(e: HTMLElement, p: V3, ve: Ve): boolean {
    const v = ve(p), atras = v.z > 1; let x = atras ? -v.x : v.x, y = atras ? -v.y : v.y; const dentro = !atras && Math.abs(x) < 0.9 && y < 0.6 && y > -0.62; if (!dentro) { const q = 1 / Math.max(Math.abs(x) / 0.9, Math.abs(y) / (y > 0 ? 0.56 : 0.62), 1e-3); x *= q; y *= q; }
    e.style.left = `${((x + 1) * 50).toFixed(2)}%`; e.style.top = `${((1 - y) * 50).toFixed(2)}%`; e.classList.toggle('fuera', !dentro); if (!dentro) e.style.setProperty('--a', `${Math.atan2(-y, x)}rad`); return dentro;
  }
}
