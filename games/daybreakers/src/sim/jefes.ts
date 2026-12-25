// Los cuatro jefes y el final. Cada ataque obliga a moverse o a cambiar de altura, y siempre se dibuja antes de doler.
// Un jefe es un Enemigo grande: todas las armas y mejoras le sirven igual. Acá vive solo lo que piensa.
import { aMundo } from './castillo.ts';
import type { Clave, Enemigo, Jefazo } from './enemigos.ts';
import type { Mente } from './mentes.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { aSegmento } from './peligros.ts';
import { copia, dist, largo, lim, mas, por, resta, suma, unidad, v3, type V3 } from './vec.ts';

interface Cita { t: number; f: () => void }
export interface Jefe { en: Enemigo; tramo: number; fase: number; ataque: string; t: number; dura: number; previo: string[]; agenda: Cita[]; tajadas: number; n: number; /** Respira entre un ataque y otro, y cuánto lo vienen acosando de cerca. */ pausa: boolean; acoso: number; /** Segundos que le quedan cambiando de fase: nada lo hiere. */ muda: number }
export const NOMBRES: Record<Jefazo, string> = { fraguador: 'HILTBORN', veleta: 'VANEGLORY', campana: 'BELLADONNA', astro: 'SUNDERED' };
const DE_ARENA: Record<string, Jefazo> = { arenaFragua: 'fraguador', arenaViento: 'veleta', arenaTemple: 'campana', arenaFilo: 'astro' };
/** Dónde aparece cada uno, en coordenadas de su arena. */
const CUNA: Record<Jefazo, [number, number, number]> = { fraguador: [0, 4.05, 36], veleta: [0, 16, 44], campana: [0, N.campana.altura, 36], astro: [0, 14, 48] };
const lugar = (g: Partida, tramo: number, x: number, y: number, z: number): V3 => aMundo(g.castillo.tramos[tramo], v3(x, y, z));

