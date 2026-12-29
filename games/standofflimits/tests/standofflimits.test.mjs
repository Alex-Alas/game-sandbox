import test from 'node:test';
import assert from 'node:assert/strict';
import { PRETEXTOS, MODOS, INTERRUPCIONES, RUMORES, FAMOSOS, CUENTEROS } from '../src/datos.js';
import { crea, paso, juega, REGLA } from '../src/sim.js';
import { cobertura } from '../src/cobertura.js';
import { existsSync } from 'node:fs';
import { creaRaton } from '../src/juego/raton.js';
import { holgura } from '../src/juego/camara.js';
import { ARENAS } from '../src/arenas.js';
import MED from '../src/integracion.js';

test('cobertura de mundo: al menos 95 %', () => { const c = cobertura(); assert.ok(c.parte >= 0.95, c.faltan.join('\n')); });
test('integración medida: 95 % global y 90 % por elemento y por modo', () => {
  assert.ok(MED.resumen.total >= 0.95);
  for (const t of ['pretexto', 'famoso', 'interrupcion', 'rumor']) { const r = MED.resumen[t]; for (const [k, v] of [...Object.entries(r.porElemento), ...Object.entries(r.porModo)]) assert.ok(v >= 0.9, `${t} ${k}: ${v}`); }
});
test('la medición cubre el inventario de hoy', () => { assert.deepEqual(Object.keys(MED.pretextos), PRETEXTOS.map(p => p.id)); assert.deepEqual(MED.modos, MODOS.map(m => m.id)); assert.deepEqual(Object.keys(MED.famosos), FAMOSOS.map(f => f.id)); assert.deepEqual(Object.keys(MED.interrupciones), INTERRUPCIONES.map(i => i.id)); assert.deepEqual(Object.keys(MED.rumores), RUMORES.map(r => r.id)); });
test('misma semilla, misma partida', () => { for (const m of MODOS) { const f = () => { const s = juega({ modo: m.id, semilla: 77, bandos: [[['trio'], ['gallina']], [['eco'], ['confeti']]] }); return JSON.stringify([s.fin, s.js.map(j => [j.x, j.z, j.hp])]); }; assert.equal(f(), f(), m.id); } });
test('cada modo termina y no rompe números, cargado hasta el tope', () => { for (const m of MODOS) for (let k = 0; k < 6; k++) { const l = (n) => PRETEXTOS.filter((_, i) => i % 8 === (n + k) % 8).map(p => p.id), s = juega({ modo: m.id, semilla: 300 + k, cruza: !!(k & 1), bandos: [[l(0), l(1)], [l(2), l(3)]], interrumpe: INTERRUPCIONES[k * 2].id }); assert.ok(s.t <= REGLA[m.id].seg * 1.55); for (const j of s.js) for (const v of [j.x, j.y, j.z, j.hp]) assert.ok(Number.isFinite(v), m.id); } });
test('el eco no se multiplica sin fin', () => { const s = crea({ modo: 'duelo', semilla: 5, bandos: [[['eco', 'descaro', 'labia', 'nervioso'], ['eco', 'labia']], [['eco', 'descaro', 'labia', 'nervioso'], ['eco', 'labia']]] }); let max = 0; while (!s.fin) { paso(s); max = Math.max(max, s.ps.length); } assert.ok(max < 200, `${max} balas`); });
test('nadie muere mientras Don Nadie habla', () => { for (let k = 0; k < 12; k++) { const s = crea({ modo: 'duelo', semilla: 40 + k, interrumpe: 'corran' }); while (!s.fin) { const antes = !!s.inter; paso(s); if (antes && s.inter) assert.ok(!s.ev.some(e => e.k === 'cae' && e.tipo !== 'vacio')); } } });
test('de dos a seis personas', () => { for (const m of MODOS) for (const n of [1, 3]) { const b = Array.from({ length: n }, () => []); assert.ok(juega({ modo: m.id, semilla: 9, bandos: [b, b] }).fin); } });
test('cada pretexto tiene dibujo y cada cuentero, casa', () => { for (const [d, l] of [['pretextos', PRETEXTOS.flatMap(p => [p.id, p.id + '-s'])], ['lugares', MODOS.map(m => m.id)]]) for (const id of l) assert.ok(existsSync(new URL(`../../../public/standofflimits/${d}/${id}.webp`, import.meta.url)), id); for (const c of CUENTEROS) assert.ok(MODOS.some(m => m.id === c.casa)); });

test('ratón: un dato falso no mueve la mira y un giro rápido entra entero', () => {
  const suma = (l, dt = 8) => { const r = creaRaton(); let x = 0; l.forEach((v, i) => { x += r.mueve(v, 0, i * dt)[0]; }); return x; };
  assert.equal(suma([10, 12, -640, 11, 10]), 43); assert.equal(suma([10, 640, -640, 10]), 20); assert.equal(suma([700, 5]), 5);
  for (const dt of [1, 8, 33, 120]) assert.equal(suma([20, 60, 300, 700, 500, 90], dt), 1670); assert.equal(suma([300, 400, 350, -380, -420, -300, 20]), -30);
});
test('cámara: al girar parejo en cualquier lugar no pega saltos', () => {
  for (const [id, A] of Object.entries(ARENAS)) { const cj = A.cajas; if (!cj?.length) continue; for (const [x, z] of A.sale) { let ant = null; for (let i = 0; i <= 480; i++) { const y = i * Math.PI / 240, d = holgura(cj, null, (w) => ({ x: x + Math.cos(w) * 0.8, y: 2.3, z: z - Math.sin(w) * 0.8 }), y, 0.12, 6.4); if (ant !== null) assert.ok(Math.abs(d - ant) < 0.75, `${id} ${x},${z}: ${(d - ant).toFixed(2)}`); ant = d; } } }
});
