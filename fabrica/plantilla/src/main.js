import { creaMotor, MAT } from '../../../fabrica/kit/motor.js';
import { Maqueta, tapaSol } from '../../../fabrica/kit/maqueta.js';
import { VARIANTES } from '../../../fabrica/kit/variantes.js';
import { Actor, preparaModelo, poseEn } from '../../../fabrica/kit/actor.js';
import { COLORES } from '../../sarna/src/colores.js'; // provisorio: cambiá el modelo y los colores por los tuyos
import { SALA, nueva, paso } from './sim.js';

const VENTANAS = [3, 7].map(x => ({ x, y: 1.3, w: 1.6, h: 3.4 })), motor = creaMotor(document.getElementById('lienzo'), { sala: [[0, 0, 0], [SALA.X, 6, SALA.Z]] }), b = new Maqueta(7);
for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) b.caja((i + .5) * 1.5, -.73 - b.az(0, .1), (j + .5) * SALA.Z / 7, 1.48, .72, SALA.Z / 7 - .02, { c: 0x8079a6, m: MAT.losa, v: b.az(0, 9), j: .03, tono: b.az(.85, 1.08) });
b.muro('z', SALA.Z, 5.6, .7, VENTANAS, { c: 0x8079a6 }); VENTANAS.forEach(v => b.vitral('z', v)); b.muro('x', SALA.X, 5.6, .7, [], { c: 0x8079a6 });
b.columna(9.6, 2.2, 1.3, .4, { rota: 1 }); b.velas(9.6, 1.5, 2.2, 3, .2, 5); b.velas(1, 0, 8.8, 5, .4, 4.5); b.velas(6, 0, .8, 5, .5, 5); b.jarron(8.2, 0, .9, 1.1); b.estandarte('x', 4, 4.8, 1, 2.6); b.escombro(10.6, 0, 3, 8, .8);
tapaSol(motor, 4.8, -9, 21); tapaSol(motor, -2, SALA.Z, 21); motor.escena.add(b.malla(motor.material())); motor.luces.push(...b.luces);
const vidrio = new Maqueta(2); for (const v of VENTANAS) vidrio.vidrio('z', v); const mv = vidrio.malla(motor.material()); mv.userData.sinSombra = true; motor.escena.add(mv);

const M = Object.fromEntries((await (await fetch(import.meta.env.BASE_URL + 'sarna/modelos.json')).json()).map(m => [m.id, preparaModelo(m, COLORES)])), yo = new Actor(motor, M.sarna, { escala: .95, tapado: true }), s = nueva();
const abajo = new Set(), dedo = { id: null, x: 0, y: 0, dx: 0, dy: 0 }; addEventListener('keydown', e => { abajo.add(e.code); const n = Object.keys(VARIANTES)[e.code.replace('Digit', '') - 1]; if (n) motor.ponVariante(n); }); addEventListener('keyup', e => abajo.delete(e.code)); addEventListener('blur', () => abajo.clear());
const cv = motor.R.domElement; cv.onpointerdown = e => { Object.assign(dedo, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); cv.setPointerCapture(e.pointerId); }; cv.onpointermove = e => { if (e.pointerId === dedo.id) { dedo.dx = (e.clientX - dedo.x) / 50; dedo.dy = (e.clientY - dedo.y) / 50; } }; cv.onpointerup = cv.onpointercancel = () => { dedo.id = null; dedo.dx = dedo.dy = 0; };
const lee = () => { const h = (a, c) => +(abajo.has(a) || abajo.has(c)), x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft') + dedo.dx, y = h('KeyW', 'ArrowUp') - h('KeyS', 'ArrowDown') - dedo.dy; return { x: (x - y) * .707, z: (-x - y) * .707 }; }; // la cámara mira en diagonal

motor.ponVariante('maqueta'); let ant = 0, acu = 0;
export const cuadro = (dt) => { acu += dt; while (acu > 1 / 60) { acu -= 1 / 60; paso(s, 1 / 60, lee()); } const p = s.p, k = p.corre ? [[3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [8, 2]] : [[0, 9], [1, 7], [2, 2]]; yo.pon(poseEn(k, Math.floor(p.c * 24), true), p.x, 0, p.z, p.giro); motor.manchas = [[p.x, 0, p.z, .55]]; motor.mira.set(SALA.X * .5 + (p.x - 6) * .4, 1.3, SALA.Z * .5 + (p.z - 5) * .4); motor.pinta(s.t); };
requestAnimationFrame(function b(n) { cuadro(Math.min(.05, (n - ant) / 1000)); ant = n; requestAnimationFrame(b); });
globalThis.__juego = { s, motor, avanza: (seg) => { for (let i = 0; i < seg * 60; i++) paso(s, 1 / 60, { x: Math.sin(s.t), z: Math.cos(s.t) }); }, pinta: () => cuadro(0) }; // contrato de fabrica/herramientas/tira.cjs
