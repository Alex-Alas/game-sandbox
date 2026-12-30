import test from 'node:test';
import assert from 'node:assert/strict';
import { REGIONES, aConector, brotar, generar, infinito, levantar, seTocan, suelto } from '../src/sim/castillo.ts';
import { cabe } from '../src/sim/colision.ts';
import { Bot } from '../src/sim/bot.ts';
import { Partida } from '../src/sim/partida.ts';
import { INICIOS, RAMAS, TODOS, TRAMOS } from '../src/sim/tramos.ts';
import { dist } from '../src/sim/vec.ts';
import { CATALOGO, sola } from '../src/sim/museo.ts';

const SEMILLAS = Array.from({ length: 200 }, (_, i) => i * 37 + 1), castillos = SEMILLAS.map(generar);

test('hay al menos 14 tramos distintos además de ramas y arenas', () => { assert.ok(TRAMOS.length >= 14, String(TRAMOS.length)); assert.equal(RAMAS.length, 4); });
test('la misma semilla da el mismo castillo y otra da otro', () => {
  const f = (s) => JSON.stringify(generar(s).tramos.map((t) => [t.id, t.o, t.q, t.espejo])); assert.equal(f(42), f(42)); assert.ok(new Set(SEMILLAS.map(f)).size > 190);
});
test('200 semillas: ningún tramo se encima con otro', () => {
  castillos.forEach((k, s) => { for (const a of k.tramos) for (const b of k.tramos) if (a.i < b.i) for (const u of a.vols) for (const w of b.vols) assert.ok(!seTocan(u, w), `semilla ${SEMILLAS[s]}: ${a.id} con ${b.id}`); });
});
test('200 semillas: cada salida toca la entrada que sigue, de la raíz a la cima', () => {
  castillos.forEach((k, s) => { assert.ok(INICIOS.includes(k.tramos[k.pasos[0][0]].id)); assert.equal(k.tramos[k.pasos.at(-1)[0]].id, 'cima');
    for (let p = 0; p + 1 < k.pasos.length; p++) for (const b of k.pasos[p + 1]) for (const a of k.pasos.length ? k.pasos[p] : []) { const A = k.tramos[a], B = k.tramos[b], d = Math.min(...A.dato.salidas.flatMap((x) => B.dato.entradas.map((y) => dist(aConector(A, x).p, aConector(B, y).p)))); assert.ok(d < 0.05, `semilla ${SEMILLAS[s]} paso ${p}: ${A.id} -> ${B.id} a ${d.toFixed(2)} m`); } });
});
test('200 semillas: variedad de tipos, cuatro regiones en orden y bifurcaciones que se reúnen', () => {
  castillos.forEach((k, s) => { const q = `semilla ${SEMILLAS[s]}`; let previo = '', region = 0, ramas = 0;
    for (const ids of k.pasos) { const c = k.tramos[ids[0]]; if (ids.length > 1) { ramas++; assert.equal(ids.length, 2); assert.notEqual(k.tramos[ids[0]].id, k.tramos[ids[1]].id, q); } else { assert.notEqual(c.dato.tipo, previo, `${q}: dos ${previo} seguidos (${c.id})`); previo = c.dato.tipo; } if (ids.length > 1) previo = ''; const r = REGIONES.indexOf(c.region); assert.ok(r >= region, q); region = r; }
    assert.equal(region, 3); assert.ok(ramas >= 2, `${q}: ${ramas} bifurcaciones`); for (const r of REGIONES) assert.ok(new Set(k.tramos.filter((c) => c.region === r).map((c) => c.dato.tipo)).size >= 4, `${q}: ${r} con pocos tipos`); });
});
test('el castillo sube y siempre es compacto', () => { let lejos = 0; for (const k of castillos) { assert.ok(k.tramos.at(-1).o.y - k.tramos[0].o.y > 60, `semilla ${k.semilla}: ${k.tramos.at(-1).o.y}`); if (Math.max(...k.tramos.map((c) => Math.hypot(c.o.x - k.tramos[0].o.x, c.o.z - k.tramos[0].o.z))) > 960) lejos++; } assert.ok(lejos === 0, `${lejos} de 200 se alejan más de 960 m`); });

