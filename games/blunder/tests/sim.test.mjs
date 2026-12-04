// Pruebas de la sim de BLUNDER! (node --test): determinismo, el idioma de los avisos (BLANCO se para, ROJO no), el
// Alfil (parry al soltar la GUARDIA, la elección de la contra, el tiempo lento, DESPEJE, DERRIBO y JAQUE), las
// preguntas de las piezas (Brote, Caparazón), el Contrincante (mesa, cruces, fiado, lectura) y la remontada (blunders:
// pieza colgada y corona).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cfgOf } from '../src/sim/params.ts';
import { newState, NO_INPUT, HZ, A, sec } from '../src/sim/state.ts';
import { step } from '../src/sim/sim.ts';
import { spawnFoe, windF, KINDS } from '../src/sim/foes.ts';
import { onTable, reading, counterOf } from '../src/sim/director.ts';
import { makeBot, POLICIES } from '../src/sim/bot.ts';
import { dist, kill, qteF } from '../src/sim/combat.ts';
import { DIAG_F, DIAG_REC, ULT_STEP, ULT_END } from '../src/sim/hero.ts';

const c = cfgOf();
// Una sala sin Contrincante (reserva 0): las piezas se ponen a mano
function lab(o = {}) {
  const s = newState(c, { seed: 7, ...o });
  s.dir.bank = 0.5, s.dir.bankMax = 0, s.dir.nextRefill = 1e9, s.dir.blunderCd = 1e9; // reserva < 1: no repone ni se limpia
  return s;
}
const run = (s, n, f = () => NO_INPUT) => { const evs = []; for (let k = 0; k < n; k++) { step(s, c, typeof f === 'function' ? f(s, k) : f); evs.push(...s.ev); } return evs; };
const ready = (s, f) => { while (f.st === 'spawn') step(s, c); };
// Sostener la GUARDIA desde el aviso y soltarla justo antes del golpe (lead cuadros): el parry. Termina al abrirse la
// elección de la contra (o a los 3 s).
const parry = (s, f, lead = 4) => {
  while (f.st !== 'wind') step(s, c);
  const rel = f.stT + windF(c, f) - lead, evs = [];
  for (let k = 0; k < 3 * HZ && s.hero.act !== A.QTE; k++) { step(s, c, { ...NO_INPUT, guard: s.t < rel }); evs.push(...s.ev); }
  return evs;
};

test('determinista y el estado va y viene por JSON', () => {
  const play = () => { const s = newState(c, { seed: 3, room: 2 }), bot = makeBot('full'); for (let k = 0; k < 30 * HZ; k++) step(s, c, bot(s, c)); return s; };
  const a = play(), b = play();
  assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
  const back = JSON.parse(JSON.stringify(a)), bot = makeBot('full');
  for (let k = 0; k < 5 * HZ; k++) { step(a, c, bot(a, c)); }
  const bot2 = makeBot('full');
  for (let k = 0; k < 5 * HZ; k++) { step(back, c, bot2(back, c)); }
  assert.equal(back.t, a.t);
});

test('BLANCO: soltar la GUARDIA justo antes del golpe es parry; el mundo casi se detiene y la CLAVADA rompe al Peón', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'peon', p.x + 1.4, p.y);
  ready(s, f);
  const evs = parry(s, f);
  assert.ok(evs.some(e => e.k === 'parry'), 'hubo parry');
  assert.ok(evs.some(e => e.k === 'qte' && e.id === f.id), 'se abre la elección de la contra');
  assert.equal(p.act, A.QTE);
  assert.equal(s.scale, c.QTE_SCALE, 'el mundo casi quieto mientras elegís');
  assert.equal(p.hp, p.hpMax, 'no recibió daño');
  assert.ok(s.notes.some(n => n.ann === '!' && n.txt.startsWith('Parry')));
  const hp = f.hp;
  const evs2 = run(s, 30, (s, k) => ({ ...NO_INPUT, atk: k === 0 }));
  assert.ok(evs2.some(e => e.k === 'counter' && e.kind === 'clavada'));
  assert.ok(f.hp < hp);
  assert.equal(f.st, 'roto', 'la CLAVADA le rompió la postura');
  assert.equal(s.stats.qte.clavada, 1);
  assert.equal(s.scale, 1, 'y el tiempo vuelve');
  assert.equal(p.hp, p.hpMax);
});

