import test from 'node:test';
import assert from 'node:assert/strict';
import { Anfitrion, CUPO } from '../src/juego/anfitrion.js';
import { Local, Remoto } from '../src/juego/partido.js';
import { createRooms } from '../../downcastle/server/room.js';
import { abre, capitulo, cierra, dice, reglas, repartos, tres, TODOS, CAMARAS } from '../src/cuento.js';
import { MODOS, PRETEXTOS } from '../src/datos.js';
import { ARENAS } from '../src/arenas.js';
import { crea, paso, juega, h2, suelo } from '../src/sim.js';
import { piensa } from '../src/bot.js';

const asientos = (n, todos) => Array.from({ length: n }, (_, i) => ({ eq: todos ? i : i % 2 }));
test('un cuento entero llega a su final, en bandos y todos contra todos', () => {
  for (const modo of ['bandos', 'todos']) for (let k = 0; k < 6; k++) { const c = abre({ semilla: k + 1, reglas: { modo, paginas: 3 }, asientos: asientos(4, modo === 'todos') }), vistos = []; while (c.gana == null) { const { op } = capitulo(c); vistos.push(op.modo); if (modo === 'todos') assert.ok(TODOS.includes(op.modo)); const s = juega(op); for (const { i, tres } of cierra(c, s.fin.gana, op.modo)) { assert.equal(new Set(tres).size, 3); assert.notEqual(c.eqs[i], s.fin.gana); dice(c, i, tres[0]); } assert.ok(vistos.length < 14); } assert.equal(vistos[0], 'duelo'); for (let i = 1; i < vistos.length; i++) assert.notEqual(vistos[i], vistos[i - 1]); }
});
test('las reglas que llegan de la red no se creen', () => { const r = reglas({ modo: 'x', porBando: 99, paginas: 1e9, mana: '__proto__', ritmo: 0, lugares: 'nada' }); assert.deepEqual([r.modo, r.porBando, r.paginas, r.mana, r.ritmo, r.lugares], ['bandos', 2, 5, 'normal', 1, 'todos']); });
test('las tres cartas nunca repiten lo que ya se trae', () => { const c = abre({ semilla: 4, asientos: asientos(2) }); c.mano[0] = PRETEXTOS.slice(0, 40).map(p => p.id); for (let k = 0; k < 40; k++) for (const id of tres(c, 0)) assert.ok(!c.mano[0].includes(id)); });
test('todos contra todos: gana cualquiera y las cuentas cuadran', () => { for (const modo of TODOS) { const g = [0, 0, 0, 0]; for (let k = 0; k < 24; k++) { const s = juega({ modo, semilla: k, bandos: [[[]], [[]], [[]], [[]]] }); assert.ok(s.fin.gana >= 0 && s.fin.gana < 4); g[s.fin.gana]++; } assert.ok(g.filter(Boolean).length >= 3, `${modo}: ${g}`); } });
test('el pueblo no se rompe ni se acaba, y sus saltos llegan a donde dicen', () => {
  const op = { modo: 'pueblo', semilla: 3, bandos: [[[]], [[]], [[]], [[]], [[], []]] };
  { const s = crea(op); for (let i = 0; i < 30 * 60; i++) { paso(s, { 4: {}, 5: {} }); for (const j of s.js) assert.ok(Number.isFinite(j.x + j.y + j.z)); } assert.equal(s.fin, null); }
  const llega = (n, x, z, y) => { const s = crea(op), q = ARENAS.pueblo.saltos[n], j = s.js[0]; Object.assign(j, { x: q.x, z: q.z, y: q.y }); for (let i = 0; i < 150; i++) { paso(s, Object.fromEntries(s.js.map(j => [j.id, {}]))); if (i > 20 && j.piso) break; } assert.ok(j.piso && Math.abs(j.y - y) < 0.1 && h2(j.x - x, j.z - z) < 7, `salto ${n}: ${j.x.toFixed(1)}, ${j.y.toFixed(1)}, ${j.z.toFixed(1)}`); };
  llega(0, 0, -34, 6); llega(1, 37, 2, 3); llega(2, -37, 4, 3); llega(3, 0, 5, 0);
});
test('caerse del pueblo es llover, no morirse', () => { const s = crea({ modo: 'pueblo', semilla: 1, bandos: [[[]]] }), j = s.js[0]; j.x = 60; for (let i = 0; i < 120; i++) paso(s, { 0: {} }); assert.ok(j.vivo && j.piso && j.y >= 0); });

