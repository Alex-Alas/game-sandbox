// Pruebas de F3 (node --test): el Brote que se arranca de un golpe (DD-35), la run (puertas, premios, Tuercas,
// Gambitos, tipos de daño, contrajuego, enroque), los élites, el nivel 1 (Escudero, Brasero, Tambor, Carcelero) y la
// Dama de las Criptas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cfgOf, effCfg } from '../src/sim/params.ts';
import { newState, NO_INPUT, HZ, A, sec } from '../src/sim/state.ts';
import { step } from '../src/sim/sim.ts';
import { spawnFoe, windF, makeElite, KINDS } from '../src/sim/foes.ts';
import { hurtHero, hitFoe, kill } from '../src/sim/combat.ts';
import { doors, claim, pick, buy, enter, TUERCAS, GAMBITS } from '../src/sim/run.ts';
import { JUGADAS } from '../src/sim/director.ts';
import { makeBot } from '../src/sim/bot.ts';
import { phaseOf } from '../src/sim/boss.ts';

const c = cfgOf();
function lab(o = {}) {
  const s = newState(c, { seed: 7, ...o });
  s.dir.bank = 0.5, s.dir.bankMax = 0, s.dir.nextRefill = 1e9, s.dir.blunderCd = 1e9;
  return s;
}
const run = (s, n, f = () => NO_INPUT) => { const evs = []; for (let k = 0; k < n; k++) { step(s, c, typeof f === 'function' ? f(s, k) : f); evs.push(...s.ev); } return evs; };
const ready = (s, f) => { while (f.st === 'spawn') step(s, c); };
const cleared = (o = {}) => { const s = newState(c, { seed: 5, ...o }); s.over = 'clear'; return s; };

test('los valores de Alex son los de fábrica: Alfil a 4,5 m/s, derribo a 3,6 m, Caballo con 65 de vida', () => {
  assert.equal(c.RUN, 4.5);
  assert.equal(c.TAKE_RANGE, 3.6);
  assert.equal(c.C_HP, 65);
  assert.equal(newState(c, { cls: 'caballo' }).hero.hpMax, 65);
});

test('Brote: un GOLPE lo arranca (DD-35) y el GOLPE lo prefiere a la par de otra pieza', () => {
  const s = lab(), p = s.hero;
  const b = spawnFoe(s, c, 'brote', p.x + 1.9, p.y), q = spawnFoe(s, c, 'peon', p.x - 1.6, p.y);
  ready(s, b), ready(s, q);
  run(s, 20, (s, k) => ({ ...NO_INPUT, atk: k === 0 }));
  assert.equal(b.st, 'dead', 'un golpe alcanza');
  assert.equal(q.hp, q.hpMax);
});

test('Flor: recién florecida tarda 2 s en atacar y su barrido avisa más de lo que tarda en cruzarlo el Alfil', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'brote', p.x + 1.5, p.y);
  run(s, sec(c.BLOOM_T) + 20);
  assert.equal(f.kind, 'flor');
  const t0 = s.t;
  while (f.st !== 'wind' && s.t - t0 < 5 * HZ) step(s, c);
  assert.ok(s.t - (t0 - 20) >= sec(2) - 2, `atacó a los ${(s.t - t0 + 20) / HZ} s`);
  // en el aviso, caminando derecho a 4,5 m/s, sale del alcance (2,6 m + su radio)
  assert.ok(windF(c, f) / HZ * c.RUN > KINDS.flor.melee.reach + p.r, 'se puede salir caminando');
});

test('puertas: dos premios, deterministas; la última sala del acto lleva al jefe y después sigue el acto 2', () => {
  const a = cleared({ room: 1 }), b = cleared({ room: 1 });
  const da = doors(a, c), db = doors(b, c);
  assert.deepEqual(da, db);
  assert.ok(da.length >= 2 && da.every(d => d.prize !== 'jefe'));
  const last = cleared({ room: c.ACT_ROOMS - 1 });
  assert.equal(last.run.n, c.ACT_ROOMS);
  assert.deepEqual(doors(last, c), [{ kind: 'jefe', prize: 'jefe' }]);
  const boss = enter(last, c, { kind: 'jefe', prize: 'jefe' }, 9);
  assert.equal(boss.run.kind, 'jefe');
  assert.equal(boss.run.n, c.ACT_ROOMS, 'el jefe no cuenta como sala');
  boss.over = 'clear';
  boss.hero.hp = 10;
  const cl = claim(boss, c);
  assert.equal(boss.hero.hp, boss.hero.hpMax, 'el jefe cura todo');
  assert.equal(boss.run.act, 1);
  assert.equal(cl.offer.what, 'tuerca');
  const next = doors(boss, c);
  assert.ok(next.every(d => d.kind !== 'jefe'));
  const r2 = enter(boss, c, next[0], 11);
  assert.equal(r2.run.n, 1);
  assert.equal(r2.dir.elites, 1, 'desde el acto 2, élites en las salas comunes');
});