/** Pone al jefe de una arena y lo deja al mando de `g.jefe`. */
export function llamarJefe(g: Partida, tramo: number): void {
  const k = DE_ARENA[g.castillo.tramos[tramo].id]; if (!k) return; const p = lugar(g, tramo, ...CUNA[k]);
  g.reloj = Math.max(g.reloj, g.luzDeArena); g.entrando = null; /* no cae del techo como los demás: su llegada la cuenta la escena */ const en = g.nacer(k, p, tramo, 0, g.vidaJefe); en.jefe = true; g.jefe = { en, tramo, fase: 0, ataque: '', t: 0, dura: 1.4, previo: [], agenda: [], tajadas: N.jefe.tajadas, n: 0, muda: 0, pausa: true, acoso: 0 }; if (g.pres && g.pres.jefe >= 0) { const f = g.pres.jefe, T = N.jefe.tajadas; g.jefe.fase = f; en.vida = Math.min(f ? en.vidaMax * N.jefe.fases[f - 1] - 1 : en.vidaMax, (en.vidaMax * g.pres.tajada) / T); g.jefe.tajadas = Math.ceil((en.vida / en.vidaMax) * T); } /* lo que ya se le arrancó, tajada por tajada, queda arrancado aunque se despierte */ g.ev('jefe', { k, nombre: NOMBRES[k], otra: !!g.pres && g.pres.jefe >= 0 });
}
/** Elige el próximo ataque sin repetir los dos últimos y corre su agenda. */
function pensar(g: Partida, e: Enemigo, dt: number, ataques: Record<string, () => { dura: number; citas: [number, () => void][] }>, puede: (a: string) => boolean): void {
  const J = g.jefe; if (!J || J.en !== e) return; J.t += dt; J.muda = Math.max(0, J.muda - dt); J.agenda = J.agenda.filter((c) => { if (J.t < c.t) return true; c.f(); return false; });
  const f = N.jefe.fases.filter((x) => e.vida / e.vidaMax < x).length; if (f > J.fase) { J.fase = f; J.muda = N.jefe.muda; e.abierto = e.quiebre = 0; g.ev('fase', { f, p: e.centro }); g.pagar(N.jefe.luz.fase, 'jefe'); g.calma = N.jefe.luz.calma; g.soltarSol(J.tramo); g.refuerzos(J.tramo, 2 + f); }
  J.acoso = Math.max(0, J.acoso - dt * 0.9); if (J.acoso > N.jefe.acoso && J.muda <= 0) { J.acoso = 0; e.abierto = 0; const y = g.jugador.pos.y - 1; g.zona({ c: v3(e.pos.x, y, e.pos.z), r: e.radio + 6.5, alto: 3.4, aviso: 0.6, dura: 0.2, dano: 22, causa: 'pisoton' }); g.ev('sacude', { p: e.centro }); } // quien se queda pegándole sin mirar, sale volando
  if (J.t < J.dura) return; if (!J.pausa) { J.pausa = true; const s = N.jefe.descanso * (1 - 0.15 * F0(J)); J.dura += s; e.abierto = Math.max(e.abierto, s); g.ev('jadea', { p: e.centro }); return; } J.pausa = false; const l = Object.keys(ataques).filter((a) => !J.previo.includes(a) && puede(a)), a = l.length ? g.az.de(l) : Object.keys(ataques)[0]; J.previo = [a, ...J.previo].slice(0, 2); const q = ataques[a](); J.ataque = a; J.t = 0; J.n++;
  J.dura = q.dura; J.agenda = q.citas.map(([t, h]) => ({ t, f: h })); g.ev('ataque', { a, p: e.centro });
}
const F0 = (J: Jefe): number => J.fase;
const abanico = (g: Partida, e: Enemigo, n: number, abre: number, vel = 25, dano = 13): void => { const o = e.centro, u = unidad(resta(mas(g.jugador.centro, g.jugador.vel, 0.2), o)), a0 = Math.atan2(u.x, u.z), h = Math.hypot(u.x, u.z); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * abre, d = v3(Math.sin(a) * h, u.y, Math.cos(a) * h); const eje = n > 2 && i * 2 === n - 1; g.disparar({ pos: mas(o, d, e.radio), vel: por(d, vel * (eje ? 0.82 : 1)), de: 'enemigo', dano, r: eje ? 1.9 : 0.9 }); } g.ev('salva-jefe', { p: o }); };
const columna = (g: Partida, y0: number, adelanto: number, r = 3, aviso = 1.05): void => { const j = g.jugador, p = mas(j.pos, j.vel, adelanto); g.zona({ c: v3(p.x, y0, p.z), r, alto: 50, aviso, dura: 0.4, dano: 17, causa: 'columna' }); };
const cada = (n: number, ini: number, paso: number, f: (i: number) => void): [number, () => void][] => Array.from({ length: n }, (_, i) => [ini + i * paso, () => { f(i); }]);

/** El Fraguador: clavado en su yunque. Golpes que hay que saltar, y una marea que obliga a trepar. */
const fraguador: Mente = (e, g, dt, d, dh) => {
  const J = g.jefe!, L = (x: number, y: number, z: number): V3 => lugar(g, J.tramo, x, y, z), F = J.fase, base = L(0, 0, 36).y; e.yaw += lim(Math.atan2(Math.sin(Math.atan2(d.x, d.z) - e.yaw), Math.cos(Math.atan2(d.x, d.z) - e.yaw)), -1.6 * dt, 1.6 * dt); e.aviso = J.ataque === 'martillo' ? (J.t % 0.95) / 0.95 : J.ataque === 'marea' && J.t < 2.6 ? J.t / 2.6 : 0;
  pensar(g, e, dt, {
    martillo: () => ({ dura: 3.4 + F * 0.4, citas: cada(3 + F, 0.95, 0.95 - F * 0.12, () => { for (const y of [0, 4, 6, 12]) g.ondas.push({ c: v3(e.pos.x, base + y, e.pos.z), r: 2.5, dio: false, dano: 15, hasta: 44 }); g.ev('onda', { p: copia(e.pos) }); }) }),
    lluvia: () => ({ dura: 4, citas: cada(6 + F * 2, 0.2, 0.42 - F * 0.06, (i) => { columna(g, base - 8, i % 2 ? 0.55 : 0); }) }),
    abanico: () => ({ dura: 2.8, citas: cada(2 + F, 0.5, 0.7, (i) => { abanico(g, e, 5 + F, 0.13 + (i % 2) * 0.05); }) }),
    pisoton: () => ({ dura: 1.9, citas: [[0.1, () => { g.zona({ c: v3(e.pos.x, base + 3.6, e.pos.z), r: 9.5, alto: 3.4, aviso: 0.95, dura: 0.3, dano: 20, causa: 'pisoton' }); }]] }),
    marea: () => ({ dura: 7.4, citas: [[0, () => { g.zona({ c: v3(e.pos.x, base - 8, e.pos.z), r: 56, alto: 11, aviso: 2.7, dura: 3, dano: 13, causa: 'marea', cada: 0.8 }); }], [3, () => { abanico(g, e, 3, 0.2); }], [5.4, () => { e.abierto = N.jefe.abierto + 1; }]] }),
  }, (a) => (a === 'pisoton' ? dh < 12 && Math.abs(d.y) < 5 : a === 'marea' ? J.n >= 2 : true));
};

