// Un cuento: capítulos seguidos hasta que alguien junta las páginas. Puro: decide qué toca y quién pone pretexto; no simula ni dibuja.
import { MODOS, PRETEXTOS, INTERRUPCIONES, RUMORES, FAMOSOS } from './datos.js';
import { azar } from './sim.js';

export const TODOS = MODOS.filter(m => m.equipos === 'todos').map(m => m.id);
export const REGLAS = { modo: 'bandos', porBando: 2, paginas: 5, mana: 'normal', lugares: 'todos', interrupciones: true, rumores: true, ritmo: 1 };
export const MANA = { mansos: 0.4, normal: 0.7, bravos: 1 };
const P = Object.fromEntries(PRETEXTOS.map(p => [p.id, p])), uno = (c, l) => l[Math.trunc(azar(c) * l.length)];

/** La cámara es regla del modo, no preferencia: en una partida todos ven con la misma vista y el mismo campo. En el pueblo, cada quien la suya. */
export const CAMARAS = { duelo: 'primera', colina: 'media', nubes: 'lejos', soga: 'media', carreta: 'media', bandera: 'cerca', escondite: 'primera', robo: 'cerca', dinamita: 'media', sombrero: 'lejos', rodeo: 'lejos', mina: 'maqueta' }, CAMPO = 72;
/** Limpia lo que llega de fuera: nadie manda reglas raras por la red. */
export function reglas(r = {}) {
  const q = { ...REGLAS }, ok = (k, l) => { if (l.includes(r[k])) q[k] = r[k]; };
  ok('modo', ['bandos', 'todos']); ok('porBando', [1, 2]); ok('paginas', [2, 3, 5]); ok('mana', Object.keys(MANA)); ok('interrupciones', [true, false]); ok('rumores', [true, false]); ok('ritmo', [0.6, 0.8, 1]); ok('lugares', ['todos', ...(q.modo === 'todos' ? TODOS : MODOS.map(m => m.id))]); // calzones y carreta necesitan dos bandos
  return q;
}
/** Cómo se puede repartir la mesa según cuánta gente hay. Los bots completan; todos contra todos son siempre cuatro. */
export const REPARTOS = [{ id: 'uno', nombre: '1 contra 1', modo: 'bandos', porBando: 1, hasta: 2 }, { id: 'dos', nombre: '2 contra 2', modo: 'bandos', porBando: 2, hasta: 4 }, { id: 'todos', nombre: 'Todos contra todos', modo: 'todos', porBando: 2, hasta: 4 }];
export const repartos = (gente) => REPARTOS.filter(r => gente <= r.hasta);
/** La regla pedida si cabe la gente; si no, dos contra dos. */
export const reparte = (g, gente) => repartos(gente).some(r => r.modo === g.modo && (g.modo === 'todos' || r.porBando === g.porBando)) ? g : { ...g, modo: 'bandos', porBando: 2 };
/** asientos: [{ eq }] en orden. Con todos contra todos cada quien es su bando. */
export function abre({ semilla = 1, reglas: r, asientos }) {
  const n = Math.max(...asientos.map(a => a.eq)) + 1;
  return { r: semilla * 104729 + 7, reglas: reglas(r), cap: 0, marca: Array(n).fill(0), eqs: asientos.map(a => a.eq), mano: asientos.map(() => []), bolsa: [], ultimo: null, ultInter: null, historia: [], gana: null, famosos: [], cartel: asientos.map(() => null), tumbo: asientos.map(() => ({})), aporte: asientos.map(() => 0), extra: {} };
}
/** Opciones para crea() del capítulo que sigue. */
export function capitulo(c) {
  const g = c.reglas, lista = g.lugares !== 'todos' ? [g.lugares] : g.modo === 'todos' ? TODOS : MODOS.map(m => m.id);
  if (!c.bolsa.length) { c.bolsa = [...lista]; for (let i = c.bolsa.length - 1; i > 0; i--) { const k = Math.trunc(azar(c) * (i + 1)); [c.bolsa[i], c.bolsa[k]] = [c.bolsa[k], c.bolsa[i]]; } if (c.cap === 0 && c.bolsa.includes('duelo')) { c.bolsa = c.bolsa.filter(x => x !== 'duelo'); c.bolsa.push('duelo'); } else if (c.bolsa.length > 1 && c.bolsa.at(-1) === c.ultimo) c.bolsa.unshift(c.bolsa.pop()); }
  const modo = c.bolsa.pop(); c.cap++; c.ultimo = modo; encarga(c, modo);
  const final = c.marca.some(m => m === g.paginas - 1) && c.cap > 3, nr = !g.rumores || c.cap < 4 ? 0 : final ? 2 : azar(c) < 0.5 ? 1 : 0, rumores = []; while (rumores.length < nr) { const x = uno(c, RUMORES).id; if (!rumores.includes(x)) rumores.push(x); }
  let inter = null; if (g.interrupciones && c.cap > 1 && azar(c) < 0.6) { do inter = uno(c, INTERRUPCIONES).id; while (inter === c.ultInter); c.ultInter = inter; }
  const bandos = c.marca.map(() => []), orden = []; c.eqs.forEach((eq, i) => { orden.push([eq, bandos[eq].length]); bandos[eq].push([...c.mano[i]]); });
  let base = 0; const pos = bandos.map(b => { const q = base; base += b.length; return q; }); // la simulación numera por bando
  return { modo, final, asiento: orden.map(([eq, k]) => pos[eq] + k), op: { modo, semilla: Math.trunc(azar(c) * 1e6), bandos, rumores, interrumpe: inter, cruza: bandos.length === 2 && azar(c) < 0.5, mana: MANA[g.mana] } };
}
/** Anota quién ganó. Devuelve a quiénes les toca poner pretexto y con qué opciones. */
export function cierra(c, gana, modo) {
  c.marca[gana]++; c.historia.push({ modo, gana, dichos: [] }); c.extra = {};
  if (c.marca[gana] >= c.reglas.paginas) { c.gana = gana; c.cartel.fill(null); return []; }
  clava(c, gana);
  return c.eqs.map((eq, i) => eq === gana ? null : { i, tres: tres(c, i) }).filter(Boolean);
}
/** Tres cartas: una que combine con lo que ya trae, si existe, y familias distintas. */
export function tres(c, i, n = 3) {
  const ya = c.mano[i], libres = PRETEXTOS.filter(p => !ya.includes(p.id)), q = [], combo = FAMOSOS.flatMap(f => f.de.some(x => ya.includes(x)) ? f.de.filter(x => !ya.includes(x)) : []);
  if (combo.length && azar(c) < 0.55) q.push(uno(c, combo));
  for (let k = 0; q.length < n && k < 80; k++) { const p = uno(c, libres); if (!q.includes(p.id) && (k > 40 || !q.some(x => P[x].familia === P[p.id].familia))) q.push(p.id); }
  return q;
}
// ── «Se busca»: quien pierde queda con un cartel contra el rival que más lo tumbó. Cobrarlo da una carta más, nunca una página.
/** Cada encargo es un dato: cuántas veces, qué dice, en qué lugares no viene al caso y qué suceso lo cumple ([quién, contra quién]). Cambiar los verbos del juego es cambiar esta tabla. */
export const ENCARGOS = {
  tumba: { n: 1, hacer: 'Tumbalo una vez', no: ['rodeo', 'carreta'], cumple: e => e.k === 'cae' && [e.por, e.de] },
  laza: { n: 2, hacer: 'Lazalo dos veces', no: [], cumple: e => e.k === 'lazo' && [e.de, e.a] },
  devuelve: { n: 1, hacer: 'Devolvele un tiro', no: [], cumple: e => e.k === 'mentira' && e.q === 'tiro' && [e.de, e.a] },
}, POR_CABEZA = 2, APORTE = { pega: 1, lazo: 1, mentira: 1 };
export const encargosDe = (modo) => Object.keys(ENCARGOS).filter(k => !ENCARGOS[k].no.includes(modo));
/** Al empezar un capítulo: a cada cartel, un encargo que se pueda cumplir ahí, y las cuentas en cero. */
function encarga(c, modo) { const l = encargosDe(modo); c.cartel.forEach((q, i) => { if (!q) return; if (!l.includes(q.hacer)) q.hacer = l[(c.cap + i * 2) % l.length]; q.va = 0; q.cobrado = false; }); c.tumbo = c.eqs.map(() => ({})); c.aporte.fill(0); }
/** Un suceso de la simulación con números de asiento. Devuelve quién acaba de cobrar, o -1. */
export function anota(c, e) {
  const rival = (a, b) => a >= 0 && b >= 0 && a !== b && c.eqs[a] !== c.eqs[b]; let r = -1;
  if (e.k === 'cae' && rival(e.de, e.por)) { c.tumbo[e.de][e.por] = (c.tumbo[e.de][e.por] ?? 0) + 1; c.aporte[e.por] += 3; } else if (APORTE[e.k] && rival(e.de, e.a)) c.aporte[e.de] += APORTE[e.k];
  for (const id in ENCARGOS) { const p = ENCARGOS[id].cumple(e); if (!p || !rival(p[0], p[1])) continue; const k = c.cartel[p[0]]; if (k && !k.cobrado && k.a === p[1] && k.hacer === id && ++k.va >= ENCARGOS[id].n) { k.cobrado = true; r = p[0]; } }
  return r;
}
/** Al cerrar: lo cobrado pasa a carta extra; la deuda con quien volvió a ganar crece; los demás perdedores estrenan cartel. */
function clava(c, gana) {
  const viejos = c.cartel, carga = {}, pon = (i, q) => { c.cartel[i] = q; carga[q.a] = (carga[q.a] ?? 0) + 1; }; c.cartel = c.eqs.map(() => null); viejos.forEach((q, i) => { if (q?.cobrado) c.extra[i] = q.deuda; });
  const pierden = c.eqs.map((eq, i) => i).filter(i => c.eqs[i] !== gana); for (const i of pierden) { const q = viejos[i]; if (q && !q.cobrado && c.eqs[q.a] === gana) pon(i, { ...q, deuda: q.deuda + 1 }); }
  for (const i of pierden) { if (c.cartel[i]) continue; const l = c.eqs.map((_, a) => a).filter(a => c.eqs[a] !== c.eqs[i] && (carga[a] ?? 0) < POR_CABEZA), t = (a) => c.tumbo[i][a] ?? 0, g = (a) => c.eqs[a] === gana ? 1 : 0; l.sort((a, b) => t(b) - t(a) || g(b) - g(a) || c.aporte[b] - c.aporte[a] || a - b); if (l.length) pon(i, { a: l[0], deuda: 1, hacer: null, va: 0, cobrado: false }); }
}
/** Las cartas de quien cobró: una más para escoger por cada vez que la deuda creció, hasta cinco. */
export const premio = (c, i) => tres(c, i, Math.min(5, 2 + c.extra[i]));
export function dice(c, i, id) {
  if (!P[id] || c.mano[i].includes(id)) return null; c.mano[i].push(id); c.historia.at(-1)?.dichos.push([i, id]);
  const f = FAMOSOS.find(f => f.de.includes(id) && f.de.every(x => c.mano[i].includes(x))); if (f) c.famosos.push([i, f.id]); return f ?? true;
}
