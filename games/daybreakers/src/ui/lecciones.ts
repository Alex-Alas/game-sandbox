// Aprender jugando: un gesto por vez, con su icono y su tecla, justo donde la piedra lo pide. Se va al hacerlo y no vuelve.
import type { Accion } from '../progreso.ts';
import type { Partida, Sucedido } from '../sim/partida.ts';
import { cercaDe, roza } from '../sim/rieles.ts';
import { dist } from '../sim/vec.ts';
import { KIT, PATEA } from '../sim/clases.ts';

interface Leccion { id: string; icono: string; teclas: Accion[]; veces: number; /** Sucesos que cuentan como hecho. */ hecho: string[]; cuando: (g: Partida) => boolean; tope?: number; /** La tecla se sostiene. */ sosten?: boolean }
const cerca = (g: Partida, d: number): boolean => g.rivales.some((e) => e.estado !== 'nace' && dist(e.pos, g.jugador.pos) < d), z = (g: Partida): number => { const c = g.castillo.tramos[g.tramo], p = g.jugador.pos; return Math.abs(c.q % 2 ? p.x - c.o.x : p.z - c.o.z); };
const DE_CLASE = { cazador: { alt: ['desvio', 'desvio'], especial: ['gancho', 'gancho'], final: ['tajo', 'tajo'], fuego: ['katana', 'corte'] }, artillera: { alt: ['escopeta', 'escopeta'], especial: ['planeo', ''], final: ['salva', 'salva'], fuego: ['cohete', 'cohete'] }, pendulo: { alt: ['lance', 'lance'], especial: ['clava', 'clava'], final: ['caza', 'caza'], fuego: ['disco', 'disco'] }, hilandera: { alt: ['hilo', 'hilo'], especial: ['jala', 'jala'], final: ['cierre', 'cierre'], fuego: ['aguja', 'aguja'] }, veladora: { alt: ['vela', 'vela'], especial: ['trueque', 'trueque'], final: ['misa', 'misa'], fuego: ['farol', 'polilla'] } } as const;
export class Lecciones {
  private l: Leccion[] = []; private va: Leccion | null = null; private t = 0; private hechas = new Map<string, number>(); private vistas = new Map<string, number>(); private anda = 0; private descanso = 1; private el: HTMLElement; private pinta: (l: { icono: string; teclas: Accion[]; sosten?: boolean }) => string; private aprendido: string[]; alAprender: () => void = () => {};
  constructor(el: HTMLElement, aprendido: string[], pinta: Lecciones['pinta']) { this.el = el; this.aprendido = aprendido; this.pinta = pinta; }
  empezar(g: Partida): void {
    const c = g.clase.id, K = DE_CLASE[c], raiz = (a: number, b: number) => (q: Partida): boolean => q.paso === 0 && z(q) >= a && z(q) < b; this.quitar(); this.descanso = 0.8;
    const l: Leccion[] = [
      { id: 'mover', icono: 'mover', teclas: ['adelante', 'izquierda', 'atras', 'derecha'], veces: 1, hecho: [], cuando: (q) => q.paso === 0 && q.t < 20 }, { id: 'salto', icono: 'salto', teclas: ['salto', 'salto'], veces: 1, hecho: ['salto-aire'], cuando: raiz(5, 20) },
      { id: `fuego-${c}`, icono: K.fuego[0], teclas: ['fuego'], veces: 2, hecho: [K.fuego[1]], cuando: (q) => cerca(q, 22) }, { id: 'pared', icono: 'pared', teclas: ['salto', 'adelante'], veces: 1, hecho: ['pared'], cuando: (q) => q.lev.mundo.solidos.some((s) => s.mat === 'correr' && Math.hypot(s.c.x - q.jugador.pos.x, s.c.z - q.jugador.pos.z) < 13 && Math.abs(s.c.y - q.jugador.pos.y) < 7), tope: 6 },
      { id: 'riel', icono: 'riel', teclas: ['salto'], veces: 1, hecho: ['riel'], cuando: (q) => q.jugador.rieles.some((r) => roza(r, q.jugador.pos, 11) && cercaDe(r, q.jugador.pos).d < 11), tope: 6 }, { id: 'barra', icono: 'trapecio', teclas: ['salto'], veces: 1, hecho: ['barra-fin'], cuando: (q) => !!q.jugador.barra, tope: 6 }, { id: 'slide', icono: 'slide', teclas: ['slide'], veces: 1, hecho: ['slide'], cuando: (q) => (q.paso === 0 && z(q) > 38) || q.paso > 0 }, { id: 'impulso', icono: 'impulso', teclas: ['impulso'], veces: 1, hecho: ['impulso', 'embiste'], cuando: (q) => q.paso > 0 },
      { id: 'patada', icono: 'patada', teclas: ['patada'], veces: 1, hecho: ['patada', 'ejecuta'], cuando: (q) => q.enemigos.some((e) => (e.rendido > 0 || q.paso > 0) && e.estado !== 'nace' && dist(e.pos, q.jugador.pos) < 6) }, { id: 'voladora', icono: 'patada', teclas: ['patada'], veces: 1, sosten: true, hecho: ['voladora'], cuando: (q) => q.paso > 0 && q.patada.lista >= 1 && cerca(q, 11), tope: 6 }, { id: 'pisoton', icono: 'suela', teclas: ['salto', 'slide'], veces: 1, hecho: ['pisoton'], cuando: (q) => q.paso > 1 && !q.jugador.enSuelo && cerca(q, 14), tope: 5 },
      { id: `alt-${c}`, icono: c === 'artillera' ? KIT.artillera.alt[g.clase.kit[0]] : K.alt[0], teclas: ['alt'], veces: 1, hecho: [c === 'artillera' ? KIT.artillera.alt[g.clase.kit[0]] : K.alt[1]], cuando: (q) => q.paso > 0 && cerca(q, 26) },
      { id: `especial-${c}`, icono: K.especial[0], teclas: [c === 'artillera' ? 'salto' : 'especial'], veces: 1, hecho: [K.especial[1], 'cruza-fin'], cuando: (q) => { const k = q.clase as any; return c === 'cazador' ? (k.kit[1] === 1 ? cerca(q, 26) : !!k.mira.gancho) : c === 'artillera' ? !q.jugador.enSuelo && q.jugador.vel.y < -2 : c === 'hilandera' ? k.cosidos.size > 1 : c === 'veladora' ? k.velas.length > 0 : k.disco?.modo === 'va'; } },
      ...(g.presta.k || g.o.mundos ? [{ id: 'util', icono: 'p-taller', teclas: ['prestado'] as Accion[], veces: 2, hecho: ['presta'], cuando: (q: Partida) => !!q.presta.k && q.presta.carga >= 1 && cerca(q, 9) }] : []),
      { id: 'jaula', icono: 'preso', teclas: ['fuego'], veces: 1, hecho: ['libera'], cuando: (q) => q.enemigos.some((e) => e.k === 'preso' && e.vida > 0 && dist(e.pos, q.jugador.pos) < 9), tope: 5 },
      { id: 'senal', icono: 'mapa', teclas: ['senal'], veces: 1, hecho: ['senal'], cuando: (q) => !!q.socio && q.paso > 0, tope: 6 },
      ...(c === 'hilandera' ? [{ id: 'honda', icono: 'honda', teclas: ['salto'] as Accion[], veces: 1, hecho: ['honda'], cuando: (q: Partida) => q.jugador.riel?.r.k === 'hilo' }] : []),
      { id: `final-${c}`, icono: K.final[0], teclas: ['final'], veces: 1, hecho: [K.final[1]], cuando: (q) => q.estilo.carga >= 1 && cerca(q, 40) }, { id: 'mapa', icono: 'mapa', teclas: [], veces: 1, hecho: [], cuando: (q) => q.castillo.tramos[q.tramo].id === 'horqueta', tope: 5 },
          ...(c === 'artillera' && g.clase.kit[0] !== 1 ? [{ id: `parry-${c}`, icono: g.clase.kit[0] ? 'fuelle' : 'escopeta', teclas: ['alt'] as Accion[], veces: 1, hecho: ['parry'], cuando: (q: Partida) => q.enemigos.some((e) => !e.neutro && e.estado === 'prepara' && e.aviso > 0.2 && dist(e.pos, q.jugador.pos) < 5), tope: 2 }] : []),
    ]; this.l = l.filter((x) => !this.aprendido.includes(x.id) && (PATEA[c] || (x.id !== 'patada' && x.id !== 'voladora')));
  }
  quitar(): void { this.va = null; this.el.hidden = true; }
  private sabe(v: Leccion): void { this.aprendido.push(v.id); this.l = this.l.filter((x) => x !== v); if (this.va === v) { this.el.classList.add('hecha'); this.va = null; this.descanso = 0.7; } this.alAprender(); }
  /** Cuenta la acción aunque el cartel no esté puesto: lo que ya te sale no hace falta enseñarlo. */
  suceso(s: Sucedido): void { for (const x of this.l) if (x.hecho.includes(s.t)) { const n = (this.hechas.get(x.id) ?? 0) + 1; this.hechas.set(x.id, n); if (n >= x.veces) this.sabe(x); } }
  actualizar(g: Partida, dt: number): void {
    const j = g.jugador; if (j.enSuelo && j.rapidez > 6 && (this.anda += dt) > 0.7) { const m = this.l.find((x) => x.id === 'mover'); if (m) this.sabe(m); }
    if (this.va) { this.t += dt; const v = this.va; if ((v.id === 'mapa' && this.t > 4) || (v.id === 'especial-artillera' && (g.clase as any).planea)) { this.sabe(v); return; } if (this.t > (v.tope ?? 7)) { this.quitar(); this.descanso = 9; } return; }
    this.descanso -= dt; if (this.descanso > 0) return; if (!this.el.hidden) this.el.hidden = true; const v = this.l.find((x) => (this.vistas.get(x.id) ?? 0) < 2 && x.cuando(g)); if (!v) return; this.va = v; this.t = 0; this.vistas.set(v.id, (this.vistas.get(v.id) ?? 0) + 1); this.el.innerHTML = this.pinta(v.id === 'util' ? { ...v, icono: `p-${g.presta.k}` } : v); this.el.classList.remove('hecha'); this.el.hidden = false;
  }
}
