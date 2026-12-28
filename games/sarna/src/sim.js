// Reglas de SARNA: LA PERRERA. Puro (corre en Node, sin DOM ni Three): paso(s, dt, entrada) y sucesos en s.ev.
// Metros; y hacia arriba; giro 0 mira a +z. El porqué de cada enemigo está en DISENO.md.

// ─── La sala ────────────────────────────────────────────────────────────────
export const SALA = { X: 18, Z: 14, alto: 1.5, terraza: { x: 10.5, z: 4 }, escalera: { x0: 7.3, x1: 10.5, z0: .7, z1: 3.3 }, puerta: { x: 14.6, z: .8 } };
// obstáculos: [x, z, radio] en el piso de abajo; los de la terraza llevan base 1
export const OBST = [[3.2, 10.9, .62], [13.4, 10.2, .62], [1.0, 3.05, .5], [1.0, 7.0, .5], [1.0, 10.95, .5], [12.1, .75, .55, 1], [17.1, .75, .55, 1]];
const JARRONES = [[1.6, 12.7], [2.3, 13.1], [1.4, 1.3], [2.2, 1.0], [6.6, .8], [16.9, 6.1], [17.0, 7.0], [16.2, 3.2, 1], [11.2, 3.3, 1], [16.7, 9.0]];
export const altura = (x, z) => {
  const { terraza: t, escalera: e } = SALA; if (x >= t.x && z <= t.z) return SALA.alto;
  if (x > e.x0 && x < e.x1 && z > e.z0 && z < e.z1) return Math.ceil((x - e.x0) / (e.x1 - e.x0) * 8) / 8 * SALA.alto; return 0;
};
const afuera = (x, z, r) => x < r + .15 || z < r + .15 || x > SALA.X - r || z > SALA.Z - r || x + z > 27.6 - r;

// ─── Números para calibrar ──────────────────────────────────────────────────
export const NOCHES = 3;
export const N = {
  vida: 5, correr: 5.8, acel: 62,
  dash: { v: 14.5, t: .24, inv: .24, cd: .62, justo: .2 },
  // golpe: cuándo pega; sigue: desde cuándo se encadena el próximo; fin: cuándo termina
  tajo: [{ golpe: .125, sigue: .21, fin: .33, dano: 2, r: 1.25, va: 7 }, { golpe: .125, sigue: .21, fin: .33, dano: 2, r: 1.25, va: 7 }, { golpe: .26, sigue: .46, fin: .66, dano: 5, r: 1.7, va: 11 }],
  muerde: { golpe: .17, sigue: .36, fin: .5, dano: 1, r: 1.0, va: 11 },
  prendida: { t: 1.4, cada: .12, dano: 3, max: 5 },
  rabia: 5.5,
  mano: { vida: 110, dano: 1 }, manita: { vida: 4, r: .5, v: 3.7 }, dedo: { vida: 5, r: .5, v: 2.5 }, puno: { vida: 14, r: .8, v: 2.1 },
};

// Placas de perro: se elige una de tres después de cada oleada.
export const PLACAS = {
  filo: { nombre: 'Filo', texto: 'Los tajos pegan 1 más', max: 3 }, colmillo: { nombre: 'Colmillo', texto: 'Cada mordida arranca 2 más', max: 3 },
  patas: { nombre: 'Patas flacas', texto: 'Corres 12 % más rápido', max: 2 }, resorte: { nombre: 'Resorte', texto: 'El dash vuelve 30 % antes', max: 2 },
  doble: { nombre: 'Doble salida', texto: 'Guardas un dash más', max: 2 }, ola: { nombre: 'Medialuna', texto: 'El tercer tajo lanza una ola', max: 2 },
  chancla: { nombre: 'Embiste', texto: 'El dash golpea lo que cruza', max: 2 }, hueso: { nombre: 'Hueso viejo', texto: 'Una vida más y te curas una', max: 3 },
  ladrido: { nombre: 'Ladrido', texto: 'Esquivar justo aturde a los de cerca', max: 1 }, espuma: { nombre: 'Espuma', texto: 'La rabia dura 2 s más', max: 2 },
};

