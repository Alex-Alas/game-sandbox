// Lo que se ve, choca: la entrada tapiada, los muros que no se cruzan a ninguna velocidad, el cuerpo de adornos y muebles, y lo que rebota.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Azar } from '../src/sim/azar.ts'; import { aConector, brotar, generar, infinito, levantar, podar, suelto } from '../src/sim/castillo.ts'; import { cabe, segmentoSolido } from '../src/sim/colision.ts';
import { quieto } from '../src/sim/jugador.ts'; import { LIENZOS } from '../src/sim/lienzos.ts'; import { DT, Partida } from '../src/sim/partida.ts'; import { INICIOS, TODOS } from '../src/sim/tramos.ts'; import { largo, mas, por, resta, v3 } from '../src/sim/vec.ts';

const RUMBO = [v3(0, 0, 1), v3(1), v3(0, 0, -1), v3(-1)];
/** ¿Se ve el vacío desde adentro de la entrada, mirando para atrás? */
const abierta = (L, c) => { const k = aConector(c, c.dato.entradas[0]), f = RUMBO[k.q], r = v3(f.z, 0, -f.x); for (const x of [-2.8, -1.4, 0, 1.4, 2.8]) for (const y of [0.3, 1.5, 3, 5.2]) if (!L.mundo.rayo(mas(mas(mas(k.p, f, 2.5), r, x), v3(0, 1), y), por(f, -1), 3)) return true; return false; };
test('la primera sala no tiene por dónde caerse para atrás, con cualquier semilla', () => { for (let s = 1; s <= 60; s++) { const k = generar(s); assert.ok(!abierta(levantar({ ...k, tramos: [k.tramos[0]] }), k.tramos[0]), `semilla ${s}`); } });
test('empezar corriendo para atrás, con impulso, salto y slide, no saca a nadie', () => {
  for (const id of INICIOS) for (const mx of [-1, 0, 1]) { const g = new Partida({ semilla: 1, clase: 'cazador', castillo: suelto(id), conEnemigos: false }); g.conReloj = false; const y = g.jugador.pos.y;
    for (let i = 0; i < 8 / DT; i++) { g.jugador.aguante = 3; g.tick({ ...quieto(), mz: -1, mx, yaw: 0, impulso: i % 50 < 3, salto: i % 90 < 6, slide: i % 200 > 150 }); assert.ok(g.jugador.pos.z > 0.9, `${id}: z=${g.jugador.pos.z}`); } assert.equal(g.caidas, 0, id); assert.ok(g.jugador.pos.y > y - 5); }
});
test('en el castillo sin fin, lo que se suelta deja una reja y no un agujero', () => { for (const s of [3, 8]) { const k = infinito(s), L = levantar(k); for (let v = 0; v < 3; v++) { const d = k.pasos.length; for (const c of brotar(k)) assert.ok(c); void d; } const L2 = levantar(k); podar(k, L2, 5); const c = k.tramos.filter(Boolean).reduce((a, b) => (b.paso < a.paso ? b : a)); if (c.dato.huecos.length) assert.ok(!abierta(L2, c), `semilla ${s}: ${c.id}`); assert.equal(L2.puertas.filter((p) => p.atras && p.solido.on).length, 1); assert.ok(L.puertas.every((p) => !p.solido.on)); } });

