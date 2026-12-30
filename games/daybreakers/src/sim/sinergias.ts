// Las mejoras que juntan dos cosas del equipo de cada personaje. Ninguna toca los números de las habilidades: miran lo que se acaba de hacer
// (un parry, una vela, atajar la rueda) y cambian cuánto pega lo que sigue. Los textos están en mejoras.ts.
import { Artillera, Cazador, Pendulo } from './clases.ts';
import type { Enemigo } from './enemigos.ts';
import { Hilandera } from './hilandera.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { Veladora } from './veladora.ts';
import { resta, unidad } from './vec.ts';

/** Lo que dura cada ventana y lo que se lleva contado. Se borra al renacer. */
export interface Sinergia { /** Segundos que quedan para el corte que sigue al gancho. */ soga: number; /** Golpes cargados por un parry, y hasta cuándo. */ paga: number; tPaga: number; /** Cortes seguidos sin pisar. */ vuelo: number; /** Veces que se atajó la rueda, y hasta cuándo valen. */ cuerda: number; tCuerda: number; /** Golpes de rueda desde la última campanada. */ toques: number; /** El lance cargó el próximo tiro. */ peso: number; tCorre: number; /** Enemigos marcados por la escopeta o el trueque: hasta qué segundo. */ marca: Map<number, number>; dentro: boolean }
export const sinergiaNueva = (): Sinergia => ({ soga: 0, paga: 0, tPaga: 0, vuelo: 0, cuerda: 0, tCuerda: 0, toques: 0, peso: 0, tCorre: 0, marca: new Map(), dentro: false });
const S = N.sinergia;
/** Pasa el tiempo. */
export function sinergiar(g: Partida, dt: number): void {
  const s = g.sin, j = g.jugador, m = j.mods, c = g.clase; s.soga = Math.max(0, s.soga - (m.filoEterno ? 0 : dt)); if (!m.filoEterno && s.paga && (s.tPaga -= dt) <= 0) s.paga = 0; if (s.cuerda && (s.tCuerda -= dt) <= 0) s.cuerda = 0; if (j.enSuelo) s.vuelo = 0;
  if (s.marca.size && g.t % 1 < dt) for (const [id, t] of s.marca) if (t < g.t) s.marca.delete(id);
  if (m.lanzadera && c instanceof Hilandera && j.riel?.r.k === 'hilo' && (s.tCorre -= dt) <= 0) { s.tCorre = S.corre; c.tJala += 0.5 * m.lanzadera; for (const en of g.cercanosA(j.centro, 26, 1 + m.lanzadera)) { g.ev('salta', { a: j.centro, b: en.centro }); g.golpear(en, S.aguja, 'aguja', unidad(resta(en.centro, j.centro))); c.hebra(en, 1); } }
}
/** Algo que acaba de hacer quien juega. */
export function oir(g: Partida, t: string): void {
  const s = g.sin, m = g.jugador.mods, c = g.clase;
  if (t === 'gancho-fin' && m.soga) s.soga = S.soga; else if (t === 'parry' && m.contragolpe) { s.paga = S.paga; s.tPaga = S.tPaga; } else if (t === 'atrapa' && m.cuerda) { s.cuerda = Math.min(S.cuerdas, s.cuerda + 1); s.tCuerda = S.tCuerda; } else if (t === 'lance-fin' && m.contrapeso) s.peso = 1; else if (t === 'disco' && s.peso) s.peso = 2; else if (t === 'atrapa') s.peso = s.peso === 2 ? 0 : s.peso;
  else if (t === 'vela' && m.aquelarre && c instanceof Veladora) c.tTrueque += 1;
}
/** Por cuánto se multiplica este golpe. */
export function empujar(g: Partida, en: Enemigo, tipo: string): number {
  const s = g.sin, j = g.jugador, m = j.mods, c = g.clase; let k = 1; if (!m.sinergia) return 1;
  if (c instanceof Cazador) { const corte = tipo === 'corte' || tipo === 'remate'; if (corte && s.soga > 0) k *= 1 + S.sogaPega * m.soga; if ((corte || tipo === 'embiste' || tipo === 'cruza') && s.paga > 0) k *= 1 + S.pagaPega * m.contragolpe; if (corte && m.sinSuelo && !j.enSuelo) k *= 1 + S.sinSuelo * m.sinSuelo * Math.min(6, s.vuelo); }
  else if (c instanceof Artillera) { if (tipo === 'explosion') { if (m.sobrecarga && !j.enSuelo) k *= 1 + S.sobrecarga * m.sobrecarga; if (m.metralla && (s.marca.get(en.id) ?? 0) > g.t) k *= 1 + S.metralla * m.metralla; } }
  else if (c instanceof Pendulo) { if (m.cuerda) k *= 1 + S.cuerda * m.cuerda * s.cuerda; if (tipo === 'disco' && s.peso === 2) k *= 1 + S.peso * m.contrapeso; }
  else if (c instanceof Hilandera) { if (m.red) k *= 1 + S.red * m.red * Math.min(4, g.tejido.filter((r) => !r.ajeno).length); if (m.alfiler && (c.cosidos.get(en.id)?.n ?? 0) >= S.hebras) k *= 1 + S.alfiler * m.alfiler; }
  else if (c instanceof Veladora) { if (m.procesion) k *= 1 + S.procesion * m.procesion * c.velas.length * (m.aquelarre ? 2 : 1); if (m.mechaDoble && en.arde > 0) k *= 1 + S.arde * m.mechaDoble; }
  return k;
}
/** El golpe ya entró. `muerto`: además lo terminó. */
export function cobrarGolpe(g: Partida, en: Enemigo, tipo: string, muerto: boolean): void {
  const s = g.sin, j = g.jugador, m = j.mods, c = g.clase; if (!m.sinergia || s.dentro) return; s.dentro = true; // lo que revienta acá no vuelve a contar
  try {
    if (c instanceof Cazador) { if (tipo === 'corte' || tipo === 'remate') { if (s.soga > 0) s.soga = 0; if (s.paga > 0) s.paga--; if (!j.enSuelo) s.vuelo++; if (tipo === 'remate' && m.estocada) c.apurar(0.5 * m.estocada); } }
    else if (c instanceof Artillera) { if (tipo === 'escopeta' || tipo === 'fuelle') { if (m.metralla) s.marca.set(en.id, g.t + S.tMarca); } else if (tipo === 'explosion') { if (m.recambio) c.tEscopeta += S.recambio * m.recambio; if (muerto && m.infierno && (s.marca.get(en.id) ?? 0) > g.t) g.reventar(en.centro, 6.5, 120, 'detona'); } }
    else if (c instanceof Pendulo) { if (tipo === 'disco' && m.campanada && ++s.toques >= (m.medianoche ? 5 : S.toques)) { s.toques = 0; g.reventar(en.centro, S.campanaR * (m.medianoche ? 1.6 : 1), S.campana * m.campanada, 'choque'); g.ev('gong', { p: en.centro }); } }
    else if (c instanceof Hilandera) { if (m.tapiz && tipo === 'hilo') c.hebra(en, 2); }
    else if (c instanceof Veladora) { if (tipo === 'trueque' && m.mechaDoble) { en.arde = N.mejora.dura + 1; en.ardeDano = Math.max(en.ardeDano, N.mejora.brasa * (1 + m.mechaDoble) * m.dano); } if (tipo === 'polilla' && m.sonambula) { for (const v of c.velas) v.t = Math.max(0, v.t - 0.35 * m.sonambula); if (muerto) c.tTrueque += 0.8 * m.sonambula; } }
  } finally { s.dentro = false; }
}
