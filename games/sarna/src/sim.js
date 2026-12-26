// Reglas de SARNA: LA PERRERA. Puro (corre en Node): paso(s, dt, entrada) y sucesos en s.ev. Metros; y hacia arriba.
import { poseEn } from '../../../fabrica/kit/actor.js';

export const SALA = { X: 18, Z: 14, alto: 1.5, terraza: { x: 10.5, z: 4 }, escalera: { x0: 7.3, x1: 10.5, z0: .7, z1: 3.3 }, puerta: { x: 14.6, z: .8 } };
// obstáculos: [x, z, radio] en el piso de abajo; los de la terraza llevan base 1
export const OBST = [[3.2, 10.9, .62], [13.4, 10.2, .62], [1.0, 3.05, .5], [1.0, 7.0, .5], [1.0, 10.95, .5], [12.1, .75, .55, 1], [17.1, .75, .55, 1]];
export const altura = (x, z) => { const { terraza: t, escalera: e } = SALA; if (x >= t.x && z <= t.z) return SALA.alto; if (x > e.x0 && x < e.x1 && z > e.z0 && z < e.z1) return Math.ceil((x - e.x0) / (e.x1 - e.x0) * 8) / 8 * SALA.alto; return 0; };

// Claves [pose, cuadros a 24/s]. Son las del taller, apretadas para que respondan jugando.
export const CLIPS = {
  sarna: { guardia: [[0, 9], [1, 7], [2, 2]], correr: [[3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [8, 2]], tajo: [[10, 3], [11, 3], [12, 1], [13, 5], [14, 1], [15, 1], [16, 5]], muerde: [[18, 3], [19, 2], [20, 5], [21, 3]], rasca: [[22, 2], [23, 2], [24, 2], [25, 2]], dash: [[5, 3], [3, 5]], duele: [[14, 2], [18, 6]], cae: [[18, 6], [16, 400]] },
  mano: { acecho: [[0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3]], ruge: [[6, 4], [7, 6], [8, 2], [9, 3], [10, 3], [9, 3], [10, 3], [9, 3], [10, 3]], aviso: [[11, 3], [12, 60]], aplasta: [[13, 100]], salto: [[7, 5], [8, 60]], golpe: [[16, 3], [17, 3]], trabada: [[17, 9]], muere: [[16, 10], [17, 6], [16, 400]] },
};
const largo = (k) => k.reduce((a, q) => a + q[1], 0) / 24;
export const VIDA = { sarna: 5, mano: 44 };

export function nueva(seed = 1) {
  return { t: 0, seed, rng: seed, ev: [], fase: 'juego', puerta: 0, listo: 0,
    p: { x: 6.2, z: 9.2, y: 0, vy: 0, giro: 2.4, vida: VIDA.sarna, est: 'libre', c: 0, dash: 0, inv: 0, quieto: 0, hecho: 0, pend: null, pendT: 0, clip: 'guardia' },
    m: { x: 10.4, z: 6.6, y: 13, giro: -.8, vida: VIDA.mano, est: 'llega', c: 0, clip: 'salto', et: 1, fl: 0, sig: 0, ox: 10.4, oz: 6.6, dx: 10.4, dz: 6.6, hecho: 0 },
    jar: [[1.6, 12.7], [2.3, 13.1], [1.4, 1.3], [2.2, 1.0], [6.6, .8], [16.9, 6.1], [17.0, 7.0], [16.2, 3.2, 1], [11.2, 3.3, 1], [16.7, 9.0]].map(([x, z, b], i) => ({ x, z, y: b ? SALA.alto : 0, v: 1, hueso: i % 4 === 1 || i === 7 })), hue: [], ondas: [] };
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ang = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), gira = (a, b, k) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + Math.max(-k, Math.min(k, d)); };
const afuera = (x, z, r) => x < r + .15 || z < r + .15 || x > SALA.X - r || z > SALA.Z - r || x + z > 27.6 - r;

