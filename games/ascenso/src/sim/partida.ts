// La partida: junta castillo, jugador, clase, enemigos, director, estilo y reloj. Avanza en pasos fijos de 1/120 s.
// Todo lo que pasa sale como suceso en `sucesos`; render, sonido y menús solo leen, nunca escriben.
import { generar, levantar, tramoEn, type Castillo, type Levantado, type Peligro } from './castillo.ts';
import { nuevaClase, type Clase, type ClaseId } from './clases.ts';
import type { Mundo } from './colision.ts';
import { Director } from './director.ts';
import { Enemigo, moverOndas, type Bola, type Clave, type Onda } from './enemigos.ts';
import { Estilo } from './estilo.ts';
import { Jugador, type Entrada, type Suceso } from './jugador.ts';
import { N } from './numeros.ts';
import { aSegmento, moverPeligros, sufrir } from './peligros.ts';
import { copia, dist, largo, lim, mas, por, punto, resta, unidad, v3, type V3 } from './vec.ts';

export const DT = 1 / 120;
export interface Sucedido { t: string; d: Record<string, any> }
export type Fin = 'gano' | 'murio' | 'tiempo';
export interface Opciones { semilla: number; clase: ClaseId; castillo?: Castillo; conEnemigos?: boolean; dificultad?: number }
/** Enganche de jefes: se registra uno por arena y la partida lo crea al limpiar la última oleada. */
export interface Jefe { vida: number; vidaMax: number; tick(g: Partida, dt: number): void }
export const JEFES: Partial<Record<string, (g: Partida, tramo: number) => Jefe>> = {};

export class Partida {
  semilla: number; castillo: Castillo; lev: Levantado; mundo: Mundo; jugador: Jugador; clase: Clase;
  enemigos: Enemigo[] = []; bolas: Bola[] = []; ondas: Onda[] = []; director: Director; estilo = new Estilo(); jefe: Jefe | null = null;
  t = 0; reloj = N.reloj.inicio; escala = 1; congelado = 0; dtReal = DT; ritmo = 1; conEnemigos: boolean; conReloj = true;
  tramo = 0; paso = 0; visitados: number[] = [0]; fin: Fin | null = null; tFin = 0;
  bajas = 0; xp = 0; alturaMax = 0; caidas = 0; parrys = 0; danoRecibido = 0; velMax = 0; muestras: number[] = []; causa = '';
  sucesos: Sucedido[] = []; private ids = 0; private seguro: { p: V3; yaw: number }; private tSeguro = 0; private fuera = 0; private turno = 0; private tMuestra = 0; private cercanos: Peligro[] = []; private tCaida = 9;

  constructor(o: Opciones) {
    this.semilla = o.semilla; this.castillo = o.castillo ?? generar(o.semilla); this.lev = levantar(this.castillo); this.mundo = this.lev.mundo; this.conEnemigos = o.conEnemigos ?? true; this.ritmo = o.dificultad ?? 1;
    const r = this.lev.rutas[0][0], a = r[0].p, b = r[1].p; this.jugador = new Jugador(v3(a.x, a.y + 0.05, a.z)); this.jugador.yaw = Math.atan2(b.x - a.x, b.z - a.z);
    this.seguro = { p: copia(this.jugador.pos), yaw: this.jugador.yaw }; this.clase = nuevaClase(o.clase); this.director = new Director(o.semilla); this.cerca(); this.director.entrar(this, 0);
  }
  ev: Suceso = (t, d = {}) => { this.sucesos.push({ t, d }); };
  /** Saca y vacía los sucesos acumulados. */
  vaciar(): Sucedido[] { const s = this.sucesos; this.sucesos = []; return s; }

