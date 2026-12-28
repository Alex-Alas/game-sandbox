// Lo escribe arte/portada.py: dónde va cada pedazo del dibujo roto, en porcentaje de 1600×900.
import type { LienzoId } from '../sim/lienzos.ts';
export const PEDAZOS: readonly (readonly [LienzoId, number, number, number, number])[] = [
  ['medianoche', 0.00, 0.00, 23.69, 41.56],
  ['crepusculo', 0.00, 35.11, 17.56, 47.67],
  ['cuento', 10.38, 0.00, 38.31, 82.44],
  ['sol', 40.25, 0.00, 31.62, 48.89],
  ['roja', 35.69, 43.89, 27.69, 38.33],
  ['damero', 64.69, 0.00, 35.31, 35.44],
  ['maqueta', 55.81, 27.56, 44.19, 55.11],
];
