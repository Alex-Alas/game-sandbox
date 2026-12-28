// Lo que presta cada mundo: que cada útil haga lo suyo, se cargue peleando y se devuelva al cruzar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LIENZOS } from '../src/sim/lienzos.ts';
import { sola } from '../src/sim/museo.ts';
import { quieto } from '../src/sim/jugador.ts';
import { Partida } from '../src/sim/partida.ts';
import { CARGA, UTIL } from '../src/sim/prestadas.ts';
import { dist, v3 } from '../src/sim/vec.ts';

const DT = 1 / 120;
function escena(lienzo, clase = 'cazador') {
  const g = new Partida({ semilla: 3, clase, lienzo, castillo: sola('organo', 'fragua', false, false), conEnemigos: false }), e = quieto(); for (let i = 0; i < 90; i++) g.tick(e);
  return { g, e, anda: (s, q = {}) => { for (let i = 0; i < s / DT; i++) { g.tick({ ...e, ...q }); } }, toca: () => { g.tick({ ...e, prestado: true }); g.tick(e); } };
}
const pon = (g, dx = 0, dz = 5, k = 'enjambre') => { const p = g.jugador.pos, n = g.nacer(k, v3(p.x + dx, p.y, p.z + dz), g.tramo); n.estado = 'sigue'; n.t = 9; n.vida = n.vidaMax = 900; return n; };

test('cada mundo presta un útil, y el castillo de siempre ninguno', () => {
  assert.deepEqual(Object.keys(UTIL).sort(), [...LIENZOS].sort()); assert.equal(escena('alba').g.presta.k, null);
  for (const l of LIENZOS) { const { g } = escena(l); assert.equal(g.presta.k, l); assert.ok(g.presta.carga >= 1, l); }
});
for (const l of LIENZOS) test(`${l}: gasta una carga y le hace algo al que está enfrente`, () => {
  const { g, e, toca, anda } = escena(l), yaw = g.jugador.yaw, en = pon(g, Math.sin(yaw) * 4, Math.cos(yaw) * 4); e.yaw = yaw; if (l === 'verde') e.pitch = -0.25; toca(); assert.ok(g.presta.carga < 1, 'no gastó');
  if (l === 'ps1') { assert.ok(g.presta.ficha); const p = { ...g.presta.ficha.p }; anda(0.5); toca(); assert.ok(dist(g.jugador.pos, p) < 0.6); } anda(1.6); assert.ok(en.vida < en.vidaMax, `${l} no pegó`);
  assert.ok([g.jugador.pos.x, g.jugador.pos.y, g.jugador.pos.z].every(Number.isFinite));
});
test('sin carga no sale, y las bajas la devuelven', () => {
  const { g, toca, anda } = escena('taller'); toca(); anda(0.5); g.vaciar(); toca(); assert.ok(g.vaciar().some((s) => s.t === 'presta-falla'));
  for (let i = 0; i < 3; i++) { const en = pon(g); g.golpear(en, 9999, 'corte', v3(0, 0, 1)); } assert.ok(g.presta.carga >= 1); for (let i = 0; i < 20; i++) g.presta.baja(true); assert.equal(g.presta.carga, CARGA.cabe);
});
test('esperar sin nadie enfrente no carga', () => { const { g, toca, anda } = escena('sol'); toca(); const c = g.presta.carga; anda(3); assert.equal(g.presta.carga, c); });
test('la luna frena a los enemigos y a sus bolas, no a quien juega', () => {
  const { g, toca, anda } = escena('medianoche'), en = pon(g, 0, 8); toca(); assert.ok(en.lento > 2); g.disparar({ pos: v3(en.pos.x + 9, en.pos.y + 4, en.pos.z), vel: v3(10, 0, 0), de: 'enemigo', dano: 1 }); const x = g.bolas[0].pos.x; anda(0.5); assert.ok(g.bolas[0].pos.x - x < 1.2);
});
test('la goma borra lo que estaba por pegar y devuelve tiempo', () => {
  const { g, toca } = escena('taller'), p = g.jugador.pos; for (let i = 0; i < 4; i++) g.disparar({ pos: v3(p.x + 6, p.y + 2, p.z), vel: v3(0, 0, 0.1), de: 'enemigo', dano: 1 }); g.zona({ c: { ...p }, r: 3, alto: 2, aviso: 5, dura: 1, dano: 9, causa: 'sol' }); g.reloj = 50; toca(); assert.equal(g.bolas.length, 0); assert.equal(g.zonas.length, 0); assert.ok(g.reloj > 51);
});
test('la flor y la torre suben más que un salto doble', () => { for (const l of ['cuento', 'damero']) { const { g, toca, anda } = escena(l), y = g.jugador.pos.y; toca(); let m = 0; for (let i = 0; i < 90; i++) { g.tick(quieto()); m = Math.max(m, g.jugador.pos.y - y); } assert.ok(m > 4.2, `${l}: ${m.toFixed(1)}`); } });
test('no tira al jefe por el aire', () => { const { g, toca } = escena('crepusculo'), yaw = g.jugador.yaw, en = pon(g, Math.sin(yaw) * 5, Math.cos(yaw) * 5, 'guardian'); en.jefe = true; toca(); assert.ok(en.lanzado <= 0); });
test('las mejoras tocan el útil: más usos, más daño, más carga y el recuerdo del reino anterior', () => {
  const vida = (ids) => { const { g, anda, toca } = escena('cuento'); for (const id of ids) g.dar(id); const n = pon(g, 0, 3), v = n.vida; toca(); anda(0.1); return v - n.vida; };
  const base = vida([]); assert.ok(base > 0); assert.ok(vida(['mano-ajena', 'mano-ajena']) > base * 1.6);
  const { g, anda } = escena('maqueta'); g.dar('bolsillo'); g.presta.cambia('maqueta', g.jugador.mods); assert.equal(g.presta.carga, CARGA.llega + 1); for (let i = 0; i < 20; i++) g.presta.baja(false, g.jugador.mods); assert.equal(g.presta.carga, CARGA.cabe + 1); anda(0.1);
  const t = escena('tinta'); t.g.dar('sin-devolver'); t.g.presta.cambia('tinta', t.g.jugador.mods); assert.equal(t.g.presta.carga, 3); t.toca(); t.g.presta.baja(true, t.g.jugador.mods); t.anda(1); assert.ok(t.g.presta.carga <= 2);
  const r = escena('cuento'); r.g.dar('recuerdo'); r.g.presta.previo = 'taller'; r.g.vaciar(); r.toca(); assert.deepEqual(r.g.vaciar().filter((s) => s.t === 'presta').map((s) => s.d.k), ['cuento', 'taller']);
  for (const p of LIENZOS) { const q = escena('verde'); q.g.dar('recuerdo'); q.g.presta.previo = p; q.toca(); q.anda(1); assert.ok(!q.g.fin && Number.isFinite(q.g.jugador.pos.y), p); }
});
