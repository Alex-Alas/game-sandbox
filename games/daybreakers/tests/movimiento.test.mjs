import test from 'node:test';
import assert from 'node:assert/strict';
import { Obra } from '../src/sim/obra.ts';
import { suelto, levantar } from '../src/sim/castillo.ts';
import { Mundo, mover } from '../src/sim/colision.ts';
import { quieto } from '../src/sim/jugador.ts';
import { N } from '../src/sim/numeros.ts';
import { DT, Partida } from '../src/sim/partida.ts';
import { largoH, v3, dist } from '../src/sim/vec.ts';

/** Un salón de prueba de 40 × 30 × 120 m construido con las mismas piezas que el castillo. */
function salon(armar = () => {}, clase = 'pendulo') {
  const k = suelto('raiz'), c = k.tramos[0], o = new Obra('prueba', 'sala');
  o.cascaron(40, -1, 30, 120, []).ruta([0, 0, 4], [0, 0, 116]); armar(o); o.salida(0, 0, 120);
  c.dato = o.d; c.id = 'prueba'; const g = new Partida({ semilla: 1, clase, castillo: k, conEnemigos: false }); g.conReloj = false; g.jugador.pos = v3(0, 0.05, 10); g.jugador.vel = v3(); return g;
}
const anda = (g, s, f = {}) => { for (let i = 0; i < Math.round(s / DT); i++) g.tick({ ...quieto(), ...(typeof f === 'function' ? f(g, i) : f) }); return g.jugador; };

