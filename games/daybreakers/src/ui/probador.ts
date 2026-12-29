// El campo de prueba de la calibración: a pantalla completa y con la misma cuenta que el juego, para que lo que se siente acá sea lo que se va a sentir allá. Dibuja en 2D: no espera a que el castillo esté listo.
import { N } from '../sim/numeros.ts';
import type { Opciones } from '../progreso.ts';
import { girarRueda, type Tiro } from './medida.ts';

const BLANCOS = 6, LEJOS = 12, RADIO = 0.62; type P3 = [number, number, number];
export class Probador {
  abierto = false; private el: HTMLCanvasElement; private o: Opciones; private yaw = 0; private pitch = 0; private de = 0; private tope = 0; private blanco: [number, number] = [0, 0]; private n = 0; private t = 0; private antes = 0; private tiros: Tiro[] = []; private salpica = 0; private lado = 1; private corta = new AbortController();
  /** Se movió la rueda. */ alCambiar: () => void = () => {}; /** Terminó la ronda, o se salió antes (con lo que haya). */ alTerminar: (l: Tiro[], entera: boolean) => void = () => {};
  constructor(el: HTMLCanvasElement, o: Opciones) { this.el = el; this.o = o; }
  abrir(): void {
    if (this.abierto) return; this.abierto = true; this.el.hidden = false; this.yaw = this.pitch = this.n = 0; this.tiros = []; this.antes = performance.now(); this.otro(); this.corta = new AbortController(); const s = { signal: this.corta.signal };
    addEventListener('mousemove', (e) => { if (Math.abs(e.movementX) > 500 || Math.abs(e.movementY) > 500) return; const k = N.camara.sensibilidad * this.o.sensibilidad; this.yaw -= e.movementX * k; this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch - e.movementY * k * (this.o.invertir ? -1 : 1))); const d = this.blanco[0] - this.de; this.tope = Math.max(this.tope, (this.yaw - this.de) / d); }, s);
    addEventListener('mousedown', (e) => { e.preventDefault(); if (document.pointerLockElement !== this.el) { this.fijar(); return; } this.tirar(); }, { ...s, capture: true });
    addEventListener('wheel', (e) => { this.rueda(-e.deltaY); }, s); document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) this.cerrar(); }, s); this.fijar(); requestAnimationFrame((t) => { this.cuadro(t); });
  }
  private fijar(): void { const pide = (x?: PointerLockOptions): void => { try { const r = (x ? this.el.requestPointerLock(x) : this.el.requestPointerLock()) as Promise<void> | undefined; r?.catch(() => { if (x && this.abierto) pide(); }); } catch { /* se prueba con el ratón suelto */ } }; pide({ unadjustedMovement: true } as PointerLockOptions); }
  rueda(n: number): void { if (!n) return; this.o.sensibilidad = girarRueda(this.o.sensibilidad, n); this.alCambiar(); }
  /** El blanco siguiente: a un lado y al otro, cada vez más lejos. */
  private otro(): void { this.lado *= -1; this.de = this.yaw; this.tope = 0; this.t = 0; this.blanco = [this.yaw + this.lado * (0.34 + (this.n % 3) * 0.22), [0.05, 0.2, -0.04][this.n % 3]]; }
  private tirar(): void {
    const u = (y: number, p: number): P3 => [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], a = u(this.yaw, this.pitch), b = u(...this.blanco), c = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])); if (c > Math.atan(RADIO / LEJOS) * 1.15) return;
    const holgura = Math.atan(RADIO / LEJOS) / Math.abs(this.blanco[0] - this.de); this.tiros.push({ t: this.t, paso: this.tope > 1 + holgura * 1.6 }); this.salpica = 1; if (++this.n >= BLANCOS) this.cerrar(true); else this.otro();
  }
  cerrar(entera = false): void { if (!this.abierto) return; this.abierto = false; this.corta.abort(); this.el.hidden = true; if (document.pointerLockElement === this.el) document.exitPointerLock(); this.alTerminar(this.tiros, entera); }
  private cuadro(ahora: number): void {
    if (!this.abierto) return; if (!this.el.isConnected) { this.cerrar(); return; } requestAnimationFrame((t) => { this.cuadro(t); }); const dt = Math.min(0.1, Math.max(0, (ahora - this.antes) / 1000)); this.antes = ahora; this.t += dt; this.salpica = Math.max(0, this.salpica - dt * 4);
    const c = this.el, W = innerWidth, H = innerHeight, r = Math.min(devicePixelRatio, 1.5); if (c.width !== Math.round(W * r) || c.height !== Math.round(H * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); } const g = c.getContext('2d')!; g.setTransform(r, 0, 0, r, 0, 0);
    const F = (Math.max(W, H * 1.2) / 2) / Math.tan((this.o.fov * Math.PI) / 360), sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), sp = Math.sin(this.pitch), cp = Math.cos(this.pitch), ver = ([x, y, z]: P3): P3 => { const d = -x * cy + z * sy, f = x * sy + z * cy; return [d, y * cp - f * sp, y * sp + f * cp]; };
    const linea = (a: P3, b: P3): void => { let p = ver(a), q = ver(b); if (p[2] < 0.1 && q[2] < 0.1) return; if (p[2] < 0.1) [p, q] = [q, p]; if (q[2] < 0.1) { const k = (p[2] - 0.1) / (p[2] - q[2]); q = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, 0.1]; } g.moveTo(W / 2 + (p[0] / p[2]) * F, H / 2 - (p[1] / p[2]) * F); g.lineTo(W / 2 + (q[0] / q[2]) * F, H / 2 - (q[1] / q[2]) * F); };
    g.fillStyle = '#5b2bff'; g.fillRect(0, 0, W, H); const hor = H / 2 + Math.tan(this.pitch) * F; g.fillStyle = '#0c0a10'; g.fillRect(0, Math.max(0, hor), W, H); g.lineWidth = 2; g.strokeStyle = '#ff2e88'; g.beginPath(); for (let i = -30; i <= 30; i += 3) { linea([i, -1.7, -30], [i, -1.7, 30]); linea([-30, -1.7, i], [30, -1.7, i]); } g.stroke();
    g.lineWidth = 5; g.strokeStyle = '#ffd51f'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, x = Math.sin(a) * 22, z = Math.cos(a) * 22, h = 3 + (i % 3) * 2; linea([x, -1.7, z], [x, h, z]); linea([x - Math.cos(a) * 1.5, h, z + Math.sin(a) * 1.5], [x + Math.cos(a) * 1.5, h, z - Math.sin(a) * 1.5]); } g.stroke();
    const [by, bp] = this.blanco, b = ver([Math.sin(by) * Math.cos(bp) * LEJOS, Math.sin(bp) * LEJOS, Math.cos(by) * Math.cos(bp) * LEJOS]); let x = W / 2 + (b[0] / b[2]) * F, y = H / 2 - (b[1] / b[2]) * F; const R = (RADIO / Math.max(1, b[2])) * F;
    if (b[2] > 0.5 && x > -R && x < W + R) for (const [k, col] of [[1.14, '#0c0a10'], [1, '#f4efe2'], [0.68, '#ff2e88'], [0.32, '#ffd51f']] as const) { g.fillStyle = col; g.beginPath(); g.arc(x, y, R * k, 0, 7); g.fill(); } else { /* fuera de la pantalla: una flecha dice para dónde */ const s = b[0] > 0 ? 1 : -1; x = W / 2 + s * (W / 2 - 60); y = H / 2; g.fillStyle = '#ffd51f'; g.beginPath(); g.moveTo(x + s * 34, y); g.lineTo(x - s * 14, y - 32); g.lineTo(x - s * 14, y + 32); g.fill(); }
    const m = 9 * this.o.mira + this.salpica * 12; g.lineWidth = 6; for (const col of ['#0c0a10', '#f4efe2']) { g.strokeStyle = col; g.beginPath(); for (const [a, e] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(W / 2 + a * m, H / 2 + e * m); g.lineTo(W / 2 + a * (m + 9 * this.o.mira), H / 2 + e * (m + 9 * this.o.mira)); } g.stroke(); g.lineWidth = 2.5; }
    g.textAlign = 'center'; const letra = (t: string, yy: number, px: number, col: string): void => { g.font = `700 ${px}px 'Barlow Condensed', sans-serif`; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#0c0a10'; g.strokeText(t, W / 2, yy); g.fillStyle = col; g.fillText(t, W / 2, yy); };
    letra(`TIRALE A LOS BLANCOS · ${this.n} / ${BLANCOS}`, 54, 32, '#f4efe2'); letra(`SENSIBILIDAD ${this.o.sensibilidad.toFixed(2)}`, H - 74, 34, '#ffd51f'); letra('RUEDA O ↑ ↓: CAMBIARLA · ESC: SALIR', H - 40, 20, '#f4efe2');
  }
}