export function nueva(seed = 1) {
  const s = { t: 0, rng: (seed * 2654435761 >>> 0) || 1, ev: [], fase: 'juego', listo: 0, puerta: 0, noche: 1, ola: -1, pausa: .6, espera: 0, bajas: 0, cid: 1, combo: 0, placas: null,
    p: { x: 6.2, z: 9.2, y: 0, vx: 0, vz: 0, vy: 0, giro: 2.4, vida: N.vida, max: N.vida, est: 'libre', c: 0, n: 0, cargas: 1, cd: 0, inv: 0, quieto: 0, hecho: 0, pend: null, pendT: 0, cadenaT: 0, justo: 0, remate: 0, rabia: 0, rabiosa: 0, presa: 0, muerdes: 0, mods: {} },
    m: null, en: [], tiros: [], ondas: [], hue: [], jar: [] };
  ponJarrones(s); return s;
}
const ponJarrones = (s) => { s.jar = JARRONES.map(([x, z, b], i) => ({ x, z, y: b ? SALA.alto : 0, v: 1, hueso: i % 4 === 1 || i === 7 })); };
const mod = (s, k) => s.p.mods[k] || 0;
const azar = (s) => { s.rng = s.rng + 0x6D2B79F5 >>> 0; let t = Math.imul(s.rng ^ s.rng >>> 15, 1 | s.rng); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ─── Geometría ──────────────────────────────────────────────────────────────
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ang = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const dif = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), gira = (a, b, k) => a + Math.max(-k, Math.min(k, dif(a, b)));
const acerca = (a, b, k) => a < b ? Math.min(b, a + k) : Math.max(b, a - k);
function mueve(o, dx, dz, r, sube = .34) { // eje por eje: se resbala por las paredes. Devuelve si pasó libre
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .15)), arriba = o.y > SALA.alto - .3; let libre = true;
  const ok = (x, z) => !afuera(x, z, r) && altura(x, z) - o.y <= sube;
  for (let i = 0; i < n; i++) {
    if (ok(o.x + dx / n, o.z)) o.x += dx / n; else libre = false; if (ok(o.x, o.z + dz / n)) o.z += dz / n; else libre = false;
    for (const [qx, qz, qr, base] of OBST) if (!!base === arriba) { const ex = o.x - qx, ez = o.z - qz, d = Math.hypot(ex, ez), m = r + qr; if (d < m && d > .01) { libre = false; const x = qx + ex / d * m, z = qz + ez / d * m; if (ok(x, z)) { o.x = x; o.z = z; } else { o.x -= dx / n; o.z -= dz / n; } } } // lo redondo se rodea
    const h = altura(o.x, o.z); if (h > o.y && h - o.y <= sube) o.y = h;
  }
  return libre;
}
/** El lugar pisable más cercano para algo de radio r. */
export function posible(x, z, r) {
  x = Math.max(r + .3, Math.min(SALA.X - r - .1, x)); z = Math.max(r + .3, Math.min(SALA.Z - r - .1, z)); const e = x + z - (27.4 - r); if (e > 0) { x -= e / 2; z -= e / 2; }
  if (altura(x, z) > 0) { if (x > 9.6) { x = Math.max(12, Math.min(16.4, x)); z = 2.2; } else z = 5.2; } else if (x > 9 && z < 5.6) z = 5.6; return [x, z];
}
/** Hacia dónde caminar para llegar a (x, z), usando la escalera si está en el otro piso. */
function rumbo(o, q) { if (q.y > .9 && o.y < .9) return o.x < 7.4 || o.y > .02 ? ang(o, { x: 11.2, z: 2 }) : ang(o, { x: 6.5, z: 2 }); return ang(o, q); }
function cae(o, dt) { const h = altura(o.x, o.z); if (o.y > h + .02) { o.vy = (o.vy || 0) - 28 * dt; o.y = Math.max(h, o.y + o.vy * dt); if (o.y === h) { o.vy = 0; return true; } } else { o.y = h; o.vy = 0; } return false; }

// ─── Daño ───────────────────────────────────────────────────────────────────
export const fuerza = (m) => m.vida > m.max * .66 ? 0 : m.vida > m.max * .33 ? 1 : 2;
const vivos = (s) => s.m && s.m.vida > 0 ? [s.m, ...s.en] : s.en;
const rabia = (s, k) => { const p = s.p; if (p.rabiosa > 0) return; p.rabia = Math.min(1, p.rabia + k); if (p.rabia >= 1) { p.rabia = 0; p.rabiosa = N.rabia + 2 * mod(s, 'espuma'); s.ev.push({ k: 'rabia', x: p.x, y: p.y, z: p.z }); } };

function duele(s, x, z, n = 1) { // un golpe que llega a SARNA. true si le dolió
  const p = s.p; if (p.vida <= 0 || !['juego', 'abierta'].includes(s.fase)) return false;
  if (p.est === 'dash' && p.c < N.dash.justo && !p.justo) { p.justo = 1; p.remate = 1.6; p.cargas = Math.min(1 + mod(s, 'doble'), p.cargas + 1); rabia(s, .25); s.ev.push({ k: 'justo', x: p.x, y: p.y, z: p.z }); if (mod(s, 'ladrido')) for (const e of s.en) if (dist(e, p) < 4) { aturde(e, 1.6); } }
  if (p.inv > 0) return false;
  p.vida -= n; p.inv = 1.15; s.combo = 0; const a = Math.atan2(p.x - x, p.z - z); p.vx = Math.sin(a) * 9; p.vz = Math.cos(a) * 9; p.est = p.vida <= 0 ? 'cae' : 'duele'; p.c = 0; p.presa = 0;
  s.ev.push({ k: 'duele', x: p.x, y: p.y, z: p.z, fin: p.vida <= 0 }); if (p.vida <= 0) { s.fase = 'perdio'; s.listo = 0; } return true;
}
const aturde = (e, t) => { if (e.tipo === 'mano') return; e.est = 'trabada'; e.c = 0; e.T = t; };
function hiere(s, e, n, tipo, a = 0, emp = 0) { // SARNA le pega a algo
  if (e.vida <= 0) return; const f0 = e.tipo === 'mano' ? fuerza(e) : 0, trab = e.est === 'trabada'; if (s.p.rabiosa > 0) n = Math.ceil(n * 1.5);
  e.vida = Math.max(0, e.vida - n); e.fl = .12; s.combo++; if (tipo !== 'tiro') rabia(s, tipo === 'jala' ? .07 : .035);
  s.ev.push({ k: 'pega', tipo, n, id: e.id, x: (e.x * 1.4 + s.p.x) / 2.4, y: e.y + (e.tipo === 'mano' ? 1.3 : .7), z: (e.z * 1.4 + s.p.z) / 2.4, tr: trab, chico: e.tipo !== 'mano' });
  if (e.vida <= 0) { muere(s, e, tipo); return; }
  if (e.tipo === 'mano') { if (fuerza(e) !== f0) { suelta(s, e); e.est = 'ruge'; e.c = 0; e.hecho = 0; s.ev.push({ k: 'fase', n: fuerza(e) }); for (let i = 0; i <= fuerza(e); i++) nace(s, i === 2 ? 'dedo' : 'manita'); } return; }
  e.kx = Math.sin(a) * emp; e.kz = Math.cos(a) * emp; if (e.tipo !== 'puno' && !trab && emp) { e.est = 'golpe'; e.c = 0; }
}
function muere(s, e, tipo) {
  suelta(s, e); s.ev.push({ k: 'muere', id: e.id, tipo: e.tipo, x: e.x, y: e.y, z: e.z });
  if (e.tipo === 'mano') { e.est = 'muere'; e.c = 0; s.fase = 'abierta'; s.ondas = []; s.tiros = []; for (const q of s.en) { q.vida = 0; s.ev.push({ k: 'muere', id: q.id, tipo: q.tipo, x: q.x, y: q.y, z: q.z }); } s.ev.push({ k: 'puerta' }); return; }
  s.bajas++; if ((tipo === 'jala' || tipo === 'muerde') && azar(s) < .4) s.hue.push({ x: e.x, y: altura(e.x, e.z), z: e.z, t: 0 });
}
const suelta = (s, e) => { const p = s.p; if (p.est === 'prendida' && p.presa === e.id) { p.est = 'salta'; p.c = 0; p.inv = Math.max(p.inv, .4); p.vx = -Math.sin(p.giro) * 9; p.vz = -Math.cos(p.giro) * 9; p.vy = 5; p.y += .05; s.ev.push({ k: 'suelta', x: p.x, y: p.y, z: p.z }); } };
function rompe(s, x, z, y, r) { for (const j of s.jar) if (j.v && Math.hypot(j.x - x, j.z - z) < r + .3 && Math.abs(j.y - y) < 1) { j.v = 0; s.ev.push({ k: 'rompe', x: j.x, y: j.y, z: j.z }); if (j.hueso) s.hue.push({ x: j.x, y: j.y, z: j.z, t: 0 }); } }
/** El puño para los tajos de frente; morderlo o rodearlo lo abre. */
const cubierto = (e, p) => e.tipo === 'puno' && e.est !== 'trabada' && e.est !== 'golpe' && Math.abs(dif(e.giro, ang(e, p))) < 1.15;