test('contrajuego: con poca vida aparece seguido; más material, dos élites, y paga cura grande y un Gambito', () => {
  let offered = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const s = newState(c, { seed, room: 1 }); s.over = 'clear'; s.hero.hp = 15;
    if (doors(s, c).some(d => d.kind === 'contrajuego')) offered++;
  }
  assert.ok(offered >= 14, `ofrecido ${offered}/20`);
  let full = 0;
  for (let seed = 1; seed <= 20; seed++) if (doors(cleared({ seed, room: 1 }), c).some(d => d.kind === 'contrajuego')) full++;
  assert.equal(full, 0, 'con la vida llena, nunca');
  const s = cleared({ room: 2 });
  const r = enter(s, c, { kind: 'contrajuego', prize: 'contrajuego' }, 3);
  const normal = enter(s, c, { kind: 'sala', prize: 'oro' }, 3);
  assert.ok(r.dir.bank > normal.dir.bank * 1.3);
  assert.equal(r.dir.elites, 2);
  r.over = 'clear', r.hero.hp = 20;
  const cl = claim(r, c);
  assert.ok(cl.heal >= Math.round(r.hero.hpMax * c.CONTRA_HEAL) - 1);
  assert.equal(cl.offer.what, 'gambito');
  assert.equal(claim(r, c).offer, null, 'se cobra una vez');
});

test('Tuercas: vida (cura y sube el máximo), paso (velocidad), Filo (más daño de CORTE) y resistencia (menos daño de su tipo)', () => {
  const s = cleared();
  const cl = claim(s, c);
  assert.equal(cl.offer.what, 'tuerca');
  assert.equal(cl.offer.ids.length, 3);
  assert.ok(cl.offer.ids.every(id => TUERCAS.find(t => t.id === id && (!t.cls || t.cls === 'alfil'))));
  const hp0 = s.hero.hpMax;
  pick(s, c, 'tuerca', 'vida');
  assert.equal(s.hero.hpMax, hp0 + 12);
  pick(s, c, 'tuerca', 'paso'), pick(s, c, 'tuerca', 'paso');
  assert.ok(Math.abs(effCfg(c, s.run).RUN - c.RUN * 1.12) < 1e-9);
  // Filo: el GOLPE pega +15 %
  const a = lab(), b = lab();
  b.run.tuercas.corte = 1;
  const fa = spawnFoe(a, c, 'peon', a.hero.x + 1.4, a.hero.y), fb = spawnFoe(b, c, 'peon', b.hero.x + 1.4, b.hero.y);
  ready(a, fa), ready(b, fb);
  hitFoe(a, c, fa, 10, 0, 'golpe'), hitFoe(b, c, fb, 10, 0, 'golpe');
  assert.ok(Math.abs((fb.hpMax - fb.hp) - 11.5) < 1e-6);
  assert.equal(fa.hpMax - fa.hp, 10);
  // Ceniza: el fuego quema menos; la Cota no cambia lo que no es CORTE
  const x = lab(), y = lab();
  y.run.tuercas.r_fuego = 2, y.run.tuercas.r_corte = 3;
  hurtHero(x, c, 20, 'mortero', true, 0, 0, false), hurtHero(y, c, 20, 'mortero', true, 0, 0, false);
  assert.ok(Math.abs((y.hero.hpMax - y.hero.hp) - (x.hero.hpMax - x.hero.hp) * 0.7) < 1e-6);
});