/** La Veleta: vuela contigo. Discos que cortan tu altura, picadas y remolinos que te corren del lugar. */
const veleta: Mente = (e, g, dt, d) => {
  const J = g.jefe!, c = g.castillo.tramos[J.tramo], j = g.jugador, F = J.fase, medio = lugar(g, J.tramo, 0, 0, 36), a = g.t * 0.5 + 1;
  if (e.estado === 'golpe') {
    const o = copia(e.centro), v = largo(e.vel); e.volar(g, mas(e.pos, e.vel, 1), 40, dt, 0); if (!e.tiros && aSegmento(j.centro, o, e.centro).d < e.radio + 0.9) { e.tiros = 1; if (g.clase.para(g, e)) e.abierto = 2.4; else g.herir(18, o, 'veleta'); } if (e.t > 0.85 || v < 12) { e.pasa('sigue'); e.aviso = 0; }
  } else if (e.estado === 'prepara') { e.aviso = Math.min(1, e.t / 0.75); e.vel = por(e.vel, Math.max(0, 1 - 6 * dt)); if (e.t < 0.55) e.blanco = mas(j.centro, j.vel, 0.22); e.rayo = { hasta: mas(e.centro, unidad(resta(e.blanco, e.centro)), dist(e.blanco, e.centro) + 8), quema: false, dentro: 0 }; e.yaw = Math.atan2(d.x, d.z); if (e.t > 0.75) { e.rayo = null; e.vel = por(unidad(resta(e.blanco, e.centro)), 38); e.tiros = 0; e.pasa('golpe'); g.ev('picada', { p: e.centro }); } }
  else { const q = e.abierto > 0 ? mas(j.pos, v3(d.x, 0, d.z), -0.2) : v3(j.pos.x * 0.6 + medio.x * 0.4 + Math.sin(a) * 13, j.pos.y + 4 + Math.sin(g.t) * 1.5, j.pos.z * 0.6 + medio.z * 0.4 + Math.cos(a) * 13), v = c.vols[0]; e.yaw = Math.atan2(d.x, d.z); e.aviso = 0; e.volar(g, v3(lim(q.x, v.min.x + 6, v.max.x - 6), lim(q.y, medio.y + 1, v.max.y - 9), lim(q.z, v.min.z + 6, v.max.z - 6)), e.abierto > 0 ? 3 : 11, dt); }
  const disco = (): void => { g.zona({ c: v3(medio.x, j.pos.y + 0.25, medio.z), r: 56, alto: 0.8, aviso: 1.25, dura: 0.4, dano: 17, causa: 'plomada', nivel: 0.25 }); };
  pensar(g, e, dt, {
    guadana: () => ({ dura: 2.6 + F * 0.9, citas: cada(2 + F, 0.1, 0.95, disco) }),
    picada: () => ({ dura: 2.2 + F * 1.6 + 1.5, citas: [...cada(1 + F, 0.2, 1.7, () => { e.pasa('prepara'); }), [1.95 + F * 1.7, () => { e.abierto = N.jefe.abierto + 0.6; }]] }),
    remolinos: () => ({ dura: 4.4, citas: cada(2 + F, 0.2, 0.7, (i) => { const b = g.az.sig() * 6.28; g.zona({ c: v3(j.pos.x + Math.sin(b) * (9 + i * 2), medio.y - 8, j.pos.z + Math.cos(b) * (9 + i * 2)), r: 3, alto: 48, aviso: 1, dura: 5, dano: 12, causa: 'remolino', cada: 0.8, sigue: 5.4 + F * 0.6, siempre: true }); }) }),
    plumas: () => ({ dura: 2.6, citas: cada(2 + F, 0.4, 0.65, (i) => { for (let k = 0; k < 10; k++) { const b = (k / 10) * 6.283 + i * 0.31, u = unidad(v3(Math.sin(b), lim(d.y / 16, -0.7, 0.7), Math.cos(b))); g.disparar({ pos: mas(e.centro, u, 2), vel: por(u, 17), de: 'enemigo', dano: 12, r: k % 2 ? 0.65 : 1.2, gira: (i % 2 ? 1 : -1) * 0.35 }); } abanico(g, e, 1, 0); }) }),
  }, () => e.estado === 'sigue');
};

