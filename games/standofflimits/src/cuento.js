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
  return { r: semilla * 104729 + 7, reglas: reglas(r), cap: 0, marca: Array(n).fill(0), eqs: asientos.map(a => a.eq), mano: asientos.map(() => []), bolsa: [], ultimo: null, ultInter: null, historia: [], gana: null, famosos: [] };
}
/** Opciones para crea() del capítulo que sigue. */
export function capitulo(c) {
  const g = c.reglas, lista = g.lugares !== 'todos' ? [g.lugares] : g.modo === 'todos' ? TODOS : MODOS.map(m => m.id);
  if (!c.bolsa.length) { c.bolsa = [...lista]; for (let i = c.bolsa.length - 1; i > 0; i--) { const k = Math.trunc(azar(c) * (i + 1)); [c.bolsa[i], c.bolsa[k]] = [c.bolsa[k], c.bolsa[i]]; } if (c.cap === 0 && c.bolsa.includes('duelo')) { c.bolsa = c.bolsa.filter(x => x !== 'duelo'); c.bolsa.push('duelo'); } else if (c.bolsa.length > 1 && c.bolsa.at(-1) === c.ultimo) c.bolsa.unshift(c.bolsa.pop()); }
  const modo = c.bolsa.pop(); c.cap++; c.ultimo = modo;
  const final = c.marca.some(m => m === g.paginas - 1) && c.cap > 3, nr = !g.rumores || c.cap < 4 ? 0 : final ? 2 : azar(c) < 0.5 ? 1 : 0, rumores = []; while (rumores.length < nr) { const x = uno(c, RUMORES).id; if (!rumores.includes(x)) rumores.push(x); }
  let inter = null; if (g.interrupciones && c.cap > 1 && azar(c) < 0.6) { do inter = uno(c, INTERRUPCIONES).id; while (inter === c.ultInter); c.ultInter = inter; }
  const bandos = c.marca.map(() => []), orden = []; c.eqs.forEach((eq, i) => { orden.push([eq, bandos[eq].length]); bandos[eq].push([...c.mano[i]]); });
  let base = 0; const pos = bandos.map(b => { const q = base; base += b.length; return q; }); // la simulación numera por bando
  return { modo, final, asiento: orden.map(([eq, k]) => pos[eq] + k), op: { modo, semilla: Math.trunc(azar(c) * 1e6), bandos, rumores, interrumpe: inter, cruza: bandos.length === 2 && azar(c) < 0.5, mana: MANA[g.mana] } };
}
/** Anota quién ganó. Devuelve a quiénes les toca poner pretexto y con qué opciones. */
export function cierra(c, gana, modo) {
  c.marca[gana]++; c.historia.push({ modo, gana, dichos: [] });
  if (c.marca[gana] >= c.reglas.paginas) { c.gana = gana; return []; }
  return c.eqs.map((eq, i) => eq === gana ? null : { i, tres: tres(c, i) }).filter(Boolean);
}
/** Tres cartas: una que combine con lo que ya trae, si existe, y familias distintas. */
export function tres(c, i) {
  const ya = c.mano[i], libres = PRETEXTOS.filter(p => !ya.includes(p.id)), q = [], combo = FAMOSOS.flatMap(f => f.de.some(x => ya.includes(x)) ? f.de.filter(x => !ya.includes(x)) : []);
  if (combo.length && azar(c) < 0.55) q.push(uno(c, combo));
  for (let k = 0; q.length < 3 && k < 80; k++) { const p = uno(c, libres); if (!q.includes(p.id) && (k > 40 || !q.some(x => P[x].familia === P[p.id].familia))) q.push(p.id); }
  return q;
}
export function dice(c, i, id) {
  if (!P[id] || c.mano[i].includes(id)) return null; c.mano[i].push(id); c.historia.at(-1)?.dichos.push([i, id]);
  const f = FAMOSOS.find(f => f.de.includes(id) && f.de.every(x => c.mano[i].includes(x))); if (f) c.famosos.push([i, f.id]); return f ?? true;
}