function golpea(s, x, z, r, dano, tipo, emp) { // tajo o mordida alrededor de un punto
  const p = s.p; let dio = 0;
  for (const e of [...vivos(s)]) { if (Math.hypot(x - e.x, z - e.z) > r + radio(e) || Math.abs(e.y - p.y) > 1.5) continue; dio++;
    if (tipo === 'tajo' && cubierto(e, p)) { const a = ang(e, p); p.vx = Math.sin(a) * 8; p.vz = Math.cos(a) * 8; s.ev.push({ k: 'bloquea', x: (e.x + p.x) / 2, y: e.y + 1, z: (e.z + p.z) / 2 }); if (e.est === 'acecho') { e.est = 'aviso'; e.c = .2; e.hecho = 0; } continue; }
    if (tipo === 'muerde' && (e.est === 'trabada' || e.tipo === 'puno')) { if (!p.presa) { p.est = 'prendida'; p.c = 0; p.presa = e.id; p.muerdes = 0; p.jala = 0; p.pend = null; p.giro = ang(p, e); s.ev.push({ k: 'prende', id: e.id, x: e.x, y: e.y, z: e.z }); if (e.tipo === 'puno') aturde(e, 9); } continue; }
    hiere(s, e, dano, tipo, ang(p, e), emp); }
  rompe(s, x, z, p.y, r); return dio;
}
/** El tajo devuelve las uñas que estén cerca y de frente, desde que arranca hasta que pega. */
function devuelve(s) { const p = s.p; for (const q of s.tiros) if (!q.mio && Math.hypot(q.x - p.x, q.z - p.z) < 1.9 && Math.abs(dif(p.giro, ang(p, q))) < 1.5) { q.mio = 1; const o = s.en.find(e => e.id === q.de) || vivos(s)[0], a = o ? ang(q, o) : p.giro; q.vx = Math.sin(a) * 17; q.vz = Math.cos(a) * 17; q.t = 0; s.ev.push({ k: 'devuelve', x: q.x, y: q.y, z: q.z }); } }
export const radio = (e) => e.tipo === 'mano' ? 1.35 : N[e.tipo].r;

// ─── SARNA ──────────────────────────────────────────────────────────────────
/** El blanco al que se imanta un ataque: el más cercano hacia donde se empuja; sin dirección, el más cercano. */
function blanco(s, a, alcance) { let mejor = null, v = 9e9; for (const e of vivos(s)) { const d = dist(s.p, e) - radio(e); if (d > alcance || Math.abs(e.y - s.p.y) > 1.5) continue; const w = a === null ? 0 : Math.abs(dif(a, ang(s.p, e))); if (w > 1.1) continue; const k = d + w * 1.6 - (e.est === 'trabada' ? 1 : 0); if (k < v) { v = k; mejor = e; } } return mejor; }

