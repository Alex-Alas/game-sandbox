// Lo que cada mundo te presta: once útiles, uno por reino, con su propia tecla. Se quedan en el reino: al cruzar la puerta cambian.
// Cada uno resuelve un problema de moverse o de controlar la sala, no solo de pegar. Se cargan peleando: esperar casi no rinde.
import { VOLADOR, type Enemigo } from './enemigos.ts';
import type { LienzoId } from './lienzos.ts';
import type { Mods } from './jugador.ts';
import type { Partida } from './partida.ts';
import { aSegmento } from './peligros.ts';
import { despedir } from './patada.ts';
import { cabe } from './colision.ts';
import { copia, dist, largo, mas, mirada, por, punto, resta, unidad, unidadH, v3, type V3 } from './vec.ts';

export type MundoConUtil = Exclude<LienzoId, 'alba'>;
/** Los números de cada útil: daño, alcance o radio y, si dura, cuánto. */
export const UTIL: Record<MundoConUtil, { dano: number; r: number; dura: number }> = {
  maqueta: { dano: 78, r: 10, dura: 0 }, tinta: { dano: 62, r: 2.6, dura: 0.4 }, ps1: { dano: 95, r: 5.5, dura: 0 }, roja: { dano: 34, r: 15, dura: 0 }, medianoche: { dano: 8, r: 30, dura: 2.8 }, damero: { dano: 90, r: 6, dura: 2.4 },
  cuento: { dano: 30, r: 6, dura: 0 }, crepusculo: { dano: 26, r: 15, dura: 0 }, verde: { dano: 13, r: 5, dura: 3.6 }, sol: { dano: 15, r: 48, dura: 1.2 }, taller: { dano: 48, r: 14, dura: 0 },
};
/** Cargas que caben, lo que da cada baja, y segundos que tarda una sola con el tiempo. */
export const CARGA = { cabe: 2, baja: 0.34, remata: 0.5, sola: 18, llega: 1, espera: 0.35 };
/** Los que hacen lo suyo en el acto: los demás ocupan el cuerpo o el piso y no se pueden sumar a otro. */
const DE_GOLPE: ReadonlySet<MundoConUtil> = new Set(['maqueta', 'roja', 'medianoche', 'crepusculo', 'taller']);
type Curso = { k: 'tinta'; t: number; dir: V3; de: V3; dio: Set<number> } | { k: 'sol'; t: number; pica: number } | { k: 'damero'; t: number; dir: V3; /** La casilla donde cae, y a qué velocidad. */ va: V3 | null } | { k: 'verde'; t: number; pica: number; c: V3 };

