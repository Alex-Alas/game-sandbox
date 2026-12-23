import test from 'node:test';
import assert from 'node:assert/strict';
import { TECLAS, VERSION, abrir, anotar, leer, nuevo } from '../src/progreso.ts';

const R = { paso: 3, bajas: 0, fin: 'gano', clase: 'cazador', arma: 0, dificultad: 0, infinito: false, semilla: 1, t: 1500, altura: 160, puntaje: 9000, jefes: 3, juramentos: [] };

test('un guardado va y vuelve igual', () => { const p = nuevo(); anotar(p, R); p.opciones.fov = 110; p.ultima.clase = 'pendulo'; assert.deepEqual(leer(JSON.stringify(p)), p); });
test('con basura arranca un progreso nuevo, sin romperse', () => { for (const t of [null, '', '{', '[]', '7', 'null', '"x"', '{"v":"a","opciones":[1],"normal":7,"armas":{"a":1},"ultima":null}']) assert.deepEqual(leer(t), nuevo(), String(t)); });
test('lo dañado se repara y lo sano se conserva', () => { const p = leer(JSON.stringify({ v: 2, opciones: { fov: 9999, volumen: 'fuerte', sensibilidad: 2 }, infinito: { artillera: { altura: 88, puntos: -4 } }, dificultades: 77, armas: ['cazador', 'dragón', 3], mejoras: ['ladron', 'trampa'] })); assert.equal(p.opciones.fov, 120); assert.equal(p.opciones.volumen, 0.8); assert.equal(p.opciones.sensibilidad, 2); assert.equal(p.infinito.artillera.altura, 88); assert.equal(p.infinito.artillera.puntos, 0); assert.equal(p.dificultades, 4); assert.deepEqual(p.armas, ['cazador']); assert.deepEqual(p.mejoras, ['ladron']); });
test('dos acciones en la misma tecla vuelven a las de fábrica', () => { const p = leer(JSON.stringify({ v: 2, teclas: { ...TECLAS, salto: 'KeyW' } })); assert.deepEqual(p.teclas, TECLAS); });
test('la versión 1 migra sus alturas y su sensibilidad', () => { const p = leer(JSON.stringify({ v: 1, sensibilidad: 1.5, record: { pendulo: 64 } })); assert.equal(p.v, VERSION); assert.equal(p.opciones.sensibilidad, 1.5); assert.equal(p.infinito.pendulo.altura, 64); });
test('los desbloqueos salen una sola vez', () => { const p = nuevo(); assert.deepEqual(anotar(p, { ...R, fin: 'murio', jefes: 1 }).map((n) => n.t), ['arma']); const n = anotar(p, R).map((x) => x.t); assert.deepEqual(n.sort(), ['dificultad', 'mejora', 'mejora', 'record']); assert.equal(p.dificultades, 3); assert.equal(anotar(p, R).length, 0); assert.equal(anotar(p, { ...R, dificultad: 2 }).length, 1); assert.equal(p.dificultades, 4); });
test('sin permiso para guardar se juega igual', () => { const { p, guardar } = abrir(() => { throw new Error('bloqueado'); }); assert.deepEqual(p, nuevo()); guardar(); });
test('las novedades se cuentan una vez, y solo a quien ya jugaba', () => { assert.equal(leer(null).novedad, nuevo().novedad); const p = leer(JSON.stringify({ v: 2, partidas: 3 })); assert.equal(p.novedad, 0); p.novedad = nuevo().novedad; assert.equal(leer(JSON.stringify(p)).novedad, nuevo().novedad); });
