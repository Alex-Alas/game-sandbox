// Las salas que quedan atrás se sueltan, y si se vuelve se tallan igual que la primera vez.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Castillo3D } from '../src/render/castillo3d.ts'; import { Partida } from '../src/sim/partida.ts'; import { v3 } from '../src/sim/vec.ts';
const g = new Partida({ semilla: 7, clase: 'cazador', mundos: true, conEnemigos: false }), C = new Castillo3D(g, true), ojo = v3(); while (!C.adelanta(1000));
const ir = (k) => { g.tramo = g.castillo.pasos[k][0]; for (let n = 0; n < 60; n++) C.actualizar(0.01, ojo); for (let n = 0; n < 400 && [...C.faltan.keys()].some((i) => C.lejos(i) < 2); n++) C.labra(500, 2); C.actualizar(0.01, ojo); };
const huella = (i) => { const l = []; C.porTramo.get(i).traverse((o) => { if (o.geometry) l.push(`${o.type}${o.count ?? ''}:${o.geometry.attributes.position.count}`); }); return l.sort().join(' '); }, listas = (i) => C.listas().map((l) => l.filter((x) => x.tramo === i).length).join();
test('lo de atrás se suelta, lo cercano no, y volver lo deja como estaba', () => {
  ir(1); const i = g.castillo.pasos[1][0], antes = huella(i), cuenta = listas(i); assert.ok(antes.length > 200); let soltó = 0; C.porTramo.get(i).traverse((o) => o.geometry?.addEventListener('dispose', () => { soltó++; }));
  ir(2); ir(3); assert.equal(huella(i), antes, 'a dos pasos sigue entera'); ir(4); assert.ok(soltó > 5, `soltó ${soltó}`); assert.ok(huella(i).length < antes.length / 3); assert.ok(C.porTramo.get(i).userData.piedra.parent, 'la piedra se queda');
  ir(2); assert.equal(huella(i), antes); assert.equal(listas(i), cuenta); });
test('solo cuelga de la escena lo de adentro de las salas que se pueden ver', () => { ir(5); for (const [i, gr] of C.porTramo) assert.equal(!!gr.parent, C.lejos(i) < 2, String(i)); });
test('avanzar no hace crecer lo que hay que recorrer en cada cuadro', () => { const n = []; for (const k of [6, 9, 12, 15]) { ir(k); let m = 0; C.raiz.traverse(() => { m++; }); n.push(m); } assert.ok(Math.max(...n) < 1500, n.join()); C.liberar(); });
