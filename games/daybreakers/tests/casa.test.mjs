import assert from 'node:assert/strict';
import test from 'node:test';
import { Cinta, cifrar, compara, descifrar, donde, retar } from '../src/duelo.ts';
import { anotar, comprar, leer, nuevo, prestadas } from '../src/progreso.ts';
import { AYUDA_TOPE, DESPENSA, casaDe, efecto } from '../src/sim/casa.ts';
import { quieto } from '../src/sim/jugador.ts';
import { Partida } from '../src/sim/partida.ts';

const corre = (o = {}, n = 600) => { const g = new Partida({ semilla: 5, clase: 'hilandera', dificultad: 0, conEnemigos: false, ...o }), c = new Cinta(); for (let i = 0; i < n; i++) { const q = quieto(); q.yaw = g.jugador.yaw; q.mz = 1; g.tick(q); c.graba(g); } return { g, c }; };
const zip = async (u) => Buffer.from(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()).toString('base64url');

test('un duelo viaja en el enlace y vuelve igual', async () => {
  const { g, c } = corre({ kit: [0, 1], casa: [2, 0, 1, 0, 0], ayuda: 3 }), d = retar(g, c), s = await cifrar(d), v = await descifrar(s); assert.ok(v); assert.ok(s.length < 2000);
  assert.deepEqual([v.reglas.semilla, v.reglas.clase, v.reglas.kit, v.reglas.casa, v.reglas.ayuda], [5, 'hilandera', [0, 1], [2, 0, 1, 0, 0], 3]); assert.equal(v.camino.length, d.camino.length); assert.ok(v.camino.every((x, i) => Math.abs(x - d.camino[i]) <= 0.13));
  const p = donde(v, 1.25); assert.ok(Number.isFinite(p.x + p.y + p.z)); assert.equal(donde(v, 1e6).fin, true); assert.equal(new Partida(v.reglas).semilla, 5);
});
test('una subida larguísima cabe en un enlace', async () => { const { g } = corre({}, 10), c = new Cinta(); for (let t = 0; t < 7200; t += 0.05) { g.t = t; g.jugador.pos.x = Math.sin(t) * 40; g.jugador.pos.y = t / 9; c.graba(g); } assert.ok(c.camino.length < 2100); assert.ok(Math.abs((c.camino.length / 3) * c.dt - 7200) < c.dt * 3); const s = await cifrar(retar(g, c)); assert.ok(s.length < 8000); assert.ok(await descifrar(s)); });
test('un enlace roto o tramposo no entra', async () => {
  const s = await cifrar(retar(...Object.values(corre({}, 200)))); for (const x of ['', '<script>', s.slice(0, 40), `${s}A?`, 'A'.repeat(30000), await zip(new Uint8Array(5e6)), await zip(new TextEncoder().encode('hola'))]) assert.equal(await descifrar(x), null);
  const arma = (cab) => { const c = new TextEncoder().encode(JSON.stringify(cab)), u = new Uint8Array(4 + c.length); new DataView(u.buffer).setUint16(0, c.length, true); u.set(c, 4); return zip(u); }, bien = [51, 5, 0, 0, [0, 0], 1, 0, 0, [], [], 0, 1, 1, 1, 0, 1, 0.5, []]; assert.ok(await descifrar(await arma(bien)));
  for (const [i, x] of [[1, '<b>'], [2, 99], [5, 7], [11, null], [13, '<img>'], [16, 0], [17, ['x']]]) { const m = [...bien]; m[i] = x; assert.equal(await descifrar(await arma(m)), null, `campo ${i}`); }
  const t = await descifrar(await arma(bien.map((x, i) => (i === 9 ? [99, -4, 'z'] : i === 10 ? 1e9 : i === 8 ? ['<b>', 3] : x)))); assert.deepEqual(t.reglas.casa, [3, 0, 0, 0, 0]); assert.equal(t.reglas.ayuda, AYUDA_TOPE); assert.deepEqual([...t.reglas.juramentos], []);
});
test('gana quien termina, después quien sube más y al final los puntos', () => { const b = { gano: false, t: 100, paso: 5, puntos: 10 }; assert.equal(compara({ ...b, gano: true, t: 900 }, b), 1); assert.equal(compara({ ...b, gano: true, t: 90 }, { ...b, gano: true }), 1); assert.equal(compara({ ...b, paso: 4, puntos: 99 }, b), -1); assert.equal(compara(b, b), 0); });
test('la despensa cobra, sube de a uno y se llena', () => { const p = nuevo(); assert.equal(comprar(p, 0), false); p.cera = 1000; for (const c of DESPENSA[0].costos) { const a = p.cera; assert.ok(comprar(p, 0)); assert.equal(p.cera, a - c); } assert.equal(comprar(p, 0), false); assert.equal(comprar(p, 99), false); const q = leer(JSON.stringify(p)); assert.deepEqual([q.cera, q.casa], [p.cera, p.casa]); assert.deepEqual(casaDe(['x', 9, -1]), [0, 3, 0, 0, 0]); });
test('la casa ablanda las reglas y sin ella nada cambia', () => { assert.deepEqual(efecto([], 0), { reloj: 0, dano: 1, gasto: 1, vida: 1, chispa: false }); const a = new Partida({ semilla: 3, clase: 'cazador' }), b = new Partida({ semilla: 3, clase: 'cazador', casa: [3, 3, 3, 3, 1], ayuda: 5 }); assert.equal(b.reloj - a.reloj, 44); assert.ok(b.vidaEnemigo < a.vidaEnemigo && b.gasto < a.gasto && b.dureza < a.dureza); assert.ok(b.debe && !a.debe); });
test('perder en SUSURRO presta velas; un jefe las devuelve; en otra dificultad no hay', () => { const p = nuevo(), r = { ...corre({}, 5).g.resumen(), fin: 'tiempo' }; for (let i = 0; i < 8; i++) anotar(p, r); assert.equal(prestadas(p), AYUDA_TOPE); anotar(p, { ...r, jefes: 1 }); assert.equal(prestadas(p), AYUDA_TOPE - 2); p.ultima.dificultad = 1; assert.equal(prestadas(p), 0); });
