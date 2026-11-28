// Capa de efectos: partículas en un canvas a pantalla completa y piezas DOM (stickers, gritos, puntos que vuelan).
// Cada efecto cambia según el estilo: neo = luz (chispas aditivas, brillo); pop = tinta (formas con contorno, estallidos);
// mix = chispas de luz + stickers de cómic.
import { SP, EASE, reduced } from './motion.js';

const style = () => document.documentElement.dataset.style;
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const R = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const POP_COLORS = ['#ffc21a', '#2bc0f5', '#ff3d7f', '#3ddc68', '#ff8a1f', '#a56bff'];
const MIX_COLORS = ['#ffc940', '#ffc940', '#3fd0ff', '#ff4d8d', '#ffffff'];

export class FX {
  constructor(canvas, layer) {
    this.cv = canvas; this.g = canvas.getContext('2d'); this.layer = layer;
    this.ps = []; this.rings = [];
    this.glow = this.sprite();
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  resize() {
    this.dpr = Math.min(2, devicePixelRatio || 1);
    this.w = innerWidth; this.h = innerHeight;
    this.cv.width = Math.round(this.w * this.dpr); this.cv.height = Math.round(this.h * this.dpr);
  }
  /** Punto de luz pre-dibujado (más barato que shadowBlur). */
  sprite() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return c;
  }
  palette(kind) {
    const s = style();
    if (kind === 'bad') return s === 'pop' ? ['#ff2e4d', '#111', '#fff'] : [css('--bad'), '#ff8a9a', '#ffffff'];
    if (s === 'pop') return POP_COLORS;
    if (s === 'mix') return MIX_COLORS;
    return [css('--acc'), css('--acc-2'), '#fff6d8'];
  }

