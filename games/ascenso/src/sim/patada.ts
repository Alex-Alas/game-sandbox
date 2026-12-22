// La patada, igual para los cuatro: empuja, interrumpe, devuelve y remata. Lo que sale volando sigue siendo un cuerpo:
// se estampa contra la piedra, voltea a otros como bolos o termina en el metal fundido. Acá viven también el pisotón y los calderos.
import { mover, type Contacto } from './colision.ts';
import { VOLADOR, type Clave, type Enemigo } from './enemigos.ts';
import { N } from './numeros.ts';
import { dentro } from './peligros.ts';
import type { Partida } from './partida.ts';
import { copia, dist, largo, largoH, lim, mas, mirada, por, punto, resta, unidad, unidadH, v3, type V3 } from './vec.ts';

/** Cuánto cuesta moverlos; el resto pesa 1. */
const PESO: Partial<Record<Clave, number>> = { guardian: 1.9, mortero: 1.35, zarza: 1.25, plomada: 1.15, caldero: 0.8 };
/** Ni los jefes ni sus pesas salen volando. */
export const clavado = (e: Enemigo): boolean => e.jefe || e.k === 'nucleo' || e.k === 'dia';
const cercano = (e: Enemigo, y: number): V3 => v3(e.pos.x, lim(y, e.pos.y, e.pos.y + e.alto), e.pos.z);