/** La Campana: hierro de buzo colgado sobre su cisterna. Sus toques corren por el piso y por el agua; cuando se enciende y se hunde, se quiebra: ahí se la hiere. */
const campana: Mente = (e, g, dt) => {
  const J = g.jefe!, C = N.campana, j = g.jugador, F = J.fase, medio = lugar(g, J.tramo, 0, 0, 36), alto = medio.y + C.altura, agua = medio.y - 5.6 + 6.35 * g.marea; e.yaw += dt * 0.25;
  const hunde = J.ataque === 'inmersion' && J.t > 1.7 && J.t < 1.7 + C.hundida, vuela = J.ataque === 'badajazo' && J.t > 0.9 && J.t < 0.9 + 2.9 * (1 + F); e.aviso = J.ataque === 'inmersion' ? lim(J.t / 1.6, 0, hunde ? 0 : 1) : J.ataque === 'badajazo' ? lim(J.t / 0.9, 0, 1) : J.ataque === 'toque' ? (J.t % 1) * 0.8 : 0;
  if (e.quiebre > 0 || hunde) { const y = agua - 1.6; e.vel = v3(0, y < e.pos.y ? Math.max(e.vel.y - 40 * dt, -26) : Math.min(e.vel.y + 30 * dt, 5)); e.pos = v3(medio.x, Math.max(e.pos.y + e.vel.y * dt, Math.min(y, e.pos.y + 5 * dt)), medio.z); if (e.pos.y <= y) e.vel.y = 0; }
  else if (vuela) { // péndulo desde el techo, hacia donde estabas
    const f = J.t - 0.9, a = Math.sin((f / 2.9) * Math.PI * 2) * C.vaiven, u = unidad(v3(e.blanco.x - medio.x, 0, e.blanco.z - medio.z)), o = copia(e.centro); if (Math.abs(Math.sin((f / 2.9) * Math.PI * 2)) < 0.08) { e.blanco = copia(j.pos); e.tiros = 0; }
    e.pos = v3(medio.x + u.x * Math.sin(a) * C.cadena, alto + C.cadena * (1 - Math.cos(a)) - 6.5 * Math.cos(a) ** 6, medio.z + u.z * Math.sin(a) * C.cadena); if (!e.tiros && aSegmento(j.centro, o, e.centro).d < e.radio + 0.9) { e.tiros = 1; if (g.clase.para(g, e)) e.abierto = 2; else g.herir(C.dano, medio, 'campana'); }
  } else { e.vel = v3(); e.pos = mas(e.pos, resta(v3(medio.x, (e.abierto > 0 ? medio.y + 4.5 : alto) + Math.sin(g.t * 1.3) * 0.4, medio.z), e.pos), Math.min(1, (e.abierto > 0 ? 3.4 : 1.8) * dt)); }
  const toque = (): void => { for (const y of [Math.max(0, agua - medio.y), 6, 12]) g.ondas.push({ c: v3(medio.x, medio.y + y, medio.z), r: 2.5, dio: false, dano: 15, hasta: 50 }); g.ev('campana', { p: e.centro, r: 50 }); };
  pensar(g, e, dt, {
    toque: () => ({ dura: 3 + F * 0.7, citas: cada(2 + F, 1, 1 - F * 0.1, toque) }),
    badajazo: () => { e.blanco = copia(j.pos); e.tiros = 0; return { dura: 0.9 + 2.9 * (1 + F) + 0.6, citas: [] }; },
    geiseres: () => ({ dura: 3.6, citas: cada(6 + F * 2, 0.2, 0.42 - F * 0.05, (i) => { columna(g, medio.y - 8, i % 2 ? 0.5 : 0, 2.8); }) }),
    crias: () => ({ dura: 2.2, citas: [[0.2, () => { const l = g.lev.puestos[J.tramo].filter((p) => p.k === 'agua'); for (let i = 0; i < 1 + F; i++) if (g.rivales.length < 6) g.nacer('anguila', g.az.de(l).p, J.tramo); }], [1, () => { abanico(g, e, 5, 0.15); }]] }),
    inmersion: () => { e.rojo = true; g.mareaFija = 1; g.ev('campana-arde', { p: e.centro }); return { dura: 1.7 + C.hundida + 1.6, citas: [[2.6, toque], [1.7 + C.hundida, () => { e.rojo = false; g.mareaFija = F === 1 ? 1 : null; g.mareaRitmo = g.mareaBase * (F > 1 ? 1.8 : 1); }]] }; },
  }, (a) => (J.n % 3 === 2 ? a === 'inmersion' : a !== 'inmersion' && (a !== 'crias' || g.rivales.length < 4)));
};

