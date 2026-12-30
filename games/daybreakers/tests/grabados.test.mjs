// El lacre, las planchas y volver a empezar en SIN FIN.
import test from 'node:test'; import assert from 'node:assert/strict';
import { suelto } from '../src/sim/castillo.ts'; import { ATRIBUTO_IDS, GRABADO_IDS, cobrarPlanchas, conGrabados, costoDe, duele, falta, frena, grados, lacre } from '../src/sim/grabados.ts'; import { quieto } from '../src/sim/jugador.ts'; import { N } from '../src/sim/numeros.ts'; import { Partida } from '../src/sim/partida.ts'; import { v3 } from '../src/sim/vec.ts';
const mesa = (o = {}) => { const g = new Partida({ semilla: 4, clase: 'cazador', dificultad: 2, castillo: suelto('raiz'), conEnemigos: false, ...o }); for (let i = 0; i < 30; i++) g.tick(quieto()); g.vaciar(); return g; };
const region = (g, r) => { g.castillo.tramos[g.tramo].region = r; return g; };
const cerca = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} no es ${b}`);
test('el lacre es de MOTÍN y REVUELTA, y suma una capa por región', () => {
  for (const [dificultad, capas] of [[0, [0, 0, 0, 0]], [1, [0, 0, 0, 0]], [2, [0, 1, 2, 3]], [3, [1, 2, 3, 4]]]) { const g = mesa({ dificultad }); assert.equal(conGrabados(g), dificultad > 1); assert.deepEqual(['fragua', 'viento', 'temple', 'filo'].map((r) => lacre(region(g, r))), capas, String(dificultad)); }
  assert.equal(conGrabados(mesa({ presagio: true })), false); assert.equal(conGrabados(mesa({ paseo: true })), false);
});
test('cada capa sin romper frena lo que se pega y agranda lo que duele; el grabado justo la anula', () => {
  const g = region(mesa(), 'filo'); cerca(frena(g), 1 - 3 * N.lacre.frena); cerca(duele(g), 1 + 3 * N.lacre.duele);
  for (let i = 0; i < 4; i++) { g.dar('g-filo'); g.dar('g-cuero'); } assert.equal(falta(g, 'g-filo'), 0); assert.equal(frena(g), 1); assert.equal(duele(g), 1); // de más no premia dos veces
});
test('el lacre se siente en el golpe de verdad', () => {
  const pega = (r) => { const g = region(mesa(), r), e = g.nacer('guardian', v3(0, 0, 30)); e.estado = 'sigue'; e.vida = e.vidaMax = 1e5; g.golpear(e, 100, 'explosion', v3(0, 0, 1)); return 1e5 - e.vida; }; cerca(pega('filo') / pega('fragua'), 1 - 3 * N.lacre.frena);
  const recibe = (r) => { const g = region(mesa(), r); g.jugador.gracia = 0; g.conReloj = false; const a = g.jugador.vida; assert.ok(g.herir(10, null, 'bala')); return (a - g.jugador.vida) / g.dureza; }; cerca(recibe('filo') / recibe('fragua'), 1 + 3 * N.lacre.duele);
});
test('las planchas se ganan por pelear limpio y la cuenta de golpes vuelve a cero', () => {
  for (const [golpes, jefe, n] of [[0, false, 2], [N.lacre.limpio, false, 1], [N.lacre.limpio + 1, false, 0], [0, true, 3], [99, true, 1]]) { const g = mesa(); g.golpesSala = golpes; cobrarPlanchas(g, jefe); assert.equal(g.planchas, n, `${golpes} golpes`); assert.equal(g.golpesSala, 0); }
  const g = mesa({ dificultad: 1 }); cobrarPlanchas(g, true); assert.equal(g.planchas, 0);
});
test('el taller cobra lo que dice, no fía y se puede dejar pasar', () => {
  const g = mesa(); g.planchas = 7; g.ofrecer('grabado'); g.tick(quieto()); assert.equal(g.oferta.motivo, 'grabado'); assert.deepEqual(g.oferta.ops.map((o) => o.id), [...GRABADO_IDS]);
  assert.ok(g.elegir(0)); assert.equal(g.planchas, 4); assert.equal(g.mejoras.n('g-filo'), 1); assert.equal(costoDe(g, 'g-filo'), 4, 'el que sigue sale más caro');
  g.planchas = 1; g.ofrecer('grabado'); g.tick(quieto()); const reloj = g.reloj; assert.equal(g.elegir(0), false); assert.ok(g.oferta, 'sigue abierto'); assert.ok(g.elegir(-1)); assert.equal(g.oferta, null); assert.equal(g.planchas, 1); assert.equal(g.reloj, reloj);
  for (let i = 0; i < 3; i++) g.dar('g-filo'); g.ofrecer('grabado'); g.tick(quieto()); assert.ok(!g.oferta.ops.some((o) => o.id === 'g-filo'), 'lleno, no se ofrece');
});
const infinito = () => { const g = mesa({ infinito: true, castillo: undefined, dificultad: 1 }); g.conReloj = false; return g; };
test('reimprimir entrega las cartas y el nivel, deja grabados y atributos, y da según lo entregado', () => {
  for (const [cartas, n] of [[0, 1], [9, 2], [18, 3], [60, 4]]) { const g = infinito(); g.mejoras.tiene.set('filo', cartas); g.dar('g-pulso'); g.nivel = 6; g.xp = 40; g.paso = 14; assert.equal(grados(g), n); g.ofrecer('reimpresion'); g.tick(quieto()); assert.deepEqual(g.oferta.ops.map((o) => o.id), [...ATRIBUTO_IDS]); g.vaciar(); assert.ok(g.elegir(0)); assert.equal(g.mejoras.n('r-fuerza'), n); assert.equal(g.mejoras.n('filo'), 0); assert.equal(g.mejoras.n('g-pulso'), 1); assert.equal(g.nivel, 1); assert.equal(g.xp, 0); assert.equal(g.base, 14); assert.equal(g.reimpresiones, 1); assert.deepEqual(g.vaciar().find((s) => s.t === 'reimprime').d, { n, id: 'r-fuerza' }); cerca(g.jugador.mods.dano, 1 + 0.3 * n); }
});
test('los atributos se acumulan entre una vuelta y otra, y el reloj afloja', () => { const g = infinito(); g.paso = 18; const antes = g.gasto; for (let i = 0; i < 2; i++) { g.ofrecer('reimpresion'); g.tick(quieto()); g.elegir(1); } assert.equal(g.mejoras.n('r-tinta'), 2); assert.ok(g.gasto < antes); });
test('rechazar la reimpresión no toca nada', () => { const g = infinito(); g.dar('filo'); g.nivel = 4; g.ofrecer('reimpresion'); g.tick(quieto()); assert.ok(g.elegir(-1)); assert.equal(g.mejoras.n('filo'), 1); assert.equal(g.nivel, 4); assert.equal(g.reimpresiones, 0); });
test('la memoria regala además ofertas raras para volver a armarse', () => { const g = infinito(); g.mejoras.tiene.set('filo', 9); g.ofrecer('reimpresion'); g.tick(quieto()); g.elegir(3); let n = 0; for (let i = 0; i < 60; i++) { g.tick(quieto()); if (g.oferta) { assert.equal(g.oferta.motivo, 'rama'); g.elegir(0); n++; } } assert.equal(n, 3); });
