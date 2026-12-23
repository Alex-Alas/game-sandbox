// El mapa. En la partida: un corte de lo que rodea al jugador, de sesgo y girado con la mirada, con la salida señalada. Al final: el perfil de la subida.
import type { Castillo } from '../sim/castillo.ts';
import type { Solido } from '../sim/colision.ts';
import type { Region } from '../sim/obra.ts';
import type { Partida } from '../sim/partida.ts';
import type { V3 } from '../sim/vec.ts';
import { AIRE, P, css } from '../render/paleta.ts';

type P2 = [number, number];
const RADIO = 42, CORTE = 3.2, HONDO = 17;
const lienzo = (cv: HTMLCanvasElement): [CanvasRenderingContext2D, number, number] => { const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio), c = cv.getContext('2d')!; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); return [c, w, h]; };
/** Contorno convexo de unos puntos. */
function contorno(p: P2[]): P2[] { const q = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), giro = (o: P2, a: P2, b: P2): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), medio = (l: P2[]): P2[] => { const r: P2[] = []; for (const x of l) { while (r.length > 1 && giro(r[r.length - 2], r[r.length - 1], x) <= 0) r.pop(); r.push(x); } r.pop(); return r; }; return [...medio(q), ...medio(q.reverse())]; }
const tono = (a: number, b: number, k: number): string => { const f = (s: number): number => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k); return `rgb(${f(16)},${f(8)},${f(0)})`; };