/** El Sol Partido: manecillas que barren y capas enteras que se encienden. Solo un piso es seguro, y cambia. */
const CAPAS: [number, number][] = [[-8, 4.6], [5, 10.6], [11, 18.4], [19, 38]];
const astro: Mente = (e, g, dt, d) => {
  const J = g.jefe!, j = g.jugador, F = J.fase, L = (x: number, y: number, z: number): V3 => lugar(g, J.tramo, x, y, z), medio = L(0, 0, 36), h = Math.floor(J.n / 2) % 4, casa = L([15, -15, -15, 15][h], [8, 15, 9, 18][h], [50, 50, 24, 24][h]); e.yaw += dt * (0.6 + F * 0.4); e.aviso = J.ataque === 'capas' && J.t < 2.2 ? J.t / 2.2 : 0;
  e.volar(g, e.abierto > 0 ? v3(casa.x, j.pos.y + 1.5, casa.z) : casa, 9, dt);
  const capas = (): void => { const y = j.pos.y - medio.y, mia = lim(CAPAS.findIndex(([, b]) => y < b + 0.4), 0, 3), otras = [0, 1, 2].filter((x) => x !== mia), quema = [mia, g.az.de(otras)]; for (const i of quema) { const [a, b] = CAPAS[i]; g.zona({ c: v3(medio.x, medio.y + a, medio.z), r: 58, alto: b - a, aviso: 2.3 - F * 0.15, dura: 0.55, dano: 17, causa: 'capa' }); } };
  pensar(g, e, dt, {
    manecilla: () => ({ dura: 5.6, citas: [[0.1, () => { g.zona({ c: v3(medio.x, j.pos.y + 0.2, medio.z), r: 54, alto: 0.8, aviso: 1.4, dura: 3.8, dano: 16, causa: 'manecilla', cada: 0.7, nivel: 0.2, barra: { a: Math.atan2(j.pos.x - medio.x, j.pos.z - medio.z) + 1.3, giro: (J.n % 2 ? 1 : -1) * (0.95 + F * 0.2), brazos: 2 + (F > 1 ? 1 : 0) } }); }], [2.4, () => { abanico(g, e, 3, 0.16); }]] }),
    capas: () => ({ dura: 2.8 * (2 + F) + 2, citas: [...cada(2 + F, 0.05, 2.8, capas), [2.8 * (2 + F) + 0.1, () => { e.abierto = N.jefe.abierto + 0.8; }]] }),
    espiral: () => ({ dura: 3, citas: cada(14 + F * 5, 0.3, 0.12, (i) => { const b = i * 0.75, u0 = unidad(d), u = unidad(v3(u0.x + Math.sin(b) * 0.5, u0.y + Math.cos(b * 1.3) * 0.2, u0.z + Math.cos(b) * 0.5)); g.disparar({ pos: mas(e.centro, u, 2.2), vel: por(u, 21), de: 'enemigo', dano: 11, r: 0.7 }); }) }),
    lluvia: () => ({ dura: 3.6, citas: cada(7 + F * 2, 0.2, 0.36, (i) => { columna(g, medio.y - 8, i % 3 ? 0.5 : 0, 2.8); }) }),
  }, (a) => a !== 'lluvia' || F > 0);
};

