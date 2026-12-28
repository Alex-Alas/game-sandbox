// Los foráneos: cada uno pregunta una cosa y tiene su respuesta. Acá se comprueban las dos.
import assert from 'node:assert/strict';
import test from 'node:test';
import { suelto } from '../src/sim/castillo.ts';
import { CARTAS } from '../src/sim/director.ts';
import { FORANEOS, brasero } from '../src/sim/foraneos.ts';
import { LIENZOS } from '../src/sim/lienzos.ts';
import { N } from '../src/sim/numeros.ts';
import { Partida, VALOR } from '../src/sim/partida.ts';
import { dist, distH, v3 } from '../src/sim/vec.ts';

const quieto = () => ({ x: 0, z: 0, yaw: 0, pitch: 0, salto: false, agacha: false, impulso: false, fuego: false, alterno: false, especial: false });
const llano = (sala = 'organo') => { const g = new Partida({ semilla: 3, clase: 'cazador', castillo: suelto(sala), conEnemigos: false }); g.conReloj = false; g.enemigos = []; g.jugador.pos.z = 8; return { g, j: g.jugador }; };
/** Corre y cuenta: `cada` puede mover a quien juega; devuelve cuántos golpes recibió. */
const corre = (g, s, cada = () => {}) => { let n = 0; const h = g.herir.bind(g); g.herir = (...a) => { const r = h(...a); if (r) n++; return r; }; for (let i = 0; i < s * 120; i++) { g.jugador.vida = 100; cada(i / 120, i); g.tick(quieto()); for (const e of g.enemigos) assert.ok(Number.isFinite(e.pos.x + e.pos.y + e.pos.z), `${e.k} se perdió`); } delete g.herir; return n; };
const cerca = (g, k, x, z, y = 0) => { const p = g.jugador.pos, e = g.nacer(k, v3(p.x + x, p.y + y, p.z + z)); e.t = 9; return e; };

test('cada foráneo tiene carta, vida, valor y mente, y todos los mundos tienen el suyo', () => { for (const k of Object.keys(FORANEOS)) { assert.ok(N[k].vida > 0 && VALOR[k] > 0, k); if (k !== 'gota') assert.ok(CARTAS.find((c) => c.k === k)?.mundos?.length, k); } for (const l of LIENZOS) assert.ok(CARTAS.some((c) => c.mundos?.includes(l) && c.desde <= 1), l); });
test('todos lastiman a quien no se mueve', () => { for (const k of Object.keys(FORANEOS)) { const { g } = llano(); cerca(g, k, 0, 8); assert.ok(corre(g, 14) > 0, k); } });
test('el alfil solo carga en diagonal y avisa antes', () => {
  const { g } = llano(), e = cerca(g, 'alfil', 0, 9); let cargas = 0, antes = 'sigue'; corre(g, 12, () => { if (e.estado === 'golpe' && antes !== 'golpe') { cargas++; const a = Math.abs(Math.sin(2 * e.yaw)); assert.ok(a > 0.999, `rumbo ${a}`); } if (e.estado === 'golpe' && antes === 'sigue') assert.fail('cargó sin avisar'); antes = e.estado; }); assert.ok(cargas >= 3, `${cargas} cargas`);
});
test('el tintero se derrama en tres gotas y las gotas no se derraman más', () => { const { g } = llano(), e = cerca(g, 'tintero', 4, 9); g.golpear(e, 1e5, 'corte', v3(1)); assert.equal(g.enemigos.filter((x) => x.k === 'gota').length, 3); for (const x of [...g.enemigos]) if (x.k === 'gota') g.golpear(x, 1e5, 'corte', v3(1)); assert.equal(g.enemigos.filter((x) => x.vida > 0).length, 0); });
test('la estática avisa dónde va a salir y sale ahí', () => { const { g } = llano(), e = cerca(g, 'estatica', 0, 12, 2); let saltos = 0, antes = '', ve = null; corre(g, 12, () => { if (e.estado === 'salta' && antes !== 'salta') ve = { ...e.blanco }; if (e.estado === 'prepara' && antes === 'salta') { saltos++; assert.ok(dist(e.pos, ve) < 0.6); } antes = e.estado; }); assert.ok(saltos >= 2, `${saltos}`); });
test('al sahumador se le entra por arriba: su brasa no llega a quien está encima', () => {
  const { g, j } = llano(), e = cerca(g, 'sahumador', 0, 6), p0 = { ...j.pos }; e.pasa('golpe'); const o = brasero(e); assert.ok(Math.abs(distH(o, e.pos) - N.sahumador.cadena) < 1e-6);
  let n = 0; const h = g.herir.bind(g); g.herir = (d, p, c) => { if (c === 'sahumador') n++; return h(d, p, c); }; for (let i = 0; i < 360; i++) { j.vida = 100; j.pos = v3(e.pos.x + 1.6, e.pos.y + 2.4, e.pos.z); j.vel = v3(); g.tick(quieto()); } assert.equal(n, 0); e.pasa('golpe'); for (let i = 0; i < 360; i++) { j.vida = 100; j.pos = v3(e.pos.x + 2, p0.y, e.pos.z); j.vel = v3(); g.tick(quieto()); } assert.ok(n > 0);
});
test('el rezagado repite el camino: no alcanza a quien se mueve y sí a quien frena', () => {
  const vuelta = (para) => { const { g, j } = llano(), c = { ...j.pos }; const e = cerca(g, 'rezagado', 0, 0); e.pos = v3(c.x + 9, c.y, c.z + 9); e.vida = e.vidaMax = 1e6; let n = 0; const h = g.herir.bind(g); g.herir = (d, p, q) => { if (q === 'rezagado') n++; return h(d, p, q); }; let a = 0; for (let i = 0; i < 120 * 10; i++) { j.vida = 100; if (!para || i < 600) a += (11 / 6) / 120; j.pos = v3(c.x + Math.sin(a) * 6, c.y, c.z + Math.cos(a) * 6); g.tick(quieto()); } return n; };
  assert.equal(vuelta(false), 0); assert.ok(vuelta(true) > 0);
});
test('la seta tira para arriba a quien le cae encima, y no lo lastima', () => { const { g, j } = llano(), e = cerca(g, 'seta', 0, 5), v = e.vida; e.estado = 'sigue'; e.t = 0; j.pos = v3(e.pos.x, e.pos.y + 4, e.pos.z); j.vel = v3(0, -3, 0); j.enSuelo = false; let alto = 0; for (let i = 0; i < 120; i++) { g.tick(quieto()); alto = Math.max(alto, j.vel.y); } assert.ok(alto > 14, `${alto}`); assert.ok(e.vida < v); });
test('el armazón se desarma una vez y se vuelve a armar; de una patada, no', () => {
  const { g } = llano(), e = cerca(g, 'armazon', 0, 10); e.estado = 'sigue'; g.golpear(e, 1e4, 'corte', v3(1)); assert.ok(e.vida > 0); assert.equal(e.arriba, 1); corre(g, N.armazon.arma + 0.3); assert.equal(e.arriba, 2); assert.ok(e.vida > e.vidaMax * 0.6); g.golpear(e, 1e4, 'corte', v3(1)); assert.ok(e.vida <= 0);
  const b = cerca(g, 'armazon', 0, 10); g.golpear(b, 1e4, 'patada', v3(1)); assert.ok(b.vida <= 0); const c = cerca(g, 'armazon', 0, 10); g.golpear(c, 1e4, 'corte', v3(1)); g.golpear(c, 1e4, 'corte', v3(1)); assert.ok(c.vida <= 0, 'en el piso se lo termina');
});
