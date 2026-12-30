// La ficha de un reino: la primera vez que se entra todo se detiene y se cuenta, en pocas palabras, qué cambia ahí y qué hace el útil prestado.
// Nada de esto se lee peleando: mientras la ficha está, la simulación no corre.
import { MUNDO, UTILES } from '../historia.ts';
import { ESTAMPA } from '../render/estampa.ts';
import type { LienzoId } from '../sim/lienzos.ts';
import { icono } from './iconos.ts';
import { recortes } from './recortes.ts';

/** Lo que cambia en un reino, un renglón por regla. */ export const reglasDe = (l: LienzoId): string[] => MUNDO[l].regla.split(' · ').map((t) => t[0].toUpperCase() + t.slice(1));
const util = (l: LienzoId, tecla: string): string => (l === 'alba' ? '' : `<div class="util">${icono(`p-${l}`)}<p><b>${UTILES[l].nombre}</b><kbd>${tecla}</kbd><span>${UTILES[l].texto}</span></p></div>`);
/** Lo mismo, chico, para releerlo en la pausa. */ export const resumenReino = (l: LienzoId, tecla: string): string => (l === 'alba' ? '' : `<div class="aca"><h3>${MUNDO[l].nombre}</h3><p>${MUNDO[l].regla}</p>${util(l, tecla)}</div>`);
/** Lo mínimo que queda a la vista: un clic que ya venía en camino no la cierra sin leer. */ const MINIMO = 650;
export class Ficha {
  private el: HTMLElement; private desde = 0; abierta: LienzoId | null = null; alCerrar: () => void = () => {};
  constructor(el: HTMLElement) { this.el = el; }
  abrir(l: LienzoId, tecla: string): void {
    this.abierta = l; this.desde = performance.now(); const [a, b] = ESTAMPA[l].portal.map((h) => `#${h.toString(16).padStart(6, '0')}`), m = MUNDO[l]; this.el.style.setProperty('--m0', a); this.el.style.setProperty('--m1', b); this.el.dataset.mundo = l;
    this.el.innerHTML = `<section role="dialog" aria-label="${m.nombre}"><small>REINO NUEVO</small><h2>${recortes(m.nombre)}</h2><q>${m.decreto}</q><cite>${m.tirano}</cite><h3>ACÁ CAMBIA</h3><ul>${reglasDe(l).map((t) => `<li>${t}</li>`).join('')}</ul><h3>ÚTIL PRESTADO</h3>${util(l, tecla)}<em><b>CLIC</b> O <kbd>ESPACIO</kbd> PARA ENTRAR</em></section>`; this.el.hidden = false;
  }
  /** Con un menú encima se esconde, pero sigue pendiente. */ ver(si: boolean): void { const o = !si || !this.abierta; if (this.el.hidden !== o) this.el.hidden = o; }
  /** Quien juega quiso seguir. Devuelve si había algo que cerrar. */
  toca(): boolean { if (!this.abierta || this.el.hidden) return false; if (performance.now() - this.desde >= MINIMO) { this.quitar(); this.alCerrar(); } return true; }
  quitar(): void { this.abierta = null; this.el.hidden = true; this.el.innerHTML = ''; }
}