// ── Matar el día ──
/** 0 espera, 1 hay núcleos, 2 el día cayó y se puede cortar. */
export interface Final { fase: 0 | 1 | 2; tramo: number; t: number; n: number; dia: Enemigo | null }
/** Se llama en cada paso mientras se está en la cima. */
export function anochecer(g: Partida, dt: number): void {
  const F = g.final!, L = (x: number, y: number, z: number): V3 => lugar(g, F.tramo, x, y, z), j = g.jugador; F.t += dt;
  if (F.fase === 0) {
    const c = L(0, 13, 66), s = g.socio; if (dist(j.pos, c) > 24 && !(s && !s.caido && dist(s.j.pos, c) <= 24) /* de a dos, alcanza con que llegue cualquiera */ || g.rivales.length > 2) return; F.fase = 1; F.t = 0; F.dia = g.nacer('dia', L(0, 32, 68), F.tramo, 0, g.dif.vida); F.dia.jefe = true; for (const [x, y, z] of [[-15, 17, 54], [15, 21, 54], [0, 25, 76]]) g.nacer('nucleo', L(x, y, z), F.tramo, 0, g.dif.vida); { const w = g.pres; if (!w || w.tajada === N.jefe.tajadas) { if (w) w.tajada--; g.pagar(20, 'jefe'); } } /* en OMEN, una sola vez */ g.ev('dia', {}); return;
  }
  const nucleos = g.enemigos.filter((e) => e.k === 'nucleo').length; F.dia!.traba += (nucleos / 3 - F.dia!.traba) * Math.min(1, dt * 7); F.dia!.blanco = F.fase === 1 ? L(0, 32, 68) : L(0, 14.2, 60); if (F.fase === 1 && !nucleos) { F.fase = 2; F.t = 0; F.dia!.abierto = 999; g.ev('dia-cae', { p: F.dia!.centro }); }
  const ritmo = F.fase === 1 ? 1.5 + nucleos * 0.35 : 2.2; if (F.t > ritmo) { F.t = 0; F.n++; if (F.n % 3 === 0 && F.dia!.vida > 0) abanico(g, F.dia!, 5, 0.14, 24, 12); else columna(g, L(0, -20, 0).y, F.n % 2 ? 0.45 : 0, 2.8, 1.1); }
}
const nucleo: Mente = (e, _g, dt) => { if (!e.arriba) { e.arriba = 1; e.blanco = copia(e.pos); } e.yaw += dt * 2; e.pos = suma(e.blanco, v3(0, Math.sin(e.t * 1.6 + e.id) * 0.8, 0)); };
const dia: Mente = (e, g, dt) => { e.yaw = Math.atan2(g.jugador.pos.x - e.pos.x, g.jugador.pos.z - e.pos.z); e.arriba = Math.atan2(e.centro.y - g.jugador.ojo.y, Math.hypot(g.jugador.pos.x - e.pos.x, g.jugador.pos.z - e.pos.z)); /* mira siempre a quien sube: yaw y, en `arriba`, cuánto baja la vista */ if (e.blanco.y) e.pos = mas(e.pos, resta(e.blanco, e.pos), Math.min(1, dt * 1.3)); };
export const JEFES: Partial<Record<Clave, Mente>> = { fraguador, veleta, campana, astro, nucleo, dia };
