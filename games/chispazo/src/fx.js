// Capa de efectos: partículas en un canvas a pantalla completa y piezas DOM (letreros, órdenes, puntos que vuelan).
// Todo es luz: chispas doradas (aditivas), anillos finos, texto que brilla. Los fallos, en rojo.
// Rendimiento: el canvas no se toca cuando no hay nada que dibujar, va a lo sumo a 1,5× de densidad y
// tiene un tope de partículas (menor en calidad liviana).
import { SP, EASE, reduced, after } from './motion.js';

const R = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const GOLD = ['#f6c04a', '#ffdf91', '#fff3d1', '#f6c04a'], RED = ['#ff3148', '#ff8593', '#ffd3d8'], WHITE = ['#ffffff', '#fff3d1'];
const MAX = 220;

export class FX {
  constructor(canvas, layer) {
    this.cv = canvas; this.g = canvas.getContext('2d'); this.layer = layer;
    this.ps = []; this.rings = []; this.dirty = false; this.lite = false;
    this.glow = this.sprite();
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  resize() {
    this.dpr = Math.min(1.5, devicePixelRatio || 1);
    this.w = innerWidth; this.h = innerHeight;
    this.cv.width = Math.round(this.w * this.dpr); this.cv.height = Math.round(this.h * this.dpr);
    this.dirty = true;
  }
  /** Punto de luz pre-dibujado (más barato que shadowBlur). */
  sprite() {
    const c = document.createElement('canvas'); c.width = c.height = 48;
    const g = c.getContext('2d'), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 48, 48);
    return c;
  }

