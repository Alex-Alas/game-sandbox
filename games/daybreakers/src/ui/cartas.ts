// Las mejoras son placas de forja colgadas de cadenas: canto facetado, nicho hundido con el ícono al rojo y remate según la rareza.
import type { Partida } from '../sim/partida.ts';
import { mejora, type Oferta } from '../sim/mejoras.ts';
import { icono } from './iconos.ts';

type P = [number, number];
const W = 264, H = 372, F = 15;
const pts = (l: P[]): string => l.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '), poli = (l: P[], c: string, mas = ''): string => `<polygon points="${pts(l)}" class="${c}" ${mas}/>`;
/** Contorno de la placa; `m` lo mete hacia adentro. Las esquinas van cortadas y los lados llevan una muesca de tenaza. */
const borde = (m: number): P[] => { const c = 26 - m * 0.42; return [[c, m], [W - c, m], [W - m, c], [W - m, 138], [W - m - 7, 148], [W - m - 7, 190], [W - m, 200], [W - m, H - c], [W - c, H - m], [c, H - m], [m, H - c], [m, 200], [m + 7, 190], [m + 7, 148], [m, 138], [m, c]]; };
/** Cuánta luz recibe cada cara del canto: la fuente está arriba a la izquierda, igual que en los íconos. */
const cara = (a: P, b: P): number => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return (y * -0.5 + x * 0.86) / l; };
function canto(): string { const a = borde(1), b = borde(F); return a.map((p, i) => { const q = a[(i + 1) % a.length], k = cara(p, q); return poli([p, q, b[(i + 1) % b.length], b[i]], k > 0.7 ? 'f4' : k > 0.2 ? 'f3' : k > -0.35 ? 'f2' : k > -0.7 ? 'f1' : 'f0'); }).join(''); }
const remache = (x: number, y: number): string => `<g transform="translate(${x} ${y})"><circle r="8.5" class="hueco"/>${[0, 1, 2, 3, 4, 5].map((i) => { const a = (i * Math.PI) / 3, b = a + Math.PI / 3; return `<polygon points="${pts([[0, -1], [Math.cos(a) * 6.6, Math.sin(a) * 6.6], [Math.cos(b) * 6.6, Math.sin(b) * 6.6]])}" class="${i === 3 || i === 4 ? 'f4' : i === 5 || i === 2 ? 'f3' : 'f1'}"/>`; }).join('')}</g>`;
/** El remate de arriba: argolla, cuña, medio sol o sol con llamas. */
function remate(r: number): string {
  const c = W / 2, rayo = (n: number, r0: number, r1: number, w: number): string => Array.from({ length: n }, (_, i) => { const a = Math.PI + (Math.PI * (i + 0.5)) / n, l = i % 2 ? r1 * 0.76 : r1, p = (q: number, z: number): P => [c + Math.cos(a) * q - Math.sin(a) * z, 12 + Math.sin(a) * q + Math.cos(a) * z]; return poli([p(r0, -w), p(l, 0), p(r0, 0)], 'r-l') + poli([p(r0, w), p(l, 0), p(r0, 0)], 'r-s'); }).join('');
  const arco = (q: number): P[] => Array.from({ length: 9 }, (_, i) => { const a = Math.PI + (Math.PI * i) / 8; return [c + Math.cos(a) * q, 12 + Math.sin(a) * q]; });
  if (r === 0) return poli([[c - 34, 12], [c - 24, -5], [c + 24, -5], [c + 34, 12]], 'f3') + poli([[c - 34, 12], [c - 24, 3], [c + 24, 3], [c + 34, 12]], 'f1');
  if (r === 1) return poli([[c - 52, 12], [c - 30, -8], [c, -20], [c, 12]], 'r-l') + poli([[c + 52, 12], [c + 30, -8], [c, -20], [c, 12]], 'r-s') + poli([[c - 13, 8], [c, -9], [c + 13, 8], [c, 20]], 'f0');
  return `<g class="sol">${rayo(r === 3 ? 13 : 9, 24, r === 3 ? 62 : 48, r === 3 ? 5.5 : 6.5)}</g>` + poli(arco(27), 'r-s') + poli(arco(20), 'r-l') + poli(arco(11), 'f0');
}
/** La línea de temple: la misma ola que cruza las hojas y las paredes del castillo. Es el doble de ancha para poder correr sin fin. */
const temple = (() => { let d = ''; for (let x = 0; x <= 480; x += 6) d += `${x ? 'L' : 'M'}${x} ${(9 + Math.sin((x / 240) * Math.PI * 6) * 3.6 + Math.sin((x / 240) * Math.PI * 14 + 1) * 2.1).toFixed(1)}`; return d; })();
const NICHO: P[] = [[54, 158], [54, 84], [72, 58], [102, 44], [162, 44], [192, 58], [210, 84], [210, 158], [196, 172], [68, 172]];
const hundido = (): string => { const c: P = [132, 112], n = NICHO.map((p): P => [c[0] + (p[0] - c[0]) * 0.87, c[1] + (p[1] - c[1]) * 0.87]); return poli(NICHO, 'f0') + NICHO.map((p, i) => { const j = (i + 1) % NICHO.length, k = cara(p, NICHO[j]); return poli([p, NICHO[j], n[j], n[i]], k > 0.5 ? 'f0' : k > -0.3 ? 'f1' : 'f4'); }).join('') + poli(n, 'fondo'); };
const eslabon = (x: number): string => Array.from({ length: 25 }, (_, i) => (i % 2 ? `<rect x="${x - 2.6}" y="${i * 21 - 5}" width="5.2" height="29" rx="2.6" class="f2"/>` : `<rect x="${x - 6}" y="${i * 21 - 4}" width="12" height="27" rx="6" class="es"/>`)).join('');
const RAREZA = ['EN BRUTO', 'TEMPLADA', 'DE LUZ', 'OBRA MAESTRA'];
/** Si el texto empieza con una cifra, va grande. */
const cifra = (t: string): string => { const m = /^([+−-]?\d+(?:[.,]\d+)?(?:\s?%)?)\s+(.*)$/.exec(t); return m ? `<b>${m[1].replace(' ', ' ')}</b>${m[2]}` : t; };

