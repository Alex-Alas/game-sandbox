// Lo que cambió a partir de jugarlo: jefes que no se saltan fases, mejoras más espaciadas y salas donde cabe la pelea.
import test from 'node:test';
import assert from 'node:assert/strict';
import { suelto } from '../src/sim/castillo.ts';
import { llamarJefe } from '../src/sim/jefes.ts';
import { quieto } from '../src/sim/jugador.ts';
import { paraNivel } from '../src/sim/mejoras.ts';
import { N } from '../src/sim/numeros.ts';
import { DT, Partida } from '../src/sim/partida.ts';
import { v3 } from '../src/sim/vec.ts';

const DE = v3(0, 0, 1);

test('un golpe enorme no se salta las fases de ningún jefe, y al cambiar de fase nada lo hiere', () => {
  for (const id of ['arenaFragua', 'arenaViento', 'arenaTemple', 'arenaFilo']) {
    const g = new Partida({ semilla: 3, clase: 'cazador', castillo: suelto(id), conEnemigos: false }); g.conReloj = false; llamarJefe(g, 0); const e = g.jefe.en;
    for (let i = 0; i < 120 * 6 && e.estado === 'nace'; i++) g.tick(quieto());
    for (const f of N.jefe.fases) {
      e.abierto = 1; for (let i = 0; i < 40 && e.vida / e.vidaMax >= f; i++) { g.golpear(e, 1e6, 'explosion', DE); assert.ok(e.vida > 0, `${id}: murió antes de la fase ${f}`); g.jugador.vida = 1e6; g.tick(quieto()); e.abierto = 1; }
      assert.ok(e.vida / e.vidaMax < f + 1e-6, `${id}: no llegó a ${f}`); assert.ok(g.jefe.muda > 0, `${id}: sin muda`); const v = e.vida; assert.equal(g.golpear(e, 1e6, 'explosion', DE), 'escudo'); assert.equal(e.vida, v);
      for (let i = 0; i < (N.jefe.muda + 0.1) / DT; i++) { g.jugador.vida = 1e6; g.tick(quieto()); }
    }
  }
});

test('cada mejora pide más que la anterior; la dificultad y la forja lenta la estiran', () => {
  for (let n = 1; n < 40; n++) assert.ok(paraNivel(n + 1) > paraNivel(n)); const pide = (dificultad, juramentos = []) => new Partida({ semilla: 1, clase: 'cazador', dificultad, juramentos }).pide;
  for (let d = 1; d < 4; d++) assert.ok(pide(d) > pide(d - 1), String(d)); assert.equal(pide(1, ['forja-lenta']), pide(1) * N.juramento.forja);
});

test('las salas altas dejan lugar para pelear', () => {
  for (const id of ['chimenea', 'campanario', 'caida', 'cuba']) { const v = suelto(id).tramos[0].vols.reduce((a, b) => (a.max.x - a.min.x) * (a.max.z - a.min.z) > (b.max.x - b.min.x) * (b.max.z - b.min.z) ? a : b); assert.ok(Math.min(v.max.x - v.min.x, v.max.z - v.min.z) >= 28, `${id}: ${v.max.x - v.min.x} × ${v.max.z - v.min.z}`); }
});
