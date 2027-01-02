// HARDLINE, el último. Tres pisos a cielo abierto y la tinta que se traga el de abajo cada vez que pierde un tercio.
// Mientras le quede un sello en pie no siente nada. Al romperlos todos se viene abajo unos segundos: esa es la ventana, y después vuelve a subir con sellos nuevos.
import { NIVEL } from './asalto.ts';
import { abanico, cada, columna, lugar, pensar } from './ataques.ts';
import type { Clave, Enemigo } from './enemigos.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { copia, dist, lim, mas, por, resta, unidad, v3, type V3 } from './vec.ts';

/** `fase`: 0 espera, 1 hay sellos, 2 está caído. `piso`: por cuál de los tres va; `vuelta`: cuántas veces lo tumbaron. */
export interface Final { fase: 0 | 1 | 2; tramo: number; t: number; n: number; dia: Enemigo | null; piso: number; vuelta: number }
export const finalNuevo = (tramo: number): Final => ({ fase: 0, tramo, t: 0, n: 0, dia: null, piso: 0, vuelta: 0 });
/** El centro de cada piso, en coordenadas de la cima. */ export const EJE = 70;
/** Dónde cuelgan los sellos de cada piso, medido desde el centro. */
const SELLOS: [number, number, number][][] = [[[-22, 5, -10], [22, 7, -8], [0, 11, 14], [-18, 9, 12], [18, 4, 13]], [[-21, 4, 0], [21, 6, 2], [0, 8, 20], [0, 5, -20], [-15, 11, 15]], [[-15, 4, 8], [15, 5, 8], [0, 7, -16], [-13, 9, -9], [14, 10, -9]]];
const L = (g: Partida, x: number, y: number, z: number): V3 => lugar(g, g.final!.tramo, x, NIVEL[g.final!.piso] + y, EJE + z);
/** Se llama en cada paso mientras se está en la cima. */
export function anochecer(g: Partida, dt: number): void {
  const F = g.final!, H = N.dia, j = g.jugador; F.t += dt;
  if (F.fase === 0) {
    const c = L(g, 0, 1, -4), s = g.socios.some((x) => !x.caido && dist(x.j.pos, c) <= 24); if (dist(j.pos, c) > 24 && !s /* en grupo, alcanza con que llegue cualquiera */ || g.rivales.length > 2) return;
    F.dia = g.nacer('dia', L(g, 0, 18, 10), F.tramo, 0, g.vidaFinal); F.dia.jefe = true; F.dia.t = 9; F.dia.estado = 'sigue'; g.jefe = { en: F.dia, tramo: F.tramo, fase: 0, ataque: '', t: 0, dura: 2.4, previo: [], agenda: [], tajadas: N.jefe.tajadas, n: 0, muda: 0, pausa: true, acoso: 0, bravo: g.dif.furia > 0 };
    { const w = g.pres; if (!w || w.tajada === N.jefe.tajadas) { if (w) w.tajada--; g.pagar(20, 'jefe'); } } /* en OMEN, una sola vez */ sellar(g); g.ev('dia', {}); return;
  }
  const e = F.dia!, J = g.jefe; if (e.vida <= 0) return; if (J && J.en === e && J.fase > F.piso) { cambiar(g, J.fase); return; }
  const n = g.enemigos.filter((x) => x.k === 'nucleo' && x.vida > 0).length; e.traba += (Math.min(1, n / 3) - e.traba) * Math.min(1, dt * 7);
  if (F.fase === 1 && !n) { F.fase = 2; F.t = 0; F.vuelta++; e.abierto = H.caido - g.dif.furia * 0.6; g.ev('dia-cae', { p: e.centro }); }
  else if (F.fase === 2 && e.abierto <= 0) { F.fase = 1; F.t = 0; g.zona({ c: L(g, 0, -0.5, 0), r: 9, alto: 5, aviso: 0.7, dura: 0.25, dano: 22, causa: 'pisoton' }); g.ev('sacude', { p: e.centro }); sellar(g); }
}
/** Cuelga los sellos: más por piso, por vuelta y por dificultad. */
function sellar(g: Partida): void { const F = g.final!, l = SELLOS[F.piso], n = Math.min(l.length, 2 + F.piso + (g.dif.furia > 1 ? 1 : 0) + (F.vuelta % 2 ? 0 : 1)); F.fase = 1; for (let i = 0; i < n; i++) { const [x, y, z] = l[(i + F.vuelta * 2) % l.length]; g.nacer('nucleo', L(g, x, y, z), F.tramo, 0, g.dif.vida * (1 + 0.3 * F.piso)); } }
/** Perdió un tercio: sube, y la tinta va detrás. */
function cambiar(g: Partida, piso: number): void { const F = g.final!; F.piso = piso; F.t = 0; F.dia!.abierto = 0; for (const x of g.enemigos) if (x.k === 'nucleo') x.vida = 0; g.enemigos = g.enemigos.filter((x) => x.vida > 0); g.zonas = []; g.ondas = []; for (const p of g.lev.porTramo[F.tramo]) if (p.t === 'viento' && p.acto === piso) p.quieto = false; g.ev('acto', { n: piso, ps: [] }); g.ev('sube-final', { n: piso }); sellar(g); if (g.pres) g.pres.ini = { p: copia(L(g, 0, 0.1, -14)), yaw: g.jugador.yaw }; }
/** OMEN: despertar arma de nuevo la pelea, pero no devuelve los pisos ganados. */
export function rearmarFinal(g: Partida): void { const F = g.final!; g.final = { ...finalNuevo(F.tramo), piso: F.piso }; if (F.piso) { const c = g.enemigos; g.enemigos = c.filter((e) => e.k !== 'dia' && e.k !== 'nucleo'); } }

