// Revisión del elenco: que nada quede suelto y que los ojos se vean. Una pieza despegada se ve como una isla aparte desde algún lado; una pegada, nunca. Se corre con hoja.html?revisa=1
import { PerspectiveCamera, type Scene, WebGLRenderTarget, type WebGLRenderer } from 'three';
import { v3 } from '../src/sim/vec.ts';
import type { Enemigo, Estado } from '../src/sim/enemigos.ts';
import { CONTORNO, type Figura } from '../src/render/figuras.ts';

export interface Falla { quien: string; que: string; pose: string; lado: string; mide: number; foto?: string }
const POSES: [Estado, number, number, [number, number, number]][] = [['sigue', 0.05, 0, [0, 0, 0]], ['sigue', 0.35, 0, [0, 0, 6]], ['sigue', 1.4, 0, [0, 0, 0]], ['sigue', 2, 0, [0, 0, 9]], ['prepara', 0.2, 0.3, [0, 0, 0]], ['prepara', 0.5, 0.75, [0, 0, 0]], ['prepara', 0.8, 1, [0, 0, 0]], ['golpe', 0.05, 0, [0, 0, 14]], ['golpe', 0.4, 0, [0, -9, 12]], ['golpe', 0.7, 0, [0, 8, 9]], ['recupera', 0.1, 0, [0, 0, 0]], ['recupera', 1, 0, [0, 0, 0]], ['aturdido', 0.5, 0, [0, 0, 0]]];
/** Lo que flota a propósito: la lente del mago y el cristal del nigromante. */
const FLOTA = ['cristal', 'chispa', 'cuna'];
const N = 260;
const png = (px: Uint8Array): string => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d') as CanvasRenderingContext2D, d = g.createImageData(N, N); for (let y = 0; y < N; y++) d.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); g.putImageData(d, 0, 0); return c.toDataURL(); };
export function revisa(cosas: { s: Scene; f: Figura; e: Enemigo }[], r: WebGLRenderer, marco: (k: Enemigo) => [number, number]): Falla[] {
  const T = new WebGLRenderTarget(N, N), px = new Uint8Array(N * N * 4), c = new PerspectiveCamera(26, 1, 0.1, 200), fallas: Falla[] = [], cola = new Int32Array(N * N); CONTORNO.on = false;
  const foto = (s: Scene): Uint8Array => { r.setRenderTarget(T); r.setClearColor(0, 0); r.clear(); r.render(s, c); r.readRenderTargetPixels(T, 0, 0, N, N, px); return px; };
  /** Tamaño de cada isla de píxeles, de mayor a menor. */
  const islas = (): number[] => { const v = new Uint8Array(N * N), out: number[] = []; for (let i = 0; i < N * N; i++) { if (v[i] || px[i * 4 + 3] < 20) continue; let a = 0, b = 0; cola[b++] = i; v[i] = 1; while (a < b) { const q = cola[a++], x = q % N, y = (q / N) | 0; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const X = x + dx, Y = y + dy, j = Y * N + X; if (X < 0 || Y < 0 || X >= N || Y >= N || v[j] || px[j * 4 + 3] < 20) continue; v[j] = 1; cola[b++] = j; } } out.push(b); } return out.sort((a, b) => b - a); };
  for (const { s, f, e } of cosas) { const [alto, cy] = marco(e), d = (alto * 1.9) / 2 / Math.tan((13 * Math.PI) / 180), metro = (alto * 1.9) / N, peor = new Map<string, Falla>(); e.neutro = true;
    for (const [estado, tt, aviso, vel] of POSES) { e.estado = estado; e.t = tt; e.aviso = aviso; e.vel = v3(...vel); for (let i = 0; i < 4; i++) f.actualizar(e, 0.07); f.raiz.position.set(0, 0, 0); for (const n of FLOTA) if (f.p[n]) f.p[n].visible = false; const pose = `${estado} ${tt} ${aviso}`;
      for (let i = 0; i < 8; i++) { const y = (i / 8) * Math.PI * 2 + 0.2, h = [0.15, 0.7, -0.35][i % 3]; c.position.set(Math.sin(y) * d * Math.cos(h), cy + d * Math.sin(h), Math.cos(y) * d * Math.cos(h)); c.lookAt(0, cy, 0); foto(s); const m = islas()[1] ?? 0; if (m > 14 && m > (peor.get('suelta')?.mide ?? 0)) peor.set('suelta', { quien: e.k, que: 'pieza suelta', pose, lado: `giro ${y.toFixed(1)} alto ${h}`, mide: m, foto: png(px) }); }
      const o = f.p.ojos; if (o && (estado === 'sigue' || estado === 'prepara')) for (const y of [-0.5, 0, 0.5]) { c.position.set(Math.sin(y) * d, cy + d * 0.1, Math.cos(y) * d); c.lookAt(0, cy, 0); const con = foto(s).slice(), v = o.visible; o.visible = false; foto(s); o.visible = v; let n = 0; for (let j = 0; j < con.length; j += 4) if (Math.abs(con[j] - px[j]) + Math.abs(con[j + 1] - px[j + 1]) + Math.abs(con[j + 2] - px[j + 2]) > 30) n++; const a = peor.get(`ojos ${estado}`); if (v && y === 0 && !(e.k === 'plomada' && aviso >= 1) && n * metro * metro < 0.003 && (!a || n < a.mide)) peor.set(`ojos ${estado}`, { quien: e.k, que: 'ojos que casi no se ven', pose, lado: 'frente', mide: n }); }
    } fallas.push(...peor.values()); }
  r.setRenderTarget(null); return fallas;
}
