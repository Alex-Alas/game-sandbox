// Medidor: cuántos enemigos se matan solos en cada sala. Quien juega se pasea por el camino sin pegar.
// node tests/piloto-caidas.mjs [sala…]   (PARTE=0/4 corre un cuarto)
import { suelto } from '../src/sim/castillo.ts'; import { Partida } from '../src/sim/partida.ts'; import { TODOS } from '../src/sim/tramos.ts'; import { quieto } from '../src/sim/jugador.ts';
const DT = 1 / 120;
/** Devuelve { nacen, caen, por } de una sala: los que aparecieron y los que mató el lugar. */
export function mide(id, semilla = 1, segundos = 24) {
  const g = new Partida({ semilla, clase: 'cazador', castillo: suelto(id), paseo: true }); g.conReloj = false; const i = g.castillo.tramos.findIndex((t) => t.id === id || t.id.startsWith(`${id}/`)), tr = i < 0 ? 0 : i, pts = g.lev.rutas[tr][0].map((h) => h.p); const r = { nacen: 0, caen: 0, por: {}, pronto: 0 }, nac = new Map();
  for (let k = 0; k < segundos / DT; k++) {
    if (k % 480 === 0) { const n = k / 480, a = pts[Math.min(pts.length - 1, 1 + (n * 2) % Math.max(1, pts.length - 1))]; g.jugador.lanzar({ x: 0, y: 0, z: 0 }); g.jugador.pos = { x: a.x, y: a.y + 0.05, z: a.z }; }
    if (g.oferta) g.elegir(0); const q = pts[Math.floor(k / 60) % pts.length], o = g.jugador.pos; g.tick({ ...quieto(), yaw: Math.atan2(q.x - o.x, q.z - o.z), pitch: 0 });
    for (const s of g.vaciar()) { if (s.t === 'aparece' && s.d.id && g.rivales.some((e) => e.id === s.d.id)) { r.nacen++; nac.set(s.d.id, g.t); } if (s.t === 'muerte' && nac.has(s.d.id)) { r.caen++; r.por[s.d.k] = (r.por[s.d.k] ?? 0) + 1; if (g.t - nac.get(s.d.id) < 6) r.pronto++; } }
  } return r;
}
if (process.argv[1]?.endsWith('piloto-caidas.mjs')) {
  const [p, de] = (process.env.PARTE ?? '0/1').split('/').map(Number), ids = process.argv.length > 2 ? process.argv.slice(2) : [...new Set(TODOS.map((t) => t.id ?? t))].filter((x) => !/\/l$|^sello|^arena|^cima/.test(x)).filter((_, i) => i % de === p); let N = 0, C = 0;
  for (const id of ids) { let n = 0, c = 0, pr = 0; const por = {}; for (const s of [1]) { try { const r = mide(id, s); n += r.nacen; c += r.caen; pr += r.pronto; for (const k in r.por) por[k] = (por[k] ?? 0) + r.por[k]; } catch (e) { console.log(id, 'ERROR', e.message); } } N += n; C += c; if (c) console.log(`${id.padEnd(16)} ${c}/${n} ${Math.round(100 * c / Math.max(1, n))}% pronto ${pr} ${JSON.stringify(por)}`); } console.log('TOTAL', C, N);
}
