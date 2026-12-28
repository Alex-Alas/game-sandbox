import { creaMotor } from '../../../fabrica/kit/motor.js';
import { Actor, preparaModelo } from '../../../fabrica/kit/actor.js';
import { Efectos } from '../../../fabrica/kit/fx.js';
import { creaSonido } from '../../../fabrica/kit/sonido.js';
import { creaEntrada } from '../../../fabrica/kit/entrada.js';
import { VARIANTES } from '../../../fabrica/kit/variantes.js';
import { ESCENAS, ponEscena } from '../../../fabrica/escenas/escenas.js';
import { COLORES } from './colores.js';
import { ESCENA, ESTILO, N, ZONA, nueva, paso, piloto } from './sim.js';

const $ = (i) => document.getElementById(i), url = new URLSearchParams(location.search);
const motor = creaMotor($('lienzo'), { sala: ESCENAS[ESCENA].sala }), son = creaSonido(), ent = creaEntrada(document.body, { azimut: () => motor.azimut });
motor.ponVariante(VARIANTES[url.get('estilo')] ? url.get('estilo') : ESTILO); ponEscena(motor, ESCENA);
if (motor.lente?.persp) { motor.zoom = .86; motor.altura += .1; motor.mira.y *= .82; } // las escenas de muestra encuadran retrato: para pelear hace falta ver el piso
const fx = new Efectos(motor), base = motor.mira.clone();

// Personajes. Provisorio: son los de SARNA. Cambia public/__ID__/modelos.json, colores.js y los clips por los tuyos.
const M = Object.fromEntries((await (await fetch(globalThis.MODELOS || (import.meta.env?.BASE_URL ?? '/') + 'sarna/modelos.json')).json()).map(m => [m.id, preparaModelo(m, COLORES)]));
const S = M.sarna.clip, G = M.mano.clip, rep = { repite: true }, quieto = [[G['Rugido'][2][0], 60]];
const yo = new Actor(motor, M.sarna, { escala: .8, tapado: true }), chicas = new Map(), libres = [];
const verYo = (p, t) => ({ libre: p.corre ? [S['Correr'].map(([q]) => [q, 2.5]), t, rep] : [S['Guardia'], t, rep], tajo: [S['Tajo 1'], p.c, { dur: N.tajo.fin }], dash: [S['Dash'], p.c, {}], duele: [S['Duele'], p.c, {}], cae: [S['Cae'], p.c, {}] })[p.est];
const verChica = (q) => ({ nace: [quieto, 0], salta: [quieto, 0], aviso: [[[G['Rugido'][1][0], 60]], q.c], trabada: [G['Trabada'], q.c, rep], golpe: [G['Golpeada'], q.c] })[q.est] ?? [G['Acecho'].map(([a]) => [a, 2]), q.c, rep];

const app = { modo: 'titulo', s: nueva(5), auto: false, acu: 0, tope: 0, sac: 0, dano: 0, negro: 1, t: 0 };
function modo(m) { app.modo = m; document.body.dataset.modo = m; ent.activa = m === 'juego'; ent.limpia(); son.musica(m === 'juego', 1); }
function empieza(seed = 1 + Math.floor(Math.random() * 1e6)) { son.abre(); app.s = nueva(seed); app.auto = false; app.negro = .6; fx.p = []; modo('juego'); }

