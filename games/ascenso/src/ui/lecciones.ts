// Aprender jugando: un gesto por vez, con su icono y su tecla, justo donde la piedra lo pide. Se va al hacerlo y no vuelve.
import type { Accion } from '../progreso.ts';
import type { Partida, Sucedido } from '../sim/partida.ts';
import { cercaDe, roza } from '../sim/rieles.ts';
import { dist } from '../sim/vec.ts';

interface Leccion { id: string; icono: string; teclas: Accion[]; veces: number; /** Sucesos que cuentan como hecho. */ hecho: string[]; cuando: (g: Partida) => boolean; tope?: number }
const cerca = (g: Partida, d: number): boolean => g.enemigos.some((e) => e.estado !== 'nace' && dist(e.pos, g.jugador.pos) < d), z = (g: Partida): number => { const c = g.castillo.tramos[g.tramo], p = g.jugador.pos; return Math.abs(c.q % 2 ? p.x - c.o.x : p.z - c.o.z); };
const DE_CLASE = { cazador: { alt: ['desvio', 'desvio'], especial: ['gancho', 'gancho'], final: ['tajo', 'tajo'], fuego: ['katana', 'corte'] }, artillera: { alt: ['escopeta', 'escopeta'], especial: ['planeo', ''], final: ['salva', 'salva'], fuego: ['cohete', 'cohete'] }, pendulo: { alt: ['lance', 'lance'], especial: ['clava', 'clava'], final: ['caza', 'caza'], fuego: ['disco', 'disco'] }, hilandera: { alt: ['hilo', 'hilo'], especial: ['jala', 'jala'], final: ['cierre', 'cierre'], fuego: ['aguja', 'aguja'] } } as const;
export class Lecciones {
  private l: Leccion[] = []; private va: Leccion | null = null; private n = 0; private t = 0; private descanso = 1; private el: HTMLElement; private pinta: (l: { icono: string; teclas: Accion[] }) => string; private aprendido: string[]; alAprender: () => void = () => {};
  constructor(el: HTMLElement, aprendido: string[], pinta: Lecciones['pinta']) { this.el = el; this.aprendido = aprendido; this.pinta = pinta; }
  empezar(g: Partida): void {
    const c = g.clase.id, K = DE_CLASE[c], raiz = (a: number, b: number) => (q: Partida): boolean => q.paso === 0 && z(q) >= a && z(q) < b; this.quitar(); this.descanso = 0.8;
    const l: Leccion[] = [
      { id: 'mover', icono: 'mover', teclas: ['adelante', 'izquierda', 'atras', 'derecha'], veces: 1, hecho: [], cuando: (q) => q.paso === 0 && q.t < 20 }, { id: 'salto', icono: 'salto', teclas: ['salto', 'salto'], veces: 1, hecho: ['salto-aire'], cuando: raiz(5, 20) },
      { id: `fuego-${c}`, icono: K.fuego[0], teclas: ['fuego'], veces: 2, hecho: [K.fuego[1]], cuando: (q) => cerca(q, 22) }, { id: 'pared', icono: 'pared', teclas: ['salto', 'adelante'], veces: 1, hecho: ['pared'], cuando: (q) => q.lev.mundo.solidos.some((s) => s.mat === 'correr' && Math.hypot(s.c.x - q.jugador.pos.x, s.c.z - q.jugador.pos.z) < 13 && Math.abs(s.c.y - q.jugador.pos.y) < 7), tope: 9 },
      { id: 'riel', icono: 'riel', teclas: ['salto'], veces: 1, hecho: ['riel'], cuando: (q) => q.jugador.rieles.some((r) => roza(r, q.jugador.pos, 11) && cercaDe(r, q.jugador.pos).d < 11), tope: 9 }, { id: 'slide', icono: 'slide', teclas: ['slide'], veces: 1, hecho: ['slide'], cuando: (q) => (q.paso === 0 && z(q) > 38) || q.paso > 0 }, { id: 'impulso', icono: 'impulso', teclas: ['impulso'], veces: 1, hecho: ['impulso', 'embiste'], cuando: (q) => q.paso > 0 },
      { id: `alt-${c}`, icono: K.alt[0], teclas: ['alt'], veces: 1, hecho: [K.alt[1]], cuando: (q) => q.paso > 0 && cerca(q, 26) },
      { id: `especial-${c}`, icono: K.especial[0], teclas: [c === 'artillera' ? 'salto' : 'especial'], veces: 1, hecho: [K.especial[1]], cuando: (q) => { const k = q.clase as any; return c === 'cazador' ? !!k.mira.gancho : c === 'artillera' ? !q.jugador.enSuelo && q.jugador.vel.y < -2 : c === 'hilandera' ? k.cosidos.size > 1 : k.disco.modo === 'va'; } },
      ...(c === 'hilandera' ? [{ id: 'honda', icono: 'honda', teclas: ['salto'] as Accion[], veces: 1, hecho: ['honda'], cuando: (q: Partida) => q.jugador.riel?.r.k === 'hilo' }] : []),
      { id: `final-${c}`, icono: K.final[0], teclas: ['final'], veces: 1, hecho: [K.final[1]], cuando: (q) => q.estilo.carga >= 1 && cerca(q, 40) }, { id: 'mapa', icono: 'mapa', teclas: [], veces: 1, hecho: [], cuando: (q) => q.castillo.tramos[q.tramo].id === 'horqueta', tope: 5 },
    ]; this.l = l.filter((x) => !this.aprendido.includes(x.id));
  }
  quitar(): void { this.va = null; this.el.hidden = true; }
  private listo(): void { const v = this.va!; this.aprendido.push(v.id); this.l = this.l.filter((x) => x !== v); this.el.classList.add('hecha'); this.va = null; this.descanso = 0.9; this.alAprender(); }
  suceso(s: Sucedido): void { if (this.va?.hecho.includes(s.t) && ++this.n >= this.va.veces) this.listo(); }
  actualizar(g: Partida, dt: number): void {
    if (this.va) { this.t += dt; const v = this.va, j = g.jugador; if ((v.id === 'mover' && this.t > 0.7 && j.rapidez > 6) || (v.id === 'mapa' && this.t > 4) || (v.id === 'especial-artillera' && (g.clase as any).planea)) { this.listo(); return; } if (this.t > (v.tope ?? 14)) { this.quitar(); this.descanso = 6; } return; }
    this.descanso -= dt; if (this.descanso > 0) return; if (!this.el.hidden) this.el.hidden = true; const v = this.l.find((x) => x.cuando(g)); if (!v) return; this.va = v; this.n = this.t = 0; this.el.innerHTML = this.pinta(v); this.el.classList.remove('hecha'); this.el.hidden = false;
  }
}
