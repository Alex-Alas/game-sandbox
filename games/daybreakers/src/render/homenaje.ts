// El primero que lo jugó en vivo. Un muñeco con un monitor por cabeza y sus auriculares, sentado frente a su transmisión, arriba de la puerta del fondo del museo.
// Está apagado hasta que se prenden sus tres antenas de una corrida; entonces sale al aire y se lo puede saludar a golpes.
import { CanvasTexture, Group, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry, SRGBColorSpace } from 'three';
import { ANTENAS, HOMENAJE } from '../sim/museo.ts';
import { v3, type V3 } from '../sim/vec.ts';
import { bloque, en, mt } from './forja.ts';
import { matEnemigo, matLuz } from './materiales.ts';
import { F } from './oficio.ts';
import { miembro } from './pellejos.ts';
import { Talla } from './talla.ts';

const MORADO = 0x7a3cff, ROSA = 0xff2e88, SOL = 0xffd51f, NEGRO = 0x1a1326, CREMA = 0xf4efe2, CIELO = 0x18d8f0;
const talla = (f: (x: Talla) => void, dato = 0): Talla => { const x = new Talla(); x.extra = [dato, 0, 0]; x.bisel = 0.03; f(x); return x; };
const rotulo = (w: number, h: number, f: (c: CanvasRenderingContext2D) => void): CanvasTexture => { const q = document.createElement('canvas'); q.width = w; q.height = h; f(q.getContext('2d')!); const t = new CanvasTexture(q); t.colorSpace = SRGBColorSpace; return t; };
export class Homenaje3D {
  raiz = new Group(); private muneco = new Group(); private brazo: Object3D; private pantalla: MeshBasicMaterial; private letrero: MeshBasicMaterial; private nieve: CanvasTexture; private saluda: CanvasTexture; private antenas: Group[] = []; private aire = 0; private salto = 0; private t = 0;
  constructor() {
    const mat = matEnemigo(1), pone = (g: Group, x: Talla): Mesh => { const m = new Mesh(x.geometria(), mat); g.add(m); return m; }, r = this.raiz; r.position.set(HOMENAJE.x, HOMENAJE.y, HOMENAJE.z); r.rotation.y = Math.PI; r.add(this.muneco);
    pone(r, talla((x) => { x.tinte(NEGRO); bloque(x, [[0, 1.5, 1.05], [0.12, 1.62, 1.15], [0.34, 1.5, 1.05]], 8, 4); x.tinte(MORADO); x.recta(0, 0.62, 0.85, 1.9, 0.09, 0.6); for (const s of [-1, 1]) x.recta(s * 0.86, 0.46, 0.85, 0.08, 0.3, 0.5); x.tinte(NEGRO); x.recta(0, 0.69, 0.92, 0.9, 0.04, 0.26); x.tinte(ROSA); x.recta(0.66, 0.71, 0.9, 0.14, 0.06, 0.2); x.tinte(SOL); en(x, mt(-0.68, 0.66, 0.9), () => { miembro(x, [[0, 0, 0], [0, 0.34, 0], [0.1, 0.5, -0.05]], [0.03, 0.025, 0.06], 6); }); }));
    // sentado, piernas al frente; el cuerpo es una campera con capucha
    pone(this.muneco, talla((x) => { x.tinte(MORADO); bloque(x, [[0.36, 0.34, 0.26], [0.7, 0.38, 0.28], [1.12, 0.3, 0.22], [1.2, 0.18, 0.16]], 8, 2.8); x.tinte(CREMA); x.recta(0, 0.78, 0.28, 0.3, 0.2, 0.03); x.tinte(NEGRO); for (const s of [-1, 1]) miembro(x, [[s * 0.17, 0.46, 0.1], [s * 0.2, 0.5, 0.52], [s * 0.2, 0.36, 0.62]], [0.13, 0.11, 0.09], 6); x.tinte(ROSA); for (const s of [-1, 1]) x.recta(s * 0.2, 0.36, 0.72, 0.17, 0.13, 0.28); x.tinte(MORADO); miembro(x, [[-0.33, 1.04, 0], [-0.46, 0.8, 0.2], [-0.32, 0.72, 0.52]], [0.11, 0.09, 0.07], 6); }));
    const cabeza = pone(this.muneco, talla((x) => { x.tinte(CREMA); x.bisel = 0.06; x.recta(0, 0, 0, 0.92, 0.72, 0.5); x.tinte(NEGRO); x.recta(0, 0, 0.24, 0.78, 0.58, 0.06); x.tubo([v3(-0.5, 0.02, 0), v3(-0.42, 0.46, 0), v3(0, 0.6, 0), v3(0.42, 0.46, 0), v3(0.5, 0.02, 0)], [0.05, 0.05, 0.05, 0.05, 0.05], 7, { ...F, pasos: 2 }); x.tinte(ROSA); for (const s of [-1, 1]) x.recta(s * 0.52, -0.02, 0, 0.14, 0.34, 0.3); x.tinte(NEGRO); miembro(x, [[-0.52, -0.12, 0.1], [-0.42, -0.36, 0.34], [-0.2, -0.36, 0.42]], [0.025, 0.025, 0.05], 6); })); cabeza.position.set(0, 1.6, 0);
    this.nieve = rotulo(64, 48, (c) => { for (let i = 0; i < 768; i++) { const k = Math.random() * 90; c.fillStyle = `rgb(${k},${k},${k + 20})`; c.fillRect((i % 32) * 2, Math.floor(i / 32) * 2, 2, 2); } }); this.saluda = rotulo(128, 96, (c) => { c.fillStyle = '#18d8f0'; c.fillRect(0, 0, 128, 96); c.fillStyle = '#1a1326'; for (const x of [30, 82]) c.fillRect(x, 26, 16, 24); c.beginPath(); c.arc(64, 58, 24, 0.15, Math.PI - 0.15); c.fill(); });
    this.pantalla = new MeshBasicMaterial({ map: this.nieve }); const p = new Mesh(new PlaneGeometry(0.72, 0.52), this.pantalla); p.position.set(0, 0, 0.29); cabeza.add(p); const b = new Group(); b.position.set(0.33, 1.04, 0); pone(b, talla((x) => { x.tinte(MORADO); miembro(x, [[0, 0, 0], [0.18, 0.18, 0.08], [0.24, 0.5, 0.14]], [0.11, 0.09, 0.07], 6); x.tinte(CREMA); x.recta(0.25, 0.6, 0.15, 0.16, 0.18, 0.09); })); this.muneco.add(b); this.brazo = b;
    this.letrero = new MeshBasicMaterial({ map: rotulo(1024, 256, (c) => { c.fillStyle = '#1a1326'; c.fillRect(0, 0, 1024, 256); c.fillStyle = '#ff2e88'; c.fillRect(24, 60, 250, 136); c.fillStyle = '#fff'; c.font = '86px Recorte4, Impact, sans-serif'; c.textBaseline = 'middle'; c.fillText('VIVO', 48, 132); c.font = '108px Recorte1, Impact, sans-serif'; c.fillStyle = '#ffd51f'; c.fillText('byRoxter', 312, 100); c.font = '44px Recorte4, Arial, sans-serif'; c.fillStyle = '#f4efe2'; c.fillText('PRIMERA TRANSMISIÓN EN VIVO', 314, 196); }), color: 0x3a3448 }); const l = new Mesh(new PlaneGeometry(4.4, 1.1), this.letrero); l.position.set(0, 2.9, -0.1); r.add(l);
    for (const a of ANTENAS) { const g = new Group(); g.position.set(a.x - HOMENAJE.x, a.y - HOMENAJE.y, a.z - HOMENAJE.z); g.position.x *= -1; g.position.z *= -1; const x = talla((q) => { q.tinte(CREMA); q.tubo([v3(0, -0.5, 0), v3(0, 0.5, 0)], [0.05, 0.03], 6, { ...F, pasos: 1 }); q.tinte(ROSA); bloque(q, [[0.42, 0.01, 0.01], [0.62, 0.2, 0.2], [0.82, 0.01, 0.01]], 6, 2); }); g.add(new Mesh(x.geometria(), mat)); for (const [i, h] of [ROSA, CIELO].entries()) { const o = new Mesh(new PlaneGeometry(0.9 + i * 0.5, 0.06), matLuz(h, 1.6)); o.position.y = 0.62; o.name = 'onda'; g.add(o); } this.antenas.push(g); r.add(g); }
  }
  /** `n`: antenas prendidas. `aire`: ya transmite. */
  cuadro(dt: number, prendidas: ReadonlySet<number>, aire: boolean): void {
    this.t += dt; this.aire += ((aire ? 1 : 0) - this.aire) * Math.min(1, dt * 5); this.salto = Math.max(0, this.salto - dt * 1.8); const t = this.t, on = this.aire > 0.5; this.pantalla.map = on ? this.saluda : this.nieve; if (!on) this.nieve.offset.set(Math.floor(t * 12) * 0.37 % 1, Math.floor(t * 12) * 0.61 % 1); this.letrero.color.setHex(on ? 0xffffff : 0x3a3448);
    const s = Math.sin(this.salto * Math.PI) * 0.5; this.muneco.position.y = 0.02 + s + (on ? Math.abs(Math.sin(t * 5)) * 0.04 : 0); this.muneco.rotation.set(on ? 0 : 0.22, this.salto * Math.PI * 2, on ? Math.sin(t * 2.5) * 0.06 : 0); this.brazo.rotation.z = on ? Math.sin(t * 9) * 0.45 : -2.2;
    this.antenas.forEach((g, i) => { const si = prendidas.has(i) || on; g.rotation.y = t * (si ? 3 : 0.8); g.children.forEach((o) => { if (o.name === 'onda') o.scale.setScalar(si ? 1 + 0.5 * ((t * 2) % 1) : 0.5); }); });
  }
  /** Lo tocaron: da una vuelta en el aire. */ saludar(): void { this.salto = 1; }
  get lugar(): V3 { return HOMENAJE; }
}
