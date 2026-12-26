import * as T from 'three';
import { creaMotor } from '../../../fabrica/kit/motor.js';
import { VARIANTES } from '../../../fabrica/kit/variantes.js';
import { Actor, preparaModelo } from '../../../fabrica/kit/actor.js';
import { Efectos } from '../../../fabrica/kit/fx.js';
import { creaSonido } from '../../../fabrica/kit/sonido.js';
import { nueva, paso, piloto, poseDe, VIDA, SALA, OBST } from './sim.js';
import { creaSala } from './sala.js';
import { creaEntrada } from './entrada.js';
import { COLORES } from './colores.js';

const $ = (i) => document.getElementById(i), guarda = (k, v) => { try { localStorage.setItem('sarna.' + k, v); } catch { /* sin almacenamiento */ } }, lee = (k) => { try { return localStorage.getItem('sarna.' + k); } catch { return null; } };
const url = new URLSearchParams(location.search), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, motor = creaMotor($('lienzo'), { sala: [[0, 0, 0], [SALA.X, 7, SALA.Z]] }), son = creaSonido(), ent = creaEntrada(document.body);
const app = { modo: 'titulo', s: nueva(), t: 0, acu: 0, tope: 0, sac: 0, dano: 0, negro: 1, lento: 0, auto: false, vsan: { x: 6.2, y: 0, z: 9.2 }, vman: { x: 10, y: 13, z: 7 }, zoom: 1 };
let sala, sarna, mano, fx, gBase;

function variante(n) { if (!VARIANTES[n]) n = 'maqueta'; motor.ponVariante(n); document.body.dataset.variante = n; guarda('variante', n); for (const b of document.querySelectorAll('[data-var]')) b.ariaPressed = b.dataset.var === n; $('lema').textContent = VARIANTES[n].lema; }
for (const c of document.querySelectorAll('.vars')) for (const [k, v] of Object.entries(VARIANTES)) { const b = document.createElement('button'); b.dataset.var = k; b.textContent = v.nombre; b.onclick = () => variante(k); c.append(b); }

function modo(m) { app.modo = m; document.body.dataset.modo = m; ent.activa = m === 'juego'; ent.limpia(); son.musica(m === 'juego' || m === 'pausa', m === 'pausa' ? 0 : app.s.fase === 'juego' ? 1 : 0); const f = { titulo: 'jugar', pausa: 'seguir', fin: 'otra' }[m]; if (f && !ent.tactil) $(f).focus({ preventScroll: true }); }
function empieza() { son.abre(); app.s = nueva(); app.acu = app.tope = app.dano = app.lento = 0; fx.p = []; app.negro = .6; app.auto = false; sala.jarrones.forEach((j, i) => { j.visible = true; const q = app.s.jar[i]; j.position.set(q.x, q.y, q.z); j.rotation.y = i * 1.3; j.scale.setScalar(.85 + (i * 37 % 10) / 28); }); sala.salida.visible = false; sala.luzP.r = 0; sala.reja.position.y = sala.rejaY; vidas(true); modo('juego'); }
let ultV = -1; function vidas(f) { const v = app.s.p.vida; if (v !== ultV || f) { ultV = v; [...$('vidas').children].forEach((e, i) => e.classList.toggle('no', i >= v)); $('vidas').ariaLabel = `${v} de ${VIDA.sarna} vidas`; } $('barra').style.setProperty('--v', app.s.m.vida / VIDA.mano); $('jefe').classList.toggle('on', app.modo !== 'titulo' && app.s.m.vida > 0); }
$('vidas').innerHTML = Array(VIDA.sarna).fill('<svg viewBox="0 0 34 16" aria-hidden="true"><path d="M3 8a4 4 0 0 1 7-2.6h16l5-2.4M10 10.6h21" /><circle cx="7" cy="8" r="2.2"/></svg>').join('');

const grito = (txt, x, y, z, k = '') => { const [a, b] = motor.proyecta(new T.Vector3(x, y, z)), e = document.createElement('b'); e.className = 'grito ' + k; e.textContent = txt; e.style.left = Math.max(60, Math.min(innerWidth - 60, a)) + 'px'; e.style.top = Math.max(60, b) + 'px'; $('gritos').append(e); setTimeout(() => e.remove(), 700); };
let av = 0; const cartel = (t) => { $('cartel').textContent = t; $('cartel').classList.add('on'); clearTimeout(av); av = setTimeout(() => $('cartel').classList.remove('on'), 2600); };
const vibra = (n) => { if (app.modo === 'juego') navigator.vibrate?.(n); };