test('Gambitos: Voto de silencio (el GOLPE solo derriba; la CLAVADA pega el doble) y Sin correa (SALTO sin recarga, Hambre ×2)', () => {
  const s = lab(), p = s.hero;
  s.run.gambits.push('voto');
  const f = spawnFoe(s, c, 'peon', p.x + 1.4, p.y);
  ready(s, f);
  run(s, 30, (s, k) => ({ ...NO_INPUT, atk: k === 0 }));
  assert.equal(s.stats.swings, 0, 'no hay GOLPE común');
  f.st = 'roto', f.rotoT = s.t + 120;
  run(s, 30, (s, k) => ({ ...NO_INPUT, atk: k === 0 }));
  assert.equal(f.st, 'dead', 'el DERRIBO sí');
  const g = spawnFoe(s, c, 'caparazon', p.x + 1.6, p.y);
  ready(s, g);
  hitFoe(s, c, g, c.CLAVADA_DMG, 0, 'clavada');
  assert.ok(Math.abs(g.hpMax - g.hp - c.CLAVADA_DMG * 2 * g.armor) < 1e-6, 'la CLAVADA pega el doble (también contra la coraza)');
  const k = newState(c, { cls: 'caballo' });
  k.run.gambits.push('correa');
  const e = effCfg(c, k.run);
  assert.equal(e.JUMP_CD, 0);
  assert.equal(e.HUNGER, c.HUNGER * 2);
  // Sacrificio: −30 % de vida y blunders más seguido
  const q = cleared();
  q.run.prize = 'gambito';
  pick(q, c, 'gambito', 'sacrificio');
  assert.equal(q.hero.hpMax, 70);
  assert.ok(effCfg(c, q.run).BLUNDER_CD < c.BLUNDER_CD);
  assert.ok(GAMBITS.every(g => g.txt.length > 10));
});

test('oro: la puerta paga y las TABLAS se compran con oro', () => {
  const s = cleared();
  s.run.prize = 'oro';
  claim(s, c);
  assert.equal(s.hero.gold, c.ORO_GOLD);
  s.hero.gold = c.BUY_COST + 1, s.hero.hp = 30;
  const h = buy(s, c);
  assert.equal(h, Math.round(s.hero.hpMax * c.BUY_HEAL));
  assert.equal(s.hero.gold, 1);
  assert.equal(buy(s, c), 0, 'sin plata no');
});

test('ENROQUE: el élite guarda la ficha; con ella, morir te deja en una esquina con media vida (una vez)', () => {
  const s0 = cleared({ room: 2 });
  const s = enter(s0, c, { kind: 'enroque', prize: 'enroque' }, 4);
  assert.equal(s.dir.elites, 1);
  assert.ok(s.run.enroqueSeen);
  // el Contrincante juega el élite en la primera jugada
  for (let k = 0; k < 4 * HZ && s.run.elite < 0; k++) step(s, c);
  const e = s.foes.find(f => f.id === s.run.elite);
  assert.ok(e && e.elite === 'blindado', 'un élite blindado guarda la ficha');
  kill(s, c, e, 'golpe');
  assert.equal(s.run.enroque, 1);
  // morir con la ficha
  const t = lab();
  t.run.enroque = 1;
  const f = spawnFoe(t, c, 'peon', t.hero.x + 2, t.hero.y);
  ready(t, f);
  hurtHero(t, c, 999, 'peon', false, f.x, f.y, false);
  assert.equal(t.over, 'dead');
  const evs = run(t, 1);
  assert.equal(t.over, '', 'el enroque lo salvó');
  assert.ok(evs.some(x => x.k === 'castle'));
  assert.equal(t.hero.hp, Math.round(t.hero.hpMax * c.ENROQUE_HP));
  assert.ok(t.hero.invT > t.t + HZ, 'invulnerable un rato');
  assert.ok(Math.hypot(t.hero.x - f.x, t.hero.y - f.y) > 8, 'lejos de la pieza');
  assert.equal(t.run.enroque, 0);
  hurtHero(t, c, 999, 'peon', false, f.x, f.y, false);
  run(t, 1);
  assert.equal(t.over, 'dead', 'sin ficha, se muere');
});

test('élites: Blindado (×0,6), Vínculo (×0,4 con la pareja viva), Rencoroso (círculo ROJO al morir) y Veloz (avisa más corto)', () => {
  const s = lab(), p = s.hero;
  const a = spawnFoe(s, c, 'peon', p.x + 3, p.y, 0, 0, 'blindado');
  assert.ok(Math.abs(a.hpMax - KINDS.peon.hp * c.FOE_HP * c.ELITE_HP) < 1e-6);
  ready(s, a);
  hitFoe(s, c, a, 10, 0, 'golpe');
  assert.ok(Math.abs(a.hpMax - a.hp - 6) < 1e-6);
  const v = spawnFoe(s, c, 'peon', p.x - 3, p.y, 0, 0, 'vinculo'), mate = spawnFoe(s, c, 'peon', p.x - 4, p.y);
  ready(s, v), ready(s, mate);
  run(s, 1);
  assert.equal(v.link, mate.id);
  hitFoe(s, c, v, 10, 0, 'golpe');
  assert.ok(Math.abs(v.hpMax - v.hp - 4) < 1e-6);
  kill(s, c, mate, 'golpe');
  hitFoe(s, c, v, 10, 0, 'golpe');
  assert.ok(Math.abs(v.hpMax - v.hp - 14) < 1e-6, 'sin pareja, le entra todo');
  const r = spawnFoe(s, c, 'peon', p.x, p.y + 4, 0, 0, 'rencoroso');
  kill(s, c, r, 'golpe');
  assert.ok(s.shells.some(sh => sh.src === 'rencor'));
  const q = spawnFoe(s, c, 'peon', p.x, p.y - 4), w = spawnFoe(s, c, 'peon', p.x, p.y - 5, 0, 0, 'veloz');
  assert.ok(windF(c, w) < windF(c, q));
});