  /** Estallido de chispas en (x, y). kind: ok (dorado), bad (rojo), tick (pocas, blancas y doradas). */
  burst(x, y, { n = 16, sp = 380, kind = 'ok', spread = Math.PI * 2, dir = -Math.PI / 2 } = {}) {
    if (reduced || this.lite) n = Math.ceil(n / 2);
    n = Math.min(n, MAX - this.ps.length);
    const pal = kind === 'bad' ? RED : kind === 'tick' ? WHITE : GOLD;
    for (let i = 0; i < n; i++) {
      const a = dir + (Math.random() - .5) * spread, v = sp * R(.3, 1);
      this.ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: R(.35, .8), w: R(1.2, 2.6), c: pick(pal) });
    }
    this.dirty = true;
  }
  /** Anillo fino que se expande (onda de choque). */
  ring(x, y, { r0 = 8, r1 = 90, t = .45, kind = 'ok', w = 1.5 } = {}) {
    this.rings.push({ x, y, r0, r1, t, life: 0, w, c: kind === 'bad' ? '#ff3148' : '#f6c04a' });
    this.dirty = true;
  }
  update(dt) {
    if (!this.ps.length && !this.rings.length) return;
    for (const p of this.ps) {
      p.life += dt; p.vx -= p.vx * 3 * dt; p.vy -= p.vy * 3 * dt; p.vy += 420 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    this.ps = this.ps.filter((p) => p.life < p.max);
    for (const r of this.rings) r.life += dt;
    this.rings = this.rings.filter((r) => r.life < r.t);
  }
  draw() {
    const live = this.ps.length || this.rings.length;
    if (!live && !this.dirty) return; // nada que borrar ni dibujar: el canvas no se toca
    const g = this.g;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.w, this.h);
    this.dirty = !!live;
    if (!live) return;
    g.globalCompositeOperation = 'lighter';
    for (const r of this.rings) {
      const k = r.life / r.t, e = 1 - (1 - k) ** 3;
      g.globalAlpha = (1 - k) * .9; g.lineWidth = r.w; g.strokeStyle = r.c;
      g.beginPath(); g.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * e, 0, 6.283); g.stroke();
    }
    g.lineCap = 'round';
    for (const p of this.ps) {
      const a = 1 - p.life / p.max, sp = Math.hypot(p.vx, p.vy) || 1, len = Math.min(22, sp * .03) + 1.5;
      g.globalAlpha = a; g.strokeStyle = p.c; g.lineWidth = p.w;
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx / sp * len, p.y - p.vy / sp * len); g.stroke();
      if (!this.lite) { const s = p.w * 6 * a; g.globalAlpha = a * .45; g.drawImage(this.glow, p.x - s / 2, p.y - s / 2, s, s); }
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
  /** Letrero de acierto o fallo: texto que se enciende, sube un poco y se apaga. */
  sticker(x, y, text, kind = 'ok', scale = 1) {
    const d = this.node('stk' + (kind === 'bad' ? ' bad' : ''), text, x, y);
    d.style.fontSize = 22 * scale + 'px';
    const rot = kind === 'bad' ? R(-4, 4) : -4;
    d.animate([
      { transform: `translateY(10px) scale(.6) rotate(${rot}deg)`, opacity: 0, letterSpacing: '.5em' },
      { transform: `scale(1) rotate(${rot}deg)`, opacity: 1, letterSpacing: '.16em' },
    ], { ...SP.pop, fill: 'forwards' }).finished
      .then(() => d.animate([
        { transform: `scale(1) rotate(${rot}deg)`, opacity: 1 },
        { transform: `translateY(-26px) scale(.9) rotate(${rot}deg)`, opacity: 0 },
      ], { duration: 280, delay: 240, easing: EASE.in, fill: 'forwards' }).finished)
      .then(() => d.remove(), () => d.remove());
    this.ring(x, y, { r0: 10, r1: 64, t: .4, kind, w: 1.2 });
    return d;
  }
  /** Orden del panel («¡GIRA!») en neón rojo sobre un rectángulo de pantalla. */
  shout(text, rect, { small = false } = {}) {
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2, k = .56; // ancho medio de una letra, en em
    const fs = Math.max(22, Math.min(small ? 32 : 60, rect.width * .84 / (text.length * k), innerWidth * .9 / (text.length * k)));
    const letters = [...text].map((c) => `<span class="ch">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
    const d = this.node('shout', letters, cx, cy);
    d.style.fontSize = fs + 'px';
    d.animate([{ transform: 'scale(1.35) skewX(-6deg)', opacity: 0 }, { transform: 'scale(1) skewX(0)', opacity: 1 }], { ...SP.pop, fill: 'forwards' });
    // se enciende letra por letra, con el parpadeo de un tubo de neón
    d.querySelectorAll('.ch').forEach((c, i) => c.animate([
      { opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: .25, offset: .45 }, { opacity: 1, offset: .6 }, { opacity: 1 },
    ], { duration: 300, delay: i * 26, easing: 'steps(5)', fill: 'backwards' }));
    after(small ? 470 : 560, () => d.animate([
      { transform: 'scale(1)', opacity: 1 },
      { transform: `translateY(${-rect.height * .28}px) scale(.55)`, opacity: 0 },
    ], { duration: 220, easing: EASE.in, fill: 'forwards' }).finished.then(() => d.remove(), () => d.remove()));
    return d;
  }
  /** Puntos que vuelan en arco hasta el marcador; `done` al llegar. */
  float(x, y, text, to, done) {
    const d = this.node('float', text, x, y);
    const r = to.getBoundingClientRect(), tx = r.left + r.width / 2 - x, ty = r.top + r.height / 2 - y;
    const kf = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, e = t * t * (3 - 2 * t);
      kf.push({ transform: `translate(${tx * e}px, ${ty * e - Math.sin(t * Math.PI) * 60}px) scale(${1.25 - t * .6})`, opacity: t > .9 ? 1 - (t - .9) * 10 : 1, offset: t });
    }
    d.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1 }], { duration: 150, easing: EASE.out })
      .finished.then(() => d.animate(kf, { duration: 520, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).finished)
      .then(() => { d.remove(); done?.(); }, () => d.remove());
  }
  /** Letrero gigante del chispazo en el centro. */
  mega(l1, l2) {
    const d = this.node('mega', `<div class="m1">${l1}</div><div class="m2">${l2}</div>`, this.w / 2, this.h / 2);
    d.animate([{ transform: 'scale(1.6)', opacity: 0, letterSpacing: '.4em' }, { transform: 'scale(1)', opacity: 1, letterSpacing: '0em' }], { ...SP.pop, fill: 'forwards' });
    d.querySelector('.m1').animate([{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: .3, offset: .4 }, { opacity: 1, offset: .55 }, { opacity: 1 }], { duration: 420, easing: 'steps(6)' });
    d.querySelector('.m2').animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { ...SP.wob, delay: 200, fill: 'backwards' });
    after(1050, () => d.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 300, easing: EASE.in, fill: 'forwards' }).finished.then(() => d.remove(), () => d.remove()));
  }
  /** Destello de pantalla completa. */
  flash(color, a = .3, ms = 380) {
    if (reduced) a *= .4;
    const d = this.node('flash', '', 0, 0);
    d.style.background = color;
    d.animate([{ opacity: a }, { opacity: 0 }], { duration: ms, easing: EASE.out }).finished.then(() => d.remove(), () => d.remove());
  }
  clear() { this.ps = []; this.rings = []; this.dirty = true; [...this.layer.children].forEach((c) => { if (!c.classList.contains('finger')) c.remove(); }); }
}

/** Dedo fantasma del piloto automático: muestra dónde «toca» el bot (grabación de la portada y pruebas). */
export class Finger {
  constructor(layer) { this.el = document.createElement('div'); this.el.className = 'finger'; layer.appendChild(this.el); this.x = innerWidth / 2; this.y = innerHeight * .7; this.place(); }
  place() { this.el.style.left = '0px'; this.el.style.top = '0px'; this.el.style.transform = `translate(${this.x}px, ${this.y}px)`; }
  show(on) { this.el.classList.toggle('on', on); if (!on) this.el.classList.remove('down'); }
  at(x, y) { this.x = x; this.y = y; this.place(); }
  press(on) { this.el.classList.toggle('down', on); }
  tap() { this.press(true); after(90, () => this.press(false)); }
}
