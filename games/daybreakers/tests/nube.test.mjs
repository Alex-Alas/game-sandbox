import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import nube, { olvidar } from '../nube/src/index.js';
import { leer, nuevo } from '../src/progreso.ts';
import { caudal, unir } from '../src/union.ts';

/** D1 de mentira sobre SQLite de verdad: la misma consulta, la misma base. */
function base() { const d = new DatabaseSync(':memory:'); d.exec(readFileSync(new URL('../nube/guardado.sql', import.meta.url), 'utf8')); return { prepare: (q) => ({ bind: (...v) => ({ first: async () => d.prepare(q).get(...v) ?? null, run: async () => ({ meta: { changes: Number(d.prepare(q).run(...v).changes) } }) }) }) }; }
const GENTE = { 'llave-compro': [1, true], 'llave-otra1': [2, true], 'llave-curioso': [3, false], 'llave-duenio': [9, false], 'llave-ajena': [9, null] }; let pedidos = 0, caido = false;
globalThis.fetch = async (u, o) => { pedidos++; if (caido) return new Response('', { status: 503 }); const g = GENTE[o.headers.authorization.slice(7)]; if (!g) return new Response('{}', { status: 401 }); return String(u).endsWith('/profile') ? Response.json({ user: { id: g[0] } }) : g[1] === null ? new Response('{}', { status: 403 }) : Response.json({ owns: g[1], game_id: 77 }); };
const CUBO = { 'novedad.json': '{"version":"1.1.0"}', '1.1.0.asar': 'juego' };
const arma = () => { olvidar(); caido = false; const env = { DB: base(), JUEGO: '77', DUENOS: '9', PAQUETES: { get: async (k) => (k in CUBO ? { body: CUBO[k], size: CUBO[k].length } : null) } }; return async (m, llave, datos, ruta = '/v1/guardado') => { const r = await nube.fetch(new Request(`https://x.test${ruta}`, { method: m, headers: llave ? { authorization: `Bearer ${llave}` } : {}, body: datos === undefined ? undefined : typeof datos === 'string' ? datos : JSON.stringify(datos) }), env); return [r.status, await r.json()]; }; };

test('entra quien compró y la persona dueña; nadie más', async () => { const p = arma(); assert.equal((await p('GET'))[0], 401); assert.equal((await p('GET', 'llave-falsa'))[0], 401); assert.deepEqual(await p('GET', 'llave-curioso'), [403, { error: 'sin-compra' }]); assert.equal((await p('GET', 'llave-ajena'))[0], 401); assert.equal((await p('GET', 'llave-duenio'))[0], 200); assert.deepEqual(await p('GET', 'llave-compro'), [200, { datos: null, rev: 0, cuando: 0 }]); });
test('cada quien ve lo suyo, y un equipo atrasado no pisa al otro', async () => {
  const p = arma(), a = nuevo(); a.partidas = 4; assert.equal((await p('PUT', 'llave-compro', { datos: a, rev: 0 }))[1].rev, 1); const [s, d] = await p('PUT', 'llave-compro', { datos: nuevo(), rev: 0 }); assert.deepEqual([s, d.rev, d.datos.partidas], [409, 1, 4]);
  a.partidas = 5; assert.equal((await p('PUT', 'llave-compro', { datos: a, rev: 1 }))[1].rev, 2); assert.equal((await p('PUT', 'llave-compro', { datos: a, rev: 1 }))[0], 409); assert.equal((await p('GET', 'llave-otra1'))[1].rev, 0); await p('DELETE', 'llave-compro'); assert.equal((await p('GET', 'llave-compro'))[1].datos, null);
});
test('lo roto, lo enorme y lo desconocido se rechazan', async () => { const p = arma(), k = 'llave-compro'; for (const x of ['{', '[]', '{"datos":[],"rev":0}', '{"datos":{},"rev":0}', '{"datos":{"v":4},"rev":-1}']) assert.equal((await p('PUT', k, x))[0], 400, x); assert.equal((await p('PUT', k, { datos: { v: 4, x: 'a'.repeat(70000) }, rev: 0 }))[0], 413); assert.equal((await p('GET', k, undefined, '/otra'))[0], 404); assert.equal((await p('POST', k, {}))[0], 405); });
test('itch.io se pregunta una vez por tanda; si se cae no echa a nadie como si no hubiera comprado', async () => { const p = arma(); pedidos = 0; await p('GET', 'llave-compro'); await p('GET', 'llave-compro'); assert.equal(pedidos, 2); caido = true; assert.equal((await p('GET', 'llave-otra1'))[0], 502); });

