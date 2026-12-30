// Subir un borde sin perder la carrera.
import test from 'node:test';
import assert from 'node:assert/strict';
import { suelto } from '../src/sim/castillo.ts';
import { DT, Partida } from '../src/sim/partida.ts';
import { quieto } from '../src/sim/jugador.ts';
import { largoH, v3 } from '../src/sim/vec.ts';

const EJES = [v3(1), v3(0, 1), v3(0, 0, 1)], Y = 60;
/** Un piso y un bloque de `alto` a `dist` metros: se salta hacia él a `vel`. */
const sube = ({ alto = 2.6, vel, dist, vy = 8.3, desde = 0, pulsa = -1, dash = -1 }) => {
  const g = new Partida({ semilla: 1, clase: 'pendulo', castillo: suelto('arenaFilo'), conEnemigos: false }), j = g.jugador; g.conReloj = false;
  g.mundo.agregar({ c: v3(0, Y - 1, 0), ejes: EJES, h: v3(20, 1, 60), mat: 'piso', tramo: 0 }); g.mundo.agregar({ c: v3(0, Y + alto / 2, 20), ejes: EJES, h: v3(20, alto / 2, 20), mat: 'piso', tramo: 0 });
  j.lanzar(v3(0, vy, vel)); j.pos = v3(0, Y + desde + 0.05, -dist - 0.4); const r = { pasos: 0, sale: 0, menos: 99, salto: null, g, j, tirones: 0 }; let antes = j.vel.y, en = -1;
  for (let i = 0; i < 140; i++) {
    const a = j.aguante; g.tick({ ...quieto(), mz: 1, salto: en >= 0 && r.pasos >= pulsa && pulsa >= 0, impulso: i === dash }); for (const s of g.vaciar()) if (s.t.startsWith('salto') && en >= 0) r.salto ??= { t: s.t, gasto: a - j.aguante, v: largoH(j.vel) };
    if (j.trepa) { en = i; r.pasos++; r.menos = Math.min(r.menos, largoH(j.vel)); if (r.pasos > 1) r.tirones = Math.max(r.tirones, Math.abs(j.vel.y - antes)); } else if (en >= 0 && !r.sale) r.sale = largoH(j.vel); antes = j.vel.y; if (r.sale && i > en + 14) break;
  } r.y = j.pos.y - Y; r.dura = r.pasos * DT; return r;
};
test('el envión conserva casi toda la carrera, venga lento o venga volando', () => { for (const [vel, dist] of [[9.6, 4], [15, 5], [24, 7]]) { const r = sube({ vel, dist }); assert.ok(r.sale > vel * 0.93, `${vel}: sale a ${r.sale}`); assert.ok(r.menos > vel * 0.85, `${vel}: se frena a ${r.menos}`); assert.ok(r.dura < 0.22, String(r.dura)); assert.ok(r.y > 2.55, String(r.y)); } });
test('chocar contra el muro antes de subir no se come la carrera', () => { const r = sube({ vel: 9.6, dist: 1.2 }); assert.ok(r.pasos > 0); assert.ok(r.sale > 9, String(r.sale)); });
test('sube de una sola curva, sin tirones', () => { for (const vel of [6, 9.6, 15]) { const r = sube({ vel, dist: 4 * vel / 9.6 }); assert.ok(r.tirones < 4.5, `${vel}: ${r.tirones}`); } });
test('alcanza un canto a 1,8 m de los pies y no frena', () => { const r = sube({ alto: 3.1, vel: 12, dist: 5 }); assert.ok(r.pasos > 0 && r.y > 3.05, JSON.stringify([r.pasos, r.y])); assert.ok(r.sale > 11.5, String(r.sale)); assert.equal(sube({ alto: 4.6, vel: 12, dist: 5 }).pasos, 0, 'más alto no'); });
test('después de subir queda un rato para saltar como desde el piso', () => { const r = sube({ vel: 12, dist: 4 }); assert.ok(r.j.enSuelo || r.j.tCoyote < 0.12); });
test('si el salto ya libra el borde, no se engancha', () => assert.equal(sube({ alto: 0.8, vel: 9.6, dist: 4 }).pasos, 0));
test('saltar a media subida sale desde el canto y no gasta aguante', () => { const r = sube({ vel: 12, dist: 4, pulsa: 3 }); assert.equal(r.salto?.t, 'salto'); assert.ok(r.salto.gasto <= 0, String(r.salto.gasto)); assert.ok(r.salto.v > 10.5, String(r.salto.v)); });
test('el dash en el aire también termina arriba', () => { const r = sube({ vel: 9.6, dist: 6, desde: 0, dash: 20 }); assert.ok(r.pasos > 0 && r.y > 2.5, JSON.stringify([r.pasos, r.y])); assert.ok(r.sale > 11 && r.sale < 14, String(r.sale)); });
