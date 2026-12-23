import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { N } from '../src/sim/numeros.ts';
import { Partida } from '../src/sim/partida.ts';
import { suelto } from '../src/sim/castillo.ts';
import { dist, mas, v3 } from '../src/sim/vec.ts';

const nada = (yaw = 0, pitch = 0) => ({ yaw, pitch, mx: 0, mz: 0, fuego: false, alt: false, especial: false, salto: false, agacha: false, impulso: false, patada: false, final: false });
const sala = (clase = 'veladora') => { const g = new Partida({ semilla: 1, clase, castillo: suelto('arenaFragua'), conEnemigos: false }); g.conReloj = false; g.ofrecer = () => {}; for (let i = 0; i < 60; i++) g.tick(nada(), 1 / 120); return g; };
const pasa = (g, s, e = nada()) => { for (let i = 0; i < s * 120; i++) g.tick(e, 1 / 120); };
const triangulo = (g, r = 7) => { const p = g.jugador.pos; g.clase.velas = [[0, r], [r, -r], [-r, -r]].map(([x, z], i) => ({ id: 50 + i, p: v3(p.x + x, p.y, p.z + z), n: v3(0, 1, 0), t: 0 })); };

test('con tres velas el círculo se cierra y apaga lo que queda adentro', () => {
  const g = sala(), p = g.jugador.pos; triangulo(g); assert.ok(g.clase.cerrado && g.clase.adentro(g.jugador.centro)); assert.ok(!g.clase.adentro(v3(p.x + 40, p.y, p.z)));
  const e = g.nacer('coro', mas(p, v3(0, 0, 1), 3)); e.estado = 'sigue'; const antes = e.vida; pasa(g, 1.2); assert.ok(e.vida < antes); g.clase.velas.pop(); assert.ok(!g.clase.cerrado);
});
test('las velas se gastan solas', () => { const g = sala(); triangulo(g); pasa(g, N.vela.dura + 0.5); assert.equal(g.clase.velas.length, 0); });
test('el trueque te lleva a la vela y deja la vela donde estabas', () => {
  const g = sala(), j = g.jugador, de = { ...j.pos }; const u = v3(Math.sin(j.yaw), 0, Math.cos(j.yaw)), p = mas(de, u, 8); g.clase.velas = [{ id: 9, p, n: v3(0, 1, 0), t: 0 }];
  j.pulso.especial = true; g.tick({ ...nada(0, -0.12), especial: true }, 1 / 120); assert.ok(dist(j.pos, p) < 1.5, `quedó a ${dist(j.pos, p)}`); assert.ok(dist(g.clase.velas[0].p, de) < 0.5);
});
test('el Desvelado no avanza mientras lo mirás y sí cuando mirás a otro lado', () => {
  for (const mira of [true, false]) { const g = sala('cazador'), j = g.jugador, e = g.nacer('desvelado', mas(j.pos, v3(Math.sin(j.yaw), 0, Math.cos(j.yaw)), 12)); e.estado = 'sigue'; const antes = dist(e.pos, j.pos); pasa(g, 1, nada(mira ? 0 : Math.PI)); const anduvo = antes - dist(e.pos, j.pos); if (mira) assert.ok(anduvo < 0.6, `se movió ${anduvo}`); else assert.ok(anduvo > 3, `solo ${anduvo}`); }
});
test('el Coro canta sus anillos y la Nodriza nunca pasa de sus crías', () => {
  const g = sala('cazador'), j = g.jugador, c = g.nacer('coro', mas(j.pos, v3(1), 7)); c.estado = 'sigue'; let vio = 0; for (let i = 0; i < 600; i++) { j.vida = 100; g.tick(nada(), 1 / 120); vio = Math.max(vio, g.ondas.length); } assert.ok(vio >= 1);
  const h = sala('cazador'), n = h.nacer('nodriza', mas(h.jugador.pos, v3(1), 14)); n.estado = 'sigue'; let max = 0; for (let i = 0; i < 25 * 120; i++) { h.jugador.vida = 100; h.tick(nada(), 1 / 120); max = Math.max(max, h.enemigos.filter((o) => o.k === 'desvelado' && o.vida > 0).length); } assert.ok(max >= 1 && max <= N.nodriza.crias, `${max}`);
});
test('cada habilidad de cada clase tiene nombre en el menú', () => { const lee = (f) => readFileSync(new URL(`../src/ui/${f}.ts`, import.meta.url), 'utf8'), hab = lee('menus').match(/const HAB[^=]*= \{([^}]*)\}/)[1], tabla = lee('hud').match(/export const HABILIDADES[\s\S]*?\n\};/)[0]; const ids = [...tabla.matchAll(/\['([a-z-]+)', '/g)].map((m) => m[1]); assert.ok(ids.length >= 25); for (const k of ids) assert.match(hab, new RegExp(`(^|[ ,])'?${k}'?: '`), k); });
test('la misa no se recarga con lo que ella misma apaga', () => { const g = sala(); g.estilo.sumar(g, 'misa', 400); g.estilo.sumar(g, 'combo-impulso-misa', 400); assert.equal(g.estilo.carga, 0); g.estilo.sumar(g, 'polilla', 400); assert.ok(g.estilo.carga > 0); });
