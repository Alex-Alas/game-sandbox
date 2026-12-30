// El gabinete: cuatro jefes que pelean con el espacio. Uno imprime la sala, otro se la respira, otra la hunde y el último la parte en dos.
// Cada quien tiene una regla que no se parece a la de los demás, y al perder dos tercios encadena de a dos ataques (`bravo`, en ataques.ts).
import { abanico, cada, columna, lugar, pensar } from './ataques.ts';
import type { Enemigo, Jefazo } from './enemigos.ts';
import type { Mente } from './mentes.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { copia, difAng, lim, mas, por, resta, unidad, v3, type V3 } from './vec.ts';

const mirar = (e: Enemigo, d: V3, dt: number, vel = 1.6): void => { e.yaw += lim(difAng(Math.atan2(d.x, d.z), e.yaw), -vel * dt, vel * dt); };
/** Franja de lado a lado de la sala, de piso a techo. */
const franja = (g: Partida, c: V3, a: number, de: number, a2: number, aviso: number, causa: string, dano = 16): void => { g.zona({ c, r: 56, alto: 56, aviso, dura: 0.4, dano, causa, corte: { a, de, a2 } }); };
const ondas = (g: Partida, c: V3, base: number, alturas: readonly number[], hasta = 46): void => { for (const y of alturas) g.ondas.push({ c: v3(c.x, base + y, c.z), r: 2.5, dio: false, dano: 15, hasta }); g.ev('onda', { p: copia(c) }); };
/** El piso debajo de un punto; si no hay, la misma altura. */
const suelo = (g: Partida, p: V3): number => g.mundo.rayo(v3(p.x, p.y + 1, p.z), v3(0, -1, 0), 30)?.p.y ?? p.y;

/** TYPECAST, la imprenta del Estado: imprime renglones enteros sobre la sala y sella cada lugar que pisaste. */
const tipografa: Mente = (e, g, dt, d) => {
  const J = g.jefe!, F = J.fase, medio = lugar(g, J.tramo, 0, -8, 36), base = medio.y + 8, j = g.jugador; mirar(e, d, dt);
  e.aviso = J.ataque === 'renglones' ? lim(1 - Math.abs((J.t % 1.7) - 1.3), 0, 1) : J.ataque === 'tirada' ? (J.t % 0.8) / 0.8 : J.ataque === 'mayuscula' ? (J.t % 1.1) / 1.1 : 0;
  pensar(g, e, dt, {
    // renglones paralelos: se lee entre líneas. La segunda pasada cruza la primera
    renglones: () => { const a0 = Math.round(Math.atan2(d.x, d.z) / (Math.PI / 4)) * (Math.PI / 4), n = 2 + (F > 0 ? 1 : 0) + (F > 1 ? 1 : 0); return { dura: 1.7 * n + 0.6, citas: cada(n, 0.1, 1.7, (i) => { const a = a0 + (i % 2) * (Math.PI / 2), x = (j.pos.x - medio.x) * Math.sin(a) + (j.pos.z - medio.z) * Math.cos(a), paso = 11; /* un renglón siempre cae donde estás */ for (let k = -4; k <= 4; k++) { const q = x + k * paso; if (Math.abs(q) < 40) franja(g, medio, a, q - 2.4, q + 2.4, 1.3 - F * 0.08, 'tipografa'); } }) }; },
    // sella por donde pasás: volver sobre tus pasos es pisar tinta
    copias: () => ({ dura: 4.4, citas: cada(9 + F * 3, 0.15, 0.4 - F * 0.06, () => { const y = suelo(g, j.pos); g.zona({ c: v3(j.pos.x, y, j.pos.z), r: 2.7, alto: 1.6, aviso: 0.75, dura: 3.6, dano: 12, causa: 'tinta', cada: 0.8 }); }) }),
    // letras de caja alta: grandes, lentas y te siguen hasta el último momento
    mayuscula: () => ({ dura: 1.1 * (3 + F) + 1, citas: cada(3 + F, 0.1, 1.1, () => { g.zona({ c: v3(j.pos.x, suelo(g, j.pos) - 0.5, j.pos.z), r: 5.2, alto: 5, aviso: 1, dura: 0.25, dano: 20, causa: 'pisoton', sigue: 6 + F }); }) }),
    tipos: () => ({ dura: 2.9, citas: cada(3 + F, 0.4, 0.62, (i) => { abanico(g, e, i % 2 ? 4 : 7, i % 2 ? 0.2 : 0.15, 27, 12); }) }),
    // la tirada del día: una vuelta de rodillo tras otra, hasta que se le traba el papel
    tirada: () => ({ dura: 0.8 * (5 + F * 2) + 2.6, citas: [...cada(5 + F * 2, 0.8, 0.8, (i) => { ondas(g, e.pos, base, i % 2 ? [0, 6, 12] : [0, 4, 12]); }), [0.8 * (5 + F * 2) + 0.4, () => { e.abierto = N.jefe.abierto + 1; g.ev('jadea', { p: e.centro }); }]] }),
  }, (a) => a !== 'tirada' || J.n >= 2);
};

