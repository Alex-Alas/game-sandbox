// La Artillera no patea: lo que hacía el pie lo hace lo que lleva en la zurda. Y el parry de la escopeta deja algo a cambio.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Azar } from '../src/sim/azar.ts'; import { suelto } from '../src/sim/castillo.ts'; import { quieto } from '../src/sim/jugador.ts'; import { Mejoras } from '../src/sim/mejoras.ts'; import { N } from '../src/sim/numeros.ts'; import { DT, Partida } from '../src/sim/partida.ts'; import { largo, v3 } from '../src/sim/vec.ts'; import { habilidades } from '../src/ui/hud.ts'; import { Lecciones } from '../src/ui/lecciones.ts';
const sala = (kit, k, d = 2.6, id = 'raiz') => { const g = new Partida({ semilla: 1, clase: 'artillera', kit: [kit, 0], castillo: suelto(id), conEnemigos: false }); g.conReloj = false; for (let i = 0; i < 60; i++) g.tick(quieto()); const p = g.jugador.pos, e = k && g.nacer(k, v3(p.x, p.y, p.z + d)); if (e) e.estado = 'sigue'; g.vaciar(); return { g, e, j: g.jugador }; };
const anda = (g, s, f = {}) => { const ev = []; for (let i = 0; i < Math.round(s / DT); i++) { if (g.oferta) g.elegir(0); g.tick({ ...quieto(), ...(typeof f === 'function' ? f(i) : f) }); ev.push(...g.vaciar()); } return ev; };
const hay = (ev, t) => ev.some((s) => s.t === t), tira = (i) => ({ alt: i < 3 });
/** Espera a que el golpe esté por salir y recién ahí tira. */
const justo = (g, e, desde, s = 2) => { let dio = false; return anda(g, s, () => { const ya = !dio && (desde === 'golpe' ? e.estado === 'golpe' : e.estado === 'prepara' && e.aviso > desde); if (ya) dio = true; return { alt: ya }; }); };

test('no patea, ni con el botón, ni en el HUD, ni en las lecciones, ni en las mejoras', () => {
  const { g, e } = sala(0, 'tirador'), ev = anda(g, 2, (i) => ({ patada: i % 160 < 120 })); for (const t of ['patea', 'patada', 'carga-pie', 'voladora']) assert.ok(!hay(ev, t), t); assert.equal(e.vuela, 0); assert.ok(!habilidades('artillera').some(([i]) => i === 'patada')); assert.ok(habilidades('cazador').some(([i]) => i === 'patada'));
  const vistas = [], el = { hidden: true, innerHTML: '', classList: { add() {}, remove() {} } }, l = new Lecciones(el, [], (x) => { vistas.push(x.icono); return ''; }); l.empezar(g); g.paso = 2; for (let i = 0; i < 900; i++) l.actualizar(g, 0.1); assert.ok(vistas.length && !vistas.includes('patada'), vistas.join());
  for (const [c, si] of [['artillera', false], ['cazador', true]]) { const m = new Mejoras(c), az = new Azar(4), ids = new Set(); for (let i = 0; i < 400; i++) for (const o of m.ofrecer(az, 'nivel').ops) ids.add(o.id); assert.equal(ids.has('puntera'), si, c); assert.equal(ids.has('contrafuego'), !si); }
});
test('lo de la zurda remata a los de rodillas, con el mismo premio', () => { for (const kit of [0, 1, 2]) { const { g, e } = sala(kit, 'tirador'); g.conReloj = true; g.reloj = 50; g.golpear(e, e.vidaMax * 1.5, 'corte', v3(0, 0, 1)); assert.ok(e.rendido > 0, `${kit} ${e.vida}`); const r = g.reloj, ev = anda(g, 0.9, (i) => ({ alt: i % 40 < 3 })); assert.ok(hay(ev, 'ejecuta') && hay(ev, 'muerte'), `${kit}: ${ev.map((s) => s.t).join()}`); assert.ok(g.reloj > r - 0.5); } });
test('lo de la zurda abre el portón', () => { for (const kit of [0, 1, 2]) { const { g, e } = sala(kit, 'guardian', 3); e.yaw = Math.PI; assert.ok(e.cubre(g.jugador.pos)); const ev = anda(g, 0.6, (i) => ({ alt: i % 40 < 3 })); assert.ok(e.estado === 'aturdido' && e.firme > 0, `${kit}: ${e.estado} ${ev.map((s) => s.t).join()}`); } });
test('lo de la zurda corta un golpe a punto de salir', () => { for (const kit of [0, 2]) { const { g, e, j } = sala(kit, 'enjambre'), ev = justo(g, e, 0.7); assert.ok(hay(ev, 'parry'), String(kit)); assert.equal(j.vida, 100); } const { g, e } = sala(1, 'enjambre', 5); anda(g, 0.4, tira); assert.ok(g.clase.cohetes.some((c) => c.en === e)); const ev = justo(g, e, 0.7, 3); assert.ok(hay(ev, 'parry'), 'pegote'); });

