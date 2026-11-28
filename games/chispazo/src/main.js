// CHISPAZO: flujo de la partida. Tablero de 6 paneles; cada panel pide una acción con su tiempo.
// Ronda 1: de a uno, con zoom al panel (como microjuegos). Después, 2–3 paneles a la vez (multitarea).
// Con los 6 resueltos: ¡CHISPAZO! (sube el multiplicador, recarga energía y el tablero se baraja). La energía baja sola.
import { SP, EASE, springVars, pop, shake, sleep, after, tick, drive, clamp, reduced } from './motion.js';
import { FX, Finger } from './fx.js';
import { S as sfx, unlock, audio, setSound, haptic } from './audio.js';
import { askMotion } from './sensors.js';
import { MICROS } from './micro/index.js';
import { initFullscreen, autoFs } from './fullscreen.js';

const $ = (s) => document.querySelector(s);
const root = document.documentElement;
const app = $('#app'), board = $('#board'), energyEl = $('#energy');
const fillEl = energyEl.querySelector('.fill'), ghostEl = energyEl.querySelector('.ghost'), track = energyEl.querySelector('.track');
const scoreEl = $('#score'), multEl = $('#mult'), comboEl = $('#combo'), dots = [...document.querySelectorAll('#dots i')];
const fx = new FX($('#fxc'), $('#fxl'));
const finger = new Finger($('#fxl'));
const params = new URLSearchParams(location.search);
springVars();

const store = {
  get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } },
};
const RED = '#ff3148', GOLD = '#f6c04a';
const fmt = (n) => Math.round(n).toLocaleString('es-MX');

// ── Aviso corto ──
let toastT = null;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  t.animate([{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], SP.pop);
  if (toastT) toastT.left = 0;
  toastT = after(3200, () => { t.hidden = true; });
}
initFullscreen($('#btn-fs'), toast);

// ── Estado ──
const G = {
  phase: 'title', energy: 1, eShow: 1, ghost: 1, ghostWait: 0, score: 0, shown: 0, mult: 1, round: 0,
  combo: 0, maxCombo: 0, tasks: 0, acts: 0, cool: 0, busy: false, focus: null, heartT: 0, attT: 1,
  auto: false, rec: false, perfT: 0, perfN: 0, strikes: 0,
  best: +store.get('chispazo.best', 0) || 0,
};
const conc = () => [1, 2, 2, 3][Math.min(G.round, 3)];
const speed = () => Math.max(.58, .92 ** G.round);
const drain = () => .03 + G.round * .006;

// ── Calidad liviana: si el teléfono no sostiene ~42 cuadros, menos brillo y menos partículas ──
function setLite(on) { fx.lite = on; root.classList.toggle('lite', on); }
if (params.get('lite') === '1') setLite(true);
function perf(dt) {
  if (fx.lite || params.get('hd') === '1' || G.rec) return;
  G.perfT += dt; G.perfN++;
  if (G.perfT < 2) return;
  const avg = G.perfT / G.perfN; G.perfT = 0; G.perfN = 0;
  G.strikes = avg > .024 ? G.strikes + 1 : 0;
  if (G.strikes >= 2) setLite(true);
}

// ── Paneles ──
const DONE = '<svg viewBox="-50 -50 100 100" aria-hidden="true"><circle class="d-h" r="36"/><circle class="d-bg" r="36" pathLength="100" stroke-dasharray="100"/><path class="d-ck" d="M-15 1-4 12 17-11" pathLength="100" stroke-dasharray="100"/></svg>';
const panels = Array.from({ length: 6 }, (_, i) => {
  const el = document.createElement('div');
  el.className = 'panel';
  el.innerHTML = `<div class="face"><div class="ph"><span class="pn">0${i + 1}</span><span class="pt"></span><i class="led"></i></div><div class="pb"></div><i class="ga"></i></div>`
    + `<svg class="timer" aria-hidden="true"><path class="tb"/><path class="tf"/><g class="tk"><circle class="th" r="7"/><circle class="ts" r="2.4"/></g></svg><div class="done">${DONE}</div>`;
  board.appendChild(el);
  const q = (s) => el.querySelector(s);
  return {
    i, el, face: q('.face'), pb: q('.pb'), pt: q('.pt'), led: q('.led'), ga: q('.ga'),
    tb: q('.tb'), tf: q('.tf'), tk: q('.tk'), tsvg: q('.timer'), doneEl: q('.done'),
    micro: null, state: 'idle', inst: null, t: 0, dur: 1, geo: null, hurry: false, tickT: 0,
  };
});
const syncDots = () => { const n = panels.filter((p) => p.state === 'cleared').length; dots.forEach((d, i) => d.classList.toggle('on', i < n)); };