function mueve(o, dx, dz, r, sube = .34) { // eje por eje: se resbala por las paredes
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .15)); let libre = true; const base = o.y > SALA.alto - .3;
  const ok = (x, z) => { if (afuera(x, z, r)) return false; if (altura(x, z) - o.y > sube) return false; for (const q of OBST) if (!!q[3] === base && Math.hypot(x - q[0], z - q[1]) < r + q[2] && Math.hypot(x - q[0], z - q[1]) < Math.hypot(o.x - q[0], o.z - q[1])) return false; return true; };
  for (let i = 0; i < n; i++) { if (ok(o.x + dx / n, o.z)) o.x += dx / n; else libre = false; if (ok(o.x, o.z + dz / n)) o.z += dz / n; else libre = false; const h = altura(o.x, o.z); if (o.vy !== undefined && h > o.y && h - o.y <= sube) o.y = h; }
  return libre;
}
export function posible(x, z, r) { x = Math.max(r + .3, Math.min(SALA.X - r - .1, x)); z = Math.max(r + .3, Math.min(SALA.Z - r - .1, z)); const e = x + z - (27.4 - r); if (e > 0) { x -= e / 2; z -= e / 2; } if (altura(x, z) > 0) { if (x > 9.6) { x = Math.max(12, Math.min(16.4, x)); z = 2.2; } else z = 5.2; } else if (x > 9 && z < 5.6) z = 5.6; return [x, z]; }

const fuerza = (m) => m.vida > VIDA.mano * .66 ? 0 : m.vida > VIDA.mano * .33 ? 1 : 2;
function duele(s, x, z, n = 1) { const p = s.p; if (p.inv > 0 || p.vida <= 0 || s.fase !== 'juego') return false; p.vida -= n; p.inv = 1.1; const a = Math.atan2(p.x - x, p.z - z); p.kx = Math.sin(a) * 8; p.kz = Math.cos(a) * 8; p.est = p.vida <= 0 ? 'cae' : 'duele'; p.c = 0; s.ev.push({ k: 'duele', x: p.x, y: p.y, z: p.z, fin: p.vida <= 0 }); if (p.vida <= 0) { s.fase = 'perdio'; s.listo = 0; } return true; }
function pega(s, n, tipo) { const m = s.m; if (m.vida <= 0 || m.y > 2.2 + s.p.y) return; const tr = m.est === 'trabada'; if (tr && tipo === 'muerde') n = 4; const f0 = fuerza(m); m.vida = Math.max(0, m.vida - n); m.fl = .12; s.ev.push({ k: 'pega', tipo, n, x: (m.x * 1.6 + s.p.x) / 2.6, y: m.y + 1.3, z: (m.z * 1.6 + s.p.z) / 2.6, tr });
  if (m.vida <= 0) { m.est = 'muere'; m.c = 0; s.fase = 'abierta'; s.ondas = []; s.ev.push({ k: 'muere', x: m.x, y: m.y, z: m.z }, { k: 'puerta' }); }
  else if (fuerza(m) !== f0) { m.est = 'ruge'; m.c = 0; m.hecho = 0; s.ev.push({ k: 'fase', n: fuerza(m) }); }
  else if (tr && tipo === 'muerde') { m.est = 'golpe'; m.c = 0; } }
function rompe(s, x, z, y, r) { for (const j of s.jar) if (j.v && Math.hypot(j.x - x, j.z - z) < r + .3 && Math.abs(j.y - y) < 1) { j.v = 0; s.ev.push({ k: 'rompe', x: j.x, y: j.y, z: j.z }); if (j.hueso) s.hue.push({ x: j.x, y: j.y, z: j.z, t: 0 }); } }

