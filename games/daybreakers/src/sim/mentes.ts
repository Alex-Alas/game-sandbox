// Los enemigos que piensan aparte. Cuatro que castigan quedarse en un solo plano. La plomada corta a tu altura; la zarza siembra el piso que pisás;
// la arpía cae sobre quien cuelga del aire; el mortero saca a quien se acomoda en un lugar. La anguila manda en el agua y la rondana en los rieles.
import { tijera } from './disparos.ts';
import { enAgua, type Agua } from './agua.ts';
import { BROMISTAS } from './bromistas.ts';
import type { Clave, Enemigo } from './enemigos.ts';
import { FORANEOS } from './foraneos.ts';
import { guiverno } from './intemperie.ts';
import { JEFES } from './jefes.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { aSegmento } from './peligros.ts';
import { brincar, suelo } from './pisada.ts';
import { cercaDe, enRiel } from './rieles.ts';
import { copia, dist, distH, largo, lim, mas, mirada, por, resta, unidad, v3, type V3 } from './vec.ts';

export type Mente = (e: Enemigo, g: Partida, dt: number, d: V3, dh: number) => void;
/** El piso debajo de un punto, si lo hay cerca. */
export const pisoBajo = (g: Partida, p: V3, tope = 12): V3 | null => g.mundo.rayo(v3(p.x, p.y + 0.5, p.z), v3(0, -1, 0), tope)?.p ?? null;
const ronda = (e: Enemigo, g: Partida, lejos: number, alto: number, ritmo = 0.4): V3 => { const j = g.jugador, a = g.t * ritmo * e.lado + e.id * 1.7; return v3(j.pos.x + Math.sin(a) * lejos, j.pos.y + alto + Math.sin(g.t * 1.4 + e.id) * 0.7, j.pos.z + Math.cos(a) * lejos); };

const plomada: Mente = (e, g, dt, d) => {
  const E = N.plomada; e.yaw = Math.atan2(d.x, d.z); if (e.estado === 'aturdido') { e.volar(g, mas(e.pos, v3(0, -1), 3), 3, dt); return; }
  e.volar(g, ronda(e, g, E.lejos, E.altura), e.estado === 'prepara' ? 2 : E.velocidad * g.ritmo, dt);
  if (e.estado === 'sigue') { e.aviso = 0; if (e.t > E.espera && largo(d) < 34 && g.turnoDeTiro()) { e.pasa('prepara'); const p = g.jugador.pos; g.zona({ c: v3(p.x, p.y + 0.25, p.z), r: E.radio, alto: E.grosor, aviso: E.aviso, dura: E.dura, dano: E.dano, causa: 'plomada', sigue: 6, nivel: 0.25 }); } }
  else { e.aviso = Math.min(1, e.t / E.aviso); if (e.t > E.aviso + E.dura) e.pasa('sigue'); }
};

const zarza: Mente = (e, g, dt, d, dh) => {
  const E = N.zarza, j = g.jugador; if (e.estado === 'aturdido') { e.frena(dt, 8); e.cuerpo(g, dt); return; }
  e.girar(d, 6, dt); if (e.estado === 'sigue') {
    e.aviso = 0; if (dh > 20) e.caminar(g, d, E.velocidad * g.ritmo, dt, 6); else if (dh < 9) e.caminar(g, por(d, -1), E.velocidad * g.ritmo, dt, 6); else e.frena(dt, 6);
    if (e.t > E.espera && dh < 34 && g.turnoDeTiro()) { e.pasa('prepara'); e.tiros = 0; }
  } else if (e.estado === 'prepara') {
    e.frena(dt, 9); e.aviso = Math.min(1, e.t / (E.entre * E.matas + 0.3)); if (e.tiros < E.matas && e.t > 0.25 + e.tiros * E.entre) { e.tiros++; const q = pisoBajo(g, mas(j.pos, j.vel, 0.22 * (e.tiros - 1)), 5); if (q) g.zona({ c: q, r: E.radio, alto: E.alto, aviso: E.aviso, dura: E.dura, dano: E.dano, causa: 'zarza' }); }
    if (e.t > E.entre * E.matas + 0.6) e.pasa('sigue');
  } e.cuerpo(g, dt);
};