function sarna(s, dt, e) {
  const p = s.p, l = Math.min(1, Math.hypot(e.x, e.z)), dir = l > .2 ? Math.atan2(e.x, e.z) : null; p.c += dt;
  for (const k of ['inv', 'cadenaT', 'remate', 'rabiosa']) p[k] = Math.max(0, p[k] - dt); const cargas = 1 + mod(s, 'doble');
  if (p.cargas < cargas) { p.cd -= dt; if (p.cd <= 0) { p.cargas++; p.cd = N.dash.cd * .7 ** mod(s, 'resorte'); } }
  p.pendT -= dt; for (const k of ['tajo', 'muerde', 'dash']) if (e[k]) { p.pend = k; p.pendT = .24; } if (p.pendT <= 0) p.pend = null; // memoria corta: apretar un pelín antes también vale
  if (s.fase === 'perdio' || s.fase === 'gano') { p.pend = null; p.vx = p.vz = 0; }
  const corta = p.est === 'libre' || (p.est === 'tajo' && p.c >= N.tajo[p.n].sigue) || (p.est === 'muerde' && p.c >= N.muerde.sigue) || (p.est === 'salta' && p.c > .15) || (p.est === 'dash' && p.c > N.dash.t * .75);
  const puedeDash = p.pend === 'dash' && p.cargas > 0 && p.est !== 'cae' && p.est !== 'dash' && (p.est !== 'duele' || p.c > .15); // el dash corta todo, hasta un tajo a medias
  if (p.est === 'prendida') prendida(s, dt, puedeDash);
  else if (p.pend && (corta || puedeDash)) {
    const k = p.pend; if (k !== 'dash' || puedeDash) { p.pend = null; p.c = 0; p.hecho = 0; p.quieto = 0;
      if (k === 'dash') { p.est = 'dash'; p.justo = 0; p.toco = []; if (p.cargas === cargas) p.cd = N.dash.cd * .7 ** mod(s, 'resorte'); p.cargas--; p.inv = Math.max(p.inv, N.dash.inv); if (dir !== null) p.giro = dir; s.ev.push({ k: 'dash', x: p.x, y: p.y, z: p.z, giro: p.giro }); }
      else { const b = blanco(s, dir, k === 'tajo' ? 3.4 : 3); if (b) p.giro = ang(p, b); else if (dir !== null) p.giro = dir; p.meta = b ? b.id : 0; p.est = k; if (k === 'tajo') { p.n = p.remate > 0 ? 2 : p.cadenaT > 0 ? (p.n + 1) % 3 : 0; p.fuerte = p.remate > 0; p.remate = 0; } s.ev.push({ k: 'corta', n: p.n, x: p.x, y: p.y, z: p.z, giro: p.giro }); }
    }
  }
  let vx = 0, vz = 0, ac = N.acel; const hacia = (v) => { vx = Math.sin(p.giro) * v; vz = Math.cos(p.giro) * v; }, pegado = (d) => { const b = vivos(s).find(q => q.id === p.meta); return b && dist(p, b) < radio(b) + d; };
  if (p.est === 'libre') { const v = N.correr * (1 + .12 * mod(s, 'patas')) * (p.rabiosa > 0 ? 1.2 : 1); if (dir !== null) { vx = e.x * v; vz = e.z * v; p.giro = gira(p.giro, dir, dt * 18); p.quieto = 0; } else p.quieto += dt; }
  else if (p.est === 'dash') { hacia(N.dash.v); ac = 900; if (mod(s, 'chancla')) for (const q of [...vivos(s)]) if (!p.toco.includes(q.id) && dist(p, q) < radio(q) + .7 && Math.abs(q.y - p.y) < 1) { p.toco.push(q.id); hiere(s, q, 2 * mod(s, 'chancla'), 'dash', p.giro, 6); } if (p.c > N.dash.t) { p.est = 'libre'; p.c = 0; p.vx *= .45; p.vz *= .45; } }
  else if (p.est === 'tajo') { const q = N.tajo[p.n]; if (p.c < q.golpe + .06) devuelve(s); if (p.c > .04 && p.c < q.golpe + .03 && !pegado(.75)) { hacia(q.va); ac = 400; } if (p.c >= q.golpe && !p.hecho) { p.hecho = 1; const a = p.n === 2 ? .9 : 1.0, x = p.x + Math.sin(p.giro) * a, z = p.z + Math.cos(p.giro) * a; s.ev.push({ k: 'tajo', n: p.n, x, y: p.y, z, giro: p.giro, fuerte: p.fuerte }); golpea(s, x, z, q.r, (q.dano + mod(s, 'filo')) * (p.fuerte ? 2 : 1), 'tajo', p.n === 2 ? 11 : 5); if (p.n === 2 && mod(s, 'ola')) s.tiros.push({ ola: mod(s, 'ola'), mio: 1, x, y: p.y, z, vx: Math.sin(p.giro) * 13, vz: Math.cos(p.giro) * 13, t: 0, toco: [] }); } if (p.c >= q.fin) { p.est = 'libre'; p.c = 0; } p.cadenaT = p.n === 2 ? 0 : .4; }
  else if (p.est === 'muerde') { const q = N.muerde; if (p.c > .04 && p.c < q.golpe + .02 && !pegado(.55)) { hacia(q.va); ac = 400; } if (p.c >= q.golpe && !p.hecho) { p.hecho = 1; p.presa = 0; const x = p.x + Math.sin(p.giro) * .8, z = p.z + Math.cos(p.giro) * .8; s.ev.push({ k: 'muerde', x, y: p.y, z }); golpea(s, x, z, q.r, q.dano + 2 * mod(s, 'colmillo'), 'muerde', 7); } if (p.est === 'muerde' && p.c >= q.fin) { p.est = 'libre'; p.c = 0; } }
  else if (p.est === 'salta') { vx = p.vx; vz = p.vz; if (p.c > .32) { p.est = 'libre'; p.c = 0; } }
  else if (p.est === 'duele') { ac = 26; if (p.c > .34) { p.est = 'libre'; p.c = 0; } }
  else ac = 30;
  if (p.est !== 'prendida') { p.vx = acerca(p.vx, vx, ac * dt); p.vz = acerca(p.vz, vz, ac * dt); mueve(p, p.vx * dt, p.vz * dt, .38); if (cae(p, dt)) s.ev.push({ k: 'pisa', x: p.x, y: p.y, z: p.z }); }
  for (const q of s.hue) { q.t += dt; if (q.t > .35 && dist(q, p) < 1 && Math.abs(q.y - p.y) < 1 && p.vida > 0 && p.vida < p.max) { q.ya = 1; p.vida++; s.ev.push({ k: 'hueso', x: p.x, y: p.y, z: p.z }); } } s.hue = s.hue.filter(q => !q.ya);
}
function prendida(s, dt, sale) { // colgada de los dientes: cada apretón de morder (o tajo) arranca un pedazo
  const p = s.p, q = vivos(s).find(e => e.id === p.presa), P = N.prendida; if (!q) { p.est = 'libre'; p.presa = 0; return; }
  const a = ang(q, p), r = radio(q) * .85; p.x = q.x + Math.sin(a) * r; p.z = q.z + Math.cos(a) * r; p.y = q.y; p.giro = a + Math.PI; p.jala = Math.max(0, p.jala - dt); q.c = Math.min(q.c, (q.T || 2) - .3);
  if ((p.pend === 'muerde' || p.pend === 'tajo') && p.jala <= 0) { p.pend = null; p.jala = P.cada; p.muerdes++; const fin = p.muerdes >= P.max; s.ev.push({ k: 'jala', n: p.muerdes, fin, x: p.x, y: p.y, z: p.z }); hiere(s, q, (P.dano + 2 * mod(s, 'colmillo')) * (fin ? 2 : 1), 'jala'); if (fin && q.vida > 0 && p.presa === q.id && p.est === 'prendida') { suelta(s, q); q.est = 'golpe'; q.c = 0; } }
  if (p.est === 'prendida' && (sale || p.c > P.t)) { p.pend = null; suelta(s, q); if (q.vida > 0) { q.est = 'golpe'; q.c = 0; } }
}

