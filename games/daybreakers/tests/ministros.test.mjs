// El gabinete: cuatro jefes que se reparten las arenas con los de siempre. Se los puede vencer, avisan antes de doler y cada uno respeta su regla.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Bot } from '../src/sim/bot.ts';
import { suelto } from '../src/sim/castillo.ts';
import { Azar } from '../src/sim/azar.ts';
import { llamarJefe, NOMBRES, quienEspera } from '../src/sim/jefes.ts';
import { quieto } from '../src/sim/jugador.ts';
import { Partida } from '../src/sim/partida.ts';
import { acatar } from '../src/sim/replica.ts';
import { v3 } from '../src/sim/vec.ts';
import { toca } from '../src/sim/zonas.ts';

const CASAS = { tipografa: 'arenaFragua', aerostato: 'arenaViento', ancla: 'arenaTemple', juez: 'arenaFilo' }, CLASES = ['cazador', 'artillera', 'pendulo', 'hilandera', 'veladora'], ARENAS = Object.values(CASAS);
const pelea = (jefe, o = {}) => { const g = new Partida({ semilla: 5, clase: 'cazador', jefe, castillo: suelto(CASAS[jefe]), ...o }); g.conReloj = false; return g; };
const cara = (jefe, o) => { const g = pelea(jefe, { conEnemigos: false, ...o }); for (let i = 0; i < 60; i++) g.tick(quieto()); llamarJefe(g, 0); g.vaciar(); return g; };

for (const jefe of Object.keys(CASAS)) for (const clase of CLASES) test(`${NOMBRES[jefe]} se puede vencer con ${clase}`, () => {
  for (const semilla of [4, 13, 22]) { const g = pelea(jefe, { semilla, clase, dificultad: 0 }), b = new Bot(g); for (let i = 0; i < 12; i++) g.dar(g.mejoras.ofrecer(new Azar(i + 9), 'nivel').ops[0].id); for (let i = 0; i < 120 * 400; i++) { g.jugador.vida = Math.max(g.jugador.vida, 60); g.tick(b.piensa(g)); if (g.vaciar().some((s) => s.t === 'jefe-muere')) return; } }
  assert.fail(`${clase} no pudo`);
});
test('en cada vuelta esperan dos de siempre y dos ministros, y en la siguiente los otros', () => {
  const vistos = new Set(); for (let semilla = 1; semilla <= 40; semilla++) { const l = (jefes) => ARENAS.map((a) => quienEspera({ semilla, jefes, o: {} }, a)), a = l(0), b = l(4); assert.equal(a.filter((k) => k in CASAS).length, 2, `semilla ${semilla}`); a.forEach((k, i) => { assert.notEqual(k, b[i]); vistos.add(k); }); } assert.equal(vistos.size, 8);
});
test('quedarse quieto se paga, y siempre hay aviso antes', () => { for (const jefe of Object.keys(CASAS)) { const g = cara(jefe), j = g.jugador; let dio = false; for (let i = 0; i < 120 * 40 && !dio; i++) { g.tick(quieto()); for (const z of g.zonas) assert.ok(z.aviso >= 0.75 || z.tira, `${jefe}: ${z.causa} avisa ${z.aviso}`); dio = j.vida < 100; } assert.ok(dio, `${jefe} no lastimó`); } });
test('entre dos renglones y del otro lado de la sentencia no pasa nada', () => {
  const z = { c: v3(0, -8, 0), r: 56, alto: 56, corte: { a: 0, de: -2, a2: 2 } }, m = { ...z, corte: { a: Math.PI / 2, de: 0.6, a2: 60 } }; assert.ok(toca(z, v3(30, 0, 0), 1.8)); assert.ok(!toca(z, v3(0, 0, 3), 1.8)); assert.ok(toca(m, v3(9, 20, 9), 1.8)); assert.ok(!toca(m, v3(-1, 0, 0), 1.8));
  for (const jefe of ['tipografa', 'juez']) { const g = cara(jefe); let llenos = 0, n = 0; for (let i = 0; i < 120 * 60; i++) { g.jugador.vida = 100; g.tick(quieto()); g.vaciar(); const l = g.zonas.filter((q) => q.corte && q.t >= q.aviso); if (!l.length) continue; n++; let libre = 0; for (let x = -30; x <= 30; x += 2) for (let y = 8; y <= 64; y += 2) if (!l.some((q) => toca(q, v3(g.castillo.tramos[0].o.x + x, 1, g.castillo.tramos[0].o.z + y), 1.8))) libre++; if (libre < 200) llenos++; } assert.ok(n > 0, jefe); assert.equal(llenos, 0, `${jefe} tapó la sala entera`); }
});
test('HOT AIR arrastra sin lastimar, y el viento llega igual a quien juega de invitado', () => {
  const g = pelea('aerostato', { conEnemigos: false }), j = g.jugador; for (let i = 0; i < 60; i++) g.tick(quieto()); g.enemigos = []; const x0 = j.pos.z, q = { q: 'zona', z: { c: v3(j.pos.x, j.pos.y, j.pos.z + 30), r: 60, alto: 2, aviso: 0.1, dura: 1.5, dano: 0, causa: 'aire', tira: 20 } }; assert.ok(acatar(g, q, false)); for (let i = 0; i < 150; i++) g.tick(quieto()); assert.ok(j.pos.z > x0 + 1.5, `${j.pos.z - x0}`); assert.equal(j.vida, 100);
  const n = g.zonas.length; for (const mal of [{ tira: 1e9 }, { corte: { a: 0, de: -1e9, a2: 1 } }, { corte: { a: 'x', de: 0, a2: 1 } }]) acatar(g, { q: 'zona', z: { ...q.z, ...mal } }, false); assert.ok(g.zonas.slice(n).every((z) => Math.abs(z.tira) <= 60 && (!z.corte || (Number.isFinite(z.corte.a) && Math.abs(z.corte.de) <= 200))), 'dejó pasar cualquier número');
});
