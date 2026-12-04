// Pruebas de F2 (node --test): El Caballo (Hambre, SALTO que corta lo BLANCO y no lo ROJO, ZARPAZO, DESGARRO que
// levanta, lanza, da vuelta, desgarra y ejecuta, FRENESÍ), sus contras (Erizo, Fuego Fatuo, Ancla) y el Contrincante
// para las dos clases (presentación de a una, lectura por clase, determinismo).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cfgOf } from '../src/sim/params.ts';
import { newState, NO_INPUT, HZ, A, sec } from '../src/sim/state.ts';
import { step } from '../src/sim/sim.ts';
import { spawnFoe, windF } from '../src/sim/foes.ts';
import { reading, counterOf, JUGADAS, CONTRAS } from '../src/sim/director.ts';
import { makeBot, CLASS_POLICIES } from '../src/sim/bot.ts';
import { jumpF } from '../src/sim/caballo.ts';
import { breakFoe } from '../src/sim/combat.ts';

const c = cfgOf();
function lab(o = {}) {
  const s = newState(c, { seed: 7, cls: 'caballo', ...o });
  s.dir.bank = 0.5, s.dir.bankMax = 0, s.dir.nextRefill = 1e9, s.dir.blunderCd = 1e9;
  return s;
}
const run = (s, n, f = () => NO_INPUT) => { const evs = []; for (let k = 0; k < n; k++) { step(s, c, typeof f === 'function' ? f(s, k) : f); evs.push(...s.ev); } return evs; };
const ready = (s, f) => { while (f.st === 'spawn') step(s, c); };
// El parry del Alfil: sostener la GUARDIA en el aviso y soltarla justo antes del golpe (hasta que se abre la contra)
const parry = (s, f, lead = 4) => {
  while (f.st !== 'wind') step(s, c);
  const rel = f.stT + windF(c, f) - lead;
  for (let k = 0; k < 3 * HZ && s.hero.act !== A.QTE; k++) step(s, c, { ...NO_INPUT, guard: s.t < rel });
};
const toward = (s, f) => { const dx = f.x - s.hero.x, dy = f.y - s.hero.y, l = Math.hypot(dx, dy); return [dx / l, dy / l]; };

test('el Caballo arranca con su vida y su clase pasa de sala en sala', () => {
  const s = newState(c, { seed: 1, cls: 'caballo' });
  assert.equal(s.hero.cls, 'caballo');
  assert.equal(s.hero.hp, c.C_HP);
  s.hero.frenzy = 0.5;
  const n = newState(c, { seed: 2, room: 1, from: s });
  assert.equal(n.hero.cls, 'caballo');
  assert.equal(n.hero.frenzy, 0.5, 'la carga del FRENESÍ se arrastra');
});

test('Hambre: con piezas en la sala la vida baja sola; sin piezas, no; y mata', () => {
  const s = lab(), p = s.hero;
  run(s, HZ);
  assert.equal(p.hp, p.hpMax, 'sala vacía: no hay Hambre');
  const f = spawnFoe(s, c, 'brote', p.x + 6, p.y);
  ready(s, f);
  const hp0 = p.hp;
  run(s, HZ);
  assert.ok(Math.abs(hp0 - p.hp - c.HUNGER) < 0.01, `bajó ${hp0 - p.hp}`);
  p.hp = 1;
  run(s, HZ);
  assert.equal(s.over, 'dead');
  assert.ok(s.notes.some(n => n.txt === 'Te consumió el Hambre' && n.why));
});

