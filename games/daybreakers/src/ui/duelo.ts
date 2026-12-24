// Lo que se ve de un duelo mientras se juega: cuánto te lleva el rival, medido al llegar a cada sala.
import type { Duelo } from '../duelo.ts';
import type { Partida } from '../sim/partida.ts';
import { icono } from './iconos.ts';
const el = document.querySelector<HTMLElement>('#duelo')!; let d: Duelo | null = null, visto = -1;
export function empezarDuelo(x: Duelo | null): void { d = x; visto = -1; el.hidden = !x; if (x) el.innerHTML = `${icono(`k-${x.reglas.clase}`)}<b></b>`; }
export function actualizarDuelo(g: Partida): void {
  if (!d || g.paso === visto) return; const h = d.hitos[g.paso], b = el.querySelector('b')!; if (visto < 0) { visto = g.paso; b.textContent = 'VS'; return; } visto = g.paso;
  const s = h === undefined || h < 0 ? null : g.t - h; b.textContent = s === null ? '¡ADELANTE!' : `${s > 0 ? '+' : '−'}${Math.abs(s).toFixed(1).replace('.', ',')} s`; el.classList.toggle('bien', s === null || s <= 0); el.classList.remove('late'); void el.offsetWidth; el.classList.add('late');
}
