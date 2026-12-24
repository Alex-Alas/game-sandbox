// Panel F1: todos los números del juego, en vivo. Se copian como JSON para pegarlos en sim/numeros.ts.
import { N } from '../sim/numeros.ts';

export class Panel {
  private el: HTMLElement; private base = JSON.stringify(N); abierto = false;
  constructor(el: HTMLElement) { this.el = el; }
  alternar(si = !this.abierto): void { this.abierto = si; this.el.hidden = !si; if (si) this.pintar(); }
  private pintar(): void {
    const orig = JSON.parse(this.base);
    const arma = (o: any, b: any, ruta: string): string => Object.entries(o).map(([k, v]) => {
      const r = ruta ? `${ruta}.${k}` : k; if (typeof v === 'object' && v) return `<details><summary>${k}</summary>${arma(v, b[k], r)}</details>`;
      const t = Math.max(Math.abs(b[k]) * 3, 1); return `<label><span>${k}</span><input type="range" min="${b[k] < 0 ? -t : 0}" max="${t}" step="${t / 300}" value="${v}" data-r="${r}"><input type="number" step="any" value="${v}" data-r="${r}"></label>`;
    }).join('');
    this.el.innerHTML = `<header><b>F1</b><input id="p-filtro" placeholder="filtrar"><button data-a="copiar">copiar</button><button data-a="volver">restaurar</button></header><div class="p-cuerpo">${arma(N, orig, '')}</div>`;
    this.el.querySelectorAll<HTMLInputElement>('[data-r]').forEach((i) => { i.oninput = () => { const v = Number(i.value); if (!Number.isFinite(v)) return; const c = i.dataset.r!.split('.'), u = c.pop()!; let o: any = N; for (const k of c) o = o[k]; o[u] = v; this.el.querySelectorAll<HTMLInputElement>(`[data-r="${i.dataset.r}"]`).forEach((x) => { if (x !== i) x.value = String(v); }); }; });
    this.el.querySelector<HTMLInputElement>('#p-filtro')!.oninput = (e) => { const f = (e.target as HTMLInputElement).value.toLowerCase(); this.el.querySelectorAll<HTMLElement>('label').forEach((l) => { l.hidden = !!f && !l.querySelector('input')!.dataset.r!.toLowerCase().includes(f); }); this.el.querySelectorAll('details').forEach((d) => { d.open = !!f; }); };
    this.el.querySelectorAll('button').forEach((b) => { b.onclick = () => {
      if (b.dataset.a === 'copiar') void navigator.clipboard.writeText(JSON.stringify(N, null, 2)).then(() => { b.textContent = 'copiado'; setTimeout(() => { b.textContent = 'copiar'; }, 900); });
      else { const pega = (o: any, q: any): void => { for (const k in q) if (typeof q[k] === 'object') pega(o[k], q[k]); else o[k] = q[k]; }; pega(N, JSON.parse(this.base)); this.pintar(); }
    }; });
  }
}