test('el parry de la escopeta barre lo de adelante, recarga y deja el tiro al rojo', () => {
  const { g, e, j } = sala(0, 'enjambre'), o = g.nacer('tirador', v3(j.pos.x + 1, j.pos.y, j.pos.z + 6)); o.estado = 'sigue'; o.vida = o.vidaMax = 900; const z = o.pos.z; let v = null; const ev = []; let dio = false; for (let i = 0; i < 240 && !v; i++) { const ya = !dio && e.estado === 'prepara' && e.aviso > 0.9; if (ya) dio = true; g.tick({ ...quieto(), alt: ya }); ev.push(...g.vaciar()); if (hay(ev, 'contra')) v = { rojo: g.clase.rojo, t: g.clase.tEscopeta, canos: g.clase.canos }; }
  assert.ok(v, 'no hubo parry'); assert.equal(v.rojo, 2, 'el perfecto deja dos'); assert.ok(v.t > 5, 'recargada'); anda(g, 0.5); assert.ok(o.pos.z - z > 2, `barrido ${o.pos.z - z}`); assert.equal(j.vida, 100);
});
test('a media recarga el toque se pierde; justo antes del final queda en cola', () => {
  const E = N.escopeta, tiros = (en) => { const { g } = sala(0), n = Math.round(en / DT); return anda(g, E.espera + 0.4, (i) => ({ alt: i < 3 || (i >= n && i < n + 3) })); }, cuantos = (ev) => ev.filter((s) => s.t === 'escopeta').length;
  const medio = tiros(E.espera / 2); assert.equal(cuantos(medio), 1); assert.ok(hay(medio, 'seco')); assert.equal(cuantos(tiros(E.espera - E.cola - 0.04)), 1); const cola = tiros(E.espera - E.cola + 0.04); assert.equal(cuantos(cola), 2); assert.ok(!hay(cola, 'seco')); assert.equal(cuantos(tiros(E.espera + 0.05)), 2);
  assert.ok(medio.findIndex((s) => s.t === 'quiebra') < medio.findIndex((s) => s.t === 'cierra-canos')); for (const kit of [1, 2]) { const { g } = sala(kit); assert.ok(!hay(anda(g, 1.2, (i) => ({ alt: i % 40 < 3 })), 'seco'), String(kit)); }
});
test('el tiro al rojo pega más, empuja más y se apaga solo', () => {
  const pega = (rojo) => { const { g, e, j } = sala(0, 'zarza', 5); e.vida = e.vidaMax = 5000; g.clase.rojo = rojo; g.clase.tRojo = 3; j.enSuelo = false; j.pos.y += 3; e.pos.y += 3; const ev = anda(g, 1 / 120, { alt: true }); return { d: 5000 - e.vida, v: -j.vel.z, ev }; }, a = pega(0), b = pega(1); assert.ok(b.d > a.d * 2, `${a.d} → ${b.d}`); assert.ok(b.v > a.v * 1.3); assert.ok(b.ev.find((s) => s.t === 'escopeta').d.rojo);
  const { g } = sala(0); g.clase.rojo = 1; g.clase.tRojo = 1; anda(g, 1.1); assert.equal(g.clase.rojo, 0);
});
test('un disparo que entra en el tiro vuelve más grande y revienta; el que llega tarde pega', () => {
  const { g, j } = sala(0), o = j.ojo, e = g.nacer('tirador', v3(j.pos.x, j.pos.y, j.pos.z + 16)); e.estado = 'sigue'; g.disparar({ pos: v3(o.x, o.y, o.z + 4.4), vel: v3(0, 0, -20), de: 'enemigo', dano: 20, r: 1 }); const ev = anda(g, 0.05, tira); assert.ok(hay(ev, 'desvia') && hay(ev, 'contra')); const b = g.bolas.find((x) => x.de === 'jugador'); assert.ok(b.estalla && b.r > 1.5 && largo(b.vel) > 40); assert.ok(hay(anda(g, 1), 'explosion')); assert.equal(j.vida, 100);
  const h = sala(0), q = h.j.ojo; h.g.disparar({ pos: v3(q.x, q.y, q.z + 12), vel: v3(0, 0, -20), de: 'enemigo', dano: 20, r: 1 }); const e2 = anda(h.g, 1, tira); assert.ok(!hay(e2, 'contra') && h.j.vida < 100, 'tirar de lejos no es un parry');
});
test('tirar sin que nadie pegue no es un parry', () => { const { g, e } = sala(0, 'tirador'); e.vida = e.vidaMax = 900; e.estado = 'aturdido'; const ev = anda(g, 0.3, tira); assert.ok(!hay(ev, 'parry')); assert.equal(g.clase.rojo, 0); });

test('el retroceso se suma a la carrera; apuntando al piso, despega', () => {
  const { g, j } = sala(0); j.enSuelo = false; j.pos.y += 6; j.vel = v3(3, 0, -9); anda(g, 1 / 120, { alt: true }); assert.ok(j.vel.z < -20 && Math.abs(j.vel.x - 3) < 0.6, JSON.stringify(j.vel));
  const h = sala(0), y = h.j.pos.y; let alto = 0; anda(h.g, 1.2, (i) => { alto = Math.max(alto, h.j.pos.y - y); return { ...tira(i), pitch: -1.5 }; }); assert.ok(alto > 3 && alto < 7, String(alto));
});
test('no se puede volar tirando al piso, ni con todo comprado', () => {
  for (const kit of [0, 2]) { const { g, j } = sala(kit, null, 0, 'arenaFilo'); j.mods.culata = 3; j.mods.cadencia = 1.95; const y = j.pos.y; let alto = 0, cae = 0; anda(g, 8, (i) => { const h = j.pos.y - y; if (h > alto + 0.01) { alto = h; cae = i; } j.mods.culata = 3; j.mods.cadencia = 1.95; if (i > 30 && j.enSuelo) return {}; return { alt: i % 10 < 5, pitch: -1.55 }; }); assert.ok(cae < 4 / DT, `${kit}: seguía subiendo a los ${(cae * DT).toFixed(1)} s, ${alto.toFixed(1)} m`); assert.ok(alto < 27, String(alto)); }
});
