import test from 'node:test';
import assert from 'node:assert/strict';
import { APUNTES, FINAL, HERRAMIENTAS, HOJAS, OFICIO, PROLOGO, TITULO_FIN, cierre, hojaNueva } from '../src/historia.ts';
import { leer, nuevo } from '../src/progreso.ts';
import { suelto } from '../src/sim/castillo.ts';
import { CLASES } from '../src/sim/clases.ts';
import { N } from '../src/sim/numeros.ts';
import { Partida } from '../src/sim/partida.ts';
import { v3 } from '../src/sim/vec.ts';

const ENEMIGOS = ['enjambre', 'tirador', 'guardian', 'vigia', 'plomada', 'zarza', 'arpia', 'mortero', 'anguila', 'rondana', 'muela', 'devana', 'guiverno', 'desvelado', 'coro', 'ratero', 'gato', 'nodriza', 'alfil', 'tintero', 'gota', 'estatica', 'sahumador', 'rezagado', 'seta', 'armazon', 'calamar', 'semaforo', 'cerrojo', 'farsante', 'fraguador', 'veleta', 'campana', 'astro', 'tipografa', 'aerostato', 'ancla', 'juez', 'nucleo', 'dia'];
test('todo lo que se enfrenta tiene su entrada, y cada clase su línea', () => {
  assert.deepEqual(HERRAMIENTAS.map((h) => h.k).sort(), [...ENEMIGOS].sort()); for (const k of ENEMIGOS) assert.ok(N[k], k); assert.equal(new Set(HERRAMIENTAS.map((h) => h.nombre)).size, HERRAMIENTAS.length);
  for (const c of CLASES) for (const k of ['nombre', 'el', 'puso', 'frase', 'historia', 'final']) assert.ok(OFICIO[c][k].length > 1, `${c} ${k}`); assert.equal(new Set(CLASES.map((c) => OFICIO[c].puso)).size, CLASES.length); assert.ok(PROLOGO.length && FINAL.length);
});
test('las hojas salen en orden y se terminan', () => { const q = []; for (let i = 0; i < HOJAS.length; i++) { const h = hojaNueva(q); assert.equal(h, `hoja${i + 1}`); assert.ok(APUNTES.has(h)); q.push(h); } assert.equal(hojaNueva(q), null); assert.equal(hojaNueva(['hoja2']), 'hoja1'); });
test('cada final se cuenta distinto', () => { assert.equal(new Set(Object.values(TITULO_FIN)).size, 3); assert.equal(new Set(CLASES.map((c) => cierre('gano', c, false))).size, CLASES.length); for (let n = 0; n < 7; n++) assert.ok(cierre('murio', 'cazador', false, n)); assert.notEqual(cierre('tiempo', 'cazador', true), cierre('tiempo', 'cazador', false)); });
test('el cuaderno se guarda, descarta lo inventado y falta en los guardados viejos', () => { const p = nuevo(); p.cuaderno = ['prologo', 'dia', 'hoja3']; assert.deepEqual(leer(JSON.stringify(p)).cuaderno, p.cuaderno); assert.deepEqual(leer(JSON.stringify({ ...p, cuaderno: ['dia', 'dia', 'dragon', 7, 'hoja99'] })).cuaderno, ['dia']); assert.deepEqual(leer('{"v":3,"partidas":4}').cuaderno, []); assert.deepEqual(leer('{"v":3,"cuaderno":"x"}').cuaderno, []); });
test('al vencer a cualquiera se avisa quién fue: de ahí sale el cuaderno', () => { const g = new Partida({ semilla: 1, clase: 'cazador', castillo: suelto('arenaFragua'), conEnemigos: false }); g.conReloj = false; const p = g.jugador.pos; for (const k of ['enjambre', 'rondana', 'dia']) { const e = g.nacer(k, v3(p.x, p.y, p.z + 6)); e.estado = 'sigue'; g.vaciar(); g.golpear(e, 1e6, 'corte', v3(0, 0, 1), p); assert.ok(g.vaciar().some((s) => s.t === 'muerte' && s.d.k === k), k); } });
