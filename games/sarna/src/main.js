import * as T from 'three';
import { creaMotor } from '../../../fabrica/kit/motor.js';
import { VARIANTES } from '../../../fabrica/kit/variantes.js';
import { Actor, conColores, preparaModelo } from '../../../fabrica/kit/actor.js';
import { Efectos } from '../../../fabrica/kit/fx.js';
import { creaSonido } from '../../../fabrica/kit/sonido.js';
import { nueva, paso, piloto, fuerza, SALA, OBST, PLACAS, NOCHES, N } from './sim.js';
import { clipsMano, clipsSarna, verMano, verSarna } from './clips.js';
import { creaSala } from './sala.js';
import { creaEntrada } from '../../../fabrica/kit/entrada.js';
import { creaMuestrario } from './muestrario.js';
import { COLORES, PIEL } from './colores.js';

const $ = (i) => document.getElementById(i), guarda = (k, v) => { try { localStorage.setItem('sarna.' + k, v); } catch { /* sin almacenamiento */ } }, lee = (k) => { try { return localStorage.getItem('sarna.' + k); } catch { return null; } };
const url = new URLSearchParams(location.search), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, motor = creaMotor($('lienzo'), { sala: [[0, 0, 0], [SALA.X, 7, SALA.Z]] }), son = creaSonido(), ent = creaEntrada(document.body);
const app = { modo: 'titulo', s: nueva(), t: 0, acu: 0, tope: 0, sac: 0, dano: 0, negro: 1, lento: 0, auto: false, zoom: 1 };
const luzS = { p: new T.Vector3(), r: 3.4, c: [.34, .33, .40], fija: 1 }; let sala, sarna, mano, fx, gBase, C, M, mues; const chicos = new Map(), libres = [];
const PIEL_DE = { manita: .27, dedo: .27, puno: .42 };

function variante(n, recuerda = true) { if (!VARIANTES[n]) n = 'maqueta'; motor.ponVariante(n); document.body.dataset.variante = n; if (recuerda) guarda('variante', n); for (const b of document.querySelectorAll('[data-var]')) b.ariaPressed = b.dataset.var === n; }
for (const c of document.querySelectorAll('.vars')) for (const [k, v] of Object.entries(VARIANTES)) { const b = document.createElement('button'); b.dataset.var = k; b.textContent = v.nombre; b.onclick = () => variante(k); c.append(b); }

function modo(m) { app.modo = m; document.body.dataset.modo = m; ent.activa = m === 'juego'; ent.limpia(); son.musica(m === 'juego' || m === 'pausa' || m === 'placa', m === 'juego' ? intensidad() : 0); const f = { titulo: 'jugar', pausa: 'seguir', fin: 'otra' }[m]; if (f && !ent.tactil) $(f).focus({ preventScroll: true }); }
const intensidad = () => app.s.m && app.s.m.vida > 0 ? 1 + +(fuerza(app.s.m) > 0) : app.s.en.length ? 1 : 0;
const azarInicial = () => 1 + Math.floor(Math.random() * 1e6);
function limpia() { for (const [, a] of chicos) { a.malla.visible = false; libres.push(a); } chicos.clear(); fx.p = []; sala.salida.visible = false; sala.luzP.r = 0; sala.reja.position.y = sala.rejaY; }
function jarras() { sala.jarrones.forEach((j, i) => { const q = app.s.jar[i]; j.position.set(q.x, q.y, q.z); j.rotation.y = i * 1.3; j.scale.setScalar(.85 + (i * 37 % 10) / 28); }); }
function empieza(seed) { son.abre(); app.s = nueva(typeof seed === 'number' ? seed : azarInicial()); Object.assign(app, { acu: 0, tope: 0, dano: 0, lento: 0, negro: .6, auto: false }); limpia(); jarras(); ult = ''; modo('juego'); }

