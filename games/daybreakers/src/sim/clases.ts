// Las clases (la Hilandera vive en hilandera.ts). Cada una manda sobre su arma y, mientras `ocupa` es cierto, también sobre el movimiento.
import { cabe } from './colision.ts';
import { VOLADOR, type Enemigo } from './enemigos.ts';
import { abrir, clavado, despedir, ejecutar, pesoDe } from './patada.ts';
import { Hilandera } from './hilandera.ts';
import { Veladora } from './veladora.ts';
import type { Entrada } from './jugador.ts';
import { acabo, correr, empezar, pasar, pegar, recorrido, terminar } from './cine.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { aSegmento } from './peligros.ts';
import { adelante, copia, derecha, dist, largo, largoH, lim, mas, mirada, por, punto, resta, suma, unidad, unidadH, v3, type V3 } from './vec.ts';

export type ClaseId = 'cazador' | 'artillera' | 'pendulo' | 'hilandera' | 'veladora';
/** Quién patea: a la Artillera le alcanza con la escopeta. */ export const PATEA: Record<ClaseId, boolean> = { cazador: true, artillera: false, pendulo: true, hilandera: true, veladora: true };
export const CLASES: ClaseId[] = ['cazador', 'artillera', 'pendulo', 'hilandera', 'veladora'];
/** Las dos armas de cada clase: la 0 viene de entrada, la 1 se desbloquea. Todo multiplica sobre `numeros.ts`. */
export interface Hierro { id: string; dano: number; ritmo: number; alcance: number; radio: number; vel: number; cae: number }
const hierro = (id: string, dano = 1, ritmo = 1, alcance = 1, radio = 1, vel = 1, cae = 0): Hierro => ({ id, dano, ritmo, alcance, radio, vel, cae });
export const HIERROS: Record<ClaseId, [Hierro, Hierro]> = {
  cazador: [hierro('katana'), hierro('nodachi', 1.75, 0.62, 1.4)], artillera: [hierro('cohete'), hierro('mortero', 1.45, 0.72, 1, 1.35, 0.72, 13)], pendulo: [hierro('disco'), hierro('sierra', 0.55, 1, 0.75, 1.35, 0.6)], veladora: [hierro('farol'), hierro('incensario', 2.1, 0.5, 1, 1.6, 0.75)], hilandera: [hierro('aguja'), hierro('punzon', 3.4, 0.3, 1, 1.5, 1.25)],
};
export interface Clase {
  id: ClaseId; ocupa: boolean; arma: Hierro; /** Qué lleva en el secundario y en el especial. */ kit: readonly number[];
  tick(g: Partida, e: Entrada, dt: number): void;
  /** Un enemigo te pega cuerpo a cuerpo: true si lo parás. */
  para(g: Partida, e: Enemigo): boolean;
  /** Algo viene hacia vos: true si se devuelve. */
  desvia(g: Partida, pos: V3): boolean;
  /** Algo cortó su definitivo por la mitad: suelta lo que tenga a medio hacer. */ interrumpe?(): void;
}
export const nuevaClase = (id: ClaseId, arma = 0, kit: readonly number[] = [0, 0]): Clase => { const c = id === 'cazador' ? new Cazador() : id === 'artillera' ? new Artillera() : id === 'hilandera' ? new Hilandera() : id === 'veladora' ? new Veladora() : new Pendulo(); c.arma = HIERROS[id][arma] ?? HIERROS[id][0]; c.kit = [KIT[id].alt[kit[0]] ? kit[0] : 0, KIT[id].especial[kit[1]] ? kit[1] : 0]; return c; };
/** El banco de pruebas: lo que cada clase puede llevar en el botón secundario y en el especial. La primera es la de siempre. */
export const KIT: Record<ClaseId, { alt: string[]; especial: string[] }> = {
  cazador: { alt: ['desvio'], especial: ['gancho', 'cruza'] }, artillera: { alt: ['escopeta', 'pegote', 'fuelle'], especial: ['caldera', 'sifon'] }, pendulo: { alt: ['lance'], especial: ['clava', 'estallido'] }, hilandera: { alt: ['hilo'], especial: ['jala', 'lanzar'] }, veladora: { alt: ['vela'], especial: ['trueque', 'candela'] },
};

export class Cazador implements Clase {
  id: ClaseId = 'cazador'; kit: readonly number[] = [0, 0]; /** Tajo de paso en curso, y cuánto falta para el próximo. */ cruce: { dir: V3; queda: number; antes: number; dio: Set<number>; de: V3 } | null = null; tCruza = 0; private listo = 0; arma = HIERROS.cazador[0];
  corte: { n: number; t: number; dio: Set<number>; toco: boolean } | null = null; combo = 0; private tCorte = 9; private recupera = 0;
  tDesvio = 9; perfecto = 9;
  gancho: { p: V3; l: number; t: number } | null = null; private tGancho = 9;
  embiste: { en: Enemigo; t: number; dir: V3; antes: number } | null = null; private tEmbiste = 9;
  /** El definitivo: a quiénes marcó y en qué orden los cruza. Con pocos, vuelve sobre los mismos. */ tajo: { ens: Enemigo[]; pases: Enemigo[] } | null = null;
  /** Lo que la mira tiene a mano; lo dibujan el HUD y las señales. */
  mira: { gancho: V3 | null; en: Enemigo | null } = { gancho: null, en: null };
  /** Adelanta la próxima embestida, y el tajo de paso si es lo que lleva: `k` es la parte de la espera. */ apurar(k: number): void { this.tEmbiste += N.embiste.espera * k; this.tCruza = Math.max(0, this.tCruza - N.cruza.espera * k); }
  /** 1 cuando la embestida está lista. */ get cargaEmbiste(): number { return Math.min(1, this.tEmbiste / N.embiste.espera); }
  get ocupa(): boolean { return !!(this.gancho || this.embiste || this.tajo || this.cruce); }

