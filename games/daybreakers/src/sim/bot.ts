// Un bot sencillo que juega con la misma Entrada que una persona: sigue la ruta de cada tramo con el kit común
// (correr, saltar, saltar en el aire, trepar) y, si hay enemigos, pelea con lo básico de su clase.
import { quieto, type Entrada } from './jugador.ts';
import type { Hilandera } from './hilandera.ts';
import type { Veladora } from './veladora.ts';
import type { Pendulo } from './clases.ts';
import { VOLADOR } from './enemigos.ts';
import { NIVEL } from './asalto.ts';
import { falta } from './grabados.ts';
import { mejora } from './mejoras.ts';
import { ALTO } from './torres.ts';
import { N } from './numeros.ts';
import type { Hito } from './obra.ts';
import type { Partida } from './partida.ts';
import { anguloDe, aSegmento, dentro, prensaEn } from './peligros.ts';
import { cercaDe, enRiel, type Riel } from './rieles.ts';
import { copia, adelante, derecha, dist, distH, largoH, lim, mas, punto, resta, unidadH, v3, type V3 } from './vec.ts';

interface Paso extends Hito { tramo: number; /** Su lugar en la ruta del tramo. */ n: number }
export class Bot {
  lista: Paso[] = []; k = 0; private atascado = 0; private mejor = 1e9; private espera = 0; private sentido = 1; private previo = { salto: false, fuego: false }; private reloj = 0; private rama: (paso: number) => number; private armado = 0; private probados = new Map<number, number>(); private vistoPaso = 0; private lado = 0; private asalto = false;
  /** Riel elegido como atajo y cuánto lleva intentándolo. */ private atajo: { r: Riel; t: number } | null = null; private malos = new Set<number>(); rieles = true;
  /** `rama` elige el lado en cada bifurcación. */
  constructor(g: Partida, rama: (paso: number) => number = () => 0) {
    this.rama = rama; this.extender(g);
  }
  /** Suma a la lista los pasos que el castillo haya brotado. */
  private extender(g: Partida): void {
    const rama = this.rama; let lado = this.lado; for (; this.armado < g.castillo.pasos.length; this.armado++) {
      const n = this.armado, ids = g.castillo.pasos[n]; if (!ids) continue; if (ids.length > 1) lado = rama(n) % 2; const c = g.castillo.tramos[ids[ids.length > 1 ? lado : 0]], rs = g.lev.rutas[c.i];
      if (c.id === 'horqueta') lado = rama(n + 1) % 2; const fin = this.lista.at(-1)?.p; const r = rs.length === 1 ? rs[0] : c.id === 'horqueta' ? rs[lado] : fin ? rs.slice().sort((a, b) => dist(a[0].p, fin) - dist(b[0].p, fin))[0] : rs[0];
      r.forEach((h, i) => { this.lista.push({ ...h, tramo: c.i, n: i }); });
    } this.lado = lado; if (this.k > 300) { this.lista.splice(0, 200); this.k -= 200; }
  }
  /** Mejora preferida: la más rara; de tu clase antes que común. En el altar compra solo si sobra tiempo. */
  elige(g: Partida): number {
    if (g.oferta!.motivo === 'grabado') { const l = g.oferta!.ops, quiere = falta(g, 'g-filo') >= falta(g, 'g-cuero') ? ['g-filo', 'g-cuero', 'g-senal', 'g-pulso'] : ['g-cuero', 'g-filo', 'g-senal', 'g-pulso'], i = l.findIndex((q) => q.id === quiere.find((id) => l.some((x) => x.id === id))); return i >= 0 && l[i].costo <= g.planchas ? i : -1; }
    if (g.oferta!.motivo === 'reimpresion') return g.reimpresiones % 3;
    const o = g.oferta!, nota = (id: string): number => { const m = mejora(id); return m.r * 2 + (m.clase ? 1.5 : 0) + (['filo', 'pulso', 'temple', 'sangria'].includes(id) ? 1.2 : 0); };
    let b = -1, bn = -1; o.ops.forEach((q, i) => { if (q.costo && g.reloj < q.costo + 60) return; const n = nota(q.id); if (n > bn) { bn = n; b = i; } }); return b < 0 && o.motivo !== 'altar' ? 0 : b;
  }
  get listo(): boolean { return this.k >= this.lista.length; }

