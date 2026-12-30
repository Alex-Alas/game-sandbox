// La versión de escritorio sin Electron: el guardado en disco, los paquetes firmados, la cuenta de itch.io y la copia que une equipos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Copia, disco } from '../src/escritorio.ts';
import { leer, nuevo } from '../src/progreso.ts';
const pide = createRequire(import.meta.url), { Disco } = pide('../escritorio/src/disco.cjs'), { Paquetes, mayor, firmable } = pide('../escritorio/src/paquetes.cjs'), { Nube } = pide('../escritorio/src/nube.cjs');
const carpeta = (t) => { const d = mkdtempSync(join(tmpdir(), 'da-')); t.after(() => rmSync(d, { recursive: true, force: true })); return d; };

test('el guardado vuelve igual, y uno roto cae en la copia sana', (t) => {
  const d = carpeta(t), a = new Disco(d); assert.equal(a.lee(), null); assert.equal(a.escribe('{"v":1}'), true); assert.equal(new Disco(d).lee(), '{"v":1}');
  for (const x of ['', '{', '[]', 'null', 7]) assert.equal(a.escribe(x), false); assert.equal(a.lee(), '{"v":1}');
  const b = new Disco(d); b.escribe('{"v":2}'); writeFileSync(join(d, 'guardado.json'), '{"v":'); assert.equal(b.lee(), '{"v":1}');
});
const par = () => { const { publicKey, privateKey } = generateKeyPairSync('ed25519'); return [publicKey.export({ format: 'der', type: 'spki' }).toString('base64'), privateKey]; };
const novedad = (k, version, b, cascaron = '1.0.0') => { const n = { version, cascaron, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }; n.firma = sign(null, firmable(n), k).toString('base64'); return n; };
test('las versiones se comparan por número', () => { assert.ok(mayor('1.10.0', '1.9.9')); assert.ok(!mayor('1.0.0', '1.0.0')); assert.ok(!mayor('1.0', '0.1.0')); assert.ok(!mayor('../../x', '1.0.0')); });
test('solo entra un paquete firmado, entero, más nuevo y para esta aplicación', (t) => {
  const d = carpeta(t), [pub, priv] = par(), [, ajena] = par(), b = Buffer.from('juego nuevo'), p = new Paquetes(d, '1.0.0', pub);
  assert.equal(p.recibe(novedad(ajena, '1.1.0', b), b), false); assert.equal(p.recibe(novedad(priv, '1.1.0', b), Buffer.from('juego nuevx')), false); assert.equal(p.recibe({ ...novedad(priv, '1.1.0', b), version: '9.0.0' }, b), false);
  assert.equal(p.recibe(novedad(priv, '1.0.0', b), b), false); assert.equal(p.recibe(novedad(priv, '1.1.0', b, '2.0.0'), b), false); assert.equal(new Paquetes(d, '1.0.0', '').recibe(novedad(priv, '1.1.0', b), b), false); assert.equal(p.elige(), null);
  assert.equal(p.recibe(novedad(priv, '1.1.0', b), b), true); const q = new Paquetes(d, '1.0.0', pub); assert.equal(q.elige(), join(d, '1.1.0.asar')); q.anda(); for (let i = 0; i < 4; i++) assert.ok(new Paquetes(d, '1.0.0', pub).elige(), 'uno que ya anduvo no se descarta');
  writeFileSync(join(d, '1.1.0.asar'), 'tocado'); assert.equal(new Paquetes(d, '1.0.0', pub).elige(), null); assert.ok(!existsSync(join(d, '1.1.0.asar')));
});
test('un paquete que no llega al título se descarta a la segunda y no vuelve; una aplicación más nueva le gana', (t) => {
  const d = carpeta(t), [pub, priv] = par(), b = Buffer.from('roto'), n = novedad(priv, '1.1.0', b); new Paquetes(d, '1.0.0', pub).recibe(n, b); const abre = (v = '1.0.0') => new Paquetes(d, v, pub);
  assert.ok(abre().elige()); assert.ok(abre().elige()); assert.equal(abre().elige(), null); assert.equal(abre().recibe(n, b), false); const c = Buffer.from('sano'); assert.equal(abre().recibe(novedad(priv, '1.2.0', c), c), true); assert.equal(abre('1.3.0').elige(), null);
});

