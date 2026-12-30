// Los males: castigos que no son daño. Manchan la vista, dan vuelta los controles, traban una habilidad o dejan sin aire.
// Todos duran poco, se ven en pantalla con su nombre y se acortan venciendo enemigos. Entre uno y otro siempre hay un respiro.
import type { Entrada } from './jugador.ts';
import type { Partida } from './partida.ts';

export type Mal = 'mancha' | 'reves' | 'cerrojo' | 'plomo' | 'hipo' | 'pasmo';
export const MALES: Record<Mal, { nombre: string; texto: string; icono: string; dura: number }> = {
  mancha: { nombre: 'TINTA EN LA LENTE', texto: 'La pantalla queda manchada', icono: 'e-calamar', dura: 4 },
  reves: { nombre: 'SEÑALES CRUZADAS', texto: 'Izquierda y derecha, adelante y atrás: todo al revés', icono: 'e-semaforo', dura: 3.5 },
  cerrojo: { nombre: 'BAJO LLAVE', texto: 'Sin impulso, sin especial y sin definitivo', icono: 'e-cerrojo', dura: 4 },
  plomo: { nombre: 'PIES DE PLOMO', texto: 'La carrera y el salto rinden menos', icono: 'plomo', dura: 3.5 },
  hipo: { nombre: 'HIPO', texto: 'Saltos que nadie pidió', icono: 'resorte', dura: 4 },
  pasmo: { nombre: 'PASMO', texto: 'Un instante sin poder moverse', icono: 'e-farsante', dura: 0.85 },
};
export interface Estado { /** Segundos que le quedan a cada uno. */ de: Partial<Record<Mal, number>>; /** Segundos en que no entra otro. */ inmune: number; hipo: number }
export const sano = (): Estado => ({ de: {}, inmune: 0, hipo: 0 });
/** Qué mal deja cada golpe, según quién pega. Los jefes, solo de la segunda etapa en adelante. */
const DEJA: Record<string, Mal> = { calamar: 'mancha', semaforo: 'reves', cerrojo: 'cerrojo', tinta: 'mancha' }, DEJA_JEFE: Record<string, Mal> = { tipografa: 'mancha', ancla: 'mancha', campana: 'reves', manecilla: 'reves', veleta: 'hipo', aerostato: 'plomo', juez: 'cerrojo', marea: 'plomo' };
export const malDe = (g: Partida, causa: string): Mal | null => DEJA[causa] ?? (g.jefe && g.jefe.fase > 0 ? DEJA_JEFE[causa] ?? null : null);
/** Contagia. Uno por vez, salvo la mancha, que puede sumarse a otro. */
export function aquejar(g: Partida, m: Mal, s = MALES[m].dura): boolean {
  const E = g.males; if (g.fin || g.rescate || (g.o.paseo && !g.practica) || g.pres) return false; const otro = (Object.keys(E.de) as Mal[]).some((k) => k !== 'mancha' && k !== m); if (m !== 'pasmo' && (E.inmune > 0 || (otro && m !== 'mancha'))) return false;
  E.de[m] = Math.max(E.de[m] ?? 0, s); g.ev('mal', { k: m, s, p: g.jugador.centro }); return true;
}
/** Corre los relojes. Al irse el último queda un respiro. */
export function sanar(g: Partida, dt: number): void { const E = g.males; E.inmune = Math.max(0, E.inmune - dt); let habia = false; for (const k of Object.keys(E.de) as Mal[]) { habia = true; const q = E.de[k]! - dt; if (q <= 0) { delete E.de[k]; g.ev('mal-fin', { k }); } else E.de[k] = q; } if (habia && !Object.keys(E.de).length) E.inmune = 3; }
/** Una baja despeja la cabeza. */
export const aliviar = (g: Partida, s: number): void => { for (const k of Object.keys(g.males.de) as Mal[]) if (k !== 'pasmo') g.males.de[k]! -= s; };
/** Lo que se quiso hacer, pasado por los males. No toca la entrada original. */
export function enredar(g: Partida, e: Entrada, dt: number): Entrada {
  const d = g.males.de; if (!d.reves && !d.cerrojo && !d.pasmo && !d.hipo && !d.plomo) return e; const q = { ...e };
  if (d.reves) { q.mx = -q.mx; q.mz = -q.mz; } if (d.cerrojo) q.impulso = q.especial = q.final = false; if (d.plomo) q.impulso = false;
  if (d.hipo) { g.males.hipo -= dt; if (g.males.hipo <= 0) { g.males.hipo = 0.9; q.salto = true; } }
  if (d.pasmo) { q.mx = q.mz = 0; q.salto = q.slide = q.fuego = q.alt = q.especial = q.impulso = q.patada = q.final = q.prestado = false; } return q;
}