const arpia: Mente = (e, g, dt, d) => {
  const E = N.arpia, j = g.jugador; if (e.estado === 'aturdido') { e.volar(g, mas(e.pos, v3(0, -1), 4), 5, dt); return; }
  if (e.estado === 'sigue') {
    e.yaw = Math.atan2(d.x, d.z); e.aviso = 0; e.volar(g, ronda(e, g, 14, E.altura, 0.6), E.velocidad * g.ritmo, dt, 3); const aire = !j.enSuelo && j.tAire > 0.35;
    if (e.t > (aire ? E.espera * 0.5 : E.espera * 1.5) && largo(d) < E.alcance && g.mundo.libre(e.centro, j.centro) && g.turnoDeTiro()) { e.pasa('prepara'); g.ev('chilla', { p: e.centro }); }
  } else if (e.estado === 'prepara') {
    e.yaw = Math.atan2(d.x, d.z); e.aviso = Math.min(1, e.t / E.carga); e.vel = por(e.vel, Math.max(0, 1 - 6 * dt)); if (e.t < E.carga * 0.75) e.blanco = mas(j.centro, j.vel, 0.28);
    e.rayo = { hasta: mas(e.centro, unidad(resta(e.blanco, e.centro)), Math.min(40, dist(e.blanco, e.centro) + 6)), quema: false, dentro: 0 };
    if (e.t > E.carga) { e.rayo = null; e.vel = por(unidad(resta(e.blanco, e.centro)), E.picada); e.tiros = 0; e.pasa('golpe'); g.ev('picada', { p: e.centro }); }
  } else if (e.estado === 'golpe') {
    const a = copia(e.centro), v = copia(e.vel); e.volar(g, mas(e.pos, e.vel, 1), E.picada, dt, 0); e.aviso = 1;
    if (!e.tiros && aSegmento(j.centro, a, e.centro).d < 1.7) { e.tiros = 1; if (g.clase.para(g, e)) { e.vel = por(v, -0.3); return; } g.herir(E.dano, a, 'arpia'); }
    if (e.t > 1 || largo(e.vel) < E.picada * 0.6) { e.aviso = 0; e.pasa('recupera'); }
  } else { e.volar(g, ronda(e, g, 15, E.altura + 2), E.velocidad, dt, 2); if (e.t > 0.9) e.pasa('sigue'); }
};