  tick(g: Partida, e: Entrada, dt: number): void {
    const j = g.jugador, dir = mirada(j.yaw, j.pitch); this.tCorte += dt; this.tDesvio += dt; this.perfecto += dt; this.tGancho += dt; this.tEmbiste += dt; this.recupera -= dt;
    if (this.tajo) { this.tajar(g); return; }
    this.mira = { gancho: this.buscarGancho(g, dir), en: g.objetivo(j.ojo, dir, N.embiste.alcance, N.embiste.cono) };
    if (j.pulso.final && g.estilo.carga >= 1) { j.pulso.final = false; if (this.empezarTajo(g, dir)) return; }
    if (j.pulso.impulso && this.mira.en && this.tEmbiste > N.embiste.espera && !this.embiste && !this.cruce) { j.pulso.impulso = false; const en = this.mira.en; this.gancho = null; j.impulso = null; j.trepa = null; j.pared = null; this.embiste = { en, t: 0, dir: unidad(resta(en.centro, j.centro)), antes: largoH(j.vel) }; g.ev('embiste', { p: copia(j.pos) }); }
    this.tCruza = Math.max(0, this.tCruza - dt); this.listo -= dt;
    if (this.kit[1] === 1 && this.tCruza <= 0 && !this.embiste && !this.cruce && j.toma('especial')) { const C = N.cruza, en = g.objetivo(j.ojo, dir, C.largo, C.cono), u = en ? unidad(resta(en.centro, j.centro)) : dir; if (j.riel) j.soltarRiel('cae', v3(), g.ev); this.tCruza = C.espera; j.pared = null; j.impulso = null; j.trepa = null; this.corte = null; this.cruce = { dir: j.enSuelo && u.y < 0.04 ? unidad(v3(u.x, 0.04, u.z)) : u, queda: en ? Math.min(C.largo, dist(en.centro, j.centro) + C.pasa) : C.largo, antes: largoH(j.vel), dio: new Set(), de: copia(j.centro) }; g.ev('embiste', { p: copia(j.pos) }); g.ev('corte', { n: 3 }); }
    if (this.kit[1] === 0 && j.toma('especial') && this.tGancho > N.gancho.espera && this.mira.gancho && !this.embiste) { this.gancho = { p: this.mira.gancho, l: dist(this.mira.gancho, j.centro), t: 0 }; this.saltoPrevio = e.salto; j.pared = null; j.impulso = null; j.trepa = null; if (j.enSuelo) { j.enSuelo = false; j.vel.y = Math.max(j.vel.y, 5.5); } j.recargarAire(); g.ev('gancho', { p: this.gancho.p }); }
    if (this.cruce) this.cruzar(g, dt); else if (this.embiste) this.embestir(g, dt); else if (this.gancho) this.colgar(g, e, dt); else j.tick(g.mundo, e, dt, g.ev);
    if (j.toma('alt') && this.tDesvio > N.desvio.espera) { this.tDesvio = 0; this.corte = null; g.ev('desvio'); }
    this.katana(g, dir, dt);
  }
  private buscarGancho(g: Partida, dir: V3): V3 | null {
    const j = g.jugador, o = j.ojo, tope = N.gancho.alcance * (1 + j.mods.gancho); let mejor: V3 | null = null, a = N.gancho.cono;
    for (const k of g.lev.anclas) { const u = resta(k.p, o), l = largo(u); if (l > tope || l < 3) continue; const q = Math.acos(lim(punto(u, dir) / l, -1, 1)); if (q < a && g.mundo.libre(o, k.p)) { a = q; mejor = k.p; } }
    if (mejor) return mejor; const h = g.mundo.rayo(o, dir, tope); return h && h.t > 3 && h.s.mat !== 'invisible' ? h.p : null;
  }
  private colgar(g: Partida, e: Entrada, dt: number): void {
    const j = g.jugador, q = this.gancho!, G = N.gancho, fuerza = 1 + j.mods.gancho * 0.8; q.t += dt; let u = resta(q.p, j.centro); const l = largo(u); u = por(u, 1 / Math.max(l, 0.01));
    const brincaria = e.salto && !this.saltoPrevio;
    const f = adelante(j.yaw), r = derecha(j.yaw), w = v3(f.x * e.mz + r.x * e.mx, 0, f.z * e.mz + r.z * e.mx);
    j.vel.y -= N.aire.gravedad * dt * 0.8; const va = punto(j.vel, u), tira = G.tiraMax * fuerza; if (va < tira) j.vel = mas(j.vel, u, Math.min(G.tira * fuerza * dt, tira - va)); j.vel = mas(j.vel, w, G.control * dt);
    q.l = Math.min(q.l, l); if (l >= q.l) { const fuera = -punto(j.vel, u); if (fuera > 0) j.vel = mas(j.vel, u, fuera); }
    const s = largo(j.vel); if (s > G.topeVel * fuerza) j.vel = por(j.vel, (G.topeVel * fuerza) / s); j.enSuelo = false; j.avanzar(g.mundo, dt, g.ev);
    const brinca = brincaria && q.t > 0.05; this.saltoPrevio = e.salto;
    if (brinca || !e.especial || q.t > G.dura || l < G.minimo) { j.tBuffer = 9; if (brinca) j.vel.y = Math.max(j.vel.y, 0) + G.saltoFinal; else if (l < G.minimo) j.vel.y = Math.max(j.vel.y, 7); this.gancho = null; this.tGancho = 0; g.ev('gancho-fin'); if (j.mods.latigazo && q.t > 0.35) g.reventar(j.centro, 4.5, 32 * j.mods.latigazo, 'latigazo'); }
  }
  private saltoPrevio = true;
  /** Avanza el tajo de paso: a todos los que toca los corta una vez, y al salir el próximo corte ya es el tercero. */
  private cruzar(g: Partida, dt: number): void {
    const j = g.jugador, q = this.cruce!, C = N.cruza, a = copia(j.centro), pide = Math.min(q.queda, C.vel * dt); j.gracia = Math.max(j.gracia, 0.12); j.enSuelo = false; j.vel = por(q.dir, pide / dt); j.avanzar(g.mundo, dt, () => {}); const b = j.centro, hizo = dist(a, b); q.queda -= pide;
    for (const en of g.enemigos.slice()) { if (q.dio.has(en.id) || en.vida <= 0 || en.estado === 'nace' || aSegmento(en.centro, a, b).d > en.radio + C.ancho) continue; q.dio.add(en.id); g.golpear(en, C.dano * this.arma.dano, 'cruza', q.dir); this.tCruza = Math.min(this.tCruza, en.vida <= 0 ? 0 : C.pega); if (q.dio.size === 1) g.congelar(N.peso.golpe * 0.6); }
    if (q.queda > 0.05 && hizo > pide * 0.3) return; const h = unidadH(q.dir), s = Math.max(C.salida, q.antes); this.cruce = null; this.listo = 1.6; j.recargarAire(); j.lanzar(v3(h.x * s, Math.max(C.arriba, q.dir.y * s * 0.6), h.z * s)); g.ev('cruza-fin', { a: q.de, b: copia(b) });
  }
  private embestir(g: Partida, dt: number): void {
    const j = g.jugador, q = this.embiste!, E = N.embiste; q.t += dt; const u = resta(q.en.centro, j.centro), l = largo(u); j.gracia = Math.max(j.gracia, 0.12);
    if (l > E.llega + q.en.radio && q.t < 0.6 && q.en.vida > 0) { q.dir = por(u, 1 / l); j.enSuelo = false; j.vel = por(q.dir, Math.min(E.velocidad, l / dt)); const a = copia(j.pos); j.avanzar(g.mundo, dt, () => {}); if (dist(a, j.pos) > 0.05) return; }
    const s = Math.max(E.salida, q.antes), h = unidadH(q.dir); this.embiste = null; this.tEmbiste = 0; j.recargarAire();
    if (l <= E.llega + q.en.radio + 0.6 && q.en.vida > 0) { const r = g.golpear(q.en, E.dano * (1 + 0.45 * j.mods.embiste), 'embiste', q.dir, j.pos); if (r === 'escudo') { j.lanzar(v3(-h.x * N.guardian.rebote, 6, -h.z * N.guardian.rebote)); return; } g.congelar(N.peso.golpe); if (r === 'muerto' || j.mods.embiste) { this.tEmbiste = 9; } if (r === 'muerto') { j.aguante = Math.min(j.cargas, j.aguante + 1); } }
    j.lanzar(v3(h.x * s, E.arriba, h.z * s));
  }
  private katana(g: Partida, dir: V3, dt: number): void {
    const K = N.katana, j = g.jugador, A = this.arma, dura = K.corte / (j.cadencia * A.ritmo);
    if (j.pulso.fuego && this.recupera <= 0 && this.tDesvio > 0.15 && (!this.corte || this.corte.t > dura * K.encadena)) {
      j.pulso.fuego = false; this.combo = this.listo > 0 ? 3 : this.tCorte < K.ventana + dura ? (this.combo % 3) + 1 : 1; this.corte = { n: this.combo, t: 0, dio: new Set(), toco: false }; this.tCorte = this.listo = 0; g.ev('corte', { n: this.combo }); if ((this.combo === 3 || j.mods.guadana) && j.mods.onda) for (let k = 0; k < j.mods.onda; k++) { const a = j.yaw + (j.mods.onda > 1 ? (k - 0.5) * 0.22 : 0); g.disparar({ pos: mas(j.ojo, dir, 1), vel: por(mirada(a, j.pitch), 46), de: 'jugador', dano: 55, filo: true }); }
      const en = g.objetivo(j.ojo, dir, K.iman, K.imanArco); // el imán cierra la distancia
      if (en && !this.ocupa) { const u = resta(en.centro, j.centro), l = largo(u); if (l > 2.3) { const h = unidadH(u), s = Math.max(K.imanVel, largoH(j.vel)); j.vel.x = h.x * s; j.vel.z = h.z * s; if (!j.enSuelo) j.vel.y = lim(u.y * 4 + 2, -10, 12); } }
    }
    if (!this.corte) return; const c = this.corte; c.t += dt; const fin = c.n === 3;
    if (c.t >= K.golpeDesde && c.t <= K.golpeHasta / A.ritmo) for (const en of g.enemigos) {
      if (c.dio.has(en.id) || en.estado === 'nace') continue; const u = resta(en.centro, j.ojo), l = largo(u) - en.radio;
      if (l > K.alcance * A.alcance * (fin ? K.alcanceRemate : 1) * j.mods.radio || (Math.acos(lim(punto(unidad(u), dir), -1, 1)) > K.arco && l > 1) || !g.mundo.libre(j.ojo, en.centro)) continue;
      c.dio.add(en.id); const lado = derecha(j.yaw), corte = c.n === 1 ? unidad(suma(lado, v3(0, -0.6, 0))) : c.n === 2 ? unidad(suma(por(lado, -1), v3(0, -0.4, 0))) : v3(0, -1, 0), r = g.golpear(en, (fin ? K.remate : K.dano) * A.dano, fin ? 'remate' : 'corte', corte, j.pos);
      if (r === 'escudo') { const h = unidadH(u); j.lanzar(v3(-h.x * N.guardian.rebote * 0.7, 4, -h.z * N.guardian.rebote * 0.7)); this.corte = null; this.recupera = 0.25; return; }
      if (!c.toco) { c.toco = true; g.congelar(fin ? N.peso.remate : N.peso.golpe); g.curar(K.cura); if (!j.enSuelo) { j.vel.y = Math.max(j.vel.y, 3.2); j.recargarAire(); } }
    }
    if (c.t >= dura) { this.corte = null; if (fin) this.recupera = K.recupera / j.cadencia; }
  }
  para(g: Partida, e: Enemigo): boolean { return this.parar(g, e.centro, () => { e.aturdir(); e.abierto = Math.max(e.abierto, N.desvio.abre); }); }
  desvia(g: Partida, pos: V3): boolean { return this.parar(g, pos, () => {}); }
  private parar(g: Partida, pos: V3, si: () => void): boolean {
    const D = N.desvio, j = g.jugador; const amplia = 1 + j.mods.desvio; if (this.tDesvio > D.ventana * amplia) return false; const u = resta(pos, j.ojo); if (largo(u) > D.alcance || Math.acos(lim(punto(unidad(u), mirada(j.yaw, j.pitch)), -1, 1)) > D.arco) return false;
    const p = this.tDesvio <= D.perfecto * amplia; si(); g.parry(p, pos); if (p && j.mods.espejo) for (const en of g.cercanosA(j.centro, 32, 1 + j.mods.espejo)) g.disparar({ pos: mas(j.centro, unidad(resta(en.centro, j.centro)), 0.8), vel: por(unidad(resta(en.centro, j.centro)), 52), de: 'jugador', dano: 60, filo: true }); if (p) { this.perfecto = 0; this.tDesvio = Math.min(this.tDesvio, 0.05); } return true;
  }
  private empezarTajo(g: Partida, dir: V3): boolean {
    const T = N.tajo, j = g.jugador, o = j.ojo; const ens = g.rivales.filter((e) => e.estado !== 'nace' && dist(e.centro, o) < T.alcance && Math.acos(lim(punto(unidad(resta(e.centro, o)), dir), -1, 1)) < T.cono && g.mundo.libre(o, e.centro)).sort((a, b) => dist(a.pos, j.pos) - dist(b.pos, j.pos)).slice(0, T.objetivos);
    if (!ens.length) return false; this.gancho = null; this.embiste = null; this.cruce = null; this.corte = null; const pases = recorrido(g, j.centro, ens, N.cine.cazador.pases); this.tajo = { ens, pases }; empezar(g, 'cazador', ens, 0, pases.length); g.ev('tajo', { n: ens.length }); return true;
  }
  /** Los cruza de a uno, cada vez más rápido. Nadie cae todavía: guarda el sable y recién ahí se abren todos los cortes juntos. */
  private tajar(g: Partida): void {
    const T = N.tajo, C = N.cine.cazador, j = g.jugador, q = this.tajo!, c = g.cine!; j.vel = v3(); if (!correr(g) || !acabo(g)) return;
    if (c.f === 'prepara' || c.f === 'corta') {
      while (c.i < q.pases.length && q.pases[c.i].vida <= 0) c.i++; const en = q.pases[c.i];
      if (en) { const i = c.i++; pasar(g, 'corta', Math.max(T.minimo, T.paso - T.apura * i)); c.de = copia(j.pos); this.cruzarA(g, en, i); c.a = copia(j.pos); if (dist(c.de, c.a) > 0.3) c.dir = unidadH(resta(c.a, c.de)); g.ev('tajo-paso', { p: copia(en.centro), i: c.i, a: copia(c.de), b: copia(c.a) }); return; }
      pasar(g, 'guarda', C.guarda); return;
    }
    if (c.f === 'guarda') { let p = copia(j.centro), k = 0; for (const en of q.ens) if (en.vida > 0 && g.enemigos.includes(en)) { const r = T.dano * (en.jefe ? 1.6 : 1); if (!k++) p = copia(en.centro); g.golpear(en, r, 'tajo', unidad(v3(Math.sin(k * 2.4), -0.5, Math.cos(k * 2.4)))); } pasar(g, 'sale', C.sale); pegar(g, p, 1, C.para); g.ev('tajo-fin'); return; }
    this.tajo = null; terminar(g); j.vel = v3(0, 6, 0); j.enSuelo = false; j.recargarAire();
  }
  /** Aparece del otro lado de uno, donde entre. Al que es enorme lo cruza de costado a costado. */
  private cruzarA(g: Partida, en: Enemigo, i: number): void {
    const j = g.jugador, l = largoH(resta(en.pos, j.pos)), u = l > 0.5 ? unidadH(resta(en.pos, j.pos)) : v3(Math.sin(i * 2.4), 0, Math.cos(i * 2.4)), R = en.radio + 1.9;
    for (const [k, a] of [[R, 0], [R, 0.7], [R, -0.7], [-R, 0], [en.jefe ? R + 2 : 0, 0]]) { const w = v3(u.x * Math.cos(a) + u.z * Math.sin(a), 0, u.z * Math.cos(a) - u.x * Math.sin(a)), p = v3(en.pos.x + w.x * k, en.pos.y + 0.2, en.pos.z + w.z * k); if (cabe(g.mundo, p, j.radio, j.alto) && (k === 0 || g.mundo.libre(v3(p.x, p.y + 1, p.z), en.centro))) { j.pos = p; return; } }
  }
  interrumpe(): void { this.tajo = null; }
}

