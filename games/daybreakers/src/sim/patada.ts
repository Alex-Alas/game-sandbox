// La patada, igual para cuatro de los cinco (la Artillera tiene la escopeta en su lugar): empuja, interrumpe, devuelve y remata. Lo que sale volando sigue siendo un cuerpo:
// se estampa contra la piedra, voltea a otros como bolos o termina en el metal fundido. Acá vive también el pisotón; lo que se golpea sin pelear está en `objetos.ts`.
import { mover, type Contacto } from './colision.ts';
import { VOLADOR, type Bola, type Clave, type Enemigo } from './enemigos.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { peso } from './raros.ts';
import { copia, dist, largo, largoH, lim, mas, mirada, por, punto, resta, unidad, unidadH, v3, type V3 } from './vec.ts';

/** Cuánto cuesta moverlos; el resto pesa 1. */
const PESO: Partial<Record<Clave, number>> = { guardian: 1.9, mortero: 1.35, zarza: 1.25, plomada: 1.15, muela: 1.2, caldero: 0.8, tinaja: 0.6 };
/** Ni los jefes ni sus pesas salen volando, y el gong está atornillado. */
export const clavado = (e: Enemigo): boolean => e.jefe || e.k === 'gong' || e.k === 'gato' || e.k === 'preso' || e.k === 'nucleo' || e.k === 'dia';
const cercano = (e: Enemigo, y: number): V3 => v3(e.pos.x, lim(y, e.pos.y, e.pos.y + e.alto), e.pos.z);