/** HOT AIR, un discurso de tela y gas: se traga el aire de la sala con todo adentro, y después lo devuelve. */
const aerostato: Mente = (e, g, dt, d) => {
  const J = g.jefe!, F = J.fase, j = g.jugador, c = g.castillo.tramos[J.tramo].vols[0], medio = lugar(g, J.tramo, 0, 0, 36), a = g.t * 0.32, ab = e.abierto > 0; mirar(e, d, dt, 2);
  e.aviso = J.ataque === 'inspira' ? lim(J.t / 3.6, 0, 1) * (J.t < 3.8 ? 1 : 0) : J.ataque === 'lastre' ? 0.35 : 0;
  const quiere = ab ? v3(j.pos.x * 0.7 + medio.x * 0.3, j.pos.y + 0.2, j.pos.z * 0.7 + medio.z * 0.3) : J.ataque === 'inspira' ? v3(medio.x, medio.y + 11, medio.z) : v3(medio.x + Math.sin(a) * 15, Math.max(j.pos.y + 5.5, medio.y + 9) + Math.sin(g.t * 0.9) * 1.2, medio.z + Math.cos(a) * 15);
  e.volar(g, v3(lim(quiere.x, c.min.x + 5, c.max.x - 5), lim(quiere.y, medio.y + 1, c.max.y - 10), lim(quiere.z, c.min.z + 5, c.max.z - 5)), ab ? 5 : 8, dt, 1.8);
  const aire = (tira: number, aviso: number, dura: number): void => { g.zona({ c: v3(medio.x, j.pos.y, medio.z), r: 60, alto: 2, aviso, dura, dano: 0, causa: 'aire', tira }); };
  pensar(g, e, dt, {
    // toma aire (arrastra al pozo), lo suelta (tira contra las paredes) y queda desinflado y a mano
    inspira: () => ({ dura: 8, citas: [[0.05, () => { aire(17 + F * 3, 1, 2.6); }], [3.8, () => { aire(-26 - F * 4, 0.05, 0.7); abanico(g, e, 7 + F * 2, 0.17, 24, 13); g.ev('sacude', { p: e.centro }); }], [4.7, () => { e.abierto = N.jefe.abierto + 1.6; }]] }),
    lastre: () => ({ dura: 4, citas: cada(6 + F * 2, 0.2, 0.44 - F * 0.05, (i) => { columna(g, medio.y - 6, i % 3 ? 0.5 : 0, 3.3, 1); }) }),
    // globos de cumpleaños del partido: lentos, gordos y te siguen. Se devuelven
    globos: () => ({ dura: 3.4, citas: cada(3 + F, 0.3, 0.5, (i: number) => { const b = i * 2.1, u = unidad(v3(Math.sin(b), 0.35, Math.cos(b))); g.disparar({ pos: mas(e.centro, u, 3), vel: por(u, 10.5), de: 'enemigo', dano: 14, r: 2, sigue: 1.25 }); }) }),
    // un ventarrón ancho en línea recta desde donde esté
    rafaga: () => ({ dura: 1.05 * (2 + F) + 0.9, citas: cada(2 + F, 0.1, 1.05, () => { const u = resta(j.pos, e.pos), b = Math.atan2(u.x, u.z) + Math.PI / 2; franja(g, v3(j.pos.x, medio.y - 8, j.pos.z), b, -4.2, 4.6, 0.95, 'aerostato', 18); }) }),
  }, (q) => q !== 'inspira' || J.n >= 1);
};