test('la contra sin elegir: se va sola, más floja', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'peon', p.x + 1.4, p.y);
  ready(s, f);
  parry(s, f);
  const evs = run(s, qteF(c) + 2);
  assert.ok(evs.some(e => e.k === 'counter' && e.kind === 'contra'));
  assert.notEqual(f.st, 'roto', 'no le rompe la postura');
  assert.equal(s.stats.qte.contra, 1);
  assert.equal(p.hp, p.hpMax);
});

test('DESVÍO: el Peón sale despedido contra la pieza de al lado', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'peon', p.x + 1.4, p.y), g = spawnFoe(s, c, 'peon', p.x + 1.6, p.y + 3);
  ready(s, f), ready(s, g);
  g.cd = 1e9;
  parry(s, f);
  const evs = run(s, 40, (s, k) => ({ ...NO_INPUT, guard: k === 0 }));
  assert.ok(evs.some(e => e.k === 'counter' && e.kind === 'desvio' && e.to === g.id), 'apuntó a la otra pieza');
  assert.ok(evs.some(e => e.k === 'hit' && e.id === g.id && e.src === 'desvio'), 'le pegó con el Peón');
  assert.ok(g.hp < g.hpMax);
  assert.equal(p.hp, p.hpMax);
});

test('DIAGONAL: se desliza a la espalda de la pieza y la corta', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'peon', p.x + 1.4, p.y);
  ready(s, f);
  parry(s, f);
  const x0 = p.x, y0 = p.y, fx = f.x, fy = f.y;
  const evs = run(s, DIAG_F + DIAG_REC + 2, (s, k) => ({ ...NO_INPUT, dodge: k === 0 }));
  assert.ok(evs.some(e => e.k === 'diag'));
  assert.ok(evs.some(e => e.k === 'diagCut' && e.id === f.id), 'cortó al llegar');
  assert.ok((p.x - fx) * (fx - x0) + (p.y - fy) * (fy - y0) > 0, 'quedó del otro lado de la pieza');
  assert.ok(f.hp < f.hpMax);
  assert.equal(p.hp, p.hpMax);
});

test('GUARDIA sostenida: tiempo lento que gasta Calma por segundo real; sin Calma, tiempo normal', () => {
  const s = lab(), p = s.hero;
  p.calma = 0.5;
  run(s, sec(c.BT_DELAY) + 1, () => ({ ...NO_INPUT, guard: true }));
  assert.equal(s.scale, c.BT_SCALE, 'tiempo lento');
  const a = p.calma;
  run(s, 6, () => ({ ...NO_INPUT, guard: true }));
  assert.ok(Math.abs(a - p.calma - 6 * c.BT_DRAIN / (c.BT_SCALE * HZ)) < 1e-9, 'gasta BT_DRAIN por segundo real');
  run(s, 4 * HZ, () => ({ ...NO_INPUT, guard: true }));
  assert.equal(p.calma, 0);
  assert.equal(p.act, A.GUARD, 'la guardia sigue');
  assert.equal(s.scale, 1, 'sin Calma no hay tiempo lento');
  run(s, HZ, () => ({ ...NO_INPUT, guard: true }));
  assert.equal(p.calma, 0, 'en guardia la Calma no vuelve');
  assert.ok(s.stats.bt > 0);
});

test('BLANCO: la guardia tarde bloquea de frente y deja pasar un poco', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'peon', p.x + 1.4, p.y);
  ready(s, f);
  while (f.st !== 'wind') step(s, c);
  const evs = run(s, 60, (s) => ({ ...NO_INPUT, ax: 1, guard: true }));
  assert.ok(evs.some(e => e.k === 'block'));
  assert.ok(p.hp < p.hpMax && p.hp > p.hpMax - 10);
});