export interface Cohete { id: number; pos: V3; vel: V3; t: number; guia: Enemigo | null; /** Carga que se queda pegada hasta que se la detona. */ pega?: boolean; quieto?: boolean; en?: Enemigo | null; /** Cuánto de más pega. */ k?: number }
/** Cuánto le falta para pegar (1: ya está pegando), o 0 si no hay nada que cortarle. */
const pegando = (e: Enemigo): number => (e.neutro || e.vida <= 0 ? 0 : e.estado === 'golpe' ? 1 : e.estado === 'prepara' && e.aviso >= N.contra.desde ? e.aviso : 0);
export class Artillera implements Clase {
  id: ClaseId = 'artillera'; kit: readonly number[] = [0, 0]; tEspecial = 9; get esperaE(): number { return this.kit[1] ? N.sifon.espera : N.caldera.espera; } get esperaAlt(): number { return [N.escopeta, N.pegote, N.fuelle][this.kit[0]].espera; } arma = HIERROS.artillera[0]; /** Su definitivo: suelta los cohetes y sale detrás. */ bolido: { dir: V3 } | null = null; get ocupa(): boolean { return !!this.bolido; } cohetes: Cohete[] = []; private cad = 1; /** Cuánto va de la recarga de la zurda, de 0 a 1. */ get cargada(): number { return Math.min(1, (this.tEscopeta * this.cad) / this.esperaAlt); }
  tCohete = 9; tEscopeta = 9; combustible = N.planeo.combustible; planea = false; salva: { n: number; t: number } | null = null; private ids = 0;
  /** Retrocesos enteros que quedan en este vuelo. */ canos: number = N.escopeta.canos; /** Tiros al rojo que dejó un parry, y cuánto les queda. */ rojo = 0; tRojo = 0; /** El parry sigue abierto: hacia dónde, y si ya contó. */ private contra = { t: 9, dir: v3(0, 0, 1), dio: true };
  tick(g: Partida, e: Entrada, dt: number): void {
    const j = g.jugador, dir = mirada(j.yaw, j.pitch), P = N.planeo; this.tCohete += dt; this.cad = j.cadencia; const antes = this.cargada; this.tEscopeta += dt; if (!this.kit[0] && antes < 1) for (const [k, t] of [[N.escopeta.abreEn, 'quiebra'], [N.escopeta.cierraEn, 'cierra-canos']] as const) if (antes < k && this.cargada >= k) g.ev(t); this.tEspecial += dt; this.contra.t += dt; if (this.rojo && (this.tRojo -= dt) <= 0) this.rojo = 0; if (j.enSuelo || j.pared || j.riel || j.barra) this.canos = N.escopeta.canos;
    if (j.enSuelo || j.pared) this.combustible = Math.min(P.combustible * (1 + j.mods.planeo), this.combustible + dt * 4 * (1 + j.mods.planeo));
    if (this.bolido) { this.volarse(g, e, dt, dir); return; }
    const planea = e.salto && !j.enSuelo && !j.pared && j.vel.y < 1.5 && j.tAire > 0.25 && this.combustible > 0; if (planea !== this.planea) g.ev(planea ? 'planeo' : 'planeo-fin'); this.planea = planea; if (planea) this.combustible -= dt;
    j.tick(g.mundo, e, dt, g.ev, planea ? { caida: P.caida, giro: P.giro, empuje: P.empuje * (1 + j.mods.planeo * 0.5) } : null);
    if (e.fuego && this.tCohete > N.cohete.espera / (j.cadencia * this.arma.ritmo)) { this.tCohete = 0; j.pulso.fuego = false; this.lanzar(g, dir, j.mods.guia ? g.objetivo(j.ojo, dir, 60, 0.18 + 0.12 * j.mods.guia) : null); g.ev('cohete'); }
    if (j.pulso.final && g.estilo.carga >= 1) { this.bolido = { dir }; this.planea = false; empezar(g, 'artillera', g.rivales.filter((q) => q.estado !== 'nace').sort((a, b) => dist(a.pos, j.pos) - dist(b.pos, j.pos)).slice(0, N.cohete.salva), N.bolido.radio, N.cohete.salva); g.ev('salva'); return; } j.pulso.final = false;
    if (j.pulso.alt && this.tEscopeta > this.esperaAlt / j.cadencia) { j.pulso.alt = false; this.tEscopeta = 0; if (this.kit[0] === 1) this.pegar(g, dir); else if (this.kit[0] === 2) this.soplar(g, dir); else this.perdigonada(g, dir); }
    else if (j.pulso.alt && !this.kit[0] && this.esperaAlt / j.cadencia - this.tEscopeta > N.escopeta.cola) { j.pulso.alt = false; g.ev('seco'); } // a media recarga no dispara ni queda pendiente
    else if (j.pulso.alt && !this.kit[0] && this.esperaAlt / j.cadencia - this.tEscopeta > N.escopeta.cola) { j.pulso.alt = false; g.ev('seco'); } // a media recarga no dispara ni queda pendiente
    if (this.tEspecial > this.esperaE && (this.kit[1] === 1 || this.combustible > 0.3) && j.toma('especial')) { this.tEspecial = 0; if (this.kit[1] === 1) this.chupar(g, dir); else this.hervir(g, dir); }
    if (this.contra.t < N.contra.ventana) this.rebatir(g); this.volar(g, dt);
  }
  /** Primero los cohetes, uno tras otro. Después se enciende la mochila y el séptimo es ella: va a donde se apunta, dobla con la mira y al chocar explota y rebota. */
  private volarse(g: Partida, e: Entrada, dt: number, dir: V3): void {
    const C = N.cine.artillera, B = N.bolido, j = g.jugador, q = this.bolido!, c = g.cine!; if (c.f !== 'vuela' && c.f !== 'rebota') { j.vel = v3(); } const va = correr(g); this.volar(g, dt); if (!va) return;
    if (c.f === 'prepara') { if (acabo(g)) { this.salva = { n: N.cohete.salva, t: 0 }; pasar(g, 'suelta', N.cohete.salva * 0.09 + C.suelta, 0.3); } return; }
    if (c.f === 'suelta') {
      const s = this.salva; if (s && (s.t -= g.dtReal) <= 0) { s.t = 0.09; const k = s.n--, r = derecha(j.yaw), d = unidad(suma(suma(dir, por(r, (k % 2 ? 0.5 : -0.5) * (0.4 + k * 0.12))), v3(0, 0.45, 0))), vivos = c.ens.filter((x) => x.vida > 0); this.lanzar(g, d, vivos.length ? vivos[k % vivos.length] : null); g.ev('cohete'); if (s.n <= 0) this.salva = null; }
      if (acabo(g)) pasar(g, 'enciende', C.enciende); return;
    }
    if (c.f === 'enciende') { c.dir = dir; if (!acabo(g)) return; q.dir = j.enSuelo && dir.y > -0.35 && dir.y < 0.06 ? unidad(v3(dir.x, 0.06, dir.z)) : dir; j.enSuelo = false; pasar(g, 'vuela', B.dura, 1); g.ev('bolido', { p: copia(j.centro), dir: q.dir }); return; }
    if (c.f === 'vuela') {
      const ang = Math.acos(lim(punto(q.dir, dir), -1, 1)), k = ang > 1e-3 ? Math.min(1, (B.gira * dt) / ang) : 0; q.dir = unidad(mas(por(q.dir, 1 - k), dir, k)); c.dir = q.dir; const a = copia(j.centro), paso = B.velocidad * dt, h = g.mundo.rayo(a, q.dir, paso + j.radio + 0.35), en = g.rivales.find((x) => x.vida > 0 && x.estado !== 'nace' && aSegmento(x.centro, a, mas(a, q.dir, paso)).d < x.radio + 1);
      if (!h && !en && !acabo(g)) { j.vel = por(q.dir, B.velocidad); j.enSuelo = false; j.avanzar(g.mundo, dt, () => {}); if (dist(a, j.centro) > paso * 0.3) return; }
      const n = h && !en ? h.n : por(q.dir, -1), v = mas(q.dir, n, -2 * punto(q.dir, n)), s = B.rebote; g.explotar(mas(j.centro, q.dir, 0.6), B.radio * j.mods.radio, B.dano * this.arma.dano, false); j.lanzar(v3(v.x * s, Math.max(v.y * s, 0) * 0.5 + B.alza, v.z * s)); j.recargarAire(); this.combustible = N.planeo.combustible * (1 + j.mods.planeo); this.canos = N.escopeta.canos;
      c.a = copia(j.pos); pasar(g, 'rebota', C.rebota, 0.6); pegar(g, mas(a, q.dir, 0.6), 1, C.para); return;
    }
    j.tick(g.mundo, e, dt, g.ev); if (acabo(g)) { this.bolido = null; terminar(g); }
  }
  interrumpe(): void { this.bolido = null; this.salva = null; }
  private lanzar(g: Partida, d: V3, guia: Enemigo | null): void { const j = g.jugador; this.cohetes.push({ id: ++this.ids, pos: mas(j.ojo, d, 0.5), vel: suma(por(d, N.cohete.velocidad * this.arma.vel), por(j.vel, 0.15)), t: 0, guia }); }
  /** Lleno: el cohete queda listo y vuelve algo de planeo. Es lo que une una cosa con la otra. */
  private recarga(g: Partida): void { this.tCohete = 9; this.combustible = Math.min(N.planeo.combustible * (1 + g.jugador.mods.planeo), this.combustible + N.escopeta.combustible); g.ev('recarga'); }
  /** Cargas que se pegan a lo que tocan, aunque camine. Con alguna pegada, el mismo botón las revienta todas. */
  private pegar(g: Partida, dir: V3): void {
    const K = N.pegote, j = g.jugador, l = this.cohetes.filter((c) => c.quieto); if (l.length) { this.cohetes = this.cohetes.filter((c) => !c.quieto); for (const c of l) this.revienta(g, c); return; }
    if (this.cohetes.filter((c) => c.pega).length >= K.max) return; this.cohetes.push({ id: ++this.ids, pos: mas(j.ojo, dir, 0.5), vel: suma(por(dir, K.velocidad), por(j.vel, 0.4)), t: 0, guia: null, pega: true }); g.ev('pegote');
  }
  /** Una carga que estalla remata a los que están de rodillas; al que la lleva encima le corta el golpe o le abre el portón. */
  private revienta(g: Partida, c: Cohete): void {
    const K = N.pegote, r = K.radio * g.jugador.mods.radio, en = c.en; if (en && en.vida > 0 && !en.neutro) { const pega = pegando(en); if (pega && !en.jefe) { g.parry(pega > N.contra.perfecto, en.centro); en.aturdir(); en.abierto = Math.max(en.abierto, N.desvio.abre); } if (en.k === 'guardian' && en.rendido <= 0) abrir(g, en, unidadH(resta(en.pos, g.jugador.pos)), pega > 0, 1, 'explosion'); }
    for (const o of g.cercanosA(c.pos, r, 12)) if (o.rendido > 0) ejecutar(g, o, unidadH(resta(o.pos, g.jugador.pos))); g.explotar(c.pos, r, K.dano * this.arma.dano);
  }
  /** Un soplido de fuelle: manda a volar, devuelve lo que venía y apura los cohetes propios. */
  private soplar(g: Partida, dir: V3): void {
    const F = N.fuelle, j = g.jugador, o = j.ojo; let dio = 0, paro = 0; for (const en of g.cercanosA(o, F.alcance, 12)) { if (punto(unidad(resta(en.centro, o)), dir) < F.cono || !g.mundo.libre(o, en.centro)) continue; dio++; const cerca = dist(en.centro, o) < N.escopeta.quema + en.radio, pega = pegando(en); if (cerca && en.rendido > 0) { ejecutar(g, en, dir); continue; } if (cerca && pega && !en.jefe) { paro = Math.max(paro, pega); en.aturdir(); } if (cerca && en.k === 'guardian' && en.estado !== 'aturdido') { abrir(g, en, dir, pega > 0, F.dano, 'fuelle'); continue; }
      const r = g.golpear(en, F.dano, 'fuelle', dir, j.pos); if (r !== 'escudo' && !clavado(en) && en.vida > 0) despedir(en, mas(por(dir, F.empuje), v3(0, 1, 0), F.alza)); }
    for (const b of g.bolas) if (b.de === 'enemigo' && dist(b.pos, o) < F.alcance && punto(unidad(resta(b.pos, o)), dir) > F.cono) { b.de = 'jugador'; b.vel = por(dir, largo(b.vel) * 1.6); b.dano = N.desvio.dano; g.estilo.sumar(g, 'bola', 80); g.ev('desvia', { p: b.pos }); }
    for (const c of this.cohetes) if (!c.quieto && dist(c.pos, o) < 16 && punto(unidad(resta(c.pos, o)), dir) > 0.4) { c.vel = por(dir, N.cohete.velocidad * F.cohete); c.k = 1.4; }
    if (paro) g.parry(paro > N.contra.perfecto, mas(o, dir, 2)); this.empujon(g, dir, F.retro); if (dio) this.recarga(g); g.ev('fuelle', { p: mas(o, dir, 2), dir }); g.ev('revienta', { p: mas(o, dir, 3), r: 2.6, tipo: 'choque' });
  }
  /** La caldera de la espalda, de un golpe: arriba y hacia donde se mira, y quema lo que quede debajo. */
  private hervir(g: Partida, dir: V3): void { const C = N.caldera, j = g.jugador; this.combustible = Math.max(0, this.combustible - C.gasta); g.reventar(j.centro, C.radio, C.dano, 'choque'); if (j.riel) j.soltarRiel('cae', v3(), g.ev); j.lanzar(v3(j.vel.x * 0.45 + dir.x * C.avanza, Math.max(C.sube, dir.y * C.avanza), j.vel.z * 0.45 + dir.z * C.avanza)); g.ev('bota', { p: copia(j.pos) }); }
  /** Junta a los que tenga delante en un solo montón, a la distancia justa para un cohete. */
  private chupar(g: Partida, dir: V3): void { const S = N.sifon, o = g.jugador.ojo, m = mas(o, dir, S.lejos); for (const en of g.cercanosA(o, S.alcance, 14)) { const u = resta(en.centro, o); if (en.jefe || punto(unidad(u), dir) < Math.cos(S.cono) || !g.mundo.libre(o, en.centro)) continue; const q = resta(m, en.centro), l = largo(q); en.aturdir(); en.vel = mas(por(q, Math.min(S.vel, l * 2.2) / Math.max(l, 0.1)), v3(0, 1, 0), 4.5); en.enSuelo = false; } g.ev('jala', { p: m, de: [], n: 1 }); }
  private perdigonada(g: Partida, dir: V3): void {
    const E = N.escopeta, C = N.contra, j = g.jugador, o = j.ojo, r = derecha(j.yaw), u = v3(dir.y * -Math.sin(j.yaw), Math.cos(j.pitch), dir.y * -Math.cos(j.yaw)), heridas = new Map<Enemigo, { d: number; n: number }>(), trazos: V3[] = [], plomo = E.perdigones + 3 * j.mods.culata, rojo = this.rojo > 0; if (rojo) this.rojo--;
    this.contra = { t: 0, dir, dio: false }; // antes que el plomo: quien muere de este tiro también estaba pegando
    for (const en of g.cercanosA(o, C.alcance, 8)) { const p = pegando(en); if (!p || en.jefe || !this.adelante(g, en.centro) || !g.mundo.libre(o, en.centro)) continue; en.aturdir(); en.abierto = Math.max(en.abierto, N.desvio.abre); this.parada(g, p > C.perfecto, en.centro); }
    this.rebatir(g);
    for (let i = 0; i < plomo; i++) {
      const a = i * 2.4, k = E.abre * Math.sqrt(i / plomo), d = unidad(suma(dir, suma(por(r, Math.cos(a) * k), por(u, Math.sin(a) * k)))), h = g.mundo.rayo(o, d, E.alcance); let l = h ? h.t : E.alcance, en: Enemigo | null = null;
      for (const q of g.enemigos) { if (q.estado === 'nace' || q.vida <= 0) continue; const s = punto(resta(q.centro, o), d); if (s < 0 || s > l) continue; const c = mas(o, d, s), y = lim(c.y, q.pos.y + 0.2, q.pos.y + q.alto); if (Math.hypot(c.x - q.pos.x, c.y - y, c.z - q.pos.z) < q.radio + 0.12) { l = s; en = q; } }
      if (en) { const w = heridas.get(en) ?? { d: 0, n: 0 }; w.d += E.dano * (l < 8 ? 1 : 1 - ((l - 8) / E.alcance) * 0.7); w.n++; heridas.set(en, w); } trazos.push(mas(o, d, l));
    }
    for (const [en, w] of heridas) {
      const l = dist(en.centro, o) - en.radio, cerca = l < E.quema; if (cerca && !en.neutro && this.canos < E.canos) this.canos++; if (cerca && en.rendido > 0) { ejecutar(g, en, dir); continue; }
      const d = w.d * (rojo ? C.rojo : 1) * (en.lanzado > 0 || (!en.enSuelo && !VOLADOR.has(en.k)) ? E.vuela : 1) * (l < 6 ? E.cerca : 1); if (cerca && en.k === 'guardian' && en.cubre(j.pos) && !abrir(g, en, dir, false, 1, 'escopeta')) continue;
      if (g.golpear(en, d, 'escopeta', dir, j.pos) === 'escudo' || en.vida <= 0) continue; if (l < 3.4 && w.n > plomo * 0.55 && !clavado(en) && en.k !== 'guardian' && en.rendido <= 0) { const s = E.manda / pesoDe(en); despedir(en, v3(dir.x * s, Math.max(dir.y * s, 0) + 4, dir.z * s)); } else en.vel = mas(en.vel, dir, d * 0.12);
    }
    if (rojo) { const h = [...heridas.keys()].sort((a, b) => dist(a.centro, o) - dist(b.centro, o))[0], q = g.mundo.rayo(o, dir, E.alcance); if (h || q) g.reventar(h ? h.centro : mas(q!.p, dir, -0.2), C.rojoRadio, C.rojoDano, 'contra'); }
    if (heridas.size) { g.congelar(N.peso.golpe * (rojo ? 1.4 : 0.95)); this.recarga(g); }
    this.empujon(g, dir, E.retro * (1 + 0.25 * j.mods.culata) * (rojo ? C.rojoRetro : 1)); g.ev('escopeta', { trazos, rojo, dir });
  }
  /** El retroceso se suma a lo que se traía. Dos por vuelo empujan enteros; pisar, tocar una pared o pegarle a alguien de cerca los devuelve. Apuntando al piso, despega. */
  private empujon(g: Partida, dir: V3, fuerza: number): void {
    const j = g.jugador, E = N.escopeta, abajo = dir.y < -0.5; if (j.riel || j.barra) return; if (j.enSuelo && !abajo) { j.vel = mas(j.vel, v3(dir.x, 0, dir.z), -fuerza * 0.45); return; }
    const lleno = this.canos > 0; if (lleno) this.canos--; const v = mas(j.vel, dir, -fuerza * (lleno ? 1 : E.vacio)); if (lleno && abajo) v.y = Math.max(v.y, E.alza); v.y = Math.min(v.y, Math.max(E.tope, j.vel.y)); if (j.enSuelo) j.lanzar(v); else j.vel = v;
  }
  private adelante(g: Partida, p: V3): boolean { const j = g.jugador; return punto(unidad(resta(p, j.ojo)), mirada(j.yaw, j.pitch)) > Math.cos(N.contra.arco); }
  /** Los disparos que entran en el tiro vuelven más grandes, más rápidos y revientan donde peguen. */
  private rebatir(g: Partida): void {
    const C = N.contra, j = g.jugador, o = j.ojo; let m: Enemigo | null | undefined;
    for (const b of g.bolas) {
      const l = dist(b.pos, o); if (b.de !== 'enemigo' || b.t > 90 || l > C.bolas || !this.adelante(g, b.pos)) continue; if (b.filo) { b.t = 99; this.parada(g, l < C.justo, copia(b.pos)); continue; }
      if (m === undefined) m = g.objetivo(o, this.contra.dir, 70, 0.4); const s = Math.max(32, largo(b.vel) * C.vuelve); b.de = 'jugador'; b.t = 0; b.sigue = b.gira = undefined; b.r = Math.max(1.7, (b.r ?? 1) * 1.3); b.dano = C.bolaDano; b.vel = por(m ? unidad(resta(m.centro, b.pos)) : this.contra.dir, s); b.estalla = { r: C.radio, dano: C.estalla }; g.ev('desvia', { p: copia(b.pos) }); this.parada(g, l < C.justo, copia(b.pos));
    }
  }
  /** El parry de la escopeta, una vez por tiro: recarga todo, barre lo de adelante y deja el próximo tiro al rojo. */
  private parada(g: Partida, perfecto: boolean, p: V3): void {
    if (this.contra.dio) return; this.contra.dio = true; const C = N.contra, E = N.escopeta, j = g.jugador, dir = this.contra.dir, o = j.ojo; g.parry(perfecto, p); this.tEscopeta = 9; this.canos = E.canos; this.recarga(g); this.rojo = 1 + j.mods.contrafuego + (perfecto ? 1 : 0); this.tRojo = C.dura; j.aguante = Math.min(j.cargas, j.aguante + 1); j.gracia = Math.max(j.gracia, 0.25);
    for (const en of g.cercanosA(o, C.onda, 12)) { if (en.neutro || !this.adelante(g, en.centro) || !g.mundo.libre(o, en.centro)) continue; if (en.rendido > 0) { ejecutar(g, en, dir); continue; } g.golpear(en, C.dano * (perfecto ? 1.5 : 1), 'contra', dir); if (en.vida <= 0 || clavado(en) || en.rendido > 0) continue; if (en.k === 'guardian') { en.firme = N.patada.firme; en.aturdir(); en.t = -0.8; continue; } const u = unidadH(resta(en.pos, j.pos)), s = C.manda / pesoDe(en); despedir(en, v3(u.x * s, 5, u.z * s)); }
    if (!j.enSuelo && !j.riel && !j.barra) j.vel = mas(j.vel, dir, -C.retro); g.ev('contra', { p: mas(o, dir, 1.6), dir, perfecto, r: C.onda });
  }
  private volar(g: Partida, dt: number): void {
    const C = N.cohete, j = g.jugador;
    this.cohetes = this.cohetes.filter((c) => {
      c.t += dt; if (c.quieto) { if (c.en) { if (c.en.vida <= 0) { c.en = null; } else c.pos = mas(c.en.centro, v3(0, 1, 0), c.en.radio * 0.5); } return c.t < N.pegote.dura; } if (c.pega) c.vel.y -= N.pegote.cae * dt; else if (c.guia && c.guia.vida > 0 && c.t > 0.18) { const u = unidad(resta(c.guia.centro, c.pos)); c.vel = por(unidad(mas(unidad(c.vel), u, dt * 9)), C.velocidad); } else c.vel.y -= this.arma.cae * dt;
      const s = largo(c.vel), d = por(c.vel, 1 / s), h = g.mundo.rayo(c.pos, d, s * dt + 0.05); let fin = h ? h.p : null, toco: Enemigo | null = null; const hasta = h ? h.t : s * dt;
      for (const q of g.enemigos) if (q.estado !== 'nace') { const a = aSegmento(v3(q.pos.x, lim(c.pos.y, q.pos.y + 0.3, q.pos.y + q.alto - 0.3), q.pos.z), c.pos, mas(c.pos, d, hasta)); if (a.d < q.radio + 0.3) { fin = a.q; toco = q; } }
      if (fin && c.pega) { c.quieto = true; c.en = toco; c.pos = mas(fin, d, -0.12); c.t = 0; g.ev('aguja-clava', { p: c.pos, n: v3(0, 1, 0), dir: d }); return true; }
      if (fin) { g.explotar(mas(fin, d, -0.12), C.radio * this.arma.radio * j.mods.radio, C.dano * this.arma.dano * (c.k ?? 1)); return false; } c.pos = mas(c.pos, c.vel, dt); return c.t < 4;
    });
  }
  /** El golpe que llega con el humo todavía en el aire también se para. */
  para(g: Partida, e: Enemigo): boolean { const C = N.contra; if (this.contra.t > C.ventana || dist(e.centro, g.jugador.ojo) > C.alcance + e.radio || !this.adelante(g, e.centro)) return false; e.aturdir(); e.abierto = Math.max(e.abierto, N.desvio.abre); this.parada(g, this.contra.t < C.ventana * 0.6, e.centro); return true; }
  desvia(): boolean { return false; }
}