test('SALTO: solo sale hacia una presa; caer sobre un aviso BLANCO lo CORTA (ROTO) y alimenta', () => {
  const s = lab(), p = s.hero;
  run(s, 5, (s, k) => ({ ...NO_INPUT, dodge: k === 0 }));
  assert.equal(p.act, A.NONE, 'sin presa no hay salto');
  const f = spawnFoe(s, c, 'peon', p.x + 1.6, p.y);
  ready(s, f);
  while (f.st !== 'wind') step(s, c);
  const press = f.stT + windF(c, f) - jumpF(c) - 4; // cae antes de que pegue
  while (s.t < press) step(s, c);
  const hp0 = p.hp;
  const evs = run(s, jumpF(c) + 6, (s, k) => ({ ...NO_INPUT, ax: 1, dodge: k === 0 }));
  assert.ok(evs.some(e => e.k === 'jump'), 'saltó');
  assert.ok(evs.some(e => e.k === 'cut'), 'cortó');
  assert.equal(f.st, 'roto');
  assert.equal(s.stats.cuts, 1);
  assert.ok(p.hp > hp0 - 1, 'el corte alimenta más de lo que consume el vuelo');
  assert.ok(s.notes.some(n => n.side === 'b' && n.ann === '!' && n.txt.startsWith('SALTO: cortaste')));
});

test('SALTO sobre un aviso ROJO: no corta, y caer en el área es ?? (había que saltar a otra presa)', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'flor', p.x + 2, p.y);
  ready(s, f);
  while (f.st !== 'wind') step(s, c);
  const press = f.stT + windF(c, f) - jumpF(c) - 4;
  while (s.t < press) step(s, c);
  const evs = run(s, jumpF(c) + 30, (s, k) => ({ ...NO_INPUT, ax: 1, dodge: k === 0 }));
  assert.ok(!evs.some(e => e.k === 'cut'), 'lo ROJO no se corta');
  assert.ok(p.hp < p.hpMax - 10, 'le pegó');
  assert.ok(s.notes.some(n => n.ann === '??' && n.txt.includes('ROJO')), 'la nota dice por qué');
});

test('DESGARRO: levanta lo liviano, lo lanza al soltar y el choque lastima a los dos', () => {
  const s = lab(), p = s.hero;
  const a = spawnFoe(s, c, 'peon', p.x + 1.1, p.y), b = spawnFoe(s, c, 'peon', p.x + 1.1, p.y + 5);
  ready(s, a), ready(s, b);
  a.cd = b.cd = 1e9; // que no ataquen
  run(s, 10, () => ({ ...NO_INPUT, ax: 1, guard: true }));
  assert.equal(a.st, 'held');
  assert.equal(p.act, A.HOLD);
  const ha = a.hp, hb = b.hp;
  const evs = run(s, 40, () => ({ ...NO_INPUT, ...{ ax: (b.x - p.x) / Math.hypot(b.x - p.x, b.y - p.y), ay: (b.y - p.y) / Math.hypot(b.x - p.x, b.y - p.y) } }));
  assert.ok(evs.some(e => e.k === 'throw'));
  assert.ok(evs.some(e => e.k === 'impact' && e.id === b.id), 'chocó contra el otro');
  assert.ok(b.hp < hb && a.hp < ha);
  assert.ok(s.notes.some(n => n.txt.startsWith('Lanzaste un Peón de barro contra un Peón de barro')));
  assert.notEqual(a.st, 'thrown', 'cayó');
});

test('DESGARRO: lo que está atacando se zafa', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'peon', p.x + 1.2, p.y);
  ready(s, f);
  while (f.st !== 'wind') step(s, c);
  const evs = run(s, 8, (s, k) => ({ ...NO_INPUT, ax: 1, guard: k === 0 }));
  assert.ok(evs.some(e => e.k === 'slip'));
  assert.notEqual(f.st, 'held');
  assert.ok(s.notes.some(n => n.ann === '?' && n.txt.includes('que atacaba')));
});

test('DESGARRO: ejecuta lo ROTO, arranca el Brote, da vuelta el Caparazón y desgarra al Ancla', () => {
  for (const [kind, prep, check] of [
    ['peon', (s, f) => breakFoe(s, c, f), (s, f, evs) => f.st === 'dead' && evs.some(e => e.k === 'rip')],
    ['brote', () => {}, (s, f, evs) => f.st === 'dead' && s.notes.some(n => n.txt === 'Arrancaste un Brote de raíz')],
    ['caparazon', (s, f) => { f.cd = 1e9; }, (s, f, evs) => f.st === 'open' && evs.some(e => e.k === 'flip')],
    ['ancla', (s, f) => { f.cd = 1e9; }, (s, f, evs) => evs.some(e => e.k === 'tear') && f.post < f.postMax],
  ]) {
    const s = lab(), p = s.hero, f = spawnFoe(s, c, kind, p.x + 1.3, p.y);
    ready(s, f);
    f.postMax = f.post;
    prep(s, f);
    const evs = run(s, 12, (s, k) => ({ ...NO_INPUT, ax: 1, guard: k === 0 }));
    assert.ok(check(s, f, evs), kind);
  }
});