/** Lo que hay cerca, visto desde arriba y atrás: lo que tapa se corta a la altura de la cabeza. Arriba en el mapa es adelante. */
export function dibujarCerca(cv: HTMLCanvasElement, g: Partida, yaw: number, huella: V3[]): void {
  const [c, w, h] = lienzo(cv), j = g.jugador.pos, R = Math.min(w, h) / 2 - 10, S = R / RADIO, sn = Math.sin(yaw), cs = Math.cos(yaw), cx = w / 2, cy = h * 0.54, A = AIRE[g.castillo.tramos[g.tramo].region];
  const de = (p: V3): P2 => { const x = p.x - j.x, y = p.y - j.y, z = p.z - j.z; return [cx + (z * sn - x * cs) * S, cy - ((x * sn + z * cs) * 0.72 + y * 0.72) * S]; }, fondo = (p: V3): number => ((p.x - j.x) * sn + (p.z - j.z) * cs) * 0.72 - (p.y - j.y) * 0.72;
  const f = c.createRadialGradient(cx, h / 2, R * 0.2, cx, h / 2, R); f.addColorStop(0, 'rgba(18,16,32,.94)'); f.addColorStop(1, 'rgba(10,9,20,.9)'); c.save(); c.beginPath(); c.arc(cx, h / 2, R, 0, 7); c.fillStyle = f; c.fill(); c.clip();
  const lejos = (s: Solido): number => Math.hypot(Math.max(s.min.x - j.x, 0, j.x - s.max.x), Math.max(s.min.z - j.z, 0, j.z - s.max.z)), techo = j.y + CORTE, piso = j.y - HONDO, l: { s: Solido; k: number; plano: boolean }[] = [];
  for (const s of g.mundo.solidos) { if (!s.on || s.min.y > techo - 0.4 || s.max.y < piso || lejos(s) > RADIO) continue; const plano = s.max.y - s.min.y < 2.4 || (s.max.x - s.min.x > 12 && s.max.z - s.min.z > 12); l.push({ s, k: fondo(s.c) + (plano ? 60 : 0) + (s.max.y - j.y) * -0.4, plano }); }
  l.sort((a, b) => b.k - a.k); c.lineJoin = 'round';
  for (const { s } of l) {
    const e = s.ejes, v: V3[] = []; for (let i = 0; i < 8; i++) { const a = i & 1 ? s.h.x : -s.h.x, b = i & 2 ? s.h.y : -s.h.y, d = i & 4 ? s.h.z : -s.h.z; v.push({ x: s.c.x + e[0].x * a + e[1].x * b + e[2].x * d, y: Math.min(techo, Math.max(piso, s.c.y + e[0].y * a + e[1].y * b + e[2].y * d)), z: s.c.z + e[0].z * a + e[1].z * b + e[2].z * d }); }
    const corta = s.max.y > techo, arriba = [...v].sort((a, b) => b.y - a.y).slice(0, 4), alto = Math.min(techo, s.max.y) - j.y, luz = Math.max(0, Math.min(1, (alto + 9) / 12)), q = Math.max(0.12, 1 - (lejos(s) / RADIO) ** 2);
    const cara = (p: P2[], relleno: string, borde: string, an: number): void => { c.beginPath(); p.forEach((x, i) => { if (i) c.lineTo(...x); else c.moveTo(...x); }); c.closePath(); c.fillStyle = relleno; c.fill(); c.strokeStyle = borde; c.lineWidth = an; c.stroke(); };
    c.globalAlpha = q; cara(contorno(v.map(de)), tono(0x0d0b18, A.cenit, 0.25 + 0.2 * luz), 'rgba(8,7,14,.9)', 1); cara(contorno(arriba.map(de)), corta ? '#1b1829' : s.mat === 'fragil' ? '#8a6a4a' : tono(0x2a2740, 0xd9cdb2, 0.1 + 0.62 * luz), corta ? 'rgba(226,214,186,.5)' : 'rgba(12,10,20,.75)', corta ? 1.4 : 1);
  }
  for (const p of g.lev.porTramo[g.tramo] ?? []) if (p.t === 'fundido' || p.t === 'vacio') { const b = p.caja, y = b.max.y; if (y > techo || y < piso) continue; c.globalAlpha = 0.34; c.fillStyle = p.t === 'vacio' ? '#8b4fd0' : '#ff7a35'; c.beginPath(); [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z]].forEach(([x, z], i) => { const q = de({ x, y, z }); if (i) c.lineTo(...q); else c.moveTo(...q); }); c.fill(); }
  c.globalAlpha = 0.75; c.strokeStyle = css(P.hilo); c.lineWidth = 2; c.setLineDash([2, 6]); c.lineCap = 'round'; c.beginPath(); huella.forEach((p, i) => { const q = de(p); if (i && Math.hypot(p.x - huella[i - 1].x, p.z - huella[i - 1].z) < 9) c.lineTo(...q); else c.moveTo(...q); }); c.stroke(); c.setLineDash([]);
  c.restore(); c.globalAlpha = 1; c.strokeStyle = 'rgba(226,214,186,.55)'; c.lineWidth = 2; c.beginPath(); c.arc(cx, h / 2, R, 0, 7); c.stroke(); c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2 - yaw, r = i % 12 ? 5 : 12; c.moveTo(cx + Math.cos(a) * R, h / 2 + Math.sin(a) * R); c.lineTo(cx + Math.cos(a) * (R - r), h / 2 + Math.sin(a) * (R - r)); } c.stroke();
  // la salida: un sol donde está, o en el borde si queda lejos, con una cuña si es más arriba o más abajo
  const late = 0.5 + 0.5 * Math.sin(g.t * 5); for (const r of g.lev.rutas[g.tramo] ?? []) {
    const m = r[r.length - 1].p, q = de(m); let [x, y] = q; const dx = x - cx, dy = y - h / 2, d = Math.hypot(dx, dy); if (d > R - 26) { x = cx + (dx / d) * (R - 26); y = h / 2 + (dy / d) * (R - 26); }
    c.fillStyle = 'rgba(10,9,20,.85)'; c.beginPath(); c.arc(x, y, 21, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = css(P.paja); c.lineWidth = 3; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.moveTo(x + Math.cos(a) * 10.5, y + Math.sin(a) * 10.5); c.lineTo(x + Math.cos(a) * (15 + 3 * late), y + Math.sin(a) * (15 + 3 * late)); } c.stroke();
    const s = m.y - j.y; if (Math.abs(s) > 3) { const k = Math.sign(s), yy = y + 30 * -k; c.beginPath(); c.moveTo(x - 10, yy + 5 * k); c.lineTo(x, yy - 5 * k); c.lineTo(x + 10, yy + 5 * k); c.lineWidth = 3; c.stroke(); }
  }
  const [x, y] = de(j); c.fillStyle = 'rgba(10,9,20,.6)'; c.beginPath(); c.ellipse(x, y + 5, 13, 7, 0, 0, 7); c.fill(); c.fillStyle = '#fff3cf'; c.strokeStyle = '#15121f'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y - 16); c.lineTo(x + 11, y + 8); c.lineTo(x, y + 3); c.lineTo(x - 11, y + 8); c.closePath(); c.stroke(); c.fill();
}