test('ROJO: la Flor no se para (??) ni con la GUARDIA ni con el parry; el DESPEJE en el aviso la corta', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'flor', p.x + 1.5, p.y);
  ready(s, f);
  while (f.st !== 'wind') step(s, c);
  run(s, 90, () => ({ ...NO_INPUT, guard: true }));
  assert.ok(p.hp < p.hpMax);
  assert.ok(s.notes.some(n => n.ann === '??' && n.txt.includes('ROJO')), 'parar lo rojo es un ??');

  // la ventana del parry tampoco: lo ROJO no se para
  const s1 = lab(), p1 = s1.hero, f1 = spawnFoe(s1, c, 'flor', p1.x + 1.5, p1.y);
  ready(s1, f1);
  const evs1 = parry(s1, f1);
  assert.ok(!evs1.some(e => e.k === 'parry'));
  assert.ok(p1.hp < p1.hpMax);
  assert.ok(s1.notes.some(n => n.ann === '??' && n.txt.includes('ROJO')));

  const s2 = lab(), p2 = s2.hero, f2 = spawnFoe(s2, c, 'flor', p2.x + 1.5, p2.y);
  ready(s2, f2);
  while (f2.st !== 'wind') step(s2, c);
  const evs = run(s2, 30, (s, k) => ({ ...NO_INPUT, dodge: k === 0 }));
  assert.ok(evs.some(e => e.k === 'interrupt' && e.id === f2.id), 'el DESPEJE le cortó el aviso');
  assert.equal(s2.stats.interrupts, 1);
  assert.equal(p2.hp, p2.hpMax);
});

test('mortero: castiga quedarse quieto y se esquiva moviéndose', () => {
  const s = lab(), p = s.hero;
  const f = spawnFoe(s, c, 'morterista', p.x + 8, p.y);
  run(s, 8 * HZ);
  assert.ok(p.hp < p.hpMax, 'quieto, le cae');
  const s2 = lab(), p2 = s2.hero;
  spawnFoe(s2, c, 'morterista', p2.x + 8, p2.y);
  run(s2, 8 * HZ, (s) => ({ ...NO_INPUT, mx: Math.cos(s.t * 1.5 / HZ), my: Math.sin(s.t * 1.5 / HZ) })); // en círculo
  assert.equal(p2.hp, p2.hpMax, 'moviéndose, no');
  assert.ok(f);
});

test('Brote: florece si se lo ignora (??)', () => {
  const s = lab(), p = s.hero;
  const f = spawnFoe(s, c, 'brote', p.x + 6, p.y);
  run(s, sec(c.BLOOM_T) + 30);
  assert.equal(f.kind, 'flor');
  assert.ok(s.notes.some(n => n.ann === '??' && n.txt.includes('florecer')));
});

test('Caparazón: blindado salvo después de atacar; si no lo castigás, se endurece', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'caparazon', p.x + 1.8, p.y);
  ready(s, f);
  const hp0 = f.hp;
  run(s, 30, (s, k) => ({ ...NO_INPUT, ax: 1, atk: k % 2 === 0 }));
  assert.ok(hp0 - f.hp < c.ATK_DMG * 3 * 0.2, 'el golpe casi no le entra cerrado');
  // dejar que ataque y no castigar la apertura
  const s2 = lab(), p2 = s2.hero, g = spawnFoe(s2, c, 'caparazon', p2.x + 1.8, p2.y);
  ready(s2, g);
  const a0 = g.armor;
  run(s2, 6 * HZ);
  assert.ok(g.armor < a0, 'se endureció');
  assert.ok(s2.stats.windows >= 1);
});

test('DERRIBO: el GOLPE sobre lo ROTO lo ejecuta', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'peon', p.x + 2, p.y);
  ready(s, f);
  f.st = 'roto', f.rotoT = s.t + 120;
  const evs = run(s, 30, (s, k) => ({ ...NO_INPUT, atk: k === 0 }));
  assert.ok(evs.some(e => e.k === 'takedown'));
  assert.equal(f.st, 'dead');
  assert.equal(s.stats.swings, 0, 'no fue un GOLPE común');
});

