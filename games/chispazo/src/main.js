// CHISPAZO: flujo de la partida. Tablero de 6 paneles; cada panel pide una acción con su tiempo.
// Ronda 1: de a uno, con zoom al panel (como microjuegos). Después, 2–3 paneles a la vez (multitarea).
// Con los 6 resueltos: ¡CHISPAZO! (sube el multiplicador, recarga energía y el tablero se baraja). La energía baja sola.
import { SP, EASE, springVars, pop, shake, wait, clamp, reduced } from './motion.js';
import { FX } from './fx.js';
import { S as sfx, unlock, audio, setSound, haptic } from './audio.js';
import { askMotion } from './sensors.js';
import { MICROS } from './micro/index.js';
import { initFullscreen, autoFs } from './fullscreen.js';

const $ = (s) => document.querySelector(s);
const root = document.documentElement;
const app = $('#app'), board = $('#board'), energyEl = $('#energy'), track = energyEl.querySelector('.track');
const scoreEl = $('#score'), multEl = $('#mult'), comboEl = $('#combo');
const fx = new FX($('#fxc'), $('#fxl'));
springVars();

const store = {
  get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } },
};
const css = (n) => getComputedStyle(root).getPropertyValue(n).trim();

// ── Aviso corto ──
let toastT = 0;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  t.animate([{ transform: 'translateY(20px)', opacity: 0 }, { transform: 'none', opacity: 1 }], SP.pop);
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3200);
}
initFullscreen($('#btn-fs'), toast);

