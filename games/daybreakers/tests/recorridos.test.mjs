// Ningún peligro móvil atraviesa la piedra: se barre su recorrido completo contra los sólidos fijos de su sala.
import test from 'node:test';
import assert from 'node:assert/strict';
import { levantar, suelto } from '../src/sim/castillo.ts';
import { TODOS } from '../src/sim/tramos.ts';
import { mas, por, unidad, v3 } from '../src/sim/vec.ts';

const ids = [...new Set(TODOS)];
/** Cuánto libre tiene una hoja en cada ángulo de su barrido, a cada lado de su grosor. */
export function holgura(lev, p, pasos = 180) {
  const tope = p.vaiven || Math.PI, r = [];
  for (let i = 0; i <= pasos; i++) { const a = -tope + (2 * tope * i) / pasos, d = unidad(mas(por(p.u, Math.sin(a)), p.w, Math.cos(a))); const g = lev.mundo.rayo(mas(p.c, d, 1.2), d, p.largo - 1.2, 0.15); r.push(g ? g.t + 1.2 : Infinity); }
  return r;
}
test('las cuchillas barren aire, no piedra', () => {
  const mal = []; for (const id of ids) { const lev = levantar(suelto(id)); lev.porTramo.flat().forEach((p) => { if (p.t !== 'cuchilla') return; const h = holgura(lev, p), n = h.filter((x) => x < Infinity).length; if (n) mal.push(`${id} c=${p.c.x.toFixed(1)},${p.c.y.toFixed(1)},${p.c.z.toFixed(1)} largo=${p.largo} vaiven=${p.vaiven} tocan ${n}/181 desde ${Math.min(...h).toFixed(1)}`); }); } assert.deepEqual(mal, []);
});
test('prensas y balsas no atraviesan la piedra en su recorrido', () => {
  const mal = []; for (const id of ids) { const lev = levantar(suelto(id)); for (const p of lev.porTramo.flat()) { if (p.t !== 'prensa' && p.t !== 'flota') continue; const rec = p.t === 'prensa' ? p.recorrido : p.rec; for (const x of [-0.9, 0, 0.9]) for (const z of [-0.9, 0, 0.9]) { const o = v3(p.c.x + x * p.h.x, p.c.y + p.h.y + 0.05, p.c.z + z * p.h.z); p.solido.on = false; const g = lev.mundo.rayo(o, v3(0, 1, 0), rec, 0); p.solido.on = true; if (g) mal.push(`${id} ${p.t} ${g.t.toFixed(1)}/${rec} con ${g.s.mat}`); } } } assert.deepEqual([...new Set(mal)], []);
});