// ─── HUD ────────────────────────────────────────────────────────────────────
const VIDA = '<svg viewBox="0 0 34 16" aria-hidden="true"><path d="M3 8a4 4 0 0 1 7-2.6h16l5-2.4M10 10.6h21" /><circle cx="7" cy="8" r="2.2"/></svg>'; let ult = '';
function hud() { const s = app.s, p = s.p, m = s.m, dash = 1 + (p.mods.doble || 0), k = [p.vida, p.max, s.noche, s.ola, s.combo > 2 ? s.combo : 0, m ? m.vida : -1, p.cargas, dash, +(p.rabiosa > 0), Math.round(p.rabia * 20), app.modo].join(); if (k === ult) return; ult = k;
  $('vidas').innerHTML = Array.from({ length: p.max }, (_, i) => i < p.vida ? VIDA : VIDA.replace('<svg', '<svg class="no"')).join(''); $('vidas').ariaLabel = `${p.vida} de ${p.max} vidas`; $('noche').textContent = `Noche ${s.noche} de ${NOCHES}${s.ola >= 0 && s.ola < 3 ? ` · tanda ${s.ola + 1} de 3` : ''}`;
  $('combo').textContent = s.combo > 2 ? s.combo + ' golpes' : ''; $('rabia').style.setProperty('--v', p.rabiosa > 0 ? 1 : p.rabia); $('rabia').classList.toggle('on', p.rabiosa > 0); $('b-dash').dataset.n = dash > 1 ? p.cargas : ''; $('b-dash').style.setProperty('--c', p.cargas ? 0 : 1);
  $('barra').style.setProperty('--v', m ? m.vida / m.max : 0); $('jefe').classList.toggle('on', !!m && m.vida > 0); }
const grito = (txt, x, y, z, k = '') => { const [a, b] = motor.proyecta(new T.Vector3(x, y, z)), e = document.createElement('b'); e.className = 'grito ' + k; e.textContent = txt; e.style.left = Math.max(60, Math.min(innerWidth - 60, a)) + 'px'; e.style.top = Math.max(60, b) + 'px'; $('gritos').append(e); setTimeout(() => e.remove(), 700); };
let av = 0; const cartel = (t, seg = 2.4) => { $('cartel').textContent = t; $('cartel').classList.add('on'); clearTimeout(av); av = setTimeout(() => $('cartel').classList.remove('on'), seg * 1000); };
const vibra = (n) => { if (app.modo === 'juego') navigator.vibrate?.(n); };
function muestraPlacas() { const s = app.s; $('p-lista').replaceChildren(...s.placas.map((k, i) => { const q = PLACAS[k], b = document.createElement('button'), n = s.p.mods[k] || 0; b.className = 'placa'; for (const [t, x] of [['strong', q.nombre], ['span', q.texto], ['small', n ? `La tienes ×${n}` : `Tecla ${i + 1}`]]) b.append(Object.assign(document.createElement(t), { textContent: x, className: t === 'small' && !n ? 'tecla' : '' })); b.onclick = () => elige(i); return b; })); $('p-t').textContent = s.sale ? `Noche ${s.noche} superada` : 'Elige una placa'; modo('placa'); }
function elige(i) { if (app.modo !== 'placa' || !app.s.placas?.[i]) return; paso(app.s, 1 / 60, { elige: i }); app.s.ev.splice(0).forEach(suceso); jarras(); modo('juego'); }