  tick(e: Entrada): void {
    const j = this.jugador; j.leer(e); this.dtReal = DT; if (this.fin) { this.tFin += DT; return; }
    if (this.congelado > 0) { this.congelado -= DT; return; }
    const dt = DT * this.escala; this.t += dt; j.gracia -= dt; this.turno -= dt; this.tCaida += dt;
    moverPeligros(this.cercanos, this.t, dt);
    if (this.clase.ocupa) { j.tBuffer += dt; j.tAire += dt; } this.clase.tick(this, e, dt); if (this.fin) return;
    sufrir(this, this.cercanos, dt);
    for (const en of this.enemigos) en.tick(this, dt); this.separar(dt); moverOndas(this, dt); this.moverBolas(dt); this.jefe?.tick(this, dt); this.director.tick(this, dt); this.estilo.tick(this, dt); this.juntarDiscos(); this.ubicar(dt);
    this.enemigos = this.enemigos.filter((x) => x.vida > 0 && x.pos.y > -400);
    this.velMax = Math.max(this.velMax, j.rapidez); this.alturaMax = Math.max(this.alturaMax, j.pos.y); this.tMuestra -= dt; if (this.tMuestra <= 0) { this.tMuestra = 0.5; this.muestras.push(this.reloj); }
    if (this.conReloj) { this.reloj -= dt; if (this.reloj <= 0) { this.reloj = 0; this.acabar('tiempo'); } }
  }
  private acabar(f: Fin): void { if (this.fin) return; this.fin = f; this.escala = 1; this.ev('fin', { f }); }

  // ── Dónde está ──
  private cerca(): void { const p = this.castillo.tramos[this.tramo].paso; this.cercanos = this.castillo.tramos.filter((c) => Math.abs(c.paso - p) <= 1).flatMap((c) => this.lev.porTramo[c.i]); }
  private ubicar(dt: number): void {
    const j = this.jugador, i = tramoEn(this.castillo, v3(j.pos.x, j.pos.y + 0.9, j.pos.z), this.tramo); this.fuera = i < 0 ? this.fuera + dt : 0; if (this.fuera > 3) { this.caer(); return; }
    if (i >= 0 && i !== this.tramo) {
      this.tramo = i; this.cerca(); const c = this.castillo.tramos[i]; if (!this.visitados.includes(i)) this.visitados.push(i);
      if (c.paso > this.paso) { if (this.castillo.tramos[this.castillo.pasos[this.paso][0]].region !== c.region) { this.sumarReloj(N.reloj.region); this.ev('region', { region: c.region }); } this.paso = c.paso; this.sumarReloj(N.reloj.tramo); this.ev('tramo', { i, id: c.id }); }
      this.director.entrar(this, i); this.enemigos = this.enemigos.filter((x) => Math.abs(this.castillo.tramos[x.tramo].paso - c.paso) <= 1);
    }
    this.tSeguro = j.enSuelo && j.pisado && !j.pisado.movil && j.pisado.mat !== 'fragil' && !j.slide ? this.tSeguro + dt : 0;
    if (this.tSeguro > 0.2 && [0, 1, 2, 3].every((k) => this.mundo.rayo(v3(j.pos.x + Math.sin(k * 1.57) * 0.8, j.pos.y + 0.6, j.pos.z + Math.cos(k * 1.57) * 0.8), v3(0, -1, 0), 1.4))) { this.seguro = { p: copia(j.pos), yaw: j.yaw }; this.tSeguro = 0; }
    const c = this.castillo.tramos[this.tramo]; if (c.id === 'cima') { const a = this.lev.adornos.find((x) => x.tramo === c.i && x.a.t === 'altar'); if (a && dist(a.a.p, j.pos) < 4.2) this.acabar('gano'); }
  }
  /** Cayó al vacío: vuelve al último piso firme y paga. */
  caer(): void {
    if (this.tCaida < 0.3) return; this.tCaida = 0; const j = this.jugador; this.caidas++; j.lanzar(v3()); j.pos = v3(this.seguro.p.x, this.seguro.p.y + 0.05, this.seguro.p.z); this.fuera = 0; this.tSeguro = 0; if (this.conReloj) this.reloj = Math.max(1, this.reloj - N.reloj.caida); this.ev('caida', { yaw: this.seguro.yaw }); this.herir(N.vida.caida, null, 'vacio', true); j.gracia = 1; const k = this.clase as any; if ('gancho' in k) k.gancho = null; if ('lance' in k) k.lance = null;
  }
  sumarReloj(s: number): void { if (!this.conReloj) return; const R = N.reloj, a = this.reloj, lleno = lim((a - R.holgado) / (R.max - R.holgado), 0, 1); this.reloj = Math.min(R.max, a + s * this.jugador.mods.reloj * Math.max(R.tope, (1 - lleno) ** 2)); this.ev('tiempo', { s: this.reloj - a }); }
  private juntarDiscos(): void { const c = this.jugador.centro; for (const d of this.lev.discos) if (!d.tomado && Math.abs(d.p.x - c.x) < 2 && dist(d.p, c) < 1.9) { d.tomado = true; if (d.t === 'tiempo') this.sumarReloj(N.reloj.disco); else this.curar(25); this.ev('disco-tomado', { id: d.id, t: d.t, p: d.p }); } }

