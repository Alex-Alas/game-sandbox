// Estilo «tinta» (en experimento). Arranca igual que el gris; se completa en la rama de este estilo.
import type { Estilo } from './tipos.ts';
import { GRIS } from './gris.ts';

export const TINTA: Estilo = { ...GRIS, id: 'tinta', nombre: 'TINTA', pitch: 'Por definir.' };
