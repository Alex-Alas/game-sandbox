// La Veladora: enterró la noche para que el Día cupiera. Suelta polillas que buscan, planta velas y cambia de lugar con ellas.
// Con tres velas se cierra el círculo: lo que queda adentro se apaga de a poco.
import { HIERROS, type Clase, type ClaseId } from './clases.ts';
import type { Enemigo } from './enemigos.ts';
import type { Entrada } from './jugador.ts';
import { acabo, correr, empezar, marcar, pasar, pegar, terminar } from './cine.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { aSegmento } from './peligros.ts';
import { copia, dist, largo, mas, mirada, por, resta, unidad, v3, type V3 } from './vec.ts';

export interface Polilla { id: number; pos: V3; vel: V3; t: number }
export interface Vela { id: number; p: V3; n: V3; t: number }
export class Veladora implements Clase {
  id: ClaseId = 'veladora'; kit: readonly number[] = [0, 0]; arma = HIERROS.veladora[0]; get ocupa(): boolean { return !!this.misa; }
  polillas: Polilla[] = []; velas: Vela[] = []; private ids = 0; tPolilla = 9; tVela = 9; tTrueque = 9; private tCirculo = 0;
  /** El definitivo: cuántas velas había y desde dónde se cuenta. */ misa: { n: number; c: V3 } | null = null;
  get cerrado(): boolean { return this.velas.length >= 3; }