/** ANCHORMAN, el noticiero de las ocho: transmite en franjas de luz y se deja caer con todo el peso. Clavada en el piso es cuando se la alcanza. */
const CAIDA = 2.3;
const ancla: Mente = (e, g, dt, d) => {
  const J = g.jefe!, F = J.fase, j = g.jugador, medio = lugar(g, J.tramo, 0, 0, 36), a = g.t * 0.28, cae = J.ataque === 'anclazo' && J.t < CAIDA * (1 + F), q = J.t % CAIDA; mirar(e, d, dt, cae && q > 0.4 ? 0 : 2.2);
  e.aviso = cae ? lim(q / 1.3, 0, 1) * (q < 1.45 ? 1 : 0) : J.ataque === 'flash' ? (J.t % 0.75) / 0.75 : 0;
  if (cae) { const b = e.blanco; if (q < 1.25) e.pos = mas(e.pos, resta(v3(b.x, b.y + 13, b.z), e.pos), Math.min(1, dt * 5)); else if (q < 1.45) e.pos = v3(b.x, b.y + 13 * (1 - (q - 1.25) / 0.2), b.z); else e.pos = copia(b); e.vel = v3(); }
  else if (e.abierto <= 0) { e.vel = v3(); e.pos = mas(e.pos, resta(v3(medio.x + Math.sin(a) * 9, medio.y + 9.5 + Math.sin(g.t * 1.1) * 0.5, medio.z + Math.cos(a) * 9), e.pos), Math.min(1, dt * 1.7)); }
  pensar(g, e, dt, {
    anclazo: () => {
      const apunta = (): void => { const p = mas(j.pos, j.vel, 0.25), v = g.castillo.tramos[J.tramo].vols[0], x = lim(p.x, v.min.x + 3, v.max.x - 3), z = lim(p.z, v.min.z + 3, v.max.z - 3); e.blanco = v3(x, suelo(g, v3(x, j.pos.y, z)), z); g.zona({ c: copia(e.blanco), r: 5.4, alto: 4, aviso: 1.45, dura: 0.2, dano: 21, causa: 'pisoton' }); };
      e.blanco = copia(j.pos); return { dura: CAIDA * (1 + F) + 2.4, citas: [...cada(1 + F, 0, CAIDA, apunta), ...cada(1 + F, 1.45, CAIDA, () => { ondas(g, e.blanco, e.blanco.y, [0], 34); g.ev('campana', { p: e.centro, r: 34 }); }), [CAIDA * (1 + F) - 0.05, () => { e.abierto = N.jefe.abierto + 1; }]] };
    },
    // último momento: una franja de luz tras otra, siempre por donde vas
    flash: () => ({ dura: 0.75 * (4 + F) + 1, citas: cada(4 + F, 0.1, 0.75 - F * 0.06, (i) => { const p = mas(j.pos, j.vel, i % 2 ? 0.35 : 0), b = Math.atan2(p.x - e.pos.x, p.z - e.pos.z) + Math.PI / 2; franja(g, v3(e.pos.x, medio.y - 8, e.pos.z), b, -2.3, 2.3, 0.95, 'ancla', 15); }) }),
    estatica: () => ({ dura: 3.2, citas: cada(12 + F * 5, 0.3, 0.14, (i) => { const b = i * 0.9, u0 = unidad(resta(j.centro, e.centro)), u = unidad(v3(u0.x + Math.sin(b) * 0.42, u0.y + Math.cos(b * 1.7) * 0.16, u0.z + Math.cos(b) * 0.42)); g.disparar({ pos: mas(e.centro, u, 2.2), vel: por(u, 20), de: 'enemigo', dano: 11, r: i % 4 ? 0.7 : 1.3 }); }) }),
    // sube el agua y salen los corresponsales
    primicia: () => { g.mareaFija = 1; return { dura: 4.6, citas: [[0.6, () => { const l = g.lev.puestos[J.tramo].filter((p) => p.k === 'agua'); for (let i = 0; i < 1 + F && l.length; i++) if (g.rivales.length < 6) g.nacer('anguila', g.az.de(l).p, J.tramo); }], ...cada(3 + F, 1, 0.8, (i: number) => { columna(g, medio.y - 8, i % 2 ? 0.5 : 0, 3); }), [4.4, () => { g.mareaFija = null; }]] }; },
  }, (k) => k !== 'primicia' || g.rivales.length < 4);
};