export class Patada {
  t = 9; private dio = new Set<number>(); private brinco = false;
  /** 0..1: cuánto falta para poder patear otra vez. */ get lista(): number { return Math.min(1, this.t / N.patada.espera); }
  tick(g: Partida, dt: number): void {
    const j = g.jugador, K = N.patada, dir = mirada(j.yaw, j.pitch); this.t += dt;
    if (j.pulso.patada && this.t >= K.espera && !g.clase.ocupa) {
      j.pulso.patada = false; this.t = 0; this.dio.clear(); this.brinco = false; g.ev('patea');
      const en = this.blanco(g, j.ojo, dir, K.busca, 0.6, null); if (en && !j.riel) { const u = resta(en.pos, j.pos), l = largoH(u) - en.radio; if (l > 1.5 && Math.abs(u.y) < 3) { const h = unidadH(u), s = Math.max(K.arrima, j.rapidez); j.vel.x = h.x * s; j.vel.z = h.z * s; } } // se arrima solo lo que falta
    }
    if (this.t < K.desde || this.t > K.hasta) return;
    for (const en of g.enemigos) {
      if (en.vida <= 0 || en.estado === 'nace' || this.dio.has(en.id)) continue; const u = resta(cercano(en, j.ojo.y - 0.4), j.ojo), l = largo(u) - en.radio;
      if (l > K.alcance * j.mods.radio || (l > 0.9 && Math.acos(lim(punto(unidad(u), dir), -1, 1)) > K.arco) || !g.mundo.libre(j.ojo, en.centro)) continue;
      this.dio.add(en.id); this.dar(g, en, dir); if (!j.enSuelo && !j.riel && !this.brinco) { this.brinco = true; j.pisoton = null; j.vel.y = Math.max(j.vel.y, K.brinco); j.recargarAire(); }
    }
  }
  /** Un proyectil que llega justo cuando el pie está afuera vuelve. */
  devuelve(g: Partida, p: V3): boolean { const j = g.jugador, u = resta(p, j.ojo); if (this.t > N.patada.hasta || largo(u) > 3.4 || punto(unidad(u), mirada(j.yaw, j.pitch)) < 0.3) return false; g.parry(this.t < 0.09, copia(p)); return true; }
  /** El cuerpo mejor alineado, sin importar si pelea: también sirve para calderos. */
  private blanco(g: Partida, o: V3, dir: V3, alcance: number, cono: number, sin: Enemigo | null): Enemigo | null {
    let m: Enemigo | null = null, a = cono; for (const e of g.enemigos) { if (e === sin || e.vida <= 0 || e.estado === 'nace') continue; const u = resta(e.centro, o), l = largo(u); if (l > alcance + e.radio) continue; const q = Math.acos(lim(punto(u, dir) / Math.max(l, 0.01), -1, 1)) - Math.atan2(e.radio, l); if (q < a && g.mundo.libre(o, e.centro)) { a = q; m = e; } } return m;
  }
  private dar(g: Partida, en: Enemigo, dir: V3): void {
    const j = g.jugador, K = N.patada, fuerza = 1 + 0.25 * j.mods.patada, p = en.centro, atras = (): void => { if (!j.riel) j.vel = mas(j.vel, unidadH(dir), -K.retro); }; g.congelar(N.peso.golpe);
    if (en.rendido > 0) { this.ejecutar(g, en, dir); return; }
    const pegaba = !en.neutro && (en.estado === 'golpe' || (en.estado === 'prepara' && en.aviso > K.interrumpe)); if (pegaba) g.parry(en.estado === 'golpe' || en.aviso > 0.8, p);
    g.ev('patada', { p, k: en.k, dir });
    if (clavado(en)) { g.golpear(en, K.dano * 3 * fuerza, 'patada', dir); atras(); return; }
    if (en.k === 'guardian' && en.estado !== 'aturdido') { // el portón no vuela: se abre
      if (en.firme > 0 && !pegaba) { g.ev('escudo', { p: mas(p, dir, -1), id: en.id }); atras(); return; }
      en.firme = K.firme; g.golpear(en, K.dano * fuerza, 'patada', dir); if (en.vida > 0 && en.rendido <= 0) { en.aturdir(); en.t = -0.8; } en.vel = mas(en.vel, unidadH(dir), 5); g.estilo.sumar(g, 'abre', 40); return;
    }
    if (!en.neutro) g.golpear(en, K.dano * fuerza, 'patada', dir); if (en.vida <= 0) return;
    const otro = this.blanco(g, p, dir, K.bolos, 0.38, en), u = otro ? unidad(resta(otro.centro, p)) : dir, s = (K.empuje * fuerza + 0.5 * j.rapidez) / ((PESO[en.k] ?? 1) * (en.elite ? 1.2 : 1)); // si hay otro cerca de la línea, va hacia él
    despedir(en, v3(u.x * s, Math.max(u.y * s, 0) + K.alza, u.z * s));
  }
  /** Rematar a uno rendido: lo parte, y lo que sale de él golpea a los de atrás. */
  private ejecutar(g: Partida, en: Enemigo, dir: V3): void {
    const j = g.jugador, K = N.patada, p = en.centro; g.ev('ejecuta', { p, k: en.k, dir }); g.golpear(en, 1e6, 'ejecuta', dir); g.curar(K.cura); g.sumarReloj(K.tiempo); j.aguante = Math.min(j.cargas, j.aguante + 1); g.congelar(N.peso.parry);
    for (const o of g.cercanosA(mas(p, dir, 2.5), 3.4, 6)) { if (o === en) continue; g.golpear(o, K.esquirla, 'bolos', dir); if (o.vida > 0 && !clavado(o) && o.k !== 'guardian') despedir(o, v3(dir.x * 13, 5, dir.z * 13), 1); }
  }
}
/** Suelta a un enemigo por el aire. `vez` cuenta cuántos choques lleva la cadena. */
export function despedir(en: Enemigo, vel: V3, vez = 0): void { en.vel = vel; en.lanzado = N.patada.dura; en.vuela = 0; en.vez = vez; en.enSuelo = false; en.aviso = 0; en.rayo = null; if (!en.neutro) { en.estado = 'aturdido'; en.t = 0; } }
/** Un paso de vuelo: cae, resbala, se estampa y voltea lo que encuentra. */
export function rodar(g: Partida, en: Enemigo, dt: number): void {
  const K = N.patada, va = copia(en.vel), cs: Contacto[] = []; en.lanzado -= dt; en.vuela += dt; en.t = 0; va.y -= N.aire.gravedad * 0.85 * dt; en.vel = copia(va); mover(g.mundo, en, dt, cs); const piso = cs.find((c) => c.n.y > N.cuerpo.pisoMinY); en.enSuelo = !!piso; en.pisado = piso?.s ?? null;
  const muro = cs.find((c) => c.n.y < 0.5 && -punto(va, c.n) > K.choca); if (muro) { estampar(g, en, muro.n, -punto(va, muro.n)); return; }
  if (largo(va) > K.choca && en.vez < 4) for (const o of g.enemigos) {
    if (o === en || o.vida <= 0 || o.estado === 'nace' || (o.lanzado > 0 && o.vuela < 0.25)) continue; const x = o.pos.x - en.pos.x, z = o.pos.z - en.pos.z, r = en.radio + o.radio + 0.35; if (x * x + z * z > r * r || en.pos.y > o.pos.y + o.alto || en.pos.y + en.alto < o.pos.y || x * va.x + z * va.z < 0) continue;
    if (en.neutro) { g.golpear(en, 1, 'bolos', v3(0, 1, 0)); return; }
    const u = unidad(va), q = Math.min(1.6, largo(va) / 18), p = mas(en.centro, u, en.radio); g.ev('bolos', { p, id: o.id }); g.congelar(N.peso.golpe); g.golpear(o, K.bolo * q * (clavado(o) ? 2 : 1), 'bolos', u);
    if (o.vida > 0 && !clavado(o)) { if (o.k === 'guardian') { o.aturdir(); o.vel = mas(o.vel, unidadH(va), 4); } else despedir(o, v3(va.x * 0.75, Math.max(va.y, 0) + 3.5, va.z * 0.75), en.vez + 1); } g.golpear(en, K.bolo * 0.6 * q, 'bolos', u); en.vel = v3(va.x * 0.35, 3, va.z * 0.35); en.vez = 4; return;
  }
  if (piso && va.y < 0) { if (en.neutro && va.y < -13) { g.golpear(en, 1, 'estampa', v3(0, 1, 0)); return; } en.vel.y = va.y < -6 ? -va.y * 0.35 : 0; const f = Math.max(0, 1 - 2.4 * dt); en.vel.x *= f; en.vel.z *= f; }
  if (en.lanzado <= 0 || (piso && en.vuela > 0.15 && largoH(en.vel) < 4)) parar(g, en);
}
/** Termina el vuelo. La polea que se salió de su riel no vuelve a subirse. */
function parar(g: Partida, en: Enemigo): void { en.lanzado = 0; if (en.neutro || en.vida <= 0) return; if (en.k === 'rondana') { g.golpear(en, 1e6, 'estampa', v3(0, -1, 0)); return; } if (en.rendido <= 0) { en.pasa('aturdido'); en.t = 0.45; } }
function estampar(g: Partida, en: Enemigo, n: V3, v: number): void {
  const K = N.patada, q = g.jugador.mods, k = Math.min(1.7, v / 17), p = mas(en.centro, n, -en.radio * 0.7); if (en.neutro) { g.golpear(en, 1, 'estampa', por(n, -1)); return; }
  g.ev('estampa', { p, n, v, k: en.k }); g.estilo.sumar(g, 'estampa', 35); g.congelar(N.peso.golpe * 0.8); en.vel = v3(n.x * 3, 2, n.z * 3); g.golpear(en, K.estampa * k * (1 + 0.25 * q.patada), 'estampa', por(n, -1)); parar(g, en);
  if (q.derrumbe) g.explotar(mas(p, n, 0.6), 4.6, 85, false); else if (q.bolos) g.reventar(p, 3.4, 28 * q.bolos, 'bolos');
}
/** A punto de caer: queda de rodillas un rato, y una patada lo termina. */
export function rendir(g: Partida, en: Enemigo): void { en.rindio = true; en.rendido = N.patada.rinde; en.aviso = 0; en.rayo = null; en.estado = 'aturdido'; en.t = 0; g.ev('rinde', { p: en.centro, id: en.id }); }
export function aguardar(g: Partida, en: Enemigo, dt: number): void { en.rendido -= dt; en.t = 0; if (VOLADOR.has(en.k)) { en.vel = por(en.vel, Math.max(0, 1 - 5 * dt)); mover(g.mundo, en, dt, []); } else { en.frena(dt, 9); en.cuerpo(g, dt); } if (en.rendido <= 0) en.pasa('sigue'); }

