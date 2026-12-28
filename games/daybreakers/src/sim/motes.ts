// El mote que te pone el castillo al terminar: sale de lo que más hiciste en esa subida, contra lo que hace cualquiera. Se juntan en el cuaderno.
// En inglés y sin artículo, como todo lo que tiene nombre propio; el porqué va debajo, en español.
import type { Partida } from './partida.ts';

type Cuenta = Readonly<Record<string, number>>;
export interface Mote { id: string; nombre: string; texto: string; icono: string; /** De 1 para arriba, se lo ganó; cuanto más, más suyo es. */ mide: (g: Partida, de: (k: string) => number, min: number) => number }
const si = (x: boolean, n = 1): number => (x ? n : 0);
/** Tantas por minuto, con un mínimo de veces para que una casualidad no cuente. */
const tasa = (n: number, min: number, porMin: number, piso: number): number => (n < piso ? 0 : n / min / porMin);
export const MOTES: readonly Mote[] = [
  { id: 'nightcap', nombre: 'REGIME CHANGE', icono: 'bandera', texto: 'Diste el golpe. Quedó una silla vacía y nadie quiere sentarse.', mide: (g) => si(g.fin === 'gano', 3) },
  { id: 'minuto', nombre: 'LAST MINUTE', icono: 'reloj', texto: 'Diste el golpe con menos de un minuto de señal.', mide: (g) => si(g.fin === 'gano' && g.conReloj && g.reloj < 60, 6) },
  { id: 'gatuno', nombre: 'CAT PERSON', icono: 'e-gato', texto: 'Todo se cae a pedazos y te quedaste un rato con el gato.', mide: (_g, de) => si(de('gato:ronronea') > 0, 2.6) },
  { id: 'cerrajero', nombre: 'JAILBREAKER', icono: 'preso', texto: 'Donde había una jaula, quedó la puerta colgando.', mide: (g) => g.libres / 9 },
  { id: 'agitador', nombre: 'PUBLIC NUISANCE', icono: 'grito', texto: 'Tres salas enteras se te levantaron. El régimen pide tu nombre completo.', mide: (g) => g.alzadas / 3 },
  { id: 'magnicida', nombre: 'CROWN MOLDING', icono: 'corona', texto: 'Dejaste dos tronos vacíos en una sola vuelta.', mide: (g) => g.caidos.size / 1.6 },
  { id: 'devuelto', nombre: 'TAX RETURN', icono: 'e-ratero', texto: 'Le sacaste la bolsa a quien te sacaba los segundos.', mide: (_g, de) => de('ratero:cae') * 2.2 },
  { id: 'estirado', nombre: 'TALL ORDER', icono: 'jefe', texto: 'Tumbaste a un capo del doble de tu tamaño.', mide: (_g, de) => de('capo') * 2.4 },
  { id: 'altar', nombre: 'ALTAR EGO', icono: 'altar', texto: 'No hubo altar que no te cobrara.', mide: (_g, de) => de('altar') / 2 },
  { id: 'jefe', nombre: 'BOSSY', icono: 'e-fraguador', texto: 'Tres jefes en una sola vuelta.', mide: (g) => g.jefes / 3 },
  { id: 'pie', nombre: 'FOOTNOTE', icono: 'patada', texto: 'Dejaste la suela marcada en medio palacio.', mide: (_g, de, m) => tasa(de('patea'), m, 3.5, 8) },
  { id: 'volador', nombre: 'HEAD OVER HEELS', icono: 'puntera', texto: 'Entraste a las peleas con los dos pies por delante.', mide: (_g, de, m) => tasa(de('voladora:cuerpo') + de('voladora:bola'), m, 1.6, 4) },
  { id: 'remitente', nombre: 'RETURN TO SENDER', icono: 'espejo', texto: 'Lo que te tiraron volvió por donde vino.', mide: (_g, de, m) => tasa(de('muerte:devuelta'), m, 0.6, 3) },
  { id: 'parry', nombre: 'PARRY GOOD', icono: 'parry', texto: 'Esperaste el golpe hasta el último instante, y otra vez, y otra.', mide: (g, _de, m) => tasa(g.parrys, m, 1.8, 5) },
  { id: 'ejecutivo', nombre: 'EXECUTIVE DECISION', icono: 'verdugo', texto: 'Ninguno de los que se arrodillaron se levantó.', mide: (_g, de, m) => tasa(de('ejecuta'), m, 1.5, 4) },
  { id: 'olla', nombre: 'POT STIRRER', icono: 'caldero', texto: 'Donde había un caldero, hubo una explosión.', mide: (_g, de, m) => tasa(de('caldero'), m, 2.2, 5) },
  { id: 'frasco', nombre: 'JARHEAD', icono: 'e-tinaja', texto: 'No dejaste una sola tinaja sana.', mide: (_g, de, m) => tasa(de('anicos'), m, 8, 15) },
  { id: 'gong', nombre: 'GONG SHOW', icono: 'e-gong', texto: 'Tocaste el gong como si alguien fuera a salir a comer.', mide: (_g, de) => de('gong') / 4 },
  { id: 'riel', nombre: 'OFF THE RAILS', icono: 'riel', texto: 'Hiciste más camino por los rieles que por el piso.', mide: (_g, de, m) => tasa(de('riel'), m, 2, 6) },
  { id: 'pared', nombre: 'WALLFLOWER', icono: 'pared', texto: 'Las paredes te vieron pasar corriendo.', mide: (_g, de, m) => tasa(de('pared') + de('salto-pared') * 0.35, m, 11, 14) },
  { id: 'resbalon', nombre: 'SLIDE SHOW', icono: 'slide', texto: 'Cruzaste el palacio sentado.', mide: (_g, de, m) => tasa(de('slide'), m, 11, 20) },
  { id: 'gancho', nombre: 'HOOKED', icono: 'gancho', texto: 'Colgarte ya no es un recurso: es una costumbre.', mide: (_g, de, m) => tasa(de('gancho'), m, 5, 10) },
  { id: 'aire', nombre: 'AIRHEAD', icono: 'salto', texto: 'El suelo te vio poco.', mide: (_g, de, m) => tasa(de('salto-aire'), m, 32, 40) },
  { id: 'gravedad', nombre: 'GRAVITY ISSUES', icono: 'vertigo', texto: 'Te caíste. Después te volviste a caer.', mide: (g, _de, m) => tasa(g.caidas, m, 1.6, 4) },
  { id: 'choque', nombre: 'CRASH TEST', icono: 'choque', texto: 'Probaste todos los golpes del palacio con la cara.', mide: (_g, de, m) => tasa(de('herido'), m, 5, 10) },
  { id: 'impecable', nombre: 'CLEAN SHEETS', icono: 'escudo', texto: 'Cruzaste diez salas y apenas te despeinaron.', mide: (g, de) => si(g.paso >= 10 && de('herido') <= 2, 2.8) },
  { id: 'dorado', nombre: 'GOLDEN CHILD', icono: 'mediodia', texto: 'Sos lo más visto de BACKTALK.', mide: (_g, de) => de('dorada') / 8 },
  { id: 'veloz', nombre: 'FAST FORWARD', icono: 'velocidad', texto: 'Pasaste tan rápido que los carteles se dieron vuelta.', mide: (g) => g.velMax / 38 },
  { id: 'secreto', nombre: 'TRIAL AND ERROR', icono: 'sello', texto: 'Encontraste las salas selladas y les ganaste.', mide: (_g, de) => de('sello-abre') * 1.3 },
  { id: 'duo', nombre: 'PLUS ONE', icono: 'eslabon', texto: 'Cayeron más entre los dos que por separado.', mide: (g) => g.duos / 12 },
  { id: 'madruga', nombre: 'EARLY BIRD', icono: 'senal', texto: 'Llegaste, viste la entrada y ya te estabas yendo.', mide: (g) => si(g.paso < 3 && g.t < 100, 1.5) },
  { id: 'paseo', nombre: 'DROP-IN', icono: 'castillo', texto: 'Pasaste a saludar por el palacio. Nadie te pidió la entrada.', mide: () => 1 },
];
const POR = new Map(MOTES.map((m) => [m.id, m]));
export const mote = (id: string): Mote | undefined => POR.get(id);
/** Cómo se anota cada suceso en la cuenta; los que no están acá se cuentan por su nombre. */
export function clave(t: string, d: Record<string, unknown>): string { return t === 'ratero' || t === 'gato' ? `${t}:${String(d.q)}` : t === 'muerte' ? `${t}:${String(d.tipo)}` : t === 'voladora' ? `${t}:${String(d.que)}` : t; }
/** El de esta subida. Entre los que se ganó, los que todavía no tiene pesan más: así se van juntando. */
export function ponerMote(g: Partida, tiene: readonly string[] = []): Mote {
  const c: Cuenta = g.cuenta, min = Math.max(1, g.t / 60), de = (k: string): number => c[k] ?? 0; let mejor = MOTES[MOTES.length - 1], n = 0;
  for (const m of MOTES) { const x = m.mide(g, de, min), y = x < 1 ? 0 : x * (tiene.includes(m.id) ? 1 : 1.6) * (m.id === 'paseo' ? 0.5 : 1); if (y > n) { n = y; mejor = m; } } return mejor;
}

