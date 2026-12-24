import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { RECETAS, fabrica, tasa } from '../src/audio/banco.ts';
import { cuerda, azar } from '../src/audio/materia.ts';
import { CUNA, TONO, nota } from '../src/audio/musica.ts';
import { ACUSTICA, respuesta } from '../src/audio/salas.ts';

const energia = (a, i = 0, j = a.length) => { let e = 0; for (let k = Math.floor(i); k < j; k++) e += a[k] * a[k]; return e; };
test('cada receta suena, no satura y termina en silencio', () => { for (const k in RECETAS) { const a = fabrica(k, 0, tasa(k)); let m = 0; for (const v of a) { if (!Number.isFinite(v)) assert.fail(`${k} se rompió`); m = Math.max(m, Math.abs(v)); } assert.ok(m > 0.5 && m <= 0.95, `${k} pico ${m}`); if (!RECETAS[k].lecho) assert.ok(Math.abs(a[a.length - 1]) < 0.02, `${k} chasquea`); } });
test('los lechos dan la vuelta sin salto', () => { for (const k in RECETAS) if (RECETAS[k].lecho) { const a = fabrica(k, 0, tasa(k)); let d = 0; for (let i = 1; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - a[i - 1])); assert.ok(Math.abs(a[0] - a[a.length - 1]) <= d * 1.05, k); } });
test('las variantes son distintas y la misma se repite igual', () => { const a = fabrica('tajo', 0, 44100), b = fabrica('tajo', 1, 44100), c = fabrica('tajo', 0, 44100); assert.deepEqual(a.slice(0, 500), c.slice(0, 500)); assert.notDeepEqual(a.slice(0, 500), b.slice(0, 500)); });
test('la cisterna retumba más que la fragua, y afuera menos que adentro', () => { const cola = (r, ab) => { const [a] = respuesta(16000, r, 1, ab); return energia(a, 16000 * 0.5) / energia(a); }; assert.ok(cola('temple', false) > cola('fragua', false) * 2); for (const r in ACUSTICA) assert.ok(cola(r, true) < cola(r, false), r); });
test('la cuerda está afinada', () => { for (const f of [55, 110, 196]) { const a = cuerda(44100, 1, f, azar(3), 0.6), n = 12000; let mejor = 0, q = 0; const T = 44100 / f; for (let l = Math.floor(T * 0.9); l < T * 1.1; l++) { let s = 0; for (let i = 0; i < n; i++) s += a[4000 + i] * a[4000 + i + l]; if (s > mejor) { mejor = s; q = l; } } assert.ok(Math.abs(q - T) <= T * 0.012 + 1, `${f} Hz: ${44100 / q}`); } });
test('la cuna cabe en el modo de cada región', () => { for (const r in TONO) { const T = TONO[r]; assert.equal(T.modo.length, 7); for (const p of [T.cuero, T.chico, T.hierro]) assert.equal(p.length, 16); for (const g of CUNA) if (g >= 0) assert.ok(nota(T, g) >= T.raiz && nota(T, g) < T.raiz + 12); } });
test('todo lo que pide el director existe en el banco', () => { for (const f of ['sonido', 'audio/ambiente', 'audio/musica', 'audio/mesa']) for (const m of readFileSync(new URL(`../src/${f}.ts`, import.meta.url), 'utf8').matchAll(/(?:\bt\(|toca\((?:\d, )?|lecho\()'([a-z-]+)'/g)) assert.ok(RECETAS[m[1]], `${f}: ${m[1]}`); for (const k of ['enjambre', 'tirador', 'guardian', 'vigia', 'plomada', 'zarza', 'arpia', 'mortero', 'muela', 'devana', 'anguila', 'rondana', 'coro', 'nodriza']) assert.ok(RECETAS[`voz-${k}`], k); });
test('una capa de música callada vuelve a tocar aunque su volumen siga clavado en cero', async () => {
  const { Musica } = await import('../src/audio/musica.ts'), tocadas = [], c = { currentTime: 0, createGain: () => ({ gain: { value: 0, setTargetAtTime() {} }, connect: (x) => x }), createWaveShaper: () => ({ connect: (x) => x }) };
  const m = { c, musica: {}, brillo: { frequency: { setTargetAtTime() {} } }, lecho: () => ({}), pon() {}, toca: (k) => { tocadas.push(k); } }, M = new Musica(m), anda = (a, n) => { for (let i = 0; i < n; i++) { c.currentTime += 1 / 60; M.actualizar({ pelea: 0, rango: 0, jefe: 0, apuro: 0, region: 'fragua', ...a }, 1 / 60); } };
  anda({}, 300); assert.ok(!tocadas.includes('m-cuero')); anda({ pelea: 0.7 }, 300); assert.ok(tocadas.includes('m-cuero') && tocadas.includes('m-cuerito')); tocadas.length = 0; anda({ pelea: 0.7, apuro: 1 }, 300); assert.ok(tocadas.includes('m-arco'));
});
