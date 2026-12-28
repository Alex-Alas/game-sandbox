// La pelea en tres actos: la sala baja sus andamios, los enemigos entran desde arriba y el último golpe se saborea.
import assert from 'node:assert/strict'; import { test } from 'node:test';
import { bajada } from '../src/sim/actos.ts'; import { Bot } from '../src/sim/bot.ts'; import { generar } from '../src/sim/castillo.ts'; import { N } from '../src/sim/numeros.ts'; import { Partida } from '../src/sim/partida.ts'; import { TRAMOS, FIJOS, tramo } from '../src/sim/tramos.ts'; import { v3 } from '../src/sim/vec.ts';
const SALAS = [...TRAMOS, ...FIJOS].map((t) => t.id).filter((id) => tramo(id).cierre && !id.startsWith('arena') && !(tramo(id).paisaje && tramo(id).exterior)); // a cielo abierto no hay techo del que colgar
const nueva = (semilla = 7) => new Partida({ semilla, clase: 'cazador', dificultad: 1 });
/** Una partida cuyo castillo contiene la sala, y su índice. */
const DONDE = new Map(); let mirada = 0; /* la primera semilla que trae cada sala: se busca una sola vez, porque armar castillos es lo caro */
const con = (id) => { while (!DONDE.has(id)) { if (++mirada >= 1500) throw new Error(id); for (const c of generar(mirada).tramos) if (!DONDE.has(c.id)) DONDE.set(c.id, mirada); } const g = nueva(DONDE.get(id)), c = g.castillo.tramos.find((c) => c.id === id); return { g, i: c.i, c }; };

test('cada sala cerrada cuelga andamios a dos alturas, con lugar para pararse arriba y una columna que llega', () => {
  for (const id of SALAS) {
    const { g, i, c } = con(id), l = g.lev.porTramo[i], a = l.filter((p) => p.t === 'andamio'), ys = new Set(a.map((p) => p.acto)); assert.ok(ys.has(2) && ys.has(3), id);
    for (const p of a) { assert.ok(p.rec > 3, id); assert.ok(p.c.y + p.rec < c.vols[0].max.y, id); const v = l.find((q) => q.t === 'viento' && q.acto === p.acto && Math.abs((q.caja.min.x + q.caja.max.x) / 2 - p.c.x) + Math.abs((q.caja.min.z + q.caja.max.z) / 2 - p.c.z) < p.h.x + 2); assert.ok(v && v.caja.max.y > p.c.y + 1, id); }
  }
});
test('ningún andamio cae sobre el camino ni tapa la salida: los pies quedan a más de tres metros de la ruta', () => {
  for (const id of SALAS) { const { g, i } = con(id); for (const p of g.lev.porTramo[i]) if (p.t === 'andamio') for (const r of g.lev.rutas[i]) for (const h of r) assert.ok(Math.hypot(h.p.x - p.c.x, h.p.z - p.c.z) > 4.5 || Math.abs(h.p.y - p.c.y) > 3, `${id} ${p.acto}`); }
});
test('bajan cuando toca su acto, no antes, y la columna sopla desde entonces', () => {
  const { g, i } = con('fundicion'), l = g.lev.porTramo[i], de = (n, t) => l.filter((p) => p.t === t && p.acto === n); assert.ok(l.filter((p) => p.t === 'andamio').every((p) => p.y === p.rec)); assert.ok(de(2, 'viento').every((p) => p.quieto));
  g.director.montar(g, i, 2); assert.ok(de(2, 'andamio').every((p) => p.on) && de(3, 'andamio').every((p) => !p.on)); assert.ok(de(2, 'viento').every((p) => !p.quieto) && de(3, 'viento').every((p) => p.quieto));
  assert.equal(bajada(0), 1); assert.ok(Math.abs(bajada(1)) < 1e-9); for (let k = 0.05; k < 1; k += 0.05) assert.ok(bajada(k) >= -1e-9);
});
test('la columna de un andamio te deja encima de él', () => {
  const mal = [];
  for (const id of SALAS) for (const p of ((o) => o.g.lev.porTramo[o.i])(con(id)).filter((q) => q.t === 'andamio').map((q) => q.c)) {
    const { g, i } = con(id), l = g.lev.porTramo[i], q = l.find((q) => q.t === 'andamio' && Math.hypot(q.c.x - p.x, q.c.y - p.y, q.c.z - p.z) < 0.1), v = l[l.indexOf(q) + 1], j = g.jugador;
    g.conReloj = false; g.director.vistos.add(i); g.director.encuentro = null; g.director.montar(g, i, 3); g.entrando = null; q.k = 1; j.pos = v3(v.caja.min.x + 1.6, v.caja.min.y + 0.1, v.caja.min.z + 1.6); j.vel = v3(); g.tramo = i; g.cerca(); let llega = false;
    for (let t = 0; t < 120 * 7 && !llega; t++) { const d = Math.hypot(p.x - j.pos.x, p.z - j.pos.z); g.tick({ mx: 0, mz: j.pos.y > p.y + 0.9 && d > 0.6 ? 1 : 0, yaw: Math.atan2(p.x - j.pos.x, p.z - j.pos.z), pitch: 0, salto: false, slide: false, fuego: false, alt: false, especial: false, impulso: false, patada: false, final: false }); llega = j.enSuelo && j.pisado === q.solido; } if (!llega) mal.push(`${id} ${q.acto}: quedó en ${j.pos.y.toFixed(1)}, andamio en ${p.y.toFixed(1)}, pie en ${v.caja.min.y.toFixed(1)}`);
  }
  assert.deepEqual(mal, []);
});
test('quien cae sobre un andamio lo defiende un rato y después baja', () => {
  const g = nueva(), e = g.nacer('guardian', v3(0, 30, 0)); e.guarda = N.acto.guarda; e.enSuelo = true; assert.equal(e.saltarA(v3(4, 20, 0), 20), false); assert.equal(e.enSuelo, true); e.guarda = 0; e.saltarA(v3(4, 20, 0), 20); assert.equal(e.enSuelo, false);
});
test('el último golpe de una sala frena el mundo menos de un segundo y no deja nada pegado', () => {
  const g = nueva(); g.conEnemigos = false; const b = new Bot(g); g.remate = N.acto.remate; const t0 = g.t; for (let k = 0; k < 120; k++) g.tick(b.piensa(g)); assert.ok(g.t - t0 < 0.6 && g.t - t0 > 0.2); const t1 = g.t; for (let k = 0; k < 120; k++) g.tick(b.piensa(g)); assert.ok(Math.abs(g.t - t1 - 1) < 0.02);
});
test('el último acto lo encabeza una pieza grande plantada en el andamio más alto', () => {
  let arriba = 0, n = 0; for (let s = 1; s <= 12; s++) { const g = nueva(s), c = g.castillo.tramos.find((c) => c.dato.cierre && !c.id.startsWith('arena') && !(c.dato.paisaje && c.dato.exterior) && c.paso > 5); if (!c) continue; g.tramo = c.i; g.jugador.pos = { ...g.lev.rutas[c.i][0][0].p }; g.enemigos.length = 0; g.director.montar(g, c.i, 3); g.director.oleada(g, c.i, 12, 3, 3); g.entrando = null; n++; const top = g.lev.puestos[c.i].filter((p) => p.acto === 3); if (g.rivales[0] && top.some((p) => Math.hypot(p.p.x - g.rivales[0].pos.x, p.p.y - g.rivales[0].pos.y, p.p.z - g.rivales[0].pos.z) < 1)) arriba++; }
  assert.ok(n > 8 && arriba === n, `${arriba} de ${n}`);
});
