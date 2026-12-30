// Una pieza del cuaderno sobre la mesa: el enemigo entero, girando despacio, por delante del castillo del título.
import { PerspectiveCamera, Scene } from 'three';
import { Enemigo, type Clave } from '../sim/enemigos.ts';
import { v3 } from '../sim/vec.ts';
import type { ClaseId } from '../sim/clases.ts';
import { Heroico } from './companero.ts';
import { ALTO, Figura } from './figuras.ts';
import { U } from './materiales.ts';

/** Cuánto ocupa cada uno, si no es lo mismo que su alto: [ancho a mostrar, altura del centro]. */
const MARCO: Partial<Record<Clave, [number, number]>> = { arpia: [3.4, 0.5], guiverno: [4.2, 1.1], anguila: [3.4, 0.5], vigia: [2.8, 0.5], plomada: [2.6, 0.9], veleta: [7.6, 1.3], astro: [7.6, 2.1], tipografa: [10.4, 3.7], aerostato: [11.6, 2.9], ancla: [9, 3.2], juez: [9, 3.1], nucleo: [4, 1.5], dia: [12.4, 3.2], campana: [7.4, 2.9], fraguador: [9.4, 3.6], rondana: [2.3, 0.8], desvelado: [2.9, 1], coro: [2.8, 0.9], nodriza: [4.9, 1.9], alfil: [3.6, 1.25], tintero: [2.8, 0.9], estatica: [2.9, 0.75], sahumador: [3.4, 1.1], rezagado: [2.9, 1], seta: [3, 0.85], armazon: [3, 1], ratero: [3, 0.95], gato: [1.35, 0.24], muela: [2.7, 0.8], devana: [2.7, 0.9] };
export class Muestra {
  escena = new Scene(); camara = new PerspectiveCamera(30, 1, 0.1, 200); private f: Figura | null = null; private h: Heroico | null = null; private e: Enemigo; private d = 10; private t = 0; private l: number; private y: number;
  constructor(k: Clave | `heroe:${ClaseId}`) { const c = k.startsWith('heroe:') ? (k.slice(6) as ClaseId) : null, m = c ? 'enjambre' : (k as Clave); this.e = new Enemigo(1, m, v3(), 0); this.e.estado = 'sigue'; this.e.enSuelo = true; if (c) { this.h = new Heroico(c); this.escena.add(this.h.raiz); this.l = 2.7; this.y = 1.02; } else { this.f = new Figura(m); this.escena.add(this.f.raiz); [this.l, this.y] = MARCO[m] ?? [ALTO[m] * 1.3, ALTO[m] * 0.48]; } }
  /** Ocupa la derecha de la pantalla; el texto va a la izquierda. */
  medir(w: number, h: number): void { this.camara.aspect = w / h; this.camara.setViewOffset(w, h, -w * 0.255, 0, w, h); const alto = Math.min(1, (w * 0.4) / h); this.d = this.l / 2 / (Math.tan(Math.PI / 12) * alto); this.camara.updateProjectionMatrix(); }
  exhibir(dt: number, quieta: boolean): void {
    const c = this.camara, d = this.d, s = U.uSol.value, a = Math.atan2(s.x, s.z) + 0.75, e = 0.2; if (!quieta) this.t += dt; c.position.set(Math.sin(a) * Math.cos(e) * d, this.y + Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d); c.lookAt(0, this.y, 0); c.position.y = this.y + Math.sin(e) * d;
    this.e.yaw = a + 0.35 + Math.sin(this.t * 0.4) * 0.7; this.e.t = 1 + this.t; this.f?.actualizar(this.e, quieta ? 0 : dt); if (this.h) { this.h.raiz.rotation.y = this.e.yaw; this.h.mover(quieta ? 0 : dt, 0, true, false, 0); }
  }
  liberar(): void { this.f?.mat.dispose(); this.h?.soltar(); } // las formas son de todos los enemigos: no se sueltan
}
