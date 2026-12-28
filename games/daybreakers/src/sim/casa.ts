// La imprenta clandestina: lo que cada vuelta deja para la siguiente. Puro: números que entran, números que salen.
export interface Reserva { id: string; icono: string; nombre: string; texto: string; costos: readonly number[] }
export const DESPENSA: readonly Reserva[] = [
  { id: 'mecha', icono: 'senal', nombre: 'ANTENA ALTA', texto: '+8 s al empezar', costos: [30, 70, 140] },
  { id: 'sebo', icono: 'tinta', nombre: 'TINTA ESPESA', texto: 'Los golpes cuestan 8 % menos', costos: [40, 90, 170] },
  { id: 'pabilo', icono: 'mediodia', nombre: 'FRECUENCIA LIMPIA', texto: 'La señal se gasta 6 % más lento', costos: [40, 90, 170] },
  { id: 'filo', icono: 'katana', nombre: 'FILO HEREDADO', texto: 'Los enemigos aguantan 5 % menos', costos: [50, 110, 200] },
  { id: 'chispa', icono: 'nivel', nombre: 'CHISPA', texto: 'Se empieza eligiendo una mejora', costos: [120] },
];
export const AYUDA_TOPE = 5, sinCasa = (): number[] => DESPENSA.map(() => 0);
/** Niveles sanos, vengan de donde vengan (disco o enlace). */
export const casaDe = (x: unknown): number[] => DESPENSA.map((d, i) => { const n = Array.isArray(x) ? Number(x[i]) : 0; return Number.isFinite(n) ? Math.max(0, Math.min(d.costos.length, Math.round(n))) : 0; });
export const ayudaDe = (x: unknown): number => { const n = Number(x); return Number.isFinite(n) ? Math.max(0, Math.min(AYUDA_TOPE, Math.round(n))) : 0; };
/** Lo que la casa cambia en las reglas. `ayuda` son la mano que da el barrio a quien viene perdiendo. */
export function efecto(casa: readonly number[], ayuda = 0): { reloj: number; dano: number; gasto: number; vida: number; chispa: boolean } {
  const [m, s, p, f, c] = casaDe(casa), a = ayudaDe(ayuda); return { reloj: 8 * m + 4 * a, dano: (1 - 0.08 * s) * (1 - 0.08 * a), gasto: (1 - 0.06 * p) * (1 - 0.06 * a), vida: (1 - 0.05 * f) * (1 - 0.06 * a), chispa: c > 0 };
}
/** La cera que deja una subida: cuenta lo que se avanzó, no solo ganar. */
export const ceraDe = (r: { paso: number; jefes: number; bajas: number; fin: string | null; infinito: boolean; dificultad: number }): number => Math.max(3, Math.round((r.paso * 3 + r.jefes * 30 + Math.min(30, r.bajas / 3) + (r.fin === 'gano' ? 80 : 0)) * [1, 1.2, 1.5, 2][r.dificultad]));
