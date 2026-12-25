// Un piloto que pasa las salas selladas con el cuerpo que tienen todos: correr, saltar dos veces, correr por el muro, patearlo, el riel y el impulso.
import { suelto } from '../src/sim/castillo.ts'; import { quieto } from '../src/sim/jugador.ts'; import { DT, Partida } from '../src/sim/partida.ts'; import { entrar } from '../src/sim/sellos.ts'; import { v3 } from '../src/sim/vec.ts';
/** Una sala sellada recién abierta, desde un castillo de una sola sala. */
export const abre = (k, clase, conEnemigos = true) => { const g = new Partida({ semilla: 1, clase, castillo: suelto('raiz'), conEnemigos }); g.conReloj = false; g.enemigos = []; g.director.limpios.add(0); g.director.vistos.add(0); g.director.encuentro = null; for (let i = 0; i < 30; i++) g.tick(quieto()); const j = g.jugador; const s = { tramo: 0, p: v3(j.pos.x, j.pos.y, j.pos.z - 1), yaw: 0, k, usado: false, vuelta: false }; g.lev.sellos.push(s); entrar(g, s); g.vaciar(); return { g, s, q: g.prueba }; };
/** paso: [x, z a donde mira, condición(l) para pasar al siguiente, acciones al entrar] ; l = posición local y estado */
export function corre(k, clase, plan, ver = 0, t0 = 0) {
  const { g, q } = abre(k, clase), j = g.jugador, O = { x: q.ini.x, y: q.ini.y - 6, z: q.ini.z - 4 }; let n = 0, t = 0, tp = 0; const tiempos = []; const loc = () => ({ x: j.pos.x - O.x, y: j.pos.y - O.y, z: j.pos.z - O.z, vy: j.vel.y, v: j.rapidez, suelo: j.enSuelo, pared: !!j.pared, riel: !!j.riel, t: tp, g: g.t });
  for (let i = 0; i < t0 / DT; i++) g.tick(quieto()); const velas = q.velas; let ant = q.queda, m = 0;
  for (let i = 0; i < 120 * 40; i++) {
    const l = loc(); while (n < plan.length - 1 && plan[n][2](l, g)) { n++; tp = 0; l.t = 0; if (ver) console.log(`${t.toFixed(2)} → ${n} (${l.x.toFixed(1)}, ${l.y.toFixed(1)}, ${l.z.toFixed(1)}) v${l.v.toFixed(1)} vy${l.vy.toFixed(1)} ${l.suelo ? 'suelo' : ''}${l.pared ? 'pared' : ''}${l.riel ? 'riel' : ''} ag${j.aguante.toFixed(1)}`); }
    const p = plan[n], a = p[3] ?? {}, e = { ...quieto(), yaw: typeof p[1] === 'function' ? p[1](l) : Math.atan2(p[0] - l.x, p[1] - l.z), mz: p[4] ?? 1 }; for (const b in a) { const T = a[b]; e[b] = typeof T === 'function' ? T(l) : tp >= T && tp < T + 0.05; }
    g.tick(e); t += DT; tp += DT; for (const s of g.vaciar()) { if (s.t === 'sello-rombo') { tiempos.push(+(ant).toFixed(2)); if (ver) console.log(`   ◆${s.d.n} usó ${(q.rombos[s.d.n - 1].s - ant).toFixed(2)} s`); } if (s.t === 'sello-falla' || s.t === 'sello-abre' || s.t === 'herido') { if (ver || s.t === 'sello-falla') { const w = loc(); if (ver) console.log(s.t, s.d.causa ?? '', JSON.stringify(l)); } if (s.t !== 'herido') return { ok: s.t === 'sello-abre', n: q.n || tiempos.length, t, usa: tiempos.map((x, i) => +(q.rombos[i].s - x).toFixed(2)) }; } }
    ant = q.queda; if (g.oferta) break;
  } return { ok: false, n: tiempos.length, t, usa: [] };
}
const S = (l) => l.suelo && l.t > 0.12, dob = (l) => l.t > 0.12 && l.vy < 0.5 && !l.suelo && l.t < 1;
const dos = (a) => (l) => l.t < 0.05 || (l.t > a && l.t < a + 0.05);
export const AIRE = [
  [-4, 15.5, (l) => l.z > 7.7], [-4, 15.5, S, { salto: 0 }], [3.5, 23, (l) => l.z > 16.4], [3.5, 23, S, { salto: 0 }],
  [6, 25, (l) => l.x > 4.0 || l.t > 0.3], [17, 39, (l) => l.pared, { salto: dos(0.42) }], [12.5, 60, (l) => l.z > 38],
  [-6, 57, (l) => l.pared && l.t > 0.2, { salto: dos(0.55) }], [-0.8, 80, (l) => l.z > 53], [18, 74, (l) => l.pared && l.t > 0.2, { salto: dos(0.55) }], [12.5, 90, (l) => l.z > 69], [3, 79, S, { salto: dos(0.6) }], [1, 88, (l) => l.z > 80], [0, 96, () => false, { salto: dos(0.6), impulso: (l) => l.z > 83.6 && l.z < 85 }]];
const a = (x, k = 5) => (l) => Math.atan2(x - l.x, k);
const R = (l) => l.riel && l.t > 0.1;
export const RIEL = [
  [-1, 20, R, { salto: (l) => l.z > 6.6 && l.z < 7.4 }], [-5.5, 60, (l) => l.z > 28.5], [0, a(0.5), R, { salto: 0 }], [0.5, 80, (l) => l.z > 43.5], [0, a(6.8), R, { salto: 0 }], [1.5, 90, (l) => l.z > 66.5],
  [0, a(-1), R, { salto: 0 }], [0, a(-6), (l) => l.z > 108, { impulso: (l) => (l.z > 85.6 && l.z < 86.6) || (l.z > 100.4 && l.z < 101.6) }], [0, 118, () => false, { salto: 0 }]];