export class Prestada {
  /** 0 a `cabe`. */ carga = 0; k: MundoConUtil | null = null; private t = 9; curso: Curso | null = null;
  /** La partida guardada del cartucho: dónde y en qué sala. */ ficha: { p: V3; tramo: number } | null = null;
  /** Segundos que las bolas enemigas van a paso de luna. */ freno = 0; /** Dónde pega la lupa, para dibujarla. */ foco: V3 | null = null;
  /** Al cruzar una puerta se devuelve uno y se recibe otro, ya cargado. */
  /** El del reino anterior, para quien lleva SOUVENIR. */ previo: MundoConUtil | null = null; tope = CARGA.cabe;
  cambia(l: LienzoId, q?: Mods): void { this.previo = this.k ?? this.previo; this.k = l === 'alba' ? null : l; this.tope = q?.sinCarga ? 3 : CARGA.cabe + (q?.bolsillo ?? 0); this.carga = this.k ? (q?.sinCarga ? 3 : CARGA.llega + (q?.bolsillo ?? 0)) : 0; this.curso = null; this.ficha = null; this.foco = null; this.freno = 0; }
  baja(remata: boolean, q?: Mods): void { if (this.k && !q?.sinCarga) this.carga = Math.min(this.tope, this.carga + (remata ? CARGA.remata : CARGA.baja) * (1 + (q?.credito ?? 0))); }
  tick(g: Partida, dt: number): void {
    const j = g.jugador; this.t += dt; this.freno = Math.max(0, this.freno - dt); if (!this.k) { j.pulso.prestado = false; return; }
    this.tope = j.mods.sinCarga ? 3 : CARGA.cabe + j.mods.bolsillo; if (g.rivales.length && !j.mods.sinCarga) this.carga = Math.min(this.tope, Math.max(this.carga, 0) + dt / CARGA.sola); if (this.ficha && this.ficha.tramo !== g.tramo) this.ficha = null;
    if (this.curso) this.sigue(g, dt); if (!j.pulso.prestado || g.clase.ocupa || this.t < CARGA.espera) return; j.pulso.prestado = false; if (this.curso && this.curso.k !== 'verde') return;
    if (this.k === 'ps1' && this.ficha) { this.vuelve(g); this.t = 0; return; }
    if (this.carga < 1) { g.ev('presta-falla', { p: copia(j.centro) }); return; } this.carga -= 1; this.t = 0; this.usa(g, this.k); if (j.mods.recuerdo && this.previo && this.previo !== this.k) { const p = this.previo, v = copia(j.vel); if (DE_GOLPE.has(p)) { this.usa(g, p); j.vel = v; } else g.reventar(mas(j.ojo, mirada(j.yaw, j.pitch), 5), 5, Math.max(45, UTIL[p].dano * 0.8), `p-${p}`); }
  }
  private usa(g: Partida, k: MundoConUtil): void {
    const j = g.jugador, dir = mirada(j.yaw, j.pitch), U = UTIL[k], o = copia(j.ojo), tipo = `p-${k}`, dale = (en: Enemigo, u: V3): void => { g.golpear(en, U.dano, tipo, u); }; let p = copia(j.centro);
    const cono = (cos: number): Enemigo[] => g.cercanosA(j.centro, U.r, 12).filter((e) => punto(unidad(resta(e.centro, o)), dir) > cos && g.mundo.libre(o, e.centro));
    switch (k) {
      case 'maqueta': g.bolas = g.bolas.filter((b) => { const u = resta(b.pos, o); return b.de !== 'enemigo' || largo(u) > U.r || punto(unidad(u), dir) < 0.4; }); for (const e of cono(0.35)) dale(e, dir); if (!j.enSuelo) j.vel.y = Math.max(j.vel.y, 7); break;
      case 'tinta': { const d = j.enSuelo ? unidadH(dir) : unidad(v3(dir.x, Math.max(-0.5, Math.min(0.6, dir.y)), dir.z)); this.curso = { k, t: 0, dir: d, de: copia(j.pos), dio: new Set() }; j.gracia = Math.max(j.gracia, U.dura + 0.1); break; }
      case 'ps1': this.ficha = { p: copia(j.pos), tramo: g.tramo }; p = copia(j.pos); break;
      case 'roja': for (const e of g.cercanosA(j.centro, U.r, 9)) if (g.mundo.libre(o, e.centro)) { dale(e, por(unidad(resta(j.centro, e.centro)), Math.max(0, Math.min(1, (dist(j.centro, e.centro) - 3.4) / 10)))); g.curar(1.5); } break;
      case 'medianoche': this.freno = U.dura; for (const e of g.cercanosA(j.centro, U.r, 40)) dale(e, unidad(resta(e.centro, j.centro))); break;
      case 'damero': this.curso = { k, t: 0, dir: unidadH(dir), va: null }; j.lanzar(v3(0, 21, 0)); break;
      case 'cuento': for (const e of g.cercanosA(j.centro, U.r, 9)) dale(e, v3(0, 1, 0)); j.lanzar(v3(j.vel.x * 0.6, 19, j.vel.z * 0.6)); j.recargarAire(); g.curar(3); p = copia(j.pos); break;
      case 'crepusculo': for (const e of cono(0.55)) dale(e, dir); g.bolas = g.bolas.filter((b) => b.de !== 'enemigo' || dist(b.pos, o) > U.r); j.lanzar(v3(j.vel.x - dir.x * 13, Math.max(j.vel.y, 0) * 0.4 - dir.y * 15 + 5, j.vel.z - dir.z * 13)); j.recargarAire(); break;
      case 'verde': { const h = g.mundo.rayo(o, dir, 26), hasta = h ? mas(h.p, h.n, 0.3) : mas(o, dir, 26), b = g.mundo.rayo(hasta, v3(0, -1, 0), 14); p = b ? mas(b.p, b.n, 0.05) : hasta; const c = p; g.trasUn(dist(o, p) / 40, () => { this.curso = { k, t: 0, pica: 0, c }; g.ev('presta-frasco', { p: c, r: U.r, dura: U.dura }); }); break; }
      case 'sol': this.curso = { k, t: 0, pica: 0 }; break;
      case 'taller': { let n = 0; g.bolas = g.bolas.filter((b) => { const va = b.de === 'enemigo' && dist(b.pos, j.centro) < U.r; if (va) n++; return !va; }); const z = g.zonas.length; g.zonas = g.zonas.filter((q) => q.r > 20 || q.barra || dist(q.c, j.pos) > U.r); n += z - g.zonas.length; g.ondas = g.ondas.filter((q) => dist(q.c, j.pos) > U.r + 10); if (n) g.sumarReloj(Math.min(4, n * 0.5), 'taller'); for (const e of g.cercanosA(j.centro, U.r * 0.6, 9)) dale(e, unidad(resta(e.centro, j.centro))); break; }
    }
    g.ev('presta', { k, p, o, dir, r: U.r, dura: U.dura });
  }
  /** El cartucho carga la partida: volvés a donde guardaste, y revientan los dos lados. */
  private vuelve(g: Partida): void {
    const j = g.jugador, U = UTIL.ps1, a = copia(j.pos), b = this.ficha!.p; if (!cabe(g.mundo, b, 0.4, 1.8)) { this.ficha = null; return; } this.ficha = null; if (j.riel) j.soltarRiel('cae', v3(), g.ev);
    for (const p of [a, b]) g.reventar(mas(p, v3(0, 1, 0), 1), U.r, U.dano, 'p-ps1'); j.pos = copia(b); j.lanzar(v3(0, 4, 0)); j.recargarAire(); j.gracia = Math.max(j.gracia, 0.5); g.ev('presta-carga', { a, b: copia(b) });
  }
  private sigue(g: Partida, dt: number): void {
    const j = g.jugador, c = this.curso!, U = UTIL[c.k]; c.t += dt; const tipo = `p-${c.k}`;
    if (c.k === 'tinta') {
      j.enSuelo = false; j.vel = por(c.dir, 36); if (Math.abs(c.dir.y) < 0.01) j.vel.y = 1.2; for (const e of g.cercanosA(j.centro, U.r, 9)) if (!c.dio.has(e.id)) { c.dio.add(e.id); g.golpear(e, U.dano, tipo, c.dir); }
      if (c.t > U.dura || (c.t > 0.05 && g.mundo.rayo(j.centro, c.dir, 0.9))) { j.vel = por(c.dir, 15); j.vel.y = Math.max(j.vel.y, 3); this.curso = null; j.recargarAire(); g.ev('presta-fin', { k: c.k, a: c.de, p: copia(j.pos) }); }
    } else if (c.k === 'damero') {
      if (!c.va && c.t > 0.26) { // la casilla: el enemigo de enfrente o, si no hay, diez metros adelante
        c.dir = unidadH(mirada(j.yaw, 0)); const en = g.cercanosA(j.centro, 20, 12).find((e) => !e.neutro && punto(unidadH(resta(e.pos, j.pos)), c.dir) > 0.6 && g.mundo.libre(j.centro, e.centro)), q = en ? copia(en.pos) : mas(j.pos, c.dir, 10), pared = g.mundo.rayo(j.centro, c.dir, 10.5), piso = en ? null : g.mundo.rayo(pared ? mas(j.centro, c.dir, Math.max(0, pared.t - 0.8)) : mas(q, v3(0, 1, 0), 1), v3(0, -1, 0), 24);
        c.va = por(resta(piso ? piso.p : q, j.pos), 1 / 0.36); g.ev('presta-giro', { p: copia(j.centro), dir: c.dir });
      }
      if (c.va) { if (c.t < 0.75) j.vel = copia(c.va); if (j.enSuelo || j.riel || j.pared || j.trepa || c.t > 0.75) { if (j.enSuelo || g.mundo.rayo(j.centro, v3(0, -1, 0), 2.2)) { g.reventar(mas(j.pos, v3(0, 1, 0), 0.8), U.r, U.dano, tipo); g.ev('presta-fin', { k: c.k, p: copia(j.pos), r: U.r }); } j.vel = v3(c.dir.x * 9, Math.max(0, j.vel.y), c.dir.z * 9); this.curso = null; } }
    } else if (c.k === 'sol') {
      const dir = mirada(j.yaw, j.pitch), h = g.mundo.rayo(j.ojo, dir, U.r), fin = mas(j.ojo, dir, h ? h.t : U.r); this.foco = fin; c.pica -= dt;
      if (c.pica <= 0) { c.pica = 0.1; for (const e of g.enemigos) if (e.vida > 0 && e.estado !== 'nace' && aSegmento(e.centro, j.ojo, fin).d < e.radio + 0.5) g.golpear(e, U.dano, tipo, dir); } if (c.t > U.dura) { this.curso = null; this.foco = null; }
    } else if (c.k === 'verde') { c.pica -= dt; if (c.pica <= 0) { c.pica = 0.4; for (const e of g.cercanosA(mas(c.c, v3(0, 1, 0), 1), U.r, 12)) g.golpear(e, U.dano, tipo, v3(0, 1, 0)); } if (c.t > U.dura) this.curso = null; }
  }
}
/** Lo que le hace al cuerpo del enemigo, además del daño. Va aparte porque, de a dos, lo aplica el anfitrión. */
export function sacudir(en: Enemigo, tipo: string, dir: V3): void {
  if (en.neutro || en.vida <= 0 || !tipo.startsWith('p-')) return; const fijo = en.jefe || en.k === 'dia' || en.k === 'nucleo', alza = VOLADOR.has(en.k) ? 0 : 1;
  switch (tipo) {
    case 'p-medianoche': en.lento = UTIL.medianoche.dura * (fijo ? 0.5 : 1); break; case 'p-verde': en.lento = Math.max(en.lento, 0.5); break; case 'p-sol': en.arde = 3; en.ardeDano = Math.max(en.ardeDano, 14); break;
    case 'p-maqueta': case 'p-taller': case 'p-ps1': if (!fijo) en.aturdir(); break;
    case 'p-roja': if (!fijo) despedir(en, v3(dir.x * 17, 3 * alza + dir.y * 8, dir.z * 17)); break; case 'p-crepusculo': if (!fijo) despedir(en, v3(dir.x * 19, 6 + dir.y * 10, dir.z * 19)); break; case 'p-cuento': if (!fijo) despedir(en, v3(0, 14, 0)); break;
  }
}
