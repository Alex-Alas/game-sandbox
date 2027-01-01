// La Hilandera: agujas que cosen, hilos de acero por los que se corre y que cortan a quien los cruza, y una mano que jala todo junto.
// Un hilo es un riel como cualquier otro, solo que lo tiende ella, dura poco y la dispara como una honda.
import { HIERROS, type Clase, type ClaseId } from './clases.ts';
import type { Enemigo } from './enemigos.ts';
import type { Entrada } from './jugador.ts';
import { acabo, correr, empezar, pasar, pegar, terminar } from './cine.ts';
import { N } from './numeros.ts';
import { despedir } from './patada.ts';
import type { Partida } from './partida.ts';
import { aSegmento } from './peligros.ts';
import { entreSegmentos, tender } from './rieles.ts';
import { copia, dist, largo, lim, mas, mirada, por, resta, suma, unidad, v3, type V3 } from './vec.ts';

/** La panza que hace un hilo tendido entre dos puntos. */
const colgar = (a: V3, u: V3, l: number): V3[] => { const n = Math.max(4, Math.round(l / 2)); return Array.from({ length: n + 1 }, (_, i) => { const k = i / n, p = mas(a, u, l * k); p.y -= Math.min(0.5, l * 0.014) * 4 * k * (1 - k); return p; }); };
/** El hilo que tendió el compañero: de este lado también se puede correr por él. */
let ajenos = 0; export function tenderAjeno(g: Partida, a: V3, b: V3): void { const l = dist(a, b); if (l < 2 || l > 200) return; const r = tender(-1e6 - ++ajenos, g.tramo, { ps: colgar(a, por(resta(b, a), 1 / l), l), k: 'hilo', cerrado: false }); r.vence = g.t + N.hilo.dura; r.ajeno = true; r.vibra = { s: l, v: 20, t: g.t }; g.tejido = [...g.tejido, r].slice(-12); g.aMano(); }
/** Los que ya se gastaron se sueltan solos, juegue con quien juegue. */
export function cortarAjenos(g: Partida): void { const van = g.tejido.filter((r) => r.ajeno && r.vence! < g.t); if (!van.length) return; for (const r of van) { g.ev('hilo-fin', { id: r.id }); if (g.jugador.riel?.r === r) g.jugador.soltarRiel('cae', v3(), g.ev); } g.tejido = g.tejido.filter((r) => !van.includes(r)); g.aMano(); }
export interface Aguja { id: number; pos: V3; vel: V3; t: number; dio: Set<number> }
interface Jalon { en: Enemigo; meta: V3; n: number; t: number; antes: V3; junto: boolean }
export class Hilandera implements Clase {
  id: ClaseId = 'hilandera'; kit: readonly number[] = [0, 0]; arma = HIERROS.hilandera[0]; get ocupa(): boolean { return !!this.cierre; }
  agujas: Aguja[] = []; private ids = 0; tAguja = 9; tHilo = 9; tJala = 9;
  /** Hebras clavadas en cada enemigo y cuánto les queda. */ cosidos = new Map<number, { en: Enemigo; n: number; t: number }>();
  /** Mientras se sostiene el tendido: el primer punto y hace cuánto. */ marca: { p: V3; t: number } | null = null;
  /** De 0 a 1: cuánto tensa el hilo quien está parado encima. */ tension = 0; private vuelo = 0; private rozo = new Set<number>(); private heridas = new Map<number, number>();
  private jalones: Jalon[] = []; /** El definitivo: a quiénes tiene cosidos y con cuántas hebras. */ cierre: { n: Map<number, number>; c: V3 } | null = null;