/** Caer de golpe: una onda que levanta a los que están en el piso, más ancha cuanto más alto se empezó. */
export function pisar(g: Partida, alto: number): void {
  const j = g.jugador, K = N.pisoton, q = j.mods, h = Math.min(alto, 16), r = Math.min(K.radioMax, K.radio + 0.3 * h) * (1 + 0.25 * q.suela) * (q.cometa ? 1.4 : 1), dano = (K.dano + K.porMetro * h) * (1 + 0.3 * q.suela) * (q.cometa ? 2 : 1); let n = 0; g.ev('pisoton', { p: copia(j.pos), r, h });
  for (const en of g.enemigos) {
    if (en.vida <= 0 || en.estado === 'nace') continue; const l = Math.hypot(en.pos.x - j.pos.x, en.pos.z - j.pos.z) - en.radio, y = en.pos.y - j.pos.y; if (l > r || y > 2.2 || y < -1.8) continue;
    n++; const u = unidadH(resta(en.pos, j.pos)); g.golpear(en, dano * (1 - 0.4 * lim(l / r, 0, 1)), 'pisoton', v3(0, 1, 0)); if (en.vida <= 0 || clavado(en) || en.rendido > 0) continue; if (en.k !== 'guardian') despedir(en, v3(u.x * 3, K.levanta, u.z * 3), 2); else if (en.firme <= 0) { en.firme = N.patada.firme; en.aturdir(); }
  }
  if (n) g.congelar(N.peso.golpe); if (q.cometa) { j.aguante = j.cargas; j.gracia = Math.max(j.gracia, 0.35); }
}

