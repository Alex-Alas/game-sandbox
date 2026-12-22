import test from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../src/sim/partida.ts';
import { N } from '../src/sim/numeros.ts';

const nueva = () => new Partida({ semilla: 7, clase: 'cazador', dificultad: 1 });

test('encadenar movimientos distintos llena el flujo más que repetir uno', () => {
  const a = nueva(), b = nueva();
  for (const t of ['slide', 'salto-aire', 'pared', 'salto-pared', 'impulso', 'gancho']) a.ev(t);
  for (let i = 0; i < 6; i++) b.ev('slide');
  assert.ok(a.estilo.flujo > 0.9, `variado: ${a.estilo.flujo}`); assert.ok(b.estilo.flujo < 0.2, `repetido: ${b.estilo.flujo}`);
});

test('una baja recién salida de un movimiento es un combo; quieto o tarde, no', () => {
  const g = nueva(); g.vaciar(); g.estilo.rematar(g, 'corte'); assert.equal(g.estilo.combos, 0);
  g.ev('gancho'); const reloj = g.reloj; g.estilo.rematar(g, 'corte'); assert.equal(g.estilo.combos, 1); assert.ok(g.reloj >= reloj);
  const e = g.vaciar().find((s) => s.t === 'combo'); assert.equal(e.d.mov, 'gancho'); assert.equal(e.d.tipo, 'corte');
  for (let i = 0; i < 120 * (N.flujo.ventana + 0.2); i++) g.estilo.tick(g, 1 / 120);
  g.estilo.rematar(g, 'corte'); assert.equal(g.estilo.combos, 1);
});

test('repetir el mismo combo paga menos y un golpe corta el flujo', () => {
  const g = nueva(), da = () => { const t = g.estilo.total; g.ev('slide'); g.estilo.rematar(g, 'corte'); return g.estilo.total - t; };
  const uno = da(), dos = da(); assert.ok(dos < uno, `${dos} < ${uno}`);
  g.ev('pared'); g.ev('riel'); const f = g.estilo.flujo; g.estilo.golpe(); assert.ok(g.estilo.flujo < f * 0.5);
});