test('Escudero: el escudo para todo lo de frente; por la espalda le entra', () => {
  const s = lab(), p = s.hero;
  const e = spawnFoe(s, c, 'escudero', p.x + 2, p.y);
  ready(s, e);
  e.x = p.x + 2, e.y = p.y, e.dx = -1, e.dy = 0; // mira al héroe
  hitFoe(s, c, e, 20, 10, 'golpe');
  assert.equal(e.hp, e.hpMax, 'de frente, nada');
  assert.ok(e.post < e.postMax, 'la postura baja un poco');
  e.dx = 1; // de espaldas (el héroe queda atrás)
  hitFoe(s, c, e, 20, 10, 'golpe');
  assert.equal(e.hpMax - e.hp, 20);
  // se pone entre vos y lo que protege
  const s2 = lab(), p2 = s2.hero;
  const t2 = spawnFoe(s2, c, 'tirador', p2.x + 7, p2.y), e2 = spawnFoe(s2, c, 'escudero', p2.x + 7, p2.y + 3);
  ready(s2, t2), ready(s2, e2);
  run(s2, 3 * HZ);
  assert.equal(e2.link, t2.id);
  const between = Math.hypot(e2.x - (t2.x + p2.x) / 2, e2.y - (t2.y + p2.y) / 2);
  assert.ok(Math.hypot(e2.x - t2.x, e2.y - t2.y) < 2.5 && e2.x < t2.x, `entre los dos (a ${between.toFixed(1)} m del medio)`);
});

test('Brasero: tira brasas donde ibas; el fuego quema poco y se apaga cuando muere', () => {
  const s = lab(), p = s.hero, b = spawnFoe(s, c, 'brasero', p.x + 6, p.y);
  ready(s, b);
  for (let k = 0; k < 8 * HZ && !s.fires.length; k++) step(s, c);
  assert.ok(s.fires.length >= 1, 'dejó fuego');
  const fi = s.fires[0];
  assert.ok(Math.hypot(fi.x - p.x, fi.y - p.y) > 1, 'no en tu cabeza: al lado');
  p.x = fi.x, p.y = fi.y, p.invT = 0;
  const hp = p.hp;
  run(s, HZ);
  assert.ok(hp - p.hp > c.FIRE_DPS * 0.5 && hp - p.hp < c.FIRE_DPS * 1.5, `quemó ${hp - p.hp}`);
  assert.notEqual(p.act, A.HURT, 'sin aturdir');
  assert.ok(s.notes.some(n => n.txt.includes('fuego del Brasero')));
  kill(s, c, b, 'golpe');
  assert.equal(s.fires.length, 0, 'se apagó todo lo suyo');
});

test('Tambor: el redoble potencia a las de alrededor (más rápidas y avisos más cortos)', () => {
  const s = lab(), p = s.hero;
  const d = spawnFoe(s, c, 'tambor', p.x + 9, p.y), q = spawnFoe(s, c, 'peon', p.x + 7, p.y + 1);
  ready(s, d), ready(s, q);
  const w0 = windF(c, q);
  const evs = run(s, 8 * HZ, () => NO_INPUT);
  assert.ok(evs.some(e => e.k === 'drum'));
  q.buffT = s.t + 100, q.stT = s.t;
  assert.ok(windF(c, q) < w0);
  assert.ok(s.notes.some(n => n.txt.startsWith('El Tambor')));
});

test('Carcelero (MORADO): la GUARDIA no lo para (??) y un GOLPE en el aviso lo corta', () => {
  const s = lab(), p = s.hero, f = spawnFoe(s, c, 'carcelero', p.x + 1.5, p.y);
  ready(s, f);
  while (f.st !== 'wind') step(s, c);
  run(s, 60, () => ({ ...NO_INPUT, guard: true }));
  assert.ok(p.hp < p.hpMax, 'te agarró');
  assert.ok(s.notes.some(n => n.ann === '??' && n.txt.includes('en guardia')));
  const s2 = lab(), p2 = s2.hero, f2 = spawnFoe(s2, c, 'carcelero', p2.x + 1.5, p2.y);
  ready(s2, f2);
  while (f2.st !== 'wind') step(s2, c);
  const evs = run(s2, 40, (s, k) => ({ ...NO_INPUT, atk: k === 0 }));
  assert.ok(evs.some(e => e.k === 'interrupt' && e.id === f2.id), 'el GOLPE cortó el agarre');
  assert.equal(p2.hp, p2.hpMax);
});

