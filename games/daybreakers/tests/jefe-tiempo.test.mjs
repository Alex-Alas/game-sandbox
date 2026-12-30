import { finalNuevo } from '../src/sim/hardline.ts';
// El reloj en la pelea con un jefe: cuándo se detiene, qué lo repone y que nada se pueda cobrar dos veces.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { suelto } from '../src/sim/castillo.ts';
import { llamarJefe } from '../src/sim/jefes.ts';
import { N } from '../src/sim/numeros.ts';
import { DT, Partida } from '../src/sim/partida.ts';
import { rearmar } from '../src/sim/presagio.ts';
import { copia, v3 } from '../src/sim/vec.ts';

const nula = () => ({ mx: 0, mz: 0, yaw: 0, pitch: 0, salto: false, slide: false, fuego: false, alt: false, especial: false, impulso: false, patada: false, final: false });
const pelea = (presagio, reloj = 30) => { const g = new Partida({ semilla: 3, clase: 'cazador', dificultad: 2, presagio, castillo: suelto('arenaFragua') }); g.reloj = reloj; g.director.encuentro = null; g.enemigos = []; llamarJefe(g, 0); g.vaciar(); g.jefe.en.abierto = 0; return g; };
const da = (g) => g.vaciar().filter((e) => e.t === 'tiempo' && e.d.s > 0).reduce((a, e) => a + e.d.s, 0);

test('en OMEN lo que se le arranca al jefe entra en el momento, una sola vez', () => {
  const g = pelea(true), e = g.jefe.en, n = e.vidaMax / N.jefe.tajadas; e.vida = e.vidaMax - n * 1.5; g.golpear(e, 1, 'corte', v3(0, 0, 1)); const una = da(g); assert.ok(una > 0, 'la tajada no pagó'); const T = g.pres.tajada; assert.ok(T < N.jefe.tajadas);
  g.pres.jefe = 0; rearmar(g); g.jefe = null; g.enemigos = []; llamarJefe(g, 0); g.vaciar(); assert.ok(g.jefe.en.vida <= (g.jefe.en.vidaMax * T) / N.jefe.tajadas + 1e-6, 'recuperó la vida que ya había perdido'); g.jefe.tajadas = N.jefe.tajadas; g.golpear(g.jefe.en, 1, 'corte', v3(0, 0, 1)); assert.equal(da(g), 0, 'cobró dos veces la misma tajada');
});
test('el piso de luz de OMEN se da al llegar y no al despertar', () => {
  const g = pelea(true, 10); assert.equal(g.reloj, N.jefe.luz.piso); g.pres.jefe = 0; g.reloj = 10; g.jefe = null; g.enemigos = []; llamarJefe(g, 0); assert.equal(g.reloj, 10);
});
test('al cambiar de fase o recién quebrado el reloj no corre; con el jefe abierto, solo en OMEN', () => {
  const libre = pelea(false, 40); libre.jefe.en.abierto = 1; assert.ok(libre.gasto > 0, 'fuera de OMEN no debía detenerse');
  for (const [omen, pon] of [[true, (g) => { g.jefe.en.abierto = 1; }], [false, (g) => { g.jefe.muda = 1; }], [false, (g) => { g.calma = 1; }]]) { const g = pelea(omen, 40); assert.ok(g.gasto > 0); pon(g); assert.ok(g.quieto); assert.equal(g.gasto, 0); }
});
test('al quebrarle una fase caen refuerzos de señal que valen en BORRADOR y no vuelven al despertar', () => {
  const g = pelea(true), e = g.jefe.en; e.estado = 'sigue'; e.t = 2; e.vida = e.vidaMax * 0.6; for (let i = 0; i < 6; i++) { g.jugador.gracia = 1; g.tick(nula()); } const sol = g.lev.discos.filter((d) => d.sol); assert.equal(sol.length, N.jefe.luz.pedazos); assert.ok(g.quieto); da(g);
  g.jugador.gracia = 5; g.jugador.pos = copia(sol[0].p); g.jugador.pos.y -= 0.9; const a = g.reloj; g.tick(nula()); assert.ok(sol[0].tomado, 'no lo juntó'); assert.ok(g.reloj > a, 'no pagó'); rearmar(g); assert.ok(sol[0].tomado, 'volvió al despertar'); assert.ok(!sol[1].tomado);
});
test('repetir parries rinde cada vez menos, y descansar lo repone', () => {
  const g = pelea(false, 40), p = v3(), vale = () => { g.reloj = 40; g.parry(true, p); const s = g.reloj - 40; g.vaciar(); return s; }, uno = vale(), dos = vale(), tres = vale(); assert.ok(dos < uno && tres < dos, `${uno} ${dos} ${tres}`); g.jefe = null; g.enemigos = []; g.conEnemigos = false; for (let i = 0; i < (N.reloj.olvida + 0.5) / DT; i++) { g.reloj = 40; g.jugador.gracia = 1; g.tick(nula()); } g.vaciar(); assert.ok(Math.abs(vale() - uno) < 0.05);
});
test('fuera de una pelea de jefe, el parry rinde siempre igual', () => { const g = pelea(false, 40); g.jefe = null; g.enemigos = []; const vale = () => { g.reloj = 40; g.parry(true, v3()); const s = g.reloj - 40; g.vaciar(); return s; }, uno = vale(); for (let i = 0; i < 4; i++) assert.ok(Math.abs(vale() - uno) < 0.01); });
test('en la cima de OMEN, volver a empezar el final no paga otra vez', () => {
  const g = new Partida({ semilla: 3, clase: 'cazador', dificultad: 2, presagio: true, castillo: suelto('cima') }), empieza = () => { g.enemigos = []; g.director.encuentro = null; g.final = finalNuevo(0); const a = g.lev.rutas[0][0].map((h) => h.p).find((p) => Math.abs(p.y - 12) < 0.1 && Math.abs(p.x) < 0.1); g.jugador.pos = { x: a.x, y: a.y, z: a.z }; g.jugador.gracia = 2; g.vaciar(); g.tick(nula()); assert.equal(g.final.fase, 1); return da(g); };
  assert.ok(empieza() > 0); assert.equal(empieza(), 0);
});