function assign(p, m) {
  p.micro = m; p.state = 'idle';
  p.doneEl.getAnimations({ subtree: true }).forEach((x) => x.cancel());
  p.el.classList.remove('active', 'cleared', 'cool', 'hurry', 'focused');
  p.pt.textContent = m.name;
  m.build(p.pb);
}
function pickMicros() {
  const a = MICROS.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, 6);
}
/** Baraja el tablero: cada panel gira sobre sí mismo en ola y muestra su microjuego nuevo. */
async function reshuffle(anim = true, picks = pickMicros()) {
  if (!anim || reduced) { panels.forEach((p, i) => assign(p, picks[i])); syncDots(); return; }
  await Promise.all(panels.map((p, i) => {
    const a1 = p.el.animate([{ transform: 'perspective(900px) rotateY(0)' }, { transform: 'perspective(900px) rotateY(90deg)' }], { duration: 150, delay: i * 70, easing: EASE.in, fill: 'forwards' });
    return a1.finished.then(() => {
      assign(p, picks[i]); sfx.flip(i); syncDots();
      const a2 = p.el.animate([{ transform: 'perspective(900px) rotateY(-90deg)' }, { transform: 'perspective(900px) rotateY(0)' }], SP.pop);
      a1.cancel();
      return a2.finished;
    });
  }));
}

// ── Mecha: el contorno se consume desde arriba al centro, en sentido del reloj ──
function timerPath(p) {
  const w = p.el.offsetWidth, h = p.el.offsetHeight;
  const r = Math.min(parseFloat(getComputedStyle(p.face).borderTopLeftRadius) || 16, w / 2, h / 2);
  p.tsvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const d = `M${w / 2},0H${w - r}A${r},${r} 0 0 1 ${w},${r}V${h - r}A${r},${r} 0 0 1 ${w - r},${h}H${r}A${r},${r} 0 0 1 0,${h - r}V${r}A${r},${r} 0 0 1 ${r},0Z`;
  p.tb.setAttribute('d', d); p.tf.setAttribute('d', d);
  const q = Math.PI * r / 2, L = 2 * (w + h) - 8 * r + 4 * q;
  p.geo = { w, h, r, q, L };
  p.tb.style.strokeDasharray = p.tf.style.strokeDasharray = `${L} ${L}`;
}
/** Punto del contorno a la distancia s (geometría del rectángulo redondeado, sin getPointAtLength). */
function perim({ w, h, r, q }, s) {
  const seg = [
    [w / 2 - r, (t) => [w / 2 + t, 0]],
    [q, (t) => { const a = -Math.PI / 2 + t / r; return [w - r + Math.cos(a) * r, r + Math.sin(a) * r]; }],
    [h - 2 * r, (t) => [w, r + t]],
    [q, (t) => { const a = t / r; return [w - r + Math.cos(a) * r, h - r + Math.sin(a) * r]; }],
    [w - 2 * r, (t) => [w - r - t, h]],
    [q, (t) => { const a = Math.PI / 2 + t / r; return [r + Math.cos(a) * r, h - r + Math.sin(a) * r]; }],
    [h - 2 * r, (t) => [0, h - r - t]],
    [q, (t) => { const a = Math.PI + t / r; return [r + Math.cos(a) * r, r + Math.sin(a) * r]; }],
    [w / 2 - r, (t) => [r + t, 0]],
  ];
  for (const [len, f] of seg) { if (s <= len) return f(Math.max(0, s)); s -= len; }
  return [w / 2, 0];
}
function drawTimer(p, f) {
  const g = p.geo, s = g.L * f;
  p.tb.style.strokeDashoffset = p.tf.style.strokeDashoffset = g.L - s;
  const [x, y] = perim(g, s);
  p.tk.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; // transform: repinta sin layout
}

