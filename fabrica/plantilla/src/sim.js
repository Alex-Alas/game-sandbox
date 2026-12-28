// Reglas de __NOMBRE__. Puro: sin DOM ni Three, a paso fijo, y todo lo que se ve u oye sale como suceso en s.ev.
import { azar } from '../../../fabrica/kit/azar.js';
import { VARIANTES } from '../../../fabrica/kit/variantes.js';
import { ZONAS, escenaDe } from '../../../fabrica/escenas/zonas.js';

export const ESTILO = '__ESTILO__', ESCENA = escenaDe(VARIANTES[ESTILO]), ZONA = ZONAS[ESCENA];
export const N = { vida: 4, correr: 5, dash: { t: .2, v: 13, cd: .7 }, tajo: { golpe: .1, fin: .3, alcance: 2.1 }, chica: { vida: 3, correr: 2.4, aviso: .6, vuelo: .3, trabada: .8, radio: 1.15 }, tandas: [2, 3, 4] };

const lejos = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), hacia = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const dentro = (q) => { q.x = Math.max(ZONA[0], Math.min(ZONA[2], q.x)); q.z = Math.max(ZONA[1], Math.min(ZONA[3], q.z)); };
const pasa = (q, est) => { q.est = est; q.c = 0; q.hecho = false; };

export function nueva(seed = 1) {
  const [x0, z0, x1, z1] = ZONA;
  return { t: 0, seed, fase: 'juego', tanda: -1, cid: 0, en: [], ev: [], p: { x: (x0 + x1) / 2, z: (z0 + z1) / 2 + .3, giro: .6, est: 'libre', c: 0, vida: N.vida, corre: false, cd: 0, inv: 0, hecho: false } };
}

function tanda(s) {
  s.tanda++; if (s.tanda >= N.tandas.length) { s.fase = 'gano'; s.ev.push({ k: 'gano' }); return; }
  const g = azar(s.seed * 31 + s.tanda), [x0, z0, x1, z1] = ZONA;
  for (let i = 0; i < N.tandas[s.tanda]; i++) s.en.push({ id: ++s.cid, x: x0 + g() * (x1 - x0), z: i % 2 ? z0 : z1, giro: 0, est: 'nace', c: -i * .35, vida: N.chica.vida, hecho: false, espera: .4 + g() * .8, bx: 0, bz: 0 });
  s.ev.push({ k: 'tanda', n: s.tanda });
}

function hiere(s, e) {
  const p = s.p; if (p.inv > 0 || p.est === 'dash') return;
  p.vida--; p.inv = 1; pasa(p, 'duele'); p.giro = hacia(p, e); s.ev.push({ k: 'duele', x: p.x, z: p.z });
  if (p.vida <= 0) { s.fase = 'perdio'; pasa(p, 'cae'); s.ev.push({ k: 'perdio' }); }
}

function jugador(s, dt, e) {
  const p = s.p, l = Math.hypot(e.x || 0, e.z || 0); p.c += dt; p.cd -= dt; p.inv -= dt; p.corre = false;
  if (e.dash && p.cd <= 0 && p.est !== 'duele') { if (l > .2) p.giro = Math.atan2(e.x, e.z); pasa(p, 'dash'); p.cd = N.dash.cd; s.ev.push({ k: 'dash', x: p.x, z: p.z, giro: p.giro }); }
  else if (e.tajo && p.est === 'libre') { const b = s.en.filter(q => lejos(p, q) < 3).sort((a, c) => lejos(p, a) - lejos(p, c))[0]; if (b) p.giro = hacia(p, b); else if (l > .2) p.giro = Math.atan2(e.x, e.z); pasa(p, 'tajo'); }
  const va = (v) => { p.x += Math.sin(p.giro) * v * dt; p.z += Math.cos(p.giro) * v * dt; };
  if (p.est === 'dash') { va(N.dash.v); if (p.c > N.dash.t) pasa(p, 'libre'); }
  else if (p.est === 'duele') { va(-3); if (p.c > .3) pasa(p, 'libre'); }
  else if (p.est === 'tajo') {
    if (p.c < N.tajo.golpe) va(5);
    if (!p.hecho && p.c >= N.tajo.golpe) { p.hecho = true; s.ev.push({ k: 'tajo', x: p.x, z: p.z, giro: p.giro }); for (const q of s.en) if (lejos(p, q) < N.tajo.alcance && Math.cos(hacia(p, q) - p.giro) > .1 && q.est !== 'salta') { q.vida--; q.x += Math.sin(p.giro) * .3; q.z += Math.cos(p.giro) * .3; if (q.est === 'acecho') pasa(q, 'golpe'); s.ev.push({ k: q.vida > 0 ? 'pega' : 'muere', x: q.x, z: q.z }); } s.en = s.en.filter(q => q.vida > 0); }
    if (p.c > N.tajo.fin) pasa(p, 'libre');
  } else if (l > .15) { p.corre = true; p.giro = Math.atan2(e.x, e.z); va(N.correr * Math.min(1, l)); }
  dentro(p);
}

