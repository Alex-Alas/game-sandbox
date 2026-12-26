import test from 'node:test';
import assert from 'node:assert/strict';
import { nueva, paso, piloto, altura, posible, SALA, VIDA } from '../src/sim.js';
const corre = (s, seg, f) => { const ev = []; for (let i = 0; i < seg * 60; i++) { s.ev.length = 0; paso(s, 1 / 60, f(s, i)); ev.push(...s.ev); if (s.fase === 'gano' || s.fase === 'perdio') break; } return ev; };

test('el piloto vence a La Mano, sube la escalera y sale por la puerta', () => { const s = nueva(), ev = corre(s, 240, piloto); assert.equal(s.fase, 'gano', `quedó en ${s.fase}, vida ${s.p.vida}, mano ${s.m.vida}, t ${s.t.toFixed(0)}`); assert.ok(ev.some(e => e.k === 'pega' && e.tr)); });
test('quedarse quieto pierde: La Mano es una amenaza de verdad', () => { const s = nueva(); corre(s, 60, () => ({})); assert.equal(s.fase, 'perdio'); });
test('la escalera sube y el muro de la terraza no se trepa', () => { const s = nueva(); s.m.est = 'muere'; s.m.vida = 0; Object.assign(s.p, { x: 6.5, z: 2 }); corre(s, 1.2, () => ({ x: 1, z: 0 })); assert.ok(Math.abs(s.p.y - SALA.alto) < .01); const q = nueva(); q.m.est = 'muere'; q.m.vida = 0; Object.assign(q.p, { x: 14, z: 5.5 }); corre(q, 1, () => ({ x: 0, z: -1 })); assert.equal(q.p.y, 0); assert.ok(q.p.z >= SALA.terraza.z); });
test('morder a La Mano trabada pega cuatro veces más', () => { const s = nueva(); Object.assign(s.m, { est: 'trabada', c: .3, x: 9, z: 8, y: 0 }); Object.assign(s.p, { x: 7.4, z: 8, giro: Math.PI / 2 }); s.ev.length = 0; corre(s, .4, (_, i) => ({ muerde: i === 0 })); assert.equal(s.m.vida, VIDA.mano - 4); });
test('el dash atraviesa el golpe', () => { const s = nueva(); Object.assign(s.m, { est: 'aviso', c: .66, x: 9, z: 8, y: 0, hecho: 1 }); Object.assign(s.p, { x: 7, z: 8 }); corre(s, .15, (_, i) => ({ x: -1, dash: i === 0 })); assert.equal(s.p.vida, VIDA.sarna); });
test('La Mano siempre cae en un lugar con piso parejo', () => { for (let x = 0; x < 18; x += .5) for (let z = 0; z < 14; z += .5) { const [a, b] = posible(x, z, 1.35), h = altura(a, b); assert.ok(h === 0 || h === SALA.alto, `${x},${z} → ${a},${b} h ${h}`); } });