// ── Cámara: el panel activo vuela al centro del tablero ──
function zoomGeom(p) {
  const br = board.getBoundingClientRect(), pw = p.el.offsetWidth, ph = p.el.offsetHeight;
  const px = br.left + p.el.offsetLeft + pw / 2, py = br.top + p.el.offsetTop + ph / 2;
  const s = Math.min(br.width * .97 / pw, br.height * .95 / ph, 2.7);
  return {
    to: `translate(${br.left + br.width / 2 - px}px, ${br.top + br.height / 2 - py}px) scale(${s})`,
    rect: { left: br.left + br.width / 2 - pw * s / 2, top: br.top + br.height / 2 - ph * s / 2, width: pw * s, height: ph * s },
  };
}
function zoomIn(p) {
  const z = zoomGeom(p);
  G.focus = p; board.classList.add('focus'); p.el.classList.add('focused');
  p.el.style.zIndex = 5; p.el.style.transform = z.to;
  p.el.animate([{ transform: 'none' }, { transform: z.to }], SP.snap);
  sfx.whoosh(true);
  return z.rect;
}
function zoomOut(p) {
  const from = p.el.style.transform;
  p.el.style.transform = ''; G.focus = null;
  board.classList.remove('focus'); p.el.classList.remove('focused');
  sfx.whoosh(false);
  return p.el.animate([{ transform: from }, { transform: 'none' }], SP.pop).finished.then(() => { p.el.style.zIndex = ''; }, () => { p.el.style.zIndex = ''; });
}

// ── Activar y resolver paneles ──
function ctxFor(p) {
  return {
    level: G.round, multi: conc() > 1, S: sfx, haptic,
    spark: (x, y, n = 5) => fx.burst(x, y, { n, sp: 220, kind: 'tick' }),
    win: (x, y) => resolve(p, true, x, y),
    fail: (x, y, msg) => resolve(p, false, x, y, msg),
  };
}
function activate(p) {
  const m = p.micro, multi = conc() > 1;
  const base = typeof m.dur === 'function' ? m.dur(G.round) : m.dur;
  p.state = 'active'; p.hurry = false; p.tickT = 0;
  p.dur = base * speed() * (multi ? 1.35 : 1);
  p.el.classList.add('active'); p.el.classList.remove('cool');
  board.classList.toggle('multi', multi);
  timerPath(p); drawTimer(p, 1);
  let rect;
  if (!multi) { rect = zoomIn(p); p.t = -.4; } else { rect = p.el.getBoundingClientRect(); p.t = -.3; }
  fx.shout(multi && m.verbMulti || m.verb, rect, { small: multi });
  sfx.slam(); haptic(12);
  p.inst = m.start(p.pb, ctxFor(p));
}
const WIN_HI = ['PERFECTO', 'IMPECABLE', 'VOLADO'], WIN_MID = ['BIEN', 'LIMPIO', 'ESO'], WIN_LO = ['JUSTO', 'AL PELO', 'POR POCO'];
const FAIL = ['FALLO', 'NO', 'CASI'];
const pick = (a) => a[(Math.random() * a.length) | 0];
const flashFace = (p, bad) => { p.ga.classList.toggle('bad', !!bad); p.ga.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, easing: EASE.out }); };

