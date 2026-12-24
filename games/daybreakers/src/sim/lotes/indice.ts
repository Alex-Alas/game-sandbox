// Las salas que se dibujaron por tandas. Cada tanda trae sus fichas y sus nombres.
import * as l01 from './lote01.ts';
import * as l02 from './lote02.ts';
import * as l03 from './lote03.ts';
import * as l04 from './lote04.ts';
import * as l05 from './lote05.ts';
import * as l06 from './lote06.ts';
import * as l07 from './lote07.ts';
import * as l08 from './lote08.ts';
import * as l09 from './lote09.ts';
import * as l10 from './lote10.ts';
import type { Ficha } from '../tramos.ts';

const L = [l01, l02, l03, l04, l05, l06, l07, l08, l09, l10];
export const NUEVAS: Ficha[] = L.flatMap((l) => l.SALAS);
export const NOMBRES_NUEVOS: Record<string, string> = Object.assign({}, ...L.map((l) => l.NOMBRES));
