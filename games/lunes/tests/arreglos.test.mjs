import test from 'node:test';
import assert from 'node:assert/strict';
import { suelto } from '../src/sim/castillo.ts';
import { quieto } from '../src/sim/jugador.ts';
import { N } from '../src/sim/numeros.ts';
import { Partida } from '../src/sim/partida.ts';
import { dist } from '../src/sim/vec.ts';

test('caer una y otra vez en el mismo tramo deja de costar y adelanta el regreso', () => {
  const g = new Partida({ semilla: 1, clase: 'pendulo', castillo: suelto('puenteRoto'), conEnemigos: false }), j = g.jugador, ini = { ...j.pos }; const cae = () => { g.caer(); for (let i = 0; i < 200; i++) g.tick(quieto()); return g.vaciar(); };
  for (let i = 0; i < N.tropiezo.gratis; i++) cae(); const pago = g.reloj; assert.ok(pago < N.reloj.inicio - 2.5 * N.reloj.caida); const vida = j.vida; cae(); cae(); assert.ok(g.reloj > pago - 4 * N.reloj.caida * 0.3 - 4, `${g.reloj} ${pago}`); assert.equal(j.vida, vida); assert.ok(dist(j.pos, ini) > 8); assert.ok(j.enSuelo);
});
test('en una sala cerrada, la rondana y la anguila perdidas no traban la salida', () => { for (const [id, k] of [['reloj', 'rondana'], ['valvulas', 'anguila']]) { const g = new Partida({ semilla: 1, clase: 'cazador', castillo: suelto(id), conEnemigos: true }), j = g.jugador; g.conReloj = false; g.enemigos = []; const q = g.director.encuentro; q.ola = q.olas; q.t = 1; const p = g.lev.puestos[0].filter((x) => x.k === (k === 'rondana' ? 'riel' : 'agua')).sort((a, b) => dist(b.p, j.pos) - dist(a.p, j.pos))[0]; const e = g.nacer(k, p.p); let seco = false; for (let i = 0; i < 120 * 18 && e.vida > 0 && !seco; i++) { j.gracia = 1; g.tick(quieto()); if (g.oferta) g.elegir(0); seco = e.enSuelo && dist(e.pos, j.pos) < 30; } assert.ok(seco || e.vida <= 0, k); } });