// ─── Enemigos chicos ────────────────────────────────────────────────────────
const NACEN = [[4, 5], [13, 7.5], [8.6, 11.5], [3.5, 8.6], [15, 9.5], [6.2, 6], [12.6, 12]];
function nace(s, tipo) { const p = s.p, op = NACEN.filter(q => Math.hypot(q[0] - p.x, q[1] - p.z) > 3.2), q = op[Math.floor(azar(s) * op.length)] || NACEN[0], [x, z] = posible(q[0] + azar(s) - .5, q[1] + azar(s) - .5, .8), v = Math.round(N[tipo].vida * (1 + .35 * (s.noche - 1))); s.en.push({ id: ++s.cid, tipo, x, z, y: 0, vy: 0, giro: azar(s) * 6, vida: v, max: v, est: 'nace', c: -azar(s) * .5, hecho: 0, fl: 0, kx: 0, kz: 0, T: 1, lado: azar(s) < .5 ? 1 : -1 }); }
const COMPLICE = { manita: 1, dedo: 2, puno: 3 };
function oleada(s) { // la primera noche presenta de a uno; después, presupuesto
  const n = s.noche, o = s.ola, fija = [['manita', 'manita', 'manita'], ['dedo', 'manita', 'manita'], ['puno', 'manita', 'dedo']]; if (n === 1) return fija[o];
  let k = 4 + n + o * 1.5; const r = []; for (const t of [['manita', 'manita'], ['dedo'], ['puno']][o]) { r.push(t); k -= COMPLICE[t]; } while (k >= 1) { const t = k >= 3 && azar(s) < .3 ? 'puno' : k >= 2 && azar(s) < .45 ? 'dedo' : 'manita'; r.push(t); k -= COMPLICE[t]; } return r;
}
function chico(s, e, dt) {
  const p = s.p, K = N[e.tipo], d = dist(e, p), va = (q) => { e.est = q; e.c = 0; e.hecho = 0; }, nivel = Math.abs(p.y - e.y) < .8, prisa = 1 + .1 * (s.noche - 1); e.c += dt; e.fl = Math.max(0, e.fl - dt);
  if (e.est === 'nace') { if (e.c < 0) return; if (!e.hecho) { e.hecho = 1; s.ev.push({ k: 'aviso', forma: 'disco', x: e.x, y: 0, z: e.z, r: .8, T: .55 }); } e.y = Math.max(0, 9 - Math.max(0, e.c - .1) ** 2 * 44); if (e.y <= 0) { s.ev.push({ k: 'cayo', x: e.x, y: 0, z: e.z }); va('acecho'); } return; }
  if (e.kx || e.kz) { mueve(e, e.kx * dt, e.kz * dt, K.r); const f = Math.exp(-dt * 9); e.kx *= f; e.kz *= f; if (Math.hypot(e.kx, e.kz) < .3) e.kx = e.kz = 0; } cae(e, dt);
  const turno = s.en.filter(q => q !== e && ['aviso', 'ataca'].includes(q.est)).length < (s.noche > 1 ? 3 : 2) && s.fase === 'juego'; // no más de dos a la vez
  if (e.est === 'acecho') {
    const a = rumbo(e, p); e.giro = gira(e.giro, a, dt * (e.tipo === 'puno' ? 3.2 : 9)); let v = K.v * prisa, w = a;
    if (e.tipo === 'dedo') { if (nivel && d < 4.2) w = a + Math.PI; else if (nivel && d < 7.5) w = a + e.lado * 1.57; if (!mueve(e, Math.sin(w) * v * dt, Math.cos(w) * v * dt, K.r)) e.lado *= -1; if (nivel && d < 10 && e.c > 1.1 && turno) va('aviso'); }
    else { if (e.tipo === 'manita' && !turno && d < 3.2) { w = a + e.lado * 1.5; v *= .7; } if (e.tipo === 'puno') v = Math.floor(e.c * 2.4) % 2 ? v * 1.7 : v * .25; if (d > 1.2) mueve(e, Math.sin(w) * v * dt, Math.cos(w) * v * dt, K.r); if (nivel && turno && e.c > .5 && d < (e.tipo === 'puno' ? 2.4 : 2.9)) va('aviso'); }
  } else if (e.est === 'aviso') { const T = (e.tipo === 'manita' ? .46 : e.tipo === 'dedo' ? .75 : .68) / prisa; if (e.c < T * .6) e.giro = gira(e.giro, ang(e, p), dt * 9);
    if (!e.hecho) { e.hecho = 1; s.ev.push(e.tipo === 'puno' ? { k: 'aviso', forma: 'disco', x: e.x, y: e.y, z: e.z, r: 2.1, T: T - e.c } : { k: 'aviso', forma: 'linea', de: e.id, x: e.x, y: e.y, z: e.z, giro: ang(e, p), l: e.tipo === 'dedo' ? 9 : 3.6, w: e.tipo === 'dedo' ? .14 : .5, T }); }
    if (e.c >= T) { va('ataca'); if (e.tipo === 'dedo') { const v = 10, t = d / v, a = Math.atan2(p.x + p.vx * t * .75 - e.x, p.z + p.vz * t * .75 - e.z); e.giro = a; s.tiros.push({ de: e.id, x: e.x + Math.sin(a) * .7, y: e.y, z: e.z + Math.cos(a) * .7, vx: Math.sin(a) * v, vz: Math.cos(a) * v, t: 0 }); s.ev.push({ k: 'dispara', x: e.x, y: e.y, z: e.z }); } else if (e.tipo === 'puno') { s.ev.push({ k: 'aplasta', x: e.x, y: e.y, z: e.z, r: 2.1, chico: 1 }); rompe(s, e.x, e.z, e.y, 2.1); if (d < 2.4 && nivel) duele(s, e.x, e.z); aturde(e, 1.1); } else s.ev.push({ k: 'brinca', x: e.x, y: e.y, z: e.z }); } }
  else if (e.est === 'ataca') { if (e.tipo === 'manita') { if (e.c < .3) { mueve(e, Math.sin(e.giro) * 9.5 * dt, Math.cos(e.giro) * 9.5 * dt, K.r); if (d < K.r + .55 && nivel && !e.hecho && p.est !== 'prendida') { if (duele(s, e.x, e.z) || p.justo) e.hecho = 1; } } } if (e.c > (e.tipo === 'dedo' ? .5 : .75)) va('acecho'); }
  else if (e.est === 'trabada') { if (e.c > e.T) va('acecho'); }
  else if (e.est === 'golpe') { if (e.c > .32) va('acecho'); }
}

