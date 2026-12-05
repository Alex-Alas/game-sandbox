// Los tipos de daño (GDD §8, DD-37): CORTE, IMPACTO, FUEGO y SOMBRA. Lo que hace el héroe se multiplica con las
// Tuercas de daño y algunos Gambitos; lo que le llega, con las de resistencia. Sin dependencias de la sim (combat.ts
// y run.ts lo usan los dos).
import type { Cfg } from './params.ts';
import type { State } from './state.ts';

export type DType = 'corte' | 'impacto' | 'fuego' | 'sombra';
export const DTYPE_NAME: Record<DType, string> = { corte: 'CORTE', impacto: 'IMPACTO', fuego: 'FUEGO', sombra: 'SOMBRA' };

// Lo que pega el héroe, por fuente (las mismas de stats.dmgBy)
const DEAL: Record<string, DType> = {
  golpe: 'corte', clavada: 'corte', contra: 'corte', diagonal: 'corte', zarpazo: 'corte', jaque: 'corte',
  desvio: 'impacto', despeje: 'impacto', salto: 'impacto', lanzamiento: 'impacto', desgarro: 'impacto', derribo: 'impacto',
  reflejo: 'impacto', escudo: 'impacto', frenesi: 'impacto',
};
// Lo que le llega al héroe, por fuente (la pieza o lo que la lastimó); lo que no está es IMPACTO
const TAKE: Record<string, DType> = {
  sabueso: 'corte', tiro: 'corte', espinas: 'corte', verdugo: 'corte', fintero: 'corte', enjambre: 'corte',
  mortero: 'fuego', fatuo: 'fuego', fuego: 'fuego',
  flor: 'sombra', carcelero: 'sombra', rencor: 'sombra',
};
export const dealType = (src: string): DType | null => DEAL[src] ?? null;
export const takeType = (src: string): DType => TAKE[src] ?? 'impacto';
// Las contras del Alfil (y el tiro devuelto): las que dobla el Voto de silencio
const COUNTERS = new Set(['clavada', 'contra', 'diagonal', 'desvio', 'reflejo']);

// Multiplicador del daño (y la postura) que hace el héroe con esta fuente; 1 si no es del héroe
export function dealMul(s: State, c: Cfg, src: string): number {
  const ty = DEAL[src];
  if (!ty) return 1;
  const r = s.run;
  let m = 1 + 0.15 * (r.tuercas[ty] ?? 0) * c.TUERCA_K;
  if (r.gambits.includes('envenenado')) m *= 1.35;
  if (r.gambits.includes('voto') && COUNTERS.has(src)) m *= 2;
  return m;
}
// Multiplicador del daño que recibe el héroe de esta fuente (las resistencias tienen piso: nunca menos del 40 %)
export function takeMul(s: State, c: Cfg, src: string): number {
  const ty = takeType(src), r = s.run, k = ty === 'corte' || ty === 'impacto' ? 0.12 : 0.15;
  let m = Math.max(0.4, 1 - k * (r.tuercas['r_' + ty] ?? 0) * c.TUERCA_K);
  if (r.gambits.includes('envenenado')) m *= 1.35;
  return m;
}