  tick(g: Partida, e: Entrada, dt: number): void {
    const j = g.jugador, dir = mirada(j.yaw, j.pitch); this.tPolilla += dt; this.tVela += dt; this.tTrueque += dt; for (const v of this.velas) v.t += dt;
    if (this.misa) { this.oficiar(g); return; } if (j.pulso.final && g.estilo.carga >= 1 && g.cercanosA(j.centro, N.vela.sala, 1).length) { const c = j.centro, ens = g.cercanosA(c, N.vela.sala, 14), C = N.cine.veladora; this.misa = { n: this.velas.length, c }; empezar(g, 'veladora', ens, N.vela.sala, ens.length); g.ev('misa', { p: c, dura: C.prepara + C.ronda + C.quieto }); return; } j.pulso.final = false;
    j.tick(g.mundo, e, dt, g.ev); if (j.toma('especial')) { if (this.kit[1] === 1) this.arder(g); else this.trocar(g, dir); }
    if (j.pulso.alt) { j.pulso.alt = false; this.plantar(g, dir); }
    this.volar(g, e, dir, dt); this.velas = this.velas.filter((v) => { const vive = v.t < N.vela.dura * (1 + 0.35 * j.mods.cera); if (!vive) g.ev('vela-fin', { id: v.id, p: v.p }); return vive; });
    if (this.cerrado && (this.tCirculo += dt) >= N.vela.cadencia) { this.tCirculo = 0; this.apagar(g); }
  }
  // ── Polillas: van solas hacia lo que tengas cerca de la mira ──
  private volar(g: Partida, e: Entrada, dir: V3, dt: number): void {
    const P = N.polilla, j = g.jugador, a = this.arma, q = j.mods;
    if ((e.fuego || j.pulso.fuego) && this.tPolilla > P.espera / (j.cadencia * a.ritmo)) { j.pulso.fuego = false; this.tPolilla = 0; const n = 1 + q.nube; for (let i = 0; i < n; i++) { const d = mirada(j.yaw + (i - (n - 1) / 2) * 0.14, j.pitch); this.polillas.push({ id: ++this.ids, pos: mas(j.ojo, d, 0.4), vel: por(d, P.velocidad * a.vel), t: 0 }); } g.ev('polilla'); }
    this.polillas = this.polillas.filter((o) => {
      o.t += dt; const u = unidad(o.vel); let meta: Enemigo | null = null, mejor = P.cono; for (const en of g.cercanosA(o.pos, P.busca, 8)) { const w = unidad(resta(en.centro, o.pos)), c = w.x * u.x + w.y * u.y + w.z * u.z; if (c > mejor) { mejor = c; meta = en; } }
      const v = largo(o.vel); if (meta) o.vel = por(unidad(mas(u, unidad(resta(meta.centro, o.pos)), P.gira * dt)), v);
      const d = unidad(o.vel), h = g.mundo.rayo(o.pos, d, v * dt), hasta = mas(o.pos, d, h ? h.t : v * dt);
      for (const en of g.enemigos) if (en.estado !== 'nace' && en.vida > 0 && aSegmento(en.centro, o.pos, hasta).d < en.radio + P.radio * q.radio * a.radio) { g.golpear(en, P.dano * a.dano * (this.adentro(en.centro) ? 1.5 : 1), 'polilla', d, o.pos); g.ev('polilla-muerde', { p: copia(hasta) }); return false; }
      o.pos = hasta; if (h) { g.ev('polilla-fin', { p: h.p }); return false; } return o.t < P.dura;
    });
  }
  // ── Velas ──
  apunta(g: Partida, dir: V3): { p: V3; n: V3 } | null { const h = g.mundo.rayo(g.jugador.ojo, dir, N.vela.alcance); return h && h.t > 1.5 && h.s.mat !== 'invisible' ? { p: h.p, n: h.n } : null; }
  private plantar(g: Partida, dir: V3): void {
    if (this.tVela < N.vela.espera) return; const a = this.apunta(g, dir); if (!a) { g.ev('vela-falla'); return; } this.tVela = 0;
    if (this.velas.length >= 3) { const v = this.velas.shift()!; g.ev('vela-fin', { id: v.id, p: v.p }); } this.velas.push({ id: ++this.ids, p: a.p, n: a.n, t: 0 }); g.ev('vela', { p: a.p, n: a.n }); if (this.cerrado) { this.tCirculo = N.vela.cadencia; g.ev('circulo', { ps: this.velas.map((v) => copia(v.p)) }); }
  }
  /** Dónde quedaría parada quien salga de una vela; null si no cabe. */
  private lugar(g: Partida, v: Vela): V3 | null { const p = mas(v.p, v.n, v.n.y > 0.5 ? 0.05 : 0.8); if (v.n.y < 0.5) p.y -= v.n.y < -0.5 ? 1.2 : 0.9; const pies = mas(p, v3(0, 1, 0), 0.1); return g.mundo.libre(mas(v.p, v.n, 0.3), pies) && g.mundo.libre(pies, mas(pies, v3(0, 1, 0), 1.75)) ? p : null; }
  private trocar(g: Partida, dir: V3): void {
    const j = g.jugador, V = N.vela; if (this.tTrueque < V.trueque) return; let v: Vela | null = null, b = V.cono; for (const o of this.velas) { const u = unidad(resta(o.p, j.ojo)), c = u.x * dir.x + u.y * dir.y + u.z * dir.z; if (c > b) { b = c; v = o; } }
    const p = v && this.lugar(g, v); if (!v || !p) { g.ev('vela-falla'); return; } this.tTrueque = 0; const de = copia(j.pos), s = Math.max(largo(j.vel), V.sale); if (j.riel) j.soltarRiel('cae', v3(), g.ev); if (j.barra) j.soltarBarra('cae', v3(), g.ev);
    j.pos = p; j.lanzar(v3(dir.x * s * 0.8 + v.n.x * 4, Math.max(5, dir.y * s), dir.z * s * 0.8 + v.n.z * 4)); j.recargarAire(); j.gracia = Math.max(j.gracia, 0.25);
    const r = V.estalla * (1 + 0.4 * j.mods.trueque); g.reventar(mas(de, v3(0, 1, 0), 1), V.radio, r, 'trueque'); g.reventar(mas(p, v3(0, 1, 0), 1), V.radio, r, 'trueque'); v.p = de; v.n = v3(0, 1, 0); v.t = 0; g.ev('trueque', { a: de, b: copia(p) });
  }
  /** Todas las velas a la vez, cada una una llamarada. */
  private arder(g: Partida): void { const V = N.candela; if (!this.velas.length || this.tTrueque < V.espera) { g.ev('vela-falla'); return; } this.tTrueque = 0; for (const v of this.velas) { g.ev('vela-fin', { id: v.id, p: v.p }); g.reventar(mas(v.p, v.n, 0.5), V.radio, V.dano * (1 + 0.4 * g.jugador.mods.trueque), 'trueque'); } this.velas = []; }
  // ── El círculo ──
  adentro(p: V3): boolean { if (!this.cerrado) return false; const [a, b, c] = this.velas.map((v) => v.p), l = (m: V3, n: V3): number => (n.x - m.x) * (p.z - m.z) - (n.z - m.z) * (p.x - m.x), x = l(a, b), y = l(b, c), z = l(c, a), h = [a.y, b.y, c.y]; return (x >= 0) === (y >= 0) && (y >= 0) === (z >= 0) && p.y > Math.min(...h) - 3 && p.y < Math.max(...h) + N.vela.alto; }
  private apagar(g: Partida): void { const m = g.jugador.mods, V = N.vela; for (const en of g.enemigos.slice()) if (en.vida > 0 && en.estado !== 'nace' && this.adentro(en.centro)) { g.ev('circulo-quema', { p: en.centro }); g.golpear(en, V.dano * (1 + 0.45 * m.circulo), 'circulo', v3(0, 1, 0)); if (!en.jefe) en.vel = por(en.vel, 0.4); } }
  /** La ronda enciende velas hasta donde llega, ni un metro más, y marca a cada quien que va a tocar. Un respiro, y las apaga todas de un soplo. */
  private oficiar(g: Partida): void {
    const q = this.misa!, V = N.vela, C = N.cine.veladora, c = q.c, f = g.cine!; g.jugador.vel = v3(); if (!correr(g)) return; if (!f.pego) { const l = g.cercanosA(c, V.sala, 14); if (l.length !== f.ens.length || l.some((e) => !f.ens.includes(e))) marcar(g, l); f.ens = l; } if (!acabo(g)) return;
    if (f.f === 'prepara') { pasar(g, 'ronda', C.ronda); return; } if (f.f === 'ronda') { pasar(g, 'quieto', C.quieto); return; }
    if (f.f === 'quieto') { for (const en of f.ens) g.golpear(en, V.responso + V.porVela * q.n * (1 + 0.4 * g.jugador.mods.responso), 'misa', unidad(resta(en.centro, c))); for (const v of this.velas) g.ev('vela-fin', { id: v.id, p: v.p }); this.velas = []; pasar(g, 'sale', C.sale); pegar(g, c, 1, C.para); g.ev('misa-fin', { p: c, n: f.ens.length }); return; }
    this.misa = null; terminar(g);
  }
  interrumpe(): void { this.misa = null; }
  para(): boolean { return false; }
  desvia(g: Partida, pos: V3): boolean { return this.cerrado && this.adentro(pos) && dist(pos, g.jugador.centro) < 1.5 && g.jugador.mods.circulo > 2; }
}
