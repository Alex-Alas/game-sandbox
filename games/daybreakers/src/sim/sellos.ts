// Salas selladas: una puerta de más en cada bifurcación. Adentro, una prueba corta y dura; afuera, la vida sigue si no querés entrar.
// La sala no existe hasta que se cruza la puerta: se levanta lejos, debajo del castillo, y se borra al salir. El reloj no espera.
// Cada puerta trae tres velas. Fallar apaga una; sin velas, la puerta se cierra para siempre.
import { aMundo, alzar, type Colocado } from './castillo.ts';
import type { Clave } from './enemigos.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { tramo } from './tramos.ts';
import { copia, dist, largoH, mas, v3, type V3 } from './vec.ts';

export type ClasePrueba = 'aire' | 'riel' | 'cadena';
export interface Sello { tramo: number; p: V3; yaw: number; k: ClasePrueba; usado: boolean; /** La que lleva de vuelta, dentro de la sala. */ vuelta: boolean; /** Intentos que quedan; sin decir, todos. */ velas?: number }
export interface Prueba {
  /** Eslabón al empezar y al terminar, para este oficio. */ eslabon: [number, number];
  sala: number; k: ClasePrueba; sello: Sello; fase: 'lista' | 'va' | 'hecha'; /** Segundos que quedan para el rombo o la presa que sigue, y cuántos había. */ queda: number; limite: number; /** Rombos cruzados o presas, y cuántos hacen falta. */ n: number; meta: number; t: number; ini: V3; altar: V3;
  rombos: { p: V3; s: number }[]; velas: number; /** Daño recibido hasta acá: en la cadena, cada golpe muerde el eslabón. */ dano: number; /** En las de moverse, un golpe es un fallo. */ golpe: boolean; /** Cuántos nacieron. */ nacidos: number; volver: { p: V3; yaw: number; tramo: number };
}
const DATO: Record<ClasePrueba, string> = { aire: 'selloAire', riel: 'selloRiel', cadena: 'selloCadena' };
/** Quién entra al ruedo, en orden: primero los que vienen, después los que hay que ir a buscar. */
const RUEDO: Clave[] = ['enjambre', 'enjambre', 'tirador', 'enjambre', 'zarza', 'arpia', 'tirador', 'enjambre', 'enjambre', 'rondana', 'arpia', 'tirador', 'enjambre', 'guiverno', 'zarza', 'tirador', 'arpia', 'rondana', 'enjambre', 'zarza', 'tirador', 'guiverno', 'arpia', 'rondana', 'enjambre', 'tirador', 'enjambre', 'zarza'];

