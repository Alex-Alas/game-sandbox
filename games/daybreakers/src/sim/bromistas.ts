// Los que no vienen a lastimar sino a estorbar: cada uno deja un mal distinto (males.ts). Pegan poco y su golpe siempre se puede evitar o devolver.
// Calamar: ¿cuidás la vista? Semáforo: ¿lo devolvés a tiempo? Cerrojo: ¿lo ves venir? Farsante: ¿esperás el golpe de verdad?
import type { Enemigo } from './enemigos.ts';
import { aquejar } from './males.ts';
import type { Mente } from './mentes.ts';
import { N } from './numeros.ts';
import type { Partida } from './partida.ts';
import { aSegmento } from './peligros.ts';
import { brincar, suelo } from './pisada.ts';
import { copia, largo, lim, mas, por, resta, unidad, v3 } from './vec.ts';

/** Flota de costado y escupe a la cara. La tinta se devuelve como cualquier disparo. */
const calamar: Mente = (e, g, dt, d) => {
  const E = N.calamar, j = g.jugador; e.yaw = Math.atan2(d.x, d.z); if (e.estado === 'aturdido') { e.aviso = 0; e.volar(g, mas(e.pos, v3(0, -1), 3), 3, dt); return; }
  const a = g.t * 0.5 * e.lado + e.id * 1.7; e.volar(g, v3(j.pos.x + Math.sin(a) * E.lejos, j.pos.y + E.altura + Math.sin(g.t * 2 + e.id) * 0.7, j.pos.z + Math.cos(a) * E.lejos), e.estado === 'prepara' ? 2 : E.velocidad * g.ritmo, dt);
  if (e.estado === 'sigue') { e.aviso = 0; if (e.t > E.espera && largo(d) < 34 && g.mundo.libre(e.centro, j.centro) && g.turnoDeTiro()) e.pasa('prepara'); }
  else { e.aviso = Math.min(1, e.t / E.carga); if (e.t > E.carga) { const o = e.centro, u = unidad(resta(mas(j.centro, j.vel, 0.2), o)); g.disparar({ pos: mas(o, u, 0.9), vel: por(u, E.bola), de: 'enemigo', dano: E.dano, r: 1.2, mal: 'mancha' }); e.pasa('sigue'); } }
};
/** Un semáforo con patas. Su señal es ancha y lenta: a quien toca le cruza los controles. */
const semaforo: Mente = (e, g, dt, d, dh) => {
  const E = N.semaforo, j = g.jugador; if (e.estado === 'aturdido') { e.aviso = 0; e.frena(dt, 8); e.cuerpo(g, dt); return; } e.girar(d, 4, dt);
  if (e.estado === 'sigue') { e.aviso = 0; if (dh < 8) e.caminar(g, por(d, -1), E.velocidad * g.ritmo, dt, 5); else if (dh > 20) e.caminar(g, d, E.velocidad * g.ritmo, dt, 5); else e.frena(dt, 5); if (e.enSuelo && e.t > E.espera && dh < 30 && g.mundo.libre(e.centro, j.centro) && g.turnoDeTiro()) e.pasa('prepara'); }
  else { e.frena(dt, 9); e.aviso = Math.min(1, e.t / E.carga); if (e.t > E.carga) { const o = e.centro, u = unidad(resta(j.centro, o)); g.disparar({ pos: mas(o, u, 1), vel: por(u, E.bola), de: 'enemigo', dano: E.dano, r: 1.9, sigue: 0.9, mal: 'reves' }); e.pasa('sigue'); } } e.cuerpo(g, dt);
};
/** Un candado que embiste con el arco abierto. Si engancha, se cierra. */
const cerrojo: Mente = (e, g, dt, d, dh) => {
  const E = N.cerrojo, j = g.jugador; if (e.estado === 'aturdido' || e.estado === 'salta') { e.aviso = 0; if (e.estado === 'aturdido') e.frena(dt, 8); e.cuerpo(g, dt); return; }
  if (e.estado === 'sigue') { e.aviso = 0; e.girar(d, 7, dt); const va = dh > 7 ? e.caminar(g, d, E.velocidad * g.ritmo, dt, 7) : (e.frena(dt, 6), true); if (!va && e.enSuelo && e.tSalto <= 0) { e.tSalto = 1; brincar(g, e, 12); } if (e.enSuelo && e.t > E.espera && dh < 13 && Math.abs(d.y) < 2 && g.turnoDeCuerpo()) { e.pasa('prepara'); e.tiros = 0; } }
  else if (e.estado === 'prepara') { e.frena(dt, 10); if (e.t < E.carga * 0.7) e.girar(d, 9, dt); e.aviso = Math.min(1, e.t / E.carga); if (e.t > E.carga) { e.pasa('golpe'); g.ev('tajo-enemigo', { p: e.centro }); } }
  else if (e.estado === 'golpe') { const f = e.frente, a = copia(e.centro); e.aviso = 1; if (suelo(g, e.tramo, mas(e.pos, f, 1.2))) { e.vel.x = f.x * E.embiste; e.vel.z = f.z * E.embiste; } else e.frena(dt, 20); e.cuerpo(g, dt); if (!e.tiros && aSegmento(j.centro, a, e.centro).d < 1.6) { e.tiros = 1; if (g.clase.para(g, e)) { e.vel = por(f, -9); e.aturdir(); return; } g.herir(E.dano, a, 'cerrojo'); } if (e.t > E.dura) e.pasa('recupera'); return; }
  else { e.aviso = 0; e.frena(dt, 7); e.abierto = Math.max(e.abierto, 0.05); if (e.t > E.cansa) e.pasa('sigue'); } e.cuerpo(g, dt);
};
/** Esgrima de mentira: levanta el arma, la baja y recién entonces pega. Quien reacciona al amague queda pasmado. */
const farsante: Mente = (e, g, dt, d, dh) => {
  const E = N.farsante; if (e.estado === 'aturdido' || e.estado === 'salta') { e.aviso = e.amaga = 0; if (e.estado === 'aturdido') e.frena(dt, 8); e.cuerpo(g, dt); return; }
  if (e.estado === 'sigue') { e.aviso = e.amaga = 0; e.girar(d, 10, dt); if (dh < E.alcance && Math.abs(d.y) < 1.7 && g.turnoDeCuerpo()) { e.pasa('prepara'); e.tiros = 0; e.arriba = e.id % 3 === 2 ? 0 : 1; } else if (!e.caminar(g, d, E.velocidad * lim(dh / 3, 0.4, 1) * g.ritmo, dt, 8) && e.enSuelo && e.tSalto <= 0) { e.tSalto = 1; brincar(g, e, 12); } }
  else if (e.estado === 'prepara') { // `arriba`: 1 todavía miente, 0 va en serio
    e.frena(dt, 10); e.girar(d, 7, dt); if (e.arriba) { e.amaga = 1; e.aviso = Math.min(0.9, e.t / E.miente); morder(e, g, dh); if (e.t > E.miente) { e.arriba = 0; e.t = 0; e.aviso = 0; g.ev('amague', { p: e.centro, id: e.id }); } }
    else { e.amaga = 0; e.aviso = lim((e.t - 0.12) / E.carga, 0, 1); if (e.t > E.carga + 0.12) { const f = e.frente; if (e.enSuelo) { e.vel.x = f.x * E.embiste; e.vel.z = f.z * E.embiste; } e.pasa('golpe'); g.ev('tajo-enemigo', { p: e.centro }); } } }
  else if (e.estado === 'golpe') { if (!e.tiros && dh < E.alcance + 0.3 && Math.abs(d.y) < 1.7) { e.tiros = 1; if (g.clase.para(g, e)) { e.vel = por(e.frente, -8); e.aturdir(); return; } g.herir(E.dano, e.centro, 'farsante'); } if (e.t > 0.18) { e.aviso = 0; e.pasa('recupera'); } }
  else { e.frena(dt, 7); e.abierto = Math.max(e.abierto, 0.05); if (e.t > E.cansa) e.pasa('sigue'); } e.cuerpo(g, dt);
};
/** Si durante el amague quien juega tiró su desvío o su patada, mordió el anzuelo. La escopeta no cuenta: tirarle a alguien es pelear, no desviar. */
export function morder(e: Enemigo, g: Partida, dh: number): void {
  if (g.ajeno || dh > N.farsante.alcance + 1.6 || g.reflejo > e.t || g.reflejo > 0.12) return; g.reflejo = 9; e.arriba = 0; e.t = 0; e.amaga = 0; aquejar(g, 'pasmo'); g.ev('cebo', { p: e.centro });
}
export const BROMISTAS = { calamar, semaforo, cerrojo, farsante };
