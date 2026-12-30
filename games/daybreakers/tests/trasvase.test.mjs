// Pisotón y voladora encadenados: lo que se traía para abajo sale para donde manda la patada.
import test from 'node:test'; import assert from 'node:assert/strict';
import { suelto } from '../src/sim/castillo.ts'; import { quieto } from '../src/sim/jugador.ts'; import { N } from '../src/sim/numeros.ts'; import { DT, Partida } from '../src/sim/partida.ts'; import { largo, v3 } from '../src/sim/vec.ts';
const V = N.voladora, LLENA = Math.ceil((V.toque + V.llena + 0.03) / DT);
/** Cae desde `alto` con el pisotón puesto (o sin él), suelta la patada mirando a `pitch` y devuelve la mayor rapidez. `tras`: segundos después de tocar el piso. */
function salta({ alto = 12, pisa = true, pitch = -1.2, enemigo = false, tras = 0 }) {
  const g = new Partida({ semilla: 1, clase: 'pendulo', castillo: suelto('raiz'), conEnemigos: false }), j = g.jugador; g.conReloj = false; for (let i = 0; i < 60; i++) g.tick(quieto()); const y0 = j.pos.y, z0 = j.pos.z; g.vaciar();
  for (let i = 0; i < LLENA; i++) { g.tick({ ...quieto(), patada: true, pitch }); } j.pos.y = y0 + alto; j.vel = v3(0, -1, 0); j.enSuelo = false; j.tAire = 1; let e = null; if (enemigo) { e = g.nacer('tirador', v3(j.pos.x, y0, z0 + 2.2)); e.estado = 'sigue'; e.vida = e.vidaMax = 1e4; }
  const ev = []; let suelta = false, tp = 0, m = 0, sale = null; for (let i = 0; i < 2.5 / DT; i++) { if (e && !suelta) { e.pos = v3(j.pos.x, y0, z0 + 2.2); e.vel = v3(); e.estado = 'sigue'; } const cerca = tras ? j.enSuelo && (tp += DT) >= tras : j.pos.y < y0 + 2.6; suelta ||= cerca; g.tick({ ...quieto(), pitch, slide: pisa && !suelta, patada: !suelta }); const l = g.vaciar(); ev.push(...l); if (!sale && l.some((s) => s.t === 'voladora')) { sale = { ...j.vel }; m = largo(j.vel); } }
  return { ev, sale, m, hay: ev.some((s) => s.t === 'trasvase') };
}
test('con pisotón la voladora sale mucho más rápido que sin él, contra el piso y contra un cuerpo', () => {
  for (const enemigo of [false, true]) { const p = enemigo ? { enemigo, pitch: -0.2 } : {}, con = salta(p), sin = salta({ ...p, pisa: false }); assert.ok(con.hay && !sin.hay, `${enemigo} ${con.ev.map((s) => s.t)}`); assert.ok(con.m > sin.m + 8, `${enemigo}: ${sin.m} → ${con.m}`); }
});
test('sale hacia el lado contrario de la patada, no hacia abajo', () => { const r = salta({ enemigo: true, pitch: -0.2 }); assert.ok(r.sale.z < -25, JSON.stringify(r.sale)); assert.ok(r.sale.y > 0); const p = salta({ pitch: -1.5 }); assert.ok(p.sale.y > 26, JSON.stringify(p.sale)); });
test('cuanto más alto se empezó, más pasa', () => { assert.ok(salta({ alto: 12, pitch: -1.5 }).sale.y > salta({ alto: 6, pitch: -1.5 }).sale.y + 2); });
test('queda un instante después de tocar el piso, y nada más', () => { assert.ok(salta({ tras: 0.15 }).hay); assert.ok(!salta({ tras: 0.7 }).hay); });
