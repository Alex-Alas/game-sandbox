// Pruebas de las contras del Alfil (F2, GDD §4.3): Verdugo (hachazos ROJOS encadenados), Fintero (el primer aviso es
// un amago: soltar la GUARDIA o DESPEJAR ahí se paga) y Enjambre (el parry rinde poco), y cómo el Contrincante reparte
// las contras entre las dos clases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cfgOf } from '../src/sim/params.ts';
import { newState, NO_INPUT, HZ, A } from '../src/sim/state.ts';
import { step } from '../src/sim/sim.ts';
import { spawnFoe, windF, isFeint } from '../src/sim/foes.ts';
import { JUGADAS, CONTRAS, fromOf, choose } from '../src/sim/director.ts';
import { makeBot } from '../src/sim/bot.ts';

const c = cfgOf();
function lab(o = {}) {
  const s = newState(c, { seed: 7, ...o });
  s.dir.bank = 0.5, s.dir.bankMax = 0, s.dir.nextRefill = 1e9, s.dir.blunderCd = 1e9;
  return s;
}
const run = (s, n, f = () => NO_INPUT) => { const evs = []; for (let k = 0; k < n; k++) { step(s, c, typeof f === 'function' ? f(s, k) : f); evs.push(...s.ev); } return evs; };
const ready = (s, f) => { while (f.st === 'spawn') step(s, c); };
const until = (s, ok, max = 10 * HZ) => { for (let k = 0; k < max && !ok(); k++) step(s, c); assert.ok(ok(), 'llegó'); };

test('Verdugo: hachazo ROJO que encadena otro si seguís al alcance; pararlo es ??', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'verdugo', p.x + 1.6, p.y);
  ready(s, f);
  until(s, () => f.st === 'wind');
  p.invT = s.t + 10 * HZ; // invulnerable: el hachazo no lo empuja y se ve la cadena
  const evs = run(s, 3 * HZ);
  assert.ok(evs.some(e => e.k === 'chain' && e.id === f.id), 'encadenó el segundo hachazo');

  const s2 = lab(), p2 = s2.hero, f2 = spawnFoe(s2, c, 'verdugo', p2.x + 1.6, p2.y);
  ready(s2, f2);
  until(s2, () => f2.st === 'wind');
  run(s2, 90, () => ({ ...NO_INPUT, guard: true }));
  assert.ok(p2.hp < p2.hpMax);
  assert.ok(s2.notes.some(n => n.ann === '??' && n.txt.includes('ROJO')), 'parar lo ROJO es un ??');
});

test('Fintero: soltar la GUARDIA en el amago se paga; el golpe de verdad se para', () => {
  // Ansioso: sostiene la guardia en el primer aviso, que es un amago, y la suelta al final
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'fintero', p.x + 1.5, p.y);
  ready(s, f);
  until(s, () => f.st === 'wind');
  assert.ok(isFeint(f), 'el primer aviso es un amago');
  const rel = f.stT + windF(c, f) - 2;
  const evs = run(s, 90, (s) => ({ ...NO_INPUT, guard: s.t < rel }));
  assert.ok(evs.some(e => e.k === 'feint'));
  assert.equal(s.stats.feints, 1, 'se comió el amago');
  assert.ok(!evs.some(e => e.k === 'parry'), 'el amago no se para');
  assert.ok(p.hp < p.hpMax, 'el golpe de verdad entró');
  assert.ok(s.notes.some(n => n.ann === '?' && n.txt.includes('amago')));

  // Paciente: espera el segundo aviso (más corto) y para ese
  const s2 = lab(), p2 = s2.hero, f2 = spawnFoe(s2, c, 'fintero', p2.x + 1.5, p2.y);
  ready(s2, f2);
  until(s2, () => f2.st === 'wind' && f2.wn === 1);
  assert.ok(windF(c, f2) < windF(c, { ...f2, wn: 0 }), 'el de verdad avisa más corto');
  const rel2 = f2.stT + windF(c, f2) - 4;
  const evs2 = run(s2, 30, (s) => ({ ...NO_INPUT, guard: s.t < rel2 }));
  assert.ok(evs2.some(e => e.k === 'parry'), 'parry al de verdad');
  assert.ok(evs2.some(e => e.k === 'qte'), 'y elige la contra');
  assert.equal(p2.hp, p2.hpMax);
  assert.equal(s2.stats.feints, 0);
});

test('Fintero: el DESPEJE en el amago no corta nada (lo esquiva) y queda recargando', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'fintero', p.x + 1.5, p.y);
  ready(s, f);
  until(s, () => f.st === 'wind');
  const press = f.stT + windF(c, f) - 12;
  const evs = run(s, 90, (s) => ({ ...NO_INPUT, dodge: s.t === press }));
  assert.ok(evs.some(e => e.k === 'fooled' && e.id === f.id));
  assert.equal(s.stats.feints, 1);
  assert.equal(s.stats.interrupts, 0, 'no le cortó nada');
  assert.ok(p.hp < p.hpMax, 'el golpe de verdad entró');
  assert.ok(s.notes.some(n => n.ann === '?' && n.txt.includes('amago')));
});