/** e = { x, z (dirección en el mundo, largo ≤ 1), tajo, muerde, dash } — los botones valen el cuadro en que se aprietan */
export function paso(s, dt, e) {
  s.t += dt; const p = s.p, m = s.m; let mx = e.x || 0, mz = e.z || 0; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  // --- SARNA
  p.c += dt; p.inv = Math.max(0, p.inv - dt); p.dash = Math.max(0, p.dash - dt); p.pendT -= dt;
  for (const k of ['tajo', 'muerde', 'dash']) if (e[k]) { p.pend = k; p.pendT = .22; } // memoria corta: apretar un pelín antes también vale
  if (p.pendT <= 0) p.pend = null;
  const corta = p.est === 'libre' || (p.est === 'tajo' && p.c > .42) || (p.est === 'muerde' && p.c > .36);
  if (p.pend && corta && s.fase !== 'perdio' && s.fase !== 'gano') { const k = p.pend; if (k !== 'dash' || p.dash <= 0) {
    p.pend = null; p.est = k; p.c = 0; p.hecho = 0; p.quieto = 0; if (l > .2) p.giro = Math.atan2(mx, mz);
    if (k !== 'dash' && m.vida > 0 && dist(p, m) < 5 && (l < .2 || Math.abs(Math.atan2(Math.sin(ang(p, m) - p.giro), Math.cos(ang(p, m) - p.giro))) < 1.2)) p.giro = ang(p, m);
    if (k === 'dash') { p.dash = .55; p.inv = Math.max(p.inv, .26); } s.ev.push({ k: k === 'dash' ? 'dash' : 'corta', x: p.x, y: p.y, z: p.z, giro: p.giro }); } }
  let v = 0, vx = 0, vz = 0;
  if (p.est === 'libre') { v = 5.4; vx = mx * v; vz = mz * v; if (l > .15) { p.giro = gira(p.giro, Math.atan2(mx, mz), dt * 16); p.quieto = 0; p.clip = 'correr'; } else { p.quieto += dt; p.clip = p.quieto > 6 ? 'rasca' : 'guardia'; } }
  else if (p.est === 'dash') { p.clip = 'dash'; const q = p.c < .24 ? 13 : 4; vx = Math.sin(p.giro) * q; vz = Math.cos(p.giro) * q; if (p.c > .32) p.est = 'libre'; }
  else if (p.est === 'tajo') { p.clip = 'tajo'; const q = p.c > .10 && p.c < .30 && !(m.vida > 0 && dist(p, m) < 2) ? 10 : 0; vx = Math.sin(p.giro) * q; vz = Math.cos(p.giro) * q; if (p.c > .27 && !p.hecho) { p.hecho = 1; const x = p.x + Math.sin(p.giro) * 1.25, z = p.z + Math.cos(p.giro) * 1.25; s.ev.push({ k: 'tajo', x, y: p.y, z, giro: p.giro }); if (Math.hypot(x - m.x, z - m.z) < 2.5) pega(s, 2, 'tajo'); rompe(s, x, z, p.y, 1.35); } if (p.c > largo(CLIPS.sarna.tajo)) p.est = 'libre'; }
  else if (p.est === 'muerde') { p.clip = 'muerde'; const q = p.c > .10 && p.c < .24 && !(m.vida > 0 && dist(p, m) < 1.95) ? 9 : 0; vx = Math.sin(p.giro) * q; vz = Math.cos(p.giro) * q; if (p.c > .21 && !p.hecho) { p.hecho = 1; const x = p.x + Math.sin(p.giro) * .9, z = p.z + Math.cos(p.giro) * .9; s.ev.push({ k: 'muerde', x, y: p.y, z }); if (Math.hypot(x - m.x, z - m.z) < 2.1) pega(s, 1, 'muerde'); rompe(s, x, z, p.y, .9); } if (p.c > largo(CLIPS.sarna.muerde)) p.est = 'libre'; }
  else if (p.est === 'duele') { p.clip = 'duele'; const k = Math.max(0, 1 - p.c * 4); vx = p.kx * k; vz = p.kz * k; if (p.c > .33) p.est = 'libre'; }
  else p.clip = 'cae';
  if (s.fase === 'gano') vx = vz = 0;
  mueve(p, vx * dt, vz * dt, .38); const h = altura(p.x, p.z); if (p.y > h + .02) { p.vy -= 26 * dt; p.y = Math.max(h, p.y + p.vy * dt); if (p.y === h) { p.vy = 0; s.ev.push({ k: 'pisa', x: p.x, y: h, z: p.z }); } } else { p.y = h; p.vy = 0; }
  for (const q of s.hue) { q.t += dt; if (q.t > .35 && Math.hypot(q.x - p.x, q.z - p.z) < .9 && p.vida > 0) { q.ya = 1; p.vida = Math.min(VIDA.sarna, p.vida + 1); s.ev.push({ k: 'hueso', x: p.x, y: p.y, z: p.z }); } } s.hue = s.hue.filter(q => !q.ya);
  // --- LA MANO: acecha → avisa → aplasta → queda trabada (ahí la mordida vale 4). Lejos o en alto, salta.
  m.c += dt; m.fl = Math.max(0, m.fl - dt); const f = fuerza(m), d = dist(p, m), R = 1.35, prisa = 1 + f * .22, va = (q) => { m.est = q; m.c = 0; m.hecho = 0; };
  const cae = (r) => { s.ev.push({ k: 'aplasta', x: m.x, y: m.y, z: m.z, r }); rompe(s, m.x, m.z, m.y, r); if (d < r && Math.abs(p.y - m.y) < .8) duele(s, m.x, m.z); if (f > 1 && m.vida > 0) s.ondas.push({ x: m.x, y: m.y, z: m.z, r: r * .7, ya: 0 }); };
  if (m.est === 'llega') { m.clip = 'salto'; m.y = Math.max(0, 13 - m.c * m.c * 26); if (m.y <= 0) { cae(2); s.ev.push({ k: 'fase', n: 0 }); va('ruge'); } }
  else if (m.est === 'ruge') { m.clip = 'ruge'; m.giro = gira(m.giro, ang(m, p), dt * 3); if (m.c > .5 && !m.hecho) { m.hecho = 1; s.ev.push({ k: 'ruge', x: m.x, y: m.y, z: m.z }); if (d < 2.6 && Math.abs(p.y - m.y) < .8) { p.kx = Math.sin(ang(m, p)) * 9; p.kz = Math.cos(ang(m, p)) * 9; if (p.est !== 'cae') { p.est = 'duele'; p.c = 0; } } } if (m.c > largo(CLIPS.mano.ruge)) va('acecho'); }
  else if (m.est === 'acecho') { m.clip = 'acecho'; m.giro = gira(m.giro, ang(m, p), dt * 3.2 * prisa); const alto = Math.abs(p.y - m.y) > .5; if (s.fase === 'juego') { const q = 2.3 * prisa; if (d > 2) mueve(m, Math.sin(m.giro) * q * dt, Math.cos(m.giro) * q * dt, R, .05); if (d < 2.9 && !alto && m.c > .55 / prisa) va('aviso'); else if (m.c > (alto ? .9 : 2.4) / prisa || (d > 7 && m.c > .8)) va('agacha'); } }
  else if (m.est === 'aviso') { m.clip = 'aviso'; const T = .72 / prisa; if (m.c < T * .55) m.giro = gira(m.giro, ang(m, p), dt * 4); if (!m.hecho) { m.hecho = 1; s.ev.push({ k: 'aviso', x: m.x, y: m.y, z: m.z, r: 3, T }); } if (m.c > T) { va('trabada'); cae(3); } }
  else if (m.est === 'agacha') { m.clip = 'salto'; if (!m.hecho) { m.hecho = 1; [m.dx, m.dz] = posible(p.x + mx * 1.2, p.z + mz * 1.2, R); m.ox = m.x; m.oz = m.z; m.oy = m.y; m.dy = altura(m.dx, m.dz); m.et = Math.max(.62, .95 / prisa); s.ev.push({ k: 'aviso', x: m.dx, y: m.dy, z: m.dz, r: 2.7, T: m.et + .22, salto: 1 }); m.giro = Math.atan2(m.dx - m.x, m.dz - m.z) || m.giro; } if (m.c > .22) { va('salto'); s.ev.push({ k: 'salta', x: m.x, y: m.y, z: m.z }); } }
  else if (m.est === 'salto') { m.clip = 'salto'; const k = Math.min(1, m.c / m.et); m.x = m.ox + (m.dx - m.ox) * k; m.z = m.oz + (m.dz - m.oz) * k; m.y = m.oy + (m.dy - m.oy) * k + 4 * 4.4 * k * (1 - k); if (k >= 1) { m.y = m.dy; m.sig = f > 1 && !m.sig ? 1 : 0; const otra = m.sig; va(otra ? 'agacha' : 'trabada'); cae(2.7); } }
  else if (m.est === 'trabada') { m.clip = m.c < .3 ? 'aplasta' : 'trabada'; if (m.c > 1.9 / (1 + f * .15)) va('acecho'); }
  else if (m.est === 'golpe') { m.clip = 'golpe'; if (m.c > .45) va(f ? 'agacha' : 'acecho'); }
  else if (m.est === 'muere') m.clip = 'muere';
  for (const o of s.ondas) { o.r += dt * 6.5; const q = Math.hypot(p.x - o.x, p.z - o.z); if (!o.ya && Math.abs(q - o.r) < .28 && Math.abs(p.y - o.y) < .4 && p.inv <= 0) { o.ya = 1; duele(s, o.x, o.z); } } s.ondas = s.ondas.filter(o => o.r < 7);
  if (m.vida > 0 && m.y - p.y < .8) { const q = dist(p, m), r = 1.75; if (q < r && q > .01 && p.est !== 'dash') mueve(p, (p.x - m.x) / q * (r - q) * .4, (p.z - m.z) / q * (r - q) * .4, .38); }
  // --- final
  if (s.fase === 'abierta') { s.puerta = Math.min(1, s.puerta + dt / 1.6); if (s.puerta >= 1 && Math.hypot(p.x - SALA.puerta.x, p.z - SALA.puerta.z) < 1.3) { s.fase = 'gano'; s.ev.push({ k: 'gana' }); } }
}
export const poseDe = (quien, o) => { const k = CLIPS[quien][o.clip], rep = ['guardia', 'correr', 'rasca', 'acecho', 'trabada'].includes(o.clip); return poseEn(k, Math.floor(o.c * 24 + 1e-6), rep); };

