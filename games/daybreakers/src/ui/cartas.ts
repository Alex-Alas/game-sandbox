// Las mejoras son recortes: papel negro, la foto de la cosa sobre una mancha de imprenta, el nombre en letras sueltas y la nota a máquina. La mancha dice la rareza; la elegida pasa a papel rojo.
import type { Partida } from '../sim/partida.ts';
import { mejora, type Oferta } from '../sim/mejoras.ts';
import { icono } from './iconos.ts';
import { recortes } from './recortes.ts';

const RAREZA = ['BOCETO', 'A TINTA', 'A TODO COLOR', 'OBRA MAESTRA'];
/** Si el texto empieza con una cifra, va grande. */
const cifra = (t: string): string => { const m = /^([+−-]?\d+(?:[.,]\d+)?(?:\s?%)?)\s+(.*)$/.exec(t); return m ? `<b>${m[1].replace(' ', ' ')}</b>${m[2]}` : t; };

export function carta(q: Oferta['ops'][number], i: number, g: Partida): string {
  const m = mejora(q.id), n = g.mejoras.n(q.id), caro = q.costo > 0 && g.reloj < q.costo + 5;
  const muescas = Array.from({ length: m.max }, (_, k) => `<i class="${k < n ? 'ya' : k === n ? 'va' : ''}"></i>`).join('');
  return `<button class="mej r${m.r}${caro ? ' no' : ''}" data-i="${i}" style="--i:${i}"><span class="pieza"><span class="mancha"></span><span class="figura">${icono(m.id)}</span><small${m.nombre.length > 13 ? ' class="larga"' : ''} title="${RAREZA[m.r]}">${recortes(m.nombre)}</small>
<span class="dice">${m.de ? `<span class="junta">${icono(m.de[0])}<i>+</i>${icono(m.de[1])}</span>` : ''}<span class="texto">${cifra(m.texto)}</span>${m.contra ? `<span class="contra">${m.contra}</span>` : ''}</span><span class="muescas">${muescas}</span></span><span class="rareza">${RAREZA[m.r]}</span><kbd>${i + 1}</kbd>${q.costo ? `<em>${icono('reloj')}−${q.costo}</em>` : ''}</button>`;
}
/** Lo elegido se arranca hacia arriba y lo demás se cae. Se dibuja aparte para no frenar el juego. */
export function soltar(cartas: HTMLElement[], elegida: number): void {
  const capa = document.createElement('div'); capa.id = 'sueltas'; let faltan = cartas.length; capa.addEventListener('animationend', (e) => { if ((e.target as HTMLElement).parentElement === capa && --faltan <= 0) capa.remove(); }); // se va cuando terminó de caer la última, no por reloj: si no, desaparecen en el aire
  for (const c of cartas) { const r = c.getBoundingClientRect(), o = c.cloneNode(true) as HTMLElement; o.style.cssText = `left:${c.offsetWidth ? r.left + (r.width - c.offsetWidth) / 2 : r.left}px;top:${r.top + (r.height - c.offsetHeight) / 2}px;width:${c.offsetWidth}px;height:${c.offsetHeight}px;--i:${c.dataset.i}`; o.classList.remove('sobre'); o.classList.add(Number(c.dataset.i) === elegida ? 'tomada' : 'cae'); o.removeAttribute('data-i'); o.tabIndex = -1; capa.append(o); }
  document.getElementById('sueltas')?.remove(); document.body.append(capa); setTimeout(() => { capa.remove(); }, 2500);
}
/** Inclina la placa hacia el cursor; sin placa debajo, todas vuelven a colgar derechas. */
export function inclinar(todas: Iterable<HTMLElement>, sobre: Element | null, x: number, y: number): void {
  for (const c of todas) { let a = 0, b = 0; if (c === sobre) { const r = c.getBoundingClientRect(); a = (x - r.left) / r.width - 0.5; b = (y - r.top) / r.height - 0.5; } c.style.setProperty('--ry', `${(a * 22).toFixed(1)}deg`); c.style.setProperty('--rx', `${(b * -16).toFixed(1)}deg`); c.style.setProperty('--lx', `${(a * 100 + 50).toFixed(0)}%`); c.style.setProperty('--ly', `${(b * 100 + 50).toFixed(0)}%`); }
}
