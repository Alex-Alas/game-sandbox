// La Perrera: una nave gótica cortada como maqueta. La luz fría entra por la izquierda; las velas marcan el camino a la puerta.
import * as T from 'three';
import { MAT } from '../../../fabrica/kit/motor.js';
import { Maqueta, ojiva, tapaSol } from '../../../fabrica/kit/maqueta.js';
import { SALA, OBST } from './sim.js';
const PIEDRA = 0x8079a6, CLARA = 0x9a93bf, OSC = 0x4a4468, MADERA = 0x6b4238, ROJO = 0xb3203c;

const huella = (b, eje, x, y, r) => { const c = 0xe2b566; const s = new T.Shape(); s.absellipse(x, y - r * .25, r * .62, r * .5, 0, Math.PI * 2); b.plana(s, eje, .215, .015, { c, m: MAT.tela }); for (let i = 0; i < 4; i++) { const a = .62 + i * .64, q = new T.Shape(); q.absellipse(x + Math.cos(a) * r * .95, y - r * .15 + Math.sin(a) * r * .95, r * .2, r * .28, 0, Math.PI * 2); b.plana(q, eje, .215, .015, { c, m: MAT.tela }); } };

export function creaSala(motor) {
  const b = new Maqueta(41), { X, Z, alto: H, terraza: t, escalera: e } = SALA, corta = (x, z) => x + z > 28.6;
  // --- piso: losas sueltas de verdad, cada una con su altura; el frente se rompe
  for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) { const w = X / 12, d = Z / 9, x = (i + .5) * w, z = (j + .5) * d; if (corta(x, z) || (x > t.x && z < t.z)) continue; const borde = corta(x + 2.2, z + 1.2) || i === 11 || j === 8; if (borde && b.g() < .13) continue;
    const sello = Math.hypot(x - 8.6, z - 8) < 3.6; if (sello) continue; b.caja(x, -.73 - b.az(0, .10), z, w - .02, .62 + (borde ? .06 : .10), d - .02, { c: PIEDRA, m: MAT.losa, v: b.az(0, 9), j: .03, tono: b.az(.82, 1.08) }); }
  const s = new T.Shape(); s.absarc(8.6, -8, 3.72, 0, Math.PI * 2); b.geo(new T.ExtrudeGeometry(s, { depth: .6, bevelEnabled: false, curveSegments: 24 }).rotateX(-Math.PI / 2).translate(0, -.6, 0), { c: CLARA, m: MAT.sello });
  for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) { const x = (i + .5) * 1.5, z = (j + .5) * Z / 9, r = Math.hypot(x - 8.6, z - 8); if (r < 3.6 && r > 2.2) b.caja(x, -.75, z, 1.5, .68, 1.55, { c: PIEDRA, m: MAT.losa, v: 3 }); }
  // --- canto de la maqueta: tierra oscura, raíces y cadenas que cuelgan al vacío
  for (let i = 0; i < 46; i++) { const k = i / 46, z = k < .5 ? 13.6 : 13.6 - (k - .5) * 2 * 12, x = k < .5 ? k * 2 * 15 : 17.6; if (corta(x, z)) continue; const h = b.az(.5, 2.1); b.caja(x, -.7 - h, z, b.az(.7, 1.3), h, b.az(.6, 1.1), { c: 0x3a3358, m: MAT.ladrillo, t: 1.25, j: .12, tono: b.az(.7, 1) }); }
  for (let i = 0; i < 9; i++) { const x = 13.9 + i * .5, z = 28.1 - x; b.caja(x - .2, -2.2 - b.az(0, .9), z - .5, .9, 1.9, .9, { c: 0x3a3358, m: MAT.ladrillo, j: .14, ry: .78 }); }
  for (const [x, z, l] of [[2.4, 14, 2.6], [8.2, 14, 3.4], [12.6, 14, 2.2], [17.9, 7.2, 3.1]]) b.cadena([x, -.5, z], [x, -.5 - l, z], 0, { s: 1.2 });
  // --- muros
  const vent = [1.95, 5.0, 8.95].map(x => ({ x, y: 1.5, w: 1.75, h: 4.0 })); vent[0].x = 5.02; vent[1].x = 8.97; vent[2].x = 12.6; vent[2].w = 1.5;
  b.muro('z', Z, 7, .7, vent, { c: PIEDRA, perfil: z => 7 - Math.max(0, z - 9.5) * .85, fin: .42 }); for (const v of vent) b.vitral('z', v);
  const P = { x: SALA.puerta.x, y: H, w: 2.1, h: 3.5 }, alta = [{ x: 3.1, y: 2.2, w: 1.3, h: 2.9 }, { x: 8.9, y: 3.3, w: 1.15, h: 2.5 }];
  b.muro('x', X, 7, .7, [P, ...alta], { c: PIEDRA, perfil: x => 7 - Math.max(0, x - 13.4) * .5, fin: .5 }); for (const v of alta) b.vitral('x', v);
  for (const z of [3.05, 7.0, 10.95]) { b.caja(.32, 0, z, .8, .5, 1, { c: CLARA }); b.caja(.24, .5, z, .55, 5.4 - Math.max(0, z - 9) * .7, .7, { c: CLARA, m: MAT.ladrillo }); b.caja(.34, 5.9 - Math.max(0, z - 9) * .7, z, .8, .3, .95, { c: CLARA }); }
  for (const x of [5.4, 11.3]) { b.caja(x, 0, .25, .75, 5.7, .5, { c: CLARA, m: MAT.ladrillo }); b.caja(x, 5.7, .32, 1, .3, .7, { c: CLARA }); }
  b.caja(X / 2, 0, .1, X, .34, .28, { c: CLARA, m: MAT.ladrillo }); b.caja(.1, 0, Z / 2, .28, .34, Z, { c: CLARA, m: MAT.ladrillo });
  // --- terraza, escalera y pretil con un hueco para saltar abajo
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) b.caja(t.x + .75 + i * 1.5, H - .5, .67 + j * 1.33, 1.49, .5, 1.32, { c: PIEDRA, m: MAT.losa, v: i + j * 3, j: .02, tono: b.az(.88, 1.08) });
  const fr = new T.Shape(); fr.moveTo(t.x, -.3); fr.lineTo(X, -.3); fr.lineTo(X, H - .1); fr.lineTo(t.x, H - .1); fr.closePath(); for (const x of [12.3, 14.4, 16.5]) fr.holes.push(ojiva(1.15, 1.15, x, 0)); b.plana(fr, 'x', t.z - .5, .5, { c: PIEDRA, m: MAT.ladrillo });
  b.caja((t.x + X) / 2, -.2, t.z - 1.5, X - t.x, .1, 2, { c: 0x2a2440 }); for (const x of [12.3, 14.4, 16.5]) for (let i = -2; i <= 2; i++) b.cil(x + i * .22, 0, t.z - .22, .03, .03, 1.12, { c: 0x2b2a3e, m: MAT.metal, n: 5, id: 40 + Math.floor(x) });
  b.luces.push({ p: new T.Vector3(14.4, .5, t.z + .5), r: 4.6, c: [.42, 1.35, .30], fija: 1 }); for (const x of [12.3, 14.4, 16.5]) b.caja(x, .02, t.z - .75, 1.1, 1, .05, { c: [.24, .8, .2], e: .55 });
  b.caja(t.x + .02, 0, 2, .5, H - .02, 4, { c: PIEDRA, m: MAT.ladrillo }); const pr = (x, z, w, d) => { b.caja(x, H, z, w, .55, d, { c: CLARA, m: MAT.ladrillo }); b.caja(x, H + .55, z, w + .14, .14, d + .14, { c: CLARA }); }; pr(11.6, t.z - .16, 1.9, .3); pr(16.7, t.z - .16, 2.4, .3); b.caja(12.75, H, t.z - .16, .4, .28, .28, { c: CLARA, j: .07 }); b.caja(15.3, H, t.z - .16, .4, .2, .28, { c: CLARA, j: .06 });
  pr(t.x + .2, 3.72, .34, .5); const n = 8, w = (e.x1 - e.x0) / n; for (let i = 0; i < n; i++) b.caja(e.x0 + (i + .5) * w, 0, (e.z0 + e.z1) / 2, w + .03, (i + 1) / n * H, e.z1 - e.z0 - .3, { c: CLARA, j: .025, tono: b.az(.85, 1.05) });
  for (const z of [e.z0 + .02, e.z1 - .02]) { for (let i = 0; i < 6; i++) { const k = (i + .5) / 6; b.caja(e.x0 + k * (e.x1 - e.x0), 0, z, .56, k * H + .62, .3, { c: PIEDRA, m: MAT.ladrillo, j: .015 }); } b.caja(e.x0 - .1, 0, z, .5, 1.15, .5, { c: CLARA }); b.geo(new T.OctahedronGeometry(.26), { c: CLARA, mx: b.mx(e.x0 - .1, 1.42, z) }); }
  // alfombra: baja de la puerta por la escalera hasta el sello
  const tela = (x0, x1, z0, z1, y0, y1) => { const f = (a, z, y, g, c) => b.geo(new T.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), .03, g), { c, m: MAT.tela, mx: b.mx((x0 + x1) / 2, (y0 + y1) / 2 + y, z, 0, 0, Math.atan2(y1 - y0, x1 - x0)) }); f(0, (z0 + z1) / 2, .03, z1 - z0, ROJO); for (const z of [z0 + .14, z1 - .14]) f(0, z, .045, .07, 0xd9a860); };
  tela(t.x, 16, 1.35, 2.65, H, H); for (let i = 0; i < n; i++) { const x = e.x0 + (i + .5) * w, y = (i + 1) / n * H; tela(x - w / 2 - .02, x + w / 2, 1.35, 2.65, y, y); b.caja(x - w / 2 - .01, y - H / n, 2, .03, H / n + .03, 1.3, { c: ROJO, m: MAT.tela, j: .005, tono: .7 }); } tela(4.7, e.x0, 1.35, 2.65, 0.02, 0.02); for (let i = 0; i < 7; i++) b.caja(4.6, .01, 1.42 + i * .19, b.az(.12, .3), .03, .09, { c: ROJO, m: MAT.tela, j: .01 });
  // --- puerta: arco de dovelas con una mandíbula por dintel
  for (let i = 0; i <= 12; i++) { const k = i / 12, a = Math.PI * k, x = P.x - Math.cos(a) * 1.28, y = P.y + 2 + Math.sin(a) ** .8 * 1.72; b.caja(x, y - .22, .12, .46, .44, .5, { c: i % 2 ? CLARA : 0x6f6896, rz: Math.PI / 2 - a, j: .02 }); } for (const k of [-1, 1]) for (let i = 0; i < 4; i++) b.caja(P.x + k * 1.3, P.y + i * .52, .12, i % 2 ? .5 : .64, .5, .5, { c: i % 2 ? CLARA : 0x6f6896 });
  for (let i = 0; i < 7; i++) b.geo(new T.ConeGeometry(.12, i % 2 ? .34 : .5, 4), { c: 0xefe6cc, mx: b.mx(P.x - .72 + i * .24, P.y + 2.95 - Math.abs(i - 3) * .17, .28, .78, Math.PI) });
  b.caja(P.x, P.y, -.9, 2.6, 3.6, .1, { c: 0x120e22 });
  // --- La Mano en piedra sobre pedestales: esta casa es de ella
  for (const o of OBST.filter(o => o[3])) { b.caja(o[0], H, o[1], 1.05, .3, 1.05, { c: CLARA }); b.caja(o[0], H + .3, o[1], .8, 1, .8, { c: PIEDRA, m: MAT.ladrillo }); b.caja(o[0], H + 1.3, o[1], 1.1, .22, 1.1, { c: CLARA }); }
  // --- columnas rotas, bancos, jarrones caídos, escombro
  b.columna(3.2, 10.9, 1.5, .42, { rota: 1, c: CLARA }); b.columna(13.4, 10.2, 1.1, .42, { rota: 1, c: CLARA }); b.escombro(4.3, 0, 11.6, 9, .9, { s: 1.1 }); b.escombro(12.4, 0, 11, 8, .9, { s: 1.1 }); b.escombro(1, 0, 13, 7, .7); b.escombro(17.2, 0, 5.2, 10, .9); b.escombro(6.4, 0, 1.1, 6, .5); b.escombro(17.4, H, 3.2, 5, .4);
  const banco = (x, z, ry, rz = 0) => { const q = new T.Matrix4().makeRotationY(ry).setPosition(x, 0, z), c = (a, y, d, w, h, g, r = 0) => b.geo(new T.BoxGeometry(w, h, g), { c: MADERA, m: MAT.madera, tono: b.az(.85, 1.1), mx: q.clone().multiply(b.mx(a, y, d, 0, r, rz)) }); c(0, .48, 0, 2.3, .1, .52); c(0, .86, -.3, 2.3, .5, .08, -.16); for (const k of [-1, 1]) { c(k * 1.08, .48, -.06, .1, .96, .62); c(k * 1.08, 1.02, -.28, .16, .14, .16); } };
  banco(16.4, 7.4, -1.25); banco(4.5, 12.9, .12); banco(1.75, 9.0, 1.72, .0);
  // --- colgantes: jaulas vacías y candelabro (quedan arriba, el juego pasa por debajo)
  b.jaula(3.0, 3.9, 2.4, .72, 1.5); b.jaula(6.7, 4.6, .95, .5, 1.15); b.jaula(17.2, 4.1, 5.3, .6, 1.3); b.candelabro(11.3, 5.4, 3.2, 1.05, 8.5); b.cadena([.3, 6.1, 3.05], [.3, 5.4, 7.0], .9, { s: 1.3 }); b.cadena([.3, 5.4, 7.0], [.3, 4.3, 10.95], .8, { s: 1.3 }); b.cadena([5.4, 5.9, .4], [11.3, 5.9, .4], 1.0, { s: 1.3 });
  b.estandarte('x', 7.1, 5.5, 1.1, 2.9, { c: ROJO, emblema: huella }); b.estandarte('x', 12.35, 6.2, .9, 2.6, { c: ROJO, emblema: huella }); b.estandarte('x', 16.85, 5.0, .9, 2.4, { c: ROJO, emblema: huella }); b.estandarte('z', 3.05, 5.2, .8, 2.6, { c: 0x2f3f78, emblema: huella });
  // --- velas
  b.velas(5.4, 0, .75, 5, .45, 5.2); b.velas(17.2, H, 2.3, 6, .5, 5); b.velas(11.25, H, 1.6, 3, .2, 0); b.velas(.75, 0, 12.0, 6, .5, 4.6); b.velas(16.9, 0, 10.4, 6, .5, 5); b.velas(3.2, 1.65, 10.9, 3, .22, 4.2); b.velas(e.x0 - .15, 0, 3.75, 4, .3, 0);
  // telarañas del pobre: huesos y platos de perro
  for (const [x, z, a] of [[5.4, 11.2, .4], [15.2, 5.0, 2], [2.7, 5.7, 1.2]]) { b.geo(new T.CapsuleGeometry(.05, .42, 2, 6), { c: 0xe8dfc6, id: 77, mx: b.mx(x, .08, z, a, 0, Math.PI / 2) }); for (const k of [-1, 1]) for (const q of [-1, 1]) b.geo(new T.IcosahedronGeometry(.075, 0), { c: 0xe8dfc6, id: 77, mx: b.mx(x + Math.cos(a) * k * .25 + Math.sin(a) * q * .06, .08, z - Math.sin(a) * k * .25 + Math.cos(a) * q * .06) }); }
  for (const [x, z] of [[2.4, 7.6], [15.6, 8.9]]) { b.torno(x, 0, z, [[0, .06], [.24, .06], [.27, .2], [.33, .2], [.38, 0]], { c: 0xb3203c, m: MAT.metal, n: 12 }); }
  const malla = b.malla(motor.material()); motor.escena.add(malla); motor.luces.push(...b.luces);
  tapaSol(motor, 6.2, -9, 21); tapaSol(motor, -2, 12.9, 20.9);
  // vidrio (brilla, no tapa el sol)
  const v = new Maqueta(3); for (const q of vent) v.vidrio('z', q); for (const q of alta) v.vidrio('x', q, { c: [.16, .42, .52], m: MAT.liso, e: .3 }); const uV = { uTinte: { value: new T.Vector3(1, 1, 1) } }, vidrio = v.malla(motor.material(uV)); vidrio.userData.sinSombra = true; motor.escena.add(vidrio);
  // reja de la puerta (sube al ganar) y resplandor de afuera
  const r = new Maqueta(5); for (let i = -3; i <= 3; i++) { r.caja(i * .29, 0, 0, .09, 3.35 - Math.abs(i) * .28, .09, { c: 0x34324a, m: MAT.metal, id: 60, j: .005 }); r.geo(new T.ConeGeometry(.09, .2, 4), { c: 0x34324a, id: 60, mx: r.mx(i * .29, -.08, 0, .78, Math.PI) }); } for (const y of [.5, 1.3, 2.1]) r.caja(0, y, 0, 2, .1, .12, { c: 0x34324a, m: MAT.metal, id: 60, j: .005 }); const reja = r.malla(motor.material()); reja.position.set(P.x, P.y, -.35); motor.escena.add(reja);
  const l = new Maqueta(6); l.plana(ojiva(P.w, P.h, P.x, P.y), 'x', -.8, .02, { c: [1.6, 1.25, .62], e: 1 }); const salida = l.malla(motor.material()); salida.userData.sinSombra = true; salida.visible = false; motor.escena.add(salida); const luzP = { p: new T.Vector3(P.x, P.y + 1.4, .9), r: 0, c: [2.6, 1.8, .8] }; motor.luces.push(luzP);
  // jarrones sueltos y huesos de premio
  const J = () => { const q = new Maqueta(9); q.jarron(0, 0, 0, 1.15); const m = q.malla(motor.material()); motor.escena.add(m); return m; }, hu = () => { const q = new Maqueta(8), k = { c: [1.1, 1.05, .9], e: .5, id: 90 }; q.geo(new T.CapsuleGeometry(.09, .5, 2, 6), { ...k, mx: q.mx(0, 0, 0, 0, 0, Math.PI / 2) }); for (const a of [-1, 1]) for (const c of [-1, 1]) q.geo(new T.IcosahedronGeometry(.13, 0), { ...k, mx: q.mx(a * .3, c * .1, 0) }); const m = q.malla(motor.material()); m.visible = false; motor.escena.add(m); return m; };
  return { malla, vidrio, uV, reja, rejaY: P.y, salida, luzP, jarrones: Array.from({ length: 10 }, J), huesos: Array.from({ length: 3 }, hu), tris: b.pos.length / 9 };
}
