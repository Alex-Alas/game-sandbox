// Letras de nota de rescate: cada una sale de otra revista. El estilo está en fotocopia.css; acá se decide cuál toca, siempre la misma para el mismo texto.
const suma = (t: string): number => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
const LETRAS = 6, PAPELES = 7;
/** El papel y la tipografía de la letra `i`: nunca dos vecinas iguales. */
const clase = (h: number, i: number): string => { const f = (h + i * 5 + ((h >>> (i % 13)) & 1)) % LETRAS, p = ((h >>> 4) + i * 3 + ((h >>> ((i * 3) % 17)) & 1)) % PAPELES; return `rl f${f} q${p} g${(h + i * 7) % 5}`; };
const limpia = (c: string): string => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c);
/** Un texto en recortes. Quien lee en voz alta oye la palabra entera. */
export const recortes = (t: string): string => { const h = suma(t); let i = 0; return `<span class="rt" role="text" aria-label="${t.replace(/"/g, '&quot;').replace(/&(?!quot;)/g, '&amp;')}">${t.split(/\s+/).filter(Boolean).map((p) => `<span class="rp" aria-hidden="true">${[...p].map((c) => `<i class="${clase(h, i++)}">${limpia(c)}</i>`).join('')}</span>`).join(' ')}</span>`; };
/** Pasa a recortes los títulos de una pantalla recién armada. */
export function recortar(raiz: ParentNode, cuales: string): void { raiz.querySelectorAll<HTMLElement>(cuales).forEach((e) => { for (const n of [...e.childNodes]) if (n.nodeType === 3 && n.textContent!.trim()) { const s = document.createElement('span'); s.innerHTML = recortes(n.textContent!.trim()); n.replaceWith(s.firstChild!); } }); }
/** Una cifra que cambia seguido: solo se toca la que cambió, y cada lugar conserva su recorte. */
export function cifras(e: HTMLElement, t: string): void {
  if (e.dataset.t === t) return; if (e.childElementCount !== t.length) { e.innerHTML = [...t].map((_, i) => `<i class="${clase(37, i)}"></i>`).join(''); e.dataset.t = ''; }
  const v = e.dataset.t ?? ''; for (let i = 0; i < t.length; i++) if (t[i] !== v[i]) { const c = e.children[i] as HTMLElement; c.textContent = t[i]; c.classList.toggle('sep', !/\d/.test(t[i])); } e.dataset.t = t;
}