/* funciones y no constantes: jefes.ts las usa al cargarse, y se importan entre sí */
export function nucleo(e: Enemigo, g: Partida, dt: number): void { if (!e.arriba) { e.arriba = 1; e.blanco = copia(e.pos); } e.yaw += dt * 2; const a = g.dif.furia > 0 && g.final ? Math.sin(e.t * 0.5 + e.id) * 3 : 0; e.pos = mas(e.blanco, v3(Math.cos(e.id) * a, Math.sin(e.t * 1.6 + e.id) * 0.8, Math.sin(e.id) * a), 1); };
const franja = (g: Partida, p: V3, a: number, medio: number, aviso: number, dano: number): void => { g.zona({ c: v3(p.x, p.y - 12, p.z), r: 60, alto: 60, aviso, dura: 0.35, dano, causa: 'juez', corte: { a, de: -medio, a2: medio } }); };
export function dia(e: Enemigo, g: Partida, dt: number, d: V3): void {
  const F = g.final, j = g.jugador; e.yaw = Math.atan2(j.pos.x - e.pos.x, j.pos.z - e.pos.z); e.arriba = Math.atan2(e.centro.y - j.ojo.y, Math.hypot(j.pos.x - e.pos.x, j.pos.z - e.pos.z)); /* mira siempre a quien sube: yaw y, en `arriba`, cuánto baja la vista */
  if (!F || F.dia !== e) return; const J = g.jefe; if (!J || J.en !== e) return; const caido = F.fase === 2, P = F.piso, S = g.dif.furia, a = g.t * 0.22, prisa = 1 - 0.06 * S - 0.08 * P, D = (x: number): number => x * (1.15 + 0.12 * P);
  const quiere = caido ? L(g, 0, 2.2, 0) : L(g, Math.sin(a) * 9, 17 + Math.sin(g.t * 0.7) * 1.5, 10 + Math.cos(a) * 6); e.pos = mas(e.pos, resta(quiere, e.pos), Math.min(1, dt * (caido ? 3 : 1.3))); e.vel = v3(); e.aviso = caido ? 0 : J.t < 0.8 ? J.t / 0.8 : 0; if (caido) { J.agenda = []; J.t = J.dura = 0; if (!J.muda) return; /* caído no piensa: si no, su propio respiro le renovaba la ventana para siempre. Con `muda` ya perdió su tercio, y cambia de piso ahí mismo */ }
  const medio = L(g, 0, 0, 0), hacia = (k = 0.25): V3 => mas(j.pos, j.vel, k);
  pensar(g, e, dt, {
    // un renglón tras otro, siempre por donde se va: hay que cortar para el otro lado
    renglones: () => { const n = 4 + P + S, q = 0.62 * prisa; return { dura: n * q + 0.9, citas: cada(n, 0.1, q, (i) => { franja(g, hacia(i % 2 ? 0.45 : 0.1), Math.atan2(d.x, d.z) + (i % 3) * 1.05, 2.1, 0.95 * prisa, D(15)); }) }; },
    // la hoja cuadriculada: se salva quien esté adentro de un cuadro, y enseguida se corre medio cuadro
    cuadricula: () => { const n = 2 + (P > 0 ? 1 : 0) + (S > 1 ? 1 : 0), q = 1.75 * prisa; return { dura: n * q + 0.8, citas: cada(n, 0.1, q, (i) => { const paso = 10, c = i % 2 ? paso / 2 : 0, giro = P > 1 ? i * 0.39 : 0; for (const e2 of [0, Math.PI / 2]) for (let k = -3; k <= 3; k++) { const s = k * paso + c, b = e2 + giro; franja(g, mas(medio, v3(Math.sin(b), 0, Math.cos(b)), s), b, 1.7, 1.45 * prisa, D(16)); } }) }; },
    // la tachadura: una equis encima de quien juega, tres veces
    tachadura: () => { const n = 3 + P, q = 0.95 * prisa; return { dura: n * q + 0.9, citas: cada(n, 0.1, q, () => { const p = hacia(0.2), b = g.az.sig() * 1.6; franja(g, p, b, 1.9, 1.05 * prisa, D(17)); franja(g, p, b + Math.PI / 2, 1.9, 1.05 * prisa, D(17)); }) }; },
    // la firma: dos espirales que se cierran
    firma: () => ({ dura: 3.2, citas: cada(18 + P * 6 + S * 3, 0.3, 0.13 * prisa, (i) => { for (const s of P > 0 ? [1, -1] : [1]) { const b = i * 0.52 * s, u = unidad(v3(Math.sin(b), lim(d.y / 26, -0.75, 0.3), Math.cos(b))); g.disparar({ pos: mas(e.centro, u, 3), vel: por(u, 19), de: 'enemigo', dano: D(11), r: i % 5 ? 0.8 : 1.4, gira: 0.3 * s }); } }) }),
    // punto final: cae con todo, y la onda corre por el piso
    punto: () => { const n = 1 + P, q = 1.7 * prisa; return { dura: n * q + 1.1, citas: cada(n, 0.1, q, () => { const p = hacia(0.3); g.zona({ c: v3(p.x, medio.y - 0.5, p.z), r: 7.5, alto: 9, aviso: 1.2 * prisa, dura: 0.25, dano: D(22), causa: 'pisoton' }); g.trasUn(1.2 * prisa, () => { if (g.final === F && !g.fin) { g.ondas.push({ c: v3(p.x, medio.y, p.z), r: 3, dio: false, dano: D(14), hasta: 40 }); g.ev('onda', { p: copia(p) }); } }); }) }; },
    // borrones que persiguen, con salva en el medio
    borrones: () => ({ dura: 5, citas: [...cada(2 + P, 0.1, 0.8, (i) => { const b = i * 2.2 + 1; g.zona({ c: v3(j.pos.x + Math.sin(b) * 9, medio.y - 6, j.pos.z + Math.cos(b) * 9), r: 2.7, alto: 34, aviso: 1.1, dura: 4.4, dano: D(13), causa: 'tinta', cada: 0.8, sigue: 6.2 + P * 0.6 + S * 0.4, siempre: true }); }), [1.8, () => { abanico(g, e, 7, 0.13, 26, D(12)); }], [3.2, () => { abanico(g, e, 5 + P * 2, 0.17, 28, D(12)); }]] }),
    // la regla: una barra que barre todo el piso. Se salta
    regla: () => ({ dura: 5.2, citas: [[0.1, () => { g.zona({ c: v3(medio.x, medio.y + 0.2, medio.z), r: 36, alto: 0.8, aviso: 1.3, dura: 3.8, dano: D(15), causa: 'manecilla', cada: 0.7, nivel: 0.2, barra: { a: Math.atan2(j.pos.x - medio.x, j.pos.z - medio.z) + 1.4, giro: (J.n % 2 ? 1 : -1) * (1 + 0.18 * P + 0.1 * S), brazos: 2 + (P > 0 ? 1 : 0) } }); }], ...cada(3 + S, 1.4, 1, (i: number): void => { columna(g, medio.y - 6, i % 2 ? 0.45 : 0, 2.8, 1.05); })] }),
    // lo que todavía le obedece
    leva: () => ({ dura: 2.4, citas: [[0.3, () => { const l = ([['enjambre', 3], ['tirador', 1], ['alfil', 1], ['guardian', 1]] as [Clave, number][]).slice(0, 2 + P); for (const [k, n] of l) for (let i = 0; i < n; i++) if (g.rivales.filter((x) => x.k !== 'nucleo').length < 5 + S * 2) { const b = g.az.sig() * 6.28; g.nacer(k, L(g, Math.sin(b) * 9, 0.1, Math.cos(b) * 9), F.tramo); } }], [1.2, () => { abanico(g, e, 5, 0.15, 26, D(12)); }]] }),
  }, (k) => (k === 'leva' ? J.n > 1 && g.rivales.filter((x) => x.k !== 'nucleo').length < 3 : k === 'cuadricula' ? J.n > 0 : true));
}