/** El perfil de la subida: cada sala en el orden en que se cruza y a la altura en que está. Lo andado, encendido. */
export function dibujarMapa(cv: HTMLCanvasElement, k: Castillo, visitados: number[], actual: number, record = 0): void {
  const [c, w, h] = lienzo(cv), l = [...k.huella.map((q) => ({ i: -1, region: q.region, v: q.vols[0], n: 0, lado: 0 })), ...k.tramos.filter((t) => t && !t.id.startsWith('sello')).map((t) => { const par = k.pasos[t.paso] ?? []; return { i: t.i, region: t.region, v: t.vols[0], n: t.paso, lado: par.length > 1 ? par.indexOf(t.i) : 0 }; })]; if (!l.length) return;
  const base = k.huella.length, n = (q: (typeof l)[number], i: number): number => (q.i < 0 ? i : base + q.n - Math.min(...k.tramos.filter(Boolean).map((t) => t.paso))), N = Math.max(...l.map(n)) + 1, y0 = Math.min(...l.map((q) => q.v.min.y)), y1 = Math.max(...l.map((q) => Math.min(q.v.max.y, q.v.min.y + 26))), sx = (w - 40) / N, Y = (y: number): number => h - 26 - ((y - y0) / Math.max(1, y1 - y0)) * (h - 60), vis = new Set(visitados), an = Math.max(6, sx - 3); let ant: P2 | null = null;
  l.forEach((q, i) => {
    const on = q.i < 0 || vis.has(q.i), A = AIRE[q.region], x = 20 + n(q, i) * sx, b = Y(q.v.min.y), a = Math.min(b - 8, Y(Math.min(q.v.max.y, q.v.min.y + 26))), d = q.lado * 5; if (q.lado && !on) return; c.globalAlpha = on ? 1 : 0.35; const gr = c.createLinearGradient(0, a, 0, h); gr.addColorStop(0, on ? css(A.cenit) : '#34344f'); gr.addColorStop(1, 'rgba(17,16,30,0)'); c.fillStyle = gr; c.fillRect(x + d, a, an, h - a - 14); c.fillStyle = on ? css(P.hilo) : '#5b5c7e'; c.fillRect(x + d, a - 3, an, 3); for (let m = 0; m < 3; m++) c.fillRect(x + d + (m * (an - an / 5)) / 2, a - 8, an / 5, 6);
    if (on) { const p: P2 = [x + d + an / 2, a - 14]; c.strokeStyle = css(P.paja); c.lineWidth = 2.5; if (ant) { c.beginPath(); c.moveTo(...ant); c.lineTo(...p); c.stroke(); } ant = p; if (q.i === actual) { c.fillStyle = css(P.peligro); c.beginPath(); c.moveTo(p[0], p[1] + 2); c.lineTo(p[0] - 8, p[1] - 14); c.lineTo(p[0] + 8, p[1] - 14); c.fill(); } }
  });
  c.globalAlpha = 1; if (record > y0 && record < y1) { c.strokeStyle = css(P.tiempo); c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(0, Y(record)); c.lineTo(w, Y(record)); c.stroke(); c.setLineDash([]); }
}
export const nombreRegion: Record<Region, string> = { fragua: 'LA FRAGUA', viento: 'EL VIENTO', temple: 'EL TEMPLE', filo: 'EL FILO' };
