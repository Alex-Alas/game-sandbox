import test from 'node:test';
import assert from 'node:assert/strict';
import { MUNDO, UTILES } from '../src/historia.ts';
import { leer, nuevo, tocaFicha } from '../src/progreso.ts';
import { LIENZOS } from '../src/sim/lienzos.ts';
test('cada reino se presenta una vez, y las opciones lo cambian', () => {
  const p = nuevo(); assert.equal(tocaFicha(p, 'alba'), false); for (const l of LIENZOS) assert.equal(tocaFicha(p, l), true);
  p.visitados.push('sol'); assert.equal(tocaFicha(p, 'sol'), false); assert.equal(tocaFicha(p, 'tinta'), true);
  p.opciones.fichas = 1; assert.equal(tocaFicha(p, 'sol'), true); assert.equal(tocaFicha(p, 'alba'), false); p.opciones.fichas = 2; assert.equal(tocaFicha(p, 'tinta'), false);
});
test('los reinos vistos se guardan y lo inventado se descarta', () => { const p = nuevo(); p.visitados = [...LIENZOS]; assert.deepEqual(leer(JSON.stringify(p)).visitados, [...LIENZOS]); assert.deepEqual(leer(JSON.stringify({ ...p, visitados: ['sol', 'alba', 'marte', 'sol', 3] })).visitados, ['sol']); });
test('lo que se lee en la ficha es corto', () => { for (const l of LIENZOS) { const r = MUNDO[l].regla.split(' · '); assert.ok(r.length <= 3, l); for (const t of r) assert.ok(t.length <= 40, `${l}: ${t}`); assert.ok(UTILES[l].texto.length <= 75, l); } });