// Una sala de verdad (room.js) con retardo, sin navegador
function sala(n, ms = 60) {
  const rooms = createRooms({ setTimer: () => 0, clearTimer: () => {} }), cola = []; let ahora = 0; const luego = (f) => cola.push([ahora + ms / 2000, f]), clientes = [];
  const a = new Anfitrion({ semilla: 9 }), h = rooms.connect({ send: (t) => { const m = JSON.parse(t); if (m.t === 'from') luego(() => m.m.t === 'hola' ? a.entra(m.id, m.m) : a.recibe(m.id, m.m)); else if (m.t === 'peer' && !m.on) a.sale(m.id); }, close() {} }, { code: 'ABCD', create: true, pid: 'h', max: CUPO }); a.entra(1, { nombre: 'Ana' }); let peso = 0; a.manda = (id, m) => { const t = JSON.stringify(id == null ? { m } : { to: id, m }); peso = Math.max(peso, t.length); h.message(t); };
  const mete = (k) => { const q = { r: null, x: null }; q.x = rooms.connect({ send: (t) => { const m = JSON.parse(t); if (m.t === 'welcome') q.r = new Remoto(m.id, o => luego(() => q.x.message(JSON.stringify(o)))); else luego(() => q.r.recibe(m)); }, close() { q.fuera = true; } }, { code: 'ABCD', pid: `p${k}` }); if (q.r) q.x.message(JSON.stringify({ t: 'hola', nombre: `P${k}` })); clientes.push(q); return q; };
  for (let k = 1; k < n; k++) mete(k);
  const loc = new Local(a, 1), corre = (seg, mando = () => ({})) => { for (let t = 0; t < seg; t += 1 / 60) { ahora += 1 / 60; for (let i = 0; i < cola.length;) if (cola[i][0] <= ahora) cola.splice(i, 1)[0][1](); else i++; loc.avanza(1 / 60, mando(loc, 0) ?? {}); clientes.forEach((q, i) => { if (q.r?.s && !q.fuera) q.r.avanza(1 / 60, mando(q.r, i + 1) ?? {}); }); } };
  return { a, loc, clientes, corre, mete, get peso() { return peso; } };
}
const botin = (r) => { const j = r.s.js[r.yo]; return j?.vivo ? { ...piensa(r.s, j), bot: false } : {}; };
test('cuatro personas en línea juegan un cuento entero y todas ven lo mismo', () => {
  const S = sala(4); S.corre(1); assert.equal(S.loc.estado.gente.length, 4); assert.equal(new Set(S.clientes.map(q => q.r.yo)).size, 3); S.loc.manda({ t: 'empieza', reglas: { paginas: 2, mana: 'mansos' } }); let caps = 0, peor = 0, fases = new Set();
  for (let k = 0; k < 900 && S.a.fase !== 'final'; k++) { S.corre(0.5, botin); fases.add(S.a.fase); for (const q of S.clientes) { const e = q.r.estado; if (e.fase === 'pretextos' && e.elige[e.asientos.findIndex(a => a.de === q.r.id)]) q.r.manda({ t: 'elige', p: e.elige[e.asientos.findIndex(a => a.de === q.r.id)][1] }); if (S.a.fase === 'juego' && q.r.clave === S.a.clave && q.r.yo >= 0 && !S.a.s.fin) { const A = S.a.s.js[q.r.yo], B = q.r.s.js[q.r.yo]; if (A.vivo && B.vivo && A.golT <= 0 && A.atonta <= 0 && A.inmune <= 0) { caps++; const d = h2(A.x - B.x, A.z - B.z); if (d > 2.2) peor++; } } } }
  assert.equal(S.a.fase, 'final'); for (const f of ['anuncio', 'juego', 'fin', 'pretextos']) assert.ok(fases.has(f), f); S.corre(0.5); for (const q of S.clientes) { assert.equal(q.r.estado.fase, 'final'); assert.deepEqual(q.r.estado.marca, S.a.c.marca); } assert.ok(peor / caps < 0.06, `predicción lejos ${peor} de ${caps}`); assert.ok(S.peso < 16000, `mensaje de ${S.peso}`);
});
test('quien se cae de la conexión deja un bot y vuelve a su lugar', () => {
  const S = sala(2); S.corre(1); S.loc.manda({ t: 'empieza', reglas: { paginas: 5 } }); S.corre(6, botin); const q = S.clientes[0], lugar = S.a.asientos.findIndex(a => a.de === q.r.id); assert.ok(lugar >= 0); q.x.close(); q.fuera = true; S.corre(3, botin); assert.equal(S.a.gente.get(q.r.id).conectado, false); const n = S.mete(1); S.corre(1, botin); assert.equal(n.r.id, q.r.id); assert.equal(S.a.asientos.findIndex(a => a.de === n.r.id), lugar); assert.ok(S.a.gente.get(n.r.id).conectado);
});
test('entrar tarde toma el lugar de un bot, y el quinto no cabe', () => { const S = sala(1); S.loc.manda({ t: 'empieza', reglas: {} }); S.corre(5); const q = [1, 2, 3].map(k => S.mete(k)); S.corre(1); for (const x of q) assert.ok(x.r.yo >= 0); assert.ok(S.a.asientos.every(a => a.de != null)); assert.ok(S.mete(9).fuera); });
test('duelo y mina se ganan a dos caídas', () => { for (const m of ['duelo', 'mina']) { const S = sala(1); S.loc.manda({ t: 'empieza', reglas: { lugares: m, paginas: 2 } }); let caidas = 0, antes = ''; for (let k = 0; k < 900 && S.a.fase !== 'fin'; k++) { S.corre(0.25, botin); if (S.a.fase === 'caida' && antes !== 'caida') caidas++; antes = S.a.fase; } assert.equal(S.a.fase, 'fin'); assert.equal(Math.max(...S.a.caidas), 2); assert.ok(caidas >= 1 && caidas <= 2); assert.equal(S.a.c.marca.reduce((a, b) => a + b), 1); } });
test('basura por la red no tumba al anfitrión', () => { const S = sala(2); S.corre(1); const id = S.clientes[0].r.id; for (const m of [null, 5, {}, { t: 'e', n: 1e9, e: [NaN, 'x', {}, null, 1e99, 'z'] }, { t: 'e', n: 'a' }, { t: 'elige', p: '__proto__' }, { t: 'prueba', ids: 'hola' }, { t: 'prueba', ids: ['olfato', 'olfato', 'nada', 'trio', 'eco', 'reloj'] }, { t: 'frase', f: 1e9 }, { t: 'usa', q: {} }, { t: 'empieza', reglas: { paginas: 2 } }, { t: 'yo', nombre: '<b>x</b>'.repeat(50), cuentero: 'zzz' }]) S.a.recibe(id, m); S.corre(1); assert.equal(S.a.fase, 'pueblo'); assert.ok(S.a.s.js.every(j => Number.isFinite(j.x + j.y + j.z))); assert.ok(!/[<>]/.test(S.a.gente.get(id).nombre)); assert.deepEqual(S.a.gente.get(id).prueba, ['olfato', 'trio', 'eco']); });
test('el tomate se puede negar y el gordo tumba', () => { const S = sala(1); S.corre(1.5); const j = S.a.s.js[0]; S.loc.manda({ t: 'tomate' }); let nego = false; for (let k = 0; k < 120 && !nego; k++) { S.corre(1 / 60, () => ({ niega: S.a.s.ps.some(p => h2(p.x - j.x, p.z - j.z) < 1.9) })); nego = S.loc.ev.some(e => e.k === 'mentira'); } assert.ok(nego); S.corre(1); S.loc.manda({ t: 'tomate', gordo: 1 }); S.corre(1.2); assert.ok(j.cae >= 1); });
test('las notas ajenas llegan limpias y el pueblo no tiene puertas sueltas', async () => {
  const { sana } = await import('../src/juego/notas.js'), n = sana({ texto: 'x'.repeat(9999), tipo: 'constructor', quien: {}, x: 'a', z: 3.14159, lugar: 7 }); assert.equal(n.texto.length, 600); assert.equal(n.tipo, 'idea'); assert.equal(n.quien, ''); assert.equal(n.x, null); assert.equal(n.z, 3.1); assert.equal(sana({ texto: '  ' }), null); assert.equal(sana('hola'), null);
  const { ADORNOS } = await import('../src/juego/adornos.js'); for (const p of PRETEXTOS) assert.ok(ADORNOS[p.id], p.id);
  const { PUNTOS } = await import('../src/juego/pueblo.js'), s = crea({ modo: 'pueblo', semilla: 1, bandos: [[[]]] });
  for (const q of PUNTOS) { let libres = 0; for (let a = 0; a < 16; a++) { const x = q.x + Math.cos(a / 16 * 6.283) * q.r * 0.8, z = q.z + Math.sin(a / 16 * 6.283) * q.r * 0.8, y = q.y ?? 0; if (Math.abs(suelo(s, x, z, y + 0.1) - y) < 0.6 && !s.cajas.some(c => c.muro && Math.abs(x - c.x) < c.w + 0.5 && Math.abs(z - c.z) < c.d + 0.5)) libres++; } assert.ok(libres >= 5, `${q.id}: ${libres} de 16`); }
});
test('todos contra todos no acepta lugares de dos bandos', () => { assert.equal(reglas({ modo: 'todos', lugares: 'bandera' }).lugares, 'todos'); assert.equal(reglas({ modo: 'bandos', lugares: 'bandera' }).lugares, 'bandera'); assert.equal(reglas({ modo: 'todos', lugares: 'nubes' }).lugares, 'nubes'); });
test('el anfitrión oye cada suceso una sola vez, también en pausa', () => { const S = sala(1); S.corre(0.5); S.loc.manda({ t: 'frase', f: 1 }); S.loc.avanza(1 / 60, {}); assert.equal(S.loc.ev.filter(e => e.k === 'frase').length, 1); S.loc.avanza(1 / 60, {}); assert.equal(S.loc.ev.filter(e => e.k === 'frase').length, 0); S.a.ev.push({ k: 'pega' }); S.a.pausa = true; S.loc.avanza(1 / 60, {}); S.loc.avanza(1 / 60, {}); assert.equal(S.loc.ev.length, 0); });
test('cada modo pone su cámara, igual para todos', () => { assert.deepEqual(Object.keys(CAMARAS).sort(), MODOS.map(m => m.id).sort()); });

