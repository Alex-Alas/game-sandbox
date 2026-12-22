// Estilo: matar en el aire, en la pared, variando y con el castillo. Da tiempo, carga el Tajo y es el puntaje.
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';

export const LETRAS = ['D', 'C', 'B', 'A', 'S'];
export class Estilo {
  /** Solo en el infinito: sube matando sin que te toquen y se desploma con cada golpe. */ pureza = 1;
  puntos = 0; total = 0; rango = 0; mejor = 0; carga = 0; private fresco = new Map<string, number>(); private tCadena = 9; cadena = 0;
  sumar(g: Partida, tipo: string, base: number): void {
    const E = N.estilo, j = g.jugador, f = this.fresco.get(tipo) ?? 1; let k = f;
    if (j.riel) k *= E.riel; else if (j.pared || j.surca) k *= E.pared; else if (!j.enSuelo) k *= E.aire; if (tipo === 'peligro') k *= E.peligro;
    this.cadena = this.tCadena < E.ventanaCadena ? this.cadena + 1 : 1; this.tCadena = 0; const p = (base * k + (this.cadena > 1 ? E.cadena : 0)) * j.mods.estilo;
    this.puntos = Math.min(E.max, this.puntos + p); this.total += p * (g.infinito ? this.pureza : 1); g.ganarXp(p); this.carga = Math.min(1, this.carga + p * E.cargaTajo); this.fresco.set(tipo, Math.max(E.frescoMin, f - E.fresco)); g.ev('estilo', { tipo, p: Math.round(p) });
  }
  /** Una baja más sin que te toquen. */
  limpia(): void { this.pureza = Math.min(N.infinito.multMax, this.pureza + N.infinito.sube); }
  golpe(): void { this.puntos *= 0.55; this.cadena = 0; this.pureza = Math.max(0.5, this.pureza * (1 - N.infinito.castigo)); }
  tick(g: Partida, dt: number): void {
    const E = N.estilo; this.tCadena += dt; this.puntos = Math.max(0, this.puntos - (E.baja + E.bajaPorRango * this.rango) * dt * (g.enemigos.length ? 1 : 0.35));
    for (const [k, v] of this.fresco) this.fresco.set(k, Math.min(1, v + E.frescoVuelve * dt));
    let r = 0; while (r + 1 < E.rangos.length && this.puntos >= E.rangos[r + 1]) r++; if (r !== this.rango) { g.ev('rango', { r, sube: r > this.rango }); this.rango = r; } this.mejor = Math.max(this.mejor, r);
  }
}