test('ZARPAZO: combo de 4 que alimenta poco; el cuarto rastrilla', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'caparazon', p.x + 1.4, p.y);
  ready(s, f);
  f.cd = 1e9, f.st = 'open', f.stT = s.t + 600, f.hp = f.hpMax = 999;
  const evs = run(s, 80, (s, k) => ({ ...NO_INPUT, ax: 1, atk: k % 2 === 0 }));
  const sw = evs.filter(e => e.k === 'swing').map(e => e.combo);
  assert.deepEqual(sw.slice(0, 4), [0, 1, 2, 3]);
  assert.ok(evs.filter(e => e.k === 'hit' && e.src === 'zarpazo').length >= 4);
});

test('FRENESÍ: con la carga llena ruge, frena el Hambre y come el doble', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'brote', p.x + 6, p.y);
  ready(s, f);
  run(s, 3, (s, k) => ({ ...NO_INPUT, take: k === 0 }));
  assert.notEqual(p.act, A.ROAR, 'sin la carga no hay frenesí');
  p.frenzy = 1;
  const evs = run(s, 3, (s, k) => ({ ...NO_INPUT, take: k === 0 }));
  assert.ok(evs.some(e => e.k === 'frenzy'));
  assert.equal(p.frenzy, 0);
  p.hp = 50;
  run(s, HZ);
  assert.equal(p.hp, 50, 'en frenesí no hay Hambre');
});

test('Erizo: de frente pincha y casi no le entra; por la espalda es blando', () => {
  const front = (() => {
    const s = lab(), p = s.hero, f = spawnFoe(s, c, 'erizo', p.x + 1.4, p.y);
    ready(s, f);
    f.dx = -1, f.dy = 0, f.cd = 1e9;
    const hp = f.hp;
    run(s, 10, (s, k) => ({ ...NO_INPUT, ax: 1, atk: k === 0 }));
    return { lost: hp - f.hp, thorns: s.stats.thorns, hurt: s.stats.hurtBy.espinas ?? 0 };
  })();
  const back = (() => {
    const s = lab(), p = s.hero, f = spawnFoe(s, c, 'erizo', p.x + 1.4, p.y);
    ready(s, f);
    f.dx = 1, f.dy = 0, f.cd = 1e9;
    const hp = f.hp, sp = c.FOE_SPEED;
    const evs = run(s, 6, (s, k) => { f.dx = 1, f.dy = 0; return { ...NO_INPUT, ax: 1, atk: k === 0 }; });
    return { lost: hp - f.hp, thorns: s.stats.thorns, evs };
  })();
  assert.equal(front.thorns, 1);
  assert.ok(front.hurt > 0, 'las espinas lastiman');
  assert.ok(back.thorns === 0 && back.lost > front.lost * 4, `espalda ${back.lost} contra frente ${front.lost}`);
});

test('Erizo: la CLAVADA del Alfil (después del parry) no pincha', () => {
  const s = newState(c, { seed: 7 });
  s.dir.bank = 0.5, s.dir.bankMax = 0, s.dir.nextRefill = 1e9, s.dir.blunderCd = 1e9;
  const p = s.hero, f = spawnFoe(s, c, 'erizo', p.x + 1.4, p.y);
  ready(s, f);
  parry(s, f);
  assert.equal(p.act, A.QTE);
  const hp = f.hp;
  const evs = run(s, 30, (s, k) => ({ ...NO_INPUT, atk: k === 0 }));
  assert.ok(evs.some(e => e.k === 'counter' && e.kind === 'clavada'));
  assert.ok(f.hp < hp);
  assert.equal(s.stats.thorns, 0);
  assert.equal(p.hp, p.hpMax);
});