  // ── Daño ──
  congelar(s: number): void { this.congelado = Math.max(this.congelado, s); }
  curar(v: number): void { const j = this.jugador; j.vida = Math.min(j.vidaMax, j.vida + v * j.mods.cura); }
  herir(d: number, desde: V3 | null, causa: string, aunque = false): boolean {
    const j = this.jugador; if (this.fin || (j.gracia > 0 && !aunque) || (aunque && j.gracia > 1)) return false; j.vida -= d; this.danoRecibido += d; j.gracia = Math.max(j.gracia, N.vida.gracia); this.estilo.golpe(); this.congelar(N.peso.herido); this.causa = causa; this.ev('herido', { d, desde, causa });
    if (desde && !this.clase.ocupa) { const u = unidad(resta(j.pos, desde)); j.vel = mas(j.vel, v3(u.x, 0.4, u.z), 4); } if (j.vida <= 0) { j.vida = 0; this.acabar('murio'); } return true;
  }
  golpear(en: Enemigo, dano: number, tipo: string, dir: V3, desde?: V3): 'muerto' | 'golpe' | 'escudo' {
    if (en.vida <= 0) return 'muerto'; const p = en.centro;
    if (tipo !== 'tajo' && tipo !== 'peligro' && tipo !== 'explosion' && desde && en.cubre(desde)) { this.ev('escudo', { p: mas(p, en.frente, 1), id: en.id }); return 'escudo'; }
    if (tipo === 'explosion' && desde && en.cubre(desde)) dano *= 0.4; en.vida -= tipo === 'peligro' ? dano : dano * this.jugador.mods.dano; en.golpeado = 0;
    if (en.vida > 0) { this.ev('golpe', { p, id: en.id, tipo, dir, d: dano }); this.estilo.sumar(this, `roce-${tipo}`, 6); return 'golpe'; }
    this.bajas++; const v = { enjambre: 60, tirador: 100, vigia: 130, guardian: 200 }[en.k]; this.estilo.sumar(this, tipo, v); this.xp += v; this.sumarReloj(N.reloj.muerte + N.reloj.porRango * this.estilo.rango); this.director.avisarMuerte(); this.curar(N.vida.baja); this.director.avisarMuerte(); this.jugador.recargarAire(); this.ev('muerte', { p: copia(en.pos), id: en.id, k: en.k, tipo, dir, yaw: en.yaw, xp: v }); return 'muerto';
  }
  explotar(p: V3, radio: number, dano: number): void {
    const j = this.jugador, C = N.cohete; this.ev('explosion', { p, r: radio }); let dio = false;
    for (const en of this.enemigos) { if (en.estado === 'nace') continue; const c = v3(en.pos.x, lim(p.y, en.pos.y, en.pos.y + en.alto), en.pos.z), l = dist(c, p); if (l > radio + en.radio || !this.mundo.libre(p, en.centro) && l > 1.5) continue; const k = 1 - 0.55 * Math.max(0, l - en.radio) / radio, u = unidad(resta(en.centro, p)); if (this.golpear(en, dano * k, 'explosion', u, p) !== 'escudo') en.vel = mas(en.vel, v3(u.x, 0.6, u.z), en.k === 'guardian' ? 3 : 9 * k); dio = true; }
    for (const b of this.bolas) if (b.de === 'enemigo' && dist(b.pos, p) < radio) b.t = 99;
    const d = resta(j.centro, p), l = largo(d); if (l < radio + 0.7) { const k = 1 - 0.5 * (l / (radio + 0.7)), u = unidad(v3(d.x, d.y + 0.35, d.z)); j.lanzar(v3(j.vel.x + u.x * C.empuje * C.empujeH * k, Math.max(0, j.vel.y) * 0.6 + Math.max(u.y, 0.15) * C.empuje * k, j.vel.z + u.z * C.empuje * C.empujeH * k)); j.recargarAire(); if (j.vida > C.propio) j.vida -= C.propio * k; this.ev('cohete-salto', { p }); } if (dio) this.congelar(N.peso.golpe * 0.6);
  }
  parry(perfecto: boolean, p: V3): void { this.parrys++; this.curar(perfecto ? N.desvio.cura : N.desvio.cura * 0.4); this.estilo.sumar(this, 'parry', perfecto ? 110 : 50); if (perfecto) this.sumarReloj(N.reloj.parry); this.congelar(perfecto ? N.peso.parry : N.peso.golpe); this.ev('parry', { perfecto, p }); }