test('a la velocidad máxima no se atraviesa ninguna pared, en ningún ángulo', () => {
  const g = salon(), m = g.mundo, x = 20;
  for (let i = 0; i < 240; i++) {
    const a = (i / 240) * Math.PI * 2, v = N.aire.topeTotal, c = { pos: v3(0, 8, 60), vel: v3(Math.sin(a) * v, Math.sin(i) * 20, Math.cos(a) * v), radio: N.cuerpo.radio, alto: N.cuerpo.alto };
    for (let t = 0; t < 360; t++) { c.vel.x = Math.sin(a) * v; c.vel.z = Math.cos(a) * v; mover(m, c, DT, []); assert.ok(Math.abs(c.pos.x) < x && c.pos.z > -1 && c.pos.z < 121 && c.pos.y > -0.1 && c.pos.y < 30, `ángulo ${i}: ${JSON.stringify(c.pos)}`); }
  }
});
test('tampoco con un paso de 1/30 s y el doble de velocidad', () => {
  const g = salon((o) => { o.caja(0, 0, 60, 40, 30, 0.3); });
  for (let i = 0; i < 30; i++) { const c = { pos: v3(i - 15, 3, 40), vel: v3(0, 0, 116), radio: N.cuerpo.radio, alto: N.cuerpo.alto }; for (let t = 0; t < 40; t++) { c.vel.z = 116; mover(g.mundo, c, 1 / 30, []); } assert.ok(c.pos.z < 60, `cruzó en x=${i - 15}`); }
});
test('corre a la velocidad del archivo de números y frena al soltar', () => {
  const g = salon(); let j = anda(g, 2, { mz: 1 }); assert.ok(Math.abs(largoH(j.vel) - N.suelo.velocidad) < 0.3, String(largoH(j.vel))); j = anda(g, 1); assert.ok(largoH(j.vel) < 0.1);
});
test('sube y baja rampas pegado al piso, sin perder velocidad', () => {
  const g = salon((o) => { o.rampa(0, 0, 20, 0, 6, 34, 10); o.caja(0, 0, 44, 10, 6, 20); }); let aire = 0; anda(g, 3, (q) => { if (q.t > 0.5 && !q.jugador.enSuelo) aire++; return { mz: 1 }; });
  assert.ok(g.jugador.pos.y > 5.9, `y=${g.jugador.pos.y}`); assert.ok(aire < 12, `${aire} pasos en el aire`);
});
test('salto con tiempo de gracia al caer de un borde y con pulsación adelantada', () => {
  const g = salon((o) => { o.caja(0, 0, 14, 8, 5, 12); }); g.jugador.pos = v3(0, 5.05, 14); let cae = -1, salto = false; anda(g, 2, (q) => { const j = q.jugador; if (cae < 0 && q.t > 0.3 && !j.enSuelo) cae = q.t; const e = { mz: 1, salto: cae > 0 && q.t - cae > N.salto.coyote * 0.6 && !salto }; if (e.salto) salto = true; return e; });
  assert.ok(g.vaciar().some((s) => s.t === 'salto'), 'no hubo salto de gracia');
  const b = salon(); b.jugador.pos = v3(0, 3, 10); let ya = false; anda(b, 1, (q) => { const e = { salto: !ya && q.jugador.vel.y < 0 && q.jugador.pos.y < 0.7 && q.jugador.pos.y > 0.2 }; if (e.salto) ya = true; return e; }); assert.ok(b.vaciar().some((s) => s.t === 'salto' || s.t === 'salto-aire'));
});
test('el salto conserva el impulso de un deslizamiento', () => {
  const g = salon(); anda(g, 1, { mz: 1 }); anda(g, 0.15, { mz: 1, slide: true }); const antes = largoH(g.jugador.vel); assert.ok(antes > N.suelo.velocidad + 2); anda(g, 0.3, { mz: 1, slide: true, salto: true }); assert.ok(largoH(g.jugador.vel) > antes - 1.2, `${antes} -> ${largoH(g.jugador.vel)}`);
});
test('corre por la pared y salta de ella hacia afuera', () => {
  const g = salon(); g.jugador.pos = v3(18.6, 0.05, 20); let sobre = 0, sale = null; const yaw = 0.35;
  anda(g, 2.2, (q, i) => { const j = q.jugador; if (j.pared) sobre++; const e = { mz: 1, yaw, salto: i === 1 || (sobre > 60 && !sale) }; if (sobre > 60 && !sale) sale = { x: j.pos.x }; return e; });
  assert.ok(sobre > 60, `solo ${sobre} pasos en la pared`); const s = g.vaciar().map((q) => q.t); assert.ok(s.includes('pared') && s.includes('salto-pared'), s.join());
});
test('tres cargas de aguante: tres impulsos seguidos y el cuarto espera', () => {
  const g = salon(); let on = 0; anda(g, 1.6, (q, i) => ({ mz: 1, impulso: i % 40 < 3 })); on = g.vaciar().filter((s) => s.t === 'impulso' && s.d).length; assert.ok(on >= 3 && on <= 5, String(on));
});
test('el gancho es un péndulo: ni se estira ni inventa energía sin motor', () => {
  const g = salon((o) => { o.ancla([0, 24, 40]); }, 'cazador'); const j = g.jugador; j.pos = v3(0, 14, 24); const e = { especial: true, yaw: 0, pitch: Math.atan2(24 - 15.6, 16) }; let max = 0, z = 0; anda(g, 2.2, (q) => { const c = q.clase; if (c.gancho) max = Math.max(max, dist(c.gancho.p, j.centro) - c.gancho.l); z = Math.max(z, j.pos.z); return e; });
  assert.ok(g.vaciar().some((s) => s.t === 'gancho')); assert.ok(max < 0.6, `cuerda estirada ${max}`); assert.ok(z > 38, `no cruzó: z=${z}`); assert.ok(largoH(j.vel) <= N.gancho.topeVel + 1);
});
test('mismo resultado a 30, 60 y 144 cuadros por segundo', () => {
  const corre = (fps) => { const g = new Partida({ semilla: 9, clase: 'cazador' }); let ac = 0, n = 0; for (let f = 0; n < 1200; f++) { ac += 1 / fps; while (ac >= DT - 1e-9 && n < 1200) { ac -= DT; const t = n * DT; g.tick({ ...quieto(), mz: 1, mx: Math.sin(t) > 0.6 ? 1 : 0, yaw: Math.sin(t * 0.7) * 0.5, salto: n % 70 < 4, fuego: n % 50 < 20, impulso: n % 200 < 3 }); n++; } } return JSON.stringify([g.jugador.pos, g.jugador.vel, g.jugador.vida, g.enemigos.map((e) => e.pos), g.reloj]); };
  const a = corre(60); assert.equal(corre(30), a); assert.equal(corre(144), a);
});
test('la simulación no depende de Three.js ni del navegador', async () => {
  const { readdirSync, readFileSync } = await import('node:fs'), d = new URL('../src/sim/', import.meta.url); for (const f of readdirSync(d, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.ts'))) assert.doesNotMatch(readFileSync(new URL(f, d), 'utf8'), /from 'three|document\.|window\.|Math\.random/, f);
  assert.ok(levantar(suelto('raiz')).mundo instanceof Mundo);
});
