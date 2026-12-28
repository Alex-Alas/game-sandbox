import test from 'node:test';
import assert from 'node:assert/strict';
import { N, ZONA, nueva, paso, piloto } from '../src/sim.js';
const corre = (seed, f, seg = 120) => { const s = nueva(seed); for (let i = 0; i < seg * 60 && s.fase === 'juego'; i++) { s.ev.length = 0; paso(s, 1 / 60, f(s)); assert.ok(s.p.x >= ZONA[0] && s.p.x <= ZONA[2] && s.p.z >= ZONA[1] && s.p.z <= ZONA[3], 'salió de la zona'); } return s; };
test('el piloto gana casi siempre', () => { let g = 0; for (let k = 1; k <= 10; k++) g += corre(k, piloto).fase === 'gano'; assert.ok(g >= 8, `ganó ${g} de 10`); });
test('quedarse quieto pierde', () => { assert.equal(corre(3, () => ({})).fase, 'perdio'); });
test('pegar sin mirar los avisos no alcanza', () => { let g = 0; for (let k = 1; k <= 10; k++) g += corre(k, (s) => piloto(s, false)).fase === 'gano'; assert.ok(g <= 5, `ganó ${g} de 10`); });
test('misma semilla, misma partida', () => { assert.deepEqual(corre(7, piloto), corre(7, piloto)); });
test('los números tienen sentido', () => { assert.ok(N.chica.aviso + N.chica.vuelo > .6, 'el aviso tiene que dar tiempo a leerlo'); });