const mortero: Mente = (e, g, dt, d, dh) => {
  const E = N.mortero, j = g.jugador; if (e.estado === 'aturdido') { e.frena(dt, 8); e.cuerpo(g, dt); return; }
  e.frena(dt, 8); e.girar(d, 3, dt); if (e.estado === 'sigue') {
    e.aviso = 0; if (dist(j.pos, e.blanco) > 7) { e.blanco = copia(j.pos); e.arriba = 0; } else e.arriba += dt; // cuánto lleva el jugador en el mismo lugar
    if (e.t > (e.arriba > 1.6 ? E.espera * 0.5 : E.espera) && dh < E.alcance && g.turnoDeTiro()) e.pasa('prepara');
  } else if (e.estado === 'prepara') {
    e.aviso = Math.min(1, e.t / 0.6); if (e.t > 0.6) { const q = pisoBajo(g, mas(j.pos, j.vel, 0.3)) ?? copia(j.pos); g.zona({ c: q, r: E.radio, alto: 3, aviso: E.aviso, dura: 0.15, dano: E.dano, causa: 'mortero' }); g.zona({ c: q, r: E.radio * 0.85, alto: 1.3, aviso: E.aviso + 0.15, dura: E.fuego, dano: E.danoFuego, causa: 'fuego', cada: 0.6 }); g.ev('mortero', { p: mas(e.pos, v3(0, 1), 1.6), a: q, t: E.aviso }); e.vel = mas(e.vel, e.frente, -4); e.pasa('sigue'); }
  } e.cuerpo(g, dt);
};
/** El lugar de un agua más cercano a un punto, y cuánto le falta al punto para estar ahí. */
const al = (a: Agua, p: V3, m: number): V3 => v3(lim(p.x, a.caja.min.x + m, a.caja.max.x - m), p.y, lim(p.z, a.caja.min.z + m, a.caja.max.z - m));
const fuera = (a: Agua, p: V3): number => distH(al(a, p, 0), p) + Math.abs(a.y - p.y) * 0.5;
/** La anguila te sigue por debajo, avisa y salta. Si erra y cae en seco, queda varada. */
const anguila: Mente = (e, g, dt, d) => {
  const E = N.anguila, j = g.jugador, as = g.lev.porTramo[e.tramo].filter((p): p is Agua => p.t === 'agua'), cerca = (p: V3): Agua => as.slice().sort((a, b) => fuera(a, p) - fuera(b, p))[0], en = enAgua(as, e.centro); if (!as.length) { e.vida = 0; return; }
  if (e.estado === 'golpe') {
    const a = copia(e.centro); e.aviso = 1; e.yaw = Math.atan2(e.vel.x, e.vel.z); e.cuerpo(g, dt); if (!e.tiros && aSegmento(j.centro, a, e.centro).d < 1.5) { e.tiros = 1; if (g.clase.para(g, e)) { e.vel = por(e.vel, -0.3); return; } g.herir(E.dano, a, 'anguila'); }
    if (en && e.t > 0.35) { g.ev('salpica', { p: copia(e.pos), v: 12 }); e.pasa('sigue'); } else if (e.enSuelo || e.t > 3) { e.arriba = 0; e.pasa('aturdido'); } return;
  }
  if (e.estado === 'aturdido') { e.aviso = 0; if (en) { e.pasa('sigue'); return; } e.frena(dt, 5); e.cuerpo(g, dt); if (e.t > 1) { const w = cerca(e.pos), q = al(w, e.pos, 2.5); if (++e.arriba >= 2 && e.saltarA(v3(q.x, w.y, q.z), 14)) e.arriba = 0; else e.t = 0.2; } return; }
  if (e.estado === 'salta') { e.cuerpo(g, dt); if (en) e.pasa('sigue'); return; }
  const w = cerca(j.pos), q = al(w, j.pos, 1), hondo = Math.max(w.caja.min.y + 0.4, w.y - 1.1); e.yaw = largo(e.vel) > 2 ? Math.atan2(e.vel.x, e.vel.z) : Math.atan2(d.x, d.z);
  if (e.estado === 'prepara') { e.aviso = Math.min(1, e.t / E.carga); e.volar(g, v3(e.pos.x, w.y - 0.5, e.pos.z), 4, dt, 6); e.yaw = Math.atan2(d.x, d.z); if (e.t > E.carga) { const p = mas(j.pos, j.vel, 0.45); e.tiros = 0; if (e.saltarA(v3(p.x, Math.max(p.y, w.y), p.z), 13)) { e.pasa('golpe'); g.ev('salpica', { p: copia(e.pos), v: 14 }); } else e.pasa('sigue'); } return; }
  e.aviso = 0; const a = g.t * 0.9 * e.lado + e.id * 2; e.volar(g, v3(lim(q.x + Math.sin(a) * 5, w.caja.min.x + 0.8, w.caja.max.x - 0.8), hondo, lim(q.z + Math.cos(a) * 5, w.caja.min.z + 0.8, w.caja.max.z - 0.8)), E.velocidad * g.ritmo, dt, 3); if (e.t > E.espera && en && distH(e.pos, j.pos) < E.alcance && Math.abs(d.y) < 7 && g.turnoDeTiro()) { e.pasa('prepara'); g.ev('chilla', { p: e.centro }); }
};

