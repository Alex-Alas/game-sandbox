// El mapa. En la partida: un corte de lo que rodea al jugador, de sesgo y girado con la mirada, con la salida señalada. Al final: el perfil de la subida.
import type { Castillo } from '../sim/castillo.ts';
import type { Solido } from '../sim/colision.ts';
import type { Region } from '../sim/obra.ts';
import type { Partida } from '../sim/partida.ts';
import type { V3 } from '../sim/vec.ts';
import { NOMBRE_REGION } from '../historia.ts';

type P2 = [number, number];
const RADIO = 42, CORTE = 3.2, HONDO = 17;
const lienzo = (cv: HTMLCanvasElement): [CanvasRenderingContext2D, number, number] => { const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio), c = cv.getContext('2d')!; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); return [c, w, h]; };
/** Contorno convexo de unos puntos. */
function contorno(p: P2[]): P2[] { const q = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), giro = (o: P2, a: P2, b: P2): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), medio = (l: P2[]): P2[] => { const r: P2[] = []; for (const x of l) { while (r.length > 1 && giro(r[r.length - 2], r[r.length - 1], x) <= 0) r.pop(); r.push(x); } r.pop(); return r; }; return [...medio(q), ...medio(q.reverse())]; }

const TINTA = '#141216', PAPEL = '#e6e2d8', ROJO = '#c8162d';
/** Tramas de fotocopia: puntos para lo bajo, rayas para los costados. Se hacen una vez y sirven para todos los lienzos. */
let tramas: { puntos: HTMLCanvasElement[]; rayas: HTMLCanvasElement } | null = null;
const trama = (): NonNullable<typeof tramas> => { if (tramas) return tramas; const hoja = (n: number, f: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement => { const q = document.createElement('canvas'); q.width = q.height = n; const c = q.getContext('2d')!; c.fillStyle = c.strokeStyle = TINTA; f(c); return q; };
  return (tramas = { puntos: [0.7, 1.1, 1.5, 1.95].map((r) => hoja(6, (c) => { for (const [x, y] of [[0, 0], [6, 0], [0, 6], [6, 6], [3, 3]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } })), rayas: hoja(6, (c) => { c.lineWidth = 1.6; for (const x of [-6, 0, 6]) { c.beginPath(); c.moveTo(x - 1, 7); c.lineTo(x + 7, -1); c.stroke(); } }) }); };
/** Trazo a marcador: dos pasadas que no caen en el mismo lugar y tiemblan cuatro veces por segundo. */
function marcador(c: CanvasRenderingContext2D, p: P2[], an: number, sem: number): void { c.strokeStyle = ROJO; c.lineCap = c.lineJoin = 'round'; for (let k = 0; k < 2; k++) { c.lineWidth = an * (1 - k * 0.45); c.beginPath(); p.forEach(([x, y], i) => { const a = Math.sin(i * 12.9 + sem * 7.3 + k * 4) * an * 0.32, b = Math.cos(i * 7.7 + sem * 5.1 + k * 9) * an * 0.32; if (i) c.lineTo(x + a, y + b); else c.moveTo(x + a, y + b); }); c.stroke(); } }

/** Lo que hay cerca, en una hoja fotocopiada: planta de sesgo, muros cortados en negro, lo bajo con más trama y la salida marcada a mano. Arriba en el mapa es adelante. */
export function dibujarCerca(cv: HTMLCanvasElement, g: Partida, yaw: number, huella: V3[]): void {
  const [c, w, h] = lienzo(cv), T = trama(), j = g.jugador.pos, S = Math.min(w, h) / 2 / RADIO, sn = Math.sin(yaw), cs = Math.cos(yaw), cx = w / 2, cy = h * 0.56, lej = RADIO * 1.35, sem = Math.floor(g.t * 4);
  const de = (p: V3): P2 => { const x = p.x - j.x, y = p.y - j.y, z = p.z - j.z; return [cx + (z * sn - x * cs) * S, cy - ((x * sn + z * cs) * 0.72 + y * 0.72) * S]; }, fondo = (p: V3): number => ((p.x - j.x) * sn + (p.z - j.z) * cs) * 0.72 - (p.y - j.y) * 0.72;
  const puntos = T.puntos.map((q) => c.createPattern(q, 'repeat')!), rayas = c.createPattern(T.rayas, 'repeat')!;
  c.strokeStyle = 'rgba(20,18,22,.13)'; c.lineWidth = 1; c.beginPath(); for (let x = cx % 34; x < w; x += 34) { c.moveTo(x, 0); c.lineTo(x, h); } for (let y = cy % 34; y < h; y += 34) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
  const lejos = (s: Solido): number => Math.hypot(Math.max(s.min.x - j.x, 0, j.x - s.max.x), Math.max(s.min.z - j.z, 0, j.z - s.max.z)), techo = j.y + CORTE, piso = j.y - HONDO, l: { s: Solido; k: number }[] = [];
  for (const s of g.mundo.solidos) { if (!s.on || s.mat === 'bulto' || s.min.y > techo - 0.4 || s.max.y < piso || lejos(s) > lej) continue; const plano = s.max.y - s.min.y < 2.4 || (s.max.x - s.min.x > 12 && s.max.z - s.min.z > 12); l.push({ s, k: fondo(s.c) + (plano ? 60 : 0) + (s.max.y - j.y) * -0.4 }); }
  l.sort((a, b) => b.k - a.k); c.lineJoin = 'round';
  const cara = (p: P2[], capas: (string | CanvasPattern)[], an: number): void => { c.beginPath(); p.forEach((x, i) => { if (i) c.lineTo(...x); else c.moveTo(...x); }); c.closePath(); for (const q of capas) { c.fillStyle = q; c.fill(); } c.strokeStyle = TINTA; c.lineWidth = an; c.stroke(); };
  for (const { s } of l) {
    const e = s.ejes, v: V3[] = []; for (let i = 0; i < 8; i++) { const a = i & 1 ? s.h.x : -s.h.x, b = i & 2 ? s.h.y : -s.h.y, d = i & 4 ? s.h.z : -s.h.z; v.push({ x: s.c.x + e[0].x * a + e[1].x * b + e[2].x * d, y: Math.min(techo, Math.max(piso, s.c.y + e[0].y * a + e[1].y * b + e[2].y * d)), z: s.c.z + e[0].z * a + e[1].z * b + e[2].z * d }); }
    const corta = s.max.y > techo, arriba = [...v].sort((a, b) => b.y - a.y).slice(0, 4), alto = Math.min(techo, s.max.y) - j.y, baja = Math.min(4, Math.max(0, Math.round((0.6 - alto) / 2.6)));
    c.globalAlpha = Math.max(0.1, Math.min(1, 1.5 - (lejos(s) / lej) * 1.4)); cara(contorno(v.map(de)), [PAPEL, rayas], 1.4); cara(contorno(arriba.map(de)), corta ? [TINTA] : s.mat === 'fragil' ? ['#d98a92', rayas] : alto > 1 ? ['#ffffff'] : baja ? [PAPEL, puntos[baja - 1]] : ['#f6f3ea'], corta ? 1 : 1.8);
  }
  for (const p of g.lev.porTramo[g.tramo] ?? []) if (p.t === 'fundido' || p.t === 'vacio') { const b = p.caja, y = b.max.y; if (y > techo || y < piso) continue; c.globalAlpha = p.t === 'vacio' ? 0.75 : 0.8; c.fillStyle = p.t === 'vacio' ? TINTA : ROJO; c.beginPath(); [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z]].forEach(([x, z], i) => { const q = de({ x, y, z }); if (i) c.lineTo(...q); else c.moveTo(...q); }); c.fill(); }
  c.globalAlpha = 1; c.strokeStyle = ROJO; c.lineWidth = 3.5; c.setLineDash([9, 8]); c.lineCap = 'butt'; c.beginPath(); huella.forEach((p, i) => { const q = de(p); if (i && Math.hypot(p.x - huella[i - 1].x, p.z - huella[i - 1].z) < 9) c.lineTo(...q); else c.moveTo(...q); }); c.stroke(); c.setLineDash([]);
  // la salida: una X a marcador donde está, o en el borde si queda lejos, con lo que falta y si es más arriba o más abajo
  c.textAlign = 'center'; c.textBaseline = 'middle'; for (const r of g.lev.rutas[g.tramo] ?? []) {
    const m = r[r.length - 1].p, q = de(m), M = 54, dx = q[0] - cx, dy = q[1] - cy, k = Math.min(1, (dx > 0 ? w - M - cx : cx - M) / Math.max(1, Math.abs(dx)), (dy > 0 ? h - M - 30 - cy : cy - M - 44) / Math.max(1, Math.abs(dy))), x = cx + dx * k, y = cy + dy * k, a: P2[] = []; for (let i = 0; i <= 22; i++) { const t = (i / 20) * Math.PI * 2 - 1; a.push([x + Math.cos(t) * (27 + i * 0.25), y + Math.sin(t) * (24 - i * 0.15)]); }
    marcador(c, a, 5, sem); marcador(c, [[x - 11, y - 12], [x, y], [x + 12, y + 11]], 6, sem + 3); marcador(c, [[x + 11, y - 12], [x, y + 1], [x - 12, y + 12]], 6, sem + 6);
    const s = m.y - j.y, t = `${Math.round(Math.hypot(m.x - j.x, s, m.z - j.z))} m${s > 3 ? ' ▲' : s < -3 ? ' ▼' : ''}`; c.font = "400 18px Recorte2, sans-serif"; const an = c.measureText(t).width + 18, yy = y + 44; c.fillStyle = TINTA; c.fillRect(x - an / 2, yy - 13, an, 26); c.fillStyle = '#fff'; c.fillText(t, x, yy + 1);
  }
  // quien juega: flecha roja recortada, con su filo de papel
  const [x, y] = de(j), flecha = (an: number, col: string): void => { c.beginPath(); c.moveTo(x, y - 19); c.lineTo(x + 14, y + 12); c.lineTo(x, y + 5); c.lineTo(x - 14, y + 12); c.closePath(); c.strokeStyle = c.fillStyle = col; c.lineWidth = an; c.lineJoin = 'miter'; c.stroke(); c.fill(); }; flecha(11, TINTA); flecha(6, '#fff'); flecha(0.5, ROJO);
  // el pie de la hoja: dónde está y para dónde queda el norte
  const nom = NOMBRE_REGION[g.castillo.tramos[g.tramo].region]; c.textAlign = 'left'; c.font = "400 21px Recorte1, serif"; const an = c.measureText(nom).width + 28; c.fillStyle = TINTA; c.fillRect(0, 0, an, 38); c.fillStyle = '#f6efe2'; c.fillText(nom, 14, 20);
  const nx = w - 34, ny = 36; c.save(); c.translate(nx, ny); c.fillStyle = PAPEL; c.strokeStyle = TINTA; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 25, 0, 7); c.fill(); c.stroke(); c.rotate(yaw); c.fillStyle = ROJO; c.beginPath(); c.moveTo(0, -20); c.lineTo(7, 0); c.lineTo(-7, 0); c.fill(); c.fillStyle = TINTA; c.beginPath(); c.moveTo(0, 20); c.lineTo(7, 0); c.lineTo(-7, 0); c.fill(); c.restore();
}