// ─── La Mano: cada ataque se contesta distinto ──────────────────────────────
//  aplasta: aléjate · barrido: pégate a ella · embestida: hazte a un lado (y choca) · salto: muévete · onda: crúzala con el dash
const cuerpo = (s, noche) => { const v = Math.round(N.mano.vida * (1 + .3 * (noche - 1))); return { id: 1, tipo: 'mano', x: 10.4, z: 6.6, y: 13, vy: 0, giro: -.8, vida: v, max: v, est: 'llega', c: 0, hecho: 0, fl: 0, T: 2, seg: 0, ant: '', ox: 10.4, oz: 6.6, oy: 0, dx: 10.4, dz: 6.6, dy: 0, et: 1 }; };
function lamano(s, m, dt) {
  const p = s.p, f = fuerza(m), d = dist(p, m), R = 1.35, prisa = (1 + f * .16) * (1 + .1 * (s.noche - 1)), va = (q) => { m.est = q; m.c = 0; m.hecho = 0; }, nivel = Math.abs(p.y - m.y) < .8; m.c += dt; m.fl = Math.max(0, m.fl - dt);
  const trabada = (t) => { va('trabada'); m.T = t; s.ev.push({ k: 'trabada', x: m.x, y: m.y, z: m.z }); };
  const pum = (r) => { s.ev.push({ k: 'aplasta', x: m.x, y: m.y, z: m.z, r }); rompe(s, m.x, m.z, m.y, r); if (d < r + .3 && nivel) duele(s, m.x, m.z); if (f > 0 && m.vida > 0) s.ondas.push({ x: m.x, y: m.y, z: m.z, r: r * .8, ya: 0 }); };
  const seg = () => { m.seg++; const op = [['aviso', d < 3.4 && nivel ? 5 : 0], ['gira', d < 5.4 && nivel ? (d > 2.6 ? 5 : 2.5) : 0], ['carga', d > 4.2 && nivel ? 5 : 0], ['agacha', !nivel ? 9 : d > 3 ? 2.6 : 1]].map(([n, w]) => [n, n === m.ant ? w * .3 : w]); let k = azar(s) * op.reduce((a, o) => a + o[1], 0); for (const [n, w] of op) { k -= w; if (k <= 0 && w) { m.ant = n; return va(n); } } va('agacha'); };
  switch (m.est) {
    case 'llega': m.y = Math.max(0, 13 - m.c * m.c * 26); if (m.y <= 0) { pum(2); s.ev.push({ k: 'fase', n: 0 }); va('ruge'); } break;
    case 'ruge': m.giro = gira(m.giro, ang(m, p), dt * 3); if (m.c > .5 && !m.hecho) { m.hecho = 1; s.ev.push({ k: 'ruge', x: m.x, y: m.y, z: m.z }); if (d < 2.8 && nivel && p.est !== 'cae') { const a = ang(m, p); p.vx = Math.sin(a) * 11; p.vz = Math.cos(a) * 11; p.est = 'duele'; p.c = 0; } } if (m.c > 1.05) va('acecho'); break;
    case 'acecho': m.giro = gira(m.giro, ang(m, p), dt * 3.4 * prisa); if (s.fase !== 'juego') break; if (d > 2) mueve(m, Math.sin(m.giro) * 2.5 * prisa * dt, Math.cos(m.giro) * 2.5 * prisa * dt, R, .05); if (m.c > (m.seg % 3 === 2 ? 1.15 : .6) / prisa) seg(); break;
    case 'aviso': { const T = .78 / prisa; if (m.c < T * .5) m.giro = gira(m.giro, ang(m, p), dt * 4); if (!m.hecho) { m.hecho = 1; s.ev.push({ k: 'aviso', forma: 'disco', x: m.x, y: m.y, z: m.z, r: 3, T }); } if (m.c > T) { pum(3); if (m.vida > 0) trabada(1.7); } break; }
    case 'gira': { const T = .86 / prisa; if (!m.hecho) { m.hecho = 1; s.ev.push({ k: 'aviso', forma: 'corona', x: m.x, y: m.y, z: m.z, r: 5.4, T }); } if (m.c > T) { va('barre'); s.ev.push({ k: 'barre', x: m.x, y: m.y, z: m.z, r: 5.4 }); rompe(s, m.x, m.z, m.y, 5.2); if (d > 2.35 && d < 5.6 && nivel) duele(s, m.x, m.z); } break; }
    case 'barre': m.giro += dt * 15 * Math.max(0, 1 - m.c / .42); if (m.c > .95) va('acecho'); break;
    case 'carga': { const T = .74 / prisa; if (m.c < T * .7) m.giro = gira(m.giro, ang(m, p), dt * 6); if (!m.hecho && m.c > T * .2) { m.hecho = 1; s.ev.push({ k: 'aviso', forma: 'linea', de: m.id, x: m.x, y: m.y, z: m.z, giro: m.giro, l: 11, w: 1.35, T: T * .8 }); } if (m.c > T) va('corre'); break; }
    case 'corre': { const libre = mueve(m, Math.sin(m.giro) * 12 * prisa * dt, Math.cos(m.giro) * 12 * prisa * dt, R, .05); rompe(s, m.x, m.z, m.y, 1.4); if (d < R + .55 && nivel && !m.hecho) { if (duele(s, m.x, m.z)) m.hecho = 1; } if (!libre && m.c > .1) { s.ev.push({ k: 'choca', x: m.x + Math.sin(m.giro) * 1.2, y: m.y, z: m.z + Math.cos(m.giro) * 1.2 }); trabada(2.5); } else if (m.c > .95) va('acecho'); break; }
    case 'agacha': if (!m.hecho) { m.hecho = 1; [m.dx, m.dz] = posible(p.x + p.vx * .22, p.z + p.vz * .22, R); Object.assign(m, { ox: m.x, oz: m.z, oy: m.y, dy: altura(m.dx, m.dz), et: Math.max(.6, .92 / prisa) }); s.ev.push({ k: 'aviso', forma: 'disco', x: m.dx, y: m.dy, z: m.dz, r: 2.7, T: m.et + .24 }); m.giro = Math.atan2(m.dx - m.x, m.dz - m.z) || m.giro; } if (m.c > .24) { va('salto'); s.ev.push({ k: 'salta', x: m.x, y: m.y, z: m.z }); } break;
    case 'salto': { const k = Math.min(1, m.c / m.et); m.x = m.ox + (m.dx - m.ox) * k; m.z = m.oz + (m.dz - m.oz) * k; m.y = m.oy + (m.dy - m.oy) * k + 17.6 * k * (1 - k); if (k >= 1) { m.y = m.dy; pum(2.7); if (m.vida <= 0) break; if (f > 1 && m.seg % 2) { m.seg++; va('agacha'); } else trabada(1.4); } break; }
    case 'trabada': if (m.c > m.T) va('acecho'); break;
    case 'golpe': if (m.c > .5) va('acecho'); break;
  }
}