function suceso(e) { const j = app.modo === 'juego', sn = (n) => j && son.suena(n), B = [1.15, 1.12, 1.0], R = [1.1, .10, .20], Y = [1.05, 1.1, .22];
  if (e.k === 'corta') sn('corta');
  else if (e.k === 'dash') { sn('dash'); fx.polvo(e.x, e.y, e.z, 6, .9); for (let i = 0; i < 3; i++) fx.pon('cubo', e.x, e.y + .5 + i * .35, e.z, { s0: .07, s1: .02, ex: 1, ez: 16, ry: e.giro, vida: .22, t: -i * .03, c: B }); }
  else if (e.k === 'tajo') { fx.pon('luna', e.x - Math.sin(e.giro) * .5, e.y + .95, e.z - Math.cos(e.giro) * .5, { s0: 1.5, s1: 1.75, vida: .17, ry: e.giro - Math.PI / 2, rx: -.95, c: B }); fx.pon('luna', e.x - Math.sin(e.giro) * .62, e.y + .9, e.z - Math.cos(e.giro) * .62, { s0: 1.6, s1: 1.95, vida: .25, t: -.04, ry: e.giro - Math.PI / 2, rx: -.95, c: R }); fx.polvo(e.x, e.y, e.z, 5, .8); app.sac = Math.max(app.sac, .12); }
  else if (e.k === 'muerde') sn('nam');
  else if (e.k === 'pega') { sn(e.tr && e.tipo === 'muerde' ? 'nam' : 'golpe'); sn('golpe'); const g = e.n > 2; app.tope = g ? .15 : .07; app.sac = Math.max(app.sac, g ? .5 : .25); fx.pon('estrella', e.x, e.y, e.z, { s0: g ? 1.5 : .8, s1: g ? 1.1 : .5, vida: g ? .2 : .12, mira: 1, rz: Math.random() * 6, c: g ? R : B }); fx.estalla(e.x, e.y, e.z, g ? 14 : 6, { c: Y, s: .16, v: 5, piso: 0 }); if (g) { grito('¡ÑAM!', e.x, e.y + 1.6, e.z, 'g'); vibra(35); } else if (Math.random() < .4) grito(e.tipo === 'muerde' ? '¡Ñac!' : '¡Zas!', e.x, e.y + 1.5, e.z); }
  else if (e.k === 'aviso') { fx.pon('aro', e.x, e.y + .13, e.z, { s0: e.r, s1: e.r, vida: e.T, c: [1.1, .75, .12] }); fx.pon('disco', e.x, e.y + .12, e.z, { s0: .3, s1: e.r * .97, vida: e.T, c: [1.1, .42, .06] }); }
  else if (e.k === 'salta') { sn('salta'); fx.polvo(e.x, e.y, e.z, 9, 1.6); }
  else if (e.k === 'aplasta') { sn('aplasta'); vibra(25); app.sac = Math.max(app.sac, .7); app.tope = Math.max(app.tope, .04); fx.pon('aro', e.x, e.y + .14, e.z, { s0: .8, s1: e.r * 1.15, vida: .28, c: B }); fx.polvo(e.x, e.y, e.z, 12, 2); fx.estalla(e.x, e.y + .1, e.z, 12, { c: [.52, .49, .68], s: .26, v: 5, vy: 5, piso: e.y }); }
  else if (e.k === 'ruge') { sn('ruge'); app.sac = Math.max(app.sac, .35); for (let i = 0; i < 3; i++) fx.pon('aro', e.x, e.y + 1.4, e.z, { s0: .8, s1: 3.6, vida: .4, t: -i * .12, mira: 0, c: Y }); }
  else if (e.k === 'fase') { if (j) cartel(['Cuando se trabe, muérdela', 'Ahora viene más rápido', 'Salta el anillo con el dash'][e.n]); if (e.n && j) son.musica(true, e.n); }
  else if (e.k === 'duele') { sn('duele'); app.dano = 1; app.sac = Math.max(app.sac, .55); app.tope = .1; vibra([30, 30, 60]); fx.estalla(e.x, e.y + 1, e.z, 9, { c: R, s: .15, piso: e.y }); if (e.fin) { app.lento = 1.2; son.musica(false, 0); } }
  else if (e.k === 'rompe') { sn('rompe'); fx.estalla(e.x, e.y + .3, e.z, 14, { c: [.62, .40, .34], s: .24, v: 3.4, piso: e.y, k: .7, vida: .9 }); }
  else if (e.k === 'hueso') { sn('hueso'); grito('+1', e.x, e.y + 2.2, e.z); fx.estalla(e.x, e.y + 1, e.z, 8, { f: 'luz', c: [1.4, 1.2, .7], s: .1, g: 0, vy: 2, v: 2 }); }
  else if (e.k === 'pisa') fx.polvo(e.x, e.y, e.z, 6, .8);
  else if (e.k === 'muere') { app.lento = 1.4; app.sac = 1; app.tope = .22; son.musica(true, 0); fx.pon('estrella', e.x, e.y + 1.5, e.z, { s0: 3, s1: 2, vida: .3, mira: 1, c: B }); for (let i = 0; i < 3; i++) fx.estalla(e.x, e.y + 1 + i * .6, e.z, 14, { c: Y, s: .28, v: 6, vy: 7, piso: 0, vida: 1.1 }); if (j) { grito('¡QUIETA!', e.x, 3.6, e.z, 'g'); vibra([60, 40, 120]); } }
  else if (e.k === 'puerta') { sn('puerta'); if (j) cartel('La puerta se abrió. Sube la escalera'); sala.salida.visible = true; }
  else if (e.k === 'gana') { sn('gana'); }
}

