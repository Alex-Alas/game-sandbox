// Cosas que ya se rompieron una vez y se notan jugando.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATALOGO, sola } from '../src/sim/museo.ts';
import { Partida } from '../src/sim/partida.ts';

test('ninguna animación del menú pisa a otra con el mismo nombre', () => {
  const css = readFileSync(new URL('../src/ui/estilo.css', import.meta.url), 'utf8'), n = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]);
  assert.deepEqual(n.filter((x, i) => n.indexOf(x) !== i), []);
});
test('ninguna corriente empuja a quien sube caminando por una rampa', () => {
  for (const s of CATALOGO) {
    const g = new Partida({ semilla: 1, clase: 'cazador', castillo: sola(s.id, s.regiones[0], false, false), conEnemigos: false });
    for (const p of g.lev.porTramo[0] ?? []) {
      if (p.t !== 'viento' || p.dir.y < 0.5 || p.acto) continue; const b = p.caja, ys = [];
      for (let x = b.min.x + 0.3; x < b.max.x; x += 0.7) for (let z = b.min.z + 0.3; z < b.max.z; z += 0.7) { const r = g.mundo.rayo({ x, y: b.max.y - 0.1, z }, { x: 0, y: -1, z: 0 }, b.max.y - b.min.y + 0.6); if (r && r.n.y > 0.6 && r.n.y < 0.995 && r.p.y + 0.6 > b.min.y && r.p.y < b.max.y - 4) ys.push(r.p.y); }
      assert.ok(ys.length < 4, `${s.id}: la corriente pisa una rampa a ${ys[0]?.toFixed(1)} m`);
    }
  }
});
test('las torres salen por el techo: el último tramo se camina por la azotea, por encima de la boca', () => {
  for (const id of ['torreon', 'callejon']) { const s = CATALOGO.find((x) => x.id === id), d = sola(id, s.regiones[0], false, false).tramos[0].dato; assert.ok(d.boca, id); assert.ok(d.salidas[0].p.y >= d.boca.p.y - 0.01, id); assert.ok(d.salidas[0].p.y - d.entradas[0].p.y > 40, `${id} sube poco`); }
});