// ─── Un paso ────────────────────────────────────────────────────────────────
/** e = { x, z (dirección en el mundo, largo ≤ 1), tajo, muerde, dash, elige } — los botones valen el cuadro en que se aprietan; elige = placa 0..2 */
export function paso(s, dt, e0) {
  if (s.fase === 'placa') { if (e0.elige >= 0 && s.placas[e0.elige]) ponPlaca(s, s.placas[e0.elige]); return; }
  s.t += dt; const e = { ...e0, x: e0.x || 0, z: e0.z || 0 }, l = Math.hypot(e.x, e.z); if (l > 1) { e.x /= l; e.z /= l; } const p = s.p, m = s.m;
  sarna(s, dt, e); if (m) lamano(s, m, dt); for (const q of [...s.en]) if (q.vida > 0) chico(s, q, dt); s.en = s.en.filter(q => q.vida > 0);
  for (const q of s.tiros) { q.t += dt; q.x += q.vx * dt; q.z += q.vz * dt; if (altura(q.x, q.z) > q.y + .5 || afuera(q.x, q.z, .05) || q.t > (q.ola ? .55 : 2)) { q.ya = 1; if (!q.ola) s.ev.push({ k: 'chispa', x: q.x, y: q.y, z: q.z }); continue; }
    if (q.mio) { for (const o of [...vivos(s)]) if (Math.hypot(o.x - q.x, o.z - q.z) < radio(o) + (q.ola ? 1.1 : .35) && Math.abs(o.y - q.y) < 1.3 && !q.toco?.includes(o.id)) { hiere(s, o, q.ola ? 2 * q.ola : 5, 'tiro', Math.atan2(q.vx, q.vz), 8); if (q.ola) q.toco.push(o.id); else q.ya = 1; } }
    else if (Math.hypot(p.x - q.x, p.z - q.z) < .55 && Math.abs(p.y - q.y) < 1) { if (duele(s, q.x - q.vx, q.z - q.vz)) q.ya = 1; } } s.tiros = s.tiros.filter(q => !q.ya);
  for (const o of s.ondas) { o.r += dt * 6.5; if (!o.ya && Math.abs(dist(p, o) - o.r) < .3 && Math.abs(p.y - o.y) < .4) { if (duele(s, o.x, o.z) || p.justo) o.ya = 1; } } s.ondas = s.ondas.filter(o => o.r < 7);
  // nadie se encima: los chicos se apartan entre sí y SARNA no atraviesa a nadie salvo con el dash
  for (const q of vivos(s)) { if (q.est === 'nace') continue; if (p.est !== 'dash' && p.est !== 'prendida' && Math.abs(q.y - p.y) < .8) { const d = dist(p, q), r = radio(q) + .4; if (d < r && d > .01) mueve(p, (p.x - q.x) / d * (r - d) * .4, (p.z - q.z) / d * (r - d) * .4, .38); } if (q.tipo !== 'mano') for (const o of vivos(s)) { const d = dist(q, o), r = radio(q) + radio(o); if (o !== q && d < r && d > .01) mueve(q, (q.x - o.x) / d * (r - d) * .25, (q.z - o.z) / d * (r - d) * .25, radio(q)); } }
  // --- la noche: tres oleadas, La Mano, la puerta
  if (s.fase === 'juego' && !s.en.length && (!m || m.vida > 0)) {
    if (!m) { s.pausa -= dt; if (s.pausa <= 0) { if (s.espera) { s.espera = 0; ofrece(s); } else if (++s.ola < 3) { for (const t of oleada(s)) nace(s, t); s.pausa = .9; s.espera = 1; s.ev.push({ k: 'ola', n: s.ola, noche: s.noche }); } else { s.m = cuerpo(s, s.noche); s.ev.push({ k: 'jefe' }); } } }
  }
  if (s.fase === 'abierta') { s.puerta = Math.min(1, s.puerta + dt / 1.6); if (s.puerta >= 1 && Math.hypot(p.x - SALA.puerta.x, p.z - SALA.puerta.z) < 1.3 && p.y > 1) { if (s.noche >= NOCHES) { s.fase = 'gano'; s.ev.push({ k: 'gana' }); } else { s.sale = 1; ofrece(s); } } }
}
function ofrece(s) { const op = Object.keys(PLACAS).filter(k => mod(s, k) < PLACAS[k].max), r = []; while (r.length < 3 && op.length) r.push(op.splice(Math.floor(azar(s) * op.length), 1)[0]); s.placas = r; s.fase = 'placa'; s.ev.push({ k: 'placas' }); }
function ponPlaca(s, k) {
  const p = s.p; p.mods[k] = mod(s, k) + 1; if (k === 'hueso') { p.max++; p.vida = Math.min(p.max, p.vida + 2); } s.placas = null; s.fase = 'juego'; s.pausa = .5; p.pend = null; s.ev.push({ k: 'placa', id: k, x: p.x, y: p.y, z: p.z });
  if (s.sale) { s.sale = 0; s.noche++; s.ola = -1; s.m = null; s.puerta = 0; s.pausa = 1; s.tiros = []; s.ondas = []; s.hue = []; ponJarrones(s); Object.assign(p, { x: 6.2, z: 9.2, y: 0, vx: 0, vz: 0, giro: 2.4, est: 'libre', c: 0, inv: 1, vida: Math.min(p.max, p.vida + 1) }); s.ev.push({ k: 'noche', n: s.noche }); }
}