test('Fuego Fatuo: perseguirlo lo teletransporta; comprometido (avisando) se le pega', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'fatuo', p.x + 2.2, p.y);
  ready(s, f);
  f.cd = 1e9;
  const [ax, ay] = toward(s, f);
  const evs = run(s, 6, (s, k) => ({ ...NO_INPUT, ax, ay, atk: k === 0 }));
  assert.ok(evs.some(e => e.k === 'blink' && e.id === f.id), 'se fue');
  assert.ok(Math.hypot(f.x - p.x, f.y - p.y) > 4);
  const s2 = lab(), q = s2.hero, g = spawnFoe(s2, c, 'fatuo', q.x + 1.4, q.y);
  ready(s2, g);
  while (g.st !== 'wind') step(s2, c);
  const hp = g.hp;
  const evs2 = run(s2, 8, (s, k) => ({ ...NO_INPUT, ax: 1, atk: k === 0 }));
  assert.ok(!evs2.some(e => e.k === 'blink'));
  assert.ok(g.hp < hp, 'le pegó');
});

test('Ancla: en su campo no hay SALTO ni DIAGONAL; ROTA lo apaga', () => {
  const s = lab(), p = s.hero, a = spawnFoe(s, c, 'ancla', p.x + 2.5, p.y), f = spawnFoe(s, c, 'peon', p.x - 3, p.y);
  ready(s, a), ready(s, f);
  a.cd = f.cd = 1e9;
  const evs = run(s, 4, (s, k) => ({ ...NO_INPUT, ax: -1, dodge: k === 0 }));
  assert.ok(!evs.some(e => e.k === 'jump'));
  assert.equal(s.stats.anchored, 1);
  breakFoe(s, c, a);
  const evs2 = run(s, 4, (s, k) => ({ ...NO_INPUT, ax: -1, dodge: k === 0 }));
  assert.ok(evs2.some(e => e.k === 'jump'), 'con el Ancla ROTA se salta');
  // el Alfil no puede elegir la DIAGONAL en el campo: sigue eligiendo (y la CLAVADA sí sale)
  const t = newState(c, { seed: 7 });
  t.dir.bank = 0.5, t.dir.bankMax = 0, t.dir.nextRefill = 1e9, t.dir.blunderCd = 1e9;
  const b = spawnFoe(t, c, 'ancla', t.hero.x + 1.5, t.hero.y);
  ready(t, b);
  parry(t, b);
  assert.equal(t.hero.act, A.QTE);
  const e1 = run(t, 2, (s, k) => ({ ...NO_INPUT, dodge: k === 0 }));
  assert.ok(e1.some(e => e.k === 'anchored'));
  assert.equal(t.stats.anchored, 1);
  assert.equal(t.hero.act, A.QTE, 'la DIAGONAL no salió');
  const e2 = run(t, 3, (s, k) => ({ ...NO_INPUT, atk: k === 0 }));
  assert.ok(e2.some(e => e.k === 'counter' && e.kind === 'clavada'));
});

test('lectura por clase: el Caballo que vive en el aire recibe Anclas; el que todo lo agarra, Erizos', () => {
  const s = lab({ room: 4 }), st = s.stats;
  st.frames = 60 * HZ, st.jumps = 30;
  assert.deepEqual(reading(s)[0], ['ancla']);
  assert.equal(counterOf(s, reading(s)[0]), 'ancla');
  st.jumps = 0, st.dmgBy = { desgarro: 120, lanzamiento: 100, zarpazo: 40 };
  assert.deepEqual(reading(s)[0], ['erizo']);
  s.dir.room = 1;
  assert.equal(counterOf(s, ['erizo']), '', 'el Erizo no sale antes de su sala');
  const a = newState(c, { seed: 7, room: 4 });
  a.stats.frames = 60 * HZ, a.stats.shoves = 12, a.stats.interrupts = 1;
  assert.deepEqual(reading(a)[0], ['fintero'], 'al Alfil que despeja a ciegas, el Fintero');
  assert.equal(counterOf(a, reading(a)[0]), 'fintero');
  a.stats.shoves = 0, a.stats.bt = 30 * HZ;
  assert.deepEqual(reading(a)[0], ['morterista', 'enjambre'], 'al que vive en tiempo lento, lo que no se para');
});

