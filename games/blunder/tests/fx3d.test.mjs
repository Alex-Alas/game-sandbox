// Pruebas de los efectos de impacto (src/fx3d.ts, node --test): el pool respeta su tope, las recetas son deterministas (la galería de la escena 12
// sale igual cada vez), la cantidad escala con `escala` y con el teléfono, y nada se vuelve NaN ni vive para siempre.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

globalThis.innerWidth = 1280;
const { Fx, MAX_VIVAS, MAX_SUELO, PESOS, TIPO } = await import('../src/fx3d.ts');
const nuevo = () => new Fx(new THREE.Group());
const instantanea = fx => JSON.stringify(fx.partes.filter(p => p.life > 0).map(p => [p.k, +p.x.toFixed(4), +p.y.toFixed(4), +p.z.toFixed(4), +p.life.toFixed(4)]));

test('el pool de aire nunca pasa de su tope, ni disparando mucho de golpe', () => {
  const fx = nuevo();
  for (let i = 0; i < 40; i++) fx.golpe(5 + i * 0.1, 5, 0.7, { p: 2, c: 0xffffff, po: 0x888888, es: 0x777777, br: 0xffaa44 });
  assert.ok(fx.vivas <= MAX_VIVAS, `${fx.vivas} vivas`);
  assert.equal(fx.vivas, MAX_VIVAS);
});

test('lleno, la nueva no pisa siempre la misma partícula', () => {
  const fx = nuevo();
  for (let i = 0; i < 400; i++) fx.chispas(0, 0, 1, 1, 0, 1, 5, 0xffffff);
  const xs = new Set(fx.partes.filter(p => p.life > 0).map(p => p.seed.toFixed(6)));
  assert.ok(xs.size > MAX_VIVAS * 0.9, 'las 160 vivas son todas distintas');
});

test('determinista: misma semilla, mismas partículas, paso a paso', () => {
  const corre = () => {
    const fx = nuevo(); fx.seed(7);
    fx.golpe(8, 6, 0.7, { p: 2, c: 0xffe7b0, po: 0x9a8f7e, es: 0x8d8478, br: 0xffa94d, dir: 0.4, m: 2 });
    fx.paso(0.1), fx.paso(0.12);
    return instantanea(fx);
  };
  assert.equal(corre(), corre());
});

test('todo termina: sin vivas pasados 2 s y sin NaN en el camino', () => {
  const fx = nuevo();
  fx.golpe(8, 6, 0.7, { p: 2, c: 0xffe7b0, po: 0x9a8f7e, es: 0x8d8478, br: 0xffa94d, m: 1 });
  fx.estrella(8, 6, 1, 0.3, 0xffffff), fx.lineas(8, 6, 0.7, 1, 4, 1, 0xffffff), fx.onda(8, 6, 0.3, 3, 0xffffff), fx.aro(8, 6, 1, 0.2, 1, 0xffffff);
  for (let i = 0; i < 120; i++) {
    fx.paso(1 / 60);
    for (const p of fx.partes) if (p.life > 0) for (const v of [p.x, p.y, p.z, p.vx, p.vy, p.vz, p.rot]) assert.ok(Number.isFinite(v), 'finito');
  }
  assert.equal(fx.vivas, 0);
});

test('un paso largo (cuadro perdido) no explota ni se salta lo vivo', () => {
  const fx = nuevo();
  fx.escombros(8, 6, 1, 6, 0.09, 0x8d8478), fx.paso(5);
  assert.equal(fx.vivas, 0);
  for (const p of fx.partes) assert.ok(Number.isFinite(p.z));
});

test('los escombros rebotan y se asientan en el piso (z ≥ 0)', () => {
  const fx = nuevo();
  fx.escombros(8, 6, 0.5, 6, 0.09, 0x8d8478, 1.4);
  let quieto = false;
  for (let i = 0; i < 60; i++) { fx.paso(1 / 60); for (const p of fx.partes) if (p.life > 0) { assert.ok(p.z >= 0.029, `z ${p.z}`); quieto ||= p.quieta; } }
  assert.ok(quieto, 'alguno llegó a quedarse quieto antes de comerse');
});

test('la cantidad sigue a `escala` y al teléfono (×0,6), y nunca baja de 1 lo que era algo', () => {
  const fx = nuevo();
  assert.equal(fx.n(10), 10);
  fx.escala = 0.5; assert.equal(fx.n(10), 5);
  assert.equal(fx.n(1), 1, 'lo que era algo queda en 1 como mínimo');
  assert.equal(fx.n(0), 0);
  fx.escala = 1; globalThis.innerWidth = 844;
  assert.equal(fx.n(10), 6);
  assert.ok(fx.tam(1) > 1, 'en el teléfono los tamaños suben');
  globalThis.innerWidth = 1280;
});

test('los pesos crecen: más partículas, más tamaño, más sacudón y más hitstop', () => {
  for (const k of ['estr', 'aro', 'chis', 'vel', 'sh', 'fl', 'hs']) assert.ok(PESOS[0][k] < PESOS[1][k] && PESOS[1][k] < PESOS[2][k] || k === 'fl' && PESOS[0][k] < PESOS[2][k], k);
  assert.ok(PESOS[2].hs <= 5 && PESOS[1].hs >= 2, 'el hitstop del pesado no pasa de 5 cuadros y el medio dura al menos 2');
  assert.ok(PESOS.every(w => w.vida >= 0.15 && w.vida <= 0.25), 'la estrella vive entre 0,15 y 0,25 s');
  const cuenta = p => { const fx = nuevo(); fx.golpe(5, 5, 0.7, { p, c: 0xffffff, po: 0x999999, es: 0x777777, br: 0xffaa44 }); return fx.vivas; };
  assert.ok(cuenta(0) < cuenta(1) && cuenta(1) < cuenta(2), 'el número de partículas escala con el peso');
});

test('las manchas del piso respetan su tope y las sombras no se salen del buffer', () => {
  const fx = nuevo();
  for (let i = 0; i < 30; i++) fx.mancha(i, 3, 1, 1 + (i % 2));
  assert.ok(fx.marcas.filter(m => m.vivo).length <= 8, 'a lo sumo 8 manchas');
  fx.inicioSombras();
  for (let i = 0; i < 100; i++) fx.sombra(i, 2, 0.5, 0.3);
  fx.paso(0);
  assert.ok(fx.gs.instanceCount <= MAX_SUELO, `${fx.gs.instanceCount} calcos de piso`);
});

test('la galería sube los topes y volver al juego los baja', () => {
  const fx = nuevo();
  fx.galeria(true); assert.ok(fx.tope > MAX_VIVAS);
  fx.galeria(false); assert.equal(fx.tope, MAX_VIVAS);
});

test('emitir (los «tells» de las piezas) usa el mismo pool y las tres formas', () => {
  const fx = nuevo();
  fx.emitir(TIPO.POLVO, 1, 1, 0.1, 0, 0, 0.5, 0x9a8f7e, 0.4, 0.1, 6);
  fx.emitir(TIPO.CHISPA, 1, 1, 0.1, 1, 0, 1, 0xcfd6df, 0.2, 0.07, 10);
  fx.emitir(TIPO.BRASA, 1, 1, 0.1, 0, 0, 1, 0xffa94d, 0.5, 0.05, 2);
  assert.deepEqual(fx.partes.filter(p => p.life > 0).map(p => p.k), [TIPO.POLVO, TIPO.CHISPA, TIPO.BRASA]);
});
