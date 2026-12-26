import test from 'node:test';
import assert from 'node:assert/strict';
import { nueva, paso, SALA } from '../src/sim.js';
test('nunca se sale de la sala', () => { for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const s = nueva(); for (let i = 0; i < 600; i++) paso(s, 1 / 60, { x, z }); assert.ok(s.p.x > 0 && s.p.x < SALA.X && s.p.z > 0 && s.p.z < SALA.Z); } });
