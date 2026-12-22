// El mapa: silueta del castillo-árbol vista de frente, con la ruta hecha y las ramas posibles. También cierra la partida.
import type { Castillo, Colocado } from '../sim/castillo.ts';
import type { Caja3, Region } from '../sim/obra.ts';
import { AIRE, P, css } from '../render/paleta.ts';

export function dibujarMapa(cv: HTMLCanvasElement, k: Castillo, visitados: number[], actual: number, y?: number, record = 0): void {
  const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio), c = cv.getContext('2d')!; cv.width = w * d; cv.height = h * d; c.scale(d, d);
  const a = 0.6, X = (x: number, z: number): number => x * Math.cos(a) + z * Math.sin(a); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; // de costado, girado para que nada quede de canto
  const caja = (v: Caja3, region: Region, t: Colocado | null) => {
    const xs = [X(v.min.x, v.min.z), X(v.max.x, v.min.z), X(v.min.x, v.max.z), X(v.max.x, v.max.z)], q = { t, region, a: Math.min(...xs), b: Math.max(...xs), y: v.min.y, Y: v.max.y };
    x0 = Math.min(x0, q.a); x1 = Math.max(x1, q.b); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.Y); return q;
  }, cajas = [...k.huella.map((h) => caja(h.vols[0], h.region, null)), ...k.tramos.filter((t) => t && !t.id.startsWith('sello')).map((t) => caja(t.vols[0], t.region, t))];
  const s = Math.min((w - 24) / (x1 - x0), (h - 24) / (y1 - y0)), ox = (w - (x1 - x0) * s) / 2, oy = (h - (y1 - y0) * s) / 2, sx = (x: number): number => ox + (x - x0) * s, sy = (v: number): number => h - oy - (v - y0) * s, vis = new Set(visitados), prox = new Set(k.pasos[(k.tramos[actual]?.paso ?? 0) + 1] ?? []);
  for (const q of cajas) {
    const on = !q.t || vis.has(q.t.i), ext = !!q.t?.dato.exterior, sigue = !!q.t && prox.has(q.t.i), A = AIRE[q.region], ww = (q.b - q.a) * s, hh = (q.Y - q.y) * s, x = sx(q.a), yy = sy(q.Y); c.globalAlpha = (on ? 1 : 0.85) * (ext ? 0.6 : 1) * (q.t ? 1 : 0.45); c.fillStyle = on ? css(A.cenit) : '#2e2f4c'; c.strokeStyle = sigue ? css(P.salidaF) : on ? css(P.hilo) : '#7476a0'; c.lineWidth = sigue ? 2 : 1;
    c.beginPath(); c.moveTo(x, yy + hh); c.lineTo(x, yy + 3); if (!ext) { c.lineTo(x + 2, yy - 4); c.lineTo(x + 4, yy); c.lineTo(x + ww - 4, yy); c.lineTo(x + ww - 2, yy - 4); } c.lineTo(x + ww, yy + 3); c.lineTo(x + ww, yy + hh); c.closePath(); c.fill(); c.stroke();
  }
  c.globalAlpha = 1; const m = (i: number): [number, number] => { const v = k.tramos[i].vols[0]; return [sx(X((v.min.x + v.max.x) / 2, (v.min.z + v.max.z) / 2)), sy((v.min.y + v.max.y) / 2)]; };
  c.strokeStyle = 'rgba(201,214,196,.4)'; c.lineWidth = 1; c.beginPath(); for (let p = 0; p + 1 < k.pasos.length; p++) for (const u of k.pasos[p] ?? []) for (const v of k.pasos[p + 1] ?? []) { c.moveTo(...m(u)); c.lineTo(...m(v)); } c.stroke();
  c.strokeStyle = css(P.hierro); c.lineWidth = 3; c.beginPath(); visitados.forEach((t, n) => { const p = m(t); if (n) c.lineTo(...p); else c.moveTo(...p); }); c.stroke();
  const p = m(actual); c.fillStyle = css(P.peligro); c.beginPath(); c.moveTo(p[0], p[1] - 9); c.lineTo(p[0] + 7, p[1] + 6); c.lineTo(p[0] - 7, p[1] + 6); c.fill();
  if (record > y0 && record < y1) { c.strokeStyle = css(P.tiempo); c.lineWidth = 2; c.beginPath(); c.moveTo(0, sy(record)); c.lineTo(w, sy(record)); c.stroke(); }
  if (y !== undefined) { c.strokeStyle = css(P.peligro); c.setLineDash([4, 5]); c.lineWidth = 1; c.beginPath(); c.moveTo(0, sy(y)); c.lineTo(w, sy(y)); c.stroke(); }
}
export const nombreRegion: Record<Region, string> = { fragua: 'LA FRAGUA', viento: 'EL VIENTO', temple: 'EL TEMPLE', filo: 'EL FILO' };
