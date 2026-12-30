// El laboratorio por dentro: quién se lleva, qué se pone enfrente, qué mejoras y en qué reino. Todo se cambia desde un panel y nada se anota.
import type { Mando } from './entrada.ts';
import type { Progreso } from './progreso.ts';
import type { ClaseId } from './sim/clases.ts';
import type { Clave } from './sim/enemigos.ts';
import { alFondo, invocar, solo } from './sim/laboratorio.ts';
import type { LienzoId } from './sim/lienzos.ts';
import { mejora } from './sim/mejoras.ts';
import { Partida } from './sim/partida.ts';
import { copia, v3, type V3 } from './sim/vec.ts';

export interface Ayudas { poner: (p: Partida) => void; colocar: (p: V3, yaw: number) => void; partida: () => Partida; mando: Mando; progreso: Progreso; /** Tapa la pantalla mientras se levanta la sala. */ tapar: (f: () => void) => void; /** Cruzó la puerta del fondo. */ museo: () => void }
export class Laboratorio {
  private a: Ayudas; clase: ClaseId; arma: number; kit: [number, number]; reino: LienzoId = 'taller'; mejoras = new Map<string, number>(); /** Los golpes duelen; el reloj corre. */ duele = false; reloj = false; private el = document.createElement('div'); private yendo = false; private dicho = 0;
  /** Con `p` se queda en la sala donde terminó el tutorial; si no, levanta una. */
  constructor(a: Ayudas, p?: Partida) { this.a = a; const u = a.progreso.ultima; this.clase = u.clase; this.arma = u.arma; this.kit = [...a.progreso.kits[u.clase]] as [number, number]; this.el.id = 'lab'; document.querySelector('#hud')!.append(this.el); if (p) this.aplicar(p); else this.montar(false); this.cartel(); }
  private cartel(): void { this.el.innerHTML = '<b>LABORATORIO</b><span><kbd>ENTER</kbd> personajes, enemigos, mejoras, reinos y técnicas</span><small>Por la puerta del fondo se va al museo</small>'; }
  /** Un aviso corto en el mismo lugar. */ decir(t: string): void { this.el.innerHTML = `<b>${t}</b>`; this.dicho = 3; }
  private aplicar(p: Partida): void { p.practica = this.duele; p.conReloj = this.reloj; if (this.reloj) p.reloj = 90; for (const [id, n] of this.mejoras) for (let i = 0; i < n; i++) p.dar(id); p.vaciar(); }
  /** Levanta la sala de nuevo con lo elegido, y deja a quien juega donde estaba. */
  montar(tapa = true): void {
    const era = this.a.partida(), o = era.castillo.tramos[era.tramo], q = o?.id === 'laboratorio' ? { p: v3(era.jugador.pos.x - o.o.x, era.jugador.pos.y - o.o.y + 0.05, era.jugador.pos.z - o.o.z), yaw: this.a.mando.yaw } : null, f = (): void => { const p = new Partida({ semilla: 1, clase: this.clase, arma: this.arma, kit: this.kit, castillo: solo(), lienzo: this.reino, conEnemigos: false, paseo: true, cartel: { nombre: 'MUSEO', texto: 'Todas las salas, en maqueta y por dentro' } }); this.aplicar(p); this.a.poner(p); if (q && q.p.z < 70) this.a.colocar(copia(q.p), q.yaw); };
    if (tapa) this.a.tapar(f); else f();
  }
  personaje(c: ClaseId): void { if (c === this.clase) return; this.clase = c; this.arma = 0; this.kit = [...this.a.progreso.kits[c]] as [number, number]; for (const id of [...this.mejoras.keys()]) { const m = mejora(id); if (m.clase && m.clase !== c) this.mejoras.delete(id); } this.montar(); }
  mundo(l: LienzoId): void { if (l === this.reino) return; this.reino = l; this.montar(); }
  llamar(k: Clave): boolean { return invocar(this.a.partida(), k); }
  limpiar(): void { const g = this.a.partida(); for (const e of g.rivales) g.golpear(e, 1e6, 'gira', v3(0, 1, 0)); g.bolas = []; g.zonas = []; g.ondas = []; }
  /** Suma una copia; pasada la última, la saca entera. */
  poner(id: string): number { const n = this.mejoras.get(id) ?? 0, m = mejora(id), g = this.a.partida(); if (n >= m.max) { this.mejoras.delete(id); g.mejoras.tiene.delete(id); g.jugador.mods = g.mejoras.mods(); return 0; } this.mejoras.set(id, n + 1); g.dar(id); return n + 1; }
  sinMejoras(): void { const g = this.a.partida(); this.mejoras.clear(); g.mejoras.tiene.clear(); g.jugador.mods = g.mejoras.mods(); }
  golpes(si: boolean): void { this.duele = si; this.a.partida().practica = si; }
  correReloj(si: boolean): void { this.reloj = si; const g = this.a.partida(); g.conReloj = si; if (si) g.reloj = 90; }
  /** Una vez por cuadro. */
  cuadro(dt: number): void { const g = this.a.partida(); g.xp = 0; g.recortar(0); g.estilo.carga = Math.max(g.estilo.carga, 0.5); if (this.dicho > 0 && (this.dicho -= dt) <= 0) this.cartel(); if (!this.yendo && alFondo(g)) { this.yendo = true; this.a.museo(); } }
  cerrar(): void { this.el.remove(); }
}
