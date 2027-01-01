// STAND-OFF-LIMITS: la simulación. Pura, a paso fijo, azar por semilla; Node la corre sin compilar.
// Regla de la casa: un modo solo entiende de cuerpos, golpes, jalones y negaciones. Nunca pregunta qué pretexto traés.
// `j.uso[clave]` cuenta cuánto trabajó cada número de un pretexto: con eso se mide si una carta «vive» en un modo.
import { arma, INTERRUPCIONES, RUMORES } from './datos.js';
import { ARENAS, LOSAS } from './arenas.js';
import { piensa } from './bot.js';

export const DT = 1 / 30, G = 20;
export const REGLA = {
  duelo: { seg: 40, revive: 0 }, colina: { seg: 60, revive: 2.2, meta: 15 }, nubes: { seg: 60, revive: 2, meta: 5 }, soga: { seg: 45, revive: 2.4, meta: 7 },
  carreta: { seg: 45, revive: 2.4, meta: 13 }, bandera: { seg: 55, revive: 2.6, meta: 2 }, escondite: { seg: 40, revive: 0 }, robo: { seg: 45, revive: 2.2, meta: 9 },
  dinamita: { seg: 45, revive: 0 }, sombrero: { seg: 60, revive: 2.2, meta: 20 }, rodeo: { seg: 60, revive: 2, meta: 3 }, mina: { seg: 45, revive: 0 },
  pueblo: { seg: 1e9, revive: 1.4 }, // Dicen-Que: no se gana, se tontea
};
export const h2 = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c); // Math.hypot cuesta diez veces más
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
export const azar = (s) => { s.r = Math.imul(s.r + 0x6d2b79f5, 1); let t = Math.imul(s.r ^ (s.r >>> 15), 1 | s.r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const usa = (j, k, n = 1) => { j.uso[k] = (j.uso[k] ?? 0) + n; };

const fija = (c) => ({ x: c.x, z: c.z, w: c.w, d: c.d, b: c.b, t: c.t, muro: !!c.muro, losa: !!c.losa, cae: c.cae ?? -1, peso: 0, fuera: false, n: 0 }); // formas fijas: V8 va el doble de rápido
export function crea({ modo = 'duelo', semilla = 1, bandos = [[[], []], [[], []]], rumores = [], cruza = false, interrumpe = null, mana = 1 } = {}) {
  const A = ARENAS[modo], s = { modo, r: semilla * 7919 + 13, t: 0, fin: null, ev: [], js: [], ps: [], cosas: [], nubes: [], dobles: [], pts: bandos.map(() => 0), mana, g: G, roce: 1, verdad: 0, R: A.R, vacio: !!A.vacio, rumores, cruza, cajas: A.cajas.map(fija), inter: null, vez: false, bomba: null, ataca: 0, meta: 1, huboInter: false, interrumpe, gano: [], paseo: [0, 0] };
  if (A.tablas) s.cajas.push(...LOSAS().map(fija)); s.cajas.forEach((c, i) => { c.n = i; });
  for (const r of rumores) { const m = RUMORES.find(x => x.id === r).mundo; if (m.g) s.g *= m.g; if (m.roce) s.roce = m.roce; }
  bandos.forEach((b, eq) => b.forEach((ids, i) => {
    if (A.fijo) i = s.js.length; else if (bandos.length > 2) i = eq >> 1; // todos contra todos: uno por bando, repartidos a los dos lados
    const lado = (eq % 2 === 1) !== cruza ? 1 : -1, e = arma(ids, rumores), [sx, sz] = A.sale[i % A.sale.length], k = 1 + Math.trunc(i / A.sale.length) * 0.12;
    const j = { id: s.js.length, k: '', de: -1, eq, lado, ids, e, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, hp: e.vida, esc: e.escudo, balas: e.balas, tiro: 0, rec: 0, lazo: 0, men: 0, menOn: 0, rod: 0, rodOn: 0, saltos: 0, piso: true, atonta: 0, frio: 0, ven: 0, venDe: -1, vivo: true, revive: 0, terco: 0, terqUsada: false, carga: 1, susto: 0, lleva: null, uso: {}, kos: 0, cae: 0, toco: -1, tocoT: 0, golT: 0, galT: 1, nopT: 3, resc: e.rescate, mira: { x: 1, y: 0, z: 0 }, inmune: 0, anima: false, dolor: 0, choca: 0, apreto: false, disfraz: 0, quieto: 0, busca: false, nubeT: 0, robT: 0, pego: -1, rdx: 0, rdz: 0, lazadoT: -9, lazoT: -9, nego: -9, fallo: false, volo: false, rodoI: false, lento: 0, bot: { t: 0, atora: 0, px: 0, pz: 0, lado: 1, err: 0, vag: [0, 0], nervio: 0, rodea: 0, rl: 0, esc: null }, sx: A.fijo ? sx : sx * -lado * k, sz: A.fijo ? sz : sz * -lado };
    s.js.push(j); pon(s, j);
  }));
  const L = (c) => { s.cosas.push({ k: '', eq: -1, x: 0, y: 0.5, z: 0, vx: 0, vz: 0, r: 0.7, de: -1, casa: 0, quieta: 0, tieso: 0, tiesoDe: -1, gol: 0, vivo: true, ...c }); };
  if (modo === 'soga') L({ k: 'nudo', r: 1.1, y: 0.8 });
  if (modo === 'carreta') { s.ataca = cruza ? 1 : 0; const l = s.js.find(j => j.eq === s.ataca).lado; s.meta = -l; L({ k: 'carreta', r: 1.5, y: 0.9, x: l * 9 }); }
  if (modo === 'bandera') for (const eq of [0, 1]) { const x = s.js.find(j => j.eq === eq).lado * 13; L({ k: 'bandera', eq, x, casa: x, r: 0.6 }); }
  if (modo === 'robo') for (let i = 0; i < 9; i++) L({ k: 'saco', x: (i % 3 - 1) * 1.5, z: (Math.trunc(i / 3) - 1) * 1.3, y: 0.9, r: 0.5 });
  if (modo === 'sombrero') L({ k: 'sombrero', y: 1.2, r: 0.7 });
  if (modo === 'rodeo') L({ k: 'armadillo', r: 0.9, y: 0.8 });
  if (modo === 'pueblo') { L({ k: 'armadillo', r: 0.9, y: 0.8, x: A.cancha.x, z: A.cancha.z }); L({ k: 'sombrero', x: A.mesa.x, z: A.mesa.z, y: A.mesa.y + 0.8, r: 0.7 }); }
  if (modo === 'dinamita') { const v = s.js[Math.trunc(azar(s) * s.js.length)]; s.bomba = { de: v.id, t: 8, paso: 0 }; }
  if (modo === 'escondite') for (const j of s.js) j.busca = (j.eq === 1) !== cruza;
  return s;
}
export function pon(s, j) { const e = j.e; Object.assign(j, { x: j.sx, z: j.sz, vx: 0, vy: 0, vz: 0, hp: e.vida, esc: e.escudo, balas: e.balas, rec: 0, atonta: 0, frio: 0, ven: 0, vivo: true, terco: 0, terqUsada: false, menOn: 0, rodOn: 0, lleva: null, resc: e.rescate, inmune: 1 }); j.y = Math.max(0, suelo(s, j.x, j.z, 9)); }

export function suelo(s, x, z, y, r = 0) { let m = -99; for (const c of s.cajas) if (c.t <= y + 0.62 && c.t > m && Math.abs(x - c.x) <= c.w + r && Math.abs(z - c.z) <= c.d + r) m = c.t; return m; }
const dentro = (s, x, y, z) => { for (const c of s.cajas) if (y > c.b && y < c.t && Math.abs(x - c.x) < c.w && Math.abs(z - c.z) < c.d) return c; return null; };
export const veo = (s, a, b) => { const n = 7; for (let i = 1; i < n; i++) { const k = i / n; if (dentro(s, a.x + (b.x - a.x) * k, a.y + 0.9 + (b.y - a.y) * k, a.z + (b.z - a.z) * k)) return false; } return true; };

export function hiere(s, v, q, por, { dx = 0, dz = 0, emp = 0, tipo = 'tiro' } = {}) {
  if (!v.vivo || v.inmune > 0) return 0;
  const e = v.e, a = por >= 0 ? s.js[por] : null;
  if (a && a.eq !== v.eq) { v.toco = por; v.tocoT = 5; }
  if (emp) { const f = emp * e.firme / (0.6 + e.radio * 0.8); if (e.firme < 1) usa(v, 'firme'); v.vx += dx * f; v.vz += dz * f; v.vy = Math.max(v.vy, f * 0.28); v.golT = 0.25; if (a?.e.empuje > 5) usa(a, 'empuje'); }
  if (e.susto && q > 0) { v.susto = 1.6; usa(v, 'susto'); }
  if (v.terco > 0) return 0; if (s.inter) q = Math.min(q, Math.max(0, v.hp - 1)); // nadie muere mientras Don Nadie habla
  if (s.modo === 'dinamita' && tipo !== 'bomba') q *= 0.25; if (s.modo === 'mina') q *= 0.45; if (s.modo === 'rodeo' || s.modo === 'robo') q *= 0.7; if (s.modo === 'pueblo') q *= 0.6; if (s.modo === 'bandera') q *= 0.6; // el objetivo es otro
  if (v.esc > 0 && q > 0) { const t = Math.min(v.esc, q); v.esc -= t; q -= t; usa(v, 'escudo'); }
  if (v.lleva?.k === 'sombrero') q *= 0.72; if (s.modo === 'colina' && v.y > 2.5) q *= 1.2; // en la cima te ven todos
  if (e.rodNube && q > 0 && a && !(v.nubeT > s.t)) { v.nubeT = s.t + 4; s.nubes.push({ k: 'polvo', x: v.x, y: v.y, z: v.z, r: e.rodNube, eq: v.eq, de: v.id, t: 3 }); }
  v.hp -= q; v.dolor = 0.2; if (v.hp < 100 && e.vida > 100) usa(v, 'vida', q / 40);
  if (a && a !== v && q > 0) {
    if (a.e.robavida && tipo !== 'veneno') { const c = Math.min(q * a.e.robavida, a.e.vida - a.hp); if (c > 0 && a.lleva?.k !== 'sombrero') { a.hp += c; usa(a, 'robavida'); } }
    if (e.espinas && tipo !== 'espina' && tipo !== 'veneno') { usa(v, 'espinas'); hiere(s, a, q * e.espinas, v.id, { tipo: 'espina' }); }
  }
  if (v.lleva && v.lleva.k !== 'sombrero' && q > 14) suelta(s, v); else if (v.lleva && (v.lleva.gol = v.lleva.gol + q) > 55) { v.lleva.gol = 0; suelta(s, v); }
  if (v.hp <= 0) { if (e.terquedad && !v.terqUsada) { v.terqUsada = true; v.terco = e.terquedad; v.hp = 1; usa(v, 'terquedad'); suelta(s, v); } // un fantasma pelea, pero ni carga ni puntúa
    else cae(s, v, tipo); }
  return q;
}
function suelta(s, j) { const c = j.lleva; if (!c) return; c.de = -1; c.quieta = 0.6; c.x = j.x; c.z = j.z; c.y = Math.max(0.5, j.y + 0.5); c.vx = c.vz = 0; j.lleva = null; if (suelo(s, c.x, c.z, 9) < -5) { c.x = c.casa ?? 0; c.z = 0; } }
function cae(s, v, tipo) {
  if (!v.vivo) return; suelta(s, v); v.vivo = false; v.revive = REGLA[s.modo].revive * (v.e.rescate ? 0.6 : 1); v.cae++; s.ev.push({ k: 'cae', de: v.id, tipo, por: v.tocoT > 0 ? v.toco : -1 });
  if (v.e.rescate && v.revive) usa(v, 'rescate');
  if (v.tocoT > 0 && v.toco >= 0) s.js[v.toco].kos++;
  if (s.modo === 'nubes') { if (s.pts.length === 2) s.pts[1 - v.eq]++; else if (v.tocoT > 0 && v.toco >= 0) s.pts[s.js[v.toco].eq]++; else s.pts[v.eq] = Math.max(0, s.pts[v.eq] - 1); }
  v.tocoT = 0; if (v.e.postumo) { usa(v, 'postumo'); boom(s, v.x, v.y + 0.6, v.z, v.e.postumo, 45, v.id, 12); }
}
function boom(s, x, y, z, r, q, de, emp) {
  s.ev.push({ k: 'boom', x, y, z, r }); const a = s.js[de];
  for (const v of s.js) if (v.vivo && v.eq !== a.eq) { const dx = v.x - x, dz = v.z - z, d = h2(dx, dz, (v.y + 0.8 - y) * 0.7); if (d < r + v.e.radio) { const k = 1 - 0.5 * d / (r + v.e.radio), n = h2(dx, dz) || 1; hiere(s, v, q * k, de, { dx: dx / n, dz: dz / n, emp: emp * k, tipo: 'boom' }); } }
  for (const c of s.cosas) toca(s, c, a, x, z, r + c.r, emp * 0.8);
  s.dobles = s.dobles.filter(d => d.eq === a.eq || h2(d.x - x, d.z - z) > r + 0.5);
  if (s.modo === 'mina') for (const l of s.cajas) if (l.cae < 0 && h2(l.x - x, l.z - z) < r * 0.7) l.cae = 0.5;
}
// Todo objetivo es un cuerpo del mundo: recibe golpes, jalones y gritos igual que una persona.
function toca(s, c, a, x, z, r, f) {
  if (c.de >= 0) return; const dx = c.x - x, dz = c.z - z, d = h2(dx, dz); if (d > r) return;
  const n = d || 1; mueveCosa(s, c, a, dx / n * f, dz / n * f);
}
function mueveCosa(s, c, a, fx, fz) {
  if (c.tieso > s.t && c.tiesoDe !== a.eq) return;
  const k = a.e.fuerza; if (k > 1) usa(a, 'fuerza');
  if (c.k === 'nudo') c.vx += a.lado * h2(fx, fz) * 0.022 * k; else if (c.k === 'carreta') c.vx += (a.eq === s.ataca ? s.meta : -s.meta) * h2(fx, fz) * 0.022 * k; // todo golpe cuenta para tu bando, venga de donde venga
  else if (c.k === 'armadillo') { c.vx += fx * 0.75 * k; c.vz += fz * 0.75 * k; } else { c.vx += fx * 0.35; c.vz += fz * 0.35; }
}

export function chispa(s, j, dx, dy, dz, o = {}) {
  const e = j.e; s.ps.push({ x: j.x + dx * (e.radio + 0.25), y: j.y + 0.95, z: j.z + dz * (e.radio + 0.25), vx: dx * e.vel, vy: dy * e.vel, vz: dz * e.vel, de: j.id, eq: j.eq, q: e.dano, r: e.tam, vida: 1.5, reb: e.rebota, per: e.persigue, exp: e.explota, atr: e.atraviesa, emp: e.empuje, ven: e.veneno, hie: e.hielo, guio: 0, rebo: 0, cruzo: 0, desv: 0, veces: 0, eco: false, visto: -1, roza: false, ultimo: -1, vistoDe: -1, nueva: 0, ...o });
}
function dispara(s, j) {
  const e = j.e; if (j.tiro > 0 || j.rec > 0 || j.atonta > 0 || j.rodOn > 0) return; const banda = j.anima ? 1 + e.banda + 0.15 : 1;
  j.tiro = e.cad / banda; j.balas--; if (e.cad < 0.3) usa(j, 'cad'); let q = e.dano * j.carga; if (j.carga > 1) { usa(j, 'menCarga'); j.carga = 1; }
  if (j.balas <= 0) { if (e.ultima > 1) { q *= e.ultima; usa(j, 'ultima'); } j.rec = e.recarga; if (e.recarga < 1) usa(j, 'recarga'); }
  if (e.nbal > 1) usa(j, 'nbal'); if (e.tam > 0.3) usa(j, 'tam');
  for (let i = 0; i < e.nbal; i++) { const g = (e.nbal > 1 ? (i - (e.nbal - 1) / 2) * e.disp : 0) + (azar(s) - 0.5) * 0.05, c = Math.cos(g), n = Math.sin(g), m = j.mira; chispa(s, j, m.x * c - m.z * n, m.y, m.x * n + m.z * c, { q }); }
  s.ev.push({ k: 'tiro', de: j.id }); if (j.disfraz) j.disfraz = 0;
  if (s.inter?.id === 'callen') j.fallo = true;
}
/** Lo que alcanzaría la soga si se tirara ahora: [prioridad, quién, dx, dz, distancia]. */
export function enlazables(s, j) {
  const e = j.e, m = j.mira, v = [];
  for (const o of [...s.js, ...s.cosas]) { if (o === j || !o.vivo || o.eq === j.eq && !o.k || o.de >= 0 || o.k === 'bandera' && o.eq === j.eq) continue; const dx = o.x - j.x, dz = o.z - j.z, d = h2(dx, dz); if (d < e.lazoL && d > 0.8 && (dx * m.x + dz * m.z) / d > (o.k ? 0.7 : 0.88) && veo(s, j, o)) v.push([d - (o.k ? 4 : 0), o, dx / d, dz / d, d]); }
  return v;
}
function laza(s, j) {
  const e = j.e; if (j.lazo > 0 || j.atonta > 0) return; const m = j.mira; if (s.inter?.id === 'lacen') { const x = s.inter.x - j.x, z = s.inter.z - j.z, d = h2(x, z) || 1; if (d < e.lazoL && (x * m.x + z * m.z) / d > 0.85) { j.volo = true; j.lazo = e.lazoCd; return; } }
  const v = enlazables(s, j); j.lazo = v.length ? e.lazoCd : 0.6; if (!v.length) return; v.sort((a, b) => a[0] - b[0]);
  if (e.lazoCd < 2.95) usa(j, 'lazoCd'); if (v.length > 1 && e.lazoN > 1) usa(j, 'lazoN');
  for (const [, o, dx, dz, d] of v.slice(0, e.lazoN)) {
    if (d > 10) usa(j, 'lazoL'); s.ev.push({ k: 'lazo', de: j.id, a: o.id ?? o.k }); if (e.lazoF > 13) usa(j, 'lazoF');
    if (o.k) { if (e.lazoAtonta > 0.3) { o.tieso = s.t + e.lazoAtonta; o.tiesoDe = j.eq; usa(j, 'lazoAtonta'); } if (['nudo', 'carreta', 'armadillo'].includes(o.k)) mueveCosa(s, o, j, -dx * e.lazoF * 1.4, -dz * e.lazoF * 1.4); else { o.vx = -dx * e.lazoF; o.vz = -dz * e.lazoF; } continue; }
    if (o.inmune > 0) continue;
    if (o.menOn > 0) { usa(o, 'menT'); o.menOn = 0; const f = e.lazoF; j.vx += dx * f; j.vz += dz * f; j.atonta = 0.25; premia(s, o, j.id, 'lazo'); continue; } // ¡MENTIRA!: el jalado sos vos
    const f = e.lazoF * o.e.firme; o.vx = -dx * f; o.vz = -dz * f; o.vy = Math.max(o.vy, 2.5); o.golT = 0.3; o.atonta = Math.max(o.atonta, e.lazoAtonta); o.toco = j.id; o.tocoT = 5; o.lazadoT = s.t; j.lazoT = s.t; if (o.disfraz) o.disfraz = 0; if (o.e.firme < 1) usa(o, 'firme');
    if (e.lazoAtonta > 0.3) usa(j, 'lazoAtonta'); if (o.lleva) suelta(s, o);
    if (e.lazoDano) { usa(j, 'lazoDano'); hiere(s, o, e.lazoDano, j.id, { tipo: 'lazo' }); }
    if (e.lazoRoba && !(o.robT > s.t)) { o.robT = s.t + 3; usa(j, 'lazoRoba'); // a nadie lo asaltan dos veces seguidas
      hiere(s, o, e.lazoRoba, j.id, { tipo: 'lazo' }); if (j.lleva?.k !== 'sombrero') j.hp = Math.min(e.vida, j.hp + e.lazoRoba); }
  }
}
function premia(s, j, a, q) {
  const e = j.e; j.nego = s.t; s.ev.push({ k: 'mentira', de: j.id, a, q }); if (e.menCd < 2.9) usa(j, 'menCd'); j.men = Math.min(j.men, e.menCd * 0.6);
  if (e.menCura) { j.hp = Math.min(e.vida, j.hp + e.menCura); usa(j, 'menCura'); } if (e.menEscudo) { j.esc = Math.max(j.esc, e.menEscudo); usa(j, 'menEscudo'); } if (e.menCarga > 1) j.carga = e.menCarga;
}
function niega(s, j) {
  if (j.men > 0 || j.atonta > 0) return; const e = j.e; j.men = e.menCd; j.menOn = e.menT; s.ev.push({ k: 'grita', de: j.id }); if (j.disfraz) j.disfraz = 0; if (s.inter?.id === 'callen') j.fallo = true;
  if (e.menOnda) { let n = 0; for (const v of s.js) if (v.vivo && v.eq !== j.eq) { const dx = v.x - j.x, dz = v.z - j.z, d = h2(dx, dz); if (d < e.menOnda) { hiere(s, v, 14, j.id, { dx: dx / (d || 1), dz: dz / (d || 1), emp: 11, tipo: 'grito' }); n++; } } for (const c of s.cosas) if (c.de < 0 && h2(c.x - j.x, c.z - j.z) < e.menOnda) { toca(s, c, j, j.x, j.z, e.menOnda, 14); n++; } if (n) usa(j, 'menOnda'); }
}

export function paso(s, entradas) {
  if (s.fin) return s; s.ev.length = 0; s.t += DT; const reg = REGLA[s.modo];
  if (s.t > reg.seg * 0.7) { s.verdad = lim((s.t - reg.seg * 0.7) / (reg.seg * 0.5), 0, 1); }
  for (const j of s.js) j.anima = false;
  for (const j of s.js) if (j.vivo && j.e.banda) { for (const o of s.js) if (o.vivo && o.eq === j.eq && h2(o.x - j.x, o.z - j.z) < 7) o.anima = true; usa(j, 'banda', DT); }
  s.vez = !s.vez; const orden = s.vez ? s.js : s.js.toReversed(); // nadie juega siempre primero
  for (const j of orden) {
    if (!j.vivo) { if (reg.revive && (j.revive -= DT) <= 0) { pon(s, j); s.ev.push({ k: 'vuelve', de: j.id }); } continue; }
    const e = j.e, i = s.modo === 'escondite' && j.busca && s.t < 5 ? {} : entradas?.[j.id] ?? piensa(s, j); if (s.inter?.id === 'quietos' && s.inter.t < 2 && (Math.abs(i.x ?? 0) + Math.abs(i.z ?? 0) > 0.2 || i.salta || i.rueda)) j.fallo = true; // cuenta lo que hacés, no lo que te empujan
    mueve(s, j, i);
    if (!j.vivo) continue;
    if (i.mira) { const n = h2(i.mira.x, i.mira.z) || 1; j.mira = { x: i.mira.x / n, y: lim(i.mira.y ?? 0, -1, 1), z: i.mira.z / n }; }
    if (i.niega) niega(s, j); if (i.laza) laza(s, j); if (i.dispara) dispara(s, j);
    for (const k of ['tiro', 'lazo', 'men', 'menOn', 'rod', 'susto', 'tocoT', 'golT', 'inmune', 'dolor', 'frio']) if (j[k] > 0) j[k] -= DT;
    if (j.atonta > 0) j.atonta -= DT; if (j.rec > 0 && (j.rec -= DT * (j.anima ? 1.2 : 1)) <= 0) j.balas = e.balas;
    if (e.regen && j.hp < e.vida && j.lleva?.k !== 'sombrero') { // el sombrero pesa: quien lo lleva no se cura
       j.hp = Math.min(e.vida, j.hp + e.regen * DT); usa(j, 'regen', DT); }
    if (j.ven > 0) { const q = Math.min(j.ven, 7 * DT); j.ven -= q; hiere(s, j, q, j.venDe, { tipo: 'veneno' }); }
    if (j.terco > 0 && (j.terco -= DT) <= 0) cae(s, j, 'terco');
    if (e.gallina && !j.disfraz && (j.galT -= DT) <= 0) { let b = null, m = 13; for (const v of s.js) if (v.vivo && v.eq !== j.eq && !v.disfraz) { const d = h2(v.x - j.x, v.z - j.z); if (d < m && veo(s, j, v)) { m = d; b = v; } } j.galT = b ? 1.15 : 0.3; if (b) { usa(j, 'gallina'); chispa(s, j, (b.x - j.x) / m, (b.y - j.y) / m, (b.z - j.z) / m, { q: 9, r: 0.18, emp: 2, exp: 0, ven: 0, hie: 0 }); } }
    if (e.nopal && (j.nopT -= DT) <= 0) { j.nopT = 8; s.nubes.push({ k: 'nopal', x: j.x, y: j.y, z: j.z, r: 9, eq: j.eq, de: j.id, t: 7, tiro: 0.4 }); usa(j, 'nopal'); }
    if (s.verdad > 0.02 && !['carreta', 'soga'].includes(s.modo) && h2(j.x, j.z) > s.R * (1.15 - s.verdad * 0.9)) hiere(s, j, 14 * DT, -1, { tipo: 'verdad' });
  }
  for (let i = 0; i < s.js.length; i++) for (let k = i + 1; k < s.js.length; k++) { const a = s.js[i], b = s.js[k]; if (!a.vivo || !b.vivo || Math.abs(a.y - b.y) > 1.5) continue; const dx = b.x - a.x, dz = b.z - a.z, d = h2(dx, dz) || 0.01, m = a.e.radio + b.e.radio; if (d < m) { const p = (m - d) / 2 / d; a.x -= dx * p; a.z -= dz * p; b.x += dx * p; b.z += dz * p; for (const [u, v, g] of [[a, b, 1], [b, a, -1]]) if (u.rodOn > 0 && u.eq !== v.eq && u.pego !== v.id) { u.pego = v.id; if (u.e.rodDano) { usa(u, 'rodDano'); hiere(s, v, u.e.rodDano, u.id, { dx: dx / d * g, dz: dz / d * g, emp: 9, tipo: 'rueda' }); } } pasaBomba(s, a, b); } }
  balas(s); nubes(s); reglas(s, reg); interrupcion(s);
  if (!s.fin && s.t >= reg.seg * 1.5) cierra(s);
  return s;
}
export function mueve(s, j, i) {
  const e = j.e; let v = e.mov * (j.susto > 0 ? 1 + e.susto : 1) * (j.frio > 0 ? 0.6 : 1) * (j.anima ? 1.1 : 1); if (j.lleva && j.lleva.k !== 'sombrero') { v *= 0.84 * e.acarreo; if (e.acarreo > 1) usa(j, 'acarreo', DT); } if (j.disfraz) v *= 0.55; if (e.mov > 6.5 || e.mov > 6 && e.rodCd < 1) usa(j, 'mov', DT * h2(j.vx, j.vz) / 12);
  let mx = i.x ?? 0, mz = i.z ?? 0; const n = h2(mx, mz); if (n > 1) { mx /= n; mz /= n; } if (s.inter?.id === 'contrario' && !entradaBot(i)) { mx = -mx; mz = -mz; }
  if (j.atonta > 0) mx = mz = 0;
  if (i.rueda && j.rod <= 0 && j.atonta <= 0 && n > 0.1) { j.rod = e.rodCd; j.rodOn = 0.32; j.pego = -1; j.rdx = mx / h2(mx, mz); j.rdz = mz / h2(mx, mz); s.ev.push({ k: 'rueda', de: j.id }); if (e.rodCd < 1.5) usa(j, 'rodCd'); if (e.rodNube) { s.nubes.push({ k: 'polvo', x: j.x, y: j.y, z: j.z, r: e.rodNube, eq: j.eq, de: j.id, t: 3 }); } if (e.rodDoble) { s.dobles.push({ x: j.x, y: j.y, z: j.z, eq: j.eq, de: j.id, t: 4, hp: 3 }); } }
  if (j.rodOn > 0) { j.rodOn -= DT; j.vx = j.rdx * 13; j.vz = j.rdz * 13; if (j.rodOn <= 0) { j.vx *= 0.45; j.vz *= 0.45; } }
  else if (s.modo !== 'pueblo' || j.golT <= 0 || j.piso) { const k = (j.golT > 0 ? 2.2 : j.piso ? 14 : 5) * (j.piso ? s.roce : 1) * DT; j.vx += lim(mx * v - j.vx, -99, 99) * Math.min(1, k); j.vz += (mz * v - j.vz) * Math.min(1, k); }
  if (i.salta && !j.apreto && j.atonta <= 0) { if (j.piso) { j.vy = e.salto; j.piso = false; j.saltos = e.saltos - 1; if (e.salto > 8) usa(j, 'salto'); } else if (j.saltos > 0) { j.vy = e.salto * 0.95; j.saltos--; usa(j, 'saltos'); } } j.apreto = !!i.salta;
  j.vy -= s.g * DT; const y0 = j.y; j.x += j.vx * DT; j.z += j.vz * DT; j.y += j.vy * DT;
  for (const c of s.cajas) { if (j.y + 1.5 < c.b || Math.max(j.y, y0) + 0.62 >= c.t) continue; const r = e.radio * 0.8, px = c.w + r - Math.abs(j.x - c.x), pz = c.d + r - Math.abs(j.z - c.z); if (px > 0 && pz > 0) { if (px < pz) { j.x += Math.sign(j.x - c.x || 1) * px; j.vx = 0; } else { j.z += Math.sign(j.z - c.z || 1) * pz; j.vz = 0; } j.choca = 0.2; } }
  if (j.choca > 0) j.choca -= DT;
  const f = suelo(s, j.x, j.z, Math.max(j.y, y0)); if (j.y <= f && j.vy <= 0 && f > -50) { j.y = f; j.vy = 0; j.piso = true; j.saltos = e.saltos - 1; } else if (j.y > f + 0.1) j.piso = false;
  if (!s.vacio) { const A = s.cajas[0], r = e.radio; j.x = lim(j.x, -A.w + r, A.w - r); j.z = lim(j.z, -A.d + r, A.d - r); }
  if (s.modo === 'pueblo') { for (const q of ARENAS.pueblo.saltos) if (j.piso && h2(j.x - q.x, j.z - q.z) < q.r && Math.abs(j.y - q.y) < 0.7) { j.vx = q.vx; j.vy = q.vy; j.vz = q.vz; j.golT = q.golT; j.piso = false; j.saltos = e.saltos; s.ev.push({ k: 'brinco', de: j.id }); } if (j.y < -9) { suelta(s, j); j.x = j.sx * 0.4; j.z = j.sz * 0.4 + 3; j.y = 16; j.vx = j.vz = j.vy = 0; j.inmune = 1; s.ev.push({ k: 'llueve', de: j.id }); } return; } // en el pueblo el que se cae, llueve
  if (j.y < -7) { if (j.resc > 0) { j.resc--; usa(j, 'rescate'); let b = null, m = 1e9; for (const c of s.cajas) if (!c.muro && !(c.cae >= 0)) { const d = h2(c.x - j.x, c.z - j.z); if (d < m) { m = d; b = c; } } if (b) { j.x = b.x; j.z = b.z; j.y = b.t + 3; j.vx = j.vz = 0; j.vy = 0; j.inmune = 0.8; return; } } if (j.e.terquedad && !j.terqUsada) { j.terqUsada = true; usa(j, 'terquedad'); j.vy = 17; j.saltos = 1; j.inmune = 0.5; const n = h2(j.x, j.z) || 1; j.vx = -j.x / n * 5; j.vz = -j.z / n * 5; return; } j.terco = 0; j.terqUsada = true; cae(s, j, 'vacio'); }
}
const entradaBot = (i) => i.bot;
function balas(s) {
  const orden = s.vez ? s.js : s.js.toReversed();
  for (const p of s.ps) {
    if (p.per) { let b = null, m = 11; for (const v of s.js) if (v.vivo && v.eq !== p.eq && !v.disfraz) { const d = h2(v.x - p.x, v.z - p.z); if (d < m && ((v.x - p.x) * p.vx + (v.z - p.z) * p.vz) > 0) { m = d; b = v; } } if (b) { const V = h2(p.vx, p.vy, p.vz), k = p.per * DT, D = h2(b.x - p.x, b.y + 0.8 - p.y, b.z - p.z) || 1; p.vx += ((b.x - p.x) / D * V - p.vx) * k; p.vy += ((b.y + 0.8 - p.y) / D * V - p.vy) * k; p.vz += ((b.z - p.z) / D * V - p.vz) * k; p.guio = 1; } }
    const N = Math.max(1, Math.ceil(h2(p.vx, p.vz) * DT / 0.5));
    for (let n = 0; n < N && p.vida > 0; n++) {
      p.x += p.vx * DT / N; p.y += p.vy * DT / N; p.z += p.vz * DT / N; const a = s.js[p.de];
      const c = dentro(s, p.x, p.y, p.z);
      if (c) { if (p.atr && !c.losa && c.t > 0.3) p.cruzo = 1; else if (p.reb > 0) { p.reb--; p.q *= 1.2; p.rebo = 1; const px = c.w - Math.abs(p.x - c.x), py = c.t - p.y, pz = c.d - Math.abs(p.z - c.z); if (py < px && py < pz) { p.vy = Math.abs(p.vy) + 0.5; p.y = c.t + 0.01; } else if (px < pz) { p.vx *= -1; p.x = c.x + Math.sign(p.x - c.x || 1) * (c.w + 0.05); } else { p.vz *= -1; p.z = c.z + Math.sign(p.z - c.z || 1) * (c.d + 0.05); } } else { muere(s, p, a); break; } }
      if (!s.vacio && (Math.abs(p.x) > s.cajas[0].w || Math.abs(p.z) > s.cajas[0].d)) { if (p.reb > 0) { p.reb--; p.q *= 1.2; p.rebo = 1; if (Math.abs(p.x) > s.cajas[0].w) { p.vx *= -1; p.x = lim(p.x, -s.cajas[0].w, s.cajas[0].w); } else { p.vz *= -1; p.z = lim(p.z, -s.cajas[0].d, s.cajas[0].d); } } else { muere(s, p, a); break; } }
      for (const d of s.dobles) if (d.eq !== p.eq && h2(d.x - p.x, d.z - p.z) < 0.6 + p.r && Math.abs(d.y + 0.8 - p.y) < 1) { usa(s.js[d.de], 'rodDoble'); if (--d.hp <= 0) d.t = 0; muere(s, p, a); break; }
      if (p.vida <= 0) break;
      for (const o of s.cosas) if (o.de < 0 && h2(o.x - p.x, o.z - p.z) < o.r + p.r && Math.abs(o.y - p.y) < 1.3 && ['nudo', 'carreta', 'armadillo'].includes(o.k)) { const V = h2(p.vx, p.vz) || 1; mueveCosa(s, o, a, p.vx / V * p.emp * 1.6, p.vz / V * p.emp * 1.6); if (a.e.empuje > 5) usa(a, 'empuje'); muere(s, p, a); break; }
      if (p.vida <= 0) break;
      for (const v of orden) {
        if (!v.vivo || v.eq === p.eq || v.rodOn > 0 || p.ultimo === v.id) continue; const dx = v.x - p.x, dz = v.z - p.z, al = v.e.radio * 1.7; if (Math.abs(p.y - v.y - al * 0.55) > al * 0.6 + p.r) continue; const d = h2(dx, dz), rad = v.lleva?.k === 'sombrero' ? Math.max(0.75, v.e.radio) : v.e.radio;
        if (v.e.desvia && d < 2.6 && !p.desv) { p.desv = 1; if (azar(s) < v.e.desvia) { usa(v, 'desvia'); const g = azar(s) < 0.5 ? 0.5 : -0.5, x = p.vx; p.vx = x * Math.cos(g) - p.vz * Math.sin(g); p.vz = x * Math.sin(g) + p.vz * Math.cos(g); } }
        if (rad < 0.5 && !p.roza && d < 0.5 + p.r && d >= rad + p.r) { p.roza = true; usa(v, 'radio'); }
        if (d < rad + p.r) {
          const q = p.veces < 3 && quienNiega(s, v); if (q) { p.veces++; const eco = !p.eco; p.eco = p.eco || q.e.menN > 1; // una bala hace eco una sola vez y se niega tres como mucho
            if (q !== v) usa(q, 'menR'); if (q.e.menT > 0.36) usa(q, 'menT'); premia(s, q, a.id, 'tiro'); const V = h2(p.vx, p.vy, p.vz), D = h2(a.x - p.x, a.y + 0.8 - p.y, a.z - p.z) || 1; for (let k = 1, n = eco ? q.e.menN : 1; k < n; k++) { const g = (k % 2 ? 1 : -1) * 0.16 * Math.ceil(k / 2), ux = (a.x - p.x) / D, uz = (a.z - p.z) / D; usa(q, 'menN'); s.ps.push({ ...p, eq: q.eq, de: q.id, vx: (ux * Math.cos(g) - uz * Math.sin(g)) * V, vy: (a.y + 0.8 - p.y) / D * V, vz: (ux * Math.sin(g) + uz * Math.cos(g)) * V, vida: 1.2, nueva: 1 }); } p.vx = (a.x - p.x) / D * V * 1.15; p.vy = (a.y + 0.8 - p.y) / D * V * 1.15; p.vz = (a.z - p.z) / D * V * 1.15; p.eq = q.eq; p.de = q.id; p.vida = 1.2; p.q *= 1.2; break; }
          let g = p.q; if (a.e.chisme && (v.mira.x * p.vx + v.mira.z * p.vz) > -0.8 * h2(p.vx, p.vz)) { g *= 1 + a.e.chisme; usa(a, 'chisme'); }
          const V = h2(p.vx, p.vz) || 1; if (p.guio) usa(a, 'persigue'); if (p.rebo) usa(a, 'rebota'); if (p.cruzo) usa(a, 'atraviesa'); if (p.hie) { v.frio = 1 + p.hie; usa(a, 'hielo'); } if (p.ven) { v.ven = Math.min(28, v.ven + p.ven); v.venDe = p.de; usa(a, 'veneno'); }
          v.disfraz = 0; hiere(s, v, g, p.de, { dx: p.vx / V, dz: p.vz / V, emp: p.emp }); s.ev.push({ k: 'pega', de: p.de, a: v.id }); if (s.bomba?.de === p.de && s.bomba.paso <= 0 && s.js[p.de].vivo) daBomba(s, v); if (s.inter?.id === 'sombreros') a.volo = true;
          if (p.atr && p.ultimo < 0) { p.ultimo = v.id; p.cruzo = 1; usa(a, 'atraviesa'); continue; }
          if (p.reb > 0) { let o = null, w = 10; for (const u of s.js) if (u.vivo && u !== v && u.eq === v.eq) { const D = h2(u.x - v.x, u.z - v.z); if (D < w) { w = D; o = u; } } if (o) { p.reb--; p.rebo = 1; p.ultimo = v.id; usa(a, 'rebota'); const V = h2(p.vx, p.vy, p.vz); p.vx = (o.x - v.x) / w * V; p.vz = (o.z - v.z) / w * V; p.vy = (o.y - v.y) / w * V; continue; } } // carambola
          muere(s, p, a); break;
        }
      }
    }
    if (s.inter?.id === 'disparen' && h2(p.x - s.inter.x, p.z - s.inter.z) < 1.1 + p.r) s.js[p.de].volo = true;
    p.vida -= DT;
  }
  s.ps = s.ps.filter(p => p.vida > 0);
}
const quienNiega = (s, v) => { if (v.menOn > 0) return v; for (const o of s.js) if (o.vivo && o.eq === v.eq && o.menOn > 0 && o.e.menR && h2(o.x - v.x, o.z - v.z) < o.e.menR) return o; return null; };
function muere(s, p, a) { p.vida = 0; if (p.exp) { usa(a, 'explota'); boom(s, p.x, p.y, p.z, p.exp, p.q * 0.6, p.de, p.emp * 1.2); } if (s.modo === 'mina') for (const l of s.cajas) if (l.cae < 0 && Math.abs(l.x - p.x) < l.w && Math.abs(l.z - p.z) < l.d && p.y < 0.4) l.cae = 1; }
function nubes(s) {
  for (const n of s.nubes) { n.t -= DT; if (n.k === 'polvo') { for (const v of s.js) if (v.vivo && v.eq !== n.eq && h2(v.x - n.x, v.z - n.z) < n.r) { if (v.frio <= 0.1) usa(s.js[n.de], 'rodNube'); v.frio = 0.5; } } else if ((n.tiro -= DT) <= 0) { n.tiro = 0.9; const o = { ...s.js[n.de], x: n.x, y: n.y, z: n.z }; let b = null, m = n.r; for (const v of s.js) if (v.vivo && v.eq !== n.eq && !v.disfraz) { const d = h2(v.x - n.x, v.z - n.z); if (d < m && veo(s, o, v)) { m = d; b = v; } } if (b) chispa(s, o, (b.x - n.x) / m, (b.y - n.y) / m, (b.z - n.z) / m, { q: 8, r: 0.18, emp: 2, exp: 0, ven: 0, hie: 0 }); } }
  s.nubes = s.nubes.filter(n => n.t > 0); for (const d of s.dobles) d.t -= DT; s.dobles = s.dobles.filter(d => d.t > 0);
}
function daBomba(s, v) { s.bomba.de = v.id; s.bomba.paso = 0.9; s.ev.push({ k: 'pasa', a: v.id }); }
function pasaBomba(s, a, b) { if (!s.bomba || s.bomba.paso > 0 || a.eq === b.eq) return; if (s.bomba.de === a.id) daBomba(s, b); else if (s.bomba.de === b.id) daBomba(s, a); }

export const punta = (s) => { const m = Math.max(...s.pts), q = s.pts.reduce((l, v, i) => v === m ? [...l, i] : l, []); return q; }; // quiénes van ganando
const cierra = (s, g = null) => { if (g === null && s.pts.length === 2 && s.pts[0] === s.pts[1]) { if (s.modo === 'bandera' && s.paseo[0] !== s.paseo[1]) g = s.paseo[0] > s.paseo[1] ? 0 : 1; if (s.modo === 'rodeo' && s.cosas[0].x) g = Math.sign(s.cosas[0].x) === s.js[0].lado ? 1 : 0; } // empate: más rato con los calzones ajenos, o el armadillo en campo contrario
  const q = punta(s); s.fin = { gana: g ?? (q.length > 1 ? q[Math.trunc(azar(s) * q.length)] : q[0]), empate: g === null && q.length > 1, t: s.t }; };
const queda = (viv) => { const q = []; viv.forEach((n, i) => { if (n) q.push(i); }); return q; };
function reglas(s, reg) {
  const viv = s.pts.map(() => 0); for (const j of s.js) if (j.vivo) viv[j.eq]++; const m = s.modo;
  for (const c of s.cosas) {
    if (c.de >= 0) { const j = s.js[c.de]; if (c.k === 'bandera') s.paseo[j.eq] += DT; c.x = j.x; c.z = j.z; c.y = j.y + 1.9; continue; }
    if (c.quieta > 0) c.quieta -= DT; const f = c.k === 'armadillo' ? 0.75 : c.k === 'nudo' || c.k === 'carreta' ? 1.6 : 4; c.vx -= c.vx * f * DT; c.vz -= c.vz * f * DT;
    c.x += c.vx * DT; if (!['nudo', 'carreta'].includes(c.k)) c.z += c.vz * DT; if (m === 'pueblo' && c.k === 'sombrero') { if (suelo(s, c.x, c.z, 9) < -5) { const M = ARENAS.pueblo.mesa; c.x = M.x; c.z = M.z; c.y = M.y + 0.8; c.vx = c.vz = 0; } } const A = m === 'pueblo' && c.k === 'sombrero' ? { w: 99, d: 99 } : s.cajas[0]; if (Math.abs(c.z) > A.d - c.r) { c.z = lim(c.z, -A.d + c.r, A.d - c.r); c.vz *= -0.8; } if (Math.abs(c.x) > A.w - c.r && (c.k !== 'armadillo' || m === 'pueblo')) { c.x = lim(c.x, -A.w + c.r, A.w - c.r); c.vx *= -0.8; }
    if (['saco', 'bandera', 'sombrero'].includes(c.k) && !(c.quieta > 0)) for (const j of s.vez ? s.js : s.js.toReversed()) if (j.vivo && !(j.terco > 0) && !j.lleva && h2(j.x - c.x, j.z - c.z) < c.r + j.e.radio + 0.3 && Math.abs(j.y - c.y) < 1.8) {
      if (c.k === 'bandera' && c.eq === j.eq) { if (Math.abs(c.x - c.casa) > 1) { c.x = c.casa; c.z = 0; c.vx = c.vz = 0; } continue; }
      if (c.k === 'saco' && Math.sign(c.x) === j.lado && Math.abs(c.x) > 12) continue; c.de = j.id; j.lleva = c; break;
    }
  }
  if (m === 'duelo' || m === 'mina') { const q = queda(viv); if (q.length < 2) cierra(s, q[0] ?? null); }
  if (m === 'mina' && !s.inter) for (const l of s.cajas) { if (l.cae < 0) { for (const j of s.js) if (j.vivo && j.piso && Math.abs(j.x - l.x) < l.w && Math.abs(j.z - l.z) < l.d) { l.peso = l.peso + DT; if (l.peso > 1.1) l.cae = 0.8; } if (s.verdad > 0 && h2(l.x, l.z) > 13 * (1 - s.verdad)) l.cae = 1; } else { l.cae -= DT; if (l.cae <= 0) l.fuera = true; } }
  if (m === 'mina') s.cajas = s.cajas.filter(l => !l.fuera);
  if (m === 'colina') { const q = s.pts.map(() => 0); for (const j of s.js) if (j.vivo && !(j.terco > 0) && j.y > 2.5 && h2(j.x, j.z) < 4) q[j.eq]++; const l = queda(q); if (l.length === 1) s.pts[l[0]] += DT; }
  if (m === 'soga' || m === 'carreta') {
    const c = s.cosas[0]; let f = 0; for (const j of s.js) if (j.vivo && h2(j.x - c.x, j.z - c.z) < 4 && j.atonta <= 0) { if (j.e.fuerza > 1) usa(j, 'fuerza', DT); f += (m === 'soga' ? j.lado : j.eq === s.ataca ? s.meta : -s.meta * 0.9) * (0.4 + 0.6 * j.e.fuerza); }
    if (m === 'soga') f *= 1.15 - 0.6 * Math.max(0, c.x * Math.sign(f)) / reg.meta; // cuanto más cerca de ganar, más pesa el gigante
    c.vx += f * (m === 'soga' ? 0.75 : 1.35) * DT; c.vx = lim(c.vx, -2.2, 2.2); s.pts = m === 'soga' ? [c.x * s.js[0].lado, -c.x * s.js[0].lado] : s.pts;
    if (m === 'soga') { for (const j of s.js) if (j.vivo && (s.t % 9) > 8.6) j.vx -= Math.sign(j.x) * 14 * DT; if ((s.t % 9) > 8.6) { c.vx *= 0.9; c.x *= 1 - 2.6 * DT; } if (Math.abs(c.x) >= reg.meta) cierra(s, Math.sign(c.x) === s.js[0].lado ? 0 : 1); else if (s.t > reg.seg) cierra(s); }
    else { const v = c.x * s.meta; if (v < -9) { c.x = -9 * s.meta; c.vx = 0; } if (v >= 8) cierra(s, s.ataca); else if (s.t > reg.seg) cierra(s, 1 - s.ataca); }
  }
  if (m === 'bandera') for (const j of s.js) if (j.lleva?.k === 'bandera' && Math.abs(j.x - j.lado * 13) < 2.5 && Math.abs(j.z) < 4) { const c = j.lleva; j.lleva = null; c.de = -1; c.x = c.casa; c.z = 0; s.pts[j.eq]++; s.ev.push({ k: 'punto', eq: j.eq }); }
  if (m === 'robo') { for (const j of s.js) if (j.lleva && j.x * j.lado > 14) { const c = j.lleva; j.lleva = null; c.de = -1; c.x = j.lado * 16; c.vx = c.vz = 0; c.quieta = 1; } s.pts = [0, 0]; for (const c of s.cosas) if (c.de < 0 && Math.abs(c.x) > 12.5) s.pts[Math.sign(c.x) === s.js[0].lado ? 0 : 1]++; if (s.t > reg.seg || Math.max(...s.pts) >= 6) cierra(s); if ((s.t % 14) > 13.6) for (const j of s.js) if (j.vivo && j.y > 1.2) hiere(s, j, 40 * DT, -1, { dx: -1, emp: 1, tipo: 'tunel' }); }
  if (m === 'sombrero') { const c = s.cosas[0]; if (c.de >= 0) s.pts[s.js[c.de].eq] += DT; }
  if (m === 'rodeo' || m === 'pueblo') { const c = s.cosas[0], A = s.cajas[0]; for (const j of s.js) if (j.vivo) { const dx = c.x - j.x, dz = c.z - j.z, d = h2(dx, dz) || 1, r = c.r + j.e.radio; if (d < r && j.y < 1.6) { c.x = j.x + dx / d * r; c.z = j.z + dz / d * r; const v = (4 + h2(j.vx, j.vz) * 0.9 + (j.rodOn > 0 ? 6 : 0)) * (0.6 + 0.4 * j.e.fuerza); if (j.e.fuerza > 1) usa(j, 'fuerza'); if (j.rodOn > 0 && j.e.rodDano) usa(j, 'rodDano'); c.vx = dx / d * v; c.vz = dz / d * v; } } const V = h2(c.vx, c.vz); if (V > 20) { c.vx *= 20 / V; c.vz *= 20 / V; } if (m === 'pueblo') corral(s, c); else if (Math.abs(c.x) > A.w - 0.4) { if (Math.abs(c.z) < 3) { s.pts[Math.sign(c.x) === s.js[0].lado ? 1 : 0]++; c.x = c.z = c.vx = c.vz = 0; for (const j of s.js) if (j.vivo) { j.x = j.sx; j.z = j.sz; j.vx = j.vz = 0; } } else { c.x = lim(c.x, -A.w + 0.4, A.w - 0.4); c.vx *= -0.8; } } }
  if (m === 'dinamita') { const b = s.bomba; b.paso -= DT; if (!s.inter) b.t -= DT; let v = s.js[b.de]; if (!v.vivo) { b.t = 0; } if (v.lazoT === s.t && b.paso <= 0) { const o = s.js.find(x => x.lazadoT === s.t && x.eq !== v.eq && x.vivo); if (o) { daBomba(s, o); v = o; } } if (b.t <= 0) { if (v.vivo) { v.esc = 0; v.inmune = 0; hiere(s, v, 200, -1, { tipo: 'bomba' }); } const q = s.js.filter(j => j.vivo && !j.terco); if (q.length) { b.de = q[Math.trunc(azar(s) * q.length)].id; b.t = Math.max(4.5, 8 - s.t * 0.06); b.paso = 0.5; } } const w = s.pts.map(() => 0); for (const j of s.js) if (j.vivo) w[j.eq]++; const l = queda(w); if (l.length < 2) cierra(s, l[0] ?? null); }
  if (m === 'escondite') { for (const j of s.js) if (j.vivo && !j.busca) { if (h2(j.vx, j.vz) < 0.6) j.quieto = j.quieto + DT; else j.quieto = 0; if (!j.disfraz && j.quieto > 1.1) { j.disfraz = 1; } } const esc = s.js.filter(j => !j.busca), eq = esc[0].eq; if (!viv[eq]) cierra(s, 1 - eq); else if (!viv[1 - eq] || s.t > reg.seg) cierra(s, eq); }
  if (reg.meta && !['soga', 'carreta', 'robo'].includes(m) && !s.fin && s.pts.some(p => p >= reg.meta)) cierra(s);
  if (!s.fin && reg.revive && s.t > reg.seg && punta(s).length === 1 && !['carreta'].includes(m)) cierra(s);
}
/** La cancha del pueblo: dos porterías y un armadillo que no sale de ahí. */
function corral(s, c) { const q = ARENAS.pueblo.cancha, x = c.x - q.x, z = c.z - q.z; if (Math.abs(x) > q.w && Math.abs(z) < 2.2) { s.ev.push({ k: 'golPueblo', lado: Math.sign(x) }); c.x = q.x; c.z = q.z; c.vx = c.vz = 0; return; } if (Math.abs(x) > q.w) { c.x = q.x + Math.sign(x) * q.w; c.vx *= -0.8; } if (Math.abs(z) > q.d) { c.z = q.z + Math.sign(z) * q.d; c.vz *= -0.8; } }
// ¡Interrupción!: el árbitro solo mira cuerpos y sucesos, por eso cabe en cualquier modo.
function interrupcion(s) {
  if (s.interrumpe && !s.inter && !s.huboInter && s.t > 3) { const I = INTERRUPCIONES.find(i => i.id === s.interrumpe); s.huboInter = true; let x = 0, z = 0; for (let k = 0; k < 40; k++) { x = (azar(s) - 0.5) * s.R * 1.2; z = (azar(s) - 0.5) * 11; const f = suelo(s, x, z, 9); if (f > -5 && f < 1.2) break; } s.inter = { id: I.id, t: I.seg, x, z, y: suelo(s, x, z, 9) + 1 }; for (const j of s.js) { j.fallo = false; j.volo = false; j.nego = -9; j.lazoT = -9; j.rodoI = false; } s.ev.push({ k: 'interrupcion', id: I.id }); }
  const n = s.inter; if (!n) return; n.t -= DT; const I = INTERRUPCIONES.find(i => i.id === n.id), t0 = I.seg - n.t;
  for (const j of s.js) if (j.vivo) { const v = h2(j.vx, j.vz); if (n.id === 'corran' && t0 > 1 && v < 1 && j.atonta <= 0) { j.lento = j.lento + DT; if (j.lento > 0.7) j.fallo = true; } if (j.rodOn > 0 && n.t < 1.2) j.rodoI = true; if (n.id === 'nieguen' && n.t < 0.5 && j.menOn > 0) j.volo = true; }
  if (n.t > 0) return; const pl = punta(s), lider = pl.length > 1 ? null : pl[0];
  for (const j of s.js) { if (!j.vivo) continue; const cerca = Math.min(...s.js.filter(o => o !== j && o.vivo).map(o => h2(o.x - j.x, o.z - j.z)), 99), eq = h2(j.x - n.x, j.z - n.z) < 2; const ok = { quietos: !j.fallo, corran: !j.fallo, salten: !j.piso, rueden: j.rodoI, nieguen: j.volo, callen: !j.fallo, disparen: j.volo, sombreros: j.volo, lacen: j.volo, jalen: j.lazoT > 0, juntos: cerca < 3.5, lejos: cerca > 4, marca: eq, sombra: eq, contrario: eq, mira: lider === null || s.js.some(o => o.eq !== j.eq && o.vivo && ((o.x - j.x) * j.mira.x + (o.z - j.z) * j.mira.z) / (h2(o.x - j.x, o.z - j.z) || 1) > 0.8) }[n.id]; s.gano.push([j.id, !!ok]); if (ok) { j.hp = Math.min(j.e.vida, j.hp + 25); j.rod = j.lazo = j.men = 0; } }
  s.ev.push({ k: 'finInter', id: n.id }); s.inter = null;
}
/** Juega entera una partida de bots. */
export function juega(o) { const s = crea(o); while (!s.fin) paso(s); return s; }
