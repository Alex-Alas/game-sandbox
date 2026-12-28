// BORRADOR (`presagio`): un golpe devuelve a la puerta, el tiempo gastado no vuelve y el estilo se cobra al terminar la sala.
import assert from 'node:assert/strict';
import test from 'node:test';
import { quieto } from '../src/sim/jugador.ts';
import { N } from '../src/sim/numeros.ts';
import { Partida } from '../src/sim/partida.ts';
import { cobrar, vale } from '../src/sim/presagio.ts';
import { dist, v3 } from '../src/sim/vec.ts';

const nueva = (semilla = 1, clase = 'cazador') => new Partida({ semilla, clase, presagio: true });
const anda = (g, s, f = () => ({})) => { const ev = []; for (let i = 0; i < s * 120; i++) { g.tick({ ...quieto(), yaw: g.jugador.yaw, ...f(i) }); ev.push(...g.vaciar()); if (g.oferta) g.elegir(0); } return ev; };
const hay = (ev, t) => ev.some((e) => e.t === t);

test('un solo golpe despierta en la puerta, y el tiempo gastado no vuelve', () => {
  const g = nueva(), j = g.jugador, ini = { ...g.pres.ini.p }; anda(g, 1, () => ({ mz: 1 })); assert.equal(g.pres.veces, 0); assert.ok(dist(j.pos, ini) > 5); const antes = g.reloj; j.gracia = 0; assert.ok(g.herir(1, v3(j.pos.x, j.pos.y, j.pos.z + 1), 'tajo'));
  const ev = anda(g, N.presagio.rebobina + 0.6); assert.ok(hay(ev, 'despierta') && hay(ev, 'presagio')); assert.ok(dist(j.pos, ini) < 1.5, String(dist(j.pos, ini))); assert.ok(g.reloj < antes); assert.equal(g.pres.veces, 1); assert.equal(g.fin, null);
});
test('caer al vacío también despierta', () => { const g = nueva(); anda(g, 1); g.caer(); const ev = anda(g, 1.5); assert.ok(hay(ev, 'despierta')); assert.equal(g.pres.veces, 1); });
test('el tiempo solo entra al terminar la sala, y más estilo vale más', () => {
  const g = nueva(); anda(g, 0.5); const r = g.reloj; g.sumarReloj(30); assert.equal(g.reloj, r); const poco = vale(g, g.pres); g.ganarXp(400); assert.ok(vale(g, g.pres) > poco); const s = vale(g, g.pres); cobrar(g); assert.ok(Math.abs(g.reloj - r - s) < 0.01, `${g.reloj} ${r} ${s}`); cobrar(g); assert.ok(g.reloj < r + s + 0.01);
});
test('al despertar, la sala vuelve a ser la misma', () => {
  const foto = (g) => g.enemigos.filter((e) => e.tramo === g.pres.tramo).map((e) => `${e.k}:${e.pos.x.toFixed(1)},${e.pos.z.toFixed(1)}`).sort().join(' ');
  for (const semilla of [1, 2, 3]) { const g = nueva(semilla); g.conEnemigos; const tomar = () => { const ev = []; for (let i = 0; i < 240; i++) { g.jugador.gracia = 1; g.tick({ ...quieto(), yaw: g.jugador.yaw }); ev.push(...g.vaciar().filter((e) => e.t === 'aparece' || e.t === 'nace').map((e) => e.d.k)); } return ev.join(); }; const a = tomar(); g.jugador.gracia = 0; g.herir(1, null, 'tajo'); anda(g, N.presagio.rebobina + 0.05); const b = tomar(); assert.equal(b, a, `semilla ${semilla}`); void foto; }
});
test('nadie muere apenas despierta: quieto en la puerta se aguanta', () => {
  for (let semilla = 1; semilla <= 8; semilla++) { const g = nueva(semilla); const n = g.castillo.tramos.length; for (const i of [0, 2, 4, 6, 8].filter((x) => x < n)) { const r = g.lev.rutas[i]?.[0]; if (!r) continue; g.pasarA(i, { p: r[0].p, yaw: 0 }); g.jugador.pos = v3(r[0].p.x, r[0].p.y + 0.05, r[0].p.z); g.pres.veces = 0; g.reloj = 60; anda(g, N.presagio.gracia + 0.4); assert.equal(g.pres.veces, 0, `semilla ${semilla} tramo ${i} ${g.castillo.tramos[i].id}: ${g.causa}`); } }
});
