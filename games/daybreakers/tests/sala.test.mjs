// La sala de cuatro letras contra el servidor de verdad (la lógica pura de DOWNCASTLE), con enchufes de mentira.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Room, validCode } from '../../downcastle/server/room.js'; import { Sala, codigo, limpia, sirve } from '../src/sala.ts';
const cuartos = new Map(); globalThis.location = { search: '', protocol: 'https:', host: 'x' };
globalThis.WebSocket = class { constructor(url) { this.readyState = 0; const q = new URL(url).searchParams, c = q.get('sala'); queueMicrotask(() => { this.readyState = 1; let r = cuartos.get(c); if (!r) { r = new Room(c, { onClose: () => cuartos.delete(c), setTimer: () => 0, clearTimer: () => {} }); if (q.get('create') === '1') cuartos.set(c, r); } this.r = r; this.p = r.attach({ send: (t) => { queueMicrotask(() => this.onmessage?.({ data: t })); }, close: () => { queueMicrotask(() => this.close()); } }, { pid: q.get('pid'), create: q.get('create') === '1', max: q.get('max') }); }); } send(t) { this.r.message(this.p, t); } close() { if (this.readyState === 3) return; this.readyState = 3; if (this.p) this.r.detach(this.p); queueMicrotask(() => this.onclose?.()); } };
const vuelta = () => new Promise((ok) => { setTimeout(ok, 20); });
test('los códigos valen para el servidor y se limpia lo escrito a mano', () => { for (let i = 0; i < 300; i++) { const c = codigo(); assert.ok(sirve(c) && validCode(c), c); } assert.equal(limpia(' ab-c d9e'), 'ABCD'); assert.ok(!sirve('ABC')); assert.ok(!sirve('ABCI')); });
test('la punta va al invitado, el cabo vuelve, y volver a pedir también llega', async () => {
  const a = new Sala('QWER', true), b = new Sala('QWER', false), oyoA = [], oyoB = []; let llego = 0; a.llega = () => { llego++; a.manda('punta', 'oferta'); }; a.oye = (m) => oyoA.push(m.k); b.oye = (m) => { oyoB.push(m.k); if (m.k === 'punta') b.manda('cabo', 'respuesta'); };
  a.abre(); await vuelta(); assert.ok(a.viva); b.abre(); await vuelta(); assert.equal(llego, 1); assert.deepEqual(oyoB, ['punta']); assert.deepEqual(oyoA, ['cabo']); b.manda('volvi', ''); await vuelta(); assert.deepEqual(oyoA, ['cabo', 'volvi']); a.cierra(); b.cierra(); await vuelta();
});
test('un código que no existe y una sala llena se avisan', async () => {
  let f = ''; const x = new Sala('ZZZZ', false); x.falla = (q) => { f = q; }; x.abre(); await vuelta(); assert.equal(f, 'noroom');
  const a = new Sala('LLEN', true), b = new Sala('LLEN', false), c = new Sala('LLEN', false); a.abre(); await vuelta(); b.abre(); await vuelta(); c.falla = (q) => { f = q; }; c.abre(); await vuelta(); assert.equal(f, 'full'); let g = ''; b.falla = (q) => { g = q; }; a.cierra(); await vuelta(); assert.equal(g, 'host');
});
