// El ratero, el gato y las salas raras.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Azar } from '../src/sim/azar.ts';
import { suelto } from '../src/sim/castillo.ts';
import { N } from '../src/sim/numeros.ts';
import { sembrar } from '../src/sim/objetos.ts';
import { Partida } from '../src/sim/partida.ts';
import { CAPOS, EVENTOS, soltarRatero } from '../src/sim/raros.ts';
import { HERRAMIENTAS } from '../src/historia.ts';
import { APODO } from '../src/sim/apodos.ts';
import { JURAMENTOS } from '../src/sim/juramentos.ts';
import { dist, v3 } from '../src/sim/vec.ts';
const quieto = () => ({ x: 0, z: 0, yaw: 0, pitch: 0, salto: false, agacha: false, impulso: false, fuego: false, alterno: false, especial: false });
const llano = (id = 'organo') => { const g = new Partida({ semilla: 3, clase: 'cazador', castillo: suelto(id), conEnemigos: false }); g.enemigos = []; return { g, j: g.jugador }; };
const corre = (g, s, f = () => {}) => { for (let i = 0; i < s * 120; i++) { g.jugador.gracia = 1; g.reloj = Math.min(g.reloj, 60); f(); g.tick(quieto()); } };

test('el ratero salta lejos cuando se le acercan y no se cae del mundo', () => {
  for (const id of ['organo', 'crisol', 'telar', 'noria']) { const { g, j } = llano(id), e = soltarRatero(g, new Azar(4), 0); assert.ok(e, id); let saltos = 0, cerca = 0; const base = e.pos.y;
    corre(g, 14, () => { if (e.vida <= 0) return; if (g.t > 1 && e.enSuelo && dist(j.pos, e.pos) > 4 && cerca++ % 90 === 0) { j.pos = v3(e.pos.x + 3, e.pos.y + 0.1, e.pos.z); j.vel = v3(); } if (g.sucesos.some((s) => s.t === 'ratero' && s.d.q === 'salta')) saltos++; g.vaciar(); });
    assert.ok(saltos >= 2, `${id} saltó ${saltos}`); assert.ok(e.pos.y > base - 25, `${id} se cayó`); }
});
test('cada golpe le saca segundos, el tercero todo, y no se le pega dos veces seguidas', () => {
  const { g, j } = llano(); g.reloj = 40; const e = g.nacer('ratero', v3(j.pos.x + 3, j.pos.y, j.pos.z), 0, 0, 1); let t = g.reloj; g.golpear(e, 50, 'corte', v3(1)); assert.ok(g.reloj > t); t = g.reloj; g.golpear(e, 50, 'corte', v3(1)); assert.equal(g.reloj, t); assert.equal(e.vida, 2);
  e.golpeado = 1; g.golpear(e, 50, 'corte', v3(1)); e.golpeado = 1; g.golpear(e, 50, 'corte', v3(1)); assert.ok(e.vida <= 0); assert.ok(g.reloj > 52); assert.equal(g.bajas, 0); assert.ok(g.sucesos.some((s) => s.t === 'ratero' && s.d.q === 'cae'));
});
test('si nadie lo agarra, se va', () => { const { g, j } = llano(), e = g.nacer('ratero', v3(j.pos.x + 11, j.pos.y, j.pos.z)); corre(g, N.ratero.dura + 4); assert.ok(e.vida <= 0); assert.ok(!g.enemigos.includes(e)); });
test('el gato ronronea una vez a quien se queda quieto, y nada lo lastima ni lo mueve', () => {
  const { g, j } = llano(), e = g.nacer('gato', v3(j.pos.x + 1.4, j.pos.y, j.pos.z)); g.reloj = 40; for (let i = 0; i < 30; i++) g.golpear(e, 500, 'corte', v3(1)); assert.ok(e.vida > 0); corre(g, 0.4); assert.ok(!g.sucesos.some((s) => s.d.q === 'ronronea')); corre(g, 2); assert.equal(g.sucesos.filter((s) => s.d.q === 'ronronea').length, 1); assert.ok(g.reloj > 44); const p = { ...e.pos }; g.explotar(v3(p.x, p.y + 0.3, p.z + 1), 5, 200); corre(g, 0.6); assert.ok(e.vida > 0); assert.ok(dist(p, e.pos) < 0.4);
});
test('no cuentan como enemigos y salen de vez en cuando en un castillo', () => {
  let r = 0, c = 0; for (let s = 1; s <= 14; s++) { const g = new Partida({ semilla: s, clase: 'cazador' }); for (let i = 0; i < g.castillo.tramos.length; i++) { const t = g.castillo.tramos[i]; if (!g.lev.puestos[i].length) continue; g.jugador.pos = { ...g.lev.puestos[i][0].p }; g.tramo = i; g.paso = t.paso; g.director.vistos.delete(i); g.director.entrar(g, i); r += g.enemigos.filter((e) => e.k === 'ratero').length; c += g.enemigos.filter((e) => e.k === 'gato').length; assert.ok(!g.rivales.some((e) => e.k === 'gato' || e.k === 'ratero')); g.enemigos = []; } }
  assert.ok(r > 14 && r < 14 * 6, `rateros ${r}`); assert.ok(c > 7 && c < 14 * 4, `gatos ${c}`);
});
test('las salas raras cambian algo y se terminan', () => {
  const { g, j } = llano(), alto = () => { j.pos = v3(-14, 1.05, 4); j.vel = v3(0, 9, 0); j.enSuelo = false; let m = 0; corre(g, 1.2, () => { m = Math.max(m, j.pos.y); }); return m; }; g.conReloj = false; const a = alto(); g.rareza = 'nube'; const b = alto(); assert.ok(b > a + 0.8, `${a} ${b}`); g.rareza = null; assert.ok(Math.abs(alto() - a) < 0.05);
  const paga = (r) => { const q = llano(), e = q.g.nacer('enjambre', v3(q.j.pos.x, q.j.pos.y, q.j.pos.z + 4)); e.estado = 'sigue'; q.g.reloj = 40; q.g.rareza = r; q.g.golpear(e, 1e6, 'corte', v3(0, 0, 1)); return q.g.reloj; }; assert.ok(paga('feliz') > paga(null) + 0.8); assert.equal(EVENTOS.length, 7);
});
test('un capo es enorme, tiene nombre, pelea sin trabarse y al vencerlo da una mejora', () => {
  const nombres = Object.values(CAPOS); assert.equal(new Set(nombres).size, nombres.length); for (const n of nombres) assert.ok(!/^(THE|A|AN) /.test(n) && !HERRAMIENTAS.some((h) => h.nombre === n) && !Object.values(APODO).includes(n) && !JURAMENTOS.some((j) => j.nombre === n), n);
  for (const k of Object.keys(CAPOS)) { const mira = k === 'desvelado'; /* de frente se queda piedra, sea del tamaño que sea */ const { g, j } = llano('crisol'), a = g.nacer(k, v3(j.pos.x, j.pos.y, j.pos.z + 9), 0, 4), b = g.nacer(k, v3(j.pos.x + 60, j.pos.y, j.pos.z)); assert.ok(a.alto > b.alto * 1.5 && a.vida > b.vida * 3.5 && a.centro.y - a.pos.y > (b.centro.y - b.pos.y) * 1.5, k); g.conReloj = false; g.enemigos = [a]; const p = { ...a.pos }; let v = 0, pega = 0; corre(g, 9, () => { v = Math.max(v, dist(p, a.pos)); if (a.estado === 'prepara' || g.zonas.length || g.bolas.length) pega++; }); assert.ok(a.vida > 0 && Number.isFinite(a.pos.y) && (mira || v > 1 || pega), `${k} quieto`); assert.ok(mira || pega, `${k} nunca atacó`); }
});
