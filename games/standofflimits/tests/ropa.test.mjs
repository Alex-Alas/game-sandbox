import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ROPERO, PARTES, vestido, alAzar, abierto } from '../src/ropa.js';
import { SOMBREROS, BOTAS, ARMAS, SOGAS, ROSTROS, ESPALDAS, TINTES } from '../src/libro/ropero.js';
import { cuerpos, personaje, brazosDe } from '../src/libro/cuenteros.js';
import { CUENTEROS } from '../src/datos.js';
import { todos } from '../tools/roces.mjs';
import { Anfitrion } from '../src/juego/anfitrion.js';

const DIBUJO = { sombrero: SOMBREROS, botas: BOTAS, arma: ARMAS, soga: SOGAS, rostro: ROSTROS, espalda: ESPALDAS, tinte: TINTES };
test('cada prenda se dibuja y tiene foto', () => { for (const k of PARTES) { const ids = ROPERO[k].de.map(p => p.id); assert.equal(new Set(ids).size, ids.length); for (const id of ids) { if (['propio', 'nada'].includes(id)) continue; assert.ok(DIBUJO[k][id], `${k} ${id}`); assert.ok(existsSync(new URL(`../../../public/standofflimits/ropa/${k}-${id}.webp`, import.meta.url)), `foto ${k}-${id}`); } } });
test('cada cuentero se arma con cualquier prenda, sin números rotos', () => { for (const c of CUENTEROS) assert.ok(cuerpos.includes(c.id)); for (const k of PARTES) ROPERO[k].de.forEach((p, i) => { const id = cuerpos[i % cuerpos.length], g = personaje(id, { [k]: p.id }); let n = 0; g.traverse(m => { const a = m.geometry?.attributes.position; if (a) { n += a.count / 3; for (let i = 0; i < a.array.length; i += 7) assert.ok(Number.isFinite(a.array[i]), `${id} ${k} ${p.id}`); } }); assert.ok(n > 1000); assert.equal(brazosDe(id, { [k]: p.id }).length, 2); }); });
test('lo que llega de fuera se limpia', () => { assert.deepEqual(vestido({ sombrero: 'gallina', botas: '__proto__', arma: 5, soga: 'canamo', cosa: 'x' }), { sombrero: 'gallina' }); for (const m of [null, 3, 'x', []]) assert.deepEqual(vestido(m), {}); });
test('hay mucho abierto desde el principio y los bots se visten distinto', () => { for (const k of PARTES) assert.ok(ROPERO[k].de.filter(p => abierto(p, 0)).length >= 5, k); const v = new Set(); for (let i = 0; i < 40; i++) { const r = alAzar(i); assert.deepEqual(vestido(r), r); v.add(JSON.stringify(r)); } assert.ok(v.size > 30); });
test('la ropa llega a la partida y se cambia en caliente', () => { const a = new Anfitrion({ semilla: 3 }); a.entra(1, { nombre: 'Ana', cuentero: 'huesos', ropa: { sombrero: 'corona', arma: 'nada' } }); const mia = () => a.asientos.find(x => x.de === 1).ropa; assert.deepEqual(mia(), { sombrero: 'corona' }); a.recibe(1, { t: 'yo', nombre: 'Ana', cuentero: 'huesos', ropa: { botas: 'conejo' } }); assert.deepEqual(mia(), { botas: 'conejo' }); a.recibe(1, { t: 'empieza', reglas: {}, suelta: true }); assert.deepEqual(mia(), { botas: 'conejo' }); assert.ok(a.asientos.some(x => x.de == null && Object.keys(x.ropa).length)); });
test('nada atraviesa a nada: cada cuentero con cada sombrero y cada espalda', () => assert.deepEqual(todos(), []));