/** El perfil de la subida: cada sala en el orden en que se cruza y a la altura en que está. Lo andado, encendido. */
export function dibujarMapa(cv: HTMLCanvasElement, k: Castillo, visitados: number[], actual: number, record = 0): void {
  const [c, w, h] = lienzo(cv), l = [...k.huella.map((q) => ({ i: -1, region: q.region, v: q.vols[0], n: 0, lado: 0 })), ...k.tramos.filter((t) => t && !t.id.startsWith('sello')).map((t) => { const par = k.pasos[t.paso] ?? []; return { i: t.i, region: t.region, v: t.vols[0], n: t.paso, lado: par.length > 1 ? par.indexOf(t.i) : 0 }; })]; if (!l.length) return;
  const base = k.huella.length, n = (q: (typeof l)[number], i: number): number => (q.i < 0 ? i : base + q.n - Math.min(...k.tramos.filter(Boolean).map((t) => t.paso))), N = Math.max(...l.map(n)) + 1, y0 = Math.min(...l.map((q) => q.v.min.y)), y1 = Math.max(...l.map((q) => Math.min(q.v.max.y, q.v.min.y + 26))), sx = (w - 40) / N, Y = (y: number): number => h - 26 - ((y - y0) / Math.max(1, y1 - y0)) * (h - 60), vis = new Set(visitados), an = Math.max(6, sx - 3); let ant: P2 | null = null;
  l.forEach((q, i) => {
    const on = q.i < 0 || vis.has(q.i), x = 20 + n(q, i) * sx, b = Y(q.v.min.y), a = Math.min(b - 8, Y(Math.min(q.v.max.y, q.v.min.y + 26))), d = q.lado * 5; if (q.lado && !on) return; c.globalAlpha = on ? 1 : 0.35; const gr = c.createLinearGradient(0, a, 0, h); gr.addColorStop(0, q.i === actual ? ROJO : on ? '#b9b5ac' : '#3a3840'); gr.addColorStop(1, 'rgba(13,12,16,0)'); c.fillStyle = gr; c.fillRect(x + d, a, an, h - a - 14); c.fillStyle = on ? '#e6e2d8' : '#77747e'; c.fillRect(x + d, a - 3, an, 3); for (let m = 0; m < 3; m++) c.fillRect(x + d + (m * (an - an / 5)) / 2, a - 8, an / 5, 6);
    if (on) { const p: P2 = [x + d + an / 2, a - 14]; c.strokeStyle = '#e6e2d8'; c.lineWidth = 2.5; if (ant) { c.beginPath(); c.moveTo(...ant); c.lineTo(...p); c.stroke(); } ant = p; if (q.i === actual) { c.fillStyle = ROJO; c.beginPath(); c.moveTo(p[0], p[1] + 2); c.lineTo(p[0] - 8, p[1] - 14); c.lineTo(p[0] + 8, p[1] - 14); c.fill(); } }
  });
  c.globalAlpha = 1; if (record > y0 && record < y1) { c.strokeStyle = '#d61f35'; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(0, Y(record)); c.lineTo(w, Y(record)); c.stroke(); c.setLineDash([]); }
}
export const nombreRegion: Record<Region, string> = NOMBRE_REGION;