test('el nivel 1 se presenta solo y desde su sala', () => {
  const intro = Object.fromEntries(JUGADAS.filter(j => j.intro && ['escudero', 'brasero', 'tambor', 'carcelero'].includes(j.pcs[0])).map(j => [j.pcs[0], j.from]));
  assert.deepEqual(intro, { escudero: 1, brasero: 2, tambor: 3, carcelero: 4 });
});

test('la Dama: entra en su sala, cambia de fase (enroca y entran piezas), no cae de un DERRIBO y al morir se rinden sus piezas', () => {
  const s0 = cleared({ room: c.ACT_ROOMS - 1 });
  const s = enter(s0, c, { kind: 'jefe', prize: 'jefe' }, 3);
  assert.equal(s.dir.bank, 0);
  for (let k = 0; k < 3 * HZ && s.dir.boss < 0; k++) step(s, c);
  const d = s.foes.find(f => f.id === s.dir.boss);
  assert.ok(d && d.kind === 'dama');
  assert.equal(d.hpMax, c.BOSS_HP);
  // ROTA: el DERRIBO le saca BOSS_TAKE de la vida y se levanta
  ready(s, d);
  d.st = 'roto', d.rotoT = s.t + 200, d.post = 0;
  s.hero.x = d.x - 2.4, s.hero.y = d.y, s.hero.invT = s.t + 999;
  const hp = d.hp;
  run(s, 30, (s, k) => ({ ...NO_INPUT, atk: k === 0 }));
  assert.ok(d.st !== 'dead');
  assert.ok(Math.abs(hp - d.hp - c.BOSS_HP * c.BOSS_TAKE) < 1, `le sacó ${hp - d.hp}`);
  // fase 2: enroca e invulnerable; el Contrincante recibe material
  d.hp = d.hpMax * 0.6;
  const evs = run(s, 40);
  assert.equal(phaseOf(d), 2);
  assert.ok(evs.some(e => e.k === 'phase' && e.ph === 2));
  assert.ok(s.dir.bankMax > 0);
  run(s, 3 * HZ);
  assert.ok(s.foes.some(f => f.kind !== 'dama' && f.st !== 'dead') || s.marks.length > 0, 'entran piezas');
  // cae: se rinden
  kill(s, c, d, 'golpe');
  assert.ok(s.foes.every(f => f.st === 'dead'));
  run(s, 2);
  assert.equal(s.over, 'clear');
});

test('la Dama: la embestida es ROJA y en línea; salir de costado la esquiva', () => {
  const s = lab({ room: 6, door: { kind: 'jefe', prize: 'jefe' } }), p = s.hero;
  s.dir.bank = 0.5;
  const d = spawnFoe(s, c, 'dama', p.x + 8, p.y);
  ready(s, d);
  d.st = 'move', d.cd = 0;
  run(s, 2);
  assert.equal(d.wn, 1, 'de lejos, embiste');
  assert.equal(d.st, 'wind');
  // quedarse en la línea: pega
  const hp = p.hp;
  run(s, 2 * HZ);
  assert.ok(p.hp < hp, 'en la línea, pega');
  // salir de costado en el aviso: no
  const s2 = lab({ room: 6 }), p2 = s2.hero, d2 = spawnFoe(s2, c, 'dama', p2.x + 8, p2.y);
  ready(s2, d2);
  d2.st = 'move', d2.cd = 0;
  run(s2, 2);
  run(s2, 50, () => ({ ...NO_INPUT, my: 1 }));
  run(s2, HZ);
  assert.equal(p2.hp, p2.hpMax);
});

test('determinista con la run, los élites y el nivel 1; el estado va y viene por JSON', () => {
  const play = () => {
    const s = newState(c, { seed: 9, room: 4, door: { kind: 'contrajuego', prize: 'contrajuego' } }), bot = makeBot('full');
    s.run.tuercas = { corte: 2, r_fuego: 1 }, s.run.gambits = ['envenenado'];
    for (let k = 0; k < 40 * HZ && !s.over; k++) step(s, c, bot(s, c));
    return s;
  };
  const a = play(), b = play();
  assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
  assert.ok(a.foes.some(f => f.elite) || a.stats.kills > 3);
});
