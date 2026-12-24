// Lo que se rompe, lo que suena, la muela, la devanadera y las cuatro salas de taller.
import assert from 'node:assert/strict';
import test from 'node:test';
import { suelto } from '../src/sim/castillo.ts';
import { sembrar } from '../src/sim/objetos.ts';
import { Partida } from '../src/sim/partida.ts';
import { tramo } from '../src/sim/tramos.ts';
import { dist, v3 } from '../src/sim/vec.ts';

const quieto = () => ({ x: 0, z: 0, yaw: 0, pitch: 0, salto: false, agacha: false, impulso: false, fuego: false, alterno: false, especial: false });
const SALAS = ['crisol', 'organo', 'noria', 'telar'];
const llano = (clase = 'cazador') => { const g = new Partida({ semilla: 3, clase, castillo: suelto('organo'), conEnemigos: false }); g.conReloj = false; g.enemigos = []; const j = g.jugador; j.pos = v3(-14, 1.05, 4); return { g, j }; };
const corre = (g, s) => { for (let i = 0; i < s * 120; i++) { g.jugador.gracia = 1; g.tick(quieto()); } };

test('la tinaja se rompe al pasar corriendo, da tiempo y no estorba parada', () => {
  const { g, j } = llano(), e = g.nacer('tinaja', v3(j.pos.x, j.pos.y, j.pos.z + 0.5)); g.tick(quieto()); assert.ok(e.vida > 0, 'quieto no la rompe'); const t = g.reloj; j.vel = v3(0, 0, 12); for (let i = 0; i < 12 && e.vida > 0; i++) { j.vel.z = 12; g.tick(quieto()); } assert.equal(e.vida, 0); assert.ok(g.reloj >= t);
});
test('el gong deja quietos a los que lo oyen, no se rompe ni se mueve y necesita descansar', () => {
  const { g, j } = llano(), gong = g.nacer('gong', v3(j.pos.x + 3, j.pos.y, j.pos.z + 4)), a = g.nacer('tirador', v3(j.pos.x, j.pos.y, j.pos.z + 9)), x = gong.pos.x; corre(g, 1.2); a.pasa('sigue');
  g.golpear(gong, 999, 'corte', v3(1)); assert.equal(a.estado, 'aturdido'); assert.ok(a.t < 0); assert.ok(gong.vida > 0); a.pasa('sigue'); g.golpear(gong, 999, 'corte', v3(1)); assert.equal(a.estado, 'sigue', 'recién sonó'); g.golpear(gong, 999, 'explosion', v3(1)); assert.ok(Math.abs(gong.pos.x - x) < 0.01);
});
test('los objetos no cuentan como enemigos ni traban una sala', () => { const { g } = llano(); for (const k of ['caldero', 'tinaja', 'gong']) g.nacer(k, v3(0, 1, 9)); assert.equal(g.rivales.length, 0); });
test('la devanadera cubre a los suyos y romperla los deja tambaleando', () => {
  const { g, j } = llano(), d = g.nacer('devana', v3(j.pos.x, j.pos.y + 6, j.pos.z + 10)), a = g.nacer('guardian', v3(j.pos.x + 4, j.pos.y, j.pos.z + 10)), b = g.nacer('devana', v3(j.pos.x - 4, j.pos.y + 6, j.pos.z + 10)); corre(g, 5);
  assert.ok(d.atados.includes(a.id) || b.atados.includes(a.id)); assert.ok(!d.atados.includes(b.id) && !b.atados.includes(d.id), 'no se atan entre ellas'); assert.ok(a.hilado > 0); const v = a.vida; g.golpear(a, 20, 'bola', v3(0, 0, 1)); const con = v - a.vida; for (const q of [d, b]) g.golpear(q, 1e6, 'bola', v3(0, 0, 1)); assert.equal(a.estado, 'aturdido'); assert.ok(a.hilado <= 0); const w = a.vida; g.golpear(a, 20, 'bola', v3(0, 0, 1)); assert.ok(w - a.vida > con * 2, `${con} ${w - a.vida}`);
});
test('la muela embiste derecho, lastima una vez por pasada y termina tumbada', () => {
  const { g, j } = llano(), e = g.nacer('muela', v3(j.pos.x, j.pos.y, j.pos.z + 12)), vistos = new Set(), antes = j.vida; let v0 = 1e9; for (let i = 0; i < 120 * 12; i++) { g.tick(quieto()); vistos.add(e.estado); v0 = Math.min(v0, j.vida); assert.ok(Number.isFinite(e.pos.x) && Number.isFinite(e.pos.y)); } for (const s of ['prepara', 'golpe', 'recupera']) assert.ok(vistos.has(s), s); assert.ok(v0 < antes, 'nunca pegó');
});
test('la muela no se tira al vacío', () => { for (const s of [1, 2, 3, 4]) { const g = new Partida({ semilla: s, clase: 'cazador', castillo: suelto('salonColgante'), conEnemigos: false }), j = g.jugador; g.conReloj = false; const e = g.nacer('muela', v3(18, 3.1, 20)); for (let i = 0; i < 120 * 10; i++) { j.gracia = 1; j.pos = v3(4 + s * 2, 3.1, 14); g.tick(quieto()); } assert.ok(e.vida > 0 && e.pos.y > -3, `${s} ${e.pos.y}`); } });
test('se siembran sobre piso firme en todas las salas nuevas', () => { for (const id of SALAS) for (const k of ['tinaja', 'gong', 'caldero']) { const g = new Partida({ semilla: 7, clase: 'cazador', castillo: suelto(id), conEnemigos: false }); g.conReloj = false; sembrar(g, 0, 3, k); const l = g.enemigos.filter((e) => e.k === k), y = l.map((e) => ({ ...e.pos })); assert.ok(l.length, `${id} ${k}`); for (let i = 0; i < 240; i++) { g.jugador.gracia = 1; g.tick(quieto()); } l.forEach((e, i) => { assert.ok(e.vida > 0 && dist(e.pos, y[i]) < 0.6, `${id} ${k} ${dist(e.pos, y[i])}`); }); } });
test('las salas nuevas tienen dónde pelear a tres alturas', () => { for (const id of SALAS) { const d = tramo(id), ys = d.puestos.filter((p) => p.k === 'suelo' || p.k === 'percha').map((p) => p.p.y); assert.ok(new Set(ys.map((y) => Math.round(y / 3))).size >= 3, id); assert.ok(d.rieles.length, `${id} sin rieles`); } });
test('las mejoras del taller cambian lo que hacen la tinaja y el gong', () => { const cuanto = (n) => { const { g, j } = llano(); g.conReloj = true; j.mods.alfarero = n; g.reloj = 50; const e = g.nacer('tinaja', v3(0, 1, 9)); g.golpear(e, 1, 'corte', v3(1)); return g.reloj - 50; }; assert.ok(cuanto(2) > cuanto(0)); const { g, j } = llano(); j.mods.badajo = 1; const e = g.nacer('gong', v3(j.pos.x + 3, 1, 6)), a = g.nacer('guardian', v3(j.pos.x, 1.1, 14)); corre(g, 1.2); const v = a.vida; g.golpear(e, 1, 'corte', v3(1)); assert.ok(a.vida < v); });
