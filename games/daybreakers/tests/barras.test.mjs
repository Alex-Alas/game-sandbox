// Barras colgadas: agarrarse, balancearse y soltarse sin perder la carrera; y que las de las salas se puedan usar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { colgado, colgarBarra, sosten } from '../src/sim/barras.ts';
import { aMundo, levantar, suelto } from '../src/sim/castillo.ts';
import { cabe } from '../src/sim/colision.ts';
import { quieto } from '../src/sim/jugador.ts';
import { N } from '../src/sim/numeros.ts';
import { TODOS, tramo } from '../src/sim/tramos.ts';
import { largoH, v3 } from '../src/sim/vec.ts';
import { cruzar, nueva } from './trapecista.mjs';

const Y = 60, aire = (clase, n = 1) => { const g = nueva(suelto('arenaFilo'), clase); g.jugador.barras = Array.from({ length: n }, (_, i) => colgarBarra(900 + i, 0, { p: v3(0, Y + 2.4 + i * 0.6, i * 8), yaw: -Math.PI / 2, largo: 4 })); return g; };
const tira = (g, vel, vy = 1, x = 0) => { const j = g.jugador; j.lanzar(v3(0, vy, vel)); j.pos = v3(x, Y, -1.8); return j; };
const anda = (g, n, f = () => ({})) => { const ev = []; for (let i = 0; i < n; i++) { g.tick({ ...quieto(), mz: 1, ...f(i, g.jugador) }); ev.push(...g.vaciar()); } return ev; };
const agarra = (g, vel, vy, x) => { const j = tira(g, vel, vy, x); for (let i = 0; i < 60 && !j.barra; i++) anda(g, 1); return j; };

test('se agarra al pasar y, al soltarse, sale con la carrera que traía', () => { for (const vel of [9.6, 15, 22]) { const g = aire(), j = agarra(g, vel); assert.ok(j.barra, String(vel)); anda(g, 90, (_, q) => ({ salto: !!q.barra && q.barra.a > 0.3 })); const ev = largoH(j.vel); assert.ok(!j.barra && ev > vel * 0.9, `${vel} → ${ev}`); assert.ok(ev < vel + 4); } });
test('soltarse más arriba en el arco da más altura y menos distancia', () => { const r = [0.2, 0.9].map((a) => { const g = aire(), j = agarra(g, 12); for (let i = 0; i < 200 && j.barra; i++) anda(g, 1, () => ({ salto: j.barra.a > a && j.barra.w > 0 })); return { h: largoH(j.vel), y: j.vel.y }; }); assert.ok(r[1].y > r[0].y + 2 && r[1].h < r[0].h, JSON.stringify(r)); });
test('quien no hace nada se queda balanceando sin dar la vuelta', () => { const g = aire(), j = agarra(g, 20); let m = 0; anda(g, 340, () => { m = Math.max(m, Math.abs(j.barra?.a ?? 9)); return { mz: 0 }; }); assert.ok(j.barra && m < 1.6 && m > 0.6, String(m)); });
test('no se agarra agachado, parado, ni corriendo a lo largo del caño', () => { const g = aire(), j = tira(g, 10); anda(g, 40, () => ({ slide: true })); assert.ok(!j.barra); const h = aire(), q = h.jugador; q.lanzar(v3(10, 1, 0.5)); q.pos = v3(-1.5, Y, 0); anda(h, 20, () => ({ mz: 0 })); assert.ok(!q.barra); });
test('no se vuelve a agarrar de la que recién soltó, pero sí de la siguiente', () => { const g = aire('pendulo', 3), j = agarra(g, 12), ids = [j.barra.r.id]; for (let i = 0; i < 400; i++) { const b = j.barra; if (b && ids.at(-1) !== b.r.id) ids.push(b.r.id); anda(g, 1, () => ({ salto: !!b && b.a > 0.35 && b.w > 0 })); } assert.deepEqual(ids, [900, 901, 902]); });
test('agacharse suelta, el dash sale desde la barra y devuelve el salto en el aire', () => { const a = aire(), j = agarra(a, 10); j.saltosAire = 1; const b = aire(), q = agarra(b, 10); assert.equal(q.saltosAire, 0); anda(a, 3, (i) => ({ slide: i > 0 })); assert.ok(!j.barra); const ev = anda(b, 3, (i) => ({ impulso: i > 0 })); assert.ok(!q.barra && q.impulso && ev.some((s) => s.t === 'impulso')); });
test('ninguna habilidad deja a nadie pegado a la barra', () => { for (const clase of ['cazador', 'artillera', 'pendulo', 'hilandera', 'veladora']) for (const b of ['alt', 'especial', 'fuego', 'patada', 'final']) { const g = aire(clase), j = agarra(g, 10); anda(g, 60, (i) => ({ [b]: i % 20 > 9 })); const p = { ...j.pos }; if (j.barra) { anda(g, 4, (i) => ({ salto: i === 1 })); assert.ok(!j.barra, `${clase} ${b}`); } anda(g, 40); assert.ok(Math.hypot(j.pos.x - p.x, j.pos.y - p.y, j.pos.z - p.z) > 1, `${clase} ${b}`); } });
test('cada barra cuelga de piedra y deja lugar para balancearse', () => { const mal = []; let n = 0; for (const id of TODOS) { const L = levantar(suelto(id)); for (const b of L.barras) { n++; const w = `${id} ${[b.p.x, b.p.y, b.p.z].map((x) => x.toFixed(1))}`; if (!sosten(L.mundo, b)) mal.push(`${w}: flota`); for (const s of [b.s0, 0, b.s1]) for (let a = -1.1; a <= 1.11; a += 0.22) if (!cabe(L.mundo, colgado(b, s, a, N.barra.brazo, N.barra.mano), 0.4, 1.8)) { mal.push(`${w}: choca a ${a.toFixed(1)}`); a = 9; } } } assert.ok(n > 60, String(n)); assert.deepEqual(mal, []); });
test('cada paso de barras se puede hacer, por dentro y por fuera', () => { const mal = []; let dentro = 0, fuera = 0; for (const id of TODOS) { const k = suelto(id), c = k.tramos[0]; for (const q of c.dato.columpios) { if (c.dato.barras[q.por[0]].fuera) fuera++; else dentro++; const g = nueva(k), r = cruzar(g, aMundo(c, q.de), q.por.map((i) => g.lev.barras[i]), aMundo(c, q.a)); if (!r?.llega || r.agarro < q.por.length) mal.push(`${id} ${JSON.stringify(q.de)}: ${JSON.stringify(r)}`); } } assert.ok(dentro >= 20 && fuera >= 20, `${dentro} ${fuera}`); assert.deepEqual(mal, []); });
test('la sala armada sin exterior no deja barras afuera', () => { for (const id of TODOS) { const d = tramo(`${id.split('/')[0]}/${id.includes('/') ? 'li' : 'i'}`); assert.ok(!d.barras.some((b) => b.fuera)); for (const q of d.columpios) assert.ok(q.por.every((i) => d.barras[i])); } });