test('JAQUE: con la Calma llena salta de pieza en pieza y las deja ROTAS (o caídas)', () => {
  const s = lab(), p = s.hero;
  const fs = [spawnFoe(s, c, 'peon', p.x + 2, p.y), spawnFoe(s, c, 'tirador', p.x + 4, p.y + 2), spawnFoe(s, c, 'caparazon', p.x - 2.5, p.y)];
  for (const f of fs) ready(s, f);
  p.calma = 0.9;
  run(s, 2, (s, k) => ({ ...NO_INPUT, take: k === 0 }));
  assert.notEqual(p.act, A.ULT, 'sin la Calma llena no hay JAQUE');
  run(s, 10);
  p.calma = 1;
  const evs = run(s, fs.length * ULT_STEP + ULT_END + 4, (s, k) => ({ ...NO_INPUT, take: k === 0 }));
  const j = evs.find(e => e.k === 'jaque');
  assert.ok(j && j.ids.length === 3, 'las tres piezas');
  for (const f of fs) assert.ok(f.st === 'roto' || f.st === 'dead', `${f.kind}: ${f.st}`);
  assert.equal(fs[2].st, 'roto', 'también el Caparazón cerrado queda ROTO');
  assert.equal(evs.filter(e => e.k === 'jaqueHit').length, 3);
  assert.ok(p.calma < 0.05, 'gastó toda la Calma (vuelve sola, de a poco)');
  assert.equal(p.hp, p.hpMax);
  assert.ok(s.notes.some(n => n.ann === '!!' && n.txt.startsWith('¡JAQUE!')));
});

test('GUARDIA soltada sin parar nada: la ventana del parry se pierde y espera antes de volver a guardia', () => {
  const s = lab(), p = s.hero;
  run(s, 5, () => ({ ...NO_INPUT, guard: true }));
  assert.equal(p.act, A.GUARD);
  const evs = run(s, 1);
  assert.ok(evs.some(e => e.k === 'parryOpen'));
  assert.equal(p.act, A.PARRY, 'soltarla abre la ventana');
  const evs2 = run(s, sec(c.PARRY_WIN));
  assert.ok(evs2.some(e => e.k === 'parryMiss'));
  assert.equal(p.act, A.NONE);
  assert.equal(s.stats.lags, 1);
  run(s, 3, () => ({ ...NO_INPUT, guard: true }));
  assert.notEqual(p.act, A.GUARD);
  run(s, sec(c.PARRY_LAG) + 10, () => NO_INPUT);
  run(s, 2, () => ({ ...NO_INPUT, guard: true }));
  assert.equal(p.act, A.GUARD);
});

test('tiro: el Tirador apunta adelante y el parry (soltar la GUARDIA justo antes) lo devuelve', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'tirador', p.x + 7, p.y);
  let released = false;
  const evs = run(s, 6 * HZ, (s) => {
    const b = s.bolts.find(b => !b.refl);
    const hit = b ? (dist(b.x, b.y, p.x, p.y) - p.r - 0.3) / Math.hypot(b.vx, b.vy) * HZ : 99;
    if (hit <= 4) released = true;
    return { ...NO_INPUT, guard: !released };
  });
  assert.ok(evs.some(e => e.k === 'reflect'), 'devolvió el tiro');
  assert.ok(f.hp < f.hpMax || f.st === 'dead');
});

test('el Contrincante: la mesa no se pasa, las cruces avisan lejos del héroe y la sala se limpia', () => {
  const s = newState(c, { seed: 2, room: 1 }), bot = makeBot('full');
  let maxTable = 0;
  while (!s.over && s.t < 200 * HZ) {
    const marks = s.marks.length;
    step(s, c, bot(s, c));
    for (const m of s.marks.slice(marks)) if (m.kind !== 'colgada') assert.ok(dist(m.x, m.y, s.hero.x, s.hero.y) >= c.SPAWN_MIN * 0.8 - 0.01);
    maxTable = Math.max(maxTable, onTable(s));
  }
  assert.equal(s.over, 'clear');
  assert.ok(maxTable <= s.dir.table + 2, `mesa ${maxTable} de ${s.dir.table}`);
  assert.ok(s.notes.some(n => n.side === 'n' && /^\d+\./.test(n.txt)), 'anota sus jugadas');
});