for (let k = 0; k < 4; k++) test(`a toda velocidad y en cualquier rumbo, nadie cruza un muro (${k + 1}/4)`, () => {
  const C = ['cazador', 'artillera', 'pendulo', 'hilandera', 'veladora'], mal = [];
  for (const [i, id] of TODOS.entries()) { if (i % 4 !== k) continue; const az = new Azar(i * 91 + 3), g = new Partida({ semilla: 1, clase: C[i % 5], castillo: suelto(id), conEnemigos: false, lienzo: LIENZOS[(i * 3) % 11] }), j = g.jugador, r = g.lev.rutas[0][0]; g.conReloj = false; let e = quieto(), t = 0;
    for (let q = 0; q < 1400; q++) {
      if (q % 350 === 0 && !g.rescate) { const h = r[az.entero(r.length)].p; j.pos = v3(h.x, h.y + 0.1, h.z); j.lanzar(v3()); }
      if (t-- <= 0) { t = 10 + az.entero(50); j.aguante = j.cargas; e = { ...quieto(), mz: az.sig() < 0.85 ? 1 : -1, mx: az.entero(3) - 1, yaw: az.sig() * 6.28, pitch: (az.sig() - 0.3) * 1.2, salto: az.sig() < 0.5, slide: az.sig() < 0.25, impulso: az.sig() < 0.5, especial: az.sig() < 0.35, patada: az.sig() < 0.2 }; }
      const a = { ...j.centro }, antes = !!g.rescate; g.tick(e); e.impulso = e.salto = false; const ev = g.vaciar().map((s) => s.t); if (antes || g.rescate || ev.includes('trueque')) continue; const d = resta(j.centro, a), l = largo(d); if (l < 1e-3) continue;
      const h = g.mundo.rayo(a, por(d, 1 / l), l); if (h && !h.s.movil && h.s.mat !== 'fragil' && Math.min(h.s.h.x, h.s.h.y, h.s.h.z) > 0.2 && segmentoSolido(j.centro, j.centro, h.s).d < 0.1 && Math.max(h.s.h.x, h.s.h.y, h.s.h.z) > 1.5) mal.push(`${id} ${h.s.mat} ${JSON.stringify(a)}`);
    } } assert.deepEqual(mal, []);
});
test('la prensa que está contra un muro empuja para el lado libre', () => {
  for (const id of ['cuba', 'fundicion', 'martillos', 'chimenea']) { const g = new Partida({ semilla: 1, clase: 'pendulo', castillo: suelto(id), conEnemigos: false }), j = g.jugador, v = g.castillo.tramos[0].vols[0]; g.conReloj = false;
    for (const p of g.lev.porTramo[0].filter((q) => q.t === 'prensa')) for (const [x, z] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (let i = 0; i < 4 / DT; i++) { if (i % 40 === 0) { j.pos = v3(p.c.x + x * p.h.x * 0.7, p.c.y - p.h.y + 0.05, p.c.z + z * p.h.z * 0.7); j.lanzar(v3()); j.vida = 100; } g.tick(quieto()); if (g.rescate) break; p.solido.on = false; const entra = cabe(g.mundo, mas(j.pos, v3(0, 1), 0.05), 0.25, 1.5); p.solido.on = true; assert.ok(j.pos.x > v.min.x && j.pos.x < v.max.x && j.pos.z > v.min.z && j.pos.z < v.max.z && entra, `${id}: ${JSON.stringify(j.pos)}`); } }
});

const GRANDES = ['arbol', 'farol', 'hongo', 'cristal', 'canon', 'faro'], alto = { hongo: (a) => a.e.y * 0.75, canon: () => 0.3 };
test('árboles, hongos, cristales, faroles, cañones y faro tienen cuerpo', () => { let n = 0; for (const id of TODOS) { const L = levantar(suelto(id)); for (const { a } of L.adornos) { if (!GRANDES.includes(a.t) || a.d === 'muro') continue; n++; const o = v3(a.p.x - 4, a.p.y + (alto[a.t]?.(a) ?? 1), a.p.z), hay = L.mundo.solidos.some((s) => s.mat === 'bulto' && segmentoSolido(o, mas(o, v3(1), 4), s).d < 0.05); assert.ok(hay, `${id}: ${a.t}`); } } assert.ok(n > 60, String(n)); });
test('ningún cuerpo nuevo tapa el camino, un puesto ni un disco', () => { const mal = []; for (const id of TODOS) { const L = levantar(suelto(id)), B = L.mundo.solidos.filter((s) => s.mat === 'bulto'), v = (que, p) => { const a = v3(p.x, p.y + 0.46, p.z), b = v3(p.x, p.y + 1.4, p.z); if (B.some((s) => segmentoSolido(a, b, s).d < 0.4)) mal.push(`${id} ${que} ${JSON.stringify(p)}`); };
  for (const r of L.rutas[0]) for (const h of r) v('hito', h.p); for (const p of L.puestos[0]) if (p.k !== 'aire') v('puesto', p.p); for (const d of L.discos) v('disco', mas(d.p, v3(0, -1), 0.9)); } assert.deepEqual(mal, []); });
test('los muebles son los mismos para los dos: salen de la semilla del castillo', () => { const f = (s) => JSON.stringify(levantar(generar(s)).muebles); assert.equal(f(5), f(5)); assert.notEqual(f(5), f(6)); });
test('nadie queda atrapado entre un mueble o un adorno y la pared', () => {
  const mal = []; for (const id of TODOS) { const g = new Partida({ semilla: 1, clase: 'pendulo', castillo: suelto(id), conEnemigos: false }), j = g.jugador; g.conReloj = false; let n = 0;
    for (const s of g.mundo.solidos) { if (s.mat !== 'bulto' || n > 14) continue; for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283, p = v3(s.c.x + Math.sin(a) * (s.h.x + 0.5), s.min.y + 0.1, s.c.z + Math.cos(a) * (s.h.z + 0.5)), h = g.mundo.rayo(mas(p, v3(0, 1), 0.5), v3(0, -1), 1.5); if (!h || h.n.y < 0.9 || !cabe(g.mundo, mas(h.p, v3(0, 1), 0.06), 0.4, 1.8)) continue; n++;
      let sale = false; for (let r = 0; r < 8 && !sale; r++) { j.pos = mas(h.p, v3(0, 1), 0.06); j.lanzar(v3()); g.rescate = null; const o = { ...j.pos }; for (let i = 0; i < 110 && !sale; i++) { g.tick({ ...quieto(), mz: 1, yaw: (r / 8) * 6.283, salto: i % 40 < 4 }); g.vaciar(); if (Math.hypot(j.pos.x - o.x, j.pos.z - o.z) > 1.6) sale = true; } } if (!sale) mal.push(`${id} ${JSON.stringify(h.p)}`); } } } assert.deepEqual(mal, []);
});
test('caer sobre un hongo o un toldo manda para arriba, cada vez igual', () => {
  for (const [id, forma] of [['islas', 'hongo'], ['caverna', 'hongo'], ['mercado', 'toldo']]) for (const p of levantar(suelto(id)).porTramo[0].filter((q) => q.t === 'tambor' && q.forma === forma)) { const g = new Partida({ semilla: 1, clase: 'pendulo', castillo: suelto(id), conEnemigos: false }), j = g.jugador; g.conReloj = false; j.pos = v3(p.c.x, p.c.y + 1.5, p.c.z); let top = 0, n = 0; for (let i = 0; i < 2 / DT; i++) { g.tick(quieto()); n += g.vaciar().filter((s) => s.t === 'tambor').length; if (n) top = Math.max(top, j.pos.y - p.c.y); } assert.ok(n >= 1, `${id}: no rebotó`); assert.ok(top > 2.5 && top < 7, `${id} ${forma}: subió ${top}`); }
});
