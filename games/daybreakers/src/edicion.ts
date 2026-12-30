// Qué trae esta edición del juego. La completa no recorta nada; la demo es el golpe entero con dos personajes. Todos los límites están acá.
// Se elige al compilar (EDICION=demo) y no es un candado: quien edite el código de la demo puede abrirla.
import type { ClaseId } from './sim/clases.ts';
import type { Progreso } from './progreso.ts';

declare const __EDICION__: string | undefined, __TIENDA__: string | undefined;
export const DEMO = typeof __EDICION__ !== 'undefined' && __EDICION__ === 'demo';
/** Dónde se compra. Vacía mientras no haya página: entonces no se muestra el botón. */
export const TIENDA = typeof __TIENDA__ !== 'undefined' && /^https:\/\//.test(__TIENDA__) ? __TIENDA__ : '';
export const DE_DEMO: readonly ClaseId[] = ['cazador', 'artillera'];
export const juega = (c: ClaseId, demo = DEMO): boolean => !demo || DE_DEMO.includes(c);
/** Lo que no está en la demo: dificultades de arriba, armas alternativas, otros modos, juramentos y la edición de hoy. */
export const TOPE_DIFICULTAD = 2;
/** Deja lo elegido dentro de lo que la edición permite. No toca récords ni desbloqueos: lo ganado en la demo sigue ganado. */
export function acotar(p: Progreso, demo = DEMO): Progreso {
  if (!demo) return p; const u = p.ultima; if (!juega(u.clase, true)) u.clase = DE_DEMO[0];
  u.arma = 0; u.infinito = u.presagio = false; u.juramentos = []; u.dificultad = Math.min(u.dificultad, TOPE_DIFICULTAD - 1); return p;
}
/** Si las reglas de un reto ajeno se pueden jugar en esta edición. */
export const alcanza = (r: { clase: ClaseId; arma?: number; dificultad?: number; infinito?: boolean; presagio?: boolean; juramentos?: readonly unknown[] }, demo = DEMO): boolean => !demo || (juega(r.clase, true) && !r.arma && !r.infinito && !r.presagio && !r.juramentos?.length && (r.dificultad ?? 1) < TOPE_DIFICULTAD);