test('la novedad es pública; el paquete, solo para quien compró', async () => {
  arma(); const env = { JUEGO: '77', PAQUETES: { get: async (k) => (k in CUBO ? { body: CUBO[k], size: CUBO[k].length } : null) } }, p = (ruta, llave) => nube.fetch(new Request(`https://x.test${ruta}`, { headers: llave ? { authorization: `Bearer ${llave}` } : {} }), env);
  assert.deepEqual(await (await p('/v1/novedad')).json(), { version: '1.1.0' }); assert.equal((await p('/v1/paquete/1.1.0')).status, 401); assert.equal((await p('/v1/paquete/1.1.0', 'llave-curioso')).status, 403); const r = await p('/v1/paquete/1.1.0', 'llave-compro'); assert.equal(await r.text(), 'juego'); assert.equal(r.headers.get('content-length'), '5');
  assert.equal((await p('/v1/paquete/9.9.9', 'llave-compro')).status, 404); assert.equal((await p('/v1/paquete/novedad.json', 'llave-compro')).status, 404); delete env.PAQUETES; assert.equal((await p('/v1/novedad')).status, 404);
});

const rico = () => { const a = nuevo(), b = nuevo(); a.cuando = 10; b.cuando = 20; a.partidas = 8; b.partidas = 3; a.cera = 5; a.casa[0] = 2; b.cera = 60; a.armas = ['cazador']; b.armas = ['pendulo']; a.normal.cazador = { altura: 150, puntos: 900, victorias: 2, tiempo: 700 }; b.normal.cazador = { altura: 90, puntos: 1200, victorias: 1, tiempo: 640 }; a.opciones.sensibilidad = 2; b.opciones.sensibilidad = 0.4; a.libres = { sol: 4 }; b.libres = { sol: 2, tinta: 1 }; a.visitados = ['sol']; b.visitados = ['tinta']; return [a, b]; };
test('unir conserva lo mejor de cada equipo', () => { const [a, b] = rico(), u = unir(a, b); assert.deepEqual(u.normal.cazador, { altura: 150, puntos: 1200, victorias: 2, tiempo: 640 }); assert.deepEqual(new Set(u.armas), new Set(['cazador', 'pendulo'])); assert.deepEqual(u.libres, { sol: 4, tinta: 1 }); assert.equal(u.opciones.sensibilidad, 2); assert.equal(u.partidas, 8); assert.equal(caudal(a), 105); assert.deepEqual([u.cera, u.casa[0]], [5, 2]); assert.deepEqual(leer(JSON.stringify(u)), u); });
test('unir dos veces no cambia nada, no toca lo que recibe y el orden no importa', () => { const [a, b] = rico(), ca = structuredClone(a), cb = structuredClone(b), u = unir(a, b), v = unir(b, a); assert.deepEqual([a, b], [ca, cb]); assert.deepEqual(unir(u, b), u); assert.deepEqual(unir(u, u), u); for (const x of [u, v]) { x.opciones = x.teclas = null; for (const k of ['armas', 'visitados', 'cuaderno', 'motes']) x[k].sort(); } assert.deepEqual(u, v); });
test('gastar pines no los devuelve al unir', () => { const nube = nuevo(); nube.cera = 100; nube.cuando = 1; const yo = structuredClone(nube); yo.cera = 70; yo.casa[0] = 1; yo.cuando = 2; const u = unir(yo, nube); assert.deepEqual([u.cera, u.casa[0]], [70, 1]); });
test('un equipo sin estrenar trae también las opciones', () => { const [a] = rico(); assert.equal(unir(nuevo(), a).opciones.sensibilidad, 2); });
