import test from 'node:test';
import assert from 'node:assert/strict';
import { mareaEn, vaporEn } from '../src/sim/agua.ts';
import { suelto } from '../src/sim/castillo.ts';
import { quieto } from '../src/sim/jugador.ts';
import { N } from '../src/sim/numeros.ts';
import { DT, Partida } from '../src/sim/partida.ts';
import { llamarJefe } from '../src/sim/jefes.ts';
import { TRAMOS, tramo } from '../src/sim/tramos.ts';
import { cercaDe } from '../src/sim/rieles.ts';
import { largoH, v3 } from '../src/sim/vec.ts';

const en = (id, clase = 'pendulo') => { const g = new Partida({ semilla: 1, clase, castillo: suelto(id), conEnemigos: false }); g.conReloj = false; return g; };
const anda = (g, s, f = {}) => { const ev = []; for (let i = 0; i < Math.round(s / DT); i++) { g.tick({ ...quieto(), ...f }); ev.push(...g.vaciar()); } return ev; };

test('la marea espera, sube, espera y baja, siempre entre 0 y 1', () => { const M = N.marea, l = Array.from({ length: 400 }, (_, i) => mareaEn((i / 400) * M.periodo)); assert.ok(l.every((x) => x >= 0 && x <= 1)); assert.ok(l.filter((x) => x === 0).length > 80 && l.filter((x) => x === 1).length > 80); assert.equal(mareaEn(3), mareaEn(3 + M.periodo * 5)); });
test('la misma hora da el mismo nivel de agua', () => { const a = en('cisterna'), b = en('cisterna'); anda(a, 9); anda(b, 9); assert.equal(a.marea, b.marea); assert.ok(a.marea > 0.9); const w = a.jugador.aguas[0]; assert.ok(Math.abs(w.y - w.caja.max.y) < 0.4); });
test('la marea avisa cuando cambia y se puede clavar', () => { const g = en('cisterna'), ev = anda(g, 17).filter((s) => s.t === 'marea'); assert.deepEqual(ev.map((s) => s.d.sube), [true, false]); g.mareaFija = 1; anda(g, 3); assert.equal(g.marea, 1); });
test('el agua no mata ni devuelve: se nada y es lento', () => { const g = en('cisterna'), j = g.jugador; g.mareaFija = 1; anda(g, 2.5); j.lanzar(v3(0, 0, 0)); j.pos = v3(8, 0, 22); anda(g, 2, { mz: 1 }); assert.equal(g.caidas, 0); assert.equal(j.vida, 100); assert.ok(j.hondo > 0.8 && j.hondo < 1.5, String(j.hondo)); assert.ok(largoH(j.vel) < 7, String(largoH(j.vel))); });
test('deslizarse sobre el agua no frena, y la corriente acelera', () => {
  const g = en('cisterna'), j = g.jugador; g.mareaFija = 1; anda(g, 2.5); j.lanzar(v3(0, 0, 14)); j.pos = v3(19, -0.4, 14); anda(g, 1.2, { slide: true }); assert.ok(j.surca && largoH(j.vel) > 14, `${j.surca} ${largoH(j.vel)}`);
  const h = en('acueducto'), k = h.jugador; k.lanzar(v3(0, 0, 9)); k.pos = v3(0, -0.3, 11); anda(h, 1, { slide: true }); assert.ok(largoH(k.vel) > 15); const ev = anda(h, 0.8, { slide: true }); assert.ok(ev.some((s) => s.t === 'corriente-lanza') || k.pos.z > 32);
});
test('un enemigo al rojo que toca el agua se quiebra y recibe mucho más', () => {
  const g = en('cisterna'); anda(g, 0.2); const a = g.nacer('guardian', v3(0, -6.9, 18)), b = g.nacer('guardian', v3(14, 0.05, 6)); assert.ok(a.rojo && b.rojo); g.mareaFija = 1; anda(g, 3.2); assert.ok(a.quiebre > 0 && !a.rojo && b.rojo && !(b.quiebre > 0)); const va = a.vida, vb = b.vida; g.golpear(a, 10, 'katana', v3(0, 0, 1)); g.golpear(b, 10, 'katana', v3(0, 0, 1)); assert.ok(va - a.vida > (vb - b.vida) * 2);
});
test('el vapor avisa antes de reventar y lanza hacia arriba', () => { for (let f = 0; f < 1; f += 0.01) { const a = vaporEn(f * 4, 4, 0); if (a.on) assert.ok(vaporEn(f * 4 - 0.9, 4, 0).avisa > 0 || vaporEn(f * 4 - 0.9, 4, 0).on); } const g = en('valvulas'), j = g.jugador; j.lanzar(v3()); j.pos = v3(0, 0.05, 26); const ev = anda(g, 4.5); assert.ok(ev.some((s) => s.t === 'vapor-lanza')); assert.ok(g.alturaMax > 8, String(g.alturaMax)); });
test('la anguila vive en el agua y salta; la rondana no deja su riel', () => {
  const g = en('cisterna'), j = g.jugador; g.mareaFija = 1; anda(g, 2.5); const a = g.nacer('anguila', v3(12, -4, 30)), r = g.nacer('rondana', v3(9, 5, 26)); j.pos = v3(24, -1.4, 26); let salto = false, d = 0; for (let i = 0; i < 9 * 120; i++) { j.vida = 100; g.tick({ ...quieto(), yaw: i / 60 }); g.vaciar(); if (a.estado === 'golpe') salto = true; if (r.via) d = Math.max(d, cercaDe(r.via.r, r.pos).d); } assert.ok(salto && a.vida > 0 && r.via && g.danoRecibido > 0 && d < 0.01);
});
test('la región tiene seis tramos propios o más, de cuatro tipos o más y uno exterior', () => { const l = TRAMOS.filter((f) => f.regiones.length === 1 && f.regiones[0] === 'temple').map((f) => tramo(f.id)); assert.ok(l.length >= 6 && new Set(l.map((d) => d.tipo)).size >= 4 && l.some((d) => d.exterior)); });
test('la campana aguanta hasta que se hunde al rojo; ahí se quiebra y duele de verdad', () => {
  const g = new Partida({ semilla: 3, clase: 'cazador', jefe: 'campana', castillo: suelto('arenaTemple'), conEnemigos: false }), j = g.jugador; g.conReloj = false; llamarJefe(g, 0); const e = g.jefe.en, vistos = new Set(); let duro = 0, fragil = 0;
  for (let i = 0; i < 60 * 120 && !fragil; i++) { j.vida = 100; j.gracia = 1; g.tick(quieto()); vistos.add(g.jefe.ataque); for (const s of g.vaciar()) if (s.t === 'quiebre' && s.d.k === 'campana') { const v = e.vida; g.golpear(e, 10, 'katana', v3(0, 0, 1)); fragil = v - e.vida; assert.ok(g.marea > 0.8); } if (!duro && e.estado !== 'nace') { const v = e.vida; g.golpear(e, 10, 'katana', v3(0, 0, 1)); duro = v - e.vida; } }
  assert.ok(vistos.has('inmersion') && vistos.size >= 3, [...vistos].join()); assert.ok(fragil > duro * 3, `${duro} ${fragil}`);
});