test('fiado: si vas rápido, juega por encima de la reserva', () => {
  const s = newState(c, { seed: 4 }), bot = makeBot('full');
  while (!s.over && s.t < 200 * HZ) step(s, c, bot(s, c));
  assert.equal(s.over, 'clear');
  assert.ok(s.dir.fiado > 0, 'el bot limpia rápido y le fían');
  assert.ok(s.dir.fiado <= s.dir.fiadoMax);
});

test('lectura: el hábito más marcado elige el contra', () => {
  const s = lab();
  s.stats.frames = 20 * HZ, s.stats.dmgBy = { golpe: 400, contra: 20 };
  assert.deepEqual(reading(s)[0], ['erizo', 'caparazon']);
  assert.equal(counterOf(s, reading(s)[0]), '', 'en la sala 1 todavía no hay ni Erizo ni Caparazón');
  s.dir.room = 1;
  assert.equal(counterOf(s, reading(s)[0]), 'caparazon');
  s.dir.room = 3;
  assert.equal(counterOf(s, reading(s)[0]), 'caparazon', 'el Erizo es contra del Caballo: al Alfil le llega una sala después');
  s.dir.room = 4;
  assert.equal(counterOf(s, reading(s)[0]), 'erizo', 'desde la sala 5, el Erizo');
  s.stats.dmgBy = { golpe: 10, contra: 300 };
  assert.deepEqual(reading(s)[0], ['verdugo', 'enjambre', 'morterista']);
  s.dir.room = 2;
  assert.equal(counterOf(s, reading(s)[0]), 'morterista', 'antes de la sala 4 no hay Verdugo');
  s.stats.dmgBy = {}, s.stats.flee = 6 * HZ;
  assert.deepEqual(reading(s)[0], ['sabueso']);
});

test('remontada: yendo mal, el Contrincante se confía; capturar la pieza colgada cura', () => {
  let found = null;
  for (let seed = 1; seed < 40 && !found; seed++) {
    const s = newState(c, { seed, room: 1 });
    s.hero.hp = 25, s.dir.blunderCd = 0;
    for (let k = 0; k < 30 * HZ && !s.over; k++) {
      step(s, c, NO_INPUT);
      if (s.dir.blunder?.kind === 'colgada' && s.dir.blunder.id > 0) { found = s; break; }
      if (s.hero.hp < 20) s.hero.hp = 25;
    }
  }
  assert.ok(found, 'hubo un blunder de pieza colgada');
  const s = found, f = s.foes.find(f => f.id === s.dir.blunder.id), hp = s.hero.hp;
  assert.ok(s.notes.some(n => n.ann === '??' && n.txt.startsWith('BLUNDER')));
  while (f.st === 'spawn') step(s, c);
  s.hero.x = f.x - 1, s.hero.y = f.y, s.hero.calma = 1; // el JAQUE la captura de una
  run(s, 60, (s, k) => ({ ...NO_INPUT, take: k === 0 }));
  assert.equal(f.st, 'dead');
  assert.ok(s.hero.hp > hp, 'curó');
  assert.equal(s.dir.blunder, null);
});