/** Una mano chica: se acerca, avisa dónde va a caer, salta y queda trabada un momento. Ese momento es el premio. */
function chica(s, q, dt) {
  const p = s.p, C = N.chica; q.c += dt;
  if (q.est === 'nace' || q.est === 'golpe') { if (q.c > .4) pasa(q, 'acecho'); }
  else if (q.est === 'acecho') { q.giro = hacia(q, p); if (lejos(q, p) > 1.6) { q.x += Math.sin(q.giro) * C.correr * dt; q.z += Math.cos(q.giro) * C.correr * dt; } if (q.c > q.espera && lejos(q, p) < 3.2 && s.en.filter(o => o.est === 'aviso' || o.est === 'salta').length < 2) { pasa(q, 'aviso'); q.bx = p.x; q.bz = p.z; q.ax = q.x; q.az = q.z; s.ev.push({ k: 'aviso', x: q.bx, z: q.bz, r: C.radio, T: C.aviso + C.vuelo }); } }
  else if (q.est === 'aviso') { if (q.c > C.aviso) pasa(q, 'salta'); }
  else if (q.est === 'salta') { const k = Math.min(1, q.c / C.vuelo); q.x = q.ax + (q.bx - q.ax) * k; q.z = q.az + (q.bz - q.az) * k; if (k >= 1) { pasa(q, 'trabada'); s.ev.push({ k: 'aplasta', x: q.x, z: q.z, r: C.radio }); if (lejos(q, p) < C.radio) hiere(s, q); } }
  else if (q.c > C.trabada) pasa(q, 'acecho');
  if (q.est === 'acecho') for (const o of s.en) if (o !== q) { const d = lejos(o, q); if (d < 1.1 && d > .01) { q.x += (q.x - o.x) / d * dt * 2; q.z += (q.z - o.z) / d * dt * 2; } }
  dentro(q);
}

export function paso(s, dt, e) {
  if (s.fase !== 'juego') { s.t += dt; s.p.c += dt; return; }
  s.t += dt; if (!s.en.length && s.t > .5) tanda(s); jugador(s, dt, e); for (const q of [...s.en]) if (s.fase === 'juego') chica(s, q, dt);
}

/** Juega solo. Sirve de prueba (la partida se puede ganar), de demo y para grabar. Con esquiva = false ignora los avisos. */
export function piloto(s, esquiva = true) {
  const p = s.p, riesgo = esquiva && s.en.find(q => (q.est === 'aviso' || q.est === 'salta') && Math.hypot(q.bx - p.x, q.bz - p.z) < N.chica.radio + .3);
  if (riesgo) { const cx = (ZONA[0] + ZONA[2]) / 2 - p.x, cz = (ZONA[1] + ZONA[3]) / 2 - p.z; let x = p.x - riesgo.bx + cx * .2, z = p.z - riesgo.bz + cz * .2; const l = Math.hypot(x, z) || 1; x /= l; z /= l; return { x, z, dash: riesgo.est === 'salta' && riesgo.c > .1 }; }
  const b = [...s.en].filter(q => q.est !== 'salta').sort((a, c) => (a.est !== 'trabada') - (c.est !== 'trabada') || lejos(p, a) - lejos(p, c))[0]; if (!b) return {};
  return lejos(p, b) > 1.6 ? { x: Math.sin(hacia(p, b)), z: Math.cos(hacia(p, b)) } : { tajo: true };
}
