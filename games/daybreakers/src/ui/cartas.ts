// Las mejoras son recortes: papel negro, la foto de la cosa sobre una mancha de imprenta, el nombre en letras sueltas y la nota a máquina. La mancha dice la rareza; la elegida pasa a papel rojo.
import type { Partida } from '../sim/partida.ts';
import { mejora, type Oferta } from '../sim/mejoras.ts';
import { icono } from './iconos.ts';
import { recortes } from './recortes.ts';

const RAREZA = ['BOCETO', 'A TINTA', 'A TODO COLOR', 'OBRA MAESTRA'];
/** Si el texto empieza con una cifra, va grande. */
const cifra = (t: string): string => { const m = /^([+−-]?\d+(?:[.,]\d+)?(?:\s?%)?)\s+(.*)$/.exec(t); return m ? `<b>${m[1].replace(' ', ' ')}</b>${m[2]}` : t; };

export function carta(q: Oferta['ops'][number], i: number, g: Partida): string {
  const m = mejora(q.id), n = g.mejoras.n(q.id), graba = g.oferta?.motivo === 'grabado', caro = q.costo > 0 && (graba ? g.planchas < q.costo : g.reloj < q.costo + 5);
  const muescas = Array.from({ length: Math.min(12, m.max > 12 ? n + 1 : m.max) }, (_, k) => `<i class="${k < n ? 'ya' : k === n ? 'va' : ''}"></i>`).join('');
  return `<button class="mej r${m.r}${caro ? ' no' : ''}" data-i="${i}" style="--i:${i}"><span class="pieza"><span class="mancha"></span><span class="figura">${icono(m.id)}</span><small${m.nombre.length > 13 ? ' class="larga"' : ''} title="${RAREZA[m.r]}">${recortes(m.nombre)}</small>
<span class="dice">${m.de ? `<span class="junta">${icono(m.de[0])}<i>+</i>${icono(m.de[1])}</span>` : ''}<span class="texto">${cifra(m.texto)}</span>${m.contra ? `<span class="contra">${m.contra}</span>` : ''}</span><span class="muescas">${muescas}</span></span><span class="rareza">${RAREZA[m.r]}</span><kbd>${i + 1}</kbd>${q.costo ? `<em>${icono(graba ? 'plancha' : 'reloj')}${graba ? '' : '−'}${q.costo}</em>` : ''}</button>`;
}
/** El rodillo que gira delante de una carta: el suyo arriba de todo, porque la tira baja. Los demás salen de `otros`. */
export function rodillo(id: string, largo: number, otros: readonly string[], i: number): string { return `<span class="carrete"><span class="cinta" style="--n:${largo}">${Array.from({ length: largo }, (_, k) => `<i>${icono(k ? otros[(k * 5 + i * 3) % otros.length] : id)}</i>`).join('')}</span></span>`; }
/** Pines que saltan de la máquina: los paga `cuantos`, desde el centro de `de`. */
export function lluvia(caja: HTMLElement, de: HTMLElement, cuantos: number): void {
  const r = de.getBoundingClientRect(), b = caja.getBoundingClientRect(), k = b.width / (caja.offsetWidth || b.width), o = document.createElement('div'); o.className = 'pines-m'; o.style.left = `${(r.left + r.width / 2 - b.left) / k}px`; o.style.top = `${(r.top + r.height * 0.45 - b.top) / k}px`;
  const al = (x: number, y: number): number => x + Math.random() * (y - x); for (let i = 0; i < cuantos; i++) { const p = document.createElement('i'), x = al(-1, 1); p.className = `p${i % 4}`; p.style.cssText = `--x:${(x * al(120, 460)).toFixed(0)}px;--s:${al(-330, -110).toFixed(0)}px;--c:${al(380, 720).toFixed(0)}px;--v:${al(-900, 900).toFixed(0)}deg;--d:${al(0, cuantos > 30 ? 0.7 : 0.16).toFixed(2)}s;--e:${al(0.7, 1.3).toFixed(2)}`; o.append(p); }
  caja.append(o); setTimeout(() => { o.remove(); }, 2600);
}
/** Lo elegido se arranca hacia arriba y lo demás se cae. Se dibuja aparte para no frenar el juego. */
export function soltar(cartas: HTMLElement[], elegida: number): void {
  const capa = document.createElement('div'); capa.id = 'sueltas'; let faltan = cartas.length; capa.addEventListener('animationend', (e) => { if ((e.target as HTMLElement).parentElement === capa && --faltan <= 0) capa.remove(); }); // se va cuando terminó de caer la última, no por reloj: si no, desaparecen en el aire
  for (const c of cartas) { const r = c.getBoundingClientRect(), o = c.cloneNode(true) as HTMLElement; o.style.cssText = `left:${c.offsetWidth ? r.left + (r.width - c.offsetWidth) / 2 : r.left}px;top:${r.top + (r.height - c.offsetHeight) / 2}px;width:${c.offsetWidth}px;height:${c.offsetHeight}px;--i:${c.dataset.i}`; o.classList.remove('sobre'); o.classList.add(Number(c.dataset.i) === elegida ? 'tomada' : 'cae'); o.removeAttribute('data-i'); o.tabIndex = -1; capa.append(o); }
  document.getElementById('sueltas')?.remove(); document.body.append(capa); setTimeout(() => { capa.remove(); }, 2500);
}
/** Quien pidió menos movimiento. */ export const quieta = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Todas las placas miran al cursor: de lleno la que está debajo y apenas las otras. `--ax` y `--ay` van de -0,5 a 0,5, y cada capa de la carta se corre lo suyo (punk.css). */
export function inclinar(todas: Iterable<HTMLElement>, sobre: Element | null, x: number, y: number): void {
  const no = quieta(), tope = (v: number): number => Math.max(-0.5, Math.min(0.5, v));
  for (const c of todas) { let a = 0, b = 0; if (!no) { const r = c.getBoundingClientRect(), lejos = c === sobre ? 1 : 0.5; a = tope((x - r.left - r.width / 2) / (c === sobre ? r.width : innerWidth)) * lejos; b = tope((y - r.top - r.height / 2) / (c === sobre ? r.height : innerHeight)) * lejos; } c.style.setProperty('--ax', a.toFixed(3)); c.style.setProperty('--ay', b.toFixed(3)); }
}
