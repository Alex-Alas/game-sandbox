// Un jefe en una sola sala de tres pisos. Cada vez que pierde un tercio se escapa al de arriba y abre la compuerta: hay que treparla por las cornisas
// mientras tira lo que tenga. Al llegar, la compuerta se cierra y la pelea sigue ahí. La sala está dibujada en torres.ts.
import { abanico, lugar } from './ataques.ts';
import type { Clave, Enemigo } from './enemigos.ts';
import { cobrarPlanchas } from './grabados.ts';
import { llamarJefe, quienEspera } from './jefes.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { suelo } from './pisada.ts';
import { ALTO, LLEGADA, PISOS } from './torres.ts';
import { copia, dist, distH, mas, resta, unidadH, v3, type V3 } from './vec.ts';

/** En qué piso va la pelea, y si se está trepando al siguiente. `fin`: el jefe ya cayó. */
export interface Torre { tramo: number; piso: number; sube: boolean; fin: boolean; /** Cambia en cada llegada o despertar: lo que quedó encargado para antes ya no vale. */ turno: number }
/** El jefe que se escapó y se asoma desde arriba. */
export interface Asalto { k: Clave; en: Enemigo | null; tramo: number; t: number; n: number; /** Segundos callado, después de que le devuelvan un disparo. */ calla: number; pago: number }
/** Qué etapa se pelea en una arena: 1, 2 o 3; 0 si ahí se pelea entera. */
export const etapaDe = (g: Partida, tramo: number): number => (g.torre?.tramo === tramo ? g.torre.piso + 1 : 0);
/** Se pisa una torre: empieza por abajo, con las compuertas cerradas. */
export function entrarTorre(g: Partida, i: number): void { if (!g.castillo.tramos[i]?.dato.pisos) { if (g.torre) g.torre = null; return; } if (g.torre?.tramo === i) return; g.torre = { tramo: i, piso: 0, sube: false, fin: false, turno: 0 }; ponerPiso(g); compuerta(g, 0); if (!g.conEnemigos) for (const p of g.lev.porTramo[i]) if (p.t === 'compuerta') { p.on = true; p.solido!.on = false; } /* de paseo, todo abierto */ }
/** Los puestos de la sala son los del piso donde se está; trepando, los de las cornisas. */
export function ponerPiso(g: Partida): void { const T = g.torre!, l = g.lev.pisos[T.tramo]; if (l) g.lev.puestos[T.tramo] = l.filter((p) => p.piso === T.piso + (T.sube ? 0.5 : 0)); }
/** Abre la que lleva al piso `n` y cierra las demás. */
function compuerta(g: Partida, n: number): void { for (const p of g.lev.porTramo[g.torre!.tramo]) if (p.t === 'compuerta') { p.on = p.piso === n; p.solido!.on = !p.on; } }
const base = (g: Partida, piso = g.torre!.piso): number => g.castillo.tramos[g.torre!.tramo].o.y + piso * ALTO;
/** Perdió su tercio: suelta lo que tenía encima y se va para arriba. */
export function escapar(g: Partida): void {
  const J = g.jefe!, T = g.torre!, { en, tramo } = J; g.jefe = null; g.mareaFija = null; g.mareaRitmo = g.mareaBase; g.enemigos = g.enemigos.filter((x) => x !== en); g.amainar(tramo);
  T.sube = true; const turno = ++T.turno; ponerPiso(g); compuerta(g, T.piso + 1); g.levantar(); g.pagar(N.asalto.escapa, 'jefe'); cobrarPlanchas(g, true); g.cerrar(); g.congelar(0.12); g.ev('jefe-huye', { p: en.centro, k: en.k, etapa: T.piso + 1 }); asomarJefe(g, en.k); g.trasUn(1.6, () => { if (g.torre === T && T.turno === turno) g.director.trepada(g, tramo); });
}
/** Lo que ve quien llega invitado: la compuerta que toca, sin mover a nadie. */
export function seguirTorre(g: Partida, piso: number, sube: boolean): void { const T = g.torre; if (!T || piso < 0 || piso >= PISOS) return; T.piso = piso; T.sube = sube; ponerPiso(g); compuerta(g, sube ? piso + 1 : 0); if (!sube && g.jugador.pos.y < base(g) - 2) posar(g); }
/** Deja a quien juega en la entrada del piso. */
function posar(g: Partida): void { const j = g.jugador, p = lugar(g, g.torre!.tramo, ...LLEGADA); g.rescate = null; j.lanzar(v3()); j.pos = v3(p.x, p.y + 0.1, p.z); j.gracia = Math.max(j.gracia, 1.2); g.ev('aparece', { p: copia(j.pos) }); }
export function asomarJefe(g: Partida, k?: Clave): void {
  const T = g.torre!, i = T.tramo; if (g.asalto?.en) g.enemigos = g.enemigos.filter((x) => x !== g.asalto!.en); k ??= quienEspera(g, g.castillo.tramos[i].id) ?? undefined; if (!k || g.eco) return;
  const p = puesto(g, i), en = g.nacer(k, p, i, 0, 1); en.jefe = true; en.asoma = true; en.vida = en.vidaMax = 1e6; en.estado = 'sigue'; en.t = 0; en.cae = 0; g.asalto = { k, en, tramo: i, t: -N.asalto.respiro, n: 0, calla: 0, pago: 0 }; g.ev('jefe-asoma', { p, k });
}
/** Unos hitos más arriba que quien juega, corrido hacia afuera del camino. */
function puesto(g: Partida, i: number): V3 {
  const r = g.lev.rutas[i][0].map((h) => h.p), j = g.jugador.pos; let n = 0; r.forEach((p, k) => { if (dist(p, j) < dist(r[n], j)) n = k; }); const a = r[Math.min(r.length - 1, n + 3)], b = r[Math.min(r.length - 1, n + 4)], u = unidadH(resta(b, a)), v = g.castillo.tramos[i].vols[0], medio = v3((v.min.x + v.max.x) / 2, 0, (v.min.z + v.max.z) / 2), q = mas(a, v3(0, 1), 5);
  const hacia = unidadH(resta(medio, q)), lado = v3(u.z, 0, -u.x), s = lado.x * hacia.x + lado.z * hacia.z > 0 ? 1 : -1; return mas(q, lado, 9 * s); // siempre del lado del pozo: del otro está el muro
}
/** Un paso de la sala: quién se cayó, qué hace el jefe asomado y si ya se llegó arriba. */
export function tramar(g: Partida, dt: number): void {
  const T = g.torre!, y = base(g), j = g.jugador; if (g.tramo !== T.tramo || g.eco) { if (g.eco && g.tramo === T.tramo && T.piso && !g.rescate && j.pos.y < y - 11) g.caer(); return; } for (const e of g.enemigos) if (e.tramo === T.tramo && !e.jefe && T.piso && e.pos.y < y - 13) g.golpear(e, 1e6, 'peligro', v3(0, -1, 0));
  if (T.piso && !g.rescate && j.pos.y < y - 11) { g.caer(); return; } if (!T.sube) return; if (g.asalto?.en) acosar(g, dt);
  const llego = (p: V3, pisa: boolean): boolean => pisa && p.y > y + ALTO - 0.7 && !sobreBoca(g, p); if (g.rescate) return; if (llego(j.pos, j.enSuelo)) llegar(g); else if (g.socios.some((s) => !s.caido && llego(s.j.pos, s.j.enSuelo))) { llegar(g); if (j.pos.y < base(g) - 2) posar(g); }
}
function sobreBoca(g: Partida, p: V3): boolean { return g.lev.porTramo[g.torre!.tramo].some((q) => q.t === 'compuerta' && q.on && Math.abs(p.x - q.c.x) < q.h.x + 0.6 && Math.abs(p.z - q.c.z) < q.h.z + 0.6); }
/** Ya se está arriba: se cierra abajo y el jefe se planta. */
function llegar(g: Partida): void {
  const T = g.torre!, i = T.tramo; for (const e of g.enemigos) if (e.tramo === i && !e.jefe && !e.neutro && e.pos.y < base(g) + ALTO - 4) g.golpear(e, 1e6, 'peligro', v3(0, -1, 0)); T.piso++; T.sube = false; const turno = ++T.turno; ponerPiso(g); compuerta(g, 0); g.ev('piso', { n: T.piso, p: copia(g.jugador.pos) });
  if (g.pres) g.pres = { ...g.pres, ini: { p: copia(lugar(g, i, ...LLEGADA)), yaw: g.jugador.yaw }, pista: [] }; g.trasUn(1.3, () => { if (g.torre === T && T.turno === turno && !g.jefe && !T.fin) llamarJefe(g, i); });
}
/** Se despertó de un golpe (OMEN): la torre queda en el piso donde estaba. */
export function rearmarTorre(g: Partida): void { const T = g.torre; if (!T || T.fin) return; T.turno++; ponerPiso(g); compuerta(g, T.sube ? T.piso + 1 : 0); const q = g.director.encuentro; if (T.sube) { if (q) q.ola = q.olas; asomarJefe(g); } else if (T.piso && q) { q.ola = q.olas - 1; q.t = q.calma = 99; } }
/** Lo que hace el jefe asomado: acompaña, molesta y nunca pega de cerca. */
function acosar(g: Partida, dt: number): void {
  const A = g.asalto!, en = A.en!; if (g.rescate) return; const S = N.asalto, j = g.jugador, q = puesto(g, A.tramo), F = g.torre!.piso + 1; en.vel = v3(); en.pos = mas(en.pos, resta(mas(q, v3(0, 1), Math.sin(g.t * 1.4) * 0.6), en.pos), Math.min(1, dt * 1.6)); en.yaw = Math.atan2(j.pos.x - en.pos.x, j.pos.z - en.pos.z); en.t += dt;
  A.calla = Math.max(0, A.calla - dt); en.abierto = A.calla; if (A.calla > 0) { en.aviso = 0; return; } A.t += dt; const cada = S.cada - (F - 1) * 0.6 - g.dif.furia * 0.35; en.aviso = Math.max(0, Math.min(1, (A.t - cada + 0.9) / 0.9)); if (A.t < cada) return; A.t = 0; const m = A.n++ % 3;
  if (m === 0) { const p = suelo(g, A.tramo, mas(j.pos, j.vel, 0.45), 6) ?? j.pos; g.zona({ c: v3(p.x, p.y - 1, p.z), r: 2.6, alto: 9, aviso: 1.25, dura: 0.35, dano: S.dano, causa: 'columna' }); }
  else if (m === 1) abanico(g, en, 2 + F, 0.14, 20, S.dano);
  else { // un obstáculo en el próximo lugar donde se va a pisar: esperar, o pasarle por arriba
    const r = g.lev.rutas[A.tramo][0].map((h) => h.p); let n = 0; r.forEach((p, k) => { if (dist(p, j.pos) < dist(r[n], j.pos)) n = k; }); const p = r[Math.min(r.length - 2, n + 1)]; g.zona({ c: copia(p), r: 2.4, alto: 1.5, aviso: 1.3, dura: 2.2, dano: S.dano * 0.7, causa: 'fuego', cada: 0.8 }); }
}
/** Le devolvieron un disparo: se calla un rato, y la primera vez en cada subida paga. */
export function callar(g: Partida, en: Enemigo): void { const A = g.asalto; if (!A || A.en !== en) return; A.calla = N.asalto.calla; if (!A.pago) { A.pago = 1; g.pagar(N.asalto.paga, 'jefe'); } g.ev('jadea', { p: en.centro }); }
// ── La cima ──
/** Hasta dónde llega la tinta en cada fase de HARDLINE, desde la base de la sala: justo debajo del piso donde se pelea. */
export const NIVEL = [12, 32, 52] as const;
/** La tinta de La Línea sube mientras se trepa, se queda lamiendo el piso y pega oleadas que hay que saltar. */
export function crecer(g: Partida, dt: number): void {
  const F = g.final; if (!F || g.fin || g.pres || g.socio || g.o.paseo) { g.crecida = null; return; } const o = g.castillo.tramos[F.tramo].o.y, j = g.jugador, tope = o + NIVEL[F.piso] - 1.6;
  if (!g.crecida) { if (g.tramo !== F.tramo || distH(j.pos, g.lev.rutas[F.tramo][0][0].p) < 12) return; g.crecida = { tramo: F.tramo, y: o - 7, tope, ola: 0, quemo: -9 }; g.ev('crecida', { p: copia(j.pos) }); }
  const C = g.crecida; if (C.tope !== tope) { C.tope = tope; C.ola = 0; } if (C.y < tope - 0.01 && C.ola === 0) C.y = Math.min(tope, C.y + N.asalto.crece * g.dif.ritmo * dt * (F.piso ? 2.4 : F.fase ? 2 : 1)); else { const antes = C.ola; C.ola = (C.ola + dt) % 9 || 0.001; const k = C.ola - 6.6; C.y = tope + (k > 0 ? Math.sin((k / 2.4) * Math.PI) * 2.9 : 0); if (antes < 5.2 && C.ola >= 5.2) g.ev('ola', { p: copia(j.pos) }); }
  if (g.tramo === C.tramo && !g.rescate && j.pos.y < C.y - 0.05 && j.vel.y <= 2) { if (g.t - C.quemo > 0.6 /* debajo de una losa se rebota ocho veces en medio segundo: es un solo golpe */ && g.herir(N.peligro.fundido * 0.8, null, 'fundido', true)) { C.quemo = g.t; g.ev('quema', { p: copia(j.pos) }); } j.lanzar(v3(j.vel.x, C.y - j.pos.y > 4 ? 24 : 15, j.vel.z)); j.recargarAire(); j.aguante = Math.max(1, j.aguante); }
  if (g.eco) return; for (const e of g.enemigos) if (e.tramo === C.tramo && !e.jefe && !e.neutro && e.vida > 0 && e.k !== 'nucleo' && e.pos.y < C.y - 0.3 && e.quema <= 0) { e.quema = 0.6; g.golpear(e, 45, 'peligro', v3(0, 1, 0)); e.vel.y = 12; }
}
/** Un lugar para volver que la tinta todavía no tapó. */
export function aSalvo(g: Partida, p: V3): V3 { const C = g.crecida; if (!C || p.y > C.y + 0.4) return p; const l = g.lev.rutas[C.tramo][0].map((h) => h.p).filter((q) => q.y > C.y + 0.6); return l[0] ? copia(l[0]) : p; }
