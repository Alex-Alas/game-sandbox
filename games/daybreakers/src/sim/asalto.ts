// Un jefe en cinco salas: pelea, subida, pelea, subida y la pelea de verdad. Cada vez que pierde un tercio se escapa para arriba,
// y desde ahí tira lo que tenga mientras se lo persigue. En la subida hay enemigos, relojes y tinta: es donde se junta aire para la próxima.
import { abanico } from './ataques.ts';
import type { Clave, Enemigo } from './enemigos.ts';
import { quienEspera } from './jefes.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { suelo } from './pisada.ts';
import { copia, dist, distH, mas, resta, unidadH, v3, type V3 } from './vec.ts';

export interface Asalto { k: Clave; /** Hasta qué etapa llegó: 1 o 2. */ etapa: number; en: Enemigo | null; tramo: number; t: number; n: number; /** Segundos callado, después de que le devuelvan un disparo. */ calla: number; pago: number }
const ARENA_DE: Record<string, string> = { fragua: 'arenaFragua', viento: 'arenaViento', temple: 'arenaTemple', filo: 'arenaFilo' };
/** Qué etapa se pelea en una arena: 1, 2 o 3; 0 si ahí se pelea entera. */
export const etapaDe = (g: Partida, tramo: number): number => g.castillo.tramos[tramo]?.etapa ?? 0;
export const esSubida = (e: number | undefined): boolean => !!e && e % 1 !== 0;
/** Perdió su tercio: suelta lo que tenía encima y se va. La puerta la abre el director al ver que no queda nadie. */
export function escapar(g: Partida): void {
  const J = g.jefe!; const { en, tramo } = J, etapa = etapaDe(g, tramo); g.jefe = null; g.mareaFija = null; g.mareaRitmo = g.mareaBase; g.enemigos = g.enemigos.filter((x) => x !== en); g.amainar(tramo);
  g.asalto = { k: en.k, etapa, en: null, tramo: -1, t: 0, n: 0, calla: 0, pago: 0 }; g.pagar(N.asalto.escapa, 'jefe'); g.cerrar(); g.ofrecer('rama'); /* cada etapa deja una mejora: la que sigue la va a pedir */ g.congelar(0.12); g.ev('jefe-huye', { p: en.centro, k: en.k, etapa });
}
/** Se pisa una subida: el jefe se asoma adelante. */
export function asomarJefe(g: Partida, i: number): void {
  const e = etapaDe(g, i); if (g.asalto?.en) { g.enemigos = g.enemigos.filter((x) => x !== g.asalto!.en); g.asalto.en = null; } if (!esSubida(e) || !g.conEnemigos || g.eco) return;
  if (!g.asalto) { const k = quienEspera(g, ARENA_DE[g.castillo.tramos[i].region]); if (!k) return; g.asalto = { k, etapa: Math.floor(e), en: null, tramo: i, t: 0, n: 0, calla: 0, pago: 0 }; }
  const A = g.asalto, p = puesto(g, i), en = g.nacer(A.k, p, i, 0, 1); en.jefe = true; en.asoma = true; en.vida = en.vidaMax = 1e6; en.estado = 'sigue'; en.t = 0; en.cae = 0; A.en = en; A.tramo = i; A.t = -N.asalto.respiro; A.n = 0; A.calla = 0; g.ev('jefe-asoma', { p, k: A.k });
}
/** Unos hitos más arriba que quien juega, corrido hacia afuera del camino. */
function puesto(g: Partida, i: number): V3 {
  const r = g.lev.rutas[i][0].map((h) => h.p), j = g.jugador.pos; let n = 0; r.forEach((p, k) => { if (dist(p, j) < dist(r[n], j)) n = k; }); const a = r[Math.min(r.length - 1, n + 3)], b = r[Math.min(r.length - 1, n + 4)], u = unidadH(resta(b, a)), v = g.castillo.tramos[i].vols[0], medio = v3((v.min.x + v.max.x) / 2, 0, (v.min.z + v.max.z) / 2), q = mas(a, v3(0, 1), 8);
  const lado = v3(u.z, 0, -u.x), s = distH(mas(q, lado, 5), medio) < distH(mas(q, lado, -5), medio) ? 1 : -1; return mas(q, lado, 5 * s); // siempre del lado de adentro: del otro lo taparía el muro
}
/** Lo que hace el jefe asomado: acompaña, molesta y nunca pega de cerca. */
export function acosar(g: Partida, dt: number): void {
  const A = g.asalto!, en = A.en; if (!en || g.tramo !== A.tramo || g.rescate) return; const S = N.asalto, j = g.jugador, q = puesto(g, A.tramo), F = A.etapa; en.vel = v3(); en.pos = mas(en.pos, resta(mas(q, v3(0, 1), Math.sin(g.t * 1.4) * 0.6), en.pos), Math.min(1, dt * 1.6)); en.yaw = Math.atan2(j.pos.x - en.pos.x, j.pos.z - en.pos.z); en.t += dt;
  A.calla = Math.max(0, A.calla - dt); en.abierto = A.calla; if (A.calla > 0) { en.aviso = 0; return; } A.t += dt; const cada = S.cada - (F - 1) * 0.5; en.aviso = Math.max(0, Math.min(1, (A.t - cada + 0.9) / 0.9)); if (A.t < cada) return; A.t = 0; const m = A.n++ % 3;
  if (m === 0) { const p = suelo(g, A.tramo, mas(j.pos, j.vel, 0.45), 6) ?? j.pos; g.zona({ c: v3(p.x, p.y - 1, p.z), r: 2.6, alto: 9, aviso: 1.25, dura: 0.35, dano: S.dano, causa: 'columna' }); }
  else if (m === 1) abanico(g, en, 2 + F, 0.14, 20, S.dano);
  else { // un obstáculo en el próximo lugar donde se va a pisar: esperar, o pasarle por arriba
    const r = g.lev.rutas[A.tramo][0].map((h) => h.p); let n = 0; r.forEach((p, k) => { if (dist(p, j.pos) < dist(r[n], j.pos)) n = k; }); const p = r[Math.min(r.length - 2, n + 1)]; g.zona({ c: copia(p), r: 2.4, alto: 1.5, aviso: 1.3, dura: 2.2, dano: S.dano * 0.7, causa: 'fuego', cada: 0.8 }); }
}
/** Le devolvieron un disparo: se calla un rato, y la primera vez en cada subida paga. */
export function callar(g: Partida, en: Enemigo): void { const A = g.asalto; if (!A || A.en !== en) return; A.calla = N.asalto.calla; if (!A.pago) { A.pago = 1; g.pagar(N.asalto.paga, 'jefe'); } g.ev('jadea', { p: en.centro }); }
// ── La cima ──
/** La tinta de La Línea sube mientras se trepa hacia HARDLINE, se queda lamiendo la plataforma y, cuando por fin cae, pega oleadas que hay que saltar. */
export function crecer(g: Partida, dt: number): void {
  const F = g.final; if (!F || g.fin || g.pres || g.socio || g.o.paseo) { g.crecida = null; return; } const o = g.castillo.tramos[F.tramo].o.y, j = g.jugador, tope = o + 10.4;
  if (!g.crecida) { if (g.tramo !== F.tramo || distH(j.pos, g.lev.rutas[F.tramo][0][0].p) < 12) return; g.crecida = { tramo: F.tramo, y: o - 7, tope, ola: 0 }; g.ev('crecida', { p: copia(j.pos) }); }
  const C = g.crecida; if (F.fase < 2) C.y = Math.min(tope, C.y + N.asalto.crece * g.dif.ritmo * dt * (F.fase ? 2 : 1)); else { const antes = C.ola; C.ola = (C.ola + dt) % 9; const k = C.ola - 6.6; C.y = tope + (k > 0 ? Math.sin((k / 2.4) * Math.PI) * 2.3 : 0); if (antes < 5.2 && C.ola >= 5.2) g.ev('ola', { p: copia(j.pos) }); }
  if (g.tramo === C.tramo && !g.rescate && j.pos.y < C.y - 0.05 && j.vel.y <= 2) { if (g.herir(N.peligro.fundido * 0.8, null, 'fundido', true)) g.ev('quema', { p: copia(j.pos) }); j.lanzar(v3(j.vel.x, 15, j.vel.z)); j.recargarAire(); j.aguante = Math.max(1, j.aguante); }
  for (const e of g.enemigos) if (e.tramo === C.tramo && !e.jefe && !e.neutro && e.vida > 0 && e.k !== 'nucleo' && e.pos.y < C.y - 0.3 && e.quema <= 0) { e.quema = 0.6; g.golpear(e, 45, 'peligro', v3(0, 1, 0)); e.vel.y = 12; }
}
/** Un lugar para volver que la tinta todavía no tapó. */
export function aSalvo(g: Partida, p: V3): V3 { const C = g.crecida; if (!C || p.y > C.y + 0.4) return p; const l = g.lev.rutas[C.tramo][0].map((h) => h.p).filter((q) => q.y > C.y + 0.6); return l[0] ? copia(l[0]) : p; }