/** OVERRULED, mazo, juez y parte: dicta sobre media sala, y la otra media ya tiene su sentencia escrita. */
const juez: Mente = (e, g, dt, d) => {
  const J = g.jefe!, F = J.fase, j = g.jugador, L = (x: number, y: number, z: number): V3 => lugar(g, J.tramo, x, y, z), medio = L(0, -8, 36), base = medio.y + 8, h = Math.floor(J.n / 2) % 3, casa = L([0, 15, -15][h], [15, 11, 13][h], [52, 30, 30][h]), paso = 1.55 - F * 0.12; mirar(e, d, dt, 2.4);
  e.aviso = J.ataque === 'veredicto' ? (J.t % paso) / paso : J.ataque === 'mazazo' ? (J.t % 1.05) / 1.05 : J.ataque === 'instancias' && J.t < 1.9 ? J.t / 1.9 : 0;
  e.volar(g, e.abierto > 0 ? v3(casa.x, j.pos.y + 1, casa.z) : casa, 9, dt);
  pensar(g, e, dt, {
    // media sala, y enseguida la otra media: hay que cruzar justo cuando cae el mazo
    veredicto: () => { const a0 = g.az.entero(4) * (Math.PI / 4), n = 3 + F, mia = Math.sign((j.pos.x - medio.x) * Math.sin(a0) + (j.pos.z - medio.z) * Math.cos(a0)) || 1; return { dura: paso * n + 2.6, citas: [...cada(n, 0.05, paso, (i) => { const a = a0 + (mia < 0 ? Math.PI : 0) + i * Math.PI + (F > 1 && i > 1 ? Math.PI / 2 : 0); franja(g, medio, a, 0.6, 60, 1.45, 'juez', 18); }), [paso * n + 0.7, () => { e.abierto = N.jefe.abierto + 0.9; }]] }; },
    mazazo: () => ({ dura: 1.05 * (3 + F) + 0.9, citas: cada(3 + F, 1.05, 1.05, (i) => { ondas(g, v3(e.pos.x, base, e.pos.z), base, i % 2 ? [0, 6, 12, 20] : [0, 7, 12], 60); columna(g, medio.y, 0.3, 3, 0.9); }) }),
    // los cargos te siguen a todos lados, y se suman
    cargos: () => ({ dura: 4.6 + F * 0.6, citas: [...cada(1 + F, 0.1, 1.1, (i) => { const b = i * 2.4 + 1; g.zona({ c: v3(j.pos.x + Math.sin(b) * 8, medio.y, j.pos.z + Math.cos(b) * 8), r: 2.7, alto: 56, aviso: 1.1, dura: 4, dano: 13, causa: 'juez', cada: 0.9, sigue: 6 + F * 0.5, siempre: true }); }), [2, () => { abanico(g, e, 5, 0.15); }]] }),
    // planta baja o apelación: arde una altura y después la otra
    instancias: () => { const abajo = j.pos.y - base < 6.8; return { dura: 5.4, citas: cada(2, 0.05, 2.3, (i) => { const b = abajo === (i === 0); g.zona({ c: v3(medio.x, b ? medio.y : base + 7.2, medio.z), r: 58, alto: b ? 14.6 : 30, aviso: 2 - F * 0.12, dura: 0.5, dano: 17, causa: 'capa' }); }) }; },
    fallo: () => ({ dura: 2.6, citas: cada(2 + F, 0.4, 0.7, (i) => { abanico(g, e, i % 2 ? 6 : 9, i % 2 ? 0.16 : 0.24, 23, 12); }) }),
  }, () => true);
};

export const MINISTROS: Partial<Record<Jefazo, Mente>> = { tipografa, aerostato, ancla, juez };
