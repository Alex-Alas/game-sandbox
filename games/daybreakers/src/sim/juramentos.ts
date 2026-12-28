// Juramentos: reglas que uno se impone antes de entrar. Ninguna es «más vida enemiga»: cada una cambia cómo se juega, y sube el puntaje.
// Acá también se arma la edición de hoy: la misma semilla, clase y juramento para todos, sacados de la fecha que llega de afuera.
import { Azar } from './azar.ts';
import { CLASES, type ClaseId } from './clases.ts';

export type JuramentoId = 'marea' | 'suelo' | 'veloces' | 'cristal' | 'ayuno' | 'herrumbre' | 'hoja-corta' | 'forja-lenta';
export interface Juramento { id: JuramentoId; nombre: string; texto: string; /** Lo que suma al puntaje. */ premio: number }
export const JURAMENTOS: Juramento[] = [
  { id: 'marea', nombre: 'HIGH TIDE', texto: 'La marea nunca para', premio: 0.15 }, { id: 'suelo', nombre: 'HOT FEET', texto: 'Quedarse en el suelo quema', premio: 0.35 },
  { id: 'veloces', nombre: 'RUSH HOUR', texto: 'Las criaturas se mueven un tercio más rápido', premio: 0.3 }, { id: 'cristal', nombre: 'GLASS JAW', texto: 'Un solo golpe y termina', premio: 0.6 },
  { id: 'ayuno', nombre: 'FASTING', texto: 'Nada te cura', premio: 0.2 }, { id: 'herrumbre', nombre: 'RUSTY', texto: 'Subir de nivel no da mejoras', premio: 0.35 },
  { id: 'forja-lenta', nombre: 'SLOW BURN', texto: 'Las mejoras tardan el doble en llegar', premio: 0.25 },
  { id: 'hoja-corta', nombre: 'SHORT NOTICE', texto: 'La señal no pasa de 1:10', premio: 0.3 },
];
export const TOPE = 3;
export const juramento = (id: string): Juramento | undefined => JURAMENTOS.find((j) => j.id === id);
/** Deja solo los que existen, sin repetir y hasta el tope. */
export const jurar = (l: readonly string[]): JuramentoId[] => [...new Set(l)].filter((id): id is JuramentoId => !!juramento(id)).slice(0, TOPE);
export const premioDe = (l: readonly string[]): number => l.reduce((a, id) => a + (juramento(id)?.premio ?? 0), 1);

export interface Diario { fecha: string; semilla: number; clase: ClaseId; juramentos: JuramentoId[]; dificultad: number }
/** El castillo de una fecha escrita como «2026-01-31». El juramento de cristal queda afuera: un día entero no puede depender de un roce. */
export function diario(fecha: string): Diario {
  let h = 17; for (const c of fecha) h = (h * 31 + c.charCodeAt(0)) % 1000003; const az = new Azar(h * 7 + 3); az.sig();
  return { fecha, semilla: 1 + az.entero(99999), clase: az.de(CLASES), juramentos: [az.de(JURAMENTOS.filter((j) => j.id !== 'cristal')).id], dificultad: 1 };
}