/** La rondana corre por los rieles: embiste a quien los pisa y le tira hierro a quien no. */
const rondana: Mente = (e, g, dt, d) => {
  const E = N.rondana, j = g.jugador; if (!e.via) { const l = g.lev.rieles.filter((r) => r.tramo === e.tramo).map((r) => ({ r, q: cercaDe(r, e.pos) })).sort((a, b) => a.q.d - b.q.d)[0]; if (!l) { e.vida = 0; return; } e.via = { r: l.r, s: l.q.s, dir: 1 }; }
  const v = e.via, L = v.r.largo, mio = cercaDe(v.r, j.pos), sobre = mio.d < 2.6; let ds = mio.s - v.s, vel = 0; if (v.r.cerrado) ds = (((ds + L / 2) % L) + L) % L - L / 2;
  if (e.estado === 'aturdido') e.aviso = 0;
  else if (e.estado === 'prepara') { e.aviso = Math.min(1, e.t / E.carga); v.dir = ds < 0 ? -1 : 1; if (e.t > E.carga) { if (e.tiros) { e.pasa('golpe'); e.tiros = 0; } else { const o = e.centro, u = unidad(resta(mas(j.centro, j.vel, 0.22), o)); tijera(g, mas(o, u, 0.8), u, E.bola, E.danoBola); e.pasa('sigue'); } } }
  else if (e.estado === 'golpe') { e.aviso = 1; vel = E.embiste; if (!e.tiros && dist(j.centro, e.centro) < e.radio + 1) { e.tiros = 1; if (g.clase.para(g, e)) return; g.herir(E.dano, e.centro, 'rondana'); } if (e.t > E.dura) e.pasa('sigue'); }
  else { e.aviso = 0; if (Math.abs(ds) > 7) { v.dir = ds < 0 ? -1 : 1; vel = E.velocidad * g.ritmo; } if (e.t > E.espera && largo(d) < E.alcance && (sobre || g.mundo.libre(e.centro, j.centro)) && g.turnoDeTiro()) { e.pasa('prepara'); e.tiros = sobre && Math.abs(ds) < 22 ? 1 : 0; g.ev('rondana', { p: e.centro, embiste: !!e.tiros }); } }
  v.s += v.dir * vel * dt; if (v.r.cerrado) v.s = ((v.s % L) + L) % L; else if (v.s < 0.4 || v.s > L - 0.4) { v.s = lim(v.s, 0.4, L - 0.4); if (e.estado === 'golpe') e.pasa('sigue'); }
  const q = enRiel(v.r, v.s); e.pos = q.p; e.vel = por(q.t, v.dir * vel); e.yaw = Math.atan2(q.t.x * v.dir, q.t.z * v.dir); if (vel > 0 && j.riel?.r !== v.r) v.r.vibra = { s: v.s, v: vel * v.dir, t: g.t };
};
/** Una piedra de afilar suelta: toma impulso en el lugar, rueda derecho y, si da contra algo, vuelve a buscarte. Cuando se cansa se cae de costado. */
const muela: Mente = (e, g, dt, d, dh) => {
  const E = N.muela, j = g.jugador; if (e.estado === 'aturdido') { e.frena(dt, 6); e.cuerpo(g, dt); return; }
  if (e.estado === 'sigue') {
    e.aviso = 0; e.girar(d, 5, dt); if (dh > 17) e.caminar(g, d, E.velocidad * g.ritmo, dt, 5); else if (dh < 8) e.caminar(g, por(d, -1), E.velocidad * g.ritmo, dt, 5); else e.frena(dt, 4);
    if (e.enSuelo && e.t > E.espera && dh < E.alcance && Math.abs(d.y) < 2.5 && g.mundo.libre(e.centro, j.centro) && g.turnoDeTiro()) { e.pasa('prepara'); e.tiros = 0; }
  } else if (e.estado === 'prepara') { e.frena(dt, 9); if (e.t < E.carga * 0.75) e.girar(d, 9, dt); e.aviso = Math.min(1, e.t / E.carga); if (e.t > E.carga) { e.pasa('golpe'); e.arriba = 0; g.ev('rueda', { p: e.centro }); } }
  else if (e.estado === 'golpe') {
    const f = e.frente, a = copia(e.centro); e.aviso = 0.5; e.vel.x = f.x * E.embiste; e.vel.z = f.z * E.embiste; if (e.enSuelo && !pisoBajo(g, mas(e.pos, f, 1.6), 3)) { e.vel.x = e.vel.z = 0; e.pasa('recupera'); e.cuerpo(g, dt); return; } // no se tira al vacío
    e.cuerpo(g, dt); if (!e.arriba && aSegmento(v3(j.pos.x, j.pos.y + 0.5, j.pos.z), a, e.centro).d < 1.35) { e.arriba = 1; if (g.clase.para(g, e)) { e.aturdir(); return; } g.herir(E.dano, a, 'muela'); }
    if (Math.hypot(e.vel.x, e.vel.z) < E.embiste * 0.6) { g.ev('choca', { p: mas(e.centro, f, e.radio), n: por(f, -1) }); if (e.tiros++ < E.rebotes) { e.yaw = Math.atan2(d.x, d.z); e.t = 0; e.arriba = 0; } else e.pasa('recupera'); } else if (e.t > E.dura) e.pasa('recupera');
  } else { e.aviso = 0; e.frena(dt, 5); e.cuerpo(g, dt); e.abierto = Math.max(e.abierto, 0.05); if (e.t > E.tumba) e.pasa('sigue'); return; }
  if (e.estado !== 'golpe') e.cuerpo(g, dt);
};
/** La devanadera no pega: ata a los suyos con hilo, y mientras siga girando casi no se les hace daño. Romperla los deja a todos tambaleando. */
const devana: Mente = (e, g, dt, d) => {
  const E = N.devana, j = g.jugador; e.yaw = Math.atan2(d.x, d.z); if (e.estado === 'aturdido') { e.aviso = 0; e.atados = []; e.volar(g, mas(e.pos, v3(0, -1), 3), 3, dt); return; }
  e.volar(g, ronda(e, g, E.lejos, E.altura, 0.22), e.estado === 'prepara' ? 2 : E.velocidad * g.ritmo, dt);
  const cerca = (o: Enemigo): boolean => o !== e && o.vida > 0 && !o.neutro && !o.jefe && o.k !== 'devana' && o.k !== 'nucleo' && o.k !== 'dia' && o.estado !== 'nace' && dist(o.centro, e.centro) < E.alcance;
  e.atados = e.atados.filter((id) => { const o = g.enemigos.find((q) => q.id === id); if (!o || !cerca(o)) return false; o.hilado = 0.12; return true; });
  const libres = e.atados.length < E.ata ? g.enemigos.filter((o) => cerca(o) && o.hilado <= 0) : [];
  if (e.estado === 'sigue') { e.aviso = 0; if (e.t > E.espera && (libres.length || (!e.atados.length && largo(d) < 40 && g.mundo.libre(e.centro, j.centro) && g.turnoDeTiro()))) e.pasa('prepara'); }
  else { e.aviso = Math.min(1, e.t / E.carga); if (e.t > E.carga) { e.pasa('sigue'); const l = libres.sort((a, b) => dist(a.centro, e.centro) - dist(b.centro, e.centro)).slice(0, E.ata - e.atados.length); if (l.length) { for (const o of l) { e.atados.push(o.id); o.hilado = 0.12; } g.ev('ata', { p: e.centro }); } else if (!e.atados.length) { const u = unidad(resta(j.centro, e.centro)); g.disparar({ pos: mas(e.centro, u, 0.9), vel: por(u, E.bola * 0.75), de: 'enemigo', dano: E.dano, r: 1.5, sigue: 1.1 }); /* el ovillo: lento, gordo y te busca */ } } }
};
// ── Los sueños que nadie durmió ──
/** Mientras lo mirás se queda quieto. Si lo mirás demasiado, se cansa de esperar. */
const desvelado: Mente = (e, g, dt, d, dh) => {
  const E = N.desvelado, j = g.jugador, m = mirada(j.yaw, j.pitch), u = unidad(d), visto = -(m.x * u.x + m.y * u.y + m.z * u.z) > E.cono && dh < 45 && g.mundo.libre(e.centro, j.ojo);
  if (e.estado === 'aturdido') { e.aviso = 0; e.frena(dt, 6); e.cuerpo(g, dt); return; } if (e.estado === 'salta') { e.aviso = 0; e.cuerpo(g, dt); return; }
  if (e.estado === 'sigue') { e.girar(d, visto ? 1.5 : 9, dt); if (visto) { e.frena(dt, 14); } else { e.t = Math.max(0, e.t - dt * 2.5); if (dh > 1.2 && !e.caminar(g, d, E.velocidad * g.ritmo, dt, 9) && e.enSuelo && e.tSalto <= 0) { e.tSalto = 0.8; if (brincar(g, e, 12)) { e.cuerpo(g, dt); return; } } } e.aviso = visto ? Math.min(1, e.t / E.aguanta) : 0; if (dh < 20 && Math.abs(d.y) < 5 && (dh < 3.2 || e.t > E.aguanta)) { e.pasa('golpe'); e.arriba = 0; e.yaw = Math.atan2(d.x, d.z); const f = e.frente, v0 = Math.min(E.salta, dh * 2.2 + 4), v = [v0, v0 * 0.6, v0 * 0.3].find((k) => suelo(g, e.tramo, mas(e.pos, f, k * 0.41))) ?? 0; e.vel.x = f.x * v; e.vel.z = f.z * v; if (e.enSuelo) e.vel.y = 4.5; g.ev('desvelo', { p: e.centro }); } }
  else if (e.estado === 'golpe') { e.aviso = 0.6; if (!e.arriba && dist(e.centro, j.centro) < E.alcance + 0.3) { e.arriba = 1; if (g.clase.para(g, e)) { e.aturdir(); return; } g.herir(E.dano, e.centro, 'desvelado'); } if (e.t > E.dura) e.pasa('recupera'); }
  else { e.aviso = 0; e.frena(dt, 7); e.abierto = Math.max(e.abierto, 0.05); if (e.t > E.cansa) e.pasa('sigue'); }
  e.cuerpo(g, dt);
};
/** Muchas caras dormidas en un solo cuerpo. Cantan anillos a ras del piso: se saltan. */
const coro: Mente = (e, g, dt, d, dh) => {
  const E = N.coro, j = g.jugador; if (e.estado === 'aturdido') { e.aviso = 0; e.frena(dt, 6); e.cuerpo(g, dt); return; }
  if (e.estado === 'sigue') { e.aviso = 0; e.girar(d, 1.4, dt); if (dh > 9) e.caminar(g, d, E.velocidad * g.ritmo, dt, 4); else e.frena(dt, 5); if (e.enSuelo && e.t > E.espera && dh < E.hasta && Math.abs(d.y) < 5 && g.mundo.libre(e.centro, j.centro)) { e.pasa('prepara'); e.tiros = 0; g.ev('coro-toma', { p: e.centro }); } }
  else if (e.estado === 'prepara') { e.frena(dt, 9); e.aviso = Math.min(1, e.t / E.carga); if (e.t > E.carga) e.pasa('golpe'); }
  else if (e.estado === 'golpe') { e.frena(dt, 9); e.aviso = 1; if (e.t > e.tiros * E.cada) { e.tiros++; g.ondas.push({ c: v3(e.pos.x, e.pos.y, e.pos.z), r: 1.2, dio: false, dano: E.dano, hasta: E.hasta }); g.ev('coro', { p: e.centro, n: e.tiros }); } if (e.tiros >= E.ondas) e.pasa('recupera'); }
  else { e.aviso = 0; e.frena(dt, 5); e.abierto = Math.max(e.abierto, 0.05); if (e.t > E.cansa) e.pasa('sigue'); } e.cuerpo(g, dt);
};
/** Una cuna con patas. Mece, y de la cuna baja otro desvelado. Se aleja: hay que ir a buscarla. */
const nodriza: Mente = (e, g, dt, d, dh) => {
  const E = N.nodriza; if (e.estado === 'aturdido') { e.aviso = 0; e.frena(dt, 6); e.cuerpo(g, dt); return; } e.atados = e.atados.filter((id) => g.enemigos.some((o) => o.id === id && o.vida > 0));
  if (e.estado === 'sigue') { e.aviso = 0; e.girar(d, 2.5, dt); if (dh < E.lejos * 0.7) e.caminar(g, por(d, -1), E.velocidad * g.ritmo, dt, 4); else if (dh > E.lejos * 1.5) e.caminar(g, d, E.velocidad * g.ritmo, dt, 4); else e.frena(dt, 4); if (e.enSuelo && e.t > E.espera && dh < 40 && e.atados.length < E.crias) e.pasa('prepara'); }
  else if (e.estado === 'prepara') { e.frena(dt, 8); e.aviso = Math.min(1, e.t / E.carga); if (e.t > E.carga) { const f = e.frente, p = mas(e.pos, f, 1.7), q = pisoBajo(g, p, 3) && g.mundo.libre(e.centro, v3(p.x, p.y + 1, p.z)) ? p : copia(e.pos), o = g.nacer('desvelado', q, e.tramo, 0, g.vidaEnemigo * E.cria); e.atados.push(o.id); g.ev('nana', { p: e.centro }); e.pasa('recupera'); } }
  else { e.aviso = 0; e.frena(dt, 5); e.abierto = Math.max(e.abierto, 0.05); if (e.t > E.cansa) e.pasa('sigue'); } e.cuerpo(g, dt);
};
export const MENTES: Partial<Record<Clave, Mente>> = { plomada, zarza, arpia, mortero, anguila, rondana, muela, devana, guiverno: (...a) => guiverno(...a), desvelado, coro, nodriza, ...BROMISTAS, ...FORANEOS, ...JEFES };
