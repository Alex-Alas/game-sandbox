// La gira en pantalla: un cartel con el gesto, su tecla y para qué sirve. Las teclas se encienden al apretarlas y nada avanza hasta que sale. Las reglas están en sim/gira.ts.
import { nombreTecla, type Mando } from './entrada.ts';
import type { Progreso } from './progreso.ts';
import { Gira, PACIENCIA, pasos, type Paso, type Tecla } from './sim/gira.ts';
import { DT, type Partida, type Sucedido } from './sim/partida.ts';
import type { V3 } from './sim/vec.ts';
import { icono } from './ui/iconos.ts';

/** Acá todavía no se sabe qué es M1. */ const CLARO: Record<string, string> = { Space: 'ESPACIO', Mouse0: 'CLIC', Mouse2: 'CLIC DERECHO', ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', Enter: 'ENTER' };
export interface Ayuda { mando: Mando; progreso: Progreso; guardar: () => void; suena: () => void; colocar: (p: V3, yaw: number) => void; termina: () => void }
export class Guia {
  G: Gira; private el = document.createElement('div'); private a: Ayuda; private pintado = ''; private saltado = false; private teclas: [HTMLElement, Tecla][] = [];
  constructor(p: Partida, a: Ayuda, l: Paso[] = pasos(p.clase.id)) { this.a = a; this.G = new Gira(p, l); this.G.alPasar = (h, n) => { this.paso(h, n); }; this.el.id = 'gira'; document.querySelector('#hud')!.append(this.el); this.pintar(); }
  private paso(h: Paso, n: number): void { if (!this.saltado) { if (h.sabe && !this.a.progreso.aprendido.includes(h.sabe)) { this.a.progreso.aprendido.push(h.sabe); this.a.guardar(); } this.a.suena(); this.el.classList.remove('eso'); void this.el.offsetWidth; this.el.classList.add('eso'); } if (n < 0) this.a.termina(); }
  suceso(s: Sucedido): void { this.G.suceso(s); }
  tick(): void { this.G.tick(DT); }
  /** Se da por hecho a mano. Si lo que sigue está en otra sala, se aparece ahí: nadie queda encerrado por un salto que no le sale. */
  saltear(): void { const G = this.G, v = G.paso; if (!v || (G.t < PACIENCIA && !v.lee)) return; this.saltado = true; G.seguir(); this.saltado = false; const q = G.paso; if (q && q.sala > v.sala && G.g.castillo.tramos[q.sala]) { const o = G.g.castillo.tramos[q.sala].o; this.a.colocar({ x: o.x, y: o.y + 0.05, z: o.z + 3 }, 0); } }
  private pintar(): void {
    const p = this.G.paso; if (!p) return; const tarde = this.G.t > PACIENCIA, k = `${p.id}/${this.G.van}/${tarde}`; if (k === this.pintado) return; this.pintado = k; const T = this.a.progreso.teclas;
    this.el.innerHTML = `<i class="pips">${this.G.pasos.map((_, i) => `<b class="${i < this.G.i ? 'si' : i === this.G.i ? 'va' : ''}"></b>`).join('')}</i><div class="que">${icono(p.icono)}<div><b>${p.que}${p.veces ? ` <u>${this.G.van}/${p.veces}</u>` : ''}</b><p>${p.para}</p></div><span>${p.lee ? '<small>SEGUIR</small>' : ''}${p.teclas.map((t) => `<kbd data-t="${t}">${t === 'raton' ? 'RATÓN' : t === 'tab' ? 'Tab' : CLARO[T[t]] ?? nombreTecla(T[t])}</kbd>`).join('')}</span></div>${tarde ? '<small><kbd>ENTER</kbd> seguir sin esto</small>' : ''}`;
    this.teclas = [...this.el.querySelectorAll<HTMLElement>('.que [data-t]')].map((e) => [e, e.dataset.t as Tecla]);
  }
  cuadro(): void { this.pintar(); for (const [e, t] of this.teclas) { const si = t !== 'raton' && t !== 'tab' && this.a.mando.aprieta(t); if (e.classList.contains('va') !== si) e.classList.toggle('va', si); } }
  cerrar(): void { this.el.remove(); }
}
