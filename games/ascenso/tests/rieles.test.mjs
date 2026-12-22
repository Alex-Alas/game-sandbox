import test from 'node:test';
import assert from 'node:assert/strict';
import { Bot } from '../src/sim/bot.ts';
import { levantar, suelto } from '../src/sim/castillo.ts';
import { cabe } from '../src/sim/colision.ts';
import { quieto } from '../src/sim/jugador.ts';
import { N } from '../src/sim/numeros.ts';
import { DT, Partida } from '../src/sim/partida.ts';
import { enRiel, tender } from '../src/sim/rieles.ts';
import { TODOS } from '../src/sim/tramos.ts';
import { largo, largoH, v3 } from '../src/sim/vec.ts';

const con = (ps, clase = 'pendulo') => { const g = new Partida({ semilla: 1, clase, castillo: suelto('arenaFilo'), conEnemigos: false }); g.conReloj = false; const r = tender(999, 0, { ps, k: 'cadena', cerrado: false }); g.jugador.rieles = [r]; return { g, r, j: g.jugador }; };
const anda = (g, s, f = {}) => { const ev = []; for (let i = 0; i < Math.round(s / DT); i++) { g.tick({ ...quieto(), ...(typeof f === 'function' ? f(i) : f) }); ev.push(...g.vaciar()); } return ev; };
const LLANO = [v3(10, 24, 10), v3(10, 24, 66)], poner = (j, x, y, z, vel) => { j.lanzar(vel); j.pos = v3(x + 10, y, z); };

test('caer cerca engancha y conserva la velocidad', () => { const { g, j } = con(LLANO); poner(j, 1, 24.7, 20, v3(0, -3, 19)); const ev = anda(g, 0.2); assert.ok(ev.some((s) => s.t === 'riel')); assert.ok(j.riel && j.riel.v > 18.5, String(j.riel?.v)); assert.ok(Math.abs(j.pos.x - 10) < 0.3); });
test('no engancha a quien sube, se aleja, pasa lejos o va agachado', () => {
  for (const [x, vel, e] of [[0, v3(0, 7, 12), {}], [1, v3(9, -3, 3), {}], [2.4, v3(0, -3, 12), {}], [0, v3(0, -3, 12), { slide: true }]]) { const { g, j } = con(LLANO); poner(j, x, 24.6, 20, vel); assert.ok(!anda(g, 0.15, e).some((s) => s.t === 'riel'), JSON.stringify([x, vel, e])); }
});
test('mirar decide el sentido', () => { for (const [yaw, s] of [[0, 1], [Math.PI, -1]]) { const { g, j } = con(LLANO); poner(j, 0, 24.5, 38, v3(0, -2, 0)); anda(g, 0.5, { yaw }); assert.equal(Math.sign(j.vel.z), s); assert.ok(largoH(j.vel) >= N.riel.entra); } });
test('la bajada suma velocidad y la subida la quita, sin frenar del todo', () => { const v = (dy) => { const { g, j } = con([v3(10, 20, 10), v3(10, 20 + dy, 60)]); poner(j, 0, 20.4 + dy * 0.1, 15, v3(0, -1, 16)); anda(g, 1); return j.riel.v; }; assert.ok(v(-14) > v(0) + 4 && v(0) > v(14) + 0.5, [-14, 0, 14].map(v).join()); assert.ok(v(14) >= N.riel.minimo); });
test('saltar suma un empuje y soltarse por la punta también lanza', () => {
  const { g, j } = con(LLANO); poner(j, 0, 24.4, 20, v3(0, -1, 16)); anda(g, 0.3); const a = j.riel.v; anda(g, 0.05, { salto: true }); assert.ok(!j.riel && j.vel.y > 6 && largoH(j.vel) > a + 2, JSON.stringify(j.vel));
  const p = con(LLANO); poner(p.j, 0, 24.4, 56, v3(0, -1, 20)); const ev = anda(p.g, 0.8).find((s) => s.t === 'riel-fin'); assert.equal(ev.d.como, 'fin'); assert.ok(ev.d.v > 15);
});
test('devuelve el salto en el aire y el aguante, suma estilo y el slide suelta', () => { const { g, j } = con(LLANO); j.aguante = 0; j.saltosAire = 1; poner(j, 0, 24.4, 14, v3(0, -1, 16)); anda(g, 1.2); assert.equal(j.saltosAire, 0); assert.ok(j.aguante >= 1); const ev = anda(g, 0.1, { slide: true }); assert.equal(ev.find((s) => s.t === 'riel-fin').d.como, 'cae'); assert.ok(ev.some((s) => s.t === 'estilo' && s.d.tipo === 'riel')); });
test('ningún riel atraviesa la piedra', () => { const mal = []; for (const id of TODOS) { const l = levantar(suelto(id)); l.rieles.forEach((r, n) => { for (let s = 0.2; s < r.largo - 0.2; s += 0.4) { const p = enRiel(r, s).p; if (!cabe(l.mundo, v3(p.x, p.y + 0.03, p.z), 0.4, 1.8)) { mal.push(`${id} #${n} a ${s.toFixed(1)} m: ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`); break; } } }); } assert.deepEqual(mal, []); });
test('el bot toma cada atajo y termina el tramo', () => { const mal = []; for (const id of TODOS) { const k = suelto(id), n = k.tramos[0].dato.rieles.filter((r) => r.de !== undefined && r.a !== undefined).length; if (!n) continue; const g = new Partida({ semilla: 1, clase: 'pendulo', castillo: k, conEnemigos: false }), b = new Bot(g); g.conReloj = false; let i = 0, sube = 0, caidas = 0, m = 0; while (!g.fin && !b.listo && i++ < 90 * 120) { g.tick(b.piensa(g)); g.jugador.vida = 100; for (const s of g.vaciar()) { if (s.t === 'riel') sube++; if (s.t === 'riel-fin') m += s.d.m; if (s.t === 'caida') caidas++; } } if (!b.listo || sube < n || m < 14 || caidas > 1) mal.push(`${id}: listo ${b.listo}, ${sube}/${n} rieles, ${m.toFixed(0)} m, ${caidas} caídas, ${(i / 120).toFixed(1)} s`); } assert.deepEqual(mal, []); });
test('la velocidad nunca pasa del tope', () => { const { g, j } = con([v3(10, 36, 10), v3(10, 10, 66)]); poner(j, 0, 35, 13, v3(0, -1, 30)); let m = 0; for (let i = 0; i < 200; i++) { g.tick(quieto()); m = Math.max(m, largo(j.vel)); } assert.ok(m <= N.aire.topeTotal); });