const BLANCO = [1.15, 1.12, 1], ROJO = [1.1, .1, .2], NARANJA = [1.1, .42, .06];
function suceso(e) { // cada suceso de la simulación: pausa de golpe, sacudón, forma plana, sonido
  const suena = (n) => app.modo === 'juego' && son.suena(n), y = ESCENAS[ESCENA].puesto[1];
  switch (e.k) {
    case 'tajo': suena('corta'); fx.pon('luna', e.x, y + .9, e.z, { s0: 1.3, s1: 1.6, vida: .16, ry: e.giro - Math.PI / 2, rx: -.95, c: BLANCO }); fx.pon('luna', e.x, y + .85, e.z, { s0: 1.35, s1: 1.8, vida: .24, t: -.04, ry: e.giro - Math.PI / 2, rx: -.95, c: ROJO }); break;
    case 'dash': suena('dash'); fx.polvo(e.x, y, e.z, 6, .9); break;
    case 'pega': suena('golpe'); app.tope = .06; app.sac = .25; fx.pon('estrella', e.x, y + .7, e.z, { s0: .9, s1: .5, vida: .12, mira: 1, c: BLANCO }); break;
    case 'muere': suena('rompe'); app.tope = .1; app.sac = .5; fx.pon('estrella', e.x, y + .7, e.z, { s0: 1.5, s1: .9, vida: .18, mira: 1, c: BLANCO }); fx.estalla(e.x, y + .6, e.z, 12, { s: .2, v: 5, piso: y }); break;
    case 'aviso': suena('aviso'); fx.pon('aro', e.x, y + .13, e.z, { s0: e.r, s1: e.r, vida: e.T, c: NARANJA }); fx.pon('disco', e.x, y + .12, e.z, { s0: .2, s1: e.r * .97, vida: e.T, c: NARANJA }); break;
    case 'aplasta': suena('aplasta'); app.sac = Math.max(app.sac, .35); fx.pon('aro', e.x, y + .14, e.z, { s0: .6, s1: e.r * 1.2, vida: .28, c: BLANCO }); fx.polvo(e.x, y, e.z, 8, 1.1); break;
    case 'duele': suena('duele'); app.dano = 1; app.sac = .5; app.tope = .1; break;
    case 'gano': suena('gana'); break;
  }
}
function simula(dt) {
  const demo = app.modo === 'titulo' || app.auto, e = demo ? null : ent.lee(); let una = true; app.acu += dt;
  while (app.acu >= 1 / 60) { app.acu -= 1 / 60; paso(app.s, 1 / 60, demo ? piloto(app.s) : una ? e : { x: e.x, z: e.z }); una = false; app.s.ev.splice(0).forEach(suceso); if (app.tope > 0) break; }
  if (app.s.fase !== 'juego' && app.s.p.c > 1.2) { if (app.modo === 'titulo') app.s = nueva(app.s.seed + 1); else if (app.modo === 'juego') { $('t').textContent = app.s.fase === 'gano' ? 'Ganaste' : 'Te aplastaron'; $('jugar').textContent = 'Otra vez'; modo('fin'); $('jugar').focus(); } }
}
function pinta(dt) {
  const s = app.s, p = s.p, y = ESCENAS[ESCENA].puesto[1], manchas = [[p.x, y, p.z, .5]], [clip, t, o] = verYo(p, s.t);
  yo.anima(clip, t, o); yo.pon(p.x, y, p.z, p.giro, { golpe: p.est === 'duele' && p.c < .1 ? 1 : 0, reloj: s.t }); yo.u.uVelo.value = p.inv > 0 && p.est === 'libre' ? .5 : 0;
  for (const [id, a] of chicas) if (!s.en.some(q => q.id === id)) { a.malla.visible = false; libres.push(a); chicas.delete(id); }
  for (const q of s.en) { let a = chicas.get(q.id); if (!a) { a = libres.pop() ?? new Actor(motor, M.mano, { escala: .27, apoya: true, raiz: true }); a.fijo = null; chicas.set(q.id, a); } const k = q.est === 'salta' ? q.c / N.chica.vuelo : 0, alto = q.est === 'nace' ? Math.max(0, 4 - Math.max(0, q.c) * 10) : Math.sin(k * Math.PI) * 1.6, [c, u, z] = verChica(q); a.malla.visible = q.c >= 0; a.anima(c, u, z); a.pon(q.x, y + alto, q.z, q.giro, { golpe: q.est === 'golpe' && q.c < .1 ? 1 : 0, reloj: s.t, corta: q.est === 'salta' || q.est === 'nace' }); manchas.push([q.x, y, q.z, .5]); }
  fx.paso(dt); app.t += dt; app.sac *= Math.exp(-dt * 9); app.dano *= Math.exp(-dt * 5); app.negro *= Math.exp(-dt * 5); motor.manchas = manchas;
  motor.mira.set(base.x + (p.x - (ZONA[0] + ZONA[2]) / 2) * .25 + (Math.random() - .5) * app.sac * .4, base.y, base.z + (p.z - (ZONA[1] + ZONA[3]) / 2) * .25); motor.P.uniforms.uNegro.value = app.negro; motor.P.uniforms.uDano.value = app.dano;
  $('vida').textContent = app.modo === 'juego' ? '♥'.repeat(p.vida) + '♡'.repeat(N.vida - p.vida) : ''; motor.pinta(app.t);
}
const cuadro = (dt, dibuja = true) => { if (app.tope > 0) app.tope -= dt; else simula(dt); son.tic(); if (dibuja) pinta(dt); };

$('jugar').onclick = () => empieza(); if (ent.tactil) document.body.classList.add('tactil'); addEventListener('pointerdown', (e) => document.body.classList.toggle('tactil', e.pointerType !== 'mouse'));
modo('titulo'); if (url.get('jugar')) empieza(+url.get('seed') || 5); $('carga').remove();
// Contrato de fabrica/herramientas/tira.cjs y de la grabación de la portada
globalThis['____ID__'] = { app, motor, empieza, cuadro, get s() { return app.s; }, auto: (on = true) => { app.auto = on; }, avanza: (seg) => { for (let i = 0; i < seg * 60; i++) { cuadro(1 / 60, false); fx.paso(1 / 60); } }, pinta: (dt = 0) => pinta(dt) };
let ant = performance.now(); if (!url.get('quieto')) requestAnimationFrame(function b(t) { requestAnimationFrame(b); const dt = Math.min(.05, (t - ant) / 1000); ant = t; cuadro(dt); });