/** Lugares donde un caldero se iría solo: agua que lo arrastra, viento, vapor o algo que lo golpea. */
const revuelto = (g: Partida, tramo: number, p: V3): boolean => g.lev.porTramo[tramo].some((q) => {
  switch (q.t) {
    case 'agua': case 'viento': case 'fundido': case 'vacio': return dentro(q.caja, p, 1);
    case 'cuchilla': return dist(q.c, p) < q.largo + 1.4;
    case 'vapor': return Math.hypot(q.c.x - p.x, q.c.z - p.z) < q.r + 1.2;
    default: return Math.abs(q.c.x - p.x) < q.h.x + 1 && Math.abs(q.c.z - p.z) < q.h.z + 1;
  }
});
/** Reparte calderos de colada por la sala: explotan con cualquier golpe y con el choque de una patada. */
export function sembrar(g: Partida, tramo: number, n: number): void {
  const az = g.azCaldero, j = g.jugador, l = az.baraja(g.lev.puestos[tramo].filter((p) => p.k === 'suelo' && dist(p.p, j.pos) > 6));
  for (const q of l) { if (n <= 0) return; const a = az.sig() * 6.283, o = v3(q.p.x, q.p.y + 0.8, q.p.z), p = v3(o.x + Math.sin(a) * 1.7, o.y, o.z + Math.cos(a) * 1.7), h = g.mundo.rayo(p, v3(0, -1, 0), 1.6); if (!h || h.n.y < 0.95 || h.s.movil || h.s.mat === 'fragil' || !g.mundo.libre(o, p) || revuelto(g, tramo, p) || [0, 1.57, 3.14, 4.71].some((b) => { const f = g.mundo.rayo(v3(p.x + Math.sin(b) * 0.6, p.y, p.z + Math.cos(b) * 0.6), v3(0, -1, 0), 1.6); return !f || Math.abs(f.p.y - h.p.y) > 0.05; }) || g.enemigos.some((e) => e.neutro && dist(e.pos, p) < 4)) continue; g.nacer('caldero', v3(p.x, h.p.y + 0.03, p.z), tramo, 0, 1); n--; }
}
export function estallar(g: Partida, en: Enemigo, tipo: string): void {
  en.vida = 0; const p = en.centro, C = N.caldero; // uno prende al otro con un respiro en el medio: se ve la cadena
  g.trasUn(tipo === 'explosion' ? 0.11 : 0.001, () => { g.ev('caldero', { p }); for (const o of g.enemigos) if (o.vida > 0 && clavado(o) && dist(o.centro, p) < C.radio + o.radio) { g.golpear(o, C.jefe, 'caldero', unidad(resta(o.centro, p))); if (o.jefe && o.vida > 0) o.aturdir(); } g.explotar(p, C.radio, C.dano); });
}
