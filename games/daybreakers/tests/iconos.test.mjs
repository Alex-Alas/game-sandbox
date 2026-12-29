import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import { ATLAS, COLUMNAS, FILAS } from '../src/ui/atlas.ts'; import { icono, tira } from '../src/ui/iconos.ts';

test('hay un archivo por cada fila de la hoja de iconos, y ninguno de más', () => {
  assert.equal(FILAS, Math.ceil(ATLAS.length / COLUMNAS)); for (let y = 0; y < FILAS; y++) assert.ok(existsSync(fileURLToPath(tira(y))), `falta la fila ${y}: python arte/recorte.py la escribe al guardar`);
  assert.equal(readdirSync(new URL('../src/ui/iconos/', import.meta.url)).length, FILAS);
});
test('cada icono apunta a su fila y a su columna', () => { for (const [i, n] of ATLAS.entries()) { const s = icono(n); assert.ok(s.includes(`href="${tira(Math.floor(i / COLUMNAS))}"`) && s.includes(`viewBox="${(i % COLUMNAS) * 128} 0 128 128"`), n); } });