function simula(dt) { // devuelve cuando la partida cierra
  const s = app.s, demo = app.modo === 'titulo' || app.auto, e = demo ? piloto(s) : ent.lee(); s.ev.length = 0; app.acu += dt; let una = true;
  while (app.acu >= 1 / 60) { app.acu -= 1 / 60; paso(s, 1 / 60, una ? e : { x: e.x, z: e.z }); una = false; const ev = s.ev.splice(0); ev.forEach(suceso); if (app.tope > 0) break; }
  if (una && !demo) for (const k of ['tajo', 'muerde', 'dash']) if (e[k]) { s.p.pend = k; s.p.pendT = .22; }
  if (app.modo === 'titulo') { s.p.vida = Math.max(s.p.vida, 3); if (s.fase !== 'juego') { s.listo += dt; if (s.listo > 4) { const v = nueva(); app.s = v; sala.salida.visible = false; sala.luzP.r = 0; sala.jarrones.forEach(q => q.visible = true); } } return; }
  if (s.fase === 'gano' || s.fase === 'perdio') { if (app.modo === 'juego') { s.listo += dt; if (s.listo > 1.5) fin(); } }
}
function fin() { const s = app.s, g = s.fase === 'gano'; $('f-t').textContent = g ? 'Libre' : 'Atrapada'; const m = lee('mejor'), T1 = (s.t - s.listo).toFixed(1); let x = g ? `La Mano cayó y la puerta es tuya. Tiempo: ${T1} s.` : `A La Mano le quedaba ${Math.ceil(s.m.vida / VIDA.mano * 100)} % de vida. Espera a que se trabe y muérdela.`; if (g && (!m || +T1 < +m)) { guarda('mejor', T1); x += ' Es tu mejor marca.'; } else if (g) x += ` Tu mejor marca es ${m} s.`; $('f-x').textContent = x; $('fin').dataset.g = +g; modo('fin'); }