export function carta(q: Oferta['ops'][number], i: number, g: Partida): string {
  const m = mejora(q.id), n = g.mejoras.n(q.id), caro = q.costo > 0 && g.reloj < q.costo + 5;
  const muescas = Array.from({ length: m.max }, (_, k) => `<i class="${k < n ? 'ya' : k === n ? 'va' : ''}"></i>`).join(''), chispas = Array.from({ length: m.r > 1 ? 12 : 7 }, (_, k) => `<s style="left:${28 + ((k * 37) % 45)}%;--d:${(k * 0.37) % 2.4}s;--x:${((k * 53) % 46) - 23}px"></s>`).join('');
  return `<button class="mej r${m.r}${caro ? ' no' : ''}" data-i="${i}" style="--i:${i}"><svg class="cadena" viewBox="0 0 ${W} 526" aria-hidden="true">${eslabon(52)}${eslabon(W - 52)}</svg><span class="pieza">
<span class="lomo"></span><span class="chapa"></span>
<svg class="obra" viewBox="0 0 ${W} ${H}" aria-hidden="true">${remate(m.r)}${canto()}${hundido()}${[[34, 34], [W - 34, 34], [34, H - 34], [W - 34, H - 34]].map(([x, y]) => remache(x, y)).join('')}</svg>
<span class="brasa">${chispas}</span><span class="figura">${icono(m.id)}</span>
<small>${RAREZA[m.r]}</small><svg class="temple" viewBox="0 0 240 20" preserveAspectRatio="none" aria-hidden="true"><path d="${temple}"/></svg>
<span class="dice">${m.de ? `<h4>${m.nombre}</h4><span class="junta">${icono(m.de[0])}<i>+</i>${icono(m.de[1])}</span>` : ''}<span class="texto">${cifra(m.texto)}</span>${m.contra ? `<span class="contra">${m.contra}</span>` : ''}</span>
<span class="muescas">${muescas}</span><span class="brillo"></span></span><kbd>${i + 1}</kbd>${q.costo ? `<em>${icono('reloj')}−${q.costo}</em>` : ''}</button>`;
}
/** Lo elegido se templa de golpe y lo demás se suelta de la cadena. Se dibuja aparte para no frenar el juego. */
export function soltar(cartas: HTMLElement[], elegida: number): void {
  const capa = document.createElement('div'); capa.id = 'sueltas'; let faltan = cartas.length; capa.addEventListener('animationend', (e) => { if ((e.target as HTMLElement).parentElement === capa && --faltan <= 0) capa.remove(); }); // se va cuando terminó de caer la última, no por reloj: si no, desaparecen en el aire
  for (const c of cartas) { const r = c.getBoundingClientRect(), o = c.cloneNode(true) as HTMLElement; o.style.cssText = `left:${c.offsetWidth ? r.left + (r.width - c.offsetWidth) / 2 : r.left}px;top:${r.top + (r.height - c.offsetHeight) / 2}px;width:${c.offsetWidth}px;height:${c.offsetHeight}px;--i:${c.dataset.i}`; o.classList.remove('sobre'); o.classList.add(Number(c.dataset.i) === elegida ? 'tomada' : 'cae'); o.removeAttribute('data-i'); o.tabIndex = -1; capa.append(o); }
  document.getElementById('sueltas')?.remove(); document.body.append(capa); setTimeout(() => { capa.remove(); }, 2500);
}
/** Inclina la placa hacia el cursor; sin placa debajo, todas vuelven a colgar derechas. */
export function inclinar(todas: Iterable<HTMLElement>, sobre: Element | null, x: number, y: number): void {
  for (const c of todas) { let a = 0, b = 0; if (c === sobre) { const r = c.getBoundingClientRect(); a = (x - r.left) / r.width - 0.5; b = (y - r.top) / r.height - 0.5; } c.style.setProperty('--ry', `${(a * 22).toFixed(1)}deg`); c.style.setProperty('--rx', `${(b * -16).toFixed(1)}deg`); c.style.setProperty('--lx', `${(a * 100 + 50).toFixed(0)}%`); c.style.setProperty('--ly', `${(b * 100 + 50).toFixed(0)}%`); }
}