function resolve(p, ok, x, y, msg) {
  if (p.state !== 'active' || G.phase !== 'play') return;
  p.inst?.stop?.(); p.inst = null; finger.press(false);
  const r = p.el.getBoundingClientRect();
  if (x == null) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
  const timeout = p.t >= p.dur, multi = conc() > 1;
  const frac = ok && p.micro.winOnTimeout ? 1 : clamp(1 - Math.max(0, p.t) / p.dur);
  p.el.classList.remove('active', 'hurry');
  if (ok) {
    G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); G.tasks++;
    const pts = Math.round((100 + 120 * frac) * G.mult * (1 + Math.min(G.combo - 1, 10) * .1) / 10) * 10;
    G.score += pts;
    G.energy = Math.min(1, G.energy + .08 + .07 * frac); flashBar();
    p.state = 'cleared'; p.el.classList.add('cleared'); syncDots();
    stamp(p); flashFace(p);
    fx.burst(x, y, { n: multi ? 14 : 22, sp: 420 }); fx.ring(x, y, { r1: multi ? 80 : 120 });
    fx.sticker(x, y - 8, p.micro.winMsg || pick(frac > .55 ? WIN_HI : frac > .25 ? WIN_MID : WIN_LO), 'ok', multi ? .85 : 1);
    fx.float(x, y + 26, '+' + pts, scoreEl, () => pop(scoreEl, 1.22));
    sfx.win(G.combo); haptic(18);
    showCombo();
  } else {
    G.combo = 0; showCombo();
    loseEnergy(.15);
    p.state = 'cool'; p.el.classList.add('cool');
    flashFace(p, true); glitch(p);
    fx.burst(x, y, { n: 12, sp: 300, kind: 'bad' });
    fx.sticker(x, y, msg || (timeout ? 'TARDE' : pick(FAIL)), 'bad', multi ? .9 : 1);
    fx.flash(RED, .14); shake(app, 9);
    sfx.fail(); haptic([40, 30, 70]);
    after(1200, () => { if (p.state === 'cool') assign(p, p.micro); });
  }
  if (G.focus === p) {
    G.busy = true;
    after(ok ? 430 : 560, () => zoomOut(p).then(() => { G.busy = false; G.cool = .3; }));
  } else G.cool = Math.max(G.cool, .35);
  if (G.energy <= 0) return gameOver();
  if (panels.every((q) => q.state === 'cleared')) { G.busy = true; after(G.focus ? 950 : 500, activation); }
}
/** Sello del panel resuelto: el aro y la palomita se dibujan. */
function stamp(p) {
  const [h, c, k] = p.doneEl.querySelectorAll('circle, path');
  const all = [
    p.doneEl.animate([{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { ...SP.pop, fill: 'both' }),
    c.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 360, easing: EASE.out, fill: 'both' }),
    k.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 300, delay: 140, easing: EASE.out, fill: 'both' }),
    h.animate([{ opacity: 0 }, { opacity: .14 }], { duration: 400, fill: 'both' }),
  ];
  // terminadas, se sueltan: el final es el reposo del CSS (.panel.cleared .done) y una animación con fill que queda
  // viva deja el sello en su propia capa para siempre (cada capa se paga en cada cuadro)
  Promise.all(all.map((a) => a.finished)).then(() => all.forEach((a) => a.cancel()), () => {});
}
function glitch(p) {
  p.face.animate([
    { transform: 'none', clipPath: 'inset(0 0 0 0)' },
    { transform: 'translateX(-6px) skewX(-6deg)', clipPath: 'inset(18% 0 46% 0)', offset: .2 },
    { transform: 'translateX(5px)', clipPath: 'inset(58% 0 8% 0)', offset: .45 },
    { transform: 'translateX(-2px)', clipPath: 'inset(0 0 0 0)', offset: .7 },
    { transform: 'none', clipPath: 'inset(0 0 0 0)' },
  ], { duration: 320, easing: 'steps(8)' });
}

// ── ¡CHISPAZO! ──
async function activation() {
  if (G.phase !== 'play') return;
  G.busy = true; G.acts++; G.mult++; G.round++;
  sfx.activation(G.mult);
  panels.forEach((p, i) => {
    p.face.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)', offset: .35 }, { transform: 'scale(1)' }], { duration: 460, delay: i * 65, easing: EASE.out });
    p.ga.classList.remove('bad');
    p.ga.animate([{ opacity: 0 }, { opacity: 1, offset: .35 }, { opacity: 0 }], { duration: 520, delay: i * 65, easing: EASE.out });
  });
  await sleep(430);
  if (G.phase !== 'play') return;
  const br = board.getBoundingClientRect(), cx = br.left + br.width / 2, cy = br.top + br.height / 2;
  fx.flash(GOLD, .3); fx.burst(cx, cy, { n: 60, sp: 950 });
  fx.ring(cx, cy, { r1: Math.max(innerWidth, innerHeight) * .75, t: .7, w: 2 }); fx.ring(cx, cy, { r1: 200, t: .5, w: 1.5 });
  fx.mega('CHISPAZO', `×${G.mult}`);
  shake(app, 12, 440); haptic([30, 40, 90]);
  multEl.querySelector('span').textContent = '×' + G.mult;
  multEl.animate([{ transform: 'perspective(200px) rotateX(-180deg) scale(1.5)' }, { transform: 'none' }], SP.wob);
  G.energy = Math.min(1, G.energy + .3); flashBar();
  await sleep(1150);
  if (G.phase !== 'play') return;
  await reshuffle(true);
  G.busy = false; G.cool = .5;
}