test('remontada: la corona se lleva sin GOLPE y la promoción cura, rompe y achica la reserva', () => {
  const s = lab(), p = s.hero;
  s.dir.bank = 20;
  const f = spawnFoe(s, c, 'peon', p.x + 3, p.y + 3);
  ready(s, f);
  s.crown = { x: p.x + 0.5, y: p.y, tx: p.x + 5, ty: p.y, carried: false, t0: 0, until: s.t + 20 * HZ, reward: 0.3 };
  s.dir.blunder = { kind: 'corona', id: 0, until: s.crown.until, reward: 0.3 };
  p.hp = 40;
  run(s, 2);
  assert.ok(p.carry, 'la levantó');
  const sw = s.stats.swings;
  run(s, 3, (s, k) => ({ ...NO_INPUT, atk: k === 1 }));
  assert.equal(s.stats.swings, sw, 'con la corona no hay GOLPE');
  const evs = run(s, 3 * HZ, () => ({ ...NO_INPUT, mx: 1 }));
  assert.ok(evs.some(e => e.k === 'promo'));
  assert.ok(p.hp > 40 && s.dir.bank < 20);
  assert.equal(s.crown, null);
  assert.equal(f.st, 'roto');
});

test('bots: el completo limpia la sala 1 y el de solo GOLPE no pasa de la 2', () => {
  for (const pol of POLICIES) assert.ok(makeBot(pol));
  const play = (pol, room, seed) => { const s = newState(c, { seed, room }), bot = makeBot(pol); while (!s.over && s.t < 200 * HZ) step(s, c, bot(s, c)); return s.over; };
  assert.equal(play('full', 0, 1), 'clear');
  assert.equal(play('golpe', 2, 1), 'dead');
});

test('fiado: cada pieza guarda solo lo prestado y paga el doble solo de eso', () => {
  let partial = 0;
  for (const [seed, room] of [[5, 0], [2, 1], [1, 2]]) {
    const s = newState(c, { seed, room }), bot = makeBot('full');
    while (!s.over && s.t < 200 * HZ) {
      const f0 = s.dir.fiado;
      step(s, c, bot(s, c));
      const lent = s.dir.fiado - f0;
      if (lent <= 0) continue;
      const nm = s.marks.filter(m => m.t0 === s.t - 1), mat = nm.reduce((a, m) => a + KINDS[m.kind].mat, 0);
      assert.equal(nm.reduce((a, m) => a + m.fiado, 0), lent);
      for (const m of nm) assert.ok(m.fiado >= 0 && m.fiado <= KINDS[m.kind].mat);
      if (lent < mat) partial++;
    }
  }
  assert.ok(partial > 0, 'hubo jugadas pagadas con reserva y fiado');
  const s = lab(), f = spawnFoe(s, c, 'sabueso', s.hero.x + 4, s.hero.y, 1), g0 = s.hero.gold;
  kill(s, c, f, 'golpe');
  assert.equal(s.hero.gold - g0, f.mat + 1, 'de un Sabueso con 1 fiado: su material + 1');
});

test('fiado: la última baja cuenta para el ritmo aunque la barra no se haya recalculado', () => {
  // Sin reserva ni nada en la mesa, a mitad de los 15 cuadros de la barra y con una racha de bajas recién anotada:
  // antes cerraba la sala con el ritmo viejo (lento); ahora fía y juega
  const s = newState(c, { seed: 7 }), d = s.dir;
  s.foes = [], s.marks = [], d.bank = 0, d.nextRefill = 0, d.blunderCd = 1e9, d.fast = false;
  s.t = 30 * HZ + 7;
  d.killLog = [[s.t - 1, c.PACE * 20 * 2]];
  step(s, c, NO_INPUT);
  assert.notEqual(s.over, 'clear');
  assert.ok(d.fiado > 0 && s.marks.length > 0, 'le fiaron una jugada');
});

test('bots: el piloto sirve para la sala siguiente (su memoria es de la sala)', () => {
  const s1 = newState(c, { seed: 1, room: 0 }), bot = makeBot('full');
  while (!s1.over && s1.t < 240 * HZ) step(s1, c, bot(s1, c));
  assert.equal(s1.over, 'clear');
  const a = newState(c, { seed: 1 + 7919, room: 1, from: s1 }), b = structuredClone(a), fresh = makeBot('full');
  while (!a.over && a.t < 240 * HZ) step(a, c, bot(a, c));
  while (!b.over && b.t < 240 * HZ) step(b, c, fresh(b, c));
  assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
});