// ─── Sucesos de la simulación → efectos, sonido y carteles ──────────────────
const B = [1.15, 1.12, 1.0], R = [1.1, .10, .20], Y = [1.05, 1.1, .22], G = [1.1, .75, .12];
const PRESENTA = { manita: 'Manitas: saltan si te quedas quieta. Tajo', dedo: 'Dedos: disparan uñas. Devuélvelas con un tajo', puno: 'Puños: paran los tajos. Muérdelos' }; let visto = {};
function suceso(e) { const j = app.modo === 'juego' || app.modo === 'placa', sn = (n) => j && son.suena(n), sac = (n) => { app.sac = Math.max(app.sac, n); }, s = app.s;
  switch (e.k) {
    case 'corta': sn('corta'); break;
    case 'dash': sn('dash'); fx.polvo(e.x, e.y, e.z, 6, .9); for (let i = 0; i < 3; i++) fx.pon('cubo', e.x, e.y + .5 + i * .35, e.z, { s0: .07, s1: .02, ex: 1, ez: 16, ry: e.giro, vida: .22, t: -i * .03, c: B }); break;
    case 'tajo': { const g = e.n === 2, h = e.n === 1 ? 2.2 : -.95, k = g ? 1.35 : 1, c = e.fuerte ? Y : B; fx.pon('luna', e.x - Math.sin(e.giro) * .5, e.y + .95, e.z - Math.cos(e.giro) * .5, { s0: 1.5 * k, s1: 1.75 * k, vida: .17, ry: e.giro - Math.PI / 2, rx: h, c }); fx.pon('luna', e.x - Math.sin(e.giro) * .62, e.y + .9, e.z - Math.cos(e.giro) * .62, { s0: 1.6 * k, s1: 1.95 * k, vida: .25, t: -.04, ry: e.giro - Math.PI / 2, rx: h, c: R }); if (g) { fx.polvo(e.x, e.y, e.z, 7, 1.1); sac(.25); } break; }
    case 'muerde': sn('nam'); break;
    case 'pega': { const g = e.n > 4 || e.tipo === 'jala'; if (e.tipo !== 'jala') sn('golpe'); app.tope = Math.max(app.tope, g ? .09 : .05); sac(g ? .4 : .2); fx.pon('estrella', e.x, e.y, e.z, { s0: g ? 1.4 : .8, s1: g ? 1 : .5, vida: g ? .2 : .12, mira: 1, rz: Math.random() * 6, c: g ? R : B }); fx.estalla(e.x, e.y, e.z, g ? 9 : 5, { c: Y, s: .15, v: 5, piso: 0 }); break; }
    case 'prende': sn('nam'); app.tope = .12; sac(.4); if (j) { grito('¡Ñac!', e.x, e.y + 2.4, e.z); cartel('Prendida: aprieta morder. Dash para soltarte', 1.4); } break;
    case 'jala': sn('jala'); vibra(20); if (e.fin) { sac(.7); app.tope = .16; if (j) grito('¡ÑAM!', e.x, e.y + 2.4, e.z, 'g'); vibra(60); } break;
    case 'suelta': fx.polvo(e.x, e.y, e.z, 6, 1); break;
    case 'justo': sn('justo'); app.lento = .4; if (j) grito('¡Justo!', e.x, e.y + 2.2, e.z); for (let i = 0; i < 2; i++) fx.pon('aro', e.x, e.y + .2 + i * .6, e.z, { s0: .5, s1: 2.6, vida: .3, t: -i * .07, c: Y }); break;
    case 'rabia': sn('rabia'); sac(.4); if (j) { grito('¡RABIA!', e.x, e.y + 2.6, e.z, 'g'); } for (let i = 0; i < 3; i++) fx.pon('aro', e.x, e.y + .2, e.z, { s0: .4, s1: 3.4, vida: .4, t: -i * .1, c: R }); break;
    case 'bloquea': sn('bloquea'); app.tope = .08; sac(.3); fx.pon('estrella', e.x, e.y, e.z, { s0: .9, s1: .6, vida: .14, mira: 1, c: [.9, 1, 1.3] }); if (j) grito('¡Clang!', e.x, e.y + 1.2, e.z); break;
    case 'devuelve': sn('bloquea'); app.tope = .09; fx.pon('estrella', e.x, e.y + .9, e.z, { s0: .9, s1: .5, vida: .14, mira: 1, c: Y }); if (j) grito('¡De vuelta!', e.x, e.y + 2, e.z); break;
    case 'aviso': { const c1 = [1.1, .42, .06]; if (e.forma === 'linea') { const de = [s.m, ...s.en].find(q => q?.id === e.de), sigue = (q) => { if (de && de.est !== 'corre' && de.est !== 'ataca') { q.x = de.x; q.z = de.z; q.ry = de.giro; } }; fx.pon('franja', e.x, e.y + .13, e.z, { ex: e.w, ez: e.l, ry: e.giro, vida: e.T, c: c1, cada: sigue }); if (e.w < .3) sn('aviso'); }
      else if (e.forma === 'corona') fx.pon('corona', e.x, e.y + .13, e.z, { s0: e.r, s1: e.r, vida: e.T, c: c1 }); else { fx.pon('aro', e.x, e.y + .13, e.z, { s0: e.r, s1: e.r, vida: e.T, c: G }); fx.pon('disco', e.x, e.y + .12, e.z, { s0: .3, s1: e.r * .97, vida: e.T, c: c1 }); } break; }
    case 'brinca': case 'salta': sn('salta'); fx.polvo(e.x, e.y, e.z, e.k === 'salta' ? 9 : 4, e.k === 'salta' ? 1.6 : .7); break;
    case 'dispara': sn('tiro'); fx.pon('estrella', e.x, e.y + .7, e.z, { s0: .6, s1: .3, vida: .1, mira: 1, c: G }); break;
    case 'cayo': fx.polvo(e.x, e.y, e.z, 7, 1); sac(.15); break;
    case 'chispa': fx.estalla(e.x, e.y + .8, e.z, 4, { c: B, s: .1, v: 3 }); break;
    case 'barre': sn('corta'); sn('aplasta'); sac(.5); vibra(20); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; fx.pon('luna', e.x, e.y + .55, e.z, { s0: 3.9, s1: 5.2, vida: .22, t: -i * .012, ry: a, rx: -Math.PI / 2, c: i % 2 ? B : Y }); } fx.polvo(e.x, e.y, e.z, 14, 3); break;
    case 'choca': sn('aplasta'); sac(.8); app.tope = .1; fx.pon('estrella', e.x, e.y + 1, e.z, { s0: 1.8, s1: 1.2, vida: .2, mira: 1, c: B }); fx.estalla(e.x, e.y + .8, e.z, 14, { c: [.52, .49, .68], s: .28, v: 5, vy: 5, piso: e.y }); break;
    case 'trabada': if (j && s.noche === 1) cartel('Se trabó. Muérdela y no la sueltes', 1.6); break;
    case 'aplasta': sn('aplasta'); vibra(25); sac(e.chico ? .4 : .7); app.tope = Math.max(app.tope, .04); fx.pon('aro', e.x, e.y + .14, e.z, { s0: .8, s1: e.r * 1.15, vida: .28, c: B }); fx.polvo(e.x, e.y, e.z, 10, e.chico ? 1.2 : 2); fx.estalla(e.x, e.y + .1, e.z, e.chico ? 6 : 12, { c: [.52, .49, .68], s: .24, v: 5, vy: 5, piso: e.y }); break;
    case 'ruge': sn('ruge'); sac(.35); for (let i = 0; i < 3; i++) fx.pon('aro', e.x, e.y + 1.4, e.z, { s0: .8, s1: 3.6, vida: .4, t: -i * .12, c: Y }); break;
    case 'ola': if (e.n === 0) visto = {}; if (j) { const t = s.noche === 1 ? ['manita', 'dedo', 'puno'][e.n] : ''; if (t && !visto[t]) { visto[t] = 1; cartel(PRESENTA[t], 3.6); } else cartel(`Tanda ${e.n + 1}`, 1.2); son.musica(true, 1); } break;
    case 'jefe': if (j) cartel('La Mano', 1.8); son.musica(j, 1); break;
    case 'fase': if (e.n && j) { cartel(['', 'Se enojó: ahora llama a las chicas', 'Cruza los anillos con el dash'][e.n]); son.musica(true, 2); } break;
    case 'duele': sn('duele'); app.dano = 1; sac(.55); app.tope = .1; vibra([30, 30, 60]); fx.estalla(e.x, e.y + 1, e.z, 9, { c: R, s: .15, piso: e.y }); if (e.fin) { app.lento = 1.2; son.musica(false, 0); } break;
    case 'rompe': sn('rompe'); fx.estalla(e.x, e.y + .3, e.z, 14, { c: [.62, .40, .34], s: .24, v: 3.4, piso: e.y, k: .7, vida: .9 }); break;
    case 'hueso': sn('hueso'); if (j) grito('+1', e.x, e.y + 2.2, e.z); fx.estalla(e.x, e.y + 1, e.z, 8, { f: 'luz', c: [1.4, 1.2, .7], s: .1, g: 0, vy: 2, v: 2 }); break;
    case 'pisa': fx.polvo(e.x, e.y, e.z, 6, .8); break;
    case 'muere': if (e.tipo === 'mano') { app.lento = 1.4; app.sac = 1; app.tope = .22; son.musica(j, 0); fx.pon('estrella', e.x, e.y + 1.5, e.z, { s0: 3, s1: 2, vida: .3, mira: 1, c: B }); for (let i = 0; i < 3; i++) fx.estalla(e.x, e.y + 1 + i * .6, e.z, 14, { c: Y, s: .28, v: 6, vy: 7, piso: 0, vida: 1.1 }); if (j) { grito('¡QUIETA!', e.x, 3.6, e.z, 'g'); vibra([60, 40, 120]); } } else { sn('rompe'); app.tope = Math.max(app.tope, .07); fx.pon('estrella', e.x, e.y + .7, e.z, { s0: 1.5, s1: .9, vida: .18, mira: 1, c: B }); const c = PIEL[e.tipo].mano[0], n = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255); fx.estalla(e.x, e.y + .6, e.z, 12, { c: n, s: .24, v: 5, vy: 5, piso: e.y, vida: .9 }); } break;
    case 'puerta': sn('puerta'); if (j) cartel('La puerta se abrió. Sube la escalera'); sala.salida.visible = true; break;
    case 'placas': if (app.modo === 'juego' && !app.auto) muestraPlacas(); break;
    case 'placa': sn('placa'); if (j) grito(PLACAS[e.id].nombre, e.x, e.y + 2.4, e.z); break;
    case 'noche': limpia(); jarras(); app.negro = 1; if (j) cartel(`Noche ${e.n}. Vienen más y más rápido`); break;
    case 'gana': sn('gana'); break;
  }
}