/** Mira si se cruzó una puerta sellada. Solo con la sala en paz. */
export function buscarSello(g: Partida): void {
  const j = g.jugador; if (g.clase.ocupa || g.final || g.jefe || g.director.encuentro?.cierre) return; const s = g.lev.sellos.find((x) => x.tramo === g.tramo && !x.usado && !x.vuelta && dist(x.p, j.pos) < N.prueba.cruza); if (s && g.conEnemigos) entrar(g, s);
}
export function entrar(g: Partida, s: Sello): void {
  const cual: ClasePrueba = g.eco && s.k === 'cadena' ? 'riel' : s.k; // a quien sube de invitado los enemigos le llegan de la otra máquina: no puede tener los suyos
  const k = g.castillo, h = k.tramos[s.tramo], j = g.jugador, dato = tramo(DATO[cual]), base = Math.min(...k.tramos.filter(Boolean).flatMap((c) => c.vols.map((v) => v.min.y))), r = largoH(h.o), f = r < 110 ? 110 / Math.max(r, 1) : 1, o = v3(r < 1 ? 110 : h.o.x * f, base - 90, h.o.z * f), i = k.tramos.length;
  const c: Colocado = { i, id: DATO[cual], dato, region: h.region, paso: h.paso, rama: -1, o, q: 0, espejo: false, vols: [] }; c.vols = dato.volumenes.map((v) => ({ min: mas(v.min, o, 1), max: mas(v.max, o, 1) })); k.tramos.push(c); alzar(g.lev, c);
  const ruta = dato.rutas[0], ini = aMundo(c, ruta[0].p), P = N.prueba, u = v3(Math.sin(s.yaw), 0, Math.cos(s.yaw)), r0 = P.ritmo[g.clase.id], eslabon: [number, number] = [P.eslabon[0] * r0, P.eslabon[1] * r0], rombos = (dato.rombos ?? []).map((x) => ({ p: aMundo(c, x.p), s: x.s }));
  g.prueba = { eslabon, sala: i, k: cual, sello: s, fase: 'lista', queda: 0, limite: rombos[0]?.s ?? eslabon[0], n: 0, meta: rombos.length || P.presas, t: 0, ini, altar: aMundo(c, ruta[ruta.length - 1].p), rombos, velas: s.velas ?? P.velas, dano: 0, golpe: false, nacidos: 0, volver: { p: mas(s.p, u, 2.6), yaw: s.yaw, tramo: s.tramo } };
  g.lev.sellos.push({ tramo: i, p: mas(ini, v3(0, 0, -2.6), 1), yaw: 0, k: cual, usado: false, vuelta: true }); g.ev('brota', { tramos: [i] }); llevar(g, ini, 0, i); g.ev('sello-entra', { k: cual, yaw: 0, meta: g.prueba.meta, velas: g.prueba.velas, de: P.velas }); j.gracia = 1;
}
function llevar(g: Partida, p: V3, yaw: number, i: number): void { const j = g.jugador; g.bolas = []; g.tejido = []; g.zonas = g.zonas.filter((z) => z.r > 40); g.ondas = []; j.lanzar(v3()); j.pos = v3(p.x, p.y + 0.05, p.z); j.yaw = yaw; j.pitch = 0; j.aguante = j.cargas; g.pasarA(i, { p: copia(p), yaw }); }
function salir(g: Partida): void {
  const q = g.prueba!, fuera = new Set([q.sala]); g.prueba = null; q.sello.velas = q.velas; q.sello.usado = q.fase === 'hecha' || q.velas <= 0; g.enemigos = g.enemigos.filter((e) => e.tramo !== q.sala); llevar(g, q.volver.p, q.volver.yaw, q.volver.tramo); g.castillo.tramos.length = q.sala;
  const L = g.lev, queda = (x: { tramo: number }): boolean => x.tramo !== q.sala; L.mundo.podar(fuera); L.discos = L.discos.filter(queda); L.rieles = L.rieles.filter(queda); L.barras = L.barras.filter(queda); L.anclas = L.anclas.filter(queda); L.adornos = L.adornos.filter(queda); L.muebles = L.muebles.filter(queda); L.sellos = L.sellos.filter(queda); L.porTramo.length = L.puestos.length = L.rutas.length = q.sala; g.cerca(); g.ev('poda', { tramos: [q.sala] }); g.ev('sello-sale', { yaw: q.volver.yaw });
}
/** Se apaga una vela y se vuelve al comienzo; con la última, afuera y sin premio. */
function fallar(g: Partida): void {
  const q = g.prueba!; q.velas--; g.enemigos = g.enemigos.filter((e) => e.tramo !== q.sala); g.ev('sello-falla', { k: q.k, yaw: 0, velas: q.velas }); if (q.velas <= 0) { salir(g); return; }
  q.fase = 'lista'; q.golpe = false; q.n = q.nacidos = 0; q.t = 0; q.queda = 0; q.limite = q.rombos[0]?.s ?? q.eslabon[0]; for (const p of g.lev.porTramo[q.sala]) if (p.t === 'fragil') { p.pisada = p.rota = 0; p.solido!.on = true; } llevar(g, q.ini, 0, q.sala); g.jugador.gracia = 0.6;
}
/** Un paso de la prueba. */
export function probar(g: Partida, dt: number): void {
  const q = g.prueba!, j = g.jugador, P = N.prueba; q.t += dt;
  if (q.fase === 'hecha') { if (!g.oferta && !g.debe && q.t > 0.5) salir(g); return; }
  const puerta = g.lev.sellos.find((s) => s.vuelta && s.tramo === q.sala)!; if (q.t > 0.6 && dist(puerta.p, j.pos) < P.cruza) { if (q.fase === 'va') { q.velas--; g.ev('sello-falla', { k: q.k, velas: q.velas }); } salir(g); return; }
  if (q.fase === 'lista') { if (dist(j.pos, q.ini) > P.larga) { q.fase = 'va'; q.queda = q.limite; q.dano = g.danoRecibido; if (q.k === 'cadena') { q.queda = q.limite * 2; brotar(g, P.juntos[0]); } g.ev('sello-va', { k: q.k }); } return; }
  if (q.k === 'cadena' && g.danoRecibido > q.dano + 0.01) { q.dano = g.danoRecibido; q.queda -= P.muerde; g.ev('sello-muerde'); }
  q.queda -= dt; if (q.queda <= 0) { fallar(g); return; }
  if (q.k === 'cadena') { const vivos = g.rivales.filter((e) => e.tramo === q.sala).length, faltan = q.meta - q.n, juntos = Math.min(faltan, Math.round(P.juntos[0] + ((P.juntos[1] - P.juntos[0]) * q.n) / q.meta)); if (vivos < juntos) brotar(g, juntos - vivos); if (q.n >= q.meta) lograr(g); return; }
  const r = q.rombos[q.n], antes = q.rombos[q.n - 1]?.p ?? q.ini; if (q.golpe || j.pos.y < Math.min(antes.y, r.p.y) - P.piso) { fallar(g); return; }
  if (dist(j.centro, r.p) < P.rombo) { q.n++; g.ev('sello-rombo', { p: copia(r.p), n: q.n, meta: q.meta }); if (q.n >= q.meta) { lograr(g); return; } q.limite = q.queda = q.rombos[q.n].s; }
}
/** Cayó una presa: el eslabón que sigue es un poco más corto, pero nunca menos que lo que se tarda en correr hasta la más cercana. */
export function eslabonar(g: Partida): void { const q = g.prueba!, [a, b] = q.eslabon; q.n++; if (q.k !== 'cadena') return; const cerca = Math.min(...g.rivales.filter((e) => e.tramo === q.sala && e.vida > 0).map((e) => dist(e.pos, g.jugador.pos)), 60); q.limite = q.queda = Math.max(a + (b - a) * Math.min(1, q.n / q.meta), cerca < 60 ? 0.6 + cerca / 13 : 0); }
function brotar(g: Partida, n: number): void { const q = g.prueba!, l = g.lev.puestos[q.sala].slice().sort((a, b) => dist(b.p, g.jugador.pos) - dist(a.p, g.jugador.pos)); for (let i = 0; i < n; i++) { const k = RUEDO[q.nacidos++ % RUEDO.length], p = l[(q.nacidos * 2) % Math.min(6, l.length)].p; g.nacer(k, k === 'arpia' ? mas(p, v3(0, 6, 0), 1) : p, q.sala); } }
function lograr(g: Partida): void { const q = g.prueba!; q.fase = 'hecha'; q.t = 0; for (const e of g.enemigos) if (e.tramo === q.sala) e.vida = 0; g.jugador.gracia = 2; g.ofrecer('sello'); g.ev('sello-abre', { p: copia(g.jugador.pos), k: q.k }); }