test('la mesa alcanza para 1, 2, 3 y 4 personas en cada reparto, y nunca pasa de cuatro', () => {
  assert.deepEqual([1, 2, 3, 4].map(n => repartos(n).map(r => r.id)), [['uno', 'dos', 'todos'], ['uno', 'dos', 'todos'], ['dos', 'todos'], ['dos', 'todos']]); assert.equal(reglas({ porBando: 3 }).porBando, 2); assert.equal(reglas({ porBando: 1 }).porBando, 1);
  for (const gente of [1, 2, 3, 4]) for (const [modo, porBando] of [['bandos', 1], ['bandos', 2], ['bandos', 3], ['todos', 1], ['trampa', -4]]) {
    const a = new Anfitrion({ semilla: gente * 7 }); for (let i = 1; i <= gente; i++) a.entra(i, { nombre: `P${i}` }); a.recibe(1, { t: 'empieza', reglas: { modo, porBando } }); const n = modo === 'todos' ? 4 : porBando === 1 && gente < 3 ? 2 : 4, cu = {}; for (const x of a.asientos) cu[x.eq] = (cu[x.eq] ?? 0) + 1;
    assert.equal(a.asientos.length, n, `${gente} ${modo} ${porBando}`); assert.equal(a.asientos.filter(x => x.de != null).length, gente); assert.deepEqual(Object.values(cu), modo === 'todos' ? [1, 1, 1, 1] : [n / 2, n / 2]); if (gente === 2 && n === 4 && modo !== 'todos') assert.deepEqual(a.asientos.map(x => x.de), [1, 2, null, null]); // rivales, cada quien con un bot
  }
});
