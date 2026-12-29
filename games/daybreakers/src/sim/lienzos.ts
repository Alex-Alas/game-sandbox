// Los lienzos: cada sala está pintada en un mundo distinto y cruzar la puerta cambia de mundo.
// Acá vive lo que decide la simulación: qué mundo le toca a cada sala y qué regla trae. Cómo se ve cada uno está en render/estampa.ts, con los mismos ids.
import { Azar } from './azar.ts';
import type { Castillo } from './castillo.ts';
import type { Clave } from './enemigos.ts';

export type LienzoId = 'alba' | 'maqueta' | 'tinta' | 'ps1' | 'roja' | 'medianoche' | 'damero' | 'cuento' | 'crepusculo' | 'verde' | 'sol' | 'taller';
/** Los once que se reparten. `alba` es el castillo de siempre: la entrada, la cima y el museo. */
export const LIENZOS: readonly Exclude<LienzoId, 'alba'>[] = ['maqueta', 'tinta', 'ps1', 'roja', 'medianoche', 'damero', 'cuento', 'crepusculo', 'verde', 'sol', 'taller'];
/** Por dónde se empieza: los que se entienden solos. */
const AMABLES: readonly LienzoId[] = ['damero', 'cuento', 'sol', 'maqueta', 'crepusculo'];

export interface Regla {
  /** Cuánto pesa quien juega, y cuánto corre. */ pesa: number; prisa: number;
  /** Velocidad de los enemigos. */ ritmo: number;
  /** Daño que se recibe y que se hace. */ recibe: number; pega: number;
  /** Velocidad del reloj y cuánto rinde lo que cura. */ gasto: number; cura: number;
  /** Estilo que se junta. */ brillo: number;
  /** Golpes críticos de más. */ critico: number;
  /** Tinajas de más en la sala. */ tinajas: number;
  /** Qué deja una baja: una salpicadura de tinta, veneno en los de al lado o tiempo. */ baja: '' | 'tinta' | 'peste' | 'sangre';
  /** Quiénes salen más acá. */ cria: Partial<Record<Clave, number>>;
}
const LISA: Regla = { pesa: 1, prisa: 1, ritmo: 1, recibe: 1, pega: 1, gasto: 1, cura: 1, brillo: 1, critico: 0, tinajas: 0, baja: '', cria: {} };
/** Cada regla da algo y pide algo: lo que era cómodo en la sala anterior deja de serlo en esta. */
export const REGLA: Record<LienzoId, Regla> = {
  alba: LISA,
  maqueta: { ...LISA, tinajas: 7, cura: 0.8, cria: {} },
  tinta: { ...LISA, baja: 'tinta', ritmo: 1.1, brillo: 1.25, cria: {} },
  ps1: { ...LISA, recibe: 1.2, ritmo: 0.85, cura: 1.5, cria: { desvelado: 2.5 } },
  roja: { ...LISA, recibe: 1.25, pega: 1.4, baja: 'sangre', cria: { nodriza: 2 } },
  medianoche: { ...LISA, ritmo: 0.78, pega: 0.9, cria: { vigia: 2, coro: 2 } },
  damero: { ...LISA, pesa: 0.55, brillo: 1.15, cria: { plomada: 2, guardian: 1.5 } },
  cuento: { ...LISA, cura: 1.6, pega: 0.92, cria: { zarza: 2.5 } },
  crepusculo: { ...LISA, gasto: 0.55, cura: 0.75, cria: { arpia: 2, tirador: 1.6 } },
  verde: { ...LISA, baja: 'peste', gasto: 1.15, cria: { enjambre: 1.8, muela: 1.5 } },
  sol: { ...LISA, prisa: 1.16, ritmo: 1.15, brillo: 1.2, cria: { arpia: 1.8, mortero: 1.5 } },
  taller: { ...LISA, critico: 0.18, recibe: 1.1, cria: { muela: 2, guardian: 1.4 } },
};

/** El mundo principal de cada paso: bolsas barajadas de once, sin repetir en la juntura. */
export function turno(semilla: number, paso: number): LienzoId {
  const bolsa = (n: number): LienzoId[] => {
    const l: LienzoId[] = new Azar(semilla * 131 + n * 7919 + 3).baraja(LIENZOS);
    if (n === 0) for (let i = 0; i < 2; i++) { const j = l.findIndex((x, q) => q >= i && AMABLES.includes(x)); [l[i], l[j]] = [l[j], l[i]]; }
    return l;
  };
  const p = Math.max(0, paso - 1), n = Math.floor(p / LIENZOS.length), l = bolsa(n);
  // el último de la bolsa anterior no puede ser el primero de esta; se corrige siempre en la que empieza, así cada bolsa se calcula sola
  if (n > 0 && bolsa(n - 1).at(-1) === l[0]) [l[0], l[1]] = [l[1], l[0]];
  return l[p % LIENZOS.length];
}
/** El de la otra rama de una horqueta: distinto de los tres principales de alrededor y del que lo precede en su rama. */
function desvio(semilla: number, paso: number): LienzoId {
  const l = new Azar(semilla * 137 + 41).baraja(LIENZOS), no = [turno(semilla, paso - 1), turno(semilla, paso), turno(semilla, paso + 1)];
  const ops = l.filter((x, i) => i % 2 === paso % 2 && !no.includes(x)); return ops[Math.floor(paso / 2) % ops.length];
}
export function lienzoDe(k: Castillo, i: number): LienzoId {
  const c = k.tramos[i]; if (c?.lienzo) return c.lienzo; if (!c || c.paso === 0 || c.id === 'cima') return 'alba';
  return c.rama > 0 ? desvio(k.semilla, c.paso) : turno(k.semilla, c.paso);
}
