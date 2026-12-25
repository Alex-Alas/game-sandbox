import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { DUPLAS, MOTES, mote, ponerDupla, ponerMote } from '../src/sim/motes.ts'; import { Partida } from '../src/sim/partida.ts'; import { apodar, leer, nuevo } from '../src/progreso.ts'; import { APODO } from '../src/sim/apodos.ts'; import { HERRAMIENTAS } from '../src/historia.ts'; import { ATLAS } from '../src/ui/atlas.ts'; import { CAPOS, NOMBRE_EVENTO } from '../src/sim/raros.ts';
const g = () => new Partida({ semilla: 4, clase: 'cazador' });
test('cada mote tiene nombre propio, sin artículo ni repetido, y su retrato', () => {
  const n = MOTES.map((m) => m.nombre), otros = new Set([...Object.values(APODO), ...HERRAMIENTAS.map((h) => h.nombre), ...Object.values(CAPOS), ...Object.values(NOMBRE_EVENTO)]); assert.equal(new Set(n).size, n.length); assert.equal(new Set(MOTES.map((m) => m.id)).size, n.length);
  for (const m of MOTES) { assert.ok(!/^(THE|A|AN) /.test(m.nombre), m.nombre); assert.ok(!otros.has(m.nombre), `${m.nombre} ya es otra cosa`); assert.ok(m.texto.length < 80 && m.texto.endsWith('.')); assert.ok(ATLAS.includes(m.icono), `${m.nombre}: sin retrato ${m.icono}`); }
});
test('el mote sale de lo que se hizo, y siempre hay uno', () => {
  const a = g(); a.t = 300; a.paso = 6; assert.equal(ponerMote(a).id, 'paseo'); for (let i = 0; i < 40; i++) a.ev('patea'); assert.equal(ponerMote(a).id, 'pie'); a.ev('gato', { q: 'maulla' }); assert.equal(ponerMote(a).id, 'pie');
  const b = g(); b.t = 300; b.paso = 6; b.ev('gato', { q: 'ronronea' }); assert.equal(ponerMote(b).id, 'gatuno'); const c = g(); c.t = 300; c.paso = 6; c.ev('gato', { q: 'ronronea', eco: true }); assert.equal(ponerMote(c).id, 'paseo', 'lo del compañero no cuenta');
  const d = g(); d.t = 200; d.paso = 6; d.ev('muerte', { tipo: 'corte', elite: 4 }); assert.equal(ponerMote(d).id, 'estirado'); const e = g(); e.t = 40; assert.equal(ponerMote(e).id, 'madruga'); const f = g(); f.t = 900; f.fin = 'gano'; f.reloj = 200; assert.equal(ponerMote(f).id, 'nightcap'); f.reloj = 20; assert.equal(ponerMote(f).id, 'minuto');
});
test('los motes se guardan una vez y un guardado raro no inventa ninguno', () => { const p = nuevo(); assert.ok(apodar(p, 'pie')); assert.ok(!apodar(p, 'pie')); assert.deepEqual(leer(JSON.stringify({ ...p, motes: ['pie', 'pie', 'nada', 7, '<b>'] })).motes, ['pie']); assert.deepEqual(leer('{"v":1}').motes, []); assert.equal(mote('nada'), undefined); });
test('los dos leen el mismo nombre de dupla, y todos los nombres se pueden ganar', () => {
  const vistos = new Set(); for (let a = 0; a <= 160; a += 4) for (let b = 0; b <= 160; b += 4) for (const f of [0, 0.05, 0.3, 0.7]) for (const w of [false, true]) { const duos = Math.floor((a + b) * f), x = ponerDupla({ mias: a, suyas: b, duos }, w); assert.equal(x, ponerDupla({ mias: b, suyas: a, duos }, w)); vistos.add(x.nombre); }
  assert.equal(vistos.size, DUPLAS.length); const otros = new Set([...MOTES.map((m) => m.nombre), ...Object.values(APODO), ...HERRAMIENTAS.map((h) => h.nombre), ...Object.values(CAPOS), ...Object.values(NOMBRE_EVENTO)]); for (const d of DUPLAS) { assert.ok(!/\b(THE|A|AN)\b/.test(d.nombre), d.nombre); assert.ok(!otros.has(d.nombre), `${d.nombre} ya es otra cosa`); assert.ok(d.texto.length < 60 && d.texto.endsWith('.')); }
});