  // ── Enemigos y proyectiles ──
  nacer(k: Clave, p: V3, tramo = this.tramo): Enemigo { const e = new Enemigo(++this.ids, k, p, tramo); this.enemigos.push(e); this.ev('aparece', { p: copia(p), k }); return e; }
  disparar(b: Omit<Bola, 'id' | 't'>): void { this.bolas.push({ ...b, id: ++this.ids, t: 0 }); this.ev('bola', { p: b.pos }); }
  /** Cuántos pueden estar pegando cuerpo a cuerpo a la vez. */
  turnoDeCuerpo(): boolean { let n = 0; for (const e of this.enemigos) if (e.k === 'enjambre' && (e.estado === 'prepara' || e.estado === 'golpe')) n++; return n < N.enjambre.juntos; }
  /** Aire entre los cuerpos: no se amontonan entre ellos ni se suben a la cámara. */
  private separar(dt: number): void {
    const es = this.enemigos, j = this.jugador, D = N.director; for (let a = 0; a < es.length; a++) {
      const e = es[a]; if (e.estado === 'nace') continue; for (let b = a + 1; b < es.length; b++) { const o = es[b], x = e.pos.x - o.pos.x, z = e.pos.z - o.pos.z, l = Math.hypot(x, z), s = e.radio + o.radio + D.codos - l; if (s <= 0 || Math.abs(e.pos.y - o.pos.y) > 2.2) continue; const q = Math.min(s, 4 * dt) * 0.5, ux = l > 0.01 ? x / l : 1, uz = l > 0.01 ? z / l : 0, m = e.radio + o.radio, ke = (2 * o.radio) / m, ko = (2 * e.radio) / m; e.pos.x += ux * q * ke; e.pos.z += uz * q * ke; o.pos.x -= ux * q * ko; o.pos.z -= uz * q * ko; }
      if (this.clase.ocupa) continue; const x = e.pos.x - j.pos.x, z = e.pos.z - j.pos.z, l = Math.hypot(x, z), s = e.radio + j.radio + D.aire - l, y = e.pos.y - j.pos.y; if (s > 0 && y < j.alto + 1 && y > -e.alto - 0.6) { const q = Math.min(s, 9 * dt), ux = l > 0.05 ? x / l : Math.sin(j.yaw), uz = l > 0.05 ? z / l : Math.cos(j.yaw); e.pos.x += ux * q; e.pos.z += uz * q; }
    }
  }
  /** Reparte los turnos para que no disparen todos a la vez. */
  turnoDeTiro(): boolean { if (this.turno > 0) return false; this.turno = 0.38; return true; }
  /** Otro lugar alto desde donde el tirador vea al jugador. */
  percha(e: Enemigo): V3 | null { const j = this.jugador; const l = this.lev.puestos[e.tramo].filter((p) => p.k !== 'aire' && dist(p.p, e.pos) > 4 && dist(p.p, e.pos) < 28 && dist(p.p, j.pos) > 9 && this.mundo.libre(v3(p.p.x, p.p.y + 1.5, p.p.z), j.centro)); return l.sort((a, b) => b.p.y - a.p.y + (a.k === b.k ? 0 : a.k === 'percha' ? -6 : 6))[0]?.p ?? null; }
  /** El enemigo mejor apuntado y a la vista dentro de un cono. */
  objetivo(o: V3, dir: V3, alcance: number, cono: number): Enemigo | null { let m: Enemigo | null = null, a = cono; for (const e of this.enemigos) { if (e.estado === 'nace') continue; const u = resta(e.centro, o), l = largo(u); if (l > alcance) continue; const q = Math.acos(lim(punto(u, dir) / Math.max(l, 0.01), -1, 1)) - Math.atan2(e.radio, l); if (q < a && this.mundo.libre(o, e.centro)) { a = q; m = e; } } return m; }
  private moverBolas(dt: number): void {
    const j = this.jugador; for (const b of this.bolas) {
      b.t += dt; const s = largo(b.vel), u = por(b.vel, 1 / s), h = this.mundo.rayo(b.pos, u, s * dt), hasta = mas(b.pos, u, h ? h.t : s * dt);
      if (b.de === 'enemigo') { if (aSegmento(j.centro, b.pos, hasta).d < 1.7) { const m = this.objetivo(j.ojo, v3(Math.sin(j.yaw) * Math.cos(j.pitch), Math.sin(j.pitch), Math.cos(j.yaw) * Math.cos(j.pitch)), 60, 0.35); if (this.clase.desvia(this, b.pos)) { b.de = 'jugador'; b.t = 0; b.dano = N.desvio.dano; b.vel = por(m ? unidad(resta(m.centro, b.pos)) : v3(Math.sin(j.yaw) * Math.cos(j.pitch), Math.sin(j.pitch), Math.cos(j.yaw) * Math.cos(j.pitch)), s * N.desvio.devuelve); this.ev('desvia', { p: copia(b.pos) }); continue; } if (aSegmento(j.centro, b.pos, hasta).d < 0.72) { this.herir(b.dano, b.pos, 'bola'); b.t = 99; } } }
      else for (const en of this.enemigos) if (en.estado !== 'nace' && aSegmento(en.centro, b.pos, hasta).d < en.radio + 0.6) { this.golpear(en, b.dano, 'devuelta', u, b.pos); b.t = 99; break; }
      b.pos = hasta; if (h) { b.t = 99; this.ev('choca', { p: h.p, n: h.n }); }
    } this.bolas = this.bolas.filter((b) => b.t < 5);
  }
  resumen(): { fin: Fin | null; clase: ClaseId; semilla: number; t: number; altura: number; paso: number; pasos: number; bajas: number; puntaje: number; rango: number; parrys: number; caidas: number; velMax: number; xp: number; muestras: number[]; causa: string } {
    return { fin: this.fin, clase: this.clase.id, semilla: this.semilla, t: this.t, altura: this.alturaMax, paso: this.paso, pasos: this.castillo.pasos.length, bajas: this.bajas, puntaje: Math.round(this.estilo.total), rango: this.estilo.mejor, parrys: this.parrys, caidas: this.caidas, velMax: this.velMax, xp: this.xp, muestras: this.muestras, causa: this.causa };
  }
}
