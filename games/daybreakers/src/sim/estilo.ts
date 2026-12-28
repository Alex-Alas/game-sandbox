// Estilo: matar en el aire, en la pared, variando y con el castillo. Da tiempo, carga el Tajo y es el puntaje.
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';

export const LETRAS = ['D', 'C', 'B', 'A', 'S'];
/** Sucesos que cuentan como un movimiento para el flujo. */
export const MOVIMIENTOS = new Set(['salto-aire', 'pared', 'salto-pared', 'slide', 'impulso', 'riel', 'barra', 'trepa', 'surca', 'corriente-lanza', 'gancho', 'embiste', 'lance', 'bota']);
export class Estilo {
  /** Solo en el infinito: sube matando sin que te toquen y se desploma con cada golpe. */ pureza = 1;
  puntos = 0; total = 0; rango = 0; mejor = 0; carga = 0; private fresco = new Map<string, number>(); private tCadena = 9; cadena = 0;
  /** Cuánto fluye el movimiento, de 0 a 1. */ flujo = 0; /** Movimientos y combos logrados en la partida. */ combos = 0; private previos: string[] = []; private tMov = 9;
  /** Un movimiento: los que no repiten a los últimos suben el flujo y sostienen el rango. */
  mover(tipo: string): void {
    const F = N.flujo, nuevo = !this.previos.includes(tipo); this.flujo = Math.min(1, this.flujo + (nuevo ? F.nuevo : tipo === this.previos[0] ? 0 : F.visto));
    if (nuevo && this.puntos > 0) this.puntos = Math.min(N.estilo.max, this.puntos + F.puntos); this.previos = [tipo, ...this.previos.filter((x) => x !== tipo)].slice(0, F.memoria); this.tMov = 0;
  }
  /** Una baja recién salida de un movimiento. Repetir la misma pareja paga cada vez menos. */
  rematar(g: Partida, tipo: string): void {
    const F = N.flujo, mov = this.previos[0]; if (!mov || this.tMov > F.ventana || tipo === 'peligro' || tipo === 'brasa' || tipo === 'rayo') return; const k = this.fresco.get(`combo-${mov}-${tipo}`) ?? 1;
    this.combos++; this.sumar(g, `combo-${mov}-${tipo}`, F.combo); g.sumarReloj(F.tiempo * k); g.ev('combo', { mov, tipo, n: this.cadena });
  }
  sumar(g: Partida, tipo: string, base: number): void {
    const E = N.estilo, j = g.jugador, f = this.fresco.get(tipo) ?? 1; let k = f;
    if (j.riel) k *= E.riel; else if (j.pared || j.surca || j.barra) k *= E.pared; else if (!j.enSuelo) k *= E.aire; if (tipo === 'peligro') k *= E.peligro;
    if (!tipo.startsWith('combo-')) this.cadena = this.tCadena < E.ventanaCadena ? this.cadena + 1 : 1; this.tCadena = 0; const p = (base * k + (this.cadena > 1 && !tipo.startsWith('combo-') ? E.cadena + E.cadenaSube * Math.min(5, this.cadena - 2) : 0)) * j.mods.estilo * g.regla.brillo;
    this.puntos = Math.min(E.max, this.puntos + p); this.total += p * (g.infinito ? this.pureza : 1); g.ganarXp(p); if (!tipo.endsWith('misa')) this.carga = Math.min(1, this.carga + p * E.cargaTajo * (g.clase.id === 'veladora' ? N.vela.carga : 1)); this.fresco.set(tipo, Math.max(E.frescoMin, f - E.fresco)); g.ev('estilo', { tipo, p: Math.round(p) });
  }
  /** Una baja más sin que te toquen. */
  limpia(): void { this.pureza = Math.min(N.infinito.multMax, this.pureza + N.infinito.sube); }
  golpe(): void { this.flujo *= N.flujo.golpe; this.puntos *= 0.55; this.cadena = 0; this.pureza = Math.max(0.5, this.pureza * (1 - N.infinito.castigo)); }
  tick(g: Partida, dt: number): void {
    const E = N.estilo, F = N.flujo, j = g.jugador; this.tCadena += dt; this.tMov += dt; this.flujo = Math.max(0, this.flujo - (j.rapidez > F.corre || !j.enSuelo ? F.baja : F.frena) * dt); this.puntos = Math.max(0, this.puntos - (E.baja + E.bajaPorRango * this.rango) * dt * (g.dorada > 0 ? 0 : g.rivales.length ? 1 : 0.35) * (1 - F.retiene * this.flujo));
    for (const [k, v] of this.fresco) this.fresco.set(k, Math.min(1, v + E.frescoVuelve * dt));
    let r = 0; while (r + 1 < E.rangos.length && this.puntos >= E.rangos[r + 1]) r++; if (r !== this.rango) { g.ev('rango', { r, sube: r > this.rango }); this.rango = r; } this.mejor = Math.max(this.mejor, r);
  }
}