function simula(dt) {
  const demo = app.modo === 'titulo' || app.auto; let s = app.s, una = true; if (s.fase === 'placa' && !demo) return; const e = demo ? null : ent.lee(); s.ev.length = 0; app.acu += dt;
  while (app.acu >= 1 / 60) { app.acu -= 1 / 60; paso(s, 1 / 60, demo ? piloto(s) : una ? e : { x: e.x, z: e.z }); una = false; s.ev.splice(0).forEach(suceso); if (app.tope > 0 || (s.fase === 'placa' && !demo)) break; }
  if (una && !demo) for (const k of ['tajo', 'muerde', 'dash']) if (e[k]) { s.p.pend = k; s.p.pendT = .24; }
  if (app.modo === 'titulo') { s.p.vida = Math.max(s.p.vida, 3); if (s.fase === 'gano') { s.listo += dt; if (s.listo > 3) { app.s = demoS(); limpia(); jarras(); } } return; }
  if (s.fase === 'gano' || s.fase === 'perdio') { s.listo += dt; if (app.modo === 'juego' && s.listo > 1.5) fin(); }
}
const demoS = () => { const s = nueva(azarInicial()); s.ola = 2; s.pausa = .1; return s; };
function fin() { const s = app.s, g = s.fase === 'gano', seg = Math.round(s.t - s.listo), reloj = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`, m = lee('mejor'); $('f-t').textContent = g ? 'Libre' : 'Atrapada'; let x = g ? `Tres noches y la puerta es tuya. Tiempo: ${reloj}.` : `Llegaste a la noche ${s.noche}${s.m ? `. A La Mano le quedaba ${Math.ceil(s.m.vida / s.m.max * 100)} %` : `, tanda ${s.ola + 1}`}.`; x += ` ${s.bajas} manos menos.`; if (g && (!m || seg < +m)) { guarda('mejor', seg); x += ' Es tu mejor marca.'; } $('f-x').textContent = x; $('f-p').textContent = Object.entries(s.p.mods).map(([k, n]) => PLACAS[k].nombre + (n > 1 ? ' ×' + n : '')).join(', '); $('fin').dataset.g = +g; modo('fin'); }

// ─── Dibujo ─────────────────────────────────────────────────────────────────
function ponActor(a, [clip, t, o], x, y, z, giro, p) { a.anima(clip, t, o); a.pon(x, y, z, giro, p); }
function pinta(dt) { const s = app.s, p = s.p, m = s.m, per = motor.variante.persp, sombras = [[p.x, p.y > 1.2 ? SALA.alto : 0, p.z, .55]];
  const ep = p.est === 'tajo' && p.c > N.tajo[p.n].golpe && p.c < N.tajo[p.n].golpe + .07 ? 1.12 : p.est === 'dash' && p.c < .1 ? .88 : 1; sarna.malla.visible = !(p.inv > 0 && p.est === 'libre' && Math.floor(s.t * 16) % 2); const col = p.est === 'prendida' && (m?.id === p.presa ? { ade: -.42, y: .12, inc: .46 } : { ade: -.35, y: -.55, inc: .30 }); // los dientes tienen que tocar la carne
  ponActor(sarna, verSarna(s, C.sarna), p.x + (col ? Math.sin(p.giro) * col.ade : 0), p.y + (col ? col.y : 0), p.z + (col ? Math.cos(p.giro) * col.ade : 0), p.giro, { ladeo: col ? col.inc : 0, est: ep, golpe: p.est === 'duele' && p.c < .08 ? .8 : p.rabiosa > 0 && Math.floor(s.t * 8) % 2 ? .18 : 0 });
  const ojo = motor.U.uOjo.value, velo = (q, r) => { if (!per) return 0; const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(ojo.x, ojo.z) || 1, f = (dx * ojo.x + dz * ojo.z) / l, c = Math.abs(dx * ojo.z - dz * ojo.x) / l; return f > .3 && c < r ? .62 : 0; };
  mano.malla.visible = !!m; if (m) { const bajo = m.est === 'trabada', hundida = bajo && m.T < 2.4, em = bajo ? (m.c < .3 ? .74 : 1) : m.est === 'salto' && m.c < .12 ? 1.25 : m.est === 'corre' ? .92 : 1; ponActor(mano, verMano(m, C.mano), m.x, m.y, m.z, m.giro, { est: em, golpe: m.fl > .06 ? .85 : 0, ladeo: hundida ? -.5 : 0, hunde: hundida ? .95 : 0, reloj: s.t, corta: m.est === 'salto' || m.est === 'llega' }); mano.u.uVelo.value = velo(m, 1.7);
    if (m.est === 'muere') { const k = Math.min(1, Math.max(0, m.c - 1.8) / .8); mano.malla.scale.multiplyScalar(1 - k); mano.malla.visible = k < 1; } if (mano.malla.visible) sombras.push([m.x + Math.sin(m.giro) * .9, m.y > 1.4 && m.z < 4 && m.x > 10.4 ? SALA.alto : 0, m.z + Math.cos(m.giro) * .9, 1.9 - Math.min(.8, m.y * .12)]); }
  for (const [id, a] of chicos) if (!s.en.some(e => e.id === id)) { a.malla.visible = false; libres.push(a); chicos.delete(id); }
  for (const e of s.en) { let a = chicos.get(e.id); if (!a) { a = libres.pop() || new Actor(motor, M.mano, { apoya: true, raiz: true }); a.viste(M[e.tipo]); a.escala = PIEL_DE[e.tipo]; a.fijo = null; a.clip = null; chicos.set(e.id, a); motor.escena.add(a.malla); } a.malla.visible = e.est !== 'nace' || e.c > 0; const br = e.tipo === 'manita' && e.est === 'ataca' && e.c < .3 ? Math.sin(e.c / .3 * Math.PI) * .8 : 0;
    ponActor(a, verMano(e, C.mano), e.x, e.y + br, e.z, e.giro, { golpe: e.fl > .05 ? .85 : e.est === 'aviso' && Math.floor(s.t * 14) % 2 ? .35 : 0, est: br ? 1.2 : e.est === 'aviso' ? .84 : 1, reloj: s.t, corta: br > 0 || e.est === 'nace' }); a.u.uVelo.value = velo(e, 1); if (a.malla.visible) sombras.push([e.x, e.y > 1.4 && e.z < 4 && e.x > 10.4 ? SALA.alto : 0, e.z, radioS(e)]); }
  motor.manchas = sombras; luzS.p.set(p.x + ojo.x * .8, p.y + 2.4, p.z + ojo.z * .8);
  s.jar.forEach((j, i) => { sala.jarrones[i].visible = !!j.v; }); sala.huesos.forEach((h, i) => { const q = s.hue[i]; h.visible = !!q; if (q) { h.position.set(q.x, q.y + .55 + Math.sin(Math.floor(s.t * 8) * .8) * .1, q.z); h.rotation.set(0, Math.floor(s.t * 8) * .4, .5); } });
  sala.reja.position.y = sala.rejaY + s.puerta * 2.9; sala.luzP.r = s.puerta * 7;
  const f = m && m.vida > 0 ? fuerza(m) : 0, v = motor.variante.sol, k = f === 2 ? [1.35, .85, .35] : [1, 1, 1], u = motor.U.uSol.value; u.set(...v.map((a, i) => u.getComponent(i) + (a * k[i] - u.getComponent(i)) * Math.min(1, dt * 2))); sala.uV.uTinte.value.set(...k); // última fase: el vitral se pone del color de La Mano
  for (const o of s.ondas) if (Math.floor(s.t * 30) % 2) fx.pon('aro', o.x, o.y + .16, o.z, { s0: o.r, s1: o.r, vida: .07, c: [1.25, 1.2, .25] });
  for (const q of s.tiros) q.ola ? fx.pon('luna', q.x, q.y + .7, q.z, { s0: 1.5, s1: 1.5, vida: .03, ry: Math.atan2(q.vx, q.vz) - Math.PI / 2, rx: -1.57, c: Y }) : fx.pon('una', q.x, q.y + .8, q.z, { s0: 1, s1: 1, vida: .03, ry: Math.atan2(q.vx, q.vz), c: q.mio ? Y : R });
  fx.paso(dt);
  // --- cámara: sigue a SARNA con un ojo puesto en la pelea
  const tit = app.modo === 'titulo', par = motor.H > motor.W; let ax = 0, az = 0, n = 0; for (const e of [...s.en, ...(m && m.vida > 0 && m.y < 5 ? [m, m] : [])]) { ax += e.x; az += e.z; n++; } const w = n ? .24 : 0; let cx = p.x + (n ? ax / n - p.x : 0) * w, cz = p.z + (n ? az / n - p.z : 0) * w, cy = p.y * .7 + 1; const lim = (a, b, c) => Math.max(b, Math.min(c, a)); if (per) { cx = lim(cx, 2, 16); cz = lim(cz, 2.5, 13); } else { cx = lim(cx, 5, 13); cz = lim(cz, 4.2, 10); } if (tit) { cx = par ? 8.5 : 7.2; cz = par ? 6.5 : 5.6; cy = par ? -1.6 : 1.9; }
  if (app.fija) [cx, cy, cz] = app.fija; const a = 1 - Math.exp(-dt * 4.5); gBase.x += (cx - gBase.x) * a; gBase.y += (cy - gBase.y) * a; gBase.z += (cz - gBase.z) * a; app.zoom += ((tit ? (par ? .74 : .80) : p.est === 'prendida' ? (par ? 1.02 : 1.34) : par ? .86 : 1.14) - app.zoom) * a; motor.zoom = app.zoomF || app.zoom; motor.altura = per && per < 70 ? .80 : .62;
  app.sac = Math.max(0, app.sac - dt * 2.6); const q = quieto ? 0 : app.sac ** 2 * .5; motor.mira.copy(gBase).add(new T.Vector3((Math.random() - .5) * q, (Math.random() - .5) * q, (Math.random() - .5) * q));
  app.dano = Math.max(0, app.dano - dt * 2.2); app.negro += ((s.fase === 'gano' && !tit ? .12 : 0) - app.negro) * Math.min(1, dt * 3); motor.P.uniforms.uDano.value = app.dano * .7; motor.P.uniforms.uNegro.value = app.negro; if (!tit) hud();
  $('b-muerde').classList.toggle('ya', p.est === 'prendida' || (!!m && m.est === 'trabada')); motor.pinta(app.t);
}
const radioS = (e) => e.tipo === 'puno' ? .85 : .55;
function cuadro(dt, dibuja = true) { app.t += dt; if (app.modo === 'estilos' || app.modo === 'movimiento') { son.tic(); mues.paso(dt); app.negro += -app.negro * Math.min(1, dt * 4); motor.P.uniforms.uNegro.value = app.negro; motor.P.uniforms.uDano.value = 0; if (dibuja) motor.pinta(app.t); return; }
  if (app.modo !== 'pausa' && app.modo !== 'placa') { if (app.lento > 0) app.lento -= dt; const d = app.lento > 0 ? dt * .35 : dt; if (app.tope > 0) app.tope -= dt; else simula(d); son.tic(); if (dibuja) pinta(app.tope > 0 ? dt * .15 : d); } else if (dibuja) { son.tic(); motor.pinta(app.t); } }
let ant = 0, corre = true; function bucle(n) { const dt = Math.min(.05, (n - ant) / 1000); ant = n; if (corre) cuadro(dt); requestAnimationFrame(bucle); }

const alTitulo = () => { app.s = demoS(); limpia(); jarras(); app.negro = 1; modo('titulo'); };
function vitrina(cual) { son.abre(); limpia(); sarna.malla.visible = mano.malla.visible = false; fx.paso(0); app.negro = 1; modo(cual); mues.abre(cual); }
$('jugar').onclick = $('otra').onclick = () => empieza(); $('e-jugar').onclick = () => { mues.cierra(); empieza(); }; $('estilos').onclick = () => vitrina('estilos'); $('movimiento').onclick = () => vitrina('movimiento'); for (const b of document.querySelectorAll('.volver')) b.onclick = () => { mues.cierra(); alTitulo(); };
$('seguir').onclick = () => modo('juego'); $('pausar').onclick = () => modo('pausa'); $('salir').onclick = $('salir2').onclick = alTitulo; $('grande').onclick = () => $('grande').close();
const mudo = (m) => { son.calla(m); guarda('mudo', +m); for (const b of document.querySelectorAll('.mudo')) b.textContent = m ? 'Sonido: no' : 'Sonido: sí'; }; mudo(lee('mudo') === '1'); for (const b of document.querySelectorAll('.mudo')) b.onclick = () => { son.abre(); mudo(!son.mudo); };
ent.alAlgo = (c) => { if (c === 'Escape' || c === 'KeyP') { if (app.modo === 'juego') modo('pausa'); else if (app.modo === 'pausa') modo('juego'); else if (mues?.activo && !$('grande').open) { mues.cierra(); alTitulo(); } } if (/^Digit[123]$/.test(c)) elige(c[5] - 1); if (c === 'KeyM') mudo(!son.mudo); if (c === 'KeyR' && app.modo === 'juego') empieza(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && app.modo === 'juego') modo('pausa'); }); if (ent.tactil) document.body.classList.add('tactil'); addEventListener('touchstart', () => document.body.classList.add('tactil'), { once: true, passive: true });
{ let x = null; $('lienzo').addEventListener('pointerdown', (e) => { if (mues?.activo) x = e.clientX; }); addEventListener('pointermove', (e) => { if (x !== null) { mues.S.giro -= (e.clientX - x) * .008; if (mues.activo === 'estilos') mues.S.giro = Math.max(-.5, Math.min(.5, mues.S.giro)); x = e.clientX; } }); addEventListener('pointerup', () => { x = null; }); addEventListener('resize', () => mues?.activo && mues.encuadra()); }

try {
  const r = await fetch(globalThis.MODELOS || (import.meta.env?.BASE_URL ?? '/') + 'sarna/modelos.json'); if (!r.ok) throw Error('modelos ' + r.status); M = Object.fromEntries((await r.json()).map(m => [m.id, preparaModelo(m, COLORES)])); for (const k in PIEL) if (k !== 'mano') M[k] = conColores(M.mano, { ...COLORES, ...PIEL[k] }); C = { sarna: clipsSarna(M.sarna), mano: clipsMano(M.mano) };
  variante(url.get('estilo') || lee('variante') || 'maqueta'); fx = new Efectos(motor); sala = creaSala(motor); motor.luces.push(luzS); sarna = new Actor(motor, M.sarna, { escala: .95, tapado: true }); mano = new Actor(motor, M.mano, { escala: .82, apoya: true, raiz: true }); OBST.filter(o => o[3]).forEach((o, i) => { const q = new Actor(motor, M.mano, { escala: .30, piedra: true, apoya: true }), n = i ? 12 : 6; q.pose(n, n, 0); q.pon(o[0], SALA.alto + 1.52, o[1], i ? -.3 : .3); }); gBase = new T.Vector3(8, 1, 6.5);
  mues = creaMuestrario(motor, M, C, { variante, alSalir: () => {} }); $('carga').remove(); alTitulo(); if (url.has('jugar')) empieza(+url.get('seed') || 7); if (['estilos', 'movimiento'].includes(url.get('ver'))) vitrina(url.get('ver')); if (!url.has('quieto')) requestAnimationFrame(bucle);
  globalThis.__sarna = { app, motor, variante, sala, empieza, modo, mues, vitrina, cuadro, C, M, elige, chicos, get s() { return app.s; }, auto: (on = true) => { app.auto = on; }, avanza: (seg, f = null) => { for (let i = 0; i < seg * 60; i++) { if (f) { paso(app.s, 1 / 60, f(i)); app.s.ev.splice(0).forEach(suceso); } else cuadro(1 / 60, false); fx.paso(1 / 60); } }, pinta: (dt = 0) => app.modo === 'estilos' || app.modo === 'movimiento' ? cuadro(dt) : pinta(dt), corre: (on) => { corre = on; }, mira: (x, y, z, k = 1) => { app.fija = x == null ? null : [x, y, z]; if (x != null) gBase.set(x, y, z); app.zoomF = x == null ? 0 : k; } };
} catch (e) { console.error(e); $('carga') && ($('carga').textContent = 'No se pudo cargar la sala. Recarga la página.'); }
