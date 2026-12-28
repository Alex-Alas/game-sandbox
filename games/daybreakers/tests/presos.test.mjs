import test from 'node:test';
import assert from 'node:assert/strict';
import { suelto } from '../src/sim/castillo.ts';
import { quieto } from '../src/sim/jugador.ts';
import { N } from '../src/sim/numeros.ts';
import { Partida } from '../src/sim/partida.ts';
import { derrocar, forzar } from '../src/sim/presos.ts';
import { acatar, ECOS } from '../src/sim/replica.ts';
import { anotar, leer, nuevo } from '../src/progreso.ts';

const sala = (lienzo = 'tinta', id = 'biblioteca') => { const g = new Partida({ semilla: 1, clase: 'cazador', castillo: suelto(id), conEnemigos: true, lienzo }); g.conReloj = false; for (let i = 0; i < 30; i++) g.tick(quieto()); g.vaciar(); return g; };
const jaulas = (g) => g.enemigos.filter((e) => e.k === 'preso' && e.vida > 0), tipos = (g) => g.vaciar().map((s) => s.t);

test('donde se pelea hay dos o tres jaulas y ninguna traba la salida', () => { const g = sala(), l = jaulas(g); assert.ok(l.length === 2 || l.length === 3, String(l.length)); assert.ok(l.every((e) => e.neutro && !g.rivales.includes(e))); });
test('a golpes tarda tres; de una patada se abre de una', () => {
  const g = sala(), [a, b] = jaulas(g); for (let i = 0; i < N.preso.vida - 1; i++) { a.golpeado = 9; g.golpear(a, 1, 'katana', { x: 0, y: 0, z: 1 }); assert.ok(a.vida > 0); } a.golpeado = 9; g.golpear(a, 1, 'katana', { x: 0, y: 0, z: 1 }); assert.ok(a.vida <= 0);
  b.golpeado = 9; g.golpear(b, 1, 'patada', { x: 0, y: 0, z: 1 }); assert.ok(b.vida <= 0); assert.equal(g.gente.tinta, 2); assert.ok(tipos(g).filter((t) => t === 'libera').length === 2);
});
test('vaciar la sala la levanta: todos quietos y una carga más del útil', () => {
  const g = sala(), e = g.nacer('enjambre', { ...g.jugador.pos, x: g.jugador.pos.x + 12 }); e.estado = 'sigue'; e.t = 3; g.presta.carga = 0; for (const x of jaulas(g)) forzar(g, x, 'patada');
  assert.equal(g.alzadas, 1); assert.ok(g.presta.carga >= 1); assert.equal(e.estado, 'aturdido'); assert.equal(tipos(g).filter((t) => t === 'alza').length, 1);
});
test('una jaula sola no es un levantamiento', () => { const g = sala(), l = jaulas(g); g.enemigos = g.enemigos.filter((e) => e.k !== 'preso' || e === l[0]); forzar(g, l[0], 'patada'); assert.equal(g.alzadas, 0); assert.equal(g.libres, 1); });
test('sin tirano se abren solas las que quedaban; en el castillo no hay tirano de reino', () => { const g = sala('roja'), n = jaulas(g).length; derrocar(g, g.nacer('enjambre', { ...g.jugador.pos })); assert.ok(g.caidos.has('roja')); assert.equal(g.gente.roja, n); assert.equal(jaulas(g).length, 0); const a = sala('alba'); derrocar(a, a.nacer('enjambre', { ...a.jugador.pos })); assert.equal(a.caidos.size, 0); });
test('la gente y los tiranos quedan guardados, y un guardado roto no los inventa', () => {
  const g = sala('damero'), p = nuevo(); for (const e of jaulas(g)) forzar(g, e, 'patada'); derrocar(g, g.nacer('enjambre', { ...g.jugador.pos })); g.fin = 'cayo'; const n = anotar(p, g.resumen()); assert.ok(n.some((x) => x.t === 'tirano' && x.id === 'damero'));
  assert.ok(!anotar(p, g.resumen()).some((x) => x.t === 'tirano')); const q = leer(JSON.stringify(p)); assert.equal(q.libres.damero, 2 * g.gente.damero); assert.deepEqual(q.tiranos, ['damero']);
  const r = leer(JSON.stringify({ ...p, libres: { damero: 'x', marte: 4, roja: -3 }, tiranos: ['marte', 7] })); assert.deepEqual(r.libres, {}); assert.deepEqual(r.tiranos, []);
});
test('de a dos la abre el anfitrión, venga de quien venga el golpe, y al invitado también le cuenta', () => {
  const g = sala(), i = sala(), e = jaulas(g)[0]; g.golpeAjeno(e, 60, 'patada', { x: 0, y: 0, z: 1 }); assert.equal(g.libres, 1);
  for (const s of g.vaciar()) if (ECOS.has(s.t)) assert.ok(acatar(i, { q: 'suceso', t: s.t, d: s.d }, false)); assert.deepEqual(i.gente, g.gente);
});
