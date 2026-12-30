// Los foráneos: cada reino dibuja a los suyos y pelean con las reglas de su dibujo. Cada uno le hace una sola pregunta al movimiento.
// Alfil: ¿estás parado en su diagonal? Tintero: ¿lo rematás o lo dejás hecho gotas? Estática: ¿mirás adonde va a estar? Sahumador: ¿entrás por arriba?
// Rezagado: ¿podés no frenar? Seta: ¿la peleás o la usás de trampolín? Armazón: ¿te quedás a terminar el trabajo?
import type { Clave, Enemigo } from './enemigos.ts';
import { arriesga } from './instinto.ts';
import { brincar, suelo } from './pisada.ts';
import type { Mente } from './mentes.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { aSegmento } from './peligros.ts';
import { copia, difAng, dist, distH, largo, largoH, lim, mas, por, resta, unidad, unidadH, v3, type V3 } from './vec.ts';

const piso = (g: Partida, p: V3, tope: number): V3 | null => g.mundo.rayo(v3(p.x, p.y + 1, p.z), v3(0, -1, 0), tope)?.p ?? null;
const DIAG = [0.25, 0.75, 1.25, 1.75].map((k) => v3(Math.sin(k * Math.PI), 0, Math.cos(k * Math.PI)));
/** Cuánto puede deslizarse por una diagonal antes de una pared, un hueco o algo que queme. */
function carrera(g: Partida, e: Enemigo, u: V3, tope: number): number {
  const o = v3(e.pos.x, e.pos.y + 0.8, e.pos.z), h = g.mundo.rayo(o, u, tope + e.radio, 0.2); let l = h ? Math.max(0, h.t - e.radio - 0.2) : tope, y = e.pos.y;
  for (let k = 1.5; k <= l; k += 1.5) { const p = v3(e.pos.x + u.x * k, y, e.pos.z + u.z * k), q = piso(g, p, 2.4); if (!q || arriesga(g, e.tramo, q, e.radio)) { l = k - 1.5; break; } y = q.y; } return l;
}
/** Solo se mueve en diagonal, como en el tablero. Marca la línea, espera un tiempo justo y la recorre entera. */
const alfil: Mente = (e, g, dt, d, dh) => {
  const E = N.alfil, j = g.jugador; if (e.estado === 'aturdido') { e.rayo = null; e.frena(dt, 8); e.cuerpo(g, dt); return; }
  if (e.estado === 'sigue') {
    e.aviso = 0; e.rayo = null; e.frena(dt, 12); e.girar(d, 7, dt); if (e.enSuelo && e.t > E.espera / g.ritmo) {
      // en la línea, carga; si no, se corre justo hasta donde quien juega le quede en diagonal
      const u = unidadH(d), corta = (r: V3): number => Math.min(...DIAG.map((w) => (r.x * w.x + r.z * w.z > 0 ? Math.abs(r.x * w.z - r.z * w.x) : 99))), ops = DIAG.flatMap((q) => {
        const L = carrera(g, e, q, E.largo), al = d.x * q.x + d.z * q.z, fuera = Math.abs(d.x * q.z - d.z * q.x); if (al > 0 && fuera < E.cono && dh < L + 1 && Math.abs(d.y) < 2.5) return [{ q, l: Math.min(L, dh + 5), pega: true, n: 99 }];
        const l: { q: V3; l: number; pega: boolean; n: number }[] = []; for (let k = 2; k <= Math.min(L, 12); k += 0.75) { const r = resta(j.pos, mas(e.pos, q, k)); l.push({ q, l: k, pega: false, n: -Math.min(6, corta(r)) * 3 - Math.abs(largoH(r) - 8) * 0.3 }); } return l.length ? l : [{ q, l: L, pega: false, n: -99 }];
      }).sort((m, n) => n.n - m.n)[0];
      if (ops.l < 1.5) { e.t = 0; brincar(g, e, 13, 3); } else if (!ops.pega || g.turnoDeCuerpo()) { e.tiros = ops.pega ? 1 : 0; e.blanco = mas(e.pos, ops.q, ops.l); e.yaw = Math.atan2(ops.q.x, ops.q.z); e.pasa('prepara'); }
    }
  } else if (e.estado === 'salta') { /* cae solo */ }
  else if (e.estado === 'prepara') { const T = e.tiros ? E.carga : E.carga * 0.4; e.frena(dt, 14); e.aviso = e.tiros ? Math.min(1, e.t / T) : 0; if (e.tiros) e.rayo = { hasta: v3(e.blanco.x, e.pos.y + 0.35, e.blanco.z), quema: false, dentro: 0 }; if (e.t > T) { e.rayo = null; e.arriba = 0; e.pasa('golpe'); g.ev('embiste-alfil', { p: e.centro }); } }
  else if (e.estado === 'golpe') {
    const f = unidadH(resta(e.blanco, e.pos)), a = copia(e.centro), l = distH(e.blanco, e.pos); e.vel.x = f.x * E.corre; e.vel.z = f.z * E.corre; e.cuerpo(g, dt); if (e.tiros) e.aviso = 1;
    if (e.tiros && !e.arriba && aSegmento(j.centro, a, e.centro).d < E.toca) { e.arriba = 1; if (g.clase.para(g, e)) { e.vel = por(f, -8); e.aturdir(); return; } g.herir(E.dano, a, 'alfil'); }
    if (l < E.corre * dt * 2 + 0.2 || distH(e.blanco, e.pos) > l || e.t > 1.6 || Math.hypot(e.vel.x, e.vel.z) < E.corre * 0.4) { e.vel.x *= 0.15; e.vel.z *= 0.15; e.pasa(e.tiros ? 'recupera' : 'sigue'); } return;
  } else { e.aviso = 0; e.frena(dt, 9); e.abierto = Math.max(e.abierto, 0.05); if (e.t > E.cansa) e.pasa('sigue'); } e.cuerpo(g, dt);
};
/** Escupe tinta por arriba y el charco se queda. Al romperse salen tres gotas: conviene matarlo donde no estorben. */
const tintero: Mente = (e, g, dt, d, dh) => {
  const E = N.tintero, j = g.jugador; if (e.estado === 'aturdido') { e.frena(dt, 8); e.cuerpo(g, dt); return; } e.girar(d, 5, dt);
  if (e.estado === 'sigue') { e.aviso = 0; if (dh < 7) e.caminar(g, por(d, -1), E.velocidad * g.ritmo, dt, 5); else if (dh > 22) e.caminar(g, d, E.velocidad * g.ritmo, dt, 5); else e.caminar(g, v3(d.z * e.lado, 0, -d.x * e.lado), E.velocidad * 0.6 * g.ritmo, dt, 4); if (e.enSuelo && e.t > E.espera && dh < E.alcance && g.turnoDeTiro()) e.pasa('prepara'); }
  else if (e.estado === 'prepara') { e.frena(dt, 9); e.aviso = Math.min(1, e.t / E.carga); if (e.t > E.carga) { const q = piso(g, mas(j.pos, j.vel, E.vuela * 0.55), 14); if (q) { g.zona({ c: q, r: E.radio, alto: 1.1, aviso: E.vuela, dura: E.dura, dano: E.dano, causa: 'tinta', cada: 0.7 }); g.ev('mortero', { p: mas(e.pos, v3(0, 1), 1.5), a: q, t: E.vuela, k: 'tinta' }); } e.pasa('recupera'); } }
  else { e.aviso = 0; e.frena(dt, 6); if (e.t > 0.5) e.pasa('sigue'); } e.cuerpo(g, dt);
};
/** Tinta suelta: chica, saltarina y de un golpe. */
const gota: Mente = (e, g, dt, d, dh) => {
  const E = N.gota, j = g.jugador; if (e.estado === 'aturdido') { e.frena(dt, 8); e.cuerpo(g, dt); return; }
  if (e.estado === 'salta') { if (!e.tiros && dist(e.centro, j.centro) < E.toca) { e.tiros = 1; if (g.clase.para(g, e)) { e.vel = mas(por(e.vel, -0.4), v3(0, 1), 3); e.aturdir(); return; } g.herir(E.dano, e.centro, 'gota'); } e.cuerpo(g, dt); return; }
  e.girar(d, 10, dt); e.frena(dt, 10); e.aviso = dh < 7 ? Math.min(1, e.t / E.espera) : 0;
  if (e.enSuelo && e.t > E.espera / g.ritmo + (e.id % 4) * 0.08) { const u = unidadH(d), l = Math.min(dh, E.brinco), q = piso(g, v3(e.pos.x + u.x * l, e.pos.y + 1, e.pos.z + u.z * l), 6); e.tiros = 0; e.t = 0; if (d.y > 1.5 && dh < 9 && suelo(g, e.tramo, j.pos)) e.saltarA(j.pos, 12); else if (q && !arriesga(g, e.tramo, q, e.radio)) e.saltarA(q, 12); else brincar(g, e, 12, 0.5); } e.cuerpo(g, dt);
};
/** Se corta y vuelve en otro lado: primero deja la nieve donde va a aparecer, después aparece y dispara. */
const estatica: Mente = (e, g, dt, d) => {
  const E = N.estatica, j = g.jugador; e.yaw = Math.atan2(d.x, d.z); if (e.estado === 'aturdido') { e.aviso = 0; e.volar(g, mas(e.pos, v3(0, -1), 3), 3, dt); return; }
  if (e.estado === 'sigue') {
    e.aviso = 0; e.volar(g, v3(e.pos.x, j.pos.y + 1.6 + Math.sin(g.t * 1.7 + e.id) * 0.4, e.pos.z), 2.5, dt); const harta = e.golpeado < 0.1 && e.firme <= 0;
    if (harta || (e.t > E.espera && largo(d) < 46 && g.turnoDeTiro())) { const u = unidadH(largoH(j.vel) > 4 ? j.vel : d), a = Math.atan2(u.x, u.z); for (const [k, l] of [[0.5, 9], [-0.5, 9], [1.2, 8], [-1.2, 8], [2.6, 8], [0, 6]]) { const b = a + k * e.lado, p = v3(j.pos.x + Math.sin(b) * l, j.pos.y + 1.5, j.pos.z + Math.cos(b) * l); if (!g.mundo.libre(j.centro, v3(p.x, p.y + 0.8, p.z)) || !piso(g, p, 14)) continue; e.blanco = p; e.lado = -e.lado; e.firme = E.harta; e.pasa('salta'); g.ev('parpadea', { p: v3(p.x, p.y + 0.8, p.z), t: E.corte }); return; } e.t = E.espera * 0.5; }
  } else if (e.estado === 'salta') { e.vel = v3(); if (e.t > E.corte) { e.pos = copia(e.blanco); e.pasa('prepara'); } }
  else if (e.estado === 'prepara') { e.volar(g, e.pos, 1, dt); e.aviso = Math.min(1, e.t / E.carga); if (e.t > E.carga) { const o = e.centro, u = unidad(resta(mas(j.centro, j.vel, Math.min(0.5, dist(o, j.centro) / E.bola) * 0.5), o)), a = Math.atan2(u.x, u.z), c = Math.hypot(u.x, u.z); for (const k of [-0.2, 0, 0.2]) { const w = v3(Math.sin(a + k) * c, u.y, Math.cos(a + k) * c); g.disparar({ pos: mas(o, w, 0.9), vel: por(w, E.bola), de: 'enemigo', dano: E.dano, r: 0.8 }); } e.pasa('sigue'); } }
  else e.pasa('sigue');
};
/** Camina con el incensario girando alrededor y deja humo por donde pasa. Encima de su cabeza no hay nada. */
const sahumador: Mente = (e, g, dt, d, dh) => {
  const E = N.sahumador, j = g.jugador; if (e.estado === 'aturdido') { e.frena(dt, 8); e.cuerpo(g, dt); return; }
  e.aviso = 0; const cerca = dh < 13 && Math.abs(d.y) < 6; if (e.estado === 'recupera') { e.frena(dt, 6); e.abierto = Math.max(e.abierto, 0.05); if (e.t > E.cansa) e.pasa('sigue'); e.cuerpo(g, dt); return; }
  if (e.estado === 'sigue') { e.girar(d, 3, dt); e.caminar(g, d, E.velocidad * g.ritmo, dt, 5); if (cerca && e.enSuelo) e.pasa('prepara'); }
  else if (e.estado === 'prepara') { e.frena(dt, 6); e.aviso = Math.min(1, e.t / E.carga); e.arriba = (e.arriba + E.gira * 0.4 * e.aviso * dt) % (Math.PI * 2); if (e.t > E.carga) { e.tiros = 0; e.quema = 0; e.pasa('golpe'); } }
  else {
    e.girar(d, 2, dt); e.caminar(g, d, E.velocidad * 1.35 * g.ritmo, dt, 4); e.arriba = (e.arriba + E.gira * dt) % (Math.PI * 2); const p = brasero(e), o = v3(e.pos.x, p.y, e.pos.z);
    if (e.quema <= 0 && aSegmento(j.centro, o, p).d < E.toca && j.pos.y < p.y + 0.45 && j.pos.y + j.alto > p.y - 0.45) { e.quema = 0.7; if (g.clase.para(g, e)) { e.aturdir(); return; } g.herir(E.dano, p, 'sahumador'); }
    if (e.t > e.tiros * E.cada + 0.4) { e.tiros++; const q = piso(g, e.pos, 3); if (q) g.zona({ c: q, r: E.radio, alto: 1.7, aviso: 0.6, dura: E.humo, dano: E.danoHumo, causa: 'humo', cada: 0.7 }); } if (e.t > E.dura) e.pasa('recupera');
  } e.cuerpo(g, dt);
};
/** Dónde está la brasa del incensario: la misma cuenta que usa el dibujo. */
export const brasero = (e: { pos: V3; arriba: number }): V3 => v3(e.pos.x + Math.sin(e.arriba) * N.sahumador.cadena, e.pos.y + 1.05, e.pos.z + Math.cos(e.arriba) * N.sahumador.cadena);
/** Repite tu camino con un rato de atraso. Mientras te movés no te alcanza nunca. */
const rezagado: Mente = (e, g, dt, d) => {
  const E = N.rezagado, j = g.jugador, H = e.huellas; if (e.estado === 'aturdido') { e.aviso = 0; H.length = 0; e.arriba = 0; e.volar(g, mas(e.pos, v3(0, -1), 1), 2, dt); return; }
  if (e.estado === 'recupera') { e.aviso = 0; H.length = 0; e.arriba = 0; e.vel = por(e.vel, Math.max(0, 1 - 5 * dt)); e.abierto = Math.max(e.abierto, 0.05); if (e.t > E.cansa) e.pasa('sigue'); return; }
  H.push(copia(j.pos)); if (H.length > Math.round(E.atraso * 120)) H.shift(); const q = H[0], u = resta(q, e.pos), l = largo(u);
  if (!e.arriba) { e.yaw = Math.atan2(u.x, u.z); const v = Math.min(E.alcanza * g.ritmo, l / Math.max(dt, 1e-4)); e.vel = por(u, v / Math.max(l, 0.01)); e.pos = mas(e.pos, e.vel, dt); if (l < 0.4 && e.t > E.atraso) { e.arriba = 1; g.ev('desvelo', { p: e.centro }); } } // busca la punta del rastro
  else { e.vel = por(u, Math.min(1 / Math.max(dt, 1e-4), 40 / Math.max(l, 0.01))); if (l > 0.02) e.yaw = Math.atan2(u.x, u.z); e.pos = mas(e.pos, e.vel, dt); }
  const c = dist(e.centro, j.centro); e.aviso = e.arriba ? lim(1 - (c - 1.4) / 5, 0, 1) : 0; e.enSuelo = j.enSuelo;
  if (e.arriba && c < E.toca) { if (g.clase.para(g, e)) { e.aturdir(); return; } g.herir(E.dano, e.centro, 'rezagado'); e.vel = por(unidad(d), -5); e.pasa('recupera'); }
};
/** Suelta esporas a su alrededor. Si le caés en el sombrero te tira para arriba, y a ella le duele. */
const seta: Mente = (e, g, dt, d, dh) => {
  const E = N.seta, j = g.jugador; e.quema -= 0;
  if (j.vel.y < -1.5 && dh < e.radio + 0.75 && Math.abs(j.pos.y - (e.pos.y + e.alto)) < 0.7 && e.firme <= 0) { e.firme = 0.35; j.lanzar(v3(j.vel.x * 1.1, E.bota, j.vel.z * 1.1)); j.recargarAire(); g.ev('rebota-seta', { p: v3(e.pos.x, e.pos.y + e.alto, e.pos.z), id: e.id }); g.golpear(e, E.pisada, 'rebote', v3(0, -1, 0)); if (e.vida <= 0) return; e.arriba = 1; }
  e.arriba = Math.max(0, e.arriba - dt * 2.4); if (e.estado === 'aturdido') { e.frena(dt, 8); e.cuerpo(g, dt); return; }
  if (e.estado === 'sigue') { e.aviso = 0; e.girar(d, 3, dt); if (dh > 6) e.caminar(g, d, E.velocidad * g.ritmo, dt, 4); else e.frena(dt, 5); if (e.enSuelo && e.t > E.espera && dh < 13) { const q = piso(g, e.pos, 3); if (q) { e.pasa('prepara'); g.zona({ c: q, r: E.radio, alto: 2.3, aviso: E.carga, dura: E.dura, dano: E.dano, causa: 'esporas', cada: 0.6 }); } } }
  else { e.frena(dt, 9); e.aviso = Math.min(1, e.t / E.carga); if (e.t > E.carga + 0.25) e.pasa('sigue'); } e.cuerpo(g, dt);
};
/** Muñeco de articulaciones. La primera vez que cae se desarma, y si nadie termina el trabajo se vuelve a armar. */
const armazon: Mente = (e, g, dt, d, dh) => {
  const E = N.armazon; if (e.arriba === 1) { e.aviso = 0; e.frena(dt, 9); e.abierto = Math.max(e.abierto, 0.05); if (e.t > E.arma) { e.arriba = 2; e.vida = Math.max(e.vida, e.vidaMax * E.vuelve); e.pasa('recupera'); g.ev('arma', { p: e.centro, id: e.id }); } e.cuerpo(g, dt); return; }
  if (e.estado === 'aturdido') { e.aviso = 0; e.frena(dt, 8); e.cuerpo(g, dt); return; }
  if (e.estado === 'sigue') { e.aviso = 0; e.girar(d, 8, dt); if (dh < E.alcance && Math.abs(d.y) < 1.8 && g.turnoDeCuerpo()) { e.pasa('prepara'); e.tiros = 0; } else { const camina = e.caminar(g, d, E.velocidad * lim(dh / 3, 0.4, 1) * g.ritmo, dt, 7); if (e.enSuelo && e.tSalto <= 0 && (d.y > 1.8 || !camina) && (dh < 15 || !camina)) { e.tSalto = 0.7; brincar(g, e, 12, 2.4); } } }
  else if (e.estado === 'prepara') { e.frena(dt, 9); e.girar(d, 5, dt); const T = E.carga * (e.tiros ? 0.55 : 1); e.aviso = Math.min(1, e.t / T); if (e.t > T) { const f = e.frente; e.vel.x = f.x * E.salta; e.vel.z = f.z * E.salta; e.quema = 0; e.pasa('golpe'); g.ev('tajo-enemigo', { p: e.centro }); } }
  else if (e.estado === 'golpe') { if (e.quema <= 0 && dh < E.alcance + 0.2 && Math.abs(d.y) < 1.8) { e.quema = 9; if (g.clase.para(g, e)) { e.vel = por(e.frente, -8); e.aturdir(); return; } g.herir(E.dano, e.centro, 'armazon'); } if (e.t > 0.2) { e.aviso = 0; if (++e.tiros < E.golpes) e.pasa('prepara'); else e.pasa('recupera'); } }
  else if (e.estado === 'recupera') { e.aviso = 0; e.frena(dt, 7); if (e.t > E.cansa) e.pasa('sigue'); } e.cuerpo(g, dt);
};
/** ¿Se desarma en vez de morir? Una vez por muñeco, y nunca si lo remataron de una patada, una explosión o a la fuerza. */
export function desarma(g: Partida, e: Enemigo, tipo: string): boolean {
  if (e.k !== 'armazon' || e.arriba || tipo === 'patada' || tipo === 'explosion' || tipo === 'ejecuta' || tipo === 'peligro' || e.vida < -1e5) return false;
  e.vida = e.vidaMax * N.armazon.queda; e.arriba = 1; e.aviso = 0; e.lanzado = 0; e.rendido = 0; e.rindio = true; e.vel = v3(0, 3); e.pasa('recupera'); g.ev('desarma', { p: e.centro, id: e.id }); return true;
}
/** Lo que queda de un tintero: tres gotas que saltan para distintos lados. */
export function gotear(g: Partida, e: Enemigo): void { for (let i = 0; i < N.tintero.gotas; i++) { const a = e.yaw + (i * 2 * Math.PI) / N.tintero.gotas, u = v3(Math.sin(a), 0, Math.cos(a)), o = g.nacer('gota', mas(e.pos, u, g.mundo.libre(e.centro, mas(e.centro, u, 1.1)) ? 0.7 : 0), e.tramo); o.estado = 'salta'; o.cae = 0; o.t = 0; o.vel = v3(u.x * 5, 8, u.z * 5); } }
export const FORANEOS: Partial<Record<Clave, Mente>> = { alfil, tintero, gota, estatica, sahumador, rezagado, seta, armazon };
