// El criterio de toda sala: nadie sale caminando, en ningún mundo.
import assert from 'node:assert/strict';
import test from 'node:test';
import { caminando } from '../src/sim/andar.ts';
import { suelto } from '../src/sim/castillo.ts';
import { LIENZOS } from '../src/sim/lienzos.ts';
import { Partida } from '../src/sim/partida.ts';
import { TODOS, TRAMOS, tramo } from '../src/sim/tramos.ts';

// En las arenas el reto es el jefe; la raíz enseña a caminar, la cima es el final y `caida` se cruza cayendo entre cuchillas.
const APARTE = /^(arena|raiz|cima|caida)/;
const salas = TODOS.filter((id) => !APARTE.test(id));
for (let k = 0; k < 4; k++) test(`nadie sale caminando (${k + 1}/4)`, () => {
  for (const [i, id] of salas.entries()) if (i % 4 === k) for (const lienzo of ['alba', LIENZOS[i % 11], LIENZOS[(i * 5 + 3) % 11]]) {
    const g = new Partida({ semilla: 1, clase: 'pendulo', castillo: suelto(id), conEnemigos: false, lienzo }), r = caminando(g, g.castillo.tramos[0]);
    assert.ok(!r.sale, `${id} en ${lienzo} se cruza sin saltar`); assert.ok(r.casillas > 20, `${id}: la inundación no salió de la puerta`);
  }
});
test('la inundación sí encuentra una salida cuando la hay', () => { const g = new Partida({ semilla: 1, clase: 'pendulo', castillo: suelto('arenaFragua'), conEnemigos: false }); assert.ok(caminando(g, g.castillo.tramos[0]).sale); });
test('ningún reino pisa el nombre de una sala', () => { const l = TRAMOS.map((t) => t.id); assert.equal(new Set(l).size, l.length); });
test('los hitos del camino nunca quedan en el aire de un hueco', () => { for (const id of salas) for (const r of tramo(id).retos ?? []) { const m = { x: (r.a.x + r.b.x) / 2, y: (r.a.y + r.b.y) / 2, z: (r.a.z + r.b.z) / 2 }; for (const h of tramo(id).rutas.flat()) assert.ok(Math.hypot(h.p.x - m.x, h.p.z - m.z) > 0.5 || Math.abs(h.p.y - m.y) > 0.9, `${id}: hito en el hueco`); } });