/** Cómo les dicen a los dos juntos. Sale solo del reparto que cuenta el anfitrión, así los dos leen lo mismo. */
export interface Dupla { nombre: string; texto: string; va: (total: number, menos: number, mas: number, duos: number, gano: boolean) => boolean }
export const DUPLAS: readonly Dupla[] = [
  { nombre: 'COUP DE DEUX', texto: 'Dieron el golpe a cuatro manos.', va: (_t, _a, _b, _d, gano) => gano },
  { nombre: 'HELLO GOODBYE', texto: 'Duraron lo que dura un saludo.', va: (t) => t < 10 },
  { nombre: 'CARRY ON LUGGAGE', texto: 'Uno cruzó el palacio. El otro fue de equipaje.', va: (_t, a, b) => b >= 4 * (a + 1) },
  { nombre: 'DOUBLE TAKE', texto: 'Casi todo lo que cayó, cayó por los dos.', va: (t, _a, _b, d) => d >= t * 0.5 },
  { nombre: 'PARALLEL LINES', texto: 'Cruzaron el mismo palacio y casi no se cruzaron.', va: (t, _a, _b, d) => d <= t * 0.08 },
  { nombre: 'EVEN STEVEN', texto: 'Mitad y mitad, sin discutir la cuenta.', va: (t, a, b) => b - a <= t * 0.08 },
  { nombre: 'MASS PRODUCTION', texto: 'Entre los dos vaciaron medio palacio.', va: (t) => t >= 180 },
  { nombre: 'PARTNERS IN CLIMB', texto: 'Dos latas, un palacio y ninguna buena idea.', va: () => true },
];
export function ponerDupla(c: { mias: number; suyas: number; duos: number }, gano: boolean): Dupla { return DUPLAS.find((d) => d.va(c.mias + c.suyas, Math.min(c.mias, c.suyas), Math.max(c.mias, c.suyas), c.duos, gano))!; }
