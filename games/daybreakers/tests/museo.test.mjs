// El museo: están todas las salas, cada una con su código, y ninguna variante se rompe al armarla.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NOMBRE_SALA } from '../src/historia.ts';
import { levantar, seTocan } from '../src/sim/castillo.ts';
import { CATALOGO, edificio, puestas, sola, variantes } from '../src/sim/museo.ts';
import { Partida } from '../src/sim/partida.ts';
import { FIJOS, RAMAS, SELLADAS, TRAMOS } from '../src/sim/tramos.ts';

test('el catálogo trae todas las plantillas, con código y nombre propios', () => {
  const ids = [...TRAMOS, ...RAMAS, ...FIJOS, ...SELLADAS].map((f) => f.id); assert.deepEqual(CATALOGO.map((s) => s.id).sort(), ids.sort()); assert.equal(new Set(CATALOGO.map((s) => s.codigo)).size, ids.length); const n = CATALOGO.map((s) => NOMBRE_SALA[s.id]); assert.ok(n.every(Boolean), CATALOGO.filter((s) => !NOMBRE_SALA[s.id]).map((s) => s.id).join()); assert.equal(new Set(n).size, n.length); for (const x of n) assert.ok(!/^(THE|A|AN) /.test(x), x);
});
test('cada variante se levanta entera, dentro de su volumen', () => { let k = 0; for (const s of CATALOGO) for (const v of variantes(s)) { const L = levantar(sola(s.id, v.region, v.giro, v.espejo)); assert.ok(L.mundo.solidos.length > 3, s.id); assert.ok(L.rutas[0][0].length > 1, s.id); k++; } assert.ok(k > 150, String(k)); });
test('las alas no se pisan y hay una mesa libre para cada maqueta', () => {
  const k = edificio(), p = puestas(k); assert.equal(p.length, CATALOGO.length); for (const a of k.tramos) for (const b of k.tramos) if (a.i < b.i) assert.ok(!seTocan(a.vols[0], b.vols[0]), `${a.id} ${b.id}`);
  for (const a of p) for (const b of p) if (a !== b) assert.ok(Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) > 8.8, `${a.sala.id} ${b.sala.id}`); for (const a of p) { const v = k.tramos[a.tramo].vols[0]; assert.ok(a.p.x > v.min.x + 4 && a.p.x < v.max.x - 4 && a.p.z > v.min.z + 4 && a.p.z < v.max.z - 4, a.sala.id); }
});
test('pasear por la cima no termina la partida', () => {
  const g = new Partida({ semilla: 1, clase: 'cazador', castillo: sola('cima'), conEnemigos: false, paseo: true }), a = g.lev.adornos.find((x) => x.a.t === 'altar').a.p; g.conReloj = false; g.jugador.pos = { ...a, y: a.y + 0.1 }; for (let i = 0; i < 120; i++) g.tick({ mx: 0, mz: 0, yaw: 0, pitch: 0, salto: false, slide: false, fuego: false, alt: false, especial: false, impulso: false, patada: false, final: false }); assert.equal(g.fin, null);
});
test('de paseo nada lastima', () => { const g = new Partida({ semilla: 1, clase: 'cazador', castillo: sola('cuba'), conEnemigos: false, paseo: true }); g.conReloj = false; g.jugador.gracia = 0; const v = g.jugador.vida; for (const causa of ['fundido', 'prensa', 'cuchilla']) assert.equal(g.herir(500, null, causa, true), false); assert.equal(g.jugador.vida, v); assert.equal(g.fin, null); });
test('al homenaje no se sube caminando, pero con un pisotón y una dropkick se llega', async () => {
  const { HOMENAJE, ANTENAS, edificio: armar } = await import('../src/sim/museo.ts'), { quieto } = await import('../src/sim/jugador.ts'), nueva = (clase) => { const g = new Partida({ semilla: 1, clase, castillo: armar(), conEnemigos: false, paseo: true }); g.conReloj = false; return g; };
  const g = nueva('pendulo'), j = g.jugador; j.pos = { x: 0, y: 0.05, z: 44 }; for (let i = 0; i < 60; i++) g.tick(quieto()); let alto = 0; for (let i = 0; i < 120 * 5; i++) { g.tick({ ...quieto(), mz: 1, salto: i % 50 < 6 }); alto = Math.max(alto, j.pos.y); } assert.ok(alto < HOMENAJE.y - 2, `saltando llega a ${alto}`);
  const h = nueva('pendulo'), q = h.jugador; q.pos = { x: 0, y: 0.05, z: 41 }; for (let i = 0; i < 60; i++) h.tick(quieto()); for (let i = 0; i < 95; i++) h.tick({ ...quieto(), patada: true, pitch: -1.25, salto: i < 5 || (i > 30 && i < 36) }); let llega = false, tope = 0; for (let i = 0; i < 120 * 4 && !llega; i++) { const v = q.vel.y < 0 && i > 20 ? 0 : 0; h.tick({ ...quieto(), pitch: -1.25, yaw: Math.PI, patada: !q.enSuelo && i < 4, slide: i < 30, mz: i > 30 ? -1 : v }); tope = Math.max(tope, q.pos.y); llega = q.enSuelo && q.pos.y > HOMENAJE.y - 0.5; } assert.ok(tope > HOMENAJE.y + 1, `el envión llega a ${tope}`);
  for (const a of ANTENAS) { const w = g.mundo.rayo({ x: a.x, y: a.y, z: a.z }, { x: 0, y: -1, z: 0 }, 20); assert.ok(w && a.y - w.p.y > 3, 'ninguna antena está a mano'); }
});
