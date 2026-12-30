// Une el guardado de este equipo con el de la nube. Pura, y sin perder nada: da lo mismo quién se conectó primero y unir dos veces no cambia nada.
import { DESPENSA } from './sim/casa.ts';
import type { ClaseId } from './sim/clases.ts';
import { nuevo, REINOS, type Marca, type Progreso } from './progreso.ts';

/** Todo lo juntado en la vida, gastado o no. Solo crece, así que dice quién tiene la caja más llena sin duplicar pines. */
export const caudal = (p: Progreso): number => p.cera + p.casa.reduce((a, n, i) => a + DESPENSA[i].costos.slice(0, n).reduce((x, y) => x + y, 0), 0);
const junta = <T>(a: readonly T[], b: readonly T[]): T[] => [...new Set([...a, ...b])];
const menor = (a: number, b: number): number => (a && b ? Math.min(a, b) : a || b);
const marca = (a: Marca, b: Marca): Marca => ({ altura: Math.max(a.altura, b.altura), puntos: Math.max(a.puntos, b.puntos), victorias: Math.max(a.victorias, b.victorias), tiempo: menor(a.tiempo, b.tiempo) });
/** `mio` es el de este equipo: manda en opciones y teclas, que dependen del ratón y del monitor. En un equipo sin estrenar se traen las de la nube. */
export function unir(mio: Progreso, nube: Progreso): Progreso {
  const virgen = !mio.partidas && !mio.cuando, r = structuredClone(mio), n = structuredClone(nube), nuevo_ = n.cuando > r.cuando || virgen ? n : r, rico = caudal(n) === caudal(r) ? nuevo_ : caudal(n) > caudal(r) ? n : r;
  const f = nuevo(); f.opciones = virgen ? n.opciones : r.opciones; f.teclas = virgen ? n.teclas : r.teclas; f.cuando = Math.max(r.cuando, n.cuando); f.kits = nuevo_.kits; f.ultima = nuevo_.ultima; f.tropiezos = nuevo_.tropiezos; f.cera = rico.cera; f.casa = rico.casa;
  for (const m of ['normal', 'infinito', 'presagio'] as const) for (const c of Object.keys(f[m]) as ClaseId[]) f[m][c] = marca(r[m][c], n[m][c]);
  f.armas = junta(r.armas, n.armas); f.mejoras = junta(r.mejoras, n.mejoras); f.motes = junta(r.motes, n.motes); f.aprendido = junta(r.aprendido, n.aprendido); f.visitados = junta(r.visitados, n.visitados); f.jurados = junta(r.jurados, n.jurados); f.cuaderno = junta(r.cuaderno, n.cuaderno); f.tiranos = junta(r.tiranos, n.tiranos);
  f.dificultades = Math.max(r.dificultades, n.dificultades); f.partidas = Math.max(r.partidas, n.partidas); f.novedad = Math.max(r.novedad, n.novedad); for (const l of REINOS) { const k = Math.max(r.libres[l] ?? 0, n.libres[l] ?? 0); if (k) f.libres[l] = k; }
  const a = r.diario, b = n.diario, d = a.fecha >= b.fecha ? a : b; f.diario = a.fecha === b.fecha ? { fecha: a.fecha, puntos: Math.max(a.puntos, b.puntos), altura: Math.max(a.altura, b.altura), gano: a.gano || b.gano, veces: Math.max(a.veces, b.veces), racha: Math.max(a.racha, b.racha), mejor: Math.max(a.mejor, b.mejor) } : { ...d, mejor: Math.max(a.mejor, b.mejor) };
  return f;
}