  /** Estallido de partículas en (x, y). n = cantidad, sp = rapidez, kind ok|bad|tick|big. */
  burst(x, y, { n = 18, sp = 380, kind = 'ok', up = 0, spread = Math.PI * 2, dir = -Math.PI / 2 } = {}) {
    if (reduced) n = Math.ceil(n / 3);
    const s = style(), pal = this.palette(kind);
    for (let i = 0; i < n; i++) {
      const a = dir + (Math.random() - .5) * spread, v = sp * R(.35, 1);
      const ink = s === 'pop' || (s === 'mix' && Math.random() < .35);
      this.ps.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, life: 0, max: R(.45, .9),
        size: ink ? R(5, 11) : R(1.6, 3.4), rot: R(0, 6.28), vr: R(-9, 9),
        shape: ink ? pick(['star', 'dot', 'tri', 'sq']) : 'spark', color: pick(pal), ink,
        g: ink ? 900 : 520, drag: ink ? 1.8 : 2.6,
      });
    }
  }
  /** Anillo que se expande (onda de choque). */
  ring(x, y, { r0 = 8, r1 = 90, t = .45, kind = 'ok', w = 3 } = {}) {
    const s = style();
    this.rings.push({ x, y, r0, r1, t, life: 0, w: s === 'pop' ? w + 3 : w, color: kind === 'bad' ? css('--bad') : (s === 'pop' ? '#111' : css('--acc')), ink: s === 'pop' });
  }
  update(dt) {
    for (const p of this.ps) {
      p.life += dt; p.vx -= p.vx * p.drag * dt; p.vy -= p.vy * p.drag * dt; p.vy += p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
    this.ps = this.ps.filter((p) => p.life < p.max);
    for (const r of this.rings) r.life += dt;
    this.rings = this.rings.filter((r) => r.life < r.t);
  }
  draw() {
    const g = this.g;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.w, this.h);
    if (!this.ps.length && !this.rings.length) return;
    for (const r of this.rings) {
      const k = r.life / r.t, e = 1 - (1 - k) ** 3;
      g.globalAlpha = 1 - k; g.lineWidth = r.w * (1 - k * .6); g.strokeStyle = r.color;
      g.beginPath(); g.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * e, 0, 6.283); g.stroke();
    }
    // tinta primero (formas con contorno), luz después (aditiva)
    for (const p of this.ps) {
      if (!p.ink) continue;
      const k = p.life / p.max, s = p.size * (k < .15 ? k / .15 : 1 - Math.max(0, k - .6) / .4);
      if (s <= 0) continue;
      g.globalAlpha = 1; g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      g.fillStyle = p.color; g.strokeStyle = '#111'; g.lineWidth = 2; g.lineJoin = 'round';
      g.beginPath(); shapePath(g, p.shape, s); g.fill(); g.stroke(); g.restore();
    }
    g.globalCompositeOperation = 'lighter';
    for (const p of this.ps) {
      if (p.ink) continue;
      const k = p.life / p.max, a = 1 - k;
      const sp = Math.hypot(p.vx, p.vy), len = Math.min(26, sp * .035) + 2;
      g.globalAlpha = a; g.strokeStyle = p.color; g.lineWidth = p.size; g.lineCap = 'round';
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx / (sp || 1) * len, p.y - p.vy / (sp || 1) * len); g.stroke();
      const gs = p.size * 7 * a;
      g.globalAlpha = a * .5; g.drawImage(this.glow, p.x - gs / 2, p.y - gs / 2, gs, gs);
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  /** Coloca un nodo en la capa DOM centrado en (x, y). */
  node(cls, html, x, y, w, h) {
    const d = document.createElement('div');
    d.className = cls; d.innerHTML = html;
    d.style.left = x + 'px'; d.style.top = y + 'px';
    if (w) d.style.width = w + 'px';
    if (h) d.style.height = h + 'px';
    this.layer.appendChild(d);
    return d;
  }
  /** Sticker de retroalimentación: estallido de cómic (pop, mix) o letrero de luz (neo). */
  sticker(x, y, text, kind = 'ok', scale = 1) {
    const s = style(), neo = s === 'neo';
    const w = Math.max(120, text.length * 22) * scale, h = 86 * scale;
    const fill = kind === 'bad' ? '#ff2e4d' : (s === 'mix' ? pick(['#ffc940', '#ffc940', '#ff4d8d', '#3fd0ff']) : pick(POP_COLORS));
    const art = neo ? '' : burst(w, h, fill, kind === 'bad');
    const d = this.node('stk' + (kind === 'bad' ? ' bad' : ''), `${art}<span style="font-size:${(neo ? 20 : 34) * scale}px">${text}</span>`, x, y, w, h);
    const rot = R(-12, 12);
    const a = d.animate([
      { transform: `scale(.2) rotate(${rot * 2}deg)`, opacity: 0 },
      { transform: `scale(1) rotate(${rot}deg)`, opacity: 1 },
    ], { ...SP.wob, fill: 'forwards' });
    a.finished.then(() => d.animate([
      { transform: `scale(1) rotate(${rot}deg)`, opacity: 1 },
      { transform: `translateY(-28px) scale(.85) rotate(${rot}deg)`, opacity: 0 },
    ], { duration: 260, delay: 260, easing: EASE.in, fill: 'forwards' }).finished).then(() => d.remove(), () => d.remove());
    if (neo) this.ring(x, y, { r0: 10, r1: 70, t: .4, kind, w: 2 });
    return d;
  }
  /** Orden del panel («¡GIRA!») estampada sobre un rectángulo de pantalla. */
  shout(text, rect, { small = false, kind = 'ok' } = {}) {
    const s = style(), neo = s === 'neo';
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const k = neo ? .74 : .52; // ancho medio de una letra, en em
    const fs = Math.max(22, Math.min(small ? 34 : 64, rect.width * .86 / (text.length * k), innerWidth * .9 / (text.length * k)));
    const w = fs * text.length * k + fs * 1.4, h = fs * 2.1;
    const fill = s === 'mix' ? '#ffc940' : (kind === 'bad' ? '#ff2e4d' : pick(POP_COLORS));
    const art = neo ? '' : bubble(w, h, fill);
    const letters = [...text].map((c) => `<span class="ch">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
    const d = this.node('shout', `${art}<div class="sw-t">${letters}</div>`, cx, cy, w, h);
    d.style.fontSize = fs + 'px';
    const rot = neo ? -3 : R(-7, -2);
    d.animate([
      { transform: `scale(${neo ? 1.6 : 2.4}) rotate(${rot * 3}deg)`, opacity: 0 },
      { transform: `scale(1) rotate(${rot}deg)`, opacity: 1 },
    ], { ...SP.wob, fill: 'forwards' });
    d.querySelectorAll('.ch').forEach((c, i) => c.animate([
      { transform: `translateY(${neo ? -.3 : -.7}em) scale(${neo ? 1 : 1.5})`, opacity: 0 },
      { transform: 'none', opacity: 1 },
    ], { ...SP.pop, delay: i * 28, fill: 'backwards' }));
    if (neo) { // parpadeo de neón con separación cromática
      d.querySelector('.sw-t').animate([
        { opacity: 1 }, { opacity: .35, offset: .1 }, { opacity: 1, offset: .16 }, { opacity: .6, offset: .5 }, { opacity: 1 },
      ], { duration: 520, easing: 'steps(6)' });
    }
    const hold = small ? 480 : 560;
    setTimeout(() => {
      d.animate([
        { transform: `scale(1) rotate(${rot}deg)`, opacity: 1 },
        { transform: `translateY(${-rect.height * .32}px) scale(.45) rotate(${rot}deg)`, opacity: 0 },
      ], { duration: 240, easing: EASE.in, fill: 'forwards' }).finished.then(() => d.remove());
    }, hold);
    return d;
  }
  /** Puntos que vuelan en arco hasta el marcador; `done` al llegar. */
  float(x, y, text, to, done) {
    const d = this.node('float', text, x, y);
    const r = to.getBoundingClientRect(), tx = r.left + r.width / 2 - x, ty = r.top + r.height / 2 - y;
    const kf = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, e = t * t * (3 - 2 * t);
      const ox = tx * e, oy = ty * e - Math.sin(t * Math.PI) * 70;
      kf.push({ transform: `translate(${ox}px, ${oy}px) scale(${t < .2 ? .6 + t * 4 : 1.4 - t * .8})`, opacity: t > .9 ? 1 - (t - .9) * 10 : 1, offset: t });
    }
    d.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.3)', opacity: 1 }], { duration: 160, easing: EASE.out })
      .finished.then(() => d.animate(kf, { duration: 560, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).finished)
      .then(() => { d.remove(); done?.(); }, () => d.remove());
  }
  /** Grito gigante del chispazo en el centro de la pantalla. */
  mega(l1, l2) {
    const d = this.node('mega', `<div class="m1">${l1}</div><div class="m2">${l2}</div>`, this.w / 2, this.h / 2);
    d.animate([
      { transform: 'scale(3) rotate(-14deg)', opacity: 0 },
      { transform: 'scale(1) rotate(-5deg)', opacity: 1 },
    ], { ...SP.wob, fill: 'forwards' });
    d.querySelector('.m2').animate([{ transform: 'scale(0) rotate(30deg)' }, { transform: 'scale(1) rotate(0)' }], { ...SP.wob, delay: 220, fill: 'backwards' });
    setTimeout(() => d.animate([{ transform: 'scale(1) rotate(-5deg)', opacity: 1 }, { transform: 'scale(1.8) rotate(-5deg)', opacity: 0 }], { duration: 300, easing: EASE.in, fill: 'forwards' }).finished.then(() => d.remove()), 1050);
  }
  /** Destello de pantalla completa. */
  flash(color, a = .35, ms = 380) {
    if (reduced) a *= .4;
    const d = this.node('flash', '', 0, 0);
    d.style.background = color;
    d.animate([{ opacity: a }, { opacity: 0 }], { duration: ms, easing: EASE.out }).finished.then(() => d.remove());
  }
  clear() { this.ps = []; this.rings = []; this.layer.replaceChildren(); }
}

function shapePath(g, shape, s) {
  if (shape === 'dot') g.arc(0, 0, s * .6, 0, 6.283);
  else if (shape === 'sq') g.rect(-s * .5, -s * .5, s, s);
  else if (shape === 'tri') { g.moveTo(0, -s * .7); g.lineTo(s * .62, s * .45); g.lineTo(-s * .62, s * .45); g.closePath(); }
  else { // estrella de 5 puntas
    for (let i = 0; i < 10; i++) { const r = i % 2 ? s * .4 : s * .85, a = i * Math.PI / 5 - Math.PI / 2; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath();
  }
}
/** Estallido de cómic de w × h con sombra dura. */
function burst(w, h, fill, jag) {
  const n = jag ? 18 : 14, pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = i / (n * 2) * Math.PI * 2, out = i % 2 === 0;
    const rx = w / 2 * (out ? R(.92, 1.02) : R(.66, .74)), ry = h / 2 * (out ? R(.9, 1.04) : R(.62, .72));
    pts.push(`${(w / 2 + Math.cos(a) * rx).toFixed(1)},${(h / 2 + Math.sin(a) * ry).toFixed(1)}`);
  }
  const p = pts.join(' ');
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><polygon points="${p}" fill="#111" transform="translate(4 5)"/><polygon points="${p}" fill="${fill}" stroke="#111" stroke-width="4" stroke-linejoin="round"/></svg>`;
}
/** Globo de diálogo de cómic con cola, de w × h. */
function bubble(w, h, fill) {
  const rx = w / 2 - 6, ry = h / 2 - 8, cx = w / 2, cy = h / 2 - 4;
  const tail = `M${cx - w * .12},${cy + ry * .7} L${cx - w * .2},${h + 4} L${cx + w * .02},${cy + ry * .86} Z`;
  const body = `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${rx * 2},0 a${rx},${ry} 0 1,0 ${-rx * 2},0`;
  // sombra, contorno (trazo grueso de las dos piezas) y relleno encima: el contorno queda unido, sin costura
  const both = `<path d="${body}"/><path d="${tail}"/>`;
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><g transform="translate(5 6)" fill="#111">${both}</g><g fill="#111" stroke="#111" stroke-width="8" stroke-linejoin="round">${both}</g><g fill="${fill}">${both}</g></svg>`;
}