// ─── Piloto: lo usan las pruebas y el fondo del título ──────────────────────
/** solo: 'tajo' | 'muerde' | 'dash' limita al piloto a un verbo (así se cazan las estrategias dominantes). */
export function piloto(s, solo = '') {
  const p = s.p, m = s.m, V = (a, k = 1) => ({ x: Math.sin(a) * k, z: Math.cos(a) * k }), usa = (k) => !solo || solo === k; if (s.fase === 'placa') return { elige: 0 };
  if (s.fase === 'abierta') { const w = p.y > 1.4 ? (p.x < 13.4 ? [13.6, 2.1] : [SALA.puerta.x, .9]) : p.y > .02 || (p.x < 7.4 && p.z < 3.1) ? [11, 2] : [6.4, 2]; return V(Math.atan2(w[0] - p.x, w[1] - p.z)); }
  if (p.est === 'prendida') return { muerde: usa('muerde') && Math.floor(s.t * 60) % 9 === 0 };
  const huye = (c, d, cerca) => { let b = ang(c, p), t = 0; while (t < 8 && afuera(p.x + Math.sin(b) * 2.6, p.z + Math.cos(b) * 2.6, .5)) { b += .8; t++; } return { ...V(b), dash: usa('dash') && d < cerca }; };
  const o = s.ondas.find(o => { const q = dist(p, o) - o.r; return q > 0 && q < .7; }); if (o) return { ...V(ang(p, o)), dash: usa('dash') };
  if (m && m.vida > 0 && Math.abs(m.y - p.y) < 6) { const d = dist(p, m), a = ang(p, m);
    if (m.est === 'aviso' && m.c > .22) return huye(m, d, 3.1); if (m.est === 'gira' && m.c > .2) return d > 2.2 ? { ...V(a), dash: usa('dash') && d > 3.4 && m.c > .5 } : V(a, .1);
    if ((m.est === 'agacha' || m.est === 'salto') && m.c > .1) { const c = { x: m.dx, z: m.dz }; if (dist(p, c) < 3.3) return huye(c, dist(p, c), 2.4); }
    if ((m.est === 'carga' && m.c > .4) || m.est === 'corre') { const w = dif(m.giro, ang(m, p)); if (Math.abs(w) < .7) return { ...V(m.giro + (w >= 0 ? 1.57 : -1.57)), dash: usa('dash') && d < 5 }; } }
  const t = s.tiros.find(q => !q.mio && Math.hypot(q.x - p.x, q.z - p.z) < 2.6); if (t) return usa('tajo') ? { tajo: true, ...V(Math.atan2(t.x - p.x, t.z - p.z), .3) } : V(Math.atan2(t.vz, -t.vx));
  const av = s.en.find(e => (e.est === 'aviso' && e.tipo !== 'dedo' && e.c > .2 || e.est === 'ataca' && e.tipo === 'manita' && e.c < .3) && dist(e, p) < 3); if (av) return huye(av, dist(av, p), 2.6);
  const b = vivos(s).filter(e => e.est !== 'nace').sort((x, y) => dist(p, x) - radio(x) - (x.est === 'trabada' ? 3 : 0) - dist(p, y) + radio(y) + (y.est === 'trabada' ? 3 : 0))[0]; if (!b) return V(Math.atan2(8.6 - p.x, 8 - p.z), Math.hypot(8.6 - p.x, 8 - p.z) > 2 ? .6 : 0);
  const d = dist(p, b) - radio(b), a = rumbo(p, b); if (d > 1.7 || Math.abs(b.y - p.y) > 1) return V(a);
  if (usa('muerde') && (b.est === 'trabada' || b.tipo === 'puno')) return { ...V(a, .3), muerde: true }; if (usa('tajo')) return { ...V(a, .3), tajo: true }; if (solo === 'muerde') return { ...V(a, .3), muerde: true }; return V(a + 1.57);
}