function recorre(castillo, clase, rama = () => 0, tope = 90) { const g = new Partida({ semilla: 1, clase, castillo, conEnemigos: false }); g.conReloj = false; const b = new Bot(g, rama); b.rieles = false; let n = 0, caidas = 0; while (!g.fin && !b.listo && n++ < tope * 120) { g.tick(b.piensa(g)); g.jugador.vida = g.jugador.vidaMax; for (const s of g.vaciar()) if (s.t === 'caida') caidas++; } return { g, b, n, caidas }; }
for (const id of TODOS) test(`${id} se recorre solo con correr, saltar y trepar`, () => {
  for (const lado of id.startsWith('horqueta') || id.startsWith('nudo') ? [0, 1] : [0]) { const k = suelto(id), g = recorre(k, 'pendulo', undefined, k.tramos[0].dato.pisos ? 150 : 90); if (lado) { const b = new Bot(g.g, () => 1); b.lista = g.g.lev.rutas[0].at(-1).map((h) => ({ ...h, tramo: 0 })); const p = new Partida({ semilla: 1, clase: 'pendulo', castillo: suelto(id), conEnemigos: false }); p.conReloj = false; p.jugador.pos = { ...b.lista[0].p }; let n = 0; while (!b.listo && !p.fin && n++ < 90 * 120) { p.tick(b.piensa(p)); p.jugador.vida = 100; } assert.ok(b.listo || p.fin === 'gano', `lado ${lado}: hito ${b.k}`); } assert.ok(g.b.listo || g.g.fin === 'gano', `se trabó en el hito ${g.b.k} de ${g.b.lista.length}`); }
});
test('la horqueta se sube: por los nudos del tronco y por su rama hasta el balcón', () => { const g = new Partida({ semilla: 1, clase: 'pendulo', castillo: suelto('horqueta'), conEnemigos: false }), b = new Bot(g); g.conReloj = false; b.rieles = false; b.lista = [[0, 0, 2], [0, 0, 17], [-4.6, 3, 23], [0.4, 6, 23], [4.6, 9, 24.4], [0, 12, 25], [0, 15, 30], [-8, 17.5, 30.8], [-18, 20, 32]].map(([x, y, z], n) => ({ p: { x, y, z }, tramo: 0, n })); let i = 0; while (!b.listo && i++ < 40 * 120) { g.tick(b.piensa(g)); g.vaciar(); } assert.ok(b.listo && g.jugador.pos.y > 19, `hito ${b.k}`); });
test('seis castillos enteros de la raíz a la cima, por las dos ramas', () => { for (const s of [1, 2, 3]) for (const lado of [0, 1]) { const { g, b, n } = recorre(generar(s), 'pendulo', () => lado, 1500); assert.equal(g.fin, 'gano', `semilla ${s} lado ${lado}: ${g.castillo.tramos[g.tramo].id}, hito ${b.k}, ${(n / 120).toFixed(0)} s`); } });
test('ningún puesto, disco ni ancla queda dentro de la piedra', () => {
  for (const s of [1, 5, 9]) { const l = levantar(generar(s)); for (const d of l.discos) assert.ok(cabe(l.mundo, { x: d.p.x, y: d.p.y - 0.3, z: d.p.z }, 0.25, 0.6), `disco ${JSON.stringify(d.p)}`); l.puestos.forEach((ps, i) => { for (const p of ps) assert.ok(cabe(l.mundo, { x: p.p.x, y: p.p.y + 0.12, z: p.p.z }, 0.4, 1.8), `semilla ${s} tramo ${i} ${p.k} ${JSON.stringify(p.p)}`); }); }
});
test('infinito: cada brote sube, también en las semillas que antes se hundían', () => { for (const s of [85, 31, 111, 116, 24]) { const k = infinito(s); let y = k.brote.sal.p.y; for (let i = 0; i < 8; i++) { brotar(k); assert.ok(k.brote.sal.p.y > y + 5, `semilla ${s}, brote ${k.brote.n}`); y = k.brote.sal.p.y; } } });
test('en cada sala del catálogo, puestos y discos quedan en aire libre', () => { const mal = []; for (const s of CATALOGO) { const l = levantar(sola(s.id)); for (const d of l.discos) if (!cabe(l.mundo, { x: d.p.x, y: d.p.y - 0.3, z: d.p.z }, 0.25, 0.6)) mal.push(`${s.id} disco ${JSON.stringify(d.p)}`); for (const p of l.puestos.flat()) if (!cabe(l.mundo, { x: p.p.x, y: p.p.y + 0.12, z: p.p.z }, 0.4, 1.8)) mal.push(`${s.id} ${p.k} ${JSON.stringify(p.p)}`); } assert.deepEqual(mal, []); });
test('las plantas dibujadas no tienen rendijas: solo se ve afuera por ventanas y puertas', () => {
  for (const s of CATALOGO) { const t = sola(s.id).tramos[0], d = t.dato; if (!d.planta) continue; const l = levantar(sola(s.id)); let sale = 0, n = 0;
    for (const { p: r } of d.rutas[0]) for (let k = 0; k < 360; k += 2) { if (r.y > d.volumenes[0].max.y - 4) continue; const a = (k * Math.PI) / 180; n++; if (!l.mundo.rayo({ x: r.x, y: d.volumenes[0].max.y - 1.6, z: r.z }, { x: Math.cos(a), y: 0, z: Math.sin(a) }, 200)) sale++; } assert.ok(n > 300, s.id); assert.equal(sale, 0, `${s.id}: ${sale} de ${n}`); }
});
