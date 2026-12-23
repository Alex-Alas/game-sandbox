import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const T = readFileSync(new URL('../src/entrada.ts', import.meta.url), 'utf8');
test('el ratón se pide antes que la pantalla completa, que gasta el permiso del clic', () => { const l = T.split('\n').find((x) => x.includes('tomar(): void')); assert.ok(l.indexOf('this.pedir()') > 0 && l.indexOf('this.pedir()') < l.indexOf('this.cuidar()')); });