test('Enjambre: el parry lo aparta sin contra y casi sin Calma; el GOLPE lo mata', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'enjambre', p.x + 0.9, p.y);
  ready(s, f);
  until(s, () => f.st === 'wind');
  p.calma = 0;
  const rel = f.stT + windF(c, f) - 3;
  const evs = run(s, 20, (s) => ({ ...NO_INPUT, guard: s.t < rel }));
  assert.ok(evs.some(e => e.k === 'swatted'), 'lo apartó');
  assert.ok(!evs.some(e => e.k === 'parry' || e.k === 'qte'), 'no es un parry de los buenos: no hay contra que elegir');
  assert.ok(p.act !== A.COUNTER && p.act !== A.QTE, 'sin contraataque');
  assert.ok(p.calma < c.CALMA_PARRY * 0.3, 'casi sin Calma');
  assert.equal(p.hp, p.hpMax);
  assert.ok(f.st !== 'dead');

  const s2 = lab(), p2 = s2.hero, m = spawnFoe(s2, c, 'enjambre', p2.x + 1, p2.y);
  ready(s2, m);
  const evs2 = run(s2, 40, (s, k) => ({ ...NO_INPUT, ax: m.x - p2.x, ay: m.y - p2.y, atk: k % 14 === 0 }));
  assert.ok(evs2.some(e => e.k === 'hit' && e.id === m.id), 'el GOLPE le pega');
  assert.equal(m.st, 'dead', 'y lo mata');
});

test('el Contrincante: primero las contras de tu clase; las de la otra, una sala después', () => {
  for (const cls of ['alfil', 'caballo']) {
    const other = cls === 'alfil' ? 'caballo' : 'alfil';
    for (const k of CONTRAS[cls]) {
      const from = Math.min(...JUGADAS.filter(j => j.pcs.includes(k)).map(j => fromOf(j, cls)));
      const theirs = Math.min(...JUGADAS.filter(j => j.pcs.includes(k)).map(j => fromOf(j, other)));
      assert.ok(from >= 3, `${k} para ${cls} desde la sala ${from + 1}`);
      assert.equal(theirs, from + 1, `${k} para ${other} una sala después`);
      assert.ok(JUGADAS.some(j => j.intro && j.from === from && j.pcs.every(x => x === k)), `${k} tiene su presentación`);
    }
  }
  // En la sala 4 el Alfil ve sus contras (Verdugo o Fintero) y ninguna del Caballo
  let mine = 0;
  for (let seed = 1; seed <= 4; seed++) {
    const s = newState(c, { seed, room: 3, cls: 'alfil' }), bot = makeBot('full');
    while (!s.over && s.t < 90 * HZ) step(s, c, bot(s, c));
    for (const k of CONTRAS.caballo) assert.ok(!s.stats.seen[k], `semilla ${seed}: sin ${k}`);
    mine += CONTRAS.alfil.some(k => s.stats.seen[k]) ? 1 : 0;
  }
  assert.ok(mine >= 3, `las contras del Alfil salen en la sala 4 (${mine}/4)`);
});

test('determinista con las contras del Alfil', () => {
  const play = () => { const s = newState(c, { seed: 5, room: 5, cls: 'alfil' }), bot = makeBot('full'); for (let k = 0; k < 40 * HZ && !s.over; k++) step(s, c, bot(s, c)); return s; };
  assert.deepEqual(JSON.parse(JSON.stringify(play())), JSON.parse(JSON.stringify(play())));
});

// Revisión del PR #55
test('Fintero: si retrocedés, el aviso de verdad dura lo que dice (no se alarga persiguiéndote)', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'fintero', p.x + 1.5, p.y);
  ready(s, f);
  until(s, () => f.st === 'wind');
  const back = () => ({ ...NO_INPUT, mx: -1 });
  while (!(f.st === 'wind' && f.wn === 1)) step(s, c, back());
  const t0 = f.stT, wf = windF(c, f);
  while (f.st === 'wind' && s.t - t0 < 3 * wf) step(s, c, back());
  assert.equal(f.st, 'act');
  assert.equal(f.stT - t0, wf, 'el golpe sale cuando se llena el aviso');
});

test('el Contrincante no estrena una contra en una jugada mixta: primero su presentación', () => {
  for (const cls of ['alfil', 'caballo']) {
    const s = newState(c, { seed: 3, room: 5, cls });
    const contras = [...CONTRAS.alfil, ...CONTRAS.caballo];
    for (const j of JUGADAS) for (const k of j.pcs) if (!contras.includes(k)) s.stats.seen[k] = 1;
    let intros = 0;
    for (let i = 0; i < 3000; i++) {
      const j = choose(s, 99);
      assert.ok(j, 'hay jugada');
      const fresh = j.pcs.filter(k => contras.includes(k));
      if (j.intro) intros++;
      else assert.equal(fresh.length, 0, `${cls}: ${j.name} trae una contra sin presentar`);
    }
    assert.ok(intros > 0, 'las presentaciones salen');
  }
});

test('Fintero: soltar la GUARDIA en el amago cuenta aunque la ventana se cierre antes de que se resuelva', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'fintero', p.x + 1.5, p.y);
  ready(s, f);
  until(s, () => f.st === 'wind');
  const rel = f.stT + windF(c, f) - 18; // ~0,3 s antes: la ventana ya se cerró cuando se resuelve
  const evs = run(s, 40, (s) => ({ ...NO_INPUT, guard: s.t < rel }));
  assert.ok(evs.some(e => e.k === 'feint'));
  assert.equal(s.stats.feints, 1, 'se comió el amago');
  // Una guardia soltada antes del aviso no cuenta
  const s2 = lab(), p2 = s2.hero, f2 = spawnFoe(s2, c, 'fintero', p2.x + 4, p2.y);
  ready(s2, f2);
  run(s2, 4, (s, k) => ({ ...NO_INPUT, guard: k < 3 }));
  until(s2, () => f2.st === 'wind');
  run(s2, 40);
  assert.equal(s2.stats.feints, 0);
});
