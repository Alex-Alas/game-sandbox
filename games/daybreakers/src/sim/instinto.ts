// Lo que cualquier enemigo hace antes de pensar en su propio ataque: apartarse de lo que mata, no dejarse patear siempre igual
// y, cuando no puede llegar, tirar lo que tenga a mano o volver a salir más cerca. El que patea mal sigue pudiendo mandarlo a la fragua: huye quien camina, no quien vuela.
import { firme } from './director.ts';
import { VOLADOR, type Clave, type Enemigo } from './enemigos.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { aSegmento, anguloDe } from './peligros.ts';
import { copia, dist, largo, mas, por, resta, unidad, unidadH, v3, type V3 } from './vec.ts';

/** Tienen su propio terreno: el agua, los rieles. */
const APARTE = new Set<Clave>(['anguila', 'rondana', 'guiverno', 'nucleo', 'dia', 'rezagado', 'gota', 'sahumador', 'estatica']);
const SALTAN = new Set<Clave>(['enjambre', 'tirador', 'desvelado', 'armazon']);

/** ¿Pisar acá duele, o va a doler enseguida? `m` es el margen. */
export function arriesga(g: Partida, tramo: number, p: V3, m = 0.6): boolean {
  for (const q of g.lev.porTramo[tramo] ?? []) {
    if (q.t === 'fundido' || q.t === 'vacio') { const b = q.caja; if (p.x > b.min.x - m && p.x < b.max.x + m && p.z > b.min.z - m && p.z < b.max.z + m && p.y < b.max.y + 0.35 && p.y > b.min.y - 1) return true; }
    else if (q.t === 'prensa') { if ((q.avisa > 0.05 || q.baja || q.y < q.recorrido * 0.9) && Math.abs(p.x - q.c.x) < q.h.x + m && Math.abs(p.z - q.c.z) < q.h.z + m && Math.abs(p.y - (q.c.y - q.h.y)) < 2.5) return true; }
    else if (q.t === 'cuchilla') { const o = v3(p.x, p.y + 0.9, p.z), a = anguloDe(g.t + 0.35, q.vel, q.fase, q.vaiven), va = mas(mas(q.c, q.u, Math.sin(a) * q.largo), q.w, Math.cos(a) * q.largo); if (aSegmento(o, q.c, q.punta).d < m + 1 || aSegmento(o, q.c, va).d < m + 1) return true; }
    else if (q.t === 'vapor') { if ((q.on || q.avisa > 0) && (p.x - q.c.x) ** 2 + (p.z - q.c.z) ** 2 < (q.r + m) ** 2 && p.y > q.c.y - 1 && p.y < q.c.y + 3) return true; }
  }
  for (const z of g.zonas) if ((z.causa === 'fuego' || z.causa === 'tinta') && (p.x - z.c.x) ** 2 + (p.z - z.c.z) ** 2 < (z.r + m * 0.5) ** 2 && Math.abs(p.y - z.c.y) < 2) return true;
  return false;
}
/** El rumbo más corto hacia un piso que no duela. */
function salida(g: Partida, e: Enemigo): V3 | null {
  for (const l of [1.8, 3.4]) for (let k = 0; k < 8; k++) {
    const a = e.yaw + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI) / 4, u = v3(Math.sin(a), 0, Math.cos(a)), p = mas(e.pos, u, l);
    if (arriesga(g, e.tramo, p, e.radio + 0.2) || !g.mundo.rayo(v3(p.x, p.y + 0.8, p.z), v3(0, -1, 0), 2.6)) continue; const h = g.mundo.rayo(v3(e.pos.x, e.pos.y + 0.7, e.pos.z), u, l); if (h && h.n.y < 0.5) continue; return u;
  } return null;
}
/** Vuelve a salir donde vea al jugador. Se anuncia igual que cualquier llegada. */
function reaparecer(g: Partida, e: Enemigo): boolean {
  const j = g.jugador, l = g.lev.puestos[e.tramo].filter((p) => (firme(p) || VOLADOR.has(e.k) && p.k === 'aire') && dist(p.p, j.pos) > 7 && dist(p.p, j.pos) < 24 && !arriesga(g, e.tramo, p.p) && g.mundo.libre(v3(p.p.x, p.p.y + 1.4, p.p.z), j.centro)).sort((a, b) => dist(a.p, j.pos) - dist(b.p, j.pos)); if (!l.length) return false;
  const p = l[e.id % Math.min(3, l.length)].p; e.pos = v3(p.x, p.y + 0.1, p.z); e.vel = v3(); e.estado = 'nace'; e.t = 0; e.cae = 0; g.ev('aparece', { p: copia(e.pos) }); return true;
}
/** Devuelve true si este paso ya quedó resuelto y el enemigo no debe pensar en otra cosa. */
export function instinto(e: Enemigo, g: Partida, dt: number, d: V3, dh: number): boolean {
  if (e.jefe || APARTE.has(e.k)) return false; const I = N.instinto, j = g.jugador, vuela = VOLADOR.has(e.k); e.planta = Math.max(0, e.planta - dt); e.tPlanta -= dt; e.tOlfato -= dt;
  if (e.estado === 'aturdido' || e.estado === 'golpe' || e.estado === 'salta') { e.ultimo = e.harto = 0; if (e.estado === 'aturdido') e.planta = 0; return false; }
  const quieto = (): void => { if (vuela) e.volar(g, e.pos, 2, dt, 5); else { e.frena(dt, 9); e.cuerpo(g, dt); } };
  if (e.ultimo > 0) { // último recurso: se arranca un pedazo y lo tira adonde vas a estar
    if (e.estado !== 'prepara') { e.ultimo = 0; return false; } e.ultimo += dt; e.aviso = Math.min(1, e.ultimo / I.carga); e.girar(d, 9, dt); quieto(); if (e.ultimo < I.carga) return true;
    const o = e.centro, T = Math.min(1.2, dist(o, j.centro) / I.bola), u = unidad(resta(mas(j.centro, j.vel, T * I.adelanta), o)); g.disparar({ pos: mas(o, u, e.radio + 0.3), vel: por(u, I.bola), de: 'enemigo', dano: I.dano, r: 0.7 }); e.ultimo = e.harto = e.aviso = 0; e.pasa('sigue'); return true;
  }
  if (e.tOlfato <= 0) { e.tOlfato = 0.13; e.huye = !vuela && e.enSuelo && arriesga(g, e.tramo, e.pos, e.radio + 0.25) ? salida(g, e) : null; e.ve = g.mundo.libre(e.centro, j.centro); }
  if (e.huye && e.enSuelo) { e.aviso = 0; if (e.estado === 'prepara') e.pasa('sigue'); const k = Math.min(1, 9 * dt); e.vel.x += (e.huye.x * I.huye - e.vel.x) * k; e.vel.z += (e.huye.z * I.huye - e.vel.z) * k; e.cuerpo(g, dt); return true; }
  if (e.estado !== 'sigue') { e.harto = 0; return false; }
  // el que ya vio esa patada diez veces se planta y te agarra el pie; al que cortan sin parar, se aparta de un salto
  if (e.tPlanta <= 0 && e.enSuelo && !vuela && e.k !== 'guardian' && dh < 7 && g.mania.patada > (e.elite ? I.harta * 0.5 : I.harta)) { e.planta = I.planta; e.tPlanta = I.descansa + (e.id % 3); g.ev('planta-pie', { p: e.centro, id: e.id }); }
  if (e.tPlanta <= 0 && e.enSuelo && SALTAN.has(e.k) && dh < 4.2 && Math.abs(d.y) < 2 && g.mania.corte > I.cortado) { const u = por(unidadH(d), -1), p = mas(e.pos, u, 4.5); if (!arriesga(g, e.tramo, p) && g.mundo.rayo(v3(p.x, p.y + 1, p.z), v3(0, -1, 0), 3)) { e.vel = v3(u.x * 11, 5, u.z * 11); e.enSuelo = false; e.tPlanta = I.descansa; e.pasa('salta'); g.ev('esquiva', { p: e.centro, id: e.id }); return false; } }
  if (e.planta > 0) { e.girar(d, 12, dt); e.aviso = 0; quieto(); return true; }
  if (e.tramo !== g.tramo) return false; e.harto += dt; e.ciego = e.ve ? 0 : e.ciego + dt;
  if (e.ciego > I.ciego + (e.id % 4) * 0.6 && largo(d) > 7) { e.ciego = 0; if (e.guarda <= 0 && reaparecer(g, e)) return true; }
  if (e.ve && e.harto > I.paciencia + (e.id % 5) * 0.45 && dh > 2.5 && largo(d) < 46 && (e.k !== 'desvelado' || Math.abs(d.y) > 4) && e.k !== 'nodriza' && e.k !== 'devana' && !(e.k === 'armazon' && e.arriba === 1) && g.turnoDeTiro()) { e.pasa('prepara'); e.ultimo = 0.001; return true; }
  return false;
}