function pinta(dt) { const s = app.s, p = s.p, m = s.m;
  // --- actores: raíz suave, pose y giro trabados
  const ep = p.est === 'tajo' && p.c > .25 && p.c < .30 ? 1.14 : p.est === 'dash' && p.c < .12 ? .9 : 1; sarna.malla.visible = !(p.inv > 0 && p.est !== 'dash' && p.est !== 'cae' && Math.floor(s.t * 16) % 2); sarna.pon(poseDe('sarna', p), p.x, p.y, p.z, p.giro, ep, p.est === 'duele' && p.c < .08 ? .8 : 0);
  const bajo = m.est === 'trabada', em = bajo ? (m.c < .3 ? .72 : Math.floor(m.c * 6) % 2 ? .94 : 1) : m.est === 'salto' && m.c < .12 ? 1.25 : 1; mano.pon(poseDe('mano', m), m.x, m.y + (m.est === 'muere' ? -.0 : 0), m.z, m.giro, em, m.fl > .06 ? .85 : 0, bajo ? -.5 : 0, bajo ? .95 : 0); if (m.est === 'muere') { const k = Math.min(1, Math.max(0, m.c - 1.6) / .9); mano.malla.scale.multiplyScalar(1 - k); mano.malla.visible = k < 1; } else mano.malla.visible = true;
  motor.manchas = [[p.x, Math.max(0, p.y > 1.2 ? SALA.alto : 0), p.z, .55], [m.x + Math.sin(m.giro) * .9, m.y > 1.4 && m.z < 4 && m.x > 10.4 ? SALA.alto : 0, m.z + Math.cos(m.giro) * .9, mano.malla.visible ? 1.9 - Math.min(.8, m.y * .12) : 0]];
  // --- sala
  s.jar.forEach((j, i) => { const q = sala.jarrones[i]; q.visible = !!j.v; q.position.set(j.x, j.y, j.z); }); sala.huesos.forEach((h, i) => { const q = s.hue[i]; h.visible = !!q; if (q) { h.position.set(q.x, q.y + .55 + Math.sin(Math.floor(s.t * 8) * .8) * .1, q.z); h.rotation.set(0, Math.floor(s.t * 8) * .4, .5); } });
  sala.reja.position.y = sala.rejaY + s.puerta * 2.9; sala.luzP.r = s.puerta * 7;
  const f = m.vida > VIDA.mano * .66 || m.vida <= 0 ? 0 : m.vida > VIDA.mano * .33 ? 1 : 2, v = motor.variante.sol, k = f === 2 ? [1.35, .85, .35] : [1, 1, 1], u = motor.U.uSol.value; u.set(...v.map((a, i) => u.getComponent(i) + (a * k[i] - u.getComponent(i)) * Math.min(1, dt * 2))); sala.uV.uTinte.value.set(...k); // última fase: el vitral se pone del color de La Mano
  for (const o of s.ondas) if (Math.floor(s.t * 30) % 2) fx.pon('aro', o.x, o.y + .16, o.z, { s0: o.r, s1: o.r, vida: .07, c: [1.25, 1.2, .25] });
  fx.paso(dt);
  // --- cámara: sigue a SARNA con un ojo puesto en La Mano
  const tit = app.modo === 'titulo', par = motor.H > motor.W, w = m.vida > 0 && m.y < 5 ? .26 : 0; let cx = p.x + (m.x - p.x) * w, cz = p.z + (m.z - p.z) * w, cy = p.y * .7 + 1; const lim = (a, b, c) => Math.max(b, Math.min(c, a)); if (motor.variante.persp) { cx = lim(cx, 2, 16); cz = lim(cz, 2.5, 13); } else { cx = lim(cx, 5, 13); cz = lim(cz, 4.2, 10); } if (tit) { cx = par ? 8.5 : 7.2; cz = par ? 6.5 : 5.6; cy = par ? -1.6 : 1.9; }
  if (app.fija) [cx, cy, cz] = app.fija; const a = 1 - Math.exp(-dt * 4.5); gBase.x += (cx - gBase.x) * a; gBase.y += (cy - gBase.y) * a; gBase.z += (cz - gBase.z) * a; app.zoom += ((tit ? (par ? .74 : .80) : par ? .76 : 1) - app.zoom) * a; motor.zoom = app.zoomF || app.zoom;
  app.sac = Math.max(0, app.sac - dt * 2.6); const q = quieto ? 0 : app.sac ** 2 * .5; motor.mira.copy(gBase).add(new T.Vector3((Math.random() - .5) * q, (Math.random() - .5) * q, (Math.random() - .5) * q));
  app.dano = Math.max(0, app.dano - dt * 2.2); app.negro += ((s.fase === 'gano' && app.modo !== 'titulo' ? .12 : 0) - app.negro) * Math.min(1, dt * 3); motor.P.uniforms.uDano.value = app.dano * .7; motor.P.uniforms.uNegro.value = app.negro; vidas();
  $('b-dash').style.setProperty('--c', p.dash / .55); $('b-muerde').classList.toggle('ya', m.est === 'trabada');
  motor.pinta(app.t);
}
function cuadro(dt, dibuja = true) { app.t += dt; if (app.modo !== 'pausa') { if (app.lento > 0) app.lento -= dt; const d = app.lento > 0 ? dt * .35 : dt; if (app.tope > 0) app.tope -= dt; else simula(d); son.tic(); if (dibuja) pinta(app.tope > 0 ? dt * .15 : d); } else if (dibuja) motor.pinta(app.t); }
let ant = 0, corre = true; function bucle(n) { const dt = Math.min(.05, (n - ant) / 1000); ant = n; if (corre) cuadro(dt); requestAnimationFrame(bucle); }

