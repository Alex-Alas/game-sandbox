// Pruebas de la anticipación (src/anim.ts, node --test): la pose es una función pura del estado de la sim, el cuerpo no se
// aleja de su calco más de FWD_MAX, la anticipación va contra el golpe y la Flor termina su giro mirando al frente.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cfgOf } from '../src/sim/params.ts';
import { newState } from '../src/sim/state.ts';
import { KINDS, spawnFoe } from '../src/sim/foes.ts';
import { animFoe, nuevaPose, tiempos, tieneAnim, FWD_MAX } from '../src/anim.ts';

const c = cfgOf();
const kinds = Object.keys(KINDS);
const foe = (kind, wn = 0) => { const s = newState(c, { seed: 3 }); const f = spawnFoe(s, c, kind, 5, 5); f.wn = wn; return f; };
// todas las poses de un ataque: [estado, cuadro] a lo largo del aviso, el golpe, el recobro y el abierto
function muestras(f) {
  const T = tiempos(c, f), out = [];
  for (let e = 0; e < T.wf; e += 2) out.push(['wind', e]);
  for (let e = 0; e < T.af + 4; e++) out.push(['act', e]);
  for (let e = 0; e < T.rf; e += 3) out.push(['rec', e]);
  for (let e = 0; e < 30; e += 5) out.push(['open', e], ['roto', e], ['move', e]);
  return out;
}
const copia = p => JSON.parse(JSON.stringify(p));

test('el cuerpo nunca se aleja de su calco más de FWD_MAX y todo es finito', () => {
  const o = nuevaPose();
  for (const kind of kinds) for (const wn of kind === 'dama' ? [0, 1, 2, 3] : [0, 1]) {
    const f = foe(kind, wn), T = tiempos(c, f);
    for (const [st, el] of muestras(f)) {
      animFoe(o, kind, st, el, wn, T, f.id, 1, { calm: false });
      assert.ok(Math.abs(o.fwd) <= FWD_MAX + 1e-9, `${kind} wn${wn} ${st} ${el}: fwd ${o.fwd}`);
      for (const v of [o.side, o.up, o.sx, o.sy, o.sz, o.lean, o.roll, o.spin, ...Object.values(o.top), ...Object.values(o.top2)]) assert.ok(Number.isFinite(v), `${kind} ${st} ${el}`);
    }
  }
});

test('es pura: mismas entradas, misma pose, sin importar lo que se pidió antes', () => {
  const a = nuevaPose(), b = nuevaPose();
  for (const kind of kinds) {
    const f = foe(kind), T = tiempos(c, f);
    animFoe(a, kind, 'wind', 7, 0, T, f.id);
    const p1 = copia(a);
    animFoe(b, 'dama', 'act', 3, 1, tiempos(c, foe('dama', 1)), 9); // otra pieza en medio (comparten módulo, no estado)
    animFoe(a, kind, 'wind', 7, 0, T, f.id);
    assert.deepEqual(copia(a), p1, kind);
  }
});

test('anticipa contra el golpe: en el aviso se echa atrás y en el golpe va hacia adelante', () => {
  const o = nuevaPose();
  for (const kind of ['peon', 'verdugo', 'fintero']) {
    const f = foe(kind), T = tiempos(c, f);
    animFoe(o, kind, 'wind', T.wf - 1, 0, T, f.id);
    assert.ok(o.lean > 0.05 && o.fwd < 0, `${kind} aviso: lean ${o.lean} fwd ${o.fwd}`);
    animFoe(o, kind, 'act', 2, 0, T, f.id);
    assert.ok(o.lean < -0.05 && o.fwd > 0, `${kind} golpe: lean ${o.lean} fwd ${o.fwd}`);
  }
});

test('el Caparazón anticipa agachándose y retrocediendo (sin inclinarse) y golpea hacia adelante', () => {
  const o = nuevaPose(), f = foe('caparazon'), T = tiempos(c, f);
  animFoe(o, 'caparazon', 'wind', T.wf - 1, 0, T, f.id);
  assert.ok(o.fwd < 0 && o.sy < 1, `aviso: fwd ${o.fwd} sy ${o.sy}`);
  animFoe(o, 'caparazon', 'act', 2, 0, T, f.id);
  assert.ok(o.fwd > 0 && o.lean < 0, `golpe: fwd ${o.fwd} lean ${o.lean}`);
});

test('en reposo (move) la pose es la neutra', () => {
  const o = nuevaPose(), f = foe('peon');
  animFoe(o, 'peon', 'move', 0, 0, tiempos(c, f), f.id);
  assert.deepEqual([o.fwd, o.up, o.lean, o.sx, o.sy, o.sz, o.spin], [0, 0, 0, 1, 1, 1, 0]);
});

test('la Flor termina su giro en un múltiplo de 2π', () => {
  const o = nuevaPose(), f = foe('flor'), T = tiempos(c, f);
  animFoe(o, 'flor', 'rec', T.rf, 0, T, f.id);
  const vueltas = o.spin / (2 * Math.PI);
  assert.ok(Math.abs(vueltas - Math.round(vueltas)) < 1e-6 && vueltas >= 1, `giro ${o.spin}`);
});

test('las piezas sin juego propio conservan el aplastarse un 12 % mientras avisan', () => {
  const o = nuevaPose();
  for (const kind of ['erizo', 'brote', 'colgada']) {
    assert.equal(tieneAnim(kind), false);
    const f = foe(kind), T = tiempos(c, f);
    animFoe(o, kind, 'wind', T.wf, 0, T, f.id);
    assert.ok(Math.abs(o.sy - 0.88) < 1e-9, `${kind}: ${o.sy}`);
  }
});
