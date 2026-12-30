// Dos maneras de crecer que no son cartas al azar.
// GRABADOS: en MOTÍN y REVUELTA los enemigos traen lacre, que hay que saber romper. Las planchas para grabar se ganan peleando limpio, no por suerte, y se elige siempre entre los mismos cuatro.
// REIMPRESIÓN: en SIN FIN, cada dos jefes se puede volver a empezar sin mejoras a cambio de un atributo que queda para siempre y de un reloj más tranquilo.
import type { Oferta } from './mejoras.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';

export const GRABADO_IDS = ['g-filo', 'g-cuero', 'g-senal', 'g-pulso'] as const, ATRIBUTO_IDS = ['r-fuerza', 'r-tinta', 'r-senal', 'r-memoria'] as const;
/** Cuántas planchas pide el que sigue. */
export const costoDe = (g: Partida, id: string): number => g.mejoras.n(id) + 3;
export const conGrabados = (g: Partida): boolean => g.dif.furia > 0 && !g.pres && !g.o.paseo;
const REGION: Record<string, number> = { fragua: 0, viento: 1, temple: 2, filo: 3 };
/** Cuánto lacre traen los de acá: una capa por región, y una más en REVUELTA. */
export function lacre(g: Partida): number { if (!conGrabados(g)) return 0; const c = g.castillo.tramos[g.tramo], n = g.infinito ? Math.floor(g.paso / 9) : REGION[c?.region ?? 'fragua'] ?? 0; return Math.min(4, n + g.dif.furia - 1); }
/** Capas que todavía no se saben romper, y golpes que todavía no se saben aguantar. */
export const falta = (g: Partida, id: 'g-filo' | 'g-cuero'): number => Math.max(0, lacre(g) - g.mejoras.n(id));
export const frena = (g: Partida): number => 1 - N.lacre.frena * falta(g, 'g-filo');
export const duele = (g: Partida): number => 1 + N.lacre.duele * falta(g, 'g-cuero');
/** Terminó una pelea: se cobra según cuántos golpes entraron. `jefe`: era uno de los pisos de su torre. */
export function cobrarPlanchas(g: Partida, jefe = false): void {
  if (!conGrabados(g)) return; const h = g.golpesSala, n = (h === 0 ? 2 : h <= N.lacre.limpio ? 1 : 0) + (jefe ? 1 : 0); g.golpesSala = 0; if (n) { g.planchas += n; g.ev('planchas', { n, total: g.planchas, golpes: h }); } if (GRABADO_IDS.some((id) => g.mejoras.n(id) < 4 && costoDe(g, id) <= g.planchas) && (jefe || g.planchas >= N.lacre.junta)) g.ofrecer('grabado');
}
export function ofrecerGrabado(g: Partida): Oferta { return { motivo: 'grabado', ops: GRABADO_IDS.filter((id) => g.mejoras.n(id) < 4).map((id) => ({ id, costo: costoDe(g, id) })) }; }
export const ofrecerReimpresion = (): Oferta => ({ motivo: 'reimpresion', ops: ATRIBUTO_IDS.map((id) => ({ id, costo: 0 })) });
/** Cuántos grados de atributo vale lo que se entrega. */
export const grados = (g: Partida): number => Math.min(4, 1 + Math.floor(g.mejoras.sueltas / N.reimpresion.porGrado));
/** Vuelve a la hoja en blanco: se van las cartas y el nivel, quedan los grabados y los atributos. */
export function reimprimir(g: Partida, id: string): void {
  const n = grados(g); g.mejoras.borrar((x) => !x.startsWith('g-') && !x.startsWith('r-')); g.nivel = 1; g.xp = 0; g.base = g.paso; g.reimpresiones++; g.recortar(0); for (let i = 0; i < n; i++) g.dar(id); if (id === 'r-memoria') for (let i = 0; i < 1 + n; i++) g.ofrecer('rama'); g.sumarReloj(40); g.ev('reimprime', { n, id });
}