test('las contras salen desde su sala y se presentan de a una', () => {
  for (const k of CONTRAS.caballo) {
    const from = Math.min(...JUGADAS.filter(j => j.pcs.includes(k)).map(j => j.from));
    assert.ok(from >= 3, `${k} desde la sala ${from + 1}`);
    assert.ok(JUGADAS.some(j => j.intro && j.from === from && j.pcs.length === 1 && j.pcs[0] === k), `${k} tiene su presentación`);
  }
  for (let room = 0; room < 3; room++) {
    const s = newState(c, { seed: 2, room, cls: 'caballo' }), bot = makeBot('full');
    while (!s.over && s.t < 60 * HZ) step(s, c, bot(s, c));
    for (const k of CONTRAS.caballo) assert.ok(!s.stats.seen[k], `sala ${room + 1}: ${k}`);
  }
  // la primera vez que aparece una contra, aparece sola
  let checked = 0;
  for (let seed = 1; seed <= 4; seed++) {
    const s = newState(c, { seed, room: 3, cls: 'caballo' }), bot = makeBot('full');
    while (!s.over && s.t < 90 * HZ) {
      step(s, c, bot(s, c));
      const m = s.marks.find(m => CONTRAS.caballo.includes(m.kind));
      if (m) {
        assert.equal(s.marks.filter(x => x.t0 === m.t0).length, 1, `semilla ${seed}: la primera ${m.kind} vino sola`);
        checked++;
        break;
      }
    }
  }
  assert.ok(checked >= 3);
});

test('determinista con el Caballo y el estado va y viene por JSON', () => {
  const play = () => { const s = newState(c, { seed: 5, room: 3, cls: 'caballo' }), bot = makeBot('full'); for (let k = 0; k < 30 * HZ; k++) step(s, c, bot(s, c)); return s; };
  const a = play(), b = play();
  assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
});

test('bots del Caballo: el completo limpia la sala 1; los de un solo verbo no limpian la 3', () => {
  for (const pol of CLASS_POLICIES.caballo) assert.ok(makeBot(pol));
  const play = (pol, room, seed) => { const s = newState(c, { seed, room, cls: 'caballo' }), bot = makeBot(pol); while (!s.over && s.t < 200 * HZ) step(s, c, bot(s, c)); return s.over; };
  assert.equal(play('full', 0, 1), 'clear');
  assert.equal(play('zarpazo', 2, 1), 'dead');
  assert.equal(play('salto', 2, 2), 'dead');
  assert.equal(play('desgarro', 2, 1), 'dead');
});

// Revisión del PR #55
test('SALTO sobre un aviso ROJO con poca postura: le saca vida pero no lo rompe (superarmadura)', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'flor', p.x + 2, p.y);
  ready(s, f);
  while (f.st !== 'wind') step(s, c);
  f.post = 5; // un pisotón normal la rompería
  const hp0 = f.hp, press = f.stT + windF(c, f) - jumpF(c) - 4;
  while (s.t < press) step(s, c);
  const evs = run(s, jumpF(c) + 6, (s, k) => ({ ...NO_INPUT, ax: 1, dodge: k === 0 }));
  assert.ok(evs.some(e => e.k === 'land' && e.id === f.id), 'cayó encima');
  assert.ok(f.hp < hp0, 'le sacó vida');
  assert.ok(!evs.some(e => e.k === 'roto' && e.id === f.id), 'no quedó ROTA');
  assert.ok(f.st === 'wind' || f.st === 'act', 'el barrido sigue');
});