  /** En una torre o en la cima, si ese hito es del piso donde va la pelea (o de las cornisas, si toca trepar). */
  private vale(g: Partida, h: Paso | undefined): boolean {
    if (!h) return false; const T = g.torre; if (T && h.tramo === T.tramo) { const y = h.p.y - g.castillo.tramos[T.tramo].o.y - T.piso * ALTO; return T.fin ? y > -1 : T.sube ? y > -1 && y < ALTO + 1 : y > -1 && y < 13; }
    if (g.final?.fase && h.tramo === g.final.tramo) { const y = h.p.y - g.castillo.tramos[h.tramo].o.y - NIVEL[g.final.piso]; return y > -21 && y < 1; } /* el piso que se deja está justo a -20 */ return true;
  }
  piensa(g: Partida): Entrada {
    const e = quieto(), j = g.jugador, p = j.pos; e.yaw = j.yaw; e.pitch = 0; this.reloj++; if (g.fin) return e; if (g.oferta) g.elegir(this.elige(g)); if (this.armado < g.castillo.pasos.length) this.extender(g);
    const trepa = !!g.torre?.sube, cerrado = g.final?.fase ? g.final.tramo : g.director.encuentro?.cierre ? g.director.encuentro.tramo : -1; if (j.riel) return this.rielar(g, e, cerrado); if (j.barra) return this.mecerse(g, e, cerrado);
    if (this.atajo && ((this.atajo.t += 1 / 120) > 5 || cerrado >= 0)) { this.malos.add(this.atajo.r.id); this.atajo = null; } const antes = this.lista[this.k - 1];
    if (!this.atajo && this.rieles && cerrado < 0 && antes && distH(antes.p, p) < 7) { const r = j.rieles.find((q) => q.tramo === antes.tramo && q.de === antes.n && !this.malos.has(q.id)); if (r) this.atajo = { r, t: 0 }; }
    if (g.torre && cerrado >= 0 && (this.lista[this.k]?.tramo !== cerrado || (this.reloj % 30 === 0 && !this.vale(g, this.lista[this.k])) /* lo subieron de piso y apunta al de abajo */)) { let n = -1, m = 1e9; this.lista.forEach((h, i) => { if (h.tramo !== cerrado || !this.vale(g, h)) return; const d = distH(h.p, p) + Math.abs(h.p.y - p.y) * 4; if (d < m) { m = d; n = i; } }); if (n >= 0) { this.k = n; this.mejor = 1e9; this.atascado = 0; } } // quedó mirando a la sala de atrás
    // avanzar por la lista
    for (let n = 0; n < 3; n++) { const h = this.lista[this.k]; if (!h) break; const llega = distH(h.p, p) < (j.enSuelo ? 1.5 : 1.1) && Math.abs(h.p.y - p.y) < 1.7 && (j.enSuelo || (h.p.y < p.y + 0.3 && (this.lista[this.k + 1]?.p.y ?? 0) < h.p.y + 1)); if (!llega && !(j.empujado && distH(h.p, p) < 2.6 && (this.lista[this.k + 1]?.p.y ?? 0) > h.p.y + 4)) break; const sig = this.k + this.sentido; if (cerrado >= 0 && !trepa && (this.lista[sig]?.tramo !== cerrado || !this.vale(g, this.lista[sig]) || (!g.torre && !g.final && this.lista[sig + this.sentido]?.tramo !== cerrado))) { this.sentido = -this.sentido; break; } this.k = Math.max(0, sig); this.mejor = 1e9; this.atascado = 0; this.espera = 0; if (cerrado < 0) this.sentido = 1; }
    if (cerrado < 0 || trepa) this.sentido = 1; else if (g.final?.fase && (this.lista[this.k]?.p.y ?? 0) < g.castillo.tramos[g.final.tramo].o.y + NIVEL[g.final.piso] - 1) this.sentido = 1; else if (g.rivales.length && this.reloj % 90 === 0) { // encerrado: ir hacia el enemigo más cercano, no dar vueltas
      const en = g.rivales.reduce((a, b) => (dist(b.pos, p) < dist(a.pos, p) ? b : a)), a = this.lista[this.k], c = [1, -1].map((s) => this.lista[this.k + s]).map((x) => (x?.tramo === cerrado ? dist(x.p, en.pos) : 1e9)); if (a && Math.min(...c) < dist(a.p, en.pos)) this.sentido = c[0] < c[1] ? 1 : -1;
      if (g.jefe) { let b = this.k, m = 1e9; this.lista.forEach((x, i) => { if (x.tramo !== cerrado || !this.vale(g, x)) return; const l = dist(x.p, g.jefe!.en.pos); if (l < m) { m = l; b = i; } }); if (b !== this.k) this.sentido = Math.sign(b - this.k); }
    }
    const h = this.lista[this.k] ?? this.lista[this.lista.length - 1], dh = distH(h.p, p), total = dist(h.p, p); if (total < this.mejor - 0.4) { this.mejor = total; this.atascado = 0; } else this.atascado += 1 / 120;
    const tapado = (y: number): boolean => !!g.crecida && !!g.final && this.lista[this.k]?.tramo === g.final.tramo && y < g.crecida.y + 0.5; // la tinta ya se comió ese hito
    if ((this.atascado > 2.6 && j.enSuelo) || (this.atascado > 6.5 && !!g.crecida) /* rebotando en la tinta no se pisa nunca */ || (tapado(h.p.y) && this.reloj % 30 === 0)) { // se cayó o se trabó: retomar en el hito a mano más avanzado
      this.probados.set(this.k, (this.probados.get(this.k) ?? 0) + 1); let n = this.k, md = 1e9; for (let i = Math.max(0, this.k - (g.torre || g.final ? 30 : 14)); i < Math.min(this.lista.length, this.k + 3); i++) { if ((cerrado >= 0 && (this.lista[i].tramo !== cerrado || !this.vale(g, this.lista[i]))) || tapado(this.lista[i].p.y)) continue; const q = this.lista[i].p, d = distH(q, p) + Math.abs(q.y - p.y) * 4 - (i - this.k) * 0.3 + (this.probados.get(i) ?? 0) * 14 + (g.mundo.libre(j.centro, v3(q.x, q.y + 1.2, q.z)) ? 0 : 22) + ((g.torre || g.final) && q.y > p.y + 2.8 ? 45 : 0); if (d < md) { md = d; n = i; } } this.k = n; this.mejor = 1e9; this.atascado = 0;
    }
    if (g.paso !== this.vistoPaso) { this.vistoPaso = g.paso; this.probados.clear(); }
    let meta = this.lista[this.k]?.p ?? h.p;
    if (cerrado >= 0 && g.clase.id === 'cazador') { const en = g.rivales.filter((x) => x.enSuelo && x.pos.y < p.y + 1 && distH(x.pos, p) < 18 && g.mundo.libre(j.centro, x.centro)).sort((a, b) => distH(a.pos, p) - distH(b.pos, p))[0]; if (en) meta = en.pos; }
    const J = g.final?.fase === 1 ? null : g.jefe?.en ?? null; if (J && distH(J.pos, p) > 19) { const u = unidadH(resta(J.pos, p)), firme = (l: number): V3 | null => { const x = mas(p, u, l), piso = g.mundo.rayo(v3(x.x, p.y + 1, x.z), v3(0, -1, 0), 8); return piso && g.mundo.libre(j.centro, v3(x.x, j.centro.y, x.z)) && !g.lev.porTramo[g.tramo].some((q) => (q.t === 'fundido' || q.t === 'vacio') && dentro(q.caja, v3(piso.p.x, Math.min(piso.p.y, q.caja.max.y - 0.1), piso.p.z), 1.5) && piso.p.y < q.caja.max.y + 1.7) ? piso.p : null; }, a = firme(3); if (a && firme(6) && firme(9)) meta = a; else if (distH(J.pos, p) < 34 && j.enSuelo && dist(meta, p) > 1) { meta = mas(p, v3(-u.z, 0, u.x), Math.sin(g.t * 0.8) * 2); } }
    if (g.prueba) meta = g.lev.sellos.find((s) => s.vuelta)?.p ?? meta; // las salas selladas no son lo suyo: se da vuelta y sale
    // asalto: con el aguante lleno, cruza el foso a impulsos hasta pegarse al jefe
    if (!J || distH(J.pos, p) > 36 || (this.asalto && (dist(J.centro, j.centro) < 5 || (j.enSuelo && j.aguante < 1)))) this.asalto = false; else if (g.clase.id === 'cazador' && j.aguante >= 2.8 && dist(J.centro, j.centro) > 9 && g.mundo.libre(j.ojo, J.centro)) this.asalto = true; if (this.asalto && J) meta = copia(J.pos);
    if (this.atajo) meta = enRiel(this.atajo.r, 1).p; const refugio = this.refugio(g); if (refugio) meta = refugio;
    const T = meta;
    const col = g.lev.porTramo[g.tramo].find((q) => q.t === 'viento' && !q.quieto && q.dir.y > 0.5 && q.vel > 0 && dentro(q.caja, v3(p.x, Math.max(p.y + 0.6, q.caja.min.y + 0.1), p.z)) && p.y > q.caja.min.y - 1.5);
    if (col && col.t === 'viento' && T.y > p.y + 0.25 && T.y - p.y > (j.empujado ? 0 : 3.2)) meta = v3((col.caja.min.x + col.caja.max.x) / 2, T.y, (col.caja.min.z + col.caja.max.z) / 2);
    const d = resta(meta, p), u = unidadH(d), D = largoH(d); let w = v3(u.x, 0, u.z), salta = false;
    e.yaw = D > 0.3 ? Math.atan2(u.x, u.z) : j.yaw;
    if (j.enSuelo) {
      const v = Math.max(3, j.rapidez), borde = mas(p, u, Math.min(D, 0.35 + v * 0.05)), abajo = g.mundo.rayo(v3(borde.x, p.y + 1.2, borde.z), v3(0, -1, 0), 2.4), frente = g.mundo.rayo(v3(p.x, p.y + 0.6, p.z), u, 1.2 + v * 0.05);
      if (!abajo && !(T.y < p.y - 3.5)) salta = true; else if (frente && Math.abs(frente.n.y) < 0.5 && T.y > p.y + 0.4) salta = true; else if (T.y - p.y > 1 && D < 5.2 && abajo && abajo.p.y < p.y + 0.12) salta = true;
      if (salta && j.aguante < 1 && this.atascado < 4 && (T.y - p.y > 1.3 || D > 5.5)) { salta = false; if (!abajo || D < 5) w = v3(); } // juntar aguante antes de un salto doble
      if (this.peligroso(g, p, T, u)) { this.espera += 1 / 120; if (this.espera < 7) { w = v3(); salta = false; } }
      if (this.atascado > 1.2 && j.aguante >= 1 && this.reloj % 60 < 3) salta = true;
    } else if (!j.empujado || T.y < p.y) {
      const G = N.aire.gravedad, vy = j.vel.y, dy = T.y - p.y, disc = vy * vy - 2 * G * dy, t = disc > 0 ? (vy + Math.sqrt(disc)) / G : 0.25, quiere = lim(D / Math.max(t, 0.12), 0, 18), dif = v3(u.x * quiere - j.vel.x, 0, u.z * quiere - j.vel.z), l = largoH(dif); w = l > 0.6 ? unidadH(dif) : v3();
      const tl = Math.max(0, D - 1.4) / Math.max(5, Math.min(12, punto(j.vel, u))), y = p.y + vy * tl - 0.5 * G * tl * tl; if (vy < 1.2 && y < T.y - 0.15 && T.y > p.y - 12) salta = true;
      const cara = g.mundo.rayo(v3(p.x, p.y + 0.9, p.z), u, 0.9); if (cara && Math.abs(cara.n.y) < 0.4 && T.y > p.y) w = u; // empujar contra el borde para trepar
    }
    if (!refugio) { const a = this.apartarse(g); if (a) w = a; } if (this.brinca(g)) salta = true; if (!j.enSuelo && this.atascado > 5) { w = v3(-u.x, 0, -u.z); salta = false; }
    if (this.asalto && j.enSuelo) salta = true; if (this.atajo && D < 5) { const t = enRiel(this.atajo.r, 1).t; e.yaw = Math.atan2(t.x, t.z); if (j.enSuelo) salta = true; }
    this.pelear(g, e, cerrado >= 0 || !!g.final?.fase); if (this.asalto && J && !j.impulso) { const q = resta(J.centro, j.ojo), l = largoH(q); e.yaw = Math.atan2(q.x, q.z); e.pitch = Math.atan2(q.y, l); e.impulso = l > 4 && this.reloj % 24 < 3; }
    const f = adelante(e.yaw), r = derecha(e.yaw); e.mz = lim(punto(w, f), -1, 1); e.mx = lim(punto(w, r), -1, 1);
    e.salto = salta && !this.previo.salto; this.previo.salto = e.salto; return e;
  }
  /** Encima de un riel: seguir hasta la punta si era el atajo; si no, saltar cuando la meta queda al lado. */
  private rielar(g: Partida, e: Entrada, cerrado: number): Entrada {
    const j = g.jugador, q = j.riel!, t = enRiel(q.r, q.s).t, meta = this.lista[this.k]?.p ?? j.pos, u = v3(t.x * q.dir, 0, t.z * q.dir); e.yaw = Math.atan2(u.x, u.z); e.mz = 1; const mio = this.atajo?.r === q.r;
    if (mio) { const i = this.lista.findIndex((h) => h.tramo === q.r.tramo && h.n === q.r.a); if (i >= this.k) { this.k = i; this.mejor = 1e9; this.atascado = 0; } this.atajo!.t = 0; if ((q.dir > 0 ? q.r.largo - q.s : q.s) < 1) { this.atajo = null; this.malos.add(q.r.id); } }
    else if (q.t > 0.5 && (cercaDe(q.r, meta).s - q.s) * q.dir < 0.5 && (!q.r.cerrado || distH(meta, j.pos) < 9 || q.t > 6)) { const d = unidadH(resta(meta, j.pos)); e.yaw = Math.atan2(d.x, d.z); e.salto = !this.previo.salto; }
    this.pelear(g, e, cerrado >= 0 || !!g.final?.fase); if (this.brinca(g)) e.salto = !this.previo.salto; this.previo.salto = e.salto; return e;
  }
  /** Colgado: empujar hacia la meta y soltarse al subir por ese lado. */
  private mecerse(g: Partida, e: Entrada, cerrado: number): Entrada {
    const j = g.jugador, q = j.barra!, meta = this.lista[this.k]?.p ?? j.pos, d = unidadH(resta(meta, j.pos)), s = Math.sign(punto(d, q.r.n)) || 1; e.yaw = Math.atan2(d.x, d.z); e.mz = 1; const f = Math.atan2(q.r.n.x * s, q.r.n.z * s);
    if (distH(meta, j.pos) < 3.5 && meta.y < j.pos.y + 1) { e.slide = q.t > 0.05 && Math.abs(q.a) < 0.4; return e; } // era acá abajo
    this.pelear(g, e, cerrado >= 0 || !!g.final?.fase); if (Math.abs(punto(d, q.r.n)) < 0.3) e.yaw = f; e.salto = !this.previo.salto && ((q.a * s > 0.45 && q.w * s > 0) || q.t > 2.5); this.previo.salto = e.salto; return e;
  }
  /** Una capa o marea va a quemar esta altura: el hito a mano que queda afuera. */
  private refugio(g: Partida): V3 | null {
    const p = g.jugador.pos, z = g.zonas.filter((q) => q.r > 40 && q.alto > 2 && !q.corte && !q.tira); if (!z.length || !z.some((q) => p.y + 0.5 > q.c.y && p.y < q.c.y + q.alto)) return null; const l = g.lev.rutas[g.tramo].flat().map((h) => h.p).filter((h) => z.every((q) => h.y + 1.8 < q.c.y || h.y > q.c.y + q.alto)).sort((a, b) => dist(a, p) - dist(b, p)); return l[0] ?? null;
  }
  /** Salir de una columna marcada en el piso. */
  private apartarse(g: Partida): V3 | null { const p = g.jugador.pos; for (const z of g.zonas) if (z.corte && z.alto > 2) { const { a, de, a2 } = z.corte, x = Math.sin(a), y = Math.cos(a), q = (p.x - z.c.x) * x + (p.z - z.c.z) * y; if (q < de - 0.6 || q > a2 + 0.6) continue; const s = q - de < a2 - q ? -1 : 1; return v3(x * s, 0, y * s); } for (const z of g.zonas) if (!z.corte && z.r < 12 && z.alto > 1 && distH(z.c, p) < z.r + 0.9 && p.y < z.c.y + z.alto && p.y > z.c.y - 2) { const u = unidadH(resta(p, z.c)); return largoH(u) > 0 ? u : adelante(g.jugador.yaw); } return null; }
  /** Saltar ondas, discos y barras justo a tiempo. */
  private brinca(g: Partida): boolean {
    const j = g.jugador, p = j.pos; for (const o of g.ondas) { const d = distH(o.c, p) - o.r; if (d > 0 && d < 5 && Math.abs(p.y - o.c.y) < 0.6 && j.enSuelo) return true; }
    for (const z of g.zonas) if (z.alto < 1.5 && distH(z.c, p) < z.r + 1 && p.y < z.c.y + z.alto && p.y > z.c.y - 1.5) { if (z.barra) { if (z.t < z.aviso - 0.1) continue; const a = Math.atan2(p.x - z.c.x, p.z - z.c.z), s = (Math.PI * 2) / z.barra.brazos; let d = ((a - z.barra.a) * Math.sign(z.barra.giro)) % s; if (d < 0) d += s; if (d / Math.abs(z.barra.giro) < 0.3) return true; } else if (z.t > z.aviso - 0.3 && z.t < z.aviso + z.dura) return true; }
    return false;
  }
  private peligroso(g: Partida, p: V3, T: V3, u: V3): boolean {
    for (const q of g.lev.porTramo[g.tramo]) {
      if (q.t === 'prensa') { const dx = Math.abs(p.x - q.c.x) - q.h.x, dz = Math.abs(p.z - q.c.z) - q.h.z, afuera = Math.max(dx, dz); if (afuera < 0.6 || afuera > 5 || p.y > q.c.y + 2 || p.y < q.c.y - 3) continue; const cruza = aSegmento(v3(q.c.x, p.y, q.c.z), p, v3(T.x, p.y, T.z)).d < Math.max(q.h.x, q.h.z) * 0.95 && punto(resta(q.c, p), u) > 0; if (!cruza) continue; const a = (afuera - 0.4) / 9.6, b = a + (2 * Math.min(q.h.x, q.h.z) + 1.4) / 8; for (let t = a; t <= b; t += 0.05) { const s = prensaEn(g.t + t, q.periodo, q.fase, q.recorrido); if (s.baja || s.y < 2.1) return true; } }
      else if (q.t === 'cuchilla' && q.vaiven) { const l = punto(resta(q.c, p), u); if (l < 1 || l > 5 || Math.abs(p.y - q.c.y) > q.largo + 2) continue; const a = l / 9.6; for (let t = a - 0.2; t <= a + 0.25; t += 0.05) { const s = anguloDe(g.t + t, q.vel, q.fase, q.vaiven), punta = mas(mas(q.c, q.u, Math.sin(s) * q.largo), q.w, Math.cos(s) * q.largo), x = mas(p, u, l); if (aSegmento(v3(x.x, p.y + 0.9, x.z), q.c, punta).d < 1.5) return true; } }
    }
    return false;
  }
  private pelear(g: Partida, e: Entrada, cerrado: boolean): void {
    const j = g.jugador, o = j.ojo, ens = g.rivales.filter((x) => x.estado !== 'nace' && dist(x.centro, o) < 45 && g.mundo.libre(o, x.centro)).sort((a, b) => dist(a.pos, j.pos) - dist(b.pos, j.pos)), en = ens[0]; if (!en) return;
    const l = dist(en.centro, o); if (!cerrado && l > 16) return; const pulso = this.reloj % 24 < 12, T = resta(mas(en.centro, en.vel, g.clase.id === 'cazador' ? 0 : l / 40), o), id = g.clase.id;
    e.yaw = Math.atan2(T.x, T.z); e.pitch = Math.atan2(T.y, largoH(T));
    if (en.k === 'dia' && g.final?.fase === 1) { const nu = ens.find((x) => x.k === 'nucleo'); if (nu) { const q = resta(nu.centro, o); e.yaw = Math.atan2(q.x, q.z); e.pitch = Math.atan2(q.y, largoH(q)); } }
    e.patada = id !== 'artillera' && l < en.radio + 2.8 && !en.jefe && (en.rendido > 0 || en.aviso > 0.7) && this.reloj % 16 < 5;
    e.prestado = !!g.presta.k && this.reloj % 40 < 3 && (g.presta.k === 'ps1' ? !!g.presta.ficha || l < 6 : l < 9 && (ens.length > 1 || !!en.jefe)) && !(j.enSuelo === false && g.presta.k === 'damero');
    if (id === 'cazador') { e.fuego = l < 7 && pulso; e.impulso = l > 4 && l < 22 && this.reloj % 50 < 6 && !en.cubre(j.pos); e.alt = g.bolas.some((b) => b.de === 'enemigo' && dist(b.pos, o) < 5) && pulso; e.final = ens.length >= 3 && pulso; }
    else if (id === 'artillera') { if (l > 5) e.pitch -= VOLADOR.has(en.k) || en.jefe ? 0 : 0.6 / l; e.fuego = l > 3.5; e.alt = (l < 9 && pulso) || (l < en.radio + 4 && (en.rendido > 0 || en.aviso > 0.85) && this.reloj % 6 < 3); e.final = ens.length >= 3 && pulso; }
    else if (id === 'veladora') { const k = g.clase as Veladora; e.fuego = l < 40; e.alt = l < 30 && this.reloj % 90 < 4 && !k.cerrado; e.especial = l < 6 && k.velas.length > 0 && pulso; e.final = (ens.length >= 3 || !!en.jefe) && pulso; }
    else if (id === 'hilandera') { const k = g.clase as Hilandera, n = [...k.cosidos.values()].reduce((a, c) => a + c.n, 0); e.fuego = l < 34; e.especial = (k.cosidos.size > 1 ? n >= 6 : n >= 5) && pulso; e.alt = l > 5 && l < 30 && this.reloj % 200 < 6; e.final = (ens.length >= 3 || !!en.jefe) && pulso; }
    else { const k = (g.clase as Pendulo).disco; e.fuego = pulso && l < 28 && (k.modo === 'mano' || k.modo === 'quieto' && k.t > 1.8); e.especial = k.modo === 'va' && dist(k.pos, en.centro) < en.radio + 1.4 && en.vida > 90; e.alt = en.jefe && k.modo === 'quieto' && k.t > 1.2 && l > 7 && pulso; e.final = ens.length >= 3 && pulso; }
  }
}