export class Patada {
  t = 9; private dio = new Set<number>(); private brinco = false; /** Cuánto hay que esperar desde la última: depende de a qué le pegó. */ private pausa: number = N.patada.espera;
  /** Segundos con el botón apretado, o -1 si no se está cargando. */ private aprieta = -1; private quiere = false; private avisada = false;
  /** Los dos pies en el aire, buscando a qué pegarle. */ vuela: { t: number; k: number; hasta: number; en: Enemigo | null; antes: V3; /** Lo que traía de un pisotón. */ caudal: number } | null = null;
  /** 0..1: cuánto falta para poder patear otra vez. */ get lista(): number { return lim(this.t / this.pausa, 0, 1); }
  /** 0..1: cuánto lleva cargada la voladora. */ get carga(): number { return lim((this.aprieta - N.voladora.toque) / N.voladora.llena, 0, 1); }
  tick(g: Partida, dt: number): void {
    const j = g.jugador, K = N.patada, dir = mirada(j.yaw, j.pitch); this.t += dt;
    if (this.vuela) { this.volar(g, dt, dir); return; }
    if (j.toma('patada')) this.quiere = true; const sigue = j.sostiene('patada'), falta = this.pausa - this.t; if (!sigue && falta > 0.2) this.quiere = false; // un toque temprano se guarda apenas un instante
    if (g.clase.ocupa) { this.aprieta = -1; this.quiere = this.quiere && sigue; }
    else if (this.quiere && falta <= 0) { this.quiere = false; this.aprieta = 0; this.avisada = false; }
    let toque = false; if (this.aprieta >= 0) {
      if (sigue) { const antes = this.carga; this.aprieta += dt; if (antes === 0 && this.carga > 0) g.ev('carga-pie'); if (this.carga >= 1 && !this.avisada) { this.avisada = true; g.ev('carga-lista'); } }
      else { const k = this.carga; this.aprieta = -1; if (k > 0) { this.soltar(g, k, dir); this.volar(g, dt, dir); return; } toque = true; }
    }
    if (toque) {
      this.t = K.desde; this.pausa = K.espera; this.dio.clear(); this.brinco = false; g.ev('patea');
      const en = this.blanco(g, j.ojo, dir, K.busca, 0.6, null); if (en && !j.riel && !j.barra) { const u = resta(en.pos, j.pos), l = largoH(u) - en.radio; if (l > 1.5 && Math.abs(u.y) < 3) { const h = unidadH(u), s = Math.max(K.arrima, j.rapidez); j.vel.x = h.x * s; j.vel.z = h.z * s; } } // se arrima solo lo que falta
    }
    if (this.t < K.desde || this.t > K.hasta) return;
    for (const en of g.enemigos) {
      if (en.vida <= 0 || en.estado === 'nace' || this.dio.has(en.id)) continue; const u = resta(cercano(en, j.ojo.y - 0.4), j.ojo), l = largo(u) - en.radio;
      if (l > K.alcance * j.mods.radio || (l > 0.9 && Math.acos(lim(punto(unidad(u), dir), -1, 1)) > K.arco) || !g.mundo.libre(j.ojo, en.centro)) continue;
      this.dio.add(en.id); this.dar(g, en, dir); if (!j.enSuelo && !j.riel && !j.barra && !this.brinco) { this.brinco = true; j.pisoton = null; j.vel.y = Math.max(j.vel.y, K.brinco); j.recargarAire(); }
    }
  }
  /** Salen los dos pies. Si hay alguien a mano, va hacia él; si no, sigue con lo que traía. */
  private soltar(g: Partida, k: number, dir: V3): void {
    const j = g.jugador, V = N.voladora, en = this.blanco(g, j.ojo, dir, V.busca, 0.5, null), l = en ? Math.max(0, dist(en.centro, j.ojo) - en.radio - 1.6) : 0;
    this.vuela = { t: 0, k: V.minimo + (1 - V.minimo) * k, hasta: V.hasta + l / V.arrima, en: j.riel || j.barra ? null : en, antes: copia(j.vel), caudal: j.caudal }; if (j.pisoton) { this.vuela.antes.y = 0; if (dir.y > -0.6) j.vel.y = Math.max(j.vel.y, -6); } /* la caída deja de ser caída: pasa entera al envión */ j.tPiso = 9; j.pisoton = null; g.ev('suelta-pie', { k });
  }
  /** Corta la carga: al morir, al caer, al cambiar de sala. */ olvidar(): void { this.aprieta = -1; this.quiere = false; this.vuela = null; }
  private acaba(pausa: number): void { this.vuela = null; this.t = 0; this.pausa = pausa; }
  private volar(g: Partida, dt: number, dir: V3): void {
    const j = g.jugador, V = N.voladora, q = this.vuela!, o = j.ojo; q.t += dt; if (q.en && (q.en.vida <= 0 || g.clase.ocupa)) q.en = null; this.t = 9; this.dio.clear();
    let en: Enemigo | null = null, m = 1e9; for (const e of g.enemigos) { if (e.vida <= 0 || e.estado === 'nace') continue; const u = resta(cercano(e, o.y - 0.4), o), l = largo(u) - e.radio; if (l < m && l <= V.alcance * j.mods.radio && (l <= 0.9 || Math.acos(lim(punto(unidad(u), dir), -1, 1)) <= V.arco) && g.mundo.libre(o, e.centro)) { m = l; en = e; } }
    if (en && (!q.en || en === q.en || m < 1.4)) { this.embestir(g, en, dir, q); return; }
    const bs = g.bolas.filter((b) => b.de === 'enemigo' && !b.filo && b.t < 90 && dist(b.pos, o) < V.alcance + 0.9 && punto(unidad(resta(b.pos, o)), dir) > 0.35); if (bs.length) { this.rebatir(g, bs, dir, q); return; }
    if (q.en) { const u = unidad(resta(q.en.centro, j.centro)), s = Math.max(V.arrima, largo(q.antes)); if (dist(q.en.centro, j.centro) > q.en.radio + 1.5) { j.pared = null; if (u.y > 0.12) j.enSuelo = false; j.vel = v3(u.x * s, j.enSuelo ? j.vel.y : u.y * s, u.z * s); } }
    else if (!j.riel) { const h = g.mundo.rayo(o, dir, V.piso); if (h && h.s.mat !== 'invisible') { this.apoyar(g, h.p, h.n, dir, q.k, q.caudal); return; } }
    if (q.t < q.hasta) return;
    if (q.en) j.vel = v3(q.antes.x, j.vel.y, q.antes.z); if (!j.riel && !j.barra) { j.vel.x *= V.falla; j.vel.z *= V.falla; } g.ev('voladora', { que: 'nada', p: mas(o, dir, 1.5), dir, k: q.k }); this.acaba(V.trasFalla); // al aire: se pierde un poco de lo que se traía
  }
  /** Contra un cuerpo: sale disparado, la onda barre a los de alrededor y al que patea le vuelve la misma fuerza, sumada a lo que traía. */
  private embestir(g: Partida, en: Enemigo, dir: V3, q: { k: number; antes: V3; caudal: number }): void {
    const j = g.jugador, V = N.voladora, fuerza = q.k * (1 + 0.25 * j.mods.patada) * (1 + q.caudal / 40), p = en.centro, solo = g.clase.id === 'cazador', neutro = en.neutro; this.acaba(neutro ? V.trasPiso : V.trasEnemigo);
    if (!neutro) { g.mania.patada += 1; if (!solo && (en.estado === 'golpe' || (en.estado === 'prepara' && en.aviso > N.patada.interrumpe))) g.parry(en.estado === 'golpe' || en.aviso > 0.8, p); } en.planta = 0; // a esta no hay quien le agarre el pie
    g.ev('voladora', { que: 'cuerpo', p, dir, k: q.k, r: V.onda * q.k * j.mods.radio }); g.congelar(N.peso.parry); g.estilo.sumar(g, 'voladora', 70);
    const alla = (e: Enemigo, d: V3, s: number, alza: number, vez: number): void => { if (e.vida <= 0 || clavado(e)) return; if (e.k === 'guardian') { e.firme = N.patada.firme; e.aturdir(); e.t = -0.8; e.vel = mas(e.vel, unidadH(d), s * 0.35); } else { const w = s / ((PESO[e.k] ?? 1) * (e.elite ? 1.2 : 1)); despedir(e, v3(d.x * w, Math.max(d.y * w, 0) + alza, d.z * w), vez); } };
    if (en.rendido > 0) ejecutar(g, en, dir); else { if (!neutro) g.golpear(en, V.dano * fuerza * (clavado(en) ? 1.6 : 1), 'patada', dir); const otro = this.blanco(g, p, dir, N.patada.bolos, 0.3, en); alla(en, otro ? unidad(resta(otro.centro, p)) : dir, V.empuje * fuerza + 0.4 * largoH(q.antes), V.alza, 0); }
    for (const o of g.cercanosA(p, V.onda * q.k * j.mods.radio, 14)) { if (o === en) continue; const u = unidad(resta(o.centro, p)); if (o.neutro) { if (!clavado(o)) alla(o, u, V.ondaEmpuje * q.k, V.alza, 1); continue; } g.golpear(o, V.ondaDano * fuerza, 'bolos', u); alla(o, unidadH(u), V.ondaEmpuje * q.k, V.alza, 1); }
    for (const b of g.bolas) if (b.de === 'enemigo' && dist(b.pos, p) < V.onda * q.k) b.t = 99;
    if (j.riel || j.barra) return; j.lanzar(this.envion(q.antes, dir, V.retro, q.k, dir.y > 0.3 ? 0 : V.sube, q.caudal)); j.recargarAire(); this.trasvasa(g, q.caudal, p, dir);
  }
  /** El envión es una suma: lo que se traía a lo largo de la patada se da vuelta y se le agrega la fuerza, así que siempre se sale más rápido hacia el lado opuesto. Lo que se traía de costado queda igual. */
  private envion(antes: V3, dir: V3, fuerza: number, k: number, alza: number, caudal = 0): V3 {
    const V = N.voladora, a = punto(antes, dir), s = Math.abs(a), v = mas(mas(antes, dir, -a), dir, -Math.max(s, Math.min(V.tope + caudal * 0.5, s + fuerza * k * (k >= 1 ? V.pleno : 1) + caudal))); v.y = Math.min(Math.max(V.topeAlto + caudal * 0.45, antes.y), v.y + alza * k); return v;
  }
  /** Contra la piedra: el mismo envión, y en la pared un poco de altura para no quedar pegado al piso. */
  private apoyar(g: Partida, p: V3, n: V3, dir: V3, k: number, caudal = 0): void {
    const j = g.jugador, V = N.voladora, piso = n.y > 0.6; this.acaba(V.trasPiso);
    g.ev('voladora', { que: 'piedra', p, n, dir, k }); g.congelar(N.peso.golpe); j.lanzar(this.envion(j.vel, dir, piso ? V.suelo : V.muro, k, piso || dir.y > 0.3 ? 0 : V.trepa, caudal)); this.trasvasa(g, caudal, p, dir);
  }
  /** El pisotón y la voladora, encadenados. */
  private trasvasa(g: Partida, caudal: number, p: V3, dir: V3): void { if (!caudal) return; g.ev('trasvase', { p, dir, v: largo(g.jugador.vel), caudal }); g.estilo.sumar(g, 'trasvase', 60 + caudal * 2); }
  /** Contra un disparo: vuelve más rápido, más grande y revienta donde pegue. No empuja a quien patea: sigue exactamente con lo que traía. */
  private rebatir(g: Partida, bs: Bola[], dir: V3, q: { k: number; en: Enemigo | null; antes: V3; caudal: number }): void {
    const j = g.jugador, V = N.voladora, k = q.k; if (q.en) j.vel = copia(q.antes); const m = g.objetivo(j.ojo, dir, 70, 0.35); this.acaba(V.trasPiso);
    for (const b of bs) { const s = Math.max(30, largo(b.vel) * V.bola * k); b.de = 'jugador'; b.t = 0; b.sigue = b.gira = undefined; b.r = Math.max(1.6, (b.r ?? 1) * 1.3); b.dano = V.bolaDano * k; b.vel = por(m ? unidad(resta(m.centro, b.pos)) : dir, s); b.estalla = { r: V.radio * (0.7 + 0.3 * k), dano: V.estalla * k }; g.ev('desvia', { p: copia(b.pos) }); }
    g.parry(false, copia(bs[0].pos)); g.ev('voladora', { que: 'bola', p: copia(bs[0].pos), dir, k }); g.congelar(N.peso.parry); g.estilo.sumar(g, 'voladora', 60); if (q.caudal) { j.lanzar(this.envion(q.antes, dir, 0, k, V.sube, q.caudal)); this.trasvasa(g, q.caudal, copia(bs[0].pos), dir); }
  }
  /** Un proyectil que llega justo cuando el pie está afuera vuelve. */
  devuelve(g: Partida, p: V3): boolean { if (g.clase.id === 'cazador') return false; const j = g.jugador, u = resta(p, j.ojo); if (this.t > N.patada.hasta || largo(u) > 3.4 || punto(unidad(u), mirada(j.yaw, j.pitch)) < 0.3) return false; g.parry(this.t < 0.09, copia(p)); return true; }
  /** El cuerpo mejor alineado, sin importar si pelea: también sirve para calderos. */
  private blanco(g: Partida, o: V3, dir: V3, alcance: number, cono: number, sin: Enemigo | null): Enemigo | null {
    let m: Enemigo | null = null, a = cono; for (const e of g.enemigos) { if (e === sin || e.vida <= 0 || e.estado === 'nace') continue; const u = resta(e.centro, o), l = largo(u); if (l > alcance + e.radio) continue; const q = Math.acos(lim(punto(u, dir) / Math.max(l, 0.01), -1, 1)) - Math.atan2(e.radio, l); if (q < a && g.mundo.libre(o, e.centro)) { a = q; m = e; } } return m;
  }
  private dar(g: Partida, en: Enemigo, dir: V3): void {
    const j = g.jugador, K = N.patada, fuerza = 1 + 0.25 * j.mods.patada, p = en.centro, atras = (): void => { if (!j.riel) j.vel = mas(j.vel, unidadH(dir), -K.retro); }; g.congelar(N.peso.golpe);
    if (en.rendido > 0) { ejecutar(g, en, dir); return; }
    if (!en.neutro) g.mania.patada += 1; if (en.planta > 0) { en.planta = 0; this.t = -N.instinto.descansa * 0.25; g.ev('agarra', { p, id: en.id }); j.gracia = Math.min(j.gracia, 0); g.herir(N.instinto.agarra, p, en.k); const h = unidadH(dir); j.lanzar(v3(-h.x * 11, 5, -h.z * 11)); en.pasa('sigue'); return; } // te estaba esperando el pie
    // el Afilador tiene con qué desviar: su patada empuja y nada más. A los demás les sirve también de escudo
    const solo = g.clase.id === 'cazador', pegaba = !en.neutro && (en.estado === 'golpe' || (en.estado === 'prepara' && en.aviso > K.interrumpe)); if (pegaba && !solo) g.parry(en.estado === 'golpe' || en.aviso > 0.8, p);
    g.ev('patada', { p, k: en.k, dir });
    if (clavado(en)) { g.golpear(en, K.dano * 3 * fuerza, 'patada', dir); atras(); return; }
    if (en.k === 'guardian' && en.estado !== 'aturdido') { // el portón no vuela: se abre
      if (!abrir(g, en, dir, pegaba, K.dano * fuerza, 'patada')) atras(); return;
    }
    if (!en.neutro) g.golpear(en, K.dano * fuerza, 'patada', dir); if (en.vida <= 0) return;
    const otro = this.blanco(g, p, dir, K.bolos, 0.38, en), u = otro ? unidad(resta(otro.centro, p)) : dir, s = (K.empuje * fuerza + 0.5 * j.rapidez) / pesoDe(en); // si hay otro cerca de la línea, va hacia él
    despedir(en, v3(u.x * s, Math.max(u.y * s, 0) + K.alza, u.z * s));
  }
}
/** El portón se abre de un golpe seco y de cerca; después queda firme un rato. */
export function abrir(g: Partida, en: Enemigo, dir: V3, pegaba: boolean, dano: number, tipo: string): boolean {
  if (en.firme > 0 && !pegaba) { g.ev('escudo', { p: mas(en.centro, dir, -1), id: en.id }); return false; }
  en.firme = N.patada.firme; g.golpear(en, dano, tipo, dir); if (en.vida > 0 && en.rendido <= 0) { en.aturdir(); en.t = -0.8; } en.vel = mas(en.vel, unidadH(dir), 5); g.estilo.sumar(g, 'abre', 40); return true;
}
/** Lo que cuesta mover a este cuerpo. */
export const pesoDe = (e: Enemigo): number => (PESO[e.k] ?? 1) * (e.elite === 4 ? 2 : e.elite ? 1.2 : 1);
/** Rematar a uno rendido: lo parte, y lo que sale de él golpea a los de atrás. */
export function ejecutar(g: Partida, en: Enemigo, dir: V3): void {
    if (en.marca) { g.golpear(en, 1, 'ejecuta', dir); return; } // reservado: ni cae ni paga
    const j = g.jugador, K = N.patada, p = en.centro; g.ev('ejecuta', { p, k: en.k, dir }); g.golpear(en, 1e6, 'ejecuta', dir); g.curar(K.cura); g.sumarReloj(K.tiempo); j.aguante = Math.min(j.cargas, j.aguante + 1); g.congelar(N.peso.parry);
    for (const o of g.cercanosA(mas(p, dir, 2.5), 3.4, 6)) { if (o === en) continue; g.golpear(o, K.esquirla, 'bolos', dir); if (o.vida > 0 && !clavado(o) && o.k !== 'guardian') despedir(o, v3(dir.x * 13, 5, dir.z * 13), 1); }
}
/** Suelta a un enemigo por el aire. `vez` cuenta cuántos choques lleva la cadena. */
export function despedir(en: Enemigo, vel: V3, vez = 0): void { if (en.marca) return; /* es de un definitivo: nadie lo mueve */ en.vel = vel; en.lanzado = N.patada.dura; en.vuela = 0; en.vez = vez; en.enSuelo = false; en.aviso = 0; en.rayo = null; if (!en.neutro) { en.estado = 'aturdido'; en.t = 0; } }
/** Un paso de vuelo: cae, resbala, se estampa y voltea lo que encuentra. */
export function rodar(g: Partida, en: Enemigo, dt: number): void {
  const K = N.patada, va = copia(en.vel), cs: Contacto[] = []; en.lanzado -= dt; en.vuela += dt; en.t = 0; va.y -= N.aire.gravedad * 0.85 * peso(g) * dt; en.vel = copia(va); mover(g.mundo, en, dt, cs); const piso = cs.find((c) => c.n.y > N.cuerpo.pisoMinY); en.enSuelo = !!piso; en.pisado = piso?.s ?? null;
  const muro = cs.find((c) => c.n.y < 0.5 && -punto(va, c.n) > K.choca); if (muro) { estampar(g, en, muro.n, -punto(va, muro.n)); return; }
  if (largo(va) > K.choca && en.vez < 4) for (const o of g.enemigos) {
    if (o === en || o.vida <= 0 || o.estado === 'nace' || (o.lanzado > 0 && o.vuela < 0.25)) continue; const x = o.pos.x - en.pos.x, z = o.pos.z - en.pos.z, r = en.radio + o.radio + 0.35; if (x * x + z * z > r * r || en.pos.y > o.pos.y + o.alto || en.pos.y + en.alto < o.pos.y || x * va.x + z * va.z < 0) continue;
    if (en.neutro) { g.golpear(en, 1, 'bolos', v3(0, 1, 0)); return; } if (o.neutro) { g.golpear(o, 1, 'bolos', v3(0, 1, 0)); continue; }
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