export class Pendulo implements Clase {
  id: ClaseId = 'pendulo'; kit: readonly number[] = [0, 0]; arma = HIERROS.pendulo[0];
  disco: { modo: 'mano' | 'va' | 'vuelve' | 'quieto' | 'caza'; pos: V3; vel: V3; hecho: number; t: number; rebotes: number; dio: Map<number, number> } = { modo: 'mano', pos: v3(), vel: v3(), hecho: 0, t: 0, rebotes: 0, dio: new Map() };
  lance: { t: number; antes: number; dir: V3; dio: Set<number> } | null = null; private tLance = 9; cadena = 0; tTiro = 9; tAtrapa = 9;
  /** El definitivo: el orden en que la rueda los visita, y cuántas veces a cada uno. */ presa: { pases: Enemigo[]; veces: Map<number, number> } | null = null; get ocupa(): boolean { return !!this.lance || !!this.presa; }
  tick(g: Partida, e: Entrada, dt: number): void {
    const j = g.jugador, dir = mirada(j.yaw, j.pitch), k = this.disco; this.tLance += dt; this.tTiro += dt; this.tAtrapa += dt; if (j.enSuelo && j.tCoyote === 0 && !this.lance) this.cadena = 0;
    if (this.presa) { this.cazar(g); this.orbitar(g, dt); return; } if (j.pulso.final && g.estilo.carga >= 1 && !this.lance) { const ps = g.rivales.filter((q) => q.estado !== 'nace' && dist(q.pos, j.pos) < N.caza.alcance).sort((a, b) => dist(a.pos, j.pos) - dist(b.pos, j.pos)).slice(0, N.caza.objetivos); if (ps.length) { const pases = recorrido(g, j.centro, ps, N.cine.pendulo.pases), veces = new Map<number, number>(); for (const p of pases) veces.set(p.id, (veces.get(p.id) ?? 0) + 1); this.presa = { pases, veces }; k.modo = 'mano'; k.dio.clear(); empezar(g, 'pendulo', ps, 0, pases.length); g.ev('caza'); return; } } j.pulso.final = false;
    if (j.pulso.fuego && this.tTiro > 0.14) { j.pulso.fuego = false; if (k.modo === 'mano') { k.modo = 'va'; k.pos = mas(j.ojo, dir, 0.6); k.vel = suma(por(dir, N.disco.velocidad * this.arma.vel), por(j.vel, 0.35)); k.hecho = 0; k.rebotes = 0; k.t = 0; k.dio.clear(); this.tTiro = 0; g.ev('disco'); } else k.modo = 'vuelve'; }
    if (j.toma('especial') && (k.modo === 'va' || k.modo === 'vuelve')) { if (this.kit[1] === 1) { g.reventar(k.pos, N.estallido.radio, N.estallido.dano, 'choque'); k.modo = 'vuelve'; k.dio.clear(); } else { k.modo = 'quieto'; k.t = 0; g.ev('clava', { p: copia(k.pos) }); } }
    if (j.pulso.alt && k.modo !== 'mano' && !this.lance && this.tLance > N.lance.espera) { j.pulso.alt = false; const u = resta(k.pos, j.centro); if (largo(u) > 1.5) { this.lance = { t: 0, antes: largo(j.vel), dir: unidad(u), dio: new Set() }; j.impulso = null; j.pared = null; j.trepa = null; g.ev('lance', { p: copia(j.pos) }); } }
    if (this.lance) this.lanzarse(g, dt); else j.tick(g.mundo, e, dt, g.ev);
    this.girar(g, dt); this.orbitar(g, dt);
  }
  /** La rueda sola, en segundos reales: dobla hacia cada uno, lo atraviesa, sigue de largo y busca al próximo. Después vuelve a la mano. */
  private cazar(g: Partida): void {
    const C = N.cine.pendulo, Z = N.caza, j = g.jugador, q = this.presa!, c = g.cine!, k = this.disco, dt = g.dtReal; j.vel = v3(); if (!correr(g)) return; k.t += dt;
    if (c.f === 'prepara') { if (acabo(g)) pasar(g, 'lanza', C.lanza); return; }
    if (c.f === 'lanza') { if (!acabo(g)) return; const u = unidad(resta(q.pases[0].centro, j.centro)); k.modo = 'caza'; k.pos = mas(j.ojo, u, 0.7); k.vel = por(unidad(v3(u.x, u.y + 0.25, u.z)), Z.velocidad); k.t = 0; c.dir = u; pasar(g, 'caza', Z.tope); g.ev('disco'); return; }
    if (c.f === 'caza') {
      while (c.i < q.pases.length && q.pases[c.i].vida <= 0) { c.i++; c.t = 0; } const en = q.pases[c.i]; if (!en) { k.modo = 'vuelve'; c.de = copia(k.pos); pasar(g, 'vuelve', C.vuelve); return; }
      const u = resta(en.centro, k.pos), l = largo(u), cierra = 11 + 130 * c.t * c.t, v = Z.velocidad, paso = v * dt; k.vel = por(unidad(mas(unidad(k.vel), por(u, 1 / Math.max(l, 0.01)), cierra * dt)), v); k.pos = mas(k.pos, k.vel, dt); c.dir = unidad(k.vel);
      if (l > en.radio + 0.6 + paso && !acabo(g)) return; if (l > en.radio + 1.2) k.pos = mas(en.centro, unidad(k.vel), -en.radio); // si no llega a tiempo, el corte la pone encima
      c.i++; c.t = 0; const p = copia(en.centro); g.golpear(en, Z.dano / q.veces.get(en.id)!, 'caza', unidad(k.vel)); const fin = !q.pases.slice(c.i).some((x) => x.vida > 0); pegar(g, p, fin ? 1 : 0.4 + (0.4 * c.i) / q.pases.length, fin ? C.para : Z.para); return;
    }
    if (c.f === 'vuelve') { const u = resta(j.centro, k.pos), l = largo(u); k.vel = por(u, Z.vuelta / Math.max(l, 0.01)); c.dir = por(u, 1 / Math.max(l, 0.01)); k.pos = mas(k.pos, k.vel, Math.min(dt, l / Z.vuelta)); if (l > 1.2 && !acabo(g)) return; this.atrapar(g); pasar(g, 'sale', C.sale, 0.3); return; }
    if (acabo(g)) { this.presa = null; terminar(g); }
  }
  interrumpe(): void { this.presa = null; this.disco.modo = 'mano'; }
  /** Hojas que giran alrededor del cuerpo (mejora). */
  hojas: V3[] = []; private corta = new Map<number, number>();
  private orbitar(g: Partida, dt: number): void {
    const j = g.jugador, gr = j.mods.planetario, n = j.mods.orbita + 2 * gr, R = gr ? 4.4 : 3; if (!j.mods.orbita) return; this.hojas = Array.from({ length: n }, (_, i) => { const a = g.t * 4.6 + (i * Math.PI * 2) / n; return v3(j.pos.x + Math.sin(a) * R, j.pos.y + 1, j.pos.z + Math.cos(a) * R); });
    for (const [id, t] of this.corta) { if (t <= dt) this.corta.delete(id); else this.corta.set(id, t - dt); }
    for (const en of g.enemigos) if (en.estado !== 'nace' && !this.corta.has(en.id)) for (const h of this.hojas) if (Math.hypot(h.x - en.pos.x, h.z - en.pos.z) < en.radio + 0.75 && h.y > en.pos.y - 0.3 && h.y < en.pos.y + en.alto + 0.3) { this.corta.set(en.id, 0.4); g.golpear(en, gr ? 44 : 24, 'orbita', unidad(resta(en.pos, j.pos)), h); break; }
  }
  private lanzarse(g: Partida, dt: number): void {
    const j = g.jugador, L = N.lance, q = this.lance!, k = this.disco; q.t += dt; const u = resta(k.pos, j.centro), l = largo(u); j.gracia = Math.max(j.gracia, 0.1);
    let fin = l < 1.5 || q.t > 1.1 || k.modo === 'mano';
    if (!fin) { q.dir = por(u, 1 / l); const a = copia(j.pos); j.enSuelo = false; j.vel = por(q.dir, Math.min(L.velocidad, l / dt)); j.avanzar(g.mundo, dt, () => {}); if (dist(a, j.pos) < L.velocidad * dt * 0.25) fin = true; }
    for (const en of g.enemigos) if (!q.dio.has(en.id) && en.estado !== 'nace' && dist(en.centro, j.centro) < en.radio + 1.5) { q.dio.add(en.id); if (g.golpear(en, L.dano * (1 + j.mods.eslabon * this.cadena), 'lance', q.dir, j.pos) !== 'escudo') g.congelar(N.peso.golpe * 0.6); }
    if (!fin) return; this.lance = null; this.tLance = 0; this.cadena++; const s = Math.min(L.tope, Math.max(L.salida, q.antes + L.suma));
    j.lanzar(v3(q.dir.x * s, Math.max(q.dir.y * s * 0.75, 0) + L.arriba, q.dir.z * s)); j.recargarAire(); j.aguante = Math.min(j.cargas, j.aguante + 0.34); if (dist(k.pos, j.centro) < 4) this.atrapar(g); else k.modo = 'vuelve'; g.ev('lance-fin', { n: this.cadena }); if (j.mods.pinball) g.reventar(j.centro, 4.5, 34 * j.mods.pinball, 'choque');
  }
  private atrapar(g: Partida): void { this.disco.modo = 'mano'; this.tTiro = 9; this.tAtrapa = 0; if (this.disco.dio.size) g.curar(N.disco.cura); g.ev('atrapa'); }
  private girar(g: Partida, dt: number): void {
    const k = this.disco, D = N.disco, j = g.jugador; if (k.modo === 'mano') return; k.t += dt; for (const [id, t] of k.dio) k.dio.set(id, t - dt);
    if (k.modo === 'va') {
      const s = largo(k.vel), d = por(k.vel, 1 / s), h = g.mundo.rayo(k.pos, d, s * dt + 0.3, 0.15);
      if (h) { if (k.rebotes++ < 1 + j.mods.rebotes) { k.vel = mas(k.vel, h.n, -2 * punto(k.vel, h.n)); k.dio.clear(); g.ev('rebote', { p: h.p }); } else k.modo = 'vuelve'; } else { k.pos = mas(k.pos, k.vel, dt); k.hecho += s * dt; } if (k.hecho > D.alcance * this.arma.alcance * j.mods.radio) { k.modo = 'vuelve'; k.dio.clear(); }
    } else if (k.modo === 'vuelve') { const u = resta(j.centro, k.pos), l = largo(u); k.vel = por(u, D.vuelta / Math.max(l, 0.01)); k.pos = mas(k.pos, k.vel, Math.min(dt, l / D.vuelta)); if (l < D.atrapa && !this.lance) { this.atrapar(g); return; } }
    else if (k.modo === 'quieto') { if (j.mods.remolino) for (const en of g.enemigos) { const u = resta(k.pos, en.centro), l = largo(u); if (l < 9 && l > 1.4 && !en.jefe && en.estado !== 'nace') en.vel = mas(en.vel, u, (dt * 26 * j.mods.remolino) / l); } if (k.t > D.reposo * (1 + 0.6 * j.mods.remolino)) { k.modo = 'vuelve'; k.dio.clear(); } }
    const quieto = k.modo === 'quieto', A = this.arma, filo = 1 + j.mods.eslabon * this.cadena;
    for (const en of g.enemigos) { if (en.estado === 'nace' || (k.dio.get(en.id) ?? 0) > 0) continue; const y = lim(k.pos.y, en.pos.y + 0.2, en.pos.y + en.alto); if (Math.hypot(k.pos.x - en.pos.x, k.pos.y - y, k.pos.z - en.pos.z) > en.radio + D.radio * A.radio * j.mods.radio * (1 + j.mods.disco) * (quieto ? 2.4 : 1)) continue; k.dio.set(en.id, (quieto ? D.cadencia : A.id === 'sierra' ? 0.13 : 0.5) / j.cadencia); const r = g.golpear(en, (quieto ? D.danoReposo : D.dano * A.dano) * filo, 'disco', unidad(k.vel), k.pos);
      if (r !== 'escudo' && k.modo === 'va' && j.mods.rebotes && k.rebotes < 1 + j.mods.rebotes) { const otro = g.cercanosA(k.pos, 18, 4).find((x) => x.id !== en.id && x.vida > 0 && !((k.dio.get(x.id) ?? 0) > 0)); if (otro) { k.rebotes++; k.hecho = Math.min(k.hecho, 8); k.vel = por(unidad(resta(otro.centro, k.pos)), largo(k.vel)); g.ev('rebote', { p: copia(k.pos) }); } } if (r === 'escudo' && k.modo === 'va') { k.modo = 'vuelve'; k.dio.clear(); k.dio.set(en.id, 0.1); } }
    for (const b of g.bolas) if (b.de === 'enemigo' && dist(b.pos, k.pos) < 1.6) { b.de = 'jugador'; b.vel = por(b.vel, -1.4); b.dano = N.desvio.dano; g.estilo.sumar(g, 'bola', 80); g.ev('desvia', { p: b.pos }); }
  }
  para(): boolean { return false; } desvia(): boolean { return false; }
}
