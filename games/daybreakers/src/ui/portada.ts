// Lo escribe arte/portada.py: dónde va cada panel de la página del título, en porcentaje de 1600×900.
import type { LienzoId } from '../sim/lienzos.ts';
export const PEDAZOS: readonly (readonly [LienzoId, number, number, number, number])[] = [
  ['medianoche', 0.00, 0.00, 21.12, 37.56],
  ['crepusculo', 0.00, 31.56, 16.88, 49.33],
  ['cuento', 10.75, 0.00, 36.12, 80.89],
  ['sol', 42.25, 0.00, 31.75, 45.11],
  ['roja', 39.50, 38.00, 28.81, 42.89],
  ['damero', 68.88, 0.00, 31.13, 36.22],
  ['maqueta', 62.88, 28.89, 37.12, 52.00],
];