  tick(g: Partida, e: Entrada, dt: number): void {
    const j = g.jugador, H = N.hilo, dir = mirada(j.yaw, j.pitch); this.tAguja += dt; this.tHilo += dt; this.tJala += dt;
    if (this.cierre) { this.cerrarse(g); this.cortar(g, dt); return; } if (j.pulso.final && g.estilo.carga >= 1 && g.cercanosA(j.centro, H.sala, 1).length) { this.cerrar(g); return; } j.pulso.final = false;
    const mio = j.riel?.r.k === 'hilo'; this.tension = mio ? Math.min(1, this.tension + dt / H.tensa) : 0;
    if (mio && (j.pulso.salto || j.tBuffer <= N.salto.buffer)) this.honda(g, dir); else j.tick(g.mundo, e, dt, g.ev);
    if (this.vuelo > 0) this.volar(g, dt); this.tenderse(g, e, dir, dt); this.coser(g, e, dir, dt); if (j.toma('especial')) this.jalar(g, dir); if (this.jalones.length) this.tirar(g, dt); this.cortar(g, dt);
    for (const [id, c] of this.cosidos) if ((c.t -= dt) <= 0 || c.en.vida <= 0) this.cosidos.delete(id);
  }
  // ── Agujas ──
  private coser(g: Partida, e: Entrada, dir: V3, dt: number): void {
    const A = N.aguja, j = g.jugador, arma = this.arma, q = j.mods;
    if ((e.fuego || j.pulso.fuego) && this.tAguja > A.espera / (j.cadencia * arma.ritmo)) { j.pulso.fuego = false; this.tAguja = 0; this.agujas.push({ id: ++this.ids, pos: mas(j.ojo, dir, 0.4), vel: por(dir, A.velocidad * arma.vel), t: 0, dio: new Set() }); g.ev('aguja'); }
    this.agujas = this.agujas.filter((a) => {
      a.t += dt; const s = largo(a.vel), u = por(a.vel, 1 / s), h = g.mundo.rayo(a.pos, u, s * dt), hasta = mas(a.pos, u, h ? h.t : s * dt); let clava = false;
      for (const en of g.enemigos) {
        if (en.estado === 'nace' || a.dio.has(en.id) || clava || aSegmento(v3(en.pos.x, lim(a.pos.y, en.pos.y + 0.25, en.pos.y + en.alto - 0.2), en.pos.z), a.pos, hasta).d > en.radio + A.radio * q.radio * arma.radio) continue;
        a.dio.add(en.id); const r = g.golpear(en, A.dano * arma.dano, 'aguja', u, a.pos); if (r === 'escudo') { clava = true; continue; } this.hebra(en, arma.id === 'punzon' ? 2 : 1); if (arma.id !== 'punzon') clava = true;
        if (q.puntada) for (const o of g.cercanosA(en.centro, 13, 1 + q.puntada + a.dio.size).filter((o) => !a.dio.has(o.id)).slice(0, q.puntada)) { a.dio.add(o.id); g.ev('salta', { a: en.centro, b: o.centro }); g.golpear(o, A.dano * arma.dano * 0.6, 'aguja', unidad(resta(o.centro, en.centro))); this.hebra(o, 1); }
      }
      if (clava) return false; a.pos = hasta; if (h) { g.ev('aguja-clava', { p: h.p, n: h.n, dir: u }); return false; } return a.t < A.dura;
    });
  }
  hebra(en: Enemigo, n: number): void { if (en.vida <= 0) return; const c = this.cosidos.get(en.id), H = N.hebra; this.cosidos.set(en.id, { en, n: Math.min(H.max, (c?.n ?? 0) + n), t: H.dura }); }
  // ── Jalar ──
  /** Todos los cosidos hacia un mismo nudo. Si hay uno solo, hacia donde mirás: una pared, el agua, el fundido. */
  private jalar(g: Partida, dir: V3): void {
    const H = N.hebra, j = g.jugador, l = [...this.cosidos.values()].filter((c) => dist(c.en.centro, j.centro) < H.alcance); if (!l.length || this.tJala < H.espera) return; this.tJala = 0; const suelto = l.filter((c) => !c.en.jefe);
    const h = g.mundo.rayo(j.ojo, dir, H.alcance), mira = h ? h.p : mas(j.ojo, dir, H.alcance), junta = suelto.length > 1 && this.kit[1] === 0, nudo = junta ? por(suelto.reduce((a, c) => suma(a, c.en.centro), v3()), 1 / suelto.length) : mira;
    if (this.kit[1] === 1 && suelto.length) { for (const c of suelto) { this.cosidos.delete(c.en.id); despedir(c.en, mas(por(unidad(resta(mira, c.en.centro)), N.lanzar.vel), v3(0, 1, 0), 3)); } g.ev('jala', { p: mira, de: suelto.map((c) => c.en.centro), n: suelto.length }); return; }
    for (const c of l) { const u = unidad(resta(nudo, c.en.centro)); this.cosidos.delete(c.en.id); if (c.en.jefe) { g.golpear(c.en, H.jefe * c.n * (1 + 0.3 * j.mods.hebra), 'hebra', unidad(resta(j.centro, c.en.centro))); if (j.mods.nudo) g.reventar(c.en.centro, 3, H.nudo * j.mods.nudo, 'nudo'); continue; } c.en.aturdir(); c.en.vel = por(u, H.vel); this.jalones.push({ en: c.en, meta: nudo, n: c.n, t: 0, antes: copia(c.en.pos), junto: junta }); }
    g.ev('jala', { p: nudo, de: l.map((c) => c.en.centro), n: l.length });
  }
  private tirar(g: Partida, dt: number): void {
    const H = N.hebra; for (const q of this.jalones) {
      const en = q.en; q.t += dt; if (en.vida <= 0) { q.t = 9; continue; } const u = resta(q.meta, en.centro), l = largo(u), anduvo = dist(en.pos, q.antes), v = H.vel * (en.k === 'guardian' ? 0.6 : 1); q.antes = copia(en.pos);
      const otro = q.t > 0.06 && this.jalones.find((o) => o !== q && o.en.vida > 0 && o.t < 1 && dist(o.en.centro, en.centro) < o.en.radio + en.radio + 0.7), pared = q.t > 0.08 && anduvo < v * dt * 0.35;
      if (otro || pared || (q.junto && l < 0.8)) { this.chocar(g, q); if (otro) this.chocar(g, otro); continue; } if (l < 0.8 || q.t > H.tiempo) { q.t = 9; continue; }
      en.vel = mas(por(u, v / l), v3(0, 1, 0), en.enSuelo ? 2.5 : 0); en.t = 0;
    } this.jalones = this.jalones.filter((q) => q.t < 1);
  }
  private chocar(g: Partida, q: Jalon): void { const H = N.hebra, m = g.jugador.mods, c = q.en.centro; q.t = 9; q.en.vel = por(q.en.vel, 0.2); g.ev('hebra-choca', { p: c }); g.golpear(q.en, (H.choque + H.porHebra * q.n) * (1 + 0.3 * m.hebra), 'hebra', unidad(q.en.vel)); if (m.nudo) g.reventar(c, 4, H.nudo * m.nudo, 'nudo'); g.congelar(N.peso.golpe * 0.6); }
  // ── Hilos ──
  /** Dónde se clavaría un hilo mirando para allá; perdona un poco la puntería. */
  apunta(g: Partida, dir: V3): V3 | null {
    const j = g.jugador, H = N.hilo, L = H.alcance * (1 + 0.2 * j.mods.hilo); for (const [a, b] of [[0, 0], [0, -0.05], [0, 0.05], [0.05, 0], [-0.05, 0], [0, -0.11]]) { const d = a || b ? mirada(j.yaw + a, j.pitch + b) : dir, h = g.mundo.rayo(j.ojo, d, L); if (h && h.t > 2.5 && h.s.mat !== 'invisible') return mas(h.p, h.n, 0.45); } return null;
  }
  private tenderse(g: Partida, e: Entrada, dir: V3, dt: number): void {
    const H = N.hilo, j = g.jugador; if (this.marca) this.marca.t += dt;
    if (j.pulso.alt && !this.marca && this.tHilo > H.espera) { j.pulso.alt = false; const p = this.apunta(g, dir); if (p) this.marca = { p, t: 0 }; else { this.tHilo = H.espera - 0.2; g.ev('hilo-falla'); } }
    if (!this.marca || e.alt) return; const { p, t } = this.marca, b = t > H.sostiene ? this.apunta(g, dir) : null; this.marca = null; this.tHilo = 0;
    if (b && dist(p, b) > 4 && this.tensar(g, p, b)) return; const a = v3(j.pos.x, j.pos.y + (j.enSuelo ? 0.5 : -0.15), j.pos.z); if (dist(a, p) <= 3 || !this.tensar(g, a, p)) g.ev('hilo-falla');
  }
  private tensar(g: Partida, a: V3, b: V3): boolean {
    const H = N.hilo, j = g.jugador; let l = dist(a, b); const u = por(resta(b, a), 1 / l), h = g.mundo.rayo(mas(a, u, 0.3), u, l - 0.6); if (h) { l = h.t - 0.15; b = mas(a, u, l); } // si algo se cruza, el hilo se clava ahí
    if (Math.abs(u.y) > 0.96 || l < 3) return false;
    const ps = colgar(a, u, l), r = tender(-++this.ids, g.tramo, { ps, k: 'hilo', cerrado: false }); r.vence = g.t + H.dura * (1 + 0.35 * j.mods.hilo); r.vibra = { s: l, v: 20, t: g.t };
    g.tejido = [...g.tejido.filter((q) => q.ajeno), ...[...g.tejido.filter((q) => !q.ajeno), r].slice(-(H.max + j.mods.telar))]; g.aMano(); g.ev('hilo', { a, b, id: r.id }); if (!j.enSuelo && !j.riel && dist(a, j.pos) < 1.2) j.montar(r, 1.3, g.ev); return true;
  }
  /** Los hilos vencen, y mientras tanto cortan a quien los cruza. Una bola enemiga también se parte. */
  private cortar(g: Partida, dt: number): void {
    const H = N.hilo, m = g.jugador.mods; for (const [id, t] of this.heridas) if (t <= dt) this.heridas.delete(id); else this.heridas.set(id, t - dt); if (!g.tejido.length) return;
    if (g.tejido.some((r) => r.vence! < g.t)) { for (const r of g.tejido) if (r.vence! < g.t) { g.ev('hilo-fin', { id: r.id }); if (g.jugador.riel?.r === r) g.jugador.soltarRiel('cae', v3(), g.ev); } g.tejido = g.tejido.filter((r) => r.vence! >= g.t); g.aMano(); }
    for (const r of g.tejido) { if (r.ajeno) continue; const a = r.ps[0], b = r.ps[r.ps.length - 1]; for (const en of g.enemigos) if (en.estado !== 'nace' && en.vida > 0 && !this.heridas.has(en.id) && entreSegmentos(a, b, v3(en.pos.x, en.pos.y + 0.2, en.pos.z), v3(en.pos.x, en.pos.y + en.alto, en.pos.z)) < en.radio + 0.3) { this.heridas.set(en.id, H.cadencia); const va = this.jalones.some((q) => q.en === en); g.ev('hilo-corta', { p: en.centro }); g.golpear(en, H.dano * (1 + 0.45 * m.corte) * (va ? 2 : 1), 'hilo', unidad(resta(en.centro, g.jugador.centro))); if (!en.jefe) en.vel = por(en.vel, 0.35); }
      for (const o of g.bolas) if (o.de === 'enemigo' && aSegmento(o.pos, a, b).d < 0.55) { o.t = 99; g.ev('hilo-corta', { p: copia(o.pos) }); g.estilo.sumar(g, 'bola', 40); } }
  }
  private honda(g: Partida, dir: V3): void {
    const H = N.hilo, j = g.jugador, q = j.riel!, k = this.tension, v = Math.min(H.tope, Math.max(q.v + 4, H.honda + H.suma * k) * (1 + 0.12 * j.mods.honda)); q.r.vibra = { s: q.s, v: 40, t: g.t }; j.soltarRiel('salto', v3(), g.ev); j.lanzar(v3(dir.x * v, Math.max(dir.y * v, H.arriba), dir.z * v)); j.recargarAire(); j.pulso.salto = false; j.tBuffer = 9; this.tension = 0; this.vuelo = 0.8; this.rozo.clear(); g.ev('honda', { p: copia(j.pos), dir, k });
  }
  private volar(g: Partida, dt: number): void { const j = g.jugador, n = j.mods.honda; this.vuelo = j.enSuelo || j.riel ? 0 : this.vuelo - dt; if (n) for (const en of g.cercanosA(j.centro, 1.8, 4)) if (!this.rozo.has(en.id)) { this.rozo.add(en.id); g.golpear(en, N.hilo.embiste * n, 'honda', unidad(j.vel)); this.hebra(en, 2); } }
  // ── Todos los hilos a la vez ──
  /** Sube las manos y cose a todos. El telar tapa la sala, se hace silencio y los cierra de un tirón. */
  private cerrar(g: Partida): void {
    const j = g.jugador, H = N.hilo, c = j.centro, ens = g.cercanosA(c, H.sala, 14); this.marca = null; this.jalones = []; this.vuelo = 0; this.cierre = { n: new Map(ens.map((en) => [en.id, this.cosidos.get(en.id)?.n ?? 0])), c }; empezar(g, 'hilandera', ens, H.sala, ens.length);
  }
  private cerrarse(g: Partida): void {
    const q = this.cierre!, H = N.hilo, C = N.cine.hilandera, c = q.c, f = g.cine!; g.jugador.vel = v3(); if (!correr(g) || !acabo(g)) return;
    if (f.f === 'prepara') { pasar(g, 'cierra', C.cierra); g.ev('cierre', { lineas: this.lineas(g, c), dura: C.cierra + C.quieto }); return; }
    if (f.f === 'cierra') { pasar(g, 'quieto', C.quieto); return; }
    if (f.f === 'quieto') {
      let dio = 0; for (const en of g.enemigos.slice()) if (q.n.has(en.id) && en.vida > 0 && en.estado !== 'nace') { dio++; g.golpear(en, H.cierre + H.porHebra * q.n.get(en.id)!, 'cierre', unidad(resta(en.centro, c))); }
      for (const r of g.tejido) g.ev('hilo-fin', { id: r.id }); g.tejido = []; g.aMano(); this.cosidos.clear(); pasar(g, 'sale', C.sale); pegar(g, c, 1, C.para); g.ev('cierre-fin', { p: c, n: dio }); return;
    }
    this.cierre = null; terminar(g);
  }
  interrumpe(): void { this.cierre = null; }
  /** Por dónde pasan los hilos que se cierran: los que ya había y una vuelta entera alrededor. */
  private lineas(g: Partida, c: V3): [V3, V3][] {
    const l: [V3, V3][] = g.tejido.map((r) => [r.ps[0], r.ps[r.ps.length - 1]]), o = mas(c, v3(0, 1, 0), 0.3), S = N.hilo.sala, toca = (d: V3): V3 => g.mundo.rayo(o, d, S)?.p ?? mas(o, d, S);
    for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 0.55 - (i / 13) * 0.9, k = Math.sqrt(1 - y * y); l.push([toca(v3(Math.sin(a) * k, y, Math.cos(a) * k)), toca(v3(Math.sin(a + 2) * k, -y * 0.5, Math.cos(a + 2) * k))]); } return l;
  }
  para(): boolean { return false; } desvia(): boolean { return false; }
}