$('jugar').onclick = $('otra').onclick = empieza; $('seguir').onclick = () => modo('juego'); $('pausar').onclick = () => modo('pausa'); $('salir').onclick = $('salir2').onclick = () => { app.s = nueva(); app.negro = 1; modo('titulo'); };
const mudo = (m) => { son.calla(m); guarda('mudo', +m); for (const b of document.querySelectorAll('.mudo')) b.textContent = m ? 'Sonido: no' : 'Sonido: sí'; }; mudo(lee('mudo') === '1'); for (const b of document.querySelectorAll('.mudo')) b.onclick = () => { son.abre(); mudo(!son.mudo); };
ent.alAlgo = (c) => { if (c === 'Escape' || c === 'KeyP') { if (app.modo === 'juego') modo('pausa'); else if (app.modo === 'pausa') modo('juego'); } if (/^Digit[123]$/.test(c)) variante(Object.keys(VARIANTES)[c[5] - 1]); if (c === 'KeyM') mudo(!son.mudo); if (c === 'KeyR' && app.modo === 'juego') empieza(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && app.modo === 'juego') modo('pausa'); }); if (ent.tactil) document.body.classList.add('tactil'); addEventListener('touchstart', () => document.body.classList.add('tactil'), { once: true, passive: true });

try {
  const r = await fetch(globalThis.MODELOS || (import.meta.env?.BASE_URL ?? '/') + 'sarna/modelos.json'); if (!r.ok) throw Error('modelos ' + r.status); const M = Object.fromEntries((await r.json()).map(m => [m.id, preparaModelo(m, COLORES)]));
  variante(url.get('estilo') || lee('variante') || 'maqueta'); fx = new Efectos(motor); sala = creaSala(motor); sarna = new Actor(motor, M.sarna, { escala: .95, tapado: true }); mano = new Actor(motor, M.mano, { escala: .82, apoya: true }); OBST.filter(o => o[3]).forEach((o, i) => new Actor(motor, M.mano, { escala: .30, piedra: true, apoya: true }).pon(i ? 12 : 6, o[0], SALA.alto + 1.52, o[1], i ? -.3 : .3)); gBase = new T.Vector3(8, 1, 6.5); sala.jarrones.forEach((j, i) => { j.rotation.y = i * 1.3; });
  $('carga').remove(); modo('titulo'); if (url.has('jugar')) empieza(); if (!url.has('quieto')) requestAnimationFrame(bucle);
  globalThis.__sarna = { app, motor, variante, sala, empieza, modo, get s() { return app.s; }, auto: (on = true) => { app.auto = on; }, avanza: (seg, f = null) => { for (let i = 0; i < seg * 60; i++) { if (f) paso(app.s, 1 / 60, f(i)); else cuadro(1 / 60, false); fx.paso(1 / 60); } }, pinta: (dt = 0) => pinta(dt), corre: (on) => { corre = on; }, mira: (x, y, z, k = 1) => { app.fija = x == null ? null : [x, y, z]; if (x != null) gBase.set(x, y, z); app.zoomF = x == null ? 0 : k; } };
} catch (e) { console.error(e); $('carga').textContent = 'No se pudo cargar la sala. Recarga la página.'; }