// ── Energía ──
function loseEnergy(d) {
  const from = G.energy; G.energy = Math.max(0, G.energy - d); G.ghostWait = .45;
  const r = track.getBoundingClientRect();
  let s;
  if (vertBar) { // acostado la barra es vertical y se llena desde abajo
    const h = r.height - 4, y0 = r.bottom - 2 - h * G.energy, y1 = r.bottom - 2 - h * from;
    s = fx.node('shard', '', r.left + r.width / 2, (y0 + y1) / 2, r.width - 4, Math.max(4, y0 - y1));
  } else {
    const w = r.width - 4, x0 = r.left + 2 + w * G.energy, x1 = r.left + 2 + w * from;
    s = fx.node('shard', '', (x0 + x1) / 2, r.top + r.height / 2, Math.max(4, x1 - x0), r.height - 4);
  }
  s.style.background = RED; s.style.borderRadius = '6px'; s.style.boxShadow = `0 0 10px ${RED}`;
  const dx = (Math.random() - .5) * 70;
  s.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, 80px) rotate(${dx * .6}deg) scale(.7)`, opacity: 0 }], { duration: 620, easing: EASE.in, fill: 'forwards' }).finished.then(() => s.remove(), () => s.remove());
  shake(energyEl, 5, 240);
}
function flashBar() { fillEl.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 420, easing: EASE.out }); }
function showCombo() {
  if (G.combo >= 2) { comboEl.hidden = false; comboEl.textContent = `COMBO ×${G.combo}`; pop(comboEl, 1.3); } else comboEl.hidden = true;
}

// ── Bucle ──
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (G.rec) drive(dt * 1000);
  tick(dt);
  if (G.phase === 'play') { update(dt); perf(dt); } else if (G.phase === 'title') attract(dt);
  hud(dt);
  fx.update(dt); fx.draw();
  if (G.rec) drive(0); // lo creado en este cuadro queda congelado hasta el próximo (no corre en tiempo real)
  requestAnimationFrame(frame);
}
function update(dt) {
  G.energy -= drain() * dt * (G.busy ? .25 : 1) * (G.rec ? 0 : 1);
  if (G.energy <= 0) { G.energy = 0; return gameOver(); }
  for (const p of panels) {
    if (p.state !== 'active') continue;
    p.t += dt;
    p.inst?.update?.(dt);
    if (p.state !== 'active') continue; // se resolvió adentro
    drawTimer(p, clamp(1 - Math.max(0, p.t) / p.dur));
    if (p.dur - p.t < 1.1 && !p.hurry) { p.hurry = true; p.el.classList.add('hurry'); }
    if (p.hurry && (p.tickT -= dt) <= 0) { sfx.tick(); p.tickT = .2; }
    if (p.t >= p.dur) resolve(p, !!p.micro.winOnTimeout);
  }
  if (G.phase !== 'play') return;
  if (G.auto) autopilot(dt);
  G.cool -= dt;
  const active = panels.filter((p) => p.state === 'active').length;
  if (!G.busy && G.cool <= 0 && active < conc()) {
    const cand = panels.filter((p) => p.state === 'idle');
    if (cand.length) { activate(cand[(Math.random() * cand.length) | 0]); G.cool = conc() > 1 ? 1.1 * speed() : 0; }
  }
}
/** Piloto automático: juega el panel activo más urgente con el dedo fantasma. */
let botPanel = null;
function autopilot(dt) {
  const act = panels.filter((p) => p.state === 'active' && p.inst?.auto && !p.micro.winOnTimeout && p.t > -.15);
  const p = act.sort((a, b) => (a.dur - a.t) - (b.dur - b.t))[0];
  if (p !== botPanel) { finger.press(false); botPanel = p; }
  finger.show(!!p);
  if (p) p.inst.auto(dt, finger);
}
let shownScore = -1, shownE = -1, shownG = -1, vertBar = false;
/** ¿La barra de energía está parada (HUD en columna, teléfono acostado)? Se mide al cambiar el tamaño. */
function syncBar() {
  const v = track.offsetHeight > track.offsetWidth;
  if (v !== vertBar) { vertBar = v; shownE = shownG = -1; fillEl.style.transform = ghostEl.style.transform = ''; }
}
function hud(dt) {
  G.eShow += (G.energy - G.eShow) * Math.min(1, dt * 12);
  if ((G.ghostWait -= dt) <= 0) G.ghost = Math.max(G.eShow, G.ghost - dt * .5);
  if (G.ghost < G.eShow) G.ghost = G.eShow;
  // solo se escribe en el DOM lo que cambió (nada de layout por cuadro)
  const e = Math.round(G.eShow * 1000), g = Math.round(G.ghost * 1000);
  const ax = vertBar ? 'scaleY' : 'scaleX';
  if (e !== shownE) { shownE = e; fillEl.style.transform = `${ax}(${e / 1000})`; }
  if (g !== shownG) { shownG = g; ghostEl.style.transform = `${ax}(${g / 1000})`; }
  const low = G.phase === 'play' && G.energy < .25;
  if (low !== energyEl.classList.contains('low')) energyEl.classList.toggle('low', low);
  if (low && (G.heartT -= dt) <= 0) { sfx.heart(); G.heartT = .5 + G.energy * 3; }
  G.shown += (G.score - G.shown) * Math.min(1, dt * 7);
  if (Math.abs(G.score - G.shown) < .5) G.shown = G.score;
  const s = Math.round(G.shown);
  if (s !== shownScore) { shownScore = s; scoreEl.textContent = fmt(s); }
}
/** En el título, los paneles «respiran»: uno se enciende de vez en cuando. */
function attract(dt) {
  if ((G.attT -= dt) > 0) return;
  G.attT = 1.1 + Math.random() * .8;
  const p = panels[(Math.random() * 6) | 0];
  p.ga.classList.remove('bad');
  p.ga.animate([{ opacity: 0 }, { opacity: .55, offset: .3 }, { opacity: 0 }], { duration: 900, easing: EASE.out });
}

// ── Pantallas ──
function showScreen(el) {
  el.hidden = false;
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: EASE.out });
  el.querySelector('.card').animate([{ transform: 'translateY(30px) scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], SP.pop);
}
function hideScreen(el) {
  if (el.hidden) return Promise.resolve();
  return el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: EASE.in }).finished.then(() => { el.hidden = true; });
}
function reset() {
  Object.assign(G, { energy: 1, eShow: 1, ghost: 1, score: 0, shown: 0, mult: 1, round: 0, combo: 0, maxCombo: 0, tasks: 0, acts: 0, cool: .6, busy: true, focus: null });
  multEl.querySelector('span').textContent = '×1'; comboEl.hidden = true;
  fx.clear();
  for (const p of panels) { p.inst?.stop?.(); p.inst = null; p.el.style.transform = ''; p.el.style.zIndex = ''; }
  board.classList.remove('focus', 'multi');
}
async function startGame() {
  askMotion(); autoFs(); unlock(); // los tres necesitan el gesto: antes de cualquier await
  reset();
  sfx.slam();
  await Promise.all([hideScreen($('#title')), hideScreen($('#over')), hideScreen($('#pause'))]);
  G.phase = 'play';
  await reshuffle(true);
  G.busy = false; G.cool = .3;
}
function gameOver() {
  if (G.phase !== 'play') return;
  G.phase = 'over';
  for (const p of panels) { p.inst?.stop?.(); p.inst = null; p.el.classList.remove('active', 'hurry'); }
  if (G.focus) zoomOut(G.focus);
  board.classList.remove('focus', 'multi'); finger.show(false);
  sfx.over(); haptic([80, 60, 140]); shake(app, 10, 480);
  panels.forEach((p, i) => p.face.animate([{ opacity: 1 }, { opacity: .3, offset: .3 }, { opacity: 1 }], { duration: 700, delay: i * 60 }));
  const isBest = G.score > G.best;
  if (isBest) { G.best = G.score; store.set('chispazo.best', G.best); }
  $('#best').textContent = fmt(G.best);
  $('#newbest').hidden = !isBest;
  $('#st-tasks').textContent = G.tasks; $('#st-acts').textContent = G.acts; $('#st-combo').textContent = G.maxCombo;
  after(650, () => {
    showScreen($('#over'));
    const f = $('#final'), target = G.score;
    let k = 0;
    const roll = () => { k = Math.min(1, k + 1 / 54); f.textContent = fmt(target * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(roll); else pop(f, 1.15); };
    requestAnimationFrame(roll);
  });
}
function pause() {
  if (G.phase !== 'play') return;
  G.phase = 'pause'; showScreen($('#pause'));
}
function resume() { hideScreen($('#pause')).then(() => { if (G.phase === 'pause') G.phase = 'play'; last = performance.now(); }); }

$('#btn-play').addEventListener('click', startGame);
$('#btn-again').addEventListener('click', startGame);
$('#btn-restart').addEventListener('click', startGame);
$('#btn-pause').addEventListener('click', () => { sfx.click(); pause(); });
$('#btn-resume').addEventListener('click', () => { unlock(); sfx.click(); resume(); });
const soundBtn = $('#btn-sound');
const syncSound = () => { soundBtn.textContent = audio.on ? 'SONIDO · SÍ' : 'SONIDO · NO'; };
soundBtn.addEventListener('click', () => { setSound(!audio.on); syncSound(); unlock(); sfx.click(); });
syncSound();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
document.addEventListener('pointerdown', unlock, { once: true });

// ── Reacomodo animado al girar o cambiar el tamaño (FLIP) ──
let rects = null;
const measure = () => panels.map((p) => ({ x: p.el.offsetLeft + p.el.offsetWidth / 2, y: p.el.offsetTop + p.el.offsetHeight / 2, w: p.el.offsetWidth, h: p.el.offsetHeight }));
function onResize() {
  syncBar();
  const old = rects; rects = measure();
  if (old && !reduced) {
    panels.forEach((p, i) => {
      if (p === G.focus) return;
      const o = old[i], n = rects[i], dx = o.x - n.x, dy = o.y - n.y, sx = o.w / n.w, sy = o.h / n.h;
      if (Math.abs(dx) + Math.abs(dy) < 2 && Math.abs(sx - 1) + Math.abs(sy - 1) < .02) return;
      p.el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }, { transform: 'none' }], { ...SP.soft, delay: i * 25, fill: 'backwards' });
    });
  }
  if (G.focus) G.focus.el.style.transform = zoomGeom(G.focus).to;
  for (const p of panels) if (p.state === 'active') timerPath(p);
}
let rzT = 0;
addEventListener('resize', () => { cancelAnimationFrame(rzT); rzT = requestAnimationFrame(onResize); });

// ── Vitrina (la grabación de la portada): falta un panel para el chispazo y juega el piloto ──
async function showcase() {
  G.rec = true; G.auto = true;
  for (const id of ['title', 'over', 'pause']) $('#' + id).hidden = true;
  reset();
  const byId = Object.fromEntries(MICROS.map((m) => [m.id, m]));
  await reshuffle(false, ['palancas', 'perilla', 'repite', 'machaca', 'cables', 'deslizador'].map((id) => byId[id]));
  panels.forEach((p, i) => { if (i !== 4) { p.state = 'cleared'; p.el.classList.add('cleared'); stamp(p); } });
  syncDots();
  G.score = G.shown = 1840; G.combo = 5; showCombo();
  G.phase = 'play'; G.busy = false; G.cool = .2;
}

// ── Arranque ──
reshuffle(false);
rects = measure(); syncBar();
$('#best').textContent = fmt(G.best);
requestAnimationFrame(frame);
if (params.get('vitrina') === '1') showcase(); else showScreen($('#title'));

// Para probar desde la consola o Playwright
window.__chispazo = {
  G, panels, start: startGame, activation, showcase,
  auto(on = true) { G.auto = on; if (!on) finger.show(false); },
  rec(on = true) { G.rec = on; },
  lite: setLite,
  win(i) { const p = i == null ? panels.find((q) => q.state === 'active') : panels[i]; if (p) resolve(p, true); },
  fail(i) { const p = i == null ? panels.find((q) => q.state === 'active') : panels[i]; if (p) resolve(p, false); },
  clearAll() { for (const p of panels) if (p.state !== 'cleared') { p.state = 'active'; resolve(p, true); } },
};