const cofre = (hay = true) => ({ isEncryptionAvailable: () => hay, encryptString: (t) => Buffer.from(t).map((x) => x ^ 90), decryptString: (b) => Buffer.from(b).map((x) => x ^ 90).toString() });
/** Hace de navegador: entra a la dirección de itch.io y vuelve con el código. */
const navegador = (cambia = (u) => u) => async (dir) => { const u = new URL(dir), v = new URL(u.searchParams.get('redirect_uri')); navegador.pedido = u; v.searchParams.set('code', 'codigo'); v.searchParams.set('state', u.searchParams.get('state')); const w = cambia(v); if (w) await fetch(w); };
const arma = (t, o = {}) => { const archivo = join(carpeta(t), 'cuenta'), idas = []; const n = () => new Nube({ url: 'https://nube.test/', cliente: 'abc', archivo, cofre: cofre(), abre: navegador(), pide: async (u, q = {}) => { idas.push([String(u), q]); return String(u).endsWith('/oauth/token') ? Response.json({ access_token: 'secreta' }) : (o.contesta ?? (() => Response.json({ datos: null, rev: 0 })))(String(u), q); }, ...o.con }); return { n, archivo, idas }; };
test('entrar a la cuenta: PKCE, vuelta a esta computadora y llave cifrada', async (t) => {
  const { n, archivo, idas } = arma(t), a = n(); assert.equal(a.dentro, false); assert.equal(await a.entra(), true); assert.equal(a.dentro, true);
  const u = navegador.pedido, c = idas[0][1].body; assert.equal(u.origin, 'https://itch.io'); assert.match(u.searchParams.get('redirect_uri'), /^http:\/\/127\.0\.0\.1:\d+\/callback$/); assert.equal(createHash('sha256').update(c.get('code_verifier')).digest('base64url'), u.searchParams.get('code_challenge')); assert.equal(c.get('redirect_uri'), u.searchParams.get('redirect_uri'));
  assert.ok(!readFileSync(archivo).includes('secreta')); assert.equal(n().dentro, true); a.olvida(); assert.equal(n().dentro, false); assert.ok(!existsSync(archivo));
});
test('una vuelta con otro estado no entra; sin cofre la llave no toca el disco', async (t) => {
  let raro; const { n } = arma(t, { con: { abre: navegador((v) => { raro = new URL(v); raro.searchParams.set('state', 'otro'); void fetch(raro).then(async (r) => { assert.equal(r.status, 404); v.searchParams.delete('code'); await fetch(v); }); return null; }) } }); assert.equal(await n().entra(), false);
  const s = arma(t, { con: { cofre: cofre(false) } }), a = s.n(); assert.equal(await a.entra(), true); assert.equal(a.dentro, true); assert.ok(!existsSync(s.archivo)); assert.equal(new Nube({ url: '', cliente: '', archivo: s.archivo, cofre: cofre() }).hay, false);
});
test('la nube siempre contesta algo que el juego entiende', async (t) => {
  let r = () => Response.json({ datos: { v: 4 }, rev: 3 }); const { n } = arma(t, { contesta: () => r() }), a = n(); assert.deepEqual(await a.trae(), { estado: 'fuera' }); await a.entra(); assert.deepEqual(await a.trae(), { estado: 'bien', datos: { v: 4 }, rev: 3 });
  r = () => Response.json({ datos: { v: 4 }, rev: 4 }, { status: 409 }); assert.equal((await a.lleva('{"v":4}', 3)).estado, 'choque'); r = () => new Response('', { status: 403 }); assert.equal((await a.trae()).estado, 'sin-compra'); r = () => new Response('', { status: 502 }); assert.equal((await a.trae()).estado, 'falla'); r = () => { throw new Error('sin red'); }; assert.equal((await a.trae()).estado, 'falla'); assert.equal(a.dentro, true);
  r = () => new Response('{}', { status: 401 }); assert.equal((await a.trae()).estado, 'fuera'); assert.equal(a.dentro, false);
});

test('el juego lee y escribe por el puente', () => { let g = null; const d = disco({ guardado: '{"a":1}', guardar: (t) => { g = t; } }); assert.equal(d.getItem('daybreakers'), '{"a":1}'); d.setItem('daybreakers', 'x'); assert.equal(g, 'x'); });
/** Una nube de mentira con una sola fila. */
const nubecita = () => { const f = { datos: null, rev: 0, escritas: 0 }; return { f, dentro: true, trae: async () => ({ estado: 'bien', datos: f.datos, rev: f.rev }), lleva: async (t, rev) => { if (rev !== f.rev) return { estado: 'choque', datos: f.datos, rev: f.rev }; f.datos = JSON.parse(t); f.rev++; f.escritas++; return { estado: 'bien', rev: f.rev }; } }; };
test('dos equipos terminan con lo mejor de los dos', async () => {
  const n = nubecita(), a = nuevo(), b = nuevo(); a.partidas = 5; a.armas = ['cazador']; a.cuando = 1; b.partidas = 2; b.armas = ['pendulo']; b.cuando = 2; let g = 0; const A = new Copia(n, a, () => { g++; }, () => true), B = new Copia(n, b, () => { g++; }, () => true);
  await A.sincroniza(); await B.sincroniza(); await A.sincroniza(); for (const p of [a, b]) { assert.equal(p.partidas, 5); assert.deepEqual([...p.armas].sort(), ['cazador', 'pendulo']); } assert.equal(A.estado, 'al-dia'); assert.ok(g >= 2); const e = n.f.escritas; await A.sincroniza(); await B.sincroniza(); assert.equal(n.f.escritas, e, 'sin cambios no se escribe'); assert.deepEqual(leer(JSON.stringify(n.f.datos)).partidas, 5);
});
test('no cambia el progreso en plena partida ni pisa lo que escribió una versión más nueva', async () => {
  const n = nubecita(), a = nuevo(); n.f.datos = { ...nuevo(), partidas: 9 }; n.f.rev = 1; const A = new Copia(n, a, () => {}, () => false); await A.sincroniza(); assert.equal(a.partidas, 0); assert.equal(n.f.escritas, 0);
  n.f.datos = { v: 999 }; const B = new Copia(n, a, () => {}, () => true); await B.sincroniza(); assert.equal(B.estado, 'vieja'); assert.equal(n.f.escritas, 0); const C = new Copia({ dentro: true, trae: async () => { throw new Error('x'); } }, a, () => {}, () => true); await C.sincroniza(); assert.equal(C.estado, 'sin-red');
});