// ── Estilos (demo: neo, pop, mix) ──
const THEME = { neo: '#202328', pop: '#f2ede3', mix: '#1b1d21' };
function setStyle(s, anim) {
  if (!THEME[s]) s = 'mix';
  root.dataset.style = s; store.set('chispazo.style', s);
  document.querySelector('meta[name=theme-color]').setAttribute('content', THEME[s]);
  document.querySelectorAll('.styleseg button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.s === s)));
  if (anim) {
    panels.forEach((p, i) => p.face.animate([{ transform: 'scale(.9) rotate(-2deg)', opacity: .4 }, { transform: 'none', opacity: 1 }], { ...SP.pop, delay: i * 40, fill: 'backwards' }));
    if (G.phase === 'play') for (const p of panels) if (p.state === 'active') timerPath(p);
  }
}
document.querySelectorAll('.styleseg button').forEach((b) => {
  b.setAttribute('role', 'radio');
  b.addEventListener('click', () => { unlock(); setStyle(b.dataset.s, true); sfx.click(1.2); pop(b, 1.1); });
});

// ── Estado ──
const G = {
  phase: 'title', energy: 1, eShow: 1, ghost: 1, ghostWait: 0, score: 0, shown: 0, mult: 1, round: 0,
  combo: 0, maxCombo: 0, tasks: 0, acts: 0, cool: 0, busy: false, focus: null, heartT: 0, attT: 1,
  best: +store.get('chispazo.best', 0) || 0,
};
const conc = () => [1, 2, 2, 3][Math.min(G.round, 3)];
const speed = () => Math.max(.58, .92 ** G.round);
const drain = () => .03 + G.round * .006;

// ── Paneles ──
const DONE = '<svg viewBox="-50 -50 100 100" aria-hidden="true"><circle class="d-sh" r="38" cx="4" cy="5"/><circle class="d-bg" r="38"/><path class="d-ck" d="M-17 1-4 14 19-12"/></svg>';
const panels = Array.from({ length: 6 }, (_, i) => {
  const el = document.createElement('div');
  el.className = 'panel';
  el.innerHTML = `<div class="face"><div class="ph"><span class="pn">0${i + 1}</span><span class="pt"></span><i class="led"></i></div><div class="pb"></div></div>`
    + `<svg class="timer" aria-hidden="true"><path class="tb"/><path class="tf"/><circle class="ts" r="3.4"/></svg><div class="done">${DONE}</div>`;
  board.appendChild(el);
  return {
    i, el, face: el.querySelector('.face'), pb: el.querySelector('.pb'), pt: el.querySelector('.pt'), led: el.querySelector('.led'),
    tb: el.querySelector('.tb'), tf: el.querySelector('.tf'), ts: el.querySelector('.ts'), tsvg: el.querySelector('.timer'), doneEl: el.querySelector('.done'),
    micro: null, state: 'idle', inst: null, t: 0, dur: 1, len: 1, hurry: false, tickT: 0,
  };
});

function assign(p, m) {
  p.micro = m; p.state = 'idle';
  p.doneEl.getAnimations().forEach((x) => x.cancel());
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
async function reshuffle(anim = true) {
  const picks = pickMicros();
  if (!anim || reduced) { panels.forEach((p, i) => assign(p, picks[i])); return; }
  await Promise.all(panels.map((p, i) => {
    const a1 = p.el.animate([{ transform: 'perspective(900px) rotateY(0)' }, { transform: 'perspective(900px) rotateY(90deg)' }], { duration: 150, delay: i * 70, easing: EASE.in, fill: 'forwards' });
    return a1.finished.then(() => {
      assign(p, picks[i]); sfx.flip(i);
      const a2 = p.el.animate([{ transform: 'perspective(900px) rotateY(-90deg)' }, { transform: 'perspective(900px) rotateY(0)' }], SP.pop);
      a1.cancel();
      return a2.finished;
    });
  }));
}

// ── Temporizador: mecha alrededor del panel que se consume desde arriba ──
function timerPath(p) {
  const w = p.el.offsetWidth, h = p.el.offsetHeight;
  const r = Math.min(parseFloat(getComputedStyle(p.face).borderTopLeftRadius) || 16, w / 2, h / 2);
  p.tsvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const d = `M${w / 2},0H${w - r}A${r},${r} 0 0 1 ${w},${r}V${h - r}A${r},${r} 0 0 1 ${w - r},${h}H${r}A${r},${r} 0 0 1 0,${h - r}V${r}A${r},${r} 0 0 1 ${r},0Z`;
  p.tb.setAttribute('d', d); p.tf.setAttribute('d', d);
  p.len = p.tf.getTotalLength();
  p.tb.style.strokeDasharray = p.tf.style.strokeDasharray = `${p.len} ${p.len}`;
}
function drawTimer(p, f) {
  const off = p.len * (1 - f);
  p.tb.style.strokeDashoffset = p.tf.style.strokeDashoffset = off;
  const pt = p.tf.getPointAtLength(Math.max(0, p.len * f - .01));
  p.ts.setAttribute('cx', pt.x); p.ts.setAttribute('cy', pt.y);
  p.ts.setAttribute('r', 3 + Math.random() * 1.6);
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
    spark: (x, y, n = 6) => fx.burst(x, y, { n, sp: 240, kind: 'tick' }),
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
  if (!multi) { rect = zoomIn(p); p.t = -.4; } else { rect = p.el.getBoundingClientRect(); p.t = -.3; pop(p.face, 1.06); }
  fx.shout(m.verb, rect, { small: multi });
  sfx.slam(); haptic(12);
  p.inst = m.start(p.pb, ctxFor(p));
}
const WIN_HI = ['¡VOLADO!', '¡CRACK!', '¡PERFECTO!'], WIN_MID = ['¡BIEN!', '¡ESO!', '¡ZAS!'], WIN_LO = ['¡JUSTO!', '¡UF!', '¡AL PELO!'];
const FAIL = ['¡NO!', '¡UPS!', '¡FALLO!'];
const pick = (a) => a[(Math.random() * a.length) | 0];

function resolve(p, ok, x, y, msg) {
  if (p.state !== 'active' || G.phase !== 'play') return;
  p.inst?.stop?.(); p.inst = null;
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
    p.state = 'cleared'; p.el.classList.add('cleared');
    p.doneEl.animate([{ transform: 'scale(2.4) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1) rotate(-8deg)', opacity: 1 }], { ...SP.wob, fill: 'both' });
    p.face.animate([{ filter: 'brightness(1.9)' }, { filter: 'none' }], { duration: 320, easing: EASE.out });
    fx.burst(x, y, { n: multi ? 18 : 28, sp: 440 }); fx.ring(x, y, { r1: multi ? 80 : 120 });
    fx.sticker(x, y - 8, p.micro.winMsg || pick(frac > .55 ? WIN_HI : frac > .25 ? WIN_MID : WIN_LO), 'ok', multi ? .8 : 1);
    fx.float(x, y + 24, '+' + pts, scoreEl, () => { pop(scoreEl, 1.25); });
    sfx.win(G.combo); haptic(18);
    showCombo();
  } else {
    G.combo = 0; showCombo();
    loseEnergy(.15);
    p.state = 'cool'; p.el.classList.add('cool');
    fx.burst(x, y, { n: 16, sp: 320, kind: 'bad' });
    fx.sticker(x, y, msg || (timeout ? '¡TARDE!' : pick(FAIL)), 'bad', multi ? .85 : 1);
    fx.flash(css('--bad'), .2); shake(app, 10); glitch(p);
    sfx.fail(); haptic([40, 30, 70]);
    setTimeout(() => { if (p.state === 'cool') { assign(p, p.micro); } }, 1200);
  }
  if (G.focus === p) {
    G.busy = true;
    setTimeout(() => zoomOut(p).then(() => { G.busy = false; G.cool = .3; }), ok ? 430 : 560);
  } else G.cool = Math.max(G.cool, .35);
  if (G.energy <= 0) return gameOver();
  if (panels.every((q) => q.state === 'cleared')) { G.busy = true; setTimeout(activation, G.focus ? 950 : 500); }
}
function glitch(p) {
  p.face.animate([
    { transform: 'none', clipPath: 'inset(0 0 0 0)' },
    { transform: 'translateX(-7px) skewX(-7deg)', clipPath: 'inset(18% 0 46% 0)', offset: .2 },
    { transform: 'translateX(6px)', clipPath: 'inset(58% 0 8% 0)', offset: .45 },
    { transform: 'translateX(-3px)', clipPath: 'inset(0 0 0 0)', offset: .7 },
    { transform: 'none', clipPath: 'inset(0 0 0 0)' },
  ], { duration: 340, easing: 'steps(8)' });
}

// ── ¡CHISPAZO! ──
async function activation() {
  if (G.phase !== 'play') return;
  G.busy = true; G.acts++; G.mult++; G.round++;
  sfx.activation(G.mult);
  panels.forEach((p, i) => p.face.animate([
    { transform: 'scale(1)', filter: 'brightness(1)' },
    { transform: 'scale(1.07)', filter: 'brightness(1.8)', offset: .35 },
    { transform: 'scale(1)', filter: 'brightness(1)' },
  ], { duration: 460, delay: i * 65, easing: EASE.out }));
  await wait(430);
  if (G.phase !== 'play') return;
  const br = board.getBoundingClientRect(), cx = br.left + br.width / 2, cy = br.top + br.height / 2;
  fx.flash(css('--acc'), .42); fx.burst(cx, cy, { n: 80, sp: 1000 });
  fx.ring(cx, cy, { r1: Math.max(innerWidth, innerHeight) * .75, t: .65, w: 7 }); fx.ring(cx, cy, { r1: 220, t: .5, w: 4 });
  fx.mega('¡CHISPAZO!', `×${G.mult}`);
  shake(app, 14, 460); haptic([30, 40, 90]);
  const sp = multEl.querySelector('span'); sp.textContent = '×' + G.mult;
  multEl.animate([{ transform: 'perspective(200px) rotateX(-180deg) scale(1.6)' }, { transform: 'none' }], SP.wob);
  G.energy = Math.min(1, G.energy + .3); flashBar();
  await wait(1150);
  if (G.phase !== 'play') return;
  await reshuffle(true);
  G.busy = false; G.cool = .5;
}

// ── Energía ──
function loseEnergy(d) {
  const from = G.energy; G.energy = Math.max(0, G.energy - d); G.ghostWait = .45;
  const r = track.getBoundingClientRect(), w = r.width - 4;
  const x0 = r.left + 2 + w * G.energy, x1 = r.left + 2 + w * from;
  const s = fx.node('shard', '', (x0 + x1) / 2, r.top + r.height / 2, Math.max(4, x1 - x0), r.height - 4);
  s.style.background = css('--bad'); s.style.borderRadius = '6px';
  const dx = (Math.random() - .5) * 80;
  s.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, 90px) rotate(${dx * .6}deg) scale(.7)`, opacity: 0 }], { duration: 650, easing: EASE.in, fill: 'forwards' }).finished.then(() => s.remove());
  shake(energyEl, 6, 260);
}
function flashBar() { energyEl.querySelector('.fill').animate([{ filter: 'brightness(2.2)' }, { filter: 'none' }], { duration: 450, easing: EASE.out }); }
function showCombo() {
  if (G.combo >= 2) { comboEl.hidden = false; comboEl.textContent = `COMBO ×${G.combo}`; pop(comboEl, 1.35); } else comboEl.hidden = true;
}

// ── Bucle ──
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (G.phase === 'play') update(dt);
  else if (G.phase === 'title') attract(dt);
  hud(dt);
  fx.update(dt); fx.draw();
  requestAnimationFrame(frame);
}
function update(dt) {
  G.energy -= drain() * dt * (G.busy ? .25 : 1);
  if (G.energy <= 0) { G.energy = 0; return gameOver(); }
  for (const p of panels) {
    if (p.state !== 'active') continue;
    p.t += dt;
    p.inst?.update?.(dt);
    if (p.state !== 'active') continue; // se resolvió adentro
    const f = clamp(1 - Math.max(0, p.t) / p.dur);
    drawTimer(p, f);
    if (p.dur - p.t < 1.1 && !p.hurry) { p.hurry = true; p.el.classList.add('hurry'); }
    if (p.hurry && (p.tickT -= dt) <= 0) { sfx.tick(); p.tickT = .2; }
    if (p.t >= p.dur) resolve(p, !!p.micro.winOnTimeout);
  }
  if (G.phase !== 'play') return;
  G.cool -= dt;
  const active = panels.filter((p) => p.state === 'active').length;
  if (!G.busy && G.cool <= 0 && active < conc()) {
    const cand = panels.filter((p) => p.state === 'idle');
    if (cand.length) { activate(cand[(Math.random() * cand.length) | 0]); G.cool = conc() > 1 ? 1.1 * speed() : 0; }
  }
}
function hud(dt) {
  G.eShow += (G.energy - G.eShow) * Math.min(1, dt * 12);
  if ((G.ghostWait -= dt) <= 0) G.ghost = Math.max(G.eShow, G.ghost - dt * .5);
  if (G.ghost < G.eShow) G.ghost = G.eShow;
  energyEl.style.setProperty('--e', G.eShow.toFixed(4)); energyEl.style.setProperty('--g', G.ghost.toFixed(4));
  const low = G.phase === 'play' && G.energy < .25;
  energyEl.classList.toggle('low', low);
  if (low && (G.heartT -= dt) <= 0) { sfx.heart(); G.heartT = .5 + G.energy * 3; }
  G.shown += (G.score - G.shown) * Math.min(1, dt * 7);
  if (Math.abs(G.score - G.shown) < .5) G.shown = G.score;
  scoreEl.textContent = Math.round(G.shown).toLocaleString('es-MX');
}
/** En el título, los paneles «respiran»: uno se enciende de vez en cuando. */
function attract(dt) {
  if ((G.attT -= dt) > 0) return;
  G.attT = 1.1 + Math.random() * .8;
  const p = panels[(Math.random() * 6) | 0];
  p.face.animate([{ transform: 'none' }, { transform: 'scale(1.04)', offset: .3 }, { transform: 'none' }], { duration: 700, easing: EASE.out });
  p.led.animate([{ background: css('--acc'), boxShadow: `0 0 10px ${css('--acc')}` }, { background: css('--led-off') }], { duration: 900, easing: EASE.out });
}

// ── Pantallas ──
function showScreen(el) {
  el.hidden = false;
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: EASE.out });
  el.querySelector('.card').animate([{ transform: 'translateY(40px) scale(.92)', opacity: 0 }, { transform: 'none', opacity: 1 }], SP.pop);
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
  board.classList.remove('focus', 'multi');
  sfx.over(); haptic([80, 60, 140]); shake(app, 12, 500);
  panels.forEach((p, i) => p.face.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(.35)', offset: .3 }, { filter: 'brightness(.8)' }], { duration: 700, delay: i * 60 }));
  const isBest = G.score > G.best;
  if (isBest) { G.best = G.score; store.set('chispazo.best', G.best); }
  $('#best').textContent = G.best.toLocaleString('es-MX');
  $('#newbest').hidden = !isBest;
  $('#st-tasks').textContent = G.tasks; $('#st-acts').textContent = G.acts; $('#st-combo').textContent = G.maxCombo;
  setTimeout(() => {
    showScreen($('#over'));
    const f = $('#final'), t0 = performance.now(), target = G.score;
    const roll = (now) => { const k = Math.min(1, (now - t0) / 900); f.textContent = Math.round(target * (1 - (1 - k) ** 3)).toLocaleString('es-MX'); if (k < 1) requestAnimationFrame(roll); else pop(f, 1.2); };
    requestAnimationFrame(roll);
  }, 650);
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
const syncSound = () => { soundBtn.textContent = audio.on ? 'SONIDO: SÍ' : 'SONIDO: NO'; };
soundBtn.addEventListener('click', () => { setSound(!audio.on); syncSound(); unlock(); sfx.click(); });
syncSound();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
document.addEventListener('pointerdown', unlock, { once: true });

// ── Reacomodo animado al girar o cambiar el tamaño (FLIP) ──
let rects = null;
const measure = () => panels.map((p) => ({ x: p.el.offsetLeft + p.el.offsetWidth / 2, y: p.el.offsetTop + p.el.offsetHeight / 2, w: p.el.offsetWidth, h: p.el.offsetHeight }));
function onResize() {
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

// ── Arranque ──
setStyle(store.get('chispazo.style', root.dataset.style));
reshuffle(false);
rects = measure();
$('#best').textContent = G.best.toLocaleString('es-MX');
requestAnimationFrame(frame);
showScreen($('#title'));

// Para probar desde la consola o Playwright
window.__chispazo = {
  G, panels, start: startGame, activation, setStyle,
  win(i) { const p = i == null ? panels.find((q) => q.state === 'active') : panels[i]; if (p) resolve(p, true); },
  fail(i) { const p = i == null ? panels.find((q) => q.state === 'active') : panels[i]; if (p) resolve(p, false); },
  clearAll() { for (const p of panels) if (p.state !== 'cleared') { p.state = 'active'; resolve(p, true); } },
};
