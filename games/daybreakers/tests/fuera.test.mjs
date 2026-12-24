// Las rutas por fuera del muro: se recorren enteras y caerse de ellas devuelve a la sala.
import test from 'node:test';
import assert from 'node:assert/strict';
import { suelto } from '../src/sim/castillo.ts';
import { Partida } from '../src/sim/partida.ts';
import { Bot } from '../src/sim/bot.ts';
import { CATALOGO, sola } from '../src/sim/museo.ts';

test('cada desvío exterior se recorre de ventana a ventana sin caerse', () => {
  const mal = []; let hay = 0;
  for (const s of CATALOGO) { const d = sola(s.id).tramos[0].dato, orig = d.rutas[0]; for (const [i, q] of d.desvios.entries()) { hay++; d.rutas[0] = [...orig.slice(0, q.de + 1), ...q.ps.map((p) => ({ p })), ...orig.slice(q.a)];
    try { const g = new Partida({ semilla: 1, clase: 'pendulo', castillo: suelto(s.id), conEnemigos: false, dificultad: 0 }); g.conReloj = false; const b = new Bot(g, () => 0); b.rieles = false; let n = 0; while (!g.fin && !b.listo && n++ < 60 * 120) { g.tick(b.piensa(g)); g.vaciar(); } if (!b.listo || g.caidas) mal.push(`${s.id} ${i}: listo ${b.listo}, ${g.caidas} caídas, hito ${b.k}`); } finally { d.rutas[0] = orig; } } }
  assert.ok(hay >= 6); assert.deepEqual(mal, []);
});
test('las ventanas anchas de los costados tienen balcón, y quien se cae afuera vuelve', () => {
  assert.ok(CATALOGO.filter((s) => { const t = sola(s.id).tramos[0]; return !t.dato.planta && !t.dato.redondo && t.vols.length > 1; }).length > 15);
  const g = new Partida({ semilla: 1, clase: 'pendulo', castillo: suelto('fundicion'), conEnemigos: false, dificultad: 0 }); const quieto = { mx: 0, mz: 0, yaw: 0, pitch: 0 }; for (let i = 0; i < 120; i++) { g.tick(quieto); g.vaciar(); } const v = g.castillo.tramos[0].vols[0]; g.jugador.pos = { x: v.max.x + 9, y: 14, z: 30 }; for (let i = 0; i < 6 * 120; i++) { g.tick(quieto); g.vaciar(); } assert.equal(g.caidas, 1); assert.ok(g.jugador.pos.x < v.max.x);
});