/** Piloto: esquiva los avisos, pega y muerde cuando está trabada. Lo usan las pruebas y el fondo del título. */
export function piloto(s) { const p = s.p, m = s.m, e = { x: 0, z: 0 }; if (s.fase === 'abierta') { const w = p.y > 1.4 ? [SALA.puerta.x, .9] : p.y > .02 || (p.x < 7.4 && p.z < 3.1) ? [11, 2] : [6.4, 2]; const a = Math.atan2(w[0] - p.x, w[1] - p.z); return { x: Math.sin(a), z: Math.cos(a) }; }
  const d = dist(p, m), a = ang(p, m), huye = (m.est === 'aviso' && m.c > .2) || ((m.est === 'agacha' || m.est === 'salto') && Math.hypot(p.x - m.dx, p.z - m.dz) < 3.2 && m.c > .15), o = s.ondas.find(o => { const q = Math.hypot(p.x - o.x, p.z - o.z) - o.r; return q > 0 && q < .7; });
  if (o) return { x: Math.sin(ang(p, o)), z: Math.cos(ang(p, o)), dash: true };
  if (huye) { const c = m.est === 'aviso' ? m : { x: m.dx, z: m.dz }; let b = Math.atan2(p.x - c.x, p.z - c.z), t = 0; while (t < 8 && afuera(p.x + Math.sin(b) * 2.5, p.z + Math.cos(b) * 2.5, .5)) { b += .8; t++; } return { x: Math.sin(b), z: Math.cos(b), dash: Math.hypot(p.x - c.x, p.z - c.z) < 2.9 }; }
  if (m.est === 'trabada' && m.c > .1) { if (d > 2.4) return { x: Math.sin(a), z: Math.cos(a) }; return { x: Math.sin(a) * .3, z: Math.cos(a) * .3, muerde: true }; }
  if (d > 4.2) return { x: Math.sin(a) * .8, z: Math.cos(a) * .8 }; if (d < 3.6 && p.est === 'libre' && m.est === 'acecho' && m.c < .3) return { x: Math.sin(a), z: Math.cos(a), tajo: true }; return { x: Math.cos(a) * .7, z: -Math.sin(a) * .7 }; }