test('DESGARRO a quemarropa contra la pared: el choque cuenta igual', () => {
  const s = lab(), p = s.hero;
  p.x = p.r + 0.05;
  const a = spawnFoe(s, c, 'peon', p.x + 1.1, p.y);
  ready(s, a);
  a.cd = 1e9;
  run(s, 10, () => ({ ...NO_INPUT, ax: 1, guard: true }));
  assert.equal(a.st, 'held');
  const ha = a.hp;
  const evs = run(s, 3, () => ({ ...NO_INPUT, ax: -1 }));
  assert.ok(evs.some(e => e.k === 'throw'));
  assert.ok(evs.some(e => e.k === 'slam' && e.id === a.id), 'se estampó');
  assert.ok(a.hp < ha, 'le dolió');
  assert.notEqual(a.st, 'thrown');
});

test('soltar después de sostener no se saltea la recuperación del lanzamiento', () => {
  const s = lab(), p = s.hero;
  const a = spawnFoe(s, c, 'peon', p.x + 1.1, p.y);
  ready(s, a);
  a.cd = 1e9;
  run(s, 25, () => ({ ...NO_INPUT, ax: 1, guard: true })); // ~15 cuadros sosteniendo
  assert.equal(p.act, A.HOLD);
  step(s, c, { ...NO_INPUT, ax: 1, atk: true }); // suelta y aprieta ZARPAZO en el mismo cuadro
  assert.equal(p.act, A.THROW, 'primero el lanzamiento');
  run(s, 6, () => ({ ...NO_INPUT, ax: 1 }));
  assert.equal(p.act, A.ATK, 'el ZARPAZO del búfer sale cuando el lanzamiento se puede cancelar');
});

test('una partida guardada a mitad de una acción (sosteniendo una pieza) sigue igual al restaurarla', () => {
  const s = lab(), p = s.hero;
  const a = spawnFoe(s, c, 'peon', p.x + 1.1, p.y), b = spawnFoe(s, c, 'sabueso', p.x + 1.1, p.y + 5);
  ready(s, a), ready(s, b);
  run(s, 10, () => ({ ...NO_INPUT, ax: 1, guard: true }));
  assert.equal(p.act, A.HOLD);
  const r = JSON.parse(JSON.stringify(s));
  const inp = (s, k) => ({ ...NO_INPUT, ax: 0, ay: 1, guard: k < 5, atk: k === 20 || k === 34, mx: k > 40 ? 1 : 0 });
  const ea = run(s, 120, inp), eb = run(r, 120, inp);
  assert.deepEqual(JSON.parse(JSON.stringify(eb)), JSON.parse(JSON.stringify(ea)), 'mismos eventos');
  assert.deepEqual(JSON.parse(JSON.stringify(r)), JSON.parse(JSON.stringify(s)), 'mismo estado');
  assert.ok(ea.some(e => e.k === 'throw'), 'la acción guardada siguió');
});

test('el GOLPE del Alfil que se clava en las espinas no sigue a la pieza de al lado', () => {
  const s = newState(c, { seed: 7 });
  s.dir.bank = 0.5, s.dir.bankMax = 0, s.dir.nextRefill = 1e9, s.dir.blunderCd = 1e9;
  const p = s.hero, e = spawnFoe(s, c, 'erizo', p.x + 1.2, p.y), m = spawnFoe(s, c, 'peon', p.x + 1.1, p.y + 0.7);
  ready(s, e), ready(s, m);
  e.cd = m.cd = 1e9;
  const hp = m.hp;
  run(s, 10, (s, k) => { e.dx = -1, e.dy = 0; return { ...NO_INPUT, ax: 1, atk: k === 0 }; });
  assert.equal(s.stats.thorns, 1, 'se pinchó');
  assert.equal(m.hp, hp, 'el golpe se cortó ahí');
});

test('el aviso del Morterista es ROJO: el SALTO no lo corta', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'morterista', p.x + 4, p.y);
  ready(s, f);
  while (f.st !== 'wind') step(s, c);
  const evs = run(s, jumpF(c) + 20, (s, k) => ({ ...NO_INPUT, ax: 1, dodge: k === 0 }));
  assert.ok(evs.some(e => e.k === 'land' && e.id === f.id), 'cayó encima');
  assert.ok(!evs.some(e => e.k === 'cut'), 'no lo cortó');
});
