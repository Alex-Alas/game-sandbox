import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generar, infinito, brotar } from '../src/sim/castillo.ts';
import { LIENZOS, lienzoDe, REGLA, turno } from '../src/sim/lienzos.ts';
import { Partida } from '../src/sim/partida.ts';

test('ninguna sala comparte mundo con la de al lado, en 60 castillos', () => {
  for (let s = 1; s <= 60; s++) {
    const k = generar(s);
    for (let p = 1; p < k.pasos.length; p++) for (const a of k.pasos[p - 1]) for (const b of k.pasos[p]) assert.notEqual(lienzoDe(k, a), lienzoDe(k, b), `semilla ${s}, paso ${p}`);
    for (const p of k.pasos) if (p.length > 1) assert.equal(new Set(p.map((i) => lienzoDe(k, i))).size, p.length, `las ramas de ${s} se repiten`);
  }
});
test('un castillo entero pasa por los once mundos', () => {
  for (let s = 1; s <= 60; s++) { const k = generar(s), vistos = new Set(k.pasos.map((p) => lienzoDe(k, p[0]))); for (const l of LIENZOS) assert.ok(vistos.has(l), `a ${s} le falta ${l}`); }
});
test('la entrada y la cima son el castillo de siempre, y la misma semilla reparte igual', () => {
  const a = generar(4), b = generar(4); assert.equal(lienzoDe(a, 0), 'alba'); assert.equal(lienzoDe(a, a.pasos.at(-1)[0]), 'alba');
  assert.deepEqual(a.tramos.map((c) => lienzoDe(a, c.i)), b.tramos.map((c) => lienzoDe(b, c.i)));
});
test('en el infinito tampoco se repite seguido', () => {
  const k = infinito(3); for (let i = 0; i < 40; i++) brotar(k);
  for (let p = 1; p < k.pasos.length; p++) for (const a of k.pasos[p - 1]) for (const b of k.pasos[p]) assert.notEqual(lienzoDe(k, a), lienzoDe(k, b));
  for (let p = 1; p < 400; p++) assert.notEqual(turno(9, p), turno(9, p + 1));
});
test('cruzar una puerta avisa y cambia la regla', () => {
  const g = new Partida({ semilla: 2, clase: 'cazador', mundos: true, conEnemigos: false }); assert.equal(g.lienzo, 'alba'); g.t = 1;
  const i = g.castillo.pasos[1][0]; g.traerA(i); const e = g.vaciar().find((x) => x.t === 'portal');
  assert.equal(e.d.a, lienzoDe(g.castillo, i)); assert.equal(g.lienzo, e.d.a); assert.equal(g.regla, REGLA[e.d.a]);
});
test('sin mundos el castillo es el de siempre', () => { const g = new Partida({ semilla: 2, clase: 'cazador' }); g.t = 1; g.traerA(3); assert.equal(g.lienzo, 'alba'); });
test('cada regla da algo y pide algo, y ninguna se pasa', () => {
  for (const l of LIENZOS) { const r = REGLA[l]; assert.notDeepEqual(r, REGLA.alba); for (const k of ['pesa', 'prisa', 'ritmo', 'recibe', 'pega', 'gasto', 'cura', 'brillo']) assert.ok(r[k] >= 0.5 && r[k] <= 1.7, `${l}.${k}`); }
});
