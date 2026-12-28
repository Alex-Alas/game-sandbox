// Lo que solo se rompe en la versión compilada: el compactador cambia los nombres de funciones y clases.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { REINOS } from '../src/sim/reinos.ts';

const SRC = new URL('../src/', import.meta.url), fuentes = readdirSync(SRC, { recursive: true }).filter((f) => f.endsWith('.ts'));

test('ningún identificador sale del nombre de una función o de una clase', () => {
  for (const f of fuentes) for (const [i, l] of readFileSync(new URL(f.replaceAll('\\', '/'), SRC), 'utf8').split('\n').entries()) assert.ok(!/(hacer|constructor|[Ff]n|func)\.name\b/.test(l), `${f}:${i + 1} usa .name`);
});
test('cada reino se llama como la obra que levanta', () => { for (const r of REINOS) assert.equal(r.hacer().d.id ?? r.id, r.id); });
