// Los cinco de cuerpo entero: se los ve en el cuaderno, en el afiche del título y cuando se sube de a dos. Sin rostro: los distingue lo que llevan en la cabeza y lo que cargan.
// Qué se ponen y cómo se pinta está en `vestuario.ts`; acá se los viste una sola vez y se los guarda.
import type { BufferGeometry, DataTexture } from 'three';
import type { ClaseId } from '../sim/clases.ts';
import { suavizar } from './figuras.ts';
import { vistiendo, type Vestido } from './maniqui.ts';
import { HIERRO, NOCHE, ROSA, TELA } from './oficio.ts';
import { HUESO } from './rayadas.ts';
import { VESTUARIO } from './vestuario.ts';
import { pesos } from './huesos.ts';

/** `cuerpo` va fijo, `cola` cuelga y llega tarde, `alma` es lo que brilla. `cuello`: de dónde cuelga la cola. */
export interface Heroe { cuerpo: () => BufferGeometry; cola: () => BufferGeometry; alma: () => BufferGeometry; cuello: number; color: number }
const puestos: Partial<Record<ClaseId, Vestido>> = {}, haciendo: Partial<Record<ClaseId, Generator<void, Vestido>>> = {};
function* vistiendose(c: ClaseId): Generator<void, Vestido> { const v = yield* vistiendo(VESTUARIO[c](), (n, p) => pesos(c, n, p)); yield; suavizar(v.cuerpo); suavizar(v.cola); return v; }
/** Un paso más de vestir a `c`. Devuelve si ya está listo. */
const paso = (c: ClaseId): boolean => { if (puestos[c]) return true; const r = (haciendo[c] ??= vistiendose(c)).next(); if (r.done) { puestos[c] = r.value; delete haciendo[c]; } return !!r.done; };
const puesto = (c: ClaseId): Vestido => { while (!paso(c)); return puestos[c]!; };
/** La piel pintada de cada uno, para su material y su contorno. */
export const pielDe = (c: ClaseId): DataTexture => puesto(c).piel;
/** Los viste en los ratos libres del navegador, antes de que alguien los pida: así abrir el cuaderno o que se sume alguien no traba. Mientras se juega (ratón fijo) espera. */
export function aprontar(): void {
  if (typeof requestIdleCallback !== 'function') return; const faltan = Object.keys(VESTUARIO) as ClaseId[];
  const rato = (d: IdleDeadline): void => { if (document.pointerLockElement) { setTimeout(() => requestIdleCallback(rato), 1000); return; } while (faltan.length && d.timeRemaining() > 6) if (paso(faltan[0])) faltan.shift(); if (faltan.length) requestIdleCallback(rato); }; requestIdleCallback(rato);
}
/** Lo mismo, de a pasos, para quien lo encarga detrás del telón. */ export function* vestir(c: ClaseId): Generator<void, void> { while (!paso(c)) yield; }
const heroe = (c: ClaseId, cuello: number, color: number): Heroe => ({ cuerpo: () => puesto(c).cuerpo, cola: () => puesto(c).cola, alma: () => puesto(c).alma, cuello, color });
export const HEROES: Record<ClaseId, Heroe> = { cazador: heroe('cazador', 1.42, TELA), artillera: heroe('artillera', 1.3, ROSA), pendulo: heroe('pendulo', 1.5, HIERRO), hilandera: heroe('hilandera', 1.4, HUESO), veladora: heroe('veladora', 1.36, NOCHE) };
